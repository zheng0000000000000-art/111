/*
 * 영입 로그라이트 프로토타입 — 게임 규칙 (화면 없음)
 * 제안서: trickcal/2-proposal.md  (규칙 R1~R11, 수치 T1~T7)
 * 사도 데이터는 units.js (실제 사도를 본뜸, 수치는 프로토타입용 — 프로토타입 0절).
 * 스킬·패시브는 효과 블록(units.js 맨 위 설명)으로 돌아간다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./units.js'));
  else root.Game = factory(root.Units);
})(typeof self !== 'undefined' ? self : this, function (UnitData) {
  'use strict';

  // ───────────────────────── 수치 (제안서 8장 T번호) ─────────────────────────
  const CONFIG = {
    // T1. 구간·칸 구성, 파티 최대 인원
    T1: {
      baseStages: 3,        // 기본 구간 수 (R1)
      stepsPerStage: 3,     // 구간당 길 칸 수 (R1, R6)
      nodeChoices: 2,       // 갈림길마다 고를 칸 수 (R6)
      battleNodeRate: 0.55, // 칸이 전투일 확률 (나머지는 사기템)
      partyMax: 6,          // 파티 최대 인원 (R4)
    },
    // T2. 보스 후보
    T2: {
      candidates: 3,               // 보스 후보 수 (R3)
      tierWeights: [0.4, 0.4, 0.2], // ★1 / ★2 / ★3 후보가 나올 비율
      // [가안] 엘다인 = 특별 보스. 구간이 오를수록 후보 한 자리가 엘다인으로 바뀔 확률이 오른다
      // 확률 = min(max, perStage × (구간 - startStage + 1)), startStage 전에는 나오지 않음
      eldain: {
        startStage: 2, perStage: 0.12, max: 0.6,
        mult: 1.15,      // ★3 보스보다 이만큼 더 강함 (실제 엘다인 데이터가 오면 다시 맞춤)
        gradeBonus: 1,   // 영입하면 ★3 학년 + 이 값
      },
    },
    // T3. 사기템
    T3: {
      pickFromBattle: 3, // 전투 칸 승리 후 사기템 후보 수
      pickFromNode: 2,   // 사기템 칸 후보 수
      rareRate: 0.25,    // (예전 값, 쓰지 않음)
      battleRareRate: 0.4, // 전투 칸 승리 보상의 희귀 사기템 비율
      nodeRareRate: 0.15,  // (쉬어 가기에서 사기템을 뺀 뒤로 쓰지 않음)
      battleExpPerGrade: 2, // 전투 칸 승리마다 경험 1, 이만큼 모이면 월반 (학년이 가장 낮은 동료 +1학년)
      lossAtkPenalty: 0.30, // 전투 칸 패배 시 '지침': 공격 -30% (겹침). 사기템 칸이나 보스전에서 풀림
    },
    // T4. 유닛 능력치 (고정값, 계정 성장 미반영 R2)
    T4: {
      roles: {
        tank:    { name: '탱커',   row: 0, hp: 130, atk: 8,  def: 4, spd: 1.2 },
        dealer:  { name: '딜러',   row: 1, hp: 75,  atk: 15, def: 1, spd: 1.0 },
        support: { name: '서포터', row: 2, hp: 85,  atk: 6,  def: 2, spd: 1.1 },
      },
      gradeStep: 0.22,   // 학년 1 오를 때 능력치 증가율
      spPerHit: 25,      // 공격 1번에 쌓이는 SP (100이면 저학년 스킬)
      // 스킬 계수는 사도마다 units.js에 있다 (자리 표시용: 탱커 보호막 0.3, 딜러 2.6배, 서포터 회복 0.32)
      highSkillGrade: 3, // [가안] 이 학년부터 고학년 스킬이 열린다 (트릭컬은 4학년. 프로토타입 학년 범위에 맞춰 3)
      battleTimeLimit: 90, // 초. 넘기면 패배 (7장)
      referenceAtkUnit: 1000,  // 데모 수치 → 계산기 입력 단위, 본편 실측이 아닌 데모 보정
      referenceDefUnit: 4000,
      hostHpMult: 2.2,     // 호스트(주인공) 체력 배율: 혼자 출발하므로
      hostAtkMult: 1.8,    // 호스트(주인공) 공격 배율
      // 역할별 호스트 추가 보정: 딜러 기준으로 맞춘 값이라, 탱커·서포터 호스트도 1구간을 혼자 넘을 수 있게 (11-26, 무작위 호스트)
      hostRole: { tank: { hp: 1, atk: 1.5 }, dealer: { hp: 1, atk: 1 }, support: { hp: 1.2, atk: 2.7 } },
    },
    // T5. 성격 시너지와 상성
    T5: {
      elements: ['광기', '냉정', '순수', '활발', '우울'],
      // 광기 > 순수 > 냉정 > 광기, 활발 ↔ 우울은 서로에게 강함 (트릭컬 성격 구조와 같음)
      strongAgainst: { 광기: ['순수'], 순수: ['냉정'], 냉정: ['광기'], 활발: ['우울'], 우울: ['활발'] },
      // 트릭컬 공개 기준값 (역기획서 2-3): 유리 ×1.5, 반대 ×0.75. 활발↔우울은 서로 ×1.5
      advantage: 1.5,
      disadvantage: 0.75,
      // 같은 성격 인원 → HP·피해량 보너스. 트릭컬처럼 성격 묶음별 보너스를 더해서 덱 전원이 받는다
      // (예: 4+2 = 55+20 = 75%, 2+2+2 = 60%, 6 = 100%)
      synergy: [
        { count: 2, bonus: 0.20 },
        { count: 4, bonus: 0.55 },
        { count: 6, bonus: 1.00 },
      ],
      // [가안] 태그 시너지: 같은 효과 태그를 가진 동료 수 → 그 태그 효과가 세짐 (피해 배율·회복량·지속 수치 등에 곱함)
      // 자리 표시용 유닛은 역할마다 태그가 하나뿐이라 꺼 둔다. 실제 사도 데이터가 들어오면 켠다
      // 예: [{ count: 2, bonus: 0.25 }, { count: 3, bonus: 0.5 }]
      tagSynergy: [],
    },
    // T6. 적·보스 강함
    T6: {
      stageScale: 0.7,      // 구간 1 오를 때 적 능력치 증가율
      endlessScale: 0.22,    // 무한 구간에서 추가 증가율 (R10)
      normalHp: .82, normalAtk: .78,
      addHp: .72, addAtk: .77,
      bossHpBase: .65, bossHpPerMember: .35,
      bossAtkBase: .73, bossAtkPerMember: .27,
      tierMult: [1.0, 1.4, 1.8], // ★1~3 보스 강함
      tierGrade: [1, 2, 3],        // ★1~3 보스를 영입했을 때 학년
      bossHealMult: 0.5,     // 보스의 회복·보호막 배율 (혼자 상대할 때 끝나지 않는 것 방지)
    },
    // R11. 호스트 규칙 (회차마다 바뀜)
    HOST: {
      unitId: '에르핀',
      // R11 호스트 규칙: 비워 둠 (11-26). 예전 'bond'(결속: 같은 성격 +1, 후보 보장)는 첫 버전 때 자리를 채운 임시 규칙이라 뺌
      // 에르핀의 특징을 드러내는 규칙을 정하면 여기에 넣는다
      rule: 'none',
      guaranteeSame: false,
      ruleText: '',
    },
    // T7. 업적
    T7: [
      { id: 'clear', name: '첫 완주', desc: '기본 구간을 끝까지 돌파' },
      { id: 'mono4', name: '한마음', desc: '같은 성격 동료 4명 이상으로 파티 완성' },
      { id: 'star3', name: '강자 영입', desc: '★3 보스를 쓰러뜨리고 영입' },
      { id: 'endless6', name: '끝없는 길', desc: '무한 구간 6구간 도달' },
      { id: 'eldain', name: '엘다인 영입', desc: '특별 보스 엘다인을 쓰러뜨리고 영입' },
    ],
  };

  // ───────────────────────── 사기템 목록 (T3) ─────────────────────────
  const ITEMS = [
    { id: 'atk10', name: '날 선 무기', rare: false, desc: '전원 공격 +10%', fx: { atkPct: 0.10 } },
    { id: 'hp15', name: '튼튼한 망토', rare: false, desc: '전원 체력 +15%', fx: { hpPct: 0.15 } },
    { id: 'def3', name: '방패 손잡이', rare: false, desc: '탱커 방어 +3', fx: { tankDef: 3 } },
    { id: 'spd12', name: '가벼운 신발', rare: false, desc: '전원 공격 속도 +12%', fx: { spdPct: 0.12 } },
    { id: 'sp40', name: '준비 운동', rare: false, desc: '전투 시작 SP +40', fx: { startSp: 40 } },
    { id: 'heal40', name: '따뜻한 차', rare: false, desc: '아군 회복량 +40%', fx: { healPct: 0.40 } },
    { id: 'burst50', name: '필살 노트', rare: false, desc: '아군 스킬 피해 +50%', fx: { burstPct: 0.50 } },
    { id: 'boss25', name: '보스 사냥꾼', rare: false, desc: '보스전 피해 +25%', fx: { bossDmg: 0.25 } },
    { id: 'atk22', name: '빛나는 무기', rare: true, desc: '전원 공격 +22%', fx: { atkPct: 0.22 } },
    { id: 'grade', name: '월반권', rare: true, desc: '학년이 가장 낮은 동료 +1학년', fx: { gradeUp: 1 } },
    { id: 'emblem', name: '성격 문장', rare: true, desc: '파티에 가장 많은 성격을 시너지 계산에서 +1', fx: { emblem: 1 } },
    { id: 'adv', name: '약점 간파', rare: true, desc: '상성 유리 피해 배율 +0.2', fx: { advPlus: 0.2 } },
  ];

  // ───────────────────────── 사도 (units.js) ─────────────────────────
  const TAG_NAMES = { shield: '보호막', heal: '회복', shock: '감전', bleed: '쓰라림', vuln: '취약', down: '기절', thorn: '가시', atkUp: '강화', spdUp: '강화', atkDown: '약화', sp: 'SP', spDown: 'SP 감소', cdr: '쿨감' };
  const FOE_EFFECTS = new Set(['dmg', 'shock', 'bleed', 'vuln', 'down', 'atkDown', 'spDown', 'pulse']);
  function unitTags(u) {
    const tags = new Set();
    const add = list => (list || []).forEach(e => { if (TAG_NAMES[e.type]) tags.add(TAG_NAMES[e.type]); });
    if (u.low) add(u.low.effects);
    if (u.high) add(u.high.effects);
    if (u.passive) { add(u.passive.start); if (u.passive.onAttack) add(u.passive.onAttack.effects); }
    return [...tags];
  }
  const UNITS = UnitData.UNITS.map(u => Object.assign({}, u, { tags: unitTags(u) }));
  const NORMAL_UNITS = UNITS.filter(u => !u.eldain && !u.hostOnly && !u.metaOnly);   // 일반 보스 후보와 그림자 졸개
  const ELDAIN_UNITS = UNITS.filter(u => u.eldain && !u.hostOnly && !u.metaOnly);    // 특별 보스 (호스트 승급용 엘다인은 제외)
  const HOST_POOL = UNITS.filter(u => !u.eldain && !u.metaOnly);                     // 무작위 호스트 후보: 엘다인을 뺀 전체 (11-26)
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
    const host = { uid: 0, id: hostId, grade: 1, host: true };
    return {
      seed, r, hostId, randomHost: !!opts.randomHost,
      stage: 1, step: 0, endless: false,
      party: [host], nextUid: 1,
      items: [],
      phase: 'boss-select', // boss-select → path → (battle → item) … → boss → recruit → boss-select …
      bossChoices: null, chosenBoss: null, nodeChoices: null, itemChoices: null,
      log: [], achievements: new Set(), over: false, cleared: false,
      battles: 0, fatigue: 0, exp: 0, lastGain: null, opts,
    };
  }

  function partyCounts(run, extraEmblem) {
    const counts = {};
    for (const m of run.party) { const el = m.affinity || unitById[m.id].element; counts[el] = (counts[el] || 0) + 1; }
    // R11 호스트 규칙: bond
    if (CONFIG.HOST.rule === 'bond') {
      const hostEl = unitById[run.hostId].element;
      const sameAsHost = run.party.filter(m => !m.host && unitById[m.id].element === hostEl).length;
      if (sameAsHost > 0) counts[hostEl] += 1;
    }
    const emblems = run.items.filter(i => i.fx.emblem).length;
    if (emblems > 0) {
      const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
      if (top) counts[top[0]] += emblems;
    }
    return counts;
  }

  function synergyBonus(count) {
    let b = 0;
    for (const s of CONFIG.T5.synergy) if (count >= s.count) b = s.bonus;
    return b;
  }

  function itemSum(run, key) { return run.items.reduce((s, i) => s + (i.fx[key] || 0), 0); }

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
    while (choices.length < CONFIG.T2.candidates && pool.length) choices.push(pool.shift());
    run.bossChoices = r.shuffle(choices).map(u => ({ id: u.id, tier: rollTier(r) }));
    // 엘다인: 구간이 높을수록 잘 나온다. 후보 한 자리(호스트 성격 자리가 아닌 곳)를 바꾼다
    const eld = ELDAIN_UNITS.filter(u => !inParty.has(u.id));
    if (eld.length && r() < eldainRate(run.stage)) {
      const keep = CONFIG.HOST.rule === 'bond' && CONFIG.HOST.guaranteeSame ? unitById[run.hostId].element : null;
      const slots = run.bossChoices.map((b, i) => i).filter(i => unitById[run.bossChoices[i].id].element !== keep);
      const i = slots.length ? r.pick(slots) : r.int(run.bossChoices.length);
      run.bossChoices[i] = { id: r.pick(eld).id, tier: 3, eldain: true };
    }
    return run.bossChoices;
  }
  function eldainRate(stage) {
    const E = CONFIG.T2.eldain; if (stage < E.startStage) return 0;
    return Math.min(E.max, E.perStage * (stage - E.startStage + 1));
  }
  // 보스의 강함 배율과 영입했을 때 학년
  function bossMult(b) { return CONFIG.T6.tierMult[b.tier - 1] * (b.eldain ? CONFIG.T2.eldain.mult : 1); }
  function bossGrade(b) { return CONFIG.T6.tierGrade[b.tier - 1] + (b.eldain ? CONFIG.T2.eldain.gradeBonus : 0); }
  function rollTier(r) {
    const w = CONFIG.T2.tierWeights; let x = r() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < w.length; i++) { if ((x -= w[i]) < 0) return i + 1; }
    return 1;
  }

  // R6. 갈림길 칸 만들기
  function rollNodes(run) {
    const r = run.r; const nodes = [];
    for (let i = 0; i < CONFIG.T1.nodeChoices; i++) nodes.push(r() < CONFIG.T1.battleNodeRate ? 'battle' : 'item');
    if (nodes.every(n => n === nodes[0])) nodes[r.int(nodes.length)] = nodes[0] === 'battle' ? 'item' : 'battle';
    run.nodeChoices = nodes; return nodes;
  }

  function rollItems(run, n, rareRate) {
    const r = run.r; const out = []; const used = new Set();
    while (out.length < n) {
      const rare = r() < rareRate;
      const pool = ITEMS.filter(i => i.rare === rare && !used.has(i.id));
      const it = r.pick(pool.length ? pool : ITEMS.filter(i => !used.has(i.id)));
      used.add(it.id); out.push(it);
    }
    run.itemChoices = out; return out;
  }

  // ───────────────────────── 전투 (R8, 침략 규칙 단순화) ─────────────────────────
  function stageMult(run) {
    const s = run.stage - 1; const base = CONFIG.T1.baseStages;
    if (run.stage <= base) return 1 + CONFIG.T6.stageScale * s;
    return 1 + CONFIG.T6.stageScale * (base - 1) + (CONFIG.T6.stageScale + CONFIG.T6.endlessScale) * (run.stage - base);
  }

  function makeFighter(unitId, grade, mods) {
    const u = unitById[unitId]; const R = CONFIG.T4.roles[u.role];
    const k = u;
    const st = u.stat || {};
    const ps = (k.passive && k.passive.stats) || {};
    const g = 1 + CONFIG.T4.gradeStep * (grade - 1);
    const hp = Math.round(R.hp * (st.hp || 1) * g * (1 + (mods.hpPct || 0) + (ps.hpPct || 0)));
    return {
      id: unitId, name: u.name, element: u.element, role: u.role, row: u.row != null ? u.row : R.row, grade,
      maxHp: hp, hp, shield: 0,
      atk: R.atk * (st.atk || 1) * g * (1 + (mods.atkPct || 0) + (ps.atkPct || 0)),
      def: R.def * (st.def || 1) + (ps.def || 0) + (u.role === 'tank' ? (mods.tankDef || 0) : 0),
      spd: R.spd * (st.spd || 1) / (1 + (mods.spdPct || 0) + (ps.spdPct || 0)),
      cd: R.spd * 0.5, sp: mods.startSp || 0,
      low: k.low || null,
      high: k.high && grade >= CONFIG.T4.highSkillGrade ? k.high : null,
      passive: k.passive || null,
      hcd: k.high ? k.high.cd * 0.5 : 0,
      status: [],
      boss: !!mods.boss, host: !!mods.host,
    };
  }

  // 태그 시너지: 파티에서 같은 태그를 가진 인원 수 → 태그별 배율
  function tagCounts(run) {
    const c = {};
    for (const m of run.party) for (const t of unitById[m.id].tags) c[t] = (c[t] || 0) + 1;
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
    const mods = {
      atkPct: itemSum(run, 'atkPct') - CONFIG.T3.lossAtkPenalty * run.fatigue, hpPct: itemSum(run, 'hpPct'), tankDef: itemSum(run, 'tankDef'),
      spdPct: itemSum(run, 'spdPct'), startSp: itemSum(run, 'startSp'),
    };
    return run.party.map(m => {
      const f = makeFighter(m.id, m.grade, { ...mods, hpPct: mods.hpPct + syn, host: m.host });
      if (run.opts.meta) {
        f.element = m.affinity || f.element;
        f.sp = f.id === '에르핀(왕도)' ? 55 : (unitById[m.id].demoSp || 0);
      }
      f.synergyDamage = syn; // 아군 피해량 증감에 포함. 공컷에 쓰는 공격력과 구분.
      if (m.host && !run.opts.trial) {
        const hr = (CONFIG.T4.hostRole && CONFIG.T4.hostRole[f.role]) || { hp: 1, atk: 1 }; // 역할별 호스트 보정 (무작위 호스트용)
        f.maxHp = f.hp = Math.round(f.maxHp * CONFIG.T4.hostHpMult * hr.hp); f.atk *= CONFIG.T4.hostAtkMult * hr.atk;
      }
      return f;
    });
  }

  // 독립 몬스터 데이터. 사도 데이터·고유 스킬을 뽑아서 적으로 재사용하지 않는다.
  const MONSTERS = {
    root: { name:'가시뿌리', label:'전열 압박', element:'광기', role:'tank', row:0, hp:108, atk:10, def:3, spd:1.25,
      low:{name:'뿌리 내려찍기',effects:[{type:'dmg',target:'one',mult:2.0}]} },
    seed: { name:'가시씨앗', label:'원거리 견제', element:'냉정', role:'dealer', row:2, hp:69, atk:11, def:1, spd:1.15,
      low:{name:'가시씨앗 투척',effects:[{type:'dmg',target:'back',mult:1.8}]} },
    spore: { name:'포자버섯', label:'회복 지원', element:'활발', role:'support', row:2, hp:70, atk:6, def:2, spd:1.25,
      low:{name:'회복 포자',effects:[{type:'heal',target:'weak',pct:0.15}]} },
    bramble: { name:'큰 가시덩굴', label:'광역 압박', element:'우울', role:'tank', row:0, hp:175, atk:12, def:3, spd:1.2,
      low:{name:'덩굴 휩쓸기',effects:[{type:'dmg',target:'all',mult:1.55}]},
      high:{name:'가시비',cd:14.4,effects:[{type:'dmg',target:'all',mult:1.35}]} },
    canopy: { name:'포자숲 파수꾼', label:'광역 압박', element:'광기', role:'tank', row:0, hp:179, atk:11, def:3, spd:1.2,
      low:{name:'포자 폭발',effects:[{type:'dmg',target:'all',mult:1.50}]} },
    ancient: { name:'고목 파수꾼', label:'광역 압박', element:'냉정', role:'tank', row:0, hp:184, atk:12, def:4, spd:1.2,
      low:{name:'고목 흔들기',effects:[{type:'dmg',target:'all',mult:1.55}]},
      high:{name:'뿌리 파동',cd:15,effects:[{type:'dmg',target:'all',mult:1.40}]} },
  };
  const ENCOUNTERS = [
    { packs:[['root','seed'],['root','spore'],['root','seed']], boss:'bramble', adds:['seed'] },
    { packs:[['root','seed','spore'],['root','root','seed'],['root','seed','spore']], boss:'canopy', adds:['root','spore'] },
    { packs:[['root','seed','seed'],['root','seed','spore'],['root','root','seed','spore']], boss:'ancient', adds:['root','seed'] },
  ];
  const encounter = run => ENCOUNTERS[Math.min(run.stage, ENCOUNTERS.length)-1];
  const enemyBoss = run => MONSTERS[encounter(run).boss];
  function makeMonster(id, hpScale=1, atkScale=1, boss=false, grade=1) {
    const m=MONSTERS[id]; const hp=Math.round(m.hp*hpScale);
    return { id:'monster-'+id, name:m.name, label:m.label, element:m.element, role:m.role, row:m.row, grade,
      maxHp:hp, hp, atk:m.atk*atkScale, def:m.def, spd:m.spd, cd:m.spd*.5, sp:0, shield:0,
      low:m.low, high:grade>=CONFIG.T4.highSkillGrade ? m.high : null, hcd:m.high ? m.high.cd*.5 : 0,
      status:[], boss, monster:true, host:false };
  }
  function buildEnemyTeam(run, kind) {
    // 체험전은 적 편성·수치 모두 고정. 기존 모험도 구간·칸별로 편성 전체를 지정한다.
    if (kind==='meta') return [
      makeMonster('bramble',17,1.65,true,3),
      makeMonster('root',2.15,1.65),makeMonster('seed',1.8,1.65),makeMonster('spore',1.8,1.45),
    ];
    if (kind==='trial') return [
      makeMonster('bramble',2.75,1.25,true,3),
      makeMonster('seed',1.5,1.0), makeMonster('spore',1.4,1.15),
    ];
    const e=encounter(run), sm=stageMult(run), t=CONFIG.T6;
    if (kind!=='boss') return e.packs[run.step % e.packs.length].map(id=>makeMonster(id,sm*t.normalHp,sm*t.normalAtk));
    const size=run.party.length, b=run.chosenBoss, tm=bossMult(b);
    return [makeMonster(e.boss,sm*tm*(t.bossHpBase+t.bossHpPerMember*size),sm*tm*(t.bossAtkBase+t.bossAtkPerMember*size),true,bossGrade(b)),
      ...e.adds.map(id=>makeMonster(id,sm*t.addHp,sm*t.addAtk))];
  }

  const TRIAL_PARTIES = {
    a:['에르핀','벨벳','셰럼'], b:['에르핀','벨벳','뮤트'],
  };
  function playTrial(key) {
    if (key!=='a' && key!=='b') throw new RangeError('Unknown trial party');
    const run=newRun(3,{hostId:'에르핀',frames:true,trial:true});
    run.party=TRIAL_PARTIES[key].map((id,uid)=>({uid,id,grade:3,host:uid===0}));
    const bt=simulateBattle(run,'trial',true);
    bt.trial.key=key;
    return bt;
  }

  // 플레이 기록에서 가져온 사도들을 먼저 써보는 고정 파티들. 일부 명단은 연구의 핵심만 남긴 데모용 재구성.
  const META_PARTIES = [
    {id:'pure',label:'순수 · 왕마력탄 연사',goal:'버티면서 첫 처치를 만들고, 처치로 되찾은 SP로 연사',units:['에르핀(왕도)','비비','아일라','비비(신성)','우로스','뮤트']},
    {id:'pure-ran',label:'순수 · 란의 몰이 사냥',goal:'란의 늑대 표식으로 몬스터 체력을 깎고 왕마력탄으로 마무리',units:['에르핀(왕도)','비비','아일라','비비(신성)','우로스','란']},
    {id:'pure-sparrow',label:'순수 · 스패럿의 표적',goal:'스패럿이 체력이 가장 큰 적에 낙인을 걸고 아군 회복 지원',units:['에르핀(왕도)','비비','아일라','비비(신성)','우로스','스패럿']},
    {id:'lively',label:'활발 · 강화 평타',goal:'벨라와 모모가 전열을 돕는 동안 네르의 강화 평타 유지',units:['네르(빡침)','벨라','우이','비비(신성)','모모','우로스']},
    {id:'lively-shuro',label:'활발 · 슈로의 조율',goal:'슈로가 딜러의 평타를 강화해 네르의 연속 공격 지원',units:['네르(빡침)','벨라','우이','슈로','모모','우로스']},
    {id:'sad',label:'우울 · 달빛 장판',goal:'스노키가 버티고 포셔가 적 행동을 끊어 요미의 지속 피해가 쌓임',units:['요미','스노키','포셔','비비(신성)','우로스','키샤']},
    {id:'sad-shock',label:'우울 · 감전으로 시간 벌기',goal:'아사나와 아멜리아(R41)가 버티는 시간에 달빛 피해 누적',units:['요미','아사나','아멜리아(R41)','비비(신성)','우로스','키샤']},
    {id:'cold',label:'냉정 · 고학년 예열',goal:'이드와 아라그니아가 시간을 벌어 우이의 고학년을 단계별로 강화',units:['우이(기억)','이드','디아나(왕년)','아라그니아','비비(신성)','우로스']},
    {id:'mad',label:'광기 · 두 딜러와 시간 가속',goal:'실비아와 리뉴아의 지원을 받으며 스키아와 티그가 공격',units:['스키아','실비아','리뉴아','비비(신성)','우로스','티그(영웅)']},
    {id:'mad-guard',label:'광기 · 보호막과 후열 공략',goal:'네티의 보호막 뒤에서 스키아·티그·롤렛으로 밀어붙이는 실전 조합',units:['스키아','네티','실비아','롤렛','우로스','티그(영웅)']},
    {id:'mad-folang',label:'광기 · 폴랑의 회복 지원',goal:'폴랑의 회복과 스킬 피해 강화로 두 딜러의 전투 지속',units:['스키아','실비아','리뉴아','폴랑','우로스','티그(영웅)']},
  ].map(p=>({...p,host:p.units[0]}));
  function playMeta(id) {
    const p=META_PARTIES.find(x=>x.id===id);
    if (!p) throw new RangeError('Unknown meta party');
    const run=newRun(17,{hostId:p.host,frames:true,trial:true,meta:true});
    const affinity=unitById[p.host].element;
    run.party=p.units.map((id,uid)=>({id,uid,grade:3,host:uid===0,affinity:unitById[id].element==='공명'?affinity:undefined}));
    const b=simulateBattle(run,'meta',true); b.meta=p; return b;
  }

  // 한국판 공개 팬 계산기에서 대조한 곡선. 출처: https://tr.triple-lab.com/dealdesc
  // 계산기와 같은 입력/계수만 재현. 본편 내부 구현이나 실측 사도/적 스탯을 뜻하지 않는다.
  const combatReference = Object.freeze({
    attackFactor(atk,def) {
      const deficit=def/2-atk;
      if(deficit<=393.75) return .8;
      return Math.max(.05,3150/(3150+2*deficit));
    },
    criticalMultiplier(criticalDamage,criticalResist) {
      const gap=criticalDamage-criticalResist;
      if(gap<0) return Math.max(1.15,84375/(28125-gap)-1.7);
      return Math.min(4,4.3-3375/(gap+1125));
    },
    damage({atk,def,mult=1,element=1,dealt=0,taken=0,attackScaled=true,critical=false,criticalDamage=0,criticalResist=0}) {
      return atk*mult*element*(attackScaled?combatReference.attackFactor(atk,def):1)
        *(critical?combatReference.criticalMultiplier(criticalDamage,criticalResist):1)
        *Math.max(.25,1+dealt+taken);
    },
  });

  function elemMult(att, def, advPlus) {
    const s = CONFIG.T5.strongAgainst;
    if (s[att.element] && s[att.element].includes(def.element)) return CONFIG.T5.advantage + (advPlus || 0);
    if (s[def.element] && s[def.element].includes(att.element)) return CONFIG.T5.disadvantage;
    return 1;
  }

  function pickTarget(foes) {
    const alive = foes.filter(f => f.hp > 0);
    if (!alive.length) return null;
    const front = Math.min(...alive.map(f => f.row));
    return alive.filter(f => f.row === front).sort((a, b) => a.hp - b.hp)[0];
  }

  // 전투를 끝까지 계산하고, 화면 재생용 프레임을 돌려준다
  function simulateBattle(run, kind, wantFrames) {
    const T4 = CONFIG.T4; const dt = 0.1; const r = run.r;
    const A = buildPlayerTeam(run); const B = buildEnemyTeam(run, kind);
    const burstPct = itemSum(run, 'burstPct'), healPct = itemSum(run, 'healPct');
    const bossDmg = kind === 'boss' ? itemSum(run, 'bossDmg') : 0;
    const advPlus = itemSum(run, 'advPlus');
    const amp = tagAmp(run);
    const frames = []; const events = []; const moments = [];
    const meta = kind==='meta';
    const metrics = meta ? {lowCasts:0,highCasts:0,basicHits:0,extraBasicHits:0,royalShots:0,royalRefund:0,firstLow:null,firstHostKill:null,hostDamage:0} : null;
    const trial = kind==='trial' ? { shield:0, absorbed:0, sp:0, casts:0 } : null;
    const note = (type, src, dst, value, label) => {
      if (!trial) return;
      if (type==='cast' && src.host && label==='마력탄 폭주') trial.casts++;
      else if (type==='shield' && dst.host && src!==dst) trial.shield+=value;
      else if (type==='absorb' && dst.host) trial.absorbed+=value;
      else if (type==='sp' && dst.host && src!==dst) trial.sp+=value;
      else return;
      moments.push({type,source:src.name,target:dst.name,value,label});
    };
    const snap = () => ({ a: A.map(f => [f.hp, f.shield, f.sp]), b: B.map(f => [f.hp, f.shield, f.sp]) });
    if (wantFrames) frames.push({ t: 0, s: snap(), e: [] });
    let t = 0;

    const sumStatus = (f, kind2) => f.status.reduce((v, x) => v + (x.kind === kind2 ? x.value : 0), 0);
    const has = (f, kind2) => f.status.some(x => x.kind === kind2);
    const alive = list => list.filter(x => x.hp > 0);
    const lowest = list => alive(list).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
    const weak = list => alive(list).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
    const healCut = f => f.status.reduce((m, x) => x.kind === 'bleed' ? Math.max(m, x.heal) : m, 0);
    const back = list => { const al = alive(list); if (!al.length) return null; const m = Math.max(...al.map(x => x.row)); return al.filter(x => x.row === m).sort((x, y) => x.hp - y.hp)[0]; };

    const adjustedAtk = f => Math.max(0, f.atk*(1+sumStatus(f,'atkUp')-sumStatus(f,'atkDown')));
    const resolveDamage = (atk,f,target,mult,isPlayer,isSkill) => {
      const result = combatReference.damage({
        atk: atk*T4.referenceAtkUnit, def: target.def*T4.referenceDefUnit, mult,
        element: elemMult(f,target,isPlayer?advPlus:0),
        dealt: (f.synergyDamage||0)+(isSkill&&isPlayer?burstPct:0)+(isPlayer&&target.boss?bossDmg:0)+sumStatus(f,isSkill?'skillUp':'basicUp'),
        taken: sumStatus(target,'vuln'),
      });
      // 작은 정수 HP와 최소 1 피해는 데모 규칙. 검증되지 않은 한국판 치확은 사용하지 않는다.
      return atk>0 && mult>0 ? Math.max(1,Math.round(result/T4.referenceAtkUnit)) : 0;
    };

    // 피해 한 번 (평타·스킬 공통)
    const hit = (f, target, mult, isPlayer, isSkill) => {
      const dmg=resolveDamage(adjustedAtk(f),f,target,mult,isPlayer,isSkill);
      const absorbed = Math.min(target.shield, dmg); target.shield -= absorbed;
      if (absorbed) note('absorb', f, target, absorbed, '');
      const taken = dmg - absorbed;
      const hpBefore=target.hp;
      target.hp = Math.max(0, target.hp - taken);
      if (meta && f.host && target !== f) {
        metrics.hostDamage+=hpBefore-target.hp;
        if (target.hp===0 && metrics.firstHostKill===null) metrics.firstHostKill=Math.round(t*10)/10;
      }
      const thorn = sumStatus(target, 'thorn');
      if (thorn > 0 && taken > 0 && f.hp > 0) { const back2 = Math.max(1, Math.round(taken * thorn)); f.hp = Math.max(0, f.hp - back2); }
      return dmg;
    };

    // 효과 블록 실행
    const apply = (f, effects, allies, foes, isPlayer, front, label) => {
      for (const e of effects) {
        const tag = TAG_NAMES[e.type]; const k = (isPlayer && tag && amp[tag]) || 1;
        const bossK = f.boss ? CONFIG.T6.bossHealMult : 1;
        let targets;
        if (FOE_EFFECTS.has(e.type)) targets = e.target === 'all' ? alive(foes) : [e.target === 'back' ? back(foes) : e.target === 'weak' ? weak(foes) : (front && front.hp > 0 ? front : pickTarget(foes))];
        else targets = e.target === 'self' ? [f] : e.target === 'all' ? alive(allies) : [lowest(allies)];
        targets = targets.filter(Boolean);
        if (meta) {
          if (FOE_EFFECTS.has(e.type)) {
            if (e.target==='tough') targets=alive(foes).sort((a,b)=>b.maxHp-a.maxHp).slice(0,1);
            if (e.target==='two') targets=r.shuffle(alive(foes)).slice(0,2);
          } else {
            const team=alive(allies);
            if (e.target==='lowsp') targets=team.sort((a,b)=>a.sp-b.sp).slice(0,1);
            if (e.target==='front') targets=team.sort((a,b)=>a.row-b.row||a.hp-b.hp).slice(0,1);
            if (e.target==='highest') targets=team.sort((a,b)=>adjustedAtk(b)-adjustedAtk(a)).slice(0,1);
            if (e.target==='dealers') targets=team.filter(x=>x.role==='dealer');
          }
        }
        if (e.cond === 'shocked') targets = targets.filter(tg => has(tg, 'shock'));
        for (const tg of targets) {
          if (e.type === 'dmg') { const d = hit(f, tg, e.mult * k, isPlayer, true); events.push(`${f.name} ${label} → ${tg.name} ${d}`); }
          else if (e.type === 'pulse') {
            const mult=e.mult*(f.id==='우이(기억)'?1+.4*((f.memoryStage||1)-1):1);
            tg.status.push({kind:'pulse',value:0,source:f,mult,src:isPlayer,t:e.dur,acc:0,label});
            events.push(`${f.name} ${label} → ${tg.name}`);
          }
          else if (e.type === 'heal') { const h = Math.round(tg.maxHp * e.pct * k * (1 + (isPlayer ? healPct : 0)) * bossK * (1 - healCut(tg))); tg.hp = Math.min(tg.maxHp, tg.hp + h); events.push(`${f.name} → ${tg.name} 회복 ${h}`); }
          else if (e.type === 'shield') { const shield = Math.round(f.maxHp * e.pct * k * bossK); tg.shield += shield; note('shield', f, tg, shield, label); events.push(`${f.name} ${label}`); }
          else if (e.type === 'sp') { const previous = tg.sp; tg.sp = Math.min(100, tg.sp + Math.round(e.amount * k)); if (tg.sp>previous) note('sp', f, tg, tg.sp-previous, label); }
          else if (e.type === 'spDown') { tg.sp = Math.max(0, tg.sp - Math.round(e.amount * k)); }
          else if (e.type === 'bleed') { tg.status.push({ kind: 'bleed', value: 0, atk: adjustedAtk(f), mult: e.value*k, source:f, heal: e.heal || 0, src: isPlayer, t: e.dur, acc: 0 }); }
          else if (e.type === 'cdr') { tg.hcd -= e.value * k; }
          else if (e.type === 'down') { tg.status.push({ kind: 'down', value: 1, t: e.dur * k }); events.push(`${tg.name} 기절`); }
          else tg.status.push({ kind: e.type, value: e.value * k, t: e.dur }); // shock, thorn, atkUp, atkDown, spdUp
        }
      }
    };

    const royalShot = (f, foes) => {
      const live=alive(foes);
      if (!live.length || f.sp<20) { f.barrage=0; return; }
      f.sp-=20;
      const primary=r.pick(live);
      const targets=[primary,...live.filter(x=>x!==primary && x.row===primary.row)];
      let killed=0;
      for (const x of targets) {
        hit(f,x,x===primary?1.20:.55,true,true);
        if (x.hp===0) killed++;
      }
      metrics.royalShots++;
      events.push(`${f.name} 왕마력탄 → ${primary.name}`);
      if (killed) {
        const before=f.sp;
        f.sp=Math.min(100,f.sp+20*killed); metrics.royalRefund+=f.sp-before;
        events.push(`왕마력탄 처치 · SP +${f.sp-before}`);
      }
      if (f.sp<20) {
        f.barrage=0; apply(f,f.low.effects.filter(e=>e.type==='heal'),[f],foes,true,null,f.low.name);
      } else f.barrage=.45;
    };
    const act = (f, allies, foes, isPlayer) => {
      if (has(f, 'down')) return;
      if (meta && f.barrage>0) { f.barrage-=dt; if(f.barrage<=0) royalShot(f,foes); return; }
      // 고학년 스킬: 쿨타임마다 (평타와 따로)
      if (f.high) {
        f.hcd -= dt;
        if (f.hcd <= 0) {
          f.hcd += f.high.cd;
          if(meta && f.host) metrics.highCasts++;
          if(meta && f.id==='우이(기억)') f.memoryStage=Math.min(3,(f.memoryStage||0)+1);
          apply(f, f.high.effects, allies, foes, isPlayer, pickTarget(foes), f.high.name);
        }
      }
      f.cd -= dt * Math.max(0.2, 1 + sumStatus(f, 'spdUp') - sumStatus(f, 'shock')); if (f.cd > 0) return;
      f.cd += f.spd;
      const target = pickTarget(foes); if (!target) return;
      const useSkill = f.low && f.sp >= 100;
      if (useSkill) {
        if(meta && f.host) { metrics.lowCasts++; if(metrics.firstLow===null) metrics.firstLow=Math.round(t*10)/10; }
        if(meta && f.id==='에르핀(왕도)') {
          apply(f,f.low.effects.filter(e=>e.type==='shield'),allies,foes,isPlayer,target,f.low.name);
          royalShot(f,foes); return;
        }
        f.sp = 0; note('cast', f, f, 1, f.low.name); apply(f, f.low.effects, allies, foes, isPlayer, target, f.low.name); return;
      }
      f.sp = Math.min(100, f.sp + T4.spPerHit);
      hit(f, target, 1, isPlayer, false);
      if(meta && f.host) metrics.basicHits++;
      const extra = sumStatus(f,'extraBasic');
      if(meta && extra>0) {
        const next=target.hp>0?target:pickTarget(foes);
        if(next) { hit(f,next,extra,isPlayer,false); if(f.host) metrics.extraBasicHits++; }
      }
      const oa = f.passive && f.passive.onAttack;
      if (oa && r() < oa.chance) apply(f, oa.effects, allies, foes, isPlayer, target, f.passive.name);
    };

    for (const f of A) if (f.passive && f.passive.start) apply(f, f.passive.start, A, B, true, null, f.passive.name);
    for (const f of B) if (f.passive && f.passive.start) apply(f, f.passive.start, B, A, false, null, f.passive.name);

    let result = null;
    while (!result) {
      t += dt;
      for (const f of A.concat(B)) {
        if (!f.status.length) continue;
        // 쓰라림: 1초마다 피해 (방어 비율 적용, 보호막이 먼저 받음)
        for (const x of f.status) if (x.kind === 'bleed' && f.hp > 0 && (x.acc += dt) >= 1) {
          x.acc -= 1;
          const d = resolveDamage(x.atk,x.source,f,x.mult,x.src,false);
          const ab = Math.min(f.shield, d); f.shield -= ab; f.hp = Math.max(0, f.hp - (d - ab));
        }
        for (const x of f.status) if (x.kind==='pulse' && f.hp>0 && (x.acc+=dt)>=.999) {
          x.acc-=1; hit(x.source,f,x.mult,x.src,true);
        }
        f.status = f.status.filter(x => (x.t -= dt) > 0);
      }
      for (const f of A) if (f.hp > 0) act(f, A, B, true);
      for (const f of B) if (f.hp > 0) act(f, B, A, false);
      if (B.every(f => f.hp <= 0)) result = 'win';
      else if (A.every(f => f.hp <= 0)) result = 'lose';
      else if (t >= T4.battleTimeLimit) result = 'timeout';
      if (wantFrames) { frames.push({ t: Math.round(t * 10) / 10, s: snap(), e: events.splice(0), ...(trial ? {m:moments.splice(0)} : {}) }); }
    }
    run.battles++;
    return { result, win: result === 'win', time: Math.round(t * 10) / 10, A, B, frames, ...(trial ? {trial} : {}), ...(meta ? {metrics} : {}) };
  }

  // ───────────────────────── 진행 (화면과 시뮬레이션이 같이 쓴다) ─────────────────────────
  function log(run, type, data) { run.log.push({ stage: run.stage, type, ...data }); }

  function chooseBoss(run, idx) { // R3
    run.chosenBoss = run.bossChoices[idx];
    log(run, 'boss', { id: run.chosenBoss.id, tier: run.chosenBoss.tier, eldain: !!run.chosenBoss.eldain });
    run.step = 0; run.phase = 'path'; rollNodes(run);
  }

  function chooseNode(run, idx) { // R6
    const node = run.nodeChoices[idx];
    log(run, 'node', { node });
    run.lastGain = null;
    if (node === 'item') {
      // 쉬어 가기: 싸우지 않고 지침만 회복. 사기템 없음
      run.lastGain = { rested: run.fatigue }; run.fatigue = 0;
      log(run, 'rest', {});
      advanceStep(run); return { node };
    }
    const battle = simulateBattle(run, 'normal', run.opts.frames);
    log(run, 'battle', { kind: 'normal', result: battle.result, time: battle.time });
    if (!battle.win) {
      // 일반 전투는 져도 판이 끝나지 않는다. 보상 없음 + 지침
      run.fatigue++;
      run.lastGain = { lost: true };
      advanceStep(run);
      return { node, battle };
    }
    // 이기면 경험 + 사기템 (희귀 확률 높음). 경험이 차면 월반
    run.exp++;
    run.lastGain = { exp: run.exp };
    if (run.exp >= CONFIG.T3.battleExpPerGrade) {
      run.exp = 0;
      const low = run.party.slice().sort((a, b) => a.grade - b.grade)[0];
      low.grade += 1;
      run.lastGain = { gradeUp: low.id, grade: low.grade, exp: 0 };
      log(run, 'gradeup', { id: low.id, grade: low.grade });
    }
    run.phase = 'item'; rollItems(run, CONFIG.T3.pickFromBattle, CONFIG.T3.battleRareRate);
    return { node, battle };
  }

  function chooseItem(run, idx) { // R7
    const it = run.itemChoices[idx]; run.items.push(it);
    if (it.fx.gradeUp) { const low = run.party.slice().sort((a, b) => a.grade - b.grade)[0]; low.grade += it.fx.gradeUp; }
    log(run, 'item', { id: it.id });
    advanceStep(run);
  }
  function skipItem(run) { log(run, 'item', { id: null }); advanceStep(run); }

  function advanceStep(run) {
    run.step++;
    if (run.step >= CONFIG.T1.stepsPerStage) { run.phase = 'boss'; return; }
    run.phase = 'path'; rollNodes(run);
  }

  function fightBoss(run) {
    const battle = simulateBattle(run, 'boss', run.opts.frames);
    log(run, 'battle', { kind: 'boss', result: battle.result, time: battle.time, tier: run.chosenBoss.tier });
    run.fatigue = 0; // 지침은 보스전까지
    if (!battle.win) { endRun(run); return battle; }
    run.phase = 'recruit';
    return battle;
  }

  // R4 영입 / R5 교체. replaceUid: null이면 추가(자리 있을 때) 또는 영입 안 함
  function recruit(run, replaceUid) {
    const b = run.chosenBoss; const grade = bossGrade(b);
    const full = run.party.length >= CONFIG.T1.partyMax;
    if (!full) { run.party.push({ uid: run.nextUid++, id: b.id, grade }); log(run, 'recruit', { id: b.id, grade }); }
    else if (replaceUid != null) {
      const i = run.party.findIndex(m => m.uid === replaceUid && !m.host);
      if (i >= 0) { const out = run.party[i]; run.party[i] = { uid: run.nextUid++, id: b.id, grade }; log(run, 'swap', { in: b.id, out: out.id }); }
    } else log(run, 'recruit-skip', { id: b.id });
    if (b.tier === 3) run.achievements.add('star3');
    if (b.eldain) run.achievements.add('eldain');
    const counts = {}; run.party.forEach(m => { const e = unitById[m.id].element; counts[e] = (counts[e] || 0) + 1; });
    if (Object.values(counts).some(c => c >= 4)) run.achievements.add('mono4');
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
    run.stage++; if (run.endless && run.stage >= 6) run.achievements.add('endless6');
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
    CONFIG, ITEMS, UNITS, NORMAL_UNITS, ELDAIN_UNITS, HOST_POOL, unitById, TAG_NAMES, tagCounts, tagAmp, eldainRate, bossMult, bossGrade,
    combatReference, start, playTrial, TRIAL_PARTIES, playMeta, META_PARTIES, enemyBoss, chooseBoss, chooseNode, chooseItem, skipItem, fightBoss, recruit, goEndless, endRun,
    partyCounts, synergyBonus, teamSynergy, elemMult, reachedStage, playCode, buildPlayerTeam, stageMult,
  };
});
