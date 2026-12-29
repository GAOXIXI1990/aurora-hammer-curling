// Aurora Hammer — sheet geometry and match constants.
// The sheet runs left (hack) to right (house) so a whole end reads
// in one landscape frame: delivery, guards, house and scoreboard.
export const W = 1280;
export const H = 720;
export const SHEET = { x: 56, y: 132, w: 1168, h: 500 };
export const HOUSE = { x: 1036, y: 382, rings: [128, 86, 46, 17] };
export const HACK = { x: 178, y: 382 };
export const STONE_R = 17;
export const HOG_X = 742;          // far hog line: a stone must cross it
export const BACK_X = HOUSE.x + 150;
export const ENDS = 4;
export const STONES_PER_END = 6;   // per team, alternating deliveries
export const TEAMS = [
  { id: 'ember', name: 'EMBER', skip: 'You · Skip Ember', main: '#ff5a3c', dark: '#a52a16', glow: '#ffb199' },
  { id: 'glacier', name: 'GLACIER', skip: 'AI · Skip Glacier', main: '#27c8e8', dark: '#0d6e8c', glow: '#a8ecff' },
];
// Weight is a 0..1 dial. These bands are printed on the meter so the
// player learns the sheet: guard short, draw to the house, take-out hot.
export const WEIGHT_BANDS = [
  { to: 0.34, label: 'GUARD', color: '#8fd8a8' },
  { to: 0.58, label: 'DRAW', color: '#ffe08a' },
  { to: 0.76, label: 'HOUSE+', color: '#ffb36b' },
  { to: 1.0, label: 'TAKE-OUT', color: '#ff7a6b' },
];
export const CALLS = {
  draw:   { label: 'DRAW',   weight: 0.50, hint: 'curl it onto the button' },
  guard:  { label: 'GUARD',  weight: 0.27, hint: 'park a shield in front' },
  freeze: { label: 'FREEZE', weight: 0.55, hint: 'stop touching their stone' },
  takeout:{ label: 'TAKE-OUT', weight: 0.86, hint: 'blast their shot stone out' },
};
export function weightToSpeed(w) {
  // Calibrated against friction in physics.js: 0.50 stops near the tee
  // (hack to button is 858px; v=490 at 140px/s^2 friction stops there).
  return 300 + w * 380;
}
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
