'use strict';
const fs=require('node:fs'),A=require('node:assert/strict');
const {World}=require('../src/world.js');
const count=+process.argv[3]||100,start=+process.argv[4]||0;
const total={},samples=[];
let alive=0,lakes=0,found=0,castles=0;
for(let i=start;i<start+count;i++){
 const seed='гора-'+(Math.imul(i+1,0x9E3779B1)>>>0).toString(36);
 const w=new World(seed);
 let noWood=0,wet=0,stock=0,blocked=0;
 for(;w.t<3600&&w.status==='alive';){
  w.run(5);
  for(const [k,n] of Object.entries(w.stock))A.ok(n>=0&&Number.isInteger(n),[seed,k,n]);
  if(!w.stock.wood)noWood++;
  if(w.rooms.some(r=>r.submerged))wet++;
  if(!w.stock.food&&!w.stock.soup)stock++;
  if(w.plan&&w.t-(w.plan.progress??w.plan.start)>100)blocked++;
  A.ok(w.cells.every(c=>c.wet>=0&&c.wet<=10),seed)
 }
 if(w.alive.length)alive++;
 if(w.camp.level===4)castles++;
 for(const [k,n] of Object.entries(w.metrics))total[k]=(total[k]||0)+n;
 lakes+=w.land.lakes;found+=w.arch.filter(a=>a.found&&a.type==='lake').length;
 samples.push({seed,alive:w.alive.length,plans:w.planCount,minutes:w.t/60,noWood,wet,stock,blocked,broken:w.metrics.broken,ruined:w.metrics.ruined,replaced:w.metrics.replace,reason:w.past.at(-1)?.reason})
}
const report={count,alive,castles,lakes,found,total,wet:samples.filter(a=>a.wet).length};
console.log(JSON.stringify(report));
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify({report,samples},null,2));
