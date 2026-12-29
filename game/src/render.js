// Aurora Hammer rendering: a night sheet under aurora light.
// Everything is drawn in canvas paths — pebbled ice, painted rings,
// granite stones with team handles, brush streaks and the scoreboard.
import { W, H, SHEET, HOUSE, HACK, STONE_R, HOG_X, TEAMS, WEIGHT_BANDS, clamp } from './config.js';

let pebble = null;
function makePebble() {
  pebble = document.createElement('canvas'); pebble.width = SHEET.w; pebble.height = SHEET.h;
  const g = pebble.getContext('2d');
  const grad = g.createLinearGradient(0, 0, SHEET.w, SHEET.h);
  grad.addColorStop(0, '#dff2f7'); grad.addColorStop(0.55, '#cfe9f2'); grad.addColorStop(1, '#e8f6fa');
  g.fillStyle = grad; g.fillRect(0, 0, SHEET.w, SHEET.h);
  let seed = 42;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(120,170,195,0.28)';
    g.beginPath(); g.arc(rnd() * SHEET.w, rnd() * SHEET.h, 0.8 + rnd() * 1.7, 0, 7); g.fill();
  }
  for (let i = 0; i < 26; i++) { // faint skate / slider scuffs
    g.strokeStyle = 'rgba(140,185,205,0.18)'; g.lineWidth = 1.4;
    g.beginPath();
    const x = rnd() * SHEET.w, y = rnd() * SHEET.h;
    g.moveTo(x, y); g.quadraticCurveTo(x + 60, y + rnd() * 30 - 15, x + 130, y + rnd() * 40 - 20); g.stroke();
  }
}

export function drawBackdrop(g, time) {
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#06182e'); sky.addColorStop(0.5, '#0a2a44'); sky.addColorStop(1, '#071a2c');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // Aurora ribbons reflected over the rink roof.
  for (let band = 0; band < 3; band++) {
    g.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = 26 + band * 26 + Math.sin(x / 190 + time * 0.35 + band * 1.7) * 17;
      x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.strokeStyle = ['rgba(64,255,190,0.34)', 'rgba(64,200,255,0.26)', 'rgba(170,110,255,0.20)'][band];
    g.lineWidth = 15 - band * 3; g.lineCap = 'round'; g.stroke();
  }
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 90; i++) g.fillRect(rnd() * W, rnd() * 110, 1.6, 1.6);
  // Boards + crowd silhouettes along the bottom.
  g.fillStyle = '#0d3049'; g.fillRect(0, 646, W, 74);
  for (let i = 0; i < 64; i++) {
    const x = 12 + i * 20, bob = Math.sin(time * 2 + i * 1.3) * 2;
    g.fillStyle = ['#173f5c', '#1d4c6e', '#123650'][i % 3];
    g.beginPath(); g.arc(x, 682 + bob, 7, 0, 7); g.fill();
    g.fillRect(x - 7, 688 + bob, 14, 20);
  }
}

export function drawSheet(g) {
  if (!pebble) makePebble();
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 26; g.shadowOffsetY = 8;
  g.fillStyle = '#bfe0ec';
  g.beginPath(); g.roundRect(SHEET.x - 8, SHEET.y - 8, SHEET.w + 16, SHEET.h + 16, 18); g.fill();
  g.restore();
  g.drawImage(pebble, SHEET.x, SHEET.y);
  g.strokeStyle = 'rgba(70,130,165,0.65)'; g.lineWidth = 2;
  g.strokeRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  const line = (x, color, width, dash) => {
    g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash || []);
    g.beginPath(); g.moveTo(x, SHEET.y + 4); g.lineTo(x, SHEET.y + SHEET.h - 4); g.stroke(); g.setLineDash([]);
  };
  line(HACK.x, 'rgba(90,140,170,0.5)', 2);                 // hack line
  line(HOG_X, 'rgba(230,70,60,0.85)', 5);                  // hog line
  line(HOUSE.x, 'rgba(90,140,170,0.55)', 2);               // tee line
  line(HOUSE.x + 150, 'rgba(230,70,60,0.55)', 3);          // back line
  g.strokeStyle = 'rgba(90,140,170,0.4)'; g.lineWidth = 2; // centre line
  g.beginPath(); g.moveTo(SHEET.x + 6, HOUSE.y); g.lineTo(SHEET.x + SHEET.w - 6, HOUSE.y); g.stroke();
  // The house: blue, white, red, button — painted under clear ice.
  const ringColors = ['#2b6fd4', '#f4fbff', '#e8452f', '#f4fbff'];
  HOUSE.rings.forEach((r, i) => {
    g.fillStyle = ringColors[i];
    g.beginPath(); g.arc(HOUSE.x, HOUSE.y, r, 0, 7); g.fill();
    g.strokeStyle = 'rgba(40,90,130,0.35)'; g.lineWidth = 1.5; g.stroke();
  });
  g.fillStyle = '#20303c';
  g.beginPath(); g.arc(HOUSE.x, HOUSE.y, 4, 0, 7); g.fill();
  // Hack footholds + free-guard zone tint.
  g.fillStyle = 'rgba(255,209,102,0.16)';
  g.fillRect(HOG_X, SHEET.y + 4, HOUSE.x - HOUSE.rings[0] - HOG_X, SHEET.h - 8);
  g.fillStyle = '#33424e';
  g.beginPath(); g.roundRect(HACK.x - 26, HACK.y - 30, 12, 24, 4); g.fill();
  g.beginPath(); g.roundRect(HACK.x - 26, HACK.y + 8, 12, 24, 4); g.fill();
  g.font = '700 13px system-ui'; g.fillStyle = 'rgba(40,90,120,0.8)';
  g.fillText('HOG LINE', HOG_X - 34, SHEET.y + 22);
  g.fillText('FREE-GUARD ZONE', HOG_X + 42, SHEET.y + SHEET.h - 14);
  g.fillText('HOUSE', HOUSE.x - 24, HOUSE.y - HOUSE.rings[0] - 12);
}
