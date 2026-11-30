const assert=require('node:assert/strict'), G=require('./game');
const a=G.playTrial('a'),b=G.playTrial('b');
const snapshot=x=>x.B.map(u=>[u.id,u.name,u.row,u.maxHp,u.atk,u.def,u.element]);
assert.deepEqual(snapshot(a),snapshot(b));
assert(a.B.every(u=>u.monster));
assert.deepEqual(a.A.map(u=>u.id),['에르핀','벨벳','셰럼']);
assert.deepEqual(b.A.map(u=>u.id),['에르핀','벨벳','뮤트']);
assert(a.A.every(u=>u.grade===6));
assert(G.UNITS.length===24 && G.UNITS.every(u=>u.skillLevel===13 && u.aside && u.officialMax));
assert(Object.values(G.partyCounts(G.start(3))).includes(2)); // 왕도 에르핀 A2: 순수 +1
assert(G.buildPlayerTeam(G.start(3))[0].asideDamage===0.225);
assert(G.buildPlayerTeam(G.start(3))[0].asideReduction===0.06);
assert(b.trial.sp>=0);
assert(a.win && b.win);
assert.deepEqual(G.playTrial('a').trial,a.trial);
const royalRun=G.start(3,{hostId:'에르핀(왕도)',frames:true});
G.chooseBoss(royalRun,0);
const royalBattle=G.fightBoss(royalRun);
const royalEvents=royalBattle.frames.flatMap(f=>f.e);
assert(royalEvents.some(e=>e.includes('마력 난타 시전 시작 · SP 소모형 연사')));
assert(royalRun.party.every(x=>x.grade===6));

assert.throws(()=>G.playTrial('x'),RangeError);
for(let seed=1;seed<=10;seed++){
 const r=G.start(seed,{frames:true});
 G.chooseBoss(r,0);
 const win=G.fightBoss(r);
 assert(win.B.every(u=>u.monster));
 assert(!win.B.some(u=>u.id===r.chosenBoss.id));
 if(win.win){const id=r.chosenBoss.id;G.recruit(r,null);assert(r.party.some(u=>u.id===id && u.grade===6));}
}
console.log(JSON.stringify({a:a.trial,b:b.trial,enemy:snapshot(a),results:[a.result,b.result]}));

// 공식 공식의 항목을 데모 전투에서도 독립적으로 다룬다.
const ref=G.combatReference;
const typed=ref.damage({atk:3000,attackType:'magic',physicalDef:9000,magicDef:2000,mult:1});
const typedReverse=ref.damage({atk:3000,attackType:'physical',physicalDef:9000,magicDef:2000,mult:1});
assert(typed>typedReverse,'마법 공격은 마법 방어력과 비교해야 한다');
const crit=ref.damage({atk:3000,def:2000,mult:1,critical:true,criticalDamage:2500,criticalResist:0});
const normal=ref.damage({atk:3000,def:2000,mult:1});
assert(crit>normal,'치명 피해 계수가 실제 데미지에 적용돼야 한다');
const reduced=ref.damage({atk:3000,def:2000,mult:1,dealt:.2,takenReduction:.1});
assert(Math.abs(reduced/normal-1.1)<1e-6,'받는 피해 감소는 피해량 증감 항에서 차감한다');
assert(G.UNITS.every(u=>u.high==null || u.high.cd===u.officialMax.highCooldownSeconds || u.officialMax.highCooldownSeconds===0),'스킬 쿨타임을 더는 0.3배로 줄이지 않는다');

// 공식 계산식의 단계를 서로 구분해 관찰할 수 있어야 한다.
const detail=G.combatReference.breakdown({atk:3000,def:2000,mult:2,element:1.5,dealt:.2,takenReduction:.1,finalReduction:.2});
assert.equal(detail.baseDamage,6000);
assert.equal(detail.elementFactor,1.5);
assert(Math.abs(detail.damageVariationFactor-1.1)<1e-12);
assert.equal(detail.finalReductionFactor,.8);
assert(Math.abs(detail.finalDamage-6000*1.5*detail.attackFactor*1.1*.8)<1e-6);
assert.equal(detail.finalDamage,G.combatReference.damage({atk:3000,def:2000,mult:2,element:1.5,dealt:.2,takenReduction:.1,finalReduction:.2}));
assert.equal(G.combatReference.damage({atk:3000,def:2000,mult:2,element:1.5,dealt:-10}),G.combatReference.damage({atk:3000,def:2000,mult:2,element:1.5,dealt:-.75}));

assert.equal(G.unitById['스노키'].attackType,'physical');
assert.equal(G.unitById['에르핀(왕도)'].attackType,'magic');
assert.throws(()=>G.combatReference.damage({atk:1,attackType:'unknown'}),RangeError);
assert.equal(G.combatReference.breakdown({atk:100,def:50000,attackScaled:false}).attackFactor,1);

