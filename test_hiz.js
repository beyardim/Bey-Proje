process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
// Hız iyileştirmeleri (v132) sonuç değiştirmez mi? Her hızlandırılmış parça, önceki (yavaş) yöntemle aynı sonucu vermeli.
//  A) çizgi ızgarası: sorgu kutusuna değebilecek her çizgi listede (eksik yok), sıralı ve tekrarsız
//  B) yolBul: tampon yeniden kullanımı (damga) — önceki tam-ayırmalı Dijkstra ile aynı yol, ızgara boyu değişse de
//  C) maliyet: taban önbelleği — önceki her-çağrıda-hesap ile Float32 düzeyinde aynı; dönen dizi değiştirilse önbellek bozulmaz
//  D) analiz + odalar: 6×6 çoğaltılmış planlarda v131 (hızlandırma öncesi) kat.js ile aynı (kayıtlı özetler)
//  E) güzergâh: aynı planlarda otomatik linye ve linyeler() çıktısı v131 ile aynı (kayıtlı özetler)
//  F) sayı biçimi: saklanan Intl.NumberFormat = toLocaleString
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const uret = process.argv[2] === 'uret';   // uret: beklenen özetleri yazar (KAT=<v131 kat.js yolu> ile)
const K = require(process.env.KAT ? path.resolve(process.env.KAT) : path.join(__dirname, 'kat.js')), P = require(path.join(__dirname, 'plan.js'));
let ok = 0, hata = 0;
const t = (ad, k, ek) => { if (k) ok++; else { hata++; console.log('HATA', ad, ek == null ? '' : ek); } };
const ozet = s => crypto.createHash('md5').update(s).digest('hex');
let tohum = 12345; const rnd = () => { tohum = (tohum * 1103515245 + 12345) % 2147483648; return tohum / 2147483648; };

// ---- A) çizgi ızgarası
if (!uret) {
  const n = 3000, S = new Float64Array(n * 5);
  for (let i = 0; i < n; i++) { const x = rnd() * 80, y = rnd() * 60, a = rnd() * Math.PI, L = rnd() < 0.1 ? rnd() * 40 : rnd() * 3; S.set([x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, 0], i * 5); }
  for (const g of [0, 0.001, 0.01]) {
    const I = K._cizgiIzgara(S, n, 1, g); let eksik = 0, sirasiz = 0;
    for (let q = 0; q < 300; q++) {
      const x1 = rnd() * 80, y1 = rnd() * 60, x2 = x1 + rnd() * 4, y2 = y1 + rnd() * 4, l = I.kutuda(x1, y1, x2, y2), set = new Set(l);
      for (let k = 1; k < l.length; k++) if (l[k] <= l[k - 1]) sirasiz++;
      for (let i = 0; i < n; i++) {
        const a = S[i * 5], b = S[i * 5 + 1], c = S[i * 5 + 2], d = S[i * 5 + 3], e = g * Math.hypot(c - a, d - b);
        const deg = Math.min(a, c) - e <= x2 && Math.max(a, c) + e >= x1 && Math.min(b, d) - e <= y2 && Math.max(b, d) + e >= y1;
        if (deg && !set.has(i)) eksik++;
      }
    }
    t('ızgara (genişletme ' + g + '): kutuya değen her çizgi listede', eksik === 0, eksik);
    t('ızgara (genişletme ' + g + '): sıralı, tekrarsız', sirasiz === 0, sirasiz);
  }
}

