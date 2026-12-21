'use strict';
/* Ausritt 3: Fragen, Tore, Staemme, Aeste, Feuerwerk */
/* ================= Lernaufgaben und Hindernisse ================= */
const QUESTIONS = [
  ['Was beginnt mit P?', 'Pferd', 'Hund', 'p'], ['Was beginnt mit S?', 'Sattel', 'Baum', 's'], ['Was beginnt mit H?', 'Heu', 'Apfel', 'h'],
  ['Was beginnt mit M?', 'Möhre', 'Katze', 'm'], ['Was beginnt mit R?', 'Reiten', 'Wiese', 'r'], ['Was beginnt mit F?', 'Fohlen', 'Stall', 'f'],
  ['Wo steht STALL?', 'Stall', 'Stuhl'], ['Wo steht HUF?', 'Huf', 'Hut'], ['Wo steht MÄHNE?', 'Mähne', 'Möhre'],
  ['Was beginnt mit K?', 'Koppel', 'Zaun', 'k'], ['Was beginnt mit W?', 'Wald', 'Sonne', 'w'], ['Wo steht APFEL?', 'Apfel', 'Ampel']
];
function signTexture(word) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#f6ecd2'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#7a5634'; c.lineWidth = 10; c.strokeRect(5, 5, 246, 118);
  c.fillStyle = '#14324a'; c.textAlign = 'center'; c.textBaseline = 'middle';
  let fs = 64; c.font = '800 ' + fs + 'px "Baloo 2", Arial, sans-serif';
  while (c.measureText(word).width > 220 && fs > 30) { fs -= 4; c.font = '800 ' + fs + 'px "Baloo 2", Arial, sans-serif'; }
  c.fillText(word, 128, 68);
  return new THREE.CanvasTexture(cv);
}
// Tor: zwei Pfosten links und rechts vom Pferd, Schild oben als Torbogen – man reitet hindurch
const GATE_LAT = 2.6;
function signAt(p, side, word) {
  const g = new THREE.Group();
  const x = p.x + p.lx * side * GATE_LAT, z = p.z + p.lz * side * GATE_LAT;
  for (const px of [-1.25, 1.25]) {
    const post = mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.9, 7), 0x7a5634); post.position.set(px, 1.95, 0); g.add(post);
    const cap = mesh(new THREE.SphereGeometry(0.16, 7, 5), 0xffcf3f); cap.position.set(px, 3.95, 0); g.add(cap);
  }
  const beam = mesh(new THREE.BoxGeometry(2.7, 0.12, 0.14), 0x5e4029); beam.position.set(0, 3.17, 0); g.add(beam);
  const board = mesh(new THREE.BoxGeometry(2.3, 0.78, 0.08), 0x7a5634); board.position.set(0, 3.62, 0); g.add(board);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.78), new THREE.MeshBasicMaterial({ map: signTexture(word) })); face.position.set(0, 3.62, 0.05); g.add(face);
  bakeGroup(g);
  g.position.set(x, H(x, z), z);
  g.rotation.y = Math.atan2(-p.tx, -p.tz); // Schild schaut dem Reiter entgegen
  scene.add(g); return g;
}
// kleines Feuerwerk
const fireworks = [];
function firework(x, y, z) {
  const n = HQ ? 90 : 50, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), vel = [];
  const pal = [[1, 0.85, 0.25], [1, 0.4, 0.5], [0.5, 0.8, 1], [0.6, 1, 0.5], [1, 1, 1]];
  for (let i = 0; i < n; i++) {
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    const c = pal[i % pal.length]; col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u), sp = 3 + Math.random() * 2.5;
    vel.push(r * Math.cos(a) * sp, u * sp + 1.5, r * Math.sin(a) * sp);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({ size: 0.28, vertexColors: true, transparent: true, opacity: 1, depthWrite: false, fog: false });
  const pts = new THREE.Points(geo, m); scene.add(pts);
  fireworks.push({ pts, vel, life: 1.6 });
}
function updateFireworks(dt) {
  for (let k = fireworks.length - 1; k >= 0; k--) {
    const f = fireworks[k], a = f.pts.geometry.attributes.position;
    f.life -= dt;
    for (let i = 0; i < a.count; i++) { f.vel[i * 3 + 1] -= 4 * dt; a.array[i * 3] += f.vel[i * 3] * dt; a.array[i * 3 + 1] += f.vel[i * 3 + 1] * dt; a.array[i * 3 + 2] += f.vel[i * 3 + 2] * dt; }
    a.needsUpdate = true; f.pts.material.opacity = Math.max(0, Math.min(1, f.life / 0.8));
    if (f.life <= 0) { scene.remove(f.pts); f.pts.geometry.dispose(); f.pts.material.dispose(); fireworks.splice(k, 1); }
  }
}
function celebrate(sv, side) {
  const p = pathAt(sv + 2), x = p.x + p.lx * side * GATE_LAT, z = p.z + p.lz * side * GATE_LAT, y = H(x, z) + 5;
  firework(x, y, z);
  setTimeout(() => firework(x - p.lz * 2, y + 1.2, z + p.lx * 2), 280);
  setTimeout(() => firework(x + p.lz * 2, y + 0.6, z - p.lx * 2), 560);
  chime();
}
const events = [];
const EV_GAP = 46; // Abstand der Stationen in Metern
const ANNOUNCE = 44; // Ansage direkt nach der vorherigen Station
(function placeEvents() {
  const types = ['question', 'log', 'question', 'branch'];
  let qi = Math.floor(rnd() * QUESTIONS.length), k = 0;
  for (let s = 70; s < L - 30; s += EV_GAP, k++) {
    const type = types[k % types.length], p = pathAt(s), ev = { type, s, done: false };
    if (type === 'question') {
      const q = QUESTIONS[qi++ % QUESTIONS.length], correctLeft = rnd() < 0.5;
      ev.q = q; ev.correct = correctLeft ? 1 : -1;
      ev.objs = [signAt(p, 1, correctLeft ? q[1] : q[2]), signAt(p, -1, correctLeft ? q[2] : q[1])];
    } else if (type === 'log') {
      const g = mesh(new THREE.CylinderGeometry(0.26, 0.3, 4.2, 9), 0x6b4a2f); g.rotation.z = Math.PI / 2;
      const grp = new THREE.Group(); grp.add(g); g.position.y = 0.27;
      for (const sx of [-1, 1]) { const end = mesh(new THREE.CircleGeometry(0.27, 9), 0xd9b98a); end.position.set(sx * 2.11, 0.27, 0); end.rotation.y = sx * Math.PI / 2; grp.add(end); }
      bakeGroup(grp);
      grp.position.set(p.x, H(p.x, p.z), p.z); grp.rotation.y = Math.atan2(p.tx, p.tz); scene.add(grp);
    } else {
      const grp = new THREE.Group();
      for (const sx of [-1, 1]) { const tr = mesh(new THREE.CylinderGeometry(0.28, 0.4, 6, 7), 0x5e4029); tr.position.set(sx * 3.4, 3, 0); grp.add(tr); const cr = mesh(new THREE.IcosahedronGeometry(2.2, 0), 0x3f7f35); cr.position.set(sx * 3.4, 6.2, 0); grp.add(cr); }
      const br = mesh(new THREE.CylinderGeometry(0.13, 0.2, 7.2, 6), 0x5e4029); br.rotation.z = Math.PI / 2 - 0.03; br.position.set(0, 3.35, 0); grp.add(br);
      for (let i = -2; i <= 2; i++) { const lf = mesh(new THREE.IcosahedronGeometry(0.32, 0), 0x4f9a3d); lf.position.set(i * 1.1, 3.12 + Math.abs(i) * 0.05, 0); grp.add(lf); }
      bakeGroup(grp);
      grp.position.set(p.x, H(p.x, p.z), p.z); grp.rotation.y = Math.atan2(p.tx, p.tz); scene.add(grp);
    }
    events.push(ev);
  }
})();
