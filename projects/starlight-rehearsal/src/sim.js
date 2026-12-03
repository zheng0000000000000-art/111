/* ───────── 전투 시뮬레이션 (화면과 분리: 밸런스 검증도 이 코드로 돌린다) ─────────
   실시간 자동 전투. 전열·중열·후열이 사거리만큼 다가가 싸운다.
   SP가 차면 저학년 스킬, 대기시간이 끝나면 고학년 스킬이 자동 발동한다. */
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const ROW = { front: { range: 76, home: 340 }, mid: { range: 250, home: 235 }, back: { range: 400, home: 130 } };
function affinity(a, b) { if ((a==='gale'&&b==='shade')||(a==='shade'&&b==='gale')) return AFF_GOOD; if (BEATS[a] === b) return AFF_GOOD; if (BEATS[b] === a) return AFF_BAD; return 1; }
function synergyOf(tempers) { const n = {}; let best = 0, key = null; tempers.forEach(t => { n[t] = (n[t] || 0) + 1; if (n[t] > best) { best = n[t]; key = t; } }); for (const [need, v] of SYNERGY) if (best >= need) return { count: best, temper: key, bonus: v, need }; return { count: best, temper: key, bonus: 0, need: 0 }; }

let UID = 1;
function mkUnit(def, o = {}) {
  const st = STAGES[o.stage || 0], syn = o.syn || 0;
  const maxHp = Math.round(def.hp * st.stat * (1 + syn));
  return {
    uid: UID++, def, id: def.id, name: def.name, side: o.side || 0, temper: o.temper || def.temper, row: def.row, stage: o.stage || 0, boss: !!def.boss,
    maxHp, hp: maxHp, atk: def.atk * st.stat, skillBonus: st.skill, synDmg: 1 + syn, same: o.same || 0,
    sp: def.sp0 || 0, spMax: def.spMax || 100, spr: def.spr ?? 5, ultT: (def.ultCd || 0) * (o.side ? 0.7 : 0.45),
    range: ROW[def.row].range, x: 0, y: 0, home: 0, buffs: [], shield: 0, shT: 0, stun: 0, atkT: 0.3, lock: 0, alive: true, walk: false,
    a: { atk: 0, cast: 0, hit: 0, die: 0 },
    st: { dmg: 0, taken: 0, heal: 0, shield: 0, adlib: 0, ult: 0, proc: 0, kills: 0, best: 0, ultMarked: 0, ultShield: 0, ultAwk: 0, ultParty: 0, ultTargets: 0, tactical: 0 },
  };
}
const bsum = (u, s) => { let v = 0; for (const b of u.buffs) if (b.s === s) v += b.v; return v; };

class Battle {
  constructor(o) {
    Object.assign(this, { r: rng(o.seed || (Math.random() * 1e9 | 0)), t: 0, limit: o.limit || 90, headless: !!o.headless, ev: [], over: null, why: '', wi: -1, waveSpecs: o.waves, enemies: [], phase: 'advance', phT: 1.0, scroll: 0, cut: null, act: o.act || 0 });
    this.allies = o.allies; this.place(this.allies, 0); this.allies.forEach(u => { u.x = u.home - 280; });
  }
  place(list, side) {
    const cnt = { front: 0, mid: 0, back: 0 };
    list.forEach(u => { const n = cnt[u.row]++; const hx = ROW[u.row].home - n * 46; u.side = side; u.range = ROW[u.row].range + (n % 3) * 16; u.home = side ? 1000 - hx : hx; u.y = 352 + [0, -26, 26][n % 3] + (u.row === 'mid' ? 8 : 0); });
  }
  spawn() { this.wi++; this.enemies = this.waveSpecs[this.wi].map(s => mkUnit(s.def, { side: 1, temper: s.temper })); this.place(this.enemies, 1); this.enemies.forEach(u => { u.x = u.home + 330; }); this.emit({ t: 'wave', n: this.wi + 1, of: this.waveSpecs.length }); }
  foes(u) { return (u.side ? this.allies : this.enemies).filter(x => x.alive); }
  pals(u) { return (u.side ? this.enemies : this.allies).filter(x => x.alive); }
  emit(e) { if (!this.headless) this.ev.push(e); }
  finish(res, why) { this.over = res; this.why = why || ''; }

