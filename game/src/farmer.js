// The farmer: the chaser. He runs behind the turkey at a gap that grows and shrinks
// with how the run is going — every stumble brings him closer, every corn eaten and
// every clean second of running buys a little room. When the gap closes to nothing,
// he catches the turkey and the run ends. His legs pump with the same run phase as
// the turkey, and his arms reach out when he is close enough to grab.

import { FARMER, TURKEY } from './config.js';

export function createFarmer() {
  return {
    /** Pixels behind the turkey's x. */
    gap: FARMER.startGap,
    /** Seconds of clean running since the last stumble. */
    cleanTime: 0,
  };
}

/** The farmer gains ground: called when the turkey stumbles into a hazard. */
export function farmerGain(farmer) {
  farmer.gap = Math.max(0, farmer.gap - FARMER.stumbleGain);
  farmer.cleanTime = 0;
}

/** The farmer loses ground: called when the turkey eats corn. */
export function farmerLose(farmer) {
  farmer.gap = Math.min(FARMER.maxGap, farmer.gap + FARMER.cornLoss);
}

/** Clean running slowly opens the gap again, up to its maximum. */
export function farmerStep(farmer, step) {
  farmer.cleanTime += step;
  if (farmer.cleanTime > 2) {
    farmer.gap = Math.min(FARMER.maxGap, farmer.gap + FARMER.cleanLossPerSecond * step);
  }
}

/** The farmer's x on the field, from the turkey's x and the gap. */
export function farmerX(farmer) {
  return TURKEY.x - farmer.gap - FARMER.width;
}

/** True when the farmer has caught the turkey. */
export function farmerCaught(farmer) {
  return farmer.gap <= 0;
}

/** How close the farmer is, 0 (far away) to 1 (grabbing distance). */
export function farmerCloseness(farmer) {
  return 1 - farmer.gap / FARMER.maxGap;
}
