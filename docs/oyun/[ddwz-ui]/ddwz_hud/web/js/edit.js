// The editor. The HUD itself is the preview: parts are dragged where they stand, the desk in the middle holds the rest.
import {node,div,set,present,plate,shape,trace,glint,arc,polar,icons} from './draw.js';
import {options,fields,parts as names,state,get,put,move,replace,undo,redo,canUndo,canRedo,forget,allowed,offered,
  spotOf,encode,decode,apply,riding} from './view.js';
import {part,stage,words,facts,pretend,setEditing,showTown} from './parts.js';
import {spec,screen,map,toBox,toPlace,inside,padOf,preset,isPreset,onPlace,hold,place,limit} from './layout.js';
import {post} from './app.js';
import {chime} from './sound.js';
import {enter,play,done} from './motion.js';

const room=document.getElementById('editor'),veil=document.getElementById('veil');
const say=key=>words[key]??key;
const together=new Set(); // Parts that move as one.
let tab='quick',chosen=null,gauge='hp',before,moving=false,moment='now',shownMap,frames={},desk,body,opened=false,note;
export const editorOpen=()=>opened;

const tabs={
  quick:()=>true,parts:()=>allowed('parts')||allowed('move'),gauges:()=>allowed('gauges'),
  facts:()=>allowed('gauges'),map:()=>true,look:()=>allowed('look'),feel:()=>allowed('look'),keep:()=>allowed('share'),guide:()=>true
};
const visibleTabs=()=>Object.keys(tabs).filter(name=>tabs[name]());

// Rows. Every setting is one line: its name and its value. Left and right change it, a double click takes it back.

function row(parent,kind,label){
  const line=div(parent,'row '+kind);
  line.tabIndex=0;
  node(line,'span','label',label);
  return line;
}
function shown(field,value){
  if(field.in){
    const kind=/^(part|gauge)_|^(sprint|energy)$/.test(field.key)?'mode_':/tint/.test(field.key)?'tint_':field.key+'_';
    return say(kind+value);
  }
  if(field.key.startsWith('low_')&&!value)return say('shared');
  return typeof value==='boolean'?say(value?'yes':'no'):value+(field.unit??(field.key==='edge'?'':'%'));
}
const steps=field=>field.in||('min' in field?null:[true,false]);
// Changes a value by one step. A list turns round, a number stops at its ends.
function nudge(key,by){
  chime('turn');
  const field=fields.get(key),list=steps(field),value=get(key);
  if(list)return put({[key]:list[(list.indexOf(value)+by+list.length)%list.length]});
  put({[key]:Math.max(field.min,Math.min(field.max,value+by*field.step))});
}
function setting(parent,key,label=say(key)){
  const field=fields.get(key);
  if(!allowed(field.group)||state.locked.has(key))return;
  const list=steps(field),line=row(parent,list?'choice':'slider',label);
  line.dataset.key=key;
  line.turn=by=>nudge(key,by);
  line.back=()=>put({[key]:state.base[key]});
  if(list){
    line.append(arrow(-1,line));
    node(line,'b','value');
    line.append(arrow(1,line));
    line.addEventListener('click',e=>{if(!e.target.closest('.arrow'))line.turn(1)});
  }else{
    const track=div(line,'track');
    div(track,'fill');div(track,'knob');
    node(line,'b','value');
    slide(track,field);
    track.addEventListener('lostpointercapture',outline);
    line.addEventListener('dblclick',line.back);
  }
  line.refresh=()=>{
    const value=get(key);
    set(line.querySelector('.value'),shown(field,value));
    line.classList.toggle('own',value!==state.base[key]);
    line.classList.toggle('on',value===true||value==='on');
    line.classList.toggle('none',value===false||value==='off');
    if(!list)line.style.setProperty('--at',(value-field.min)/(field.max-field.min));
  };
  return line;
}
function arrow(by,line){
  const mark=node(null,'i','arrow '+(by<0?'less':'more'));
  mark.addEventListener('click',()=>line.turn(by));
  return mark;
}
function slide(track,field){
  const read=e=>{
    const box=track.getBoundingClientRect(),at=Math.max(0,Math.min(1,(e.clientX-box.left)/box.width));
    const value=field.min+Math.round(at*(field.max-field.min)/field.step)*field.step;
    if(value!==get(field.key))put({[field.key]:value},'slide '+field.key);
  };
  const steers=['size_vitals','scale','edge'].includes(field.key); // These move the map as well.
  track.addEventListener('pointerdown',e=>{track.setPointerCapture(e.pointerId);if(steers)carry(true);read(e)});
  if(steers)track.addEventListener('lostpointercapture',()=>carry(false));
  track.addEventListener('pointermove',e=>{if(track.hasPointerCapture(e.pointerId))read(e)});
}
function action(parent,label,run,key){
  const line=row(parent,'action',label);
  if(key)node(line,'kbd','',key);
  line.addEventListener('click',run);
  return line;
}
// A choice that is picked directly instead of turned.
function pick(parent,cls,label,on,run,art){
  const line=div(parent,'pick '+cls);
  line.tabIndex=0;
  if(art)art(div(line,'art'));
  node(line,'span','label',label);
  line.refresh=()=>line.classList.toggle('chosen',on());
  line.addEventListener('click',()=>{chime('turn');run()});
  return line;
}
const title=(parent,key)=>node(parent,'h3','',say(key));

