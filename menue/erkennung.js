'use strict';
/* Menue 2: Kamera und Bewegungserkennung (MediaPipe) */
/* ---------- Bewegungserkennung (läuft auf dem Handy bzw. im Solo-Modus) ---------- */
function makeDetector() {
  const d = { jumpT: 0.16, duckT: 0.28, leanT: 0.3, flip: false, lean: 0, arms: false, state: 'none', jump: false, duck: false, base: null, samples: [], lostAt: 0, progress: 0 };
  d.reset = () => { d.base = null; d.samples = []; d.state = 'none'; d.jump = d.duck = d.arms = false; d.lean = 0; };
  d.update = (lm, now) => {
    const ok = lm && [11, 12, 23, 24].every(i => (lm[i].visibility == null ? 1 : lm[i].visibility) > 0.5);
    if (!ok) {
      if (!d.lostAt) d.lostAt = now;
      if (now - d.lostAt > 3000) d.reset();
      d.jump = d.duck = d.arms = false; d.lean = 0;
      if (d.state !== 'calib') d.state = d.base ? 'lost' : 'none';
      return d;
    }
    d.lostAt = 0;
    const hip = (lm[23].y + lm[24].y) / 2, sh = (lm[11].y + lm[12].y) / 2;
    if (!d.base) {
      d.state = 'calib';
      d.samples.push([hip, sh, now]);
      d.samples = d.samples.filter(s => now - s[2] < 1500);
      const hs = d.samples.map(s => s[0]);
      const spread = Math.max(...hs) - Math.min(...hs);
      const torso = hip - sh;
      const span = now - d.samples[0][2];
      d.progress = spread < 0.03 ? Math.min(1, span / 1200) : 0;
      if (spread > 0.03) d.samples = d.samples.slice(-3);
      if (span >= 1200 && spread < 0.03 && torso > 0.05) {
        const n = d.samples.length;
        d.base = { hip: hs.reduce((a, b) => a + b) / n, sh: d.samples.reduce((a, s) => a + s[1], 0) / n };
        d.base.torso = d.base.hip - d.base.sh;
        d.base.cx = (lm[11].x + lm[12].x) / 2;
        d.state = 'ready';
      }
      return d;
    }
    d.state = 'ready';
    const t = d.base.torso;
    const rise = (d.base.hip - hip) / t, drop = (sh - d.base.sh) / t;
    // Hysterese: an bei Schwelle, aus bei 60 % der Schwelle
    d.jump = d.jump ? rise > d.jumpT * 0.6 : rise > d.jumpT;
    d.duck = !d.jump && (d.duck ? drop > d.duckT * 0.6 : drop > d.duckT);
    // Seitwärts lehnen: Schultermitte gegenüber der Ausgangsposition (+1 = nach links, aus Sicht des Spielers)
    const cx = (lm[11].x + lm[12].x) / 2, lx = (cx - d.base.cx) / t * (d.flip ? -1 : 1), off = d.leanT * 0.6;
    d.lean = d.lean === 1 ? (lx > off ? 1 : 0) : d.lean === -1 ? (lx < -off ? -1 : 0) : (lx > d.leanT ? 1 : lx < -d.leanT ? -1 : 0);
    // Arme hoch: beide Handgelenke über der Nase
    const vis = i => (lm[i].visibility == null ? 1 : lm[i].visibility) > 0.4;
    d.arms = vis(15) && vis(16) && lm[15].y < lm[0].y && lm[16].y < lm[0].y;
    if (!d.lean && Math.abs(lx) < 0.1) d.base.cx += (cx - d.base.cx) * 0.02;
    // langsames Nachführen, falls man etwas vor- oder zurückgeht
    if (!d.jump && !d.duck && Math.abs(rise) < 0.08 && Math.abs(drop) < 0.08) {
      d.base.hip += (hip - d.base.hip) * 0.02;
      d.base.sh += (sh - d.base.sh) * 0.02;
      d.base.torso = d.base.hip - d.base.sh;
    }
    return d;
  };
  return d;
}

