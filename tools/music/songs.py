"""The Emberveil score. Bars in mel()/line() are 1-based; R(a, b) is the 1-based inclusive bar range for pads, arps and bass.
One leitmotif (THEME) runs through the whole soundtrack in different guises.
Sound banks (MuseScore General): 17 = solo 'Expr.' presets (dynamics on CC2), 21/26/31/41/51 = violins I / II, violas,
celli, basses with Expr., 40/50 = celli / basses plain (pizzicato), 8:116 = concert bass drum."""


def R(a, b): return range(a - 1, b)


# the Emberveil leitmotif, D major, 8 bars of 4/4
THEME = ['A4:1 D5:1 E5:.5 F#5:1.5', 'E5:1 D5:.5 B4:.5 A4:2', 'B4:1 D5:1 G5:1.5 F#5:.5', 'E5:3 r:1',
         'A4:1 D5:1 E5:.5 F#5:1.5', 'A5:1.5 G5:.5 F#5:1 E5:1', 'G5:1 F#5:.5 E5:.5 D5:1 C#5:1', 'D5:3 r:1']
THEME_CH = 'D Bm7 Gmaj7 Asus4|A D F#m G|A D'


def title(Song):
    s = Song('title', 68, 4, target=.085)
    s.chords('D Gmaj7/D D Asus4|A ' + THEME_CH + ' ' + THEME_CH + ' Gmaj7 Em7 Asus4 A')
    s.dynamics((4, .25, .4), (8, .45, .6), (8, .7, .9), (4, .55, .3))
    s.inst('harp', 46, pan=50, rev=.38, kind='pluck', vol=96)
    s.inst('cel', 8, pan=84, rev=.5, vol=76, kind='pluck')
    S = s.strings('str', 49, vol=92)
    s.inst('vc', 49, bank=41, pan=80, rev=.3, vol=96, hp=45)
    s.inst('cb', 49, bank=51, pan=72, rev=.25, vol=88, hp=35)
    s.inst('horn', 60, bank=17, pan=46, rev=.42, vol=104)
    s.inst('vln', 49, bank=21, pan=40, rev=.42, vol=100, hp=150)
    s.inst('choir', 53, bank=17, pan=64, rev=.55, vol=84, hp=150)
    s.inst('fl', 73, bank=17, pan=80, rev=.42, vol=88)
    s.inst('ob', 68, pan=70, rev=.4, vol=84)
    s.inst('timp', 47, pan=64, rev=.3, vol=96, kind='perc', hp=30)
    s.arp('harp', R(1, 24), pat=(0, 1, 2, 3, 4, 3, 2, 1), step=.5, lo=50, hi=74, v=52)
    s.pad('str', R(1, 24), lo=50, hi=76, v=56, sections=S)
    s.bass('cb', R(5, 24), pat=((0, 4, 'r'),), octv=1, v=56)
    s.mel('cel', 3, 'F#6:1 A6:1 D7:2', 50); s.mel('cel', 4, 'C#7:2 A6:2', 46)
    # the theme on a lone horn, answered by the oboe
    s.line('horn', 5, THEME, v=82, leg=1.02)
    s.line('ob', 5, ['r:4', 'r:2 F#5:1 E5:1', 'D5:4', 'r:2 C#5:1 E5:1', 'r:4', 'r:2 D5:1 C#5:1', 'B4:2 A4:2', 'r:2 F#4:1 A4:1'], v=58)
    # full statement: violins sing it an octave up, cellos answer with their own line, choir glows underneath
    s.line('vln', 13, THEME, v=86, sh=12, leg=1.03)
    s.line('vc', 13, ['D3:2 F#3:1 A3:1', 'B3:2 A3:2', 'G3:1.5 A3:.5 B3:2', 'A3:2 C#4:2', 'D4:2 C#4:1 B3:1', 'A3:2 F#3:2', 'G3:2 A3:2', 'D3:4'], v=72, leg=1.02)
    s.line('fl', 13, ['F#5:4', 'D5:2 F#5:2', 'G5:4', 'E5:2 C#5:2', 'F#5:4', 'C#5:2 A5:2', 'B5:2 A5:2', 'F#5:4'], v=50)
    s.pad('choir', R(13, 20), lo=57, hi=74, n=3, v=54)
    s.line('horn', 21, ['B4:2 A4:2', 'G4:4', 'A4:4', 'A4:3 r:1'], v=58)
    s.mel('cel', 22, 'B6:1 G6:1 E6:2', 44); s.mel('cel', 24, 'E6:1 A6:1 C#7:2', 42)
    s.roll('timp', 11 * 4 + 2, 2, 45, 28, 66); s.hit('timp', 12 * 4, 38, 80, 1.5)
    for k in S + ['horn', 'vln', 'vc', 'choir', 'fl', 'cb']: s.express(k, per=8)
    return s


