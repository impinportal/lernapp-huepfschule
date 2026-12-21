/* Hüpfschule – gemeinsame Bausteine für die Spiele im Spielemenü
   (Oberfläche, Eingabe vom Kamera-Handy über das Menü, Hände als Zeiger, Lolas Stimme, Klänge) */
(function () {
'use strict';
const S = window.Spiel = {};
const $ = S.$ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
S.HUB = params.has('hub') && window.parent !== window;

/* ---------- Oberfläche ---------- */
const css = `
:root{--ink:#14324a;--sun:#ffcf3f}
*{box-sizing:border-box}
html,body{margin:0;height:100%;overflow:hidden;background:#0b1030;color:#fff;font:18px/1.4 "Baloo 2",system-ui,sans-serif}
canvas#c{position:fixed;top:0;left:0;width:100%;height:100%;display:block}
button{font:inherit;font-weight:800;border:0;border-radius:14px;padding:10px 20px;min-height:46px;cursor:pointer;background:var(--ink);color:#fff}
button.alt{background:#fff;color:var(--ink)}
button:focus{outline:4px solid var(--sun);outline-offset:2px}
.pill{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:6px 16px;font-weight:800;font-size:20px;color:#fff}
#hud{position:fixed;top:14px;left:16px;right:16px;display:flex;align-items:flex-start;pointer-events:none}
#hud>*{margin-right:10px}
#hud .grow{flex:1}
#hud button{pointer-events:auto;min-height:38px;padding:6px 14px;font-size:16px;background:rgba(255,255,255,.9);color:var(--ink)}
#bubble{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);max-width:60%;background:#fff;color:var(--ink);border-radius:22px;padding:12px 24px;font-size:26px;font-weight:700;box-shadow:0 6px 0 rgba(0,0,0,.25);display:none;text-align:center}
#bubble b{color:#7a4fd6}
#banner{position:fixed;left:50%;top:42%;transform:translate(-50%,-50%);background:#fff;color:var(--ink);border-radius:22px;padding:16px 30px;font-size:32px;font-weight:800;display:none;text-align:center}
.ov{position:fixed;top:0;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;background:rgba(8,12,36,.72)}
.ov .card{background:rgba(255,255,255,.96);color:var(--ink);border-radius:30px;padding:28px 40px;text-align:center;max-width:90vw;box-shadow:0 20px 60px rgba(0,0,0,.4)}
.ov h1{margin:0;font-size:46px;line-height:1.1}
.ov p{font-size:22px;margin:10px 0 0}
.ov .row{margin-top:18px}
.ov .row button{margin:0 6px}
.ov .hint{font-size:17px;opacity:.75;margin-top:14px}
#err{display:none;position:fixed;left:0;right:0;bottom:0;z-index:99;background:#ef5b4c;color:#fff;padding:10px 16px;font:16px sans-serif}`;
S.ui = function (o) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const d = document.createElement('div');
  d.innerHTML = '<canvas id="c"></canvas>' +
    '<div id="hud"><button id="bBack">&#8592; Spiele</button><span class="pill" id="title"></span><span class="pill" id="score">0</span><span class="grow"></span><span class="pill" id="conn">Nicht verbunden</span></div>' +
    '<div id="banner"></div><div id="bubble"></div>' +
    '<div id="start" class="ov"><div class="card"><h1 id="sTitle"></h1><p id="sDesc"></p><div class="row"><button id="bGo">Los geht\'s</button><button id="bKeys" class="alt">Mit Maus / Tasten testen</button></div><div class="hint" id="sHint"></div></div></div>' +
    '<div id="finish" class="ov" style="display:none"><div class="card"><h1 id="fTitle">Geschafft!</h1><p id="fText"></p><div class="row"><button id="bAgain">Nochmal spielen</button><button id="bFinBack" class="alt">Zur&uuml;ck zu den Spielen</button></div><div class="hint">Mit dem Handy: zur Seite lehnen = ausw&auml;hlen, beide Arme hoch halten = best&auml;tigen</div></div></div>' +
    '<div id="err"></div>';
  while (d.firstChild) document.body.appendChild(d.firstChild);
  $('title').textContent = o.title; $('sTitle').textContent = o.title; $('sDesc').innerHTML = o.desc;
  $('sHint').innerHTML = S.HUB ? 'Mit dem Handy: beide Arme hoch halten = Start' : 'F&uuml;r die Handy-Kamera das Spiel &uuml;ber das Spielemen&uuml; auf huepfschule.vercel.app starten.';
  $('bBack').onclick = () => { if (S.HUB) parent.postMessage({ k: 'exit' }, '*'); else location.href = '/'; };
  $('bFinBack').onclick = () => $('bBack').click();
  $('bAgain').onclick = () => location.reload();
  $('bGo').onclick = () => S.begin();
  $('bKeys').onclick = () => { S.keysMode = true; $('conn').textContent = o.keysHint || 'Maus / Tasten'; S.begin(); };
  S.cv = $('c'); S.ctx = S.cv.getContext('2d');
  const resize = () => { S.W = S.cv.width = innerWidth; S.H = S.cv.height = innerHeight; };
  resize(); addEventListener('resize', resize);
  S.onStart = o.onStart || function () {};
  setTimeout(() => $('bGo').focus(), 300);
};
S.started = false;
S.begin = function () {
  if (S.started) return;
  S.started = true; $('start').style.display = 'none';
  soundOn = true; audioInit();
  S.onStart();
};
S.score = t => { $('score').textContent = t; };
S.finish = function (title, html) {
  S.ended = true;
  $('fTitle').textContent = title; $('fText').innerHTML = html;
  $('finish').style.display = 'flex'; setTimeout(() => $('bAgain').focus(), 200);
};

/* ---------- Eingabe: Nachrichten vom Kamera-Handy (über das Spielemenü) ---------- */
const input = S.input = { state: 'none', lean: 0, jump: false, duck: false, arms: false, progress: 0, pts: {} };
S.keysMode = false;
// Hände auf dem Bildschirm (0..1), gespiegelt wie ein Spiegel: [0] = linke Hand des Kindes, erscheint links
S.hands = [{ x: 0.3, y: 0.6, ok: false }, { x: 0.7, y: 0.6, ok: false }];
let lastMsg = 0, connected = false;
function body(p) {
  const ls = p[11], rs = p[12]; if (!ls || !rs) return null;
  const cx = (ls[0] + rs[0]) / 2, cy = (ls[1] + rs[1]) / 2;
  let t = p[23] && p[24] ? (p[23][1] + p[24][1]) / 2 - cy : Math.abs(ls[0] - rs[0]) * 1.5;
  if (!(t > 0.04)) t = Math.max(0.04, Math.abs(ls[0] - rs[0]) * 1.5);
  return { cx, cy, t };
}
S.body = body;
function handle(m) {
  if (!m) return;
  if (m.k === 'hub') { if (!m.connected) { connected = false; $('conn').textContent = 'Handy getrennt'; input.state = 'none'; } return; }
  if (m.k !== 'p') return;
  lastMsg = performance.now();
  if (!connected) { connected = true; $('conn').textContent = 'Handy verbunden'; }
  if (S.keysMode) return;
  input.jump = !!m.j; input.duck = !!m.d; input.lean = m.l || 0; input.arms = !!m.a; input.state = m.s; input.progress = m.pr || 0; input.pts = m.p || {};
  const b = body(input.pts);
  [15, 16].forEach((i, k) => {
    const w = input.pts[i], h = S.hands[k];
    if (!b || !w) { h.ok = false; return; }
    // Reichweite rund um den Körper auf den ganzen Bildschirm verteilen
    const x = Math.max(0, Math.min(1, 0.5 + (b.cx - w[0]) / (2.4 * b.t)));
    const y = Math.max(0, Math.min(1, 0.45 + (w[1] - b.cy) / (2.3 * b.t)));
    if (!h.ok) { h.x = x; h.y = y; }
    h.x += (x - h.x) * 0.55; h.y += (y - h.y) * 0.55; h.ok = true;
  });
}
if (S.HUB) { addEventListener('message', e => handle(e.data)); parent.postMessage({ k: 'hello' }, '*'); }
setInterval(() => {
  if (S.keysMode) return;
  if (connected && performance.now() - lastMsg > 1500) { $('conn').textContent = 'Keine Daten vom Handy'; input.state = 'lost'; }
  else if (connected) $('conn').textContent = 'Handy verbunden';
}, 1000);
// Test ohne Kamera: Maus = rechte Hand, Pfeiltasten = linke Hand
const keys = {};
addEventListener('keydown', e => { keys[e.key] = true; });
addEventListener('keyup', e => { keys[e.key] = false; });
addEventListener('mousemove', e => { if (!S.keysMode) return; const h = S.hands[1]; h.x = e.clientX / innerWidth; h.y = e.clientY / innerHeight; h.ok = true; });
S.keys = keys;
S.readKeys = function (dt) {
  if (!S.keysMode) return;
  input.state = 'ready';
  const h = S.hands[0]; h.ok = true;
  if (keys.ArrowLeft) h.x -= dt * 0.7; if (keys.ArrowRight) h.x += dt * 0.7;
  if (keys.ArrowUp) h.y -= dt * 0.7; if (keys.ArrowDown) h.y += dt * 0.7;
  h.x = Math.max(0, Math.min(1, h.x)); h.y = Math.max(0, Math.min(1, h.y));
};
S.ready = () => input.state === 'ready';
S.cameraBanner = function () {
  const b = $('banner');
  if (S.started && !S.ended && !S.ready()) { b.style.display = 'block'; b.textContent = input.state === 'calib' ? 'Steh still \u2026 ' + Math.round(input.progress * 100) + ' %' : input.state === 'lost' ? 'Ich sehe dich nicht \u2013 geh zur\u00fcck ins Bild' : 'Stell dich ganz ins Bild der Handy-Kamera'; }
  else b.style.display = 'none';
};

/* ---------- Lola (ganze Saetze aus saetze.js, einzelne Woerter und Laute von Leseritt) ---------- */
const VOICE_BASE = 'https://leseritt.vercel.app/';
let CLIPS = {}, soundOn = false, bubbleT = 0;
const clipCache = {};
S.clips = function (prefix, map) { CLIPS = saetze(prefix); for (const k in map) CLIPS[k] = map[k]; Object.keys(CLIPS).forEach(clipOf); };
S.hasClip = k => !!CLIPS[k];
function clipOf(k) { if (!CLIPS[k]) return null; if (!clipCache[k]) { const a = new Audio(CLIPS[k].charAt(0) === '.' ? CLIPS[k] : VOICE_BASE + CLIPS[k]); a.preload = 'auto'; clipCache[k] = a; } return clipCache[k]; }
const speechQ = []; let speaking = false, curClip = null, curTok = 0, speakT = 0;
S.voiceBusy = () => speaking && performance.now() - speakT < 10000; // Lola erst ausreden lassen
function playSeq(keys, front) {
  const list = keys.filter(k => CLIPS[k] || k === '_');
  if (!list.some(k => k !== '_')) return;
  if (front) { speechQ.length = 0; speechQ.push(list); if (curClip) { try { curClip.onended = curClip.onerror = null; curClip.pause(); } catch (e) {} } curTok++; speakNext(); return; }
  if (speechQ.length >= 1) speechQ.shift();
  speechQ.push(list);
  if (!speaking) speakNext();
}
function speakNext() {
  const list = speechQ.shift();
  if (!list) { speaking = false; return; }
  if (!speaking) speakT = performance.now();
  speaking = true;
  let i = 0, guard = 0;
  const tok = ++curTok;
  const next = () => {
    clearTimeout(guard);
    if (tok !== curTok) return;
    if (i >= list.length) { setTimeout(() => { if (tok === curTok) speakNext(); }, 200); return; }
    const key = list[i++];
    if (key === '_') { guard = setTimeout(next, 380); return; }
    const a = clipOf(key); curClip = a;
    try { a.currentTime = 0; } catch (e) {}
    a.onended = next; a.onerror = next;
    guard = setTimeout(next, 8000);
    try { const p = a.play(); if (p && p.catch) p.catch(next); } catch (e) { next(); }
  };
  next();
}
S.playSeq = playSeq;
S.say = function (text, keys, front) {
  const b = $('bubble'); b.innerHTML = '<b>Lola:</b> ' + text.replace(/</g, '&lt;');
  b.style.display = 'block'; bubbleT = performance.now() + 4200;
  if (soundOn && keys && keys.length) playSeq(keys, front);
};

/* ---------- Klänge ---------- */
let AC = null, sfxGain = null;
function audioInit() {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C || AC) return;
  try { AC = new C(); } catch (e) { return; }
  const master = AC.createGain(); master.gain.value = 0.9; master.connect(AC.destination);
  sfxGain = AC.createGain(); sfxGain.gain.value = 0.45; sfxGain.connect(master);
}
const NOTE = S.NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
function blip(freq, t, dur, type, vol, dest) {
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || sfxGain); o.start(t); o.stop(t + dur + 0.05);
}
S.sfx = {
  good() { if (!AC) return; const t = AC.currentTime; [72, 76, 79, 84].forEach((n, i) => blip(NOTE(n), t + i * 0.07, 0.35, 'triangle', 0.5)); },
  bad() { if (!AC) return; const t = AC.currentTime; blip(NOTE(55), t, 0.25, 'square', 0.15); blip(NOTE(50), t + 0.18, 0.35, 'square', 0.15); },
  tick(n) { if (!AC) return; blip(NOTE(n || 84), AC.currentTime, 0.12, 'sine', 0.3); },
  whoosh() { if (!AC) return; const t = AC.currentTime; const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(200, t + 0.35); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.45); },
  fanfare() { if (!AC) return; const t = AC.currentTime; [67, 72, 76, 79, 84, 88].forEach((n, i) => blip(NOTE(n), t + i * 0.09, 0.5, 'triangle', 0.45)); }
};

