/* 회차 정의: 같은 보스를 두 덱으로 차례로 싸운다. 사도는 모두 다 키운 상태(성장 단계 3). */
const ID = n => Object.values(CHARS).find(c => c.name === n).id;
const FULL = 3;
const mkBoss = o => ({ id: o.kind, kind: o.kind, name: o.name, boss: true, row: 'front', temper: o.temper, hp: o.hp, atk: o.atk, defP: o.def || 0, defM: o.def || 0, spMax: 100, sp0: 0, ultCd: o.ultCd, scale: 2, ult: o.ult, charge: o.charge, quip: o.quip || '' });
const ERPIN_DECK = ['우이', '에르핀(왕도)', '아일라', '우로스', '네르(빡침)'];
const SCENARIOS = [
  { key: 'engine', type: '엔진', pick: '에르핀(왕도)', name: '엔진 회차 · 에르핀(왕도)',
    a: { label: '맞지 않는 동료와', ids: ['에르핀(왕도)', '네티', '엘레나', '루포', '림', '아멜리아'].map(ID) },
    b: { label: '맞는 파츠와', ids: ['에르핀(왕도)', '우이', '뮤트', '아일라', '우로스', '네르(빡침)'].map(ID) },
    boss: mkBoss({ kind: 'dragon', name: '암전 드래곤', temper: 'sun', hp: 9e9, atk: 9, ultCd: 10, ult: { name: '암전 브레스', fx: [{ k: 'dmg', to: 'eAll', m: 1.6 }] } }) },
  { key: 'part', type: '파츠', pick: '아이리스', name: '파츠 회차 · 아이리스',
    a: { label: '뮤트를 넣은 덱', ids: [...ERPIN_DECK, '뮤트'].map(ID) },
    b: { label: '아이리스를 넣은 덱', ids: [...ERPIN_DECK, '아이리스'].map(ID) },
    boss: mkBoss({ kind: 'critic', name: '풍문의 대평론가', temper: 'sun', hp: 9e9, atk: 9, ultCd: 10, ult: { name: '별점 반 개', fx: [{ k: 'dmg', to: 'eAll', m: 1.6 }] } }) },
  { key: 'snipe', type: '저격', pick: '모모', name: '저격 회차 · 모모',
    a: { label: '뮤트를 넣은 덱', ids: [...ERPIN_DECK, '뮤트'].map(ID) },
    b: { label: '모모를 넣은 덱', ids: [...ERPIN_DECK, '모모'].map(ID) },
    boss: mkBoss({ kind: 'doodle', name: '기를 모으는 낙서 대장', temper: 'sun', hp: 9e9, atk: 9, ultCd: 999, ult: null,
      charge: { name: '기 모으기', first: 6, every: 9, window: 5, need: 38, guard: 0.6, guardD: 9, m: 1.6, stunD: 3, vuln: 0.3, vulnD: 6 } }) },
];
function deckParty(dk) { return dk.ids.map(id => ({ id, stage: FULL, temper: CHARS[id].temper })); }
function runTrial(sc, dk, seed) {
  const b = new Battle({ allies: partyUnits(deckParty(dk)), waves: [[{ def: sc.boss, temper: sc.boss.temper }]], headless: true, seed, limit: 60 });
  let n = 0; while (!b.over && n++ < 6000) b.step(1 / 30); return b;
}

/* 저격 회차의 규칙 두 가지. 원래 전투 코드는 고치지 않고 여기서 덧붙인다.
   1) 보스의 기 모으기: 정해진 시간 안에 정해진 타수를 맞히면 끊긴다. 끊으면 보스가 잠시 멈추고 받는 피해가 늘고, 못 끊으면 보스가 전체 공격을 하고 받는 피해를 줄인다.
   2) 모모의 분신: 모모가 일반 공격을 할 때 분신 둘이 같이 때린다. 분신의 한 타는 모모의 40% 피해다. */
CHARS[ID('모모')] = { ...CHARS[ID('모모')], clones: 2, cloneM: 0.4 };
(() => {
  const tick0 = Battle.prototype.tick, hit0 = Battle.prototype.hit;
  Battle.prototype.tick = function (u, dt) {
    const c = u.def.charge;
    if (c && u.alive) {
      const q = u.chg || (u.chg = { t: c.first, on: false, n: 0, ok: 0, fail: 0, need: c.need });
      q.t -= dt;
      if (!q.on && q.t <= 0) { q.on = true; q.n = 0; q.t = c.window; this.emit({ t: 'cast', u, name: c.name, ult: true }); }
      else if (q.on && q.t <= 0) { q.on = false; q.t = c.every; q.fail++; this.addBuff(u, { s: 'guard', v: c.guard, d: c.guardD, key: 'chgGuard', positive: true });
        this.emit({ t: 'cast', u, name: '기 방출', ult: true }); this.run(u, [{ k: 'dmg', to: 'eAll', m: c.m }], { type: 'ult', n: 0, marked: 0 }); }
    }
    return tick0.call(this, u, dt);
  };
  Battle.prototype.hit = function (src, tg, mult, kind, sub) {
    const one = m => { hit0.call(this, src, tg, m, kind, sub); const q = tg.chg, c = tg.def.charge;
      if (q && q.on && ++q.n >= c.need) { q.on = false; q.t = c.every; q.ok++; tg.stun = Math.max(tg.stun, c.stunD); this.addBuff(tg, { s: 'vuln', v: c.vuln, d: c.vulnD, key: 'chgBreak' }); this.emit({ t: 'cast', u: tg, name: '기가 흩어졌다', ult: false }); } };
    one(mult);
    if (src.def.clones && kind === 'basic') for (let i = 0; i < src.def.clones; i++) one(mult * src.def.cloneM);
  };
})();