// ---- B) yolBul: önceki yöntem (her çağrıda yeni dizi) ile aynı yol
function yolBulEski(iz, m, bas, agacH, donus) {
  const N = iz.N, nx = iz.nx, D = new Float64Array(N * 4).fill(Infinity), ata = new Int32Array(N * 4).fill(-1), Y = new K._Yigin(), adim = [1, nx, -1, -nx];
  for (let y0 = 0; y0 < 4; y0++) { D[bas * 4 + y0] = 0; Y.ekle(0, bas * 4 + y0); }
  let hedef = -1, say = 0;
  while (Y.k.length) {
    const s = Y.al(), dk = Y.sk; if (dk > D[s]) continue;
    const c = s >> 2, yn = s & 3; if (agacH[c]) { hedef = s; break; } if (++say > 4 * N) break;
    const i = c % nx;
    for (let y2 = 0; y2 < 4; y2++) {
      if ((y2 === 0 && i === nx - 1) || (y2 === 2 && i === 0)) continue;
      const c2 = c + adim[y2]; if (c2 < 0 || c2 >= N) continue;
      const nd = dk + m[c2] + (y2 !== yn && c !== bas ? donus : 0), s2 = c2 * 4 + y2;
      if (nd < D[s2]) { D[s2] = nd; ata[s2] = s; Y.ekle(nd, s2); }
    }
  }
  if (hedef < 0) return null; const yol = []; let s3 = hedef; while (s3 >= 0) { yol.push(s3 >> 2); s3 = ata[s3]; } return yol;
}
if (!uret) {
  let fark = 0, top = 0, tE = 0, tY = 0;
  for (const [nx, ny] of [[40, 30], [120, 90], [30, 20], [300, 300], [60, 50]]) {   // büyür, küçülür, büyür: tampon yeniden kullanımı
    const N = nx * ny, iz = { N, nx, ny }, m = new Float32Array(N);
    for (let c = 0; c < N; c++) m[c] = rnd() < 0.08 ? 400 : 1 + Math.floor(rnd() * 4) * 0.12;
    for (let k = 0; k < 12; k++) {
      const ag = new Uint8Array(N); ag[Math.floor(rnd() * N)] = 1; if (k % 3 === 0) for (let j = 0; j < 30; j++) ag[Math.floor(rnd() * N)] = 1;
      const bas = Math.floor(rnd() * N), don = [3, 8, 18][k % 3];
      let t0 = process.hrtime.bigint(); const a = yolBulEski(iz, m, bas, ag, don); tE += Number(process.hrtime.bigint() - t0);
      t0 = process.hrtime.bigint(); const b = K._yolBul(iz, m, bas, ag, don); tY += Number(process.hrtime.bigint() - t0);
      top++; if (JSON.stringify(a) !== JSON.stringify(b)) fark++;
    }
  }
  t('yolBul: ' + top + ' rastgele aramada önceki yöntemle aynı yol', fark === 0, fark);
  console.log('  yolBul süre: önceki ' + (tE / 1e6).toFixed(0) + ' ms, yeni ' + (tY / 1e6).toFixed(0) + ' ms');
}

// ---- C) maliyet: önceki yöntem
function maliyetEski(iz, bant, tavan, dolu, takip) {
  const m = new Float32Array(iz.N), r = iz.res, b = Math.max(1, Math.round(bant / r));
  for (let c = 0; c < iz.N; c++) {
    const d = iz.dist[c];
    if (tavan) m[c] = 1; else m[c] = d === 0 ? (iz.kesin ? 400 : 40) : d === b ? 1 : d < b ? 1.12 + (b - d) * 0.1 : d === b + 1 ? 1.12 : 1.12 + Math.min(40, (d - b - 1) * 1.2 * (0.1 / r));
    if (iz.engel && iz.engel[c]) m[c] += 60;
    if (dolu && dolu[c]) { if (takip) m[c] *= 0.55; else m[c] += 0.35; }
    if (iz.ceza && iz.ceza[c]) m[c] += iz.ceza[c];
  }
  return m;
}
if (!uret) {
  let fark = 0, top = 0;
  for (const kesin of [true, false]) for (const res of [0.1, 0.15, 0.25]) {
    const N = 5000, iz = { N, res, kesin, dist: new Int16Array(N), engel: new Uint8Array(N) };
    for (let c = 0; c < N; c++) { iz.dist[c] = rnd() < 0.05 ? 999 : Math.floor(rnd() * 30); iz.engel[c] = rnd() < 0.03 ? 1 : 0; }
    const dolu = new Uint8Array(N), ceza = new Float32Array(N); for (let c = 0; c < N; c++) { dolu[c] = rnd() < 0.2 ? 1 : 0; ceza[c] = rnd() < 0.02 ? 25 : 0; }
    for (const bant of [0.1, 0.2, 0.3, 0.4]) for (const tavan of [false, true]) for (const dl of [null, dolu]) for (const tk of [false, true]) for (const cz of [null, ceza]) {
      iz.ceza = cz; const a = maliyetEski(iz, bant, tavan, dl, tk); iz.ceza = cz; const b = K._maliyet(iz, bant, tavan, dl, tk);
      top++; let ayni = a.length === b.length; for (let c = 0; ayni && c < N; c++) if (a[c] !== b[c] && !(isNaN(a[c]) && isNaN(b[c]))) ayni = false; if (!ayni) fark++;
      b[0] = -1;   // dönen diziyi bozmak önbelleği etkilememeli
    }
    iz.ceza = null;
  }
  t('maliyet: ' + top + ' bileşimde önceki yöntemle bit düzeyinde aynı', fark === 0, fark);
}

