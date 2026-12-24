import { BALANCE } from './balance.ts';
import type { Days, GameState, StageId, Today } from './types.ts';

/** 소수 계산의 오차로 보는 크기 */
export const EPSILON = 1e-6;

/** 이 단계가 시작되기 전까지의 날수 */
const daysBefore = (stage: StageId): number =>
  BALANCE.stages.slice(0, stage).reduce((n, x) => n + x.days.length, 0);
export const DAYS = BALANCE.stages.reduce((n, x) => n + x.days.length, 0);
export const lastDayOf = (stage: StageId): number => daysBefore(stage) + BALANCE.stages[stage].days.length;

const counted = (s: GameState): number => s.raw[0] + s.raw[1] + s.raw[2] + s.raw[3];
/** 오늘이 끝나는 표 수 (지금 단계 기준) */
const endOf = (s: GameState): number => BALANCE.stages[s.stage].days[s.days.today.day - daysBefore(s.stage) - 1]!;

/** 그 단계에서 votes표까지 셌으면 며칠째인지 */
export function dayAt(stage: StageId, votes: number): number {
  const passed = BALANCE.stages[stage].days.filter((end) => votes + EPSILON >= end).length;
  return Math.min(lastDayOf(stage), daysBefore(stage) + passed + 1);
}

const startDay = (day: number, from: number, gold = 0): Today => ({ day, from, gold, sorted: 0, wrong: 0, events: [] });
export const newDays = (stage: StageId, votes: number): Days => ({ today: startDay(dayAt(stage, votes), votes), papers: [], read: 0 });

export const todayLeft = (s: GameState): number =>
  s.phase === 'counting' ? Math.max(0, endOf(s) - Math.floor(counted(s) + EPSILON)) : 0;

/** 오늘 센 비율. 시작점은 정산을 시작한 때가 아니라 그날의 시작이다. */
export function todayShare(s: GameState): number {
  if (s.phase !== 'counting') return 1;
  const start = BALANCE.stages[s.stage].days[s.days.today.day - daysBefore(s.stage) - 2] ?? 0;
  return Math.max(0, Math.min(1, (counted(s) - start) / (endOf(s) - start)));
}

/** 끝난 날마다 신문을 한 장씩 낸다. 넘친 표와 그 금화는 다음 날로 넘긴다. */
export function closeDays(s: GameState): void {
  const { days } = s;
  while (days.papers.at(-1)?.day !== days.today.day) {
    const { today } = days;
    const end = endOf(s);
    const over = Math.max(0, counted(s) - end);
    if (counted(s) + EPSILON < end) return;
    const gold = today.gold - over;
    const perfect = today.wrong === 0 && today.sorted > BALANCE.perfectDay.sorted;
    const bonus = perfect ? gold * BALANCE.perfectDay.bonus : 0;
    s.gold += bonus;
    const { day, from, sorted, wrong, events } = today;
    days.papers.push({ day, votes: end - from, gold, sorted, wrong, bonus, events });
    if (day === lastDayOf(s.stage)) days.today = startDay(day, end);
    else days.today = startDay(day + 1, end, over);
  }
}

/** 다음 단계의 첫날 */
export function openStage(s: GameState): void {
  s.days.today = newDays(s.stage, 0).today;
}

export function markRead(s: GameState, day: number): void {
  s.days.read = Math.max(s.days.read, day);
}

/** 편지에 답한 일을 그날 기사로 남긴다. 단계가 끝난 뒤라면 이미 나온 마지막 신문에 싣는다. */
export function recordAnswer(s: GameState, event: Today['events'][number]): void {
  const { today, papers } = s.days;
  const last = papers.at(-1);
  (last?.day === today.day ? last : today).events.push(event);
}
