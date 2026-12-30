'use strict';
const Paint=(()=>{
const {sin,cos,PI,min,max,hypot}=Math,T=PI*2;
const colors=[
 ['#ff9914','#ff5015','#e32020','#02b6c0','#ffdc56'],
 ['#56f9f7','#119dd9','#3543c7','#ff7854','#acfaff'],
 ['#ffacce','#ef4486','#95065f','#ffbc20','#ffe5a1'],
 ['#aa78f1','#753dce','#301877','#00ffcd','#ffee63']
];
function circle(c,x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,T);c.fill()}
function path(c,d,f,stroke,width=1){
 const p=new Path2D(d);
 if(f){c.fillStyle=f;c.fill(p)}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
}
function linear(c,x,y,a,b,stops){
 const g=c.createLinearGradient(x,y,a,b);
 stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));return g;
}
const halos=new Map();
function halo(c,x,y,r,color,alpha=1){
 if(!halos.has(color)){
  const cvs=document.createElement('canvas');cvs.width=cvs.height=160;const k=cvs.getContext('2d');
  const g=k.createRadialGradient(80,80,0,80,80,80);
  g.addColorStop(0,color);g.addColorStop(.32,color+'88');g.addColorStop(.65,color+'32');g.addColorStop(1,color+'00');k.fillStyle=g;k.fillRect(0,0,160,160);halos.set(color,cvs);
 }
 const a=c.globalAlpha;c.globalAlpha*=alpha;
 c.drawImage(halos.get(color),x-r,y-r,2*r,2*r);c.globalAlpha=a;
}
function shine(c,x,y,r,color,rot=0){
 c.save();c.translate(x,y);c.rotate(rot);c.scale(r,r);path(c,'M0-1Q.08-.08.8 0Q.08.08 0 1Q-.08.08-.8 0Q-.08-.08 0-1',color);c.restore();
}
function kite(c,x,y,size,angle,id,t,tail=true){
 const [a,b,d,e,g]=colors[id];
 c.save();c.translate(x,y);c.rotate(angle);c.scale(size/100,size/100);c.lineCap='round';c.lineJoin='round';
 if(tail){
  for(let i=0;i<3;i++){
   const xx=sin(t*5+i*.24)*9;
   path(c,'M0 41 q'+((i-1)*29+xx)+' 8 '+((i-1)*23+xx)+' 23 t'+(-xx*1.38)+' 19',null,[e,g,d][i],4.8);
  }
 }
 path(c,'M0-45 52-2Q19 24 0 45Q-29 11-52-2Z','#20083269','#20083280',7);
 path(c,'M0-46 52-3Q23 19 0 44Q-24 18-52-3Z',linear(c,0,-44,0,44,[d,b,a]),g,3.5);
 path(c,'M0-44 -49-3Q-19-21 0-22Z',d);
 path(c,'M0-44 49-3Q21-21 0-22Z',a);
 path(c,'M0-22Q-21-19-49-3Q-21 12 0 43Z',a);
 path(c,'M-30 12 20 21 0 42Z',b);
 path(c,'M0 42 21 21 0 17Z',d);
 for(let side of [-1,1]){
  c.save();c.scale(side,1);
  path(c,'M33-16 22-4 34 10 44 1 41-9Z','#fff0bf');
  path(c,'M39-11 31-4 40 5 46 1 41-4 45-7Z',e);c.restore();
 }
 path(c,'M0-46V43M-52-3Q0-42 52-3',null,'#872e1c',2.4);
 path(c,'M-1-45V41M-52-4Q0-44 52-4',null,g,1.5);
 for(let i of [-1,1]){
  c.save();c.translate(i*14,-4);
  if(t%4.1>3.96)c.scale(1,.14);
  path(c,'M-8 5Q-8-9-1-10Q7-10 8 5Z','#fff1d9','#4b1131',1.6);
  c.fillStyle='#37102e';c.beginPath();c.ellipse(1,-2.1,5.8,7.4,-.12,0,T);c.fill();
  circle(c,-1,-5.5,2.3,'#fff');circle(c,3,1,1,'#fff8d3');c.restore();
  c.beginPath();c.ellipse(i*20,5.2,5.6,2.6,-.17*i,0,T);c.fillStyle='#ef333e';c.fill();
 }
 path(c,'M-6 5Q-1 8 6 5Q4 20-3 14Q-6 11-6 5','#49112e');
 path(c,'M-3 12Q1 9 4 12Q1 18-3 12','#ff6682');
 path(c,'M0 44C-24 20-22 64 0 45C25 65 24 20 0 44',d,'#901938',1.5);circle(c,0,44,4.8,g);
 c.restore();
}
function bug(c,x,y,s,t,blue=false,dir=1){
 c.save();c.translate(x,y);c.scale(s*dir,s);
 const light=blue?'#5efbff':'#ffb81c';
 const base=blue?'#1dbaf1':'#ff9206';
 halo(c,0,5,56+sin(t*3.5)*7,light,.66);
 halo(c,-3,6,24,light,.93);
 c.rotate(.14*sin(t*2));
 const flutter=sin(t*33);
 for(let side of [-1,1]){
  c.save();c.scale(side,1);c.rotate(.34*flutter);
  path(c,'M0-5C4-27 23-32 20-18Q18-10 0-5',linear(c,4,-4,18,-23,['#ffc5c490','#fff8c8da']),'#fff3d9',1.5);
  path(c,'M1-6Q10-14 17-18',null,'#fff9dc',1);c.restore();
 }
 c.save();c.translate(-3,6);c.rotate(.54);
 c.beginPath();c.ellipse(0,0,10,14,0,0,T);
 c.fillStyle=linear(c,0,-8,0,14,[base,blue?'#a7ffff':'#fff563','#fffce4']);c.fill();
 c.strokeStyle='#fff4ba';c.lineWidth=1.7;c.stroke();
 path(c,'M-9 1Q0 8 9 1M-8 7Q-1 12 7 7',null,'#fffbde',2);c.restore();
 path(c,'M3-10Q1-19-4-18M7-10Q10-20 14-18',null,'#ffe39d',1.3);
 circle(c,4,-6,10.1,'#fff4af');circle(c,4,-6,9.1,base);
 for(let i of [-1,1]){circle(c,4.8+4.1*i,-8,2.85,'#351032');circle(c,4.2+4.1*i,-9.1,1,'#fff')}
 path(c,'M2.6-3Q5 .1 7.3-3',null,'#511332',1.5);
 shine(c,-13,13,4+cos(t*3)*2.5,'#fff7cf',.35);c.restore();
}
function cloud(c,x,y,s,t){
 c.save();c.translate(x,y);c.scale(s,s);c.lineJoin='round';c.lineCap='round';
 halo(c,0,0,69+sin(t*3)*5,'#ff215b',.63);
 c.save();c.rotate(t*.47);c.strokeStyle='#ff889e';c.lineWidth=1.3;c.setLineDash([5,8]);c.beginPath();c.arc(0,0,43,0,T);c.stroke();c.restore();
 path(c,'M-22 14C-41 13-42-9-26-12C-27-25-14-33-3-26C10-40 29-26 26-12C39-11 44 11 25 14Q11 18-22 14Z',linear(c,0,-30,0,17,['#b44f9d','#582258','#290d45']),'#ff859c',3);
 path(c,'M-27-14Q-23-31-7-24M0-27Q13-36 22-23',null,'#ffced0',2);
 path(c,'M-19-11 -4-4Q-20 6-19-11M19-11 4-4Q20 6 19-11','#fffae0','#ff356b',1.8);
 path(c,'M-5 6Q0 1 5 6',null,'#ff8b9b',2.3);
 c.translate(sin(t*8)*2,0);path(c,'M1 10-11 25-2 24-6 36 13 18 4 19 10 10Z','#ffea63','#ff924c',1.8);
 c.restore();
}
function lantern(c,x,y,r,lit,t){
 c.save();c.translate(x,y);c.scale(r/10,r/10);c.rotate(.12*sin(t*1.9+x));
 if(lit){halo(c,0,3,38+3*sin(x+t*4),'#ffb615',.95);halo(c,0,3,19,'#ffcd1d',.97)}
 c.fillStyle=lit?'#ffdd52':'#af739c';c.fillRect(-1,10,2,7);
 path(c,'M-5-8Q-14 1-5 10H5Q14 1 5-8Z',lit?linear(c,-9,0,9,0,['#ff5213','#ffe936','#ff6a12']):'#441339',lit?'#ffec84':'#c5909e',1.3);
 if(lit)path(c,'M-3-7Q-6 0-3 9M3-7Q6 0 3 9',null,'#fffa9e',1.3);
 path(c,'M-5-8H5M-5 10H5',null,lit?'#ffbe2d':'#ad6e91',3);
 c.restore();
}
return {halo,shine,kite,bug,cloud,lantern,colors,circle,path};
})();
