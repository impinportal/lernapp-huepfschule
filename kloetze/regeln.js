'use strict';
/* Kloetzchen-Turm 1: Spielfeld und Steine (ohne Zeichnen und ohne Eingabe, darum auch in Node testbar) */
(function () {
const K = window.K = window.K || {};
const COLS = K.COLS = 8, ROWS = K.ROWS = 14;
// Steine als quadratische Matrizen; gedreht wird die ganze Matrix
const SHAPES = K.SHAPES = {
  I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
  S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
  Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
  J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
  L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]]
};
K.COLORS = { I: '#6db8ff', O: '#ffcf3f', T: '#ff6fb5', S: '#5fd6a4', Z: '#ff7a6b', J: '#b38cff', L: '#ff9f43' };
const TYPES = Object.keys(SHAPES);
// Drehen: dir 1 = im Uhrzeigersinn
function turn(m, dir) {
  const n = m.length, r = [];
  for (let y = 0; y < n; y++) { r.push([]); for (let x = 0; x < n; x++) r[y].push(dir > 0 ? m[n - 1 - x][y] : m[x][n - 1 - y]); }
  return r;
}
K.turn = turn;
function cells(m, px, py) { const out = []; for (let y = 0; y < m.length; y++) for (let x = 0; x < m.length; x++) if (m[y][x]) out.push([px + x, py + y]); return out; }
K.cells = p => cells(p.m, p.x, p.y);
function fits(g, m, px, py) {
  const c = cells(m, px, py);
  for (let i = 0; i < c.length; i++) { const x = c[i][0], y = c[i][1]; if (x < 0 || x >= COLS || y >= ROWS) return false; if (y >= 0 && g.grid[y][x]) return false; }
  return true;
}
K.fits = fits;
const emptyRow = () => { const r = []; for (let x = 0; x < COLS; x++) r.push(null); return r; };
// rnd: Zufallszahl 0..1. Jeder Stein kommt genau einmal je Siebener-Beutel vor (keine langen Durststrecken ohne den passenden Stein)
K.newGame = function (rnd) {
  const g = { grid: [], bag: [], piece: null, next: null, lines: 0, rnd: rnd || Math.random };
  for (let y = 0; y < ROWS; y++) g.grid.push(emptyRow());
  g.next = draw(g);
  return g;
};
function draw(g) {
  if (!g.bag.length) { g.bag = TYPES.slice(); for (let i = g.bag.length - 1; i > 0; i--) { const j = Math.floor(g.rnd() * (i + 1)), t = g.bag[i]; g.bag[i] = g.bag[j]; g.bag[j] = t; } }
  return g.bag.pop();
}
// neuer Stein oben in der Mitte; false = kein Platz mehr (Turm voll)
K.spawn = function (g) {
  const t = g.next, m = SHAPES[t].map(r => r.slice());
  g.next = draw(g);
  let top = 0; while (!m[top].some(v => v)) top++;
  const p = { t, m, x: Math.floor((COLS - m.length) / 2), y: -top };
  g.piece = p;
  return fits(g, m, p.x, p.y);
};
K.move = function (g, dx, dy) { const p = g.piece; if (!p || !fits(g, p.m, p.x + dx, p.y + (dy || 0))) return false; p.x += dx; p.y += dy || 0; return true; };
// Klemmt der Stein beim Drehen an Wand oder Nachbarn, rueckt er etwas zur Seite (oder ein Feld hoch)
const KICKS = [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1], [-1, -1], [1, -1]];
K.rotate = function (g, dir) {
  const p = g.piece; if (!p) return false;
  const m = turn(p.m, dir);
  for (let i = 0; i < KICKS.length; i++) { const k = KICKS[i]; if (fits(g, m, p.x + k[0], p.y + k[1])) { p.m = m; p.x += k[0]; p.y += k[1]; return true; } }
  return false;
};
K.ghostY = function (g) { const p = g.piece; let y = p.y; while (fits(g, p.m, p.x, y + 1)) y++; return y; };
// Stein festsetzen: Rueckgabe { rows: volle Reihen, over: ragt oben heraus }
K.lock = function (g) {
  const p = g.piece; let over = false;
  K.cells(p).forEach(c => { if (c[1] < 0) over = true; else g.grid[c[1]][c[0]] = p.t; });
  g.piece = null;
  const rows = [];
  for (let y = 0; y < ROWS; y++) if (g.grid[y].every(v => v)) rows.push(y);
  return { rows, over };
};
K.clearRows = function (g, rows) {
  rows.slice().sort((a, b) => b - a).forEach(y => g.grid.splice(y, 1));
  rows.forEach(() => g.grid.unshift(emptyRow()));
  g.lines += rows.length;
};
// Turm voll: die oberen Reihen wegraeumen, unten bleibt alles stehen
K.tidy = function (g, n) { g.grid.splice(0, n); for (let i = 0; i < n; i++) g.grid.unshift(emptyRow()); };
})();
