// Offline fixtures only. Use controls and their normal change events for deep links.
const tr = new URLSearchParams(location.search).get('lang') !== 'en';
const T = (a,b) => tr ? a : b;
const names = ['Elif Karaca','Mert Aydın','Deniz Aksoy','Selin Erdem','Yiğit Şahin','Ceren Yalçın','Arda Kılıç','Eylül Taşkın','Ömer Kurt','Mira Castellane','Baran Sezer','İpek Günay','Lina Çelik','Alp Güven','Duru Ayaz','Rüzgâr Altın','Cem Şen','Nehir Toprak','Kerem Koç','Alara Gür','Ezgi Ateş','Ege Bilgin','Sarp Duman','Ada Işık','Erin Kaya','Asya Yıldırım','Umut Demir','İrem Güneş','Selim Özkan','Ayşegül Şehrazat İpek Gökçen Yıldırımoğlu Erdemi'];
const samplePlayers = names.map((name,i) => ({src:i+3,name,house:['eagle','lion','badger','serpent'][i%4],year:i%7+1,selectable:i!==2 && i!==18}));
const sampleAll = Object.fromEntries([...target,...world].flatMap(group => Object.keys(group[1])).map(key => [key,true]));
const sampleDesk = {logs:true,duty:location.hash !== '#nobetdisi',key:'k',choices:sampleAll,reports:true,history:true,bans:true,world:true,moneyLimit:1e9,itemLimit:1000,maxMinutes:525600};
const sampleShops = ['apothecary','owlery','alchemist','bookshop','tailor','stationery','greenhouse','post','bakery','archives','stables','observatory','herbs','crystals','workshop','market'].map((id,i)=>{
  const live = {label:i===0?T('Şifalı otlar','Medicinal herbs'):id,coords:{x:163.42,y:20.16,z:30.5,w:90},open:true,items:[{item:'ddwz_vial',price:12}],hours:{open:9,close:18}};
  return {id,live:i===3?null:live,version:i%4,origin:['edited','file','added','removed'][i%4],...(i===0?{draftVersion:4,draft:{action:'set',value:{...live,label:T('Şifa ve iksir','Remedies and potions')}}}:i===2?{draftVersion:2,draft:{action:'remove'}}:{})};
});
const setting = (key,def,value,extra={})=>({key,def,value,default:value,version:1,...extra});
const spellNames=['Lumos','Accio','Protego','Expelliarmus','Crucio','Imperio','Reducto','Descendo'];
const sampleSpells=Array.from({length:120},(_,i)=>({id:String(i),version:0,origin:'file',live:{enabled:i%8!==4&&i%8!==5,why:i%8===4||i%8===5?T('yasak lanet','forbidden curse'):undefined}}));
const sampleCatalog = [
  {resource:'ddwz_chat',settings:[
    setting('range',{type:'number',min:1,max:100,step:1,unit:'m',group:'hearing',order:1},25,{default:20,changed:true}),
    setting('links',{type:'boolean',group:'hearing',order:2},false),
    setting('limit',{type:'integer',min:1,max:250,group:'hearing',order:3,restart:true},120,{changed:true,default:100,pending:true}),
    setting('ink',{type:'color',group:'format',order:1},'#ced6e6'),
    setting('greeting',{type:'text',max:100,long:true,group:'format',order:2},T('Okula hoş geldin.','Welcome to the school.')),
    setting('words',{type:'list',of:{type:'text',max:40},max:200,group:'format',order:3},[T('örnek','sample')],{default:[],changed:true}),
    setting('tasks',{type:'map',keys:'text',of:{type:'list',max:20,of:{type:'record',fields:{kind:{type:'choice',options:['answer','spell']},count:{type:'integer',min:1,max:9,optional:true},items:{type:'list',of:{type:'text'}}}}}}, {charms:[{kind:'spell',count:2,items:['ddwz_vial']}]})
  ]},
  {resource:'ddwz_shops',settings:[setting('limit',{type:'integer',min:1,max:500},100)],content:[{kind:'shops',rows:sampleShops.length,drafts:2,def:{fields:{
    label:{type:'text',max:60},coords:{type:'vector4',place:true},open:{type:'boolean',optional:true,client:false},
    items:{type:'list',max:100,of:{type:'record',fields:{item:{type:'item'},price:{type:'integer',min:0,max:9999}}}},
    hours:{type:'map',keys:'text',of:{type:'integer',min:0,max:24}}
  }}}]},
  ...['lessons','inventory','school','duels','portals','library','houses','rewards','spells','staff','events'].map((name,i)=>({resource:'ddwz_'+name,settings:[
    setting('open',{type:'boolean'},true),setting('limit',{type:'integer',min:1,max:250,restart:true},20+i),setting('coords',{type:'vector3'},{x:30,y:24,z:108})
  ],...(name==='spells'&&{content:[{kind:'spells',fixed:true,integer:true,rows:sampleSpells.length,drafts:0,def:{fields:{enabled:{type:'boolean'},why:{type:'text',max:200,optional:true}}}}]})}))
];
const demoLabels={
  'setting_group.hearing':T('Sohbet','Chat'),'setting_group.format':T('Görünüm ve metin','Appearance and text'),
  'setting.range.label':T('Duyma mesafesi','Hearing distance'),'setting.range.help':T('Yerel sohbetin duyulduğu en uzak mesafe.','Maximum distance for local chat.'),
  'setting.links.label':T('Bağlantılara izin ver','Allow links'),'setting.limit.label':T('Üst sınır','Limit'),'setting.ink.label':T('Yazı rengi','Text colour'),
  'setting.greeting.label':T('Karşılama iletisi','Welcome message'),'setting.words.label':T('Sözcükler','Words'),'setting.tasks.label':T('Görevler','Tasks'),
  'setting.tasks.kind.label':T('Adım türü','Step type'),'setting.tasks.spell':T('Büyü yaptır','Cast spell'),'setting.tasks.answer':T('Cevapla','Answer'),
  'setting.tasks.count.label':T('Tekrar','Repeat'),'setting.tasks.items.label':T('Eşyalar','Items'),'setting.open.label':T('Etkin','Enabled'),'setting.coords.label':T('Konum','Location'),
  'content.spells.label':T('Büyüler','Spells'),'content.shops.label':T('Dükkânlar','Shops'),'content.shops.label.label':T('Dükkân adı','Shop name'),'content.shops.coords.label':T('Konum','Location'),
  'content.shops.open.label':T('Satış durumu','Shop status'),'content.shops.items.label':T('Satılan eşyalar','Stock'),'content.shops.items.item.label':T('Eşya kodu','Item code'),
  'content.shops.items.price.label':T('Fiyat','Price'),'content.shops.hours.label':T('Çalışma saatleri','Opening hours')
};
const sampleCore = {
  ChangeSettings(changes) {
    for (const change of changes) {
      const item = sampleCatalog.find(r=>r.resource===change.resource).settings.find(s=>s.key===change.key);
      item.value = change.reset ? item.default : change.value;
      item.changed = !change.reset;
      item.version++;
    }
    return 1;
  },
  SaveDraft(resource,kind,id,change) {
    let row = sampleShops.find(r=>r.id===id);
    if (!row) sampleShops.push(row={id,live:null,version:0,origin:'added'});
    row.draftVersion = change.version + 1;
    row.draft = {action:change.reset?'reset':change.remove?'remove':'set',value:change.value};
    return 1;
  },
  DiscardDraft(resource,kind,ids) {
    for (const row of sampleShops) if (ids.includes(row.id)) {
      delete row.draft;
      delete row.draftVersion;
    }
    return 1;
  },
  PublishContent(resource,kind,ids) {
    for (const id of ids) {
      const row = sampleShops.find(r=>r.id===id);
      if (row.draft.action==='set') row.live=row.draft.value;
      if (row.draft.action==='remove') row.live=null;
      sampleCore.DiscardDraft(resource,kind,[id]);
    }
    return 1;
  },
  PatchContent(resource,kind,ids,fields) {
    for (const row of sampleSpells) if (ids.includes(row.id)) row.live={enabled:fields.enabled,why:fields.why||undefined};
    return 1;
  },
  GetCatalog:()=>sampleCatalog,GetContent:(resource,kind)=>kind==='spells'?sampleSpells:sampleShops,GetPermissionNodes:()=>['settings.chat','content.shops.shops'],
  GetSettingHistory:()=>Array.from({length:12},(_,i)=>({version:27-i,name:names[i],at:1798459200-i*38754,reason:i%2?T('Dükkân saatleri','Shop hours'):T('Ders sırasında sohbet mesafesi','Chat range during class'),changes:[i%2?
    {resource:'ddwz_shops',scope:'shops',item:'owlery',state:'draft',old:{open:8},new:{open:9}}:
    {resource:'ddwz_chat',scope:'',item:'range',state:'live',oldState:'set',old:20+i,newState:'set',new:25+i}]})),
  ExportSettings:()=>({format:'ddwz-settings',version:1,resources:{ddwz_chat:{settings:{range:25,links:false,rate:600},content:{}}}}),
  ImportSettings:()=>({changes:[{resource:'ddwz_chat',scope:'',item:'range',old:20,new:25},{resource:'ddwz_chat',scope:'',item:'links',old:true,new:false}],problems:[{resource:'ddwz_chat',scope:'',item:'rate',code:'invalid',detail:{code:'range'}}]})
};
const tickets = (tr?['Kütüphaneden çıkarken kapıda sıkıştım. Konumumu değiştirmeme yardım edebilir misiniz?','Ders kaydım görünmüyor.','Düello sona erdi ama hâlâ arenadayım.','Eşyalarımı sandıktan alamıyorum.','Uçuş dersine katılamıyorum.','Revirde hareket edemiyorum.','Dükkân kapısını açamıyorum.','Sınıfa nasıl gidebilirim?','Kitap tesliminde hata alıyorum.','Hane puanımız güncellenmedi.']:
['I got stuck in the library doorway. Could you help me move?','My lesson is missing.','The duel ended but I am still in the arena.','I cannot open the chest.','I cannot join the flying class.','I cannot move in the infirmary.','The shop door is stuck.','Where is my class?','I cannot return a book.','House points are missing.']).map((body,i)=>({number:420-i,body,name:names[i],state:['mine','free','taken','free'][i%4]}));
const reasons=tr?['Koridorda düello','Ders alanı kontrolü','Düello sonrası','Etkinlik ödülü']:['Duel in the corridor','Classroom check','After a duel','Event reward'];
const ledgerRows = Array.from({length:200},(_,i)=>({id:String(i+1),stamp:'28.12.2026 '+(18-Math.floor(i/60))+':'+String(59-i%60).padStart(2,'0'),actor:names[i%4],target:names[(i+5)%30],action:['warn','visit','revive','give_item'][i%4],reason:reasons[i%4],outcome:i%7===3?'partial':i%13===2?'unknown':i%17===5?'denied':'done'}));
// Error log fixtures share the live callback shapes. The stream runs only during a visit.
const logFixtures = (() => {
  const start = Math.floor(Date.now()/1000);
  const stamp = time => {
    const iso = new Date(time*1000).toISOString();
    return iso.slice(0,10).split('-').reverse().join('.')+' '+iso.slice(11,16)+' UTC';
  };
  const examples = [
    ['inventory','lua',T('Eşya taşınırken hedef yuva bulunamadı.','The destination slot was missing during an item transfer.')],
    ['lessons','sql',T('Ders kaydı yazılırken bağlantı kesildi.','Connection lost while saving the lesson.')],
    ['spells','denied',T('Öğrenci bu büyüyü henüz öğrenmedi.','The student has not learned this spell yet.')],
    ['duels','suspect',T('Aynı düello için birden çok ödül isteği.','Repeated reward requests for one duel.')],
    ['portals','slow',T('Geçiş noktası beklenenden geç yüklendi.','The destination took too long to load.')],
    ['library','boot',T('Katalog dizini açılamadı.','The catalogue index could not be opened.')],
    ['shops','timeout',T('Satın alma isteği zamanında tamamlanmadı.','Purchase request timed out.')],
    ['houses','warn',T('Hane puanı için dönem bilgisi eksik.','Term missing for house points.')],
    ['chat','shown',T('Mesaj gönderilemedi.','The message could not be sent.')],
    ['staff','error',T('Görev çizelgesi güncellenemedi.','The duty schedule could not be updated.')],
    ['events','sync',T('Etkinlik saati uyuşmuyor.','Event time mismatch.')]
  ];
  const resources = examples.map(([resource])=>'ddwz_'+resource);
  const trace = Array.from({length:180},(_,i)=>'  @ddwz_inventory/server/slots.lua:'+ (198-i)+'  transferSlot('+i+')\n').join('').slice(0,8000);
  const makeIssue = i => {
    const [name,kind,text] = examples[i%examples.length], at = start-i*350;
    const state = i%4===2 ? 'resolved':'open', side = i%4===3 ? 'client':'server';
    const message = i===0 ? (text+' '+T('Aktarım durduruldu. Önceki yuva korundu. ','Transfer halted. Original slot retained. ')+Array.from({length:80},(_,j)=>' slot['+j+'] = nil').join('')).slice(0,1000):text;
    return {code:'K'+(10420+i),kind,resource:'ddwz_'+name,message,place:side+'/main.lua:'+(196-i),side,
      level:kind==='warn'?'warn':'error',count:i===0?99999:2+i*3,players:i===0?38:i%6+1,
      first:stamp(at-31500),last:stamp(at),at,state,returned:i%8===3,
      note:i===0?T('Çanta aktarımını kontrol et.','Check the bag transfer.'):'',by:i===0?names[1]:'',
      player:names[i%names.length],src:i%5===4?undefined:i%names.length+3};
  };
  const issues = Array.from({length:65},(_,i)=>makeIssue(i));
  const event = (row,i,op) => ({id:i+1,code:row.code,kind:row.kind,resource:row.resource,
    message:row.message.split('. ')[0], name:'transferSlot',at:row.at-i*65,stamp:stamp(row.at-i*65),
    operation:op || 'OP-'+(8134-i),detail:{slot:i+2,amount:3},src:row.src,player:row.player});
  const watched = [{ref:'watch-4',player:names[1],src:4,by:names[0],ends:start+3600},
    {ref:'watch-5',player:names[2],by:names[0],ends:start+5400}];
  const levels = [{resource:resources[0],level:'debug',ends:start+1800},{resource:resources[1],level:'warn'}];
  const matches = (q,r) => (!q.kind || q.kind===r.kind) && (!q.state || q.state===r.state) &&
    (!q.resource || q.resource===r.resource) && (!q.hours || r.at>=start-q.hours*3600) &&
    (!q.person || (/^\d+$/.test(q.person)?String(r.src)===q.person:r.player.toLowerCase().includes(q.person.toLowerCase()))) &&
    (!q.text || (r.code+' '+r.message).toLowerCase().includes(q.text.toLowerCase()));
  let timer, serial=0;
  function stream(query) {
    clearInterval(timer);
    timer = setInterval(()=>{
      const row = makeIssue(issues.length);
      row.at = Math.floor(Date.now()/1000);
      row.last = stamp(row.at);
      issues.unshift(row);
      const changed = issues.find(r=>r.code==='K10420');
      changed.count++;
      changed.last=row.last;
      changed.at=row.at;
      window.postMessage({action:'logs',data:{items:[row,changed].filter(r=>matches(query,r)),missed:++serial%5===0 && !query.text ? 2:0}},'*');
    },6500);
  }
  return {
    logs(q) {
      if (q.resource != null && !/^ddwz_[a-zA-Z0-9_]+$/.test(q.resource)) return {code:'invalid'};
      stream(q);
      const rows = issues.filter(r=>matches(q,r));
      const index = q.cursor ? rows.findIndex(r=>r.code===q.cursor)+1 : 0;
      const items = rows.slice(index,index+50);
      return {items,next:rows.length>index+50?items[49].code:undefined};
    },
    logsOff() { clearInterval(timer); return true; },
    log({code,cursor}) {
      const row = issues.find(r=>r.code===code);
      const items = Array.from({length:4},(_,i)=>event(row,(+cursor||0)+i));
      return cursor ? {items}:{items,next:'4',issue:{...row,trace:code==='K10420'?trace:'@'+row.resource+'/'+row.place}};
    },
    logMark({code,note,state}) {
      const row = issues.find(r=>r.code===code);
      if (state) { row.state=state; row.returned=false; }
      row.note=note;
      row.by=names[3];
      return {...row};
    },
    logTrail({operation}) {
      const row=issues.find(r=>r.code==='K10420');
      const items = ['transferSlot','checkSlot','findBag','openInventory','access'].map((name,i)=>({
        ...event(row,i,operation),name,kind:i?'':'lua',code:i?'':row.code,message:i?'':row.message.split('.')[0]}));
      return {items,missing:['ddwz_shops']};
    },
    logSummary({hours}) {
      const rows=issues.filter(r=>matches({hours},r)), kinds={};
      for (const row of rows) kinds[row.kind]=(kinds[row.kind]||0)+row.count;
      return {open:rows.filter(r=>r.state==='open').length,kinds,resources:resources.map(resource=>{
        const list=rows.filter(r=>r.resource===resource);
        return {resource,count:list.reduce((n,r)=>n+r.count,0),issues:list.length,last:list[0]?.last};
      }).filter(r=>r.count)};
    },
    logTools:()=>({ready:true,resources,watched,levels,common:'info'}),
    logWatch({src,minutes}) {
      watched.push({ref:'demo-'+src,src,player:names[src-3],by:names[0],ends:start+minutes*60});
      return true;
    },
    logUnwatch({ref}) { watched.splice(watched.findIndex(r=>r.ref===ref),1); return true; },
    logLevel({resource,minutes,level}) {
      const i = levels.findIndex(r=>r.resource===resource);
      if (i>=0) levels.splice(i,1);
      if (level) levels.push({resource,level,ends:minutes?start+minutes*60:undefined});
      return true;
    }
  };
})();


