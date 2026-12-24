#!/usr/bin/env python3
"""Trilha do Reels de Natal (sintetizada, sem direitos autorais).

Melodia tradicional "We Wish You a Merry Christmas" (domínio público) em caixa de música/celesta,
valsa suave em Sol maior, pad quente, guizos de trenó, whoosh da cortina e brilhos na entrada do título.
Uso: python3 natal_trilha.py saida.wav [duracao_em_segundos=16.4]
"""
import sys, wave
import numpy as np

SR = 48000
DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 16.4
OUT = sys.argv[1] if len(sys.argv) > 1 else "natal.wav"
BPM = 126
BEAT = 60 / BPM
T_PICKUP = 3.55                 # compasso 1 cai em ~4.03 s; compasso 2 ("Christ-mas") em ~5.46 s = título
rng = np.random.default_rng(1224)
N = int((DUR + 4) * SR)
L = np.zeros(N); R = np.zeros(N)

hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)

def put(sig, t0, pan=0.0, gain=1.0):
    i = int(t0 * SR)
    if i < 0 or i >= N: return
    seg = sig[: N - i] * gain
    L[i:i + len(seg)] += seg * np.sqrt(0.5 * (1 - pan))
    R[i:i + len(seg)] += seg * np.sqrt(0.5 * (1 + pan))

def tt(d): return np.arange(int(d * SR)) / SR

def celesta(m, dur, vel=1.0):
    t = tt(dur + 2.0); f = hz(m)
    s = np.sin(2*np.pi*f*t) + .42*np.sin(2*np.pi*2*f*t) + .2*np.sin(2*np.pi*3.01*f*t) + .1*np.sin(2*np.pi*4.2*f*t)*np.exp(-t*14)
    env = (1 - np.exp(-t*900)) * (.7*np.exp(-t/.55) + .3*np.exp(-t/1.9))
    rel = np.clip((dur + .5 - t) / .5, 0, 1)
    return s * env * rel * vel

def epiano(m, dur, vel=1.0):
    t = tt(dur + 1.2); f = hz(m)
    idx = 1.2 * vel * np.exp(-t * 4)
    s = np.sin(2*np.pi*f*t + idx*np.sin(2*np.pi*f*t)) + .15*np.sin(2*np.pi*2*f*t)*np.exp(-t*5)
    env = (1 - np.exp(-t*300)) * np.exp(-t*1.8)
    rel = np.clip((dur + .4 - t) / .4, 0, 1)
    return s * env * rel * vel

def pad(ms, dur, att=1.0):
    t = tt(dur + 1.6); out = np.zeros(len(t))
    for m in ms:
        for det in (-.08, 0, .09):
            f = hz(m) * 2 ** (det / 12)
            out += np.sin(2*np.pi*f*t) + .3*np.sin(2*np.pi*2*f*t)
    env = np.clip(t / att, 0, 1) * np.clip((dur + 1.4 - t) / 1.4, 0, 1)
    return out * env * (.92 + .08*np.sin(2*np.pi*.21*t)) / (len(ms) * 3)

def bass(m, dur):
    t = tt(dur + .4); f = hz(m)
    s = np.sin(2*np.pi*f*t) + .14*np.sin(2*np.pi*2*f*t)
    return s * np.clip(t/.03, 0, 1) * np.exp(-t*1.1) * np.clip((dur + .3 - t)/.3, 0, 1)

def bell_hit(f0, dur=.5, vel=1.0):
    t = tt(dur)
    return sum(a*np.sin(2*np.pi*f0*r*t) for a, r in ((1,1),(.5,2.76),(.3,5.4),(.2,8.93))) * np.exp(-t/(dur/4.5)) * (1-np.exp(-t*2500)) * vel

def jingle(t0, vel=1.0, hits=7, spread=.11):
    for k in range(hits):
        t = tt(.16)
        fs = rng.uniform(3600, 8200, 5)
        s = sum(np.sin(2*np.pi*f*t + rng.uniform(0, 6.28)) for f in fs)
        n = rng.standard_normal(len(t)); n = n - np.convolve(n, np.ones(5)/5, "same")
        sig = (s*.18 + n*.5) * np.exp(-t*34) * (1 - np.exp(-t*3000))
        put(sig, t0 + k*spread/hits + rng.uniform(0, .008), rng.uniform(-.6, .6), vel * (.7 + .3*rng.random()))

