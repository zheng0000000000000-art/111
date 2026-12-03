/* ───────── 한 판의 규칙 (화면 없이도 돈다) ─────────
   6막. 막마다 고르는 칸 2개 + 휴게실 + 보스. 1~5막 보스를 넘으면 동료 1명 합류. */
const NODE = { battle: '전투', elite: '강적', shop: '상점', event: '이벤트', boss: '보스', rest: '휴게실' };

function newRun(leadId, seed) {
  leadId = 'iris'; const r = rng(seed);
  const G = { v: 3, seed, lead: leadId, party: [{ id: leadId, stage: 0, temper: CHARS[leadId].temper }], shards: 0, act: 0, col: 0, lane: null, lives: 2, notes: {}, achievements: {}, evIdx: 0, done: null,
    stats: { battles: 0, dmg: 0, leadDmg: 0, heal: 0, leadHeal: 0, taken: 0, leadTaken: 0, shield: 0, leadShield: 0, adlib: 0, ult: 0, proc: 0, kills: 0, best: 0, stars: 0, mvp: 0, earned: 0, spent: 0, log: [] } };
  G.map = [];
  for (let a = 0; a < 6; a++) {
    const cols = [];
    for (let c = 0; c < 2; c++) {
      const lanes = [[0, 1, 2], [0, 1, 2], [0, 1], [1, 2], [0, 2]][r() * 5 | 0];
      let nodes = lanes.map(lane => { let x = r(), type = x < 0.46 ? 'battle' : x < 0.75 ? 'event' : 'shop'; if (a === 0 && (c === 0 || type === 'elite')) type = c === 0 ? 'battle' : 'event'; return { type, lane, temper: TEMPER_KEYS[r() * 5 | 0] }; });
      if (!nodes.some(n => n.type === 'battle' || n.type === 'elite')) nodes[r() * nodes.length | 0].type = 'battle';
      if (nodes.every(n => n.type === nodes[0].type) && !(a === 0 && c === 0)) nodes[nodes.length - 1].type = nodes[0].type === 'battle' ? (r() < 0.5 ? 'event' : 'shop') : 'battle';
      cols.push(nodes);
    }
    cols.push([{ type: 'rest', lane: 1, temper: 'sun' }]);
    cols.push([{ type: 'boss', lane: 1, temper: BOSSES[a].temper }]);
    G.map.push(cols);
  }
  return G;
}
function reachable(G, n) { return G.lane == null || n.type === 'boss' || n.type === 'rest' || Math.abs(n.lane - G.lane) <= 1; }
function advance(G, node) { G.lane = node.lane; G.col++; if (G.col >= G.map[G.act].length) { G.col = 0; G.lane = null; G.act++; } }
function stageCost(m) { return STAGES[m.stage].cost; }
function lowestMember(G) { return G.party.reduce((a, b) => b.stage < a.stage ? b : a); }
function grow(G, m, cost) { if (m.stage >= 3 || G.shards < cost) return false; G.shards -= cost; G.stats.spent += cost; m.stage++; return true; }
function gain(G, n) { G.shards += n; G.stats.earned += n; }
function partySynergy(G) { return synergyOf(G.party.map(m => m.temper)); }
function matchup(G, temper) { let good = 0, bad = 0; G.party.forEach(m => { const a = affinity(m.temper, temper); if (a > 1) good++; else if (a < 1) bad++; }); return { good, bad }; }

