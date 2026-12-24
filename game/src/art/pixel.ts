export type Ctx = CanvasRenderingContext2D;

export function rect(c: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** 계단진 타원. half면 위쪽 절반만 그린다. */
export function oval(c: Ctx, cx: number, cy: number, rx: number, ry: number, color: string, half = false): void {
  for (let j = -ry; j < (half ? 0 : ry); j++) {
    const w = Math.round(rx * Math.sqrt(1 - ((j + 0.5) / ry) ** 2));
    rect(c, cx - w, cy + j, w * 2, 1, color);
  }
}

const channel = (hex: string, i: number): number => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
export function mix(a: string, b: string, t: number): string {
  const parts = [0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t));
  return `#${parts.map((n) => n.toString(16).padStart(2, '0')).join('')}`;
}

/** 캔버스를 칸 크기에 맞춘다. 도트 하나가 화면의 scale 픽셀이다. */
export function fit(canvas: HTMLCanvasElement, scale: number): Ctx {
  const w = Math.max(1, Math.ceil(canvas.clientWidth / scale));
  const h = Math.max(1, Math.ceil(canvas.clientHeight / scale));
  if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
  return canvas.getContext('2d')!;
}

/** 교회의 표식: 빛나는 눈송이 */
export function snowflake(c: Ctx, x: number, y: number, r: number, color: string): void {
  rect(c, x, y - r, 1, r * 2 + 1, color);
  rect(c, x - r, y, r * 2 + 1, 1, color);
  for (let i = 1; i < r; i++) {
    for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) rect(c, x + dx * i, y + dy * i, 1, 1, color);
  }
}

/** 투표함. (x, y)는 아래 가운데 */
export function ballotBox(c: Ctx, x: number, y: number, w: number, h: number, fake = false): void {
  const [face, side, top] = fake ? ['#8f4a63', '#6b3149', '#b76a80'] as const : ['#a86440', '#7d432f', '#d49a6a'] as const;
  rect(c, x - w / 2, y - h, w, h, face);
  rect(c, x + w / 2 - w / 5, y - h, w / 5, h, side);
  rect(c, x - w / 2, y - h, w, Math.max(1, h / 5), top);
  rect(c, x - w / 5, y - h + Math.max(0, h / 10 - 1), (w * 2) / 5, Math.max(1, h / 12), '#25121c');
}
