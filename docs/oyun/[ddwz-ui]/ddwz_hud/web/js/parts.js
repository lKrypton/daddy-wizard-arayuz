// The twelve parts of the HUD: what they hold and how the game's messages fill them. Their look belongs to the styles.
import {node,div,set,icon,icons,plate,glint,present,sigil} from './draw.js';
import {say,swap,roll,reveal,isShown,enter,mark,play,glide,drain,follower} from './motion.js';
import {get,riding,parts as names} from './view.js';
import {chime} from './sound.js';
import {place as arrange,spec} from './layout.js';
import {town} from './town.js';

export const stage=document.getElementById('stage');
export const el=(selector,parent=stage)=>parent.querySelector(selector);
export const part={};
export const gauges=['hp','armour','mana','hunger','thirst'];
const coins=['galleon','sickle','knut'];
export const words={};
export const facts={}; // The last message of each kind.
const trial={}; // What the editor shows instead.
const seen=name=>trial[name]??facts[name];
const now=()=>performance.now();
const tint=name=>getComputedStyle(stage).getPropertyValue('--'+name).trim();

// Building

const build={
  vitals(box){
    const face=div(box,'map');
    node(face,'canvas','town').hidden=true;
    spec().draw.map(face);
    showTown(carried);
    const group=div(box,'gauges');
    for(const key of gauges){
      const gauge=div(group,'gauge '+key),own=colours[get('tint_'+key)];gauge.hidden=true;
      if(own)gauge.style.setProperty('--'+key,own);
      const value=div(gauge,'value');
      icon(value,key);node(value,'span');
      spec().draw.gauge(gauge,key);
    }
  },
  place(box){
    div(box,'location').hidden=true;
    const info=div(box,'info');
    for(const [key,mark] of [['weather'],['season','season'],['clock','clock'],['waypoint','target']]){
      const line=node(info,'span',key);line.hidden=true;
      if(mark)icon(line,mark);
      node(line,'span');
    }
  },
  voice(box){
    icon(box,'mic');
    for(let i=0;i<3;i++)node(box,'i');
    node(box,'span');
  },
  flight(box){
    for(const [key,mark] of [['speed','wind'],['height','height'],['breath','breath'],['sprint','sprint'],['energy','energy']])row(box,key,mark);
    for(const extra of extras.values())drawExtra(extra);
  },
  identity(box){
    const bio=div(box,'bio');
    div(bio,'name');div(bio,'role').hidden=true;
    const line=div(bio,'facts');
    node(line,'span','house');
    pouch(line,'money');pouch(line,'money vault');
    const tally=div(bio,'tally');
    for(const key of ['ident','online'])node(tally,'span',key).hidden=true;
    spec().draw.emblem(div(box,'emblem'));
  },
  compass(box){
    const strip=div(box,'strip'),band=div(strip,'band');
    const dirs=[words.north,words.east,words.south,words.west];
    // Three marks before north and three after it again, so a full turn never runs out of band.
    for(let i=-3;i<=11;i++){
      const at=(i+8)%8,main=dirs[at>>1],next=dirs[((at>>1)+1)%4];
      const group=div(band,'bearing');
      node(group,'em',at%2?'minor':'',at%2?(at%4===1?main+next:next+main):main);
      for(let j=0;j<9;j++)node(group,'i',j?j%3?'':'major':'first');
    }
    spec().draw.needle(div(box,'needle'));
    node(box,'b');
    for(let i=0;i<3;i++)glint(plate(band,'aim','-12 -12 24 24'),0,0,1);
  },
  hints(box){
    for(const key of ['bag','book','actions','belt']){
      const line=node(box,'span');
      node(line,'kbd');node(line,'span','',words[key]);
    }
  },
  lesson(box){
    const mission=div(box,'mission');mission.hidden=true;
    node(mission,'small');node(mission,'strong');node(mission,'span','',words.hint);
    div(box,'card').hidden=true;
  },
  spells(){},belt(){},potions(){},effects(){},purse(){},
  logo(box){node(box,'img').alt='';box.classList.add('blank')}
};
function pouch(parent,cls){
  const box=div(parent,cls);
  if(cls!=='money')icon(box,'vault').classList.add('chest');
  for(const key of coins){
    const coin=node(box,'span',key);coin.hidden=true;
    icon(coin,'coin');node(coin,'span');
  }
}
// One fact of the journey: a mark, a number and, where it can run out, how much is left.
function row(box,key,mark){
  const line=div(box,key);line.hidden=true;
  icon(line,icons[mark]?mark:'target');node(line,'span');
  node(node(line,'i','store'),'b').parentElement.hidden=true;
  return line;
}
let carried=!inGame; // The preview page has no game map below it.
export function showTown(on){
  carried=on||!inGame;
  const face=el('.town');
  if(carried&&!face.dataset.done){face.dataset.done=1;town(face)}
  face.hidden=!carried;
}
export function construct(){
  stage.replaceChildren();
  band.stop();turn=null;known='';
  for(const name of names){
    part[name]=node(stage,'section','part '+name);
    part[name].dataset.part=name;
    build[name](part[name]);
  }
  settle();
  for(const name of Object.keys(draw))if(seen(name))draw[name](seen(name));
}