function recruitChoices(G,r){
 const have=new Set(G.party.map(m=>m.id)),pool=Object.values(CHARS).filter(c=>!have.has(c.id)),out=[];
 const counts={};G.party.forEach(m=>counts[m.temper]=(counts[m.temper]||0)+1);
 const pick=(pred)=>{const p=pool.filter(c=>!out.includes(c.id)&&pred(c));if(p.length){const c=p[Math.floor(r()*p.length)];out.push(c.id);}};
 const missingRoles=['tank','dealer','support'].filter(role=>!G.party.some(m=>CHARS[m.id].role===role));
 if(missingRoles.length)pick(c=>missingRoles.includes(c.role));else pick(c=>c.row==='front'&&needFront(G));
 if(out.length===0)pick(()=>true);
 pick(c=>c.temper==='prism'||counts[c.temper]>0);
 pick(c=>c.temper!=='prism'&&!counts[c.temper]);
 while(out.length<3&&out.length<pool.length)pick(()=>true);
 return out;
}
function needFront(G) { return G.party.filter(m => CHARS[m.id].row === 'front').length < (G.party.length >= 3 ? 2 : 1); }
function recruit(G, id, temper) { if(G.party.length>=6||G.party.some(m=>m.id===id)) return; const c = CHARS[id]; G.party.push({ id, stage: JOIN_STAGE[Math.min(G.act, 4)], temper: c.temper === 'prism' ? (temper || CHARS[G.lead].temper) : c.temper }); }
function comboOf(G,id){const c=CHARS[id],fx=[...(c.adlib?.fx||[]),...(c.ult?.fx||[]),...(c.passive?.fx||[])],tags=[];if(fx.some(f=>f.k==='heal'||f.k==='shield'))tags.push('회복·보호막');if(fx.some(f=>f.k==='sp'||f.s==='sprPct'))tags.push('SP 지원');if(fx.some(f=>f.s==='aspd'))tags.push('공격 속도');if(fx.some(f=>f.k==='stun'||f.k==='debuff'||f.k==='dispel'))tags.push('적 제어');if(fx.some(f=>f.k==='dmg'))tags.push('공격');return tags;}

function shopOffers(G, r) {
  const cand = G.party.filter(m => m.stage < 3), out = [];
  const pick = cand.slice().sort(() => r() - 0.5).slice(0, 2);
  pick.forEach(m => out.push({ kind: 'lesson', id: m.id, cost: Math.ceil(stageCost(m) * 0.6), full: stageCost(m) }));
  const low = cand.slice().sort((a, b) => a.stage - b.stage).slice(0, 2);
  if (low.length === 2) { const full = stageCost(low[0]) + stageCost(low[1]); out.push({ kind: 'duo', ids: low.map(m => m.id), cost: Math.ceil(full * 0.65), full }); }
  return out;
}
function eventOptions(G) {
  const lead = G.party[0], low = lowestMember(G), o = [{ kind: 'gift', n: REWARD.gift(G.act) }];
  if (low.stage < 3) o.push({ kind: 'class', id: low.id });
  if (lead.stage < 3 && low !== lead) o.push({ kind: 'focus', cost: Math.ceil(stageCost(lead) / 2) });
  return o;
}
/* 전투가 끝난 뒤 기록을 모으고, 파티 연구 노트를 확인한다 */
function recordBattle(G, b, node, star) {
  const lead = b.allies[0], S = G.stats, tot = k => b.allies.reduce((s, u) => s + u.st[k], 0);
  const dmg = tot('dmg'), taken = tot('taken'), heal = tot('heal');
  const rows = b.allies.map(u => ({ id: u.id, dmg: u.st.dmg, taken: u.st.taken, heal: u.st.heal + u.st.shield, kills: u.st.kills, adlib: u.st.adlib, ult: u.st.ult }));
  const top = rows.reduce((a, x) => x.dmg > a.dmg ? x : a);
  const res = { win: b.over === 'win', why: b.why, time: b.t, rows, dmg, leadShare: dmg ? lead.st.dmg / dmg : 0, takenShare: taken ? lead.st.taken / taken : 0, mvp: top.id, newNotes: [], newAchievements: [], achievementReward: 0, reward: 0 };
  if (!res.win) return res;
  S.battles++; S.dmg += dmg; S.leadDmg += lead.st.dmg; S.taken += taken; S.leadTaken += lead.st.taken; S.heal += heal + tot('shield'); S.leadHeal += lead.st.heal + lead.st.shield;
  S.adlib += lead.st.adlib; S.ult += lead.st.ult; S.proc += lead.st.proc; S.kills += lead.st.kills; S.best = Math.max(S.best, lead.st.best); if (top.id === G.lead) S.mvp++;
  const counts={};G.party.forEach(m=>counts[m.temper]=(counts[m.temper]||0)+1);const ctx={units:b.allies,dmg,counts,roles:new Set(G.party.map(m=>CHARS[m.id].role)),tempers:new Set(G.party.map(m=>m.temper)),synergy:partySynergy(G)};
  for (const n of PARTY_NOTES) if (!G.notes[n.id] && n.test(ctx)) { G.notes[n.id] = true; res.newNotes.push(n); gain(G, REWARD.note); }
  G.achievements=G.achievements||{};
  for(const a of LEAD_ACHIEVEMENTS)if(!G.achievements[a.id]&&a.test(lead.st)){G.achievements[a.id]=true;res.newAchievements.push(a);res.achievementReward+=a.reward;gain(G,a.reward);}
  res.reward = node.type === 'boss' ? REWARD.boss(G.act, star) : node.type === 'elite' ? REWARD.elite(G.act) : REWARD.battle(G.act);
  if (node.type === 'boss') S.stars += star + 1;
  gain(G, res.reward);
  S.log.push({ act: G.act, type: node.type, share: res.leadShare });
  return res;
}

