'use strict';
const A=require('node:assert/strict');
const {World,DT}=require('../src/world.js');
const game=()=>new World('гора-2');
function tunnel(){
 const w=game();w.plan=null;
 for(const p of [87,88,89,126,127,128,129,130,131,168]){
  Object.assign(w.cells[p],{open:true,spring:false,wet:0,rubble:false,ladder:false,prop:false})
 }
 w.routeReset();return w
}
function pass(w,seconds,water=true){
 const log=[];
 for(let n=0;n<seconds/DT;n++){
  w.tick++;w.t+=DT;
  if(water&&w.tick%2===0)w.water(log);
  w.fireTick(log)
 }
 return log
}
function burn(w,p){
 A.equal(w.cells[p].wet,0);
 for(let i=1;i<=3;i++){
  A.ok(w.power('heat',p));A.equal(!!w.cells[p].blaze,i===3)
 }
 A.equal(w.safe(p),false)
}
{
 const w=game(),c=w.cells[128];
 A.equal(w.power('heat',128),false);A.equal(w.power('spring',128),false);
 A.deepEqual(w.cutLine(88,131),w.cutLine(131,88).reverse());
 A.equal(w.cutLine(80,97).length,7);
 const preview=w.cutPlan([128]);A.equal(preview[0].action,'dig');A.ok(!c.open);
 for(const b of [false,true,false,true]){
  A.ok(w.power('rift',128));A.ok(c.open&&!c.rubble);A.equal(c.ladder,b)
 }
 A.ok(w.power('rift',88,[128,88]));A.ok(c.ladder);A.deepEqual(w.path(128,88),[88]);
 A.equal(w.power('rift',88,[128,88]),false);
 A.ok(w.power('spring',88));pass(w,1);A.ok(c.wet&&c.fall);
 const was=c.wet;w.power('rift',128);A.equal(w.path(128,88),null);A.equal(c.fall,0);pass(w,2);A.equal(c.wet,was);
 w.power('spring',88);A.ok(!w.cells[88].spring);
 w.cells[131].pressure=6;A.ok(w.cutPlan([131])[0].breach);A.ok(w.power('rift',131));A.equal(w.cells[131].wet,9);
 A.equal(w.power('rift',5),false);
}
{
 const w=tunnel(),a=w.cells;
 a[128].ladder=a[168].ladder=true;
 a[129].prop=a[130].prop=a[88].prop=true;
 burn(w,128);pass(w,3.75);A.equal(w.fires.length,1);
 A.ok(pass(w,.25).some(e=>e.kind==='flare'));A.deepEqual(w.fires.map(f=>f.p).sort((a,b)=>a-b),[88,127,128,129]);
 A.ok(!a[168].blaze);A.ok(!a[130].blaze);
 A.ok(w.power('spring',128));A.ok(!a[128].blaze&&a[128].spring);
 A.ok(w.power('spring',128));A.ok(!a[128].spring&&a[128].wet>0);
 pass(w,4,false);A.ok(a[130].blaze);A.ok(!a[126].blaze);
 pass(w,32,false);A.ok(a[130].blaze&&a[130].prop);
 pass(w,4,false);A.equal(w.fires.length,0);A.equal(a[130].prop,false);
}
{
 const w=tunnel(),a=w.cells;
 burn(w,128);pass(w,5,false);A.ok(a[127].blaze&&a[129].blaze);
 pass(w,7,false);A.ok(!a[127].blaze&&!a[129].blaze&&a[128].blaze);
 pass(w,5.75,false);A.ok(a[128].blaze);
 pass(w,.25,false);A.ok(!a[128].blaze);
}
{
 const w=tunnel(),a=w.cells;
 a[127].rubble=true;a[129].wet=5;
 burn(w,128);pass(w,5,false);A.equal(w.fires.length,1);
 w.water();A.ok(!a[128].blaze&&a[128].wet>0);
 const next=a[129].wet;A.ok(w.power('heat',128));A.equal(a[128].wet,0);A.equal(a[129].wet,next);
 w.power('heat',128);w.power('heat',128);pass(w,12,false);A.ok(!a[128].blaze);
 w.power('heat',128);A.equal(a[128].heatLevel,1);
}
{
 const w=game(),r=w.get('beds'),p=r.p;
 burn(w,p);A.ok(!w.working(r));pass(w,4);A.equal(r.burning,3);
 A.ok(w.power('grace',p));A.equal(r.burning,0);A.ok(w.working(r));A.equal(w.fires.length,0);
 for(let i=0;i<5;i++)w.power('heat',p);A.ok(!r.burning);
 pass(w,61);burn(w,p);
 pass(w,35.75);A.ok(!r.damage&&w.cells[p].blaze);
 A.ok(pass(w,.25).some(e=>e.kind==='damage'));A.equal(r.damage,'broken');
 pass(w,10);A.equal(r.burning,0);A.equal(w.upkeep(r)[0],'restore');
}
{
 const w=tunnel(),[a,b,d]=w.people;
 for(const person of [a,b,d]){
  w.cancel(person);Object.assign(person,{p:16,rest:0,energy:100,hunger:0,rank:0,role:7})
 }
 d.p=128;burn(w,128);w.stepPerson(d);A.equal(d.job.kind,'flee');
 for(const [person,p] of [[a,127],[b,129]]){
  A.ok(w.grab(person));A.equal(w.landingOrder(person,p).kind,'douse');
  A.ok(w.release(p));A.equal(person.job.kind,'douse')
 }
 A.equal(a.job.team,b.job.team);
 w.run(3.5);A.equal(w.fires.length,0);A.ok(!d.air&&d.p!==128);
}
{
 const w=tunnel(),d=w.alive[0];
 w.veins=[];w.cells[168].ladder=true;
 w.cells[128].crack=1;w.stock.stone=3;
 w.grab(d);A.ok(w.release(128));A.equal(d.p,128);A.equal(d.job.kind,'prop');
 w.run(1);A.equal(d.p,128);w.run(4);A.ok(w.cells[128].prop);
 const r=w.get('beds');w.grab(d);w.release(r.p);A.equal(d.job.kind,'sleep');
 w.grab(d);w.release(128);A.equal(d.job.kind,'look');w.run(2);A.equal(d.p,128);
}
console.log('Rift, water, hand, heat, fire, teamwork, room damage and grace OK');
