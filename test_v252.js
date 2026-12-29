// v252 (kullanıcı onayı, 29.12.2026): daire panosu girişi yük akımından küçük olmaz; şantiyede topraklama iletkeni besleme kesitine göre
process.chdir(__dirname); const fs = require('fs'), H = require('./calc.js'), S = require('./sema.js');
let ok = 0, ht = 0; const T = (a, k, x) => { if (k) ok++; else { ht++; console.log('HATA', a, x === undefined ? '' : JSON.stringify(x).slice(0, 500)); } };
// 1) bütün örneklerde ve taranan güçlerde I_B ≤ pano girişi < sayaç önü ≤ ana
let ref = null; fs.readdirSync('altin/projeler').forEach(f => { const j = JSON.parse(fs.readFileSync('altin/projeler/' + f)), P = j.proje || j, R = H.hesapla(P); if (!R.secicilik) return; if (/03_villa/.test(f)) ref = P;
  R.secicilik.satirlar.forEach((q, i) => { if (q.mevcut || !q.pano) return; const o = R.icmal[i]; T(f + ' ' + o.ad, q.pano >= o.I - 1e-6 || q.seviye === 'KRİTİK', [o.I, q]); }); });
[['Monofaze', 2000, 4900], ['Trifaze', 6000, 60000]].forEach(([fz, a, b]) => { for (let w = a; w <= b; w += (b - a) / 14) { const P = JSON.parse(JSON.stringify(ref)); P.aboneler = [Object.assign({}, P.aboneler[0], { sayacTipi: fz, sigorta: '', linyeler: [], hatlar: [] })];
  const g = P.aboneler[0]; Object.keys(g).forEach(k => { if (/^(kurulu|talep|guc)$/i.test(k)) delete g[k]; }); g.linyeler = [{ no: '1', ad: 'Yük', guc: w, faz: fz === 'Trifaze' ? 'RST' : 'R', adet: 1 }]; let R; try { R = H.hesapla(P); } catch (e) { T('hesap', 0, e.message); return; }
  const o = R.icmal[0], q = R.secicilik.satirlar[0]; if (!q || !q.pano || !o.I) continue; T(fz + ' ' + Math.round(w), q.pano >= o.I - 1e-6 && q.pano < q.sayac && (!q.ana || q.sayac < q.ana), [o.I, q.zincir, q.sorun]); } });
// elle küçük girilen sayaç sigortası gizlenmez
{ const P = JSON.parse(JSON.stringify(ref)), R0 = H.hesapla(P), I = R0.icmal[0].I, st = [16, 20, 25, 32, 40, 50, 63, 80].find(x => x >= I); P.aboneler[0].sigorta = '1x' + st; const q = H.hesapla(P).secicilik.satirlar[0]; T('elle küçük sayaç sigortası söylenir', q.seviye === 'KRİTİK' && /yük akımı/.test(q.sorun.join()), q); }
// 2) şantiye topraklama iletkeni
const snt = (kesit, pe) => { const P = { tur: H.SNT_TUR, aboneler: [], agb: { kesit, parselDisi: 20 }, snt: { linyeler: [{ ad: 'Vinç', guc: 20000, faz: 'RST' }], peKesit: pe } }, R = H.hesapla(P); return { s: R.snt, y: S.sntCiz ? S.sntCiz(P, R).filter(e => e.t === 'T').map(e => e.s) : null }; };
[['4x6', 6], ['4x10', 10], ['4x16', 16], ['4x25', 16], ['4x35', 16], ['4x50', 25], ['4x95', 50]].forEach(([k, b]) => { const r = snt(k); T('PE ' + k, r.s.peS === b && r.s.peOk, [r.s.peS, b]); if (r.y) T('paftada ' + k, r.y.filter(s => s === '1x' + b + ' mm² NYY').length === 2, r.y.filter(s => /NYY/.test(s))); });
{ const r = snt('4x50', 10).s; T('elle küçük girilen uyarılır', r.peS === 10 && r.uyari.some(u => /Topraklama iletkeni/.test(u)), r.uyari); }
console.log(ok + ' geçti, ' + ht + ' hata'); process.exit(ht ? 1 : 0);
