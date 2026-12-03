// ───────── rendering: everything is drawn in code ─────────
let floorImg=null,FL=false,vw=0,vh=0,scale=1,dpr=1;
const cam={x:0,y:0};
const c=col=>FL?'#fff':col;
function resize(){
  dpr=Math.min(2,window.devicePixelRatio||1);const w=cv.clientWidth,h=cv.clientHeight;
  cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
  scale=Math.sqrt(w*h)/800;vw=w/scale;vh=h/scale;
}
addEventListener('resize',resize);
function blob(x,y,rx,ry,fill,lw=3){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fillStyle=fill;ctx.fill();if(lw){ctx.lineWidth=lw;ctx.strokeStyle=INK;ctx.stroke()}}
function rrect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function fluffy(x,y,r,fill,n=9){
  const p=()=>{ctx.beginPath();for(let i=0;i<n;i++){const a=i/n*TAU;ctx.moveTo(x+Math.cos(a)*r*.6+r*.48,y+Math.sin(a)*r*.6);ctx.arc(x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6,r*.48,0,TAU)}ctx.moveTo(x+r*.7,y);ctx.arc(x,y,r*.7,0,TAU)};
  p();ctx.lineWidth=6;ctx.strokeStyle=INK;ctx.stroke();p();ctx.fillStyle=fill;ctx.fill();
}
function eyes(x,y,s,gap,angry,blink){
  for(const k of[-1,1]){
    ctx.fillStyle=INK;ctx.beginPath();ctx.ellipse(x+k*gap,y,s*.6,blink?s*.14:s,0,0,TAU);ctx.fill();
    if(!blink){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x+k*gap-s*.15,y-s*.35,s*.3,0,TAU);ctx.fill()}
    if(angry){ctx.strokeStyle=INK;ctx.lineWidth=Math.max(2,s*.5);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x+k*(gap-s),y-s*1.1);ctx.lineTo(x+k*(gap+s),y-s*1.9);ctx.stroke()}
  }
}
function blush(x,y,gap,s){ctx.fillStyle='rgba(255,110,150,.55)';for(const k of[-1,1]){ctx.beginPath();ctx.ellipse(x+k*gap,y,s,s*.6,0,0,TAU);ctx.fill()}}
function crown(x,y,s){ctx.beginPath();ctx.moveTo(x-s,y);ctx.lineTo(x-s,y-s*.9);ctx.lineTo(x-s*.5,y-s*.4);ctx.lineTo(x,y-s*1.1);ctx.lineTo(x+s*.5,y-s*.4);ctx.lineTo(x+s,y-s*.9);ctx.lineTo(x+s,y);ctx.closePath();
  ctx.fillStyle=c('#ffd35a');ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.lineJoin='round';ctx.stroke()}
