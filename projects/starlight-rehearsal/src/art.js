/* ───────── 그림: 단원(치비) · 적 · 배경 — 전부 캔버스로 그린다 ───────── */
const INK = '#2b1f47', PI = Math.PI;
function sh(c, f, s = INK, w = 2.2) { if (f) { c.fillStyle = f; c.fill(); } if (s) { c.lineWidth = w; c.strokeStyle = s; c.stroke(); } }
function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function poly(c, pts) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); }
function star(c, x, y, r, n = 5, inner = 0.45, rot = -PI / 2) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * PI / n, q = i % 2 ? r * inner : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return `rgb(${f(r)},${f(g)},${f(b)})`; }

function hairBack(c, L, t) {
  const sw = Math.sin(t * 2.2 + L.ph) * 2, h = L.hair;
  if (L.style === 'long') { rr(c, -35, -90, 70, 78, [32, 32, 12, 12]); sh(c, h); return; }
  ell(c, 0, -58, L.style === 'bob' ? 36 : 34, L.style === 'bob' ? 33 : 30.5); sh(c, h);
  if (L.style === 'twin') for (const s of [-1, 1]) { ell(c, s * 38 + sw * s * .4, -38, 9, 21, s * .22 + sw * .02); sh(c, L.hair2 || h); }
  if (L.style === 'pony') { ell(c, -37, -42 + sw * .3, 10, 23, .5 + sw * .03); sh(c, h); }
  if (L.style === 'bun') for (const s of [-1, 1]) { ell(c, s * 24, -86, 11, 11); sh(c, h); }
  if (L.style === 'braid') [[-31, -36, 8], [-34, -23, 7], [-32, -11, 6]].forEach(p => { ell(c, p[0] + sw * .3, p[1], p[2], p[2]); sh(c, h); });
  if (L.style === 'spiky') { poly(c, [[-30, -72], [-44, -84], [-24, -86], [-28, -102], [-8, -90], [2, -106], [12, -90], [30, -100], [26, -84], [42, -80], [30, -70]]); sh(c, h); }
}
function bangs(c, L) {
  c.beginPath(); c.ellipse(0, -61, 32.5, 30, 0, PI, 0); c.lineTo(31, -50);
  if (L.bangs === 'split') { c.quadraticCurveTo(27, -72, 2, -81); c.quadraticCurveTo(-27, -72, -31, -50); }
  else if (L.bangs === 'side') { c.quadraticCurveTo(28, -68, 16, -72); c.quadraticCurveTo(-6, -62, -22, -76); c.quadraticCurveTo(-28, -66, -31, -50); }
  else { c.quadraticCurveTo(29, -64, 22, -69); for (const x of [8, -6, -22]) c.quadraticCurveTo(x + 7, -62, x, -69); c.quadraticCurveTo(-29, -64, -31, -50); }
  c.closePath(); sh(c, L.hair);
  c.beginPath(); c.ellipse(-8, -74, 14, 6, -.5, PI * 1.1, PI * 1.9); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 3; c.stroke();
}
function face(c, L, p) {
  const joy = p.cast > 0 || L.eyes === 'happy', ey = -56;
  for (const s of [-1, 1]) {
    const x = s * 12.5;
    if (joy) { c.beginPath(); c.arc(x, ey + 2, 5, PI * 1.12, PI * 1.88); c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke(); }
    else {
      c.save(); c.translate(x, ey); if (L.eyes === 'sharp') c.rotate(-s * .2);
      ell(c, 0, 0, 5.4, 7); sh(c, INK, null); ell(c, 0, 1.4, 3.7, 4.8); sh(c, L.eye, null);
      ell(c, -1.6, -2.6, 1.9, 2.3); sh(c, '#fff', null);
      if (L.eyes === 'sleepy' || L.eyes === 'sharp') { c.beginPath(); c.rect(-7, -9, 14, L.eyes === 'sleepy' ? 5.5 : 3.5); c.fillStyle = L.skin; c.fill(); c.beginPath(); c.moveTo(-6, L.eyes === 'sleepy' ? -3.5 : -5.5); c.lineTo(6, L.eyes === 'sleepy' ? -3.5 : -5.5); c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke(); }
      c.restore();
    }
    ell(c, s * 20, -47, 5.5, 3.2); c.fillStyle = 'rgba(255,110,140,.42)'; c.fill();
  }
  if (p.atk > 0 || p.cast > 0) { ell(c, 0, -45, 3.2, 3.8); sh(c, '#c0405a', INK, 1.6); }
  else { c.beginPath(); c.arc(0, -48, 3.4, PI * .15, PI * .85); c.strokeStyle = INK; c.lineWidth = 1.9; c.stroke(); }
}
function accessory(c, L, t) {
  const a = L.acc, ac = L.accColor || L.trim, sw = Math.sin(t * 2.5 + L.ph) * 2;
  if (a === 'witch') { poly(c, [[-18, -86], [6 + sw, -124], [19, -86]]); sh(c, ac); ell(c, 0, -85, 31, 7, -.06); sh(c, ac); c.beginPath(); c.moveTo(-15, -90); c.lineTo(17, -91); c.strokeStyle = L.trim; c.lineWidth = 4; c.stroke(); star(c, 7 + sw, -124, 5); sh(c, '#fff3a8', INK, 1.4); }
  if (a === 'catears') for (const s of [-1, 1]) { poly(c, [[s * 9, -85], [s * 25, -106], [s * 31, -76]]); sh(c, L.hair); poly(c, [[s * 15, -86], [s * 24, -98], [s * 27, -81]]); sh(c, '#ffb3c7', null); }
  if (a === 'bunny') for (const s of [-1, 1]) { ell(c, s * 12, -106, 6.5, 19, s * .15 + sw * .02); sh(c, '#fff'); ell(c, s * 12, -105, 3, 13, s * .15); sh(c, '#ffb3c7', null); }
  if (a === 'beret') { ell(c, -6, -87, 25, 10, -.16); sh(c, ac); c.beginPath(); c.moveTo(-4, -96); c.lineTo(-2, -102); c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke(); }
  if (a === 'crown') { poly(c, [[-13, -86], [-15, -100], [-7, -93], [0, -104], [7, -93], [15, -100], [13, -86]]); sh(c, '#ffd45e'); }
  if (a === 'ribbon') { for (const s of [-1, 1]) { poly(c, [[14, -88], [14 + s * 16, -98], [14 + s * 16, -79]]); sh(c, ac); } ell(c, 14, -88, 4, 4); sh(c, ac); }
  if (a === 'horns') for (const s of [-1, 1]) { poly(c, [[s * 13, -85], [s * 24, -104], [s * 25, -82]]); sh(c, '#fff3d6'); }
  if (a === 'halo') { ell(c, 0, -99 + sw * .5, 17, 4.5); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); c.strokeStyle = ac; c.lineWidth = 3; c.stroke(); }
  if (a === 'goggles') { c.beginPath(); c.moveTo(-31, -70); c.quadraticCurveTo(0, -84, 31, -70); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); for (const s of [-1, 1]) { ell(c, s * 10, -78, 7.5, 6.5); sh(c, ac); } }
  if (a === 'leaf') { c.beginPath(); c.moveTo(0, -89); c.quadraticCurveTo(2, -98, 8, -102); c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke(); ell(c, 12 + sw * .4, -105, 9, 4.5, -.5); sh(c, '#7ad65a'); }
  if (a === 'headphones') { c.beginPath(); c.arc(0, -60, 33, PI * 1.08, PI * 1.92); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); for (const s of [-1, 1]) { rr(c, s * 31 - 5, -68, 10, 18, 4); sh(c, ac); } }
  if (a === 'tophat') { c.save(); c.translate(8, -88); c.rotate(.18); rr(c, -11, -24, 22, 22, 3); sh(c, ac); ell(c, 0, -1, 17, 4.5); sh(c, ac); c.restore(); }
  if (a === 'flower') { for (let i = 0; i < 5; i++) { ell(c, 21 + Math.cos(i * 1.257) * 5, -81 + Math.sin(i * 1.257) * 5, 4, 4); sh(c, ac, INK, 1.4); } ell(c, 21, -81, 2.6, 2.6); sh(c, '#ffd45e', null); }
  if (a === 'cap') { c.beginPath(); c.ellipse(0, -72, 31, 19, 0, PI, 0); c.closePath(); sh(c, ac); rr(c, 14, -75, 24, 6, 3); sh(c, ac); }
}
function weapon(c, L, t) {
  const w = L.weapon, tr = L.trim, wood = '#9a6a45';
  const stick = (y0, y1, col = wood, lw = 4) => { c.beginPath(); c.moveTo(0, y0); c.lineTo(0, y1); c.strokeStyle = INK; c.lineWidth = lw + 3; c.stroke(); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); };
  if (w === 'staff') { stick(10, -44); ell(c, 0, -50, 7, 7); sh(c, tr); }
  if (w === 'lantern') { stick(10, -42); c.beginPath(); c.moveTo(0, -42); c.lineTo(11, -42); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); const g = c.createRadialGradient(11, -31, 2, 11, -31, 22); g.addColorStop(0, 'rgba(255,240,150,.75)'); g.addColorStop(1, 'rgba(255,240,150,0)'); ell(c, 11, -31, 22, 22); c.fillStyle = g; c.fill(); rr(c, 4, -40, 14, 18, 5); sh(c, '#fff2a8'); }
  if (w === 'sword') { stick(8, -6, '#6b4a3a', 3); poly(c, [[-3.5, -8], [0, -50], [3.5, -8]]); sh(c, '#eef4ff'); rr(c, -9, -10, 18, 5, 2); sh(c, tr); }
  if (w === 'hammer') { stick(10, -40); rr(c, -14, -54, 28, 17, 5); sh(c, tr); }
  if (w === 'shield') { ell(c, 4, -2, 14, 16); sh(c, tr); ell(c, 4, -2, 7, 8); sh(c, L.outfit, INK, 1.6); }
  if (w === 'bow') { c.beginPath(); c.arc(-6, -12, 24, -PI * .42, PI * .42); c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.strokeStyle = tr; c.lineWidth = 4; c.stroke(); c.beginPath(); c.moveTo(4, -34); c.lineTo(4, 10); c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke(); }
  if (w === 'book') { rr(c, -14, -24, 28, 19, 2); sh(c, tr); rr(c, -11, -22, 22, 14, 1); sh(c, '#fffdf2', INK, 1.2); c.beginPath(); c.moveTo(0, -22); c.lineTo(0, -8); c.stroke(); }
  if (w === 'wand') { stick(8, -22, '#fff', 3); star(c, 0, -30, 9); sh(c, tr); }
  if (w === 'mic') { stick(8, -22, '#4a4a5a', 3.5); ell(c, 0, -29, 7, 8); sh(c, '#d6d6e6'); c.beginPath(); c.moveTo(-7, -27); c.lineTo(7, -27); c.strokeStyle = tr; c.lineWidth = 3; c.stroke(); }
  if (w === 'lute') { rr(c, -2.5, -44, 5, 34, 2); sh(c, wood); ell(c, 0, -4, 11, 13); sh(c, '#d99a52'); ell(c, 0, -5, 3.5, 3.5); sh(c, INK, null); }
  if (w === 'fan') { c.beginPath(); c.moveTo(0, 2); c.arc(0, 2, 28, -PI * .88, -PI * .12); c.closePath(); sh(c, tr); for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(0, 2); const a = -PI * .88 + i * PI * .19; c.lineTo(Math.cos(a) * 28, 2 + Math.sin(a) * 28); c.lineWidth = 1.2; c.stroke(); } }
  if (w === 'brush') { stick(10, -32); ell(c, 0, -40, 5.5, 10); sh(c, tr); }
  if (w === 'megaphone') { poly(c, [[-5, 2], [5, 2], [14, -32], [-14, -32]]); sh(c, tr); ell(c, 0, -32, 14, 5); sh(c, '#fff'); }
  if (w === 'daggers') { poly(c, [[-3, -2], [0, -30], [3, -2]]); sh(c, '#eef4ff'); rr(c, -6, -3, 12, 4, 2); sh(c, tr); }
  if (w === 'flag') { stick(10, -48); const f = Math.sin(t * 5) * 3; poly(c, [[1, -48], [26, -41 + f], [1, -32]]); sh(c, tr); }
}
/* p: {t, walk, atk(1→0), cast(1→0), face} — 원점은 발밑 */
function drawChibi(c, L, p) {
  c.save(); c.scale(p.face || 1, 1); c.lineJoin = 'round'; c.lineCap = 'round';
  const t = p.t || 0, bob = Math.sin(t * 3 + L.ph) * 1.3, wk = p.walk ? Math.sin(t * 14 + L.ph) : 0;
  const sw = Math.sin((1 - Math.min(1, p.atk || 0)) * PI) * (p.atk > 0 ? 1 : 0), cs = Math.sin((1 - Math.min(1, p.cast || 0)) * PI) * (p.cast > 0 ? 1 : 0);
  c.translate(sw * 9, -cs * 9 - Math.abs(wk) * 2.5); c.rotate(sw * .1);
  hairBack(c, L, t);
  for (const s of [-1, 1]) { const ly = s * wk > 0 ? -3.5 * Math.abs(wk) : 0; rr(c, s * 6.5 - 3.5, -14 + ly, 7, 12, 3); sh(c, L.skin); rr(c, s * 6.5 - 5, -4 + ly, 10.5, 5.5, 2.6); sh(c, shade(L.outfit, -.45)); }
  ell(c, -15, -27 + bob * .3, 4.5, 7.5, .5); sh(c, L.skin);
  const by = bob * .3; c.beginPath(); c.moveTo(-10, -38 + by); c.lineTo(10, -38 + by); c.quadraticCurveTo(18, -22, 17, -11); c.quadraticCurveTo(0, -6, -17, -11); c.quadraticCurveTo(-18, -22, -10, -38 + by); c.closePath(); sh(c, L.outfit);
  c.beginPath(); c.moveTo(-15.5, -14.5); c.quadraticCurveTo(0, -10, 15.5, -14.5); c.strokeStyle = L.trim; c.lineWidth = 3; c.stroke();
  ell(c, 0, -33.5 + by, 4.5, 3.2); sh(c, L.trim, INK, 1.5);
  c.save(); c.translate(0, bob); ell(c, 0, -60, 31, 28); sh(c, L.skin); face(c, L, p); bangs(c, L); accessory(c, L, t); c.restore();
  c.save(); c.translate(15, -28 + by); c.rotate(-.35 + sw * 1.5 - cs * 1.3 + (p.walk ? wk * .15 : 0)); c.translate(3, 8); weapon(c, L, t); ell(c, 0, 0, 5, 5.5); sh(c, L.skin); c.restore();
  c.restore();
}

