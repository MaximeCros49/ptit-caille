"use strict";
import {drawWelcome} from "./welcome.js";
import "./score-grid.js";
import {drawLossCup,resetLossCup} from "./loss-cup.js";
import {fetchScores,submitScore,makeScoreId} from "./leaderboard.js";
const $=id=>document.getElementById(id), canvas=$("scene"), stage=$("stage"), gl=canvas.getContext("webgl2",{antialias:true,alpha:false});
const levels=[
 {name:"Prairie",cols:12,rows:9,bg:"#dce9d5",tray:"#b2c8a9",rim:"#cbd9bd",hole:"#799676",grain:"#fbf3e4"},
 {name:"Pétale",cols:12,rows:9,bg:"#f1ddd9",tray:"#d9adab",rim:"#edc9c4",hole:"#b77e80",grain:"#fbf3e4"},
 {name:"Brume",cols:12,rows:9,bg:"#dce8ed",tray:"#a8c6d1",rim:"#c7dde1",hole:"#7395a5",grain:"#fbf3e4"},
 {name:"Lavande",cols:12,rows:9,bg:"#e8e0ef",tray:"#c5b4d8",rim:"#ded0e9",hole:"#9983b2",grain:"#fbf3e4"}
];
const ctx=gl?null:canvas.getContext("2d");
const rgb=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
const shade=(c,k)=>c.map(x=>Math.max(0,Math.min(1,x*k)));
const V=`#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
layout(location=2) in vec3 center; layout(location=3) in vec3 scale; layout(location=4) in vec4 tint;
uniform vec2 viewport;uniform float zoom;uniform vec4 camera;out vec3 col;out float light;
void main(){float c=cos(tint.a),s=sin(tint.a);vec3 t=p*scale;vec3 w=vec3(c*t.x+s*t.z,t.y,-s*t.x+c*t.z)+center;vec3 norm=normalize(vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z));float u=camera.x*w.x-camera.y*w.z;float d=camera.y*w.x+camera.x*w.z;float v=camera.z*d-camera.w*w.y;float depth=-(camera.w*d+camera.z*w.y)/30.;gl_Position=vec4(u*zoom/viewport.x*2.,-v*zoom/viewport.y*2.,depth,1.);light=.75+.25*max(0.,dot(norm,normalize(vec3(-.5,1.,.35))));col=tint.rgb;}`;
const F=`#version 300 es
precision highp float;in vec3 col;in float light;out vec4 outColor;void main(){outColor=vec4(col*light,1.);}`;
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
let program,uniform={}; if(gl){program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,V));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,F));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
for(const k of ["viewport","zoom","camera"])uniform[k]=gl.getUniformLocation(program,k);
gl.enable(gl.DEPTH_TEST);gl.clearDepth(1);}
const az=.25, elev=.99, ca=Math.cos(az),sa=Math.sin(az),se=Math.sin(elev),ce=Math.cos(elev);
if(gl)gl.uniform4f(uniform.camera,ca,sa,se,ce);
function tri(out,a,b,c,n){for(const v of [a,b,c])out.push(...v,...n)}
function quad(out,a,b,c,d,n){tri(out,a,b,c,n);tri(out,a,c,d,n)}
function cubeGeometry(){let o=[],a=-.5,b=.5;quad(o,[a,b,a],[a,b,b],[b,b,b],[b,b,a],[0,1,0]);quad(o,[a,a,a],[b,a,a],[b,a,b],[a,a,b],[0,-1,0]);quad(o,[a,a,b],[b,a,b],[b,b,b],[a,b,b],[0,0,1]);quad(o,[b,a,a],[a,a,a],[a,b,a],[b,b,a],[0,0,-1]);quad(o,[b,a,b],[b,a,a],[b,b,a],[b,b,b],[1,0,0]);quad(o,[a,a,a],[a,a,b],[a,b,b],[a,b,a],[-1,0,0]);return o}
const pitchX=1.36,pitchZ=.79,moldA=.60,moldB=.30;
function moldPoint(t){
 const c=Math.cos(t),v=Math.sin(t);
 return [moldA*c,moldB*v*(.59+.41*Math.abs(v))];
}
function insideMold(dx,dz,inset=1){
 const u=dx/(moldA*inset);
 if(Math.abs(u)>=1)return false;
 const v=Math.sqrt(1-u*u);
 return Math.abs(dz)<moldB*inset*v*(.59+.41*v);
}
function makeContour(){
 const angles=Array.from({length:64},(_,i)=>i*Math.PI/32);
 // Add the exact corner directions so neighbouring rectangular top meshes
 // meet without leaving gaps.
 let lo=0,hi=Math.PI/2;
 for(let i=0;i<32;i++){let a=(lo+hi)/2,[x,z]=moldPoint(a);if(x/pitchX>z/pitchZ)lo=a;else hi=a}
 let a=(lo+hi)/2;angles.push(a,Math.PI-a,Math.PI+a,2*Math.PI-a);
 return angles.sort((a,b)=>a-b).map(moldPoint);
}
const moldContour=makeContour();
const moldDepth=.31,moldLayers=4,grainsPerLayer=40,moldCapacity=moldLayers*grainsPerLayer;
function cellGeometry(part){
 let o=[];
 for(let i=0;i<moldContour.length;i++){
  const a=moldContour[i],b=moldContour[(i+1)%moldContour.length];
  const point=([x,z],y,outer=false)=>{let r=outer?1/Math.max(Math.abs(x)/(pitchX/2),Math.abs(z)/(pitchZ/2)):1;return [x*r,y,z*r]};
  let p=point(a,0),q=point(b,0),p0=point(a,-moldDepth),q0=point(b,-moldDepth);
  if(part==="top")quad(o,p,q,point(b,0,true),point(a,0,true),[0,1,0]);
  else if(part==="wall"){let dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);quad(o,p0,q0,q,p,[-dz/l,0,dx/l])}
  else tri(o,[0,-moldDepth,0],q0,p0,[0,1,0]);
 }
 return o
}
function mesh(verts){if(!gl)return {verts};let vao=gl.createVertexArray();gl.bindVertexArray(vao);let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)}let instances=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,instances);for(let i=2;i<=4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===4?4:3,gl.FLOAT,false,40,(i-2)*12);gl.vertexAttribDivisor(i,1)}return{vao,instances,count:verts.length/6}}
const cube=mesh(cubeGeometry()), top=mesh(cellGeometry("top")),wall=mesh(cellGeometry("wall")),bottom=mesh(cellGeometry("bottom"));
function draw(m,arr){if(!arr.length)return;if(!gl){drawSoft(m,arr);return;}gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.instances);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.DYNAMIC_DRAW);gl.drawArraysInstanced(gl.TRIANGLES,0,m.count,arr.length/10)}
function obj(a,x,y,z,sx,sy,sz,color,ang=0){a.push(x,y,z,sx,sy,sz,...color,ang)}
let baseCache=null, settledCache=null, settledEpoch=0, brushCtx=ctx;let level=0, cfg,W,D,holes=[],grains=[],staticBoxes=[],surface=[],inner=[],floors=[],fillCount=0,lostCount=0,results=[],phase="ready",pourStart=0,simElapsed=0,zoom=50,cw=0,ch=0;
// Historic local scores remain in their original browser storage. Shared
// scores come only from the public leaderboard, never from a silent upload.
let leaderboard=[],latestScoreId=null,pendingScore=null,saving=false,loadingScores=false,scoreRequest=0,scoreLoadFailed=false;
const pourPerMold=moldCapacity;
const trayDuration=15000; let playDeadline=0,lastTimerSecond=-1;
// Conveyor runs right to left; all physics coordinates remain tray-local.
const conveyorSpeed=4.8, chuteHeight=2.15;
let trayOffset=0, motionTime=0, travelStart=0, travelEnd=0, exitFrom=0, normalZoom=50, viewMix=0;
const chuteX=()=>W/2+1.15;
const conveyOffset=t=>Math.max(0,travelStart-conveyorSpeed*t);
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
function applyView(mix){
 viewMix=mix;const next=normalZoom*(1-.29*mix);
 if(Math.abs(next-zoom)<.001)return;
 zoom=next;
 if(gl)gl.uniform1f(uniform.zoom,zoom);
 else{baseCache=null;settledCache=null;spriteCache.clear();spriteEpoch++}
}
let tool={x:0,z:0,angle:0,aimAngle:null,cardinalAxis:0,active:false,shown:false,side:0};let target={x:0,z:0};let prev={x:0,z:0};let releaseAfterStroke=false;
let collectedLoss=0;
const grainSize=.079, rimHeight=.44, rimWidth=.26, bladeHalf=2.93, bladeHeight=.80*4/3, bladeThickness=.135;
// The equal-mass caillé grains are approximately 3 g each. Positions use scene units.
const grainMassKg=.003, gravity=9.8;
// Effective wet-curd parameters: damped motion, slow compaction upward,
// and stronger downward settling. Rain timing remains unchanged.
const curdGravity=15.0,curdFallSpeed=3.0,curdRiseSpeed=.78;
function refreshUI(){
 let steps=$("steps");steps.innerHTML="";
 for(let i=0;i<4;i++){let e=document.createElement("span");e.className="step"+(i===level?" active":i<level?" done":"");e.textContent=i+1;if(i===level)e.setAttribute("aria-current","step");steps.appendChild(e)}
 stage.style.background=cfg.bg;$("hud").style.setProperty("--hud-accent",cfg.hole);
}