function star(x,y,r,fill,rot=0){ctx.beginPath();for(let i=0;i<10;i++){const a=rot+i/10*TAU-Math.PI/2,q=i%2?r*.5:r;ctx.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=2.5;ctx.strokeStyle=INK;ctx.lineJoin='round';ctx.stroke()}

// hooded chibi with animal ears and soft cheeks
function drawChibi(ch,t,moving,face=1,kick=0){
  const bob=moving?Math.sin(t*14)*2:Math.sin(t*3)*1,sq=1+(moving?Math.sin(t*14)*.05:Math.sin(t*3)*.025),hy=-10+bob;
  for(const k of[-1,1])blob(k*6,15+(moving?Math.sin(t*14+k)*2.5:0),5,3.5,c(ch.col2),2.5);
  blob(0,7,10.5,10,c(ch.col2));
  blob(face*9+face*kick*40,6,4,4,c('#fff7ee'),2.5);
  ctx.save();ctx.translate(0,hy);
  for(const k of[-1,1]){ctx.save();
    if(ch.ear==='bunny'){ctx.translate(k*8,-12);ctx.rotate(k*.22+Math.sin(t*3+k)*.06);blob(0,-12,5,13,c(ch.col));blob(0,-11,2.2,8,c('#fff0f5'),0)}
    else if(ch.ear==='cat'){ctx.translate(k*11,-10);ctx.beginPath();ctx.moveTo(-7,2);ctx.lineTo(k*3,-13);ctx.lineTo(7,2);ctx.closePath();ctx.fillStyle=c(ch.col);ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.lineJoin='round';ctx.stroke()}
    else{ctx.translate(k*12,-11);blob(0,0,6,6,c(ch.col));blob(0,0,2.6,2.6,c('#fff0f5'),0)}
    ctx.restore()}
  blob(0,0,18.5/sq,15.5*sq,c(ch.col));
  blob(face*1.5,2,14,10.5,c('#fff3e4'),0);
  const blink=(t%3.4)<.12;eyes(face*2.5,1.5,3.6,6.2,false,blink);blush(face*2.5,6.5,10.5,3.2);
  ctx.strokeStyle=INK;ctx.lineWidth=1.8;ctx.lineCap='round';ctx.beginPath();ctx.arc(face*2.5-1.6,6.6,1.6,0,Math.PI);ctx.arc(face*2.5+1.6,6.6,1.6,0,Math.PI);ctx.stroke();
  ctx.restore();
}

const DRAW={
  bunny(e){const y=-(e.hopv||0)*9,r=e.r;
    for(const k of[-1,1]){ctx.save();ctx.translate(k*r*.42,y-r*.75);ctx.rotate(k*.3+Math.sin(e.t*7)*.1);blob(0,-r*.55,r*.23,r*.6,c('#cbc3dc'));ctx.restore()}
    fluffy(0,y,r,c('#e2dcee'));eyes(0,y-1,r*.17,r*.34,true)},
  mosq(e){const r=e.r,f=Math.sin(e.t*40)*.5;
    ctx.globalAlpha=.75;for(const k of[-1,1]){ctx.save();ctx.translate(k*r*.5,-r*.7);ctx.rotate(k*(.6+f));blob(0,-r*.5,r*.4,r*.9,'#fff',2);ctx.restore()}ctx.globalAlpha=1;
    blob(0,0,r,r*.85,c('#9a86c9'));ctx.strokeStyle=INK;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(0,r*.5);ctx.lineTo(0,r*1.5);ctx.stroke();eyes(0,-1,r*.2,r*.4,true)},
  pillow(e){const r=e.r,w=e.state==='wind';if(w)ctx.translate(rnd(-2,2),rnd(-2,2));
    rrect(-r*1.1,-r*.8,r*2.2,r*1.6,r*.45);ctx.fillStyle=c(w?'#ffc4cf':'#fff0f4');ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.stroke();
    ctx.strokeStyle=c('#ffb3cf');ctx.lineWidth=4;for(const k of[-.55,.55]){ctx.beginPath();ctx.moveTo(k*r*1.4,-r*.62);ctx.lineTo(k*r*1.4,r*.62);ctx.stroke()}
    eyes(0,-r*.05,r*.14,r*.34,true);ctx.strokeStyle=INK;ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,r*.42,r*.16,Math.PI,0);ctx.stroke()},
  sock(e){const r=e.r,b=Math.sin(e.t*4)*2;ctx.translate(0,b);
    ctx.beginPath();ctx.arc(0,-r*.2,r,Math.PI,0);ctx.lineTo(r,r*.8);for(let i=0;i<4;i++)ctx.quadraticCurveTo(r-(i+.5)*r*.5,r*(i%2?.75:1.25),r-(i+1)*r*.5,r*.8);ctx.closePath();
    ctx.fillStyle=c('#f6f3ff');ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.lineJoin='round';ctx.stroke();
    ctx.strokeStyle=c('#ff7aa8');ctx.lineWidth=3.5;ctx.beginPath();ctx.arc(0,-r*.2,r*.72,Math.PI*1.15,Math.PI*1.85);ctx.stroke();
    eyes(0,-r*.1,r*.17,r*.36);if(e.cast>0)blob(0,r*.38,r*.2,r*.24,INK,0)},
  alarm(e){const r=e.r,ring=e.state==='ring';if(ring)ctx.translate(rnd(-3,3),rnd(-2,2));
    for(const k of[-1,1]){blob(k*r*.62,-r*.86,r*.36,r*.3,c('#ffd35a'));blob(k*r*.45,r*.95,r*.2,r*.14,INK,0)}
    blob(0,0,r,r,c(ring?'#ff7a6a':'#ff9d8a'));blob(0,0,r*.72,r*.72,c('#fff7ee'),2);
    eyes(0,-r*.12,r*.13,r*.3,true);ctx.strokeStyle=INK;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(0,r*.25);ctx.lineTo(Math.cos(e.t*3)*r*.3,r*.25+Math.sin(e.t*3)*r*.3);ctx.stroke()},
  quilt(e){const r=e.r;ctx.rotate(Math.sin(e.t*3)*.15);ctx.beginPath();for(let i=0;i<16;i++){const a=i/16*TAU,q=i%2?r*.72:r*1.12;ctx.lineTo(Math.cos(a)*q,Math.sin(a)*q)}ctx.closePath();
    ctx.fillStyle=c(e.type==='mini'?'#bfe3ff':'#8fd3c0');ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.lineJoin='round';ctx.stroke();
    ctx.setLineDash([3,3]);ctx.lineWidth=1.5;ctx.strokeStyle='rgba(51,40,79,.5)';ctx.beginPath();ctx.moveTo(-r*.6,0);ctx.lineTo(r*.6,0);ctx.moveTo(0,-r*.6);ctx.lineTo(0,r*.6);ctx.stroke();ctx.setLineDash([]);
    ctx.rotate(-Math.sin(e.t*3)*.15);eyes(0,-1,r*.16,r*.32,true)},
  eye(e){const r=e.r,f=Math.sin(e.t*12)*.4,a=Math.atan2(P?P.y-e.y:0,P?P.x-e.x:1);
    for(const k of[-1,1]){ctx.save();ctx.scale(k,1);ctx.rotate(-.3+f);ctx.beginPath();ctx.moveTo(r*.7,0);ctx.lineTo(r*2,-r*.7);ctx.lineTo(r*1.7,-r*.1);ctx.lineTo(r*2,r*.3);ctx.closePath();ctx.fillStyle=c('#5d4a94');ctx.fill();ctx.lineWidth=2.5;ctx.strokeStyle=INK;ctx.lineJoin='round';ctx.stroke();ctx.restore()}
    blob(0,0,r,r,c('#fff'));blob(Math.cos(a)*r*.3,Math.sin(a)*r*.3,r*.52,r*.52,c(e.cast>0?'#ff5a7a':'#b79cff'),2);blob(Math.cos(a)*r*.38,Math.sin(a)*r*.38,r*.22,r*.22,INK,0)},
  boss1(e){DRAW.bunny(e);crown(0,-e.r*1.05-(e.hopv||0)*9,e.r*.34);blush(0,e.r*.2-(e.hopv||0)*9,e.r*.52,e.r*.13)},
  boss2(e){const r=e.r;rrect(-r*.75,-r*1.25,r*1.5,r*2.4,r*.3);ctx.fillStyle=c('#b98558');ctx.fill();ctx.lineWidth=4;ctx.strokeStyle=INK;ctx.stroke();
    rrect(-r*.42,r*.15,r*.84,r*.85,r*.12);ctx.fillStyle=c('#7a5236');ctx.fill();ctx.lineWidth=3;ctx.stroke();
    const sw=Math.sin(e.t*3)*.5;ctx.save();ctx.translate(0,r*.2);ctx.rotate(sw);ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,r*.5);ctx.stroke();blob(0,r*.55,r*.14,r*.14,c('#ffd35a'),2.5);ctx.restore();
    blob(0,-r*.55,r*.58,r*.58,c('#fff7ee'));eyes(0,-r*.62,r*.09,r*.24,true);
    ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,-r*.4);ctx.lineTo(Math.cos(e.t*2)*r*.3,-r*.4+Math.sin(e.t*2)*r*.3);ctx.moveTo(0,-r*.4);ctx.lineTo(Math.cos(e.t*.5)*r*.2,-r*.4+Math.sin(e.t*.5)*r*.2);ctx.stroke();
    crown(0,-r*1.25,r*.32)},
  boss3(e){const r=e.r;ctx.translate(rnd(-1,1)*(e.ph2?2:0),0);
    for(const k of[-1,1]){blob(k*r*.62,-r*.88,r*.4,r*.32,c('#ffd35a'),4);blob(k*r*.45,r*.98,r*.2,r*.13,INK,0)}
    blob(0,0,r,r,c(e.ph2?'#ff5a7a':'#ff8f7a'),4);blob(0,0,r*.74,r*.74,c('#fff7ee'),3);
    eyes(0,-r*.15,r*.12,r*.3,true);blush(0,r*.08,r*.5,r*.1);
    ctx.strokeStyle=INK;ctx.lineWidth=3.5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-r*.2,r*.42);ctx.quadraticCurveTo(0,r*.28,r*.2,r*.42);ctx.stroke();
    crown(0,-r*1.02,r*.36)}
};
DRAW.mini=DRAW.quilt;