def whoosh(t0, dur, peak):
    n = int(dur * SR); x = rng.standard_normal(n); y = np.zeros(n)
    st = 0.0; tt_ = np.arange(n) / SR
    cut = 260 + 3600 * np.exp(-((tt_ - peak) / (dur * .26))**2)
    a = 1 - np.exp(-2*np.pi*cut/SR)
    for i in range(n):
        st += a[i] * (x[i] - st); y[i] = st
    env = np.exp(-((tt_ - peak) / (dur * .24))**2)
    put(y * env * 3.2, t0, 0.0, .55)

def thump(t0, vel=1.0):
    t = tt(.5)
    s = np.sin(2*np.pi*(62 + 30*np.exp(-t*18))*t) * np.exp(-t*9)
    n = rng.standard_normal(len(t)); n = np.convolve(n, np.ones(40)/40, "same") * np.exp(-t*14) * 4
    put((s + .5*n) * vel, t0, 0, .55)

# ---------- introdução: pad suave + trenó passando (guizos panoramizados, whoosh no centro) ----------
T_S0, T_S1 = .3, 4.1                                 # mesmo voo do vídeo
def sleigh_pan(t):
    u = np.clip((t - T_S0) / (T_S1 - T_S0), 0, 1); e = .78*u + .22*(.5 - .5*np.cos(np.pi*u))
    return float(np.clip(((-570 + 2310*e) - 540) / 760, -1, 1))
put(pad([43, 55, 59, 62, 67], 4.6, att=2.4), 0.0, 0, .15)
jt = T_S0
while jt < T_S1 + .2:
    near = 1 - min(1, abs(jt - 2.2) / 2.2)           # mais alto perto do centro
    k = .25 + .75 * near
    pan = .85 * sleigh_pan(jt)
    n = 5 + int(4 * near)
    for h in range(n):
        tt_ = tt(.16); fs = rng.uniform(3600, 8200, 5)
        sg = sum(np.sin(2*np.pi*f*tt_ + rng.uniform(0, 6.28)) for f in fs)
        nz = rng.standard_normal(len(tt_)); nz = nz - np.convolve(nz, np.ones(5)/5, "same")
        sig = (sg*.18 + nz*.5) * np.exp(-tt_*34) * (1 - np.exp(-tt_*3000))
        put(sig, jt + h*.15/n + rng.uniform(0, .008), pan, .55 * k * (.7 + .3*rng.random()))
    jt += .15 + .03 * rng.random()
whoosh(1.2, 2.6, 2.2)
for k in range(14):                                  # faíscas do rastro
    tk = .8 + k * .25
    put(bell_hit(hz(88 + (k * 7) % 14), .6, .6), tk, .8 * sleigh_pan(tk), .045)
for k, m in enumerate([67, 71, 74, 79]):             # arpejo quando a cena aparece
    put(celesta(m, .6, .8), 3.4 + k*.2, -.2 + k*.13, .09)

