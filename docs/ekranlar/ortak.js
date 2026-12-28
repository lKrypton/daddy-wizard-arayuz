// Ekranların paylaştığı küçük parçalar.
const dilDosyasi = yol => fetch('oyun/' + yol + '/locales/tr.json').then(y => y.json());
const kopya = v => JSON.parse(JSON.stringify(v));
const KIT = '../../../[ddwz-core]/ddwz_ui/web/';
// Sayfanın içinde gerçek fare ve tuş olayı
const tusla = (k, code, key = code) => { const w = k.cerceve.contentWindow; for (const tur of ['keydown', 'keyup']) (w.document.activeElement || w.document.body).dispatchEvent(new w.KeyboardEvent(tur, {code, key, bubbles: true, cancelable: true})) };
function fare(k, dugum, tur, ek = {}) {
  if (!dugum) return;
  const w = k.cerceve.contentWindow, b = dugum.getBoundingClientRect(), Tur = tur.startsWith('pointer') ? w.PointerEvent : w.MouseEvent;
  dugum.dispatchEvent(new Tur(tur, {bubbles: true, cancelable: true, view: w, clientX: b.left + b.width / 2, clientY: b.top + b.height / 2, button: 0, pointerId: 1, detail: 1, ...ek}));
}
// Çanta ya da kitap açılınca göstergeler ve sohbet oyundaki gibi geri çekilir
function geriCek(on) { kareler.hud?.de({action: 'show', visible: !on}); kareler.sohbet?.ort(on) }
