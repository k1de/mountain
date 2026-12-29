'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 const errors=[];p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('file://'+d+'/index.html?test&seed=гора-35');
 await p.waitForFunction(()=>window.testGame);
 // Compare the same paused glade with and without its visitor, including the ground shadow.
 for(const [t,kind,maxW,maxH] of [[40,'deer',48,19],[353.25,'hare',10,14],[1083.25,'fox',18,10]]){
  await p.mouse.move(1,1);
  const a=await p.evaluate(time=>{
   const g=testGame;g.tempo(0);g.run(time-g.w.t);
   const v=g.w.visitor, x=Math.round(v.x), pixels=()=>document.querySelector('#world').getContext('2d').getImageData(x-18,62,64,31).data;
   const before=pixels();g.w.visitor=null;g.refresh();
   const after=pixels();g.w.visitor=v;g.refresh();
   let l=64,r=-1,top=31,b=-1;
   for(let i=0;i<before.length;i+=4){
    if(before[i]===after[i]&&before[i+1]===after[i+1]&&before[i+2]===after[i+2])continue;
    const u=i/4%64,y=Math.floor(i/256);
    l=Math.min(l,u);r=Math.max(r,u);top=Math.min(top,y);b=Math.max(b,y)
   }
   return {kind:v.kind,name:v.name,width:r-l+1,height:b-top+1,x}
  },t);
  A.equal(a.kind,kind);
  A.ok(a.width>4&&a.width<=maxW&&a.height>5&&a.height<=maxH,JSON.stringify(a));
  for(const x of kind==='deer'?[a.x,a.x+26]:[a.x]){
   await p.mouse.move(2*x,2*85);
   A.ok(await p.isVisible('#tip'));A.equal(await p.textContent('#tip'),a.name)
  }
  await p.mouse.move(2*a.x,2*68);
  A.ok(await p.isHidden('#tip')||await p.textContent('#tip')!==a.name);
 }
 A.deepEqual(errors,[]);console.log('Animal sizes and hints for four species OK')
}).catch(e=>{console.error(e);process.exitCode=1})
