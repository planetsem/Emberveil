"""Emberveil soundtrack v3: composed note by note (songs.py), performed per instrument by real
orchestral recordings (VSCO-2 CE, CC0, through vsco.py; set VSCO=/path/to/VSCO-2-CE) with the
MuseScore General soundfont for the rest, then mixed like a small studio orchestra
(convolution hall reverb, EQ, bus compression, limiter) into seamless loops.

  apt-get install fluidsynth musescore-general-soundfont-lossless
  pip install mido numpy scipy
  cd tools/music && python3 compose.py [track ...]      -> out/*.mp3 (copy to ../../music/)
"""
import mido, subprocess, numpy as np, wave, sys, os, itertools, random
from scipy.signal import fftconvolve, butter, sosfilt
from songs import SONGS
import vsco

USE_VSCO = os.path.isdir(vsco.LIB) and os.environ.get('NOVSCO') is None
AUTO = {(21, 49): 'vln', (26, 49): 'vln', (31, 49): 'vla', (41, 49): 'vc', (51, 49): 'cb', (21, 48): 'vln', (26, 48): 'vln', (31, 48): 'vla',
        (41, 48): 'vc', (51, 48): 'cb', (21, 44): 'vln_tr', (31, 44): 'vla_tr', (40, 45): 'vc_pz', (50, 45): 'cb_pz', (20, 45): 'vln_pz',
        (17, 60): 'horn', (17, 56): 'tpt', (17, 57): 'trb', (0, 58): 'tuba', (17, 73): 'fl', (0, 68): 'ob', (0, 71): 'cl', (0, 69): 'ob',
        (0, 70): 'bsn', (0, 46): 'harp', (0, 47): 'timp', (0, 9): 'glock', (0, 12): 'mar', (0, 13): 'xylo', (8, 116): 'bd', (0, 116): 'taiko', (17, 40): 'svln'}
KIT = {38: 'snare', 40: 'snare', 54: 'tamb', 57: 'crash', 49: 'crash', 76: 'logh', 77: 'logl', 75: 'clave', 81: 'tri', 36: 'bd'}

SF = '/usr/share/sounds/sf2/MuseScore_General_Full.sf2'
SR = 44100
NV = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
QUAL = {'': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'm7': [0, 3, 7, 10], 'maj7': [0, 4, 7, 11], 'sus4': [0, 5, 7], 'sus2': [0, 2, 7],
        'dim': [0, 3, 6], 'add9': [0, 4, 7, 14], 'madd9': [0, 3, 7, 14], '7sus4': [0, 5, 7, 10], 'm6': [0, 3, 7, 9], '6': [0, 4, 7, 9], 'aug': [0, 4, 8]}


def pc(name):
    p = NV[name[0]]
    for ch in name[1:]: p += 1 if ch == '#' else -1
    return p % 12


def n2m(s):
    i = 1; a = 0
    while s[i] in '#b': a += 1 if s[i] == '#' else -1; i += 1
    return 12 * (int(s[i:]) + 1) + NV[s[0]] + a


def parse(seq):
    out = []
    for tok in seq.split():
        p, d = tok.split(':'); d = float(d)
        out.append((None if p == 'r' else [n2m(x) for x in p.split('+')], d))
    return out


def chord(sym):
    """'Am7', 'D/F#', 'Gmaj7' -> (root pc, intervals, bass pc)"""
    sym, _, bass = sym.partition('/')
    i = 1
    while i < len(sym) and sym[i] in '#b': i += 1
    r = pc(sym[:i])
    return r, QUAL[sym[i:]], pc(bass) if bass else r


# MuseScore General 'Expr.' presets take their dynamics from CC2 (breath): real crescendi, not just volume
EXPR = {(17, 21), (17, 40), (17, 52), (17, 53), (17, 56), (17, 57), (17, 60), (17, 61), (17, 73), (17, 44), (17, 48), (17, 49),
        (21, 44), (21, 48), (21, 49), (26, 44), (26, 48), (26, 49), (31, 44), (31, 48), (31, 49), (41, 44), (41, 48), (41, 49), (51, 44), (51, 48), (51, 49), (18, 61)}
