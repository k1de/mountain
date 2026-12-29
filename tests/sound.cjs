'use strict';
const A=require('node:assert/strict'),fs=require('node:fs');
require('./open.cjs')(async(p,d)=>{
 const errors=[];p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('file://'+d+'/index.html?test&seed=гора-35');
 await p.waitForFunction(()=>window.testGame);
 await p.evaluate(()=>{
  // Hold a seven-person crew at fixed workplaces. Keep the actual renderer,
  // real browser clock, game sound logic and AudioContext.
  testGame.start('гора-35');testGame.tempo(0);
  const w=testGame.w;
  w.step=()=>{w.tick++;w.t+=.25};
  const counts=window.counts={hits:[],played:[],faults:0,overlap:0,frame:0};
  const frameByX=new Map(),prev=new Map();
  for(const [i,d] of w.people.entries()){
   d.p=40+3+i*5;d.face=1;d.active=i<5?'mine':'hammer';
   d.job={kind:i<5?'dig':i===5?'build':'smith',p:d.p,done:1,need:99,start:0};
   d.motion=null;
   const sprite=Gora.sprites['dwarf.'+d.color+'.'+d.active];
   frameByX.set(d.p%40*16,{i,sprite});
   counts.hits.push(0);counts.played.push(0)
  }
  let pending=null,concurrent=0;
  const draw=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage=function(...args){
   const [img,x,y,sw,sh,dx]=args;
   if(this.canvas.id==='world'){
    if(args.length===3&&img instanceof HTMLCanvasElement&&img.height===360){
     counts.frame++;concurrent=0
    }
    const a=frameByX.get(dx);
    if(a&&sw===16&&sh===16&&y===a.sprite.y&&x>=a.sprite.x&&x<a.sprite.x+a.sprite.n*16){
     const n=(x-a.sprite.x)/16;
     if(pending!==null)counts.faults++;
     if(n===2&&prev.get(dx)!==2){
      pending=a.i;counts.hits[a.i]++;
      counts.overlap=Math.max(counts.overlap,++concurrent)
     }
     prev.set(dx,n)
    }
   }
   return draw.apply(this,args)
  };
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
   const t=this.buffer.duration;
   if([.56,.40,.69].some(v=>Math.abs(t-v)<.0001)){
    if(pending===null||Math.abs(t-(pending<5?.56:pending===5?.40:.69))>.0001)counts.faults++;
    else counts.played[pending]++;
    pending=null
   }
   return start.apply(this,args)
  }
 });
 await p.click('#audio');
 await p.waitForFunction(()=>document.querySelector('#audio').getAttribute('aria-pressed')==='true');
 const stats=()=>p.evaluate(()=>window.counts);
 const rows=[];
 for(const speed of [1,3,9,25,50]){
  const before=await stats();
  await p.evaluate(k=>testGame.tempo(k),speed);await p.waitForTimeout(2250);
  await p.evaluate(()=>testGame.tempo(0));
  const r=await stats();
  A.equal(r.faults,0);A.deepEqual(r.hits,r.played);
  const delta=r.hits.map((n,i)=>n-before.hits[i]);
  A.ok(delta.every(n=>n>0&&n<=9));
  await p.waitForTimeout(330);A.deepEqual((await stats()).hits,r.hits);
  rows.push({speed,contacts:delta,frames:r.frame-before.frame})
 }
 const r=await stats();A.ok(r.overlap>1);
 await p.click('#audio');await p.evaluate(()=>testGame.tempo(1));await p.waitForTimeout(900);
 A.deepEqual((await stats()).played,r.played);
 A.deepEqual(errors,[]);
 console.log('Hits',r.hits,'playbacks',r.played,'errors',r.faults,'concurrent',r.overlap);
 fs.writeFileSync(d+'/checks/sound.json',JSON.stringify({rows,...r},null,2))
}).catch(e=>{console.error(e);process.exitCode=1})
