"""Mix for a short: voice + soft synthesized music bed (ducked under the voice) + pops on panels + whooshes on cuts.
Everything is generated here (no samples, no downloads). Output: audio/mix.wav (48 kHz stereo)."""
import json, wave, numpy as np
from scipy import signal

SR = 48000
ev = json.load(open("events.json"))
total = ev["total"] / ev["fps"]
N = int((total + 0.3) * SR)
rng = np.random.default_rng(7)


def read_wav(p):
    w = wave.open(p, "rb"); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    if w.getnchannels() > 1: x = x.reshape(-1, w.getnchannels()).mean(1)
    return x


def place(buf, x, t, g=1.0, pan=0.0):
    i = int(t * SR); n = min(len(x), buf.shape[1] - i)
    if n <= 0 or i < 0: return
    buf[0, i:i + n] += x[:n] * g * (1 - max(0, pan)); buf[1, i:i + n] += x[:n] * g * (1 + min(0, pan))


def lp(x, f): b, a = signal.butter(2, f / (SR / 2), "low"); return signal.lfilter(b, a, x)
def hp(x, f): b, a = signal.butter(2, f / (SR / 2), "high"); return signal.lfilter(b, a, x)


# ---------- voice ----------
v = read_wav("voice/voice.wav")
voice = np.zeros((2, N), np.float32); place(voice, v, 0.0)
# voice envelope (for ducking)
env = np.abs(voice[0]); env = lp(env, 6.0); env = env / (env.max() + 1e-9)
duck = 1.0 - 0.55 * np.clip(env * 3.0, 0, 1)

# ---------- music: warm pad + soft pluck arpeggio, 96 bpm, C major pentatonic ----------
bpm = 96; beat = 60 / bpm
music = np.zeros((2, N), np.float32)
chords = [[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]]  # C  Am  F  G (midi)
mf = lambda m: 440 * 2 ** ((m - 69) / 12)
t_ = np.arange(N) / SR
bars = int(total / (beat * 4)) + 2
for b in range(bars):
    ch = chords[b % 4]; t0 = b * beat * 4; n0 = int(t0 * SR); n1 = min(N, int((t0 + beat * 4 + 0.6) * SR))
    if n0 >= N: break
    tt = t_[n0:n1] - t0
    pad = sum(np.sin(2 * np.pi * mf(m) * tt) + 0.5 * np.sin(2 * np.pi * mf(m) * 1.004 * tt) for m in ch) / 6
    a = np.minimum(1, tt / 0.5) * np.minimum(1, np.maximum(0, (beat * 4 + 0.6 - tt) / 0.6))
    music[0, n0:n1] += (pad * a * 0.5).astype(np.float32); music[1, n0:n1] += (pad * a * 0.5).astype(np.float32)
    notes = [ch[2] + 12, ch[1] + 24, ch[2] + 24, ch[1] + 12, ch[2] + 12, ch[0] + 24, ch[2] + 24, ch[1] + 24]
    for k, m in enumerate(notes):
        tn = t0 + k * beat / 2; n = int(0.7 * SR); tt2 = np.arange(n) / SR
        pl = (np.sin(2 * np.pi * mf(m) * tt2) + 0.3 * np.sin(4 * np.pi * mf(m) * tt2)) * np.exp(-tt2 * 5.5) * np.minimum(1, tt2 / 0.004)
        place(music, pl.astype(np.float32), tn, 0.16, pan=(-0.3 if k % 2 else 0.3))
music[0] = lp(music[0], 4500); music[1] = lp(music[1], 4500)
mfade = np.minimum(1, t_ / 1.5) * np.minimum(1, np.maximum(0, (total + 0.2 - t_) / 1.8))
music *= (duck * mfade * 0.30)[None, :]

# ---------- sfx ----------
sfx = np.zeros((2, N), np.float32)
def pop(t, f0=520, f1=980, g=0.5):
    n = int(0.16 * SR); tt = np.arange(n) / SR; f = f0 + (f1 - f0) * np.minimum(1, tt / 0.06)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 24) + 0.25 * np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * np.exp(-tt * 40)
    place(sfx, x.astype(np.float32), t, g)
def whoosh(t, dur=0.42, g=0.34):
    n = int(dur * SR); x = rng.standard_normal(n).astype(np.float32); tt = np.arange(n) / SR
    out = np.zeros(n, np.float32); seg = 8
    for i in range(seg):
        a, b = int(i * n / seg), int((i + 1) * n / seg)
        fc = 400 + 5200 * np.sin(np.pi * (i + 0.5) / seg) ** 2
        out[a:b] = bp(x[a:b], fc)
    e = np.sin(np.pi * np.minimum(1, tt / dur)) ** 2
    place(sfx, (out * e).astype(np.float32), t - dur * 0.55, g)
def bp(x, fc):
    b, a = signal.butter(2, [max(80, fc * 0.6) / (SR / 2), min(0.99, fc * 1.5 / (SR / 2))], "band"); return signal.lfilter(b, a, x)
def ding(t, g=0.3):
    n = int(0.9 * SR); tt = np.arange(n) / SR
    x = (np.sin(2 * np.pi * 1318 * tt) + 0.4 * np.sin(2 * np.pi * 1976 * tt)) * np.exp(-tt * 5)
    place(sfx, x.astype(np.float32), t, g)

for t in ev["cuts"]: whoosh(t)
for p in ev["panels"]:
    if p["art"].startswith("img"): whoosh(p["t"] + 0.05, 0.3, 0.2)
    pop(p["t"] + 0.02, g=0.42 if p["art"].startswith("g") else 0.5)
for p in ev["panels"]:
    if p["art"] in ("risk", "owner", "same"): ding(p["t"] + 0.12, 0.2)
if ev["panels"]: ding(ev["panels"][-1]["t"] + 0.1, 0.3)

# ---------- mix ----------
mix = voice * 1.0 + music + sfx
mix = np.tanh(mix * 0.9) / 0.9
pk = np.abs(mix).max(); mix = mix / max(1.0, pk * 1.02)
import os; os.makedirs("audio", exist_ok=True)
with wave.open("audio/mix.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix.T * 32767).astype(np.int16).tobytes())
print("mix", round(N / SR, 2), "s")
