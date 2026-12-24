import * as ko from '../text/ko.ts';
import { el } from './dom.ts';

export interface Layout {
  main: HTMLElement;
  hallCanvas: HTMLCanvasElement;
  boothCanvas: HTMLCanvasElement;
  stageName: HTMLElement;
  rate: HTMLElement;
  today: HTMLElement;
  say: HTMLElement;
  stats: HTMLElement;
  letter: HTMLElement;
  spot: HTMLElement;
  trays: HTMLElement;
  shop: HTMLElement;
  footer: HTMLElement;
  toasts: HTMLElement;
}

/** 전경은 위, 창구는 왼쪽, 책상은 오른쪽 */
export function createLayout(root: HTMLElement): Layout {
  const canvas = () => {
    const c = el('canvas');
    c.setAttribute('aria-hidden', 'true');
    return c;
  };
  const hallCanvas = canvas();
  const boothCanvas = canvas();
  const stageName = el('h1');
  const rate = el('p', { class: 'rate' });
  const today = el('p', { class: 'today' });
  const say = el('p', { class: 'say' });
  const stats = el('div', { class: 'stats' });
  const letter = el('div', { class: 'letter-spot' });
  const spot = el('div', { class: 'spot' });
  const trays = el('div', { class: 'trays' });
  const shop = el('div', { class: 'shop' });
  const footer = el('footer');
  const toasts = el('div', { class: 'toasts' });
  toasts.setAttribute('role', 'status');

  const main = el('main', { class: 'game' }, [
    el('header', { class: 'hall' }, [hallCanvas, stageName, today, rate]),
    el('section', { class: 'booth' }, [el('div', { class: 'view' }, [boothCanvas, say]), stats]),
    el('section', { class: 'desk' }, [spot, trays, letter, shop]),
    footer,
  ]);
  document.title = ko.title;
  root.replaceChildren(main, toasts);
  return { main, hallCanvas, boothCanvas, stageName, rate, today, say, stats, letter, spot, trays, shop, footer, toasts };
}
