import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/core/balance.ts';
import { closeDays, DAYS, dayAt, markRead, newDays, todayLeft, todayShare } from '../src/core/days.ts';
import { advance, counted, newGame, nextElection, sortBallot, tick } from '../src/core/engine.ts';
import { answer } from '../src/core/events.ts';
import { applyOffline } from '../src/core/offline.ts';
import { decodeSave, encodeSave } from '../src/core/save.ts';
import type { GameState, Slot, StageId } from '../src/core/types.ts';
import { seeded, sum } from './helpers.ts';

const rng = seeded(7);
/** 어느 단계의 몇 표까지 센 상태 */
function at(stage: StageId, votes: number): GameState {
  const s = newGame(seeded(1));
  s.stage = stage;
  s.raw = [votes, 0, 0, 0];
  s.days = newDays(stage, votes);
  return s;
}
const right = (s: GameState) => { s.lock = 0; s.ballot = { answer: 0, marks: [0], special: null }; return sortBallot(s, 0, rng); };
const wrong = (s: GameState) => { s.lock = 0; sortBallot(s, ((s.ballot.answer + 1) % 4) as Slot, rng); };

test('13일이고, 날의 끝은 정수 표이며 갈수록 커진다', () => {
  expect(DAYS).toBe(13);
  BALANCE.stages.forEach((stage) => {
    expect(stage.days.at(-1)).toBe(stage.votes);
    stage.days.forEach((end, i) => {
      expect(Number.isInteger(end)).toBe(true);
      expect(end).toBeGreaterThan(stage.days[i - 1] ?? 0);
    });
  });
});

test.each([
  [0, 0, 1], [0, 4999, 1], [0, 5000, 1], [1, 0, 2], [1, 35_999, 2], [1, 36_000, 3], [1, 135_000, 4], [1, 300_000, 4],
  [2, 0, 5], [2, 192_000, 6], [2, 15_999_999, 13], [2, 16_000_000, 13],
] as const)('단계 %s에서 %s표면 %s일째', (stage, votes, day) => expect(dayAt(stage, votes)).toBe(day));

test('오늘 남은 표와 센 비율', () => {
  const s = at(1, 36_000 + 24_750);
  expect(todayLeft(s)).toBe(74_250);
  expect(todayShare(s)).toBeCloseTo(0.25);
});

describe('하루의 끝', () => {
  test('경계를 넘으면 신문이 나오고 넘친 표는 다음 날 것', () => {
    const s = at(1, 35_990);
    s.bundle = 5;
    right(s);
    expect(s.days.papers).toEqual([{ day: 2, votes: 10, gold: 10, sorted: 1, wrong: 0, bonus: 0, events: [] }]);
    expect(s.days.today).toMatchObject({ day: 3, from: 36_000, gold: 22, sorted: 0, wrong: 0 });
    expect(s.gold).toBe(32);
    expect(todayLeft(s)).toBe(99_000 - 22);
  });

  test('자리를 비워 여러 날이 지나도 날마다 한 장, 표의 합은 그대로', () => {
    const s = at(1, 0);
    s.staff.office = 40;
    const r = applyOffline(s, 8 * 3600);
    expect(s.phase).toBe('stageDone');
    expect(s.days.papers.map((p) => p.day)).toEqual([2, 3, 4]);
    expect(sum(s.days.papers.map((p) => p.votes))).toBe(300_000);
    expect(r.papers).toBe(3);
    expect(r.gold).toBeCloseTo(300_000);
  });

  test('선거 전체: 13장, 표와 금화의 합이 맞고 다음 선거에서 비워진다', () => {
    const s = newGame(seeded(3));
    for (let i = 0; i < 3; i++) {
      s.staff.office = 60;
      for (let k = 0; k < 40_000 && s.phase === 'counting'; k++) tick(s, 1);
      expect(s.phase).toBe('stageDone');
      advance(s, rng);
    }
    expect(s.days.papers.map((p) => p.day)).toEqual(Array.from({ length: 13 }, (_, i) => i + 1));
    expect(sum(s.days.papers.map((p) => p.votes))).toBe(sum(s.rawTotals));
    expect(sum(s.days.papers.map((p) => p.gold))).toBeCloseTo(s.gold, 0);
    nextElection(s, rng);
    expect(s.days).toEqual(newDays(0, 0));
  });

  test('단계가 끝나도 마지막 신문은 한 장이고, 넘어가면 다음 날이 시작된다', () => {
    const s = at(0, 4_999);
    right(s);
    expect(s.phase).toBe('stageDone');
    tick(s, 5);
    applyOffline(s, 100);
    expect(s.days.papers.map((p) => p.day)).toEqual([1]);
    expect(todayLeft(s)).toBe(0);
    advance(s, rng);
    expect(s.days.today).toMatchObject({ day: 2, from: 0 });
  });
});

