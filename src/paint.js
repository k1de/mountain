'use strict';
const Paint=(()=>{
 const {X,Y,clamp,cell,DAY}=Mine;
 const TAU=Math.PI*2,F=90,STEP=46,fl=y=>F+STEP*y,cx=p=>X(p)*16+8,fy=p=>fl(Y(p)),round=Math.round;
 const make=(w=640,h=360)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
 const base=make(),sky=make(640,F),scenery=make(640,F),rock=make(),glows={};
 let ctx,t,w,night,scheme,oldKey,plain,hero,mouse,mode,liftY=0,wheelAngle=0;
 const rect=(x,y,b,h,color)=>{ctx.fillStyle=color;ctx.fillRect(round(x),round(y),round(b),round(h))};
 const px=(x,y,color)=>rect(x,y,1,1,color);
 const s=(id,x,y,offset=0,flip=false)=>Gora.draw(ctx,id,x,y,t*1000+offset,flip);
 function noise(x,y,z=0){let a=(Math.imul(x,119029)+Math.imul(y,737257)+z*761+w.key)|0;a=Math.imul(a^(a>>>13),0x51d7348d);a=Math.imul(a^(a>>>16),0x13573b31);return (a^(a>>>16))>>>0}
 function line(x1,y1,x2,y2,c,b=1){
  const n=Math.max(Math.abs(x2-x1),Math.abs(y2-y1),1);
  for(let i=0;i<=n;i++)rect(x1+i*(x2-x1)/n,y1+i*(y2-y1)/n,b,b,c)
 }
 function glow(x,y,r,color='255,142,38',a=.6){
  const k=color;
  if(!glows[k]){
   const g=make(96,96),d=g.getContext('2d'),v=d.createRadialGradient(48,48,0,48,48,48);
   for(const [u,i] of [[0,1],[.22,.65],[.5,.28],[.77,.08],[1,0]])v.addColorStop(u,'rgba('+color+','+i+')');
   d.fillStyle=v;d.fillRect(0,0,96,96);glows[k]=g
  }
  ctx.globalAlpha=a;ctx.globalCompositeOperation='lighter';ctx.drawImage(glows[k],round(x-r),round(y-r),r*2,r*2);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
 }
 function tint(a,b,f){
  let x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);
  return 'rgb('+[16,8,0].map(k=>round(((x>>k)&255)*(1-f)+((y>>k)&255)*f)).join(',')+')'
 }
 function snowPine(x,y,h,far,n){
  const pal=far?['#22436a','#24587b','#34769a','#76a6bb','#9cd1df']:region.leaves||['#0b2137','#0e3548','#166362','#228374','#9fdfdf'];
  let colors=pal.map((a,i)=>tint(a,['#0d1329','#102139','#173450','#285478','#7493b3'][i],n));
  rect(x-1,y-h,3,h,colors[0]);
  for(let j=7;j>=1;j--){
   const width=round((h*.07+j*h*.021)),b=y-h+round(j*h*.116);
   for(let k=-width;k<=width;k++){
    const q=noise(x+k,j),m=Math.floor(Math.abs(k)/width*h*.23)+(q%3);
    const y0=b+Math.floor(m*.45)-round(h*.05),span=Math.max(1,Math.floor(h*.24-m*.68));
    rect(x+k,y0,1,span,colors[0]);rect(x+k,y0-1,1,span*.7,colors[k<0?2:1]);
    if((q&7)>3||k<-2)rect(x+k,y0-2,1,2,colors[(q&3)===0?4:3])
   }
  }
  rect(x,y-h-2,1,6,colors[3])
 }
 const twilight=['#171f54','#293571','#4a5488','#796385','#e08a69'];
 const regions={
  iron:{sky:['#3173be','#468dd6','#63b9ef','#a5ddeb','#fbe5be'],stone:'#8c3d30',rock:'#311d32',peaks:49},
  gold:{sky:['#664c91','#ad6380','#eb8b64','#ffbd6d','#fff4ba'],stone:'#c17530',rock:'#402240',peaks:76,leaves:['#352740','#823533','#b54b25','#e48127','#ffcf59']},
  moss:{sky:['#187993','#369b9d','#65c1ae','#a7dfbb','#f8f2bf'],stone:'#4a8761',rock:'#0e3334',peaks:82,leaves:['#152b36','#184d41','#34733e','#6fa948','#cbdd65']},
  water:{sky:['#324b89','#4777ac','#74a6c2','#afd5d6','#f3efe0'],stone:'#416790',rock:'#112950',peaks:53},
  quartz:{sky:['#493f9e','#7461bf','#b391d8','#f1b3d3','#ffe8d9'],stone:'#895895',rock:'#281347',peaks:30,leaves:['#171a36','#29295a','#494278','#7960a3','#e5b3e5']}
 };
 let region;
 function skyColors(){
  const n=night;const pc=(a,b)=>tint(a,b,n);
  const c=region.sky.map((a,i)=>pc(a,twilight[i]));
  rect(0,0,640,21,c[0]);
  for(let j=0;j<5;j++)rect(0,j*15+11,640,18,c[j]);
  const m=1-clamp(Math.abs((w.t%DAY)/DAY-.65)*8,0,1);
  if(m)rect(0,15,640,77,'rgba(255,123,95,'+(.35*m)+')');
  for(let i=0;i<100;i++){const a=noise(i,5);if(n>.32)rect(a%640,25+a%56,1,1,pc('#80caff','#b8e4ff'))}
 }
 function horizon(){
  const n=night,pc=(a,b)=>tint(a,b,n);
  // Broken ridgelines, with snow on one face and shadow on the other.
  for(let k=0;k<2;k++){
   let x0=-35;
   for(let j=0;x0<660;j++){
    const a=noise(j,k+72),x1=x0+region.peaks+a%62,peak=round((x1+x0)*.5),top=(k?58:39)+a%16;
    const dark=pc(k?'#45709b':'#6c92c3',k?'#202f55':'#394574'),lit=pc(k?'#7398b5':'#bcd6e7',k?'#394065':'#64618b');
    for(let x=x0;x<x1;x+=2){
     const u=Math.abs(x-peak)/(x1-peak),h=top+Math.floor((k?22:34)*u*.87+Math.sin(x*.31)*1.6+noise(x>>2,j)%4);
     rect(x,h,2,F-h,x>peak?dark:lit);
     const z=Math.max(0,round((1-1.6*u)*(k?5:12)+Math.sin(x*.5)*3));
     if(z>0)rect(x,h,2,z,x<peak?pc('#fff4df','#b3b1cf'):pc('#bce4f6','#727ca3'));
     if(x<=peak&&noise(x,j)%4===0)line(x,h+z,x-6,h+z+9,dark,2)
    }
    x0=x1
   }
  }
  for(let k=0;k<2;k++){
   const a=pc(k?'#244663':'#39648a',k?'#14213b':'#20325e');
   for(let x=0;x<640;x+=3){
    const y=round(80+5*k+Math.sin(x*.04+k)*4),b=noise(x,k)%10;
    rect(x,y,3,95-y,a);rect(x,y-b,1,b,a);rect(x-1,y-b/2,3,b,a)
   }
  }
  const gate=cx(w.shaft);
  for(let x=0;x<640;x+=13)if(Math.abs(x-gate)>105)snowPine(x,F-2,13+noise(x,1)%19,true,n);
  const gap=w.land.id==='quartz'?37:w.land.id==='moss'?18:25;
  for(let x=0;x<640;x+=gap){
   const u=x+noise(x,2)%12;
   if(Math.abs(u-gate)>96)snowPine(u,F-2,20+noise(x,3)%25,false,n)
  }
 }
 function roofs(x,y,b,h){
  for(let i=0;i<h;i++){
   const r=round((b*.5-2)*i/h)+2;
   rect(x-r-1,y-h+i,2*r+3,2,'#192038');
   rect(x-r,y-h+i,2*r,1,(i%4===0?'#69324a':'#ab3e37'));
   rect(x-r,y-h+i,r,1,i%4===0?'#b94836':'#e26f3c');
   if(i%4===2)for(let k=-r+3;k<r;k+=5)px(x+k,y-h+i,'#ffb853');
   rect(x-r-1,y-h+i,3,1,'#ffcf68');
  }
  rect(x-b/2,y,b+1,3,'#201833');rect(x-b/2,y,b+1,1,'#612d33')
 }
 function windowAt(x,y){
  rect(x-1,y-1,6,8,'#251935');rect(x,y,4,6,'#ef7937');rect(x,y,3,4,'#ffde82');rect(x-1,y+2,6,1,'#773d2d');rect(x-1,y+6,6,1,'#da8753')
 }
 function lodge(x,y,b,h){
  rect(x-b/2-2,y-h,b+4,h,'#201b32');rect(x-b/2,y-h,b,h,'#95553b');
  for(let i=0;i<h;i+=4)rect(x-b/2,y-h+i,b,1,'#6a322d');
  for(let k=-b/2;k<b/2;k+=8){rect(x+k,y-h,2,h,'#46252c');if(k+6<=b/2)windowAt(x+k+3,y-h+4)}
  rect(x+b/4,y-h-11,4,8,'#463042');rect(x+b/4-1,y-h-12,6,2,'#1b2138');
  roofs(x,y-h,b+9,11)
 }
 // The entrance stands on the shaft. Its size, silhouette and materials change at each stage.
 function canvasTent(k){
  // Amber canvas stretched over a ridgeline. Keep the entrance aligned with the shaft.
  for(const d of [-1,1]){
   line(k+d*4,F-21,k+d*29,F-2,'#674035');
   rect(k+29*d-1,F-5,2,5,'#402638')
  }
  for(let i=0;i<24;i++){
   const r=Math.floor(i*.68)+1,y=F-24+i,x=k-r;
   rect(x-10,y,2*r+12,1,'#291c30');
   rect(x-9,y,9,1,i%8===7?'#b5392d':'#cc4b29');
   rect(x,y,r+1,1,'#ffb34e');rect(x+1,y,1,1,'#ffe9a1');
   rect(k+1,y,r,1,'#ef7131');rect(k+r,y,1,1,'#ffbc51');
   if(i>=7){
    const q=Math.floor((i-7)*.47);
    rect(k-q-2,y,2*q+5,1,'#ffe193');rect(k-q,y,2*q+1,1,'#311a30');
    if(i>10)rect(k+q+1,y,1,1,'#bd3c29')
   }
  }
  rect(k-9,F-25,12,2,'#ffe18a');
  rect(k-1,F-33,2,11,'#472838');rect(k,F-32,9,5,'#ae2441');
  rect(k,F-32,8,1,'#ff9742');rect(k+4,F-31,2,2,'#ffda78');
  rect(k-25,F-2,16,2,'#8e3b2b');rect(k+8,F-2,10,2,'#932e2c');
  s('barrel',k+30,F-16)
 }
 // All three fortified stages retain the same gate, beams and pair of watchtowers.
 const forts=[
  {offset:22,r:5,wall:18,cap:9,stone:0,gate:23,roof:10},
  {offset:28,r:7,wall:25,cap:12,stone:12,gate:25,roof:11},
  {offset:39,r:10,wall:33,cap:16,stone:32,gate:28,roof:13}
 ];
 function gatehouse(k,level){
  const {offset,r,wall,cap,stone,gate,roof}=forts[level-2],final=level===4;
  const span=offset-r+1;
  if(final){
   for(let x=k-128;x<k+124;x+=11){rect(x,F-6,2,6,'#452d32');rect(x,F-4,11,1,'#c18343')}
   lodge(k-78,F,30,13);lodge(k+82,F,38,16)
  }
  for(const side of [-1,1]){
   const x=k+side*offset;
   if(!final)for(let j=0;j<2;j++){
    const u=x+side*(r+2+4*j),h=14-j*2;
    rect(u-2,F-h,5,h,'#201e32');rect(u-1,F-h,3,h,'#ac5430');
    rect(u,F-h-2,1,h,'#f3a552')
   }
   rect(x-r-1,F-wall-1,r*2+2,wall+1,'#17192e');
   rect(x-r,F-wall,r*2,wall,'#965035');
   for(let j=0;j<wall;j+=4)rect(x-r,F-wall+j,2*r,1,'#60302c');
   rect(x-r,F-wall,2,wall,'#e69a4c');
   for(let j=0;j<stone;j+=4){
    rect(x-r,F-j-4,2*r,4,j%8?'#63516a':'#79647a');
    rect(x-r,F-j-4,3,4,'#a9837d');
    for(let i=3+(j%8);i<2*r;i+=8)rect(x-r+i,F-j-4,1,4,'#46334a')
   }
   if(stone&&!final){rect(x-r-1,F-stone-1,2*r+2,2,'#432537');rect(x-r,F-stone-1,2*r,1,'#ea9a54')}
   windowAt(x-2,F-wall+4);
   if(final)windowAt(x-2,F-14);
   roofs(x,F-wall,2*r+6,cap);
   if(final){
    rect(x,F-56,1,8,'#40293a');rect(x,F-56,2,2,'#ffcc6d');
    const pole=k+side*56;
    rect(pole,F-29,2,29,'#53302e');rect(pole-1,F-30,4,2,'#ffb843')
   }
  }
  rect(k-span,F-gate-1,2*span+1,gate+1,'#281d32');
  for(let i=-span+1;i<span;i+=5){
   rect(k+i,F-gate+1,4,gate-1,i<0?'#9b5b39':'#744049');
   rect(k+i,F-gate+5,4,2,'#523340')
  }
  for(const side of [-1,1]){
   const x=k+side*(span-4);
   rect(x-1,F-gate,2,gate,'#512735');rect(x-1,F-gate,1,gate,'#e8974e');
   if(stone)for(let j=0;j<(final?5:3);j++){
    rect(x-3,F-4*j-4,6,3,'#937079');rect(x-3,F-4*j-4,2,3,'#c69476')
   }
   if(final)windowAt(x-2,F-gate+4)
  }
  roofs(k,F-gate,span*2+6,roof);
  const height=gate-6;
  for(let j=-10;j<=10;j++){
   const h=height-Math.floor(j*j*.061);
   rect(k+j,F-h-2,1,h+2,'#2b1c32');
   if(Math.abs(j)<9)rect(k+j,F-h+1,1,h-1,Math.abs(j)===8?'#d77635':'#402439')
  }
  for(let i=-3;i<=3;i++)rect(k+i,F-gate+1+Math.abs(i),1,7-2*Math.abs(i),'#ffd04e');
  rect(k-1,F-gate+2,3,4,'#ffffb0');
  if(final){
   for(let j=0;j<3;j++)rect(k-6+j*2,F-6-j*2,13-4*j,6+j*2,j===0?'#d75425':j===1?'#ff9b27':'#ffe072');
   rect(k-97,F-1,204,2,'#ce9e61')
  }
 }
 function scaffold(k,z){
  const span=[0,24,31,38,54][z.level],f=z.work/z.need;
  const h=10+Math.floor(f*5)*5;
  for(const dir of [-1,1]){
   const x=k+dir*span;
   for(const a of [x,x-dir*13]){
    rect(a-1,F-h,3,h,'#432537');rect(a,F-h,1,h,'#efa855')
   }
   for(let i=0;i<h;i+=10){
    line(x,F-i,x-dir*13,F-i-9,'#a76439',2);
    rect(Math.min(x,x-dir*13)-2,F-i-9,18,2,'#efaa56')
   }
  }
  if(plain||f<=0)return;
  rect(k-21,F-56,42,5,'#1b1429');rect(k-20,F-55,Math.floor(f*40),3,'#ffd472')
 }
 function castle(){
  rect(0,F-2,640,3,'#261e30');
  for(let x=0;x<640;x+=9){
   if(x<85||x>592||noise(x,3)%8>4)rect(x,F-3,10,2,'#407047');
   if(noise(x,3)%8>5)for(let i=0;i<7;i++)rect(x+i,F-4-noise(x,i)%3,1,3,'#abd965')
  }
  const k=cx(w.shaft);
  const level=w.camp.level;
  if(level===0){canvasTent(k);return}
  if(level===1){
   lodge(k,F,42,19);rect(k-7,F-16,14,16,'#2a192b');rect(k-6,F-16,12,2,'#de8739');
   s('barrel',k+29,F-16);return
  }
  gatehouse(k,level)
 }

 function terrain(){
  rect(0,F,640,360-F,'#191a33');
  const k=cx(w.shaft),fold=w.land.fold;
  const beds=[['#623844','#874635','#a55736','#bf6e40'],['#472e42','#573441','#653c46','#784147'],['#33273f','#3d2c49','#493449','#502f43'],['#232240','#282644','#302747','#392b4a'],['#191b34','#1e213d','#242441','#272447'],['#12162e','#161932','#1b1b38','#21203b']].map((row,i)=>row.map(c=>tint(c,i>1?region.rock:region.stone,i>1?.48:.35)));
  for(let i=0;i<6;i++)for(let x=0;x<640;x+=2){
    const y=F+(i?[0,12,53,92,155,202][i]+Math.round(Math.sin(x*.018+i*.5+fold)*(7+fold%9)+Math.sin(x*.043+fold)*4):0)+noise(x>>3,i)%6;
    rect(x,y,2,360-y,beds[i][1]);
    rect(x,y,2,noise(x,i)%6,beds[i][2])
  }
  for(let j=0;j<3900;j++){
   const k=noise(j,8),x=k%640,y=F+4+noise(j,4)%237,a=beds[y<F+13?0:y<F+49?1:y<F+97?2:y<F+155?3:y<F+200?4:5],r=1+(k>>10&7);
   rect(x,y,r,1,a[k%3]);if(j%4===0){
    rect(x+1,y-2,r-2,2,a[0]);rect(x+3,y-3,3,1,a[3]);px(x-1,y-1,a[2]);px(x+r,y+1,a[0])
   }
  }
  for(let i=0;i<76;i++){
   const x=noise(i,46)%656-8,y=F+6+noise(i,65)%220;
   for(let j=0;j<4;j++)rect(x+j*3,y+j*2,4,2,'#0d112344')
  }
  rect(0,F,640,4,'#352135');rect(0,F+2,640,2,'#ad633d');
  for(let x=0;x<640;x+=4){
   rect(x,F,4,2,x<k-94||x>=k+112?'#83aa4e':'#f1bc72');
   if(x<k-94||x>=k+112)rect(x,F+2,4,noise(x,0)%4,'#416345')
  }
 }
 function beam(x,y,b=4,h=31){
  rect(x-1,y-h,b+2,h,'#201626');rect(x,y-h,b,h,'#6e3c2b');rect(x,y-h,1,h,'#b37743');rect(x,y-4,b,3,'#392330');
  for(let i=0;i<2;i++){rect(x-1,y-3-i*(h-5),b+2,2,'#a05a34');px(x+1,y-3-i*(h-5),'#fbad57')}
 }
 const ceilings=new Uint8Array(240);
 function hollow(){
  ctx.drawImage(rock,0,0);
  for(const c of w.cells){
   if(!c.open||Y(c.p)===0)continue;
   const p=c.p,x=16*X(p),y=fy(p),r=w.at(p),l=X(p)>0&&w.cells[p-1],b=X(p)<39&&w.cells[p+1],a=noise(x,y);
   const v=r||l?.open&&w.at(l.p)||b?.open&&w.at(b.p);
   const h=v?34:29+a%6;
   ceilings[p]=h;
   const edge=Y(p)===1?'#92503e':Y(p)===2?'#683e4b':'#403559';
   rect(x,y-h-3,16,h+8,'#161329');rect(x,y-h,16,h,'#0c1023');
   if(!l?.open){rect(x-2,y-h+2,3,h-2,edge);rect(x,y-h,4,4,edge);rect(x,y-3,2,3,edge)}
   if(!b?.open){rect(x+13,y-h,3,3,edge);rect(x+15,y-h+2,3,h-2,edge);rect(x+13,y-2,2,2,edge)}
   for(let j=0;j<3;j++){
    const n=noise(x,j);
    rect(x+1+j*5,y-h-4,5,2+n%4,edge);
    rect(x+j*5,y,6,2+n%3,edge);rect(x+j*5,y,6,1,Y(p)>2?'#786084':'#b87859')
   }
   if(c.cave==='lake'||c.cave==='geode'||c.cave==='grove'){
    for(let j=0;j<4;j++){let i=x+j*4,z=y-h;const g=noise(i,y)%10;rect(i,z,4,3,'#212341');rect(i+1,z+2,2,g,'#1c2038');rect(i+2,z+2,1,g+2,'#262349')}
   }else if(!v&&a%5===1)s('stalactites',x,y-h);
   if(v&&!c.cave||r)for(let j=0;j<6;j++)for(let i=0;i<2;i++){
    const m=noise(i+x,j+y);
    rect(x+i*8+(j%2)*2,y-6-j*5,6,4,['#21192b','#1c1729','#231e31'][m%3]);
   }
   if(c.cave&&!r){const side=!l?.open?x:!b?.open?x+14:null;if(side!==null){for(let j=0;j<7;j++)rect(side-2+(noise(x,j)%4),y-h+4*j,4,4,j%3?'#24203c':'#31284c')}}
   if(a%4===1&&!r)for(let j=0;j<4;j++)rect(x+noise(x,j)%14,y-1-noise(j,y)%2,2,2,'#53425c')
  }
  for(const a of w.arch){
   const x=a.x*16,y=fl(a.y);
   if(a.type==='ruin'||a.type==='tomb'||a.type==='vault'){
    for(let j=0;j<a.w;j++){
     let u=x+16*j;
     rect(u,y-27,14,26,'#22203a');rect(u+2,y-21,11,22,'#17162a');rect(u+4,y-24,7,10,'#17162a');
     rect(u,y-27,14,1,'#494163');rect(u,y-18,3,18,'#3b3557');rect(u-1,y-21,5,3,'#474262');
     if(j===2||j===4)s('tablet',u+1,y-16)
    }
   }
  }
 }
 function tileLights(x,y,r=17){
  s('lamp',x-8,y-7,x*15);glow(x,y+3,r,'255,115,22',.48+.07*Math.sin(t*5+x));glow(x,y+3,6,'255,156,38',.43)
 }
 function geode(x,y,scale,kind){
  const pal=kind===1?['#46206f','#8c44e5','#d497ff','#fff1ff']:kind===2?['#742f44','#e66842','#ffbb40','#ffffa0']:['#0b435b','#057c9c','#21dbd0','#bbfff1'];
  const b=2+Math.floor(scale/5);
  for(let i=-b;i<=b;i++){
   const top=y-scale+Math.ceil(Math.abs(i)*1.6);
   rect(x+i,top,1,y-top,pal[i===0?2:i>0?0:1]);rect(x+i,top,1,1,pal[i<=0?3:2])
  }
  rect(x-b+1,y-Math.floor(scale*.5),1,Math.floor(scale*.36),pal[2]);
  glow(x,y-scale*.5,14,kind===1?'137,48,255':kind===2?'242,111,12':'0,200,192',.36)
 }
 function caves(){
  for(const a of w.arch){
   const x=a.x*16,y=fl(a.y),k=a.type;
   glow(x+a.w*8,y-14,35+3*a.w,k==='lake'?'0,84,184':k==='grove'?'3,113,88':k==='vault'?'238,96,44':'115,55,160',.28);
   for(let j=0;j<a.w;j++){
    const i=x+j*16,p=cell(a.x+j,a.y);
    if(w.at(p)||w.cells[p].ladder)continue;
    if(k==='grove'||k==='lake'){
     if(k==='lake'&&w.cells[p].spring){s('fall',i,y-32);s('fall',i,y-16);glow(i+8,y-12,18,'31,124,236',.4)}
     if(j%2===0){s('mushrooms',i,y-16,j*100);glow(i+7,y-6,14,'62,214,228',.4)}
     if(j===1||j===a.w-1)geode(i+5,y,11+j,0)
    }else if(k==='geode'||k==='tomb'){
     if(k==='geode'||j%3===0){geode(i+7,y,12+noise(i,7)%11,1);geode(i+13,y,8,1)}
     if(k==='tomb'&&j===3){s('relief',i,y-24);glow(i+8,y-12,19,'182,109,224',.46)}
    }else if(k==='vault'){
     if(j===2||j===3){s('crate',i,y-16);if(j===3)s('orePile',i,y-25)}
     if(j===1||j===5)tileLights(i+6,y-23,24)
    }else if(j===1||j===4)s('rubble',i,y-16);
    else if(j===3){s('pulley',i,y-25);glow(i+6,y-11,13,'71,172,251',.44)}
   }
  }
 }
 function ore(v){
  const p=v.p;if(w.at(p)||w.cells[p].ladder)return;
  const x=cx(p),y=fy(p),k=v.k,gem=k==='crystal',coal=k==='fuel',g=k==='gold';
  const rgb=gem?'154,61,250':coal?'70,131,240':g?'232,146,23':'211,67,13';
  if(!v.n){
   if(v.regen-t<25){glow(x,y-3,9,'149,57,211',.25);geode(x,y,round(5+(25-(v.regen-t))*.15),1)}
   return
  }
  if(w.cells[p].open){
   if(gem){geode(x-2,y,13,1);geode(x+4,y,8,1)}
   else s((g?'gold':coal?'coal':'ore')+'2',x-8,y-14)
  }else{
   const i=noise(x,y),dir=i%2?1:-1;
   glow(x,y-12,23,rgb,.19);
   const reach=v.n<12?1:2;
   for(let j=2-reach;j<=2+reach;j++){
    const m=noise(i,j),a=x-9+j*5,b=y-15+(j-2)*dir*(1+i%3)+m%7;
    // Small seams branch off a larger, irregular core.
    for(let n=0;n<3;n++){
     const v=noise(a+j,n),xx=a+v%10-5,yy=b+((v>>5)&15)-7;
     rect(xx,yy,2+v%2,2,'#19152c');px(xx,yy,gem?'#9654cb':coal?'#6d7397':g?'#dca927':'#b36741')
    }
    if(j===2||v.n>=18&&(j===1||j===3)){
     const u=b+(i%2===0?5:-5);
     rect(a-3,u-3,6,6,'#1c192b');rect(a-2,u-2,4,4,gem?'#914ddc':coal?'#475078':g?'#e49516':'#db6c44');
     rect(a-2,u-2,3,1,g?'#fff39d':gem?'#c793f8':coal?'#717da4':'#ffb161')
    }
    rect(a-3,b-2,7,6,'#1d182d');rect(a-2,b-3,4,7,'#19182c');
    rect(a-2,b-2,5,4,gem?'#8346d6':coal?'#394160':g?'#ef9b27':'#c96b46');
    rect(a-1,b-2,3,2,gem?'#d89cff':coal?'#7885a1':g?'#fff16a':'#ffaf65');px(a-1,b-2,'#fff6bb')
   }
  }
  if((w.tick+p)%17<3&&!coal)s('spark',x-7,y-21)
 }
 // Keep the rim on a fixed pixel grid. Only spokes, paddles and rivets rotate.
 function waterWheel(x,y,flow){
  const u=x+15.5,v=y+15.5;
  if(flow){
   rect(x+1,y+1,4,29,'#114986');
   rect(x+2,y+2,2,27,'#268ec2');
   for(let i=0;i<5;i++){
    const a=(i*5.4+t*25)%26;
    rect(x+1+(i%3),y+1+a,1,3,i%2?'#73dbed':'#4eafcd')
   }
  }
  for(let i=0;i<8;i++){
   const a=wheelAngle+i*TAU/8,dx=Math.cos(a),dy=Math.sin(a);
   line(u,v,u+dx*12,v+dy*12,'#321b24',2);
   line(u,v,u+dx*12,v+dy*12,dy<0?'#ab6338':'#88422e')
  }
  for(let j=2;j<30;j++)for(let i=2;i<30;i++){
   const d=(i-15.5)**2+(j-15.5)**2;
   if(d<97||d>186)continue;
   px(x+i,y+j,d<116||d>163?'#3c2025':i+j<30?'#dc8647':'#9e5031')
  }
  for(let i=0;i<8;i++){
   const a=wheelAngle+i*TAU/8,dx=Math.cos(a),dy=Math.sin(a);
   const ex=u+dx*14,ey=v+dy*14;
   line(ex-2*dy-.5,ey+2*dx-.5,ex+2*dy-.5,ey-2*dx-.5,'#402638',2);
   line(ex-2*dy,ey+2*dx,ex+2*dy,ey-2*dx,dx<-.6&&flow?'#52bcca':i%2?'#df9454':'#ac673d');
   px(u+12*dx,v+12*dy,i?'#ffd478':'#fffad1')
  }
  rect(x+12,y+13,8,6,'#492437');rect(x+13,y+12,6,8,'#492437');
  rect(x+14,y+14,4,4,'#c58754');rect(x+15,y+15,2,2,'#443440');
  if(flow)for(let i=0;i<8;i++){
   const a=(t*1.6+i*.29)%1;
   rect(x+i*1.1,y+29-8*a*(1-a),2,1,i%3?'#49adcd':'#acf7ff')
  }
 }
 function hall(r){
  const x=r.x*16,y=fl(r.y),k=r.k,active=t-r.last<8,sup=w.stock,heat=r.hot>t,fire=k==='forge';
  const occupied=active||heat||k==='hall'||k==='store';
  const frame=fire?'#8f4640':k==='farm'||k==='garden'?'#3a6254':'#764231';
  rect(x+1,y-32,78,32,'#140f21');rect(x+3,y-30,74,30,'#311e2c');
  for(let i=0;i<5;i++){
   const j=x+i*15+4;
   rect(j,y-27,12,25,'#1c1626');
   for(let h=0;h<5;h++)rect(j+1,y-26+h*5,10,3,h%2?'#271b29':'#2e1f2c');
   rect(j-2,y-30,2,30,frame);
   if(i%2!==1)windowAt(j+3,y-25);
  }
  rect(x,y-33,80,5,'#301921');rect(x,y-33,80,2,'#ac6540');rect(x,y-29,80,1,frame);
  rect(x,y,80,4,'#35202a');rect(x,y,80,1,'#e39752');rect(x,y+1,80,1,'#7c4836');
  for(let i=0;i<80;i+=8)rect(x+i,y,1,2,'#4e2f36');
  for(const off of [1,75]){beam(x+off,y,4,30);line(x+off+1,y-22,x+off+(off>6?-6:9),y-30,'#915030',2)}
  if(r.damage==='empty'){
   for(let i=0;i<4;i++){const u=x+13+15*i;rect(u,y-3,9,3,'#905539');rect(u+1,y-3,6,1,'#e1a15e')}
   const part=r.replaceTask;
   if(part)for(let i=0;i<part.work/part.need*5;i++)beam(x+9+14*i,y,3,14);
   return
  }
  if(occupied||fire)glow(x+39,y-16,45,fire?'255,65,6':'245,98,9',active?.32:.18);
  if(k==='hall'){
   s('table',x+8,y-16);s('table',x+36,y-16,500);s('barrel',x+60,y-16);
   if(w.heat>0){s('torch',x+58,y-24);glow(x+66,y-15,19,'255,120,14',.52)}
   if(w.feast>t){for(let i=0;i<9;i++){rect(x+10+7*i,y-26+(i%3),4,5,i%2?'#ee4242':'#ffb537');rect(x+11+7*i,y-21+(i%3),2,1,'#ffb537')}s('food',x+29,y-21)}
  }else if(k==='beds'){
   s('bunks',x+6,y-24);s('bunks',x+41,y-24);s('banner',x+31,y-32)
  }else if(k==='store'||k==='dock'){
   const n=clamp(Math.ceil((sup.food+sup.ore+sup.fuel)/13),1,7);
   for(let i=0;i<Math.min(n,6);i++)s(i===1?'food':i===2?'barrel':i===4?'fuel':'crate',x+6+16*(i%3),y-16-(i>2?12:0));
   if(k==='store'&&sup.food>0)s('crate',x+59,y-16);
   else if(k==='dock')s('fullCart',x+57,y-16);
  }else if(k==='forge'){
   if(active)s('forge',x+8,y-32);else s('kiln',x+8,y-32);
   s('bellows',x+35,y-16);s('anvil',x+52,y-16);if(r.stock)rect(x+56,y-11,7,3,'#ff8b38');
   if(active)glow(x+24,y-11,29,'254,76,15',.58+.1*Math.sin(t*7))
  }else if(k==='farm'||k==='garden'){
   for(let i=0;i<2;i++){
    const u=x+8+i*32;
    if((k==='garden'||r.food>i*4)&&!r.dryUntil){s('farm',u,y-24,i*220);glow(u+13,y-12,16,'92,190,65',.21)}
    else {rect(u,y-4,29,4,'#624439');s('sprout',u+6,y-15);s('sprout',u+16,y-15)}
   }
   if(k==='garden'){for(let i=0;i<5;i++)s('bush',x+4+12*i,y-15)}
  }else if(k==='mill'){
   waterWheel(x+6,y-32,w.wheel);
   s('tools',x+48,y-16);s('barrel',x+59,y-16)
  }else if(k==='lift'){
   s('pulley',x+54,y-30);s('rail',x+30,y-12);s('fullCart',x+33,y-16);s('tools',x+6,y-16);s('crate',x+18,y-16)
  }else if(k==='shop'){
   s('tools',x+9,y-16);s('tools',x+36,y-16);s('barrel',x+57,y-16);s('pulley',x+26,y-28)
  }else if(k==='library'){
   for(let i=0;i<3;i++){for(let j=0;j<7;j++)rect(x+9+3*j,y-21+i*7,2,5,['#c6673c','#e0b74d','#56a18c','#ac3f32'][j%4]);rect(x+8,y-16+7*i,23,2,'#6f402f')}
   s('table',x+39,y-16)
  }else if(k==='shrine'){for(let i=0;i<3;i++)s('relief',x+11+19*i,y-24)}
  else {s('pier',x+9,y-16);waterWheel(x+25,y-32,w.wheel&&active);s('barrel',x+59,y-16)}
  for(const a of [12,66]){
   if(occupied)tileLights(x+a,y-25,active?21:15);else s('lampOff',x+a-8,y-32)
  }
  if(!w.working(r)){
   rect(x+4,y-27,72,27,'rgba(24,22,44,.53)');
   if(r.damage){
    for(const u of [x+14,x+43,x+60]){
     line(u-4,y-13,u+5,y-3,'#432a29',3);line(u-4,y-14,u+5,y-4,'#c28249',2);
     if(r.damage==='ruined')line(u+5,y-14,u-4,y-4,'#fd8456',2)
    }
   }
  }
  if(r.grate){
   rect(x+35,y,10,3,'#151326');rect(x+35,y,10,1,t-r.lastDrain<.9?'#63d5ed':'#838093');
   for(let i=0;i<4;i++)rect(x+36+i*2,y+1,1,2,'#686075');
  }
  if(r.level>1)for(let i=0;i<Math.min(5,r.level-1);i++)rect(x+34+i*3,y-32,2,2,'#ffd957')
 }
 // Timber and wall details are behind minerals, furnishings, ladders and people.
 // Only the ceiling height is static. A brace can be built or burn between digs.
 function supports(){
  for(const c of w.cells){
   const p=c.p;
   if(!c.open||!Y(p)||c.ladder||c.rubble||w.at(p))continue;
   const x=cx(p),y=fy(p),h=ceilings[p],top=y-h;
   if(c.prop){
    beam(x-2,y,4,h);
    rect(x-8,top,16,3,'#392330');rect(x-8,top,16,1,'#bc7a43');
    for(const dir of [-1,1]){
     const u=x+(dir<0?-8:6),v=x+(dir<0?-3:1);
     line(u,top+2,v,top+7,'#6b392a',2);
     line(u,top+1,v,top+6,'#b5723f')
    }
    rect(x-3,top+7,6,2,'#55445b');rect(x-3,top+7,6,1,'#a5988c');px(x-1,top+7,'#fff0bb')
   }else if(!c.cave&&X(p)%4===1){
    beam(x-2,y,3,h);
    line(x-7,top,x-2,top+6,'#7e492e',2);line(x+2,top+6,x+6,top,'#7e492e',2)
   }
   if(c.crack&&!c.prop)s('crack1',x-8,y-31);
   if(c.rail&&!c.bridge)s('rail',x-8,y-11);
   if(c.survey>w.t&&!c.prop)rect(x-2,y-21,4,1,'#968373');
   // A rescue stays in the cell's history even if there is no free wall.
   if(c.memorial&&!c.prop&&!c.cave&&!c.crack&&!c.spring&&!(c.survey>w.t)&&!c.wet&&X(p)%4!==1&&!(X(p)<39&&w.cells[p+1].ladder)){
    rect(x-4,y-24,8,6,'#251a2c');rect(x-3,y-23,6,4,'#714032');
    rect(x-3,y-23,6,1,'#cf8547');rect(x-2,y-22,1,1,'#ffd181');
    rect(x+1,y-22,1,1,'#ffd181');rect(x-1,y-21,2,1,'#ffd181')
   }
  }
 }
 // Cache three complete tiles. A terminal flight reaches the floor.
 let flight;
 function ladderFlight(){
  if(!flight){
   const {w,h}=Gora.sprites.ladder;
   flight=make(w,Math.ceil(STEP/h)*h);
   const strip=flight.getContext('2d');
   for(let y=0;y<flight.height;y+=h)Gora.frame(strip,'ladder',0,y)
  }
  return flight
 }
 function connections(){
  for(const c of w.cells){
   if(!c.open||Y(c.p)===0)continue;
   const p=c.p,x=cx(p),y=fy(p);
   if(c.ladder){
    const strip=ladderFlight(),below=w.cells[p+40],top=y-STEP-1;
    // Skip one rung at the top. Keep the bottom rung only at the foot of the ladder.
    const skip=4,h=(below?.open&&below.ladder?STEP-2:strip.height)-skip;
    rect(x-7,top,15,STEP,'#120f21');
    ctx.drawImage(strip,0,skip,strip.width,h,x-8,top+skip,strip.width,h);
    if(X(p)===w.shaft){rect(x-10,y-STEP,2,STEP,'#633537');rect(x+8,y-STEP,2,STEP,'#633537');if(w.get('lift'))rect(x-6,y-STEP,1,STEP,'#8e7358')}
    if(c.prop)for(const edge of [x-8,x+6]){
     rect(edge,y-32,2,4,'#756680');rect(edge,y-32,2,1,'#c4b39b');px(edge,y-30,'#ffd181')
    }
    if(X(p)>0&&!w.cells[p-1].ladder&&!w.at(p-1))tileLights(x-11,y-26,15)
   }
  }
  if(w.get('lift')){
   const x=cx(w.shaft);
   if(liftY>F+18&&w.incident?.kind!=='cable'){
    rect(x,F-3,1,liftY-F-14,'#48313d');
    for(let i=liftY-21;i>=F;i-=6)rect(x,i,1,3,'#e1ab60')
   }
   s('lift',x-12,liftY-20)
  }
 }
 function build(){
  const z=w.plan;if(!z)return;
  const x=z.x*16,y=fl(z.y);
  for(let i=1;i<76;i+=6)rect(x+i,y-1,4,1,'#e4be84');
  for(const a of [2,76]){
   rect(x+a,y-27,1,26,'#d0a978');rect(x+a,y-27,6,4,'#d17936');
   if(z.materials){beam(x+a-1,y,2,28);line(x+a,y-1,x+41,y-23,'#895432')}
  }
  if(z.work){rect(x,y-25,80,3,'#af7647');for(let i=0;i<10*z.work/z.need;i++)rect(x+6+7*i,y-5,6,5,'#986c5f')}
  if(z.materials)for(let i=0;i<Math.min(4,z.materials);i++)s('crate',x+8+13*i,y-15);
  if(!plain)s('mark',x+32,y-27)
 }
 // The solver transfers whole units. A shallow ripple in a connected pool
 // should not lift a square column of water at the foot of the stairs.
 const waterPixels=new Uint8Array(240);
 function water(){
  const cells=w.cells;
  for(let i=0;i<cells.length;){
   const a=cells[i];
   waterPixels[i]=round(a.wet*2.7);
   if(!a.wet||a.rubble){i++;continue}
   let end=i+1,total=a.wet,lo=a.wet,hi=a.wet;
   while(end%40&&cells[end]?.wet&&!cells[end].rubble){
    const n=cells[end].wet;
    if((n>=6)!==(a.wet>=6))break;
    waterPixels[end++]=round(n*2.7);
    total+=n;lo=Math.min(lo,n);hi=Math.max(hi,n)
   }
   if(hi>lo&&hi-lo<=2)waterPixels.fill(round(2.7*total/(end-i)),i,end);
   i=end
  }
  for(const c of cells){
   const p=c.p,x=cx(p)-8,y=fy(p);
   const h=waterPixels[p],surface=y-h;
   if(c.fall&&c.ladder&&!c.rubble){
    // Horizontal flow through the foot of a ladder never creates a waterfall.
    // The stream starts under the upper landing and ends at the lower pool.
    const top=y-STEP+1;
    ctx.save();ctx.beginPath();ctx.rect(x,top,16,surface-top);ctx.clip();
    ctx.globalAlpha=.4+c.fall*.16;
    for(let i=top;i<surface;i+=16)s('fall',x,i);
    ctx.restore()
   }
   if(c.wet){
    ctx.globalAlpha=.74;rect(x,surface,16,h,'#0858a2');rect(x,surface,16,Math.min(5,h),'#038ec8');ctx.globalAlpha=1;
    rect(x,surface,16,1,'#41e4ff');rect(x+round((t*8+x)%8),surface,5,1,'#caf8ff');
   }
   if(c.bridge&&!c.rubble){
    if(c.ladder){
     // Keep a hatch over the rungs.
     for(const edge of [x,x+12]){
      rect(edge,y-3,4,4,'#693b29');rect(edge,y-3,4,1,'#ffc471');
      rect(edge+1,y-7,2,4,'#b77442')
     }
    }else{s('bridge',x,y-12);rect(x,y-2,16,2,'#ffc471')}
   }
   if(c.rubble){s('rubble',x,y-15);s('rubble',x,y-23)}
   if(c.drain){
    rect(x+1,y-1,14,5,'#08101f');
    for(let i=0;i<4;i++)rect(x+3+i*3,y,1,2,'#83adc7');
    rect(x+2,y+3,12,1,'#6ce5ff');
    if(!c.spring){
     const drop=y-12+Math.floor(t*11)%6;
     rect(x+7,drop,2,4,'#befdff');
     for(const i of [-1,1])line(x+7,drop+4,x+7+3*i,drop+1,'#7beeff')
    }
   }
   if(c.heat>w.t){
    const hot=c.heatLevel===2&&!w.sheltered(p);
    glow(x+8,y-5,hot?15:11,'244,73,4',hot?.68:.39);
    if(c.heatLevel){
     rect(x+2,y-2,12,2,hot?'#e3421b':'#a44b2a');
     for(let j=0;j<(hot?7:3);j++)px(x+2+(j*7)%12,y-2-(t*4+j*5)%(hot?11:4),hot?'#ffbc47':'#ffa859')
    }
   }
  }
 }
 function springs(){
  for(const c of w.cells)if(c.spring){
   const x=cx(c.p),y=fy(c.p)-8;
   glow(x,y,13,'0,189,233',.42);
   for(let i=0;i<5;i++){
    const u=((t*1.35+i*.21)%1);
    rect(x+(i-2)*u*5-1,y+4-u*14*(1-u)*3,2,3,i%2?'#54e6ff':'#e6ffff')
   }
   rect(x-3,y+1,7,3,'#147bab');rect(x-2,y,5,2,'#97ffff');rect(x-1,y-3,3,3,'#eaffff');
   if(c.natural){
    for(const d of [-1,1]){
     rect(x+d*5-2,y+1,5,4,'#372940');rect(x+d*5-1,y,3,3,'#997774');rect(x+d*5-1,y,2,1,'#e3b18a')
    }
    const job=c.stopLeakTask;
    if(job?.work){rect(x-6,y-17,12,3,'#211b29');rect(x-5,y-16,10*job.work/job.need,1,'#ffcb69')}
   }
  }
 }

 // The visible tool, its chips and the sound all use this one clock.
 // Frame 2 is contact in both sprite strips. Pausing never advances a swing.
 const swings=new WeakMap();
 function worker(d,x,y,elapsed,onStrike){
  const key='dwarf.'+d.color+'.'+d.active,strip=Gora.sprites[key];
  let sw=swings.get(d);
  if(!sw||sw.action!==d.active){
   sw={action:d.active,phase:(noise(d.id,d.p,d.job?.start||0)%140)/100,
    tempo:strip.hz*(.84+(noise(d.id,41)%24)/100),cycle:0,pace:1};
   swings.set(d,sw)
  }
  const prev=Math.floor(sw.phase);
  sw.phase=(sw.phase+Math.min(elapsed,.10)*sw.tempo*sw.pace)%strip.n;
  const frame=Math.floor(sw.phase);
  if(frame<prev)sw.pace=.9+(noise(d.id,++sw.cycle,32)%21)/100;
  Gora.frame(ctx,key,x-8,y-16,frame,d.face<0);
  if(frame===2&&prev!==2)onStrike?.(d);
  if(sw.phase>=2&&sw.phase<3.6){
   const u=(sw.phase-2)/1.6;
   for(let i=0;i<3;i++){
    const dx=d.face*(7+u*(2+i*3)),dy=-3-(3+i)*4*u*(1-u)+u*3;
    rect(x+dx,y+dy,1,1,d.active==='mine'?(i?'#e7ae6d':'#fff0ae'):'#f79d42')
   }
  }
 }
 // Interpolate the whole pose, including separation when neighbours arrive or leave.
 // Keep this cache outside the simulation. Pause redraws don't advance an animation.
 const positions=new WeakMap();
 function actors(alpha,elapsed,onStrike){
  const crowd=new Map();
  for(const d of w.people){
   if(d.gone||w.held?.d===d){positions.delete(d);continue}
   const m=d.motion;
   d.sx=m?cx(m.from)+(cx(m.q)-cx(m.from))*(m.end??1)+(m.offset||0):cx(d.p);
   d.sy=m?.ride?fl(w.liftPos):m?fy(m.from)+(fy(m.q)-fy(m.from))*m.end:fy(d.p);
   if(!m){
    const a=crowd.get(d.p)||[];a.push(d);crowd.set(d.p,a)
   }
  }
  for(const a of crowd.values())if(a.length>1){
   a.forEach((d,i)=>{d.sx=clamp(d.sx+(i-(a.length-1)/2)*Math.min(11,24/(a.length-1)),7,632);d.sy-=i%2*3})
  }
  for(const d of w.people){
   if(d.gone||w.held?.d===d)continue;
   const m=d.motion,old=positions.get(d);
   let from=old;
   if(!old||old.tick!==w.tick||old.x!==d.sx||old.destY!==d.sy){
    const next=old&&w.tick===old.tick+1;
    const x=next?old.x:m?cx(m.from)+(cx(m.q)-cx(m.from))*(m.phase||0):d.sx;
    const y=next?old.y:m?.ride?fl(w.liftPrev):m?fy(m.from)+(fy(m.q)-fy(m.from))*m.phase:d.sy;
    // A new urgent job can reverse a miner half-way down a ladder. Catch up
    // over the following steps instead of traversing a whole floor in one.
    const destY=d.sy;
    if(next)d.sy=y+clamp(destY-y,-24,24);
    from={x:d.sx,y:d.sy,ax:x,ay:y,destY,tick:w.tick};
    positions.set(d,from)
   }
   d.sx=from.ax+(d.sx-from.ax)*alpha;
   d.sy=from.ay+(from.y-from.ay)*alpha
  }
  const f=w.people.find(d=>d.id===hero&&!d.gone);
  if(f?.job){
   let a=f.sx,b=f.sy-3;
   for(const p of w.path(f.p,f.job.p)||[]){
    const u=cx(p),v=fy(p)-4;
    for(let i=0;i<4;i++)rect(a+(u-a)*i/4,b+(v-b)*i/4,2,1,'#ffcb6b');
    a=u;b=v
   }
   rect(a-3,b-1,6,2,'#ffde82');rect(a-1,b-3,2,6,'#ffe79d')
  }
  for(const d of w.people){
   if(d.gone||w.held?.d===d)continue;
   const x=round(d.sx),y=round(d.sy),id=d.id;
   if(d.active==='climb')glow(x,y-9,11,'255,172,110',.12);
   const joy=d.job?.kind==='feast'&&d.active==='wave';
   const bob=joy?Math.abs(round(Math.sin(t*7+d.id)*4)):0;
   rect(x-6,y-1,12,2,'#0d0a1799');
   glow(x+2*d.face,y-9,16,'255,140,41',.32);
   if(d.active==='mine'||d.active==='hammer')worker(d,x,y,elapsed,onStrike);
   else{
    swings.delete(d);
    Gora.dwarf(ctx,d.color,d.active,x,y-bob,t*1000+id*173,d.face<0)
   }
   if(d.active==='sleep'&&d.job?.kind==='sleep'){
    const a=(t*3+id)%7;
    rect(x+3,y-14-a,4,1,'#c4ddff');px(x+5,y-13-a,'#c4ddff');px(x+4,y-12-a,'#c4ddff');rect(x+3,y-11-a,4,1,'#c4ddff')
   }
   if(d.active==='idle'&&d.job?.done&&['harvest','cook','lightEnd','smelt'].includes(d.job.kind)){
    const col=d.job.kind==='harvest'?'#ff5257':'#ffc35c';
    rect(x+d.face*5,y-8+Math.sin(7*t)*2,4,3,col)
   }
   if(d.job?.kind==='rescue'&&d.job?.done>0){
    const target=d.job.friend;
    line(x,y-8,cx(target.p),fy(target.p)-7,'#faca81')
   }
   if(d.cargo){
    const c=d.cargo.k;
    rect(x-4,y-18,9,5,'#301d29');rect(x-3,y-17,7,3,({food:'#eb4b45',fuel:'#586284',gold:'#ffd34e',ore:'#f08c56',metal:'#d3e1ff',crystal:'#c574ee',tool:'#83c8ed'})[c]||'#b09077');rect(x-1,y-17,1,3,'#763c38')
   }
   if(d.grace>w.t){
    rect(x-5,y-21,10,1,'#ffec93');rect(x-3,y-22,6,1,'#fff6b8');glow(x,y-11,18,'92,235,152',.31)
   }
   if(d.stun>w.t)for(let i=0;i<3;i++){const a=t*3+i*TAU/3;rect(x+Math.cos(a)*7,y-19+Math.sin(a)*2,2,2,'#ffaf55')}
   if(d.air){
    const a=y-23+round(Math.sin(t*6)*2);rect(x-4,a-2,9,12,'#a63332');rect(x-1,a,2,5,'#ffefd2');rect(x-1,a+6,2,2,'#fff')
   }else if(d.shout>t){
    const u=x+d.face*7;for(let i=-1;i<=1;i++)line(u,y-15+i*2,u+3*d.face,y-15+i*4,'#ffcb64',1)
   }else if(d===f||!plain&&mouse?.person===d){
    const yy=y-25+round(Math.sin(t*6));for(let i=0;i<4;i++)rect(x-4+i,yy+i,9-i*2,1,'#ffdb7c')
   }else if(d.look>t||d.petUntil>t||d.joy>t&&joy){rect(x-2,y-19,4,3,'#ef5f6e');rect(x-1,y-16,2,1,'#ed5f6a')}
   if(d.job&&d.job.done>0&&d===f){const j=d.job;rect(x-8,y+1,17,2,'#392528');rect(x-8,y+1,17*(j.team?j.team.work/j.team.need:j.done/j.need),2,'#ffdd8d')}
  }
 }
 // Pixel silhouettes, local origin at ground level. The same poses draw the small portraits.
 const fur={k:'#21192e',d:'#8e4132',m:'#e87834',l:'#ffb34e',w:'#fff4d8',p:'#ff9993',e:'#20303d',a:'#ffda56',r:'#bd3b54'};
 const smoke={...fur,d:'#515376',m:'#8792b8',l:'#c8d6ea',w:'#fcfcfa',r:'#48b9b5'};
 const doe={...fur,d:'#6d3535',m:'#bb633e',l:'#e69957'};
 function stamp(rows,palette,x,y){
  for(let j=0;j<rows.length;j++){
   const row=rows[j];
   for(let i=0;i<row.length;i++){
    const color=palette[row[i]];
    if(color)px(x+i,y+j,color)
   }
  }
 }
 // Map sprites are drawn at native resolution. Keep a separate, larger portrait for the roster.
 function catFace(c){
  const a=make(16,16),prev=ctx,pal=c.id?smoke:fur;ctx=a.getContext('2d');
  stamp(['     kkkk','    klmlwk','    kmmlwk','   kkmmwwk','  klmdmwwk',' kmlmdmwwk','kkmdmdmwwk','wllldkdwwk',' kkkkkkkkk'],pal,2,6);
  stamp(['k     k','klk klk','kplllpk','kmmldmk','klkmlkk','klkwpwwk',' kmwwwk','  krrk'],pal,7,2);
  px(10,10,pal.a);ctx=prev;return a
 }
 const catHead=['m   m','mlmlm','mlklk','dwwpk',' krw'];
 const catDoze=['m   m','mlmlm','mllml','dkkpw',' krw'];
 const catCoat=[' kkkkk ','klmlmlk','kmmdmmw','kdmdwwk'];
 function kitten(c,time,move,leap){
  const pal=c.id?smoke:fur,sw=Math.sin(time*3+c.id);
  if(c.mood==='nap'||c.mood==='curl'){
   stamp(['  kkk  m',' klmlkmlk','klmmdlkkw','kmmdmmwwk',' kwwldkk'],pal,-4,-5);
   if(sw>.45)rect(-1,-5,2,1,pal.l);
   return
  }
  if(c.mood==='hiss'&&!move){
   stamp(['k   kkkk','wk klmmmk',' klmmlldk',' kmmdddkk','  kkkkmk','  k   k'],pal,-6,-7);
   stamp(catHead,pal,1,-7);px(5,-3,'#ff7461');
   if(sw>.45){px(7,-6,pal.w);px(8,-4,pal.w)}
   return
  }
  const stand=move||leap||c.mood==='hunt'||c.mood==='purr',wash=c.mood==='wash'&&sw<.3;
  const phase=time*(c.mood==='hunt'?17:12),walk=move?Math.sin(phase):0;
  if(stand){
   const f=leap?1:round(walk);
   // Tail tip, hocks, then shoulders.
   line(-3,-4,-5,-5,pal.d);rect(-6,-6,2,2,pal.m);
   px(-6,-7,pal.l);px(sw>0?-7:-6,-7,pal.w);
   for(const base of [-2,2]){
    const x=base+f*(base===2?1:-1);
    line(base,-3,x,-1,pal.d);px(x,-1,pal.w)
   }
   stamp(catCoat,pal,-3,-6);
  }else{
   stamp(['    kk','   kmlw','  klmmw',' kldmww','wdmmdww',' kkkkwk'],pal,-5,-6);
   px(-5,sw>.25?-3:-2,pal.w)
  }
  const low=wash||c.mood==='hunt'&&!move&&!leap;
  stamp(wash||sw>.98?catDoze:catHead,pal,stand?1:-1,stand?-7+(low?1:0):-8+(low?1:0));
  if(wash){rect(3,-4,1,3,pal.w);px(2,-4,pal.p)}
 }
 function cats(alpha,chosen){
  for(const c of w.cats){
   const x=round(8+16*(c.prevX+(c.x-c.prevX)*alpha)),y=round(F+STEP*(c.prevY+(c.y-c.prevY)*alpha));
   const walking=c.x!==c.prevX||c.y!==c.prevY;
   const moment=c.mood==='hunt'&&c.strike-t<=.35?c.strike:c.leap;
   const jump=moment==null?0:Math.sin(Math.PI*clamp((t-moment+.35)/.7,0,1));
   const dx=c.mood==='purr'||c.mood==='curl'?8:c.mood==='hunt'&&!walking?round(4*(1-jump)*Math.sin(t*4)):0;
   c.sx=x+dx+round(c.face*7*jump);c.sy=y-round(6*jump);
   rect(c.sx-4,y-1,9,2,'#130d1bb3');
   ctx.save();ctx.translate(c.sx,c.sy);ctx.scale(c.face,1);kitten(c,t,walking,jump>0);ctx.restore();
   if(c===chosen||!plain&&mouse?.cat===c){
    const y=c.sy-15+round(Math.sin(t*5));
    for(let i=0;i<3;i++)rect(c.sx-3+i,y+i,7-2*i,1,'#ffdb7c')
   }else if(t-c.alertAt<1.12){
    stamp([' ww ','w  w','  w ',' w  ','    ',' w  '],{w:'#ffe7a2'},c.sx-2,c.sy-16-round(Math.sin((t-c.alertAt)*3)*2))
   }else if(c.mood==='nap'){
    stamp(['www',' w ','www'],smoke,c.sx+3,c.sy-9-(t*2)%5)
   }else if(c.mood==='purr'||c.mood==='curl'){
    stamp([' rr rr ','rprrrr',' rrrr ','  rr  '],{r:'#ff6378',p:'#ffd8cf'},c.sx-3,c.sy-12+round(Math.sin(t*5)))
   }
  }
 }
 // Forest visitors enter from the right, pause to forage, then turn back.
 // Separate grids keep the fawn's hooves and the fox's markings crisp at every step.
 const deerBody=['  kkkkkkkk',' kwlllllllmk','kwlmlmlmlmmk',' kwmmmmmmmdk','  kdmwwwmdk','   kk   kk'];
 const fawnBody=[' kkkkkk','kwllllmk','kwmwmwmk',' kdmwwmk','  k   k'];
 const deerHead=['k    k',' mk mk','  mlmkk','  mlklmk','  dmmlwk','   kwwk'];
 const fawnHead=['m  m',' mlmk',' mlklk',' dmwwk','  kk'];
 const foxBody=[' kkkkkkk','klmmlllmk','kmmmdmmww',' kdmwwwdk'];
 const foxHead=['m   m','mlklm','dlmlmk',' mlklwk',' dwwwkk'];
 const bunny=['  l l','  p p','  l l','  mllmk',' mllwkw','wlmmlwwp','wddmwwk',' kwwkwk'];
 function hooves(reach,height,phase,walk,coat){
  for(const side of [-1,1])for(const half of [-1,1]){
   const hip=side*reach+(half===1?0:-1);
   const swing=phase+(half===1?0:Math.PI)+(side===1?2.45:0);
   const foot=hip+round(walk?Math.sin(swing)*(height>4?2:1):half*.55);
   const lift=walk&&Math.cos(swing)>.45?1:0,knee=round((hip+foot)/2);
   const shade=half===1?coat.m:coat.d;
   line(hip,-height-1,knee,-round(height*.5),shade);
   line(knee,-round(height*.5),foot,-1-lift,shade);
   px(foot,-1-lift,coat.k)
  }
 }
 function visitorAnimal(x,kind,dir,walk,age){
  const child=kind==='fawn',rabbit=kind==='hare',deer=child||kind==='deer';
  const pal=deer?doe:rabbit?(w.season===3?smoke:{...fur,l:'#d8b287',m:'#ad8266',d:'#805b58'}):fur;
  const phase=age*(rabbit?7:child?10:8);
  const hop=rabbit&&walk?round((w.visitor?.fled?5:3)*Math.max(0,Math.sin(phase))):0;
  const y=F-(w.season===3?1:0),shadow=rabbit?4:child?5:6;
  rect(x-shadow,y-1,shadow*2,2,'#18133088');
  ctx.save();ctx.translate(round(x),y-hop);ctx.scale(dir,1);
  if(rabbit){
   stamp(bunny,pal,-4,-8);
   if(hop){px(-4,-1,pal.l);px(3,-1,pal.w)}
   else if(Math.sin(age*3)>.45)px(-3,-8,pal.l)
  }else if(deer){
   const h=child?4:5,body=child?-9:-11;
   hooves(child?2:3,h,phase,walk,pal);
   stamp(child?fawnBody:deerBody,pal,child?-4:-6,body);
   const down=walk?0:clamp((Math.sin(age*1.6)-.12)*2,0,1);
   const hx=(child?2:4)+round(down*3),hy=(child?-13:-17)+round(down*(child?7:10));
   const width=child?3:4;
   line(child?1:2,body+1,hx+1,hy+3,pal.k,width);
   line(child?1:3,body+1,hx+2,hy+3,pal.m,width-1);
   stamp(child?fawnHead:deerHead,pal,hx,hy)
  }else{
   const sway=round(Math.sin(age*4));
   const high=!walk&&Math.sin(age*2.7)>.65?1:0;
   for(let i=0;i<6;i++){
    const a=-4-i,b=-5-round(i*(1.1+sway)/5);
    rect(a,b-1,1,i<5?4:3,pal.k);rect(a,b,1,i<5?2:1,i>=4?pal.w:pal.m);
    if(i>0&&i<4)px(a,b-1,pal.l)
   }
   hooves(2,3,phase,walk,pal);
   stamp(foxBody,pal,-4,-6);
   stamp(foxHead,pal,2,-9+high)
  }
  ctx.restore()
 }
 // Hover follows the displayed frame without saving interpolated positions in the world.
 const glade={},taleHits={};
 function taleAt(world,x,y){
  const f=world.tale,h=taleHits;
  if(!f||world!==h.owner||f.stage==='forest')return null;
  if(f.stage==='apple'&&h.apple!=null&&Math.abs(h.apple-x)<=9&&y>=F-23&&y<=F)return 'apple';
  if(h.elder!=null&&Math.abs(h.elder-x)<=9&&y>=F-20&&y<=F)return 'elder';
  if(SnowTale.canWake(f,f.clearing)&&Math.abs(cx(f.clearing)-x)<16&&y>=F-20&&y<=F)return 'girl';
  if(Math.abs(h.x-x)<=7&&y>=h.y-22&&y<=h.y)return 'girl';
  return null
 }
 function visitorAt(v,x,y){
  if(!v||v!==glade.visitor||y>F)return false;
  if(v.kind==='deer'&&Math.abs(x-glade.fawnX)<10&&y>=F-15)return true;
  return Math.abs(x-glade.x)<(v.kind==='hare'?7:12)&&y>=F-(v.kind==='deer'?19:14)
 }
 function visitors(alpha){
  const v=w.visitor;if(!v)return;
  const age=t-v.t,walk=age<10||age>10+v.stay||!!v.fled;
  const dir=age>=10+v.stay||v.fled?1:-1,x=(v.prev??v.x)*(1-alpha)+v.x*alpha;
  glade.visitor=v;glade.x=round(x);
  visitorAnimal(glade.x,v.kind,dir,walk,age);
  if(v.kind==='deer'){
   glade.fawnX=round(x+26+Math.sin(age*1.5)*2);
   visitorAnimal(glade.fawnX,'fawn',dir,walk,age+1.6)
  }
 }
 function ratSprite(u,v,sign,i){
  const body=i%2?'#b49ead':'#897d94';
  line(u-2*sign,v-1,u-4*sign,v-1-round(Math.sin(t*12+i)),'#e39790');
  rect(u-2,v-2,5,3,'#231727');rect(u-(sign>0?2:1),v-2,4,2,body);
  px(u+2*sign,v-1,'#e8cfd5');px(u,v-3,'#f1a294');px(u+sign,v-2,'#391d2e')
 }

 function above(){
  const k=cx(w.shaft),level=w.camp.level;
  if(level===4)for(let i of [-1,1]){
   const x=k+i*forts[2].offset;
   for(let j=0;j<13;j++){const h=F-56+Math.floor(Math.sin(t*5+j*.42)*1.5);rect(x+j+1,h,1,7-(j>8?Math.floor((j-8)*1.1):0),j%4?'#de3842':'#ff623f')}
   s('banner',k+i*56-7,F-28);glow(x,F-22,13,'251,135,21',.35);
   s('torch',k+i*16-7,F-16);glow(k+i*16,F-9,18,'255,102,25',.5)
  }
  glow(k,F-6,21,'238,82,5',.41);glow(k,F-22,18,'255,146,29',.32);
  if(level<4){
   const x=k+(level===0?-33:level===1?-20:-15);
   s('torch',x-7,F-16);glow(x,F-9,17,'255,113,22',.52);
   if(level>=2){s('torch',k+9,F-16);glow(k+16,F-9,17,'255,113,22',.5)}
  }
  for(const j of level===4?[k-71,k+91]:level===1?[k+12]:[]){
   for(let i=0;i<7;i++){
    const a=(t*4+i*3)%20;
    rect(j+Math.floor(Math.sin(a*.34+j)*3)+Math.floor(.4*a),F-25-a,2+a*.29,2+a*.16,'rgba(226,223,227,'+(.6-.028*a)+')')
   }
  }
  if(w.home===w.cart)s(w.stock.food?'fullCart':'crate',cx(w.cart)-8,F-16);
  if(w.camp.project)scaffold(k,w.camp.project);
  const wagon=w.trade,depart=w.departure;
  if(wagon&&wagon.axle!==0||!wagon&&depart&&t-depart.t<5){
   const q=wagon||depart,end=cx(q.stop),x=round(wagon?end-(end+32)*clamp((q.arrive-t)/q.travel,0,1):end-(end+32)*(t-q.t)/5);
   const broken=wagon?.fault;
   if(broken){
    ctx.save();ctx.translate(x,F);ctx.rotate(-.11);s('wagon',-24,-22);ctx.restore();
    // Fallen rim, broken axle and a small jack below the cart.
    rect(x-11,F-5,6,5,'#744331');rect(x-13,F-6,9,2,'#efb269');
    for(let i=0;i<20;i++)rect(x+22+round(Math.cos(i*.314)*5),F-3+round(Math.sin(i*.314)*2),2,2,i%4?'#b16330':'#fbd08b');
    if(!plain){
     rect(x-15,F-34,30,4,'#302338');rect(x-14,F-33,28*clamp(1-(broken.until-t)/48,0,1),2,'#b67349');
     if(broken.axleTask)rect(x-14,F-33,28*broken.axleTask.work/broken.axleTask.need,2,'#8bd893')
    }
    if(Math.floor(t*3)%2)rect(x+9,F-11,2,2,'#ffd582')
   }else{
    s('wagon',x-24,F-23);if(!plain&&wagon&&!q.sold)s('mark',x-14,F-41)
   }
  }
  if(w.season===3){for(let x=0;x<640;x+=4)if(x<k-94||x>=k+112)rect(x,F-2,4,2+noise(x,0)%3,'#e3f7ff')}
  for(let i=0;i<4;i++){
   let x=(t*11+91-i*7)%730-30,y=42+Math.sin(i+t*.45)*2+i*2;
   let b=round(Math.sin(t*9+i)*2);
   line(x-2,y-b,x,y,'#2d3853');line(x,y,x+2,y-b,'#2d3853')
  }
  if(w.season===3)for(let i=0,n=28+195*(w.weather?.snow||0);i<n;i++){
   const h=noise(i,14);rect((h%640+t*7)%640,20+(h%57+t*(8+i%6))%69,1,1,'#e1f4ff')
  }
 }
 function weather(sky){
  if(!sky)return;
  // A soft glow over the ridge. No full-screen white flashes.
  const {rain,flash,x}=sky;
  if(!rain)return;
  ctx.globalAlpha=.24*rain;rect(0,0,640,F,'#102345');ctx.globalAlpha=1;
  if(flash!==null&&flash>=0&&flash<1)glow(x,36,82,'176,207,255',.53*(1-flash)**3);
  for(let i=0;i<123;i++){
   const h=noise(i,28),phase=(h%101+t*(89+(h>>>10)%41))%101;
   const u=((h>>>16)+641-phase*.22)%640,y=round(phase);
   if(y<21||y>F)continue;
   ctx.globalAlpha=rain*(i%3===0?.53:.29);
   rect(u,y-1,1,2,'#bcddee');rect(u+1,y-3,1,2,'#bcddee');
   if(y>=F-1)rect(u-2,F-1,3,1,'#daefff')
  }
  ctx.globalAlpha=1
 }
 function flame(f){
  const x=cx(f.p),y=fy(f.p)-1,phase=f.p*7.7+t*8;
  const scale=clamp((f.end-t)*.62,.3,1);
  glow(x,y-7,20,'247,64,5',scale*(.44+.08*Math.sin(phase)));
  for(let i=-2;i<=2;i++){
   const k=phase+i*1.72,u=x+i*3-1;
   const h=round((11+7*Math.sin(k)**2-3*Math.abs(i)+(f.wood?3:0))*scale);
   const lean=round(Math.sin(k*.7));
   rect(u,y-h,4,h,'#c23621');rect(u+1+lean,y-h-2,2,4,'#e94d1a');
   rect(u+lean,y-h*.8,3,h*.8,'#fa7322');rect(u+1,y-h*.53,3,h*.53,'#ffc347');
   rect(u+1,y-h*.27,2,h*.27,'#fff4aa');
   const a=(t*14+f.p+8*(i+2))%27;
   if(i%2===0)rect(u+Math.sin(k*.4)*2,y-a-8,a>16?3:1,2,a<16?'#ffbd5a':'#8170809c')
  }
 }
 function omens(){
  for(const f of w.fires)flame(f);
  for(const r of w.rooms)if(r.grace>w.t||r.curse>w.t){
   const blessed=r.grace>w.t,x=r.x*16,y=fl(r.y);
   rect(x+2,y-31,76,1,blessed?'#73dbac':'#f35b4e');
   glow(x+40,y-14,48,blessed?'62,239,160':'244,37,8',.36);
   for(let i=0;i<7;i++)px(x+7+i*10,y-(i*8+t*9)%30,blessed?'#ffe89a':'#ff793b')
  }
  const q=w.incident;if(!q)return;
  const x=cx(q.p),y=fy(q.p);
  if(q.kind==='fire'){
   for(let i=0;i<11;i++){
    const u=x-31+5*i,h=9+9*Math.sin(i*3.4+t*8)**2+5*Math.sin(i*.65+t*5);
    const v=y-4;
    rect(u,v-h,5,h,'#b52e1d');rect(u+1,v-h*.74,4,h*.74,'#fa7029');
    rect(u+2,v-h*.42,3,h*.42,'#ffdc62');
    const k=(i*17+t*16)%26;rect(u+Math.sin(k*1.6)*2,v-12-k,2,2,k<11?'#ffcd54':'#62465a')
   }
   glow(x-4,y-15,44,'246,69,11',.5+.09*Math.sin(t*7))
  }else if(q.kind==='rats'){
   const hunters=w.cats.filter(c=>c.mood==='hunt'&&w.at(c.p)?.k==='store'&&c.strike)
    .sort((a,b)=>a.strike-b.strike);
   for(let i=0;i<q.left;i++){
    const a=t*(1.9+i*.22)+i*4.6,v=y-1-i%2*3,sign=Math.sign(Math.cos(a))||1;
    const c=hunters[q.left-1-i],u0=x+30*Math.sin(a);
    const u=c?u0+(cx(c.p)+c.face*9-u0)*clamp(1-(c.strike-t)/.55,0,1):u0;
    ratSprite(u,v,sign,i)
   }
  }else{
   const u=cx(w.shaft);
   for(let i=0;i<7;i++)line(u+Math.sin(t*4)*i*.54,F+i*4,u+Math.sin(t*4)*(i+1)*.54,F+i*4+3,'#d9b795',1);
   const v=liftY-16;line(u-6,v,u+6,v+11,'#eb7033',2);line(u-6,v+11,u+6,v,'#eb7033',2)
  }
  const v=y-40+round(Math.sin(t*5));
  rect(x-4,v,9,11,'#ac312c');rect(x,v+1,2,5,'#ffe493');rect(x,v+8,2,2,'#fff5b4')
 }
 function effects(){
  for(const e of w.fx){
   const u=t-e.t;if(u<0||u>1.5)continue;
   const x=cx(e.p),y=fy(e.p);
   if(e.type==='wrath'&&u<.55){
    let ox=x,oy=y-9;
    for(let j=1;oy>27;j++){
     let v=oy-12,b=x+noise(e.id,j)%22-11;
     line(ox-1,oy,b-1,v,'#943f90',3);line(ox,oy,b,v,u<.28?'#fffbd9':'#e88851',1);
     if(j%3===0)line(ox,oy,ox+13,oy-5,'#f09a6b');
     ox=b;oy=v
    }
    glow(x,y-7,37,'255,88,16',.78*(1-u/.55))
   }
   if(e.type==='grace'&&u<1.3){
    glow(x,y-9,43,'91,244,162',.59*(1-u/1.3));
    for(let j=0;j<12;j++){
     const a=j*TAU/12+u*1.5,v=y-8-u*24+Math.sin(a)*7,b=x+Math.cos(a)*(10+12*u);
     rect(b-1,v,3,1,'#fff6ae');rect(b,v-1,1,3,'#8efec1')
    }
   }
   const cold=e.type==='splash',dust=e.type==='dust';
   if(u<.7){
    for(let i=0;i<6;i++){
     const a=noise(i,e.id)%32-16;
     const v=y-8-u*(18+noise(i,412)%38)+u*u*73;
     if(v<y)rect(x+u*a*2,v,2,2,cold?'#7decff':dust?'#a27368':i%2?'#ffeb82':'#ff8b38')
    }
    if(e.type==='steam'||e.type==='heat')s('steam',x-8,y-16-u*24);
   }
   if(e.txt&&u<1.1){
    ctx.font='bold 8px monospace';ctx.fillStyle='#160b29';ctx.fillText(e.txt,x-5,y-20-u*10);ctx.fillStyle='#ffeab0';ctx.fillText(e.txt,x-5,y-21-u*10)
   }
  }
  function cross(x,y){
   line(x-4,y-4,x+4,y+4,'#ff7461',2);line(x+4,y-4,x-4,y+4,'#ff7461',2)
  }
  function frame(x,y,width,height,color){
   rect(x,y-height,width,height,color+'20');
   for(const i of [0,1])for(const j of [0,1]){
    const a=x+i*(width-1),b=y-j*(height-1);
    rect(a-i*4,b,5,1,color);rect(a,b+j*4-4,1,5,color)
   }
  }
  if(mouse?.inside){
   const p=mouse.p,x=cx(p),y=fy(p),c=mouse.valid?'#ffe193':'#ff7755';
   if(w.held){
    const h=w.held,u=mouse.x,v=mouse.y+8,q=w.landing(p);
    if(q>=0){rect(cx(q)-7,fy(q)-2,14,2,w.safe(q)?'#8af4b4':'#ff9550');glow(cx(q),fy(q),13)}
    else cross(x,y-8);
    if(h.d){Gora.dwarf(ctx,h.d.color,'run',u,v,t*1500);s('spark',u+5,v-22);rect(u-6,v-13,12,3,'#ca8255');rect(u-3,v-15,7,3,'#fad291');rect(cx(h.from)-5,fy(h.from)-3,9,3,'#bd4846')}
    else s('crate',u-8,v-16)
   }else if(mode!=='hand'||mouse.spring){
    if(mode==='wrath'||mode==='grace'){
     if(!mouse.valid){cross(x,y-10);return}
     const col=mode==='grace'?'#86efba':'#ff8556',r=w.at(p),d=mouse.person;
     if(d)frame(round(d.sx??x)-8,round(d.sy??y),17,22,col);
     else if(r)frame(r.x*16,y,80,32,col);
     else frame(x-8,y,16,22,col);
     return
    }
    if(mode==='rift'){
     for(const m of mouse.cut||[]){
      const u=cx(m.p),v=fy(m.p),op=m.action;
      if(op==='skip'){
       if(mouse.cut.length===1)cross(u,v-11);
       else rect(u-5,v-2,10,1,'#c1b6ab8a');
       continue
      }
      if(op==='ladder'||op==='remove'){
       const col=op==='remove'?'#ff8b67':m.ceiling?'#ffd27a':'#89efb4';
       frame(u-7,v,15,STEP,col);
       if(op==='remove')cross(u,v-STEP/2);
       else{
        for(const i of [-5,5])rect(u+i,v-STEP+1,1,STEP-1,col);
        for(let j=4;j<STEP;j+=6)rect(u-4,v-j,9,1,col)
       }
       continue
      }
      frame(u-8,v,16,25,m.breach?'#ff884a':c);
      s('crack2',u-8,v-21)
     }
     return
    }
    if(!mouse.valid&&mode!=='hand'){cross(x,y-10);return}
    const cell=w.cells[p];
    if(mode==='gold'){
     frame(x-8,y,16,20,({gold:'#ffcf4b',crystal:'#dfa2ff',fuel:'#90badb',ore:'#fc9264',empty:'#e3c9b2'})[mouse.mineral]);
     if(mouse.mineral==='empty')rect(x-4,y-15,9,2,'#ffe0a2');
    }else if(mode==='drain'){
     const closing=cell.drain;
     frame(x-8,y+4,16,24,closing?'#ffcc7b':'#84efff');
     if(closing)rect(x-4,y-15,9,2,'#ffdd9b');
     else{
      rect(x,y-16,1,10,'#b3fbff');
      for(const i of [-1,1])line(x,y-6,x+4*i,y-10,'#b3fbff')
     }
    }else if(mode==='heat'){
     const danger=cell.heat>w.t&&cell.heatLevel===2&&!cell.wet&&!w.sheltered(p);
     frame(x-8,y,16,20,danger?'#ff6646':'#ffbc60');
     if(danger){rect(x-1,y-16,3,7,'#fff4aa');rect(x-1,y-7,3,3,'#fff4aa')}
    }else if(mode==='spring'||mode==='hand'){
     frame(x-8,y,16,20,cell.spring?'#ffd28c':'#88eeff');
     if(cell.spring)rect(x-4,y-16,9,2,'#ffe0a2');
     else{rect(x-3,y-10,7,5,'#38abd7');rect(x-1,y-14,3,7,'#a9eeff');rect(x-2,y-9,1,2,'#efffff')}
    }else frame(x-8,y,16,20,c)
   }
  }
 }
 function draw(canvas,world,state){
  w=world;region=regions[w.land.id];t=state.time??w.t;mode=state.mode;plain=!!state.plain;hero=plain?null:state.hero;mouse=state.mouse;
  const alpha=clamp(state.alpha??1,0,1);
  liftY=round(fl(w.liftPrev+(w.liftPos-w.liftPrev)*alpha));
  wheelAngle=-TAU*(w.prevTurns+(w.turns-w.prevTurns)*alpha);
  night=clamp(Math.min((w.t%DAY)/DAY-.59,1-(w.t%DAY)/DAY)*11,0,1);
  const key=round(night*16)+':'+w.season+':'+w.key+':'+w.camp.level;
  if(scheme!==key){
   ctx=sky.getContext('2d');skyColors();
   ctx=scenery.getContext('2d');ctx.clearRect(0,0,640,F);ctx.imageSmoothingEnabled=false;
   horizon();castle();scheme=key
  }
  if(oldKey!==w){ctx=rock.getContext('2d');terrain();oldKey=w;w.changed=true}
  if(w.changed){ctx=base.getContext('2d');ctx.imageSmoothingEnabled=false;hollow();w.changed=false}
  ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
  ctx.drawImage(base,0,0);ctx.drawImage(sky,0,0);
  const phaseOfDay=w.t%DAY/DAY,arc=w.night?(phaseOfDay-.66)/.34:phaseOfDay/.66;
  const sunX=12+arc*600,sunY=55-28*Math.sin(Math.PI*arc);
  s(w.night?'moon':'sun',sunX,sunY);glow(sunX+8,sunY+8,26,w.night?'154,193,248':'255,182,47',.3);
  ctx.drawImage(scenery,0,0);
  above();weather(w.weather);visitors(alpha);caves();
  for(const c of w.cells)if(c.pressure){
   const x=cx(c.p),y=fy(c.p)-18;glow(x,y,22,'26,166,224',.24);
   for(let j=0;j<7;j++)rect(x-9+j*3,y+round(Math.sin(j*1.1)*2),3,2,j%2?'#399bbd':'#6dc8dc');
   if(w.tick%18<5)s('spark',x-11,y-6)
  }
  supports();
  for(const v of w.veins)ore(v);
  for(const r of w.rooms)hall(r);
  connections();build();
  for(const b of w.drops)s('crate',cx(b.p)-8,fy(b.p)-16);
  water();
  for(const r of w.rooms)if(r.damage){const x=cx(r.p),y=fy(r.p)-34;rect(x-4,y,9,9,'#301a2a');const col=r.damage==='ruined'?'#ff785e':'#ffce73';line(x-2,y+2,x+2,y+6,col,1);line(x+2,y+2,x-2,y+6,col,1)}
  omens();actors(alpha,state.elapsed||0,state.onStrike);cats(alpha,plain?null:state.cat);springs();
  if(w.tale)paintSnow({w,ctx,t,alpha,night,F,rect,line,px,stamp,glow,cx,fl,visitorAnimal,hits:taleHits});
  effects()
 }
 return {draw,catFace,visitorAt,taleAt,fl,cx,fy,F,STEP,untrack:d=>positions.delete(d)}
})();
