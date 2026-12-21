'use strict';
/* Ausritt 1: Qualitaet, Renderer, Gelaende, Weg, Pflanzen, Reiterhof */
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const HUB = params.has('hub') && window.parent !== window;
if (typeof THREE === 'undefined') { $('load').textContent = '3D-Grafik konnte nicht geladen werden.'; window.onerror = () => true; throw new Error('three.js fehlt'); } // Meldung bleibt stehen, die uebrigen Dateien brechen still ab

/* ================= Qualität ================= */
const isTV = /SmartTV|SMART-TV|Tizen|Web0S|webOS|HbbTV|NetCast|BRAVIA|AFT|Silk|CrKey|Google ?TV|Android ?TV/i.test(navigator.userAgent);
let qSaved = ''; try { qSaved = localStorage.getItem('ausritt-q') || ''; } catch (e) {} // gemerkt, wenn die schoene Grafik hier zu langsam war
const qName = params.get('q') || qSaved || (isTV ? 'einfach' : 'schoen');
const HQ = qName === 'schoen';
const Q = HQ ? { aa: true, shadows: true, trees: 520, flowers: 900, seg: 150, far: 330, bushes: 160 }
             : { aa: !isTV, shadows: false, trees: 300, flowers: 260, seg: 112, far: 210, bushes: 110 };
$('bQual').onclick = () => { try { localStorage.removeItem('ausritt-q'); } catch (e) {} params.set('q', HQ ? 'einfach' : 'schoen'); location.search = params.toString(); };

/* ================= Renderer, Szene ================= */
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: params.has('aa') ? params.get('aa') === '1' : Q.aa, powerPreference: 'high-performance' });
if (Q.shadows) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
const scene = new THREE.Scene();
const SKY = 0x9fd2ef;
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, Q.far * 0.35, Q.far);
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.3, Q.far + 50);

scene.add(new THREE.HemisphereLight(0xdff1ff, 0x4a5f30, 0.6));
const sun = new THREE.DirectionalLight(0xfff1d6, 0.95);
sun.position.set(60, 90, 40);
scene.add(sun); scene.add(sun.target);
if (Q.shadows) {
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.near = 10; sc.far = 220; sun.shadow.bias = -0.0008;
}

const mats = {};
const mat = (c, flat) => { const k = c + (flat === false ? 's' : 'f'); if (!mats[k]) mats[k] = new THREE.MeshLambertMaterial({ color: c, flatShading: flat !== false }); return mats[k]; };
const mesh = (g, c, flat) => { const m = new THREE.Mesh(g, mat(c, flat)); m.castShadow = Q.shadows; m.receiveShadow = Q.shadows; return m; };

