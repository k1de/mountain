'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),{World,DT}=require('../src/world.js');
const seed='гора-253',w=new World(seed);
const behaviors=w.cats.map(()=>new Set()),visits=[],hits=[],levels=w.cats.map(()=>new Set());
let eliminated=0,maxMove=0;
for(let i=0;i<3600/DT;i++){
 const before=w.cats.map(c=>[c.x,c.y,c.caught]);
 w.step();
 if(w.visitor?.t===w.t)visits.push(w.visitor);
 for(const c of w.cats){
  const [x,y,n]=before[c.id];
  const distance=Math.abs(x-c.x)+Math.abs(y-c.y);
  maxMove=Math.max(maxMove,distance);
  A.ok(distance<=.501&&Number.isFinite(distance));
  A.ok(c.x>=0&&c.x<=39&&c.y>=0&&c.y<=5);
  behaviors[c.id].add(c.mood);levels[c.id].add(Math.floor(c.y));
  if(n<c.caught){
   A.equal(w.at(c.p)?.k,'store');A.equal(w.incidents.at(-1).kind,'rats');
   hits.push([w.t,c.name,w.incidents.at(-1).left]);eliminated++
  }
 }
}
A.equal(w.status,'alive');
A.deepEqual([...new Set(visits.map(v=>v.kind))].sort(),['deer','fox','hare']);
A.ok(visits.some(v=>v.fled)&&visits.some(v=>v.met&&v.kind==='deer'));
A.ok(visits.every((v,n)=>n===0||v.t-visits[n-1].t>=120));
A.ok(w.cats.every(c=>c.caught&&c.meetings&&c.friend!=null));
for(const [i,set] of behaviors.entries()){
 A.ok(set.has('wash')&&set.has('nap')&&set.has('purr')&&set.has('hunt'));
 A.ok(levels[i].size>=3)
}
A.equal(w.incidents.filter(e=>e.kind==='rats').reduce((n,e)=>n+5-e.left,0),eliminated);
const first=w.incidents[0];
A.ok(first.left<5&&first.end&&first.by);
const unattended=new World(seed).run(first.t);
for(const c of unattended.cats){c.edge=null;unattended.catRest(c,'nap','Спит',60)}
unattended.run(60);
A.ok(unattended.incidents[0].lost>first.lost);
A.ok(unattended.incidents[0].left===5);
const result={seed,visitors:visits.length,encounters:visits.filter(v=>v.met).length,maxMove,hits,
 cats:w.cats.map(c=>({name:c.name,caught:c.caught,meetings:c.meetings,behaviors:[...behaviors[c.id]]})),
 lost:[first.lost,unattended.incidents[0].lost]};
console.log(result);if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2))
