'use strict';
/* Kloetzchen-Turm 4: Zeichnen nach dem Entwurf (Buehne 1920 x 1080, wird auf den Bildschirm skaliert).
   Alles Feste (Hintergrund, Karten, Spielfeld, Klotz-Bilder) wird einmal vorgerechnet und dann nur kopiert: laeuft auch auf schwachen Fernseh-Sticks */
(function () {
const K = window.K, S = Spiel, st = K.st;
const CELL = 60, BX = 720, BY = 148, COL = K.COLORS;
const BOARD = [700, 118, 520, 900], TOWER = [200, 150, 380, 520], CAM = [200, 700, 380, 285], NEXT = [1340, 150, 428, 228], HELP = [1340, 385, 428, 380];
let k = 1, ox = 0, oy = 0, bg = null, shapesCache = {}, labels = {};
// Text als fertiges Bild merken (Text zeichnen ist auf schwachen Geraeten teuer)
function label(c, id, t, x, y, size, col, weight) {
  let L = labels[id];
  if (!L || L.t !== t) { const cv = document.createElement('canvas'), w = 420, h = size * 1.6; cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k); const q = cv.getContext('2d'); q.scale(k, k); text(q, t, w / 2, h / 2, size, col, 'center', weight); L = labels[id] = { t, cv, w, h }; }
  c.drawImage(L.cv, x - L.w / 2, y - L.h / 2, L.w, L.h);
}
const FONT = '"Baloo 2", Arial, sans-serif';

function view() { k = Math.min(S.W / 1920, S.H / 1080); ox = (S.W - 1920 * k) / 2; oy = (S.H - 1080 * k) / 2; }
const stage = c => c.setTransform(k, 0, 0, k, ox, oy);
function rr(c, x, y, w, h, q) { c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + w, y, x + w, y + h, q); c.arcTo(x + w, y + h, x, y + h, q); c.arcTo(x, y + h, x, y, q); c.arcTo(x, y, x + w, y, q); c.closePath(); }
function shade(h, f) { const n = parseInt(h.slice(1), 16), m = v => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)))); return 'rgb(' + m(n >> 16) + ',' + m(n >> 8 & 255) + ',' + m(n & 255) + ')'; }
function text(c, t, x, y, size, col, align, weight) { c.font = (weight || 800) + ' ' + size + 'px ' + FONT; c.textAlign = align || 'left'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(t, x, y); }
function star(c, x, y, s, col) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? s * 0.42 : s; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }

/* ---------- Klotz-Bilder (je Farbe und Groesse einmal) ---------- */
function blockArt(c, x, y, s, col, face) {
  const g = c.createLinearGradient(x, y, x, y + s); g.addColorStop(0, shade(col, 0.25)); g.addColorStop(1, shade(col, -0.18));
  c.fillStyle = shade(col, -0.35); rr(c, x + 3, y + 5, s - 6, s - 6, s * 0.2); c.fill();
  c.fillStyle = g; rr(c, x + 3, y + 2, s - 6, s - 7, s * 0.2); c.fill();
  c.fillStyle = 'rgba(255,255,255,.4)'; rr(c, x + s * 0.18, y + s * 0.12, s * 0.4, s * 0.14, s * 0.07); c.fill();
  if (face) { c.fillStyle = '#14324a'; c.beginPath(); c.arc(x + s * 0.36, y + s * 0.48, s * 0.07, 0, 7); c.arc(x + s * 0.64, y + s * 0.48, s * 0.07, 0, 7); c.fill(); c.strokeStyle = '#14324a'; c.lineWidth = s * 0.05; c.lineCap = 'round'; c.beginPath(); c.arc(x + s / 2, y + s * 0.6, s * 0.13, 0.2, Math.PI - 0.2); c.stroke(); }
}
function sprite(col, s, face) {
  const key = col + s + (face ? 'f' : '');
  if (!shapesCache[key]) { const cv = document.createElement('canvas'), px = Math.ceil(s * k); cv.width = cv.height = px; const c = cv.getContext('2d'); c.scale(px / s, px / s); blockArt(c, 0, 0, s, col, face); shapesCache[key] = cv; }
  return shapesCache[key];
}
const block = (c, x, y, s, col, face) => c.drawImage(sprite(col, s, face), x, y, s, s);

