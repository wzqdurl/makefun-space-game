// KESTREL REACH — keyboard and mouse. Arrows or WASD thrust the ship,
// Space scans or mines, E docks at the station, P pauses, M mutes. A mouse
// click on the chart sets a nav target (and a line shows the way); clicking
// a button presses it. The game never needs more than this.
export const ACTION_SCAN = 'scan';
export const ACTION_DOCK = 'dock';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_CONFIRM = 'confirm';

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: ACTION_SCAN,
  KeyE: ACTION_DOCK,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
  Enter: ACTION_CONFIRM,
};

export function createInput(canvas, onClick) {
  const held = { up: false, down: false, left: false, right: false, scan: false };
  const pressed = new Set();
  function keyDown(event) {
    const action = KEYMAP[event.code];
    if (action === undefined) return;
    event.preventDefault();
    if (['up', 'down', 'left', 'right'].includes(action)) held[action] = true;
    if (action === ACTION_SCAN) held.scan = true;
    if (!event.repeat) pressed.add(action);
  }
  function keyUp(event) {
    const action = KEYMAP[event.code];
    if (action === undefined) return;
    if (['up', 'down', 'left', 'right'].includes(action)) held[action] = false;
    if (action === ACTION_SCAN) held.scan = false;
  }
  function mouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    onClick(x, y, event);
  }
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('mousedown', mouseDown);
  return {
    held,
    /** Actions pressed since the last call (each reported once). */
    takePressed() {
      const out = new Set(pressed);
      pressed.clear();
      return out;
    },
    detach() {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      canvas.removeEventListener('mousedown', mouseDown);
    },
  };
}