  step(dt) {
    if (this.over || this.cut) return;
    this.t += dt; if (this.t >= this.limit) return this.finish('lose', 'time');
    if (this.phase === 'advance') {
      this.phT -= dt; this.scroll += dt * 170;
      for (const u of this.allies) if (u.alive) { const d = u.home - u.x; u.walk = true; u.x += Math.sign(d) * Math.min(Math.abs(d), 260 * dt); }
      if (this.phT <= 0) { this.spawn(); this.phase = 'fight'; }
      return;
    }
    for (const u of this.allies) if (u.alive) this.tick(u, dt);
    for (const u of this.enemies) if (u.alive) this.tick(u, dt);
    if (!this.allies.some(u => u.alive)) return this.finish('lose', 'down');
    if (!this.enemies.some(u => u.alive)) { if (this.wi < this.waveSpecs.length - 1) { this.phase = 'advance'; this.phT = 1.3; } else this.finish('win'); }
  }
  tick(u, dt) {
    for (let i = u.buffs.length - 1; i >= 0; i--) { const b = u.buffs[i]; b.d -= dt; if (b.s === 'bleed') { b.acc += dt; if (b.acc >= 0.5) { b.acc -= 0.5; this.raw(b.src, u, b.v * 0.5 * (1 + bsum(u, 'vuln')) * this.defenseMultiplier(b.src,u), { kind: 'dot' }); if (!u.alive) return; } } if (b.d <= 0) u.buffs.splice(i, 1); }
    if (u.shield > 0) { u.shT -= dt; if (u.shT <= 0) {u.shield = 0; this.endShield(u);} }
    if (u.def.enrage && !u.enraged && u.hp < u.maxHp * 0.5) { u.enraged = true; u.buffs.push({ s: 'aspd', v: 0.5, d: 999, key: 'enr' }, { s: 'out', v: 0.15, d: 999, key: 'enr2' }); this.emit({ t: 'say', u, text: '직접 볼 필요는 없다니까!' }); }
    u.ultT -= dt;
    if(u.barrage){const q=u.barrage;q.t-=dt;if(q.t<=0){const target=this.foes(u)[0];if(!target||u.sp<q.cost){u.barrage=null;u.buffs=u.buffs.filter(b=>b.key!=='barrageGuard');this.run(u,[{k:'heal',to:'self',p:.2}],{type:'adlib'});return;}u.sp-=q.cost;const kills=u.st.kills;this.hit(u,target,q.m,'skill','adlib');if(u.st.kills>kills)u.sp=Math.min(u.spMax,u.sp+q.killSP);q.t=q.interval;}return;}
    if (u.def.adlib) u.sp = Math.min(u.spMax, u.sp + (u.spr + bsum(u, 'spr') + u.spMax * bsum(u, 'sprPct')) * dt);
    if (u.stun > 0) { u.stun -= dt; u.walk = false; return; }
    if (u.lock > 0) { u.lock -= dt; return; }
    const foes = this.foes(u); if (!foes.length) { u.walk = false; return; }
    let tg = foes[0], best = 1e9; for (const f of foes) { const d = Math.abs(f.x - u.x); if (d < best) { best = d; tg = f; } }
    const near = best <= u.range + 70;
    if (u.def.ult && u.ultT <= 0 && near) return this.cast(u, 'ult', tg);
    if (u.def.adlib && u.sp >= u.spMax && near) return this.cast(u, 'adlib', tg);
    if (best > u.range) { u.x += Math.sign(tg.x - u.x) * 115 * dt; u.walk = true; return; }
    u.walk = false; u.atkT -= dt * (1 + bsum(u, 'aspd'));
    if (u.atkT <= 0) {
      u.atkT = u.def.as || 1.25; u.a.atk = 1;
      if (u.range > 100) this.emit({ t: 'proj', u, tg });
      this.hit(u, tg, 1, 'basic');
      if (u.def.adlib) u.sp = Math.min(u.spMax, u.sp);
      const p = u.def.passive; if (p && p.on === 'atk' && this.r() < p.chance) { u.st.proc++; this.emit({ t: 'proc', u, name: p.name }); this.run(u, p.fx, { type: 'passive', cur: tg.alive ? tg : null }); }
    }
  }
  cast(u, type, tg) {
    const d = u.def, sk = d[type]; let fx = sk.fx;
    if (type === 'ult') {
      u.ultT = d.ultCd; u.st.ult++;
      if (u.stage >= 3 && d.awaken) { const aw = d.awaken; fx = fx.map(f => f.k === 'dmg' && aw.ultMod ? { ...f, ...aw.ultMod } : f).concat(aw.ultAdd || []); u.st.ultAwk++; }
      if (u.shield > 0) u.st.ultShield++;
      u.st.ultParty = Math.max(u.st.ultParty, this.pals(u).length);
    } else { if(!fx.some(f=>f.k==='barrage'))u.sp = 0; u.st.adlib++; }
    u.lock = type === 'ult' ? 0.7 : 0.4; u.a.cast = 1;
    const go = () => { const ctx = { type, cur: tg, n: 0, marked: 0 }; this.run(u, fx, ctx); if (type === 'ult') { u.st.ultTargets = Math.max(u.st.ultTargets, ctx.n); if (ctx.marked) u.st.ultMarked++; } };
    this.emit({ t: 'cast', u, name: sk.name, ult: type === 'ult' });
    if (type === 'ult' && u.side === 0 && !this.headless) this.cut = { u, name: sk.name, T: 1, go }; else go();
  }
  resolveCut() { const c = this.cut; this.cut = null; if (c) c.go(); }
  targets(u, to, cur) {
    const foes = this.foes(u), pals = this.pals(u);
    const pick = (l, f) => l.length ? [l.reduce((a, b) => f(b) < f(a) ? b : a)] : [];
    switch (to) {
      case 'e1': return cur && cur.alive ? [cur] : pick(foes, f => Math.abs(f.x - u.x));
      case 'eAll': return foes;
      case 'eBack': return pick(foes, f => -Math.abs(f.x - u.x));
      case 'eLow': return pick(foes, f => f.hp / f.maxHp);
      case 'self': return [u];
      case 'aAll': return pals;
      case 'aLow': return pick(pals, f => f.hp / f.maxHp);
      case 'aTop': { const o = pals.filter(p => p !== u); return pick(o.length ? o : pals, f => -f.atk); }
      case 'aOthers': return pals.filter(p => p !== u);
    } return [];
  }
  run(u, fxs, ctx) {
    for (const f of fxs) {
      const tgs = this.targets(u, f.to, ctx.cur);
      for (const tg of tgs) {
        if(f.k==='buff'||f.k==='debuff'||f.k==='stun'||f.k==='dispel')u.st.tactical++;
        switch (f.k) {
          case 'dmg': { let m = f.m; const marked = bsum(tg, 'vuln') > 0; if (marked) ctx.marked++; if (f.vsMarked && marked) m *= 1 + f.vsMarked; if (f.ifShield && u.shield > 0) m *= 1 + f.ifShield; if (f.perSame) m *= 1 + f.perSame * u.same; ctx.n = Math.max(ctx.n, tgs.length); this.hit(u, tg, m, 'skill', ctx.type, f.attackType); break; }
          case 'heal': { const v = Math.min(tg.maxHp - tg.hp, tg.maxHp * f.p * (1-Math.min(.9,bsum(tg,'healDown')))); tg.hp += v; u.st.heal += v; this.emit({ t: 'heal', u: tg, v: tg.maxHp * f.p }); break; }
          case 'shield': { const v = u.maxHp * f.p; tg.shield = Math.min(tg.maxHp * 0.9, tg.shield + v); tg.shT = Math.max(tg.shT, f.d); u.st.shield += v; if(f.endFx)tg.shieldEnd={src:u,fx:f.endFx}; this.emit({ t: 'shield', u: tg }); break; }
          case 'dispel': {const i=tg.buffs.findIndex(b=>b.positive);if(i>=0)tg.buffs.splice(i,1);else if(tg.shield>0){tg.shield=0;this.endShield(tg);}break;}
          case 'barrage': u.barrage={...f,t:0};this.addBuff(u,{s:'guard',v:.6,d:999,key:'barrageGuard',positive:true});break;
          case 'buff': case 'debuff': this.addBuff(tg, { s: f.s, v: f.s==='atkShare'?u.atk*f.v:f.v, positive:f.k==='buff', d: f.d, key: u.uid + ctx.type + f.s + (f.key || '') }); this.emit({ t: f.k, u: tg, s: f.s }); break;
          case 'bleed': this.addBuff(tg, { s: 'bleed', v: u.atk * f.m * (1 + u.skillBonus) * u.synDmg * affinity(u.temper, tg.temper), d: f.d, acc: 0, src: u, key: u.uid + ctx.type + 'bleed' }); break;
          case 'stun': { const d = f.d * (tg.boss ? 0.4 : 1); tg.stun = Math.max(tg.stun, d); this.emit({ t: 'stun', u: tg }); break; }
          case 'sp': if (tg.def.adlib || tg.def.ult) { tg.sp = Math.max(0, Math.min(tg.spMax, tg.sp + f.v)); this.emit({ t: 'sp', u: tg }); } break;
          case 'cdr': tg.ultT -= f.v; this.emit({ t: 'sp', u: tg }); break;
        }
      }
    }
  }
  addBuff(tg, b) { const i = tg.buffs.findIndex(x => x.key === b.key); if (i >= 0) tg.buffs[i] = b; else tg.buffs.push(b); }
  hit(src, tg, mult, kind, sub, attackType) {
    if (!tg.alive) return;
    let d = (src.atk+bsum(src,'atkShare')) * Math.max(0.3, 1 + bsum(src, 'atk') - bsum(src, 'weak')) * mult;
    if (kind === 'skill') d *= 1 + src.skillBonus;
    const aff = affinity(src.temper, tg.temper);
    d *= (1 + bsum(src, 'out')) * (1 + bsum(tg, 'vuln')) * (1 - Math.min(0.75, bsum(tg, 'guard'))) * aff * src.synDmg;
    let crit = false; if (this.r() < 0.15) { crit = true; d *= 1.5 + bsum(src,'critDmg'); } d *= 0.95 + this.r() * 0.1;
    d *= this.defenseMultiplier(src,tg,attackType); this.raw(src, tg, d, { crit, kind, aff, big: sub === 'ult' });
    const p = tg.def.passive; if (tg.alive && p && p.on === 'hit' && this.r() < p.chance) { tg.st.proc++; this.run(tg, p.fx, { type: 'passive', cur: src }); }
  }
  defenseMultiplier(src,tg,attackType){const base=(attackType||src.def.attackType)==='마법'?tg.def.defM:tg.def.defP;const def=Math.max(0,(base||0)-bsum(tg,'defDown'));return 10/(10+def);}
  endShield(tg){const q=tg.shieldEnd;tg.shieldEnd=null;if(q&&q.src.alive)this.run(q.src,q.fx,{type:'shieldEnd',marked:0,n:0});}
  raw(src, tg, d, o) {
    if (!tg.alive) return;
    src.st.dmg += d; tg.st.taken += d; if (d > src.st.best) src.st.best = d;
    let rest = d; if (tg.shield > 0) { const ab = Math.min(tg.shield, rest); tg.shield -= ab; rest -= ab; if(tg.shield<=0)this.endShield(tg); }
    tg.hp -= rest; tg.a.hit = 1;
    this.emit({ t: 'num', u: tg, v: d, crit: o.crit, kind: o.kind, aff: o.aff, big: o.big, src });
    if (tg.hp <= 0) { tg.hp = 0; tg.alive = false; src.st.kills++; this.emit({ t: 'die', u: tg }); }
  }
}