function setup(n,auto=false){release();playDeadline=0;lastTimerSecond=-1;updateTimer(trayDuration);$("game").hidden=false;$("report").hidden=true;level=n;cfg=levels[n];baseCache=null;settledCache=null;if(n===0){results=[];pendingScore=null;$("my-result").hidden=true;}W=cfg.cols*pitchX;D=cfg.rows*pitchZ;holes=[];grains=[];fillCount=0;lostCount=0;staticBoxes=[];surface=[];inner=[];floors=[];phase="ready";trayOffset=0;motionTime=0;viewMix=0;tool.active=false;tool.shown=false;tool.angle=0;tool.aimAngle=null;tool.cardinalAxis=0;tool.side=0;target.x=-W/2+.5;target.z=0;limitToolTarget();tool.x=target.x;tool.z=target.z;
 const t=rgb(cfg.tray),rim=rgb(cfg.rim),h=rgb(cfg.hole);
 collectedLoss=0;resetLossCup();drawLossCup(0,cfg.cols*cfg.rows*moldCapacity,cfg.hole,performance.now());
 obj(staticBoxes,0,-moldDepth-.12,0,W+.4,.2,D+.4,shade(t,.86));obj(staticBoxes,0,-moldDepth-.27,0,W+.24,.12,D+.24,shade(t,.75));
 for(let s of [-1,1]){obj(staticBoxes,s*(W/2+rimWidth/2),(rimHeight-moldDepth-.10)/2,0,rimWidth,rimHeight+moldDepth+.10,D+2*rimWidth,rim);obj(staticBoxes,0,(rimHeight-moldDepth-.10)/2,s*(D/2+rimWidth/2),W+.05,rimHeight+moldDepth+.10,rimWidth,rim)}
 for(let j=0;j<cfg.rows;j++)for(let i=0;i<cfg.cols;i++){let x=(i-(cfg.cols-1)/2)*pitchX,z=(j-(cfg.rows-1)/2)*pitchZ;holes.push({x,z,count:0,rotation:Math.random()*6.28});obj(surface,x,0,z,1,1,1,t);obj(inner,x,0,z,1,1,1,h);obj(floors,x,0,z,1,1,1,shade(h,.78))}
 resize();refreshUI();
 if(auto){$("overlay").hidden=true;pour()}else{$("scores").hidden=false;modal("À toi de jouer !","Le caillé tombe sur le plateau en mouvement. À son arrêt, tu as 15 secondes pour l’égaliser.","Commencer la partie",pour)}
}
function modal(title,desc,btn,fn){$("modal-title").textContent=title;$("modal-desc").textContent=desc;$("start").textContent=btn;$("overlay").hidden=false;$("start").onclick=fn}
function pour(){
 $("scores").hidden=false;playDeadline=0;lastTimerSecond=-1;updateTimer(trayDuration);
 grains=[];fillCount=0;lostCount=0;holes.forEach(h=>h.count=0);
 collectedLoss=0;resetLossCup();
 const color=rgb(cfg.grain),total=holes.length*pourPerMold;
 travelStart=chuteX()+W/2+conveyorSpeed*1.35;travelEnd=travelStart/conveyorSpeed;
 const firstLanding=(travelStart-chuteX()-W/2+.24)/conveyorSpeed;
 const lastLanding=(travelStart-chuteX()+W/2-.24)/conveyorSpeed;
 // Constant flow in time and fixed outlet in world space. A moving tray
 // converts that flow into a longitudinal distribution, with slight random variation.
 for(let i=0;i<total;i++){
  const sz=grainSize*(.78+Math.random()*.42),flight=Math.sqrt(2*(chuteHeight-sz*.425)/gravity);
  const land=firstLanding+(lastLanding-firstLanding)*(i+Math.random())/total;
  const outletX=chuteX()+(Math.random()-.5)*.24;
  let z=(Math.random()-.5)*(D-.30);
  grains.push({x:outletX-travelStart,z,y:chuteHeight,outletX,flight,land,vx:0,vz:0,vy:0,sz,ang:Math.random()*6.28,color:shade(color,.90+Math.random()*.10),delay:land-flight,home:-1,arrived:false,lost:false,fallAge:0,well:-1,dwell:0,id:i,push:0,lipX:false,lipZ:false})
 }
 phase="pour";pourStart=performance.now();simElapsed=0;motionTime=0;trayOffset=travelStart;applyView(1);
 tool.active=false;tool.shown=false;$("overlay").hidden=true;
}
function nearest(x,z){let i=Math.floor((x+W/2)/pitchX),j=Math.floor((z+D/2)/pitchZ);return i>=0&&i<cfg.cols&&j>=0&&j<cfg.rows?i+j*cfg.cols:-1}
function seat(g,i){
 // A mould is a finite cavity, not a bottomless score counter. Excess grains
 // stay in the moving simulation so the scraper can redistribute them.
 const h=holes[i];if(h.count>=moldCapacity)return false;
 const k=h.count++,ring=k%grainsPerLayer,layer=Math.floor(k/grainsPerLayer);
 const a=ring*2.399963+layer*.83+h.rotation,r=.80*Math.sqrt((ring+.4)/grainsPerLayer);
 const p=moldPoint(a),halfHeight=g.sz*.425;
 g.home=i;g.tx=h.x+p[0]*r;g.tz=h.z+p[1]*r;
 // Keep every captured grain completely below the plane of the tray.
 g.ty=Math.min(-halfHeight-.003,-moldDepth+halfHeight+layer*(moldDepth-.075)/(moldLayers-1));
 g.vx=g.vz=g.vy=0;g.well=-1;g.dwell=0;fillCount++;return true
}
// Spill grains fall away from the mould tray, then appear in the small
// counter cup. Each actual lost grain is counted exactly once.
function spill(g){
 if(g.lost)return;
 g.lost=true;g.fallAge=0;g.vy=Math.min(0,g.vy);g.vx=0;g.vz=0;g.home=-1;g.caught=false;lostCount++;
}
function advanceSpill(g,dt){
 if(g.caught)return;
 g.fallAge+=dt;g.vy-=gravity*dt;g.y+=g.vy*dt;g.ang+=dt*.15;
 if(g.y<-2.4||g.fallAge>=.9){g.caught=true;collectedLoss++}
}
const fmtDec=n=>new Intl.NumberFormat("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
function calculateStats(counts){
 const total=counts.reduce((sum,n)=>sum+n,0),mean=total/counts.length;
 const std=Math.sqrt(counts.reduce((sum,n)=>sum+(n-mean)**2,0)/counts.length);
 return {total,mean,std,min:Math.min(...counts),max:Math.max(...counts)}
}
function updateTimer(ms){
 const seconds=Math.ceil(Math.max(0,ms)/1000);
 if(seconds===lastTimerSecond)return;
 const timer=$("timer"),number=$("time-left");
 number.textContent=seconds;
 timer.setAttribute("aria-label","Temps restant : "+seconds+" secondes");
 timer.classList.toggle("ten-flash",seconds===10);
 timer.classList.toggle("urgent",seconds<=5);
 // Restart the short tick animation on every final second, not every frame.
 if(seconds<=5){timer.classList.remove("tick");void timer.offsetWidth;timer.classList.add("tick")}
 else timer.classList.remove("tick");
 lastTimerSecond=seconds;
}

function finishTray(){
 if(phase!=="play")return;
 phase="exit";motionTime=0;exitFrom=trayOffset;release();tool.shown=false;
 const counts=holes.map(h=>h.count),stats=calculateStats(counts),total=grains.length,placed=stats.total;
 results[level]={level,name:cfg.name,color:cfg.tray,counts,stats,total,placed,lost:lostCount,remaining:total-placed-lostCount};
 const doneStep=$("steps").children[level];if(doneStep){doneStep.className="step done";doneStep.removeAttribute("aria-current")}
 // Freeze this tray’s score before it leaves; the next one starts only after departure.
}
// A mould has only one fullness reference: its actual physical capacity.
function heatTone(n,capacity=moldCapacity){
 const ratio=Math.max(0,Math.min(1,n/capacity));
 const stops=[[0,[190,67,65]],[.50,[224,113,88]],[.75,[239,171,91]],[.90,[189,194,105]],[1,[91,156,98]]];
 let i=1;while(i<stops.length-1&&ratio>stops[i][0])i++;
 const [lo,a]=stops[i-1],[hi,b]=stops[i],t=(ratio-lo)/(hi-lo);
 return "rgb("+a.map((v,j)=>Math.round(v+(b[j]-v)*t)).join(",")+")";
}
function fullnessLabel(n,capacity){
 const f=n/capacity;
 return f>=1?"Plein à ras bord":f>=.9?"Presque plein":f>=.65?"Partiellement rempli":f>0?"Peu rempli":"Vide";
}
function safeText(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function scoreMaps(trays){
 // Historic scores retain their counts and standard deviation. Versions with
 // larger moulds are identifiable if one of their counts exceeds today's cap.
 const legacyCapacity=trays.some(r=>r.counts.some(n=>n>moldCapacity))?240:moldCapacity;
 return '<div class="report-maps">'+trays.map((r,j)=>{
  const capacity=Number.isFinite(r.capacity)&&r.capacity>0?r.capacity:legacyCapacity;
  const cells=r.counts.map((n,i)=>'<span class="heat-cell" style="background:'+heatTone(n,capacity)+'" aria-label="Rangée '+(Math.floor(i/12)+1)+', colonne '+(i%12+1)+' : '+fullnessLabel(n,capacity)+'"></span>').join("");
  return '<article class="map-card"><div class="map-card-head"><h4>Plateau '+(j+1)+'</h4></div><div class="heatmap" aria-label="Carte du remplissage du plateau '+(j+1)+' : rouge peu rempli, vert plein">'+cells+'</div><p class="map-stat">Écart-type : '+fmtDec(calculateStats(r.counts).std)+'</p></article>'
 }).join("")+'</div>';
}
let visibleScores=[];
function renderScores(){
 const sorted=visibleScores=leaderboard.slice().sort((a,b)=>a.std-b.std||a.time-b.time);
 $("score-list").innerHTML=sorted.length?sorted.map((r,i)=>{
  const rank=i>0&&r.std===sorted[i-1].std?sorted.findIndex(t=>t.std===r.std)+1:i+1;
  return '<details data-score-index="'+i+'" data-rank="'+rank+'" class="score-row'+(r.id===latestScoreId?' recent':'')+'"><summary><span class="score-rank">'+rank+'</span><span class="score-name">'+safeText(r.name)+'</span><strong class="score-value">'+fmtDec(r.std)+'</strong><span class="score-chevron" aria-hidden="true"></span></summary><div class="score-detail"></div></details>';
 }).join(""):'<p class="score-empty">'+(loadingScores?"Chargement du classement…":scoreLoadFailed?"Le classement est momentanément indisponible.":"Aucune partie enregistrée pour le moment.")+'</p>';
}
$("score-list").addEventListener("toggle",e=>{
 const detail=e.target;if(!detail.open||detail.dataset?.scoreIndex===undefined)return;
 const r=visibleScores[Number(detail.dataset.scoreIndex)],panel=detail.querySelector(".score-detail");
 if(r&&panel&&!panel.hasChildNodes())panel.innerHTML=scoreMaps(r.trays);
},true);
async function refreshLeaderboard(){
 const request=++scoreRequest;loadingScores=true;scoreLoadFailed=false;
 $("score-note").textContent="Classement partagé · Chargement…";
 if(phase==="report"&&!leaderboard.length)renderScores();
 try{
  const fresh=await fetchScores();if(request!==scoreRequest)return;
  leaderboard=fresh;loadingScores=false;
  $("score-note").textContent="Classement partagé · Les 200 meilleurs scores";
  if(phase==="report")renderScores();
 }catch{
  if(request!==scoreRequest)return;
  scoreLoadFailed=true;loadingScores=false;
  $("score-note").textContent=leaderboard.length?"Connexion indisponible · Dernier classement chargé":"Connexion indisponible · Rouvre le classement pour réessayer.";
  if(phase==="report")renderScores();
 }
}
function openScores(){phase="report";release();$("game").hidden=true;$("report").hidden=false;$("scores").hidden=true;renderScores();window.scrollTo({top:0,behavior:"instant"});void refreshLeaderboard()}
function showReport(){
 const trays=results.map(r=>({counts:r.counts.slice(),capacity:moldCapacity})),std=calculateStats(trays.flatMap(r=>r.counts)).std;
 pendingScore={id:makeScoreId(),time:Date.now(),std,trays};
 $("my-result").hidden=false;$("my-score").textContent=fmtDec(std);
 $("my-maps").innerHTML=scoreMaps(trays);$("my-details").open=false;
 $("score-form").hidden=false;$("save-status").textContent="";
 $("player-name").value="";$("player-name").setCustomValidity("");syncScoreButton();
 openScores();
}
function syncScoreButton(){
 $("save-score").disabled=saving||!pendingScore||!$("player-name").value.trim();
 $("player-name").disabled=saving;
 $("skip-score").disabled=saving;
}
async function savePending(e){
 e?.preventDefault();if(!pendingScore||saving)return;
 const name=$("player-name").value.trim().slice(0,32);
 if(!name){$("player-name").setCustomValidity("Indique un pseudo pour enregistrer ton score.");$("player-name").reportValidity();return}
 const score=pendingScore;
 saving=true;syncScoreButton();$("save-status").textContent="Enregistrement en ligne…";
 try{
  const saved=await submitScore(score,name);
  latestScoreId=saved.id;
  // Display the acknowledged score immediately, then reload the ranking.
  leaderboard=leaderboard.filter(r=>r.id!==saved.id).concat(saved);
  if(pendingScore===score){
   pendingScore=null;$("score-form").hidden=true;
   $("save-status").textContent="Score enregistré dans le classement partagé !";
  }
  if(phase==="report"){renderScores();void refreshLeaderboard()}
 }catch{
  if(pendingScore===score)$("save-status").textContent="Connexion impossible : réessaie. L’enregistrement n’a pas été confirmé.";
 }finally{saving=false;syncScoreButton()}
}
$("scores").onclick=()=>{$("my-result").hidden=true;openScores()};
$("replay").onclick=()=>setup(0);
$("score-form").addEventListener("submit",savePending);
$("player-name").addEventListener("input",()=>{$("player-name").setCustomValidity("");syncScoreButton()});
$("skip-score").onclick=()=>{if(saving)return;pendingScore=null;syncScoreButton();$("score-form").hidden=true;$("save-status").textContent="Score non enregistré."};
function resize(){let r=canvas.getBoundingClientRect();cw=Math.max(1,r.width);ch=Math.max(1,r.height);let d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(cw*d);canvas.height=Math.round(ch*d);if(gl)gl.viewport(0,0,canvas.width,canvas.height);let bw=ca*(W+.75)+sa*(D+.75),bh=se*(sa*(W+.75)+ca*(D+.75))+1.05;normalZoom=Math.max(1,Math.min((cw-26)/bw,(ch-160)/bh)*.94);zoom=normalZoom*(1-.29*viewMix);positionHud();if(gl){gl.uniform2f(uniform.viewport,cw,ch);gl.uniform1f(uniform.zoom,zoom)}else{ctx.setTransform(d,0,0,d,0,0);baseCache=null;settledCache=null;spriteCache.clear();spriteEpoch++}}
// Anchor the numbered tokens just below the stationary tray corner. Keep them
// fixed while the conveyor moves so the HUD does not slide out of the viewport.
function positionHud(){
 const x=-W/2-rimWidth,z=D/2+rimWidth,y=-moldDepth-.33;
 const px=cw/2+(ca*x-sa*z)*normalZoom,py=ch/2+(se*(sa*x+ca*z)-ce*y)*normalZoom;
 const compact=ch<=500&&cw>680;
 const token=compact?37:Math.min(68,Math.max(39,cw*.042));
 const gap=compact?6:cw<=680?7:8,angle=12*Math.PI/180;
 const cupWidth=Math.min(186,Math.max(100,cw*.135),Math.max(80,ch*.19),Math.max(74,cw-4*(token+gap)-32));
 const groupWidth=3*(token+gap)*Math.cos(angle)+token;
 const stepX=Math.max(14,Math.min(cw-groupWidth-cupWidth-25,px+cw*.04));
 const drop=3*(token+gap)*Math.sin(angle);
 const stepY=Math.max(65,Math.min(ch-token-drop-14,py+ch*.095));
 const cupX=stepX+groupWidth+8;
 const cupY=Math.max(65,Math.min(ch-cupWidth*7/8-8,stepY+drop+8));
 const hud=$("hud").style;
 hud.setProperty("--steps-x",stepX+"px");hud.setProperty("--steps-y",stepY+"px");
 hud.setProperty("--cup-size",cupWidth+"px");hud.setProperty("--cup-x",cupX+"px");hud.setProperty("--cup-y",cupY+"px");
}
window.addEventListener("resize",()=>{if(phase!=="report"){resize();if(phase==="complete")render(performance.now())}});
function toolBounds(angle){
 const u=Math.abs(Math.sin(angle)),v=Math.abs(Math.cos(angle)),h=bladeThickness/2;
 return {hx:Math.max(0,W/2-bladeHalf*u-h*v),hz:Math.max(0,D/2-bladeHalf*v-h*u)};
}
function clampTool(p,angle){const {hx,hz}=toolBounds(angle);p.x=Math.max(-hx,Math.min(hx,p.x));p.z=Math.max(-hz,Math.min(hz,p.z))}
function limitToolTarget(){clampTool(target,tool.angle)}
function rotateBy(degrees){
 if(phase!=="play")return;
 tool.side=0;tool.aimAngle=(tool.aimAngle??tool.angle)+degrees*Math.PI/180;
 if(!tool.active){tool.angle=tool.aimAngle;limitToolTarget();tool.x=target.x;tool.z=target.z;}
 tool.shown=true;
}
function cursor(ev){let r=canvas.getBoundingClientRect();let u=(ev.clientX-r.left-cw/2)/zoom,v=(ev.clientY-r.top-ch/2)/zoom;let d=v/se;target.x=ca*u+sa*d;target.z=-sa*u+ca*d;limitToolTarget();tool.shown=true}
canvas.addEventListener("pointermove",e=>{if(phase!=="play"||releaseAfterStroke)return;cursor(e);if(!tool.active){tool.x=target.x;tool.z=target.z}});
canvas.addEventListener("pointerdown",e=>{if(e.button===2){e.preventDefault();if(phase==="play"){cursor(e);turn()}return}if(e.button!==0||phase!=="play")return;e.preventDefault();releaseAfterStroke=false;cursor(e);tool.x=target.x;tool.z=target.z;tool.active=true;tool.side=0;canvas.setPointerCapture(e.pointerId);canvas.classList.add("drag")});
canvas.addEventListener("contextmenu",e=>e.preventDefault());
function release(){releaseAfterStroke=false;tool.active=false;tool.side=0;canvas.classList.remove("drag")}
canvas.addEventListener("pointerup",e=>{if(e.button===0&&tool.active&&phase==="play"){cursor(e);releaseAfterStroke=true}else if(e.button===0)release()});canvas.addEventListener("pointercancel",release);canvas.addEventListener("lostpointercapture",()=>{if(!releaseAfterStroke)release()});canvas.addEventListener("pointerleave",()=>{if(!tool.active)tool.shown=false});
// The cardinal shortcut alternates independently from manual rotation.
function turn(){
 if(phase!=="play")return;
 tool.cardinalAxis=1-tool.cardinalAxis;
 const angle=tool.aimAngle??tool.angle,goal=tool.cardinalAxis*Math.PI/2;
 // The blade is symmetric across 180°, so take the shortest rotation.
 let delta=((goal-angle+Math.PI/2)%Math.PI+Math.PI)%Math.PI-Math.PI/2;
 if(Math.abs(Math.abs(delta)-Math.PI/2)<1e-8)delta=tool.cardinalAxis?Math.PI/2:-Math.PI/2;
 rotateBy(delta*180/Math.PI);
}
window.addEventListener("keydown",e=>{
 if(phase!=="play"||e.ctrlKey||e.altKey||e.metaKey)return;
 const key=e.key?.toLowerCase();
 if(key==="a"||key==="e"){e.preventDefault();rotateBy(key==="a"?-10:10)}
 else if(e.code==="Space"){
  e.preventDefault();
  // Always advance a quarter-turn in the requested direction, including from diagonals.
  if(!e.repeat)rotateBy(90);
 }
});
canvas.addEventListener("wheel",e=>{e.preventDefault();if(phase==="play"&&e.deltaY!==0)rotateBy(e.deltaY>0?10:-10)},{passive:false});
$("restart").onclick=()=>setup(0);
let last=performance.now();
// A grain cannot pass through a solid lip. It may travel onto the top of
// the rim only when the pile underneath has lifted it above the rim height.
function boundary(g){
 const r=g.sz*.48, ground=g.sz*.425, clear=g.y-ground>=rimHeight-.022;
 const ax=Math.abs(g.x),az=Math.abs(g.z),hx=W/2,hz=D/2;
 if(ax<=hx-r)g.lipX=false;
 else if(!g.lipX&&!clear)g.x=Math.sign(g.x)*(hx-r);
 else if(ax>=hx)g.lipX=true;
 if(az<=hz-r)g.lipZ=false;
 else if(!g.lipZ&&!clear)g.z=Math.sign(g.z)*(hz-r);
 else if(az>=hz)g.lipZ=true;
 if(g.lipX||g.lipZ){
  if(Math.abs(g.x)>hx+rimWidth+r||Math.abs(g.z)>hz+rimWidth+r){spill(g);return}
  g.y=Math.max(g.y,rimHeight+ground);
 }else g.y=Math.max(g.y,ground);
}
// A wet pile can flow OVER the physical blade, but never through its face.
function crestHeight(a){return bladeHeight+(Math.abs(a)<.52?.27:.11)}
function overflowCrest(g,blade,dt){
 g.crestReleased=false;
 if(!tool.active){g.crestSide=0;return}
 const hn=bladeThickness/2+g.sz*.55,half=g.sz*.425,a=(g.x-tool.x)*blade.ux+(g.z-tool.z)*blade.uz;
 let n=(g.x-tool.x)*blade.nx+(g.z-tool.z)*blade.nz;
 if(Math.abs(a)>bladeHalf-.02){g.crestSide=0;return}
 const crest=crestHeight(a),face=Math.sign(n)||blade.side||1;
 if(!g.crestSide&&Math.abs(n)<=hn+.095&&g.push>.07&&(!blade.side||face===blade.side)&&Math.max(g.oy,g.y)-half>=crest-.004){
  g.crestSide=face;
 }
 if(!g.crestSide)return;
 const side=g.crestSide;
 if(n*side>hn+.18){g.crestSide=0;return}
 // Keep the grain on the crest only while crossing its solid footprint.
 // Blade motion contributes to the relative movement; the remainder is a gentle ooze.
 const dest=-side*(hn+.045),delta=dest-n,step=Math.min(Math.abs(delta),dt*(.40+Math.min(.6,blade.speed*.12)))*Math.sign(delta);
 if(n*side>dest*side){g.x+=blade.nx*step;g.z+=blade.nz*step;n+=step}
 if(Math.abs(n)<=hn+.025)g.y=Math.max(g.y,crest+half+.002);
 if(n*side<=-hn-.025){g.crestReleased=side;g.crestSide=0;}
}
// Continuous collision against the swept rectangular blade. We test the whole
// path from the previous grain/blade position, not just the final overlap.
// Thus even a dense cluster's contact correction cannot tunnel through.
function bladeConstraint(g,blade,first){
 if(!tool.active)return;
 if(g.crestSide||g.crestReleased){
  let n=(g.x-tool.x)*blade.nx+(g.z-tool.z)*blade.nz,a=(g.x-tool.x)*blade.ux+(g.z-tool.z)*blade.uz;
  if(g.crestReleased&&Math.abs(a)<bladeHalf){const rear=-(bladeThickness/2+g.sz*.55+.025)*g.crestReleased;if(n*g.crestReleased>rear*g.crestReleased){g.x+=blade.nx*(rear-n);g.z+=blade.nz*(rear-n);n=rear}}
  if(Math.abs(n)<bladeThickness/2+g.sz*.55&&Math.abs(a)<bladeHalf)g.y=Math.max(g.y,crestHeight(a)+g.sz*.425);
  return;
 }
 const hn=bladeThickness/2+g.sz*.55,ha=bladeHalf+g.sz*.55;
 const oldN=(g.ox-prev.x)*(blade.oldNx??blade.nx)+(g.oz-prev.z)*(blade.oldNz??blade.nz);
 const oldA=(g.ox-prev.x)*(blade.oldUx??blade.ux)+(g.oz-prev.z)*(blade.oldUz??blade.uz);
 let n=(g.x-tool.x)*blade.nx+(g.z-tool.z)*blade.nz;
 let a=(g.x-tool.x)*blade.ux+(g.z-tool.z)*blade.uz;
 // The blade may be inserted against the inner wall and pulled back.
 // Resolve the narrow wall-side pocket toward the tray during that inward
 // stroke, rather than pinning grains between two opposing constraints.
 const horizontal=Math.abs(blade.nz)>.5,axisHalf=horizontal?D/2:W/2;
 const oldTool=horizontal?prev.z:prev.x,newTool=horizontal?tool.z:tool.x;
 const wallSide=Math.sign(oldTool),inward=(newTool-oldTool)*wallSide< -1e-7;
 const wallN=wallSide*(horizontal?blade.nz:blade.nx);
 const oldAxis=horizontal?g.oz:g.ox;
 if(first&&inward&&Math.abs(wallN)>.99999&&Math.abs(blade.angularStep??0)<1e-8&&axisHalf-Math.abs(oldTool)<=bladeThickness/2+.065&&
     oldAxis*wallSide>=axisHalf-.18&&oldAxis*wallSide<=axisHalf+rimWidth*.60&&
     Math.abs(oldA)<=ha&&oldN*wallN>=-hn){
  g.edgeFace=-Math.sign(wallN);
 }
 if(g.edgeFace){
  const correction=hn-n*g.edgeFace;
  if(correction>0){g.x+=blade.nx*g.edgeFace*correction;g.z+=blade.nz*g.edgeFace*correction;g.push=1}
  if(horizontal)g.lipZ=false;else g.lipX=false;
  return;
 }
 // Broad-phase rejects paths wholly outside the same face.
 if((oldN>hn&&n>hn)||(oldN< -hn&&n< -hn)||(oldA>ha&&a>ha)||(oldA< -ha&&a< -ha))return;
 let face=0;
 const inside=Math.abs(oldN)<=hn+1e-8&&Math.abs(oldA)<=ha+1e-8;
 if(inside){
  // When the player lowers the blade onto a grain, resolve to the nearer
  // face (or the direction of the stroke), never leave it inside the blade.
  if(ha-Math.abs(oldA)<hn-Math.abs(oldN))face=oldA>=0?2:-2;
  else face=Math.abs(oldN)>.005?(oldN>=0?1:-1):(blade.side||1);
 }else{
  let near=-Infinity,far=Infinity;
  let dn=n-oldN,da=a-oldA;
  if(Math.abs(dn)<1e-10){if(Math.abs(oldN)>hn)return}
  else{
   let t0=(-hn-oldN)/dn,t1=(hn-oldN)/dn,entry=Math.min(t0,t1);
   if(entry>near){near=entry;face=dn>0?-1:1}far=Math.min(far,Math.max(t0,t1));
  }
  if(Math.abs(da)<1e-10){if(Math.abs(oldA)>ha)return}
  else{
   let t0=(-ha-oldA)/da,t1=(ha-oldA)/da,entry=Math.min(t0,t1);
   if(entry>near){near=entry;face=da>0?-2:2}far=Math.min(far,Math.max(t0,t1));
  }
  if(near>far||far<0||near>1||!face)return;
 }
 if(Math.abs(face)===1){
  const sign=Math.sign(face),correction=hn-n*sign;
  if(correction>0){g.x+=blade.nx*sign*correction;g.z+=blade.nz*sign*correction;g.push=Math.max(g.push,1)}
 }else{
  const sign=Math.sign(face),correction=ha-a*sign;
  if(correction>0){g.x+=blade.ux*sign*correction;g.z+=blade.uz*sign*correction;g.push=Math.max(g.push,.8)}
 }
}
const cell=.10,gridMargin=2,gridHeight=4;let gridHead=new Int32Array(0),gridNext=new Int32Array(0);
function solveContacts(active,blade,dt){
 const nx=Math.ceil((W+gridMargin*2)/cell)+2,nz=Math.ceil((D+gridMargin*2)/cell)+2,ny=Math.ceil(gridHeight/cell)+2,layerStride=nx*nz,extent=layerStride*ny;
 if(gridHead.length<extent)gridHead=new Int32Array(extent);
 if(gridNext.length<active.length)gridNext=new Int32Array(active.length+256);
 gridHead.fill(-1,0,extent);
 const offX=W/2+gridMargin,offZ=D/2+gridMargin,edgeX=W/2-.28,edgeZ=D/2-.28;
 for(let i=0;i<active.length;i++){
  const g=active[i];if(g.lost)continue;
  const ix=Math.max(1,Math.min(nx-2,Math.floor((g.x+offX)/cell))),iz=Math.max(1,Math.min(nz-2,Math.floor((g.z+offZ)/cell))),iy=Math.max(1,Math.min(ny-2,Math.floor(g.y/cell)+1)),key=ix+iz*nx+iy*layerStride;
  for(let c=-1;c<=1;c++)for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
   for(let j=gridHead[key+a+b*nx+c*layerStride];j!==-1;j=gridNext[j]){
    const q=active[j];if(q.lost)continue;
    let dx=g.x-q.x,dz=g.z-q.z,dy=g.y-q.y;
    const rr=(g.sz+q.sz)*.50,rr2=rr*rr,h2=dx*dx+dz*dz,d2=h2+dy*dy;
    if(d2>=rr2){
     // A small capillary bridge keeps neighbouring moist grains together
     // at low relative speed; never glue a whole pile rigidly.
     const reach=rr+.004;if(d2<reach*reach&&Math.abs(g.vx-q.vx)+Math.abs(g.vz-q.vz)<.38){
      const d=Math.sqrt(d2),pull=Math.min(.00065,(reach-d)*.13)/Math.max(d,.0001);
      g.x-=dx*pull;g.z-=dz*pull;q.x+=dx*pull;q.z+=dz*pull;
     }
     continue;
    }
    const pressure=Math.max(g.push,q.push);
    if(pressure>.10&&Math.max(g.y,q.y)<(tool.active?bladeHeight+.13:.16)&&h2<rr2*.7569&&Math.abs(dy)<rr*.4){
      const nearRim=Math.abs(g.x)>edgeX||Math.abs(g.z)>edgeZ||Math.abs(q.x)>edgeX||Math.abs(q.z)>edgeZ;
      const sign=Math.abs(dy)>.006?Math.sign(dy):((g.id^q.id)&1?1:-1);
      const lift=(rr-Math.sqrt(h2))*(phase==="play"?(nearRim?.062:.055):(nearRim?.115:.095));
      if(sign>0)g.y+=lift;else q.y+=lift;
      dy=g.y-q.y;
      g.push=Math.max(g.push,pressure*.73);q.push=Math.max(q.push,pressure*.73);
    }
    let distance=Math.sqrt(h2+dy*dy);
    if(distance<.00001){dx=.001;distance=.001}
    if(distance>=rr)continue;
    const correction=(rr-distance)*.5/distance;
    // Horizontal contact keeps the scraper solid. Vertical compression
    // of soft grains is less elastic: no abrupt climbing or launch.
    const vertical=phase==="play"?.58:1;
    g.x+=dx*correction;g.y+=dy*correction*vertical;g.z+=dz*correction;
    q.x-=dx*correction;q.y-=dy*correction*vertical;q.z-=dz*correction;
    if(phase==="play"){
     if(!g.crestSide&&!g.crestReleased)g.y=Math.min(g.y,g.oy+curdRiseSpeed*dt);
     if(!q.crestSide&&!q.crestReleased)q.y=Math.min(q.y,q.oy+curdRiseSpeed*dt);
    }
   }
  }
  gridNext[i]=gridHead[key];gridHead[key]=i;
 }
 for(let g of active){if(!g.lost){bladeConstraint(g,blade,false);boundary(g)}}
}
const slopeCell=.20;let slopeGrid=new Float32Array(0);
function relaxPile(active,blade,dt){
 const nx=Math.ceil((W+1)/slopeCell)+4,nz=Math.ceil((D+1)/slopeCell)+4,size=nx*nz;
 if(slopeGrid.length<size)slopeGrid=new Float32Array(size);
 slopeGrid.fill(0,0,size);
 const ox=W/2+.5,oz=D/2+.5;
 const index=(x,z)=>Math.max(1,Math.min(nx-2,Math.floor((x+ox)/slopeCell)))+nx*Math.max(1,Math.min(nz-2,Math.floor((z+oz)/slopeCell)));
 for(const g of active){if(!g.lost){const k=index(g.x,g.z);slopeGrid[k]=Math.max(slopeGrid[k],g.y)}}
 for(const g of active){
  if(g.lost||g.crestSide||g.crestReleased||g.y<.17||g.lipX||g.lipZ)continue;
  const k=index(g.x,g.z);
  // Only surface grains roll. Grains under the pile are still carried by contact pressure.
  if(g.y<slopeGrid[k]-.12)continue;
  let sx=0,sz=0,maxSlope=0;
  const n=(g.x-tool.x)*blade.nx+(g.z-tool.z)*blade.nz,a=(g.x-tool.x)*blade.ux+(g.z-tool.z)*blade.uz;
  const face=Math.sign(n)||blade.side||1,nearBlade=tool.active&&Math.abs(a)<bladeHalf+.12&&Math.abs(n)<.38+g.y*.55;
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
   if(!dx&&!dz)continue;
   const x=g.x+dx*slopeCell,z=g.z+dz*slopeCell;
   if(g.y<rimHeight+g.sz*.425&&(Math.abs(x)>W/2||Math.abs(z)>D/2))continue;
   // At the blade, roll down the exposed face, never into or through the blade.
   if(nearBlade&&(dx*blade.nx+dz*blade.nz)*face<-.08)continue;
   const d=(dx&&dz)?1.414:1,drop=g.y-slopeGrid[k+dx+dz*nx],slope=drop/(slopeCell*d);
   if(slope<1.02)continue;
   const weight=Math.min(2,slope-1.02)/d;
   sx+=dx*weight;sz+=dz*weight;maxSlope=Math.max(maxSlope,slope);
  }
  // Cohesive curd holds a steeper slope, and only slumps gently.
  // Allow the pile against the blade to climb before it overflows its crest.
  if(nearBlade&&Math.abs(n)<.26&&g.y<crestHeight(a)+g.sz*.425){sx*=.18;sz*=.18;maxSlope*=.4}
  const len=Math.sqrt(sx*sx+sz*sz);if(len<.001)continue;
  const speed=Math.min(.48,.045+maxSlope*.10)*(nearBlade?.55:1),step=dt*speed;
  g.x+=sx/len*step;g.z+=sz/len*step;
  bladeConstraint(g,blade,false);boundary(g);
 }
}
function physics(dt,now){
 if(phase==="exit"){
  motionTime+=dt;trayOffset=exitFrom-conveyorSpeed*motionTime*1.65;
  for(const g of grains)if(g.lost&&!g.caught)advanceSpill(g,dt);
  applyView(smooth(motionTime/.65));
  if(trayOffset<-(W+3)){if(level===3)showReport();else setup(level+1,true)}
  return;
 }
 if(phase!=="pour"&&phase!=="play")return;
 if(phase==="play"&&playDeadline>0){updateTimer(playDeadline-now);if(now>=playDeadline){finishTray();return}}
 simElapsed+=dt;const elapsed=simElapsed;
 if(phase==="pour"){
  trayOffset=conveyOffset(elapsed);
  if(elapsed>=travelEnd){
   applyView(1-smooth((elapsed-travelEnd)/.65));
   if(elapsed>=travelEnd+.65&&grains.every(g=>g.arrived)){
    phase="play";playDeadline=now+trayDuration;updateTimer(trayDuration);tool.shown=true;
   }
  }
 }
 // Turning the blade during a drag is a swept rotation, not a teleport.
 const oldAngle=tool.angle,oldUx=Math.sin(oldAngle),oldUz=Math.cos(oldAngle);
 prev.x=tool.x;prev.z=tool.z;
 let angularStep=0;
 if(tool.aimAngle!==null){
  const delta=tool.aimAngle-tool.angle;
  angularStep=tool.active?Math.max(-dt*5,Math.min(dt*5,delta)):delta;
  tool.angle+=angularStep;
 }
 limitToolTarget();
 // Follow the pointer on every simulation frame, without a speed cap.
 // Keep the previous pose for the existing swept-blade collision tests.
 if(tool.active){tool.x=target.x;tool.z=target.z;}
 clampTool(tool,tool.angle);
 const mx=tool.x-prev.x,mz=tool.z-prev.z;
 let ux=Math.sin(tool.angle),uz=Math.cos(tool.angle),nx=uz,nz=-ux,normalMotion=mx*nx+mz*nz;
 if(Math.abs(normalMotion)>dt*.015)tool.side=Math.sign(normalMotion);
 let blade={ux,uz,nx,nz,oldUx,oldUz,oldNx:oldUz,oldNz:-oldUx,angularStep,side:tool.side,distance:Math.abs(normalMotion),speed:Math.abs(normalMotion)/dt};
 let active=[];
 for(let g of grains){
  if(g.lost){advanceSpill(g,dt);continue}
  if(g.home>=0){if(!g.settled){let f=Math.min(1,dt*16);g.x+=(g.tx-g.x)*f;g.z+=(g.tz-g.z)*f;g.y+=(g.ty-g.y)*f;if(g.y+g.sz*.425>0)g.y=Math.min(g.y,-g.sz*.425);if(Math.abs(g.tx-g.x)+Math.abs(g.tz-g.z)+Math.abs(g.ty-g.y)<.006){g.x=g.tx;g.z=g.tz;g.y=g.ty;g.settled=true}}continue}
  if(elapsed<g.delay)continue;
  if(!g.arrived){
   // The airborne stream stays fixed beneath the outlet, even while the tray translates.
   if(elapsed<g.land){const age=Math.max(0,elapsed-g.delay);g.x=g.outletX-trayOffset;g.y=chuteHeight-.5*gravity*age*age;continue}
   g.x=g.outletX-conveyOffset(g.land);g.y=g.sz*.425;g.vy=0;g.vx=(Math.random()-.5)*.24;g.vz=(Math.random()-.5)*.24;g.arrived=true
  }
  g.ox=g.x;g.oy=g.y;g.oz=g.z;g.edgeFace=0;
  g.push=(g.push||0)*Math.exp(-dt*5);
  // High internal damping and low restitution model damp, heavy curd.
  const playing=phase==="play", elevated=g.y>g.sz*.425+.03;
  const drag=Math.exp(-dt*(playing?(elevated?19:35):(elevated?11:24)));
  g.vx*=drag;g.vz*=drag;g.vy=Math.max(playing?-curdFallSpeed:-2.1,g.vy-(playing?curdGravity:gravity)*dt);
  g.x+=g.vx*dt;g.z+=g.vz*dt;g.y+=g.vy*dt;g.predY=g.y;
  // The rounded crest lets a grain that has already climbed onto it roll outward slowly.
  if(g.lipX)g.x+=Math.sign(g.x)*.19*dt;if(g.lipZ)g.z+=Math.sign(g.z)*.19*dt;
  overflowCrest(g,blade,dt);bladeConstraint(g,blade,true);boundary(g);
  active.push(g);
 }
 const passes=active.length>3000?1:2;
 for(let pass=0;pass<passes;pass++)solveContacts(active,blade,dt);
 relaxPile(active,blade,dt);
 for(let g of active){
  if(g.lost)continue;
  // Position changes retain just enough momentum to move coherently,
  // but no grain is launched by a rigid-body collision.
  const keep=phase==="play"?(tool.active?.15:.055):.12,cap=phase==="play"?(tool.active?.82:.31):.65;
  g.vx=Math.max(-cap,Math.min(cap,(g.x-g.ox)/dt*keep));
  g.vz=Math.max(-cap,Math.min(cap,(g.z-g.oz)/dt*keep));
  // Retain true gravitational acceleration in free fall; absorb contact lifts.
  if(g.y>g.predY+.001)g.vy=0;
  else g.vy=Math.max(phase==="play"?-curdFallSpeed:-2.1,Math.min(0,g.vy));
  if(g.lipX||g.lipZ)continue;
  const i=nearest(g.x,g.z),speed=Math.hypot(g.vx,g.vz);
  // Only the bottom layer can drop into a mould; grains riding on a pile
  // wait until they settle. There is still no automatic filling quota.
  if(i>=0&&holes[i].count<moldCapacity&&g.y<g.sz*.425+.065&&insideMold(g.x-holes[i].x,g.z-holes[i].z,.97)){
   if(g.well!==i){g.well=i;g.dwell=0}
   g.dwell+=dt;let dwell=.039+speed*.032;
   if(g.dwell>=dwell&&seat(g,i))continue;
  }else{g.well=-1;g.dwell=0}
 }

}
function project(x,y,z){let d=sa*x+ca*z;return [cw/2+(ca*x-sa*z)*zoom,ch/2+(se*d-ce*y)*zoom]}
function cssColor(c,k=1){return "rgb("+c.map(v=>Math.round(Math.min(1,v*k)*255)).join(",")+")"}
function poly(points,color){let c=brushCtx;c.beginPath();for(let i=0;i<points.length;i++){let p=points[i];if(i===0)c.moveTo(...p);else c.lineTo(...p)}c.closePath();c.fillStyle=color;c.fill()}
function softCube(a,i,projector=project){let [x,y,z,sx,sy,sz,r,g,b,ang]=a.slice(i,i+10),co=Math.cos(ang),si=Math.sin(ang),color=[r,g,b];let p=(u,v,w)=>projector(x+co*u*sx+si*w*sz,y+v*sy,z-si*u*sx+co*w*sz);let faces=[
 [[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5],.83],
 [[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5],.74],
 [[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5],.80],
 [[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5],.77]];
 let depth=f=>f.slice(0,4).reduce((sum,v)=>sum+sa*(co*v[0]*sx+si*v[2]*sz)+ca*(-si*v[0]*sx+co*v[2]*sz),0);
 faces.sort((a,b)=>depth(a)-depth(b));for(let f of faces.slice(-2))poly(f.slice(0,4).map(v=>p(...v)),cssColor(color,f[4]));
 poly([p(-.5,.5,-.5),p(-.5,.5,.5),p(.5,.5,.5),p(.5,.5,-.5)],cssColor(color,1));
}
function drawSoft(m,a){let order=[];for(let i=0;i<a.length;i+=10)order.push(i);order.sort((i,j)=>(sa*(a[i]-a[j])+ca*(a[i+2]-a[j+2]))*ce+se*(a[i+1]-a[j+1]));for(let i of order)softCube(a,i)}
function renderTrayShadowSoft(bg){
 const hx=W/2+.24,hz=D/2+.24,y=-moldDepth-.40;
 ctx.save();ctx.shadowColor="#40594045";ctx.shadowBlur=22;ctx.shadowOffsetY=12;
 poly([project(-hx,y,-hz),project(hx,y,-hz),project(hx,y,hz),project(-hx,y,hz)],cssColor(bg,.94));ctx.restore();
}
function renderBaseSoft(bg){if(!baseCache){baseCache=document.createElement("canvas");baseCache.width=canvas.width;baseCache.height=canvas.height;let c=baseCache.getContext("2d");let d=canvas.width/cw;c.setTransform(d,0,0,d,0,0);brushCtx=c;

 for(let i=0;i<20;i+=10)softCube(staticBoxes,i);
 // The top face has circular recesses shaded to communicate their depth.
 poly([project(-W/2,0,-D/2),project(W/2,0,-D/2),project(W/2,0,D/2),project(-W/2,0,D/2)],cfg.tray);
 for(let h of holes){let pts=(y)=>moldContour.map(([x,z])=>project(h.x+x,y,h.z+z));let opening=pts(0);poly(opening,cssColor(rgb(cfg.hole),.73));c.save();c.beginPath();opening.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.clip();poly(pts(-moldDepth),cfg.hole);c.restore()}
 for(let i=20;i<staticBoxes.length;i+=10)softCube(staticBoxes,i);
 brushCtx=ctx;}ctx.drawImage(baseCache,0,0,cw,ch)}
