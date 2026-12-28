import {div,plate,trace,shape,polar,arc,quiet} from '../js/draw.js';
import {ease} from '../js/motion.js';
import {scaleOf,screen,map,purseRoom} from '../js/layout.js';
import {part,stage} from '../js/parts.js';
import {get,onChange,spotOf} from '../js/view.js';

function crest(parent){
  const jewel=plate(parent,'jewel','-32 -38 64 76');
  trace(jewel,'M0 -29Q7 -15 25 -14C24 12 12 20 0 29C-13 19 -24 9 -25 -14Q-9 -14 0 -29Z',1.4,'var(--gold)');
  trace(jewel,'M0 19Q-1 2 9 -13Q-7 -9 -7 8M-12 -6Q-15 4 -5 12M16 -8Q15 7 4 11M-1 15L8 6M-3 1L-1 -4',2);
  trace(jewel,'M0 -36L2 -29L0 -23L-2 -29Z',1,'var(--gold)','var(--gold)');
}
const orbits={hp:[-143,-6],mana:[143,6],armour:[-139,-221]};

// Parts adds the timer just after drawing the slot. Only its parent clips.
export function well(slot){
  const cup=div(slot,'well');
  queueMicrotask(()=>{
    const wait=slot.querySelector('.wait');
    cup.append(wait);
    const drain=()=>{
      for(const run of wait.getAnimations()){
        if(!slot.classList.contains('cool')||quiet())run.cancel();
        else run.onfinish=()=>run.cancel();
      }
    };
    drain();
    new MutationObserver(drain).observe(slot,{attributes:true,attributeFilter:['class']});
  });
}

// Both styles keep the original artwork at rest. Interrupt a sweep at its visible share.
function stop(layer){
  const run=layer.run;
  if(!run)return;
  const t=run[0].effect.getComputedTiming().progress;
  for(const a of run)a.cancel();
  layer.run=null;
  if(t!=null)return run.from+(run.to-run.from)*t;
}
export function sweepLevel(gauge,to,first,change){
  const {still,flow,trail}=gauge,from=stop(flow)??gauge.last,behind=stop(trail)??from;
  gauge.last=to;
  // Opposite marks can overlap after a quick recovery.
  if(first||change<=-3||change>=5)gauge.dataset.pulse=first?'':change<0?'down':'up';
  if(first||quiet()||from===to||!gauge.getClientRects().length)return;
  function run(layer,start,duration,delay){
    const opts={duration,delay,easing:ease,fill:'backwards'};
    const list=layer.run=Object.assign([],{from:start,to});
    const play=(node,frames)=>list.push(node.animate(frames,opts));
    if(layer===flow){
      play(layer,{opacity:[start?1:0,1,1,to?1:0],offset:[0,.05,.95,1]});
      play(still,{opacity:[0,0]});
    }else play(layer,{opacity:[.52,.52,0],offset:[0,.82,1]});
    layer.move(start,to,play);
    list[0].onfinish=()=>{if(layer.run===list)layer.run=null};
  }
  if(change<0&&behind>to)run(trail,behind,600,350);
  run(flow,from,380,0);
}
function settle(){
  if(!quiet()||!stage.matches('.dial,.brush'))return;
  for(const gauge of stage.querySelectorAll('.gauge')){stop(gauge.flow);stop(gauge.trail)}
  for(const wait of stage.querySelectorAll('.wait'))for(const a of wait.getAnimations())a.cancel();
}
new MutationObserver(settle).observe(document.body,{attributes:true,attributeFilter:['class']});
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',settle);

// A long arc needs two stationary windows so the other end never wraps into view.
function wheel(track,key,cls,width){
  const orbit=orbits[key],r=orbit?123:16,[a,b]=orbit||[-180,179.99],n=orbit?1:2,span=(b-a)/n;
  const layer=shape(track,'g',{class:cls,stroke:'currentColor','stroke-width':width});
  const slices=[];
  for(let i=0;i<n;i++){
    const start=a+i*span,end=start+span,id='dial-'+key+i;
    if(cls==='trail'){
      const clip=shape(track,'clipPath',{id});
      shape(clip,'path',{d:arc(r+12,start,end)+'L0 0Z'});
    }
    const sector=shape(layer,'g',{'clip-path':'url(#'+id+')'});
    slices.push(shape(sector,'path',{d:arc(r,start,end),'stroke-linecap':'butt'}));
  }
  const dot='M'+polar(r,a)+'h0';
  shape(layer,'path',{d:dot});
  const head=shape(layer,'g');
  shape(head,'path',{d:dot});
  if(orbit&&cls==='flow'){
    const [cx,cy]=polar(r,a);
    shape(head,'circle',{cx,cy,r:3,stroke:'none',fill:'var(--paper)'});
  }
  const turn=deg=>({transform:'rotate('+deg+'deg)'});
  layer.move=(from,to,play)=>{
    const points=[from,to];
    if(n===2&&(from-50)*(to-50)<0)points.splice(1,0,50);
    slices.forEach((slice,i)=>play(slice,points.map(x=>({
      ...turn(span*Math.max(-1,Math.min(0,x*n/100-i-1))),offset:(x-from)/(to-from)
    }))));
    play(head,[from,to].map(x=>turn((b-a)*x/100)));
  };
  return layer;
}
// Leave room for neighbouring parts when the player enlarges them.
const height=name=>(part[name]?.offsetHeight||0)*scaleOf(name);
const hintsTop=()=>Math.max(164,62+height('identity')+purseRoom());
// Move a large label above the empty dial so its voice mark has room.
const compact=()=>height('place')>106*map.scale||Math.max(scaleOf('place')*get('text')/100,2/(3*screen.unit))>1.2*map.scale;
function location(top){
  const margin=map.flip?screen.width-map.x-map.size:map.x;
  const shift=Math.max(0,155*scaleOf('place')-margin-map.size/2);
  return [.5,0,shift/map.scale,top,'c','b'];
}

