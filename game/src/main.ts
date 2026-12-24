import { advance, buy, newGame, nextElection, sortBallot, tick } from './core/engine.ts';
import { answer } from './core/events.ts';
import { mountUi } from './ui/index.ts';
import './ui/style.css';

const rng = Math.random;
const state = newGame(rng);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/** 상태를 바꾸는 일은 모두 여기를 지난다. 새 도장을 알리고 화면을 고친다. */
function act<T>(change: () => T): T {
  const before = state.stamps.length;
  const result = change();
  ui.stamped(state.stamps.slice(before));
  ui.render(state);
  return result;
}

const ui = mountUi(document.querySelector<HTMLElement>('#app')!, {
  sort: (slot) => act(() => ui.onSort(sortBallot(state, slot, rng), slot)),
  buy: (id) => act(() => buy(state, id)),
  advance: () => act(() => advance(state, rng)),
  nextElection: () => act(() => nextElection(state, rng)),
  answer: (id, choice) => act(() => answer(state, id, choice)),
}, { state: () => state, still: () => reduced.matches });

const RENDER_EVERY = 1 / 15;
let last = performance.now();
let sinceRender = 0;
function frame(now: number): void {
  const dt = Math.max(0, (now - last) / 1000);
  last = now;
  sinceRender += dt;
  const before = state.stamps.length;
  tick(state, Math.min(dt, 1));
  if (sinceRender >= RENDER_EVERY) {
    sinceRender = 0;
    ui.render(state);
  }
  ui.stamped(state.stamps.slice(before));
  requestAnimationFrame(frame);
}
ui.render(state);
requestAnimationFrame(frame);
