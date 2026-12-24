import { drawBooth } from './art/booth.ts';
import { drawEnding, ENDING_SIZE } from './art/endings.ts';
import { drawHall } from './art/hall.ts';
import { fit } from './art/pixel.ts';
import { advanceSky, skyAt } from './art/sky.ts';
import { createSfx } from './audio/sfx.ts';
import { advance, buy, newGame, nextElection, sortBallot, tick } from './core/engine.ts';
import { todayShare } from './core/days.ts';
import { endingOf } from './core/election.ts';
import { answer, waitForAnswer } from './core/events.ts';
import { applyOffline } from './core/offline.ts';
import { decodeSave, encodeSave, type SaveFile, type Settings } from './core/save.ts';
import { browserStore, loadGame, OWNER_KEY, saveGame, write } from './storage.ts';
import * as ko from './text/ko.ts';
import { createDialog } from './ui/dialogs.ts';
import { button, el } from './ui/dom.ts';
import { guestOf, visitorOf } from './ui/info.ts';
import { mountUi } from './ui/index.ts';
import './ui/style.css';

const RENDER_EVERY = 1 / 15;
const SAVE_EVERY_MS = 10_000;
/** 이보다 오래 멈췄으면 자리를 비운 것으로 본다 */
const AWAY_SECONDS = 1;

const rng = Math.random;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const sfx = createSfx();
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
  sfx.setEnabled(settings.sound);
}
reduced.addEventListener('change', applySettings);

const ui = mountUi(document.querySelector<HTMLElement>('#app')!, {
  sort(slot) {
    if (paused) return;
    act(() => {
      const result = sortBallot(state, slot, rng);
      ui.onSort(result, slot);
      if (result.kind === 'correct') sfx.play('paper');
    });
  },
  buy(id) { if (act(() => buy(state, id))) sfx.play('hire'); },
  advance: () => { act(() => advance(state, rng)); save(); },
  nextElection: () => { act(() => nextElection(state, rng)); save(); },
  answer(id, choice) { if (act(() => answer(state, id, choice))) sfx.play('stamp'); },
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
function owner(): string | null {
  try {
    return store?.getItem(OWNER_KEY) ?? null;
  } catch {
    return null;
  }
}
function save(): void {
  if (paused || !canSave) return;
  const now = owner();
  // storage 이벤트를 놓친 탭도 여기서 멈춘다
  if (now && now !== tabId) return pause();
  // 저장소가 비워졌으면 다시 맡는다
  if (!now) write(store, OWNER_KEY, tabId);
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
addEventListener('pageshow', (e) => { if (e.persisted) save(); });
document.addEventListener('visibilitychange', save);

function away(seconds: number): void {
  const report = act(() => applyOffline(state, seconds));
  if (report.report) ui.dialogs.showAway(report);
}

/** 그림의 시간. 열기가 오르면 전경이 빨라진다. */
let boothTime = 0;
/** 보이는 상자의 비율. 새 날의 상자는 조금씩 쌓아 올린다. */
let boxes = 1 - todayShare(state);
let boxesAt = 0;
/** 보이는 하늘의 시각. 새 날에는 해가 다시 떠오른다. */
let clock = todayShare(state);
const STACK_SECONDS = 0.7;
let hallTime = 0;
let visitor = '';
let arrivedAt = 0;
let phase = state.phase;
let drawnEnding = '';
function paint(): void {
  if (phase !== state.phase) {
    phase = state.phase;
    if (phase !== 'counting') sfx.play('stage');
  }
  const who = visitorOf(state);
  if (who !== visitor) {
    visitor = who;
    arrivedAt = boothTime;
  }
  const share = todayShare(state);
  const left = 1 - share;
  if (left > boxes && boxes < 0.02) sfx.play('boxes');
  boxes = still() ? left : Math.min(left, boxes + (boothTime - boxesAt) / STACK_SECONDS);
  clock = still() ? share : advanceSky(clock, share, boothTime - boxesAt);
  boxesAt = boothTime;
  const shared = { stage: state.stage, sky: skyAt(clock), still: still() };
  const { hallCanvas, boothCanvas } = ui;
  const hall = fit(hallCanvas, hallCanvas.clientHeight < 170 ? 2 : 3);
  drawHall(hall, {
    ...shared, w: hallCanvas.width, h: hallCanvas.height, time: hallTime,
    staff: state.staff, faith: state.faith, fraud: state.fraud,
    heat: state.heat, boxes,
  });
  const scale = Math.max(2, Math.floor(Math.min(boothCanvas.clientWidth / 62, boothCanvas.clientHeight / 72)));
  const booth = fit(boothCanvas, scale);
  drawBooth(booth, { ...shared, w: boothCanvas.width, h: boothCanvas.height, time: boothTime, clock, arrivedAt, visitor: who });

  const ending = state.phase === 'ended' ? endingOf(state.rawTotals, state.faith, state.fraud) : '';
  if (ending && ending !== drawnEnding) {
    const canvas = ui.dialogs.endingCanvas;
    Object.assign(canvas, { width: ENDING_SIZE.w, height: ENDING_SIZE.h });
    drawEnding(canvas.getContext('2d')!, ending);
  }
  drawnEnding = ending;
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
    // 창이 떠 있으면 편지를 열 수 없으므로 기다려 준다
    const gone = document.querySelector('dialog[open]') ? null : waitForAnswer(state, dt);
    if (gone) ui.toast(ko.departures[gone === 'conscience' ? gone : guestOf(gone)]);
  }
  sinceRender += dt;
  boothTime += Math.min(dt, 0.1);
  hallTime += Math.min(dt, 0.1) * (1 + (2 * state.heat) / 100);
  if (sinceRender >= RENDER_EVERY) {
    sinceRender = 0;
    ui.render(state);
    paint();
  }
  requestAnimationFrame(frame);
}

applySettings();
ui.render(state);
paint();
if (loaded.notice !== 'none') ui.toast(ko.notices[loaded.notice]);
requestAnimationFrame((now) => { last = now; frame(now); });
