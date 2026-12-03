/* ───────── 전투 화면: 캔버스 렌더링 + 초상화 조작 ───────── */
const BW = 1000, BH = 470, STEP = 1 / 30;
let CUR = null;

function startBattle(node, star) {
  const r = rng((G.seed ^ (G.act * 977 + G.col * 131 + G.stats.battles * 17 + G.lives * 7919)) >>> 0);
  const enc = buildEncounter(G.act, node.type, node.temper, star, r, G.party);
  const b = new Battle({ allies: partyUnits(G.party), waves: enc.waves, auto: OPT.auto, act: G.act, seed: r() * 1e9 | 0 });
  CUR = { b, node, star, enc, parts: [], shake: 0, flash: 0, T: 0, paused: false, endT: 0, banner: null, last: 0, acc: 0, sfxT: 0 };
  if (enc.boss) CUR.banner = { text: enc.boss.name, sub: enc.boss.quip, T: 2.2, boss: true };
  const lead = CHARS[G.lead];
  $('#screen').innerHTML = `<section class="battle">
    <div class="bhud">
      <div class="bwave"><b>${ACTS[G.act].name}</b><span id="bwave">${NODE[node.type]}${node.type === 'boss' ? ' ' + '★'.repeat(star + 1) : ''}</span></div>
      <div class="btime"><i id="btimebar"></i><span id="btime">90</span></div>
      <div class="bbtn">
        <button class="mini ${OPT.auto ? 'on' : ''}" data-a="bAuto" id="bauto" title="고학년 스킬 자동 사용">AUTO</button>
        <button class="mini" data-a="bSpeed" id="bspeed">×${OPT.speed}</button>
        <button class="mini" data-a="bPause" id="bpause">Ⅱ</button>
      </div>
    </div>
    <div class="stagewrap"><canvas id="cv" width="1000" height="470" aria-label="전투 화면"></canvas></div>
    <div class="pbar" id="pbar">${b.allies.map((u, i) => `<button class="pt" data-a="bUlt" data-i="${i}" style="--c:${TEMPERS[u.temper].color}">
        <span class="ptimg"><img src="${faceURL(u.id)}" alt=""><i class="cd"></i><em class="rdy">고학년 스킬</em></span>
        <span class="ptname">${u.name}${i === 0 ? '<s>주연</s>' : ''}</span>
        <span class="bar hp"><i></i></span><span class="bar sp"><i></i></span>
      </button>`).join('')}</div>
    <p class="bhint">${OPT.auto ? 'AUTO: 고학년 스킬를 자동으로 써요. 직접 쓰고 싶으면 AUTO를 끄세요.' : `초상화에 불이 들어오면 눌러서 <b>고학년 스킬</b>를 쓰세요. ${lead.name}의 SP가 차면 <b>${lead.adlib.name}</b>은 알아서 나가요.`}</p>
  </section>`;
  CUR.cv = $('#cv'); CUR.ctx = CUR.cv.getContext('2d'); CUR.pts = [...document.querySelectorAll('.pt')];
  requestAnimationFrame(battleLoop);
}
ACT.bAuto = () => { OPT.auto = !OPT.auto; CUR.b.auto = OPT.auto; $('#bauto').classList.toggle('on', OPT.auto); saveOpt(); };
ACT.bSpeed = () => { OPT.speed = OPT.speed % 3 + 1; $('#bspeed').textContent = '×' + OPT.speed; saveOpt(); };
ACT.bPause = () => { CUR.paused = !CUR.paused; $('#bpause').textContent = CUR.paused ? '▶' : 'Ⅱ'; };
ACT.bUlt = d => { const u = CUR.b.allies[+d.i]; if (u && u.alive && u.ultT <= 0) u.ultQ = true; };
document.addEventListener('keydown', e => { if (!CUR || CUR.dead) return; const n = +e.key; if (n >= 1 && n <= 6) ACT.bUlt({ i: n - 1 }); if (e.key === ' ') { e.preventDefault(); ACT.bPause(); } });

