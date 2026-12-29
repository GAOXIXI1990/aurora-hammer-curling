// Drawing the frame + input + deterministic screenshot scenes.
// Screenshot scenes (?shot=cover|sweep|takeout|score) pose real stones
// through the same physics/render path, so captures show the true game.
import { W, H, HOUSE, HACK, TEAMS, CALLS, clamp } from './config.js';
import { makeStone, scoreEnd } from './physics.js';
import { drawBackdrop, drawSheet } from './render.js';
import { drawStone, drawTrails, drawAim, drawSweepers, drawScoreboard, drawControls, panel } from './render2.js';
import { ensureAudio, toggleMute, setBrush } from './audio.js';

export function drawFrame(g, state) {
  g.save();
  if (state.shake > 0) g.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  drawBackdrop(g, state.time);
  drawSheet(g);
  drawTrails(g, state.stones);
  const ranked = scoreEnd(state.stones).ranked;
  const shotS = ranked.length ? ranked[0].s : null;
  const sorted = [...state.stones].sort((a, b) => a.y - b.y);
  for (const s of sorted) drawStone(g, s, s === shotS && !s.moving);
  if (state.phase === 'aim') {
    const ghost = makeStone(0, HACK.x, HACK.y); ghost.spin = state.spin;
    drawStone(g, ghost, true);
    drawAim(g, state);
  }
  if (state.phase === 'aiAim' && state.aiPlan) {
    const ghost = makeStone(1, HACK.x, HACK.y);
    drawStone(g, ghost, true);
    g.strokeStyle = 'rgba(39,200,232,0.8)'; g.lineWidth = 3; g.setLineDash([8, 7]);
    g.beginPath(); g.moveTo(HACK.x, HACK.y); g.lineTo(state.aiPlan.tx, state.aiPlan.ty); g.stroke();
    g.setLineDash([]);
  }
  if (state.live && state.live.moving)
    drawSweepers(g, state.live, state.time, state.sweeping && state.live.team === 0);
  g.restore();
  drawScoreboard(g, state);
  drawControls(g, state);
  // Message strip above the controls, on a dark pill over the ice.
  g.font = '700 15px system-ui';
  const mw = g.measureText(state.message).width + 36;
  g.fillStyle = 'rgba(6,26,42,0.88)';
  g.beginPath(); g.roundRect(W / 2 - mw / 2, 606, mw, 28, 14); g.fill();
  g.fillStyle = 'rgba(234,247,255,0.97)';
  g.textAlign = 'center'; g.fillText(state.message, W / 2, 625); g.textAlign = 'left';
  if (state.sweepHeat > 0.02) {
    g.fillStyle = 'rgba(6,26,42,0.88)';
    g.beginPath(); g.roundRect(52, 600, 196, 34, 10); g.fill();
    g.font = '800 11px system-ui'; g.fillStyle = '#ffe08a';
    g.fillText('SWEEP HEAT', 64, 614);
    g.fillStyle = 'rgba(255,209,102,0.95)';
    g.fillRect(64, 620, 172 * state.sweepHeat, 6);
  }
  if (state.phase === 'title') drawTitle(g, state);
  if (state.phase === 'endScore' || state.phase === 'matchOver') drawBanner(g, state);
}

function drawTitle(g, state) {
  g.fillStyle = 'rgba(4,18,32,0.62)'; g.fillRect(0, 118, W, 514);
  panel(g, 290, 196, 700, 330);
  g.textAlign = 'center';
  g.font = '900 54px system-ui'; g.fillStyle = '#eaf7ff';
  g.fillText('AURORA HAMMER', W / 2, 272);
  g.font = '800 19px system-ui'; g.fillStyle = '#7fe8c8';
  g.fillText('curling under the northern lights', W / 2, 304);
  g.font = '600 16.5px system-ui'; g.fillStyle = '#d7eef8';
  const lines = [
    'You skip EMBER against the Glacier AI — 4 ends, 6 stones each.',
    'Closest stone to the button scores; only one team scores per end.',
    'Mouse aims · wheel / W·S weight · A·D curl · click delivers.',
    'While your stone runs, HOLD and scrub to SWEEP it home.',
    'Calls 1–4: draw, guard, freeze, take-out. Hammer throws last.',
  ];
  lines.forEach((line, i) => g.fillText(line, W / 2, 348 + i * 30));
  g.font = '900 21px system-ui'; g.fillStyle = '#ffd166';
  g.fillText('▶  CLICK OR PRESS ENTER TO PLAY', W / 2, 512);
  g.textAlign = 'left';
}
function drawBanner(g, state) {
  panel(g, 330, 252, 620, 150);
  g.textAlign = 'center';
  g.font = '900 34px system-ui'; g.fillStyle = '#ffe08a';
  g.fillText(state.banner, W / 2, 318);
  g.font = '800 19px system-ui'; g.fillStyle = '#eaf7ff';
  g.fillText('EMBER ' + state.totals[0] + '  —  ' + state.totals[1] + ' GLACIER' +
    (state.phase === 'matchOver' ? '   ·   press R for a rematch' : '   ·   next end…'), W / 2, 360);
  g.textAlign = 'left';
}

