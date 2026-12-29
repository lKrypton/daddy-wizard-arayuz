const stage=document.getElementById('stage');
const el=selector=>document.querySelector(selector);
const tr=new URLSearchParams(location.search).get('lang')!=='en';
const post=(action,value={})=>fetch('https://'+GetParentResourceName()+'/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(value)}).catch(()=>{});
const columns=6,size=columns*5;
let packet,chosen=6,origin='all',chapter='',query='',matches=[],words=new Map(),chapters=[],totals={};
let previous={};
function node(tag,content){
  const item=document.createElement(tag);
  if(content!==undefined)item.textContent=content;
  return item;
}
// Only the shared kit's canvas markup is parsed. All labels use textContent.
const drawing=(name,tone)=>document.createRange().createContextualFragment(art(name,tone));
// Numbers of deleted spells are missing in the book, so a place is not a number.
const spell=id=>packet.spells.find(s=>s.id===id);
const sig=(i,tone)=>drawing('sig'+Number(spell(i)?.sigil??i),tone);
const fold=s=>s.toLocaleLowerCase('tr').replaceAll('ı','i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
// all, world: spells of the books, films and games, ours: our own ideas.
// A closed spell is not in the book. Only a tester who asked for the closed ones has them (shut).
const known=s=>!s.closed||packet.shut;
const within=s=>known(s)&&(origin==='all'||origin==='ours'===!!s.ours);
// Text for searching and the chapter list are built once per book, the chapters again for each origin.
function study(){
  const l=packet.labels,all=packet.spells.filter(known),ours=all.filter(s=>s.ours).length;
  words=new Map(packet.spells.map(({id,mode})=>[id,fold([l['name'+id],l['group'+id],l['mode_'+mode],l['hint'+id]].join(' '))]));
  totals={all:all.length,world:all.length-ours,ours};
  sort();
}
function sort(){
  const l=packet.labels,count=new Map();
  for(const s of packet.spells.filter(within))count.set(l['group'+s.id],(count.get(l['group'+s.id])||0)+1);
  chapters=[...count];
  if(!count.has(chapter))chapter='';
}
// Leaving a search keeps the found spell, even outside the chapter it began in.
function leaveSearch(){
  query='';
  if(chapter&&packet.labels['group'+chosen]!==chapter)chapter='';
  render();
}
function findSpells(){
  const term=fold(query.trim()),num=term.replace(/^#/,''),l=packet.labels;
  matches=packet.spells.filter(within).filter(({id})=>term ? (/^\d+$/.test(num)?id===Number(num):words.get(id).includes(term)) : !chapter||l['group'+id]===chapter);
  const named=({id})=>fold(l['name'+id]).includes(term)?0:1;
  if(term)matches.sort((a,b)=>named(a)-named(b));
  if(matches.length&&!matches.some(x=>x.id===chosen))chosen=matches[0].id;
}
function turn(step,focusSpell=false){
  const total=Math.ceil(matches.length/size);
  if(total<2)return;
  const at=matches.findIndex(x=>x.id===chosen),next=(Math.floor(at/size)+step+total)%total;
  chosen=matches[Math.min(next*size+at%size,matches.length-1)].id;
  render(focusSpell);
  if(!demo)post('page');
}
// Only condense unusually wide names that exceed the two-line space.
function fitNames(grid){
  if(!grid.isConnected)return;
  const names=grid.querySelectorAll('.spell.long>span:last-child');
  const wide=[...names].filter(label=>label.offsetHeight>2*parseFloat(getComputedStyle(label).lineHeight)+1);
  for(const label of wide)label.classList.add('compact');
}
function render(focusSpell=false){
  const {active:set,sets,labels:l,spells}=packet;
  const first=spells.find(known);
  if(!first){
    stage.replaceChildren();
    stage.hidden=true;
    return act('close');
  }
  stage.hidden=false;
  document.documentElement.lang=l.book_language;
  if(!spell(chosen)||!known(spell(chosen)))chosen=first.id;
  if(words.size!==spells.length)study();
  findSpells();
  const page=Math.floor(Math.max(0,matches.findIndex(x=>x.id===chosen))/size),pages=Math.ceil(matches.length/size);
  const focus=document.activeElement,typing=focus?.id==='seek',caret=typing?focus.selectionStart:0;
  const held=stage.contains(focus)&&Object.entries(focus.dataset)[0];
  const s=spell(chosen),hint=s.closed?l.closed_note:l['hint'+chosen],belt=sets[set-1];
  const book=el('#book-template').content.firstElementChild.cloneNode(true);
  const get=selector=>book.querySelector(selector);
  const styles=getComputedStyle(document.documentElement);
  const light=styles.getPropertyValue('--ui-ink').trim(),gold=styles.getPropertyValue('--ddwz-gold').trim();
  document.querySelector('title').textContent=l.book;
  for(const item of book.querySelectorAll('[data-label]'))item.textContent=l[item.dataset.label];
  get('[data-label="stowed"]').hidden=!packet.bare;
  for(const btn of book.querySelectorAll('[data-set]')){
    if(!btn.dataset.set)btn.dataset.set=3-set;
    else btn.classList.toggle('active',Number(btn.dataset.set)===set);
  }
  const drill=get('.drill');
  drill.title=l.trainingtext;
  drill.classList.toggle('active',!!packet.practice);
  get('.drill span').textContent=packet.practice?l.stop:l.start;

  const origins=get('.origins');
  for(const name of ['all','world','ours']){
    const btn=node('button');
    btn.dataset.origin=name;
    btn.classList.toggle('active',name===origin);
    btn.append(node('span',l['origin_'+name]),node('span',totals[name]));
    origins.append(btn);
  }
  const list=get('.chapters');
  for(const [name,total] of [['',totals[origin]],...chapters]){
    const btn=node('button');
    btn.dataset.chapter=name;
    btn.classList.toggle('active',!query.trim()&&name===chapter);
    btn.append(node('span',name||l.all_chapters),node('span',total));
    list.append(btn);
  }
  const search=get('#seek');
  search.placeholder=l.search_placeholder;
  search.setAttribute('aria-label',l.search_label);
  get('.folios').hidden=get('.paging').hidden=pages<=1;
  get('.folios span').textContent=(page+1)+'  /  '+pages;
  get('[data-turn="-1"]').setAttribute('aria-label',l.pages+' −');
  get('[data-turn="1"]').setAttribute('aria-label',l.pages+' +');

  const grid=get('.spells');
  grid.style.setProperty('--columns',columns);
  get('.chapter').hidden=!matches.length;
  if(!matches.length){
    const empty=node('p',l.search_empty);
    empty.className='empty';
    grid.append(empty);
  }else{
    for(const {id} of matches.slice(page*size,(page+1)*size)){
      const btn=node('button'),mark=node('span'),name=l['name'+id],active=id===chosen;
      btn.dataset.pick=id;
      btn.className='spell';
      btn.classList.toggle('active',active);
      btn.classList.toggle('long',name.length>15);
      mark.className='mark';
      if(active)mark.append(drawing('arc',gold));
      mark.append(sig(id,active?gold:light));
      if(belt.includes(id))mark.append(node('kbd',belt.indexOf(id)+6));
      btn.append(mark,node('span',name));
      grid.append(btn);
    }
    get('.sigil').append(sig(chosen,gold));
    get('.kind').textContent=[l['origin_'+(s.ours?'ours':'world')],l['group'+chosen],s.mode&&l['mode_'+s.mode],'#'+chosen].filter(Boolean).join('  ·  ');
    const title=get('h2');
    title.textContent=l['name'+chosen];
    title.classList.toggle('long',title.textContent.length>15);
    get('.description').textContent=l['desc'+chosen];
    get('.hint').hidden=!hint;
    if(hint)get('.hint').textContent=hint;
    const facts=get('.facts');
    const fact=(value,unit)=>{
      if(facts.childElementCount)facts.append(node('span','  ·  '));
      facts.append(node('b',value),node('span',' '+unit));
    };
    fact(s.cost,l.mana_unit);
    fact(s.cd,l.cooldown_unit);
    if(s.year)facts.append(node('span','  ·  '+l.year_from.replace('%s',s.year)));
    if(s.mode==='master')fact((packet.mastery||0)+'/'+(packet.goal||3),l.mastery);
    get('.assignment').textContent=l['set'+set]+'  ·  '+l.slot;
    belt.forEach((id,i)=>{
      const btn=node('button');
      btn.className='slot';
      btn.classList.toggle('active',chosen===id);
      btn.classList.toggle('bound',previous.set===set&&previous.belt[i]!==id);
      btn.dataset.assign=i+1;
      btn.title=l['name'+id];
      btn.setAttribute('aria-label',l.slot+' '+(i+6));
      btn.append(sig(id,chosen===id?gold:light),node('kbd',i+6));
      get('.assign').append(btn);
    });
  }
  if(previous.chosen!==chosen)book.classList.add('selecting');
  if(previous.page!==page||previous.chapter!==chapter||previous.origin!==origin)book.classList.add('turning');
  if(previous.set!==set)book.classList.add('switching');
  previous={chosen,page,chapter,origin,set,belt:belt.slice()};
  stage.replaceChildren(book);
  search.value=query;
  if(typing){search.focus({preventScroll:true});search.setSelectionRange(caret,caret)}
  else if(focusSpell||held?.[0]==='pick')get('.spell.active')?.focus({preventScroll:true});
  else if(held)[...stage.querySelectorAll('[data-'+held[0]+']')].find(x=>x.dataset[held[0]]===held[1])?.focus({preventScroll:true});
  paint(stage);
  if(document.fonts.status==='loaded')fitNames(grid);
  else document.fonts.ready.then(()=>fitNames(grid));
}
function act(op,slot){
  if(op==='assign'&&!matches.length)return;
  if(!demo)return post('book',{op,slot,id:chosen});
  if(op==='close')return stage.hidden=true;
  if(op==='practice')packet.practice=!packet.practice;
  if(op==='switch')packet.active=slot;
  if(op==='assign'){
    const slots=packet.sets[packet.active-1],old=slots.indexOf(chosen);
    if(old!==-1)slots[old]=slots[slot-1];
    slots[slot-1]=chosen;
  }
  render();
}
stage.oninput=e=>{
  if(e.target.id!=='seek'||e.isComposing)return;
  query=e.target.value;render();
};
stage.onclick=e=>{
  const btn=e.target.closest('button');
  if(!btn)return;
  const d=btn.dataset;
  if(d.pick){chosen=+d.pick;render()}
  else if(d.origin){origin=d.origin;sort();render()}
  else if(d.chapter!==undefined){chapter=d.chapter;query='';render()}
  else if(d.turn)turn(+d.turn);
  else if(d.set)act('switch',+d.set);
  else if(d.assign)act('assign',+d.assign);
  else act(d.practice!==undefined?'practice':'close');
};
let wheelAt=-500;
stage.addEventListener('wheel',e=>{
  if(!packet||stage.hidden||Math.abs(e.deltaY)<4||performance.now()-wheelAt<220)return;
  wheelAt=performance.now();turn(Math.sign(e.deltaY));
},{passive:true});
addEventListener('keydown',e=>{
  if(!packet||e.repeat)return;
  const k=e.code;
  if(stage.hidden){if(demo&&(k==='KeyB'||k==='Escape'))render();return}
  if(e.target?.id==='seek'){
    if(k==='Escape'||k==='Enter'){
      e.preventDefault();e.target.blur();
      if(k==='Escape')leaveSearch();
    }
    return;
  }
  if(e.key==='/'||(e.ctrlKey&&k==='KeyF')){
    e.preventDefault();el('#seek').focus();el('#seek').select();return;
  }
  if(k==='Escape'&&query)return leaveSearch();
  if(['Escape','KeyB'].includes(k))act('close');
  else if(k==='KeyQ'||k==='KeyE')act('switch',3-packet.active);
  else if(/^(Digit|Numpad)[6-9]$/.test(k))act('assign',Number(k.slice(-1))-5);
  else if(k==='PageDown'||k==='PageUp'){e.preventDefault();turn(k==='PageDown'?1:-1,true)}
  else if(k.startsWith('Arrow')){
    e.preventDefault();
    const total=matches.length,at=matches.findIndex(x=>x.id===chosen);
    if(!total)return;
    chosen=matches[(at+total*columns+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[k]||0))%total].id;
    render(true);
  }
});
addEventListener('message',async({data})=>{
  if(data.action==='foley'){window.WizardFoley?.play(data);return}
  if(data.action==='wind'){window.WizardFoley?.wind(data.volume);return}
  if(data.action==='silence'){window.WizardFoley?.stop();return}
  if(data.action==='close'){stage.hidden=true;return}
  if(data.action==='book'){
    if(data.spells||data.shut!==packet?.shut)words=new Map();
    packet={...packet,...data};
    if(!packet.spells||!packet.labels)return;
    await ink;render()
  }
});
ink.then(()=>{
  if(demo){const script=document.createElement('script');script.src='sample.js';document.body.appendChild(script)}
  else if(typeof GetParentResourceName==='function')post('ready');
});