function part(p) { CUR.parts.push(Object.assign({ t: 0, life: .8, vx: 0, vy: 0, size: 16 }, p)); }
function unitTop(u) { return u.y - (u.side ? (u.def.scale ? 78 * u.def.scale : 66) : 116); }
function consume(b) {
  for (const e of b.ev) {
    const u = e.u;
    switch (e.t) {
      case 'num': {
        const ally = u.side === 0, dot = e.kind === 'dot';
        part({ k: 'num', x: u.x + (Math.random() - .5) * 30, y: unitTop(u) + 10 + Math.random() * 16, vy: -46, text: Math.round(e.v) + (e.crit ? '!' : ''), color: ally ? '#ff8a8a' : dot ? '#d9b3ff' : e.aff > 1 ? '#ffd45e' : e.aff < 1 ? '#a9bbdc' : '#ffffff', size: dot ? 13 : e.crit || e.big ? 26 : 18, life: .75 });
        if (e.kind === 'skill') part({ k: 'ring', x: u.x, y: u.y - 36, color: TEMPERS[e.src.temper].color, size: e.big ? 54 : 34, life: .35 });
        if (!dot && CUR.T - CUR.sfxT > .07) { CUR.sfxT = CUR.T; sfx(e.crit ? 'crit' : 'hit'); }
        if (e.big) CUR.shake = Math.max(CUR.shake, .25);
        break;
      }
      case 'proj': part({ k: 'orb', x: u.x + (u.side ? -20 : 20), y: u.y - 48, x1: e.tg.x, y1: e.tg.y - 36, color: TEMPERS[u.temper].color, life: .16 }); break;
      case 'cast': part({ k: 'say', u, text: e.name, color: e.ult ? '#ffd45e' : '#fff', life: 1.15, big: e.ult }); sfx(e.ult ? 'ult' : 'cast'); if (e.ult) CUR.flash = .5; break;
      case 'proc': part({ k: 'num', x: u.x, y: unitTop(u) - 6, vy: -24, text: e.name, color: '#fff3a8', size: 13, life: .7 }); break;
      case 'say': part({ k: 'say', u, text: e.text, color: '#ff8a8a', life: 1.8, big: true }); break;
      case 'heal': part({ k: 'num', x: u.x, y: unitTop(u) + 24, vy: -34, text: '+' + Math.round(e.v), color: '#7dffb0', size: 15, life: .8 }); break;
      case 'shield': part({ k: 'ring', x: u.x, y: u.y - 44, color: '#bfe6ff', size: 46, life: .45 }); break;
      case 'buff': part({ k: 'num', x: u.x + 16, y: unitTop(u) + 30, vy: -30, text: '▲', color: '#7dffb0', size: 14, life: .6 }); break;
      case 'debuff': part({ k: 'num', x: u.x + 16, y: unitTop(u) + 16, vy: 26, text: '▼', color: '#ff8a8a', size: 14, life: .6 }); break;
      case 'sp': part({ k: 'num', x: u.x - 14, y: unitTop(u) + 30, vy: -30, text: 'SP', color: '#7ad7ff', size: 12, life: .6 }); break;
      case 'die': for (let i = 0; i < 9; i++) part({ k: 'dot', x: u.x, y: u.y - 30, vx: (Math.random() - .5) * 220, vy: -Math.random() * 200, color: u.side ? TEMPERS[u.temper].color : '#fff', size: 5 + Math.random() * 5, life: .6 }); break;
      case 'wave': if (e.of > 1 && !(CUR.banner && CUR.banner.boss)) CUR.banner = { text: `WAVE ${e.n} / ${e.of}`, T: 1.1 }; break;
    }
  }
  b.ev.length = 0;
}

