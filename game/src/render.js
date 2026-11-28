// The renderer: every pixel of Turkey Run, drawn with canvas vector shapes — no
// image files, nothing to load. The turkey, the farmer, the farm and the kitchen are
// all drawn here, in a warm autumn palette. The field is a fixed 1280x720 logical
// area; the canvas scales to the window.

import { FIELD, TURKEY, FARMER, PALETTE, FONT } from './config.js';
import { farmerX, farmerCloseness } from './farmer.js';
import { hazardBox } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.arcTo(x + width, y, x + width, y + radius, radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.arcTo(x + width, y + height, x + width - radius, y + height, radius);
  ctx.lineTo(x + radius, y + height);
  ctx.arcTo(x, y + height, x, y + height - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
  ctx.fill();
}

/** A deterministic pseudo-random in [0, 1) from an integer index. */
function hash01(index) {
  const s = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function createRenderer(canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');

  function drawSky(stage, scrolled) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, stage.sky[0]);
    gradient.addColorStop(1, stage.sky[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun or moon.
    if (stage.name === 'Kitchen') {
      ctx.fillStyle = '#f2ead8';
      circle(ctx, 1120, 90, 42);
      ctx.fillStyle = '#d8cfae';
      circle(ctx, 1106, 80, 9);
      circle(ctx, 1132, 100, 7);
    } else {
      ctx.fillStyle = '#fff3c4';
      circle(ctx, 1120, 90, 48);
      ctx.fillStyle = '#ffe98a';
      circle(ctx, 1120, 90, 38);
    }
    // Drifting clouds, slow parallax.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < 5; i += 1) {
      const x = ((i * 397 + 120 - scrolled * 0.15) % (FIELD.width + 320) + FIELD.width + 320) % (FIELD.width + 320) - 160;
      const y = 60 + hash01(i) * 130;
      ellipse(ctx, x, y, 62, 20);
      ellipse(ctx, x + 34, y + 6, 44, 16);
      ellipse(ctx, x - 36, y + 8, 40, 14);
    }
  }

  function drawScenery(stage, scrolled) {
    // Distant barn and trees, mid parallax.
    const offset = scrolled * 0.35;
    ctx.fillStyle = stage.name === 'Kitchen' ? '#241d33' : '#8a5a3a';
    // Barn.
    const barnX = FIELD.width - ((offset + 200) % (FIELD.width + 500));
    ctx.fillRect(barnX, 420, 180, 150);
    ctx.beginPath();
    ctx.moveTo(barnX - 12, 420);
    ctx.lineTo(barnX + 90, 350);
    ctx.lineTo(barnX + 192, 420);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = stage.name === 'Kitchen' ? '#3a2f4a' : '#6b4226';
    ctx.fillRect(barnX + 70, 480, 40, 90);
    // Trees.
    for (let i = 0; i < 6; i += 1) {
      const x = ((i * 263 + 80 - offset) % (FIELD.width + 240) + FIELD.width + 240) % (FIELD.width + 240) - 120;
      ctx.fillStyle = stage.name === 'Kitchen' ? '#1d2b1a' : '#4a7a3a';
      ctx.fillRect(x - 5, 470, 10, 100);
      circle(ctx, x, 440, 42);
      circle(ctx, x - 28, 462, 30);
      circle(ctx, x + 28, 462, 30);
    }
  }

  function drawGround(stage, scrolled) {
    // Grass, then the dirt path the turkey runs on.
    ctx.fillStyle = stage.name === 'Kitchen' ? '#2e2a26' : PALETTE.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = stage.name === 'Kitchen' ? '#241f1c' : PALETTE.grassDark;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 8);
    ctx.fillStyle = PALETTE.path;
    ctx.fillRect(0, FIELD.groundY + 26, FIELD.width, FIELD.height - FIELD.groundY - 26);
    // Tufts and pebbles scrolling with the world.
    ctx.fillStyle = stage.name === 'Kitchen' ? '#3a322c' : PALETTE.grassDark;
    for (let i = 0; i < 24; i += 1) {
      const x = ((i * 173 + 40 - scrolled) % (FIELD.width + 80) + FIELD.width + 80) % (FIELD.width + 80) - 40;
      const y = FIELD.groundY + 34 + hash01(i + 50) * 40;
      ctx.fillRect(x, y, 14, 3);
      ctx.fillRect(x + 3, y - 4, 3, 4);
    }
    // Speed lines when the run is fast.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      const x = ((i * 251 + 90 - scrolled * 1.6) % (FIELD.width + 200) + FIELD.width + 200) % (FIELD.width + 200) - 100;
      const y = 300 + hash01(i + 90) * 300;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 46, y);
      ctx.stroke();
    }
  }

  function drawTurkey(turkey, time) {
    const box = { x: TURKEY.x, y: FIELD.groundY - (turkey.ducking ? TURKEY.duckHeight : TURKEY.height) - turkey.height, width: TURKEY.width, height: turkey.ducking ? TURKEY.duckHeight : TURKEY.height };
    if (turkey.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) return; // Flash while safe.
    const cx = box.x + box.width / 2;
    const ground = FIELD.groundY - turkey.height;
    const squash = turkey.squash;
    const legSwing = turkey.airborne ? 0 : Math.sin(turkey.runPhase * 0.09) * 10;
    ctx.save();
    ctx.translate(cx, ground);
    ctx.scale(1 / Math.sqrt(squash), squash);
    // Fanned tail, autumn colours, spread wide while jumping.
    const spread = turkey.airborne ? 1.25 : 1;
    for (let i = 0; i < 5; i += 1) {
      const angle = (-0.9 + i * 0.45) * spread;
      ctx.save();
      ctx.translate(-14, -34);
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.turkeyTail[i];
      ellipse(ctx, 0, -20, 9, 26);
      ctx.restore();
    }
    // Legs: pumping while running, tucked while jumping.
    ctx.strokeStyle = PALETTE.turkeyLeg;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    if (turkey.airborne) {
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.lineTo(-10, 0);
      ctx.moveTo(6, -8);
      ctx.lineTo(10, 0);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.lineTo(-6 + legSwing, 0);
      ctx.moveTo(6, -8);
      ctx.lineTo(6 - legSwing, 0);
      ctx.stroke();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, 0, -26, 30, turkey.ducking ? 16 : 24);
    // Wing, flapping while jumping.
    ctx.fillStyle = PALETTE.turkeyDark;
    const wingLift = turkey.airborne ? -14 : -4;
    ctx.save();
    ctx.translate(-4, -28 + wingLift);
    ctx.rotate(turkey.airborne ? -0.5 : 0);
    ellipse(ctx, 0, 0, 16, 9);
    ctx.restore();
    // Head, beak, wattle and eye.
    const headY = turkey.ducking ? -22 : -48;
    ctx.fillStyle = PALETTE.turkeyHead;
    circle(ctx, 20, headY, 13);
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(30, headY - 2);
    ctx.lineTo(44, headY + 2);
    ctx.lineTo(30, headY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWattle;
    ellipse(ctx, 26, headY + 10, 4, 7);
    ctx.fillStyle = '#1a1a1a';
    circle(ctx, 24, headY - 4, 2.5);
    ctx.fillStyle = '#ffffff';
    circle(ctx, 25, headY - 5, 1);
    ctx.restore();
  }

  function drawFarmer(farmer, turkey, obstacles, scrolled) {
    const x = farmerX(farmer);
    const close = farmerCloseness(farmer);
    const legSwing = Math.sin(turkey.runPhase * 0.09 + 1.2) * 12;
    // Hop over a hazard that is under him.
    let hop = 0;
    for (const obstacle of obstacles) {
      const box = hazardBox(obstacle);
      if (box.x < x + FARMER.width && box.x + box.width > x && box.y + box.height >= FIELD.groundY - 4) hop = 34;
    }
    const ground = FIELD.groundY - hop;
    ctx.save();
    ctx.translate(x + FARMER.width / 2, ground);
    // Legs.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -34);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, -34);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();
    // Overalls and shirt.
    ctx.fillStyle = PALETTE.farmerOveralls;
    roundRect(ctx, -16, -62, 32, 34, 6);
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, -18, -78, 36, 22, 6);
    // Arms: pumping, or reaching out with the knife when close.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 7;
    ctx.beginPath();
    if (close > 0.6) {
      ctx.moveTo(14, -72);
      ctx.lineTo(38, -58);
    } else {
      ctx.moveTo(-14, -72);
      ctx.lineTo(-26, -56 + legSwing * 0.5);
      ctx.moveTo(14, -72);
      ctx.lineTo(26, -56 - legSwing * 0.5);
    }
    ctx.stroke();
    if (close > 0.6) {
      // The carving knife in his reaching hand.
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.save();
      ctx.translate(40, -58);
      ctx.rotate(0.5);
      ctx.fillRect(0, -3, 26, 6);
      ctx.restore();
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(36, -61, 8, 6);
    }
    // Head, beard and straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    circle(ctx, 0, -88, 13);
    ctx.fillStyle = PALETTE.farmerBeard;
    ellipse(ctx, 2, -80, 10, 8);
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(ctx, 0, -96, 20, 5);
    ctx.beginPath();
    ctx.arc(0, -96, 11, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    circle(ctx, 5, -90, 2);
    ctx.restore();
    void scrolled;
  }

  function drawHazards(obstacles) {
    for (const obstacle of obstacles) {
      const box = hazardBox(obstacle);
      if (obstacle.kind === 'fence') {
        ctx.fillStyle = PALETTE.fence;
        ctx.fillRect(box.x, box.y, 5, box.height);
        ctx.fillRect(box.x + box.width - 5, box.y, 5, box.height);
        ctx.fillRect(box.x, box.y + 8, box.width, 6);
        ctx.fillRect(box.x, box.y + 30, box.width, 6);
      } else if (obstacle.kind === 'hay') {
        ctx.fillStyle = PALETTE.hay;
        ellipse(ctx, box.x + box.width / 2, box.y + box.height / 2, box.width / 2, box.height / 2);
        ctx.strokeStyle = PALETTE.hayDark;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(box.x + box.width / 2, box.y + box.height / 2, box.width / 2 - 6, box.height / 2 - 6, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(box.x + 8, box.y + 14);
        ctx.lineTo(box.x + box.width - 8, box.y + 14);
        ctx.moveTo(box.x + 8, box.y + box.height - 14);
        ctx.lineTo(box.x + box.width - 8, box.y + box.height - 14);
        ctx.stroke();
      } else if (obstacle.kind === 'branch') {
        // A low limb of a small tree: a short stem and a canopy above, the leafy
        // branch itself at the turkey's head height — duck under it.
        ctx.fillStyle = '#5d3d22';
        ctx.fillRect(box.x + box.width / 2 - 4, FIELD.groundY - 168, 8, box.y - (FIELD.groundY - 168));
        ctx.fillStyle = PALETTE.leaf;
        circle(ctx, box.x + box.width / 2, FIELD.groundY - 172, 26);
        circle(ctx, box.x + box.width / 2 - 20, FIELD.groundY - 158, 18);
        circle(ctx, box.x + box.width / 2 + 20, FIELD.groundY - 158, 18);
        ctx.fillStyle = PALETTE.branch;
        roundRect(ctx, box.x, box.y, box.width, box.height, 8);
        ctx.fillStyle = PALETTE.leaf;
        circle(ctx, box.x + 8, box.y + 6, 12);
        circle(ctx, box.x + box.width - 8, box.y + 8, 11);
        circle(ctx, box.x + box.width / 2, box.y + 2, 10);
      } else if (obstacle.kind === 'knife') {
        if (obstacle.state === 'falling') {
          // The shadow on the ground shows where it will land.
          ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
          ellipse(ctx, obstacle.x + obstacle.width / 2, FIELD.groundY + 8, 22, 5);
        }
        ctx.save();
        ctx.translate(obstacle.x + obstacle.width / 2, box.y + box.height / 2);
        if (obstacle.state === 'falling') ctx.rotate(0.9);
        ctx.fillStyle = PALETTE.knifeBlade;
        ctx.fillRect(-14, -3, 24, 6);
        ctx.beginPath();
        ctx.moveTo(10, -3);
        ctx.lineTo(18, 0);
        ctx.lineTo(10, 3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.knifeHandle;
        ctx.fillRect(-22, -3, 9, 6);
        ctx.restore();
      } else if (obstacle.kind === 'oven') {
        ctx.fillStyle = PALETTE.oven;
        roundRect(ctx, box.x, box.y, box.width, box.height, 8);
        ctx.fillStyle = PALETTE.ovenGlow;
        roundRect(ctx, box.x + 14, box.y + 18, box.width - 28, 30, 4);
        ctx.fillStyle = '#ffd94d';
        ctx.fillRect(box.x + 20, box.y + 24, 6, 6);
        ctx.fillRect(box.x + 34, box.y + 24, 6, 6);
        // Chimney smoke.
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        circle(ctx, box.x + box.width - 16, box.y - 12, 8);
        circle(ctx, box.x + box.width - 10, box.y - 26, 11);
      }
    }
  }

  function drawPickups(pickups, time) {
    for (const pickup of pickups) {
      const bob = Math.sin(time * 4 + pickup.x * 0.05) * 4;
      const y = pickup.y + bob;
      if (pickup.kind === 'corn') {
        ctx.fillStyle = PALETTE.corn;
        ellipse(ctx, pickup.x + pickup.size / 2, y + pickup.size / 2, 9, 14);
        ctx.strokeStyle = '#d9a520';
        ctx.lineWidth = 1;
        for (let i = -1; i <= 1; i += 1) {
          ctx.beginPath();
          ctx.moveTo(pickup.x + pickup.size / 2 + i * 5, y + 4);
          ctx.lineTo(pickup.x + pickup.size / 2 + i * 5, y + pickup.size - 4);
          ctx.stroke();
        }
        ctx.fillStyle = PALETTE.cornHusk;
        ctx.beginPath();
        ctx.moveTo(pickup.x + 2, y + pickup.size - 6);
        ctx.lineTo(pickup.x + 10, y + pickup.size + 6);
        ctx.lineTo(pickup.x + 16, y + pickup.size - 6);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = PALETTE.feather;
        ctx.save();
        ctx.translate(pickup.x + pickup.size / 2, y + pickup.size / 2);
        ctx.rotate(Math.sin(time * 3) * 0.3);
        ellipse(ctx, 0, 0, 6, 13);
        ctx.restore();
        ctx.strokeStyle = 'rgba(255, 217, 77, 0.5)';
        ctx.lineWidth = 2;
        circle(ctx, pickup.x + pickup.size / 2, y + pickup.size / 2, 18);
      }
    }
  }

  function drawPopups(popups) {
    ctx.textAlign = 'center';
    ctx.font = `bold 26px ${FONT}`;
    for (const popup of popups) {
      ctx.globalAlpha = Math.min(1, popup.ttl * 2);
      ctx.fillStyle = popup.colour;
      ctx.fillText(popup.text, popup.x, popup.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(world, best, muted) {
    // Top bar.
    ctx.fillStyle = 'rgba(36, 26, 16, 0.85)';
    roundRect(ctx, 16, 12, FIELD.width - 32, 56, 12);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(`Score ${world.score}`, 34, 42);
    ctx.fillText(`Best ${best}`, 220, 42);
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.floor(world.distance)} m`, FIELD.width / 2, 42);
    ctx.font = `20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(currentStageName(world), FIELD.width / 2, 60);
    // Lives as hearts.
    ctx.textAlign = 'right';
    for (let i = 0; i < 3; i += 1) {
      const x = FIELD.width - 200 + i * 34;
      ctx.fillStyle = i < world.lives ? '#ff5a6e' : 'rgba(255, 255, 255, 0.25)';
      circle(ctx, x, 36, 9);
      circle(ctx, x + 9, 36, 9);
      ctx.beginPath();
      ctx.moveTo(x - 8, 38);
      ctx.lineTo(x + 17, 38);
      ctx.lineTo(x + 4.5, 52);
      ctx.closePath();
      ctx.fill();
    }
    // The farmer gap meter: how close he is.
    const meterX = FIELD.width - 320;
    ctx.fillStyle = PALETTE.hudBar;
    roundRect(ctx, meterX, 52, 120, 10, 5);
    ctx.fillStyle = farmerCloseness(world.farmer) > 0.6 ? PALETTE.danger : '#e8a33c';
    const width = 120 * farmerCloseness(world.farmer);
    if (width > 2) roundRect(ctx, meterX, 52, width, 10, 5);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('FARMER', meterX, 44);
    if (muted) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `20px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText('Muted (M)', FIELD.width - 34, 42);
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  function currentStageName(world) {
    const stages = ['Farmyard', 'Barn', 'Kitchen'];
    return stages[world.stageIndex] ?? 'Farmyard';
  }

  function drawPanel(title, lines, accent) {
    const height = 130 + lines.length * 34 + 30;
    const top = 150;
    ctx.fillStyle = 'rgba(36, 26, 16, 0.92)';
    roundRect(ctx, FIELD.width / 2 - 330, top, 660, height, 18);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(FIELD.width / 2 - 330 + 18, top);
    ctx.lineTo(FIELD.width / 2 + 330 - 18, top);
    ctx.arcTo(FIELD.width / 2 + 330, top, FIELD.width / 2 + 330, top + 18, 18);
    ctx.lineTo(FIELD.width / 2 + 330, top + height - 18);
    ctx.arcTo(FIELD.width / 2 + 330, top + height, FIELD.width / 2 + 330 - 18, top + height, 18);
    ctx.lineTo(FIELD.width / 2 - 330 + 18, top + height);
    ctx.arcTo(FIELD.width / 2 - 330, top + height, FIELD.width / 2 - 330, top + height - 18, 18);
    ctx.lineTo(FIELD.width / 2 - 330, top + 18);
    ctx.arcTo(FIELD.width / 2 - 330, top, FIELD.width / 2 - 330 + 18, top, 18);
    ctx.closePath();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = `bold 54px ${FONT}`;
    ctx.fillText(title, FIELD.width / 2, 230);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `24px ${FONT}`;
    let y = 290;
    for (const line of lines) {
      ctx.fillText(line, FIELD.width / 2, y);
      y += 34;
    }
  }

  function drawTitle(world, best) {
    drawPanel('TURKEY RUN', [
      'Escape the feast! Outrun the farmer,',
      'jump the fences and the oven, duck the branches,',
      'and eat the corn on your way to the kitchen door.',
      '',
      'SPACE or CLICK to jump  •  DOWN to duck',
      'P to pause  •  M to mute',
      best > 0 ? `Best score: ${best}` : 'No best score yet — make the first run count!',
      '',
      'Press SPACE or click to run!',
    ], '#ffd94d');
  }

  function drawPaused() {
    drawPanel('PAUSED', [
      'The turkey is catching its breath.',
      '',
      'Press P or SPACE to keep running.',
    ], PALETTE.text);
  }

  function drawOver(world, best) {
    drawPanel('CAUGHT!', [
      'The farmer got you. Dinner is served...',
      '',
      `Score ${world.score}  •  Distance ${Math.floor(world.distance)} m  •  Best ${best}`,
      '',
      'Press SPACE or click to run again!',
    ], PALETTE.danger);
  }

  function drawEscaped(world, best) {
    drawPanel('ESCAPED!', [
      'You slipped past the kitchen and out the back door!',
      'The farmer is still looking under the table.',
      '',
      `Score ${world.score}  •  Distance ${Math.floor(world.distance)} m  •  Best ${best}`,
      '',
      'Press SPACE or click to run again!',
    ], '#7fd67f');
  }

  return {
    draw(world, screen, best, muted, time) {
      const stage = { name: currentStageName(world), sky: [['#f7c873', '#f2a65a'], ['#e8896b', '#8f5a72'], ['#2c2a4a', '#1a1830']][world.stageIndex] };
      drawSky(stage, world.scrolled);
      drawScenery(stage, world.scrolled);
      drawGround(stage, world.scrolled);
      drawPickups(world.pickups, time);
      drawHazards(world.obstacles);
      drawFarmer(world.farmer, world.turkey, world.obstacles, world.scrolled);
      drawTurkey(world.turkey, time);
      drawPopups(world.popups);
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(world, best, muted);
      if (screen === SCREEN_TITLE) drawTitle(world, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawOver(world, best);
      else if (screen === SCREEN_ESCAPED) drawEscaped(world, best);
    },
  };
}