/* ================= Teile zusammenfassen (wenige Zeichenaufrufe) ================= */
const bakedMat = new THREE.MeshLambertMaterial({ vertexColors: true });
// list: [Geometrie, Farbe, Matrix]; Ergebnis: ein Netz mit Farben je Eckpunkt, gleiches Aussehen
function bake(list, material) {
  let n = 0; const parts = list.map(p => p[0]), ix = [];
  for (const g of parts) { const c = g.attributes.position.count, m = g.index ? g.index.count : c; for (let i = 0; i < m; i++) ix.push(n + (g.index ? g.index.array[i] : i)); n += c; }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), v = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color();
  let k = 0;
  parts.forEach((g, i) => {
    const P = g.attributes.position, N3 = g.attributes.normal, m = list[i][2]; nm.getNormalMatrix(m); c.set(list[i][1]);
    for (let j = 0; j < P.count; j++, k += 3) {
      v.fromBufferAttribute(P, j).applyMatrix4(m); pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z;
      v.fromBufferAttribute(N3, j).applyMatrix3(nm).normalize(); nor[k] = v.x; nor[k + 1] = v.y; nor[k + 2] = v.z;
      col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(ix); geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, material || bakedMat); m.castShadow = Q.shadows; m.receiveShadow = Q.shadows; return m;
}
// Alle einfarbigen Teile, die direkt in einer Gruppe liegen, werden ein Netz. Untergruppen (Gelenke) bleiben beweglich
function bakeGroup(group) {
  const own = group.children.filter(o => o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && o.material.isMeshLambertMaterial && !o.material.vertexColors && !o.children.length);
  if (own.length > 1) { const list = own.map(o => { o.updateMatrix(); return [o.geometry, o.material.color, o.matrix.clone()]; }); own.forEach(o => group.remove(o)); group.add(bake(list)); }
  group.children.forEach(o => { if (!o.isMesh) bakeGroup(o); });
  return group;
}

/* ================= Gelände und Weg ================= */
const HOF = new THREE.Vector2(0, 104);
function baseH(x, z) {
  let h = 2.4 * Math.sin(x * 0.031) * Math.cos(z * 0.027) + 1.3 * Math.sin((x + z) * 0.055) + 0.5 * Math.sin(x * 0.13 + 1) * Math.sin(z * 0.11);
  h += 6 * Math.max(0, (Math.hypot(x, z) - 140) / 60); // Hügel am Rand
  const dh = Math.hypot(x - HOF.x, z - HOF.y);
  const f = Math.min(1, Math.max(0, (dh - 22) / 18)); // Hof ist flach
  return h * f + 0.2 * (1 - f);
}
const pathPts = [[0, 80], [40, 72], [78, 48], [95, 5], [80, -40], [45, -78], [0, -92], [-48, -75], [-85, -38], [-95, 10], [-75, 52], [-38, 76]]
  .map(p => new THREE.Vector3(p[0], 0, p[1]));
const curve = new THREE.CatmullRomCurve3(pathPts, true, 'centripetal');
const N = 1400;
const sp = curve.getSpacedPoints(N);
const L = curve.getLength();
const PX = new Float32Array(N + 1), PZ = new Float32Array(N + 1);
for (let i = 0; i <= N; i++) { PX[i] = sp[i].x; PZ[i] = sp[i].z; }
function pathAt(s) {
  s = ((s % L) + L) % L;
  const f = s / L * N, i = Math.floor(f), t = f - i, j = (i + 1) % (N + 1);
  const x = PX[i] + (PX[j] - PX[i]) * t, z = PZ[i] + (PZ[j] - PZ[i]) * t;
  const k = (i + 3) % N, m = (i - 3 + N) % N;
  let tx = PX[k] - PX[m], tz = PZ[k] - PZ[m]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
  return { x, z, tx, tz, lx: tz, lz: -tx }; // l = links vom Pferd
}
// Abstand zum Weg (grob, über Stützpunkte)
function pathDist(x, z) {
  let best = 1e9;
  for (let i = 0; i < N; i += 4) { const dx = PX[i] - x, dz = PZ[i] - z, d = dx * dx + dz * dz; if (d < best) best = d; }
  return Math.sqrt(best);
}
// Der Weg selbst ist etwas eingeebnet
function H(x, z) { return baseH(x, z); }

const SIZE = 440;
(function terrain() {
  const g = new THREE.PlaneGeometry(SIZE, SIZE, Q.seg, Q.seg);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, col = [];
  const cGrass = new THREE.Color(0x4f8a34), cGrass2 = new THREE.Color(0x6e9f3f), cPath = new THREE.Color(0x9c7448), cDark = new THREE.Color(0x3f7530), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const d = pathDist(x, z);
    let y = H(x, z);
    if (d < 4) y -= 0.08 * (1 - d / 4);
    pos.setY(i, y);
    const n = 0.5 + 0.5 * Math.sin(x * 0.21 + z * 0.17) * Math.cos(z * 0.13 - x * 0.07);
    c.copy(cGrass).lerp(cGrass2, n);
    if (Math.hypot(x, z) > 150) c.lerp(cDark, 0.5);
    if (d < 2.4) c.lerp(cPath, Math.min(1, (2.4 - d) / 0.8));
    const dh = Math.hypot(x - HOF.x, z - HOF.y);
    if (dh < 20) c.lerp(cPath, 0.55 * (1 - dh / 20));
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const gm = new THREE.MeshLambertMaterial({ vertexColors: true });
  if (HQ) { const m = new THREE.Mesh(g, gm); m.receiveShadow = Q.shadows; scene.add(m); return; }
  // Leicht: in 4 x 4 Felder geteilt, nur sichtbare Felder werden gezeichnet
  const T = 4, n = Q.seg / T, cell = SIZE / T;
  for (let a = 0; a < T; a++) for (let b = 0; b < T; b++) {
    const ix = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = ((b * n + j) * Q.seg + a * n + i) * 6; for (let e = 0; e < 6; e++) ix.push(g.index.array[k + e]); }
    const f = new THREE.BufferGeometry(); f.setAttribute('position', pos); f.setAttribute('normal', g.attributes.normal); f.setAttribute('color', g.attributes.color); f.setIndex(ix);
    f.boundingSphere = new THREE.Sphere(new THREE.Vector3((a + 0.5) * cell - SIZE / 2, 6, (b + 0.5) * cell - SIZE / 2), cell * 0.71 + 14);
    scene.add(new THREE.Mesh(f, gm));
  }
})();

