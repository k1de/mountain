'use strict';
// A survey is generated once. Only plain data goes into the world and undo snapshots.
function makeRanges({W,cell,X,Y}){
 const profiles=[
  {id:'iron',name:'Железный хребет',rich:'ore',poor:'gold',lakes:1,ruins:['ruin','vault'],air:.93},
  {id:'gold',name:'Золотые россыпи',rich:'gold',poor:'ore',lakes:1,ruins:['vault','tomb'],air:.88},
  {id:'moss',name:'Грибные террасы',rich:'fuel',poor:'crystal',lakes:1,ruins:['grove','grove'],air:1.13},
  {id:'water',name:'Подземные реки',rich:'crystal',poor:'fuel',lakes:2,ruins:['grove','geode'],air:1.05},
  {id:'quartz',name:'Сухие жеоды',rich:'crystal',poor:'ore',lakes:0,ruins:['geode','tomb'],air:.83}
 ];
 const minerals=['ore','fuel','gold','crystal'];
 function survey(w){
  const between=(a,b)=>a+w.int(b-a+1);
  const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=w.int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
  const region=w.pick(profiles);
  const land=w.land={id:region.id,name:region.name,rich:region.rich,poor:region.poor,
   lakes:region.lakes,fold:between(0,999),totals:{},spots:[]};
  w.humidity=region.air+.16*w.rand();
  w.shaft=between(12,22);w.gate=w.shaft-2;
  const shaft=w.shaft, cells=w.cells;
  const cut=(y,left,right)=>{for(let x=left;x<=right;x++)cells[cell(x,y)].open=true};
  // A 5-cell hall must never occupy the vertical spine, even below the current mine.
  for(let y=1;y<=5;y++){
   for(const side of [-1,1]){
    for(let i=0,offset=1+w.int(2);;i++,offset+=6){
     const x=side<0?shaft-offset-4:shaft+offset;
     if(x<1||x>W-6)break;
     land.spots.push({x,y,side,i})
    }
   }
  }
  // A single short ladder opens into the only inhabited room.
  const beds=w.pick(land.spots.filter(s=>s.i===0&&s.y===1));
  cut(1,Math.min(beds.x,shaft),Math.max(beds.x+4,shaft));
  cells[cell(shaft,1)].ladder=true;
  const b=w.room('beds',beds.x,1);
  w.cart=shaft-4;w.home=w.cart;w.box=w.cart;
  w.spawn=[shaft,shaft+1,w.cart+1,w.cart-1,w.gate,b.p+1,b.p-1];
  w.stock.food=between(7,11);
  w.stock.ore=between(0,3);w.stock.fuel=between(1,4);w.stock.stone=between(2,5);
  w.stock.wood=4+w.roll('timber')%3;
  if(region.id==='gold')w.stock.gold=between(0,2);
  if(region.id==='iron')w.stock.tool=between(0,1);
  if(region.id==='quartz')w.stock.crystal=between(0,2);
  w.due=region.id==='gold'?between(12,24):between(23,65);
  w.arch=[];
  // Leave one wall at each end. Reserve the central column for future descent.
  const chambers=[...Array(region.lakes).fill('lake'),...region.ruins];
  for(const type of shuffle(['grove','vault','ruin','tomb','geode'])){
   if(!chambers.includes(type)&&w.rand()<.72)chambers.push(type)
  }
  while(chambers.length<4)chambers.push(w.pick(['vault','ruin','geode']));
  for(const type of chambers){
   const spans=[];
   for(let y=type==='lake'?3:1;y<=5;y++){
    let left=0;
    for(let x=0;x<=W;x++){
     if(x!==W&&x!==shaft&&!cells[cell(x,y)].open)continue;
     if(x-left>=6)spans.push({left:left+1,right:x-2,y});
     left=x+1
    }
   }
   if(!spans.length)break;
   const {left,right,y}=w.pick(spans),width=between(4,Math.min(right-left+1,type==='lake'?11:8));
   const x=between(left,right-width+1);
   const wet=type==='lake'?5:type==='grove'?between(1,3):0;
   cut(y,x,x+width-1);w.arch.push({x,y,w:width,type,found:false});
   for(let j=x;j<x+width;j++)Object.assign(cells[cell(j,y)],{cave:type,wet});
   if(type==='lake')Object.assign(cells[cell(between(x+1,x+width-2),y)],{spring:true,natural:true})
  }
  w.wetDirty=true;
  const rock=shuffle(cells.filter(c=>!c.open&&X(c.p)!==shaft));
  const free=new Set(rock.map(c=>c.p));
  const place=(p,k,n)=>{
   free.delete(p);w.veins.push({p,k,n,max:n,wall:false,regen:0});
   land.totals[k]=(land.totals[k]||0)+n
  };
  // The rock beside the first room competes with the rest of the mountain.
  // Spacing and slope vary independently of the size of each deposit.
  for(const k of shuffle(minerals.slice())){
   const rich=region.rich===k,poor=region.poor===k;
   const minimum=k==='ore'||k==='fuel'?1:0;
   const count=rich?between(3,8):poor?between(minimum,2):between(1,4);
   const slope=between(-4,4),x0=between(1,W-2),y0=between(1,5),spread=between(3,16);
   const ranked=Array.from(free,p=>{
    const distance=Math.abs(X(p)-x0-slope*(Y(p)-y0))+Math.abs(Y(p)-y0)*2;
    return {p,cost:w.rand()*spread+distance*(w.rand()<.12?.2:1)}
   }).sort((a,b)=>a.cost-b.cost);
   for(const {p} of ranked.slice(0,count))place(p,k,3*between(1,rich?8:poor?3:6))
  }
  const pockets=Array.from(free).filter(p=>Y(p)>=3&&Math.abs(X(p)-shaft)>4);
  for(const p of pockets.slice(0,between(0,2)+2*region.lakes))cells[p].pressure=between(24,70);
 }


 // A settlement may run a second project before its forge. Those are built in stone.
 function priority(w){
  const has=k=>w.get(k),farms=w.rooms.filter(r=>r.k==='farm').length;
  const {id}=w.land,lakes=w.arch.filter(a=>a.type==='lake'&&a.found).length;
  const totals={ore:0,gold:0};
  for(const v of w.veins)if(v.known&&v.k in totals)totals[v.k]+=v.n;
  const S=w.stock,n=w.alive.length,c=Math.max(0,w.planCount-3);
  const food=S.food+S.soup,short=food<n*.75,wet=w.floods>0;
  const bids=[];
  const bid=(k,score,why)=>{
   if(k==='farm'||k==='beds'||!has(k))bids.push({k,score:score+w.rand()*2.5,why})
  };
  // Use the surface cart until a store exists. The first projects need no metal.
  if(!has('store'))bid('store',id==='gold'||id==='iron'?11:8,'Перенесём запасы из тележки под крышу');
  if(!has('hall'))bid('hall',S.fuel>=4?10:7,'Сварим горячую похлёбку вместо сухого пайка');
  if(!farms)bid('farm',food<=n?16:id==='moss'?12:9,'Вырастим грибы до конца дорожных припасов');
  if(bids.length)return bids.sort((a,b)=>b.score-a.score)[0];
  bid('forge',c>=2?55:4+c*2.8+Math.min(7,totals.ore/20)+(S.ore>=6?1:0),'Нужны слитки и кирки');
  if(farms<2||short&&farms<3)bid('farm',short?18:(id==='moss'?9:4)+Math.max(0,11-food),short?'Заканчивается еда':'Растим запас к зиме');
  if(wet||lakes)bid('cistern',wet?13:lakes===2?8+w.floods*.4:2,wet?'Шахты начало заливать':'Над ходами водоносный пласт');
  bid('dock',id==='gold'?7+(totals.gold||0)/30:w.metrics.missed>1?6:3,'Обменяем излишки на недостающие припасы');
  bid('lift',c>=5?17:Math.max(...w.rooms.map(r=>r.y))*2+(id==='quartz'?4:0),'Тяжело носить добычу по лестнице');
  if(has('forge'))bid('shop',id==='iron'?11:S.tool<2?7:4,'Кузнецу нужен верстак');
  if(lakes||w.cells.some(c=>c.seen&&c.spring))bid('mill',has('lift')?8:3,'Сила воды ускорит подъёмник');
  if(farms>=2||w.season>=2)bid('garden',w.season>=2?8:3,'Утеплим посадки перед зимой');
  if(c>=4)bid('library',4,'Ученики хотят перенять ремесло');
  if(w.metrics.deaths+w.generation>0)bid('shrine',3,'Сохраним имена старших');
  if(n>w.rooms.filter(r=>r.k==='beds').length*6)bid('beds',n>8?8:2,'Не хватает тёплых коек');
  return bids.sort((a,b)=>b.score-a.score)[0]
 }
 function site(w,k){
  const springs=w.cells.filter(c=>c.seen&&c.spring);
  let best,score=Infinity;
  for(const spot of w.land.spots){
   const {x,y,i}=spot,p=cell(x+2,y);
   const area=w.cells.slice(p-2,p+3);
   if(w.rooms.some(r=>r.y===y&&Math.abs(r.x-x)<5)||area.some(c=>c.seen&&(c.ladder||c.rubble||c.spring||c.wet>=6)))continue;
   const path=w.cells.slice(cell(Math.min(x,w.shaft),y),cell(Math.max(x+4,w.shaft)+1,y));
   let cost=path.filter(c=>!c.seen).length*.78+i*1.4+w.rand()*5;
   cost+=path.filter(c=>c.seen&&c.wet>=5).length*4;
   if(w.planCount<3)cost+=Math.max(0,y-2)*9+area.filter(c=>c.seen&&c.cave).length*2;
   if(k==='dock'||k==='store')cost+=y*5;
   else if(k==='beds')cost+=y*2;
   else if(k==='lift')cost+=i*5+Math.abs(y-3)*2;
   else if(k==='farm'&&area.some(c=>c.seen&&c.cave==='grove'))cost-=7;
   else if((k==='mill'||k==='cistern')&&springs.length)
    cost+=Math.min(...springs.map(c=>Math.abs(X(c.p)-x-2)+5*Math.abs(y-Y(c.p))))*.65;
   else if(k==='forge'||k==='shop')cost+=Math.abs(x+2-X(w.home))*.22;
   else if(y>=4&&w.planCount>4)cost-=5;
   if(cost<score){score=cost;best=spot}
  }
  return best
 }
 return {survey,priority,site}
}
if(typeof module!=='undefined')module.exports=makeRanges;
