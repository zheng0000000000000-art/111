import type { StageId } from '../core/types.ts';
import { drawBust, type PersonId } from './people.ts';
import { ballotBox, mix, oval, rect, snowflake, type Ctx } from './pixel.ts';

const SLIDE_SECONDS = 0.45;

export interface BoothView {
  w: number; h: number; time: number; arrivedAt: number;
  visitor: PersonId; stage: StageId; heat: number; still: boolean;
}

export function drawBooth(c: Ctx, v: BoothView): void {
  const { w, h } = v;
  const mid = Math.round(w / 2);
  const shelf = h - Math.max(12, Math.round(h * 0.2));
  const glow = v.heat / 100;

  // 창밖: 노을 진 거리
  rect(c, 0, 0, w, h, mix('#d98074', '#ffb27d', glow));
  rect(c, 0, h * 0.42, w, h, mix('#b45a5f', '#e98667', glow));
  oval(c, w * 0.8, h * 0.4, 7, 7, mix('#f7c795', '#fff0c0', glow));
  const roofs = [[-2, 16, 11], [8, 24, 9], [w - 24, 21, 10], [w - 13, 15, 14]] as const;
  for (const [x, rh, rw] of roofs) {
    const y = shelf - rh - v.stage * 4;
    rect(c, x, y, rw, h, '#87405a');
    for (let i = 0; i < rw / 2; i++) rect(c, x + i, y - 1 - i, rw - i * 2, 1, '#6e3049');
    rect(c, x + rw / 2 - 1, y + 5, 2, 3, '#ffd27a');
  }

  // 손님
  const t = v.still ? 1 : Math.min(1, Math.max(0, (v.time - v.arrivedAt) / SLIDE_SECONDS));
  const ease = 1 - (1 - t) ** 3;
  const sway = v.still ? 0 : Math.round(Math.sin(v.time * 2.2) * 0.9);
  const blink = !v.still && v.time % 3.4 < 0.14;
  drawBust(c, v.visitor, mid - Math.round((1 - ease) * w), shelf, sway, blink);

  // 선반과 창틀
  rect(c, 0, shelf, w, h - shelf, '#8a4b34');
  rect(c, 0, shelf, w, 3, '#c07b52');
  rect(c, 0, h - 3, w, 3, '#63322a');
  for (let x = 6; x < w; x += 17) rect(c, x, shelf + 6, 7, 1, '#74402f');
  rect(c, 0, 0, 4, shelf, '#63322a');
  rect(c, w - 4, 0, 4, shelf, '#63322a');
  rect(c, 3, 0, 1, shelf, '#a45f40');
  rect(c, 0, 0, w, 3, '#63322a');

  if (t < 1) return;
  const front = shelf + Math.round((h - shelf) * 0.7);
  if (v.visitor === 'imp' || v.visitor === 'demonKing') {
    oval(c, mid, front - 6, 10, 8, '#8c6a3a');
    rect(c, mid - 4, front - 16, 8, 4, '#a9824a');
    rect(c, mid - 5, front - 13, 10, 2, '#d63d29');
    oval(c, mid - 1, front - 6, 4, 4, '#f3cf5e');
    for (const dx of [-15, 12, 16]) oval(c, mid + dx, front, 3, 2, '#f3cf5e');
  } else if (v.visitor === 'nun' || v.visitor === 'pope') {
    rect(c, mid - 6, front - 8, 12, 10, '#e9eef2');
    rect(c, mid + 3, front - 8, 3, 10, '#bccad6');
    snowflake(c, mid - 1, front - 3, 3, '#48a0c0');
    rect(c, mid - 1, front - 14, 2, 5, '#fff3c4');
    if (!v.still && Math.floor(v.time * 5) % 2) rect(c, mid - 1, front - 16, 2, 2, '#ffb84d');
  } else {
    ballotBox(c, mid, front, 28, 19);
    oval(c, mid - 3, front - 7, 4, 4, '#f1e6c6');
    rect(c, mid - 4, front - 10, 1, 6, '#d63d29');
  }
}
