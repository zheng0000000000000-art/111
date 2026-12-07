/* 화면: 회차 고르기 → 두 덱으로 차례로 전투 → 결과 비교 */
const LIMIT = 60;
const $ = (s, el = document) => el.querySelector(s);
const fmt = n => Math.round(n).toLocaleString('ko-KR');
const pct = (a, b) => { const d = Math.round((b / a - 1) * 100); return (d >= 0 ? '+' : '') + d + '%'; };
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const INFO = {
  engine: { what: '엔진은 덱의 특색을 정하는 사도다.', how: '같은 에르핀(왕도)를 맞지 않는 동료와 세웠을 때와, 맞는 파츠와 세웠을 때를 비교한다.', boss: '제한 시간 60초 동안 낸 피해를 겨룬다.' },
  part: { what: '파츠는 엔진이 있는 덱의 한 자리에 서는 사도다.', how: '아이리스는 에르핀(왕도) 덱에서 뮤트의 자리에 선다. 그 자리만 바꾼 두 덱으로 같은 보스와 싸운다.', boss: '제한 시간 60초 동안 낸 피해를 겨룬다.' },
  snipe: { what: '저격은 특정 콘텐츠나 보스의 패턴 때문에 꺼내는 사도다.', how: '이 보스는 주기적으로 기를 모은다. 5초 안에 38타를 맞히면 끊기고, 보스가 잠시 멈추며 받는 피해가 늘어난다. 끊지 못하면 보스가 전체 공격을 하고 받는 피해를 60% 줄인다. 모모는 분신 둘과 같이 때려 타수가 많다. 에르핀(왕도) 덱의 한 자리에 뮤트를 넣었을 때와 모모를 넣었을 때를 비교한다.', boss: '제한 시간 60초 동안 낸 피해를 겨룬다. 보스와 분신의 규칙은 시연용으로 단순하게 만든 것이다.' },
};
const S = { sc: 1, speed: 4, seed: 20261207, res: { a: null, b: null }, avg: null, phase: 'ready', stop: null };
const SC = () => SCENARIOS[S.sc];
const pickId = () => ID(SC().pick);
function diffIds(sc) { const a = new Set(sc.a.ids), b = new Set(sc.b.ids); return new Set([...sc.a.ids.filter(i => !b.has(i)), ...sc.b.ids.filter(i => !a.has(i))]); }

function face(id, cls) { const c = CHARS[id]; return `<div class="f ${cls || ''}"><img src="${c.portrait}" alt="" loading="lazy"><b>${esc(c.name)}</b><i>${TEMPERS[c.temper].name} · ${ROLE[c.role]}</i></div>`; }
function deckHtml(which) {
  const sc = SC(), dk = sc[which], df = diffIds(sc), pk = pickId();
  return `<div class="deck"><div class="dh"><span class="ord">${which === 'a' ? '먼저' : '다음'}</span><b>${esc(dk.label)}</b></div>
    <div class="faces">${dk.ids.map(id => face(id, (id === pk ? 'pick ' : '') + (df.has(id) && sc.key !== 'engine' ? 'swap' : ''))).join('')}</div></div>`;
}
function render() {
  const sc = SC(), info = INFO[sc.key];
  $('#tabs').innerHTML = SCENARIOS.map((x, i) => `<button class="tab${i === S.sc ? ' on' : ''}" data-i="${i}"><img src="${CHARS[ID(x.pick)].portrait}" alt=""><span><i>${x.type} 회차</i><b>${esc(x.pick)}</b></span></button>`).join('');
  $('#intro').innerHTML = `<p><b>${info.what}</b> ${info.how}</p><p class="sub">보스: ${esc(sc.boss.name)}. ${info.boss}</p>`;
  $('#decks').innerHTML = deckHtml('a') + deckHtml('b');
  renderAction(); renderResult();
}
function renderAction() {
  const sc = SC(), el = $('#action');
  if (S.phase === 'ready') el.innerHTML = `<button class="go" data-go="a">먼저: ${esc(sc.a.label)}로 싸우기</button>`;
  else if (S.phase === 'mid') el.innerHTML = `<button class="go" data-go="b">다음: ${esc(sc.b.label)}로 싸우기</button>`;
  else if (S.phase === 'done') el.innerHTML = `<button class="go ghost" data-again="1">다시 싸우기</button><button class="go ghost" data-avg="1">30판씩 돌려 평균 보기</button>`;
  else el.innerHTML = '';
}

