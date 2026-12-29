'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 const errors=[];p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('file://'+d+'/index.html?test&seed=гора-3');
 await p.waitForFunction(()=>window.testGame);
 const state=()=>p.evaluate(()=>{
  const w=testGame.w;
  return [w.seed,w.land.name,w.shaft,w.rooms.map(r=>[r.k,r.x,r.y]),w.arch.map(a=>[a.x,a.y,a.w]),w.land.totals]
 });
 const start=await state();
 A.equal(start[0],'3');A.equal(start[1],'Золотые россыпи');
 const select=async label=>{
  await p.click('#title');await p.getByText(label,{exact:true}).click();await p.click('.action.primary')
 };
 await select('Повторить этот мир');A.deepEqual(await state(),start);
 await select('Случайная гора');const random=await state();A.match(random[0],/^[a-z0-9]{1,7}$/);A.notEqual(random[0],start[0]);
 A.ok(!new URL(p.url()).searchParams.has('seed'));
 await p.reload();await p.waitForFunction(()=>window.testGame);A.notEqual((await state())[0],random[0]);
 for(const code of [1,2,3,13,89]){
  await p.click('#title');await p.fill('input[aria-label="Код мира"]',code===2?'гора-2':String(code));
  await p.getByText('Начать по коду',{exact:true}).click();await p.click('.action.primary');
  const current=await state();A.equal(current[0],String(code));A.equal(new URL(p.url()).searchParams.get('seed'),String(code));
  if(code===3)A.deepEqual(current,start);
  for(const button of ['#project','#ore']){
   await p.click(button);A.ok((await p.textContent('#body')).includes(current[1]));
   if(button==='#ore')A.deepEqual(await p.locator('#body .row strong').evaluateAll(nodes=>nodes.slice(-4).map(n=>Number(n.textContent))),
    await p.evaluate(()=>['ore','fuel','gold','crystal'].map(k=>testGame.w.veins.reduce((s,v)=>s+(v.k===k?v.n:0),0))));
   await p.click('#close')
  }
 }
 A.deepEqual(errors,[]);console.log('Five mountain types, seed input, random world, replay, reload and mineral amounts OK')
}).catch(e=>{console.error(e);process.exitCode=1})
