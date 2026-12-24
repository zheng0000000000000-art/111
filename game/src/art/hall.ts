import type { StageId, StaffId } from '../core/types.ts';
import type { Sky } from './sky.ts';
import { drawSmall, type PersonId } from './people.ts';
import { ballotBox, oval, rect, snowflake, type Ctx } from './pixel.ts';

/** boxes: 오늘 남은 표의 비율 0~1 */
export interface HallView {
  w: number; h: number; time: number; stage: StageId; staff: Record<StaffId, number>;
  heat: number; sky: Sky; boxes: number; faith: number; fraud: number; still: boolean;
}
const MAX_GOBLINS = 24;
const MAX_OTHERS = 6;
const INK = '#25121c';
const QUEUE: readonly (readonly PersonId[])[] = [
  ['human', 'orc', 'slime'],
  ['human', 'elf', 'orc', 'ghost', 'slime'],
  ['human', 'dragon', 'elf', 'orc', 'ghost', 'slime'],
];

/** 창문 하나. (x, y)는 아치 꼭대기 */
function windowAt(c: Ctx, x: number, y: number, rx: number, tall: number, sky: Sky, frame: string): void {
  oval(c, x, y + rx + 2, rx + 2, rx + 2, frame, true);
  rect(c, x - rx - 2, y + rx + 2, rx * 2 + 4, tall + 2, frame);
  oval(c, x, y + rx + 2, rx, rx, sky.top, true);
  rect(c, x - rx, y + rx + 2, rx * 2, tall, sky.mid);
  rect(c, x - rx, y + rx + 2 + tall * 0.55, rx * 2, tall * 0.45, sky.low);
  rect(c, x - rx + 1, y + rx + 2 + tall * 0.4, 3, tall * 0.6, sky.roof);
  rect(c, x + rx - 5, y + rx + 2 + tall * 0.55, 4, tall * 0.45, sky.roofShade);
  rect(c, x - 1, y + 2, 1, rx + tall, frame);
}

function village(c: Ctx, w: number, floor: number, sky: Sky): void {
  rect(c, 0, 0, w, floor, '#b98a68');
  rect(c, 0, floor - 9, w, 9, '#7a4434');
  for (let x = 0; x < w; x += 6) rect(c, x, floor - 9, 1, 9, '#63322a');
  rect(c, 0, 0, w, 5, '#63322a');
  for (let x = 24; x < w + 58; x += 58) {
    rect(c, x - 29, 0, 4, floor, '#6d3b2e');
    for (let i = 0; i < 9; i++) { rect(c, x - 25 + i, 5 + 8 - i, 2, 2, '#6d3b2e'); rect(c, x - 31 - i, 5 + 8 - i, 2, 2, '#6d3b2e'); }
    windowAt(c, x, floor * 0.2, 7, floor * 0.36, sky, '#63322a');
  }
}
function castle(c: Ctx, w: number, floor: number, sky: Sky): void {
  rect(c, 0, 0, w, floor, '#4b2a3c');
  for (let y = 0, row = 0; y < floor; y += 7, row++) {
    for (let x = (row % 2) * 9 - 9; x < w; x += 18) { rect(c, x, y, 17, 1, '#5e3850'); rect(c, x, y, 1, 6, '#3c1f30'); }
  }
  for (let x = 30; x < w + 30; x += 60) {
    windowAt(c, x, floor * 0.1, 6, floor * 0.5, sky, INK);
    const b = x + 30;
    rect(c, b - 8, 2, 16, floor * 0.62, '#a5302c');
    rect(c, b + 4, 2, 4, floor * 0.62, '#7e2222');
    rect(c, b - 8, 2 + floor * 0.62, 5, 4, '#a5302c');
    rect(c, b + 3, 2 + floor * 0.62, 5, 4, '#7e2222');
    ballotBox(c, b, 2 + floor * 0.42, 9, 8);
    rect(c, b - 9, 1, 18, 2, '#d2a43a');
  }
}
function palace(c: Ctx, w: number, floor: number, sky: Sky): void {
  rect(c, 0, 0, w, floor, '#7d3346');
  for (let x = 0; x < w; x += 12) rect(c, x, 0, 1, floor, '#6d2a3c');
  rect(c, 0, 0, w, 4, '#d2a43a');
  rect(c, 0, 4, w, 2, '#9b7424');
  for (let x = 36; x < w + 36; x += 72) {
    windowAt(c, x, floor * 0.14, 9, floor * 0.48, sky, '#d2a43a');
    const p = x + 36;
    rect(c, p - 6, 6, 12, floor - 6, '#e4d6c3');
    rect(c, p + 2, 6, 4, floor - 6, '#b9a493');
    rect(c, p - 3, 10, 1, floor - 16, '#c9b8a6');
    rect(c, p - 8, 6, 16, 4, '#d2a43a');
    rect(c, p - 8, floor - 5, 16, 5, '#d2a43a');
  }
}
const WALLS = [village, castle, palace] as const;
const FLOORS = [['#93583f', '#7f4936'], ['#7b4a4e', '#693c42'], ['#a8343a', '#8d272f']] as const;

