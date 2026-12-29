'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 const errors=[];p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('file://'+d+'/index.html?test&seed=гора-35&t=0');
 await p.waitForFunction(()=>window.testGame);
 const press=k=>p.keyboard.press(k),speed=()=>p.evaluate(()=>testGame.speed);
 A.deepEqual(await p.locator('#speed button').evaluateAll(bs=>bs.map(b=>+b.dataset.speed)),[0,1,3,9]);
 for(const width of [640,900,1280,1920]){
  await p.setViewportSize({width,height:Math.round(width*.625)});
  const fit=await p.evaluate(()=>{
   const {right,left}=document.querySelector('footer').getBoundingClientRect();
   const bs=[...document.querySelectorAll('footer button')].map(b=>b.getBoundingClientRect());
   return bs.every((b,i)=>b.width>0&&b.right<=right&&b.left>=left&&(!i||b.left>=bs[i-1].right))
  });
  A.ok(fit,'footer '+width);
  await press('F2');
  A.deepEqual(await p.locator('[data-dev-speed]').evaluateAll(bs=>bs.map(b=>+b.dataset.devSpeed)),[25,50]);
  A.ok(await p.evaluate(()=>document.querySelector('#moment').getBoundingClientRect().right<=document.querySelector('#body').getBoundingClientRect().right),'F2 '+width);
  A.equal(await p.evaluate(()=>new Set([...document.querySelectorAll('[data-dev-speed]')].map(b=>b.offsetTop)).size),1);
  if(width===1280)await p.screenshot({path:'checks/speed-dev.png'});
  await press('Escape')
 }
 await p.setViewportSize({width:1280,height:720});
 for(const n of [1,3,9,25,50]){
  const dev=n>9;
  if(dev)await press('F2');
  await p.click('[data-'+(dev?'dev-':'')+'speed="'+n+'"]');
  A.equal(await speed(),n);A.ok(await p.isHidden('#toast'));
  A.equal(await p.isVisible('#fast'),dev);
  if(dev)A.equal(await p.textContent('#fast'),'▶▶ ×'+n);
  else A.equal(await p.getAttribute('#speed [aria-pressed=true]','data-speed'),String(n));
  if(n===9){await p.mouse.move(1,1);await p.screenshot({path:'checks/speed-bar.png'})}
  await p.waitForTimeout(330);await press('Space');A.equal(await speed(),0);
  const a=await p.evaluate(()=>testGame.w.t);await p.waitForTimeout(200);
  A.equal(await p.evaluate(()=>testGame.w.t),a);
  await p.click('[data-speed="0"]');A.equal(await speed(),n)
 }
 await p.click('#fast');A.equal(await speed(),1);await press('Space');
 A.ok(await p.evaluate(()=>{
  const a=testGame.w,b=new Mine.World(a.seed).run(a.t);
  const digest=w=>JSON.stringify([w.r,w.events,w.stock,w.people.map(d=>[d.p,d.job?.key,d.energy])]);
  return digest(a)===digest(b)
 }));
 A.deepEqual(errors,[]);console.log('×1, ×3, ×9, F2 ×25 and ×50 · pause, resume, replay and four widths OK')
}).catch(e=>{console.error(e);process.exitCode=1})
