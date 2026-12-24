import { expect, test } from 'vitest';
import { formatNumber, formatRate, formatTime } from '../src/text/format.ts';

test.each([
  [0, '0'], [999, '999'], [9999.9, '9,999'], [10_000, '1만'], [12_345, '1.2만'], [99_999, '9.9만'], [1_000_000, '100만'],
  [12_340_000, '1,234만'], [99_999_999, '9,999만'], [123_456_789, '1.2억'], [1e12, '1조'], [1.5e16, '1.5경'],
])('큰 수 %s → %s', (n, text) => expect(formatNumber(n)).toBe(text));

test.each([[0, '0'], [0.5, '0.5'], [9.64, '9.6'], [123.4, '123'], [25_000, '2.5만']])(
  '초당 수 %s → %s', (n, text) => expect(formatRate(n)).toBe(text));

test.each([[59, '1분 미만'], [60, '1분'], [3660, '1시간 1분'], [28_800, '8시간']])(
  '시간 %s초 → %s', (n, text) => expect(formatTime(n)).toBe(text));
