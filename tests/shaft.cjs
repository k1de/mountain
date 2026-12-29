'use strict';
const A=require('node:assert/strict');
const {World}=require('../src/world.js');
const {actionCue}=require('../src/sound.js');
const fresh=()=>{
 const w=new World('гора-2'),top=w.shaft,p=top+40;
 const [a,b]=w.people;
 w.cancel(a);w.cancel(b);a.p=top;b.p=p;
 A.ok(w.cells[p].ladder&&w.power('rift',p));
 A.equal(w.path(top,p),null);A.equal(w.path(p,top),null);
 A.ok(!w.cells[p].rebuildTask);
 return {w,p,top,a,b}
};
{
 // An available side route takes precedence over reconstruction.
 const {w,p,top,a}=fresh();
 const side=[p-1,p+1].find(x=>!w.at(x));
 w.plan=null;w.open(side,true);
 A.ok(w.path(top,p));
 A.ok(w.job(a,'look',p,'','',2));
 A.equal(a.job.kind,'look');
 w.run(15);A.ok(!w.cells[p].ladder&&!w.cells[p].rebuildTask);
 A.ok(w.power('rift',side));A.ok(!w.shaftGaps.has(side));
 A.ok(!w.reconnect(a,a.p));
}
for(const below of [false,true]){
 const {w,p,top,a,b}=fresh(),d=below?b:a;
 A.ok(w.reconnect(d,below?top:p));
 A.equal(d.job.p,d.p);A.equal(d.job.kind,'rebuild');
 A.equal(w.cells[p].rebuildTask.work,0);
 for(let i=0;i<32&&!w.cells[p].ladder;i++)w.stepPerson(d);
 A.ok(w.cells[p].ladder);A.ok(!w.shaftGaps.size&&!w.cells[p].rebuildTask);
 A.deepEqual(w.path(p,top),[top]);A.deepEqual(w.path(top,p),[p]);
}
{
 const {w,p,top,a,b}=fresh();
 const stone=w.stock.stone;
 A.ok(w.reconnect(a,p)&&w.reconnect(b,top));A.equal(a.job.team,b.job.team);
 const task=a.job.team;w.stepPerson(a);
 const effort=task.work;w.stepPerson(b);A.ok(task.work>effort);
 A.ok(w.power('rift',p));A.ok(!a.job&&!b.job&&!w.cells[p].rebuildTask);
 A.ok(!w.shaftGaps.size);A.equal(w.stock.stone,stone);
}
{
 const {w,p,top,a,b}=fresh();
 w.home=top;
 b.cargo={k:'ore',n:1,to:'store'};w.choose(b);
 A.equal(b.job.kind,'rebuild');A.equal(b.job.p,p);
 A.ok(w.drops.some(d=>d.p===p&&d.k==='ore'));
 A.ok(w.reconnect(a,p));
 for(let i=0;i<16&&!w.cells[p].ladder;i++){
  if(a.job)w.stepPerson(a);
  if(b.job)w.stepPerson(b)
 }
 A.ok(w.cells[p].ladder);A.ok(actionCue({kind:'rebuild'}));
}
{
 // No use for a disconnected dead end. A removed rung alone creates no order.
 const w=new World('гора-2'),p=w.shaft+200;
 w.plan=null;w.open(p-40);w.open(p,true);w.veins=w.veins.filter(v=>v.p!==p);
 A.ok(w.power('rift',p));w.run(5);
 A.ok(!w.cells[p].ladder&&!w.cells[p].rebuildTask);
}
console.log('Main ladder · detour, unused gap, both directions, delivery, shared work and manual restoration OK');
