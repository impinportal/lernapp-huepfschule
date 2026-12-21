'use strict';
/* Menue 3: Ansicht auf dem Handy (Kamera-Modus) */
/* ---------- Handy-Modus ---------- */
function phoneMode(code, viaMqtt) {
  show('phone');
  const st = $('pStatus');
  let conn = null, peer = null, det = null, lastSend = 0, lastKey = '';
  const setStatus = t => st.textContent = t;
  const connectMqtt = c => {
    if (conn) conn.close();
    let seenTv = false;
    setStatus('Verbinde mit Fernseher ' + c + ' (Ersatzweg) …');
    conn = mqttLink(c, 'phone', m => {
      if (m && m.k === 'ping') {
        conn.send({ k: 'pong', t: m.t });
        if (!seenTv) { seenTv = true; setStatus('Verbunden mit Fernseher ' + c + ' (Ersatzweg)'); $('joinBox').style.display = 'none'; }
      }
    }, s => { if (s === 'open' && !seenTv) setStatus('Warte auf Fernseher ' + c + ' …'); else if (s !== 'open') setStatus('Verbindung unterbrochen, versuche erneut …'); });
  };
  const connect = (c, forceMqtt) => {
    c = (c || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (c.length !== 4) { setStatus('Bitte den 4-stelligen Code vom Fernseher eingeben.'); return; }
    $('joinCode').value = c;
    if (forceMqtt || !rtcOk()) { connectMqtt(c); return; }
    if (conn) conn.close();
    const go = () => {
      setStatus('Verbinde mit Fernseher ' + c + ' …');
      conn = peer.connect(PREFIX + c, { reliable: false, serialization: 'json' });
      conn.on('open', () => { setStatus('Verbunden mit Fernseher ' + c); $('joinBox').style.display = 'none'; });
      conn.on('data', m => { if (m && m.k === 'ping') conn.send({ k: 'pong', t: m.t }); });
      conn.on('close', () => { setStatus('Verbindung getrennt. Code erneut eingeben.'); $('joinBox').style.display = ''; });
      conn.on('error', e => setStatus('Fehler: ' + e.type));
    };
    if (!peer) {
      peer = new Peer({ debug: 1 });
      peer.on('open', go);
      // Fernseher nicht per WebRTC erreichbar: vermutlich nutzt er den Ersatzweg
      peer.on('error', e => { if (e.type === 'peer-unavailable') connectMqtt($('joinCode').value); else setStatus('Fehler: ' + e.type); });
      peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed) peer.reconnect(); }, 2000));
    } else if (peer.open) go(); else peer.once('open', go);
  };
  $('bJoin').onclick = () => connect($('joinCode').value);
  $('joinCode').onkeydown = e => { if (e.key === 'Enter') connect($('joinCode').value); };
  const sync = () => { if (det) { det.jumpT = +$('rJump').value; det.duckT = +$('rDuck').value; } $('vJump').textContent = $('rJump').value; $('vDuck').textContent = $('rDuck').value; };
  try { const s = JSON.parse(localStorage.getItem('huepf-sens') || 'null'); if (s) { $('rJump').value = s.j; $('rDuck').value = s.d; } } catch (e) {}
  for (const r of ['rJump', 'rDuck']) $(r).oninput = () => { sync(); try { localStorage.setItem('huepf-sens', JSON.stringify({ j: $('rJump').value, d: $('rDuck').value })); } catch (e) {} };
  sync();
  $('bCal').onclick = () => det && det.reset();
  $('bCam').onclick = async () => { facing = facing === 'user' ? 'environment' : 'user'; try { await startCamera($('vid'), $('view')); det && det.reset(); } catch (e) { setStatus('Kamera-Fehler: ' + e.message); } };
  try { if (navigator.wakeLock) navigator.wakeLock.request('screen'); } catch (e) {}
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { try { if (navigator.wakeLock) navigator.wakeLock.request('screen'); } catch (e) {} } });

  $('bFlip').onclick = () => { if (!det) return; det.flip = !det.flip; try { localStorage.setItem('huepf-flip', det.flip ? '1' : '0'); } catch (e) {} setStatus('Links und Rechts ' + (det.flip ? 'getauscht' : 'normal')); };

  // QR-Code-Scanner: kurz auf die Rückkamera wechseln, Code lesen, zurück zur Frontkamera
  let scanning = false;
  const loadJsQR = () => new Promise((ok, fail) => {
    if (window.jsQR) return ok();
    const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'; sc.onload = ok; sc.onerror = fail; document.head.appendChild(sc);
  });
  const stopScan = async () => { scanning = false; $('bScan').textContent = 'QR-Code am Fernseher scannen'; facing = 'user'; try { await startCamera($('vid'), $('view')); } catch (e) {} if (det) det.reset(); };
  $('bScan').onclick = async () => {
    if (scanning) { stopScan(); return; }
    scanning = true; $('bScan').textContent = 'Scannen abbrechen';
    setStatus('Halte die Kamera auf den QR-Code am Fernseher …');
    let bd = null;
    try { if ('BarcodeDetector' in window) bd = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) {}
    if (!bd) { try { await loadJsQR(); } catch (e) { setStatus('Scanner konnte nicht geladen werden. Bitte Code eintippen.'); stopScan(); return; } }
    facing = 'environment';
    try { await startCamera($('vid'), $('view')); } catch (e) { setStatus('Kamera-Fehler: ' + e.message); stopScan(); return; }
    const v = $('vid'), cv = document.createElement('canvas'), cx = cv.getContext('2d');
    const tick = async () => {
      if (!scanning) return;
      let text = null;
      try {
        if (bd) { const r = await bd.detect(v); if (r.length) text = r[0].rawValue; }
        else if (v.videoWidth) {
          cv.width = v.videoWidth; cv.height = v.videoHeight; cx.drawImage(v, 0, 0);
          const img = cx.getImageData(0, 0, cv.width, cv.height), q = window.jsQR(img.data, img.width, img.height);
          if (q) text = q.data;
        }
      } catch (e) {}
      if (!text) { setTimeout(tick, 200); return; }
      let code = '', viaM = false;
      try { const u = new URL(text); code = u.searchParams.get('r') || ''; viaM = u.searchParams.get('t') === 'm'; } catch (e) { code = text; }
      code = code.toUpperCase().replace(/[^A-Z]/g, '');
      if (code.length !== 4) { setStatus('Das ist kein Hüpfschule-Code. Weiter suchen …'); setTimeout(tick, 600); return; }
      if (navigator.vibrate) navigator.vibrate(80);
      await stopScan();
      connect(code, viaM);
    };
    tick();
  };

  runSensor({
    video: $('vid'), overlay: $('over'), view: $('view'),
    status: t => $('state').textContent = t,
    onFrame: ({ det: d, pts, fps }) => {
      $('state').textContent = stateText(d) + '  ·  ' + fps + ' fps';
      $('fJump').classList.toggle('on', d.jump);
      $('fDuck').classList.toggle('on', d.duck);
      $('fLeft').classList.toggle('on', d.lean === 1);
      $('fRight').classList.toggle('on', d.lean === -1);
      $('fArms').classList.toggle('on', d.arms);
      if (conn && conn.open) {
        // Ersatzweg: nur bei Änderung oder höchstens 10-mal pro Sekunde senden
        const key = (d.jump ? 1 : 0) + '' + (d.duck ? 1 : 0) + d.lean + (d.arms ? 1 : 0) + d.state, now = performance.now();
        if (!conn.isMqtt || key !== lastKey || now - lastSend > 100) {
          lastKey = key; lastSend = now;
          conn.send({ k: 'p', p: pts, j: d.jump ? 1 : 0, d: d.duck ? 1 : 0, l: d.lean, a: d.arms ? 1 : 0, s: d.state, pr: d.progress, f: fps });
        }
      }
    }
  }).then(d => { det = d; try { det.flip = localStorage.getItem('huepf-flip') === '1'; } catch (e) {} sync(); }).catch(e => {
    $('state').textContent = 'Kamera oder Erkennung nicht verfügbar';
    setStatus('Fehler: ' + e.message + ' – Die Seite muss über https:// geöffnet sein, und die Kamera muss erlaubt werden.');
  });
  if (code) connect(code, viaMqtt); else setStatus('Code eingeben oder QR-Code am Fernseher scannen:');
}