function mkFloor(z){
  const f=document.createElement('canvas');f.width=W;f.height=H;const g=f.getContext('2d');
  if(z===0){g.fillStyle='#c6ebcd';g.fillRect(0,0,W,H);
    for(let y=0;y<H;y+=100)for(let x=0;x<W;x+=100)if((x/100+y/100)%2){g.fillStyle='#b7e3c2';g.fillRect(x,y,100,100)}
    g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=2.5;g.setLineDash([9,9]);for(let x=100;x<W;x+=100){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}for(let y=100;y<H;y+=100){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}g.setLineDash([]);
    for(let i=0;i<34;i++){const x=rnd(30,W-30),y=rnd(30,H-30),col=pick(['#fff','#ffd9e6','#fff3b0']);for(let k=0;k<5;k++){g.beginPath();g.arc(x+Math.cos(k/5*TAU)*5,y+Math.sin(k/5*TAU)*5,3.6,0,TAU);g.fillStyle=col;g.fill()}g.beginPath();g.arc(x,y,2.6,0,TAU);g.fillStyle='#ffc94a';g.fill()}
  }else if(z===1){g.fillStyle='#ecd2a9';g.fillRect(0,0,W,H);g.strokeStyle='rgba(120,84,50,.35)';g.lineWidth=2;
    for(let y=0;y<H;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();for(let x=(y/64%2)*90;x<W;x+=180){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+64);g.stroke()}}
    for(let i=0;i<9;i++){const x=rnd(60,W-60),y=rnd(60,H-60),r=rnd(22,48);g.strokeStyle='rgba(120,84,50,.28)';g.lineWidth=7;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();
      for(let k=0;k<8;k++){const a=k/8*TAU;g.beginPath();g.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);g.lineTo(x+Math.cos(a)*(r+10),y+Math.sin(a)*(r+10));g.stroke()}}
  }else{g.fillStyle='#55468a';g.fillRect(0,0,W,H);g.strokeStyle='rgba(183,156,255,.22)';g.lineWidth=2;
    for(let i=-H;i<W;i+=90){g.beginPath();g.moveTo(i,0);g.lineTo(i+H,H);g.stroke();g.beginPath();g.moveTo(i+H,0);g.lineTo(i,H);g.stroke()}
    for(let i=0;i<70;i++){g.fillStyle=pick(['rgba(255,211,90,.7)','rgba(255,255,255,.5)']);g.beginPath();g.arc(rnd(W),rnd(H),rnd(1.5,3.5),0,TAU);g.fill()}
    for(let i=0;i<5;i++){g.fillStyle='rgba(36,28,68,.25)';g.beginPath();g.ellipse(rnd(100,W-100),rnd(100,H-100),rnd(60,120),rnd(30,60),0,0,TAU);g.fill()}
  }
  g.lineWidth=14;g.strokeStyle=INK;g.strokeRect(7,7,W-14,H-14);g.lineWidth=4;g.strokeStyle='rgba(255,255,255,.55)';g.strokeRect(17,17,W-34,H-34);
  return f;
}

