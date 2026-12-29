'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 const errors=[];p.setDefaultTimeout(4800);p.on('pageerror',e=>errors.push(String(e)));
 await p.addInitScript(()=>{
  let hidden=false;
  Object.defineProperty(document,'hidden',{get:()=>hidden});
  window.visibility=visible=>{hidden=!visible;document.dispatchEvent(new Event('visibilitychange'))};
  const connect=AudioNode.prototype.connect, start=AudioBufferSourceNode.prototype.start;
  window.stats={graphs:0,loops:0};
  AudioNode.prototype.connect=function(node,...args){
   if(node===this.context.destination){
    stats.graphs++;
    window.ac=this.context;window.meter=ac.createAnalyser();
    const mute=ac.createGain();mute.gain.value=0;
    connect.call(meter,mute);connect.call(mute,node);
    return connect.call(this,meter)
   }
   return connect.call(this,node,...args)
  };
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.loop)stats.loops++;
   return start.apply(this,args)
  };
  window.signal=()=>{const v=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(v);return Math.max(...v)}
 });
 await p.goto('file://'+d+'/index.html?test&seed=гора-35');
 await p.waitForFunction(()=>window.testGame);
 const hear=async()=>{
  const t=await p.evaluate(()=>ac.currentTime);
  await p.waitForFunction(x=>ac.state==='running'&&ac.currentTime>x+.45&&signal()>.001,t);
 };
 await p.click('#audio');await hear();
 await p.keyboard.press('Space');await p.waitForTimeout(500);
 await p.evaluate(()=>ac.suspend());await p.keyboard.press('Space');await hear();
 await p.evaluate(async()=>{visibility(false);await ac.suspend()});
 const t=await p.evaluate(()=>testGame.w.t);
 await p.waitForTimeout(550);A.equal(await p.evaluate(()=>testGame.w.t),t);
 await p.evaluate(()=>visibility(true));await hear();
 await p.keyboard.press('l');await p.waitForTimeout(450);await p.evaluate(()=>ac.suspend());
 await p.keyboard.press('Escape');await hear();
 for(let i=0;i<6;i++)await p.keyboard.press('Space');
 await hear();A.equal(await p.evaluate(()=>stats.graphs),1);
 await p.click('#audio');await p.waitForTimeout(1100);
 const snapshot=await p.evaluate(()=>{visibility(false);visibility(true);return stats.loops});
 await p.waitForTimeout(420);
 A.equal(await p.evaluate(()=>stats.loops),snapshot);
 A.equal(await p.evaluate(()=>signal()),0);
 // A closed graph must be replaced on foregrounding, never stacked.
 await p.click('#audio');await hear();
 await p.evaluate(async()=>{visibility(false);await ac.close();visibility(true)});
 await hear();A.equal(await p.evaluate(()=>stats.graphs),2);
 A.deepEqual(errors,[]);console.log('Sound · pause, suspended and closed audio contexts, tab return, menu and mute OK')
}).catch(e=>{console.error(e);process.exitCode=1})
