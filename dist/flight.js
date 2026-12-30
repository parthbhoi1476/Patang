/* Patang — deterministic flight rules, independent of the drawing surface. */
'use strict';
const Flight = (() => {
  const TAU = 2 * Math.PI, {sin,cos,hypot,abs,min,max}=Math;
  const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const clamp=(x,a,b)=>max(a,min(x,b));
  function randomSource(seed) {
    return () => {
      seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
      return seed/4294967296;
    };
  }
  function area(p){
    let twice=0;
    for(let i=0,j=p.length-1;i<p.length;j=i++) twice+=(p[j].x*p[i].y-p[i].x*p[j].y);
    return abs(twice)/2;
  }
  // Use winding parity and a narrow tolerance band for fireflies on the stroke.
  function contains(p,o,edge=0){
    let inside=false;
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const a=p[j],b=p[i], dx=b.x-a.x, dy=b.y-a.y;
      if((a.y>o.y)!=(b.y>o.y) && o.x < (o.y-a.y)*dx/dy+a.x)inside=!inside;
      if(edge){
        const t=clamp(((o.x-a.x)*dx+(o.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
        if((a.x+t*dx-o.x)**2+(a.y+t*dy-o.y)**2<=edge*edge)return true;
      }
    }
    return inside;
  }
  // Exact segment intersection allows quick and uneven mouse or finger strokes.
  function crossed(p,unit){
    const a=p.at(-2),b=p.at(-1), dx=b.x-a.x, dy=b.y-a.y;
    if(p.length<4)return;
    for(let i=0;i<p.length-3;i++){
      const c=p[i],d=p[i+1],u=d.x-c.x,v=d.y-c.y;
      const det=dx*v-dy*u;
      if(abs(det)<1e-7)continue;
      const t=((c.x-a.x)*v-(c.y-a.y)*u)/det;
      const s=((c.x-a.x)*dy-(c.y-a.y)*dx)/det;
      if(t>=0&&t<=1&&s>=0&&s<=1){
        const loop=[{x:a.x+t*dx,y:a.y+t*dy},...p.slice(i+1,-1)];
        if(area(loop)>400*unit*unit)return loop;
      }
    }
  }
  function isClosed(p,len,unit){
    if(p.length<3 || len<72*unit)return false;
    const d=distance(p[0],p.at(-1));
    return d<max(38*unit,min(150*unit,len*.215)) && area(p)>340*unit*unit;
  }
  function bounds(w,h){
    const s=clamp(min(w,h)/675,.73,1.55), narrow=w/h<.9;
    const top=max(h*.22,min(h*.32,(narrow?116:125)*s));
    const bottom=h*.773;
    return {w,h,s,top,bottom,cx:w/2,cy:(top+bottom)/2,guide:min(116*s,.265*w,(bottom-top)*.335)};
  }
  class Round {
    constructor(w,h,daily,seed){
      this.b=bounds(w,h);this.rnd=randomSource(seed);
      this.daily=daily;this.time=daily?45:60;this.duration=this.time;
      this.elapsed=0;this.ready=true;this.ended=false;
      this.score=0;this.count=0;this.chain=0;this.chainTime=0;
      this.bestChain=0;this.largest=0;this.storms=0;this.mixed=0;
      this.items=[];this.pending=[];this.rush=false;this.serial=0;
      this.setIntro();
    }
    setIntro(){
      const {cx,cy,guide}=this.b;
      this.items=Array.from({length:3},(_,i)=>({
        x:cx+.43*guide*cos(-Math.PI/2+i*TAU/3),y:cy+.385*guide*sin(-Math.PI/2+i*TAU/3),
        phase:i*2,age:1,kind:'light',id:i
      }));
    }
    resize(w,h){
      const {w:oldW,top,bottom}=this.b;
      this.b=bounds(w,h);
      if(this.ready){this.setIntro();return;}
      for(const o of this.items){
        o.x*=w/oldW;o.y=this.b.top+(o.y-top)/(bottom-top)*(this.b.bottom-this.b.top);
        o.homeX=o.x;o.homeY=o.y;
      }
      for(const p of this.pending)if(p.at){
        p.at={x:p.at.x*w/oldW,y:this.b.top+(p.at.y-top)/(bottom-top)*(this.b.bottom-this.b.top)};
      }
    }
    get stage(){return this.count>=30?3:this.count>=20?2:this.count>=10?1:0;}
    get nCloud(){return [1,2,3,3][this.stage];}
    get nLight(){return this.rush?13:9;}
    get speed(){return [1,1.23,1.47,1.82][this.stage]*(this.daily?1.16:1);}
    get multiplier(){return min(this.chain,5)*(this.rush?2:1);}
    center(isCloud){
      const {w,h,s,top,bottom}=this.b;
      const margin=min(w*.2,s*91);
      let best,high=-Infinity;
      for(let i=0;i<32;i++){
        let p={x:margin+(w-2*margin)*this.rnd(),y:top+(bottom-top)*(.125+.75*this.rnd())};
        if(isCloud && this.items.length===0){p.x=w*.5;p.y=h*.49;}
        let value=1e4;
        for(let o of this.items){
          const d=distance(o,p);
          value=min(value,d/(isCloud===(o.kind==='cloud')?1:1.24));
        }
        if(value>high){best=p;high=value;}
        if(value>s*(isCloud?180:195))break;
      }
      return best;
    }
    spawn(kind,n,at){
      const {s,w,h,top,bottom}=this.b;
      const cloud=kind==='cloud',c=at||this.center(cloud);
      const a=this.rnd()*TAU, radius=min(44*s,w*.093,(bottom-top)*.191);
      const orbit=this.rnd()*TAU;
      for(let i=0;i<n;i++){
        const theta=a+TAU*i/n, spread=radius*(.68+this.rnd()*.42);
        const x=clamp(c.x+(n===1?0:cos(theta)*spread),48*s,w-48*s);
        const y=clamp(c.y+(n===1?0:sin(theta)*spread),top,bottom);
        this.items.push({kind,id:++this.serial,x,y,homeX:x,homeY:y,phase:this.rnd()*TAU,orbit:orbit+i*.42,age:0,
          range:s*(cloud?63+this.rnd()*45:35+this.rnd()*36),freq:.5+this.rnd()*.35});
      }
    }
    refill(initial=false){
      let clouds=0,lights=0;
      for(const o of this.items.concat(this.pending)){
        if(o.kind==='cloud')clouds++;
        else lights+=o.n||1;
      }
      for(;clouds<this.nCloud;clouds++){
        if(initial)this.spawn('cloud',1);
        else this.pending.push({kind:'cloud',delay:1.1+this.rnd()*.5,n:1});
      }
      for(;lights<this.nLight;){
        let n=min(this.nLight-lights,2+Math.floor(this.rnd()*3));
        if(initial)this.spawn('light',n);
        else this.pending.push({kind:'light',delay:.49+this.rnd()*.55,n});
        lights+=n;
      }
    }
    tick(dt,drawing=false){
      if(this.ready||this.ended)return;
      this.elapsed+=dt;
      this.time=max(0,this.time-dt);
      if(this.time===0){this.ended=true;return;}
      this.chainTime=max(0,this.chainTime-dt);
      if(!this.chainTime)this.chain=0;
      const {w,top,bottom,s}=this.b;
      for(let i=this.pending.length-1;i>=0;i--){
        const p=this.pending[i];
        p.delay-=dt;
        if(p.delay<=0 && !(drawing && p.kind==='cloud')){
          this.spawn(p.kind,p.n,p.at);this.pending.splice(i,1);
        }
      }
      for(let o of this.items){
        const isCloud=o.kind==='cloud';
        o.age+=dt;
        const t=o.age*o.freq*this.speedFactor(o),r=o.range;
        let x=o.homeX+r*(sin(t+o.orbit)-sin(o.orbit))*.8;
        let y=o.homeY+r*(cos(t*1.21+o.phase)-cos(o.phase))*.55;
        const fade=min(1,o.age/.5);
        for(let b of this.items){
          if(b===o)continue;
          const isOtherCloud=b.kind==='cloud';
          const d=distance(o,b)||.01;
          const gap=s*(isCloud&&isOtherCloud?142:isCloud||isOtherCloud?87:46);
          if(d<gap){
            const push=(gap-d)*(isCloud&&!isOtherCloud?.18:!isCloud&&isOtherCloud?1.5:.63);
            x+=(o.x-b.x)/d*push;y+=(o.y-b.y)/d*push;
          }
        }
        const weight=1-Math.exp(-dt*(isCloud?2.25:5)*fade);
        o.x=clamp(o.x+(x-o.x)*weight,45*s,w-45*s);
        o.y=clamp(o.y+(y-o.y)*weight,top,bottom);
      }
    }
    speedFactor(o){
      if(!o.baseSpeed)o.baseSpeed=this.speed;
      return o.baseSpeed;
    }
    catch(p){
      if(this.ended)return;
      const s=this.b.s;
      const picked=this.items.filter(o=>o.age>.085&&contains(p,o,o.kind==='cloud'?0:10*s));
      if(!picked.length)return {type:'empty'};
      const clouds=picked.filter(o=>o.kind==='cloud'),n=picked.length;
      if(clouds.length&&n>clouds.length){
        this.chain=this.chainTime=0;this.mixed++;
        this.time=max(0,this.time-3);
        if(!this.time)this.ended=true;
        return {type:'mixed',picked:clouds};
      }
      const intro=this.ready,prior=this.stage;
      this.items=this.items.filter(o=>!picked.includes(o));
      if(intro){this.ready=false;this.items=[];}
      this.chain++;this.chainTime=3.8;this.bestChain=max(this.bestChain,this.chain);
      const mult=this.multiplier;
      let points=0,blue=0;
      if(clouds.length){
        this.storms+=n;points=150*n*mult;
        for(let o of clouds){
          this.pending.push({kind:'blue',n:3,delay:.32,at:{x:o.x,y:o.y}});
          this.pending.push({kind:'cloud',n:1,delay:5});
        }
      }else{
        blue=picked.filter(o=>o.kind==='blue').length;
        points=(100*(n+blue)+25*n*(n-1))*mult;
        this.largest=max(this.largest,n);this.count+=n;
        if(this.count>=30)this.rush=true;
      }
      this.score+=points;
      this.refill(intro);
      return {type:clouds.length?'cleared':'light',picked,n,blue,points,mult,intro,level:this.stage>prior?this.stage:0};
    }
  }
  return {Round,area,distance,crossed,isClosed,contains,clamp,bounds,randomSource};
})();
if(typeof module!=='undefined')module.exports=Flight;
