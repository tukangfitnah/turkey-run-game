// The world: stages, the scrolling run, hazards, pickups, collisions and the score.
// The turkey runs at a fixed x while hazards and corn scroll in from the right; the
// farmer closes in on every stumble and loses ground on every corn. A run ends caught
// (no lives left, or the farmer's gap closes) or escaped (the finish line in the
// kitchen). Everything here is deterministic for a fixed seed.

import { FIELD, STEP, PX_PER_METRE, TURKEY, FARMER, LIVES, STAGES, FINISH_METRES, HAZARD, PICKUP, SCORE, SPAWN } from './config.js';
import { createTurkey, turkeyJump, turkeyDuck, turkeyStep, turkeyBox, turkeySafe } from './turkey.js';
import { createFarmer, farmerGain, farmerLose, farmerStep, farmerCaught } from './farmer.js';
import { randomRange, randomPick } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_STAGE = 8;
export const EVENT_CORN = 16;
export const EVENT_FEATHER = 32;

export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_BRANCH = 'branch';
export const KIND_KNIFE = 'knife';
export const KIND_OVEN = 'oven';

export function createWorld(random) {
  return {
    random,
    distance: 0,
    scrolled: 0,
    speed: STAGES[0].speed,
    stageIndex: 0,
    lives: LIVES,
    score: 0,
    turkey: createTurkey(),
    farmer: createFarmer(),
    obstacles: [],
    pickups: [],
    popups: [],
    /** Scrolled distance at which the next hazard spawns. */
    nextSpawnAt: 480,
    cornTimer: 1.6,
    featherTimer: 8,
    over: false,
    escaped: false,
    /** Metres already paid out as distance points. */
    scoredMetres: 0,
  };
}

export function worldReset(world) {
  const fresh = createWorld(world.random);
  Object.keys(fresh).forEach((key) => {
    world[key] = fresh[key];
  });
}

/** The stage the run is in, from the distance. */
export function currentStage(world) {
  return STAGES[world.stageIndex];
}

/** A hazard's hitbox, in field pixels. A stuck knife is a low spike. The hitbox is
 *  inset a few pixels from the drawn shape, so a jump that clears the shape by a
 *  whisker counts: the turkey is a living bird, not a rectangle. */
