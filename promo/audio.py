import json, wave, numpy as np
C = json.load(open('/home/user/promo/cues.json'))
SR = 48000; T = C['total']; N = int(SR * T)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(5)

def add(sig, t, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N: return
    sig = sig[:N - i]
    L[i:i + len(sig)] += sig * gain * (1 - max(pan, 0))
    R[i:i + len(sig)] += sig * gain * (1 + min(pan, 0))

def tt(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.uniform(-1, 1, int(d * SR))
def lp(x, k):  # moving average lowpass
    k = max(1, int(k)); return np.convolve(x, np.ones(k) / k, 'same')
def hp(x, k): return x - lp(x, k)
def sweep(f0, f1, d, curve='exp'):
    t = tt(d)
    f = f0 * (f1 / f0) ** (t / d) if curve == 'exp' else f0 + (f1 - f0) * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR)
def nf(n): return 440 * 2 ** ((n - 69) / 12)

def kick(g=1): t = tt(.35); return np.sin(2*np.pi*np.cumsum(45 + 110*np.exp(-t*30))/SR) * np.exp(-t*9) * g
def clap(): t = tt(.18); return hp(noise(.18), 6) * np.exp(-t*22) * .5
def hat(): t = tt(.05); return hp(noise(.05), 2) * np.exp(-t*90) * .25
def bassnote(f, d=.23):
    t = tt(d); x = sum(np.sin(2*np.pi*f*k*t)/k for k in range(1, 6)); return lp(x, 8) * np.minimum(1, t*200) * np.exp(-t*6) * .35
def pluck(f, d=.25):
    t = tt(d); x = 2*np.abs(2*((f*t) % 1)-1)-1; return x * np.exp(-t*14) * .18
def pad(freqs, d):
    t = tt(d); x = sum(np.sin(2*np.pi*f*t) + .5*np.sin(2*np.pi*f*1.004*t) for f in freqs)
    env = np.minimum(1, t/.4) * np.minimum(1, (d - t)/.4); return x * env * .05
def whoosh(d=.35, g=.5):
    t = tt(d); n = noise(d); env = np.sin(np.pi*t/d)**2
    return (lp(n, 3)*.6 + hp(n, 20)*.4) * env * g
def boom(g=1):
    t = tt(1.4); return (np.sin(2*np.pi*np.cumsum(38 + 60*np.exp(-t*8))/SR)*np.exp(-t*3) + lp(noise(1.4), 30)*np.exp(-t*6)*.8) * g
def slam(g=.9): return np.concatenate([kick(1.2)]) * g
def impact(g=1):
    k = kick(1.3); c = hp(noise(.5), 3)*np.exp(-tt(.5)*10)*.5; out = np.zeros(len(boom())); out[:len(k)] += k; out[:len(c)] += c; return (out + boom(.7)) * g
def click(): t = tt(.04); return np.sin(2*np.pi*2200*t) * np.exp(-t*120) * .4
def crash(d=2.2): t = tt(d); return hp(noise(d), 2) * np.exp(-t*2.2) * .45
def chime(notes, step=.14):
    out = np.zeros(int(SR*(step*len(notes)+1.2)))
    for i, n in enumerate(notes):
        t = tt(1.2); f = nf(n); x = (np.sin(2*np.pi*f*t) + .4*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*6)) * np.exp(-t*3.5) * .35
        j = int(i*step*SR); out[j:j+len(x)] += x
    return out
def sparkle(d=.8, up=True):
    out = np.zeros(int(SR*d))
    for i in range(10):
        f = nf(84 + (i if up else -i)*2); t = tt(.3); x = np.sin(2*np.pi*f*t)*np.exp(-t*12)*.15
        j = int(i*d/12*SR); out[j:j+len(x)] += x[:len(out)-j]
    return out
def riser(d=1.0): t = tt(d); return (sweep(200, 1600, d)*.25 + hp(noise(d), 4)*.4) * (t/d)**2
def siren(d=1.6): t = tt(d); f = 700 + 220*np.sin(2*np.pi*2.2*t); return np.sin(2*np.pi*np.cumsum(f)/SR) * .18 * np.minimum(1, (d-t)/.2)
def buzz(d=.6): t = tt(d); x = np.sign(np.sin(2*np.pi*100*t)) * (rng.uniform(0, 1, len(t)) > .5) ; return lp(x, 4) * .12
def powerdown(): t = tt(1.0); return sweep(500, 35, 1.0) * np.exp(-t*2) * .5
def powerup(): t = tt(.6); return sweep(80, 900, .6) * np.minimum(1, t*10) * .35
def fanfare(root, d=1.6, g=.18):
    t = tt(d); x = 0
    for n in (root, root+4, root+7, root+12):
        f = nf(n); x = x + sum(np.sin(2*np.pi*f*k*t)/k for k in (1, 2, 3))
    return lp(x, 3) * np.minimum(1, t*30) * np.exp(-t*1.2) * g
