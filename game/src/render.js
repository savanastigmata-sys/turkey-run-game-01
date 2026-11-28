// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. An autumn dusk farm in parallax (sky, sun, clouds, barn, fence, hay, pumpkins),
// a running turkey with a fanning tail, Farmer Joe chasing from behind, labelled
// obstacles, and a HUD that shows every system at once: score, distance to freedom,
// lives, level, speed, corn, best, the farmer gap and the combo.
import {
  ESCAPE_M, FARMER, FIELD, FONT, LIVES, PALETTE, PLAYER,
} from './config.js';
import { KIND_BRANCH, KIND_CORN, KIND_FEATHER, KIND_FENCE, KIND_HEART, KIND_KNIFE, KIND_OVEN, KIND_PIE, isBranch, isObstacle } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const distLabel = cachedLabel('');
  const levelLabel = cachedLabel('LV ');
  const speedLabel = cachedLabel('');
  const cornLabel = cachedLabel('');
  const bestLabel = cachedLabel('BEST ');
  const finalLabel = cachedLabel('SCORE ');
  const gapLabel = cachedLabel('');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = size + (weight || '');
    if (!fonts.has(key)) fonts.set(key, `${weight || ''} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function labelTag(value, cx, y, color) {
    context.font = `700 13px ${FONT}`;
    const w = context.measureText(value).width + 14;
    context.fillStyle = 'rgba(20,12,28,0.85)';
    context.beginPath();
    context.roundRect(cx - w / 2, y - 15, w, 19, 5);
    context.fill();
    context.fillStyle = color;
    context.textAlign = 'center';
    context.textBaseline = 'alphabetic';
    context.fillText(value, cx, y);
  }

  // --- scenery ------------------------------------------------------------
  function drawSky(state) {
    const grad = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.55, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low autumn sun.
    const sx = 1050;
    const sy = 150;
    const glow = context.createRadialGradient(sx, sy, 10, sx, sy, 150);
    glow.addColorStop(0, PALETTE.sunGlow);
    glow.addColorStop(1, 'rgba(255,157,69,0)');
    context.fillStyle = glow;
    context.fillRect(sx - 150, sy - 150, 300, 300);
    context.fillStyle = PALETTE.sun;
    context.beginPath();
    context.arc(sx, sy, 44, 0, Math.PI * 2);
    context.fill();
    // Drifting clouds.
    context.fillStyle = PALETTE.cloud;
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 340 - state.scroll * 0.12) % 1500 + 1500) % 1500 - 110;
      const cy = 60 + i * 38;
      context.beginPath();
      context.ellipse(cx, cy, 62, 16, 0, 0, Math.PI * 2);
      context.ellipse(cx + 34, cy + 6, 44, 13, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Far hills.
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      context.lineTo(x, FIELD.groundY - 90 - Math.sin((x + state.scroll * 0.2) * 0.004) * 34);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
  }

  function drawBarn(state) {
    const bx = ((220 - state.scroll * 0.35) % 1700 + 1700) % 1700 - 220;
    const by = FIELD.groundY - 150;
    context.fillStyle = PALETTE.barn;
    context.fillRect(bx, by, 190, 150);
    context.fillStyle = PALETTE.barnRoof;
    context.beginPath();
    context.moveTo(bx - 12, by);
    context.lineTo(bx + 95, by - 62);
    context.lineTo(bx + 202, by);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.barnTrim;
    context.fillRect(bx + 80, by + 70, 34, 80);
    context.fillRect(bx + 20, by + 24, 40, 40);
    context.fillRect(bx + 130, by + 24, 40, 40);
    context.fillStyle = PALETTE.text;
    text('BARN', bx + 95, by + 62, 15, PALETTE.text, 'center', '700');
    // Silo next to the barn: wide and squat with bands, so it reads as a silo.
    context.fillStyle = PALETTE.silo;
    context.beginPath();
    context.ellipse(bx + 246, by + 30, 34, 100, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#8f897d';
    context.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      context.beginPath();
      context.moveTo(bx + 214, by - 16 + i * 48);
      context.lineTo(bx + 278, by - 16 + i * 48);
      context.stroke();
    }
    context.fillStyle = PALETTE.barnRoof;
    context.beginPath();
    context.ellipse(bx + 246, by - 68, 34, 13, 0, Math.PI, 0);
    context.fill();
  }

  function drawGround(state) {
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.groundTop;
    context.fillRect(0, FIELD.groundY, FIELD.width, 10);
    // Fence posts scrolling past.
    context.fillStyle = PALETTE.fence;
    for (let x = -((state.scroll * 0.6) % 120); x < FIELD.width; x += 120) {
      context.fillRect(x, FIELD.groundY - 34, 8, 34);
    }
    context.fillRect(0, FIELD.groundY - 26, FIELD.width, 5);
    // Hay bales and pumpkins on the ground.
    for (let i = 0; i < 4; i += 1) {
      const hx = ((i * 430 + 180 - state.scroll) % 1700 + 1700) % 1700 - 100;
      context.fillStyle = PALETTE.hay;
      context.beginPath();
      context.arc(hx, FIELD.groundY + 30, 26, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#b98a2e';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(hx, FIELD.groundY + 30, 18, 0, Math.PI * 2);
      context.stroke();
      const px = ((i * 430 + 520 - state.scroll) % 1700 + 1700) % 1700 - 100;
      context.fillStyle = PALETTE.pumpkin;
      context.beginPath();
      context.ellipse(px, FIELD.groundY + 38, 20, 15, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.grassDark;
      context.fillRect(px - 2, FIELD.groundY + 18, 4, 10);
    }
    // Grass tufts.
    context.strokeStyle = PALETTE.grass;
    context.lineWidth = 2;
    for (let x = -((state.scroll) % 90); x < FIELD.width; x += 90) {
      context.beginPath();
      context.moveTo(x, FIELD.groundY + 2);
      context.lineTo(x - 5, FIELD.groundY - 8);
      context.moveTo(x + 6, FIELD.groundY + 2);
      context.lineTo(x + 10, FIELD.groundY - 7);
      context.stroke();
    }
    // Falling autumn leaves.
    for (let i = 0; i < 14; i += 1) {
      const lx = ((i * 197 + 60 - state.scroll * 0.85) % 1400 + 1400) % 1400 - 60;
      const ly = ((i * 131 + state.scroll * 0.55) % 620) + 20;
      context.fillStyle = PALETTE.leaf[i % PALETTE.leaf.length];
      context.save();
      context.translate(lx, ly);
      context.rotate(Math.sin((state.scroll + i * 40) * 0.01) * 0.7);
      context.fillRect(-5, -3, 10, 6);
      context.restore();
    }
  }

  // --- characters ---------------------------------------------------------
  function drawTurkey(player) {
    const cx = player.x + player.width / 2;
    const ground = FIELD.groundY;
    const run = player.runPhase;
    const bob = player.grounded && !player.sliding ? Math.sin(run * 2) * 2 : 0;
    const base = player.grounded ? ground : player.y + PLAYER.height;
    const top = base - PLAYER.height + bob;
    if (player.sliding) {
      // Low slide: body flattened, tail up behind.
      context.fillStyle = PALETTE.turkeyBody;
      context.beginPath();
      context.ellipse(cx, ground - 16, 36, 15, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.turkeyTail[1];
      for (let i = 0; i < 3; i += 1) {
        context.beginPath();
        context.ellipse(cx - 34 - i * 4, ground - 26 - i * 6, 12, 5, -0.5, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = PALETTE.turkeyHead;
      context.beginPath();
      context.arc(cx + 32, ground - 22, 11, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.turkeyBeak;
      context.beginPath();
      context.moveTo(cx + 42, ground - 24);
      context.lineTo(cx + 54, ground - 20);
      context.lineTo(cx + 42, ground - 17);
      context.closePath();
      context.fill();
      return;
    }
    // Tail fan.
    for (let i = 0; i < 5; i += 1) {
      context.fillStyle = PALETTE.turkeyTail[i];
      context.save();
      context.translate(cx - 16, base - 34);
      context.rotate(-0.9 + i * 0.45);
      context.beginPath();
      context.ellipse(0, -26, 11, 30, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Legs (running cycle, tucked when airborne).
    context.strokeStyle = PALETTE.turkeyLeg;
    context.lineWidth = 5;
    context.lineCap = 'round';
    const legSwing = player.grounded ? Math.sin(run * 2) * 10 : 6;
    context.beginPath();
    context.moveTo(cx - 6, base - 14);
    context.lineTo(cx - 6 + legSwing, base);
    context.moveTo(cx + 8, base - 14);
    context.lineTo(cx + 8 - legSwing, base);
    context.stroke();
    // Body.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(cx, base - 26, 26, 22, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(cx, base - 18, 20, 12, 0, 0, Math.PI);
    context.fill();
    // Wing (raised when jumping).
    context.fillStyle = PALETTE.turkeyDark;
    context.save();
    context.translate(cx - 4, base - 30);
    context.rotate(player.grounded ? -0.4 + Math.sin(run * 2) * 0.15 : -1.1);
    context.beginPath();
    context.ellipse(-8, 0, 16, 9, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
    // Head, beak, wattle, eye.
    context.fillStyle = PALETTE.turkeyHead;
    context.beginPath();
    context.arc(cx + 18, top + 8, 12, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#222';
    context.beginPath();
    context.arc(cx + 22, top + 5, 2.4, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyBeak;
    context.beginPath();
    context.moveTo(cx + 28, top + 8);
    context.lineTo(cx + 42, top + 11);
    context.lineTo(cx + 28, top + 14);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.turkeyWattle;
    context.beginPath();
    context.ellipse(cx + 24, top + 18, 4, 7, 0.3, 0, Math.PI * 2);
    context.fill();
    // Shield bubble.
    if (player.shield > 0) {
      context.strokeStyle = 'rgba(255,215,106,0.9)';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(cx, base - 30, 52, 0, Math.PI * 2);
      context.stroke();
    }
  }

  function drawFarmer(state) {
    const player = state.player;
    const gap = state.farmerGap;
    const fx = player.x - 52 - gap * FARMER.pxPerM;
    if (fx < -140) return; // too far behind to see
    const ground = FIELD.groundY;
    const run = player.runPhase * 1.15;
    const legSwing = Math.sin(run * 2) * 12;
    // Legs.
    context.strokeStyle = PALETTE.farmerOveralls;
    context.lineWidth = 9;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(fx + 20, ground - 46);
    context.lineTo(fx + 20 + legSwing, ground);
    context.moveTo(fx + 36, ground - 46);
    context.lineTo(fx + 36 - legSwing, ground);
    context.stroke();
    // Body: overalls + shirt.
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(fx + 12, ground - 92, 32, 48);
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(fx + 10, ground - 104, 36, 18);
    // Head + beard + straw hat.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(fx + 28, ground - 116, 14, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.farmerBeard;
    context.beginPath();
    context.ellipse(fx + 30, ground - 104, 10, 7, 0, 0, Math.PI);
    context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(fx + 28, ground - 126, 24, 6, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(fx + 16, ground - 142, 24, 16);
    // Pitchfork, raised and chasing.
    context.strokeStyle = '#8a6a35';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(fx + 48, ground - 60);
    context.lineTo(fx + 62, ground - 150);
    context.stroke();
    context.strokeStyle = '#dfe3ea';
    context.lineWidth = 3;
    for (let t = -1; t <= 1; t += 1) {
      context.beginPath();
      context.moveTo(fx + 62 + t * 6, ground - 150);
      context.lineTo(fx + 62 + t * 6, ground - 166);
      context.stroke();
    }
    labelTag('FARMER JOE', Math.max(64, fx + 28), ground - 168, PALETTE.danger);
  }

  // --- obstacles & pickups --------------------------------------------------
  function drawOven(item) {
    context.fillStyle = PALETTE.oven;
    context.fillRect(item.x, item.y, item.width, item.height);
    context.fillStyle = '#2c2c33';
    context.fillRect(item.x + 6, item.y + 6, item.width - 12, 18);
    // Fire glow in the oven window.
    context.fillStyle = PALETTE.ovenFire;
    context.beginPath();
    context.arc(item.x + item.width / 2, item.y + 58, 14 + Math.sin(item.phase + item.x * 0.05) * 3, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.ovenHot;
    context.fillRect(item.x + 14, item.y + 44, item.width - 28, 30);
    context.fillStyle = PALETTE.ovenFire;
    context.fillRect(item.x + 20, item.y + 50, item.width - 40, 18);
    context.fillStyle = '#2c2c33';
    context.fillRect(item.x + item.width - 18, item.y - 16, 12, 18);
    labelTag('HOT OVEN — JUMP!', item.x + item.width / 2, item.y - 22, PALETTE.ovenFire);
  }

  function drawKnife(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    context.save();
    context.translate(cx, cy);
    context.rotate(Math.sin(item.phase + item.x * 0.03) * 0.25 - 0.5);
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(-30, -6, 22, 12);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(-8, -11);
    context.lineTo(30, 0);
    context.lineTo(-8, 11);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.knifeEdge;
    context.beginPath();
    context.moveTo(-8, 8);
    context.lineTo(26, 0);
    context.lineTo(-8, 11);
    context.closePath();
    context.fill();
    context.restore();
    labelTag('CARVING KNIFE', cx, item.y - 10, '#e8ecf2');
  }

  function drawFence(item) {
    context.fillStyle = PALETTE.fence;
    context.fillRect(item.x + 4, item.y, 8, item.height);
    context.fillRect(item.x + item.width - 12, item.y, 8, item.height);
    context.fillRect(item.x, item.y + 12, item.width, 8);
    context.fillRect(item.x, item.y + 34, item.width, 8);
    labelTag('FENCE', item.x + item.width / 2, item.y - 10, PALETTE.fence);
  }

  function drawBranch(item) {
    // Limb across the top, leaves hanging to the branch bottom.
    context.fillStyle = PALETTE.branch;
    context.fillRect(item.x - 30, item.y - 8, item.width + 60, 14);
    context.fillRect(item.x + 6, item.y, 10, item.height);
    context.fillRect(item.x + item.width - 16, item.y, 10, item.height);
    context.fillStyle = PALETTE.branchLeaf;
    for (let i = 0; i < 5; i += 1) {
      context.beginPath();
      context.ellipse(item.x + 8 + i * 14, item.y + item.height - 6, 12, 9, 0, 0, Math.PI * 2);
      context.fill();
    }
    labelTag('LOW BRANCH — SLIDE!', item.x + item.width / 2, item.y + item.height + 18, PALETTE.good);
  }

  function drawPickup(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    const bob = Math.sin(item.phase + item.x * 0.04) * 3;
    if (item.kind === KIND_CORN) {
      context.fillStyle = PALETTE.cornHusk;
      context.beginPath();
      context.moveTo(cx - 10, cy + 8);
      context.lineTo(cx - 18, cy + 16);
      context.lineTo(cx - 6, cy + 12);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.corn;
      context.beginPath();
      context.ellipse(cx, cy + bob, 11, 15, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#d8a92e';
      context.fillRect(cx - 1, cy - 10 + bob, 2, 20);
    } else if (item.kind === KIND_PIE) {
      context.fillStyle = PALETTE.pie;
      context.beginPath();
      context.moveTo(cx - 14, cy + 10 + bob);
      context.lineTo(cx + 14, cy + 10 + bob);
      context.lineTo(cx, cy - 12 + bob);
      context.closePath();
      context.fill();
      context.fillStyle = '#a86a1e';
      context.fillRect(cx - 14, cy + 8 + bob, 28, 5);
      labelTag('PIE +25', cx, cy - 24 + bob, PALETTE.pie);
    } else if (item.kind === KIND_FEATHER) {
      context.save();
      context.shadowColor = PALETTE.feather;
      context.shadowBlur = 14;
      context.fillStyle = PALETTE.feather;
      context.beginPath();
      context.ellipse(cx, cy + bob, 9, 16, 0.5, 0, Math.PI * 2);
      context.fill();
      context.restore();
      labelTag('GOLDEN FEATHER — SHIELD!', cx, cy - 30 + bob, PALETTE.feather);
    } else if (item.kind === KIND_HEART) {
      context.fillStyle = PALETTE.heart;
      context.beginPath();
      context.moveTo(cx, cy + 10 + bob);
      context.bezierCurveTo(cx - 16, cy - 4 + bob, cx - 8, cy - 16 + bob, cx, cy - 6 + bob);
      context.bezierCurveTo(cx + 8, cy - 16 + bob, cx + 16, cy - 4 + bob, cx, cy + 10 + bob);
      context.fill();
      labelTag('+1 LIFE', cx, cy - 26 + bob, PALETTE.heart);
    }
  }

  function drawField(state) {
    drawSky(state);
    drawBarn(state);
    drawGround(state);
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_OVEN) drawOven(item);
      else if (item.kind === KIND_KNIFE) drawKnife(item);
      else if (item.kind === KIND_FENCE) drawFence(item);
      else if (item.kind === KIND_BRANCH) drawBranch(item);
      else drawPickup(item);
    }
    drawFarmer(state);
    const player = state.player;
    if (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1) drawTurkey(player);
  }

  // --- HUD ------------------------------------------------------------------
  function drawHeart(x, y, size, filled) {
    context.fillStyle = filled ? PALETTE.heart : 'rgba(120,110,120,0.7)';
    context.beginPath();
    context.moveTo(x, y + size * 0.7);
    context.bezierCurveTo(x - size, y, x - size * 0.45, y - size * 0.7, x, y - size * 0.15);
    context.bezierCurveTo(x + size * 0.45, y - size * 0.7, x + size, y, x, y + size * 0.7);
    context.fill();
  }

  function drawHud(state, best) {
    context.fillStyle = PALETTE.hudBar;
    context.fillRect(0, 0, FIELD.width, 64);
    context.fillStyle = PALETTE.hudEdge;
    context.fillRect(0, 64, FIELD.width, 3);
    context.textBaseline = 'alphabetic';
    // Score (left).
    text(scoreLabel(state.score), 20, 30, 26, PALETTE.text, 'left', '700');
    text('DIST ' + Math.floor(state.distance) + ' m / ' + ESCAPE_M + ' m', 20, 54, 15, PALETTE.muted, 'left');
    // Distance progress bar to freedom (centre-left).
    const barX = 280;
    const barW = 280;
    const frac = Math.min(1, state.distance / ESCAPE_M);
    context.fillStyle = '#3a2a44';
    context.beginPath();
    context.roundRect(barX, 14, barW, 20, 10);
    context.fill();
    context.fillStyle = frac > 0.75 ? PALETTE.good : PALETTE.sun;
    context.beginPath();
    context.roundRect(barX, 14, Math.max(20, barW * frac), 20, 10);
    context.fill();
    // White text with a dark outline, readable over both the fill and the track.
    context.font = '700 13px ' + FONT;
    context.textAlign = 'center';
    context.textBaseline = 'alphabetic';
    context.lineWidth = 3;
    context.strokeStyle = 'rgba(20,12,28,0.9)';
    context.strokeText('FREEDOM', barX + barW / 2, 29);
    context.fillStyle = PALETTE.text;
    context.fillText('FREEDOM', barX + barW / 2, 29);
    text('ESCAPE ' + ESCAPE_M + ' m', barX + barW + 10, 29, 13, PALETTE.text, 'left', '700');
    // Level + speed (centre).
    text(levelLabel(state.level), 700, 30, 24, PALETTE.text, 'left', '700');
    text(speedLabel(Math.round(state.speed * 0.09) + ' km/h'), 700, 54, 15, PALETTE.muted, 'left');
    // Corn + combo.
    text(cornLabel('CORN ' + state.corn), 830, 30, 22, PALETTE.corn, 'left', '700');
    const mult = state.combo >= 4 ? 'COMBO x' + (1 + Math.min(2, Math.floor(state.combo / 4))) + ' (' + state.combo + ')' : 'COMBO x1';
    text(mult, 830, 54, 15, state.combo >= 4 ? PALETTE.feather : PALETTE.muted, 'left');
    // Lives hearts (right).
    const heartY = 34;
    for (let life = 0; life < Math.max(LIVES, state.lives); life += 1) {
      drawHeart(1060 + life * 30, heartY, 11, life < state.lives);
    }
    text('BEST ' + Math.max(best, state.score), 1256, 30, 20, PALETTE.text, 'right', '700');
    // Farmer gap meter (right, second row): label left, bar right, no overlap.
    const gapFrac = state.farmerGap / FARMER.maxGap;
    const gapColor = state.farmerGap <= 6 ? PALETTE.danger : state.farmerGap <= 11 ? PALETTE.sun : PALETTE.good;
    text(gapLabel('FARMER ' + state.farmerGap.toFixed(0) + 'm BEHIND'), 1050, 58, 13, gapColor, 'left', '700');
    context.fillStyle = '#3a2a44';
    context.beginPath();
    context.roundRect(1186, 46, 70, 8, 4);
    context.fill();
    context.fillStyle = gapColor;
    context.beginPath();
    context.roundRect(1186, 46, 70 * gapFrac, 8, 4);
    context.fill();
    // Shield timer.
    if (state.player.shield > 0) {
      text('SHIELD ' + state.player.shield.toFixed(0) + 's', 1256, 56, 15, PALETTE.feather, 'right', '700');
    }
    // Bottom hint bar during play.
    context.fillStyle = 'rgba(20,12,28,0.6)';
    context.fillRect(0, FIELD.height - 30, FIELD.width, 30);
    text('SPACE / UP jump    DOWN slide    LEFT / RIGHT nudge    P pause    M mute', FIELD.width / 2, FIELD.height - 10, 15, PALETTE.muted, 'center');
  }

  // --- panels ---------------------------------------------------------------
  function drawPanel(title, lines, prompt, accent) {
    const width = 780;
    const lineH = 30;
    const height = 150 + lines.length * lineH + 64;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.beginPath();
    context.roundRect(x, y, width, height, 16);
    context.fill();
    context.strokeStyle = accent || PALETTE.hudEdge;
    context.lineWidth = 3;
    context.stroke();
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.text, 'center', '700');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 128 + index * lineH, 20, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 30, 23, PALETTE.corn, 'center', '700');
  }

  const TITLE_LINES = [
    'Thanksgiving is coming — and YOU are the main course.',
    'Outrun Farmer Joe for 1500 m and escape the farm for good.',
    'Jump the HOT OVENS, CARVING KNIVES and FENCES.',
    'Slide under the LOW BRANCHES. Grab CORN, PIE and GOLDEN FEATHERS.',
    'SPACE / UP jump  •  DOWN slide  •  LEFT / RIGHT nudge  •  P pause',
    '',
  ];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, bestDist) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[5] = bestLabel(best) + '   •   BEST DISTANCE ' + Math.floor(bestDist) + ' m';
      drawPanel('GOBBLE DASH', TITLE_LINES, 'Press SPACE or click to start the escape', PALETTE.hudEdge);
      return;
    }
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The farm waits. Farmer Joe does not.', ''], 'Press P to keep running', PALETTE.hudEdge);
    } else if (screen === SCREEN_OVER) {
      const lines = [
        state.cause === 'caught by Farmer Joe' ? 'Farmer Joe grabbed you by the tail feathers.' : 'Three hard knocks — the oven wins this time.',
        finalLabel(state.score) + '   •   DISTANCE ' + Math.floor(state.distance) + ' m / ' + ESCAPE_M + ' m',
        'CORN ' + state.corn + '   •   PIES ' + state.pies + '   •   BEST COMBO x' + (1 + Math.min(2, Math.floor(state.bestCombo / 4))),
        bestLabel(Math.max(best, state.score)) + '   •   LEVEL ' + state.level,
      ];
      drawPanel('CAUGHT FOR DINNER!', lines, 'Press SPACE or click to run again', PALETTE.danger);
    } else if (screen === SCREEN_ESCAPED) {
      const lines = [
        'You outran Farmer Joe, the ovens and every carving knife!',
        'Thanksgiving is cancelled — at least for this turkey.',
        finalLabel(state.score) + '   •   DISTANCE ' + Math.floor(state.distance) + ' m',
        'CORN ' + state.corn + '   •   PIES ' + state.pies + '   •   BEST COMBO x' + (1 + Math.min(2, Math.floor(state.bestCombo / 4))),
        bestLabel(Math.max(best, state.score)) + '   •   LEVEL ' + state.level,
      ];
      drawPanel('FREEDOM! YOU ESCAPED!', lines, 'Press SPACE or click to run again', PALETTE.good);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
