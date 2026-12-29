// Stones, aim curve, brush trail, sweepers and the scoreboard.
import { W, HOUSE, HACK, STONE_R, TEAMS, WEIGHT_BANDS, CALLS, clamp } from './config.js';

export function drawStone(g, s, highlight) {
  if (s.dead) return;
  const team = TEAMS[s.team];
  g.fillStyle = 'rgba(30,70,95,0.30)';
  g.beginPath(); g.ellipse(s.x + 3, s.y + 6, STONE_R, STONE_R * 0.82, 0, 0, 7); g.fill();
  const body = g.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  body.addColorStop(0, '#f2f6f8'); body.addColorStop(0.55, '#b9c6cd'); body.addColorStop(1, '#72828c');
  g.fillStyle = body;
  g.beginPath(); g.arc(s.x, s.y, STONE_R, 0, 7); g.fill();
  g.strokeStyle = '#4c5b64'; g.lineWidth = 1.6; g.stroke();
  g.strokeStyle = 'rgba(70,90,100,0.5)'; g.lineWidth = 2.4; // running band
  g.beginPath(); g.arc(s.x, s.y, STONE_R - 3.4, 0, 7); g.stroke();
  // Coloured handle, rotated by the stone's spin angle.
  g.save(); g.translate(s.x, s.y); g.rotate(s.angle);
  g.fillStyle = team.main;
  g.beginPath(); g.roundRect(-11, -4.6, 22, 9.2, 4.6); g.fill();
  g.fillStyle = team.dark; g.fillRect(-2.2, -4.6, 4.4, 9.2);
  g.restore();
  g.fillStyle = team.main;
  g.beginPath(); g.arc(s.x, s.y, 3.4, 0, 7); g.fill();
  if (highlight) {
    g.strokeStyle = 'rgba(255,225,120,0.95)'; g.lineWidth = 2.6; g.setLineDash([6, 5]);
    g.beginPath(); g.arc(s.x, s.y, STONE_R + 6, 0, 7); g.stroke(); g.setLineDash([]);
  }
}

export function drawTrails(g, stones) {
  for (const s of stones) {
    // Brush trail: glossy swept streaks left on the ice.
    s.brush.forEach((b, i) => {
      const wob = Math.sin(i * 1.9) * 5; // scrubbing side-to-side streaks
      g.fillStyle = `rgba(255,255,255,${b.a * 0.38})`;
      g.beginPath(); g.ellipse(b.x, b.y + wob, b.w * 0.85, b.w * 0.34, 0.5, 0, 7); g.fill();
      g.fillStyle = `rgba(90,200,240,${b.a * 0.34})`;
      g.beginPath(); g.ellipse(b.x, b.y - wob + 4, b.w * 0.7, 2.8, -0.5, 0, 7); g.fill();
    });
    g.strokeStyle = 'rgba(90,150,180,0.28)'; g.lineWidth = 2.2; g.lineCap = 'round';
    g.beginPath();
    s.trail.forEach((p, i) => i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y));
    g.stroke();
  }
}

export function drawAim(g, state) {
  const { aimAngle, spin, weight } = state;
  // Predicted curl path: integrate the same bend the physics will apply.
  let x = HACK.x, y = HACK.y;
  let vx = Math.cos(aimAngle), vy = Math.sin(aimAngle);
  let sp = 300 + weight * 380;
  g.lineWidth = 3; g.lineCap = 'round';
  for (let i = 0; i < 130 && sp > 26; i++) {
    const bend = spin * 26 * clamp(1 - sp / 720, 0.08, 1);
    const px = x, py = y;
    vx += -vy * bend * 0.045 / Math.max(sp, 1) * 60 * 0.016;
    vy += vx * bend * 0.045 / Math.max(sp, 1) * 60 * 0.016;
    const n = Math.hypot(vx, vy); vx /= n; vy /= n;
    x += vx * sp * 0.045; y += vy * sp * 0.045; sp -= 140 * 0.045;
    if (i % 3 === 0) {
      g.strokeStyle = i % 6 === 0 ? 'rgba(255,190,60,0.95)' : 'rgba(255,220,140,0.55)';
      g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
    }
    if (x > HOUSE.x + 170) break;
  }
  g.strokeStyle = '#ffbe3c'; g.lineWidth = 2.6;
  g.beginPath(); g.arc(x, y, STONE_R + 3, 0, 7); g.stroke();
  g.fillStyle = '#7a4d00'; g.font = '800 12px system-ui'; g.textAlign = 'center';
  g.fillText('REST?', x, y - STONE_R - 10); g.textAlign = 'left';
  // Skip's broom target at the aim point.
  const tx = state.mouse.x, ty = state.mouse.y;
  g.strokeStyle = 'rgba(255,90,60,0.9)'; g.lineWidth = 2.4;
  g.beginPath(); g.moveTo(tx, ty - 16); g.lineTo(tx, ty + 16);
  g.moveTo(tx - 16, ty); g.lineTo(tx + 16, ty); g.stroke();
}