window.calls=[];
window.sample=(name,data)=>{
  window.calls.push([name,data]);
  const person=()=>({...samplePlayers.find(p=>p.src===data.src),number:'DW-0042',key:'k',choices:sampleAll,moneyLimit:1e9,itemLimit:1000,maxMinutes:525600,
    job:'professor',jobLabel:T('Profesör','Professor'),gradeLabel:T('Asistan','Assistant'),duty:true,warnings:[{stamp:'20.12.2026',reason:reasons[0]}],
    notes:[{stamp:'21.12.2026',author:names[1],body:T('Uyarıldı, özür diledi.','Apologised after a warning.')}],
    jobs:[{value:'professor',label:T('Profesör','Professor'),grades:[{value:0,label:T('Asistan','Assistant')},{value:1,label:T('Profesör','Professor')}]}]});
  const ticket=()=>tickets.find(t=>t.number===data.number);
  const answers={
    ...logFixtures,
    desk:()=>sampleDesk,players:()=>({items:samplePlayers.filter(p=>(p.src+' '+p.name+' '+L('house_'+p.house)).toLowerCase().includes(data.text.toLowerCase())),page:1,pages:1,key:'k'}),
    detail:person,refresh:person,settings:()=> (sampleCore[data.method]||(()=>1))(...JSON.parse(data.body)),words:()=>demoLabels,names:()=>Object.fromEntries(sampleSpells.map((row,i)=>[row.id,spellNames[i%spellNames.length]])),
    act:()=>{if(data.action==='shift') sampleDesk.duty=!sampleDesk.duty;
      return data.action==='inspect_bag'?{rows:[{slot:1,label:T('Şişe','Bottle'),count:3}]}:data.action==='balance'?{balance:1250}:true;},
    reports:()=>({items:tickets}),case:()=>({...ticket(),canReply:true,replies:ticket().replies||[{body:T('Kuzey kapısındayım, merdivenlerin yanında.','I am at the north door, near the stairs.')}],key:'k'}),
    caseAction:()=>{if(data.action==='claim') ticket().state='mine';if(data.text)(ticket().replies??=[]).push({body:data.text});return true;},
    ledger:()=>({items:ledgerRows.filter(r=>(!data.action||data.action===r.action)&&(!data.outcome||data.outcome===r.outcome)&&(r.actor+' '+r.target).toLowerCase().includes(data.person.toLowerCase())),pages:1}),
    bans:()=>({items:Array.from({length:18},(_,i)=>({id:('f5d807c1af493a2e7b0c6d42b15e10'+String(i+10)),created:(28-i)+'.12.2026',expires:i%3?'04.01.2027':null,reason:[T('Hile','Cheating'),T('Tekrarlanan kural ihlali','Repeated violations'),T('Etkinliği engelleme','Event disruption')][i%3]})),pages:1}),
    close:()=>messages.close()
  };
  if (location.hash==='#kayityok' && name in logFixtures && name!=='logsOff') return {code:'unavailable'};
  return answers[name]?.(data);
};
addEventListener('hashchange',()=>location.reload());
fetch('../locales/'+(tr?'tr':'en')+'.json').then(r=>r.json()).then(async list=>{
  document.body.classList.add('demo');
  messages.setup({labels:list,language:tr?'tr':'en'});
  messages.open({});
  const state=location.hash.slice(1)||'oyuncular';
  const frame=()=>new Promise(done=>requestAnimationFrame(done));
  const click=async selector=>{ document.querySelector(selector).click(); await frame(); };
  const edit=(selector,value)=>{ const input=document.querySelector(selector);input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true})); };
  await frame();
  const index={cagrilar:2,cagri:2,dunya:3,kayitlar:4,yasaklar:5,ayarlar:6,ayardegisti:6,ayarhata:6,icerik:6,icerikduzenle:6,gecmis:6,aktar:6}[state];
  if (['kayit','kayitayrinti','kayitiz','kayitozet','kayitarac','kayitbos','kayityok'].includes(state)) {
    await click('#nav button:last-child');
    if (['kayitayrinti','kayitiz'].includes(state)) await click('.log-list .rows button');
    if (state==='kayitiz') await click('.log-jump');
    if (state==='kayitozet') await click('[data-view=summary]');
    if (state==='kayitarac') await click('[data-view=tools]');
    if (state==='kayitbos') {
      edit('.log-filters .seek input','K-999999');
      document.querySelector('.log-filters .seek input').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));
    }
  }
  if(index) await click('#nav button:nth-child('+index+')');
  if(['oyuncu','form','cagri'].includes(state))await click('.rows button');
  if(state==='form')await click('.conduct button:nth-child(5)');
  if(state==='bos'){
    edit('.seek input','zzzz');
    while(!document.querySelector('.roster .vacant')) await frame();
  }
  if(state==='ayardegisti')edit('.w-slider',42);
  if(state==='ayarhata')edit('.setting input[type=number]',101);
  if(state==='icerik'||state==='icerikduzenle'){
    await click('.sources .rows button:nth-child(2)');
    await click('.settings > button');
    if(state==='icerikduzenle')await click('.w-table tbody tr');
  }
  if(state==='gecmis')await click('.sources > button:first-of-type');
  if(state==='aktar'){
    await click('.sources > button:last-of-type');
    document.querySelector('.transfer textarea').value=JSON.stringify(sampleCore.ExportSettings(),null,2);
    await click('.transfer button:nth-of-type(3)');
  }
  await frame();
  document.body.classList.add('pictured');
});
