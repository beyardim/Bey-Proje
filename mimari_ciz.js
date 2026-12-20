// Mimari analiz görseli (geliştirme): çizgiler gri, duvar parçaları siyah (tek çizgili mavi), açıklıklar (kapı yeşil, pencere turuncu, boşluk kırmızı),
// odalar (ad + alan), özel elemanlar (mor), sorunlar (kırmızı daire). node mimari_ciz.js <dxf|_mim_.json> <çıktı.html> [eski]
const fs = require('fs'), [, , G, OUT, ESKI] = process.argv;
const K = require(ESKI ? './kat.v127.js' : './kat.js'), P = require('./plan.js');
let M; if (/\.dxf$/i.test(G)) M = K.mimariHazirla(P.oku(fs.readFileSync(G), { geometri: true }), ''); else { const d = JSON.parse(fs.readFileSync(G)); M = K.ac(typeof d.veri === 'string' ? JSON.parse(d.veri) : d.veri); }
const an = K.analiz(M), oda = K.odalar(M), s = 1400 / Math.max(M.W, M.H), H = M.H;
const X = x => (x * s + 20).toFixed(1), Y = y => ((H - y) * s + 20).toFixed(1);
let g = '';
for (let i = 0; i < M.seg.length; i += 5) g += `<line x1="${X(M.seg[i])}" y1="${Y(M.seg[i + 1])}" x2="${X(M.seg[i + 2])}" y2="${Y(M.seg[i + 3])}" stroke="#ccc" stroke-width=".7"/>`;
an.parcalar.forEach(p => { const ux = Math.cos(p.a), uy = Math.sin(p.a); [p.s1, p.s2]; const ax = ux * p.s1 - uy * p.o, ay = uy * p.s1 + ux * p.o, bx = ux * p.s2 - uy * p.o, by = uy * p.s2 + ux * p.o;
  g += `<line x1="${X(ax)}" y1="${Y(ay)}" x2="${X(bx)}" y2="${Y(by)}" stroke="${p.tek ? '#2563eb' : '#111'}" stroke-width="${Math.max(2, p.t * s * 0.6)}" opacity=".55"/>`; });
oda.forEach(o => { g += `<rect x="${X(o.x1)}" y="${Y(o.y2)}" width="${((o.x2 - o.x1) * s).toFixed(1)}" height="${((o.y2 - o.y1) * s).toFixed(1)}" fill="#22c55e" opacity=".07"/><text x="${X(o.x)}" y="${Y(o.y)}" font-size="13" text-anchor="middle" fill="#166534">${o.isim} ${o.A.toFixed(1)}</text>`; });
const R = { kapi: '#16a34a', pencere: '#ea580c', bosluk: '#dc2626' };
an.bosluk.forEach(b => { const ux = Math.cos(b.a), uy = Math.sin(b.a); g += `<line x1="${X(b.x - ux * b.w / 2)}" y1="${Y(b.y - uy * b.w / 2)}" x2="${X(b.x + ux * b.w / 2)}" y2="${Y(b.y + uy * b.w / 2)}" stroke="${R[b.tip] || '#dc2626'}" stroke-width="7" opacity=".8"/>`; });
(an.ozel || []).forEach(o => { g += `<rect x="${X(o.x1)}" y="${Y(o.y2)}" width="${((o.x2 - o.x1) * s).toFixed(1)}" height="${((o.y2 - o.y1) * s).toFixed(1)}" fill="none" stroke="#9333ea" stroke-width="2.5"/><text x="${X(o.x1)}" y="${(+Y(o.y2) - 4)}" font-size="12" fill="#9333ea">${o.tip}</text>`; });
(K.sorunlar ? K.sorunlar(M) : []).forEach(o => { g += `<circle cx="${X(o.x)}" cy="${Y(o.y)}" r="9" fill="none" stroke="#dc2626" stroke-width="2"/>`; });
an.acik.forEach(p => { g += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3" fill="#dc2626"/>`; });
fs.writeFileSync(OUT, `<html><head><meta charset="utf-8"></head><body style="margin:0;background:#fff"><svg width="${M.W * s + 40}" height="${M.H * s + 40}" font-family="sans-serif">${g}</svg></body></html>`);
