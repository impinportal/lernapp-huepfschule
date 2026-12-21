'use strict';
/* Menue 4: altes Laufspiel (?tv) und Solo-Modus (?solo) */
/* ---------- Spiel (Fernseher) ---------- */
function makeGame() {
  const cv = $('game'), ctx = cv.getContext('2d');
  const g = {
    score: 0, hits: 0, paused: false, speed: 0, t: 0, spawnIn: 2.5,
    py: 0, vy: 0, duck: false, obs: [], flash: 0, input: { jump: false, duck: false, state: 'none', progress: 0 },
    lastJump: false, idle: true, clouds: Array.from({ length: 6 }, (_, i) => ({ x: Math.random(), y: 0.08 + Math.random() * 0.25, s: 0.6 + Math.random() * 0.8 }))
  };
  let W = 0, H = 0, dpr = 1;
  const resize = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  addEventListener('resize', resize); resize();

  const ground = () => H * 0.78;
  const P = () => ({ x: W * 0.2, w: H * 0.1, h: g.duck ? H * 0.11 : H * 0.22 });
  const banner = $('banner');
  const say = t => { banner.textContent = t; banner.style.display = t ? 'block' : 'none'; };

  g.step = dt => {
    const inp = g.input;
    const ready = inp.state === 'ready';
    if (!ready && !g.keys) { say(inp.state === 'calib' ? `Steh still … ${Math.round(inp.progress * 100)} %` : inp.state === 'lost' ? 'Ich sehe dich nicht – geh zurück ins Bild' : g.connected ? 'Stell dich ganz ins Bild der Handy-Kamera' : ''); }
    else if (g.paused) say('Pause'); else say('');
    if (g.paused || (!ready && !g.keys)) return;
    g.t += dt;
    g.speed = W * Math.min(0.62, 0.32 + g.t * 0.004);
    // Springen (steigende Flanke) und Ducken
    if (inp.jump && !g.lastJump && g.py === 0) g.vy = -H * 1.55;
    g.lastJump = inp.jump;
    g.duck = inp.duck && g.py === 0;
    g.vy += H * 4.2 * dt;
    g.py = Math.min(0, g.py + g.vy * dt);
    if (g.py === 0) g.vy = 0;
    // Hindernisse
    g.spawnIn -= dt;
    if (g.spawnIn <= 0) {
      const high = g.t > 6 && Math.random() < 0.45;
      g.obs.push({ x: W + 40, type: high ? 'high' : 'low', done: false, hit: false });
      g.spawnIn = Math.max(1.5, 2.8 - g.t * 0.01) + Math.random() * 0.9;
    }
    const p = P(), gy = ground();
    const pTop = gy + g.py - p.h, pBot = gy + g.py;
    for (const o of g.obs) {
      o.x -= g.speed * dt;
      const ow = o.type === 'low' ? H * 0.1 : H * 0.16;
      const oTop = o.type === 'low' ? gy - H * 0.1 : gy - H * 0.5, oBot = o.type === 'low' ? gy : gy - H * 0.14;
      const overlapX = o.x < p.x + p.w / 2 && o.x + ow > p.x - p.w / 2;
      if (overlapX && !o.hit && pBot > oTop + 4 && pTop < oBot - 4) { o.hit = true; g.hits++; g.flash = 0.35; }
      if (!o.done && o.x + ow < p.x - p.w / 2) { o.done = true; if (!o.hit) g.score++; }
    }
    g.obs = g.obs.filter(o => o.x > -200);
    g.flash = Math.max(0, g.flash - dt);
    $('sScore').textContent = g.score; $('sHits').textContent = g.hits;
  };

  const hill = (yb, amp, col, off) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, yb - amp * (0.5 + 0.5 * Math.sin((x + off) / (W * 0.18))));
    ctx.lineTo(W, H); ctx.fill();
  };
  g.draw = () => {
    const gy = ground(), sc = g.t * g.speed;
    const sky = ctx.createLinearGradient(0, 0, 0, gy);
    sky.addColorStop(0, '#3fb4ec'); sky.addColorStop(1, '#bfeaff');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffcf3f'; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.2, H * 0.08, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffffdd';
    for (const c of g.clouds) { const x = ((c.x * W - sc * 0.05 * c.s) % (W + 200) + W + 200) % (W + 200) - 100, y = c.y * H, r = H * 0.035 * c.s; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.arc(x + r, y - r * 0.5, r * 1.2, 0, 7); ctx.arc(x + r * 2.2, y, r, 0, 7); ctx.fill(); }
    hill(gy - H * 0.06, H * 0.14, '#8fd48a', sc * 0.2);
    hill(gy, H * 0.07, '#5cb85c', sc * 0.5);
    ctx.fillStyle = '#4a9a46'; ctx.fillRect(0, gy, W, H - gy);
    ctx.fillStyle = '#3f8a3c';
    for (let x = -((sc) % 60); x < W; x += 60) ctx.fillRect(x, gy + 10, 30, 6);
    // Hindernisse
    for (const o of g.obs) {
      if (o.type === 'low') {
        const s = H * 0.1;
        ctx.fillStyle = o.hit ? '#b9854f88' : '#c98b4a'; ctx.fillRect(o.x, gy - s, s, s);
        ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 4; ctx.strokeRect(o.x + 2, gy - s + 2, s - 4, s - 4);
        ctx.beginPath(); ctx.moveTo(o.x + 4, gy - s + 4); ctx.lineTo(o.x + s - 4, gy - 4); ctx.stroke();
        label(o, '↑ springen', o.x + s / 2, gy - s - 16);
      } else {
        const w = H * 0.16, y1 = gy - H * 0.5, y2 = gy - H * 0.14;
        ctx.fillStyle = '#7a4d2a'; ctx.fillRect(o.x + w * 0.4, 0, w * 0.2, y1 + 10);
        ctx.fillStyle = o.hit ? '#3f8a3c88' : '#3f8a3c'; ctx.beginPath(); ctx.ellipse(o.x + w / 2, (y1 + y2) / 2, w * 0.75, (y2 - y1) / 2, 0, 0, 7); ctx.fill();
        label(o, '↓ ducken', o.x + w / 2, y2 + 28);
      }
    }
    // Spielfigur
    const p = P(), x = p.x, yb = gy + g.py;
    ctx.fillStyle = '#00000022'; ctx.beginPath(); ctx.ellipse(x, gy + 4, p.w * 0.55 * (1 + g.py / H), 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = g.flash > 0 ? '#ef5b4c' : '#ff8a3d';
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - p.w / 2, yb - p.h, p.w, p.h, p.w * 0.45); else ctx.rect(x - p.w / 2, yb - p.h, p.w, p.h); ctx.fill();
    ctx.fillStyle = '#fff'; const ey = yb - p.h + p.w * 0.38;
    ctx.beginPath(); ctx.arc(x + p.w * 0.12, ey, p.w * 0.13, 0, 7); ctx.arc(x + p.w * 0.36, ey, p.w * 0.13, 0, 7); ctx.fill();
    ctx.fillStyle = '#14324a'; ctx.beginPath(); ctx.arc(x + p.w * 0.16, ey, p.w * 0.06, 0, 7); ctx.arc(x + p.w * 0.4, ey, p.w * 0.06, 0, 7); ctx.fill();
    ctx.fillStyle = '#2f80c9'; ctx.fillRect(x - p.w / 2, yb - p.h + p.w * 0.62, p.w, p.w * 0.14);
    if (g.flash > 0) { ctx.fillStyle = `rgba(239,91,76,${g.flash})`; ctx.fillRect(0, 0, W, H); }
  };
  const label = (o, t, x, y) => {
    if (o.done || o.hit) return;
    ctx.font = `800 ${Math.round(H * 0.035)}px "Baloo 2", sans-serif`; ctx.textAlign = 'center';
    ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.strokeText(t, x, y); ctx.fillStyle = '#14324a'; ctx.fillText(t, x, y);
  };
  let prev = performance.now();
  const loop = now => { const dt = Math.min(0.05, (now - prev) / 1000); prev = now; g.step(dt); g.draw(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  $('bPause').onclick = () => { g.paused = !g.paused; $('bPause').textContent = g.paused ? 'Weiter' : 'Pause'; };
  return g;
}

function drawMini(m) {
  const c = $('mini').getContext('2d'), w = 180, h = 220;
  c.clearRect(0, 0, w, h);
  if (!m) return;
  c.fillStyle = '#ffffffaa'; c.font = '700 13px "Baloo 2",sans-serif'; c.textAlign = 'left';
  c.fillText('Handy-Kamera · ' + (m.f || 0) + ' fps', 10, 18);
  const pts = m.p || {};
  // gespiegelt, damit es sich wie ein Spiegel anfühlt
  const mp = {}; for (const k in pts) mp[k] = [1 - pts[k][0], pts[k][1]];
  c.save(); c.translate(15, 26); drawSkeleton(c, mp, 150, 185, m.j ? '#ffcf3f' : m.d ? '#ef5b4c' : '#7fe08a'); c.restore();
}

function keyInput(g) {
  g.keys = true;
  addEventListener('keydown', e => { if (e.key === 'ArrowUp' || e.key === ' ') g.input.jump = true; if (e.key === 'ArrowDown') g.input.duck = true; if (e.key === 'p') $('bPause').click(); });
  addEventListener('keyup', e => { if (e.key === 'ArrowUp' || e.key === ' ') g.input.jump = false; if (e.key === 'ArrowDown') g.input.duck = false; });
  g.input.state = 'ready';
}

/* ---------- Fernseher-Modus ---------- */
function tvMode() {
  show('tv');
  const g = makeGame();
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '', peer = null, conn = null, lastMsg = 0, rtts = [];
  const info = t => $('pairInfo').textContent = t;
  const connPill = t => $('sConn').textContent = t;
  const pair = $('pair');
  const handle = m => {
    if (!m) return;
    if (m.k === 'p') {
      lastMsg = performance.now();
      if (!g.connected) { g.connected = true; pair.style.display = 'none'; connPill('Handy verbunden'); }
      if (!g.keys) { g.input.jump = !!m.j; g.input.duck = !!m.d; g.input.state = m.s; g.input.progress = m.pr || 0; }
      drawMini(m);
    } else if (m.k === 'pong') {
      rtts.push(performance.now() - m.t); if (rtts.length > 10) rtts.shift();
      const avg = rtts.reduce((a, b) => a + b, 0) / rtts.length;
      $('sLat').textContent = 'Netz: ' + Math.round(avg / 2) + ' ms';
    }
  };
  const open = () => {
    code = Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
    $('code').textContent = code;
    const rtc = rtcOk();
    const url = location.origin + location.pathname + '?r=' + code + (rtc ? '' : '&t=m');
    try { const q = qrcode(0, 'M'); q.addData(url); q.make(); $('qr').innerHTML = q.createSvgTag(6, 2); } catch (e) { $('qr').textContent = url; }
    if (!rtc) {
      // Ersatzweg für Browser ohne WebRTC/PeerJS (z. B. ältere Fernseher)
      conn = mqttLink(code, 'tv', handle, s => info(s === 'open' ? 'Bereit (Ersatzweg). Warte auf das Handy …' : s === 'offline' ? 'Verbindung zum Server unterbrochen …' : 'Fehler beim Verbinden mit dem Server'));
      return;
    }
    peer = new Peer(PREFIX + code, { debug: 1 });
    peer.on('open', () => info('Bereit. Warte auf das Handy …'));
    peer.on('error', e => { if (e.type === 'unavailable-id') { peer.destroy(); open(); } else info('Fehler beim Kopplungs-Server: ' + e.type); });
    peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed) peer.reconnect(); }, 2000));
    peer.on('connection', c => {
      if (conn) conn.close();
      conn = c;
      c.on('open', () => { pair.style.display = 'none'; g.connected = true; connPill('Handy verbunden'); });
      c.on('data', handle);
      c.on('close', () => { g.connected = false; connPill('Handy getrennt'); g.input.state = 'none'; pair.style.display = ''; });
    });
  };
  open();
  setInterval(() => {
    if (conn && conn.open) conn.send({ k: 'ping', t: performance.now() });
    if (g.connected && performance.now() - lastMsg > 1500) { connPill('Keine Daten vom Handy'); if (!g.keys) g.input.state = 'lost'; }
    else if (g.connected) connPill('Handy verbunden');
  }, 1000);
  $('bQr').onclick = () => pair.style.display = pair.style.display === 'none' ? '' : 'none';
  $('bKeys').onclick = () => { keyInput(g); pair.style.display = 'none'; connPill('Tastatur-Modus'); };
  $('bDebug').onclick = () => { const m = $('mini'); m.style.display = m.style.display === 'none' ? '' : 'none'; };
}

/* ---------- Solo-Modus: Kamera und Spiel auf einem Gerät ---------- */
function soloMode() {
  show('tv');
  $('pair').style.display = 'none';
  $('sLat').textContent = 'Solo';
  const g = makeGame();
  g.connected = true;
  const video = document.createElement('video'); video.playsInline = true; video.muted = true;
  $('sConn').textContent = 'Kamera startet …';
  runSensor({
    video, status: t => $('sConn').textContent = t,
    onFrame: ({ det, pts, fps }) => {
      g.input.jump = det.jump; g.input.duck = det.duck; g.input.state = det.state; g.input.progress = det.progress;
      $('sConn').textContent = 'Solo · ' + stateText(det);
      drawMini({ p: pts, j: det.jump, d: det.duck, f: fps });
    }
  }).catch(e => { $('sConn').textContent = 'Kamera-Fehler'; $('banner').style.display = 'block'; $('banner').textContent = 'Kamera nicht verfügbar: ' + e.message; });
}
