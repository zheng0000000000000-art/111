import { ACHIEVEMENTS } from '../core/achievements.ts';
import { BALANCE } from '../core/balance.ts';
import { markRead } from '../core/days.ts';
import { endingOf, winnerOf } from '../core/election.ts';
import { shownTotals, shownVotes } from '../core/engine.ts';
import { bribeAmount, choicesFor, isDemon, type ChoiceId } from '../core/events.ts';
import type { EndingId, EventId, Four, GameState } from '../core/types.ts';
import { formatNumber, formatTime } from '../text/format.ts';
import type { OfflineReport } from '../core/offline.ts';
import * as ko from '../text/ko.ts';
import { button, el, setText } from './dom.ts';
import { paperNodes } from './news.ts';

const ENDINGS: readonly EndingId[] = ['hero', 'demon', 'pope', 'void'];

/** 창 하나. closable이 아니면 Esc나 뒤로 가기로 닫히지 않는다. */
export function createDialog(cls: string, closable: boolean) {
  const title = el('h2', { id: `${cls}-title` });
  title.tabIndex = -1;
  const body = el('div', { class: 'body' });
  const node = el('dialog', { class: cls }, [title, body]);
  node.setAttribute('aria-labelledby', title.id);
  if (closable) node.append(button(ko.close, () => node.close(), 'close'));
  else {
    node.addEventListener('cancel', (e) => e.preventDefault());
    // 일부 브라우저는 Esc를 두 번 누르면 cancel 없이 닫는다
    node.addEventListener('keydown', (e) => { if (e.key === 'Escape') e.preventDefault(); });
  }
  document.body.append(node);
  let wanted = false;
  function open(): void {
    wanted = true;
    if (node.open) return;
    node.showModal();
    // 긴 창이 아래쪽 버튼으로 밀려 내려가지 않게 제목부터 읽는다
    title.focus();
    node.scrollTop = 0;
  }
  // 안드로이드의 뒤로 가기는 두 번째부터 막을 수 없다. 우리가 닫은 게 아니면 다시 연다
  if (!closable) node.addEventListener('close', () => { if (wanted) open(); });
  return {
    node, title, body, open,
    close: () => {
      wanted = false;
      if (node.open) node.close();
    },
  };
}

/** 후보별 득표 막대 */
function voteBars(votes: Four): HTMLElement {
  const most = Math.max(1, ...votes);
  return el('ul', { class: 'votes' }, votes.map((v, i) => {
    const fill = el('i');
    fill.style.width = `${(v / most) * 100}%`;
    return el('li', { class: `c${i}` }, [
      el('span', { text: ko.slots[i]! }), el('div', { class: 'track' }, [fill]), el('span', { text: `${v.toLocaleString('ko-KR')}표` }),
    ]);
  }));
}

function effectOf(s: GameState, id: EventId, choice: ChoiceId): string {
  switch (choice) {
    case 'accept': return isDemon(id) ? ko.effects.bribe(formatNumber(bribeAmount(s))) : ko.effects.faith;
    case 'burn': return ko.effects.bribe(formatNumber(bribeAmount(s)));
    default: return ko.effects[choice];
  }
}

export interface DialogActions {
  advance(): void;
  nextElection(): void;
  answer(id: EventId, choice: ChoiceId): void;
}