/* ---------- Strichmaennchen fuer die Hilfe ---------- */
function fig(c, x, y, s, P, col) {
  const L = (a, b) => { c.moveTo(x + P[a][0] * s, y + P[a][1] * s); c.lineTo(x + P[b][0] * s, y + P[b][1] * s); };
  c.strokeStyle = col; c.lineWidth = s * 5; c.lineCap = 'round'; c.beginPath();
  L('n', 'p'); L('sl', 'sr'); L('sl', 'el'); L('el', 'wl'); L('sr', 'er'); L('er', 'wr'); L('p', 'kl'); L('kl', 'fl'); L('p', 'kr'); L('kr', 'fr'); c.stroke();
  c.fillStyle = col; c.beginPath(); c.arc(x + P.h[0] * s, y + P.h[1] * s, s * 8, 0, 7); c.fill();
}
const ICON_LEAN = { h: [62, 24], n: [58, 33], p: [48, 62], sl: [47, 34], sr: [69, 39], el: [40, 48], wl: [36, 60], er: [72, 52], wr: [70, 64], kl: [42, 78], fl: [40, 94], kr: [56, 78], fr: [58, 94] };
const ICON_ARMS = { h: [50, 24], n: [50, 34], p: [50, 64], sl: [39, 37], sr: [61, 37], el: [32, 22], wl: [34, 8], er: [68, 22], wr: [66, 8], kl: [42, 80], fl: [40, 96], kr: [58, 80], fr: [60, 96] };
const ICON_SQUAT = { h: [50, 40], n: [50, 50], p: [50, 72], sl: [38, 54], sr: [62, 54], el: [30, 64], wl: [38, 72], er: [70, 64], wr: [62, 72], kl: [34, 80], fl: [40, 94], kr: [66, 80], fr: [60, 94] };
function arrow(c, x1, y1, x2, y2, col, w) { const a = Math.atan2(y2 - y1, x2 - x1); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.beginPath(); c.moveTo(x2 + Math.cos(a) * w, y2 + Math.sin(a) * w); c.lineTo(x2 + Math.cos(a + 2.4) * w * 2, y2 + Math.sin(a + 2.4) * w * 2); c.lineTo(x2 + Math.cos(a - 2.4) * w * 2, y2 + Math.sin(a - 2.4) * w * 2); c.closePath(); c.fill(); }

