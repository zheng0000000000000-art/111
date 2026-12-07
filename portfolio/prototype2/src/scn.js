/* 회차 정의: 같은 보스를 두 덱으로 차례로 싸운다. 사도는 모두 다 키운 상태(성장 단계 3). */
const ID = n => Object.values(CHARS).find(c => c.name === n).id;
const FULL = 3;
const mkBoss = o => ({ id: o.kind, kind: o.kind, name: o.name, boss: true, row: 'front', temper: o.temper, hp: o.hp, atk: o.atk, defP: o.def || 0, defM: o.def || 0, spMax: 100, sp0: 0, ultCd: o.ultCd, scale: 2, ult: o.ult, quip: o.quip || '' });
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
  { key: 'snipe', type: '저격', pick: '리뉴아', name: '저격 회차 · 리뉴아',
    a: { label: '란을 넣은 덱', ids: [...ERPIN_DECK, '란'].map(ID) },
    b: { label: '리뉴아를 넣은 덱', ids: [...ERPIN_DECK, '리뉴아'].map(ID) },
    boss: mkBoss({ kind: 'mask', name: '덧칠하는 가면', temper: 'sun', hp: 9e9, atk: 9, ultCd: 12, ult: { name: '가면 덧쓰기', fx: [{ k: 'buff', to: 'self', s: 'guard', v: 0.6, d: 10 }, { k: 'dmg', to: 'eAll', m: 1.2 }] } }) },
];
function deckParty(dk) { return dk.ids.map(id => ({ id, stage: FULL, temper: CHARS[id].temper })); }
function runTrial(sc, dk, seed) {
  const b = new Battle({ allies: partyUnits(deckParty(dk)), waves: [[{ def: sc.boss, temper: sc.boss.temper }]], headless: true, seed, limit: 60 });
  let n = 0; while (!b.over && n++ < 6000) b.step(1 / 30); return b;
}
