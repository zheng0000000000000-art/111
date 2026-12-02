/*
 * 영입 로그라이트 프로토타입 — 게임 규칙 (화면 없음)
 * 제안서: trickcal/2-proposal.md  (규칙 R1~R11, 수치 T1~T7)
 * 사도 데이터는 units.js (실제 사도를 본뜸, 수치는 프로토타입용 — 프로토타입 0절).
 * 스킬·패시브는 효과 블록(units.js 맨 위 설명)으로 돌아간다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./units.js'), require('./combat-core.js'), require('./data/combat-content.json'));
  else root.Game = factory(root.Units, root.TrickcalCombat, root.CombatContent);
})(typeof self !== 'undefined' ? self : this, function (UnitData, CombatCore, Content) {
  'use strict';

  // ───────────────────────── 수치 (제안서 8장 T번호) ─────────────────────────
  // 전투/콘텐츠 규칙은 데이터 테이블에서 읽는다. 코드 변경 없이 수치 갱신 가능.
  const CONFIG = Content.config;
  const ARTIFACTS = Content.artifacts;
  const SPELLS = Content.spells;
  const ITEMS = SPELLS;

  // ───────────────────────── 사도 (units.js) ─────────────────────────
  const TAG_NAMES = Content.tagNames;
  const FOE_EFFECTS = new Set(Content.status.foeEffects);
  function unitTags(u) {
    const tags = new Set();
    const add = list => (list || []).forEach(e => { if (TAG_NAMES[e.type]) tags.add(TAG_NAMES[e.type]); });
    if (u.low) add(u.low.effects);
    if (u.high) add(u.high.effects);
    if (u.passive) { add(u.passive.start); if (u.passive.onAttack) add(u.passive.onAttack.effects); }
    return [...tags];
  }
  const UNITS = UnitData.UNITS.map(u => Object.assign({}, u, { tags: unitTags(u) }));
  const NORMAL_UNITS = UNITS.filter(u => !u.hostOnly);                // 엘다인 포함, 모든 사도 동등한 영입 후보
  const ELDAIN_UNITS = UNITS.filter(u => u.eldain && !u.hostOnly);    // 도감 분류용 (전투 후보 특별 취급 없음)
  const HOST_POOL = UNITS.filter(u => !u.eldain);                     // 무작위 호스트 후보: 엘다인을 뺀 전체 (11-26)
  const unitById = Object.fromEntries(UNITS.map(u => [u.id, u]));

  // ───────────────────────── 난수 (판마다 무작위, 시드는 기록용) ─────────────────────────
  function rng(seed) {
    let a = seed >>> 0;
    const f = function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.int = n => Math.floor(f() * n);
    f.pick = arr => arr[Math.floor(f() * arr.length)];
    f.shuffle = arr => { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    return f;
  }

  // ───────────────────────── 판 상태 ─────────────────────────
  function newRun(seed, opts) {
    seed = (seed == null ? Math.floor(Math.random() * 2 ** 31) : seed) >>> 0;
    opts = opts || {};
    const r = rng(seed);
    // 호스트: 기본은 이번 회차 호스트. 무작위 호스트(첫 완주 뒤 열림)는 엘다인을 뺀 전체에서
    const hostId = opts.hostId || (opts.randomHost ? r.pick(HOST_POOL).id : CONFIG.HOST.unitId);
    const host = { uid: 0, id: hostId, grade: CONFIG.T4.fixedApostleGrade, host: true };
    return {
      seed, r, hostId, randomHost: !!opts.randomHost,
      stage: 1, step: 0, endless: false,
      party: [host], nextUid: 1,
      items: [], // 고른 스펠 (파티 전체)
      bag: [], nextArt: 1, coins: CONFIG.T3.startCoins, shop: null, shopSeen: false,
      phase: 'boss-select', // boss-select → path → (battle → spell | shop) … → boss → recruit → boss-select …
      bossChoices: null, chosenBoss: null, nodeChoices: null, itemChoices: null,
      log: [], achievements: new Set(), over: false, cleared: false,
      battles: 0, lastGain: null, opts,
    };
  }

  function partyCounts(run, extraEmblem) {
    const counts = {};
    for (const m of run.party) { const el = memberEl(m); if (el === '공명') continue; counts[el] = (counts[el] || 0) + 1; }
    // A2 성격 추가는 편성 인원이 아닌 시너지 카운트에만 적용한다.
    if(CONFIG.T4.enableAside && CONFIG.T4.asideGrade>=2) for(const m of run.party){const extra=unitById[m.id].aside?.a2?.elementExtra||0;const el=memberEl(m);if(extra&&el!=='공명')counts[el]=(counts[el]||0)+extra;}
    // R11 호스트 규칙: bond
    if (CONFIG.HOST.rule === 'bond') {
      const hostEl = unitById[run.hostId].element;
      const sameAsHost = run.party.filter(m => !m.host && unitById[m.id].element === hostEl).length;
      if (sameAsHost > 0) counts[hostEl] += 1;
    }
    // 성격의 카드: 그 성격을 시너지 계산에서 1명 더
    if (CONFIG.T4.enableSpells) for (const sp of run.items) if (sp.fx.elementPlus) counts[sp.fx.elementPlus] = (counts[sp.fx.elementPlus] || 0) + 1;
    return counts;
  }

  // 공명 사도: 영입할 때 성격을 하나 골라 그 성격으로 쓴다 (11-30 사용자 확인)
  function memberEl(m) { return m.el || unitById[m.id].element; }
  function isResonance(id) { return unitById[id] && unitById[id].element === '공명'; }
  // 고르지 않았을 때 기본값: 파티에서 가장 많은 성격 (같으면 호스트 성격)
  function suggestEl(run) {
    const c = {}; run.party.forEach(m => { const e = memberEl(m); if (e !== '공명') c[e] = (c[e] || 0) + 1; });
    const host = unitById[run.hostId].element; let best = host, n = -1;
    for (const e of CONFIG.T5.elements) { const v = (c[e] || 0) + (e === host ? 0.5 : 0); if (v > n) { n = v; best = e; } }
    return best;
  }

  function synergyBonus(count) {
    let b = 0;
    for (const s of CONFIG.T5.synergy) if (count >= s.count) b = s.bonus;
    return b;
  }

  function itemSum(run, key) { return CONFIG.T4.enableSpells ? run.items.reduce((s, i) => s + (i.fx[key] || 0), 0) : 0; }

  // R0. 시너지 파티 목록
  function r0Parties(run) { return (run.hostId === CONFIG.HOST.unitId && !run.randomHost) ? CONFIG.R0.parties : []; }
  function r0Members(p) { return p.core.concat(p.oneOf); }
  function r0PartyOf(run, id) { return r0Parties(run).filter(p => r0Members(p).includes(id)).map(p => p.name); }
  // 아직 필요한 목록 사도 (oneOf는 한 명이 이미 있으면 필요 없음)
  function r0Needed(run) {
    const have = new Set(run.party.map(m => m.id)); const need = new Set();
    for (const p of r0Parties(run)) {
      p.core.forEach(id => { if (!have.has(id)) need.add(id); });
      if (!p.oneOf.some(id => have.has(id))) p.oneOf.forEach(id => need.add(id));
    }
    return [...need];
  }
  function r0Progress(run) {
    const have = new Set(run.party.map(m => m.id));
    return r0Parties(run).map(p => ({ id: p.id, name: p.name, idea: p.idea, why: p.why,
      count: 1 + p.core.filter(id => have.has(id)).length + (p.oneOf.some(id => have.has(id)) ? 1 : 0), total: 2 + p.core.length }));
  }

  // R3. 보스 후보 만들기
  function rollBossChoices(run) {
    const r = run.r;
    const inParty = new Set(run.party.map(m => m.id));
    let pool = r.shuffle(NORMAL_UNITS.filter(u => !inParty.has(u.id)));
    const choices = [];
    if (CONFIG.HOST.rule === 'bond' && CONFIG.HOST.guaranteeSame) {
      const hostEl = unitById[run.hostId].element;
      const same = pool.find(u => u.element === hostEl);
      if (same) { choices.push(same); pool = pool.filter(u => u !== same); }
    }
    // R0: 목록 사도가 남아 있다면 후보 중 최소 1명을 보장한다.
    // 직접 선택할지 여부는 플레이어에게 맡기므로 특정 조합을 강제하지 않는다.
    const need = r0Needed(run).filter(id => !inParty.has(id));
    const guaranteedListedId = need.length ? r.pick(need) : null;
    if (guaranteedListedId) {
      choices.push(unitById[guaranteedListedId]);
      pool = pool.filter(u => u.id !== guaranteedListedId);
    }
    while (choices.length < CONFIG.T2.candidates && pool.length) choices.push(pool.shift());
    run.bossChoices = r.shuffle(choices).map(u => ({ id: u.id, tier: rollTier(r) }));
    return run.bossChoices;
  }

  // 보스의 강함 배율과 영입했을 때 학년
  function bossMult(b) { return CONFIG.T6.tierMult[b.tier - 1]; }
  function bossGrade(b) { return CONFIG.T6.tierGrade[b.tier - 1]; }
  function rollTier(r) {
    const w = CONFIG.T2.tierWeights; let x = r() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < w.length; i++) { if ((x -= w[i]) < 0) return i + 1; }
    return 1;
  }

  // R6. 갈림길 칸 만들기
  function rollNodes(run) {
    const r = run.r; const T1 = CONFIG.T1;
    // 1구간은 전투 칸만 (첫 구간에서 스펠과 코인을 모으는 구간)
    if (run.stage === 1 && !run.endless && T1.firstStageBattleOnly) { run.nodeChoices = ['battle']; return run.nodeChoices; }
    const nodes = [];
    for (let i = 0; i < T1.nodeChoices; i++) nodes.push(r() < T1.battleNodeRate ? 'battle' : 'shop');
    if (nodes.length > 1 && nodes.every(n => n === nodes[0])) nodes[r.int(nodes.length)] = nodes[0] === 'battle' ? 'shop' : 'battle';
    run.nodeChoices = nodes; return nodes;
  }

  // 등급 비중으로 카드 n장 (같은 카드 없이)
  function drawCards(run, list, n) {
    const r = run.r; const out = []; let pool = list.slice();
    while (out.length < n && pool.length) {
      const w = pool.map(c => (CONFIG.T3.gradeWeights[c.grade] || 1) * (c.weight || 1));
      let x = r() * w.reduce((a, b) => a + b, 0); let i = 0;
      for (; i < pool.length - 1; i++) { if ((x -= w[i]) < 0) break; }
      out.push(pool[i]); pool.splice(i, 1);
    }
    return out;
  }
  function rollItems(run) { run.itemChoices = drawCards(run, SPELLS, CONFIG.T3.spellPick); return run.itemChoices; }
  function rollShop(run) { run.shop = drawCards(run, ARTIFACTS, CONFIG.T3.shopSize).map(c => ({ card: c, sold: false })); return run.shop; }

  // ───────────────────────── 전투 (R8, 침략 규칙 단순화) ─────────────────────────
  function stageMult(run) {
    const s = run.stage - 1; const base = CONFIG.T1.baseStages;
    if (run.stage <= base) return 1 + CONFIG.T6.stageScale * s;
    // 무한 구간: 기본 구간 끝의 강함에서 구간마다 저주가 한 단계씩 쌓여 곱으로 커진다 → 언젠가는 끝난다
    return (1 + CONFIG.T6.stageScale * (base - 1)) * Math.pow(1 + CONFIG.T6.curse, curseLevel(run));
  }

  function curseLevel(run) { return Math.max(0, run.stage - CONFIG.T1.baseStages); }

  function makeFighter(unitId, grade, mods) {
    const u = unitById[unitId], R = CONFIG.T4.roles[u.role];
    const base = u.baseline && u.baseline.base;
    const sp = u.baseline && u.baseline.sp;
    // 실측 3성 100레벨을 전투 보드의 기존 좌표계로 환산한다.
    // 환산 계수는 밸런싱 가정이며 원작의 공식 스탯 공식이 아니다.
    let hp = base ? Math.round(base.hp / CONFIG.T4.statScale.hp) : Math.round(R.hp * ((u.stat && u.stat.hp) || 1));
    const rawAttack = base ? (u.attackType === 'magic' ? base.magicAtk : base.physicalAtk) : null;
    let atk = base ? rawAttack / CONFIG.T4.statScale.atk : R.atk * ((u.stat && u.stat.atk) || 1);
    const physicalDef = base ? base.physicalDef / CONFIG.T4.statScale.def : R.def;
    const magicDef = base ? base.magicDef / CONFIG.T4.statScale.def : R.def;
    const a1=CONFIG.T4.enableAside&&CONFIG.T4.asideGrade>=1&&u.aside?.a1?.verification==='source-confirmed'?u.aside.a1:{};
    hp=Math.round(hp*(1+(a1.hpPct||0))); atk*=1+(a1.atkPct||0);
    const rate = sp && sp.max > 0 && sp.initial !== null && sp.perTick !== null ? 100 / sp.max : null;
    return {
      id: unitId, name: u.name, element: mods.el || u.element, role: u.role, row: u.row != null ? u.row : R.row, grade,
      maxHp: hp, hp, shield: 0, atk, attackType: u.attackType || 'physical',
      physicalDef, magicDef, def: u.attackType === 'magic' ? magicDef : physicalDef,
      criticalStat: base ? base.critical : 0, criticalDamage: base ? base.criticalDamage : 0,
      criticalResist: base ? base.criticalResist : 0, criticalDamageResist: base ? base.criticalDamageResist : 0,
      spd: R.spd, cd: R.spd * 0.5,
      sp: rate === null ? 0 : sp.initial * rate,
      spRegenPerSec: rate === null ? CONFIG.T4.spRegenPerSec : sp.perTick * rate,
      spHitGain: rate === null ? 0 : sp.perHit * rate, spScale: rate===null?(unitId==='아이리스'?0.25:1):rate,
      statSource: base ? 'measured' : 'role-fallback',
      spSource: rate === null ? 'fallback' : 'sheet',
      art: null, low: u.low || null,
      high: u.high && grade >= CONFIG.T4.highSkillGrade ? u.high : null,
      passive: u.passive || null, hcd: u.high ? u.high.cd : 0,
      asideA2:CONFIG.T4.enableAside&&CONFIG.T4.asideGrade>=2?u.aside?.a2:null,
      status: [], metrics: {damage:0, healing:0, taken:0}, boss: !!mods.boss, host: !!mods.host,
    };
  }

  // 태그 시너지: 파티에서 같은 태그를 가진 인원 수 → 태그별 배율
  function tagCounts(run) {
    const c = {};
    for (const m of run.party) for (const t of (unitById[m.id].tags||[])) c[t] = (c[t] || 0) + 1;
    return c;
  }
  function tagAmp(run) {
    const amp = {}; const c = tagCounts(run);
    for (const t of Object.keys(c)) {
      let b = 0; for (const s of CONFIG.T5.tagSynergy) if (c[t] >= s.count) b = s.bonus;
      if (b) amp[t] = 1 + b;
    }
    return amp;
  }

  // 덱 전원이 받는 시너지 합계 (트릭컬 방식)
  function teamSynergy(run) {
    const counts = partyCounts(run);
    return Object.values(counts).reduce((sum, n) => sum + synergyBonus(n), 0);
  }

  function buildPlayerTeam(run) {
    const syn = teamSynergy(run);
    return run.party.map(m => {
      const f = makeFighter(m.id, m.grade, {el:m.el, host:m.host});
      f.synergyDamage = syn;
      return f;
    });
  }

  // 독립 몬스터 데이터. 사도 데이터·고유 스킬을 뽑아서 적으로 재사용하지 않는다.
  const MONSTERS = Content.monsters;
  const ENCOUNTERS = Content.encounters;
  const encounter = run => ENCOUNTERS[Math.min(run.stage, ENCOUNTERS.length)-1];
  const enemyBoss = run => MONSTERS[encounter(run).boss];
  function makeMonster(id, hpScale=1, atkScale=1, boss=false, grade=1) {
    const m=MONSTERS[id]; const hp=Math.round(m.hp*hpScale);
    return { id:'monster-'+id, name:m.name, label:m.label, element:m.element, role:m.role, row:m.row, grade,
      maxHp:hp, hp, atk:m.atk*atkScale, def:m.def, spd:m.spd, cd:m.spd*.5, sp:0, shield:0,
      low:m.low, high:grade>=CONFIG.T4.highSkillGrade ? m.high : null, hcd:m.high ? m.high.cd*.5 : 0, spRegenPerSec: CONFIG.T4.spRegenPerSec,
      status:[], metrics: {damage:0, healing:0, taken:0}, boss, monster:true, host:false };
  }
  function buildEnemyTeam(run, kind) {
    // 체험전은 적 편성·수치 모두 고정. 기존 모험도 구간·칸별로 편성 전체를 지정한다.
    if (kind==='trial') return [
      makeMonster('bramble',6.5,0.35,true,4),
      makeMonster('seed',1.5,0.35), makeMonster('spore',1.5,0.35),
    ];
    const e=encounter(run), t=CONFIG.T6;
    const sm=stageMult(run)*(run.stage===1 && !run.endless ? t.firstStageMult : 1); // 1구간은 무조건 이기는 정도
    if (kind!=='boss') return e.packs[run.step % e.packs.length].map(id=>makeMonster(id,sm*t.normalHp,sm*t.normalAtk));
    const size=run.party.length, b=run.chosenBoss, tm=bossMult(b);
    return [makeMonster(e.boss,sm*tm*(t.bossHpBase+t.bossHpPerMember*size),sm*tm*(t.bossAtkBase+t.bossAtkPerMember*size),true,bossGrade(b)),
      ...e.adds.map(id=>makeMonster(id,sm*t.addHp,sm*t.addAtk))];
  }

  function measureIris(cfg={},seed=42){const run=newRun(seed,{hostId:'아이리스',irisMeasure:cfg});const b=simulateBattle(run,'trial',false);const f=b.A[0],q=f.iris;return {time:b.time,damage:f.metrics.damage,low:q.low,high:q.high,enhanced:q.enhanced,firstLow:q.firstLow,proudPct:100*q.proudTime/b.time,markDamage:q.markDamage};}
  const TRIAL_PARTIES = {
    a:['에르핀','벨벳','셰럼'], b:['에르핀','벨벳','뮤트'],
  };
  function playTrial(key) {
    if (key!=='a' && key!=='b') throw new RangeError('Unknown trial party');
    const run=newRun(3,{hostId:'에르핀',frames:true,trial:true});
    run.party=TRIAL_PARTIES[key].map((id,uid)=>({uid,id,grade:CONFIG.T4.fixedApostleGrade,host:uid===0}));
    const bt=simulateBattle(run,'trial',true);
    bt.trial.key=key;
    return bt;
  }

  function playCustomTrial(ids) {
    if (!Array.isArray(ids) || ids.length < 1 || ids.length > CONFIG.T1.partyMax)
      throw new RangeError('Choose 1 to 6 apostles');
    const unique = new Set(ids);
    if (unique.size !== ids.length || ids.some(id => !unitById[id]))
      throw new RangeError('Unknown or duplicated apostle');
    const run = newRun(3, {hostId:ids[0],frames:true,trial:true});
    run.party = ids.map((id,uid)=>({uid,id,grade:CONFIG.T4.fixedApostleGrade,host:uid===0}));
    const bt = simulateBattle(run,'trial',true);
    bt.trial = null;
    return bt;
  }

  // 트릭컬 노트 공개 계산기에서 대조한 곡선. 출처: https://tr.triple-lab.com/dealdesc
  // 계산기와 같은 입력/계수만 재현. 본편 내부 구현이나 실측 사도/적 스탯을 뜻하지 않는다.
  const combatReference = CombatCore;

  function elemMult(att, def, advPlus) {
    const s = CONFIG.T5.strongAgainst;
    if (s[att.element] && s[att.element].includes(def.element)) return CONFIG.T5.advantage + (advPlus || 0);
    if (s[def.element] && s[def.element].includes(att.element)) return CONFIG.T5.disadvantage;
    return 1;
  }

  function pickTarget(foes) {
    const alive = foes.filter(f => f.hp > 0);
    if (!alive.length) return null;
    const taunter = combatReference.statusRules.forcedTauntTarget(alive);
    if (taunter) return taunter;
    const front = Math.min(...alive.map(f => f.row));
    return alive.filter(f => f.row === front).sort((a, b) => a.hp - b.hp)[0];
  }

  // 전투를 끝까지 계산하고, 화면 재생용 프레임을 돌려준다
  function simulateBattle(run, kind, wantFrames) {
    const T4 = CONFIG.T4; const dt = 0.1; const r = run.r;
    const A = buildPlayerTeam(run); const B = buildEnemyTeam(run, kind);
    if(run.opts.irisMeasure){const f=A[0], cfg=run.opts.irisMeasure; f.spRegenPerSec+=cfg.sp||0; if(cfg.cdr)f.high={...f.high,cd:f.high.cd*(1-cfg.cdr)};if(cfg.damage)f.synergyDamage+=cfg.damage; B.splice(0,B.length,makeMonster('bramble',10000,0,true,4));B[0].atk=0;B[0].low=null;B[0].high=null;}
    for(const f of A)if(f.id==='아이리스')f.iris={proud:false,zone:null,low:0,high:0,enhanced:0,firstLow:null,proudTime:0,markDamage:0,basic:0};
    const burstPct = itemSum(run, 'burstPct'), healPct = itemSum(run, 'healPct');
    const bossDmg = 0, advPlus = 0; // (예전 사기템 효과, 카드 체계에는 없음)
    const amp = tagAmp(run);
    const frames = []; const events = []; const moments = []; const feedback = [];
    const trial = kind==='trial' ? { shield:0, absorbed:0, mitigated:0, sp:0, casts:0 } : null;
    const note = (type, src, dst, value, label) => {
      if (!trial) return;
      if (type==='cast' && src.host && label==='마력탄 폭주') trial.casts++;
      else if (type==='shield' && dst.host && src!==dst) trial.shield+=value;
      else if (type==='absorb' && dst.host) trial.absorbed+=value;
      else if (type==='mitigate' && dst.host) trial.mitigated+=value;
      else if (type==='sp' && dst.host && src!==dst) trial.sp+=value;
      else return;
      moments.push({type,source:src.name,target:dst.name,value,label});
    };
    const snap = () => ({ a: A.map(f => [f.hp, f.shield, f.sp]), b: B.map(f => [f.hp, f.shield, f.sp]) });
    if (wantFrames) frames.push({ t: 0, s: snap(), e: [], fx: [] });
    let t = 0;

    const sumStatus = (f, kind2) => f.status.reduce((v, x) => v + (x.kind === kind2 ? x.value : 0), 0);
    const has = (f, kind2) => f.status.some(x => x.kind === kind2);
    const alive = list => list.filter(x => x.hp > 0);
    const lowest = list => alive(list).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
    const weak = list => alive(list).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
    const healCut = f => f.status.reduce((m, x) => x.kind === 'bleed' ? Math.max(m, x.heal) : m, 0);
    const back = list => { const al = alive(list); if (!al.length) return null; const m = Math.max(...al.map(x => x.row)); return al.filter(x => x.row === m).sort((x, y) => x.hp - y.hp)[0]; };

    const adjustedAtk = f => Math.max(0, (f.atk + sumStatus(f,'atkFlat'))*(1+sumStatus(f,'atkUp')-sumStatus(f,'atkDown')));
    const resolveDamage = (atk,f,target,mult,isPlayer,isSkill) => {
      const defenseCut = sumStatus(target,'defDown');
      const result = combatReference.damage({
        atk: atk*T4.referenceAtkUnit, def: Math.max(0,target.def*T4.referenceDefUnit-defenseCut),
        physicalDef: Math.max(0,(target.physicalDef??target.def)*T4.referenceDefUnit-defenseCut), magicDef: Math.max(0,(target.magicDef??target.def)*T4.referenceDefUnit-defenseCut),
        attackType: f.attackType || 'physical', mult,
        element: elemMult(f,target,isPlayer?advPlus:0),
        dealt: sumStatus(f,'damageUp')+(f.synergyDamage||0)+(f.asideDamage||0)+(isSkill?(f.asideSkill||0)+sumStatus(f,'skillUp'):sumStatus(f,'basicUp'))+(isSkill&&isPlayer?burstPct:0)+(isPlayer&&target.boss?bossDmg:0),
        taken: sumStatus(target,'vuln')+(isSkill?sumStatus(target,'skillVuln'):0), takenReduction: (target.asideReduction || 0) + (f.attackType==='physical' ? target.asidePhysicalReduction || 0 : 0),
        critical: (f.criticalChance>0 || (f.criticalStat>0 && target.criticalResist>0))
          ? combatReference.rollCritical({chance:f.criticalChance>0?f.criticalChance:undefined,critical:f.criticalStat,resistance:target.criticalResist},r) : false,
        criticalDamage: (f.criticalDamage || 0)*(1+sumStatus(f,'critDamageUp')), criticalResist: target.criticalDamageResist || target.criticalResist || 0,
        finalReduction: has(target,'invulnerable')?1:(target.finalReduction || 0), // 모드별 보정 확인 전에는 0
      });
      // 작은 정수 HP와 최소 1 피해는 데모 규칙. 검증되지 않은 한국판 치확은 사용하지 않는다.
      return atk>0 && mult>0 && !has(target,'invulnerable') ? Math.max(1,Math.round(result/T4.referenceAtkUnit)) : 0;
    };

    // 아티팩트 저체력 발동 (판마다 한 번씩)
    const lowCheck = tg => {
      const a = tg.art; if (!a || tg.hp <= 0) return;
      if (a.lowRegen && !tg._lowRegen && tg.hp <= tg.maxHp * a.lowRegen.th) {
        tg._lowRegen = true; tg.status.push({ kind: 'regen', value: 0, pct: a.lowRegen.pct, t: a.lowRegen.dur, acc: 0 }); events.push(`${tg.name} 아티팩트: 회복 시작`);
      }
      if (a.lowShield && !tg._lowShield && tg.hp <= tg.maxHp * a.lowShield.th) {
        tg._lowShield = true; const amt = Math.round(tg.maxHp * a.lowShield.pct); tg.shield += amt;
        tg.status.push({ kind: 'tshield', value: 0, amt, t: a.lowShield.dur }); events.push(`${tg.name} 아티팩트: 보호막 ${amt}`);
      }
    };

    // 시간제 보호막이 소진되거나 만료되면 발동하는 공통 효과.
    // 다중 보호막의 개별 피격 순서는 전투 엔진 수준의 근사 판정이다.
    const burstShield = record => {
      if (record.fired) return;
      record.fired = true;
      const source=record.source, enemyTeam=A.includes(source)?B:A;
      for (const enemy of alive(enemyTeam)) {
        if (record.mult) hit(source,enemy,record.mult,A.includes(source),true);
        if (record.defenseCut) combatReference.statusRules.apply(enemy,{kind:'defDown',value:record.defenseCut,t:record.debuffDur||10});
        if (record.attackCut) combatReference.statusRules.apply(enemy,{kind:'atkDown',value:record.attackCut,t:record.debuffDur||6});
      }
      events.push(`${source.name} 보호막 종료 후 효과 발동`);
    };

    // 피해 한 번 (평타·스킬 공통)
    const hit = (f, target, mult, isPlayer, isSkill, noMark=false) => {
      let dmg=resolveDamage(adjustedAtk(f),f,target,mult,isPlayer,isSkill);
      const guards=target.status.filter(x=>x.kind==='mitigate' && (x.hits===undefined || x.hits>0) && (!x.attackType || x.attackType===f.attackType));
      const protection=1-guards.reduce((remain,x)=>remain*(1-x.value),1);
      if(target.channel?.reduction) {
        const before=dmg; dmg=Math.max(0,Math.round(dmg*(1-target.channel.reduction)));
        note('mitigate',target,target,before-dmg,'시전 중 피해 감소');
      }
      if(protection>0) {
        const before=dmg; dmg=Math.max(0,Math.round(dmg*(1-protection)));
        const src=guards[0]?.source||target;
        note('mitigate',src,target,before-dmg,'받는 피해 감소');
        for(const x of guards)if(x.hits!==undefined)x.hits--;
        target.status=target.status.filter(x=>x.kind!=='mitigate'||x.hits===undefined||x.hits>0);
      }
      const absorbed = Math.min(target.shield, dmg); target.shield -= absorbed;
      for(const record of target.status.filter(x=>x.kind==='tshield')){const used=Math.min(record.amt,Math.max(0,absorbed-(target._shieldAccounted||0)));record.amt-=used;target._shieldAccounted=(target._shieldAccounted||0)+used;} target._shieldAccounted=0;
      if (absorbed) {
        note('absorb', f, target, absorbed, '');
        let remainingAbsorb=absorbed;
        for(const record of target.status.filter(x=>x.kind==='shieldBurst' && !x.fired)) {
          const takenFromRecord=Math.min(record.remaining,remainingAbsorb);
          record.remaining-=takenFromRecord;remainingAbsorb-=takenFromRecord;
          if(record.remaining<=0) burstShield(record);
          if(remainingAbsorb<=0)break;
        }
      }
      const taken = dmg - absorbed;
      const previousHp = target.hp;
      target.hp = Math.max(0, target.hp - taken);
      f.metrics.damage += absorbed + previousHp - target.hp;
      target.metrics.taken += previousHp - target.hp;
      if (wantFrames && (previousHp > target.hp || absorbed > 0)) {
        const ally = A.indexOf(target), enemy = B.indexOf(target);
        const boosted = (f.synergyDamage || 0) > 0 || sumStatus(f,'atkUp') > 0 || sumStatus(f,'damageUp') > 0 || elemMult(f,target,0) > 1;
        feedback.push({type:'damage',side:ally >= 0?'a':'b',index:ally >= 0?ally:enemy,
          amount:previousHp-target.hp,absorbed,boosted:boosted && previousHp > target.hp,skill:!!isSkill,source:f.name});
      }
      if (target.art) { // 아티팩트: 피격 누적 · 저체력 발동
        if (target.art.mace && (target._hits = (target._hits || 0) + 1) >= target.art.mace.n) { target._hits = 0; target._maceReady = true; }
        lowCheck(target);
      }
      const thorn = sumStatus(target, 'thorn');
      if (thorn > 0 && taken > 0 && f.hp > 0) { const back2 = Math.max(1, Math.round(taken * thorn)); const before=f.hp; f.hp = Math.max(0, f.hp - back2); f.metrics.taken += before-f.hp; target.metrics.damage += before-f.hp; }
      if(f.iris&&!noMark&&target.hp>0&&target.irisMark?.source===f&&target.irisMark.until>t&&dmg>0){const before=f.metrics.damage;hit(f,target,target.irisMark.mult,isPlayer,true,true);f.iris.markDamage+=f.metrics.damage-before;if(target.hp>0)combatReference.statusRules.apply(target,{kind:'shock',value:.15,t:3});}
      return dmg;
    };

    // 효과 블록 실행
    const apply = (f, effects, allies, foes, isPlayer, front, label) => {
      for (const e of effects) {
        combatReference.validateEffect(e);
        if(e.type==='irisLow'){
          const target=alive(foes).sort((a,b)=>adjustedAtk(b)-adjustedAtk(a))[0];if(!target)continue;
          const q=f.iris; q.low++;if(q.firstLow===null)q.firstLow=t;const enhanced=q.proud;if(enhanced)q.enhanced++;
          const mult=(enhanced?e.enhancedMult:e.mult)*(f.asideA2?.lowMult||1);for(let i=0;i<4&&target.hp>0;i++)hit(f,target,mult/4,isPlayer,true);
          if(target.hp>0)target.irisMark={source:f,until:t+e.markDur,mult:e.markMult};
          q.proud=!enhanced||!!(q.zone&&q.zone.targets.includes(target));events.push(`${f.name} ${label}${enhanced?' · 뿌듯함 강화':''}`);continue;
        }
        if(e.type==='irisHigh'){
          const q=f.iris;q.high++;const living=alive(foes).sort((a,b)=>a.row-b.row);const center=living[Math.floor(living.length/2)];if(!center)continue;
          q.zone={targets:living.filter(x=>x.row===center.row),end:t+e.dur,next:t+(f.asideA2?.zoneInterval||e.interval),interval:f.asideA2?.zoneInterval||e.interval,mult:e.mult,flower:e.flowerMult};
          combatReference.statusRules.apply(f,{kind:'spRegen',value:0,pct:e.spRaw*f.spScale/100,t:e.dur,source:f,acc:0});events.push(`${f.name} 녹지화 지대 생성`);continue;
        }
        if (e.type === 'channel') {
          // SP 소모와 처치 회복을 한 발씩 적용한다. 다른 사도도 사용할 수 있는 지속 시전 블록.
          f.channel={source:f,targets:foes,mult:e.mult,interval:e.interval||0.2,acc:0,
            spCost:e.spCost,killRefund:e.killRefund||0,reduction:e.reduction||0,endHeal:e.endHeal||0,
            shotCount:0,killCount:0,label,immunity:f.asideA2?.immunityDuringChannel||[]};
          f.sp=100; // 충전 완료한 SP를 채널 시전의 연료로 사용
          events.push(`${f.name} ${label} 시전 시작 · SP 소모형 연사`);
          continue;
        }
        if (e.type === 'barrage') { // 연사: 처치할 때마다 더 이어진다 (에르핀(왕도) 마력 난타)
          let hits = e.hits, extra = 0, done = 0, kills = 0;
          for (; done < hits && alive(foes).length; done++) {
            for (const tg of alive(foes)) { hit(f, tg, e.mult, isPlayer, true); if (tg.hp <= 0) { kills++; if (extra < e.maxExtra) { hits += e.perKill; extra += e.perKill; } } }
          }
          events.push(`${f.name} ${label} ${done}연타${kills ? ` · 처치 ${kills} → 연사 +${extra}` : ''}`);
          if (trial) note('cast', f, f, 1, label);
          continue;
        }
        const tag = TAG_NAMES[e.type]; const k = (isPlayer && tag && amp[tag]) || 1;
        const bossK = f.boss ? CONFIG.T6.bossHealMult : 1;
        let targets;
        if (FOE_EFFECTS.has(e.type)) targets = e.target === 'all' ? alive(foes) : [e.target === 'back' ? back(foes) : e.target === 'weak' ? weak(foes) : (front && front.hp > 0 ? front : pickTarget(foes))];
        else targets = e.target === 'self' ? [f] : e.target === 'all' ? alive(allies) : [lowest(allies)];
        targets = targets.filter(Boolean);
        if(e.target==='strongest')targets=alive(allies).sort((a,b)=>b.atk-a.atk).slice(0,1);
        if(e.target==='frontRow')targets=alive(allies).filter(x=>x.row===0);
        if(e.target==='backRow')targets=alive(allies).filter(x=>x.row===2);
        if(e.limit)targets=targets.slice(0,e.limit);
        if (e.cond === 'shocked') targets = targets.filter(tg => has(tg, 'shock'));
        for (const tg of targets) {
          if (e.type === 'dmg') { const same = e.perSame ? allies.filter(x => x !== f && x.hp > 0 && x.element === f.element).length : 0; const d = hit(f, tg, (e.mult + (e.perSame || 0) * same) * k, isPlayer, true); events.push(`${f.name} ${label} → ${tg.name} ${d}`); }
          else if (e.type === 'atkShare') {
            const strongest=Math.max(...alive(allies).map(member=>member.atk));
            combatReference.statusRules.apply(tg,{kind:'atkFlat',value:strongest*e.ratio*k,t:e.dur||10});
            events.push(`${f.name} → ${tg.name} 공격력 공유`);
          }
          else if (e.type === 'defDown') {
            combatReference.statusRules.apply(tg,{kind:'defDown',value:e.amount*k,t:e.dur||10});
            events.push(`${f.name} → ${tg.name} 방어력 감소`);
          }
          else if (e.type === 'shieldBurst') {
            const amount=Math.round(tg.maxHp*e.pct*k);
            tg.shield+=amount;
            tg.status.push({kind:'shieldBurst',value:0,t:e.dur||8,remaining:amount,source:f,
              mult:e.mult||0,defenseCut:e.defenseCut||0,attackCut:e.attackCut||0,debuffDur:e.debuffDur||6,fired:false});
            note('shield',f,tg,amount,label);
          }
          else if (e.type === 'heal') { const h = Math.round((e.atkMult!==undefined?adjustedAtk(f)*e.atkMult:e.missingPct!==undefined?(tg.maxHp-tg.hp)*e.missingPct:tg.maxHp * e.pct) * (1+sumStatus(tg,'healReceivedUp')) * (1+sumStatus(f,'healUp')) * k * (1 + (isPlayer ? healPct : 0)) * bossK * (1 - healCut(tg))); const before = tg.hp; tg.hp = Math.min(tg.maxHp, tg.hp + h); f.metrics.healing += tg.hp - before; events.push(`${f.name} → ${tg.name} 회복 ${tg.hp - before}`); }
          else if (e.type === 'shield') { const shield = Math.round((e.hpBasis==='target'?tg.maxHp:f.maxHp) * e.pct * k * bossK * (1 + ((tg.art && tg.art.shieldRecv) || 0))); tg.shield += shield; if(e.dur)tg.status.push({kind:'tshield',value:0,amt:shield,t:e.dur}); note('shield', f, tg, shield, label); events.push(`${f.name} ${label}`); }
          else if (e.type === 'spRegen') {
            combatReference.statusRules.apply(tg,{kind:'spRegen',pct:e.pct,dur:e.dur,t:e.dur,source:f,acc:0,value:0});
            events.push(`${f.name} → ${tg.name} SP 지속 회복 시작`);
          }
          else if (e.type === 'mitigate') {
            combatReference.statusRules.apply(tg,{kind:'mitigate',value:e.rate,hits:e.hits,t:e.dur||10,source:f,attackType:e.attackType});
            events.push(`${f.name} → ${tg.name} 받는 피해 감소`);
          }
          else if (e.type === 'sp') { if(has(tg,'spBlock'))continue; const previous = tg.sp; tg.sp = Math.min(100, tg.sp + Math.round(e.amount * k)); if (tg.sp>previous) { note('sp', f, tg, tg.sp-previous, label); if(wantFrames) feedback.push({type:'sp',side:A.includes(tg)?'a':'b',index:A.includes(tg)?A.indexOf(tg):B.indexOf(tg),amount:tg.sp-previous,source:f.name}); } }
          else if (e.type === 'spDown') { tg.sp = Math.max(0, tg.sp - Math.round((e.rawAmount!==undefined?e.rawAmount*(tg.spScale||1):e.amount) * k)); }
          else if(e.type==='regen') { combatReference.statusRules.apply(tg,{kind:'regen',value:0,pct:e.pct,atkMult:e.atkMult,source:f,t:e.dur,acc:0}); }
          else if(e.type==='dot') { combatReference.statusRules.apply(tg,{kind:'dot',value:0,source:f,mult:e.mult,t:e.dur,acc:0,interval:e.interval||1}); }
          else if(e.type==='enemyCdr') {tg.hcd+=e.value;}
          else if(e.type==='hpUp') {const amount=Math.round(tg.maxHp*e.value);tg.maxHp+=amount;tg.hp+=amount;tg.status.push({kind:'hpUp',value:0,amount,t:e.dur});}
          else if (e.type === 'bleed') { combatReference.statusRules.apply(tg,{ kind: 'bleed', value: 0, atk: adjustedAtk(f), mult: e.value*k, source:f, heal: e.heal || 0, src: isPlayer, t: e.dur, acc: 0 }); }
          else if (e.type === 'cdr') { tg.hcd -= e.value * k; }
          else if (e.type === 'down') { combatReference.statusRules.apply(tg,{ kind: 'down', value: 1, t: e.dur * k }); events.push(`${tg.name} 기절`); }
          else if(e.type==='dispel') { const n=combatReference.statusRules.dispel(tg,{polarity:e.polarity||'buff',count:e.count||1}); events.push(`${f.name} → ${tg.name} 효과 ${n}개 해제`); }
          else { const applied=combatReference.statusRules.apply(tg,{ kind: e.type, value: e.value * k, t: e.dur });
            if(applied && wantFrames && ['atkUp','damageUp','critDamageUp','spdUp'].includes(e.type))
              feedback.push({type:'buff',side:A.includes(tg)?'a':'b',index:A.includes(tg)?A.indexOf(tg):B.indexOf(tg),effect:e.type,source:f.name});
          }
        }
      }
    };

    const asideCastHeal=f=>{const pct=f.asideA2?.castHeal||0;if(pct){const before=f.hp;f.hp=Math.min(f.maxHp,f.hp+Math.round(f.maxHp*pct*(1-healCut(f))));f.metrics.healing+=f.hp-before;}};
    const act = (f, allies, foes, isPlayer) => {
      if (!combatReference.statusRules.canAct(f) || f.channel) return;
      // 고학년 스킬: 쿨타임마다 (평타와 따로)
      if (f.high) {
        f.hcd -= dt;
        if (combatReference.statusRules.canCast(f) && f.hcd <= 0) { f.hcd += f.high.cd; asideCastHeal(f); apply(f, f.high.effects, allies, foes, isPlayer, pickTarget(foes), f.high.name); }
      }
      f.cd -= dt * Math.max(0.2, 1 + sumStatus(f, 'spdUp') - sumStatus(f, 'shock')); if (f.cd > 0) return;
      f.cd += f.spd;
      const target = pickTarget(foes); if (!target) return;
      const useSkill = f.low && f.sp >= 100 && combatReference.statusRules.canCast(f);
      if (useSkill) {
        f.sp = 0; asideCastHeal(f); note('cast', f, f, 1, f.low.name); apply(f, f.low.effects, allies, foes, isPlayer, target, f.low.name);
        if (f.art && f.art.skillHeal) { const h = Math.round(f.maxHp * f.art.skillHeal * (1 - healCut(f))); f.hp = Math.min(f.maxHp, f.hp + h); events.push(`${f.name} 아티팩트: 회복 ${h}`); }
        return;
      }
      const d0 = hit(f, target, f.iris?.basic!==undefined?((++f.iris.basic%4===0)?1:0.5):1, isPlayer, false);
      if(f.iris&&f.iris.basic%4===0&&target.hp>0)combatReference.statusRules.apply(target,{kind:'vuln',value:.1,t:3});
      if(!has(f,'spBlock'))f.sp = Math.min(100, f.sp + (f.spHitGain || 0));
      if (f.art) { // 아티팩트: 평타 연계
        const a = f.art;
        if (a.everyN && (f._ac = (f._ac || 0) + 1) % a.everyN.n === 0 && target.hp > 0) { const d = hit(f, target, a.everyN.mult, isPlayer, false); events.push(`${f.name} 번개 → ${target.name} ${d}`); }
        if (a.mace && f._maceReady && target.hp > 0) { f._maceReady = false; const d = hit(f, target, a.mace.mult, isPlayer, false); combatReference.statusRules.apply(target,{ kind: 'down', value: 1, t: a.mace.stun }); events.push(`${f.name} 메이스 → ${target.name} ${d} · 기절`); }
        if (a.lifesteal && !(f._ls > 0) && d0 > 0) { const h = Math.round(d0 * a.lifesteal.pct * (1 - healCut(f))); f.hp = Math.min(f.maxHp, f.hp + h); f._ls = a.lifesteal.cd; }
      }
      const oa = f.passive && f.passive.onAttack;
      if (oa && r() < oa.chance) apply(f, oa.effects, allies, foes, isPlayer, target, f.passive.name);
    };

    for (const f of A) if (f.passive && f.passive.start) apply(f, f.passive.start, A, B, true, null, f.passive.name);
    for (const f of B) if (f.passive && f.passive.start) apply(f, f.passive.start, B, A, false, null, f.passive.name);

    function advanceChannel(f,dt) {
      const c=f.channel;if(!c)return;
      c.acc+=dt;
      if(c.acc<c.interval)return;
      c.acc-=c.interval;
      if(f.sp+1e-8>=c.spCost && alive(c.targets).length) {
        f.sp=Math.max(0,f.sp-c.spCost);
        const living=alive(c.targets),aim=living[Math.floor(r()*living.length)];
        // 원작의 무작위 대상 범위타격을 동일 열의 적에게 적용한 데모용 근사
        for(const target of living.filter(x=>x.row===aim.row)){
          hit(f,target,c.mult,true,true);
          if(target.hp<=0){c.killCount++;if(!has(f,'spBlock'))f.sp=Math.min(100,f.sp+c.killRefund);}
        }
        c.shotCount++;
        if(c.shotCount%5===0)events.push(`${f.name} ${c.label} ${c.shotCount}발 · 처치 ${c.killCount} · SP ${Math.round(f.sp)}`);
      } else {
        f.channel=null;
        if(c.endHeal){const amount=Math.round(f.maxHp*c.endHeal);const before=f.hp;f.hp=Math.min(f.maxHp,f.hp+amount);f.metrics.healing+=f.hp-before;}
        events.push(`${f.name} ${c.label} 종료 · ${c.shotCount}발 · 처치 ${c.killCount}`);
      }
    }
    let result = null;
    while (!result) {
      t += dt;
      for (const f of A.concat(B)) {
        if (f.hp > 0 && !f.channel && !has(f,'spBlock')) f.sp = Math.min(100, f.sp + (f.spRegenPerSec || 0) * Math.max(0,1-sumStatus(f,'spRegenDown')) * dt);
        if (f.art && f.hp > 0) lowCheck(f);
        if (f.hp > 0 && f.channel) advanceChannel(f,dt);
        if(f.iris&&f.hp>0){const q=f.iris;if(q.proud)q.proudTime+=dt;const z=q.zone;if(z){while(z.next<=t+1e-7&&z.next<=z.end+1e-7){for(const tg of z.targets)if(tg.hp>0)hit(f,tg,z.mult,true,true);z.next+=z.interval;}if(t>=z.end-1e-7){for(const tg of z.targets)if(tg.hp>0){hit(f,tg,z.flower,true,true);combatReference.statusRules.apply(tg,{kind:'bleed',value:0,atk:adjustedAtk(f),mult:.1,source:f,heal:.3,src:true,t:2,acc:0});}q.zone=null;}}}
        if (!f.status.length) continue;
        // 쓰라림: 1초마다 피해 (방어 비율 적용, 보호막이 먼저 받음)
        for (const x of f.status) if (x.kind === 'bleed' && f.hp > 0 && (x.acc += dt) >= 1) {
          x.acc -= 1;
          const d = resolveDamage(x.atk,x.source,f,x.mult,x.src,false);
          const ab = Math.min(f.shield, d); const before=f.hp; f.shield -= ab; f.hp = Math.max(0, f.hp - (d - ab)); f.metrics.taken += before-f.hp; if (x.source && x.source.metrics) x.source.metrics.damage += ab + before-f.hp;
        }
        for (const x of f.status) {
          if (x.kind === 'spRegen' && f.hp > 0 && !has(f,'spBlock')) {
            const before=f.sp;f.sp=Math.min(100,f.sp+x.pct*100*dt);
            x.acc=(x.acc||0)+dt;x.granted=(x.granted||0)+(f.sp-before);
            if(x.acc>=0.999){if(x.granted>0)note('sp',x.source,f,x.granted,'지속 회복');x.acc=0;x.granted=0;}
          }
          if (x.kind === 'regen' && f.hp > 0 && (x.acc += dt) >= 1-1e-8) { x.acc -= 1; const before=f.hp; f.hp = Math.min(f.maxHp, f.hp + Math.round((x.atkMult!==undefined?adjustedAtk(x.source)*x.atkMult:f.maxHp * x.pct) * (1+sumStatus(f,'healReceivedUp'))*(1+sumStatus(x.source||f,'healUp'))*(1 - healCut(f)))); (x.source||f).metrics.healing += f.hp-before; }
          if(x.kind==='dot' && f.hp>0 && (x.acc+=dt)>=x.interval-1e-8){x.acc-=x.interval;hit(x.source,f,x.mult,A.includes(x.source),true);}
          if(x.kind==='hpUp' && x.t-dt<=0){f.maxHp=Math.max(1,f.maxHp-x.amount);f.hp=Math.min(f.hp,f.maxHp);}
          if (x.kind === 'tshield' && x.t - dt <= 0) f.shield = Math.max(0, f.shield - x.amt); // 7초 보호막 만료 (남은 만큼)
          if (x.kind === 'shieldBurst' && x.t - dt <= 0 && !x.fired) {
            f.shield=Math.max(0,f.shield-x.remaining);
            burstShield(x);
          }
        }
        f.status = f.status.filter(x => (x.t -= dt) > 0);
      }
      for (const f of A) if (f._ls > 0) f._ls -= dt;
      for (const f of A) if (f.hp > 0) act(f, A, B, true);
      for (const f of B) if (f.hp > 0) act(f, B, A, false);
      if (B.every(f => f.hp <= 0)) result = 'win';
      else if (A.every(f => f.hp <= 0)) result = 'lose';
      else if (t >= T4.battleTimeLimit) result = 'timeout';
      if (wantFrames) { frames.push({ t: Math.round(t * 10) / 10, s: snap(), e: events.splice(0), fx: feedback.splice(0), ...(trial ? {m:moments.splice(0)} : {}) }); }
    }
    run.battles++;
    return { result, win: result === 'win', time: Math.round(t * 10) / 10, A, B, frames, ...(trial ? {trial} : {}) };
  }

  // ───────────────────────── 진행 (화면과 시뮬레이션이 같이 쓴다) ─────────────────────────
  function log(run, type, data) { run.log.push({ stage: run.stage, type, ...data }); }

  function chooseBoss(run, idx) { // R3
    run.chosenBoss = run.bossChoices[idx];
    log(run, 'boss', { id: run.chosenBoss.id, tier: run.chosenBoss.tier, eldain: !!run.chosenBoss.eldain });
    run.step = 0; run.shopSeen = false; run.phase = 'path'; rollNodes(run);
  }

  function chooseNode(run, idx) { // R6 (11-27 개정: 전투 · 상점)
    const node = 'battle';
    log(run, 'node', { node });
    run.lastGain = null;
    if (false && node === 'shop') {
      run.shopSeen = true; run.phase = 'shop'; rollShop(run);
      return { node };
    }
    const battle = simulateBattle(run, 'normal', run.opts.frames);
    log(run, 'battle', { kind: 'normal', result: battle.result, time: battle.time });
    if (!battle.win) { endRun(run); return { node, battle }; } // 어느 전투든 지면 판 종료 (11-27)
    // 체험 전투에서는 카드 보상 없이 다음 칸으로 진행한다.
    advanceStep(run);
    return { node, battle };
  }

  function applySpell(run, sp) {
        run.items.push(sp);
  }
  function chooseItem(run, idx) { // R7 스펠
    const sp = run.itemChoices[idx]; applySpell(run, sp);
    log(run, 'item', { id: sp.id });
    advanceStep(run);
  }
  function skipItem(run) { log(run, 'item', { id: null }); advanceStep(run); }

  // 상점 칸: 아티팩트 사기 · 다시 뽑기 · 장착 (R6, R7)
  function buyArtifact(run, idx) {
    const s = run.shop && run.shop[idx]; if (!s || s.sold || run.coins < s.card.cost) return false;
    run.coins -= s.card.cost; s.sold = true;
    run.bag.push({ uid: run.nextArt++, ...s.card }); log(run, 'buy', { id: s.card.id, cost: s.card.cost });
    return true;
  }
  function rerollShop(run) {
    if (run.coins < CONFIG.T3.rerollCost) return false;
    run.coins -= CONFIG.T3.rerollCost; rollShop(run); log(run, 'reroll', {}); return true;
  }
  function equipArtifact(run, artUid, memberUid) {
    const m = run.party.find(x => x.uid === memberUid); if (!m) return false;
    let art = null; const bi = run.bag.findIndex(a => a.uid === artUid);
    if (bi >= 0) art = run.bag.splice(bi, 1)[0];
    else { const holder = run.party.find(x => x.art && x.art.uid === artUid); if (holder) { art = holder.art; holder.art = null; } }
    if (!art) return false;
    if (m.art) run.bag.push(m.art);
    m.art = art; log(run, 'equip', { id: art.id, to: m.id }); return true;
  }
  function unequipArtifact(run, memberUid) {
    const m = run.party.find(x => x.uid === memberUid); if (!m || !m.art) return false;
    run.bag.push(m.art); m.art = null; return true;
  }
  function leaveShop(run) { run.shop = null; advanceStep(run); }

  function advanceStep(run) {
    run.step++;
    if (run.step >= CONFIG.T1.stepsPerStage) { run.phase = 'boss'; return; }
    run.phase = 'path'; rollNodes(run);
    // 2구간부터 구간마다 상점 칸 보장: 마지막 갈림길까지 상점이 없었으면 한 칸을 상점으로
    if (run.stage > 1 && !run.shopSeen && CONFIG.T1.shopPerStage && run.step === CONFIG.T1.stepsPerStage - 1 && !run.nodeChoices.includes('shop'))
      run.nodeChoices[run.nodeChoices.length - 1] = 'shop';
  }

  function fightBoss(run) {
    const battle = simulateBattle(run, 'boss', run.opts.frames);
    log(run, 'battle', { kind: 'boss', result: battle.result, time: battle.time, tier: run.chosenBoss.tier });
    if (!battle.win) { endRun(run); return battle; }
    run.coins += CONFIG.T3.bossCoins;
    run.phase = 'recruit';
    return battle;
  }

  // R4 영입 / R5 교체. replaceUid: null이면 추가(자리 있을 때) 또는 영입 안 함
  function recruit(run, replaceUid, el) {
    const b = run.chosenBoss; const grade = CONFIG.T4.fixedApostleGrade;
    const pick = isResonance(b.id) ? (el || suggestEl(run)) : undefined; // 공명: 영입할 때 고른 성격
    const full = run.party.length >= CONFIG.T1.partyMax;
    if (!full) { run.party.push({ uid: run.nextUid++, id: b.id, grade, el: pick }); log(run, 'recruit', { id: b.id, grade, el: pick }); }
    else if (replaceUid != null) {
      const i = run.party.findIndex(m => m.uid === replaceUid && !m.host);
      if (i >= 0) { const out = run.party[i]; if (out.art) run.bag.push(out.art); run.party[i] = { uid: run.nextUid++, id: b.id, grade, el: pick }; log(run, 'swap', { in: b.id, out: out.id, el: pick }); }
    } else log(run, 'recruit-skip', { id: b.id });
    if (b.tier === 3) run.achievements.add('star3');
    if (b.eldain || (unitById[b.id] && unitById[b.id].eldain)) run.achievements.add('eldain');
    // 특정 사도를 지정하지 않고 성격 구성 자체를 실험하도록 유도한다.
    const counts = {};
    run.party.forEach(m => { const e = memberEl(m); if (e !== '공명') counts[e] = (counts[e] || 0) + 1; });
    const sizes = Object.values(counts).sort((a,b) => b-a);
    if (sizes.some(n => n >= 2)) run.achievements.add('mono-2');
    if (sizes.some(n => n >= 4)) run.achievements.add('mono-4');
    if (sizes.some(n => n >= 6)) run.achievements.add('mono-6');
    if (sizes.length >= 3) run.achievements.add('rainbow-3');
    if (sizes.length >= 4) run.achievements.add('rainbow-4');
    if (sizes.length === 2 && sizes[0] === 4 && sizes[1] === 2) run.achievements.add('mix-4-2');
    if (sizes.length === 2 && sizes[0] === 3 && sizes[1] === 3) run.achievements.add('mix-3-3');
    finishStage(run);
  }

  function finishStage(run) {
    if (!run.endless && run.stage >= CONFIG.T1.baseStages) {
      run.cleared = true; run.achievements.add('clear');
      run.phase = 'clear'; // 계속 가기(무한 구간) 또는 끝내기
      return;
    }
    nextStage(run);
  }
  function nextStage(run) {
    run.stage++; if (run.endless && curseLevel(run) >= 6) run.achievements.add('endless6'); // 무한 구간 6구간 = 저주 6단계
    run.phase = 'boss-select'; rollBossChoices(run);
  }
  function goEndless(run) {
    run.endless = true; log(run, 'endless', {});
    // 호스트 승급: 완주하면 엘다인 이격으로 (한 판 안에서만)
    const h = run.party.find(m => m.host); const to = h && unitById[h.id].promoteTo; // units.js의 promoteTo
    if (to && h && h.id !== to) { log(run, 'promote', { from: h.id, to }); h.id = to; run.promoted = true; }
    nextStage(run);
  }
  function endRun(run) { run.over = true; run.phase = 'over'; }
  function reachedStage(run) { return run.over ? run.stage - 1 : run.stage; }

  // 플레이 코드: 설문과 기록을 잇는 짧은 코드
  function playCode(run) {
    const body = JSON.stringify({ s: run.seed, l: run.log });
    let h = 2166136261; for (let i = 0; i < body.length; i++) { h ^= body.charCodeAt(i); h = Math.imul(h, 16777619); }
    return `${run.seed.toString(36)}-${reachedStage(run)}-${(h >>> 0).toString(36).slice(0, 5)}`.toUpperCase();
  }

  function start(seed, opts) { const run = newRun(seed, opts); log(run, 'host', { id: run.hostId, random: run.randomHost }); rollBossChoices(run); return run; }

  return {
    CONFIG, ITEMS, ARTIFACTS, SPELLS, UNITS, NORMAL_UNITS, ELDAIN_UNITS, HOST_POOL, unitById, TAG_NAMES, tagCounts, tagAmp, bossMult, bossGrade,
    combatReference, start, measureIris, playTrial, playCustomTrial, TRIAL_PARTIES, enemyBoss, chooseBoss, chooseNode, chooseItem, skipItem, buyArtifact, rerollShop, equipArtifact, unequipArtifact, leaveShop, fightBoss, recruit, goEndless, endRun,
    partyCounts, synergyBonus, curseLevel, memberEl, isResonance, suggestEl, r0Parties, r0PartyOf, r0Progress, r0Needed, teamSynergy, elemMult, reachedStage, playCode, buildPlayerTeam, stageMult,
  };
});
