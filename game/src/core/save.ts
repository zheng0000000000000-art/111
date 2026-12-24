import { ACHIEVEMENTS } from './achievements.ts';
import { BALANCE, STAFF_IDS } from './balance.ts';
import { dayAt, DAYS, EPSILON, lastDayOf, newDays } from './days.ts';
import type { Answered, Ballot, ChoiceId, Days, EndingId, EventId, Four, GameState, RaceId, SpecialId, StageId } from './types.ts';

export interface Settings {
  sound: boolean;
  /** null이면 시스템 설정을 따른다 */
  reduceMotion: boolean | null;
}
export interface SaveFile { state: GameState; savedAt: number; settings: Settings }

const RACES: readonly RaceId[] = BALANCE.stages[2].races;
const SPECIALS: readonly SpecialId[] = ['slime', 'ghost', 'dragon'];
const ENDINGS: readonly EndingId[] = ['hero', 'demon', 'pope', 'void'];
const EVENT_IDS: readonly EventId[] = BALANCE.events.map((e) => e.id);
const CHOICES: readonly ChoiceId[] = ['accept', 'refuse', 'restore', 'ignore', 'burn'];
const STAMP_IDS: readonly string[] = ACHIEVEMENTS.map((a) => a.id);

export function encodeSave(file: SaveFile): string {
  return JSON.stringify({ ...file, state: { ...file.state, heat: 0 } });
}

class Invalid extends Error {}
function check(ok: boolean): asserts ok {
  if (!ok) throw new Invalid();
}

type Dict = Record<string, unknown>;
const dict = (v: unknown): Dict => {
  check(typeof v === 'object' && v !== null && !Array.isArray(v));
  return v as Dict;
};
const list = (v: unknown): unknown[] => { check(Array.isArray(v)); return v; };
const num = (v: unknown, min = 0, max = Number.MAX_VALUE): number => {
  check(typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max);
  return v;
};
const int = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): number => {
  const n = num(v, min, max);
  check(Number.isInteger(n));
  return n;
};
const bool = (v: unknown): boolean => { check(typeof v === 'boolean'); return v; };
const oneOf = <T>(v: unknown, options: readonly T[]): T => {
  check(options.includes(v as T));
  return v as T;
};
const uniqueOf = <T>(v: unknown, options: readonly T[]): T[] => {
  const items = list(v).map((x) => oneOf(x, options));
  check(new Set(items).size === items.length);
  return items;
};
const four = (v: unknown): Four => {
  const items = list(v).map((x) => num(x));
  check(items.length === 4);
  return items as Four;
};
const total = (v: Four): number => v[0] + v[1] + v[2] + v[3];

function readBallot(v: unknown): Ballot {
  const d = dict(v);
  const marks = uniqueOf(d.marks, [0, 1, 2] as const);
  const answer = oneOf(d.answer, [0, 1, 2, 3] as const);
  check(marks.length === 1 ? answer === marks[0] : answer === 3 && marks.length !== 3);
  return { answer, marks, special: oneOf(d.special, [null, ...SPECIALS]) };
}

/** 하루 정보가 없거나 어긋나면 센 표로 새로 만든다. 이 때문에 진행을 버리지는 않는다. */
function readDays(v: unknown, phase: GameState['phase'], stage: StageId, votes: number): Days {
  const tally = (d: Dict) => ({
    day: int(d.day, 1, DAYS),
    gold: num(d.gold),
    sorted: int(d.sorted),
    wrong: int(d.wrong),
    events: list(d.events).map((x): Answered => {
      const e = dict(x);
      return { id: oneOf(e.id, EVENT_IDS), choice: oneOf(e.choice, CHOICES) };
    }),
  });
  try {
    const d = dict(v);
    const t = dict(d.today);
    const today = { ...tally(t), from: num(t.from, 0, votes + EPSILON) };
    check(today.day === dayAt(stage, votes));
    const papers = list(d.papers).map((x) => {
      const p = dict(x);
      return { ...tally(p), votes: num(p.votes), bonus: num(p.bonus) };
    });
    const latest = phase === 'counting' ? today.day - 1 : lastDayOf(stage);
    papers.forEach((p, i) => check(p.day <= latest && p.day > (papers[i - 1]?.day ?? 0)));
    const last = papers.at(-1)?.day ?? 0;
    return { today, papers, read: d.read === undefined ? last : int(d.read, 0, last) };
  } catch (error) {
    if (error instanceof Invalid) return newDays(stage, votes);
    throw error;
  }
}

function readState(v: unknown): GameState {
  const d = dict(v);
  const stats = dict(d.stats);
  const special = dict(stats.special);
  const staff = dict(d.staff);
  const stage: StageId = oneOf(d.stage, [0, 1, 2] as const);
  const phase = oneOf(d.phase, ['counting', 'stageDone', 'ended'] as const);

  const raw = four(d.raw);
  const rawTotals = four(d.rawTotals);
  const target = BALANCE.stages[stage].votes;
  const done = BALANCE.stages.slice(0, phase === 'ended' ? 3 : stage).reduce((a, x) => a + x.votes, 0);
  check(total(rawTotals) === done);
  if (phase === 'counting') check(total(raw) < target);
  if (phase === 'stageDone') check(total(raw) === target);
  if (phase === 'ended') check(stage === 2 && total(raw) === 0);

  const arrived = uniqueOf(d.arrived, EVENT_IDS);
  return {
    version: oneOf(d.version, [1] as const),
    phase,
    stage,
    gold: num(d.gold),
    raw,
    rawTotals,
    faith: int(d.faith, 0, BALANCE.faithMax),
    fraud: int(d.fraud, 0, BALANCE.fraudMax),
    letters: uniqueOf(d.letters, arrived),
    letterWait: 0,
    arrived,
    staff: Object.fromEntries(STAFF_IDS.map((id) => [id, int(staff[id], 0, 1000)])) as GameState['staff'],
    bundle: int(d.bundle, 0, 40),
    heat: num(d.heat, 0, 100),
    sinceCorrect: num(d.sinceCorrect),
    lock: num(d.lock, 0, BALANCE.lock),
    race: oneOf(d.race, RACES),
    boxLeft: int(d.boxLeft, 1, BALANCE.boxSize),
    ballot: readBallot(d.ballot),
    stats: {
      sorted: int(stats.sorted),
      streak: int(stats.streak),
      invalid: int(stats.invalid),
      special: Object.fromEntries(SPECIALS.map((id) => [id, int(special[id])])) as GameState['stats']['special'],
      heatFull: num(stats.heatFull),
    },
    days: readDays(d.days, phase, stage, phase === 'ended' ? target : total(raw)),
    stamps: uniqueOf(d.stamps, STAMP_IDS),
    endings: uniqueOf(d.endings, ENDINGS),
    tutorial: oneOf(d.tutorial, [0, 1, 2, 3] as const),
  };
}

/** 조금이라도 이상한 저장은 null. 알려진 칸만 새 객체로 옮긴다. */
export function decodeSave(text: string): SaveFile | null {
  try {
    const d = dict(JSON.parse(text));
    const settings = dict(d.settings);
    return {
      state: readState(d.state),
      savedAt: num(d.savedAt),
      settings: { sound: bool(settings.sound), reduceMotion: oneOf(settings.reduceMotion, [null, true, false]) },
    };
  } catch (error) {
    if (error instanceof Invalid || error instanceof SyntaxError) return null;
    throw error;
  }
}
