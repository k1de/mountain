'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 const errors=[];p.setDefaultTimeout(5000);p.on('pageerror',err=>errors.push(String(err)));
 const tool=n=>p.keyboard.press(String(n)),at=(x,y)=>p.mouse.click(x*2,y*2);
 const state=()=>p.evaluate(()=>{
  const w=testGame.w,c=w.cells[208];
  return {open:c.open,ladder:c.ladder,drain:!!c.drain,wet:c.wet,spring:c.spring,natural:c.natural,tip:document.querySelector('#tip').textContent}
 });
 for(const lang of ['ru','en']){
  await p.goto('file://'+d+'/index.html?test&seed=гора-2&lang='+lang+'&t=0');
  await p.waitForFunction(()=>window.testGame);
  const en=lang==='en';
  A.equal((await p.innerText('[data-tool=drain]')).trim(),en?'Drain':'Сток');
  const order=['hand','rift','spring','drain','heat','gold','wrath','grace'];
  for(const [i,id] of order.entries()){
   await tool(i+1);
   A.equal(await p.evaluate(()=>testGame.mode()),id);
   A.ok((await p.getAttribute('[data-tool='+id+']','data-hint')).endsWith('['+(i+1)+']'));
  }
  for(const width of [640,900,1280,1920]){
   await p.setViewportSize({width,height:Math.round(width*9/16)});
   A.ok(await p.evaluate(()=>{
    const r=document.querySelector('footer').getBoundingClientRect();
    const boxes=[...document.querySelectorAll('footer button')].map(e=>e.getBoundingClientRect());
    return boxes.every((b,i)=>b.width>0&&b.left>=r.left-.5&&b.right<=r.right+.5&&(!i||b.left>=boxes[i-1].right-.5))
   }),lang+' '+width)
  }
  await p.setViewportSize({width:1280,height:720});
  await p.evaluate(()=>{
   const w=testGame.w;
   w.plan=null;
   for(const c of w.cells.slice(200))Object.assign(c,{open:false,rubble:false,ladder:false,wet:0,spring:false,natural:false,pressure:0});
   w.cells[208].pressure=42;testGame.refresh()
  });
  await tool(2);await at(136,309);
  A.ok((await state()).natural&&!(await state()).drain);
  await at(136,309);A.ok((await state()).ladder&&!(await state()).drain);
  await at(136,309);A.ok(!(await state()).ladder&&!(await state()).drain);
  await tool(3);await p.mouse.move(272,618);
  A.match((await state()).tip,en?/Natural spring/:/Природный ключ/);
  await at(136,309);A.ok(!(await state()).spring&&!(await state()).natural);
  A.ok(await p.evaluate(()=>testGame.w.cells[208].sealed&&!testGame.w.cells[208].burst));
  await p.keyboard.press('Control+z');A.ok((await state()).natural);
  await tool(1);await at(136,312);A.ok(!(await state()).natural);
  await p.keyboard.press('Control+z');A.ok((await state()).natural);
  await tool(4);await at(136,309);A.ok((await state()).drain);
  A.equal((await state()).tip,en?'Close drain':'Закрыть сток');
  await tool(3);await at(136,309);A.ok(!(await state()).spring&&(await state()).drain);
  await p.keyboard.press('Control+z');A.ok((await state()).natural&&(await state()).drain);
  await tool(4);
  await at(136,309);A.ok(!(await state()).drain);await p.keyboard.press('Control+z');A.ok((await state()).drain);
  await p.keyboard.press('Control+z');A.ok(!(await state()).drain);
  await at(136,309);await p.evaluate(()=>testGame.run(90));
  await p.mouse.move(273,619);await p.waitForTimeout(140);
  A.equal((await state()).tip,en?'Close drain':'Закрыть сток');
  A.ok((await state()).drain&&(await state()).natural);A.equal((await state()).wet,0);
  await at(136,309);A.ok(!(await state()).drain);
  A.equal((await state()).tip,en?'Open drain':'Открыть сток');
  await p.evaluate(()=>testGame.run(20));A.equal((await state()).wet,10);
  await tool(2);await p.mouse.move(224,618);await p.mouse.down();await p.mouse.move(320,618);await p.mouse.up();
  A.ok(await p.evaluate(()=>testGame.w.cells.slice(207,211).every(c=>c.open&&!c.ladder&&!c.drain)));
  // A dwarf finishing the very same block while the mouse is held cannot trigger a ladder.
  await p.mouse.move(400,618);await p.mouse.down();
  await p.evaluate(()=>testGame.w.open(212));await p.mouse.up();
  A.ok(await p.evaluate(()=>!testGame.w.cells[212].ladder));
  // The actual grate, including its lower rim, belongs to the same tile.
  await tool(4);await at(136,220);
  A.ok(await p.evaluate(()=>testGame.w.cells[128].drain));
  await at(136,231);
  A.ok(await p.evaluate(()=>!testGame.w.cells[128].drain&&!testGame.w.cells[168].drain));
  await p.evaluate(()=>{
   const w=testGame.w;
   Object.assign(w.cells[128],{open:true,spring:false,natural:false,wet:0,ladder:false,rubble:false,pressure:0});
  });
  await tool(3);await at(136,220);await tool(4);await at(136,220);
  A.ok(await p.evaluate(()=>testGame.w.cells[128].spring&&testGame.w.cells[128].drain));
  await at(136,220);A.ok(await p.evaluate(()=>testGame.w.cells[128].spring&&!testGame.w.cells[128].drain));
  // A spring sealed by a worker while the pointer is held must not reopen.
  await tool(3);await p.mouse.move(272,618);await p.mouse.down();
  await p.evaluate(()=>testGame.w.sealSpring(testGame.w.cells[208]));await p.mouse.up();
  A.ok(!(await state()).spring);
  await p.click('#journal');
  if(en)A.doesNotMatch(await p.innerText('#body'),/[а-яё]/i);
  await p.click('#close');await p.click('#help');
  const tools=await p.locator('#powers [data-tool]').evaluateAll(buttons=>buttons.map(b=>b.textContent.trim()));
  const labels=await p.locator('#body p strong').allTextContents();
  A.deepEqual(labels.slice(1).map(s=>s.trim()),tools.map((name,i)=>(i+1)+' · '+name));
  A.doesNotMatch(await p.innerText('#body'),/центральную лестницу|main ladder|только гномы|only dwarves/i);
  if(en)A.doesNotMatch(await p.innerText('#body'),/[а-яё]/i);
 }
 A.deepEqual(errors,[]);console.log('RU + EN · four widths, natural spring, bottom rift, persistent drain, undo and manual removal OK')
}).catch(e=>{console.error(e);process.exitCode=1});
