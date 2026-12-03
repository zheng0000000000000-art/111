// ───────── data: characters, blessings, relics, enemies, zones, events ─────────
const CHARS={
  som:{name:'솜이',title:'솜방망이 견습생',hp:100,spd:215,dmg:11,rate:2.6,pspd:560,range:430,pierce:0,crit:.05,br:6,
    col:'#ffb3cf',col2:'#ff7aa8',ear:'bunny',desc:'빠르게 솜탄을 쏘는 균형형',ult:'솜폭풍',ultDesc:'사방으로 솜탄을 쏟아낸다',cost:0},
  dal:{name:'달래',title:'달빛 궁수',hp:80,spd:230,dmg:25,rate:1.25,pspd:860,range:560,pierce:2,crit:.2,br:5,
    col:'#b9c6ff',col2:'#7d8ff0',ear:'cat',desc:'느리지만 꿰뚫는 한 발, 높은 치명타',ult:'화살비',ultDesc:'적 머리 위로 화살이 쏟아진다',cost:25},
  kong:{name:'콩떡',title:'찹쌀 기사',hp:140,spd:195,dmg:19,rate:1.35,pspd:420,range:320,pierce:0,crit:.05,br:10,explode:62,
    col:'#bfeccb',col2:'#5fc39a',ear:'bear',desc:'터지는 찹쌀떡을 던지는 튼튼한 근거리형',ult:'쿵!',ultDesc:'주변을 내려찍어 기절시키고 보호막을 얻는다',cost:50}
};
const RAR=['일반','희귀','전설'];
const BLESS=[];const BLESS_BY={};
function Bl(id,name,icon,rar,max,desc,ap){const b={id,name,icon,rar,max,desc,ap};BLESS.push(b);BLESS_BY[id]=b}
Bl('atk','뾰족뾰족','🗡️',0,5,l=>`공격력 +${20*l}%`,(s,l)=>s.dmgMul+=.2*l);
Bl('rate','재빠른 손','🥁',0,5,l=>`공격 속도 +${15*l}%`,(s,l)=>s.rateMul+=.15*l);
Bl('hp','폭신한 심장','💗',0,5,l=>`최대 체력 +${20*l}`,(s,l)=>s.maxHp+=20*l);
Bl('spd','가벼운 발','🪶',0,3,l=>`이동 속도 +${10*l}%`,(s,l)=>s.spdMul+=.1*l);
Bl('crit','반짝 눈썰미','✨',0,5,l=>`치명타 확률 +${10*l}%`,(s,l)=>s.crit+=.1*l);
Bl('magnet','자석 꼬리','🧲',0,3,l=>`꿈가루 획득 범위 +${50*l}%`,(s,l)=>s.magnet+=.5*l);
Bl('size','큼직큼직','🎈',0,3,l=>`탄 크기 +${25*l}%`,(s,l)=>s.size+=.25*l);
Bl('regen','낮잠 습관','💤',0,3,l=>`5초마다 체력 ${2*l} 회복`,(s,l)=>s.regen+=.4*l);
Bl('dr','꾹 참기','🛡️',0,3,l=>`받는 피해 -${10*l}%`,(s,l)=>s.dr+=.1*l);
Bl('greed','반짝이 수집','🪙',0,3,l=>`골드 획득 +${25*l}%`,(s,l)=>s.goldMul+=.25*l);
Bl('back','뒤통수 조심','🪃',0,1,()=>'뒤쪽으로도 한 발 쏜다',s=>s.back=1);
Bl('multi','쌍둥이 탄','👯',1,3,l=>`발사체 +${l}`,(s,l)=>s.shots+=l);
Bl('pierce','꿰뚫기','📌',1,3,l=>`관통 +${l}`,(s,l)=>s.pierce+=l);
Bl('bounce','통통 튀기','🏀',1,3,l=>`맞힌 뒤 다른 적에게 ${l}번 튄다`,(s,l)=>s.bounce+=l);
Bl('burn','불씨','🔥',1,3,l=>`3초 화상: 초당 공격력의 ${30*l}%`,(s,l)=>s.burn+=l);
Bl('frost','서리','❄️',1,3,l=>`맞은 적 2초간 ${20+10*l}% 둔화`,(s,l)=>s.frost=Math.max(s.frost,.2+.1*l));
Bl('shock','찌릿','⚡',1,3,l=>`25% 확률로 ${l+1}마리에게 연쇄 번개`,(s,l)=>s.shock+=l);
Bl('orbit','맴도는 별','⭐',1,4,l=>`별 ${l}개가 주위를 돌며 공격`,(s,l)=>s.orbit+=l);
Bl('fam','솜구름 친구','☁️',1,3,l=>`구름 친구가 공격력의 ${40+20*l}%로 따로 공격`,(s,l)=>s.fam+=l);
Bl('nova','가시 방패','🌵',1,3,l=>`4초마다 주변에 가시 폭발 (공격력 ${100+50*l}%)`,(s,l)=>s.nova+=l);
Bl('dash','깡충깡충','🐇',1,2,l=>`대시 횟수 +${l}`,(s,l)=>s.dashMax+=l);
Bl('dashblast','먼지 폭탄','💨',1,3,l=>`대시할 때 폭발 (공격력 ${100+100*l}%)`,(s,l)=>s.dashBlast+=l);
Bl('ult','꿈꾸는 시간','💭',1,3,l=>`필살기 충전 +${30*l}%`,(s,l)=>s.ultRate+=.3*l);
Bl('giant','왕방울','🎱',2,1,()=>'피해 +50%, 탄 크기 +40%, 공격 속도 -15%',s=>{s.dmgMul+=.5;s.size+=.4;s.rateMul-=.15});
Bl('rage','최후의 발악','😤',2,1,()=>'체력 35% 이하일 때 피해 +80%',s=>s.rage=1);
Bl('exec','마무리 일격','🎯',2,1,()=>'체력 20% 이하의 일반 적을 즉시 처치',s=>s.exec=1);

