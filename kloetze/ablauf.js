'use strict';
/* Kloetzchen-Turm 3: Ablauf (Probierrunde, Spiel, volle Reihen, Ziel), Steuerung mit Armen und Fernbedienung, Lola */
(function () {
const K = window.K, S = Spiel, $ = S.$;
const GOAL = K.GOAL = 10, LOCK = 0.8, SOFT = 0.05, TIDY = 7;
const params = new URLSearchParams(location.search);
S.clips('k-');
const st = K.st = { phase: 'wait', t: 0, g: K.newGame(), fallT: 0, lockT: 0, resets: 0, rows: [], step: 0, stepT: 0, rot: 0, rotDir: 1, newT: 9, label: '', soft: false, keys: [] };
if (params.has('reihen')) st.g.lines = Math.min(GOAL - 1, +params.get('reihen') || 0); // Test: ?reihen=9 kurz vor dem Ziel
const ctl = K.control();
const LEARN = [
  { want: 'R', key: 'k-lehn-rechts', text: 'Lehn dich nach rechts! Dann wandert der Stein nach rechts.', show: 'Nach rechts lehnen' },
  { want: 'L', key: 'k-lehn-links', text: 'Jetzt nach links lehnen! Dann wandert er nach links.', show: 'Nach links lehnen' },
  { want: 'CW', key: 'k-arme-drehen', text: 'Heb beide Arme hoch! Dann dreht sich der Stein.', show: 'Beide Arme hoch' }
];
K.LEARN = LEARN;
S.ui({
  title: 'Klötzchen-Turm',
  desc: 'Lehn dich zur Seite, dann wandert das Klötzchen. Heb beide Arme hoch, dann dreht es sich.<br>Mit jeder vollen Reihe wächst dein Turm – bei ' + GOAL + ' Reihen weht die Fahne!',
  keysHint: 'Fernbedienung',
  onStart: () => {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); // OK auf der Fernbedienung soll keinen Knopf druecken
    st.phase = 'intro'; st.t = 0; K.redraw();
    S.say('Hallo! Wir bauen zusammen einen Turm aus Klötzchen. Zuerst üben wir die Bewegungen.', ['k-hallo']);
  }
});
$('score').style.display = 'none'; // statt Punkten waechst der Turm
(function () { const s = document.createElement('style'); s.textContent = '#bubble{left:auto;right:2%;bottom:3%;max-width:30%;font-size:24px;-webkit-transform:none;transform:none;text-align:left}'; document.head.appendChild(s); })(); // Sprechblase rechts unten: verdeckt nie das Spielfeld

/* ---------- Fernbedienung / Tastatur ---------- */
addEventListener('keydown', e => {
  if (!S.started || S.ended) return;
  const k = e.key, cmd = k === 'ArrowLeft' ? 'L' : k === 'ArrowRight' ? 'R' : k === 'ArrowUp' ? (e.repeat ? '' : 'CW') : (k === 'Enter' || k === ' ') && !e.repeat ? 'DROP' : '';
  if (k === 'ArrowDown' || cmd) e.preventDefault();
  if (!S.keysMode && (cmd || k === 'ArrowDown')) { S.keysMode = true; $('conn').textContent = 'Fernbedienung'; K.redraw(); } // Fernbedienung benutzt: Kamera ruht
  if (cmd) st.keys.push(cmd);
});

/* ---------- Stein bewegen ---------- */
function act(cmd) {
  const g = st.g; if (!g.piece) return false;
  let ok = false;
  if (cmd === 'L' || cmd === 'R') { ok = K.move(g, cmd === 'L' ? -1 : 1); if (ok) S.sfx.tick(cmd === 'L' ? 79 : 84); }
  else if (cmd === 'CW' || cmd === 'CCW') { ok = K.rotate(g, cmd === 'CW' ? 1 : -1); if (ok) { st.rot = 0.4; st.rotDir = cmd === 'CW' ? 1 : -1; S.sfx.tick(91); } }
  else if (cmd === 'DROP' && st.phase === 'play') { g.piece.y = K.ghostY(g); st.lockT = LOCK; ok = true; }
  if (ok && cmd !== 'DROP' && st.lockT > 0 && st.resets < 12) { st.lockT = 0; st.resets++; } // nach dem Aufsetzen darf man noch kurz schieben
  return ok;
}
function spawn() {
  st.fallT = 0; st.lockT = 0; st.resets = 0;
  if (K.spawn(st.g)) return true;
  st.g.piece = null; st.phase = 'tidy'; st.t = 0; S.sfx.whoosh();
  S.say('Oh, das Feld ist voll! Ich räume ein bisschen auf.', ['k-voll'], true);
  return false;
}
function sayStep() { const s = LEARN[st.step]; st.stepT = 0; S.say(s.text, [s.key], true); }
function startPlay(key, text) { st.phase = 'go'; st.t = 0; S.say(text, [key]); }
let praiseN = 0;
function praise(n) {
  const left = GOAL - st.g.lines, keys = [], text = [];
  if (n >= 2) { keys.push(['', '', 'k-doppel', 'k-dreifach', 'k-vierfach'][n]); text.push(n === 2 ? 'Wow, zwei Reihen auf einmal!' : n === 3 ? 'Drei Reihen auf einmal, super!' : 'Vier Reihen auf einmal! Unglaublich!'); }
  else { const v = praiseN++ % 3; keys.push('k-reihe' + (v + 1)); text.push(['Super, eine ganze Reihe!', 'Prima, noch eine Reihe!', 'Klasse gebaut!'][v]); }
  if (left === 5) { keys.push('k-halb'); text.push('Schon die Hälfte! Dein Turm wird richtig hoch.'); }
  else if (left > 0 && left < 5) { keys.push('k-noch-' + left); text.push(left === 1 ? 'Nur noch eine Reihe bis zur Fahne!' : 'Noch ' + ['', '', 'zwei', 'drei', 'vier'][left] + ' Reihen!'); }
  S.say(text.join(' '), keys);
}

/* ---------- Schritt ---------- */
K.step = function (dt) {
  st.rot = Math.max(0, st.rot - dt); st.newT += dt;
  if (!S.started || S.ended) return;
  const camera = !S.keysMode;
  if (camera && !S.ready()) { st.keys.length = 0; return; } // Kind nicht im Bild: alles wartet
  const inp = S.input;
  let cmds = camera ? ctl.feed({ lean: inp.lean, arms: inp.arms, jump: inp.jump }, dt) : [];
  cmds = cmds.concat(st.keys); st.keys.length = 0;
  st.soft = camera ? !!S.input.duck : !!S.keys.ArrowDown;
  st.label = !camera ? '' : inp.arms ? 'Beide Arme hoch' : inp.duck ? 'Hocke' : inp.jump ? 'Sprung' : inp.lean > 0 ? 'Nach links gelehnt' : inp.lean < 0 ? 'Nach rechts gelehnt' : '';
  st.t += dt;
  const g = st.g;
  if (st.phase === 'intro') {
    if (st.t > 0.6 && !S.voiceBusy()) {
      spawn();
      if (!camera) startPlay('k-los-tasten', 'Los geht\'s! Mit den Pfeiltasten schiebst und drehst du die Klötzchen.');
      else { st.phase = 'learn'; st.step = 0; sayStep(); }
    }
    return;
  }
  if (st.phase === 'learn') {
    if (!camera) { startPlay('k-los-tasten', 'Los geht\'s! Mit den Pfeiltasten schiebst und drehst du die Klötzchen.'); return; }
    st.stepT += dt;
    const want = LEARN[st.step].want;
    cmds.forEach(c => { act(c); if (st.stepOk === undefined && c === want) st.stepOk = 0; });
    if (st.stepOk !== undefined) {
      if (st.stepOk === 0) { S.sfx.good(); S.say('Genau so!', ['k-ueb-gut']); K.cheer(); }
      st.stepOk += dt;
      if (st.stepOk > 1.1 && !S.voiceBusy()) {
        st.stepOk = undefined; st.step++;
        if (st.step < LEARN.length) sayStep();
        else startPlay('k-los', 'Und wenn du in die Hocke gehst, fällt der Stein schneller. Los geht\'s!');
      }
    } else if (st.stepT > 20) startPlay('k-anfangen', 'Macht nichts, wir fangen einfach an!'); // Erkennung klappt nicht: nicht haengen bleiben
    return;
  }
  if (st.phase === 'go') { cmds.forEach(act); if (st.t > 1.2) { st.phase = 'play'; if (!g.piece) spawn(); } return; }
  if (st.phase === 'clear') {
    if (st.t > 0.5) {
      const n = st.rows.length; K.clearRows(g, st.rows); st.rows = []; st.newT = 0;
      if (g.lines >= GOAL) { st.phase = 'done'; st.t = 0; S.sfx.fanfare(); S.say('Geschafft! Dein Turm ist fertig. Super gebaut!', ['k-ende'], true); K.cheer(true); return; }
      praise(n); st.phase = 'play'; spawn();
    }
    return;
  }
  if (st.phase === 'tidy') { if (st.t > 1.1) { K.tidy(g, TIDY); st.phase = 'play'; K.cheer(); spawn(); } return; }
  if (st.phase === 'done') { if (st.t > 2.6 && !S.ended) S.finish('Turm fertig!', 'Du hast <b>' + GOAL + ' Reihen</b> gebaut. Die Fahne weht!'); return; }
  if (st.phase !== 'play' || !g.piece) return;
  cmds.forEach(act);
  if (!g.piece) return;
  const speed = st.soft ? SOFT : Math.max(0.75, 1.2 - 0.045 * g.lines);
  if (K.fits(g, g.piece.m, g.piece.x, g.piece.y + 1)) {
    st.lockT = 0; st.fallT += dt;
    while (st.fallT >= speed && K.move(g, 0, 1)) st.fallT -= speed;
  } else {
    st.fallT = 0; st.lockT += st.soft ? dt * 3 : dt;
    if (st.lockT >= LOCK) {
      const r = K.lock(g); S.sfx.tick(60);
      if (r.rows.length) { st.rows = r.rows; st.phase = 'clear'; st.t = 0; S.sfx.good(); K.cheer(false, r.rows); }
      else if (r.over) { st.phase = 'tidy'; st.t = 0; S.sfx.whoosh(); S.say('Oh, das Feld ist voll! Ich räume ein bisschen auf.', ['k-voll'], true); }
      else spawn();
    }
  }
};
})();