/* ================= Bäume, Büsche, Blumen (instanziert) ================= */
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
function scatter(count, minPath, test) {
  const out = []; let tries = 0;
  while (out.length < count && tries++ < count * 40) {
    const x = (rnd() - 0.5) * SIZE * 0.92, z = (rnd() - 0.5) * SIZE * 0.92;
    if (Math.hypot(x - HOF.x, z - HOF.y) < 30) continue;
    const d = pathDist(x, z);
    if (d < minPath || (test && !test(x, z, d))) continue;
    out.push([x, z, d]);
  }
  return out;
}
const dummy = new THREE.Object3D();
// Leicht: Baeume, Buesche, Zaeune und Blumen werden feldweise zu je einem Netz zusammengefasst (flushFields)
const FIELD = SIZE / 4, fields = {};
function putField(geo, color, x, z, matrix) { const k = Math.floor(x / FIELD) + ',' + Math.floor(z / FIELD); (fields[k] = fields[k] || []).push([geo, color, matrix]); }
function flushFields() { for (const k in fields) scene.add(bake(fields[k])); }
function instanced(geo, color, list, fn) {
  if (!HQ) { list.forEach((p, i) => { fn(dummy, p, i); dummy.updateMatrix(); putField(geo, color, dummy.position.x, dummy.position.z, dummy.matrix.clone()); }); return null; }
  const im = new THREE.InstancedMesh(geo, mat(color), list.length);
  list.forEach((p, i) => { fn(dummy, p, i); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
  im.castShadow = Q.shadows; im.receiveShadow = Q.shadows;
  scene.add(im); return im;
}
// Wald im Süden: dichter, näher am Weg
const trees = scatter(Q.trees, 5.5, (x, z, d) => z < -30 ? true : rnd() < 0.55);
const trunkGeo = new THREE.CylinderGeometry(0.22, 0.35, 3, 6); trunkGeo.translate(0, 1.5, 0);
const crownGeo = new THREE.ConeGeometry(2.1, 5.2, 7); crownGeo.translate(0, 5.2, 0);
const crown2Geo = new THREE.IcosahedronGeometry(2.4, 0); crown2Geo.translate(0, 4.6, 0);
const conifer = trees.filter((t, i) => i % 3 !== 0), leafy = trees.filter((t, i) => i % 3 === 0);
const tScale = p => 0.75 + ((p[0] * 13.7 + p[1] * 7.1) % 1 + 1) % 1 * 0.7;
instanced(trunkGeo, 0x6b4a2f, trees, (o, p) => { const s = tScale(p); o.position.set(p[0], H(p[0], p[1]), p[1]); o.scale.set(s, s, s); o.rotation.y = p[0]; });
instanced(crownGeo, 0x2f6b3a, conifer, (o, p) => { const s = tScale(p); o.position.set(p[0], H(p[0], p[1]), p[1]); o.scale.set(s, s * 1.1, s); o.rotation.y = p[1]; });
instanced(crown2Geo, 0x4f8f3a, leafy, (o, p) => { const s = tScale(p); o.position.set(p[0], H(p[0], p[1]), p[1]); o.scale.set(s, s * 0.9, s); o.rotation.y = p[1]; });
const bushes = scatter(Q.bushes, 3.5);
instanced(new THREE.IcosahedronGeometry(0.9, 0), 0x4a8a35, bushes, (o, p) => { o.position.set(p[0], H(p[0], p[1]) + 0.4, p[1]); const s = 0.6 + rnd() * 0.9; o.scale.set(s * 1.3, s, s * 1.3); });
if (Q.flowers) {
  const fl = scatter(Q.flowers, 2.8, (x, z) => z > -30);
  const fg = new THREE.IcosahedronGeometry(0.13, 0);
  const tuft = new THREE.OctahedronGeometry(0.15, 0), hex = [0xffd23f, 0xffffff, 0xe85d75, 0x9b7fe0, 0xff9f43];
  if (!HQ) fl.forEach((p, i) => { dummy.position.set(p[0], H(p[0], p[1]) + 0.14, p[1]); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); putField(tuft, hex[i % 5], p[0], p[1], dummy.matrix.clone()); });
  else {
  const im = new THREE.InstancedMesh(fg, new THREE.MeshLambertMaterial({ color: 0xffffff }), fl.length);
  const pal = hex.map(c => new THREE.Color(c));
  fl.forEach((p, i) => { dummy.position.set(p[0], H(p[0], p[1]) + 0.12, p[1]); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); im.setColorAt(i, pal[i % pal.length]); });
  scene.add(im);
  }
}
// Wolken
const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), cloudParts = [];
for (let i = 0; i < (HQ ? 14 : 7); i++) {
  const g = new THREE.Group(), a = rnd() * Math.PI * 2, r = 80 + rnd() * 120;
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(4 + rnd() * 4, 1), cloudMat); s.position.set(k * 5 - 8, rnd() * 2, rnd() * 3); s.scale.y = 0.55; g.add(s); }
  g.position.set(Math.cos(a) * r, 48 + rnd() * 18, Math.sin(a) * r); g.updateMatrixWorld(true); g.children.forEach(s => cloudParts.push([s.geometry, 0xffffff, s.matrixWorld.clone()]));
}
const clouds = bake(cloudParts, cloudMat); clouds.castShadow = clouds.receiveShadow = false; scene.add(clouds);

