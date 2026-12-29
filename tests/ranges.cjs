'use strict';
const A=require('node:assert/strict'),fs=require('node:fs');
const {World,X,Y}=require('../src/world.js');
const layout=w=>w.rooms.map(({k,x,y})=>[k,x,y]);
const first=w=>({
 rooms:layout(w),spawn:w.spawn,shaft:w.shaft,water:w.cells.filter(c=>c.spring).map(c=>c.p),
 arch:w.arch.map(a=>[a.x,a.y,a.w,a.type]),veins:w.veins.map(v=>[v.k,v.p,v.n]),stock:{...w.stock},plan:w.plan.k
});
const starts=new Set();
function check(w){
 const reachable=w.tree(w.home).dist,caseId=w.seed;
 A.ok(w.plan&&w.alive.length===7,caseId);
 A.equal(w.home,w.cart);A.ok(w.cells[w.box].box&&w.box===w.cart);
 A.deepEqual(w.rooms.map(r=>r.k),['beds']);A.equal(w.camp.level,0);
 A.deepEqual(w.cells.filter(c=>c.ladder).map(c=>c.p),[40+w.shaft]);
 A.ok(w.camp.count===6||w.camp.count===7);A.equal(w.stock.soup,0);
 const seen=new Set();
 for(const r of w.rooms){
  A.ok(reachable[r.p]<1000,caseId);
  for(let p=r.p-2;p<=r.p+2;p++){
   A.ok(!seen.has(p)&&w.safe(p)&&!w.cells[p].ladder&&Y(p)===r.y&&X(p)!==w.shaft,caseId);
   seen.add(p)
  }
 }
 for(const p of [...w.spawn,w.gate,...w.cats.map(c=>c.p)])A.ok(reachable[p]<1000&&w.safe(p),caseId);
 for(const [key,min,max] of [['food',7,11],['wood',4,6],['stone',2,5],['ore',0,3],['fuel',1,4]]){
  A.ok(w.stock[key]>=min&&w.stock[key]<=max,caseId+' '+key)
 }
 A.equal(w.cells.filter(c=>c.natural&&c.spring).length,w.land.lakes,caseId);
 for(const a of w.arch)for(let x=a.x;x<a.x+a.w;x++){
  const p=a.y*40+x;
  A.ok(!seen.has(p)&&w.cells[p].cave===a.type&&x!==w.shaft&&x<40&&x>=0,caseId);seen.add(p)
 }
 for(const v of w.veins){
  A.ok(!seen.has(v.p)&&!w.cells[v.p].open&&!w.cells[v.p].pressure&&X(v.p)!==w.shaft,caseId);seen.add(v.p)
 }
 for(const k of ['ore','fuel'])A.ok(w.veins.some(v=>v.k===k),caseId+' '+k);
 const faces=w.veins.filter(v=>w.adj(v.p).some(p=>reachable[p]<1000));
 starts.add(faces.map(v=>v.k).sort().join('+'));
 for(const v of w.veins)A.ok(v.n>0&&v.n<=24&&v.n%3===0,caseId)
}
for(let i=0;i<10000;i++)check(new World('гора-'+i));
for(const face of ['','fuel','ore','gold','crystal'])A.ok(starts.has(face),'missing initial layout: '+face);
const rows=[];
for(let i=0;i<100;i++){
 const seed='гора-'+(Math.imul(i+1,0x9E3779B1)>>>0).toString(36);
 const w=new World(seed),start=first(w);check(w);
 const replay=new World(seed);A.deepEqual(first(replay),start);
 w.run(600);replay.run(600);
 A.deepEqual([w.r,w.stock,w.events,layout(w)],[replay.r,replay.stock,replay.events,layout(replay)]);
 const settled=layout(w),projects=w.rooms.slice(1,4).map(r=>r.k);
 A.ok(w.t===600||w.status==='ruins'&&!w.alive.length,seed);
 // A failed expedition can die before finishing the opening projects.
 if(w.alive.length)A.ok(projects.length===3&&w.get('farm')&&w.get('store')&&w.get('hall'),seed);
 if(w.get('store')){A.equal(w.home,w.get('store').p);A.equal(w.box,w.home+2)}
 else A.equal(w.home,w.cart);
 A.equal(w.cells.filter(c=>c.box).length,1);
 w.run(3000);
 A.equal(w.metrics.stalled,0,seed);
 A.equal(w.camp.level,w.camp.history.length);
 for(const [j,h] of w.camp.history.entries()){
  A.equal(h.level,j+1);A.ok(h.coverage>=[10,22,36,50][j])
 }
 for(const r of w.rooms)for(let p=r.p-2;p<=r.p+2;p++)A.ok(w.at(p)===r&&!w.cells[p].ladder&&w.cells[p].open,seed);
 rows.push({seed,region:w.land.id,...start,projects,settled,level:w.camp.level,history:w.camp.history,coverage:w.coverage,end:w.t,people:w.alive.length,builds:w.planCount,trade:w.metrics.trade})
}
const variants=k=>new Set(rows.map(r=>JSON.stringify(r[k]))).size;
const counts=k=>rows.reduce((a,r)=>{a[r[k]]=(a[r[k]]||0)+1;return a},{});
const report={checked:10000,hourRuns:rows.length,regions:counts('region'),first:counts('plan'),levels:counts('level'),survivors:rows.filter(r=>r.people>0).length,
 distinct:Object.fromEntries(['rooms','settled','shaft','water','arch','veins','stock','projects'].map(k=>[k,variants(k)])),ore:{}};
for(const k of ['ore','fuel','gold','crystal']){
 const amounts=rows.map(r=>r.veins.filter(v=>v[0]===k).reduce((s,v)=>s+v[2],0));
 report.ore[k]=[Math.min(...amounts),Math.max(...amounts)]
}
console.log(report);
A.ok(variants('shaft')===11&&variants('settled')>=90&&variants('arch')>=95&&variants('veins')>=95&&variants('water')>20);
A.ok(variants('plan')===3&&variants('projects')>=5&&rows.some(r=>r.level===4)&&rows.filter(r=>r.end>=600).length>=90);
// Each batch can fluctuate. The pooled target is checked by balance.cjs.
A.ok(report.survivors>=50&&report.survivors<=76);
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify({report,rows},null,1));
