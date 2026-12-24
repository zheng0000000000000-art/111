import { BALANCE, STAFF_IDS } from '../core/balance.ts';
import { bundleSize, costOf, isUnlocked, staffRate, bonusMultiplier, type UpgradeId } from '../core/engine.ts';
import type { GameState } from '../core/types.ts';
import { formatCost, formatNumber, formatRate } from '../text/format.ts';
import * as ko from '../text/ko.ts';
import { el, setText } from './dom.ts';
import type { Layout } from './layout.ts';

export function createShop(ui: Layout, buy: (id: UpgradeId) => void): { render(s: GameState): void } {
  const items = ([...STAFF_IDS, 'bundle'] as UpgradeId[]).map((id) => {
    const name = el('strong');
    const owned = el('span', { class: 'owned' });
    const effect = el('span', { class: 'effect' });
    const cost = el('span', { class: 'cost' });
    const node = el('button', {}, [el('span', { class: 'head' }, [name, owned]), effect, cost]);
    node.type = 'button';
    node.dataset.upgrade = id;
    node.addEventListener('click', () => buy(id));
    return { id, node, name, owned, effect, cost };
  });
  ui.shop.append(...items.map((i) => i.node));

  return {
    render(s) {
      for (const { id, node, name, owned, effect, cost } of items) {
        const open = isUnlocked(s, id);
        const price = costOf(s, id);
        node.setAttribute('aria-disabled', String(!open || s.gold < price));
        node.classList.toggle('locked', !open);
        if (!open) {
          setText(name, ko.shop.locked);
          setText(owned, '');
          setText(effect, id === 'bundle' ? '' : ko.shop.opensAt(ko.stages[BALANCE.staff[id].stage].short));
          setText(cost, '');
          continue;
        }
        const count = id === 'bundle' ? s.bundle : s.staff[id];
        setText(name, id === 'bundle' ? ko.bundle : ko.staff[id]);
        setText(owned, count ? String(count) : '');
        setText(effect, id === 'bundle'
          ? ko.shop.bundle(formatNumber(bundleSize(s)), formatNumber(bundleSize(s) * 2))
          : ko.shop.rate(formatRate(count ? staffRate(s, id) * bonusMultiplier(s) : BALANCE.staff[id].rate * bonusMultiplier(s))));
        setText(cost, ko.shop.cost(formatCost(price)));
      }
    },
  };
}
