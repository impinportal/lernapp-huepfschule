'use strict';
/* Sternenfaenger 4: Grafik und Bildschleife (startet das Spiel) */
/* ================= Zeichnen ================= */
function starPath(x, y, R, r, rot) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (rot || 0) + i * Math.PI / 5, rr = i % 2 ? r : R; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); }
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); }
function glow(x, y, r, col, a) { const gr = ctx.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = a; ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; }
function rocketY() { return H * 0.84 - (g.launch > 0 ? Math.pow(3.4 - g.launch, 2) * H * 0.22 : Math.sin(g.t * 2.5) * H * 0.01); }
function drawRocket(x, y, s, flame, tilt) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  glow(0, s * 0.75, s * 0.6, 'rgba(255,170,60,0.9)', 0.45 + 0.15 * Math.sin(g.t * 30));
  const fl = s * (0.55 + 0.25 * Math.sin(g.t * 37) + 0.1 * Math.sin(g.t * 23) + flame);
  ctx.fillStyle = '#ff6a2e'; ctx.beginPath(); ctx.moveTo(-s * 0.24, s * 0.62); ctx.quadraticCurveTo(0, s * 0.62 + fl * 1.7, s * 0.24, s * 0.62); ctx.fill();
  ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.moveTo(-s * 0.18, s * 0.62); ctx.quadraticCurveTo(0, s * 0.62 + fl * 1.3, s * 0.18, s * 0.62); ctx.fill();
  ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.moveTo(-s * 0.1, s * 0.62); ctx.quadraticCurveTo(0, s * 0.62 + fl * 0.8, s * 0.1, s * 0.62); ctx.fill();
  ctx.fillStyle = '#e8453c';
  ctx.beginPath(); ctx.moveTo(-s * 0.28, s * 0.2); ctx.lineTo(-s * 0.56, s * 0.68); ctx.lineTo(-s * 0.26, s * 0.58); ctx.fill();
  ctx.beginPath(); ctx.moveTo(s * 0.28, s * 0.2); ctx.lineTo(s * 0.56, s * 0.68); ctx.lineTo(s * 0.26, s * 0.58); ctx.fill();
  const body = ctx.createLinearGradient(-s * 0.35, 0, s * 0.35, 0); body.addColorStop(0, '#c9d0ea'); body.addColorStop(0.4, '#ffffff'); body.addColorStop(1, '#aeb6d6');
  ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(0, -s * 0.85); ctx.bezierCurveTo(s * 0.42, -s * 0.5, s * 0.34, s * 0.4, s * 0.26, s * 0.64); ctx.lineTo(-s * 0.26, s * 0.64); ctx.bezierCurveTo(-s * 0.34, s * 0.4, -s * 0.42, -s * 0.5, 0, -s * 0.85); ctx.fill();
  ctx.fillStyle = '#e8453c'; ctx.beginPath(); ctx.moveTo(0, -s * 0.85); ctx.bezierCurveTo(s * 0.2, -s * 0.7, s * 0.28, -s * 0.55, s * 0.3, -s * 0.48); ctx.lineTo(-s * 0.3, -s * 0.48); ctx.bezierCurveTo(-s * 0.28, -s * 0.55, -s * 0.2, -s * 0.7, 0, -s * 0.85); ctx.fill();
  ctx.fillStyle = '#e8453c'; ctx.fillRect(-s * 0.3, s * 0.36, s * 0.6, s * 0.07);
  ctx.fillStyle = '#2d6cb5'; ctx.beginPath(); ctx.arc(0, -s * 0.12, s * 0.2, 0, 7); ctx.fill();
  ctx.fillStyle = '#9fd8ff'; ctx.beginPath(); ctx.arc(0, -s * 0.12, s * 0.15, 0, 7); ctx.fill();
  ctx.fillStyle = '#f1c6a0'; ctx.beginPath(); ctx.arc(0, -s * 0.09, s * 0.09, 0, 7); ctx.fill();
  ctx.fillStyle = '#14324a'; const blink = Math.sin(g.t * 1.3) > 0.97 ? 0.3 : 1;
  ctx.save(); ctx.scale(1, blink); ctx.beginPath(); ctx.arc(-s * 0.035, -s * 0.1 / blink, s * 0.014, 0, 7); ctx.arc(s * 0.035, -s * 0.1 / blink, s * 0.014, 0, 7); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#14324a'; ctx.lineWidth = s * 0.012; ctx.beginPath(); ctx.arc(0, -s * 0.07, s * 0.035, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.fillStyle = '#ffffff99'; ctx.beginPath(); ctx.arc(-s * 0.06, -s * 0.18, s * 0.04, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.arc(0, -s * 0.95, s * 0.42, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.restore();
}
function drawMeteor(x, y, R, rot) {
  // Feuerschweif
  const tg = ctx.createLinearGradient(x, y - R * 4, x, y); tg.addColorStop(0, 'rgba(255,90,40,0)'); tg.addColorStop(1, 'rgba(255,140,40,0.85)');
  ctx.fillStyle = tg; ctx.beginPath(); ctx.moveTo(x - R * 0.9, y); ctx.lineTo(x, y - R * 4.2); ctx.lineTo(x + R * 0.9, y); ctx.fill();
  glow(x, y, R * 1.8, 'rgba(255,120,40,0.8)', 0.6);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = '#6b5148'; ctx.beginPath();
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, rr = R * (0.8 + 0.2 * Math.sin(i * 2.7)); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a3730'; ctx.beginPath(); ctx.arc(-R * 0.25, -R * 0.15, R * 0.2, 0, 7); ctx.arc(R * 0.3, R * 0.25, R * 0.14, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffb05a88'; ctx.beginPath(); ctx.arc(-R * 0.3, R * 0.3, R * 0.1, 0, 7); ctx.fill();
  ctx.restore();
}
function planetDisc(x, y, R, lv, i) {
  if (i === 3) { // Regenbogen: Streifen
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.clip();
    ['#ff6b6b', '#ffb02e', '#ffe36b', '#6ddc8b', '#5ab0ff', '#b07bff'].forEach((c, k) => { ctx.fillStyle = c; ctx.fillRect(x - R, y - R + k * R / 3, R * 2, R / 3 + 1); });
    const sh = ctx.createRadialGradient(x - R * 0.4, y - R * 0.4, R * 0.1, x, y, R); sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(1, 'rgba(20,10,70,.45)'); ctx.fillStyle = sh; ctx.fillRect(x - R, y - R, R * 2, R * 2);
    ctx.restore(); return;
  }
  const pg = ctx.createRadialGradient(x - R * 0.4, y - R * 0.4, R * 0.1, x, y, R); pg.addColorStop(0, lv.col); pg.addColorStop(1, lv.col2);
  ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill();
}
// Reiseplan rechts: alle vier Planeten auf einen Blick, unten Start, oben Ziel
function drawRoute() {
  const n = PLANETS.length, bx = W - H * 0.17, by = H * 0.1, bw = H * 0.15, bh = H * 0.68, x = bx + bw * 0.66, y0 = by + bh - H * 0.035, seg = (bh - H * 0.11) / n, w = H * 0.022;
  const font = s => { ctx.font = '800 ' + Math.round(s) + 'px "Baloo 2", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; };
  ctx.fillStyle = 'rgba(10,14,50,.55)'; rrect(bx, by, bw, bh, H * 0.03); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; ctx.stroke();
  font(H * 0.036); ctx.fillStyle = '#ffd84a'; ctx.fillText('\ud83c\udfc1 Ziel', bx + bw / 2, by + H * 0.036);
  for (let i = 0; i < n; i++) {
    const yb = y0 - i * seg, done = i < g.level || g.ended, fuel = done ? FUEL_GOAL : i === g.level ? g.fuel : 0;
    for (let k = 0; k < FUEL_GOAL; k++) { // ein Feld je gefangener Sternschnuppe
      const h = (seg - H * 0.012) / FUEL_GOAL;
      ctx.fillStyle = k < fuel ? '#ffd84a' : 'rgba(255,255,255,.2)'; ctx.fillRect(x - w / 2, yb - (k + 1) * h, w, h - 2);
    }
    const px = bx + bw * 0.27, py = yb - seg / 2 + H * 0.004, R = H * (i === g.level && !g.ended ? 0.033 : 0.026);
    ctx.globalAlpha = i <= g.level || g.ended ? 1 : 0.55;
    planetDisc(px, py, R, PLANETS[i], i);
    if (i === g.level && !g.ended) { ctx.strokeStyle = '#fff'; ctx.lineWidth = H * 0.005; ctx.beginPath(); ctx.arc(px, py, R + H * 0.005, 0, 7); ctx.stroke(); }
    font(done ? R * 1.3 : PLANETS[i].sign.length > 1 ? R * 0.95 : R * 1.6); ctx.lineWidth = H * 0.006; ctx.strokeStyle = 'rgba(10,14,50,.7)'; ctx.lineJoin = 'round';
    const s = done ? '\u2713' : PLANETS[i].sign; ctx.strokeText(s, px, py + R * 0.06); ctx.fillStyle = '#fff'; ctx.fillText(s, px, py + R * 0.06);
    ctx.globalAlpha = 1;
  }
  // kleine Rakete am aktuellen Stand
  const ry = y0 - (g.ended ? n : Math.min(n, g.level + g.fuel / FUEL_GOAL)) * seg, s = H * 0.017;
  ctx.save(); ctx.translate(x, ry);
  ctx.fillStyle = '#e8453c'; ctx.beginPath(); ctx.moveTo(-s * 1.1, s * 1.1); ctx.lineTo(0, -s * 0.2); ctx.lineTo(s * 1.1, s * 1.1); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -s * 1.5); ctx.quadraticCurveTo(s * 1.1, 0, s * 0.55, s); ctx.lineTo(-s * 0.55, s); ctx.quadraticCurveTo(-s * 1.1, 0, 0, -s * 1.5); ctx.fill();
  ctx.fillStyle = '#2d6cb5'; ctx.beginPath(); ctx.arc(0, -s * 0.15, s * 0.32, 0, 7); ctx.fill(); ctx.restore();
}
function draw() {
  const lv = PLANETS[g.level];
  ctx.save();
  if (g.shake > 0) ctx.translate((Math.random() - 0.5) * 18 * g.shake, (Math.random() - 0.5) * 8 * g.shake);
  ctx.drawImage(nebula(), -20, -10, W + 40, H + 20);
  const warp = g.launch > 0 ? 1 + (3.4 - g.launch) * 6 : 1;
  for (const s of sky) {
    const y = ((s.y * H + g.t * s.z * H * 0.03 * warp + (g.launch > 0 ? (3.4 - g.launch) * s.z * H * 2 : 0)) % H + H) % H, x = s.x * W - (g.rocketX - 0.5) * W * 0.04 * s.z;
    ctx.globalAlpha = (0.45 + 0.55 * Math.sin(g.t * 2 + s.p)) * s.z; ctx.fillStyle = '#fff';
    if (warp > 2) ctx.fillRect(x, y, 1.5 * s.z + 0.5, s.z * warp * 6); else ctx.fillRect(x, y, 2 * s.z + 0.5, 2 * s.z + 0.5);
  }
  ctx.globalAlpha = 1;
  if (comet) { const t = comet.t / 1.6, x = (comet.x - t * 0.5) * W, y = (comet.y + t * 0.45) * H; ctx.globalAlpha = Math.sin(t * Math.PI); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + W * 0.08, y - H * 0.07); ctx.stroke(); glow(x, y, 8, '#fff', 0.9); ctx.globalAlpha = 1; }
  // Planet und Mond
  const pr = H * 0.22, px = W * 0.88, py = H * 1.02 + (g.launch > 0 ? Math.pow(3.4 - g.launch, 2) * H * 0.3 : 0);
  glow(px, py, pr * 1.5, lv.col, 0.35);
  planetDisc(px, py, pr, lv, g.level);
  ctx.fillStyle = '#ffffff22'; ctx.beginPath(); ctx.arc(px - pr * 0.3, py - pr * 0.4, pr * 0.18, 0, 7); ctx.arc(px + pr * 0.25, py - pr * 0.6, pr * 0.1, 0, 7); ctx.fill();
  if (lv.ring) { ctx.strokeStyle = '#ffffff66'; ctx.lineWidth = H * 0.012; ctx.beginPath(); ctx.ellipse(px, py, pr * 1.5, pr * 0.35, -0.3 + Math.sin(g.t * 0.3) * 0.03, 0, 7); ctx.stroke(); }
  const mx = W * 0.1 + Math.sin(g.t * 0.15) * W * 0.01, my = H * 0.2;
  glow(mx, my, H * 0.12, 'rgba(255,250,220,0.5)', 0.5);
  ctx.fillStyle = '#f2ecd2'; ctx.beginPath(); ctx.arc(mx, my, H * 0.06, 0, 7); ctx.fill();
  ctx.fillStyle = '#d8d0b0'; ctx.beginPath(); ctx.arc(mx - H * 0.012, my - H * 0.01, H * 0.012, 0, 7); ctx.arc(mx + H * 0.015, my + H * 0.02, H * 0.008, 0, 7); ctx.fill();
  // Aufgabe oben
  const r = g.round;
  if (g.started && r && g.launch <= 0 && !g.meteors.length && !(r.done && r.resT <= 0)) {
    const fs = Math.round(H * 0.085); ctx.font = '800 ' + fs + 'px "Baloo 2", Arial, sans-serif';
    const txt = r.done && r.result === 1 ? r.task.text.replace('?', String(r.task.answer)) : r.task.text;
    const tw = ctx.measureText(txt).width + fs * 1.2, pop = r.done && r.result === 1 ? 1 + 0.08 * Math.max(0, r.resT - 1) * 3 : 1;
    ctx.save(); ctx.translate(W / 2, H * 0.11 + fs * 0.67); ctx.scale(pop, pop);
    ctx.fillStyle = r.done && r.result === 1 ? '#fff6c8' : '#fffffff0'; rrect(-tw / 2, -fs * 0.67, tw, fs * 1.35, fs * 0.4); ctx.fill();
    ctx.fillStyle = '#14324a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 0); ctx.restore();
  }
  if (g.meteors.length) {
    const fs = Math.round(H * 0.07); ctx.font = '800 ' + fs + 'px "Baloo 2", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = Math.sin(g.t * 10) > 0 ? '#ff8a5c' : '#ffd84a'; ctx.fillText('Meteoriten! Weich aus!', W / 2, H * 0.15);
  }
  // Abgasspur
  for (const t of trail) { ctx.globalAlpha = Math.max(0, t.life) * 0.5; ctx.fillStyle = t.life > 0.6 ? '#ffd27a' : '#c7c2e8'; ctx.beginPath(); ctx.arc(t.x, t.y, t.r * (2 - t.life), 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  // Sternschnuppen
  if (r && g.launch <= 0 && !(r.done && r.resT <= 0)) {
    for (const side of [-1, 1]) {
      const isCorrect = (side === -1) === r.correctLeft, num = isCorrect ? r.task.answer : r.task.wrong;
      const x = W * (0.5 + side * LANE) + Math.sin(g.t * 2 + side) * H * 0.01, y = H * r.y + H * 0.06, R = H * 0.085;
      if (r.done) { if (r.result === 1 && isCorrect) continue; if (!isCorrect) ctx.globalAlpha = Math.max(0, r.resT / 1.4) * 0.5; }
      for (let k = 1; k <= 5; k++) { ctx.globalAlpha *= 1; ctx.fillStyle = 'rgba(255,230,120,' + (0.35 - k * 0.06) + ')'; ctx.beginPath(); ctx.arc(x + Math.sin(g.t * 6 + k) * 4, y - R * (0.6 + k * 0.55), R * (0.35 - k * 0.05), 0, 7); ctx.fill(); }
      const tg = ctx.createLinearGradient(x, y - R * 3.4, x, y); tg.addColorStop(0, 'rgba(255,216,74,0)'); tg.addColorStop(1, 'rgba(255,216,74,0.7)');
      ctx.fillStyle = tg; ctx.beginPath(); ctx.moveTo(x - R * 0.55, y); ctx.lineTo(x, y - R * 3.4); ctx.lineTo(x + R * 0.55, y); ctx.fill();
      const isGlow = r.done && isCorrect && r.result !== 1, pulse = 1 + 0.05 * Math.sin(g.t * 8 + side);
      glow(x, y, R * 1.9, isGlow ? 'rgba(127,224,138,0.9)' : 'rgba(255,216,74,0.9)', 0.55);
      ctx.fillStyle = isGlow ? '#7fe08a' : '#ffd84a'; starPath(x, y, R * pulse * (isGlow ? 1.15 : 1), R * 0.5 * pulse, Math.sin(g.t * 1.5 + r.spin + side) * 0.25); ctx.fill();
      ctx.strokeStyle = isGlow ? '#3c9a4a' : '#c98a00'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = '#ffffff88'; ctx.beginPath(); ctx.arc(x - R * 0.25, y - R * 0.25, R * 0.12, 0, 7); ctx.fill();
      ctx.fillStyle = '#14324a'; ctx.font = '800 ' + Math.round(R * 0.9) + 'px "Baloo 2", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(num), x, y + R * 0.06);
      ctx.globalAlpha = 1;
    }
  }
  // Meteoriten mit Warnzeichen
  for (const m of g.meteors) {
    const x = W * (0.5 + m.lane * LANE);
    if (m.warn > 0) {
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(g.t * 14);
      ctx.fillStyle = '#ff5a3c'; ctx.beginPath(); ctx.moveTo(x, H * 0.24); ctx.lineTo(x - H * 0.06, H * 0.34); ctx.lineTo(x + H * 0.06, H * 0.34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '800 ' + Math.round(H * 0.06) + 'px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', x, H * 0.305);
      ctx.fillStyle = 'rgba(255,90,60,0.12)'; ctx.fillRect(x - W * 0.11, 0, W * 0.22, H);
      ctx.globalAlpha = 1; continue;
    }
    if (!m.done || m.y < 1.2) drawMeteor(x, H * m.y, H * m.size, m.rot);
  }
  // Rakete
  const rs = H * 0.2, tilt = Math.max(-0.35, Math.min(0.35, g.rocketV * 0.25));
  drawRocket(g.rocketX * W, rocketY(), rs, g.launch > 0 ? 0.8 : 0, tilt);
  // Effekte
  for (const rg of rings) { const k = rg.t / 0.7; ctx.globalAlpha = 1 - k; ctx.strokeStyle = rg.col; ctx.lineWidth = H * 0.012 * (1 - k) + 1; ctx.beginPath(); ctx.arc(rg.x, rg.y, H * (0.04 + k * 0.25), 0, 7); ctx.stroke(); }
  for (const p of parts) { ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.col; starPath(p.x, p.y, H * 0.013 * p.r, H * 0.006 * p.r, p.life * 4); ctx.fill(); }
  for (const f of floats) { ctx.globalAlpha = Math.max(0, 1 - f.t / 1.3); ctx.font = '800 ' + Math.round(H * 0.06) + 'px "Baloo 2", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = '#0b1035'; ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.col; ctx.fillText(f.text, f.x, f.y); }
  ctx.globalAlpha = 1;
  drawRoute();
  if (g.launch > 0) { ctx.font = '800 ' + Math.round(H * 0.07) + 'px "Baloo 2", Arial, sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(g.level < PLANETS.length - 1 ? 'Abflug zum n\u00e4chsten Planeten!' : 'Alle Planeten geschafft!', W / 2, H * 0.3); }
  if (g.started && r && !r.done && g.launch <= 0 && !g.meteors.length) {
    ctx.fillStyle = '#ffffff99'; ctx.font = '800 ' + Math.round(H * 0.035) + 'px "Baloo 2", Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('\u2190 lehnen', W * 0.23, H * 0.97); ctx.fillText('lehnen \u2192', W * 0.77, H * 0.97);
  }
  if (g.flash > 0) { ctx.globalAlpha = g.flash * 0.35; ctx.fillStyle = g.flashCol; ctx.fillRect(-20, -10, W + 40, H + 20); ctx.globalAlpha = 1; }
  ctx.restore();
}
let prev = performance.now();
function frame(now) { const dt = Math.min(0.05, (now - prev) / 1000); prev = now; step(dt, now); draw(); requestAnimationFrame(frame); }
requestAnimationFrame(frame);
