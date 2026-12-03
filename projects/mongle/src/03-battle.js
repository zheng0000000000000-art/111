// ───────── battle simulation ─────────
const W=1300,H=900;
let P=null,B=null;
const E=[],PB=[],EB=[],OR=[],PT=[],TX=[],FX=[],SP=[];
let shakeV=0,hurtFlash=0;
function shake(v){shakeV=Math.max(shakeV,v)}
function addText(x,y,t,k){if(TX.length>70)TX.shift();TX.push({x:x+rnd(-8,8),y,t,k,a:0})}
function puff(x,y,col,n=6,sp=140,sz=5){for(let i=0;i<n&&PT.length<260;i++){const a=rnd(TAU),v=rnd(sp*.3,sp);PT.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:rnd(sz*.5,sz),col,t:0,d:rnd(.25,.55)})}}
function banner(t,d=1.4){B.banner=t;B.bannerT=d}

function startBattle(node){
  const R=G.run,Z=ZONES[R.zone];calcStats();
  E.length=PB.length=EB.length=OR.length=PT.length=TX.length=FX.length=SP.length=0;
  B={node,type:node.type,waves:[],wi:0,wt:0,cleared:false,clearT:0,done:false,time:0,banner:'',bannerT:0,boss:null,timers:[],hitstop:0,deathT:0,
    hpMul:Z.hp*(1+node.r*.06)*(1+.25*R.nm),dmgMul:Z.dmg*(1+.15*R.nm)};
  P={x:W/2,y:H/2+120,r:16,t:0,inv:1,fireT:.4,dashN:G.st.dashMax,dashT:G.st.dashCd,dashing:0,ddx:0,ddy:0,fx:0,fy:-1,face:1,moving:false,
    shield:G.st.roomShield,novaT:4,famT:1,regAcc:0,target:null};
  const pool=Object.keys(Z.pool);
  if(node.type==='boss'){B.waves=[[{t:Z.boss}]];}
  else{
    const budget=6+node.r*1.3+R.zone*5+R.nm,nw=node.type==='elite'?2:3;
    for(let w=0;w<nw;w++){let left=budget*(.85+w*.15);const wave=[];
      while(left>=1&&wave.length<16){const c=pool.filter(k=>EN[k].cost<=left);const k=wpick(c,x=>Z.pool[x]);wave.push({t:k});left-=EN[k].cost}
      B.waves.push(wave)}
    if(node.type==='elite'){const big=pool.filter(k=>EN[k].cost>=2);B.waves[1].unshift({t:pick(big),elite:pick(['swift','volley','regen'])})}
  }
  floorImg=mkFloor(R.zone);G.mode='battle';G.over=false;
  AU.music(node.type==='boss'?'boss':'battle');
  $('#hud').hidden=false;buildRelicRow();
  banner(node.type==='boss'?EN[Z.boss].name:node.type==='elite'?'정예 출현!':`${Z.name} ${R.zone+1}-${node.r+1}`,1.8);
  if(node.type==='boss')AU.sfx('boss');
}
function spawnWave(w){
  for(const o of w){let x,y,n=0;
    if(EN[o.t].boss){x=W/2;y=H/2-180}
    else do{x=rnd(70,W-70);y=rnd(70,H-70)}while(Math.hypot(x-P.x,y-P.y)<260&&n++<20);
    SP.push({t:o.t,x,y,elite:o.elite,T:EN[o.t].boss?1.3:.85})}
}
function mkEnemy(t,x,y,elite){
  const d=EN[t],hm=B.hpMul*(elite?4.5:1);
  const e={type:t,ai:d.ai,x,y,r:d.r*(elite?1.4:1),hp:d.hp*hm,maxHp:d.hp*hm,spd:d.spd*(elite==='swift'?1.5:1),dmg:d.dmg*B.dmgMul,xp:d.xp*(elite?4:1),
    boss:!!d.boss,elite:elite||null,t:rnd(3),ph:rnd(TAU),flash:0,kx:0,ky:0,slowT:0,slow:0,burnT:0,burnDps:0,burnTick:0,stun:0,orbCd:0,
    state:'walk',st:rnd(.6,2),cd:d.cd||0,cast:0,side:pick([-1,1]),mt:2,z:0,dead:false,sm:1};
  if(e.boss){e.q=[];e.pt=0;e.pend=1.4;e.mv='chase';e.ph2=false;e.beam=null;B.boss=e}
  E.push(e);return e;
}
function nearest(o,max=1e9,skip){let best=null,bd=max;for(const e of E){if(e.dead||e===skip||(skip&&skip.has&&skip.has(e)))continue;const d=Math.hypot(e.x-o.x,e.y-o.y)-e.r;if(d<bd){bd=d;best=e}}return best}

