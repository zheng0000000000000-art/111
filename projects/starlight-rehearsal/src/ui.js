/* ───────── 화면: 타이틀 · 지도 · 휴게실 · 상점 · 이벤트 · 영입 · 결과 ───────── */
const $ = s => document.querySelector(s);
const ACT = {};
let G = null, OPT = { speed: 1, sound: true }, REC = {}, SEL = { lead: 'iris', node: null, star: 0 };
const SAVE = 'starlight-trickcal-port-run-v3', SAVE_O = 'starlight-trickcal-port-opt', SAVE_R = 'starlight-trickcal-port-party-rec';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const saveRun = () => store.set(SAVE, G && !G.done ? G : null), saveOpt = () => store.set(SAVE_O, OPT);

let AC = null, lastUi = 0;
const SFX = { hit: [200, 90, .05, .035, 'square'], crit: [520, 160, .09, .05, 'square'], cast: [440, 880, .14, .05, 'triangle'], ult: [196, 1175, .42, .07, 'sawtooth'], win: [523, 1047, .5, .07, 'triangle'], lose: [294, 82, .6, .07, 'sawtooth'], ui: [700, 880, .04, .03, 'triangle'], coin: [880, 1568, .14, .05, 'triangle'], grow: [392, 1568, .5, .07, 'triangle'] };
function sfx(k) { if (!OPT.sound) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const [f0, f1, d, v, w] = SFX[k], o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = w; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); } catch (e) { } }

