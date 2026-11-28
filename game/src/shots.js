// The screenshot scenes behind ?shot=start|play|end|escape. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (jump the ovens, knives and fences; slide under the low branches; drift toward the
// nearest corn), so the frame is what a short game really looks like and the same seed
// always gives the same frame. The play pilot is careful and keeps its lives; the end
// pilot jumps late and never slides, so Farmer Joe catches it; the escape pilot is
// careful all the way to 1500 m.
import { ESCAPE_M, FIELD, PLAYER, STEP } from './config.js';
import { EVENT_ESCAPED, EVENT_OVER, isBranch, isObstacle } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const LIMIT_SECONDS = 600;

/** Jump when an obstacle's front is this many seconds of travel ahead of the turkey. */
const JUMP_AHEAD_GOOD = 0.5;
const JUMP_AHEAD_SLOPPY = 0.12;

function obstaclesAhead(state) {
  const jumpable = [];
  const branches = [];
  for (const item of state.items) {
    if (!item.active || !isObstacle(item.kind)) continue;
    if (item.x + item.width < state.player.x) continue;
    (isBranch(item.kind) ? branches : jumpable).push(item);
  }
  jumpable.sort((a, b) => a.x - b.x);
  branches.sort((a, b) => a.x - b.x);
  return { jumpable, branches };
}

function nearestCorn(state) {
  let found = null;
  for (const item of state.items) {
    if (!item.active || isObstacle(item.kind)) continue;
    if (item.x < state.player.x) continue;
    if (found === null || item.x < found.x) found = item;
  }
  return found;
}

function autopilot(state, jumpAhead, slides) {
  const player = state.player;
  const { jumpable, branches } = obstaclesAhead(state);
  const control = { direction: 0, jump: false, slide: false };
  const branch = branches.length > 0 ? branches[0] : null;
  const branchGap = branch === null ? Infinity : branch.x - (player.x + player.width);
  const jumpable0 = jumpable.length > 0 ? jumpable[0] : null;
  const jumpGap = jumpable0 === null ? Infinity : jumpable0.x - (player.x + player.width);
  // A branch right ahead means slide, never jump (a jump flies straight into it).
  if (branch !== null && slides && branchGap < 170) {
    control.slide = true;
  } else if (jumpable0 !== null && player.grounded && jumpGap < state.speed * jumpAhead) {
    control.jump = true;
  } else if (branch !== null && !slides && branchGap < 170) {
    // The sloppy pilot never slides: it just runs into the branch.
    control.slide = false;
  }
  const corn = nearestCorn(state);
  if (corn !== null) {
    const centre = player.x + player.width / 2;
    const target = corn.x + corn.width / 2;
    if (target > centre + 10) control.direction = 1;
    else if (target < centre - 10) control.direction = -1;
  }
  return control;
}

/**
 * Set `world` to the named scene (start, play, end or escape; any other name is start)
 * and return the screen to draw over it and the best score / distance to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'escape') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { direction: 0, jump: false, slide: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 0, bestDist: 0 };
  }
  const sloppy = name === 'end';
  const jumpAhead = sloppy ? JUMP_AHEAD_SLOPPY : JUMP_AHEAD_GOOD;
  let escaped = false;
  for (let index = 0; index < LIMIT_SECONDS / STEP; index += 1) {
    const events = world.step(STEP, autopilot(world.state, jumpAhead, !sloppy), false);
    if (events & EVENT_ESCAPED) {
      escaped = true;
      break;
    }
    if (events & EVENT_OVER) break;
    if (name === 'play' && index >= PLAY_SECONDS / STEP) break;
    if (name === 'escape' && world.state.distance >= ESCAPE_M) break;
  }
  if (escaped || world.state.escaped) return { screen: SCREEN_ESCAPED, best: world.state.score, bestDist: world.state.distance };
  if (world.state.lives <= 0 || world.state.over) return { screen: SCREEN_OVER, best: world.state.score, bestDist: world.state.distance };
  return { screen: SCREEN_PLAY, best: world.state.score, bestDist: world.state.distance };
}