// 학년별 데이터는 고정 체험 설정과 별도 보존한다.
assert.equal(G.unitById['다야'].grades.length,6);
assert.equal(G.unitById['다야'].grades[0].lowTargetCount,2);
assert.equal(G.unitById['다야'].grades[5].lowTargetCount,6);
assert.equal(G.unitById['다야'].grades[2].highUnlocked,false);
assert.equal(G.unitById['다야'].grades[3].highUnlocked,true);
assert.equal(G.CONFIG.T4.fixedApostleGrade,6);
assert.equal(G.unitById['뮤트'].grades[5].grade,6);

// 실측 기반 치명타 확률 추정식은 공식 확정 산식과 분리한다.
assert.equal(G.combatReference.estimatedCriticalRate(100,100),.30);
assert(G.combatReference.estimatedCriticalRate(10,100)>=.05);
assert(G.combatReference.estimatedCriticalRate(100000,1)<=.75);
assert.equal(G.combatReference.rollCritical({chance:0},()=>0),false);
assert.equal(G.combatReference.rollCritical({chance:1},()=>.99),true);
assert.equal(G.combatReference.rollCritical({critical:100,resistance:100},()=>.2),true);
assert.equal(G.combatReference.rollCritical({critical:100,resistance:100},()=>.5),false);

const status=G.combatReference.statusRules;
const fighter={status:[],channel:{immunity:['down','taunt']}};
assert.equal(status.apply(fighter,{kind:'down',t:2}),false);
assert.equal(fighter.status.length,0);
assert.equal(status.apply(fighter,{kind:'atkDown',t:5,value:.2}),true);
assert.equal(status.apply(fighter,{kind:'atkUp',t:5,value:.3}),true);
assert.equal(status.dispel(fighter,{polarity:'buff',count:1}),1);
assert.deepEqual(fighter.status.map(x=>x.kind),['atkDown']);
assert.equal(status.dispel(fighter,{polarity:'debuff',count:1}),1);
assert.equal(fighter.status.length,0);

assert.equal(status.canAct({status:[{kind:'down'}]}),false);
assert.equal(status.canAct({status:[{kind:'silence'}]}),true);
assert.equal(status.canCast({status:[{kind:'silence'}]}),false);
assert.equal(status.canCast({status:[]}),true);
const foes=[{hp:100,row:0,status:[]},{hp:100,row:2,status:[{kind:'taunt'}]}];
assert.equal(status.forcedTauntTarget(foes),foes[1]);

assert.throws(()=>G.combatReference.validateEffect({type:'unimplemented-new-mechanic'}),RangeError);
assert.equal(G.combatReference.validateEffect({type:'heal',target:'all',pct:.1}),true);

// 카드 토큰 대신 프레임 상태로 움직이는 캐릭터 전투 뷰.
const V=require('./battle-visuals');
const actor=V.renderActor({name:'왕도 <에르핀>',element:'순수',role:'dealer',row:1,maxHp:100,host:true}, {hp:70,shield:10,sp:45}, {side:'ally',left:30,top:58,phase:1.3,action:'cast'});
assert(actor.includes('actor-sprite'));
assert(actor.includes('actor-hp'));
assert(actor.includes('actor-sp'));
assert(actor.includes('action-cast'));
assert(!actor.includes('<에르핀>'));
assert(actor.includes('&lt;에르핀&gt;'));
assert(V.renderActor({name:'적',element:'광기',role:'tank',row:0,maxHp:50,monster:true},{hp:0,shield:0,sp:0},{side:'enemy',left:70,top:62,phase:0}).includes('down'));

const timed=V.renderActor({name:'테스트',element:'순수',role:'dealer',maxHp:100},{hp:50,shield:0,sp:30},{side:'ally',left:20,top:60,phase:3.2,action:'hit',actionAge:.2,amount:50});
assert(timed.includes('--action-delay:-0.2s'));
assert(timed.includes('actor-pop'));

// 전투 화면 교체가 게임 진행 경로를 바꾸지 않는지 전체 회차로 회귀 검증.
const Sim=require('./sim');
for (let seed=12; seed<42; seed++) {
  const run1=Sim.playOne('greedy',seed,6);
  const run2=Sim.playOne('greedy',seed,6);
  assert.deepEqual(run1.log,run2.log);
  assert(run1.party.length>=1 && run1.party.length<=G.CONFIG.T1.partyMax);
  assert(run1.party.every(member=>member.grade===G.CONFIG.T4.fixedApostleGrade));
  assert(['over','clear','boss-select','path','item','shop','boss','recruit'].includes(run1.phase));
}
