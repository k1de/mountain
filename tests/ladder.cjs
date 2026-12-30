'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('file://'+d+'/index.html?test&seed=гора-35');
 await p.waitForFunction(()=>window.testGame);
 const test=await p.evaluate(()=>{
  testGame.tempo(0);
  const w=testGame.w,p=w.shaft+40,b=w.cells[p];
  for(const a of w.cells){a.wet=0;a.burst=0;a.spring=false}
  w.people.length=0;w.cats.length=0;w.fx.length=0;
  const n=b.p+(w.cells[p-1].open?-1:1);
  const ctx=document.querySelector('#world').getContext('2d',{willReadFrequently:true});
  const read=()=>{testGame.refresh();return ctx.getImageData(Paint.cx(p)-8,Paint.fy(p)-46,16,46).data};
  const diff=(a,b)=>{let ys=[];for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1])ys.push(Math.floor(i/64));return [Math.min(...ys),Math.max(...ys)]};
  w.cells[n].wet=8;w.water();const normal=read(),side=b.flow&&b.wet>0&&b.fall===0;
  b.flow=false;const still=read();
  w.cells[p-40].wet=5;w.water();const flow=read(),fall=b.fall;
  b.fall=0;const still2=read();
  const level=46-Math.round(b.wet*2.7);
  const old=w.cells.map(c=>c.wet);
  for(const c of w.cells)c.wet=0;
  b.wet=8;w.cells[n].wet=7;w.cells[n+Math.sign(n-p)].wet=6;
  const full=read();
  b.wet=w.cells[n].wet=w.cells[n+Math.sign(n-p)].wet=7;
  const reference=read(),even=full.every((v,i)=>v===reference[i]);
  w.cells.forEach((c,i)=>c.wet=old[i]);b.fall=fall;testGame.refresh();
  return {side,fall,even,same:normal.every((v,i)=>v===still[i]),range:diff(flow,still2),level}
 });
 console.log('Ladder',test);
 A.ok(test.side&&test.same&&test.even);A.equal(test.fall,3);A.ok(test.range[0]>=1&&test.range[0]<=test.range[1]&&test.range[1]<test.level);
 await p.keyboard.press('h');await p.screenshot({path:'checks/ladder-water.png'});
 // Check the rendered joins, including a reinforced section in each shaft.
 const shafts=await p.evaluate(()=>{
  const g=testGame,w=g.w,columns=[w.shaft,w.shaft+6];
  w.rooms=[];w.arch=[];w.veins=[];w.drops=[];w.fx=[];w.plan=null;
  for(const x of columns)for(let f=1;f<=5;f++){
   Object.assign(w.cells[40*f+x],{open:true,ladder:true,prop:f===2,wet:0,fall:0,spring:false})
  }
  w.changed=true;g.refresh();
  const ctx=document.querySelector('#world').getContext('2d');
  return columns.map(x=>{
   const strip=ctx.getImageData(x*16,Paint.F,16,5*Paint.STEP).data;
   const column=i=>Array.from({length:5*Paint.STEP},(_,y)=>strip[4*(16*y+i)]>120?'1':'0').join('');
   return {rungs:column(8),left:column(4),right:column(12)}
  })
 });
 for(const s of shafts){
  // Skip the top rung without shifting the others. Only the last flight reaches the floor.
  const flight='0000'+'1100'.repeat(10);
  A.equal(s.rungs,(flight+'00').repeat(4)+flight+'11');
  A.equal(s.left,('000'+'1'.repeat(40)+'000').repeat(4)+'000'+'1'.repeat(43));
  A.equal(s.right,s.left)
 }
 A.deepEqual(errors,[]);
 console.log('Ladders · five floors, clear joins and full bottom rungs OK')
}).catch(e=>{console.error(e);process.exitCode=1})
