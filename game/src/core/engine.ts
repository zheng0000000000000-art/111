import { awardStamps } from './achievements.ts';
import { BALANCE } from './balance.ts';
import { closeDays, newDays, openStage } from './days.ts';
import { applyFraud, endingOf, nextRace, rollBallot, supportFor } from './election.ts';
import { arriveEvents, coolRate } from './events.ts';
import { baseRate, bundleSize, heatMultiplier } from './rates.ts';
import type { Four, GameState, Rng, Slot, SpecialId, StaffId, StageId } from './types.ts';

export { baseRate, bonusMultiplier, bundleSize, heatMultiplier, staffRate } from './rates.ts';

export type UpgradeId = StaffId | 'bundle';
export type SortResult =
  | { kind: 'ignored' }
  | { kind: 'wrong'; heatLost: boolean }
  | { kind: 'correct'; votes: number; gold: number; special: SpecialId | null };

/** 긴 시간도 이 길이로 나눠 계산한다 */
const STEP = 0.1;
/** 소수 계산의 오차로 보는 크기 */
const EPSILON = 1e-6;

const total = (votes: Four): number => votes[0] + votes[1] + votes[2] + votes[3];
const floored = (votes: Four): Four => votes.map((v) => Math.floor(v + EPSILON)) as Four;

export function newGame(rng: Rng): GameState {
  const race = nextRace(rng, 0, null);
  return {
    version: 1,
    phase: 'counting',
    stage: 0,
    gold: 0,
    raw: [0, 0, 0, 0],
    rawTotals: [0, 0, 0, 0],
    faith: 0,
    fraud: 0,
    letters: [],
    letterWait: 0,
    arrived: [],
    staff: { goblin: 0, golem: 0, circle: 0, office: 0 },
    bundle: 0,
    heat: 0,
    sinceCorrect: 0,
    lock: 0,
    race,
    boxLeft: BALANCE.boxSize,
    ballot: rollBallot(rng, supportFor(0), race),
    stats: { sorted: 0, streak: 0, invalid: 0, special: { slime: 0, ghost: 0, dragon: 0 }, heatFull: 0 },
    days: newDays(0, 0),
    stamps: [],
    endings: [],
    tutorial: 0,
  };
}

export const stageVotes = (s: GameState): number => BALANCE.stages[s.stage].votes;
export const counted = (s: GameState): number => total(s.raw);
export const progress = (s: GameState): number => Math.min(1, counted(s) / stageVotes(s));

/** 화면에 보이는 지금 단계의 표 (바꿔치기 적용) */
export const shownVotes = (s: GameState): Four => applyFraud(floored(s.raw), s.fraud);
/** 화면에 보이는 이번 선거 전체의 표 (바꿔치기 적용) */
export const shownTotals = (s: GameState): Four =>
  applyFraud(floored(s.raw.map((v, i) => v + s.rawTotals[i]!) as Four), s.fraud);

/** 소수로 센 표를 합계가 정확히 표 수가 되도록 정수로 맞춘다 */
function roundVotes(raw: Four, target: number): Four {
  const result = floored(raw);
  const order = raw.map((v, i) => ({ i, rest: v - result[i]! })).sort((a, b) => b.rest - a.rest);
  for (let k = 0, left = target - total(result); left > 0; left--, k++) result[order[k % 4]!.i]!++;
  return result;
}

/** 표가 늘거나 무언가를 산 뒤에 해야 할 일 */
function settle(s: GameState): void {
  arriveEvents(s);
  if (stageVotes(s) - counted(s) < EPSILON) {
    s.raw = roundVotes(s.raw, stageVotes(s));
    s.phase = 'stageDone';
  }
  closeDays(s);
  if (s.tutorial === 1 && s.gold >= costOf(s, 'goblin')) s.tutorial = 2;
  awardStamps(s);
}

/** 표를 세서 번 금화 */
function earn(s: GameState, gold: number): void {
  s.gold += gold;
  s.days.today.gold += gold;
}

function dealNext(s: GameState, rng: Rng): void {
  if (--s.boxLeft <= 0) {
    s.race = nextRace(rng, s.stage, s.race);
    s.boxLeft = BALANCE.boxSize;
  }
  s.ballot = rollBallot(rng, supportFor(s.faith), s.race);
}

