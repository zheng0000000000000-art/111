/** 0 용사, 1 마왕, 2 교황, 3 무효 */
export type Slot = 0 | 1 | 2 | 3;
export type Candidate = 0 | 1 | 2;
export type StageId = 0 | 1 | 2;
/** 0 이상 1 미만의 난수 */
export type Rng = () => number;

export type StaffId = 'goblin' | 'golem' | 'circle' | 'office';
export type RaceId = 'human' | 'orc' | 'slime' | 'elf' | 'ghost' | 'dragon';
export type SpecialId = 'slime' | 'ghost' | 'dragon';
export type EndingId = 'hero' | 'demon' | 'pope' | 'void';
export type EventId =
  | 'demon1' | 'church1' | 'demon2' | 'church2' | 'demon3' | 'church3'
  | 'demon4' | 'church4' | 'conscience';

export type Four = [number, number, number, number];
export type Support = [number, number, number];

export interface Ballot {
  answer: Slot;
  marks: Candidate[];
  special: SpecialId | null;
}

export interface GameState {
  version: 1;
  phase: 'counting' | 'stageDone' | 'ended';
  stage: StageId;
  gold: number;
  /** 바꿔치기 전의 진짜 표 (지금 단계) */
  raw: Four;
  /** 바꿔치기 전의 진짜 표 (끝난 단계의 합) */
  rawTotals: Four;
  /** 신앙 0~4 */
  faith: number;
  /** 검은손 0~5 */
  fraud: number;
  /** 답을 기다리는 편지 */
  letters: EventId[];
  /** 이번 선거에 도착한 사건 */
  arrived: EventId[];
  staff: Record<StaffId, number>;
  /** 용지 묶음 구매 횟수 */
  bundle: number;
  heat: number;
  /** 마지막 정답 뒤로 지난 초 */
  sinceCorrect: number;
  /** 틀린 뒤 분류할 수 없는 남은 초 */
  lock: number;
  race: RaceId;
  boxLeft: number;
  ballot: Ballot;
  stats: {
    sorted: number;
    streak: number;
    invalid: number;
    special: Record<SpecialId, number>;
    /** 열기 100을 끊기지 않고 유지한 초 */
    heatFull: number;
  };
  stamps: string[];
  endings: EndingId[];
  tutorial: 0 | 1 | 2 | 3;
}
