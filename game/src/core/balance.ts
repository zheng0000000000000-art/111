import type { EventId, RaceId, StaffId, StageId, Support } from './types.ts';

/** days: 하루가 끝나는 표 수 */
interface StageBalance { votes: number; days: number[]; races: RaceId[] }
interface StaffBalance { rate: number; cost: number; growth: number; stage: StageId }
interface EventBalance { id: EventId; stage: StageId; at: number }

const STAGES: [StageBalance, StageBalance, StageBalance] = [
  { votes: 5_000, days: [5_000], races: ['human', 'orc', 'slime'] },
  { votes: 300_000, days: [36_000, 135_000, 300_000], races: ['human', 'orc', 'slime', 'elf', 'ghost'] },
  {
    votes: 16_000_000,
    days: [192_000, 560_000, 1_200_000, 2_240_000, 3_840_000, 6_080_000, 8_800_000, 12_320_000, 16_000_000],
    races: ['human', 'orc', 'slime', 'elf', 'ghost', 'dragon'],
  },
];

const STAFF: Record<StaffId, StaffBalance> = {
  goblin: { rate: 0.5, cost: 20, growth: 1.3, stage: 0 },
  golem: { rate: 4, cost: 500, growth: 1.3, stage: 0 },
  circle: { rate: 30, cost: 20_000, growth: 1.3, stage: 1 },
  office: { rate: 250, cost: 800_000, growth: 1.3, stage: 2 },
};

const EVENTS: EventBalance[] = [
  { id: 'demon1', stage: 0, at: 0.25 },
  { id: 'church1', stage: 0, at: 0.65 },
  { id: 'demon2', stage: 1, at: 0.15 },
  { id: 'church2', stage: 1, at: 0.4 },
  { id: 'demon3', stage: 1, at: 0.65 },
  { id: 'church3', stage: 1, at: 0.9 },
  { id: 'demon4', stage: 2, at: 0.1 },
  { id: 'church4', stage: 2, at: 0.3 },
  { id: 'conscience', stage: 2, at: 0.8 },
];

const SUPPORT: Support = [0.44, 0.26, 0.22];

/** 게임의 모든 수치. 밸런스는 여기서만 바꾼다. */
export const BALANCE = {
  stages: STAGES,
  staff: STAFF,
  bundle: { cost: 100, growth: 10 },
  /** 보유 수가 여기에 닿을 때마다 그 직원의 생산이 2배 */
  milestones: [10, 25, 50],
  heat: { perSort: 8, perSpecial: 50, delay: 2, cool: 5, bonus: 2 },
  special: { chance: 0.15, multiplier: 10 },
  /** 틀린 뒤 분류할 수 없는 초 */
  lock: 0.4,
  boxSize: 12,
  /** 이보다 많이 손으로 분류하고 틀리지 않은 날의 보너스 */
  perfectDay: { sorted: 20, bonus: 0.1 },
  invalid: 0.08,
  support: SUPPORT,
  /** 신앙 1단계마다 용사에서 교황으로 옮겨 가는 지지율 */
  faithStep: 0.05,
  faithMax: 4,
  /** 검은손 1단계마다 마왕 표로 둔갑하는 비율(%) */
  fraudPercent: 7,
  fraudMax: 5,
  /** 신앙 1단계마다 열기 식는 속도가 줄어드는 비율 */
  prayer: 0.15,
  bribe: { seconds: 600, min: 200 },
  events: EVENTS,
  /** 답하지 않은 편지가 사라질 때까지의 초 */
  letterSeconds: 30,
  stampBonus: 0.04,
  endingMultiplier: 2,
  offline: { rate: 0.5, maxSeconds: 8 * 60 * 60, reportSeconds: 60 },
};

export const STAFF_IDS: readonly StaffId[] = ['goblin', 'golem', 'circle', 'office'];