export function hazardBox(obstacle) {
  if (obstacle.kind === KIND_BRANCH) {
    return { x: obstacle.x + 2, y: FIELD.groundY - 80, width: obstacle.width - 4, height: 36 };
  }
  if (obstacle.kind === KIND_KNIFE) {
    if (obstacle.state === 'falling') {
      return { x: obstacle.x + 2, y: obstacle.y, width: obstacle.width - 4, height: 14 };
    }
    return { x: obstacle.x + 2, y: FIELD.groundY - 30, width: obstacle.width - 4, height: 30 };
  }
  const spec = HAZARD[obstacle.kind];
  return { x: obstacle.x + 3, y: FIELD.groundY - spec.height, width: spec.width - 6, height: spec.height };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/**
 * Spawn one hazard (or a pair) off the right edge. Returns the scrolled distance
 * from now until the furthest spawned hazard reaches the turkey: the next spawn is
 * paced from that arrival, so hazards never arrive too close together to handle.
 */
function spawnHazard(world) {
  const stage = currentStage(world);
  const kind = randomPick(world.random, stage.hazards);
  const x = FIELD.width + 60;
  const arrival = FIELD.width + 60 - (TURKEY.x + TURKEY.width);
  if (kind === KIND_KNIFE) {
    // A knife drops ahead of the turkey and sticks in the ground as a spike to jump.
    // Its lead is set from the fall time, so it always lands ahead of the turkey's
    // nose (120-260 px), never on top of it: a telegraphed jump, not a cheap hit.
    const fallSpeed = randomRange(world.random, 820, 980);
    const fallTime = (FIELD.groundY - 30 + 40) / fallSpeed;
    const lead = world.speed * fallTime + randomRange(world.random, 120, 260);
    world.obstacles.push({
      kind,
      x: TURKEY.x + lead,
      y: -40,
      width: HAZARD.knife.width,
      height: HAZARD.knife.height,
      state: 'falling',
      fallSpeed,
      stuckTime: 0,
      hit: false,
    });
    return lead - TURKEY.width;
  }
  if (kind === KIND_BRANCH) {
    world.obstacles.push({ kind, x, width: HAZARD.branch.width, height: 36, state: 'fixed', hit: false });
    return arrival;
  }
  const spec = HAZARD[kind];
  world.obstacles.push({ kind, x, width: spec.width, height: spec.height, state: 'fixed', hit: false });
  // Sometimes a second low hazard follows behind, for a double jump: far enough
  // behind that the turkey lands from the first jump and can jump again.
  if ((kind === KIND_FENCE || kind === KIND_HAY) && world.random() < 0.3) {
    const second = randomPick(world.random, ['fence', 'hay']);
    const secondSpec = HAZARD[second];
    const offset = world.speed * randomRange(world.random, 1.05, 1.3);
    world.obstacles.push({
      kind: second,
      x: x + offset,
      width: secondSpec.width,
      height: secondSpec.height,
      state: 'fixed',
      hit: false,
    });
    return arrival + offset;
  }
  return arrival;
}

function spawnCornLine(world, high) {
  const count = 3 + Math.floor(world.random() * 2);
  for (let i = 0; i < count; i += 1) {
    world.pickups.push({
      kind: 'corn',
      x: FIELD.width + 60 + i * 44,
      y: high ? FIELD.groundY - 132 : FIELD.groundY - 34,
      size: PICKUP.corn.size,
      taken: false,
    });
  }
}

function spawnFeather(world) {
  world.pickups.push({
    kind: 'feather',
    x: FIELD.width + 60,
    y: FIELD.groundY - 128,
    size: PICKUP.feather.size,
    taken: false,
  });
}

function addPopup(world, x, y, text, colour) {
  world.popups.push({ x, y, text, colour, ttl: 0.9 });
}

/**
 * Advance the world one fixed step. `jump` and `duck` are this step's inputs; the
 * caller (the loop or the screenshot autopilot) decides them. Returns EVENT_* flags.
 */
export function worldStep(world, step, jump, duck) {
  if (world.over || world.escaped) return 0;
  let events = 0;
  const stage = currentStage(world);
  world.speed = stage.speed;

  // The turkey: this step's jump and duck, then gravity.
  if (jump) turkeyJump(world.turkey);
  turkeyDuck(world.turkey, duck);
  turkeyStep(world.turkey, step, world.speed);
  farmerStep(world.farmer, step);

  // Distance and its points: one point per ten metres.
  world.distance += (world.speed * step) / PX_PER_METRE;
  world.scrolled += world.speed * step;
  const wholeMetres = Math.floor(world.distance);
  if (wholeMetres - world.scoredMetres >= 10) {
    const tens = Math.floor((wholeMetres - world.scoredMetres) / 10);
    world.score += tens * SCORE.perTenMetres;
    world.scoredMetres += tens * 10;
  }

  // A new stage: faster, new hazards, a bonus and a fanfare event.
  if (world.stageIndex < STAGES.length - 1 && world.distance >= STAGES[world.stageIndex + 1].from) {
    world.stageIndex += 1;
    world.score += SCORE.stageBonus;
    events |= EVENT_STAGE;
    addPopup(world, TURKEY.x + 40, FIELD.groundY - 180, `${STAGES[world.stageIndex].name}! +${SCORE.stageBonus}`, '#ffd94d');
  }

  // The finish line: the escape.
  if (world.distance >= FINISH_METRES) {
    world.escaped = true;
    world.score += SCORE.escapeBonus;
    events |= EVENT_ESCAPED;
    return events;
  }

  // Spawning: the next hazard is paced from the last one's arrival, so the turkey
  // always has a full jump's warning before the next hazard needs one.
  if (world.scrolled >= world.nextSpawnAt) {
    const arrival = spawnHazard(world);
    world.nextSpawnAt = world.scrolled + arrival + world.speed * randomRange(world.random, SPAWN.minGapSeconds, SPAWN.maxGapSeconds) - (FIELD.width + 60 - (TURKEY.x + TURKEY.width));
  }
  world.cornTimer -= step;
  if (world.cornTimer <= 0) {
    spawnCornLine(world, world.random() < 0.3);
    world.cornTimer = SPAWN.cornEverySeconds + randomRange(world.random, 0, 1.2);
  }
  world.featherTimer -= step;
  if (world.featherTimer <= 0) {
    spawnFeather(world);
    world.featherTimer = SPAWN.featherEverySeconds + randomRange(world.random, 0, 4);
  }

  // Move everything left, and let falling knives fall.
  for (const obstacle of world.obstacles) {
    obstacle.x -= world.speed * step;
    if (obstacle.kind === KIND_KNIFE && obstacle.state === 'falling') {
      obstacle.y += obstacle.fallSpeed * step;
      if (obstacle.y >= FIELD.groundY - 30) {
        obstacle.y = FIELD.groundY - 30;
        obstacle.state = 'stuck';
        obstacle.stuckTime = 1.5;
      }
    } else if (obstacle.kind === KIND_KNIFE && obstacle.state === 'stuck') {
      obstacle.stuckTime -= step;
    }
  }
  for (const pickup of world.pickups) pickup.x -= world.speed * step;
  world.obstacles = world.obstacles.filter((o) => o.x + o.width > -80 && !(o.kind === KIND_KNIFE && o.state === 'stuck' && o.stuckTime <= 0));
  world.pickups = world.pickups.filter((p) => !p.taken && p.x + p.size > -40);

  // Collisions with hazards.
  const box = turkeyBox(world.turkey);
  if (!turkeySafe(world.turkey)) {
    for (const obstacle of world.obstacles) {
      if (obstacle.hit) continue;
      if (boxesOverlap(box, hazardBox(obstacle))) {
        obstacle.hit = true;
        world.lives -= 1;
        world.turkey.invulnerable = TURKEY.invulnerable;
        farmerGain(world.farmer);
        events |= EVENT_HIT;
        addPopup(world, TURKEY.x + 30, FIELD.groundY - 140, 'OUCH!', '#ff5a3c');
        if (world.lives <= 0 || farmerCaught(world.farmer)) {
          world.over = true;
          events |= EVENT_OVER;
        }
        break;
      }
    }
  }

  // Pickups.
  for (const pickup of world.pickups) {
    if (pickup.taken) continue;
    const pickupBox = { x: pickup.x, y: pickup.y, width: pickup.size, height: pickup.size };
    if (boxesOverlap(box, pickupBox)) {
      pickup.taken = true;
      if (pickup.kind === 'corn') {
        world.score += PICKUP.corn.points;
        farmerLose(world.farmer);
        events |= EVENT_CORN;
        addPopup(world, pickup.x, pickup.y - 20, `+${PICKUP.corn.points}`, '#f2c94c');
      } else {
        world.score += PICKUP.feather.points;
        events |= EVENT_FEATHER;
        addPopup(world, pickup.x, pickup.y - 20, `+${PICKUP.feather.points}`, '#ffd94d');
      }
    }
  }

  // Popups rise and fade.
  for (const popup of world.popups) {
    popup.y -= 34 * step;
    popup.ttl -= step;
  }
  world.popups = world.popups.filter((p) => p.ttl > 0);

  return events;
}

/** The nearest hazard ahead of the turkey (or on it), for the autopilot. */
export function nextThreat(world) {
  let best = null;
  for (const obstacle of world.obstacles) {
    if (obstacle.hit) continue;
    const box = hazardBox(obstacle);
    if (box.x + box.width < TURKEY.x) continue;
    if (!best || box.x < hazardBox(best).x) best = obstacle;
  }
  return best;
}

/** The nearest uneaten corn ahead of the turkey, for the autopilot. */
export function nextCorn(world) {
  let best = null;
  for (const pickup of world.pickups) {
    if (pickup.taken || pickup.kind !== 'corn') continue;
    if (pickup.x + pickup.size < TURKEY.x) continue;
    if (!best || pickup.x < best.x) best = pickup;
  }
  return best;
}
