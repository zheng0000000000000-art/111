import type { EndingId } from '../core/types.ts';
import { drawBust, drawSmall } from './people.ts';
import { ballotBox, oval, rect, snowflake, type Ctx } from './pixel.ts';

export const ENDING_SIZE = { w: 200, h: 100 };

function crowd(c: Ctx, y: number): void {
  const people = ['goblin', 'orc', 'slime', 'elf', 'human', 'ghost', 'goblin', 'dragon', 'human', 'orc', 'elf', 'goblin'] as const;
  people.forEach((who, i) => drawSmall(c, who, 9 + i * 17, y + (i % 2) * 3, i));
}

const SCENES: Record<EndingId, (c: Ctx, w: number, h: number) => void> = {
  hero(c, w, h) {
    rect(c, 0, 0, w, h, '#e98f74'); rect(c, 0, 40, w, h, '#d57268');
    oval(c, w / 2, 46, 34, 34, '#ffd9a0');
    drawBust(c, 'demonKing', 128, 76, 0, false);
    drawBust(c, 'hero', 74, 76, 0, false);
    // 악수
    rect(c, 86, 66, 18, 7, '#3f7fa6'); rect(c, 102, 65, 7, 8, '#f0c49d'); rect(c, 108, 65, 6, 8, '#9a7bb0'); rect(c, 113, 66, 10, 7, '#331a3d');
    rect(c, 0, 76, w, 24, '#8a4b34'); rect(c, 0, 76, w, 3, '#c07b52');
    ballotBox(c, 24, 78, 20, 15); ballotBox(c, 178, 78, 20, 15);
    crowd(c, 98);
  },
  demon(c, w, h) {
    rect(c, 0, 0, w, h, '#33172d');
    for (const x of [12, 44, 156, 188]) { rect(c, x - 7, 0, 14, 60, '#7a2036'); rect(c, x + 3, 0, 4, 60, '#5b1729'); }
    rect(c, 64, 4, 72, 80, '#d2a43a'); rect(c, 69, 9, 62, 75, '#a5302c'); rect(c, 122, 9, 9, 75, '#7e2222');
    drawBust(c, 'demonKing', 100, 80, 0, false);
    rect(c, 0, 80, w, 20, '#25121c');
    for (let i = 0; i < 90; i++) {
      const x = (i * 47) % w; const pile = 12 - Math.abs(((x + 40) % 66) - 33) / 3;
      oval(c, x, 97 - (i * 13) % Math.max(3, Math.round(pile + 8)), 3, 2, i % 3 ? '#f3cf5e' : '#c9962f');
    }
    drawSmall(c, 'imp', 30, 82, 0, { box: true, fake: true }); drawSmall(c, 'imp', 172, 82, 1, { box: true, fake: true });
  },
  pope(c, w, h) {
    rect(c, 0, 0, w, h, '#5f93b0'); rect(c, 0, 50, w, 50, '#82b1c4');
    for (let i = -4; i <= 4; i++) { c.fillStyle = '#ffffff2e'; c.beginPath(); c.moveTo(100, 0); c.lineTo(100 + i * 34 - 8, h); c.lineTo(100 + i * 34 + 8, h); c.fill(); }
    snowflake(c, 100, 9, 8, '#fff8d6');
    drawBust(c, 'pope', 100, 80, 0, false);
    rect(c, 0, 80, w, 20, '#e9eef2'); rect(c, 0, 80, w, 2, '#d2a43a');
    for (let i = 0; i < 5; i++) {
      drawSmall(c, 'goblin', 12 + i * 13, 88 + (i % 2) * 6, i, { believer: true });
      drawSmall(c, 'goblin', 188 - i * 13, 88 + (i % 2) * 6, i, { believer: true });
    }
  },
  void(c, w, h) {
    rect(c, 0, 0, w, h, '#17101f');
    rect(c, 140, 14, 40, 66, '#2f4a63'); rect(c, 136, 10, 4, 70, '#4a3140'); rect(c, 180, 10, 4, 70, '#4a3140'); rect(c, 136, 10, 48, 4, '#4a3140');
    c.fillStyle = '#ffe9a838'; c.beginPath(); c.moveTo(150, 40); c.lineTo(0, 44); c.lineTo(0, 96); c.fill();
    rect(c, 0, 80, w, 20, '#2b1c2b');
    // 한 줄로 끌려가는 사람들
    (['hero', 'demonKing', 'pope', 'imp', 'nun', 'goblin'] as const).forEach((who, i) => {
      drawSmall(c, who, 118 - i * 19, 88, i);
      rect(c, 110 - i * 19, 80, 16, 1, '#c9ccd6');
    });
    drawSmall(c, 'elf', 154, 88, 0); rect(c, 148, 77, 5, 3, '#ffe9a8');
    drawSmall(c, 'orc', 172, 88, 1);
    ballotBox(c, 20, 96, 18, 12, true); rect(c, 10, 90, 20, 2, '#f3cf5e');
  },
};

export function drawEnding(c: Ctx, id: EndingId): void {
  SCENES[id](c, ENDING_SIZE.w, ENDING_SIZE.h);
}