const TXC={dmg:'#fff',crit:'#ffd35a',burn:'#ffa25a',shock:'#9fe8ff',hurt:'#ff5a7a',heal:'#8dffb5'};
function drawBattle(){
  const R=G.run,ch=CHARS[R.char],s=G.st,cw=cv.width,chh=cv.height;
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=ZONES[R.zone].out;ctx.fillRect(0,0,cw,chh);
  const M=50;
  cam.x=vw>=W+M*2?(W-vw)/2:clamp(P.x-vw/2,-M,W+M-vw);cam.y=vh>=H+M*2?(H-vh)/2:clamp(P.y-vh/2,-M,H+M-vh);
  const sx=rnd(-1,1)*shakeV,sy=rnd(-1,1)*shakeV,k=scale*dpr;
  ctx.setTransform(k,0,0,k,(-cam.x+sx)*k,(-cam.y+sy)*k);
  ctx.drawImage(floorImg,0,0);
  // ground telegraphs
  for(const f of FX){const p=f.t/f.d;
    if(f.k==='tele'){ctx.fillStyle=`rgba(255,90,122,${.15+.2*p})`;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,TAU);ctx.fill();ctx.strokeStyle='#ff5a7a';ctx.lineWidth=3;ctx.stroke();ctx.beginPath();ctx.arc(f.x,f.y,f.r*p,0,TAU);ctx.stroke()}
    else if(f.k==='tline'){ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.a);ctx.fillStyle=`rgba(255,90,122,${.14+.22*p})`;ctx.fillRect(0,-f.w/2,f.len,f.w);ctx.fillStyle='rgba(255,90,122,.5)';ctx.fillRect(0,-f.w/2,f.len*p,f.w);ctx.restore()}
  }
  for(const sp of SP){const p=1-sp.T/.85,r=EN[sp.t].r*(sp.elite?1.4:1)+6;ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.setLineDash([6,6]);ctx.beginPath();ctx.arc(sp.x,sp.y,r,G.time*3,G.time*3+TAU);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='rgba(51,40,79,.3)';ctx.beginPath();ctx.arc(sp.x,sp.y,r*clamp(p,0,1),0,TAU);ctx.fill()}
  // pickups
  for(const o of OR){const b=Math.sin(o.t*8)*2;
    if(o.kind==='xp')star(o.x,o.y+b,o.v>1?9:6.5,o.v>1?'#b79cff':'#7fe8ff',o.t*3);
    else if(o.kind==='gold'){blob(o.x,o.y+b,6.5,6.5,'#ffd35a',2.5);ctx.fillStyle='#fff';ctx.fillRect(o.x-2,o.y+b-3,2,3)}
    else{ctx.fillStyle='#ff5a8a';ctx.strokeStyle=INK;ctx.lineWidth=2.5;ctx.beginPath();const x=o.x,y=o.y+b;ctx.moveTo(x,y+8);ctx.bezierCurveTo(x-14,y-2,x-6,y-12,x,y-4);ctx.bezierCurveTo(x+6,y-12,x+14,y-2,x,y+8);ctx.fill();ctx.stroke()}}
  // shadows
  ctx.fillStyle='rgba(51,40,79,.22)';
  for(const e of E){ctx.beginPath();ctx.ellipse(e.x,e.y+e.r*.85,e.r*.85*(1-e.z/400),e.r*.3,0,0,TAU);ctx.fill()}
  if(!G.over||B.deathT<.2){ctx.beginPath();ctx.ellipse(P.x,P.y+19,15,5,0,0,TAU);ctx.fill()}
  // boss beams (under bodies)
  const bo=B.boss;
  if(bo&&bo.beam){const b=bo.beam;for(let i=0;i<b.n;i++){const a=b.a+i*TAU/b.n;ctx.save();ctx.translate(bo.x,bo.y);ctx.rotate(a);
    if(b.warm>0){ctx.strokeStyle='rgba(255,90,122,.8)';ctx.lineWidth=3;ctx.setLineDash([10,10]);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(900,0);ctx.stroke();ctx.setLineDash([])}
    else{ctx.fillStyle='rgba(255,122,168,.45)';ctx.fillRect(0,-17,900,34);ctx.fillStyle='#fff3b0';ctx.fillRect(0,-7-Math.sin(G.time*30)*2,900,14+Math.sin(G.time*30)*4)}
    ctx.restore()}}
  // bodies sorted by depth
  const list=E.slice();if(!G.over||B.deathT<.2)list.push(P);list.sort((a,b)=>a.y-b.y);
  for(const e of list){
    ctx.save();
    if(e===P){ctx.translate(P.x,P.y);if(P.inv>0&&Math.floor(G.time*20)%2)ctx.globalAlpha=.45;
      if(P.dashing>0)ctx.scale(1.15,.85);drawChibi(ch,P.t,P.moving,P.face,P.kick>0?P.kick:0);ctx.globalAlpha=1;
      if(P.shield>0){ctx.strokeStyle='rgba(191,230,255,.9)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-2,27,0,TAU);ctx.stroke();ctx.fillStyle='rgba(191,230,255,.2)';ctx.fill()}
    }else{
      ctx.translate(e.x,e.y-e.z);
      if(e.elite){ctx.strokeStyle='#ffd35a';ctx.lineWidth=4;ctx.setLineDash([8,6]);ctx.beginPath();ctx.arc(0,0,e.r+9,G.time*2,G.time*2+TAU);ctx.stroke();ctx.setLineDash([])}
      if(e.stun>0)ctx.rotate(Math.sin(G.time*20)*.12);
      FL=e.flash>0;ctx.save();(DRAW[e.type]||DRAW.bunny)(e);ctx.restore();FL=false;
      if(e.burnT>0){ctx.fillStyle='#ffa25a';ctx.beginPath();ctx.arc(rnd(-e.r,e.r)*.6,-e.r-rnd(4),3.5,0,TAU);ctx.fill()}
      if(e.slowT>0){ctx.strokeStyle='rgba(159,232,255,.9)';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,0,e.r+3,0,TAU);ctx.stroke()}
      if(!e.boss&&e.hp<e.maxHp){const w=e.r*1.6;ctx.fillStyle=INK;ctx.fillRect(-w/2-2,-e.r-17,w+4,8);ctx.fillStyle=e.elite?'#ffd35a':'#ff7aa8';ctx.fillRect(-w/2,-e.r-15,w*clamp(e.hp/e.maxHp,0,1),4)}
    }
    ctx.restore();
  }
  // orbiting stars + familiar
  if(!G.over){
    for(let i=0;i<s.orbit;i++){const a=P.t*2.8+i*TAU/s.orbit;star(P.x+Math.cos(a)*72,P.y+Math.sin(a)*72,11,'#ffd35a',P.t*4)}
    if(s.fam){const fx=P.x-26*P.face,fy=P.y-36+Math.sin(P.t*4)*3;ctx.save();ctx.translate(fx,fy);fluffy(0,0,9,'#fff',6);eyes(0,0,1.8,3.5);ctx.restore()}
  }
  // bullets
  for(const b of PB){ctx.save();ctx.translate(b.x,b.y);
    if(b.kind==='dal'){ctx.rotate(b.a);ctx.fillStyle='#fff';ctx.strokeStyle=INK;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(b.r*2.6,0);ctx.lineTo(-b.r*1.6,-b.r);ctx.lineTo(-b.r*.6,0);ctx.lineTo(-b.r*1.6,b.r);ctx.closePath();ctx.fill();ctx.stroke()}
    else if(b.kind==='kong'){blob(0,0,b.r,b.r*.9,'#fff',2.5);blob(-b.r*.2,-b.r*.25,b.r*.3,b.r*.2,'#bfeccb',0)}
    else blob(0,0,b.r,b.r,b.kind==='fam'?'#d7f3ff':'#ffe3ee',2.5);
    ctx.restore()}
  for(const b of EB){const r=b.r+Math.sin(b.t*14)*.8;blob(b.x,b.y,r,r,b.col,3);ctx.fillStyle='rgba(255,255,255,.85)';ctx.beginPath();ctx.arc(b.x-r*.25,b.y-r*.25,r*.35,0,TAU);ctx.fill()}
  // particles, air fx
  for(const p of PT){ctx.globalAlpha=1-p.t/p.d;ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(p.x,p.y,p.r*(1-p.t/p.d*.5),0,TAU);ctx.fill()}ctx.globalAlpha=1;
  for(const f of FX){const p=f.t/f.d;
    if(f.k==='ring'){ctx.globalAlpha=1-p;ctx.strokeStyle=f.col;ctx.lineWidth=8*(1-p)+2;ctx.beginPath();ctx.arc(f.x,f.y,f.r*(.3+.7*p),0,TAU);ctx.stroke();ctx.globalAlpha=1}
    else if(f.k==='bolt'){ctx.globalAlpha=1-p;ctx.strokeStyle='#9fe8ff';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(f.x1,f.y1);const mx=(f.x1+f.x2)/2+rnd(-14,14),my=(f.y1+f.y2)/2+rnd(-14,14);ctx.lineTo(mx,my);ctx.lineTo(f.x2,f.y2);ctx.stroke();ctx.globalAlpha=1}
    else if(f.k==='strike'){ctx.globalAlpha=1-p;ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(f.x+60,f.y-260);ctx.lineTo(f.x,f.y);ctx.stroke();ctx.globalAlpha=1}
  }
  ctx.textAlign='center';ctx.lineJoin='round';
  for(const t of TX){const big=t.k==='crit';ctx.font=`${big?24:17}px Jua,sans-serif`;ctx.globalAlpha=clamp(1.6-t.a*2.3,0,1);ctx.lineWidth=4;ctx.strokeStyle=INK;ctx.strokeText(t.t,t.x,t.y);ctx.fillStyle=TXC[t.k]||'#fff';ctx.fillText(t.t,t.x,t.y)}
  ctx.globalAlpha=1;
  // screen space
  ctx.setTransform(dpr,0,0,dpr,0,0);const w=cv.clientWidth,h=cv.clientHeight;
  for(const e of E){const x=(e.x-cam.x)*scale,y=(e.y-cam.y)*scale;if(x<-10||x>w+10||y<-10||y>h+10){
    const px=clamp(x,16,w-16),py=clamp(y,70,h-16),a=Math.atan2(y-py,x-px);ctx.save();ctx.translate(px,py);ctx.rotate(a);ctx.fillStyle=e.boss||e.elite?'#ffd35a':'#ff7aa8';ctx.strokeStyle=INK;ctx.lineWidth=2.5;
    ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-6,-7);ctx.lineTo(-6,7);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}}
  if(bo){const bw=Math.min(460,w-40),x=(w-bw)/2,y=h-((IN.touch||w<700)?128:44);ctx.fillStyle=INK;rrect(x-4,y-4,bw+8,22,11);ctx.fill();
    ctx.fillStyle=bo.ph2?'#ff5a7a':'#b79cff';rrect(x,y,Math.max(14,bw*clamp(bo.hp/bo.maxHp,0,1)),14,7);ctx.fill();
    ctx.font='16px Jua,sans-serif';ctx.lineWidth=4;ctx.strokeStyle=INK;ctx.strokeText(EN[bo.type].name,w/2,y-10);ctx.fillStyle='#fff';ctx.fillText(EN[bo.type].name,w/2,y-10)}
  if(B.bannerT>0){const a=clamp(B.bannerT*3,0,1);ctx.globalAlpha=a;ctx.font=`${Math.min(46,w/9)}px Jua,sans-serif`;ctx.lineWidth=8;ctx.strokeStyle=INK;ctx.strokeText(B.banner,w/2,h*.3);ctx.fillStyle='#fff7ee';ctx.fillText(B.banner,w/2,h*.3);ctx.globalAlpha=1}
  if(hurtFlash>0){const g=ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*.3,w/2,h/2,Math.max(w,h)*.7);g.addColorStop(0,'rgba(255,90,122,0)');g.addColorStop(1,`rgba(255,90,122,${hurtFlash*1.4})`);ctx.fillStyle=g;ctx.fillRect(0,0,w,h)}
  if(R.hp>0&&R.hp<s.maxHp*.3){ctx.strokeStyle=`rgba(255,90,122,${.25+Math.sin(G.time*6)*.15})`;ctx.lineWidth=14;ctx.strokeRect(0,0,w,h)}
  const j=IN.joy;if(j&&IN.touch&&!G.ui){ctx.globalAlpha=.5;blob(j.ox,j.oy,46,46,'rgba(255,247,238,.35)',3);blob(j.ox+j.dx*46,j.oy+j.dy*46,22,22,'#fff7ee',3);ctx.globalAlpha=1}
}