export function sortBallot(s: GameState, slot: Slot, rng: Rng): SortResult {
  if (s.phase !== 'counting' || s.lock > 0) return { kind: 'ignored' };
  const { answer, special } = s.ballot;
  if (slot !== answer) {
    s.lock = BALANCE.lock;
    s.stats.streak = 0;
    s.days.today.wrong++;
    const heatLost = s.heat > 0;
    s.heat = 0;
    return { kind: 'wrong', heatLost };
  }

  const votes = Math.min(bundleSize(s), stageVotes(s) - counted(s));
  const gold = special ? BALANCE.special.multiplier * Math.max(bundleSize(s), baseRate(s)) : votes;
  s.raw[slot] += votes;
  earn(s, gold);
  s.heat = Math.min(100, s.heat + (special ? BALANCE.heat.perSpecial : BALANCE.heat.perSort));
  s.sinceCorrect = 0;
  s.stats.sorted++;
  s.days.today.sorted++;
  s.stats.streak++;
  if (answer === 3) s.stats.invalid++;
  if (special) s.stats.special[special]++;
  if (s.tutorial === 0) s.tutorial = 1;
  dealNext(s, rng);
  settle(s);
  return { kind: 'correct', votes, gold, special };
}

/** 직원이 센 표를 지지율대로 나눠 더하고, 실제로 센 만큼 돌려준다 */
function countByStaff(s: GameState, amount: number): number {
  const add = Math.min(amount, stageVotes(s) - counted(s));
  const shares = [...supportFor(s.faith), BALANCE.invalid];
  shares.forEach((share, i) => { s.raw[i]! += add * share; });
  earn(s, add);
  return add;
}

/** 자리를 비운 동안을 한꺼번에 계산하고, 센 표를 돌려준다 */
export function skipTime(s: GameState, seconds: number, rateFactor: number): number {
  if (s.phase !== 'counting') return 0;
  const votes = countByStaff(s, baseRate(s) * rateFactor * seconds);
  s.heat = Math.max(0, s.heat - coolRate(s) * seconds);
  s.sinceCorrect += seconds;
  s.stats.heatFull = 0;
  s.lock = 0;
  s.letterWait = 0;
  settle(s);
  return votes;
}

function step(s: GameState, dt: number): void {
  countByStaff(s, baseRate(s) * heatMultiplier(s) * dt);

  s.lock = s.lock - dt < EPSILON ? 0 : s.lock - dt;
  const from = Math.max(BALANCE.heat.delay, s.sinceCorrect);
  s.sinceCorrect += dt;
  s.heat = Math.max(0, s.heat - coolRate(s) * Math.max(0, s.sinceCorrect - from));
  s.stats.heatFull = s.heat >= 100 ? s.stats.heatFull + dt : 0;
  settle(s);
}

export function tick(s: GameState, dt: number): void {
  const steps = Math.ceil(dt / STEP - EPSILON);
  for (let i = 0; i < steps && s.phase === 'counting'; i++) step(s, dt / steps);
}

export function costOf(s: GameState, id: UpgradeId): number {
  const { cost, growth } = id === 'bundle' ? BALANCE.bundle : BALANCE.staff[id];
  return Math.ceil(cost * growth ** (id === 'bundle' ? s.bundle : s.staff[id]) - EPSILON);
}

export function isUnlocked(s: GameState, id: UpgradeId): boolean {
  return id === 'bundle' || s.stage >= BALANCE.staff[id].stage;
}

export function buy(s: GameState, id: UpgradeId): boolean {
  const cost = costOf(s, id);
  if (s.phase !== 'counting' || !isUnlocked(s, id) || s.gold < cost) return false;
  s.gold -= cost;
  if (id === 'bundle') s.bundle++;
  else {
    s.staff[id]++;
    s.tutorial = 3;
  }
  settle(s);
  return true;
}

/** 결과 화면에서 다음 단계로, 왕국이면 엔딩으로 넘어간다 */
export function advance(s: GameState, rng: Rng): boolean {
  if (s.phase !== 'stageDone') return false;
  s.rawTotals = s.rawTotals.map((v, i) => v + s.raw[i]!) as Four;
  s.raw = [0, 0, 0, 0];
  s.letters = [];
  s.letterWait = 0;
  s.lock = 0;
  if (s.stage === 2) {
    s.phase = 'ended';
    const ending = endingOf(s.rawTotals, s.faith, s.fraud);
    if (!s.endings.includes(ending)) s.endings.push(ending);
    awardStamps(s);
    return true;
  }
  s.stage = (s.stage + 1) as StageId;
  s.phase = 'counting';
  openStage(s);
  s.boxLeft = 0;
  dealNext(s, rng);
  return true;
}

export function nextElection(s: GameState, rng: Rng): boolean {
  if (s.phase !== 'ended') return false;
  const { stamps, endings, stats } = s;
  Object.assign(s, newGame(rng), { stamps, endings, stats: { ...stats, heatFull: 0 }, tutorial: 3 });
  return true;
}
