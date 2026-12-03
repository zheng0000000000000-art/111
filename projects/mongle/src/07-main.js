// ───────── main loop ─────────
let lastTs=0;
function frame(ts){
  const dt=Math.min(.034,(ts-lastTs)/1000||0);lastTs=ts;G.time+=dt;
  if(G.mode==='battle'&&B){if(!G.ui)updBattle(dt);if(G.mode==='battle'&&B){drawBattle();updHud()}}
  else{drawMenu();drawPortraits()}
  requestAnimationFrame(frame);
}
resize();title();requestAnimationFrame(frame);
window.__mongle={G,meta,EN,E,IN,upd:updBattle,startRun,startBattle,get P(){return P},get B(){return B}};
