const UNITS: readonly [number, string][] = [[1e16, '경'], [1e12, '조'], [1e8, '억'], [1e4, '만']];
const grouped = (n: number): string => n.toLocaleString('ko-KR');

/** 1만부터는 단위로 줄인다. 늘 내림해서 가진 것보다 많아 보이지 않게 한다. */
export function formatNumber(n: number): string {
  for (const [size, unit] of UNITS) {
    if (n < size) continue;
    const x = n / size;
    return grouped(x < 100 ? Math.floor(x * 10) / 10 : Math.floor(x)) + unit;
  }
  return grouped(Math.floor(n));
}

export function formatRate(n: number): string {
  return n < 100 ? grouped(Math.floor(n * 10 + 1e-6) / 10) : formatNumber(n);
}

export function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  if (minutes < 1) return '1분 미만';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h}시간`, m && `${m}분`].filter(Boolean).join(' ');
}
