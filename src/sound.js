'use strict';
// Close impacts, the tools' resonances and a shared stone room. Audio starts on demand.
const MountainSound=(()=>{
 const raw=typeof GoraFoley!=='undefined'?GoraFoley:require('./art/foley.js');
 function unpack(s){
  const u=atob(s),x=new Float32Array(u.length);
  for(let i=0;i<x.length;i++){
   const k=(u.charCodeAt(i)<<24)>>24;
   x[i]=Math.sign(k)*(256**(Math.abs(k)/127)-1)/255
  }
  return x
 }
 // Duration, peak ceiling, energy ceiling (RMS averaged over one second).
 // A long rolling cart must not be as loud as a short blow at every instant.
 const cues={
  hiss:[.78,.056,.0054],glass:[1.32,.08,.006],bite:[.56,.075,.005],
  click:[.12,.066,.004],thud:[.94,.101,.006],pick:[.56,.158,.0064],iron:[.69,.122,.0056],
  step:[.26,.034,.0021],wood:[.40,.094,.0044],haul:[1.48,.076,.006],stone:[1.26,.133,.008],
  water:[1.88,.085,.0073],drip:[.84,.069,.004],steam:[2.06,.088,.007],coin:[.98,.094,.0058],
  wagon:[1.72,.094,.0063],grace:[.85,.085,.006],bowl:[.77,.091,.0052],crate:[.73,.11,.0057],
  leaves:[1.08,.085,.0054],cloth:[1.12,.066,.0047],pot:[1.95,.09,.0075],purr:[2.82,.071,.008],
  settle:[1.34,.10,.0065],chips:[.86,.088,.0051],ladder:[.27,.035,.0025],ember:[2.15,.087,.0073],
  mew:[.78,.067,.0074],squeak:[.57,.049,.0045],distress:[1.19,.069,.0078],
  thunder:[5.47,.078,.018],wrath:[2.92,.086,.013],snap:[.63,.085,.006],
  axle:[1.2,.102,.008],crack:[.92,.078,.006],up:[1.18,.087,.0069],down:[.97,.074,.0068]
 };
 const decoded=new Map();
 function take(name,v){
  const clips=name==='strike'?raw.strikes:raw.details[name];
  const key=name+v%clips.length;
  if(!decoded.has(key))decoded.set(key,unpack(clips[v%clips.length]));
  return decoded.get(key)
 }
 function make(kind,variant,rate){
  const [seconds,peakLimit,energyLimit]=cues[kind];
  const n=Math.ceil(rate*seconds),b=new Float32Array(n);
  function layer(name,amp=1,pitch=1,at=0,v=variant){
   const clip=take(name,v),step=(name==='strike'?24000:16000)*pitch/rate;
   for(let i=Math.round(rate*at),x=0;i<n&&x<clip.length-1;i++,x+=step){
    const j=Math.floor(x);
    b[i]+=amp*(clip[j]+(clip[j+1]-clip[j])*(x-j))
   }
  }
  let seed=(variant+1)*90907+kind.charCodeAt(0)*123;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const tint=.9+rand()*.21,T=Math.PI*2/rate;
  // A soft impact excites a few short, irregular resonances.
  function hit(at,hz,life,amp){
   const start=Math.round(at*rate),length=Math.min(n-start,Math.ceil(life*6*rate));
   const phase=hz*tint*T,fall=Math.exp(-1/(life*rate));
   let gain=amp;
   for(let i=0;i<length;i++,gain*=fall)b[start+i]+=gain*Math.min(1,i/(.0017*rate))*Math.sin(phase*i)
  }
  function noise(at,lo,hi,life,amp,attack=.001){
   const start=Math.round(at*rate),length=Math.min(n-start,Math.ceil(life*6*rate));
   const alpha=1-Math.exp(-lo*T),beta=1-Math.exp(-hi*T),fall=Math.exp(-1/(life*rate));
   let l=0,h=0,gain=amp;
   for(let i=0;i<length;i++,gain*=fall){
    const s=rand()*2-1;
    l+=(s-l)*alpha;h+=(s-h)*beta;
    b[start+i]+=(h-l)*gain*Math.min(1,i/(attack*rate))
   }
  }
  function knock(at,a,k){
   noise(at,150,2300,.017,a*1.6);hit(at,176*k,.031,a*.4);hit(at,326*k,.016,a*.32);hit(at,515*k,.012,a*.12)
  }
  switch(kind){
   case 'hiss':
    noise(.003,1900,6300,.18,.4,.055);noise(.09,2400,8100,.12,.33,.041);
    layer('leaves',.05,1.3);break;
   case 'glass':
    hit(.008,856,.21,.21);hit(.011,2173,.125,.095);hit(.004,4216,.04,.021);
    noise(.002,430,4800,.011,.16);break;
   case 'bite':
    layer('leaves',.2,1.83);knock(.01,.19,1.8);
    for(let i=0;i<7;i++)noise(.022*i,250,4600,.01,.34*rand());break;
   case 'click':knock(0,1,1.56);break;
   case 'step':
    noise(0,146,610,.026,.64,.012);noise(.011,650,2450,.046,.16,.019);
    hit(.004,177,.019,.022);layer('cloth',.16,1.14+.09*variant,.004);break;
   case 'wood':
    layer('crate',.53,1.33+.061*variant);knock(0,.35,1.53);
    hit(.006,347,.025,.089);noise(.015,290,1700,.024,.18,.004);break;
   case 'ladder':knock(0,.35,1.55);noise(.004,470,1850,.039,.41,.007);break;
   case 'pick':case 'iron':{
    const iron=kind==='iron';
    // Match both attacks to contact. Let the metal ring only at the forge.
    layer('strike',iron?.33:.46,iron?1.12:.9+.021*variant);
    layer('chisel',iron?.77:.51,(iron?1.01:.79)+.017*variant);
    hit(.001,182,.028,.052);hit(.002,287,.023,.047);
    noise(.002,198,1540,.022,.28,.002);noise(.008,154,720,.055,.16,.014);
    if(iron){
     hit(.003,1191,.087,.087);hit(.002,1993,.073,.055);hit(.003,2840,.027,.016)
    }else layer('gravel',.048,1.28,.018);
    break
   }
   case 'settle':
    // The last joint seats, then the new timber takes the load.
    layer('crate',.74,.94);layer('rope',.33,1.13,.083);layer('chisel',.14,.88,.17);break;
   case 'haul':layer('rope',1,.99);break;
   case 'thud':layer('cloth',.72,1.14);layer('crate',.39,.87);break;
   case 'stone':layer('gravel',1,.79);layer('gravel',.51,1.13,.35,variant+1);break;
   case 'chips':layer('gravel',.79,1.09);layer('crate',.24,.94);break;
   case 'water':layer('drips',1,.97);layer('drips',.41,1.13,.29,variant+1);break;
   case 'drip':layer('drips',1,1.13,0,variant%2);break;
   case 'grace':
    layer('drips',.38,1.29,0,variant%2);
    layer('chisel',.14,1.36,.1);noise(.03,370,2100,.18,.083,.15);break;
   case 'steam':layer('ember',.7,1.04);noise(.012,440,2750,.17,.29,.09);break;
   case 'coin':layer('purse');break;
   case 'wagon':layer('wagon',1,.96);break;
   case 'mew':layer('mew',1,1.08);break;
   case 'squeak':
    layer('squeal',.75,.79);layer('leaves',.074,2.1);
    if(variant%2===0)layer('squeal',.55,.89,.208,variant+1);
    break;
   case 'distress':layer('signal',1,.76);break;
   case 'thunder':layer('thunder',1,.98);break;
   case 'wrath':layer('thunder',.9,1.41);layer('gravel',.49,1.45);break;
   case 'axle':
    layer('roll',.52,1.05);layer('crate',.85,.78,.08);layer('chisel',.46,.63,.24);layer('rope',.58,1.18,.32);break;
   case 'crack':
    layer('rope',.7,1.05);layer('crate',.44,.72,.135);layer('drips',.5,1.05,.26);break;
   case 'snap':layer('rope',.58,1.47);layer('chisel',.62,.76);break;
   case 'up':layer('pull',.68,.84);layer('rope',.43,1.14);break;
   case 'down':layer('roll',.61,1.39);noise(.004,180,1850,.43,.22,.11);break;
   default:layer(kind)
  }
  // Keep the transient and taper the tail to avoid buffer-boundary clicks.
  let peak=0,energy=0;
  for(let i=0;i<n;i++){
   b[i]*=Math.min(1,(n-i-1)/(.019*rate));peak=Math.max(peak,Math.abs(b[i]));energy+=b[i]*b[i]
  }
  const gain=Math.min(peakLimit/Math.max(.00001,peak),energyLimit/Math.sqrt(energy/rate+1e-12));
  for(let i=0;i<n;i++)b[i]*=gain;
  return b
 }
 // A single short stereo impulse for the entire cave. Early taps give distance;
 // the diffuse part overlaps with later strikes and softens busy work sites.
 function room(ac){
  const rate=ac.sampleRate,b=ac.createBuffer(2,Math.ceil(rate*.86),rate);
  for(let ch=0;ch<2;ch++){
   let l=0,h=0,norm=0;
   const a=b.getChannelData(ch);
   for(let i=0;i<a.length;i++){
    const u=i/rate-.025;
    if(u<0)continue;
    const r=Math.random()*2-1;
    l+=(r-l)*(1-Math.exp(-1500/rate));h+=(r-h)*(1-Math.exp(-18500/rate));
    a[i]=(h-l)*Math.min(1,u*22)*Math.exp(-u*6.9);norm+=a[i]*a[i]
   }
   const gain=.195/Math.sqrt(norm);
   for(let i=0;i<a.length;i++)a[i]*=gain;
   const taps=ch?[.028,.051,.081,.114]:[.021,.043,.073,.102];
   taps.forEach((s,i)=>a[Math.round(s*rate)]+=.064/(1+.38*i))
  }
  return b
 }
 // Begin cues start only once the worker has reached the job. Finish cues
 // refer to the material actually carried or the completed team project.
 const begins={
  sleep:['cloth',.64],eat:['bowl',.68],feast:['bowl',.73],cook:['pot',.94],
  light:['leaves',.41],fuel:['leaves',.63],harvest:['leaves',.79],
  smelt:['steam',.74],smith:['ember',.64],teach:['cloth',.47],
  rescue:['haul',.67],survey:['chips',.39],visit:['cloth',.36]
 };
 const ends={
  hiss:['hiss',.85],dropApple:['wood',.66],fall:['bite',.96],awaken:['grace',.96],
  rustle:['leaves',.8],kettle:['pot',.57],watering:['drip',.72],supper:['bowl',.84],
  glass:['glass',.94],watch:['glass',.55],
  flare:['ember',.64],douse:['steam',.66],
  sell:['coin',.88],order:['crate',.54],raise:['settle',.78],build:['settle',.72],
  bridge:['crate',.54],pickup:['cloth',.57],supply:['crate',.45],lightEnd:['ember',.71],
  mine:['chips',.37],dig:['chips',.46],clear:['stone',.59],smelt:['ember',.61],
  cook:['bowl',.46],pet:['purr',.85],pounce:['squeak',.77],startle:['mew',.94],
  distress:['distress',1],rats:['squeak',.97],gnaw:['squeak',.65],fire:['steam',.76],
  breakdown:['axle',1],distant:['axle',.38],depart:['wagon',.66],axle:['settle',.85],
  damage:['crack',.86],dismantle:['stone',.72],replace:['settle',.74],restore:['wood',.74],rebuild:['wood',.74],stopLeak:['drip',.82],
  cable:['snap',.9],caveIn:['stone',.9],breach:['water',.87],thunder:['thunder',.95]
 };
 const materials={stone:'crate',metal:'crate',tool:'crate',food:'leaves',fuel:'chips',ore:'chips',gold:'coin',crystal:'coin'};
 function actionCue({begin,kind,item}){
  if(begin)return begins[kind];
  if(kind==='deliver'||kind==='supplyEnd')return item&&[materials[item]||'crate',.62];
  return ends[kind]
 }
 // Unlock a single player on the first gesture. It receives the whole
 // stereo mix so footsteps and strikes can't cut each other off.
 function mediaOutput(ac,out){
  const player=new Audio(),sink=ac.createMediaStreamDestination();
  player.srcObject=sink.stream;
  out.connect(sink);
  let previous,request=0,ready=false;
  function wake(){
   if(!player.paused)return;
   // Ask iOS for media volume only while sound is enabled in the foreground.
   try{
    const session=navigator.audioSession;
    if(session&&previous===undefined){
     previous=session.type;session.type='playback'
    }
   }catch{}
   // The stream is silent until play() succeeds. If the browser denies a
   // background resume, the next gesture unlocks this same element.
   const id=++request;ready=false;
   player.play().then(()=>{if(id===request)ready=true}).catch(()=>{})
  }
  function sleep(){
   ++request;ready=false;player.pause();
   if(previous!==undefined){
    try{navigator.audioSession.type=previous}catch{}
    previous=undefined
   }
  }
  return {wake,sleep,get ready(){return ready&&!player.paused}}
 }
 function open(){
  const Context=window.AudioContext||window.webkitAudioContext;
  const ac=new Context({latencyHint:'interactive'}),out=ac.createGain(),scene=ac.createGain();
  const space=ac.createConvolver(),guard=ac.createDynamicsCompressor();
  const cache=new Map(),seq=new Map(),last=new Map(),gait=new WeakMap(),live=new Map();
  const channels=raw.room.map(unpack),beds=ac.createBuffer(2,channels[0].length,8000);
  channels.forEach((v,i)=>beds.copyToChannel(v,i));
  const air=ac.createGain();air.gain.value=0;air.connect(scene);
  space.normalize=false;space.buffer=room(ac);
  scene.gain.value=0;scene.connect(guard);scene.connect(space);space.connect(guard);
  guard.threshold.value=-13;guard.knee.value=9;guard.ratio.value=5;
  guard.attack.value=.005;guard.release.value=.15;
  guard.connect(out);out.gain.value=0;
  const media=mediaOutput(ac,out);
  let enabled=false,playing=false,density=1,world,arrived,visitor,fled,seen=0,water=0,tick=-1,bed;
  let rainBuffer,rain,hoist;
  function buffer(kind,v){
   const key=kind+v;
   if(!cache.has(key)){
    const samples=make(kind,v,ac.sampleRate),buf=ac.createBuffer(1,samples.length,ac.sampleRate);
    buf.copyToChannel(samples,0);cache.set(key,buf)
   }
   return cache.get(key)
  }
  // Start independent voices. A nearby worker never cancels another worker's sound.
  function voice(kind,p,gain,rate,output,id=0,x=p%40,delay=0){
   const key=kind+(id%16);
   const v=((seq.get(key)||0)+1+Math.floor(Math.random()*4))%5;seq.set(key,v);
   const src=ac.createBufferSource(),amp=ac.createGain(),floor=Math.floor(p/40);
   src.buffer=buffer(kind,(v+2*id)%5);src.playbackRate.value=rate;
   amp.gain.value=gain*(1-.067*floor);
   src.connect(amp);
   let tail=amp;
   if(floor>0&&output===scene){
    const soft=ac.createBiquadFilter();soft.type='lowpass';soft.Q.value=-3;
    soft.frequency.value=Math.min(ac.sampleRate*.43,7200/(1+floor*.38));
    tail.connect(soft);tail=soft
   }
   if(ac.createStereoPanner){
    const pan=ac.createStereoPanner();
    pan.pan.value=Math.max(-.84,Math.min(.84,(x-19.5)*.041));
    tail.connect(pan);tail=pan
   }
   tail.connect(output);
   if(output===scene)live.set(src,amp);
   src.onended=()=>{live.delete(src);src.disconnect();tail.disconnect()};
   src.start(ac.currentTime+delay);
   return {src,amp}
  }
  function stop(layer){
   if(!layer)return;
   live.delete(layer.src);
   layer.amp.gain.setTargetAtTime(0,ac.currentTime,.018);
   layer.src.stop(ac.currentTime+.09)
  }
  function rainfall(intensity){
   if(!intensity){stop(rain);rain=null;return}
   if(!rainBuffer){
    const drops=raw.rain.map(unpack);
    rainBuffer=ac.createBuffer(2,drops[0].length,12000);
    drops.forEach((v,i)=>rainBuffer.copyToChannel(v,i))
   }
   if(!rain){
    const src=ac.createBufferSource(),amp=ac.createGain();
    src.buffer=rainBuffer;src.loop=true;src.connect(amp);amp.gain.value=0; amp.connect(scene);
    src.onended=()=>{src.disconnect();amp.disconnect()};
    src.start(ac.currentTime,ac.currentTime%rainBuffer.duration);rain={src,amp}
   }
   rain.amp.gain.setTargetAtTime(.052*intensity,ac.currentTime,.14)
  }
  function lift(w,speed){
   // Track the cab, even on an empty trip to collect the next miner.
   const dir=w.liftMoved?Math.sign(w.liftPos-w.liftPrev):0;
   if(hoist&&hoist.dir!==dir){stop(hoist);hoist=null}
   if(!dir||hoist&&ac.currentTime<hoist.until)return;
   const p=Math.round(w.liftPos)*40+w.shaft;
   const rate=(w.wheel?1.06:.93)*(.968+Math.random()*.065);
   const moving=voice(dir<0?'up':'down',p,.80/Math.sqrt(1+.12*(speed-1)),rate,scene);
   hoist={...moving,dir,until:ac.currentTime+moving.src.buffer.duration/rate-.052}
  }
  function audible(){return enabled&&ac.state==='running'&&!document.hidden&&media.ready}
  function play(kind,p=19,volume=1){
   if(!audible())return;
   const now=ac.currentTime;
   if(now-(last.get(kind)??-1)<(kind==='wrath'?.66:kind==='mew'?.5:.09))return;
   if(kind==='water'||kind==='drip')water=now+.78;
   last.set(kind,now);voice(kind,p,volume*.83,.965+Math.random()*.07,guard)
  }
  function strike(d){
   if(!playing||!audible())return;
   const kind=d.active==='mine'?'pick':d.job?.kind==='smith'?'iron':'wood';
   const tone=.918+(d.id*37%15)*.01;
   voice(kind,d.p,density*(.63+Math.random()*.34),tone*(.96+Math.random()*.08),scene,d.id,d.sx/16-.5)
  }
  // A page returning to the foreground can have a suspended or interrupted
  // context. Retry on a real gesture too if the browser blocks auto-resume.
  let retryAfter=0,confirm=null,clock=0,checkAt=0,restarting=false;
  function wake(gesture=false){
   if(!enabled||document.hidden||ac.state==='closed')return;
   const now=performance.now();
   if(!gesture&&now<retryAfter)return;
   media.wake();
   if(ac.state==='running')return;
   retryAfter=now+1200;
   // Never hold the game or its mute button hostage to a pending resume().
   ac.resume().catch(()=>{})
  }
  function sleep(){
   confirm=null;checkAt=0;restarting=false;retryAfter=0;
   media.sleep();quiet()
  }
  ac.onstatechange=()=>{
   if(ac.state==='closed')sleep();
   else if(ac.state==='running')retryAfter=0;
   else quiet()
  };
  function enable(on,onStarted){
   enabled=on;
   out.gain.setTargetAtTime(on?1.16:0,ac.currentTime,.009);
   if(!on){sleep();return}
   if(onStarted)confirm={onStarted,until:performance.now()+3000};
   wake(true)
  }
  function quiet(){
   if(!playing)return;
   playing=false;
   const at=ac.currentTime;
   scene.gain.setTargetAtTime(0,at,.025);
   for(const [src,amp] of live){
    amp.gain.setTargetAtTime(0,at,.01);src.stop(at+.065)
   }
   live.clear();bed?.stop(at+.10);bed=null;
   hoist=null;rainfall(0)
  }
  const spacing={purr:2,distress:1.75,thunder:4,mew:.72,squeak:.38};
  function hear(w,speed,events=[]){
   if(!enabled||document.hidden)return;
   const now=performance.now(),time=ac.currentTime;
   if(confirm&&now>confirm.until&&!audible())throw Error('Audio start timed out');
   if(ac.state!=='running'){quiet();wake();return}
   // WebKit can report "running" while its rendering clock is frozen.
   if(now>=checkAt){
    if(checkAt&&clock===time){
     quiet();
     if(restarting){ac.close().catch(()=>{});throw Error('Audio clock stopped')}
     restarting=true;checkAt=now+1200;
     ac.suspend().then(()=>{if(enabled&&!document.hidden)wake(true)}).catch(()=>{});
     return
    }
    clock=time;checkAt=now+750;restarting=false
   }
   if(!audible()){quiet();return}
   if(confirm){confirm.onStarted();confirm=null;play('click')}
   if(!speed){quiet();return}
   if(world!==w){
    quiet();world=w;seen=w.serial;water=0;tick=-1;seq.clear();last.clear();
    visitor=w.visitor;fled=visitor?.fled;
    arrived=w.trade?.arrived?w.trade:null
   }
   if(!playing){
    tick=-1;seen=w.serial;
    const source=ac.createBufferSource();source.buffer=beds;source.loop=true;
    source.onended=()=>source.disconnect();
    source.connect(air);source.start(time,time%beds.duration);bed=source;playing=true;
    scene.gain.setTargetAtTime(1,time,.041)
   }
   if(tick===w.tick)return;
   tick=w.tick;
   let busy=0,workers=0;
   for(const d of w.people){
    if(d.gone||w.held?.d===d)continue;
    if(d.active==='mine'||d.active==='hammer'){workers++;continue}
    const m=d.motion;
    if(!m||m.ride)continue;
    busy++;
    if(m.end<1||time<(gait.get(d)||0))continue;
    gait.set(d,time+.27+Math.random()*.12);
    const climb=Math.abs(m.q-m.from)===40;
    voice(climb?'ladder':'step',d.p,d.cargo?.54:.38,.78+Math.random()*.35,scene,d.id,d.p%40,(d.id*31%53)*.001)
   }
   density=1/Math.sqrt(1+.14*Math.max(0,workers-2));
   const activity=Math.min(1,(busy+workers*1.35)/6);
   air.gain.setTargetAtTime(.018+activity*.038+(w.wheel?.006:0),time,.65);
   // Keep small details out of each other's way at fast-forward speeds.
   // The renderer sends every visible tool contact separately via strike().
   const detailGain=1/Math.sqrt(1+.12*Math.max(0,workers+busy-4)+.19*(speed-1));
   for(const event of events){
    const cue=actionCue(event);
    if(!cue)continue;
    const [kind,level]=cue;
    const primary=['settle','axle','crack','snap'].includes(kind)||event.kind==='sell';
    const gap=spacing[kind]??Math.min(.76,.11*speed);
    if(!primary&&time-(last.get(kind)??-10)<gap)continue;
    last.set(kind,time);
    const delay=kind==='thunder'?.74/Math.sqrt(speed):kind==='distress'?.068:0;
    voice(kind,event.p,level*(primary||spacing[kind]&&kind!=='purr'?1:detailGain),.91+Math.random()*.17,scene,event.id,event.p%40,delay)
   }
   const v=w.visitor;
   if(v&&v.x<621&&(visitor!==v||fled!==v.fled)){
    visitor=v;fled=v.fled;
    voice('leaves',Math.floor(v.x/16),fled?.57:.42,fled?1.32:v.kind==='deer'?.81:1.04,scene)
   }
   if(w.trade&&arrived!==w.trade&&w.trade.arrive-w.t<=1.5*Math.min(speed,3)){
    arrived=w.trade;voice('wagon',w.trade.stop,.78,.98,scene,0,w.trade.stop)
   }
   if(time-(last.get('ember')??-10)>6+Math.random()*1.8){
    const hearth=w.fires?.[0]||w.rooms.find(r=>(r.k==='hall'||r.k==='forge')&&r.hot>w.t&&r.last>w.t-12);
    if(hearth){voice('ember',hearth.p,.41,.81+Math.random()*.23,scene);last.set('ember',time)}
   }
   lift(w,speed);
   rainfall(w.weather?.rain)
   if(time>=water){
    const splash=w.fx.find(e=>e.id>seen&&e.type==='splash');
    if(splash){voice('water',splash.p,.68,1,scene);water=time+.8}
    else{
     const spring=w.cells.find(c=>c.spring&&c.wet);
     if(w.wheel||spring){
      voice(w.wheel?'water':'drip',w.wheel?w.get('mill')?.p??19:spring.p,.43,.81+Math.random()*.23,scene);
      water=time+(w.wheel?1.9:3.3)+Math.random()*2.2
     }
    }
   }
   seen=w.serial
  }
  return {play,enable,hear,strike,sleep,wake,get closed(){return ac.state==='closed'}}
 }

 return {open,make,actionCue,kinds:Object.keys(cues)}
})();
if(typeof module!=='undefined')module.exports=MountainSound;