export function createDialogs(actions: DialogActions) {
  const result = createDialog('result', false);
  const ending = createDialog('ending', false);
  const board = createDialog('board', true);
  const letter = createDialog('event', true);
  const away = createDialog('away', true);

  const endingCanvas = el('canvas', { class: 'ending-art' });
  endingCanvas.setAttribute('aria-hidden', 'true');

  let resultKey = '';
  let endingShown = false;
  let current: { id: EventId; effects: { choice: ChoiceId; node: HTMLElement }[] } | null = null;
  letter.node.addEventListener('close', () => { current = null; });

  function openLetter(s: GameState): void {
    const id = s.letters[0];
    if (!id) return;
    const text = ko.events[id];
    letter.title.textContent = text.title;
    const effects: { choice: ChoiceId; node: HTMLElement }[] = [];
    const choices = choicesFor(s, id).map((choice) => {
      const effect = el('small', { text: effectOf(s, id, choice) });
      effects.push({ choice, node: effect });
      const b = button('', () => { letter.close(); actions.answer(id, choice); }, 'choice');
      b.dataset.choice = choice;
      b.append(el('span', { text: text.choices[choice] ?? '' }), effect);
      return b;
    });
    letter.body.replaceChildren(
      el('p', { text: text.body }), el('div', { class: 'choices' }, choices), el('p', { class: 'hint', text: ko.eventNote }),
    );
    letter.open();
    current = { id, effects };
  }

  function showResult(s: GameState): void {
    const key = `${s.stage}:${s.letters.join()}:${s.fraud}`;
    if (result.node.open && key === resultKey) return;
    // 편지나 설정을 보는 중이면 닫을 때까지 기다린다. 덮으면 편지에 답할 수 없다.
    if (!result.node.open && document.querySelector('dialog[open]')) return;
    resultKey = key;
    const votes = shownVotes(s);
    result.title.textContent = ko.result.title(ko.stages[s.stage].short);
    const parts: Node[] = [voteBars(votes), el('p', { text: ko.result.first(ko.slots[winnerOf(votes)]) })];
    if (s.letters.length) {
      parts.push(el('p', { class: 'warn', text: ko.result.letters(s.letters.length) }),
        button(ko.result.openLetter, () => openLetter(s), 'secondary'));
    }
    const paper = s.days.papers.at(-1);
    if (paper?.day === s.days.today.day) {
      markRead(s, paper.day);
      parts.push(el('section', { class: 'paper' }, [el('p', { class: 'date', text: `${ko.news.name} · ${ko.news.date(paper.day)}` }), ...paperNodes(paper)]));
    }
    const next = s.stage === 2 ? ko.result.announce : ko.result.next(ko.stages[(s.stage + 1) as 1 | 2].to);
    parts.push(button(next, actions.advance, 'primary'));
    result.body.replaceChildren(...parts);
    result.open();
  }

  function showEnding(s: GameState): void {
    if (endingShown) return;
    endingShown = true;
    const id = endingOf(s.rawTotals, s.faith, s.fraud);
    ending.title.textContent = ko.endings[id].title;
    ending.node.dataset.ending = id;
    ending.body.replaceChildren(
      endingCanvas, el('p', { text: ko.endings[id].body }), voteBars(shownTotals(s)),
      el('p', { class: 'hint', text: ko.endingUi.bonus }), button(ko.endingUi.next, actions.nextElection, 'primary'),
    );
    ending.open();
  }

  function openBoard(s: GameState): void {
    const has = s.stamps.length;
    board.title.textContent = ko.stampBoard.title;
    const cells = ACHIEVEMENTS.map((a) => {
      const got = s.stamps.includes(a.id);
      const hidden = !got && s.stage < a.hiddenUntilStage && s.endings.length === 0;
      const { name, goal } = ko.stamps[a.id]!;
      const now = Math.min(a.goal, Math.floor(a.progress(s)));
      const cell = el('li', { class: got ? 'got' : '' }, [
        el('strong', { text: hidden ? ko.stampBoard.hidden : name }),
        el('span', { text: hidden ? ko.stampBoard.hiddenGoal : goal }),
      ]);
      if (!got && !hidden && a.goal > 1) cell.append(el('span', { class: 'count', text: `${now}/${a.goal}` }));
      return cell;
    });
    const seen = ENDINGS.map((id) => el('li', { class: s.endings.includes(id) ? 'got' : '' }, [
      el('strong', { text: s.endings.includes(id) ? ko.endings[id].title : ko.stampBoard.hidden }),
      el('span', { text: s.endings.includes(id) ? '' : ko.stampBoard.endingHints[id] }),
    ]));
    board.body.replaceChildren(
      el('p', { text: ko.stampBoard.summary(has, Math.round(has * BALANCE.stampBonus * 100)) }),
      el('ul', { class: 'stamps' }, cells),
      el('h3', { text: ko.stampBoard.endings }), el('ul', { class: 'stamps' }, seen),
    );
    board.open();
  }

  return {
    endingCanvas,
    openLetter,
    openBoard,
    showAway(r: OfflineReport): void {
      away.title.textContent = ko.offline.title;
      away.body.replaceChildren(
        el('p', { text: ko.offline.body(formatTime(r.seconds), formatNumber(r.votes), formatNumber(r.gold)) }),
        ...(r.papers ? [el('p', { text: ko.news.away(r.papers) })] : []),
      );
      away.open();
    },
    render(s: GameState): void {
      if (s.phase === 'stageDone') showResult(s);
      else result.close();
      if (s.phase === 'ended') showEnding(s);
      else { ending.close(); endingShown = false; }
      if (current) {
        if (!s.letters.includes(current.id)) letter.close();
        else current.effects.forEach((e) => setText(e.node, effectOf(s, current!.id, e.choice)));
      }
    },
  };
}