# ---------- melodia (We Wish You a Merry Christmas) ----------
D4, E4, Fs4, G4, A4, B4, C5 = 62, 64, 66, 67, 69, 71, 72
MEL = [  # (batida a partir do início do compasso, nota, duração em batidas)
    [(0, G4, 1), (1, G4, .5), (1.5, A4, .5), (2, G4, .5), (2.5, Fs4, .5)],
    [(0, E4, 1), (1, E4, 1), (2, E4, 1)],
    [(0, A4, 1), (1, A4, .5), (1.5, B4, .5), (2, A4, .5), (2.5, G4, .5)],
    [(0, Fs4, 1), (1, D4, 1), (2, D4, 1)],
    [(0, B4, 1), (1, B4, .5), (1.5, C5, .5), (2, B4, .5), (2.5, A4, .5)],
    [(0, G4, 1), (1, E4, 1), (2, D4, .5), (2.5, D4, .5)],
    [(0, E4, 1), (1, A4, 1), (2, Fs4, 1)],
    [(0, G4, 3)],
]
CH = [  # baixo, acorde
    (43, [55, 59, 62]), (48, [52, 55, 60]), (50, [54, 57, 62]), (50, [54, 57, 62]),
    (43, [55, 59, 62]), (48, [52, 55, 60]), (50, [54, 57, 62]), (43, [55, 59, 62, 67]),
]
T1 = T_PICKUP + BEAT
put(celesta(D4 + 12, BEAT, .9), T_PICKUP, .18, .30); put(epiano(D4, BEAT, .8), T_PICKUP, 0, .10)
for b, notes in enumerate(MEL):
    tb = T1 + b * 3 * BEAT
    bs, ch = CH[b]
    put(bass(bs, 1.4 * BEAT), tb, 0, .34)
    for k in (1, 2):
        for m in ch[:3]:
            put(epiano(m, .8 * BEAT, .55), tb + k * BEAT + (m % 3) * .006, -.15, .06)
    put(pad(ch, 3 * BEAT, att=.5), tb, 0, .11)
    for off, m, d in notes:
        pan = .22 * (1 if m % 2 else -1)
        put(celesta(m + 12, d * BEAT, 1.0), tb + off * BEAT, pan, .30)
        put(epiano(m, d * BEAT, .8), tb + off * BEAT, 0, .10)
    if b % 2 == 0:
        jingle(tb, .28, hits=5, spread=.12); jingle(tb + 1.5 * BEAT, .18, hits=4, spread=.1)
    else:
        jingle(tb + .5 * BEAT, .2, hits=4, spread=.1)

# ---------- brilhos: árvore acendendo, título e final ----------
for k in range(16):
    put(bell_hit(hz(86 + (k * 5) % 12), .7, .6), 3.7 + k * .15 + rng.uniform(0, .05), rng.uniform(-.7, .7), .05)
def sparkle(t0, v=1.0):
    for k, m in enumerate([79, 83, 86, 91, 95]):
        put(bell_hit(hz(m), 1.1, .9), t0 + k * .075, -.4 + k * .2, .17 * v)
sparkle(5.46); sparkle(14.12, 1.3)
t_end = T1 + 7 * 3 * BEAT
put(celesta(G4 + 12, 3.5, 1.0), t_end, .1, .26); put(celesta(G4 + 24, 3.5, .8), t_end + .01, -.1, .12)
put(pad([43, 55, 59, 62, 67, 74], 3.2, att=.3), t_end, 0, .13)

# ---------- reverb por convolução + eco discreto ----------
def conv(x, ir):
    n = 1 << int(np.ceil(np.log2(len(x) + len(ir))))
    return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[: len(x)]
t = np.arange(int(2.6 * SR)) / SR
irL = rng.standard_normal(len(t)) * np.exp(-t / .7); irR = rng.standard_normal(len(t)) * np.exp(-t / .7)
irL[:int(.014*SR)] = 0; irR[:int(.02*SR)] = 0
wl, wr = conv(L, irL), conv(R, irR)
wl /= np.abs(wl).max() + 1e-9; wr /= np.abs(wr).max() + 1e-9
dry = max(np.abs(L).max(), np.abs(R).max())
mixL = L / dry + .28 * wl; mixR = R / dry + .28 * wr
d = int(.75 * BEAT * SR)
for i in range(1, 4):
    g = .22 ** i
    mixL[d*i:] += mixR[: N - d*i] * g * .4; mixR[d*i:] += mixL[: N - d*i] * g * .4

out = np.stack([mixL, mixR], 1)[: int(DUR * SR)]
out /= np.abs(out).max() / .88
fi, fo = int(.25 * SR), int(1.5 * SR)
out[:fi] *= np.linspace(0, 1, fi)[:, None]; out[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.4
pcm = (out * 32767).astype("<i2")
with wave.open(OUT, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print("ok", OUT, f"{DUR:.1f}s")
