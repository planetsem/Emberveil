"""Emberveil soundtrack: composed note-by-note, rendered with the FluidR3 GM soundfont."""
import mido, subprocess, numpy as np, wave, sys, os
SF = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
NV = {'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def n2m(s):
    i=1; a=0
    while s[i] in '#b': a += 1 if s[i]=='#' else -1; i+=1
    return 12*(int(s[i:])+1)+NV[s[0]]+a
def parse(seq):
    out=[]
    for tok in seq.split():
        p,d=tok.split(':'); d=float(d)
        out.append((None if p=='r' else [n2m(x) for x in p.split('+')], d))
    return out
Q={'':[0,4,7],'m':[0,3,7],'7':[0,4,7,10],'m7':[0,3,7,10],'maj7':[0,4,7,11],'sus4':[0,5,7],'sus2':[0,2,7],'dim':[0,3,6],'add9':[0,4,7,14]}
def chord(sym):
    r=sym[0]; i=1
    while i<len(sym) and sym[i] in '#b': r+=sym[i]; i+=1
    root=n2m(r+'0')-12  # pitch class number
    return root%12, Q[sym[i:]]
class Song:
    def __init__(s,name,bpm,bars,bpb=4):
        s.name,s.bpm,s.bars,s.bpb=name,bpm,bars,bpb; s.ev=[]; s.ch={}
    def inst(s,ch,prog,vol=100,rev=70,pan=64,cho=0): s.ch[ch]=(prog,vol,rev,pan,cho)
    def note(s,ch,t,d,p,v): s.ev.append((t,d,p,v,ch))
    def mel(s,ch,bar,seq,v=80,sh=0,leg=.95,check=True):
        t=(bar-1)*s.bpb; tot=0
        for ps,d in parse(seq):
            if ps:
                for p in ps: s.note(ch,t,d*leg,p+sh,v)
            t+=d; tot+=d
        if check: assert abs(tot % s.bpb)<1e-6, (s.name, ch, bar, tot)
        return t
    def chords(s,syms): s.prog=[chord(c) for c in syms]; assert len(s.prog)==s.bars,(s.name,len(s.prog))
    def voiced(s,b,lo=55,n=4):
        r,q=s.prog[b]; ps=[]
        for iv in q:
            p=r+iv
            while p<lo: p+=12
            ps.append(p)
        ps=sorted(set(ps))
        while len(ps)<n: ps.append(ps[len(ps)-3 if len(ps)>=3 else 0]+12)
        return ps[:n]
    def pad(s,ch,v=50,lo=55,n=4,bars=None,sub=1):
        for b in (bars or range(s.bars)):
            for k in range(sub):
                for p in s.voiced(b,lo,n): s.note(ch,b*s.bpb+k*s.bpb/sub,s.bpb/sub*.98,p,v)
    def bass(s,ch,v=60,octv=2,pat=None,bars=None):
        pat=pat or [(0,s.bpb)]
        for b in (bars or range(s.bars)):
            r,q=s.prog[b]
            for (o,d,*iv) in pat:
                s.note(ch,b*s.bpb+o,d*.95,12*(octv+1)+r+(q[iv[0]] if iv else 0),v)
    def arp(s,ch,v=50,lo=50,step=.5,pat=(0,1,2,3,4,3,2,1),bars=None,dur=None,hum=0):
        for b in (bars or range(s.bars)):
            ps=s.voiced(b,lo,3); ps=ps+[x+12 for x in ps]
            t=0;i=0
            while t<s.bpb-1e-6:
                s.note(ch,b*s.bpb+t,dur or step*1.6,ps[pat[i%len(pat)]%len(ps)],v+(hum if i%len(pat)==0 else 0)); t+=step; i+=1
    def drum(s,t,p,v): s.ev.append((t,.25,p,v,9))
    def midi(s,path,loops=3):
        mf=mido.MidiFile(ticks_per_beat=480); tr=mido.MidiTrack(); mf.tracks.append(tr)
        tr.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(s.bpm)))
        msgs=[]
        for ch,(prog,vol,rev,pan,cho) in s.ch.items():
            if ch!=9: msgs.append((0,0,mido.Message('program_change',channel=ch,program=prog)))
            for cc,val in ((7,vol),(91,rev),(10,pan),(93,cho),(11,127)): msgs.append((0,0,mido.Message('control_change',channel=ch,control=cc,value=val)))
        L=s.bars*s.bpb
        for k in range(loops):
            for (t,d,p,v,ch) in s.ev:
                t0=t+k*L
                msgs.append((t0,1,mido.Message('note_on',channel=ch,note=int(p),velocity=int(max(1,min(127,v))))))
                msgs.append((t0+d,0,mido.Message('note_off',channel=ch,note=int(p),velocity=0)))
        msgs.sort(key=lambda m:(m[0],m[1]))
        last=0
        for t,_,m in msgs:
            tick=int(round(t*480)); m.time=tick-last; last=tick; tr.append(m)
        tr.append(mido.MetaMessage('end_of_track',time=480*8))
        mf.save(path)
    def render(s,out):
        os.makedirs('build',exist_ok=True)
        mid=f'build/{s.name}.mid'; wav=f'build/{s.name}.wav'; s.midi(mid)
        subprocess.run(['fluidsynth','-ni','-g','0.5','-r','44100','-o','synth.reverb.room-size=0.75','-o','synth.reverb.width=1','-o','synth.reverb.level=0.8','-F',wav,SF,mid],check=True,capture_output=True)
        w=wave.open(wav); sr=w.getframerate(); a=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).reshape(-1,2).astype(np.float32)/32768
        L=s.bars*s.bpb*60/s.bpm; i0=int(round(L*sr)); i1=int(round(2*L*sr))
        seg=a[i0:i1]
        rms=np.sqrt(np.mean(seg**2)); seg=seg*(0.11/max(rms,1e-6)); pk=np.max(np.abs(seg))
        if pk>.97: seg*= .97/pk
        o=wave.open(f'build/{s.name}_loop.wav','wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(sr); o.writeframes((seg*32767).astype(np.int16).tobytes()); o.close()
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'build/{s.name}_loop.wav','-codec:a','libmp3lame','-b:a','112k',out],check=True)
        print(s.name, f'{L:.1f}s', os.path.getsize(out)//1024,'KB')

songs=[]
# ---------------- FIELD: Open Wilds ----------------
s=Song('field',84,24); songs.append(s)
s.chords('D A Bm G D Em G A Bm F#m G D Em Bm C A D G Bm A G D Em7 A'.split())
s.inst(0,0,92,60,58); s.inst(1,49,62,90,64); s.inst(2,46,70,70,40); s.inst(3,60,88,80,80); s.inst(4,42,70,70,60); s.inst(5,73,60,90,90)
pm=['r:1 F#5:.5 A5:.5 D6:2','C#6:.5 B5:.5 A5:3','r:2 F#5:.5 B5:.5 D6:1','B5:4','r:1 A5:.5 F#5:.5 A5:1 D6:1','E6:2 D6:.5 B5:.5 G5:1','B5:3 A5:.5 G5:.5','A5:4',
    'r:1 B5:.5 C#6:.5 D6:1.5 F#6:.5','E6:1 C#6:1 A5:2','B5:1 D6:1 G6:1.5 F#6:.5','F#6:4','r:1 E6:.5 D6:.5 B5:1 G5:1','F#5:1.5 B5:.5 D6:2','C6:1 G5:1 E5:2','E5:2 C#5:2']
for i,b in enumerate(pm): s.mel(0,i+1,b,74 if i<8 else 80)
for i,b in enumerate(pm[8:]): s.mel(5,i+9,b,42,sh=-12)
hm=['D4:1 F#4:1 A4:2','G4:1.5 B4:.5 D5:2','F#4:1 B4:1 D5:1 F#5:1','E5:4','D5:1 B4:1 G4:2','A4:1 F#4:1 D4:2','E4:2 G4:1 B4:1','A4:2 r:2']
for i,b in enumerate(hm): s.mel(3,i+17,b,76)
s.pad(1,46,lo=57); s.arp(2,46,lo=50,step=.5,pat=(0,1,2,4,5,4,2,1)); s.bass(4,58,2)
for i,b in enumerate(pm[:8]): s.mel(0,i+17,b,40,sh=12)
# ---------------- VILLAGE: Meadowrest ----------------
s=Song('village',112,32,3); songs.append(s)
s.chords('G D Em C G Am D D G B7 Em C Am D G G C G Am Em F C D D C G Em Am C D G D7'.split())
s.inst(0,24,95,55,50); s.inst(1,73,92,65,74); s.inst(2,71,88,60,56); s.inst(3,45,80,50,64); s.inst(4,21,52,70,64); s.inst(9,0,60,40,64)
A=['D5:1 G5:1 B5:1','A5:2 F#5:1','G5:1 E5:1 B4:1','C5:2 E5:1','D5:1.5 B4:.5 G4:1','A4:1 C5:1 E5:1','D5:2 C5:.5 B4:.5','A4:3',
   'D5:1 G5:1 B5:1','B5:1.5 A5:.5 F#5:1','G5:1 B5:1 E6:1','E6:2 D6:.5 C6:.5','C6:1 A5:1 E5:1','F#5:1 A5:1 C6:1','B5:2 A5:.5 F#5:.5','G5:3']
B=['E5:1 G5:1 C6:1','B5:2 G5:1','A5:1 C6:1 E6:1','D6:2 B5:1','C6:1.5 A5:.5 F5:1','E5:2 G5:1','F#5:1 A5:1 D6:1','C6:2 A5:1',
   'G5:1 E5:1 C5:1','D5:2 B4:1','E5:1 G5:1 B5:1','C6:2 A5:1','G5:1 E5:1 C6:1','B5:1 A5:1 F#5:1','G5:3','A5:1 F#5:1 D5:1']
for i,b in enumerate(A): s.mel(1,i+1,b,82)
for i,b in enumerate(B[:8]): s.mel(2,i+17,b,84,sh=-12)
for i,b in enumerate(B[8:]): s.mel(1,i+25,b,82)
for i,b in enumerate(B[:8]): s.mel(1,i+17,b,40)
for b in range(32):
    r,q=s.prog[b]; t=b*3
    s.note(0,t,.9,12*3+r,64)
    for k in (1,2):
        for p in s.voiced(b,55,3): s.note(0,t+k,.6,p,46)
    s.note(3,t,.5,12*3+r,72); s.note(3,t+2,.5,12*3+r+q[2],52)
    if b>=8:
        for k in (1,2): s.drum(t+k,54,34 if k==1 else 26)
s.pad(4,30,lo=55,n=3)
# ---------------- FOREST: Thornwood ----------------
s=Song('forest',70,16); songs.append(s)
s.chords('Em D C Em Am Em B7 B7 Em G D Am C B7 Em Em'.split())
s.inst(0,68,96,75,70); s.inst(1,46,78,70,48); s.inst(2,49,66,95,60); s.inst(3,42,72,75,56); s.inst(4,8,60,100,90)
om=['B4:2 E5:1 F#5:1','G5:1.5 F#5:.5 E5:1 D5:1','E5:3 C5:1','B4:4','C5:1 E5:1 A5:2','G5:1 F#5:1 E5:2','D#5:2 F#5:1 B5:1','A5:2 F#5:2',
    'G5:2 B5:1 A5:1','G5:1 D5:1 B4:2','A4:1.5 B4:.5 D5:1 F#5:1','E5:3 r:1','E5:1 G5:1 C6:2','B5:1 A5:1 F#5:1 D#5:1','E5:4','r:4']
for i,b in enumerate(om): s.mel(0,i+1,b,80)
s.arp(1,52,lo=47,step=.5,pat=(0,1,2,3,4,5,4,2),hum=8); s.pad(2,40,lo=52); s.bass(3,58,2)
for b,p in ((2,'B6'),(4,'E6'),(6,'G6'),(10,'D6'),(12,'C7'),(14,'B6')): s.mel(4,b,f'r:2 {p}:2',52)
# ---------------- NIGHT: Starlit Wilds ----------------
s=Song('night',62,16); songs.append(s)
s.chords('F Am Bb F Dm C Bb C F Am Dm Bb Gm C F C'.split())
s.inst(0,10,92,80,64); s.inst(1,46,62,80,44); s.inst(2,49,58,100,64); s.inst(3,73,55,100,84); s.inst(4,42,60,80,60)
nm=['C6:1 A5:1 F5:1 A5:1','E6:2 C6:2','D6:1 F6:1 D6:1 Bb5:1','C6:4','A5:1 D6:1 F6:1 E6:1','E6:2 G5:2','F5:1 Bb5:1 D6:1 F6:1','E6:4',
    'F6:1 C6:1 A5:1 C6:1','E6:1.5 D6:.5 C6:2','D6:1 A5:1 F5:2','Bb5:2 D6:2','G5:1 Bb5:1 D6:1 G6:1','E6:2 C6:2','A5:4','G5:4']
for i,b in enumerate(nm): s.mel(0,i+1,b,72)
for i,b in enumerate(nm[8:]): s.mel(3,i+9,b,46,sh=-12)
s.arp(1,44,lo=48,step=1,pat=(0,2,1,2)); s.pad(2,38,lo=53); s.bass(4,48,2)
# ---------------- SHRINE: Trial ----------------
s=Song('shrine',100,16); songs.append(s)
s.chords('C D C D Am Bm Em D F G Em Am F G E E'.split())
s.inst(0,12,86,60,50); s.inst(1,9,80,80,78); s.inst(2,45,80,50,64); s.inst(3,89,50,100,64); s.inst(4,8,55,90,90)
gm=['E6:1 r:.5 G6:.5 B6:1 A6:1','F#6:2 D6:2','E6:1 G6:1 C7:1 B6:1','A6:4','C6:1 E6:1 A6:1 G6:1','F#6:2 D6:2','E6:1 B5:1 G6:2','F#6:4',
    'A6:1 F6:1 C6:2','B6:1 G6:1 D6:2','E6:1 G6:1 B6:2','C7:2 A6:2','A6:1 C7:1 F6:2','G6:1 B6:1 D7:2','G#6:2 E6:2','B6:4']
for i,b in enumerate(gm): s.mel(1,i+1,b,76,sh=-12)
for i,b in enumerate(gm[8:]): s.mel(4,i+9,b,44,sh=-12)
s.arp(0,62,lo=55,step=.5,pat=(0,2,1,3,0,4,1,3),dur=.45,hum=10); s.bass(2,70,2,pat=[(0,1),(2,1,2)]); s.pad(3,40,lo=52)
# ---------------- COMBAT: Clash ----------------
s=Song('combat',144,16); songs.append(s)
s.chords('Dm Dm Bb C Dm Dm Bb A Gm Gm Dm Dm Bb C A A'.split())
s.inst(0,48,96,45,64); s.inst(1,43,96,40,64); s.inst(2,61,92,55,70); s.inst(3,56,94,55,58); s.inst(4,60,86,60,74); s.inst(5,47,100,50,64); s.inst(6,116,100,45,64); s.inst(9,0,80,40,64)
for b in range(16):
    r,q=s.prog[b]; base=12*4+r; pat=[0,0,q[2],0,q[1]+12 if False else q[2]+1 if False else q[1],0,q[2],12]
    for k,iv in enumerate(pat): s.note(0,b*4+k*.5,.35,base+iv,92 if k%4==0 else 76)
    for k in range(8): s.note(1,b*4+k*.5,.4,12*2+r,84 if k%2==0 else 66)
    s.note(5,b*4,.9,12*2+r if r<7 else 12*1+r,104)
    for t in (0,1.5,2): s.note(6,b*4+t,.5,48,100 if t==0 else 82)
    s.drum(b*4+1,38,58); s.drum(b*4+3,38,64)
    if b%4==0: s.drum(b*4,49,88)
    if b in (7,15):
        for k in range(8): s.note(5,b*4+2+k*.25,.2,12*2+r,70+k*6)
stab=[s.voiced(b,58,3) for b in range(4)]
for b in range(4):
    for t in (0,1.5): 
        for p in stab[b]: s.note(2,b*4+t,.5,p,100)
tm=['D5:1.5 E5:.5 F5:1 A5:1','G5:1.5 F5:.5 E5:2','F5:1 D5:1 Bb4:1 D5:1','C#5:2 E5:2','G5:1.5 A5:.5 Bb5:1 G5:1','D6:2 Bb5:2','A5:1.5 G5:.5 F5:1 E5:1','D5:4',
    'F5:1 G5:1 Bb5:1 D6:1','C6:1.5 Bb5:.5 A5:1 G5:1','A5:2 C#6:2','E6:2 A5:2']
for i,b in enumerate(tm): s.mel(3,i+5,b,100)
for i,b in enumerate(tm[4:]): s.mel(4,i+9,b,86,sh=-12)
for b in range(12,16):
    for p in s.voiced(b,55,3): s.note(2,b*4,3.8,p,72)
# ---------------- BOSS: The Hollow Warden ----------------
s=Song('boss',156,32); songs.append(s)
s.chords('Cm Cm Ab Bb Cm Cm Fm G Ab Bb Cm Eb Fm Ab G G Ab Bb Gm Cm Ab Bb G G Fm Gm Ab Bb Cm Ab G G7'.split())
s.inst(0,48,94,45,64); s.inst(1,52,92,80,64); s.inst(2,61,96,55,70); s.inst(3,19,70,60,64); s.inst(4,57,90,55,50); s.inst(5,47,100,50,64); s.inst(6,116,100,45,64); s.inst(7,53,90,90,64); s.inst(8,43,96,40,64); s.inst(9,0,84,40,64)
for b in range(32):
    r,q=s.prog[b]; base=12*4+r
    for k,iv in enumerate([0,q[2],12,q[2],0,q[1],q[2],12]): s.note(0,b*4+k*.5,.33,base+iv,90 if k%2==0 else 74)
    for k in range(8): s.note(8,b*4+k*.5,.4,12*2+r,82)
    s.note(3,b*4,3.9,12*2+r,70); s.note(3,b*4,3.9,12*2+r+7,60)
    s.note(5,b*4,.9,12*2+r if r<7 else 12*1+r,108); s.note(5,b*4+2,.9,12*2+r if r<7 else 12*1+r,90)
    for t in (0,.75,2,2.5): s.note(6,b*4+t,.4,48,104 if t==0 else 80)
    s.drum(b*4+1,38,66); s.drum(b*4+3,38,72)
    if b%4==0: s.drum(b*4,49,96)
    if b%8==7:
        for k in range(8): s.drum(b*4+2+k*.25,38,60+k*7)
s.pad(1,74,lo=55,n=4)
bm=['C5:2 Eb5:1 G5:1','F5:1.5 Eb5:.5 D5:2','Eb5:1 C5:1 Ab4:2','Bb4:4','C5:1 G5:1 C6:2','Bb5:1 Ab5:1 G5:2','Ab5:1 G5:1 F5:1 C5:1','B4:4',
    'C6:2 Ab5:2','D6:2 Bb5:2','Eb6:1.5 D6:.5 C6:1 G5:1','Bb5:4','Ab5:1 C6:1 F6:2','Eb6:1 C6:1 Ab5:2','G5:2 B5:2','D6:4']
for i,b in enumerate(bm): s.mel(2,i+1,b,104)
cm='Eb5 F5 D5 G5 C6 D6 B5 B5 Ab5 Bb5 C6 D6 Eb6 C6 B5 G5'.split()
for i,p in enumerate(cm): s.mel(7,i+17,f'{p}:4',96)
for b in range(16,32):
    for t in (0,1.5,3):
        for p in s.voiced(b,48,3): s.note(4,b*4+t,.45,p,92)

only=sys.argv[1:]
os.makedirs('out',exist_ok=True)
for s in songs:
    if only and s.name not in only: continue
    s.render(f'out/{s.name}.mp3')
