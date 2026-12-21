'use strict';
/* Ausritt 6: Spielablauf, Wertung, Kamera, Bildschleife (startet das Spiel) */
/* ================= Spiellogik ================= */
let started = false, s = params.has('s') ? +params.get('s') : -20, lat = 0, nRight = 0, nWrong = 0, finished = false, startT = 0, gallop = false, lastToggle = 0, jumpReady = false, prevJump = false, prevArms = false;
let holdFor = null, lastHint = 0, animT = 0;
const wordId = w => w.toLowerCase().replace('\u00e4', 'ae').replace('\u00f6', 'oe');
// Galopp an/aus: unterbricht nur, solange keine Aufgabe angesagt ist
let tipDone = false;
function sayGait() {
  const ev = nextEvent(), busy = ev && (ev.asked || ev.warned), mode = busy ? 'idle' : true;
  if (!gallop) { say('Brrr, wieder Trab.', ['r-trab'], mode); return; }
  const tip = !tipDone && !busy && (!ev || ev.s - s - ANNOUNCE > 12);
  if (tip) tipDone = true;
  say(tip ? 'Hui, Galopp! Heb die Arme noch mal, dann trabt es wieder.' : 'Hui, Galopp!', [tip ? 'r-galopp-tipp' : 'r-galopp'], mode);
}
const nextEvent = () => events.find(e => !e.done && e.s > s - 3);
function begin() {
  started = true; startT = performance.now(); $('start').style.display = 'none';
  setTimeout(() => { $('legend').style.display = 'none'; }, 12000);
  soundOn = true;
  audioInit();
  say('Hallo! Los geht\'s! Heb einmal die Arme, dann galoppiert dein Pferd.', ['r-hallo']);
}
$('bGo').onclick = begin;
$('bAgain').onclick = () => location.reload();
$('bFinBack').onclick = () => $('bBack').click();
function score(ok) { if (ok) nRight++; else nWrong++; $('nRight').textContent = nRight; $('nWrong').textContent = nWrong; }
$('bBack').onclick = () => { if (HUB) parent.postMessage({ k: 'exit' }, '*'); else location.href = '/'; };
$('bKeys').onclick = () => { keysMode = true; connected = true; $('conn').textContent = 'Tastatur'; $('legend').innerHTML = '← → lehnen · ↑ springen · ↓ ducken · OK/Enter = Galopp an/aus'; begin(); };
setTimeout(() => $('bGo').focus(), 300);

// Anzeigen nur anfassen, wenn sich etwas aendert: jedes Schreiben kostet den Browser einen neuen Aufbau
const shown = {};
function setText(id, t) { if (shown[id] !== t) { shown[id] = t; $(id).textContent = t; } }
function setShow(id, v) { if (shown[id + '#'] !== v) { shown[id + '#'] = v; $(id).style.display = v; } }
function step(dt, now) {
  if (keysMode) readKeys();
  const ready = input.state === 'ready';
  // Hinweise zur Kamera
  if (started && !ready) { setShow('banner', 'block'); setText('banner', input.state === 'calib' ? 'Steh still … ' + Math.round(input.progress * 100) + ' %' : input.state === 'lost' ? 'Ich sehe dich nicht – geh zurück ins Bild' : 'Stell dich ganz ins Bild der Handy-Kamera'); }
  else setShow('banner', 'none');

  const jumpEdge = input.jump && !prevJump; prevJump = input.jump;
  const armsEdge = input.arms && !prevArms; prevArms = input.arms;
  if (armsEdge && started && now - lastToggle > 1200) { lastToggle = now; gallop = !gallop; sayGait(); }
  let speed = !started || !ready ? 0 : gallop ? 8.2 : 5.2;

  if (finished) speed = 0;
  // Ansage: erst das Lob ausreden lassen, außer es wird knapp
  const urg = d => d / Math.max(1, speed) < 4.2 ? true : 'soft';
  const ev = nextEvent();
  holdFor = null;
  if (ev && started && !finished) {
    const d = ev.s - s;
    if (ev.type === 'log') {
      if (d < ANNOUNCE && !ev.warned) { ev.warned = true; say('Achtung, ein Baumstamm! Spring gleich hoch!', ['r-stamm'], urg(d)); }
      if (!ev.cued && !ev.jumped && d < speed * 1.2 + 2 && d > 1 && !speaking) { ev.cued = true; say('Spring!', ['r-spring'], 'idle'); }
      if (jumpEdge && d < 24 && d > -2 && !ev.jumped) { ev.jumped = true; }
    } else if (ev.type === 'branch') {
      if (d < ANNOUNCE && !ev.warned) { ev.warned = true; say('Achtung, ein tiefer Ast! Duck dich gleich!', ['r-ast'], urg(d)); }
      if (!ev.cued && !input.duck && d < speed * 1.3 && d > 1 && !speaking) { ev.cued = true; say('Duck dich!', ['r-duck'], 'idle'); }
      if (input.duck && d < 5 && d > -1.5) ev.ducked = true;
    } else if (ev.type === 'question') {
      const id = ev.q[3] || wordId(ev.q[1]);
      const long = ev.q[3] ? 'Reite durchs richtige Tor! ' + ev.q[0] : 'Reite durchs Tor mit ' + (id === 'maehne' ? 'der ' : 'dem ') + ev.q[1] + '!';
      if (d < ANNOUNCE && !ev.asked) { ev.asked = true; say(long, [(gallop ? 'r-kurz-' : 'r-tor-') + id], urg(d)); } // im Galopp ist nur Zeit fuer die kurze Frage
      if (d < Math.max(14, (gallop ? 8.2 : 5.2) * 2.6) && !gallop && d > speed * 1.8 && !ev.repeated && !speaking && Math.abs(lat) < 0.9) { ev.repeated = true; playSeq(['r-kurz-' + id], 'idle'); }
      setShow('task', d < ANNOUNCE ? 'block' : 'none'); setText('task', ev.q[0]);
    }
  }
  if (!ev || ev.type !== 'question' || ev.s - s >= ANNOUNCE) setShow('task', 'none');

  const prevS = s;
  s += speed * dt;
  for (const e of events) {
    if (e.done || prevS >= e.s || s < e.s) continue;
    if (e.type === 'question') {
      const side = lat > 1.3 ? 1 : lat < -1.3 ? -1 : 0;
      if (side === e.correct) { score(true); celebrate(e.s, side); say('Richtig, ' + e.q[1] + '!', ['r-ja-' + wordId(e.q[1])]); }
      else { score(false); say((side === 0 ? 'Reite durch ein Tor! ' : 'Fast! ') + 'Richtig war ' + e.q[1] + '.', [side === 0 ? 'r-keintor' : 'r-fast', 'r-war-' + wordId(e.q[1])]); }
      e.done = true;
    }
  }
  for (const e of events) if (!e.done && (e.type === 'log' || e.type === 'branch') && s > e.s + 1.5) {
    e.done = true;
    if (e.type === 'log') { score(!!e.jumped); const v = nRight % 2; say(e.jumped ? ['Super gesprungen!', 'Toll, was f\u00fcr ein Sprung!'][v] : 'Beim n\u00e4chsten Baumstamm spring mit hoch!', [e.jumped ? 'r-sprung-gut' + (v + 1) : 'r-sprung-tipp']); }
    else { score(!!e.ducked); const v = nRight % 2; say(e.ducked ? ['Gut geduckt!', 'Prima, sch\u00f6n tief geduckt!'][v] : 'Beim n\u00e4chsten Ast duck dich ganz tief!', [e.ducked ? 'r-duck-gut' + (v + 1) : 'r-duck-tipp']); }
  }
  if (!finished && s > L - 12) {
    finished = true;
    const min = Math.max(1, Math.round((performance.now() - startT) / 60000));
    $('finText').innerHTML = 'Richtig: <b>' + nRight + '</b> &middot; Falsch: <b>' + nWrong + '</b><br>Dauer: etwa ' + min + ' Minute' + (min > 1 ? 'n' : '');
    $('finish').style.display = 'flex'; setTimeout(() => $('bAgain').focus(), 200);
    for (let i = 0; i < 4; i++) setTimeout(() => { const hp = player.position; firework(hp.x + (Math.random() - 0.5) * 8, hp.y + 6 + Math.random() * 2, hp.z + (Math.random() - 0.5) * 8); chime(); }, i * 450);
    say('Ausritt geschafft! Toll gemacht!', ['r-ende']);
  }

  lat += ((ready && started ? input.lean * GATE_LAT : 0) - lat) * Math.min(1, dt * 2.2);
  setText('speed', speed === 0 ? (holdFor ? 'Warte …' : 'Stopp') : speed > 7 ? 'Galopp' : 'Trab');
  if (bubbleT && now > bubbleT) { $('bubble').style.display = 'none'; bubbleT = 0; }
  return speed;
}

