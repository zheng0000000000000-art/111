import type { SortResult, UpgradeId } from '../core/engine.ts';
import type { ChoiceId } from '../core/events.ts';
import type { EventId, GameState, Slot } from '../core/types.ts';
import * as ko from '../text/ko.ts';
import { createDesk } from './desk.ts';
import { createDialogs } from './dialogs.ts';
import { button, el } from './dom.ts';
import { createInfo } from './info.ts';
import { createNews } from './news.ts';
import { createLayout } from './layout.ts';
import { createSettings, type SettingsActions } from './settings.ts';
import { createShop } from './shop.ts';

export interface Actions {
  sort(slot: Slot): void;
  buy(id: UpgradeId): void;
  advance(): void;
  nextElection(): void;
  answer(id: EventId, choice: ChoiceId): void;
}

/** 첫 고용 뒤 열기 안내를 보여주는 시간 */
const CHEER_MS = 12_000;

export function mountUi(root: HTMLElement, actions: Actions, options: { state(): GameState; still(): boolean; settings: SettingsActions }) {
  const layout = createLayout(root);
  const dialogs = createDialogs(actions);
  const desk = createDesk(layout, actions.sort, options.still);
  const shop = createShop(layout, actions.buy);
  const info = createInfo(layout, () => dialogs.openLetter(options.state()));
  const news = createNews(layout, options.state);
  const settings = createSettings(options.settings);
  layout.footer.append(
    button(ko.stampBoard.title, () => dialogs.openBoard(options.state()), 'open-board'),
    button(ko.settings.title, settings.open, 'open-settings'),
  );

  let tutorial: GameState['tutorial'] | null = null;
  function toast(text: string): void {
    const node = el('p', { text });
    layout.toasts.append(node);
    setTimeout(() => node.remove(), 4500);
  }

  return {
    layout,
    dialogs,
    toast,
    hallCanvas: layout.hallCanvas,
    boothCanvas: layout.boothCanvas,
    render(s: GameState): void {
      layout.main.dataset.tutorial = String(s.tutorial);
      if (tutorial === 2 && s.tutorial === 3) {
        layout.main.dataset.cheer = 'on';
        setTimeout(() => { delete layout.main.dataset.cheer; }, CHEER_MS);
      }
      tutorial = s.tutorial;
      desk.render(s);
      shop.render(s);
      info.render(s);
      news.render(s);
      dialogs.render(s);
    },
    onSort(r: SortResult, slot: Slot): void { desk.onSort(r, slot); },
    stamped(ids: string[]): void {
      ids.forEach((id) => toast(ko.stampBoard.toast(ko.stamps[id]!.name)));
    },
  };
}
