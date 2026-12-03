// ───────── screens and run flow ─────────
function ui(html,h={},cls=''){
  ov.className='ov show '+cls;ov.innerHTML=html;ov.scrollTop=0;G.ui=true;IN.joy=null;IN.dash=IN.ult=false;
  ov.querySelectorAll('[data-a]').forEach(el=>el.addEventListener('click',()=>{AU.init();if(el.disabled||el.hasAttribute('disabled'))return;const f=h[el.dataset.a];if(f){AU.sfx('select');f(el.dataset,el)}}));
}
function closeUI(){ov.className='ov';ov.innerHTML='';G.ui=false;IN.keys={}}
const UPS=[
  {id:'hp',icon:'🍙',name:'든든한 아침밥',desc:'최대 체력 +10',cost:[6,10,16,24,34]},
  {id:'atk',icon:'🧵',name:'솜방망이 손질',desc:'공격력 +6%',cost:[8,12,18,26,36]},
  {id:'gold',icon:'👛',name:'용돈 주머니',desc:'시작 골드 +25',cost:[6,12,20]},
  {id:'reroll',icon:'🎲',name:'다시 뽑기권',desc:'원정마다 축복 다시 뽑기 +1',cost:[10,18,28]}
];
let selChar=meta.chars[meta.last]?meta.last:'som';

