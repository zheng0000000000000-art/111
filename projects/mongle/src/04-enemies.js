// ───────── enemy AI + boss patterns ─────────
function shootE(x,y,a,sp,dmg,r=7,col='#ff7aa8'){if(EB.length<420)EB.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,r,dmg:dmg*.9,life:7,t:0,col})}
function ringB(e,n,sp,off=0,col){for(let i=0;i<n;i++)shootE(e.x,e.y,off+i/n*TAU,sp,e.dmg,7,col)}
function fanB(e,n,gap,sp,col){const a=Math.atan2(P.y-e.y,P.x-e.x);for(let i=0;i<n;i++)shootE(e.x,e.y,a+(i-(n-1)/2)*gap,sp,e.dmg,7,col)}
function mv(e,x,y,sp,dt){e.x+=x*sp*dt;e.y+=y*sp*dt}

const AI={
  chase(e,dt,ux,uy,d,sp){mv(e,ux,uy,sp,dt)},
  bunny(e,dt,ux,uy,d,sp){const hop=Math.max(0,Math.sin(e.t*7+e.ph));e.hopv=hop;mv(e,ux,uy,sp*hop*1.7,dt)},
  mosq(e,dt,ux,uy,d,sp){const w=Math.sin(e.t*5+e.ph)*.9;mv(e,ux-uy*w,uy+ux*w,sp,dt)},
  pillow(e,dt,ux,uy,d,sp){
    e.st-=dt;
    if(e.state==='walk'){mv(e,ux,uy,sp,dt);if(d<310&&e.st<=0){e.state='wind';e.st=.7;e.ax=ux;e.ay=uy;FX.push({k:'tline',x:e.x,y:e.y,a:Math.atan2(uy,ux),len:330,w:e.r*1.6,t:0,d:.7})}}
    else if(e.state==='wind'){if(e.st<=0){e.state='dash';e.st=.48}}
    else{mv(e,e.ax,e.ay,650*e.sm,dt);if(e.st<=0){e.state='walk';e.st=1.5}}
  },
  sock(e,dt,ux,uy,d,sp){
    const dir=d>340?1:d<250?-1:0;mv(e,ux*dir-uy*e.side*.55,uy*dir+ux*e.side*.55,sp,dt);
    if(e.x<40||e.x>W-40||e.y<40||e.y>H-40)e.side*=-1;
    if(e.cast>0){e.cast-=dt;if(e.cast<=0){if(e.type==='eye')fanB(e,3,.24,210,'#b79cff');else shootE(e.x,e.y,Math.atan2(P.y-e.y,P.x-e.x),230,e.dmg)}}
    else{e.st-=dt;if(e.st<=0&&d<560){e.st=e.cd;e.cast=.4}}
  },
  alarm(e,dt,ux,uy,d,sp){
    e.st-=dt;
    if(e.state==='walk'){mv(e,ux,uy,sp,dt);if(e.st<=0&&d<480){e.state='ring';e.st=.75;AU.sfx('ring')}}
    else if(e.st<=0){ringB(e,10,150,rnd(TAU),'#ffd35a');e.state='walk';e.st=3.2}
  },
  boss(e,dt,ux,uy,d,sp){
    e.pt+=dt;
    for(let i=0;i<e.q.length;i++)if(e.q[i].t<=e.pt){const f=e.q[i].fn;e.q.splice(i,1);i--;f();if(e.dead)return}
    if(!e.ph2&&e.hp<e.maxHp*.5){e.ph2=true;banner('화가 났다!',1.2);shake(16);AU.sfx('boss');puff(e.x,e.y,'#ff5a7a',20,300,7)}
    if(e.pt>=e.pend&&!e.q.length){
      const pats=BOSS[e.type];let p;do{p=pick(pats)}while(p===e.last&&pats.length>1);
      e.last=p;e.pt=0;e.mv='chase';e.pend=p(e)+(e.ph2?.45:.9);
    }
    if(e.mv==='chase')mv(e,ux,uy,sp,dt);
    else if(e.mv==='center'){const cx=W/2-e.x,cy=H/2-e.y,l=Math.hypot(cx,cy);if(l>6)mv(e,cx/l,cy/l,Math.min(260,l*3),dt)}
    else if(e.mv==='dash')mv(e,e.ax,e.ay,e.dspd,dt);
    else if(e.mv==='jump'){e.jt+=dt;const k=Math.min(1,e.jt/e.jd);e.x=lerp(e.jx0,e.jx1,k);e.y=lerp(e.jy0,e.jy1,k);e.z=Math.sin(k*Math.PI)*170}
    if(e.beam){const b=e.beam;
      if(b.warm>0)b.warm-=dt;
      else{b.a+=b.dir*b.spd*dt;
        for(let k=0;k<b.n;k++){const a=b.a+k*TAU/b.n,px=P.x-e.x,py=P.y-e.y,along=px*Math.cos(a)+py*Math.sin(a),perp=Math.abs(-px*Math.sin(a)+py*Math.cos(a));
          if(along>e.r*.5&&along<900&&perp<17)hurt(e.dmg*1.1)}}}
  }
};
AI.eye=AI.sock;

