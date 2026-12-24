import { BALANCE } from './balance.ts';
import { skipTime } from './engine.ts';
import type { GameState } from './types.ts';

export interface OfflineReport { seconds: number; votes: number; gold: number; papers: number; report: boolean }

export function applyOffline(s: GameState, seconds: number): OfflineReport {
  const { rate, maxSeconds, reportSeconds } = BALANCE.offline;
  if (!(seconds > 0)) return { seconds: 0, votes: 0, gold: 0, papers: 0, report: false };
  const span = Math.min(seconds, maxSeconds);
  const { gold } = s;
  const papers = s.days.papers.length;
  const votes = skipTime(s, span, rate);
  return { seconds: span, votes, gold: s.gold - gold, papers: s.days.papers.length - papers, report: span >= reportSeconds && votes >= 1 };
}
