// gece 2026-12-31: taşınan sembolde kopuk hat, yeni boş uç, eğri hat kalmaz (yakın iki anahtar dahil)
const D = require('./gece/tasima_dene.js'); let ok = 0, ht = 0; const T = (a, k, x) => { if (k) ok++; else { ht++; console.log('HATA', a, x === undefined ? '' : JSON.stringify(x).slice(0, 600)); } };
['v202_anahtar', 'villa'].forEach(f => { const o = D.dene(f, [-1.2, -0.3, 0.15, 0.3, 1.2]); T(f + ': kopuk yok', !o.kopuk, o.liste); T(f + ': eğri yok', !o.egri, o.liste); T(f + ': boş uç yok (iki anahtar üst üste konmadıkça)', o.uc <= (f === 'villa' ? 1 : 0), o.liste); });
console.log(ok + ' geçti, ' + ht + ' hata'); process.exit(ht ? 1 : 0);
