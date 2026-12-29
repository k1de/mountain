'use strict';
// A preview reads the same cells and rules as the action. It never advances the world.
function mountainPowers({X,Y,W,stages,titles}){
 const heatTime=12,woodFire=36,stoneFire=18,sparks=7;
 const minerals=['gold','crystal','fuel','ore','empty'];
 const sameFloor=(p,q,n)=>Y(p)===Y(q)&&Math.abs(p-q)<=n;
 const order=(title,kind,seconds,extra={})=>({title,kind,seconds,extra});
 return {
  // A dropped resident accepts one local assignment. Normal needs and alarms
  // take over afterwards. The same jobs, costs and crew limits apply.
  landingOrder(d,p){
   if(!this.safe(p)||d.stun>this.t)return null;
   const S=this.stock,r=this.at(p),x=this.incident,t=this.trade;
   const near=q=>sameFloor(p,q,2);
   if(d.hunger<86&&d.cold<47&&d.energy>1){
    const f=this.people.find(o=>o!==d&&!o.gone&&o.air&&this.adj(o.p).includes(p)&&o.sos);
    if(f)return order('Несёт верёвку','rescue',5,{key:'rescue'+f.id,friend:f,target:f.p,site:f.sos,role:4});
    const fire=this.fires.find(a=>this.adj(a.p).includes(p));
    if(fire)return order('Засыпает пламя песком','douse',6,{site:fire,target:fire.p,role:4});
    if(t?.fault&&near(t.fault.p))return order('Чинит ось','axle',26,{key:'axle',deal:t,site:t.fault,target:t.fault.p,role:4});
    if(x&&near(x.p))return order(x.task,'respond',x.sec,{room:this.at(x.p),key:'incident',incident:x,role:4,site:x,target:x.p});
   }
   if(this.shaftGaps?.size){
    const job=this.ladderOrder(p);
    if(job)return job
   }
   if(S.stone){
    const target=[p,...this.adj(p)].find(q=>this.cells[q].natural&&this.cells[q].spring);
    if(target!==undefined)return order('Заделывает ключ','stopLeak',9,{target,key:'leak'+target,role:4,cost:{stone:1}})
   }
   if(r&&!r.submerged&&!r.burning){
    if(r.damage){
     const [kind,label,dur,cost]=this.upkeep(r);
     if(this.canPay(cost))return order(label,kind,dur,{room:r,role:4,target:r.p,key:kind+r.p,cost})
    }else{
     if(r.k==='beds')return order('Отдыхает','sleep',8,{room:r});
     if(r.k==='hall'&&S.soup&&d.hunger>=25)return order('Ест горячую похлёбку','eat',3.3,{room:r});
     if(r.k==='hall'&&S.food>=3&&S.fuel>=1)return order('Варит похлёбку','cook',5,{room:r,role:5,key:'cook:'+r.p});
     if(r.k==='farm'&&r.food>=1)return order('Срезает грибы','harvest',3.5,{room:r,role:3,key:'harvest:'+r.p});
     if(r.k==='forge'&&S.ore>=3&&S.fuel>=2)return order('Раздувает меха','smelt',6,{room:r,role:2,key:'smelt:'+r.p});
     if((r.k==='shop'||r.k==='forge')&&this.activeRoom('forge')&&S.metal&&this.incident?.kind!=='fire')
      return order('Куёт кирку','smith',7,{room:r,role:2,key:'smith:'+(r.p+1)});
     if(r.wear>14){
      const cost=S.metal&&['lift','mill','forge','shop'].includes(r.k)?{metal:1}:{stone:1};
      if(this.canPay(cost))return order('Чинит оборудование','repair',6,{room:r,role:4,key:'repair:'+r.p,cost})
     }
    }
   }
   const z=this.plan;
   if(z&&near(z.p)&&!z.stone&&!z.wood&&!z.metal&&this.routeWork(z)<0&&(!z.old||this.working(z.old))&&
      !this.cells.slice(z.p-2,z.p+3).some(c=>!this.safe(c.p)||c.spring)&&!this.occupied(p))
    return order('Строит зал','build',z.need,{plan:z,team:z,role:4});
   const camp=this.camp.project;
   if(camp&&near(this.shaft)&&(camp.paid||this.canPay(camp.cost))&&this.people.filter(o=>o.job?.team===camp).length<3)
    return order('Строит у входа · '+stages[camp.level],'raise',camp.need,{team:camp,role:4,target:this.shaft});
   for(const target of this.adj(p)){
    const c=this.cells[target];
    if(c.rubble)return order('Разбирает завал','clear',4,{target,key:'clear'+target,role:4});
    if(c.wet>=6&&!c.bridge&&S.stone)return order('Кладёт мостки','bridge',5,{target,key:'bridge'+target,role:4})
   }
   const v=this.veins.find(v=>v.n&&(v.p===p||v.known&&sameFloor(p,v.p,1)&&!this.cells[v.p].open));
   if(v)return order(({gold:'Добывает золото',fuel:'Рубит уголь',crystal:'Снимает кристаллы'})[v.k]||'Добывает руду',
    'mine',v.k==='gold'?7:4.7,{vein:v,key:'vein'+v.p,role:0,target:v.p});
   const box=this.drops.find(b=>b.p===p&&!this.reserved('box'+b.id));
   if(box)return order('Забирает груз','pickup',.75,{key:'box'+box.id,box});
   if(!r&&Y(p)>0&&this.cells[p].crack&&S.stone)return order('Подпирает свод','prop',4,{role:4});
   return order('Осматривается','look',4)
  },
  settle(d){
   const job=this.landingOrder(d,d.p);
   if(!job)return;
   const {kind,title,seconds,extra}=job;
   if(extra.site)(extra.site.heard??=new Set()).add(d.id);
   if(!this.job(d,kind,d.p,title,'Ладонь',seconds,extra)){
    this.job(d,'look',d.p,'Осматривается','Ладонь',4,{key:'look'+d.id})
   }
  },
  // A straight cut follows a Manhattan path. Reversing the gesture follows
  // the same edges, including corners. A single cut can touch seven cells.
  cutLine(a,b){
   if(a===b)return [a];
   const start=Math.min(a,b),end=Math.max(a,b),out=[start];
   const n=Math.max(Math.abs(X(start)-X(end)),Y(end)-Y(start));
   for(let i=1;i<=n;i++){
    const x=Math.round(X(start)+(X(end)-X(start))*i/n),y=Math.round(Y(start)+(Y(end)-Y(start))*i/n);
    if(x!==X(out.at(-1)))out.push(Y(out.at(-1))*W+x);
    if(y!==Y(out.at(-1)))out.push(y*W+x)
   }
   return (start===a?out:out.reverse()).slice(0,7)
  },
  // Each missing link belongs to its lower landing. A crew on either side
  // can reattach the removed section without visiting the stockroom.
  ladderOrder(from,to){
   const dist=this.tree(from).dist;
   let best=null,steps=1000;
   for(const target of this.shaftGaps){
    // Only the missing links between the worker and the requested level matter.
    if(to!==undefined&&(Y(target)<=Math.min(Y(from),Y(to))||Y(target)>Math.max(Y(from),Y(to))))continue;
    const c=this.cells[target];
    if(c.rubble||c.blaze||c.ladder||!c.open||!this.cells[target-W].open)continue;
    if(c.rebuildTask&&this.people.filter(d=>d.job?.team===c.rebuildTask).length>=2)continue;
    for(const p of [target,target-W]){
     if((to===undefined&&p!==from)||!this.safe(p)||dist[p]>=steps)continue;
     steps=dist[p];
     best={...order('Восстанавливает лестницу','rebuild',6,{target,key:'ladder'+target,role:4}),p}
    }
   }
   return best
  },
  reconnect(d,to){
   if(!this.shaftGaps?.size||to==null||this.tree(d.p).dist[to]<1000)return false;
   const job=this.ladderOrder(d.p,to);
   return !!job&&this.job(d,job.kind,job.p,job.title,'Нужно соединить ярусы',job.seconds,job.extra)
  },
  cutPlan(line){
   const seq=[...new Set(line)].slice(0,7).filter(p=>this.cells[p]);
   const single=seq.length===1,z=this.plan;
   return seq.map(p=>{
    const c=this.cells[p];
    if(!Y(p))return {p,action:'skip'};
    if(c.rubble)return {p,action:'clear'};
    if(!c.open)return {p,action:'dig',breach:!!c.pressure};
    if(!single)return {p,action:'skip'};
    if(this.at(p))return {p,action:'skip',room:true};
    if(c.ladder)return {p,action:'remove'};
    if(z&&sameFloor(z.p,p,2))return {p,action:'skip',reserved:true};
    return {p,action:'ladder',ceiling:!this.cells[p-W].open}
   })
  },
  cutHint(marks){
   const m=marks.find(a=>a.action!=='skip');
   if(!m){
    if(marks.length>1)return 'На пути нет породы или завалов';
    if(marks[0]?.changed)return 'Цель изменилась · нажмите ещё раз';
    if(marks[0]?.room)return 'В зале нельзя ставить лестницу';
    return marks[0]?.reserved?'Здесь запланирован зал':'Проход можно пробить под землёй'
   }
   if(marks.some(a=>a.breach))return 'Опасность прорыва воды';
   if(m.action==='ladder')return m.ceiling?'Поставить лестницу · сверху порода':'Поставить лестницу на ярус выше';
   if(m.action==='remove')return X(m.p)===this.shaft&&this.cells[m.p-W].open?'Убрать лестницу · гномы вернут её при необходимости':'Убрать лестницу · проход останется';
   if(m.action==='clear')return 'Расчистить завал';
   return 'Пробить проход · до 7 клеток'
  },
  cut(line){
   const changed=this.cutPlan(line).filter(m=>m.action!=='skip');
   if(!changed.length)return false;
   for(const {p,action} of changed){
    const c=this.cells[p];
    if(action==='remove'){
     c.ladder=false;c.fall=0;this.changed=true;
     if(X(p)===this.shaft&&this.cells[p-W].open)(this.shaftGaps??=new Set()).add(p);
     // An interrupted climb ends at the original landing.
     for(const d of this.people)if(d.motion&&Math.abs(d.motion.q-d.motion.from)===W&&Math.max(d.motion.q,d.motion.from)===p){
      d.motion=null;d.pace=0;d.stairs=d.riding=false;
      if(this.liftD===d)this.liftD=null
     }
     for(const cat of this.cats)if(cat.edge&&Math.abs(cat.edge.to-cat.p)===W&&Math.max(cat.edge.to,cat.p)===p){
      cat.edge=null;cat.x=X(cat.p);cat.y=Y(cat.p)
     }
     this.effect(p,'dust')
    }else this.open(p,action==='ladder')
   }
   const first=changed[0];
   const detail={ladder:'Поставлена лестница',remove:'Лестница убрана',clear:'Разобрал завал'};
   this.event('Проход',detail[first.action]||'Скала поддалась. Гномы проверяют новый путь.',first.p);
   return true
  },
  veinPlan(p){
   const c=this.cells[p];
   if(!c||!Y(p)||this.at(p)||c.ladder||c.rubble)return null;
   const vein=this.veins.find(v=>v.p===p);
   const current=vein?.n?vein.k:null;
   const next=minerals[(minerals.indexOf(current)+1)%minerals.length];
   return {vein,current,next,amount:vein?.n||18}
  },
  changeVein(p){
   const plan=this.veinPlan(p);
   if(!plan)return false;
   const {vein,current,next,amount}=plan;
   const v=vein||{p};
   if(!vein)this.veins.push(v);
   // The old work order describes a different mineral and mining time.
   if(v.mineTask){
    for(const d of this.alive)if(d.job?.vein===v)this.cancel(d);
    delete v.mineTask
   }
   if(next==='empty'){
    // Remove the vein itself. A depleted vein would regrow on the next cycle.
    this.veins.splice(this.veins.indexOf(v),1);
    this.effect(p,'dust');
    return true
   }
   Object.assign(v,{known:true,k:next,n:amount,max:current?v.max:amount,regen:0,wall:this.cells[p].open});
   if(next==='gold')this.goldRush={vein:v,start:this.t+.75};
   else if(this.goldRush?.vein===v)this.goldRush=null;
   return true
  },
  // Wait for quick consecutive clicks before interrupting a shift.
  updateGoldRush(){
   const rush=this.goldRush;
   if(!rush.vein.n||rush.vein.k!=='gold'||this.t>=rush.start+40){this.goldRush=null;return}
   if(this.t!==rush.start)return;
   for(const d of this.alive)if((d.trait==='жадный'||d.role===0)&&!d.cargo&&d.hunger<70&&!d.air)this.cancel(d);
   this.event('Золотая лихорадка','Рудокопы бросают работу ради нового блеска.',rush.vein.p)
  },
  // Drainage is independent of digging and of the dwarves' floor grates.
  drainPlan(p){
   const c=this.cells[p];
   if(!c)return 'blocked';
   return c.drain?'close':'open'
  },
  toggleDrain(p){
   const action=this.drainPlan(p),c=this.cells[p];
   if(action==='close'){
    c.drain=false;
    this.event('Сток','Сток закрыт',p)
   }else if(action==='open'){
    c.drain=true;
    this.metrics.drains++;
    this.event('Сток','Сток открыт',p)
   }else return false;
   this.effect(p,'splash');return true
  },
  sheltered(p){
   return this.cells[p].guard>this.t||this.at(p)?.grace>this.t
  },
  waterPlan(p){
   const c=this.cells[p];
   if(c.spring)return c.natural?'seal':'close';
   return c.open&&!c.rubble?'open':'blocked'
  },
  waterHint(p){
   const c=this.cells[p],action=this.waterPlan(p);
   if(action==='seal')return 'Природный ключ · заделать';
   if(action==='close')return 'Перекрыть родник';
   if(action==='blocked')return 'Сначала пробейте проход';
   if(c.blaze||this.incident?.kind==='fire'&&this.at(p)?.p===this.incident.p)return 'Потушить огонь · нажмите ещё раз, чтобы закрыть родник';
   return 'Открыть родник · нажмите ещё раз, чтобы закрыть'
  },
  heatHint(p){
   const c=this.cells[p];
   if(!c.open||c.rubble)return 'Сначала пробейте проход';
   if(c.blaze)return 'Здесь уже горит · примените «Воду» или «Благодать»';
   if(c.spring)return 'Испарить воду · родник останется открыт';
   if(c.wet)return 'Испарить воду в этой клетке';
   if(this.sheltered(p))return 'Оберег не даст огню разгореться';
   if(c.heat>this.t&&c.heatLevel)return c.heatLevel===2?'Ещё один удар · начнётся пожар':'Нагреть сильнее · риск пожара';
   if(this.at(p)?.k==='farm'&&this.at(p).p===p)return 'Жар высушит грибницу';
   return 'Согреть одну клетку'
  },
  warm(p){
   const c=this.cells[p],r=this.at(p);
   if(!c.open||c.rubble||c.blaze)return false;
   const water=c.wet>0||c.spring;
   const level=water?0:c.heat>this.t?c.heatLevel+1:1;
   if(level>=3&&!this.sheltered(p))return this.ignite(p);
   c.heatLevel=Math.min(level,2);c.heat=this.t+heatTime;
   c.wet=0;c.fall=0;
   if(r){
    const floor=this.cells.slice(r.p-2,r.p+3);
    r.submerged=this.submerged(r,floor);
    if(!floor.some(a=>a.wet)){r.soak=0;r.wetSince=null}
    if(!water&&r.p===p&&r.k==='farm'){r.food=Math.max(0,r.food-1);r.dryUntil=this.t+38}
   }
   for(const d of this.alive)if(d.p===p&&d!==this.held?.d){
    d.cold=0;if(d.air&&this.safe(p)){d.air=0;d.sos=null;this.metrics.rescued++}
   }
   this.effect(p,water?'steam':'heat',level===2?'!':'');
   this.event('Жар',water?'Вода испарилась':level===2&&!this.sheltered(p)?'Камень раскалён · ещё один удар вызовет пожар':
    r?.k==='farm'&&r.p===p?'Полки пересохли · грибница восстанавливается':'Камень нагрет на 12 с',p);
   return true
  },
  ignite(p,spread=false){
   const c=this.cells[p];
   if(!c?.open||c.blaze||c.wet||c.spring||c.rubble||this.sheltered(p)||spread&&c.ash>this.t)return false;
   const r=this.at(p),wood=!!(r&&this.equipment(r)&&r.damage!=='empty'||c.prop||c.bridge||c.rail||c.ladder);
   // Sparks may cross one bare tile. Only wood sustains the next wave.
   const lifetime=wood?woodFire:spread?sparks:stoneFire;
   const f={p,end:this.t+lifetime,wood,source:!spread,next:this.t+(wood?4:5)};
   c.blaze=f;c.heat=c.heatLevel=0;this.fires.push(f);
   if(r){r.burning=(r.burning||0)+1;r.hot=0}
   if(!spread)this.event('Пожар','Перегрев · вода и Благодать гасят пламя',p,true);
   this.effect(p,'spark','!');this.routeReset();
   return true
  },
  quench(p,burnt=false,events){
   const c=this.cells[p],f=c.blaze;
   if(!f)return;
   const r=this.at(p);
   this.fires.splice(this.fires.indexOf(f),1);
   c.blaze=null;c.ash=this.t+24;
   if(r)r.burning=Math.max(0,(r.burning||0)-1);
   if(burnt&&f.wood){
    c.bridge=c.rail=c.prop=false;
    if(r&&this.equipment(r)&&!r.damage){
     r.damage='broken';r.food=0;this.metrics.broken++;
     this.event('Обгорело',titles[r.k]+' · '+this.equipment(r)+' требуют ремонта.',r.p,true);
     events?.push({kind:'damage',p})
    }
   }
   this.effect(p,'steam');this.routeReset();this.checkHazards();
   for(const d of this.people){
    if(d.job?.site===f)this.cancel(d);
    if(d.p===p&&d.air&&this.safe(p)){d.air=0;d.sos=null}
   }
   if(!this.fires.length)this.event('Пожар',burnt?'Последние угли погасли':'Огонь потушен',p)
  },
  fireTick(events){
   // Snapshot the front so a new flame never jumps twice in the same tick.
   for(const f of [...this.fires]){
    const p=f.p,c=this.cells[p];
    if(c.wet||c.rubble||c.spring||this.sheltered(p)){this.quench(p);continue}
    if(this.t>=f.end){this.quench(p,true,events);continue}
    if(this.t<f.next||!f.source&&!f.wood)continue;
    f.next=Infinity;
    for(const to of this.adj(p)){
     if(Y(to)>Y(p)||!Y(to)&&Y(p))continue;
     if(this.ignite(to,true))events?.push({kind:'flare',p:to})
    }
   }
  },
  fightFire(d){
   for(const f of this.fires){
    if(!this.knows(d,f))continue;
    const dist=this.tree(d.p).dist;
    const p=this.adj(f.p).filter(q=>this.safe(q)&&dist[q]<1000).sort((a,b)=>dist[a]-dist[b])[0];
    if(p!==undefined&&this.job(d,'douse',p,'Засыпает пламя песком','Пожар',6,{site:f,target:f.p,role:4}))return true
   }
   return false
  }
 }
}
if(typeof module!=='undefined')module.exports=mountainPowers;
