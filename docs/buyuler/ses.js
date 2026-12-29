// Büyülerin oyundaki sesi. Diziyi araç oyunun kodundan çıkarır; karıştırma oyunun ses sayfasıyla aynıdır.
// an: [ad, başlangıç ms, bitiş ms ya da 0, düzey, açıklık, [[ses, kaç çeşit, düzey, perde, gecikme ms, döngü mü]]]
const SES = {ctx: null, calan: null, calinan: 0};
{
  const depo = new Map(), son = {};
  let cikis, tur = 0;
  const kur = () => {
    const c = SES.ctx = new (window.AudioContext || window.webkitAudioContext)({latencyHint: 'interactive', sampleRate: 44100});
    cikis = c.createDynamicsCompressor();
    for (const [k, d] of Object.entries({threshold: -10, knee: 8, ratio: 6, attack: .003, release: .16})) cikis[k].value = d;
    cikis.connect(c.destination);
  };
  const getir = (ad, uz) => fetch(`ses/${ad}.${uz}`).then(y => y.ok ? y.arrayBuffer() : Promise.reject(Error(y.status))).then(d => SES.ctx.decodeAudioData(d));
  // Ogg çözemeyen tarayıcı mp3 eşini alır
  const yukle = ad => { if (!depo.has(ad)) depo.set(ad, getir(ad, 'ogg').catch(() => getir(ad, 'mp3')).catch(h => { depo.delete(ad); throw h })); return depo.get(ad) };
  // Aynı çeşit art arda gelmez
  const cesit = (ad, n) => { let i = 1 + Math.floor(Math.random() * (n > 1 ? n - 1 : 1)); if (n > 1 && i >= (son[ad] || n)) i++; return son[ad] = i };

  SES.dur = () => {
    const c = SES.calan; if (!c) return;
    SES.calan = null; tur++; const t = SES.ctx.currentTime;
    for (const [kaynak, ses] of c.sesler) { ses.gain.cancelScheduledValues(t); ses.gain.setTargetAtTime(0, t, .016); try { kaynak.stop(t + .08) } catch {} }
    c.bitti();
  };
  SES.cal = async (no, an, bitti) => {
    SES.dur(); if (!SES.ctx) kur();
    const bu = ++tur, c = SES.calan = {no, sesler: [], bitti};
    const acilis = SES.ctx.resume(), L = an.flatMap(([, bas, bit, duzey, acik, K]) => K.map(([ad, n, guc, perde, gecikme, dongu]) => ({ad: `${ad}_${cesit(ad, n)}`, bas: bas + gecikme, bit, guc: duzey * guc, acik, perde: perde * (dongu ? 1 : .97 + Math.random() * .06), dongu: dongu && bit > 0})));
    try { const T = await Promise.all(L.map(k => yukle(k.ad))); await acilis; if (bu !== tur) return; L.forEach((k, i) => k.ses = T[i]) } catch (h) { if (bu === tur) { SES.calan = null; bitti(h) } return }
    const sifir = SES.ctx.currentTime + .04; let kalan = L.length;
    for (const k of L) {
      const kaynak = SES.ctx.createBufferSource(), sus = SES.ctx.createBiquadFilter(), ses = SES.ctx.createGain(), t = sifir + k.bas / 1000, s = sifir + k.bit / 1000;
      kaynak.buffer = k.ses; kaynak.loop = k.dongu; kaynak.playbackRate.value = k.perde;
      sus.type = 'lowpass'; sus.frequency.value = 700 + 18000 * k.acik * k.acik;
      if (k.dongu) { const a = Math.min(.18, s - t); ses.gain.setValueAtTime(0, t); ses.gain.linearRampToValueAtTime(k.guc * a / .18, t + a) } else ses.gain.setValueAtTime(k.guc, t);
      kaynak.connect(sus).connect(ses).connect(cikis);
      kaynak.onended = () => { sus.disconnect(); ses.disconnect(); if (!--kalan && SES.calan === c) { SES.calan = null; bitti() } };
      kaynak.start(t, k.dongu ? Math.random() * k.ses.duration * .6 : 0);
      if (k.bit) { ses.gain.setTargetAtTime(0, s, .021); kaynak.stop(s + .1) } // Çarpınca uçuş sesi susar
      c.sesler.push([kaynak, ses]); SES.calinan++;
    }
  };
}
