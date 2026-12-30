'use strict';
const A=require('node:assert/strict'),{World,DT}=require('../src/world.js');
let rng=12345;
const rnd=n=>((rng=Math.imul(rng,1664525)+1013904223>>>0)>>>8)%n;
const w=new World('fuzz');w.rooms=[];w.people=[];
const dry=()=>{for(const a of w.cells)Object.assign(a,{open:false,wet:0,rubble:false,drain:false,spring:false,burst:0,ladder:false,heat:0})};
function drain(run,port){
 A.ok(w.power('drain',port.p));
 const volume=()=>run.reduce((n,c)=>n+c.wet,0),v=volume(),o=w.metrics.runoff;
 for(let t=0;t<v*2+run.length*5&&volume();t++){
  w.tick+=2;w.t+=.5;w.water();
  A.equal(v,volume()+w.metrics.runoff-o);
  A.ok(run.every(c=>c.wet>=0&&c.wet<=10))
 }
 A.equal(volume(),0);A.equal(port.drain,true)
}
for(let test=0;test<1000;test++){
 const len=2+rnd(39),run=w.cells.slice(80,80+len);
 dry();
 for(const a of run)Object.assign(a,{open:true,wet:rnd(11)});
 drain(run,run[rnd(len)])
}
for(let test=0;test<200;test++){
 const len=5+rnd(30),run=w.cells.slice(80,80+len);
 dry();
 for(const a of run)Object.assign(a,{open:true,wet:rnd(11)});
 const x=rnd(len-4);
 w.rooms=[{grate:test%2===0,x,y:2,k:'shrine',p:82+x}];
 const grate=w.rooms[0].grate;
 A.ok(!w.power('rift',82+x));A.equal(w.rooms[0].grate,grate);
 drain(run,w.cells[82+x])
}
w.rooms=[];
for(let test=0;test<200;test++){
 const levels=2+rnd(4),len=3+rnd(21);
 dry();const run=[];let port;
 for(let floor=1;floor<=levels;floor++){
  const row=w.cells.slice(40*floor,40*floor+len);
  for(const a of row)Object.assign(a,{open:true,wet:rnd(11)});
  if(floor>1)row[rnd(len)].ladder=true;
  if(floor===levels)port=row[rnd(len)];
  run.push(...row)
 }
 drain(run,port)
}
{
 const s=new World('fissure');
 s.rooms=[];s.plan=null;
 for(const c of s.cells)if(c.p>=200)Object.assign(c,{open:false,pressure:0,spring:false,natural:false,ladder:false,wet:0});
 const tick=seconds=>{for(let i=0;i<2*seconds;i++){s.tick+=2;s.t+=.5;s.water()}};
 const p=224,c=s.cells[p];c.pressure=48;
 A.equal(s.drainPlan(p),'open');A.ok(s.power('rift',p));
 A.ok(c.natural&&c.spring&&!c.drain);A.equal(s.waterPlan(p),'seal');
 A.ok(s.power('rift',p));A.ok(c.ladder&&!c.drain);A.ok(s.power('rift',p));A.ok(!c.ladder&&!c.drain);
 A.ok(s.power('drain',p));A.equal(c.drain,true);
 A.ok(s.power('drain',p));A.ok(!c.drain);tick(3);A.equal(s.metrics.runoff,0);
 A.ok(s.power('drain',p));tick(30);A.ok(c.drain);A.equal(s.metrics.runoff,60);
 tick(180);A.ok(c.drain&&c.spring&&c.natural);A.equal(c.burst,0);A.equal(c.wet,0);
 A.ok(s.metrics.runoff>60);
 A.ok(s.power('drain',p));A.ok(!c.drain);tick(15);A.equal(c.wet,10);
 A.ok(s.power('heat',p));A.equal(c.wet,0);tick(25);A.equal(c.wet,10);
 const line=[221,222,223,224,225,226,227];s.power('rift',p,line);
 A.ok(line.every(i=>s.cells[i].open&&!s.cells[i].drain));
}
{
 const s=new World('shore'),[a,b]=s.alive;
 const p=121;
 for(const c of s.cells.slice(120,124))Object.assign(c,{open:true,spring:false,wet:0,rubble:false,ladder:false});
 const c=s.cells[p];Object.assign(c,{open:false,pressure:36});s.open(p);
 A.ok(!c.seen);A.ok(!s.safe(p));s.stock.stone=1;
 for(const [d,q] of [[a,120],[b,122]]){
  s.grab(d);A.equal(s.landingOrder(d,q).kind,'stopLeak');A.ok(s.release(q));A.equal(d.job.kind,'stopLeak')
 }
 A.equal(a.job.team,b.job.team);
 for(let i=0;i<26&&c.spring;i++){
  if(a.job)s.stepPerson(a);
  if(b.job)s.stepPerson(b)
 }
 A.ok(c.sealed&&!c.spring&&!c.natural&&!c.burst);
 A.equal(s.stock.stone,0);A.equal(c.wet,9);
 A.ok(s.power('drain',p));A.ok(s.power('drain',p))
}
{
 // All six levels, including the surface, dry stone, springs and ladders.
 const s=new World('anywhere');
 for(const c of s.cells){
  const p=c.p,before={...c};
  A.equal(s.drainPlan(p),'open');
  A.ok(s.power('drain',p));A.equal(c.drain,true);
  A.equal(s.drainPlan(p),'close');A.ok(s.power('drain',p));
  A.deepEqual(c,before,'Only toggle the drain at '+p)
 }
 A.equal(s.power('drain',-1),false);
 const p=126,c=s.cells[p];
 Object.assign(c,{open:false,rubble:false,wet:0,spring:false,pressure:28});
 A.ok(s.power('drain',p));s.open(p);
 A.ok(c.natural&&c.burst&&c.drain);
 const stone=s.stock.stone;
 A.ok(s.power('spring',p));A.ok(c.sealed&&!c.natural&&!c.burst&&!c.spring);
 A.equal(s.stock.stone,stone);A.equal(c.wet,9);
 c.rubble=true;
 for(let i=0;i<9;i++){s.tick+=2;s.t+=.5;s.water()}
 A.equal(c.wet,0);A.equal(s.metrics.runoff,9);
 s.t=3600;s.water();A.ok(c.drain);A.ok(s.power('drain',p));A.ok(!c.drain);
}
{
 // Player intervention stops an active two-dwarf job without charging stone.
 const s=new World('shore'),[a,b]=s.alive,p=121,c=s.cells[p];
 for(const q of s.cells.slice(120,124))Object.assign(q,{open:true,spring:false,wet:0,rubble:false,ladder:false});
 c.pressure=36;s.open(p);s.stock.stone=1;
 for(const [d,q] of [[a,120],[b,122]]){s.grab(d);A.ok(s.release(q));s.stepPerson(d)}
 A.ok(c.stopLeakTask.work>0);A.equal(a.job.team,b.job.team);
 A.ok(s.power('spring',p));A.ok(!c.stopLeakTask&&!a.job&&!b.job);
 A.ok(!c.natural&&!c.spring&&!c.burst&&c.sealed);
 A.equal(s.stock.stone,1);A.equal(c.wet,9);
 A.ok(s.power('spring',p));A.ok(c.spring&&!c.natural&&!c.sealed);
 A.ok(s.power('drain',p));A.ok(s.power('drain',p));A.ok(c.spring);
 A.ok(s.power('spring',p));A.ok(!c.spring)
}
// Hold water levels fixed between steps to isolate movement and danger.
function swimmer(wet,bridge=false){
 const s=new World('35'),d=s.people[0],p=125,c=s.cells[p];
 s.cancel(d);s.people=[d];s.cats=[];
 Object.assign(d,{p,trait:'спокойный',hunger:0,energy:100});
 for(const b of s.cells.slice(p-1,p+4))Object.assign(b,{open:true,wet:0,ladder:false,bridge:false,rail:false});
 Object.assign(c,{wet,bridge});s.routeReset();
 return {s,d,c,p,edge:s.cells[p-1],pass:n=>{for(let i=0;i<n;i++){s.t+=DT;s.stepPerson(d)}}}
}
for(const [level,speed] of [1,1,1,.8,.6,.4].entries()){
 const {s,d,p,pass}=swimmer(level);
 A.ok(s.job(d,'look',p+3,'','',1));pass(1);
 A.ok(Math.abs(d.pace-DT*speed)<1e-8);A.equal(d.air,0);A.equal(d.stats.road,DT)
}
{
 const {s,d,p,pass}=swimmer(10,true);
 A.ok(s.job(d,'look',p+3,'','',1));pass(1);
 A.equal(d.pace,DT);A.equal(d.air,0)
}
for(const support of ['bridge','ladder']){
 const {s,d,p,edge,pass}=swimmer(6);
 edge[support]=true;s.stock.ore=2;A.ok(s.take(d,'ore',2,'store'));
 pass(3);A.equal(d.p,p);A.equal(d.air,.75);A.equal(d.cargo,null);
 A.equal(s.drops.length,0);A.equal(s.stock.ore,0);
 pass(1);A.equal(d.p,p-1);A.equal(d.air,0);A.equal(d.sos,null);
 A.equal(s.events.filter(e=>e.title==='Спасение').length,1)
}
{
 const {s,d,p,c,edge,pass}=swimmer(6);
 pass(4);A.equal(d.p,p);A.equal(d.air,1); // No handhold on bare ground.
 edge.bridge=true;pass(3);c.wet=7;pass(1);
 A.equal(d.air,2);A.equal(d.p,p);A.ok(!d.motion);
 c.wet=6;pass(1);A.equal(d.motion.end,.25);
 edge.rubble=true;pass(4);A.equal(d.p,p);A.equal(d.air,3.25);
 c.wet=5;pass(1);A.equal(d.air,0)
}
{
 const {s,d,c,p,pass}=swimmer(6);
 c.ladder=true;Object.assign(s.cells[p-40],{open:true,wet:0});
 d.stun=1;pass(3);A.equal(d.air,.75);A.ok(!d.motion);
 pass(4);A.equal(d.p,p-40);A.equal(d.air,0)
}
for(const depth of [7,8,9,10]){
 const {d,edge,pass}=swimmer(depth);edge.bridge=true;
 pass(160);A.equal(d.air,40);A.ok(!d.gone);
 pass(1);A.equal(d.gone,'вода отрезала путь к лестнице')
}
console.log('1400 water layouts · depth, drainage, wading, cargo, handholds and drowning OK')
