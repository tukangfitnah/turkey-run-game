// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer paints
// what is there. The game moves between five screens: title, play, paused, caught
// and escaped.
//
// ?seed=N fixes the run's pattern. ?shot=start|play|caught|escape (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, worldReset, worldStep, EVENT_HIT, EVENT_OVER, EVENT_ESCAPED, EVENT_STAGE, EVENT_CORN, EVENT_FEATHER } from './world.js';
import { ACTION_JUMP, ACTION_CONFIRM, ACTION_PAUSE, ACTION_MUTE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot, autopilot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.best, false, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let muted = false;
  let accumulator = 0;
  let last = performance.now();
  let time = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    worldReset(world);
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce(`Running. ${LIVES} lives. Outrun the farmer!`);
  }

  function endGame(escaped) {
    screen = escaped ? SCREEN_ESCAPED : SCREEN_OVER;
    if (world.score > best) {
      best = world.score;
      saveBest(best);
    }
    if (escaped) {
      audio.escape();
      announce(`Escaped! Score ${world.score}. Best ${best}.`);
    } else {
      audio.caught();
      announce(`Caught. Score ${world.score}. Best ${best}.`);
    }
  }

  // Returns the actions the first step of this frame should still see: a Space
  // pressed to resume from pause must not also jump the turkey on that frame.
  function handleActions(actions) {
    if (actions & ACTION_MUTE) {
      muted = audio.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound on.');
    }
    if (actions & (ACTION_JUMP | ACTION_CONFIRM) && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_ESCAPED)) {
      audio.click();
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM | ACTION_JUMP) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Running.');
      return actions & ~ACTION_JUMP;
    }
    return actions;
  }

  function step(actions) {
    if (screen === SCREEN_TITLE) {
      // The title screen's world idles under the autopilot: the turkey runs and
      // dodges behind the panel, and never loses a life before the game starts.
      const move = autopilot(world);
      worldStep(world, STEP, move.jump, move.duck);
      // The title world is a backdrop, not a run: when the autopilot escapes or
      // is caught, quietly start it over instead of freezing on the finish line.
      if (world.escaped || world.over) worldReset(world);
      return;
    }
    const jump = (actions & ACTION_JUMP) !== 0;
    const duck = input.ducking();
    const events = worldStep(world, STEP, jump, duck);
    if (events & EVENT_HIT) {
      audio.hit();
      announce(world.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.lives} lives left.`);
    }
    if (events & EVENT_CORN) audio.corn();
    if (events & EVENT_FEATHER) audio.feather();
    if (events & EVENT_STAGE) {
      audio.stage();
      announce(`Stage ${world.stageIndex + 1}. Faster now!`);
    }
    if (events & EVENT_OVER) endGame(false);
    else if (events & EVENT_ESCAPED) endGame(true);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const delta = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    time += delta;
    // The frame's one-shot presses are read once and handed to the first step, so a
    // jump is never lost between two frames and never counted twice.
    const actions = handleActions(input.takeActions());
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      accumulator += delta;
      let first = true;
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(first ? actions : 0);
        first = false;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, best, muted, time);
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch up unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Turkey Run. Press Space or click to run.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
