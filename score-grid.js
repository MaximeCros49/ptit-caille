// A quiet, local canvas effect for the scorebook. No pointer data is stored.
const canvas=document.getElementById("score-grid"), ctx=canvas.getContext("2d"),report=document.getElementById("report");
const spacing=12, lifespan=2050, cells=new Map(), reduced=matchMedia("(prefers-reduced-motion: reduce)");
let raf=0,w=0,h=0,ratio=1;
function fit(){
 w=innerWidth;h=innerHeight;ratio=Math.min(devicePixelRatio||1,2);
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
 ctx.setTransform(ratio,0,0,ratio,0,0);cells.clear();
}
function colorFor(x,y){
 const seed=Math.abs(Math.sin(x*12.9898+y*78.233)*43758.5453)%1;
 return [Math.round(20+seed*69),Math.round(103+seed*66),Math.round(183+seed*52)];
}
function draw(now){
 raf=0;if(!ctx||report.hidden){cells.clear();return}
 ctx.clearRect(0,0,w,h);
 for(const [key,cell] of cells){
  const age=(now-cell.time)/lifespan;
  if(age>=1){cells.delete(key);continue}
  const fade=(1-Math.max(0,age))**1.65;
  const [r,g,b]=cell.color;
  ctx.fillStyle="rgba("+r+","+g+","+b+","+(cell.strength*fade)+")";
  ctx.fillRect(cell.x*spacing+1,cell.y*spacing+1,spacing-1,spacing-1);
 }
 if(cells.size)raf=requestAnimationFrame(draw);
}
function light(x,y){
 if(!ctx||report.hidden||reduced.matches)return;
 if(w!==innerWidth||h!==innerHeight)fit();
 const ix=Math.floor(x/spacing),iy=Math.floor(y/spacing),now=performance.now();
 for(let dx=-6;dx<=6;dx++)for(let dy=-6;dy<=6;dy++){
  const cx=ix+dx,cy=iy+dy;
  const distance=Math.hypot((cx+.5)*spacing-x,(cy+.5)*spacing-y)/spacing;
  if(distance>5.6||cx<0||cy<0||cx*spacing>w||cy*spacing>h)continue;
  const strength=Math.max(0,1-distance/5.8)**1.25;
  const accent=(Math.sin(cx*73+cy*19)*.5+.5)*.33+.48;
  const alpha=strength*accent;
  if(alpha<.022)continue;
  const key=cx+":"+cy,existing=cells.get(key);
  const old=existing?existing.strength*Math.max(0,1-(now-existing.time)/lifespan)**1.65:0;
  if(old>alpha)continue;
  cells.set(key,{x:cx,y:cy,time:now,strength:alpha,color:colorFor(cx,cy)});
 }
 if(!raf)raf=requestAnimationFrame(draw);
}
window.addEventListener("pointermove",e=>{if(e.pointerType!=="touch")light(e.clientX,e.clientY)},{passive:true});
window.addEventListener("resize",()=>{if(ctx&&!report.hidden)fit()},{passive:true});
new MutationObserver(()=>{
 if(!ctx)return;
 if(report.hidden){cells.clear();if(raf)cancelAnimationFrame(raf);raf=0;ctx.clearRect(0,0,w,h)}
 else fit();
}).observe(report,{attributes:true,attributeFilter:["hidden"]});
