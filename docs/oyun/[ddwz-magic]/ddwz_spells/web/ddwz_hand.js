// The drawn wand on the screen: chosen spell, crosshair and the wheel. Texts and keys come from the client file.
(()=>{ // Own scope: the book shares this page
const hand=document.getElementById('hand');
const white='#f4f5f7',gold='#efc889',mouse={100:'left',101:'right',102:'middle',MOUSE_LEFT:'left',MOUSE_RIGHT:'right'};
const find=name=>hand.querySelector(name);
let state={},drawnSigil='',cooled,shieldTimer,manaTimer,wheelTimer;

function put(box,sigil){
  box.replaceChildren(drawing('sig'+sigil,white),drawing('sig'+sigil,gold));
  paint(box);
}
function key(name){
  const cap=document.createElement(mouse[name]?'i':'kbd');
  if(mouse[name])cap.className='mouse '+mouse[name];else cap.textContent=name;
  return cap;
}
function sweep(circle,left,full){
  circle.style.transition='none';
  circle.style.strokeDashoffset=full>0?100*(1-left/full):100;
  circle.getBoundingClientRect(); // Starts the next movement from here
  if(left>0){circle.style.transition=`stroke-dashoffset ${left}ms linear`;circle.style.strokeDashoffset=100}
}
function chosen(){
  const {pick,shield,keys={},words={}}=state,box=find('.picked');
  clearTimeout(cooled);
  clearTimeout(shieldTimer);
  clearTimeout(manaTimer);
  box.hidden=!state.on||!pick;
  if(box.hidden)return;
  if(drawnSigil!==String(pick.sigil)){put(find('.picked .sign'),pick.sigil);drawnSigil=String(pick.sigil)}
  find('.picked h3').textContent=pick.name;
  find('.picked .cost').textContent=pick.cost>0?pick.cost+' '+words.mana:'';
  box.classList.toggle('dry',pick.dryMs>0);
  if(pick.dryMs>0)manaTimer=setTimeout(()=>box.classList.remove('dry'),pick.dryMs);
  box.classList.toggle('cool',pick.left>0);
  sweep(find('.picked circle'),pick.left,pick.cd);
  if(pick.left>0)cooled=setTimeout(()=>box.classList.remove('cool'),pick.left);
  const row=find('.picked .keys');
  row.replaceChildren(...['cast','aim','wheel','shield'].map(name=>{
    const item=document.createElement('span');
    item.append(key(keys[name]||''),words[name]||'');
    if(name==='shield'&&shield&&shield.left>0){
      item.classList.add('rest');
      shieldTimer=setTimeout(()=>item.classList.remove('rest'),shield.left);
    }
    return item;
  }));
}
function cross({show,aim,hit}){
  const box=find('.cross');
  box.hidden=!show;
  box.classList.toggle('aim',!!aim);
  box.classList.toggle('hit',!!hit);
}
function grow({ms}){
  const ring=find('.cross circle');
  ring.parentNode.classList.toggle('full',false);
  ring.ontransitionend=null;ring.style.transition='none';ring.style.strokeDashoffset=100;
  if(!ms)return;
  ring.getBoundingClientRect();
  ring.style.transition=`stroke-dashoffset ${ms}ms linear`;ring.style.strokeDashoffset=0;
  ring.ontransitionend=()=>ring.parentNode.classList.add('full');
}
const seconds=ms=>(Math.ceil(ms/100)/10).toLocaleString(tr?'tr':'en')+' '+state.words.second;
// Mana and rest of the pointed spell. A resting one says when it is ready.
function facts({cost,cd,left}){
  return [cost>0&&cost+' '+state.words.mana,left>0?state.words.ready.replace('%s',seconds(left)):seconds(cd)].filter(Boolean).join('  ·  ');
}
function point(at){
  if(!state.rows)return;
  state.at=at;
  const age=performance.now()-state.opened;
  hand.querySelectorAll('.wheel .spell').forEach(x=>{
    const row=state.rows[+x.dataset.at],on=row.place===at;
    x.classList.toggle('on',on);
    x.classList.toggle('cool',row.left>age);
    x.classList.toggle('dry',row.dryMs>age);
    x.lastChild.textContent=on?facts({...row,left:row.left-age}):'';
  });
  find('.wheel .needle').style.transform=`rotate(${(at-1)*45}deg)`;
  find('.wheel .needle').style.opacity=at?1:0;
}
function wheel({open,rows,at}){
  const box=find('.wheel');
  box.hidden=!open;
  find('.picked').classList.toggle('away',!!open);
  clearInterval(wheelTimer);
  if(!open){state.rows=null;return}
  state.rows=rows;
  state.opened=performance.now();
  const ring=find('.wheel .ring');
  ring.replaceChildren(...rows.map(row=>{
    const item=document.createElement('div'),sign=document.createElement('div'),name=document.createElement('span'),line=document.createElement('p');
    item.className='spell'+(row.place?'':' plain');item.dataset.at=row.place;
    if(row.place){
      const a=(row.place-1)*Math.PI/4;
      item.style.left=50+38*Math.sin(a)+'%';item.style.top=50-38*Math.cos(a)+'%';
    }
    sign.className='sign';name.textContent=row.name;
    item.append(sign,name,line);put(sign,row.sigil);
    return item;
  }));
  point(at);
  wheelTimer=setInterval(()=>point(state.at),100);
}
const calls={
  wand(data){const {rows,opened,at}=state;state={...data,rows,opened,at};chosen()},
  cross,charge:grow,wheel,point:data=>point(data.at)
};
addEventListener('message',({data})=>{if(calls[data.action])ink.then(()=>calls[data.action](data))});
})();
