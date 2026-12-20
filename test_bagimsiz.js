process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
// Bağımsız doğrulama (v133, görev §14): calc.js sonuçları, Python ile ayrı hesaplanmış beklenen değerlerle (altin/bagimsiz.py →
// altin/bagimsiz_beklenen.json) her kalemin kendi toleransıyla karşılaştırılır. Girdiler test_dogrulama.js ile aynı.
// Ayrıca test_dogrulama.js'teki elle yazılmış sabitler (ör. Ng = 4,0238) Python değeriyle tutarlı mı diye bakılır.
const path = require('path'), fs = require('fs');
const H = require(path.join(__dirname, 'calc.js'));
const B = JSON.parse(fs.readFileSync(path.join(__dirname, 'altin/bagimsiz_beklenen.json'), 'utf8')).kalemler;
let ok = 0, hata = 0; const satir = [];
function bak(ad, bulunan) {
  const k = B[ad]; if (!k) { hata++; console.log('HATA beklenen yok:', ad); return; }
  let g;
  if (k.tol == null) g = bulunan === k.deger;
  else if (k.tol === 0) g = bulunan === k.deger;
  else g = Math.abs(bulunan - k.deger) / Math.max(Math.abs(k.deger), 1e-12) * 100 <= k.tol;
  if (g) ok++; else { hata++; console.log('HATA', ad, 'program', bulunan, 'bağımsız', k.deger, 'tolerans %', k.tol); }
  satir.push([ad, bulunan, k.deger, k.tol]);
}
const L = (a, adet, guc, sig, faz) => ({ aciklama: a, adet, guc, sigorta: sig, faz: faz || '' });
const temel = () => ({ ad: 'T', tur: 'Yeni abonelik', aboneler: [{ ad: 'NT-1', durum: 'Yeni', cins: 'KONUT', hatlar: [L('Priz', 6, 1800, 16)] }] });

{ const p = temel(); p.yildirim = { L: 20, W: 12, H: 18, Td: 40 }; const y = H.hesapla(p).yildirim;
  bak('yildirim.Ng', y.Ng); bak('yildirim.Ae', y.Ae); bak('yildirim.Nd', y.Nd); bak('yildirim.Nc', y.Nc); bak('yildirim.E', y.E); bak('yildirim.gerekli', y.gerekli); bak('yildirim.seviye', y.seviye);
  const q = temel(); q.yildirim = { L: 8, W: 6, H: 6, Td: 20 }; bak('yildirim.kucuk.gerekli', H.hesapla(q).yildirim.gerekli); }
{ const p = temel(); p.aydinlatma = [{ mahal: 'Ofis', a: 6, b: 4, H: 3, E: 500, phi: 3300, W: 36, eta: 0.6 }]; const a = H.hesapla(p).aydin.satirlar[0];
  bak('aydinlatma.A', a.A); bak('aydinlatma.h', a.h); bak('aydinlatma.k', a.k); bak('aydinlatma.n', a.n); bak('aydinlatma.P', a.P); }
{ const p = temel(); p.aboneler.push({ ad: 'DK-1', durum: 'Yeni', cins: 'DÜKKAN', hatlar: [L('Motor', 1, 30000, 63, 'RST')] }); const k = H.hesapla(p).komp;
  bak('komp.Qc', k.Qc); bak('komp.gerekli', k.gerekli);
  const q = temel(); q.aboneler.push({ ad: 'DK-2', durum: 'Yeni', cins: 'DÜKKAN', hatlar: [L('Motor', 1, 20000, 40, 'RST')] }); bak('komp.20kW.gerekli', H.hesapla(q).komp.gerekli); }
{ const p = { ad: 'S', tur: H.SNT_TUR, aboneler: [], agb: { kesit: '4x6', kablo: 'NYY', parselDisi: '30', parselIci: '20' }, snt: { linyeler: [{ ad: 'Vibratör', guc: '1100', faz: 'RST', sigorta: '' }, { ad: 'Priz', guc: '300', faz: 'R', sigorta: '' }], rho: 100, elL: 3.5, elD: 20, elN: 2, kakrMa: 30 } };
  const s = H.hesapla(p).snt;
  bak('snt.I1', s.linyeler[0].I); bak('snt.I2', s.linyeler[1].I); bak('snt.I', s.I); bak('snt.du', s.du1); bak('snt.Rk', s.top.Rk); bak('snt.Re1', s.top.Re1); bak('snt.Re', s.top.Re); }
{ const p = { ad: 'A', tur: H.AGB_TUR, aboneler: [], agb: { kurulu: '79340', talep: '20698', kesit: '4x6', kablo: 'NYY', parselDisi: '10', parselIci: '20', sigorta: '40' } };
  const g = H.hesapla(p).agb; bak('agb.du', g.du); bak('agb.I', g.I);
  const q = JSON.parse(JSON.stringify(p)); q.agb.kablo = 'NAYY'; q.agb.kesit = '4x50'; bak('agb.du.al', H.hesapla(q).agb.du); }
{ const p = temel(); p.ayar = { ik3: 10 }; const k = H.hesapla(p).kaynak; bak('kd.Zs', k.Zs_mohm); bak('kd.ikKaynak', k.ikKaynak);
  const a = temel(); a.ayar = { trafoKVA: 630, uk: 4 }; const ka = H.hesapla(a).kaynak, sn = B['kd.630.sonsuz'].deger;
  if (ka.ikKaynak < sn && ka.ikKaynak > 0.9 * sn) ok++; else { hata++; console.log('HATA 630 kVA: program', ka.ikKaynak, 'sonsuz şebeke sınırı', sn); } }
{ bak('kablo.kappa', H.AYAR.k); bak('kablo.x', H.AYAR.xKablo);
  const p = temel(); p.ayar = { ik3: 10 }; const r = H.hesapla(p), k = r.kaynak;
  // Rk/L ve Xk/L oranları ayrı sabitlerle (κ = 56, x′ = 0,08): L ve S programın sonucundan, oran bağımsız
  const rOran = k.Rk / r.ana.L, beklR = 1000 / (B['kablo.kappa'].deger * r.ana.kesit);
  if (Math.abs(rOran - beklR) / beklR < 1e-4) ok++; else { hata++; console.log('HATA Rk/L', rOran, beklR); }
  if (Math.abs(k.Xk / r.ana.L - B['kablo.x'].deger) < 1e-9) ok++; else { hata++; console.log('HATA Xk/L', k.Xk / r.ana.L); }
  bak('kablo.L', r.ana.L); bak('kablo.S', r.ana.kesit); bak('kablo.Rk', k.Rk); bak('kablo.Xk', k.Xk); bak('kd.ikPano', k.ikPano); }
// test_dogrulama.js'teki elle yazılmış sabitler bağımsız değerle tutarlı mı (sabit yanlış yazılmışsa iki test birlikte yanılabilirdi)
{ const src = fs.readFileSync(path.join(__dirname, 'test_dogrulama.js'), 'utf8'), m = src.match(/yakin\('Yıldırım Ng', y\.Ng, ([\d.]+)\)/);
  if (m && Math.abs(+m[1] - B['yildirim.Ng'].deger) / B['yildirim.Ng'].deger * 100 <= 0.05) ok++; else { hata++; console.log('HATA test_dogrulama Ng sabiti', m && m[1]); } }
if (process.argv[2] === 'tablo') satir.forEach(s => console.log(s[0].padEnd(24), String(s[1]).padEnd(22), String(s[2]).padEnd(22), s[3] == null ? 'tam eşit' : '±%' + s[3]));
console.log(ok + ' geçti, ' + hata + ' hata');
process.exitCode = hata ? 1 : 0;