document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; const f = ACT[el.dataset.a]; if (f) { if (!el.dataset.a.startsWith('b')) sfx('ui'); f(el.dataset, el); } });
function toast(html) { const t = $('#toast'); const d = document.createElement('div'); d.className = 'toastitem'; d.innerHTML = html; t.appendChild(d); setTimeout(() => d.remove(), 3200); }
function modal(html, cls = '') { const m = $('#modal'); m.innerHTML = `<div class="mbox ${cls}" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; m.scrollTop = 0; }
function closeModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; }
ACT.close = closeModal;

/* ── 작은 조각들 ── */
const pc = v => Math.round(v * 100) + '%';
const tp = (t, txt) => `<span class="tp" style="--c:${TEMPERS[t].color}">${txt || TEMPERS[t].name}</span>`;
const shard = n => `<span class="sh"><i></i>${n}</span>`;
const pips = st => `<span class="pips" title="${STAGES[st].name}">${[0, 1, 2, 3].map(i => `<i class="${i <= st ? 'on' : ''}"></i>`).join('')}</span>`;
const TO = { e1: '적 1명', eAll: '적 전체', eBack: '맨 뒤의 적', eLow: '체력이 가장 낮은 적', self: '자신', aAll: '아군 전체', aLow: '체력이 가장 낮은 아군', aTop: '공격력이 가장 높은 동료', aOthers: '다른 아군' };
const SN = { critDmg:'치명 피해', atkShare:'시전자 공격력 공유', healDown:'회복량 감소', defDown:'방어력 감소', sprPct:'SP 회복', atk: '공격력', aspd: '공격 속도', out: '주는 피해' };
function fxText(f, bonus) {
  const T = TO[f.to];
  switch (f.k) {
    case 'dispel': return `${T} 강화 효과 1개 해제`;
    case 'barrage': return `SP ${f.cost} 소모, ${f.interval}초마다 피해 ${pc(f.m)}, 처치 시 SP ${f.killSP} 회복`;
    case 'dmg': return `${T}에게 피해 <b>${pc(f.m * (1 + bonus))}</b>` + (f.ifShield ? ` (보호막이 있으면 +${pc(f.ifShield)})` : '') + (f.vsMarked ? ` (받는 피해 증가에 걸린 적에게 +${pc(f.vsMarked)})` : '') + (f.perSame ? ` (같은 성격 동료 1명당 +${pc(f.perSame)})` : '');
    case 'heal': return `${T} 체력 ${pc(f.p)} 회복`;
    case 'shield': return `${T}에게 보호막(자신 최대 체력의 ${pc(f.p)}) ${f.d}초`;
    case 'buff': return f.s === 'sprPct' ? `${T} 초당 최대 SP ${pc(f.v)} 회복 ${f.d}초` : f.s === 'spr' ? `${T} 초당 SP 회복 +${f.v} ${f.d}초` : f.s === 'guard' ? `${T} 받는 피해 -${pc(f.v)} ${f.d}초` : `${T} ${SN[f.s]} +${pc(f.v)} ${f.d}초`;
    case 'debuff': return f.s === 'defDown' ? `${T} 방어력 -${f.v.toFixed(2)} ${f.d}초` : f.s === 'healDown' ? `${T} 회복량 -${pc(f.v)} ${f.d}초` : f.s === 'vuln' ? `${T} 받는 피해 +${pc(f.v)} ${f.d}초` : `${T} 공격력 -${pc(f.v)} ${f.d}초`;
    case 'bleed': return `${T}에게 지속 피해 초당 <b>${pc(f.m * (1 + bonus))}</b> ${f.d}초`;
    case 'stun': return `${T} 기절 ${f.d}초`;
    case 'sp': return `${T} SP +${f.v}`;
    case 'cdr': return `${T}의 고학년 스킬 대기시간 -${f.v}초`;
  }
}
const fxList = (fx, bonus) => fx.map(f => fxText(f, bonus)).join(' · ');
function skillsHTML(id, stage) {
  const c = CHARS[id], b = STAGES[stage].skill;
  return `<div class="skills">
    ${c.passive ? `<div class="sk"><span class="skt pas">패시브</span><div><b>${c.passive.name}</b><p>${c.passive.on === 'hit' ? '맞을 때' : '기본 공격 때'} ${pc(c.passive.chance)} 확률: ${fxList(c.passive.fx, b)}</p></div></div>` : ''}
    <div class="sk"><span class="skt adl">저학년 스킬</span><div><b>${c.adlib.name}</b><p>SP가 가득 차면 자동 사용. ${fxList(c.adlib.fx, b)}</p></div></div>
    <div class="sk"><span class="skt ult">고학년 스킬</span><div><b>${c.ult.name}</b><p>대기 ${c.ultCd}초 후 자동 사용. ${fxList(c.ult.fx, b)}</p></div></div>
    <div class="sk ${stage < 3 ? 'locked' : ''}"><span class="skt awk">각성</span><div><b>${c.awaken.name || '어사이드 2단계'}</b><p>${stage < 3 ? '어사이드 2단계 단계에서 열려요. ' : ''}${c.awaken.desc}</p></div></div>
  </div>`;
}
function statOf(m) { const c = CHARS[m.id], st = STAGES[m.stage], syn = G ? partySynergy(G).bonus : 0; return { hp: Math.round(c.hp * st.stat * (1 + syn)), atk: Math.round(c.atk * st.stat) }; }
const ICON = {
  battle: '<svg viewBox="0 0 24 24"><path d="M5 19L19 5M19 19L5 5M5.5 13.5l5 5M18.5 13.5l-5 5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>',
  elite: '<svg viewBox="0 0 24 24"><path d="M12 2l2.6 6.2 6.7.5-5.1 4.4 1.6 6.6L12 16.2 6.2 19.7l1.6-6.6L2.7 8.7l6.7-.5z" fill="currentColor"/></svg>',
  shop: '<svg viewBox="0 0 24 24"><path d="M12 2l7 9-7 11-7-11z" fill="currentColor"/><path d="M5 11h14" stroke="#fff" stroke-width="1.6" opacity=".6"/></svg>',
  event: '<svg viewBox="0 0 24 24"><text x="12" y="19" text-anchor="middle" font-size="20" font-family="Jua,sans-serif" fill="currentColor">?</text></svg>',
  rest: '<svg viewBox="0 0 24 24"><path d="M3 18V6m0 9h18v3m-18-7h5v4m0-7h10a3 3 0 0 1 3 3v4H8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  boss: '<svg viewBox="0 0 24 24"><path d="M3 18l-1-11 6 5 4-8 4 8 6-5-1 11z" fill="currentColor"/></svg>',
};

/* ── 인게임 업적 ── */
function achievementList(){return `<ul class="notes">${LEAD_ACHIEVEMENTS.map(n=>`<li class="${G?.achievements?.[n.id]?'done':''}"><i></i><div><b>${n.name}</b> ${shard('+'+n.reward)}<p>${n.text}</p><small>${G?.achievements?.[n.id]?'달성 · 지급 완료':'미달성'}</small></div></li>`).join('')}</ul>`;}
ACT.achievements=()=>{if(!G||G.done||CUR&&!CUR.dead)return;modal(`<p class="eyebrow">인게임 업적</p><h2>아이리스 업적 ${LEAD_ACHIEVEMENTS.filter(n=>G.achievements?.[n.id]).length}/${LEAD_ACHIEVEMENTS.length}</h2><p>이번 도전에서 처음 달성하면 성장 재화가 즉시 지급됩니다.</p>${achievementList()}<button class="btn" data-a="close">닫기</button>`,'wide');};
/* ── 상단 바 ── */
function renderTop() {
  $('#top').innerHTML = `<button class="logo" data-a="home"><i></i>별빛 리허설 · 트릭컬 이식판</button>` + (G && !G.done ? `
    <div class="tinfo"><span class="tact">${ACTS[Math.min(G.act, 5)].name}</span>${shard(G.shards)}<span class="lives" title="남은 재도전">${'<i class="on"></i>'.repeat(G.lives)}${'<i></i>'.repeat(2 - G.lives)}</span></div>` : '<div class="tinfo"></div>') +
    `<div class="tbtn">${G && !G.done && (!CUR || CUR.dead) ? '<button class="mini" data-a="achievements">업적</button>' : ''}<button class="mini" data-a="help">도움말</button><button class="mini ${OPT.sound ? 'on' : ''}" data-a="sound">소리</button></div>`;
}
ACT.sound = () => { OPT.sound = !OPT.sound; saveOpt(); renderTop(); };
ACT.home = () => { if (CUR && !CUR.dead) return; if (G && !G.done) mapScreen(); else title(); };

/* ── 타이틀: 주연 고르기 ── */
function title() {
  CUR = null; renderTop(); const saved = store.get(SAVE), c = CHARS[SEL.lead], rec = REC[SEL.lead];
  $('#screen').innerHTML = `<section class="title">
    <div class="hero">
      <p class="eyebrow">픽업 주연 체험 · 상시 리허설</p>
      <h1>뽑기 전에,<br>다 키운 모습까지 직접 써 보세요.</h1>
      <p class="lede">주연 한 명으로 출발해 여섯 막을 지나는 동안 동료를 모으고, 성장 재화으로 키웁니다. 특별한 아이템은 없어요. 강해지는 이유는 성장뿐입니다.</p>
      ${saved && !saved.done ? `<button class="btn ghost" data-a="resume">이어하기 · ${CHARS[saved.lead].name} ${ACTS[Math.min(saved.act, 5)].name}</button>` : ''}
    </div>
    <div class="leadtabs" role="tablist">${LEADS.map(id => { const L = CHARS[id], r = REC[id]; return `<button role="tab" aria-selected="${id === SEL.lead}" class="leadtab ${id === SEL.lead ? 'on' : ''}" data-a="pick" data-id="${id}" style="--c:${TEMPERS[L.temper].color}"><img src="${faceURL(id)}" alt=""><span><b>${L.name}</b><small>${ROWN[L.row]} ${ROLE[L.role]}</small></span>${r && r.clears ? `<em>클리어 ${r.clears}</em>` : ''}</button>`; }).join('')}</div>
    <article class="leadcard" style="--c:${TEMPERS[c.temper].color}">
      <div class="leadart"><img src="${bodyURL(SEL.lead)}" alt="${c.name}"><div class="spot"></div></div>
      <div class="leadinfo">
        <p class="eyebrow">${c.title}</p>
        <h2>${c.name} ${tp(c.temper)} <span class="chip">${ROWN[c.row]} · ${ROLE[c.role]}</span></h2>
        <p class="quote">${c.tagline}</p>
        <p>${c.bio}</p>
        <dl class="facts"><div><dt>좋아하는 것</dt><dd>${c.likes}</dd></div><div><dt>버릇</dt><dd>${c.habit}</dd></div></dl>
        <h3>이렇게 쓰는 사도이에요</h3>
        <ul class="play">${c.play.map(p => `<li>${p}</li>`).join('')}</ul>
        <h3>파티 도전 목표</h3>
        <ul class="notes">${PARTY_NOTES.map(n => `<li><i></i>${n.text}</li>`).join('')}</ul>
        <button class="btn big" data-a="start">${c.name}와 리허설 시작</button>
        ${rec ? `<p class="recline">최고 기록: 보스 별 ${rec.stars || 0}개 · 노트 ${rec.notes || 0}/${PARTY_NOTES.length}</p>` : ''}
      </div>
    </article>
    <details class="skillfold"><summary>${c.name}의 스킬 자세히 보기 (3성 · 기본 기준)</summary>${skillsHTML(SEL.lead, 0)}</details>
    <ol class="flow"><li><b>주연 한 명</b>으로 시작</li><li>전투 · 상점 · 이벤트 칸을 골라 전진</li><li>휴게실에서 <b>강화</b></li><li>보스 도전 후 동료 합류</li><li>다 키운 파티로 <b>마지막 보스</b></li></ol>
  </section>`;
}
ACT.pick = d => { SEL.lead = d.id; title(); };
ACT.resume = () => { G = store.get(SAVE); renderTop(); mapScreen(); };
ACT.start = () => {
  G = newRun(SEL.lead, (Math.random() * 2 ** 31) | 0); saveRun(); renderTop(); mapScreen();
  const c = CHARS[G.lead];
  modal(`<div class="scene"><img class="sceneart" src="${bodyURL(G.lead)}" alt=""><div><p class="eyebrow">리허설 시작</p><h2>${c.name}</h2><p class="quote">“${c.lines.start}”</p>
    <ul class="tips"><li><b>칸을 골라 전진</b>하세요. 전투에서 이기면 성장 재화을 얻어요.</li><li>전투와 모든 스킬은 자동으로 진행돼요. <b>사도 조합과 성장</b>에 집중하세요.</li><li>성장 재화는 보스 전 <b>휴게실</b>에서 사도 강화에 쓸 수 있어요. 1막은 ${c.name} 혼자예요.</li></ul>
    <button class="btn" data-a="close">막을 올린다</button></div></div>`, 'wide');
};

/* ── 지도 ── */
function mapScreen() {
  CUR = null; renderTop(); saveRun(); $('#screen').scrollTop = 0;
  if (G.pending === 'recruit') return recruitScreen();
  if (G.act >= 6) return endScreen(true);
  if (G.col === 2) return restScreen(G.map[G.act][2][0]);
  SEL.node = G.col === 3 ? G.map[G.act][3][0] : null;
  const lead = CHARS[G.lead], syn = partySynergy(G);
  const CW = 78, LH = 64, actHTML = G.map.map((cols, a) => {
    let lines = '';
    for (let c = 0; c < cols.length - 1; c++) for (const n of cols[c]) for (const m of cols[c + 1]) if (m.type === 'boss' || m.type === 'rest' || Math.abs(n.lane - m.lane) <= 1) {
      const T = G.trail || {}, walked = T[a + '-' + c] === n.lane && T[a + '-' + (c + 1)] === m.lane;
      lines += `<line x1="${c * CW + CW / 2}" y1="${n.lane * LH + LH / 2}" x2="${(c + 1) * CW + CW / 2}" y2="${m.lane * LH + LH / 2}" class="${walked ? 'walked' : ''}"/>`;
    }
    const nodes = cols.map((col, c) => col.map(n => {
      const past = a < G.act || (a === G.act && c < G.col), now = a === G.act && c === G.col, can = now && reachable(G, n), mine = G.trail && G.trail[a + '-' + c] === n.lane;
      return `<button class="node ${n.type} ${past ? (mine ? 'visited' : 'skipped') : now ? (can ? 'open' : 'blocked') : 'future'} ${SEL.node === n ? 'sel' : ''}" ${can ? `data-a="node" data-l="${n.lane}"` : 'disabled'} style="left:${c * CW + CW / 2}px;top:${n.lane * LH + LH / 2}px;--c:${TEMPERS[n.temper].color}" aria-label="${NODE[n.type]}">${ICON[n.type]}${n.type !== 'shop' && n.type !== 'event' && n.type !== 'rest' ? '<i class="dot"></i>' : ''}</button>`;
    }).join('')).join('');
    const joined = G.party[a + 1];
    return `<div class="act ${a === G.act ? 'cur' : a < G.act ? 'past' : ''}" id="act${a}"><h4>${ACTS[a].name}</h4><div class="actmap" style="width:${CW * cols.length}px;height:${LH * 3}px"><svg width="${CW * cols.length}" height="${LH * 3}">${lines}</svg>${nodes}</div>
      <p class="actfoot">${a < 5 ? (joined ? `<img src="${faceURL(joined.id)}" alt="">${CHARS[joined.id].name} 합류` : '보스 처치 후 동료 합류') : '마지막 보스 처치 후 완료'}</p></div>`;
  }).join('');
  $('#screen').innerHTML = `<section class="mapscreen">
    <div class="maptrack" id="maptrack">${actHTML}</div>
    <div class="nodeinfo" id="nodeinfo">${nodeInfo()}</div>
    <div class="underm">
      <article class="panel notepanel" style="--c:${TEMPERS[lead.temper].color}">
        <header><img src="${faceURL(G.lead)}" alt=""><div><p class="eyebrow">파티 연구 노트</p><h3>이번 도전 ${PARTY_NOTES.filter(n=>G.notes[n.id]).length}/${PARTY_NOTES.length}</h3></div></header>
        <ul class="notes">${PARTY_NOTES.map(n => `<li class="${G.notes[n.id] ? 'done' : ''}"><i></i><div>${n.text}${G.notes[n.id] ? `<q>${n.story}</q>` : ''}</div></li>`).join('')}</ul>
        <p class="hintline">어떤 조합이든 자유롭게 도전하세요. 노트는 기록용이며 전투 보상에는 영향을 주지 않아요.</p>
      </article>
      <article class="panel">
        <header><div><p class="eyebrow">파티 ${G.party.length}/6</p><h3>${syn.bonus ? `${tp(syn.temper)} ${syn.count}명 · 체력·피해 +${pc(syn.bonus)}` : '성격 시너지 없음'}</h3></div><span class="small">휴게실에서 강화</span></header>
        <div class="pchips">${G.party.map((m, i) => `<button class="pchip" data-a="member" data-i="${i}" style="--c:${TEMPERS[m.temper].color}"><img src="${faceURL(m.id)}" alt=""><span>${CHARS[m.id].name}</span>${pips(m.stage)}${m.stage < 3 && G.shards >= stageCost(m) ? '<em>성장 가능</em>' : ''}</button>`).join('')}</div>
        <p class="hintline">같은 성격 2 · 4 · 6명이면 전원 체력·피해 +${SYNERGY.slice().reverse().map(x=>Math.round(x[1]*100)).join(' · ')}%.</p>
      </article>
    </div>
  </section>`;
  const cur = $('#act' + Math.min(G.act, 5)), tr = $('#maptrack'); if (cur) tr.scrollLeft = cur.offsetLeft - 8;
}
function nodeInfo() {
  const n = SEL.node;
  if (!n) return `<p class="pick">${G.col === 3 ? '보스 칸입니다. 눌러서 별 수를 고르세요.' : '갈 칸을 고르세요. 한 줄 위아래로만 움직일 수 있어요.'}</p>`;
  const mu = matchup(G, n.temper), mtxt = `${tp(n.temper)} 성격의 적 · 유리 ${mu.good}명 / 불리 ${mu.bad}명`;
  if (n.type === 'boss') { const B = BOSSES[G.act]; return `<div class="ni"><img class="niart" src="${mobURL(B.kind, TEMPERS[B.temper].color, true)}" alt=""><div class="nitext"><p class="eyebrow">${G.act === 5 ? '마지막 보스' : '보스'}</p><h3>${B.name}</h3><p>${mtxt}</p><p class="small">고학년 스킬 <b>${B.ult.name}</b>: ${fxList(B.ult.fx, 0).replace(/적 /g, '아군 ').replace(/아군 전체 공격 속도/, '보스 측 공격 속도')}</p>
      <div class="stars" role="radiogroup" aria-label="보스 난이도">${[0, 1, 2].map(s => `<button role="radio" aria-checked="${SEL.star === s}" class="starbtn ${SEL.star === s ? 'on' : ''}" data-a="star" data-s="${s}"><b>${'★'.repeat(s + 1)}</b><small>${['기본 · 안정적', '강함 · 성장 권장', '매우 강함 · 도전용'][s]}</small>${shard(REWARD.boss(G.act, s))}</button>`).join('')}</div></div><button class="btn big" data-a="enter">도전</button></div>`; }
  if (n.type === 'battle' || n.type === 'elite') return `<div class="ni"><div class="nitext"><p class="eyebrow">${NODE[n.type]}</p><h3>${n.type === 'elite' ? '강한 적 무리' : '적 무리'} ${shard(n.type === 'elite' ? REWARD.elite(G.act) : REWARD.battle(G.act))}</h3><p>${mtxt}</p><p class="small">${n.type === 'elite' ? '적이 20% 더 단단하고 아프지만 보상이 커요.' : '90초 안에 두 웨이브의 적을 모두 처치하면 승리.'}</p></div><button class="btn big" data-a="enter">입장</button></div>`;
  if (n.type === 'shop') return `<div class="ni"><div class="nitext"><p class="eyebrow">상점</p><h3>할인 수업</h3><p>성장 한 단계를 싸게 살 수 있어요. 아이템은 팔지 않아요.</p></div><button class="btn big" data-a="enter">들어가기</button></div>`;
  return `<div class="ni"><div class="nitext"><p class="eyebrow">이벤트</p><h3>${CHARS[G.lead].name}와의 막간</h3><p>${CHARS[G.lead].name}의 이야기를 듣고 선물·수업·훈련 중 하나를 골라요.</p></div><button class="btn big" data-a="enter">만나러 가기</button></div>`;
}
ACT.node = d => { SEL.node = G.map[G.act][G.col].find(n => n.lane === +d.l); document.querySelectorAll('.node.sel').forEach(e => e.classList.remove('sel')); document.querySelector(`.node.open[data-l="${d.l}"]`).classList.add('sel'); $('#nodeinfo').innerHTML = nodeInfo(); };
ACT.star = d => { SEL.star = +d.s; $('#nodeinfo').innerHTML = nodeInfo(); };
ACT.enter = () => { const n = SEL.node; if (!n) return; if (n.type === 'rest') return restScreen(n); if (n.type === 'shop') return shopScreen(n); if (n.type === 'event') return eventScreen(n); startBattle(n, n.type === 'boss' ? SEL.star : 0); };
function leaveNode(node) { G.trail = G.trail || {}; G.trail[G.act + '-' + G.col] = node.lane; advance(G, node); SEL.node = null; if (G.col === 3) SEL.node = G.map[G.act][3][0]; saveRun(); }

/* ── 전투 결과 ── */
function battleEnd(S) {
  const res = recordBattle(G, S.b, S.node, S.star), lead = CHARS[G.lead], max = Math.max(...res.rows.map(r => r.dmg), 1), maxT = Math.max(...res.rows.map(r => r.taken), 1), maxH = Math.max(...res.rows.map(r => r.heal), 1);
  const meter = `<div class="meter"><div class="mhead"><span></span><span>준 피해</span><span>받은 피해</span><span>회복·보호막</span></div>${res.rows.map((r, i) => `<div class="mrow ${i === 0 ? 'lead' : ''}"><span class="mwho"><img src="${faceURL(r.id)}" alt="">${CHARS[r.id].name}${r.id === res.mvp ? '<em>MVP</em>' : ''}</span>
    <span class="mbar d"><i style="width:${r.dmg / max * 100}%"></i><b>${Math.round(r.dmg).toLocaleString()}</b></span><span class="mbar t"><i style="width:${r.taken / maxT * 100}%"></i><b>${Math.round(r.taken).toLocaleString()}</b></span><span class="mbar h"><i style="width:${r.heal / maxH * 100}%"></i><b>${Math.round(r.heal).toLocaleString()}</b></span></div>`).join('')}</div>`;
  const L = res.rows[0], say = lead.role === 'dealer' ? `파티 피해의 <b>${pc(res.leadShare)}</b>를 ${lead.name}가 냈어요.` : lead.role === 'tank' ? `파티가 받은 피해의 <b>${pc(res.takenShare)}</b>를 ${lead.name}가 받아 냈어요.` : `${lead.name}가 채운 회복·보호막 <b>${Math.round(L.heal).toLocaleString()}</b>. 저학년 스킬 ${L.adlib}번, 고학년 스킬 ${L.ult}번.`;
  if (res.win) {
    const isBoss = S.node.type === 'boss', final = isBoss && G.act === 5;
    modal(`<p class="eyebrow">${ACTS[G.act].name} · ${NODE[S.node.type]}</p><h2>무대 성공! ${shard('+' + res.reward)}</h2><p class="leadsay"><img src="${faceURL(G.lead)}" alt="">${say} <span class="small">(${Math.round(res.time)}초)</span></p>${meter}
      ${res.newAchievements.map(n=>`<div class="noteget"><b>인게임 업적 달성 ${shard('+'+n.reward)}</b><span>${n.name} · ${n.text}</span></div>`).join('')}
      ${res.newNotes.map(n => `<div class="noteget"><b>파티 연구 노트 달성</b><span>${n.text}</span><q>${n.story}</q></div>`).join('')}
      <button class="btn big" data-a="afterWin">${final ? '최종 결과 보기' : isBoss ? '동료 영입' : '계속'}</button>`, 'wide');
    ACT.afterWin = () => { closeModal(); if(isBoss && !final){G.pending='recruit';G.cands=recruitChoices(G,rng(G.seed+G.act*31));} leaveNode(S.node); if(final)return endScreen(true); renderTop(); mapScreen(); };
    sfx('coin');
  } else {
    G.lives--; saveRun(); const tip = S.b.why === 'time' ? '90초 안에 끝내지 못했어요. 딜러를 먼저 키우거나, 유리한 성격로 맞서 보세요.' : G.party.some(m => CHARS[m.id].row === 'front') ? '전열이 무너지면 뒤가 금방 쓰러져요. 탱커 성장이나 회복 동료를 고려해 보세요.' : '맨 앞에서 맞아 줄 전열 동료가 없어요.';
    modal(`<p class="eyebrow">${ACTS[G.act].name} · ${NODE[S.node.type]}</p><h2>${S.b.why === 'time' ? '시간 초과' : '리허설 중단'}</h2><p>${tip}</p>${meter}
      ${G.lives > 0 ? `<p class="small">재도전 기회가 ${G.lives}번 남았어요. 같은 전투에 다시 도전할 수 있어요.</p><div class="row"><button class="btn big" data-a="retry">지도에서 다시 준비</button><button class="btn ghost" data-a="giveup">여기서 결과 보기</button></div>` : `<button class="btn big" data-a="giveup">결과 보기</button>`}`, 'wide');
    ACT.retry = () => { closeModal(); renderTop(); mapScreen(); };
    ACT.giveup = () => { closeModal(); endScreen(false); };
  }
  renderTop();
}

/* ── 휴게실 (성장) ── */
function memberCard(m, i) {
  const c = CHARS[m.id], s = statOf(m), cost = stageCost(m), next = STAGES[m.stage + 1];
  return `<article class="mcard ${i === 0 ? 'lead' : ''}" style="--c:${TEMPERS[m.temper].color}">
    <button class="mface" data-a="member" data-i="${i}"><img src="${faceURL(m.id)}" alt=""></button>
    <div class="minfo"><h4>${c.name}${i === 0 ? '<s>주연</s>' : ''} ${tp(m.temper)}</h4><p class="small">${ROWN[c.row]} · ${ROLE[c.role]} · 체력 ${s.hp} · 공격 ${s.atk}</p><p>${pips(m.stage)} <b>${STAGES[m.stage].name}</b></p></div>
    <div class="mgrow">${next ? `<button class="btn small" data-a="grow" data-i="${i}" ${G.shards < cost ? 'disabled' : ''}>${next.short} ${shard(cost)}</button><p class="small">${next.note}</p>` : '<span class="maxed">다 키움</span>'}</div>
  </article>`;
}
function inRest(){return G && !G.done && G.act<6 && G.col===2 && G.map[G.act][2][0].type==='rest';}
function restScreen(node){
  if(!inRest())return mapScreen();
  CUR=null;closeModal();renderTop();saveRun();
  $('#screen').innerHTML=`<section class="room restroom"><p class="eyebrow">${ACTS[G.act].name} · 3/4</p><h2>휴게실 ${shard(G.shards)}</h2><p>보스전에 대비하세요. 보유 성장 재화로 원하는 사도를 여러 번 강화할 수 있습니다. 업적 보상도 이곳에서 사용할 수 있어요.</p><div class="mlist">${G.party.map(memberCard).join('')}</div><button class="btn big" data-a="leaveRest">강화 종료 · 보스 도전</button></section>`;
}
ACT.leaveRest=()=>{if(!inRest())return;const node=G.map[G.act][2][0];leaveNode(node);closeModal();mapScreen();};
ACT.member = d => { const m = G.party[+d.i], c = CHARS[m.id], s = statOf(m); modal(`<div class="scene"><img class="sceneart" src="${bodyURL(m.id)}" alt=""><div><p class="eyebrow">${c.title}</p><h2>${c.name} ${tp(m.temper)}</h2><p class="small">${ROWN[c.row]} · ${ROLE[c.role]} · 체력 ${s.hp} · 공격 ${s.atk} · ${pips(m.stage)} ${STAGES[m.stage].name}</p><p>${c.bio}</p></div></div>${skillsHTML(m.id, m.stage)}<button class="btn" data-a="close">닫기</button>`, 'wide'); };
function doGrow(i, cost) {
  const m = G.party[i], c = CHARS[m.id], before = m.stage, s0 = statOf(m);
  if (!grow(G, m, cost)) return false;
  sfx('grow'); saveRun(); renderTop();
  if (i !== 0) { toast(`<b>${c.name}</b> ${STAGES[m.stage].name} 달성`); return true; }
  const s1 = statOf(m), b0 = STAGES[before].skill, b1 = STAGES[m.stage].skill, ch = [];
  if (s1.hp !== s0.hp) ch.push(`체력 ${s0.hp} → <b>${s1.hp}</b>, 공격 ${s0.atk} → <b>${s1.atk}</b>`);
  if (b1 !== b0) { const d = c.ult.fx.find(f => f.k === 'dmg'), a = c.adlib.fx.find(f => f.k === 'dmg'); if (a) ch.push(`${c.adlib.name} 피해 ${pc(a.m * (1 + b0))} → <b>${pc(a.m * (1 + b1))}</b>`); if (d) ch.push(`${c.ult.name} 피해 ${pc(d.m * (1 + b0))} → <b>${pc(d.m * (1 + b1))}</b>`); if (!a && !d) ch.push(`스킬 피해 +${pc(b0)} → <b>+${pc(b1)}</b>`); }
  if (m.stage === 3) ch.push(`각성 효과 <b>${c.awaken.name}</b> 해금: ${c.awaken.desc}`);
  modal(`<div class="scene growscene" style="--c:${TEMPERS[m.temper].color}"><div class="growart"><img class="sceneart" src="${bodyURL(m.id)}" alt=""></div><div><p class="eyebrow">${c.name} 성장</p><h2>${STAGES[m.stage].name} ${pips(m.stage)}</h2><p class="quote">“${c.lines.grow[m.stage - 1]}”</p><ul class="tips">${ch.map(x => `<li>${x}</li>`).join('')}</ul>${m.stage === 3 ? '<p class="small">이게 다 키운 모습이에요. 다음 전투에서 자동 발동하는 스킬을 확인하세요.</p>' : ''}<button class="btn" data-a="close">좋아</button></div></div>`, 'wide');
  return true;
}
ACT.grow = d => { if(!inRest())return; const i=+d.i,m=G.party[i];if(!m||m.stage>=3)return; if(doGrow(i,stageCost(m))){if(i===0){const html=$('#modal').innerHTML;restScreen(G.map[G.act][2][0]);$('#modal').innerHTML=html;$('#modal').hidden=false;}else restScreen(G.map[G.act][2][0]);} };

/* ── 상점 ── */
function shopScreen(node) {
  $('#screen').scrollTop = 0;
  const offers = shopOffers(G, rng(G.seed + G.act * 53 + G.col)); let left = offers.map(() => true);
  const draw = () => {
    renderTop();
    $('#screen').innerHTML = `<section class="room"><p class="eyebrow">${ACTS[G.act].name} · 상점</p><h2>할인 수업 ${shard(G.shards)}</h2><p>여기서는 성장 한 단계를 싸게 배울 수 있어요. 물건은 없습니다.</p>
      <div class="offers">${offers.map((o, i) => { const ids = o.kind === 'duo' ? o.ids : [o.id]; const ok = left[i] && G.shards >= o.cost && ids.every(id => G.party.find(m => m.id === id).stage < 3);
        return `<article class="offer ${left[i] ? '' : 'sold'}"><div class="ofaces">${ids.map(id => `<img src="${faceURL(id)}" alt="">`).join('')}</div><h4>${o.kind === 'duo' ? '합동 연습' : '개인 수업'}</h4><p>${ids.map(id => { const m = G.party.find(x => x.id === id); return `${CHARS[id].name}: ${STAGES[m.stage].short} → ${STAGES[Math.min(3, m.stage + 1)].short}`; }).join('<br>')}</p><p class="price"><s>${o.full}</s> ${shard(o.cost)}</p><button class="btn small" data-a="buy" data-i="${i}" ${ok ? '' : 'disabled'}>${left[i] ? '배운다' : '수강 완료'}</button></article>`; }).join('') || '<p>모두 다 자라서 배울 게 없어요.</p>'}</div>
      <button class="btn" data-a="leaveRoom">나가기</button></section>`;
  };
  ACT.buy = d => { const o = offers[+d.i]; if (!left[+d.i] || G.shards < o.cost) return; left[+d.i] = false; if (o.kind === 'duo') { G.shards -= o.cost; G.stats.spent += o.cost; o.ids.forEach(id => { G.party.find(m => m.id === id).stage++; }); sfx('grow'); toast('합동 연습 완료'); saveRun(); draw(); } else { const i = G.party.findIndex(m => m.id === o.id); draw.pending = true; doGrow(i, o.cost); draw(); } };
  ACT.leaveRoom = () => { leaveNode(node); mapScreen(); };
  draw();
}
function doGrowFree(i) { return doGrow(i, 0); }

/* ── 이벤트 ── */
function eventScreen(node) {
  const lead = CHARS[G.lead], ev = lead.events[G.evIdx % lead.events.length], opts = eventOptions(G); G.evIdx++;
  const label = o => o.kind === 'gift' ? [`선물`, `성장 재화 ${o.n}개를 받는다`] : o.kind === 'class' ? ['특별 수업', `가장 덜 자란 ${CHARS[o.id].name}가 한 단계 무료 성장`] : ['집중 훈련', `${lead.name}를 반값(${o.cost})에 한 단계 성장`];
  renderTop();
  $('#screen').innerHTML = `<section class="room event"><div class="scene"><img class="sceneart" src="${bodyURL(G.lead)}" alt=""><div><p class="eyebrow">${ACTS[G.act].name} · 막간</p><h2>${ev.title}</h2>${ev.text.map(t => `<p>${t}</p>`).join('')}</div></div>
    <div class="choices">${opts.map((o, i) => { const [a, b] = label(o); return `<button class="choice" data-a="choose" data-i="${i}" ${o.kind === 'focus' && G.shards < o.cost ? 'disabled' : ''}><b>${a}</b><span>${b}</span></button>`; }).join('')}</div></section>`;
  ACT.choose = d => { const o = opts[+d.i]; leaveNode(node); if (o.kind === 'gift') { gain(G, o.n); sfx('coin'); toast(`성장 재화 ${o.n}개를 받았어요`); mapScreen(); } else if (o.kind === 'class') { const i = G.party.findIndex(m => m.id === o.id); mapScreen(); doGrowFree(i); if (i !== 0) mapScreen(); } else { mapScreen(); doGrow(0, o.cost); } saveRun(); };
}

/* ── 영입 ── */
function recruitScreen() {
  $('#screen').scrollTop = 0;
  renderTop(); const lead = CHARS[G.lead], joinSt = JOIN_STAGE[Math.min(G.act - 1, 4)], pick = {}, nf = needFront(G);
  const tempersNow = G.party.map(m => m.temper);
  const draw = () => {
    $('#screen').innerHTML = `<section class="room"><p class="eyebrow">${ACTS[G.act - 1].name} 통과</p><h2>새 동료를 한 명 맞이하세요</h2><p>파티에 필요한 역할·성격·스킬을 보고 고르세요. 합류하는 동료는 <b>${STAGES[joinSt].name}</b> 단계로 들어옵니다.${nf ? ' <b class="warn">전열이 부족해요.</b>' : ''}</p>
      <div class="cands">${G.cands.map(id => { const c = CHARS[id], t = c.temper === 'prism' ? (pick[id] || lead.temper) : c.temper, cb = comboOf(G, id), same = tempersNow.filter(x => x === t).length + 1, syn = synergyOf([...tempersNow, t]), now = synergyOf(tempersNow);
        return `<article class="cand" style="--c:${TEMPERS[t].color}"><div class="candart"><img src="${bodyURL(id)}" alt="${c.name}"></div><p class="eyebrow">${c.title}</p><h3>${c.name} ${tp(t)}</h3><p class="small">${ROWN[c.row]} · ${ROLE[c.role]} · 체력 ${Math.round(c.hp * STAGES[joinSt].stat)} · 공격 ${Math.round(c.atk * STAGES[joinSt].stat)}</p><p class="quote">“${c.join}”</p>
          <ul class="tags">${cb.map(tag=>`<li>${tag}</li>`).join('')}${syn.bonus > now.bonus ? `<li class="syn">${TEMPERS[t].name} ${same}명 → 시너지 +${pc(syn.bonus)}</li>` : same > 1 ? `<li>${TEMPERS[t].name} ${same}명째</li>` : ''}${nf && c.row === 'front' ? '<li class="syn">전열을 맡아 줘요</li>' : ''}</ul>
          ${c.temper === 'prism' ? `<div class="tpick" role="radiogroup" aria-label="성격 선택">${TEMPER_KEYS.map(k => `<button role="radio" aria-checked="${t === k}" class="${t === k ? 'on' : ''}" data-a="tpick" data-id="${id}" data-t="${k}" style="--c:${TEMPERS[k].color}">${TEMPERS[k].name}</button>`).join('')}</div>` : ''}
          <p class="sline"><b>${c.adlib.name}</b> ${fxList(c.adlib.fx, STAGES[joinSt].skill)}</p><p class="sline"><b>${c.ult.name}</b> ${fxList(c.ult.fx, STAGES[joinSt].skill)}</p>
          <button class="btn" data-a="recruit" data-id="${id}">${c.name} 영입</button></article>`; }).join('')}</div></section>`;
  };
  ACT.tpick = d => { pick[d.id] = d.t; draw(); };
  ACT.recruit = d => { const c = CHARS[d.id]; G.act--; recruit(G, d.id, pick[d.id]); G.act++; G.pending = null; G.cands = null; saveRun(); sfx('grow'); toast(`<b>${c.name}</b> 합류! “${c.join}”`); mapScreen(); };
  draw();
}

/* ── 결과 리포트 ── */
function endScreen(win) {
  const S = G.stats, lead = CHARS[G.lead], m = G.party[0], notes = PARTY_NOTES.filter(n => G.notes[n.id]), syn = partySynergy(G);
  G.done = win ? 'win' : 'lose'; store.set(SAVE, null);
  const r = REC[G.lead] = REC[G.lead] || { clears: 0, stars: 0, notes: 0 }; if (win) r.clears++; r.stars = Math.max(r.stars, S.stars); r.notes = Math.max(r.notes, notes.length); store.set(SAVE_R, REC);
  const dShare = S.dmg ? S.leadDmg / S.dmg : 0, tShare = S.taken ? S.leadTaken / S.taken : 0, hShare = S.heal ? S.leadHeal / S.heal : 0;
  const head = lead.role === 'dealer' ? `파티 피해의 <b>${pc(dShare)}</b>를 ${lead.name} 혼자 냈어요.` : lead.role === 'tank' ? `파티가 받은 피해의 <b>${pc(tShare)}</b>를 ${lead.name}가 받아 냈어요.` : `파티 회복·보호막의 <b>${pc(hShare)}</b>가 ${lead.name}에게서 나왔어요.`;
  renderTop();
  $('#screen').innerHTML = `<section class="report" style="--c:${TEMPERS[lead.temper].color}">
    <div class="rhead"><div class="leadart"><img src="${bodyURL(G.lead)}" alt=""><div class="spot"></div></div><div><p class="eyebrow">${win ? '커튼콜 · 리허설 완주' : `${ACTS[Math.min(G.act, 5)].name}에서 막이 내렸어요`}</p><h1>당신이 직접 써 본 ${lead.name}</h1><p class="quote">“${win ? lead.lines.win : '…다음엔 더 잘할 수 있어. 한 번만 더 해 보자.'}”</p><p class="lede">${head}</p></div></div>
    <div class="rgrid">
      <div class="stat"><b>${pc(dShare)}</b><span>피해 비중</span></div><div class="stat"><b>${pc(tShare)}</b><span>받아 낸 피해</span></div><div class="stat"><b>${pc(hShare)}</b><span>회복·보호막 비중</span></div>
      <div class="stat"><b>${Math.round(S.best).toLocaleString()}</b><span>가장 센 한 방</span></div><div class="stat"><b>${S.adlib}</b><span>${lead.adlib.name}</span></div><div class="stat"><b>${S.ult}</b><span>${lead.ult.name}</span></div>
      <div class="stat"><b>${S.mvp}/${S.battles}</b><span>전투 MVP</span></div><div class="stat"><b>★${S.stars}</b><span>보스 별 합계</span></div>
    </div>
    <article class="panel"><p class="eyebrow">키울수록 달라진 비중</p><h3>전투마다 ${lead.name}가 ${lead.role === 'tank' ? '낸' : '낸'} 피해 비중</h3>
      <div class="spark">${S.log.map(l => `<i class="${l.type}" style="height:${Math.max(4, l.share * 100)}%" title="${ACTS[l.act].name} ${NODE[l.type]} ${pc(l.share)}"></i>`).join('') || '<span class="small">기록된 전투가 없어요.</span>'}</div>
      <p class="small">막대 하나가 전투 한 번. 왼쪽은 혼자였던 1막, 오른쪽으로 갈수록 동료가 늘어요. 진한 막대는 보스전.</p></article>
    <div class="underm">
      <article class="panel notepanel"><p class="eyebrow">파티 연구 노트 ${notes.length}/${PARTY_NOTES.length}</p><h3>이번 파티의 성과</h3><ul class="notes">${PARTY_NOTES.map(n => `<li class="${G.notes[n.id] ? 'done' : ''}"><i></i><div>${n.text}${G.notes[n.id] ? `<q>${n.story}</q>` : ''}</div></li>`).join('')}</ul></article>
      <article class="panel"><p class="eyebrow">함께한 파티</p><h3>${syn.bonus ? `${TEMPERS[syn.temper].name} ${syn.count}명 시너지` : '성격 혼합 파티'}</h3><div class="pchips">${G.party.map(x => `<span class="pchip" style="--c:${TEMPERS[x.temper].color}"><img src="${faceURL(x.id)}" alt=""><span>${CHARS[x.id].name}</span>${pips(x.stage)}</span>`).join('')}</div>
        <p class="small">${TEMPER_KEYS.map(t=>({t,n:G.party.filter(m=>m.temper===t).length})).filter(x=>x.n).map(x=>`${TEMPERS[x.t].name} ${x.n}명`).join(' · ')}</p></article>
    </div>
    <article class="panel notepanel"><p class="eyebrow">인게임 업적</p><h3>아이리스 업적 ${LEAD_ACHIEVEMENTS.filter(n=>G.achievements?.[n.id]).length}/${LEAD_ACHIEVEMENTS.length}</h3>${achievementList()}<p class="small">획득 성장 재화 ${LEAD_ACHIEVEMENTS.filter(n=>G.achievements?.[n.id]).reduce((s,n)=>s+n.reward,0)}개</p></article><p class="thesis">머리로 아는 것과 직접 해 본 것은 다르다.</p>
    <div class="row center"><button class="btn big" data-a="again">${lead.name}로 한 번 더</button><button class="btn ghost" data-a="other">타이틀로</button></div>
  </section>`;
  $('#screen').scrollTop = 0;
}
ACT.again = () => { SEL.lead = G.lead; G = null; ACT.start(); };
ACT.other = () => { G = null; title(); };

ACT.help = () => modal(`<p class="eyebrow">도움말</p><h2>한 판의 규칙</h2>
  <div class="help"><div><h4>전투</h4><p>자동으로 싸워요. 전열은 앞에서 맞고, 중열·후열은 뒤에서 때려요. SP가 차면 <b>저학년 스킬</b>이, 대기시간이 끝나면 <b>고학년 스킬</b>이 자동 발동해요. 수동 스킬 조작은 없어요. 90초를 넘기거나 전원이 쓰러지면 패배. 한 판에 재도전은 2번까지.</p></div>
  <div><h4>성격 상성</h4><p>${tp('ember')} → ${tp('sun')} → ${tp('frost')} → ${tp('ember')} 순으로 강하고, ${tp('gale')} ↔ ${tp('shade')}는 서로에게 강해요. 유리하면 피해 ×${AFF_GOOD}, 불리하면 ×${AFF_BAD}. 발밑 그림자 색이 그 유닛의 성격이에요.</p></div>
  <div><h4>성격 시너지</h4><p>같은 성격이 2 · 4 · 6명이면 아군 전원의 체력과 주는 피해가 +${SYNERGY.slice().reverse().map(x=>Math.round(x[1]*100)).join(' · ')}%.</p></div>
  <div><h4>성장</h4><p>${STAGES.map((s, i) => `<b>${s.name}</b>${i < 3 ? ` (다음 단계 성장 재화 ${s.cost})` : ''}: ${s.note}`).join('<br>')}</p></div>
  <div><h4>성장 재화</h4><p>전투 승리, 보스(별을 높게 고를수록 많이), 이벤트 선물, 아이리스 인게임 업적으로 얻어요. 쓸 곳은 성장뿐이에요.</p></div></div>
  <button class="btn" data-a="close">닫기</button>`, 'wide');

function boot() { { const saved = store.get(SAVE_O) || {}; OPT = {speed: [1,2,3].includes(saved.speed) ? saved.speed : 1, sound: saved.sound !== false}; } REC = store.get(SAVE_R) || {}; title(); }

document.addEventListener('error',e=>{const el=e.target;if(el.tagName==='IMG'&&!el.dataset.portFallback){const c=Object.values(CHARS).find(x=>x.portrait===el.getAttribute('src'));if(c){el.dataset.portFallback='1';el.src=fallbackFace(c.id);}}},true);