function at(e,t,fn){e.q.push({t:e.pt+t,fn})}
function summonNear(e,types){for(const t of types){const a=rnd(TAU),r=rnd(110,190);SP.push({t,x:clamp(e.x+Math.cos(a)*r,60,W-60),y:clamp(e.y+Math.sin(a)*r,60,H-60),T:.8})}}
const PAT={
  slam(e,n){const gap=1.3;
    for(let i=0;i<n;i++){
      at(e,i*gap,()=>{const tx=clamp(P.x,80,W-80),ty=clamp(P.y,80,H-80);e.mv='jump';e.jt=0;e.jd=.85;e.jx0=e.x;e.jy0=e.y;e.jx1=tx;e.jy1=ty;e.noHit=true;
        FX.push({k:'tele',x:tx,y:ty,r:145,t:0,d:.85})});
      at(e,i*gap+.87,()=>{e.mv='still';e.z=0;e.noHit=false;shake(15);AU.sfx('boom');FX.push({k:'ring',x:e.x,y:e.y,r:145,t:0,d:.35,col:'#ff7aa8'});
        if(dist(P,e)<145+8)hurt(e.dmg*1.4);ringB(e,e.ph2?18:12,165,rnd(TAU))});
    }return n*gap+.3},
  summon(e,types){if(E.length>9)return PAT.burst(e,2,12);e.mv='still';at(e,.35,()=>{summonNear(e,types);AU.sfx('warn')});return 1.3},
  charge(e,n){const gap=1.45;
    for(let i=0;i<n;i++){
      at(e,i*gap,()=>{e.mv='still';const a=Math.atan2(P.y-e.y,P.x-e.x);e.ax=Math.cos(a);e.ay=Math.sin(a);FX.push({k:'tline',x:e.x,y:e.y,a,len:560,w:e.r*1.9,t:0,d:.7});AU.sfx('warn')});
      at(e,i*gap+.7,()=>{e.mv='dash';e.dspd=780});
      at(e,i*gap+1.25,()=>{e.mv='still';ringB(e,e.ph2?12:8,150,rnd(TAU))});
    }return n*gap+.2},
  burst(e,n,cnt){for(let i=0;i<n;i++)at(e,.3+i*.6,()=>{ringB(e,cnt,150+i*12,i*.21+rnd(.2),'#ffd35a');AU.sfx('ring')});return .3+n*.6},
  fan(e,n,cnt){for(let i=0;i<n;i++)at(e,.3+i*.48,()=>fanB(e,cnt,.19,235,'#b79cff'));return .3+n*.48},
  spiral(e,dur,arms){e.mv='center';let a=rnd(TAU);const dir=pick([-1,1]);
    for(let t=.6;t<dur;t+=.1)at(e,t,()=>{a+=.27*dir;for(let k=0;k<arms;k++)shootE(e.x,e.y,a+k*TAU/arms,165,e.dmg,7,'#ff9d8a')});return dur+.2},
  beams(e,dur,n){e.mv='center';
    at(e,.5,()=>{e.beam={n,a:rnd(TAU),warm:1.1,dir:pick([-1,1]),spd:e.ph2?.72:.55};AU.sfx('warn')});
    for(let t=2.4;t<dur;t+=1.7)at(e,t,()=>ringB(e,e.ph2?12:8,130,rnd(TAU),'#ffd35a'));
    at(e,dur,()=>{e.beam=null});return dur+.2},
  rest(e,t){e.mv='chase';return t}
};
const BOSS={
  boss1:[e=>PAT.slam(e,e.ph2?3:2),e=>PAT.summon(e,e.ph2?['bunny','bunny','bunny','mosq','mosq']:['bunny','bunny','bunny']),e=>PAT.charge(e,e.ph2?3:2),e=>PAT.burst(e,e.ph2?3:2,12)],
  boss2:[e=>PAT.beams(e,6.5,e.ph2?4:2),e=>PAT.burst(e,e.ph2?4:3,16),e=>PAT.fan(e,4,e.ph2?7:5),e=>PAT.summon(e,e.ph2?['alarm','alarm','sock']:['alarm','sock']),e=>PAT.spiral(e,3,2)],
  boss3:[e=>PAT.spiral(e,4.2,e.ph2?4:3),e=>PAT.slam(e,3),e=>PAT.fan(e,5,e.ph2?9:7),e=>PAT.burst(e,4,e.ph2?22:18),e=>PAT.summon(e,['alarm','eye','mosq','mosq']),e=>PAT.charge(e,e.ph2?3:2),e=>PAT.beams(e,5,e.ph2?3:2)]
};

function updEnemy(e,dt){
  e.t+=dt;if(e.flash>0)e.flash-=dt;if(e.orbCd>0)e.orbCd-=dt;
  if(e.burnT>0){e.burnT-=dt;e.burnTick-=dt;if(e.burnTick<=0){e.burnTick=.5;hitEnemy(e,e.burnDps*.5,{nocrit:true,col:'burn'});if(e.dead)return}}else e.burnDps=0;
  if(e.slowT>0)e.slowT-=dt;e.sm=e.slowT>0?1-e.slow:1;
  e.x+=e.kx*dt;e.y+=e.ky*dt;const f=Math.pow(.004,dt);e.kx*=f;e.ky*=f;
  if(e.stun>0)e.stun-=dt;
  else{
    const dx=P.x-e.x,dy=P.y-e.y,d=Math.hypot(dx,dy)||1;
    AI[e.ai](e,dt,dx/d,dy/d,d,e.spd*e.sm);if(e.dead)return;
    if(e.elite==='volley'){e.mt-=dt;if(e.mt<=0){e.mt=2.6;ringB(e,8,140,rnd(TAU),'#ffd35a')}}
    if(e.elite==='regen')e.hp=Math.min(e.maxHp,e.hp+e.maxHp*.015*dt);
    if(!e.noHit&&d<e.r+11)hurt(e.dmg);
  }
  e.x=clamp(e.x,e.r,W-e.r);e.y=clamp(e.y,e.r,H-e.r);
}