// A pair of fine pen strokes either side of the title.
function flourish(parent){
  const pen=plate(parent,'flourish','0 -16 160 32');
  trace(pen,'M2 0H116Q135 0 147 -8Q126 11 98 4',1);
  glint(pen,151,0,.8);
  glint(pen,73,0,.42);
}
function sign(box,name){
  const ring=plate(box,'halo','-54 -54 108 108');
  for(const a of [0,180]){
    trace(ring,arc(44,a+6,a+174),1);
    trace(ring,arc(48,a+52,a+128),1);
    glint(ring,0,a?44:-44,.76);
  }
  let ticks='';
  for(const pole of [0,180])for(let a=6;a<=48;a+=6)for(const angle of [pole-a,pole+a])
    ticks+='M'+polar(47,angle)+'L'+polar(a%30?49:52,angle);
  trace(ring,ticks,.9);
  badges[name](plate(box,'badge','-31 -31 62 62'));
}
// Each style is shown by the way it draws health and mana.
const badges={
  dial(pen){
    trace(pen,arc(22,8,352),5,'var(--faint)');
    trace(pen,arc(22,200,345),5,'var(--hp)');trace(pen,arc(22,45,160),5,'var(--mana)');
    glint(pen,0,-24,.9);
    shape(pen,'path',{d:'M0 -9L7 9L0 5L-7 9Z',fill:'currentColor'});
  },
  brush(pen){
    for(const [y,length,tint] of [[-15,1,'var(--hp)'],[1,.62,'var(--armour)'],[17,.8,'var(--mana)']])
      shape(pen,'path',{d:'M-28 -3Q-9 -9 20 -6L27 -7L22 -3L28 -1L19 1L25 4Q-6 2 -27 7L-24 3L-29 1Z',fill:tint,stroke:'var(--edge)',
        transform:'translate('+(-28+28*length)+' '+y+') scale('+length+' 1)'});
  },
  flask(pen){
    shape(pen,'path',{d:'M-18 9Q-8 4 0 9T18 9A19 19 0 0 1 -18 9Z',fill:'var(--hp)'});
    trace(pen,'M-7 -20V-10A20 20 0 1 0 7 -10V-20',2.4);
    shape(pen,'path',{d:'M-7 -21L-9 -29H9L7 -21Z',fill:'var(--gold)',stroke:'var(--edge)'});
    trace(pen,'M-11 3Q-10 -3 -5 -4',1.8);
  },
  stars(pen){
    trace(pen,'M-26 13L-10 -5L8 3L25 -16',1.4);
    for(const [x,y,size,tint] of [[-26,13,1,'var(--hp)'],[-10,-5,1.25,'var(--hp)'],[8,3,1,'var(--mana)'],[25,-16,1.3,'var(--gold)']])glint(pen,x,y,size,tint);
    trace(pen,'M-4 22Q12 25 24 12',1.2,'var(--gold)');
  }
};
const symbols={
  full:icons.sun,
  calm:'M13 2A10 10 0 1 0 22 15Q11 19 13 2ZM18 4V10M15 7H21',
  roam:'M3 21L8 8L21 3L16 16ZM8 8L16 16M3 21L12 12L21 3',
  bare:'M3 21Q6 13 16 9M6 16Q3 6 21 3Q19 20 9 17M10 12L10 8',
  mirror:'M2 8H22L17 3M22 16H2L7 21',
  stream:'M2 12Q12 -1 22 12Q12 25 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12ZM4 21L20 3'
};

// Pages

