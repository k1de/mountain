'use strict';
// The eighth bowl. Pixel figures drawn at the same scale as the miners.
// Nothing here advances the simulation or consumes its random stream.
const snowFace={
 colors:{k:'#190f2a',n:'#2b203e',m:'#4d4169',v:'#7571a3',h:'#ffe0b9',s:'#f7b386',j:'#ae4550',
  J:'#f47b73',q:'#ff8e86',W:'#ffffff',E:'#37566d',i:'#bfefeb',w:'#fffae8',l:'#fffff0'},
 calm:['    kkkkkk','  kknmvmmnkk',' knmvmnnnnnnk',' knlnnhhnhhnk','kniwnhhhhshhk',
  'knnisWkhhWkhk','knnnsEEhhEEhk','kmmnsqqhhJqqk',' knnkshjjhhk','     ksshhk'],
 happy:['    kkkkkk','  kknmvmmnkk',' knmvmnnnnnnk',' knlnnnhhhnnk','kniwnshhhhhhk',
  'knnishkhhhkhk','knnnskhkhkhkk','knnnsqqjhjqqk',' knnkshhjhhk','     ksshhk']
};
function paintSnow({w,ctx,t,alpha,night,F,rect,line,px,stamp,glow,cx,fl,visitorAnimal,hits}){
 const f=w.tale,age=Math.max(0,t-f.since),stage=f.stage;
 const x=Math.round(8+16*(f.px+(f.x-f.px)*alpha)),y=Math.round(fl(f.py+(f.y-f.py)*alpha));
 hits.owner=w;hits.x=x;hits.y=y;hits.apple=null;hits.elder=null;
 const glade=cx(f.clearing),round=Math.round,sin=Math.sin,unit=n=>Math.min(1,Math.max(0,n));
 const pal={k:'#190f2a',d:'#372145',m:'#543961',v:'#836495',j:'#c190bf',b:'#414682',c:'#4487b3',a:'#7dd7da',
  i:'#baf6ff',w:'#fffde8',s:'#f6aa73',h:'#ffdc9e',r:'#bd2945',o:'#ff5946',g:'#ffa534',l:'#ffe583',f:'#92d344',e:'#268070'};
 function twinkle(x,y,n,color=pal.w){
  const k=sin(n);
  if(k<.15)return;
  px(x,y,color);
  if(k>.76){line(x-1,y,x+1,y,color);line(x,y-2,x,y+2,color);glow(x,y,6,'149,229,255',.5)}
 }
 function bird(u,v,dir,phase,sit=false){
  ctx.save();ctx.translate(round(u),round(v));ctx.scale(dir,1);
  stamp(['    kk','   cick','  cawkg',' bcwwk','kccik',' kkk'],pal,-3,-5);
  const a=sit?1:round(sin(phase*13)*2);
  line(-1,-2,-4,-3+a,pal.b,2);line(-1,-2,-4,-4+a,pal.a);
  ctx.restore()
 }
 function apple(u,v){
  glow(u,v-4,17,'255,35,18',.6+.2*sin(t*4));
  stamp(['     k ff','     kfe','  kkkkkk',' krroorrk',' kowwoork',' kowoorrk',' kroorrk','  krrrdk','   kk kk'],pal,u-4,v-9);
  if(stage==='apple'&&age>8)rect(u+1,v-4,2,2,pal.k);
  twinkle(u-2,v-6,t*3);
 }
 function face(x,y,closed=false){
  const happy=t<f.smileUntil&&!closed;
  stamp(happy?snowFace.happy:snowFace.calm,snowFace.colors,x,y);
  if(!happy&&(closed||t%4.5<.12)){
   for(const i of [5,9]){
    rect(x+i,y+5,2,1,snowFace.colors.h);
    rect(x+i,y+6,2,1,pal.k)
   }
  }
 }
 function woman(u,v,dir,walk,act){
  const pace=sin(t*12),kneel=['garden','rest','pet','farm'].includes(act),reach=act==='cook'||act==='apple'||act==='farm';
  rect(u-6,v-1,12,2,'#160d2399');
  glow(u,v-10,23,'142,218,255',.24+night*.14);
  ctx.save();ctx.translate(round(u),round(v));ctx.scale(dir,1);
  for(const sign of [-1,1]){
   const a=sign*(walk?2+round(pace*2):2),b=walk&&sign*sin(t*12+1)>0?1:0;
   rect(a-1,-3-b,3,3,pal.k);rect(a,-2-b,2,1,pal.r)
  }
  ctx.translate(0,kneel?3:walk&&Math.abs(pace)>.65?-1:0);
  // Silver pine clasp, a linen apron, two teal skirts and a windblown scarf.
  stamp(['    kdddk','   kcwawck','   kawiwik','   kbwgwck','  kbaaaakk','  kcwiwwak',' kbcwiwwick',' kbcwiwwiak','kbaaiiiiaack','kbiwwwwwwiak',' kbbbccbbck','  kkkkkkkk'].slice(0,kneel?9:12),pal,-6,-14);
  const lift=walk?round(sin(t*11)):sin(t*4)>.4?1:0;
  line(-2,-13,-7,-12+lift,pal.r,2);line(-6,-12+lift,-9,-10+lift,pal.o);
  rect(-3,-14,7,2,pal.r);rect(1,-14,3,1,pal.o);px(2,-13,pal.l);
  const bow=kneel||act==='cook'||act==='apple'?1:0;
  for(let i=0;i<4;i++){
   const a=-5+round(sin(t*4-i*.7)),b=-14+i*2;
   rect(a,b,3,3,pal.k);px(a+1,b,pal.m);
   if(i===3)rect(a,b+2,3,1,pal.l)
  }
  face(bow-6,-22+bow,stage==='sleep');
  const hand=reach?-10+round(sin(t*5)):kneel?-6:-7;
  line(2,-11,reach?6:3,hand,pal.c,3);rect(reach?7:4,hand,2,2,pal.h);
  if(f.edge?.n===6){
   const reach=round(2*sin(t*9));
   for(const i of [-1,1]){
    line(i*3,-12,i*5,-13+i*reach,pal.c,2);
    rect(i*5,-14+i*reach,2,2,pal.h)
   }
  }
  if(act==='farm'){
   stamp(['   kkk','  k  k',' kaaaak  i',' kcaackia',' kbbbck','  kkkk'],pal,5,-11);
   for(let j=0;j<3;j++)px(13+j,-7+((t*10+j*3)%4),pal.i)
  }
  if(act==='cook'||act==='bowl'){
   line(7,hand,9,-4,pal.g);
   stamp(['ggllllllg',' krrrdrk','  kdddk','   kkk'],pal,4,-5);
   for(let j=0;j<3;j++)px(8+sin(t*3+j)*2,-6-(t*4+j*2)%7,pal.w)
  }
  ctx.restore()
 }
 function elder(u,dir,walk){
  const step=sin(t*9);
  rect(u-7,F-1,16,2,'#160d23aa');
  ctx.save();ctx.translate(round(u),F);ctx.scale(dir,1);
  for(const a of [-1,1])rect(a*(2+(walk?round(step*2):0)),-2,3,2,pal.k);
  ctx.translate(0,walk&&step>.2?-1:0);
  stamp(['       kkkk','     kkmmmvkk','    kmvvvvvmk','   kmmjmmmmdkk','  kdmmkkkddkk','  kdmkkksksk',' kdmmkkskhhsk',' kdmmkksksshhk',' kdmmdkkkhsk','kdmmvmmkkk','kdmmmdvvdk','kdmdmmddmk','kddmmmdmmk','kddmdmmddk','kddkdmmdmk','kdkddmmdddk','kdddmdddmmdk','kkkkkkkkkkk'],pal,-7,-19);
  const a=7+(walk?round(step):0);
  line(6,-13,a,-1,pal.d,2);line(7,-14,a+1,-1,'#a7704d');
  stamp([' kkk','kgdgk','gk  k','gk'],pal,5,-16);
  line(0,-10,5,-9,pal.v,2);rect(5,-9,2,2,pal.s);
  stamp(['  kkk',' k   k','kgggggk',' kdgddk','  kkkk'],pal,-3,-8);
  ctx.restore()
 }
 function asleep(u,v){
  stamp(['  kkkk',' kmbddkk      ak','kmkshshkkrriaiiia','kdshhhhkrwgiwwwwiack','kdkssskrcihhiiiiabcbk',' kkkdkbbbaaaaaaacccbk','  kkkkkkkkkkkkkkkkkk'],pal,u-11,v-7);
  const n=t%2.6;
  if(n<2)px(u-7+sin(t*2),v-5-n*3,pal.i)
 }
 function seated(u,v){
  stamp(['kkdkrrorrr','kddkwiawwak',' kdbwiihhakkk',' kkbcaiaaiiiwk','  kbciwwwwiiaak',' kbbbbccccccbbk'],pal,u-8,v-6);
  face(u-9,v-16,stage==='sleep')
 }
 function lantern(u,v,on){
  rect(u-2,v-4,5,6,pal.k);rect(u-3,v-4,7,1,on?pal.g:'#837293');rect(u-2,v+2,5,1,'#664156');
  rect(u-1,v-3,3,4,on?pal.o:pal.d);px(u,v-5,pal.l);
  if(on){glow(u,v,12,'255,142,40',.66+.14*sin(t*5+u));rect(u,v-2,1,3,pal.w)}
 }
 function bier(){
  const rise=stage==='vigil'||stage==='thaw'?1:unit((f.glassTask?.work||0)/24);
  const u=glade,v=F-round(rise*5),open=stage==='thaw'?unit(age/5):0;
  glow(u,v-4,30,'67,166,255',.26+.2*rise);
  if(rise){
   for(const i of [-1,1]){
    rect(u+i*10-2,v,5,F-v,pal.d);rect(u+i*10-1,v,2,F-v,pal.g)
   }
   rect(u-16,v-1,33,3,pal.b);rect(u-15,v,31,1,pal.a);
  }
  asleep(u,v);
  if(rise>.24){
   const h=round((rise-.24)*17);
   const top=v-h-round(open*9),glint=open>.1?pal.l:pal.i;
   for(let i=-14;i<=14;i++){
    const cut=Math.max(0,Math.abs(i)-8),k=top+Math.min(cut,h);
    rect(u+i,k,1,Math.max(1,h-cut),'#77e6ff47');px(u+i,k,glint);
    if(Math.abs(i)===14||Math.abs(i)===10)rect(u+i,k,1,Math.max(1,h-cut),'#bcffffb0')
   }
   line(u-7,top+2,u-11,top+6,glint);line(u+8,top+1,u+4,top+5,glint);
   rect(u-15,v-1,31,1,pal.i);
   for(const i of [-1,1])rect(u+i*15,v-3,2,5,pal.l);
   for(let i=0;i<4;i++)twinkle(u-11+8*i,top+(i%2?0:3),t*2+i*5)
  }
  if(rise===1){
   for(const d of w.people){
    if(d.job?.kind!=='watch'||d.gone)continue;
    const sign=d.p<f.clearing?1:-1;
    const dx=d.sx,dy=d.sy;
    if(!d.job.done){
     if(!d.stairs&&!d.riding)lantern(dx+d.face*6,dy-5,true);
     continue
    }
    const a=dx+sign*7,b=dy-7+round(sin(t*4));
    // The keepers' small offerings are visible even when the log is hidden.
    switch(d.id){
     case 0: for(let i=0;i<3;i++)twinkle(a+sign*i*4,b-6-i,t*4+i);break;
     case 1: for(let i=0;i<8;i++)px(a+sign*(t*9+i)%12,b-3+sin(t*3+i)*4,pal.i);break;
     case 2: lantern(a,b,true);twinkle(a,b-5,t*7);break;
     case 3: line(a,b,a,b-5,pal.f);rect(a-2,b-8,5,4,pal.o);px(a,b-7,pal.l);break;
     case 4: bird(a,b,sign,t,true);break;
     case 5: stamp(['glllllg',' kroork','  kdk'],pal,a-3,b);px(a,b-3-(t*4)%4,pal.w);break;
     case 6: stamp(['ggggggg','rdrdrdr','rrrrrrr','drrdrrd','g g g g'],pal,a-3,b);break;
     default: lantern(a,b,true)
    }
   }
   for(let i=-3;i<=3;i++){
    const a=u+i*8,b=F-34+Math.abs(i)*3;
    if(i<3)line(a,b,a+8,F-34+Math.abs(i+1)*3,'#765269');
    if(Math.abs(i)===3){rect(a-1,b,3,F-b,pal.d);rect(a,b,1,F-b,'#c48551')}
    line(a,b,a,b+4,pal.k);lantern(a,b+6,i+3<f.lamps.length)
   }
  }
  if(open)glow(u,v-2,18+open*23,'255,223,164',open*.57)
 }
 function orchard(){
  const a=t-f.bloom,k=unit((a-1)/11),u=glade+26;
  if(k<=0)return;
  const top=F-25*k;
  // A first flush even in winter, then a different canopy for each season.
  const season=a<45?0:w.season;
  const [shade,leaves,light]=[
   ['#9b486c','#f39594','#f9c2aa'],['#135351','#29945e','#69c868'],
   ['#8c3836','#e06032','#ffc157'],['#47587b','#85b6d6','#e2f6ff']
  ][season];
  glow(u,top,29,'236,119,152',.17+night*.12);
  for(let i=-1;i<=1;i++){
   const v=u+round(i*12*k);
   line(u-2,F-3,v-2,top,pal.k,4);line(u-1,F-3,v-1,top,'#95524f',2);
   for(let j=0;j<22*k;j++){
    const z=j*2.39+i,r=Math.sqrt(j/22)*k;
    const dx=v+round(Math.cos(z)*10*r),dy=round(top+(i?3:-3)+sin(z)*7*r+sin(t*2+j)*.5);
    rect(dx-3,dy-1,6,5,'#402645');rect(dx-3,dy-2,6,4,shade);
    rect(dx-2,dy-2,4,2,j%2?leaves:light);px(dx,dy-2,season===1?pal.f:pal.w)
   }
  }
  if(k===1){
   for(let i=0;i<7;i++){
    const p=(t*4+i*4)%26;
    if(season===2){
     const x=u+5*(i-3),y=top+(i*5)%9;
     rect(x,y,3,3,pal.r);px(x,y,pal.l)
    }else if(!season)px(u-17+(i*17)%33+sin(t*2+i)*3,top+p,'#ffb3af')
   }
   if(w.night)for(let i=-3;i<=3;i++)twinkle(u+i*5,top+5+Math.abs(i),t*2+i,pal.l)
  }
 }
 if(stage==='forest'){
  const a=(t%16)/16;
  bird(cx(w.shaft)+21+Math.sin(a*6.28)*13,F-32-Math.sin(a*3.14)*14,a<.5?-1:1,t);
  return
 }
 if(f.outcome)orchard();
 if(stage==='welcome'&&age>=4){
  const u=cx(w.shaft)+46;
  rect(u,F-7,54,3,pal.k);rect(u+1,F-7,52,1,'#e9984e');
  for(const a of [u+4,u+47])rect(a,F-4,3,4,'#743b36');
  for(let i=0;i<8;i++){
   const h=u+4+i*6;
   if(i===7&&age<6)continue;
   stamp(['lllll',' kdk'],pal,h-2,F-9);
   if(i===7){twinkle(h,F-12,t*3,pal.l);glow(h,F-9,11,'255,172,49',.58)}
  }
 }
 if(stage==='arrival'||stage==='welcome'){
  const retreat=stage==='welcome'&&age>4,dx=retreat?round((age-4)*32):0;
  visitorAnimal(x+22+dx,'hare',retreat?1:-1,true,t);
  visitorAnimal(x+44+dx,'fawn',retreat?1:-1,true,t+1);
  for(let i=0;i<3;i++)bird(x+dx+10+i*13,y-25-i*4+sin(t*4+i)*4,retreat?1:-1,t+i);
  for(let i=0;i<12;i++)twinkle(x+7+(i*29+round(t*9))%70,y-4-(i*7)%29,t*3+i*8,pal.l)
 }
 if(f.visit!=null){
  const elapsed=t-f.visit;
  const away=stage==='guest'?0:t-(f.visitEnd??f.since);
  if(stage==='guest'||away<12&&away>=0){
   const u=stage==='guest'?cx(31)+round(151*(1-unit(elapsed/12))):cx(31)+round(151*unit(away/12));
   hits.elder=u;elder(u,stage==='guest'?-1:1,elapsed<12||away>0)
  }
 }
 if(['sleep','vigil','thaw'].includes(stage)){
  if(stage==='sleep'&&age<.85){
   if(age<.4)woman(x,y,1,false,'rest');else seated(x,y)
  }else bier();
  if(age<7&&stage==='sleep')apple(glade+14+round(age*1.7),F-round(Math.max(0,3-age)*Math.abs(sin(age*5))));
  return
 }
 if(stage==='apple'){
  const u=cx(f.apple),lift=unit((age-45)/2);
  stamp([' kgggggggk',' kddmmmdk','  kdmmdk','  kddmdk','  kddmdk',' kddmdddk','kkkkkkkkkk'],pal,u-5,F-7);
  hits.apple=round(u-9*lift);apple(hits.apple,F-7-round(6*lift));
  if(age>40)for(let i=0;i<5;i++)twinkle(u-7+i*3,F-18-(i%2)*2,t*6+i,'#ff948a')
 }
 if(stage==='bloom'){
  const d=unit(age/6);
  for(let i=0;i<35;i++){
   const a=i*2.39,r=10+40*d;
   twinkle(x+r*Math.cos(a),y-13+r*.7*sin(a),t*4+i, i%2?pal.i:pal.l)
  }
  if(age<10)for(let i=0;i<4;i++)bird(x+(i%2?1:-1)*(12+i*4+age*2),y-12-age*3+sin(t*4+i)*3,i%2?1:-1,t+i);
  if(f.outcome==='grace'&&age<6){
   for(let i=-2;i<=2;i++){
    const a=unit(age/1.5)*unit((6-age)/3);
    line(x-19+i*4,F-54,x+i*4,F-1,'rgba(255,244,173,'+a*.23+')',3)
   }
  }
  if(f.outcome==='hand'&&age<2){
   const a=age/2;rect(x+5+a*20,y-12-10*sin(a*3.14)+a*10,2,2,pal.l)
  }
  if(age<2.8&&f.outcome!=='hand'){
   if(age<1.6)asleep(x,y);else seated(x,y);
   if(f.outcome==='lanterns'&&age>1.8)rect(x+round((age-1.8)*14),y-6+round((age-1.8)*4),3,2,pal.o);
   return
  }
 }
 woman(x,y,f.face,!!f.edge,f.task)
}
