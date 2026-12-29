'use strict';
// A full hour, with and without observation. Event recording must not change the world.
const A=require('node:assert/strict'),fs=require('node:fs');
const {World,DT}=require('../src/world.js'),{kinds,make,actionCue}=require('../src/sound.js');
const seed='гора-192',w=new World(seed),seconds=3600,events=[],counts={},first={};
for(let i=0;i<seconds/DT;i++){
 events.length=0;w.step(events);
 for(const e of events){
  const cue=actionCue(e);
  if(!cue)continue;
  const [sound,level]=cue;
  A.ok(kinds.includes(sound)&&level>0&&level<=1);
  A.ok(Number.isInteger(e.p)&&w.cells[e.p]);
  if(e.kind==='build')A.equal(w.at(e.p).made,w.t);
  if(e.kind==='sell')A.equal(w.trade.sold,true);
  counts[e.kind]=(counts[e.kind]||0)+1;
  first[e.kind]??={sound,t:w.t}
 }
}
A.equal(w.t,seconds);
A.equal(counts.sell,w.metrics.trade);
A.equal(counts.raise,w.camp.history.filter(z=>z.t>0).length);
A.deepEqual(w,new World(seed).run(seconds));
for(const kind of ['pet','pounce','cook','eat','build','smelt','smith','harvest','sleep','sell','deliver'])A.ok(counts[kind]>0,kind);
for(const [item,expected] of [['ore','chips'],['metal','crate'],['food','leaves'],['gold','coin']])
 A.equal(actionCue({kind:'deliver',item})[0],expected);
A.equal(actionCue({kind:'sell',begin:true}),undefined);
A.equal(actionCue({kind:'build',begin:true}),undefined);
// Compare energy, not just the highest sample. Limit all variants of the long effects.
const loudest={};
for(const kind of kinds){
 let max=0;
 for(let v=0;v<5;v++){
  const samples=make(kind,v,48000);
  const energy=samples.reduce((n,x)=>n+x*x,0)/48000;
  max=Math.max(max,energy);
  const limit=kind==='thunder'?.0181:kind==='wrath'?.0131:.00801;
  A.ok(energy>1e-8&&energy<=limit**2,kind);
 }
 loudest[kind]=Number((10*Math.log10(max)).toFixed(2))
}
A.ok(loudest.wagon<=loudest.pick+1);
const result={seed,seconds,counts,first,maxEnergyDBFS1s:loudest};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2));
console.log('World',seconds,'s ·',Object.keys(counts).length,'actions ·',kinds.length,'sounds · same world OK');
