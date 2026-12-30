const test=require('node:test');
const assert=require('node:assert/strict');
const F=require('./dist/flight');
function square(x,y,r){return [{x:x-r,y:y-r},{x:x+r,y:y-r},{x:x+r,y:y+r},{x:x-r,y:y+r}]}
function frame(r,sec){for(let i=0;i<sec*60;i++)r.tick(1/60)}
function begin(w,h,daily=false,seed=291226){
 const r=new F.Round(w,h,daily,seed);
 frame(r,3);assert.equal(r.time,daily?45:60);
 const result=r.catch(square(w*.5,h*.5,r.b.guide));
 assert.equal(result.n,3);assert.equal(r.score,450);frame(r,.5);return r;
}
test('Crossed, near-closed and open paths',()=>{
 const s=square(150,150,100);
 assert.equal(F.isClosed(s,600,1),false);
 assert.equal(F.isClosed([...s,{x:75,y:67}],790,1),true);
 assert.ok(F.crossed([...s,{x:91,y:3}],1));
 assert.equal(F.crossed(s,1),undefined);
 assert.ok(F.contains(s,{x:150,y:150}));assert.ok(!F.contains(s,{x:0,y:0}));
 assert.ok(F.contains(s,{x:251,y:150},2));
});
test('Daily seeds repeat on matching screens and vary each day',()=>{
 const a=begin(900,600,true,20261229);
 assert.deepEqual(a.items,begin(900,600,true,20261229).items);
 assert.notDeepEqual(a.items,begin(900,600,true,20261230).items);
});
test('Mixed loops lose 3 seconds, storm-only loops create 3 blue targets, chains expire',()=>{
 const a=begin(1200,760),t=a.time,score=a.score;
 assert.equal(a.catch(square(600,380,800)).type,'mixed');
 assert.equal(a.score,score);assert.equal(a.chain,0);assert.equal(a.time,t-3);
 const storm=a.items.find(i=>i.kind==='cloud');
 assert.equal(a.catch(square(storm.x,storm.y,30)).type,'cleared');
 frame(a,.6);assert.equal(a.items.filter(i=>i.kind==='blue').length,3);
 const o=a.catch(square(600,380,800));
 assert.equal(o.n,12);assert.equal(o.blue,3);assert.equal(o.points,9600);
 assert.equal(a.stage,1);assert.equal(a.count,15);frame(a,4);assert.equal(a.chain,0);
});
test('Miss and time-out without winning, replay is clean',()=>{
 const a=begin(400,844,true);
 assert.equal(a.catch(square(20,20,10)).type,'empty');
 frame(a,45);assert.ok(a.ended&&!a.rush);
 assert.equal(a.catch(square(200,200,900)),undefined);
 assert.equal(new F.Round(400,844,false,2).count,0);
});
test('Landscapes, phones, tablets and rotated screens stay playable through the bonus round',()=>{
 for(let [w,h] of [[320,568],[390,844],[720,480],[844,390],[1363,936],[1920,1080]]){
  for(let seed=0;seed<10;seed++){
   const a=begin(w,h,seed%2===0,3882*seed);
   for(let j=0;j<34&&!a.ended;j++){
    if(j===8)a.resize(h,w);
    const {w:width,h:height}=a.b;
    frame(a,.75);
    for(let o of a.items)assert.ok(o.x>0&&o.y>0&&o.x<width&&o.y<height);
    const goal=a.items.find(o=>o.kind!=='cloud'&&o.age>.09);
    if(goal){const p=square(goal.x,goal.y,16*a.b.s);a.catch(p)}
   }
   assert.ok(a.rush,'30 fireflies reachable');assert.ok(a.count>=30);assert.ok(a.multiplier>=2);
   for(let i=0;i<125&&!a.ended;i++)a.tick(.5);
   assert.ok(a.ended);
  }
 }
});
test('Menu controls and graphics have unique document IDs',()=>{
 const html=require('node:fs').readFileSync('./dist/index.html','utf8');
 const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
 for(const [,src] of html.matchAll(/(?:src|href)="([^"#]+)"/g))assert.ok(require('node:fs').existsSync('dist/'+src));
});
