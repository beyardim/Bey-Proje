// gece 2026-12-30, iş 8: "Tesisatı kur" hızlandı; hızlı yollar eski hesapla aynı sonucu verir ve kurulan plan kötüleşmez
const O = require('./gece/kur_olc.js'), K = require('./kat.js'), X = require('./linyele.js'), D = require('./tesisat_duzen.js'); let n = 0, kal = 0;
const ok = (ad, b, ek) => { n++; if (!b) kal++; console.log((b ? '  ✓ ' : '  ✗ ') + ad + (b ? '' : ' → ' + JSON.stringify(ek))); };
let toh = 7; const rs = () => (toh = (toh * 1103515245 + 12345) % 2147483648) / 2147483648;

// en yakın duvar: kutu elemesi hiçbir duvarı kaçırmaz (düz hesapla 4000 rastgele nokta)
['v200_alti_oda', 'l_daire'].forEach(ad => { const Mi = O.mi(ad), W = K.duvarlar(Mi); let fark = 0, bulunan = 0;
  for (let i = 0; i < 4000; i++) { const x = rs() * (Mi.W + 2) - 1, y = rs() * (Mi.H + 2) - 1, mx = i % 3 ? undefined : 0.25; let en = null, ed = mx == null ? 0.8 : mx;
    W.forEach(s => { const dx = s[2] - s[0], dy = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / (s[4] * s[4]))), d = Math.hypot(x - s[0] - t * dx, y - s[1] - t * dy); if (d < ed - 1e-12) { ed = d; en = s; } });
    const r = K.enYakinDuvar(Mi, x, y, mx); if (r) bulunan++; if (!!r !== !!en || r && Math.abs(r.d - ed) > 1e-9) fark++; }
  ok(ad + ': en yakın duvar düz hesapla aynı', !fark && bulunan > 200, [fark, bulunan]); });

// kurulan plan: gece ölçüsünden kötü değil (kesişme, lamba kesişmesi, ters sıra, kopuk, boy)
[['v200_alti_oda', 3, 1, 3, 158.5], ['dukkan', 3, 0, 0, 63.5]].forEach(z => { const r = O.kur(z[0]), s = r.sonuc; ok(z[0] + ': kesişme ' + s.kes + ', lamba ' + s.lam + ', ters ' + s.ters + ', boy ' + s.boy + ' m', s.kes <= z[1] && s.lam <= z[2] && s.ters <= z[3] && s.boy <= z[4] && !s.kopuk && !s.islak && !s.dis, s);
  // pano gövdesi denetimi: yarı genişlik dışarıdan verilince de aynı
  const pl = r.pl, Y = X.panoYari(pl) - 0.02; let fark = 0, ic = 0; for (let i = 0; i < 2000; i++) { const a = [pl.pano.x + rs() * 1.6 - 0.8, pl.pano.y + rs() * 1.6 - 0.8], b = i % 2 ? [a[0], pl.pano.y + rs() * 1.6 - 0.8] : [pl.pano.x + rs() * 1.6 - 0.8, a[1]], u = X.govdeden(pl, a, b), v = X.govdeden(pl, a, b, Y); if (u) ic++; if (u !== v) fark++; }
  ok(z[0] + ': pano gövdesi denetimi aynı', !fark && ic > 50, [fark, ic]);
  // güzergâh belleği: aynı plan durumu yeniden sorulunca baştan hesaplanmaz, araya giren on durum onu silmez
  if (z[0] === 'dukkan') { const kop = () => { const p = JSON.parse(JSON.stringify(pl)); delete p.cad; return p; }, pr = undefined, t1 = D.topoloji(kop(), r.Mi, pr); for (let i = 1; i <= 10; i++) { const p = kop(); p.semboller[0].x += i * 0.001; D.topoloji(p, r.Mi, pr); } ok('güzergâh belleği on durum sonra da tutuyor', D.topoloji(kop(), r.Mi, pr) === t1); } });
console.log(kal ? kal + ' HATA' : 'Hepsi geçti (' + n + ')'); process.exit(kal ? 1 : 0);
