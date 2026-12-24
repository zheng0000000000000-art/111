import { shownVotes, stageVotes, type SortResult } from '../core/engine.ts';
import type { Ballot, GameState, Slot } from '../core/types.ts';
import { formatNumber } from '../text/format.ts';
import * as ko from '../text/ko.ts';
import { el, setText } from './dom.ts';
import type { Layout } from './layout.ts';

const SVG = 'http://www.w3.org/2000/svg';
/** 상자에서 쏟은 용지의 자리와 기울기. 앞에 있을수록 맨 위 용지에 가깝다. */
const SHEETS = [
  [-3, 4, -2], [5, 8, 3], [-9, 11, -5], [12, 10, 6], [-16, 18, -9], [17, 21, 8],
  [-6, 30, 4], [25, 14, 12], [-27, 25, -13], [9, 38, -6], [-20, 40, 8],
] as const;
const SLOTS: readonly Slot[] = [0, 1, 2, 3];

function stampMark(): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', 'M12 3a9 9 0 1 0 .01 0zM11 7v10M11 11l5 3');
  svg.append(path);
  return svg;
}

function ballotNode(b: Ballot): HTMLElement {
  const rows = ([0, 1, 2] as const).map((c) => {
    const box = el('span', { class: 'box' });
    const marked = b.marks.includes(c);
    if (marked) box.append(stampMark());
    const row = el('div', { class: 'row' }, [el('span', { text: ko.slots[c] }), box]);
    if (marked) row.dataset.marked = '';
    return row;
  });
  const node = el('div', { class: `ballot ${b.special ?? ''}` }, [el('p', { text: ko.desk.ballotTitle }), ...rows]);
  const marks = b.marks.map((c) => ko.slots[c]).join(', ') || '없음';
  node.setAttribute('role', 'img');
  node.setAttribute('aria-label', `${ko.desk.ballotTitle}. 도장: ${marks}`);
  return node;
}

export interface Desk {
  render(s: GameState): void;
  onSort(r: SortResult, slot: Slot): void;
}