SECTIONS = [('vc', 41, 84), ('va', 31, 70), ('v2', 26, 54), ('v1', 21, 40)]  # low to high: bank, pan


class Inst:
    def __init__(s, name, prog, ch, vol=100, pan=64, rev=.25, bank=0, kind='sus', hp=60, gain=1.0, lp=None, lib=None):
        s.name, s.prog, s.ch, s.vol, s.pan, s.rev, s.bank, s.kind, s.hp, s.gain, s.lp, s.lib = name, prog, ch, vol, pan, rev, bank, kind, hp, gain, lp, lib


class Song:
    def __init__(s, name, bpm, bpb, target=.10):
        s.name, s.bpm, s.bpb, s.target = name, bpm, bpb, target
        s.ev = []; s.cc = []; s.ins = {}; s.prog = []; s.dyn = []; s.rng = random.Random(hash(name) & 0xffff)
        s.prev = {}; s.lead = {}; s.ph = (s.rng.uniform(0, 6), s.rng.uniform(0, 6))

    # ----- setup -----
    def inst(s, name, prog, **k):
        ch = k.pop('ch', 0)  # every instrument renders on its own, so channels never collide
        s.ins[name] = Inst(name, prog, ch, **k); return s.ins[name]

    def strings(s, name='str', prog=49, vol=96, rev=.38, gain=1.0):
        """a real string section: celli, violas, second and first violins as separate players"""
        for sec, bank, pan in SECTIONS:
            s.inst(f'{name}_{sec}', prog, bank=bank, pan=pan, vol=vol, rev=rev, hp=45 if sec == 'vc' else 110, gain=gain)
        return [f'{name}_{sec}' for sec, _, _ in SECTIONS]

    def chords(s, syms):
        """one symbol per bar, or 'Am|D' to split a bar evenly"""
        for sym in syms.split():
            parts = sym.split('|')
            s.prog.append([(k * s.bpb / len(parts), s.bpb / len(parts), chord(p)) for k, p in enumerate(parts)])

    @property
    def bars(s): return len(s.prog)

    def dynamics(s, *spans):
        """spans of (bars, level0, level1): intensity 0..1 per bar, linearly ramped"""
        for n, a, b in spans:
            for k in range(n): s.dyn.append(a + (b - a) * (k / max(1, n - 1)))

    def lvl(s, t):
        b = int(t // s.bpb)
        return s.dyn[min(b, len(s.dyn) - 1)] if s.dyn else .7

    def chord_at(s, t):
        b = int(t // s.bpb); bar = s.prog[b % s.bars]; o = t - b * s.bpb
        for st, d, c in bar:
            if st <= o + 1e-6 < st + d: return c, b * s.bpb + st, d
        return bar[-1][2], b * s.bpb + bar[-1][0], bar[-1][1]

    # ----- writing -----
    def note(s, name, t, d, p, v):
        s.ev.append((t, d, int(p), v, name))

    def vel(s, v, t, amt=.55):
        return v * (1 - amt + amt * (.35 + .65 * s.lvl(t)) / .75)

    def mel(s, name, bar, seq, v=80, sh=0, leg=1.0, check=True, dyn=True):
        t = (bar - 1) * s.bpb; tot = 0; t0 = t
        notes = parse(seq)
        for i, (ps, d) in enumerate(notes):
            if ps:
                s.lead.setdefault(name, []).append((t, d))
                # phrase shaping: lean into long notes, soften the tail of a phrase
                acc = 4 if d >= 1.5 else (-6 if d <= .5 else 0)
                last = i == len(notes) - 1 or notes[i + 1][0] is None
                vv = (s.vel(v, t) if dyn else v) + acc - (4 if last else 0)
                for p in ps: s.note(name, t, d * leg, p + sh, vv)
            t += d; tot += d
        if check: assert abs(tot % s.bpb) < 1e-6, (s.name, name, bar, tot)
        return t

    def line(s, name, bar, bars_seq, **k):
        for i, b in enumerate(bars_seq): s.mel(name, bar + i, b, **k)

    def voicing(s, key, c, lo, hi, n):
        r, q, _ = c
        pcs = [(r + iv) % 12 for iv in q]
        cand = [p for p in range(lo, hi + 1) if p % 12 in pcs]
        prev = s.prev.get(key)
        best = None
        for comb in itertools.combinations(cand, n):
            got = {p % 12 for p in comb}
            if r % 12 not in got or (len(q) > 1 and (r + q[1]) % 12 not in got): continue
            if len(q) > 3 and n >= 4 and (r + q[3]) % 12 not in got: continue
            gaps = [b - a for a, b in zip(comb, comb[1:])]
            if min(gaps) < 2 or max(gaps) > 12: continue
            cost = sum(max(0, 5 - g) * 2 for g in gaps[:1]) if comb[0] < 52 else 0
            if prev: cost += sum(abs(a - b) for a, b in zip(comb, prev))
            else: cost += abs(sum(comb) / n - (lo + hi) / 2)
            if best is None or cost < best[0]: best = (cost, comb)
        if best is None: best = (0, tuple(sorted(cand)[:n]))
        s.prev[key] = best[1]
        return list(best[1])

    def pad(s, name, bars, lo=55, hi=76, n=4, v=60, rhythm=None, leg=1.02, sections=None):
        """sustained chords, voice-led like a real section: common tones are held over rather than
        re-struck, voices enter a touch apart, and the top voice sings a little louder"""
        held = {}
        for b in bars:
            for st, d, c in s.prog[b % s.bars]:
                ps = s.voicing(name, c, lo, hi, n)
                for o, dd in (rhythm or [(0, d)]):
                    if o >= d: continue
                    t = b * s.bpb + st + o; ln = min(dd, d - o)
                    nh = {}
                    for i, p in enumerate(ps):
                        k = held.get(p)
                        if not rhythm and k is not None and abs(k[1] - t) < 1e-3:
                            e = s.ev[k[0]]; s.ev[k[0]] = (e[0], e[1] + ln, e[2], e[3], e[4]); nh[p] = (k[0], t + ln); continue
                        off = s.rng.uniform(0, .05) * (i % 3)
                        vv = s.vel(v, t) + (6 if i == len(ps) - 1 else -2 * (i % 2))
                        who = sections[min(i, len(sections) - 1)] if sections else name
                        s.ev.append((t + off, ln * leg - off, int(p), vv, who)); nh[p] = (len(s.ev) - 1, t + ln)
                        s.lead.setdefault(who, []).append((t, ln))
                    held = nh

    def arp(s, name, bars, pat=(0, 1, 2, 3, 2, 1), step=.5, lo=50, hi=81, n=4, v=56, dur=None, accent=8):
        for b in bars:
            for st, d, c in s.prog[b % s.bars]:
                ps = s.voicing(name, c, lo, hi, n); ps = ps + [p + 12 for p in ps]
                k = 0; o = 0.0
                while o < d - 1e-6:
                    t = b * s.bpb + st + o
                    arc = np.sin(np.pi * ((k % len(pat)) + .5) / len(pat)) * 7 - 3
                    s.note(name, t, dur or step * 2.5, ps[pat[k % len(pat)] % len(ps)], s.vel(v + arc + (accent if k % len(pat) == 0 else 0), t))
                    o += step; k += 1

    def bass(s, name, bars, pat=((0, 4, 'r'),), octv=2, v=70):
        """pat: (offset, dur, 'r'|'5'|'3'|'8'|'n' next-root approach); uses slash bass for 'r'"""
        for b in bars:
            for st, d, c in s.prog[b % s.bars]:
                r, q, bs = c
                for o, dd, what in pat:
                    if o >= d: continue
                    base = 12 * (octv + 1)
                    if what == 'r': p = base + bs
                    elif what == '5': p = base + (r + q[2]) % 12
                    elif what == '3': p = base + (r + q[1]) % 12
                    elif what == '8': p = base + bs + 12
                    else: p = base + bs
                    while p < 12 * (octv + 1) - 2: p += 12
                    while p > 12 * (octv + 2) + 4: p -= 12
                    t = b * s.bpb + st + o
                    s.note(name, t, min(dd, d - o) * .96, p, s.vel(v, t))

    def hit(s, name, t, p, v, d=.5): s.note(name, t, d, p, v)

    def roll(s, name, t, d, p, v0, v1, step=.125):
        k = 0; n = int(d / step)
        while k < n: s.note(name, t + k * step, step * 1.2, p, v0 + (v1 - v0) * k / max(1, n - 1)); k += 1

    def express(s, name, base=.85, swell=.18, per=None):
        """CC11 curve for sustained instruments: follows the section dynamics plus a breath per phrase"""
        per = per or s.bpb * 2
        L = s.bars * s.bpb; t = 0.0
        while t < L:
            ph = (t % per) / per
            val = base * (.45 + .55 * s.lvl(t)) * (1 - swell + swell * np.sin(np.pi * ph))
            for (n0, nd) in s.lead.get(name, ()):
                if n0 <= t < n0 + nd and nd >= .9:
                    x = (t - n0) / nd
                    val *= .8 + .2 * np.sin(np.pi * min(1, x * 1.25)) if x < .8 else .8 + .2 * (1 - (x - .8) / .2) * .9
                    break
            s.cc.append((t, name, 11, int(max(20, min(127, val * 127)))))
            t += .125

    # ----- output -----
    def perform(s, name, loops=3):
        """the same humanised performance midi() writes, in seconds, for the sampler"""
        I = s.ins[name]; spb = 60 / s.bpm; L = s.bars * s.bpb; rng = random.Random(hash((s.name, name, 'p')) & 0xffff)
        notes = []
        for k in range(loops):
            for (t, d, p, v, nm) in s.ev:
                if nm != name: continue
                tt = t + k * L
                drift = .009 * np.sin(tt * .9 + s.ph[0]) + .006 * np.sin(tt * 2.3 + s.ph[1])
                jt = drift + (0 if I.kind == 'perc' else rng.gauss(0, .016 if I.kind == 'pluck' else .008))
                vv = v + rng.gauss(0, 3 if I.kind == 'perc' else 4)
                notes.append((max(0, tt * spb + jt), max(.05, d) * spb, int(p), max(1, min(127, vv))))
        cc = sorted((t, val) for (t, cn, c, val) in s.cc if cn == name and c == 11)
        expr = None
        if cc:
            tt = [(t + k * L) * spb for k in range(loops) for t, _ in cc]; gg = [(val / 110) ** 1.4 for k in range(loops) for _, val in cc]
            expr = (np.array(tt), np.array(gg))
        return notes, expr

    def midi(s, name, path, loops=3):
        I = s.ins[name]; ch = I.ch
        mf = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mf.tracks.append(tr)
        tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(s.bpm)))
        msgs = ([] if ch == 9 else [(0, -1, mido.Message('control_change', channel=ch, control=0, value=I.bank))]) + \
               [(0, -1, mido.Message('program_change', channel=ch, program=I.prog))]
        ex = (I.bank, I.prog) in EXPR
        for cc, val in ((7, I.vol), (10, I.pan), (91, 0), (93, 0), (11, 112 if ex else 110), (2, 90)): msgs.append((0, 0, mido.Message('control_change', channel=ch, control=cc, value=val)))
        if ex and not any(c[1] == name for c in s.cc): s.express(name, base=.85)
        L = s.bars * s.bpb; rng = random.Random(hash((s.name, name)) & 0xffff)
        spb = 60 / s.bpm
        for k in range(loops):
            for (t, cname, cc, val) in s.cc:
                if cname == name:
                    if ex and cc == 11: val = int(min(127, 18 + val * .95)); cc = 2
                    msgs.append((t + k * L, 0, mido.Message('control_change', channel=ch, control=cc, value=val)))
            for (t, d, p, v, nm) in s.ev:
                if nm != name: continue
                # humanise: a few ms of timing and a little velocity spread (less for percussion)
                tt = t + k * L
                drift = (.009 * np.sin(tt * .9 + s.ph[0]) + .006 * np.sin(tt * 2.3 + s.ph[1])) / spb  # the whole ensemble breathes together
                jt = drift + (0 if I.kind == 'perc' else rng.gauss(0, (.012 if I.kind == 'pluck' else .007) / spb))
                vv = v + rng.gauss(0, 3 if I.kind == 'perc' else 4)
                t0 = max(0, t + k * L + jt)
                msgs.append((t0, 1, mido.Message('note_on', channel=ch, note=max(0, min(127, p)), velocity=int(max(1, min(127, vv))))))
                msgs.append((t0 + max(.05, d), 0, mido.Message('note_off', channel=ch, note=max(0, min(127, p)), velocity=0)))
        msgs.sort(key=lambda m: (m[0], m[1]))
        last = 0
        for t, _, m in msgs:
            tick = int(round(t * 480)); m.time = max(0, tick - last); last = max(last, tick); tr.append(m)
        tr.append(mido.MetaMessage('end_of_track', time=480 * 8))
        mf.save(path)


