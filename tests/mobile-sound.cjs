'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit,devices}=require('playwright');

async function check(engine){
 const browser=await engine.launch({headless:true,executablePath:engine===chromium?process.env.CHROME:undefined});
 try{
  const page=await browser.newPage({...devices[engine===webkit?'iPhone 13':'Pixel 5'],viewport:{width:844,height:390}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(6000);
  await page.addInitScript(()=>{
   const play=HTMLMediaElement.prototype.play,connect=AudioNode.prototype.connect;
   const stats=window.stats={players:new Set(),streams:0,direct:0,session:navigator.audioSession?.type};
   HTMLMediaElement.prototype.play=function(){
    stats.players.add(this);window.player=this;
    if(window.deny)return Promise.reject(new DOMException('Blocked','NotAllowedError'));
    return play.call(this)
   };
   // Listen inline at the final output, without adding a second path to the speakers.
   AudioNode.prototype.connect=function(node,...args){
    if(node===this.context.destination||node instanceof MediaStreamAudioDestinationNode){
     if(node===this.context.destination)stats.direct++;else stats.streams++;
     const ac=window.ac=this.context,meter=ac.createAnalyser();
     const data=new Float32Array(meter.fftSize);
     window.peak=()=>{meter.getFloatTimeDomainData(data);return Math.max(...data)};
     connect.call(this,meter);return connect.call(meter,node)
    }
    return connect.call(this,node,...args)
   };
   let hidden=false;
   Object.defineProperty(document,'hidden',{get:()=>hidden});
   window.show=visible=>{hidden=!visible;document.dispatchEvent(new Event('visibilitychange'))}
  });
  const file=pathToFileURL(path.resolve(__dirname,'../index.html'));
  const load=async()=>{
   await page.goto(file.href+'?test&seed=mobile');
   await page.waitForFunction(()=>window.testGame);
   assert.equal(await page.evaluate(()=>stats.players.size+stats.direct+stats.streams),0)
  };
  const hear=async()=>{
   await page.waitForFunction(()=>window.player);
   const t=await page.evaluate(()=>player.currentTime);
   await page.waitForFunction(t=>!player.paused&&player.currentTime>t+.2&&ac.state==='running'&&peak()>.0001,t);
   assert.deepEqual(await page.evaluate(()=>[stats.players.size,stats.streams,stats.direct]),[1,1,0])
  };
  await load();
  await page.tap('#audio');await hear();
  assert.ok(await page.evaluate(()=>!navigator.audioSession||navigator.audioSession.type==='playback'));
  await page.tap('[data-speed="0"]');await page.waitForTimeout(1000);
  assert.ok(await page.evaluate(()=>peak()<.00001));
  await page.tap('[data-speed="1"]');await hear();
  await page.evaluate(async()=>{show(false);await ac.suspend()});
  assert.ok(await page.evaluate(()=>player.paused&&navigator.audioSession?.type===stats.session));
  await page.evaluate(()=>show(true));await hear();
  // Model Safari reporting "running" while the clock is stuck. Only a restart unfreezes it.
  await page.evaluate(()=>{
   const suspend=ac.suspend.bind(ac);
   Object.defineProperty(ac,'currentTime',{value:ac.currentTime,configurable:true});
   ac.suspend=()=>{delete ac.currentTime;window.restarted=true;return suspend()}
  });
  await page.waitForFunction(()=>window.restarted);await hear();
  await page.tap('#audio');
  await page.evaluate(()=>{show(false);show(true)});
  assert.ok(await page.evaluate(()=>player.paused&&navigator.audioSession?.type===stats.session));
  await page.tap('#audio');await hear();
  await page.evaluate(()=>{show(false);window.deny=true;show(true)});
  assert.ok(await page.evaluate(()=>player.paused));
  await page.evaluate(()=>{window.deny=false});
  await page.tap('[data-speed="1"]');await hear();
  assert.deepEqual(errors,[]);
  console.log(engine.name(),'· first tap, pause, tab, frozen clock, mute and gesture retry on one player OK')
 }finally{await browser.close()}
}
check(process.argv.includes('--webkit')?webkit:chromium).catch(error=>{console.error(error);process.exitCode=1});
