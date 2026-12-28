// Yeme içme sayfası. Bütün sayılar ve adlar veri.js dosyasından gelir.
const $ = id => document.getElementById(id), V = YEMEK, Y = V.yemek;
const yap = (tur, ozellik = {}, ...ic) => { const d = Object.assign(document.createElement(tur), ozellik); d.append(...ic.filter(x => x || x === 0)); return d };
const sayi = n => (Math.round(n * 10) / 10).toLocaleString('tr-TR'), isaretli = n => (n > 0 ? '+' : n < 0 ? '−' : '') + sayi(Math.abs(n));
const sure = sn => sn >= 60 ? sayi(sn / 60) + ' dk' : sayi(sn) + ' sn', taze = s => !s ? 'Bozulmaz' : s % 24 ? s + ' saat' : s === 24 ? '1 gün' : s / 24 + ' gün';
const saat = s => String(s % 24).padStart(2, '0') + '.00', kucuk = m => m.toLocaleLowerCase('tr');
const ASAMA = {butun: 'Bütün', elde: 'Elde', masada: 'Masada', yarim: 'Yarım', son: 'Son'}, MODEL = {oyunda: 'Modeli oyunda', hazir: 'Modeli hazır', yapiliyor: 'Modeli yapılıyor', yok: 'Modeli henüz yok'};
const kare = (id, a) => 'kare/' + id + '-' + a + '.webp';
const hatirla = (ad, deger) => { try { if (deger === undefined) return JSON.parse(localStorage.getItem('dw-' + ad)); localStorage.setItem('dw-' + ad, JSON.stringify(deger)) } catch { return null } };

// Katalog
const suz = {tur: '', yer: '', lokma: ''};
const puan = (n, ad) => n ? yap('span', {className: n > 0 ? 'arti' : 'eksi'}, isaretli(n) + ' ' + ad) : '';
const arala = L => L.filter(Boolean).flatMap((x, i) => i ? [', ', x] : [x]);
const degerler = (y, bol = 1) => arala([puan(y.aclik / bol, 'tokluk'), puan(y.susuzluk / bol, 'su'), puan(y.guc / bol, 'dayanıklılık')]);
function satirlar(...L) { return yap('dl', {className: 'ozet'}, ...L.filter(([, d]) => d && d.length !== 0).flatMap(([ad, d]) => [yap('dt', {}, ad), yap('dd', {}, ...[d].flat())])) }
const satis = y => y.yer.map(s => s.ad + ' (' + s.yazi + ')').join(', ');
const etkiYazi = e => e && e.ad + ', ' + sure(e.sure);

function kart(id) {
  const y = Y[id], dugme = yap('button', {type: 'button', textContent: y.ad});
  const k = yap('article', {className: 'kart', onclick: () => sec(id, true)},
    yap('header', {}, yap('img', {src: y.resim, alt: '', loading: 'lazy', width: 84, height: 84}),
      yap('div', {}, yap('h3', {}, dugme), yap('p', {}, y.tur + ' · ' + y.lokma + ' ' + y.tane + ' · ' + kucuk(y.bicim)), yap('span', {className: 'rozet ' + (/hazir|oyunda/.test(y.model) ? 'hazir' : '')}, MODEL[y.model]))),
    satirlar(['Nerede', satis(y)], ['Toplam', degerler(y)], y.lokma > 1 ? ['Her ' + y.tane, degerler(y, y.lokma)] : ['', ''], ['Etki', etkiYazi(y.etki)], ['Yan etki', [y.alkol > 0 && 'Sarhoşluk +' + y.alkol, etkiYazi(y.yan)].filter(Boolean).join(', ')], ['Özel', y.ozel], ['Bozulma', taze(y.taze)], ['Kalan kap', y.kap?.ad]),
    y.asama.length ? yap('div', {className: 'serit'}, ...y.asama.map(a => yap('figure', {}, yap('img', {src: kare(id, a), alt: y.ad + ', ' + kucuk(ASAMA[a]), loading: 'lazy', width: 640, height: 480}), yap('figcaption', {}, ASAMA[a])))) : yap('p', {className: 'bos'}, 'Aşama çizimleri henüz yok.'));
  k.dataset.id = id;
  return k;
}
function suzgec() {
  const ara = kucuk($('ara').value.trim()); let n = 0;
  for (const k of $('kartlar').children) {
    const y = Y[k.dataset.id];
    k.hidden = !(kucuk(y.ad).includes(ara) && (!suz.tur || y.tur === suz.tur) && (!suz.yer || y.yer.some(s => s.ad === suz.yer)) && (!suz.lokma || y.lokma === +suz.lokma));
    n += !k.hidden;
  }
  $('sayi').textContent = n ? n + ' yiyecek ve içecek' : 'Bu seçime uyan yiyecek yok. Aramayı ya da bir seçimi kaldır.';
}
function secenek(kutu, liste) {
  $(kutu).replaceChildren(...liste.map(([deger, ad]) => {
    const b = yap('button', {type: 'button', textContent: ad});
    b.setAttribute('aria-pressed', deger === '');
    b.onclick = () => { suz[kutu] = deger; for (const x of $(kutu).children) x.setAttribute('aria-pressed', x === b); suzgec() };
    return b;
  }));
}

