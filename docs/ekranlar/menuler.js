// Bildirim, menü, form, ilerleme çubuğu ve çark tek sayfadır. Sürücü oyun tarafının işini yapar.
SURUCU.arayuz = () => ({
  baslik: 'Menüler', adres: '[ddwz-core]/ddwz_ui/web/index.html?oyunda=ddwz_ui', dil: dilDosyasi('[ddwz-core]/ddwz_ui'),
  sira: 0, bilet: 0, is: null, bildirimler: [], ipucu: null,
  async kur() { this.yolla('labels', await this.dil) },
  goster(kind, veri, is = {}) {
    this.is = {kind, veri, is, bilet: ++this.bilet, bas: this.an()};
    this.yolla('view', {revision: ++this.sira, ticket: this.bilet, kind, ...veri});
    if (kind !== 'progress') etkin('arayuz');
  },
  an() { return this.cerceve.contentWindow.performance.now() },
  kapa() { this.is = null; this.yolla('view', {revision: ++this.sira}); etkin(ekran.etkin || (ekran.id === 'menuler' ? 'arayuz' : null)) },
  istek(ad, d) {
    if (ad !== 'action') return {ok: true};
    const j = this.is;
    if (!j || d.ticket !== j.bilet) return {ok: false, error: 'stale'};
    if (d.op === 'mounted') { j.bas = this.an(); return {ok: true, elapsed: 0} }
    if (d.op === 'draft' || d.op === 'select') return {ok: true};
    setTimeout(() => {
      if (this.is !== j) return;
      if (j.is[d.op]) return j.is[d.op](d);
      this.kapa();
    }, 0);
    return {ok: true};
  },
  // Bildirimler
  bildir(type, title, text, ek = {}) {
    const ticket = ++this.bilet, duration = ek.sure || 5000;
    const b = {ticket, type, title, text, duration, remaining: duration, timer: type !== 'working', position: ek.yer, options: {icon: ek.simge}};
    this.bildirimler = [b, ...this.bildirimler].slice(0, 6); this.besle();
    setTimeout(() => { this.bildirimler = this.bildirimler.filter(x => x !== b); this.besle() }, duration / hiz);
  },
  besle() { this.yolla('feedback', {items: this.bildirimler, hint: this.ipucu?.[0], options: this.ipucu?.[1]}) },
  ipucuVer(yazi, secenek) { this.ipucu = yazi ? [yazi, secenek] : null; this.besle() },
  temizle() { this.bildirimler = []; this.ipucu = null; this.besle(); this.kapa() },
  // Satır listesi: [başlık, simge, açıklama, iş, ek]
  menu(title, satirlar, geri, ek = {}) {
    const rows = satirlar.map(([t, icon, description, fn, e], i) => ({index: i + 1, title: t, icon, description, arrow: !!fn, ...e}));
    this.goster('context', {title, rows, back: !!geri, ...ek}, {pick: d => { const s = satirlar[d.index - 1]; s[3] ? s[3]() : this.kapa() }, back: () => geri?.(), cancel: () => this.kapa()});
  },
  cark(title, satirlar, sayfa = 1, geri) {
    const pages = Math.ceil(satirlar.length / 6), rows = satirlar.slice(sayfa * 6 - 6, sayfa * 6).map(([t, icon, , , e], i) => ({index: i + 1, title: t, icon, ...e}));
    this.goster('radial', {title, rows, page: sayfa, pages, back: !!geri}, {page: d => this.cark(title, satirlar, d.index, geri), back: () => geri?.(),
      pick: d => { const s = satirlar[(sayfa - 1) * 6 + d.index - 1]; s[3] ? s[3]() : this.kapa() }, cancel: () => this.kapa()});
  },
  ilerle(title, duration, {kes, bitince, ...ek} = {}) {
    this.goster('progress', {title, duration, elapsed: 0, canCancel: true, key: 'X', ...ek});
    const j = this.is;
    if (kes) return sonra(kes, () => { if (this.is === j) { this.kapa(); this.bildir('warning', 'Yarıda kaldı', title) } });
    sonra(duration + 80, () => { if (this.is === j) { this.kapa(); bitince?.() } });
  },
  beceri(tur = 1, toplam = 3) {
    const tus = 'EQRF'[Math.random() * 4 | 0], start = 120 + Math.random() * 150 | 0, size = 46, duration = 1700;
    this.goster('skill', {key: tus.toLowerCase(), start, size, duration, index: tur, count: toplam}, {hit: d => {
      const aci = (this.an() - this.is.bas) / duration * 360, tam = aci >= start - 6 && aci <= start + size + 6 && d.key === tus.toLowerCase();
      if (tam && tur < toplam) return this.beceri(tur + 1, toplam);
      this.kapa(); tam ? this.bildir('success', 'Başardın', 'Üç vuruş da yerini buldu.') : this.bildir('error', 'Kaçırdın', 'İğne parlak yere gelince bas.');
    }});
    const j = this.is; sonra(duration + 60, () => { if (this.is === j) { this.kapa(); this.bildir('error', 'Kaçırdın', 'İğne parlak yere gelince bas.') } });
  },
  form(title, fields, options) { this.goster('input', {title, fields, options}, {submit: () => { this.kapa(); this.bildir('success', 'Kaydedildi', title) }, cancel: () => this.kapa()}) },
  onay(title, text, options) { this.goster('confirm', {title, text, options}, {submit: () => { this.kapa(); this.bildir('success', 'Onayladın', title) }, cancel: () => this.kapa()}) },
  // Klavye menüsü: ok tuşları değeri değiştirir
  klavye(satirlar, selected = 1) {
    this.goster('menu', {title: 'Süpürge ayarı', rows: satirlar.map(s => ({title: s.title, icon: s.icon, description: s.description, checked: s.checked, ...(s.values ? {value: s.values[s.at], at: s.at + 1, count: s.values.length} : {})})), selected}, {
      pick: d => { const s = satirlar[d.index - 1]; if (s.checked === undefined) return this.kapa(); s.checked = !s.checked; this.klavye(satirlar, d.index) },
      left: d => this.cevir(satirlar, d.index, -1), right: d => this.cevir(satirlar, d.index, 1), cancel: () => this.kapa()});
  },
  cevir(satirlar, no, yon) { const s = satirlar[no - 1]; if (s.values) s.at = (s.at + yon + s.values.length) % s.values.length; this.klavye(satirlar, no) },
});

