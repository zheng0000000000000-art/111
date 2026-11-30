const assert=require('node:assert/strict'), G=require('./game');
const a=G.playTrial('a'),b=G.playTrial('b');
const snapshot=x=>x.B.map(u=>[u.id,u.name,u.row,u.maxHp,u.atk,u.def,u.element]);
assert.deepEqual(snapshot(a),snapshot(b));
assert(a.B.every(u=>u.monster));
assert.deepEqual(a.A.map(u=>u.id),['에르핀','벨벳','셰럼']);
assert.deepEqual(b.A.map(u=>u.id),['에르핀','벨벳','뮤트']);
assert(a.trial.mitigated>0 && a.trial.shield===0 && a.trial.absorbed===0);
assert(b.trial.sp>0 && b.trial.casts>a.trial.casts);
assert(a.win && b.win);
assert.deepEqual(G.playTrial('a').trial,a.trial);
const royalRun=G.start(3,{hostId:'에르핀(왕도)',frames:true});
G.chooseBoss(royalRun,0);
const royalBattle=G.fightBoss(royalRun);
const royalEvents=royalBattle.frames.flatMap(f=>f.e);
assert(royalEvents.some(e=>e.includes('마력 난타 시전 시작 · SP 소모형 연사')));
assert(royalEvents.some(e=>e.includes('마력 난타 5발')));

assert.throws(()=>G.playTrial('x'),RangeError);
for(let seed=1;seed<=10;seed++){
 const r=G.start(seed,{frames:true});
 G.chooseBoss(r,0);
 const win=G.fightBoss(r);
 assert(win.B.every(u=>u.monster));
 assert(!win.B.some(u=>u.id===r.chosenBoss.id));
 if(win.win){const id=r.chosenBoss.id;G.recruit(r,null);assert(r.party.some(u=>u.id===id));}
}
console.log(JSON.stringify({a:a.trial,b:b.trial,enemy:snapshot(a),results:[a.result,b.result]}));