function title(){
  G.mode='menu';G.run=null;B=null;$('#hud').hidden=true;AU.music('calm');
  const cards=Object.entries(CHARS).map(([id,ch])=>{const own=meta.chars[id];
    return`<button class="char ${id===selChar?'sel':''} ${own?'':'lock'}" data-a="char" data-id="${id}">
      <canvas data-c="${id}" data-sel="${id===selChar?1:0}" width="168" height="168"></canvas><b>${ch.name}</b>
      ${own?`<small>${ch.title}<br>${ch.desc}</small>`:`<span class="cost">⭐ ${ch.cost} 해금</span><small>${ch.title}</small>`}</button>`}).join('');
  const nm=meta.nmMax>0?`<div class="nm">악몽 단계 <button class="btn sm alt" data-a="nm" data-d="-1">◀</button><b>${meta.nm}</b><button class="btn sm alt" data-a="nm" data-d="1">▶</button><span style="opacity:.7">적 체력 +${meta.nm*25}%</span></div>`:'';
  ui(`<div class="wrap">
    <div><p class="tag">낮잠 미궁 로그라이트</p><h1 class="logo">몽글몽글<br><em>원정대</em></h1></div>
    <div class="chars">${cards}</div>${nm}
    <div class="row"><button class="btn big" data-a="go" data-enter>출발!</button><button class="btn alt" data-a="shop">꿈 공방</button></div>
    <div class="meta"><span class="chip">⭐ 별조각 ${meta.stars}</span><span class="chip">원정 ${meta.runs}회 · 완주 ${meta.wins}회</span><button class="btn sm alt" data-a="mute">${meta.mute?'🔇 소리 꺼짐':'🔊 소리 켜짐'}</button></div>
    <p class="help">이동 <kbd>WASD</kbd> · 대시 <kbd>Space</kbd> · 필살기 <kbd>E</kbd> · 공격은 자동<br>모바일은 화면을 드래그해서 움직이고, 오른쪽 아래 버튼으로 대시와 필살기를 씁니다.<br>대왕 자명종이 훔쳐 간 꿈조각을 되찾으러 미궁 세 구역을 돌파하세요.</p>
  </div>`,{
    char:d=>{const ch=CHARS[d.id];
      if(meta.chars[d.id])selChar=d.id;
      else if(meta.stars>=ch.cost){meta.stars-=ch.cost;meta.chars[d.id]=true;selChar=d.id;save();AU.sfx('level');toast(`${ch.name} 합류!`)}
      else toast(`별조각이 ${ch.cost-meta.stars}개 더 필요합니다`);
      title()},
    nm:d=>{meta.nm=clamp(meta.nm+ +d.d,0,meta.nmMax);save();title()},
    go:()=>startRun(selChar),shop:workshop,mute:()=>{AU.setMute(!meta.mute);title()}
  },'clear');
}
function workshop(){
  ui(`<div class="panel"><h2>꿈 공방</h2><p class="sub">별조각으로 다음 원정부터 계속 적용되는 강화를 삽니다.</p>
    <div class="row"><span class="chip">⭐ 별조각 ${meta.stars}</span></div>
    ${UPS.map(u=>{const l=meta.up[u.id],max=l>=u.cost.length;return`<div class="shoprow"><div><b>${u.icon} ${u.name} <span style="color:var(--mute)">${l}/${u.cost.length}</span></b><small>${u.desc}</small></div>
      <button class="btn sm ${max?'alt':''}" data-a="buy" data-id="${u.id}" ${max||meta.stars<u.cost[l]?'disabled':''}>${max?'완료':'⭐ '+u.cost[l]}</button></div>`}).join('')}
    <div class="row"><button class="btn alt" data-a="back" data-enter>돌아가기</button></div></div>`,{
    buy:d=>{const u=UPS.find(x=>x.id===d.id),l=meta.up[u.id];if(l<u.cost.length&&meta.stars>=u.cost[l]){meta.stars-=u.cost[l];meta.up[u.id]++;save();AU.sfx('buy')}workshop()},
    back:title});
}
function startRun(char){
  meta.last=char;meta.runs++;save();
  G.run={char,zone:0,nm:meta.nm,map:genMap(),at:-1,path:[],hp:1,gold:meta.up.gold*25,lvl:1,xp:0,bless:{},relics:[],rerolls:meta.up.reroll,kills:0,rooms:0,time:0,ult:0,revived:false,dealt:0,earned:0,bonusHp:0,seen:[],far:0};
  G.st=null;G.pendingLv=0;G.over=false;calcStats();G.run.hp=G.st.maxHp;showMap();
}
function buildList(){
  const R=G.run,b=Object.entries(R.bless).map(([id,l])=>`<span title="${BLESS_BY[id].desc(l)}">${BLESS_BY[id].icon} ${BLESS_BY[id].name} ${l>1?'Lv.'+l:''}</span>`).join('');
  const r=R.relics.map(id=>`<span title="${RELIC_BY[id].desc}">${RELIC_BY[id].icon} ${RELIC_BY[id].name}</span>`).join('');
  return(b||r)?`<div class="build">${r}${b}</div>`:'<p class="sub">아직 얻은 축복이 없습니다.</p>';
}
function showMap(msg){
  const R=G.run,M=R.map,Z=ZONES[R.zone];G.mode='menu';$('#hud').hidden=true;AU.music('calm');calcStats();
  const avail=R.at<0?M.rows[0].map(n=>n.id):M.nodes[R.at].next;
  const px=n=>14+n.c*24,py=n=>91-n.r*13.3;
  const lines=M.nodes.map(n=>n.next.map(id=>{const t=M.nodes[id],on=R.path.includes(n.id)&&R.path.includes(id);return`<line class="${on?'on':''}" x1="${px(n)}" y1="${py(n)}" x2="${px(t)}" y2="${py(t)}"/>`}).join('')).join('');
  const nodes=M.nodes.map(n=>{const go=avail.includes(n.id),done=R.path.includes(n.id),here=n.id===R.at;
    return`<button class="node ${n.type} ${go?'go':''} ${here?'here':done?'done':''}" style="left:${px(n)}%;top:${py(n)}%" data-a="node" data-id="${n.id}" ${go?'':'disabled'} aria-label="${NODE_NAME[n.type]}" title="${NODE_NAME[n.type]}">${NODE_ICON[n.type]}</button>`}).join('');
  ui(`<div class="panel"><div class="maphead"><h3>${R.zone+1}구역 · ${Z.name}</h3>
      <div class="row"><span class="chip">💗 ${Math.ceil(R.hp)}/${G.st.maxHp}</span><span class="chip">🪙 ${R.gold}</span><span class="chip">Lv.${R.lvl}</span></div></div>
    <div class="map"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${nodes}</div>
    <div class="legend">${Object.keys(NODE_ICON).map(k=>`<span>${NODE_ICON[k]} ${NODE_NAME[k]}</span>`).join('')}</div>
    ${buildList()}
    <div class="row"><button class="btn sm alt" data-a="quit">원정 포기</button></div></div>`,{
    node:d=>enterNode(+d.id),
    quit:(d,el)=>{if(el.dataset.sure){endRun(false)}else{el.dataset.sure=1;el.textContent='정말 포기할까요? 한 번 더 누르면 끝납니다'}}
  });
  if(msg)toast(msg);
}
function enterNode(id){
  const R=G.run,n=R.map.nodes[id];R.at=id;R.path.push(id);R.far=Math.max(R.far,R.zone*10+n.r+1);
  if(n.type==='battle'||n.type==='elite'||n.type==='boss'){closeUI();startBattle(n)}
  else if(n.type==='shop')shop(n);
  else if(n.type==='rest')rest();
  else if(n.type==='treasure')relicChoice('보물 상자','유물을 하나 고르세요.',()=>showMap());
  else eventScreen();
}
function blessChoice(titleTxt,cb){
  const R=G.run,list=rollBless(G.st.choices);
  if(!list.length){R.gold+=40;cb();toast('모든 축복을 배웠습니다. 골드 +40');return}
  ui(`<div class="panel wide"><h2>${titleTxt}</h2><p class="sub">축복을 하나 고르세요.</p>
    <div class="cards">${list.map((b,i)=>{const l=R.bless[b.id]||0;return`<button class="card r${b.rar}" data-a="pick" data-id="${b.id}" data-key>
      <span class="key">${i+1}</span><span class="rib">${RAR[b.rar]}</span><span class="em">${b.icon}</span><b>${b.name}</b><span class="lv">${l?`Lv.${l} → ${l+1}`:'새 축복'}</span><small>${b.desc(l+1)}</small></button>`}).join('')}</div>
    <div class="row"><button class="btn sm alt" data-a="re" ${R.rerolls>0?'':'disabled'}>🎲 다시 뽑기 (${R.rerolls})</button></div></div>`,{
    pick:d=>{addBless(d.id);AU.sfx('level');closeUI();cb()},
    re:()=>{if(R.rerolls>0){R.rerolls--;blessChoice(titleTxt,cb)}}
  });
}
function drainLv(cb){if(G.pendingLv>0)blessChoice(`레벨 업! Lv.${G.run.lvl-G.pendingLv+1}`,()=>{G.pendingLv--;drainLv(cb)});else cb()}
function relicChoice(titleTxt,sub,cb){
  const list=rollRelics(3);
  if(!list.length){G.run.gold+=60;cb();toast('유물을 모두 모았습니다. 골드 +60');return}
  ui(`<div class="panel wide"><h2>${titleTxt}</h2><p class="sub">${sub}</p>
    <div class="cards">${list.map((r,i)=>`<button class="card r2" data-a="pick" data-id="${r.id}" data-key><span class="key">${i+1}</span><span class="em">${r.icon}</span><b>${r.name}</b><small>${r.desc}</small></button>`).join('')}</div>
    <div class="row"><button class="btn sm alt" data-a="skip">건너뛰고 골드 +25</button></div></div>`,{
    pick:d=>{addRelic(d.id);AU.sfx('buy');closeUI();cb()},
    skip:()=>{G.run.gold+=25;closeUI();cb()}
  });
}
function afterBattle(){
  const R=G.run,n=B.node,s=G.st;R.rooms++;
  const g=Math.round((14+R.zone*6+rint(0,8))*(n.type==='elite'?1.8:n.type==='boss'?3:1)*s.goldMul)+s.roomGold;R.gold+=g;R.earned+=g;
  if(s.roomHeal)heal(s.roomHeal);
  const go=()=>{if(n.type==='boss'){if(R.zone>=ZONES.length-1)endRun(true);else zoneClear()}else showMap(`골드 +${g}`)};
  drainLv(()=>{if(n.type==='elite')relicChoice('정예 격파!',`골드 +${g} · 전리품을 하나 고르세요.`,go);else if(n.type==='boss')relicChoice('보스 격파!',`골드 +${g} · 보스가 떨어뜨린 유물을 하나 고르세요.`,go);else go()});
}
function zoneClear(){
  const R=G.run,h=heal(G.st.maxHp*.35);G.mode='menu';$('#hud').hidden=true;
  ui(`<div class="panel"><h2>${R.zone+1}구역 돌파!</h2><p class="sub">${ZONES[R.zone].name}을(를) 지나 ${ZONES[R.zone+1].name}(으)로 들어갑니다.<br>잠깐 숨을 돌려 체력 +${h}.</p>
    <div class="row"><button class="btn big" data-a="go" data-enter>다음 구역으로</button></div></div>`,{go:()=>{R.zone++;R.map=genMap();R.at=-1;R.path=[];showMap()}});
}
function shop(n){
  const R=G.run;if(!n.stock)n.stock={relics:rollRelics(3).map(r=>({id:r.id,price:rint(55,90)})),heal:30,bless:45};
  const S=n.stock;
  ui(`<div class="panel wide"><h2>보따리 상점</h2><div class="row"><span class="chip">🪙 ${R.gold}</span><span class="chip">💗 ${Math.ceil(R.hp)}/${G.st.maxHp}</span></div>
    <div class="cards">${S.relics.map(r=>{const d=RELIC_BY[r.id];return`<button class="card r2" data-a="relic" data-id="${r.id}" ${r.sold||R.gold<r.price?'disabled':''}><span class="em">${d.icon}</span><b>${d.name}</b><small>${d.desc}</small><span class="price">${r.sold?'품절':'🪙 '+r.price}</span></button>`}).join('')}</div>
    <div class="shoprow"><div><b>🍰 딸기 케이크</b><small>체력 35% 회복</small></div><button class="btn sm" data-a="heal" ${R.gold<S.heal||R.hp>=G.st.maxHp?'disabled':''}>🪙 ${S.heal}</button></div>
    <div class="shoprow"><div><b>📖 축복의 그림책</b><small>축복을 하나 골라 배운다</small></div><button class="btn sm" data-a="bless" ${R.gold<S.bless?'disabled':''}>🪙 ${S.bless}</button></div>
    <div class="row"><button class="btn alt" data-a="leave" data-enter>나가기</button></div></div>`,{
    relic:d=>{const r=S.relics.find(x=>x.id===d.id);if(!r.sold&&R.gold>=r.price){R.gold-=r.price;r.sold=true;addRelic(r.id);AU.sfx('buy')}shop(n)},
    heal:()=>{if(R.gold>=S.heal){R.gold-=S.heal;S.heal+=15;heal(G.st.maxHp*.35);AU.sfx('heal')}shop(n)},
    bless:()=>{if(R.gold>=S.bless){R.gold-=S.bless;S.bless+=25;blessChoice('축복의 그림책',()=>shop(n))}},
    leave:()=>showMap()
  });
}
function rest(){
  const R=G.run;
  ui(`<div class="panel"><h2>포근한 쉼터</h2><p class="sub">모닥불 대신 수면등이 켜져 있습니다. 하나만 할 수 있습니다.</p>
    <div class="cards">
      <button class="card" data-a="nap" data-key><span class="key">1</span><span class="em">🛌</span><b>낮잠</b><small>체력 40% 회복 (지금 ${Math.ceil(R.hp)}/${G.st.maxHp})</small></button>
      <button class="card r1" data-a="train" data-key><span class="key">2</span><span class="em">📖</span><b>잠꼬대 수련</b><small>축복을 하나 골라 배운다</small></button>
    </div></div>`,{
    nap:()=>{const h=heal(G.st.maxHp*.4);AU.sfx('heal');showMap(`체력 +${h}`)},
    train:()=>blessChoice('잠꼬대 수련',()=>showMap())
  });
}
function eventScreen(){
  const R=G.run;let pool=EVENTS.filter(e=>!R.seen.includes(e.t));if(!pool.length)pool=EVENTS;const ev=pick(pool);R.seen.push(ev.t);
  ui(`<div class="panel"><h2>${ev.t}</h2><p>${ev.d}</p>
    ${ev.o.map((o,i)=>`<div class="shoprow"><div><b>${o.l}</b><small>${o.s||'&nbsp;'}</small></div><button class="btn sm" data-a="o" data-i="${i}" data-key ${o.ok&&!o.ok(R)?'disabled':''}>고른다</button></div>`).join('')}</div>`,{
    o:d=>{const msg=ev.o[+d.i].f(R);calcStats();
      ui(`<div class="panel"><h2>${ev.t}</h2><p style="text-align:center">${msg}</p><div class="row"><button class="btn" data-a="ok" data-enter data-key>계속</button></div></div>`,{ok:()=>{closeUI();drainLv(()=>showMap())}})}
  });
}
function pauseGame(){
  if(G.ui||G.over||!B)return;
  ui(`<div class="panel"><h2>잠깐 멈춤</h2>${buildList()}
    <div class="row"><button class="btn" data-a="resume" data-enter>계속하기</button><button class="btn sm alt" data-a="mute">${meta.mute?'🔇 소리 꺼짐':'🔊 소리 켜짐'}</button><button class="btn sm alt" data-a="quit">원정 포기</button></div></div>`,{
    resume:closeUI,mute:()=>{AU.setMute(!meta.mute);closeUI();pauseGame()},
    quit:(d,el)=>{if(el.dataset.sure)endRun(false);else{el.dataset.sure=1;el.textContent='한 번 더 누르면 포기합니다'}}
  });
}
function endRun(win){
  const R=G.run;AU.music(win?'calm':null);if(win)AU.sfx('level');
  const stars=R.rooms+R.zone*8+Math.floor(R.kills/25)+(win?25+R.nm*10:0);
  meta.stars+=stars;meta.best=Math.max(meta.best,R.far+(win?100:0));
  let unlocked='';
  if(win){meta.wins++;if(R.nm>=meta.nmMax&&meta.nmMax<5){meta.nmMax++;meta.nm=meta.nmMax;unlocked=`<p class="sub">악몽 단계 ${meta.nmMax}이(가) 열렸습니다. 타이틀에서 고를 수 있습니다.</p>`}}
  save();$('#hud').hidden=true;
  const mm=Math.floor(R.time/60),ss=String(Math.floor(R.time%60)).padStart(2,'0');
  ui(`<div class="panel"><h2>${win?'꿈조각을 되찾았다!':'스르르 잠들어 버렸다…'}</h2>
    <p class="sub">${win?'대왕 자명종이 조용해졌습니다. 낮잠 왕국에 다시 꿈이 돌아옵니다.':`${R.zone+1}구역 ${ZONES[R.zone].name}에서 원정이 끝났습니다.`}</p>
    <div class="stats"><div><b>${R.rooms}</b><small>돌파한 방</small></div><div><b>${R.kills}</b><small>처치</small></div><div><b>Lv.${R.lvl}</b><small>레벨</small></div><div><b>${mm}:${ss}</b><small>전투 시간</small></div><div><b>⭐ ${stars}</b><small>얻은 별조각</small></div></div>
    ${unlocked}${buildList()}
    <div class="row"><button class="btn big" data-a="again" data-enter>다시 도전</button><button class="btn alt" data-a="title">타이틀로</button></div></div>`,{
    again:()=>startRun(R.char),title});
}

