SURUCU.sohbet = () => ({
  baslik: 'Sohbet', adres: '[ddwz-ui]/ddwz_chat/web/index.html?oyunda=ddwz_chat', dil: dilDosyasi('[ddwz-ui]/ddwz_chat'),
  kanallar: [['near', 'Yakın'], ['ooc', 'OOC'], ['house', 'Hane'], ['role', 'Kurum'], ['staff', 'Yönetim']],
  komutlar: [
    ['/me', 'Eylem', [['hareket', 'Karakterin ne yapıyor?']]], ['/do', 'Sahne', [['ortam', 'Çevrede neler oluyor?']]],
    ['/sustur', 'Oyuncuyu sustur', [['oyuncu', 'Oyuncu numarası'], ['dakika', 'Susturma süresi (dakika)'], ['gerekçe', 'Susturma gerekçesi']]],
    ['/susturmakaldir', 'Susturmayı kaldır', [['oyuncu', 'Oyuncu numarası']]], ['/temizle', 'Kendi sohbetini temizle', []], ['/talim', 'Talim alanına girer ya da çıkar', []], ['/esyases', 'Eşya seslerinin yüksekliği', [['oran', '0 ile 100 arası']]]],
  gecmis: [
    {channel: 'announce', text: 'Gözlemevi bu gece açık.'}, {channel: 'near', name: 'Mira Castellane', text: 'Kuleye çıkan var mı?'}, {channel: 'me', name: 'Eren', text: 'cebindeki pusulayı çıkarır.'},
    {channel: 'scene', name: 'Lâl', text: 'Çan sesi avluda yankılanır.'}, {channel: 'house', name: 'Nehir', text: 'Kuzey merdivenindeyiz.'}, {channel: 'ooc', name: 'Emir', src: 18, text: 'İki dakikaya geliyorum.'},
    {channel: 'role', name: 'Selin', text: 'Defterlerinizi unutmayın.'}, {channel: 'near', src: 31, text: 'Ben de sizinle gelebilir miyim?'}],
  async kur() {
    this.yolla('setup', {language: 'tr', labels: await this.dil, limit: 200, view: {size: 100, shade: 20, stamps: true, mode: 'auto'}});
    this.yolla('channels', this.kanallar.map(([id, label]) => ({id, label})));
    this.yolla('suggest', this.komutlar.map(([name, help, p]) => ({name, help, params: p.map(([name, help]) => ({name, help}))})));
  },
  istek(ad, d) {
    if (ad === 'cancel' || ad === 'send') { this.acik = false; if (ekran.id === 'hepsi') etkin(null) }
    if (ad !== 'send' || !d.text?.trim()) return {ok: true};
    const yazi = d.text.trim(), [, komut, kalan] = /^(\/\S+)\s*(.*)$/.exec(yazi) || [];
    if (komut === '/temizle') this.yolla('clear');
    else if (komut === '/me' || komut === '/do') this.satir({channel: komut === '/me' ? 'me' : 'scene', name: 'Sen', text: kalan || '...'});
    else if (komut) this.satir({channel: 'system', text: komut + ' komutu gönderildi.'});
    else this.satir({channel: !d.channel || d.channel === 'all' ? 'near' : d.channel, name: 'Sen', text: yazi});
    return {ok: true};
  },
  satir(s) { this.yolla('line', s) },
  ac() { this.acik = true; this.yolla('open'); etkin('sohbet') },
  ort(on) { this.yolla('cover', on) },
  kapa() { this.ort(false); this.yolla('close'); this.acik = false; if (ekran.id === 'hepsi') etkin(null) },
  bastan(ac = true) { this.kapa(); this.yolla('clear'); this.gecmis.forEach(s => this.satir(s)); if (ac) sonra(120, () => this.ac()) },
  yaz(metin) {
    const kutu = this.sec('#text'), w = this.cerceve.contentWindow;
    kutu.focus(); kutu.value = '';
    [...metin].forEach((_, i) => sonra(90 * (i + 1), () => { kutu.value = metin.slice(0, i + 1); kutu.dispatchEvent(new w.Event('input', {bubbles: true})); kutu.setSelectionRange(i + 1, i + 1) }));
  },
});
const sohbetDurumlari = [
  ['Kutu', [
    ['ac', 'Aç ve yaz', ({sohbet}) => sohbet.bastan()],
    ['kapali', 'Kapalı', ({sohbet}) => sohbet.bastan(false)],
    ['bos', 'Hiç mesaj yok', ({sohbet}) => { sohbet.kapa(); sohbet.yolla('clear'); sonra(120, () => sohbet.ac()) }],
    ['ayar', 'Görünüm ayarı', ({sohbet}) => { sohbet.bastan(); sonra(400, () => sohbet.sec('#gear').click()) }],
    ['ortu', 'Ekran örtülüyken', ({sohbet}) => { sohbet.bastan(false); sohbet.ort(true); sonra(3000, () => sohbet.ort(false)) }],
  ]],
  ['Mesajlar', [
    ['akis', 'Mesaj akışı', ({sohbet}) => { sohbet.kapa(); sohbet.yolla('clear'); sohbet.gecmis.forEach((s, i) => sonra(i * 850, () => sohbet.satir(s))) }],
    ['uzun', 'Uzun mesaj', ({sohbet}) => { sohbet.bastan(); sonra(300, () => sohbet.satir({channel: 'near', name: 'İlke Güneş Şahinoğulları', text: 'Gökyüzü haritasını, iki şişe ay suyunu ve kütüphaneden aldığım kitabı da getireceğim; '.repeat(3) + 'kapıda bekleyin.'})) }],
    ['okunmadi', 'Okunmamış sekmeler', ({sohbet}) => { sohbet.bastan(); sonra(400, () => { sohbet.cerceve.contentDocument.querySelectorAll('#tabs button')[1]?.click(); sohbet.satir({channel: 'staff', name: 'Ayça', text: 'Ders çizelgesi güncellendi.'}); sohbet.satir({channel: 'house', name: 'Nehir', text: 'Seni bekliyoruz.'}) }) }],
    ['sekme', 'Sekmeleri gez', ({sohbet}) => { sohbet.bastan(); for (let i = 1; i < 7; i++) sonra(300 + i * 800, () => sohbet.cerceve.contentDocument.querySelectorAll('#tabs button')[i % 6]?.click()) }],
    ['duyuru', 'Duyuru', ({sohbet}) => { sohbet.kapa(); sohbet.satir({channel: 'announce', text: 'Bu akşam büyük salonda toplanıyoruz.'}) }],
  ]],
  ['Komutlar', [
    ['komut', 'Komut önerileri', ({sohbet}) => { sohbet.bastan(); sonra(400, () => sohbet.yaz('/')) }],
    ['ara', 'Komut yazılırken', ({sohbet}) => { sohbet.bastan(); sonra(400, () => sohbet.yaz('/sus')) }],
    ['bilgi', 'Komut bilgisi', ({sohbet}) => { sohbet.bastan(); sonra(400, () => sohbet.yaz('/sustur 31 ')) }],
  ]],
];
EKRANLAR.push({id: 'sohbet', ad: 'Sohbet', aciklama: 'Yazıp Enter’a basabilirsin. Esc kapatır.', kareler: ['sohbet'], gruplar: sohbetDurumlari});
