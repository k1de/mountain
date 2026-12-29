'use strict';
const fs=require('node:fs'),A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 await p.goto('file://'+d+'/index.html?test&seed=гора-35');
 await p.waitForFunction(()=>window.testGame);
 const x=await p.evaluate(()=>{testGame.start('гора-35');testGame.tempo(0);testGame.refresh();return 2*(testGame.w.shaft*16+8)});
 await p.mouse.move(x,134);
 A.match(await p.textContent('#tip'),/Палатка · освоено 3% · Сруб с 10%/);
 await p.mouse.click(x,134);A.match(await p.textContent('#body'),/Палатка · освоено 3%/);
 await p.keyboard.press('Escape');await p.mouse.move(1,1);
 const png=await p.evaluate(()=>{
  const a=testGame,c=document.createElement('canvas'),world=document.querySelector('#world');
  c.width=900;c.height=822;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  g.fillStyle='#141221';g.fillRect(0,0,900,822);
  g.fillStyle='#ffe2a3';g.font='bold 24px system-ui';g.fillText('Гора помнит',24,39);
  g.fillStyle='#c9bfd5';g.font='18px system-ui';g.fillText('Гора 35     /     Янтарный предел',590,38);
  for(let i=0;i<5;i++){
   const w=a.w;
   while(w.camp.level<i&&w.t<3600&&w.status==='alive')w.step();
   if(w.camp.level!==i)throw Error('Missing stage '+i);
   a.refresh();
   const y=63+150*i;
   g.fillStyle='#211e32';g.fillRect(16,y,868,140);
   g.fillStyle='#ffd485';g.font='bold 23px system-ui';g.fillText(Mine.stages[i],38,y+62);
   const time=[Math.floor(w.t/60),Math.floor(w.t%60)].map(n=>String(n).padStart(2,'0')).join(':');
   g.fillStyle='#c9bfd5';g.font='17px system-ui';g.fillText(time+'   ·   освоено '+w.coverage+'%',38,y+94);
   g.drawImage(world,w.shaft*16+8-149,24,298,70,288,y,596,140)
  }
  return c.toDataURL().split(',')[1]});
 fs.writeFileSync('checks/camp.png',Buffer.from(png,'base64'));
 console.log('Entrance · hint, project and five construction stages OK')
}).catch(e=>{console.error(e);process.exitCode=1})
