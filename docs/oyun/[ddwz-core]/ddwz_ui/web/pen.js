// Pen strokes in local coordinates. Vary width and ink at each sample.
function rng(seed) {
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
}
function dab(c,x,y,r,f) {
  c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function pen(c,rand,points,width,color,pressure=.85) {
  const [a,b,d,e,f,g,h,j]=points;
  const n=144;
  for(let step=0;step<=n;step++) {
    const t=step/n,u=1-t;
    const x=u*u*u*a+3*u*u*t*d+3*u*t*t*f+t*t*t*h;
    const y=u*u*u*b+3*u*u*t*e+3*u*t*t*g+t*t*t*j;
    const r=.36+width*(1-pressure+Math.sin(t*Math.PI)*pressure)*(.84+.22*rand());
    dab(c,x+.53*rand(),y+.53*rand(),r,color);
  }
}
const cache = new Map();
function work(w,h) {const a=document.createElement('canvas');a.width=w;a.height=h;return a;}
function fiber() {
  const canvas=work(1024,1024),c=canvas.getContext('2d'),r=rng(277);
  c.fillStyle='#808080';c.fillRect(0,0,1024,1024);
  for(const size of [8,32,128,512,1024]){
    const patch=work(size,size),brush=patch.getContext('2d'),data=brush.createImageData(size,size);
    for(let i=0;i<data.data.length;i+=4) {
      data.data[i]=data.data[i+1]=data.data[i+2]=255*r();data.data[i+3]=255;
    }
    brush.putImageData(data,0,0);c.globalAlpha=size===1024?.41:.21;
    c.drawImage(patch,0,0,1024,1024);
  }
  c.globalAlpha=.24;
  for(let i=0;i<4200;i++){
    c.strokeStyle=r()>.5?'#eee':'#333';
    c.lineWidth=.1+r()*.6;
    const x=r()*1024,y=r()*1024;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+r()*8-4,y+r()*12-6);c.stroke();
  }
  stage.style.setProperty('--fiber','url('+canvas.toDataURL('image/jpeg',.89)+')');
}
// Each new plate combines a central ink motif with a specific marginal mark.
// Pairs are stable across the book, both spell belts and inventory.
const folioMarks=[
  'star bond spiral shield mirror leaf drop bolt frost',
  'fire quill shell needle moon ash eye bark tide',
  'moon needle leaf fire eye quill bark tide bond',
  'shell spiral tide star moon ash drop bolt shield',
  'quill fire bond drop eye mirror spiral shield shell',
  'drop frost tide fire moon leaf star quill bark',
  'star ash quill tide leaf moon fire shell spiral',
  'bark bond frost shield mirror fire eye star quill',
  'bolt leaf shield fire spiral star bark quill ash',
  'bolt shell spiral moon eye tide star drop shield',
  'quill eye bond moon shell mirror spiral shield drop',
  'fire shell leaf tide spiral ash quill bark bond',
  'moon quill mirror drop needle bond tide shell leaf',
  'shield spiral bolt tide quill mirror drop fire bond',
  'quill leaf bark eye needle moon bond fire tide',
  'shell spiral star bond needle mirror quill bolt drop',
  'quill frost star fire bond shell tide moon mirror',
  'leaf tide spiral needle drop bond bolt bark star',
  'tide eye needle shield quill moon shell leaf mirror',
  'bolt eye quill ash star bark bond tide spiral',
  'drop bond eye shell needle fire ash spiral tide',
  'mirror moon bolt shield quill drop leaf bond fire',
  'bark bond spiral mirror drop quill tide star shell',
  'needle drop fire mirror leaf star spiral quill moon',
  'quill bolt shield shell mirror shield quill bond star',
  'eye moon bolt needle star bolt needle fire bolt',
  'needle star tide drop spiral frost drop star tide',
  'ash fire drop ash quill fire ash drop spiral',
  'quill bolt frost drop fire bark bond leaf bark',
  'spiral needle leaf shell eye mirror moon eye tide',
  'quill spiral leaf bark quill bond tide spiral bolt',
  'shield bond mirror shell star bark tide needle quill',
  'spiral bolt leaf needle bark leaf star bond moon',
  'bark bolt mirror moon ash tide bond eye shield',
  'quill shell needle star bolt drop star needle bolt',
  'leaf star needle bolt star needle bolt spiral shield',
  'mirror moon ash fire quill needle eye quill tide',
  'star moon fire star spiral quill shield bond ash fire',
  'eye leaf drop tide bark'
].flatMap(row=>row.split(' '));
function etching(c,id,p,ink){
  const motif=folioMarks[id-9],page=Math.floor(id/9);
  const spoke=(n,paint)=>{for(let k=0;k<n;k++){
    c.save();c.translate(50,50);c.rotate(k*2*Math.PI/n);paint(k);c.restore();
  }};
  const pair=fn=>{for(let k=0;k<2;k++){
    c.save();if(k){c.translate(100,0);c.scale(-1,1)}fn(k);c.restore();
  }};
  c.save();c.translate(50,50);c.scale(.80,.80);c.translate(-50,-50);
  switch(motif){
    case 'star':case 'frost':case 'ash':
      spoke(motif==='frost'?6:motif==='ash'?7:4,k=>{
        p([0,-2,-4,-18,2,-28,0,-44],2.2);
        p([0,-8,-3,-17,-15,-16,-17,-24],1.6);
        if(motif==='frost')p([0,-15,4,-20,13,-17,14,-27],1.8);
        if(motif==='star')p([0,-44,-9,-11,-6,-7,-44,0],1.4);
        if(k%2===0)dab(c,7,-29,2.1,ink)
      });break;
    case 'moon':case 'mirror':
      p([67,7,7,3,4,93,64,92],3);p([67,7,22,25,35,83,64,92],2);
      if(motif==='mirror'){p([64,92,94,89,100,12,67,7],2.4);p([55,67,60,57,72,39,76,32],1.8)}
      else{p([68,25,62,52,71,56,68,73],2.7);p([51,46,66,52,71,49,88,46],2)}break;
    case 'eye':case 'bond':
      pair(k=>{if(k){c.translate(0,100);c.scale(1,-1)}
        p([5,50,26,21,63,13,95,50],3.6);p([16,49,40,34,51,15,79,28],1.2);
        p([50,26,27,30,27,73,50,74],2)});
      if(motif==='eye'){dab(c,50,50,8,ink);p([49,7,47,12,50,18,50,26],2)}
      else p([83,9,51,35,57,52,20,93],3.6);break;
    case 'needle':case 'quill':case 'bolt':
      p([14,89,30,73,60,40,84,8],2.9);
      if(motif==='bolt'){p([84,8,53,54,74,51,85,45],3);p([85,45,45,63,48,82,14,89],2.5)}
      else {p([31,69,12,27,60,25,84,8],2.7);p([31,69,70,59,65,62,84,8],2);
        if(motif==='quill')for(let j=0;j<6;j++)p([33+j*6,68-j*7,29+j*6,44-j*5,43+j*5,34-j*3,52+j*5,22-j*2],1.05)
        else p([14,17,42,53,63,46,86,82],1.6)}break;
    case 'fire':case 'drop':case 'leaf':
      p([50,92,-10,81,49,32,50,5],3);p([50,92,114,71,61,24,50,5],2.4);
      p([50,92,29,74,66,63,49,33],2.5);
      if(motif==='fire')p([54,87,92,73,65,48,84,28],2.7);
      if(motif==='leaf')for(let j=0;j<4;j++)p([51,78-j*10,48,69-j*10,37,69-j*11,34,56-j*10],1.2);
      break;
    case 'shield':case 'shell':case 'bark':
      pair(()=>{p([50,92,26,77,15,60,11,27],3.2);p([11,27,37,23,36,30,50,9],2.3);
        p([50,76,39,52,31,54,27,34],2.7);
        if(motif==='shell')p([50,78,36,23,35,54,42,37],1.6);
        if(motif==='bark')p([50,62,45,41,30,31,29,9],1.8)});
      p([50,20,48,40,51,58,50,88],1.5);break;
    case 'tide':case 'spiral':
      spoke(motif==='tide'?3:2,()=>{
        p([0,5,-32,3,-15,-53,39,-24],3.7);p([0,6,-17,-6,-6,-28,9,-16],2.5);
        p([-21,-14,-15,-40,15,-39,36,-26],1.25)
      });break;
  }
  c.restore();
  c.save();c.translate(50,50);c.rotate((page-1)*Math.PI/4+(id>=81?(id%9)*.29:0));c.translate(-50,-50);
  if(id>=81){
    const cuts=1+(id-81)%4;
    for(let mark=0;mark<cuts;mark++){
      const u=mark*6;
      p([44+u,85,46+u,88,46+u,93,44+u,97],.94);
    }
    if(page%2===0)p([78,12,101,27,96,55,85,66],1.2);
    if(page%3===1)p([7,42,3,69,22,90,31,90],1);
  }
  p([9,49,4,69,26,98,60,94],1.55);
  p([22,17,41,-4,78,7,90,32],1.2);
  for(let k=0;k<1+page%3;k++)dab(c,73+k*6,88-k*5,2.1-k*.28,ink);
  p([9,17,11,22,16,28,23,29],2.3);p([10,31,15,26,18,23,20,15],1.25);
  c.restore();
}
function monogram(c,id,ink,large) {
  const r=rng(152+id),p=(arr,w=1.85)=>pen(c,r,arr,w,ink);
  c.scale(4,4);
  if(id>=9&&id<9+folioMarks.length)etching(c,id,p,ink);
  if(id===7) {
    p([22,93,43,72,31,7,76,28],3);p([51,33,80,29,73,46,94,44],2);
    p([76,28,83,30,86,36,94,44],1.4);
    p([40,51,90,38,48,73,72,84],2.3);
    for(let k=0;k<7;k++)p([48,35+k*2,36,48,19,25+k*10,6+k*3,27+k*9],1.56);
    p([51,61,41,79,65,76,50,95],2.5);
    dab(c,67,32,2.3,ink);
  }
  if(id===0||id===6) {
    for(let side of [-1,1]){
      c.save();if(side===1){c.translate(100,0);c.scale(-1,1);}
      if(id===6) {
        p([50,57,39,21,-1,4,13,36],1.8);
        p([13,36,20,64,33,45,48,54],2.3);
        p([48,54,5,49,22,107,49,61],2.1);
        p([48,49,44,19,27,22,29,32],.55);
        for(let k=0;k<5;k++)p([48,53,30,36,27,42,12+k*3,26+k*5],.49);
        p([48,54,39,60,30,57,29,74],1);
      } else {
        p([49,58,23,55,6,31,4,10],2);
        p([49,50,32,29,19,36,4,10],1.1);
        for(let k=0;k<7;k++)p([48-k*.6,54+k*.83,28,47+k*2,19-k*1.5,34+k*5,7+k*2,22+k*7],1.26);
        p([50,54,49,71,23,64,25,91],1.57);

      }
      c.restore();
    }
    p([50,79,51,43,44,30,61,32],2.55);
    if(id===0){p([51,90,62,66,42,64,50,41],1);p([43,33,33,24,52,20,48,6],1.8);}

  }
  if(id===1)for(let k=0;k<6;k++) {
    c.save();c.translate(50,50);c.rotate(k*Math.PI/3);
    p([0,0,-2,-14,2,-27,0,-45],1.7);p([0,-15,-5,-17,-9,-23,-10,-30],1.35);
    p([0,-15,6,-20,11,-24,10,-30],1.3);dab(c,0,-35,3,ink);c.restore();
  }
  if(id===2) {
    for(let s=0;s<2;s++) {
      c.save();if(s){c.translate(100,0);c.scale(-1,1);}
      p([49,9,37,24,27,19,12,24],2.2);p([12,24,17,58,18,67,50,93],2.5);
      p([50,81,22,49,23,30,37,36],1.5);p([50,68,26,54,36,53,50,23],1);c.restore();
    }
    p([50,14,53,35,46,53,50,82],1.45);
  }
  if(id===3){
    p([12,93,32,65,52,56,83,9],1.2);
    p([29,70,8,34,66,12,86,6],1.5);
    for(let k=0;k<12;k++){
      const x=30+k*4,y=70-k*4;
      p([x,y,x-5,43-k*2,x+3,37-k*2,x+10,25-k*1.3],.78);
      p([x,y,x+13,y,x+20,y-7,82-k*.2,y-15],.87);
    }
  }
  if(id===4){
    p([17,94,84,81,15,32,74,7],1.8);
    for(let k=0;k<6;k++){
      const s=k%2?-1:1,y=76-k*11;
      p([48,y,42+s*14,y-5,42+s*25,y-18,47+s*27,y-23],2.35);
      p([48,y,51+s*22,y+4,40+s*26,y-10,47+s*27,y-23],.86);
    }
  }
  if(id===5){
    p([78,4,68,23,48,29,25,56],3.25);p([25,56,43,51,54,50,70,42],2);
    p([70,42,59,64,42,68,20,97],3);p([36,47,31,38,17,49,9,43],1);
    p([53,63,68,64,72,55,86,63],1);
  }
  if(id===8)for(let k=0;k<3;k++){
    c.save();c.translate(50,50);c.rotate(k*2*Math.PI/3);
    p([0,2,-30,-11,-1,-55,38,-23],3.2);
    p([-7,-17,-6,-30,23,-35,30,-20],1.2);p([-10,-3,-19,-23,-1,-49,19,-43],1);c.restore();
  }
  if(large){
    for(let j=0;j<180;j++) {
      const t=r()*Math.PI*2,m=30+r()*25;
      c.globalAlpha=.18+r()*.65;dab(c,50+m*Math.cos(t),50+m*Math.sin(t),.09+r()**5*.63,ink);
    }
  }
}
function wash(c,kind,tint) {
  const r=rng(528),w=c.canvas.width,h=c.canvas.height;
  c.fillStyle=tint;
  if(kind==='smudge') {
    for(let i=0;i<560;i++) {
      const y=r()*h;
      c.globalAlpha=.03+r()*.24;
      c.fillRect((r()**2)*w*.15,y,w*(.65+r()*.35),.4+r()*2);
    }
    return;
  }
  if(kind==='arc') {
    for(let j=0;j<9;j++) {
      c.globalAlpha=.05+r()*.5;
      const a=r()*6;
      for(let i=0;i<760;i++){
        const t=a+i*.006,radius=179+5*Math.sin(2*t+j)+1*r();
        dab(c,200+radius*Math.cos(t),200+radius*Math.sin(t),.38+r()*1.16,tint);
      }
    }
    return;
  }
  for(let k=0;k<34;k++) {
    const cx=w*(.38+.24*r()),cy=h*(.38+.24*r());c.globalAlpha=.017+r()*.04;
    let off=0;c.beginPath();
    for(let j=0;j<550;j++){
      const t=2*Math.PI*j/550;
      off=off*.96+r()*.028-.014;
      const rr=.25+off+.046*Math.sin(7*t+k*.31)+.042*Math.sin(3*t);
      c.lineTo(cx+w*rr*Math.cos(t),cy+h*rr*Math.sin(t));
    }
    c.closePath();c.fill();
  }
  for(let i=0;i<900;i++) {
    const a=r()*6.283,rr=r()*.47;
    c.globalAlpha=.09+r()*.55;
    dab(c,w*(.5+Math.cos(a)*rr),h*(.5+Math.sin(a)*rr),.21+r()**8*5.3,tint);
  }
}
function fern(c,ink){
  const r=rng(64);
  function shoot(x,y,a,len,level) {
    let xx=x,yy=y;
    const curve=(r()-.64)*1.45;
    for(let n=0;n<16;n++){
      a+=curve/16;
      const dx=len*Math.cos(a)/16,dy=len*Math.sin(a)/16;
      c.globalAlpha=.48+r()*.48;
      c.strokeStyle=ink;c.lineWidth=(1-n/20)*level*1.1;
      c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+dx,yy+dy);c.stroke();
      xx+=dx;yy+=dy;
      if(n<3)continue;
      const b=a+(n%2?1:-1)*(.35+r()*.68),size=(1.3-n/18)*len*(.18+r()*.23);
      if(level>1 && n%3===0)shoot(xx,yy,b,size*1.31,level-1);
      else if(level===1) {
        c.save();c.translate(xx,yy);c.rotate(b);c.scale(size/80,size/80);
        c.beginPath();c.moveTo(0,0);c.bezierCurveTo(14,-9,54,22,80,0);
        c.bezierCurveTo(54,-11,14,8,0,0);c.fillStyle=ink;c.fill();
        c.strokeStyle=ink;c.lineWidth=.55;
        for(let j=0;j<5;j++){
          c.beginPath();c.moveTo(0,0);c.bezierCurveTo(14,-9+j*4,54,22-j*8,80,0);c.stroke();
        }
        c.restore();
      }
    }
  }
  shoot(-44,590,-1.27,563,3);shoot(-15,633,-.76,512,3);shoot(-9,624,-.36,501,2);
}
function paint(area) {
  for(const el of area.querySelectorAll('canvas[data-art]')){
    const {art,shade}=el.dataset,token=[art,shade,el.width,el.height].join(':');
    if(!cache.has(token)) {
      const a=work(el.width,el.height),c=a.getContext('2d');
      if(art.startsWith('sig'))monogram(c,+art.slice(3),shade,true);
      else if(art==='fern')fern(c,shade);
      else wash(c,art,shade);
      // Retain a few open folios instead of every 400px raster in each NUI.
      if(cache.size>=36)cache.delete(cache.keys().next().value);
      cache.set(token,a);
    }
    el.getContext('2d').drawImage(cache.get(token),0,0);
  }
}
function art(kind,color='#392b25',w=400,h=w) {
  return `<canvas width="${w}" height="${h}" data-art="${kind}" data-shade="${color}" class="art ${kind}" aria-hidden="true"></canvas>`;
}
function glyph(i) {return art('sig'+i,palette()[0]);}

