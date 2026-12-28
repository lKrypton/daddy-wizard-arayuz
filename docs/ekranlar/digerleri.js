// Hedef gözü
SURUCU.hedef = () => ({
  baslik: 'Hedef gözü', adres: '[ddwz-core]/ddwz_target/web/index.html?oyunda=ddwz_target', canli: false, yakin: false, no: 0,
  satirlar: [{label: 'Dolabı aç'}, {label: 'Kilidini değiştir', hold: true}, {label: 'İçindekileri düzenle', menu: true}, {label: 'Mührü kır', locked: 'Bunun büyüsünü henüz öğrenmedin'}],
  uzun: ['Selamla', 'Kendini tanıt', 'Eşya ver', 'Para ver', 'Düelloya çağır', 'Ekibe davet et', 'Ruhsatını sor', 'Puan ver', 'Yarasını sar'].map(label => ({label})),
  ac(follow = false) { this.canli = false; this.yolla('open', {follow, scale: 1, rows: 6, words: {hold: 'Basılı tut', back: 'Geri'}, rightBack: true}) },
  bak(x, y) { this.yolla('look', {x, y, seen: true}) },
  liste(rows, index = 0, title = null) { this.yolla('list', {rows, index, title}) },
  kapa() { this.canli = false; this.yolla('close') },
  fareyle() {
    this.ac(); this.canli = true; this.yakin = false; etkin('hedef');
    const w = this.cerceve.contentWindow;
    if (w.hedefBagli) return; w.hedefBagli = true;
    w.addEventListener('mousemove', o => {
      if (!this.canli) return;
      const x = o.clientX / w.innerWidth * 2 - 1, y = o.clientY / w.innerHeight * 2 - 1, simdi = Math.hypot(x, y) < .35;
      this.bak(x, y);
      if (simdi !== this.yakin) { this.yakin = simdi; this.no = 0; this.liste(simdi ? this.satirlar : []) }
    });
    w.addEventListener('wheel', o => { if (this.canli && this.yakin) this.yolla('pick', {index: this.no = (this.no + (o.deltaY > 0 ? 1 : -1) + this.satirlar.length) % this.satirlar.length}) });
    w.addEventListener('mousedown', () => {
      if (!this.canli || !this.yakin) return;
      const s = this.satirlar[this.no];
      if (s.locked) return this.yolla('refuse');
      const bitir = () => { this.yolla('act'); this.canli = this.yakin = false; sonra(1100, () => this.fareyle()) };
      if (!s.hold) return bitir();
      this.yolla('press', {ms: 1200}); const z = setTimeout(bitir, 1200 / hiz);
      w.addEventListener('mouseup', () => { clearTimeout(z); if (this.canli) this.yolla('release') }, {once: true});
    });
  },
});
const hedefDurumlari = [
  ['Fareyle dene', [['canli', 'Fareyle gezdir', ({hedef: h}) => h.fareyle()]]],
  ['Sekiz hâl', [
    ['kapali', 'Kapalı', ({hedef: h}) => h.kapa()],
    ['bosta', 'Boşta', ({hedef: h}) => h.ac()],
    ['arama', 'Arıyor', ({hedef: h}) => { h.ac(); [[-.5, .3], [.4, -.2], [.1, .4], [-.3, -.3]].forEach(([x, y], i) => sonra(i * 700, () => h.bak(x, y))) }],
    ['buldu', 'Buldu', ({hedef: h}) => { h.ac(); h.bak(.4, .3); sonra(900, () => { h.bak(.1, 0); h.liste(h.satirlar) }) }],
    ['secenek', 'Seçenekler', ({hedef: h}) => { h.ac(); h.bak(.1, 0); h.liste(h.satirlar); [1, 2, 3, 0].forEach((index, i) => sonra(700 + i * 600, () => h.yolla('pick', {index}))) }],
    ['kilitli', 'Kilitli', ({hedef: h}) => { h.ac(); h.bak(.1, 0); h.liste(h.satirlar, 3); sonra(900, () => h.yolla('refuse')) }],
    ['basili', 'Etkileşim (basılı tut)', ({hedef: h}) => { h.ac(); h.bak(.1, 0); h.liste(h.satirlar, 1); sonra(500, () => h.yolla('press', {ms: 2500})); sonra(3000, () => h.yolla('act')) }],
    ['kapanis', 'Seçti ve kapandı', ({hedef: h}) => { h.ac(); h.bak(.1, 0); h.liste(h.satirlar); sonra(1000, () => h.yolla('act')); sonra(1500, () => h.kapa()) }],
  ]],
  ['Başka anlar', [
    ['altmenu', 'Alt menü', ({hedef: h}) => { h.ac(); h.bak(.1, 0); h.liste([{label: 'Ada göre'}, {label: 'Türe göre'}], 0, 'İçindekileri düzenle') }],
    ['uzun', 'Uzun liste', ({hedef: h}) => { h.ac(); h.bak(.1, 0); h.liste(h.uzun, 5) }],
    ['takip', 'Hedefe gider', ({hedef: h}) => { h.ac(true); h.bak(-.4, -.3); h.liste(h.satirlar) }],
    ['kenar', 'Ekran kenarında', ({hedef: h}) => { h.ac(true); h.bak(.7, .95); h.liste(h.uzun, 5) }],
  ]],
];