// Parts that step back until something happens. A hold keeps them, a stir shows them for a moment.

const timers={},holds={};
let editing=false;
function rest(name){
  delete timers[name];
  part[name]?.classList.toggle('idle',get('part_'+name)==='auto'&&(editing||!holds[name]));
}
function stir(name,ms=6000){
  if(editing)return rest(name);
  clearTimeout(timers[name]);
  timers[name]=setTimeout(rest,ms,name);
  part[name].classList.remove('idle');
}
function hold(name,on){
  if(!!holds[name]===!!on)return;
  holds[name]=!!on;
  if(on)part[name].classList.toggle('idle',editing&&get('part_'+name)==='auto');else stir(name);
}
export function applyModes(){
  settle();
  for(const name of names){
    const off=name!=='vitals'&&(get('part_'+name)==='off'||concealed.has(name));
    part[name].hidden=off&&!editing||name==='purse'&&get('part_purse')==='in';
    part[name].classList.toggle('off',off);
    if(name!=='vitals'&&!timers[name])rest(name);
  }
  for(const key of ['numbers','role','house','money','weather','clock','waypoint','degrees','season','duty','ident','online','bank','mark','pulse','breath'])
    stage.classList.toggle('no-'+key,!get(key));
  stage.classList.toggle('mono',get('mono'));dye();
  for(const key of gauges)gaugeState(key);
  const now=['year','clock_from','clock_form','unit','sprint','energy','low','breath'].map(get).join();
  if(now===worded)return;
  worded=now;
  for(const name of ['player','vitals','needs'])if(seen(name))draw[name](seen(name));
}
let worded=''; // The choices that change what the lines say.
// The money stands beside the name or on its own.
function settle(){
  const own=get('part_purse')!=='in',home=own?part.purse:el('.facts',part.identity);
  const money=el('.money'),vault=el('.vault');
  if(!money||money.parentElement===home)return;
  home.append(money,vault);
}
// Another resource may put a part away for a while. The player's choice stays as it is.
const concealed=new Set();
export function conceal(name,on){
  if(!names.includes(name)||name==='vitals')return;
  on?concealed.add(name):concealed.delete(name);
  if(part[name])applyModes();
}
export function setEditing(on){
  editing=on;
  stage.classList.toggle('editing',on);
  for(const name of names){clearTimeout(timers[name]);delete timers[name]}
  applyModes();
}

// Gauges

const colours={red:'#fb8f7c',orange:'#f7a35f',gold:'#f1c873',green:'#9ad79f',teal:'#7fdcc6',blue:'#85d2ff',violet:'#cdb7f4',ivory:'#f6ead0'};
// Tells in one word which colours the player gave to the gauges.
export const palette=()=>gauges.map(key=>get('tint_'+key)).join();
function dye(){
  for(const key of gauges){
    const gauge=el('.gauge.'+key),own=colours[get('tint_'+key)];
    if(own)gauge.style.setProperty('--'+key,own);else gauge.style.removeProperty('--'+key);
  }
  const rim=colours[get('rim_tint')],face=el('.map');
  if(rim)face.style.setProperty('--gold',rim);else face.style.removeProperty('--gold');
  face.style.setProperty('--rim',get('rim_alpha')/100);
}

