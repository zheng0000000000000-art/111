// ───────── core: helpers, save, audio, input ─────────
const $=s=>document.querySelector(s);
const TAU=Math.PI*2, INK='#33284f';
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const rint=(a,b)=>Math.floor(rnd(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function wpick(items,wf){let t=0;for(const i of items)t+=wf(i);let r=Math.random()*t;for(const i of items){r-=wf(i);if(r<=0)return i}return items[items.length-1]}

const cv=$('#game'), ov=$('#ov');
let ctx=cv.getContext('2d');
const G={mode:'menu',ui:false,paused:false,run:null,st:null,pendingLv:0,time:0,over:false};

const SAVE_KEY='mongle-save-v1';
const meta={stars:0,up:{hp:0,atk:0,gold:0,reroll:0},chars:{som:true},nmMax:0,nm:0,wins:0,runs:0,best:0,mute:false,last:'som'};
try{const d=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(d){Object.assign(meta,d);meta.up=Object.assign({hp:0,atk:0,gold:0,reroll:0},d.up);meta.chars=Object.assign({som:true},d.chars)}}catch(e){}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(meta))}catch(e){}}

// audio: everything is synthesized, no asset files
const mf=n=>440*Math.pow(2,(n-69)/12);
const MUSIC={
  calm:{len:.3,wave:'sine',oct:12,ch:[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],arp:[0,1,2,3,2,1,2,1]},
  battle:{len:.19,wave:'triangle',oct:12,hat:true,ch:[[57,60,64],[53,57,60],[60,64,67],[55,59,62]],arp:[0,2,1,2,3,2,1,2]},
  boss:{len:.15,wave:'square',oct:0,hat:true,ch:[[57,60,64],[57,60,64],[53,56,60],[52,56,59]],arp:[0,3,1,3,2,3,1,3]}
};
const AU={ctx:null,mode:null,step:0,next:0,last:{},
  init(){
    if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return}
    try{const C=window.AudioContext||window.webkitAudioContext;this.ctx=new C();
      this.master=this.ctx.createGain();this.master.gain.value=meta.mute?0:.5;this.master.connect(this.ctx.destination);
      this.mg=this.ctx.createGain();this.mg.gain.value=.3;this.mg.connect(this.master);
      this.next=this.ctx.currentTime+.1;setInterval(()=>this.tick(),80);
    }catch(e){this.ctx=null}
  },
  setMute(m){meta.mute=m;save();if(this.master)this.master.gain.value=m?0:.5},
  tone(f,d,type='sine',v=.2,slide=0,when=0,dest){
    if(!this.ctx)return;const t=this.ctx.currentTime+when,o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f*slide),t+d);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(g);g.connect(dest||this.master);o.start(t);o.stop(t+d+.03);
  },
  noise(d,v=.2,freq=1500,when=0){
    if(!this.ctx)return;const t=this.ctx.currentTime+when,n=Math.floor(this.ctx.sampleRate*d);
    const buf=this.ctx.createBuffer(1,n,this.ctx.sampleRate),a=buf.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);
    const s=this.ctx.createBufferSource();s.buffer=buf;const f=this.ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;
    const g=this.ctx.createGain();g.gain.value=v;s.connect(f);f.connect(g);g.connect(this.master);s.start(t);
  },
  sfx(n){
    if(!this.ctx)return;const now=this.ctx.currentTime;if(this.last[n]&&now-this.last[n]<.045)return;this.last[n]=now;
    switch(n){
      case'shoot':this.tone(rnd(620,700),.07,'triangle',.07,.6);break;
      case'hit':this.tone(rnd(240,300),.05,'square',.05,.6);break;
      case'crit':this.tone(880,.09,'square',.08,1.5);break;
      case'kill':this.noise(.1,.14,900);this.tone(360,.1,'triangle',.1,.4);break;
      case'xp':this.tone(rnd(900,1200),.05,'sine',.06,1.3);break;
      case'gold':this.tone(1320,.06,'square',.05);this.tone(1760,.08,'square',.05,0,.05);break;
      case'level':[523,659,784,1047].forEach((f,i)=>this.tone(f,.16,'triangle',.14,0,i*.07));break;
      case'hurt':this.tone(200,.22,'sawtooth',.2,.4);this.noise(.12,.2,500);break;
      case'dash':this.noise(.14,.16,2600);break;
      case'ult':this.tone(220,.5,'sawtooth',.16,4);this.noise(.4,.2,1800);break;
      case'select':this.tone(700,.06,'triangle',.1,1.3);break;
      case'buy':this.tone(988,.07,'square',.08);this.tone(1319,.14,'square',.08,0,.07);break;
      case'warn':this.tone(520,.1,'square',.07);this.tone(520,.1,'square',.07,0,.14);break;
      case'boom':this.noise(.3,.3,300);this.tone(110,.3,'sine',.3,.4);break;
      case'boss':this.tone(110,.8,'sawtooth',.2,.5);this.tone(165,.8,'sawtooth',.14,.5,.1);break;
      case'clear':[659,784,988,1319].forEach((f,i)=>this.tone(f,.2,'triangle',.14,0,i*.09));break;
      case'die':[392,330,262,196].forEach((f,i)=>this.tone(f,.3,'triangle',.16,0,i*.16));break;
      case'heal':this.tone(660,.12,'sine',.12,1.5);break;
      case'ring':this.tone(1500,.05,'square',.06);this.tone(1900,.05,'square',.06,0,.06);this.tone(1500,.05,'square',.06,0,.12);break;
    }
  },
  music(m){if(this.mode===m)return;this.mode=m;this.step=0;if(this.ctx)this.next=this.ctx.currentTime+.08},
  tick(){
    if(!this.ctx||!this.mode||this.ctx.state!=='running'||meta.mute)return;const M=MUSIC[this.mode];
    if(this.next<this.ctx.currentTime-.5)this.next=this.ctx.currentTime;
    while(this.next<this.ctx.currentTime+.2){
      const when=Math.max(0,this.next-this.ctx.currentTime),ch=M.ch[Math.floor(this.step/8)%M.ch.length],i=this.step%8,k=M.arp[i];
      const n=k>=ch.length?ch[0]+12:ch[k];
      this.tone(mf(n+M.oct),M.len*1.7,M.wave,M.wave==='square'?.035:.09,0,when,this.mg);
      if(i%4===0)this.tone(mf(ch[0]-12),M.len*3.6,'triangle',.2,0,when,this.mg);
      if(M.hat&&i%2===1)this.noise(.03,.035,7000,when);
      this.step++;this.next+=M.len;
    }
  }
};

