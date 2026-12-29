// Stone physics: ice friction, curl from rotation, sweeping, collisions.
// A stone is {x,y,vx,vy,spin,team,moving,dead,trail[]}. Spin is -1..1;
// positive spin curls the stone toward the bottom of the sheet late,
// when friction bites — exactly when a real stone starts to bend.
import { SHEET, HOUSE, STONE_R, HOG_X, BACK_X, clamp } from './config.js';

const FRICTION = 140;       // px/s^2 on unswept pebbled ice
const SWEPT_FRICTION = 72;  // a brushed lane is faster and straighter
const CURL = 26;            // lateral px/s^2 at full spin, slow stone
const REST = 0.92;          // granite-on-granite restitution

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: 0, moving: false,
           dead: false, delivered: false, trail: [], brush: [] };
}
export function speed(s) { return Math.hypot(s.vx, s.vy); }

export function stepStone(s, dt, sweeping) {
  if (!s.moving || s.dead) return;
  const sp = speed(s);
  if (sp < 4) { s.vx = 0; s.vy = 0; s.moving = false; return; }
  const ux = s.vx / sp, uy = s.vy / sp;
  // Curl grows as the stone slows: bend = spin * CURL * (1 - sp/700).
  const bend = s.spin * CURL * clamp(1 - sp / 720, 0.08, 1) * (sweeping ? 0.35 : 1);
  s.vx += -uy * bend * dt;
  s.vy += ux * bend * dt;
  const fr = sweeping ? SWEPT_FRICTION : FRICTION;
  const drop = Math.min(sp, fr * dt);
  s.vx -= ux * drop; s.vy -= uy * drop;
  s.x += s.vx * dt; s.y += s.vy * dt;
  s.angle += s.spin * dt * 1.6;
  s.trail.push({ x: s.x, y: s.y, a: 0.5 });
  if (s.trail.length > 90) s.trail.shift();
  if (sweeping) {
    // The brush works just ahead of the stone; its streaks stay on the
    // ice as a fading trail the screenshots (and the player) can read.
    s.brush.push({ x: s.x + ux * 30, y: s.y + uy * 30, a: 0.85, w: 13 });
    if (s.brush.length > 140) s.brush.shift();
  }
}

// Equal-mass elastic collision with a little energy loss. Returns the
// impact strength so the caller can play the granite clack + shake.
export function collide(a, b) {
  if (a.dead || b.dead) return 0;
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  if (d === 0 || d >= STONE_R * 2) return 0;
  const nx = dx / d, ny = dy / d;
  const overlap = STONE_R * 2 - d;
  a.x -= nx * overlap / 2; a.y -= ny * overlap / 2;
  b.x += nx * overlap / 2; b.y += ny * overlap / 2;
  const rvn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (rvn >= 0) return 0;
  const j = -(1 + REST) * rvn / 2;
  a.vx -= j * nx; a.vy -= j * ny;
  b.vx += j * nx; b.vy += j * ny;
  a.moving = speed(a) > 4; b.moving = speed(b) > 4;
  b.spin = clamp(b.spin + (a.spin * 0.3), -1, 1);
  return Math.abs(rvn);
}

export function settle(stones) {
  // Out of play: past the back line, off the sheet sides, or a delivered
  // stone that never crossed the hog line and touches nothing.
  for (const s of stones) {
    if (s.dead || s.moving) continue;
    if (s.x > BACK_X || s.y < SHEET.y + 6 || s.y > SHEET.y + SHEET.h - 6) s.dead = true;
    if (s.delivered && s.x < HOG_X - STONE_R) {
      const touching = stones.some(o => o !== s && !o.dead &&
        Math.hypot(o.x - s.x, o.y - s.y) < STONE_R * 2 + 2);
      if (!touching && s.x > HOG_X - 260) s.dead = true; // hogged out
    }
  }
}

// Score an end: only the team with the closest stone counts, one point
// per stone inside the house closer than the opponent's best.
export function scoreEnd(stones) {
  const live = stones.filter(s => !s.dead &&
    Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) <= HOUSE.rings[0] + STONE_R);
  if (!live.length) return { team: -1, points: 0, ranked: [] };
  const ranked = live.map(s => ({ s, d: Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) }))
                     .sort((a, b) => a.d - b.d);
  const winner = ranked[0].s.team;
  let points = 0;
  for (const r of ranked) { if (r.s.team === winner) points++; else break; }
  return { team: winner, points, ranked };
}
export function shotStone(stones, team) {
  const live = stones.filter(s => !s.dead && s.team === team);
  if (!live.length) return null;
  return live.sort((a, b) =>
    Math.hypot(a.x - HOUSE.x, a.y - HOUSE.y) - Math.hypot(b.x - HOUSE.x, b.y - HOUSE.y))[0];
}
