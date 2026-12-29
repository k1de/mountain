'use strict';
const A=require('node:assert/strict');
const open=require('./open.cjs');

open(async(p,dir)=>{
 const errors=[];
 const check=async(page,locale,lang,source='index.html')=>{
  page.setDefaultTimeout(6000);
  page.on('pageerror',err=>errors.push(String(err)));
  await page.goto('file://'+dir+'/'+source+'?test&seed=mountain-9');
  await page.waitForFunction(()=>window.testGame);
  const initial=await page.evaluate(()=>{
   testGame.tempo(0);
   return [navigator.language,document.documentElement.lang,document.title,document.querySelector('#journal span').textContent]
  });
  A.deepEqual(initial,[locale,lang,...(lang==='ru'?['Гора помнит · Янтарный перевал','Летопись']:['The Mountain Remembers · Amber Pass','Chronicle'])]);
  const credit='tish & Astra (GPT-6.3) · 2026';
  A.equal(await page.getAttribute('meta[name=author]','content'),credit);
  A.equal(/[а-яё]/i.test(await page.getAttribute('meta[name=description]','content')),lang==='ru');
  const about=lang==='ru'?'Об игре':'About the game';
  const version=await page.getAttribute('meta[name=version]','content');
  A.match(version,/^\d+\.\d+\.\d+$/);
  A.equal(await page.getAttribute('#help','aria-label'),about);
  A.equal(await page.getAttribute('#help','data-hint'),about+' [?]');
  await page.click('#help');
  A.equal(await page.innerText('#modalTitle'),about);
  A.equal(await page.innerText('#body p:first-child'),(lang==='ru'?'Гора помнит':'The Mountain Remembers')+' · v'+version);
  A.equal(await page.innerText('#body .credits'),credit);
  await page.click('#close');
 };
 const clean=async(stage)=>{
  const left=await p.evaluate(()=>{
   const values=[document.title,document.body.innerText];
   for(const el of document.querySelectorAll('[data-hint],[title],[aria-label],[aria-valuetext]')){
    for(const k of ['data-hint','title','aria-label','aria-valuetext'])values.push(el.getAttribute(k)||'');
   }
   return values.join('\n').split('\n').filter(s=>/[а-яё]/i.test(s));
  });
  A.deepEqual(left,[],stage+' · '+left.slice(0,4).join(' / '));
 };
 const snapshot=page=>page.evaluate(()=>{
  // The same seed must lead to the same settlements and to the same animals.
  const g=testGame,points=[];
  for(const [seed,t] of [['Вода',780],['гора-63',1567],['гора-0',2639]]){
   g.start(seed);g.tempo(0);g.run(t);
   const w=g.w;
   points.push([w.seed,w.t,w.r,w.stock,w.metrics,w.rooms.map(r=>[r.k,r.p,r.level]),
    w.people.map(d=>[d.id,d.p,d.job?.kind,d.trait,d.health,d.energy,d.friend]),
    w.cats.map(c=>[c.p,c.nap,c.nextPet,c.meetings,c.friend,c.turn]),w.events.map(e=>[e.id,e.t,e.p])]);
  }
  return points;
 });
 await check(p,'de-DE','en');
 await clean('game');
 await p.hover('#share');await clean('share hint');
 A.equal(await p.getAttribute('#share','aria-label'),'Share');
 for(const [locale,lang] of [['ru','ru'],['ru-RU','ru'],['en-US','en'],['fr-FR','en']]){
  const other=await p.context().browser().newPage({locale});
  try{
   await check(other,locale,lang,locale==='en-US'?'src/game.html':'index.html');
   if(locale==='ru-RU')A.deepEqual(await snapshot(p),await snapshot(other));
  }finally{await other.close()}
 }
 await p.evaluate(()=>{testGame.start('mountain-9');testGame.tempo(0);testGame.run(550)});
 for(const name of ['title','clock','project','population','food','ore','fuel','journal','help']){
  await p.hover('#'+name);
  await clean(name+' hint');
  if(name==='clock')continue;
  await p.click('#'+name);
  await clean(name);
  if(name==='population'){
   await p.locator('#body .row').first().click();await clean('pinned dwarf');
   await p.keyboard.press('Escape');
   continue;
  }
  await p.click('#close');
 }
 await p.keyboard.press('Shift+KeyL');
 await p.waitForSelector('#chronicle');
 await clean('corner chronicle');
 await p.keyboard.press('F2');
 await clean('developer menu');
 await p.keyboard.press('F2');
 A.ok(await p.isHidden('#modal'));
 for(const seed of ['flood','wagon','rats','fire','cable','salvage','drought']){
  await p.keyboard.press('F2');
  await p.click('#'+({flood:'rescue',drought:'frost'}[seed]||seed));
  await clean('confirm '+seed);
  await p.click('#body .primary');
  await clean(seed);
  await p.click('#journal');
  await clean('chronicle '+seed);
  await p.click('#close');
 }
 // User input is opaque, including Cyrillic words which also happen to be labels.
 await p.click('#title');
 await p.fill('#body input','Вода');
 await p.click('#body .primary');
 A.ok((await p.innerText('#body')).includes('Вода'));
 await p.click('#body .primary');
 A.equal(await p.evaluate(()=>testGame.w.seed),'Вода');
 await p.reload();await p.waitForFunction(()=>window.testGame);
 A.equal(await p.evaluate(()=>testGame.w.seed),'Вода');
 await clean('seed reload');
 A.deepEqual(errors,[]);
 console.log('ru, ru-RU, en-US, de-DE, fr-FR · panels, hints, chronicle, seven scenarios and cross-language replay OK');
},{locale:'de-DE'}).catch(error=>{console.error(error);process.exitCode=1});