// player shots
function shootP(a,o={}){
  const s=G.st,c=CHARS[G.run.char],sp=o.spd||c.pspd;
  PB.push({x:o.x??P.x,y:o.y??P.y-6,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,r:(o.r||c.br)*s.size,dmg:o.dmg??s.dmg,pierce:o.pierce??s.pierce,bounce:o.bounce??s.bounce,
    life:o.life??c.range/sp*1.15,hit:new Set(),explode:o.explode??(c.explode?c.explode*s.size:0),kind:o.kind||G.run.char,proc:o.proc!==false,a});
}
function fire(t){
  const s=G.st,a=Math.atan2(t.y-P.y,t.x-P.x),n=s.shots;
  for(let i=0;i<n;i++)shootP(a+(i-(n-1)/2)*.17);
  if(s.back)shootP(a+Math.PI);
  P.face=t.x<P.x?-1:1;P.kick=.08;AU.sfx('shoot');
}
function hitEnemy(e,dmg,o={}){
  if(e.dead)return;const s=G.st,R=G.run;let crit=false;
  if(!o.nocrit&&Math.random()<s.crit){crit=true;dmg*=s.critMul}
  if(e.elite||e.boss)dmg*=s.eliteMul;
  if(e.slowT>0)dmg*=1+s.slowBonus;
  if(s.rage&&R.hp<=s.maxHp*.35)dmg*=1.8;
  if(s.fullHp&&R.hp>=s.maxHp)dmg*=1+s.fullHp;
  e.hp-=dmg;e.flash=.09;R.dealt+=dmg;
  if(o.kx!==undefined&&!e.boss){const l=Math.hypot(o.kx,o.ky)||1,k=(o.kb||200)*s.kb/(e.elite?2.5:1);e.kx+=o.kx/l*k;e.ky+=o.ky/l*k}
  addText(e.x,e.y-e.r-6,Math.round(dmg),crit?'crit':o.col||'dmg');
  if(o.proc){
    if(s.burn){e.burnT=3;e.burnDps=Math.max(e.burnDps,s.dmg*.3*s.burn)}
    if(s.frost){e.slowT=2;e.slow=e.boss?s.frost*.5:s.frost}
    if(s.shock&&Math.random()<.25)chain(e,s.shock+1,dmg*.6);
  }
  if(!o.col){R.ult=Math.min(100,R.ult+.45*s.ultRate);AU.sfx(crit?'crit':'hit')}
  if(s.exec&&!e.boss&&!e.elite&&e.hp>0&&e.hp<e.maxHp*.2)e.hp=0;
  if(e.hp<=0)killEnemy(e);
}
function chain(from,n,dmg){
  const list=E.filter(e=>!e.dead&&e!==from&&dist(e,from)<240).sort((a,b)=>dist(a,from)-dist(b,from)).slice(0,n);
  for(const e of list){FX.push({k:'bolt',x1:from.x,y1:from.y,x2:e.x,y2:e.y,t:0,d:.18});hitEnemy(e,dmg,{nocrit:true,col:'shock'})}
}
function blast(x,y,r,dmg,o={}){
  FX.push({k:'ring',x,y,r,t:0,d:.3,col:o.col||'#fff'});
  for(const e of E.slice()){if(e.dead)continue;if(Math.hypot(e.x-x,e.y-y)<r+e.r){if(o.stun&&!e.boss)e.stun=o.stun;hitEnemy(e,dmg,{kx:e.x-x,ky:e.y-y,kb:o.kb||260,nocrit:o.nocrit,col:o.tcol})}}
}
function clearBullets(x,y,r){for(const b of EB)if(Math.hypot(b.x-x,b.y-y)<r){b.dead=true;puff(b.x,b.y,'#fff',2,60,3)}}
function drop(x,y,kind,v){const a=rnd(TAU),sp=rnd(60,180);OR.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,kind,v,t:0})}
function killEnemy(e){
  if(e.dead)return;e.dead=true;const s=G.st,R=G.run;R.kills++;
  puff(e.x,e.y,'#fff',e.boss?40:8,e.boss?420:170,e.boss?10:6);puff(e.x,e.y,'#ffd35a',e.boss?20:3,200,4);
  AU.sfx(e.boss?'boom':'kill');R.ult=Math.min(100,R.ult+(e.boss?0:3)*s.ultRate);
  let xp=e.xp;while(xp>0){const v=xp>=5?5:1;drop(e.x,e.y,'xp',v);xp-=v}
  if(e.elite||e.boss)for(let i=0;i<(e.boss?10:5);i++)drop(e.x,e.y,'gold',rint(2,5));
  else if(Math.random()<.16)drop(e.x,e.y,'gold',rint(1,3));
  if(Math.random()<(e.elite?1:.03))drop(e.x,e.y,'heart',8);
  if(s.boom&&!e.boss&&Math.random()<s.boom)blast(e.x,e.y,95,s.dmg*1.5,{col:'#ffb35a',tcol:'burn',nocrit:true});
  if(EN[e.type].split)for(let i=0;i<EN[e.type].split;i++){const m=mkEnemy('mini',e.x+rnd(-14,14),e.y+rnd(-14,14));m.kx=rnd(-200,200);m.ky=rnd(-200,200)}
  if(e.boss){B.hitstop=.35;shake(26);B.boss=null;SP.length=0;for(const o of E)if(!o.dead&&o!==e){o.xp=0;killEnemy(o)}for(const b of EB)b.dead=true}
  else if(e.elite){B.hitstop=.12;shake(12)}
}
function hurt(d){
  if(P.inv>0||P.dashing>0||B.cleared||G.over)return;const s=G.st,R=G.run;
  d=Math.max(1,Math.round(d*(1-s.dr)*s.takeMul));
  if(P.shield>0){const a=Math.min(P.shield,d);P.shield-=a;d-=a}
  R.hp-=d;P.inv=s.iframe;shake(9);hurtFlash=.35;AU.sfx('hurt');if(d>0)addText(P.x,P.y-34,'-'+d,'hurt');
  if(R.hp<=0){
    if(has('alarm2')&&!R.revived){R.revived=true;R.hp=Math.round(s.maxHp*.5);P.inv=2.5;clearBullets(P.x,P.y,500);blast(P.x,P.y,260,s.dmg*4,{stun:1.5});banner('⏰ 다시 일어났다!');AU.sfx('level')}
    else{R.hp=0;G.over=true;B.deathT=0;AU.sfx('die');AU.music(null);puff(P.x,P.y,CHARS[R.char].col,24,260,7)}
  }
}
function tryDash(m){
  const s=G.st;if(P.dashN<=0||P.dashing>0)return;
  let x=m.x,y=m.y;if(!x&&!y){x=P.fx;y=P.fy}const l=Math.hypot(x,y)||1;
  if(P.dashN===s.dashMax)P.dashT=s.dashCd;
  P.dashN--;P.dashing=.17;P.ddx=x/l;P.ddy=y/l;P.inv=Math.max(P.inv,.3);AU.sfx('dash');puff(P.x,P.y,'#fff',8,120,6);
  if(s.dashBlast)blast(P.x,P.y,100,s.dmg*(1+s.dashBlast),{col:'#d9d2ee'});
}
function tryUlt(){
  const R=G.run,s=G.st;if(R.ult<100||B.cleared)return;
  R.ult=0;AU.sfx('ult');shake(12);P.inv=Math.max(P.inv,.7+s.ultInv);banner(CHARS[R.char].ult+'!',1);clearBullets(P.x,P.y,240);
  FX.push({k:'ring',x:P.x,y:P.y,r:240,t:0,d:.4,col:CHARS[R.char].col});
  if(R.char==='som'){
    for(let k=0;k<3;k++)for(let i=0;i<16;i++)B.timers.push({t:k*.16,fn:()=>shootP(i/16*TAU+k*.13,{dmg:s.dmg*1.7,pierce:3,bounce:0,life:1.1,explode:0})});
  }else if(R.char==='dal'){
    for(let i=0;i<28;i++)B.timers.push({t:.15+i*.08,fn:()=>{const e=E.length?pick(E):null;const x=e?e.x+rnd(-24,24):P.x+rnd(-280,280),y=e?e.y+rnd(-24,24):P.y+rnd(-280,280);
      FX.push({k:'strike',x,y,t:0,d:.25});blast(x,y,72,s.dmg*2.2,{col:'#b9c6ff'});shake(3)}});
  }else{
    blast(P.x,P.y,340,s.dmg*8,{stun:2.2,kb:620,col:'#bfeccb'});clearBullets(P.x,P.y,360);P.shield+=35;shake(22);AU.sfx('boom');
  }
}
function gainXp(v){const R=G.run;R.xp+=v;while(R.xp>=need(R.lvl)){R.xp-=need(R.lvl);R.lvl++;G.pendingLv++}}

