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

export type ChoiceId = 'accept' | 'refuse' | 'restore' | 'ignore' | 'burn';
export interface Answered { id: EventId; choice: ChoiceId }

/** 하루의 정산. 금화는 표로 번 것만 센다. */
interface DayTally {
  day: number;
  gold: number;
  sorted: number;
  wrong: number;
  events: Answered[];
}
export interface Today extends DayTally {
  /** 정산을 시작한 표 수 (지금 단계 기준) */
  from: number;
}
export interface Paper extends DayTally {
  votes: number;
  /** 실수 없는 하루 보너스 */
  bonus: number;
}
export interface Days {
  today: Today;
  papers: Paper[];
  /** 마지막으로 읽은 신문의 날. 0이면 아직 없음 */
  read: number;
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
  /** 맨 앞 편지가 기다린 초. 저장하지 않는다. */
  letterWait: number;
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
  /** 오늘의 정산과 이번 선거의 신문 */
  days: Days;
  stamps: string[];
  endings: EndingId[];
  tutorial: 0 | 1 | 2 | 3;
}