function golem(c: Ctx, x: number, y: number, b: number): void {
  rect(c, x - 6, y - 4, 4, 4, '#766361'); rect(c, x + 2, y - 4, 4, 4, '#5f4f50');
  rect(c, x - 8, y - 18 + b, 16, 14, '#a3918b'); rect(c, x + 4, y - 18 + b, 4, 14, '#7d6b69');
  rect(c, x - 5, y - 25 + b, 10, 8, '#b9a7a0'); rect(c, x + 2, y - 25 + b, 3, 8, '#8f7d7a');
  rect(c, x - 3, y - 22 + b, 2, 2, '#8ff0dc'); rect(c, x + 1, y - 22 + b, 2, 2, '#8ff0dc');
  rect(c, x - 11, y - 16 + b * 3, 4, 10, '#a3918b'); rect(c, x + 7, y - 13 - b * 3, 4, 10, '#7d6b69');
  rect(c, x - 4, y - 12 + b, 7, 6, '#f1e6c6'); rect(c, x - 2, y - 10 + b, 2, 2, '#d63d29');
}
function office(c: Ctx, x: number, y: number, f: number): void {
  drawSmall(c, 'human', x - 3, y - 2, 0);
  rect(c, x - 9, y - 7, 19, 3, '#c9c0b0'); rect(c, x - 9, y - 4, 19, 5, '#8f8577');
  rect(c, x, y - 16, 10, 9, '#d9d0bd'); rect(c, x + 7, y - 16, 3, 9, '#aaa08d');
  rect(c, x + 1, y - 15, 6, 6, '#17393a');
  for (let i = 0; i < 3; i++) rect(c, x + 2, y - 14 + i * 2, 1 + ((f + i * 2) % 4), 1, '#8ff0dc');
}
function circle(c: Ctx, x: number, y: number, r: number, time: number): void {
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2 + time * 0.5;
    rect(c, x + Math.cos(a) * r, y + Math.sin(a) * r, 1, 1, i % 7 ? '#8ff0dc' : '#ffffff');
    if (i % 2) rect(c, x + Math.cos(-a) * r * 0.6, y + Math.sin(-a) * r * 0.6, 1, 1, '#5cc4b4');
  }
  for (let i = 0; i < 3; i++) {
    const a = time * 1.8 + i * 2.1;
    rect(c, x + Math.cos(a) * r - 2, y + Math.sin(a) * r - 2, 4, 5, '#f1e6c6');
    rect(c, x + Math.cos(a) * r - 1, y + Math.sin(a) * r, 2, 1, '#d63d29');
  }
}
function clerk(c: Ctx, x: number, y: number, f: number, believer: boolean): void {
  const b = f % 4;
  drawSmall(c, 'goblin', x, y - (b === 1 ? 2 : 1), 0, { believer });
  rect(c, x - 8, y - 6, 16, 2, '#c07b52'); rect(c, x - 8, y - 4, 16, 5, '#7d432f');
  rect(c, x - 7, y - 8, 4, 2, '#f1e6c6');
  rect(c, x + 1 + (b > 1 ? 2 : 0), y - 9 - (b === 2 ? 2 : 0), 4, 3, '#fff8e2');
}

/** 줄 선 종족 뒤에 쌓인 투표함. 위에서부터 없어진다. */
function stackBoxes(c: Ctx, width: number, floor: number, share: number): void {
  const [bw, bh] = [13, 9];
  const ground = floor + 9;
  const columns = Math.floor(width / bw);
  const rows = Math.max(2, Math.floor((ground - 14) / bh));
  const n = Math.ceil(columns * rows * share - 1e-9);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / columns);
    // 한 줄 안에서는 띄엄띄엄 놓고 빼서 가지런한 막대처럼 보이지 않게 한다
    const slot = i % columns;
    const half = Math.ceil(columns / 2);
    const column = slot < half ? slot * 2 : (slot - half) * 2 + 1;
    const x = 3 + column * bw + bw / 2 + ((row * 5 + column * 3) % 3) - 1;
    const y = ground - row * bh;
    ballotBox(c, x, y, bw - 1, bh);
    rect(c, x - 6, y - 1, 12, 1, '#4d2822');
    rect(c, x - 3, y - 5, 3, 3, '#f1e6c6');
    rect(c, x - 2, y - 4, 1, 1, '#d63d29');
  }
}

