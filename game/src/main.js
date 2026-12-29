// Aurora Hammer — match flow: aim, deliver, sweep, collide, score.
// You skip Ember (orange) against the Glacier AI over 4 ends. The team
// that scores gives up the hammer; a blank end keeps it where it is.
import { W, H, HOUSE, HACK, STONE_R, ENDS, STONES_PER_END, TEAMS, CALLS, clamp, weightToSpeed } from './config.js';
import { makeStone, stepStone, collide, settle, scoreEnd, speed } from './physics.js';
import { planShot, AI_CALL_TEXT } from './ai.js';
import { drawBackdrop, drawSheet } from './render.js';
import { drawStone, drawTrails, drawAim, drawSweepers, drawScoreboard, drawControls, panel } from './render2.js';
import { ensureAudio, clack, chime, setBrush, toggleMute } from './audio.js';
import { drawFrame, bindInput, poseShot } from './main2.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  phase: 'title', end: 1, hammer: 0, thrown: [0, 0], stones: [],
  endScores: [], totals: [0, 0], turn: 0, weight: 0.5, spin: 0.45,
  aimAngle: 0, mouse: { x: HOUSE.x, y: HOUSE.y }, call: 'draw',
  sweeping: false, sweepHeat: 0, banner: '', bannerT: 0, aiTimer: 0,
  aiPlan: null, live: null, shake: 0, message: 'Click or press Enter to take the ice.',
  muted: false, time: 0, endResult: null,
};

function deliveryOrder() {
  // Hammer team throws last in the end, so it delivers second each round.
  const first = 1 - state.hammer;
  const order = [];
  for (let i = 0; i < STONES_PER_END; i++) order.push(first, state.hammer);
  return order;
}
function nextTurn() {
  const order = deliveryOrder();
  const idx = state.thrown[0] + state.thrown[1];
  if (idx >= order.length) return finishEnd();
  state.turn = order[idx];
  if (state.turn === 0) {
    state.phase = 'aim';
    state.message = 'Aim with the mouse · wheel sets weight · A/D curl · click or SPACE delivers.';
  } else {
    state.phase = 'aiAim'; state.aiTimer = 1.15;
    state.aiPlan = planShot(state);
    state.message = AI_CALL_TEXT[state.aiPlan.call];
  }
}
function deliver(team, angle, weight, spin) {
  const s = makeStone(team, HACK.x, HACK.y);
  const sp = weightToSpeed(weight);
  s.vx = Math.cos(angle) * sp; s.vy = Math.sin(angle) * sp;
  s.spin = spin; s.moving = true; s.delivered = true;
  state.stones.push(s); state.live = s; state.thrown[team]++;
  state.phase = 'slide'; state.sweepHeat = 0;
  state.message = team === 0
    ? 'Stone away! Hold SPACE / mouse and scrub to sweep it farther & straighter.'
    : 'Glacier stone running — watch the line…';
}
function finishEnd() {
  const result = scoreEnd(state.stones);
  const row = [0, 0];
  if (result.team >= 0) { row[result.team] = result.points; state.hammer = 1 - result.team; }
  state.endScores[state.end - 1] = row;
  state.totals[0] += row[0]; state.totals[1] += row[1];
  state.endResult = result;
  state.phase = 'endScore'; state.bannerT = 3.4;
  state.banner = result.team === -1 ? 'BLANK END — hammer stays with ' + TEAMS[state.hammer].name
    : TEAMS[result.team].name + ' scores ' + result.points + '!';
  chime(result.team === 0);
}
function nextEnd() {
  if (state.end >= ENDS) {
    state.phase = 'matchOver';
    state.banner = state.totals[0] > state.totals[1] ? 'EMBER WINS THE AURORA CUP 🏆'
      : state.totals[1] > state.totals[0] ? 'GLACIER TAKES THE CUP' : 'A DRAWN MATCH — honours shared';
    return;
  }
  state.end++; state.stones = []; state.thrown = [0, 0]; state.live = null;
  nextTurn();
}
function resetMatch() {
  state.end = 1; state.hammer = 0; state.thrown = [0, 0]; state.stones = [];
  state.endScores = []; state.totals = [0, 0]; state.live = null;
  nextTurn();
}

function update(dt) {
  state.time += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
  if (state.phase === 'aim') {
    state.aimAngle = Math.atan2(state.mouse.y - HACK.y, state.mouse.x - HACK.x);
    state.aimAngle = clamp(state.aimAngle, -0.30, 0.30);
  }
  if (state.phase === 'aiAim') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0 && state.aiPlan) {
      const p = state.aiPlan; state.aiPlan = null;
      deliver(1, p.angle, p.weight, p.spin);
    }
  }
  if (state.phase === 'slide') {
    const sweepingNow = state.sweeping && state.live && state.live.team === 0 && speed(state.live) > 30;
    state.sweepHeat = clamp(state.sweepHeat + (sweepingNow ? dt * 0.55 : -dt * 0.8), 0, 1);
    setBrush(sweepingNow);
    for (let sub = 0; sub < 3; sub++) {
      for (const s of state.stones) stepStone(s, dt / 3, sweepingNow && s === state.live);
      for (let i = 0; i < state.stones.length; i++)
        for (let j = i + 1; j < state.stones.length; j++) {
          const hit = collide(state.stones[i], state.stones[j]);
          if (hit > 26) { clack(hit); state.shake = Math.min(5, hit / 90); }
        }
    }
    for (const s of state.stones) {
      for (const b of s.brush) b.a = Math.max(0.28, b.a - dt * 0.05);
    }
    if (!state.stones.some(s => s.moving)) {
      setBrush(false); settle(state.stones);
      const live = state.live;
      if (live && live.dead) state.message = 'Hogged / out of play — that stone is removed.';
      state.live = null; state.sweeping = false;
      setTimeout(() => { if (state.phase === 'slide') nextTurn(); }, 650);
      state.phase = 'settle';
    }
  }
  if (state.phase === 'endScore') {
    state.bannerT -= dt;
    if (state.bannerT <= 0) nextEnd();
  }
}

function setCall(key) {
  if (!CALLS[key]) return;
  state.call = key;
  state.weight = CALLS[key].weight;
  if (key === 'takeout') {
    const target = state.stones.filter(s => !s.dead && s.team === 1)
      .sort((a, b) => Math.hypot(a.x - HOUSE.x, a.y - HOUSE.y) -
                      Math.hypot(b.x - HOUSE.x, b.y - HOUSE.y))[0];
    if (target) state.mouse = { x: target.x, y: target.y };
  }
  state.message = CALLS[key].label + ' called — ' + CALLS[key].hint + '. Adjust, then deliver.';
}
bindInput(canvas, state, {
  start: () => { ensureAudio(); resetMatch(); },
  setCall,
  deliver: () => deliver(0, state.aimAngle, state.weight, state.spin),
});
if (shot) poseShot(state, shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!shot) update(dt); else state.time += dt;
  drawFrame(g, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
