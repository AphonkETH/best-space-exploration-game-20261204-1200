// AETHER DRIFT — input: keyboard for flying, mouse for aiming.
// Clicking a planet or station sets an autopilot course; the ship steers
// and burns toward it, so the game plays fully with the mouse too.

export function newInput() {
  return {
    up: false, down: false, left: false, right: false,
    scan: false, interact: false, map: false, pause: false,
    click: null, // {x, y} canvas coords of the last click, consumed by main
    anyKey: false,
  };
}

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export function bindInput(input, canvas, onKey) {
  window.addEventListener('keydown', (e) => {
    if (KEYMAP[e.code] !== undefined) {
      input[KEYMAP[e.code]] = true;
      e.preventDefault();
    }
    if (e.code === 'KeyE' && !e.repeat) input.scan = true;
    if (e.code === 'KeyF' && !e.repeat) input.interact = true;
    if (e.code === 'KeyM' && !e.repeat) input.map = true;
    if (e.code === 'KeyP' && !e.repeat) input.pause = true;
    if (e.code === 'Escape' && !e.repeat) input.pause = true;
    input.anyKey = true;
    if (onKey) onKey(e.code);
  });
  window.addEventListener('keyup', (e) => {
    if (KEYMAP[e.code] !== undefined) input[KEYMAP[e.code]] = false;
  });
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    input.click = { x: e.clientX - r.left, y: e.clientY - r.top };
    input.anyKey = true;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
  });
}