const moved={};
// The visible gauges make room for each other.
const rearrange=change=>glide([...part.vitals.querySelectorAll('.gauge')],()=>{change();spec().arrange?.(part.vitals)});
function gaugeState(key){
  const gauge=el('.gauge.'+key),mode=get('gauge_'+key),low=+gauge.dataset.value<=(get('low_'+key)||get('low'));
  const shown=mode==='on'||(mode==='low'||mode==='auto')&&low||mode==='auto'&&!!moved[key];
  gauge.classList.toggle('off',mode==='off');
  if(low&&!gauge.classList.contains('low')&&!gauge.hidden&&gauge.dataset.known){mark(gauge,'warn',900);chime('warn',key==='armour'?'warn':key)}
  gauge.dataset.known=1;
  gauge.classList.toggle('low',low);
  if(gauge.classList.contains('away')===!shown)return;
  gauge.classList.toggle('away',!shown);
  clearTimeout(gauge.leave);
  const settle=()=>rearrange(()=>gauge.classList.toggle('gone',!shown)); // Fades first, then gives its place away.
  if(shown)settle();else gauge.leave=setTimeout(settle,350);
}
function bar(key,value){
  const gauge=el('.gauge.'+key),first=gauge.dataset.value===undefined||!isShown(gauge),before=+gauge.dataset.value;
  if(gauge.dataset.value===String(value))return;
  const shown=present(value)&&(key!=='armour'||value>0);
  gauge.dataset.value=String(value);
  const amount=Math.min(100,Math.max(0,Number(value)||0)),change=first?0:amount-before;
  if(isShown(gauge)!==shown){
    if(!shown&&change)mark(gauge,'broken',700);
    reveal(gauge,shown,{y:0,wrap:rearrange});
  }
  roll(el('.value span',gauge),Math.round(amount));
  if(change<=-3)mark(gauge,'hit',620);else if(change>=5)mark(gauge,'heal',900);
  if(key==='hp'){
    const danger=shown&&amount<=get('danger');
    if(danger&&!stage.classList.contains('critical')){mark(stage,'alarm',1200);if(change)chime('danger')}
    stage.classList.toggle('critical',danger);
    margin(shown?amount:100);
    if(change<=-3)wince(-change);
  }
  spec().level(gauge,key,amount,first,change);
  if(!first){clearTimeout(moved[key]);moved[key]=setTimeout(()=>{moved[key]=0;gaugeState(key)},5000)}
  gaugeState(key);
}

// Compass

let turn=null; // Not cut at north, so the band always takes the short way round.
const band=follower(angle=>{
  const at=(angle%360+360)%360;
  el('.band').style.transform='translateX('+(-spec().compass*(at+135)).toFixed(1)+'px)';
});
// The way to the target hangs on the same band.
let target=false;
function aim(toward){
  target=toward;face();
  part.compass.querySelectorAll('.aim').forEach((n,i)=>{
    n.style.visibility=present(toward)?'visible':'hidden';
    if(present(toward))n.style.transform='translateX('+(spec().compass*(toward+135+360*(i-1))).toFixed(1)+'px) translateX(-50%)';
  });
}
// Straight ahead the pointer itself takes the colour of the target.
const face=()=>part.compass.classList.toggle('aimed',present(target)&&turn!==null&&get('mark')&&Math.abs(((target-turn+180)%360+360)%360-180)<4);
function compass({deg}){
  if(!Number.isFinite(deg))return;
  turn=turn===null?deg:turn+((deg-turn+180)%360+360)%360-180;
  band.to(turn);face();
  el('b',part.compass).textContent=Math.round(deg)%360+'°';
}

// Spells. The page counts the mana and the waiting time itself.

let known='',ticker,until=[],since=0;
function tick(){
  clearTimeout(ticker);
  const data=seen('spells')?.data;
  if(!data||stage.hidden)return;
  const time=now(),spent=time-since;
  const grown=data.regenIn>0?Math.max(0,1+Math.floor((spent-data.regenIn)/(data.regenMs||250))):0;
  const mana=present(data.mana)&&Math.min(100,data.mana+grown);
  bar('mana',mana);
  part.spells.querySelectorAll('.slot').forEach((slot,i)=>{
    const left=Math.max(0,Math.ceil((until[i]-time)/1000)),text=left?String(left):'';
    const count=el('b',slot);
    if(count.textContent!==text)count.textContent=text;
    slot.classList.toggle('spent',mana!==false&&mana<data.slots[i].cost);
    if(slot.classList.contains('cool')!==!!left){
      slot.classList.toggle('cool',!!left);
      if(!left){mark(slot,'back',800);chime('ready')}
    }
  });
  const busy=until.some(t=>t>time)||mana!==false&&mana<100;
  hold('spells',busy||!!data.practice);
  if(busy)ticker=setTimeout(tick,120);
}
export const resume=tick;

