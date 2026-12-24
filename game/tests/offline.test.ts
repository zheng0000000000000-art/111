import { expect, test } from 'vitest';
import { newGame } from '../src/core/engine.ts';
import { applyOffline } from '../src/core/offline.ts';
import type { GameState } from '../src/core/types.ts';
import { seeded, sum } from './helpers.ts';

const game = (golem: number, patch: Partial<GameState> = {}): GameState => {
  const s = Object.assign(newGame(seeded(1)), patch);
  s.staff.golem = golem;
  return s;
};

test('50% 속도로 세고 열기는 무시한다', () => {
  const s = game(1, { heat: 100 });
  const r = applyOffline(s, 100);
  expect(r).toMatchObject({ seconds: 100, report: true });
  expect(r.votes).toBeCloseTo(200);
  expect(r.gold).toBeCloseTo(200);
  expect(sum(s.raw)).toBeCloseTo(200);
  expect(s.gold).toBeCloseTo(200);
  expect(s.heat).toBe(0);
});

test('아주 짧은 끊김은 그만큼만 식는다', () => {
  const s = game(1, { heat: 80 });
  applyOffline(s, 2);
  expect(s.heat).toBeCloseTo(70);
});

test('최대 8시간', () => {
  const long = game(1, { stage: 2 });
  const eight = game(1, { stage: 2 });
  expect(applyOffline(long, 100 * 3600)).toEqual(applyOffline(eight, 8 * 3600));
  expect(sum(long.raw)).toBeCloseTo(2 * 8 * 3600);
});

test('남은 표를 넘지 않고, 지나친 사건은 편지로 쌓인다', () => {
  const s = game(20, { stage: 1 });
  s.staff.office = 20;
  const r = applyOffline(s, 8 * 3600);
  expect(s).toMatchObject({ phase: 'stageDone', stage: 1, letters: ['demon2', 'church2', 'demon3', 'church3'] });
  expect(sum(s.raw)).toBe(300_000);
  expect(r.votes).toBeCloseTo(300_000);
  expect(applyOffline(s, 3600)).toMatchObject({ votes: 0, gold: 0, report: false });
});

test.each([-500, 0, NaN, Infinity * 0])('이상한 시간(%s)은 0으로 본다', (seconds) => {
  const s = game(1, { heat: 50 });
  expect(applyOffline(s, seconds)).toEqual({ seconds: 0, votes: 0, gold: 0, report: false, papers: 0 });
  expect(s.heat).toBe(50);
});

test('1분부터, 센 표가 있을 때만 알린다', () => {
  expect(applyOffline(game(1), 59).report).toBe(false);
  expect(applyOffline(game(1), 60).report).toBe(true);
  expect(applyOffline(game(0), 3600).report).toBe(false);
});
