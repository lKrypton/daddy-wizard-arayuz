const stage=document.getElementById('stage');
const params=new URLSearchParams(location.search);
const demo=params.get('demo')==='1' && !window.nuiHandoverData;
const lang=(demo?params.get('lang')||'tr':window.nuiHandoverData?.wizardLocale)==='tr'?'tr':'en';
const wordsForUser=window.words[lang];
document.documentElement.lang=lang;
const element=id=>document.getElementById(id);
const fit=()=>stage.style.zoom=Math.min(innerWidth/1920,innerHeight/1080);
window.addEventListener('resize',fit);fit();
element('academy').textContent=wordsForUser.academy;
element('prev').ariaLabel=wordsForUser.prev;
element('next').ariaLabel=wordsForUser.next;
let chapter=0, tipTimer;
function showTip(step){
  const tips=wordsForUser.tips;
  chapter=(chapter+step+tips.length)%tips.length;
  element('note-id').textContent=wordsForUser.hints+'  ·  '+['I','II','III'][chapter];
  element('tip').textContent=tips[chapter];
  clearTimeout(tipTimer);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)tipTimer=setTimeout(()=>showTip(1),11500);
}
element('prev').onclick=()=>showTip(-1);
element('next').onclick=()=>showTip(1);
window.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft')showTip(-1);
  if(e.key==='ArrowRight')showTip(1);
});
showTip(0);
let progress=0, ready=false;
function setProgress(value){
  if(!Number.isFinite(value))return;
  progress=Math.min(1,Math.max(progress,value));
  const label=Math.floor(progress*100);
  element('percent').textContent=label+'%';
  element('paint').style.width=progress*100+'%';
  element('state').textContent=ready?wordsForUser.ready:wordsForUser.loading;
  element('load').setAttribute('aria-valuenow',label);
  element('load').setAttribute('aria-label',element('state').textContent);
}
window.addEventListener('message',e=>{
  if(e.data?.eventName==='loadProgress')setProgress(e.data.loadFraction);
  if(e.data?.eventName==='ddwz_loadscreen:client:sessionReady'){ready=true;setProgress(1)}
});
setProgress(demo ? .68 : 0);
fiber();paint(stage);

// A hand-ruled astronomical plate with a rising crescent.
const c=element('orrery').getContext('2d'), random=rng(95);
c.translate(600,554);
const gold='#f5d695';
function arcLine(radius,from,to,alpha,thickness){
  c.globalAlpha=alpha;
  c.beginPath();c.arc(0,0,radius,from*Math.PI,to*Math.PI);
  c.strokeStyle=gold;c.lineWidth=thickness;c.stroke();
}
arcLine(411,1.074,1.926,.59,1.5);
arcLine(410,1.076,1.901,.28,3);
arcLine(430,1.16,1.84,.24,2);
arcLine(325,1.125,1.875,.47,1.8);
arcLine(292,1.34,1.66,.53,1.8);
for(let i=-35;i<=35;i++){
  const a=i*Math.PI/84;
  c.save();c.rotate(a);c.globalAlpha=i%7===0?.83:.51;
  c.strokeStyle=gold;c.lineWidth=2;c.beginPath();c.moveTo(0,-408);
  c.lineTo(0,-(i%7===0?387:402)+3*random());c.stroke();c.restore();
}
function star(x,y,size){
  c.save();c.translate(x,y);c.globalAlpha=.89;
  for(let i=0;i<4;i++){
    pen(c,random,[0,0,0,-size*.20,0,-size*.48,0,-size],size*.059,gold);
    c.rotate(Math.PI/2);
  }
  dab(c,0,0,size*.093,'#fff7de');
  c.restore();
}
for(const [x,y,size] of [[0,-430,37],[-221,-239,20],[221,-239,20],[-407,-94,11],[407,-94,11]])star(x,y,size);
for(let i=0;i<151;i++){
  const x=random()*1040-520,y=-82-random()*451;
  if(Math.abs(x)<120 && y>-313)continue;
  c.globalAlpha=random()*.6;
  dab(c,x,y,random()*2.5+.5,gold);
}
c.globalAlpha=1;c.save();c.translate(0,-150);
for(let i=0;i<110;i++){
  const f=i/110;
  c.globalAlpha=.15+random()*.55;
  pen(c,random,[-88,-24,-65,78+61*f,65,78+61*f,88,-24],.93,gold);
}
star(0,-28,44);
c.restore();
