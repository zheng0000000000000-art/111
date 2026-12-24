import { markRead } from '../core/days.ts';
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
  dialog.title.textContent = ko.news.name;
  const opener = button(ko.news.open, () => { show(state().days.papers.length - 1); dialog.open(); }, 'open-news');
  const status = el('span', { class: 'news-status' });
  status.setAttribute('role', 'status');
  ui.letter.append(opener, status);

  let index = 0;
  const date = el('p', { class: 'date' });
  date.setAttribute('role', 'status');
  const page = el('div', { class: 'page' });
  const prev = button(ko.news.prev, () => turn(-1), 'prev');
  const next = button(ko.news.next, () => turn(1), 'next');
  dialog.body.append(date, page, el('div', { class: 'turn' }, [prev, next]));

  function refresh(): void {
    const { papers } = state().days;
    prev.disabled = !papers[index - 1];
    next.disabled = !papers[index + 1];
  }
  function show(to: number): void {
    const paper = state().days.papers[to];
    if (!paper) return;
    index = to;
    markRead(state(), paper.day);
    setText(date, ko.news.date(paper.day));
    page.replaceChildren(...paperNodes(paper));
    refresh();
  }
  function turn(step: 1 | -1): void {
    show(index + step);
    dialog.node.scrollTop = 0;
    // 끝까지 넘겨 단추가 꺼지면 초점을 잃지 않게 옮긴다
    if ((step > 0 ? next : prev).disabled) (step > 0 ? prev : next).focus();
  }

  return {
    render(s) {
      const last = s.days.papers.at(-1)?.day ?? 0;
      const fresh = last > s.days.read;
      opener.hidden = !last || s.phase === 'ended';
      opener.classList.toggle('fresh', fresh);
      setText(opener, fresh ? ko.news.fresh : ko.news.open);
      setText(status, fresh ? ko.news.arrived(last) : '');
      if (!dialog.node.open) return;
      // 신문을 편 채로 다른 저장을 불러오거나 새 선거가 되면 없는 신문일 수 있다
      if (s.days.papers[index]) refresh();
      else dialog.close();
    },
  };
}
