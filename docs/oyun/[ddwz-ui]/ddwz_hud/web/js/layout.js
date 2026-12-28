// Where the parts stand. A place is [side, row, x, y]: the edge or centre of the screen it hangs from and the distance to it.
import {get,parts as names,spotOf,replace,state,allowed,fields} from './view.js';
import {part,stage} from './parts.js';
import dial from '../styles/dial.js';
import brush from '../styles/brush.js';
import flask from '../styles/flask.js';
import stars from '../styles/stars.js';

export const styles={dial,brush,flask,stars};
export const spec=(name=get('style'))=>styles[name];
export const screen={unit:1,width:1920,height:1080,margin:0};
export const map={x:0,y:0,size:0,scale:1}; // The round map on the stage.
let held=false,listeners=[];
export const onPlace=fn=>listeners.push(fn);

// The money that hangs below the name pushes the next parts down.
export const purseRoom=()=>!part.purse?.offsetHeight||spotOf('purse')||spotOf('identity')?0:part.purse.offsetHeight*scaleOf('purse')+8;
// Homes of the parts that every style places alike: the money below the name, the emblem of the server at the lower middle.
const shared={
  get purse(){
    const box=part.identity,own=spotOf('identity')||spec().places.identity;
    return box&&own[1]==='t'?[own[0],'t',own[2],own[3]+box.offsetHeight*scaleOf('identity')+8]:['r','t',62,128];
  },
  logo:['c','b',0,24],
  // In the middle of the right edge, or lower when the lesson card needs the room.
  get hints(){
    const card=part.lesson,[side,row,,y]=spotOf('lesson')||homeOf('lesson');
    const taken=side==='r'&&row==='t'&&!card.classList.contains('blank')?get('edge')+y+card.offsetHeight*scaleOf('lesson')+16:0;
    return ['r','m',homeOf('lesson')[2],Math.max(0,taken+part.hints.offsetHeight*scaleOf('hints')/2-screen.height/2)];
  }
};
export const homeOf=name=>name==='vitals'?spec().map.place:spec().places[name]||shared[name];
const dusk=()=>get('tone')==='night'||get('tone')==='auto'&&document.body.dataset.night==='true'?.88:1; // Eyes rest at night.
const clamp=(n,low,high)=>Math.max(low,Math.min(n,Math.max(low,high)));
export const scaleOf=name=>get('scale')*get('size_'+name)/10000;
const smallest={hints:13.2}; // The lowest letters of a part, on a 1080 line screen. They never fall below 11 pixels.
export const limit=()=>({left:screen.margin,right:screen.width-screen.margin,top:0,bottom:screen.height});

export function fit(){
  screen.unit=Math.min(innerHeight/1080,innerWidth/1440);
  screen.width=innerWidth/screen.unit;screen.height=innerHeight/screen.unit;
  screen.margin=get('wide')?Math.max(0,(screen.width-screen.height*16/9)/2):0;
  stage.style.width=screen.width+'px';stage.style.height=screen.height+'px';
  stage.style.transform='scale('+screen.unit+')';
  place();
}

// From a place to the upper left corner of a box, and back.
export function toBox([side,row,x,y],w,h){
  const {left,right,top,bottom}=limit(),edge=get('edge');
  return [side==='l'?left+edge+x:side==='r'?right-edge-x-w:screen.width/2+x-w/2,
    row==='t'?top+edge+y:row==='b'?bottom-edge-y-h:screen.height/2+y-h/2];
}
export function toPlace(left,top,w,h){
  const area=limit(),edge=get('edge'),cx=left+w/2,cy=top+h/2;
  const side=cx<screen.width/3?'l':cx>screen.width*2/3?'r':'c',row=cy<screen.height/3?'t':cy>screen.height*2/3?'b':'m';
  return [side,row,...[side==='l'?left-area.left-edge:side==='r'?area.right-edge-left-w:cx-screen.width/2,
    row==='t'?top-edge:row==='b'?area.bottom-edge-top-h:cy-screen.height/2].map(Math.round)];
}
// Keeps a whole box on the screen, whatever was saved on another one.
export function inside(left,top,w,h,[t,r,b,l]=[0,0,0,0]){
  const area=limit();
  return [clamp(left,area.left+l,area.right-w-r),clamp(top,area.top+t,area.bottom-h-b)];
}
export const padOf=()=>{
  const pad=spec().map.pad.map(n=>n*map.scale);
  return map.flip?[pad[0],pad[3],pad[2],pad[1]]:pad;
};

