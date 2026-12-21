'use strict';
/* Ausritt 1b: Tempo. Misst die Bildrate und passt die Aufloesung an, damit das Bild auch auf schwachen Fernseh-Sticks ruhig laeuft */
/* ================= Aufloesung und Bildrate ================= */
// Fernseher: feste 30 Bilder/s (gleichmaessig wirkt ruhiger als 20 bis 60). Kommt das Geraet nicht mit, wird intern kleiner gerechnet und gross angezeigt
const STEPS = [1440, 1080, 900, 720, 630, 540, 450, 360];
const tempo = { cap: isTV ? 30 : 0, step: 0, best: 0, n: 0, late: 0, sum: 0, clean: 0, last: 0, skipUntil: 0, slow: 0, fps: 0, avg: {}, near: false, fixed: false };
function maxHeight() { return Math.round(innerHeight * Math.min(2, devicePixelRatio || 1)); }
function applyStep() {
  const h = Math.min(STEPS[tempo.step], maxHeight()), w = Math.round(h * innerWidth / innerHeight);
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); // false: Anzeigegroesse bleibt, der Browser vergroessert
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  tempo.n = tempo.late = tempo.sum = 0; tempo.skipUntil = performance.now() + 700; showQuality();
}
function showQuality() { $('bQual').textContent = 'Grafik: ' + (HQ ? 'schön' : 'einfach') + ' · ' + renderer.domElement.height + 'p' + (tempo.fps ? ' · ' + tempo.fps : ''); }
// Erste Stufe, die nicht groesser ist als der Bildschirm: PC volle Groesse, Fernseher beginnt mit 540 und steigert sich, solange es ruhig bleibt
function firstStep() { const h = maxHeight(); let i = 0; while (i < STEPS.length - 1 && STEPS[i] >= h && STEPS[i + 1] >= h) i++; return i; }
tempo.best = firstStep(); let pSaved = 0; try { pSaved = +localStorage.getItem('ausritt-p') || 0; } catch (e) {} // zuletzt ruhige Aufloesung auf diesem Geraet
tempo.step = isTV ? Math.max(tempo.best, STEPS.indexOf(STEPS.indexOf(pSaved) >= 0 ? pSaved : 540)) : tempo.best;
if (params.has('p')) { STEPS.length = 0; STEPS.push(+params.get('p')); tempo.step = tempo.best = 0; tempo.fixed = true; } // Test: ?p=540 feste Hoehe, ?aa=0 ohne Kantenglaettung
applyStep();
addEventListener('resize', () => { tempo.best = firstStep(); tempo.step = Math.max(tempo.step, tempo.best); applyStep(); });
document.addEventListener('visibilitychange', () => { tempo.last = 0; tempo.skipUntil = performance.now() + 1500; });
// true = dieses Bild zeichnen
function tempoTick(now) {
  if (!tempo.last) { tempo.last = now; return true; }
  const d = now - tempo.last, goal = tempo.cap ? 1000 / tempo.cap : 0;
  if (goal && d < goal - 5) return false;
  tempo.last = now;
  if (now < tempo.skipUntil || d > 400) return true; // Laden und Umschalten nicht mitzaehlen
  tempo.n++; tempo.sum += d; if (d > (goal ? 45 : 24)) tempo.late++;
  if (tempo.sum > 1800) judge();
  return true;
}
function judge() {
  const late = tempo.late / tempo.n, avg = tempo.sum / tempo.n, goal = tempo.cap ? 34 : 20; tempo.fps = Math.round(1000 / avg);
  tempo.n = tempo.late = tempo.sum = 0; tempo.avg[STEPS[tempo.step]] = avg;
  if (tempo.fixed) { showQuality(); return; }
  if (late > 0.12) {
    tempo.clean = 0;
    if (!tempo.cap && STEPS[tempo.step] <= 720) { tempo.cap = 30; applyStep(); return; } // PC: lieber ruhige 30 Bilder als unscharf
    if (tempo.step < STEPS.length - 1) { tempo.best = tempo.step = Math.min(STEPS.length - 1, tempo.step + (avg > goal * 1.7 ? 2 : 1)); applyStep(); return; } // best: diese Stufe war zu viel, nicht noch einmal probieren
    // Ganz unten und immer noch zu langsam: kuerzere Sicht. Hat das kleinere Rechnen kaum etwas gebracht, liegt es nicht an der Bildgroesse: wieder scharf stellen
    if (!tempo.near) { tempo.near = true; scene.fog.near = 45; scene.fog.far = 130; camera.far = 140; applyStep(); return; }
    const back = STEPS.indexOf(540); if (!tempo.back && back >= 0 && tempo.avg[540] && avg > tempo.avg[540] * 0.85) { tempo.back = tempo.fixed = true; tempo.step = back; applyStep(); }
    if (HQ && ++tempo.slow === 1) { try { localStorage.setItem('ausritt-q', 'einfach'); } catch (e) {} } // beim naechsten Start gleich die leichte Landschaft
  } else if (late < 0.03 && ++tempo.clean >= 4 && tempo.step > tempo.best) { tempo.clean = 0; tempo.step--; applyStep(); return; }
  else if (isTV && tempo.clean === 3) { try { localStorage.setItem('ausritt-p', STEPS[tempo.step]); } catch (e) {} }
  showQuality();
}
