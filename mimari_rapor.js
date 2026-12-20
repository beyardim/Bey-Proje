// Mimari analiz karşılaştırması: aynı DXF'ler eski (v127) ve yeni algoritmayla çözülür, sonuç farkları raporlanır.
// Kullanım: node mimari_rapor.js            → altin/mimari_rapor.md + konsol özeti
//           node mimari_rapor.js kaydet     → yeni sonuçları altin/mimari_beklenen.json'a yazar (test_mimari.js bununla karşılaştırır)
const fs = require('fs'), path = require('path');
const yeni = { K: require('./kat.js'), P: require('./plan.js') };
const eski = fs.existsSync(__dirname + '/kat.v127.js') ? { K: require('./kat.v127.js'), P: require('./plan.v127.js') } : null;
const DXF = path.join(__dirname, 'altin/dxf'), YEREL = path.join(__dirname, 'altin/yerel_mimari');
function kaynaklar() {
  const L = fs.readdirSync(DXF).filter(f => /\.dxf$/i.test(f) && !/_bin\.dxf$/i.test(f) && !/kucuk_/.test(f)).map(f => ({ ad: f, dxf: path.join(DXF, f) }));
  if (fs.existsSync(YEREL)) fs.readdirSync(YEREL).filter(f => /^_mim_.*\.json$/.test(f)).forEach(f => { const d = JSON.parse(fs.readFileSync(path.join(YEREL, f))); L.push({ ad: f + ' (yerel)', Z: typeof d.veri === 'string' ? JSON.parse(d.veri) : d.veri, yerel: true }); });
  return L;
}
function coz(S, k) {
  let M;
  if (k.dxf) { let g; try { g = S.P.oku(fs.readFileSync(k.dxf), { geometri: true }); } catch (e) { return { hata: e.message }; } M = S.K.mimariHazirla(g, ''); }
  else M = S.K.ac(k.Z);
  const t0 = Date.now(), an = S.K.analiz(M), oda = S.K.odalar(M), sure = Date.now() - t0;
  const tip = {}; an.bosluk.forEach(b => { tip[b.tip] = (tip[b.tip] || 0) + 1; });
  const ozel = {}; (an.ozel || []).forEach(o => { ozel[o.tip] = (ozel[o.tip] || 0) + 1; });
  const sor = {}; (S.K.sorunlar ? S.K.sorunlar(M) : []).forEach(o => { sor[o.tur] = (sor[o.tur] || 0) + 1; });
  return {
    birim: M.birim, birimKaynak: M.birimKaynak || 'açıklık', W: +M.W.toFixed(2), H: +M.H.toFixed(2), seg: an.n, ust: an.ustSay, parca: an.parca, tek: (an.parcalar || []).filter(p => p.tek).length,
    kalinlik: an.kalinlik.slice(0, 3).map(k => k.cm + ' cm'), bosluk: an.bosluk.length, tip, acik: an.acik.length,
    oda: oda.length, odaAdli: oda.filter(o => o.ad).length, odaA: +oda.reduce((s, o) => s + o.A, 0).toFixed(1),
    odalar: oda.map(o => o.isim + ' ' + o.A.toFixed(1) + (o.kapali === false ? ' (açık)' : '')).sort(), ozel, sorun: sor, sure
  };
}
const satirlar = [], sonuc = {};
for (const k of kaynaklar()) {
  const y = coz(yeni, k), e = eski ? coz(eski, k) : null; sonuc[k.ad] = y;
  satirlar.push({ k, e, y });
}
const fark = (a, b) => JSON.stringify(a) === JSON.stringify(b) ? '' : ' ◀';
let md = '# Mimari analiz: eski (v127) ve yeni algoritma karşılaştırması\n\nÜretim: `node mimari_rapor.js`. Dosyalar `altin/dxf/` (örnek ve test çizimleri) ve yerelde kullanıcının mimari planı (pakete konmaz).\n\n';
for (const { k, e, y } of satirlar) {
  md += '## ' + k.ad + '\n\n';
  if (y.hata) { md += 'Yeni: HATA ' + y.hata + '\n\n'; continue; }
  md += '| Ölçüt | Eski | Yeni |\n|---|---|---|\n';
  const alan = [['Birim (kaynak)', o => o.birim + (o.birimKaynak ? ' (' + o.birimKaynak + ')' : '')], ['Çizim ölçüsü (m)', o => o.W + ' × ' + o.H], ['Çizgi / üst üste', o => o.seg + ' / ' + o.ust],
    ['Duvar parçası (tek çizgili)', o => o.parca + ' (' + (o.tek || 0) + ')'], ['Baskın kalınlık', o => o.kalinlik.join(', ')], ['Açıklık', o => o.bosluk + ' ' + JSON.stringify(o.tip)],
    ['Açık duvar ucu', o => o.acik], ['Oda (adlı) / toplam alan m²', o => o.oda + ' (' + o.odaAdli + ') / ' + o.odaA], ['Özel eleman', o => JSON.stringify(o.ozel || {})], ['Geometri sorunu', o => JSON.stringify(o.sorun || {})], ['Süre (ms)', o => o.sure]];
  alan.forEach(([ad, f]) => { const a = e && !e.hata ? String(f(e)) : '—', b = String(f(y)); md += '| ' + ad + ' | ' + a + ' | ' + b + (a !== b && e ? ' ◀' : '') + ' |\n'; });
  if (!k.yerel) md += '\nOdalar (yeni): ' + y.odalar.join(' · ') + '\n';
  if (e && !e.hata && JSON.stringify(e.odalar) !== JSON.stringify(y.odalar) && !k.yerel) md += '\nOdalar (eski): ' + e.odalar.join(' · ') + '\n';
  md += '\n';
}
fs.writeFileSync(path.join(__dirname, 'altin/mimari_rapor.md'), md);
if (process.argv[2] === 'kaydet') { const s = {}; Object.keys(sonuc).filter(k => !/\(yerel\)/.test(k)).forEach(k => { s[k] = sonuc[k]; delete s[k].sure; }); fs.writeFileSync(path.join(__dirname, 'altin/mimari_beklenen.json'), JSON.stringify(s, null, 1)); console.log('kaydedildi'); }
for (const { k, e, y } of satirlar) console.log(k.ad.padEnd(34), y.hata ? 'HATA ' + y.hata : 'açıklık ' + y.bosluk + ' ' + JSON.stringify(y.tip) + ' oda ' + y.oda + ' parça ' + y.parca + ' ' + JSON.stringify(y.ozel) + ' ' + JSON.stringify(y.sorun) + (e && !e.hata ? fark({ b: e.bosluk, t: e.tip, o: e.odalar }, { b: y.bosluk, t: y.tip, o: y.odalar }) : ''));
