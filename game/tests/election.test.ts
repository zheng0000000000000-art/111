import { expect, test } from 'vitest';
import { BALANCE } from '../src/core/balance.ts';
import { applyFraud, endingOf, nextRace, rollBallot, supportFor, winnerOf } from '../src/core/election.ts';
import type { Four, RaceId } from '../src/core/types.ts';
import { seeded, sum } from './helpers.ts';

test('신앙이 민심을 바꾼다', () => {
  expect(supportFor(0)).toEqual([0.44, 0.26, 0.22]);
  const s = supportFor(3);
  expect(s[0]).toBeCloseTo(0.29);
  expect(s[1]).toBeCloseTo(0.26);
  expect(s[2]).toBeCloseTo(0.37);
});

test('바꿔치기는 용사와 교황 표를 마왕에게 옮긴다', () => {
  expect(applyFraud([100, 50, 100, 10], 3)).toEqual([79, 92, 79, 10]);
  expect(applyFraud([7, 0, 3, 0], 0)).toEqual([7, 0, 3, 0]);
});

test('바꿔치기는 합계를 지킨다', () => {
  const rng = seeded(1);
  for (let i = 0; i < 500; i++) {
    const raw = [0, 0, 0, 0].map(() => Math.floor(rng() * 1e6)) as Four;
    for (let fraud = 0; fraud <= 5; fraud++) {
      const shown = applyFraud(raw, fraud);
      expect(sum(shown)).toBe(sum(raw));
      expect(shown.every((v) => Number.isInteger(v) && v >= 0)).toBe(true);
    }
  }
});

test('검은손과 신앙이 모두 4 이상이면 선거 무효', () => {
  expect(endingOf([9, 1, 1, 0], 4, 4)).toBe('void');
  expect(endingOf([9, 1, 1, 0], 4, 3)).not.toBe('void');
  expect(endingOf([9, 1, 1, 0], 0, 0)).toBe('hero');
  expect(endingOf([1, 1, 9, 0], 0, 0)).toBe('pope');
  expect(endingOf([100, 90, 0, 0], 0, 1)).toBe('demon');
});

test('용지의 도장과 정답이 맞고, 비율이 지지율을 따른다', () => {
  const rng = seeded(2);
  const n = 20_000;
  const seen = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const b = rollBallot(rng, supportFor(0), 'orc');
    seen[b.answer]!++;
    if (b.marks.length === 1) expect(b.answer).toBe(b.marks[0]);
    else {
      expect(b.answer).toBe(3);
      expect([0, 2]).toContain(b.marks.length);
      expect(new Set(b.marks).size).toBe(b.marks.length);
    }
  }
  [0.44, 0.26, 0.22, 0.08].forEach((p, i) => expect(Math.abs(seen[i]! / n - p)).toBeLessThan(0.015));
});

test('특별한 표는 그 종족에게서만 약 15% 나온다', () => {
  const rng = seeded(3);
  const count = (race: RaceId) => {
    let k = 0;
    for (let i = 0; i < 5000; i++) {
      const { special } = rollBallot(rng, supportFor(0), race);
      if (special) { expect(special).toBe(race); k++; }
    }
    return k / 5000;
  };
  for (const race of ['slime', 'ghost', 'dragon'] as const) {
    const p = count(race);
    expect(p).toBeGreaterThan(0.13);
    expect(p).toBeLessThan(0.17);
  }
  for (const race of ['human', 'orc', 'elf'] as const) expect(count(race)).toBe(0);
});

test('종족은 단계에 맞고 연달아 같지 않다', () => {
  const rng = seeded(4);
  for (const stage of [0, 1, 2] as const) {
    let race: RaceId | null = null;
    const seen = new Set<RaceId>();
    for (let i = 0; i < 200; i++) {
      const next: RaceId = nextRace(rng, stage, race);
      expect(BALANCE.stages[stage].races).toContain(next);
      expect(next).not.toBe(race);
      seen.add(next);
      race = next;
    }
    expect(seen.size).toBe(BALANCE.stages[stage].races.length);
  }
});

test('동점이면 용사, 교황, 마왕 순', () => {
  expect(winnerOf([5, 5, 5, 0])).toBe(0);
  expect(winnerOf([4, 5, 5, 0])).toBe(2);
  expect(winnerOf([4, 5, 4, 99])).toBe(1);
});