const dial={
  map:{place:['l','b',96,88],size:212,pad:[48,80,67,80]},
  places:{
    identity:['r','t',62,40],compass:['c','t',0,23],
    get hints(){return ['r','t',65,hintsTop()]},
    get lesson(){return ['r','t',64,hintsTop()+29+height('hints')]},
    potions:['r','b',64,46],
    belt:['r','b',356,46],spells:['r','b',87,166],effects:['r','b',64,272]
  },
  near:{
    get place(){return location(-60)},
    get flight(){return [.5,0,0,-80-height('place')/map.scale,'c','b']},
    voice:[1,0,8,4,'l','t']
  },
  bare:{
    get place(){return compact()?location(-35):[.5,.5,0,-12,'c','m']},
    get flight(){return [.5,0,0,compact()?-50-height('place')/map.scale:-34,'c','b']},
    get voice(){return [.5,.5,0,compact()?0:56,'c','m']}
  },
  compass:2.8,
  draw:{
    sign:crest,emblem:crest,
    map(face){
      shelfGaps();
      const rim=plate(face,'rim','-106 -106 212 212');
      trace(rim,arc(106,0,359.99),2,'var(--gold)');
      trace(rim,arc(111,0,359.99),1,'var(--gold)');
      let ticks='';
      for(let i=0;i<120;i++)ticks+='M'+polar(112,i*3)+'L'+polar(i%5?115:119,i*3);
      trace(rim,ticks,.95,'var(--paper)');
      trace(rim,'M0 -151L3 -136L11 -132L3 -129L0 -116L-3 -129L-11 -132L-3 -136Z',1,'var(--gold)','var(--gold)');
    },
    needle(box){
      const star=plate(box,'north-star','-28 -12 56 24');
      trace(star,'M-26 0Q0 -15 26 0Q0 15 -26 0Z',1.2,'var(--gold)');
      trace(star,'M0 -11L3 -3L11 0L3 3L0 11L-3 3L-11 0L-3 -3Z',1,'var(--paper)','var(--gold)');
    },
    slot:well,
    gauge(gauge,key){
      const orbit=orbits[key];
      const track=orbit?plate(gauge,'orbit','-106 -106 212 212'):plate(gauge,'crescent','-19 -19 38 38');
      const d=orbit?arc(123,...orbit):arc(16,-180,179.99),width=orbit?8:3.8;
      if(orbit){
        trace(track,d,10,'var(--edge)');
        trace(track,d,8,'var(--faint)');
      }else trace(track,arc(16,0,359.99),1.5,'var(--paper)');
      gauge.trail=wheel(track,key,'trail',width);
      gauge.flow=wheel(track,key,'flow',width);
      gauge.still=shape(track,'g');
      gauge.level=shape(gauge.still,'path',{d,pathLength:100,class:'amount','stroke-width':width,stroke:'currentColor'});
      if(orbit)gauge.tip=shape(gauge.still,'circle',{r:3,fill:'var(--paper)'});
    }
  },
  level(gauge,key,amount,first,change){
    sweepLevel(gauge,amount,first,change);
    gauge.still.style.opacity=amount?1:0;
    gauge.level.style.strokeDasharray=amount+' 101';
    if(!gauge.tip)return;
    const [from,to]=orbits[key];
    gauge.tip.setAttribute('transform','rotate('+(from+(to-from)*amount/100)+') translate(0 -123)');
  }
};

// Keep preset coordinates stable and give enlarged neighbours space on either side.
function shelfGaps(){
  if(!stage.classList.contains('dial'))return;
  const shelf=95*(Math.max(scaleOf('belt'),scaleOf('potions'))-1);
  const spells=scaleOf('spells')-1;
  const gap=(name,pixels)=>{
    const own=spotOf(name),home=dial.places[name];
    const fixed=!own||own[0]==='l'&&own[1]==='b'&&own[2]===home[2]&&own[3]===home[3];
    stage.style.setProperty('--dial-'+name,(fixed?pixels:0)+'px');
  };
  gap('belt',251*(scaleOf('potions')-1));
  gap('spells',shelf+25*spells);
  gap('effects',shelf+131*spells);
}
onChange(shelfGaps);
export default dial;