// Kendi örnek verisiyle çalışan sayfalar: durum adresin sonundan okunur
const adresli = (baslik, adres, bekleme) => () => ({
  baslik, adres, yuklenince: bekleme,
  git(durum) {
    const w = this.cerceve.contentWindow;
    if (decodeURIComponent(w.location.hash.slice(1)) === durum) w.location.reload(); else w.location.hash = durum;
  },
});
SURUCU.kiyafet = adresli('Kıyafet', '[ddwz-ui]/ddwz_appearance/web/index.html', 250);
SURUCU.masa = adresli('Yönetim masası', '[ddwz-core]/ddwz_admin/web/index.html?demo', 500);
SURUCU.kitap = () => ({
  ...adresli('Büyü kitabı', '[ddwz-magic]/ddwz_spells/web/index.html?demo', 500)(),
  git(durum) { const w = this.cerceve.contentWindow; w.history.replaceState(null, '', '#' + durum); w.dispatchEvent(new w.Event('hashchange')) },
  // Kitap kendiliğinden açılır; hepsi görünümünde açılmasını bekleyip kapatırız
  async kur() {
    if (ekran.id !== 'hepsi') return;
    for (let i = 0; i < 60 && this.sec('#stage')?.hidden !== false; i++) await new Promise(r => setTimeout(r, 100));
    this.kapa();
  },
  ac() { this.git('ac'); geriCek(true); etkin('kitap'); if (ekran.id === 'hepsi') this.izle() },
  kapa() { this.de({action: 'close'}) },
  izle() { const bak = () => { if (this.sec('#stage').hidden) { geriCek(false); etkin(null) } else sonra(200, bak) }; sonra(400, bak) },
});
const g = (kare, ...liste) => liste.map(([id, ad, is]) => [id, ad, is || (k => k[kare].git(id))]);
const kitapSec = (soru, is) => ({kitap}) => { kitap.git('ac'); sonra(500, () => is(kitap, kitap.sec(soru))) };

