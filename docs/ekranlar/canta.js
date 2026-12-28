SURUCU.canta = () => ({
  baslik: 'Çanta', adres: '[ddwz-core]/ddwz_inventory/web/index.html?oyunda=ddwz_inventory', reddet: null,
  esyalar() {
    const r = (slot, name, count = 1, ek = {}) => ({slot, name, count, usable: !!VERI.canta.items[name]?.usable, ...ek});
    this.ben = {id: 'player:1', title: 'Çanta', slots: 58, maxWeight: 30000, rev: 1, rows: [
      r(1, 'ddwz_wand', 1, {serial: 'DW-4821', wood: 'rowan', core: 'moonthread', length: 28}), r(2, 'ddwz_book', 1, {serial: 'DW-1170'}), r(3, 'ddwz_archivekey'), r(4, 'ddwz_lavender', 3), r(5, 'stickynote', 2),
      r(7, 'ddwz_moonleaf', 24), r(8, 'ddwz_sage', 12), r(9, 'ddwz_honeycap', 7), r(10, 'ddwz_springwater', 4), r(11, 'ddwz_vial', 9), r(12, 'ddwz_hearthdust', 15),
      r(13, 'ddwz_broom', 1, {durability: 72}), r(14, 'ddwz_satchel', 1, {container: 'item:canta1', contents: 640}), r(15, 'ddwz_unknown'), r(16, 'ddwz_gift', 1, {sign: 'Mira’dan sevgilerle'}), r(17, 'ddwz_giftwrap', 3),
      r(18, 'butter_beer', 2, {quality: 88}), r(19, 'pumpkin_soup', 1, {quality: 54}), r(20, 'cream_bun', 4, {quality: 9}), r(21, 'chocolate_frog', 3), r(22, 'mint_creams', 5), r(23, 'card_charms_8'), r(24, 'elf_wine'), r(25, 'ddwz_robe_lion'),
      r(27, 'ddwz_textbook', 2), r(28, 'ddwz_sun', 2, {quality: 91}), r(31, 'bandage', 6),
      r(51, 'ddwz_wand', 1, {serial: 'DW-0007', bound: true}), r(52, 'ddwz_robe_eagle'), r(53, 'ddwz_amulet'), r(55, 'ddwz_healing', 6), r(56, 'ddwz_moonwater', 4), r(57, 'ddwz_tonic', 3)].filter(x => VERI.canta.items[x.name])};
    this.sandik = {id: 'chest:okul:1', title: 'Okul dolabı', slots: 30, maxWeight: 60000, rev: 1, rows: [r(1, 'ddwz_healing', 10), r(2, 'ddwz_moonleaf', 40), r(3, 'ddwz_ring'), r(4, 'ddwz_focus', 3), r(6, 'ddwz_robe'), r(7, 'hot_chocolate', 5, {quality: 70}), r(9, 'firstaid', 2), r(10, 'water', 8)].filter(x => VERI.canta.items[x.name])};
    this.kese = {id: 'item:canta1', title: 'Omuz çantası', slots: 10, maxWeight: 5000, rev: 1, rows: [r(1, 'ddwz_vial', 6), r(2, 'sandwich', 1, {quality: 80})].filter(x => VERI.canta.items[x.name])};
    this.yer = {id: 'drop:1', title: 'Yerde', slots: 50, maxWeight: 30000, rev: 1, rows: []};
    this.diger = null;
    for (const c of [this.ben, this.sandik, this.kese, this.yer]) this.tart(c);
  },
  tart(c) { c.weight = c.rows.reduce((n, r) => n + VERI.canta.items[r.name].weight * r.count + (r.contents || 0), 0) },
  bul(id) { return [this.ben, this.diger].find(c => c?.id === id) },
  goz: (c, n) => c.rows.find(r => r.slot === n),
  koy(c, slot, r) { c.rows = c.rows.filter(x => x.slot !== slot); if (r) c.rows.push({...r, slot}); this.tart(c) },
  fark(c, gozler) { c.rev++; this.yolla('diff', {id: c.id, slots: c.slots, weight: c.weight, maxWeight: c.maxWeight, rev: c.rev, rows: gozler.map(n => kopya(this.goz(c, n) || {slot: n}))}) },
  ayni: (a, b) => a && b && ['name', 'quality', 'durability', 'serial', 'contents', 'container', 'sign'].every(k => a[k] === b[k]) && !VERI.canta.items[a.name].single,
  bos(c, r) { const n = [...Array(c.slots).keys()].map(i => i + 1); return n.find(i => this.ayni(this.goz(c, i), r)) || n.find(i => !this.goz(c, i) && !(c === this.ben && VERI.canta.fitted[i])) },
  azalt(c, slot, n) { const r = this.goz(c, slot); this.koy(c, slot, r.count > n ? {...r, count: r.count - n} : null); this.fark(c, [slot]) },
  ac(diger) {
    if (diger !== undefined) this.diger = diger;
    this.acik = true;
    this.yolla('open', {mine: kopya(this.ben), other: this.diger ? kopya(this.diger) : undefined, key: 'F2', keys: VERI.canta.keys, spells: ['Çekim', 'Kalkan', 'İtme', 'Işık'].map((label, i) => ({id: [6, 0, 2, 3][i], key: String(i + 6), label}))});
    if (ekran.id === 'hepsi') { geriCek(true); etkin('canta') }
  },
  kapa() { this.acik = false; this.yolla('close'); if (ekran.id === 'hepsi') { geriCek(false); etkin(null) } },
  kur() { this.esyalar(); this.yolla('setup', VERI.canta) },
  is: {
    move(d) {
      const a = this.bul(d.from), b = this.bul(d.to), r = a && this.goz(a, d.fromSlot);
      if (!r || !b || r.count < d.count) return 'short';
      const hedef = d.toSlot || this.bos(b, r), orada = this.goz(b, hedef);
      if (a !== b && b.weight + VERI.canta.items[r.name].weight * d.count > b.maxWeight) return 'weight';
      if (orada && !this.ayni(orada, r)) { if (d.count !== r.count) return 'invalid'; this.koy(b, hedef, r); this.koy(a, d.fromSlot, orada) }
      else { this.koy(a, d.fromSlot, r.count > d.count ? {...r, count: r.count - d.count} : null); this.koy(b, hedef, {...r, count: d.count + (orada?.count || 0)}) }
      if (a === b) this.fark(a, [d.fromSlot, hedef]); else { this.fark(a, [d.fromSlot]); this.fark(b, [hedef]) }
      if (a === this.yer && !a.rows.length) { this.diger = null; this.ac() }
    },
    drop(d) {
      const r = this.goz(this.ben, d.slot); this.azalt(this.ben, d.slot, d.count);
      const hedef = this.bos(this.yer, r), orada = this.goz(this.yer, hedef);
      this.koy(this.yer, hedef, {...r, count: d.count + (orada?.count || 0)});
      if (this.diger === this.yer) this.fark(this.yer, [hedef]); else if (!this.diger) this.ac(this.yer);
    },
    give(d) { if (!d.wantedSlot) this.azalt(this.ben, d.slot, d.count) },
    use(d) {
      const r = this.goz(this.ben, d.slot), t = VERI.canta.items[r.name];
      if (r.name === 'ddwz_unknown') { this.koy(this.ben, d.slot, {...r, name: 'ddwz_ring', usable: false}); return this.fark(this.ben, [d.slot]) }
      if (r.name === 'ddwz_gift') { this.koy(this.ben, d.slot, {slot: d.slot, name: 'chocolate_frog', count: 3}); return this.fark(this.ben, [d.slot]) }
      if (t.single) return;
      this.yolla('veil', {on: true}); setTimeout(() => { this.azalt(this.ben, d.slot, 1); this.yolla('veil', {on: false}) }, 1200 / hiz);
    },
    wrap(d) { const r = this.goz(this.ben, d.slot); this.koy(this.ben, d.slot, r.count > d.count ? {...r, count: r.count - d.count} : null); const y = this.bos(this.ben, {name: 'ddwz_gift'}); this.koy(this.ben, y, {name: 'ddwz_gift', count: 1, usable: true}); this.fark(this.ben, [d.slot, y]) },
    sign(d) { this.koy(this.ben, d.slot, {...this.goz(this.ben, d.slot), sign: d.text}); this.fark(this.ben, [d.slot]) },
    sort(d) {
      const c = this.bul(d.id), bas = c === this.ben ? 6 : 1, sabit = r => r.slot < bas || c === this.ben && VERI.canta.fitted[r.slot];
      const eski = c.rows.map(r => r.slot), oynar = c.rows.filter(r => !sabit(r)).sort((x, y) => x.name < y.name ? -1 : 1);
      c.rows = [...c.rows.filter(sabit), ...oynar.map((r, i) => ({...r, slot: bas + i}))];
      this.fark(c, [...new Set([...eski, ...c.rows.map(r => r.slot)])]);
    },
  },
  istek(ad, d) {
    if (ad === 'near') return {ok: true, list: [{id: 12, label: 'Oyuncu 12', distance: 1.2}, {id: 31, label: 'Oyuncu 31', distance: 2.1}]};
    if (ad === 'close') this.kapa();
    if (ad === 'book') { this.kapa(); if (kareler.kitap) sonra(250, () => kareler.kitap.ac()) }
    if (ad === 'open') this.ac(d.id === this.kese.id ? this.kese : null);
    if (ad === 'fail') kareler.arayuz?.bildir('error', '', VERI.menu.canta['error_' + d.code] || VERI.menu.canta.error_denied);
    if (ad === 'answer') { this.yolla('endAsk'); if (d.yes) { const n = this.bos(this.ben, {name: 'ddwz_sun'}); this.koy(this.ben, n, {name: 'ddwz_sun', count: 2, quality: 91}); this.fark(this.ben, [n]) } }
    if (ad === 'write') setTimeout(() => this.yolla('sign', {slot: d.slot, text: 'İyi ki doğdun'}), 300);
    if (this.is[ad]) setTimeout(() => {
      const neden = this.reddet || this.is[ad].call(this, d);
      this.reddet = null; this.yolla('done', {failed: !!neden, why: neden || undefined});
    }, 70);
    return {ok: true};
  },
  yuva(yan, no) { return this.sec(`[data-side="${yan}"] .pocket[data-slot="${no}"]`) },
  bastan(diger = null, is) {
    const acik = this.acik;
    if (acik) this.yolla('close');
    this.esyalar();
    sonra(acik ? 260 : 0, () => { this.ac(diger && this[diger]); if (is) sonra(620, is) });
  },
  // Eşyayı gözün önünde bir yuvadan ötekine taşır
  surukle(a, b, birak = true) {
    const w = this.cerceve.contentWindow, orta = n => { const k = n.getBoundingClientRect(); return [k.left + k.width / 2, k.top + k.height / 2] };
    const p = this.yuva(...a), h = this.yuva(...b); if (!p || !h) return;
    const [x, y] = orta(p), [u, v] = orta(h), adim = 26;
    fare(this, p, 'pointerdown');
    for (let i = 1; i <= adim; i++) sonra(i * 24, () => { const t = i / adim, e = t * t * (3 - 2 * t), clientX = x + (u - x) * e, clientY = y + (v - y) * e; (w.document.elementFromPoint(clientX, clientY) || w.document.body).dispatchEvent(new w.PointerEvent('pointermove', {bubbles: true, clientX, clientY, pointerId: 1})) });
    if (birak) sonra(adim * 24 + 160, () => (w.document.elementFromPoint(u, v) || w.document.body).dispatchEvent(new w.PointerEvent('pointerup', {bubbles: true, clientX: u, clientY: v, pointerId: 1, button: 0})));
  },
  menu(no) { fare(this, this.yuva(0, no), 'contextmenu', {button: 2}) },
});
const cantaDurumlari = [
  ['Aç, kapat', [
    ['ac', 'Çantayı aç', ({canta}) => canta.bastan()],
    ['kapat', 'Kapat', ({canta}) => { if (canta.acik) canta.kapa(); else canta.bastan(null, () => canta.kapa()) }],
    ['dolap', 'Dolapla aç', ({canta}) => canta.bastan('sandik')],
    ['kese', 'Omuz çantasının içi', ({canta}) => canta.bastan(null, () => canta.ac(canta.kese))],
  ]],
  ['Taşıma', [
    ['surukle', 'Sürükle, yer değiştir', ({canta}) => canta.bastan(null, () => canta.surukle([0, 7], [0, 9]))],
    ['dolaba', 'Dolaba koy', ({canta}) => canta.bastan('sandik', () => canta.surukle([0, 8], [1, 5]))],
    ['yere', 'Yere bırak', ({canta}) => canta.bastan(null, () => canta.surukle([0, 7], [1, 3]))],
    ['olmaz', 'Oyun izin vermedi', ({canta}) => canta.bastan(null, () => { canta.reddet = 'denied'; canta.surukle([0, 7], [0, 30]) })],
    ['sirala', 'Sırala', ({canta}) => canta.bastan(null, () => { canta.is.sort.call(canta, {id: 'player:1'}); canta.yolla('done', {}) })],
  ]],
  ['Eşya', [
    ['bilgi', 'Bilgi kutusu', ({canta}) => canta.bastan(null, () => fare(canta, canta.yuva(0, 13), 'mouseover'))],
    ['sagtik', 'Sağ tık menüsü', ({canta}) => canta.bastan(null, () => canta.menu(7))],
    ['gizemli', 'Gizemli eşya', ({canta}) => canta.bastan(null, () => canta.menu(15))],
    ['hediye', 'Hediye paketi', ({canta}) => canta.bastan(null, () => canta.menu(16))],
    ['yetmez', 'Şartı tutmayan eşya', ({canta}) => canta.bastan(null, () => { canta.yolla('limits', {list: {ddwz_robe_lion: ['house']}}); fare(canta, canta.yuva(0, 25), 'click') })],
    ['ver', 'Yanındakine ver', ({canta}) => canta.bastan(null, () => { fare(canta, canta.yuva(0, 7), 'click'); tusla(canta, 'KeyG', 'g') })],
    ['teklif', 'Biri eşya veriyor', ({canta}) => canta.bastan(null, () => canta.yolla('ask', {id: 't1', ask: 'invite', ms: 25000, from: 'Oyuncu 12', get: {name: 'ddwz_sun', count: 2, slot: 4, quality: 91}}))],
    ['takas', 'Takas teklifi', ({canta}) => canta.bastan(null, () => canta.yolla('ask', {id: 't2', ask: 'trade', ms: 25000, from: 'Oyuncu 31', get: {name: 'ddwz_ring', count: 1, slot: 2}, give: {name: 'ddwz_moonleaf', count: 5, slot: 7}}))],
  ]],
  ['Çanta kapalıyken', [
    ['geldi', 'Eşya geldi', ({canta}) => { if (canta.acik) canta.kapa(); sonra(300, () => canta.yolla('gained', {name: 'ddwz_moonleaf', count: 3})); sonra(900, () => canta.yolla('gained', {name: 'ddwz_ring', count: 1})) }],
    ['gitti', 'Eşya gitti', ({canta}) => { if (canta.acik) canta.kapa(); sonra(300, () => canta.yolla('gained', {name: 'ddwz_healing', count: -1})) }],
  ]],
];