// menu backdrop: dusk sky with drifting stars and wandering chibis
const SKY=[];for(let i=0;i<60;i++)SKY.push({x:Math.random(),y:Math.random(),r:rnd(1,3.2),p:rnd(TAU),v:rnd(.004,.02)});
function drawMenu(){
  const w=cv.clientWidth,h=cv.clientHeight;ctx.setTransform(dpr,0,0,dpr,0,0);
  const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#241c44');g.addColorStop(.65,'#4a3a82');g.addColorStop(1,'#8a5f9e');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  for(const s of SKY){const x=((s.x+G.time*s.v)%1)*w,y=s.y*h*.8;ctx.globalAlpha=.5+Math.sin(G.time*2+s.p)*.4;ctx.fillStyle=s.r>2.4?'#ffd35a':'#fff';ctx.beginPath();ctx.arc(x,y,s.r,0,TAU);ctx.fill()}
  ctx.globalAlpha=1;
  blob(w*.82,h*.16,38,38,'#fff3b0',0);blob(w*.82+14,h*.16-8,32,32,'#2f2557',0);
  ctx.fillStyle='#33284f';ctx.beginPath();ctx.moveTo(0,h);for(let x=0;x<=w+40;x+=40)ctx.lineTo(x,h-46-Math.sin(x*.012+1)*18-Math.sin(x*.03)*8);ctx.lineTo(w,h);ctx.fill();
  const ids=Object.keys(CHARS);
  ids.forEach((id,i)=>{const t=G.time*.5+i*2.1,x=w/2+Math.sin(t)*w*.32+(i-1)*40,dir=Math.cos(t)>0?1:-1;ctx.save();ctx.translate(x,h-34-Math.sin(x*.012+1)*18);ctx.scale(1.5,1.5);
    if(!meta.chars[id]){ctx.globalAlpha=.35}drawChibi(CHARS[id],G.time+i,true,dir);ctx.restore()});
}
function drawPortraits(){
  ov.querySelectorAll('canvas[data-c]').forEach(pc=>{const g=pc.getContext('2d'),old=ctx;ctx=g;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,pc.width,pc.height);g.setTransform(3.4,0,0,3.4,pc.width/2,pc.height/2+22);
    drawChibi(CHARS[pc.dataset.c],G.time,pc.dataset.sel==='1',1);ctx=old});
}