const RELICS=[];const RELIC_BY={};
function Rl(id,name,icon,desc,ap){const r={id,name,icon,desc,ap};RELICS.push(r);RELIC_BY[id]=r}
Rl('bear','낡은 곰인형','🧸','전투를 시작할 때 보호막 25',s=>s.roomShield+=25);
Rl('acorn','황금 도토리','🌰','골드 획득 +40%',s=>s.goldMul+=.4);
Rl('milk','딸기 우유','🍓','전투에서 이기면 체력 8 회복',s=>s.roomHeal+=8);
Rl('sticker','야광 스티커','🌟','치명타 피해 +60%',s=>s.critMul+=.6);
Rl('key','태엽 열쇠','🗝️','필살기 충전 +50%',s=>s.ultRate+=.5);
Rl('feather','깃털 베개','🕊️','대시 재사용 시간 -35%',s=>s.dashCd*=.65);
Rl('jar','별사탕 병','🍬','축복 선택지 +1',s=>s.choices+=1);
Rl('bell','고양이 방울','🔔','정예와 보스에게 피해 +30%',s=>s.eliteMul+=.3);
Rl('umbrella','빗속 우산','☂️','맞은 뒤 무적 시간 2배',s=>s.iframe*=2);
Rl('firework','불꽃놀이','🎆','적을 처치하면 20% 확률로 폭발',s=>s.boom+=.2);
Rl('ice','얼음 조각','🧊','공격이 적을 15% 둔화, 둔화된 적에게 피해 +30%',s=>{s.frost=Math.max(s.frost,.15);s.slowBonus+=.3});
Rl('clover','네잎클로버','🍀','희귀·전설 축복이 더 자주 나온다',s=>s.rarBonus+=1);
Rl('alarm2','두 번째 알람','⏰','쓰러지면 한 번, 체력 50%로 다시 일어난다');
Rl('blanket','무거운 이불','🛏️','최대 체력 +40, 이동 속도 -6%',s=>{s.maxHp+=40;s.spdMul-=.06});
Rl('marble','유리 구슬','🔮','공격력 +35%, 받는 피해 +20%',s=>{s.dmgMul+=.35;s.takeMul+=.2});
Rl('piggy','돼지 저금통','🐷','전투에서 이길 때마다 골드 +12',s=>s.roomGold+=12);
Rl('moon','달빛 조각','🌙','체력이 가득이면 피해 +30%',s=>s.fullHp+=.3);
Rl('scissors','재봉 가위','✂️','관통 +1, 공격 속도 +10%',s=>{s.pierce+=1;s.rateMul+=.1});
Rl('whistle','호루라기','📯','필살기를 쓰면 2.5초 무적',s=>s.ultInv+=2.5);
Rl('cocoa','따뜻한 코코아','☕','5초마다 체력 3 회복',s=>s.regen+=.6);
Rl('glove','권투 글러브','🥊','공격력 +12%, 밀쳐내기 2배',s=>{s.dmgMul+=.12;s.kb*=2});