// HUD
const H_={hp:$('#hpFill'),sh:$('#shFill'),hpT:$('#hpTxt'),xp:$('#xpFill'),lv:$('#lvTxt'),gold:$('#goldTxt'),zone:$('#zoneTxt'),dash:$('#btnDash'),ult:$('#btnUlt')};
function buildRelicRow(){$('#relicRow').innerHTML=G.run.relics.map(id=>`<span title="${RELIC_BY[id].name}">${RELIC_BY[id].icon}</span>`).join('')}
function updHud(){
  const R=G.run,s=G.st;
  H_.hp.style.width=clamp(R.hp/s.maxHp*100,0,100)+'%';H_.sh.style.width=clamp(P.shield/s.maxHp*100,0,100)+'%';
  H_.hpT.textContent=`${Math.ceil(R.hp)} / ${s.maxHp}`+(P.shield>0?`  (+${Math.ceil(P.shield)})`:'');
  H_.xp.style.width=R.xp/need(R.lvl)*100+'%';H_.lv.textContent='Lv.'+R.lvl;
  H_.gold.textContent='🪙 '+R.gold;H_.zone.textContent=B.type==='boss'?'보스':`${R.zone+1}-${B.node.r+1} · ${Math.min(B.wi,B.waves.length)}/${B.waves.length}`;
  H_.dash.firstElementChild.style.height=(P.dashN>0?0:clamp(P.dashT/s.dashCd*100,0,100))+'%';
  H_.dash.children[1].textContent=s.dashMax>1?`대시 ×${P.dashN}`:'대시';
  H_.ult.firstElementChild.style.height=R.ult+'%';H_.ult.classList.toggle('ready',R.ult>=100);
  H_.ult.children[1].textContent=CHARS[R.char].ult;
}
H_.dash.addEventListener('pointerdown',e=>{e.preventDefault();AU.init();IN.dash=true});
H_.ult.addEventListener('pointerdown',e=>{e.preventDefault();AU.init();IN.ult=true});
$('#btnPause').addEventListener('click',pauseGame);
