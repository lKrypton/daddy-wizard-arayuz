SURUCU.hud = () => ({
  ayarAcik: false, kusakGizli: false, baslik: 'Göstergeler', adres: '[ddwz-ui]/ddwz_hud/web/index.html',
  gun: null, dil: dilDosyasi('[ddwz-ui]/ddwz_hud'),
  istek() { return {ok: true} },
  // Bir andaki bütün bilgiler. Her durum bundan başlar.
  temiz() {
    const resim = (no, count) => ({image: KIT + 'assets/object-' + no + '.webp', count});
    return {
      vitals: {hp: 86, armour: 40, zone: false, radar: true, talking: false, clock: this.saat(), vehicle: false, speed: false, height: false, breath: false, waypoint: false, toward: false, sprint: 100, down: false},
      needs: {hunger: 74, thirst: 62, energy: 71}, para: {galleon: 42, sickle: 8, knut: 17},
      world: {place: 'Nehir Kapısı', region: false, weather: this.hava(), night: geceMi(), season: zor === 'kar' ? 'winter' : 'autumn'},
      buyu: {mana: 68, regenIn: 0, practice: false, slots: ['Çekim', 'Kalkan', 'İtme', 'Işık'].map((label, i) => ({id: [6, 0, 2, 3][i], key: String(i + 6), cost: [6, 18, 20, 8][i], label, left: 0}))},
      list: [resim(5, 1), resim(7, 1), resim(9, 1), resim(17, 3), resim(19, 2)], potions: [6, 4, 3, 2].map((n, i) => resim(i, n)),
    };
  },
  saat: () => zor === 'karanlik' ? '19:20' : zor ? '11:35' : {gunduz: '13:42', aksam: '18:25', gece: '22:08'}[vakit],
  hava: () => ({kar: 'SNOW', sis: 'FOGGY', parlak: 'EXTRASUNNY'}[zor] || (vakit === 'gece' ? 'CLEAR' : 'CLOUDS')),
  async kur() {
    const labels = await this.dil;
    this.de({action: 'init', labels, language: 'tr'});
    this.de({action: 'view', own: false, saved: false, view: {style: hatirla('hud-stil') || 'dial'}, layout: '', styles: {}, allow: {}});
    this.normal(); this.de({action: 'show', visible: true});
  },
  normal() {
    const g = this.gun = this.temiz();
    this.de({action: 'player', data: {name: 'Mira Castellane', role: 'Bitki Bilimi Profesörü', rank: 'Kıdemli', house: 'eagle', duty: true, ident: 24, online: 63}});
    this.de({action: 'money', data: {...g.para}}); this.de({action: 'bank', data: {galleon: 1280, sickle: 3, knut: 0}});
    this.de({action: 'world', data: g.world}); this.can(); this.de({action: 'needs', ...g.needs});
    this.de({action: 'voice', level: 2, range: 8}); this.de({action: 'compass', deg: 22}); this.de({action: 'keys', keys: ['Tab', 'B', 'Z', 'F1']});
    this.de({action: 'items', list: g.list, potions: g.potions}); this.buyu(); this.de({action: 'effects', data: []}); this.de({action: 'lesson', data: false});
    this.de({action: 'cinema', on: false}); this.de({action: 'show', visible: true});
  },
  can(ek) { Object.assign(this.gun.vitals, ek); this.de({action: 'vitals', data: {...this.gun.vitals}}) },
  ihtiyac(ek) { Object.assign(this.gun.needs, ek); this.de({action: 'needs', ...this.gun.needs}) },
  buyu(ek) { Object.assign(this.gun.buyu, ek); this.de({action: 'spells', data: kopya(this.gun.buyu)}) },
  dunya(ek) { Object.assign(this.gun.world, ek); this.de({action: 'world', data: {...this.gun.world}}) },
  para(kunt) {
    const p = this.gun.para, t = Math.max(0, p.galleon * 493 + p.sickle * 29 + p.knut + kunt);
    this.gun.para = {galleon: t / 493 | 0, sickle: t % 493 / 29 | 0, knut: t % 29};
    this.de({action: 'money', data: {...this.gun.para, delta: kunt}});
  },
  // Aynı düğmeye art arda basılınca can tükenirse önce doldurulur
  vur(n) { if (this.gun.vitals.hp - n < 1) { this.can({hp: 100, down: false}); return sonra(700, () => this.can({hp: 100 - n})) } this.can({hp: this.gun.vitals.hp - n}) },
  at(i) {
    const s = this.gun.buyu.slots[i];
    if (this.gun.buyu.mana < s.cost) this.gun.buyu.mana = 100;
    this.gun.buyu.slots.forEach((x, j) => x.left = j === i ? 6000 : 0);
    this.buyu({mana: this.gun.buyu.mana - s.cost, regenIn: 1500, regenMs: 220});
  },
  stil(ad) { hatirla('hud-stil', ad); this.de({action: 'set', key: 'style', value: ad}) },
  kusak() { this.kusakGizli = !this.kusakGizli; this.de({action: 'belt'}) },
  ayar(on) { if (this.ayarAcik === on) return; this.ayarAcik = on; this.de({action: 'panel', open: on}); if (EKRANLAR.length && ekran.id === 'hepsi') etkin(on ? 'hud' : null) },
  zemin() { if (this.gun) { this.can({clock: this.saat()}); this.dunya({night: geceMi(), weather: this.hava(), season: zor === 'kar' ? 'winter' : 'autumn'}) } },
});
// Can grubundan sonra başka bir duruma geçilince karakter ayağa kalkar
const ayakta = is => k => { if (!k.hud.gun) k.hud.normal(); const v = k.hud.gun.vitals; if (v.down || v.hp < 20) k.hud.can({hp: 86, down: false}); is(k) };
const ayarsiz = is => k => { k.hud.ayar(false); if (k.hud.kusakGizli && is !== kusakDugmesi) k.hud.kusak(); is(k) };
const hudDurumlari = [
  ['Can', [
    ['normal', 'Normal', ({hud}) => { hud.ayar(false); hud.normal() }],
    ['darbe', 'Hafif darbe', ({hud}) => hud.vur(8)],
    ['agirdarbe', 'Ağır darbe', ({hud}) => hud.vur(32)],
    ['olum', 'Can çok az', ({hud}) => { hud.can({hp: 60}); sonra(500, () => hud.can({hp: 12})) }],
    ['iyiles', 'İyileş', ({hud}) => { hud.can({hp: 34, down: false}); sonra(700, () => hud.can({hp: 92})) }],
    ['zirh', 'Kalkan geldi', ({hud}) => { hud.can({armour: 0}); sonra(700, () => hud.can({armour: 80})) }],
    ['zirhkir', 'Kalkan kırıldı', ({hud}) => { hud.can({armour: 45}); sonra(700, () => hud.can({armour: 0})) }],
    ['aclik', 'Aç ve susuz', ({hud}) => { hud.ihtiyac({hunger: 60, thirst: 55}); sonra(600, () => hud.ihtiyac({hunger: 21, thirst: 16, energy: 18})) }],
    ['doydu', 'Yedi, içti', ({hud}) => { hud.ihtiyac({hunger: 25, thirst: 20}); sonra(700, () => hud.ihtiyac({hunger: 88, thirst: 93, energy: 80})) }],
    ['baygin', 'Yere düştü', ({hud}) => { hud.can({hp: 40}); sonra(500, () => hud.can({hp: 3, down: true})) }],
  ]],
  ['Büyü', [
    ['buyuat', 'Büyü at', ({hud}) => hud.at(0)],
    ['kalkan', 'Kalkan büyüsü', ({hud}) => hud.at(1)],
    ['manabitti', 'Mana bitti', ({hud}) => hud.buyu({mana: 3, regenIn: 0})],
    ['manadolu', 'Mana doluyor', ({hud}) => hud.buyu({mana: 10, regenIn: 200, regenMs: 60})],
    ['kemer', 'Kemer değişti', ({hud}) => { const s = hud.gun.buyu.slots; s.forEach(x => x.id = {6: 1, 0: 4, 2: 5, 3: 8, 1: 6, 4: 0, 5: 2, 8: 3}[x.id]); hud.buyu() }],
    ['talim', 'Talim görevi', ({hud}) => { hud.buyu({practice: {step: 2, total: 5, label: 'Çekim'}}); sonra(2600, () => hud.buyu({practice: {step: 3, total: 5, label: 'Kalkan'}})) }],
    ['etki', 'Etkiler geldi', ({hud}) => hud.de({action: 'effects', data: [{label: 'Çeviklik', kind: 'good', stacks: 2, left: 81000, total: 90000}, {label: 'Kök Zehri', kind: 'bad', left: 9000, total: 9000}, {label: 'Gece Görüşü', kind: 'good', left: 41500, total: 60000}]})],
    ['etkisiz', 'Etkiler bitti', ({hud}) => hud.de({action: 'effects', data: []})],
  ]],
  ['Para ve eşya', [
    ['paraal', 'Para geldi', ({hud}) => hud.para(1047)],
    ['paraver', 'Para gitti', ({hud}) => hud.para(-551)],
    ['iksir', 'İksir içti', ({hud}) => { const p = hud.gun.potions[0]; p.count = p.count > 1 ? p.count - 1 : 6; hud.de({action: 'items', list: hud.gun.list, potions: kopya(hud.gun.potions)}) }],
    ['kusakgizle', 'Kuşağı gizle, göster', ({hud}) => hud.kusak()],
  ]],
  ['Dünya', [
    ['bolge', 'Bölge değişti', ({hud}) => hud.dunya({place: hud.gun.world.place === 'Nehir Kapısı' ? 'Karanlık Orman' : 'Nehir Kapısı'})],
    ['gunes', 'Güneş', ({hud}) => hud.dunya({weather: 'EXTRASUNNY'})],
    ['yagmur', 'Yağmur', ({hud}) => hud.dunya({weather: 'RAIN'})],
    ['firtina', 'Fırtına', ({hud}) => hud.dunya({weather: 'THUNDER'})],
    ['karyagdi', 'Kar', ({hud}) => hud.dunya({weather: 'SNOW', season: 'winter'})],
    ['sisli', 'Sis', ({hud}) => hud.dunya({weather: 'FOGGY'})],
    ['pusula', 'Etrafına bak', ({hud}) => { [70, 130, 205, 290, 340, 22].forEach((deg, i) => sonra(i * 420, () => hud.de({action: 'compass', deg}))) }],
    ['hedef', 'Hedef işareti', ({hud}) => { let n = 740; hud.can({waypoint: n, toward: 48}); for (let i = 1; i < 9; i++) sonra(i * 500, () => hud.can({waypoint: n -= 60, toward: 48 - i * 3})) }],
  ]],
  ['Hareket ve ses', [
    ['ucus', 'Süpürgeyle uç', ({hud}) => { [[20, 4], [48, 22], [74, 60], [86, 123], [91, 140]].forEach(([speed, height], i) => sonra(i * 600, () => hud.can({vehicle: true, speed, height}))) }],
    ['inis', 'İndi', ({hud}) => hud.can({vehicle: false, speed: false, height: false})],
    ['kosu', 'Koşuyor', ({hud}) => { [80, 62, 44, 26, 14, 30, 60, 100].forEach((sprint, i) => sonra(i * 550, () => hud.can({sprint}))) }],
    ['dalis', 'Suyun altında', ({hud}) => { [20, 16, 12, 8, 4, 2].forEach((breath, i) => sonra(i * 700, () => hud.can({breath}))); sonra(5200, () => hud.can({breath: false})) }],
    ['konus', 'Konuşuyor', ({hud}) => { hud.can({talking: true}); sonra(2600, () => hud.can({talking: false})) }],
    ['ses', 'Ses mesafesi', ({hud}) => { [[1, 3], [3, 15], [2, 8]].forEach(([level, range], i) => sonra(i * 800, () => hud.de({action: 'voice', level, range}))) }],
  ]],
  ['Ekrana gelenler', [
    ['ders', 'Ders kartı', ({hud}) => hud.de({action: 'lesson', data: {kind: 'alchemy', title: 'İksir Dersi: Berrak Karışım', body: 'Ay yaprağını kazana atmadan önce suyun durulmasını bekle. Hangi sıra doğru?', options: ['1  Yaprak, su, toz', '2  Su, yaprak, toz', '3  Toz, su, yaprak'], ttl: 20000}})],
    ['karisim', 'Karışım ölçüsü', ({hud}) => { [20, 45, 64, 88].forEach((value, i) => sonra(i * 600, () => hud.de({action: 'extra', data: {id: 'potion', label: 'Karışım', value, share: value, icon: 'potion'}}))); sonra(4500, () => hud.de({action: 'extra', data: {id: 'potion', gone: true}})) }],
    ['sinema', 'Sinema çubukları', ({hud}) => { hud.de({action: 'cinema', on: true}); sonra(2600, () => hud.de({action: 'cinema', on: false})) }],
    ['gizle', 'Gizlenip geri gelsin', ({hud}) => { hud.de({action: 'show', visible: false}); sonra(4400, () => hud.de({action: 'show', visible: true})) }],
  ]],
  ['Görünüş', [
    ['kadran', 'Kadran', ({hud}) => hud.stil('dial')],
    ['firca', 'Fırça', ({hud}) => hud.stil('brush')],
    ['sise', 'Şişe', ({hud}) => hud.stil('flask')],
    ['yildiz', 'Yıldızlar', ({hud}) => hud.stil('stars')],
    ['ayar', 'Ayar ekranı', ({hud}) => hud.ayar(true)],
    ['ayarkapa', 'Ayarı kapat', ({hud}) => hud.ayar(false)],
  ]],
];
for (const [i, [, liste]] of hudDurumlari.entries()) if (i) for (const d of liste) d[2] = ayakta(d[2]);
const kusakDugmesi = hudDurumlari.flatMap(g => g[1]).find(d => d[0] === 'kusakgizle')[2];
for (const [, liste] of hudDurumlari.slice(0, 6)) for (const d of liste) d[2] = ayarsiz(d[2]);
