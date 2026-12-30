'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 const errors=[];p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(String(e)));
 const file='file://'+d+'/index.html';
 const load=async(q)=>{await p.goto(file+'?test&'+q);await p.waitForFunction(()=>window.testGame)};
 const state=()=>p.evaluate(()=>{
  const g=testGame,w=g.w;return [w.seed,w.t,g.speed,w.r,w.stock,w.events,w.people.map(a=>[a.id,a.p,a.job?.kind])]
 });
 await load('seed=гора-35');
 await p.evaluate(()=>{testGame.start('35');testGame.tempo(0);testGame.run(780)});
 const expected=await state();
 for(const t of ['t=13:00','t=780','time=0:13:00']){
  await load('seed=гора-35&'+t);await p.waitForTimeout(140);A.deepEqual(await state(),expected)
 }
 await p.reload();await p.waitForFunction(()=>window.testGame);A.deepEqual(await state(),expected);
 await p.keyboard.press('Space');await p.waitForFunction(()=>testGame.w.t>780);
 await p.keyboard.press('Space');await p.keyboard.press('F2');
 await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async url=>window.copied=url}}));
 await p.click('#moment');
 const u=new URL(await p.evaluate(()=>window.copied));
 A.equal(u.searchParams.get('seed'),'35');A.equal(+u.searchParams.get('t'),(await state())[1]);A.ok(!u.searchParams.has('test'));
 await p.keyboard.press('Escape');
 await p.click('#title');await p.getByText('Повторить этот мир',{exact:true}).click();
 await p.click('.action.primary');A.equal(new URL(p.url()).searchParams.has('t'),false);A.ok((await state())[1]<2);
 await load('seed=гора-35&t=01:00:00.25');A.deepEqual((await state()).slice(0,3),['35',3600.25,0]);
 await load('seed=гора-35&t=0');A.deepEqual((await state()).slice(0,3),['35',0,0]);
 await load('seed=гора-35&t=1:75');A.ok((await state())[1]<2);A.equal((await state())[2],1);
 await load('seed=гора-8&t=3600');A.deepEqual((await state()).slice(0,3),['8',715.25,0]);
 A.equal(await p.textContent('#modalTitle'),'Очаг погас');A.equal(await p.locator('#countdown').count(),0);
 await load('rescue=1');A.equal((await state())[1],989);A.equal(await p.evaluate(()=>testGame.hero.name),'Тильда');
 await load('rescue=1&t=01:45.74');A.deepEqual((await state()).slice(0,3),['369',105.5,0]);
 await p.goto(file+'?test&seed=гора-35&t=18000');
 await p.getByText('Остановиться здесь',{exact:true}).click();await p.waitForFunction(()=>window.testGame);
 const stop=await state();A.ok(stop[1]>0&&stop[1]<18000);A.equal(stop[2],0);
 A.equal(+new URL(p.url()).searchParams.get('t'),stop[1]);
 await p.goto(file+'?seed=гора-35&t=13:00');
 await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('13:00'));
 await p.keyboard.press('F2');A.match(await p.textContent('#body'),/35 · 13:00/);
 await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:null}));
 await p.click('#moment');A.equal(new URL(await p.inputValue('#momentLink')).searchParams.get('t'),'780');
 A.equal(await p.evaluate(()=>typeof window.testGame),'undefined');
 A.deepEqual(errors,[]);console.log('Seeking · state, time, replay, link copying, manual selection, stop, ruins and F2 OK')
}).catch(e=>{console.error(e);process.exitCode=1})
