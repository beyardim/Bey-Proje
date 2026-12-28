// Deneme PDF'leri: uydurma v229_iki_ayna planından. node altin/pdf/uret.js  (elle PDF: katman adı (OCG), yay, ölçü yazısı, antet ve sığdırılmış ölçek denenebilsin)
const fs = require('fs'), P = require('../../plan.js'), K = require('../../kat.js'), g = P.oku(fs.readFileSync(__dirname + '/../dxf/v229_iki_ayna.dxf'), { geometri: true }), M = K.mimariHazirla(g), f = M.f;
const A = Buffer.from.bind(Buffer), W = 1684, H = 842;
function uret(ad, n, katmanli, o) {
  o = o || {}; const s = f / (n * 0.0254 / 72), X = x => (60 + (x - M.kx) * s).toFixed(3), Y = y => (200 + (y - M.ky) * s).toFixed(3), kat = {}, sem = new Set(); g.semboller.forEach((q, i) => sem.add(i));
  g.cizgiler.forEach(c => { if (c[5] >= 0) return; (kat[c[4]] = kat[c[4]] || []).push(X(c[0]) + ' ' + Y(c[1]) + ' m ' + X(c[2]) + ' ' + Y(c[3]) + ' l S'); });
  const ad_ = Object.keys(kat), lat = t => String(t).replace(/[ğĞıİşŞ]/g, c => ({ 'ğ': 'g', 'Ğ': 'G', 'ı': 'i', 'İ': 'I', 'ş': 's', 'Ş': 'S' }[c])).replace(/[()\\]/g, '\\$&'); let c = '';
  ad_.forEach((k, i) => { c += (katmanli ? '/OC /K' + i + ' BDC\n' : '') + (0.2 + i * 0.3).toFixed(1) + ' w 0 0 0 RG\n' + kat[k].join('\n') + '\n' + (katmanli ? 'EMC\n' : ''); });
  g.yazilar.forEach(y => { c += 'BT /F1 ' + Math.max(4, (y.h || 20) * s).toFixed(2) + ' Tf ' + X(y.x) + ' ' + Y(y.y) + ' Td (' + lat(y.s) + ') Tj ET\n'; });
  // ölçü çizgileri: planın altında, cm yazılı
  [0, 120, 350, 500, 865].forEach((a, i, L) => { if (!i) return; const x1 = M.kx + L[i - 1] / 100 / f, x2 = M.kx + a / 100 / f, y = M.ky - 0.6 / f, t = String(a - L[i - 1]); c += '0.1 w ' + X(x1) + ' ' + Y(y) + ' m ' + X(x2) + ' ' + Y(y) + ' l S\nBT /F1 7 Tf ' + ((+X(x1) + +X(x2)) / 2 - t.length * 1.95).toFixed(2) + ' ' + (+Y(y) + 2).toFixed(2) + ' Td (' + t + ') Tj ET\n'; });
  c += '1 w 20 20 1644 802 re S 1293 20 371 120 re S\nBT /F1 12 Tf 1313 100 Td (OLCEK: 1/' + (o.yazi || n) + ') Tj ET\nBT /F1 12 Tf 1313 70 Td (DENEME PLANI) Tj ET\n';
  const N = ad_.length, ob = ['<</Type/Catalog/Pages 2 0 R' + (katmanli ? '/OCProperties<</OCGs[' + ad_.map((_, i) => (6 + i) + ' 0 R').join(' ') + ']/D<</Order[' + ad_.map((_, i) => (6 + i) + ' 0 R').join(' ') + ']>>>>' : '') + '>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + W + ' ' + H + ']' + (o.don ? '/Rotate ' + o.don : '') + '/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>' + (katmanli ? '/Properties<<' + ad_.map((_, i) => '/K' + i + ' ' + (6 + i) + ' 0 R').join(' ') + '>>' : '') + '>>>>', null, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>'].concat(katmanli ? ad_.map(k => '<</Type/OCG/Name(' + lat(k) + ')>>') : []);
  const z = require('zlib').deflateSync(A(c, 'latin1')); let b = [A('%PDF-1.5\n')], yer = [], L = b[0].length; const ek = q => { b.push(q); L += q.length; };
  ob.forEach((q, i) => { yer.push(L); ek(A((i + 1) + ' 0 obj\n')); if (i === 3) { ek(A('<</Filter/FlateDecode/Length ' + z.length + '>>stream\n')); ek(z); ek(A('\nendstream')); } else ek(A(q, 'latin1')); ek(A('\nendobj\n')); });
  const xr = L; ek(A('xref\n0 ' + (ob.length + 1) + '\n0000000000 65535 f \n' + yer.map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer<</Size ' + (ob.length + 1) + '/Root 1 0 R>>\nstartxref\n' + xr + '\n%%EOF'));
  fs.writeFileSync(__dirname + '/' + ad + '.pdf', Buffer.concat(b));
}
uret('plan_katmanli', 50, true); uret('plan_sigdirilmis', 70.7, false, { yazi: 50 }); uret('plan_donuk', 50, true, { don: 90 });
console.log('ok', M.W.toFixed(2), M.H.toFixed(2));
