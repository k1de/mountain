'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {World,titles,clamp,DT}=require('../src/world.js');
const atlas=require('../src/art/atlas.json');
const paint=fs.readFileSync(path.resolve(__dirname,'../src/paint.js'),'utf8');
let tested=0;
function furniture(){
 const w=new World('янтарь');
 const src=paint.slice(paint.indexOf('function waterWheel('),paint.indexOf('function connections()'));
 const none=()=>{};
 for(const k of Object.keys(titles))for(const warm of [false,true]){
  const r={k,x:12,y:2,last:warm?0:-100,hot:warm?20:0,level:2,food:warm?10:0,stock:1};
  const bounds=(name,x,y)=>{
   const {w:width,h:height}=atlas[name];tested++;
   assert(x>=192&&x+width<=272&&y>=-33&&y+height<=4,[k,name,x,y,width,height].join(' '))
  };
  w.wheel=warm;w.feast=warm?40:0;
  const env={w,t:1,wheelAngle:.3,TAU:Math.PI*2,px:none,ctx:{},clamp,fl:()=>0,s:bounds,Gora:{frame:(_, ...args)=>bounds(...args)},rect:none,line:none,beam:none,windowAt:none,glow:none,tileLights:none};
  Function(...Object.keys(env),src+';return hall;')(...Object.values(env))(r);
 }
}
function blockedDelivery(){
 const w=new World('янтарь'),d=w.people[0];w.cancel(d);w.stock.ore=3;const n=w.stock.ore;
 assert(w.take(d,'ore',3,'store'));assert(w.deliver(d));const loc=d.p,goal=d.job.p;
 w.cells[goal].rubble=true;w.routeReset();w.checkHazards();
 // Keep the worker off duty just for the cancellation tick.
 d.rest=1;w.stepPerson(d);assert(!d.job&&!d.cargo&&w.drops.some(b=>b.p===loc&&b.n===3));assert.equal(w.stock.ore,n-3);
 const box=w.drops.find(b=>b.p===loc&&b.n===3);
 w.cells[goal].rubble=false;w.checkHazards();w.routeReset();
 const helper=w.people[1];w.cancel(helper);assert(w.job(helper,'pickup',box.p,'','',.5,{key:'box'+box.id,box}));
 for(let i=0;i<200&&helper.job;i++)w.stepPerson(helper);
 assert(!w.drops.includes(box));assert.equal(w.stock.ore,n);assert(!helper.cargo)
}
function denied(){
 const w=new World('start-2').run(275),d=w.people[0];w.cancel(d);
 assert.equal(w.job(d,'dig',undefined,'','',3),false);
 const v=w.veins.find(v=>v.n>0);assert(w.job(d,'mine',d.p,'','',5,{vein:v,key:'example'}));v.n=0;d.rest=1;w.stepPerson(d);
 assert(!w.reserved('example')&&!d.cargo);
 const p=w.cells.find(c=>c.open&&c.p>=40&&c.p<200&&!w.at(c.p)&&!c.ladder&&!c.cave&&w.cutPlan([c.p])[0].action==='ladder').p;
 assert(w.power('spring',p));w.cells[p].prop=true;
 assert(w.power('rift',p));assert(w.cells[p].ladder&&w.cells[p].prop&&!w.cells[p].rubble);
 assert(w.power('rift',p));assert(!w.cells[p].ladder&&w.cells[p].prop);
 assert(w.power('wrath',p));assert(w.cells[p].rubble);assert(w.power('spring',p));assert(!w.cells[p].spring);
 const f=w.get('farm'),crop=f.food;assert(w.power('heat',f.p));assert.equal(f.dryUntil,w.t+38);assert.equal(f.food,crop-1);
 // The initial ore may already be exhausted. Place a fresh one on a free tile.
 const rock=w.cells.find(c=>!c.open&&!c.pressure&&w.veinPlan(c.p)&&!w.veinPlan(c.p).vein);
 for(let i=0;i<4;i++)assert(w.power('gold',rock.p));
 const ore=w.veinPlan(rock.p).vein;assert.equal(ore.k,'ore');
 assert(w.power('gold',ore.p));assert(!w.veins.includes(ore));
 assert(w.power('gold',ore.p));const fresh=w.veinPlan(ore.p).vein;
 assert(fresh.k==='gold'&&fresh.n===18);
 assert.equal(w.power('gold',40+w.shaft),false);
}
function cases(){
 const outcomes=[];
 for(const a of ['wait','hand','drain']){
  const w=new World('гора-369').run(989);const f=w.alive.find(d=>d.name==='Тильда'),b=f.done;
  if(a==='hand'){w.grab(f);w.release(w.get('beds').p)}
  if(a==='drain')w.power('drain',218);
  w.run(300);if(a!=='wait')assert(f.done>b&&!f.gone);
  outcomes.push({action:a,died:!!f.gone,delta:f.done-b,ore:w.stock.ore,population:w.alive.length,water:w.cells.slice(218,228).reduce((n,c)=>n+c.wet,0),cargo:w.alive.filter(d=>d.cargo).map(d=>[d.name,d.cargo.k,d.cargo.n])})
 }
 return outcomes
}
function stress(){
 const w=new World('гора-12');let worst=0;
 for(let h=0;h<4;h++){w.run(3600);assert.equal(w.status,'alive');assert(w.events.length<=80&&w.annals.length<=16&&w.past.length<=20);worst=Math.max(worst,w.people.length)}
 const cold=new World('гора-0').run(14400);
 assert.equal(cold.status,'ruins');assert.equal(cold.past.at(-1).reason,'зимняя стужа');assert.equal(cold.metrics.stalled,0);
 return {hours:w.t/3600,people:w.alive.length,worst,trade:w.metrics.trade,flips:w.flips,stalled:w.metrics.stalled,coldLoss:cold.t}
}
furniture();blockedDelivery();denied();
const summary={spritePlacements:tested,scenarios:cases(),extended:stress()};
console.log(JSON.stringify(summary,null,2));
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(summary,null,2));