// Lokma lokma canlandırma. Aşama kuralı oyundakiyle aynı: kalan üçte birse son, üçte ikiyse yarım.
let secili, kalan = 0, durum = 'canta', mesgul = 0, sesli = hatirla('ses') !== false, zamanlar = [], onden = [];
const sesler = {};
const sonra = (ms, is) => zamanlar.push(setTimeout(is, ms));
function basamak(y, n) {
  if (y.basamak === 3) return n * 3 <= y.lokma ? 'son' : n * 3 <= y.lokma * 2 ? 'yarim' : 'elde';
  return y.basamak === 2 && n * 2 <= y.lokma ? 'yarim' : 'elde';
}
function resimle(adres, canta) {
  const s = $('simdi'), o = $('onceki'), cantadan = $('tepsi').classList.contains('canta');
  $('tepsi').classList.toggle('canta', canta);
  if (s.getAttribute('src') === adres) return;
  o.classList.remove('solar');
  if (s.src && !canta && !cantadan) { o.src = s.src; void o.offsetWidth; o.classList.add('solar') }
  s.src = adres;
}
function ciz() {
  const y = Y[secili], a = basamak(y, kalan), cizim = y.asama.includes(a) ? kare(secili, a) : '';
  if (durum === 'elde') resimle(cizim || y.resim, !cizim);
  else if (durum === 'canta') resimle(y.resim, true);
  else resimle(y.kap ? y.kap.resim : y.asama.includes('son') && y.basamak !== 3 ? kare(secili, 'son') : y.resim, !!y.kap || !y.asama.includes('son') || y.basamak === 3);
  $('simdi').style.opacity = durum === 'bitti' && !y.kap && (y.basamak === 3 || !y.asama.includes('son')) ? .25 : 1;
  $('pullar').replaceChildren(...Array.from({length: y.lokma}, (_, i) => yap('i', {className: i < kalan ? '' : 'bos'})));
  $('kalan').textContent = kalan + '/' + y.lokma;
  const yemis = y.lokma - kalan;
  $('soz').textContent = durum === 'elde' ? '' : durum === 'canta' ? (yemis ? 'Çantada ayrı duruyor: ' + kalan + '/' + y.lokma : 'Çantada') : y.kap ? y.kap.ad + ' çantana girdi' : 'Bitti, elin boş';
  const eylem = {spoon: 'Bir lokma al', sweet: 'Bir tane ye', sip: 'Yudumla'}[y.ses] || 'Isır';
  $('ye').replaceChildren(...durum === 'elde' ? [yap('kbd', {}, V.tus.ye), eylem] : [durum === 'canta' ? 'Ele al' : 'Yeniden al']);
  $('koy').replaceChildren(yap('kbd', {}, V.tus.koy), 'Çantaya koy');
  $('ye').disabled = !!mesgul; $('koy').disabled = !!mesgul || durum !== 'elde';
  const cubuk = (ad, renk, tam, bas) => {
    const simdi = Math.max(0, Math.min(100, bas + tam * yemis / y.lokma)), i = yap('i');
    i.style.transform = 'scaleX(' + simdi / 100 + ')';
    const k = yap('div', {className: 'cubuk'}, yap('span', {}, ad), yap('div', {}, i), yap('span', {}, isaretli(tam * yemis / y.lokma) || '0'));
    k.style.setProperty('--renk', renk);
    return k;
  };
  const yeni = [cubuk('Tokluk', '#d9a45b', y.aclik, 35), cubuk('Su', '#7fb4e0', y.susuzluk, 35), y.guc && cubuk('Dayanıklılık', '#8fc79a', y.guc, 35), y.alkol > 0 && cubuk('Sarhoşluk', '#c58bd6', y.alkol, 0)].filter(Boolean), kutu = $('cubuklar');
  if (kutu.children.length !== yeni.length || kutu.dataset.id !== secili) { kutu.replaceChildren(...yeni); kutu.dataset.id = secili }
  else yeni.forEach((k, n) => { kutu.children[n].querySelector('i').style.transform = k.querySelector('i').style.transform; kutu.children[n].lastChild.textContent = k.lastChild.textContent });
}
function cal(ad) {
  if (!sesli) return;
  const s = sesler[ad] ||= new Audio('ses/' + ad + '.ogg');
  s.volume = .5; s.currentTime = 0; s.play().catch(() => {});
}
function nefes(y) {
  const tur = y.numara === 'fire' ? (Math.random() < .5 ? 'alev' : 'duman') : y.numara === 'frost' ? 'buhar' : '';
  $('nefes').className = ''; void $('nefes').offsetWidth; $('nefes').className = tur;
}
function tat() {
  let zar = Math.random() * V.tat.reduce((t, x) => t + x.pay, 0);
  return V.tat.find(x => (zar -= x.pay) <= 0) || V.tat[0];
}
function isir() {
  const y = Y[secili];
  if (mesgul) return;
  if (durum !== 'elde') { if (durum === 'bitti') kalan = y.lokma; durum = 'elde'; return ciz() }
  mesgul = 1; ciz();
  const t = $('tepsi'); t.style.setProperty('--sure', y.ms + 'ms'); t.dataset.h = y.hareket;
  sonra(y.agiz, () => {
    kalan--; cal(y.ses); ciz(); nefes(y);
    if (y.numara === 'beans') { const b = tat(); $('soz').textContent = 'Bu fasulye ' + b.ad + ' tadında' }
  });
  sonra(y.ms, () => { delete t.dataset.h });
  sonra(y.ara * 1000, () => { mesgul = 0; if (kalan <= 0) durum = 'bitti'; const soz = $('soz').textContent; ciz(); if (y.numara === 'beans' && durum === 'elde') $('soz').textContent = soz });
}
function koy() { if (!mesgul && durum === 'elde') { durum = 'canta'; ciz() } }
function sec(id, ac) {
  zamanlar.forEach(clearTimeout); zamanlar = []; mesgul = 0; delete $('tepsi').dataset.h; $('nefes').className = '';
  secili = id; const y = Y[id];
  onden = [y.resim, y.kap?.resim, ...y.asama.map(a => kare(id, a))].filter(Boolean).map(src => Object.assign(new Image(), {src})); // Lokmada resim beklenmesin
  kalan = y.lokma; durum = ac ? 'elde' : 'canta';
  for (const k of $('kartlar').children) k.classList.toggle('secik', k.dataset.id === id);
  $('ayrinti').replaceChildren(yap('h2', {}, y.ad), y.ne ? yap('p', {}, y.ne) : '', satirlar(
    ['Yeme biçimi', y.bicim], ['Hareket', y.anlat], ['Bugün', y.bugun && 'Modeli oyuna konana kadar: ' + kucuk(y.bugun) + '.'],
    ['Süre', 'Her ' + y.tane + ' en az ' + sayi(y.ara) + ' sn, bütünü en az ' + sayi(y.ara * y.lokma) + ' sn'],
    ['Nerede', satis(y)], ['Günlük sınır', [...new Set(y.yer.filter(s => s.sinir).map(s => s.sinir))].map(n => 'Dükkân başına ' + n).join(', ')],
    ['Sıcak kalır', y.sicak && y.sicak + ' dakika'], ['Etki', y.etki && etkiYazi(y.etki) + '. ' + y.etki.ne + '.'], ['Yan etki', y.yan && etkiYazi(y.yan) + '. ' + y.yan.ne + '.'], ['Özel', y.ozel],
    ['Kim içebilir', y.tur === 'İçki' && 'Öğrenciye yasak. Öğrenci olmayanda da yaş sınırı var.'],
    ['Bozulma', taze(y.taze)], ['Kalan kap', y.kap?.ad || 'Yok'], ['Ağırlık', y.gram + ' gram'], ['Model', MODEL[y.model] + (y.model === 'hazir' ? ', oyuna konması bekleniyor' : '')], ['Şu an', y.tek && 'Oyunda hâlâ tek seferde bitiyor.'], ['Not', !y.liste && 'Yetkilinin listesinde yok, oyunda önceden vardı.']));
  $('neresi').textContent = 'Yeme içme · ' + y.ad;
  ciz();
  if (ac) { $('sag').classList.add('acik'); $('sag').scrollTop = 0; history.replaceState(null, '', '#' + id) }
}

