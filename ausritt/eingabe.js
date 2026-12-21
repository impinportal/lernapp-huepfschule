'use strict';
/* Ausritt 5: Eingabe per Handy oder Tasten */
/* ================= Eingabe (Handy oder Tastatur) ================= */
const input = { jump: false, duck: false, lean: 0, arms: false, state: 'none', progress: 0 };
let keysMode = false, connected = false, lastMsg = 0;
const keys = {};
addEventListener('keydown', e => {
  keys[e.key] = true;
  if (e.key === 'Enter' && $('start').style.display !== 'none' && document.activeElement && document.activeElement.tagName !== 'BUTTON') $('bGo').click();
});
addEventListener('keyup', e => { keys[e.key] = false; });
function readKeys() {
  input.jump = !!(keys.ArrowUp || keys[' ']);
  input.duck = !!keys.ArrowDown;
  input.lean = keys.ArrowLeft ? 1 : keys.ArrowRight ? -1 : 0;
  input.arms = !!(keys.Enter || keys.t);
  input.state = 'ready';
}
