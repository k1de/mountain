const fs=require('node:fs'),path=require('node:path');
require('./open.cjs')(async(p,d)=>{
 let errors=[],results=[];p.on('pageerror',err=>errors.push(err.message));
 const cdp=await p.context().newCDPSession(p);
 await p.goto('file://'+path.resolve(process.argv[2]||'index.html')+'?test');
 await p.waitForFunction(()=>window.testGame);p.setDefaultTimeout(6000);
 console.log('Chrome',p.context().browser().version(),await p.evaluate(()=>['video/mp4;codecs=avc1.42001f','video/mp4','video/webm;codecs=vp9'].map(x=>[x,MediaRecorder.isTypeSupported(x)])));
 const sample=async()=>p.evaluate(()=>[performance.now(),testGame.frames,testGame.w.t]);
 for(let [width,height,k,seconds] of [[1280,720,1,6],[1280,720,3,6],[1440,900,9,8],[1440,900,25,8],[1440,900,50,12]]){
  await p.setViewportSize({width,height});await p.evaluate(n=>testGame.tempo(n),k);await p.waitForTimeout(500);
  await cdp.send('HeapProfiler.collectGarbage');const current=async()=>Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize/10485.76)/100;
  const before=await current(),a=await sample();await p.waitForTimeout(seconds*1000);let b=await sample();
  await cdp.send('HeapProfiler.collectGarbage');
  const r={width,height,k,seconds,frames:b[1]-a[1],fps:Math.round((b[1]-a[1])*10000/(b[0]-a[0]))/10,sim:b[2]-a[2],heap:[before,await current()]};
  console.log(r);results.push(r)
 }
 console.log('errors',errors);fs.writeFileSync('checks/perf.json',JSON.stringify({browser:p.context().browser().version(),arch:process.arch,processor:require('node:os').cpus()[0]?.model,results,errors},null,2))
}).catch(e=>{console.error(e);process.exitCode=1})