/* ---------- Fester Hintergrund ---------- */
function card(c, r, title) { c.fillStyle = 'rgba(0,0,0,.13)'; rr(c, r[0], r[1] + 8, r[2], r[3], 28); c.fill(); c.fillStyle = 'rgba(255,255,255,.93)'; rr(c, r[0], r[1], r[2], r[3], 28); c.fill(); text(c, title, r[0] + 24, r[1] + 34, 30, '#14324a'); }
K.redraw = function () {
  view(); shapesCache = {}; labels = {};
  bg = document.createElement('canvas'); bg.width = S.W; bg.height = S.H;
  const c = bg.getContext('2d');
  const gr = c.createRadialGradient(S.W * 0.2, S.H * 0.15, 0, S.W * 0.2, S.H * 0.15, Math.max(S.W, S.H) * 1.1);
  gr.addColorStop(0, '#8fd3ff'); gr.addColorStop(0.35, '#5aa8f0'); gr.addColorStop(0.7, '#4b6fd8'); gr.addColorStop(1, '#3b4fae');
  c.fillStyle = gr; c.fillRect(0, 0, S.W, S.H);
  stage(c);
  let sd = 5; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, cols = Object.keys(COL).map(t => COL[t]);
  for (let i = 0; i < 26; i++) { const x = rnd() * 1920, y = rnd() * 1080, s = 30 + rnd() * 60; c.save(); c.translate(x, y); c.rotate(rnd() * 1.2 - 0.6); c.globalAlpha = 0.18; c.fillStyle = cols[i % 7]; rr(c, -s / 2, -s / 2, s, s, s * 0.22); c.fill(); c.restore(); }
  c.fillStyle = '#6cc06a'; c.beginPath(); c.moveTo(-400, 1180); c.lineTo(-400, 1080); c.bezierCurveTo(500, 930, 1300, 1010, 2320, 900); c.lineTo(2320, 1180); c.fill();
  c.fillStyle = '#57ad57'; c.beginPath(); c.moveTo(-400, 1180); c.lineTo(-400, 1080); c.bezierCurveTo(600, 990, 1200, 1060, 2320, 990); c.lineTo(2320, 1180); c.fill();
  // Spielfeld
  const b = BOARD;
  c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, b[0] - 14, b[1] + 4, b[2] + 28, b[3] + 28, 42); c.fill();
  c.fillStyle = '#ffcf3f'; rr(c, b[0] - 14, b[1] - 14, b[2] + 28, b[3] + 28, 42); c.fill();
  c.fillStyle = '#fff'; rr(c, b[0] - 8, b[1] - 8, b[2] + 16, b[3] + 16, 36); c.fill();
  const bgr = c.createLinearGradient(0, b[1], 0, b[1] + b[3]); bgr.addColorStop(0, '#1d3b63'); bgr.addColorStop(1, '#14324a');
  c.fillStyle = bgr; rr(c, b[0], b[1], b[2], b[3], 30); c.fill();
  for (let y = 0; y < K.ROWS; y++) for (let x = 0; x < K.COLS; x++) { c.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.025)'; c.fillRect(BX + x * CELL, BY + y * CELL, CELL, CELL); }
  // Karten
  card(c, TOWER, 'Dein Turm');
  c.fillStyle = '#6cc06a'; rr(c, 264, 600, 252, 18, 9); c.fill();
  const fx = 400, fy = 248; c.strokeStyle = '#7a5634'; c.lineWidth = 5; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - 42); c.stroke();
  c.fillStyle = '#ff5a6b'; c.beginPath(); c.moveTo(fx + 2, fy - 42); c.lineTo(fx + 40, fy - 32); c.lineTo(fx + 2, fy - 20); c.fill(); star(c, fx + 56, fy - 36, 10, '#ffcf3f');
  for (let i = 0; i < K.GOAL; i++) for (let q = 0; q < 4; q++) { const x = 328 + q * 34 + (i % 2 ? 8.5 : 0) - 4.08, y = 604 - (i + 1) * 34; c.strokeStyle = 'rgba(20,50,74,.25)'; c.lineWidth = 2; c.setLineDash([5, 4]); rr(c, x + 3, y + 3, 28, 28, 7); c.stroke(); } c.setLineDash([]);
  text(c, '10', 302, 282, 20, '#14324a', 'right'); text(c, '5', 302, 452, 20, '#14324a', 'right');
  card(c, CAM, S.keysMode ? 'Fernbedienung' : 'Das sieht das Handy');
  card(c, NEXT, 'Als Nächstes');
  card(c, HELP, 'So steuerst du');
  if (S.keysMode) {
    [['←  →', 'schieben'], ['↑', 'drehen'], ['↓', 'schneller'], ['OK', 'ganz nach unten']].forEach((r, i) => { text(c, r[0], HELP[0] + 40, HELP[1] + 100 + i * 70, 36, '#14324a'); text(c, r[1], HELP[0] + 170, HELP[1] + 100 + i * 70, 28, '#14324a', 'left', 600); });
    [['←  →', 'schieben'], ['↑', 'drehen'], ['↓', 'schneller'], ['OK', 'ganz runter']].forEach((r, i) => { text(c, r[0], CAM[0] + 40, CAM[1] + 85 + i * 46, 28, '#14324a'); text(c, r[1], CAM[0] + 150, CAM[1] + 85 + i * 46, 24, '#14324a', 'left', 600); });
  } else {
    const items = [[ICON_LEAN, 'Zur Seite lehnen', 'Stein wandert mit'], [ICON_ARMS, 'Beide Arme hoch', 'Stein dreht sich'], [ICON_SQUAT, 'In die Hocke', 'Stein fällt schneller']];
    items.forEach((it, i) => {
      const x = HELP[0] + 24, y = HELP[1] + 64 + i * 104;
      c.fillStyle = '#e9f4ff'; rr(c, x, y, 96, 96, 18); c.fill();
      fig(c, x, y, 0.96, it[0], '#14324a');
      if (i === 0) arrow(c, x + 76, y + 30, x + 90, y + 30, '#2c9a55', 4);
      if (i === 1) { c.strokeStyle = '#2c9a55'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(x + 84, y + 50, 9, -2.6, 1.4); c.stroke(); arrow(c, x + 86, y + 59, x + 80, y + 60, '#2c9a55', 3); }
      if (i === 2) arrow(c, x + 84, y + 26, x + 84, y + 46, '#2c9a55', 4);
      text(c, it[1], x + 112, y + 34, 28, '#14324a'); text(c, it[2], x + 112, y + 64, 20, 'rgba(20,50,74,.75)', 'left', 600);
    });
  }
};

