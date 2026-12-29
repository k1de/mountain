'use strict';
const A=require('node:assert/strict');
require('./open.cjs')(async(p,d)=>{
 const errors=[];p.setDefaultTimeout(5500);p.on('pageerror',e=>errors.push(String(e)));
 const press=k=>p.keyboard.press(k),click=s=>p.click(s);
 await p.goto('file://'+d+'/index.html?test&seed=гора-35');
 await p.waitForFunction(()=>window.testGame);
 const init=async(seed,at)=>p.evaluate(([s,t])=>{testGame.start(s);testGame.tempo(0);testGame.run(t)},[seed,at]);
 const at=(x,y)=>p.mouse.click(2*x,2*y);
 const drag=async(x,y,a,b)=>{await p.mouse.move(x*2,y*2);await p.mouse.down();await p.mouse.move(2*a,2*b,{steps:10});await p.mouse.up()};
 const facts=()=>p.evaluate(()=>{
  const w=testGame.w;
  return {food:w.stock.food,drops:w.drops.map(b=>b.p),r:w.r,serial:w.serial,events:w.events.map(e=>e.id),incident:w.incident?.kind,
   water:w.cells.map(c=>c.wet),springs:w.cells.filter(c=>c.spring).map(c=>c.p),opened:w.cells.filter(c=>c.open).map(c=>c.p),veins:w.veins,
   people:w.alive.map(d=>[d.p,d.job?.key,d.cargo?.n,d.stun,d.air,d.health,d.grace]),metrics:w.metrics,held:!!w.held}
 });
 await init('гора-35',40);
 const point=await p.evaluate(()=>[testGame.w.cats[1].sx,testGame.w.cats[1].sy-6]);await at(...point);
 A.equal(await p.textContent('#info h3'),'Дымка');
 await p.screenshot({path:'checks/companion.png'});
 await click('#population');await p.locator('#body .row').last().click();A.equal(await p.textContent('#info h3'),'Дымка');
 await press('Escape');A.ok(await p.isHidden('#undo'));
 await init('гора-2',0);
 const start=await facts();await press('2');await drag(136,220,168,220);const tunnels=await facts();
 A.ok(tunnels.opened.length>start.opened.length);
 await press('3');await at(136,220);const spring=await facts();A.ok(spring.springs.includes(128));
 await press('5');await at(136,220);A.equal((await facts()).water[128],0);
 await click('#undo');A.deepEqual(await facts(),spring);await press('Meta+z');A.deepEqual(await facts(),tunnels);
 await press('Control+z');A.deepEqual(await facts(),start);A.ok(await p.isHidden('#undo'));
 await press('6');await at(408,220);A.notDeepEqual(await facts(),start);await click('#undo');A.deepEqual(await facts(),start);
 await press('1');await drag(await p.evaluate(()=>testGame.w.box*16+8),78,410,80);A.ok((await facts()).drops.includes(25));await click('#undo');A.deepEqual(await facts(),start);
 await init('гора-236',1027);
 const flood=await facts();await drag(200,311,280,128);A.equal((await facts()).metrics.rescued,1);
 await click('#undo');A.deepEqual(await facts(),flood);
 await drag(200,311,8,312);A.deepEqual(await facts(),flood);A.ok(await p.isHidden('#undo'));
 await p.mouse.move(400,622);await p.mouse.down();await p.mouse.move(640,510);await press('Escape');await p.mouse.up();A.deepEqual(await facts(),flood);
 await press('8');await at(200,311);A.equal((await facts()).metrics.rescued,1);await click('#undo');A.deepEqual(await facts(),flood);
 await init('гора-53',636);
 const invade=await facts();await press('7');await at(360,158);A.equal((await facts()).incident,undefined);
 await click('#undo');A.deepEqual(await facts(),invade);
 A.ok(await p.evaluate(()=>testGame.w.incident===testGame.w.incidents.at(-1)&&testGame.w.alive.every(d=>!d.job?.incident||d.job.incident===testGame.w.incident)));
 await p.evaluate(()=>testGame.run(10));A.equal(await p.evaluate(()=>testGame.w.incidents[0].end),640);
 await init('гора-35',0);
 await press('F2');await click('[data-dev-speed="25"]');
 A.ok(await p.isVisible('#fast'));A.ok((await p.locator('#fast').boundingBox()).width<140);await p.waitForFunction(()=>testGame.w.t>=40);await press('Space');
 const result=await p.evaluate(()=>{
  const a=testGame.w,b=new a.constructor(a.seed).run(a.t);
  const digest=w=>JSON.stringify([w.r,w.stock,w.events,w.alive.map(d=>[d.p,d.job?.key,d.hunger]),w.cats.map(c=>[c.p,c.mood,c.goal]),w.visitor]);
  return [testGame.speed,digest(a)===digest(b)]
 });
 A.deepEqual(result,[0,true]);await press('Space');A.equal(await p.evaluate(()=>testGame.speed),25);
 await click('#fast');A.equal(await p.evaluate(()=>testGame.speed),1);
 await press('Space');await press('3');await at(312,78);A.ok(await p.isVisible('#undo'));await press('Space');await press('Space');A.ok(await p.isHidden('#undo'));
 await init('гора-35',40);await press('3');
 for(let i=0;i<33;i++)await at(312,78);
 A.ok(await p.isVisible('#undo'));A.ok((await p.locator('#undo').boundingBox()).width<160);await p.screenshot({path:'checks/paused.png'});
 for(let i=0;i<32;i++)await press('Control+z');
 A.ok(await p.isHidden('#undo'));
 A.ok(await p.evaluate(()=>testGame.w.cells[19].spring));
 await at(312,78);A.ok(await p.isVisible('#undo'));
 await press('F2');await click('#rats');await click('.action.primary');
 A.ok(await p.isHidden('#undo'));await press('Meta+z');A.equal(await p.evaluate(()=>testGame.w.t),634);
 A.deepEqual(errors,[]);console.log('Undo limit and switching expeditions OK');console.log('Cats, powers, cargo, undo, Esc, ×25, resume and restored references OK')
}).catch(e=>{console.error(e);process.exitCode=1})