// Sprunghöhe über einem Baumstamm abhängig von der Position
function airAt(sv) {
  for (const e of events) if (e.type === 'log') { const d = sv - (e.s - 2.8); if (d > 0 && d < 5.6) return Math.sin(d / 5.6 * Math.PI); }
  return 0;
}
function place(h, sv, lateral, speed, t, lean, duck, arms) {
  const p = pathAt(sv), x = p.x + p.lx * lateral, z = p.z + p.lz * lateral, air = airAt(sv);
  h.position.set(x, H(x, z) + air * 1.15, z);
  h.rotation.y = Math.atan2(p.tx, p.tz) + lean * 0.12;
  animateHorse(h, speed === 0 ? 'stand' : speed > 7 ? 'galopp' : 'trab', t, air, duck, lean, arms, h === player);
  return p;
}
const camPos = new THREE.Vector3(0, 10, 60), camLook = new THREE.Vector3();
let prev = performance.now(), lastAir = 0;
$('load').style.display = 'none';
function frame(now) {
  requestAnimationFrame(frame);
  if (!tempoTick(now)) return;
  const dt = Math.max(0, Math.min(0.1, (now - prev) / 1000)); prev = now; frameDt = dt;
  const speed = step(dt, now);
  animT += dt * (speed === 0 ? 0 : speed > 7 ? 1.15 : 1);
  const leanV = lat / GATE_LAT;
  let nearBranch = false; for (const e of events) if (e.type === 'branch' && Math.abs(e.s - s) < 3.2) nearBranch = true;
  const p = place(player, s, lat, speed, animT, leanV, input.duck || nearBranch, input.arms && !nearBranch);
  updateFireworks(dt);
  const airNow = airAt(s); if (lastAir > 0 && airNow === 0) { hoof(0.28); setTimeout(() => hoof(0.24), 90); } lastAir = airNow;
  // Kamera: dritte Person, hinter und über dem Pferd
  const hp = player.position;
  const want = new THREE.Vector3(hp.x - p.tx * 8.5 + p.lx * lat * 0.25, hp.y + 4.3, hp.z - p.tz * 8.5 + p.lz * lat * 0.25);
  camPos.lerp(want, Math.min(1, dt * 3));
  camLook.lerp(new THREE.Vector3(hp.x + p.tx * 5, hp.y + 1.6, hp.z + p.tz * 5), Math.min(1, dt * 4));
  camera.position.copy(camPos); camera.lookAt(camLook);
  if (Q.shadows) { sun.position.set(hp.x + 40, hp.y + 70, hp.z + 30); sun.target.position.copy(hp); }
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
