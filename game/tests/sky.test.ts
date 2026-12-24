import { expect, test } from 'vitest';
import { advanceSky, moonAt, skyAt, sunAt } from '../src/art/sky.ts';

test('해는 왼쪽에서 떠서 오른쪽으로 지고, 밤에는 달이 뜬다', () => {
  const [morning, noon, dusk] = [sunAt(0)!, sunAt(0.43)!, sunAt(0.8)!];
  expect(morning.x).toBeLessThan(0.2);
  expect(dusk.x).toBeGreaterThan(0.8);
  expect(noon.height).toBeGreaterThan(0.9);
  expect(morning.height).toBeGreaterThan(0.2);
  expect(dusk.height).toBeLessThan(0.4);
  expect(sunAt(0.95)).toBeNull();
  expect(moonAt(0.5)).toBeNull();
  expect(moonAt(0.98)!.height).toBeGreaterThan(0.7);
});

test('해는 뒤로 가거나 건너뛰지 않는다', () => {
  for (let p = 0.01; p < 0.88; p += 0.01) {
    const step = sunAt(p)!.x - sunAt(p - 0.01)!.x;
    expect(step).toBeGreaterThan(0);
    expect(step).toBeLessThan(0.03);
  }
});

test('새 날이 되면 밤에서 해돋이를 거쳐 아침이 된다', () => {
  let shown = 0.99;
  const seen: number[] = [];
  let seconds = 0;
  for (; seconds < 10 && (shown > 0.5 || seconds === 0); seconds += 0.05) {
    shown = advanceSky(shown, 0.01, 0.05);
    seen.push(shown);
  }
  expect(seconds).toBeGreaterThan(1.2);
  expect(seconds).toBeLessThan(2.5);
  expect(seen.some((p) => p > 1.1)).toBe(true);
  // 해돋이의 끝과 아침의 시작이 이어진다
  const [end, start] = [sunAt(1.1999)!, sunAt(0)!];
  expect(end.x).toBeCloseTo(start.x, 2);
  expect(end.height).toBeCloseTo(start.height, 2);
  expect(skyAt(1.2)).toEqual(skyAt(0));
  for (let i = 0; i < 20; i++) shown = advanceSky(shown, 0.01, 0.05);
  expect(shown).toBe(0.01);
});