def field(Song):
    s = Song('field', 88, 4, target=.095)
    B = 'Bm G D A Bm G Em7 A'
    s.chords('D Gmaj7 D A ' + THEME_CH + ' ' + THEME_CH + ' ' + B + ' ' + THEME_CH + ' Em7 G A7sus4 A7')
    s.dynamics((4, .3, .35), (8, .42, .5), (8, .6, .7), (8, .5, .6), (8, .78, .9), (4, .5, .3))
    s.inst('harp', 46, pan=44, rev=.32, kind='pluck', vol=96)
    s.inst('pizz', 45, bank=40, pan=76, rev=.25, kind='pluck', vol=92, hp=50)
    S = s.strings('str', 49, vol=90)
    s.inst('vc', 49, bank=41, pan=82, rev=.28, vol=94, hp=40)
    s.inst('cb', 49, bank=51, pan=72, rev=.22, vol=86, hp=35)
    s.inst('fl', 73, bank=17, pan=58, rev=.38, vol=100)
    s.inst('ob', 68, pan=72, rev=.35, vol=92)
    s.inst('cl', 71, pan=40, rev=.3, vol=80)
    s.inst('horn', 60, bank=17, pan=36, rev=.42, vol=96)
    s.inst('vln', 49, bank=21, pan=46, rev=.4, vol=96, hp=150)
    s.inst('glock', 9, pan=86, rev=.45, vol=52, kind='pluck')
    s.inst('timp', 47, pan=64, rev=.3, vol=86, kind='perc', hp=30)
    s.arp('harp', R(1, 40), pat=(0, 2, 1, 3, 2, 4, 3, 5), step=.5, lo=48, hi=74, v=46)
    s.mel('fl', 3, 'r:2 A5:1 D6:1', 46); s.mel('fl', 4, 'C#6:3 r:1', 42)
    # A: flute sings the theme over harp and pizzicato
    s.line('fl', 5, THEME, v=80, leg=1.02)
    s.bass('pizz', R(5, 12), pat=((0, .5, 'r'), (2, .5, '5'), (3, .5, '8')), octv=2, v=62)
    s.bass('cb', R(5, 12), pat=((0, 4, 'r'),), octv=1, v=48)
    s.pad('str', R(1, 12), lo=50, hi=74, n=4, v=42, sections=S)
    # A2: horn takes the theme, flute descant, cellos move
    s.line('horn', 13, THEME, v=84, leg=1.02)
    s.line('fl', 13, ['D6:4', 'D6:2 C#6:2', 'B5:4', 'C#6:2 E6:2', 'F#6:4', 'E6:2 C#6:2', 'B5:2 A5:2', 'A5:4'], v=54)
    s.line('vc', 13, ['D3:2 F#3:2', 'B2:2 D3:2', 'G2:2 B2:2', 'A2:4', 'D3:2 A2:2', 'F#2:2 A2:2', 'G2:2 A2:2', 'D2:4'], v=70)
    s.pad('str', R(13, 20), lo=52, hi=76, n=4, v=52, sections=S)
    s.bass('cb', R(13, 20), pat=((0, 2, 'r'), (2, 2, '5')), octv=1, v=58)
    # B: oboe in the relative minor, clarinet and strings underneath
    s.line('ob', 21, ['F#5:1.5 E5:.5 D5:1 B4:1', 'B4:1.5 D5:.5 G5:2', 'F#5:1 A5:1 F#5:1 D5:1', 'E5:3 r:1',
                      'F#5:1.5 G5:.5 A5:1 B5:1', 'G5:1.5 F#5:.5 D5:2', 'E5:1 F#5:.5 G5:.5 B5:1 A5:1', 'A5:2 C#5:1 E5:1'], v=80, leg=1.02)
    s.pad('cl', R(21, 28), lo=53, hi=69, n=3, v=48)
    s.pad('str', R(21, 28), lo=50, hi=72, n=4, v=44, sections=S)
    s.bass('pizz', R(21, 28), pat=((0, .5, 'r'), (1.5, .5, '5'), (2, .5, 'r'), (3.5, .5, '3')), octv=2, v=58)
    s.mel('glock', 24, 'r:2 E6:1 A6:1', 38); s.mel('glock', 28, 'r:2 C#7:1 E7:1', 38)
    # A3: full orchestra, violins carry the theme, horns hold a soft counterline
    s.line('vln', 29, THEME, v=86, sh=12, leg=1.03)
    s.line('horn', 29, ['F#4:4', 'D4:2 F#4:2', 'D4:4', 'C#4:4', 'F#4:4', 'C#4:2 D4:2', 'B3:2 A3:2', 'A3:4'], v=66)
    s.pad('str', R(29, 36), lo=48, hi=69, n=4, v=58, sections=S)
    s.bass('cb', R(29, 36), pat=((0, 2, 'r'), (2, 2, 'r')), octv=1, v=66)
    s.mel('glock', 29, 'A6:1 D7:1 r:2', 42); s.mel('glock', 33, 'A6:1 D7:1 r:2', 42); s.mel('glock', 36, 'D7:1 r:3', 38)
    s.roll('timp', 28 * 4 - 2, 2, 45, 28, 70); s.hit('timp', 28 * 4, 38, 78, 1.5); s.hit('timp', 32 * 4, 38, 70, 1.5)
    # bridge back to the start
    s.line('cl', 37, ['B4:2 G4:2', 'D5:2 B4:2', 'E5:4', 'C#5:3 r:1'], v=58)
    s.line('fl', 37, ['r:2 E6:1 D6:1', 'B5:4', 'r:2 A5:1 B5:1', 'A5:4'], v=46)
    s.pad('str', R(37, 40), lo=50, hi=74, n=4, v=42, sections=S)
    s.bass('cb', R(37, 40), pat=((0, 4, 'r'),), octv=1, v=48)
    for k in S + ['vc', 'cb', 'horn', 'vln', 'cl', 'fl', 'ob']: s.express(k, per=8)
    return s


