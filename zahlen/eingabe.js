'use strict';
/* Sternenfaenger 2: Eingabe per Handy oder Tasten */
/* ================= Eingabe ================= */
const input = { jump: false, duck: false, lean: 0, arms: false, state: 'none', progress: 0 };
let keysMode = false, connected = false, lastMsg = 0, keyLane = 0;
addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') keyLane = 1;
  else if (e.key === 'ArrowRight') keyLane = -1;
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') keyLane = 0;
});
function readKeys() { input.lean = keyLane; input.state = 'ready'; }
