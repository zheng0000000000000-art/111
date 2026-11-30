const assert = require('node:assert/strict');
const table = require('./apostles.json');
const G = require('../game.js');

assert.equal(table.schemaVersion,1);
assert.equal(table.characters.length,24);
assert.equal(new Set(table.characters.map(c=>c.id)).size,24);
const supportedElements=new Set(['광기','냉정','순수','활발','우울','공명']);
const roles=new Set(['tank','dealer','support']);
for(const c of table.characters) {
  assert(c.id && c.name,c.id);
  assert(supportedElements.has(c.element),c.id+' element');
  assert(roles.has(c.role),c.id+' role');
  assert([0,1,2].includes(c.row),c.id+' row');
  assert.equal(c.skillLevel,13,c.id+' skillLevel');
  assert(c.officialMax && c.officialMax.low && c.officialMax.high,c.id+' official max');
  assert(c.aside && c.aside.a1 && c.aside.a2 && c.aside.a3,c.id+' aside');
  assert.deepEqual(c.grades.map(g=>g.grade),[1,2,3,4,5,6],c.id+' grade sequence');
  assert.equal(c.grades[2].highUnlocked,false,c.id+' high gate');
  assert.equal(c.grades[3].highUnlocked,true,c.id+' high gate');
  assert(c.grades.every(g=>g.growthMultiplier===null),c.id+' unknown growth must remain null');
  assert(c.verification && c.verification.skills==='prototype-approximation',c.id+' simulation disclaimer');
  // 1단계 동기화: 기존 코드와 별도 테이블이 틀어지면 실패한다.
  const current=G.unitById[c.id];
  assert(current,c.id+' missing from engine');
  for(const field of ['star','element','role','row','attackType','skillLevel'])
    assert.deepEqual(c[field],current[field],c.id+' '+field+' mismatch');
  for(const field of ['low','high','passive','officialMax','aside','grades'])
    assert.deepEqual(c[field],current[field],c.id+' '+field+' mismatch');
}
assert.equal(G.CONFIG.T4.fixedApostleGrade,6);
console.log('PASS: 24 apostle table records match current engine; unknown stats are not invented');

// 2단계: 사도 데이터가 코드 상수가 아닌 JSON 테이블에서 생성돼야 한다.
const UnitData=require('../units.js');
const browserTable=require('./apostles.browser.js');
assert.deepEqual(browserTable,table,'browser bundle must match JSON source');
const changed={...table,characters:table.characters.map((c,i)=>i===0?{...c,name:'데이터 교체 테스트'}:c)};
assert.equal(UnitData.fromTable(changed).UNITS[0].name,'데이터 교체 테스트');
assert.equal(UnitData.UNITS.length,24);

// 공통 전투 설정·카드·공식 계수도 별도 데이터 테이블에서 공급한다.
const content=require('./combat-content.json');
const browserContent=require('./combat-content.browser.js');
assert.deepEqual(browserContent,content,'combat browser mirror mismatch');
assert.deepEqual(G.CONFIG,content.config,'game config must come from table');
assert.deepEqual(G.ARTIFACTS,content.artifacts,'artifacts must come from table');
assert.deepEqual(G.SPELLS,content.spells,'spells must come from table');
assert.deepEqual(G.combatReference.rules,content.combatFormula,'formula rule table mismatch');
assert.deepEqual([...G.combatReference.statusRules.supportedEffects].sort(),content.status.supportedEffects.slice().sort());
