// Oyundaki gibi bütün ekranlar aynı anda, üst üste.
const sakin = k => { if (k.canta.acik) k.canta.kapa(); k.kitap.kapa(); k.hedef.kapa(); k.arayuz.temizle(); k.hud.ayar(false); k.hud.normal(); geriCek(false); k.sohbet.bastan(false); etkin(null) };
// Gösterge durumları görünsün diye üstte açık kalan ekranı kapatır
const onde = is => k => { if (k.canta.acik) k.canta.kapa(); k.kitap.kapa(); k.arayuz.temizle(); geriCek(false); etkin(null); is(k) };
EKRANLAR.unshift({
  id: 'hepsi', ad: 'Hepsi birlikte', aciklama: 'Oyun ekranı. Tuşlar: T sohbet, F2 çanta, B kitap, Z çark.', kareler: ['hud', 'hedef', 'sohbet', 'canta', 'kitap', 'arayuz'],
  gruplar: [
    ['Oyun anı', [
      ['sakin', 'Sakin an', sakin],
      ['kalabalik', 'Kalabalık an', k => {
        sakin(k);
        sonra(300, () => { k.arayuz.ipucuVer('[E] Kapıyı aç'); k.arayuz.bildir('info', 'Ders başlıyor', 'İksir dersi beş dakika sonra alt katta.', {sure: 9000}) });
        sonra(700, () => k.hud.de({action: 'effects', data: [{label: 'Çeviklik', kind: 'good', stacks: 2, left: 81000, total: 90000}, {label: 'Kök Zehri', kind: 'bad', left: 30000, total: 30000}]}));
        sonra(1000, () => { k.hedef.ac(); k.hedef.bak(.1, 0); k.hedef.liste(k.hedef.satirlar) }); sonra(1400, () => k.arayuz.bildir('success', '15 puan', 'Kartal Hanesi kazandı.', {sure: 9000}));
      }],
      ['duello', 'Düello', k => { sakin(k); [[400, () => k.hud.at(0)], [1000, () => k.hud.vur(14)], [1800, () => k.hud.at(1)], [2300, () => k.hud.can({armour: 80})], [3000, () => k.hud.vur(30)], [3300, () => k.hud.can({armour: 0})], [4300, () => k.hud.vur(26)], [5600, () => { k.hud.can({hp: 88}); k.arayuz.bildir('success', 'Düello bitti', 'Kazandın.') }]].forEach(([s, is]) => sonra(s, is)) }],
      ['alisveris', 'Alışveriş', k => { sakin(k); sonra(300, () => k.arayuz.bildir('success', 'Okul eczanesi', 'Aldığın ürünler çantanda.')); sonra(500, () => k.hud.para(-551)); sonra(800, () => k.canta.yolla('gained', {name: 'ddwz_healing', count: 2})) }],
      ['toplama', 'Bitki toplama', k => { sakin(k); sonra(200, () => k.arayuz.ilerle('Ay yaprağı toplanıyor', 4000, {bitince: () => k.canta.yolla('gained', {name: 'ddwz_moonleaf', count: 3})})) }],
      ['ders', 'Ders ve sohbet', k => { sakin(k); hudDurumlari[5][1][0][2](k); k.sohbet.gecmis.slice(1, 6).forEach((s, i) => sonra(600 + i * 900, () => k.sohbet.satir(s))) }]]],
    ['Üstüne aç', [
      ['canta', 'Çanta', k => { sakin(k); sonra(200, () => k.canta.bastan()) }], ['dolap', 'Çanta ve dolap', k => { sakin(k); sonra(200, () => k.canta.bastan('sandik')) }],
      ['kitap', 'Büyü kitabı', k => { sakin(k); sonra(200, () => k.kitap.ac()) }], ['sohbet', 'Sohbet kutusu', k => { sakin(k); sonra(300, () => k.sohbet.ac()) }],
      ['hedef', 'Hedef gözü, fareyle', k => { sakin(k); k.hedef.fareyle() }], ['cark', 'Eylem çarkı', k => { sakin(k); eylemCarki(k.arayuz) }],
      ['talim', 'Talim paneli', k => { sakin(k); talimMenusu(k.arayuz) }], ['form', 'Form', k => { sakin(k); menuDurumlari[3][1][0][2](k) }], ['ayar', 'Gösterge ayarı', k => { sakin(k); k.hud.ayar(true) }]]],
    ...hudDurumlari.slice(0, 5).map(([ad, liste]) => ['Göstergeler: ' + ad.toLocaleLowerCase('tr'), liste.filter(d => d[0] !== 'normal').map(([id, ad, is]) => ['hud-' + id, ad, onde(is)])]),
    ['Göstergeler: görünüş', hudDurumlari[6][1].slice(0, 4).map(([id, ad, is]) => ['hud-' + id, ad, onde(is)])],
  ],
});
addEventListener('keydown', o => {
  if (ekran?.id !== 'hepsi' || o.ctrlKey || o.altKey || /TEXTAREA|INPUT/.test(document.activeElement.tagName)) return;
  const is = {KeyT: () => kareler.sohbet.ac(), F2: () => kareler.canta.ac(null), KeyB: () => kareler.kitap.ac(), KeyZ: () => eylemCarki(kareler.arayuz)}[o.code];
  if (is) { o.preventDefault(); is() }
});
