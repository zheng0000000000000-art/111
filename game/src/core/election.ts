import { BALANCE } from './balance.ts';
import type { Ballot, Candidate, EndingId, Four, RaceId, Rng, SpecialId, StageId, Support } from './types.ts';

const CANDIDATES: readonly Candidate[] = [0, 1, 2];
const SPECIAL_RACES: readonly RaceId[] = ['slime', 'ghost', 'dragon'];
/** 동점일 때 앞선 순서: 용사, 교황, 마왕 */
const TIE_ORDER: readonly Candidate[] = [0, 2, 1];

const pick = <T>(rng: Rng, xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)]!;

export function supportFor(faith: number): Support {
  const [hero, demon, pope] = BALANCE.support;
  const shift = BALANCE.faithStep * faith;
  return [hero - shift, demon, pope + shift];
}

/** 진짜 표를 바꿔치기한 뒤의 표로 바꾼다. 합계는 변하지 않는다. */
export function applyFraud(raw: Four, fraud: number): Four {
  const stolen = (votes: number) => Math.floor((votes * BALANCE.fraudPercent * fraud) / 100);
  const hero = stolen(raw[0]);
  const pope = stolen(raw[2]);
  return [raw[0] - hero, raw[1] + hero + pope, raw[2] - pope, raw[3]];
}

export function rollBallot(rng: Rng, support: Support, race: RaceId): Ballot {
  const special = SPECIAL_RACES.includes(race) && rng() < BALANCE.special.chance ? (race as SpecialId) : null;
  let r = rng();
  for (const c of CANDIDATES) {
    r -= support[c];
    if (r < 0) return { answer: c, marks: [c], special };
  }
  if (rng() < 0.5) return { answer: 3, marks: [], special };
  const blank = pick(rng, CANDIDATES);
  return { answer: 3, marks: CANDIDATES.filter((c) => c !== blank), special };
}

export function nextRace(rng: Rng, stage: StageId, current: RaceId | null): RaceId {
  return pick(rng, BALANCE.stages[stage].races.filter((r) => r !== current));
}

export function winnerOf(shown: Four): Candidate {
  return TIE_ORDER.reduce((best, c) => (shown[c] > shown[best] ? c : best));
}

export function endingOf(rawTotals: Four, faith: number, fraud: number): EndingId {
  if (faith >= 4 && fraud >= 4) return 'void';
  return (['hero', 'demon', 'pope'] as const)[winnerOf(applyFraud(rawTotals, fraud))];
}