export function drawSweepers(g, s, time, active) {
  if (!s || s.dead) return;
  const sp = Math.hypot(s.vx, s.vy) || 1;
  const ux = s.vx / sp, uy = s.vy / sp;
  for (const side of [-1, 1]) {
    const bx = s.x + ux * 34 - uy * side * 26;
    const by = s.y + uy * 34 + ux * side * 26;
    const scrub = active ? Math.sin(time * 26 + side) * 7 : 0;
    g.strokeStyle = '#5a3d22'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(bx - ux * 20, by - uy * 20 + scrub * 0.4);
    g.lineTo(bx + scrub * 0.5, by + scrub); g.stroke();
    g.fillStyle = active ? '#ffd166' : '#c9a86a';
    g.beginPath(); g.ellipse(bx + scrub * 0.5, by + scrub, 13, 6, Math.atan2(uy, ux), 0, 7); g.fill();
    // Sweeper figure leaning over the brush.
    const fx = bx - ux * 30 - uy * side * 8, fy = by - uy * 30 + ux * side * 8;
    g.fillStyle = TEAMS[s.team].main;
    g.beginPath(); g.arc(fx, fy, 9, 0, 7); g.fill();
    g.strokeStyle = TEAMS[s.team].dark; g.lineWidth = 6;
    g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx - ux * 16, fy - uy * 16 + side * 5); g.stroke();
  }
  if (active) {
    g.font = '900 17px system-ui'; g.fillStyle = '#ffe08a'; g.textAlign = 'center';
    g.fillText('SWEEP! SWEEP!', s.x, s.y - 44); g.textAlign = 'left';
  }
}

export function panel(g, x, y, w, h) {
  g.fillStyle = 'rgba(6,26,42,0.88)';
  g.beginPath(); g.roundRect(x, y, w, h, 12); g.fill();
  g.strokeStyle = 'rgba(120,210,240,0.45)'; g.lineWidth = 1.6; g.stroke();
}

export function drawScoreboard(g, state) {
  panel(g, 40, 14, 1200, 104);
  g.font = '900 30px system-ui'; g.fillStyle = '#eaf7ff';
  g.fillText('AURORA HAMMER', 62, 52);
  g.font = '700 14px system-ui'; g.fillStyle = '#9fd4ea';
  g.fillText('curling under the northern lights · 4 ends · 6 stones each', 62, 76);
  // End-by-end grid, the way a rink scoreboard hangs.
  const gx = 452, gy = 26;
  g.font = '800 13px system-ui'; g.fillStyle = '#9fd4ea'; g.textAlign = 'center';
  for (let e = 0; e < 4; e++) g.fillText('END ' + (e + 1), gx + 132 + e * 70, gy + 14);
  g.fillText('TOTAL', gx + 132 + 4 * 70, gy + 14);
  TEAMS.forEach((team, t) => {
    const y = gy + 34 + t * 34;
    g.fillStyle = team.main; g.beginPath(); g.arc(gx + 8, y - 5, 8, 0, 7); g.fill();
    g.font = '900 15px system-ui'; g.fillStyle = '#eaf7ff'; g.textAlign = 'left';
    g.fillText(team.name, gx + 22, y);
    g.textAlign = 'center'; g.font = '900 19px system-ui';
    for (let e = 0; e < 4; e++) {
      const v = state.endScores[e] ? state.endScores[e][t] : null;
      g.fillStyle = e === state.end - 1 ? '#ffe08a' : '#cfe9f5';
      g.fillText(v === null ? '·' : String(v), gx + 132 + e * 70, y);
    }
    g.fillStyle = '#ffffff';
    g.fillText(String(state.totals[t]), gx + 132 + 4 * 70, y);
  });
  g.textAlign = 'left';
  // Hammer + turn, big and unmissable.
  const hammerTeam = TEAMS[state.hammer];
  g.font = '900 17px system-ui'; g.fillStyle = '#ffe08a';
  g.fillText('🔨 HAMMER: ' + hammerTeam.name, 962, 48);
  g.font = '800 15px system-ui'; g.fillStyle = '#eaf7ff';
  const turnName = state.phase === 'aim' ? 'YOUR DELIVERY' :
    state.phase === 'aiAim' ? 'GLACIER TO DELIVER' :
    state.phase === 'slide' ? 'STONE RUNNING — SWEEP!' : state.banner || '';
  g.fillText(turnName, 962, 74);
  g.font = '700 13px system-ui'; g.fillStyle = '#9fd4ea';
  g.fillText('stones left  EMBER ' + (6 - state.thrown[0]) + ' · GLACIER ' + (6 - state.thrown[1]), 962, 96);
}