const draw={
  player({data}){
    const d=data||{},house=d.houseLabel||d.house&&words['house_'+d.house];
    say(el('.name'),d.name);
    const year=get('year')&&!d.role&&present(d.year)&&d.year+words.year_end;
    const role=el('.role'),fresh=role.textContent;
    if(say(role,[d.role||year,d.rank].filter(present).join('  ·  '))&&fresh||present(role.dataset.duty)&&role.dataset.duty!==String(!!d.duty))mark(role,'shift',900);
    role.dataset.duty=!!d.duty;role.classList.toggle('on-duty',!!d.role&&!!d.duty);role.classList.toggle('off-duty',!!d.role&&!d.duty);
    say(el('.ident'),present(d.ident)&&words.number+' '+d.ident);say(el('.online'),present(d.online)&&d.online+' '+words.people);
    say(el('.house'),house);
    document.body.dataset.house=d.house||'';
    reveal(el('.emblem'),!!house);
    stir('identity');
  },
  money({data,at}){fillPouch('.money',data,at);stir('identity');stir('purse')},
  bank({data,at}){fillPouch('.vault',data,at);if(data?.delta)stir('purse')},
  logo({image}){
    const picture=el('img',part.logo);
    picture.onerror=()=>part.logo.classList.add('blank');
    if(image)picture.src=image;
    part.logo.classList.toggle('blank',!image);
  },
  world({data}){
    where();sky();clock();
    document.body.dataset.night=!!data?.night;
  },
  vitals({data}){
    const v=data||{};
    bar('hp',v.hp);bar('armour',v.armour);
    where();
    clock();
    line('waypoint',v.waypoint&&v.waypoint.toLocaleString(document.documentElement.lang)+' '+words.metres);
    aim(v.waypoint?v.toward:false);
    speed(v.speed);
    line('height',present(v.height)&&v.height.toLocaleString(document.documentElement.lang)+' '+words.metres);
    if(!present(v.breath))deepest=0;
    deepest=Math.max(deepest,v.breath||0);
    measure('breath',present(v.breath)&&v.breath+' '+words.seconds,v.breath/deepest*100,v.breath<=5);
    const run=get('sprint'),power=v.sprint;
    measure('sprint',present(power)&&run!=='off'&&(run==='on'||power<98)&&!present(v.breath)&&Math.round(power),power,power<=20);
    journey();
    talk();
    hold('compass',!!v.waypoint||!!v.vehicle||present(v.height));
    hold('place',!!v.waypoint);
    ride(!!v.vehicle||present(v.height));
    if(stage.classList.contains('bare')===(v.radar!==false)){
      glide([...part.vitals.querySelectorAll('.gauge'),part.place,part.voice,part.flight],()=>{
        stage.classList.toggle('bare',v.radar===false);
        spec().arrange?.(part.vitals);arrange();
      });
      if(v.radar!==false)enter(el('.map'),0,0,320);
    }
  },
  needs(d){
    bar('hunger',d.hunger);bar('thirst',d.thirst);
    const mode=get('energy'),low=d.energy<=get('low');
    measure('energy',present(d.energy)&&(mode==='on'||mode==='low'&&low)&&d.energy,d.energy,low);
    journey();
  },
  voice({level,from}){
    talk();stir('voice');
    if(present(from)&&from!==level)mark(part.voice,'tuned',700);
  },
  compass,
  keys({keys}){
    part.belt.querySelectorAll('kbd').forEach((k,i)=>set(k,beltKey(i)));
    part.hints.querySelectorAll('kbd').forEach((k,i)=>{k.parentElement.hidden=!present(keys?.[i]);k.textContent=keys?.[i]||''});
    stir('hints',20000);
  },
  items(d){
    shelf('belt',d.list,5);
    shelf('potions',d.potions,4);
  },
  spells({data,at}){
    const box=part.spells,mission=el('.mission');
    reveal(mission,!!data?.practice,beside);lessonSpace();
    if(!data){clearTimeout(ticker);box.replaceChildren();known='';bar('mana',false);hold('spells',false);return}
    const ids=data.slots.map(s=>s.id).join('-');
    if(ids!==known){
      const old=known.split('-');
      box.replaceChildren();known=ids;until=[];
      data.slots.forEach((s,i)=>{
        const slot=div(box,'slot');
        spec().draw.slot(slot,i);
        node(slot,'i','wait');sigil(slot,s.id,tint('paper'),tint('edge'));node(slot,'b');node(slot,'kbd');
        if(old[i]!==String(s.id)&&old[0])enter(el('.sig',slot),0,10,260+i*60);
      });
    }
    const p=data.practice;
    if(p){
      if(set(el('small',mission),words.drill+'  '+p.step+' / '+p.total)&&isShown(mission))mark(mission,'step',700);
      say(el('strong',mission),p.label);
    }
    box.querySelectorAll('.slot').forEach((slot,i)=>{
      set(el('kbd',slot),data.slots[i].key);
      slot.classList.toggle('marked',!!p&&data.slots[i].label===p.label);
    });
    since=at-(data.age||0);
    const slots=[...box.children],ends=data.slots.map(s=>at+s.left);
    data.slots.forEach((s,i)=>{
      const left=ends[i]-now();
      if(left<=0||ends[i]-(until[i]||0)<400)return;
      const full=slots[i].full=Math.max(left,slots[i].full||0);
      drain(el('.wait',slots[i]),left/full,left);
      if(until.length)mark(slots[i],'cast',520);
    });
    until=ends;
    tick();
  },
  effects({data,at}){
    clearTimeout(fading);
    const box=part.effects,old=new Map([...box.children].filter(isShown).map(row=>[row.dataset.id,row]));
    const rows=(data||[]).map((e,i)=>{
      const id=String(e.id??e.label),bad=e.kind==='bad',known=old.get(id),row=known||div(box,'effect '+(bad?'bad':'good'));
      old.delete(id);
      if(!known){
        row.dataset.id=id;
        icon(row,bad?'bad':'good');node(row,'span','',e.label);node(row,'b');node(row,'time');
        enter(row,aside('effects'),0,320+i*50);
      }
      if(set(el('b',row),e.stacks>1&&'×'+e.stacks)&&known)mark(row,'more',600);
      return {row,end:present(e.left)&&at+e.left,total:e.total||e.left||1,time:el('time',row)};
    });
    const leave=row=>reveal(row,false,{wrap:change=>glide([...box.children],()=>{change();row.remove()})});
    for(const row of old.values())leave(row);
    (function count(){
      let again=false;
      for(const {row,end,total,time} of rows){
        if(!end||!row.isConnected)continue;
        const left=Math.ceil((end-now())/1000);
        if(left<=0){leave(row);continue}
        again=true;
        time.textContent=(left/60|0)+':'+String(left%60).padStart(2,'0');
        row.style.setProperty('--left',Math.min(1,left*1000/total).toFixed(3));
        row.classList.toggle('ending',left<=5);
      }
      if(again)fading=setTimeout(count,1000);
    })();
  },
  lesson({data,at}){
    clearTimeout(closing);
    const card=el('.card'),life=data&&Math.min(120000,Math.max(1,data.ttl||45000)),left=life&&at+life-now();
    const close=()=>reveal(card,false,beside);
    if(!data||left<=0)return void close();
    const fill=()=>{
      card.replaceChildren();
      sigil(node(card,'i'),data.kind==='alchemy'?55:data.kind==='expedition'?104:161,tint('paper'),tint('edge'));
      node(card,'strong','',data.title);node(card,'p','',data.body);
      const list=div(card,'options');
      for(const text of data.options||[])node(list,'span','',text);
      const thread=node(card,'b');
      thread.style.setProperty('--life',life+'ms');thread.style.setProperty('--gone',left-life+'ms');
      if(!get('calm')&&!matchMedia('(prefers-reduced-motion:reduce)').matches)return;
      thread.style.animation='none'; // Without motion the time left is shown in steps.
      (function step(){
        if(!thread.isConnected)return;
        thread.style.transform='scaleX('+Math.max(0,(at+life-now())/life).toFixed(3)+')';
        setTimeout(step,1000);
      })();
    };
    if(isShown(card))swap(card,fill,aside('lesson'),0);else{fill();reveal(card,true,{...beside,x:aside('lesson')})}
    lessonSpace();
    closing=setTimeout(close,left);
  }
};
let fading,closing,deepest=0;
const beside={y:0,wrap(change){change();lessonSpace()}};
function lessonSpace(){
  part.lesson.classList.toggle('blank',el('.mission').hidden&&el('.card').hidden);
}
function where(){
  const world=seen('world')?.data||{},name=world.place||world.region||seen('vitals')?.data?.zone;
  if(say(el('.location'),name))stir('place');
}
function sky(){
  const {weather:w,night}=seen('world')?.data||{},box=el('.weather');
  const sign=!words[w]?'':/SNOW|BLIZZARD|XMAS/.test(w)?'snow':/RAIN|THUNDER/.test(w)?'rain':/CLEAR$|SUNNY/.test(w)?(night?'moon':'sun'):w==='FOGGY'?'wind':'cloud';
  if(box.dataset.sky===sign+w)return;
  box.dataset.sky=sign+w;
  swap(box,()=>{
    box.replaceChildren();box.hidden=!sign;
    if(sign){icon(box,sign);node(box,'span','',words[w])}
  });
}
const travel={y:0,wrap(change){glide([...part.flight.children],change);journey()}};
function line(name,text){
  const box=el('.'+name),on=present(text)&&text!==0;
  if(on)set(el('span',box),text);
  reveal(box,on,part.flight.contains(box)?travel:undefined);
}
// A fact that runs out also shows how much of it is left.
function measure(name,text,share,low){
  const box=el('.'+name),fill=el('.store',box);
  line(name,present(text)&&String(text));
  fill.hidden=!Number.isFinite(share);
  fill.firstChild.style.transform='scaleX('+Math.max(0,Math.min(1,share/100||0)).toFixed(3)+')';
  if(low&&!box.classList.contains('low')&&!box.hidden)chime('warn');
  box.classList.toggle('low',!!low);
}
function speed(value){
  const box=el('.speed'),on=present(value),mph=get('unit')==='mph',text=el('span',box);
  if(on){
    if(!text.lastElementChild){node(text,'b');node(text,'small')}
    roll(text.firstChild,Math.round(mph?value*.6214:value),110);
    set(text.lastChild,words[mph?'mph':'kmh']);
  }
  reveal(box,on,travel);
}
const journey=()=>part.flight.classList.toggle('blank',![...part.flight.children].some(row=>!row.hidden));

