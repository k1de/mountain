'use strict';
const assert=require('node:assert/strict');
const {World,DT,X,Y}=require('../src/world.js');
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const digest=data=>crypto.createHash('sha256').update(data).digest('hex');
const sources=['game.html','i18n.js','powers.js','world.js','life.js','ranges.js','paint.js','ui.js','sound.js','style.css','snowwhite.js','art/snow.js','art/gora.js','art/foley.js'];
const files=Object.fromEntries(sources.map(f=>[f,digest(fs.readFileSync(path.join(__dirname,'../src',f)))]));
function geometry(w){
 const used=new Set();
 assert(w.rooms.filter(r=>r.k==='forge').length<=1);
 for(const r of w.rooms)for(let p=r.p-2;p<=r.p+2;p++){
  assert(!used.has(p)&&w.cells[p].open&&!w.cells[p].ladder&&Y(p)===r.y,w.seed+' geometry '+p);
  used.add(p)
 }
 for(const v of Object.values(w.stock))assert(v>=0&&Number.isInteger(v),'stock');
 assert(w.cells.every(c=>c.wet>=0&&c.wet<=10));
 assert(w.events.length<=80&&w.annals.length<=16&&w.past.length<=20)
}
const sample=w=>({time:w.t,people:w.alive.length,builds:w.planCount,flips:w.flips,trade:w.metrics.trade,tools:w.metrics.tools,ore:w.metrics.mined,rooms:w.rooms.map(r=>[r.k,r.x,r.y,r.level,r.use])});
function hour(seed){
 const w=new World(seed),original=w.people.slice(0,2),stats=new Map(),moving=new Set(),marks=[],waits=[],misses=[];
 const left=new Map(),progress=new Map(),departures=[],refits=[],stalls=[],restarts=[],prevJobs=new Map();let total=0,idle=0,longest=0,oldTrades=0,prev=w.trade,lateTrade=0;
 for(let tick=0;tick<3600/DT&&w.status==='alive';tick++){
  const beforeFlips=w.flips,oldSite=w.plan?.old?.p;
  w.step();
  if(w.flips!==beforeFlips)assert.equal(oldSite,w.rooms.at(-1).p);
  if(w.flips!==beforeFlips)refits.push({time:w.t,title:w.events.filter(x=>x.title==='Новый облик').at(-1).text,place:w.rooms.at(-1).p});
  if(prev&&!w.trade)oldTrades++;
  prev=w.trade;
  for(const d of w.people){
   if(d.gone){if(!departures.some(e=>e.id===d.id))departures.push({id:d.id,name:d.name,reason:d.gone,t:w.t,food:w.stock.food+w.stock.soup,reachable:w.tree(d.p).dist[w.home]<1000});continue}
   if(d.job){
    let st=progress.get(d.id);
    if(!st||st.n!==d.done||st.p!==d.p||st.work!==d.job.done)progress.set(d.id,{t:w.t,n:d.done,p:d.p,work:d.job.done});
    else if(w.t-st.t===30)stalls.push([w.t,d.name,d.job.kind,d.p,d.job.p]);
    let v=prevJobs.get(d.id);
    if(!v||v.done!==d.done||v.key!==d.job.key)v={key:d.job.key,done:d.done,n:0};
    if(v.j!==d.job){v.j=d.job;v.n++;if(v.n===4)restarts.push([w.t,d.id,d.job.key])}
    prevJobs.set(d.id,v)
   }else progress.delete(d.id);
   stats.set(d.id,d.stats);total++;
   if(d.p!==w.spawn[d.id])moving.add(d.id);
   if(d.job){
    assert(Number.isInteger(d.job.p)&&w.cells[d.job.p]?.open,seed+' job');
    if(d.job.deal&&(!w.trade||w.trade!==d.job.deal))lateTrade++;
    const signature=[d.job.kind,d.job.p,d.p,d.job.done].join('-');
    const before=left.get(d.id);let n=before&&before.signature===signature?before.n+1:1;
    left.set(d.id,{signature,n});if(n===61)misses.push([d.id,w.t,signature])
   }else{
    left.delete(d.id);
    if(d.active==='idle'&&!d.air)idle++;
    if(d.idle===15.25)waits.push({id:d.id,t:w.t,reason:d.thought,food:w.stock.food,fuel:w.stock.fuel,project:w.plan?.stage||null,otherJobs:w.alive.filter(o=>o.job).map(o=>o.job.kind),toStore:w.tree(d.p).dist[w.home]});
   }
   longest=Math.max(longest,d.longest)
  }
  if(w.tick%40===0)geometry(w);
  if([60,300,1200,3600].includes(w.t))marks.push(sample(w))
 }
 assert(moving.has(0)&&moving.has(1));
 assert.equal(lateTrade,0);assert.equal(w.metrics.stalled,0);
 const result={seed,incidents:w.incidents,departures,refits,stalls,restarts,t:w.t,alive:w.alive.length,idle:+(100*idle/total).toFixed(2),longest,waits,misses,oldTrades,lateTrade,first:original.map(d=>[d.name,d.done,d.gone||'в крепости']),metrics:w.metrics,marks,stats:Object.fromEntries(stats)};
 console.log(seed,w.t,w.alive.length,result.idle+'%',w.planCount,w.flips,w.metrics.trade,waits.length,misses.length);
 return result
}
function flood(action){
 const w=new World('гора-369').run(989),f=w.alive.find(d=>d.name==='Тильда');
 assert(f.air>0);assert.equal(f.p,218);
 if(action==='hand'){w.grab(f);w.release(w.get('beds').p)}
 if(action==='drain')assert(w.power('drain',218));
 w.run(30);
 const water=w.cells.slice(213,218).reduce((a,c)=>a+c.wet,0);
 w.run(270);
 assert.equal(!!f.gone,action==='wait');
 return {action,changes:w.events.filter(e=>e.title==='Верёвка'||e.title==='Беда').map(e=>[e.t,e.text]),wetAfter300:w.cells.filter(c=>c.wet).length,drains:w.cells.filter(c=>c.drain).length,delivery:w.metrics.relays,stock:w.stock,workingAgain:f.done,waterAfter30:water,outcome:f.gone||'спасён',population:w.alive.length,ore:w.stock.ore,trade:w.metrics.trade,carrying:w.alive.filter(d=>d.cargo).length}
}
function waterCheck(){
 const w=new World('гора-2');
 w.power('rift',129,[128,129]);
 for(let i=0;i<10;i++){w.power('spring',128);assert(w.cells[128].spring);w.power('spring',128);assert(!w.cells[128].spring)}
 w.power('spring',128);w.power('spring',129);w.run(35);const sum=()=>w.cells[128].wet+w.cells[129].wet;
 assert.equal(sum(),20);w.power('spring',129);assert(w.cells[128].spring);w.power('spring',128);assert.equal(sum(),20);w.run(3);assert.equal(sum(),20);
 w.power('heat',128);assert.equal(w.cells[128].wet,0);assert.equal(w.cells[129].wet,10);w.power('heat',129);w.run(3);assert.equal(sum(),0);w.power('spring',128);w.run(28);assert(sum()>0);
 w.power('spring',128);w.power('rift',168,[128,168]);assert(w.cells[168].open&&!w.cells[168].ladder);assert(w.power('rift',168));assert(w.cells[168].ladder);w.run(10);assert(w.cells[168].wet>0);
 const x=new World('гора-2');assert(x.power('gold',146));x.run(100);assert(x.stock.gold||x.metrics.mined>0)
}
function carry(){
 const w=new World('янтарь');
 const d=w.alive[0];w.cancel(d);
 w.stock.ore=3;const ore=w.stock.ore;w.take(d,'ore',3,'store');w.grab(d);
 assert.equal(w.stock.ore,ore-3);assert.equal(w.drops[0].n,3);
 w.release(-1,true);const b=w.drops[0];w.grab(b);w.release(w.home-1);assert.equal(w.drops.length,1);assert.equal(w.drops[0].n,3);
 const fw=new World('янтарь');let found=false;
 for(let i=0;i<4000;i++){
  fw.step();const smith=fw.alive.find(o=>o.job?.kind==='smith'&&o.job.done>0);
  if(smith){const n=fw.stock.metal;fw.grab(smith);assert.equal(fw.stock.metal,n);fw.release(-1,true);found=true;break}
 }
 assert(found)
}
function depleted(){
 const w=new World('гора-12').run(3600);
 for(const v of w.veins){v.n=0;v.regen=w.t+15;v.wall=true}
 for(const c of w.cells)if(c.p>=40){c.open=true;c.pressure=0}
 w.routeReset();w.discover();w.stock.ore=w.stock.metal=w.stock.crystal=w.stock.tool=0;
 const m={...w.metrics},f=w.flips;
 w.run(1500);geometry(w);
 const delta=Object.fromEntries(['crystals','melted','trade','tools','harvest'].map(k=>[k,w.metrics[k]-m[k]]));
 for(const n of Object.values(delta))assert(n>=3);assert(w.flips>f);
 return {...delta,flips:w.flips-f}
}
function winter(a){
 const w=new World('гора-8').run(504);
 assert.equal(w.stock.food+w.stock.soup+w.stock.fuel,0);assert.equal(w.alive.length,8);
 if(a)w.power('spring',w.get('farm').p);w.run(20);if(a)w.power('spring',w.get('farm').p);w.run(3600-w.t);
 return [a,w.status,w.t,w.alive.length]
}
const rows=[...Array.from({length:10},(_,i)=>'start-'+(i+1)),'янтарь','гора-47','пепел','янтарная жила','лес','гора-35','гора-237','гора-11'].map(hour);
const replay=hour('start-7');assert.deepEqual(rows[6],replay);
const outcomes=['wait','hand','drain'].map(flood),frost=[winter(false),winter(true)],late=depleted();
waterCheck();carry();
console.log('outcomes',outcomes,'winter',frost,'late',late);
assert.deepEqual(frost,[[false,'ruins',715.25,0],[true,'alive',3600,9]]);
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify({files,rows,outcomes,frost,late},null,2));
console.log('PASS')