// Anlatım bölümleri
function anlat() {
  const o = Y.pumpkin_soup ? 'pumpkin_soup' : Object.keys(Y).find(k => Y[k].asama.length === 5), y = Y[o], tus = t => yap('kbd', {}, t);
  const adim = (resim, canta, baslik, yazi, not) => yap('li', {}, yap('div', {className: 'resim' + (canta ? ' canta' : '')}, yap('img', {src: resim, alt: '', loading: 'lazy'}), not && yap('b', {}, not)), yap('h3', {}, baslik), yap('p', {}, yazi));
  const ara = Math.ceil(y.lokma / 2);
  $('adimlar').replaceChildren(
    adim(y.resim, 1, '1. Çantada kullan', 'Yiyeceğe çift tıkla ya da Kullan de. Çantadan eksilmez, ele alınır.'),
    adim(kare(o, 'elde'), 0, '2. Elinde tut', 'Yürürken elinde kalır, çevrendekiler de görür.'),
    adim(kare(o, 'yarim'), 0, '3. ' + V.tus.ye + ' ile ye', 'Her basış bir lokma ya da yudum. Doyurması ve etkisi lokmalara bölünür.'),
    adim(y.resim, 1, '4. ' + V.tus.koy + ' ile kaldır', 'Kalanı çantana ayrı bir göze döner. Aynı yiyeceği yeniden kullanınca önce açılmış olan gelir.', ara + '/' + y.lokma),
    adim(y.kap.resim, 1, '5. Son lokma', 'Kabı olan yiyecek ve içecekte boş kap çantana girer. Ötekilerde elin boşalır.'));
  $('tuslar').replaceChildren(yap('tbody', {}, ...[[tus(V.tus.ye), 'Elindekinden bir lokma ya da yudum. Önünde kapı, tabak ya da dükkân varsa tuş önce onlara çalışır.'], [tus(V.tus.koy), 'Kalanıyla çantaya koy.'], ['/masayakoy', 'Yiyeceği masaya koy. Tekerlek çevirir, ' + V.tus.ye + ' koyar, ' + V.tus.koy + ' vazgeçer.'], ['/album', 'Koleksiyon kartlarının albümünü aç.']].map(([a, b]) => yap('tr', {}, yap('td', {}, a), yap('td', {}, b)))));
  const icki = Object.values(Y).filter(x => x.tur === 'İçki').map(x => x.ad).join(', ');
  const bilgi = (kutu, L) => $(kutu).replaceChildren(...L.map(([a, b]) => yap('div', {}, yap('dt', {}, a), yap('dd', {}, b))));
  bilgi('kurallar', [
    ['Büyük Salon ücretsiz', 'Okul saatiyle ' + V.sofra.saat.map(([a, b]) => saat(a) + '–' + saat(b)).join(', ') + ' arası masalarda ' + V.sofra.tabak + ' tabak durur. Her öğünde kişi başı ' + V.sofra.hak + ' tabak.'],
    ['Dükkân saatleri', V.dukkan.map(d => d.ad + ' ' + saat(d.ac) + '–' + saat(d.kapa)).join(', ') + '. Okul saatiyle.'],
    ['Sıcak yemek soğur', 'Soğuyan yemek aynı kadar doyurur ama etkisi daha kısa sürer.'],
    ['Masada paylaşma', 'Masaya konan tabaktan başkaları da yiyebilir. Tabak bir süre durur, sonra kaldırılır. Bir kişinin bırakabileceği tabak sayısı sınırlıdır.'],
    ['El ne zaman boşalır', 'Araca binince, büyü yapınca, asa ya da silah çekince, yüzerken, düşünce ve bayılınca. Yiyecek kaybolmaz, çantada kalır.'],
    ['Alkol', icki + '. ' + 'Öğrenci alamaz, içemez ve kimse öğrenciye veremez. Öğrenci olmayanda da yaş sınırı var. Sarhoşluk zamanla iner; su ve kahve hızlandırır.']]);
  const etki = new Map(); for (const x of Object.values(Y)) for (const e of [x.etki, x.yan]) if (e) etki.set(e.ad, e.ne + '.');
  bilgi('etkiler', [...etki]);
  $('tasima').replaceChildren(...V.tasima.map(t => yap('div', {}, yap('img', {src: t.resim, alt: '', loading: 'lazy'}), yap('span', {}, yap('b', {}, t.ad), yap('p', {}, t.ne + ' En çok ' + sayi(t.kilo) + ' kilo. ' + t.fiyat + ': ' + t.yer.join(', ') + '.')))));
  $('tatlar').replaceChildren(...V.tat.map(t => yap('p', {}, yap('span', {className: t.iyi ? 'arti' : 'eksi'}, t.ad), yap('span', {}, '%' + sayi(t.pay)), yap('small', {}, 'Karakter ' + t.tepki + '.'))));
  $('kartnot').textContent = 'Her Çikolatalı Kurbağa kutusundan bir kart çıkar. Kart takas edilir ya da albüme yapıştırılır; yapıştırılan kart çantaya dönmez. Seti tamamlayan ödülünü alır, bütün setleri tamamlayan bir süpürge kazanır.';
  $('setler').replaceChildren(...V.kart.map(s => yap('div', {}, yap('h4', {}, s.ad, yap('span', {}, 'Ödül: ' + s.odul)), yap('div', {className: 'set'}, ...s.kart.map(c => yap('figure', {}, yap('img', {src: c.resim, alt: '', loading: 'lazy'}), yap('figcaption', {}, c.ad, yap('small', {}, c.nadir + ' · %' + sayi(c.pay)))))))));
  $('isler').replaceChildren(...V.durum.map(([tamam, baslik, yazi]) => yap('li', {className: tamam ? 'bitti' : ''}, yap('span', {}, tamam ? 'Bitti' : 'Bekliyor'), yap('b', {}, baslik), yazi && yap('p', {}, yazi))));
}