const EN={
  bunny:{name:'먼지토끼',hp:20,spd:95,r:17,dmg:8,xp:1,cost:1,ai:'bunny'},
  mosq:{name:'잠투정 모기',hp:10,spd:165,r:11,dmg:6,xp:1,cost:1,ai:'mosq'},
  pillow:{name:'삐친 베개',hp:70,spd:55,r:24,dmg:15,xp:3,cost:3,ai:'pillow'},
  sock:{name:'양말 유령',hp:30,spd:80,r:16,dmg:9,xp:2,cost:2,ai:'sock',cd:2.4},
  alarm:{name:'꼬마 자명종',hp:55,spd:70,r:19,dmg:10,xp:3,cost:3,ai:'alarm'},
  quilt:{name:'가시 털뭉치',hp:60,spd:85,r:21,dmg:12,xp:3,cost:3,ai:'chase',split:2},
  mini:{name:'털뭉치 조각',hp:14,spd:150,r:11,dmg:7,xp:1,cost:1,ai:'chase'},
  eye:{name:'악몽 눈알',hp:45,spd:90,r:17,dmg:10,xp:3,cost:3,ai:'eye',cd:2.8},
  boss1:{name:'먼지 대왕 뭉치',hp:1100,spd:85,r:54,dmg:16,xp:20,boss:true,ai:'boss'},
  boss2:{name:'괘종시계 똑딱 경',hp:2000,spd:50,r:52,dmg:14,xp:25,boss:true,ai:'boss'},
  boss3:{name:'따르릉 대왕',hp:2900,spd:75,r:56,dmg:14,xp:30,boss:true,ai:'boss'}
};
const ZONES=[
  {name:'이불 들판',pool:{bunny:5,mosq:3,pillow:2,sock:2},boss:'boss1',hp:1,dmg:.85,out:'#7fc79a',music:'battle'},
  {name:'태엽 다락',pool:{bunny:2,mosq:2,pillow:2,sock:3,alarm:3,quilt:3},boss:'boss2',hp:1.9,dmg:1.3,out:'#9b7651',music:'battle'},
  {name:'악몽의 침실',pool:{pillow:2,sock:2,alarm:3,quilt:3,eye:4,mosq:3},boss:'boss3',hp:3.2,dmg:1.6,out:'#2c2152',music:'battle'}
];
const NODE_ICON={battle:'⚔️',elite:'😈',shop:'🛍️',rest:'🛌',event:'❓',treasure:'🎁',boss:'👑'};
const NODE_NAME={battle:'전투',elite:'정예',shop:'상점',rest:'쉼터',event:'사건',treasure:'보물',boss:'보스'};