// ---- D/E) çoğaltılmış planlar: analiz, odalar, güzergâh
function cogalt(M, nx, ny) {
  const dx = M.W + 3, dy = M.H + 3, n = M.seg.length / 5, S = new Float64Array(n * 5 * nx * ny), Y = []; let k = 0;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    for (let s = 0; s < n; s++) { S[k++] = M.seg[s * 5] + i * dx; S[k++] = M.seg[s * 5 + 1] + j * dy; S[k++] = M.seg[s * 5 + 2] + i * dx; S[k++] = M.seg[s * 5 + 3] + j * dy; S[k++] = M.seg[s * 5 + 4]; }
    (M.yazilar || []).forEach(y => Y.push(Object.assign({}, y, { x: y.x + i * dx, y: y.y + j * dy })));
  }
  return Object.assign({}, M, { seg: S, yazilar: Y, W: nx * dx - 3, H: ny * dy - 3, katmanlar: M.katmanlar.map(q => Object.assign({}, q, { n: q.n * nx * ny })) });
}
const BEKLENEN = uret ? {} : JSON.parse(fs.readFileSync(path.join(__dirname, 'altin/hiz_beklenen.json'), 'utf8'));   // v131 kat.js ile üretildi (altin/hiz_uret.js)
const yeniB = {};
for (const f of ['kat_mimari.dxf', 'test_mimari.dxf', 'sentetik_tek_m.dxf']) {
  const M0 = K.mimariHazirla(P.oku(fs.readFileSync(path.join(__dirname, 'altin/dxf', f)), { geometri: true }), ''), M = cogalt(M0, 6, 6);
  let t0 = Date.now(); const an = K.analiz(M); const tA = Date.now() - t0;
  t0 = Date.now(); const O = K.odalar(M); const tO = Date.now() - t0;
  const oA = ozet(JSON.stringify({ b: an.bosluk, p: an.parca, o: an.ozel })), oO = ozet(JSON.stringify(O.map(o => [o.isim, o.A, o.x1, o.y1, o.x2, o.y2])));
  const pl = { id: 'h1', semboller: [], pano: { x: M.W / 2, y: M.H / 2 } };
  O.forEach(o => { const y = K.odaYerlesim(M, o, 2, 3); (y.p || []).forEach(p => pl.semboller.push({ t: 'lamba', x: p[0], y: p[1] })); });
  K.otoLinye(pl); t0 = Date.now(); const L = K.linyeler(pl, {}, M); const tL = Date.now() - t0;
  const oL = ozet(JSON.stringify(L.map(l => [l.no, l.L, l.Lu, (l.rota || {}).yollar])));
  yeniB[f] = { analiz: oA, odalar: oO, linye: oL, oda: O.length, sembol: pl.semboller.length };
  console.log('  ' + f + ' ×36: ' + M.seg.length / 5 + ' çizgi, ' + O.length + ' oda, ' + pl.semboller.length + ' armatür, ' + L.length + ' linye · analiz ' + tA + ' ms, odalar ' + tO + ' ms, linyeler ' + tL + ' ms');
  if (!uret) {
    const B = BEKLENEN[f] || {};
    t(f + ': analiz (boşluk, parça, özel eleman) v131 ile aynı', B.analiz === oA, oA);
    t(f + ': odalar v131 ile aynı', B.odalar === oO, oO);
    t(f + ': güzergâh ve kablo boyları v131 ile aynı', B.linye === oL, oL);
  }
}
if (uret) { fs.writeFileSync(path.join(__dirname, 'altin/hiz_beklenen.json'), JSON.stringify(yeniB, null, 1)); console.log('altin/hiz_beklenen.json yazıldı'); }

// ---- F) sayı biçimi
if (!uret) {
  const B = {}, yeni = (n, d) => { d = d || 0; return (B[d] = B[d] || new Intl.NumberFormat('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d })).format(Number(n)); };
  const eski = (n, d) => Number(n).toLocaleString('tr-TR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  let fark = 0; for (const n of [0, -0, 1.005, 2.5, 1234567.891, -12.5, 0.5, '3.4', '12', 1e21, -1e-7, 99999.995]) for (const d of [0, 1, 2, 3, undefined]) if (yeni(n, d) !== eski(n, d)) fark++;
  for (let i = 0; i < 2000; i++) { const n = (rnd() - 0.5) * 1e6, d = i % 4; if (yeni(n, d) !== eski(n, d)) fark++; }
  t('sayı biçimi: saklanan biçimleyici = toLocaleString', fark === 0, fark);
}
console.log(ok + ' geçti, ' + hata + ' hata');
process.exitCode = hata ? 1 : 0;
