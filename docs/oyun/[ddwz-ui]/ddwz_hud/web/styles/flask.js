import {plate,shape,trace,glint,arc,polar,div,quiet} from '../js/draw.js';
import {play} from '../js/motion.js';
import {scaleOf,screen,map as radar,purseRoom} from '../js/layout.js';
import {part} from '../js/parts.js';
import {get} from '../js/view.js';

const gold='var(--gold)',paper='var(--paper)',night='var(--night)';
function feather(box){
  const pen=plate(box,'quill','0 0 54 78');
  trace(pen,'M5 74Q23 32 44 10M13 56Q7 41 17 28L17 37Q19 15 48 4Q52 19 41 30L46 28Q43 37 27 42L35 42Q30 50 16 55',1.9,gold);
  shape(pen,'path',{d:'M19 44L20 35M24 35L26 24M27 31L38 25M21 39L33 34',stroke:'var(--tint)','stroke-width':1.6});
  glint(pen,9,22,.7);
}

function map(face){
  const rim=plate(face,'rim','-110 -110 220 220');
  trace(rim,arc(111,0,359.99),2.4,gold).classList.add('inner');
  trace(rim,arc(114,0,359.99),.85,paper);
  trace(rim,'M-36 -114A120 120 0 1 1 -36 114',.9,gold);
  let ticks='';
  for(let i=0;i<120;i++){
    if(i%30===0){
      const point=shape(rim,'g',{transform:'rotate('+i*3+')'});
      shape(point,'path',{d:'M-8 -114Q-2 -117 0 -128Q2 -117 8 -114L0 -110Z',fill:gold,stroke:night});
      shape(point,'circle',{cy:-116,r:2,fill:night});
    }else if(i<40||i>80)ticks+='M'+polar(115,i*3)+'L'+polar(i%5?117:120,i*3);
  }
  trace(rim,ticks,1,paper);
  // Automatic gauge modes change classes even when the underlying value stays present.
  const vitals=face.parentElement;
  new MutationObserver(()=>arrange(vitals)).observe(vitals,{subtree:true,attributeFilter:['class']});
}

function needle(box){
  const tip=plate(box,'pointer','-250 0 500 26');
  trace(tip,'M-246 0Q-110 13 -12 9M12 9Q110 13 246 0',1.2,gold);
  shape(tip,'path',{d:'M-10 4L0 22L10 4L0 9Z',fill:gold,stroke:night,'stroke-width':1.3});
  for(const cx of [-17,17])shape(tip,'circle',{cx,cy:9,r:2.4,fill:paper,stroke:night});
}

// CSS stops transitions, but a switch to calm must also end running web animations.
function settle(){
  if(!quiet())return;
  for(const n of document.querySelectorAll('.flask .surface,.flask .wake,.stars .ember,.flask .wait,.stars .wait'))
    for(const a of n.getAnimations())a.cancel();
}
new MutationObserver(settle).observe(document.body,{attributeFilter:['class']});
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',settle);

// The page appends the moving shade just after the ring.
export function well(box){
  const clip=div(box,'well');
  queueMicrotask(()=>{
    const shade=box.querySelector('.wait');
    if(!shade)return;
    clip.append(shade);
    // Release the page's filled animation when the countdown leaves.
    new MutationObserver(()=>{
      if(!box.classList.contains('cool'))for(const a of shade.getAnimations())a.cancel();
    }).observe(box,{attributeFilter:['class']});
  });
}

function slot(box){
  const ring=plate(box,'ring','-36 -36 72 72');
  trace(ring,arc(32,0,359.99),1.35,gold);
  trace(ring,'M-34 9A35 35 0 0 1 34 9',.8,paper).classList.add('arch');
  glint(ring,0,-34,.73);
  well(box);
}

// Cutouts keep the solid symbols legible against the liquid and the star threads.
const marks={
  armour:'M12 2Q16 5 21 5Q21 17 12 22Q3 17 3 5Q8 5 12 2ZM12 6V18Q17 14 17 8Z',
  mana:'M12 1Q13 11 21 12Q13 13 12 23Q11 13 3 12Q11 11 12 1ZM19 1L20 4L23 5L20 6L19 9L18 6L15 5L18 4Z',
  hunger:'M4 18C1 7 12 6 21 2C21 12 18 21 7 20L17 7L5 18L2 22L1 21Z',
  thirst:'M12 1C10 6 4.5 10 4.5 15A7.5 7.5 0 0 0 19.5 15C19.5 10 14 6 12 1ZM8 12Q5 19 13 20Q8 18 8 12Z'
};
export function mark(box,key){
  if(marks[key])for(const path of box.querySelectorAll('.value path'))path.setAttribute('d',marks[key]);
}

