// input.js — keyboard state. Holds the keys currently down plus the edges
// (just-pressed) the game loop consumes once per frame, so a jump or a dash
// fires exactly once per press even at low frame rates.

const down = new Set();
const pressed = new Set();

const GAME_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'Space', 'ShiftLeft', 'ShiftRight', 'Enter', 'KeyP', 'KeyR', 'KeyM', 'KeyH',
]);

export function installInput() {
  window.addEventListener('keydown', (event) => {
    if (GAME_KEYS.has(event.code)) event.preventDefault();
    if (!event.repeat) {
      down.add(event.code);
      pressed.add(event.code);
    }
  });
  window.addEventListener('keyup', (event) => {
    down.delete(event.code);
  });
  window.addEventListener('blur', () => {
    down.clear();
  });
}

export function isDown(code) {
  return down.has(code);
}

export function axis() {
  let x = 0;
  let y = 0;
  if (isDown('ArrowLeft') || isDown('KeyA')) x -= 1;
  if (isDown('ArrowRight') || isDown('KeyD')) x += 1;
  if (isDown('ArrowUp') || isDown('KeyW')) y -= 1;
  if (isDown('ArrowDown') || isDown('KeyS')) y += 1;
  return { x, y };
}

// True once for the frame after the key went down, then cleared.
export function wasPressed(code) {
  return pressed.has(code);
}

export function endFrameInput() {
  pressed.clear();
}
