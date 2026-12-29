'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 const url='file://'+d+'/index.html?test&seed=гора-2';
 for(const lang of ['ru','en']){
  await p.goto(url+'&lang='+lang);
  await p.waitForFunction(()=>window.testGame&&document.querySelector('#name').textContent);
  await p.evaluate(()=>{
   window.edits=0;
   // Replacing the title text during a press cancels clicks in WebKit.
   new MutationObserver(list=>window.edits+=list.length)
    .observe(document.querySelector('#title'),{childList:true,subtree:true,characterData:true});
  });
  async function check(){
   await p.waitForSelector('#modal input',{timeout:2000});
   A.equal(await p.inputValue('#modal input'),'2');
   await p.keyboard.press('Escape');
   A.ok(await p.isHidden('#modal'));
  }
  for(const item of ['#name','#title i','#title .arr','#name']){
   const {x,y,width,height}=await p.locator(item).boundingBox();
   const pos=[x+width/2,y+height/2];
   A.equal(await p.evaluate(([x,y])=>document.elementFromPoint(x,y).id,pos),'title');
   await p.mouse.move(...pos);await p.mouse.down();
   await p.waitForTimeout(210);await p.mouse.up();
   await check()
  }
  await p.focus('#title');await p.keyboard.press('Space');await check();
  A.equal(await p.evaluate(()=>window.edits),0);
  A.equal(await p.evaluate(()=>testGame.speed),1);
 }
 console.log('Expedition menu · RU + EN · long clicks, icon, name, arrow and keyboard OK');
})
