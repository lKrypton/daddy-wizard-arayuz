import {node,plate,trace,arc} from '../js/draw.js';
import {well,sweepLevel} from './dial.js';
import {scaleOf,screen,map} from '../js/layout.js';
import {part,stage} from '../js/parts.js';
import {onChange,spotOf} from '../js/view.js';

function quill(box){
  const leaf=plate(box,'jewel','-24 -35 48 70');
  trace(leaf,'M-10 29Q-7 4 12 -24M-5 10Q-13 -11 17 -29Q19 -15 13 -8L7 -5L12 -5Q9 4 -5 10M-11 22Q-24 17 -17 2Q-8 10 -11 22',1.6);
  trace(leaf,'M-16 27Q-1 23 16 9M-20 31Q-6 28 8 20',1.3,'var(--gold)');
}

// Keep the fine trail still while the coloured sweep changes length.
function paintGauge(gauge,key){
  const brush=gauge.still=node(gauge,'canvas','ink'),tail=node(gauge,'canvas','tail');
  brush.width=tail.width=616;
  brush.height=tail.height=84;
  const c=brush.getContext('2d'),style=getComputedStyle(gauge);
  const random=rng(412+117*['hp','armour','mana','hunger','thirst'].indexOf(key));
  const paper=style.getPropertyValue('--paper'),edge=style.getPropertyValue('--edge'),tint=style.color;
  c.scale(2,2);c.lineCap='round';
  function sweep(x,y,end,jitter,width,colour){
    c.beginPath();c.moveTo(x,y+8);
    c.bezierCurveTo(56,y-15,176,y+12+jitter,end,y-8);
    c.lineWidth=width;c.strokeStyle=colour;c.stroke();
  }
  sweep(0,21,305,0,4,edge);
  sweep(0,21,305,0,1.8,paper);
  tail.getContext('2d').drawImage(brush,0,0);
  c.clearRect(0,0,308,42);
  sweep(4,21,286,0,17,edge);
  for(let j=0;j<128;j++){
    const y=21+(random()-.5)*(j<106?16:24),end=300-random()**2*65;
    const x=random()*8,jitter=random()*4-2;
    c.globalAlpha=.15+random()*.53;
    sweep(x,y,end,jitter,.35+random()*1.65,j%12===0?paper:tint);
  }
  for(let j=0;j<18;j++)dab(c,265+random()*41,6+random()*20,random()*1.6,tint);
  gauge.trail=windowOfInk('trail');
  gauge.flow=windowOfInk('flow');
  brush.before(gauge.trail);

  // Move the torn edge and counter-move the paint to keep every bristle in place.
  function windowOfInk(cls){
    const layer=node(gauge,'div','ink '+cls),copy=node(layer,'canvas');
    copy.width=brush.width;copy.height=brush.height;
    const pen=copy.getContext('2d');
    pen.drawImage(brush,0,0);
    if(cls==='trail'){
      pen.globalCompositeOperation='source-in';pen.fillStyle=paper;pen.fillRect(0,0,copy.width,copy.height);
    }
    layer.style.clipPath=torn(100);
    layer.move=(from,to,play)=>{
      const slide=sign=>[from,to].map(x=>({transform:'translateX('+(x-100)*sign+'%)'}));
      play(layer,slide(1));play(copy,slide(-1));
    };
    return layer;
  }
}
function torn(amount){
  const at=back=>amount?'calc('+amount+'% - '+back+'px)':'0%';
  return 'polygon(0 0,'+[0,9,1,11,3,14,5].map((back,i)=>at(back)+' '+[0,24,38,50,62,78,100][i]+'%').join()+',0 100%)';
}

// Leave room for neighbouring parts when the player enlarges them.
const height=name=>(part[name]?.offsetHeight||0)*scaleOf(name);
const hintsTop=()=>scaleOf('hints')*490+229*scaleOf('compass')+72>screen.width/2?38+height('compass'):42;
const flight=x=>[x,0,x?22:24,32-height('place')/map.scale,'l','b'];

const brush={
  map:{place:['l','b',57,55],size:204,pad:[13,271,31,14]},
  places:{
    identity:['l','t',54,28],compass:['c','t',0,23],
    get hints(){return ['r','t',56,hintsTop()]},
    get lesson(){return ['r','t',64,Math.max(148,hintsTop()+height('hints')+30)]},
    potions:['r','b',64,46],
    belt:['r','b',349,46],spells:['r','b',64,123],effects:['r','b',64,273]
  },
  near:{
    place:[1,0,22,52,'l','b'],
    get flight(){return flight(1)},
    get voice(){
      const width=Math.max(76*scaleOf('voice'),51/screen.unit);
      return [.5,0,Math.min(11,112-width/map.scale),-16,'l','b'];
    }
  },
  bare:{place:[0,0,24,52,'l','b'],get flight(){return flight(0)},voice:[0,1,24,4,'l','b']},
  compass:2.8,
  draw:{
    sign:quill,emblem:quill,gauge:paintGauge,
    map(face){
      shelfGaps();
      const rim=plate(face,'rim','-102 -102 204 204');
      trace(rim,arc(103,94,449),2,'var(--paper)');
      trace(rim,arc(107,121,401),1.3,'var(--gold)');
      trace(rim,'M-91 67Q-129 6 -101 -48M-80 -78Q-7 -143 77 -80M-43 102Q6 123 66 86',1.2,'var(--paper)');
      trace(rim,'M-101 -37Q-115 -49 -110 -66Q-99 -55 -101 -37M-98 -46Q-101 -66 -86 -80Q-85 -61 -98 -46',1.5,'var(--gold)');
    },
    needle(box){
      const nib=plate(box,'nib','-12 -9 24 18');
      trace(nib,'M-10 -6Q0 -1 10 -6L0 8Z',1,'var(--gold)','var(--gold)');
    },
    slot:well
  },
  level(gauge,key,amount,first,change){
    sweepLevel(gauge,amount,first,change);
    gauge.still.style.clipPath=torn(amount);
  }
};

// Keep preset coordinates stable and give enlarged neighbours space on either side.
function shelfGaps(){
  if(!stage.classList.contains('brush'))return;
  const shelf=77*(Math.max(scaleOf('belt'),scaleOf('potions'))-1);
  const spells=scaleOf('spells')-1;
  const gap=(name,pixels)=>{
    const own=spotOf(name),home=brush.places[name];
    const fixed=!own||own[0]==='l'&&own[1]==='b'&&own[2]===home[2]&&own[3]===home[3];
    stage.style.setProperty('--brush-'+name,(fixed?pixels:0)+'px');
  };
  gap('belt',240*(scaleOf('potions')-1));
  gap('spells',shelf+8*Math.max(0,spells));
  gap('effects',shelf+150*spells);
}
onChange(shelfGaps);
export default brush;
