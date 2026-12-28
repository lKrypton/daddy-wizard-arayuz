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
function monogram(c,id,ink,large) {
  const r=rng(152+id),p=(arr,w=1.85)=>pen(c,r,arr,w,ink);
  c.scale(4,4);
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
    const {art,shade}=el.dataset,token=[art,shade].join(':');
    if(!cache.has(token)) {
      const a=work(el.width,el.height),c=a.getContext('2d');
      if(art.startsWith('sig'))monogram(c,+art.slice(3),shade,true);
      else if(art==='fern')fern(c,shade);
      else wash(c,art,shade);
      cache.set(token,a);
    }
    el.getContext('2d').drawImage(cache.get(token),0,0);
  }
}
function art(kind,color='#392b25',w=400,h=w) {
  return `<canvas width="${w}" height="${h}" data-art="${kind}" data-shade="${color}" class="art ${kind}" aria-hidden="true"></canvas>`;
}
function glyph(i) {return art('sig'+i,palette()[0]);}
