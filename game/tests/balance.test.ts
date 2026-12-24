import { expect, test } from 'vitest';
import { simulate, type Mode, type Route } from '../sim/simulate.ts';

const median = (mode: Mode, route: Route) => {
  const runs = [1, 2, 3, 4, 5].map((seed) => simulate(mode, seed, route));
  const by = (f: (r: (typeof runs)[number]) => number) => runs.map(f).sort((a, b) => a - b)[2]!;
  return { ending: by((r) => r.stageMinutes[2]), firstHire: by((r) => r.firstHireMinutes) };
};

test('엔딩까지 걸리는 시간이 설계 기준 안에 있다', () => {
  const active = median('active', 'hero');
  const normal = median('normal', 'hero');
  const idle = median('idle', 'hero');
  expect(active.ending).toBeGreaterThanOrEqual(45);
  expect(active.ending).toBeLessThanOrEqual(75);
  expect(normal.ending).toBeGreaterThanOrEqual(70);
  expect(normal.ending).toBeLessThanOrEqual(120);
  expect(idle.ending).toBeLessThanOrEqual(normal.ending * 2.2);
  expect(normal.firstHire).toBeLessThanOrEqual(3);

  const demon = median('active', 'demon');
  expect(demon.ending).toBeGreaterThanOrEqual(40);
  expect(demon.ending).toBeLessThan(active.ending);
}, 60_000);
