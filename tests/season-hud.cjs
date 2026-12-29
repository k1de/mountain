'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 const errors=[];p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('file://'+d+'/index.html?test&seed=гора-35');
 await p.waitForFunction(()=>window.testGame);
 for(const width of [800,1280,1920]){
  await p.setViewportSize({width,height:width*9/16});
  await p.mouse.move(1,1);
  await p.evaluate(()=>{testGame.start('гора-35');testGame.tempo(0)});
  await p.hover('#seasonTime');
  const seasons=new Set();
  for(let i=0;i<12;i++){
   const result=await p.evaluate(time=>{
    const g=testGame;if(time)g.run(time-g.w.t);
    const bar=document.querySelector('#seasonTime'),tip=document.querySelector('#tip');
    const style=getComputedStyle(bar,'::before');
    return [document.querySelector('#season').textContent,bar.getAttribute('aria-valuenow'),
      parseFloat(style.width)/bar.getBoundingClientRect().width,tip.hidden,tip.textContent,
      g.w.forecast,tip.getBoundingClientRect().top>=document.querySelector('header').getBoundingClientRect().bottom];
   },i*120);
   const [label,value,fraction,hidden,hint,forecast,below]=result;
   seasons.add(label);
   A.equal(+value,Math.floor(i%3*100/3));A.ok(Math.abs(fraction-i%3/3)<0.002);
   A.ok(!hidden&&below);A.equal(hint,label+' · день '+(i%3+1)+' из 3\n'+forecast)
  }
  A.equal(seasons.size,4)
 }
 A.deepEqual(errors,[]);console.log('Season bar and hover updates · 12 days, four seasons and three widths OK')
}).catch(e=>{console.error(e);process.exitCode=1})