/* 밸런스 확인용 자동 플레이: 무작위 경로, 주연부터 키우기 */
function autoRun(leadId, seed, star = 1, smart = true, noGrowth = false) {
  const G = newRun(leadId, seed), r = rng(seed * 7 + 1), out = { reached: 0, win: false, fights: [] };
  const spend = () => { let go = true; while (go) { go = false; const order = [G.party[0], ...G.party.slice(1).sort((a, b) => a.stage - b.stage)]; for (const m of (smart && !noGrowth ? order : [])) if (m.stage < 3 && G.shards >= stageCost(m)) { grow(G, m, stageCost(m)); go = true; break; } } };
  while (G.act < 6) {
    const opts = G.map[G.act][G.col].filter(n => reachable(G, n)), node = opts[r() * opts.length | 0];
    if (node.type === 'rest') { spend(); }
    else if (node.type === 'shop' && !noGrowth) { for (const o of shopOffers(G, r)) if (o.kind === 'lesson' && G.shards >= o.cost) { const m = G.party.find(x => x.id === o.id); if (m.stage < 3) grow(G, m, o.cost); } }
    else if (node.type === 'shop') { /* 무강화 비교용 */ }
    else if (node.type === 'event') { const o = noGrowth ? null : eventOptions(G).find(x => x.kind === 'class'); if (o) G.party.find(m => m.id === o.id).stage++; else gain(G, REWARD.gift(G.act)); }
    else {
      const kind = node.type, st = kind === 'boss' ? star : 0;
      let b = simulate(G.party, buildEncounter(G.act, kind, node.temper, st, r, G.party), r() * 1e9 | 0);
      if (b.over !== 'win' && G.lives > 1) { G.lives--; b = simulate(G.party, buildEncounter(G.act, kind, node.temper, st, r, G.party), r() * 1e9 | 0); }
      out.fights.push({ act: G.act, kind, win: b.over === 'win', why: b.why, t: b.t, hp: b.allies.reduce((s, u) => s + u.hp, 0) / b.allies.reduce((s, u) => s + u.maxHp, 0), n: G.party.length, stages: G.party.map(m => m.stage).join('') });
      if (b.over !== 'win') { out.reached = G.act; out.shards = G.stats.earned; return out; }
      recordBattle(G, b, node, st);
      if (kind === 'boss' && G.act < 5) { const c = recruitChoices(G, r); recruit(G, needFront(G) ? c.find(id => CHARS[id].row === 'front') || c[0] : c[0]); }
    }
    advance(G, node);
  }
  out.win = true; out.reached = 6; out.shards = G.stats.earned; out.stages = G.party.map(m => m.stage).join(''); out.notes = Object.keys(G.notes).length; out.achievements=Object.keys(G.achievements||{}).length; return out;
}
