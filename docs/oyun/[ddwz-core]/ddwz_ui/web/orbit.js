// The engraved dial of the action wheel and its hand drawn emblems.
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const ink = '#ffedc8';
  const gold = '#e2b776';
  const axis = 370;
  const shapes = {
    'book-open': 'atlas', book: 'atlas', 'book-bookmark': 'atlas', 'book-open-reader': 'atlas',
    bag: 'bag', 'bag-shopping': 'bag', 'suitcase': 'bag', backpack: 'bag', briefcase:'bag',
    map: 'compass', 'map-location-dot': 'compass', compass: 'compass', globe: 'compass',
    user: 'portrait', 'user-astronaut': 'portrait', 'user-graduate': 'portrait', 'id-card':'portrait',
    'wand-magic-sparkles': 'wand', 'wand-sparkles': 'wand', 'wand-magic': 'wand', magic: 'wand',
    star: 'stars', sparkles: 'stars', 'star-half-stroke': 'stars',
    feather: 'sig3', 'feather-pointed': 'sig3', leaf:'sig4', dove:'sig7',
    shield: 'sig2', 'shield-halved':'sig2', fire:'sig0', bolt:'sig5', snowflake:'sig1'
  };
  function element(tag,cls,parent){
    const el = document.createElement(tag);
    el.className = cls;
    if(parent)parent.append(el);
    return el;
  }
  function paper(parent,cls,size,density){
    const sheet = element('canvas',cls,parent);
    sheet.setAttribute('aria-hidden','true');
    sheet.width = sheet.height = size * density;
    const ctx = sheet.getContext('2d');
    ctx.scale(density,density);
    return ctx;
  }
  function glint(c,x,y,r,shade){
    c.save();
    c.translate(x,y);
    c.fillStyle=shade;
    c.beginPath();
    c.moveTo(0,-r);
    for(let i=0;i<4;i++){
      c.quadraticCurveTo(.08*r,-.08*r,r,0);
      c.rotate(Math.PI/2);
    }
    c.fill();
    c.restore();
  }
  function dial(parent,number){
    const c=paper(parent,'dial',740,2);
    const r = rng(810);
    c.translate(axis,axis);
    function ring(radius,alpha,width=1,a=0,b=TAU){
      c.beginPath();
      c.arc(0,0,radius,a,b);
      c.strokeStyle=gold;
      c.lineWidth=width;
      c.globalAlpha=alpha;
      c.stroke();
    }
    ring(321,.44,.75);
    ring(328,.37,.55);
    ring(142,.34,1);
    ring(136,.23,.8);
    for(let i=0;i<120;i++){
      c.rotate(TAU/120);
      c.globalAlpha = i%10===0?.82:.49;
      c.lineWidth = i%10===0?1.15:.7;
      c.beginPath();
      c.moveTo(0,-321);
      c.lineTo(0,-321+(i%10===0?15:i%5===0?9:3));
      c.stroke();
    }
    for(let i=0;i<number;i++){
      c.save();
      c.rotate((i+.5)*TAU/number);
      c.globalAlpha=.54;
      pen(c,r,[0,-145,.6,-192,0,-270,0,-309],.12,gold);
      glint(c,0,-327,8,ink);
      c.restore();
    }
    for(let i=0;i<4;i++){
      c.rotate(TAU/4);
      c.globalAlpha=.72;
      glint(c,0,-327,12,ink);
      c.globalAlpha=.33;
      pen(c,r,[0,-327,0,-342,0,-354,0,-365],.12,gold);
      glint(c,0,-359,3,ink);
    }
    for(let j=0;j<190;j++){
      const a=r()*TAU,d=331+r()*35;
      c.globalAlpha=r()*.65;
      dab(c,Math.cos(a)*d,Math.sin(a)*d,.14+r()*.8,ink);
    }
    // An open crescent and the compass needle leave the central text readable.
    c.globalAlpha=.87;
    c.fillStyle=gold;
    c.save();
    c.beginPath();c.arc(0,-69,23,0,TAU);c.clip();
    c.beginPath();c.arc(0,-69,23,0,TAU);c.arc(9,-77,21,0,TAU,true);c.fill('evenodd');
    c.restore();
    glint(c,31,-90,8,ink);
    glint(c,-33,-55,4,ink);
  }
  function illustrate(parent,kind){
    if(kind.startsWith('sig')){
      const sheet=element('canvas','drawing',parent);
      sheet.width=sheet.height=400;
      monogram(sheet.getContext('2d'),Number(kind.slice(3)),ink,true);
      return;
    }
    const c=paper(parent,'drawing',100,4);
    const r=rng(810);
    const line=(points,w=1.4,color=ink)=>pen(c,r,points,w,color);
    const ellipse=(x,y,rx,ry,w=1,angle=0)=>{
      c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.strokeStyle=ink;c.lineWidth=w;c.stroke();
    };
    if(kind==='atlas'){
      for(let s=0;s<2;s++){
        c.save();if(s){c.translate(100,0);c.scale(-1,1)}
        line([49,33,39,21,25,15,12,18]);
        line([12,18,12,39,14,57,12,72]);
        line([12,72,24,68,39,73,50,83]);
        line([50,84,33,78,14,78,6,80]);
        line([6,80,7,64,4,42,5,29]);
        for(let i=0;i<5;i++)line([18,30+i*8,24,28+i*8,36,31+i*8,43,38+i*8],.55);
        c.restore();
      }
      line([50,32,51,49,49,57,50,84],1.8);glint(c,50,14,10,gold);
    }else if(kind==='bag'){
      line([17,35,22,24,77,22,82,35]);
      line([17,35,12,48,9,78,18,82]);
      line([82,35,88,56,90,78,82,82]);
      line([18,82,32,87,72,88,82,82]);
      line([34,28,31,7,70,6,66,28]);
      line([39,26,38,13,62,12,61,26]);
      line([17,35,15,61,40,55,50,68]);
      line([82,35,85,61,59,55,50,68]);
      line([17,42,25,56,39,54,49,61],.67);
      line([82,42,74,56,61,54,51,61],.67);
      for(let x=23;x<=80;x+=5)line([x,77,x+1,74,x+2,72,x+3,69],.4);
      ellipse(50,58,7,9,2);glint(c,50,56,6,gold);glint(c,51,38,7,ink);
    }else if(kind==='portrait'){
      ellipse(50,50,32,42,1.7);
      ellipse(50,50,36,46,.7);
      line([32,82,32,72,46,67,39,54]);
      line([39,54,22,24,55,9,62,30]);
      line([62,30,62,33,61,37,69,45]);
      line([69,45,55,46,68,60,55,58]);
      line([55,58,50,58,51,67,68,73]);
      line([30,78,47,74,59,79,68,73]);
      line([34,46,44,34,38,32,62,30]);
      for(let i=0;i<6;i++)line([35,37+i,39,35+i,44,24+i,52,23+i],.48);
      glint(c,81,19,10,gold);glint(c,20,71,6,gold);
    }else if(kind==='compass'){
      ellipse(50,50,38,38,1.5);ellipse(50,50,41,41,.66);
      c.save();c.translate(50,50);c.rotate(.54);
      for(let i=0;i<8;i++){
        const y=i%2===0?-35:-21;
        line([0,y,1,y/2,7,-10,7,-7]);
        line([0,y,-2,y/2,-7,-12,-7,-7]);
        line([0,y,0,y/2,.6,-8,0,-4],.45);
        c.rotate(TAU/8);
      }
      c.restore();
      ellipse(50,50,5,5,2);glint(c,50,9,8,gold);glint(c,50,91,5,gold);
    }else if(kind==='wand'){
      line([12,85,28,65,61,39,78,20],2.8);
      line([19,91,38,70,62,38,78,20]);
      for(let i=0;i<6;i++)line([9+i*4,86-4*i,13+4*i,89-4*i,16+4*i,90-4*i,19+4*i,92-4*i],.78);
      glint(c,79,19,13,ink);glint(c,49,18,7,gold);glint(c,85,43,8,gold);
      line([12,20,44,6,23,72,87,66],.58,gold);
      line([9,29,32,13,31,85,84,71],.57,gold);
    }else{
      ellipse(50,50,43,17,1.6,.74);
      ellipse(50,50,43,17,1.6,-.74);
      ellipse(50,50,16,41,.8);
      glint(c,50,50,22,gold);glint(c,82,27,9,ink);glint(c,13,77,7,ink);
    }
  }
  window.ddwzOrbit={dial,illustrate,shapes};
})();
