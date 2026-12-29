'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 const errors=[];p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(String(e)));
 const press=k=>p.keyboard.press(k),click=s=>p.click(s);
 const log=p.locator('#chronicle'),corner=async c=>A.equal(await log.getAttribute('data-corner'),c);
 const select=async c=>{await click('#journal');await click('.journalOptions button[data-corner="'+c+'"]')};
 const snap=name=>p.screenshot({path:'checks/chronicle-'+name+'.png'});
 const rows=async()=>p.evaluate(()=>[...document.querySelectorAll('#chronicle div')].map(e=>e.textContent));
 const top=async()=>p.evaluate(()=>testGame.w.events.at(-1).text);
 const clear=async()=>p.mouse.move(640,350);
 await p.goto('file://'+d+'/index.html?test&seed=гора-35');
 await p.waitForFunction(()=>window.testGame);
 await p.evaluate(()=>{testGame.tempo(0);testGame.run(54-testGame.w.t)});
 A.ok(await log.isHidden());await click('#journal');await clear();await snap('menu');
 A.ok(await p.evaluate(()=>new Set([...document.querySelectorAll('.journalOptions button')].map(b=>b.offsetTop)).size===1));
 await click('.journalOptions [data-corner=tl]');await clear();await corner('tl');
 A.equal(await p.evaluate(()=>testGame.speed),0);
 A.equal((await rows()).length,3);A.ok((await rows())[0].endsWith(await top()));
 await snap('tl');
 const overlaps=async selector=>p.evaluate(s=>{
  const a=document.getElementById('chronicle').getBoundingClientRect(),b=document.querySelector(s).getBoundingClientRect();
  return a.x<b.right&&b.x<a.right&&a.y<b.bottom&&b.y<a.bottom
 },selector);
 A.ok(!await overlaps('#notice'));await press('Shift+l');await corner('tr');A.ok(!await overlaps('#deal'));
 await press('Shift+k');await corner('br');await press('Shift+k');await corner('bl');await snap('bl');
 await press('h');A.ok(await log.isVisible());A.ok(await p.isHidden('#journal'));await corner('bl');
 A.ok((await log.boundingBox()).y+(await log.boundingBox()).height>695);
 await snap('solo');
 await p.evaluate(()=>{testGame.w.event('Проверка','Новая запись',testGame.w.home);testGame.refresh()});
 A.ok((await rows())[0].endsWith('Новая запись'));
 await press('h');A.ok(await log.isVisible());
 await press('Shift+l');await corner('tl');
 const id=await p.evaluate(()=>{
  const w=testGame.w,d=w.alive[0];w.grab(d);w.release(8);testGame.refresh();return d.id
 });
 const x=272,y=164,box=await log.boundingBox();
 A.ok(x>box.x&&x<box.x+box.width&&y>box.y&&y<box.y+box.height);
 await p.mouse.move(x,y);await p.waitForTimeout(170);
 A.equal(await p.evaluate(([x,y])=>document.elementFromPoint(x,y).id,[x,y]),'world');
 A.ok(await log.evaluate(el=>Number(getComputedStyle(el).opacity)<.14));
 await p.mouse.click(x,y);A.equal(await p.evaluate(()=>testGame.hero?.id),id);
 await select('br');await clear();await p.waitForTimeout(210);A.ok(!await overlaps('#info'));await snap('card');
 await select('tl');await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(720,164,{steps:10});await p.mouse.up();
 A.equal(await p.evaluate(()=>testGame.hero?.p),22);
 await press('Control+z');A.equal(await p.evaluate(()=>testGame.hero?.p),8);
 const before=await rows();
 await press('3');await p.mouse.click(x,y);A.equal(await p.evaluate(()=>testGame.w.cells[8].spring),true);
 A.notDeepEqual(await rows(),before);await press('Meta+z');A.deepEqual(await rows(),before);
 await clear();await p.waitForTimeout(240);A.equal(await log.evaluate(el=>getComputedStyle(el).opacity),'1');
 await p.evaluate(()=>testGame.run(600));A.ok((await rows())[0].endsWith(await top()));
 await p.evaluate(()=>testGame.start('янтарь'));A.equal((await rows()).length,2);
 await p.reload();await p.waitForFunction(()=>window.testGame);await corner('tl');
 await press('5');await clear();await p.evaluate(()=>testGame.run(360));
 await p.setViewportSize({width:900,height:620});await snap('small');
 await select('');A.ok(await log.isHidden());await p.reload();await p.waitForFunction(()=>window.testGame);A.ok(await log.isHidden());
 await press('h');A.ok(await log.isHidden());await press('h');
 await press('Shift+h');await corner('tl');A.ok(await log.isVisible());A.ok(await p.isHidden('#journal'));
 await press('Shift+h');A.ok(await log.isHidden());await click('#journal');await click('.soloLog');
 await press('Shift+l');await corner('tr');A.ok(!await overlaps('#restore'));await press('Escape');
 A.ok(await p.isVisible('#journal'));await select('');await press('Shift+l');await corner('tl');A.ok(await log.isVisible());await click('#journal');
 await p.locator('#body .row').first().click();A.ok(await p.isVisible('#info'));
 A.deepEqual(errors,[]);console.log('Chronicle · four corners, click-through, drag, powers, undo, hiding, events, new world and reload OK')
}).catch(e=>{console.error(e);process.exitCode=1})
