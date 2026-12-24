import type { RaceId } from '../core/types.ts';
import { ballotBox, oval, rect, snowflake, type Ctx } from './pixel.ts';

export type PersonId = RaceId | 'goblin' | 'hero' | 'imp' | 'demonKing' | 'nun' | 'pope';

interface Look {
  skin: string; shade: string; cloth: string; clothShade: string;
  hair?: string; longHair?: boolean; ears?: boolean; horns?: 'small' | 'big'; tusks?: boolean; snout?: boolean;
  glasses?: boolean; tie?: string; hood?: string; mitre?: boolean; crown?: string; beard?: string; grin?: boolean;
  eye?: string; flake?: boolean;
}
const INK = '#25121c';
const BONE = '#f1e6c6';
const LOOKS: Partial<Record<PersonId, Look>> = {
  human: { skin: '#eec19c', shade: '#cc9474', cloth: '#3d4660', clothShade: '#2b3145', hair: '#35222a', glasses: true, tie: '#d63d29' },
  orc: { skin: '#87a653', shade: '#5f7c3c', cloth: '#7f4d34', clothShade: '#5b3426', hair: '#2f2620', tusks: true },
  elf: { skin: '#f3cfaa', shade: '#cf9d78', cloth: '#3f8360', clothShade: '#2b5e45', hair: '#f3df8e', longHair: true, ears: true },
  dragon: { skin: '#cf5640', shade: '#983430', cloth: '#7a2a30', clothShade: '#571c26', horns: 'small', snout: true, eye: '#ffd27a' },
  goblin: { skin: '#97c556', shade: '#69963d', cloth: '#e2cc92', clothShade: '#b99f66', ears: true, grin: true },
  hero: { skin: '#f0c49d', shade: '#cb9671', cloth: '#3f7fa6', clothShade: '#2a5a7c', hair: '#b8622d', crown: '#e9c65b' },
  imp: { skin: '#e0614c', shade: '#a83a38', cloth: '#4a2440', clothShade: '#33172d', horns: 'small', ears: true, grin: true, eye: '#ffe27a' },
  demonKing: { skin: '#9a7bb0', shade: '#6d5288', cloth: '#331a3d', clothShade: '#22102b', horns: 'big', hair: '#1d1124', crown: '#d8553f', eye: '#ff6a55' },
  nun: { skin: '#f3cdb0', shade: '#cf9c80', cloth: '#48608c', clothShade: '#334669', hood: '#e9eef2', flake: true },
  pope: { skin: '#efc6a6', shade: '#c99474', cloth: '#f3ecd6', clothShade: '#cfc09a', mitre: true, beard: '#f4f1ea', flake: true },
};

