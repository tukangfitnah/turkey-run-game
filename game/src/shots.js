// The screenshot scenes behind ?shot=start|play|caught|escape. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by an
// autopilot, so the frame is what a short game really looks like and the same seed
// always gives the same frame. The good autopilot jumps the low hazards, ducks the
// branches and waits out falling knives; the careless one never moves, so it is
// caught out — as a hurried player is.

import { STEP, TURKEY, STAGES, FINISH_METRES } from './config.js';
import { worldReset, worldStep, nextThreat, EVENT_OVER, EVENT_ESCAPED } from './world.js';
import { SCREEN_OVER, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 10;
const END_LIMIT_SECONDS = 600;
const ESCAPE_LEAD_METRES = 120;
/** Seconds of play the autopilot may use to catch the turkey mid-jump for the play shot. */
const JUMP_HUNT_SECONDS = 2;
const SAMPLE = STEP;

/**
 * The good autopilot: jump the low hazards, duck the branches and wait out falling
 * knives. The jump is timed by arrival: the turkey jumps when the hazard's near edge
 * is about a third of a second from its nose, so the jump's arc (high in the middle,
 * landing just after) carries it over the hazard whatever the speed. The oven, the
 * widest hazard, is jumped a touch earlier.
 */
export function autopilot(world) {
  const threat = nextThreat(world);
  const turkey = world.turkey;
  if (!threat) return { jump: false, duck: false };
  const front = TURKEY.x + TURKEY.width;
  const gap = threat.x - front;
  if (threat.kind === 'branch') {
    return { jump: false, duck: gap < 220 && gap > -threat.width };
  }
  if (threat.kind === 'knife' && threat.state === 'falling') {
    return { jump: false, duck: false };
  }
  const arrival = gap / world.speed;
  const window = threat.kind === 'oven' ? 0.3 : 0.32;
  if (!turkey.airborne && arrival <= window && arrival > 0.02) return { jump: true, duck: false };
  return { jump: false, duck: false };
}

/** The careless autopilot: it never jumps and never ducks. */
function careless() {
  return { jump: false, duck: false };
}

/** Run the world forward with an autopilot until a condition holds or time runs out. */
function runFor(world, pilot, seconds, stop) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let index = 0; index < steps; index += 1) {
    const move = pilot(world);
    const events = worldStep(world, SAMPLE, move.jump, move.duck);
    if (stop && stop(world, events)) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. Any other name is the title scene.
 */
export function stageShot(name, world) {
  worldReset(world);
  if (name === 'play') {
    runFor(world, autopilot, PLAY_SECONDS, (w, events) => (events & EVENT_OVER) !== 0 || (events & EVENT_ESCAPED) !== 0);
    // Catch the turkey mid-jump for a lively frame, if a hazard comes soon.
    runFor(world, autopilot, JUMP_HUNT_SECONDS, (w) => w.turkey.airborne);
    const over = world.over;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
  }
  if (name === 'caught') {
    runFor(world, careless, END_LIMIT_SECONDS, (w, events) => (events & EVENT_OVER) !== 0);
    return { screen: SCREEN_OVER, best: world.score };
  }
  if (name === 'escape') {
    // Stage the final stretch: the kitchen, a short way from the finish line.
    world.distance = FINISH_METRES - ESCAPE_LEAD_METRES;
    world.scoredMetres = Math.floor(world.distance);
    world.stageIndex = STAGES.length - 1;
    world.speed = STAGES[world.stageIndex].speed;
    world.obstacles = [];
    world.pickups = [];
    world.spawnTimer = 0.1;
    world.cornTimer = 0.1;
    runFor(world, autopilot, 10, (w, events) => (events & EVENT_ESCAPED) !== 0);
    return { screen: world.escaped ? SCREEN_ESCAPED : SCREEN_PLAY, best: world.score };
  }
  runFor(world, autopilot, START_SECONDS, () => false);
  return { screen: SCREEN_TITLE, best: 0 };
}
