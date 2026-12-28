// Sahne, arka plan, hız, durum düğmeleri ve notlar. Ekranların kendisi ekranlar/ klasöründe tanımlanır.
const $ = id => document.getElementById(id);
const EKRANLAR = [], SURUCU = {};
const VAKIT = [['gunduz', 'Gündüz'], ['aksam', 'Akşam'], ['gece', 'Gece']];
const YER = [['sokak', 'Köy sokağı'], ['arena', 'Arena']];
const ZOR = [['kar', 'Kar'], ['sis', 'Sis'], ['parlak', 'Parlak gök'], ['karanlik', 'Karanlık iç mekân']];
const HIZ = [[.25, '0,25×'], [.5, '0,5×'], [1, '1×']], BOY = [[1280, '1280×720'], [1920, '1920×1080'], [2560, '2560×1440']];
const hatirla = (ad, deger) => { try { if (deger === undefined) return JSON.parse(localStorage.getItem('dw-' + ad)); localStorage.setItem('dw-' + ad, JSON.stringify(deger)) } catch { return null } };

let ekran, son = null, hiz = 1, boy = 1920, vakit = 'gunduz', yer = hatirla('yer') || 'sokak', zor = '', acilis = 0;
let kareler = {}, zamanlar = [];
window.oyunHiz = () => hiz;
window.oyunHatalari = [];
window.oyunHata = (kare, yazi) => { oyunHatalari.push((kare?.id || '?') + ': ' + yazi); console.error('[' + kare?.id + '] ' + yazi) };
window.oyunIstek = (kare, ad, veri) => kareler[kare?.id]?.istek(ad, veri);

// Bir arayüz sayfası ve onu süren nesne
function kareAc(ad) {
  const s = SURUCU[ad](), cerceve = document.createElement('iframe');
  cerceve.id = ad; cerceve.title = s.baslik || ad; cerceve.allow = 'clipboard-write';
  let hazir;
  Object.assign(s, {
    ad, cerceve, bekle: new Promise(tamam => hazir = tamam), hazirOldu: () => hazir(),
    de: ileti => cerceve.contentWindow?.postMessage(ileti, '*'),
    yolla: (action, data) => s.de({action, data}),
    sec: q => cerceve.contentDocument.querySelector(q),
    yeniden() { s.bekle = new Promise(tamam => hazir = tamam) },
  });
  const istek = s.istek?.bind(s);
  s.istek = (adi, veri) => { const yanit = istek?.(adi, veri); if (adi === 'ready') setTimeout(hazir, 0); return yanit };
  if (s.yuklenince) cerceve.addEventListener('load', () => setTimeout(hazir, s.yuklenince));
  cerceve.src = 'oyun/' + s.adres;
  $('kareler').append(cerceve);
  return kareler[ad] = s;
}
// Fareyi hangi sayfa alıyor
function etkin(ad) {
  for (const k of Object.values(kareler)) k.cerceve.classList.toggle('etkin', k.ad === ad);
  if (ad) kareler[ad]?.cerceve.contentWindow?.focus(); else window.focus();
}
const sonra = (sure, is) => { const no = acilis; zamanlar.push(setTimeout(() => no === acilis && is(), sure / hiz)) };
const zamanSil = () => { zamanlar.forEach(clearTimeout); zamanlar = [] };
const geceMi = () => zor ? zor === 'karanlik' : vakit === 'gece';

async function ekranAc(id, durum) {
  ekran = EKRANLAR.find(e => e.id === id) || EKRANLAR[0];
  const no = ++acilis;
  zamanSil(); $('kareler').replaceChildren(); kareler = {}; son = null;
  document.body.dataset.ekran = ekran.id;
  $('baslik').textContent = ekran.ad; $('aciklama').textContent = ekran.aciklama || '';
  $('figur').hidden = !ekran.figur;
  document.title = ekran.ad + ' · Daddy Wizard';
  for (const a of $('liste').children) a.hash === '#' + ekran.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  durumCiz(); nerede();
  for (const ad of ekran.kareler) kareAc(ad);
  await Promise.all(Object.values(kareler).map(k => k.bekle));
  if (no !== acilis) return;
  await Promise.all(Object.values(kareler).map(k => k.kur?.()));
  if (no !== acilis) return;
  etkin(ekran.etkin || (ekran.kareler.length === 1 ? ekran.kareler[0] : null));
  oynat(ekran.gruplar.flatMap(g => g[1]).find(d => d[0] === durum) || ekran.gruplar[0][1][0]);
}
function oynat(d) {
  if (!d) return;
  son = d; zamanSil();
  for (const b of $('durumlar').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.id === d[0]);
  history.replaceState(null, '', '#' + ekran.id + '/' + d[0]);
  nerede();
  $('kareler').querySelector('.etkin')?.contentWindow.focus();
  d[2](kareler);
}
function durumCiz() {
  $('durumlar').replaceChildren(...ekran.gruplar.flatMap(([baslik, durumlar]) => {
    const h = document.createElement('h2'), kutu = document.createElement('div');
    h.textContent = baslik;
    for (const d of durumlar) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = d[1]; b.dataset.id = d[0]; b.onclick = () => oynat(d);
      kutu.append(b);
    }
    return [h, kutu];
  }));
}