/** 전경의 작은 몸. y는 발끝. 키는 18칸쯤. */
export function drawSmall(c: Ctx, id: PersonId, x: number, y: number, frame: number, opts: { box?: boolean; fake?: boolean; believer?: boolean } = {}): void {
  const b = Math.abs(Math.floor(frame)) % 2;
  if (id === 'slime') {
    oval(c, x, y, 8 - b, 9 + b, '#4f9440', true);
    oval(c, x - 1, y, 6 - b, 8 + b, '#7fcc5f', true);
    rect(c, x - 3, y - 6, 2, 1, '#c9f0a4');
    rect(c, x - 3, y - 4, 1, 2, INK);
    rect(c, x + 1, y - 4, 1, 2, INK);
  } else if (id === 'ghost') {
    const top = y - 10 - b;
    oval(c, x, top, 5, 6, '#e3eaed', true);
    rect(c, x - 5, top, 10, 7, '#e3eaed');
    rect(c, x + 3, top - 2, 2, 9, '#afbecb');
    for (const i of [-5, -1, 3]) rect(c, x + i, top + 7, 2, 2, i === 3 ? '#afbecb' : '#e3eaed');
    rect(c, x - 3, top - 1, 1, 2, INK);
    rect(c, x, top - 1, 1, 2, INK);
  } else {
    const k = LOOKS[id]!;
    rect(c, x - 3, y - 3, 2, 3 - b, INK);
    rect(c, x + 1, y - 3, 2, 2 + b, INK);
    rect(c, x - 4, y - 10, 8, 7, k.cloth);
    rect(c, x + 2, y - 10, 2, 7, k.clothShade);
    rect(c, x - 3, y - 17, 7, 7, k.skin);
    rect(c, x + 2, y - 17, 2, 7, k.shade);
    if (k.ears) { rect(c, x - 6, y - 15, 3, 1, k.skin); rect(c, x + 4, y - 15, 3, 1, k.shade); }
    if (k.hair) { rect(c, x - 4, y - 19, 8, 3, k.hair); if (k.longHair) rect(c, x - 4, y - 17, 2, 8, k.hair); }
    if (k.horns) { const h = k.horns === 'big' ? 6 : 3; rect(c, x - 4, y - 17 - h, 2, h, BONE); rect(c, x + 3, y - 17 - h, 2, h, BONE); }
    if (k.hood) { rect(c, x - 4, y - 19, 9, 3, k.hood); rect(c, x - 4, y - 17, 1, 8, k.hood); rect(c, x + 4, y - 17, 1, 8, k.hood); }
    if (k.mitre) { rect(c, x - 3, y - 23, 7, 6, k.cloth); rect(c, x - 1, y - 25, 3, 2, k.cloth); snowflake(c, x, y - 20, 1, '#d2a43a'); }
    if (k.crown) rect(c, x - 3, y - 20, 7, 2, k.crown);
    if (k.beard) rect(c, x - 2, y - 12, 5, 4, k.beard);
    if (k.tusks) { rect(c, x - 2, y - 12, 1, 2, '#fff'); rect(c, x + 1, y - 12, 1, 2, '#fff'); }
    if (k.tie) rect(c, x - 1, y - 10, 1, 4, k.tie);
    rect(c, x - 2, y - 14, 1, 1, k.eye ?? INK);
    rect(c, x + 1, y - 14, 1, 1, k.eye ?? INK);
    if (opts.believer) { rect(c, x - 4, y - 19, 9, 3, '#e9eef2'); rect(c, x, y - 18, 1, 1, '#48a0c0'); }
  }
  if (opts.box) {
    const high = id === 'slime' ? y - 8 : y - 2;
    ballotBox(c, x, high, 10, 7, opts.fake);
  }
}

