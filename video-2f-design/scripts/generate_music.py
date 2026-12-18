"""Gera por código (sem direitos autorais) a trilha eletrônica e os efeitos sonoros.

Saídas em public/audio/:
  music.wav   trilha de 16 s, 120 BPM (intro suave -> beat a partir da cena 2 -> final limpo)
  whoosh.wav  transição curta
  click.wav   clique de mouse

Uso:  python3 scripts/generate_music.py
"""

import json
import math
import os
import subprocess
import wave

import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "audio")
RNG = np.random.default_rng(7)

def load_config():
    js = "import('./src/config.ts').then(m => console.log(JSON.stringify(m.CONFIG)))"
    return json.loads(subprocess.check_output(["node", "--experimental-strip-types", "--no-warnings", "-e", js], cwd=ROOT))


CFG = load_config()
BPM = 120
BEAT = 60 / BPM
DUR = float(CFG["video"]["durationInSeconds"])
DROP = float(CFG["scenes"]["split"]["start"])  # o beat entra junto com a cena 2
OUTRO = float(CFG["scenes"]["final"]["start"])  # a bateria sai na cena final


def note(name):
    names = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}
    n, octave = name[:-1], int(name[-1])
    midi = 12 * (octave + 1) + names[n]
    return 440 * 2 ** ((midi - 69) / 12)


def lp(x, hz, order=2):
    return sosfilt(butter(order, hz, "low", fs=SR, output="sos"), x)


def hp(x, hz, order=2):
    return sosfilt(butter(order, hz, "high", fs=SR, output="sos"), x)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], "band", fs=SR, output="sos"), x)


def env(n, a, r, sustain=True):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4))
    if sustain:
        tail = np.clip((n / SR - t) / max(r, 1e-4), 0, 1)
        return e * tail
    return e * np.exp(-t / r)


def saw(f, n, detune=0.0):
    t = np.arange(n) / SR
    ph = (t * f * (1 + detune)) % 1
    return 2 * ph - 1


def add(buf, sig, at):
    i = int(at * SR)
    j = min(len(buf), i + len(sig))
    if j > i:
        buf[i:j] += sig[: j - i]


# Progressão (1 acorde a cada 2 s): Am - F - C - G (x2)
N_BARS = math.ceil(DUR / (4 * BEAT))
CHORDS = ([["A3", "C4", "E4"], ["F3", "A3", "C4"], ["C4", "E4", "G4"], ["G3", "B3", "D4"]] * 8)[:N_BARS]
ROOTS = (["A1", "F1", "C2", "G1"] * 8)[:N_BARS]