// Facts of other resources stand with the ones of the journey.
const extras=new Map();
function drawExtra({id,label,value,share,icon:mark,low}){
  const name='extra-'+id,known=el('.'+name,part.flight);
  if(!known)row(part.flight,name+' extra',mark);
  measure(name,label||present(value)?[label,value].filter(present).join(' '):false,present(share)?share:NaN,low);
  journey();
}
export function extra(fact){
  const id=String(fact.id||'').replace(/[^\w-]/g,'');
  if(!id)return;
  if(fact.gone){
    extras.delete(id);
    const box=part.flight&&el('.extra-'+id,part.flight);
    if(box)reveal(box,false,{wrap(change){travel.wrap(change);box.remove();journey()}});
    return;
  }
  extras.set(id,{...fact,id});
  if(part.flight)drawExtra(extras.get(id));
}

// The clock of the school or the one on the wall.
let minute;
function clock(){
  clearTimeout(minute);
  const real=get('clock_from')==='real',now=new Date();
  const text=real?now.getHours()+':'+now.getMinutes():seen('vitals')?.data?.clock;
  if(real)minute=setTimeout(clock,(60-now.getSeconds())*1000+50);
  if(!text)return line('clock',false);
  const [h,m]=text.split(':').map(Number),two=n=>String(n).padStart(2,'0');
  line('clock',get('clock_form')==='short'?(h%12||12)+':'+two(m)+' '+words[h<12?'morning':'evening']:two(h)+':'+two(m));
  const season=seen('world')?.data?.season;
  line('season',real?now.toLocaleDateString(document.documentElement.lang,{day:'numeric',month:'long'}):words[season]);
}