def heartbeat(): return kick(.8)

# ---------- BGM ----------
BEAT = 60/128
def groove(t0, t1, prog, arp=True, gain=1.0, hats=True):
    bar = BEAT*4; t = t0; b = 0
    while t < t1 - 1e-6:
        root = prog[b % len(prog)]
        for k in range(4):
            tb = t + k*BEAT
            if tb >= t1: break
            add(kick(.9), tb, gain*.8)
            if k in (1, 3): add(clap(), tb, gain*.6)
            for e in range(2):
                te = tb + e*BEAT/2
                if te >= t1: break
                if hats: add(hat(), te + (0 if e == 0 else 0), gain*.8, .3)
                add(bassnote(nf(root)), te, gain)
                if arp:
                    tones = [root+24, root+27 if root % 12 in (9,) else root+28, root+31, root+36]
                    add(pluck(nf(tones[(k*2+e) % 4])), te, gain, -.3)
        t += bar; b += 1

minor = [45, 41, 48, 43]  # A F C G
major = [48, 43, 45, 41]  # C G A F

groove(0.9, C['s3']['start'], minor)
groove(C['s3']['pick0'], C['s3']['seeno'] - .3, [45, 45, 41, 41], arp=False, gain=.55)  # ひみつでえらぶ：静かな刻み
groove(C['s3']['q'], C['s4']['start'], minor, gain=.8)
groove(C['s4']['start'], C['s5']['start'], [45, 45, 44, 44], arp=False, gain=.8)  # 速報は不穏に
add(pad([nf(57), nf(60), nf(64)], C['s5']['flick'] - C['s5']['start'] + .3), C['s5']['start'], 1.0)
groove(C['s5']['back'], C['s6']['start'], major, gain=1.0)
groove(C['s6']['start'], C['s7']['start'], [45, 41, 43, 40], arp=True, gain=.7)
groove(C['s8']['logo'], C['total'] - .4, major, gain=1.0)
# 結果発表：低いドローン
d = C['s7']['ask'] - C['s7']['start']; add(pad([nf(33), nf(40), nf(45)], d), C['s7']['start'], 1.5)

# ---------- SFX ----------
s = C['s1']; add(slam(), s['hit1']); add(impact(1.1), s['hit2']); add(whoosh(.4, .4), s['sub'])
s = C['s2']
for i in range(len(s['cuts'])): add(click(), s['start']+i*s['step'], .8); add(whoosh(.25, .35), s['start']+i*s['step']-.1, 1, (-1)**i*.4)
for i in range(7): add(click(), s['start']+7*s['step']+i*.05, .4)
add(impact(.9), s['title'])
s = C['s3']; add(whoosh(.5, .5), s['start'])
add(pad([nf(45), nf(52), nf(57)], s['seeno'] - s['start']), s['start'], 1.4)
for i in range(4): add(click(), s['start']+.3+i*.1, .6, (i-1.5)*.3)
add(chime([69, 72, 76], .12), s['sub'], .6)
for i in range(4):
    tp = s['pick0'] + i*s['pickStep']
    add(whoosh(.25, .25), tp+.05, 1, (-.4, .4, -.4, .4)[i]); add(click(), tp+.4, .8); add(chime([76+i*2]), tp+.45, .6)
add(sparkle(.7), s['same'], .6)
def thunder(g=1):
    t = tt(2.5); n = lp(noise(2.5), 12)
    crack = hp(noise(.25), 2) * np.exp(-tt(.25)*18)
    x = n * np.exp(-t*1.4) * 1.4
    x[:len(crack)] += crack * .9; b = boom(1.0); x[:len(b)] += b
    return x * g
