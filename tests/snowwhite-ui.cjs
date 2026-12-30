'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async(p,root)=>{
 const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 p.setDefaultTimeout(7500);
 const load=async(seed,t=0,lang='ru')=>{
  await p.goto('file://'+root+'/index.html?test&seed='+seed+'&lang='+lang+'&t='+t);
  await p.waitForFunction(()=>window.testGame);
 };
 const stage=()=>p.evaluate(()=>testGame.w.tale?.stage);
 const go=t=>p.evaluate(t=>testGame.run(t-testGame.w.t),t);
 const outcome=()=>p.evaluate(()=>testGame.w.tale.outcome);
 const hand=async()=>{await p.keyboard.press('1');await p.mouse.move(976,158)};
 const undo=()=>p.keyboard.press('Control+z');
 const tip=()=>p.textContent('#tip');
 const read=()=>p.evaluate(()=>{
  const w=testGame.w;return [w.seed,w.t,w.tale,w.stock,w.events,w.r]
 });
 for(const lang of ['ru','en']){
  const en=lang==='en';
  await load('snowwhite',0,lang);
  A.equal(await stage(),'forest');
  const founders=en?["Doc","Grumpy","Bashful","Sneezy","Sleepy","Happy","Dopey"]:["Умник","Ворчун","Тихоня","Чихун","Соня","Весельчак","Простачок"];
  await p.click('#population');
  A.deepEqual(await p.locator('#body .row strong').evaluateAll(nodes=>nodes.slice(0,7).map(n=>n.textContent.split(' · ')[0])),founders);
  await p.locator('#body .row').nth(1).click();
  A.equal(await p.innerText('#info h3'),founders[1]);await p.keyboard.press('Escape');
  await go(96);A.equal(await stage(),'welcome');
  await p.mouse.click(784,151);
  A.ok(await p.isVisible('#info'));
  A.match(await p.innerText('#info'),en?/Snow White/:/Белоснежка/);
  await go(350);A.equal(await stage(),'apple');
  const before=await read();
  await hand();A.equal(await tip(),en?'Take the apple away':'Убрать яблоко');
  await p.mouse.click(976,158);A.equal(await outcome(),'hand');
  await undo();A.deepEqual(await read(),before);
  await go(411);A.equal(await stage(),'sleep');
  const work=await read();
  await p.keyboard.press('8');await p.mouse.move(944,172);
  A.equal(await tip(),en?'Wake Snow White':'Разбудить Белоснежку');
  await p.mouse.click(944,172);A.equal(await outcome(),'grace');
  await undo();A.deepEqual(await read(),work);
  await go(485);A.equal(await stage(),'vigil');
  await p.keyboard.press('1');await p.mouse.click(944,158);
  A.match(await p.innerText('#info'),en?/Lanterns · 4 \/ 7/:/Фонари · 4 \/ 7/);
  await go(580);A.equal(await outcome(),'lanterns');
  const final=await read();
  await p.click('#journal');
  const journal=await p.innerText('#body');
  A.match(journal,en?/Who set out the eighth bowl/:/Кто поставил восьмую миску/);
  A.ok(journal.includes(founders[1])&&journal.includes(founders[2]));
  if(en)A.doesNotMatch(journal,/[а-яё]/i);
  await p.click('#close');
  await load('snowwhite',580,lang);A.deepEqual(await read(),final);
  await p.keyboard.press('h');
  await p.evaluate(()=>{testGame.start('SnowWhite');testGame.tempo(0);testGame.run(580)});
  A.equal(await stage(),undefined);
 }
 // The first click after a bookmark must work even before the next animation frame.
 await p.evaluate(()=>testGame.start('snowwhite',false,341));
 await p.keyboard.press('1');await p.mouse.click(976,158);
 A.equal(await outcome(),'hand');
 await load('snowwhite',374);
 await hand();await p.mouse.down();await go(392);await p.mouse.up();
 A.equal(await stage(),'sleep');
 await p.keyboard.press('8');await p.mouse.click(944,172);await go(520);
 A.equal(await outcome(),'grace');
 A.deepEqual(errors,[]);
 console.log('Snow White · Hand, Grace, undo, missed click, vigil, EN/RU, time links and switching OK');
}).catch(e=>{console.error(e);process.exitCode=1});
