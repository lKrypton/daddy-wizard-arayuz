// What the player chose, what the server allows and what counts in the end.
export const options=await (await fetch('options.json')).json();
export const fields=new Map(options.fields.map(f=>[f.key,f]));
export const parts=options.parts;
export const leap={now:false}; // One change that moved many parts at once.
export const state={set:{},at:{},base:{},baseAt:{},allow:{},styles:{},saved:[],locked:new Set(),ride:{set:{},at:{}},baseRide:{set:{},at:{}}};
// While riding, the parts may have another arrangement. What it does not say comes from the one on foot.
export const riding={now:false};
const mounted=()=>riding.now&&allowed('move')&&(state.set.ride??state.base.ride);
const twofold=key=>fields.get(key).group==='parts';
export const styleNames=fields.get('style').in;
const sides='lcr',rows='tmb';

function fits(field,value){
  if(field.in)return field.in.includes(value);
  if('min' in field)return Number.isFinite(value)&&value>=field.min&&value<=field.max;
  return typeof value==='boolean';
}
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
function cleanSet(raw){
  return Object.fromEntries(Object.entries(plain(raw)).filter(([key,value])=>fields.has(key)&&fits(fields.get(key),value)));
}
const spot=p=>Array.isArray(p)&&p.length===4&&sides.includes(p[0])&&rows.includes(p[1])&&p.slice(2).every(n=>Number.isFinite(n)&&Math.abs(n)<=4000);
function cleanAt(raw){
  const at={};
  for(const style of styleNames)
    for(const [part,p] of Object.entries(plain(plain(raw)[style])))
      if(parts.includes(part)&&spot(p))(at[style]??={})[part]=p;
  return at;
}
function cleanRide(raw){
  const set=cleanSet(plain(raw).set);
  return {set:Object.fromEntries(Object.entries(set).filter(([key])=>twofold(key))),at:cleanAt(plain(raw).at)};
}
// What an older record says about a part that has changed since is dropped once.
const edition=2;
function renew(from){
  const drop=(key,name)=>{for(const {set,at} of [state,state.ride]){delete set[key];for(const spots of Object.values(at))delete spots[name]}};
  if(from<1)drop('size_vitals'); // Picked on a slider that showed nothing.
  if(from<2)drop('part_hints','hints'); // The key hints became a column and start hidden.
}
// A record of another version is not guessed at, the server's view counts instead.
export function load(message){
  const own=plain(message.own),good=own.v===options.version;
  const given=decode(message.layout||'');
  state.base={...Object.fromEntries(options.fields.map(f=>[f.key,f.base])),...cleanSet(message.view),...given?.set};
  state.baseAt=given?.at||{};
  state.baseRide=given?.ride||{set:{},at:{}};
  state.ride=good?cleanRide(own.ride):{set:{},at:{}};
  state.set=good?cleanSet(own.set):{};
  state.at=good?cleanAt(own.at):{};
  renew(own.edition??(own.sized?1:0));
  state.locked=new Set(Array.isArray(message.locked)?message.locked:[]);
  state.allow=plain(message.allow);state.styles=plain(message.styles);
  state.saved=(Array.isArray(message.saved)?message.saved:[]).filter(s=>typeof s?.name==='string'&&decode(s.code)).slice(0,6);
}
export const allowed=group=>state.allow[group]!==false;
export const offered=()=>styleNames.filter(name=>state.styles[name]!==false||name===state.base.style);
export function get(key){
  const own=(mounted()&&twofold(key)?state.ride.set[key]??state.baseRide.set[key]:undefined)??state.set[key];
  if(own===undefined||state.locked.has(key)||!allowed(fields.get(key).group))return state.base[key];
  return key==='style'&&!offered().includes(own)?state.base.style:own;
}
export function spotOf(part,style=get('style')){
  const ride=mounted()&&(state.ride.at[style]?.[part]||state.baseRide.at[style]?.[part]);
  return ride||allowed('move')&&state.at[style]?.[part]||state.baseAt[style]?.[part]||null;
}

// History. Changes of the same thing within a moment count as one step.
const past=[],future=[];
let last='',lastAt=0,listeners=[];
const snapshot=()=>JSON.stringify({set:state.set,at:state.at,ride:state.ride});
export const onChange=fn=>listeners.push(fn);
export const changed=()=>listeners.forEach(fn=>fn());
function jump(){leap.now=true;changed();leap.now=false}
function remember(tag){
  const now=performance.now();
  if(tag!==last||now-lastAt>700&&!tag.startsWith('drag')){past.push(snapshot());if(past.length>60)past.shift()}
  last=tag;lastAt=now;future.length=0;
}
export function put(values,tag=Object.keys(values).join()){
  remember(tag);
  for(const [key,value] of Object.entries(values)){
    if(!fits(fields.get(key),value))continue;
    const over=mounted()&&twofold(key),set=over?state.ride.set:state.set,base=over?state.set[key]??state.base[key]:state.base[key];
    if(value===base)delete set[key];else set[key]=value;
  }
  changed();
}
export function move(part,place,tag='move '+part){
  remember(tag);
  const at=(mounted()?state.ride:state).at[get('style')]??={};
  if(place)at[part]=place;else delete at[part];
  changed();
}
export function replace(next,tag='all'){
  remember(tag+performance.now());
  state.set=next.set;state.at=next.at;state.ride=next.ride||state.ride;
  jump();
}
function step(from,to){
  if(!from.length)return false;
  to.push(snapshot());Object.assign(state,JSON.parse(from.pop()));last='';
  jump();
  return true;
}
export const undo=()=>step(past,future);
export const redo=()=>step(future,past);
export const canUndo=()=>past.length>0;
export const canRedo=()=>future.length>0;
export const forget=()=>{past.length=future.length=0;last=''};

