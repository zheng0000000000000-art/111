import { expect, test } from 'vitest';
import { ACHIEVEMENTS, awardStamps } from '../src/core/achievements.ts';
import { advance, newGame, nextElection, sortBallot, tick } from '../src/core/engine.ts';
import type { GameState } from '../src/core/types.ts';
import { seeded } from './helpers.ts';

const rng = seeded(5);
const game = () => newGame(seeded(1));

type Case = [id: string, below: (s: GameState) => void, at: (s: GameState) => void];
const cases: Case[] = [
  ['first', () => {}, (s) => { s.stats.sorted = 1; }],
  ['hundred', (s) => { s.stats.sorted = 99; }, (s) => { s.stats.sorted = 100; }],
  ['thousand', (s) => { s.stats.sorted = 999; }, (s) => { s.stats.sorted = 1000; }],
  ['streak', (s) => { s.stats.streak = 49; }, (s) => { s.stats.streak = 50; }],
  ['invalid', (s) => { s.stats.invalid = 49; }, (s) => { s.stats.invalid = 50; }],
  ['heat', (s) => { s.heat = 99.9; }, (s) => { s.heat = 100; }],
  ['heatHold', (s) => { s.stats.heatFull = 59; }, (s) => { s.stats.heatFull = 60; }],
  ['slime', (s) => { s.stats.special.slime = 9; }, (s) => { s.stats.special.slime = 10; }],
  ['ghost', (s) => { s.stats.special.ghost = 9; }, (s) => { s.stats.special.ghost = 10; }],
  ['dragon', (s) => { s.stats.special.dragon = 9; }, (s) => { s.stats.special.dragon = 10; }],
  ['goblin', (s) => { s.staff.goblin = 9; }, (s) => { s.staff.goblin = 10; }],
  ['golem', (s) => { s.staff.golem = 9; }, (s) => { s.staff.golem = 10; }],
  ['circle', (s) => { s.staff.circle = 9; }, (s) => { s.staff.circle = 10; }],
  ['office', (s) => { s.staff.office = 4; }, (s) => { s.staff.office = 5; }],
  ['fief', (s) => { s.phase = 'stageDone'; }, (s) => { s.stage = 1; s.phase = 'stageDone'; }],
  ['allEndings', (s) => { s.endings = ['hero', 'demon', 'void']; }, (s) => { s.endings = ['hero', 'demon', 'void', 'pope']; }],
];

test('도장은 표의 순서대로 16개', () => {
  expect(ACHIEVEMENTS.map((a) => a.id)).toEqual(cases.map((c) => c[0]));
});

test.each(cases)('%s: 조건에 닿아야 찍힌다', (id, below, at) => {
  const s = game();
  below(s);
  expect(awardStamps(s)).not.toContain(id);
  at(s);
  expect(awardStamps(s)).toContain(id);
  expect(s.stamps).toContain(id);
  expect(awardStamps(s)).toEqual([]);
  expect(s.stamps.filter((x) => x === id)).toHaveLength(1);
});

test('플레이 도중 저절로 찍히고, 횟수는 다음 선거에도 이어진다', () => {
  const s = game();
  sortBallot(s, s.ballot.answer, rng);
  expect(s.stamps).toEqual(['first']);
  s.stats.sorted = 60;
  s.phase = 'ended';
  nextElection(s, rng);
  for (let i = 0; i < 39; i++) sortBallot(s, s.ballot.answer, rng);
  expect(s.stamps).not.toContain('hundred');
  sortBallot(s, s.ballot.answer, rng);
  expect(s.stamps).toContain('hundred');
});

test('열기 유지는 끊기면 처음부터 센다', () => {
  const s = game();
  const hold = (seconds: number) => {
    for (let i = 0; i < seconds; i++) { s.heat = 100; s.sinceCorrect = 0; tick(s, 1); }
  };
  hold(58);
  tick(s, 3); // 식기 전 1초까지 59초
  hold(59);
  expect(s.stamps).not.toContain('heatHold');
  hold(1.5);
  expect(s.stamps).toContain('heatHold');
});

test('영지 개표가 끝나는 순간 찍힌다', () => {
  const s = game();
  s.staff.office = 60;
  tick(s, 100);
  expect(s.phase).toBe('stageDone');
  expect(s.stamps).not.toContain('fief');
  advance(s, rng);
  tick(s, 100);
  expect(s.phase).toBe('stageDone');
  expect(s.stamps).toContain('fief');
});
