// Prueft Regeln und Gesten des Kloetzchen-Turms ohne Browser: node scripts/test-kloetze.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import strict from 'node:assert/strict';
const J = v => JSON.parse(JSON.stringify(v)); // Werte aus der vm-Umgebung haben andere Prototypen
const assert = Object.assign((...a) => strict(...a), strict, { deepEqual: (a, b, m) => strict.deepEqual(J(a), J(b), m) });
const ctx = { window: {} }; ctx.window.window = ctx.window; vm.createContext(ctx);
for (const f of ['kloetze/regeln.js', 'kloetze/gesten.js']) vm.runInContext(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), ctx);
const K = ctx.window.K;
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const seq = s => { let i = 0; return () => s[i++ % s.length]; };

t('Beutel: alle 7 Steine je 7 Zuege', () => { const g = K.newGame(Math.random), seen = new Set(); for (let i = 0; i < 7; i++) { K.spawn(g); seen.add(g.piece.t); } assert.equal(seen.size, 7); });
t('Drehen viermal = wie vorher', () => { for (const k in K.SHAPES) { let m = K.SHAPES[k]; for (let i = 0; i < 4; i++) m = K.turn(m, 1); assert.deepEqual(m, K.SHAPES[k]); assert.deepEqual(K.turn(K.turn(K.SHAPES[k], 1), -1), K.SHAPES[k]); } });
t('Stein startet sichtbar oben in der Mitte', () => { const g = K.newGame(Math.random); for (let i = 0; i < 14; i++) { assert.ok(K.spawn(g)); const c = K.cells(g.piece); assert.ok(c.every(q => q[1] >= 0) && Math.min(...c.map(q => q[1])) === 0, g.piece.t); assert.ok(Math.min(...c.map(q => q[0])) >= 2 && Math.max(...c.map(q => q[0])) <= 5); } });
t('Wand: nicht hinaus schieben', () => { const g = K.newGame(Math.random); K.spawn(g); let k = 0; while (K.move(g, -1)) k++; assert.ok(k <= 4); assert.ok(K.cells(g.piece).every(c => c[0] >= 0)); });
t('Drehen an der Wand rueckt ein', () => {
  const g = K.newGame(seq([0])); g.next = 'I'; K.spawn(g); K.rotate(g, 1); while (K.move(g, 1)); // senkrecht ganz rechts
  assert.ok(K.cells(g.piece).some(c => c[0] === 7)); assert.ok(K.rotate(g, 1)); assert.ok(K.cells(g.piece).every(c => c[0] >= 0 && c[0] < 8));
});
t('Volle Reihe verschwindet, darueber rutscht nach', () => {
  const g = K.newGame(Math.random); for (let x = 0; x < 8; x++) g.grid[13][x] = 'O'; g.grid[12][3] = 'T';
  const r = { rows: [13] }; K.clearRows(g, r.rows); assert.equal(g.lines, 1); assert.equal(g.grid[13][3], 'T'); assert.equal(g.grid[13][0], null);
});
t('Festsetzen erkennt volle Reihen', () => {
  const g = K.newGame(Math.random); for (let x = 0; x < 8; x++) if (x < 2 || x > 5) g.grid[13][x] = 'Z';
  g.next = 'I'; K.spawn(g); g.piece.y = K.ghostY(g); const r = K.lock(g); assert.deepEqual(r.rows, [13]); assert.equal(r.over, false);
});
t('Aufraeumen leert die oberen Reihen', () => { const g = K.newGame(Math.random); g.grid.forEach(r => r.fill('S')); K.tidy(g, 7); assert.ok(g.grid.slice(0, 7).every(r => r.every(v => !v))); assert.ok(g.grid[13].every(v => v)); });
t('Voller Turm: kein Platz fuer neuen Stein', () => { const g = K.newGame(Math.random); g.grid.forEach(r => r.fill('S')); assert.equal(K.spawn(g), false); });

// Gesten: Meldungen vom Handy (lean +1 = Kind lehnt nach links)
const I = (lean, arms, jump) => ({ lean: lean || 0, arms: !!arms, jump: !!jump });
function run(frames, fps) { const c = K.control(), ev = []; frames.forEach(f => ev.push(...c.feed(f, 1 / (fps || 15)))); return ev; }
const hold = (f, s, fps) => Array.from({ length: Math.round(s * (fps || 15)) }, () => f);
const still = I();
t('Ruhig stehen = nichts', () => assert.deepEqual(run(hold(still, 2)), []));
t('Kurz wackeln (1 Bild) zaehlt nicht', () => assert.deepEqual(run([...hold(still, .5), I(1), ...hold(still, .5)]), []));
t('Lehnen: Richtung wie im Spiegel', () => { assert.deepEqual(run([...hold(still, .3), ...hold(I(1), .4)]), ['L']); assert.deepEqual(run([...hold(still, .3), ...hold(I(-1), .4)]), ['R']); });
t('Gehalten lehnen wiederholt', () => { const e = run([...hold(still, .3), ...hold(I(-1), 1.3)]); assert.ok(e.length === 3 && e.every(x => x === 'R'), e.join()); });
t('Arme hoch: einmal drehen, auch lange gehalten', () => assert.deepEqual(run([...hold(still, .3), ...hold(I(0, 1), 2)]), ['CW']));
t('Zweimal Arme hoch = zweimal drehen', () => assert.deepEqual(run([...hold(I(0, 1), .4), ...hold(still, .4), ...hold(I(0, 1), .4)]), ['CW', 'CW']));
t('Beim Arme-Hochnehmen kippt der Koerper: kein Schieben', () => assert.deepEqual(run([...hold(still, .3), ...hold(I(1, 1), .6), ...hold(I(1), .2), ...hold(still, .5)]), ['CW']));
t('Sprung dreht, einmal je Sprung', () => assert.deepEqual(run([...hold(still, .2), ...hold(I(0, 0, 1), .3), ...hold(still, .6), ...hold(I(0, 0, 1), .3)]), ['CW', 'CW']));
t('Bei 30 Bildern/s gleich', () => { assert.deepEqual(run([...hold(still, .3, 30), ...hold(I(0, 1), 1, 30)], 30), ['CW']); assert.equal(run([...hold(still, .3, 30), ...hold(I(1), 1.3, 30)], 30).length, 3); });
console.log(n + ' Pruefungen bestanden');