def village(Song):
    s = Song('village', 116, 3, target=.1)
    A = 'G Em C D G Em Am|D G'
    B = 'C G Am Em F C D D7'
    s.chords('G C G D ' + ' '.join([A, A, B, A, B, A]) + ' C D G G')
    s.dynamics((4, .45, .45), (8, .55, .6), (8, .66, .7), (8, .6, .64), (8, .78, .82), (8, .68, .72), (8, .88, .92), (4, .62, .5))
    s.inst('gtr', 24, pan=40, rev=.2, kind='pluck', vol=112, hp=80, gain=1.25)
    s.inst('gtr2', 24, pan=86, rev=.2, kind='pluck', vol=100, hp=120)
    s.inst('pizz', 45, bank=50, pan=70, rev=.2, kind='pluck', vol=96, hp=40)
    s.inst('acc', 21, bank=17, pan=74, rev=.22, vol=74, hp=150)
    s.inst('fl', 73, bank=17, pan=58, rev=.28, vol=100)
    s.inst('vn', 40, bank=17, pan=46, rev=.3, vol=90, hp=180)
    s.inst('cl', 71, pan=34, rev=.28, vol=88)
    s.inst('ob', 68, pan=74, rev=.28, vol=86)
    S = s.strings('str', 49, vol=84, rev=.3)
    s.inst('glock', 9, pan=88, rev=.4, vol=50, kind='pluck')
    s.inst('drum', 48, ch=9, pan=64, rev=.16, vol=100, kind='perc', hp=40)
    s.inst('frame', 116, bank=8, pan=60, rev=.2, vol=84, kind='perc', hp=40)
    VA = ['D5:1 G5:1 A5:1', 'B5:1.5 A5:.5 G5:1', 'E5:1 G5:1 C6:1', 'B5:1 A5:2', 'D5:1 G5:1 A5:1', 'B5:1 D6:1 B5:1', 'C6:1 A5:.5 B5:.5 F#5:1', 'G5:3']
    VB = ['E6:1.5 D6:.5 C6:1', 'B5:1 G5:1 D5:1', 'C6:1 B5:1 A5:1', 'G5:2 E5:1', 'F5:1 A5:1 C6:1', 'E6:1.5 D6:.5 C6:1', 'A5:1 F#5:1 D5:1', 'A5:1 B5:1 C6:1']
    # strummed guitar: a down-down-up strum after the bass note, a second guitar picks a broken pattern
    for b in R(1, 56):
        for st, d, c in s.prog[b]:
            t = b * 3 + st; ps = s.voicing('gtr', c, 52, 69, 4)
            hits = [(1, 1), (2, 1), (2.5, -1)] if d >= 3 else [(.5, 1), (1, -1)]
            for o, dirn in hits:
                if o >= d: continue
                for i, p in enumerate(ps if dirn > 0 else ps[::-1]):
                    s.note('gtr', t + o + i * .02, .45, p, s.vel((50 if dirn > 0 else 38) + (8 if o == 1 else 0), t))
    s.bass('gtr', R(1, 56), pat=((0, .9, 'r'), (1.5, .4, '5')), octv=2, v=64)
    s.arp('gtr2', R(13, 52), pat=(0, 2, 1, 3, 2, 1), step=.5, lo=55, hi=79, n=3, v=40, dur=.8)
    s.bass('pizz', R(1, 56), pat=((0, .9, 'r'), (2, .5, '5')), octv=2, v=72)
    s.mel('fl', 3, 'r:1 B5:1 C6:1', 46); s.mel('fl', 4, 'D6:2 r:1', 44)
    s.line('fl', 5, VA, v=82)
    # fiddle takes the tune with a lighter bow, flute answers with a counter line
    s.line('vn', 13, VA, v=86, leg=.86)
    s.line('fl', 13, ['r:3', 'D6:1 E6:1 D6:1', 'r:3', 'D6:1 C6:1 A5:1', 'r:3', 'G6:1 F#6:1 E6:1', 'E6:1.5 D6:1.5', 'B5:3'], v=56)
    s.line('cl', 21, VB, v=82, sh=-12); s.pad('str', R(21, 28), lo=50, hi=72, n=4, v=42, sections=S)
    s.pad('acc', R(21, 28), lo=55, hi=69, n=3, v=44, rhythm=[(1, .6), (2, .6)])
    s.line('fl', 29, VA, v=84)
    s.line('cl', 29, ['B4:3', 'G4:1 A4:1 B4:1', 'C5:3', 'A4:1 B4:1 C5:1', 'B4:3', 'B4:1 A4:1 G4:1', 'E4:1.5 F#4:1.5', 'G4:1 B4:1 D5:1'], v=60)
    s.pad('acc', R(29, 36), lo=55, hi=69, n=3, v=52, rhythm=[(1, .55), (2, .55)])
    s.mel('glock', 29, 'G6:1 B6:1 D7:1', 42); s.mel('glock', 33, 'G6:1 B6:1 D7:1', 42)
    s.line('ob', 37, VB, v=80); s.pad('str', R(37, 44), lo=50, hi=74, n=4, v=50, sections=S)
    s.line('vn', 37, ['r:3', 'G5:1 A5:1 B5:1', 'r:3', 'B5:1 C6:1 D6:1', 'r:3', 'G5:1 A5:1 G5:1', 'F#5:3', 'F#5:1 G5:1 A5:1'], v=66, leg=.86)
    s.line('fl', 45, VA, v=86); s.line('vn', 45, VA, v=78, leg=.86, sh=-12)
    s.line('cl', 45, ['B4:3', 'G4:1 A4:1 B4:1', 'C5:3', 'A4:1 B4:1 C5:1', 'B4:3', 'B4:1 A4:1 G4:1', 'E4:1.5 F#4:1.5', 'G4:3'], v=58)
    s.pad('str', R(45, 52), lo=50, hi=76, n=4, v=56, sections=S); s.pad('acc', R(45, 52), lo=55, hi=69, n=3, v=54, rhythm=[(1, .55), (2, .55)])
    s.mel('glock', 45, 'G6:1 B6:1 D7:1', 44); s.mel('glock', 52, 'G6:1 D7:1 G7:1', 42)
    s.line('cl', 53, ['E5:1 G5:1 C6:1', 'B5:1.5 A5:.5 F#5:1', 'G5:3', 'D5:1 B4:1 A4:1'], v=60)
    # frame drum on the downbeat, tambourine shimmer on the offbeats once the tune gets going
    for b in R(5, 56):
        t = b * 3; lv = s.lvl(t)
        s.hit('frame', t, 41, 54 + 20 * lv, .5)
        if b % 2 == 1: s.hit('frame', t + 2, 41, 40 + 14 * lv, .4)
        if b >= 12:
            s.hit('drum', t + 1, 54, 40 + 22 * lv, .2); s.hit('drum', t + 1.5, 54, 26 + 12 * lv, .2); s.hit('drum', t + 2, 54, 36 + 20 * lv, .2)
    for k in S + ['acc', 'fl', 'vn', 'cl', 'ob']: s.express(k, base=.9, swell=.12, per=6)
    return s