const pages={
  quick(box){
    if(allowed('style')){
      const group=div(box,'styles');
      group.dataset.key='style';
      for(const name of offered())
        pick(group,'style '+name,say('style_'+name),()=>get('style')===name,()=>put({style:name}),art=>sign(art,name));
    }
    if(allowed('move'))node(box,'p','drag',say('drag_hint'));
    if(allowed('parts')&&allowed('gauges')){
      title(box,'presets');
      const group=div(box,'presets'),line=div(box,'about');
      for(const [name,values] of Object.entries(options.presets)){
        if(values.flip&&!allowed('move'))continue;
        const one=pick(group,'preset',say('preset_'+name),()=>isPreset(values),()=>{preset(name,values);tell(say('preset_'+name))},
          art=>trace(plate(art,'icon'),symbols[name]));
        one.addEventListener('pointerenter',()=>set(line,say('about_'+name)));
        one.addEventListener('pointerleave',()=>line.refresh());
      }
      line.refresh=()=>{
        const now=Object.keys(options.presets).find(name=>isPreset(options.presets[name]));
        set(line,say('about_'+(now||'own')));
      };
    }
    setting(box,'scale');
  },
  parts(box){
    const list=div(box,'list'),side=div(box,'inspect');
    for(const name of names){
      const line=name==='vitals'?row(list,'choice',say('part_vitals')):setting(list,'part_'+name,say('part_'+name));
      if(!line)continue;
      line.dataset.part=name;
      line.addEventListener('focus',()=>choose(name));
      line.addEventListener('pointerdown',()=>choose(name));
      if(name==='vitals')line.turn=()=>{};
    }
    inspect(side);
  },
  gauges(box){
    const left=div(box,'list'),right=div(box,'inspect');
    title(left,'gauge_rules');
    for(const name of ['hp','armour','mana','hunger','thirst']){
      const line=setting(left,'gauge_'+name,say(name));
      if(!line)continue;
      const pick=()=>{if(gauge!==name){gauge=name;right.replaceChildren();measure(right);refreshEditor()}};
      line.dataset.gauge=name;
      line.addEventListener('focus',pick);line.addEventListener('pointerdown',pick);
    }
    for(const key of ['sprint','energy','breath'])setting(left,key);
    measure(right);
  },
  facts(box){
    const left=div(box,'list'),right=div(box,'list');
    title(left,'about_me');
    for(const key of ['role','duty','year','house','money','bank','ident','online'])setting(left,key,say('show_'+key));
    title(right,'about_way');
    for(const key of ['weather','season','clock','waypoint','mark','degrees'])setting(right,key,say('show_'+key));
    for(const key of ['clock_from','clock_form','heading','unit'])setting(right,key);
  },
  map(box){
    const left=div(box,'list'),right=div(box,'list');
    title(left,'map_look');
    setting(left,'map',say('when'));setting(left,'size_vitals',say('map_size'));setting(left,'zoom');setting(left,'upright');
    setting(left,'rim_tint');setting(left,'rim_alpha');
    title(right,'fit');
    for(const key of ['fit_x','fit_y','fit_size'])setting(right,key);
    action(right,say('fit_reset'),()=>put({fit_x:0,fit_y:0,fit_size:0},'fit'));
    action(right,say('repair'),()=>{post('repair');tell(say('repaired'))});
    node(right,'p','',say('fit_note'));
  },
  look(box){
    const field=fields.get('accent'),group=div(box,'accents');
    group.dataset.key='accent';
    for(const name of field.in){
      const one=pick(group,'accent',say('accent_'+name),()=>get('accent')===name,()=>{put({accent:name});go('look')},art=>art.dataset.accent=name);
      one.title=say('accent_'+name);
    }
    const list=div(box,'pair'),left=div(list,'list'),right=div(list,'list');
    if(get('accent')==='own')mixer(left);
    else for(const key of ['text','scale','alpha'])setting(left,key);
    for(const key of ['tone','contrast','mono'])setting(right,key);
  },
  feel(box){
    const left=div(box,'list'),right=div(box,'list');
    for(const key of ['fx','sound','bars','edge'])setting(left,key);
    for(const key of ['clicks','pulse'])setting(left,key);
    for(const key of ['calm','light','aim','wide','visible'])setting(right,key);
  },
  guide(box){
    const group=div(box,'legend');
    for(const [mark,key] of [['hp','hp'],['armour','armour'],['mana','mana'],['hunger','hunger'],['thirst','thirst'],['mic','part_voice'],
      ['good','sample_kind_good'],['bad','sample_kind_bad'],['target','waypoint'],['wind','show_speed'],['height','show_height'],
      ['breath','breath'],['sprint','sprint'],['energy','energy'],['season','show_season'],['vault','show_bank']]){
      const line=div(group,'sign '+mark);
      trace(plate(line,'icon'),icons[mark]);node(line,'span','',say(key));
    }
  },
  keep(box){
    const left=div(box,'list own'),right=div(box,'share');
    title(left,'layouts');
    state.saved.forEach((one,i)=>{
      const line=row(left,'layout',one.name);
      const label=line.firstChild,drop=node(line,'i','drop','×');
      drop.title=say('drop');
      drop.addEventListener('click',e=>{e.stopPropagation();state.saved.splice(i,1);store()});
      line.drop=()=>{state.saved.splice(i,1);store()};
      line.addEventListener('click',()=>{const found=decode(one.code);if(found){apply(found,'saved');tell(one.name)}});
      label.addEventListener('dblclick',()=>rename(line,one));
      line.rename=()=>rename(line,one);
    });
    if(!state.saved.length)node(left,'p','',say('no_layouts'));
    else node(left,'p','',say('layout_keys'));
    if(state.saved.length<6)action(left,say('keep_this'),()=>{
      state.saved.push({name:say('layout_name')+' '+(state.saved.length+1),code:encode()});store();
    });
    setting(left,'ride');
    title(right,'share');
    node(right,'p','',say('share_note'));
    action(right,say('copy'),()=>{copy(encode());tell(say('copied'))});
    const field=node(right,'input','code');
    field.placeholder=say('paste');field.spellcheck=false;field.maxLength=3000;
    const use=()=>{
      const found=decode(field.value);
      if(found){apply(found,'code');field.value='';tell(say('code_used'))}
      else if(field.value.trim())tell(say('code_bad'),true);
    };
    field.addEventListener('input',()=>field.classList.toggle('good',!!decode(field.value)));
    field.addEventListener('keydown',e=>{if(e.key==='Enter')use()});
    action(right,say('use_code'),use);
  }
};
// Everything about one gauge, and below it what holds for all of them.
function measure(box){
  node(box,'h3','',say(gauge));
  setting(box,'low_'+gauge,say('low_own'));setting(box,'tint_'+gauge,say('colour'));
  title(box,'for_all');
  for(const key of ['low','danger'])setting(box,key);
  setting(box,'numbers',say('show_numbers'));
}
// A colour of the player's own: a hue, how light it is, or its six letters.
const toRgb=(h,l)=>[0,8,4].map(n=>{
  const k=(n+h/30)%12,a=.72*Math.min(l,1-l);
  return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))));
});
function toHue([r,g,b]){
  const [x,y,z]=[r/255,g/255,b/255],high=Math.max(x,y,z),low=Math.min(x,y,z),d=high-low;
  const h=!d?0:high===x?(y-z)/d%6:high===y?(z-x)/d+2:(x-y)/d+4;
  return [(h*60+360)%360,(high+low)/2];
}
function mixer(box){
  const now=()=>['own_r','own_g','own_b'].map(get),paint=rgb=>put({own_r:rgb[0],own_g:rgb[1],own_b:rgb[2]},'mixer');
  let [hue,light]=toHue(now());
  const scale=(cls,label,share,turn)=>{
    const line=row(box,'slider mix '+cls,label),track=div(line,'track');
    div(track,'knob');
    line.turn=by=>turn(Math.max(0,Math.min(1,share()+by*.02)));
    const read=e=>{const b=track.getBoundingClientRect();turn(Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)))};
    track.addEventListener('pointerdown',e=>{track.setPointerCapture(e.pointerId);read(e)});
    track.addEventListener('pointermove',e=>{if(track.hasPointerCapture(e.pointerId))read(e)});
    line.refresh=()=>{
      line.style.setProperty('--at',Math.max(0,Math.min(1,share())));
      line.style.setProperty('--hue',hue);
    };
  };
  scale('hue',say('hue'),()=>hue/360,at=>{hue=Math.min(359,at*360);paint(toRgb(hue,light))});
  scale('glow',say('glow'),()=>(light-.45)/.5,at=>{light=.45+at*.5;paint(toRgb(hue,light))});
  const line=row(box,'letters',say('letters')),field=node(line,'input','hex');
  field.maxLength=7;field.spellcheck=false;
  const text=()=>'#'+now().map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
  line.refresh=()=>{if(document.activeElement!==field)field.value=text()};
  field.addEventListener('input',()=>{
    const found=/^#?([0-9a-f]{6})$/i.exec(field.value.trim());
    if(!found)return;
    const rgb=[0,2,4].map(i=>parseInt(found[1].substr(i,2),16));
    [hue,light]=toHue(rgb);paint(rgb);
  });
}
const picture=()=>JSON.stringify({set:state.set,at:state.at,ride:state.ride,saved:state.saved});
const loose=name=>allowed('move')&&!get('lock_'+name);
function store(){post('saved',state.saved);refreshEditor(true)}
function rename(line,one){
  const field=node(null,'input','name');
  field.value=one.name;field.maxLength=24;
  line.firstChild.replaceWith(field);field.focus();field.select();
  const done=()=>{one.name=field.value.trim()||one.name;store()};
  field.addEventListener('blur',done,{once:true});
  field.addEventListener('keydown',e=>{if(e.key==='Escape')field.value=one.name;if(e.key==='Enter'||e.key==='Escape'){e.stopPropagation();field.blur()}});
}
function copy(text){
  const field=node(room,'textarea');
  field.value=text;field.select();document.execCommand('copy');field.remove();
}
function inspect(box){
  if(!chosen){node(box,'p','',say('pick_part'));node(box,'p','',say('together'));return}
  node(box,'h3','',say('part_'+chosen));
  setting(box,'size_'+chosen,say('size'));
  setting(box,'alpha_'+chosen,say('alpha'));
  if(allowed('move')){
    action(box,say('move_keys'),()=>setMoving(true),'M');
    const back=action(box,say('to_place'),()=>move(chosen,null),'R');
    back.refresh=()=>back.classList.toggle('asleep',!spotOf(chosen));
    setting(box,'lock_'+chosen,say('lock'));
    if(together.size>1)action(box,say('same_size'),()=>put(Object.fromEntries([...together].map(name=>['size_'+name,get('size_'+chosen)])),'same size'));
    node(box,'p','',say('together'));
  }
}

