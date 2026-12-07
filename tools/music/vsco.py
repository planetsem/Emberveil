"""A small sampler for the VS Chamber Orchestra Community Edition (VSCO-2 CE, CC0) recordings.
Real players, several dynamic layers and round robins: far more convincing than a General MIDI soundfont.

  git clone https://github.com/sgossner/VSCO-2-CE  (about 3.6 GB of WAV)  and point VSCO at it:
  VSCO=/path/to/VSCO-2-CE python3 compose.py

Each patch is a list of folders. Sample names carry the written note (octave conventions differ per
recording, so the real pitch is measured once and cached), a dynamic layer and a round robin.
"""
import os, re, glob, json, wave, numpy as np
from scipy.signal import resample_poly

LIB = os.environ.get('VSCO', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '.cache', 'VSCO-2-CE'))
SR = 44100
NV = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
DYN = {'ppp': 1, 'pp': 2, 'p': 3, 'mp': 4, 'mf': 5, 'soft': 3, 'med': 5, 'f': 6, 'loud': 7, 'ff': 7, 'fff': 8}

# name: (sustain folders, short folders or None, kind, release seconds)
PATCH = {
    'vln':   (['Strings/Violin Section/susVib'], ['Strings/Violin Section/Spic'], 'sus', .5),
    'vla':   (['Strings/Viola Section/susvib'], ['Strings/Viola Section/spic'], 'sus', .5),
    'vc':    (['Strings/Cello Section/susvib'], ['Strings/Cello Section/spic'], 'sus', .7),
    'cb':    (['Strings/Solo Contrabass/SusVib'], ['Strings/Solo Contrabass/Spic'], 'sus', .7),
    'svln':  (['Strings/Solo Violin/Arco Vib'], ['Strings/Solo Violin/spic'], 'sus', .38),
    'vln_tr': (['Strings/Violin Section/Trem'], None, 'sus', .5),
    'vla_tr': (['Strings/Viola Section/trem'], None, 'sus', .5),
    'vln_sp': (['Strings/Violin Section/Spic'], None, 'short', .08),
    'vla_sp': (['Strings/Viola Section/spic'], None, 'short', .08),
    'vc_sp': (['Strings/Cello Section/spic'], None, 'short', .08),
    'cb_sp': (['Strings/Solo Contrabass/Spic'], None, 'short', .08),
    'vln_pz': (['Strings/Violin Section/Pizz'], None, 'pluck', 0),
    'vc_pz': (['Strings/Cello Section/pizzT'], None, 'pluck', 0),
    'cb_pz': (['Strings/Solo Contrabass/Pizz'], None, 'pluck', 0),
    'svln_pz': (['Strings/Solo Violin/Pizz'], None, 'pluck', 0),
    'harp':  (['Strings/Harp'], None, 'pluck', 0),
    'horn':  (['Brass/F Horn/sus'], ['Brass/F Horn/stac'], 'sus', .48),
    'tpt':   (['Brass/Trumpet/sus'], ['Brass/Trumpet/stac'], 'sus', .38),
    'trb':   (['Brass/Tenor Trombone/sus'], ['Brass/Tenor Trombone/stac'], 'sus', .46),
    'tuba':  (['Brass/Tuba/sus'], ['Brass/Tuba/stac'], 'sus', .46),
    'fl':    (['Woodwinds/Flute/susvib'], ['Woodwinds/Flute/stac'], 'sus', .3),
    'ob':    (['Woodwinds/Oboe/Vib'], ['Woodwinds/Oboe/Stacc'], 'sus', .28),
    'cl':    (['Woodwinds/Clarinet/susLong'], ['Woodwinds/Clarinet/stac'], 'sus', .3),
    'bsn':   (['Woodwinds/Bassoon/sus'], ['Woodwinds/Bassoon/stac'], 'sus', .3),
    'glock': (['Percussion/Glock'], None, 'pluck', 0),
    'mar':   (['Percussion/Marimba'], None, 'pluck', 0),
    'xylo':  (['Percussion/Xylo'], None, 'pluck', 0),
    'timp':  (['Percussion/Timpani'], None, 'pluck', 0),
}
# unpitched: name -> glob patterns (relative to LIB), picked by velocity layer
PERC = {
    'bd': ['Percussion/BDrumNewhit_*'],
    'snare': ['Percussion/Snare2-HitSN_*', 'Percussion/**/Snare2-HitSN_*'],
    'roll': ['Percussion/**/Snare2-rollSN_*'],
    'tamb': ['Percussion/**/Tamb1-Hit_*'],
    'crash': ['Percussion/**/cymbal-crash1*'],
    'sus': ['Percussion/**/susCymb1-hitstick_*'],
    'tri': ['Percussion/**/Triangle3-Hit_*'],
    'logh': ['Percussion/LogDrumHi_*'], 'logl': ['Percussion/LogDrumLo_*'],
    'clave': ['Percussion/Claves1_*'],
    'gong': ['Percussion/**/gongHit*'],
    'taiko': ['VSCO 1 Percussion/drums/other/**/EthnicLargeMallet*', 'VSCO 1 Percussion/drums/other/EthnicLargeMallet*'],
    'taikoh': ['VSCO 1 Percussion/drums/other/**/EthnicLargeHand*', 'VSCO 1 Percussion/drums/other/EthnicLargeHand*'],
    'frame': ['VSCO 1 Percussion/drums/other/**/ethnicLowOpen*', 'VSCO 1 Percussion/drums/other/ethnicLowOpen*'],
    'frameh': ['VSCO 1 Percussion/drums/other/**/ethnicHigh*', 'VSCO 1 Percussion/drums/other/ethnicHigh*'],
    'conga': ['Percussion/Conga-HitN_*'],
}