function has(id){return G.run.relics.includes(id)}
function need(l){return 4+l*4}
function calcStats(){
  const R=G.run,c=CHARS[R.char],old=G.st?G.st.maxHp:0;
  const s={maxHp:c.hp+meta.up.hp*10+(R.bonusHp||0),dmgMul:1+meta.up.atk*.06,rateMul:1,spdMul:1,crit:c.crit,critMul:2,size:1,shots:1,pierce:c.pierce,bounce:0,back:0,
    burn:0,frost:0,shock:0,orbit:0,fam:0,nova:0,regen:0,dr:0,dashMax:1,dashCd:1.4,dashBlast:0,magnet:1,ultRate:1,goldMul:1,choices:3,rage:0,exec:0,
    eliteMul:1,iframe:.6,takeMul:1,rarBonus:0,boom:0,slowBonus:0,fullHp:0,roomShield:0,roomHeal:0,roomGold:0,ultInv:0,kb:1};
  for(const id in R.bless)BLESS_BY[id].ap(s,R.bless[id]);
  for(const id of R.relics){const r=RELIC_BY[id];if(r.ap)r.ap(s)}
  s.dmg=c.dmg*s.dmgMul;s.rate=c.rate*Math.max(.3,s.rateMul);s.spd=c.spd*s.spdMul;s.dr=Math.min(.6,s.dr);
  if(old&&s.maxHp>old)R.hp+=s.maxHp-old;
  R.hp=Math.min(R.hp,s.maxHp);G.st=s;
}
function heal(v){const R=G.run;const b=R.hp;R.hp=Math.min(G.st.maxHp,R.hp+v);return Math.round(R.hp-b)}
function addRelic(id){G.run.relics.push(id);calcStats()}
function addBless(id){const R=G.run;R.bless[id]=(R.bless[id]||0)+1;calcStats()}
function rollBless(n){
  const R=G.run,s=G.st,w=s.rarBonus?[46,36,18]:[62,29,9];
  const pool=BLESS.filter(b=>(R.bless[b.id]||0)<b.max),out=[];
  while(out.length<n&&pool.length){const b=wpick(pool,x=>w[x.rar]*(R.bless[x.id]?1.5:1));out.push(b);pool.splice(pool.indexOf(b),1)}
  return out;
}
function rollRelics(n){return shuffle(RELICS.filter(r=>!G.run.relics.includes(r.id))).slice(0,n)}

function genMap(){
  const N=6,rows=[];let id=0;
  for(let r=0;r<N;r++){const cnt=r===0?3:r===N-1?2:rint(2,3);
    rows.push(shuffle([0,1,2,3]).slice(0,cnt).sort().map(c=>({id:id++,r,c,type:'battle',next:[]})))}
  rows.push([{id:id++,r:N,c:1.5,type:'boss',next:[]}]);
  for(let r=0;r<N;r++){const A=rows[r],Bq=rows[r+1];
    const near=(n,list)=>list.slice().sort((p,q)=>Math.abs(p.c-n.c)-Math.abs(q.c-n.c))[0];
    for(const a of A){for(const b of Bq)if(r===N-1||Math.abs(a.c-b.c)<=1)a.next.push(b.id);if(!a.next.length)a.next.push(near(a,Bq).id)}
    for(const b of Bq)if(!A.some(a=>a.next.includes(b.id)))near(b,A).next.push(b.id);
  }
  const T=[['battle',56],['elite',14],['event',13],['shop',9],['treasure',3],['rest',5]];
  for(let r=1;r<N-1;r++)for(const n of rows[r])n.type=wpick(T.filter(t=>r>=2||(t[0]!=='elite'&&t[0]!=='rest')),t=>t[1])[0];
  for(const n of rows[N-1])n.type='rest';
  const mid=[...rows[2],...rows[3]];
  if(!mid.some(n=>n.type==='shop'))pick(mid).type='shop';
  const late=[...rows[3],...rows[4]].filter(n=>n.type!=='shop');
  if(late.length&&!late.some(n=>n.type==='elite'))pick(late).type='elite';
  return{rows,nodes:rows.flat()};
}

