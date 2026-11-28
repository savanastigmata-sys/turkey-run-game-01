// The game's rules and state, with no drawing and no browser in it: the turkey's run,
// jump and slide physics, the scrolling farm, the farmer closing in from behind, the
// obstacle and pickup pools, spawning, collisions, score, lives, level and the two endings
// (caught, or 1500 m escaped). step() advances one fixed step and returns what happened
// as bit flags, so the caller can react without the world knowing about screens or sound.
// Nothing here allocates after createWorld returns.

import {
  ESCAPE_M, FARMER, FIELD, LEVEL_M, LEVEL_MAX, LIVES, PLAYER, POOL_SIZE,
  PX_PER_M, SCORE, SPEED, SPAWN,
} from './config.js';

export const KIND_OVEN = 0;
export const KIND_KNIFE = 1;
export const KIND_FENCE = 2;
export const KIND_BRANCH = 3;
export const KIND_CORN = 4;
export const KIND_PIE = 5;
export const KIND_FEATHER = 6;
export const KIND_HEART = 7;

/** An obstacle the turkey must jump over (oven, knife, fence) or slide under (branch). */
export function isObstacle(kind) {
  return kind <= KIND_BRANCH;
}
/** A branch hangs low: only a sliding turkey fits underneath. */
export function isBranch(kind) {
  return kind === KIND_BRANCH;
}

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_LEVEL = 16;
export const EVENT_SHIELD = 32;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const player = {
    x: PLAYER.x, y: FIELD.groundY - PLAYER.height, vy: 0,
    width: PLAYER.width, height: PLAYER.height,
    grounded: true, sliding: false, slideTimer: 0, invulnerable: 0, shield: 0,
    runPhase: 0,
  };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({ active: false, kind: KIND_OVEN, x: 0, y: 0, width: 0, height: 0, phase: 0 });
  }
  const state = {
    player, items,
    score: 0, distance: 0, scroll: 0, speed: SPEED.base,
    lives: LIVES, level: 1, elapsed: 0,
    corn: 0, pies: 0, combo: 0, bestCombo: 0,
    farmerGap: FARMER.startGap, hits: 0,
    obstacleTimer: 0, pickupTimer: 0,
    over: false, escaped: false, cause: '',
  };

  function reset() {
    player.x = PLAYER.x;
    player.y = FIELD.groundY - PLAYER.height;
    player.vy = 0;
    player.width = PLAYER.width;
    player.height = PLAYER.height;
    player.grounded = true;
    player.sliding = false;
    player.slideTimer = 0;
    player.invulnerable = 0;
    player.shield = 0;
    player.runPhase = 0;
    for (const item of items) item.active = false;
    state.score = 0;
    state.distance = 0;
    state.scroll = 0;
    state.speed = SPEED.base;
    state.lives = LIVES;
    state.level = 1;
    state.elapsed = 0;
    state.corn = 0;
    state.pies = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.farmerGap = FARMER.startGap;
    state.hits = 0;
    state.obstacleTimer = 1.1;
    state.pickupTimer = 0.8;
    state.over = false;
    state.escaped = false;
    state.cause = '';
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) if (!items[index].active) return items[index];
    return null;
  }

  function spawnObstacle() {
    const item = freeItem();
    if (item === null) return;
    const roll = random();
    item.active = true;
    item.phase = random() * Math.PI * 2;
    item.x = FIELD.width + 40;
    if (roll < 0.34) {
      item.kind = KIND_OVEN; item.width = 76; item.height = 96;
      item.y = FIELD.groundY - item.height;
    } else if (roll < 0.62) {
      item.kind = KIND_KNIFE; item.width = 66; item.height = 42;
      item.y = FIELD.groundY - item.height;
    } else if (roll < 0.84) {
      item.kind = KIND_FENCE; item.width = 58; item.height = 58;
      item.y = FIELD.groundY - item.height;
    } else {
      item.kind = KIND_BRANCH; item.width = 70; item.height = 150;
      item.y = FIELD.groundY - 194; // hangs to y 620: stand-up hits it, a slide clears it
    }
  }

  function spawnPickup(kind, x, y) {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = kind;
    item.phase = random() * Math.PI * 2;
    item.x = x;
    item.y = y;
    item.width = kind === KIND_CORN ? 26 : 34;
    item.height = kind === KIND_CORN ? 26 : 34;
  }

  function spawnPickups() {
    const roll = random();
    const baseX = FIELD.width + 40;
    if (roll < 0.55) {
      // A line of three corn cobs: on the ground, or arcing at jump height.
      const high = random() < 0.5;
      for (let i = 0; i < 3; i += 1) {
        spawnPickup(KIND_CORN, baseX + i * 56, high ? FIELD.groundY - 190 : FIELD.groundY - 34);
      }
    } else if (roll < 0.78) {
      spawnPickup(KIND_PIE, baseX, FIELD.groundY - 150);
    } else if (roll < 0.9) {
      spawnPickup(KIND_FEATHER, baseX, FIELD.groundY - 170);
    } else {
      spawnPickup(KIND_HEART, baseX, FIELD.groundY - 150);
    }
  }

  function obstacleInterval() {
    // Keep spawns at least one jump's travel plus a landing margin apart, so the
    // farm is always survivable: spacing grows with speed, shrinks gently by level.
    const jumpTravel = (2 * PLAYER.jumpVelocity) / PLAYER.gravity * state.speed;
    const base = (jumpTravel + 220) / state.speed;
    return Math.max(0.85, base * (1 - 0.02 * (state.level - 1)));
  }

  function playerBox() {
    // A forgiving hitbox: 10 px in from each side, 6 px off the feet, so a jump
    // that visually clears an oven is never lost to a corner pixel.
    return {
      x: player.x + 10,
      y: player.y + (player.sliding ? PLAYER.height - PLAYER.slideHeight : 0) + 6,
      width: player.width - 20,
      height: (player.sliding ? PLAYER.slideHeight : PLAYER.height) - 6,
    };
  }

  function comboMultiplier() {
    return 1 + Math.min(2, Math.floor(state.combo / 4));
  }

  /**
   * One fixed step. `control` is { direction, jump, slide }.
   * With `harmless` set (the title screen's backdrop) the farm scrolls and the turkey
   * jumps on its own, but nothing scores and nothing can hurt it.
   */
  function step(dt, control, harmless) {
    let events = 0;
    if (state.over) return events;
    state.elapsed += dt;
    state.speed = Math.min(SPEED.max, SPEED.base + SPEED.perLevel * (state.level - 1));
    state.scroll += state.speed * dt;
    state.distance = state.scroll / PX_PER_M;
    if (!harmless) state.score = Math.floor(state.distance) * SCORE.perMetre + state.scoreBonus;
    const level = Math.min(LEVEL_MAX, 1 + Math.floor(state.distance / LEVEL_M));
    if (level !== state.level) {
      state.level = level;
      if (!harmless) events |= EVENT_LEVEL;
    }

    // Farmer Joe: recovers a little while the turkey runs clean, closes in on every hit.
    if (!harmless) {
      state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.recoverPerSec * dt);
    }

    // --- player physics -------------------------------------------------
    player.x = Math.min(PLAYER.maxX, Math.max(PLAYER.minX, player.x + control.direction * PLAYER.speed * dt));
    if (control.jump && player.grounded && !player.sliding) {
      player.vy = -PLAYER.jumpVelocity;
      player.grounded = false;
    }
    if (control.slide && player.grounded) {
      player.sliding = true;
      player.slideTimer = PLAYER.slideTime;
    }
    if (player.slideTimer > 0) {
      player.slideTimer -= dt;
      if (player.slideTimer <= 0) player.sliding = false;
    }
    if (!player.grounded) {
      // Slam down fast when sliding in the air.
      player.vy += PLAYER.gravity * dt * (control.slide ? 1.9 : 1);
      player.y += player.vy * dt;
      if (player.y >= FIELD.groundY - PLAYER.height) {
        player.y = FIELD.groundY - PLAYER.height;
        player.vy = 0;
        player.grounded = true;
      }
    }
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    if (player.shield > 0) player.shield = Math.max(0, player.shield - dt);
    player.runPhase += dt * (state.speed / 34);

    // Title-screen autopilot: jump over whatever comes, so the backdrop is alive.
    if (harmless) {
      for (const item of items) {
        if (!item.active || !isObstacle(item.kind) || item.kind === KIND_BRANCH) continue;
        if (item.x > player.x + 60 && item.x < player.x + 200 && player.grounded) {
          player.vy = -PLAYER.jumpVelocity;
          player.grounded = false;
          break;
        }
      }
    }

    // --- spawning --------------------------------------------------------
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      state.obstacleTimer += obstacleInterval();
      // Never stack two obstacles on top of each other.
      if (random() < 0.22) state.obstacleTimer += 0.35;
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickups();
      state.pickupTimer += SPAWN.pickup + random() * SPAWN.pickupJitter;
    }

    // --- entities --------------------------------------------------------
    const box = playerBox();
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      item.x -= state.speed * dt;
      if (item.x + item.width < -60) {
        item.active = false;
        continue;
      }
      if (harmless || !overlaps({ x: item.x + 4, y: item.y + 4, width: item.width - 8, height: item.height - 8 }, box)) continue;
      if (isObstacle(item.kind)) {
        if (player.shield > 0) {
          item.active = false;
          state.score += 5;
          events |= EVENT_SHIELD;
          continue;
        }
        if (player.invulnerable > 0) continue;
        item.active = false;
        state.lives -= 1;
        state.hits += 1;
        state.combo = 0;
        state.farmerGap = Math.max(0, state.farmerGap - FARMER.hitLoss);
        player.invulnerable = PLAYER.invulnerable;
        events |= EVENT_HIT;
        if (state.lives <= 0 || state.farmerGap <= 0) {
          state.over = true;
          state.escaped = false;
          state.cause = state.lives <= 0 ? 'knocked out' : 'caught by Farmer Joe';
          events |= EVENT_OVER;
          break;
        }
      } else {
        item.active = false;
        const mult = comboMultiplier();
        if (item.kind === KIND_CORN) {
          state.corn += 1;
          state.combo += 1;
          state.bestCombo = Math.max(state.bestCombo, state.combo);
          state.scoreBonus += SCORE.corn * mult;
        } else if (item.kind === KIND_PIE) {
          state.pies += 1;
          state.combo += 2;
          state.bestCombo = Math.max(state.bestCombo, state.combo);
          state.scoreBonus += SCORE.pie * mult;
        } else if (item.kind === KIND_FEATHER) {
          player.shield = 6;
          state.scoreBonus += SCORE.feather;
          events |= EVENT_SHIELD;
        } else if (item.kind === KIND_HEART) {
          state.lives = Math.min(5, state.lives + 1);
          state.scoreBonus += SCORE.heart;
        }
        events |= EVENT_PICKUP;
      }
    }

    // --- escape! ---------------------------------------------------------
    if (!harmless && !state.over && state.distance >= ESCAPE_M) {
      state.over = true;
      state.escaped = true;
      state.cause = 'escaped';
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  // scoreBonus lives outside the distance-derived score so a reset is exact.
  state.scoreBonus = 0;
  const originalReset = reset;
  reset = function resetWithBonus() {
    state.scoreBonus = 0;
    originalReset();
  };

  reset();
  return { state, reset, step, comboMultiplier };
}
