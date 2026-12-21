'use strict';
/* Sternenfaenger 3: Aufgaben, Sternschnuppen, Wertung */
/* ================= Spiel ================= */
const PLANETS = [
  { name: 'Planet Lila', sign: '+', col: '#9b6bff', col2: '#5b2fd0', ring: true, desc: 'Plus', neb: ['#6a3cff', '#ff4fa3'], text: 'Willkommen auf dem Planeten Lila! Hier rechnen wir Plus.' },
  { name: 'Feuerplanet', sign: '\u2212', col: '#ff8a5c', col2: '#c4421d', ring: false, desc: 'Minus', neb: ['#ff6a3c', '#b03cff'], text: 'Willkommen auf dem Feuerplaneten! Hier rechnen wir Minus.' },
  { name: 'Planet L\u00fccke', sign: '?', col: '#3fc6a8', col2: '#127a66', ring: true, desc: 'Welche Zahl fehlt?', neb: ['#1fb6a0', '#3b6bff'], text: 'Willkommen auf dem Planeten L\u00fccke! Welche Zahl fehlt?' },
  { name: 'Regenbogenplanet', sign: 'Mix', col: '#ff9be0', col2: '#5ab0ff', ring: true, desc: 'Alles gemischt', neb: ['#ff4fa3', '#3cffc8'], text: 'Willkommen auf dem Regenbogenplaneten! Hier kommt alles gemischt.' }
];
let maxNum = 10; // Zahlenraum, auf der Startkarte gewaehlt (10 oder 20)
const FUEL_GOAL = 6, LANE = 0.27;
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const whole = (key, parts) => CLIPS[key] ? [key] : parts; // bis 10 ganze Saetze, darueber zusammengesetzt
let nextTask = null;
const lastTasks = []; // die letzten Aufgaben nicht gleich wiederholen
function freshTask(level) { let t; for (let i = 0; i < 20; i++) { t = makeTask(level); if (lastTasks.indexOf(t.text) < 0) break; } lastTasks.push(t.text); if (lastTasks.length > 6) lastTasks.shift(); return t; }
function takeTask(level) { const t = nextTask && nextTask.level === level ? nextTask : freshTask(level); nextTask = freshTask(level); return t; }
function makeTask(level) {
  const kind = ['add', 'sub', 'gap'][level === 3 ? rint(0, 2) : level], max = maxNum;
  let a, b, c, text, answer, voice;
  if (kind === 'sub') { a = rint(2, max); b = rint(1, a - 1); c = a - b; }
  else { c = rint(max > 10 ? 5 : 2, max); a = rint(1, c - 1); b = c - a; }
  if (kind === 'add') { text = a + ' + ' + b + ' = ?'; answer = c; voice = whole('z-add-' + a + '-' + b, ['z-hadd-' + a, 'z-n-' + b]); }
  else if (kind === 'gap') { text = a + ' + ? = ' + c; answer = b; voice = whole('z-gap-' + a + '-' + c, ['z-hgap-' + a, 'z-n-' + c]); }
  else { text = a + ' \u2212 ' + b + ' = ?'; answer = c; voice = whole('z-sub-' + a + '-' + b, ['z-hsub-' + a, 'z-n-' + b]); }
  let wrong;
  do { wrong = answer + (Math.random() < 0.5 ? -1 : 1) * rint(1, 3); } while (wrong < 0 || wrong > max || wrong === answer);
  voice.concat('z-ja-' + answer, 'z-war-' + answer).forEach(clipOf); // vorladen
  return { text, answer, wrong, voice, level };
}
// Hintergrund: Sterne in 3 Ebenen, Nebel (einmal vorgezeichnet), Sternschnuppen
const sky = []; for (let i = 0; i < 180; i++) sky.push({ x: Math.random(), y: Math.random(), z: [0.3, 0.6, 1][i % 3], p: Math.random() * 6 });
let nebCv = null, nebLevel = -1;
function nebula() {
  if (nebCv && nebLevel === g.level && nebCv.width === Math.ceil(W / 3)) return nebCv;
  nebLevel = g.level; nebCv = document.createElement('canvas'); nebCv.width = Math.ceil(W / 3); nebCv.height = Math.ceil(H / 3);
  const c = nebCv.getContext('2d'), w = nebCv.width, h = nebCv.height, cols = PLANETS[g.level].neb;
  const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#070a26'); bg.addColorStop(1, '#22114d'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) {
    const x = Math.random() * w, y = Math.random() * h * 0.8, r = h * (0.25 + Math.random() * 0.4), gr = c.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, cols[i % 2] + '55'); gr.addColorStop(1, cols[i % 2] + '00'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
  }
  return nebCv;
}
const parts = [], rings = [], floats = [], trail = [];
let comet = null;
function burst(x, y, cols, n, spd) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = H * (0.1 + Math.random() * (spd || 0.6)); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, col: cols[i % cols.length], r: 0.6 + Math.random() }); } }

