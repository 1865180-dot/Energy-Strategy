// エネルギー戦略ゲーム2026 紹介動画 — draw(ctx, t) で t 秒の1コマを描く
const W = 1920, H = 1080;
const C = require('./cues.json');

// ---------- helpers ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, p) => a + (b - a) * p;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eOut = p => 1 - Math.pow(1 - p, 3);
const eIn = p => p * p * p;
const eIO = p => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const eBack = p => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = n => { const r = rng(n * 9973 + 17); return r(); };

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

// 太い縁取り文字
function txt(ctx, s, x, y, size, o = {}) {
  const { fill = '#fff', stroke = '#111', sw = size * 0.14, font = 'Dela', align = 'center', alpha = 1, shadow = true, base = 'middle' } = o;
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.font = `${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = base; ctx.lineJoin = 'round';
  if (shadow) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = sw; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.strokeText(s, x + size * .05, y + size * .07); }
  if (sw > 0) { ctx.lineWidth = sw; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
  ctx.restore();
}
// 叩きつけ登場（大→等倍）
function slam(ctx, t, t0, fn, from = 2.4) {
  if (t < t0) return;
  const p = seg(t, t0, t0 + 0.2);
  const s = lerp(from, 1, eOut(p));
  ctx.save(); ctx.globalAlpha *= clamp(p * 3);
  fn(s);
  ctx.restore();
}
function shake(ctx, t, t0, amp, dur) {
  if (t < t0 || t > t0 + dur) return;
  const k = 1 - (t - t0) / dur, f = Math.floor(t * 60);
  ctx.translate((hash(f) - .5) * 2 * amp * k, (hash(f + 999) - .5) * 2 * amp * k);
}
function flash(ctx, t, t0, dur = .25, col = '255,255,255', a0 = .9) {
  if (t < t0 || t > t0 + dur) return;
  ctx.save(); ctx.fillStyle = `rgba(${col},${a0 * (1 - (t - t0) / dur)})`; ctx.fillRect(0, 0, W, H); ctx.restore();
}
function rays(ctx, cx, cy, t, col, n = 18, alpha = .35) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * .25); ctx.fillStyle = col; ctx.globalAlpha *= alpha;
  for (let i = 0; i < n; i++) { ctx.rotate(Math.PI * 2 / n); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(2400, -170); ctx.lineTo(2400, 170); ctx.fill(); }
  ctx.restore();
}
function confetti(ctx, t, t0, seed, n = 140, cx = W / 2, cy = H * .4) {
  if (t < t0) return; const dt = t - t0; if (dt > 4) return;
  const r = rng(seed); const cols = ['#ffd23f', '#ff5d8f', '#3ddc97', '#4cc9f0', '#ffffff', '#ff8c42'];
  for (let i = 0; i < n; i++) {
    const ang = r() * Math.PI * 2, sp = 600 + r() * 1300, vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp - 500;
    const x = cx + vx * dt * .9, y = cy + vy * dt * .9 + 900 * dt * dt, rot = r() * 6 + dt * (r() * 10 - 5);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = clamp(1.5 - dt * .5);
    ctx.fillRect(-9, -5, 18, 10 + r() * 8); ctx.restore();
  }
}
function bgGrad(ctx, c1, c2) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
function radial(ctx, c1, c2, cx = W / 2, cy = H / 2) { const g = ctx.createRadialGradient(cx, cy, 50, cx, cy, 1300); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }

// ---------- 街のシルエット ----------
const BUILD = (() => {
  const r = rng(7), out = []; let x = -20;
  while (x < W + 20) {
    const w = 70 + r() * 120, h = 160 + r() * 420 * (0.5 + 0.5 * Math.sin(x / 300) ** 2); const wins = [];
    for (let yy = 30; yy < h - 30; yy += 34) for (let xx = 16; xx < w - 22; xx += 28) wins.push([xx, yy, r(), r()]);
    out.push({ x, w, h, wins, tower: r() < .15 }); x += w + 6 + r() * 14;
  }
  return out;
})();
function city(ctx, t, { lit = 1, power = 1, day = 0, y0 = H, glow = 1 } = {}) {
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  const night = power > .5 ? ['#0b1530', '#27306b'] : ['#03050c', '#0a0e1c'];
  if (day > 0) { sky.addColorStop(0, `rgba(80,160,255,1)`); sky.addColorStop(1, '#ffd6a0'); }
  else { sky.addColorStop(0, night[0]); sky.addColorStop(1, night[1]); }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  if (day <= 0) { // stars
    const r = rng(3); ctx.fillStyle = '#fff';
    for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * H * .55, tw = .4 + .6 * Math.abs(Math.sin(t * 2 + i)); ctx.globalAlpha = tw * (power > .5 ? .5 : 1); ctx.fillRect(x, y, 3, 3); }
    ctx.globalAlpha = 1;
  }
  // glow over city
  if (power > 0 && day <= 0) { const g = ctx.createLinearGradient(0, H * .45, 0, H); g.addColorStop(0, 'rgba(255,170,60,0)'); g.addColorStop(1, `rgba(255,170,60,${.35 * power * lit * glow})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  for (const b of BUILD) {
    const top = y0 - b.h;
    ctx.fillStyle = day > 0 ? '#5d6fa3' : (power > .5 ? '#161d3a' : '#070a14');
    ctx.fillRect(b.x, top, b.w, b.h);
    if (b.tower) { ctx.fillRect(b.x + b.w / 2 - 4, top - 60, 8, 60); ctx.fillStyle = (Math.sin(t * 4 + b.x) > 0 && power > .5) ? '#ff4040' : '#300'; ctx.beginPath(); ctx.arc(b.x + b.w / 2, top - 62, 7, 0, 7); ctx.fill(); }
    for (const [xx, yy, r1, r2] of b.wins) {
      const on = r1 < lit * 0.85 && power > r2 * .999;
      ctx.fillStyle = on ? (r2 < .3 ? '#fff1b8' : '#ffc94a') : (day > 0 ? '#8ea2d6' : '#0f1426');
      ctx.fillRect(b.x + xx, top + yy, 14, 18);
    }
  }
}