/* 적: 왼쪽을 보는 모습으로 그린다. 원점은 발밑 */
function mobEyes(c, x, y, r, gap, angry) { for (const s of [-1, 1]) { ell(c, x + s * gap, y, r, r * 1.2); sh(c, '#fff', INK, 1.6); ell(c, x + s * gap - r * .35, y + 1, r * .5, r * .6); sh(c, INK, null); if (angry) { c.beginPath(); c.moveTo(x + s * gap - s * r, y - r * 1.9); c.lineTo(x + s * gap + s * r, y - r * 1.1); c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke(); } } }
function drawMob(c, kind, col, p) {
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  const t = p.t || 0, bob = Math.sin(t * 4 + (p.ph || 0)), sw = p.atk > 0 ? Math.sin((1 - p.atk) * PI) : 0, cs = p.cast > 0 ? Math.sin((1 - p.cast) * PI) : 0;
  c.translate(-sw * 10, -cs * 6);
  const dk = shade(col, -.35), lt = shade(col, .45);
  if (kind === 'dust') { const sq = 1 + bob * .04; c.scale(1 / sq, sq); for (const q of [[-17, -14, 12], [16, -15, 12], [-10, -32, 13], [11, -33, 12], [0, -20, 20]]) { ell(c, q[0], q[1], q[2], q[2]); sh(c, col); } ell(c, 0, -20, 19, 17); sh(c, col, null); mobEyes(c, -3, -24, 4.6, 8, true); c.beginPath(); c.arc(-3, -11, 4, PI * 1.1, PI * 1.9); c.stroke(); }
  if (kind === 'bat') { const y = -46 + bob * 4, f = Math.sin(t * 16) * 9; for (const s of [-1, 1]) { poly(c, [[s * 8, y], [s * 34, y - 14 + f], [s * 28, y + 2], [s * 36, y + 8 - f * .3], [s * 10, y + 9]]); sh(c, lt); } ell(c, 0, y + 2, 12, 12); sh(c, col); for (const s of [-1, 1]) { poly(c, [[s * 4, y - 8], [s * 10, y - 19], [s * 12, y - 6]]); sh(c, col); } mobEyes(c, -2, y, 3.4, 5, true); }
  if (kind === 'tin') { for (const s of [-1, 1]) { rr(c, s * 7 - 4, -12 + (p.walk ? Math.sin(t * 12) * s * 2 : 0), 8, 12, 2); sh(c, '#8f9bb3'); } rr(c, -15, -44, 30, 34, 6); sh(c, '#c3cee0'); rr(c, -15, -30, 30, 6, 0); sh(c, col, INK, 1.6); c.beginPath(); c.ellipse(0, -44, 15, 14, 0, PI, 0); c.closePath(); sh(c, '#aab6cc'); ell(c, 0, -60, 4, 7); sh(c, col); rr(c, -11, -46, 22, 6, 3); sh(c, INK, null); for (const s of [-1, 1]) { ell(c, s * 5 - 1, -43, 2, 2); sh(c, '#ffe066', null); } rr(c, -27, -40, 13, 26, 4); sh(c, col); }
  if (kind === 'ghost') { const y = bob * 3; c.globalAlpha *= .92; c.beginPath(); c.moveTo(-18, -8 + y); c.quadraticCurveTo(-22, -62 + y, 0, -62 + y); c.quadraticCurveTo(22, -62 + y, 18, -8 + y); for (const x of [10, 2, -6, -14]) c.quadraticCurveTo(x + 4, -16 + y, x, -8 + y); c.closePath(); sh(c, lt); mobEyes(c, -3, -42 + y, 4, 7, false); const g = c.createRadialGradient(-22, -30 + y, 1, -22, -30 + y, 18); g.addColorStop(0, shade(col, .2)); g.addColorStop(1, 'rgba(255,255,255,0)'); ell(c, -22, -30 + y, 18, 18); c.fillStyle = g; c.fill(); ell(c, -22, -30 + y, 5, 5); sh(c, col); }
  if (kind === 'gear') { for (const s of [-1, 1]) { c.save(); c.translate(s * 30, -22); c.rotate(t * 2 * s); star(c, 0, 0, 17, 8, .72); sh(c, '#aab6cc'); ell(c, 0, 0, 5, 5); sh(c, dk); c.restore(); } rr(c, -28, -60, 56, 56, 8); sh(c, '#d99a52'); rr(c, -28, -60, 56, 12, [8, 8, 0, 0]); sh(c, col); for (const s of [-1, 1]) { ell(c, s * 11 - 2, -34, 7, 7); sh(c, '#fff'); ell(c, s * 11 - 4, -34, 3, 3); sh(c, INK, null); c.beginPath(); c.moveTo(s * 11 - 2 - s * 8, -46); c.lineTo(s * 11 - 2 + s * 7, -41); c.lineWidth = 3; c.stroke(); } rr(c, -15, -22, 28, 10, 3); sh(c, INK, null); for (let i = 0; i < 4; i++) { rr(c, -13 + i * 7, -20, 4, 6, 1); sh(c, '#fff', null); } }
  if (kind === 'book') { const o = 6 + bob * 3 + cs * 10; c.translate(0, -8 + bob * 2); poly(c, [[0, -8], [-38, -14 - o], [-38, -56 - o], [0, -50]]); sh(c, col); poly(c, [[0, -8], [38, -14 - o], [38, -56 - o], [0, -50]]); sh(c, dk); poly(c, [[0, -11], [-33, -17 - o], [-33, -52 - o], [0, -47]]); sh(c, '#fffdf2', INK, 1.4); poly(c, [[0, -11], [33, -17 - o], [33, -52 - o], [0, -47]]); sh(c, '#f2ecd6', INK, 1.4); mobEyes(c, -16, -38 - o * .6, 5, 7, true); rr(c, -4, -12, 8, 22, 3); sh(c, '#ff5d7d'); }
  if (kind === 'mask') { poly(c, [[0, -70], [30, -4], [14, 0], [0, -6], [-14, 0], [-30, -4]]); sh(c, '#2a2147'); c.save(); c.translate(-2, -56 + bob * 2); ell(c, 0, 0, 17, 21); sh(c, '#fffdf2'); c.beginPath(); c.arc(-7, -3, 4.5, 0, PI); c.lineWidth = 2.6; c.stroke(); c.beginPath(); c.arc(7, -3, 4.5, PI, 0); c.stroke(); c.beginPath(); c.arc(0, 6, 8, PI * .1, PI * .9); c.stroke(); ell(c, -10, 5, 3.5, 2.2); sh(c, col, null); c.restore(); for (let i = 0; i < 3; i++) { const a = t * 1.4 + i * 2.1; c.save(); c.translate(Math.cos(a) * 34, -44 + Math.sin(a) * 14); ell(c, 0, 0, 6, 8); sh(c, i % 2 ? col : lt, INK, 1.6); c.restore(); } }
  if (kind === 'twins') { for (const s of [-1, 1]) { const y = Math.sin(t * 4 + s) * 2.5; c.save(); c.translate(s * 15, y); ell(c, 0, -24, 21, 24); sh(c, s < 0 ? col : '#ff8ab0'); mobEyes(c, -2, -30, 4, 7, s > 0); c.beginPath(); if (s < 0) c.arc(-2, -18, 5, PI * .1, PI * .9); else c.arc(-2, -13, 5, PI * 1.1, PI * 1.9); c.stroke(); poly(c, [[-6, -46], [0, -58], [6, -46]]); sh(c, '#ffd45e'); c.restore(); } }
  if (kind === 'dragon') { ell(c, 12, -22, 26, 22); sh(c, '#3a2238'); for (const s of [-1, 1]) { poly(c, [[14, -34], [34 + s * 6, -62 + Math.sin(t * 5) * 6], [40, -30]]); sh(c, dk); } c.save(); c.translate(-12, -44 + bob * 2); ell(c, 0, 0, 22, 17); sh(c, '#4a2f4a'); poly(c, [[2, -14], [10, -32], [14, -12]]); sh(c, '#fff3d6'); poly(c, [[-10, -13], [-6, -28], [0, -14]]); sh(c, '#fff3d6'); ell(c, -8, -3, 5, 4); sh(c, col, null); ell(c, -9, -3, 1.6, 3.4); sh(c, INK, null); rr(c, -24, 2, 20, 8, 4); sh(c, '#4a2f4a'); if (cs > 0) { const g = c.createRadialGradient(-34, 6, 2, -34, 6, 30 * cs); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ell(c, -34, 6, 30, 22); c.fillStyle = g; c.fill(); } c.restore(); }
  if (kind === 'critic') { for (const s of [-1, 1]) { rr(c, s * 10 - 5, -10, 10, 10, 3); sh(c, INK); } ell(c, 0, -30, 27, 25); sh(c, '#2a2147'); poly(c, [[-6, -52], [0, -30], [6, -52]]); sh(c, '#fffdf2'); ell(c, 0, -44, 3.5, 3); sh(c, col); c.save(); c.translate(0, bob); ell(c, 0, -62, 17, 15); sh(c, '#f2d8c4'); rr(c, -13, -92, 26, 20, 2); sh(c, INK); rr(c, -19, -75, 38, 5, 2); sh(c, INK); rr(c, -13, -79, 26, 4, 0); sh(c, col, null); ell(c, -7, -63, 5.5, 5.5); sh(c, 'rgba(180,230,255,.6)', '#ffd45e', 2); ell(c, -8, -63, 1.8, 1.8); sh(c, INK, null); c.beginPath(); c.moveTo(3, -65); c.lineTo(9, -63); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.moveTo(-12, -54); c.quadraticCurveTo(-3, -50, 0, -55); c.quadraticCurveTo(3, -50, 12, -54); c.lineWidth = 3; c.stroke(); c.restore(); c.save(); c.translate(-26, -34); c.rotate(-.5 - sw * 1.2); poly(c, [[0, 6], [-5, -34], [0, -44], [6, -32]]); sh(c, '#fffdf2'); c.restore(); }
  c.restore();
}

