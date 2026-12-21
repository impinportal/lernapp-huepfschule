'use strict';
/* Menue 1: Grundlagen und Verbindung Handy - Fernseher */
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const PREFIX = 'huepfschule-proto-v1-';
const SENT = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]; // übertragene Körperpunkte
const BONES = [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];
const $ = id => document.getElementById(id);
const show = id => { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); };
const params = new URLSearchParams(location.search);

/* ---------- Verbindung: WebRTC (PeerJS) oder Ersatzweg über MQTT (für ältere TV-Browser) ---------- */
const BROKER = { host: 'broker.hivemq.com', port: 8884, path: '/mqtt' };
const rtcOk = () => typeof Peer !== 'undefined' && !!window.RTCPeerConnection && !params.has('mqtt');
// Paho MQTT: altes, einfaches ES5-Paket, läuft auch in alten TV-Browsern (braucht nur WebSocket)
function mqttLink(code, role, onMsg, onState) {
  const base = 'huepfschule-proto-v1/' + code;
  const mine = base + (role === 'tv' ? '/down' : '/up'), theirs = base + (role === 'tv' ? '/up' : '/down');
  if (typeof Paho === 'undefined') { onState('error'); return { isMqtt: true, send() {}, close() {}, open: false }; }
  const Client = Paho.Client || (Paho.MQTT && Paho.MQTT.Client);
  const cl = new Client(BROKER.host, BROKER.port, BROKER.path, 'hs-' + role + '-' + Math.random().toString(16).slice(2, 10));
  cl.onConnected = () => { cl.subscribe(theirs); onState('open'); };
  cl.onConnectionLost = () => onState('offline');
  cl.onMessageArrived = msg => { try { onMsg(JSON.parse(msg.payloadString)); } catch (e) {} };
  const start = () => cl.connect({ useSSL: true, timeout: 8, keepAliveInterval: 30, reconnect: true, onFailure: () => { onState('error'); setTimeout(start, 3000); } });
  start();
  return { isMqtt: true, send: m => { if (cl.isConnected()) cl.send(mine, JSON.stringify(m), 0, false); }, close: () => { try { cl.disconnect(); } catch (e) {} }, get open() { return cl.isConnected(); } };
}