/* ── 전투 화면 ── */
function fight(which) {
  const sc = SC(), dk = sc[which], pk = pickId();
  S.phase = 'fight' + which; renderAction();
  const b = new Battle({ allies: partyUnits(deckParty(dk)), waves: [[{ def: sc.boss, temper: sc.boss.temper }]], seed: S.seed, limit: LIMIT });
  const st = $('#stage'); st.hidden = false;
  st.innerHTML = `<div class="bh"><div><span class="ord">${which === 'a' ? '먼저' : '다음'}</span> <b>${esc(dk.label)}</b></div>
      <div class="ctl"><span>배속</span>${[2, 4, 8].map(v => `<button data-sp="${v}" class="${v === S.speed ? 'on' : ''}">×${v}</button>`).join('')}<button data-skip="1">건너뛰기</button></div></div>
    <div class="boss"><div class="bn"><b>${esc(sc.boss.name)}</b><span id="bsay"></span></div><div class="tot"><i>누적 피해</i><b id="tot">0</b></div>
      <div class="time"><div id="tbar"></div></div><div class="tl"><span id="tsec">0초</span><span>${LIMIT}초</span></div></div>
    <div class="units">${b.allies.map((u, i) => `<div class="u${u.id === pk ? ' pick' : ''}" id="u${i}"><img src="${u.def.portrait}" alt=""><b>${esc(u.name)}</b>
      <div class="bar hp"><div></div></div><div class="bar sp"><div></div></div><span class="say"></span><em>0</em></div>`).join('')}</div>`;
  st.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  const say = b.allies.map(() => 0); let bossSay = 0, last = performance.now(), raf = 0, ended = false;
  const paint = dt => {
    for (const e of b.ev) if (e.t === 'cast') { const i = b.allies.indexOf(e.u); if (i >= 0) { const el = $('#u' + i + ' .say'); el.textContent = e.name; el.className = 'say show' + (e.ult ? ' ult' : ''); say[i] = 1.1; } else { $('#bsay').textContent = e.name; bossSay = 1.6; } }
    b.ev.length = 0;
    let tot = 0;
    b.allies.forEach((u, i) => { const el = $('#u' + i); tot += u.st.dmg; el.classList.toggle('down', !u.alive);
      $('.hp div', el).style.width = Math.max(0, 100 * u.hp / u.maxHp) + '%'; $('.sp div', el).style.width = Math.max(0, 100 * u.sp / u.spMax) + '%'; $('em', el).textContent = fmt(u.st.dmg);
      if (say[i] > 0) { say[i] -= dt; if (say[i] <= 0) $('.say', el).className = 'say'; } });
    const q = b.enemies[0] && b.enemies[0].chg; if (q && q.on) { $('#bsay').textContent = '기 모으기: ' + q.n + ' / ' + q.need + '타'; bossSay = 0; } else if (bossSay > 0) { bossSay -= dt; if (bossSay <= 0) $('#bsay').textContent = ''; }
    $('#tot').textContent = fmt(tot); $('#tbar').style.width = Math.min(100, 100 * b.t / LIMIT) + '%'; $('#tsec').textContent = Math.floor(b.t) + '초';
  };
  const advance = dt => { while (dt > 0 && !b.over) { const h = Math.min(1 / 30, dt); b.step(h); if (b.cut) b.resolveCut(); dt -= h; } };
  const end = () => { if (ended) return; ended = true; cancelAnimationFrame(raf); S.stop = null; paint(0); S.res[which] = collect(b); S.phase = which === 'a' ? 'mid' : 'done'; renderAction(); renderResult(); if (S.phase === 'done') $('#result').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  const frame = now => { const real = Math.min(0.1, (now - last) / 1000); last = now; advance(real * S.speed); paint(real); if (b.over) end(); else raf = requestAnimationFrame(frame); };
  S.stop = () => { ended = true; cancelAnimationFrame(raf); };
  st.onclick = e => { const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.sp) { S.speed = +t.dataset.sp; st.querySelectorAll('[data-sp]').forEach(x => x.classList.toggle('on', +x.dataset.sp === S.speed)); }
    if (t.dataset.skip) { advance(999); end(); } };
  raf = requestAnimationFrame(frame);
}
function collect(b) { const q = b.enemies[0] && b.enemies[0].chg; return { chg: q ? { ok: q.ok, fail: q.fail } : null, total: b.allies.reduce((s, u) => s + u.st.dmg, 0), units: b.allies.map(u => ({ id: u.id, name: u.name, dmg: u.st.dmg, adlib: u.st.adlib, ult: u.st.ult, alive: u.alive })) }; }

