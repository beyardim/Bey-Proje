process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
// Mimari analiz testleri: sentetik çizimlerde bilinen sayılar, ikili DXF = ASCII DXF, birim tespiti, DWG uyarısı,
// açık geometri raporu, kullanıcı düzeltmeleri, linye güzergâhı seçenekleri.
const fs = require('fs'), path = require('path'), K = require('./kat.js'), P = require('./plan.js');
let ok = 0, hata = 0;
const t = (ad, k, ek) => { if (k) ok++; else { hata++; console.log('HATA', ad, ek == null ? '' : ek); } };
const D = path.join(__dirname, 'altin/dxf'), oku = f => P.oku(fs.readFileSync(path.join(D, f)), { geometri: true });
const B = JSON.parse(fs.readFileSync(path.join(D, 'sentetik_beklenen.json')));
for (const ad of Object.keys(B)) {
  const e = B[ad], M = K.mimariHazirla(oku(ad + '.dxf'), ''), an = K.analiz(M), oda = K.odalar(M);
  const say = tip => an.bosluk.filter(b => b.tip === tip).length, oz = tip => an.ozel.filter(o => o.tip === tip).length;
  t(ad + ' birim', M.birim === e.birim, M.birim + ' (' + M.birimKaynak + ')');
  t(ad + ' oda', oda.length === e.oda, oda.length);
  t(ad + ' kapı', say('kapi') === e.kapi, say('kapi'));
  t(ad + ' pencere', say('pencere') === (e.acikOda ? 4 : e.pencere), say('pencere'));
  ['merdiven', 'asansor', 'saft', 'kolon'].forEach(k => t(ad + ' ' + k, oz(k) === e[k], oz(k)));
  const sor = K.sorunlar(M);
  if (e.acikOda) { t(ad + ' kapanmayan oda raporu', sor.filter(s => s.tur === 'acikOda').length === 2); t(ad + ' açık uç raporu', sor.some(s => s.tur === 'acikUc')); }
  else t(ad + ' kapanmayan oda yok', !sor.some(s => s.tur === 'acikOda'));
  if (/tek/.test(ad)) t(ad + ' tek çizgili duvar', an.tek > 10, an.tek);
}
// oda alanları (sentetik_cift_cm): iç ölçülerden
{ const M = K.mimariHazirla(oku('sentetik_cift_cm.dxf'), ''), o = K.odalar(M), A = {}; o.forEach(x => A[x.isim] = x.A);
  t('YATAK ODASI alanı ≈ 5,75·4,25', Math.abs(A['YATAK ODASI'] - 5.75 * 4.25) < 1.2, A['YATAK ODASI']);
  t('BANYO alanı ≈ 2,75·3,75', Math.abs(A['BANYO'] - 2.75 * 3.75) < 0.8, A['BANYO']); }
// yanlış başlık: $INSUNITS=m ama çizim cm → geometri kazanır ve not düşülür
{ const M = K.mimariHazirla(oku('sentetik_yanlis_baslik.dxf'), ''); t('yanlış başlık notu', /başlığı birimi m diyor/.test(M.olcekNot || ''), M.olcekNot); }
// ikili DXF ASCII ile aynı sonucu verir
for (const [a, b] of [['kat_mimari.dxf', 'kat_mimari_bin.dxf'], ['test_mimari.dxf', 'test_mimari_bin.dxf'], ['plan_test.dxf', 'plan_test_bin.dxf'], ['kucuk_R12_ascii.dxf', 'kucuk_R12_bin.dxf'], ['kucuk_R2018_ascii.dxf', 'kucuk_R2018_bin.dxf']]) {
  const ga = oku(a), gb = oku(b), yal = g => JSON.stringify({ s: g.semboller.length, y: g.yazilar.map(y => y.s).sort(), c: g.cizgiler.length, p: g.poligonlar.length });
  t(b + ' ikili = ASCII', yal(ga) === yal(gb), yal(ga) + ' / ' + yal(gb));
  t(b + ' ikili işaretli', gb.ikili === true && !ga.ikili);
}
// DWG: açıklamalı hata
{ let m = ''; try { P.oku(Buffer.concat([Buffer.from('AC1032'), Buffer.alloc(100)])); } catch (e) { m = P.hataMetni(e); } t('DWG uyarısı', /DWG/.test(m) && /DXF/.test(m), m); }
// düzeltme: bir kapıyı pencere yap, bir özel elemanı reddet
{ const M = K.mimariHazirla(oku('sentetik_cift_cm.dxf'), ''), an = K.analiz(M), kapi = an.bosluk.find(b => b.tip === 'kapi'), as = an.ozel.find(o => o.tip === 'asansor');
  const duz = {}; duz[K.aciklikAnahtar(kapi)] = 'pencere'; duz[as.anahtar] = 'yok';
  const d = K.duzeltUygula(an, duz); t('düzeltme: kapı → pencere', d.bosluk.filter(b => b.tip === 'pencere').length === 6); t('düzeltme: özel eleman reddi', !d.ozel.some(o => o.tip === 'asansor'));
  const T = K.temizle(M, { mod: 'elektrik', duvar: true, aciklik: true, duzelt: duz }); t('temizle düzeltmeyi uygular', T._aciklik.filter(b => b.tip === 'kapi').length === 5);
  // soru tipindeki sorun, "doğru" denince listeden düşer
  const M2 = K.mimariHazirla(oku('sentetik_cift_cm.dxf'), ''); const s0 = K.sorunlar(M2).length; t('sorun listesi üretilir', s0 >= 1, s0); }