const M = () => VERI.menu, doldur = (metin, ...d) => d.reduce((m, v) => m.replace(/%(?:\.\d)?[sdf]/, v), metin).replace(/%%/g, '%');
const talimMenusu = a => {
  const t = M().talim, ac = a.talim ||= {mana: true, cooldown: true, mirror: false}, kok = () => talimMenusu(a), oldu = () => a.kapa();
  const cevir = ad => () => { ac[ad] = !ac[ad]; kok() }, hal = ad => doldur(t[ad], ac[ad] ? t.on : t.off);
  const buyuler = () => a.menu(t.cast_now, ['Çekim', 'Kalkan', 'İtme', 'Işık', 'Usulca İndir', 'Toz Al', 'Köz Yak', 'Sargı', 'Sığınak', 'Ayna Perdesi', 'Kabuk Zırhı', 'Gümüş Yuva', 'Işık Köprüsü'].map((ad, i) => [i + ' · ' + ad, 'wand-sparkles', '', oldu]), kok);
  a.menu(t.title, [
    [t.belt, 'hand', t.belt_text, buyuler], [t.cast_now, 'wand-sparkles', t.cast_now_text, buyuler],
    [t.dummies, 'users', t.dummies_text, () => a.menu(t.dummies, ['marks', 'moving', 'attack', 'shield', 'crowd'].map((g, i) => [t['group_' + g], i ? 'user' : 'check', t['group_' + g + '_text'], oldu]), kok)],
    [t.trial, 'list-check', t.trial_text, () => a.menu(t.trial, ['duel', 'field', 'expedition', 'theatre', 'all'].map(p => [t['part_' + p], 'list-check', t['part_' + p + '_text'], oldu]), kok)],
    [hal('mana'), 'droplet', t.mana_text, cevir('mana')], [hal('cooldown'), 'clock', t.cooldown_text, cevir('cooldown')], [hal('mirror'), 'eye', t.mirror_text, cevir('mirror')], [t.leave, 'door-open', t.leave_text, oldu]]);
};
const albumMenusu = a => {
  const t = M().album, setler = [['charms', 5], ['wards', 3], ['duel', 8], ['wonders', 0]], kok = () => albumMenusu(a);
  const nadir = ['common', 'common', 'common', 'common', 'rare', 'rare', 'epic', 'legendary'], yapisan = a.yapisan ||= new Set();
  const set = (id, n) => a.menu(t['set.' + id], [...Array(8).keys()].map(i => {
    const ad = id === 'charms' ? (t['card_charms_' + (i + 1)] || '').replace(/^Kart: /, '') : t['set.' + id] + ' ' + (i + 1), r = t['rarity_' + nadir[i]] || '', anahtar = id + i;
    if (i < n || yapisan.has(anahtar)) return [i + 1 + ' · ' + ad, 'circle-check', r, () => set(id, n)];
    if (i === n) return [i + 1 + ' · ' + ad, 'plus', r + ' · ' + t.stick, () => { yapisan.add(anahtar); a.bildir('success', '', t.stuck); set(id, n) }];
    return [i + 1 + ' · ' + ad, 'circle-question', r + ' · ' + t.missing_card, null, {disabled: true}];
  }), kok);
  a.menu(t.album, [...setler.map(([id, n]) => [t['set.' + id], 'book-open', doldur(t.progress, n, 8), () => set(id, n), {progress: n * 100 / 8}]), [t.prize_all, 'lock', doldur(t.progress, 16, 32), kok]]);
};
const dukkanMenusu = a => {
  const t = M().dukkan, sepet = a.sepet ||= {}, kok = () => dukkanMenusu(a), mal = [['Şifa iksiri', 'flask', 2, 14], ['Adaçayı', 'leaf', 1, 60], ['Ay suyu', 'droplet', 3, 9], ['Büyü sanatı ders kitabı', 'book', 6, 4], ['Yapışkan not', 'scroll', 1, 0]];
  const para = n => doldur(t.coins, n, 5, 0), toplam = () => mal.reduce((n, m) => n + (sepet[m[0]] || 0) * m[2], 0), cesit = () => Object.values(sepet).filter(Boolean).length;
  a.menu(t['desk.eczane'], [
    [cesit() ? doldur(t.cart, cesit(), para(toplam())) : t.basket, 'basket-shopping', cesit() ? t.buy : t.empty, () => cesit() ? a.goster('confirm', {title: t.basket, text: doldur(t.pay, para(toplam()))}, {submit: () => { a.sepet = null; a.kapa(); a.bildir('success', t['desk.eczane'], t.bought) }, cancel: kok}) : kok()],
    ...mal.map(([ad, simge, fiyat, stok]) => [ad, simge, stok ? doldur(t.stock, para(fiyat), stok) + (sepet[ad] ? doldur(t.selected, sepet[ad]) : '') : t.out, stok ? () => a.goster('input', {title: ad, fields: [{type: 'number', label: t.quantity, description: doldur(t.capacity, stok, para(fiyat)), default: String(sepet[ad] || 1), min: 0, max: stok, step: 1, required: true}]}, {submit: d => { sepet[ad] = Math.min(stok, +d.values[0] || 0); kok() }, cancel: kok}) : null, {disabled: !stok}])]);
};
const eylemCarki = a => {
  const t = M().eylem, kok = () => eylemCarki(a), bitti = () => a.kapa();
  a.cark(t.actions, [
    [t.book, 'book-open', '', () => { a.kapa(); kareler.kitap?.ac() }], [t.quick, 'wand-magic-sparkles', '', () => a.cark(t.quick, [[t.belt, 'grip', '', bitti], [t.hud, 'compass', '', bitti], [t.study, 'wand-sparkles', '', bitti], [t.hud_settings, 'gear', '', bitti]], 1, kok)],
    [t.bag, 'bag-shopping', '', () => { a.kapa(); kareler.canta?.ac(null) }], [t.map, 'map', '', bitti],
    [t.profile, 'user', '', () => a.menu('Mira Castellane', [[t.eagle, 'shield-halved', t.house], [doldur(t.year, 3), 'graduation-cap', doldur(t.number, 'DW-0241')], [t.food, 'utensils', '', null, {progress: 74}], [t.water, 'droplet', '', null, {progress: 62}]], kok)],
    [t.tasks, 'scroll', '', bitti], [t.clothing, 'shirt', '', bitti]]);
};
const alan = (type, label, ek = {}) => ({type, label, default: '', ...ek}), secenek = (...l) => l.map(label => ({label}));
const menuDurumlari = [
  ['Bildirim', [
    ['bilgi', 'Bilgi', ({arayuz: a}) => a.bildir('info', 'Ders başlıyor', 'İksir dersi beş dakika sonra alt katta.')],
    ['basari', 'Başarı', ({arayuz: a}) => a.bildir('success', 'Görev tamam', 'Ay yapraklarını teslim ettin.')],
    ['uyari', 'Uyarı', ({arayuz: a}) => a.bildir('warning', 'Çantan dolmak üzere', '27,4 / 30 kilo.')],
    ['hata', 'Hata', ({arayuz: a}) => a.bildir('error', 'Olmadı', 'Bu büyü için asan elinde olmalı.')],
    ['bekle', 'Sürüyor', ({arayuz: a}) => a.bildir('working', 'Mektup gönderiliyor', 'Baykuş yola çıktı.')],
    ['yigin', 'Art arda dört bildirim', ({arayuz: a}) => [['info', 'Yeni mektup', 'Baykuşhanede seni bekliyor.'], ['success', '15 puan', 'Kartal Hanesi kazandı.'], ['warning', 'Hava bozuyor', 'Süpürgeyle uçarken dikkat et.'], ['error', 'Kapı kilitli', 'Açmak için anahtar gerekiyor.']].forEach((b, i) => sonra(i * 500, () => a.bildir(...b)))],
    ['ipucu', 'Tuş ipucu', ({arayuz: a}) => { a.kapa(); a.ipucuVer('[E] Kapıyı aç') }],
    ['ipucusil', 'İpucu gitti', ({arayuz: a}) => a.ipucuVer(null)],
    ['temiz', 'Hepsini temizle', ({arayuz: a}) => a.temizle()],
  ]],
  ['Menü', [
    ['talim', 'Talim paneli', ({arayuz: a}) => talimMenusu(a)],
    ['album', 'Kart albümü', ({arayuz: a}) => { a.yapisan = null; albumMenusu(a) }],
    ['dukkan', 'Dükkân', ({arayuz: a}) => { a.sepet = null; dukkanMenusu(a) }],
    ['klavye', 'Klavyeyle ayar menüsü', ({arayuz: a}) => a.klavye([{title: 'Hız', icon: 'wind', description: 'Sağ ve sol okla değiştir.', values: ['Yavaş', 'Orta', 'Hızlı'], at: 1}, {title: 'Işık', icon: 'sun', description: 'Süpürgenin ucundaki ışık.', checked: true}, {title: 'İz rengi', icon: 'palette', description: 'Arkanda bıraktığın iz.', values: ['Altın', 'Gümüş', 'Mavi'], at: 0}, {title: 'Kaydet', icon: 'check', description: 'Ayarları süpürgeye işle.'}])],
  ]],
  ['Çark', [
    ['cark', 'Eylem çarkı', ({arayuz: a}) => eylemCarki(a)],
    ['cark4', 'Dört seçenekli çark', ({arayuz: a}) => a.cark('Baykuş', [['Mektup yaz', 'envelope'], ['Paket gönder', 'box'], ['Besle', 'wheat', '', null, {icon: 'leaf'}], ['Uçur', 'dove']])],
  ]],
  ['Form ve onay', [
    ['form', 'Kısa form', ({arayuz: a}) => a.form('Mektup yaz', [alan('input', 'Kime', {placeholder: 'Ad soyad', required: true, icon: 'user'}), alan('textarea', 'Mektup', {lines: 4, maxLines: 8, autosize: true, required: true}), alan('checkbox', 'Mühürle', {default: '1'})])],
    ['uzunform', 'Bütün alan türleri', ({arayuz: a}) => a.form('Kulüp kaydı', [
      alan('input', 'Kulüp adı', {default: 'Gözlemevi Kulübü', description: 'Kapıda ve listede görünür.', required: true}), alan('number', 'En çok üye', {default: '24', min: 2, max: 60, step: 1}), alan('slider', 'Aidat', {default: '5', min: 0, max: 20, step: 1}),
      alan('select', 'Bina', {options: secenek('Aslan Hanesi', 'Yılan Hanesi', 'Kartal Hanesi', 'Porsuk Hanesi'), default: '3', clearable: true}), alan('multi-select', 'Toplanma günleri', {options: secenek('Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'), default: '1,3', searchable: true}),
      alan('date', 'Kuruluş', {default: '2026-12-28'}), alan('date-range', 'Kayıt dönemi', {default: '2026-12-28|2027-01-15'}), alan('time', 'Saat', {default: '18:30'}), alan('color', 'Flama rengi', {default: '#efc889'}), alan('input', 'Parola', {password: true, default: 'gizli'}), alan('checkbox', 'Herkese açık', {default: '1'})])],
    ['onay', 'Onay', ({arayuz: a}) => a.onay('Kulüpten ayrıl', 'Gözlemevi Kulübü’nden ayrılırsan yeniden davet edilmen gerekir.', {centered: true})],
  ]],
  ['İlerleme', [
    ['cubuk', 'Çubuk', ({arayuz: a}) => a.ilerle('Kapı kilidi açılıyor', 5000, {bitince: () => a.bildir('success', 'Açıldı', 'Kapı artık kilitli değil.')})],
    ['halka', 'Halka', ({arayuz: a}) => a.ilerle('İksir karıştırılıyor', 6000, {circle: true})],
    ['kesildi', 'Yarıda kesildi', ({arayuz: a}) => a.ilerle('Bitki toplanıyor', 5000, {kes: 2200})],
    ['beceri', 'Beceri sınaması', ({arayuz: a}) => a.beceri()],
  ]],
];
EKRANLAR.push({id: 'menuler', ad: 'Menü ve bildirim', aciklama: 'Bildirim, menü, çark, form, onay, ilerleme ve beceri sınaması.', kareler: ['arayuz'], gruplar: menuDurumlari});
