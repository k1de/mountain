'use strict';
const A=require('node:assert/strict'),fs=require('node:fs');
const {World,DT,thresholds}=require('../src/world.js');
const seed='гора-35';
const fresh=()=>{
 const w=new World(seed);
 for(const d of w.people){w.cancel(d);Object.assign(d,{p:w.shaft,role:7,rank:0,hunger:0,energy:100,trait:'смелый'})}
 return w
};
function access(){
 const w=fresh(),n=w.camp.count;
 A.equal(w.coverage,3);A.equal(w.camp.level,0);
 A.deepEqual(w.rooms.map(r=>r.k),['beds']);
 A.deepEqual(w.cells.filter(c=>c.ladder).map(c=>c.p),[w.shaft+40]);
 const closed=210;w.open(closed);w.claim();A.equal(w.camp.count,n);
 const passage=w.shaft+40;
 for(let p=passage+1;w.camp.count<20&&p<80;p++){
  w.cells[p].pressure=0;w.open(p);w.claim();
  if(w.coverage<10)A.equal(w.camp.project,null)
 }
 A.equal(w.camp.project.level,1);A.equal(w.camp.level,0);
 const peak=w.camp.count;w.cells[passage].wet=9;w.routeReset();w.claim();
 A.equal(w.camp.count,peak);
 w.cells[passage].wet=0;w.routeReset();w.claim();A.equal(w.camp.count,peak);
 return w
}
function timed(kind,count){
 const w=kind==='raise'?access():fresh(),crew=w.people.slice(0,count);
 const d=crew[0],target=w.shaft+80,p=w.shaft+40;
 if(kind==='raise'){
  for(const a of crew)A.ok(w.raiseCamp(a));
  const pending=w.camp.project;
  d.p=w.get('beds').p;w.stepPerson(d);A.equal(pending.work,0);
 }else{
  d.p=p;w.stock.stone=1;
  A.ok(w.job(d,kind,p,'','',6,{key:'dig'+target,target,role:1}));
  for(const a of crew.slice(1))A.ok(w.helpCrew(a))
 }
 const team=d.job.team;
 for(const a of crew){a.p=a.job.p;A.equal(a.job.team,team)}
 let ticks=0;
 while(team.work<team.need&&ticks<200){
  for(const a of crew)if(a.job)w.stepPerson(a);
  ticks++;A.equal(team.work,Math.min(ticks*DT*count,team.need))
 }
 A.ok(!crew.some(a=>a.job?.team===team));
 if(kind==='raise'){
  A.equal(w.camp.level,1);A.equal(w.camp.history.length,1);A.equal(w.camp.project,null)
 }else{
  A.ok(w.cells[target].open);A.equal(crew.reduce((n,a)=>n+(a.cargo?.n||0),0),2)
 }
 return ticks*DT
}
const timings={};
for(const kind of ['dig','raise']){
 const single=timed(kind,1),pair=timed(kind,2);
 A.equal(single,pair*2);timings[kind]={single,pair}
}
timings.raise.three=timed('raise',3);
{
 const w=access(),[a,b]=w.people;
 A.ok(w.raiseCamp(a));a.p=a.job.p;w.stepPerson(a);
 const project=w.camp.project;w.cancel(a);
 A.ok(w.raiseCamp(b));b.p=b.job.p;b.grace=60;w.stepPerson(b);
 A.equal(project.work,DT*2.6)
}
{
 const w=fresh(),[a,b]=w.people,v=w.veins.find(v=>v.n>=3),stock=v.n;
 delete v.mineTask;
 A.ok(w.job(a,'mine',a.p,'','',3,{key:'vein'+v.p,vein:v,target:v.p}));A.ok(w.helpCrew(b));
 for(let n=0;n<6;n++){w.stepPerson(a);w.stepPerson(b)}
 A.equal(stock-v.n,3);A.equal(w.metrics.mined,3);A.equal((a.cargo?.n||0)+(b.cargo?.n||0),3);
 A.ok(a.job?.kind!=='mine'&&b.job?.kind!=='mine'&&!v.mineTask)
}
const w=new World(seed),peaks={},atWork=new Set();
while(w.status==='alive'&&w.t<3600){
 w.step();
 const groups=new Map();
 for(const d of w.alive){
  const j=d.job;
  if(!j?.team||j.p!==d.p||j.done<=0)continue;
  if(j.kind==='raise'){A.ok(d.p<40&&d.active==='hammer');atWork.add(j.team.level)}
  groups.set(j.team,(groups.get(j.team)||0)+1);
  peaks[j.kind]=Math.max(peaks[j.kind]||0,groups.get(j.team))
 }
}
A.deepEqual([...atWork],[1,2,3,4]);A.deepEqual(w.camp.history.map(e=>e.level),[1,2,3,4]);
for(const h of w.camp.history)A.ok(h.coverage>=thresholds[h.level]);
A.ok(peaks.dig>=2&&peaks.raise>=2&&peaks.build>=2);
A.equal(w.home,w.get('store').p);A.ok(w.cells[w.box].box&&!w.cells[w.cart].box);
// Measure just the main gate and its towers, including the fence tips and flagpoles, excluding outlying cottages.
function gateSize(level){
 const paint=fs.readFileSync(require('node:path').join(__dirname,'../src/paint.js'),'utf8');
 const pieces=paint.slice(paint.indexOf(' function roofs('),paint.indexOf(' function lodge('))+
   paint.slice(paint.indexOf(' const forts='),paint.indexOf(' function scaffold('));
 let left=Infinity,right=-Infinity,height=0;
 function rect(x,y,b,h){
  if(!h||y>=-7)return;
  left=Math.min(left,Math.round(x));right=Math.max(right,Math.round(x)+Math.round(b));height=Math.max(height,-Math.round(y))
 }
 Function('rect','px','round','F','level',pieces+';function lodge(){} gatehouse(0,level)')(rect,(x,y)=>rect(x,y,1,1),Math.round,0,level);
 return {width:right-left,height}
}
const sizes=[2,3,4].map(gateSize);
for(const [i,s] of sizes.entries())if(i){
 A.ok(s.width>sizes[i-1].width&&s.height>sizes[i-1].height)
}
const result={seed,timings,peaks,sizes,history:w.camp.history};
console.log(result);
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2))