/* ================= Reiterhof ================= */
function gableHouse(w, d, h, wall, roof, x, z, ry) {
  const g = new THREE.Group();
  const b = mesh(new THREE.BoxGeometry(w, h, d), wall); b.position.y = h / 2; g.add(b);
  const shape = new THREE.Shape(); shape.moveTo(-w / 2 - 0.4, 0); shape.lineTo(0, w * 0.42); shape.lineTo(w / 2 + 0.4, 0); shape.lineTo(-w / 2 - 0.4, 0);
  const rg = new THREE.ExtrudeGeometry(shape, { depth: d + 0.8, bevelEnabled: false }); rg.translate(0, 0, -(d + 0.8) / 2);
  const r = mesh(rg, roof); r.position.y = h; g.add(r);
  g.position.set(x, H(x, z), z); g.rotation.y = ry || 0; scene.add(g); return g;
}
const stable = gableHouse(16, 7, 3.6, 0xa0522d, 0x5a3a2a, 18, 112, -0.25);
for (let i = 0; i < 4; i++) { const door = mesh(new THREE.BoxGeometry(1.6, 2.4, 0.1), 0x6b3a1e); door.position.set(-6 + i * 4, 1.2, 3.55); stable.add(door); const top = mesh(new THREE.BoxGeometry(1.7, 0.2, 0.15), 0xf2efe6); top.position.set(-6 + i * 4, 2.45, 3.58); stable.add(top); }
gableHouse(11, 9, 5, 0xe8dcc4, 0x8a3b2e, -20, 116, 0.3);
gableHouse(8, 6, 3, 0x9c6b3f, 0x4a3326, -6, 128, 0.05);
// Heuballen
const hay = new THREE.Group(); scene.add(hay);
for (let i = 0; i < 6; i++) { const hb = mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.2, 12), 0xe0c068, false); hb.rotation.z = Math.PI / 2; const x = 30 + (i % 3) * 1.3, z = 100 + Math.floor(i / 3) * 1.6; hb.position.set(x, H(x, z) + 0.75, z); hay.add(hb); }
// Zäune (Koppel + Weg am Hof)
const posts = [], rails = [];
function fenceLine(x1, z1, x2, z2) {
  const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 2.5));
  for (let i = 0; i <= n; i++) { const x = x1 + (x2 - x1) * i / n, z = z1 + (z2 - z1) * i / n; posts.push([x, z]); if (i < n) rails.push([x, z, x1 + (x2 - x1) * (i + 1) / n, z1 + (z2 - z1) * (i + 1) / n]); }
}
const pad = [[-38, 92], [-26, 92], [-26, 104], [-38, 104]];
for (let i = 0; i < 4; i++) { const a = pad[i], b = pad[(i + 1) % 4]; fenceLine(a[0], a[1], b[0], b[1]); }
for (let s = -28; s < 26; s += 2.5) { const p = pathAt(s); posts.push([p.x + p.lx * 3.2, p.z + p.lz * 3.2]); posts.push([p.x - p.lx * 3.2, p.z - p.lz * 3.2]); }
instanced(new THREE.BoxGeometry(0.16, 1.3, 0.16), 0x7a5634, posts, (o, p) => { o.position.set(p[0], H(p[0], p[1]) + 0.65, p[1]); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); });
instanced(new THREE.BoxGeometry(1, 0.1, 0.08), 0xe6dccb, rails.concat(rails), (o, p, i) => {
  const mx = (p[0] + p[2]) / 2, mz = (p[1] + p[3]) / 2, len = Math.hypot(p[2] - p[0], p[3] - p[1]);
  o.position.set(mx, H(mx, mz) + (i < rails.length ? 0.6 : 1.05), mz); o.rotation.set(0, -Math.atan2(p[3] - p[1], p[2] - p[0]), 0); o.scale.set(len, 1, 1);
});
flushFields();
scene.children.filter(o => o.isGroup).forEach(bakeGroup); // Haeuser und Heu
