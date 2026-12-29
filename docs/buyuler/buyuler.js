// Büyüler sayfası. Büyü bilgisi veri.js dosyasından gelir; notlar yalnız bu tarayıcıda durur.
const $ = id => document.getElementById(id), V = BUYU, B = V.buyu, T = V.temel, YOK = 'tanımlı değil';
const yap = (tur, ozellik = {}, ...ic) => { const d = Object.assign(document.createElement(tur), ozellik); d.append(...ic.filter(x => x || x === 0)); return d };
const hatirla = (ad, deger) => { try { if (deger === undefined) return JSON.parse(localStorage.getItem('dw-' + ad)); localStorage.setItem('dw-' + ad, JSON.stringify(deger)); return true } catch { return null } };
const sayi = n => (Math.round(n * 100) / 100).toLocaleString('tr-TR'), sn = ms => sayi(ms / 1000) + ' sn';
const sade = m => m.toLocaleLowerCase('tr').replaceAll('ı', 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const adi = b => b.no + ' · ' + b.ad, genis = matchMedia('(min-width:1101px)');

// Oyunun kendi büyü işaretleri bir kez çizilir, sonra yalnız rengi değişir
for (const n of new Set(B.map(b => b.isaret))) {
  const t = work(400, 400); monogram(t.getContext('2d'), n, '#ffffff', true);
  const k = work(144, 144); k.getContext('2d').drawImage(t, 0, 0, 144, 144);
  document.body.style.setProperty('--s' + n, `url(${k.toDataURL()})`);
}
const im = (isaret, renk) => { const d = yap('span', {className: 'im'}); d.style.cssText = `--s:var(--s${isaret});--r:${renk}`; return d };
const buyuIm = b => im(b.isaret, b.k?.bizHex || V.aile[b.aile].renk);

// Notlar
const ETIKET = {eksik: 'Eksik', elestiri: 'Eleştiri', istek: 'İstek', oneri: 'Öneri'};
const ALAN = {ad: 'Önerilen ad', atis: 'Önerilen atış biçimi', kim: 'Kim kullanmalı', etki: 'Etki ve hasar önerisi', efekt: 'Efekt önerisi', not: 'Serbest not'};
const YENI = {ad: 'Büyünün adı', aile: 'Aile ya da tür', atis: 'Nasıl atılır', kim: 'Kim kullanmalı', etki: 'Etki ve hasar', efekt: 'Nasıl görünmeli', not: 'Serbest not'};
const YAZI = {...ETIKET, ...ALAN}, KARAR = {eklensin: 'Eklensin', gerekyok: 'Gerek yok'}, EVREN = {karar: 'Karar', not: 'Serbest not'};
let defter = hatirla('buyu-notlari') || {}, yeniler = hatirla('buyu-yeni') || [], taslak = hatirla('buyu-taslak') || {}, evren = hatirla('buyu-evren') || {}, duzenlenen = -1;
const dolu = b => defter[b.no] && Object.keys(defter[b.no]).length;
const temiz = o => Object.fromEntries(Object.entries(o).filter(([, d]) => d?.trim()));
function sakla() {
  const oldu = hatirla('buyu-notlari', defter) && hatirla('buyu-yeni', yeniler) && hatirla('buyu-taslak', taslak) && hatirla('buyu-evren', evren);
  const n = Object.keys(defter).length + yeniler.length + Object.keys(evren).length;
  for (const k of document.querySelectorAll('.kac')) k.textContent = n || '';
  $('aktar').textContent = n ? `Notlarımı dışa aktar (${n})` : 'Notlarımı dışa aktar'; $('aktar').disabled = $('json').disabled = !n;
  return oldu;
}

// Süzgeç
const DUNYA = b => !/^(Çalışmaz|Yalnız)/.test(b.dunya);
const say = (...L) => L.filter(t => B.some(b => b.k?.tur === t));
const KALITE = ['', 'Basit', 'Orta', 'Üst düzey'], KOKEN = ['Evrene sadık', 'Profesörün tarifi', 'Biz uydurduk', 'Geçici'], BEKLIYOR = 'bekleniyor';
const ozgu = b => b.k?.uyum === 'Bize özgü', istek = 'Profesörün isteği', yeri = b => ozgu(b) ? 'ozgu' : b.prof?.yeni ? 'profesor' : 'evren';
const DENETIM = {'Denetimi geçti': 'Önizlemesi denetlendi, kusur bulunmadı.', 'Denetimden sonra düzeltildi': 'Önizlemede kusur bulundu, sonra düzeltildi.', 'Yeni modeli bekliyor': 'Çalışıyor. İçindeki 3B model yenisiyle değişecek.', 'Baştan yapılacak': 'Çalışıyor ama zayıf bulundu, yeniden tasarlanacak.', 'Denetime girmedi': 'Profesörün tarifiyle ayrıca yapıldı, bu denetime girmedi.'};
const SECIM = {
  koken: ['Efektin kökeni: hepsi', ...KOKEN.map(t => [t, b => b.ef?.koken === t]), ['Bekleniyor', b => !b.ef?.koken]],
  kalite: ['Efekt kalitesi: hepsi', ...[3, 2, 1].map(n => [KALITE[n], b => b.ef?.kalite === n]), ['Bekleniyor', b => !b.ef?.kalite]],
  denetim: ['Efekt denetimi: hepsi', ...Object.keys(DENETIM).map(t => [t, b => b.ef?.denetim === t])],
  oncelik: ['Efekt önceliği: hepsi', ...'ABCD'.split('').map((h, i) => [h + [' (en önce)', '', '', ' (en son)'][i], b => b.ef?.oncelik === h])],
  onerimiz: ['Önerimiz: hepsi', ...['Kalsın', 'Birleştir', 'Kaldır'].map(t => [t, b => sade(b.k?.oneri || '').startsWith(sade(t))])],
  uyum: ['Uyum: hepsi', ['Evrendekiyle aynı', b => b.k?.uyum === 'Aynı'], ['Benzer', b => b.k?.uyum === 'Benzer'], ['Bize özgü, ad bekliyor', b => b.k?.uyum === 'Bize özgü'], [istek, b => !!b.prof]],
  kanontur: ['Büyü türü: hepsi', ...say('Tılsım', 'Lanet', 'Uğursuzluk', 'Karşı büyü', 'İyileştirme', 'Biçim değiştirme', 'Büyü (oyun)', 'Özgün').map(t => [t, b => b.k?.tur === t])],
  renk: ['Renk: hepsi', ['Rengi uyuyor', b => b.k?.uyar === 'evet'], ['Rengi farklı', b => b.k?.uyar === 'hayır'], ['Evrendeki rengi belirsiz', b => b.k && !b.k.hex]],
  aile: ['Aile: hepsi', ...Object.entries(V.aile).sort((a, b) => b[1].sayi - a[1].sayi).map(([k, a]) => [a.ad, b => b.aile === k])],
  tur: ['Oyundaki işi: hepsi', ...['Saldırı', 'Savunma', 'Şifa', 'Hareket', 'Yardımcı'].map(t => [t, b => b.tur === t])],
  kim: ['Kim kullanır: hepsi', ...[...new Set(B.flatMap(b => b.kim))].map(k => [k, b => b.kim.includes(k)])],
  hasar: ['Hasar: hepsi', ['Hasar verir', b => b.hasar > 0], ['Hasar vermez', b => !b.hasar]],
  yer: ['Her yer', ['Düelloda', b => b.duello], ['Serbest dünyada', DUNYA], ['Yalnız derste', b => !b.duello && !DUNYA(b)], ['Süpürgede', b => b.supurge >= 0]],
  durum: ['Bütün durumlar', ['Çalışıyor', b => !b.gorsel], ['Yalnız görüntü', b => b.gorsel], ['Oyunda denendi', b => b.deneme], ['Oyunda denenmedi', b => !b.deneme]],
  notu: ['Not: hepsi', ['Not yazdıklarım', dolu], ['Not yazmadıklarım', b => !dolu(b)]]
};
// Altı liste. İlk üçü oyundaki büyüler, son üçü evrende olup oyunda olmayanlar. Profesörün istediği evren büyüleri iki listede de durur.
const liste = k => k === 'eklenecek' ? V.evren || [] : k === 'eklenemez' ? V.olmaz || [] : k === 'cikan' ? V.cikan || [] : k === 'profesor' ? B.filter(b => b.prof) : B.filter(b => yeri(b) === k);
const BOLUM = {
  evren: ['Evrenin büyüleri', n => n + ' büyü. Evrende var, oyunumuzda da var. Hepsi evrendeki adıyla yazılı.'],
  ozgu: ['Bize özgü', n => n + ' büyü. Evrende karşılığı yok, biz yaptık. Ad bekliyorlar; her birinde önerimiz yazar: kalsın, birleştir ya da kaldır.'],
  profesor: ['Profesörün istekleri', n => `${n} büyü. ${B.filter(b => b.prof?.yeni).length} tanesi onun için yeni eklendi, öbürleri evrenin büyüsü olduğu için ilk listede de var. Efektleri onun tarifine göre yapıldı.`],
  eklenecek: ['Eklenecekler', n => V.evren && !n ? 'Eklenecek büyü kalmadı: oyuna girebilen evren büyülerinin hepsi ilk listede.' : V.evren ? n + ' büyü. Evrende var, oyunda henüz yok. Eklenen büyü ilk listeye geçer.' : 'Liste bekleniyor.'],
  eklenemez: ['Eklenemeyenler', n => V.olmaz ? n + ' büyü. Evrende var ama oyuna eklenemiyor. Nedeni kartta yazar.' : 'Liste bekleniyor. Gelince her büyünün neden eklenemediği burada yazacak.'],
  cikan: ['Çıkarılanlar', n => n ? n + ' büyü. Oyunda vardı, çıkarıldı. Numaraları boş kalır. Nedeni kartta yazar.' : 'Çıkarılan büyü yok.']
};
let bolum = 'evren';
const DIS = ['eklenecek', 'eklenemez', 'cikan'], dista = () => DIS.includes(bolum);
const uyar = (b, ara) => !ara || (/^\d+$/.test(ara) ? String(b.no) === ara : sade((b.aile ? [b.ad, b.eski, b.prof?.yazdigi, b.k?.nedir, b.k?.amac, b.ne, b.etki, V.aile[b.aile].ad, b.bolum] : [b.ad, b.bilinen, b.soz, b.tur, b.ne, b.neden, b.not]).join(' ')).includes(ara));
let gorunen = B, sirala = {alan: 'no', yon: 1};
function suzgec() {
  const ara = sade($('ara').value.trim());
  for (const a of $('bolumler').children) a.textContent = BOLUM[a.dataset.b][0] + (ara ? ' (' + liste(a.dataset.b).filter(y => uyar(y, ara)).length + ')' : '');
  if (dista()) {
    let n = 0; for (const y of liste(bolum)) n += !(y.kart.hidden = !uyar(y, ara));
    $('sayi').textContent = !ara ? '' : n ? n + ' büyü gösteriliyor.' : 'Bu listede yok. Parantez içindeki sayılar öbür listelerde kaç sonuç olduğunu gösterir.'; $('temizle').hidden = !ara; return;
  }
  gorunen = liste(bolum).filter(b => uyar(b, ara) && Object.keys(SECIM).every(k => !$(k).value || SECIM[k][$(k).value][1](b)));
  const adiUyan = b => !ara || sade(b.ad + ' ' + b.eski).includes(ara) ? 0 : 1; // adı uyan önce gelir
  if (ara) gorunen.sort((x, y) => adiUyan(x) - adiUyan(y) || x.no - y.no);
  const var_ = new Set(gorunen);
  for (const b of B) { b.kart.hidden = !var_.has(b); b.kart.style.order = adiUyan(b) || ''; b.satir.hidden = !var_.has(b) }
  for (const k in SECIM) $(k).classList.toggle('secili', !!$(k).value);
  $('temizle').hidden = !(ara || Object.keys(SECIM).some(k => $(k).value));
  $('sayi').textContent = gorunen.length === liste(bolum).length ? '' : gorunen.length ? gorunen.length + ' büyü gösteriliyor.' : 'Bu listede uyan büyü yok. Aramayı ya da bir seçimi kaldır.' + (ara ? ' Parantez içindeki sayılar öbür listelerdeki sonuçlardır.' : '');
  gezdir();
}

// Kart ve tablo
const bedel = b => b.mana + ' mana · ' + sn(b.bekleme) + ' bekleme';
const SINIF = {'Aynı': 'iyi', 'Bize özgü': 'ozgu', 'Evrene sadık': 'iyi', 'Biz uydurduk': 'ozgu', 'Geçici': 'zayif', 'Basit': 'zayif', 'Orta': 'orta', 'Üst düzey': 'iyi', 'Profesörün isteği': 'prof', 'Profesörün tarifi': 'prof', 'Denetimi geçti': 'iyi', 'Denetimden sonra düzeltildi': 'iyi', 'Yeni modeli bekliyor': 'orta', 'Baştan yapılacak': 'zayif'}, BEKLE = 'eşleme bekleniyor';
const rozet = b => yap('span', {className: 'rozet ' + (SINIF[b.k?.uyum] || '')}, b.k ? b.k.uyum + (b.k.uyum === 'Bize özgü' ? ', ad bekliyor' : '') : 'Eşleme bekleniyor');
const nokta = hex => { const d = yap('span', {className: 'nokta' + (hex ? '' : ' bos')}); if (hex) d.style.setProperty('--r', hex); return d };
const evrenRenk = b => !b.k ? BEKLE : b.k.renk ? (b.k.dogru || !b.k.hex ? b.k.renk : b.k.renk.endsWith(')') ? b.k.renk.slice(0, -1) + '; doğrulanmadı)' : b.k.renk + ' (doğrulanmadı)') : 'karşılığı yok';
const renkler = b => yap('p', {className: 'renkler'}, yap('span', {}, nokta(b.k?.hex), (b.k?.tarif ? 'Tarifte: ' : 'Evrende: ') + evrenRenk(b)), yap('span', {}, nokta(b.k?.bizHex || b.renk), 'Bizde: ' + (b.k?.biz || BEKLE)), b.k?.uyar === 'hayır' && yap('span', {className: 'uyari'}, 'Renk farklı'));
const nedir = b => !b.k ? BEKLE : b.k.uyum === 'Bize özgü' ? 'Bize özgü büyü, evrende karşılığı yok.' : b.k.uyum === istek ? 'Profesörün istediği ' + b.k.tur.replace(/ \(.*/, '').toLocaleLowerCase('tr') + '. Evrende kaynağı bulunamadı.' : !b.k.nedir ? b.k.tur + (b.k.bilinen ? ' (' + b.k.bilinen + ')' : '') : b.k.nedir + (sade(b.k.nedir).includes(sade(b.k.tur)) ? '' : ' (' + b.k.tur.toLocaleLowerCase('tr') + ')').replace(') (', ', ');
const amac = b => b.k?.amac || b.ne;
const atis = b => (b.no === 2 ? 'Q ile açılır, nişan gerekmez.' : {'Tek hedef': 'Asayı rakibe doğrult, sol tıkla.', 'Alan': 'Yere nişan al, sol tıkla.', 'Kendine': 'Sol tıkla, nişan gerekmez.', 'Yön gösterir': 'Sol tıkla, nişan gerekmez.', 'Ders nesnesi': 'Dersteki nesneye bak, sol tıkla.', 'Oyuncu': 'Asayı kişiye doğrult, sol tıkla.', 'Oyuncu ya da kendin': 'Asayı kişiye doğrult, sol tıkla. Kimse yoksa sende çalışır.', 'Baktığın yer': 'Gitmek istediğin yere bak, sol tıkla.', 'Gökyüzü': 'Sol tıkla, gökyüzünde açılır.', 'Görüntü': 'Baktığın yöne sol tıkla.'}[b.hedef]) + (b.dolar ? ' Basılı tutunca güçlenir.' : '');
const oneri = b => b.k.oneri ? bas(b.k.oneri) + '.' + (b.k.oneriNeden ? ' ' + b.k.oneriNeden + '.' : '') : BEKLIYOR;
const uclu = b => [ozgu(b) ? null : ['Nedir', nedir(b)], ['Amacı', amac(b)], ['Nasıl atılır', atis(b)], ozgu(b) ? ['Önerimiz', oneri(b)] : null].filter(Boolean);
const bas = m => m && m[0].toLocaleUpperCase('tr') + m.slice(1), rozetli = m => yap('span', {className: 'rozet ' + (SINIF[m] || '')}, m);
// Renk evrenle aynıysa tek nokta, farklıysa önce evrendeki sonra bizdeki
const renk = b => { const f = b.k?.uyar === 'hayır', d = yap('span', {className: 'renk', title: (f ? (b.k.tarif ? 'Tarifte ' : 'Evrende ') + b.k.renk + ', bizde ' : 'Rengi: ') + (b.k?.biz || BEKLE)}, f && nokta(b.k.hex), nokta(b.k?.bizHex || b.renk), f && 'Renk farklı'); return d };
// Bağlı efektin katmanları; bağlı değilse eski iz ve temas
const efektSoz = b => { const e = b.ef || b; return e.bagli && e.plan ? bas(e.plan) + '.' : bas(e.iz || b.govde) + (e.temas ? '; değdiği yerde ' + e.temas : '') + '.' };
const resim = b => { const r = yap('img', {className: b.resim, src: `efekt/${b.no}.webp`, alt: b.ad + ' efektinin önizlemesi', loading: 'lazy', width: 420, height: 472}); return r };
const efektRozet = b => b.ef?.koken || b.ef?.kalite ? [rozetli(b.ef.koken || 'Köken bekleniyor'), rozetli(KALITE[b.ef.kalite] || 'Kalite bekleniyor'), b.ef.denetim && rozetli(b.ef.denetim)] : [rozetli('Köken ve kalite bekleniyor')];
// Dinleme düğmesi: oyundaki sıra çalar, ikinci tıklama durdurur
const sesSoz = b => b.ses.an.length ? bas([...new Set(b.ses.an.map(a => a[0]))].join(', ')) + (b.ses.yok.length ? ' · ses yok: ' + b.ses.yok.join(', ') : '') : 'Ses yok';
function dinle(b) {
  const d = yap('button', {type: 'button', className: 'cal', disabled: !b.ses.an.length}, 'Dinle'), hal = (caliyor, m) => { d.lastChild.data = m; d.setAttribute('aria-pressed', caliyor) };
  d.setAttribute('aria-label', b.ad + ' sesini dinle'); d.setAttribute('aria-pressed', false);
  d.onclick = e => { e.stopPropagation(); if (SES.calan?.no === b.no) return SES.dur(); SES.cal(b.no, b.ses.an, h => hal(false, h ? 'Açılamadı, yeniden dene' : 'Dinle')); hal(true, 'Durdur') };
  return yap('div', {className: 'ses'}, d, yap('span', {}, sesSoz(b)));
}
function kart(b) {
  const k = yap('article', {className: 'kart', onclick: () => sec(b, true)}, buyuIm(b),
    yap('h3', {}, yap('button', {type: 'button', textContent: b.ad}), ' ', yap('small', {}, b.no), renk(b)),
    yap('p', {className: 'alt'}, b.prof && yap('span', {className: 'rozet prof'}, istek), b.kim[0] === 'Herkes' ? 'Herkes kullanır' : yap('span', {className: 'sart'}, b.kim.join(', '))),
    yap('dl', {className: 'uc'}, ...uclu(b).flatMap(([a, d]) => [yap('dt', {}, a), yap('dd', {}, d)])),
    yap('p', {className: 'bedel'}, bedel(b), b.hasar > 0 && ' · ', b.hasar > 0 && yap('b', {}, b.hasar + ' hasar'), b.sure > 0 && ' · etkisi ' + sn(b.sure)),
    dinle(b),
    yap('div', {className: 'efekt'}, yap('span', {className: 'on'}, 'Efekt: '), efektSoz(b), yap('div', {className: 'rozetler'}, ...efektRozet(b)), b.resim && resim(b)));
  return k;
}
const SUTUN = [['no', 'No', b => b.no], ['ad', 'Ad', b => b.ad], ['uyum', 'Uyum', b => b.k?.uyum || BEKLE], ['koken', 'Efektin kökeni', b => b.ef?.koken || BEKLIYOR], ['kalite', 'Efekt kalitesi', b => KALITE[b.ef?.kalite || 0] || BEKLIYOR, b => b.ef?.kalite || 0], ['denetim', 'Efekt denetimi', b => b.ef?.denetim || BEKLIYOR], ['oncelik', 'Efekt önceliği', b => b.ef?.oncelik || BEKLIYOR], ['kanontur', 'Büyü türü', b => b.k?.tur || BEKLE], ['nedir', 'Nedir', b => b.k ? b.k.nedir || 'Bize özgü' : BEKLE], ['evrenrenk', 'Evrendeki renk', evrenRenk], ['bizrenk', 'Bizdeki renk', b => (b.k?.biz || BEKLE) + (b.k?.uyar === 'hayır' ? ' (farklı)' : '')], ['aile', 'Aile', b => V.aile[b.aile].ad], ['tur', 'Oyundaki işi', b => b.tur], ['kim', 'Kim kullanabilir', b => b.kim.join(', ')], ['hasar', 'Hasar', b => b.hasar || '', b => b.hasar], ['mana', 'Mana', b => b.mana], ['bekleme', 'Bekleme', b => sn(b.bekleme), b => b.bekleme], ['sure', 'Etki süresi', b => b.sure ? sn(b.sure) : '', b => b.sure], ['hedef', 'Hedef', b => b.hedef], ['menzil', 'Menzil', b => b.menzil.split(';')[0] || YOK], ['asa', 'Asa', b => b.asa], ['dunya', 'Serbest dünyada', b => b.dunya], ['durum', 'Durum', b => b.gorsel ? 'Yalnız görüntü' : 'Çalışıyor'], ['deneme', 'Oyunda', b => b.deneme ? 'Denendi' : 'Denenmedi']];
const govde = yap('tbody');
function diz() {
  const [, , yazi, ham] = SUTUN.find(s => s[0] === sirala.alan), al = ham || yazi;
  govde.append(...[...B].sort((a, b) => { const x = al(a), y = al(b); return (typeof x === 'number' ? x - y : x.localeCompare(y, 'tr')) * sirala.yon || a.no - b.no }).map(b => b.satir));
  for (const h of $('tablo').querySelectorAll('th')) h.dataset.s === sirala.alan ? h.setAttribute('aria-sort', sirala.yon > 0 ? 'ascending' : 'descending') : h.removeAttribute('aria-sort');
}
function gorunum(g) {
  $('kartlar').hidden = g !== 'kart'; $('tablo').hidden = g !== 'tablo'; hatirla('buyu-gorunum', g);
  for (const d of $('gorunum').children) d.setAttribute('aria-pressed', d.dataset.g === g);
}

// Ayrıntı
let secili;
function satirlar(...L) { return yap('dl', {className: 'satir'}, ...L.filter(([, d]) => d !== null).flatMap(([ad, d]) => [yap('dt', {}, ad), yap('dd', {className: d ? '' : 'yok'}, d || YOK)])) }
const nisan = b => ({'Tek hedef': `Rakibe bak. Merkezden ${b.aci} derece sağa ve sola kadar isabet eder.`, 'Alan': 'Yere, baktığın noktaya düşer.', 'Kendine': 'Nişan gerekmez, kendi üstünde açılır.', 'Yön gösterir': 'Nişan gerekmez.', 'Ders nesnesi': 'Dersteki nesneye ya da işaretli yere bak.', 'Oyuncu': 'Kişiye bak; baktığın yerin 1,6 m yakınındakiler etkilenir.', 'Oyuncu ya da kendin': 'Kişiye bak; kimse yoksa sende çalışır.', 'Baktığın yer': 'Gitmek istediğin yere bak.', 'Gökyüzü': 'Nişan gerekmez.', 'Görüntü': 'Nişan gerekmez.'})[b.hedef];
function bilgi(b) {
  const ilk = b.kim.includes('Önce öğrenilir'), sinif = b.sart.find(s => /sınıf/.test(s)), kurum = b.sart.filter(s => /izni|izin|yetki/i.test(s)).join('. ');
  return [
    [b.k?.uyum === istek ? istek : 'Evrendeki büyü', [['Nedir', nedir(b)], ['Profesörün yazdığı', b.prof ? b.prof.yazdigi + (b.prof.karar ? '. ' + b.prof.karar + '.' : '') : null], ['Amacı', ozgu(b) ? null : amac(b)], ['Büyü türü', ozgu(b) ? null : b.k ? b.k.tur : BEKLE], ['Rengi', ozgu(b) ? null : evrenRenk(b)], ['El hareketi', ozgu(b) || b.k?.uyum === istek ? null : b.k ? b.k.atis || 'karşılığı yok' : BEKLE], ['Önerimiz', ozgu(b) ? oneri(b) : null], ['Aynı ad', b.k?.ayni.length ? b.k.ayni.map(n => n + ' numara').join(', ') + ' da bu büyü. Birleştirilebilir.' : null]]],
    ['Bizdeki büyü', [['Ne yapar', b.ne], ['Rengi', b.k ? b.k.biz + (b.k.uyar === 'hayır' ? ', evrendekinden farklı' : '') : BEKLE], ['Renk nereden', b.k?.kural ? (b.k.kural === 'evrendeki renk' ? 'Evrendeki renk.' : b.k.kural === 'profesörün tarifi' ? 'Profesörün tarifinden.' : 'Evrendeki rengi bilinmiyor, amacına göre seçtik: ' + b.k.kural + '.') : null], ['Farkı', b.k?.fark ? b.k.fark.replace(/\.?$/, '.') : null]]],
    ['Efekt ve ses', [['Efekt', efektSoz(b)], ['Denetim', b.ef?.denetim ? DENETIM[b.ef.denetim] : BEKLIYOR], ['Görülen kusur', b.ef?.kusur ? bas(b.ef.kusur).replace(/\.?$/, '.') : null], ['Oyunda', b.ef?.bagli ? 'Bağlandı, oyunda henüz bakılmadı.' : 'Bağlanmadı.'], ['Kökeni', b.ef?.koken || BEKLIYOR], ['Kalitesi', KALITE[b.ef?.kalite || 0] || BEKLIYOR], ['Nasıl görünmeli', bas(b.ef?.hedef) || BEKLIYOR], ['Yapı taşları', bas(b.ef?.parca) || BEKLIYOR], ['Öncelik', b.ef?.oncelik ? b.ef.oncelik + ({A: ' (en önce)', D: ' (en son)'}[b.ef.oncelik] || '') : BEKLIYOR], ['El hareketi', b.hareket], ['Kalış süresi', sn(b.kalis)], ['Renk ailesi', V.aile[b.aile].ad], ['Ses', sesSoz(b) + '.']]],
    ['Nasıl atılır', [['Kısaca', atis(b)], ['Asa', b.asa], ['Hedef', b.hedef], ['Nişan', nisan(b)], ['Basılı tutma', b.dolar ? `Güçlenir: en çok ${sn(T.tam)} tutulur, hasar ${sayi(T.guc)} katına, mana bedeli ${sayi(T.bedel)} katına çıkar.` : 'Güçlenmez.'], ['Hazırlık', sn(b.cikis) + ' el hareketi' + (b.hazirlik ? `, sonra ${sn(b.hazirlik)} işaret bekler` : '')], ['Süpürgede', b.supurge < 0 ? 'Atılamaz.' : b.supurge ? 'Atılır, menzil ' + sayi(b.supurge) + ' m.' : 'Atılır.'], ['Büyülü söz', b.k?.soz ? b.ad.replace(/ \(.*/, '') : b.k && b.k.uyum !== 'Bize özgü' ? 'Bilinmiyor, İngilizce adı yazıldı.' : '']]],
    ['Kim kullanabilir', [['Kim', b.kim.join(', ')], ['Şartlar', b.sart.length ? b.sart.join('. ') + '.' : 'Şart yok.'], ['Öğrenme', b.ogren], ['Sınıf', sinif || ''], ['Ders ya da sınav', /ders/.test(b.ogren) ? 'Tılsım dersi' : ''], ['Ev', ''], ['Kurum ya da rol', kurum], ['Eşya', b.asa === 'Asasız da olur' ? 'Gerekmez.' : 'Yıldız Asası' + (b.asa === 'Asa gerekli' ? '' : ' (ustalaşınca gerekmez)')]]],
    ['Bedel ve etki', [['Mana', b.mana + ' / ' + T.mana], ['Bekleme', sn(b.bekleme)], ['Menzil', b.menzil], ['Hasar', b.hasar ? b.hasar + ' puan' + (b.ek ? ', şartı olunca +' + b.ek : '') + (b.dolar ? ', basılı tutunca ' + Math.round(b.hasar * T.guc) : '') : 'Yok'], ['Etki', b.etki || (b.duello && b.hasar ? 'Yalnız hasar.' : b.ne)], ['Etki süresi', b.sure ? sn(b.sure) : b.hasar ? 'Anlık.' : ''], ['Güçlü yanı', b.guclu || null], ['Karşı büyü, zayıflık', b.karsi]]],
    ['Nerede çalışır', [['Düelloda', b.duello ? 'Çalışır.' : 'Kullanılmaz.'], ['Derste', b.bahce ? b.bahce + '.' : 'Yalnız görüntüsü çıkar.'], ['Ders görevi', b.gorev || (b.no > 80 ? '' : null)], ['Serbest dünyada', b.dunya.replace(/\.?$/, '.')], ['Talim alanında', b.talim.startsWith('hedef: ') ? 'Uygun hedef tepki verir: ' + b.talim.slice(7) + '.' : b.talim.replace('görüntü: önünde', 'Görüntüsü önünde çıkar').replace(/^görüntü: /, '').replace(/\.?$/, '.')]]],
    ['Durum', [['Kod', b.gorsel && b.yeni ? 'Yalnız görüntü: kimseye etkisi yok.' : b.gorsel ? 'Yalnız görüntü: talim alanında hedefe etkisi yok. Kendi işini serbest dünyada yapar.' : 'Çalışıyor'], ['Oyunda', b.deneme ? `${b.deneme.tarih} günü talim alanında denendi: ${b.deneme.sonuc}.` : 'Oyunda denenmedi.']]]
  ];
}
function notKutusu(b) {
  const n = {...defter[b.no]}, durum = yap('span', {id: 'kayitli', role: 'status'}), alanlar = yap('div');
  const sil = yap('button', {type: 'button', textContent: 'Bu notu sil', hidden: !dolu(b), onclick: () => { if (confirm(b.ad + ' için yazdığın notlar silinsin mi?')) { delete defter[b.no]; sakla(); isaretle(b); defteriYaz(); sec(b) } }});
  const kutu = (k, ad) => { const a = yap('textarea', {rows: 1, value: n[k] || '', oninput: () => {
    n[k] = a.value; const t = temiz(n); Object.keys(t).length ? defter[b.no] = t : delete defter[b.no];
    durum.textContent = sakla() ? 'Kaydedildi' : 'Bu tarayıcı not saklamıyor. Çıkmadan önce dışa aktar.'; sil.hidden = !dolu(b); isaretle(b); defteriYaz();
  }}); a.dataset.k = k; return yap('label', {className: 'alan'}, ad, a) };
  const etiket = yap('div', {className: 'etiket'}), acik = k => alanlar.querySelector(`[data-k=${k}]`);
  for (const [k, ad] of Object.entries(ETIKET)) {
    const d = yap('button', {type: 'button', textContent: ad, onclick: () => {
      const a = acik(k); if (a && a.value.trim()) return a.focus();
      if (a) a.parentNode.remove(); else { const y = kutu(k, ad); alanlar.append(y); y.lastChild.focus() }
      d.setAttribute('aria-pressed', !a);
    }});
    d.setAttribute('aria-pressed', !!n[k]); etiket.append(d); if (n[k]) alanlar.append(kutu(k, ad));
  }
  return yap('section', {className: 'notyaz'}, yap('h3', {}, 'Not yaz'), yap('p', {}, 'Etiket seç, yaz. Birden çok etiket seçebilirsin. Yazdıkça kaydedilir.'), etiket, alanlar, ...Object.entries(ALAN).map(([k, ad]) => kutu(k, ad)), yap('div', {className: 'sira'}, durum, sil));
}
function isaretle(b) {
  b.kart.querySelector('.notlu')?.remove();
  if (dolu(b)) b.kart.querySelector('.alt').append(yap('span', {className: 'notlu'}, ' · Not var'));
}
function gezdir() { const i = gorunen.indexOf(secili); $('once').disabled = i < 1; $('sonra').disabled = i < 0 || i === gorunen.length - 1 }
function sec(b, ac, ortala) {
  for (const x of [secili, b]) if (x) { x.kart.classList.toggle('secik', x === b); x.satir.classList.toggle('secik', x === b) }
  secili = b;
  $('ayrinti').replaceChildren(yap('header', {className: 'bas'}, buyuIm(b), yap('div', {}, yap('h2', {}, b.ad), yap('p', {}, rozet(b), b.prof && b.k?.uyum !== istek && yap('span', {className: 'rozet prof'}, istek), ` ${b.no} numara · kitapta “${b.bolum}”`))), ozgu(b) ? '' : renkler(b), yap('p', {className: 'renkler'}, ...efektRozet(b)), b.resim ? yap('figure', {}, resim(b), yap('figcaption', {}, 'Efektten iki an. Önizleme çizimidir, oyundan görüntü değildir.')) : '', ...bilgi(b).flatMap(([ad, L]) => [yap('h3', {}, ad), satirlar(...L)]), notKutusu(b));
  $('sag').scrollTop = 0; gezdir();
  if (ac) { $('sag').classList.add('acik'); if (!genis.matches) document.body.classList.add('panel'); history.replaceState(null, '', '#' + b.no) }
  if (ortala && !$('buyuler').hidden) ($('tablo').hidden ? b.kart : b.satir).scrollIntoView({block: 'nearest'});
}
function kapat() { $('sag').classList.remove('acik'); document.body.classList.remove('panel'); history.replaceState(null, '', '#' + (acikSekme === 'buyuler' ? bolum : acikSekme)); if (!genis.matches && acikSekme === 'buyuler') secili?.kart.scrollIntoView({block: 'nearest'}) }
const gec = y => { const b = gorunen[gorunen.indexOf(secili) + y]; if (b) sec(b, true, true) };

// Not defteri
function defteriYaz() {
  const L = B.filter(dolu).map(b => yap('article', {className: 'kayit'}, yap('h3', {}, buyuIm(b), adi(b), yap('button', {type: 'button', textContent: 'Aç', onclick: () => sec(b, true)})), satirlar(...Object.keys(YAZI).filter(k => defter[b.no][k]).map(k => [YAZI[k], defter[b.no][k]]))));
  yeniler.forEach((y, i) => L.push(yap('article', {className: 'kayit'}, yap('h3', {}, 'Yeni büyü · ' + y.ad, yap('button', {type: 'button', textContent: 'Düzenle', onclick: () => { duzenlenen = i; taslak = {...y}; oneriFormu(); location.hash = 'yeni'; sekmeAc('yeni'); $('oneri').elements.ad.focus({preventScroll: true}) }}),
    yap('button', {type: 'button', textContent: 'Sil', onclick: () => { if (confirm(y.ad + ' önerisi silinsin mi?')) { yeniler.splice(i, 1); duzenlenen = -1; sakla(); defteriYaz(); oneriFormu() } }})), satirlar(...Object.keys(YENI).filter(k => k !== 'ad' && y[k]).map(k => [YENI[k], y[k]])))));
  for (const ad of Object.keys(evren)) L.push(yap('article', {className: 'kayit'}, yap('h3', {}, 'Evrende var · ' + ad, evreninYeri(ad) && yap('button', {type: 'button', textContent: 'Aç', onclick: () => evreneGit(ad)})), satirlar(...Object.keys(EVREN).filter(k => evren[ad][k]).map(k => [EVREN[k], k === 'karar' ? KARAR[evren[ad].karar] : evren[ad][k]]))));
  $('kayitlar').replaceChildren(...L.length ? L : [yap('p', {className: 'not'}, 'Henüz not yok. Listeden bir büyü seç, bilgilerinin altındaki kutulara yaz.')]);
}
const ORNEK = {atis: 'Örneğin basılı tut, bırakınca çıksın', kim: 'Örneğin 3. sınıf ve üstü', etki: 'Örneğin 20 hasar, 2 sn yavaşlatır', efekt: 'Örneğin asadan mor sis çıkar'};
function oneriFormu(ileti = '') {
  const f = $('oneri');
  f.replaceChildren(...Object.entries(YENI).map(([k, ad]) => { const a = yap(k === 'ad' || k === 'aile' ? 'input' : 'textarea', {name: k, value: taslak[k] || '', placeholder: ORNEK[k] || '', required: k === 'ad', oninput: () => { taslak[k] = a.value; sakla() }}); a.tagName === 'INPUT' ? (a.type = 'text', k === 'aile' && a.setAttribute('list', 'aileadlari')) : a.rows = 2; return yap('label', {className: k === 'not' ? 'genis' : ''}, ad, a) }),
    yap('datalist', {id: 'aileadlari'}, ...Object.values(V.aile).map(a => yap('option', {value: a.ad}))),
    yap('div', {className: 'sira'}, yap('button', {type: 'submit', className: 'ana', textContent: duzenlenen < 0 ? 'Öneriyi ekle' : 'Değişikliği kaydet'}), duzenlenen >= 0 && yap('button', {type: 'button', textContent: 'Vazgeç', onclick: () => { duzenlenen = -1; taslak = {}; sakla(); oneriFormu() }}), yap('span', {className: 'notlu', role: 'status', textContent: ileti})));
}

// Eklenecekler, eklenemeyenler ve çıkarılanlar. Karar ve not büyünün adıyla saklanır; büyü oyuna girince de silinmez
const evreninYeri = ad => DIS.find(k => liste(k).some(y => y.ad === ad)) || (oyunda(ad) ? 'oyunda' : '');
const oyunda = ad => B.find(b => !ozgu(b) && b.ad.replace(/ \(.*/, '') === ad);
function evreneGit(ad) {
  const k = evreninYeri(ad); if (k === 'oyunda') return sec(oyunda(ad), true);
  $('ara').value = ''; location.hash = k; sekmeAc('buyuler'); bolumAc(k); liste(k).find(y => y.ad === ad).kart.scrollIntoView({block: 'center'});
}
function evrenYaz() {
  $('evrenliste').replaceChildren(...DIS.flatMap(id => liste(id).map(y => [id, y])).map(([id, y]) => {
    const n = {...evren[y.ad]}, kaydet = () => { const t = temiz(n); Object.keys(t).length ? evren[y.ad] = t : delete evren[y.ad]; sakla(); defteriYaz() };
    const dugme = Object.entries(KARAR).map(([k, ad]) => { const d = yap('button', {type: 'button', textContent: ad, onclick: () => { n.karar = n.karar === k ? '' : k; dugme.forEach(x => x.setAttribute('aria-pressed', x.dataset.k === n.karar)); kaydet() }}); d.dataset.k = k; d.setAttribute('aria-pressed', n.karar === k); return d });
    const a = yap('textarea', {rows: 1, value: n.not || '', placeholder: 'Not yaz', oninput: () => { n.not = a.value; kaydet() }}); a.setAttribute('aria-label', y.ad + ' için not');
    const k = yap('article', {className: 'eksik'}, yap('h3', {}, y.ad), yap('dl', {className: 'uc'}, ...[id !== 'eklenecek' && [id === 'cikan' ? 'Neden çıkarıldı' : 'Neden eklenemiyor', y.neden || BEKLIYOR], ['Bilinen adı', y.bilinen], ['Büyülü söz', y.soz], ['Tür', y.tur], ['Amacı', y.ne], ['Not', y.not]].filter(Boolean).filter(([, d]) => d).flatMap(([t, d]) => [yap('dt', {}, t), yap('dd', {}, bas(d))])),
      yap('p', {className: 'renkler'}, yap('span', {}, nokta(y.hex), 'Rengi: ' + y.renk + (y.dogru ? '' : ' (doğrulanmadı)'))), yap('div', {className: 'karar'}, ...dugme), a);
    k.dataset.evren = y.ad; k.dataset.b = id; y.kart = k; return k;
  }));
}
function bolumAc(id) {
  bolum = id; for (const a of $('bolumler').children) a.dataset.b === id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  $('aciklama').textContent = BOLUM[id][1](liste(id).length); const L = liste(id), dis = dista();
  for (const s of document.querySelectorAll('#suzgec select,#cok,#gorunum,#csv')) s.hidden = dis;
  $('ara').hidden = dis && !L.length; $('ek').hidden = dis || $('cok').getAttribute('aria-expanded') !== 'true';
  $('evrenliste').hidden = !dis; if (dis) $('kartlar').hidden = $('tablo').hidden = true; else gorunum(hatirla('buyu-gorunum') || 'kart');
  for (const k of $('evrenliste').children) k.style.display = k.dataset.b === id ? '' : 'none';
  // Seçeneklerin yanındaki sayı açık listenindir; o listede hiç olmayan seçenek görünmez
  if (!dis) for (const k in SECIM) SECIM[k].slice(1).forEach(([ad, bak], i) => { const o = $(k).options[i + 1], n = L.filter(bak).length; o.textContent = k === 'notu' ? ad : `${ad} (${n})`; o.hidden = o.disabled = !n && k !== 'notu'; if (!n && k !== 'notu' && $(k).value === String(i + 1)) $(k).value = '' });
  // Tek seçeneği kalan süzgeç işe yaramaz, görünmez
  if (!dis) for (const k in SECIM) $(k).hidden = [...$(k).options].filter(o => !o.hidden).length < 3;
  document.body.classList.toggle('tek', dis); suzgec();
  if (!dis && !L.includes(secili) && L.length && genis.matches) sec(L[0]);
}

// Sekmeler
let acikSekme = '';
function sekmeAc(id) {
  acikSekme = id; for (const s of document.querySelectorAll('#akis>section')) s.hidden = s.id !== id;
  for (const a of $('liste').children) a.getAttribute('href') === '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  document.body.classList.toggle('tek', id === 'buyuler' ? dista() : id !== 'notlarim'); $('akis').scrollTop = 0; if (!genis.matches) scrollTo(0, id === 'buyuler' ? 0 : $('akis').offsetTop);
}

// Dışa aktarma ve geri yükleme
const iki = n => String(n).padStart(2, '0'), simdi = () => { const d = new Date; return `${iki(d.getDate())}.${iki(d.getMonth() + 1)}.${d.getFullYear()} ${iki(d.getHours())}:${iki(d.getMinutes())}` };
const paket = () => ({tur: 'buyu-notlari', yazan: $('yazan').value.trim(), tarih: simdi(), liste: V.tarih, notlar: B.filter(dolu).map(b => ({no: b.no, ad: b.ad, ...defter[b.no], ...(defter[b.no].ad ? {ad: b.ad, onerilenAd: defter[b.no].ad} : {})})), yeni: yeniler, evren: Object.keys(evren).map(ad => ({ad, ...evren[ad]}))});
const girinti = m => m.trim().replaceAll('\r', '').replaceAll('\n', '\n  ');
function metin() {
  const L = ['DADDY WIZARD · BÜYÜ NOTLARI', 'Yazan: ' + ($('yazan').value.trim() || 'adsız'), 'Tarih: ' + simdi(), `${B.filter(dolu).length} büyüye not, ${yeniler.length} yeni büyü önerisi, ${Object.keys(evren).length} evrende var kararı`];
  for (const b of B.filter(dolu)) L.push('', '## ' + adi(b), ...Object.keys(YAZI).filter(k => defter[b.no][k]).map(k => `[${YAZI[k]}] ` + girinti(defter[b.no][k])));
  for (const y of yeniler) L.push('', '## YENİ · ' + y.ad, ...Object.keys(YENI).filter(k => k !== 'ad' && y[k]).map(k => `[${YENI[k]}] ` + girinti(y[k])));
  for (const ad of Object.keys(evren)) L.push('', '## EVRENDE VAR · ' + ad, ...Object.keys(EVREN).filter(k => evren[ad][k]).map(k => `[${EVREN[k]}] ` + (k === 'karar' ? KARAR[evren[ad].karar] : girinti(evren[ad][k]))));
  return L.join('\n') + '\n';
}
function coz(yazi) {
  yazi = yazi.replace(/^\ufeff/, '').replaceAll('\r', '');
  if (yazi.trim().startsWith('{')) {
    const p = JSON.parse(yazi); if (p.tur !== 'buyu-notlari') throw 0;
    return {yazan: p.yazan, notlar: p.notlar.map(({no, ad, onerilenAd, ...n}) => [no, {...n, ...(onerilenAd ? {ad: onerilenAd} : {})}]), yeni: p.yeni || [], evren: p.evren || []};
  }
  if (!yazi.includes('BÜYÜ NOTLARI')) throw 0;
  const s = {yazan: /^Yazan: (.*)$/m.exec(yazi)?.[1].replace(/^adsız$/, ''), notlar: [], yeni: [], evren: []};
  for (const p of yazi.split(/^## /m).slice(1)) {
    const [bas, ...L] = p.split('\n'), yeni = bas.startsWith('YENİ · '), var_ = bas.startsWith('EVRENDE VAR · '), sozluk = yeni ? YENI : var_ ? EVREN : YAZI, n = yeni ? {ad: bas.slice(7)} : var_ ? {ad: bas.slice(14)} : {}; let k;
    for (const l of L) { const m = /^\[(.+?)\] (.*)$/.exec(l), a = m && Object.keys(sozluk).find(x => sozluk[x] === m[1]); if (a) n[k = a] = m[2]; else if (k && l.startsWith('  ')) n[k] += '\n' + l.slice(2) }
    if (var_) n.karar = Object.keys(KARAR).find(x => KARAR[x] === n.karar) || '';
    var_ ? s.evren.push(n) : yeni ? s.yeni.push(n) : s.notlar.push([parseInt(bas), n]);
  }
  return s;
}
const birlestir = (a, b) => !a || b.includes(a) ? b : a.includes(b) ? a : a + '\n' + b;
function yukle(yazi) {
  let p; try { p = coz(yazi) } catch { return $('bilgi').textContent = 'Bu dosya okunamadı. Bu sayfadan indirdiğin .json ya da .txt dosyasını seç.' }
  let n = 0;
  for (const [no, gelen] of p.notlar) { const b = B.find(b => b.no === no), t = b && temiz(Object.fromEntries(Object.keys(YAZI).map(k => [k, String(gelen[k] || '')]))); if (!b || !Object.keys(t).length) continue; const d = defter[no] = {...defter[no]}; for (const k in t) d[k] = birlestir(d[k], t[k]); isaretle(b); n++ }
  for (const g of p.yeni) { const t = temiz(Object.fromEntries(Object.keys(YENI).map(k => [k, String(g[k] || '')]))); if (!t.ad) continue; const i = yeniler.findIndex(y => y.ad === t.ad); if (i < 0) yeniler.push(t); else for (const k in t) yeniler[i][k] = birlestir(yeniler[i][k], t[k]); n++ }
  for (const g of p.evren) { const t = temiz({karar: KARAR[g.karar] ? g.karar : '', not: String(g.not || '')}); if (typeof g.ad !== 'string' || !g.ad.trim() || !Object.keys(t).length) continue; const d = evren[g.ad] = {...evren[g.ad]}; if (t.karar) d.karar = t.karar; if (t.not) d.not = birlestir(d.not, t.not); n++ }
  if (p.yazan && !$('yazan').value) { $('yazan').value = p.yazan; hatirla('buyu-yazan', p.yazan) }
  sakla(); defteriYaz(); evrenYaz(); if (secili) sec(secili); bolumAc(bolum);
  $('bilgi').textContent = n + ' kayıt yüklendi. Eski notların silinmedi.';
}
function indir(ad, icerik, tur) { const a = yap('a', {href: URL.createObjectURL(new Blob([icerik], {type: tur + ';charset=utf-8'})), download: ad}); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }
const dosyaAdi = uz => { const d = new Date; return `buyu-notlari-${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}.${uz}` };
async function kopyala(m) {
  try { await navigator.clipboard.writeText(m); return true } catch { const a = yap('textarea', {value: m}); document.body.append(a); a.select(); const o = document.execCommand('copy'); a.remove(); return o }
}
function csv() {
  const bas = ['No', 'Ad', 'Uyum', 'Oyundaki işi', 'Bizde ne yapar'], bolum = b => bilgi(b).flatMap(([g, L]) => L.filter(([ad]) => !/^(Ders görevi|Güçlü yanı|Farkı|Aynı ad|Önerimiz|Renk nereden|Profesörün yazdığı)$/.test(ad)).map(([ad, d]) => [g + ': ' + ad, d || YOK]));
  const h = d => '"' + String(d).replaceAll('"', '""') + '"', L = [[...bas, 'Aile', 'Kitap bölümü', ...bolum(B[0]).map(x => x[0]), 'Farkı', 'Güçlü yanı', 'Ders görevi'], ...B.map(b => [b.no, b.ad, b.k?.uyum || BEKLE, b.tur, b.ne, V.aile[b.aile].ad, b.bolum, ...bolum(b).map(x => x[1]), b.k?.fark || YOK, b.guclu || YOK, b.gorev || YOK])];
  return '\ufeff' + L.map(s => s.map(h).join(';')).join('\r\n');
}

// Kurulum
$('tarih').textContent = 'Güncelleme: ' + V.tarih;
$('ozet').append(...[['Evrenin büyüleri', liste('evren').length], ['Bize özgü', liste('ozgu').length], ['Profesörün istekleri', liste('profesor').length + ' (' + B.filter(b => b.prof?.yeni).length + ' yeni)'], ['Eklenecek', V.evren ? V.evren.length : BEKLIYOR], ['Eklenemeyen', V.olmaz ? V.olmaz.length : BEKLIYOR], ['Çıkarılan', liste('cikan').length], ['Efektler', `${B.filter(b => b.ef?.bagli).length} büyünün efekti bağlı, oyunda henüz bakılmadı. ` + Object.keys(DENETIM).map(t => [t, B.filter(b => b.ef?.denetim === t).length]).filter(([, n]) => n).map(([t, n]) => t + ' ' + n).join(', ')], ['Sesler', `${B.filter(b => b.ses.an.length && !b.ses.yok.length).length} büyünün sesi tam, ${B.filter(b => b.ses.an.length && b.ses.yok.length).length} büyünün en az bir aşaması sessiz${B.some(b => !b.ses.an.length) ? ', ' + B.filter(b => !b.ses.an.length).length + ' büyünün sesi yok' : ''}. Karttaki Dinle düğmesi oyundaki sesi sırayla çalar.`]].map(([a, n], i) => yap('div', {className: i > 5 ? 'ayri' : ''}, yap('dt', {}, a), yap('dd', {}, String(n)))));
$('bolumler').append(...Object.entries(BOLUM).map(([k, [ad]]) => { const a = yap('a', {href: '#' + k}, ad); a.dataset.b = k; return a }));
for (const b of B) { b.kart = kart(b); b.satir = yap('tr', {onclick: () => sec(b, true)}, ...SUTUN.map(([k, , y]) => yap('td', {}, k === 'ad' ? yap('button', {type: 'button', textContent: b.ad}) : k === 'evrenrenk' ? nokta(b.k?.hex) : k === 'bizrenk' ? nokta(b.k?.bizHex || b.renk) : '', k === 'ad' ? '' : String(y(b))))); if (dolu(b)) isaretle(b) }
$('kartlar').append(...B.map(b => b.kart));
$('tablo').append(yap('table', {}, yap('thead', {}, yap('tr', {}, ...SUTUN.map(([k, ad]) => { const h = yap('th', {scope: 'col'}, yap('button', {type: 'button', textContent: ad, onclick: () => { sirala = {alan: k, yon: sirala.alan === k ? -sirala.yon : 1}; diz() }})); h.dataset.s = k; return h }))), govde));
diz();
for (const [k, [hepsi, ...L]] of Object.entries(SECIM)) { $(k).append(yap('option', {value: '', textContent: hepsi}), ...L.map(([ad], i) => yap('option', {value: i + 1, textContent: ad}))); $(k).onchange = suzgec }
$('ara').oninput = suzgec;
$('temizle').onclick = () => { $('ara').value = ''; for (const k in SECIM) $(k).value = ''; suzgec() };
for (const d of $('gorunum').children) d.onclick = () => gorunum(d.dataset.g);
$('cok').onclick = () => { const a = $('ek').hidden; $('ek').hidden = !a; $('cok').setAttribute('aria-expanded', a); $('cok').textContent = a ? 'Daha az süzgeç' : 'Daha çok süzgeç' };
$('csv').onclick = () => indir('buyuler.csv', csv(), 'text/csv');
$('yazan').value = hatirla('buyu-yazan') || ''; $('yazan').oninput = () => hatirla('buyu-yazan', $('yazan').value);
$('aktar').onclick = async () => { const m = metin(); indir(dosyaAdi('txt'), m, 'text/plain'); $('bilgi').textContent = await kopyala(m) ? 'Notların kopyalandı ve .txt dosyası indirildi. Yapıştır ya da dosyayı gönder.' : 'Kopyalanamadı, ama .txt dosyası indirildi. Dosyayı gönder.' };
$('json').onclick = () => { indir(dosyaAdi('json'), JSON.stringify(paket(), null, 1), 'application/json'); $('bilgi').textContent = 'Yedek indirildi. Başka tarayıcıda "Dosyadan geri yükle" ile açılır.' };
$('yukle').onclick = () => $('dosya').click();
$('dosya').onchange = async e => { const f = e.target.files[0]; if (f) yukle(await f.text()); e.target.value = '' };
$('oneri').onsubmit = e => { e.preventDefault(); const t = temiz(taslak); if (!t.ad) return; const i = duzenlenen; i < 0 ? yeniler.push(t) : yeniler[i] = t; duzenlenen = -1; taslak = {}; sakla(); defteriYaz(); oneriFormu(t.ad + (i < 0 ? ' eklendi. Dışa aktarınca notlarınla birlikte gelir.' : ' güncellendi.')) };
$('once').onclick = () => gec(-1); $('sonra').onclick = () => gec(1); $('kapat').onclick = kapat; $('yaz').onclick = () => { const n = document.querySelector('.notyaz'); $('sag').scrollTop += n.getBoundingClientRect().top - $('gez').getBoundingClientRect().bottom };
addEventListener('keydown', e => { if (e.key === 'Escape' && $('sag').classList.contains('acik') && !genis.matches) kapat() });
const tus = t => yap('kbd', {}, t);
$('tuslar').append(...[[[tus('R')], 'Asa kaldırılmışken asayı çeker.'], [[tus('0')], 'Asayı kaldırır; tuşlar normal oyuna döner.'], [['Sol tık'], 'Seçili büyüyü atar. Büyü seçmediysen ' + T.temel + ' hasarlık temel atış çıkar; temel atış mana harcamaz.'], [['Sol tık, basılı'], 'Bazı büyüleri güçlendirir (' + B.filter(b => b.dolar).map(b => b.ad).join(', ') + ').'], [['Sağ tık'], 'Nişan alır, kamera omza yaklaşır.'], [[tus('R'), ' basılı'], 'Büyü çarkını açar; büyünün üstüne gel, bırak.'], [['Fare tekeri'], 'Sonraki büyüye geçer.'], [[tus('Q')], 'Kalkan açar (' + B.find(b => b.no === 2).ad + ' öğrenilmişse).'], [[tus('6'), ' ', tus('7'), ' ', tus('8'), ' ', tus('9')], 'Yuvalara koyduğun büyüler.'], [[tus('B')], 'Büyü kitabı: bütün büyüler ve yuvalar.'], [['/talim'], 'Talim alanı: her büyü burada kuklada denenir.'], [['/duello'], 'Oyuncular arasında düello.']].map(([a, b]) => yap('tr', {}, yap('td', {}, ...a), yap('td', {}, b))));
$('kurallar').append(...[['Mana', `${T.mana} puan. Büyü attıktan ${sn(T.dur)} sonra dolmaya başlar, saniyede ${sayi(T.dolma)} puan dolar.`], ['Atışlar arası', `Her büyüden sonra en az ${sn(T.ara)} beklenir. Ayrıca her büyünün kendi beklemesi var.`], ['Asa gerekli mi', `Üç tür var: asa gerekli, asasız da olur, ustalaşınca asasız. Ustalık ${T.talim} talim ile kazanılır; kitapta “Talim başlat”.`], ['Hasar nerede geçer', 'Hasar yalnız düelloda ve talim alanında geçer. Düello 100 dayanıklılıkla başlar, gerçek can azalmaz.' + (B.some(b => b.dunya.startsWith('Hasarsız')) ? ' ' + B.filter(b => b.dunya.startsWith('Hasarsız')).length + ' büyü düello dışında da hedefi kısa süre sarsar, hasar vermez.' : '')], ['Süpürgede', 'Uçarken ' + B.filter(b => b.supurge >= 0).length + ' büyü ve temel atış çalışır.'], ['Büyü öğrenme', '' + B.filter(b => b.kim.includes('Önce öğrenilir')).map(b => b.ad).join(' ve ') + ' önce öğrenilir. ' + (B.some(b => b.yeni) ? 'Sonradan eklenen ' + B.filter(b => b.yeni).length + ' büyü öğrenciye kendi sınıfında açılır; öğrenci olmayan hepsini bilir. ' + B.filter(b => b.kim.includes('Kapalı, yönetim açar')).length + ' karanlık büyü kapalıdır, yönetim açar. ' : '') + 'Öbür büyüler herkese baştan açıktır.']].flatMap(([a, b]) => [yap('div', {}, yap('dt', {}, a), yap('dd', {}, b))]));
$('eksikler').append(...V.eksik.map(([a, n]) => yap('tr', {}, yap('td', {}, a), yap('td', {}, n === B.length ? 'hiçbirinde yok' : n + ' büyüde'))));
const git = () => { const id = location.hash.slice(1); if (BOLUM[id]) { sekmeAc('buyuler'); bolumAc(id) } else if ($(id)?.parentNode === $('akis')) sekmeAc(id) };
sakla(); defteriYaz(); evrenYaz(); oneriFormu(); sekmeAc('buyuler');
const no = /^#(\d+)$/.exec(location.hash), ilk = B.find(b => b.no === +no?.[1]);
if (ilk) { secili = ilk; bolumAc(yeri(ilk)); sec(ilk, true, true) } else { sec(B[0]); bolumAc('evren'); git() }
addEventListener('hashchange', () => { const m = /^#(\d+)$/.exec(location.hash), b = m && B.find(b => b.no === +m[1]); if (b) { sekmeAc('buyuler'); if (!liste(bolum).includes(b)) { secili = b; bolumAc(yeri(b)) } sec(b, true, true) } else git() });