# ---------------- mixing ----------------
def readwav(p):
    w = wave.open(p); a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).reshape(-1, 2).astype(np.float32) / 32768; return a


def hall_ir(sec=3.4, seed=7):
    """synthetic concert hall: dense early reflections, then a diffuse tail whose highs die
    sooner than its lows (three bands with their own decay), decorrelated left and right"""
    rng = np.random.default_rng(seed); n = int(sec * SR); t = np.arange(n) / SR
    bands = [(None, 300, 2.9), (300, 2500, 2.3), (2500, None, 1.1)]  # (lo, hi, RT60 seconds)
    ir = np.zeros((n, 2), np.float32)
    for c in range(2):
        noise = rng.standard_normal(n)
        tail = np.zeros(n)
        for lo, hi, rt in bands:
            x = noise
            if lo: x = sosfilt(butter(2, lo, 'high', fs=SR, output='sos'), x)
            if hi: x = sosfilt(butter(2, hi, 'low', fs=SR, output='sos'), x)
            tail += x * np.exp(-6.91 * t / rt)
        build = np.clip((t - .018) / .06, 0, 1) ** 1.5  # diffuse field builds up after the early reflections
        ir[:, c] = tail * build * .9
        for k in range(24):
            d = int(SR * (.006 + rng.uniform(0, .07)))
            ir[d, c] += rng.uniform(.15, .5) * np.exp(-d / SR / .05) * (1 if rng.random() > .5 else -1)
    ir = sosfilt(butter(2, 120, 'high', fs=SR, output='sos'), ir, axis=0)
    return (ir / np.sqrt(np.sum(ir ** 2) / 2)).astype(np.float32)


