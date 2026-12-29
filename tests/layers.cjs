'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 for(const lang of ['ru','en']){
  await p.goto('file://'+d+'/index.html?test&seed=гора-2&lang='+lang+'&t=0');
  await p.waitForFunction(()=>window.testGame);
  const result=await p.evaluate(()=>{
   const g=testGame;g.tempo(0);
   const w=g.w,ctx=document.querySelector('#world').getContext('2d',{willReadFrequently:true});
   const read=(x,y,b,h)=>{g.refresh();return ctx.getImageData(x,y,b,h).data};
   const same=(a,b)=>a.every((v,i)=>v===b[i]);
   w.plan=null;w.people=[];w.fx=[];w.cats=[];w.arch=[];w.rooms=[];w.veins=[];w.drops=[];
   w.changed=true;
   const p=w.shaft+40,c=w.cells[p],x=Paint.cx(p),y=Paint.fy(p);
   const rungs=()=>read(x-4,y-36,8,36),sides=()=>read(x-8,y-36,4,36);
   const orig=rungs(),edge=sides();
   c.memorial='Мира';
   const plaque=same(orig,rungs());
   c.prop=c.bridge=true;
   const hatch=same(orig,rungs())&&!same(edge,sides());
   c.wet=6;const pool=rungs();
   c.prop=c.bridge=false;
   const submerged=same(pool,rungs())&&!same(orig,pool);
   const q=128,a=w.cells[q],u=Paint.cx(q),v=Paint.fy(q);
   Object.assign(a,{open:true,wet:0,cave:null,crack:0,ladder:false,prop:false,rubble:false});
   w.changed=true;w.veins.push({p:q,k:'crystal',n:12});
   const crystal=()=>read(u-2,v-10,2,10),cap=()=>read(u-5,v-32,10,12);
   const stone=crystal(),wall=cap();
   a.prop=true;
   const brace=same(stone,crystal())&&!same(wall,cap());
   a.prop=false;
   const clean=same(wall,cap());
   w.camp.level=4;
   const roofX=x-39,roof=()=>read(roofX-1,44,3,6);
   w.t=0;
   const tower=roof();
   const arc=(roofX-20)/600;
   w.t=Mine.DAY*.66*arc;
   const sun=same(tower,roof());
   w.t=Mine.DAY*(.66+.34*arc);
   const moon=same(tower,roof());
   return {ladder:c.ladder,plaque,hatch,submerged,brace,clean,sun,moon}
  });
  for(const [k,v] of Object.entries(result))A.equal(v,true,k);
  const fire=await p.evaluate(()=>{
   const g=testGame;g.start('гора-2');g.tempo(0);
   const w=g.w;w.plan=null;w.people.length=2;w.cats.length=0;
   for(const p of [127,128,129])Object.assign(w.cells[p],{open:true,spring:false,wet:0,rubble:false,ladder:false,prop:false});
   w.routeReset();
   for(const [i,d] of w.people.entries()){w.cancel(d);d.p=i?127:129;d.rest=0;d.role=1}
   Object.assign(w.cells[201],{open:true,spring:false,wet:0,rubble:false});
   for(const p of [201,128])for(let i=0;i<3;i++)w.power('heat',p);
   g.run(1);
   const note=document.querySelector('#notice'),text=note.textContent;
   note.click();
   const selected=document.querySelector('#info').dataset.card;
   w.power('spring',201);
   g.run(2.5);
   return {text,selected,out:!w.fires.length&&!w.cells[128].blaze}
  });
  A.match(fire.text,lang==='ru'?/Тушат огонь · [1-9]\d?%/:/Fighting fire · [1-9]\d?%/);
  A.equal(fire.selected,'p128');A.ok(fire.out)
 }
 A.deepEqual(errors,[]);
 console.log('RU + EN · clear ladder, wet hatch, reinforcements, gem, tower vs sun and moon, firefighting progress OK')
}).catch(e=>{console.error(e);process.exitCode=1})
