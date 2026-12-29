'use strict';
const A=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
require('./open.cjs')(async(p,root)=>{
 const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 p.setDefaultTimeout(6000);
 const file=path.join(root,'index.html');
 // Intercept the whole Pages address locally. Never contact an external service or write to the real clipboard.
 const base='https://example.test/gora/';
 await p.route(base+'**',r=>r.fulfill({path:file,contentType:'text/html; charset=utf-8'}));
 await p.addInitScript(()=>{
  window.shared=[];
  window.copied=[];
  Object.defineProperties(navigator,{
   share:{configurable:true,value:async data=>window.shared.push(data)},
   clipboard:{value:{writeText:async text=>window.copied.push(text)}}
  })
 });
 const ready=()=>p.waitForFunction(()=>!!document.querySelector('#name').textContent);
 const load=async url=>{await p.goto(url);await ready()};
 const code=async()=>{
  await p.click('#title');
  const seed=await p.inputValue('#body input');
  await p.click('#close');
  return seed
 };
 const shared=()=>p.evaluate(()=>window.shared.at(-1));
 const copied=()=>p.evaluate(()=>window.copied.at(-1));
 const share=()=>p.click('#share');
 const disableNative=()=>p.evaluate(()=>Object.defineProperty(navigator,'share',{value:undefined}));
 const blockCopy=()=>p.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw new Error('denied')}});
 await load(base);
 const first=await code();
 A.match(first,/^[a-z0-9]{1,7}$/);A.equal(p.url(),base);
 await p.reload();await ready();
 const seed=await code();
 A.match(seed,/^[a-z0-9]{1,7}$/);A.notEqual(first,seed);A.equal(p.url(),base);
 await p.hover('#share');
 const tip=await p.locator('#tip').boundingBox(),head=await p.locator('header').boundingBox();
 A.ok(tip.y>=head.y+head.height);
 await share();
 const link=(await shared()).url;
 A.equal(link,base+'?'+new URLSearchParams({seed}));A.equal(p.url(),base);
 await load(link);A.equal(await code(),seed);
 await p.reload();await ready();A.equal(await code(),seed);
 for(const lang of ['ru','en']){
  await load(base+'?lang='+lang);A.match(await code(),/^[a-z0-9]{1,7}$/);
  await load(base+'?seed=гора-szx1tn&lang='+lang);
  A.equal(await code(),'szx1tn');await share();
  A.equal((await shared()).url,base+'?seed=szx1tn&lang='+lang);
 }
 const named='гора & + # ? 🌄';
 await load(base+'?'+new URLSearchParams({seed:named,t:0,lang:'en',test:1,extra:'private'})+'#other');
 await p.waitForFunction(()=>!!window.testGame);
 A.equal(await p.getAttribute('#share','aria-label'),'Share');
 await p.focus('#share');await p.keyboard.press('Space');
 const expected=base+'?'+new URLSearchParams({seed:named,lang:'en'});
 A.equal((await shared()).url,expected);
 A.equal(await p.evaluate(()=>testGame.speed),0);
 await p.evaluate(()=>Object.defineProperty(navigator,'share',{value:async()=>{throw new DOMException('cancel','AbortError')}}));
 await share();A.equal(await copied(),undefined);A.ok(await p.isHidden('#modal'));
 await disableNative();await share();
 A.equal(await copied(),expected);A.equal(await p.textContent('#toast'),'Link copied');
 await blockCopy();await share();
 A.equal(await p.inputValue('#body input'),expected);
 A.equal(await p.evaluate(()=>document.activeElement.selectionEnd),expected.length);
 await p.keyboard.press('Escape');
 await load(pathToFileURL(file).href+'?seed=local-5&lang=ru');
 await share();
 const payload=await shared();
 A.ok(payload.text.includes('local-5'));A.equal(payload.url,undefined);
 A.doesNotMatch(JSON.stringify(payload),/file:|index\.html/);
 await disableNative();await share();A.equal(await copied(),'local-5');
 await blockCopy();await share();A.equal(await p.inputValue('#body input'),'local-5');
 A.deepEqual(errors,[]);
 console.log('Random launch, world links, reload, keyboard, native share, cancel, clipboard and local seeds OK')
}).catch(e=>{console.error(e);process.exitCode=1});