def shelf(a, f, db, kind):
    """RBJ shelving biquad"""
    A = 10 ** (db / 40); w = 2 * np.pi * f / SR; cw, sw = np.cos(w), np.sin(w); al = sw / 2 * np.sqrt(2)
    sA = 2 * np.sqrt(A) * al
    if kind == 'low':
        b = [A * ((A + 1) - (A - 1) * cw + sA), 2 * A * ((A - 1) - (A + 1) * cw), A * ((A + 1) - (A - 1) * cw - sA)]
        aa = [(A + 1) + (A - 1) * cw + sA, -2 * ((A - 1) + (A + 1) * cw), (A + 1) + (A - 1) * cw - sA]
    else:
        b = [A * ((A + 1) + (A - 1) * cw + sA), -2 * A * ((A - 1) + (A + 1) * cw), A * ((A + 1) + (A - 1) * cw - sA)]
        aa = [(A + 1) - (A - 1) * cw + sA, 2 * ((A - 1) - (A + 1) * cw), (A + 1) - (A - 1) * cw - sA]
    sos = np.array([[b[0] / aa[0], b[1] / aa[0], b[2] / aa[0], 1, aa[1] / aa[0], aa[2] / aa[0]]])
    return sosfilt(sos, a, axis=0)


def peak(a, f, db, q=1.0):
    A = 10 ** (db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); cw = np.cos(w)
    b = [1 + al * A, -2 * cw, 1 - al * A]; aa = [1 + al / A, -2 * cw, 1 - al / A]
    return sosfilt(np.array([[b[0] / aa[0], b[1] / aa[0], b[2] / aa[0], 1, aa[1] / aa[0], aa[2] / aa[0]]]), a, axis=0)


