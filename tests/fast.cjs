'use strict';
// This test uses the real browser clock and regular user controls, with no simulation hooks.
const A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 const errors=[];p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('file://'+d+'/index.html?seed=гора-15');
 await p.waitForFunction(()=>document.querySelector('#name').textContent);
 A.equal(await p.evaluate(()=>typeof window.testGame),'undefined');
 const f2=()=>p.keyboard.press('F2');
 await f2();await p.click('#frost');await p.click('.action.primary');await f2();
 await p.click('[data-dev-speed="50"]');
 const start=Date.now();await p.waitForSelector('#fast');await p.waitForSelector('#countdown',{timeout:26000});
 const elapsed=(Date.now()-start)/1000;
 // 211.25 seconds remain at the start of the drought episode. Allow one frame for the click.
 const expected=(715.25-504)/50;
 A.ok(elapsed>=expected-.1&&elapsed<6);A.equal(await p.textContent('#modalTitle'),'Очаг погас');A.deepEqual(errors,[]);
 console.log('Empty storeroom · ×50 · settlement lost after',elapsed.toFixed(2),'s without test hooks')
}).catch(e=>{console.error(e);process.exitCode=1})
