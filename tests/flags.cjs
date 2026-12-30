'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000);
 const file='file://'+d+'/index.html?test&';
 const load=async(q)=>{await p.goto(file+q);await p.waitForFunction(()=>window.testGame)};
 const query=k=>new URL(p.url()).searchParams.get(k);
 const click=selector=>p.click(selector);
 const press=key=>p.keyboard.press(key);
 const lang=async(code)=>{
  A.equal(await p.getAttribute('html','lang'),code);
  A.equal(await p.textContent('#journal span'),code==='ru'?'Летопись':'Chronicle');
  A.equal(await p.getAttribute('#language','aria-label'),code==='ru'?'Переключить на английский':'Switch to Russian');
  A.equal(await p.locator('#language .flag-ru').isVisible(),code==='ru');
  A.equal(await p.locator('#language .flag-us').isVisible(),code==='en');
  A.equal(await p.evaluate(()=>document.querySelector('#audio').nextElementSibling.id),'language');
 };
 const toggle=async(code)=>{await click('#language');await lang(code);A.equal(query('lang'),code)};
 const state=()=>p.evaluate(()=>{
  const g=testGame,w=g.w;
  return [g.speed,w.t,w.seed,w.r,w.stock,w.events,w.veins.map(v=>[v.p,v.k,v.n,v.known]),w.cells.map(c=>[c.open,c.spring,c.wet]),w.people.map(d=>[d.id,d.p,d.job?.kind,d.health])];
 });
 await load('lang=invalid&seed=гора-35&t=0');await lang('ru');
 await load('lang=EN&seed=гора-35&t=13:00&keep=ok#play');await lang('en');
 A.equal(query('lang'),'en');
 await press('Shift+KeyL');
 await click('#population');await p.locator('#body .row').first().click();
 await p.evaluate(()=>window.initialWorld=testGame.w);
 const before=await state();
 const read=()=>p.evaluate(()=>['#name','#chronicle','#info','#notice','#deal'].map(k=>document.querySelector(k).textContent));
 const english=await read();
 A.ok(english.every(s=>s&&!/[а-яё]/i.test(s)));
 await toggle('ru');A.deepEqual(await state(),before);
 A.equal(query('t'),'780');A.equal(query('keep'),'ok');A.ok(p.url().endsWith('#play'));
 A.ok((await read()).every(s=>/[а-яё]/i.test(s)));
 await toggle('en');A.deepEqual(await read(),english);
 A.ok(await p.evaluate(()=>window.initialWorld===testGame.w));
 await press('F2');
 await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async url=>window.copied=url}}));
 await click('#moment');
 const u=new URL(await p.evaluate(()=>window.copied));
 A.deepEqual([...u.searchParams],[['seed','35'],['t','780'],['lang','en']]);
 await p.reload();await p.waitForFunction(()=>window.testGame);await lang('en');
 await press('Space');await p.waitForFunction(()=>testGame.w.t>780);
 await click('[data-speed="3"]');await toggle('ru');
 A.equal(await p.evaluate(()=>testGame.speed),3);
 await press('Space');A.equal(await p.evaluate(()=>testGame.speed),0);
 await p.evaluate(()=>{testGame.start('гора-2');testGame.tempo(0)});
 A.equal(query('lang'),'ru');A.equal(query('t'),null);
 const original=await state();
 await press('6');await p.mouse.click(816,440);
 A.ok(await p.isVisible('#undo'));
 const changed=await state();A.notDeepEqual(changed,original);
 await toggle('en');A.deepEqual(await state(),changed);
 A.equal(await p.evaluate(()=>testGame.mode()),'gold');
 await click('#undo');A.deepEqual(await state(),original);
 A.match(await p.innerText('#chronicle'),/At the gate/);
 await load('lang=ru&rescue=1');await lang('ru');
 await toggle('en');A.equal(query('rescue'),'1');A.equal(query('t'),null);
 A.equal(await p.innerText('#info h3'),'Tilda');
 A.ok(!/[а-яё]/i.test(await p.innerText('body')));
 for(const width of [640,900,1280,1920]){
  await p.setViewportSize({width,height:Math.round(width*9/16)});
  for(const code of ['ru','en']){
   await toggle(code);
   const fit=await p.evaluate(()=>{
    const r=document.querySelector('header').getBoundingClientRect();
    const boxes=[...document.querySelectorAll('header button,#clock')].map(e=>e.getBoundingClientRect());
    return boxes.every((b,i)=>b.width>0&&b.left>=r.left&&b.right<=r.right&&(!i||b.left>=boxes[i-1].right))
   });
   A.ok(fit,code+' '+width);
  }
 }
 await p.focus('#language');await press('Space');await lang('ru');
 await press('Enter');await lang('en');
 A.deepEqual(errors,[]);
 console.log('Language flags · query, live switch, pinned card, history, speed, undo, bookmarks, keyboard and four widths OK')
},{locale:'ru-RU'}).catch(error=>{console.error(error);process.exitCode=1})