def forest(Song):
    s = Song('forest', 70, 4, target=.085)
    A = 'Em Cmaj7 Am7 B7 Em G Am B7'
    B = 'C D Bm Em Am D G B7'
    s.chords('Em Cmaj7 Em B7sus4|B7 ' + ' '.join([A, B, A]) + ' Cmaj7 Am7 B7sus4 B7')
    s.dynamics((4, .3, .35), (8, .45, .55), (8, .6, .7), (8, .7, .6), (4, .45, .3))
    s.inst('harp', 46, pan=40, rev=.42, kind='pluck', vol=94)
    s.inst('trem', 44, bank=21, pan=60, rev=.42, vol=70, hp=160)
    S = s.strings('str', 49, vol=86, rev=.42)
    s.inst('vc', 49, bank=41, pan=80, rev=.3, vol=90, hp=40)
    s.inst('cl', 71, pan=54, rev=.42, vol=100)
    s.inst('eh', 69, pan=70, rev=.42, vol=96)
    s.inst('fl', 73, bank=17, pan=34, rev=.48, vol=84)
    s.inst('cel', 8, pan=88, rev=.52, vol=68, kind='pluck')
    s.inst('vln', 49, bank=21, pan=46, rev=.44, vol=92, hp=150)
    s.arp('harp', R(1, 32), pat=(0, 1, 2, 3, 4, 3, 2, 1), step=.5, lo=47, hi=76, v=48)
    s.pad('trem', R(1, 4), lo=59, hi=76, n=3, v=40)
    s.bass('vc', R(1, 32), pat=((0, 4, 'r'),), octv=2, v=60)
    s.mel('fl', 2, 'r:2 E6:.5 G6:.5 B6:1', 40); s.mel('fl', 4, 'r:2 F#6:.5 A6:.5 D#6:1', 38)
    FA = ['B4:2 E5:1 F#5:1', 'G5:1.5 F#5:.5 E5:2', 'C5:1 E5:1 A5:1.5 G5:.5', 'F#5:3 r:1',
          'B4:1 E5:1 G5:1 B5:1', 'D6:1.5 C6:.5 B5:2', 'A5:1 G5:.5 F#5:.5 E5:1 C5:1', 'D#5:3 r:1']
    FB = ['E5:1.5 G5:.5 C6:2', 'A5:1.5 F#5:.5 D5:2', 'D5:1 F#5:1 B5:1.5 A5:.5', 'G5:4',
          'A5:1 C6:1 E6:1.5 D6:.5', 'C6:1 A5:1 F#5:2', 'B5:1 G5:1 D5:1 G5:1', 'F#5:2 D#5:2']
    s.line('cl', 5, FA, v=80, sh=-12, leg=1.03)
    s.pad('str', R(5, 12), lo=48, hi=69, n=4, v=42, sections=S)
    s.line('eh', 13, FB, v=80, sh=-12, leg=1.03)
    s.pad('str', R(13, 20), lo=48, hi=71, n=4, v=50, sections=S)
    s.line('fl', 13, ['r:4', 'r:4', 'r:4', 'B5:2 E6:2', 'r:4', 'r:4', 'r:4', 'B5:2 F#6:2'], v=42)
    s.line('vln', 21, FA, v=78, leg=1.03)
    s.line('cl', 21, ['G4:4', 'G4:2 E4:2', 'E4:4', 'D#4:4', 'E4:4', 'D4:4', 'C4:2 E4:2', 'F#4:4'], v=56)
    s.pad('str', R(21, 28), lo=48, hi=69, n=4, v=54, sections=S); s.pad('trem', R(21, 28), lo=64, hi=81, n=3, v=34)
    for b, p in ((6, 'B6'), (8, 'D#7'), (14, 'G6'), (16, 'E7'), (22, 'B6'), (24, 'A6'), (26, 'G6'), (28, 'D#7')):
        s.mel('cel', b, f'r:2 {p}:1 r:1', 44)
    s.line('cl', 29, ['G4:2 E4:2', 'C5:2 A4:2', 'F#4:4', 'D#4:3 r:1'], v=54)
    s.pad('trem', R(29, 32), lo=59, hi=76, n=3, v=36)
    for k in S + ['trem', 'vc', 'cl', 'eh', 'fl', 'vln']: s.express(k, per=8, swell=.22)
    return s


