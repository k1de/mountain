'use strict';
const fs=require('node:fs'),A=require('node:assert/strict');
const {World,DAY,SEASON,SEASON_DAYS,DT,seasons}=require('../src/world.js');
A.equal(SEASON_DAYS,3);
const starts=[0,0,0,0],outcomes=starts.map(()=>[0,0,0]),sequence=new Set(),friendships=new Set(),visitorOrder=new Set();
let wetRoads=0,snow=0,newBonds=0,lost=0,trained=0,handoffs=0,retired=0,trade=0,storms=0,calls=0;
for(let i=0;i<100;i++){
 const seed='гора-'+(Math.imul(i+1,0x9E3779B1)>>>0).toString(36);
 const w=new World(seed),first=w.season,faces=[],events=[];
 starts[first]++;
 friendships.add(w.people.map(o=>o.friend).join(' '));
 let last=0;
 for(;w.t<3600&&w.status==='alive';){
  if(w.t%DAY===0){
   A.equal(w.season,(first+Math.floor(w.t/SEASON))%4);
   A.equal(w.seasonDay,w.day%3||3);
   A.equal(w.seasonProgress,(w.seasonDay-1)/3);
   A.ok(w.forecast);
   if(w.t%SEASON===0)outcomes[w.season][w.outlook+1]++;
  }
  events.length=0;w.step(events);
  if(w.visitor?.t===w.t)faces.push(w.visitor.kind);
  if(w.trade&&w.trade.arrive-w.trade.travel===w.t){
   const weather=w.weather;
   if(weather?.rain||weather?.snow){wetRoads++;A.ok(w.trade.travel>=20)}
   if(weather?.snow)snow++;
   if(w.season===1&&w.outlook>0)A.equal(w.trade.end-w.trade.arrive,48);
   if(w.season===2&&w.outlook>0)A.equal(w.trade.pay,w.penalty?2:4)
  }
  for(const e of events){
   if(e.kind==='thunder'){storms++;A.equal(w.weather?.flash,0);A.ok(w.weather?.rain>0)}
   if(e.kind==='distress'){calls++;A.equal(w.people.find(d=>d.id===e.id).air,DT)}
  }
  if(w.serial>last){
   for(let j=w.events.length-1;j>=0&&w.events[j].id>last;j--){
    const e=w.events[j];
    if(e.title==='Напарники')newBonds++;
    if(e.title==='Наследство')handoffs++
   }
   last=w.serial
  }
  if(w.t%DAY===0)for(const d of w.alive){
   A.ok(d.story.length<=4&&d.story.length>0&&d.story[0]===d.memory);
   A.notEqual(d.friend,d.id)
  }
 }
 if(!w.alive.length)lost++;
 A.equal(w.metrics.stalled,0);
 trained+=w.metrics.learned;retired+=w.generation;trade+=w.metrics.trade;
 if(w.incidents.length>=3)sequence.add(w.incidents.slice(0,3).map(e=>e.kind).join(' '));
 if(faces.length>=3)visitorOrder.add(faces.slice(0,3).join(' '))
}
A.ok(starts.every(n=>n>0)&&outcomes.every(row=>row.every(n=>n>0)));
A.ok(sequence.size>6&&visitorOrder.size>6&&friendships.size>75);
A.ok(newBonds&&wetRoads&&snow&&storms&&trained&&handoffs&&retired&&calls);
const result={seasons,starts,outcomes,incidentOrders:sequence.size,visitorOrders:visitorOrder.size,friendships:friendships.size,newBonds,trained,handoffs,retired,trade,wetRoads,snow,storms,calls,lost};
console.log(result);
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2))