/* ---------- Zeichen-Helfer ---------- */
S.parts = [];
S.burst = function (x, y, cols, n, spd) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = S.H * (0.1 + Math.random() * (spd || 0.6)); S.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, col: cols[i % cols.length], r: 0.6 + Math.random() }); }
};
S.star = function (x, y, R, r, rot) { const c = S.ctx; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (rot || 0) + i * Math.PI / 5, rr = i % 2 ? r : R; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); };
S.rrect = function (x, y, w, h, r) { const c = S.ctx; c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); };
S.glow = function (x, y, r, col, a) { const c = S.ctx, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
S.drawParts = function (dt) {
  const c = S.ctx;
  for (const p of S.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += S.H * 0.5 * dt; p.vx *= 0.98; p.life -= dt * 1.1; }
  for (let i = S.parts.length - 1; i >= 0; i--) if (S.parts[i].life <= 0) S.parts.splice(i, 1);
  for (const p of S.parts) { c.globalAlpha = Math.max(0, p.life); c.fillStyle = p.col; S.star(p.x, p.y, S.H * 0.012 * p.r, S.H * 0.005 * p.r, p.life * 4); c.fill(); }
  c.globalAlpha = 1;
};
S.text = function (t, x, y, size, col, align, outline) {
  const c = S.ctx; c.font = '800 ' + Math.round(size) + 'px "Baloo 2", Arial, sans-serif'; c.textAlign = align || 'center'; c.textBaseline = 'middle';
  if (outline) { c.lineWidth = size * 0.16; c.strokeStyle = outline; c.lineJoin = 'round'; c.strokeText(t, x, y); }
  c.fillStyle = col; c.fillText(t, x, y);
};

// Fortschritt oben im Bild: Strecke mit Punkten (marks: [{at: 0..1, s: 1 richtig, -1 falsch, 0 offen}]), Figur an pos (0..1), Zielflagge am Ende
S.progress = function (marks, pos, icon) {
  const c = S.ctx, H = S.H, w = Math.min(S.W * 0.6, H * 1.1), x0 = S.W / 2 - w / 2, y = Math.max(86, H * 0.115), h = H * 0.014;
  c.fillStyle = 'rgba(10,20,60,.6)'; S.rrect(x0 - H * 0.03, y - H * 0.028, w + H * 0.115, H * 0.056, H * 0.028); c.fill();
  c.fillStyle = 'rgba(255,255,255,.3)'; S.rrect(x0, y - h / 2, w, h, h / 2); c.fill();
  pos = Math.max(0, Math.min(1, pos));
  if (w * pos > h) { c.fillStyle = '#ffd84a'; S.rrect(x0, y - h / 2, w * pos, h, h / 2); c.fill(); }
  marks.forEach(m => { c.fillStyle = m.s > 0 ? '#5fe08a' : m.s < 0 ? '#ff7a5c' : '#ffffff'; c.strokeStyle = '#14324a'; c.lineWidth = H * 0.003; c.beginPath(); c.arc(x0 + w * m.at, y, H * (m.s ? 0.0115 : 0.0085), 0, 7); c.fill(); c.stroke(); });
  const fx = x0 + w + H * 0.012, q = H * 0.009; // Zielflagge
  c.fillStyle = '#fff'; c.fillRect(fx, y - H * 0.022, H * 0.004, H * 0.044);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { c.fillStyle = (i + k) % 2 ? '#14324a' : '#fff'; c.fillRect(fx + H * 0.004 + i * q, y - H * 0.022 + k * q, q, q); }
  icon(c, x0 + w * pos, y, H * 0.026);
};

/* ---------- Spielschleife ---------- */
S.loop = function (step, draw) {
  let prev = performance.now();
  const frame = now => {
    const dt = Math.max(0, Math.min(0.05, (now - prev) / 1000)); // das erste Bild kann vor prev liegen: nie negativ
    prev = now;
    S.readKeys(dt); S.cameraBanner();
    if (bubbleT && now > bubbleT) { $('bubble').style.display = 'none'; bubbleT = 0; }
    step(dt, now); draw(dt, now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};
window.onerror = function (m, src) { if (m === 'Script error.') return true; const e = $('err'); if (e) { e.style.display = 'block'; e.textContent = 'Fehler: ' + m; } };
})();
