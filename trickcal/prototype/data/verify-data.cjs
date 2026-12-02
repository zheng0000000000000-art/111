const assert = require('node:assert/strict');
const table = require('./apostles.json');
const G = require('../game.js');

assert.equal(table.schemaVersion,1);
assert.equal(table.characters.length,60);
assert.equal(new Set(table.characters.map(c=>c.id)).size,60);
const supportedElements=new Set(['광기','냉정','순수','활발','우울','공명']);
const roles=new Set(['tank','dealer','support']);
for(const c of table.characters) {
  assert(c.id && c.name,c.id);
  assert(supportedElements.has(c.element),c.id+' element');
  assert(roles.has(c.role),c.id+' role');
  assert([0,1,2].includes(c.row),c.id+' row');
  assert.equal(c.skillLevel,10,c.id+' skillLevel');
  if(c.officialMax) assert(c.officialMax.low && c.officialMax.high,c.id+' official max');
  if(c.aside) assert(c.aside.a1 && c.aside.a2,c.id+' aside');
  assert.deepEqual(c.grades.map(g=>g.grade),[1,2,3,4,5,6],c.id+' grade sequence');
  assert.equal(c.grades[2].highUnlocked,false,c.id+' high gate');
  assert.equal(c.grades[3].highUnlocked,true,c.id+' high gate');
  assert(c.grades.every(g=>g.growthMultiplier===null),c.id+' unknown growth must remain null');
  assert(c.verification && ['prototype-approximation','source-lv10-with-runtime-approximation'].includes(c.verification.skills),c.id+' simulation disclaimer');
  // 1단계 동기화: 기존 코드와 별도 테이블이 틀어지면 실패한다.
  const current=G.unitById[c.id];
  assert(current,c.id+' missing from engine');
  for(const field of ['star','element','role','row','attackType','skillLevel'])
    assert.deepEqual(c[field],current[field],c.id+' '+field+' mismatch');
  for(const field of ['low','high','passive','officialMax','aside','grades']) {
    const override=G.unitById[c.id].skillReference?.combatOverrides?.[field];
    const expected=override?{...c[field],...override}:c[field];
    assert.deepEqual(expected,current[field],c.id+' '+field+' mismatch');
  }
}
assert.equal(G.CONFIG.T4.fixedApostleGrade,6);
console.log('PASS: 60 apostle table records match current engine; unknown stats are not invented');

// 2단계: 사도 데이터가 코드 상수가 아닌 JSON 테이블에서 생성돼야 한다.
const UnitData=require('../units.js');
const browserTable=require('./apostles.browser.js');
assert.deepEqual(browserTable,table,'browser bundle must match JSON source');
const changed={...table,characters:table.characters.map((c,i)=>i===0?{...c,name:'데이터 교체 테스트'}:c)};
assert.equal(UnitData.fromTable(changed).UNITS[0].name,'데이터 교체 테스트');
assert.equal(UnitData.UNITS.length,60);

// 공통 전투 설정·카드·공식 계수도 별도 데이터 테이블에서 공급한다.
const content=require('./combat-content.json');
const browserContent=require('./combat-content.browser.js');
assert.deepEqual(browserContent,content,'combat browser mirror mismatch');
assert.deepEqual(G.CONFIG,content.config,'game config must come from table');
assert.deepEqual(G.ARTIFACTS,content.artifacts,'artifacts must come from table');
assert.deepEqual(G.SPELLS,content.spells,'spells must come from table');
assert.deepEqual(G.combatReference.rules,content.combatFormula,'formula rule table mismatch');
assert.deepEqual([...G.combatReference.statusRules.supportedEffects].sort(),content.status.supportedEffects.slice().sort());

// 3단계: 실제 시트 값은 원본 그대로 보관하고 6학년·10레벨 체험 기준으로 연결한다.
const baseline=require('./apostle-stats.json');
const baselineBrowser=require('./apostle-stats.browser.js');
assert.deepEqual(baselineBrowser,baseline,'apostle stats browser mirror mismatch');
assert.equal(baseline.baseline.star,3);
assert.equal(baseline.baseline.level,100);
assert.equal(G.CONFIG.T4.fixedApostleGrade,6);
assert.equal(G.CONFIG.T4.fixedSkillLevel,10);
assert.equal(G.CONFIG.T4.enableAside,true);
assert.equal(G.CONFIG.T4.asideGrade,2);
assert.equal(G.CONFIG.T4.enableAsideLevelStats,false);
assert.equal(G.partyCounts(G.start(42))['순수'],2);
assert.equal(G.CONFIG.T4.enableArtifacts,false);
assert.equal(G.CONFIG.T4.enableSpells,false);
assert.equal(baseline.characters['에르핀(왕도)'].base.hp,47497);
assert.deepEqual(baseline.characters['에르핀(왕도)'].sp,{max:600,initial:400,perTick:40,perHit:1});
const measured=G.buildPlayerTeam(G.start(42))[0];
assert.equal(measured.statSource,'measured');
assert.equal(measured.spSource,'sheet');
assert.equal(measured.hp,Math.round(47497/G.CONFIG.T4.statScale.hp));
assert.equal(measured.sp,400/600*100);
assert(Math.abs(measured.spRegenPerSec-40/600*100)<1e-10);
assert(Math.abs(measured.spHitGain-1/600*100)<1e-10);
assert.equal(measured.art,null);
const unknownRun=G.start(42,{hostId:'시스트'});
const unknown=G.buildPlayerTeam(unknownRun)[0];
assert.equal(unknown.statSource,'role-fallback');
assert.equal(unknown.spSource,'sheet');
const partial=G.buildPlayerTeam(G.start(42,{hostId:'우로스'}))[0];
assert.equal(partial.statSource,'measured');
assert.equal(partial.spSource,'fallback');
assert.equal(G.unitById['네르'].baseline.base.hp,33798);
console.log('PASS: baseline stat/SP integration and fallback statuses');

// 4단계: 스킬 Lv.10 수치 출처 60명 연결 및 엔진 지원 효과 검증.
const skills10=require('./skill-lv10.json');
assert.equal(skills10.level,10);
assert.equal(Object.keys(skills10.characters).length,60);
assert.deepEqual(require('./skill-lv10.browser.js'),skills10);
for(const unit of G.UNITS) {
  assert(unit.skillReference,'missing level 10 skill reference: '+unit.id);
  assert(unit.skillReference.low.lv10 && unit.skillReference.high.lv10,unit.id+' low/high reference');
}
const ner10=G.unitById['네르'];
assert.deepEqual(ner10.low.effects[0],{type:'damageUp',target:'all',value:0.51,dur:7});
assert(ner10.high.effects.some(x=>x.type==='critDamageUp'&&x.value===0.47));
assert(G.combatReference.statusRules.supportedEffects.has('damageUp'));
assert(G.combatReference.statusRules.supportedEffects.has('critDamageUp'));
const royale10=G.unitById['에르핀(왕도)'];
assert.equal(royale10.low.effects[0].mult,7.6);
assert.equal(royale10.low.effects[0].spCost,20/600*100);
console.log('PASS: 60 source skill records, three partial combat mappings');
