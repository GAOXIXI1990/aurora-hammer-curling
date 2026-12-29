// Logic tests for Aurora Hammer physics + scoring (node --test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeStone, stepStone, collide, scoreEnd, settle, speed } from '../game/src/physics.js';
import { HOUSE, HACK, weightToSpeed } from '../game/src/config.js';

function slide(weight, spin, sweeping) {
  const s = makeStone(0, HACK.x, HACK.y);
  s.vx = weightToSpeed(weight); s.vy = 0; s.spin = spin; s.moving = true; s.delivered = true;
  for (let i = 0; i < 60 * 30 && s.moving; i++) stepStone(s, 1 / 60, sweeping);
  return s;
}
test('draw weight stops near the house, guard weight stops short', () => {
  const draw = slide(0.50, 0, false);
  assert.ok(Math.abs(draw.x - HOUSE.x) < 190, 'draw x=' + draw.x);
  const guard = slide(0.27, 0, false);
  assert.ok(guard.x < HOUSE.x - 200, 'guard x=' + guard.x);
  const takeout = slide(0.86, 0, false);
  assert.ok(takeout.x > HOUSE.x, 'takeout x=' + takeout.x);
});
test('spin curls the stone sideways, sweeping carries it farther', () => {
  const curled = slide(0.50, 0.8, false);
  assert.ok(Math.abs(curled.y - HACK.y) > 18, 'curl dy=' + (curled.y - HACK.y));
  const swept = slide(0.50, 0, true);
  const plain = slide(0.50, 0, false);
  assert.ok(swept.x > plain.x + 60, 'swept ' + swept.x + ' vs plain ' + plain.x);
  assert.ok(swept.brush.length > 10, 'brush trail recorded');
});
test('head-on collision transfers momentum (take-out)', () => {
  const a = makeStone(0, 900, HOUSE.y); a.vx = 420; a.moving = true;
  const b = makeStone(1, 930, HOUSE.y);
  const hit = collide(a, b);
  assert.ok(hit > 100);
  assert.ok(speed(b) > 300, 'target launched at ' + speed(b));
  assert.ok(speed(a) < 80, 'shooter stays, speed ' + speed(a));
});
test('only the closest team scores, counting inside the house', () => {
  const stones = [
    Object.assign(makeStone(0, HOUSE.x - 10, HOUSE.y), { delivered: true }),
    Object.assign(makeStone(0, HOUSE.x + 30, HOUSE.y + 20), { delivered: true }),
    Object.assign(makeStone(1, HOUSE.x + 70, HOUSE.y), { delivered: true }),
    Object.assign(makeStone(1, HOUSE.x - 300, HOUSE.y), { delivered: true }),
  ];
  const r = scoreEnd(stones);
  assert.equal(r.team, 0); assert.equal(r.points, 2);
});
test('stones past the back line are removed', () => {
  const s = Object.assign(makeStone(1, HOUSE.x + 220, HOUSE.y), { delivered: true });
  settle([s]); assert.equal(s.dead, true);
});
