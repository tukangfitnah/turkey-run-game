// Keyboard and pointer input. One-shot presses (jump, duck, start, restart, pause,
// mute) are queued as bit flags and taken once by the loop, so a press between two
// frames is never lost and never counted twice. Held keys give the duck state; the
// mouse plays too (click or tap jumps, and menu buttons are clicked).

export const ACTION_JUMP = 1;
export const ACTION_DUCK = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK_KEYS = new Set(['ArrowDown', 'KeyS']);
const CONFIRM_KEYS = new Set(['Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(target) {
  let duckHeld = false;
  let actions = 0;
  let pointer = { x: 0, y: 0 };

  window.addEventListener('keydown', (event) => {
    if (JUMP_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_JUMP;
    } else if (DUCK_KEYS.has(event.code)) {
      duckHeld = true;
      if (!event.repeat) actions |= ACTION_DUCK;
    } else if (CONFIRM_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else {
      return;
    }
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    if (DUCK_KEYS.has(event.code)) duckHeld = false;
  });

  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    duckHeld = false;
  });

  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    pointer = {
      x: (event.clientX - rect.left) * (target.width / rect.width),
      y: (event.clientY - rect.top) * (target.height / rect.height),
    };
    actions |= ACTION_JUMP;
  });

  return {
    /** True while a duck key is held down. */
    ducking() {
      return duckHeld;
    },
    /** The pointer's last down position, in the canvas's logical pixels. */
    pointer() {
      return pointer;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
