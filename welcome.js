// Original milk-cherub illustration, animated in the same soft style as the game.
const canvas=document.getElementById("welcome-art"), c=canvas.getContext("2d");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let start=null,lastFrame=0;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const out=t=>1-(1-clamp(t))**3;
const mix=(a,b,t)=>a+(b-a)*t;
function ellipse(x,y,rx,ry,fill,stroke,width=1){
 c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,Math.PI*2);
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function gradient(x0,y0,x1,y1,stops){const g=c.createLinearGradient(x0,y0,x1,y1);for(const [p,v] of stops)g.addColorStop(p,v);return g}
function path(fill,draw,stroke=null,width=1){c.beginPath();draw(c);c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function drop(x,y,s,stretch=1,opacity=1){
 c.save();c.translate(x,y);c.scale(s,stretch*s);c.globalAlpha=opacity;
 const g=gradient(-13,-20,15,20,[[0,"#fffef9"],[.58,"#f8f6f1"],[1,"#d4e5e9"]]);
 path(g,p=>{p.moveTo(0,-29);p.bezierCurveTo(-3,-13,-18,-5,-16,10);p.bezierCurveTo(-13,31,16,30,17,9);p.bezierCurveTo(18,-4,4,-17,0,-29)});
 ellipse(-5,5,4,8,"#ffffffbc");c.restore()
}
function cheese(x,y,rx,ry,thickness){
 c.save();c.translate(x,y);
 const side=gradient(0,ry,0,ry+thickness,[[0,"#faf5e8"],[.28,"#f8f3ec"],[.8,"#d8dfe0"],[1,"#c4d2d7"]]);
 ellipse(0,thickness+ry*.75,rx*.93,ry*.65,"#3074a627");
 path(side,p=>{p.moveTo(-rx,0);p.lineTo(rx,0);p.lineTo(rx,thickness);p.bezierCurveTo(rx,thickness+ry*.86,rx*.5,thickness+ry,0,thickness+ry);p.bezierCurveTo(-rx*.55,thickness+ry,-rx,thickness+ry*.86,-rx,thickness);p.closePath()});
 // Fine, irregular ridges suggest the bloomy rind without photorealism.
 c.save();c.beginPath();c.moveTo(-rx,0);c.bezierCurveTo(-rx,ry*.85,-rx*.55,ry,0,ry);c.bezierCurveTo(rx*.55,ry,rx,ry*.85,rx,0);c.lineTo(rx,thickness);c.bezierCurveTo(rx,thickness+ry*.86,rx*.5,thickness+ry,0,thickness+ry);c.bezierCurveTo(-rx*.55,thickness+ry,-rx,thickness+ry*.86,-rx,thickness);c.closePath();c.clip();
 for(let i=0;i<100;i++){const a=(i/99)*Math.PI,xx=-Math.cos(a)*rx,yy=Math.sin(a)*ry,wig=Math.sin(i*12.7),d=2+Math.sin(i*1.87)*1.5;c.beginPath();c.moveTo(xx,yy+3);c.bezierCurveTo(xx+d,yy+thickness*.25,xx+wig*4,yy+thickness*.67,xx+wig*3,yy+thickness+8);c.strokeStyle=i%3===0?"#ffffff66":"#aebfcb22";c.lineWidth=1.5+Math.abs(wig)*3;c.stroke()}
 c.restore();
 const top=c.createRadialGradient(-rx*.16,-ry*.25,5,0,0,rx);
 top.addColorStop(0,"#fffefa");top.addColorStop(.7,"#fbf8ef");top.addColorStop(1,"#e8e8e3");
 ellipse(0,0,rx,ry,top,"#fffdf1",2);
 // A few barely visible curd dimples and creamy highlights on the top.
 for(let i=0;i<34;i++){const a=i*2.399,rr=Math.sqrt((i+.5)/34)*.87;const xx=Math.cos(a)*rx*rr,yy=Math.sin(a)*ry*rr;ellipse(xx,yy,2+(i%4),.8+(i%3)*.35,"#c6c7bb16")}
 c.restore()
}
function ripple(x,y,rx,ry,t){
 if(t<=0||t>=1)return;
 c.save();c.globalAlpha=(1-t)*.65;c.lineWidth=3*(1-t)+.7;
 ellipse(x,y,rx*t,ry*t,null,"#d5dee0",c.lineWidth);
 ellipse(x,y-2,rx*t*.99,ry*t*.99,null,"#ffffff",c.lineWidth*.75);c.restore();
}
function splash(x,y,s,t){
 if(t<=0||t>=1)return;
 c.save();c.translate(x,y);c.scale(s,s);c.globalAlpha=1-ease((t-.72)/.28);
 const h=Math.sin(t*Math.PI)*89;
 const g=gradient(-20,-h,20,10,[[0,"#fff"],[.67,"#f9f8f0"],[1,"#c8dae0"]]);
 path(g,p=>{p.moveTo(-43,2);p.bezierCurveTo(-22,-7,-13,-h*.35,-8,-h*.72);p.quadraticCurveTo(0,-h*1.25,8,-h*.72);p.bezierCurveTo(13,-h*.35,22,-7,43,2);p.quadraticCurveTo(0,17,-43,2)});
 for(let i=0;i<7;i++){const a=i/6*Math.PI,dist=20+Math.sin(t*Math.PI)*67;drop(Math.cos(a)*dist,-Math.sin(a)*dist*.8,0.12+(i%3)*.055,.9,1-t)}
 c.restore()
}
function angel(x,y,s,rotation=0,opacity=1,flap=0){
 c.save();c.translate(x,y);c.rotate(rotation);c.scale(s,s);c.globalAlpha=opacity;
 const milk=gradient(-38,-60,40,90,[[0,"#fffefb"],[.54,"#f9f8f3"],[1,"#cbdde7"]]);
 const wing=gradient(-80,-40,40,80,[[0,"#fffdf7"],[.55,"#e7f2f4"],[1,"#bbd5e3"]]);
 for(const side of [-1,1]){
  c.save();c.translate(side*15,3);c.scale(side,1);c.rotate(side*flap);
  path(wing,p=>{p.moveTo(4,17);p.bezierCurveTo(16,-12,44,-25,64,-53);p.bezierCurveTo(72,-64,85,-55,80,-37);p.quadraticCurveTo(78,-23,67,-11);p.bezierCurveTo(87,-23,86,-4,74,8);p.quadraticCurveTo(68,18,55,24);p.bezierCurveTo(71,20,67,37,48,42);p.quadraticCurveTo(23,51,4,17)});
  c.strokeStyle="#fffaf4a0";c.lineWidth=3;c.lineCap="round";
  for(let i=0;i<3;i++){c.beginPath();c.moveTo(13,16+i*5);c.quadraticCurveTo(37,3+i*8,57,-19+i*17);c.stroke()}
  c.restore();
 }
 // A flowing, drop-shaped little robe, with outstretched milky arms.
 path(milk,p=>{p.moveTo(-22,-11);p.bezierCurveTo(-39,12,-32,37,-50,64);p.bezierCurveTo(-60,79,-33,76,-21,81);p.quadraticCurveTo(-1,94,12,81);p.bezierCurveTo(26,73,45,79,46,66);p.bezierCurveTo(27,42,37,12,20,-11);p.closePath()});
 path("#f8f7ef",p=>{p.moveTo(-23,0);p.quadraticCurveTo(-39,1,-57,-14);p.quadraticCurveTo(-65,-23,-70,-16);p.quadraticCurveTo(-72,-4,-57,8);p.quadraticCurveTo(-39,23,-25,17);p.closePath()});
 path("#f8f7ef",p=>{p.moveTo(23,0);p.quadraticCurveTo(39,1,57,-14);p.quadraticCurveTo(65,-23,70,-16);p.quadraticCurveTo(72,-4,57,8);p.quadraticCurveTo(39,23,25,17);p.closePath()});
 c.strokeStyle="#ffffff94";c.lineWidth=4;c.beginPath();c.moveTo(-8,26);c.quadraticCurveTo(-6,49,-17,71);c.stroke();
 ellipse(0,-27,31,30,milk);
 ellipse(-29,-25,6,9,"#f5f4ed");ellipse(29,-25,6,9,"#edf1ee");
 // Soft milk swirl on the forehead and a tiny smiling expression.
 path("#fffefa",p=>{p.moveTo(-29,-36);p.bezierCurveTo(-41,-58,-16,-68,2,-58);p.bezierCurveTo(19,-66,40,-49,30,-33);p.quadraticCurveTo(17,-48,7,-46);p.quadraticCurveTo(-5,-28,-29,-36)});
 c.lineWidth=2;c.strokeStyle="#86a4b2";c.lineCap="round";
 for(const xx of [-11,11]){c.beginPath();c.moveTo(xx-5,-26);c.quadraticCurveTo(xx,-21,xx+5,-26);c.stroke()}
 c.beginPath();c.moveTo(-5,-16);c.quadraticCurveTo(0,-11,5,-16);c.stroke();
 ellipse(-19,-18,5,3,"#ebc6c145");ellipse(19,-18,5,3,"#ebc6c145");
 ellipse(0,-69,25,7,null,"#fff9e9",4);
 c.restore()
}
export function drawWelcome(now){
 if(!c||canvas.clientWidth<1||canvas.clientHeight<1)return;
 if(start===null||now-lastFrame>800)start=now;lastFrame=now;
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio||1,2);
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
 c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
 const card=document.querySelector(".welcome .overlay-card"), top=card.offsetTop+card.offsetHeight+12;
 const x=w/2,y=Math.max(h*.82,Math.min(h*.89,top+65)),rx=Math.min(w*.465,820),ry=Math.max(26,Math.min(h*.088,rx*.21)),thick=h*.18;
 const available=Math.max(48,y-top),s=Math.max(.24,Math.min(1.38,available/260,w/320));
 const sceneTime=reduced.matches?3.5:((now-start)/1000)%10;
 cheese(x,y,rx,ry,thick);
 let t=sceneTime;
 if(t>=.22&&t<1.53){
  const u=clamp((t-.22)/1.31);drop(x,mix(top+12*s,y-1*s,u*u),.76*s,.86+u*.36);
 }
 if(t>=1.53){
  for(let i=0;i<4;i++){const u=(t-1.53-i*.18)/1.48;ripple(x,y,Math.min(rx*.70,213*s),Math.min(ry*.83,39*s),u)}
  splash(x,y,s,(t-1.53)/.8)
 }
 if(t>=1.94&&t<4.2){
  const u=out((t-1.94)/.78),pop=ease((t-3.98)/.22);
  const rise=Math.min(available*.63,146*s);
  const ay=y-18*s-rise*u+Math.sin((t-2.7)*3.2)*4*s*u;
  angel(x+Math.sin(t*2.1)*3*s,ay,s*(.20+.8*u)*(1+.15*pop),Math.sin(t*2.8)*.04,clamp((t-1.94)/.20)*(1-pop),Math.sin(t*5)*.045);
 }
 if(t>=4.03&&t<4.92){
  const u=clamp((t-4.03)/.89),centerY=y-18*s-Math.min(available*.63,146*s);
  for(let i=0;i<13;i++){const a=i*Math.PI*2/13,rr=(23+out(u)*98)*s;drop(x+Math.cos(a)*rr,centerY+Math.sin(a)*rr*.68+u*u*48*s,(.12+(i%4)*.045)*s,.9,1-u)}
  ripple(x,centerY,74*s,58*s,u)
 }
}
