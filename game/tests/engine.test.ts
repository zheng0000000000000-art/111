import { describe, expect, test } from 'vitest';
import {
  advance, baseRate, bundleSize, buy, costOf, counted, heatMultiplier, isUnlocked, newGame, nextElection,
  progress, shownTotals, shownVotes, sortBallot, staffRate, tick,
} from '../src/core/engine.ts';
import type { GameState, Rng, Slot } from '../src/core/types.ts';
import { seeded, sum } from './helpers.ts';

const rng: Rng = seeded(7);
const game = (patch: Partial<GameState> = {}): GameState => Object.assign(newGame(seeded(1)), patch);
const plain = (s: GameState): GameState => { s.ballot = { answer: 1, marks: [1], special: null }; return s; };
const right = (s: GameState) => sortBallot(s, s.ballot.answer, rng);
const wrongSlot = (s: GameState): Slot => ((s.ballot.answer + 1) % 4) as Slot;

/** 지금 단계를 직원만으로 끝낸다 */
function finishStage(s: GameState): void {
  s.staff.office = 60;
  for (let i = 0; i < 2000 && s.phase === 'counting'; i++) tick(s, 5);
  expect(s.phase).toBe('stageDone');
}

describe('분류', () => {
  test('틀리면 열기가 0이 되고 다시 쌓인다', () => {
    const s = plain(game({ heat: 80 }));
    expect(sortBallot(s, wrongSlot(s), rng)).toEqual({ kind: 'wrong', heatLost: true });
    expect(s.heat).toBe(0);
    expect(heatMultiplier(s)).toBe(1);
    tick(s, 0.5);
    right(s);
    expect(s.heat).toBeGreaterThan(0);
  });

  test('잠긴 동안의 입력은 열기를 건드리지 않는다', () => {
    const s = plain(game({ heat: 80, lock: 0.4 }));
    expect(sortBallot(s, wrongSlot(s), rng)).toEqual({ kind: 'ignored' });
    expect(s.heat).toBe(80);
  });

  test('맞으면 묶음만큼 표와 금화', () => {
    const s = plain(game({ bundle: 2 }));
    expect(bundleSize(s)).toBe(4);
    expect(right(s)).toEqual({ kind: 'correct', votes: 4, gold: 4, special: null });
    expect(s.raw).toEqual([0, 4, 0, 0]);
    expect(s.gold).toBe(4);
    expect(s.stats.sorted).toBe(1);
    expect(s.stats.streak).toBe(1);
    expect(s.heat).toBe(8);
  });

  test('틀리면 0.4초 잠기고 금화와 용지는 그대로', () => {
    const s = plain(game({ heat: 30, gold: 5 }));
    right(s);
    const before = { gold: s.gold, ballot: s.ballot };
    expect(sortBallot(s, wrongSlot(s), rng)).toEqual({ kind: 'wrong', heatLost: true });
    expect({ gold: s.gold, ballot: s.ballot }).toEqual(before);
    expect(s.stats.streak).toBe(0);
    expect(right(s).kind).toBe('ignored');
    tick(s, 0.3);
    expect(right(s).kind).toBe('ignored');
    tick(s, 0.1);
    expect(right(s).kind).toBe('correct');
  });

  test('12묶음마다 종족이 바뀐다', () => {
    const s = game();
    const first = s.race;
    for (let i = 0; i < 11; i++) right(s);
    expect(s.race).toBe(first);
    expect(s.boxLeft).toBe(1);
    right(s);
    expect(s.race).not.toBe(first);
    expect(s.boxLeft).toBe(12);
  });

  test('특별한 표는 묶음 10배와 10초치 수입 중 큰 쪽을 준다', () => {
    const s = game();
    s.ballot = { answer: 0, marks: [0], special: 'slime' };
    expect(right(s)).toEqual({ kind: 'correct', votes: 1, gold: 10, special: 'slime' });
    expect(s.heat).toBe(50);
    expect(s.stats.special.slime).toBe(1);

    const rich = game({ bundle: 1 });
    rich.staff.golem = 9;
    rich.ballot = { answer: 0, marks: [0], special: 'ghost' };
    expect(right(rich)).toMatchObject({ votes: 2, gold: 360 });
  });

  test('무효표를 찾으면 센다', () => {
    const s = game();
    s.ballot = { answer: 3, marks: [0, 2], special: null };
    right(s);
    expect(s.raw).toEqual([0, 0, 0, 1]);
    expect(s.stats.invalid).toBe(1);
  });
});

describe('열기', () => {
  test('2초 뒤부터 초당 5씩 식는다', () => {
    const s = game({ heat: 100, sinceCorrect: 0 });
    tick(s, 2);
    expect(s.heat).toBeCloseTo(100);
    tick(s, 1);
    expect(s.heat).toBeCloseTo(95);
    const once = game({ heat: 100, sinceCorrect: 0 });
    tick(once, 3);
    expect(once.heat).toBeCloseTo(95);
    tick(once, 60);
    expect(once.heat).toBe(0);
  });

  test('100을 넘지 않는다', () => {
    const s = plain(game({ heat: 97 }));
    right(s);
    expect(s.heat).toBe(100);
  });

  test('100이면 직원이 3배 빠르다', () => {
    const s = game({ heat: 100, sinceCorrect: 0, stamps: ['heat'] }); // 도장 1개: +4%
    s.staff.goblin = 2;
    expect(heatMultiplier(s)).toBe(3);
    tick(s, 1);
    expect(counted(s)).toBeCloseTo(3.12);
    expect(s.gold).toBeCloseTo(3.12);
  });
});

