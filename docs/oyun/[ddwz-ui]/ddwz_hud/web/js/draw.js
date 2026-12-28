// Small helpers for elements and ink drawings.
export const present=v=>v!==false&&v!=null&&v!=='';
export function node(parent,tag,cls='',text){
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(present(text))n.textContent=text;
  parent?.append(n);
  return n;
}
export const div=(parent,cls,text)=>node(parent,'div',cls,text);
// Writes only what changed, hides an empty line and tells whether anything changed.
export function set(n,text){
  const value=present(text)?String(text):'';
  if(n.hidden!==!value)n.hidden=!value;
  if(n.textContent===value)return false;
  n.textContent=value;
  return true;
}
const space='http://www.w3.org/2000/svg';
export function shape(parent,tag,attr={}){
  const n=document.createElementNS(space,tag);
  for(const [key,value] of Object.entries(attr))n.setAttribute(key,value);
  parent.append(n);
  return n;
}
export const plate=(parent,cls,box='0 0 24 24')=>shape(parent,'svg',{class:cls,viewBox:box,'aria-hidden':true});
// A line with a dark contour, readable on a white sky and at night.
export function trace(parent,d,width=1.6,tint='currentColor',fill='none'){
  const attr={d,fill,stroke:tint,'stroke-width':width};
  shape(parent,'path',{...attr,stroke:'var(--edge)','stroke-width':width+2});
  return shape(parent,'path',attr);
}
export const polar=(r,a)=>[r*Math.sin(a*Math.PI/180),-r*Math.cos(a*Math.PI/180)];
export const arc=(r,a,b)=>'M'+polar(r,a)+' A'+[r,r,0,Math.abs(b-a)>180?1:0,b>a?1:0,...polar(r,b)];
export const sparkle='M0 -10Q1 -1 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -1 0 -10Z';
export function glint(parent,x,y,size=1,tint='var(--gold)'){
  return shape(parent,'path',{d:sparkle,fill:tint,stroke:'var(--edge)','stroke-width':1.2,
    transform:`translate(${x} ${y}) scale(${size})`});
}
export const icons={
  hp:'M12 21C8 18 2 14 2 8A5.5 5.5 0 0 1 12 5A5.5 5.5 0 0 1 22 8C22 14 16 18 12 21Z',
  armour:'M12 2Q16 5 21 5Q21 17 12 22Q3 17 3 5Q8 5 12 2ZM12 6L17 8Q17 13 12 17Z',
  mana:'M10 2Q11 11 18 13Q11 14 10 22Q8 14 2 13Q9 11 10 2ZM19 1V8M16 4.5H22',
  hunger:'M3 22L17 8M16 9Q15 4 21 2Q22 7 16 9M11 14Q17 15 20 10Q15 9 11 14M11 14Q10 9 14 5Q15 10 11 14M6 19Q12 20 15 16Q10 15 6 19M6 19Q5 14 9 10Q10 15 6 19',
  thirst:'M12 1C10 6 5 10 5 14A7 7 0 0 0 19 14C19 10 14 6 12 1ZM8 14Q8 17 11 18',
  mic:'M9 5A3 3 0 0 1 15 5V11A3 3 0 0 1 9 11ZM5 10A7 7 0 0 0 19 10M12 17V22M9 22H15',
  clock:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12ZM12 6V12L16 14',
  sun:'M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12ZM12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4',
  moon:'M19 17A10 10 0 0 1 8 3A9.5 9.5 0 1 0 21 17ZM16 3V9M13 6H19',
  cloud:'M6 19A4 4 0 0 1 6 11A6 6 0 0 1 18 11A4 4 0 0 1 18 19ZM2 7Q2 3 7 3M1 2L2 3',
  rain:'M5 14A3 3 0 0 1 6 8A6 6 0 0 1 18 8A3 3 0 0 1 18 14ZM8 17L6 20M13 18L11 22M18 17L16 20',
  snow:'M12 1V23M3 6L21 18M3 18L21 6M9 3L12 6L15 3M9 21L12 18L15 21',
  wind:'M2 9H14Q21 9 18 4Q16 1 13 5M3 13H19Q24 13 21 18M5 17H11Q16 17 13 21',
  height:'M12 21V3L6 9M12 3L18 9M4 21H20',
  breath:'M15 14A6 6 0 1 1 3 14A6 6 0 1 1 15 14ZM21 6A3 3 0 1 1 15 6A3 3 0 1 1 21 6ZM6 13Q7 11 9 11',
  coin:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12ZM12 7L15 12L12 17L9 12Z',
  good:'M12 22Q9 7 22 3Q23 14 12 17M11 17Q1 16 2 8Q10 8 11 17',
  bad:'M12 1L20 14L12 22L4 14ZM12 8V13M12 16V16.5',
  sprint:'M13 2L5 13H11L9 22L19 10H13Z',
  energy:'M12 2C7 8 4 11 4 15A8 7 0 0 0 20 15C20 11 17 8 12 2ZM12 12C10 14 9 15 9 17A3 2.4 0 0 0 15 17C15 15 14 14 12 12Z',
  season:'M12 2V22M12 8Q5 8 5 3Q11 3 12 8M12 14Q19 14 19 8Q13 8 12 14M12 19Q6 19 5 14Q11 14 12 19',
  vault:'M3 10Q3 4 12 4Q21 4 21 10V20H3ZM3 11H21M10 11V15H14V11',
  target:'M12 2L20 12L12 22L4 12ZM12 10L14 12L12 14L10 12Z'
};
export function icon(parent,name){
  const s=plate(parent,'icon '+name+'-icon');
  trace(s,icons[name],1.65,'currentColor',name==='hp'?'currentColor':'none');
  return s;
}
// The pen plate of a spell with a close contour, drawn once at the size it is shown.
export function sigil(parent,id,shade,edge){
  const size=176,big=work(400,400),box=document.createElement('div');
  big.dataset.art='sig'+id;big.dataset.shade=shade;box.append(big);paint(box);
  const dark=work(size,size),ink=dark.getContext('2d');
  ink.drawImage(big,0,0,size,size);ink.globalCompositeOperation='source-in';
  ink.fillStyle=edge;ink.fillRect(0,0,size,size);
  const art=node(parent,'canvas','sig'),c=art.getContext('2d');
  art.width=art.height=size;
  for(let a=0;a<360;a+=45)c.drawImage(dark,...polar(3.4,a));
  c.drawImage(big,0,0,size,size);
  return art;
}
export const quiet=()=>document.body.classList.contains('calm')||matchMedia('(prefers-reduced-motion: reduce)').matches;