// Riding may bring its own arrangement of the parts.
let saddle=()=>{};
export const onRide=fn=>{saddle=fn};
function ride(on){
  if(editing||riding.now===on)return;
  riding.now=on;
  if(get('ride'))saddle();
}

// The purse. Movements that follow each other add up while they are still in sight.
const flows={};
function fillPouch(name,data,at){
  const row=el(name),change=now()-at<500&&data?.delta;
  for(const key of coins){
    const coin=el('.'+key,row),on=present(data?.[key]);
    if(on)roll(coin.lastChild,data[key]);
    coin.hidden=!on;
  }
  row.classList.toggle('blank',!data);
  if(!change)return;
  const old=flows[name],sum=(old&&old.gain===change>0?old.sum:0)+change;
  old?.n.remove();
  const n=node(row,'b',change<0?'loss':'gain',change<0?'−':'+');
  flows[name]={n,sum,gain:change>0};
  for(const [i,worth] of [493,29,1].entries()){
    const many=Math.floor(Math.abs(sum)%[Infinity,493,29][i]/worth);
    if(!many)continue;
    const coin=node(n,'span',coins[i]);
    node(coin,'span','',many.toLocaleString(document.documentElement.lang));icon(coin,'coin');
  }
  n.addEventListener('animationend',e=>{if(e.target===n){n.remove();if(flows[name]?.n===n)delete flows[name]}});
  mark(row,change<0?'paid':'earned',900);
}