/* ── 결과 비교 ── */
function colHtml(which, max) {
  const sc = SC(), r = S.res[which], pk = pickId(), df = diffIds(sc);
  if (!r) return `<div class="col wait"><h3>${esc(sc[which].label)}</h3><p class="sub">아직 싸우지 않았다.</p></div>`;
  return `<div class="col"><h3>${esc(sc[which].label)}</h3><div class="big">${fmt(r.total)}</div>
    ${r.units.map(u => `<div class="row${u.id === pk ? ' pick' : ''}${df.has(u.id) && sc.key !== 'engine' ? ' swap' : ''}"><span class="nm">${esc(u.name)}</span><div class="track"><div style="width:${Math.max(0.5, 100 * u.dmg / max)}%"></div></div><span class="v">${fmt(u.dmg)}<i>${Math.round(100 * u.dmg / r.total)}%</i></span></div>`).join('')}</div>`;
}
function notes() {
  const sc = SC(), A = S.res.a, B = S.res.b, pk = pickId(), out = [];
  const get = (r, id) => r.units.find(u => u.id === id);
  out.push(`덱 전체 피해: ${fmt(A.total)} → ${fmt(B.total)} (${pct(A.total, B.total)}).`);
  if (sc.key === 'engine') {
    const a = get(A, pk), b = get(B, pk);
    out.push(`에르핀(왕도)가 낸 피해: ${fmt(a.dmg)} → ${fmt(b.dmg)} (${pct(a.dmg, b.dmg)}). 같은 사도, 같은 육성 상태다.`);
    out.push(`동료 다섯 명이 낸 피해: ${fmt(A.total - a.dmg)} → ${fmt(B.total - b.dmg)} (${pct(A.total - a.dmg, B.total - b.dmg)}).`);
  } else {
    const eng = ID('에르핀(왕도)'), ea = get(A, eng), eb = get(B, eng), oldId = sc.a.ids.find(i => !sc.b.ids.includes(i)), oa = get(A, oldId), nb = get(B, pk);
    out.push(`바꾼 자리가 낸 피해: ${esc(oa.name)} ${fmt(oa.dmg)} (${Math.round(100 * oa.dmg / A.total)}%) → ${esc(nb.name)} ${fmt(nb.dmg)} (${Math.round(100 * nb.dmg / B.total)}%).`);
    out.push(`엔진인 에르핀(왕도)가 낸 피해: ${fmt(ea.dmg)} → ${fmt(eb.dmg)} (${pct(ea.dmg, eb.dmg)}).`);
    if (A.chg && B.chg) out.unshift(`기 모으기를 끊은 횟수: ${A.chg.ok + A.chg.fail}번 중 ${A.chg.ok}번 → ${B.chg.ok + B.chg.fail}번 중 ${B.chg.ok}번.`);
    const ra = A.total - ea.dmg - oa.dmg, rb = B.total - eb.dmg - nb.dmg;
    out.push(`나머지 네 명이 낸 피해: ${fmt(ra)} → ${fmt(rb)} (${pct(ra, rb)}).`);
  }
  return out;
}
function renderResult() {
  const el = $('#result'), A = S.res.a, B = S.res.b;
  if (!A && !B) { el.hidden = true; return; }
  el.hidden = false;
  const max = Math.max(...[A, B].filter(Boolean).flatMap(r => r.units.map(u => u.dmg)), 1);
  let h = `<h2>결과 비교</h2><div class="cols">${colHtml('a', max)}${colHtml('b', max)}</div>`;
  if (A && B) h += `<div class="notes"><b>달라진 것</b><ul>${notes().map(t => `<li>${t}</li>`).join('')}</ul><p class="sub">한 판의 결과다. 치명타와 확률 효과에 따라 판마다 달라진다.</p></div>`;
  if (S.avg) { const a = S.avg.a, b = S.avg.b;
    h += `<div class="notes"><b>30판씩 돌린 결과 (덱 전체 피해)</b><div class="tw"><table><tr><th></th><th>평균</th><th>중앙값</th><th>최고</th><th>최저</th></tr>
      <tr><td>${esc(SC().a.label)}</td><td>${fmt(a.mean)}</td><td>${fmt(a.med)}</td><td>${fmt(a.max)}</td><td>${fmt(a.min)}</td></tr>
      <tr><td>${esc(SC().b.label)}</td><td>${fmt(b.mean)}</td><td>${fmt(b.med)}</td><td>${fmt(b.max)}</td><td>${fmt(b.min)}</td></tr></table></div></div>`; }
  el.innerHTML = h;
}
function runAvg() {
  const sc = SC(), out = {};
  for (const w of ['a', 'b']) { const v = []; for (let i = 0; i < 30; i++) { const b = runTrial(sc, sc[w], S.seed + 1 + i); v.push(b.allies.reduce((s, u) => s + u.st.dmg, 0)); } v.sort((x, y) => x - y);
    out[w] = { mean: v.reduce((s, x) => s + x, 0) / v.length, med: (v[14] + v[15]) / 2, max: v[29], min: v[0] }; }
  S.avg = out; renderResult();
}
function reset(keepSc) { if (S.stop) S.stop(); S.stop = null; S.res = { a: null, b: null }; S.avg = null; S.phase = 'ready'; $('#stage').hidden = true; $('#stage').innerHTML = ''; if (!keepSc) S.sc = 1; render(); }
function boot() {
  $('#grown').textContent = '모든 사도: 다 키운 상태 (' + STAGES[FULL].name + ' · 체력과 공격력 ×' + STAGES[FULL].stat + ' · 스킬 피해 +' + Math.round(STAGES[FULL].skill * 100) + '%)';
  document.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.i != null) { S.sc = +t.dataset.i; reset(true); }
    else if (t.dataset.go) fight(t.dataset.go);
    else if (t.dataset.again) { S.seed += 97; reset(true); }
    else if (t.dataset.avg) { t.disabled = true; t.textContent = '계산 중'; setTimeout(runAvg, 30); } });
  render();
}
