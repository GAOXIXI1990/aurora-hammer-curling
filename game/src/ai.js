// The Glacier skip: reads the house, picks a call, and delivers with
// human error that shrinks when it holds the hammer late in an end.
import { HOUSE, HACK, clamp } from './config.js';
import { shotStone, scoreEnd } from './physics.js';

export function planShot(state) {
  const stones = state.stones;
  const mine = shotStone(stones, 1);
  const theirs = shotStone(stones, 0);
  const scoring = scoreEnd(stones);
  const lastStone = state.thrown[1] === 5;
  const err = () => (Math.random() + Math.random() - 1) * (lastStone ? 0.035 : 0.06);
  let call = 'draw', tx = HOUSE.x - 6, ty = HOUSE.y + (Math.random() * 36 - 18), weight = 0.5;

  if (theirs && scoring.team === 0 && scoring.points >= 1) {
    const d = Math.hypot(theirs.x - HOUSE.x, theirs.y - HOUSE.y);
    if (d < 70 && Math.random() < 0.78) {
      call = 'takeout'; tx = theirs.x; ty = theirs.y; weight = 0.84 + Math.random() * 0.08;
    } else if (d < 110) {
      call = 'freeze'; tx = theirs.x - 38; ty = theirs.y; weight = 0.54;
    }
  } else if (mine && scoring.team === 1 && state.thrown[0] < 5 && Math.random() < 0.55) {
    call = 'guard'; tx = HOUSE.x - 235; ty = mine.y + (Math.random() * 20 - 10); weight = 0.27;
  } else if (lastStone && scoring.team === 1) {
    call = 'draw'; tx = HOUSE.x + 18; ty = HOUSE.y; weight = 0.53; // sit behind cover
  }
  const angle = Math.atan2(ty - HACK.y, tx - HACK.x) + err() * 0.55;
  return { call, angle, weight: clamp(weight + err(), 0.12, 0.97),
           spin: (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.45),
           tx, ty };
}
export const AI_CALL_TEXT = {
  draw: 'Glacier calls the draw — weight for the button.',
  guard: 'Glacier guards its shot stone. You will have to curl around.',
  freeze: 'Glacier freezes onto your stone. Hard to move now.',
  takeout: 'Glacier calls the take-out! Sweepers ready…',
};