export function drawHall(c: Ctx, v: HallView): void {
  const { w, h, staff, sky } = v;
  const time = v.still ? 0 : v.time;
  const f = Math.floor(time * 4);
  const floor = Math.round(h * 0.56);

  WALLS[v.stage](c, w, floor, sky);
  const [plank, line] = FLOORS[v.stage];
  rect(c, 0, floor, w, h - floor, plank);
  rect(c, 0, floor, w, 2, INK);
  for (let y = floor + 7; y < h; y += 8) rect(c, 0, y, w, 1, line);
  if (v.stage === 2) { rect(c, 0, floor + 4, w, 1, '#d2a43a'); rect(c, 0, h - 3, w, 1, '#d2a43a'); }

  const split = Math.round(w * 0.34);
  const room = w - split - 6;

  // 밤이 되면 어두워지고 벽에 등불이 켜진다
  if (sky.night > 0) {
    c.fillStyle = `rgb(18 12 48 / ${sky.night * 0.42})`;
    c.fillRect(0, 0, w, h);
  }
  if (sky.night > 0.3) {
    for (let x = 4; x < w; x += 60) {
      const y = Math.round(floor * 0.5);
      for (const [r, a] of [[13, 0.1], [8, 0.16]] as const) oval(c, x, y, r, r, `rgb(255 190 100 / ${sky.night * a})`);
      rect(c, x - 1, y + 2, 3, 5, INK);
      rect(c, x - 2, y - 3, 5, 5, '#ffb84d');
      rect(c, x - 1, y - 2 - (f % 2), 3, 3, '#fff3c4');
    }
  }

  // 뒷줄: 벽의 마법진, 골렘과 전산팀
  const r = Math.min(11, Math.floor(floor * 0.27));
  const circles = Math.min(staff.circle, MAX_OTHERS, Math.floor(room / (r * 2 + 8)));
  for (let i = 0; i < circles; i++) circle(c, split + (room * (i + 0.5)) / circles, floor * 0.42, r, time + i);
  const slots = Math.max(1, Math.floor(room / 25));
  const golems = Math.min(staff.golem, MAX_OTHERS, staff.office ? Math.ceil(slots / 2) : slots);
  const offices = Math.min(staff.office, MAX_OTHERS, slots - golems);
  for (let i = 0; i < golems; i++) golem(c, split + 12 + i * 25, floor + 9, (f + i) % 2);
  for (let i = 0; i < offices; i++) office(c, split + 12 + (golems + i) * 25, floor + 9, f + i);

  stackBoxes(c, split - 4, floor, v.boxes);

  // 교회의 제단
  if (v.faith > 0) {
    const x = split - 14;
    rect(c, x - 7, floor - 4, 14, 8, '#e9eef2'); rect(c, x + 3, floor - 4, 4, 8, '#bccad6'); rect(c, x - 8, floor - 6, 16, 2, '#d2a43a');
    snowflake(c, x, floor - 13, 2 + Math.min(3, v.faith), time % 1 < 0.5 ? '#fff3c4' : '#ffffff');
  }

  // 앞줄: 고블린 책상
  const goblins = Math.min(staff.goblin, MAX_GOBLINS);
  const columns = Math.max(1, Math.floor(room / 18));
  const rows = Math.min(2, Math.max(1, Math.ceil(goblins / columns)));
  const shown = Math.min(goblins, columns * rows);
  const believers = Math.round((shown * v.faith) / 4);
  for (let i = 0; i < shown; i++) {
    const row = Math.floor(i / columns);
    const y = h - 2 - (rows - 1 - row) * 9;
    clerk(c, split + 9 + (i % columns) * 18 + (row ? 4 : 0), y, f + i, (i * 7) % Math.max(1, shown) < believers);
  }
  if (!goblins) {
    for (let i = 0; i < columns; i++) {
      const x = split + 9 + i * 18;
      rect(c, x - 7, h - 9, 14, 2, '#c07b52'); rect(c, x - 6, h - 7, 2, 6, '#63322a'); rect(c, x + 4, h - 7, 2, 6, '#63322a');
    }
  }

  // 왼쪽: 투표함을 들고 줄 선 종족
  const line_ = QUEUE[v.stage]!;
  const walked = time * 3;
  const cycle = Math.floor(walked / 17);
  for (let i = Math.floor(split / 17); i >= -1; i--) {
    const who = line_[(((i - cycle) % line_.length) + line_.length) % line_.length]!;
    const x = i * 17 + (walked % 17) + 6;
    if (x < split - 4) drawSmall(c, who, x, h - 3 - (((i - cycle) % 2) + 2) % 2 * 3, f + i, { box: ((i - cycle) % 3 + 3) % 3 === 0 });
  }

  // 가짜 투표함을 나르는 임프
  for (let i = 0; i < v.fraud; i++) {
    const span = w + 40;
    const x = v.still ? (span / (v.fraud + 1)) * (i + 1) : w + 20 - ((time * 14 + (i * span) / v.fraud) % span);
    drawSmall(c, 'imp', x, floor + 10 + (i % 2) * 3, f + i, { box: true, fake: true });
  }

  // 열기가 가득 차면 종이가 날린다
  if (v.heat >= 100 && !v.still) {
    for (let i = 0; i < Math.round(room / 9); i++) {
      const x = split + ((i * 37 + Math.sin(time + i) * 6) % room);
      const y = (i * 23 + time * 9) % h;
      rect(c, x, y, (f + i) % 2 ? 3 : 2, 2, i % 4 ? '#fff8e2' : '#f2b8a8');
    }
  }
}
