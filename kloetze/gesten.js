'use strict';
/* Kloetzchen-Turm 2: Bewegungen in Befehle uebersetzen (auch in Node testbar)
   Zur Seite lehnen = Stein wandert (das Handy meldet lean: +1 = zur Seite des Kindes nach links, erscheint links). Beide Arme hoch = einmal drehen.
   Frueher drehte ein Lenkrad und ein Arm schob: das kam durcheinander (Nutzer-Test 21.12.2026) */
(function () {
const K = window.K = window.K || {};
const T = K.GESTE = {
  moveHold: 0.12, moveFirst: 0.5, moveRepeat: 0.45, // Sekunden: kurzes Wackeln zaehlt nicht, gehaltenes Lehnen wiederholt
  armsHold: 0.1, armsOff: 0.2, // Arme so lange oben = drehen; so lange unten, bevor erneut gedreht werden kann
  armsQuiet: 0.4, // waehrend und kurz nach Arme hoch wird Lehnen nicht beachtet
  jumpPause: 0.5
};
function body(p) {
  const ls = p[11], rs = p[12]; if (!ls || !rs) return null;
  const cx = (ls[0] + rs[0]) / 2, cy = (ls[1] + rs[1]) / 2;
  let t = p[23] && p[24] ? (p[23][1] + p[24][1]) / 2 - cy : Math.abs(ls[0] - rs[0]) * 1.5;
  if (!(t > 0.04)) t = Math.max(0.04, Math.abs(ls[0] - rs[0]) * 1.5);
  return { cx, cy, t };
}
K.body = body;
// Aus der Haltung werden einzelne Befehle: 'L', 'R', 'CW', 'CCW'. Kurzes Zittern zaehlt nicht, gehaltener Arm wiederholt
K.control = function () {
  const c = { mv: 0, mvT: 0, nextAt: 0, armsT: 0, armsOn: false, offT: 1, quiet: 0, jumpPrev: false, jumpCD: 0 };
  // inp: { lean, arms, jump } vom Handy; Rueckgabe: Liste aus 'L', 'R', 'CW'
  c.feed = function (inp, dt) {
    const ev = [];
    if (inp.arms) c.quiet = T.armsQuiet; else c.quiet -= dt;
    const mv = c.quiet > 0 ? 0 : inp.lean > 0 ? -1 : inp.lean < 0 ? 1 : 0;
    if (mv !== c.mv) { c.mv = mv; c.mvT = 0; c.nextAt = T.moveHold; }
    else if (mv) { c.mvT += dt; if (c.mvT >= c.nextAt) { ev.push(mv > 0 ? 'R' : 'L'); c.nextAt += c.nextAt === T.moveHold ? T.moveFirst : T.moveRepeat; } }
    if (inp.arms) { c.offT = 0; c.armsT += dt; if (!c.armsOn && c.armsT >= T.armsHold) { ev.push('CW'); c.armsOn = true; } }
    else { c.armsT = 0; c.offT += dt; if (c.offT >= T.armsOff) c.armsOn = false; }
    c.jumpCD -= dt;
    if (inp.jump && !c.jumpPrev && c.jumpCD <= 0) { ev.push('CW'); c.jumpCD = T.jumpPause; }
    c.jumpPrev = !!inp.jump;
    return ev;
  };
  return c;
};
})();
