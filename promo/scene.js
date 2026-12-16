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
function darkWorld(ctx, t, A, t0, bolts = [], img) {
  const lt = t - t0;
  let lightning = 0; for (const b of bolts) { const d = t - b; if (d >= 0 && d < .3) lightning = Math.max(lightning, 1 - d / .3); }
  graded(ctx, img || A.typhoon, 'dark', 1.1 + lt * .02 + Math.sin(t * 9) * .003, lt * 15, t);
  if (lightning) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `rgba(190,170,255,${.55 * lightning})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  rain(ctx, t); smoke(ctx, t, 1);
  bolts.forEach((b, i) => bolt(ctx, t, b, W * (.62 + .2 * i), 50 + i));
}

// 伏せカードの表：写真＋カード名＋光/闇
function eventFront(ctx, w, h, img, title, kind, t) {
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  if (kind === 'light') { g.addColorStop(0, '#fff6c2'); g.addColorStop(1, '#ffb703'); }
  else if (kind === 'dark') { g.addColorStop(0, '#5a2a8a'); g.addColorStop(1, '#14052b'); }
  else if (kind === 'split') { g.addColorStop(0, '#ffd35a'); g.addColorStop(.5, '#ffb703'); g.addColorStop(.5001, '#3a1260'); g.addColorStop(1, '#14052b'); }
  else { g.addColorStop(0, '#d8dde8'); g.addColorStop(1, '#8a93a6'); }
  rr(ctx, -w / 2, -h / 2, w, h, 24); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 10; ctx.strokeStyle = kind === 'dark' ? '#b46cff' : '#fff'; ctx.stroke();
  ctx.save(); rr(ctx, -w / 2 + 18, -h / 2 + 18, w - 36, h * .42, 14); ctx.clip();
  ctx.filter = kind === 'dark' ? 'saturate(.4) brightness(.7)' : 'none';
  photo(ctx, img, -w / 2 + 18, -h / 2 + 18, w - 36, h * .42); ctx.restore();
  const lines = title.split('\n');
  const tc = kind === 'dark' ? '#fff' : kind === 'none' ? '#1b1b3a' : '#2a1600';
  lines.forEach((ln, i) => txt(ctx, ln, 0, 40 + i * 56 - (lines.length - 1) * 28, 46, kind === 'split' ? { font: 'Maru', fill: '#fff', stroke: '#12002a', sw: 9, shadow: false } : { font: 'Maru', fill: tc, sw: 0, shadow: false }));
  const lab = { light: '光のカード', dark: '闇のカード', split: '市によってちがう！', none: 'ふつうのカード' }[kind];
  const lc = { light: '#c1121f', dark: '#d9b3ff', split: '#fff', none: '#333' }[kind];
  rr(ctx, -w / 2 + 16, h / 2 - 96, w - 32, 74, 37); ctx.fillStyle = kind === 'split' ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.25)'; ctx.fill();
  txt(ctx, lab, 0, h / 2 - 59, kind === 'split' ? 38 : 44, { fill: lc, stroke: kind === 'dark' || kind === 'split' ? '#12002a' : '#fff', sw: 7, shadow: false });
}
function seatChip(ctx, x, y, nm, col, s = 1, a = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= a;
  ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke();
  txt(ctx, nm[0], 0, 2, 34, { fill: '#fff', stroke: '#111', sw: 6, shadow: false });
  ctx.restore();
}
const SEATS = [['海辺', '#4cc9f0'], ['火山', '#ef476f'], ['工業', '#ffd23f'], ['港', '#3ddc97']];

function s3(ctx, t, A) { // 運命のカード：伏せカード → ひとりずつひみつで → せーの！ → 同じカードでも光か闇か
  const S = C.s3;
  if (t < S.split) {
    radial(ctx, '#241650', '#04020c');
    motes(ctx, t, 8, 40, 'rgba(160,130,255,.7)', true);
    txt(ctx, '運命のカード', W / 2, 110, 110, { fill: '#fff', stroke: '#3b1d8f', sw: 20, alpha: eOut(seg(t, S.start, S.start + .3)) * (1 - seg(t, S.focus, S.focus + .3)) });
    if (t > S.sub && t < S.seeno) {
      const msg = t < S.pick0 ? '人数分のカードが 伏せて出る' : 'ひとりずつ ひみつで1枚えらぶ';
      const t0 = t < S.pick0 ? S.sub : S.pick0;
      txt(ctx, msg, W / 2, 235, 64, { font: 'Maru', fill: '#ffe9a0', stroke: '#1b0b45', sw: 10, alpha: eOut(seg(t, t0, t0 + .25)) * (1 - seg(t, S.seeno - .2, S.seeno)) });
    }
    const cw = 300, ch = 430, cy = 590;
    const backs = [['世界', '#2f80ed'], ['天気', '#e09400'], ['技術', '#2fae6a'], ['災害', '#e8251a']];
    const fronts = [[A.windy, 'ちょうどいい風', 'light'], [A.led, '省エネ家電が\n広がる', 'none'], [A.strait, 'ホルムズ海峡が\nふたたび封鎖', 'split'], [A.quake, '大きな地震', 'dark']];
    const picks = [2, 0, 2, 3];
    const cur = t >= S.pick0 && t < S.pick0 + 4 * S.pickStep ? Math.floor((t - S.pick0) / S.pickStep) : -1;
    const flipP = eIO(seg(t, S.flip, S.flip + .4));
    const fz = eIO(seg(t, S.focus, S.focus + .55));
    backs.forEach(([lb, col], i) => {
      const p = eBack(seg(t, S.start + .3 + i * .1, S.start + .3 + i * .1 + .45));
      let x = W / 2 + (i - 1.5) * 380, y = cy + (1 - p) * 800, sc = 1, al = 1;
      const hov = cur >= 0 && picks[cur] === i ? eOut(seg((t - S.pick0) % S.pickStep, .15, .4)) * (1 - seg((t - S.pick0) % S.pickStep, .6, .75)) : 0;
      if (i === 2) { x = lerp(x, W / 2, fz); y = lerp(y, 540, fz); sc = 1 + .45 * fz; } else al = 1 - fz;
      if (i === 1 && t > S.flip + .5) al *= .45;
      if (al <= 0) return;
      ctx.save(); ctx.globalAlpha = al; ctx.translate(x, y); ctx.scale(sc, sc);
      const k = fronts[i][2];
      ctx.shadowColor = hov ? SEATS[cur][1] : t > S.flip + .2 ? (k === 'dark' ? '#8a3cff' : k === 'none' ? 'rgba(0,0,0,.6)' : '#ffd56a') : 'rgba(0,0,0,.6)';
      ctx.shadowBlur = hov ? 80 : t > S.flip + .2 && k !== 'none' ? 70 : 30;
      drawCard(ctx, 0, 0, cw, ch, flipP, () => cardBack(ctx, cw, ch, lb, col), () => eventFront(ctx, cw, ch, fronts[i][0], fronts[i][1], k, t), (i - 1.5) * .03 * (1 - fz), 50 * hov);
      ctx.restore();
      // えらんだ人のしるし
      if (fz < 1) picks.forEach((ci, s) => {
        if (ci !== i) return; const tp = S.pick0 + s * S.pickStep + .45; if (t < tp) return;
        const n = picks.slice(0, s).filter(c => c === i).length;
        seatChip(ctx, x - 40 + n * 80 * sc, y + ch / 2 * sc + 55, SEATS[s][0], SEATS[s][1], eBack(seg(t, tp, tp + .25)), 1 - fz);
      });
    });
    // いま選んでいる人
    if (cur >= 0) {
      const lt = (t - S.pick0) % S.pickStep, a = eOut(seg(lt, 0, .15)) * (1 - seg(lt, .62, .75));
      const [nm, col] = SEATS[cur];
      ctx.save(); ctx.globalAlpha = a; rr(ctx, W / 2 - 330, 950, 660, 100, 50); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore();
      txt(ctx, `${nm}の市長の番`, W / 2, 1000, 58, { fill: '#fff', stroke: '#111', sw: 10, alpha: a });
      // 指
      const tx = W / 2 + (picks[cur] - 1.5) * 380, f = eIO(seg(lt, .05, .35));
      const px = lerp(W / 2, tx + 60, f), py = lerp(980, cy + 120, f);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(px, py); ctx.rotate(-.5);
      rr(ctx, -22, -70, 44, 110, 22); ctx.fillStyle = '#ffe0bd'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#3a2410'; ctx.stroke(); ctx.restore();
    }
    if (t > S.same && t < S.seeno) {
      const q = eBack(seg(t, S.same, S.same + .3));
      ctx.save(); ctx.translate(W / 2 + .5 * 380 + 120, 330); ctx.rotate(.08); ctx.scale(q, q);
      rr(ctx, -250, -55, 500, 110, 55); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#ff3d7f'; ctx.stroke();
      txt(ctx, '同じカードでもOK！', 0, 2, 52, { font: 'Maru', fill: '#ff3d7f', sw: 0, shadow: false }); ctx.restore();
    }
    // せーの！
    if (t > S.seeno - .1 && t < S.flip + .6) {
      ctx.fillStyle = `rgba(0,0,0,${.45 * seg(t, S.seeno - .1, S.seeno) * (1 - seg(t, S.flip, S.flip + .3))})`; ctx.fillRect(0, 0, W, H);
      const a = 1 - seg(t, S.flip + .1, S.flip + .5);
      slam(ctx, t, S.seeno, s => { ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, 560); ctx.scale(s, s); ctx.rotate(-.04);
        txt(ctx, 'せーの！', 0, 0, 280, { fill: '#fff', stroke: '#ff3d7f', sw: 36 }); ctx.restore(); }, 3);
    }
    if (t > S.flip + .15 && t < S.focus) { rays(ctx, W / 2 - 1.5 * 380, cy, t, '#ffe9a0', 14, .18 * seg(t, S.flip + .15, S.flip + .4)); smoke(ctx, t, .5 * seg(t, S.flip + .3, S.flip + .7)); }
    flash(ctx, t, S.flip + .2, .35, '255,245,215', .8);
    if (t > S.focus + .3) txt(ctx, '海辺の市と 工業の市が えらんだカード…', W / 2, 1010, 54, { font: 'Maru', sw: 10, alpha: seg(t, S.focus + .3, S.focus + .5) });
    if (t > S.split - .2) { ctx.fillStyle = `rgba(255,255,255,${eIn(seg(t, S.split - .2, S.split))})`; ctx.fillRect(0, 0, W, H); }
    return;
  }
  // 同じカードでも 光か、闇か。（斜めに分かれた画面）
  const p = eOut(seg(t, S.split, S.split + .5));
  const cut = (y) => W / 2 + (y - H / 2) * -.35 + (1 - p) * W * .6;
  ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cut(0), 0); ctx.lineTo(cut(H), H); ctx.lineTo(0, H); ctx.closePath(); ctx.clip();
  lightWorld(ctx, t, A, S.split); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.moveTo(cut(0), 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(cut(H), H); ctx.closePath(); ctx.clip();
  darkWorld(ctx, t, A, S.split, [S.split + .3, S.q + .05], A.strait); ctx.restore();
  ctx.save(); ctx.shadowColor = '#fff'; ctx.shadowBlur = 40; ctx.strokeStyle = '#fff'; ctx.lineWidth = 6 + 3 * Math.sin(t * 30);
  ctx.beginPath(); for (let y = 0; y <= H; y += 40) { const x = cut(y) + (hash(Math.floor(t * 20) * 100 + y) - .5) * 18; y ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.restore();
  flash(ctx, t, S.split, .4, '255,255,255', 1);
  if (t > S.split + .2) txt(ctx, '同じカードでも', W / 2, 110, 90, { fill: '#fff', stroke: '#000', sw: 18, alpha: seg(t, S.split + .2, S.split + .5) });
  const ca = eBack(seg(t, S.split + .4, S.split + .75));
  if (ca > 0) {
    for (const [x, nm, col, sub, light] of [[470, '海辺の市', '#4cc9f0', 'プラス！', true], [1450, '工業の市', '#ffd23f', 'マイナス…', false]]) {
      ctx.save(); ctx.translate(x, 270); ctx.scale(ca, ca);
      rr(ctx, -200, -50, 400, 100, 50); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.stroke();
      txt(ctx, nm, 0, 2, 56, { fill: '#fff', stroke: '#111', sw: 10 });
      if (light) glowTxt(ctx, sub, 0, 135, 92, { fill: '#fff3b0', stroke: '#6b2a00', sw: 16, glow: '#ffb703', blur: 30 }); else evilTxt(ctx, sub, 0, 135, 92, t);
      ctx.restore();
    }
  }
  slam(ctx, t, S.q, s => { ctx.save(); ctx.translate(W / 2, 620); ctx.scale(s, s);
    glowTxt(ctx, '光か、', -330, 0, 230, { fill: '#fff3b0', stroke: '#6b2a00', sw: 34, glow: '#ffb703', blur: 40 });
    evilTxt(ctx, '闇か。', 370, 0, 230, t); ctx.restore(); }, 2.6);
  slam(ctx, t, S.tag, s => { ctx.save(); ctx.translate(W / 2, 900); ctx.scale(s, s);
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

function s5(ctx, t, A) { // 大停電：ひとりずつ決めます → 準備できた！ → せーの！
  const S = C.s5;
  let power = 1;
  if (t >= S.flick && t < S.out) power = hash(Math.floor(t * 20)) > .45 ? 1 : 0;
  if (t >= S.out) power = 0;
  if (t >= S.back) power = 1;
  const lit = t >= S.back ? clamp(seg(t, S.back, S.back + .5)) : 1;
  ctx.save(); shake(ctx, t, S.out, 30, .6); shake(ctx, t, S.back, 14, .4);
  city(ctx, t, { lit, power, glow: t > S.back ? 1.6 : 1 });
  if (t < S.flick) txt(ctx, '2033年…', 120, 110, 80, { align: 'left', font: 'Maru', sw: 10, alpha: seg(t, S.start, S.start + .3) });
  if (t >= S.out && t < S.back) {
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H);
    const jit = (hash(Math.floor(t * 30)) - .5) * 10;
    slam(ctx, t, S.out + .15, s => { ctx.save(); ctx.translate(W / 2 + jit, 190); ctx.scale(s, s); txt(ctx, '大停電！！', 0, 0, 200, { fill: '#ff2d2d', stroke: '#fff', sw: 18 }); ctx.restore(); }, 3);
    if (t > S.lead) {
      const p = eOut(seg(t, S.lead, S.lead + .3));
      txt(ctx, '出す電気は ひとりずつ決めます', W / 2, 365, 78, { fill: '#fff', stroke: '#000', sw: 14, alpha: p });
      const pos = [[560, 560], [1360, 560], [1360, 820], [560, 820]];
      const vals = [25, 40, 20, 20], cols = SEATS.map(s => s[1]);
      SEATS.forEach(([nm, col], i) => {
        const [x, y] = pos[i];
        const a = eBack(seg(t, S.lead + i * .08, S.lead + i * .08 + .3));
        ctx.save(); ctx.translate(x, y); ctx.scale(a, a);
        ctx.beginPath(); ctx.arc(0, 0, 90, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#fff'; ctx.stroke();
        txt(ctx, nm, 0, 4, 60, { fill: '#fff', stroke: '#111', sw: 10 });
        const dx = (i === 0 || i === 3) ? -175 : 175;
        const decided = t > S.pass0 + i * S.passStep + .72;
        if (decided && t < S.reveal + i * .18) txt(ctx, '？', dx, 0, 90, { fill: '#ffd23f', stroke: '#000', sw: 12 });
        if (t >= S.reveal + i * .18) { const q = eBack(seg(t, S.reveal + i * .18, S.reveal + i * .18 + .25));
          ctx.save(); ctx.translate(dx, 0); ctx.scale(q, q); txt(ctx, '' + vals[i], 0, 0, 100, { fill: '#fff', stroke: col, sw: 16 }); ctx.restore(); }
        ctx.restore();
      });
      // Chromebook が回る（受け取る → 準備できた！ → こっそり入力）
      if (t > S.pass0 - .3 && t < S.seeno) {
        const k = clamp(Math.floor((t - S.pass0) / S.passStep), 0, 3), lt = t - S.pass0 - k * S.passStep;
        const from = k === 0 ? [W / 2, 690] : pos[k - 1].map((v, j) => lerp(v, [W / 2, 690][j], .55));
        const to = pos[k].map((v, j) => lerp(v, [W / 2, 690][j], .55));
        const f = t < S.pass0 ? 0 : eIO(seg(lt, 0, .3));
        const lx = lerp(from[0], to[0], f), ly = lerp(from[1], to[1], f);
        laptop(ctx, lx, ly + 60, .9, cols[k]);
        if (t >= S.pass0 && lt > .3 && lt < S.passStep - .05) {
          const q = eBack(seg(lt, .3, .45)), press = lt > .55 && lt < .68 ? .9 : 1;
          ctx.save(); ctx.translate(lx, ly - 120); ctx.scale(q * press, q * press);
          rr(ctx, -190, -44, 380, 88, 44); ctx.fillStyle = lt > .55 ? '#1f9d55' : '#2fae6a'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.stroke();
          txt(ctx, '準備できた！', 0, 2, 50, { fill: '#fff', stroke: '#0b3d20', sw: 8, shadow: false }); ctx.restore();
        }
      }
      // せーの！
      if (t > S.seeno) {
        const a = 1 - seg(t, S.reveal - .1, S.reveal + .15);
        slam(ctx, t, S.seeno, s => { ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, 690); ctx.scale(s, s); ctx.rotate(-.04); txt(ctx, 'せーの！', 0, 0, 170, { fill: '#fff', stroke: '#ff3d7f', sw: 26 }); ctx.restore(); }, 2.6);
      }
      // メーター（合計は最後までひみつ）
      const mx = 360, mw = 1200, my = 990;
      let m = 0; for (let i = 0; i < 4; i++) m += .2625 * eOut(seg(t, S.reveal + i * .18, S.reveal + i * .18 + .3));
      rr(ctx, mx, my - 30, mw, 60, 30); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fill();
      if (m > 0) { rr(ctx, mx, my - 30, Math.max(60, mw * Math.min(m, 1)), 60, 30); ctx.fillStyle = m >= 1 ? '#3ddc97' : '#ffd23f'; ctx.fill(); }
      ctx.fillStyle = '#fff'; ctx.fillRect(mx + mw - 4, my - 48, 8, 96);
      txt(ctx, '足りない電気', mx - 30, my, 50, { align: 'right', font: 'Maru', sw: 8 });
      txt(ctx, m > 0 ? `${Math.round(m * 100)}%` : '？', mx + mw + 30, my, 58, { align: 'left', sw: 10, fill: m >= 1 ? '#3ddc97' : '#ffd23f' });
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

function s6(ctx, t, A) { // ひみつのミッション
  const S = C.s6;
  radial(ctx, '#14234f', '#02030c');
  motes(ctx, t, 31, 50, 'rgba(120,180,255,.7)', true);
  const p = eBack(seg(t, S.card, S.card + .45));
  ctx.save(); ctx.translate(560, 560 + (1 - p) * 700); ctx.rotate(-.06 + Math.sin(t * 1.4) * .015);
  ctx.shadowColor = '#4cc9f0'; ctx.shadowBlur = 70;
  const cw = 520, ch = 700; const g = ctx.createLinearGradient(0, -ch / 2, 0, ch / 2); g.addColorStop(0, '#22346e'); g.addColorStop(1, '#0b1233');
  rr(ctx, -cw / 2, -ch / 2, cw, ch, 30); ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0; ctx.lineWidth = 12; ctx.strokeStyle = '#ffcf4a'; ctx.stroke();
  txt(ctx, 'ひみつの', 0, -250, 66, { fill: '#ffcf4a', stroke: '#0b1233', sw: 10, shadow: false });
  txt(ctx, 'ミッション', 0, -170, 80, { fill: '#ffcf4a', stroke: '#0b1233', sw: 12, shadow: false });
  // 錠前
  ctx.lineWidth = 18; ctx.strokeStyle = '#cfd8ff'; ctx.beginPath(); ctx.arc(0, -10, 62, Math.PI, 0); ctx.stroke();
  rr(ctx, -95, -10, 190, 150, 20); ctx.fillStyle = '#cfd8ff'; ctx.fill(); ctx.beginPath(); ctx.arc(0, 50, 20, 0, 7); ctx.fillStyle = '#0b1233'; ctx.fill(); ctx.fillRect(-7, 55, 14, 50);
  txt(ctx, '？？？', 0, 245, 100, { fill: '#fff', stroke: '#0b1233', sw: 14, shadow: false });
  ctx.restore();
  slam(ctx, t, S.start + .05, s => { ctx.save(); ctx.translate(1330, 230); ctx.scale(s, s); txt(ctx, 'さらに！', 0, 0, 110, { fill: '#fff', stroke: '#ff3d7f', sw: 18 }); ctx.restore(); }, 1.8);
  slam(ctx, t, S.pts, s => { ctx.save(); ctx.translate(1330, 470); ctx.scale(s, s);
    txt(ctx, '2040年に達成で', 0, -95, 70, { font: 'Maru', fill: '#fff', stroke: '#0b1233', sw: 12 });
    glowTxt(ctx, '+10点！', 0, 50, 210, { fill: '#ffe14d', stroke: '#7a3a00', sw: 28, glow: '#ffb703', blur: 40 }); ctx.restore(); });
  if (t > S.secret) {
    const q = eBack(seg(t, S.secret, S.secret + .3));
    ctx.save(); ctx.translate(1330, 760); ctx.scale(q, q); ctx.rotate(-.04);
    rr(ctx, -420, -60, 840, 120, 60); ctx.fillStyle = '#ff3d7f'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.stroke();
    txt(ctx, '最後の発表まで ないしょ！', 0, 2, 58, { fill: '#fff', stroke: '#6a0030', sw: 10, shadow: false }); ctx.restore();
  }
  if (t > S.rank) {
    const a = seg(t, S.rank, S.rank + .3);
    ctx.fillStyle = `rgba(0,0,0,${.55 * a})`; ctx.fillRect(0, 920, W, 160);
    txt(ctx, '順位も 最後まで ひみつ…！', W / 2, 1000, 72, { fill: '#cfd8ff', stroke: '#000', sw: 12, alpha: a });
  }
  flash(ctx, t, S.pts, .25, '255,240,200', .6);
  exitFade(ctx, t, S.end, .2);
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
