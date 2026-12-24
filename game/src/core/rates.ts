import { BALANCE, STAFF_IDS } from './balance.ts';
import type { GameState, StaffId } from './types.ts';

/** 한 종류의 직원이 1초에 세는 표. 도장과 엔딩 보너스는 빠져 있다. */
export function staffRate(s: GameState, id: StaffId): number {
  const owned = s.staff[id];
  const doublings = BALANCE.milestones.filter((m) => owned >= m).length;
  return owned * BALANCE.staff[id].rate * 2 ** doublings;
}

/** 도장과 엔딩을 모아 얻은 생산 배율 */
export function bonusMultiplier(s: GameState): number {
  return (1 + BALANCE.stampBonus * s.stamps.length) * BALANCE.endingMultiplier ** Math.min(2, s.endings.length);
}

/** 열기를 뺀 초당 표 */
export function baseRate(s: GameState): number {
  return STAFF_IDS.reduce((total, id) => total + staffRate(s, id), 0) * bonusMultiplier(s);
}

export function heatMultiplier(s: GameState): number {
  return 1 + (BALANCE.heat.bonus * s.heat) / 100;
}

export function bundleSize(s: GameState): number {
  return 2 ** s.bundle;
}