/* 배경: 막마다 다른 무대 */
function drawBg(c, act, scroll, t, W, H) {
  const A = ACTS[act], g = c.createLinearGradient(0, 0, 0, H * .72); g.addColorStop(0, A.sky[0]); g.addColorStop(1, A.sky[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const fy = H * .64, far = shade(A.sky[1], -.18), near = shade(A.sky[1], -.38);
  const tile = (speed, w, fn) => { const off = -((scroll * speed) % w); for (let x = off - w; x < W + w; x += w) fn(x); };
  c.fillStyle = far;
  if (A.deco === 'forest') tile(.15, 150, x => { c.beginPath(); c.moveTo(x, fy); c.lineTo(x + 45, fy - 150); c.lineTo(x + 90, fy); c.fill(); c.beginPath(); c.moveTo(x + 70, fy); c.lineTo(x + 110, fy - 105); c.lineTo(x + 150, fy); c.fill(); });
  else if (A.deco === 'ball' || A.deco === 'gala') tile(.15, 190, x => { c.fillRect(x + 20, fy - 190, 26, 190); c.beginPath(); c.arc(x + 115, fy - 110, 62, PI, 0); c.fill(); c.fillRect(x + 53, fy - 110, 124, 110); });
  else if (A.deco === 'snow') tile(.15, 230, x => { c.beginPath(); c.moveTo(x, fy); c.lineTo(x + 115, fy - 170); c.lineTo(x + 230, fy); c.fill(); });
  else if (A.deco === 'dark') tile(.15, 170, x => { c.fillRect(x + 30, fy - 210, 14, 210); c.fillRect(x + 110, fy - 160, 10, 160); });
  else tile(.15, 210, x => { c.fillRect(x + 20, fy - 150, 110, 150); c.fillStyle = A.sky[0]; c.fillRect(x + 32, fy - 138, 38, 50); c.fillRect(x + 80, fy - 138, 38, 50); c.fillStyle = far; });
  c.fillStyle = near; tile(.4, 260, x => { ell(c, x + 80, fy + 6, 110, 34); c.fill(); ell(c, x + 210, fy + 10, 80, 22); c.fill(); });
  // 반짝이·눈
  for (let i = 0; i < 26; i++) { const px = ((i * 137.5 - scroll * (.2 + (i % 5) * .05) + t * (A.deco === 'snow' ? 6 : 3) * (i % 3 + 1)) % (W + 40) + W + 40) % (W + 40) - 20, py = (i * 71 + (A.deco === 'snow' ? t * 26 * (1 + i % 3 * .3) : Math.sin(t + i) * 8)) % (fy - 10); c.globalAlpha = .25 + .35 * Math.abs(Math.sin(t * 1.5 + i)); ell(c, px, py, 2 + i % 3, 2 + i % 3); c.fillStyle = A.deco === 'dark' ? '#ff8a6b' : '#fff'; c.fill(); }
  c.globalAlpha = 1;
  // 무대 바닥
  const fg = c.createLinearGradient(0, fy, 0, H); fg.addColorStop(0, shade(A.floor, .12)); fg.addColorStop(1, shade(A.floor, -.3)); c.fillStyle = fg; c.fillRect(0, fy, W, H - fy);
  c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 2; const off = -(scroll % 120);
  for (let x = off - 240; x < W + 240; x += 120) { c.beginPath(); c.moveTo(W / 2 + (x - W / 2) * .78, fy); c.lineTo(x, H); c.stroke(); }
  c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, fy, W, 4);
  // 조명
  for (const s of [.22, .78]) { const lg = c.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, 'rgba(255,250,210,.26)'); lg.addColorStop(1, 'rgba(255,250,210,0)'); c.fillStyle = lg; c.beginPath(); c.moveTo(W * s - 14, 0); c.lineTo(W * s + 14, 0); c.lineTo(W * s + 190 + Math.sin(t * .6 + s * 9) * 40, H); c.lineTo(W * s - 190 + Math.sin(t * .6 + s * 9) * 40, H); c.fill(); }
  // 막(커튼)
  for (const s of [0, 1]) { c.save(); if (s) { c.translate(W, 0); c.scale(-1, 1); } const cg = c.createLinearGradient(0, 0, 70, 0); cg.addColorStop(0, '#7a1f4a'); cg.addColorStop(.5, '#c2376b'); cg.addColorStop(1, '#8a2452'); c.fillStyle = cg; c.beginPath(); c.moveTo(0, 0); c.lineTo(74, 0); c.quadraticCurveTo(58, H * .5, 30, H * .78); c.lineTo(0, H * .86); c.fill(); c.restore(); }
  c.fillStyle = '#8a2452'; c.fillRect(0, 0, W, 16); for (let x = 0; x < W; x += 50) { c.beginPath(); c.arc(x + 25, 16, 25, 0, PI); c.fillStyle = (x / 50) % 2 ? '#a82e60' : '#c2376b'; c.fill(); }
}

