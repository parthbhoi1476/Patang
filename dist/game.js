'use strict';
(()=>{
const $=id=>document.getElementById(id), {sin,cos,PI,abs,max,min,round,hypot}=Math,TAU=PI*2;
const {distance,clamp}=Flight, {halo,shine,kite,bug,cloud,lantern,circle,path}=Paint;
const canvas=$('sky'),c=canvas.getContext('2d'), sheet=$('sheet'), panel=$('panel');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const formatter=new Intl.NumberFormat('en-US');
const number=n=>formatter.format(n), day=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
const icon=n=>'<svg aria-hidden="true" class="icon"><use href="#glyph-'+n+'"/></svg>';
let profile={best:0,day:'',dayBest:0,skin:0,swarm:0,wins:0,dailyWin:false,silent:false,highChain:0};
try{Object.assign(profile,JSON.parse(localStorage.getItem('patang:1')||'{}'))}catch{}
function save(){try{localStorage.setItem('patang:1',JSON.stringify(profile))}catch{}}
let W,H,D,S,screen='home',panelName='',stateBeforePause,run,dateKey,guideTime=0,clock=0,anim=0;
let pointer=null,active=null,line=[],length=0,hand=null,angle=0,desired=0,trail=[],spots=[],sparks=[],bursts=[],words=[],transits=[],rings=[];
let notice=0,hintTime=0,delay=0,tutorial,missed=0,newBest=false,unlockList=[],lastTick=performance.now();
const menu=$('menu'),hud=$('hud'),song=$('song');
const skins=[
 ['Suraj','Starter kite',()=>true],
 ['Neel','Loop 5 fireflies at once',()=>profile.swarm>=5],
 ['Gulab','Light up Jaipur',()=>profile.wins>0],
 ['Taara','Win a daily flight',()=>profile.dailyWin]
];

let audioContext,fxBus;
function audioInit(){
 try{
  if(!audioContext){
   const Audio=window.AudioContext||window.webkitAudioContext;
   audioContext=new Audio();
   fxBus=audioContext.createGain();fxBus.gain.value=.45;fxBus.connect(audioContext.destination);
  }
  if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
 }catch{}
}
function effect(name,n=1){
 if(profile.silent||!audioContext)return;
 const context=audioContext,start=context.currentTime;
 function chirp(f0,f1,duration,gain,type='sine',wait=0){
  const source=context.createOscillator(),amp=context.createGain(),t=start+wait;
  source.type=type;source.frequency.setValueAtTime(f0,t);source.frequency.exponentialRampToValueAtTime(f1,t+duration);
  amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(gain,t+.012);amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
  source.connect(amp);amp.connect(fxBus);source.start(t);source.stop(t+duration+.015);
 }
 if(name==='click')chirp(480,750,.13,.23);
 if(name==='draw')chirp(230,420,.15,.09);
 if(name==='miss')chirp(340,140,.2,.17);
 if(name==='catch')for(let i=0;i<min(6,n);i++)chirp(620+i*127,1030+i*123,.33,.23,'sine',i*.048);
 if(name==='bad'){chirp(155,45,.52,.18,'sawtooth');chirp(190,34,.55,.22,'triangle',.05)}
 if(name==='storm'){chirp(240,1150,.48,.27);chirp(440,1710,.4,.18,'sine',.14)}
 if(name==='lantern')chirp(1160,970,.41,.1);
 if(name==='tick')chirp(530,480,.11,.18,'triangle');
 if(name==='win')for(let i=0;i<7;i++)chirp(360+150*i,1300+150*i,.61,.15,'sine',i*.085);
}
function music(){
 if(!profile.silent&&['ready','play'].includes(screen)&&!document.hidden){
   song.volume=.34;song.play().catch(()=>{});
 }else song.pause();
}
function speakers(){
 for(const el of document.querySelectorAll('.speaker')){
   el.innerHTML=icon(profile.silent?'mute':'sound');
   el.setAttribute('aria-label',profile.silent?'Turn on sound':'Mute sound');el.title=el.getAttribute('aria-label');
 }
}
function toggleSound(){
 profile.silent=!profile.silent;audioInit();speakers();save();music();effect('click');
 const btn=$('pauseAudio');if(btn)btn.innerHTML=icon(profile.silent?'mute':'sound')+(profile.silent?'Sound off':'Sound on');
}
document.querySelectorAll('.speaker').forEach(el=>el.onclick=toggleSound);
function change(to){
 screen=to;document.body.dataset.screen=screen;
 hud.hidden=screen==='home'||screen==='result';
 menu.inert=screen!=='home';
}
function setSize(){
 pointer=null;
 W=innerWidth;H=innerHeight;D=min(devicePixelRatio||1,2,sqrtSafe(5000000/(W*H)));
 canvas.width=round(W*D);canvas.height=round(H*D);c.setTransform(D,0,0,D,0,0);
 S=Flight.bounds(W,H).s;
 spots=Array.from({length:round(min(155,W*H/7300))},()=>({x:Math.random()*W,y:Math.random()*H*.85,p:Math.random()*TAU,r:.55+Math.random()*1.55}));
 if(run&&screen!=='home'){
   resetPen();run.resize(W,H);hand=null;transits=[];rings=[];sparks=[];words=[];trail=[];
 }
}
function sqrtSafe(n){return Math.max(.65,Math.sqrt(n))}
window.addEventListener('resize',setSize);
function resetPen(){
 if(typeof active==='number'&&canvas.hasPointerCapture(active))canvas.releasePointerCapture(active);
 active=null;line=[];length=0;desired=0;
}
function info(id,title='',sub=''){
 const el=$(id);el.firstElementChild.textContent=title;el.lastElementChild.textContent=sub;
 el.style.opacity=title?'1':'0';
}
function hint(title,sub='',dur=3){hintTime=dur;info('hint',title,sub)}
function banner(title,sub='',time=2.6){
 notice=time;info('banner',title,sub);$('hint').style.opacity='0';
}
function clearPopups(){hintTime=notice=0;info('hint');info('banner')}
function closeSheet(){
 if(sheet.open)sheet.close();
 panelName='';panel.replaceChildren();tutorial=null;
}
function home(){
 closeSheet();resetPen();change('home');music();clearPopups();run=null;
 hand=null;trail=[];sparks=[];bursts=[];rings=[];transits=[];words=[];
 $('best').textContent=number(profile.best);$('kites').querySelector('img').style.filter=['','hue-rotate(168deg)','hue-rotate(300deg)','hue-rotate(235deg)'][profile.skin];
}
function popup(key,html,back=true){
 panelName=key;panel.innerHTML=(back?'<button id="closeSheet" class="round close" aria-label="Close">'+icon('cross')+'</button>':'')+html;
 if(back)$('closeSheet').onclick=backFromSheet;
 if(!sheet.open)sheet.showModal();
 sheet.scrollTop=0;
 const preferred=panel.querySelector('.primary, [aria-pressed=true]');preferred?.focus({preventScroll:true});
}
function backFromSheet(){
 if(panelName==='pause')resume();
 else if(panelName==='result')home();
 else if(panelName==='guidePaused')pauseMenu();
 else closeSheet();
}
sheet.addEventListener('cancel',e=>{e.preventDefault();backFromSheet()});
sheet.addEventListener('click',e=>{if(e.target===sheet&&panelName!=='result')backFromSheet()});
function button(id,title,img,primary=false){
 return '<button class="'+(primary?'primary':'plain')+'" id="'+id+'">'+(img?icon(img):'')+title+'</button>';
}
function guide(paused=false){
 popup(paused?'guidePaused':'guide','<h2 id="heading">How to play</h2><p>Loop <b>30 fireflies</b> to light up Jaipur before time runs out.</p>'+
 '<canvas class="example" id="example" width="680" height="202"></canvas>'+
 '<div class="tip">'+icon('check')+'<div><b>Drag with a mouse or finger.</b> Start anywhere, circle the fireflies and cross your trail or lift near the start.</div></div>'+
 '<div class="tip">'+icon('bolt')+'<div><b>Loop a storm cloud alone</b> for blue fireflies worth double. Mix clouds and fireflies and you lose 3 seconds.</div></div>'+
 '<div class="tip">'+icon('time')+'<div><b>Chain loops</b> within 3.8 seconds to score up to 5×. Reach 30 for a double-points finale.</div></div>'+
 '<p class="mini">Phone or desktop browser · On a trackpad, move the cursor and press Space to start or finish a loop. Esc pauses.</p>'+
 button('gotIt',paused?'Resume':'Play', 'play',true)+(paused?'':'<a class="watch" href="./demo.html">Watch the 28-second demo</a>'));
 tutorial=$('example').getContext('2d');
 $('gotIt').onclick=()=>paused?resume():start(false);
}
function daily(){
 const today=day(),score=today===profile.day?profile.dayBest:0;
 const date=new Date(today+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',timeZone:'UTC'});
 popup('daily','<div class="badge">'+icon('calendar')+date+'</div><h2 id="heading">Daily flight</h2>'+
 '<p>Catch <b>30 fireflies in 45 seconds</b> in faster winds. Today’s sky starts the same way on every try.</p>'+
 '<div class="result"><div><b>'+number(score)+'</b>Today’s best</div><div><b>Midnight</b>New sky · IST</div></div>'+
 button('startDaily','Fly today','play',true));
 $('startDaily').onclick=()=>start(true);
}
function wardrobe(){
 let html='<h2 id="heading">Your kites</h2><p>Choose a kite for your next flight.</p><div class="kiteRack">';
 skins.forEach(([name,goal,earned],i)=>{
  const selected=profile.skin===i;
  html+='<button class="skin" data-i="'+i+'" '+(earned()?'':'disabled')+' aria-pressed="'+selected+'">'+
   (selected?icon('check'):!earned()?icon('lock'):'')+'<canvas id="kite'+i+'" width="196" height="164"></canvas><b>'+name+'</b><span>'+(selected?'Flying now':earned()?'Select kite':goal)+'</span></button>';
 });
 popup('kites',html+'</div>'+button('done','Done','check',true));
 skins.forEach((_,i)=>{
   const el=$('kite'+i);kite(el.getContext('2d'),98,78,136,.17,i,0,false);
   el.parentNode.onclick=()=>{profile.skin=i;save();wardrobe()};
 });
 $('done').onclick=home;
}
function start(dailyMode){
 closeSheet();resetPen();clearPopups();change('ready');dateKey=day();
 const seed=dailyMode?Number(dateKey.replaceAll('-','')):Math.floor(Math.random()*4294967296);
 run=new Flight.Round(W,H,dailyMode,seed);
 hand=null;pointer=null;angle=0;guideTime=0;trail=[];sparks=[];bursts=[];rings=[];words=[];transits=[];
 missed=0;delay=0;anim=0;
 $('mode').textContent=dailyMode?'Daily':'Score';$('target').textContent='30';
 hint('Drag a loop around the fireflies','The timer starts after your first catch',Infinity);
 updateHUD();audioInit();try{song.currentTime=0}catch{}music();
}
function pauseMenu(){
 popup('pause','<h2 id="heading">Flight paused</h2><p><b>'+run.count+' fireflies</b> · '+Math.ceil(run.time)+' seconds left</p>'+
 button('resume','Resume','play',true)+'<div class="options">'+button('pauseAudio',profile.silent?'Sound off':'Sound on',profile.silent?'mute':'sound')+button('explain','How to play','help')+'</div>'+
 '<div class="options">'+button('again','Restart','again')+button('back','Home','home')+'</div>');
 $('resume').onclick=resume;$('again').onclick=()=>start(run.daily);$('back').onclick=home;$('pauseAudio').onclick=toggleSound;$('explain').onclick=()=>guide(true);
}
function pause(){
 if(!['play','ready'].includes(screen))return;
 stateBeforePause=screen;resetPen();change('paused');music();pauseMenu();
}
function resume(){
 closeSheet();change(stateBeforePause);lastTick=performance.now();music();
}
function finish(){
 if(screen!=='play')return;
 resetPen();change('end');clearPopups();delay=run.rush?1.6:.88;
 const before=skins.map(s=>s[2]());
 if(run.daily&&dateKey!==profile.day){profile.day=dateKey;profile.dayBest=0}
 const key=run.daily?'dayBest':'best';
 newBest=run.score>profile[key];
 if(newBest)profile[key]=run.score;
 profile.highChain=max(profile.highChain,run.bestChain);
 profile.swarm=max(profile.swarm,run.largest);
 if(run.rush){profile.wins++;if(run.daily)profile.dailyWin=true;effect('win');fireworks(4)}
 else effect('miss');
 unlockList=skins.filter((s,i)=>!before[i]&&s[2]()).map(s=>s[0]);
 save();music();
}
function result(){
 change('result');
 let headline=run.rush?'Jaipur glows!':'Night fell!';
 const summary=run.rush?run.count+' fireflies lit up the city.':(30-run.count)+' more firefl'+(run.count===29?'y':'ies')+' to light up Jaipur.';
 const key=run.daily?'dayBest':'best';
 const note=unlockList.length?'New kite'+(unlockList.length>1?'s':'')+' unlocked · '+unlockList.join(' & '):
   !run.rush?'Try looping a cloud on its own for bonus fireflies.':run.largest<5?'Catch 5 in one loop to unlock Neel.':!profile.dailyWin?'Win a daily flight to unlock Taara.':'Try to beat your best chain of '+profile.highChain+'.';
 popup('result','<div class="badge">'+icon(run.daily?'calendar':'cup')+(run.daily?'Daily flight':'Classic flight')+'</div><h2 id="heading">'+headline+'</h2><p>'+summary+'</p>'+
 '<div class="points">'+number(run.score)+'</div><b>'+(newBest?(run.daily?'New daily best!':'New best score!'):'Best · '+number(profile[key]))+'</b>'+
 '<div class="result"><div><b>'+run.count+'</b>Fireflies</div><div><b>'+run.largest+'</b>Biggest loop</div><div><b>'+run.bestChain+'</b>Best chain</div></div>'+
 '<p class="mini">'+note+'</p>'+button('retry','Play again','again',true)+'<div class="options">'+button('mainMenu','Home','home')+button('share','Share score','share')+'</div><div id="copy"></div>',false);
 $('retry').onclick=()=>start(run.daily);$('mainMenu').onclick=home;
 $('share').onclick=async()=>{
   const text='I caught '+run.count+' fireflies and scored '+number(run.score)+' in Patang'+(run.daily?' • Daily flight '+dateKey:'')+'! Can you beat my '+run.largest+' in a single loop? '+location.origin+'/';
   const b=$('share');
   try{
     if(!navigator.clipboard?.writeText)throw Error();
     await navigator.clipboard.writeText(text);b.innerHTML=icon('check')+'Copied!';
   }catch{
     if(!$('copy'))return;
     $('copy').innerHTML='<textarea aria-label="Copy your score" id="shareText" readonly></textarea>';
     $('shareText').value=text;$('shareText').select();
   }
 };
}
$('play').onclick=()=>start(false);$('daily').onclick=daily;$('kites').onclick=wardrobe;
$('helpBtn').onclick=()=>guide();$('pauseBtn').onclick=pause;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('blur',()=>{if(screen==='play'||active!==null)pause()});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!sheet.open){e.preventDefault();pause()}
 else if(e.key.toLowerCase()==='p'&&!e.repeat){if(screen==='paused')resume();else pause()}
 else if(e.key.toLowerCase()==='m'&&!e.repeat)toggleSound();
});
document.addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('.speaker,#pauseAudio')){audioInit();effect('click')}},true);
const fullscreen=$('fullscreen');
if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)fullscreen.hidden=true;
fullscreen.onclick=async()=>{
 const el=document.documentElement;
 try{
  if(document.fullscreenElement||document.webkitFullscreenElement)await(document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else await(el.requestFullscreen||el.webkitRequestFullscreen).call(el);
 }catch{popup('full','<h2 id="heading">Full screen</h2><p>Open the game in its own browser tab for full-screen play.</p>')}
};
function syncFullscreen(){
 const full=!!(document.fullscreenElement||document.webkitFullscreenElement);
 fullscreen.innerHTML=icon(full?'exit':'full');fullscreen.setAttribute('aria-label',full?'Exit full screen':'Full screen');
}
document.addEventListener('fullscreenchange',syncFullscreen);document.addEventListener('webkitfullscreenchange',syncFullscreen);
function lamp(index){
 const n=W/H<.9?3:W/H>2?5:3;
 const per=30/n,row=Math.floor(index/per),i=index%per;
 const x=(i+.5)/per;
 return {x:(row+x)*W/n,y:(.865+.055*sin(x*PI))*H,r:min(S*12,W/30*.385)};
}
function spray(x,y,color,n=12,force=1){
 if(reduced)n=Math.ceil(n*.32);
 for(let i=0;i<n;i++){
  const angle=TAU*(i+.3*Math.random())/n,v=(60+Math.random()*200)*force*S;
  const life=.31+Math.random()*.62;
  sparks.push({x,y,a:life,life,color,vx:v*cos(angle),vy:v*sin(angle),r:(1.4+Math.random()*3.9)*S,star:i%3===0});
 }
 if(sparks.length>530)sparks.splice(0,sparks.length-530);
}
function fireworks(n){
 for(let i=0;i<n;i++)bursts.push({x:(.12+Math.random()*.76)*W,y:(.17+Math.random()*.55)*H,life:i*.22+.05,color:['#ffc535','#ff7bd6','#78ffed','#ffe0b2'][i%4]});
}
function word(x,y,text,color='#fff594',size=25){
 words.push({x:clamp(x,76*S,W-76*S),y:clamp(y,108*S,H*.81),text,color,size,life:1.05});
}
function updateHUD(){
 const t=Math.ceil(run.time);
 const key=[run.count,run.score,t,run.chain,run.daily].join('/');
 $('comboBar').style.transform='scaleX('+run.chainTime/3.8+')';
 if(hud.dataset.current===key)return;
 hud.dataset.current=key;
 $('score').textContent=number(run.score);$('caught').textContent=run.count;
 $('meterFill').style.transform='scaleX('+min(1,run.count/30)+')';
 $('target').parentElement.querySelector('i').hidden=run.rush;
 $('target').textContent=run.rush?'· 2×':'30';
 $('clock').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
 $('clock').parentNode.classList.toggle('low',t<=10);
 $('combo').hidden=run.chain<2;
 if(run.chain>=2){
   $('multi').textContent=run.multiplier+'× combo';

 }
}
function catchLoop(p){
 const startCount=run.count,out=run.catch(p);
 if(!out)return;
 const centroid={x:0,y:0};
 for(let item of out.picked||p){centroid.x+=item.x;centroid.y+=item.y}
 const n=(out.picked||p).length;centroid.x/=n;centroid.y/=n;
 const {x,y}=centroid;
 rings.push({p,life:.55,kind:out.type});
 if(out.type==='mixed'){
  effect('bad');
  for(const o of out.picked)spray(o.x,o.y,'#ff6278',18);
  word(x,y-20*S,'−3 seconds','#ffada2',28);
  if(!reduced)$('flash').animate([{opacity:.63},{opacity:0}],{duration:410,easing:'ease-out'});
  banner('Storm mixed in!', 'Loop a cloud by itself to turn it blue.',2.1);
 }else if(out.type==='empty'){
  effect('miss');word(x,y,'Empty loop','#fff4ed',20);
  if(screen==='ready'){hand=null;hint('Circle the glowing fireflies','Start outside the dotted ring and loop back',Infinity)}
 }else{
  missed=0;clearPopups();
  const blue=out.type==='cleared';
  const tint=blue?'#6bfaff':'#ffe64d';
  effect(blue?'storm':'catch',n);
  word(x,y-25*S,'+'+number(out.points),blue?'#a8ffff':'#fff28b',clamp(24+n*2,26,37));
  if(n>=3&&!blue)word(x,y+10*S,n+' in one!', '#fff5e7',17);
  out.picked.forEach((o,i)=>{
   spray(o.x,o.y,o.kind==='blue'?'#5ffdff':tint,14);
   if(!blue){
    const k=(startCount+i)%30,to=lamp(k);
    transits.push({x:o.x,y:o.y,k,to,life:-i*.046,curve:(Math.random()-.5)*150*S});
   }
  });
  if(blue)banner('Storm flipped!', 'Blue fireflies score double',1.8);
  if(out.intro){
    change('play');
    banner('Light up 30 lanterns','Loop clouds alone. Mixed loops cost 3s.',4.6);
  }
  if(out.level){
    fireworks(out.level===3?5:1);
    if(out.level===1)banner('Amber rooftops','A second storm rolls in',2.15);
    if(out.level===2)banner('Palace skies','Just '+(30-run.count)+' more to light up Jaipur',2.15);
    if(out.level===3){
      effect('win');banner('Jaipur glows!','Keep looping for double points',3.25);
    }
  }
 }
 updateHUD();if(run.ended)finish();
}
function point(e){return {x:clamp(e.clientX,0,W),y:clamp(e.clientY,0,H)}}
function move(e){
 if(active!==e.pointerId && active!=='glide')return;
 const p=point(e),prev=line.at(-1),d=distance(prev,p);
 if(d<1.85)return;
 hand=p;line.push(p);length+=d;desired=clamp((p.x-prev.x)/max(6,d)*.55,-.55,.55);
 if(line.length>1000){line=line.filter((_,i)=>i%2===0)}
 if(length>85*S){
  const loop=Flight.crossed(line,S);
  if(loop){
    resetPen();catchLoop(loop);
    return;
  }
 }
}
// Trackpad option: Space toggles hands-free steering, no held mouse button.
function glide(e){
 if(e.code!=='Space'||e.repeat||sheet.open||!['ready','play'].includes(screen)||!pointer||e.target.closest('button'))return;
 e.preventDefault();
 if(active==='glide'){release();return}
 if(active!==null)return;
 active='glide';hand={...pointer};line=[hand];length=0;trail=[];effect('draw');
 if(run.ready)$('hint').style.opacity='0';
}
document.addEventListener('keydown',glide);
canvas.addEventListener('pointerdown',e=>{
 if(active==='glide'){release();return}
 if(active!==null||!['ready','play'].includes(screen)||e.button!==0)return;
 e.preventDefault();active=e.pointerId;canvas.setPointerCapture(active);
 hand=point(e);line=[hand];length=0;trail=[];effect('draw');
 if(screen==='ready')$('hint').style.opacity='0';
});
canvas.addEventListener('pointermove',e=>{
 pointer=point(e);
 if(e.pointerId!==active&&active!=='glide')return;
 const all=e.getCoalescedEvents?.();
 if(all?.length)for(const sample of all)move(sample);
 move(e);
});
canvas.addEventListener('pointerup',e=>{
 if(e.pointerId!==active)return;
 move(e);
 if(e.pointerId!==active)return;
 release();
});
function release(){
 const p=line,l=length;resetPen();
 if(Flight.isClosed(p,l,S))catchLoop(p);
 else{
  missed++;effect('miss');
  if(screen==='ready'){
    hand=null;guideTime=0;
    hint('Draw a full circle','Cross the glowing trail to close your loop',Infinity);
  }else{
    if(l>10)rings.push({p,life:.3,kind:'open'});
    if(missed<3)word(hand.x,hand.y-37*S,'Close the loop','#ffeed0',19);
    else banner('Cross your trail','Release near the starting point.',2.4);
  }
 }
}
function cancel(e){
 if(e.pointerId===active){
  resetPen();
  if(screen==='ready'){hand=null;hint('Drag a loop around the fireflies','The timer starts after your first catch',Infinity)}
 }
}
canvas.addEventListener('lostpointercapture',cancel);canvas.addEventListener('pointercancel',cancel);
canvas.oncontextmenu=e=>e.preventDefault();
function drawSky(homeScreen){
 const t=reduced?0:clock;
 if(!homeScreen){
  const dark=run?min(1,run.elapsed/run.duration):0;
  const g=c.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'rgba(12,14,79,'+(dark*.66)+')');g.addColorStop(.8,'rgba(24,20,101,'+(dark*.47)+')');g.addColorStop(1,'rgba(12,5,60,'+(dark*.56)+')');
  c.fillStyle=g;c.fillRect(0,0,W,H);
  if(run?.rush){
   const lift=c.createLinearGradient(0,H,0,H*.58);
   lift.addColorStop(0,'rgba(255,166,22,.5)');lift.addColorStop(1,'rgba(255,76,49,0)');
   c.fillStyle=lift;c.fillRect(0,H*.58,W,H*.42);
  }
 }
 for(let i=0;i<spots.length;i++){
   const o=spots[i],x=o.x+sin(t*.31+o.p)*9,y=o.y+cos(t*.53+o.p)*8;
   const twinkle=.54+.43*sin(t*1.55+o.p*3);
   c.globalAlpha=twinkle*(homeScreen?.72:.86);
   if(i%6===0)shine(c,x,y,(3+o.r)*twinkle*S,'#fff2ae',.23);
   else circle(c,x,y,o.r*(homeScreen?.71:.59),'#ffedae');
 }
 c.globalAlpha=1;
 if(homeScreen){
  for(let i=0;i<19;i++){
   let p=((i*.7549+t*(.019+i*.0006))%1);
   let x=W*(.5+.48*sin(i*79.24))+S*32*sin(i*3.7+t*.73);
   let y=H*(.99-.68*p);
   const fade=sin(p*PI)**2;
   c.globalAlpha=fade;
   halo(c,x,y,10*S,'#ffaf0d',.94);circle(c,x,y,1.7*S,'#fff7a8');
  }
  c.globalAlpha=1;
 }
}
function lamps(){
 c.beginPath();
 for(let i=0;i<30;i++){
   const p=lamp(i);
   if(!i)c.moveTo(0,p.y-p.r*1.6);
   c.lineTo(p.x,p.y-p.r*.8);
   if(i===29)c.lineTo(W,p.y-p.r*1.6);
 }
 c.lineWidth=2*S;c.strokeStyle='#411134';c.stroke();
 for(let i=0;i<30;i++){
   const p=lamp(i),lit=i<run.count&&!transits.some(tr=>tr.k===i&&run.count<30);
   lantern(c,p.x,p.y,p.r,lit,anim);
 }
}
function linePath(p){
 c.beginPath();c.moveTo(p[0].x,p[0].y);for(let i=1;i<p.length;i++)c.lineTo(p[i].x,p[i].y);
}
function string(){
 if(line.length===0)return;
 const tint=Paint.colors[profile.skin][4];
 c.save();c.lineJoin='round';c.lineCap='round';
 const p=line[0],last=line.at(-1);
 if(line.length>2){
  const close=Flight.isClosed(line,length,S);
  if(close){
   linePath(line);c.fillStyle='#fff6a125';c.fill();
   c.beginPath();c.moveTo(p.x,p.y);c.lineTo(last.x,last.y);
   c.setLineDash([6*S,6*S]);c.strokeStyle='#fffcd6';c.lineWidth=2.4*S;c.stroke();c.setLineDash([]);
  }
  linePath(line);
  c.shadowBlur=15*D*S;c.shadowColor=tint;c.lineWidth=6.7*S;c.strokeStyle='#ff8b1380';c.stroke();
  c.shadowBlur=0;c.lineWidth=4.4*S;c.strokeStyle=tint;c.stroke();
  c.lineWidth=1.9*S;c.strokeStyle='#fffada';c.stroke();
  for(let i=3;i<line.length;i+=4){
    let pt=line[i];circle(c,pt.x+sin(i*1.1)*7*S,pt.y+cos(i*2.5)*7*S,S*(1.25+sin(i+anim*8)),tint);
  }
 }
 halo(c,p.x,p.y,24*S,tint);
 circle(c,p.x,p.y,7*S,'#fff9d9');circle(c,p.x,p.y,4.1*S,tint);
 c.restore();
}
function drawGuide(){
 const {cx,cy,guide:r}=run.b;
 const turn=min(1,(guideTime%3.35)/2.8),a0=-PI*.64,a=a0+TAU*turn;
 c.save();c.lineCap='round';c.setLineDash([6*S,10*S]);c.lineDashOffset=-guideTime*7;
 c.beginPath();c.arc(cx,cy,r,0,TAU);c.lineWidth=2.4*S;c.strokeStyle='#fff9d1ac';c.stroke();c.setLineDash([]);
 c.beginPath();c.arc(cx,cy,r,a0,a);c.lineWidth=3.5*S;c.strokeStyle='#ffea79';c.stroke();
 c.lineWidth=1.5*S;c.strokeStyle='#fffdf4';c.stroke();
 let x=cx+cos(a)*r,y=cy+sin(a)*r;
 halo(c,x,y,24*S,'#ffd336');circle(c,x,y,6*S,'#fffce5');
 c.translate(x+2*S,y+4*S);c.scale(S,S);c.rotate(-.3);
 path(c,'M0 16V1C0-5 8-5 8 1V12C9 8 15 8 16 13C18 9 23 11 24 15C28 12 32 15 32 19V30L26 40H8L-9 22Q-12 16-6 16L0 21Z','#fffff7','#381445',2.7);
 c.restore();
 return {x:min(W-49*S,cx+r*1.5),y:cy-r*.93};
}
function drawFx(dt){
 for(const o of bursts){if((o.life-=dt)<=0)spray(o.x,o.y,o.color,52,1.55)}
 bursts=bursts.filter(o=>o.life>0);
 for(let o of rings){
   o.life-=dt;
   if(o.life<=0)continue;
   const col=o.kind==='mixed'?'#ff6c87':o.kind==='cleared'?'#55f5ff':o.kind==='light'?'#ffed83':'#ffd6ed';
   c.save();c.globalAlpha=o.life*1.65;
   linePath(o.p);if(o.kind!=='open'){c.closePath();c.fillStyle=col+'42';c.fill()}
   c.lineJoin='round';c.lineWidth=4*S;c.strokeStyle=col;c.stroke();c.restore();
 }
 rings=rings.filter(o=>o.life>0);
 for(let o of transits){
   o.life+=dt*1.4;
   if(o.life<0)continue;
   if(o.life>=1){spray(o.to.x,o.to.y,'#ffda45',6,.51);effect('lantern');continue}
   const p=o.life*o.life;
   const x=o.x+(o.to.x-o.x)*p+sin(p*PI)*o.curve;
   const y=o.y+(o.to.y-o.y)*p-sin(p*PI)*65*S;
   const col='#ffd630';
   halo(c,x,y,30*S,col);circle(c,x,y,6*S,'#fffaba');shine(c,x,y,13*S,'#fffeda',p*PI);
   if(!reduced)sparks.push({x,y,life:.24,a:.24,color:col,vx:0,vy:0,r:3*S});
 }
 transits=transits.filter(o=>o.life<1);
 for(const o of sparks){
   if((o.life-=dt)<=0)continue;
   const t=o.life/o.a;
   o.vx*=Math.exp(-dt*2.8);o.vy=o.vy*Math.exp(-dt*2)+S*dt*100;
   o.x+=o.vx*dt;o.y+=o.vy*dt;
   c.globalAlpha=min(1,2*t);
   if(o.star)shine(c,o.x,o.y,(.4+t)*o.r*2,o.color,clock*2+o.x);
   else circle(c,o.x,o.y,o.r*t,o.color);
 }
 c.globalAlpha=1;sparks=sparks.filter(o=>o.life>0);
 for(const o of words){
   if((o.life-=dt)<=0)continue;
   const f=1.05-o.life;
   c.save();c.translate(o.x,o.y-f*53*S);c.globalAlpha=min(1,o.life*3);
   const k=1+.125*sin(min(1,f/.32)*PI);c.scale(k,k);
   c.font='700 '+(S*o.size)+'px Nunito, sans-serif';c.textAlign='center';c.lineJoin='round';
   c.strokeStyle='#341046';c.lineWidth=6*S;c.strokeText(o.text,0,0);
   c.fillStyle=o.color;c.fillText(o.text,0,0);c.restore();
 }
 words=words.filter(o=>o.life>0);
}
function drawKite(dt,point){
 if(!point)return;

 if(!reduced){
  trail.unshift({x:point.x,y:point.y});trail.length=min(12,trail.length);
  for(let i=trail.length-1;i>0;i--){
   const o=trail[i];c.globalAlpha=.6*(1-i/trail.length);circle(c,o.x,o.y,3*S,'#fff397');
  }
  c.globalAlpha=1;
 }
 angle+=(desired-angle)*(1-Math.exp(-dt*15));
 let bob=active!==null||reduced?0:sin(anim*2.3)*4*S;
 const scale=(active!==null?64:82)*S;
 c.save();
 c.translate(point.x,point.y+bob);
 if(active===null)c.globalAlpha=run.ready?1:(run.items.some(o=>distance(o,point)<73*S)?.22:.82);
 kite(c,0,0,scale,angle+.105*sin(anim*2.9),profile.skin,anim);c.restore();
}
function drawGame(dt){
 drawSky(false);lamps();
 if(screen!=='result'){
   for(let o of run.items){
     const scale=S*min(1,.35+o.age*3.7);
     c.globalAlpha=min(1,o.age*6);
     if(o.kind==='cloud')cloud(c,o.x,o.y,scale,anim+o.phase);
     else bug(c,o.x,o.y,scale*(run.ready?1.12:1),anim+o.phase,o.kind==='blue',sin(o.id*31)>=0?1:-1);
   }
   c.globalAlpha=1;
   let point=hand;
   if(run.ready&&active===null)point=drawGuide();
   if(!point)point={x:W*.15,y:H*.47};
   string();drawFx(dt);drawKite(dt,point);
 }else drawFx(dt);
}
function illustrate(){
 if(!tutorial)return;
 const p=tutorial;
 p.setTransform(2,0,0,2,0,0);p.clearRect(0,0,340,101);
 const a=-PI*.7+TAU*min(1,(clock%3)/2.4);
 bug(p,70,53,.69,clock);bug(p,102,56,.71,clock+1,false,-1);
 p.beginPath();p.ellipse(86,51,57,40,0,-PI*.7,a);p.lineWidth=2.7;p.strokeStyle='#ffdf64';p.stroke();
 kite(p,86+57*cos(a),51+40*sin(a),36,.18,profile.skin,clock,false);
 p.fillStyle='#eed9ff33';p.fillRect(171,17,1.5,68);
 if(clock%3<2.4){
  cloud(p,254,50,.67,clock);
  p.beginPath();p.arc(254,50,40,-PI*.7,a);p.lineWidth=2.7;p.strokeStyle='#72fafa';p.stroke();
  circle(p,254+40*cos(a),50+40*sin(a),4,'#fffed4');
 }else for(let i=0;i<3;i++)bug(p,221+i*34,52+10*sin(i*4),.71,clock+i,true);
}
let displayT=-1;
function frame(now){
 let rawDt=max(0,(now-lastTick)/1000);
 lastTick=now;
 if(rawDt>1.8&&screen==='play')pause();
 const dt=min(.08,rawDt);
 clock+=dt;
 if(screen!=='paused'){
  c.clearRect(0,0,W,H);
  if(screen==='home')drawSky(true);
  else{
   anim+=dt;
   if(screen==='ready')guideTime+=dt;
   if(screen==='play'){
    const t0=Math.ceil(run.time);
    run.tick(min(rawDt,.5),active!==null);
    if(Math.ceil(run.time)<t0&&run.time<=10)effect('tick');
    if(displayT!==Math.ceil(run.time)||run.chainTime>0||!$('combo').hidden){
      displayT=Math.ceil(run.time);updateHUD();
    }
    if(run.ended)finish();
   }
   if(screen==='end'&&(delay-=dt)<=0)result();
   if(hintTime>0&&(hintTime-=dt)<=0)info('hint');
   if(notice>0&&(notice-=dt)<=0){info('banner');if(hintTime>0)$('hint').style.opacity='1'}
   drawGame(dt);
  }
 }
 if(tutorial)illustrate();
 requestAnimationFrame(frame);
}
setSize();speakers();home();bug($('bug').getContext('2d'),40,41,1.36,.37);
requestAnimationFrame(frame);
})();