function updPlayer(dt){
  const s=G.st,R=G.run,c=CHARS[R.char],m=getMove();
  P.t+=dt;P.inv-=dt;P.fireT-=dt;if(P.kick>0)P.kick-=dt;
  if(P.dashN<s.dashMax){P.dashT-=dt;if(P.dashT<=0){P.dashN++;P.dashT=s.dashCd}}
  if(P.dashing>0){P.dashing-=dt;P.x+=P.ddx*920*dt;P.y+=P.ddy*920*dt;if(PT.length<240)PT.push({x:P.x,y:P.y,vx:0,vy:0,r:13,col:c.col,t:0,d:.22})}
  else{P.x+=m.x*s.spd*dt;P.y+=m.y*s.spd*dt;P.moving=!!(m.x||m.y);if(P.moving){P.fx=m.x;P.fy=m.y}}
  P.x=clamp(P.x,26,W-26);P.y=clamp(P.y,30,H-22);
  if(IN.dash){IN.dash=false;tryDash(m)}
  if(IN.ult){IN.ult=false;tryUlt()}
  const t=nearest(P,c.range+20);P.target=t;
  if(t&&P.fireT<=0){fire(t);P.fireT=1/s.rate}
  if(s.orbit){const n=s.orbit;for(let i=0;i<n;i++){const a=P.t*2.8+i*TAU/n,x=P.x+Math.cos(a)*72,y=P.y+Math.sin(a)*72;
    for(const e of E)if(!e.dead&&e.orbCd<=0&&Math.hypot(e.x-x,e.y-y)<e.r+12){e.orbCd=.45;hitEnemy(e,s.dmg*.7,{kx:e.x-P.x,ky:e.y-P.y,kb:120})}}}
  if(s.fam){P.famT-=dt;if(P.famT<=0){const f={x:P.x-26*P.face,y:P.y-34},e=nearest(f,460);if(e){P.famT=.85;
    shootP(Math.atan2(e.y-f.y,e.x-f.x),{x:f.x,y:f.y,dmg:s.dmg*(.4+.2*s.fam),pierce:0,bounce:0,r:5,kind:'fam',explode:0,spd:600,life:.9})}}}
  if(s.nova){P.novaT-=dt;if(P.novaT<=0&&nearest(P,170)){P.novaT=4;blast(P.x,P.y,125+15*s.nova,s.dmg*(1+.5*s.nova),{col:'#9fe0a8'})}}
  if(s.regen&&R.hp<s.maxHp){P.regAcc+=s.regen*dt;if(P.regAcc>=1){P.regAcc-=1;R.hp=Math.min(s.maxHp,R.hp+1)}}
}
function updBullets(dt){
  const s=G.st;
  for(const b of PB){
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
    if(b.life<=0||b.x<-20||b.x>W+20||b.y<-20||b.y>H+20){b.dead=true;if(b.explode&&b.life<=0)blast(b.x,b.y,b.explode,b.dmg*.6,{col:'#bfeccb',kb:120});continue}
    for(const e of E){
      if(e.dead||b.hit.has(e)||e.noHit)continue;
      if(Math.hypot(e.x-b.x,e.y-e.z-b.y)<e.r+b.r){
        b.hit.add(e);hitEnemy(e,b.dmg,{proc:b.proc,kx:b.vx,ky:b.vy});puff(b.x,b.y,'#fff',3,90,3);
        if(b.explode){FX.push({k:'ring',x:b.x,y:b.y,r:b.explode,t:0,d:.25,col:'#bfeccb'});
          for(const o of E.slice())if(!o.dead&&o!==e&&Math.hypot(o.x-b.x,o.y-b.y)<b.explode+o.r)hitEnemy(o,b.dmg*.7,{proc:b.proc,kx:o.x-b.x,ky:o.y-b.y})}
        if(b.bounce>0){const n=nearest(b,320,b.hit);if(n){b.bounce--;const sp=Math.hypot(b.vx,b.vy),a=Math.atan2(n.y-b.y,n.x-b.x);b.vx=Math.cos(a)*sp;b.vy=Math.sin(a)*sp;b.a=a;b.life=Math.max(b.life,.5);break}}
        if(b.pierce>0){b.pierce--;b.dmg*=.85}else{b.dead=true}
        break;
      }
    }
  }
  for(const b of EB){
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;b.t+=dt;
    if(b.life<=0||b.x<-30||b.x>W+30||b.y<-30||b.y>H+30){b.dead=true;continue}
    if(Math.hypot(b.x-P.x,b.y-P.y)<b.r+9){if(P.inv<=0&&P.dashing<=0){b.dead=true;hurt(b.dmg)}}
  }
}
function updOrbs(dt){
  const s=G.st,R=G.run,mr=95*s.magnet;
  for(const o of OR){
    o.t+=dt;const d=Math.hypot(P.x-o.x,P.y-o.y)||1;
    if(B.cleared||(d<mr&&o.t>.25)||o.pull){o.pull=true;const sp=Math.min(900,300+o.t*500);o.vx=(P.x-o.x)/d*sp;o.vy=(P.y-o.y)/d*sp}
    else{o.vx*=Math.pow(.02,dt);o.vy*=Math.pow(.02,dt)}
    o.x=clamp(o.x+o.vx*dt,12,W-12);o.y=clamp(o.y+o.vy*dt,12,H-12);
    if(d<22){o.dead=true;
      if(o.kind==='xp'){gainXp(o.v);AU.sfx('xp')}
      else if(o.kind==='gold'){const g=Math.max(1,Math.round(o.v*s.goldMul));R.gold+=g;R.earned+=g;AU.sfx('gold')}
      else{const h=heal(o.v);if(h)addText(P.x,P.y-34,'+'+h,'heal');AU.sfx('heal')}}
  }
}
function compact(a){let j=0;for(let i=0;i<a.length;i++)if(!a[i].dead)a[j++]=a[i];a.length=j}
function updBattle(dt){
  if(B.hitstop>0){B.hitstop-=dt;dt*=.08}
  if(G.over){B.deathT+=dt;dt*=.3;if(B.deathT>1.5&&!B.done){B.done=true;endRun(false)}}
  B.time+=dt;G.run.time+=dt;if(B.bannerT>0)B.bannerT-=dt;
  for(const t of B.timers){t.t-=dt;if(t.t<=0){t.dead=true;t.fn()}}compact(B.timers);
  if(!G.over)updPlayer(dt);
  for(const sp of SP){sp.T-=dt;if(sp.T<=0){sp.dead=true;mkEnemy(sp.t,sp.x,sp.y,sp.elite);puff(sp.x,sp.y,'#fff',6,120,5)}}compact(SP);
  for(let i=0,n=E.length;i<n;i++)if(!E[i].dead)updEnemy(E[i],dt);
  for(let i=0;i<E.length;i++){const a=E[i];if(a.dead||a.boss)continue;for(let j=i+1;j<E.length;j++){const b=E[j];if(b.dead||b.boss)continue;
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.01,o=a.r+b.r-d;if(o>0){const k=o/d*.5;a.x-=dx*k;a.y-=dy*k;b.x+=dx*k;b.y+=dy*k}}}
  updBullets(dt);updOrbs(dt);
  for(const p of PT){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.92;p.vy*=.92;if(p.t>=p.d)p.dead=true}
  for(const t of TX){t.a+=dt;t.y-=40*dt;if(t.a>.7)t.dead=true}
  for(const f of FX){f.t+=dt;if(f.t>=f.d)f.dead=true}
  compact(E);compact(PB);compact(EB);compact(OR);compact(PT);compact(TX);compact(FX);
  if(shakeV>0)shakeV=Math.max(0,shakeV-dt*40);if(hurtFlash>0)hurtFlash-=dt;
  if(G.over)return;
  if(!B.cleared){
    B.wt+=dt;const alive=E.length+SP.length;
    if(B.wi<B.waves.length&&((alive===0&&B.wt>.5)||(B.wt>15&&B.type!=='boss'))){spawnWave(B.waves[B.wi++]);B.wt=0;if(B.wi>1)banner(B.wi===B.waves.length?'마지막 무리!':'다음 무리!',1)}
    else if(B.wi>=B.waves.length&&alive===0){B.cleared=true;B.clearT=0;EB.length=0;banner(B.type==='boss'?'보스 격파!':'클리어!',1.6);AU.sfx('clear');AU.music('calm')}
  }else{B.clearT+=dt;if(B.clearT>1.7&&!B.done&&!OR.length){B.done=true;afterBattle()}else if(B.clearT>3.2&&!B.done){B.done=true;afterBattle()}}
  if(G.pendingLv>0&&!G.ui&&!B.cleared)drainLv(()=>{});
}
