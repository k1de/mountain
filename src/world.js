/* Гора помнит · Янтарный перевал. One tick is a quarter second.
   Cells are walkable platforms. The vertical edge belongs to the lower cell. */
'use strict';
const Mine=(()=>{
// Original names are part of the seeded schedule, even when the cats have translated names.
const catKeys=['Искра','Дымка'];
const W=40, N=240, DAY=120, DT=.25, RESCUE_SECONDS=40, X=p=>p%W, Y=p=>Math.floor(p/W), cell=(x,y)=>x+y*W;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
// Old random codes included a localized prefix. Keep the original RNG input for short codes.
function seedCode(value){return String(value).slice(0,40).replace(/^гора-([a-z0-9]{1,7})$/,'$1')}
function hash(s){let n=2166136261; for(const c of String(s)) n=Math.imul(n^c.charCodeAt(0),16777619);return (n>>>0)||17}
const names='Ханна Вильям Тильда Бруно Олаф Руна Эйрик Грета Даг Ёрн Мира Рик Бьёрн Вигго Ида Торин Густав Линн Нильс Лотта Фрида Арни Агата Свен Ингрид Берт Гуннар Хельга Аста Пип Феликс Нора Карл Кнут'.split(' ');
const roles=['рудокоп','проходчик','кузнец','грибник','строитель','повар','носильщик','ученик'];
const traits=['осторожный','жадный','смелый','заботливый','упрямый','резвый','общительный'];
const colors=['red','blue','gold','teal','plum','green','red','blue','plum','gold','teal','red','green'];
const items={food:'припасы',fuel:'топливо',ore:'руда',gold:'золото',metal:'слитки',tool:'инструменты',soup:'похлёбка',stone:'блоки',wood:'дерево',crystal:'кристаллы'};
const titles={store:'Кладовая',hall:'Трапезная',beds:'Спальня',farm:'Грибной сад',forge:'Кузница',mill:'Водяное колесо',lift:'Подъёмник',shop:'Мастерская',library:'Палата мастеров',garden:'Зимний сад',shrine:'Зал предков',dock:'Торговый двор',cistern:'Водоотвод'};
const purpose={store:'Сюда приносят добычу и урожай',hall:'Общий стол и горячие ужины',beds:'Тёплые койки восстанавливают силы',farm:'Влага питает грибные полки',forge:'Руда и уголь превращаются в слитки',mill:'Вода ускоряет работу подъёмника',lift:'Сокращает путь с грузом',shop:'Из слитков делают кирки',library:'Здесь быстрее учатся ремеслу',garden:'Зимой защищает урожай',shrine:'Здесь помнят ушедших',dock:'Повышает награду за обмен',cistern:'Отводит воду в нижние пласты'};
const stages=['Палатка','Сруб','Частокол','Застава','Крепость'];
const thresholds=[0,10,22,36,50];
const seasons=['Весна','Лето','Осень','Зима'],SEASON_DAYS=3,SEASON=DAY*SEASON_DAYS;
const forecasts=[
 ['Распутица · телеги вязнут на дороге','Талая вода · грибница проснулась','Тёплые дожди · грибы растут быстрее'],
 ['Засуха · поливайте грибные полки','Тихое лето · дороги открыты','Длинные дни · купцы задержатся у ворот'],
 ['Сырость · жаровни быстрее остывают','Сбор запасов · пора готовить уголь','Ярмарка · купцы привозят лишний товар'],
 ['Морозы · очагу понадобится больше угля','Стужа · берегите тепло в спальне','Оттепель · очаг дольше держит тепло']
];
const tale=typeof module!=='undefined'?require('./snowwhite.js'):SnowTale;
const ranges=(typeof module!=='undefined'?require('./ranges.js'):makeRanges)({W,cell,X,Y});
// Resolve the whole shaft once per tick. The route and the next landing belong
// to each passenger, not to the first dwarf processed in the population loop.
const liftCapacity=3;
function serveLift(w,calls){
 const pos=w.liftPos,steps=w.wheel?2:3;
 const lift=w.incident?.kind!=='cable'&&w.activeRoom('lift');
 const travel=floors=>Math.ceil(Math.abs(floors)*steps-1e-6);
 const canWait=(r,delay)=>!r.urgent&&delay+steps<r.frames;
 const ready=calls.filter(r=>r.d.job===r.job&&w.safe(r.q)&&w.cells[Math.max(r.d.p,r.q)].ladder);
 // Keep moving through intermediate stops. Otherwise prefer the nearest useful call.
 const queue=ready.filter(r=>!r.d.stairs&&(r.aboard||r.floor===pos||canWait(r,travel(r.floor-pos))));
 queue.sort((a,b)=>Number(b.aboard)-Number(a.aboard)||Math.abs(a.floor-pos)-Math.abs(b.floor-pos)||
  Number(b.through)-Number(a.through)||Number(b.urgent)-Number(a.urgent)||a.job.start-b.job.start||a.d.id-b.d.id);
 const lead=lift&&queue[0],passengers=[],waiting=new Set();
 if(lead){
  const boarding=lead.aboard||lead.floor===pos;
  const target=boarding?Y(lead.q):lead.floor;
  const dir=Math.sign(target-pos);
  const landing=dir>0?Math.floor(pos)+1:Math.ceil(pos)-1;
  const next=travel(landing-pos)<=1?landing:pos+dir/steps;
  // A passenger at the last stop may not jump onto a departing car.
  if(boarding)for(const r of queue){
   if(passengers.length===liftCapacity)break;
   if((r.aboard||r.floor===pos)&&r.d.p===lead.d.p&&r.q===lead.q)passengers.push(r)
  }
  // Also catch a climber when the empty car is headed to a call. Require an
  // actual crossing this tick on the same flight, in the same direction.
  for(const r of ready){
   if(passengers.length===liftCapacity)break;
   if(r.d.stairs&&Y(r.q)===landing&&landing-r.floor===dir&&
      r.phase>=(pos-r.floor)*dir-1e-6&&r.end<1&&r.end<=(next-r.floor)*dir+1e-6)passengers.push(r)
  }
  // No repeated extensions. Only hold at a landing for a visible approach
  // when the time saved on the stairs exceeds everybody's combined delay.
  const hold=boarding&&pos===lead.floor&&passengers.length<liftCapacity&&!passengers.some(r=>r.urgent||r.d.stairs)&&
   (w.liftHold==null||w.tick-w.liftHold<2)&&w.people.some(d=>{
    const m=d.motion;
    if(!m||m.ride||m.q!==lead.d.p||!d.job||d.gone||d.air||d.stun>w.t||d===w.held?.d)return false;
    const delay=m.end>=1?1:2;
    return m.end+(m.end-m.phase)>=1-1e-6&&delay+(w.liftHold==null?0:w.tick-w.liftHold)<=2&&
     delay*passengers.length+steps<Math.ceil(walkPace(d,true,false)/walkStep(w.cells[m.q]))&&w.path(m.q,d.job.p)?.[0]===lead.q
   });
  if(hold){
   w.liftHold??=w.tick;
   for(const r of passengers)waiting.add(r)
  }else{
   w.liftHold=null;
   w.liftMoved=true;w.liftPos=next;
   if(passengers.length&&next===landing){
    w.use(lift);if(w.wheel)w.use(w.get('mill'))
   }
   for(const r of queue){
    if(passengers.includes(r)||!canWait(r,travel(r.floor-pos)))continue;
    const stop=lead.path.indexOf(r.d.p);
    const onRoute=boarding&&passengers.length<liftCapacity&&stop>=0&&lead.path[stop+1]===r.q&&r.q-r.d.p===dir*W;
    if((!boarding&&r.floor===target)||onRoute)waiting.add(r)
   }
  }
 }else w.liftHold=null;
 for(const r of ready){
  const {d,q,job}=r;
  const i=passengers.indexOf(r);
  if(i<0&&!waiting.has(r)){
   w.walkEdge(d,q,r.phase,r.end,r.pace,r.stride,true,r.urgent);
   continue
  }
  d.active='idle';d.stairs=false;d.pace=0;d.stats.road+=DT;job.progress=w.t;
  if(waiting.has(r)){d.riding=false;continue}
  const offset=(i-(passengers.length-1)/2)*(passengers.length===2?10:7);
  d.motion={from:d.p,q,ride:true,offset};
  d.riding=w.liftPos!==Y(q);
  if(!d.riding)d.p=q
 }
}
// Slow only the distance covered this tick. Rising water must not undo a half-finished step.
function walkStep(c){
 return c.bridge||c.wet<3||c.wet>=6?DT:DT*(1-.2*(c.wet-2))
}
function walkPace(d,vertical,urgent,rail=false){
 return (vertical?1.55:rail?.32:.44)*(d.cargo?1.25:1)*(urgent?.72:d.trait==='резвый'?.84:1)
}
class World{
 constructor(seed='янтарь'){
  this.seed=seedCode(seed)||'янтарь';
  this.seedKey=/^[a-z0-9]{1,7}$/.test(this.seed)?'гора-'+this.seed:this.seed;
  // Mix the final character too, so codes differing by one digit get independent ranges.
  let n=hash(this.seedKey);n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
  this.r=this.key=(n^(n>>>16))>>>0||17;
  this.name=this.pick(['Янтарный','Медный','Грозовой','Снежный','Лунный','Звёздный','Синий','Серебряный'])+' '+this.pick(['перевал','утёс','кряж','предел','пик','свод','чертог','приют']);
  this.t=0;this.tick=0;this.status='alive';this.people=[];this.past=[];this.nid=0;this.rooms=[];this.veins=[];this.drops=[];this.events=[];this.annals=[];this.fx=[];this.serial=0;
  this.cells=Array.from({length:N},(_,p)=>({p,open:Y(p)===0,ladder:false,wet:0,drain:false,spring:false,bridge:false,heat:0,rubble:false,crack:0,mark:null}));
  this.plan=null;this.planCount=0;this.flips=0;this.nextPlan=0;
  this.cold=0;this.feast=0;this.nextParty=0;this.heat=80;this.liftPos=0;this.liftPrev=0;this.turns=0;this.prevTurns=0;this.spin=0;this.floods=0;this.generation=0;this.known=0;this.popMax=0;this.firstSeason=this.int(4);
  this.stock={wood:0,food:0,ore:0,fuel:0,metal:0,gold:0,crystal:0,tool:0,stone:0,soup:0};
  this.tailings=0;
  this.metrics={calls:0,catCalls:0,catRelays:0,trips:0,far:0,near:0,fixed:0,self:0,teamFix:0,woodUsed:0,broken:0,ruined:0,dismantle:0,restore:0,replace:0,drains:0,runoff:0,trade:0,melted:0,tools:0,mined:0,crystals:0,rescued:0,meals:0,harvest:0,deaths:0,blocked:0,expired:0,dupes:0,stalled:0,relays:0,learned:0,missed:0,fallen:0};
  this.fires=[];this.incident=null;this.incidents=[];this.incidentNo=0;this.nextIncident=540+hash(this.seedKey+'bell')%241;
  this.trade=null;this.nextCollapse=230+this.int(260);this.nextArrival=150+this.int(130);
  this.held=null;this.wetDirty=false;this.drought=0;this.alert='';
  this.logs=[];this.routeId=0;this.changed=true;
  this.changeSeason();ranges.survey(this);
  this.cells[this.box].box=true;
  this.camp={level:0,seen:new Uint8Array(N),count:0,project:null,history:[]};
  this.order=names.slice();for(let i=this.order.length-1;i;i--){let j=this.int(i+1);[this.order[i],this.order[j]]=[this.order[j],this.order[i]]}
  for(const p of this.spawn)this.arrive(p,false);
  if(this.seed==='snowwhite')tale.init(this);
  for(const d of this.people)d.friend=this.companion(d)?.id??-1;
  this.event('У ворот',this.land.name+' · Семеро разбили лагерь. '+seasons[this.season]+'. '+this.forecast,this.gate,true);
  this.routeReset();this.discover();this.claim();this.beginPlan();
  for(const d of this.people)this.choose(d);
  this.wildlifeStart();
 }
 rand(){let x=this.r;x^=x<<13;x^=x>>>17;x^=x<<5;this.r=x>>>0;return this.r/4294967296}
 int(n){return Math.floor(this.rand()*n)}pick(l){return l[this.int(l.length)]}
 get day(){return 1+Math.floor(this.t/DAY)}
 get season(){return (this.firstSeason+Math.floor(this.t/SEASON))%4}
 get seasonDay(){return 1+Math.floor((this.t%SEASON)/DAY)}
 get seasonProgress(){return (this.t%SEASON)/SEASON}
 // Weather has its own deterministic draws. More visits to the HUD can't change tomorrow.
 roll(label){let n=hash(this.key+':'+label);n=Math.imul(n^(n>>>16),0x7feb352d);return (n^(n>>>15))>>>0}
 changeSeason(){
  const draw=this.roll('season'+Math.floor(this.t/SEASON))%100;
  const mood=this.outlook=draw<28?-1:draw<68?0:1;
  this.forecast=forecasts[this.season][mood+1];
  this.drought=this.season===1&&mood<0?this.t+SEASON:0;
  this.dayWeather();
  if(this.t)this.event(seasons[this.season],this.forecast,this.gate,true)
 }
 dayWeather(){
  const h=this.roll('weather'+this.day),snow=this.season===3;
  const chance=[68,37,62,70][this.season];
  const wet=this.drought<=this.t&&h%100<chance;
  const start=this.t+14+(h>>>8)%58;
  this.front=wet?{start,span:28+(h>>>17)%21,snow,x:54+(h>>>20)%530,
   lightning:!snow&&(h>>>13)%3!==0?start+8+(h>>>10)%12:null}:null
 }
 get weather(){
  const f=this.front;
  if(!f)return null;
  const age=this.t-f.start;
  if(age<0||age>=f.span)return null;
  const intensity=Math.min(1,age/4,(f.span-age)/6);
  return {rain:f.snow?0:intensity,snow:f.snow?intensity:0,x:f.x,flash:f.lightning===null?null:this.t-f.lightning}
 }
 get night(){return this.t%DAY>DAY*.66}
 get alive(){return this.people.filter(d=>!d.gone)}
 event(title,text,p,important=false){
  const e={title,text,p,t:this.t,id:++this.serial,day:this.day};this.events.push(e);if(this.events.length>80)this.events.shift();
  if(important){this.annals.push(e);if(this.annals.length>16)this.annals.shift()}
  this.effect(p,important?'star':'spark');
 }
 effect(p,type,txt=''){this.fx.push({p,type,txt,t:this.t,id:++this.serial});if(this.fx.length>32)this.fx.shift()}
 arrive(p,guest=true){
  const i=this.nid++;const d={id:i,name:this.order[i%this.order.length]+(i>=this.order.length?' '+Math.ceil((i+1)/this.order.length):''),p,px:X(p),py:Y(p),face:i===0?-1:1,role:guest?7:i,trait:this.pick(traits),color:colors[i%colors.length],friend:-1,
    born:this.t,rank:guest?0:1,learn:0,hunger:this.int(34),energy:66+this.int(34),cold:0,air:0,sad:0,joy:0,job:null,cargo:null,rest:0,thought:'Прибыл к воротам',memory:'Первый спуск под гору',health:100,pace:0,work:0,
    stats:{work:0,road:0,food:0,sleep:0,rest:0,wait:0,danger:0},idle:0,longest:0,errors:0,done:0,log:[],lastVisit:-60,avoid:new Map(),active:'idle'};
  d.story=[];d.retireAt=this.t+DAY*(9+this.roll('years'+i)%8);
  if(guest){
   const mentor=this.companion(d,true);
   d.mentor=mentor?.id;d.friend=mentor?.id??-1;
   this.remember(d,mentor?'Ученичество · '+mentor.name:'Встреча у ворот');
   this.event('Новосёл',d.name+' просит взять в ученики'+(mentor?' · наставник '+mentor.name:''),p)
  }else this.remember(d,d.memory);
  this.people.push(d);this.popMax=Math.max(this.popMax,this.alive.length);return d
 }
 companion(d,mentor=false){
  const alive=this.alive,pool=alive.filter(o=>o!==d&&(!mentor||o.role!==7));
  let best,score=-1;
  for(const o of pool){
   const affinity=this.roll(d.id+'friend'+o.id)%9+(o.trait===d.trait?3:0)+
    (o.trait==='заботливый'||o.trait==='общительный'?2:0);
   const fit=mentor?o.rank+Math.min(5,o.done/24)-alive.filter(other=>other.mentor===o.id).length*4:o.friend===d.id?3:0;
   if(affinity+fit>score){best=o;score=affinity+fit}
  }
  return best
 }
 remember(d,msg){
  const entry=msg+' · день '+this.day;
  if(entry===d.memory)return;
  d.memory=entry;d.story=d.story.filter(e=>!e.startsWith(msg+' · день '));
  d.story.unshift(entry);d.story.length=Math.min(4,d.story.length)
 }
 partners(d,f,task){
  if(task!=='build'&&task!=='raise')return;
  const close=(a,b)=>{
   if(a.friend===b.id)return;
   if(a.partner===b.id||a.trait==='общительный'){
    a.friend=b.id;a.partner=null;
    this.remember(a,'Дружба на стройке · '+b.name);
    this.event('Напарники',a.name+' и '+b.name+' сблизились на стройке.',a.p)
   }else a.partner=b.id
  };
  close(d,f);close(f,d)
 }
 friend(d){return this.people.find(o=>o.id===d.friend&&!o.gone)}
 room(k,x,y,prev){
  const r={k,x,y,p:cell(x+2,y),grate:!!prev?.grate,wetSince:null,level:prev?prev.level+1:1,was:prev?titles[prev.k]:'Старая выработка',made:this.t,use:0,last:-100,wear:0,food:k==='farm'?6:0,stock:0,drip:this.humidity,hot:0};
  if(prev)this.rooms.splice(this.rooms.indexOf(prev),1);
  this.rooms.push(r);this.changed=true;return r
 }
 at(p){return this.rooms.find(r=>r.y===Y(p)&&X(p)>=r.x&&X(p)<r.x+5)}
 get(k){return this.rooms.find(r=>r.k===k)}
 use(r){if(r){r.last=this.t;r.use++;r.wear++}}
 // Routes never cross collapsed or deeply flooded cells. A swimmer may leave one.
 safe(p){const c=this.cells[p];return !!(c&&c.open&&!c.rubble&&!c.blaze&&(c.wet<6||c.bridge))}
 routeReset(){this.graph=new Map();this.routeId++}
 adj(p){
  const a=[];if(X(p)>0)a.push(p-1);if(X(p)<39)a.push(p+1);
  if(p>=W&&this.cells[p].ladder)a.push(p-W);
  if(p<N-W&&this.cells[p+W].ladder)a.push(p+W);
  return a
 }
 tree(p){
  let a=this.graph.get(p);if(a)return a;
  const via=new Int16Array(N).fill(-1),dist=new Int16Array(N).fill(1000),q=[p];via[p]=p;dist[p]=0;
  for(let i=0;i<q.length;i++){const j=q[i];for(const k of this.adj(j))if(via[k]===-1&&this.safe(k)){via[k]=j;dist[k]=dist[j]+1;q.push(k)}}
  a={via,dist,q};this.graph.set(p,a);return a
 }
 path(from,to){
  if(!this.cells[from]||!this.cells[to])return null;
  if(from===to)return [];
  const tree=this.tree(from);if(tree.via[to]<0)return null;
  const steps=[];for(let i=to;i!==from;i=tree.via[i])steps.push(i);return steps.reverse()
 }
 reserved(key){return this.people.some(d=>!d.gone&&d.job?.key===key)}
 occupied(p){return this.people.some(d=>!d.gone&&d.job?.p===p&&d.job.kind!=='rescue')}
 close(d,p,span=1){
  const dist=this.tree(d.p).dist;
  return [p,...Array.from({length:span},(_,i)=>[p-1-i,p+1+i]).flat()].filter(k=>Y(k)===Y(p)&&dist[k]<1000&&this.safe(k)&&!this.occupied(k)).sort((a,b)=>dist[a]-dist[b])[0]
 }
 // Count only underground cells linked to the surface by a walkable path.
 get coverage(){return Math.floor(this.camp.count*100/(N-W))}
 claim(){
  const c=this.camp;
  if(c.route!==this.routeId&&this.safe(this.shaft)){
   c.route=this.routeId;
   for(const p of this.tree(this.shaft).q){
    if(p>=W&&!c.seen[p]){c.seen[p]=1;c.count++}
   }
  }
  const next=c.level+1;
  if(!c.project&&this.coverage>=thresholds[next]){
   c.project={level:next,work:0,need:20+12*next,cost:{stone:next+1,wood:next<3?2:1}};
   this.event('У входа','Освоено '+this.coverage+'% горы · строим «'+stages[next]+'»',this.shaft,true)
  }
 }
 raiseCamp(d){
  const z=this.camp.project;
  if(!z||!z.paid&&!this.canPay(z.cost))return false;
  const count=this.alive.filter(o=>o.job?.team===z).length;
  if(count>=3||count>=Math.max(1,this.alive.length-2))return false;
  for(const off of [-1,1,2,-2]){
   const p=this.shaft+off;
   if(!this.occupied(p)&&this.job(d,'raise',p,'Строит у входа · '+stages[z.level],
    'Освоено '+this.coverage+'% горы',z.need,{role:4,team:z,target:this.shaft}))return true
  }
  return false
 }
 // Join one existing work site. Transport, food and the final output stay indivisible.
 helpCrew(d){
  const dist=this.tree(d.p).dist;
  for(const o of this.people){
   const j=o.job;
   if(!j?.taskOwner||j.assist||dist[j.p]>6||j.site||j.team.need-j.team.work<1+dist[j.p]*.4||!this.valid(o,j))continue;
   if(this.job(d,j.kind,j.p,j.title,'Вместе с '+o.name+' · '+j.why,j.team.need,
    {key:j.key,role:j.role,target:j.target,vein:j.vein,room:j.room,plan:j.plan,cost:j.cost}))return true
  }
  return false
 }
 job(d,kind,p,title,why,dur,more={}){
  if(p===undefined||p<0||p>=N||!this.safe(p))return false;
  if(this.tree(d.p).dist[p]>=1000){
   return !d.job&&!d.cargo&&kind!=='rebuild'&&this.reconnect(d,p)
  }
  if(kind==='dig'&&this.shaftGaps?.has(more.target))return false;
  const key=more.key||kind+':'+p;
  if((d.avoid.get(key)||0)>this.t||more.cost&&!this.canPay(more.cost))return false;
  const speed=(more.role===d.role?1.32:1)*(1+d.rank*.035)*(this.tale&&d.knack===kind?1.24:1);
  if(!this.share(kind,p,key,more,dur)||!more.taskOwner&&this.reserved(key))return false;
  d.job={kind,p,title,why,need:Math.max(.5,dur/speed),done:0,key,start:this.t,progress:this.t,...more};
  d.thought=why;d.idle=0;d.lastTarget=p;return true
 }
 drop(d){
  if(d.cargo){this.drops.push({...d.cargo,p:d.p,id:++this.serial});d.cargo=null}
 }
 cancel(d,why='',avoid=false){
  if(d.job&&avoid){d.avoid.set(d.job.key,this.t+7);this.metrics.blocked++}
  d.job=null;this.drop(d);d.pace=0;d.stairs=false;d.riding=false;d.motion=null;if(why)d.thought=why
 }
 take(d,k,n,to,extra={}){if(n<=0||this.stock[k]<n)return false;this.stock[k]-=n;d.cargo={k,n,to,...extra};return true}
 valid(d,j){
  if(!this.safe(j.p))return false;
  if(j.kind==='douse'&&this.cells[j.target].blaze!==j.site)return false;
  if(j.incident&&this.incident!==j.incident)return false;
  if(j.deal&&(!this.trade||this.trade!==j.deal))return false;
  if(j.plan&&this.plan!==j.plan)return false;
  if(j.kind==='build'&&(j.plan.old&&!this.working(j.plan.old)||this.cells.slice(j.plan.p-2,j.plan.p+3).some(c=>c.wet>=6||c.spring||c.blaze)))return false;
  if(j.vein&&j.vein.n<=0)return false;
  if(j.friend&&j.friend.gone)return false;
  if(j.room&&!this.rooms.includes(j.room))return false;
  if(j.cost&&!this.canPay(j.cost))return false;
  if(j.taskOwner&&j.taskOwner[j.field]!==j.team)return false;
  if(j.kind==='axle'&&j.deal.fault!==j.site)return false;
  if(j.kind==='stopLeak'&&(!this.cells[j.target].spring||!this.cells[j.target].natural||j.p!==j.target&&!this.adj(j.p).includes(j.target)))return false;
  if(j.kind==='rescue'&&j.site!==j.friend.sos)return false;
  if(j.kind==='smith'&&(!this.activeRoom('forge')||this.incident?.kind==='fire'))return false;
  if(j.room){
   if(['dismantle','replace','restore'].includes(j.kind)){
    if(j.room.submerged||j.room.burning||this.upkeep(j.room)?.[0]!==j.kind)return false
   }else if(!['drain','respond'].includes(j.kind)&&!this.working(j.room))return false
  }
  if(j.kind==='drain'&&(j.room.grate||j.room.wetSince===null))return false;
  if(j.kind==='rescue'&&!j.friend.air)return false;
  if(j.team&&j.team.work>=j.team.need)return false;
  if(j.kind==='raise'&&this.camp.project!==j.team)return false;
  if(j.kind==='rebuild'&&(!this.shaftGaps?.has(j.target)||this.cells[j.target].rubble||this.cells[j.target].blaze))return false;
  if(j.kind==='dig'&&this.shaftGaps?.has(j.target))return false;
  if(j.kind==='dig'&&this.cells[j.target].open&&(X(j.target)!==this.shaft||this.cells[j.target].ladder))return false;
  if(j.kind==='pickup'&&!this.drops.includes(j.box))return false;
  if(j.kind==='clear'&&!this.cells[j.target].rubble)return false;
  if(j.kind==='bridge'&&(this.cells[j.target].bridge||this.cells[j.target].wet<5))return false;
  return true
 }
 // A single civic project competes with daily jobs. Five contiguous floor cells per room.
 beginPlan(){
  if(this.plan||this.t<this.nextPlan)return;
  const S=this.stock, n=this.alive.length, c=Math.max(0,this.planCount-3), needFood=S.food+S.soup<n*.62;
  const farms=this.rooms.filter(r=>r.k==='farm').length;
  let {k,why}=ranges.priority(this)||{},x,y,old;
  if(!k&&(c%2===0||!this.rooms.some(r=>r.y>=4&&r.level>1))){
   // Refit an annex for food or craft without losing the last production room.
   old=this.rooms.find(r=>r.annex)||(this.rooms.filter(r=>r.k==='farm').at(-1));
   if(old&&old.k==='farm'&&farms<2)old=null;
   if(old){k=old.k==='farm'?(needFood?'garden':'shop'):'farm';
    if(old.k==='shop'&&this.season===3)k='garden';
    why=k==='farm'?'Вместо старого зала вырастим грибы':k==='shop'?'Большой заказ требует новых станков':'Зелень для долгой зимы'}
  }
  if(!k){
   old=[...this.rooms].filter(r=>r.k!=='shrine').sort((a,b)=>(b.wear+b.use/10)/(b.level*2)-(a.wear+a.use/10)/(a.level*2))[0];
   k=old.k;why='Изношенное оборудование пора улучшить'
  }
  if(old){if(!this.working(old)){this.nextPlan=this.t+15;return}x=old.x;y=old.y}
  else{
   const plot=ranges.site(this,k);
   if(!plot){this.nextPlan=this.t+15;return}
   x=plot.x;y=plot.y
  }
  const metal=!this.activeRoom('forge')?0:Math.min(5,1+Math.floor(c/3));
  this.plan={delivered:{metal:0,stone:0,wood:0},wood:k==='cistern'||k==='shrine'?0:1,k,x,y,p:cell(x+2,y),old,why,start:this.t,metal,stone:this.planCount<3?2:3+Math.min(5,c),need:this.planCount<3?14:3.8*(6+Math.min(14,c*2)),work:0,materials:0,stage:'Проход',stall:0};
  this.event(old?'Перестройка':'Новый замысел',titles[k]+' · '+why,this.plan.p)
 }
 // Plan a continuous cut from the central shaft, including every intervening landing.
 routeWork(z){
  const lot=[];
  for(let i=1;i<=z.y;i++)lot.push(cell(this.shaft,i));
  const end=z.x<this.shaft?z.x:z.x+4,dir=end<this.shaft?-1:1;
  for(let i=this.shaft+dir;i!==end+dir;i+=dir)lot.push(cell(i,z.y));
  for(const p of lot){
   if(!this.cells[p].open)return p;
   if(X(p)===this.shaft&&!this.cells[p].ladder){
    if(this.shaftGaps?.has(p)&&this.tree(p-W).dist[p]<1000)continue;
    return p
   }
  }
  return -1
 }
 planWork(d,z){
  const rock=this.routeWork(z);
  if(rock>=0){
   z.stage='Проход';
   if(this.shaftGaps?.has(rock))return this.reconnect(d,Y(d.p)<Y(rock)?rock:rock-W);
   const p=X(rock)===this.shaft?rock-W:rock+Math.sign(this.shaft-X(rock));
   return this.job(d,'dig',p,'Пробивает ход',z.why,4.5,{key:'dig'+rock,plan:z,target:rock,role:1})
  }
  if(!this.safe(z.p)||z.old&&!this.working(z.old)||this.cells.slice(z.p-2,z.p+3).some(c=>c.wet>=6||c.spring||c.blaze))return false;
  const key='supply',kind=z.stone>0?'stone':z.metal>0?'metal':z.wood>0?'wood':'';
  if(kind){
   z.stage='Материалы';
   if(!this.stock[kind]||this.reserved(key)||this.tree(d.p).dist[z.p]>=1000)return false;
   return this.job(d,'supply',this.close(d,this.home),'Берёт '+items[kind],titles[z.k]+' · '+z.why,1,{key,plan:z,item:kind,role:6})
  }
  z.stage='Постройка';
  for(let off of [-1,1,0]){
   const p=z.p+off;
   if(!this.occupied(p)&&this.job(d,'build',p,(z.old?'Перестраивает зал':'Строит зал')+' · '+titles[z.k],z.why,z.need,{plan:z,team:z,role:4}))return true
  }
  return false
 }
 finishRoom(z){
  if(this.plan!==z)return;
  if(!Array.from({length:5},(_,i)=>this.cells[cell(z.x+i,z.y)]).every(c=>c.open&&!c.ladder&&!c.rubble)){
   for(const [k,n] of Object.entries(z.delivered))if(n)this.drops.push({p:z.p,k,n,id:++this.serial});
   this.nextPlan=this.t+12;this.plan=null;return
  }
  const r=this.room(z.k,z.x,z.y,z.old);
  if(z.k==='store'){
   this.cells[this.box].box=false;this.home=r.p;this.box=r.p+2;this.cells[this.box].box=true
  }
  if(z.old&&z.k!==z.old.k)r.annex=true;
  if(z.k==='cistern')this.floods=0;
  if(z.k==='lift'&&!z.old)this.liftPrev=this.liftPos=z.y;
  if(z.old&&z.old.k!==z.k)this.flips++;
  this.event(z.old?'Новый облик':'Открытие',z.old?(z.old.k===z.k?titles[z.k]+' · улучшение '+(r.level-1):titles[z.old.k]+' → '+titles[z.k]):titles[z.k]+' · '+z.why,z.p,true);
  this.planCount++;this.plan=null;
  this.nextPlan=this.t+(this.planCount<3?3:Math.min(132,12+(this.planCount-3)*11)+this.int(19));
  for(const d of this.people)if(d.job?.plan===z){this.remember(d,'Строительство · '+titles[z.k]);this.cancel(d)}
  this.routeReset()
 }
 open(p,ladder=false){
  if(p<0||p>=N)return;
  const c=this.cells[p];c.open=true;c.rubble=false;
  if(c.pressure){
   c.wet=9;c.burst=c.pressure;c.pressure=0;c.natural=c.spring=true;
   this.floods++;this.event('Прорыв воды','Из породы бьёт ключ. Гномам нужен камень и подход к воде.',p,true)
  }
  if(ladder&&!this.at(p)&&Y(p)>0&&(!this.plan||Y(p)!==this.plan.y||Math.abs(p-this.plan.p)>2))c.ladder=true;
  if(c.ladder&&this.shaftGaps?.delete(p)){
   // The player can also restore the section while the crew is working.
   if(c.rebuildTask){
    for(const d of this.alive)if(d.job?.team===c.rebuildTask)this.cancel(d,'Работа закончена');
    delete c.rebuildTask
   }
  }
  this.changed=true;this.routeReset();this.wetDirty=true;
  this.effect(p,'dust');
  this.discover();this.checkHazards();
  for(const a of this.arch){
   if(a.found||!this.cells[cell(a.x,a.y)].seen)continue;
   a.found=true;this.known++;
   const msg={vault:'В старой штольне уцелели блоки',tomb:'Реликвия рода · мастера помнят предков',lake:'Вскрыто озеро · есть вода для колеса',grove:'Сад дикого мицелия · больше грибов',geode:'Кристаллы можно снимать со стен',ruin:'Старый механизм · запчасти для мастерской'};
   if(a.type==='ruin'||a.type==='vault')this.drops.push({p:cell(a.x+2,a.y),k:a.type==='ruin'?'metal':'stone',n:5,id:++this.serial});
   if(a.type==='tomb')for(const d of this.alive)d.joy=this.t+45;
   if(a.type==='grove')this.humidity+=.23;
   this.event('Открытие',msg[a.type],cell(a.x+2,a.y),true)
  }
 }
 // Cut into rock from the nearest reachable face, never mine through another room.
 prospect(d,v){
  if(!v.known||this.reserved('vein'+v.p))return false;
  const tree=this.tree(d.p);let p=v.p,target=v.p;
  if(!this.safe(p)||tree.dist[p]>=1000){
   if(this.cells[p].open&&!this.safe(p))return false;
   const y=Y(p);
   let best=10000,from=-1;
   for(const q of tree.q){
    if(Y(q)!==y)continue;
    const cost=Math.abs(q-p)*7+tree.dist[q];
    if(cost<best){best=cost;from=q}
   }
   if(from<0){
    if(this.reconnect(d,p))return true;
    for(let i=1;i<=y;i++){
     const a=cell(this.shaft,i);
     if(this.cells[a].open&&this.cells[a].ladder)continue;
     return this.job(d,'dig',a-W,'Углубляет шахту','Разведана жила · '+items[v.k],6,{target:a,role:1,key:'dig'+a})
    }
    return false
   }
   target=from+Math.sign(p-from);
   if(this.cells[target].open)return false;
   if(target!==p)return this.job(d,'dig',from,'Пробивает штрек','Впереди '+items[v.k],5.5,{target,role:1,key:'dig'+target});
   p=from
  }
  if(this.occupied(p))return false;
  return this.job(d,'mine',p,v.k==='fuel'?'Рубит уголь':v.k==='gold'?'Добывает золото':v.k==='crystal'?'Снимает кристаллы':'Добывает руду',v.k==='fuel'?'Нужен огонь для кузницы':v.k==='gold'?'Золото оплатит перестройку':v.k==='crystal'?'Самоцветы ждёт караван':'Из руды получатся инструменты',(v.k==='gold'?7:4.7)*(d.trait==='жадный'&&v.k==='gold'?1.4:1)/(1+(this.stock.tool>0?.25:0)),{vein:v,key:'vein'+v.p,role:0,target:v.p})
 }
 reserve(n=this.alive.length){
  const frost=this.season===3||this.season===2;
  return {food:Math.ceil(n*(frost?1.12:.9)),fuel:frost?6:4,ore:4,tool:2,metal:2,crystal:3,gold:2,stone:5,wood:5}
 }
 choose(d){
  const S=this.stock,A=this.alive,friend=this.friend(d),dist=this.tree(d.p).dist,food=S.food+S.soup;
  const at=(k,p,title,why,sec,extra)=>this.job(d,k,p,title,why,sec,extra);
  const F=this.activeRoom('forge'),H=this.activeRoom('hall'),z=this.plan;
  if(!this.safe(d.p)||d.air)return;
  if(d.cargo){
   if(this.deliver(d))return;
   this.drop(d);
   if(this.reconnect(d,this.home))return
  }
  if(d.hunger>=66&&food>0){
   if(H&&S.soup&&at('eat',this.close(d,H.p,2),'Ест горячую похлёбку','Пора подкрепиться',3.3,{room:H}))return;
   if(S.food&&at('eat',this.close(d,this.home,2),H?'Перекусывает':'Ест сухой паёк','Пора подкрепиться',3.3,{room:this.activeRoom('store')}))return
  }
  if(this.respond(d))return;
  if(d.hunger>=66&&food>0&&this.reconnect(d,this.home))return;
  // Offset two watches across midnight. A full eight-hour shift occupies one third of the day.
  const start=this.t-(44+44*(d.id%2)+this.roll('watch'+d.id)%9);
  const watch=1+Math.floor(start/DAY);
  const bedtime=start>=0&&start%DAY<60&&d.slept!==watch;
  const onWatch=A.length>1&&!A.some(o=>o!==d&&o.job?.kind!=='sleep'&&!o.air&&o!==this.held?.d);
  if(d.energy<10||d.cold>=38||bedtime&&!onWatch){
   const cold=d.cold>=38;
   for(const b of [...this.rooms.filter(r=>r.k==='beds'&&this.working(r)),...(H&&(cold||d.energy<10)?[H]:[])]){
    if(at('sleep',this.close(d,b.p,2),cold?'Греется у очага':'Спит после смены',cold?'Стужа пробралась в штольни':'До следующей смены',cold?5:DAY/3,{room:b,nightShift:cold?0:watch}))return
   }
  }
  if(d.sad>5&&d.lastVisit<this.t-48&&friend&&at('visit',this.close(d,friend.p),'Ищет друга','Нужна поддержка · '+friend.name,4,{friend}))return;
  if(H&&this.feast>this.t&&d.party!==this.feast&&d.hunger<83&&d.role!==1){
   if(at('feast',this.close(d,H.p,2),'Танцует за общим столом','Удачная сделка у ворот',6,{room:H}))return
  }
  for(const box of this.drops){
   if(dist[this.home]<1000&&at('pickup',box.p,'Забирает груз',items[box.k]+' остались в проходе',.75,{key:'box'+box.id,box}))return
  }
  if(this.floods||this.known){
   for(const c of this.cells){
    if(!c.natural||!c.spring||!c.seen)continue;
    const p=[...this.adj(c.p),c.p].filter(p=>this.safe(p)&&dist[p]<1000)
     .sort((a,b)=>this.cells[a].wet-this.cells[b].wet||dist[a]-dist[b])[0];
    if(p!==undefined&&at('stopLeak',p,'Заделывает ключ','Иначе затопит штольню',9,{target:c.p,key:'leak'+c.p,role:4,cost:{stone:1}}))return
   }
  }
  if(this.hazards?.length){
   for(const target of this.hazards){
    const victim=A.find(o=>o.p===target&&o!==this.held?.d);if(victim&&!this.knows(d,victim.sos)&&!this.sees(d.p,target))continue;
    const c=this.cells[target],p=this.adj(target).find(p=>dist[p]<1000&&this.safe(p));if(p===undefined)continue;
    if(c.rubble&&at('clear',p,'Разбирает завал','Нужно освободить проход',4,{target,key:'clear'+target,role:4}))return;
    if(c.wet>=6&&!c.bridge&&!c.rubble&&S.stone>0&&at('bridge',p,'Кладёт мостки','Проход затоплен',5,{key:'bridge'+target,target,role:4}))return
   }
  }
  for(const r of this.rooms){
   if(r.grate||r.wetSince===null||this.t-r.wetSince<2||this.reserved('grate'+r.p))continue;
   if(at('drain',this.close(d,r.p,2),'Прорезает водосток',titles[r.k]+' · вода на полу',4,{role:4,key:'grate'+r.p,room:r}))return
  }
  if(this.maintenance(d))return;
  if(this.tale&&tale.work(this,d))return;
  // Count work already under way and deliveries before opening another job.
  const due={...S};due.food+=S.soup;
  for(const o of A){
   const b=o.cargo,q=o.job;
   if(b?.to==='store')due[b.k]+=b.n;
   if(q?.assist)continue;
   if(q?.kind==='harvest')due.food+=4;
   if(q?.kind==='mine'&&!q.assist)due[q.vein.k]+=3;
   if(q?.kind==='smelt')due.metal+=3;
   if(q?.kind==='smith')due.tool+=2;
   if(q?.kind==='fuel')due.fuel+=3;
  }
  const T=this.trade, order=k=>T&&!T.sold&&T.k===k?T.n:0;
  const quota=this.reserve(A.length);
  const farms=this.rooms.filter(r=>r.k==='farm'&&this.working(r));
  const harvest=()=>farms.some(r=>r.food>=3&&due.food<quota.food+order('food')&&at('harvest',r.p,'Срезает грибы','В кладовой нужно пополнить запас',3.5,{room:r,role:3}));
  const cook=()=>H&&S.food>=3&&S.fuel>=1&&S.soup<Math.max(3,Math.floor(A.length*.48))&&at('cook',H.p,'Варит похлёбку','За столом ждут горячее',5,{role:5,room:H});
  if((food<A.length||d.role===3)&&harvest())return;
  if((S.soup<3||d.role===5)&&cook())return;
  if(T&&T.arrived&&!T.sold&&S[T.k]>=T.n+(T.k==='fuel'?3:0)&&(T.k!=='food'||food-T.n>=Math.ceil(A.length*.65))&&dist[this.gate]<1000&&at('order',this.close(d,this.home),'Грузит заказ','У ворот ждут '+items[T.k],1.3,{deal:T,key:'deal',role:6}))return;
  const smelt=()=>this.incident?.kind!=='fire'&&F&&S.ore>=3&&S.fuel>=2&&due.metal<Math.max(quota.metal,z?.metal||0)&&!F.stock&&at('smelt',F.p,'Раздувает меха','Лавка и стройка ждут слитки',6,{role:2,room:F});
  const smith=()=>F&&(F.stock>0||S.metal>=1)&&(due.tool<quota.tool+order('tool')||F.stock>0)&&at('smith',(this.activeRoom('shop')||F).p+1,'Куёт кирку','Прочные кирки ускоряют добычу',7,{role:2,room:this.activeRoom('shop')||F});
  if(d.role===2&&(smelt()||smith()))return;
  const mine=(wanted)=>{
   const score=v=>Math.abs(X(d.p)-X(v.p))+3*Math.abs(Y(d.p)-Y(v.p))+(v.wall?0:3)+(v.k==='gold'&&d.trait==='жадный'?-16:0);
   return this.veins.filter(v=>v.known&&v.n>0&&wanted.includes(v.k)&&!this.reserved('vein'+v.p)).sort((a,b)=>score(a)-score(b)).some(v=>this.prospect(d,v))
  };
  if(due.fuel<3&&mine(['fuel']))return;
  if((due.fuel<3||due.ore<3)&&!A.some(o=>o.job?.kind==='dig')&&this.explore(d))return;
  if(due.fuel<3&&S.food>3&&at('fuel',this.home-1,'Сушит грибной торф','У очага кончается уголь',5,{role:5}))return;
  if(due.ore<3&&mine(due.crystal>=4?['ore']:['ore','crystal']))return;
  if(this.goldRush?.start<=this.t&&d.hunger<72&&mine(['gold']))return;
  if(this.camp.project&&this.raiseCamp(d))return;
  if(this.helpCrew(d))return;
  if(z&&this.planWork(d,z))return;
  if((z&&z.stone>due.stone||this.camp.project&&!this.camp.project.paid&&due.stone<this.camp.project.cost.stone||due.stone<2)&&!this.reserved('stone')){
   const p=this.tree(d.p).q.find(i=>Y(i)>0&&!this.at(i)&&!this.occupied(i)&&X(i)!==this.shaft);
   if(this.tailings>=3?at('stone',p??this.cart,'Тешет блоки','Порода из отвалов · нужен камень',5,{key:'stone',role:4}):this.explore(d,true)||mine(['ore','fuel','gold','crystal']))return
  }
  if(smelt()||smith()||cook()||harvest())return;
  if(d.role===7&&this.t-d.lastVisit>22){
   const mentor=A.find(o=>o.id===d.mentor)??this.companion(d,true);
   if(mentor){
    d.mentor=mentor.id;
    if(at('teach',this.close(d,mentor.p),'Учится ремеслу','Наставник · '+mentor.name,6,{friend:mentor}))return
   }
  }
  for(const room of this.rooms){
   if(this.working(room)&&room.wear>14){
    const cost=S.metal&&['lift','mill','forge','shop'].includes(room.k)?{metal:1}:{stone:1};
    if(at('repair',room.p,'Чинит оборудование',titles[room.k]+' нуждается в уходе',6,{role:4,room,cost}))return
   }
  }
  if(d.trait==='осторожный'||d.role===4){
   const p=this.cells.find(c=>c.crack&&dist[c.p]<1000);
   if(p&&S.stone>0&&at('prop',p.p,'Подпирает свод','В потолке появилась трещина',4,{role:4}))return
  }
  let wanted=[];
  for(const k of ['fuel','ore','crystal','gold'])if(due[k]<quota[k]+order(k))wanted.push(k);
  if(due.ore<4&&due.crystal<5)wanted.push('crystal');
  if(wanted.length&&(mine(wanted)||!A.some(o=>o.job?.kind==='dig')&&this.explore(d)))return;
  if(S.food>4&&due.fuel<quota.fuel&&at('fuel',this.home-1,'Сушит грибной торф','Запас к зиме',4,{role:3}))return;
  if(friend&&this.t-d.lastVisit>36&&at('visit',this.close(d,friend.p),'Идёт в гости','Встреча · '+friend.name,4,{friend}))return;
  if(!onWatch&&d.energy<27&&this.activeRoom('beds')&&at('sleep',this.close(d,this.activeRoom('beds').p,2),'Отдыхает','Час покоя между сменами',5,{room:this.activeRoom('beds')}))return;
  this.extraWork(d,at,dist)
 }
 extraWork(d,at,dist){
  // Stock the outlying rooms, carry oil to dark galleries, replace spent pit props.
  const goal=this.rooms.filter(r=>this.working(r)&&r.k!=='store'&&r.hot<this.t+12&&dist[r.p]<1000&&!this.reserved('lamp'+r.p)).sort((a,b)=>a.hot-b.hot)[0];
  if(goal&&this.stock.fuel>4&&dist[this.home]<1000&&at('light',this.close(d,this.home),'Берёт уголь',titles[goal.k]+' · пора наполнить жаровню',1.5,{key:'lamp'+goal.p,room:goal}))return;
  const paths=this.cells.filter(c=>c.open&&c.p>=W&&c.trips>=22&&dist[c.p]<1000&&!this.at(c.p)).sort((a,b)=>b.trips-a.trips);
  for(const c of paths)if(at('road',c.p,c.rail?'Смазывает рельсы':'Стелет настил','Здесь часто ходят с грузом',4,{role:4,cost:c.rail?null:{stone:1}}))return;
  const stores=this.rooms.filter(r=>this.working(r)&&['dock','shop','library'].includes(r.k));
  if(this.stock.tool>2&&stores.length&&this.stock.crystal>0&&(this.stamps||0)<4&&at('stamp',stores[0].p,'Гравирует заказ','Тонкая работа ценится у купцов',8,{room:stores[0]}))return;
  if(this.stock.stone<5&&this.tailings>=3&&!this.reserved('stone')){
   const p=this.tree(d.p).q.find(i=>Y(i)>0&&!this.at(i)&&!this.occupied(i)&&X(i)!==this.shaft);
   if(at('stone',p??this.cart,'Тешет камень','Блоки для следующей стройки',5,{key:'stone',role:4}))return
  }
  if(!this.reserved('survey')){
   const frontier=this.tree(d.p).q.filter(p=>Y(p)>1&&this.adj(p).some(q=>!this.cells[q].open));
   const p=frontier.find(q=>(this.cells[q].survey||0)<=this.t);
   if(p!==undefined&&at('survey',p,'Проверяет забой','Ищет трещины и новые жилы',4,{key:'survey',role:1}))return
  }
  d.thought='Запасов хватает · ждёт следующего дела';d.rest=.75
 }
 deliver(d){
  const b=d.cargo;if(!b)return false;
  const toStore=()=>this.job(d,'deliver',this.close(d,this.home,2),this.home===this.cart?'Несёт груз к тележке':'Несёт груз в кладовую',items[b.k]+' × '+b.n,1,{key:'carry'+d.id,role:6});
  if(b.to==='trade'&&this.trade===b.deal&&!b.deal.sold)return this.job(d,'sell',b.deal.stop,'Несёт товар к воротам','Заказ · '+items[b.k]+' × '+b.n,1.5,{deal:b.deal,key:'deal'});
  if(b.to==='build'&&b.plan===this.plan)return this.job(d,'supplyEnd',b.plan.p,'Доставляет материалы',titles[b.plan.k]+' · '+items[b.k],.75,{key:'supply',plan:b.plan});
  if(b.to==='lamp'&&this.rooms.includes(b.room))return this.job(d,'lightEnd',b.room.p,'Несёт уголь',titles[b.room.k]+' · гаснет свет',1.5,{room:b.room,key:'lamp'+b.room.p});
  return toStore()
 }
 complete(d,j){
  const S=this.stock,m=this.metrics,r=j.room,p=d.p,z=this.plan,f=j.friend,c=this.cells[p];
  if(j.team){
   for(const other of this.people)if(other!==d&&other.job?.team===j.team){
    if(other.job.done>0){other.done++;other.work+=other.job.done;this.partners(d,other,j.kind)}
    this.cancel(other,'Работа закончена')
   }
   if(j.taskOwner)delete j.taskOwner[j.field]
  }
  d.job=null;d.done++;d.active='idle';d.work+=j.done;
  if(j.cost&&!this.pay(j.cost))return;
  if(r)this.use(r);
  if(z&&j.plan===z&&['supplyEnd','dig','build'].includes(j.kind))z.progress=this.t;
  const load=(k,n)=>{d.cargo={k,n,to:'store'}};
  switch(j.kind){
   case 'glass':case 'watch':tale.complete(this,d,j);break;
   case 'rebuild':{
    this.open(j.target,true);
    this.event('Лестница восстановлена','Ярусы снова соединены.',j.target);
    break
   }
   case 'dig':{
    const b=this.cells[j.target];this.open(j.target,X(j.target)===this.shaft);
    if(this.rand()<.3)b.crack=1;
    if(S.stone<12)load('stone',2);else this.tailings=Math.min(24,this.tailings+2);break
   }
   case 'mine':{
    const v=j.vein,n=Math.min(v.n,d.trait==='жадный'?5:3);v.n-=n;
    if(!this.cells[v.p].open)this.open(v.p);
    this.tailings=Math.min(24,this.tailings+n);m.mined+=n;if(v.k==='crystal')m.crystals+=n;
    load(v.k,n);this.effect(v.p,'chips','+'+n);
    if(v.n===0){
     if(v.k==='gold'||v.k==='crystal')this.remember(d,(v.k==='gold'?'Золотая жила':'Самоцветы')+' · ярус '+Y(v.p));
     v.wall=true;v.regen=this.t+46+this.int(100);this.cells[v.p].crack=1}
    if(S.tool&&this.rand()<.33)S.tool--;
    break
   }
   case 'harvest':{
    const n=Math.min(4,Math.floor(r.food));if(n){load('food',n);m.harvest+=n;r.food-=n;this.effect(p,'star','+'+n)}break
   }
   case 'fuel':if(S.food>=2){S.food-=2;load('fuel',3)}break;
   case 'stone':if(this.tailings>=3){this.tailings-=3;load('stone',3)}break;
   case 'smelt':if(S.ore>=3&&S.fuel>=2){S.ore-=3;S.fuel-=2;load('metal',3);m.melted++;this.effect(p,'chips')}break;
   case 'smith':if(this.activeRoom('forge')&&this.pay({metal:1})){load('tool',2);m.tools+=2;this.effect(p,'chips');if(m.tools===2){this.event('Первая ковка',d.name+' приносит первые кирки. Порода поддаётся быстрее.',p,true);this.remember(d,'Первая пара кирок')}}break;
   case 'cook':if(S.food>=3&&S.fuel>=1){S.food-=3;S.fuel--;S.soup+=4;this.effect(p,'steam','+4')}break;
   case 'eat':if(r?.k==='hall'?S.soup:S.food){const warm=r?.k==='hall';S[warm?'soup':'food']--;d.hunger=Math.max(0,d.hunger-(warm?86:66));d.health=Math.min(100,d.health+17);d.cold*=.6;m.meals++}break;
   case 'axle':{
    const t=j.deal;
    t.fault=null;t.fixed=true;t.arrived=true;t.end=this.t+t.stay;
    m.fixed++;if(j.team.hands?.size>1)m.teamFix++;
    this.event('Телега на ходу','Купцы благодарят за помощь. Можно обменять товар.',t.stop,true);break
   }
   case 'dismantle':case 'restore':case 'replace':this.finishKit(r,j.kind,d);break;
   case 'stopLeak':{
    const a=this.cells[j.target];this.sealSpring(a);
    this.event('Ключ перекрыт',d.name+' забил каменную пробку. Воду ещё нужно отвести.',a.p);break
   }
   case 'douse':this.quench(j.target);break;
   case 'respond':
    if(j.incident===this.incident){
     if(j.incident.kind==='cable'&&S.metal>0)S.metal--;
     this.remember(d,({fire:'Спасение кузницы',rats:'Ловушки в кладовой',cable:'Починка троса'})[j.incident.kind]);this.endIncident(d.name+' устраняет опасность')
    }
    break;
   case 'drain':
    r.grate=true;this.metrics.drains++;this.effect(r.p,'splash');
    this.event('Водосток',d.name+' прорезает канавки в полу. '+titles[r.k]+' · вода начнёт уходить.',r.p);break;
   case 'sleep':if(j.nightShift)d.slept=j.nightShift;else d.energy=Math.min(100,d.energy+19);d.sad=Math.max(0,d.sad-2);if(this.heat||r.hot>this.t)d.cold=0;break;
   case 'deliver':{
    const b=d.cargo;if(!b)break;
    S[b.k]+=b.n;
    if((b.k==='crystal'||b.k==='ore')&&S.crystal>=4&&S.ore<4){S.crystal-=3;S.ore+=4}
    if(b.k==='gold'&&S.gold>=5&&this.plan?.metal>=2+this.people.reduce((sum,o)=>sum+(o.cargo?.plan===this.plan&&o.cargo.k==='metal'?o.cargo.n:0),0)){S.gold-=5;this.plan.metal-=2;this.event('Золотой вклад','Старатели оплатили часть стройки · '+titles[this.plan.k],p)}
    this.effect(p,'star','+'+b.n);d.cargo=null;this.use(this.activeRoom('store'));break
   }
   case 'pickup':{
    const b=j.box;this.drops.splice(this.drops.indexOf(b),1);d.cargo={k:b.k,n:b.n,to:'store'};m.relays++;break
   }
   case 'supply':this.take(d,j.item,Math.min(3,z[j.item],S[j.item]),'build',{plan:z});break;
   case 'supplyEnd':if(d.cargo){if(d.cargo.k==='wood')m.woodUsed+=d.cargo.n;z[d.cargo.k]-=d.cargo.n;z.materials+=d.cargo.n;z.delivered[d.cargo.k]+=d.cargo.n;d.cargo=null;this.effect(z.p,'dust')}break;
   case 'build':this.finishRoom(z);break;
   case 'raise':{
    const c=this.camp;
    c.level=j.team.level;c.project=null;
    c.history.push({level:c.level,t:this.t,coverage:this.coverage});
    this.event('У входа',stages[c.level]+' · строительство завершено',this.shaft,true);
    this.effect(this.shaft,'star');break
   }
   case 'light':this.take(d,'fuel',1,'lamp',{room:r});break;
   case 'lightEnd':r.hot=this.t+100+8*r.level;d.cargo=null;this.effect(p,'star');break;
   case 'stamp':if(S.crystal&&S.tool>1){S.crystal--;S.tool--;this.stamps=(this.stamps||0)+1}break;
   case 'repair':r.wear=0;break;
   case 'prop':if(S.stone&&c.crack){S.stone--;c.crack=0;c.prop=true}break;
   case 'clear':case 'bridge':{
    const b=this.cells[j.target];if(j.kind==='bridge'){if(!S.stone)break;S.stone--;b.bridge=true}
    b.rubble=false;b.prop=true;this.routeReset();this.effect(j.target,'dust');this.checkHazards();
    this.remember(d,j.kind==='bridge'?'Проложил мостки':'Разобрал завал');break
   }
   case 'road':c.rail=true;c.trips=0;break;
   case 'survey':c.survey=this.t+112;if(!c.prop)c.crack=1;break;
   case 'order':this.take(d,j.deal.k,j.deal.n,'trade',{deal:j.deal});break;
   case 'sell':{
    if(!d.cargo||j.deal.sold)break;
    const t=j.deal;t.sold=true;m.trade++;
    const count=t.pay+(this.activeRoom('dock')?1:0)+(this.stamps?1:0);
    if(this.stamps)this.stamps--;load(t.gift,count);this.use(this.activeRoom('dock'));
    if(!d.firstDeal){d.firstDeal=true;this.remember(d,'Первая сделка · '+items[t.k]+' за '+items[t.gift])}
    this.event('Обмен',d.name+' · '+items[t.k]+' × '+t.n+' → '+items[t.gift]+' × '+count,p,true);
    if(this.activeRoom('hall')&&this.t>=this.nextParty&&S.soup+S.food>this.alive.length*1.3){
     this.feast=this.t+20;this.nextParty=this.t+175;S.food>2?S.food-=3:S.soup=Math.max(0,S.soup-3);
     this.event('Пир у очага','Смена несёт угощение к столу. Проходчик остаётся на посту.',this.activeRoom('hall').p)
    }break
   }
   case 'feast':d.joy=this.t+30;d.sad=0;d.party=this.feast;d.hunger=Math.max(0,d.hunger-18);break;
   case 'visit':case 'teach':{
    d.lastVisit=this.t;d.sad=Math.max(0,d.sad-4);
    if(f&&!f.gone&&Y(f.p)===Y(d.p)&&Math.abs(f.p-d.p)<=3){
     f.joy=d.joy=this.t+8;f.sad=Math.max(0,f.sad-2);
     if(j.kind==='teach'){
      d.learn+=this.activeRoom('library')?2:1;this.use(this.activeRoom('library'));
      if(d.learn>=3){d.role=f.role;d.rank=1;m.learned++;this.remember(d,'Мой наставник · '+f.name);this.remember(f,'Обучение завершено · '+d.name);this.event('Новое ремесло',d.name+' · '+roles[d.role]+'. Наставник · '+f.name,p)}
     }else if(d.trait==='общительный')f.friend=d.id
    }break
   }
   case 'rescue':if(f.air&&this.adj(f.p).includes(p)){f.p=p;f.px=X(p);f.py=Y(p);f.motion=null;f.air=0;f.friend=d.id;d.friend=f.id;m.rescued++;d.joy=f.joy=this.t+15;this.remember(f,'Меня спасает '+d.name);this.remember(d,'Протянутая верёвка · '+f.name);c.memorial=d.name;this.event('Верёвка',d.name+' бросает верёвку. '+f.name+' снова на суше!',p,true)}break
  }
  if(d.cargo&&!this.deliver(d))this.drop(d)
 }
 remove(d,reason,retire=false){
  this.cancel(d);d.gone=reason;d.air=0;
  if(retire)this.generation++;else this.metrics.deaths++;
  this.event(retire?'Смена поколений':'Утрата',d.name+' · '+reason,d.p,true);
  this.past.push({id:d.id,name:d.name,reason,story:d.story,stats:d.stats,t:this.t});if(this.past.length>20)this.past.shift();
  const kin=this.alive.filter(o=>o.friend===d.id||o.mentor===d.id);
  for(const f of kin){
   f.sad+=retire?1:6;
   if(f.friend===d.id)f.friend=this.companion(f)?.id??-1;
   this.remember(f,(retire?'Проводы · ':'В памяти · ')+d.name)
  }
  const heir=kin.filter(f=>f.mentor===d.id&&f.role===d.role).sort((a,b)=>b.done-a.done)[0];
  if(heir){
   heir.rank=Math.min(3,Math.max(d.rank,heir.rank)+1);
   this.remember(heir,'Инструмент в наследство · '+d.name);
   this.event('Наследство',heir.name+' принимает инструмент наставника · '+d.name,heir.p)
  }
 }
 walkEdge(d,q,phase,end,pace,stride,vertical,urgent){
  d.riding=false;d.stairs=vertical;
  d.active=vertical?'climb':urgent?'run':d.cargo?(d.cargo.k==='food'?'carryFood':d.cargo.k==='fuel'?'carryFuel':'carryOre'):'walk';
  if(!vertical)d.face=Math.sign(q-d.p);
  d.motion={q,from:d.p,phase,end};
  d.pace+=stride;d.stats.road+=DT;
  if(d.pace>=pace){
   const c=this.cells[d.p];
   if(c.rail&&c.trips>70)c.rail=false;
   c.trips=(c.trips||0)+1;d.pace-=pace;d.p=q;d.job.progress=this.t;
   d.stairs=false
  }
 }
 // One uninterrupted second to pull onto a handhold. The rescue clock keeps running.
 reachSafety(d,previous){
  const q=this.adj(d.p).find(p=>this.safe(p)&&
   (p===d.p-W||Y(p)===Y(d.p)&&(this.cells[p].bridge||this.cells[p].ladder)));
  if(q===undefined)return;
  const phase=previous?.grip&&previous.q===q?previous.end:0;
  d.motion={from:d.p,q,grip:true,phase,end:phase+DT};
  if(d.motion.end<1)return;
  d.p=q;d.air=0;d.sos=null;
  this.remember(d,'Снова на суше');this.effect(q,'splash');
  this.event('Спасение',d.name+(this.cells[q].bridge?' выбирается на мостки.':' хватается за лестницу.'),q)
 }
 stepPerson(d,events,calls){
  if(d.gone||this.held?.d===d)return;
  const previous=d.motion;
  d.px=X(d.p);d.py=Y(d.p);d.motion=null;d.rest-=DT;
  d.hunger+=DT*(this.drought>this.t?1.32:1)*(d.active==='sleep'?.39:.80);
  d.energy=clamp(d.energy+DT*(d.active==='sleep'?1.5:this.night?-.68:-.43),0,100);
  const c=this.cells[d.p],r=this.at(d.p);
  d.active='idle';
  const chilly=this.season===3&&this.heat<=0&&!(r?.hot>this.t)&&c.heat<=this.t;
  d.cold=clamp(d.cold+DT*(chilly?1:-1),0,100);
  if(d.hunger>=98||d.cold>=65)d.health-=DT*(d.cold>=65?1.9:2.5);
  if(d.health<=0){this.remove(d,d.hunger>=98?'голод':'зимняя стужа');return}
  if(c.blaze&&d.job?.kind!=='flee'&&!(d.stun>this.t)){
   this.cancel(d);
   const exit=this.adj(d.p).find(q=>this.safe(q));
   if(exit!==undefined)this.job(d,'flee',exit,'Бежит от огня','Пожар',.5,{key:'flee'+d.id})
  }
  if(!this.safe(d.p)&&d.job?.kind!=='flee'){
   const drowning=c.wet>=6&&!c.bridge&&!c.rubble&&!c.blaze;
   if(!d.air){
    d.sos={p:d.p};
    const lost=drowning&&d.cargo;
    if(lost)d.cargo=null;
    this.cancel(d,'На помощь!');
    const why=c.blaze?' отрезан огнём':c.rubble?' под завалом':' в воде. Нужна верёвка!';
    this.event('Беда',d.name+why+(lost?' Потерян груз · '+items[lost.k]+' × '+lost.n:''),d.p);
    events?.push({kind:'distress',id:d.id,p:d.p})
   }
   d.air+=DT;d.stats.danger+=DT;d.active='wave';
   if(d.air>RESCUE_SECONDS)this.remove(d,c.blaze?'отрезан огнём':c.rubble?'под завалом':'вода отрезала путь к лестнице');
   else if(drowning&&c.wet===6&&!(d.stun>this.t))this.reachSafety(d,previous);
   return
  }
  if(d.air){d.air=0;d.sos=null;this.remember(d,'Снова на суше');this.effect(d.p,'splash')}
  if(d.stun>this.t){d.stats.rest+=DT;d.active='wave';d.thought='Оглушён · ещё '+Math.ceil(d.stun-this.t)+' с';return}
  let j=d.job;
  if(j&&!this.valid(d,j))this.cancel(d,'Условия изменились',true);
  if(d.job&&d.job.kind!=='flee'){
   j=d.job;
   if(d.hunger>=(j.kind==='sleep'?91:83)&&j.kind!=='eat'&&(this.stock.food||this.stock.soup)&&this.tree(d.p).dist[this.home]<1000)this.cancel(d,'Пора есть');
   else if((d.cold>47||d.energy<=1)&&!['rescue','eat','sleep','rebuild'].includes(j.kind))this.cancel(d,'Нужен отдых');
   else if(!d.cargo&&!['rescue','respond','axle','eat','douse'].includes(j.kind)&&(this.emergency||this.incident||this.trade?.fault||this.fires.length)&&this.respond(d)){
    d.pace=0;d.stairs=false;d.riding=false;d.rest=0
   }
  }
  if(!d.job&&d.rest<=0)this.choose(d);
  j=d.job;
  if(!j){d.idle+=DT;d.stats.wait+=DT;d.longest=Math.max(d.longest,d.idle);return}
  if(this.t-j.progress>15){d.errors++;this.metrics.stalled++;this.cancel(d,'Нужен обход',true);return}
  if(j.p!==d.p){
   const path=this.path(d.p,j.p);
   if(!path){
    this.cancel(d,'Проход закрыт',true);
    if(j.kind!=='rebuild')this.reconnect(d,j.p);
    return
   }
   const q=path[0],vertical=Y(q)!==Y(d.p);
   const urgent=['rescue','axle','respond','flee','douse'].includes(j.kind)||j.kind==='eat'&&d.hunger>85;
   const pace=walkPace(d,vertical,urgent,c.rail),stride=walkStep(c);
   // A straight run may continue into the next tile in the same tick.
   // Split the final approach to a turn or a workplace between remaining ticks.
   const straight=path[1]===q+(q-d.p);
   const phase=previous?.q===q&&previous.from===d.p&&!previous.ride?previous.end:
     previous?.q===d.p&&previous.end>1?previous.end-1:0;
   const frames=Math.max(1,Math.ceil((pace-d.pace)/stride));
   const end=straight&&pace>=stride?(d.pace+stride)/pace:
     d.pace+stride>=pace?1:phase+(1-phase)/frames;
   if(calls&&vertical&&X(q)===this.shaft){
    const aboard=d.riding&&previous?.ride&&previous.q===q&&previous.from===d.p;
    const through=previous?.ride&&previous.q===d.p&&q-d.p===d.p-previous.from;
    calls.push({d,q,job:j,path,urgent,phase,end,pace,stride,frames,floor:Y(d.p),aboard:!!aboard,through:!!through})
   }else this.walkEdge(d,q,phase,end,pace,stride,vertical,urgent);
   return
  }
  if(j.kind==='raise'&&!j.team.paid){
   if(!this.pay(j.team.cost)){this.cancel(d,'Ждёт материалы');return}
   j.team.paid=true
  }
  const site=this.at(d.p);
  const rate=['sleep','eat','feast','visit'].includes(j.kind)?1:
    site?.curse>this.t?.5:d.grace>this.t||site?.grace>this.t?1.6:1;
  // Optional per-frame events. Walking to a job or losing a claim is silent.
  if(events&&!j.done)events.push({begin:true,kind:j.kind,p:d.p,id:d.id});
  j.done+=DT*rate;j.progress=this.t;d.pace=0;
  if(j.target!=null&&X(j.target)!==X(d.p))d.face=Math.sign(X(j.target)-X(d.p));
  const a=j.kind;
  d.stats[a==='sleep'?'sleep':a==='eat'?'food':['feast','visit','teach'].includes(a)?'rest':'work']+=DT;
  d.active=a==='sleep'?'sleep':a==='eat'?'eat':['dig','mine','clear','stone','dismantle'].includes(a)?'mine':['build','raise','prop','repair','rebuild','bridge','smith','stamp','road','drain','respond','douse','axle','restore','replace','stopLeak','glass'].includes(a)?'hammer':['feast','teach','visit','rescue','survey','look'].includes(a)?'wave':'idle';
  if(j.room)j.room.last=this.t;
  if(j.team){
   // Each present worker contributes at their own speed, including boosts.
   if(j.kind==='axle')(j.team.hands??=new Set()).add(d.id);
   j.team.work=Math.min(j.team.need,j.team.work+DT*rate*j.team.need/j.need);
   if(j.plan)j.plan.progress=this.t;
  }
  if(j.team?j.team.work>=j.team.need:j.done>=j.need){
   const item=d.cargo?.k,floods=this.floods;
   this.complete(d,j);
   if(events){
    const p=j.kind==='raise'?this.shaft:j.kind==='build'?j.plan.p:j.target??d.p;
    if(this.floods>floods)events.push({kind:'breach',p});
    if(j.kind==='build'&&this.at(p)?.made!==this.t)return;
    if(j.kind==='sell'&&(!item||!j.deal.sold))return;
    events.push({kind:j.kind,p,id:d.id,item})
   }
  }
 }
 checkHazards(){this.hazards=this.cells.filter(c=>c.seen&&c.open&&!this.safe(c.p)&&(c.rubble||c.wet>=6)).map(c=>c.p)}
 // Wildlife uses its own seeded schedule. Watching an animal never advances the colony RNG.
 wildlifeStart(){
  this.cats=catKeys.map((name,id)=>{
   const p=id?this.shaft+4:this.cart;
   return {id,name,p,face:id?-1:1,friend:null,meetings:0,caught:0,turn:0,until:3+id*3,
    mood:id?'wash':'sit',note:id?'Умывается у ворот':'Караулит ящики',memory:'Пришла с первой экспедицией',
    prevX:X(p),prevY:Y(p),x:X(p),y:Y(p),nextPet:9+id*10,storyAt:0,nap:24+id*40}
  });
  this.visitNo=0;this.nextVisit=22+hash(this.seedKey+'glade')%21;this.visitor=null;
 }
 glade(events){
  const v=this.visitor;
  if(!v&&this.t>=this.nextVisit){
   const tracks=this.weather?.snow?['hare','hare','fox','deer']:this.weather?.rain?['deer','deer','hare','fox']:['deer','hare','fox'];
   const kind=tracks[this.roll('visitor'+this.visitNo++)%tracks.length];
   const name={deer:'Олениха с оленёнком',hare:'Заяц',fox:'Лиса'}[kind];
   const stay={deer:16,hare:10,fox:14}[kind]+(this.weather?6:0);
   this.visitor={kind,name,t:this.t,end:this.t+stay+20,stay,x:672,at:472+hash(this.seedKey+'stop'+this.visitNo)%53};
   this.nextVisit=this.t+123+hash(this.seedKey+'wild'+this.visitNo)%92;
   return
  }
  if(!v)return;
  if(this.t>=v.end){this.visitor=null;return}
  v.prev=v.x;
  const age=this.t-v.t;
  if(!v.met&&age>10&&age<10+v.stay){
   const cat=this.cats.find(c=>c.y===0&&Math.abs(c.x*16+8-v.x)<43&&c.mood!=='nap');
   if(cat){
    v.met=cat.name;this.startle(cat,events);
    const message={deer:'встретила оленёнка',fox:'прогнала лису от ворот',hare:'спугнула зайца на опушке'}[v.kind];
    cat.memory=message[0].toUpperCase()+message.slice(1)+' · день '+this.day;
    this.event('На опушке',cat.name+' '+message,cat.p);
    if(v.kind!=='deer'){v.fled=this.t;v.end=this.t+4}
   }
  }
  const walk=v.fled?(this.t-v.fled)/4:clamp(Math.max(10-age,age-10-v.stay)/10,0,1);
  v.x=v.at+(672-v.at)*walk*walk*(3-2*walk);
 }
 startle(c,events){
  c.alertAt=this.t;
  events?.push({kind:'startle',id:c.id,p:c.p})
 }
 catRest(c,mood,note,duration){
  Object.assign(c,{goal:null,mood,note,until:this.t+duration})
 }
 catWalk(c,p,mood,note){
  Object.assign(c,{goal:p,mood,note,until:0})
 }
 catChoice(c){
  const n=hash(this.seedKey+'paw'+c.id+'.'+(++c.turn)),tree=this.tree(c.p);
  const reach=p=>this.safe(p)&&tree.dist[p]<1000;
  const place=k=>(this.get(k)?.p??this.home)+(n%3)-1;
  if(this.t>=c.nap){
   const p=place('beds');
   if(reach(p)){this.catWalk(c,p,'bed','Ищет тёплую койку');return}
  }
  const pal=this.people.find(d=>!d.gone&&d.id===c.friend);
  const choice=n%9;
  if(choice<2&&pal&&reach(pal.p)&&!pal.air){
   this.catWalk(c,pal.p,'follow','Ищет друга · '+pal.name);return
  }
  if(choice===2){this.catRest(c,'wash','Умывается',5+n%5);return}
  const dest=[place('hall'),place('beds'),null,place('farm'),this.activeRoom('forge')?.p,this.gate,
   c.id?27+n%9:place('store'),c.id?place('hall'):place('store'),tree.q[n%tree.q.length]];
  const p=dest[choice];
  if(p==null||p===c.p||!reach(p)){this.catRest(c,'sit','Прислушивается к шорохам',3);return}
  this.catWalk(c,p,'walk',Y(p)===0?'Гуляет на свежем воздухе':'Обходит свои владения')
 }
 catStep(c,events){
  c.prevX=c.x;c.prevY=c.y;
  // Finish one physical edge before changing direction, even on a new alert.
  if(c.edge){
   const e=c.edge;
   if(!this.safe(e.to)){e.back=true}
   e.u=clamp(e.u+(e.back?-1:1)/e.ticks,0,1);
   c.x=X(c.p)+(X(e.to)-X(c.p))*e.u;c.y=Y(c.p)+(Y(e.to)-Y(c.p))*e.u;
   if(e.u>0&&e.u<1)return;
   if(!e.back)c.p=e.to;
   c.edge=null
  }
  if(!this.safe(c.p)){
   const exit=this.adj(c.p).find(p=>this.safe(p));
   if(exit==null){this.catRest(c,'sit','Затаилась и ждёт свободного прохода',1);return}
   this.catWalk(c,exit,'walk','Ищет сухое место')
  }else{
   const rats=this.incident?.kind==='rats'?this.incident:null;
   const hunting=c.mood==='hunt';
   if(hunting&&!rats)this.catRest(c,'wash','Приводит шерсть в порядок после охоты',6);
   if(rats&&this.knows({id:-1-c.id},rats)&&c.mood!=='nap'&&Y(c.p)>0&&this.t-rats.t>=2+c.id*2&&this.tree(c.p).dist[rats.p]<1000){
    if(!hunting){
     this.startle(c,events);this.catWalk(c,rats.p,'hunt','Услышала крыс в кладовой')
    }
    if(this.at(c.p)?.k==='store'){
     c.note='Ловит крыс';c.face=c.p<=rats.p?1:-1;
     if(!c.strike||c.strike<rats.t)c.strike=this.t+1;
     if(this.t>=c.strike){
      if(events)events.push({kind:'pounce',p:c.p});
      c.leap=this.t;c.strike=this.t+2.25;c.caught++;rats.left--;
      c.memory='Поймала крысу · день '+this.day;
      this.effect(c.p,'spark');
      if(!rats.left){this.endIncident(c.name+' поймала последнюю крысу');this.catRest(c,'wash','Вылизывает лапки после охоты',7)}
     }
     return
    }
   }else if(c.mood==='hunt')this.catRest(c,'sit','Потеряла след',1);
   const summoned=this.tale&&tale.cat(this,c,events);
   if(summoned&&c.goal==null)return;
   if(c.mood!=='hunt'&&!summoned){
    if(c.mood==='nap'&&this.t<c.until)return;
    const v=this.visitor;
    if(v&&c.id===1&&this.t-v.t<10+v.stay&&!v.met&&this.tree(c.p).dist[28]<30){
     this.catWalk(c,28,'watch','Крадётся к опушке')
    }
    if(v?.met===c.name&&c.y===0){
     c.face=1;this.catRest(c,'watch',v.fled?'Следит за бегством зверя':'Рассматривает оленёнка',2);return
    }
    if(c.mood==='watch'&&!v)this.catRest(c,'sit','Смотрит в сторону леса',2);
    if(this.t>=c.nextPet){
     const d=this.people.find(d=>!(d.stun>this.t)&&!d.gone&&this.held?.d!==d&&!d.air&&!d.riding&&!d.stairs&&
       d.p===c.p&&!d.motion&&!d.job?.incident&&d.job?.kind!=='rescue'&&!d.cargo&&!(d.petUntil>this.t));
     if(d){
      const friend=c.friend!==d.id,asleep=d.active==='sleep';
      if(friend&&(c.friend==null||!this.people.some(a=>a.id===c.friend&&!a.gone)||d.sad>3))c.friend=d.id;
      const note=asleep?'Свернулась рядом · '+d.name:'Мурлычет · '+d.name;
      if(events)events.push({kind:'pet',p:c.p});
      c.meetings++;c.nextPet=this.t+48+hash(catKeys[c.id]+c.meetings)%39;c.face=-1;
      this.catRest(c,asleep?'curl':'purr',note,asleep?6:3);
      c.memory=(asleep?'Согрела спящего гнома':'Получила ласку')+' · '+d.name;
      if(friend&&c.friend===d.id)this.remember(d,'Ко мне привязалась '+c.name);
      d.sad=Math.max(0,d.sad-1);d.petUntil=this.t+2;d.joy=Math.max(d.joy,this.t+8);
      d.petName=c.name;
      if(c.storyAt<=this.t){
       this.event(asleep?'Тёплый бок':'Кошачья дружба',asleep?d.name+' спит. '+c.name+' свернулась у ног.':d.name+' гладит кошку. '+c.name+' довольно мурлычет.',c.p);
       c.storyAt=this.t+205
      }
      return
     }
    }
    if(c.goal==null&&this.t<c.until)return;
   }
  }
  if(c.p===c.goal){
   if(c.mood==='bed'){
    c.nap=this.t+85+hash(catKeys[c.id]+c.turn)%60;this.catRest(c,'nap','Спит, свернувшись клубком',23+c.turn%15)
   }else this.catRest(c,'sit',c.y===0?'Греется у ворот':'Осматривается',3+c.turn%6);
   return
  }
  if(c.goal==null)this.catChoice(c);
  if(c.goal==null)return;
  const q=this.path(c.p,c.goal)?.[0];
  if(q==null||!this.safe(q)){this.catRest(c,'sit','Ищет другой путь',2);return}
  if(X(q)!==X(c.p))c.face=Math.sign(X(q)-X(c.p));
  const ticks=Y(q)!==Y(c.p)?4:c.mood==='hunt'||c.mood==='watch'?2:3;
  c.edge={to:q,ticks,u:0}
 }

 // A separate calendar keeps emergencies reproducible without perturbing the economy's RNG.
 incidentTick(events){
  if(!this.incident&&this.t>=this.nextIncident){
   const next=this.incidentNo;
   const types=['rats','fire','cable'];
   // Pick among actual exposed sites. The same mishap is less likely twice in a row.
   const last=this.incidents.at(-1),weights=types.map(kind=>{
    const room=this.activeRoom({rats:'store',fire:'forge',cable:'lift'}[kind]);
    if(!room||room.grace>this.t)return 0;
    let risk=0;
    if(kind==='rats')risk=Math.min(3,(this.stock.food+this.stock.soup)/6);
    if(kind==='fire'&&this.stock.fuel&&this.cells[room.p].wet<2)risk=.6+Number(room.hot>this.t)+Math.min(1,room.wear/15);
    if(kind==='cable'&&room.use&&!this.people.some(d=>d.riding))risk=.55+room.wear/9;
    return risk*(last?.kind===kind?.24:1)
   });
   const total=weights.reduce((a,b)=>a+b,0);
   if(!total){this.nextIncident=this.t+15;return}
   let draw=this.roll('risk'+next)/4294967296*total;
   const kind=types[weights.findIndex(w=>(draw-=w)<0)];
   const room={rats:'store',fire:'forge',cable:'lift'}[kind],r=this.get(room);
   const [title,why,task,sec]={
    rats:['Крысы в кладовой','Утаскивают еду. Нужны ловушки.','Расставляет ловушки',13],
    fire:['Пожар в кузнице','Горит уголь. Поможет вода.','Засыпает пламя песком',15],
    cable:['Обрыв троса','Подъёмник встал. Гномы идут по лестнице.','Сплетает новый трос',21]
   }[kind];
   const x={kind,room,title,why,task,sec,p:r.p,t:this.t,lost:0};
   if(kind==='rats')x.left=5;
   this.incidents.push(x);if(this.incidents.length>24){this.incidents.shift()}
   this.incidentNo++;
   this.incident=x;this.nextIncident=this.t+495+this.roll('clock'+this.incidentNo)%392;
   this.event(title,why,r.p,true);
   events?.push({kind,p:r.p});
   return
  }
  const x=this.incident;if(!x)return;
  const time=this.t-x.t,S=this.stock,r=this.get(x.room);
  if(x.kind==='fire'&&this.cells.slice(r.p-2,r.p+3).some(c=>c.wet>=2)){this.endIncident('Вода потушила огонь');return}
  if(x.kind==='rats'&&time%(x.left<=2?10:5)===0){
   const item=S.food?'food':'soup';
   if(S[item]){S[item]--;x.lost++;this.effect(x.p,'dust','−1');events?.push({kind:'gnaw',p:x.p})}
  }
  if(x.kind==='fire'&&time%6===0&&S.fuel){S.fuel--;x.lost++;this.effect(x.p,'steam','−1')}
  if(time>=48&&x.kind!=='cable'){
   if(x.kind==='fire'){r.curse=this.t+60;r.wear+=18}
   this.endIncident(x.kind==='rats'?'Стая ушла':'Огонь погас. Горн повреждён на минуту')
  }
 }
 endIncident(by){
  const x=this.incident;if(!x)return;
  x.by=by;x.end=this.t;
  this.event(x.title,by+(x.lost?' · потери '+x.lost+' ('+(x.kind==='rats'?'еда':'топливо')+')':''),x.p,true);
  this.incident=null;
  for(const d of this.alive)if(d.job?.incident===x)this.cancel(d)
 }
 divineHint(k,p,d){
  const a=k==='grace',c=this.cells[p],r=this.at(p),x=this.incident;
  if(!c||!c.open)return '';
  if(!d&&a&&this.tale&&tale.canWake(this.tale,p))return 'Разбудить Белоснежку';
  if(d)return d.name+(a?(d.air||!this.safe(p)?' · спасти и исцелить':' · лечение и работа ×1,6 на 60 с'):d.cargo?' · бросит ношу и замрёт на 10 с':' · оглушить на 10 с');
  if(r){
   if(a&&r.burning)return titles[r.k]+' · потушить и защитить на 60 с';
   if(x?.p===r.p&&(a||x.kind==='rats'))return a?'Отвести беду и защитить зал':'Прогнать крыс ударом молнии';
   return titles[r.k]+(a?' · защита и работа ×1,6 на 60 с':' · работа ×0,5 на 45 с')
  }
  if(c.blaze)return a?'Потушить пламя и защитить на 60 с':'';
  if(!Y(p)||c.ladder)return '';
  if(a)return c.rubble?'Расчистить и укрепить проход':c.wet?'Проложить мостки':'Укрепить свод';
  return c.rubble?'':'Обрушить проход'
 }
 divine(k,p,d=null){
  if(this.status!=='alive'||!this.divineHint(k,p,d)||d&&(!this.alive.includes(d)||d.p!==p))return false;
  const a=k==='grace',c=this.cells[p],r=this.at(p),x=this.incident;
  if(!d&&a&&this.tale&&tale.canWake(this.tale,p)){tale.wake(this,'grace');return true}
  let msg=this.divineHint(k,p,d);
  if(d){
   if(a){
    if(d.air||!this.safe(p)){
     const exit=this.cells.filter(e=>this.safe(e.p)&&this.tree(this.home).dist[e.p]<1000).sort((l,r)=>Math.abs(l.p-p)-Math.abs(r.p-p))[0];
     if(!exit)return false;
     this.cancel(d);d.p=exit.p;d.px=X(exit.p);d.py=Y(exit.p);d.air=0;d.sos=null;this.metrics.rescued++;
    }
    d.health=100;d.cold=0;d.sad=0;d.stun=0;d.grace=this.t+60;d.joy=this.t+24;
    this.remember(d,'Получил благословение');this.effect(d.p,'star')
   }else{
    this.cancel(d,'Оглушён молнией');d.grace=0;d.stun=this.t+10;d.sad+=2;
    this.remember(d,'Попал под молнию')
   }
  }else if(r){
   if(x?.p===r.p&&(a||x.kind==='rats'))this.endIncident(a?'Благодать спасла зал':'Молния разогнала крыс');
   if(a){
    r.grace=this.t+60;r.curse=0;r.wear=0;r.hot=r.grace;
    for(let i=r.p-2;i<=r.p+2;i++)this.quench(i);
    if(r.k==='farm'){delete r.dryUntil;r.moistUntil=r.grace}
   }else if(x?.kind!=='rats'||r.p!==x.p){r.curse=this.t+45;r.grace=0}
  }else{
   if(a)this.quench(p);
   c.guard=a?this.t+60:0;
   c.rubble=!a;c.prop=a;c.crack=0;
   if(a&&c.wet)c.bridge=true;
   if(!a)c.bridge=false;
   this.routeReset();this.checkHazards()
  }
  this.event(a?'Благодать':'Кара',msg,p);
  this.effect(p,k);
  return true
 }
 cycle(events){
  this.incidentTick(events);
  const S=this.stock,n=this.alive.length;
  if(this.t%DAY===0){
   if(this.t%SEASON===0)this.changeSeason();else this.dayWeather();
   if(!this.incident&&S.food+S.soup>=n){
    const trained=new Set(this.alive.filter(d=>d.role!==7&&d.mentor!=null).map(d=>d.mentor));
    const retire=this.alive.filter(d=>trained.has(d.id)&&d!==this.held?.d&&!d.air&&!d.riding&&!d.cargo&&
      this.t>=d.retireAt&&d.done>=24).sort((a,b)=>a.retireAt-b.retireAt)[0];
    if(retire)this.remove(retire,'передаёт мастерскую ученику и уходит на покой',true)
   }
   for(const d of this.alive)if(n>this.rooms.filter(r=>r.k==='beds'&&this.working(r)).length*7)d.sad=Math.min(d.sad+1,9)
  }
  if(this.drought>this.t&&this.tick%160===0&&S.food>0&&!this.rooms.some(r=>r.irrigation>this.t)){
   // During a dry spell fresh baskets spoil. Cooked portions and carried food are safe.
   S.food--;
   if(this.t%120===0)this.event('Припасы сохнут','В жару пропадают свежие грибы. Проведите воду к ферме.',this.home)
  }
  if(!this.plan)this.beginPlan();
  if(this.plan&&this.t-(this.plan.progress??this.plan.start)>170){
   const z=this.plan;
   this.event('Отложено',titles[z.k]+' · нужно найти другой подход',z.p);
   for(const [k,n] of Object.entries(z.delivered))if(n)this.drops.push({p:z.p,k,n,id:++this.serial});
   this.plan=null;this.nextPlan=this.t+9
  }
  for(const r of this.rooms){
   if(r.k==='farm'&&this.working(r)){
    const wet=r.irrigation>this.t||r.moistUntil>this.t||this.cells.slice(r.p-2,r.p+3).some(c=>c.wet>0)||this.cells.slice(r.p-6,r.p+6).some(c=>c.seen&&c.spring);
    if(this.drought>this.t&&this.tick%8===0)for(let p=r.p-2;p<=r.p+2;p++){const b=this.cells[p];if(b.wet&&!b.spring&&b.wet<6)b.wet--}
    const winter=this.season===3&&!this.activeRoom('garden');
    if(this.safe(r.p)&&r.dryUntil!==undefined&&r.dryUntil<=this.t)delete r.dryUntil;
    if(this.safe(r.p)&&!r.dryUntil){
     r.food=Math.min(7,r.food+.14*this.humidity*(r.grace>this.t?1.65:r.curse>this.t?.35:1)*(wet?1.75:this.drought>this.t?.008:1)*(winter?.54+.14*this.outlook:this.season===0&&this.outlook>0?1.18:1)*(1+Math.min(.5,(r.level-1)*.15)));
     if(winter===false&&this.season===3&&this.tick%40===0)this.use(this.activeRoom('garden'))
    }
   }
  }
  // The hearth covers the first four rooms. Each additional hall loses heat.
  const loss=.2*Math.max(0,this.rooms.length-4);
  this.heat=Math.max(0,this.heat-loss-(this.season===3?2-this.outlook*.75:this.season===2&&this.outlook<0?1.4:1));
  if(!this.heat&&S.fuel>0&&this.safe(this.home)&&this.safe(this.activeRoom('hall')?.p??this.home)){S.fuel--;this.heat=36}
  if(!this.heat&&this.season===3&&this.t%35===0)this.event('Стужа','Очаг погас. Спасите спальню жаром.',this.get('beds').p);
  for(const v of this.veins)if(!v.n&&v.regen&&v.regen<=this.t){
   v.n=6+3*this.int(3);v.max=v.n;v.regen=0;v.k=this.pick(['crystal','crystal','fuel',this.land.rich]);v.wall=true;this.effect(v.p,'star')
  }
  this.tradeTick(events);
  if(this.t===this.feast)for(const d of this.alive)if(d.party!==this.feast&&d.active!=='sleep'){d.sad+=2;if(d.sad>=5)this.remember(d,'Весь пир на посту')}
  if(this.t>=this.nextArrival&&!this.weather){
   if(n<Math.min(14,7+2*this.rooms.filter(r=>r.k==='beds'&&this.working(r)).length)&&S.food+S.soup>=n&&this.tree(this.gate).dist[this.home]<1000)this.arrive(this.gate);
   this.nextArrival=this.t+210+this.int(110)
  }
  if(this.t>=this.nextCollapse){
   const list=this.cells.filter(c=>c.p>80&&c.crack&&!c.prop&&!c.ladder&&c.open&&!this.at(c.p));
   if(list.length){
    const c=this.pick(list);c.rubble=true;c.crack=0;this.routeReset();this.checkHazards();
    events?.push({kind:'caveIn',p:c.p});
    this.event('Обвал','Камни перекрыли штрек. Расчистите завал с помощью «Прохода».',c.p,true)
   }
   this.nextCollapse=this.t+260+this.int(230)
  }
  this.alert=this.emergency?'Гном в беде · нужна помощь!':S.food+S.soup<n*.5?'Еда на исходе · нужна влага':this.drought>this.t?'Засуха · полейте грибницу':!this.heat&&this.season===3?'Стужа · согрейте очаг':'';
  if(this.t%10===0){
   this.people=this.people.filter(d=>!d.gone);
   for(const d of this.people)for(const [k,v] of d.avoid)if(v<this.t)d.avoid.delete(k);
   if(this.drops.length>30){
    const cache=new Map();
    for(const box of this.drops) {const k=box.p+':'+box.k;if(cache.has(k))cache.get(k).n+=box.n;else cache.set(k,box)}
    this.drops=[...cache.values()]
   }
  }
 }
 step(events){
  if(this.status!=='alive')return;
  this.claim();this.tick++;this.t=this.tick*DT;
  if(this.goldRush)this.updateGoldRush();
  this.liftPrev=this.liftPos;this.liftMoved=false;
  this.prevTurns=this.turns;
  this.spin+=clamp((this.wheel?1:0)-this.spin,-.17,.17);
  this.turns+=this.spin*DT/7.8;
  if(this.tick%2===0)this.water(events);
  if(this.fires.length)this.fireTick(events);
  if(this.tick%4===0){
   this.cycle(events);
   if(events){
    const sky=this.weather;
    if(sky?.flash===0)events.push({kind:'thunder',p:Math.floor(sky.x/16)})
   }
  }
  this.emergency=this.people.some(d=>d.air);
  this.notify(events);
  const calls=this.incident?.kind!=='cable'&&this.activeRoom('lift')?[]:null;
  for(const d of this.people)this.stepPerson(d,events,calls);
  if(calls?.length)serveLift(this,calls);else this.liftHold=null;
  if(this.tale)tale.step(this,events);
  this.glade(events);for(const cat of this.cats)this.catStep(cat,events);
  if(!this.people.some(d=>!d.gone)){
   this.status='ruins';this.event('Тишина','Последний очаг погас. '+(this.past.at(-1)?.reason||''),this.gate,true)
  }
  while(this.fx.length&&this.fx[0].t<this.t-1.6)this.fx.shift()
 }
 run(s){for(let i=0;i<Math.floor(s/DT)&&this.status==='alive';i++)this.step();return this}
 grab(obj){
  if(this.held||!obj||obj.gone)return false;
  if(this.people.includes(obj)){
   this.cancel(obj,'В ладони');this.held={d:obj,from:obj.p,air:obj.air,sos:obj.sos};obj.air=0;
   for(const d of this.alive)if(Math.abs(d.p-obj.p)<5)d.look=this.t+2
  }else if(this.drops.includes(obj)){
   this.drops.splice(this.drops.indexOf(obj),1);this.held={box:obj,from:obj.p}
  }else if(obj===this.cells[this.box]&&this.stock.food>0){
   this.stock.food--;this.held={box:{k:'food',n:1,id:++this.serial},from:this.box,fromStore:true};
  }else return false;
  return true
 }
 landing(p){
  if(!this.cells[p]?.open||this.cells[p].rubble||this.cells[p].blaze)return -1;
  // A resident can stand on a landing. Loose crates fall down an open shaft.
  while(!this.held?.d&&this.cells[p+W]?.ladder&&this.cells[p+W].open&&!this.cells[p+W].rubble&&X(p)!==this.shaft&&!this.cells[p].bridge&&!this.cells[p].wet)p+=W;
  return this.cells[p].blaze?-1:p
 }
 release(p,cancel=false){
  const h=this.held;if(!h)return false;const to=cancel?h.from:this.landing(p);if(to<0)return false;
  if(h.d){
   h.d.p=to;h.d.px=X(to);h.d.py=Y(to);h.d.rest=.25;h.d.thought='Снова на земле';
   if(!this.safe(to)&&h.air){
    h.d.air=h.air;h.d.sos=to===h.from?h.sos:{p:to};h.d.thought='На помощь!'
   }else h.d.sos=null;
   if(!cancel){if((h.air||!this.safe(h.from))&&this.safe(to)){this.metrics.rescued++;this.remember(h.d,'Ладонь вынесла из беды');this.cells[to].memorial='Ладонь · '+h.d.name}
    this.event('Ладонь',h.d.name+(this.safe(to)?' отряхивает шапку и оглядывается':' в воде!'),to)}
  }else if(cancel&&h.fromStore)this.stock.food++;
  else this.drops.push({...h.box,p:to});
  this.held=null;
  if(h.d&&!cancel&&to!==h.from&&this.safe(to))this.settle(h.d);
  this.effect(to,this.cells[to].wet?'splash':'dust');return true
 }
 sealSpring(c){
  // Keep standing water and any drain. Only the source and its initial surge stop.
  c.spring=c.natural=false;c.burst=0;c.sealed=true;
  if(c.stopLeakTask){
   for(const d of this.people)if(d.job?.team===c.stopLeakTask)this.cancel(d,'Работа закончена');
   delete c.stopLeakTask
  }
 }
 power(kind,p,line=[p]){
  const c=this.cells[p];
  if(!c||this.status!=='alive')return false;
  if(kind==='hand'&&this.tale?.stage==='apple'&&p===this.tale.apple){tale.wake(this,'hand');return true}
  if(kind==='wrath'||kind==='grace')return this.divine(kind,p);
  if(kind==='spring'){
   const action=this.waterPlan(p);
   if(action==='blocked')return false;
   this.wetDirty=true;
   if(action==='seal'){
    this.sealSpring(c);
    this.event('Ключ перекрыт','Приток остановлен. Вода ищет сток.',p)
   }else{
    c.spring=action==='open';c.sealed=false;
    // Water must work even when opened and closed during the same pause.
    if(c.spring&&this.incident?.kind==='fire'&&this.at(p)?.p===this.incident.p)this.endIncident('Вода потушила огонь');
    if(c.spring){c.heat=c.heatLevel=0;c.wet=Math.min(10,c.wet+2);this.quench(p);this.floods++;this.effect(p,'splash')}
    this.event('Вода',c.spring?'Родник открыт. Нажмите ещё раз, чтобы перекрыть воду.':'Приток остановлен. Вода ищет сток.',p)
   }
  }else if(kind==='heat'){
   if(!this.warm(p))return false;
  }else if(kind==='gold'){
   if(!this.changeVein(p))return false
  }else if(kind==='drain'){
   if(!this.toggleDrain(p))return false
  }else if(kind==='rift'){
   if(!this.cut(line))return false
  }else return false;
  this.routeReset();this.checkHazards();return true
 }
}
Object.assign(World.prototype,(typeof module!=='undefined'?require('./life.js'):settlement)({X,Y,W,cell,items,titles,tale}));
Object.assign(World.prototype,(typeof module!=='undefined'?require('./powers.js'):mountainPowers)({X,Y,W,stages,titles}));
return {World,seedCode,stages,thresholds,cell,X,Y,DAY,SEASON_DAYS,SEASON,DT,RESCUE_SECONDS,roles,traits,items,titles,purpose,seasons,hash,clamp}
})();
if(typeof module!=='undefined')module.exports=Mine;
