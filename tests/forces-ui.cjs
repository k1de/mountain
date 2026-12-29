'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 const errors=[];p.setDefaultTimeout(5000);p.on('pageerror',err=>errors.push(String(err)));
 const at=(x,y)=>p.mouse.click(x*2,y*2),move=(x,y)=>p.mouse.move(x*2,y*2);
 const key=k=>p.keyboard.press(k),tool=n=>key(String(n));
 const inspect=()=>p.evaluate(()=>{
  const w=testGame.w,c=w.cells[128];
  return {open:c.open,hot:c.heatLevel,ladder:c.ladder,wet:c.wet,spring:c.spring,fire:!!c.blaze,
   focus:w.fires.length,match:c.blaze===w.fires[0],tip:document.querySelector('#tip').textContent}
 });
 for(const lang of ['ru','en']){
  // A dry seam for the fire-spread test. An aquifer would extinguish the flames.
  await p.goto('file://'+d+'/index.html?test&seed=гора-1&lang='+lang+'&t=0');
  await p.waitForFunction(()=>window.testGame);await p.evaluate(()=>testGame.tempo(0));
  const en=lang==='en';
  A.equal((await p.innerText('[data-tool=spring]')).trim(),en?'Water':'Вода');
  await tool(2);await at(136,220);
  A.ok((await inspect()).open&&!(await inspect()).ladder);
  A.match((await inspect()).tip,en?/ladder/:/лестницу/);
  await at(136,220);A.ok((await inspect()).ladder);
  await at(136,220);A.ok(!(await inspect()).ladder&&(await inspect()).open);
  await key('Control+z');A.ok((await inspect()).ladder);
  await at(136,220);await move(104,220);await p.mouse.down();await move(194,220);await p.mouse.up();
  await tool(5);await at(136,220);await at(136,220);A.equal((await inspect()).hot,2);
  A.match((await inspect()).tip,en?/fire/:/пожар/);
  await at(136,220);A.ok((await inspect()).match&&(await inspect()).fire);
  await tool(3);await move(137,220);A.match((await inspect()).tip,en?/Put out/:/Потушить/);
  await at(136,220);A.ok((await inspect()).spring&&!(await inspect()).focus);
  await at(136,220);A.ok(!(await inspect()).spring&&(await inspect()).wet>0);
  await key('Control+z');A.ok((await inspect()).spring);
  await key('Control+z');A.ok((await inspect()).match&&(await inspect()).fire);
  await p.evaluate(()=>testGame.run(5.5));A.equal((await inspect()).focus,3);
  await move(120,219);await p.waitForTimeout(100);
  if(!en)await p.screenshot({path:'checks/fire-preview.png'});
  await tool(8);await at(136,220);A.ok(!(await inspect()).fire);
  await tool(3);await at(120,220);await at(120,220);
  await at(152,220);await at(152,220);A.equal((await inspect()).focus,0);
  await tool(7);await at(104,220);
  A.ok(await p.evaluate(()=>testGame.w.cells[126].rubble));
  await tool(8);await at(104,220);
  A.ok(await p.evaluate(()=>testGame.w.cells[126].prop&&!testGame.w.cells[126].rubble));
  await p.click('#journal');const body=await p.innerText('#body');
  if(en)A.doesNotMatch(body,/[а-яё]/i);
  await p.click('#close');await p.click('#help');
  const help=await p.innerText('#body');A.match(help,en?/3 · Water/:/3 · Вода/);
  if(en)A.doesNotMatch(help,/[а-яё]/i);
 }
 A.deepEqual(errors,[]);console.log('RU + EN · ladder, spring, fire, undo, spread, grace, wrath and journal OK')
}).catch(e=>{console.error(e);process.exitCode=1});
