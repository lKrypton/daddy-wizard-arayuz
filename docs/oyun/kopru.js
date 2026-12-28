// Oyunun yerine geçer: arayüzün sorularını siteye iletir, zamanı yavaşlatır, oyun adreslerini kopyaya çevirir.
(() => {
  const yollar = {"ddwz_admin": "[ddwz-core]/ddwz_admin", "ddwz_inventory": "[ddwz-core]/ddwz_inventory", "ddwz_target": "[ddwz-core]/ddwz_target", "ddwz_ui": "[ddwz-core]/ddwz_ui", "ddwz_spells": "[ddwz-magic]/ddwz_spells", "ddwz_appearance": "[ddwz-ui]/ddwz_appearance", "ddwz_chat": "[ddwz-ui]/ddwz_chat", "ddwz_hud": "[ddwz-ui]/ddwz_hud", "ddwz_loadscreen": "[ddwz-ui]/ddwz_loadscreen", "ddwz_multichar": "[ddwz-ui]/ddwz_multichar"};
  const kok = decodeURI(location.pathname).split('/oyun/')[0] + '/oyun/';
  const oyunda = new URLSearchParams(location.search).get('oyunda');
  if (oyunda) window.GetParentResourceName = () => oyunda;
  window.nuiHandoverData = {wizardLocale: 'tr'};

  const yerel = adres => {
    const oyun = /^https:\/\/cfx-nui-(\w+)\/(.*)$/.exec(adres);
    if (oyun && yollar[oyun[1]]) return kok + yollar[oyun[1]] + '/' + oyun[2];
    return /^https:\/\/nui-img\//.test(adres) ? 'data:,' : adres;
  };
  const gercek = window.fetch.bind(window);
  window.fetch = async (adres, secenek) => {
    const istek = /^https:\/\/(ddwz_\w+)\/(\w+)$/.exec(String(adres));
    if (!istek) return gercek(yerel(String(adres)), secenek);
    let veri = {};
    try { veri = JSON.parse(secenek?.body || '{}') } catch {}
    const yanit = await parent.oyunIstek?.(frameElement, istek[2], veri);
    return new Response(JSON.stringify(yanit ?? {ok: true}), {headers: {'Content-Type': 'application/json'}});
  };
  const kaynak = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  Object.defineProperty(HTMLImageElement.prototype, 'src', {...kaynak, set(adres) { kaynak.set.call(this, yerel(String(adres))) }});

  // Sanal saat: 0.25 seçilince arayüz dörtte bir hızda yaşar.
  let hiz = 1, asil = performance.now(), sanal = asil;
  const saat = performance.now.bind(performance), tarih = Date, kayma = Date.now() - asil;
  const simdi = (an = saat()) => sanal + (an - asil) * hiz;
  performance.now = () => simdi();
  window.Date = class extends tarih {
    constructor(...d) { if (d.length) super(...d); else super(simdi() + kayma) }
    static now() { return Math.round(simdi() + kayma) }
  };
  const kare = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = is => kare(an => is(simdi(an)));
  for (const ad of ['setTimeout', 'setInterval']) {
    const eski = window[ad].bind(window);
    window[ad] = (is, sure = 0, ...d) => eski(is, sure / hiz, ...d);
  }
  const ayarla = () => {
    for (const a of document.getAnimations()) if (a.playbackRate !== hiz) a.playbackRate = hiz;
    if (hiz !== 1) kare(ayarla);
  };
  window.oyunHizi = yeni => {
    if (yeni === hiz) return;
    const an = saat();
    sanal = simdi(an); asil = an;
    const calisiyor = hiz !== 1;
    hiz = yeni;
    if (!calisiyor || hiz === 1) ayarla();
  };
  window.oyunHizi(parent.oyunHiz?.() || 1);
  addEventListener('error', olay => { if (olay.message && !/^ResizeObserver loop/.test(olay.message)) parent.oyunHata?.(frameElement, olay.message + ' (' + String(olay.filename).split('/').pop() + ':' + olay.lineno + ')') });
  addEventListener('unhandledrejection', olay => parent.oyunHata?.(frameElement, String(olay.reason?.message || olay.reason)));
  addEventListener('contextmenu', olay => olay.preventDefault());
  // Sitenin arka planı görünsün diye örnek sayfaların kendi zemini kapatılır.
  document.write('<style>body.demo:not(#x){background:none}</style>');
})();