// The edge of the screen answers a blow and tells how near the end is.
const edge=document.getElementById('edge');
function margin(health){
  const step=!get('fx')||health>15?0:health>10?1:health>5?2:3,down=seen('vitals')?.data?.down;
  edge.dataset.step=down&&get('fx')?Math.max(2,step):step;
  edge.style.setProperty('--fx',get('fx')/100);
}
function wince(lost){
  const force=(lost>=25?.92:lost>=10?.7:.46)*get('fx')/100;
  if(force)play(edge.lastElementChild,[{opacity:force},{opacity:force*.6,offset:.25},{opacity:0}],lost>=25?900:620);
}
function talk(){
  const {level=0,range}=seen('voice')||{},talking=!!seen('vitals')?.data?.talking,box=part.voice;
  box.classList.toggle('blank',!present(range)&&!level&&!talking);
  box.classList.toggle('talking',talking);
  set(box.lastChild,present(range)?range+' '+words.metres:talking&&words.voice);
  box.dataset.level=level;
  box.querySelectorAll('i').forEach((n,i)=>n.classList.toggle('lit',i<level));
  hold('voice',talking);
}
const beltKey=i=>seen('keys')?.belt?.[i]??i+1;
// A place changes only when its own thing does, so the rest stands still.
function shelf(name,list,count){
  const box=part[name],text=JSON.stringify(list||false);
  if(box.dataset.list===text)return;
  const first=!box.dataset.list;
  box.dataset.list=text;
  box.classList.toggle('blank',!list?.length);
  if(!list?.length)return box.replaceChildren();
  while(box.children.length<count){
    const i=box.children.length;
    node(div(box,'ready'),count===5?'kbd':'i','',count===5?beltKey(i):'');
  }
  [...box.children].forEach((slot,i)=>{
    const item=list[i]||null,key=item?item.image||item.label||'?':'';
    slot.classList.toggle('empty',!item);
    if(slot.dataset.item!==key){
      slot.dataset.item=key;
      while(slot.children.length>1)slot.lastChild.remove();
      if(item)fillPlace(slot,item);
      if(item&&!first)enter(slot.children[1],0,12,340);
    }
    if(!item)return;
    const count=el('b',slot),before=+slot.dataset.count,many=item.count||1;
    slot.dataset.count=many;
    if(set(count,many>1&&many)&&!first&&before)mark(slot,many<before?'used':'gained',620);
  });
  stir(name);
}
function fillPlace(slot,item){
  const picture=node(slot,'img');picture.alt='';
  const fail=()=>{picture.hidden=true;const short=node(null,'em','',item.label?.slice(0,2));picture.after(short)};
  picture.onerror=fail;
  if(item.image)picture.src=item.image;else fail();
  delete slot.dataset.count;node(slot,'b');
}
// Which way a part comes in from: its own side of the screen.
const aside=name=>part[name].classList.contains('side-l')?-22:part[name].classList.contains('side-r')?22:0;

export function receive(action,message){
  message.at=now();
  if(action==='voice')message.from=facts.voice?.level;
  facts[action]=message;
  if(draw[action]&&!(action in trial)&&part.vitals&&!stage.classList.contains('swap'))draw[action](message);
}
// The editor shows a made up moment. Without one the real facts return.
export function pretend(moment){
  const touched=new Set([...Object.keys(trial),...Object.keys(moment||{})]);
  for(const key of Object.keys(trial))delete trial[key];
  for(const [key,value] of Object.entries(moment||{}))trial[key]={...value,at:now()};
  for(const key of touched)draw[key](seen(key)||{});
}
export const draws=action=>action in draw;