// Arka plan, hız ve boy
const zeminAdi = () => zor ? ZOR.find(z => z[0] === zor)[1] : YER.find(y => y[0] === yer)[1] + ', ' + VAKIT.find(v => v[0] === vakit)[1].toLocaleLowerCase('tr');
function zeminCiz() {
  $('arka').style.backgroundImage = 'url(arka/' + (zor || yer + '-' + vakit) + '.webp)';
  secili('vakit', zor ? null : vakit); secili('yer', zor ? null : yer); secili('zor', zor);
  hatirla('yer', yer); nerede();
  for (const k of Object.values(kareler)) k.zemin?.();
}
function secili(kutu, deger) { for (const b of $(kutu).children) b.setAttribute('aria-pressed', b.dataset.deger === String(deger)) }
function secenekler(kutu, liste, is) {
  $(kutu).replaceChildren(...liste.map(([deger, ad]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = ad; b.dataset.deger = deger; b.onclick = () => is(deger);
    if (kutu === 'zor') b.style.backgroundImage = 'url(arka/k-' + deger + '.webp)';
    return b;
  }));
}
function hizla(yeni) { hiz = yeni; secili('hiz', hiz); for (const k of Object.values(kareler)) k.cerceve.contentWindow?.oyunHizi?.(hiz) }
function boyla(yeni) { boy = yeni; secili('boy', boy); sigdir(); nerede() }
function sigdir() {
  const alan = $('alan'), g = alan.clientWidth, y = alan.clientHeight, oran = Math.min(g / boy, y / (boy * 9 / 16)), s = $('sahne').style;
  s.width = boy + 'px'; s.height = boy * 9 / 16 + 'px';
  s.transform = 'translate(' + (g - boy * oran) / 2 + 'px,' + (y - boy * 9 / 16 * oran) / 2 + 'px) scale(' + oran + ')';
}

// Notlar tarayıcıda kalır, tek düğmeyle metin olur
let defter = hatirla('notlar') || [];
const nerede = () => { if (ekran) $('neresi').textContent = [ekran.ad, son?.[1], zeminAdi()].filter(Boolean).join(' · ') };
function defterCiz() {
  hatirla('notlar', defter);
  $('kopyala').disabled = !defter.length;
  $('kopyala').textContent = defter.length ? 'Notları kopyala (' + defter.length + ')' : 'Notları kopyala';
  $('defter').replaceChildren(...defter.map((n, i) => {
    const li = document.createElement('li'), yerler = document.createElement('small'), sil = document.createElement('button'), p = document.createElement('p');
    yerler.textContent = n.yer; sil.type = 'button'; sil.textContent = 'Sil'; p.textContent = n.not;
    sil.onclick = () => { defter.splice(i, 1); defterCiz() };
    li.append(yerler, sil, p);
    return li;
  }));
  for (const a of $('liste').children) {
    const n = defter.filter(x => x.ekran === a.hash.slice(1)).length;
    a.querySelector('sup')?.remove();
    if (n) { const s = document.createElement('sup'); s.textContent = n; a.append(s) }
  }
}
function notEkle() {
  const yazi = $('not').value.trim();
  if (!yazi) return $('not').focus();
  defter.push({ekran: ekran.id, yer: [ekran.ad, son?.[1], zeminAdi(), boy === 1920 ? '' : boy + '×' + boy * 9 / 16].filter(Boolean).join(' · '), not: yazi});
  $('not').value = ''; defterCiz(); $('defter').scrollTop = 1e6;
}
async function notKopyala() {
  const metin = 'Arayüz notları (' + new Date().toLocaleDateString('tr-TR') + ')\n\n' + defter.map((n, i) => (i + 1) + '. ' + n.yer + '\n   ' + n.not.replace(/\n/g, '\n   ')).join('\n');
  try { await navigator.clipboard.writeText(metin) }
  catch { const t = document.createElement('textarea'); t.value = metin; document.body.append(t); t.select(); document.execCommand('copy'); t.remove() }
  $('kopyala').textContent = 'Kopyalandı'; setTimeout(defterCiz, 1400);
}

addEventListener('DOMContentLoaded', () => {
  $('liste').replaceChildren(...EKRANLAR.map(e => Object.assign(document.createElement('a'), {href: '#' + e.id, textContent: e.ad})));
  $('tarih').textContent = 'Son güncelleme ' + VERI.tarih;
  secenekler('vakit', VAKIT, v => { vakit = v; zor = ''; zeminCiz() });
  secenekler('yer', YER, v => { yer = v; zor = ''; zeminCiz() });
  secenekler('zor', ZOR, v => { zor = zor === v ? '' : v; zeminCiz() });
  secenekler('hiz', HIZ, hizla); secenekler('boy', BOY, boyla);
  $('tekrar').onclick = () => oynat(son);
  $('yenile').onclick = () => ekranAc(ekran.id, son?.[0]);
  $('tam').onclick = () => document.fullscreenElement ? document.exitFullscreen() : $('alan').requestFullscreen();
  $('ekle').onclick = notEkle; $('kopyala').onclick = notKopyala;
  $('not').addEventListener('keydown', o => { if (o.key === 'Enter' && (o.ctrlKey || o.metaKey)) notEkle() });
  new ResizeObserver(sigdir).observe($('alan'));
  const git = () => { const [id, durum] = decodeURIComponent(location.hash.slice(1)).split('/'); ekranAc(id, durum) };
  addEventListener('hashchange', git);
  boyla(1920); zeminCiz(); hizla(1); git(); defterCiz();
});
