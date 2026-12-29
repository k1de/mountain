'use strict';
// A separate random stream drives player actions without touching the world's RNG.
const {World}=require('../src/world.js'),A=require('node:assert/strict');
let state=83815,actions=0,ticks=0,ended=0;
function random(n){state=(Math.imul(state,1664525)+1013904223)>>>0;return state%n}
const pick=a=>a[random(a.length)];
for(let i=0;i<60;i++){
 const w=new World('сдвиг-'+i);
 const events=[];
 try{
  for(let n=0;n<3600&&w.status==='alive';n++){
   if(n%12===0){
    const c=pick(w.cells.filter(c=>c.open)),k=random(12);
    if(k<4)w.power(['gold','heat','spring','rift'][k],k===3?random(200)+40:c.p);
    else if(k<7)w.divine(k===4?'wrath':'grace',c.p);
    else if(k<9){
     const d=pick(w.alive);
     if(w.grab(d)&&!w.release(c.p))A.ok(w.release(-1,true))
    }
    else if(k===9&&w.drops.length){
     if(w.grab(pick(w.drops))&&!w.release(c.p))A.ok(w.release(-1,true))
    }else{
     const d=pick(w.alive);w.divine(k===10?'wrath':'grace',d.p,d)
    }
    actions++
   }
   events.length=0;w.step(events);ticks++;
   for(const e of events)A.ok(w.cells[e.p],'bad audio '+e.kind+' '+e.p);
   for(const d of w.people){
    A.ok(w.cells[d.p]?.open,'invalid place '+d.p);
    if(d.job)A.ok(w.cells[d.job.p],'job '+d.job.kind);
    A.ok(Number.isFinite(d.health)&&Number.isFinite(d.pace))
   }
   if(n%4===0){
    A.ok(w.events.every(e=>w.cells[e.p]),'event outside map');
    A.ok(Object.values(w.stock).every(v=>Number.isSafeInteger(v)&&v>=0),'inventory');
    A.ok(w.cells.every(c=>c.wet>=0&&c.wet<=10),'water');
    A.ok(w.drops.every(b=>b.n>0&&w.cells[b.p]),'crate');
    for(const r of w.rooms)for(let p=r.p-2;p<=r.p+2;p++)A.ok(w.at(p)===r&&w.cells[p].open&&!w.cells[p].ladder,'room '+p)
   }
  }
  if(w.status==='ruins')ended++;
 }catch(e){console.error(w.seed,w.t,w.events.slice(-2));throw e}
}
console.log({worlds:60,actions,ticks,ended})