export function bindInput(canvas, state, hooks) {
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  };
  canvas.addEventListener('mousemove', (e) => { state.mouse = pos(e); });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    state.weight = clamp(state.weight - Math.sign(e.deltaY) * 0.022, 0.08, 0.97);
  }, { passive: false });
  canvas.addEventListener('mousedown', (e) => {
    ensureAudio();
    const p = pos(e); state.mouse = p;
    if (state.phase === 'title') return hooks.start();
    if (state.phase === 'matchOver') return hooks.start();
    if (p.y > 640) { // call buttons
      const keys = Object.keys(CALLS);
      const i = Math.floor((p.x - 716) / 128);
      if (keys[i]) hooks.setCall(keys[i]);
      return;
    }
    if (state.phase === 'aim') hooks.deliver();
    else if (state.phase === 'slide') state.sweeping = true;
  });
  window.addEventListener('mouseup', () => { state.sweeping = false; setBrush(false); });
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    ensureAudio();
    if (k === 'enter' && (state.phase === 'title' || state.phase === 'matchOver')) hooks.start();
    else if (k === 'r') hooks.start();
    else if (k === 'n') state.muted = toggleMute();
    else if (k === 'a' || k === 'arrowleft') state.spin = clamp(state.spin - 0.14, -1, 1);
    else if (k === 'd' || k === 'arrowright') state.spin = clamp(state.spin + 0.14, -1, 1);
    else if (k === 'w' || k === 'arrowup') state.weight = clamp(state.weight + 0.025, 0.08, 0.97);
    else if (k === 's' || k === 'arrowdown') state.weight = clamp(state.weight - 0.025, 0.08, 0.97);
    else if (['1', '2', '3', '4'].includes(k)) hooks.setCall(Object.keys(CALLS)[Number(k) - 1]);
    else if (k === ' ') {
      e.preventDefault();
      if (state.phase === 'aim') hooks.deliver();
      else if (state.phase === 'slide') state.sweeping = true;
      else if (state.phase === 'title') hooks.start();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === ' ') { state.sweeping = false; setBrush(false); }
  });
}

// Posed mid-match scenes for screenshots: real stones, real trails,
// real scoreboard — the same code path a player sees.
export function poseShot(state, shot) {
  const add = (team, x, y, angle = 0.4) => {
    const s = makeStone(team, x, y); s.angle = angle; s.delivered = true;
    state.stones.push(s); return s;
  };
  state.endScores = [[2, 0], [0, 1]]; state.totals = [2, 1]; state.end = 3;
  state.hammer = 0; state.thrown = [4, 4];
  if (shot === 'cover' || shot === 'score') {
    add(1, HOUSE.x - 16, HOUSE.y - 30);            // glacier shot stone
    add(0, HOUSE.x + 26, HOUSE.y + 20);
    add(0, HOUSE.x - 58, HOUSE.y + 44);
    add(1, HOUSE.x + 62, HOUSE.y - 52);
    add(0, HOUSE.x - 238, HOUSE.y - 8);            // ember guard
    add(1, HOUSE.x - 196, HOUSE.y + 66);
    const swept = add(0, HOUSE.x - 330, HOUSE.y + 96);
    for (let i = 0; i < 46; i++)
      swept.brush.push({ x: 330 + i * 8.4, y: HOUSE.y + 150 - i * 1.15, a: 0.85, w: 13 });
    for (let i = 0; i < 40; i++)
      swept.trail.push({ x: 300 + i * 9.6, y: HOUSE.y + 158 - i * 1.5, a: 0.5 });
    state.phase = shot === 'score' ? 'endScore' : 'aim';
    state.banner = 'EMBER scores 2!'; state.bannerT = 99;
    if (shot === 'score') { state.endScores[2] = [2, 0]; state.totals = [4, 1]; state.hammer = 1; }
    state.message = 'End 3 · you hold the hammer — draw around the guard to the button.';
    state.mouse = { x: HOUSE.x - 40, y: HOUSE.y - 96 };
    state.weight = 0.52; state.spin = 0.55;
    state.aimAngle = Math.atan2(state.mouse.y - HACK.y, state.mouse.x - HACK.x);
  } else if (shot === 'sweep') {
    add(1, HOUSE.x - 10, HOUSE.y + 24);
    add(0, HOUSE.x + 48, HOUSE.y - 38);
    add(1, HOUSE.x - 220, HOUSE.y - 60);
    const live = add(0, 620, HOUSE.y + 58);
    live.vx = 300; live.vy = -42; live.moving = true; live.spin = 0.6; live.angle = 1.2;
    for (let i = 0; i < 52; i++)
      live.brush.push({ x: 240 + i * 7.6, y: HOUSE.y + 118 - i * 0.62, a: 0.9, w: 14 });
    for (let i = 0; i < 44; i++)
      live.trail.push({ x: 220 + i * 9.2, y: HOUSE.y + 126 - i * 0.75, a: 0.5 });
    state.live = live; state.sweeping = true; state.sweepHeat = 0.72;
    state.phase = 'slide';
    state.message = 'Sweeping bends the line and carries the stone — hold SPACE and scrub!';
  } else if (shot === 'takeout') {
    add(1, HOUSE.x + 84, HOUSE.y - 96);            // blasted glacier stone
    add(0, HOUSE.x - 24, HOUSE.y - 18);            // ember shooter, stayed
    add(0, HOUSE.x + 40, HOUSE.y + 54);
    add(1, HOUSE.x - 250, HOUSE.y + 30);
    const live = add(1, HOUSE.x - 150, HOUSE.y + 120);
    live.vx = 190; live.vy = 60; live.moving = true; live.angle = 2.1;
    for (let i = 0; i < 34; i++)
      live.brush.push({ x: 470 + i * 11, y: HOUSE.y + 66 + i * 1.7, a: 0.8, w: 12 });
    state.live = live; state.phase = 'slide'; state.thrown = [5, 5];
    state.message = 'Take-out! Granite on granite — their shot stone is gone.';
  }
  return state;
}
export { TEAMS };