/** 창구의 큰 얼굴. y는 창구 선반의 높이. 폭 48, 높이 60칸쯤. */
export function drawBust(c: Ctx, id: PersonId, x: number, y: number, sway: number, blink: boolean): void {
  const eyeH = blink ? 1 : 5;
  if (id === 'slime') {
    oval(c, x, y, 25, 33 + sway, '#4f9440', true);
    oval(c, x - 2, y, 21, 30 + sway, '#7fcc5f', true);
    oval(c, x - 10, y - 21, 4, 3, '#d3f5b0');
    rect(c, x - 3, y - 26, 2, 2, '#d3f5b0');
    rect(c, x - 10, y - 17, 4, eyeH + 1, INK);
    rect(c, x + 4, y - 17, 4, eyeH + 1, INK);
    rect(c, x - 9, y - 17, 1, 2, '#fff');
    rect(c, x + 5, y - 17, 1, 2, '#fff');
    rect(c, x - 4, y - 9, 7, 2, '#2e5c28');
    rect(c, x - 14, y - 10, 4, 2, '#e79a7d');
    rect(c, x + 9, y - 10, 4, 2, '#e79a7d');
    return;
  }
  if (id === 'ghost') {
    const top = y - 30 + sway;
    oval(c, x, top, 18, 19, '#e3eaed', true);
    rect(c, x - 18, top, 36, 31 - sway, '#e3eaed');
    rect(c, x + 11, top - 6, 7, 37 - sway, '#afbecb');
    rect(c, x + 14, top - 10, 3, 4, '#afbecb');
    rect(c, x - 10, top - 3, 6, blink ? 2 : 9, INK);
    rect(c, x + 2, top - 3, 6, blink ? 2 : 9, INK);
    if (!blink) { rect(c, x - 9, top - 1, 2, 2, '#fff'); rect(c, x + 3, top - 1, 2, 2, '#fff'); }
    oval(c, x - 1, top + 13, 3, 4, INK);
    rect(c, x - 15, top + 8, 4, 2, '#e6b7bd');
    rect(c, x + 7, top + 8, 4, 2, '#e6b7bd');
    return;
  }

  const k = LOOKS[id]!;
  const tiny = id === 'imp' || id === 'goblin';
  // 뿔과 관이 높은 손님은 말풍선에 가리지 않게 낮춘다
  const lower = id === 'pope' ? 15 : id === 'demonKing' ? 12 : 0;
  const head = y - (tiny ? 36 : 46) + lower + sway;
  // 몸
  const shoulders = id === 'orc' || id === 'demonKing' ? 25 : tiny ? 16 : 21;
  const neck = head + 28;
  rect(c, x - shoulders, neck + 6, shoulders * 2, y - neck, k.cloth);
  rect(c, x - shoulders + 4, neck + 3, shoulders * 2 - 8, 3, k.cloth);
  rect(c, x + shoulders - 10, neck + 3, 10, y - neck, k.clothShade);
  rect(c, x - 5, neck - 2, 10, 7, k.shade);
  if (k.tie) { rect(c, x - 7, neck + 3, 14, 8, '#f6f1e4'); rect(c, x - 2, neck + 4, 4, 16, k.tie); }
  if (k.flake) snowflake(c, x, neck + 12, 3, '#d2a43a');
  if (id === 'demonKing') { rect(c, x - 27, neck + 1, 12, 9, '#7a2036'); rect(c, x + 15, neck + 1, 12, 9, '#5b1729'); }
  if (id === 'hero') rect(c, x - 21, neck + 6, 12, 5, '#c9ccd6');

  if (k.longHair && k.hair) { rect(c, x - 16, head + 2, 32, 34, k.hair); rect(c, x + 9, head + 2, 7, 34, '#cbb365'); }
  if (k.ears) {
    rect(c, x - 20, head + 10, 9, 4, k.skin); rect(c, x - 17, head + 14, 6, 3, k.skin); rect(c, x - 23, head + 8, 5, 3, k.skin);
    rect(c, x + 11, head + 10, 9, 4, k.shade); rect(c, x + 11, head + 14, 6, 3, k.shade); rect(c, x + 18, head + 8, 5, 3, k.shade);
  }
  if (k.horns === 'big') {
    for (const [side, color] of [[-1, BONE], [1, '#cdbd92']] as const) {
      rect(c, x + side * 14 - 3, head - 4, 6, 8, color);
      rect(c, x + side * 18 - 3, head - 10, 6, 8, color);
      rect(c, x + side * 19 - 2, head - 17, 4, 8, color);
    }
  }
  if (k.horns === 'small') { rect(c, x - 13, head - 8, 5, 11, BONE); rect(c, x - 12, head - 11, 2, 3, BONE); rect(c, x + 8, head - 8, 5, 11, '#cdbd92'); rect(c, x + 10, head - 11, 2, 3, '#cdbd92'); }
  // 얼굴
  rect(c, x - 13, head + 2, 26, 22, k.skin);
  rect(c, x - 11, head - 1, 22, 28, k.skin);
  rect(c, x + 6, head - 1, 5, 28, k.shade);
  rect(c, x + 11, head + 2, 2, 22, k.shade);
  // 머리
  if (k.hair) {
    rect(c, x - 14, head - 5, 28, 8, k.hair);
    rect(c, x - 12, head - 7, 24, 3, k.hair);
    rect(c, x - 14, head + 2, 4, 7, k.hair);
    rect(c, x + 10, head + 2, 4, 7, k.hair);
    if (id === 'hero') { rect(c, x - 9, head + 3, 5, 3, k.hair); rect(c, x + 1, head + 3, 6, 2, k.hair); }
  }
  if (k.hood) {
    rect(c, x - 16, head - 6, 32, 9, k.hood); rect(c, x - 13, head - 9, 26, 3, k.hood);
    rect(c, x - 17, head + 1, 5, 32, k.hood); rect(c, x + 12, head + 1, 5, 32, '#bccad6');
    snowflake(c, x, head - 3, 2, '#48a0c0');
  }
  if (k.mitre) {
    rect(c, x - 13, head - 12, 26, 15, k.cloth); rect(c, x - 9, head - 17, 18, 6, k.cloth); rect(c, x - 4, head - 21, 8, 5, k.cloth);
    rect(c, x + 7, head - 12, 6, 15, k.clothShade); rect(c, x - 13, head, 26, 3, '#d2a43a');
    snowflake(c, x, head - 9, 4, '#d2a43a');
  }
  if (k.crown) {
    rect(c, x - 13, head - 6, 26, 4, k.crown);
    for (const dx of [-13, -2, 9]) rect(c, x + dx, head - 10, 4, 4, k.crown);
    rect(c, x - 1, head - 6, 2, 3, '#fff');
  }
  // 눈
  for (const dx of [-9, 2]) {
    rect(c, x + dx, head + 10, 5, eyeH, '#fff8e2');
    rect(c, x + dx + 2, head + 10, 2, eyeH, INK);
    if (k.eye) { rect(c, x + dx, head + 10, 5, eyeH, k.eye); rect(c, x + dx + 2, head + 10, 1, eyeH, INK); }
  }
  if (id === 'orc' || id === 'demonKing') { rect(c, x - 10, head + 7, 7, 2, k.shade); rect(c, x + 2, head + 7, 7, 2, '#3f2c3f'); }
  if (k.glasses) {
    for (const dx of [-10, 1]) {
      rect(c, x + dx, head + 8, 8, 1, INK); rect(c, x + dx, head + 15, 8, 1, INK);
      rect(c, x + dx, head + 8, 1, 8, INK); rect(c, x + dx + 7, head + 8, 1, 8, INK);
    }
    rect(c, x - 2, head + 11, 3, 1, INK);
  }
  // 코와 입
  if (k.snout) {
    rect(c, x - 11, head + 15, 21, 11, '#e37d57'); rect(c, x + 5, head + 15, 5, 11, '#b8553d');
    rect(c, x - 7, head + 17, 2, 2, INK); rect(c, x + 3, head + 17, 2, 2, INK); rect(c, x - 9, head + 23, 18, 1, '#5a1c1f');
    rect(c, x - 6, head + 23, 2, 3, BONE); rect(c, x + 4, head + 23, 2, 3, BONE);
  } else {
    rect(c, x - 1, head + 14, 3, 4, k.shade);
    if (k.beard) { rect(c, x - 11, head + 18, 22, 14, k.beard); rect(c, x - 7, head + 32, 14, 6, k.beard); rect(c, x + 5, head + 18, 6, 14, '#d5d0c4'); }
    if (k.grin) { rect(c, x - 7, head + 20, 14, 3, INK); for (const dx of [-6, -2, 2]) rect(c, x + dx, head + 20, 2, 2, '#fff8e2'); }
    else rect(c, x - 4, head + 21, 8, 2, '#7a3530');
  }
  if (k.tusks) { rect(c, x - 7, head + 17, 3, 6, BONE); rect(c, x + 4, head + 17, 3, 6, BONE); }
}
