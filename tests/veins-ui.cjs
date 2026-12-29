'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 const errors=[];p.setDefaultTimeout(5000);p.on('pageerror',err=>errors.push(String(err)));
 for(const lang of ['ru','en']){
  await p.goto('file://'+d+'/index.html?test&seed=гора-2&lang='+lang+'&t=0');
  await p.waitForFunction(()=>window.testGame);
  const keys=['gold','crystal','fuel','ore'];
  const names=lang==='ru'?['Золото','Кристаллы','Уголь','Руда']:['Gold','Crystals','Coal','Ore'];
  A.equal((await p.innerText('[data-tool=gold]')).trim(),lang==='ru'?'Жила':'Vein');
  A.equal((await p.innerText('[data-tool=rift]')).trim(),lang==='ru'?'Проход':'Tunnel');
  const remove=lang==='ru'?'Убрать жилу':'Remove vein';
  if(lang==='ru')await p.click('[data-tool=gold]');else await p.keyboard.press('6');
  const x=848,y=440;
  await p.mouse.move(x,y);
  const tip=()=>p.innerText('#tip');
  const state=()=>p.evaluate(()=>testGame.w.veins.filter(v=>v.p===146).map(v=>[v.k,v.n]));
  A.ok((await tip()).includes(names[0]+' × 18'));
  for(let i=0;i<4;i++){
   await p.mouse.click(x,y);
   A.deepEqual(await state(),[[keys[i%4],18]]);
   A.equal(await tip(),names[i]+' × 18 → '+(names[i+1]||remove));
  }
  await p.mouse.click(x,y);
  A.deepEqual(await state(),[]);
  A.ok((await tip()).includes(names[0]+' × 18'));
  await p.mouse.click(x,y);A.deepEqual(await state(),[['gold',18]]);
  await p.keyboard.press('Control+z');A.deepEqual(await state(),[]);
  for(let i=3;i>=0;i--){
   await p.keyboard.press('Control+z');
   A.deepEqual(await state(),[[keys[i],18]]);
  }
  await p.keyboard.press('Control+z');A.deepEqual(await state(),[]);
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+32,y);await p.mouse.up();
  A.deepEqual(await state(),[]);A.ok(await p.isHidden('#undo'))
 }
 A.deepEqual(errors,[]);console.log('Vein · RU and EN · labels, preview, cycle, removal, undo and drag guard OK');
}).catch(e=>{console.error(e);process.exitCode=1});
