#!/usr/bin/env python3
"""Trilha original e leve para o Reels (sintetizada, sem direitos autorais).

Piano elétrico suave + pad + baixo + escovinha, em Dó maior, 84 bpm.
Uso: python3 trilha.py saida.wav [duracao_em_segundos]
"""
import sys
import numpy as np

SR = 48000
BPM = 84
BEAT = 60 / BPM
DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 43.0
OUT = sys.argv[1] if len(sys.argv) > 1 else "trilha.wav"
rng = np.random.default_rng(7)

N = int((DUR + 3) * SR)
L = np.zeros(N)
R = np.zeros(N)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def put(sig, t0, pan=0.0, gain=1.0):
    i = int(t0 * SR)
    if i >= N:
        return
    seg = sig[: N - i] * gain
    a = np.sqrt(0.5 * (1 - pan))  # pan -1..1 (potência constante)
    b = np.sqrt(0.5 * (1 + pan))
    L[i:i + len(seg)] += seg * a
    R[i:i + len(seg)] += seg * b


def ep(m, dur, vel=1.0):
    """Piano elétrico (FM suave)."""
    n = int((dur + 1.6) * SR)
    t = np.arange(n) / SR
    f = hz(m)
    env = np.exp(-t * 1.9) * (1 - np.exp(-t * 220))
    idx = 1.4 * vel * np.exp(-t * 4.0)
    s = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t))
    s += 0.18 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 5)
    # soltura suave ao fim da nota
    rel = np.clip((dur + 0.6 - t) / 0.6, 0, 1)
    return s * env * rel * vel


def pad(ms, dur):
    n = int((dur + 1.4) * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for m in ms:
        for det in (-0.07, 0.0, 0.08):
            f = hz(m) * 2 ** (det / 12)
            out += np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)
    env = np.clip(t / 0.9, 0, 1) * np.clip((dur + 1.2 - t) / 1.2, 0, 1)
    trem = 0.92 + 0.08 * np.sin(2 * np.pi * 0.23 * t)
    return out * env * trem / (len(ms) * 3)


def bass(m, dur):
    n = int((dur + 0.4) * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * hz(m) * t) + 0.12 * np.sin(2 * np.pi * 2 * hz(m) * t)
    env = np.clip(t / 0.03, 0, 1) * np.exp(-t * 0.55) * np.clip((dur + 0.3 - t) / 0.3, 0, 1)
    return s * env


def brush(dur=0.09, vel=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = rng.standard_normal(n)
    x = x - np.convolve(x, np.ones(6) / 6, mode="same")  # passa-altas leve
    return x * np.exp(-t * 55) * vel


CH = [  # Cmaj7 | Am7 | Fmaj7 | G6
    [48, 55, 59, 64],
    [45, 55, 60, 64],
    [41, 48, 57, 64],
    [43, 50, 59, 64],
]
ARP = [0, 2, 1, 3, 2, 3, 1, 2]
MEL = [  # (batida, nota midi, duração em batidas) por compasso do ciclo
    [(0, 76, 2), (2, 79, 1.5)],
    [(0, 81, 1.5), (2, 79, 1), (3, 76, 1)],
    [(0, 77, 2), (2, 76, 1), (3, 72, 1)],
    [(0, 74, 2), (2, 76, 2)],
]

bars = int(np.ceil((DUR + 2) / (4 * BEAT)))
for bar in range(bars):
    c = CH[bar % 4]
    cyc = bar // 4
    t0 = bar * 4 * BEAT
    put(pad(c, 4 * BEAT), t0, 0.0, 0.20)
    put(bass(c[0], 4 * BEAT), t0, 0.0, 0.30)
    # arpejo em colcheias, oitava acima
    for k, ix in enumerate(ARP):
        vel = 0.75 + 0.25 * ((k % 2) == 0)
        put(ep(c[ix] + 12, 0.5 * BEAT, vel), t0 + k * BEAT / 2, -0.35 if k % 2 else 0.35, 0.16 * (0.55 if cyc == 0 else 1))
    # melodia suave a partir do 2º ciclo
    if cyc >= 1:
        for b, m, d in MEL[bar % 4]:
            put(ep(m, d * BEAT, 1.0), t0 + b * BEAT, 0.12, 0.19)
    # escovinha leve nos contratempos
    if cyc >= 1:
        for k in range(8):
            if k % 2 == 1:
                put(brush(vel=1.0), t0 + k * BEAT / 2, 0.25 * (-1) ** k, 0.035)

# ---- reverb por convolução (IR sintético) + eco curto ----
def conv(x, ir):
    n = 1 << int(np.ceil(np.log2(len(x) + len(ir))))
    return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[: len(x)]

t = np.arange(int(2.4 * SR)) / SR
irL = rng.standard_normal(len(t)) * np.exp(-t / 0.62)
irR = rng.standard_normal(len(t)) * np.exp(-t / 0.62)
irL[:int(0.012 * SR)] = 0
irR[:int(0.017 * SR)] = 0
wetL, wetR = conv(L, irL), conv(R, irR)
wetL /= np.abs(wetL).max() + 1e-9
wetR /= np.abs(wetR).max() + 1e-9
dry = max(np.abs(L).max(), np.abs(R).max())
mixL = L / dry + 0.55 * wetL * 0.5
mixR = R / dry + 0.55 * wetR * 0.5

# eco ping-pong discreto
d = int(0.75 * BEAT * SR)
for i in range(1, 4):
    g = 0.22 ** i
    mixL[d * i:] += mixR[: N - d * i] * g * 0.5
    mixR[d * i:] += mixL[: N - d * i] * g * 0.5

out = np.stack([mixL, mixR], 1)[: int(DUR * SR)]
out /= np.abs(out).max() / 0.85
# fade-in / fade-out
fi, fo = int(1.4 * SR), int(3.2 * SR)
out[:fi] *= np.linspace(0, 1, fi)[:, None] ** 1.5
out[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5

pcm = (out * 32767).astype("<i2")
import wave
with wave.open(OUT, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print("ok", OUT, f"{DUR:.1f}s")