function battleLoop(ts) {
  const S = CUR; if (!S || S.dead) return;
  const dt = Math.min(.05, (ts - (S.last || ts)) / 1000); S.last = ts; const b = S.b;
  if (!S.paused) {
    if (b.cut) { b.cut.T -= dt * (OPT.speed > 2 ? 2 : 1.25); if (b.cut.T <= 0) b.resolveCut(); }
    else if (!b.over) { S.acc += dt * OPT.speed; let n = 0; while (S.acc >= STEP && n++ < 8) { b.step(STEP); S.acc -= STEP; consume(b); if (b.cut || b.over) break; } }
    const adt = dt * (b.cut ? .25 : OPT.speed); S.T += adt;
    for (const u of [...b.allies, ...b.enemies]) { u.a.atk = Math.max(0, u.a.atk - adt * 4); u.a.cast = Math.max(0, u.a.cast - adt * 1.8); u.a.hit = Math.max(0, u.a.hit - adt * 5); if (!u.alive) u.a.die = Math.min(1, u.a.die + adt * 2.2); }
    for (let i = S.parts.length - 1; i >= 0; i--) { const p = S.parts[i]; p.t += adt; p.x += p.vx * adt; p.y += p.vy * adt; if (p.k === 'dot') p.vy += 500 * adt; if (p.t >= p.life) S.parts.splice(i, 1); }
    S.shake = Math.max(0, S.shake - dt); S.flash = Math.max(0, S.flash - dt * 2); if (S.banner) { S.banner.T -= dt; if (S.banner.T <= 0) S.banner = null; }
  }
  drawBattle(S); syncHud(S);
  if (b.over) { S.endT += dt; if (S.endT > (b.over === 'win' ? 1.1 : .9)) { S.dead = true; sfx(b.over === 'win' ? 'win' : 'lose'); return battleEnd(S); } }
  requestAnimationFrame(battleLoop);
}
function syncHud(S) {
  const b = S.b, left = Math.max(0, b.limit - b.t);
  $('#btime').textContent = Math.ceil(left); const tb = $('#btimebar'); tb.style.width = (left / b.limit * 100) + '%'; tb.classList.toggle('low', left < 20);
  b.allies.forEach((u, i) => {
    const el = S.pts[i], rdy = u.alive && u.ultT <= 0;
    el.classList.toggle('ready', rdy && !u.ultQ); el.classList.toggle('queued', rdy && u.ultQ); el.classList.toggle('dead', !u.alive);
    el.style.setProperty('--hp', (u.hp / u.maxHp * 100) + '%'); el.style.setProperty('--sp', (u.sp / u.spMax * 100) + '%'); el.style.setProperty('--cd', (Math.max(0, u.ultT) / u.def.ultCd * 360) + 'deg');
  });
}