/* DOM에서 쓰는 초상화: 한 번 그려 dataURL로 캐시 */
const ART_CACHE = {};
function artURL(key, w, h, draw) {
  const k = key + w + 'x' + h; if (ART_CACHE[k]) return ART_CACHE[k];
  const cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; const c = cv.getContext('2d'); c.scale(2, 2); draw(c);
  return ART_CACHE[k] = cv.toDataURL();
}
function faceURL(id) { const L = CHARS[id].look; return artURL('f' + id, 72, 72, c => { c.translate(36, 93); c.scale(.8, .8); drawChibi(c, L, { t: 0 }); }); }
function bodyURL(id) { const L = CHARS[id].look; return artURL('b' + id, 150, 170, c => { c.translate(72, 158); c.scale(1.22, 1.22); drawChibi(c, L, { t: .4 }); }); }
function mobURL(kind, col, big) { return artURL('m' + kind + col, big ? 150 : 72, big ? 150 : 72, c => { c.translate(big ? 78 : 38, big ? 138 : 66); const s = big ? 1.5 : .9; c.scale(s, s); drawMob(c, kind, col, { t: .3 }); }); }

// Remote artwork uses original canvas as a loading/error fallback.
const portImages = new Map();
function portImage(url){if(!url)return null;if(!portImages.has(url)){const img=new Image();img.src=url;portImages.set(url,img);}const img=portImages.get(url);return img.complete&&img.naturalWidth?img:null;}
const fallbackChibi=drawChibi;drawChibi=function(c,L,p){const def=Object.values(CHARS).find(x=>x.look===L),im=portImage(def?.portrait);if(!im)return fallbackChibi(c,L,p);c.save();c.translate(0,-Math.abs(Math.sin((p.t||0)*8))*2);const z=Math.min(92/im.naturalWidth,105/im.naturalHeight),w=im.naturalWidth*z,h=im.naturalHeight*z;c.drawImage(im,-w/2,-h,w,h);c.restore();};
const fallbackBg=drawBg;drawBg=function(c,act,scroll,t,W,H){fallbackBg(c,act,scroll,t,W,H);const im=portImage(PORT_MAPS[act]?.url);if(im){const z=Math.max(W/im.naturalWidth,H/im.naturalHeight);c.drawImage(im,(W-im.naturalWidth*z)/2,(H-im.naturalHeight*z)/2,im.naturalWidth*z,im.naturalHeight*z);}};
const fallbackFace=faceURL,fallbackBody=bodyURL;faceURL=id=>CHARS[id].portrait||fallbackFace(id);bodyURL=id=>CHARS[id].portrait||fallbackBody(id);
