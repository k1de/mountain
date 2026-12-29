'use strict';
// State stays on the world, room or job. Undo copies all links with structuredClone.
function settlement({X,Y,W,cell,items,titles,tale}){
 const machines=new Set(['lift','mill','forge','shop']);
 const shared=new Set(['glass','dig','mine','rebuild','clear','bridge','drain','stopLeak','restore','dismantle','replace',
  'repair','road','prop','respond','douse','rescue','axle','harvest','smith','smelt','cook','stamp','survey','fuel','stone']);

 const kit={beds:'Кровати',farm:'Грибные полки',garden:'Грядки',store:'Стеллажи',forge:'Меха',hall:'Столы',
  library:'Книжные шкафы',shop:'Верстаки',lift:'Лебёдка',mill:'Передача',dock:'Торговые стойки'};
 const reach=6;
 return {
  equipment(r){return kit[r.k]},
  working(r){return !!r&&!r.damage&&!r.submerged&&!r.burning},
  submerged(r,floor){return this.cells[r.p].wet>=6||floor.reduce((sum,c)=>sum+c.wet,0)>=25},
  activeRoom(k){return this.rooms.find(r=>r.k===k&&this.working(r))},
  // The spectator sees the whole cross section. Residents only see opened passages and exposed mineral faces.
  discover(){
   const todo=[this.shaft],seen=new Set(todo);
   for(let i=0;i<todo.length;i++){
    const p=todo[i];this.cells[p].seen=true;
    for(const q of this.adj(p)){
     if(!this.cells[q].open||seen.has(q))continue;
     seen.add(q);todo.push(q)
    }
   }
   for(const v of this.veins)if(!v.known){
    const c=this.cells[v.p];
    if(c.seen||(!c.open&&this.adj(v.p).some(q=>Y(q)===Y(v.p)&&this.cells[q].seen)))v.known=true
   }
  },
  // Search one face at a time, never sort unexplored cells by what is behind them.
  explore(d,stone=false){
   const tree=this.tree(d.p);
   let from,target,best=Infinity;
   for(const q of tree.q){
    if(q<W)continue;
    for(const p of [q-1,q+1,...(X(q)===this.shaft&&q<5*W?[q+W]:[])]){
     if(!this.cells[p]||this.cells[p].open||Math.abs(X(p)-X(q))>1||this.reserved('dig'+p))continue;
     const cost=tree.dist[q]+(Y(p)>Y(q)?3:0)+this.roll('face'+p)%6;
     if(cost<best){best=cost;from=q;target=p}
    }
   }
   return from!=null&&this.job(d,'dig',from,stone?'Добывает камень':'Разведывает породу',
    stone?'Блоки для стройки':'Что за стеной, пока неизвестно',5.5,{key:'dig'+target,target,role:1})
  },
  // Only horizontal lines of sight and uninterrupted ladder shafts. An obstruction at the target is visible.
  sees(a,b){
   const dy=Math.abs(Y(a)-Y(b)),dx=Math.abs(X(a)-X(b));
   if((dy&&dx)||dy*3+dx>reach)return false;
   const move=Math.sign(b-a)*(dy?W:1);
   for(let p=a;p!==b;p+=move){
    const q=p+move,c=this.cells[q];
    if(dy&&!this.cells[Math.max(p,q)].ladder)return false;
    if(q!==b&&(!c.open||c.rubble||c.wet>=9))return false
   }
   return true
  },
  knows(d,problem){return problem?.heard?.has(d.id)},
  spread(problem,events){
   const called=problem.heard??=new Set(),p=problem.p;
   const available=this.people.filter(d=>!d.gone&&d!==this.held?.d&&!d.air&&!(d.stun>this.t));
   // Freeze the previous wave so a row of messengers cannot alert a distant floor in one tick.
   const tellers=available.filter(d=>called.has(d.id));
   for(const c of this.cats){
    if(c.mood==='nap')continue;
    const id=-1-c.id;
    if(called.has(id))tellers.push(c)
   }
   const via=o=>tellers.find(a=>this.sees(o.p,a.p));
   for(const o of [...available,...this.cats]){
    const cat=o.mood!=null,id=cat?-1-o.id:o.id;
    if(called.has(id)||o.mood==='nap')continue;
    const witness=(cat||o.active!=='sleep')&&this.sees(o.p,p);
    const messenger=!witness&&via(o);
    if(!witness&&!messenger)continue;
    called.add(id);
    o.shout=this.t+1.6;
    if(messenger)this.metrics.calls++;
    if(cat){
     this.startle(o,events);o.memory='Звала на помощь · день '+this.day;
     this.metrics.catCalls++
    }else if(messenger?.mood){
     this.metrics.catRelays++;this.remember(o,'На зов кошки · '+messenger.name)
    }
   }
  },
  notify(events){
   for(const f of this.fires)this.spread(f,events);
   if(this.incident)this.spread(this.incident,events);
   if(this.trade?.fault)this.spread(this.trade.fault,events);
   for(const f of this.people){
    if(f.air&&!f.gone){
     f.sos??={p:f.p};this.spread(f.sos,events)
    }else f.sos=null
   }
  },
  respond(d){
   if(d.hunger>=86||d.cold>=47||d.energy<=1)return false;
   const dist=this.tree(d.p).dist,friend=this.friend(d);
   for(const f of this.people){
    if(!f.air||f===d||!this.knows(d,f.sos))continue;
    const near=this.adj(f.p).filter(p=>this.safe(p)&&dist[p]<1000).sort((a,b)=>dist[a]-dist[b])[0];
    if(this.job(d,'rescue',near,'Несёт верёвку',f.name+' зовёт на помощь',5,
       {key:'rescue'+f.id,friend:f,target:f.p,site:f.sos,role:f===friend||d.trait==='смелый'?d.role:4}))return true
   }
   if(this.fires.length&&this.fightFire(d))return true;
   const x=this.incident;
   if(x&&this.knows(d,x)&&this.job(d,'respond',this.close(d,x.p,2),x.task,x.title,x.sec,
     {room:this.at(x.p),key:'incident',incident:x,role:4,site:x,target:x.p}))return true;
   const t=this.trade,f=t?.fault;
   if(f&&this.knows(d,f)&&this.job(d,'axle',this.close(d,f.p,2),'Чинит ось','Помощь торговцам',26,
     {key:'axle',deal:t,site:f,target:f.p,role:4}))return true;
   return false
  },
  // A work order persists while workers rotate. Only actual work at the site adds progress.
  share(kind,p,key,more,dur){
   if(!shared.has(kind))return true;
   const owner=more.site||more.vein||more.room||this.cells[more.target??p];
   const field=kind+'Task';
   const task=owner[field]??={work:0,need:dur};
   const crew=this.people.filter(a=>a.job?.team===task).length;
   if(crew>=(kind==='axle'||kind==='respond'?3:2))return false;
   const tag=crew?key+'#'+crew:key;
   Object.assign(more,{team:task,assist:!!crew,taskOwner:owner,field,key:tag});
   return true
  },
  canPay(cost){
   return Object.entries(cost).every(([k,n])=>this.stock[k]>=n)
  },
  pay(cost){
   if(!this.canPay(cost))return false;
   for(const [k,n] of Object.entries(cost)){
    this.stock[k]-=n;
    if(k==='wood')this.metrics.woodUsed+=n
   }
   return true
  },
  upkeep(r){
   if(!r.damage)return null;
   if(r.damage==='ruined')return ['dismantle','Разбирает киркой',9,{stone:1}];
   const part=machines.has(r.k)&&r.k!=='forge'?'metal':'stone';
   return r.damage==='empty'?['replace','Собирает заново',16,{wood:2,[part]:2}]
      :['restore','Восстанавливает',8,{wood:1,[part]:1}]
  },
  maintenance(d){
   for(const r of this.rooms){
    if(r.submerged||r.burning||!r.damage)continue;
    const [kind,label,dur,cost]=this.upkeep(r);
    if(this.canPay(cost)&&this.job(d,kind,this.close(d,r.p,2),label+' · '+kit[r.k],titles[r.k],dur,
     {room:r,role:4,target:r.p,key:kind+r.p,cost}))return true
   }
   return false
  },
  finishKit(r,kind,d){
   const [label,state]=kind==='dismantle'?['Разобрано','empty']:kind==='restore'?['Отремонтировано',null]:['Установлено',null];
   r.damage=state;r.exposure=0;r.wear=0;
   this.metrics[kind]++;
   this.event(label,titles[r.k]+' · '+kit[r.k]+'. '+d.name+' завершает работу.',r.p,true)
  },
  // Balance each open horizontal run. Gravity takes priority. Each face can pass only two units per tick.
  water(events){
   const a=this.cells;let dirty=false,flow=false;
   for(const c of a){
    c.before=c.wet;c.flow=false;c.fall=0;
    if(c.open&&!c.rubble){
     if(c.burst&&c.wet<10){const n=Math.min(4,10-c.wet,c.burst);c.wet+=n;c.burst-=n;flow=true}
     if(c.spring&&c.wet<10&&(!c.natural||this.tick%4===0)){c.wet++;flow=true}
     if(c.blaze&&c.wet)this.quench(c.p);
     if(c.heat>this.t&&c.wet){c.wet--;c.heatLevel=0}
    }
    if(c.drain&&c.wet){c.wet--;flow=true;this.metrics.runoff++}
   }
   const shift=(from,to,n)=>{
    if(!n)return;
    from.wet-=n;to.wet+=n;to.flow=true;flow=true;
    if(to.blaze)this.quench(to.p)
   };
   for(let p=a.length-W-1;p>=0;p--){
    const c=a[p],b=a[p+W];
    if(c.wet&&b.open&&b.ladder&&!b.rubble&&!c.rubble){
     b.fall=Math.min(3,c.wet,10-b.wet);
     shift(c,b,b.fall)
    }
   }
   for(let start=0;start<a.length;){
    if(!a[start].open||a[start].rubble){start++;continue}
    let end=start,total=0;
    do{total+=a[end++].wet}while(end%W&&a[end].open&&!a[end].rubble);
    if(total&&end-start>1&&total<10*(end-start)){
     // Each boundary carries up to two units. Never jump across dry floor, rock or debris.
     const length=end-start,base=Math.floor(total/length),extra=total%length;
     let hi=0,lo=10,outlet=-1,inlet=-1;
     for(let i=start;i<end;i++){
      const c=a[i],below=a[i+W];
      hi=Math.max(hi,c.wet);lo=Math.min(lo,c.wet);
      if(c.wet===10&&(c.spring||c.burst||c.ladder&&c.flow))inlet=i;
      if(c.drain||below?.ladder&&!below.rubble&&below.wet<10)outlet=i
     }
     // A full inlet still pushes the last unit through a connected column of water.
     if(hi-lo===1&&inlet!==-1){
      let gap=-1;
      for(let i=start;i<end;i++)if(a[i].wet<10&&(gap<0||Math.abs(i-inlet)<Math.abs(gap-inlet)))gap=i;
      const dir=Math.sign(gap-inlet);
      for(let i=gap;i!==inlet;i-=dir)shift(a[i-dir],a[i],1)
     }else if(hi-lo>1||outlet!==-1&&extra){
      const offset=outlet<0?Math.floor((length-extra)/2):Math.max(0,Math.min(length-extra,outlet-start-Math.floor(extra/2)));
      let surplus=0;
      const flux=[];
      for(let j=0;j<length-1;j++){
       const i=start+j,h=a[i],b=a[i+1];
       surplus+=h.wet-base-Number(j>=offset&&j<offset+extra);
       // Calculate flux from one snapshot. Two outward flows may not spend the same water.
       const prev=flux[j-1]||0;
       flux[j]=surplus>0?Math.min(surplus,2,h.wet+Math.min(0,prev),10-b.wet):
        -Math.min(-surplus,2,b.wet,10-h.wet-Math.max(0,prev))
      }
      for(let j=0;j<flux.length;j++){
       const n=flux[j],i=start+j;
       if(n>0)shift(a[i],a[i+1],n);
       if(n<0)shift(a[i+1],a[i],-n)
      }
     }
    }
    start=end
   }
   const pump=this.activeRoom('cistern');
   for(const r of this.rooms){
    const floor=a.slice(r.p-2,r.p+3);
    const wet=floor.some(c=>c.wet);
    const spring=floor.some(c=>c.spring);
    if(!wet)r.soak=0;
    if(wet&&r.k==='farm'){
     r.moistUntil=this.t+65;
     r.soak=this.drought>this.t&&spring?(r.soak||0)+.5:0;
     if(r.soak>=20&&!(r.irrigation>this.t)){
      r.irrigation=this.drought;this.event('Полив','Грядки наполнились. Родник можно закрыть до конца засухи.',r.p)
     }
    }
    if(!wet||spring)r.wetSince=null;else r.wetSince??=this.t;
    // A grate drains a finite amount. It cannot cancel an active spring under the furniture.
    if(r.grate&&wet&&!spring&&this.tick%4===0){
     const n=pump?2:1;
     for(let i=0;i<n;i++){
      const c=floor.reduce((a,b)=>a.wet>b.wet?a:b);
      if(!c.wet)break;
      c.wet--;r.lastDrain=this.t;this.metrics.runoff++
     }
    }
    const depth=floor.reduce((n,c)=>n+c.wet,0)/5;
    r.submerged=this.submerged(r,floor);
    if(!kit[r.k]||r.damage==='empty'||r.damage==='ruined')continue;
    if(depth>=3&&!(r.grace>this.t)){
     r.exposure=(r.exposure||0)+.5*Math.min(1,depth/6);
     const state=r.exposure>=46?'ruined':r.exposure>=18?'broken':null;
     if(state&&r.damage!==state){
      r.damage=state;r.hot=0;r.food=0;this.metrics[state]++;
      delete r.restoreTask;
      const ruined=state==='ruined';
      this.event(ruined?'Сгнило':'Намокло',titles[r.k]+' · '+kit[r.k]+(ruined?' под замену.':' требуют ремонта.'),r.p,true);
      events?.push({kind:'damage',p:r.p});this.effect(r.p,'splash')
     }
    }else if(!r.damage)r.exposure=Math.max(0,(r.exposure||0)-1)
   }
   if(a.some(c=>(c.wet<6)!==(c.before<6)))dirty=true;
   if(dirty||this.wetDirty){this.routeReset();this.checkHazards();this.wetDirty=false}
   const store=this.activeRoom('store');
   const home=store?.p??this.cart;
   if(this.home!==home){
    this.cells[this.box].box=false;this.home=home;this.box=store?home+2:this.cart;this.cells[this.box].box=true
   }
   this.wheel=!!this.activeRoom('mill')&&(flow&&a.some(c=>c.seen&&c.flow)||a.some(c=>c.seen&&c.spring))
  },
  tradeTick(events){
   const S=this.stock,n=this.alive.length;
   if(!this.trade&&this.t>=this.due){
    if(this.tale&&tale.visitor(this,events))return;
    const trip=++this.metrics.trips,axle=this.roll('cart'+trip)%16;
    const target=this.reserve(n),balance=k=>(S[k]+(k==='food'?S.soup:0))/target[k];
    const raw=['stone','ore','crystal','gold'];
    if(this.roll('guild'+trip)%4===0&&S.tool>2)raw.push('tool');
    const k=raw.sort((a,b)=>balance(b)-balance(a))[0];
    const gift=S.wood<=2?'wood':balance('food')<.67?'food':balance('wood')<1?'wood':
      ['food','fuel','wood'].sort((a,b)=>balance(a)-balance(b))[0];
    const road=this.weather;
    const travel=14+(road?.snow?9:road?.rain?6:0)+(this.season===0&&this.outlook<0?6:0);
    const stay=this.season===1&&this.outlook>0?48:38;
    const pay=(this.penalty?1:3)+(this.season===2&&this.outlook>0?1:0);
    const stop=Math.max(2,this.shaft-(this.camp.level===4?8:6));
    const t=this.trade={trip,k,n:k==='stone'?4:k==='ore'?3:2,gift,pay,travel,arrive:this.t+travel,
     end:this.t+travel+stay,sold:false,stop,axle,stay};
    const delay=travel>14?' · задержка в пути из-за '+(road?.snow?'снега':road?.rain?'дождя':'распутицы'):'';
    this.event('Гонец','Караван заказывает '+items[k]+' × '+t.n+delay,this.gate)
   }
   const t=this.trade;
   if(!t)return;
   if(this.t===t.arrive-10&&t.axle===0){
    this.metrics.far++;
    this.event('Нет каравана','В горах сломалась ось. Купцы пропустят этот рейс.',0,true);
    events?.push({kind:'distant',p:0});
    this.trade=null;this.due=t.end+30;return
   }
   if(t.axle===1&&!t.fixed&&this.t>=t.arrive&&!t.fault){
    t.fault={p:t.stop,until:this.t+48};
    this.metrics.near++;
    this.event('Сломалась ось','У ворот нужна помощь. Если успеем, купцы останутся для обмена.',t.stop,true);
    events?.push({kind:'breakdown',p:t.stop})
   }
   if(t.fault){
    if(this.t>=t.fault.until){
     this.metrics.self++;
     this.event('Купцы справились сами','Ось починили. Времени на торговлю уже нет.',t.stop,true);
     events?.push({kind:'depart',p:t.stop});
     this.leave(t)
    }
    return
   }
   if(this.t>=t.arrive)t.arrived=true;
   if(this.t>=t.end){
    if(!t.sold){this.metrics.missed++;this.event('Караван ушёл','Заказ не доставлен. Следующая плата будет меньше.',this.gate)}
    this.penalty=!t.sold;this.leave(t)
   }
  },
  leave(t){
   this.departure={p:t.stop,t:this.t};
   this.trade=null;this.due=this.t+(this.land.id==='gold'?16:29)+this.int(36);
   for(const d of this.people)if(d.job?.deal===t)this.cancel(d,'Караван ушёл')
  }
 }
}
if(typeof module!=='undefined')module.exports=settlement;
