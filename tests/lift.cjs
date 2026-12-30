'use strict';
const A=require('node:assert/strict');
const {World}=require('../src/world.js');
function shaft(count=2){
 const w=new World('35');
 w.people.length=count;w.plan=null;w.cats=[];w.rooms=[];
 for(const d of w.people){
  w.cancel(d);
  Object.assign(d,{p:w.shaft,trait:'спокойный',hunger:0,energy:100})
 }
 for(let y=1;y<=4;y++)Object.assign(w.cells[w.shaft+40*y],{ladder:true,open:true});
 w.routeReset();w.room('lift',2,1);
 return w
}
function trip(w,d,from,to,offset=0,kind='look'){
 d.p=w.shaft+40*from+offset;
 A.ok(w.job(d,kind,w.shaft+40*to,'','',15,{key:'trip'+d.id}))
}
const riders=w=>w.people.filter(d=>d.motion?.ride);
for(const reverse of [true,false]){
 const w=shaft(4),[a,b,c,extra]=w.people;
 for(const d of w.people)trip(w,d,0,d===b?1:2);
 if(reverse)w.people.reverse();
 w.step();
 A.deepEqual(riders(w).map(d=>d.id).sort(),[0,1,2]);
 A.equal(new Set(riders(w).map(d=>d.motion.offset)).size,3);
 A.ok(extra.stairs);A.equal(w.liftPos,1/3);
 w.run(.5);A.equal(w.get('lift').use,1);
 w.step();A.equal(b.p,b.job.p);A.ok(!b.motion);
 A.ok(a.riding&&c.riding);
 w.run(.5);A.equal(a.p,a.job.p);A.equal(c.p,c.job.p);A.equal(w.get('lift').use,2)
}
{
 // Wait at most two ticks for the dwarf one step away.
 const w=shaft(),[a,b]=w.people;
 trip(w,a,0,1);trip(w,b,0,1,1);
 w.run(.5);A.equal(w.liftPos,0);A.equal(b.p,w.shaft);
 w.step();A.equal(riders(w).length,2);
 w.run(.5);A.equal(a.p,b.p);A.equal(b.p,b.job.p)
}
{
 const w=shaft(),[a,b]=w.people;
 trip(w,a,0,1,0,'flee');trip(w,b,0,1,1);w.step();
 A.ok(a.riding&&w.liftMoved);
 w.step();w.step();
 A.ok(!b.motion.ride&&b.stairs,'cannot enter after departure from the same landing')
}
{
 const w=shaft(),[a,b]=w.people;
 trip(w,a,0,2);trip(w,b,1,2);
 w.run(.75);A.equal(w.liftPos,1);A.equal(a.p,b.p);A.ok(!b.stairs);
 w.step();A.equal(riders(w).length,2)
}
{
 const w=shaft(),[a,b]=w.people;
 trip(w,a,1,0);trip(w,b,1,2);w.liftPos=1;
 w.step();A.ok(a.riding&&b.stairs);
 w.run(2);A.equal(a.p,a.job.p);A.equal(b.p,b.job.p)
}
for(const [start,goal] of [[1,0],[0,1]]){
 // Meet someone already on the ladder without pulling them backwards.
 const w=shaft(),[a,b]=w.people;w.liftPos=start;
 trip(w,a,start,goal);trip(w,b,start,goal);
 w.get('lift').damage='broken';a.rest=2;w.cancel(a);
 w.run(.5);A.ok(b.stairs);w.get('lift').damage=null;
 trip(w,a,start,goal);
 w.step();A.ok(a.riding&&b.stairs);
 w.step();A.ok(a.riding&&b.riding);
 w.step();A.equal(b.p,b.job.p);A.equal(a.p,b.p);
 A.equal(w.get('lift').use,1)
}
{
 const w=shaft(),[a,b]=w.people;
 trip(w,a,0,1);trip(w,b,0,1);
 w.step();A.ok(w.power('rift',w.shaft+40));
 A.ok(w.people.every(d=>!d.riding&&!d.motion));w.step();
 A.ok(w.people.every(d=>d.p===w.shaft&&!d.riding))
}
{
 const w=shaft(),[a,b]=w.people;
 trip(w,a,0,1);trip(w,b,0,1);w.incident={kind:'cable',p:w.get('lift').p,t:0,heard:new Set(),left:1};
 w.step();A.ok(a.stairs&&b.stairs);A.equal(w.liftPos,0)
}
console.log('Lift · shared trips, limited wait, priority, opposite directions, pickups, ladder and cable OK');
