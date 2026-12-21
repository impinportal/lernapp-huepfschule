'use strict';
/* Menue 5: Spielemenue auf dem Fernseher, Gestensteuerung, Start der Seite */
/* ---------- Spielemenü (Fernseher): koppelt das Handy einmal, Spiele laufen im Rahmen ---------- */
function hubMode() {
  show('hub');
  // Bühne auf den Bildschirm einpassen (mittig, Seitenverhältnis bleibt)
  const fit = () => { const st = $('stage'), k = Math.min(innerWidth / 1920, innerHeight / 1080), x = (innerWidth - 1920 * k) / 2, y = (innerHeight - 1080 * k) / 2; st.style.transform = st.style.webkitTransform = 'translate(' + x + 'px,' + y + 'px) scale(' + k + ')'; };
  fit(); addEventListener('resize', fit);
  const frame = $('gameFrame'), letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let conn = null, connected = false, lastMsg = 0;
  const toGame = m => { if (frame.style.display === 'block' && frame.contentWindow) frame.contentWindow.postMessage(m, '*'); };
  const setOk = ok => {
    connected = ok; $('hubPair').className = ok ? 'glass ok' : 'glass';
    $('conn2').className = ok ? 'ok' : ''; $('conn2').textContent = ok ? '\u25cf Handy-Kamera verbunden' : 'Handy nicht verbunden';
    $('hubTitle').textContent = ok ? 'Handy-Kamera verbunden \u2713' : 'Handy-Kamera verbinden';
    $('hubInfo').textContent = ok ? 'Stell dich so hin, dass du von Kopf bis Fu\u00df im Bild bist. Dann ein Spiel w\u00e4hlen.' : 'QR-Code mit dem Handy scannen oder Code eingeben';
    toGame({ k: 'hub', connected: ok });
    $('gestHint').style.display = ok ? 'block' : 'none';
  };
  const handle = m => { if (!m || m.k !== 'p') return; lastMsg = performance.now(); if (!connected) setOk(true); toGame(m); gesture(m); };
  /* Gestensteuerung: zur Seite lehnen = auswählen, beide Arme hoch halten = bestätigen
     (im Menü und auf den Start-/Ende-Bildschirmen der Spiele, nicht während des Spielens) */
  // Nur diese Kacheln sind im Menue. Abgeschaltet (Nutzerwunsch 20.12.2026): tGoal (Woerter-Torwart), tMagic (Zauberstab) - zum Einschalten hier eintragen
  const TILES = ['tRide', 'tMath', 'tPlane', 'tRobo', 'tLamp', 'tBlock'];
  // Kacheln auf der 1920 breiten Buehne verteilen: bis 5 Stueck 320 breit, bei mehr schmaler
  const tileW = TILES.length > 5 ? 280 : 320, tileGap = TILES.length > 5 ? 24 : 40, tileX = (1920 - TILES.length * tileW - (TILES.length - 1) * tileGap) / 2;
  TILES.forEach((id, i) => { const t = $(id); t.style.left = (tileX + i * (tileW + tileGap)) + 'px'; t.style.width = tileW + 'px'; if (tileW < 320) t.className += ' narrow'; t.style.display = 'block'; });
  let gPrevLean = 0, armsT = 0, armsBlock = false, gPrevT = 0;
  const targets = () => {
    if (frame.style.display !== 'block') return { doc: document, list: TILES.map(id => $(id)) };
    try {
      const d = frame.contentDocument, w = frame.contentWindow;
      for (const id of ['finish', 'start']) {
        const ov = d.getElementById(id);
        if (ov && w.getComputedStyle(ov).display !== 'none') return { doc: d, list: [].slice.call(ov.querySelectorAll('button')).filter(b => b.offsetParent !== null) };
      }
    } catch (e) {}
    return null;
  };
  const gesture = m => {
    const now = performance.now(), dt = Math.min(0.3, (now - (gPrevT || now)) / 1000); gPrevT = now;
    const T = m.s === 'ready' ? targets() : null;
    const lean = m.l || 0;
    if (T && T.list.length && lean !== gPrevLean && lean !== 0) {
      let i = T.list.indexOf(T.doc.activeElement); if (i < 0) i = 0;
      else i = (i + (lean > 0 ? -1 : 1) + T.list.length) % T.list.length;
      T.list[i].focus();
    }
    gPrevLean = lean;
    if (!m.a) armsBlock = false;
    if (T && T.list.length && m.a && !armsBlock) {
      armsT += dt;
      if (armsT >= 1.1) {
        armsT = 0; armsBlock = true;
        const el = T.list.indexOf(T.doc.activeElement) >= 0 ? T.doc.activeElement : T.list[0];
        el.click();
      }
    } else armsT = 0;
    $('gest').style.display = armsT > 0.08 ? 'block' : 'none';
    $('gestArc').setAttribute('stroke-dashoffset', String(264 * (1 - Math.min(1, armsT / 1.1))));
  };
  const code = Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
  $('hubCode').textContent = code;
  const rtc = rtcOk(), url = location.origin + '/?r=' + code + (rtc ? '' : '&t=m');
  try { const q = qrcode(0, 'M'); q.addData(url); q.make(); $('hubQr').innerHTML = q.createSvgTag(4, 0); } catch (e) { $('hubQr').textContent = url; }
  if (!rtc) conn = mqttLink(code, 'tv', handle, () => {});
  else {
    const open = () => {
      const peer = new Peer(PREFIX + code, { debug: 1 });
      peer.on('error', e => { if (e.type === 'unavailable-id') { peer.destroy(); setTimeout(open, 2000); } });
      peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed) peer.reconnect(); }, 2000));
      peer.on('connection', c => { if (conn) conn.close(); conn = c; c.on('data', handle); c.on('close', () => setOk(false)); });
    };
    open();
  }
  setInterval(() => {
    if (conn && conn.open) conn.send({ k: 'ping', t: performance.now() });
    if (connected && performance.now() - lastMsg > 4000) setOk(false);
  }, 1000);
  const play = (file, tile) => {
    frame.dataset.tile = tile; frame.src = file + '?hub=1'; frame.style.display = 'block';
    frame.onload = () => { try { frame.contentWindow.focus(); } catch (e) {} };
  };
  addEventListener('message', e => {
    const m = e.data; if (!m) return;
    if (m.k === 'exit') { frame.style.display = 'none'; frame.src = 'about:blank'; setTimeout(() => $(frame.dataset.tile || 'tRide').focus(), 100); }
    else if (m.k === 'hello') toGame({ k: 'hub', connected });
  });
  let heroImg = null, heroTop = true;
  TILES.forEach(id => { const s = $(id).getAttribute('data-img'); if (s) new Image().src = s; }); // vorladen, damit nichts aufblitzt
  const hero = t => {
    $('heroKicker').innerHTML = t.getAttribute('data-kicker'); $('heroTitle').innerHTML = t.getAttribute('data-title'); $('heroDesc').innerHTML = t.getAttribute('data-desc');
    $('heroSkills').innerHTML = '<b>Trainiert</b>' + (t.getAttribute('data-skills') || '').split('|').filter(Boolean).map(s => '<span>' + s + '</span>').join('');
    // Hintergrundbild des Spiels: zwei Ebenen, die ineinander ueberblenden
    const img = t.getAttribute('data-img') || ''; if (img === heroImg) return; heroImg = img;
    heroTop = !heroTop;
    $(heroTop ? 'heroBg2' : 'heroBg').style.backgroundImage = img ? 'url(' + img + ')' : 'none';
    $('heroBg2').style.opacity = heroTop ? 1 : 0;
  };
  TILES.forEach(id => { $(id).addEventListener('focus', () => hero($(id))); $(id).addEventListener('mouseenter', () => hero($(id))); });
  hero($('tRide'));
  $('tRide').onclick = () => play('ausritt.html', 'tRide');
  $('tMath').onclick = () => play('zahlen.html', 'tMath');
  $('tGoal').onclick = () => play('torwart.html', 'tGoal');
  $('tMagic').onclick = () => play('zauber.html', 'tMagic');
  $('tPlane').onclick = () => play('flugzeug.html', 'tPlane');
  $('tRobo').onclick = () => play('roboter.html', 'tRobo');
  $('tLamp').onclick = () => play('lampen.html', 'tLamp');
  $('tBlock').onclick = () => play('kloetze.html', 'tBlock');
  $('hubPhone').onclick = () => phoneMode('');
  addEventListener('keydown', e => {
    if (frame.style.display === 'block') return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    let i = TILES.indexOf(document.activeElement && document.activeElement.id);
    i = i < 0 ? 0 : (i + (e.key === 'ArrowLeft' ? -1 : 1) + TILES.length) % TILES.length;
    $(TILES[i]).focus(); e.preventDefault();
  });
  setTimeout(() => $('tRide').focus(), 200);
}

window.huepfReady = true;
$('bTv').onclick = tvMode;
$('bPhone').onclick = () => phoneMode('');
$('bSolo').onclick = soloMode;
$('bRide').onclick = () => { location.href = 'ausritt.html'; };
if (params.get('r')) phoneMode(params.get('r'), params.get('t') === 'm');
else if (params.has('tv') || location.hash === '#tv') tvMode();
else if (params.has('solo') || location.hash === '#solo') soloMode();
else if (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) && !/SmartTV|Tizen|Web0S|webOS|AFT|BRAVIA/i.test(navigator.userAgent)) phoneMode('');
else hubMode();
