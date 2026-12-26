# Writes the two tunes as sound files. Run: python3 make_music.py (needs numpy, scipy, ffmpeg)
import numpy as np, subprocess, os
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
R = 44100; rng = np.random.default_rng(7); here = os.path.dirname(os.path.abspath(__file__)); PAD = .25
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def filt(x, f, kind="lowpass"): return sosfilt(butter(2, f, kind, fs=R, output="sos"), x)
class Tune:
    def __init__(s, bpm, bars): s.beat = 60 / bpm; s.n = round(bars * 4 * s.beat * R); s.dry = np.zeros((2, s.n)); s.wet = np.zeros((2, s.n))
    def put(s, b, x, side=0, send=.3): # adds a sound at a beat; anything past the end wraps to the start, so the loop has no gap
        i = (round(b * s.beat * R) + np.arange(len(x))) % s.n; a = (side + 1) * np.pi / 4
        for ch, k in enumerate((np.cos(a), np.sin(a))): np.add.at(s.dry[ch], i, x * k); np.add.at(s.wet[ch], i, x * k * send)
    def note(s, b, midi, beats, vol, wave="sine", attack=.01, pluck=False, cut=0, detune=0, side=0, send=.3, slide=0, vib=0):
        rel = .02 if pluck else max(.05, attack); m = int((beats * s.beat + rel) * R); t = np.arange(m) / R; f0 = hz(midi) * 2 ** (detune / 1200); f = f0 * (slide / f0) ** (t / t[-1]) if slide else f0 * (1 + vib * .006 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / .5)); ph = np.cumsum(np.broadcast_to(f, m)) / R
        if wave == "sine": x = np.sin(2 * np.pi * ph)
        else:
            x = np.zeros(m); top = min(24, int((min(cut * 3, 9000) if cut else 9000) / f0)); ks = range(1, max(2, top + 1), 1 if wave == "saw" else 2)
            for k in ks: x += np.sin(2 * np.pi * k * ph) / (k if wave == "saw" else k * k * (-1) ** ((k - 1) // 2))
        if cut: x = filt(x, cut)
        e = np.minimum(1, t / attack) * (np.exp(-6.9 * t / t[-1]) if pluck else 1) * np.minimum(1, (t[-1] - t) / rel); s.put(b, x * e * vol, side, send)
    def hit(s, b, length, vol, f, kind="lowpass", side=0, send=.1):
        m = int(length * R); t = np.arange(m) / R; s.put(b, filt(rng.standard_normal(m), f, kind) * np.exp(-6.9 * t / length) * vol, side, send)
    def save(s, name, loud):
        m = int(2.4 * R); out = np.zeros_like(s.dry)
        for ch in (0, 1): e = rng.standard_normal(m) * (1 - np.arange(m) / m) ** 3; e = filt(e, 5000); e /= np.sqrt((e ** 2).sum()); w = np.tile(s.wet[ch], 2); out[ch] = s.dry[ch] + fftconvolve(w, e)[s.n:2 * s.n]
        out *= loud / np.sqrt((out ** 2).mean()); out = np.tanh(out * 1.1) / 1.1; p = int(PAD * R); y = np.concatenate([out[:, -p:], out, out[:, :p]], 1).T
        wav = f"/tmp/{name}.wav"; wavfile.write(wav, R, (np.clip(y, -1, 1) * 32767).astype(np.int16)); subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-b:a", "80k", os.path.join(here, name + ".mp3")], check=True); print(name, "seconds", s.n / R, "peak", round(abs(out).max(), 2))
c = Tune(72, 16) # calm: harp, soft strings and a slow flute
chords = [[50, 57, 62, 66, 69], [47, 54, 62, 66, 69], [43, 55, 59, 62, 66], [45, 57, 61, 64, 69], [50, 57, 62, 66, 73], [52, 55, 59, 62, 67], [43, 55, 59, 62, 69], [45, 57, 62, 64, 69]]
for bar in range(16):
    q = chords[bar % 8]; b = bar * 4; c.note(b, q[0], 3.8, .13, attack=.25, send=.15)
    for i, m in enumerate(q[1:]):
        for d in (-6, 6): c.note(b, m, 4, .05, "tri", 1.1, cut=900, detune=d, side=(i - 1.5) * .3, send=.6)
    for i, k in enumerate([0, 2, 3, 4, 3, 2, 1, 3]):
        if bar % 4 == 3 and i > 5: continue
        sd = .35 if i % 2 else -.35; c.note(b + i / 2, q[k] + 12, 2.6, .1 - (i % 2) * .03, "tri", pluck=True, side=sd, send=.6); c.note(b + i / 2, q[k] + 24, 1.2, .02, pluck=True, side=sd, send=.6)
for b, m, l in [(0, 81, 3), (3, 78, 1), (4, 76, 2), (6, 74, 2), (8, 78, 3), (11, 76, 1), (12, 76, 4), (16, 81, 2), (18, 85, 2), (20, 83, 3), (23, 79, 1), (24, 78, 2), (26, 74, 2), (28, 76, 3.5), (36, 74, 2), (38, 78, 2), (40, 79, 3), (43, 78, 1), (44, 76, 4), (48, 78, 2), (50, 81, 2), (52, 79, 2), (54, 76, 2), (56, 74, 4)]:
    c.note(b, m, l * .95, .075, attack=.14, side=.12, send=.8, vib=1); c.note(b, m + 12, l * .9, .009, attack=.2, side=.12, send=.8, vib=1)
c.save("calm", .11)
f = Tune(140, 16) # fighting: war drums, low strings and horns
roots = [38, 38, 34, 36, 38, 38, 31, 33]; minor = [[62, 65, 69], [62, 65, 69], [58, 62, 65], [60, 64, 67], [62, 65, 69], [62, 65, 69], [58, 62, 67], [57, 61, 64]]
def drum(b, v): f.note(b, 45, .8, .6 * v, attack=.004, pluck=True, slide=44, send=.25); f.hit(b, .1, .3 * v, 500, send=.25)
for bar in range(16):
    b = bar * 4; r = roots[bar % 8]; q = minor[bar % 8]
    for k, v in [(0, 1), (.75, .55), (1.5, .8), (2.5, .9), (3, .6), (3.5, .7)]: drum(b + k, v)
    for k in (1, 3): f.hit(b + k, .18, .1, [900, 3500], "bandpass", .1, .3)
    for i in range(8): f.hit(b + i / 2, .04, .05 if i % 2 else .025, 7500, "highpass", -.25, .05)
    if bar % 4 == 3:
        for i in range(8): drum(b + 2 + i / 4, .35 + i * .07)
    for i, k in enumerate([0, 0, 12, 0, 0, 12, 0, 7]):
        for d in (-7, 7): f.note(b + i / 2, r + k, .45, .13, "saw", cut=700, detune=d, side=d / 30, send=.12, pluck=True)
    for i in range(16): f.note(b + i / 4, q[[0, 1, 2, 1][i % 4]] + (12 if bar > 7 else 0), .24, .045, "saw", cut=2100, side=.4, send=.25, pluck=True)
    for i, m in enumerate(q):
        for k in (0, 1.5): f.note(b + k, m, .6, .05, "saw", .02, cut=1500, side=(i - 1) * .35, send=.4)
for b, m, l in [(0, 62, 1.5), (1.5, 65, .5), (2, 69, 2), (4, 67, 1), (5, 65, 1), (6, 64, 2), (8, 65, 1.5), (9.5, 62, .5), (10, 70, 2), (12, 67, 3), (16, 69, 1.5), (17.5, 70, .5), (18, 74, 2), (20, 72, 1), (21, 69, 1), (22, 65, 2), (24, 67, 1.5), (25.5, 70, .5), (26, 74, 2), (28, 73, 3.5)]:
    for k in (0, 32):
        for d in (-5, 5): f.note(b + k, m - (0 if k else 12), l * .92, .085, "saw", .04, cut=1900 if k else 1300, detune=d, side=-.15, send=.5)
f.save("fight", .15)
