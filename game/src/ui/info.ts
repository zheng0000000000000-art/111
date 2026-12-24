import { BALANCE } from '../core/balance.ts';
import { baseRate, heatMultiplier, progress, shownTotals } from '../core/engine.ts';
import { DAYS, todayLeft } from '../core/days.ts';
import { isDemon } from '../core/events.ts';
import type { EventId, GameState, RaceId } from '../core/types.ts';
import { formatNumber, formatRate } from '../text/format.ts';
import * as ko from '../text/ko.ts';
import { button, el, setText } from './dom.ts';
import type { Layout } from './layout.ts';

export type Guest = keyof typeof ko.guests;
export function guestOf(id: EventId): Guest {
  if (id === 'demon4') return 'demonKing';
  if (id === 'church4') return 'pope';
  return isDemon(id) || id === 'conscience' ? 'imp' : 'nun';
}
export const visitorOf = (s: GameState): RaceId | Guest => (s.letters[0] ? guestOf(s.letters[0]) : s.race);

function bar(label: string, cls: string) {
  const value = el('span');
  const fill = el('i');
  const node = el('div', { class: `meter ${cls}` }, [
    el('p', {}, [el('span', { text: label }), value]), el('div', { class: 'track' }, [fill]),
  ]);
  return {
    node,
    set(ratio: number, text: string) {
      setText(value, text);
      fill.style.width = `${Math.max(0, Math.min(1, ratio)) * 100}%`;
    },
  };
}

export function createInfo(ui: Layout, openLetter: () => void): { render(s: GameState): void } {
  const gold = el('strong');
  const day = el('span');
  const done = el('span', { class: 'progress' });
  const left = el('span');
  const heat = bar(ko.info.heat, 'heat');
  const lanes = ([0, 1, 2] as const).map((c) => {
    const fill = el('i');
    const value = el('span');
    return { c, fill, value, node: el('li', { class: `c${c}` }, [el('span', { text: ko.slots[c] }), el('div', { class: 'track' }, [fill]), value]) };
  });
  const standings = el('ul', { class: 'standings' }, lanes.map((l) => l.node));
  standings.setAttribute('aria-label', ko.info.standings);
  ui.stats.append(el('p', { class: 'gold' }, [el('span', { text: ko.info.gold }), gold]), 
    el('p', { class: 'day' }, [day, done]), el('p', { class: 'left' }, [el('span', { text: ko.day.leftLabel }), left]), heat.node, standings);

  const letter = button('', openLetter, 'letter');
  letter.hidden = true;
  ui.letter.append(letter);

  let speech = '';
  let boxes = 0;
  let race = '';
  return {
    render(s) {
      const stage = ko.stages[s.stage];
      setText(ui.stageName, stage.name);
      setText(ui.rate, ko.info.rate(formatRate(baseRate(s) * heatMultiplier(s))));
      setText(gold, formatNumber(s.gold));
      const p = Math.floor(progress(s) * 1000) / 10;
      setText(day, ko.day.count(s.days.today.day, DAYS));
      setText(done, ko.day.stage(stage.short, p.toFixed(1)));
      const leftVotes = todayLeft(s).toLocaleString('ko-KR');
      setText(left, leftVotes);
      setText(ui.today, ko.day.left(leftVotes));
      heat.set(s.heat / 100, ko.info.multiplier(heatMultiplier(s).toFixed(1)));
      heat.node.classList.toggle('full', s.heat >= 100);

      const votes = shownTotals(s);
      const valid = Math.max(1, votes[0] + votes[1] + votes[2]);
      for (const l of lanes) {
        const share = votes[l.c] / valid;
        l.fill.style.width = `${share * 100}%`;
        setText(l.value, `${Math.round(share * 100)}%`);
      }

      letter.hidden = s.letters.length === 0 || s.phase === 'ended';
      setText(letter, ko.desk.letter(s.letters.length));
      letter.style.setProperty('--wait', String(1 - s.letterWait / BALANCE.letterSeconds));

      if (s.race !== race) {
        race = s.race;
        const { name, lines } = ko.races[s.race];
        speech = `${name}: ${lines[boxes++ % lines.length]}`;
      }
      const first = s.letters[0];
      setText(ui.say, first ? `${ko.guests[guestOf(first)]}: ${ko.events[first].guestLine}`
        : s.tutorial <= 1 && s.stats.sorted < 3 ? ko.tutorial.sort
        : s.tutorial === 2 ? ko.tutorial.hire
        : ui.main.dataset.cheer ? ko.tutorial.heat
        : speech);
    },
  };
}