const EVENTS=[
  {t:'수상한 자판기',d:'복도 끝에서 자판기가 웅웅거립니다. 안에 반짝이는 무언가가 보입니다.',o:[
    {l:'30골드를 넣는다',s:'유물 1개',ok:R=>R.gold>=30,f:R=>{R.gold-=30;const r=rollRelics(1)[0];if(!r)return'자판기는 텅 비어 있었습니다.';addRelic(r.id);return`${r.icon} ${r.name}을(를) 얻었습니다.`}},
    {l:'걷어찬다',s:'반반: 유물 또는 체력 -15',f:R=>{if(Math.random()<.5){const r=rollRelics(1)[0];if(r){addRelic(r.id);return`덜컹! ${r.icon} ${r.name}이(가) 굴러 나왔습니다.`}}R.hp=Math.max(1,R.hp-15);return'발가락만 아픕니다. 체력 -15.'}},
    {l:'그냥 지나간다',s:'',f:()=>'아무 일도 없었습니다.'}]},
  {t:'졸고 있는 양',d:'복슬복슬한 양이 길 한가운데서 자고 있습니다.',o:[
    {l:'옆에서 같이 잔다',s:'체력 30% 회복',f:()=>`푹 잤습니다. 체력 +${heal(G.st.maxHp*.3)}.`},
    {l:'양털을 조금 얻어 간다',s:'최대 체력 +15',f:R=>{R.bonusHp=(R.bonusHp||0)+15;return'폭신한 양털 조끼가 생겼습니다. 최대 체력 +15.'}}]},
  {t:'악몽의 거울',d:'거울 속의 내가 손짓합니다. 손을 대면 따끔할 것 같습니다.',o:[
    {l:'손을 댄다',s:'체력 -20, 축복 2번 선택',ok:R=>R.hp>20,f:R=>{R.hp-=20;G.pendingLv+=2;return'거울 속의 힘이 흘러들어옵니다.'}},
    {l:'눈을 피한다',s:'',f:()=>'거울은 조용히 흐려졌습니다.'}]},
  {t:'떨어진 저금통',d:'누군가 흘린 돼지 저금통이 바닥에 놓여 있습니다.',o:[
    {l:'그대로 챙긴다',s:'골드 +40',f:R=>{R.gold+=40;return'골드 +40.'}},
    {l:'흔들어서 깨 본다',s:'골드 +0 ~ 100',f:R=>{const g=rint(0,10)*10;R.gold+=g;return g?`짤랑! 골드 +${g}.`:'먼지만 나왔습니다.'}}]},
  {t:'별똥별',d:'천장 틈으로 별똥별이 떨어집니다. 소원을 하나 빌 수 있습니다.',o:[
    {l:'더 강해지고 싶어요',s:'축복 1번 선택',f:()=>{G.pendingLv+=1;return'별빛이 몸에 스며듭니다.'}},
    {l:'별조각을 주워 간다',s:'별조각 +4 (영구 재화)',f:()=>{meta.stars+=4;save();return'별조각 +4.'}}]},
  {t:'이불 요새',d:'누군가 쌓아 둔 이불 요새입니다. 안은 따뜻하고 간식도 있습니다.',o:[
    {l:'간식을 먹는다',s:'체력 20 회복, 골드 +15',f:R=>{R.gold+=15;return`체력 +${heal(20)}, 골드 +15.`}},
    {l:'요새를 뒤진다',s:'40%: 유물 / 60%: 먼지토끼 습격 (체력 -12)',f:R=>{if(Math.random()<.4){const r=rollRelics(1)[0];if(r){addRelic(r.id);return`${r.icon} ${r.name}을(를) 찾았습니다.`}}R.hp=Math.max(1,R.hp-12);return'먼지토끼 떼가 튀어나왔습니다. 체력 -12.'}}]}
];