// input: keyboard + drag-anywhere virtual stick
const IN={keys:{},dash:false,ult:false,joy:null,touch:false};
addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(k.startsWith('arrow')||k===' ')e.preventDefault();
  if(e.repeat)return;IN.keys[k]=true;AU.init();
  if(G.ui){
    if(/^[1-5]$/.test(k)){const b=ov.querySelectorAll('[data-key]')[+k-1];if(b&&!b.disabled)b.click()}
    if(k==='escape'||k==='p'){const b=ov.querySelector('[data-a="resume"]');if(b)b.click()}
    if(k==='enter'){const b=ov.querySelector('[data-enter]');if(b&&!b.disabled)b.click()}
  }else if(G.mode==='battle'){
    if(k===' '||k==='shift')IN.dash=true;
    if(k==='e'||k==='q'||k==='f')IN.ult=true;
    if(k==='escape'||k==='p')pauseGame();
  }
});
addEventListener('keyup',e=>{IN.keys[e.key.toLowerCase()]=false});
addEventListener('blur',()=>{IN.keys={};IN.joy=null});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.mode==='battle'&&!G.ui)pauseGame()});
cv.addEventListener('pointerdown',e=>{AU.init();if(e.pointerType==='touch')IN.touch=true;if(IN.joy)return;
  IN.joy={id:e.pointerId,ox:e.clientX,oy:e.clientY,x:e.clientX,y:e.clientY,dx:0,dy:0};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{const j=IN.joy;if(!j||j.id!==e.pointerId)return;j.x=e.clientX;j.y=e.clientY;
  let dx=(j.x-j.ox)/46,dy=(j.y-j.oy)/46;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}if(l<.16){dx=dy=0}j.dx=dx;j.dy=dy});
const joyEnd=e=>{if(IN.joy&&IN.joy.id===e.pointerId)IN.joy=null};
cv.addEventListener('pointerup',joyEnd);cv.addEventListener('pointercancel',joyEnd);
function getMove(){
  let x=0,y=0;const k=IN.keys;
  if(k.a||k.arrowleft)x--;if(k.d||k.arrowright)x++;if(k.w||k.arrowup)y--;if(k.s||k.arrowdown)y++;
  if(IN.joy&&(IN.joy.dx||IN.joy.dy)){x=IN.joy.dx;y=IN.joy.dy}
  const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}return{x,y};
}
let toastT=0;
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),1700)}