def night(Song):
    s = Song('night', 66, 3, target=.08)
    A = 'Ebmaj7 Abmaj7/Eb Ebmaj7 Bbsus4|Bb Cm7 Abmaj7 Fm7 Bb7sus4'
    B = 'Abmaj7 Bb Gm7 Cm7 Fm7 Bb Ebmaj7 Bb7sus4'
    s.chords('Ebmaj7 Abmaj7/Eb Ebmaj7 Bb7sus4 ' + ' '.join([A, B, A, B]) + ' Abmaj7 Bb7sus4 Ebmaj7 Ebmaj7')
    s.dynamics((4, .3, .3), (8, .4, .45), (8, .55, .62), (8, .66, .7), (8, .5, .4), (4, .35, .25))
    s.inst('harp', 46, pan=40, rev=.42, kind='pluck', vol=100)
    S = s.strings('str', 49, vol=80, rev=.46)
    s.inst('vc', 49, bank=41, pan=80, rev=.36, vol=84, hp=40)
    s.inst('fl', 73, bank=17, pan=56, rev=.46, vol=90)
    s.inst('solo', 40, bank=17, pan=50, rev=.42, vol=92, hp=180)
    s.inst('vln', 49, bank=21, pan=46, rev=.46, vol=88, hp=150)
    s.inst('cl', 71, pan=70, rev=.44, vol=84)
    s.inst('cel', 8, pan=86, rev=.55, vol=60, kind='pluck')
    s.inst('horn', 60, bank=17, pan=34, rev=.5, vol=72)
    # a lullaby under the stars: a lifted fourth, then a slow turn back down
    NA = ['Bb4:1.5 Eb5:.5 G5:1', 'C6:2 Bb5:1', 'G5:1 F5:.5 Eb5:.5 D5:1', 'Eb5:1.5 D5:1.5',
          'Eb5:1 G5:1 Bb5:1', 'C6:1.5 Bb5:.5 G5:1', 'Ab5:1 G5:.5 F5:.5 Eb5:1', 'F5:3']
    NB = ['Eb6:1 C6:1 Ab5:1', 'Bb5:2 F5:1', 'G5:1.5 Bb5:.5 D6:1', 'C6:3',
          'Ab5:1 C6:1 Eb6:1', 'D6:1.5 C6:.5 Bb5:1', 'G5:1 Bb5:1 D6:1', 'Eb6:1.5 D6:.5 C6:1']
    s.arp('harp', R(1, 40), pat=(0, 1, 2, 3, 4, 2), step=.5, lo=43, hi=72, n=4, v=46, accent=8)
    s.mel('cel', 3, 'G6:1 Bb6:2', 36); s.mel('cel', 4, 'F6:3', 32)
    s.line('fl', 5, NA, v=74, leg=1.03); s.pad('str', R(5, 12), lo=48, hi=67, n=4, v=34, sections=S)
    s.line('solo', 13, NB, v=76, sh=-12, leg=1.02); s.pad('str', R(13, 20), lo=48, hi=69, n=4, v=42, sections=S)
    s.bass('vc', R(13, 36), pat=((0, 3, 'r'),), octv=2, v=52)
    s.line('vln', 21, NA, v=78, sh=12, leg=1.03)
    s.pad('str', R(21, 28), lo=48, hi=67, n=4, v=50, sections=S)
    s.line('horn', 21, ['G4:3', 'Ab4:3', 'G4:3', 'F4:3', 'G4:3', 'Eb4:3', 'C4:3', 'D4:3'], v=48)
    for b in (21, 23, 25, 27): s.mel('cel', b, 'r:1 Bb6:1 G6:1', 30)
    s.line('cl', 29, NB, v=66, sh=-12, leg=1.03); s.pad('str', R(29, 36), lo=48, hi=69, n=4, v=38, sections=S)
    s.mel('fl', 37, 'r:1 Bb4:1 Eb5:1', 44); s.mel('fl', 38, 'F5:3', 42); s.mel('fl', 39, 'G5:1 Bb5:1 G5:1', 40); s.mel('fl', 40, 'Eb5:3', 38)
    for k in S + ['vc', 'fl', 'vln', 'horn', 'solo', 'cl']: s.express(k, per=6, swell=.2)
    return s


