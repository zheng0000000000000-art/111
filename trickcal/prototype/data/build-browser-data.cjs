const fs=require('node:fs');
const path=require('node:path');
// JSON은 단일 원본이며, 브라우저용 파일은 여기서 자동 생성한다.
for(const {name,globalName} of [
  {name:'apostles',globalName:'ApostleTable'},
  {name:'apostle-stats',globalName:'ApostleStats'},
  {name:'skill-lv10',globalName:'SkillLevel10'},
  {name:'combat-content',globalName:'CombatContent'},
]){
  const input=path.join(__dirname,name+'.json');
  const output=path.join(__dirname,name+'.browser.js');
  const table=JSON.parse(fs.readFileSync(input,'utf8'));
  const source=[
    '/* 자동 생성 파일. data/'+name+'.json만 수정하세요. */',
    '(function(root,factory){',
    "  if(typeof module==='object'&&module.exports)module.exports=factory();",
    '  else root.'+globalName+'=factory();',
    "})(typeof self!=='undefined'?self:this,function(){",
    '  return '+JSON.stringify(table)+';',
    '});',
    '',
  ].join('\n');
  fs.writeFileSync(output,source,'utf8');
  console.log('Generated '+output);
}
