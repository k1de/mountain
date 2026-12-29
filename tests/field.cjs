'use strict';
const A=require('node:assert/strict');
const {World,DT}=require('../src/world.js');
const {actionCue}=require('../src/sound.js');
const report={};
function alone(){
 const w=new World('гора-35');
 for(const d of w.people){w.cancel(d);Object.assign(d,{p:38,role:7,rank:0,hunger:0,energy:100,active:'idle',rest:0})}
 for(const c of w.cats)Object.assign(c,{p:37,mood:'nap',until:150});
 return w
}
{
 const a=alone(),b=alone();a.plan=null;b.plan=null;
 // Concealed geology must not change the first choice of work or building site.
 for(const c of b.cells)if(!c.seen){c.pressure=9;c.wet=9;c.cave='lake';c.spring=true}
 for(const v of b.veins)if(!v.known){v.n=400;v.k='gold'}
 for(const w of [a,b]){w.beginPlan();for(const d of w.people)w.choose(d)}
 A.deepEqual(a.plan,b.plan);A.deepEqual(a.people.map(d=>d.job?.p),b.people.map(d=>d.job?.p));
 A.ok(!a.prospect(a.people[0],a.veins.find(v=>!v.known)))
}
{
 const w=alone(),[a,b,c]=w.people,f=w.people.at(-1),cat=w.cats[0],events=[];
 f.p=1;f.air=1;a.p=12;b.p=18;c.p=24;
 w.notify(events);A.equal(f.sos.heard.size,0);A.equal(w.respond(a),false);
 cat.mood='walk';cat.p=6;
 w.notify(events);A.deepEqual([...f.sos.heard],[-1]);A.ok(events.some(e=>e.kind==='startle'));
 w.notify(events);A.ok(w.knows(a,f.sos)&&!w.knows(b,f.sos));w.notify(events);A.ok(w.knows(b,f.sos)&&!w.knows(c,f.sos));
 w.notify(events);A.ok(w.knows(c,f.sos));A.equal(w.metrics.catRelays,1);
 w.cells[9].rubble=true;A.equal(w.sees(6,12),false);A.ok(!w.sees(10,51));
 A.ok(w.sees(w.shaft,w.shaft+40));w.cells[w.shaft+40].ladder=false;A.ok(!w.sees(w.shaft,w.shaft+40));
 report.chain=[...f.sos.heard]
}
{
 const w=alone(),d=w.people[0];d.p=95;w.cells[95].open=true;w.cells[95].rubble=true;
 const events=[];for(let i=0;i<160;i++){w.stepPerson(d,events);w.notify(events)}
 A.equal(d.air,40);A.ok(!d.gone&&d.sos.heard.size===0);A.equal(events.filter(e=>e.kind==='distress').length,1);
 w.stepPerson(d);A.equal(d.gone,'под завалом')
}
{
 const w=alone(),r=w.get('beds'),events=[],p=r.p;
 const floor=w.cells.slice(p-2,p+3);
 for(const c of w.cells){c.spring=false;c.wet=0}
 const tick=n=>{for(let i=0;i<n*2;i++){w.t+=.5;w.tick+=2;w.water(events)}};
 w.power('spring',p);tick(38);A.ok(floor.every(c=>c.wet>=9));A.equal(r.damage,'broken');A.equal(w.working(r),false);
 const repair=structuredClone(r);tick(35);
 A.equal(r.damage,'ruined');A.equal(events.filter(e=>e.kind==='damage').length,2);
 w.power('spring',p);const water=()=>w.cells.reduce((s,c)=>s+c.wet,0),volume=water();
 tick(12);A.equal(water(),volume);r.grate=true;tick(90);
 A.equal(water()+w.metrics.runoff,volume);A.ok(!r.submerged);
 const [a,b]=w.people;
 a.p=p;b.p=p+1;w.stock.stone=5;w.stock.wood=4;
 const work=(kind,n)=>{
  let crew=[a,b].slice(0,n);
  for(const d of crew){A.ok(w.maintenance(d));A.equal(d.job.kind,kind);d.p=d.job.p}
  const job=a.job.team;A.ok(crew.every(d=>d.job.team===job));
  let t=0;
  while(job.work<job.need&&t<100){
   for(const d of crew)if(d.job)w.stepPerson(d);
   t+=DT
  }
  A.equal(job.work,job.need);A.equal(t,job.need/n);A.ok(crew.every(d=>!d.job));
  return t
 };
 report.dismantle=work('dismantle',2);A.equal(r.damage,'empty');A.equal(w.stock.stone,4);A.ok(!w.working(r));
 w.stock.wood=0;A.ok(!w.maintenance(a));w.stock.wood=4;
 report.replace=work('replace',2);A.ok(w.working(r));A.equal(w.stock.stone,2);A.equal(w.stock.wood,2);
 r.damage=repair.damage;report.restore=work('restore',1);A.ok(w.working(r));A.equal(w.stock.wood,1);A.equal(w.stock.stone,1)
}
{
 const w=alone();
 for(const c of w.cells){c.spring=false;c.wet=0;c.ladder=false;c.open=false}
 const wells=[83,84,85,86,87,88,89,90,91,92,93,125,126,127];
 for(const p of wells)w.cells[p].open=true;
 w.cells[125].ladder=true;w.cells[83].spring=true;
 for(let i=0;i<150;i++){w.tick+=2;w.t+=.5;w.water()}
 A.ok(wells.every(p=>w.cells[p].wet===10));A.equal(w.cells[94].wet,0);
 w.cells[83].spring=false;A.ok(w.power('drain',125));
 for(let i=0;i<200;i++){w.tick+=2;w.t+=.5;w.water()}
 A.equal(w.metrics.runoff,140);A.ok(wells.every(p=>!w.cells[p].wet))
}
{
 const w=alone();w.due=0;w.tradeTick();const t=w.trade;t.axle=0;w.t=t.arrive-10;w.tradeTick();
 A.equal(w.trade,null);A.ok(w.due>t.end&&!w.penalty);
 const u=new World('гора-22').run(2702),v=new World('гора-22').run(2702);
 A.ok(!u.trade.fault.heard.size);const self=u.metrics.self,fixed=v.metrics.fixed;
 u.run(45);A.equal(u.metrics.self,self+1);A.equal(u.trade,null);
 const d=v.alive.find(o=>o.name==='Агата');A.ok(v.grab(d));v.release(v.trade.stop);v.run(45);
 A.equal(v.metrics.fixed,fixed+1);A.ok(v.trade?.fixed);report.cart='without help departed, with help stayed'
}
for(const kind of ['breakdown','distant','damage','distress','startle','axle','restore','dismantle','replace'])A.ok(actionCue({kind}),kind);
console.log(report)

// Cancelling a grab and landing in more water must not buy another rescue timer.
{
 const w=new World('гора-236').run(1027);
 const f=w.alive.find(d=>d.air);
 w.run(24);A.ok(f.air>20);
 const left=f.air,signal=f.sos;
 A.ok(w.grab(f));w.run(1);w.release(-1,true);
 A.equal(f.air,left);A.equal(f.sos,signal);
 A.ok(w.grab(f));A.ok(w.release(f.p));A.equal(f.air,left);
 A.ok(w.grab(f));A.ok(w.release(w.get('beds').p));A.equal(f.air,0);
 A.equal(w.metrics.rescued,1);
 const c=w.cells[f.p];c.rubble=true;w.stepPerson(f);const elapsed=f.air;
 w.power('heat',c.p);A.equal(f.air,elapsed);
 A.equal(w.path(f.p,-1),null)
}
