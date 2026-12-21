'use strict';
/* Ausritt 4: Lola, Sprechblase, Hufschlag */
/* ================= Sprache und Sprechblase ================= */
let soundOn = false;
let bubbleT = 0;
function say(text, keys, front) {
  $('bubble').innerHTML = '<b>Lola:</b> ' + text.replace(/</g, '&lt;');
  $('bubble').style.display = 'block'; bubbleT = performance.now() + 4500;
  if (soundOn && keys && keys.length) { playSeq(keys, front); return; }
  // keine Computerstimme: ohne Lola-Aufnahme nur Text
}

/* ================= Ton: Lolas Stimme (Aufnahmen von Leseritt), Hufschlag ================= */
const VOICE_BASE = 'https://leseritt.vercel.app/';
// nur ganze Saetze (saetze.js), keine einzelnen Buchstabenlaute (Nutzerwunsch 20.12.2026)
const CLIPS = saetze('r-');
const clipCache = {};
function clipOf(k) { if (!CLIPS[k]) return null; if (!clipCache[k]) { const a = new Audio(CLIPS[k].charAt(0) === '.' ? CLIPS[k] : VOICE_BASE + CLIPS[k]); a.preload = 'auto'; clipCache[k] = a; } return clipCache[k]; }
// Ansagen laufen nacheinander (Warteschlange), nichts wird abgeschnitten
const speechQ = []; let speaking = false;
function playSeq(keys, front) {
  const list = keys.filter(k => CLIPS[k] || k === '_');
  if (!list.some(k => k !== '_')) return;
  if (front === 'idle') { if (!speaking) { speechQ.push(list); speakNext(); } return; } // nur, wenn Lola gerade nichts sagt
  if (front === 'soft') { speechQ.length = 0; speechQ.push(list); if (!speaking) speakNext(); return; }
  if (front) { speechQ.length = 0; speechQ.push(list); if (curClip) { try { curClip.onended = curClip.onerror = null; curClip.pause(); } catch (e) {} } curTok++; speakNext(); return; }
  if (speechQ.length >= 1) speechQ.shift();
  speechQ.push(list);
  if (!speaking) speakNext();
}
let curClip = null, curTok = 0;
function speakNext() {
  const list = speechQ.shift();
  if (!list) { speaking = false; return; }
  speaking = true;
  let i = 0, guard = 0;
  const tok = ++curTok;
  const next = () => {
    clearTimeout(guard);
    if (tok !== curTok) return;
    if (i >= list.length) { setTimeout(() => { if (tok === curTok) speakNext(); }, 200); return; }
    const key = list[i++];
    if (key === '_') { guard = setTimeout(next, 380); return; }
    const a = clipOf(key); curClip = a;
    try { a.currentTime = 0; } catch (e) {}
    a.onended = next; a.onerror = next;
    guard = setTimeout(next, 8000); // falls ein Clip haengt
    try { const p = a.play(); if (p && p.catch) p.catch(next); } catch (e) { next(); }
  };
  next();
}
Object.keys(CLIPS).forEach(clipOf); // gleich beim Laden vorladen, damit Lola sofort spricht
let AC = null, sfxGain = null, noiseBuf = null;
function audioInit() {
  Object.keys(CLIPS).forEach(clipOf); // vorladen
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C || AC) return;
  try { AC = new C(); } catch (e) { return; }
  const master = AC.createGain(); master.gain.value = 0.9; master.connect(AC.destination);
  sfxGain = AC.createGain(); sfxGain.gain.value = 0.55; sfxGain.connect(master);
  noiseBuf = AC.createBuffer(1, Math.floor(AC.sampleRate * 0.15), AC.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
}
function chime() { if (!AC) return; const t = AC.currentTime; [72, 76, 79, 84, 88].forEach((n, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = NOTE(n); g.gain.setValueAtTime(0.0001, t + i * 0.08); g.gain.linearRampToValueAtTime(0.35, t + i * 0.08 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.08 + 0.4); o.connect(g); g.connect(sfxGain); o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.5); }); }
function hoof(strength) {
  if (!AC) return;
  const t = AC.currentTime;
  const src = AC.createBufferSource(); src.buffer = noiseBuf;
  const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420 + Math.random() * 260;
  const g = AC.createGain(); g.gain.setValueAtTime(strength, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  src.connect(f); f.connect(g); g.connect(sfxGain); src.start(t); src.stop(t + 0.12);
  const o = AC.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.08);
  const og = AC.createGain(); og.gain.setValueAtTime(strength * 0.8, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  o.connect(og); og.connect(sfxGain); o.start(t); o.stop(t + 0.12);
}
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
