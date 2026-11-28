// The turkey: the player. It runs at a fixed x while the world scrolls past, jumps
// with gravity, ducks to a low crouch, and flashes while invulnerable after a stumble.
// The run cycle is driven by distance, so the legs animate faster as the run speeds up.

import { FIELD, TURKEY } from './config.js';

export function createTurkey() {
  return {
    /** Vertical offset above the ground, in pixels: 0 is running on the ground. */
    height: 0,
    /** Vertical speed, pixels per second. */
    velocityY: 0,
    /** True while the turkey is off the ground. */
    airborne: false,
    /** True while the turkey is ducking (only on the ground). */
    ducking: false,
    /** Seconds of mercy left after a stumble. */
    invulnerable: 0,
    /** Distance run, in pixels: drives the leg cycle. */
    runPhase: 0,
    /** A squash-and-stretch scale on landing, 1 is normal. */
    squash: 1,
  };
}

/** Try to jump: only from the ground, and never while ducking. */
export function turkeyJump(turkey) {
  if (turkey.airborne || turkey.ducking) return false;
  turkey.velocityY = TURKEY.jumpSpeed;
  turkey.airborne = true;
  turkey.squash = 1.18;
  return true;
}

/** Set the duck state: only on the ground; standing up again is instant. */
export function turkeyDuck(turkey, ducking) {
  turkey.ducking = !turkey.airborne && ducking;
}

/** Advance the turkey one fixed step. `speed` is the world's scroll speed. */
export function turkeyStep(turkey, step, speed) {
  turkey.runPhase += speed * step;
  if (turkey.invulnerable > 0) turkey.invulnerable -= step;
  if (turkey.squash > 1) turkey.squash = Math.max(1, turkey.squash - step * 4);
  if (!turkey.airborne) return;
  turkey.velocityY -= TURKEY.gravity * step;
  turkey.height += turkey.velocityY * step;
  if (turkey.height <= 0) {
    turkey.height = 0;
    turkey.velocityY = 0;
    turkey.airborne = false;
    turkey.squash = 0.82;
  }
}

/** The turkey's hitbox, in field pixels. Ducking halves its height. */
export function turkeyBox(turkey) {
  const height = turkey.ducking ? TURKEY.duckHeight : TURKEY.height;
  return {
    x: TURKEY.x,
    y: FIELD.groundY - height - turkey.height,
    width: TURKEY.width,
    height,
  };
}

/** True while the turkey cannot be hurt. */
export function turkeySafe(turkey) {
  return turkey.invulnerable > 0;
}
