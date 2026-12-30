'use strict';
const fs=require('node:fs'),A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 p.on('console',m=>{if(m.text().startsWith('motion'))console.log(m.text())});const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('file://'+(process.argv[2]||d)+'/index.html?test&seed=гора-35');
 await p.waitForFunction(()=>window.testGame);
 const result=await p.evaluate(()=>{
  testGame.tempo(0);
  const out=[],c=document.querySelector('#world');
  for(const start of [0,780,1030,1063,1618,1840]){
   const w=new Mine.World('гора-35').run(start);
   let count=0,max=0,large=0,walk=0,air=0,capacity=0,grips=0;
   const prev=new Map();
   for(let i=0;i<100;i++){
    w.step();
    if(w.people.some(d=>d.motion?.grip&&!d.air))grips++;
    capacity=Math.max(capacity,w.alive.filter(d=>d.motion?.ride).length);
    for(let n=0;n<15;n++){
     Paint.draw(c,w,{time:w.t-.25+n/60,alpha:n/15,elapsed:1/60,mode:'hand',mouse:{inside:false}});
     for(const a of w.alive){
      const xy=[Math.round(a.sx),Math.round(a.sy)],o=prev.get(a);
      if(o){
       const delta=Math.max(Math.abs(xy[0]-o[0]),Math.abs(xy[1]-o[1]));
       count++;if(delta>2){if(!large)console.log('motion',w.t,n,a.id,o,xy,a.active,a.thought,a.job?.kind,a.p,JSON.stringify(a.motion));large++}
       if(a.motion)walk++;
       if(a.motion?.ride)air++;
       max=Math.max(max,delta)
      }
      prev.set(a,xy)
     }
    }
   }
   out.push({start,count,large,max,walk,lift:air,capacity,grips})
  }
  return out
 });
 console.log(result);A.deepEqual(errors,[]);
 if(!process.argv[2]){
  A.ok(result.some(r=>r.grips));A.ok(result.at(-1).lift>0);A.equal(Math.max(...result.map(r=>r.capacity)),3);
  for(const t of result){A.ok(t.walk>100);A.equal(t.large,0)}
  fs.writeFileSync(d+'/checks/motion.json',JSON.stringify(result,null,2))
 }
}).catch(e=>{console.error(e);process.exitCode=1})
