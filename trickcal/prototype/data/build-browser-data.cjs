const fs=require('node:fs');
const path=require('node:path');
const input=path.join(__dirname,'apostles.json');
const output=path.join(__dirname,'apostles.browser.js');
const table=JSON.parse(fs.readFileSync(input,'utf8'));
const source=[
  '/* 자동 생성 파일. data/apostles.json만 수정하세요. */',
  '(function(root,factory){',
  "  if(typeof module==='object'&&module.exports)module.exports=factory();",
  '  else root.ApostleTable=factory();',
  "})(typeof self!=='undefined'?self:this,function(){",
  '  return '+JSON.stringify(table)+';',
  '});',
  '',
].join('\n');
fs.writeFileSync(output,source,'utf8');
console.log('Generated '+output+' ('+table.characters.length+' apostles)');