function hang(box,side,row,x,y,size){
  const shift=[side==='c'?'-50%':0,row==='m'?'-50%':0],origin={l:'0',c:'50%',r:'100%',t:'0',m:'50%',b:'100%'};
  const style=box.style;
  style.left=side==='r'?'auto':x+'px';style.right=side==='r'?screen.width-x+'px':'auto';
  style.top=row==='b'?'auto':y+'px';style.bottom=row==='b'?screen.height-y+'px':'auto';
  style.transformOrigin=origin[side]+' '+origin[row];
  style.transform='translate('+shift+') scale('+size+')';
  for(const s of 'lcr')box.classList.toggle('side-'+s,s===side);
  for(const r of 'tmb')box.classList.toggle('row-'+r,r===row);
}
function mapPlace(){
  const own=spec().map,scale=scaleOf('vitals'),size=own.size*scale;
  let [x,y]=toBox(spotOf('vitals')||own.place,size,size);
  Object.assign(map,{scale,size,flip:x+size/2>screen.width/2});
  [x,y]=inside(x,y,size,size,padOf());
  Object.assign(map,{x,y});
  const style=part.vitals.style;
  style.width=style.height=own.size+'px';style.left=map.x+'px';style.top=map.y+'px';
  style.transformOrigin='0 0';style.transform='scale('+map.scale+')';
  part.vitals.classList.toggle('flip',map.flip);
}
const mirror={l:'r',r:'l',c:'c'},turn={t:'b',b:'t',m:'m'};
// Parts without a place of their own follow the map, on its other side when there is no room.
function follow(name,size){
  const near=stage.classList.contains('bare')&&spec().bare?.[name]||spec().near[name];
  let [fx,fy,dx,dy,side,row]=near;
  if(map.flip){fx=1-fx;dx=-dx;side=mirror[side]}
  const reach=(part[name].offsetHeight||40)*size,at=()=>map.y+map.size*fy+dy*map.scale;
  if(row==='b'&&at()-reach<0||row==='t'&&at()+reach>screen.height){fy=1-fy;dy=-dy;row=turn[row]}
  const w=part[name].offsetWidth*size,back=side==='l'?0:side==='r'?w:w/2,area=limit();
  const x=clamp(map.x+map.size*fx+dx*map.scale-back,area.left+8,area.right-w-8)+back;
  hang(part[name],side,row,Math.round(x),Math.round(at()),size);
}
export function place(){
  if(!part.vitals)return;
  mapPlace();
  for(const name of names){
    const box=part[name],size=scaleOf(name);
    box.style.setProperty('--alpha',get('alpha')*get('alpha_'+name)/10000*dusk());
    box.style.setProperty('--t',Math.max(get('text')/100,11/((smallest[name]||16.5)*screen.unit*size)).toFixed(3));
    if(name==='vitals')continue;
    const own=spotOf(name);
    if(!own&&spec().near[name]){follow(name,size);continue}
    const spot=own||homeOf(name),[side,row]=spot,w=box.offsetWidth*size,h=box.offsetHeight*size;
    const [left,top]=inside(...toBox(spot,w,h),w,h);
    hang(box,side,row,Math.round(side==='l'?left:side==='r'?left+w:left+w/2),Math.round(row==='t'?top:row==='b'?top+h:top+h/2),size);
  }
  listeners.forEach(fn=>fn());
}
// A part that grows or shrinks may need another place.
const watcher=new ResizeObserver(()=>{if(!held)place()});
export function watch(){
  watcher.disconnect();
  for(const name of names)watcher.observe(part[name]);
}
export function hold(on){held=on}
export const isHeld=()=>held;

// A ready arrangement keeps the style and the look, and puts everything else back first.
function arranged({flip,...values}){
  const back=key=>['parts','gauges','map'].includes(fields.get(key).group);
  const set=Object.fromEntries(Object.entries(state.set).filter(([key])=>!back(key)));
  for(const [key,value] of Object.entries(values))if(value!==state.base[key])set[key]=value;
  const at={...state.at,[get('style')]:{}};
  if(flip&&allowed('move'))for(const box of flip){
    const [side,row,x,y]=homeOf(box);
    at[get('style')][box]=[mirror[side],row,x,y];
  }
  return {set,at};
}
export const preset=(name,values)=>replace(arranged(values),name);
const same=(a={},b={})=>[...Object.keys(a),...Object.keys(b)].every(key=>JSON.stringify(a[key])===JSON.stringify(b[key]));
export function isPreset(values){
  const {set,at}=arranged(values),style=get('style');
  return same(set,state.set)&&same(at[style],state.at[style]);
}
