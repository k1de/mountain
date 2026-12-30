'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async (p,d)=>{
 const errors=[];p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('file://'+d+'/index.html?test&seed=гора-0');await p.waitForFunction(()=>window.testGame);
 const episode=async k=>{await p.keyboard.press('F2');await p.click('#'+k);await p.click('.action.primary');await p.mouse.move(1,1);await p.waitForTimeout(200)};
 const run=s=>p.evaluate(s=>testGame.run(s),s);
 const snap=n=>p.screenshot({path:'checks/'+n+'.png'});
 await episode('wagon');
 A.match(await p.textContent('#deal'),/Никто не видит/);await snap('no-witness');
 await run(45);
 A.equal(await p.evaluate(()=>testGame.w.trade===null&&testGame.w.events.some(e=>e.title==='Купцы справились сами')),true);
 await episode('wagon');
 const [x,y,stop]=await p.evaluate(()=>{const w=testGame.w,d=w.alive.find(a=>a.name==='Агата');return [d.sx,d.sy-7,w.trade.stop]});
 await p.mouse.move(2*x,2*y);await p.mouse.down();await p.mouse.move(stop*32+16,164,{steps:10});await p.mouse.up();await p.mouse.move(1,1);
 A.ok(await p.isVisible('#undo'));await run(10);await snap('crew');
 await run(35);A.ok(await p.evaluate(()=>testGame.w.trade?.fixed));
 await episode('salvage');
 A.match(await p.textContent('#info'),/под разбор/);await snap('ruined');
 await run(96);A.match(await p.textContent('#info'),/нужна замена/);await snap('rebuild');
 await run(32);A.ok(await p.evaluate(()=>testGame.w.working(testGame.w.at(171))));
 await episode('rescue');await run(10);A.match(await p.textContent('#info'),/Никто не видит/);
 await run(31);A.ok(await p.evaluate(()=>!testGame.w.alive.some(d=>d.name==='Тильда')));
 await p.keyboard.press('Space');await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('Не удалось спасти'));
 await episode('rescue');
 await p.mouse.move(592,620);await p.mouse.down();await p.mouse.move(560,256,{steps:10});await p.mouse.up();
 await p.keyboard.press('Space');await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('Тильда в безопасности'));
 await p.keyboard.press('Space');
 const snapshot=await p.evaluate(()=>testGame.w.cells.filter(c=>c.open).map(c=>c.p));
 await p.setViewportSize({width:1280,height:840});
 await p.keyboard.press('2');await p.mouse.move(400,370);await p.mouse.down();await p.mouse.move(640,829,{steps:5});await p.mouse.up();
 A.deepEqual(await p.evaluate(()=>testGame.w.cells.filter(c=>c.open).map(c=>c.p)),snapshot);
 A.deepEqual(errors,[]);console.log('Wagon with and without witnesses, dismantling, replacement and distant distress OK')
}).catch(e=>{console.error(e);process.exitCode=1})
