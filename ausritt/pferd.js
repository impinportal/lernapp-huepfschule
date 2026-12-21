'use strict';
/* Ausritt 2: Pferd und Reiter, Bewegungen */
/* ================= Pferd und Reiter (aus Grundformen) ================= */
function makeHorse(coat, mane, blaze) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const S = HQ ? 14 : 8;
  const torso = mesh(new THREE.SphereGeometry(0.5, S, S - 2), coat, !HQ); torso.scale.set(0.78, 0.82, 1.9); torso.position.set(0, 1.42, 0); body.add(torso);
  const chest = mesh(new THREE.SphereGeometry(0.42, S, S - 2), coat, !HQ); chest.position.set(0, 1.5, 0.72); chest.scale.set(0.95, 1.05, 1); body.add(chest);
  const rump = mesh(new THREE.SphereGeometry(0.44, S, S - 2), coat, !HQ); rump.position.set(0, 1.5, -0.7); rump.scale.set(1, 1, 1.05); body.add(rump);
  const neck = new THREE.Group(); neck.position.set(0, 1.7, 0.85); neck.rotation.x = 0.7; body.add(neck); // plus = nach vorn
  const neckM = mesh(new THREE.CylinderGeometry(0.2, 0.33, 1.05, S), coat, !HQ); neckM.position.y = 0.45; neck.add(neckM);
  for (let i = 0; i < 6; i++) { const m = mesh(new THREE.BoxGeometry(0.08, 0.22, 0.2), mane); m.position.set(0, 0.12 + i * 0.16, -0.22 + i * 0.012); m.rotation.x = 0.2; neck.add(m); }
  const head = new THREE.Group(); head.position.set(0, 1.0, 0.05); head.rotation.x = 1.4; neck.add(head);
  const skull = mesh(new THREE.CylinderGeometry(0.13, 0.2, 0.62, S), coat, !HQ); skull.position.y = 0.26; head.add(skull);
  const muzzle = mesh(new THREE.SphereGeometry(0.15, S, S - 2), coat, !HQ); muzzle.position.y = 0.56; muzzle.scale.set(1, 0.8, 1.05); head.add(muzzle);
  if (blaze) { const b = mesh(new THREE.BoxGeometry(0.06, 0.45, 0.02), 0xffffff); b.position.set(0, 0.32, 0.165); b.rotation.x = -0.12; head.add(b); }
  for (const sx of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.035, 6, 4), 0x111111); eye.position.set(sx * 0.17, 0.12, 0.05); head.add(eye);
    const ear = mesh(new THREE.ConeGeometry(0.05, 0.17, 5), coat); ear.position.set(sx * 0.08, -0.04, -0.12); ear.rotation.x = -2.2; head.add(ear);
  }
  const tail = new THREE.Group(); tail.position.set(0, 1.62, -1.1); tail.rotation.x = -2.6; body.add(tail);
  const tm = mesh(new THREE.ConeGeometry(0.13, 0.95, 6), mane); tm.position.y = 0.45; tail.add(tm);
  // Sattel und Decke
  const pad = mesh(new THREE.BoxGeometry(0.86, 0.06, 0.8), 0x2d6cb5); pad.position.set(0, 1.84, 0.02); body.add(pad);
  const saddle = mesh(new THREE.BoxGeometry(0.62, 0.12, 0.58), 0x3b2416); saddle.position.set(0, 1.9, 0.02); body.add(saddle);
  // Beine: Oberschenkel-Gelenk, Knie, Huf
  const legs = [];
  const legPos = [[0.25, 0.72, 'LF'], [-0.25, 0.72, 'RF'], [0.25, -0.75, 'LH'], [-0.25, -0.75, 'RH']];
  for (const lp of legPos) {
    const hip = new THREE.Group(); hip.position.set(lp[0], 1.28, lp[1]); body.add(hip);
    const up = mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.55, 6), coat); up.position.y = -0.27; hip.add(up);
    const knee = new THREE.Group(); knee.position.y = -0.55; hip.add(knee);
    const low = mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.55, 6), coat); low.position.y = -0.27; knee.add(low);
    const sock = mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.14, 6), blaze ? 0xffffff : coat); sock.position.y = -0.5; knee.add(sock);
    const hoof = mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.1, 6), 0x2a2018); hoof.position.y = -0.6; knee.add(hoof);
    legs.push({ hip, knee, id: lp[2], front: lp[1] > 0 });
  }
  root.userData = { body, neck, head, tail, legs };
  return root;
}
function makeRider(shirt, helmet, child) {
  const s = child ? 0.82 : 1;
  const r = new THREE.Group(); r.scale.set(s, s, s);
  const legsG = new THREE.Group(); r.add(legsG);
  for (const sx of [-1, 1]) {
    const th = mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.5, 6), 0x2b3a55); th.position.set(sx * 0.27, -0.12, 0.12); th.rotation.x = 1.1; th.rotation.z = sx * 0.35; legsG.add(th);
    const sh = mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.48, 6), 0x2b3a55); sh.position.set(sx * 0.42, -0.42, 0.22); sh.rotation.z = sx * 0.12; legsG.add(sh);
    const boot = mesh(new THREE.BoxGeometry(0.12, 0.12, 0.24), 0x1d1712); boot.position.set(sx * 0.44, -0.68, 0.27); legsG.add(boot);
  }
  const hips = mesh(new THREE.SphereGeometry(0.22, 10, 8), 0x2b3a55); hips.scale.set(1.05, 0.75, 0.95); hips.position.y = 0.02; legsG.add(hips); // verbindet Beine und Oberkoerper
  const torso = new THREE.Group(); r.add(torso);
  const t = mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.62, 8), shirt); t.position.y = 0.32; torso.add(t);
  const head = mesh(new THREE.SphereGeometry(0.16, 10, 8), 0xf1c6a0, false); head.position.y = 0.8; torso.add(head);
  const helm = mesh(new THREE.SphereGeometry(0.175, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), helmet); helm.position.y = 0.84; torso.add(helm);
  const visor = mesh(new THREE.BoxGeometry(0.2, 0.03, 0.1), helmet); visor.position.set(0, 0.85, 0.17); torso.add(visor);
  const arms = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sx * 0.22, 0.56, 0); torso.add(sh);
    const a = mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.52, 6), shirt); a.position.y = -0.26; sh.add(a);
    const hand = mesh(new THREE.SphereGeometry(0.05, 6, 4), 0xf1c6a0); hand.position.y = -0.53; sh.add(hand);
    sh.rotation.x = -0.9; sh.rotation.z = sx * 0.12; arms.push(sh);
  }
  r.userData = { torso, arms };
  return r;
}
function team(coat, mane, blaze, shirt, helmet, child) {
  const horse = makeHorse(coat, mane, blaze), rider = makeRider(shirt, helmet, child);
  rider.position.set(0, 2.04, -0.02); horse.userData.body.add(rider);
  horse.userData.rider = rider; scene.add(horse); return bakeGroup(horse);
}
const player = team(0x8b5a2b, 0x2a1a10, true, 0xe2574c, 0x2d6cb5, true);