// The desk

function tell(text,bad){
  set(note,text);note.classList.toggle('bad',!!bad);
  note.classList.remove('fresh');void note.offsetWidth;note.classList.add('fresh');
}
function build(){
  room.replaceChildren();frames={};
  const layer=div(room,'layer');
  div(layer,'safe');
  div(layer,'guide upright').hidden=true;div(layer,'guide level').hidden=true;
  for(const name of names){
    const frame=div(layer,'frame '+name);
    const label=node(frame,'span');
    trace(plate(label,'lock'),'M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17',1.8);
    node(label,'em','',say('part_'+name));
    if(allowed('move')||allowed('parts'))grip(frame,name);
    frames[name]=frame;
  }
  desk=div(room,'desk');
  const back=div(room,'back');
  node(back,'kbd','','H');node(back,'span','',say('show_desk'));
  const head=div(desk,'head');
  flourish(head);
  node(head,'strong','',say('settings'));
  flourish(head);
  const nav=div(head,'tabs');
  node(nav,'kbd','','Q');
  for(const name of visibleTabs()){
    const one=node(nav,'span','tab',say('tab_'+name));
    one.dataset.tab=name;one.addEventListener('click',()=>go(name));
  }
  node(nav,'kbd','','E');
  body=div(desk,'page');
  const foot=div(desk,'foot'),trial=div(foot,'moments');
  node(trial,'small','',say('try'));
  for(const name of Object.keys(moments)){
    const one=pick(trial,'moment',say('moment_'+name),()=>moment===name,()=>act(name));
    one.tabIndex=-1;
  }
  const commands=div(foot,'keys'),tools=div(commands,'tools'),keys=div(commands,'actions');
  command(tools,'undo','Ctrl Z',undo,canUndo);
  command(tools,'redo','Ctrl Y',redo,canRedo);
  command(tools,'grid','G',()=>room.classList.toggle('grid'));
  command(tools,'hide_desk','H',()=>stepAside());
  command(keys,'reset_page','',resetPage,()=>pageKeys().length>0);
  command(keys,'reset','',()=>{replace({set:{},at:{},ride:{set:{},at:{}}},'reset');tell(say('was_reset'))},()=>Object.keys(state.set).length||Object.keys(state.at).length);
  if(allowed('cinema'))command(keys,'cinema','',()=>inGame?post('cinema'):0);
  command(keys,'discard','',()=>{const old=JSON.parse(before);replace(old,'discard');state.saved=old.saved;store();shut()},()=>picture()!==before);
  command(keys,'close','Esc',shut);
  note=div(room,'note');note.hidden=true;
  set(div(room,'moving'),say('moving_help'));
}
function command(parent,key,mark,run,able){
  const one=node(parent,'span','command '+key);
  if(mark)for(const k of mark.split(' '))node(one,'kbd','',k);
  node(one,'span','',say(key));
  one.addEventListener('click',run);
  one.refresh=()=>one.classList.toggle('asleep',!!able&&!able());
}
// The choices of the open page that differ from the server's.
const pageKeys=()=>[...new Set([...body.querySelectorAll('[data-key]')].map(line=>line.dataset.key))].filter(key=>get(key)!==state.base[key]);
function resetPage(){
  put(Object.fromEntries(pageKeys().map(key=>[key,state.base[key]])),'page '+performance.now());
  tell(say('was_reset_page'));
}
function go(name){
  if(tab!==name)chime('turn');
  tab=name;setMoving(false);
  body.replaceChildren();body.className='page '+name;
  pages[name](body);
  refreshEditor();
  (line(chosen)||body.querySelector('.chosen')||body.querySelector('[tabindex]'))?.focus({preventScroll:true});
}
const line=name=>name&&body.querySelector('.row[data-part="'+name+'"]');
// The desk leaves and the parts under it come forward.
function flag(name,on){
  room.classList.toggle(name,on);
  const clear=['aside','dragging','steering'].some(one=>room.classList.contains(one));
  stage.classList.toggle('clear',clear);veil.classList.toggle('gone',clear);
}
const stepAside=on=>flag('aside',on??!room.classList.contains('aside'));
export function refreshEditor(rebuild){
  if(!opened)return;
  if(rebuild)return go(tab);
  if(shownMap!==get('map')){shownMap=get('map');return act(moment)}
  for(const one of desk.querySelectorAll('.tab'))one.classList.toggle('chosen',one.dataset.tab===tab);
  for(const one of desk.querySelectorAll('*'))one.refresh?.();
  for(const line of body.querySelectorAll('.row[data-part]'))line.classList.toggle('picked',line.dataset.part===chosen);
  for(const line of body.querySelectorAll('.row[data-gauge]'))line.classList.toggle('picked',line.dataset.gauge===gauge);
  outline();
}
function choose(name){
  if(chosen===name)return;
  chosen=name;
  if(tab==='parts'){
    const side=body.querySelector('.inspect');
    side.replaceChildren();inspect(side);
    line(name)?.focus({preventScroll:true});
  }
  refreshEditor();
}

