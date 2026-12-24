import { moonAt, sunAt, type Orb, type Sky } from './sky.ts';
import type { StageId } from '../core/types.ts';
import { drawBust, type PersonId } from './people.ts';
import { ballotBox, oval, rect, snowflake, type Ctx } from './pixel.ts';

const SLIDE_SECONDS = 0.45;

export interface BoothView {
  w: number; h: number; time: number; arrivedAt: number;
  visitor: PersonId; stage: StageId; sky: Sky; clock: number; still: boolean;
}

function crescent(c: Ctx, x: number, y: number): void {
  for (let j = -7; j < 7; j++) {
    const outer = Math.round(Math.sqrt(49 - (j + 0.5) ** 2));
    const inner = 36 - (j + 1.5) ** 2;
    const from = inner > 0 ? Math.max(-outer, Math.round(Math.sqrt(inner)) - 3) : -outer;
    if (from < outer) rect(c, x + from, y + j, outer - from, 1, '#eef0dc');
  }
}

export function drawBooth(c: Ctx, v: BoothView): void {
  const { w, h, sky } = v;
  const mid = Math.round(w / 2);
  const shelf = h - Math.max(12, Math.round(h * 0.2));

  // 창밖 거리
  rect(c, 0, 0, w, h, sky.top);
  rect(c, 0, h * 0.42, w, h, sky.mid);
  if (sky.night > 0.7) for (let i = 0; i < 9; i++) rect(c, 6 + ((i * 29) % (w - 12)), (h * 0.2) + ((i * 13) % (h * 0.3)), 1, 1, '#cfd3ea');
  const place = (o: Orb): [number, number] => {
    const horizon = shelf - 12;
    return [Math.round(o.x * w), Math.round(horizon - o.height * (horizon - shelf * 0.36))];
  };
  const [sun, moon] = [sunAt(v.clock), moonAt(v.clock)];
  if (sun) {
    const [x, y] = place(sun);
    oval(c, x, y, 11, 11, 'rgb(255 236 170 / .3)');
    oval(c, x, y, 7, 7, sky.orb);
  }
  if (moon) crescent(c, ...place(moon));
  const roofs = [[-2, 5, 11], [8, 9, 9], [w - 24, 8, 10], [w - 13, 4, 14]] as const;
  for (const [x, rh, rw] of roofs) {
    const y = shelf - rh - v.stage * 3;
    rect(c, x, y, rw, h, sky.roof);
    for (let i = 0; i < rw / 2; i++) rect(c, x + i, y - 1 - i, rw - i * 2, 1, sky.roofShade);
    rect(c, x + rw / 2 - 1, y + 3, 2, 3, sky.night > 0.2 ? '#ffd27a' : sky.roofShade);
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

  if (sky.night > 0.3) {
    const y = Math.round(h * 0.4);
    for (const [r, a] of [[11, 0.12], [7, 0.18]] as const) oval(c, 9, y + 5, r, r, `rgb(255 200 110 / ${sky.night * a})`);
    rect(c, 4, y - 3, 6, 1, '#25121c'); rect(c, 9, y - 3, 1, 3, '#25121c');
    rect(c, 6, y, 7, 9, '#25121c'); rect(c, 7, y + 1, 5, 7, '#ffd27a'); rect(c, 8, y + 3, 3, 4, '#fff3c4');
  }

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