/* 전투 편성: 막 · 종류 · 기질 · 보스 별 수에 따라 적을 만든다 */
// 고정 구간 기준: 파티의 실제 인원, 능력치, 강화 단계에 영향받지 않는다.
const ENCOUNTER_TUNING = { normal: {hp:1.5,atk:1.6}, boss: {hp:2.2,atk:2.25}, baseHp:93,baseAtk:12.6 };
function buildEncounter(act, kind, temper, star, r, party) {
 const n=act+1,hp=ENCOUNTER_TUNING.baseHp,atk=ENCOUNTER_TUNING.baseAtk,scale=act===0?.8:1+.4*act,boss=kind==='boss',b=BOSSES[act],mult=boss?[1,1.4,1.8][star]:1;
 const make=(m,h,a,t,boss=false)=>({def:{...m,id:m.kind,boss,hp:Math.max(1,Math.round(h)),atk:a,spMax:100,sp0:0},temper:t});
 const hpBudget=hp*scale*(boss?2.5+2.2*n:3.5),atkBudget=atk*scale*(boss?.08+.025*n:.12);
 const types=Object.keys(MOBS),mob=(k,h,a,t)=>make(MOBS[k],h,a,t);
 if(boss){const add=act>=2, hpTotal=hpBudget*mult*ENCOUNTER_TUNING.boss.hp, atkTotal=atkBudget*mult*ENCOUNTER_TUNING.boss.atk;const wave=[make(b,hpTotal*(add?.85:1),atkTotal*(add?.8:1),b.temper,true)];if(add){const k=types[Math.floor(r()*types.length)];wave.push(mob(k,hpTotal*.15,atkTotal*.2,b.temper));}return {boss:b,waves:[wave]};}
 const elite=kind==='elite'?1.2:1;
 const waves=Array.from({length:2},()=>{const count=act>=3?3:2,ks=types.slice(),selected=[];while(selected.length<count)selected.push(ks.splice(Math.floor(r()*ks.length),1)[0]);const hs=selected.reduce((s,k)=>s+MOBS[k].hp,0),as=selected.reduce((s,k)=>s+MOBS[k].atk,0);return selected.map(k=>mob(k,hpBudget*ENCOUNTER_TUNING.normal.hp*elite*MOBS[k].hp/hs/2,atkBudget*ENCOUNTER_TUNING.normal.atk*elite*MOBS[k].atk/as,temper));});return {boss:null,waves};
}
function partyUnits(party) {
  const tempers = party.map(m => m.temper), syn = synergyOf(tempers);
  return party.map(m => mkUnit(CHARS[m.id], { stage: m.stage, temper: m.temper, syn: syn.bonus, same: tempers.filter(t => t === m.temper).length - 1 }));
}
function simulate(party, enc, seed) { const b = new Battle({ allies: partyUnits(party), waves: enc.waves, headless: true, seed }); let n = 0; while (!b.over && n++ < 6000) b.step(1 / 30); return b; }
