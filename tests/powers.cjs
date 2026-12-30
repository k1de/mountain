'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 const errors=[];p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(String(e)));
 await p.addInitScript(()=>{
  window.plays=0;
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer?.length)window.plays++;return start.apply(this,args)}
 });
 await p.goto('file://'+d+'/index.html?test');await p.waitForFunction(()=>window.testGame);
 const press=k=>p.keyboard.press(k);
 await press('F2');const t=await p.evaluate(()=>testGame.w.t);await p.waitForTimeout(380);
 A.equal(await p.evaluate(()=>testGame.w.t),t);await press('F2');A.ok(await p.isHidden('#modal'));
 for(const [kind,k] of [['rats','wrath'],['fire','grace'],['cable','grace']]){
  await press('F2');await p.click('#'+kind);await p.click('.action.primary');
  const result=await p.evaluate(()=>[testGame.speed,testGame.w.incident?.kind,testGame.w.incident?.p]);
  A.deepEqual(result.slice(0,2),[0,kind]);const pos=result[2];
  await p.click('[data-tool='+k+']');
  await p.mouse.click(2*(16*(pos%40)+8),2*(90+46*Math.floor(pos/40)-24));
  A.equal(await p.evaluate(()=>testGame.w.incident?.kind),undefined,kind);
 }
 for(const intervene of [false,true]){
  await press('F2');await p.click('#frost');await p.click('.action.primary');
  A.deepEqual(await p.evaluate(()=>{const w=testGame.w;return [testGame.speed,w.t,w.alive.length,w.stock.food+w.stock.soup,w.stock.fuel]}),[0,1252,9,0,0]);
  if(!intervene){
   await p.evaluate(()=>testGame.run(193));await p.click('[data-speed="1"]');await p.waitForSelector('#countdown');
   A.deepEqual(await p.evaluate(()=>[testGame.w.t,testGame.w.status,testGame.w.alive.length]),[1446,'ruins',0]);
   console.log('Fortress lost at 24:06 without intervention');
   await p.getByText('Повторить этот мир',{exact:true}).click();
  }else{
   const water=async()=>{await p.click('[data-tool=spring]');await p.mouse.click(752,348);await p.evaluate(()=>testGame.run(20));await p.mouse.click(752,348);
    A.ok(await p.evaluate(()=>!testGame.w.cells[103].spring&&testGame.w.get('farm').irrigation>testGame.w.t))};
   await water();await p.evaluate(()=>testGame.run(3600-testGame.w.t));
   A.deepEqual(await p.evaluate(()=>[testGame.w.t,testGame.w.alive.length]),[3600,10]);
   A.equal(await p.evaluate(()=>testGame.w.metrics.deaths),0);
   console.log('Irrigation · no deaths in one hour OK');
  }
 }
 await press('7');A.equal(await p.evaluate(()=>testGame.mode()),'wrath');
 await press('8');A.equal(await p.evaluate(()=>testGame.mode()),'grace');
 await press('m');await p.waitForFunction(()=>window.plays>=1);await p.click('[data-speed="9"]');await p.waitForFunction(()=>window.plays>1);
 await press('m');await p.waitForTimeout(50);const muted=await p.evaluate(()=>window.plays);
 await p.waitForTimeout(1500);A.equal(await p.evaluate(()=>window.plays),muted);
 for(const width of [1280,900,1440]){
  await p.setViewportSize({width,height:width===1440?900:720});
  A.ok(await p.evaluate(()=>[...document.querySelectorAll('[data-tool]')].every(b=>{
   const r=b.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth&&r.y>=0&&r.bottom<=innerHeight&&r.width>0
  })));
 }
 A.deepEqual(errors,[]);console.log('F2, 3 incidents, both powers, shortcuts, audio on and off, 3 widths OK')
}).catch(e=>{console.error(e);process.exitCode=1})