// Karakter seçimi ve elde duran mektup
SURUCU.kayit = () => ({
  baslik: 'Karakter seçimi', adres: '[ddwz-ui]/ddwz_multichar/web/index.html?oyunda=ddwz_multichar', sonuc: null,
  kisiler: [
    {firstname: 'Mira', lastname: 'Castellane', gender: 1, nationality: 'British', birthdate: '2001-03-16', lastVisit: 1797197400, house: 'eagle', year: 3},
    {firstname: 'Emir', lastname: 'Voss', gender: 0, nationality: 'Turkish', birthdate: '1998-08-23', lastVisit: 1795334400, house: 'lion', year: 5}],
  ac(kac = 2, ek = {}) {
    this.sonuc = null;
    this.de({action: 'close', lang: 'tr'}); this.mektup(false);
    const data = {entries: kopya(this.kisiler.slice(0, kac)), capacity: 3, nations: ['American', 'British', 'French', 'German', 'Italian', 'Turkish'], minDate: '1905-12-29', maxDate: '2015-12-28', minName: 2, maxName: 24, canCreate: true, blocked: [], ...ek};
    sonra(150, () => this.de({action: 'open', lang: 'tr', data}));
  },
  yeni() { this.ac(0); sonra(700, () => this.mektup(true)) },
  yazDoldur(is) {
    sonra(900, () => {
      const f = this.sec('#new').elements, w = this.cerceve.contentWindow, koy = (ad, deger) => { f[ad].value = deger; for (const tur of ['input', 'change']) f[ad].dispatchEvent(new w.Event(tur, {bubbles: true})) };
      [...'Lâl'].forEach((_, i) => sonra(120 * i, () => koy('firstname', 'Lâl'.slice(0, i + 1)))); [...'Karaağaç'].forEach((_, i) => sonra(420 + 100 * i, () => koy('lastname', 'Karaağaç'.slice(0, i + 1))));
      sonra(1500, () => { koy('nationality', this.ulus()); koy('birthdate', '2008-05-14') });
      sonra(1700, () => this.imzala()); if (is) sonra(3300, is);
    });
  },
  ulus() { const l = this.cerceve.contentDocument.querySelector('datalist option:last-child, select option:last-child'); return l?.value || 'Türk' },
  imzala() {
    const s = this.sec('#signature'), w = this.cerceve.contentWindow; if (!s) return;
    const k = s.getBoundingClientRect(), at = (tur, t) => (tur === 'pointerdown' ? s : s).dispatchEvent(new w.PointerEvent(tur, {bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0, buttons: 1, clientX: k.left + k.width * (.1 + .75 * t), clientY: k.top + k.height * (.5 + .3 * Math.sin(t * 19) * (1 - t * .6))}));
    try { at('pointerdown', 0) } catch { return }
    for (let i = 1; i <= 40; i++) sonra(i * 30, () => at('pointermove', i / 40)); sonra(1260, () => at('pointerup', 1));
  },
  // Karakterin elinde tuttuğu kâğıt, oyunda üç boyutlu sahnede durur
  mektup(on) {
    if (!on) { this.kagit?.remove(); return this.kagit = null }
    if (this.kagit) return;
    const f = this.kagit = document.createElement('iframe');
    f.className = 'elde'; f.title = 'Elde duran mektup'; f.src = 'oyun/[ddwz-ui]/ddwz_multichar/web/ddwz_page.html';
    f.style.cssText = 'inset:auto 0 0 auto;width:384px;height:576px;right:' + (boy * .02) + 'px;bottom:0;transform-origin:100% 100%;transform:rotate(-4deg) scale(' + boy / 1920 * .62 + ')';
    f.addEventListener('load', () => f.contentWindow.postMessage({name: '', ink: [], language: 'tr'}, '*'));
    $('kareler').append(f);
  },
  istek(ad, d) {
    if (ad === 'ddwzInk') { this.mektup(true); this.kagit.contentWindow.postMessage({name: d.name, ink: d.ink, language: 'tr'}, '*'); this.son = d }
    if (ad === 'retry') { this.ac(); return {ok: true} }
    if (ad !== 'join') return {ok: true};
    if (this.sonuc) return {ok: false, reason: this.sonuc};
    if (d.ink) { this.de({action: 'ddwzConfirmed'}); this.kagit?.contentWindow.postMessage({name: d.fields.firstname + ' ' + d.fields.lastname, ink: d.ink, sealed: true, language: 'tr'}, '*') }
    sonra(1600, () => { this.de({action: 'close', lang: 'tr'}); this.mektup(false); sonra(1200, () => this.ac()) });
    return {ok: true};
  },
});
SURUCU.yukleme = () => ({
  baslik: 'Yükleme ekranı', adres: '[ddwz-ui]/ddwz_loadscreen/web/index.html', yuklenince: 200, oran: 0,
  // İlerleme geri gitmez; baştan başlamak için sayfa yenilenir
  basla(is) { if (!this.oynadi) { this.oynadi = true; return is() } this.yeniden(); this.cerceve.contentWindow.location.reload(); const no = acilis; this.bekle.then(() => no === acilis && is()) },
  dol(n) { this.de({eventName: 'loadProgress', loadFraction: n}) },
});

