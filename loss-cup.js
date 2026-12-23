// A flat, high-contrast cutaway bucket. A perceptual scale makes small losses
// easy to see; the actual loss count is still tracked without approximation.
const cup=document.getElementById("loss-cup"),c=cup.getContext("2d");
let lastCount=-1,lastAccent="",arrival=-Infinity,burst=0,paintedIdle=false;
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const rng=n=>{let x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const shade=(hex,k)=>"#"+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*k).toString(16).padStart(2,"0")).join("");
export function resetLossCup(){lastCount=-1;lastAccent="";arrival=-Infinity;burst=0;paintedIdle=false}
function body(){
 c.beginPath();c.moveTo(20,37);c.bezierCurveTo(20,29,140,29,140,37);
 c.lineTo(122,113);c.bezierCurveTo(119,134,41,134,38,113);c.closePath();
}
function oval(x,y,rx,ry){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2)}
function cube(x,y,size,n){
 c.save();c.translate(x,y);c.rotate((rng(n+8)-.5)*.8);
 const v=size*.5;
 c.beginPath();c.roundRect(-v,-v,size,size,1.3);
 c.fillStyle=["#fff3d8","#f4e3c2","#fff9e8","#e8d5ae"][Math.floor(rng(n+1)*4)];
 c.fill();c.strokeStyle="#786348";c.lineWidth=.85;c.stroke();
 c.fillStyle="#c1a477";c.fillRect(-v+.8,v-size*.24,size-1.6,size*.19);
 c.fillStyle="#ffffffc5";c.fillRect(-v+1,-v+1,size-2,size*.15);c.restore();
}
const rows=[];
for(let row=0;row<10;row++){
 const y=119-row*8.15,half=38+row*1.35,n=Math.floor(half*2/8.4);
 const cells=[];
 for(let col=0;col<n;col++)cells.push({x:80-half+4.2+col*8.4,y,seed:row*101+col+1});
 cells.sort((a,b)=>rng(a.seed+99)-rng(b.seed+99));rows.push(...cells);
}
export function drawLossCup(count,total,accent,now){
 if(count!==lastCount){
  if(lastCount>=0&&count>lastCount){if(now-arrival>=360)arrival=now;burst=Math.min(6,Math.max(1,count-lastCount));}
  lastCount=count;paintedIdle=false;
  cup.setAttribute("aria-label",count===1?"Récipient : 1 grain de caillé récupéré":count?"Récipient : "+count+" grains de caillé récupérés":"Récipient vide");
 }
 if(lastAccent!==accent){lastAccent=accent;paintedIdle=false}
 const age=now-arrival,animating=!reduce&&age<360;
 if(!animating&&paintedIdle)return;
 paintedIdle=!animating;
 c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,160,140);
 const outline=shade(accent,.55),interior=shade(accent,.66);
 // Handle silhouette, shadow and bucket front.
 oval(81,132,48,5);c.fillStyle="#32483e24";c.fill();
 c.beginPath();c.moveTo(22,39);c.bezierCurveTo(10,4,149,4,139,39);
 c.strokeStyle=outline;c.lineWidth=4;c.lineCap="round";c.stroke();
 body();c.fillStyle=interior;c.fill();
 // Recessed mouth drawn behind the grains.
 oval(80,37,60,15);c.fillStyle=shade(accent,.49);c.fill();
 c.save();body();c.clip();
 const represented=Math.min(count,Math.ceil(rows.length*Math.pow(Math.min(1,count/Math.max(1,total)),.30)));
 for(let i=0;i<represented;i++){
  const p=rows[i],n=p.seed;
  cube(p.x+(rng(n+7)-.5)*2.1,p.y+(rng(n+4)-.5)*1.8,8.2+rng(n+2)*1.5,n);
 }
 c.restore();
 // Strong outline and rim stay legible on all four pastel backgrounds.
 body();c.strokeStyle=outline;c.lineWidth=3.1;c.stroke();
 c.beginPath();c.moveTo(29,55);c.lineTo(41,106);c.strokeStyle=accent;c.lineWidth=3.4;c.stroke();
 oval(80,37,60,15);c.strokeStyle=outline;c.lineWidth=4;c.stroke();
 c.beginPath();c.ellipse(80,37,57,12,0,.12,Math.PI-.12);c.strokeStyle=accent;c.lineWidth=3;c.stroke();
 if(animating)for(let i=0;i<burst;i++){
  const p=Math.max(0,Math.min(1,(age-i*26)/230));
  if(age<i*26||p>=1)continue;
  cube(60+rng(i+45)*40,4+35*p*p,9,i+111);
 }
}