function drawUnit(c, u, S) {
  if (u.a.die >= 1) return;
  const ally = u.side === 0, sc = ally ? .95 : (u.def.scale || 1), col = TEMPERS[u.temper].color;
  c.save(); c.translate(u.x, u.y);
  c.globalAlpha = (1 - u.a.die) * .5; ell(c, 0, 2, 30 * (ally ? 1 : sc), 9 * (ally ? 1 : Math.sqrt(sc))); c.fillStyle = col; c.fill(); c.globalAlpha = 1 - u.a.die;
  c.save(); c.translate((u.a.hit > .5 ? (ally ? -4 : 4) : 0), u.a.die * 14); c.scale(sc, sc);
  if (u.a.hit > .45) c.filter = 'brightness(1.7)';
  if (u.stun > 0) c.rotate(Math.sin(S.T * 20) * .04);
  const pose = { t: S.T, walk: u.walk && u.alive, atk: u.a.atk, cast: u.a.cast, face: 1, ph: u.uid };
  if (ally) drawChibi(c, u.def.look, pose); else drawMob(c, u.def.kind, col, pose);
  c.restore();
  if (u.shield > 0) { ell(c, 0, -46 * sc, 44 * sc, 54 * sc); c.fillStyle = 'rgba(190,230,255,.22)'; c.fill(); c.strokeStyle = 'rgba(210,240,255,.85)'; c.lineWidth = 2.5; c.stroke(); }
  if (u.alive && !u.boss) {
    const w = 52, y = unitTop(u) - u.y - 8;
    rr(c, -w / 2 - 2, y - 2, w + 4, ally ? 14 : 10, 5); c.fillStyle = 'rgba(30,20,50,.75)'; c.fill();
    rr(c, -w / 2, y, w * u.hp / u.maxHp, 6, 3); c.fillStyle = ally ? '#6dff9a' : '#ff6b7d'; c.fill();
    if (u.shield > 0) { rr(c, -w / 2, y, w * Math.min(1, u.shield / u.maxHp), 6, 3); c.fillStyle = 'rgba(230,245,255,.9)'; c.fill(); }
    if (ally) { rr(c, -w / 2, y + 7, w * u.sp / u.spMax, 3, 1.5); c.fillStyle = '#5cc8ff'; c.fill(); }
    ell(c, -w / 2 - 8, y + 3, 5, 5); sh(c, col, 'rgba(30,20,50,.8)', 2);
    if (u.stun > 0) for (let i = 0; i < 3; i++) { const a = S.T * 6 + i * 2.1; star(c, Math.cos(a) * 16, y - 12 + Math.sin(a) * 4, 5); c.fillStyle = '#ffe066'; c.fill(); }
  }
  c.restore();
}
function drawBattle(S) {
  const cv = S.cv, c = S.ctx, b = S.b, dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr) || 1000;
  if (cv.width !== w) { cv.width = w; cv.height = Math.round(w * BH / BW); }
  const k = cv.width / BW; c.setTransform(k, 0, 0, k, 0, 0); c.textAlign = 'center'; c.lineJoin = 'round';
  c.save(); if (S.shake > 0) c.translate((Math.random() - .5) * 14 * S.shake * 4, (Math.random() - .5) * 10 * S.shake * 4);
  drawBg(c, b.act, b.scroll, S.T, BW, BH);
  const units = [...b.enemies, ...b.allies].sort((a, z) => a.y - z.y);
  if (b.cut) { c.fillStyle = 'rgba(20,12,40,.55)'; c.fillRect(0, 0, BW, BH); }
  for (const u of units) drawUnit(c, u, S);
  for (const p of S.parts) {
    const q = p.t / p.life; c.globalAlpha = Math.max(0, 1 - q * q);
    if (p.k === 'num') { c.font = `${p.size * (1 + Math.max(0, .25 - p.t) * 2)}px Jua, sans-serif`; c.lineWidth = 4; c.strokeStyle = 'rgba(30,20,50,.85)'; c.strokeText(p.text, p.x, p.y); c.fillStyle = p.color; c.fillText(p.text, p.x, p.y); }
    else if (p.k === 'orb') { const x = p.x + (p.x1 - p.x) * q, y = p.y + (p.y1 - p.y) * q - Math.sin(q * PI) * 18; c.globalAlpha = 1; ell(c, x, y, 7, 7); sh(c, p.color, '#fff', 2); }
    else if (p.k === 'ring') { ell(c, p.x, p.y, p.size * (.3 + q), p.size * (.3 + q)); c.strokeStyle = p.color; c.lineWidth = 6 * (1 - q); c.stroke(); }
    else if (p.k === 'dot') { ell(c, p.x, p.y, p.size * (1 - q), p.size * (1 - q)); c.fillStyle = p.color; c.fill(); }
    else if (p.k === 'say' && p.u.a.die < 1) { const y = unitTop(p.u) - 26 - Math.min(1, p.t * 6) * 8; c.font = `${p.big ? 19 : 15}px Jua, sans-serif`; const tw = c.measureText(p.text).width + 20; rr(c, p.u.x - tw / 2, y - 18, tw, 26, 13); c.fillStyle = 'rgba(30,20,50,.88)'; c.fill(); c.fillStyle = p.color; c.fillText(p.text, p.u.x, y + 1); }
  }
  c.globalAlpha = 1;
  const boss = b.enemies.find(u => u.boss);
  if (boss) { const w2 = 460, x = (BW - w2) / 2, y = 34; rr(c, x - 4, y - 4, w2 + 8, 22, 11); c.fillStyle = 'rgba(30,20,50,.8)'; c.fill(); if (boss.hp > 0) { rr(c, x, y, w2 * boss.hp / boss.maxHp, 14, 7); c.fillStyle = TEMPERS[boss.temper].color; c.fill(); } if (boss.shield > 0) { rr(c, x, y, w2 * Math.min(1, boss.shield / boss.maxHp), 14, 7); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill(); } c.font = '17px Jua, sans-serif'; c.lineWidth = 4; c.strokeStyle = 'rgba(30,20,50,.85)'; const nm = `${boss.name} · ${TEMPERS[boss.temper].name}`; c.strokeText(nm, BW / 2, y + 40); c.fillStyle = '#fff'; c.fillText(nm, BW / 2, y + 40); }
  c.restore();
  if (S.flash > 0) { c.fillStyle = `rgba(255,255,255,${S.flash * .5})`; c.fillRect(0, 0, BW, BH); }
  if (S.banner) { const B = S.banner, a = Math.min(1, B.T * 3, (B.boss ? 2.2 : 1.1) - B.T > .0 ? ((B.boss ? 2.2 : 1.1) - B.T) * 5 : 0); c.globalAlpha = a; c.fillStyle = 'rgba(30,20,50,.82)'; c.fillRect(0, BH * .36, BW, B.sub ? 110 : 70); c.fillStyle = B.boss ? '#ff8a8a' : '#ffd45e'; c.font = `${B.boss ? 44 : 38}px Jua, sans-serif`; c.fillText(B.text, BW / 2, BH * .36 + 50); if (B.sub) { c.fillStyle = '#fff'; c.font = '20px "Gowun Dodum", sans-serif'; c.fillText('“' + B.sub + '”', BW / 2, BH * .36 + 88); } c.globalAlpha = 1; }
  if (b.cut) drawCut(c, b.cut, S);
  if (b.over) { c.globalAlpha = Math.min(1, S.endT * 2); c.fillStyle = 'rgba(30,20,50,.6)'; c.fillRect(0, 0, BW, BH); c.font = '72px Jua, sans-serif'; c.lineWidth = 8; c.strokeStyle = INK; const tx = b.over === 'win' ? '무대 성공!' : b.why === 'time' ? '시간 초과…' : '리허설 중단…'; c.strokeText(tx, BW / 2, BH / 2 + 20); c.fillStyle = b.over === 'win' ? '#ffd45e' : '#c9c2e6'; c.fillText(tx, BW / 2, BH / 2 + 20); c.globalAlpha = 1; }
  if (S.paused) { c.fillStyle = 'rgba(30,20,50,.5)'; c.fillRect(0, 0, BW, BH); c.fillStyle = '#fff'; c.font = '44px Jua, sans-serif'; c.fillText('일시 정지', BW / 2, BH / 2); }
}
function drawCut(c, cut, S) {
  const q = 1 - cut.T, inn = Math.min(1, q * 5), out = Math.max(0, (q - .82) * 5.5), col = TEMPERS[cut.u.temper].color, e = 1 - Math.pow(1 - inn, 3);
  c.save(); c.globalAlpha = 1 - out;
  c.save(); c.translate(0, BH * .5); c.rotate(-.07); c.fillStyle = INK; c.fillRect(-60, -98 * e, BW + 120, 196 * e); c.fillStyle = col; c.fillRect(-60, -88 * e, BW + 120, 176 * e);
  c.fillStyle = 'rgba(255,255,255,.22)'; for (let i = 0; i < 9; i++) { const x = ((i * 173 - S.T * 2600) % (BW + 300) + BW + 300) % (BW + 300) - 150; c.fillRect(x, -80 + i * 19, 150, 5); }
  c.restore();
  c.save(); c.beginPath(); c.rect(0, 0, BW, BH); c.clip(); c.translate(-260 + 500 * e + q * 40, BH * .5 + 250); c.scale(3.6, 3.6); drawChibi(c, cut.u.def.look, { t: S.T, cast: .5 }); c.restore();
  c.textAlign = 'left'; const x = BW - 520 * e - q * 30;
  c.font = '24px Jua, sans-serif'; c.lineWidth = 6; c.strokeStyle = INK; c.strokeText(`${cut.u.name} · 고학년 스킬`, x, BH * .5 - 30); c.fillStyle = '#fff'; c.fillText(`${cut.u.name} · 고학년 스킬`, x, BH * .5 - 30);
  c.font = '58px Jua, sans-serif'; c.lineWidth = 9; c.strokeText(cut.name, x, BH * .5 + 34); c.fillStyle = '#fff8d6'; c.fillText(cut.name, x, BH * .5 + 34);
  c.textAlign = 'center'; c.restore();
}
