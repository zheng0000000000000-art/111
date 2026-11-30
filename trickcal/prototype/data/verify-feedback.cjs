const assert = require('node:assert/strict');
const Game = require('../game.js');
const Visuals = require('../battle-visuals.js');

// 전투 원본에서 판정된 피해만 강조하며, HP 피해와 보호막 흡수를 구분한다.
const trial=Game.playTrial('a');
const events=trial.frames.flatMap(frame=>frame.fx||[]);
assert(trial.frames.every(frame=>Array.isArray(frame.fx)),'every frame must carry feedback');
assert(events.some(e=>e.type==='damage'&&e.amount>0),'damage feedback is required');
for(const e of events) {
  assert(['a','b'].includes(e.side),'feedback side');
  const roster=e.side==='a'?trial.A:trial.B;
  assert(Number.isInteger(e.index)&&e.index>=0&&e.index<roster.length,'feedback target index');
  if(e.type==='damage') {
    assert(e.amount>=0&&e.absorbed>=0,'damage cannot be negative');
    if(e.boosted) assert(e.amount>0,'boosted feedback requires actual HP damage');
  }
  if(e.type==='sp') assert(e.amount>0,'SP pulse requires real SP gain');
}

// 지원 스킬이 실제로 사용됐을 때만 버프 UI 이벤트를 발생시킨다.
const run=Game.start(721,{frames:true,hostId:'네르'});
Game.chooseBoss(run,0);
const supportBattle=Game.chooseNode(run,0).battle;
assert(supportBattle.frames.some(frame=>frame.fx.some(e=>e.type==='buff'&&e.side==='a')),'Ner damage buff must produce event');

// 시각 효과는 엔진에 영향 없는 독립적인 표현 계층이어야 한다.
const actor={name:'테스트',element:'순수',role:'dealer',maxHp:120};
const state={hp:100,shield:0,sp:50};
const position={left:20,top:40,side:'ally',amount:25};
assert(Visuals.renderActor(actor,state,{...position,action:'boost'}).includes('actor-pop boost'));
assert(Visuals.renderActor(actor,state,{...position,action:'spgain'}).includes('SP +25'));
assert(Visuals.renderActor(actor,state,{...position,action:'buff'}).includes('actor-pop buff'));
assert(Visuals.renderActor(actor,state,{...position,action:'hit'}).includes('actor-pop hit'));
assert(Visuals.renderActor(actor,state,{...position,action:'cast'}).includes('action-cast'));
console.log('PASS: typed damage, buffs and SP combat feedback');

// 본편과 실험실을 화면에서 구분한다. 본편 업적은 실험 영역에 섞이지 않아야 한다.
const fs=require('node:fs');
const path=require('node:path');
const page=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
assert(page.includes('본편 · 모험 모드'),'main mode must be explicitly labeled');
assert(page.includes('실험실 · 조합 비교'),'trial must be explicitly experimental');
assert(page.includes('실험용</span> 반복 시뮬레이션'),'developer simulation badge');
assert(page.indexOf('본편 · 모험 모드')<page.indexOf('실험실 · 조합 비교'),'main mode should precede experiments');
assert(page.indexOf('업적 · ${esc(host.name)} 판')<page.indexOf('실험실 · 조합 비교'),'main achievements stay in main section');
