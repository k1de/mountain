'use strict';
(()=>{
const {tr,days,message}=MountainText;
const $=id=>document.getElementById(id),qa=s=>[...document.querySelectorAll(s)],board=$('world'),game=$('game');
const {X,Y,clamp,DAY,SEASON_DAYS,DT,cell,items,roles,seasons,titles,purpose}=Mine;
const {fl,fy,cx,F,STEP}=Paint;
let w,mode='hand',pin=null,speed=1,before=1,sound=null,loud=false,acc=0,last=0,stamp=0,down=null,lock=false,prevFocus=null,toastEnd=0,ruin=0,history=[];
let rescueMode=false;
const undoStack=[];
// Copy the state graph together with the selection, preserving references between
// jobs, rooms and people. The route cache can always be rebuilt from terrain.
function checkpoint(){return structuredClone({world:{...w,graph:null},pin})}
function restore(snapshot){
 w=Object.assign(Object.create(Mine.World.prototype),snapshot.world);
 w.graph=new Map();pin=snapshot.pin;
 $('info').replaceChildren();$('toast').hidden=true;
 hideTip();refreshMouse();hud();render()
}
function revertGrab(){
 if(down?.snapshot&&!speed)restore(down.snapshot);
 else w.release(-1,true)
}
function forgetUndo(){undoStack.length=0;$('undo').hidden=true}
function undo(){
 if(speed||lock)return;
 if(down){cancel();return}
 if(!undoStack.length)return;
 restore(undoStack.pop());$('undo').hidden=!undoStack.length;cue('click')
}
// Real points in regular runs. Loading an episode only advances time.
const episodes={
 flood:['369',989,'Спасти Тильду','Затопленная шахта'],
 wagon:['76',1085,'Ось у ворот','Никто не видит телегу'],
 salvage:['23',1034,'После потопа','Гномы меняют грибные полки'],
 drought:['8',504,'Пустая кладовая','Летняя засуха · полейте грибницу'],
 rats:['53',634,'Крысы в кладовой','Спасти запасы'],
 fire:['2',1445,'Пожар в кузнице','Сохранить уголь'],
 cable:['6',1334,'Обрыв троса','Вернуть подъёмник в строй']
};
let mouse={x:0,y:0,p:0,inside:false,valid:false},painted=0;
const clock=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
const glyphs={
 drain:['','      ww','      vv','      vv','   v  vv  v','   vv vv vv','    vvvvvv','     vvvv','      vv','',' uuuuuuuuuuuu',' bbbbbbbbbbbb',' ubububububub',' bbbbbbbbbbbb'],
 wrath:['          or','         yor','        yyor','       ywyor','      ywyo','     ywwyo','    ywwwyyyyyr','   yyyyoowyyr','       rwyy','      royyo','     royyo','     ryo','    ryo','    yo','   y'],
 grace:['       y','       w','  g    w    g','   ww gyg ww',' g  gwwwwwg  g','  gwwwwwwwwwg','    gwyywgg','     gwwg','    gwggwg','   gg  g gg','  g    w   g','       y','       g'],
 hand:['      ww','     wccw','     wccw','     wccwww','     wccwccww','  ww wccwccwco',' wccwwccwccwcow',' wocccccccccccw','  wocccccccccow','  wocccccccccow','   wocccccccom','    wooocccom','     mmmmmm','     yyyyyy','     aaaaaa'],
 mountain:['          aa','         ayya','        ayyaya','   aa  ayyyaaya  aa','  ayyaaywwwwayyaaaya',' aywwyywwcwwwwywwyyaa',' ayywwwccycwccwwwcyya','aaybcwccyycbbccwccbyya','aybbccbyyyccbbccbcbbyya','ybbccbyayybcbbbcbbcbbby','bbccbyayybbccbbccbbbcbb','bcbbyaaybbbbccbbcbbbbbb','aaaayyyaaayyyaaaayyyaaa'],
 mute:['       u','      uu','     uuu','    uuuu',' uuuuuuu  u   u',' uuuuuuu   u u',' uuuuuuu    u',' uuuuuuu   u u',' uuuuuuu  u   u','    uuuu','     uuu','      uu','       u'],
 full:['',' uuuuu   uuuuu',' u           u',' u           u',' u           u',' u           u','','','',' u           u',' u           u',' u           u',' u           u',' uuuuu   uuuuu'],
 share:['       uu','      uuuu','     uu  uu','    uu uu uu','   uu  uu  uu','       uu','       uu',' uu    uu    uu',' uu    uu    uu',' uu    uu    uu',' uu          uu',' uu          uu',' uuuuuuuuuuuuuu','  uuuuuuuuuuuu'],
 help:['','    uuuuuu','  uu      uu',' u   uuu    u',' u      u   u',' u      u   u',' u    uu    u',' u    u     u',' u          u',' u    u     u','  uu      uu','    uuuuuu'],
 hammer:['','      yyy','     ywwwy','    ywwwwwa','   yyyywwwwa','   aaayaawwwa','     aa aaawa','    aa    aa','   aa','  aa',' aa','aaa','aa'],
 book:['','  aaaaaaaaaaa',' ammaaaaaaaaay',' amrrrrrrrrrra',' amrrryyyrrrra',' amrrryyyrrrra',' amrrryyyrrrra',' amrrrrrrrrrra',' amrrrrrrrrrra',' amrrrrrrrrrra',' amrrrrrrrrrra',' amyyyyyyyyyya',' accccccccccca',' aaaaaaaaaaaa'],
 bread:['','','','      aaa','    aayyyaa','   aayccyyaa','  ayywaayyyya',' ayyyyaayycyaa',' aycyyyyaayyaa',' aaycaayyyyaaa','  aayyyyaaaa','   aaaaaaaa'],
 coal:['','','','       uu','     uubbu','    ubbaabb','    ubbbbbb uu','  uuuubbbbuubbu',' ubbbbbbuubbbbb',' ubbbbbbuubbbbb',' bbbbbbbbbbbbbb','  bbbbbbbbbbbb'],
 ore:['','','','       yy','     yycca','    yyccaao','    yaaaaao yy','  yyyyaaaoyycca',' yccaaaoyyaaaao',' yaaaaaooaaaaoo',' aaaaaoooaooooo','  oooooooooooo']
};
function icon(el,name){
 if(!el||el.dataset.ready===name)return;
 el.dataset.ready=name;
 const a=document.createElement('canvas'),p=glyphs[name];a.width=p?Math.max(...p.map(l=>l.length)):16;a.height=p?p.length:16;
 const c=a.getContext('2d'),colors={v:'#78e5fa',g:'#68deb0',w:'#fffbea',o:'#bb5739',c:'#ffe2ae',u:'#c9ccda',y:'#ffcc59',a:'#bc703d',m:'#612539',b:'#475775',r:'#bd3b31'};
 if(p)p.forEach((row,y)=>[...row].forEach((ch,x)=>{if(colors[ch]){c.fillStyle=colors[ch];c.fillRect(x,y,1,1)}}));
 else if(name==='person')Gora.dwarf(c,'red','idle',8,16);
 else Gora.frame(c,name==='sun'||name==='moon'?name:'icon.'+name,0,0);
 el.replaceChildren(a)
}
function face(d){
 const a=document.createElement('canvas');a.width=a.height=16;
 Gora.dwarf(a.getContext('2d'),d.color,'idle',8,16,d.id*200);return a
}
function audioIcon(){
 icon($('audio').firstElementChild,loud?'sound':'mute');
 $('audio').setAttribute('aria-pressed',String(loud))
}
function soundFault(){
 loud=false;
 try{sound?.enable(false)}catch{}
 audioIcon();toast(tr('Звук недоступен · нажмите на динамик ещё раз'))
}
function cue(type,p){if(loud)try{sound.play(type,p)}catch{soundFault()}}
function strike(d){if(loud)try{sound.strike(d)}catch{soundFault()}}
function toggleAudio(){
 try{
  if(!sound||sound.closed)sound=MountainSound.open();
  loud=!loud;sound.enable(loud,()=>toast(tr('Звук включён')));audioIcon();
  if(!loud)toast(tr('Звук выключен'))
 }catch{soundFault()}
}
function wakeAudio(gesture=false){
 if(!loud||document.hidden)return;
 try{
  if(sound.closed){sound=MountainSound.open();sound.enable(true)}
  else sound.wake(gesture)
 }catch{soundFault()}
}
function toast(text,untilPlay=false){$('toast').toggleAttribute('data-until-play',untilPlay);$('toast').hidden=false;$('toast').textContent=text;toastEnd=performance.now()+2400}
const minerals={gold:'Золото',crystal:'Кристаллы',fuel:'Уголь',ore:'Руда'};
function veinHint(plan){
 if(!plan)return tr('Руда не поместится · нужна порода');
 const {current,next,amount}=plan;
 const name=next==='empty'?tr('Убрать жилу'):tr(minerals[next]);
 return current?tr(minerals[current])+' × '+amount+' → '+name:tr('Создать жилу')+' · '+name+' × '+amount
}
function sourceInfo(c){
 const task=c.stopLeakTask;
 return tr('Природный ключ')+' · '+(task?tr('Заделка · ')+progress(task):tr('Гномам нужен блок и подход к воде'))
}
function focusFire(room){
 const sites=room?w.fires.filter(f=>w.at(f.p)===room):w.fires;
 return sites.find(f=>f.douseTask&&isDousing(f))||sites[0]
}
function isDousing(f){
 return w.people.some(d=>!d.gone&&d.job?.kind==='douse'&&d.job.site===f&&d.job.done>0)
}
function fireInfo(f){
 if(!f?.douseTask||!isDousing(f))return tr('Пожар · примените «Воду» или «Благодать»');
 return tr('Тушат огонь')+' · '+progress(f.douseTask)
}
function infoAt(p){
 const c=w.cells[p],v=w.veins.find(v=>v.p===p&&v.n),r=w.at(p);
 if(w.trade?.fault&&Math.abs(w.trade.stop-p)<=1)return tr('Сломана ось · перенесите гнома к телеге');
 if(r?.damage)return tr(titles[r.k])+' · '+({broken:tr('нужен ремонт'),ruined:tr('нужен разбор'),empty:tr('нужна новая обстановка')})[r.damage];
 if(c.blaze)return fireInfo(c.blaze);
 if(c.natural)return sourceInfo(c);
 if(c.drain)return tr('Сток открыт');
 if(c.spring)return tr('Родник · нажмите на струю, чтобы перекрыть');
 if(c.pressure)return tr('Водоносный пласт · за стеной вода');
 if(c.rubble)return tr('Завал · выберите «Проход»');
 if(w.shaftGaps?.has(p))return c.rebuildTask?tr('Ремонт лестницы')+' · '+progress(c.rebuildTask):tr('Лестница снята · гномы вернут её при необходимости');
 if(c.bridge)return tr('Мостки · безопасная переправа');
 if(r)return tr(titles[r.k])+' · '+tr(purpose[r.k]);
 if(v)return tr(minerals[v.k])+' × '+v.n;
 if(c.ladder)return tr('Шахта · ')+(w.get('lift')&&X(p)===w.shaft?tr('работает подъёмник'):tr('лестница'));
 return c.cave?({grove:tr('Сад мицелия'),lake:tr('Подземное озеро'),tomb:tr('Склеп'),ruin:tr('Старый механизм'),geode:tr('Кристальная пещера'),vault:tr('Заброшенный склад')})[c.cave]:c.open?Y(p)?tr('Штрек'):tr('Дорога к воротам'):tr('Скальная порода')
}
function aliveFriend(c){return w.people.find(d=>!d.gone&&d.id===c.friend)}
function selectPin(target){pin=target;refreshInfo();hideTip()}
function workTitle(job){
 if(!job?.team)return message(job?.title);
 return message(job.title)+' · '+progress(job.team)
}
function taleInfo(f){
 const vigil=f.stage==='vigil'||f.stage==='thaw';
 const note=f.stage==='sleep'?(f.glassTask?tr('Шлифовка')+' · '+progress(f.glassTask):tr('Гномы ищут хрусталь')):
  vigil?tr('Фонари')+' · '+f.lamps.length+' / 7':message(f.story.at(-1)?.text);
 return [tr('Белоснежка'),tr('Гостья из леса'),tr(SnowTale.tasks[f.task]),note,
  tr('Порций похлёбки')+' · '+f.meals*3+'\n'+tr('Поливов')+' · '+f.gardens]
}
function refreshInfo(){
 const box=$('info');box.hidden=!pin;if(!pin)return;
 const d=pin.d,cat=pin.cat,p=pin.tale?w.tale.p:d?.p??cat?.p??pin.p,c=w.cells[p],r=w.at(p);
 const key=pin.tale?'tale':cat?'cat'+cat.id:d?'d'+d.id:'p'+p;
 if(!box.firstChild||box.dataset.card!==key){
  box.innerHTML='<div class="head"><div><h3></h3><small></small></div><button class="exit" aria-label="'+tr('Открепить')+'">×</button></div><p></p><p></p><p class="dim"></p>';
  box.dataset.card=key;
  box.querySelector('.exit').onclick=()=>selectPin(null);if(d||cat)box.firstChild.prepend(cat?Paint.catFace(cat):face(d));
 }
 if(X(p)<16)box.classList.add('right');else if(X(p)>22)box.classList.remove('right');
 const kit=r&&w.upkeep(r);
 const floor=r&&w.cells.slice(r.p-2,r.p+3);
 const natural=floor&&floor.find(q=>q.natural);
 const material=cost=>Object.entries(cost).map(([k,n])=>tr(items[k])+' × '+n).join(' · ');
 const damage=kit&&(tr(w.equipment(r))+' · '+({broken:tr('нужен ремонт'),ruined:tr('под разбор'),empty:tr('нужна замена')})[r.damage]+
   '\n'+material(kit[3])+(r[kit[0]+'Task']?' · '+progress(r[kit[0]+'Task']):''));
 const roomState=r&&(r.burning?fireInfo(focusFire(r)):damage||(r.submerged?tr('Затоплено · работа остановлена'):'')||(w.incident?.room===r.k?tr(w.incident.why):r.grace>w.t?tr('Защита · работа ×1,6 · ')+Math.ceil(r.grace-w.t)+tr(' с'):r.curse>w.t?tr('Кара · работа ×0,5 · ')+Math.ceil(r.curse-w.t)+tr(' с'):r.k==='farm'&&r.irrigation>w.t?tr('Грядки политы до конца засухи'):r.k==='farm'&&r.soak?tr('Идёт полив · ')+Math.floor(r.soak)+tr(' из 20 с'):''));
 const parts=pin.tale?taleInfo(w.tale):cat?[
  tr(cat.name),cat.id?tr('Любопытная кошка'):tr('Кошка-охотница'),message(cat.note),
  tr('Друг · ')+(message(aliveFriend(cat)?.name)||tr('пока присматривается'))+tr('\nПоймано крыс · ')+cat.caught,message(cat.memory)
 ]:d?[
  message(d.name),tr(roles[d.role])+' · '+tr(d.trait)+(d.grace>w.t?tr(' · работа ×1,6 · ')+Math.ceil(d.grace-w.t)+tr(' с'):d.stun>w.t?tr(' · оглушён · ')+Math.ceil(d.stun-w.t)+tr(' с'):''),tr(d.gone)|| (w.held?.d===d?tr('В ладони'):d.air?tr('Нужна помощь · ')+Math.max(0,Math.ceil(Mine.RESCUE_SECONDS-d.air))+tr(' с'):workTitle(d.job)||message(d.thought)),
  d.gone?tr('Ушёл из крепости'):d.air?(d.sos?.heard?.size?tr('Тревогу услышали'):tr('Никто не видит · перенесите на сушу')):d.petUntil>w.t?tr('Рядом мурлычет ')+tr(d.petName):(message(d.job?.why)||'')+(d.cargo?' · '+tr(items[d.cargo.k])+' × '+d.cargo.n:'')+(d.sad>5?tr(' · тоскует'):d.joy>w.t?tr(' · радуется'):''),
  tr('Близкий гном · ')+(message(w.friend(d)?.name)||tr('ищет товарища'))+'\n'+message(d.story.slice(0,3).join('\n'))
 ]:r?[
  tr(titles[r.k]),r.level>1?tr('Улучшение ')+(r.level-1):tr('Зал · ярус ')+Y(p),tr(purpose[r.k]),
  roomState||(!w.safe(p)?tr('Проход перекрыт'):r.dryUntil>w.t?tr('Грибница пересохла'):r.k==='farm'?tr('Созрело грибов · ')+Math.floor(r.food):r.k==='store'?tr('Слитки ')+w.stock.metal+tr(' · Инструменты ')+w.stock.tool+tr(' · Золото ')+w.stock.gold:tr('Использований · ')+r.use),
  (c.drain?tr('Сток открыт'):natural?sourceInfo(natural):floor.some(q=>q.spring)?tr('Открыт родник · нажмите на струю'):r.grate?(w.t-r.lastDrain<1?tr('Вода уходит через решётку'):tr('Водосток проложен')):r.wetSince!==null?(w.reserved('grate'+r.p)?tr('Рабочий прокладывает сток'):tr('На полу вода · нужен сток')):tr('Раньше · ')+tr(r.was))+'\n'+(!w.working(r)?tr('Работа остановлена'):r.hot>w.t?tr('Горит жаровня'):tr('Светят лампы'))
 ]:[infoAt(p).split(' · ')[0],Y(p)?tr('Ярус ')+Y(p):tr('У ворот'),c.blaze||c.rubble?tr('Проход перекрыт'):c.natural?tr('Заделать ключ · выберите «Воду»'):c.spring?tr('Нажмите на струю, чтобы перекрыть источник'):c.wet?tr('Уровень воды · ')+c.wet+'/10':c.open?tr('Можно пройти'):tr('Здесь можно пробить проход'),c.memorial&&!c.blaze?tr('Спасатель · ')+message(c.memorial):infoAt(p),c.rail?tr('Ускоренный путь для перевозки'):c.prop?tr('Свод укреплён'):c.crack?tr('Свод треснул'):''];
 box.querySelectorAll('h3,small,p').forEach((e,i)=>{if(e.textContent!==parts[i])e.textContent=parts[i];e.hidden=!parts[i];e.style.whiteSpace='pre-line'})
}
function setMode(m){
 if(down||w.held)cancel();mode=m;
 qa('[data-tool]').forEach(e=>e.setAttribute('aria-pressed',String(m===e.dataset.tool)));
 if(m!=='hand')selectPin(null);hideTip();refreshMouse()
}
const devSpeeds=[25,50];
function tempo(n){
 if(down)cancel();
 if(n){
  before=n;forgetUndo();
  if(!speed)wakeAudio(true);
  if($('toast').hasAttribute('data-until-play'))$('toast').hidden=true
 }
 speed=n;
 $('fast').hidden=!devSpeeds.includes(n);
 if(!$('fast').hidden)$('fast').textContent='▶▶ ×'+n;
 qa('[data-speed]').forEach(e=>e.setAttribute('aria-pressed',String(+e.dataset.speed===n)));
 $('notice').textContent=speed?'':tr('Ⅱ  На паузе');cue('click')
}
function hud(){
 const alive=w.alive,stock=w.stock;
 $('notice').textContent=speed?(tr(w.alert)||''):tr('Ⅱ  На паузе')+(before>1?' · ×'+before:'')+(rescueMode?' · '+tr(episodes.flood[2]):'');
 const crisis=w.incident;
 const victim=alive.filter(d=>d.air).sort((a,b)=>b.air-a.air)[0];
 if(victim)$('notice').textContent=(speed?'':'Ⅱ  ')+message(victim.name)+' · '+(victim.sos?.heard?.size?tr('Зовёт на помощь'):tr('Никто не видит'))+' · '+Math.max(0,Math.ceil(Mine.RESCUE_SECONDS-victim.air))+tr(' с');
 if(crisis&&!victim){
  const who=alive.find(d=>d.job?.incident===crisis);
  const action={rats:tr('ставит ловушки'),fire:tr('тушит огонь'),cable:tr('плетёт трос')}[crisis.kind];
  const hunter=crisis.kind==='rats'&&w.cats.find(c=>c.mood==='hunt'&&w.at(c.p)?.k==='store');
  const state=hunter? tr(hunter.name)+tr(' на охоте · осталось крыс ')+crisis.left:who?message(who.name)+' '+(who.job.done>0?action:tr('спешит на помощь')):tr('Нужна помощь');
  $('notice').textContent=(speed?'':'Ⅱ  ')+tr(crisis.title)+' · '+state
 }
 if(w.fires.length&&!victim){
  const fire=focusFire();
  $('notice').textContent=(speed?'':'Ⅱ  ')+fireInfo(fire)
 }
 $('notice').classList.toggle('crisis',!!crisis||!!w.fires.length);
 $('notice').classList.toggle('danger',!!victim||!!w.fires.length);
 // WebKit can cancel the click if its text node changes while the mouse is down.
 const name=message(w.name);
 if($('name').textContent!==name)$('name').textContent=name;
 $('day').textContent=tr('День ')+w.day;$('season').textContent=tr(seasons[w.season]);icon($('clock').firstChild,w.night?'moon':'sun');
 const bar=$('seasonTime'),pct=w.seasonProgress*100;
 bar.style.setProperty('--elapsed',pct.toFixed(2)+'%');
 bar.style.setProperty('--days',SEASON_DAYS);
 bar.style.setProperty('--tint',['#9acb74','#f8ce67','#ed9658','#8cccf2'][w.season]);
 const date=tr(seasons[w.season])+tr(' · день ')+w.seasonDay+tr(' из ')+SEASON_DAYS;
 const calendar=$('clock'),hint=date+'\n'+tr(w.forecast);
 if(calendar.dataset.hint!==hint){
  calendar.dataset.hint=hint;
  if(calendar.matches(':hover')&&!$('tip').hidden)panelHint(calendar)
 }
 bar.setAttribute('aria-valuenow',Math.floor(pct));
 bar.setAttribute('aria-valuetext',date);
 for(const [id,n] of Object.entries({population:alive.length,food:stock.food+stock.soup,fuel:stock.fuel,ore:stock.ore})){
  const counter=$(id).lastElementChild;
  if(counter.textContent!==String(n))counter.textContent=n;
  $(id).classList.toggle('low',id==='food'&&n<alive.length||id==='fuel'&&n<=2)
 }
 const z=w.plan;
 const plan=z?tr(titles[z.k]):tr('Крепость живёт');
 if($('plan').textContent!==plan)$('plan').textContent=plan;
 $('project').dataset.hint=z?tr(z.why)+' · '+tr(z.stage):tr('До нового замысла гномы пополняют запасы');
 $('project').querySelector('.rail span').style.width=(z?Math.min(1,.04+.3*z.materials/Math.max(1,z.stone+z.metal+z.wood+z.materials)+.66*z.work/z.need):1)*100+'%';
 $('deal').hidden=!w.trade;
 const a=w.trade;
 $('deal').classList.toggle('crisis',!!a?.fault);
 if(a){
  const f=a.fault;
  const time=Math.max(0,Math.ceil((f?.until??(a.arrived?a.end:a.arrive))-w.t));
  const helpers=alive.filter(d=>d.job?.kind==='axle');
  $('deal').textContent=f?tr('Сломана ось · ')+(helpers.length?(helpers.length===1?tr('Чинит ')+message(helpers[0].name):tr('Помогают ')+helpers.length)+' · '+(f.axleTask?progress(f.axleTask):'0%'):f.heard?.size?tr('Позвали на помощь'):tr('Никто не видит'))+' · '+time+tr(' с'):
   a.sold?tr('✓ Обмен завершён'):(a.arrived?tr('У ворот'):tr('В пути'))+' · '+tr(items[a.k])+' × '+a.n+' → '+tr(items[a.gift])+' · '+time+tr(' с')
 }
 if(!w.held&&w.status==='alive')refreshInfo();
 refreshChronicle();
}

function hideTip(){$('tip').hidden=true}
function tip(txt,x,y){
 if(!txt||lock){hideTip();return}
 const a=$('tip');if(a.textContent!==txt)a.textContent=txt;
 a.hidden=false;const u=game.clientWidth/640;
 a.style.left=clamp(x*u+13,5,game.clientWidth-a.offsetWidth-5)+'px';
 a.style.top=(y<65?y*u+18:y*u-a.offsetHeight-16)+'px'
}
function local(e){
 const r=board.getBoundingClientRect();
 return {x:640*(e.clientX-r.left)/r.width,y:360*(e.clientY-r.top)/r.height}
}
function movePointer(e){
 if(down&&down.id!==e.pointerId)return;
 const a=local(e);Object.assign(mouse,a,{inside:true});refreshMouse();
 if(down&&!w.held&&!down.spring&&down.obj&&(Math.hypot(a.x-down.x,a.y-down.y)>3||performance.now()-down.time>=270&&!down.cat)){
  if(w.grab(down.obj)){$('info').hidden=true;cue('click');refreshMouse()}
 }
}
function atCamp(x,y){
 const l=w.camp.level;
 return Math.abs(x-cx(w.shaft))<=[26,22,33,41,59][l]&&y>=F-[32,34,33,37,56][l]&&y<F
}
function progress(z){return Math.floor(100*z.work/z.need)+'%'}
function campHint(){
 const {level,project}=w.camp;
 const next=tr(Mine.stages[level+1]);
 return tr(Mine.stages[level])+tr(' · освоено ')+w.coverage+'%'+(next?' · '+next+(project?' '+progress(project):tr(' с ')+Mine.thresholds[level+1]+'%'):'')
}
function refreshMouse(){
 const {x,y}=mouse;
 // Include the lower rim of the grate in the floor hit area.
 const edge=mode==='drain'?4:3;
 const p=cell(clamp(Math.floor(x/16),0,39),clamp(Math.floor((y-F+STEP-edge)/STEP),0,5));
 const dist=d=>Math.hypot((d.sx??cx(d.p))-x,(d.sy??fy(d.p))-y-7);
 const near=w.alive.filter(d=>dist(d)<=9).sort((a,b)=>dist(a)-dist(b))[0];
 const visitor=w.visitor,atGlade=Paint.visitorAt(visitor,x,y);
 const cat=mode==='hand'&&w.cats.filter(a=>Math.abs(a.sx-x)<=7&&y>=a.sy-9&&y<=a.sy+1)
  .sort((a,b)=>dist(a)-dist(b))[0];
 mouse.tale=mode==='hand'&&w.tale?Paint.taleAt(w,x,y):null;
 mouse.cat=mouse.tale?null:cat||null;
 const c=w.cells[p];
 const box=w.drops.find(b=>b.p===p&&Math.abs(fy(p)-y-7)<10)||(p===w.box&&w.stock.food?c:null);
 const spring=mode==='hand'&&!mouse.tale&&c.spring&&!near&&!cat&&!box&&Math.abs(fy(p)-y-8)<13;
 mouse.p=p;mouse.person=mode==='hand'&&!cat&&!mouse.tale?near:null;mouse.spring=spring;mouse.path=null;mouse.cut=null;
 mouse.water=(mode==='spring'||spring)?w.waterPlan(p):null;
 // A tap can inspect a cat even when it walks in front of a draggable object.
 mouse.obj=mode==='hand'&&!mouse.tale?(near||box):null;
 if(w.held){
  board.className='hold';mouse.person=null;
  const to=w.landing(p),worker=w.held.d;
  const note=to<0?tr('Нельзя поставить здесь'):!w.safe(to)?tr('Глубокая вода'):worker?
   message(w.landingOrder(worker,to)?.title||'Снова на земле'):tr(items[w.held.box.k]);
  if(mouse.inside)tip(note,x,y);
  return
 }
 if(mode==='rift'){
  mouse.path=down?w.cutLine(down.p,p):[p];
  mouse.cut=w.cutPlan(mouse.path);
  if(down&&p!==down.p)down.dragged=true;
  // A dwarf can finish digging between pointer-down and pointer-up.
  // Never turn this gesture into a ladder toggle.
  if(down&&p===down.p&&(down.dragged||mouse.cut[0].action!==down.cut[0].action))
   mouse.cut=[{p,action:'skip',changed:true}]
 }
 board.className=spring?'over':mode!=='hand'?'aim':mouse.tale||mouse.cat||mouse.obj||w.at(p)||atCamp(x,y)?'over':'';
 const outlet=mode==='drain'?w.drainPlan(p):null;
 mouse.outlet=outlet;
 const vein=mode==='gold'?w.veinPlan(p):null;
 mouse.mineral=vein?.next;
 const valid=outlet||mouse.water?(outlet||mouse.water)!=='blocked':mode==='gold'?!!vein:mode==='heat'?c.open&&!c.rubble&&!c.blaze:mode==='rift'?mouse.cut.some(m=>m.action!=='skip'):true;
 mouse.valid=valid;
 let hint;
 if(mouse.tale)hint=mouse.tale==='apple'?tr('Убрать яблоко'):mouse.tale==='elder'?tr('Незваная гостья'):tr('Белоснежка')+' · '+tr(SnowTale.tasks[w.tale.task]);
 else if(mouse.water)hint=tr(w.waterHint(p));
 else if(mode==='hand')hint=cat?tr(cat.name)+' · '+message(cat.note):near?message(near.name)+' · '+(near.air?tr('На помощь!'):workTitle(near.job)||message(near.thought)):box?tr('Ящик · перетащить'):atGlade?tr(visitor.name):w.trade?.fault&&Math.abs(p-w.trade.stop)<=1||w.at(p)||c.cave||w.shaftGaps?.has(p)||c.natural||c.drain||c.memorial||c.blaze||c.rubble||w.veins.some(v=>v.p===p&&v.n)||c.pressure?infoAt(p):'';
 else if(mode==='drain')hint=tr(outlet==='close'?'Закрыть сток':'Открыть сток');
 else if(mode==='heat')hint=tr(w.heatHint(p));
 else if(mode==='rift')hint=tr(w.cutHint(mouse.cut));
 else if(mode==='gold')hint=veinHint(vein);
 if(mode==='wrath'||mode==='grace'){
  const sleeping=mode==='grace'&&w.tale&&SnowTale.canWake(w.tale,p)&&Paint.taleAt(w,x,y)==='girl';
  mouse.person=down?down.person:sleeping?null:near;
  mouse.p=mouse.person?.p??down?.p??p;
  const action=message(w.divineHint(mode,mouse.p,mouse.person));
  mouse.valid=!!action;
  hint=action||tr('Укажите на гнома, зал или свободный проход')
 }
 if(mode==='hand'&&!hint&&atCamp(x,y))hint=campHint();
 if(mouse.inside)tip(hint,x,y)
}
function up(e){
 if(!down||e.pointerId!==down.id)return;
 const pos=local(e);
 if(pos.x<0||pos.y<0||pos.x>=640||pos.y>=360){cancel();mouse.inside=false;return}
 const d=down;
 let changed=false;
 movePointer(e);const p=mouse.p;
 if(w.held){
  if(w.held.d)Paint.untrack(w.held.d);
  if(mouse.y<25||mouse.y>326||!w.release(p)){
   revertGrab();toast(tr('Нет опоры · вернул на место'))
  }else {
   changed=true;cue(w.cells[p]?.wet?'water':'thud',p);
   if(d.obj?.name&&d.obj.job)toast(message(d.obj.name)+' · '+workTitle(d.obj.job))
  }
 }else if(d.tale){
  if(d.tale==='apple'){
   if(mouse.tale==='apple'&&w.power('hand',w.tale.apple)){changed=true;cue('leaves',w.tale.apple)}
  }else selectPin(pin?.tale?null:{tale:true})
 }else if(d.water&&(d.p!==p||d.water!==mouse.water)){
  // A crew may have plugged the spring between pointer-down and pointer-up.
  toast(tr('Цель изменилась · нажмите ещё раз'))
 }else if(d.spring){changed=w.power('spring',p);if(changed)cue('drip',p)}
 else if(mode==='hand'){
  if(d.cat){
   if(pin?.cat!==d.cat&&!['nap','curl'].includes(d.cat.mood))cue('mew',d.cat.p);
   selectPin(pin?.cat===d.cat?null:{cat:d.cat})
  }
  else if(d.obj?.name)selectPin(pin?.d===d.obj?null:{d:d.obj});
  else if(atCamp(mouse.x,mouse.y))plan();
  else if(w.trade?.fault&&Math.abs(p-w.trade.stop)<=1)plan();
  else if(w.at(p)||w.cells[p].cave||w.shaftGaps?.has(p)||w.cells[p].natural||w.cells[p].drain||w.cells[p].blaze||w.cells[p].wet||w.veins.some(v=>v.p===p&&v.n)||w.cells[p].memorial)selectPin({p});
  else selectPin(null)
 }else if(mode==='wrath'||mode==='grace'){
  const target=d.person;
  const result=message(w.divineHint(mode,p,target));
  if(w.divine(mode,p,target)){changed=true;toast(result);cue(mode==='wrath'?'wrath':'grace',d.p);if(target){Paint.untrack(target);selectPin({d:target})}else if(w.at(d.p))selectPin({p:d.p})}
  else toast(tr('Выберите гнома, зал или открытый проход'))
 }else if((mode==='drain'&&(d.p!==p||d.outlet!==mouse.outlet))||
          (mode==='gold'&&(d.p!==p||d.mineral!==mouse.mineral))){
  toast(tr('Цель изменилась · нажмите ещё раз'))
 }else if(mouse.valid){
  if(w.power(mode,p,mouse.path||[p])){changed=true;cue(({drain:w.cells[p].drain?'water':'drip',spring:w.cells[p].spring?'water':'drip',gold:d.mineral==='gold'?'coin':d.mineral==='empty'?'stone':'chips',heat:w.cells[p].blaze?'crack':'steam',rift:'stone'})[mode],p)}
 }else toast($('tip').textContent);
 if(changed)w.claim();
 if(changed&&d.snapshot&&!speed){
  undoStack.push(d.snapshot);
  if(undoStack.length>32)undoStack.shift();
  $('undo').hidden=false
 }
 down=null;hideTip();hud();board.className=mode==='hand'?'':'aim';if(mode!=='hand')refreshMouse()
}
function cancel(){if(w.held)revertGrab();down=null;hideTip();board.className=''}
board.onpointerdown=e=>{
 if(lock||down||e.button!==0||w.status!=='alive')return;
 board.setPointerCapture(e.pointerId);movePointer(e);
 down={...mouse,id:e.pointerId,time:performance.now(),snapshot:!speed&&(mode!=='hand'||mouse.obj||mouse.spring||mouse.tale==='apple')?checkpoint():null};hideTip()
};
board.onpointermove=movePointer;board.onpointerup=up;board.onpointercancel=board.onlostpointercapture=e=>{if(e.pointerId===down?.id)cancel()};
board.onpointerleave=()=>{mouse.inside=false;hideTip()};
board.oncontextmenu=e=>{e.preventDefault();cancel();setMode('hand');selectPin(null)};
window.onblur=cancel;
function panelHint(el){
 const r=el.getBoundingClientRect(),a=game.getBoundingClientRect();
 const head=el.closest('header');
 const y=head?head.getBoundingClientRect().bottom:r.top;
 tip(el.dataset.hint,(r.left-a.left)*640/a.width,(y-a.top)*360/a.height);
 if(!head||$('tip').hidden)return;
 const box=$('tip').getBoundingClientRect();
 for(const id of ['notice','deal']){
  const banner=$(id).getBoundingClientRect();
  if(box.left<banner.right&&box.right>banner.left&&box.top<banner.bottom){
   $('tip').style.top=(banner.bottom-a.top+6)+'px'
  }
 }
}
for(const el of qa('[data-hint]')){
 el.onpointerenter=()=>panelHint(el);
 el.onpointerleave=hideTip
}
function close(){
 if(!lock)return;
 lock=false;$('modal').hidden=true;$('body').replaceChildren();prevFocus?.focus?.({preventScroll:true});last=performance.now();hideTip()
}
function sheet(title){
 if(!lock)prevFocus=document.activeElement;
 cancel();lock=true;$('modal').hidden=false;$('modalTitle').textContent=title;
 $('body').replaceChildren();$('close').focus({preventScroll:true});$('body').scrollTop=0;return $('body')
}
function add(parent,k,txt,cls=''){let el=document.createElement(k);el.className=cls;el.textContent=txt;parent.append(el);return el}
function para(s,cls){return add($('body'),'p',s,cls)}
function actions(...pairs){
 const a=add($('body'),'div','','actions');
 for(const [text,fn,primary] of pairs)add(a,'button',text,'action'+(primary?' primary':'')).onclick=fn;return a
}
// The corner log mirrors the current world's journal, including paused edits and undo.
const chronicle=$('chronicle'),cornerKey='gora-pomnit.journalCorner';
const corners=['tl','tr','br','bl'];
let corner='',lastEntry,hasMargin;
try{
 const stored=localStorage.getItem(cornerKey);
 if(corners.includes(stored))corner=stored
}catch{} // file:// may have storage disabled.
function setCorner(value){
 corner=value;
 try{localStorage.setItem(cornerKey,value)}catch{}
 refreshChronicle()
}
function refreshChronicle(){
 const place=corner||(game.classList.contains('onlyLog')?'tl':'');
 if(!place){chronicle.hidden=true;return}
 const newest=w.events.at(-1);
 const margin=corner==='tl'?!!$('notice').textContent:corner==='tr'?!$('deal').hidden:false;
 if(!chronicle.hidden&&chronicle.dataset.corner===place&&newest===lastEntry&&margin===hasMargin)return;
 hasMargin=margin;
 chronicle.hidden=false;chronicle.dataset.corner=place;
 if(newest!==lastEntry){
  lastEntry=newest;chronicle.replaceChildren();
  for(const entry of w.events.slice(-3).reverse()){
   const row=add(chronicle,'div','');
   add(row,'time',clock(entry.t));
   const summary=add(row,'span','');
   add(summary,'strong',tr(entry.title)+'  ');summary.append(document.createTextNode(message(entry.text)))
  }
 }
 shadeChronicle()
}
// Hit testing always goes to the game. Dim the text as the cursor crosses the log.
function shadeChronicle(){
 if(chronicle.hidden)return;
 const x=mouse.x*game.clientWidth/640,y=mouse.y*game.clientHeight/360;
 const dx=x-chronicle.offsetLeft,dy=y-chronicle.offsetTop;
 chronicle.classList.toggle('clear',mouse.inside&&dx>=-3&&dy>=-3&&dx<=chronicle.offsetWidth+3&&dy<=chronicle.offsetHeight+3)
}
board.addEventListener('pointermove',shadeChronicle);
board.addEventListener('pointerleave',()=>chronicle.classList.remove('clear'));
new ResizeObserver(([entry])=>{
 chronicle.style.setProperty('--card-height',entry.target.offsetHeight+'px');
 shadeChronicle()
}).observe($('info'));
function journalOptions(body){
 const bar=add(body,'div','','journalOptions');
 const label=add(bar,'div','');
 add(label,'b',tr('Поверх игры'));add(label,'small',tr('Сменить угол · Shift + L'));
 const options=add(bar,'div','','group');
 options.setAttribute('role','group');options.setAttribute('aria-label',tr('Положение летописи'));
 for(const [key,name] of [['',tr('Выключить')],['tl',tr('Слева вверху')],['tr',tr('Справа вверху')],['bl',tr('Слева внизу')],['br',tr('Справа внизу')]]){
  const b=add(options,'button',key?'':tr('Выкл.'));
  b.dataset.corner=key;b.setAttribute('aria-pressed',String(corner===key));
  b.title=name;b.setAttribute('aria-label',name);
  if(key)add(b,'i','');
  b.onclick=()=>{close();game.classList.remove('onlyLog');setCorner(key)}
 }
 const only=add(body,'button',tr('Только летопись · Shift + H'),'action soloLog');
 only.onclick=()=>{close();hide(true)}
}
function journal(){
 const body=sheet(tr('Летопись горы')),m=w.metrics;
 journalOptions(body);
 para(message(w.name)+tr(' · День ')+w.day+' · '+tr(seasons[w.season])+' '+w.seasonDay+'/'+SEASON_DAYS+tr(' · Стройки ')+w.planCount+tr(' · Обмены ')+m.trade,'dim');
 para(tr(w.forecast),'dim');
 for(const e of [...new Set([...w.events,...w.annals,...(w.tale?.story||[])])].sort((a,b)=>b.id-a.id)){
  const r=add(body,'button','','row');add(r,'time',clock(e.t));const q=add(r,'span','');
  add(q,'strong',tr(e.title)+'  ');q.append(document.createTextNode(message(e.text)));
  r.onclick=()=>{close();selectPin(w.tale?.story.includes(e)?{tale:true}:{p:e.p});w.effect(e.p,'star')}
 }
}
function people(){
 const b=sheet(tr('Жители · ')+w.alive.length);
 for(const d of w.alive){
  const r=add(b,'button','','row');r.append(face(d));const g=add(r,'span','');
  add(g,'strong',message(d.name)+' · '+tr(roles[d.role]));g.append(document.createElement('br'));add(g,'small',d.air?tr('Нужна помощь'):workTitle(d.job)||message(d.thought));
  r.onclick=()=>{close();setMode('hand');selectPin({d})}
 }
 if(w.past.length){
  para(tr('Память крепости'),'dim');
  for(const former of [...w.past].reverse().slice(0,6)){
   const r=add(b,'div','','row');add(r,'strong',message(former.name));const g=add(r,'span',tr(former.reason));
   if(former.story?.length)add(g,'small',message(former.story[0]))
  }
 }
 para(tr('Кошки'),'dim');
 for(const cat of w.cats){
  const r=add(b,'button','','row');r.append(Paint.catFace(cat));
  const g=add(r,'span','');add(g,'strong',tr(cat.name));g.append(document.createElement('br'));add(g,'small',message(cat.note));
  r.onclick=()=>{close();setMode('hand');selectPin({cat})}
 }
}
function stores(){
 const b=sheet(w.home===w.cart?tr('Тележка с припасами'):tr('Кладовая'));para(tr('Только доставленные запасы. В верхней полосе грибы и готовые порции считаются вместе.'),'dim');
 for(const [k,v] of Object.entries(w.stock)){const r=add(b,'div','','row');add(r,'span',tr(items[k])[0].toUpperCase()+tr(items[k]).slice(1));add(r,'strong',v)}
 para(tr(w.land.name)+tr(' · Осталось в жилах'),'dim');
 for(const k of ['ore','fuel','gold','crystal']){
  const n=w.veins.reduce((sum,v)=>sum+(v.k===k?v.n:0),0);
  const r=add(b,'div','','row');add(r,'span',tr(items[k])[0].toUpperCase()+tr(items[k]).slice(1));add(r,'strong',n)
 }
}
function plan(){
 sheet(tr('Замысел крепости'));
 para(campHint());
 const crew=w.alive.filter(d=>d.job?.kind==='raise'&&d.job.p===d.p);
 para(tr('Освоено клеток под землёй · ')+w.camp.count+tr(' из ')+(w.cells.length-40)+tr('. Затопление и обвалы не уменьшают прогресс.'),'dim');
 if(w.camp.project&&!w.camp.project.paid){
  const a=w.camp.project.cost;para(tr('Для постройки у входа нужны блоки × ')+a.stone+tr(' и дерево × ')+a.wood+'.')
 }
 if(w.camp.project)para(crew.length?tr('На стройке · ')+crew.map(d=>message(d.name)).join(', ')+'.':tr('Гномы поднимутся к входу, когда освободятся.'));
 if(w.home===w.cart)para(tr('До постройки кладовой гномы носят добычу к тележке у входа.'),'dim');
 const z=w.plan;
 para(tr(w.land.name)+' · '+[tr('Без подземных озёр'),tr('Одно подземное озеро'),tr('Два подземных озера')][w.land.lakes],'dim');
 if(z){
  para(tr(titles[z.k])+' · '+tr(z.why));
  para(tr(z.stage)+tr(' · доставлено ')+z.materials+tr(' из ')+(z.stone+z.metal+z.wood+z.materials)+tr(' · построено ')+progress(z),'dim');
  if(z.stone||z.metal||z.wood)para(tr('Осталось доставить · ')+['stone','metal','wood'].filter(k=>z[k]).map(k=>tr(items[k])+' × '+z[k]).join(' · '));
 }else para(tr('Гномы выбирают новый замысел. Большие стройки зависят от запасов, событий и размера поселения.'));
 para(tr('Завершено строек и улучшений ')+w.planCount+tr(' · смен назначения ')+w.flips+tr(' · найдено тайников ')+w.known+'.','dim');
 if(w.trade?.fault)para(tr('Ось сломана. Перенесите гнома к телеге. Если никто не поможет, купцы починят её сами и уедут без обмена.'));
 if(w.trade)para(tr('Купцы ждут ')+tr(items[w.trade.k])+' × '+w.trade.n+tr('. Взамен дадут ')+tr(items[w.trade.gift])+'.')
}
function help(){
 sheet(tr('Об игре'));
 const title=para('');
 add(title,'strong',tr('Гора помнит'));
 add(title,'span',' · v'+document.querySelector('meta[name="version"]').content,'dim');
 para(tr('Гномы начинают с палатки, тележки с припасами и спальни под землёй. Они сами роют шахты, торгуют и строят крепость. Наблюдайте за ними или вмешивайтесь в жизнь поселения.'));
 para(tr('Палатка постепенно превращается в крепость. Гномы могут улучшить вход, когда освоят 10%, 22%, 36% и 50% подземных клеток. На каждом этапе нужны каменные блоки и дерево. Нажмите на вход «Ладонью», чтобы проверить ход стройки.'),'dim');
 para(tr('Выбирайте силы на панели или клавишами 1–8. Время указано для скорости ×1.'),'dim');
 for(const [k,v] of [
  [tr('1 · Ладонь'),tr('Перетащите гнома или груз. Подсказка покажет, чем гном может заняться на новом месте. Esc отменяет перенос.')],
  [tr('2 · Проход'),tr('Нажмите на породу, чтобы прорыть проход, или проведите по ней до 7 клеток. Нажмите в свободном проходе, чтобы поставить или убрать лестницу.')],
  [tr('3 · Вода'),tr('Нажмите на открытую клетку, чтобы пустить воду, и ещё раз, чтобы перекрыть родник. Нажмите на природный ключ, чтобы заделать его. Вода стекает по лестницам и тушит огонь. В засуху поливайте грибной сад 20 секунд.')],
  [tr('4 · Сток'),tr('Сток можно открыть на любой клетке, даже сухой или с родником. Он отводит воду, пока вы не закроете его повторным нажатием. Родник работает независимо.')],
  [tr('5 · Жар'),tr('Испаряет воду в одной клетке. Родник при этом остаётся открытым. Три удара по сухой клетке без защиты вызовут пожар, если между ударами пройдёт меньше 12 секунд. Огонь тушат «Вода» и «Благодать».')],
  [tr('6 · Жила'),tr('Нажимайте на клетку под землёй, чтобы менять ресурс по кругу — золото → кристаллы → уголь → руда → пусто. Смена ресурса сохраняет остаток. В залах, на лестницах и под завалами жилу создать нельзя.')],
  [tr('7 · Кара'),tr('Удар оглушает гнома на 10 секунд, в зале замедляет работу вдвое на 45 секунд, в проходе вызывает обвал. Если в кладовой завелись крысы, удар по кладовой прогонит их.')],
  [tr('8 · Благодать'),tr('Исцеляет гнома или защищает зал. Выбранный гном или все гномы в этом зале работают в 1,6 раза быстрее в течение минуты. «Благодать» также тушит огонь, расчищает завалы и укрепляет проходы. В воде появляются мостки.')]
 ]){
  const r=para('');add(r,'strong',k+'  ');r.append(document.createTextNode(v))
 }
 para(tr('На мостках безопасно. В воде глубиной 3–5 из 10 гномы идут медленнее, с 6 — теряют груз и начинают тонуть. Если уровень 6/10 держится хотя бы секунду, гном может ухватиться за соседнюю лестницу или мостки. На спасение есть 40 секунд.'));
 para(tr('Гномы могут заделать ключ сами, если у них есть каменный блок и безопасный подход к воде. Если обстановка пострадала, нажмите на зал «Ладонью», чтобы узнать, какие материалы нужны для следующего этапа работ.'));
 para(tr('Кошки ловят крыс, выбирают друзей и могут позвать на помощь. Нажмите на кошку «Ладонью» или выберите её в списке жителей.'));
 para(tr('Гномы видят на шесть клеток вдоль прохода и на два яруса по лестнице. Они передают тревогу друг другу. Если беду никто не заметил, «Ладонью» перенесите помощника к сломанной телеге или вытащите пострадавшего на сушу.'));
 para(tr('На паузе нажмите «Отменить», ⌘Z или Ctrl+Z. Можно отменить до 32 действий. Когда игра продолжится, история отмены очистится.'));
 para(tr('В летописи выберите угол для трёх последних записей. Shift + L меняет угол. Записи не мешают нажимать на объекты и перетаскивать их.'));
 para(tr('Нажмите на название поселения, чтобы открыть меню экспедиции. Кнопка «Поделиться» даёт ссылку на мир, а при запуске с диска — его код. Другой игрок начнёт с первого дня. Ваши действия не повторятся.'));
 para(tr('Пробел — пауза · H — скрыть панели · Shift + H — только летопись · F — полный экран · M — звук · L — летопись.'),'dim')
 para(document.querySelector('meta[name="author"]').content,'credits');
}

function randomSeed(){return crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}
function menu(){
 const b=sheet(tr('Новая экспедиция'));
 para(tr('Код мира задаёт рельеф, жилы, воду, климат и первых жителей. Повтор начнёт экспедицию с первого дня.'),'dim');
 const r=add(b,'div','','actions');const input=add(r,'input','');input.value=w.seed;input.maxLength=40;input.setAttribute('aria-label',tr('Код мира'));
 add(r,'button',tr('Начать по коду'),'action primary').onclick=()=>confirmNew(Mine.seedCode(input.value.trim()));
 actions([tr('Повторить этот мир'),()=>confirmNew(w.seed)],[tr('Случайная гора'),()=>confirmNew()]);
 if(history.length)para(tr('Последние экспедиции'));
 for(const e of history){const a=add(b,'button','','row');add(a,'span',message(e.name)+' · '+days(e.day)+' · '+message(e.cause));add(a,'small',tr('Повторить'));a.onclick=()=>confirmNew(e.seed)}
}
// Replay the original world from its seed. A bookmark includes no player actions.
function parseMoment(raw){
 if(raw==null)return null;
 const fields=raw.trim().split(':');
 if(fields.length>3||!fields.every((v,i)=>{
  const part=i===fields.length-1?/^\d+(?:\.\d+)?$/:/^\d+$/;
  return part.test(v)&&(!i||Number(v)<60)
 }))return null;
 const ticks=Math.floor(fields.reduce((t,v)=>t*60+Number(v),0)/DT);
 return Number.isSafeInteger(ticks)?ticks*DT:null
}
function worldLink(at=null){
 const u=new URL(location.href);
 u.search='';u.hash='';
 u.searchParams.set('seed',w.seed);
 if(at!==null)u.searchParams.set('t',at);
 return MountainText.applyTo(u).href
}
// Share a fresh start. Local file paths are private and won't work on other devices.
async function shareWorld(){
 hideTip();
 const hosted=location.protocol==='https:'||location.protocol==='http:';
 const value=hosted?worldLink():w.seed;
 const data={title:tr('Гора помнит')+' · '+message(w.name)};
 if(hosted)data.url=value;
 else data.text=tr('Код мира')+' · '+value;
 if(navigator.share){
  try{await navigator.share(data);return}
  catch(err){if(err.name==='AbortError')return}
 }
 try{
  await navigator.clipboard.writeText(value);
  toast(tr(hosted?'Ссылка скопирована':'Код мира скопирован'))
 }catch{
  if(lock)return;
  sheet(tr('Поделиться'));
  para(tr(hosted?'Скопируйте ссылку. Мир откроется с первого дня.':'Скопируйте код мира. Его можно ввести в меню экспедиции.'));
  const input=add(actions(),'input','');
  input.readOnly=true;input.value=value;
  input.setAttribute('aria-label',tr(hosted?'Ссылка на мир':'Код мира'));
  input.onclick=()=>input.select();
  input.focus();input.select()
 }
}
async function copyMoment(bar,button){
 const url=worldLink(w.t);
 try{
  await navigator.clipboard.writeText(url);
  button.textContent=tr('Ссылка скопирована')
 }catch{
  if(!bar.isConnected)return;
  let input=$('momentLink');
  if(!input){
   input=document.createElement('input');input.readOnly=true;input.id='momentLink';
   input.setAttribute('aria-label',tr('Ссылка на момент'));input.style.width='100%';
   bar.after(input)
  }
  input.value=url;input.focus();input.select();button.textContent=tr('Выделить ссылку')
 }
}
function devMenu(){
 const b=sheet(tr('Меню разработчика'));
 para(w.seed+' · '+clock(w.t)+tr(' · День ')+w.day+tr(' · Гномов ')+w.alive.length+tr(' · Строек ')+w.planCount,'dim');
 const fast=actions();
 const rates=add(fast,'div','','group');
 rates.setAttribute('role','group');rates.setAttribute('aria-label',tr('Ускорение времени'));
 for(const n of devSpeeds){
  const button=add(rates,'button','×'+n);
  button.dataset.devSpeed=n;
  button.setAttribute('aria-pressed',String(speed===n));
  button.onclick=()=>{close();tempo(n)}
 }
 const link=add(fast,'button',tr('Ссылка на момент · ')+clock(w.t),'action');
 link.id='moment';link.onclick=()=>copyMoment(fast,link);
 para(tr('Ссылка откроет эту гору на паузе. Действия игрока не повторяются.'),'dim');
 para(tr('Тестовые эпизоды откроются на паузе в отдельной экспедиции.'));
 for(const [key,[code,time,name,story]] of Object.entries(episodes)){
  const a=add(b,'button','','row episode');a.id=key==='flood'?'rescue':key==='drought'?'frost':key;
  add(a,'strong',tr(name));add(a,'span',tr(story)+' · '+clock(time));a.onclick=()=>confirmNew(code,key)
 }
}
function confirmNew(code,trial=false){
 if(w.status==='ruins')return start(code,trial);
 sheet(tr('Покинуть крепость?'));
 const where=trial?tr('«')+tr(episodes[trial][2])+tr('» на отметке ')+clock(episodes[trial][1]):code?tr('мир «')+code+tr('» с первого дня'):tr('случайную гору');
 para(tr('Текущая экспедиция завершится. Открыть ')+where+'?');
 actions([tr('Отмена'),close],[trial?tr('К эпизоду'):tr('Начать заново'),()=>start(code,trial),true])
}
function ruins(replay=false){
 const end=w.past.at(-1),q=sheet(tr('Очаг погас'));
 para(message(w.name)+' · '+days(w.day)+tr(' · Пик населения ')+w.popMax+tr(' · Стройки ')+w.planCount+tr(' · Обмены ')+w.metrics.trade);
 for(const d of w.past.slice(-3))para(clock(d.t)+' · '+message(d.name)+' · '+tr(d.reason),'dim');
 if(w.annals.length>1)para(message(w.annals.filter(e=>['Открытие','Первая ковка','Новый облик'].includes(e.title)).at(-1)?.text)||tr('Сохранились следы первых поселений.'));
 history.unshift({name:w.name,seed:w.seed,cause:end?.reason||'покинута',day:w.day});history.length=Math.min(5,history.length);
 actions([tr('Повторить этот мир'),()=>start(w.seed)],[tr('Новая экспедиция'),()=>start(),true]);
 const a=actions([tr('Остаться у руин'),close]);
 if(replay){add(a,'small',tr('Последняя отметка · ')+clock(w.t));return}
 add(a,'small',tr('Новая экспедиция через 30 с')).id='countdown';
 ruin=performance.now()+30000
}
function hide(onlyLog=false){
 const plain=onlyLog||!game.classList.contains('plain');
 game.classList.toggle('plain',plain);game.classList.toggle('onlyLog',onlyLog);
 $('restore').hidden=!plain;$('toast').hidden=true;hideTip();
 refreshChronicle();shadeChronicle()
}
function pausedMoment(){toast(tr('На паузе · ')+clock(w.t)+tr(' · Пробел для продолжения'),true)}
function switchLanguage(event){
 if(lock||down||!w)return;
 MountainText.toggle();
 try{window.history.replaceState(null,'',MountainText.applyTo(new URL(location.href)).href)}catch{}
 // Rebuild visible labels without advancing time or touching snapshots.
 lastEntry=null;$('info').replaceChildren();
 if(!$('toast').hidden&&$('toast').hasAttribute('data-until-play'))pausedMoment();
 else $('toast').hidden=true;
 hideTip();hud();
 if(pin&&w.status!=='alive')refreshInfo();
 if(event.detail)$('language').blur();
 if($('language').matches(':hover'))panelHint($('language'))
}
function full(){
 const action=document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.();
 action?.catch(()=>toast(tr('Используйте полноэкранный режим браузера')))
}
// Leave random launches unpinned so reloading the same address creates a new mountain.
function updateAddress({random=false,trial=false,at=null}){
 try{
  const u=new URL(location.href);
  if(random)u.searchParams.delete('seed');else u.searchParams.set('seed',w.seed);
  if(trial)u.searchParams.set('rescue',rescueMode?'1':trial);else u.searchParams.delete('rescue');
  u.searchParams.delete('time');
  if(at===null)u.searchParams.delete('t');else u.searchParams.set('t',at);
  window.history.replaceState(null,'',MountainText.applyTo(u).href)
 }catch{} // A local file may not allow replaceState.
}
async function seekTo(at){
 // Yield between batches on long runs. Only the simulator advances, no queued sounds.
 let label;
 while(w.t<at&&w.status==='alive'){
  const until=performance.now()+20;
  do{w.run(Math.min(12,at-w.t))}while(w.t<at&&w.status==='alive'&&performance.now()<until);
  if(w.t>=at||w.status!=='alive')break;
  if(!label){
   sheet(tr('Перемотка'));
   label=para('');actions([tr('Остановиться здесь'),close])
  }
  label.textContent=clock(w.t)+tr(' из ')+clock(at);
  await new Promise(resolve=>requestAnimationFrame(resolve));
  if(!label.isConnected)break
 }
 if(label?.isConnected)close();
 acc=w.t>0?DT-.00001:0;
 // A time link can land on the very tick the apple appears. Sync its hit area before input.
 if(w.tale)render();
 last=performance.now();hud();updateAddress({at:w.t});
 if(w.status==='ruins')ruins(true);
 else pausedMoment()
}
function start(seed,trial=false,at=null){
 close();forgetUndo();down=null;w=new Mine.World(seed||randomSeed());ruin=0;last=performance.now();acc=0;before=1;selectPin(null);$('info').replaceChildren();mouse.inside=false;
 setMode('hand');rescueMode=false;
 if(at!==null){
  tempo(0);hud();render();return seekTo(at)
 }
 if(trial){
  w.run(episodes[trial][1]);tempo(0);
  const target=trial==='flood'&&w.alive.find(d=>d.air);
  if(target)rescueMode={id:target.id};
  if(target)selectPin({d:target});
  if(trial==='salvage'){
   const room=w.rooms.find(r=>r.damage==='ruined'&&r.k==='farm');
   if(room)selectPin({p:room.p})
  }
  const trialIncident=['fire','rats','cable'].includes(trial)?w.incident:null;
  if(trialIncident)selectPin({p:trialIncident.p});
  toast(tr(trialIncident?.why)||({wagon:tr('Перенесите гнома к телеге, пока купцы не уехали.'),salvage:tr('Грибной сад после затопления. Проследите за ремонтом.'),flood:tr('Штрек затоплен! Что вы сделаете?'),drought:tr('Засуха. Еды и угля нет, грибница сохнет.')})[trial])
 }else{tempo(1);$('toast').hidden=true}
 hud();
 updateAddress({random:!seed,trial})
}
$('undo').onclick=undo;$('fast').onclick=()=>tempo(1);
$('notice').onclick=()=>{const f=w.alive.filter(d=>d.air).sort((a,b)=>b.air-a.air)[0];if(f){setMode('hand');selectPin({d:f})}else if(w.fires.length){setMode('hand');selectPin({p:focusFire().p})}else if(w.incident)selectPin({p:w.incident.p})};
 $('title').onclick=menu;$('close').onclick=close;$('modal').onclick=e=>{if(e.target===$('modal'))close()};
$('project').onclick=plan;$('deal').onclick=plan;$('help').onclick=help;$('full').onclick=full;$('population').onclick=people;
$('share').onclick=shareWorld;
$('journal').onclick=journal;$('restore').onclick=()=>hide();$('audio').onclick=toggleAudio;$('language').onclick=switchLanguage;
for(const id of ['food','ore','fuel'])$(id).onclick=stores;
for(const e of qa('[data-tool]'))e.onclick=()=>{setMode(e.dataset.tool);cue('click')};
for(const e of qa('[data-speed]'))e.onclick=()=>tempo(+e.dataset.speed===0&&speed===0?before:+e.dataset.speed);
document.addEventListener('keydown',e=>{
 if(!lock&&!speed&&(e.ctrlKey||e.metaKey)&&e.code==='KeyZ'&&!e.altKey&&!e.shiftKey){
  e.preventDefault();if(!e.repeat)undo();return
 }
 if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
 if(e.code==='Escape'){
  if(lock)close();else if(down||w.held)cancel();else if(game.classList.contains('plain'))hide();else{setMode('hand');selectPin(null)}
  return
 }
 if(e.code==='F2'){
  e.preventDefault();
  if(!lock)devMenu();else if($('modalTitle').textContent===tr('Меню разработчика'))close();
  return
 }
 if(lock){
  if(e.code==='Tab'){
   const els=qa('#modal button,#modal input');const i=els.indexOf(document.activeElement);
   els[(i+(e.shiftKey?-1:1)+els.length)%els.length]?.focus();e.preventDefault()
  }
  return
 }
 if(e.code==='Space'&&(e.target===$('language')||e.target===$('title')||e.target===$('share')))return;
 if(e.code==='Space'){e.preventDefault();tempo(speed?0:before)}
 if(/^Digit[1-8]$/.test(e.code))setMode(qa('[data-tool]')[+e.code.at(-1)-1].dataset.tool);
 if(e.code==='KeyH')hide(e.shiftKey&&!game.classList.contains('onlyLog'));if(e.code==='KeyF')full();if(e.code==='KeyM')toggleAudio();
 if(['KeyK','KeyL'].includes(e.code)){
  if(e.shiftKey)setCorner(corners[(corners.indexOf(chronicle.hidden?'':chronicle.dataset.corner)+1)%corners.length]);
  else journal()
 }
 if(e.code==='Slash')help()
});
let hiddenAt=null;
function leave(){
 if(hiddenAt===null)hiddenAt=performance.now();
 cancel();
 try{sound?.sleep()}catch{soundFault()}
}
function resume(){
 if(document.hidden)return;
 if(hiddenAt!==null){
  last=performance.now();
  if(ruin)ruin+=last-hiddenAt;
  hiddenAt=null
 }
 wakeAudio()
}
document.addEventListener('visibilitychange',()=>document.hidden?leave():resume());
window.addEventListener('pageshow',resume);
window.addEventListener('pagehide',leave);
window.addEventListener('focus',resume);
for(const type of ['pointerdown','pointerup','touchend','click','keydown'])document.addEventListener(type,()=>wakeAudio(true),{capture:true,passive:true});
function render(dt=0){
 const live=speed&&!lock&&!document.hidden&&w.status==='alive';
 const elapsed=live?dt*Math.min(1.4,1+.11*(speed-1)):0;
 Paint.draw(board,w,{elapsed,plain:game.classList.contains('plain'),onStrike:live&&loud?strike:null,time:Math.max(0,w.t+acc-DT),alpha:acc/DT,mode,mouse,hero:pin?.d?.id,cat:pin?.cat});
 painted++
}
const sounds=[];
function frame(ms){
 if(document.hidden||hiddenAt!==null){requestAnimationFrame(frame);return}
 sounds.length=0;
 const dt=clamp((ms-last)/1000,0,.25);last=ms;
 if(!lock&&speed&&w.status==='alive'){
  acc+=dt*speed;
  while(acc>=DT){acc-=DT;w.step(loud?sounds:undefined);if(w.status==='ruins'){acc=0;ruins();break}}
 }
 if(ruin&&$('countdown')){
  const left=Math.ceil((ruin-ms)/1000);
  if(left<=0)start();else $('countdown').textContent=tr('Новая экспедиция через ')+left+tr(' с')
 }
 if(down&&!w.held&&down.obj&&!down.cat&&!down.spring&&performance.now()-down.time>270&&w.grab(down.obj)){$('info').hidden=true;refreshMouse()}
 if(ms>toastEnd)$('toast').hidden=true;
 if(ms-stamp>=100||stamp===0){stamp=ms;hud();if(mouse.inside&&!lock&&!down)refreshMouse()}
 if(rescueMode&&speed&&!w.held&&!lock){
  const f=w.people.find(d=>d.id===rescueMode.id);
  if(!f||f.gone||!f.air&&w.safe(f.p)){
   toast(f&&!f.gone?message(f.name)+tr(' в безопасности!'):tr('Не удалось спасти гнома. Попробуйте ещё раз.'));
   rescueMode=false
  }
 }
 if(loud)try{sound.hear(w,!lock&&w.status==='alive'?speed:0,sounds)}catch{soundFault()}
 if(!lock||w.status==='ruins')render(dt);
 requestAnimationFrame(frame)
}
Gora.ready.then(async()=>{
 for(const e of qa('[data-icon]'))icon(e,e.dataset.icon);
 const query=new URL(location.href).searchParams;
 const key=query.get('rescue'),trial=key==='1'?'flood':Object.hasOwn(episodes,key)?key:false;
 const raw=query.get('t')??query.get('time'),at=parseMoment(raw);
 const code=query.get('seed')||(trial?episodes[trial][0]:null);
 await start(trial&&at===null?episodes[trial][0]:code,at===null&&trial,at);
 if(raw!==null&&at===null)toast(tr('Не удалось прочитать время · пример t=13:00'));
 else if(at===null&&!trial&&!query.has('test')&&!query.has('seed')){toast(tr('Нажмите на гнома, чтобы узнать его историю'));toastEnd=performance.now()+4500}
 render();
 if(query.has('test')){
  window.testGame={get w(){return w},get speed(){return speed},get hero(){return pin?.d},get frames(){return painted},start,tempo,refresh(){acc=DT-.00001;hud();render()},run(s){if(s>=DT)forgetUndo();w.run(s);this.refresh()},mode:()=>mode,expire(){ruin=performance.now()-1}};
 }
 requestAnimationFrame(frame)
})
})();