// Gangarten: Phasen der Beine (0..1)
const GAITS = {
  stand: { f: 0, amp: 0, ph: { LF: 0, RF: 0, LH: 0, RH: 0 }, bob: 0 },
  trab: { f: 2.0, amp: 0.55, ph: { LF: 0, RH: 0, RF: 0.5, LH: 0.5 }, bob: 0.08, pitch: 0 },
  galopp: { f: 2.3, amp: 0.8, ph: { LH: 0, RH: 0.12, LF: 0.4, RF: 0.52 }, bob: 0.14, pitch: 0.07 }
};
let frameDt = 1 / 60; // Dauer des letzten Bildes: Bewegungen sind bei 30 und 60 Bildern gleich schnell
const ease = k => 1 - Math.pow(1 - k, frameDt * 60);
function animateHorse(h, gaitName, t, air, duck, lean, armsUp, sound) {
  const u = h.userData, g = GAITS[gaitName];
  for (const leg of u.legs) {
    let a = 0, k = 0;
    if (air > 0) { a = leg.front ? -0.9 * air : 0.7 * air; k = leg.front ? 1.6 * air : -0.6 * air; }
    else if (g.f) { const p = (t * g.f + g.ph[leg.id]) * Math.PI * 2; a = Math.sin(p) * g.amp; k = Math.max(0, Math.sin(p + 1.3)) * (leg.front ? 1.1 : -0.9) * g.amp * 1.6; }
    leg.hip.rotation.x = a; leg.knee.rotation.x = k;
    // Hufschlag: Bein setzt auf (Schwung wechselt von vorn nach hinten)
    if (sound && g.f && air <= 0) { const v = Math.sin((t * g.f + g.ph[leg.id]) * Math.PI * 2); if (leg.prev > 0 && v <= 0) hoof(gaitName === 'galopp' ? 0.2 : 0.12); leg.prev = v; }
  }
  u.body.position.y = g.f && !air ? Math.abs(Math.sin(t * g.f * Math.PI * 2)) * g.bob : 0;
  u.body.rotation.x = air > 0 ? -0.25 * Math.sin(air * Math.PI) : g.pitch ? Math.sin(t * g.f * Math.PI * 2) * g.pitch : 0;
  u.duck = (u.duck || 0) + ((duck ? 1 : 0) - (u.duck || 0)) * ease(0.2); // Hals senkt sich weich nach vorn, der Reiter beugt sich darueber
  u.neck.rotation.x = 0.7 + (g.f ? Math.sin(t * g.f * Math.PI * 4) * 0.05 : 0) - (gaitName === 'stand' ? 0.15 : 0) + u.duck * 0.45;
  u.tail.rotation.z = Math.sin(t * 2.3) * 0.25;
  const r = u.rider.userData;
  r.torso.rotation.x += ((duck ? 0.95 : air > 0 ? 0.35 : 0.05) - r.torso.rotation.x) * ease(0.25);
  r.torso.rotation.z += (-lean * 0.32 - r.torso.rotation.z) * ease(0.15);
  for (const a of r.arms) a.rotation.x += ((armsUp ? -2.9 : duck ? -1.7 : -0.9) - a.rotation.x) * ease(0.2);
}