describe('업그레이드', () => {
  test('보유 수 10, 25, 50에서 2배', () => {
    const s = game();
    const at = (n: number) => { s.staff.goblin = n; return staffRate(s, 'goblin'); };
    expect([at(9), at(10), at(25), at(50)]).toEqual([4.5, 10, 50, 200]);
  });

  test('비용', () => {
    const s = game({ gold: 1e6 });
    expect(costOf(s, 'goblin')).toBe(20);
    expect(buy(s, 'goblin')).toBe(true);
    expect(s.gold).toBe(1e6 - 20);
    expect(costOf(s, 'goblin')).toBe(26);
    expect(costOf(s, 'bundle')).toBe(100);
    buy(s, 'bundle');
    expect(costOf(s, 'bundle')).toBe(1000);
  });

  test('돈이 모자라면 못 산다', () => {
    const s = game({ gold: 19.9 });
    expect(buy(s, 'goblin')).toBe(false);
    expect(s.gold).toBe(19.9);
  });

  test('잠긴 직원은 못 산다', () => {
    const s = game({ gold: 1e9 });
    expect(isUnlocked(s, 'circle')).toBe(false);
    expect(buy(s, 'circle')).toBe(false);
    expect(s.gold).toBe(1e9);
    s.stage = 1;
    expect(buy(s, 'circle')).toBe(true);
    expect(isUnlocked(s, 'office')).toBe(false);
  });

  test('도장과 엔딩 보너스를 곱한다', () => {
    const s = game({ stamps: ['first', 'hundred', 'thousand', 'streak', 'invalid'], endings: ['hero'] });
    s.staff.golem = 1;
    expect(baseRate(s)).toBeCloseTo(9.6);
    s.endings = ['hero', 'demon', 'pope'];
    expect(baseRate(s)).toBeCloseTo(19.2);
  });
});

describe('단계', () => {
  test.each([[0.1, 0], [0.1, 3], [7, 0], [7, 3]])('끝나면 합계가 정확히 표 수와 같다 (간격 %s초, 검은손 %s)', (dt, fraud) => {
    const s = game({ fraud });
    s.staff.golem = 9;
    for (let i = 0; i < 20_000 && s.phase === 'counting'; i++) {
      if (i % 3 === 0) right(s);
      tick(s, dt);
    }
    expect(s.phase).toBe('stageDone');
    expect(progress(s)).toBe(1);
    for (const votes of [s.raw, shownVotes(s)]) {
      expect(sum(votes)).toBe(5000);
      expect(votes.every((v) => Number.isInteger(v) && v >= 0)).toBe(true);
    }
  });

  test('100%를 넘는 표와 금화는 없다', () => {
    const s = game();
    s.staff.office = 50;
    tick(s, 1000);
    expect(s.gold).toBeCloseTo(5000, 3);
    const hand = game({ bundle: 5 });
    hand.raw = [4990, 0, 0, 0];
    expect(right(plain(hand))).toMatchObject({ votes: 10, gold: 10 });
    expect(hand.phase).toBe('stageDone');
  });

  test('끝난 뒤에는 아무것도 바뀌지 않는다', () => {
    const s = game({ gold: 1000 });
    finishStage(s);
    const before = structuredClone(s);
    expect(right(s).kind).toBe('ignored');
    expect(buy(s, 'goblin')).toBe(false);
    tick(s, 10);
    expect(s).toEqual(before);
  });

  test('버튼을 연타해도 한 단계만 넘어간다', () => {
    const s = game();
    expect(advance(s, rng)).toBe(false);
    finishStage(s);
    const { gold } = s;
    expect(advance(s, rng)).toBe(true);
    expect(advance(s, rng)).toBe(false);
    expect(s.stage).toBe(1);
    expect(s.phase).toBe('counting');
    expect(s.raw).toEqual([0, 0, 0, 0]);
    expect(sum(s.rawTotals)).toBe(5000);
    expect(s.gold).toBe(gold);
    expect(s.staff.office).toBe(60);
  });

  test('왕국이 끝나면 결과, 그다음 엔딩, 그다음 선거', () => {
    const s = game({ endings: ['hero'] });
    s.stats.sorted = 60;
    s.stamps = ['first'];
    expect(nextElection(s, rng)).toBe(false);
    for (let i = 0; i < 3; i++) { finishStage(s); expect(advance(s, rng)).toBe(true); }
    expect(s.phase).toBe('ended');
    expect(sum(s.rawTotals)).toBe(16_305_000);
    expect(sum(shownTotals(s))).toBe(16_305_000);
    expect(s.endings).toEqual(['hero']);

    const { stamps } = s;
    Object.assign(s, { faith: 2, fraud: 1 });
    expect(nextElection(s, rng)).toBe(true);
    expect(s).toMatchObject({
      phase: 'counting', stage: 0, gold: 0, heat: 0, bundle: 0, faith: 0, fraud: 0, letters: [], arrived: [],
      raw: [0, 0, 0, 0], rawTotals: [0, 0, 0, 0], stamps, endings: ['hero'],
      staff: { goblin: 0, golem: 0, circle: 0, office: 0 },
    });
    expect(s.stats.sorted).toBe(60);
  });
});

test('안내는 첫 분류, 첫 고용 비용, 첫 고용 순으로 넘어간다', () => {
  const s = plain(game());
  expect(s.tutorial).toBe(0);
  right(s);
  expect(s.tutorial).toBe(1);
  s.gold = 20;
  tick(s, 0.1);
  expect(s.tutorial).toBe(2);
  buy(s, 'goblin');
  expect(s.tutorial).toBe(3);
});
