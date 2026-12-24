import type { GameState, StaffId, StageId, SpecialId } from './types.ts';

export interface Achievement {
  id: string;
  group: 'hand' | 'heat' | 'special' | 'staff' | 'election';
  goal: number;
  progress(s: GameState): number;
  /** 이 단계에 닿기 전에는 이름을 가린다 */
  hiddenUntilStage: StageId;
}

const special = (id: SpecialId, hiddenUntilStage: StageId): Achievement =>
  ({ id, group: 'special', goal: 10, progress: (s) => s.stats.special[id], hiddenUntilStage });
const staff = (id: StaffId, goal: number, hiddenUntilStage: StageId): Achievement =>
  ({ id, group: 'staff', goal, progress: (s) => s.staff[id], hiddenUntilStage });
const hand = (id: string, goal: number, progress: Achievement['progress']): Achievement =>
  ({ id, group: 'hand', goal, progress, hiddenUntilStage: 0 });

export const ACHIEVEMENTS: readonly Achievement[] = [
  hand('first', 1, (s) => s.stats.sorted),
  hand('hundred', 100, (s) => s.stats.sorted),
  hand('thousand', 1000, (s) => s.stats.sorted),
  hand('streak', 50, (s) => s.stats.streak),
  hand('invalid', 50, (s) => s.stats.invalid),
  { id: 'heat', group: 'heat', goal: 100, progress: (s) => s.heat, hiddenUntilStage: 0 },
  { id: 'heatHold', group: 'heat', goal: 60, progress: (s) => s.stats.heatFull, hiddenUntilStage: 0 },
  special('slime', 0),
  special('ghost', 1),
  special('dragon', 2),
  staff('goblin', 10, 0),
  staff('golem', 10, 0),
  staff('circle', 10, 1),
  staff('office', 5, 2),
  {
    id: 'fief', group: 'election', goal: 1, hiddenUntilStage: 0,
    progress: (s) => (s.stage === 2 || (s.stage === 1 && s.phase === 'stageDone') ? 1 : 0),
  },
  {
    id: 'allEndings', group: 'election', goal: 3, hiddenUntilStage: 0,
    progress: (s) => s.endings.filter((e) => e !== 'void').length,
  },
];

/** 조건을 채운 도장을 찍고, 새로 찍힌 것을 돌려준다 */
export function awardStamps(s: GameState): string[] {
  const fresh = ACHIEVEMENTS
    .filter((a) => !s.stamps.includes(a.id) && a.progress(s) >= a.goal - 1e-6)
    .map((a) => a.id);
  s.stamps.push(...fresh);
  return fresh;
}
