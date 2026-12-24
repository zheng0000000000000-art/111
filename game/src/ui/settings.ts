import type { Settings } from '../core/save.ts';
import * as ko from '../text/ko.ts';
import { createDialog } from './dialogs.ts';
import { button, el } from './dom.ts';

export interface SettingsActions {
  settings(): Settings;
  still(): boolean;
  change(patch: Partial<Settings>): void;
  exportText(): string;
  /** 읽을 수 없는 글이면 false */
  importText(text: string): boolean;
  reset(): void;
}

export function createSettings(actions: SettingsActions): { open(): void } {
  const dialog = createDialog('settings', true);
  dialog.title.textContent = ko.settings.title;

  function toggle(id: string, label: string, on: boolean, change: (on: boolean) => void): HTMLElement {
    const box = el('input', { id });
    box.type = 'checkbox';
    box.checked = on;
    box.addEventListener('change', () => change(box.checked));
    const node = el('label', { class: 'toggle' }, [box, el('span', { text: label })]);
    return node;
  }
  function field(id: string, label: string, value: string, readOnly: boolean) {
    const area = el('textarea', { id });
    area.value = value;
    area.readOnly = readOnly;
    area.rows = 3;
    area.spellcheck = false;
    const caption = el('label', { text: label });
    caption.htmlFor = id;
    return { area, caption };
  }

  function build(): void {
    const out = field('export-text', ko.settings.exportLabel, actions.exportText(), true);
    const into = field('import-text', ko.settings.importLabel, '', false);
    const message = el('p', { class: 'message' });
    message.setAttribute('role', 'status');

    const copy = button(ko.settings.copy, async () => {
      try {
        await navigator.clipboard.writeText(out.area.value);
        message.textContent = ko.settings.copied;
      } catch {
        out.area.select();
        message.textContent = ko.settings.copyFailed;
      }
    }, 'secondary');
    const load = button(ko.settings.importButton, () => {
      const ok = actions.importText(into.area.value.trim());
      if (ok) build();
      dialog.body.querySelector('.message')!.textContent = ok ? ko.settings.importDone : ko.settings.importFailed;
    }, 'secondary import');

    let armed = false;
    const reset = button(ko.settings.reset, () => {
      if (!armed) {
        armed = true;
        reset.textContent = ko.settings.resetConfirm;
        reset.classList.add('armed');
        return;
      }
      actions.reset();
      dialog.close();
    }, 'secondary reset');
    reset.addEventListener('blur', () => {
      armed = false;
      reset.textContent = ko.settings.reset;
      reset.classList.remove('armed');
    });

    dialog.body.replaceChildren(
      toggle('sound', ko.settings.sound, actions.settings().sound, (sound) => actions.change({ sound })),
      toggle('motion', ko.settings.motion, actions.still(), (reduceMotion) => actions.change({ reduceMotion })),
      out.caption, out.area, copy, into.caption, into.area, load, message,
      reset, el('p', { class: 'hint', text: ko.settings.resetNote }),
    );
  }
  return { open() { build(); dialog.open(); } };
}