// güzergâh: merdiven / asansör engel, tavandan düz aydınlatma daha kısa ya da eşit
{ const M = K.mimariHazirla(oku('sentetik_cift_cm.dxf'), ''), T = K.temizle(M, { mod: 'elektrik', duvar: true, aciklik: true });
  t('özel elemanlar temizlenmiş görünümde', (T._ozel || []).length >= 6);
  const iz = K.izgara ? K.izgara(T) : null; if (iz) t('ızgarada engel hücresi', !!iz.engel);
  const pl = { id: 'tst', pano: { x: 1, y: 1 }, semboller: [{ t: 'lamba', x: 2, y: 2, l: 1 }, { t: 'lamba', x: 4.5, y: 3.5, l: 1 }, { t: 'lamba', x: 2.5, y: 6.5, l: 1 }], linyeTur: {} };
  if (K.linyeler) { const a = K.linyeler(pl, {}, T)[0], b = K.linyeler(Object.assign({}, pl, { id: 'tst2', isikTavan: '1' }), {}, T)[0];
    t('tavandan düz rota üretildi', b && b.tur === 'isik' && b.rota && b.rota.tavan === true, b && b.tur);
    if (a && b && b.tur === 'isik') t('tavandan düz daha kısa ya da eşit', b.yatay <= a.yatay + 1e-6, a.yatay + ' / ' + b.yatay); }
}
// v136: eğrisel duvar (ARC ve LWPOLYLINE yayı), tek çizgi duvar, üst üste çizgiler, L / T birleşimleri, kapı kanadı; rapor ve güven
{ const B6 = JSON.parse(fs.readFileSync(path.join(D, 'v136_beklenen.json'))), M6 = ad => K.mimariHazirla(P.oku(fs.readFileSync(path.join(D, ad)), { geometri: true }), 'm');
  const alanOk = (A, b, tol) => Math.abs(A - b) / b <= tol;
  for (const ad of ['v136_egri_arc.dxf', 'v136_egri_poly.dxf']) { const M = M6(ad), o = K.odalar(M), r = K.analizRaporu(M), e = B6[ad];
    t(ad + ': tek oda', o.length === 1 && o[0].isim === e.oda_ad, o.map(x => x.isim));
    t(ad + ': alan yay dahil ' + e.alan + ' m² (±%4)', o.length && alanOk(o[0].A, e.alan, e.tol_alan), o.length && o[0].A);
    t(ad + ': 1 eğrisel duvar, açık uç yok', r.egriDuvar === 1 && r.acikUc === 0, JSON.stringify([r.egriDuvar, r.acikUc])); }
  { const M = M6('v136_tek.dxf'), o = K.odalar(M), e = B6['v136_tek.dxf'];
    t('tek çizgi duvar: 2 oda', o.length === 2, o.length);
    o.forEach(x => t('tek çizgi duvar: ' + x.isim + ' alanı', alanOk(x.A, e.alanlar[x.isim], e.tol_alan), x.A));
    const r = K.analizRaporu(M); t('tek çizgi duvar: 5 duvar, 4 L, 2 T', r.duvar === 5 && r.birlesim.L === 4 && r.birlesim.T === 2, JSON.stringify([r.duvar, r.birlesim])); }
  { const M = M6('v136_ust.dxf'), an = K.analiz(M), r = K.analizRaporu(M), o = K.odalar(M);
    t('üst üste: 3 kopya çizgi tespit', an.ustSay === 3, an.ustSay); t('üst üste: temizlikte 3 kopya gizlenir', r.temizlenen.kopya === 3, r.temizlenen);
    t('üst üste: oda alanı etkilenmez', o.length === 1 && alanOk(o[0].A, B6['v136_ust.dxf'].alan, 0.03), o.length && o[0].A); }
  { const M = M6('v136_tl.dxf'), r = K.analizRaporu(M), e = B6['v136_tl.dxf'];
    t('L/T: 5 duvar (parçalar birleşti)', r.duvar === e.duvar, r.duvar); t('L/T: 4 L, 2 T birleşim', r.birlesim.L === e.L && r.birlesim.T === e.T, JSON.stringify(r.birlesim));
    t('L/T: tek çizgi duvar sanılan parça yok (v136 eşleştirme düzeltmesi)', r.tekCizgiDuvar === 0, r.tekCizgiDuvar);
    t('L/T: kalınlıklar 20 ve 10 cm', r.kalinlik.map(k => k.cm).sort().join() === '10,20', JSON.stringify(r.kalinlik)); }
  { const M = M6('v136_kapi.dxf'), Kn = K.kapiKanatlari(M), e = B6['v136_kapi.dxf'];
    t('kapı kanadı: 2 kanat', Kn.length === 2, Kn.length);
    e.kanat.forEach(k => { const b = Kn.find(x => Math.abs(x.genislik - k.genislik) < e.tol);
      t('kapı ' + k.genislik + ' m: menteşe ' + k.mentese, b && Math.hypot(b.mentese[0] - k.mentese[0], b.mentese[1] - k.mentese[1]) <= e.tol, b && b.mentese);
      t('kapı ' + k.genislik + ' m: açılma yönü ' + k.yon, b && b.yon === k.yon, b && b.yon); });
    const M2 = K.ac(K.sikistir(M, true)); t('kayıttan açılınca yaylar ve kanatlar korunur', K.kapiKanatlari(M2).length === 2, M2.yaylar.length); }
  // sentetik çizimlerde rapor sayıları bilinen değerlerle
  for (const f of ['sentetik_cift_cm.dxf', 'sentetik_tek_m.dxf']) { if (!fs.existsSync(path.join(D, f))) continue;
    const M = K.mimariHazirla(oku(f), ''), r = K.analizRaporu(M), e = B[f] || B;
    t(f + ' rapor: kapı ' + (e.kapi || 6) + ', pencere ' + (e.pencere || 5) + ', kanat = kapı', r.kapi === (e.kapi || 6) && r.pencere === (e.pencere || 5) && r.kanat === r.kapi, JSON.stringify([r.kapi, r.pencere, r.kanat]));
    t(f + ' rapor: kolon 3, şaft 1, merdiven 1, asansör 1', r.kolon === 3 && r.saft === 1 && r.merdiven === 1 && r.asansor === 1, JSON.stringify([r.kolon, r.saft, r.merdiven, r.asansor]));
    t(f + ' rapor: güven 0–100 ve düzey', r.guven >= 0 && r.guven <= 100 && ['yüksek', 'orta', 'düşük'].includes(r.guvenDuzey), r.guven); } }
// regresyon: sentetik dışı çizimlerin önceki sonucu (mimari_rapor.js kaydet)
const BK = path.join(__dirname, 'altin/mimari_beklenen.json');
if (fs.existsSync(BK)) {
  const E = JSON.parse(fs.readFileSync(BK));
  for (const ad of Object.keys(E)) { if (!fs.existsSync(path.join(D, ad))) continue; const M = K.mimariHazirla(oku(ad), ''), an = K.analiz(M), o = K.odalar(M);
    t(ad + ' açıklık sayısı değişmedi', an.bosluk.length === E[ad].bosluk, an.bosluk.length + ' ≠ ' + E[ad].bosluk);
    t(ad + ' oda sayısı değişmedi', o.length === E[ad].oda, o.length + ' ≠ ' + E[ad].oda); }
}
console.log(ok + ' geçti, ' + hata + ' hata');
process.exitCode = hata ? 1 : 0;
