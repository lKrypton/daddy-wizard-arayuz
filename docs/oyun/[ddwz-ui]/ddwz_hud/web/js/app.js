// Connects the game, the saved record, the parts and the editor.
import {load,record,get,put,onChange,leap,fields,parts as names} from './view.js';
import {stage,part,words,construct,applyModes,receive,draws,resume,onRide,extra,conceal,palette} from './parts.js';
import {chime} from './sound.js';
import {fit,place,watch,onPlace,map,screen,isHeld} from './layout.js';
import {glide,enter,play,done} from './motion.js';
import {openEditor,closeEditor,refreshEditor,editorOpen} from './edit.js';

export const post=(name,body={})=>inGame?fetch('https://'+GetParentResourceName()+'/'+name,{method:'POST',
  headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(r=>r.json()).catch(()=>false):Promise.resolve(false);

// Look

let shown='',swapping,paints='';
function dress(){
  const style=get('style'),colours=palette();
  const fresh=()=>{
    shown=style;paints=colours;
    stage.className=style+(editorOpen()?' editing':'');
    construct();watch();finish();
  };
  if(shown===style&&paints!==colours&&!stage.hidden)return fresh(); // Some gauges are painted in their colour.
  if(shown===style){
    if(leap.now)glide(names.map(name=>part[name]),finish).then(place); // The editor measures again at the end.
    else finish();
    return;
  }
  clearTimeout(swapping);
  if(!shown||stage.hidden||get('calm'))return fresh();
  stage.classList.add('swap');
  swapping=setTimeout(fresh,170);
}
function finish(){
  document.body.classList.toggle('calm',get('calm'));
  document.body.classList.toggle('light',get('light'));
  document.body.dataset.accent=get('accent');document.body.dataset.contrast=get('contrast');
  const own=get('accent')==='own'&&`rgb(${get('own_r')},${get('own_g')},${get('own_b')})`;
  if(own)document.body.style.setProperty('--gold',own);else document.body.style.removeProperty('--gold');
  hidden();tellColour();
  document.getElementById('bars').style.setProperty('--bars',get('bars')/2+'vh');
  applyModes();fit();
  if(editorOpen())refreshEditor();
}

// The other screens may wear the player's colour too.
let colour='';
function tellColour(){
  const now=getComputedStyle(document.body).getPropertyValue('--gold').trim();
  if(now!==colour){colour=now;post('colour',{accent:get('accent'),value:now})}
}
onRide(()=>{if(shown)glide(names.map(name=>part[name]),finish)});

// The game hears what changed once the player pauses for a moment.

let saving,said='',told='',corner=-1;
function save(){
  clearTimeout(saving);
  const text=JSON.stringify(record());
  if(text===said)return;
  said=text;post('view',record()).then(kept=>{if(!kept&&said===text)said=''}); // Tried again with the next save.
}
onChange(()=>{
  dress();
  clearTimeout(saving);saving=setTimeout(save,400);
});
const share=n=>Math.round(n/screen.height*1e5)/1e5;
onPlace(()=>{
  const body={x:share(map.x),y:share(map.y),size:share(map.size),map:get('map'),held:isHeld(),
    north:get('upright'),zoom:get('zoom'),aim:get('aim'),body:get('heading')==='body',light:get('light'),
    dx:get('fit_x'),dy:get('fit_y'),grow:get('fit_size')};
  const text=JSON.stringify(body);
  if(text!==told&&map.size){told=text;post('frame',body)}
  requestAnimationFrame(reach);
});
// How deep the upper left corner is taken, for the chat.
function reach(){
  let low=0;
  for(const name of names){
    const box=part[name].getBoundingClientRect();
    if(part[name].hidden||!box.width||part[name].classList.contains('blank'))continue;
    if(box.left<innerWidth*.38&&box.top<innerHeight*.2)low=Math.max(low,box.bottom/innerHeight);
  }
  low=Math.round(Math.min(.6,low)*1000)/1000;
  if(low!==corner){corner=low;post('corner',{height:low})}
}

// Coming and going. After a long absence the parts arrive one after the other.
let leaving,away=-1e6,wanted=false,on;
function hidden(){
  if(!shown)return;
  if(on!==get('visible'))post('visible',{on:on=get('visible')});
  show({visible:wanted});
}
function show({visible}){
  wanted=!!visible;visible=wanted&&(get('visible')||editorOpen());
  document.getElementById('edge').hidden=!visible;
  if((!stage.hidden&&!leaving)===!!visible)return;
  leaving?.cancel();leaving=null;
  if(!visible){
    away=performance.now();
    leaving=play(stage,[{opacity:0,offset:1}],150,{fill:'forwards'});
    if(leaving)done(leaving,()=>{stage.hidden=true;leaving.cancel();leaving=null});else stage.hidden=true;
    return;
  }
  stage.hidden=false;fit();resume();
  if(performance.now()-away<4000)return play(stage,[{opacity:0,offset:0}],200);
  names.forEach((name,i)=>{
    const box=part[name],down=box.classList.contains('row-t')?-1:1;
    enter(box,0,14*down,380+i*35);
  });
}
const bars=document.getElementById('bars');
function cinema({on}){
  const drawn=!!on&&get('bars')>0;
  if(bars.dataset.on===String(drawn))return;
  bars.dataset.on=drawn;
  if(drawn)bars.hidden=false;
  const slide=[...bars.children].map((bar,i)=>{
    const out={transform:'translateY('+(i?100:-100)+'%)'},rest={transform:'translateY(0)'};
    return play(bar,drawn?[out,rest]:[rest,out],520,{fill:'both'});
  });
  if(drawn)return;
  const gone=()=>{if(bars.dataset.on==='false')bars.hidden=true};
  if(slide[0])done(slide[0],gone);else gone();
}

let belts; // How the two rows stood before F1 put them away.
const actions={
  init({labels,language}){Object.assign(words,labels);document.documentElement.lang=language||'en'},
  view(message){
    Object.assign(words,message.labels);
    load(message);said=JSON.stringify(record());told='';
    dress();
  },
  show,
  belt(){
    const now={part_belt:get('part_belt'),part_potions:get('part_potions')};
    if(now.part_belt!=='off'||now.part_potions!=='off'){belts=now;return put({part_belt:'off',part_potions:'off'},'belt')}
    put(belts||{part_belt:'on',part_potions:'on'},'belt');
  },
  hints(){put({part_hints:get('part_hints')==='off'?'on':'off'},'hints')},
  panel({open}){
    chime(open?'open':'shut');
    if(open)openEditor();else{closeEditor();save()}
    hidden();
  },
  extra({data}){extra(data)},
  conceal({part:name,on}){conceal(name,on)},
  set({key,value}){if(fields.has(key))put({[key]:value},'other '+key)},
  cinema
};
export function hear(message){
  if(actions[message.action])actions[message.action](message);
  else if(draws(message.action))receive(message.action,message);
}
addEventListener('message',({data})=>{if(data?.action)hear(data)});
addEventListener('resize',()=>{if(shown)fit()});

const faces=['600 16px Inter','italic 600 16px Book','600 16px Book'].map(f=>document.fonts.load(f,'Ağ'));
await ink;
await Promise.race([Promise.allSettled(faces),new Promise(done=>setTimeout(done,3000))]);
if(inGame)post('ready');else import('../sample.js'); // Not awaited: the sample waits for this file.
