import { mix } from './pixel.ts';

export interface Sky {
  top: string; mid: string; low: string; roof: string; roofShade: string;
  /** 해나 달 */
  orb: string;
  /** 밤의 정도 0~1. 등불과 불 켜진 창에 쓴다. */
  night: number;
}
type Key = [at: number, sky: Sky];

const MORNING: Sky = { top: '#f3c9a0', mid: '#f7dcae', low: '#c99a86', roof: '#a8685f', roofShade: '#8b5152', orb: '#fff3c9', night: 0 };
const NOON: Sky = { top: '#86bfd6', mid: '#b5dbe0', low: '#8fb3a8', roof: '#a35a50', roofShade: '#844447', orb: '#fffbe0', night: 0 };
const SUNSET: Sky = { top: '#e08d6e', mid: '#e9a673', low: '#b1585f', roof: '#87405a', roofShade: '#6e3049', orb: '#ffd89a', night: 0.35 };
const NIGHT: Sky = { top: '#1e1f45', mid: '#30305f', low: '#262447', roof: '#1b1833', roofShade: '#131126', orb: '#eef0dc', night: 1 };
const KEYS: readonly Key[] = [[0, MORNING], [0.25, NOON], [0.5, NOON], [0.72, SUNSET], [0.9, NIGHT], [1, NIGHT]];

/** 오늘 센 비율(0~1)에 맞는 하늘 */
export function skyAt(share: number): Sky {
  const i = Math.max(1, KEYS.findIndex(([at]) => at >= share));
  const [from, a] = KEYS[i - 1]!;
  const [to, b] = KEYS[i]!;
  const t = Math.max(0, Math.min(1, (share - from) / (to - from)));
  const color = (k: Exclude<keyof Sky, 'night'>) => mix(a[k], b[k], t);
  return {
    top: color('top'), mid: color('mid'), low: color('low'), roof: color('roof'), roofShade: color('roofShade'), orb: color('orb'),
    night: a.night + (b.night - a.night) * t,
  };
}