const g = { started: false, ended: false, level: 0, fuel: 0, total: 0, streak: 0, round: null, pause: 1.5, rocketX: 0.5, rocketV: 0, launch: 0, t: 0, shake: 0, flash: 0, flashCol: '#fff', sinceMeteor: 0, meteors: [], hits: 0, dodged: 0 };
function newRound() {
  // ab und zu statt einer Aufgabe ein Meteoritenschauer
  if (g.sinceMeteor >= rint(2, 3) && g.total >= 2) { g.sinceMeteor = 0; meteorShower(); return; }
  g.sinceMeteor++;
  const task = takeTask(g.level), correctLeft = Math.random() < 0.5;
  const fall = Math.max(4.4, 7.5 - g.level * 0.6 - Math.min(1.2, g.total * 0.04));
  g.round = { task, correctLeft, y: -0.12, fall, done: false, result: 0, resT: 0, repeated: false, spin: Math.random() * 6 };
  say(task.text.replace('\u2212', 'minus'), task.voice, true);
}
function meteorShower() {
  const n = g.level >= 2 ? 2 : 1, lanes = [-1, 0, 1];
  // erster Meteorit kommt genau dort, wo die Rakete gerade ist
  const cur = Math.abs(g.rocketX - 0.5) < 0.1 ? 0 : g.rocketX < 0.5 ? -1 : 1;
  const pick = [cur];
  if (n > 1) pick.push(lanes.filter(l => l !== cur)[rint(0, 1)]);
  pick.forEach((lane, i) => g.meteors.push({ lane, y: -0.25 - i * 0.55, warn: 1.1 + i * 0.9, rot: Math.random() * 6, done: false, size: 0.085 + Math.random() * 0.03 }));
  say('Achtung, Meteoriten! Weich aus!', ['z-meteor'], true);
  g.round = null; g.pause = 0;
}
function begin() {
  g.started = true; $('start').style.display = 'none';
  soundOn = true; audioInit();
  say('Hallo! Lehn dich nach links oder rechts. Fang die richtige Sternschnuppe!', ['z-hallo', 'z-level0']);
  nextTask = freshTask(0);
  g.pause = 3;
  showPlanet();
}
function showPlanet() { const p = PLANETS[g.level]; $('planet').textContent = p.name + ' \u00b7 ' + p.desc + ' \u00b7 bis ' + maxNum; }
function finish() {
  g.ended = true; sfxLaunch();
  say('Super gemacht! Du hast alle vier Planeten geschafft!', ['z-ende'], true);
  $('fText').innerHTML = 'Gefangene Sternschnuppen: <b>' + g.total + '</b><br>Zahlen bis ' + maxNum;
  $('finish').style.display = 'flex'; setTimeout(() => $('bAgain').focus(), 200);
}
$('bGo').onclick = () => { maxNum = 10; begin(); };
$('bGo20').onclick = () => { maxNum = 20; begin(); };
$('bAgain').onclick = () => location.reload();
$('bFinBack').onclick = () => $('bBack').click();
$('bKeys').onclick = () => { keysMode = true; connected = true; $('conn').textContent = 'Fernbedienung: \u2190 \u2192 \u2193'; $('bKeys').textContent = 'Fernbedienung ist an \u2713'; $('bGo').focus(); };
$('bBack').onclick = () => { if (HUB) parent.postMessage({ k: 'exit' }, '*'); else location.href = '/'; };
setTimeout(() => $('bGo').focus(), 300);

