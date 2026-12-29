// The handheld DUI and the browser proof use the same local 384 × 576 drawing.
function paintLetter(canvas,state){
 const ctx=canvas.getContext('2d');ctx.save();
 const {name,ink,sealed,language}=state;
 const paper=ctx.createLinearGradient(10,10,354,570);
 paper.addColorStop(0,'#e0c18c');paper.addColorStop(.34,'#f5e4be');paper.addColorStop(1,'#d3b581');
 ctx.fillStyle=paper;ctx.fillRect(0,0,384,576);
 ctx.strokeStyle='#976f40';ctx.lineWidth=1.6;ctx.strokeRect(13,13,358,550);
 ctx.textAlign='center';ctx.fillStyle='#472e26';ctx.font='italic 650 38px Book, Georgia, serif';
 ctx.fillText(window.words[language||"en"].letter,192,92,312);
 ctx.fillStyle='#322e2a';ctx.font='italic 620 36px Book, Georgia, serif';
 ctx.fillText(name||'…',192,173,304);
 const en=language==='en';
 ctx.fillStyle='#513929';
 ctx.font='italic 600 24px Book, Georgia, serif';
 const lines=window.words[language||'en'].letterBody;
 lines.forEach((line,i)=>ctx.fillText(line,192,232+i*32,309));
 if(Array.isArray(ink)&&ink.length){
    ctx.lineWidth=3;ctx.lineJoin=ctx.lineCap='round';ctx.strokeStyle='#243338';ctx.beginPath();
    for(const [x,y,start] of ink)ctx[start?'moveTo':'lineTo'](45+x*225,382+y*65);ctx.stroke()
 }else{
    ctx.textAlign='left';ctx.font='italic 630 46px Book, Georgia, serif';const mark=(name||'').split(/\s+/).map(n=>Array.from(n)[0]||'').filter(Boolean).join('. ').toLocaleUpperCase(en?'en':'tr');
    if(mark)ctx.fillText(mark+'.',50,436,193)
 }
 if(sealed){
    const wax=ctx.createRadialGradient(285,454,4,290,467,54);
    wax.addColorStop(0,'#b3472a');wax.addColorStop(.67,'#671713');wax.addColorStop(.74,'#aa442c');wax.addColorStop(1,'#4e120a');
    ctx.fillStyle=wax;ctx.beginPath();ctx.arc(290,467,51,0,2*Math.PI);ctx.fill();
    ctx.fillStyle='#501515';ctx.textAlign='center';ctx.font='italic 650 56px Book, Georgia, serif';ctx.fillText('W',290,487)
 }
 ctx.restore();
}

if(document.getElementById('stage')) startRegister();

