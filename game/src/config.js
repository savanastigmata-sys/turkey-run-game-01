// Gobble Dash — The Great Turkey Escape. Every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size. The turkey auto-runs to the right while
// the farm scrolls past; the player jumps, slides and nudges to survive 1500 m of farm.

export const FIELD = { width: 1280, height: 720, groundY: 664 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels of scrolling per metre of escape distance. */
export const PX_PER_M = 14;

/** Distance that means freedom: reach it and the turkey escapes Thanksgiving. */
export const ESCAPE_M = 1500;

export const PLAYER = {
  x: 230,
  minX: 170,
  maxX: 430,
  width: 66,
  height: 62,
  slideHeight: 32,
  speed: 300,
  jumpVelocity: 1300,
  gravity: 2500,
  invulnerable: 1.6,
  slideTime: 0.55,
};

export const LIVES = 3;

/** Farmer Joe starts this many metres behind the turkey; 0 m means caught. */
export const FARMER = { startGap: 18, maxGap: 26, hitLoss: 5, recoverPerSec: 0.3, pxPerM: 9 };

/** Scroll speed (px/s) at level 1, growth per level, and the cap. */
export const SPEED = { base: 340, perLevel: 26, max: 660 };

/** A level every LEVEL_M metres of escape. */
export const LEVEL_M = 200;
export const LEVEL_MAX = 12;

/** Spawn pacing (seconds between spawns, shrinking with level). */
export const SPAWN = { obstacle: 1.15, obstacleScale: 0.9, minObstacle: 0.5, pickup: 1.5, pickupJitter: 0.9 };

export const SCORE = { perMetre: 1, corn: 10, pie: 25, feather: 50, heart: 15 };

/** How many entities can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 96;

export const PALETTE = {
  backdrop: '#1a1026',
  skyTop: '#2b1a4d',
  skyMid: '#b34a2e',
  skyLow: '#e8913a',
  sun: '#ffd76a',
  sunGlow: '#ff9d45',
  cloud: '#f7d9b0',
  hillFar: '#5c3a5e',
  hillNear: '#7a4a2e',
  barn: '#8e2f23',
  barnRoof: '#5e1d16',
  barnTrim: '#f3e2c7',
  silo: '#b9b3a8',
  ground: '#6b4a26',
  groundTop: '#8a6a35',
  grass: '#7fae4c',
  grassDark: '#5d8a37',
  fence: '#a9804f',
  hay: '#e8b64c',
  pumpkin: '#e8762a',
  leaf: ['#e8a33c', '#d2691e', '#c94f2e', '#e8c33c'],
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d20',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c94f2e', '#7a4a26'],
  turkeyHead: '#e8e2d5',
  turkeyBeak: '#e8913a',
  turkeyWattle: '#e5534b',
  turkeyLeg: '#e8a33c',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#2e4a7a',
  farmerHat: '#e8c33c',
  farmerSkin: '#e8b88a',
  farmerBeard: '#d8d0c0',
  oven: '#4a4a52',
  ovenHot: '#e5534b',
  ovenFire: '#ffb03a',
  knife: '#dfe3ea',
  knifeEdge: '#f5f7fa',
  knifeHandle: '#7a4a26',
  branch: '#5d4023',
  branchLeaf: '#5d8a37',
  corn: '#f2c94c',
  cornHusk: '#7fae4c',
  pie: '#e8a33c',
  feather: '#ffd76a',
  heart: '#e5534b',
  panel: '#241a2e',
  panelEdge: '#e8a33c',
  text: '#fdf6e3',
  muted: '#d8c9a8',
  danger: '#ff5a4b',
  good: '#7fd65a',
  hudBar: 'rgba(20, 12, 28, 0.82)',
  hudEdge: '#e8a33c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
export const BEST_DIST_KEY = 'gobble-dash.best-distance';
