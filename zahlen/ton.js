'use strict';
/* Sternenfaenger 1: Grundlagen, Lola, Klaenge */
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const HUB = params.has('hub') && window.parent !== window;
const cv = $('c'), ctx = cv.getContext('2d');
let W = 0, H = 0;
function resize() { W = cv.width = innerWidth; H = cv.height = innerHeight; }
resize(); addEventListener('resize', resize);

/* ================= Sprache (Lola, Aufnahmen von Leseritt) ================= */
let soundOn = false, bubbleT = 0;
function say(text, keys, front) {
  $('bubble').innerHTML = '<b>Lola:</b> ' + text.replace(/</g, '&lt;');
  $('bubble').style.display = 'block'; bubbleT = performance.now() + 4000;
  if (soundOn && keys && keys.length) playSeq(keys, front);
}
const VOICE_BASE = 'https://leseritt.vercel.app/';
// ganze Saetze (saetze.js); Aufgaben ueber 10 bestehen aus zwei Haelften: 'Wie viel ist zwoelf plus' + 'drei?'
const CLIPS = saetze('z-');
// Aufgaben und Ergebnisse (ueber 170 Aufnahmen) erst laden, wenn die Aufgabe feststeht
const PRELOAD = Object.keys(CLIPS).filter(k => !/^z-(add|gap|sub|hadd|hsub|hgap|n|ja|war)-/.test(k));
const clipCache = {};
function clipOf(k) { if (!CLIPS[k]) return null; if (!clipCache[k]) { const a = new Audio(CLIPS[k].charAt(0) === '.' ? CLIPS[k] : VOICE_BASE + CLIPS[k]); a.preload = 'auto'; clipCache[k] = a; } return clipCache[k]; }
// Ansagen laufen nacheinander (Warteschlange), nichts wird abgeschnitten
const speechQ = []; let speaking = false;
function playSeq(keys, front) {
  const list = keys.filter(k => CLIPS[k] || k === '_');
  if (!list.some(k => k !== '_')) return;
  if (front) { speechQ.length = 0; speechQ.push(list); if (curClip) { try { curClip.onended = curClip.onerror = null; curClip.pause(); } catch (e) {} } curTok++; speakNext(); return; }
  if (speechQ.length >= 1) speechQ.shift();
  speechQ.push(list);
  if (!speaking) speakNext();
}
let curClip = null, curTok = 0, speakT = 0;
const voiceBusy = () => speaking && performance.now() - speakT < 10000; // Lola erst ausreden lassen
function speakNext() {
  const list = speechQ.shift();
  if (!list) { speaking = false; return; }
  if (!speaking) speakT = performance.now();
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

PRELOAD.forEach(clipOf); // gleich beim Laden vorladen
/* ================= Klänge (WebAudio) ================= */
let AC = null, sfxGain = null;
function audioInit() {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C || AC) return;
  try { AC = new C(); } catch (e) { return; }
  const master = AC.createGain(); master.gain.value = 0.9; master.connect(AC.destination);
  sfxGain = AC.createGain(); sfxGain.gain.value = 0.5; sfxGain.connect(master);
}
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
function blip(freq, t, dur, type, vol, dest) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || sfxGain); o.start(t); o.stop(t + dur + 0.05);
}
function sfxCatch() { if (!AC) return; const t = AC.currentTime; [72, 76, 79, 84].forEach((n, i) => blip(NOTE(n), t + i * 0.07, 0.35, 'triangle', 0.5)); }
function sfxMiss() { if (!AC) return; const t = AC.currentTime; blip(NOTE(55), t, 0.25, 'square', 0.18); blip(NOTE(50), t + 0.18, 0.35, 'square', 0.18); }
function sfxLaunch() { if (!AC) return; const t = AC.currentTime; for (let i = 0; i < 12; i++) blip(NOTE(60 + i * 2), t + i * 0.08, 0.3, 'triangle', 0.35); }