// Reusable, opt-in brasswork. Rasterise once per NUI at 2x, never on a timer.
function ddwzGilding() {
  const style=document.documentElement.style;
  const gold='#ebca8c',light='#fff0be',tau=2*Math.PI;
  function plate(id,w,h,paint) {
    const key='--ddwz-'+id;
    if(style.getPropertyValue(key))return;
    const sheet=work(2*w,2*h),c=sheet.getContext('2d');
    c.scale(2,2);
    c.lineJoin=c.lineCap='round';
    paint(c,rng(711+w+h));
    style.setProperty(key,'url("'+sheet.toDataURL()+'")');
  }
  function line(c,path,width=1,ink=gold) {
    c.strokeStyle=ink;c.lineWidth=width;c.stroke(new Path2D(path));
  }
  function orbit(c,r,width,ink=gold,start=0,end=tau) {
    c.beginPath();c.arc(0,0,r,start,end);c.lineWidth=width;c.strokeStyle=ink;c.stroke();
  }
  function glow(c,x,y,r,ink) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,ink);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function spark(c,x,y,size,ink=light) {
    c.save();c.translate(x,y);c.scale(size*.74,size);
    c.fillStyle=ink;c.fill(new Path2D('M0 -1 Q.04 -.05 1 0 Q.06 .05 0 1 Q-.05 .05 -1 0 Q-.05 -.05 0 -1'));
    c.restore();
  }
  function gleam(c,x,y,u,v) {
    const g=c.createLinearGradient(x,y,u,v);
    ['#926338','#f8db9c','#966030','#ffeabd','#ce9d5d','#7a522b','#f2d195'].forEach((col,i)=>g.addColorStop(i/6,col));
    return g;
  }
  plate('pin',48,48,c=>{
    glow(c,24,24,23,'#ffbb568a');glow(c,24,24,11,'#ffd377cf');
    spark(c,24,24,13);c.translate(24,24);c.rotate(Math.PI/4);spark(c,0,0,7);
  });
  plate('finial',400,28,(c,r)=>{
    c.translate(200,14);
    const g=c.createLinearGradient(0,0,200,0);
    g.addColorStop(0,light);g.addColorStop(.35,'#e9c583ab');g.addColorStop(1,'#bd8f4300');
    for(const side of [1,-1]){
      c.save();c.scale(side,1);
      line(c,'M9 0H199',.95,g);
      line(c,'M7 3C27 12 34 -4 54 0S84 3 134 2 M13 1C30 7 33 -9 47 -3',.65,g);
      line(c,'M2 5Q5 4 8 0Q5 -4 2 -5',.8,gold);
      for(let i=0;i<43;i++)dab(c,5+r()*122,(r()-.5)*r()*17,.32+r()*.5,'#f5cf9066');
      spark(c,52,0,3);c.restore();
    }
    glow(c,0,0,14,'#ffad476a');spark(c,0,0,8);
  });
  // Hammered bezel with a stepped lip and a dark recess for a glyph or key.
  plate('bezel',76,76,(c,r)=>{
    c.translate(38,38);
    const g=gleam(c,-16,-32,27,32);
    dab(c,0,1,31,'#030b12');
    orbit(c,29,3.3,g);orbit(c,26,.85,'#be8d4c');orbit(c,31.5,.7,'#ffe0a2b5');
    for(let i=0;i<84;i++){
      c.rotate(tau/84);
      line(c,i%7?'M0 -28.5V-30':'M0 -28V-31',.78,i%7?'#48230e9c':light);
      dab(c,0,-27-r()*4,.43,'#ffffed76');
    }
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2);line(c,'M-6 -31Q-3 -31 0 -35Q3 -31 6 -31',.85,gold);
      dab(c,0,-31,2.3,'#53341e');dab(c,0,-31,1.45,light);
    }
    glow(c,-16,-24,12,'#ffe1a68a');spark(c,-16,-24,6);
  });
  return {plate,line,orbit,glow,spark,gleam,gold,light,tau};
}