// Notlar ekran sayfasıyla ortak defterde durur
let defter = hatirla('notlar') || [];
function defterCiz() {
  hatirla('notlar', defter);
  $('kopyala').disabled = !defter.length; $('kopyala').textContent = 'Notları kopyala' + (defter.length ? ' (' + defter.length + ')' : '');
  $('defter').replaceChildren(...defter.map((n, i) => yap('li', {}, yap('small', {}, n.yer), yap('button', {type: 'button', textContent: 'Sil', onclick() { defter.splice(i, 1); defterCiz() }}), yap('p', {}, n.not))));
}
function notEkle() {
  const yazi = $('not').value.trim();
  if (!yazi) return $('not').focus();
  defter.push({ekran: 'yemek', yer: 'Yeme içme · ' + Y[secili].ad, not: yazi}); $('not').value = ''; defterCiz();
}
async function notKopyala() {
  const metin = 'Arayüz notları (' + new Date().toLocaleDateString('tr-TR') + ')\n\n' + defter.map((n, i) => (i + 1) + '. ' + n.yer + '\n   ' + n.not.replace(/\n/g, '\n   ')).join('\n');
  try { await navigator.clipboard.writeText(metin); $('kopyala').textContent = 'Kopyalandı' } catch { $('kopyala').textContent = 'Kopyalanamadı' }
  setTimeout(defterCiz, 1400);
}