// ---------- 写真 ----------
function photo(ctx, img, x, y, w, h, zoom = 1, px = 0) {
  if (!img) { ctx.fillStyle = '#333'; ctx.fillRect(x, y, w, h); return; }
  const s = Math.max(w / img.width, h / img.height) * zoom, iw = img.width * s, ih = img.height * s;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.drawImage(img, x + (w - iw) / 2 + px, y + (h - ih) / 2, iw, ih); ctx.restore();
}

// ---------- カード ----------
function cardBack(ctx, w, h, label, col) {
  rr(ctx, -w / 2, -h / 2, w, h, 26); ctx.fillStyle = '#1b2350'; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = '#ffcf4a'; ctx.stroke();
  ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(255,207,74,.18)'; ctx.lineWidth = 6;
  for (let i = -12; i < 12; i++) { ctx.beginPath(); ctx.moveTo(i * 40 - h, -h); ctx.lineTo(i * 40 + h, h); ctx.stroke(); } ctx.restore();
  ctx.beginPath(); ctx.arc(0, -20, 92, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#fff'; ctx.stroke();
  txt(ctx, label, 0, -18, 62, { sw: 10 });
  txt(ctx, '？', 0, 130, 90, { fill: '#ffcf4a', sw: 12 });
}
function cardFront(ctx, w, h, light) {
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  if (light) { g.addColorStop(0, '#fff6c2'); g.addColorStop(1, '#ffb703'); } else { g.addColorStop(0, '#5a2a8a'); g.addColorStop(1, '#14052b'); }
  rr(ctx, -w / 2, -h / 2, w, h, 26); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = light ? '#fff' : '#b46cff'; ctx.stroke();
  txt(ctx, light ? '光' : '闇', 0, -30, 190, { fill: light ? '#fff' : '#d9b3ff', stroke: light ? '#e07b00' : '#000', sw: 24 });
  txt(ctx, light ? '得する！' : '損する…', 0, 130, 62, { fill: light ? '#c1121f' : '#fff', stroke: light ? '#fff' : '#2b0050', sw: 12 });
}
function drawCard(ctx, x, y, w, h, flipP, back, front, rot = 0, lift = 0) {
  ctx.save(); ctx.translate(x, y - lift); ctx.rotate(rot);
  const sx = Math.cos(Math.PI * flipP); ctx.scale(Math.max(Math.abs(sx), .02), 1);
  if (flipP < .5) back(); else front();
  ctx.restore();
}

// ---------- 小物 ----------
function laptop(ctx, x, y, s, screenCol = '#4cc9f0') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rr(ctx, -110, -150, 220, 140, 14); ctx.fillStyle = '#2b2d42'; ctx.fill();
  rr(ctx, -96, -138, 192, 116, 6); ctx.fillStyle = screenCol; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-135, -6); ctx.lineTo(135, -6); ctx.lineTo(150, 18); ctx.lineTo(-150, 18); ctx.closePath(); ctx.fillStyle = '#8d99ae'; ctx.fill();
  // 鍵マーク
  ctx.fillStyle = '#fff'; rr(ctx, -26, -88, 52, 42, 6); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, -90, 17, Math.PI, 0); ctx.stroke();
  ctx.restore();
}
function medal(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(-70, -220); ctx.lineTo(-10, -220); ctx.lineTo(30, -60); ctx.lineTo(-30, -60); ctx.fill();
  ctx.fillStyle = '#1d4ed8'; ctx.beginPath(); ctx.moveTo(70, -220); ctx.lineTo(10, -220); ctx.lineTo(-30, -60); ctx.lineTo(30, -60); ctx.fill();
  const g = ctx.createRadialGradient(-30, -30, 10, 0, 0, 130); g.addColorStop(0, '#fff7c2'); g.addColorStop(1, '#f4a100');
  ctx.beginPath(); ctx.arc(0, 30, 120, 0, 7); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 12; ctx.strokeStyle = '#fff'; ctx.stroke();
  // star
  ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 30 : 72; ctx.lineTo(Math.cos(a) * r, 30 + Math.sin(a) * r); } ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
  // shine
  ctx.save(); ctx.beginPath(); ctx.arc(0, 30, 120, 0, 7); ctx.clip(); const sx = ((t * 1.2) % 2) * 400 - 300; ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.moveTo(sx, -100); ctx.lineTo(sx + 50, -100); ctx.lineTo(sx - 70, 160); ctx.lineTo(sx - 120, 160); ctx.fill(); ctx.restore();
  ctx.restore();
}
function crown(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-150, 60); ctx.lineTo(-170, -80); ctx.lineTo(-80, 0); ctx.lineTo(0, -110); ctx.lineTo(80, 0); ctx.lineTo(170, -80); ctx.lineTo(150, 60); ctx.closePath();
  const g = ctx.createLinearGradient(0, -110, 0, 60); g.addColorStop(0, '#fff1a8'); g.addColorStop(1, '#f2a900'); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 12; ctx.strokeStyle = '#fff'; ctx.lineJoin = 'round'; ctx.stroke();
  for (const [cx, cy, c] of [[-170, -80, '#e63946'], [0, -110, '#4cc9f0'], [170, -80, '#3ddc97']]) { ctx.beginPath(); ctx.arc(cx, cy, 20, 0, 7); ctx.fillStyle = c; ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
function exitFade(ctx, t, t1, d = .25) { if (t > t1 - d) { ctx.fillStyle = `rgba(0,0,0,${seg(t, t1 - d, t1)})`; ctx.fillRect(0, 0, W, H); } }

// =========================================================
// シーン
// =========================================================
function s1(ctx, t, A) { // キミが市長だ！
  const S = C.s1;
  ctx.save(); shake(ctx, t, S.hit2, 22, .35);
  city(ctx, t, { lit: lerp(.15, 1, eOut(seg(t, 0, 1.2))), power: 1 });
  ctx.fillStyle = 'rgba(5,8,25,.35)'; ctx.fillRect(0, 0, W, H);
  slam(ctx, t, S.hit1, s => { ctx.save(); ctx.translate(W / 2, 330); ctx.scale(s, s); txt(ctx, 'キミが', 0, 0, 170, { fill: '#ffd23f', stroke: '#1b1b3a', sw: 26 }); ctx.restore(); });
  slam(ctx, t, S.hit2, s => { ctx.save(); ctx.translate(W / 2, 580); ctx.scale(s, s); ctx.rotate(-.03); txt(ctx, '市長だ！', 0, 0, 290, { fill: '#fff', stroke: '#ff5400', sw: 40 }); ctx.restore(); }, 3);
  if (t > S.sub) { const p = eOut(seg(t, S.sub, S.sub + .4)); ctx.globalAlpha = p; rr(ctx, W / 2 - 560, 790 + (1 - p) * 60, 1120, 130, 65); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fill(); txt(ctx, '2026年→2040年  5ターンの勝負', W / 2, 855 + (1 - p) * 60, 72, { font: 'Maru', sw: 0, shadow: false, fill: '#fff' }); ctx.globalAlpha = 1; }
  ctx.restore();
  flash(ctx, t, S.hit2, .2);
  exitFade(ctx, t, S.end, .15);
}

function s2(ctx, t, A) { // 発電所カット
  const S = C.s2, list = S.cuts; const k = Math.floor((t - S.start) / S.step);
  if (k < list.length) {
    const [key, name, col] = list[k]; const lt = t - S.start - k * S.step;
    photo(ctx, A[key], 0, 0, W, H, 1.05 + lt * .12, (k % 2 ? 1 : -1) * lt * 60);
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(0, 0, W, H);
    const p = eOut(seg(lt, 0, .18));
    ctx.save(); ctx.translate(-700 * (1 - p), 0);
    ctx.beginPath(); ctx.moveTo(0, 760); ctx.lineTo(1080, 760); ctx.lineTo(980, 1000); ctx.lineTo(0, 1000); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    txt(ctx, name, 90, 880, 150, { align: 'left', fill: '#fff', stroke: '#111', sw: 22 });
    ctx.restore();
    txt(ctx, `${k + 1}/${list.length}`, W - 80, 90, 60, { align: 'right', font: 'Maru', sw: 10 });
    flash(ctx, lt, 0, .1, '255,255,255', .7);
  } else {
    const lt = t - S.start - list.length * S.step;
    bgGrad(ctx, '#ff8c42', '#ff3d7f');
    const cols = 4, cw = 440, ch = 250, gx = (W - cols * cw - 3 * 30) / 2;
    list.forEach(([key], i) => {
      const r = Math.floor(i / cols), c = i % cols, p = eBack(seg(lt, i * .05, i * .05 + .35));
      const x = gx + c * (cw + 30) + (r ? cw / 2 + 15 : 0), y = 90 + r * (ch + 30);
      ctx.save(); ctx.translate(x + cw / 2, y + ch / 2); ctx.scale(p, p); ctx.rotate((i % 2 ? .03 : -.03));
      ctx.fillStyle = '#fff'; ctx.fillRect(-cw / 2 - 10, -ch / 2 - 10, cw + 20, ch + 20); photo(ctx, A[key], -cw / 2, -ch / 2, cw, ch);
      ctx.restore();
    });
    slam(ctx, t, S.title, s => { ctx.save(); ctx.translate(W / 2, 830); ctx.scale(s, s); txt(ctx, '発電所をえらんで', 0, -70, 110, { fill: '#fff', stroke: '#1b1b3a', sw: 18 }); txt(ctx, '街をつくれ！', 0, 80, 150, { fill: '#ffe14d', stroke: '#1b1b3a', sw: 24 }); ctx.restore(); });
  }
  exitFade(ctx, t, S.end, .15);
}

// ---------- 光と闇のための演出 ----------
function graded(ctx, img, mode, zoom, px, t) {
  ctx.save();
  ctx.filter = mode === 'light' ? 'saturate(1.25) brightness(1.12) contrast(1.08)' : 'saturate(.3) brightness(.8) contrast(1.2)';
  photo(ctx, img, 0, 0, W, H, zoom, px); ctx.restore();
  ctx.save();
  if (mode === 'light') {
    ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = 'rgba(255,170,40,.45)'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'screen'; const g = ctx.createRadialGradient(W * .3, -100, 50, W * .3, -100, 1500); g.addColorStop(0, 'rgba(255,240,190,.9)'); g.addColorStop(1, 'rgba(255,200,100,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else {
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(95,70,160,1)'; ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}
function godRays(ctx, x, y, t, a = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) {
    const ang = .35 + i * .085 + Math.sin(t * .6 + i) * .02, len = 2600, wd = .018 + .02 * hash(i + 40);
    const g = ctx.createLinearGradient(x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    g.addColorStop(0, `rgba(255,236,170,${.32 * a})`); g.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang - wd) * len, y + Math.sin(ang - wd) * len); ctx.lineTo(x + Math.cos(ang + wd) * len, y + Math.sin(ang + wd) * len); ctx.fill();
  }
  ctx.restore();
}
function motes(ctx, t, seed, n, col, up = true) {
  const r = rng(seed); ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const x0 = r() * W, sp = 40 + r() * 120, sz = 2 + r() * 6, ph = r() * 10;
    const y = ((r() * H + (up ? -1 : 1) * t * sp) % H + H) % H, x = x0 + Math.sin(t + ph) * 30;
    const g = ctx.createRadialGradient(x, y, 0, x, y, sz * 4); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.globalAlpha = .5 + .5 * Math.sin(t * 3 + ph); ctx.fillRect(x - sz * 4, y - sz * 4, sz * 8, sz * 8);
  }
  ctx.restore();
}
function rain(ctx, t, a = 1) {
  const r = rng(77); ctx.save(); ctx.strokeStyle = `rgba(200,210,255,${.35 * a})`; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 260; i++) { const x = r() * (W + 400) - 200, sp = 1800 + r() * 900, y = ((r() * H + t * sp) % (H + 200)) - 100; ctx.moveTo(x, y); ctx.lineTo(x - 30, y + 70); }
  ctx.stroke(); ctx.restore();
}
function smoke(ctx, t, a = 1) {
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : 0, x = side ? W + 60 - 250 * hash(i) + Math.sin(t * .7 + i) * 80 : -60 + 250 * hash(i) + Math.sin(t * .6 + i) * 80;
    const y = H * hash(i + 9) + Math.cos(t * .5 + i) * 60, rr2 = 380 + 200 * hash(i + 3);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rr2); g.addColorStop(0, `rgba(40,0,70,${.55 * a})`); g.addColorStop(1, 'rgba(20,0,40,0)');
    ctx.fillStyle = g; ctx.fillRect(x - rr2, y - rr2, rr2 * 2, rr2 * 2);
  }
  ctx.restore();
}
function bolt(ctx, t, t0, x0, seed) {
  const d = t - t0; if (d < 0 || d > .35) return;
  const r = rng(seed); ctx.save(); ctx.globalAlpha = 1 - d / .35;
  const pts = [[x0, -20]]; let x = x0, y = -20; while (y < H * .7) { x += (r() - .5) * 160; y += 50 + r() * 60; pts.push([x, y]); }
  for (const [lw, col, bl] of [[22, 'rgba(170,120,255,.5)', 40], [6, '#fff', 20]]) {
    ctx.shadowColor = '#b48cff'; ctx.shadowBlur = bl; ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.lineJoin = 'round';
    ctx.beginPath(); pts.forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.stroke();
  }
  ctx.restore();
}
function glowTxt(ctx, s, x, y, size, o) {
  ctx.save(); ctx.shadowColor = o.glow; ctx.shadowBlur = o.blur || 60;
  txt(ctx, s, x, y, size, { ...o, shadow: false }); ctx.shadowBlur = (o.blur || 60) * 2; txt(ctx, s, x, y, size, { ...o, shadow: false, sw: 0, alpha: (o.alpha ?? 1) * .6 });
  ctx.restore();
}
function evilTxt(ctx, s, x, y, size, t, o = {}) {
  const j = (hash(Math.floor(t * 24)) - .5) * 14;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  txt(ctx, s, x - 8 + j, y, size, { fill: 'rgba(255,0,80,.5)', sw: 0, shadow: false, alpha: o.alpha ?? 1 });
  txt(ctx, s, x + 8 - j, y, size, { fill: 'rgba(60,120,255,.5)', sw: 0, shadow: false, alpha: o.alpha ?? 1 });
  ctx.restore();
  ctx.save(); ctx.shadowColor = '#7b2cff'; ctx.shadowBlur = 50;
  txt(ctx, s, x, y, size, { fill: o.fill || '#e6d2ff', stroke: '#12002a', sw: size * .14, shadow: false, alpha: o.alpha ?? 1 }); ctx.restore();
}
function lightWorld(ctx, t, A, t0) {
  const lt = t - t0;
  graded(ctx, A.sunny, 'light', 1.08 + lt * .03, -lt * 20, t);
  godRays(ctx, W * .3, -120, t, 1);
  motes(ctx, t, 5, 70, 'rgba(255,230,140,.9)', true);
  const g = ctx.createLinearGradient(0, H * .55, 0, H); g.addColorStop(0, 'rgba(60,25,0,0)'); g.addColorStop(1, 'rgba(60,25,0,.75)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function darkWorld(ctx, t, A, t0, bolts = []) {
  const lt = t - t0;
  let lightning = 0; for (const b of bolts) { const d = t - b; if (d >= 0 && d < .3) lightning = Math.max(lightning, 1 - d / .3); }
  graded(ctx, A.typhoon, 'dark', 1.1 + lt * .02 + Math.sin(t * 9) * .003, lt * 15, t);
  if (lightning) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `rgba(190,170,255,${.55 * lightning})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  rain(ctx, t); smoke(ctx, t, 1);
  bolts.forEach((b, i) => bolt(ctx, t, b, W * (.62 + .2 * i), 50 + i));
}

function s3(ctx, t, A) { // 運命のカード → 光の世界 → 闇の世界 → 光か闇か
  const S = C.s3;
  if (t < S.light) {
    radial(ctx, '#241650', '#04020c');
    motes(ctx, t, 8, 40, 'rgba(160,130,255,.7)', true);
    txt(ctx, '運命のカード', W / 2, 140, 120, { fill: '#fff', stroke: '#3b1d8f', sw: 20, alpha: eOut(seg(t, S.start, S.start + .3)) });
    const cw = 330, ch = 470, labels = [['世界', '#3a86ff'], ['天気', '#06d6a0'], ['災害', '#ef476f'], ['市民', '#ff9f1c']];
    labels.forEach(([lb, col], i) => {
      const p = eBack(seg(t, S.start + i * .1, S.start + i * .1 + .45));
      const x = W / 2 + (i - 1.5) * 400, y = 600 + (1 - p) * 700;
      const sel = i === 1, flip = sel ? eIO(seg(t, S.flip, S.flip + .35)) : 0, lift = sel ? 70 * eOut(seg(t, S.flip - .3, S.flip)) : 0;
      ctx.save(); if (t > S.flip - .3 && !sel) ctx.globalAlpha = 1 - .6 * seg(t, S.flip - .3, S.flip);
      ctx.shadowColor = sel && t > S.flip - .3 ? '#ffd56a' : 'rgba(0,0,0,.6)'; ctx.shadowBlur = sel && t > S.flip - .3 ? 70 : 30;
      drawCard(ctx, x, y, cw, ch, flip, () => cardBack(ctx, cw, ch, lb, col), () => cardFront(ctx, cw, ch, true), (i - 1.5) * .04, lift);
      ctx.restore();
    });
    // 白く飛ぶ
    if (t > S.light - .3) { ctx.fillStyle = `rgba(255,245,215,${eIn(seg(t, S.light - .3, S.light))})`; ctx.fillRect(0, 0, W, H); }
    return;
  }
  if (t < S.dark) { // 光の世界
    lightWorld(ctx, t, A, S.light);
    const p = eBack(seg(t, S.light, S.light + .5));
    ctx.save(); ctx.translate(W / 2, 400); ctx.scale(p * .82, p * .82); ctx.rotate(Math.sin(t * 1.5) * .03);
    ctx.shadowColor = '#ffe9a0'; ctx.shadowBlur = 90; cardFront(ctx, 330, 470, true); ctx.restore();
    slam(ctx, t, S.light + .35, s => { ctx.save(); ctx.translate(W / 2, 790); ctx.scale(s, s); glowTxt(ctx, '光のカード', 0, 0, 170, { fill: '#fff3b0', stroke: '#6b2a00', sw: 26, glow: '#ffb703', blur: 40 }); ctx.restore(); });
    if (t > S.light + 1.0) txt(ctx, 'キミの市に プラス！', W / 2, 960, 80, { fill: '#fff', stroke: '#a34a00', sw: 14, alpha: seg(t, S.light + 1.0, S.light + 1.3) });
    flash(ctx, t, S.light, .5, '255,245,215', 1);
    // 終わりで暗転
    if (t > S.dark - .25) { ctx.fillStyle = `rgba(0,0,0,${seg(t, S.dark - .25, S.dark)})`; ctx.fillRect(0, 0, W, H); }
    return;
  }
  if (t < S.split) { // 闇の世界
    ctx.save(); shake(ctx, t, S.dark, 26, .5);
    darkWorld(ctx, t, A, S.dark, [S.dark, S.bolt2]);
    const p = eOut(seg(t, S.dark + .2, S.dark + .9));
    ctx.save(); ctx.translate(W / 2, 400 + (1 - p) * 60); ctx.globalAlpha = p; ctx.scale(.82, .82); ctx.rotate(Math.sin(t * 2) * .02);
    ctx.shadowColor = '#8a3cff'; ctx.shadowBlur = 90; cardFront(ctx, 330, 470, false); ctx.restore();
    if (t > S.dark + .5) evilTxt(ctx, '闇のカード', W / 2, 790, 170, t, { alpha: seg(t, S.dark + .5, S.dark + .9) });
    if (t > S.dark + 1.3) txt(ctx, 'キミの市に マイナス…', W / 2, 960, 80, { fill: '#d9c8ff', stroke: '#12002a', sw: 14, alpha: seg(t, S.dark + 1.3, S.dark + 1.6) });
    ctx.restore();
    flash(ctx, t, S.dark, .3, '200,180,255', .9);
    flash(ctx, t, S.bolt2, .25, '220,200,255', .7);
    return;
  }
  // 光か、闇か。（斜めに分かれた画面）
  const p = eOut(seg(t, S.split, S.split + .5));
  const cut = (y) => W / 2 + (y - H / 2) * -.35 + (1 - p) * W * .6;
  ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cut(0), 0); ctx.lineTo(cut(H), H); ctx.lineTo(0, H); ctx.closePath(); ctx.clip();
  lightWorld(ctx, t, A, S.light); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.moveTo(cut(0), 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(cut(H), H); ctx.closePath(); ctx.clip();
  darkWorld(ctx, t, A, S.dark, [S.q + .05]); ctx.restore();
  // 境目のいなずま
  ctx.save(); ctx.shadowColor = '#fff'; ctx.shadowBlur = 40; ctx.strokeStyle = '#fff'; ctx.lineWidth = 6 + 3 * Math.sin(t * 30);
  ctx.beginPath(); for (let y = 0; y <= H; y += 40) { const x = cut(y) + (hash(Math.floor(t * 20) * 100 + y) - .5) * 18; y ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.restore();
  if (t > S.split + .2) txt(ctx, '同じカードでも', W / 2, 150, 96, { fill: '#fff', stroke: '#000', sw: 18, alpha: seg(t, S.split + .2, S.split + .5) });
  slam(ctx, t, S.q, s => { ctx.save(); ctx.translate(W / 2, 500); ctx.scale(s, s);
    glowTxt(ctx, '光か、', -330, 0, 240, { fill: '#fff3b0', stroke: '#6b2a00', sw: 34, glow: '#ffb703', blur: 40 });
    evilTxt(ctx, '闇か。', 370, 0, 240, t); ctx.restore(); }, 2.6);
  slam(ctx, t, S.tag, s => { ctx.save(); ctx.translate(W / 2, 880); ctx.scale(s, s);
    rr(ctx, -720, -85, 1440, 170, 85); ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fill();
    txt(ctx, '建てた発電所しだい！', 0, 0, 110, { fill: '#ffd23f', stroke: '#000', sw: 14 }); ctx.restore(); });
  flash(ctx, t, S.q, .25, '255,255,255', .8);
  exitFade(ctx, t, S.end, .2);
}

function s4(ctx, t, A) { // ニュース速報
  const S = C.s4;
  ctx.save(); shake(ctx, t, S.start, 18, .4);
  bgGrad(ctx, '#2a0000', '#000');
  photo(ctx, A.oil, 0, 0, W, H, 1.1 + (t - S.start) * .05);
  ctx.fillStyle = 'rgba(40,0,0,.55)'; ctx.fillRect(0, 0, W, H);
  const blink = Math.floor(t * 4) % 2 === 0;
  // 上の赤い帯
  const p = eOut(seg(t, S.start, S.start + .2));
  ctx.fillStyle = blink ? '#e00000' : '#b00000'; ctx.fillRect(0, 90, W * p, 230);
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 90, W * p, 12); ctx.fillRect(0, 308, W * p, 12);
  slam(ctx, t, S.start + .05, s => { ctx.save(); ctx.translate(W / 2, 205); ctx.scale(s, s); txt(ctx, 'ニュース速報', 0, 0, 160, { fill: '#fff', stroke: '#600', sw: 22 }); ctx.restore(); }, 1.8);
  slam(ctx, t, S.head, s => { ctx.save(); ctx.translate(W / 2, 560); ctx.scale(s, s); txt(ctx, '原油の値段が2倍に！', 0, 0, 140, { fill: '#ffe14d', stroke: '#000', sw: 22 }); ctx.restore(); });
  if (t > S.sub) {
    const q = eOut(seg(t, S.sub, S.sub + .3));
    rr(ctx, W / 2 - 720, 720, 1440, 200, 30); ctx.fillStyle = `rgba(255,255,255,${.95 * q})`; ctx.fill();
    txt(ctx, '石油火力をもつ市は', W / 2, 775, 64, { font: 'Maru', fill: '#222', sw: 0, shadow: false, alpha: q });
    txt(ctx, '1基につき −25億円', W / 2, 865, 96, { fill: '#e00000', stroke: '#fff', sw: 10, alpha: q });
  }
  ctx.restore();
  flash(ctx, t, S.start, .2, '255,0,0', .7);
  exitFade(ctx, t, S.end, .15);
}

function s5(ctx, t, A) { // 大停電
  const S = C.s5;
  // 明るさ：通常→ちらつき→消灯→復旧
  let power = 1;
  if (t >= S.flick && t < S.out) power = hash(Math.floor(t * 20)) > .45 ? 1 : 0;
  if (t >= S.out) power = 0;
  if (t >= S.back) power = 1;
  const lit = t >= S.back ? clamp(seg(t, S.back, S.back + .5)) : 1;
  ctx.save(); shake(ctx, t, S.out, 30, .6); shake(ctx, t, S.back, 14, .4);
  city(ctx, t, { lit, power, glow: t > S.back ? 1.6 : 1 });
  if (t < S.flick) txt(ctx, '2033年…', 120, 110, 80, { align: 'left', font: 'Maru', sw: 10, alpha: seg(t, S.start, S.start + .3) });
  if (t >= S.out && t < S.back) { // 暗転中
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H);
    const jit = (hash(Math.floor(t * 30)) - .5) * 10;
    slam(ctx, t, S.out + .15, s => { ctx.save(); ctx.translate(W / 2 + jit, 210); ctx.scale(s, s); txt(ctx, '大停電！！', 0, 0, 220, { fill: '#ff2d2d', stroke: '#fff', sw: 18 }); ctx.restore(); }, 3);
    if (t > S.share) {
      const p = eOut(seg(t, S.share, S.share + .3));
      txt(ctx, '電気を こっそり 出し合え！', W / 2, 395, 84, { fill: '#fff', stroke: '#000', sw: 14, alpha: p });
      // 4つの席とChromebook
      const seats = [['海辺', '#4cc9f0', 560, 560], ['火山', '#ef476f', 1360, 560], ['工業', '#ffd23f', 1360, 820], ['港', '#3ddc97', 560, 820]];
      seats.forEach(([nm, col, x, y], i) => {
        const a = eBack(seg(t, S.share + i * .08, S.share + i * .08 + .3));
        ctx.save(); ctx.translate(x, y); ctx.scale(a, a);
        ctx.beginPath(); ctx.arc(0, 0, 90, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#fff'; ctx.stroke();
        txt(ctx, nm, 0, 4, 60, { fill: '#fff', stroke: '#111', sw: 10 });
        const passed = t > S.pass0 + (i + 1) * S.passStep - .1;
        if (passed) txt(ctx, '？', i % 3 ? -120 : 120, -70, 80, { fill: '#ffd23f', stroke: '#000', sw: 12 });
        ctx.restore();
      });
      // ノートPCが回る
      const pp = clamp((t - S.pass0) / S.passStep, 0, 3.999), idx = Math.floor(pp), f = eIO(pp - idx);
      const from = seats[idx], to = seats[Math.min(idx + 1, 3)];
      const done = t > S.pass0 + 4 * S.passStep;
      const lx = done ? W / 2 : lerp(from[2], to[2], t < S.pass0 ? 0 : f), ly = done ? 690 : lerp(from[3], to[3], t < S.pass0 ? 0 : f);
      const lx2 = lerp(lx, W / 2, .55), ly2 = lerp(ly, 690, .55);
      laptop(ctx, lx2, ly2 + 60, .9, from[1]);
      // メーター
      const fills = [0, .26, .52, .79, 1.05];
      const step = clamp(Math.floor((t - S.pass0) / S.passStep) + 1, 0, 4) * (t > S.pass0 ? 1 : 0);
      const prev = fills[Math.max(step - 1, 0)], cur = fills[step];
      const m = t > S.pass0 ? lerp(prev, cur, eOut(seg((t - S.pass0) % S.passStep, 0, .4))) : 0;
      const mx = 360, mw = 1200, my = 975;
      rr(ctx, mx, my - 32, mw, 64, 32); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fill();
      rr(ctx, mx, my - 32, Math.max(64, mw * Math.min(m, 1)), 64, 32); ctx.fillStyle = m >= 1 ? '#3ddc97' : '#ffd23f'; ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(mx + mw - 4, my - 50, 8, 100);
      txt(ctx, '足りない電気', mx - 30, my, 52, { align: 'right', font: 'Maru', sw: 8 });
      txt(ctx, `${Math.round(Math.min(m, 1.05) * 100)}%`, mx + mw + 30, my, 60, { align: 'left', sw: 10, fill: m >= 1 ? '#3ddc97' : '#ffd23f' });
    }
  }
  if (t >= S.back) {
    rays(ctx, W / 2, 380, t, '#fff3b0', 18, .25 * clamp(seg(t, S.back, S.back + .3)));
    slam(ctx, t, S.back + .05, s => { ctx.save(); ctx.translate(W / 2, 170); ctx.scale(s, s); txt(ctx, '足りた！ 街に明かりが！', 0, 0, 110, { fill: '#fff', stroke: '#e85d04', sw: 18 }); ctx.restore(); });
    if (t > S.hero) {
      const a = eBack(seg(t, S.hero, S.hero + .4));
      medal(ctx, W / 2, 520, a * 1.1, t);
      slam(ctx, t, S.hero + .15, s => { ctx.save(); ctx.translate(W / 2, 820); ctx.scale(s, s); txt(ctx, '街のヒーロー', 0, 0, 150, { fill: '#ffd23f', stroke: '#7a1f00', sw: 24 }); ctx.restore(); });
      if (t > S.hero + .6) txt(ctx, 'いちばん多く出した人に +5点', W / 2, 960, 64, { font: 'Maru', sw: 10, alpha: seg(t, S.hero + .6, S.hero + .9) });
    }
    confetti(ctx, t, S.back + .05, 11, 160, W / 2, 450);
  }
  ctx.restore();
  flash(ctx, t, S.back, .35, '255,250,220', 1);
  exitFade(ctx, t, S.end, .15);
}

function s6(ctx, t, A) { // 逆転カード：光と闇
  const S = C.s6;
  ctx.save(); shake(ctx, t, S.boost1, 16, .4); shake(ctx, t, S.boost2, 22, .5);
  // 背景：左が光、右が闇
  graded(ctx, A.sunny, 'light', 1.1, 0, t);
  ctx.save(); ctx.beginPath(); ctx.moveTo(W * .62, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W * .42, H); ctx.closePath(); ctx.clip();
  darkWorld(ctx, t, A, S.start, [S.boost2]); ctx.restore();
  ctx.fillStyle = 'rgba(5,5,20,.66)'; ctx.fillRect(0, 0, W, H);
  slam(ctx, t, S.start + .05, s => { ctx.save(); ctx.translate(W / 2, 110); ctx.scale(s, s);
    glowTxt(ctx, '逆転', -180, 0, 150, { fill: '#fff3b0', stroke: '#6b2a00', sw: 24, glow: '#ffb703', blur: 40 });
    evilTxt(ctx, 'カード', 220, 0, 150, t); ctx.restore(); });
  const rows = [['海辺の市', '#4cc9f0'], ['火山の市', '#ef476f'], ['工業の市', '#ffd23f'], ['港の市', '#3ddc97']];
  const b1 = eOut(seg(t, S.boost1, S.boost1 + .5)), b2 = eOut(seg(t, S.boost2, S.boost2 + .5));
  const scores = [82 - 11 * b2, 74, 69, 51 + 21 * b1 + 12 * b2];
  const r0 = [0, 1, 2, 3], r1 = [0, 1, 3, 2], r2 = [2, 1, 3, 0];
  const m1 = eIO(seg(t, S.boost1 + .3, S.boost1 + .9)), m2 = eIO(seg(t, S.boost2 + .3, S.boost2 + .9));
  for (let k = 0; k < 4; k++) txt(ctx, `${k + 1}位`, 110, 290 + k * 150, 70, { align: 'left', sw: 10, fill: k === 0 ? '#ffd23f' : '#fff' });
  rows.forEach(([nm, col], i) => {
    const grow = eOut(seg(t, S.bars + i * .08, S.bars + i * .08 + .5));
    const rank = lerp(lerp(r0[i], r1[i], m1), r2[i], m2), y = 290 + rank * 150, x0 = 560, bw = 1100 * scores[i] / 100 * grow;
    ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 25; rr(ctx, x0, y - 50, Math.max(bw, 20), 100, 20); ctx.fillStyle = col; ctx.fill(); ctx.restore();
    if (i === 3 || i === 0) { // 光/闇が当たった行を光らせる
      const hit = i === 3 ? Math.max(1 - seg(t, S.boost1, S.boost1 + 1), t > S.boost2 ? 1 - seg(t, S.boost2, S.boost2 + 1) : 0) * (t > S.boost1 ? 1 : 0) : (t > S.boost2 ? 1 - seg(t, S.boost2, S.boost2 + 1) : 0);
      if (hit > 0) { ctx.save(); ctx.globalAlpha = hit; ctx.lineWidth = 14; ctx.strokeStyle = i === 3 ? '#fff6c2' : '#b46cff'; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 40; rr(ctx, x0, y - 50, Math.max(bw, 20), 100, 20); ctx.stroke(); ctx.restore(); }
    }
    txt(ctx, nm, x0 - 30, y, 62, { align: 'right', font: 'Maru', sw: 10 });
    txt(ctx, `${Math.round(scores[i])}点`, x0 + bw + 20, y, 60, { align: 'left', sw: 10, alpha: grow });
  });
  // カード（光→闇）
  const card = (t0, t1, light) => {
    if (t < t0 || t > t1 + .4) return;
    const p = eBack(seg(t, t0, t0 + .35)), out = eIn(seg(t, t1 - .1, t1 + .3));
    const fromX = light ? -500 : W + 500, tx = W / 2 + (light ? -1 : 1) * out * 700;
    ctx.save(); ctx.translate(lerp(fromX, W / 2, eOut(seg(t, t0, t0 + .35))) + (tx - W / 2), 560); ctx.scale(p * (1 - out * .6), p * (1 - out * .6)); ctx.rotate(light ? -.05 : .05);
    rr(ctx, -420, -200, 840, 400, 30);
    const g = ctx.createLinearGradient(0, -200, 0, 200);
    if (light) { g.addColorStop(0, '#fff6c2'); g.addColorStop(1, '#ffb703'); } else { g.addColorStop(0, '#4a1a7a'); g.addColorStop(1, '#0c0220'); }
    ctx.shadowColor = light ? '#ffe08a' : '#8a3cff'; ctx.shadowBlur = 80; ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0;
    ctx.lineWidth = 14; ctx.strokeStyle = light ? '#fff' : '#b46cff'; ctx.stroke();
    if (light) {
      txt(ctx, '光の逆転カード', 0, -110, 66, { fill: '#7a1f00', stroke: '#fff', sw: 10 });
      txt(ctx, '全国から応援の寄付', 0, -5, 70, { font: 'Maru', fill: '#222', sw: 0, shadow: false });
      txt(ctx, 'いちばん下に +300億円', 0, 100, 72, { fill: '#c1121f', stroke: '#fff', sw: 10 });
    } else {
      evilTxt(ctx, '闇の逆転カード', 0, -110, 66, t);
      txt(ctx, 'お金の大移動', 0, -5, 70, { font: 'Maru', fill: '#e6d2ff', sw: 0, shadow: false });
      txt(ctx, '1位 → いちばん下へ 200億円', 0, 100, 64, { fill: '#ff6b9a', stroke: '#12002a', sw: 10 });
    }
    ctx.restore();
  };
  card(S.light, S.boost1, true); card(S.dark, S.boost2, false);
  if (t > S.cap) {
    const p = eOut(seg(t, S.cap, S.cap + .3));
    ctx.fillStyle = `rgba(0,0,0,${.75 * p})`; ctx.fillRect(0, 920, W, 160);
    slam(ctx, t, S.cap, s => { ctx.save(); ctx.translate(W / 2, 1000); ctx.scale(s, s); txt(ctx, '最下位から まさかの逆転！？', 0, 0, 96, { fill: '#ffd23f', stroke: '#000', sw: 14 }); ctx.restore(); });
  }
  ctx.restore();
  flash(ctx, t, S.boost1, .3, '255,240,160', .8);
  flash(ctx, t, S.boost2, .3, '150,80,255', .7);
  exitFade(ctx, t, S.end, .15);
}

function s7(ctx, t, A) { // 結果発表
  const S = C.s7;
  ctx.fillStyle = '#07051a'; ctx.fillRect(0, 0, W, H);
  // スポットライト
  for (let i = 0; i < 3; i++) {
    const a = Math.sin(t * 1.3 + i * 2.1) * .35, x = W * (.2 + .3 * i);
    ctx.save(); ctx.translate(x, -50); ctx.rotate(a);
    const g = ctx.createLinearGradient(0, 0, 0, 1300); g.addColorStop(0, 'rgba(255,240,200,.35)'); g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(30, 0); ctx.lineTo(260, 1300); ctx.lineTo(-260, 1300); ctx.fill(); ctx.restore();
  }
  const winner = t > S.win;
  if (!winner) {
    slam(ctx, t, S.start + .05, s => { ctx.save(); ctx.translate(W / 2, 130); ctx.scale(s, s); txt(ctx, '結果発表', 0, 0, 160, { fill: '#ffd23f', stroke: '#5a3a00', sw: 24 }); ctx.restore(); });
    const plates = [['4位', '工業の市', S.r4], ['3位', '海辺の市', S.r3], ['2位', '火山の市', S.r2]];
    plates.forEach(([rk, nm, t0], i) => {
      if (t < t0) return; const p = eBack(seg(t, t0, t0 + .3));
      const y = 880 - i * 170;
      ctx.save(); ctx.translate(W / 2 - (1 - p) * 1400, y);
      rr(ctx, -560, -65, 1120, 130, 65); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.stroke();
      txt(ctx, rk, -420, 0, 80, { sw: 12, fill: '#fff' });
      txt(ctx, nm, 80, 0, 80, { font: 'Maru', sw: 10 });
      ctx.restore();
    });
    if (t > S.ask) {
      const p = eOut(seg(t, S.ask, S.ask + .3));
      ctx.fillStyle = `rgba(0,0,0,${.88 * p})`; ctx.fillRect(0, 0, W, H);
      txt(ctx, '最優秀市長は…', W / 2, 470 + Math.sin(t * 20) * 3 * (t > S.ask + .5 ? 1 : 0), 150, { fill: '#fff', stroke: '#000', sw: 20, alpha: p });
      // ドラムロールの点々
      const dots = Math.floor((t - S.ask) * 4) % 4;
      txt(ctx, '・'.repeat(dots), W / 2, 660, 120, { fill: '#ffd23f', sw: 0 });
    }
  } else {
    radial(ctx, '#ffcf4a', '#b5179e', W / 2, 450);
    rays(ctx, W / 2, 450, t, '#fff', 20, .3);
    const p = eBack(seg(t, S.win, S.win + .4));
    crown(ctx, W / 2, 230, p * 1.2);
    slam(ctx, t, S.win + .1, s => { ctx.save(); ctx.translate(W / 2, 520); ctx.scale(s, s); txt(ctx, '？？？', 0, 0, 250, { fill: '#fff', stroke: '#7a1f00', sw: 30 }); ctx.restore(); }, 3);
    slam(ctx, t, S.you, s => { ctx.save(); ctx.translate(W / 2, 850); ctx.scale(s, s); ctx.rotate(-.03); txt(ctx, 'キミかもしれない！', 0, 0, 150, { fill: '#ffe14d', stroke: '#1b1b3a', sw: 24 }); ctx.restore(); });
    confetti(ctx, t, S.win, 23, 220, W / 2, 400);
  }
  flash(ctx, t, S.win, .4, '255,255,255', 1);
  exitFade(ctx, t, S.end, .15);
}

function s8(ctx, t, A) { // タイトル
  const S = C.s8;
  city(ctx, t, { lit: 1, power: 1 });
  ctx.fillStyle = 'rgba(10,10,40,.45)'; ctx.fillRect(0, 0, W, H);
  rays(ctx, W / 2, 420, t, '#ffd23f', 18, .12);
  const p = eOut(seg(t, S.start, S.start + .4));
  txt(ctx, 'エネルギー戦略ゲーム2026', W / 2, 190 - (1 - p) * 80, 100, { font: 'Maru', fill: '#fff', stroke: '#1b1b3a', sw: 16, alpha: p });
  slam(ctx, t, S.logo, s => { ctx.save(); ctx.translate(W / 2, 400); ctx.scale(s, s); ctx.rotate(-.02);
    txt(ctx, '市長バトル', 0, 20, 260, { fill: '#ffd23f', stroke: '#e85d04', sw: 34 }); ctx.restore(); }, 2.6);
  const chips = ['班で1台のChromebook', '2〜5人', '5ターン'];
  const cw = [700, 330, 360]; let x = W / 2 - (cw.reduce((a, b) => a + b) + 60) / 2;
  chips.forEach((c, i) => {
    const q = eBack(seg(t, S.chips + i * .12, S.chips + i * .12 + .35));
    ctx.save(); ctx.translate(x + cw[i] / 2, 650); ctx.scale(q, q);
    rr(ctx, -cw[i] / 2, -55, cw[i], 110, 55); ctx.fillStyle = '#fff'; ctx.fill();
    txt(ctx, c, 0, 2, 58, { font: 'Maru', fill: '#1b1b3a', sw: 0, shadow: false });
    ctx.restore(); x += cw[i] + 30;
  });
  slam(ctx, t, S.cta, s => { ctx.save(); ctx.translate(W / 2, 840); ctx.scale(s, s); txt(ctx, '次の授業で 対戦だ！', 0, 0, 130, { fill: '#fff', stroke: '#ff3d7f', sw: 22 }); ctx.restore(); });
  txt(ctx, '© Irie Kanji', W - 60, H - 50, 40, { align: 'right', font: 'Maru', sw: 6, alpha: p });
  flash(ctx, t, S.logo, .25);
  if (t > C.total - .5) { ctx.fillStyle = `rgba(0,0,0,${seg(t, C.total - .5, C.total)})`; ctx.fillRect(0, 0, W, H); }
}

const SCENES = [['s1', s1], ['s2', s2], ['s3', s3], ['s4', s4], ['s5', s5], ['s6', s6], ['s7', s7], ['s8', s8]];
function draw(ctx, t, A) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  for (const [k, fn] of SCENES) { const S = C[k]; if (t >= S.start && t < S.end) { fn(ctx, t, A); break; } }
  post(ctx, t, A);
}
// 映画っぽい仕上げ：光のにじみ・周辺を暗く・フィルムの粒
function post(ctx, t, A) {
  if (!A.small) return;
  const sm = A.small, sx = sm.getContext('2d');
  sx.clearRect(0, 0, sm.width, sm.height); sx.fillStyle = '#000'; sx.fillRect(0, 0, sm.width, sm.height); sx.save(); sx.filter = 'brightness(.75) contrast(2.4) blur(6px)'; sx.drawImage(ctx.canvas, 0, 0, sm.width, sm.height); sx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .4; ctx.drawImage(sm, 0, 0, W, H); ctx.restore();
  const g = ctx.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * 1.05); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (A.grain) { const gr = A.grain[Math.floor(t * 24) % A.grain.length]; ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .12; ctx.drawImage(gr, 0, 0, W, H); ctx.restore(); }
}
module.exports = { draw, W, H, C };
