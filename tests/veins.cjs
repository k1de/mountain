'use strict';
const A=require('node:assert/strict');
const {World}=require('../src/world.js');
const w=new World('гора-2'),p=146;
const original=w.veins.length;
A.equal(w.veinPlan(p).current,null);
A.equal(w.veins.length,original);
for(const k of ['gold','crystal','fuel','ore','empty','gold']){
 A.equal(w.veinPlan(p).next,k);
 A.ok(w.power('gold',p));
 if(k==='empty'){
  A.equal(w.veins.length,original);
  A.equal(w.veinPlan(p).vein,undefined);
  continue
 }
 A.equal(w.veins.length,original+1);
 const v=w.veinPlan(p).vein;
 A.equal(v.n,18);A.equal(v.k,k);
}
const v=w.veinPlan(p).vein;
w.run(.5);A.ok(w.power('gold',p));w.run(1);
A.ok(!w.goldRush&&!w.events.some(e=>e.title==='Золотая лихорадка'));
v.n=7;
const [a,b]=w.people;
for(const d of [a,b]){
 w.cancel(d);
 A.ok(w.job(d,'mine',d.p,'','',5,{key:'vein'+p,vein:v,target:p}));
}
w.stepPerson(a);
A.ok(v.mineTask.work>0&&a.job.team===b.job.team);
A.ok(w.power('gold',p));A.equal(v.k,'fuel');
A.ok(!v.mineTask&&!a.job&&!b.job);
A.equal(v.n,7);A.equal(v.max,18);
const room=w.get('beds').p;
for(const q of [0,room,40+w.shaft,-1,240]){
 A.equal(w.veinPlan(q),null);
 A.equal(w.power('gold',q),false)
}
const other=w.veins.find(z=>z.p!==p&&z.n&&w.veinPlan(z.p));
const prev=other.n,next=w.veinPlan(other.p).next;
A.ok(w.power('gold',other.p));
if(next==='empty')A.ok(!w.veins.includes(other));
else{A.equal(other.k,next);A.equal(other.n,prev)}
A.equal(v.k,'fuel');
A.ok(w.power('gold',p));A.equal(v.k,'ore');A.equal(v.n,7);
A.ok(w.job(a,'mine',a.p,'','',5,{key:'vein'+p,vein:v,target:p}));
A.ok(w.power('gold',p));A.equal(w.veinPlan(p).vein,undefined);A.ok(!a.job);
w.run(200);A.ok(!w.veins.some(z=>z.p===p));
const rush=new World('гора-2');
rush.power('gold',p);rush.run(1);
A.ok(rush.events.some(e=>e.title==='Золотая лихорадка'));
rush.power('gold',p);A.ok(!rush.goldRush);
console.log('Vein cycle, quantity, teamwork, independent tiles, blocked cells and gold rush OK');