let serial=0;
function gauge(box,key){
  mark(box,key);
  const glass=plate(box,'glass','0 0 60 70'),defs=shape(glass,'defs');
  const id='flask-'+(++serial),bulb={cx:30,cy:40,r:23};
  shape(shape(defs,'clipPath',{id}),'circle',bulb);
  const glaze=shape(defs,'radialGradient',{id:id+'-shine',cx:'.43',cy:'.34',r:'.68'});
  for(const [offset,color,opacity] of [[0,paper,.12],[.32,night,.06],[.65,night,.29],[.78,night,.42],[.91,paper,.26],[1,night,.35]])
    shape(glaze,'stop',{offset,'stop-color':color,'stop-opacity':opacity});

  // Stopper, neck and the liquid behind the glass.
  shape(glass,'path',{d:'M23 14L21 3Q30 0 39 3L37 14Z',fill:gold,stroke:night,'stroke-width':1.5});
  shape(glass,'path',{d:'M24 6H36M26 8V4',stroke:paper,'stroke-width':1.5});
  trace(glass,'M20 10H40V20A25 25 0 1 1 20 20Z',1.7,paper,'var(--edge)').classList.add('bottle');
  const body=shape(glass,'g',{'clip-path':'url(#'+id+')'});
  const wave='M0 0Q14 -4 30 0T60 0';
  const wake=box.wake=shape(body,'g',{class:'wake',opacity:0});
  shape(wake,'path',{d:wave+'V55H0Z',fill:paper});
  const liquid=box.liquid=shape(body,'g',{class:'liquid'});
  const surface=shape(liquid,'g',{class:'surface'});
  shape(surface,'path',{d:wave+'V55H0Z',fill:'currentColor'});
  shape(surface,'path',{d:wave,stroke:paper,'stroke-width':1.6,opacity:.72});
  shape(glass,'circle',{...bulb,fill:'url(#'+id+'-shine)'});
  shape(glass,'circle',{cx:17,cy:30,r:2.5,fill:paper});
  shape(glass,'circle',{cx:45,cy:44,r:1.4,fill:paper});
  shape(glass,'path',{d:'M12 34Q14 26 21 24M15 48L17 51M37 59Q44 56 47 51',stroke:paper,'stroke-width':2.4});
  shape(glass,'path',{d:'M19 10Q30 12 41 10M20 16Q30 18 40 16',stroke:gold,'stroke-width':3});
}

function level(box,key,n,first,change){
  const {liquid,wake}=box,surface=liquid.firstChild,back=wake.firstChild;
  const moving=!first&&!quiet()&&change!==0,loss=moving&&change<0;
  box.foam?.cancel();box.rock?.cancel();
  liquid.style.transitionDuration=moving?'380ms':'0s';
  back.style.transition=loss?'transform 600ms ease-out 350ms':'none';
  back.style.transform=liquid.style.transform='translateY('+(64-n*.48)+'px)';
  if(!moving)return;
  if(loss)box.foam=play(wake,[{opacity:.42},{opacity:.42,offset:.55},{opacity:0}],950,{easing:'linear'});
  // Tilt both the meniscus and the fill around the middle of the wave.
  const tilt=Math.sign(change)*Math.min(8,Math.sqrt(Math.abs(change))*1.25);
  const frames=[0,1,-.52,.19,0].map(k=>({transform:'rotate('+tilt*k+'deg)',easing:'ease-in-out'}));
  box.rock=play(surface,frames,540,{easing:'linear'});
}

export const visibleGauges='.gauge:not([hidden],#stage:not(.editing) :is(.gone,.off))';
function arrange(vitals){
  const bottles=vitals.querySelectorAll(visibleGauges);
  bottles.forEach((box,i)=>{
    const angle=(i-(bottles.length-1)/2)*.412;
    box.style.setProperty('--x',110+161*Math.cos(angle)+'px');
    box.style.setProperty('--y',110+161*Math.sin(angle)+'px');
    box.style.setProperty('--lean',angle*14+'deg');
  });
}

// Allow for the minimum readable size when the player shrinks individual parts.
export const textScale=name=>Math.max(get('text')*scaleOf(name)/100,11/(16.5*screen.unit));
const identityHeight=()=>Math.max(83*textScale('identity'),(part.identity?.offsetHeight||0)*scaleOf('identity'));
export function compassPlace(split){
  const half=screen.width/2-screen.margin-get('edge')-56;
  const needed=Math.max((part.identity?.offsetWidth||0)*scaleOf('identity'),split?478*textScale('hints'):0);
  const tight=needed+250*scaleOf('compass')+16>half;
  return ['c','t',0,tight?48+identityHeight():18];
}

export default {
  map:{place:['l','b',60,60],size:220,pad:[44,145,55,20]},
  places:{
    identity:['r','t',56,32],get compass(){return compassPlace(false)},
    get hints(){
      const top=this.compass[3];
      return ['r','t',56,top===18?50+identityHeight()+purseRoom():top+48*scaleOf('compass')+38*textScale('compass')];
    },
    get lesson(){
      const top=this.hints[3]+66*textScale('hints');
      const bottom=top+(part.lesson?.offsetHeight||0)*scaleOf('lesson');
      const crowded=radar.flip&&bottom>radar.y-60*radar.scale-(part.place?.offsetHeight||0)*scaleOf('place');
      return [crowded?'l':'r','t',56,top];
    },
    potions:['r','b',56,39],
    get belt(){return ['r','b',56+289*scaleOf('potions'),39]},
    get spells(){return ['r','b',56,39+82*Math.max(scaleOf('belt'),scaleOf('potions'))]},
    get effects(){return ['r','b',56,this.spells[3]+128*scaleOf('spells')]}
  },
  near:{
    get place(){
      const center=Math.max(102,(151*scaleOf('place')-Math.min(radar.x,screen.width-radar.x-radar.size)+4)/radar.scale);
      return [.5,0,center-110,-36-22*textScale('voice')/radar.scale,'c','b'];
    },
    voice:[.5,0,-8,-30,'c','b'],
    get flight(){
      const [x,,dx,dy]=this.place;
      return [x,0,dx,dy-8-(part.place?.offsetHeight||0)*scaleOf('place')/radar.scale,'c','b'];
    }
  },
  bare:{
    place:[0,1,0,-130,'l','b'],voice:[0,1,0,-4,'l','b'],
    get flight(){return [0,1,0,-140-(part.place?.offsetHeight||0)*scaleOf('place')/radar.scale,'l','b']}
  },
  compass:3,
  draw:{sign:feather,emblem:feather,map,needle,slot,gauge},
  level,arrange
};
