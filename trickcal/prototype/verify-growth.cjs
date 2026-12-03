// 판 안 성장 · 노드 선택 · 영입 흐름 확인 (12-03).  node verify-growth.cjs
const assert = require('node:assert/strict'), G = require('./game.js');
const run = G.start(7, {});
assert.equal(run.party.length, 1); assert.equal(run.party[0].growth, 0); assert.equal(run.coins, G.GROWTH.startCoins);
G.chooseBoss(run, 0);
assert.deepEqual(run.nodeChoices, ['battle'], '첫 칸은 전투');
const before = run.coins; const r1 = G.chooseNode(run, 0);
assert(r1.battle.win); assert.equal(run.coins, before + G.GROWTH.battleGain, '전투 승리 시 성장 재화');
assert(run.nodeChoices.includes('battle') && run.nodeChoices.length >= 2, '둘째 칸부터 고를 수 있다');
// 성장: 재화가 모자라면 실패, 충분하면 단계가 오른다
const host = run.party[0]; run.coins = 0; assert.equal(G.growMember(run, host.uid), false);
run.coins = 100; assert(G.growMember(run, host.uid)); assert.equal(host.growth, 1); assert.equal(run.coins, 100 - G.GROWTH.cost[0]);
// 성장하면 전투력이 오른다
const f1 = G.buildPlayerTeam(run)[0]; host.growth = G.maxGrowth; const f3 = G.buildPlayerTeam(run)[0];
assert(f3.atk > f1.atk && f3.asideSkill > f1.asideSkill); assert.equal(G.growthCost(host), null, '최대 단계에서는 더 못 올린다');
// 끝까지: 6인이 차면 교체 없이 마지막 보스
const full = G.start(11, {}); let finalSeen = false;
for (let n = 0; n < 500 && !full.over && full.phase !== 'clear'; n++) {
  if (full.phase === 'boss-select') G.chooseBoss(full, 0);
  else if (full.phase === 'path') { const sh = full.nodeChoices.indexOf('shop'); G.chooseNode(full, sh >= 0 ? sh : full.nodeChoices.length - 1); }
  else if (full.phase === 'shop') { for (const m of full.party) while (G.growMember(full, m.uid)); G.leaveShop(full); }
  else if (full.phase === 'event') G.chooseEvent(full, 0);
  else if (full.phase === 'boss') { finalSeen = finalSeen || !!full.chosenBoss.final; G.fightBoss(full); }
  else if (full.phase === 'recruit') G.recruit(full, null);
}
assert(full.party.length <= G.CONFIG.T1.partyMax);
assert(!full.log.some(l => l.type === 'swap'), '교체는 없다');
if (full.phase === 'clear') assert(finalSeen, '완주했다면 마지막 보스를 거쳤다');
console.log('ok', { phase: full.phase, party: full.party.map(m => m.id + ':' + m.growth), finalSeen });
