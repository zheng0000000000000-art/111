import { STAFF_IDS } from '../src/core/balance.ts';
import {
  advance, bonusMultiplier, bundleSize, buy, costOf, isUnlocked, newGame, sortBallot, staffRate, tick,
  type UpgradeId,
} from '../src/core/engine.ts';
import { answer, isDemon } from '../src/core/events.ts';
import type { EndingId, GameState, Rng } from '../src/core/types.ts';

export type Mode = 'active' | 'normal' | 'idle';
export type Route = 'hero' | 'demon' | 'pope';
export interface SimResult {
  /** 시작부터 각 단계가 끝날 때까지의 분 */
  stageMinutes: [number, number, number];
  firstHireMinutes: number;
  stamps: number;
  ending: EndingId;
}

const DT = 0.25;
const SORT_EVERY = 1.5;

function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const sorting: Record<Mode, (t: number) => boolean> = {
  active: () => true,
  normal: (t) => t % 120 < 60,
  idle: (t) => t < 600,
};

/** 하나 더 샀을 때 늘어나는 초당 표를 비용으로 나눈 값이 가장 큰 것 */
function bestPurchase(s: GameState, byHand: boolean): UpgradeId {
  let best: UpgradeId = 'goblin';
  let bestValue = 0;
  const consider = (id: UpgradeId, gain: number) => {
    const value = gain / costOf(s, id);
    if (value > bestValue) [best, bestValue] = [id, value];
  };
  for (const id of STAFF_IDS) {
    if (!isUnlocked(s, id)) continue;
    const now = staffRate(s, id);
    s.staff[id]++;
    const gain = (staffRate(s, id) - now) * bonusMultiplier(s);
    s.staff[id]--;
    consider(id, gain);
  }
  if (byHand) consider('bundle', bundleSize(s) / SORT_EVERY);
  return best;
}

export function simulate(mode: Mode, seed: number, route: Route = 'hero'): SimResult {
  const rng = mulberry32(seed);
  const s = newGame(rng);
  const minutes: number[] = [];
  let firstHireMinutes = Infinity;
  let nextSort = 0;
  for (let t = 0; s.phase !== 'ended'; t += DT) {
    if (t > 24 * 3600) throw new Error(`끝나지 않음: ${mode} ${route} ${seed}`);
    const byHand = sorting[mode](t);
    if (byHand && t >= nextSort) {
      sortBallot(s, s.ballot.answer, rng);
      nextSort = t + SORT_EVERY;
    }
    tick(s, DT);
    for (const id of [...s.letters]) {
      if (id === 'conscience') answer(s, id, 'ignore');
      else answer(s, id, route === (isDemon(id) ? 'demon' : 'pope') ? 'accept' : 'refuse');
    }
    while (buy(s, bestPurchase(s, byHand)));
    if (firstHireMinutes === Infinity && s.tutorial === 3) firstHireMinutes = t / 60;
    if (s.phase === 'stageDone') {
      minutes.push(t / 60);
      advance(s, rng);
    }
  }
  return {
    stageMinutes: minutes as SimResult['stageMinutes'],
    firstHireMinutes,
    stamps: s.stamps.length,
    ending: s.endings[0]!,
  };
}