EKRANLAR.push(
  {id: 'hud', ad: 'Göstergeler (HUD)', aciklama: 'Harita bölümü siteye özel örnek çizimdir, oyunda gerçek harita durur.', kareler: ['hud'], gruplar: hudDurumlari},
  {id: 'canta', ad: 'Çanta', aciklama: 'Fareyle sürükle, sağ tıkla, çift tıkla. Esc ya da F2 kapatır.', kareler: ['canta', 'arayuz'], etkin: 'canta', gruplar: cantaDurumlari},
  {id: 'kitap', ad: 'Büyü kitabı', aciklama: 'Büyüyü alttaki kemere sürükle ya da yuvaya tıkla. Q ve E takımı değiştirir.', kareler: ['kitap'], gruplar: [
    ['Sayfalar', [...g('kitap', ['ac', 'Kitabı aç'], ['sayfa2', 'İkinci sayfa'], ['azbuyu', 'Az büyülü bölüm'], ['uzunad', 'En uzun ad'], ['arama', 'Arama'], ['bos', 'Sonuç yok']),
      ['kapat', 'Kapat', ({kitap}) => { kitap.git('ac'); sonra(700, () => kitap.kapa()) }]]],
    ['Kemer', [...g('kitap', ['yuva', 'Kemere yerleşmiş büyü'], ['talim', 'Talim açık']),
      ['tak', 'Kemere büyü tak', kitapSec('.spell', k => { k.cerceve.contentDocument.querySelectorAll('[data-pick]')[10].click(); sonra(800, () => k.sec('[data-assign="2"]').click()) })],
      ['takim', 'Öteki takıma geç', kitapSec('[data-set="2"]', (k, b) => b?.click())]]]]},
  {id: 'kiyafet', ad: 'Kıyafet ve görünüm', aciklama: 'Ortadaki siluet karakterin yerini gösterir. Oyunda orada karakterin durur.', figur: true, kareler: ['kiyafet'], gruplar: [
    ['Fotoğraflı kıyafet', g('kiyafet', ['foto', 'Kıyafet'], ['foto-renk', 'Renkler'], ['foto-alt', 'Pantolon'], ['foto-aksesuar', 'Aksesuar'], ['foto-favori', 'Yıldızlılar'], ['foto-favoribos', 'Yıldızlı yok'], ['foto-son', 'Listenin sonu'], ['foto-eksik', 'Fotoğrafı olmayanlar'], ['foto-dukkan', 'Dükkânda, fiyatlı'])],
    ['Yüz ve beden', g('kiyafet', ['yuz', 'Yüz'], ['ilk', 'İlk karakter'], ['ebeveyn', 'Ebeveynler'], ['sac', 'Saç'], ['izler', 'Cilt ve makyaj'], ['dovme', 'Dövme'])],
    ['Kıyafet, sürgülü', g('kiyafet', ['kiyafet', 'Kıyafet'], ['kombin', 'Kombinler'], ['kombinbos', 'Kombin yok'], ['isaretli', 'İşaretliler'], ['kiyafet-gorevli', 'Görevli görünümü'])],
    ['Ücret ve kayıt', g('kiyafet', ['ucretli', 'Ücretli'], ['yoksul', 'Parası yetmiyor'], ['onay', 'Çıkış onayı'], ['kaydediyor', 'Kaydediyor'], ['hata', 'Kaydedilemedi'], ['arama', 'Arama'], ['arabos', 'Sonuç yok'])]]},
  {id: 'hedef', ad: 'Hedef gözü', aciklama: 'Fareyi ortaya getir, tekerlekle seç, tıkla.', kareler: ['hedef'], gruplar: hedefDurumlari},
  {id: 'kayit', ad: 'Karakter ve mektup', aciklama: 'Sağ alttaki kâğıt, karakterin oyunda elinde tuttuğu mektuptur.', figur: true, kareler: ['kayit'], gruplar: [
    ['Karakter seçimi', [
      ['liste', 'İki karakter', ({kayit}) => kayit.ac(2)], ['dolu', 'Yer kalmadı', ({kayit}) => kayit.ac(2, {capacity: 2, canCreate: false})],
      ['oteki', 'Öteki karaktere geç', ({kayit}) => { kayit.ac(2); sonra(1300, () => tusla(kayit, 'ArrowDown')) }],
      ['gir', 'Karakterle gir', ({kayit}) => { kayit.ac(2); sonra(1200, () => kayit.sec('#enter').click()) }]]],
    ['Kabul mektubu', [
      ['yeni', 'Boş mektup', ({kayit}) => kayit.yeni()], ['yaz', 'Mektup dolduruluyor', ({kayit}) => { kayit.yeni(); kayit.yazDoldur() }],
      ['muhur', 'Doldur ve mühürle', ({kayit}) => { kayit.yeni(); kayit.yazDoldur(() => kayit.sec('#create').click()) }]]],
    ['Sorun', [
      ['reddedildi', 'Girişte hata', ({kayit}) => { kayit.ac(2); kayit.sonuc = 'failed'; sonra(1200, () => { kayit.sonuc = 'failed'; kayit.sec('#enter').click() }) }],
      ['hata', 'Bağlantı hatası', ({kayit}) => { kayit.mektup(false); kayit.de({action: 'error', lang: 'tr', data: 'failed (K-123)'}) }]]]]},
  {id: 'yukleme', ad: 'Yükleme ekranı', aciklama: 'Kendi arka planı vardır, gündüz ve gece düğmesi burada görünmez.', kareler: ['yukleme'], gruplar: [
    ['Yükleme', [
      ['doluyor', 'Baştan sona', ({yukleme: y}) => y.basla(() => { for (let i = 1; i <= 24; i++) sonra(i * 260, () => y.dol(i / 24 * .97)); sonra(7000, () => y.de({eventName: 'ddwz_loadscreen:client:sessionReady'})) })],
      ['basta', 'Başlangıç', ({yukleme: y}) => y.basla(() => y.dol(.02))], ['yari', 'Yarısı', ({yukleme: y}) => y.basla(() => y.dol(.52))],
      ['bitti', 'Hazır', ({yukleme: y}) => y.basla(() => y.de({eventName: 'ddwz_loadscreen:client:sessionReady'}))], ['ipucu', 'Sonraki ipucu', ({yukleme: y}) => y.sec('#next').click()]]]]},
  {id: 'masa', ad: 'Yönetim masası', aciklama: 'Örnek oyuncularla çalışır. Düğmeler denenebilir.', kareler: ['masa'], gruplar: [
    ['Oyuncular', g('masa', ['oyuncular', 'Liste'], ['oyuncu', 'Bir oyuncu'], ['form', 'İşlem formu'], ['bos', 'Sonuç yok'], ['nobetdisi', 'Nöbet dışı'])],
    ['Çağrı ve dünya', g('masa', ['cagrilar', 'Çağrılar'], ['cagri', 'Bir çağrı'], ['dunya', 'Dünya'], ['yasaklar', 'Yasaklar'])],
    ['Kayıtlar', g('masa', ['kayitlar', 'İşlem kayıtları'], ['kayit', 'Kayıt listesi'], ['kayitayrinti', 'Ayrıntı'], ['kayitiz', 'Oyuncunun izi'], ['kayitozet', 'Özet'], ['kayitarac', 'Araçlar'], ['kayitbos', 'Kayıt yok'], ['kayityok', 'Kayıt kapalı'])],
    ['Ayarlar', g('masa', ['ayarlar', 'Ayarlar'], ['ayardegisti', 'Değişmiş ayar'], ['ayarhata', 'Hatalı değer'], ['icerik', 'İçerik'], ['icerikduzenle', 'İçerik düzenleme'], ['gecmis', 'Geçmiş'], ['aktar', 'Dışa aktar'])]]});
// Menü sırası
const dizi = ['hud', 'canta', 'kitap', 'kiyafet', 'sohbet', 'hedef', 'menuler', 'kayit', 'yukleme', 'masa'];
EKRANLAR.splice(0, EKRANLAR.length, ...dizi.map(id => EKRANLAR.find(e => e.id === id)));
