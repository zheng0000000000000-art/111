import { advance, buy, newGame, nextElection, sortBallot, tick } from './core/engine.ts';
import { answer } from './core/events.ts';
import { applyOffline } from './core/offline.ts';
import { decodeSave, encodeSave, type SaveFile, type Settings } from './core/save.ts';
import { browserStore, loadGame, OWNER_KEY, saveGame, write } from './storage.ts';
import * as ko from './text/ko.ts';
import { createDialog } from './ui/dialogs.ts';
import { button, el } from './ui/dom.ts';
import { mountUi } from './ui/index.ts';
import './ui/style.css';

const RENDER_EVERY = 1 / 15;
const SAVE_EVERY_MS = 10_000;
/** 이보다 오래 멈췄으면 자리를 비운 것으로 본다 */
const AWAY_SECONDS = 1;

const rng = Math.random;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const store = browserStore();
const loaded = loadGame(store);
let state = loaded.file?.state ?? newGame(rng);
let settings: Settings = loaded.file?.settings ?? { sound: true, reduceMotion: null };
/** 여기까지의 시간은 이미 계산했다 */
let doneUntil = loaded.file?.savedAt ?? Date.now();
let canSave = loaded.notice !== 'unavailable';
let paused = false;

const still = () => settings.reduceMotion ?? reduced.matches;

/** 상태를 바꾸는 일은 모두 여기를 지난다. 새 도장을 알리고 화면을 고친다. */
function act<T>(change: () => T): T {
  const target = state;
  const before = target.stamps.length;
  const result = change();
  if (target === state) ui.stamped(state.stamps.slice(before));
  ui.render(state);
  return result;
}

const file = (): SaveFile => ({ state, savedAt: doneUntil, settings });

function applySettings(): void {
  document.documentElement.classList.toggle('still', still());
}
reduced.addEventListener('change', applySettings);

const ui = mountUi(document.querySelector<HTMLElement>('#app')!, {
  sort: (slot) => { if (!paused) act(() => ui.onSort(sortBallot(state, slot, rng), slot)); },
  buy: (id) => act(() => buy(state, id)),
  advance: () => { act(() => advance(state, rng)); save(); },
  nextElection: () => { act(() => nextElection(state, rng)); save(); },
  answer: (id, choice) => act(() => answer(state, id, choice)),
}, {
  state: () => state,
  still,
  settings: {
    settings: () => settings,
    still,
    change(patch) {
      settings = { ...settings, ...patch };
      applySettings();
      save();
    },
    exportText: () => encodeSave(file()),
    importText(text) {
      const next = decodeSave(text);
      if (!next) return false;
      ({ state, settings } = next);
      doneUntil = Date.now();
      applySettings();
      ui.render(state);
      save();
      return true;
    },
    reset() {
      state = newGame(rng);
      ui.render(state);
      save();
    },
  },
});

// 탭을 두 개 열면 나중에 연 탭만 진행한다
const tabId = `${Date.now()}-${Math.random()}`;
const ownsSave = (): boolean => {
  try {
    return !store || store.getItem(OWNER_KEY) === tabId;
  } catch {
    return false;
  }
};
function save(): void {
  if (paused || !canSave || !ownsSave()) return;
  if (!saveGame(store, file())) {
    canSave = false;
    ui.toast(ko.notices.unavailable);
  }
}
function pause(): void {
  if (paused) return;
  paused = true;
  const dialog = createDialog('other-tab', false);
  dialog.title.textContent = ko.notices.otherTab;
  dialog.body.append(
    el('p', { text: ko.notices.otherTabBody }),
    button(ko.notices.continueHere, () => location.reload(), 'primary'),
  );
  dialog.open();
}
if (canSave && !write(store, OWNER_KEY, tabId)) {
  canSave = false;
  ui.toast(ko.notices.unavailable);
}
addEventListener('storage', (e) => {
  if (e.key === OWNER_KEY && e.newValue && e.newValue !== tabId) pause();
});
setInterval(save, SAVE_EVERY_MS);
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

function away(seconds: number): void {
  const report = act(() => applyOffline(state, seconds));
  if (report.report) ui.dialogs.showAway(report);
}

let last = performance.now();
let sinceRender = 0;
function frame(now: number): void {
  if (paused) return;
  const wall = Date.now();
  // 기기가 잠들면 performance.now()가 멈추는 브라우저가 있어 벽시계도 함께 본다
  const dt = Math.max(0, (now - last) / 1000, (wall - doneUntil) / 1000);
  last = now;
  doneUntil = wall;
  if (dt > AWAY_SECONDS) away(dt);
  else {
    const before = state.stamps.length;
    tick(state, dt);
    ui.stamped(state.stamps.slice(before));
  }
  sinceRender += dt;
  if (sinceRender >= RENDER_EVERY) {
    sinceRender = 0;
    ui.render(state);
  }
  requestAnimationFrame(frame);
}

applySettings();
ui.render(state);
if (loaded.notice !== 'none') ui.toast(ko.notices[loaded.notice]);
requestAnimationFrame((now) => { last = now; frame(now); });