export function drawControls(g, state) {
  panel(g, 40, 640, 1200, 66);
  // Weight meter with named bands.
  const mx = 62, my = 664, mw = 430;
  g.font = '800 12px system-ui'; g.fillStyle = '#9fd4ea';
  g.fillText('WEIGHT (wheel / W·S)', mx, my - 6);
  let acc = 0;
  for (const band of WEIGHT_BANDS) {
    const bw = (band.to - acc) * mw;
    g.fillStyle = band.color; g.globalAlpha = 0.85;
    g.fillRect(mx + acc * mw, my, bw - 2, 16); g.globalAlpha = 1;
    g.fillStyle = '#12303f'; g.font = '800 10px system-ui'; g.textAlign = 'center';
    g.fillText(band.label, mx + acc * mw + bw / 2, my + 12); g.textAlign = 'left';
    acc = band.to;
  }
  const wx = mx + state.weight * mw;
  g.fillStyle = '#ffffff'; g.beginPath();
  g.moveTo(wx, my - 4); g.lineTo(wx - 7, my - 14); g.lineTo(wx + 7, my - 14); g.fill();
  g.fillRect(wx - 1.6, my, 3.2, 16);
  // Curl dial.
  const cx = 560, cy = 676;
  g.font = '800 12px system-ui'; g.fillStyle = '#9fd4ea';
  g.fillText('CURL (A·D)', cx - 34, my - 6);
  g.strokeStyle = '#9fd4ea'; g.lineWidth = 2;
  g.beginPath(); g.arc(cx, cy, 17, 0, 7); g.stroke();
  g.strokeStyle = '#ffd166'; g.lineWidth = 3.4;
  g.beginPath(); g.moveTo(cx, cy);
  g.lineTo(cx + Math.sin(state.spin * 1.9) * 15, cy - Math.cos(state.spin * 1.9) * 15); g.stroke();
  g.font = '700 12px system-ui'; g.fillStyle = '#cfe9f5';
  g.fillText(state.spin < -0.08 ? 'in-turn ↺' : state.spin > 0.08 ? 'out-turn ↻' : 'straight', cx + 24, cy + 4);
  // Call buttons.
  Object.entries(CALLS).forEach(([key, call], i) => {
    const bx = 716 + i * 128, by = 652;
    g.fillStyle = state.call === key ? '#ffd166' : 'rgba(30,80,110,0.9)';
    g.beginPath(); g.roundRect(bx, by, 118, 42, 9); g.fill();
    g.fillStyle = state.call === key ? '#4a3200' : '#eaf7ff';
    g.font = '900 14px system-ui'; g.textAlign = 'center';
    g.fillText((i + 1) + ' ' + call.label, bx + 59, by + 19);
    g.font = '600 9.5px system-ui'; g.fillText(call.hint, bx + 59, by + 34);
    g.textAlign = 'left';
  });
}
export { W };
