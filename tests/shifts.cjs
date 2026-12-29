'use strict';
const A=require('node:assert/strict'),fs=require('node:fs');
const {World,DT}=require('../src/world.js'),{make,kinds}=require('../src/sound.js');
const seed='гора-12',w=new World(seed),hours=[],runs=new Map();
const stock=()=>{const {food,soup,...rest}=w.stock;return {food:food+soup,...rest}};
for(let h=1;h<=4;h++){
 const marks=[];let total=0,sleep=0,idle=0,wetTime=0,longest=0,maxDelta=0,moves=0;
 for(let tick=0;tick<3600/DT;tick++){
  const prev=w.liftPos,exists=w.get('lift');
  w.step();
  if(exists){const delta=Math.abs(w.liftPos-prev);maxDelta=Math.max(maxDelta,delta);if(delta)moves++}
  for(const d of w.alive){total++;if(d.active==='sleep')sleep++;if(!d.job&&!d.air)idle++}
  let wet=false;
  for(const r of w.rooms){
   const damp=w.cells.slice(r.p-2,r.p+3).some(c=>c.wet);
   if(damp)wet=true;
   runs.set(r,damp?(runs.get(r)||0)+DT:0);
   longest=Math.max(longest,runs.get(r))
  }
  if(wet)wetTime+=DT;
  if(w.t%60===0)marks.push(stock());
 }
 const pct=n=>Math.round(n*10000/total)/100;
 const ranges={};
 for(const k in marks[0]){
  const n=marks.map(row=>row[k]).sort((a,b)=>a-b);
  ranges[k]=[n[0],(n[29]+n[30])/2,n[59]]
 }
 const events=w.incidents.filter(x=>x.t>=3600*(h-1)).map(x=>[x.kind,x.t,x.end-x.t,x.lost,x.by]);
 hours.push({h,population:w.alive.length,sleep:pct(sleep),idle:pct(idle),wetTime,longest,maxDelta,moves,ranges,events});
}
for(const h of hours){
 A.ok(h.population>0&&h.sleep>31&&h.sleep<35&&h.idle<6&&h.maxDelta<=.5&&h.moves>0);
 A.ok(h.events.length>=3&&h.events.every(e=>['rats','fire','cable'].includes(e[0])));
 A.ok(h.ranges.food[1]<16&&h.ranges.fuel[1]<8&&h.ranges.ore[1]<10);
}
// An open source may now fill a room. In this world the works eventually drain it.
A.ok(hours[0].wetTime>0&&hours[0].longest<3600);
A.ok(!w.rooms.some(r=>r.submerged));
for(const [kind,code,t,action] of [['rats','гора-53',634,'wrath'],['fire','гора-2',1445,'spring'],['cable','гора-6',1334,'grace']]){
 const s=new World(code);s.run(t);A.equal(s.incident.kind,kind);
 const target=s.incident.p;
 A.ok(s.power(action,target));if(kind==='fire')A.equal(s.incident,null);s.run(1);A.equal(s.incident,null);
 if(action==='spring'){s.power('spring',target);s.run(70);A.ok(!s.cells[target].spring&&!s.cells[target].wet)}
}
const m=new World(seed);m.run(30);
const d=m.alive[0];A.ok(m.divine('wrath',d.p,d));A.equal(d.stun,m.t+10);A.ok(m.divine('grace',d.p,d));A.equal(d.stun,0);A.equal(d.grace,m.t+60);
const p=m.cells.find(c=>c.p>=40&&c.open&&!c.ladder&&!m.at(c.p)&&!c.rubble).p;
A.ok(m.power('wrath',p)&&m.cells[p].rubble);A.ok(m.power('grace',p)&&!m.cells[p].rubble&&m.cells[p].prop);
let peak=0,buffers=0;
for(const kind of kinds)
 for(const rate of [44100,48000])for(let n=0;n<5;n++){
  const f=make(kind,n,rate);A.ok(f.length>0&&f.every(Number.isFinite)&&!f.at(-1));
  const top=f.reduce((a,b)=>Math.max(a,Math.abs(b)),0);A.ok(top>0&&top<.22);peak=Math.max(top,peak);buffers++;
 }
const result=JSON.stringify({seed,hours,buffers,peak},null,2);
if(process.argv[2])fs.writeFileSync(process.argv[2],result);console.log(result);