_cache = {}; _idx = None
CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build', 'vsco_index.json')


def load(path):
    if path in _cache: return _cache[path]
    w = wave.open(path); n = w.getnframes(); ch = w.getnchannels(); sw = w.getsampwidth(); fr = w.getframerate()
    raw = w.readframes(n)
    if sw == 2: a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    elif sw == 3:
        b = np.frombuffer(raw, np.uint8).reshape(-1, 3)
        a = ((b[:, 0].astype(np.int32) | (b[:, 1].astype(np.int32) << 8) | (b[:, 2].astype(np.int32) << 16)) << 8 >> 8).astype(np.float32) / 8388608
    else: a = np.frombuffer(raw, np.int32).astype(np.float32) / 2147483648
    a = a.reshape(-1, ch)
    if ch == 1: a = np.repeat(a, 2, 1)
    a = a[:, :2]
    if fr != SR: a = resample_poly(a, SR, fr, axis=0).astype(np.float32)
    # trim the silence before the attack (keep 4 ms)
    env = np.abs(a).max(1); pk = env.max() + 1e-9
    on = int(np.argmax(env > pk * .02)); a = a[max(0, on - int(SR * .004)):]
    _cache[path] = a
    return a


def parse(fn):
    b = os.path.basename(fn)[:-4]; toks = re.split(r'[_\s]', b)
    note = None; vel = 4; rr = 1
    for t in toks:
        m = re.fullmatch(r'([A-G])(#|b)?(-?\d)', t)
        if m and note is None:
            note = 12 * (int(m.group(3)) + 1) + NV[m.group(1)] + (1 if m.group(2) == '#' else -1 if m.group(2) == 'b' else 0)
        elif re.fullmatch(r'v\d', t, re.I): vel = int(t[1:])
        elif re.fullmatch(r'dyn\d', t, re.I): vel = int(t[3:])
        elif t.lower() in DYN: vel = DYN[t.lower()]
        elif re.fullmatch(r'rr\d', t, re.I): rr = int(t[2:])
    return note, vel, rr


def f0(a):
    """rough pitch of a sample: harmonic product spectrum over the first second after the attack"""
    x = a[int(SR * .08):int(SR * 1.1)].mean(1)
    if len(x) < 4096: x = a.mean(1)[:SR]
    x = x * np.hanning(len(x)); n = 1 << 17
    sp = np.abs(np.fft.rfft(x, n)); hps = sp.copy()
    for k in (2, 3):
        d = sp[::k]; hps[:len(d)] *= d
    fr = np.fft.rfftfreq(n, 1 / SR); lo = np.searchsorted(fr, 25); hi = np.searchsorted(fr, 2500)
    return fr[lo + int(np.argmax(hps[lo:hi]))]