def widen(a, k=1.35, haas_ms=0):
    m = (a[:, 0] + a[:, 1]) / 2; sd = (a[:, 0] - a[:, 1]) / 2 * k
    out = np.stack([m + sd, m - sd], 1)
    if haas_ms:
        d = int(SR * haas_ms / 1000); out[:, 1] = np.concatenate([np.zeros(d), out[:-d, 1]]) * .85 + out[:, 1] * .15
    return out


IR = None


def eq(a, hp=None, lp=None):
    if hp: a = sosfilt(butter(2, hp, 'high', fs=SR, output='sos'), a, axis=0)
    if lp: a = sosfilt(butter(2, lp, 'low', fs=SR, output='sos'), a, axis=0)
    return a


def compress(a, thr=.3, ratio=1.6, att=.015, rel=.25):
    lvl = np.sqrt(np.convolve(np.mean(a ** 2, 1), np.ones(int(SR * .02)) / int(SR * .02), 'same'))
    g = np.ones_like(lvl); over = lvl > thr
    g[over] = (thr * (lvl[over] / thr) ** (1 / ratio)) / lvl[over]
    # smooth gain (attack/release approximated by a one-pole on a decimated signal)
    dec = 64; gd = g[::dec]; out = np.empty_like(gd); cur = 1.0
    aa = np.exp(-dec / (SR * att)); rr = np.exp(-dec / (SR * rel))
    for i, x in enumerate(gd):
        c = aa if x < cur else rr; cur = c * cur + (1 - c) * x; out[i] = cur
    g = np.repeat(out, dec)[:len(a)]
    return a * g[:, None]


