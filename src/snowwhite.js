'use strict';
// A forest tale for one exact seed. All mutable data belongs to the world
// so seeking, undo and silent simulation follow the same story.
const SnowTale=(()=>{
 const clearing=29,apple=30;
 const founders=[
  ['Умник','mine','Слышит хрусталь сквозь породу'],
  ['Ворчун','dig','Быстрее всех прокладывает штреки'],
  ['Тихоня','smith','За один присест точит целую связку кирок'],
  ['Чихун','harvest','Знает, где прячутся грибы'],
  ['Соня','build','Собирает сруб без единого гвоздя'],
  ['Весельчак','cook','Варит похлёбку до конца смены'],
  ['Простачок','deliver','Разгружает партию в один приём']
 ];
 const offerings=[
  'Прислушивается к звону хрусталя',
  'Сметает снег с крышки',
  'Чинит дужку фонаря',
  'Оставляет у изголовья цветок',
  'Вырезает деревянную птицу',
  'Приносит тёплую похлёбку',
  'Укрывает ноги дорожным плащом',
 ];
 const tasks={come:'Идёт за огоньками',bowl:'Накрывает стол на восьмерых',cook:'Помешивает похлёбку',farm:'Поливает грибницу',pet:'Зовёт кошек',rest:'Отдыхает у огня',walk:'Идёт по делам',wait:'Встречает гостью',apple:'Рассматривает яблоко',sleep:'Спит непробудным сном',wake:'Открывает глаза',garden:'Ухаживает за яблоней',blocked:'Ждёт, когда откроется проход'};
 function init(w){
  for(const d of w.people){
   const [name,skill,story]=founders[d.id];
   d.name=name;d.knack=skill;w.remember(d,story)
  }
  w.tale={stage:'forest',since:0,p:39,x:39,y:0,px:39,py:0,face:-1,task:'come',turn:0,
   clearing,apple,lamps:[],visits:0,meals:0,gardens:0,pets:0,story:[],lastPet:-1}
 }
 function say(w,title,text,p){
  w.event(title,text,p,true);
  const a=w.tale.story;
  a.push(w.events.at(-1));if(a.length>16)a.shift()
 }
 function phase(w,stage,task){
  const f=w.tale;
  f.stage=stage;f.since=w.t;f.task=task;f.until=0
 }
 const cue=(events,kind,p)=>events?.push({kind,p});
 // Walk one physical edge at a time. A blocked ladder really can delay a visit.
 function walk(w,to){
  const f=w.tale;
  if(!f.edge){
   if(f.p===to&&w.safe(to))return true;
   const q=w.path(f.p,to)?.[0];
   if(q==null||!w.safe(q)){f.task='blocked';return false}
   const dx=q%40-f.p%40;
   if(dx)f.face=Math.sign(dx);
   f.edge={q,i:0,n:dx?3:6}
  }
  const e=f.edge;
  if(!w.safe(e.q))e.back=true;
  e.i+=e.back?-1:1;
  f.x=f.p%40+(e.q%40-f.p%40)*e.i/e.n;
  f.y=Math.floor(f.p/40)+(Math.floor(e.q/40)-Math.floor(f.p/40))*e.i/e.n;
  if(e.i<=0||e.i===e.n){
   if(!e.back)f.p=e.q;
   f.edge=null
  }
  return !f.edge&&f.p===to&&w.safe(to)
 }
 function routine(w,events){
  const f=w.tale;
  if(f.until>w.t&&w.safe(f.p))return;
  if(f.until){
   f.until=0;
   const r=w.at(f.p);
   if(w.safe(f.p)&&w.working(r)){
    if(f.task==='cook'&&r.k==='hall'&&w.stock.food>=2&&w.stock.soup<6){
     w.stock.food-=2;w.stock.soup+=3;f.meals++;w.use(r);w.effect(f.p,'steam','+3');cue(events,'supper',f.p)
    }
    if(f.task==='farm'&&r.k==='farm'){
     r.moistUntil=Math.max(r.moistUntil||0,w.t+36);f.gardens++;w.effect(f.p,'splash');cue(events,'watering',f.p)
    }
   }
   f.dest=null
  }
  if(f.dest!=null&&!f.edge&&(!w.safe(f.dest)||w.tree(f.p).dist[f.dest]===1000))f.dest=null;
  if(f.dest==null){
   const choices=[['cook',w.activeRoom('hall')?.p],['pet',w.shaft+2],['farm',w.activeRoom('farm')?.p],
    ['rest',w.activeRoom('beds')?.p],['garden',f.outcome?clearing:undefined]];
   for(let i=0;i<choices.length;i++){
    const [act,p]=choices[f.turn++%choices.length];
    if(p==null||!w.safe(p)||w.tree(f.p).dist[p]>=1000)continue;
    f.dest=p;f.next=act;break
   }
   if(f.dest==null){f.task='blocked';return}
  }
  f.task='walk';
  if(!walk(w,f.dest))return;
  f.task=f.next;f.until=w.t+({pet:20,rest:16,cook:10,farm:9,garden:11})[f.task];
  if(f.task==='pet'){f.visits++;f.face=1}
  if(f.task==='cook')cue(events,'kettle',f.p)
 }
 // One scheduled merchant visit is replaced. No broken contract or trade penalty.
 function visitor(w,events){
  const f=w.tale;
  if(f.stage!=='home'||w.t<275)return false;
  w.due=w.t+94;f.visit=w.t;f.dest=null;
  phase(w,'guest','wait');
  say(w,'У кромки леса','Вместо повозки по дороге идёт старуха. Из корзины торчит ветка яблони.',clearing);
  cue(events,'rustle',clearing);return true
 }
 function cat(w,c,events){
  const f=w.tale;
  if(c.mood==='hunt'||!w.safe(c.p))return false;
  const hiss=f.stage==='guest'||f.stage==='apple';
  const pet=f.task==='pet'&&f.visits%2===c.id;
  const guard=f.stage==='vigil'&&c.id===0;
  if(!hiss&&!pet&&!guard)return false;
  const p=hiss?c.id?32:28:guard?clearing-1:f.p+1;
  if(!w.safe(p)||w.tree(c.p).dist[p]===1000)return false;
  if(c.p!==p){w.catWalk(c,p,'tale',hiss?'Чует неладное':'Спешит к Белоснежке');return true}
  if(hiss){
   c.face=c.id?-1:1;w.catRest(c,'hiss','Шипит на корзину',1);
   if(f.stage==='apple'&&c.hissed!==f.since){
    c.hissed=f.since;c.alertAt=w.t;c.memory='От яблока пахнет горечью';
    cue(events,'hiss',c.p)
   }
  }else if(pet){
   c.face=-1;w.catRest(c,'purr','Мурлычет у Белоснежки на руках',2);
   if(f.lastPet!==f.visits){
    f.lastPet=f.visits;f.pets++;c.meetings++;c.memory='Белоснежка почесала за ухом';
    cue(events,'pet',c.p)
   }
  }else w.catRest(c,'curl','Согревает хрусталь',2);
  return true
 }
 function work(w,d){
  const f=w.tale;
  if(f.stage!=='sleep'&&f.stage!=='vigil')return false;
  const dist=w.tree(d.p).dist;
  if(f.stage==='sleep'){
   // Cut fresh glass if a seam has been discovered. Stock may substitute if it is inaccessible.
   if((w.metrics.crystals===f.cut&&w.t-f.since<24)||w.stock.crystal<3){
    const cutting=w.people.some(o=>o.job?.vein?.k==='crystal'||o.cargo?.k==='crystal');
    if(!cutting){
     for(const v of w.veins)if(v.known&&v.k==='crystal'&&v.n&&w.prospect(d,v)){
      if(d.job?.kind==='mine')d.job.why='Нужен горный хрусталь';
      return true
     }
    }
    if(w.stock.crystal<3||w.t-f.since<24)return false
   }
   const p=[clearing-2,clearing+2].find(q=>w.safe(q)&&dist[q]<1000&&!w.occupied(q));
   return p!=null&&w.job(d,'glass',p,'Шлифует хрусталь','Гномы мастерят прозрачный гроб',24,
     {site:f,key:'glass',cost:{crystal:3},role:4,target:clearing})
  }
  if(w.reserved('watch')||f.lamps.length>=7)return false;
  // Prefer those who have not stood watch. Do not deadlock if a keeper is lost.
  const n=f.lamps.length,last=f.lamps[n-1];
  if(w.t-f.lastLight<24&&f.lamps.includes(d.id))return false;
  if(d.id===last&&w.t-f.lastLight<36)return false;
  const side=n%2?2:-2;
  const p=[clearing+side,clearing-side].find(q=>w.safe(q)&&dist[q]<1000);
  return p!=null&&w.job(d,'watch',p,'Несёт караул',offerings[d.id]||'Зажигает фонарь у изголовья',8,
    {key:'watch',target:clearing})
 }
 function complete(w,d,j){
  const f=w.tale;
  if(j.kind==='glass'){
   phase(w,'vigil','sleep');f.lastLight=w.t;
   say(w,'Хрустальный гроб','Под прозрачной крышкой тает иней. Кто-то должен остаться рядом.',clearing)
  }else{
   f.lamps.push(d.id);f.lastLight=w.t;
   w.remember(d,offerings[d.id]||'Огонёк для Белоснежки');
   w.effect(clearing,'spark');
   if(f.lamps.length===1)say(w,'Первый огонь',d.name+' оставляет у гроба фонарь. Остальные договорились сменять друг друга.',clearing);
   if(f.lamps.length===7){
    phase(w,'thaw','sleep');
    say(w,'Семь огней','От тепла фонарей хрусталь зазвенел. Под крышкой дрогнула рука.',clearing)
   }
  }
 }
 function wake(w,how){
  const f=w.tale;
  for(const d of w.alive){
   if(['glass','watch'].includes(d.job?.kind))w.cancel(d);
   d.joy=w.t+18;d.sad=0
  }
  delete f.glassTask;
  f.outcome=how;f.bloom=w.t;f.dest=null;f.face=-1;
  phase(w,'bloom',how==='hand'?'garden':'wake');
  if(how==='hand')say(w,'Пустая ладонь','Яблоко рассыпалось в пыль. В ладони осталось одно живое семечко.',clearing);
  else if(how==='grace')say(w,'Тёплый луч','Чары растаяли. Белоснежка открыла глаза и позвала кошек.',clearing);
  else say(w,'Белоснежка','Она откашлялась. Кусочек яблока упал в траву. Семь фонарей горели до самого утра.',clearing);
  w.effect(clearing,'grace')
 }
 function canWake(f,p){return (f.stage==='sleep'||f.stage==='vigil'||f.stage==='thaw')&&Math.abs(p-clearing)<=1}
 // Count new neighbours in simulation time so a replay and a live view agree.
 function greet(w){
  const f=w.tale;
  if(!['arrival','welcome','home','bloom','life'].includes(f.stage)){
   f.near=[];f.smileUntil=0;return
  }
  const near=[];
  if(Number.isInteger(f.y)){
   for(const d of w.people){
    if(d.gone||d.air||d.stun>w.t||d===w.held?.d||d.riding||d.stairs||d.active==='sleep')continue;
    if(Math.floor(d.p/40)===f.y&&Math.abs(d.p%40-f.x)<=1.5)near.push(d.id)
   }
   for(const c of w.cats)if(c.y===f.y&&Math.abs(c.x-f.x)<=1.5)near.push(c.name);
   const v=w.visitor;
   if(v&&f.y===0&&Math.abs(v.x-(8+16*f.x))<=25)near.push(v.kind)
  }
  if(w.t>=(f.smileUntil||0)+3&&near.some(id=>!f.near?.includes(id)))f.smileUntil=w.t+1.5;
  f.near=near
 }
 function step(w,events){
  const f=w.tale;
  f.px=f.x;f.py=f.y;
  const age=w.t-f.since;
  switch(f.stage){
   case 'forest':
    if(w.night){phase(w,'arrival','come');cue(events,'rustle',39)}
    break;
   case 'arrival':
    if(walk(w,w.shaft+2)){
     phase(w,'welcome','bowl');
     say(w,'Восьмая миска','Нас семеро. Кто поставил восьмую миску?',f.p);cue(events,'supper',f.p)
    }
    break;
   case 'welcome':
    if(age>=12){
     phase(w,'home','walk');
     say(w,'Белоснежка','Девушка из леса осталась в доме. На крыльце сохнут крошечные следы лап.',f.p)
    }
    break;
   case 'home':case 'life':routine(w,events);break;
   case 'guest':
    f.task='wait';
    if(age>45){
     // No path to the stranger. She leaves empty-handed, and trade resumes.
     f.visitEnd=w.t;f.outcome='shelter';f.bloom=w.t;
     phase(w,'life','walk');
     say(w,'Незваная гостья','До поляны не добраться. Старуха бросила корзину и ушла в лес.',clearing);
    }else if(walk(w,clearing)&&age>=14){
     f.visitEnd=w.t;phase(w,'apple','apple');f.face=1;
     say(w,'Румяное яблоко','Старуха оставила подарок. На кожице проступил чёрный след.',apple);
     cue(events,'dropApple',apple)
    }
    break;
   case 'apple':
    if(age>=48){
     phase(w,'sleep','sleep');f.cut=w.metrics.crystals;
     say(w,'Один укус','Белоснежка упала в траву. Дыхание почти не слышно.',clearing);
     cue(events,'fall',clearing)
    }
    break;
   case 'thaw':
    if(age>=6){wake(w,'lanterns');cue(events,'awaken',clearing)}
    break;
   case 'bloom':
    if(age>=14){
     phase(w,'life','walk');say(w,'Яблоня','На опушке распустилась яблоня. На столе снова восемь мисок.',clearing)
    }
    break
  }
  greet(w)
 }
 return {init,step,visitor,cat,work,complete,canWake,wake,tasks}
})();
if(typeof module!=='undefined')module.exports=SnowTale;
