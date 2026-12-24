import { BALANCE } from './balance.ts';
import { baseRate } from './rates.ts';
import { recordAnswer } from './days.ts';
import type { ChoiceId, EventId, GameState } from './types.ts';

export type { ChoiceId } from './types.ts';

export const isDemon = (id: EventId): boolean => id.startsWith('demon');

/** 지금 개표율까지 온 사건을 편지로 쌓는다 */
export function arriveEvents(s: GameState): EventId[] {
  const { votes } = BALANCE.stages[s.stage];
  const share = (s.raw[0] + s.raw[1] + s.raw[2] + s.raw[3] + 1e-6) / votes;
  const fresh = BALANCE.events
    .filter((e) => e.stage === s.stage && share >= e.at && !s.arrived.includes(e.id))
    .filter((e) => e.id !== 'conscience' || s.fraud > 0)
    .map((e) => e.id);
  s.arrived.push(...fresh);
  s.letters.push(...fresh);
  return fresh;
}

export function choicesFor(_s: GameState, id: EventId): ChoiceId[] {
  return id === 'conscience' ? ['restore', 'ignore', 'burn'] : ['accept', 'refuse'];
}

/** 마왕이 한 번에 주는 금화 */
export function bribeAmount(s: GameState): number {
  return Math.max(BALANCE.bribe.min, baseRate(s) * BALANCE.bribe.seconds);
}

/** 열기가 1초에 식는 양 */
export function coolRate(s: GameState): number {
  return BALANCE.heat.cool * (1 - BALANCE.prayer * s.faith);
}

function takeBribe(s: GameState): void {
  s.gold += bribeAmount(s);
  s.fraud = Math.min(BALANCE.fraudMax, s.fraud + 1);
}

export function answer(s: GameState, id: EventId, choice: ChoiceId): boolean {
  if (s.phase === 'ended' || !s.letters.includes(id) || !choicesFor(s, id).includes(choice)) return false;
  s.letters = s.letters.filter((x) => x !== id);
  recordAnswer(s, { id, choice });
  switch (choice) {
    case 'accept':
      if (isDemon(id)) takeBribe(s);
      else s.faith = Math.min(BALANCE.faithMax, s.faith + 1);
      break;
    case 'refuse':
      s.heat = 100;
      s.sinceCorrect = 0;
      break;
    case 'restore':
      s.fraud = 0;
      break;
    case 'burn':
      takeBribe(s);
      break;
    case 'ignore':
      break;
  }
  return true;
}