def limit(a, ceil=.89):
    pk = np.max(np.abs(a), 1); g = np.minimum(1, ceil / np.maximum(pk, 1e-9))
    k = int(SR * .004); g = -np.convolve(-g, np.ones(k) / k, 'same')  # soften
    g = np.minimum.reduce([np.roll(g, i) for i in range(0, k, 8)])
    return np.clip(a * g[:, None], -ceil, ceil)


def render(s, out):
    global IR
    if IR is None: IR = hall_ir()
    os.makedirs('build', exist_ok=True)
    L = s.bars * s.bpb * 60 / s.bpm; n0 = int(round(L * SR)); n1 = 2 * n0
    dry = None; wet = None
    for name, I in s.ins.items():
        mid = f'build/{s.name}_{name}.mid'; wav = f'build/{s.name}_{name}.wav'
        s.midi(name, mid)
        subprocess.run(['fluidsynth', '-ni', '-R', '0', '-C', '0', '-g', '0.5', '-r', str(SR), '-F', wav, SF, mid], check=True, capture_output=True)
        a = readwav(wav)
        patch = 'kit' if I.ch == 9 else (I.lib or AUTO.get((I.bank, I.prog)))
        real = USE_VSCO and patch
        if real:
            notes, expr = s.perform(name); tot = len(a); spb = 60 / s.bpm
            if patch == 'kit':
                b = np.zeros((tot, 2), np.float32)
                for p in sorted({n[2] for n in notes}):
                    if p in KIT: b += vsco.render(KIT[p], [n for n in notes if n[2] == p], tot, spb, I.pan)
            else:
                b = vsco.render(patch, notes, tot, spb, I.pan, expr)
            # same loudness as the soundfont part it replaces, so the arrangement keeps its balance
            ra = np.sqrt(np.mean(a ** 2)); rb = np.sqrt(np.mean(b ** 2))
            a = b * (ra / max(rb, 1e-9))
        a = eq(a, I.hp, I.lp) * I.gain
        if real and patch in ('cb', 'cb_sp', 'cb_pz', 'tuba'): a = shelf(eq(a, 38), 90, 1.5, 'low')  # weight under the orchestra
        if real and patch in ('vln', 'tpt'): a = shelf(peak(a, 2800, -2, 1.0), 9000, -2, 'high')  # no glassy top on loud violins and trumpet
        if real and patch in ('vc', 'vla', 'vc_sp', 'vla_sp', 'vla_tr'): a = peak(a, 260, -2.5, .9)  # keep the low mids clear
        if not real and (I.prog in (56, 57, 60, 61) or name.endswith('_v1')):
            a = peak(a, 3100, -3, 1.1)
        if I.prog in (48, 49, 44, 52, 53, 89) and not real or patch in ('vln', 'vla', 'vln_tr', 'vla_tr'):  # ensembles: wider, slightly scooped low-mids so they do not mud up the middle
            a = widen(peak(a, 280, -3, .9), 1.3)
        if I.prog in (8, 9, 11, 12):  # bells and mallets: tame the brittle top
            a = shelf(a, 3500, -6, 'high') * .8
        need = 3 * n0 + SR * 4
        if len(a) < need: a = np.vstack([a, np.zeros((need - len(a), 2), np.float32)])
        a = a[:need]
        dry = a if dry is None else dry + a
        send = a * I.rev
        wet = send if wet is None else wet + send
    pre = int(SR * .022)
    wet = eq(wet, 220)  # no low-end wash in the hall
    wet = np.vstack([np.zeros((pre, 2), np.float32), wet])[:len(dry)]
    rv = np.stack([fftconvolve(wet[:, c], IR[:, c])[:len(dry)] for c in range(2)], 1) * .36
    mix = dry + rv
    seg = mix[n0:n1].copy()  # middle loop: its start already carries the previous loop's tails
    seg = eq(seg, 30, 16500)
    seg = shelf(seg, 140, 2.5, 'low'); seg = peak(seg, 420, -1.5, .8); seg = peak(seg, 3000, -2.5, 1.0); seg = shelf(seg, 7500, -3, 'high')
    seg = compress(seg)
    rms = np.sqrt(np.mean(seg ** 2)); seg *= s.target / max(rms, 1e-6)
    seg = limit(seg)
    o = wave.open(f'build/{s.name}_loop.wav', 'wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
    o.writeframes((seg * 32767).astype(np.int16).tobytes()); o.close()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'build/{s.name}_loop.wav', '-codec:a', 'libmp3lame', '-q:a', '4', out], check=True)
    print(s.name, f'{L:.1f}s', os.path.getsize(out) // 1024, 'KB', 'peak', round(float(np.max(np.abs(seg))), 3))


if __name__ == '__main__':
    only = sys.argv[1:]
    os.makedirs('out', exist_ok=True)
    for make in SONGS:
        s = make(Song)
        if only and s.name not in only: continue
        render(s, f'out/{s.name}.mp3')