add(riser(.8), s['seeno']-.8); add(slam(1.0), s['seeno']); add(impact(.9), s['seeno'])
dr = s['flip'] - s['seeno'] - .15; t0 = s['seeno'] + .15; tr = 0
while tr < dr: add(clap(), t0+tr, .15 + .4*(tr/dr)); tr += .05
add(impact(1.1), s['flip']+.15); add(crash(2.0), s['flip']+.15, .6)
add(sparkle(1.2), s['flip']+.2); add(chime([72, 76, 79, 84], .1), s['flip']+.25, .8)
add(thunder(.6), s['flip']+.5, 1, .4)
add(whoosh(.5, .4), s['focus']); add(pad([nf(57), nf(60), nf(64), nf(69)], s['split'] - s['focus']), s['focus'], 1.4)
add(impact(1.0), s['split']); add(thunder(.8), s['split']+.3, 1, .4); add(sparkle(1.0), s['split']+.05, .7, -.4)
rb = s['end'] - s['split']
add(pad([nf(60), nf(64), nf(67), nf(72)], rb), s['split'], 1.6); add(pad([nf(33), nf(36), nf(40)], rb), s['split'], 1.8)
add(lp(noise(rb), 3) * .1, s['split'], 1, .5)
add(impact(1.1), s['q']); add(thunder(.5), s['q']+.05, 1, .5); add(sparkle(.8), s['q'], .8, -.5)
add(slam(.9), s['tag'])
s = C['s4']; add(chime([76, 72, 76, 72, 79], .11), s['start'], 1.2); add(impact(.9), s['start']); add(slam(), s['head']); add(chime([60, 56, 52], .16), s['sub'], .9)
s = C['s5']
add(buzz(s['out']-s['flick']), s['flick'], 1.0); add(powerdown(), s['out']); add(boom(1.2), s['out']+.05)
add(siren(1.6), s['out']+.2)
tb = s['out']+.9
while tb < s['seeno']-.2: add(heartbeat(), tb, .8); add(heartbeat(), tb+.22, .5); tb += .9
add(pad([nf(36), nf(43)], s['back']-s['out']), s['out'], 2.0)
add(whoosh(.4, .4), s['lead'])
for i in range(4):
    tp = s['pass0']+i*s['passStep']
    add(whoosh(.4, .35), tp, 1, (-.5, .5, .5, -.5)[i]); add(click(), tp+.55, 1.0); add(chime([72+i*3, 79+i*3], .08), tp+.57, .6)
add(slam(1.0), s['seeno']); add(impact(.8), s['seeno'])
for i in range(4): add(chime([67+i*4]), s['reveal']+i*.18, .8); add(click(), s['reveal']+i*.18, .6)
add(riser(.9), s['back']-.9); add(powerup(), s['back']-.3); add(impact(1.2), s['back']); add(crash(), s['back'], .8); add(sparkle(1.0), s['back']+.1)
add(fanfare(60), s['hero']); add(sparkle(), s['hero']+.2)
s = C['s6']; add(whoosh(.4, .4), s['card']); add(boom(.6), s['card']+.3)
add(slam(.8), s['start']+.05); add(impact(1.0), s['pts']); add(sparkle(1.0), s['pts']+.05); add(chime([72, 76, 79, 84], .09), s['pts']+.1, .8)
add(slam(.8), s['secret']); add(boom(.8), s['rank']); add(chime([60, 59, 55], .16), s['rank']+.1, .8)
s = C['s7']; add(impact(.9), s['start']+.05)
for k in ('r4', 'r3', 'r2'): add(boom(.7), s[k]); add(whoosh(.3, .3), s[k]-.1)
add(slam(.6), s['ask'])
# ドラムロール
dr = s['win'] - s['ask'] - .3; t0 = s['ask']+.3; tr = 0
while tr < dr:
    g = .15 + .55*(tr/dr)**1.5
    add(clap()*1.2, t0+tr, g, (rng.uniform()-.5)*.4); tr += 0.06 - 0.025*(tr/dr)
add(crash(2.5), s['win'], 1.0); add(impact(1.3), s['win']); add(fanfare(60, 2.2, .22), s['win']+.05); add(fanfare(67, 1.8, .14), s['win']+.6)
add(sparkle(1.2), s['win']+.3); add(slam(), s['you']); add(sparkle(), s['you']+.1)
s = C['s8']; add(riser(.8), s['logo']-.8); add(impact(1.2), s['logo']); add(crash(2), s['logo'], .7)
for i in range(3): add(click(), s['chips']+i*.12, .6)
add(slam(.9), s['cta']); add(fanfare(60, 2.5, .2), s['cta']+.05)

# ---------- master ----------
mix = np.stack([L, R], 1)
fade = np.ones(N); fl = int(.4*SR); fade[-fl:] = np.linspace(1, 0, fl); mix *= fade[:, None]
mix = np.tanh(mix * 1.1)  # やわらかいリミッター
mix /= np.max(np.abs(mix)) / 0.89
with wave.open('/home/user/promo/out/audio.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype('<i2').tobytes())
print('ok', N/SR)