// Share codes: DW1.values.places.check. A value is two digits in base 36, in the order of options.json.
const pair=n=>n.toString(36).padStart(2,'0');
const sum=text=>[...text].reduce((n,c)=>(n*33+c.charCodeAt(0))%46656,7).toString(36).padStart(3,'0');
// How the map fits belongs to one screen, so it never travels with a code.
const foot=key=>{const was=riding.now;riding.now=false;const value=get(key);riding.now=was;return value};
const whole=()=>({set:Object.fromEntries(options.fields.map(f=>[f.key,f.group==='fit'?f.base:foot(f.key)])),
  at:Object.fromEntries(styleNames.map(s=>[s,{...state.baseAt[s],...state.at[s]}])),
  ride:{set:{...state.baseRide.set,...state.ride.set},at:Object.fromEntries(styleNames.map(s=>[s,{...state.baseRide.at[s],...state.ride.at[s]}]))}});
// From is where a code counts from when the range has become smaller since, so old codes keep their meaning.
const first=field=>field.from??field.min;
const raw=(field,value)=>field.in?field.in.indexOf(value):field.step?Math.round((value-first(field))/field.step):+value;
const read=(field,n)=>field.in?field.in[n]:field.step?first(field)+n*field.step:n===1;
// A place row is nine letters: style, part, side and two distances. Styles 4 to 7 mean the same four while riding, z is a riding choice.
const rows9=(at,shift)=>styleNames.flatMap((style,i)=>Object.entries(at[style]).map(([part,[h,v,x,y]])=>
  (i+shift)+parts.indexOf(part).toString(36)+(sides.indexOf(h)*3+rows.indexOf(v))+[x,y].map(n=>(Math.round(n)+4000).toString(36).padStart(3,'0')).join(''))).join('');
export function encode(){
  const {set,at,ride}=whole();
  const values=options.fields.map(f=>pair(raw(f,set[f.key]))).join('');
  const choices=Object.entries(ride.set).map(([key,value])=>'z'+pair(options.fields.indexOf(fields.get(key)))+pair(raw(fields.get(key),value))+'0000');
  const places=rows9(at,0)+rows9(ride.at,4)+choices.join('');
  const body='DW'+options.version+'.'+values+'.'+places;
  return body+'.'+sum(body);
}
export function decode(text){
  const code=String(text).trim(),match=/^(DW(\d+)\.((?:[0-9a-z]{2})+)\.((?:[0-9a-z]{9})*))\.([0-9a-z]{3})$/.exec(code);
  if(!match||+match[2]!==options.version||sum(match[1])!==match[5])return null;
  const set={},at={},ride={set:{},at:{}};
  options.fields.forEach((f,i)=>{
    const n=parseInt(match[3].substr(i*2,2),36);
    const value=read(f,n);
    if(f.group!=='fit'&&!Number.isNaN(n)&&fits(f,value))set[f.key]=value;
  });
  for(const [row] of match[4].matchAll(/.{9}/g)){
    if(row[0]==='z'){
      const f=options.fields[parseInt(row.slice(1,3),36)],value=f&&read(f,parseInt(row.slice(3,5),36));
      if(f&&twofold(f.key)&&fits(f,value))ride.set[f.key]=value;
      continue;
    }
    const side=+row[2],place=[sides[side/3|0],rows[side%3],parseInt(row.slice(3,6),36)-4000,parseInt(row.slice(6),36)-4000];
    const mounted=row[0]>3,style=styleNames[row[0]-(mounted?4:0)],part=parts[parseInt(row[1],36)];
    if(style&&part&&spot(place))((mounted?ride.at:at)[style]??={})[part]=place;
  }
  return {set,at,ride};
}
// A layout from elsewhere, kept only where it differs from this server's own view.
export function apply(layout,tag){
  const own=Object.entries(state.set).filter(([key])=>fields.get(key).group==='fit');
  const theirs=Object.entries(layout.set).filter(([key,value])=>value!==state.base[key]);
  replace({set:Object.fromEntries([...theirs,...own]),at:layout.at,ride:layout.ride},tag);
}
export const record=()=>({v:options.version,edition,set:state.set,at:state.at,ride:state.ride});