describe('실수 없는 하루', () => {
  function play(sorts: number, mistakes: number): GameState {
    const s = at(0, 0);
    for (let i = 0; i < mistakes; i++) wrong(s);
    for (let i = 0; i < sorts; i++) right(s);
    s.staff.office = 60;
    s.heat = 0;
    for (let i = 0; i < 100 && s.phase === 'counting'; i++) tick(s, 1);
    return s;
  }
  test('20장 넘게 맞게 분류하면 그날 번 금화의 10%', () => {
    const s = play(21, 0);
    expect(s.days.papers[0]).toMatchObject({ sorted: 21, wrong: 0, gold: 5000, bonus: 500 });
    expect(s.gold).toBeCloseTo(5500);
  });
  test('20장이면 없음', () => expect(play(20, 0).days.papers[0]!.bonus).toBe(0));
  test('한 번이라도 틀리면 없음', () => expect(play(30, 1).days.papers[0]).toMatchObject({ wrong: 1, bonus: 0 }));
  test('뒷돈은 번 금화에 넣지 않는다', () => {
    const s = at(0, 2000);
    s.letters = ['demon1'];
    s.arrived = ['demon1'];
    answer(s, 'demon1', 'accept');
    expect(s.gold).toBe(200);
    expect(s.days.today.gold).toBe(0);
  });
});

test('편지에 답한 날의 신문에 남고, 결과 화면에서 답하면 마지막 신문에 남는다', () => {
  const s = at(1, 35_999);
  s.arrived = ['demon2', 'church2'];
  s.letters = ['demon2', 'church2'];
  answer(s, 'demon2', 'refuse');
  right(s);
  expect(s.days.papers[0]!.events).toEqual([{ id: 'demon2', choice: 'refuse' }]);
  expect(s.days.today.events).toEqual([]);
  s.staff.office = 60;
  tick(s, 2000);
  expect(s.phase).toBe('stageDone');
  answer(s, 'church2', 'accept');
  expect(s.days.papers.at(-1)!.events).toEqual([{ id: 'church2', choice: 'accept' }]);
});

describe('저장', () => {
  const settings = { sound: true, reduceMotion: null };
  const roundTrip = (s: GameState, change: (state: any) => void = () => {}) => {
    const data = JSON.parse(encodeSave({ state: s, savedAt: 1, settings }));
    change(data.state);
    return decodeSave(JSON.stringify(data))?.state ?? null;
  };
  const played = () => {
    const s = at(1, 35_990);
    s.bundle = 5;
    right(s);
    wrong(s);
    s.rawTotals = [5000, 0, 0, 0];
    return s;
  };

  test('신문과 오늘의 정산이 남는다', () => {
    const s = played();
    expect(roundTrip(s)!.days).toEqual(s.days);
  });
  test('경계 바로 아래에서 끝난 날의 저장도 신문을 지킨다', () => {
    const s = at(1, 0);
    s.rawTotals = [5000, 0, 0, 0];
    s.raw = [36_000 - 5e-7, 0, 0, 0];
    closeDays(s);
    expect(s.days.papers).toHaveLength(1);
    expect(roundTrip(s)!.days).toEqual(s.days);
  });
  test('읽은 신문이 저장되고, 기록이 없으면 모두 읽은 것으로 본다', () => {
    const s = played();
    expect(s.days.read).toBe(0);
    expect(roundTrip(s)!.days.read).toBe(0);
    markRead(s, 2);
    markRead(s, 1);
    expect(roundTrip(s)!.days.read).toBe(2);
    s.days.read = 0;
    expect(roundTrip(s, (d) => { delete d.days.read; })!.days.read).toBe(2);
  });
  test('하루 정보가 없는 예전 저장은 센 표로 날을 정한다', () => {
    const s = played();
    expect(roundTrip(s, (d) => { delete d.days; })!.days).toEqual(newDays(1, counted(s)));
  });
  test.each([
    ['날이 안 맞음', (d: any) => { d.days.today.day = 9; }],
    ['시작이 센 표보다 큼', (d: any) => { d.days.today.from = 1e9; }],
    ['음수', (d: any) => { d.days.papers[0].gold = -1; }],
    ['날이 겹침', (d: any) => { d.days.papers.push(d.days.papers[0]); }],
    ['모르는 선택', (d: any) => { d.days.today.events = [{ id: 'demon1', choice: 'x' }]; }],
    ['모양이 다름', (d: any) => { d.days = 3; }],
  ])('망가진 하루 정보(%s)는 새로 만들고 진행은 지킨다', (_, change) => {
    const s = played();
    const back = roundTrip(s, change)!;
    expect(back.days).toEqual(newDays(1, counted(s)));
    expect(back.gold).toBe(s.gold);
  });
});