let landmarker = null;
async function loadPose(statusFn) {
  statusFn('Lade Bewegungserkennung …');
  const { PoseLandmarker, FilesetResolver } = await import(MP + '/vision_bundle.mjs');
  const files = await FilesetResolver.forVisionTasks(MP + '/wasm');
  const opts = d => ({ baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numPoses: 1 });
  try { landmarker = await PoseLandmarker.createFromOptions(files, opts('GPU')); }
  catch (e) { console.warn('GPU nicht verfügbar, nutze CPU', e); landmarker = await PoseLandmarker.createFromOptions(files, opts('CPU')); }
}

let stream = null, facing = 'user', camQueue = Promise.resolve();
// Kamera-Starts nacheinander ausführen: zwei Starts gleichzeitig brechen sich sonst gegenseitig ab
function startCamera(video, view) {
  const run = camQueue.then(() => startCameraNow(video, view));
  camQueue = run.catch(() => {});
  return run;
}
async function startCameraNow(video, view) {
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null;
  try { video.pause(); } catch (e) {}
  const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 } } });
  stream = s; video.srcObject = s;
  for (let i = 0; i < 4; i++) {
    try { await video.play(); break; }
    catch (e) { if (e.name !== 'AbortError' || i === 3) throw e; await new Promise(r => setTimeout(r, 200)); }
  }
  if (view) view.classList.toggle('mirror', facing === 'user');
}

function drawSkeleton(ctx, pts, w, h, color) {
  ctx.lineWidth = Math.max(3, w / 90); ctx.lineCap = 'round'; ctx.strokeStyle = color; ctx.fillStyle = color;
  for (const [a, b] of BONES) {
    const p = pts[a], q = pts[b];
    if (!p || !q) continue;
    ctx.beginPath(); ctx.moveTo(p[0] * w, p[1] * h); ctx.lineTo(q[0] * w, q[1] * h); ctx.stroke();
  }
  if (pts[0]) { ctx.beginPath(); ctx.arc(pts[0][0] * w, pts[0][1] * h, w / 22, 0, 7); ctx.fill(); }
}

// Kamera + Erkennung in einer Schleife; onFrame bekommt jedes Ergebnis
async function runSensor({ video, overlay, view, onFrame, status }) {
  await startCamera(video, view);
  await loadPose(status);
  const det = makeDetector();
  let last = -1, frames = 0, fpsT = performance.now(), fps = 0;
  const loop = () => {
    requestAnimationFrame(loop);
    if (video.readyState < 2 || video.currentTime === last) return;
    last = video.currentTime;
    const now = performance.now();
    const res = landmarker.detectForVideo(video, now);
    const lm = res.landmarks && res.landmarks[0];
    det.update(lm, now);
    frames++;
    if (now - fpsT > 1000) { fps = Math.round(frames * 1000 / (now - fpsT)); frames = 0; fpsT = now; }
    const pts = {};
    if (lm) for (const i of SENT) pts[i] = [+lm[i].x.toFixed(3), +lm[i].y.toFixed(3)];
    if (overlay) {
      const w = overlay.width = overlay.clientWidth, h = overlay.height = overlay.clientHeight;
      const c = overlay.getContext('2d');
      c.clearRect(0, 0, w, h);
      // object-fit: cover nachbilden
      const vw = video.videoWidth, vh = video.videoHeight, s = Math.max(w / vw, h / vh);
      c.save(); c.translate((w - vw * s) / 2, (h - vh * s) / 2);
      if (lm) drawSkeleton(c, pts, vw * s, vh * s, det.jump ? '#ffcf3f' : det.duck ? '#ef5b4c' : '#7fe08a');
      if (det.base) {
        c.strokeStyle = '#ffffff88'; c.setLineDash([8, 8]); c.lineWidth = 2;
        for (const y of [det.base.hip, det.base.sh]) { c.beginPath(); c.moveTo(0, y * vh * s); c.lineTo(vw * s, y * vh * s); c.stroke(); }
        c.setLineDash([]);
      }
      c.restore();
    }
    onFrame({ det, pts, fps });
  };
  loop();
  return det;
}

const stateText = det => det.state === 'ready' ? (det.jump ? 'SPRUNG!' : det.duck ? 'DUCKEN!' : 'Bereit') :
  det.state === 'calib' ? `Steh still … ${Math.round(det.progress * 100)} %` :
  det.state === 'lost' ? 'Nicht im Bild' : 'Stell dich ganz ins Bild';