def index():
    global _idx
    if _idx is not None: return _idx
    if os.path.exists(CACHE):
        _idx = json.load(open(CACHE)); return _idx
    _idx = {}
    for name, (sus, short, kind, rel) in PATCH.items():
        for fold in sus + (short or []):
            if fold in _idx: continue
            files = sorted(glob.glob(os.path.join(LIB, fold, '*.wav')))
            ents = [(f, *parse(f)) for f in files]
            ents = [e for e in ents if e[1] is not None]
            if fold.endswith('Timpani'):  # unnamed drums: measure every hit
                ents = [(f, None, *parse(f)[1:]) for f in files if 'Hit' in f]
            # octave check: measure a few samples, take the most common offset
            offs = []
            for f, n, v, r in ents[:: max(1, len(ents) // 6)][:8]:
                hz = f0(load(f)); m = 69 + 12 * np.log2(hz / 440)
                if n is None: offs.append(m); continue
                offs.append(int(round((m - n) / 12)) * 12)
            if fold.endswith('Timpani'):
                ents = [(f, int(round(69 + 12 * np.log2(f0(load(f)) / 440))), v, r) for f, n, v, r in ents]; off = 0
            else:
                off = max(set(offs), key=offs.count) if offs else 0
            _idx[fold] = [(os.path.relpath(f, LIB), n + off, v, r) for f, n, v, r in ents]
            print('  vsco', fold, len(ents), 'samples, octave fix', off)
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    json.dump(_idx, open(CACHE, 'w'))
    return _idx


class Picker:
    """chooses the nearest recorded note in the right dynamic layer and rotates round robins"""
    def __init__(s, folders):
        I = index(); s.ents = [e for f in folders for e in I.get(f, [])]
        assert s.ents, folders
        s.layers = sorted({e[2] for e in s.ents}); s.rr = {}

    def pick(s, p, v):
        li = s.layers[min(len(s.layers) - 1, max(0, int(round((v - 30) / 90 * (len(s.layers) - 1)))))]
        cand = [e for e in s.ents if e[2] == li] or s.ents
        best = min(abs(e[1] - p) for e in cand)
        near = [e for e in cand if abs(e[1] - p) == best]
        # prefer sampling a touch above (pitching down sounds more natural than up)
        up = [e for e in near if e[1] >= p]; near = up or near
        k = (near[0][1], li); i = s.rr.get(k, 0); s.rr[k] = i + 1
        e = near[i % len(near)]
        return load(os.path.join(LIB, e[0])), e[1], li, len(s.layers)


def stretch(a, need):
    """make a sustained sample last longer than it was recorded by crossfading its middle"""
    if len(a) >= need: return a
    lo, hi = int(len(a) * .35), int(len(a) * .85); seg = a[lo:hi]; xf = min(int(SR * .25), len(seg) // 3)
    out = a[:hi].copy(); fade = np.linspace(0, 1, xf)[:, None]
    while len(out) < need:
        nxt = seg.copy()
        out[-xf:] = out[-xf:] * (1 - fade) + nxt[:xf] * fade
        out = np.vstack([out, nxt[xf:]])
    return out


def pan2(a, pan):
    """equal-power balance that keeps the recording's own stereo image"""
    x = (pan / 127) * np.pi / 2
    return a * np.array([np.cos(x), np.sin(x)], np.float32) * 1.41


def render(patch, notes, total, spb, pan=64, expr=None, legato=True):
    """notes: (start_s, dur_s, pitch, vel); expr: (times_s, gain) or None -> stereo float32 array"""
    out = np.zeros((total, 2), np.float32)
    if patch in PERC: return perc(patch, notes, total, pan)
    sus, short, kind, rel = PATCH[patch]
    P = Picker(sus); S = Picker(short) if short else None
    notes = sorted(notes); prev_end = -1
    for i, (t, d, p, v) in enumerate(notes):
        # detached short notes get the short articulation; tied (legato) melody notes stay sustained
        nxt = next((n[0] for n in notes[i + 1:i + 6] if n[0] > t + .01), 1e9)
        use_short = S is not None and d < .3 and nxt > t + d + .015
        if use_short and kind == 'sus':
            # a little of the sustained sample under the short one gives the stroke body (marcato, not plucky)
            b, bp, _, _ = P.pick(p, v); r2 = 2 ** ((p - bp) / 12); ln2 = int((max(d, .16) + .14) * SR)
            src2 = np.arange(ln2) * r2; src2 = src2[src2 < len(b) - 1]
            y2 = np.stack([np.interp(src2, np.arange(len(b)), b[:, c]) for c in range(2)], 1)
            k2 = int(SR * .14); y2[-k2:] *= np.linspace(1, 0, min(k2, len(y2)))[:, None] ** 2
            s0 = int(t * SR); e2 = min(total, s0 + len(y2))
            if s0 < total: out[s0:e2] += y2[:e2 - s0] * (max(v, 1) / 100) ** 1.3 * .55
        a, sp, li, nl = (S if use_short else P).pick(p, v)
        ratio = 2 ** ((p - sp) / 12)
        if kind in ('pluck',) or use_short:
            ln = min(len(a), int(SR * 6 * ratio))
            length = int(ln / ratio)
        else:
            length = int((d + rel) * SR) + 8
            a = stretch(a, int(length * ratio) + 16)
        src = np.arange(length) * ratio
        src = src[src < len(a) - 1]
        y = np.stack([np.interp(src, np.arange(len(a)), a[:, c]) for c in range(2)], 1)
        # velocity within the layer, then a gentle curve so soft notes stay soft
        g = (max(v, 1) / 100) ** 1.3 * (1.0 if nl == 1 else .75 + .25 * (li - min(1, li)) / max(1, nl))
        n = len(y)
        if kind == 'sus' and not use_short:
            # legato: a note that follows straight on skips the fresh attack of its sample
            leg = legato and t - prev_end < .04 and i > 0
            if leg:
                off = int(SR * .07); y = y[off:]; n = len(y)
                fi = int(SR * .05); y[:fi] *= np.linspace(0, 1, fi)[:, None] ** .6
            end = int(d * SR); r = int(rel * SR)
            if end < n:
                env = np.ones(n); m = min(r, n - end); x = np.linspace(0, 1, m); env[end:end + m] = np.exp(-3 * x) * (1 - x) ** .5
                env[end + r:] = 0; y = y * env[:, None]
            prev_end = t + d
        else:
            if kind == 'short' or use_short:
                end = int(max(d, .12) * SR * 1.3); r = int(SR * .12)
                if end < n:
                    env = np.ones(n); m = min(r, n - end); env[end:end + m] = np.linspace(1, 0, m); env[end + m:] = 0; y = y * env[:, None]
        s0 = int(t * SR)
        if s0 >= total: continue
        e = min(total, s0 + len(y)); out[s0:e] += y[:e - s0] * g
    if expr is not None:
        tt, gg = expr; out *= np.interp(np.arange(total) / SR, tt, gg).astype(np.float32)[:, None]
    return pan2(out, pan)


def perc(patch, notes, total, pan):
    files = sorted({f for pat in PERC[patch] for f in glob.glob(os.path.join(LIB, pat), recursive=True) if f.endswith('.wav')})
    assert files, patch
    ents = [(f, *parse(f)[1:]) for f in files]
    layers = sorted({e[1] for e in ents}); rr = {}
    out = np.zeros((total, 2), np.float32)
    for t, d, p, v in notes:
        li = layers[min(len(layers) - 1, max(0, int(round((v - 30) / 90 * (len(layers) - 1)))))]
        cand = [e for e in ents if e[1] == li]; i = rr.get(li, 0); rr[li] = i + 1
        a = load(cand[i % len(cand)][0])
        g = (max(v, 1) / 100) ** 1.2
        s0 = int(t * SR)
        if s0 >= total: continue
        e = min(total, s0 + len(a)); out[s0:e] += a[:e - s0] * g
    return pan2(out, pan)