def shrine(Song):
    s = Song('shrine', 96, 4, target=.07)
    A = 'Am D/A Am D/A Fmaj7 G Em7 E'
    B = 'Dm7 Em7 Fmaj7 G Dm7 Em7 F E'
    s.chords('Am D/A Am E ' + ' '.join([A, B, A, B]) + ' Fmaj7 G Am E')
    s.dynamics((4, .35, .4), (8, .5, .55), (8, .6, .66), (8, .7, .75), (8, .8, .8), (4, .5, .35))
    s.inst('mar', 12, pan=40, rev=.3, kind='pluck', vol=100)
    s.inst('vib', 11, pan=66, rev=.42, kind='pluck', vol=96)
    s.inst('cel', 8, pan=84, rev=.5, vol=68, kind='pluck')
    s.inst('pad', 89, pan=64, rev=.5, vol=70, hp=120)
    s.inst('pizz', 45, bank=40, pan=74, rev=.25, kind='pluck', vol=92, hp=40)
    S = s.strings('str', 49, vol=78, rev=.42)
    s.inst('fl', 73, bank=17, pan=50, rev=.42, vol=86)
    s.inst('glock', 9, pan=90, rev=.45, vol=52, kind='pluck')
    s.inst('drum', 48, ch=9, pan=64, rev=.2, vol=70, kind='perc', hp=60)
    # dorian riddle: the raised sixth (F#) keeps it curious rather than sad
    SA = ['A4:.5 C5:.5 E5:1 r:.5 G5:.5 E5:1', 'F#5:1.5 E5:.5 D5:1 A4:1', 'C5:.5 E5:.5 A5:1 r:.5 B5:.5 A5:1', 'F#5:3 r:1',
          'E5:.5 F5:.5 A5:1 C6:1 B5:1', 'D6:1.5 B5:.5 G5:2', 'B4:.5 D5:.5 E5:1 G5:1 F#5:1', 'G#5:3 r:1']
    SB = ['C6:1 A5:.5 F5:.5 D5:2', 'D5:.5 E5:.5 G5:1 B5:2', 'A5:1 G5:.5 F5:.5 E5:1 C5:1', 'D5:4',
          'F5:.5 A5:.5 C6:1 E6:1 D6:1', 'B5:1.5 G5:.5 E5:2', 'A5:1 C6:1 F6:1 E6:1', 'G#5:2 B5:2']
    s.arp('mar', R(1, 40), pat=(0, 2, 1, 3, 0, 4, 1, 3), step=.5, lo=57, hi=81, n=3, v=54, dur=.4, accent=10)
    s.line('vib', 5, SA, v=76)
    s.line('vib', 13, SB, v=78); s.line('cel', 13, SB, v=40, sh=12); s.pad('pad', R(13, 20), lo=52, hi=69, n=3, v=42)
    s.line('fl', 21, SA, v=74, sh=12, leg=1.02); s.pad('pad', R(21, 28), lo=52, hi=69, n=3, v=46)
    s.bass('pizz', R(13, 36), pat=((0, .5, 'r'), (1.5, .5, '5'), (2, .5, 'r'), (3, .5, '8')), octv=2, v=60)
    s.line('vib', 29, SB, v=82); s.line('fl', 29, ['F5:4', 'G5:4', 'A5:4', 'B5:4', 'A5:4', 'G5:4', 'A5:2 C6:2', 'B5:4'], v=52)
    s.pad('str', R(29, 36), lo=48, hi=72, n=4, v=50, sections=S)
    for b in (29, 31, 33, 35): s.mel('glock', b, 'E7:1 r:3', 38)
    s.pad('pad', R(37, 40), lo=52, hi=69, n=3, v=40)
    for b in R(21, 36):
        for k in range(4): s.hit('drum', b * 4 + k + .5, 76, 26 + (10 if k == 2 else 0), .2)
    for k in S + ['pad', 'fl']: s.express(k, per=8)
    return s