function startRegister(){
  const stage=document.getElementById('stage');
  const el=id=>document.getElementById(id);
  const form=el('new'), fields=form.elements;
  const params=new URLSearchParams(location.search);
  const demo=!nativeUI && params.get('demo')==='1';
  let text, info, selected=0, gender=0, waiting=false, editing=false, previous=0, choice=-1;
  const header=el('names');
  const signature=el('signature'),inkBrush=signature.getContext('2d');
  let strokes=[],drawing=false,inkTimer=0,audio,revision=0,confirmed=false,draft=null;
  function compactInk(){
    let up=true;
    const step=Math.max(1,Math.ceil(strokes.length/90)),out=[];
    strokes.forEach(([x,y,start],i)=>{
      if(start)up=true;
      if(i%step===0||i===strokes.length-1){
        out.push([+x.toFixed(3),+y.toFixed(3),up?1:0]);up=false;
      }
    });
    return out;
  }
  const proof=()=>document.body.classList.contains('proof');
  function paintProof(){
    if(!proof()||!editing)return;
    const name=[fields.firstname.value,fields.lastname.value].map(n=>n.trim()).join(' ').trim();
    paintLetter(el('page-preview'),{name,ink:compactInk(),sealed:confirmed,language:document.documentElement.lang})
  }
  function inkPreview(){
    clearTimeout(inkTimer);
    const names=[fields.firstname.value.trim(),fields.lastname.value.trim()];
    const mark=names.map(n=>Array.from(n)[0]||'').filter(Boolean).join('. ').toLocaleUpperCase(document.documentElement.lang);
    el('sig-example').textContent=mark?mark+'.':text.signHint;
    el('sig-example').classList.toggle('empty',!mark);
    el('sig-example').hidden=!!strokes.length;
    el('clear-ink').hidden=!strokes.length;
    if(proof())inkTimer=setTimeout(paintProof,145);
    if(nativeUI&&editing&&!document.body.classList.contains('demo')&&!waiting)
      inkTimer=setTimeout(()=>post('ddwzInk',{name:names.join(' ').trim(),ink:compactInk()}),145);
  }
  function clearInk(){
    inkBrush.clearRect(0,0,640,128);strokes=[];drawing=false;inkPreview()
  }
  function drawInk(e,start){
    const r=signature.getBoundingClientRect();
    if(!r.width||strokes.length>=2400)return;
    const norm=v=>Math.max(0,Math.min(1,v));
    const x=norm((e.clientX-r.left)/r.width),y=norm((e.clientY-r.top)/r.height);
    const prev=strokes[strokes.length-1];strokes.push([x,y,start]);
    if(!start&&prev){
      inkBrush.strokeStyle='#1b3142';inkBrush.lineWidth=4;inkBrush.lineCap='round';
      inkBrush.beginPath();inkBrush.moveTo(prev[0]*640,prev[1]*128);inkBrush.lineTo(x*640,y*128);inkBrush.stroke();
    }
    inkPreview()
  }
  signature.onpointerdown=e=>{
    if(waiting||!editing||e.button!==0||!e.isPrimary)return;
    signature.setPointerCapture(e.pointerId);drawing=true;post('sfx',{name:'sign'});drawInk(e,true)
  };
  signature.onpointermove=e=>{if(drawing&&e.isPrimary&&!waiting)drawInk(e,false)};
  signature.onpointerup=signature.onpointercancel=signature.onlostpointercapture=()=>{
    if(drawing){drawing=false;if(strokes.length<2)clearInk();else inkPreview()}
  };
  el('clear-ink').onclick=clearInk;
  function prepareSound(){
    try{
      if(!window.AudioContext)return;
      audio??=new AudioContext();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
    }catch{}
  }
  function stamp(){
    if(confirmed||!editing||!waiting||document.body.hidden)return;
    confirmed=true;paintProof();form.classList.add('sealed');el('seal-label').textContent=text.sealed;
    el('status').textContent='';
    if(demo)return thud();
    post('sfx',{name:'seal'}).then(done=>{if(!done.ok)thud()});
  }
  function thud(){
    try{
      if(!audio||audio.state!=='running')return;
      const hit=audio.createBufferSource(),buf=audio.createBuffer(1,Math.floor(audio.sampleRate*.26),audio.sampleRate);
      const signal=buf.getChannelData(0);
      for(let j=0;j<signal.length;j++)signal[j]=(2*Math.random()-1)*Math.exp(-j*34/audio.sampleRate);
      hit.buffer=buf;
      const f=audio.createBiquadFilter(),v=audio.createGain();f.type='lowpass';f.frequency.value=740;v.gain.value=.37;
      hit.connect(f).connect(v).connect(audio.destination);hit.start(audio.currentTime+.14);
    }catch{}
  }
  function hideLetter(){
    clearTimeout(inkTimer);drawing=false;confirmed=false;
    form.classList.remove('sealed');document.body.classList.remove('writing');
    strokes=[];inkBrush.clearRect(0,0,640,128);
    if(proof())el('page-preview').getContext('2d').clearRect(0,0,384,576)
  }
  const sample={
    entries:[
      {firstname:'Mira',lastname:'Castellane',gender:1,nationality:'British',birthdate:'2001-03-16',lastVisit:1797197400},
      {firstname:'Emir',lastname:'Voss',gender:0,nationality:'Turkish',birthdate:'1998-08-23',lastVisit:1795334400}
    ],
    capacity:3,nations:['American','British','French','German','Italian','Turkish'],minDate:'1900-01-01',maxDate:'2006-12-31'
  };
  function fit(){stage.style.zoom=Math.min(innerWidth/1920,innerHeight/1080)}
  window.addEventListener('resize',fit);fit();
  function locale(lang){
    document.documentElement.lang=lang==='tr'?'tr':'en';
    text=window.words[document.documentElement.lang];
    for(const [id,key] of Object.entries({academy:'academy',register:'register',heading:'heading',details:'details','new-entry':'newEntry',create:'create','first-label':'first','last-label':'last','country-label':'country','birth-label':'birth','gender-label':'gender'}))el(id).textContent=text[key];
    fields.birthdate.placeholder=text.dateHint;
    el('enter').innerHTML='<kbd>Enter</kbd>'+text.entry;
    el('seal-label').textContent=text.seal;
    el('create').textContent=text.letter;
    el('new-entry').textContent=text.academy;
    el('signature-label').textContent=text.sign;
    signature.setAttribute('aria-label',text.signHint);
    el('clear-ink').textContent=text.resetSign;
    el('navigate').innerHTML='<kbd>↑ ↓</kbd>'+text.pick;
    el('turn').innerHTML='<kbd>Q</kbd>'+text.model+'<kbd>E</kbd>';
    el('turn').hidden=demo;
    document.querySelectorAll('[data-gender]').forEach((btn,i)=>btn.textContent=text.genders[i]);
  }
  async function post(action,data={}){
    if(demo)return {ok:true};
    try{
      const result=await fetch('https://'+GetParentResourceName()+'/'+action,{
        method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8'},body:JSON.stringify(data)
      });
      return await result.json();
    }catch{return {ok:false,reason:'failed'}}
  }
  function setWaiting(value){
    waiting=value;
    document.body.classList.toggle('waiting',value);
    for(const field of form.elements)field.disabled=value;
  }
  function failure(reason){
    const [,key,code]=/^(\S+?)(?: \((K-\d+)\))?$/.exec(reason)||[,'failed'];
    revision++;hideLetter();editing=false;
    setWaiting(false);form.hidden=el('bio').hidden=true;
    header.replaceChildren();el('navigate').hidden=el('turn').hidden=el('return').hidden=true;
    el('status').textContent=(text[key]||text.failed)+(code?' ('+code+')':'');
    el('retry').hidden=false;
    el('retry').innerHTML='<kbd>Enter</kbd>'+text.retry;
  }
  function node(tag,str){
    const element=document.createElement(tag);
    if(str!==undefined)element.textContent=str;
    return element;
  }
  function nationalName(name){
    return Object.prototype.hasOwnProperty.call(text.nationLabels,name)?text.nationLabels[name]:name;
  }
  function initials(){
    if(!demo)return;
    const names=editing?[fields.firstname.value,fields.lastname.value]:[info.entries[selected].firstname,info.entries[selected].lastname];
    el('initials').textContent=names.map(name=>[...name.trim()][0]||'').join('').toLocaleUpperCase(document.documentElement.lang)||'W';
  }
  function dateString(date){
    if(Number.isNaN(date.getTime()))return text.unknown;
    return date.toLocaleDateString(document.documentElement.lang==='tr'?'tr-TR':'en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  }
  function renderProfile(row){
    const fullName=row.firstname+' '+row.lastname;
    el('full-name').textContent=el('full-name').title=fullName;
    const facts=el('facts');
    facts.replaceChildren();
    const attributes=[
      [text.country,nationalName(row.nationality)],
      [text.birth,dateString(new Date(row.birthdate))],
      [text.gender,text.genders[row.gender]],
      [text.arrival,row.lastVisit?dateString(new Date(Number(row.lastVisit)*1000)):text.unknown]
    ];
    if(row.house&&Object.hasOwn(text,row.house))attributes.push([text.house,text[row.house]]);
    if(row.year)attributes.push([text.year,String(row.year)]);
    for(const [key,value] of attributes){
      const line=node('div');
      line.append(node('span',key),node('b',value||text.unknown));
      facts.append(line);
    }
  }
  function setGender(value){
    gender=value;
    document.querySelectorAll('[data-gender]').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===value)));
  }
  function select(index,notify=true){
    if(waiting || index<0 || index>=header.children.length)return;
    selected=index;
    const data=info.entries[index];
    if(data)keepDraft(false);
    const wasEditing=editing;
    editing=!data;
    document.body.classList.toggle('writing',editing);
    if(editing){
      el('folio').textContent=text.volume+'  '+String(index+1).padStart(2,'0');
      el('seal-label').textContent=text.seal;
      if(!wasEditing){clearInk();fillDraft()}
    }else hideLetter();
    el('bio').hidden=editing;form.hidden=!editing;
    el('status').textContent='';el('retry').hidden=true;
    el('return').hidden=!editing||!info.entries.length;
    el('navigate').hidden=editing;el('turn').hidden=demo||editing;
    el('return').innerHTML='<button type="button"><kbd>Esc</kbd>'+text.back+'</button>';
    el('return').firstChild.onclick=()=>select(previous);
    if(!editing){previous=index;renderProfile(data)}
    setGender(editing?gender:0);
    for(const [id,btn] of Array.from(header.children).entries()){
      btn.classList.toggle('active',id===index);
      btn.setAttribute('aria-pressed',String(id===index));
    }
    header.children[index].scrollIntoView({block:'nearest'});
    initials();
    if(notify)post('select',{index:selected+1,gender});
    if(editing)fields.firstname.focus({preventScroll:true});
  }
  // What was written stays until the character exists, so a failed attempt never empties the letter.
  // writing says whether the letter itself was open, only then it opens again.
  function keepDraft(writing){
    const names=['firstname','lastname','nationality','birthdate'];
    if(!editing||!(names.some(k=>fields[k].value)||strokes.length||gender))return;
    draft={writing,values:names.map(k=>[k,fields[k].value]),gender,strokes,count:info.entries.length};
  }
  function restoreDraft(){
    if(draft&&draft.count!==info.entries.length)draft=null;
    if(draft?.writing&&info.canCreate!==false)select(info.entries.length);
  }
  function fillDraft(){
    if(!draft)return;
    gender=draft.gender;
    for(const [k,value] of draft.values)fields[k].value=value;
    strokes=draft.strokes.slice();
    inkBrush.strokeStyle='#1b3142';inkBrush.lineWidth=4;inkBrush.lineCap='round';inkBrush.beginPath();
    for(const [x,y,start] of strokes)inkBrush[start?'moveTo':'lineTo'](x*640,y*128);
    inkBrush.stroke();inkPreview();
  }
  function openRegister(data){
    revision++;hideLetter();info=data;
    if(!Array.isArray(data.entries))info.entries=[];
    if(!Array.isArray(data.nations))info.nations=[];
    previous=0;gender=0;editing=false;
    el('birth-label').textContent=text.birth+'  ·  '+info.minDate.slice(0,4)+'–'+info.maxDate.slice(0,4);
    setWaiting(false);form.reset();
    header.replaceChildren();
    for(const k of ['firstname','lastname']){
      fields[k].minLength=info.minName||2;fields[k].maxLength=info.maxName||50;
    }
    const count=info.entries.length+(info.canCreate!==false&&info.entries.length<info.capacity?1:0);
    for(let i=0;i<count;i++){
      const row=info.entries[i],button=node('button'),order=node('i');
      button.classList.toggle('vacant',!row);
      if(typeof art==='function')order.innerHTML=art('arc','#f2ca88');
      order.append(row?['I','II','III','IV','V','VI','VII','VIII','IX','X'][i]||String(i+1):'+');
      button.title=row?row.firstname+' '+row.lastname:text.create;
      button.append(order,node('span',button.title));
      button.onclick=()=>select(i);
      header.append(button);
    }
    if(typeof paint==='function')paint(header);
    if(count)select((info.latest||1)-1,false);else failure(info.blocked||'failed');
    if(info.blocked&&count)el('status').textContent=text[info.blocked];
    if(count)restoreDraft();
  }
  function suggestions(){
    const current=fields.nationality.value.toLocaleLowerCase();
    const list=el('suggest');
    list.replaceChildren();
    choice=-1;
    for(const value of info.nations){
      const label=nationalName(value);
      if(current && !label.toLocaleLowerCase().startsWith(current) && !value.toLocaleLowerCase().startsWith(current))continue;
      const button=node('button',label);
      button.type='button';button.tabIndex=-1;
      button.onmousedown=e=>e.preventDefault();
      button.onclick=()=>{fields.nationality.value=label;list.hidden=true;fields.birthdate.focus()};
      list.append(button);
    }
    list.hidden=!list.children.length;
  }
  fields.nationality.onfocus=suggestions;
  fields.nationality.oninput=suggestions;
  fields.nationality.onblur=()=>el('suggest').hidden=true;
  fields.nationality.onkeydown=e=>{
    const list=el('suggest');
    if(list.hidden)return;
    if(e.key==='Escape'){list.hidden=true;e.stopPropagation();return}
    if(e.key==='Enter' && choice!==-1){e.preventDefault();e.stopPropagation();list.children[choice].click();return}
    if(!['ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    choice=Math.min(list.children.length-1,Math.max(0,choice+(e.key==='ArrowUp'?-1:1)));
    Array.from(list.children).forEach((btn,i)=>btn.classList.toggle('highlight',i===choice));
    list.children[choice].scrollIntoView({block:'nearest'});
  };
  fields.firstname.oninput=fields.lastname.oninput=()=>{initials();inkPreview()};
  fields.birthdate.oninput=()=>{
    const field=fields.birthdate;
    const raw=field.value.replace(/\D/g,'').slice(0,8);
    field.value=[raw.slice(0,4),raw.slice(4,6),raw.slice(6,8)].filter(Boolean).join('-');
  };
  document.querySelectorAll('[data-gender]').forEach(btn=>btn.onclick=()=>{
    setGender(Number(btn.dataset.gender));post('select',{index:selected+1,gender});inkPreview();
  });
  function registration(){
    const values={gender};
    for(const k of ['firstname','lastname','nationality','birthdate']){
      const input=fields[k],v=input.value.trim();
      if(!v || new TextEncoder().encode(v).length>50){input.focus();return}
      values[k]=v;
    }
    for(const k of ['firstname','lastname']){
      const n=Array.from(values[k]).length;
      if(n<fields[k].minLength||n>fields[k].maxLength){fields[k].focus();return}
    }
    if(info.nations.length){
      const key=values.nationality.toLocaleLowerCase();
      const nation=info.nations.find(n=>[n,nationalName(n)].some(label=>label.toLocaleLowerCase()===key));
      if(!nation){fields.nationality.focus();return}
      values.nationality=nation;
    }
    const date=new Date(values.birthdate+'T00:00:00Z');
    if(!Number.isFinite(date.getTime()) || date.toISOString().slice(0,10)!==values.birthdate ||
        values.birthdate<info.minDate || values.birthdate>info.maxDate){
      fields.birthdate.focus();return;
    }
    return values;
  }
  async function join(){
    if(waiting || !el('retry').hidden)return;
    const details=editing?registration():null;
    if(editing && !details){el('status').textContent=text.invalid;return}
    const seq=revision;
    if(editing){prepareSound();clearTimeout(inkTimer)}
    setWaiting(true);
    el('status').textContent=editing?text.writing:text.join;
    const result=await post('join',{index:selected+1,fields:details,...(editing?{ink:compactInk()}:{})});
    if(seq!==revision)return;
    if(!result.ok){setWaiting(false);el('status').textContent=text[result.reason]||text.failed;return}
    if(demo){
      if(details){stamp();await new Promise(resolve=>setTimeout(resolve,880));if(seq!==revision)return}
      setWaiting(false);
      if(details){
        info.entries.push(details);
        openRegister(info);select(info.entries.length-1);
      }
      el('status').textContent=text.demo;
    }
  }
  el('enter').onclick=join;
  form.onsubmit=e=>{e.preventDefault();join()};
  el('retry').onclick=async()=>{
    if(waiting)return;
    setWaiting(true);el('status').textContent=text.loading;
    const response=await post('retry');
    if(!response.ok)failure('failed');
  };
  window.addEventListener('keydown',e=>{
    if(document.body.hidden||waiting)return;
    if(!el('retry').hidden){
      if(e.key==='Enter'){e.preventDefault();if(!e.repeat)el('retry').click()}
      return;
    }
    if(editing){
      if(e.key==='Escape' && info.entries.length)select(previous);
      return;
    }
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      e.preventDefault();
      const n=header.children.length;
      select((selected+(e.key==='ArrowDown'?1:-1)+n)%n);
    }
    if(e.key==='Enter'&&!e.repeat){e.preventDefault();join()}
    if(!demo && !e.repeat && (e.code==='KeyQ'||e.code==='KeyE'))post('rotate',{direction:e.code==='KeyQ'?-1:1});
  });
  function receive({action,lang,data}){
    if(action==='ddwzConfirmed'){stamp();return}
    keepDraft(true);
    if(action==='close'){revision++;hideLetter();form.reset();document.body.hidden=true;return}
    if(!['open','error'].includes(action))return;
    locale(lang);document.body.hidden=false;
    if(action==='error')failure(data);else openRegister(data);
  }
  fiber();
  if(demo){
    document.body.classList.add('demo');
    if(params.get('surface')==='1'){
      document.body.classList.add('proof');
      document.fonts.ready.then(paintProof);
    }
    document.body.style.setProperty('--backdrop','url("'+kit+'assets/city.webp")');
    el('paper').hidden=false;
    el('mark').innerHTML=art('arc','#d7c69a')+art('fern','#e3c393',600,650)+art('fern','#aacdc4',600,650)+art('sig3','#ffdda3');
    paint(el('mark'));
    if(params.get('empty')==='1')sample.entries=[];
    receive({action:'open',lang:params.get('lang')||'tr',data:sample});
  }else if(nativeUI){
    window.addEventListener('message',event=>{if(event.data)receive(event.data)});
    post('ready');
  }
}
