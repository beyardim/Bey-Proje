// Deneme: kitap_sekil_2_17 planına uydurma tefriş çizer. mutfak 0,17–4,23 x 6,98–10,47; banyo 0,17–2,83 x 5,33–6,88. o: { tezgah, evye, ocak, kuvet, dus, makine, klozet, blok }
const K = require('../kat.js'), P = require('../plan.js'), fs = require('fs');
exports.kur = (o, dosya) => {
  const g = P.oku(fs.readFileSync(__dirname + '/dxf/' + (dosya || 'kitap_sekil_2_17') + '.dxf'), { geometri: true }), at = new Set(); g.semboller.forEach((s, i) => at.add(i)); const M0 = K.mimariHazirla(Object.assign({}, g, { cizgiler: g.cizgiler.filter(c => !(c[5] >= 0)) })), f = M0.f, C = [], B = [];
  const kat = o.katman || 'TEFRIS'; let sem = -1; const L = (a, b, c, d) => C.push([a / f + M0.kx, b / f + M0.ky, c / f + M0.kx, d / f + M0.ky, kat, sem]), R = (a, b, c, d) => { L(a, b, c, b); L(c, b, c, d); L(c, d, a, d); L(a, d, a, b); }, D = (x, y, r) => { for (let i = 0; i < 12; i++) L(x + r * Math.cos(i * Math.PI / 6), y + r * Math.sin(i * Math.PI / 6), x + r * Math.cos((i + 1) * Math.PI / 6), y + r * Math.sin((i + 1) * Math.PI / 6)); };
  const blok = (ad, fn) => { if (o.blok) { sem = B.length; B.push({ ad, x: 0, y: 0, ust: -1, katman: '0', attr: {}, derinlik: 0 }); } fn(); sem = -1; };
  if (o.tezgah) { L(0.8, 6.98, 0.8, 10.47); }   // sol duvar boyunca 60 cm
  if (o.evye) blok('EVYE_80', () => { R(0.27, 7.5, 0.72, 8.3); R(0.32, 7.55, 0.67, 7.9); D(0.5, 7.72, 0.04); });
  if (o.ocak) blok('OCAK 4 GOZ', () => { R(0.25, 9.3, 0.75, 9.88); D(0.38, 9.45, 0.09); D(0.62, 9.45, 0.07); D(0.38, 9.73, 0.07); D(0.62, 9.73, 0.09); });
  if (o.kuvet) blok('Küvet 170x70', () => { R(0.17, 6.18, 1.87, 6.88); R(0.25, 6.26, 1.79, 6.8); D(0.45, 6.53, 0.03); });
  if (o.onCizgi) L(0.87, 5.33, 0.87, 6.88);   // yalnız ön kenar: duvardan duvara
  if (o.dus) blok('dus teknesi', () => { R(0.17, 5.98, 1.07, 6.88); L(0.17, 5.98, 1.07, 6.88); L(0.17, 6.88, 1.07, 5.98); });
  if (o.klozet) blok('KLOZET', () => { R(2.1, 6.68, 2.5, 6.88); R(2.13, 6.3, 2.47, 6.68); });
  const g2 = Object.assign({}, g, { cizgiler: g.cizgiler.filter(c => !(c[5] >= 0)).map(c => c.slice(0, 5).concat(-1)).concat(C), semboller: B, yayNesne: g.yayNesne.filter(a => !(a.sem >= 0)) }), M = K.mimariHazirla(g2, M0.birim), Mo = K.ac(JSON.parse(JSON.stringify(K.sikistir(M, true)))), Mi = K.temizle(Mo, { mod: 'yok', gizli: o.gizli ? [kat] : [], duvar: true, aciklik: true, kat: {} });
  return { M, Mo, Mi, pl: { id: 't', ad: 't', H: 2.8, stil: 'proje', numara: 'sag', profil: null, pano: null, semboller: [] } };
};