function laneOf(lean) { return lean > 0 ? -1 : lean < 0 ? 1 : 0; } // -1 = links auf dem Bildschirm
function sfxBoom() { if (!AC) return; const t = AC.currentTime; blip(70, t, 0.45, 'sawtooth', 0.22); blip(50, t + 0.05, 0.5, 'square', 0.15); }
function sfxWhoosh() { if (!AC) return; const t = AC.currentTime; const o = AC.createOscillator(), gg = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(200, t + 0.4); gg.gain.setValueAtTime(0.0001, t); gg.gain.linearRampToValueAtTime(0.15, t + 0.05); gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.45); o.connect(gg); gg.connect(sfxGain); o.start(t); o.stop(t + 0.5); }
function step(dt, now) {
  if (keysMode) readKeys();
  const ready = input.state === 'ready';
  if (g.started && !g.ended && !ready) { $('banner').style.display = 'block'; $('banner').textContent = input.state === 'calib' ? 'Steh still \u2026 ' + Math.round(input.progress * 100) + ' %' : input.state === 'lost' ? 'Ich sehe dich nicht \u2013 geh zur\u00fcck ins Bild' : 'Stell dich ganz ins Bild der Handy-Kamera'; }
  else $('banner').style.display = 'none';
  g.t += dt;
  const lane = ready ? laneOf(input.lean) : 0;
  const target = 0.5 + lane * LANE, px = g.rocketX;
  g.rocketX += (target - g.rocketX) * Math.min(1, dt * 7);
  g.rocketV = (g.rocketX - px) / Math.max(dt, 0.001);
  if (bubbleT && now > bubbleT) { $('bubble').style.display = 'none'; bubbleT = 0; }
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += H * 0.5 * dt; p.vx *= 0.98; p.life -= dt * 1.1; }
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
  for (const r of rings) r.t += dt; while (rings.length && rings[0].t > 0.7) rings.shift();
  for (const f of floats) { f.t += dt; f.y -= H * 0.12 * dt; } while (floats.length && floats[0].t > 1.3) floats.shift();
  // Abgasspur
  if (g.started) { trail.push({ x: g.rocketX * W + (Math.random() - 0.5) * H * 0.03, y: rocketY() + H * 0.13, life: 1, r: H * (0.012 + Math.random() * 0.012) }); }
  for (const t of trail) { t.y += H * 0.5 * dt; t.life -= dt * 2.2; } while (trail.length && trail[0].life <= 0) trail.shift();
  if (!comet && Math.random() < dt * 0.15) comet = { x: Math.random() * 0.6 + 0.4, y: -0.05, t: 0 };
  if (comet) { comet.t += dt; if (comet.t > 1.6) comet = null; }
  g.shake = Math.max(0, g.shake - dt); g.flash = Math.max(0, g.flash - dt * 2.5);
  if (!g.started || g.ended) return;
  if (g.launch > 0) {
    g.launch -= dt;
    if (g.launch <= 0) {
      g.launch = 0;
      if (g.level >= PLANETS.length - 1) { finish(); return; }
      g.level++; g.fuel = 0; g.pause = 1.2; showPlanet();
      say(PLANETS[g.level].text, ['z-level' + g.level]);
    }
    return;
  }
  if (!ready) return;
  // Meteoriten
  if (g.meteors.length) {
    for (const m of g.meteors) {
      m.rot += dt * 2;
      if (m.warn > 0) { m.warn -= dt; continue; }
      m.y += dt / 2.6;
      if (!m.done && m.y >= 0.74) {
        m.done = true;
        const rl = Math.abs(g.rocketX - 0.5) < 0.1 ? 0 : g.rocketX < 0.5 ? -1 : 1;
        if (rl === m.lane) {
          g.hits++; g.fuel = Math.max(0, g.fuel - 1); g.streak = 0; g.shake = 0.6; g.flash = 0.8; g.flashCol = '#ff5a3c'; sfxBoom();
          burst((0.5 + m.lane * LANE) * W, 0.74 * H, ['#ff8a3c', '#ffd84a', '#8a6a5a'], 50, 0.7);
          floats.push({ x: g.rocketX * W, y: H * 0.6, t: 0, text: 'Autsch! \u22121', col: '#ff8a5c' });
          say('Autsch! Weich beim n\u00e4chsten Mal aus.', ['z-autsch']);
        } else {
          g.dodged++; sfxWhoosh();
          floats.push({ x: g.rocketX * W, y: H * 0.62, t: 0, text: 'Ausgewichen!', col: '#7fe08a' });
          if (g.meteors.every(x => x.done)) say('Super ausgewichen!', ['z-ausgewichen']);
        }
      }
    }
    g.meteors = g.meteors.filter(m => m.y < 1.25);
    if (!g.meteors.length) g.pause = 0.8;
    return;
  }
  if (!g.round || g.round.done) {
    if (g.round && g.round.resT > 0) { g.round.resT -= dt; if (g.round.resT > 0) return; }
    g.pause -= dt; if (g.pause > 0 || voiceBusy()) return;
    newRound(); return;
  }
  const r = g.round;
  r.y += dt / r.fall * 0.9;
  if (!r.repeated && r.y > 0.42 && lane === 0) { r.repeated = true; playSeq(r.task.voice, true); }
  if (r.y >= 0.74) {
    r.done = true; r.resT = 1.4; g.pause = 0.5;
    const correctLane = r.correctLeft ? -1 : 1;
    const sx = (0.5 + correctLane * LANE) * W, sy = 0.74 * H;
    if (lane === correctLane) {
      r.result = 1; g.fuel++; g.total++; g.streak++; sfxCatch();
      burst(sx, sy, ['#ffd84a', '#fff3a0', '#ff9be0', '#9fe8ff'], 60, 0.8); rings.push({ x: sx, y: sy, t: 0, col: '#ffd84a' });
      g.flash = 0.35; g.flashCol = '#fff6c0';
      floats.push({ x: sx, y: sy - H * 0.08, t: 0, text: g.streak >= 3 ? g.streak + 'er-Serie!' : '+1', col: '#ffd84a' });
      say('Richtig, ' + r.task.answer + '!', ['z-ja-' + r.task.answer]);
      if (g.fuel >= FUEL_GOAL) {
        g.launch = 3.4; g.round = null; sfxLaunch(); // alte Aufgabe sofort weg
        if (g.level < PLANETS.length - 1) say('Ziel erreicht! Die Rakete fliegt zum n\u00e4chsten Planeten!', ['z-ja-' + r.task.answer, 'z-ziel'], true);
      }
    } else {
      r.result = lane === 0 ? -2 : -1; g.streak = 0; sfxMiss(); g.shake = 0.35;
      say((lane === 0 ? 'Lehn dich zu einer Sternschnuppe! ' : 'Fast! ') + 'Richtig war ' + r.task.answer + '.', [lane === 0 ? 'z-lehnen' : 'z-fast', 'z-war-' + r.task.answer]);
    }
  }
}
