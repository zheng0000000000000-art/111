import type { Answered, GameState, Paper } from '../core/types.ts';
import { formatNumber } from '../text/format.ts';
import * as ko from '../text/ko.ts';
import { createDialog } from './dialogs.ts';
import { button, el, setText } from './dom.ts';
import type { Layout } from './layout.ts';

const count = (n: number): string => Math.floor(n + 1e-6).toLocaleString('ko-KR');

/** 기사와 정산. 결과 창과 신문 창이 함께 쓴다. */
export function paperNodes(p: Paper): HTMLElement[] {
  const reaction = ({ id, choice }: Answered) => ko.reactions[id][choice];
  const articles = [...p.events.map(reaction), ko.daily[p.day - 1]].filter((a) => a !== undefined);
  const rows: [string, string][] = [
    [ko.news.votes, `${count(p.votes)}표`], [ko.news.gold, formatNumber(p.gold)],
    [ko.news.sorted, ko.news.ballots(count(p.sorted))], [ko.news.wrong, ko.news.times(count(p.wrong))],
  ];
  if (p.bonus > 0) rows.push([ko.news.bonus, `+${formatNumber(p.bonus)}`]);
  return [
    el('div', { class: 'articles' }, articles.map((a, i) => el('article', {}, [
      el(i ? 'h4' : 'h3', { text: a.head }), el('p', { text: a.body }),
    ]))),
    el('h4', { class: 'tally-title', text: ko.news.tally }),
    el('dl', { class: 'tally' }, rows.map(([name, value]) => {
      const row = el('div', {}, [el('dt', { text: name }), el('dd', { text: value })]);
      if (name === ko.news.bonus) row.className = 'bonus';
      return row;
    })),
  ];
}

/** 책상의 신문 단추와 펼친 신문. 게임은 멈추지 않는다. */
export function createNews(ui: Layout, state: () => GameState): { render(s: GameState): void } {
  const dialog = createDialog('news', true);
  const opener = button(ko.news.open, () => show(state().days.papers.length - 1), 'open-news');
  ui.letter.append(opener);
  /** 마지막으로 펼쳐 본 날. 불러온 신문은 읽은 것으로 본다. */
  let read: number | null = null;

  function show(index: number): void {
    const { papers } = state().days;
    const paper = papers[index];
    if (!paper) return;
    read = Math.max(read ?? 0, paper.day);
    dialog.title.textContent = ko.news.name;
    const turn = (text: string, to: number, cls: string) => {
      const b = button(text, () => {
        show(to);
        const next = dialog.body.querySelector<HTMLButtonElement>(`.${cls}`);
        (next?.disabled ? dialog.title : next)?.focus();
      }, cls);
      b.disabled = !papers[to];
      return b;
    };
    dialog.body.replaceChildren(
      el('p', { class: 'date', text: ko.news.date(paper.day) }), ...paperNodes(paper),
      el('div', { class: 'turn' }, [turn(ko.news.prev, index - 1, 'prev'), turn(ko.news.next, index + 1, 'next')]),
    );
    dialog.open();
  }

  return {
    render(s) {
      const last = s.days.papers.at(-1)?.day ?? 0;
      read ??= last;
      // 새 선거나 불러온 저장이면 읽은 날이 앞설 수 있다
      if (read > last) read = last;
      opener.hidden = !last || s.phase === 'ended';
      const fresh = last > read;
      opener.classList.toggle('fresh', fresh);
      setText(opener, fresh ? ko.news.fresh : ko.news.open);
    },
  };
}
