import { mix } from './pixel.ts';

export interface Sky {
  top: string; mid: string; low: string; roof: string; roofShade: string;
  /** 해 */
  orb: string;
  /** 밤의 정도 0~1. 등불과 불 켜진 창에 쓴다. */
  night: number;
}
type Key = [at: number, sky: Sky];

const MORNING: Sky = { top: '#f3c9a0', mid: '#f7dcae', low: '#c99a86', roof: '#a8685f', roofShade: '#8b5152', orb: '#fff3c9', night: 0 };
const NOON: Sky = { top: '#86bfd6', mid: '#b5dbe0', low: '#8fb3a8', roof: '#a35a50', roofShade: '#844447', orb: '#fffbe0', night: 0 };
const SUNSET: Sky = { top: '#e08d6e', mid: '#e9a673', low: '#b1585f', roof: '#87405a', roofShade: '#6e3049', orb: '#ffd89a', night: 0.35 };
const NIGHT: Sky = { top: '#1e1f45', mid: '#30305f', low: '#262447', roof: '#1b1833', roofShade: '#131126', orb: '#eef0dc', night: 1 };
/** 하늘의 시각. 0~1은 오늘 센 비율, 1~DAWN_END는 다음 날로 넘어가는 해돋이다. */
const DAWN_END = 1.2;
const KEYS: readonly Key[] = [[0, MORNING], [0.25, NOON], [0.5, NOON], [0.72, SUNSET], [0.9, NIGHT], [1, NIGHT], [DAWN_END, MORNING]];

export function skyAt(time: number): Sky {
  const i = Math.max(1, KEYS.findIndex(([at]) => at >= time));
  const [from, a] = KEYS[i - 1]!;
  const [to, b] = KEYS[i]!;
  const t = Math.max(0, Math.min(1, (time - from) / (to - from)));
  const color = (k: Exclude<keyof Sky, 'night'>) => mix(a[k], b[k], t);
  return {
    top: color('top'), mid: color('mid'), low: color('low'), roof: color('roof'), roofShade: color('roofShade'), orb: color('orb'),
    night: a.night + (b.night - a.night) * t,
  };
}

/** 보이는 시각을 실제에 맞춰 옮긴다. 새 날이 되면 해돋이를 거쳐 0으로 돌아간다. */
export function advanceSky(shown: number, share: number, seconds: number): number {
  if (share >= shown - 1e-6) return Math.min(share, shown + seconds);
  if (shown < 1) return Math.min(1, shown + seconds * 2);
  const next = shown + seconds * 0.12;
  return next >= DAWN_END ? 0 : next;
}

/** x는 창의 왼쪽 0에서 오른쪽 1까지, height는 지평선 0에서 가장 높은 곳 1까지 */
export interface Orb { x: number; height: number }
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const SUN_SETS = 0.86;
const SUNRISE = 1.08;

export function sunAt(time: number): Orb | null {
  if (time >= SUNRISE) {
    const start = sunAt(0)!;
    return { x: start.x, height: lerp(-0.4, start.height, (time - SUNRISE) / (DAWN_END - SUNRISE)) };
  }
  const t = time / SUN_SETS;
  if (t > 1.06) return null;
  // 가운데는 손님에게 가리므로 양 끝에서 천천히, 가운데에서 빨리 움직인다
  return { x: lerp(0.12, 0.88, t - 0.09 * Math.sin(2 * Math.PI * t)), height: t > 1 ? -8 * (t - 1) : Math.sin(Math.PI * (0.1 + 0.9 * t)) };
}

export function moonAt(time: number): Orb | null {
  if (time < 0.84 || time > 1.12) return null;
  const t = (time - 0.84) / 0.16;
  if (t <= 1) return { x: lerp(0.1, 0.2, t), height: lerp(-0.2, 0.85, Math.sin((t * Math.PI) / 2)) };
  const set = (time - 1) / 0.12;
  return { x: lerp(0.2, 0.9, set), height: lerp(0.85, -0.4, set * set) };
}