def combat(Song):
    s = Song('combat', 150, 4, target=.12)
    A = 'Dm C Bb A Gm Bb A Dm'
    s.chords('Dm Dm ' + ' '.join([A, A, A]) + ' Gm A Bb A Gm A')
    s.dynamics((2, .6, .7), (8, .72, .78), (8, .82, .88), (8, .9, .95), (6, .8, 1))
    s.inst('ost', 48, bank=21, pan=44, rev=.24, vol=104, hp=140)
    s.inst('ost2', 48, bank=31, pan=66, rev=.22, vol=96, hp=100)
    s.inst('vc', 48, bank=41, pan=82, rev=.2, vol=104, hp=45)
    s.inst('cb', 48, bank=51, pan=72, rev=.18, vol=96, hp=35)
    s.inst('horn', 60, bank=17, pan=38, rev=.32, vol=110)
    s.inst('tpt', 56, bank=17, pan=72, rev=.32, vol=92, hp=200)
    s.inst('trb', 57, bank=17, pan=60, rev=.28, vol=100, hp=60)
    s.inst('vln', 48, bank=21, pan=48, rev=.32, vol=100, hp=160)
    s.inst('timp', 47, pan=64, rev=.28, vol=106, kind='perc', hp=30)
    s.inst('taiko', 116, pan=58, rev=.24, vol=104, kind='perc', hp=35)
    s.inst('bd', 116, bank=8, pan=64, rev=.3, vol=110, kind='perc', hp=30)
    s.inst('drum', 48, ch=9, pan=66, rev=.26, vol=90, kind='perc', hp=60)
    TM = ['D5:1.5 E5:.5 F5:1 A5:1', 'G5:1.5 F5:.5 E5:2', 'F5:1 D5:1 Bb4:1 D5:1', 'C#5:2 E5:2', 'G5:1.5 A5:.5 Bb5:1 G5:1', 'D6:2 Bb5:2', 'A5:1.5 G5:.5 F5:1 E5:1', 'D5:4']
    for b in R(1, 32):
        for st, d, c in s.prog[b]:
            r, q, _ = c; base = 12 * 4 + r
            if base > 62: base -= 12
            # driving string figure: accented groups of 3+3+2 eighths, violins and violas in octaves
            acc = [1, 0, 0, 1, 0, 0, 1, 0]
            for k, iv in enumerate([0, 0, q[2], 0, q[1], 0, q[2], 12]):
                t = b * 4 + k * .5; vv = s.vel(88 if acc[k] else 62, t)
                s.note('ost', t, .42, base + iv + 12, vv); s.note('ost2', t, .42, base + iv, vv - 4)
            for k in range(8): s.note('vc', b * 4 + k * .5, .44, 12 * 3 + r - (12 if r > 4 else 0), s.vel(84 if acc[k] else 60, b * 4))
        s.hit('taiko', b * 4, 48, 100, .6); s.hit('taiko', b * 4 + 1.5, 45, 78, .4); s.hit('taiko', b * 4 + 3, 48, 88, .5)
        s.hit('bd', b * 4, 36, 70, 1)
        if b % 4 == 3:
            for k in range(8): s.hit('drum', b * 4 + 2 + k * .25, 38, 34 + k * 5 + (6 if k % 2 == 0 else 0), .2)
        if b % 8 == 2: s.hit('drum', b * 4, 57, 70, 2)
    s.bass('cb', R(1, 32), pat=((0, 2, 'r'), (2, 2, 'r')), octv=1, v=80)
    s.line('horn', 3, TM, v=96, leg=1.02)
    s.pad('trb', R(3, 10), lo=45, hi=60, n=1, v=70, rhythm=[(0, .5), (1.5, .5)])
    s.line('vln', 11, TM, v=96, sh=12, leg=1.02); s.line('horn', 11, ['F4:4', 'E4:4', 'D4:4', 'E4:4', 'D4:4', 'F4:4', 'E4:4', 'F4:4'], v=80)
    s.pad('trb', R(11, 18), lo=45, hi=62, n=1, v=76, rhythm=[(0, .5), (1.5, .5), (3, .5)])
    s.line('tpt', 19, TM, v=92); s.line('vln', 19, TM, v=88, sh=12, leg=1.02); s.line('horn', 19, TM, v=84, sh=-12)
    s.pad('trb', R(19, 26), lo=45, hi=62, n=1, v=82, rhythm=[(0, .5), (1.5, .5), (3, .5)])
    s.line('horn', 27, ['D5:2 Bb4:2', 'C#5:2 E5:2', 'F5:2 D5:2', 'E5:4', 'G5:2 D5:2', 'E5:2 C#5:2'], v=90)
    s.pad('trb', R(27, 32), lo=45, hi=62, n=1, v=86, rhythm=[(0, 1), (2, 1)])
    s.roll('timp', 30 * 4, 8, 45, 46, 104); s.hit('timp', 2 * 4, 38, 96, 1.5); s.hit('timp', 18 * 4, 38, 96, 1.5)
    for k in ('horn', 'vln', 'tpt', 'trb'): s.express(k, base=.95, swell=.1, per=8)
    for k in ('ost', 'ost2', 'vc', 'cb'): s.express(k, base=1, swell=.05, per=4)
    return s


