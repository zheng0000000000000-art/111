const assert = require('node:assert/strict');
const G = require('./game');
const S = require('./sim');

const run = S.playOne('follow', 3, G.CONFIG.T1.baseStages, { frames: true });
const battles = run.log.filter(e => e.type === 'battle');
const final = battles.find(e => e.kind === 'finale');
assert(final, 'Completing the fifth recruitment must play a finale before clear');
assert.equal(battles.filter(e => e.kind === 'finale').length, 1);
assert.equal(final.stage, G.CONFIG.T1.baseStages);
assert.equal(final.party.length, 6);
assert.deepEqual(final.party, run.party.map(x => x.id));
assert(run.log.findLastIndex(e => e.type === 'recruit') < run.log.indexOf(final));
assert.equal(run.phase, 'clear');
assert.equal(run.cleared, true);
assert.equal(run.endless, false);
assert(run.achievements.has('clear'));
assert([...run.achievements].some(a => a.startsWith('party-')));
assert.equal(G.reachedStage(run), G.CONFIG.T1.baseStages);
assert.throws(() => G.fightFinale(run), /phase/);
G.goEndless(run);
assert.equal(run.stage, G.CONFIG.T1.baseStages + 1);
assert.equal(G.curseLevel(run), 1);
assert.equal(run.phase, 'boss-select');

const earlyLoss = S.playOne('follow', 2, G.CONFIG.T1.baseStages);
assert.equal(earlyLoss.cleared, false);
assert(!earlyLoss.log.some(e => e.kind === 'finale'));
console.log('Finale: 5 recruits → the full roster fights → clear → optional endless');

const originalFight = G.fightFinale;
try {
  G.fightFinale = r => {
    assert.equal(r.party.length, 6);
    assert.equal(r.cleared, false);
    const coins = r.coins;
    const oldScale = G.CONFIG.T6.bossHpBase;
    try {
      G.CONFIG.T6.bossHpBase = 10000; // force a real timeout in this test only
      const battle = originalFight(r);
      assert.equal(battle.result, 'timeout');
      assert(battle.B.every(e => e.monster));
      assert.equal(r.coins, coins);
      return battle;
    } finally { G.CONFIG.T6.bossHpBase = oldScale; }
  };
  const loss = S.playOne('follow', 3, G.CONFIG.T1.baseStages, { frames: true });
  assert.equal(loss.phase, 'over');
  assert.equal(loss.cleared, false);
  assert.equal(loss.endless, false);
  assert.equal(loss.achievements.has('clear'), false);
  assert.equal(G.reachedStage(loss), 5);
  assert.equal(loss.log.at(-1).kind, 'finale');
} finally { G.fightFinale = originalFight; }
console.log('Finale defeat: records the fifth stage without unlocking endless or granting clear');