/* ---------- Jubel ---------- */
const sx = x => ox + x * k, sy = y => oy + y * k;
K.cheer = function (big, rows) {
  const cols = ['#ffd84a', '#ffffff', '#ff7ac0', '#6ddc8b', '#5ab0ff'];
  if (rows) rows.forEach(r => { for (let i = 0; i < 4; i++) S.burst(sx(BX + (i + 0.5) * CELL * 2), sy(BY + (r + 0.5) * CELL), cols, 8, 0.35); });
  else if (big) for (let i = 0; i < 5; i++) setTimeout(() => S.burst(sx(400 + Math.random() * 1100), sy(200 + Math.random() * 400), cols, 40, 0.7), i * 350);
  else S.burst(sx(BX + 240), sy(BY + 300), cols, 30, 0.5);
};

/* ---------- Jedes Bild ---------- */
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
function drawCam(c) {
  if (S.keysMode) return;
  const p = S.input.pts, b = K.body(p), x0 = CAM[0] + CAM[2] / 2, y0 = CAM[1] + 100, u = 50;
  const ok = !!st.label, col = ok ? '#2c9a55' : '#14324a';
  if (b) {
    const sw = Math.abs(p[11][0] - p[12][0]) || 0.1, X = q => x0 + (b.cx - q[0]) / sw * 0.72 * u, Y = q => y0 + (q[1] - b.cy) / b.t * u;
    c.strokeStyle = col; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath();
    BONES.forEach(bn => { const a = p[bn[0]], q = p[bn[1]]; if (a && q) { c.moveTo(X(a), Y(a)); c.lineTo(X(q), Y(q)); } }); c.stroke();
    if (p[0]) { c.fillStyle = col; c.beginPath(); c.arc(X(p[0]), Y(p[0]), 16, 0, 7); c.fill(); }
  } else label(c, 'none', 'Noch niemand im Bild', x0, y0 + 40, 24, 'rgba(20,50,74,.6)', 600);
  label(c, 'cam', ok ? '✓ ' + st.label : 'Bereit', x0, CAM[1] + CAM[3] - 30, 24, ok ? '#2c9a55' : 'rgba(20,50,74,.6)');
}
function drawTower(c) {
  const n = st.g.lines + (st.phase === 'clear' ? 0 : 0), TS = 34, TX = 328, TY = 604, pal = 'ZSOIJLTZSO';
  for (let i = 0; i < n; i++) {
    const y = TY - (i + 1) * TS, sh = (i % 2 ? TS * 0.25 : 0) - TS * 0.12;
    for (let q = 0; q < 4; q++) {
      const x = TX + q * TS + sh;
      if (i < n) block(c, x, y, TS, COL[pal[(i * 3 + q) % 10]], i === n - 1 && q === 1);
    }
  }
  if (n && st.newT < 1.6) { const y = TY - n * TS + 14, a = 1 - st.newT / 1.6; c.globalAlpha = a; [[TX - 22, y, 11], [TX + 4 * TS + 14, y - 8, 13], [TX + 4 * TS + 26, y + 26, 8]].forEach(s => star(c, s[0], s[1], s[2], '#ffcf3f')); c.globalAlpha = 1; }
  const left = K.GOAL - n;
  label(c, 'tower', left > 0 ? n + ' von ' + K.GOAL + ' Reihen · noch ' + left + ' bis zur Fahne!' : 'Die Fahne weht! Turm fertig!', TOWER[0] + TOWER[2] / 2, TOWER[1] + TOWER[3] - 30, 20, '#14324a');
}
function drawNext(c) {
  const t = st.g.next; if (!t || st.phase === 'wait') return;
  const m = K.SHAPES[t], s = 50, cl = [];
  for (let y = 0; y < m.length; y++) for (let x = 0; x < m.length; x++) if (m[y][x]) cl.push([x, y]);
  const minX = Math.min.apply(null, cl.map(q => q[0])), maxX = Math.max.apply(null, cl.map(q => q[0])), minY = Math.min.apply(null, cl.map(q => q[1])), maxY = Math.max.apply(null, cl.map(q => q[1]));
  const x0 = NEXT[0] + NEXT[2] / 2 - (maxX - minX + 1) * s / 2, y0 = NEXT[1] + 132 - (maxY - minY + 1) * s / 2;
  cl.forEach(q => block(c, x0 + (q[0] - minX) * s, y0 + (q[1] - minY) * s, s, COL[t]));
}
function drawBoard(c, now) {
  const g = st.g;
  for (let y = 0; y < K.ROWS; y++) for (let x = 0; x < K.COLS; x++) { const v = g.grid[y][x]; if (v) block(c, BX + x * CELL, BY + y * CELL, CELL, st.phase === 'tidy' && y < 7 ? '#ffffff' : COL[v]); }
  if (st.phase === 'clear') st.rows.forEach(r => { c.globalAlpha = 0.55 + 0.45 * Math.sin(now / 60); c.fillStyle = '#fff6c8'; rr(c, BX - 6, BY + r * CELL - 4, K.COLS * CELL + 12, CELL + 8, 14); c.fill(); c.globalAlpha = 1; });
  const p = g.piece; if (!p) return;
  const gy = K.ghostY(g), cl = K.cells(p);
  if (gy > p.y) { c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 3; c.setLineDash([8, 6]); cl.forEach(q => { const y = q[1] + gy - p.y; if (y >= 0) { rr(c, BX + q[0] * CELL + 5, BY + y * CELL + 5, CELL - 10, CELL - 10, 10); c.stroke(); } }); c.setLineDash([]); }
  c.save(); c.beginPath(); c.rect(BOARD[0], BOARD[1], BOARD[2], BOARD[3]); c.clip();
  cl.forEach((q, i) => { if (q[1] >= 0) block(c, BX + q[0] * CELL, BY + q[1] * CELL, CELL, COL[p.t], i === 1); });
  c.restore();
  if (st.rot > 0) { // Dreh-Pfeil
    const mx = BX + (cl.reduce((a, q) => a + q[0], 0) / cl.length + 0.5) * CELL, my = BY + (cl.reduce((a, q) => a + q[1], 0) / cl.length + 0.5) * CELL, R = CELL * 1.9, d = st.rotDir;
    c.globalAlpha = Math.min(1, st.rot / 0.2); c.strokeStyle = '#ffcf3f'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath();
    const a0 = d > 0 ? -2.35 : -0.8, a1 = d > 0 ? -0.8 : -2.35; c.arc(mx, my, R, Math.min(a0, a1), Math.max(a0, a1)); c.stroke();
    const ex = mx + Math.cos(a1) * R, ey = my + Math.sin(a1) * R, ta = a1 + d * Math.PI / 2;
    c.fillStyle = '#ffcf3f'; c.beginPath(); c.moveTo(ex + Math.cos(ta) * 18, ey + Math.sin(ta) * 18); c.lineTo(ex + Math.cos(ta + 2.3) * 16, ey + Math.sin(ta + 2.3) * 16); c.lineTo(ex + Math.cos(ta - 2.3) * 16, ey + Math.sin(ta - 2.3) * 16); c.fill(); c.globalAlpha = 1;
  }
}
function drawLearn(c) {
  if (st.phase !== 'learn' && !(st.phase === 'intro' && S.started)) return;
  const x = BX + 20, y = BY + 470, w = K.COLS * CELL - 40;
  c.fillStyle = 'rgba(255,255,255,.94)'; rr(c, x, y, w, 210, 26); c.fill();
  label(c, 'pr', 'Probierrunde', x + w / 2, y + 36, 24, 'rgba(20,50,74,.65)', 600);
  const s = st.phase === 'learn' ? K.LEARN[st.step] : null;
  label(c, 'show', s ? s.show : 'Gleich geht\'s los …', x + w / 2, y + 92, 40, '#14324a');
  K.LEARN.forEach((l, i) => { const cx = x + w / 2 + (i - 1) * 64, cy = y + 160, done = st.phase === 'learn' && (i < st.step || (i === st.step && st.stepOk !== undefined)); c.fillStyle = done ? '#5fe08a' : i === st.step && st.phase === 'learn' ? '#ffcf3f' : '#dbe7f3'; c.beginPath(); c.arc(cx, cy, 20, 0, 7); c.fill(); if (done) text(c, '✓', cx, cy + 2, 26, '#fff', 'center'); });
}
let prevW = 0, prevH = 0;
K.drawMs = [];
K.draw = function (dt, now) {
  const t0 = performance.now();
  if (!bg || S.W !== prevW || S.H !== prevH) { prevW = S.W; prevH = S.H; K.redraw(); }
  const c = S.ctx;
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0);
  stage(c);
  drawTower(c); drawNext(c); drawCam(c); drawBoard(c, now); drawLearn(c);
  c.setTransform(1, 0, 0, 1, 0, 0); S.drawParts(dt);
  if (K.drawMs.length < 3000) K.drawMs.push(performance.now() - t0); // Messung fuer Tests
};
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { bg = null; labels = {}; });
S.loop(K.step, K.draw);
})();
