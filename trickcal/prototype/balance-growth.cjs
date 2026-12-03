// 판 안 성장 밸런스 확인: 정책별 완주율과 전투 길이.  node balance-growth.cjs [판수]
const G = require('./game.js');
const N = +process.argv[2] || 200;
const policies = {
  // 성장하지 않는다: 전투만 고른다
  none: { node: run => 0, shop: () => {}, event: run => 0 },
  // 주인공 우선 성장
  host: { node: pickGrow, shop: run => buy(run, m => (m.host ? 0 : 1) * 10 + (m.growth || 0)), event: evPick },
  // 주인공은 키우지 않는다: 동료만
  nohost: { node: pickGrow, shop: run => buy(run, m => (m.host ? 1e6 : 0) + (m.growth || 0)), event: run => { const o = run.event.options; const h = run.party.find(m => m.host); const t = o.findIndex(x => x.type === 'train' && x.uid !== h.uid); return t >= 0 ? t : 0; } },
  // 고르게 성장
  even: { node: pickGrow, shop: run => buy(run, m => (m.growth || 0) * 10 + (m.host ? 0 : 1)), event: evPick },
};
function affordable(run) { return run.party.some(m => { const c = G.growthCost(m); return c != null && c <= run.coins; }); }
function pickGrow(run) {
  const sh = run.nodeChoices.indexOf('shop'), ev = run.nodeChoices.indexOf('event');
  if (sh >= 0 && affordable(run)) return sh;
  if (ev >= 0) return ev;
  return 0;
}
function buy(run, key) {
  for (;;) {
    const c = run.party.filter(m => { const k = G.growthCost(m); return k != null && k <= run.coins && key(m) < 1e6; }).sort((a, b) => key(a) - key(b))[0];
    if (!c) break; G.growMember(run, c.uid);
  }
}
function evPick(run) { const o = run.event.options; const t = o.findIndex(x => x.type === 'train'); return t >= 0 ? t : 0; }
for (const [name, P] of Object.entries(policies)) {
  let clear = 0; const why = {}; const reach = [], bossT = {}, normT = {}; let finalT = [], growthSum = 0;
  for (let seed = 1; seed <= N; seed++) {
    const run = G.start(seed, {});
    for (let guard = 0; guard < 500 && !run.over && run.phase !== 'clear'; guard++) {
      if (run.phase === 'boss-select') G.chooseBoss(run, run.r.int(run.bossChoices.length));
      else if (run.phase === 'path') { const st = run.stage; const res = G.chooseNode(run, P.node(run)); if (res.battle) (normT[st] = normT[st] || []).push(res.battle.time); }
      else if (run.phase === 'shop') { P.shop(run); G.leaveShop(run); }
      else if (run.phase === 'event') G.chooseEvent(run, P.event(run));
      else if (run.phase === 'boss') { const st = run.stage; const fin = run.chosenBoss.final; const bt = G.fightBoss(run); (bossT[st] = bossT[st] || []).push(bt.time); if (fin) finalT.push(bt.time + (bt.win ? '' : 'L')); }
      else if (run.phase === 'recruit') G.recruit(run, null);
    }
    if (run.phase === 'clear') clear++; else { const l = run.log.filter(x => x.type === 'battle').pop(); const k = l.kind + ':' + l.result; why[k] = (why[k] || 0) + 1; }
    reach.push(G.reachedStage(run)); growthSum += run.party.reduce((s, m) => s + (m.growth || 0), 0);
  }
  const avg = a => a && a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-';
  const dist = [1,2,3,4,5,6].map(s => reach.filter(x => x === s).length);
  console.log(name.padEnd(5), 'clear', (clear / N * 100).toFixed(0) + '%', 'reach', dist.join('/'), 'growth', (growthSum / N).toFixed(1),
    JSON.stringify(why), '| normal', [1,2,3,4,5,6].map(s => avg(normT[s])).join(' '), '| boss', [1,2,3,4,5,6].map(s => avg(bossT[s])).join(' '));
}