export function createDesk(ui: Layout, sort: (slot: Slot) => void, still: () => boolean): Desk {
  const stack = el('div', { class: 'stack' });
  const note = el('p', { class: 'note' });
  note.setAttribute('role', 'status');
  const sheets = SHEETS.map(([x, y, r], i) => {
    const sheet = el('i', { class: 'sheet' });
    sheet.style.setProperty('--x', String(x));
    sheet.style.setProperty('--y', String(y));
    sheet.style.setProperty('--r', String(r));
    sheet.style.setProperty('--i', String(i));
    return sheet;
  });
  const heap = el('div', { class: 'heap' }, [...sheets].reverse());
  heap.setAttribute('aria-hidden', 'true');
  stack.append(heap);
  ui.spot.append(stack, note);

  const trays = SLOTS.map((slot) => {
    const pile = el('span', { class: 'pile' });
    const count = el('strong');
    const node = el('button', { class: 'tray' }, [
      pile, el('span', { class: 'name', text: ko.slots[slot] }), el('kbd', { text: String(slot + 1) }), count,
    ]);
    node.type = 'button';
    node.dataset.slot = String(slot);
    node.addEventListener('click', () => sort(slot));
    return { node, pile, count };
  });
  ui.trays.append(...trays.map((t) => t.node));

  let shown: Ballot | null = null;
  let node: HTMLElement | null = null;
  let drag: { id: number; x: number; y: number } | null = null;
  let message: { text: string; until: number } | null = null;
  let fraud = 0;

  const highlight = (target?: Element | null) =>
    trays.forEach((t) => t.node.classList.toggle('over', t.node === target));

  /** 끌기를 멈추고 용지를 제자리로 돌린다 */
  function release(): void {
    if (!drag) return;
    drag = null;
    highlight();
    node?.classList.remove('dragging');
    if (node) node.style.transform = '';
  }
  const trayAt = (x: number, y: number) =>
    document.elementsFromPoint(x, y).map((e) => e.closest<HTMLElement>('.tray')).find(Boolean);

  stack.addEventListener('pointerdown', (e) => {
    if (drag || !node || !node.contains(e.target as Node) || e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    stack.setPointerCapture(e.pointerId);
    node.classList.add('dragging');
    e.preventDefault();
  });
  stack.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || !node) return;
    node.style.transform = `translate(${e.clientX - drag.x}px, ${e.clientY - drag.y}px) rotate(-2deg)`;
    highlight(trayAt(e.clientX, e.clientY));
  });
  stack.addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const target = trayAt(e.clientX, e.clientY);
    // 용지가 놓인 자리에서 날아가도록 분류를 먼저 하고 끌기를 끝낸다
    if (target) sort(Number(target.dataset.slot) as Slot);
    release();
  });
  for (const type of ['pointercancel', 'lostpointercapture'] as const) {
    stack.addEventListener(type, (e) => { if (e.pointerId === drag?.id) release(); });
  }
  addEventListener('blur', release);
  addEventListener('resize', release);

  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const typing = e.target instanceof HTMLElement && e.target.closest('input, textarea, select');
    if (typing || document.querySelector('dialog[open]')) return;
    const slot = '1234'.indexOf(e.key);
    if (e.key.length === 1 && slot >= 0) sort(slot as Slot);
  });

  function fly(from: HTMLElement, to: HTMLElement): void {
    if (still()) return;
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    const ghost = from.cloneNode(true) as HTMLElement;
    ghost.className += ' flying';
    ghost.removeAttribute('role');
    ghost.setAttribute('aria-hidden', 'true');
    Object.assign(ghost.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, transform: '' });
    document.body.append(ghost);
    const dx = b.left + b.width / 2 - a.left - a.width / 2;
    const dy = b.top + b.height / 2 - a.top - a.height / 2;
    ghost.animate(
      [{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(.3)`, opacity: 0.6 }],
      { duration: 170, easing: 'ease-in' },
    ).finished.finally(() => ghost.remove());
  }

  function pop(at: HTMLElement, text: string): void {
    const r = at.getBoundingClientRect();
    const p = el('span', { class: 'pop', text });
    p.setAttribute('aria-hidden', 'true');
    Object.assign(p.style, { left: `${r.left + r.width / 2}px`, top: `${r.top + r.height * 0.4}px` });
    document.body.append(p);
    setTimeout(() => p.remove(), 700);
  }

  const shake = (target: HTMLElement, cls: string) => {
    target.classList.remove(cls);
    void target.offsetWidth;
    target.classList.add(cls);
  };

  return {
    onSort(r, slot) {
      const tray = trays[slot]!.node;
      if (r.kind === 'wrong') {
        shake(tray, 'wrong');
        if (r.heatLost) pop(tray, ko.desk.heatLost);
        message = { text: shown?.answer === 3 ? ko.desk.wrongInvalid : ko.desk.wrong, until: performance.now() + 2500 };
      } else if (r.kind === 'correct') {
        message = null;
        if (node) fly(node, tray);
        pop(tray, `+${formatNumber(r.gold)}`);
      }
    },
    render(s) {
      if (shown !== s.ballot) {
        release();
        shown = s.ballot;
        node?.remove();
        node = ballotNode(s.ballot);
        stack.append(node);
      }
      sheets.forEach((sheet, i) => { sheet.hidden = i >= s.boxLeft - 1; });
      const { special } = s.ballot;
      const text = message && performance.now() < message.until ? message.text
        : special ? ko.desk.special(ko.specials[special]) : ko.desk.left(s.boxLeft);
      setText(note, text);

      const votes = shownVotes(s);
      const full = stageVotes(s);
      trays.forEach((t, i) => {
        setText(t.count, formatNumber(votes[i]!));
        t.pile.style.height = `${Math.min(72, Math.ceil(Math.sqrt(votes[i]! / full) * 100))}%`;
      });
      if (s.fraud !== fraud) {
        if (s.phase !== 'ended' && counting(votes)) trays.slice(0, 3).forEach((t) => shake(t.node, 'swapped'));
        fraud = s.fraud;
      }
    },
  };
}

const counting = (votes: readonly number[]): boolean => votes.some((v) => v > 0);