// Frames around the parts

const unit=box=>{const k=screen.unit;return {x:box.left/k,y:box.top/k,w:box.width/k,h:box.height/k}};
function rect(name){
  if(name==='vitals')return {x:map.x,y:map.y,w:map.size,h:map.size};
  return unit(part[name].getBoundingClientRect());
}
// The name stands right above its frame, or below it at the top of the screen.
function caption(frame,{x,y,w}){
  frame.classList.toggle('low',y<48);
  frame.style.setProperty('--caption',Math.max(138,Math.min(x+w/2,screen.width-138))-x+'px');
}
// The desk moves aside for parts that reach into the middle. What still lies under it is dimmed.
function fitDesk(boxes){
  if(desk.querySelector('.track:active'))return;
  const mid=screen.width/2,centre=screen.height*.445;
  let crowded=false,split=false,left=0,right=0;
  for(const {name,x,y,w,h} of boxes){
    if(!w||!h)continue;
    const from=x-mid,to=from+w,top=y-centre,bottom=top+h;
    if(from<378&&to>-378&&bottom>-258&&top<252)crowded=true;
    if(name==='compass'&&bottom>-258&&top<-210)split=true;
    if(from>0&&bottom>-258&&top<192)right=Math.min(right,from-358);
    if(to<0&&bottom>-258&&top<192)left=Math.max(left,to+358);
  }
  const shift=left&&right?(left+right)/2:left+right;
  for(const box of [desk,veil]){
    box.classList.toggle('tight',crowded);box.classList.toggle('split',split);
    box.style.setProperty('--shift',crowded?Math.max(-200,Math.min(200,shift))+'px':'0px');
    box.style.setProperty('--unit',screen.unit);
  }
  const areas=[...desk.querySelectorAll('.head,.page,.moments>*,.keys>*>*')].map(n=>unit(n.getBoundingClientRect()));
  for(const {name,x,y,w,h} of boxes){
    const under=name!==starring[moment]&&areas.some(a=>x+w>a.x+8&&x<a.x+a.w-8&&y+h>a.y+8&&y<a.y+a.h-8);
    part[name].classList.toggle('under',under);
    frames[name].classList.toggle('under',under);
  }
}
function outline(){
  if(!opened)return;
  const [t,r,b,l]=padOf();
  const boxes=names.map(name=>{
    let {x,y,w,h}=rect(name);
    if(name==='vitals')x-=l,y-=t,w+=l+r,h+=t+b;
    return {name,x,y,w,h};
  });
  for(const box of boxes){
    const {name,x,y,w,h}=box,frame=frames[name],style=frame.style;
    style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`;
    style.width=Math.round(w)+'px';style.height=Math.round(h)+'px';
    frame.hidden=!w;
    frame.classList.toggle('chosen',name===chosen||together.has(name));
    frame.classList.toggle('off',name!=='vitals'&&get('part_'+name)==='off');
    frame.classList.toggle('locked',get('lock_'+name));
    caption(frame,box);
  }
  fitDesk(boxes);
  room.style.setProperty('--unit',screen.unit);
  room.style.setProperty('--margin',screen.margin+'px');
}
onPlace(outline);

function grip(frame,name){
  let from=null,wait=0,target=null;
  if(allowed('parts'))corner(frame,name);
  frame.addEventListener('pointerdown',e=>{
    if(e.button)return;
    if(e.ctrlKey)return link(name);
    if(!together.has(name))together.clear();
    choose(name);outline();frame.setPointerCapture(e.pointerId);
    const box=rect(name);
    const others=[...together].filter(n=>n!==name&&loose(n)).map(n=>[n,rect(n)]);
    from={x:e.clientX,y:e.clientY,box,others,drag:false,tag:'drag '+performance.now()};
  });
  frame.addEventListener('pointermove',e=>{
    if(!from||!loose(name))return;
    const dx=(e.clientX-from.x)/screen.unit,dy=(e.clientY-from.y)/screen.unit;
    if(!from.drag&&Math.hypot(dx,dy)<4)return;
    if(!from.drag){from.drag=true;flag('dragging',true);if(name==='vitals'||together.has('vitals'))carry(true)}
    target={x:from.box.x+dx,y:from.box.y+dy,free:e.altKey};
    if(!wait)wait=requestAnimationFrame(()=>{wait=0;if(from)settle(name,target,from)});
  });
  const drop=()=>{
    if(!from)return;
    const dragged=from.drag;
    if(wait){cancelAnimationFrame(wait);wait=0;settle(name,target,from)}
    from=null;
    if(!dragged)return tab==='parts'?0:go('parts');
    flag('dragging',false);guides();
    if(name==='vitals'||together.has('vitals'))carry(false);
  };
  frame.addEventListener('pointerup',drop);
  frame.addEventListener('pointercancel',drop);
  frame.addEventListener('dblclick',()=>loose(name)&&move(name,null));
  frame.addEventListener('wheel',e=>{
    e.preventDefault();choose(name);
    if(allowed('parts'))nudge('size_'+name,e.deltaY<0?1:-1);
  },{passive:false});
}
// The lower corner of a frame makes its part larger or smaller.
function corner(frame,name){
  const knob=node(frame,'i','corner');
  let from=null;
  knob.addEventListener('pointerdown',e=>{
    e.stopPropagation();choose(name);knob.setPointerCapture(e.pointerId);
    const box=rect(name);
    if(name==='vitals')carry(true);
    from={x:e.clientX,y:e.clientY,size:get('size_'+name),reach:Math.max(40,(box.w+box.h)/2),tag:'drag size '+performance.now()};
  });
  knob.addEventListener('pointermove',e=>{
    if(!from)return;
    const more=(e.clientX-from.x+e.clientY-from.y)/2/screen.unit,field=fields.get('size_'+name);
    const size=Math.max(field.min,Math.min(field.max,Math.round(from.size*(1+more/from.reach)/field.step)*field.step));
    if(size!==get(field.key))put({[field.key]:size},from.tag);
  });
  for(const end of ['pointerup','pointercancel'])knob.addEventListener(end,()=>{
    if(from&&name==='vitals')carry(false);
    from=null;
  });
}
// The game's map cannot follow every step, so a painted one takes its place until the frame is dropped.
function carry(on){hold(on);showTown(on);place()}
// Adds a part to the ones that move together, or takes it out.
function link(name){
  if(!allowed('move'))return;
  if(!together.size&&chosen)together.add(chosen);
  if(!together.delete(name))together.add(name);
  outline();
}
const borders=name=>name==='vitals'?padOf():undefined;
function settle(name,{x,y,free},{box,others,tag}){
  const {w,h}=box;
  const lines=free?{}:snap(name,x,y,w,h);
  [x,y]=inside(lines.x??x,lines.y??y,w,h,borders(name));
  guides(lines.gx,lines.gy);
  move(name,toPlace(x,y,w,h),tag);
  for(const [other,b] of others)
    move(other,toPlace(...inside(b.x+x-box.x,b.y+y-box.y,b.w,b.h,borders(other)),b.w,b.h),tag);
}
// Pulls a box to the middle, to the margins and to the edges and centres of the other parts, else to a fine grid.
function snap(name,x,y,w,h){
  const area=limit(),follows=n=>name==='vitals'&&spec().near[n]&&!spotOf(n);
  const others=names.filter(n=>n!==name&&!together.has(n)&&!follows(n)).map(rect).filter(b=>b.w);
  const lines=(low,high,mid,at,size)=>[low+32,high-32,mid,...others.flatMap(b=>[b[at],b[at]+b[size]/2,b[at]+b[size]])];
  const best=(from,size,list)=>{
    let found=null;
    for(const line of list)for(const part of [0,size/2,size]){
      const gap=Math.abs(from+part-line)*(line===list[2]?.4:1); // The middle of the screen wins.
      if(gap<7&&(!found||gap<found.gap))found={gap,to:line-part,line};
    }
    return found||{to:Math.round(from/8)*8};
  };
  const over=best(x,w,lines(area.left,area.right,screen.width/2,'x','w')),down=best(y,h,lines(0,screen.height,screen.height/2,'y','h'));
  return {x:over.to,y:down.to,gx:over.line,gy:down.line};
}
function guides(x,y){
  const upright=room.querySelector('.upright'),level=room.querySelector('.level');
  upright.hidden=x===undefined;level.hidden=y===undefined;
  if(x!==undefined)upright.style.transform='translateX('+x+'px)';
  if(y!==undefined)level.style.transform='translateY('+y+'px)';
}
function setMoving(on){
  on=on&&!!chosen&&loose(chosen);
  if(on===moving)return;
  moving=on;flag('steering',on);
  if(!on)guides();
}
function push(dx,dy,far){
  const k=far?10:1,tag='step '+chosen;
  const boxes=(together.size?[...together]:[chosen]).filter(loose).map(n=>[n,rect(n)]);
  for(const [name,{x,y,w,h}] of boxes)move(name,toPlace(...inside(x+dx*k,y+dy*k,w,h,borders(name)),w,h),tag);
}

// Moments to try the layout with. What the game has not sent is filled in, so every part can be seen and placed.

function filled(){
  const v=facts.vitals?.data||{},s=facts.spells?.data;
  return {
    vitals:{data:{...v,hp:v.hp??86,armour:v.armour||40,speed:present(v.speed)?v.speed:62,height:present(v.height)?v.height:48,waypoint:v.waypoint||184,radar:get('map')==='on'||!!v.vehicle}},
    voice:facts.voice||{level:2,range:8},
    needs:facts.needs||{hunger:74,thirst:62},
    effects:{data:facts.effects?.data?.length?facts.effects.data:[
      {label:say('sample_good'),kind:'good',stacks:2,left:81000,total:90000},{label:say('sample_bad'),kind:'bad',left:false}]},
    spells:{data:{mana:68,regenIn:0,...s,slots:s?.slots||[6,0,2,3].map((id,i)=>({id,key:String(i+6),label:'',cost:10,left:0})),
      practice:s?.practice||{step:2,total:5,label:say('sample_spell')}}}
  };
}
const moments={
  now:()=>({}),
  low:all=>({vitals:{data:{...all.vitals.data,hp:14,armour:0}},needs:{hunger:18,thirst:12},spells:{data:{...all.spells.data,mana:9}}}),
  busy:all=>({spells:{data:{...all.spells.data,mana:31,slots:all.spells.data.slots.map((s,i)=>({...s,left:i%2?18000:0}))}}}),
  lesson:()=>({lesson:{data:{kind:'alchemy',title:say('sample_title'),body:say('sample_body'),
    options:[1,2,3].map(i=>say('sample_option_'+i)),ttl:120000}}}),
  ride:all=>({vitals:{data:{...all.vitals.data,speed:86,height:123,breath:false,sprint:64}}}),
  hit:all=>({vitals:{data:{...all.vitals.data,hp:Math.max(30,all.vitals.data.hp-34),armour:0}}}),
  mend:all=>({vitals:{data:{...all.vitals.data,hp:100,armour:80}}})
};
const starring={low:'vitals',hit:'vitals',mend:'vitals',ride:'flight',busy:'spells',lesson:'lesson'}; // The part a moment shows stays in sight.
const passing=['hit','mend']; // Short moments that give way to the present again.
let after;
function act(name){
  clearTimeout(after);
  moment=name;riding.now=name==='ride';
  const all=filled();
  pretend({...all,...moments[name](all)});
  place();refreshEditor();
  if(passing.includes(name))after=setTimeout(act,1700,'now');
}

// Opening, closing and the keyboard

export function openEditor(at){
  opened=true;chosen=null;moving=false;together.clear();
  forget();room.className='';stage.classList.remove('clear');veil.className='';
  before=picture();
  for(const box of [room,veil]){box.getAnimations().forEach(way=>way.cancel());box.hidden=false}
  shownMap=get('map');
  build();setEditing(true);
  for(const name of names)part[name].getAnimations().forEach(way=>way.finish()); // Nobody measures a part that still arrives.
  act('now');
  go(tabs[at]?.()?at:visibleTabs()[0]);
  for(const box of [room,veil])play(box,[{opacity:0,offset:0}],200);
  enter(desk,0,10,240);
}
export function closeEditor(){
  if(!opened)return;
  opened=false;clearTimeout(after);
  for(const box of [room,veil]){
    const out=play(box,[{opacity:0,offset:1}],150,{fill:'forwards'}),end=()=>{if(opened)return;box.hidden=true;if(box===room)room.replaceChildren();out?.cancel()};
    if(out)done(out,end);else end();
  }
  for(const name of names)part[name].classList.remove('under');
  const v=facts.vitals?.data||{};riding.now=!!v.vehicle||present(v.height);
  pretend(null);setEditing(false);carry(false);
}
function shut(){inGame?post('close'):closeEditor()}

function walk(by){
  const list=[...body.querySelectorAll('[tabindex],input')].filter(n=>n.offsetParent);
  const at=list.indexOf(document.activeElement);
  list[at<0?0:(at+by+list.length)%list.length]?.focus({preventScroll:false});
}
const arrows={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
function steer(e){
  if(arrows[e.key])push(...arrows[e.key],e.shiftKey);
  else if(e.key==='+'||e.key==='=')nudge('size_'+chosen,1);
  else if(e.key==='-')nudge('size_'+chosen,-1);
  else if(e.code==='KeyR')move(chosen,null);
  else if(['Enter','Escape','KeyM'].includes(e.key)||e.code==='KeyM')setMoving(false);
  else return;
  e.preventDefault();
}
addEventListener('keydown',e=>{
  if(!opened)return;
  const typing=e.target.tagName==='INPUT',line=document.activeElement;
  if(e.ctrlKey&&e.code==='KeyZ'&&!typing){e.preventDefault();return void(e.shiftKey?redo():undo())}
  if(e.ctrlKey&&e.code==='KeyY'&&!typing){e.preventDefault();return void redo()}
  if(e.ctrlKey)return;
  if(moving)return steer(e);
  if(e.key==='Escape')return typing?line.blur():room.classList.contains('aside')?stepAside(false):shut();
  if(typing)return arrows[e.key]?.[1]&&(e.preventDefault(),walk(arrows[e.key][1]));
  if(e.code==='KeyQ'||e.code==='KeyE'){
    const list=visibleTabs();
    return go(list[(list.indexOf(tab)+(e.code==='KeyE'?1:-1)+list.length)%list.length]);
  }
  if(e.code==='KeyH')return stepAside();
  if(e.code==='KeyG')return void room.classList.toggle('grid');
  if(e.code==='KeyL'&&chosen&&allowed('move'))return put({['lock_'+chosen]:!get('lock_'+chosen)});
  if(e.code==='KeyM')return setMoving(true);
  if(e.code==='KeyR'&&chosen&&tab==='parts')return loose(chosen)&&move(chosen,null);
  if(e.key==='F2'&&line.rename)return line.rename();
  if(e.key==='Delete'&&line.drop)return line.drop();
  if(e.key==='Delete'&&chosen&&chosen!=='vitals'&&allowed('parts'))return put({['part_'+chosen]:get('part_'+chosen)==='off'?state.base['part_'+chosen]:'off'});
  if(e.key==='Backspace'&&line.back)return line.back();
  if(e.key==='Enter'||e.key===' '){e.preventDefault();return line.click?.()}
  const step=arrows[e.key];
  if(!step)return;
  e.preventDefault();
  if(step[0]&&line.turn)return line.turn(step[0]);
  walk(step[0]||step[1]);
});