def music():
    n = int(DUR * SR)
    pad = np.zeros(n)
    bass = np.zeros(n)
    drums = np.zeros(n)
    pluck = np.zeros(n)
    t_all = np.arange(n) / SR

    bar = 4 * BEAT
    for b, chord in enumerate(CHORDS):
        start = b * bar
        ln = int((bar + 0.4) * SR)
        for nm in chord:
            f = note(nm)
            s = saw(f, ln, -0.004) + saw(f, ln, 0.004) + 0.5 * saw(f / 2, ln)
            add(pad, s * env(ln, 0.35, 0.5), start)
        # baixo em colcheias, só depois do drop e antes do final
        for k in range(8):
            t0 = start + k * BEAT / 2
            if DROP <= t0 < OUTRO:
                ln2 = int(BEAT / 2 * SR)
                f = note(ROOTS[b])
                tt = np.arange(ln2) / SR
                s = np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * 2 * f * tt)
                add(bass, s * env(ln2, 0.005, 0.18, sustain=False), t0)
        # arpejo pluck em semicolcheias
        seq = chord + [chord[1]]
        for k in range(16):
            t0 = start + k * BEAT / 4
            if t0 < 1.0:
                continue
            ln3 = int(0.22 * SR)
            f = note(seq[k % 4]) * 2
            tt = np.arange(ln3) / SR
            s = np.sign(np.sin(2 * np.pi * f * tt)) * 0.4 + np.sin(2 * np.pi * f * tt)
            add(pluck, s * env(ln3, 0.002, 0.06, sustain=False), t0)

    # bateria
    kick_len = int(0.35 * SR)
    tk = np.arange(kick_len) / SR
    kick = np.sin(2 * np.pi * (45 * tk + 90 * (1 - np.exp(-tk * 30)) / 30)) * np.exp(-tk * 9)
    hat_len = int(0.05 * SR)
    hat = hp(RNG.standard_normal(hat_len), 8000) * np.exp(-np.arange(hat_len) / SR * 90)
    clap_len = int(0.18 * SR)
    clap = bp(RNG.standard_normal(clap_len), 900, 3500) * np.exp(-np.arange(clap_len) / SR * 22)
    duck = np.ones(n)
    beat_count = int(DUR / BEAT)
    for k in range(beat_count):
        t0 = k * BEAT
        if DROP <= t0 < OUTRO:
            add(drums, kick, t0)
            i = int(t0 * SR)
            dl = int(0.25 * SR)
            duck[i:i + dl] = np.minimum(duck[i:i + dl], 0.45 + 0.55 * np.linspace(0, 1, len(duck[i:i + dl])))
            if k % 2 == 1:
                add(drums, clap * 0.35, t0)
        if t0 < OUTRO:
            add(drums, hat * (0.25 if t0 < DROP else 0.4), t0 + BEAT / 2)
            if t0 >= DROP:
                add(drums, hat * 0.15, t0 + BEAT / 4)
                add(drums, hat * 0.15, t0 + 3 * BEAT / 4)

    # riser de ruído antes do drop
    r_len = int(1.2 * SR)
    riser = RNG.standard_normal(r_len)
    sweep = np.linspace(0, 1, r_len)
    riser = bp(riser, 1500, 9000) * sweep ** 2 * 0.25
    add(drums, riser, DROP - 1.2)

    # sino suave no final (acorde de Am9)
    for i_n, nm in enumerate(["A4", "C5", "E5", "B5"]):
        ln = int(3.5 * SR)
        tt = np.arange(ln) / SR
        f = note(nm)
        s = (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 3 * f * tt)) * np.exp(-tt * 1.4)
        add(pluck, s * 0.9, OUTRO + 0.05 + i_n * 0.08)

    pad = lp(pad, 1400) * 0.10 * duck
    bass = lp(bass, 600) * 0.55 * duck
    pluck = lp(pluck, 3800) * 0.12
    mix = pad + bass + pluck + drums * 0.55

    # fade in curto e fade out (o fade final principal é feito no Remotion)
    fade_in = np.minimum(1, t_all / 0.3)
    mix *= fade_in
    mix = np.tanh(mix * 1.2)
    left = mix + 0.002 * np.roll(pad, 300)
    right = mix + 0.002 * np.roll(pad, -300)
    return np.stack([left, right], axis=1)


def whoosh():
    n = int(0.55 * SR)
    x = RNG.standard_normal(n)
    t = np.linspace(0, 1, n)
    shape = np.sin(np.pi * t) ** 2
    out = np.zeros(n)
    # varredura de filtro (em blocos)
    blocks = 24
    for b in range(blocks):
        i, j = b * n // blocks, (b + 1) * n // blocks
        fc = 400 + 5000 * np.sin(np.pi * (b + 0.5) / blocks)
        out[i:j] = bp(x, fc * 0.6, min(fc * 1.6, 20000))[i:j]
    out *= shape * 0.6
    return np.stack([out, out], axis=1)


def click():
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    tick1 = bp(RNG.standard_normal(n), 2000, 7000) * np.exp(-t * 400)
    tick2 = np.zeros(n)
    off = int(0.045 * SR)
    tick2[off:] = (bp(RNG.standard_normal(n - off), 1500, 5000) * np.exp(-t[: n - off] * 500)) * 0.6
    body = np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 250) * 0.4
    out = tick1 + tick2 + body
    out /= np.abs(out).max()
    out *= 0.9
    return np.stack([out, out], axis=1)


def write(name, data):
    peak = np.abs(data).max()
    if peak > 0.98:
        data = data / peak * 0.98
    pcm = (data * 32767).astype(np.int16)
    with wave.open(os.path.join(OUT, name), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print("  ->", name)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    m = music()
    m = m / np.abs(m).max() * 0.89  # normaliza em ~-1 dBFS
    write("music.wav", m)
    write("whoosh.wav", whoosh())
    write("click.wav", click())
