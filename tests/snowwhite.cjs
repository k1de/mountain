'use strict';
const A=require('node:assert/strict');
const {World}=require('../src/world.js');
const {actionCue,kinds}=require('../src/sound.js');
const start=()=>new World('snowwhite');
for(const code of ['SnowWhite','SNOWWHITE','snowwhite1','snowwhite ','гора-snowwhite','35','236']){
 const w=new World(code).run(600);
 A.equal(w.tale,undefined);A.ok(w.people.every(d=>!d.knack));A.ok(!w.power('hand',30))
}
const w=start(),f=w.tale;
A.equal(new Set(w.alive.map(d=>d.name)).size,7);
A.equal(new Set(w.alive.map(d=>d.knack)).size,7);
// Greetings only happen on approach. Standing nearby does not keep a smile alive.
{
 const tale=require('../src/snowwhite.js'),s=start(),f=s.tale;
 Object.assign(f,{stage:'home',task:'cook',p:5,x:5,y:0,until:100});
 for(const d of s.people)d.p=22;
 for(const c of s.cats)c.x=23;
 const tick=t=>{s.t=t;tale.step(s);return f.smileUntil>t};
 s.people[0].p=45;A.ok(!tick(10));
 s.people[0].p=6;A.ok(tick(11));A.ok(!tick(12.5));A.ok(!tick(20));
 s.cats[0].x=4;A.ok(tick(21));A.ok(!tick(23));
 s.visitor={kind:'hare',x:94};A.ok(tick(27));
 f.stage='apple';A.ok(!tick(28))
}
let crew=0;
const cues={},stages=[];
while(w.t<600){
 const events=[],stage=f.stage,n=w.stock.crystal;
 w.step(events);
 if(f.stage!==stage)stages.push(f.stage);
 for(const e of events){
  if(e.begin)continue;
  const cue=actionCue(e);
  if(cue)A.ok(kinds.includes(cue[0]));
  cues[e.kind]=(cues[e.kind]||0)+1
 }
 if(f.stage==='apple'){
  A.ok(!w.trade);A.equal(w.t-f.since<48,true)
 }
 if(f.stage==='sleep')crew=Math.max(crew,w.alive.filter(d=>d.job?.kind==='glass'&&d.job.done).length);
 if(stage==='sleep'&&f.stage==='vigil'){
  A.ok(w.metrics.crystals>f.cut);A.equal(w.stock.crystal,n-3);
  A.ok(!f.glassTask)
 }
}
A.deepEqual(stages,['arrival','welcome','home','guest','apple','sleep','vigil','thaw','bloom','life']);
A.equal(f.story[0].text,'Нас семеро. Кто поставил восьмую миску?');
A.equal(crew,2);
A.equal(f.outcome,'lanterns');
A.deepEqual([...f.lamps].sort(),[0,1,2,3,4,5,6]);
A.ok(f.meals&&f.gardens&&f.pets);
A.equal(cues.hiss,2);A.equal(cues.awaken,1);
for(const kind of ['hiss','fall','awaken','glass','watch','kettle','watering','rustle','dropApple'])A.ok(cues[kind]&&actionCue({kind}));
A.deepEqual(w,start().run(600));
for(const [at,power,outcome] of [[350,'hand','hand'],[411,'grace','grace'],[466,'grace','grace'],[540,'grace','grace']]){
 const s=start().run(at),a=s.tale;
 const p=power==='hand'?a.apple:a.clearing;
 A.ok(!s.power(power,2));
 const crystal=s.stock.crystal;
 A.ok(s.power(power,p));A.equal(a.outcome,outcome);
 A.ok(!s.power(power,p));A.ok(!a.glassTask);A.equal(s.stock.crystal,crystal);
 A.ok(!s.alive.some(d=>['glass','watch'].includes(d.job?.kind)));
 s.run(3600-at);
 A.equal(a.stage,'life');A.equal(a.outcome,outcome);A.equal(s.t,3600);A.equal(s.metrics.stalled,0);
 A.ok(s.metrics.trade>1&&a.meals>2&&a.gardens>2&&a.pets>2)
}
// No worker, no free lantern. No crystal, no free coffin.
const bare=start().run(389);
bare.stock.crystal=0;bare.veins=bare.veins.filter(v=>v.k!=='crystal');
for(const d of bare.alive){bare.cancel(d);A.equal(require('../src/snowwhite.js').work(bare,d),false)}
A.ok(!bare.tale.glassTask);
const away=start().run(417);
for(const d of away.alive){away.cancel(d);d.stun=away.t+25}
away.run(15);A.equal(away.tale.lamps.length,0);
w.run(3000);A.equal(w.t,3600);A.equal(w.metrics.stalled,0);A.equal(w.tale.stage,'life');
console.log('Snow White · isolation, actual mining, two builders, seven watches, interventions and silent replay OK');