const spriteCache=new Map();let spriteEpoch=0;
function grainSprite(g){
 if((!g.lost||g.caught)&&g.spriteEpoch===spriteEpoch&&g.sprite)return g.sprite;
 const angle=Math.round((((g.ang%(Math.PI/2))+Math.PI/2)%(Math.PI/2))/(Math.PI/2)*8)%8;
 const size=Math.round(g.sz/.008)*.008, tone=Math.round(g.color[0]*12)/12;
 const key=[cfg.name,angle,size,tone].join(":");let sprite=spriteCache.get(key);if(sprite){g.sprite=sprite;g.spriteEpoch=spriteEpoch;return sprite;}
 const d=Math.min(devicePixelRatio||1,2),side=Math.ceil(size*zoom*3.1+3),c=document.createElement("canvas");c.width=Math.ceil(side*d);c.height=Math.ceil(side*d);
 let context=c.getContext("2d");context.setTransform(d,0,0,d,0,0);let saved=brushCtx;brushCtx=context;
 let local=(x,y,z)=>[side/2+(ca*x-sa*z)*zoom,side/2+(se*(sa*x+ca*z)-ce*y)*zoom];
 let color=shade(rgb(cfg.grain),Math.min(1,tone));
 softCube([0,0,0,size,size*.85,size,...color,angle*Math.PI/16],0,local);
 brushCtx=saved;sprite={c,side};spriteCache.set(key,sprite);g.sprite=sprite;g.spriteEpoch=spriteEpoch;return sprite
}
function bladeBoxes(){
 let a=[];if(!tool.shown||(phase!=="play"&&phase!=="complete"))return a;
 let s=Math.sin(tool.angle),c=Math.cos(tool.angle),col=tool.active?[.24,.39,.33]:[.30,.46,.39],x=tool.x,z=tool.z;
 obj(a,x,bladeHeight/2,z,bladeThickness,bladeHeight,bladeHalf*2,col,tool.angle);
 obj(a,x,bladeHeight+.055,z,.19,.11,bladeHalf*2+.06,shade(col,1.18),tool.angle);
 obj(a,x,bladeHeight+.19,z,.26,.15,.96,shade(col,1.35),tool.angle);
 for(let d of [-.41,.41])obj(a,x+s*d,bladeHeight+.11,z+c*d,.19,.19,.16,col,tool.angle);
 return a
}
function drawGrainsSoft(elapsed,blade){
 const depth=(x,y,z)=>ce*(sa*x+ca*z)+se*y;
 let visible=[],seated=Array.from({length:holes.length},()=>[]),fresh=Array.from({length:holes.length},()=>[]);
 if(!settledCache){settledCache=document.createElement("canvas");settledCache.width=canvas.width;settledCache.height=canvas.height;settledCache.getContext("2d").setTransform(canvas.width/cw,0,0,canvas.width/cw,0,0);settledEpoch++}
 const sc=settledCache.getContext("2d");
 const drawGrain=(g,c=ctx)=>{let sprite=grainSprite(g),p=project(g.x,g.y,g.z);c.drawImage(sprite.c,p[0]-sprite.side/2,p[1]-sprite.side/2,sprite.side,sprite.side)};
 for(let g of grains){
  if(elapsed<g.delay||g.lost&&g.caught)continue;
  if(g.home<0){visible.push(g);continue}
  if(!g.settled)seated[g.home].push(g);
  else if(g.softStamp!==settledEpoch){fresh[g.home].push(g);g.softStamp=settledEpoch}
 }
 function drawMoulds(lists,c){
  for(let i=0;i<holes.length;i++){
   const list=lists[i];if(!list.length)continue;
   const h=holes[i];c.save();c.beginPath();
   moldContour.forEach(([x,z],k)=>{let p=project(h.x+x,0,h.z+z);if(k)c.lineTo(...p);else c.moveTo(...p)});
   c.closePath();c.clip();list.sort((a,b)=>depth(a.x,a.y,a.z)-depth(b.x,b.y,b.z));for(let g of list)drawGrain(g,c);c.restore();
  }
 }
 drawMoulds(fresh,sc);ctx.drawImage(settledCache,0,0,cw,ch);drawMoulds(seated,ctx);
 // Split the long blade into narrow sections for painter sorting. This avoids
 // the old fallback drawing the entire blade over every front-facing grain.
 let segments=[];
 for(let i=0;i<blade.length;i+=10){
  const [x,y,z,sx,sy,sz,r,g,b,ang]=blade.slice(i,i+10);
  const cuts=Math.max(1,Math.ceil(sz/.32));
  for(let j=0;j<cuts;j++){
   let offset=(j+.5)/cuts*sz-sz/2,px=x+Math.sin(ang)*offset,pz=z+Math.cos(ang)*offset;
   segments.push({x:px,y,z:pz,box:[px,y,pz,sx,sy,sz/cuts+.001,r,g,b,ang]});
  }
 }
 visible.push(...segments);visible.sort((a,b)=>depth(a.x,a.y,a.z)-depth(b.x,b.y,b.z));
 for(let g of visible){if(g.box){softCube(g.box,0);continue}drawGrain(g)}
}
function translated(a,offset){
 if(!offset)return a;
 const out=a.slice();for(let i=0;i<out.length;i+=10)out[i]+=offset;return out
}
// Blend the ambient colour as the old tray slides away. The next tray itself
// keeps its own colour, and the final frame already matches its background.
function sceneBackground(){
 const from=rgb(cfg.bg);
 if(phase!=="exit"||level>=levels.length-1)return from;
 const to=rgb(levels[level+1].bg);
 const exitDuration=(exitFrom+W+3)/(conveyorSpeed*1.65);
 const start=exitDuration*.12,end=exitDuration*.96;
 const blend=smooth((motionTime-start)/(end-start));
 return from.map((v,i)=>v+(to[i]-v)*blend);
}
function render(now){
 let bg=sceneBackground();
 if(gl){
  gl.clearColor(...bg,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 }else{
  ctx.fillStyle=cssColor(bg);ctx.fillRect(0,0,cw,ch);
  ctx.save();ctx.translate(ca*trayOffset*zoom,se*sa*trayOffset*zoom);renderTrayShadowSoft(bg);renderBaseSoft(bg)
 }
 if(gl){let shadows=[];for(let k=0;k<8;k++){let f=k/7;obj(shadows,.14,-moldDepth-.40-f*.004,.19,W+.4+f*.8,.012,D+.42+f*.65,shade(bg,.88+f*.105))}draw(cube,translated(shadows,trayOffset));draw(cube,translated(staticBoxes,trayOffset));draw(top,translated(surface,trayOffset));draw(wall,translated(inner,trayOffset));draw(bottom,translated(floors,trayOffset))}
 let blade=bladeBoxes(),pieces=[],elapsed=simElapsed;
 if(!gl){drawGrainsSoft(elapsed,blade);ctx.restore()}
 else{for(let g of grains){if(elapsed<g.delay||g.lost&&g.caught)continue;obj(pieces,g.x+trayOffset,g.y,g.z,g.sz,g.sz*.85,g.sz,g.color,g.ang)}draw(cube,pieces);draw(cube,translated(blade,trayOffset))}
 drawLossCup(collectedLoss,grains.length||108*moldCapacity,cfg.hole,now);
}
let recentPhysicsMs=0;
function loop(now){
 const dt=Math.min(.045,Math.max(0,(now-last)/1000));last=now;
 if(phase==="report"||phase==="complete"){requestAnimationFrame(loop);return}
 if(phase==="ready"){drawWelcome(now);requestAnimationFrame(loop);return}
 if(dt===0){requestAnimationFrame(loop);return}
 // One larger swept step on busy frames; use two small ones whenever
 // the device has spare time. Never accumulate a runaway catch-up queue.
 const count=dt>.023&&recentPhysicsMs<8?2:1,begin=performance.now();
 for(let i=0;i<count;i++){physics(dt/count,now);if(releaseAfterStroke)release();}
 recentPhysicsMs=recentPhysicsMs*.7+(performance.now()-begin)*.3;
 render(now);requestAnimationFrame(loop)
}

setup(0);requestAnimationFrame(loop);
