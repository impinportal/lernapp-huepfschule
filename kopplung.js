'use strict';
/* Kopplung mit dem Handy fuer Ausritt und Sternenfaenger (PeerJS, Ersatzweg MQTT, im Menue per postMessage). Braucht $, params, HUB, input, connected, keysMode, lastMsg */
/* ================= Verbindung (wie Hüpfschule: PeerJS oder MQTT) ================= */
const PREFIX = 'huepfschule-proto-v1-';
const rtcOk = () => typeof Peer !== 'undefined' && !!window.RTCPeerConnection && !params.has('mqtt');
function mqttLink(code, onMsg, onState) {
  const base = 'huepfschule-proto-v1/' + code;
  if (typeof Paho === 'undefined') { onState('error'); return { send() {}, open: false }; }
  const Client = Paho.Client || (Paho.MQTT && Paho.MQTT.Client);
  const cl = new Client('broker.hivemq.com', 8884, '/mqtt', 'hs-tv3d-' + Math.random().toString(16).slice(2, 10));
  cl.onConnected = () => { cl.subscribe(base + '/up'); onState('open'); };
  cl.onConnectionLost = () => onState('offline');
  cl.onMessageArrived = m => { try { onMsg(JSON.parse(m.payloadString)); } catch (e) {} };
  const start = () => cl.connect({ useSSL: true, timeout: 8, keepAliveInterval: 30, reconnect: true, onFailure: () => { onState('error'); setTimeout(start, 3000); } });
  start();
  return { send: m => { if (cl.isConnected()) cl.send(base + '/down', JSON.stringify(m), 0, false); }, get open() { return cl.isConnected(); } };
}
let conn = null;
function handle(m) {
  if (!m) return;
  if (m.k === 'p') {
    lastMsg = performance.now();
    if (!connected) { connected = true; $('conn').textContent = 'Handy verbunden'; $('pairInfo').textContent = 'Handy verbunden! Drück „Los geht\'s“.'; $('mini').style.display = 'block'; }
    if (!keysMode) { input.jump = !!m.j; input.duck = !!m.d; input.lean = m.l || 0; input.arms = !!m.a; input.state = m.s; input.progress = m.pr || 0; }
    drawMini(m);
  }
}
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
function drawMini(m) {
  const c = $('mini').getContext('2d'); c.clearRect(0, 0, 120, 150);
  const p = m.p || {}; c.strokeStyle = m.j ? '#ffcf3f' : m.d ? '#ef5b4c' : '#7fe08a'; c.lineWidth = 4; c.lineCap = 'round';
  for (const b of BONES) { const a = p[b[0]], q = p[b[1]]; if (!a || !q) continue; c.beginPath(); c.moveTo((1 - a[0]) * 110 + 5, a[1] * 140 + 5); c.lineTo((1 - q[0]) * 110 + 5, q[1] * 140 + 5); c.stroke(); }
}
(function pair() {
  if (HUB) {
    ['qr', 'code', 'scanHint'].forEach(id => { if ($(id)) $(id).style.display = 'none'; });
    $('pairInfo').textContent = 'Kamera-Handy vom Spielemenü wird benutzt.';
    addEventListener('message', e => { const m = e.data; if (!m || !m.k) return; if (m.k === 'hub') { if (!m.connected) { connected = false; $('conn').textContent = 'Handy getrennt'; input.state = 'none'; } } else handle(m); });
    parent.postMessage({ k: 'hello' }, '*');
    return;
  }
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const code = Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
  $('code').textContent = code;
  const rtc = rtcOk();
  const url = location.origin + '/?r=' + code + (rtc ? '' : '&t=m');
  try { const q = qrcode(0, 'M'); q.addData(url); q.make(); $('qr').innerHTML = q.createSvgTag(5, 2); } catch (e) { $('qr').textContent = url; }
  const info = t => $('pairInfo').textContent = t;
  if (!rtc) { conn = mqttLink(code, handle, s => { if (!connected) info(s === 'open' ? 'Bereit. Warte auf das Handy …' : 'Verbinde mit dem Server …'); }); return; }
  const peer = new Peer(PREFIX + code, { debug: 1 });
  peer.on('open', () => info('Bereit. Warte auf das Handy …'));
  peer.on('error', e => info('Fehler beim Kopplungs-Server: ' + e.type));
  peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed) peer.reconnect(); }, 2000));
  peer.on('connection', c => { conn = c; c.on('data', handle); c.on('close', () => { connected = false; $('conn').textContent = 'Handy getrennt'; input.state = 'none'; }); });
})();
setInterval(() => {
  if (conn && conn.open) conn.send({ k: 'ping', t: performance.now() });
  if (connected && !keysMode && performance.now() - lastMsg > 1500) { $('conn').textContent = 'Keine Daten vom Handy'; input.state = 'lost'; }
  else if (connected) $('conn').textContent = 'Handy verbunden';
}, 1000);
