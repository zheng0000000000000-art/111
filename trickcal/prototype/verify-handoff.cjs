'use strict';
const assert = require('node:assert/strict');
const Game = require('./game');
const data = require('./data/combat-content.json');

const sp = data.config.R0.parties.find(p => p.id === 'sp-supply');
assert(sp, 'SP 공급 파티가 있어야 한다');
assert.deepEqual(sp.core, ['우이', '모모', '비비', '셰럼']);
assert.deepEqual(sp.oneOf, ['란']);
assert.equal(data.config.T2.eldain, undefined, '엘다인 특별 보스 가산을 제거한다');

assert.equal(data.encounters.length, 6);
assert.deepEqual(data.encounters.map(e => e.stage), [1,2,3,4,5,6]);
for (const e of data.encounters) {
  assert(e.packs.length, '일반 전투 적 구성이 필요하다');
  for (const pack of e.packs) {
    assert(pack.length, '빈 몬스터 웨이브는 허용하지 않는다');
    for (const id of pack) assert(data.monsters[id], '미등록 몬스터: ' + id);
  }
  assert(data.monsters[e.boss], '미등록 구간 보스');
  for (const id of e.adds) assert(data.monsters[id], '미등록 동행 몬스터: ' + id);
}
assert.equal(new Set(data.encounters.map(e => JSON.stringify(e.packs))).size, 6,
  '각 구간의 일반 몬스터 편성은 서로 달라야 한다');
assert(Game.NORMAL_UNITS.some(u => u.eldain), '엘다인도 일반 영입 후보여야 한다');

for (let seed = 1; seed <= 100; seed++) {
  const run = Game.start(seed);
  const needed = Game.r0Needed(run);
  assert(run.bossChoices.some(b => needed.includes(b.id)),
    '남은 목록 사도 중 최소 1명이 영입 후보에 있어야 한다: ' + seed);
  assert(run.bossChoices.every(b => !b.eldain),
    '엘다인 특별 보스 플래그가 없어야 한다');
}
for (const stage of [1,2,3,4,5,6]) {
  assert(Game.enemyBoss({...Game.start(1), stage}).name);
}
console.log('handoff spec: 6 stages, ordinary Eldain, SP party, guaranteed list choices OK');