def boss(Song):
    s = Song('boss', 160, 4, target=.125)
    A = 'Cm Abmaj7 Fm G Cm Eb Fm|G Cm'
    B = 'Ab Bb Gm Cm Ab Bb G G'
    s.chords('Cm Cm Ab G ' + ' '.join([A, A, B, A]) + ' Ab Bb G G7')
    s.dynamics((4, .6, .75), (8, .78, .82), (8, .86, .9), (8, .82, .9), (8, .95, 1), (4, .9, 1))
    s.inst('ost', 48, bank=21, pan=44, rev=.22, vol=104, hp=140)
    s.inst('ost2', 48, bank=31, pan=66, rev=.2, vol=96, hp=100)
    s.inst('lo', 48, bank=51, pan=72, rev=.16, vol=100, hp=30)
    s.inst('choir', 52, bank=17, pan=64, rev=.45, vol=100, hp=120)
    s.inst('organ', 19, pan=64, rev=.5, vol=56, hp=60)
    s.inst('trb', 57, bank=17, pan=58, rev=.26, vol=104, hp=50)
    s.inst('tuba', 58, pan=66, rev=.2, vol=90, hp=30)
    s.inst('horn', 60, bank=17, pan=38, rev=.32, vol=112)
    s.inst('tpt', 56, bank=17, pan=74, rev=.32, vol=98, hp=200)
    s.inst('vln', 48, bank=21, pan=48, rev=.3, vol=104, hp=160)
    s.inst('timp', 47, pan=64, rev=.26, vol=108, kind='perc', hp=30)
    s.inst('taiko', 116, pan=58, rev=.22, vol=110, kind='perc', hp=30)
    s.inst('bd', 116, bank=8, pan=64, rev=.3, vol=112, kind='perc', hp=30)
    s.inst('drum', 48, ch=9, pan=66, rev=.26, vol=94, kind='perc', hp=60)
    BM = ['G4:1 C5:1 D5:.5 Eb5:1.5', 'D5:1 C5:.5 Ab4:.5 G4:2', 'Ab4:1 C5:1 F5:1.5 Eb5:.5', 'D5:3 r:1',
          'G4:1 C5:1 D5:.5 Eb5:1.5', 'G5:1.5 F5:.5 Eb5:1 D5:1', 'F5:1 Eb5:.5 D5:.5 C5:1 B4:1', 'C5:4']
    BB = ['Eb5:2 C5:2', 'D5:2 Bb4:2', 'G4:1 Bb4:1 D5:2', 'C5:4', 'Eb5:2 C5:2', 'F5:2 D5:2', 'D5:1 C5:1 B4:1 G4:1', 'B4:4']
    for b in R(1, 40):
        for st, d, c in s.prog[b]:
            r, q, _ = c; base = 12 * 4 + r
            if base > 62: base -= 12
            acc = [1, 0, 0, 1, 0, 0, 1, 0]
            for k, iv in enumerate([0, q[2], 12, q[2], 0, q[1], q[2], 12][:int(d * 2)]):
                t = b * 4 + st + k * .5; vv = s.vel(90 if acc[k] else 66, t)
                s.note('ost', t, .4, base + iv + 12, vv); s.note('ost2', t, .4, base + iv, vv - 4)
        s.hit('taiko', b * 4, 48, 106, .6); s.hit('taiko', b * 4 + .75, 45, 80, .4); s.hit('taiko', b * 4 + 2, 48, 94, .5); s.hit('taiko', b * 4 + 2.5, 45, 78, .4)
        if b % 2 == 0: s.hit('bd', b * 4, 36, 70 + 8 * (b % 4 == 0), 1)
        if b % 4 == 0: s.hit('drum', b * 4, 57, 80, 2)
        if b % 8 == 7:
            for k in range(8): s.hit('drum', b * 4 + 2 + k * .25, 38, 38 + k * 6 + (6 if k % 2 == 0 else 0), .2)
    s.bass('lo', R(1, 40), pat=((0, .9, 'r'), (1.5, .45, 'r'), (2, .9, 'r'), (3, .45, '5'), (3.5, .45, '8')), octv=1, v=80)
    s.bass('tuba', R(1, 40), pat=((0, 2, 'r'), (2, 2, 'r')), octv=1, v=62)
    s.pad('choir', R(1, 40), lo=55, hi=74, n=4, v=78); s.express('choir', base=.95, swell=.2, per=8)
    s.pad('organ', R(1, 4), lo=48, hi=67, n=4, v=56); s.pad('organ', R(29, 40), lo=48, hi=67, n=4, v=56)
    s.roll('timp', 0, 7.5, 36, 50, 100)
    s.line('trb', 5, BM, v=100, sh=-12, leg=1.02)
    s.line('horn', 13, BM, v=104, leg=1.02); s.pad('trb', R(13, 20), lo=43, hi=60, n=1, v=80, rhythm=[(0, .5), (1.5, .5), (3, .5)])
    s.line('vln', 21, BB, v=98, sh=12, leg=1.02); s.line('horn', 21, BB, v=86, leg=1.02); s.pad('trb', R(21, 28), lo=43, hi=60, n=1, v=84, rhythm=[(0, 1), (2, 1)])
    s.line('tpt', 29, BM, v=98, sh=12); s.line('horn', 29, BM, v=98); s.line('vln', 29, BM, v=92, sh=12, leg=1.02); s.line('trb', 29, BM, v=90, sh=-12)
    s.line('horn', 37, ['Ab4:4', 'Bb4:4', 'B4:4', 'D5:4'], v=96); s.pad('trb', R(37, 40), lo=43, hi=60, n=1, v=90)
    s.roll('timp', 39 * 4, 4, 43, 60, 116)
    for k in ('horn', 'vln', 'tpt', 'trb', 'organ'): s.express(k, base=.95, swell=.1, per=8)
    for k in ('ost', 'ost2', 'lo'): s.express(k, base=1, swell=.05, per=4)
    return s


def space(Song):
    s = Song('space', 62, 4, target=.075)
    s.chords('D E/D D E/D Bm7 Gmaj7 Em7 Asus4 ' + THEME_CH + ' Gmaj7 E/G# Gmaj7 Asus4')
    s.dynamics((4, .3, .35), (4, .4, .45), (8, .5, .6), (4, .4, .3))
    s.inst('pad', 89, pan=64, rev=.6, vol=74, hp=90)
    s.inst('choir', 53, bank=17, pan=64, rev=.65, vol=78, hp=150)
    s.inst('harp', 46, pan=36, rev=.55, vol=86, kind='pluck')
    s.inst('cel', 8, pan=72, rev=.6, vol=84, kind='pluck')
    s.inst('glock', 9, pan=92, rev=.65, vol=48, kind='pluck')
    S = s.strings('str', 49, vol=78, rev=.55)
    s.inst('vc', 49, bank=41, pan=78, rev=.45, vol=76, hp=40)
    s.pad('pad', R(1, 20), lo=50, hi=69, n=4, v=52); s.express('pad', per=8, swell=.3)
    s.pad('choir', R(5, 20), lo=59, hi=76, n=3, v=48); s.express('choir', per=8, swell=.35)
    s.arp('harp', R(1, 20), pat=(0, 1, 2, 3, 4, 5, 6, 7), step=1, lo=50, hi=86, n=4, v=42, dur=3)
    s.line('cel', 1, ['F#6:4', 'G#6:2 E6:2', 'F#6:4', 'r:4', 'D6:2 F#6:2', 'B6:4', 'G6:2 B6:2', 'A6:4'], v=54)
    s.line('cel', 9, THEME, v=60, sh=12)
    s.pad('str', R(9, 20), lo=48, hi=69, n=4, v=42, sections=S)
    s.bass('vc', R(9, 20), pat=((0, 4, 'r'),), octv=2, v=46)
    s.line('cel', 17, ['B6:4', 'G#6:4', 'B6:2 D7:2', 'C#7:4'], v=46)
    for b in (2, 6, 10, 14, 18): s.mel('glock', b, 'r:3 A7:1', 32)
    for k in S + ['vc']: s.express(k, per=8, swell=.25)
    return s


SONGS = [title, field, village, forest, night, shrine, combat, boss, space]