const TUR = ['Yemek', 'Tatlı', 'İçecek', 'Şekerleme', 'İçki'], hepsi = Object.values(Y);
$('tarih').textContent = 'Son güncelleme ' + V.tarih;
$('giris').textContent = 'Oyundaki ' + hepsi.length + ' yiyecek ve içecek. Birine tıkla ve lokma lokma ye. Buradaki resimler çizim; oyundaki görünüş üç boyutlu modellerden gelecek.';
$('kartlar').replaceChildren(...Object.keys(Y).map(kart));
secenek('tur', [['', 'Hepsi'], ...TUR.filter(t => hepsi.some(y => y.tur === t)).map(t => [t, t])]);
secenek('yer', [['', 'Her yer'], ...[...new Set(hepsi.flatMap(y => y.yer.map(s => s.ad)))].map(a => [a, a])]);
secenek('lokma', [['', 'Her sayı'], ...[...new Set(hepsi.map(y => y.lokma))].sort((a, b) => a - b).map(n => [n, n + ' lokma'])]);
$('ara').oninput = suzgec; $('ye').onclick = isir; $('koy').onclick = koy;
$('bastan').onclick = () => sec(secili, true); $('kapat').onclick = () => $('sag').classList.remove('acik');
$('sesli').setAttribute('aria-pressed', sesli); $('sesli').onclick = () => { sesli = !sesli; hatirla('ses', sesli); $('sesli').setAttribute('aria-pressed', sesli) };
$('ekle').onclick = notEkle; $('kopyala').onclick = notKopyala;
addEventListener('keydown', o => {
  if (o.ctrlKey || o.altKey || o.metaKey || o.repeat || /TEXTAREA|INPUT/.test(document.activeElement.tagName)) return;
  if (o.key.toLocaleUpperCase('en') === V.tus.ye) isir(); else if (o.key.toLocaleUpperCase('en') === V.tus.koy) koy(); else if (o.key === 'Escape') $('sag').classList.remove('acik');
});
const bolum = [...$('liste').children], gorunen = new IntersectionObserver(L => { for (const g of L) if (g.isIntersecting) for (const a of bolum) a.hash === '#' + g.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current') }, {rootMargin: '-20% 0px -70% 0px'});
anlat(); suzgec(); defterCiz();
document.querySelectorAll('#akis section').forEach(b => gorunen.observe(b));
const ilk = decodeURIComponent(location.hash.slice(1));
sec(Y[ilk] ? ilk : Object.keys(Y)[0], !!Y[ilk]);
if (!Y[ilk] && ilk) document.getElementById(ilk)?.scrollIntoView();
