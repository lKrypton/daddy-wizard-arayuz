import {plate,shape,trace,glint,arc,sparkle,quiet} from '../js/draw.js';
import {play} from '../js/motion.js';
import {scaleOf,map as radar,place,isHeld} from '../js/layout.js';
import {part} from '../js/parts.js';
import {compassPlace,textScale,mark,visibleGauges,well} from './flask.js';

const gold='var(--gold)',paper='var(--paper)',edge='var(--edge)';
function moon(box){
  const sky=plate(box,'moon','0 0 68 80');
  shape(sky,'path',{d:'M41 10A27 27 0 1 0 60 52A29 29 0 0 1 41 10Z',fill:gold,stroke:edge,'stroke-width':1.7});
  shape(sky,'path',{d:'M19 29Q12 50 37 58M22 44L25 49',stroke:paper,'stroke-width':1.5});
  shape(sky,'circle',{cx:23,cy:34,r:1.7,fill:edge});
  shape(sky,'circle',{cx:27,cy:41,r:1,fill:edge});
  trace(sky,'M12 9L23 24L46 27L60 8M23 57L39 71L56 61',1,paper);
  glint(sky,46,27,1.25,'var(--tint)');
  for(const [x,y] of [[12,9],[60,8],[39,71],[56,61]])glint(sky,x,y,.46,paper);
}

function map(face){
  const rim=plate(face,'rim','-105 -105 210 210');
  trace(rim,arc(106,0,359.99),1.65,paper).classList.add('inner');
  trace(rim,'M-109 32A114 114 0 1 1 61 96',1,gold);
  for(const angle of [-33,147]){
    const side=shape(rim,'g',{transform:'rotate('+angle+')'});
    trace(side,'M104 -25C166 -15 166 15 104 25',1.25,paper);
    glint(side,140,-11,.8);
    shape(side,'circle',{cx:127,cy:20,r:2,fill:gold});
  }
  glint(rim,-74,-87,1.4);
  glint(rim,-90,-68,.46,paper);
  glint(rim,5,107,.58);
  // The map square keeps its size when rows disappear, so its size watcher cannot move voice.
  const vitals=face.parentElement;
  new MutationObserver(changes=>{
    if(vitals.isConnected&&!isHeld()&&changes.some(change=>change.target.classList.contains('gauge')))place();
  }).observe(vitals,{subtree:true,attributeFilter:['hidden','class']});
}

function needle(box){
  const tip=plate(box,'pointer','-250 0 500 26');
  trace(tip,'M-236 9H-16L0 19L16 9H236',1,paper);
  for(const x of [-236,236])glint(tip,x,9,.65);
  glint(tip,0,9,1.24);
}

function slot(box,i){
  const ring=plate(box,'ring','-36 -36 72 72'),heights=[0,-22,-8,-34];
  box.style.top=heights[i]+'px';
  if(i){
    const step=(heights[i-1]-heights[i])/3;
    trace(ring,'M-31 '+step+'l-30 '+step,1.25,paper);
  }
  trace(ring,'M-14 30A33 33 0 1 1 14 30',1.25,paper);
  glint(ring,-22,-24,.78);
  glint(ring,27,19,.47,paper);
  well(box);
}

function gauge(box,key){
  mark(box,key);
  const trail=plate(box.querySelector('.value'),'trail','0 0 200 28');
  if(key==='hunger'||key==='thirst')box.classList.add('need');
  trace(trail,'M8 14H192',.95,paper);
  box.stars=[];
  for(let i=0;i<10;i++){
    const star=shape(trail,'g',{transform:'translate('+(10+i*20)+' 14) scale(.78)'});
    trace(star,sparkle,1.12,paper,'rgba(9,23,28,.28)');
    box.stars.push(shape(star,'path',{class:'lit',d:sparkle,fill:'currentColor',stroke:'currentColor','stroke-width':1.6}));
    shape(star,'path',{class:'ember',d:sparkle,fill:paper,stroke:paper,opacity:0});
  }
}

function level(box,key,n,first,change){
  const moving=!first&&!quiet(),loss=change<0,old=(n-change)/10;
  const before=Math.ceil(old),after=Math.ceil(n/10);
  const gap=Math.min(52,180/Math.max(1,Math.abs(after-before)-1));
  box.stars.forEach((star,i)=>{
    const amount=n/10-i,on=amount>0,changed=moving&&(i<before)!==on;
    if(!moving||(!loss&&!on))star.flash?.cancel();
    const delay=changed?(loss?before-1-i:i-before)*gap:0;
    star.style.transitionDuration=moving?380-delay+'ms':'0s';
    star.style.transitionDelay=delay+'ms';
    star.style.opacity=on?1:0;
    star.style.transform=!on?'scale(.86)':amount<1?'scale(.79)':'';
    if(!changed)return;
    // Each tip flares once. Only a lost star leaves pale ink on the thread.
    const size=(loss?old-i:amount)<1 ? .79 : 1;
    const tip=(opacity,k,offset)=>({opacity,transform:'scale('+size*k+')',offset});
    const frames=loss?[tip(0,1,0),tip(.82,1.13,.1),tip(.51,1,.37),tip(0,.86,1)]
      :[tip(0,.86,0),tip(.56,1.1,.36),tip(0,1,1)];
    // The page reveals the small hunger and thirst threads after level returns.
    queueMicrotask(()=>{
      star.flash?.cancel();
      star.flash=play(star.nextSibling,frames,loss?950:380-delay,{delay,easing:'linear'});
    });
  });
}

function beside(x){
  return {
    place:[x,0,x*36,35,'l','b'],
    get voice(){
      const rows=part.vitals.querySelectorAll(visibleGauges+':not(.need)').length;
      const needs=part.vitals.querySelectorAll(visibleGauges+'.need').length;
      return [x,0,x*36+80*needs,67+35.5*rows,'l','m'];
    },
    get flight(){return [x,0,x*36,20-Math.max(73*textScale('place'),(part.place?.offsetHeight||0)*scaleOf('place'))/radar.scale,'l','b']}
  };
}

export default {
  map:{place:['l','b',60,54],size:210,pad:[12,346,12,28]},
  places:{
    identity:['l','t',52,26],get compass(){return compassPlace(true)},hints:['r','t',56,40],
    get lesson(){
      const top=this.compass[3];
      return ['r','t',56,top===18?40+94*textScale('hints'):top+40*scaleOf('compass')+48*textScale('compass')];
    },
    potions:['r','b',52,42],
    get belt(){return ['r','b',52+79*scaleOf('potions'),40]},
    get spells(){return ['r','b',52+72*scaleOf('potions'),40+89*scaleOf('belt')]},
    get effects(){return ['r','b',this.spells[2],this.spells[3]+135*scaleOf('spells')]}
  },
  near:beside(1),bare:beside(0),
  compass:3,
  draw:{sign:moon,emblem:moon,map,needle,slot,gauge},
  level
};
