/* Tesis Tek Hat (v219): fabrika, atölye, otel gibi tesislerin AG dağıtımı. Trafo ya da AG şebeke → ana pano → tali panolar → yükler.
   Hesap çekirdeği: talep, faz dağılımı, kablo kesiti, gerilim düşümü, kısa devre, koruma, kompanzasyon, malzeme. DOM'suz, Node'da test edilir (test_v219.js).
   Birimler: kW, A, m, mm², kA, mΩ. */
(function (root) {
  'use strict';
  var OG = typeof require === 'function' && typeof module !== 'undefined' ? require('./og.js') : root.TuelsanOG;
  var EK = typeof require === 'function' && typeof module !== 'undefined' ? require('./tesisek.js') : root.TuelsanTesisEk;
  var EITY = 'Elektrik İç Tesisleri Yönetmeliği', K = {
    iz: 'TS HD 60364-5-52 Çizelge B.52.2–B.52.5, B.52.10–B.52.13', kat: 'TS HD 60364-5-52 Çizelge B.52.14, B.52.15, B.52.17–B.52.19', du: EITY + ' md. 57', duHd: 'TS HD 60364-5-52 Çizelge G.52.1',
    kd: 'TS EN 60909-0', kor: 'TS HD 60364-4-43 md. 433.1', acma: 'TS HD 60364-4-41 md. 411.3.2, 411.4.4', tt: 'TS HD 60364-4-41 md. 411.5', kak: 'TS HD 60364-4-41 md. 411.3.3', sarj: 'TS HD 60364-7-722', pe: 'TS HD 60364-5-54 Çizelge 54.2', md52: EITY + ' md. 52', md27: EITY + ' md. 27', icu: 'TS HD 60364-4-43 md. 434.5.1', sec: 'TS HD 60364-5-53 md. 536', isil: 'TS HD 60364-4-43 md. 434.5.2, Çizelge 43A', har: 'TS HD 60364-5-52 Ek E', thd: 'TS EN 50160', jen: 'TS HD 60364-5-55 md. 551', spd: 'TS HD 60364-4-443, TS HD 60364-5-534', egri: 'TS EN 60898-1, TS EN 60947-2'
  };
  var UN = 400, U0 = 230, UF = 400 / Math.sqrt(3), K3 = Math.sqrt(3), CMAX = 1.1, CMIN = 0.9, XK = 0.08;
  var S16 = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300], SAL = S16.slice(5);
  // ------------------------------------------------------------ akım taşıma: 30 °C hava, 20 °C toprak, 2,5 K·m/W. Sütunlar: A2, B2, C, D1, D2, E (çok damarlı), F (tek damarlı üçgen demet)
  var IZ = {
    Cu: {
      pvc3: { A2: [13, 17.5, 23, 29, 39, 52, 68, 83, 99, 125, 150, 172, 196, 223, 261, 298], B2: [15, 20, 27, 34, 46, 62, 80, 99, 118, 149, 179, 206, 225, 255, 297, 339], C: [17.5, 24, 32, 41, 57, 76, 96, 119, 144, 184, 223, 259, 299, 341, 403, 464], D1: [18, 24, 30, 38, 50, 64, 82, 98, 116, 143, 169, 192, 217, 243, 280, 316], D2: [19, 24, 33, 41, 54, 70, 92, 110, 130, 162, 193, 220, 246, 278, 320, 359], E: [18.5, 25, 34, 43, 60, 80, 101, 126, 153, 196, 238, 276, 319, 364, 430, 497], F: [0, 0, 0, 0, 0, 0, 110, 137, 167, 216, 264, 308, 356, 409, 485, 561] },
      pvc2: { A2: [14, 18.5, 25, 32, 43, 57, 75, 92, 110, 139, 167, 192, 219, 248, 291, 334], B2: [16.5, 23, 30, 38, 52, 69, 90, 111, 133, 168, 201, 232, 258, 294, 344, 394], C: [19.5, 27, 36, 46, 63, 85, 112, 138, 168, 213, 258, 299, 344, 392, 461, 530], D1: [22, 29, 37, 46, 60, 78, 99, 119, 140, 173, 204, 231, 261, 292, 336, 379], D2: [22, 28, 38, 48, 64, 83, 110, 132, 156, 192, 230, 261, 293, 331, 382, 427], E: [22, 30, 40, 51, 70, 94, 119, 148, 180, 232, 282, 328, 379, 434, 514, 593] },
      xlpe3: { A2: [16.5, 22, 30, 38, 51, 68, 89, 109, 130, 164, 197, 227, 259, 295, 346, 396], B2: [19.5, 26, 35, 44, 60, 80, 105, 128, 154, 194, 233, 268, 300, 340, 398, 455], C: [22, 30, 40, 52, 71, 96, 119, 147, 179, 229, 278, 322, 371, 424, 500, 576], D1: [21, 28, 36, 44, 58, 75, 96, 115, 135, 167, 197, 223, 251, 281, 324, 365], D2: [23, 30, 39, 49, 65, 84, 107, 129, 153, 188, 226, 257, 287, 324, 375, 419], E: [23, 32, 42, 54, 75, 100, 127, 158, 192, 246, 298, 346, 399, 456, 538, 621], F: [0, 0, 0, 0, 0, 0, 135, 169, 207, 268, 328, 383, 444, 510, 607, 703] },
      xlpe2: { A2: [18.5, 25, 33, 42, 57, 76, 99, 121, 145, 183, 220, 253, 290, 329, 386, 442], B2: [22, 30, 40, 51, 69, 91, 119, 146, 175, 221, 265, 305, 334, 384, 459, 532], C: [24, 33, 45, 58, 80, 107, 138, 171, 209, 269, 328, 382, 441, 506, 599, 693], D1: [25, 33, 43, 53, 71, 91, 116, 139, 164, 203, 239, 271, 306, 343, 395, 446], D2: [27, 35, 46, 58, 77, 100, 129, 155, 183, 225, 270, 306, 343, 387, 448, 502], E: [26, 36, 49, 63, 86, 115, 149, 185, 225, 289, 352, 410, 473, 542, 641, 741] }
    },
    // alüminyum: 16 mm² ve üstü, üç yüklü iletken (tek fazda da bu değerler kullanılır, güvenli tarafta kalır)
    Al: {
      pvc3: { A2: [41, 53, 65, 78, 98, 118, 135, 155, 176, 207, 237], B2: [48, 62, 77, 92, 116, 139, 160, 176, 199, 232, 265], C: [59, 73, 90, 110, 140, 170, 197, 227, 259, 305, 351], D1: [50, 64, 77, 91, 112, 132, 150, 169, 190, 218, 247], D2: [53, 69, 83, 99, 122, 148, 169, 189, 214, 250, 282], E: [61, 78, 96, 117, 150, 183, 212, 245, 280, 330, 381], F: [0, 84, 105, 128, 166, 203, 237, 274, 315, 375, 434] },
      xlpe3: { A2: [55, 71, 87, 104, 131, 157, 180, 206, 233, 273, 313], B2: [64, 84, 103, 124, 156, 188, 216, 240, 272, 318, 364], C: [76, 90, 112, 136, 174, 211, 245, 283, 323, 382, 440], D1: [59, 75, 90, 106, 130, 154, 174, 197, 220, 253, 286], D2: [64, 82, 98, 117, 144, 172, 197, 220, 250, 290, 326], E: [77, 97, 120, 146, 187, 227, 263, 304, 347, 409, 471], F: [0, 103, 129, 159, 206, 253, 296, 343, 395, 471, 547] }
    }
  };
  // TS EN 60228, 20 °C, Ω/km
  var R20 = { Cu: [12.1, 7.41, 4.61, 3.08, 1.83, 1.15, 0.727, 0.524, 0.387, 0.268, 0.193, 0.153, 0.124, 0.0991, 0.0754, 0.0601], Al: [1.91, 1.2, 0.868, 0.641, 0.443, 0.32, 0.253, 0.206, 0.164, 0.125, 0.1] };
  var NOTR = { 25: 16, 35: 16, 50: 25, 70: 35, 95: 50, 120: 70, 150: 70, 185: 95, 240: 120, 300: 150 };
  var TH = { pvc: [[10, 1.22], [15, 1.17], [20, 1.12], [25, 1.06], [30, 1], [35, 0.94], [40, 0.87], [45, 0.79], [50, 0.71], [55, 0.61], [60, 0.5]], xlpe: [[10, 1.15], [15, 1.12], [20, 1.08], [25, 1.04], [30, 1], [35, 0.96], [40, 0.91], [45, 0.87], [50, 0.82], [55, 0.76], [60, 0.71]] };
  var TT = { pvc: [[10, 1.1], [15, 1.05], [20, 1], [25, 0.95], [30, 0.89], [35, 0.84], [40, 0.77], [45, 0.71], [50, 0.63]], xlpe: [[10, 1.07], [15, 1.04], [20, 1], [25, 0.96], [30, 0.93], [35, 0.89], [40, 0.85], [45, 0.8], [50, 0.76]] };
  // devre sayısı → katsayı
  var GR = { demet: [[1, 1], [2, 0.8], [3, 0.7], [4, 0.65], [5, 0.6], [6, 0.57], [7, 0.54], [8, 0.52], [9, 0.5], [12, 0.45], [16, 0.41], [20, 0.38]], duvar: [[1, 1], [2, 0.85], [3, 0.79], [4, 0.75], [5, 0.73], [6, 0.72], [8, 0.71], [9, 0.7]], tava: [[1, 1], [2, 0.88], [3, 0.82], [4, 0.77], [5, 0.75], [6, 0.73], [8, 0.72]], merdiven: [[1, 1], [2, 0.87], [3, 0.82], [4, 0.8], [6, 0.79], [8, 0.78]],
    D2: [[1, 1], [2, 0.75], [3, 0.65], [4, 0.6], [5, 0.55], [6, 0.5], [7, 0.45], [8, 0.43], [9, 0.41], [12, 0.36], [16, 0.32], [20, 0.29]], D1: [[1, 1], [2, 0.85], [3, 0.75], [4, 0.7], [5, 0.65], [6, 0.6], [7, 0.57], [8, 0.54], [9, 0.52]] };
  // [ad, iletken, yalıtım, en büyük kesit]
  var KTIP = { N2XH: ['N2XH (halojensiz, XLPE)', 'Cu', 'xlpe', 300], N2XY: ['N2XY (XLPE)', 'Cu', 'xlpe', 300], NYY: ['NYY (PVC)', 'Cu', 'pvc', 300], NYM: ['NYM (PVC)', 'Cu', 'pvc', 35], NA2XY: ['NA2XY (alüminyum, XLPE)', 'Al', 'xlpe', 300], NAYY: ['NAYY (alüminyum, PVC)', 'Al', 'pvc', 300] };
  var DOS = { E: 'Delikli tava ya da merdiven üstünde', C: 'Duvara ya da tavana kroşeli', B2: 'Duvar üstünde boru ya da kanal içinde', A2: 'Isı yalıtımlı duvarda boru içinde', D1: 'Toprak altında boru içinde', D2: 'Doğrudan toprağa gömülü' };
  var GRAD = { E: [['tava', 'Delikli tavada yan yana'], ['merdiven', 'Merdiven tavada yan yana'], ['demet', 'Demet hâlinde']], C: [['duvar', 'Duvarda yan yana'], ['demet', 'Demet hâlinde']], B2: [['demet', 'Aynı boru ya da kanalda']], A2: [['demet', 'Aynı boruda']], D1: [['D1', 'Yan yana borularda, bitişik']], D2: [['D2', 'Aynı kanalda, bitişik']] };
  var CIH = { MCB: 'Otomatik sigorta', TMS: 'Kompakt şalter (TMŞ)', ACB: 'Açık tip şalter', MKS: 'Motor koruma şalteri' };
  var IN = { MCB: [6, 10, 16, 20, 25, 32, 40, 50, 63], TMS: [16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600], ACB: [800, 1000, 1250, 1600, 2000, 2500, 3200, 4000] };
  var MKS = [[0.4, 0.63], [0.63, 1], [1, 1.6], [1.6, 2.5], [2.5, 4], [4, 6.3], [6.3, 10], [9, 14], [13, 18], [17, 23], [20, 25], [24, 32]];
  var KA = { MCB: [6, 10, 15, 25], TMS: [25, 36, 50, 70, 100], ACB: [50, 65, 85, 100], MKS: [50, 100] };
  var TUR = { pano: 'Tali pano', motor: 'Motor', ayd: 'Aydınlatma', priz: 'Priz', genel: 'Genel yük', sarj: 'Araç şarj', yedek: 'Yedek çıkış' }, HARF = { motor: 'M', ayd: 'A', priz: 'P', genel: 'G', sarj: 'Ş', yedek: 'Y', pano: 'TP' };
  // yol verme: [ad, yol alma akımı / anma akımı]
  var YOL = { dog: ['Doğrudan', 6.5], yd: ['Yıldız-üçgen', 2.2], yum: ['Yumuşak yol verici', 3.5], sur: ['Frekans sürücüsü', 1.2] };
  var SEBEKE = { hava: ['Havai hatlı AG şebekesi', 15], yer: ['Yeraltı kablolu AG şebekesi', 30], koy: ['Köy şebekesi', 7.5] };
  // motor için tipik cos φ ve verim (IE3, 4 kutup): [kW, cosφ, η]
  var MOT = [[0.37, 0.72, 0.77], [0.75, 0.77, 0.825], [1.5, 0.8, 0.853], [2.2, 0.81, 0.867], [3, 0.82, 0.877], [4, 0.82, 0.886], [5.5, 0.83, 0.896], [7.5, 0.84, 0.904], [11, 0.85, 0.914], [15, 0.85, 0.921], [18.5, 0.86, 0.926], [22, 0.86, 0.93], [30, 0.86, 0.936], [37, 0.87, 0.939], [45, 0.87, 0.942], [55, 0.87, 0.946], [75, 0.87, 0.95], [90, 0.88, 0.952], [110, 0.88, 0.954], [132, 0.88, 0.956], [160, 0.88, 0.958], [200, 0.88, 0.96]];
  var VAR = { motor: { P: '', faz: 3, ku: 0.8, L: 30 }, ayd: { P: '1', faz: 1, cos: 0.95, ku: 1, L: 30 }, priz: { P: '2', faz: 1, cos: 0.9, ku: 0.5, L: 25 }, genel: { P: '5', faz: 3, cos: 0.85, ku: 0.8, L: 30 }, sarj: { P: '11', faz: 3, cos: 0.99, ku: 1, L: 30 }, yedek: { faz: 3, L: 0 }, pano: { ks: 0.8, L: 40 } };
  var AYAR = { du: 'eity', th: 30, tt: 20, pay: 1.1, cos2: 0.98, kablo: 'N2XH', dos: 'E', dagitim: 'TN-S', kPay: 5, komp: true, yedek: 25, kIk: 1.5, harm: 'gir', spd: 'oto', lps: '', pafta: 'a3', pfKor: true, pfEgri: true, pfPano: true };

  function num(v) { return OG.num(v); }
  function f(n, d) { return Number(n).toLocaleString('tr-TR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function fy(n) { return Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 2 }); }
  function ust(L, x) { for (var i = 0; i < L.length; i++) if (L[i] >= x - 1e-9) return L[i]; return null; }
  function kat(T, n) { var k = T[0][1]; for (var i = 0; i < T.length; i++) if (T[i][0] <= n) k = T[i][1]; if (n > T[T.length - 1][0]) return T[T.length - 1][1]; for (i = 0; i < T.length; i++) if (T[i][0] >= n) return T[i][1]; return k; }
  function sicak(T, t) { if (t <= T[0][0]) return T[0][1]; for (var i = 1; i < T.length; i++) if (t <= T[i][0]) { var a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); } return T[T.length - 1][1]; }
  function motTip(P) { var i, a, b; if (P <= MOT[0][0]) return MOT[0]; for (i = 1; i < MOT.length; i++) if (P <= MOT[i][0]) { a = MOT[i - 1]; b = MOT[i]; var o = (P - a[0]) / (b[0] - a[0]); return [P, Math.round((a[1] + (b[1] - a[1]) * o) * 100) / 100, Math.round((a[2] + (b[2] - a[2]) * o) * 1000) / 1000]; } return MOT[MOT.length - 1]; }
  function sirI(ile, S) { return ile === 'Al' ? SAL.indexOf(S) : S16.indexOf(S); }
  function r20(ile, S) { return R20[ile][sirI(ile, S)]; }
  function pe(S) { return S <= 16 ? S : S <= 35 ? 16 : ust(S16, S / 2); }
  function ciz2(n) { return String(n).replace('.', ','); }

  // ------------------------------------------------------------ kayıt: { ad, kay: {...}, ayar: {...}, n: [düğüm] }; ana pano n içinde ust: null
  var SAY = 0;
  function kimlik() { return 'n' + Date.now().toString(36) + (SAY++).toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  function yeni(ad) { return { ad: ad || '', kay: { tip: 'trafo', S: '400', skq: '500', L: '15' }, ayar: {}, n: [{ id: 'adp', tip: 'pano', ust: null, kod: 'ADP', ad: 'Ana dağıtım panosu', ks: '0,8' }] }; }
  function bul(p, id) { for (var i = 0; i < p.n.length; i++) if (p.n[i].id === id) return p.n[i]; return null; }
  function cocuk(p, id) { return p.n.filter(function (q) { return q.ust === id; }); }
  function panolar(p) { var o = [], gez = function (id, d) { var q = bul(p, id); if (!q || d > 8 || o.indexOf(q) >= 0) return; o.push(q); cocuk(p, id).forEach(function (c) { if (c.tip === 'pano') gez(c.id, d + 1); }); }; gez('adp', 0); return o; }
  function altMi(p, id, ata) { var q = bul(p, id), n = 0; while (q && n++ < 20) { if (q.id === ata) return true; q = bul(p, q.ust); } return false; }
  function kodUret(p, ust, tip) {
    if (tip === 'pano') { for (var i = 1; i < 500; i++) if (!p.n.some(function (q) { return q.kod === 'TP-' + i; })) return 'TP-' + i; }
    var pi = Math.max(0, panolar(p).map(function (q) { return q.id; }).indexOf(ust)), h = HARF[tip], n = pi * 100 + (pi ? 1 : 1); while (p.n.some(function (q) { return q.kod === h + '-' + (pi ? n : ('0' + n).slice(-2)); })) n++; return h + '-' + (pi ? n : ('0' + n).slice(-2));
  }
  function ekle(p, ust, tip, o) { var v = VAR[tip], q = { id: kimlik(), tip: tip, ust: ust || 'adp', kod: kodUret(p, ust || 'adp', tip), ad: { pano: 'Tali pano', motor: 'Motor', ayd: 'Aydınlatma', priz: 'Prizler', genel: 'Yük', sarj: 'Araç şarj ünitesi', yedek: 'Yedek' }[tip] }; Object.keys(v).forEach(function (k) { q[k] = v[k]; }); if (tip === 'motor') q.P = '5,5'; if (tip === 'priz' || tip === 'sarj') q.kak = 30; Object.keys(o || {}).forEach(function (k) { if (o[k] != null && o[k] !== '') q[k] = o[k]; }); p.n.push(q); return q; }
  function sil(p, id) { if (id === 'adp') return; var L = p.n.filter(function (q) { return altMi(p, q.id, id); }); p.n = p.n.filter(function (q) { return L.indexOf(q) < 0; }); }
  function kopya(p, id) { var a = bul(p, id); if (!a || id === 'adp') return null; var ana = null, es = {}; p.n.filter(function (q) { return altMi(p, q.id, id); }).sort(function (x, y) { return altMi(p, y.id, x.id) ? -1 : altMi(p, x.id, y.id) ? 1 : 0; }).forEach(function (q) { var c = JSON.parse(JSON.stringify(q)); c.id = kimlik(); es[q.id] = c.id; if (q.id !== id) c.ust = es[q.ust]; else ana = c; if (q.id === id) { c.kod = kodUret(p, c.ust, c.tip); p.n.splice(p.n.indexOf(a) + 1, 0, c); } else { p.n.push(c); c.kod = kodUret({ n: p.n.filter(function (x) { return x !== c; }) }, c.ust, c.tip); } }); return ana; }
  function tasi(p, id, yon) { var q = bul(p, id), L = cocuk(p, q.ust), i = L.indexOf(q), h = L[i + yon]; if (!h) return false; var a = p.n.indexOf(q), b = p.n.indexOf(h); p.n[a] = h; p.n[b] = q; return true; }

  // ------------------------------------------------------------ kablo
  function kbOku(q, A, oto) {   // düğümün kablo girdileri, eksikler proje ayarından
    var tip = KTIP[q.kTip] ? q.kTip : KTIP[A.kablo] ? A.kablo : 'N2XH', t = KTIP[tip], dos = DOS[q.dos] ? q.dos : A.dos, G = GRAD[dos], gr = G.some(function (g) { return g[0] === q.gr; }) ? q.gr : G[0][0], top = dos === 'D1' || dos === 'D2', t9 = q.th != null && q.th !== '' ? num(q.th) : top ? num(A.tt) : num(A.th);
    return { tip: tip, ile: t[1], yal: t[2], enS: t[3], dos: dos, gr: gr, gn: Math.max(1, Math.round(num(q.gn) || oto || 1)), gnOto: !(num(q.gn) > 0), T: t9, top: top, tek: !!q.tek, kt: sicak((top ? TT : TH)[t[2]], t9), L: Math.max(0, num(q.L)) };
  }
  function izHesap(b, S, n, faz) {
    var T = IZ[b.ile][b.yal + (faz === 1 && b.ile === 'Cu' ? 2 : 3)], ref = b.dos, i = sirI(b.ile, S); if (b.tek && b.dos === 'E' && S >= 25) { ref = 'F'; if (!T.F) T = IZ[b.ile][b.yal + 3]; }
    var z0 = (T[ref] || [])[i] || 0, kg = kat(GR[b.gr], b.gn - 1 + n); return { iz: z0 * b.kt * kg * n, z0: z0, kg: kg, ref: ref };
  }
  function kbYazi(q, b, S, n) {
    var s = ciz2(S), t = b.tip + ' ', o, a = pe(S), mot = q.tip === 'motor';
    if (q.fz === 1) o = S <= 35 ? '3x' + s : '2x' + s + '+' + ciz2(a);
    else if (b.tek && S >= 25) o = '3x(1x' + s + ')' + (mot ? '' : '+1x' + ciz2(q.tamN ? S : NOTR[S] || S)) + (a ? '+1x' + ciz2(a) + ' PE' : '');
    else if (S <= 16) o = (mot ? '4x' : '5x') + s;
    else if (mot) o = '3x' + s + (S <= 120 || S >= 185 ? '+' + ciz2(a) : '+1x' + ciz2(a) + ' PE');
    else if (q.tamN) o = '4x' + s + '+1x' + ciz2(a) + ' PE';
    else o = '3x' + s + '+' + ciz2(NOTR[S]) + '+1x' + ciz2(a) + ' PE';
    return t + (n > 1 ? n + 'x(' + o + ')' : o) + ' mm²';
  }
  function duKat(A) { return { Cu: num(A.kCu) || 50, Al: num(A.kAl) || 31 }; }
  function dusum(I, L, S, n, faz, cos, b, A) { if (!L || !I) return 0; var k = duKat(A)[b.ile], r = 1 / (k * S), x = XK / 1000, s = Math.sqrt(Math.max(0, 1 - cos * cos)), u = I * L * (r * cos + x * s) / n; return faz === 1 ? 2 * u / U0 * 100 : K3 * u / UN * 100; }

  // ------------------------------------------------------------ koruma
  function mksSec(I) { for (var i = 0; i < MKS.length; i++) if (I >= MKS[i][0] * 0.999 && I <= MKS[i][1]) return MKS[i]; return I < MKS[0][0] ? MKS[0] : null; }
  function kademeUst(In) { return ust(IN.TMS.concat([2000, 2500, 3200, 4000]), In + 0.5) || In; }

  function LPSV(v) { return !!EK.LPS[v]; }
  function hesapla(P0) {
    var p = P0, A = {}, k; for (k in AYAR) A[k] = p.ayar && p.ayar[k] != null && p.ayar[k] !== '' ? p.ayar[k] : AYAR[k]; for (k in p.ayar || {}) if (!(k in A)) A[k] = p.ayar[k]; A.pay = num(A.pay) || 1.1; A.kIk = Math.max(1, num(A.kIk) || 1.5); A.cos2 = Math.min(1, num(A.cos2) || 0.98);
    var R = { ayar: A, d: {}, sira: [], sorun: [], K: K, kayG: p.kay || {} }, kay = p.kay || {}, D = R.d, tt = A.dagitim === 'TT';
    var sorun = function (id, sev, ad, acik, kaynak, duz) { R.sorun.push({ id: id, sev: sev, ad: ad, acik: acik, kaynak: kaynak || '', duz: duz || '' }); };
    var P9 = panolar(p), trf = kay.tip !== 'sebeke'; P9.forEach(function (q) { D[q.id] = { q: q, id: q.id, tip: 'pano', fz: 3, bina: !!q.bina && trf && q.id !== 'adp', ups: !!q.ups && q.id !== 'adp' }; });
    p.n.forEach(function (q) { if (q.tip !== 'pano' && D[q.ust]) D[q.id] = { q: q, id: q.id, tip: q.tip, fz: +q.faz === 1 ? 1 : 3 }; });
    // ---- yükler
    Object.keys(D).forEach(function (id) {
      var d = D[id], q = d.q; if (d.tip === 'pano') return; d.Pg = Math.max(0, num(q.P));
      if (d.tip === 'yedek') { d.P = 0; d.cos = 0.9; d.ku = 0; d.Ib = 0; d.Q = 0; d.h3 = 0; d.thd = 0; return; }
      var m = d.tip === 'motor' ? motTip(d.Pg) : null; d.cos = Math.min(1, Math.max(0.1, num(q.cos) || (m ? m[1] : VAR[d.tip].cos))); d.eta = m ? Math.min(1, Math.max(0.1, num(q.eta) || m[2])) : 1; d.P = d.Pg / d.eta; d.Q = d.P * Math.tan(Math.acos(d.cos)); d.ku = q.ku == null || q.ku === '' ? VAR[d.tip].ku : Math.max(0, Math.min(1, num(q.ku)));
      d.Ib = d.fz === 1 ? d.P * 1000 / (U0 * d.cos) : d.P * 1000 / (K3 * UN * d.cos);
      var tp = A.harm === 'tipik' ? EK.HTIP[d.tip] || [0, 0] : [0, 0], bos = function (v) { return v == null || v === ''; }; d.h3 = d.tip === 'motor' ? 0 : bos(q.h3) ? tp[0] : Math.max(0, Math.min(100, num(q.h3))); d.thd = bos(q.thd) ? Math.max(d.h3, d.tip === 'motor' && q.yol === 'sur' ? EK.HSUR : tp[1]) : Math.max(d.h3, Math.min(150, num(q.thd)));
    });
    // ---- tek fazlı yüklerin fazları: elle seçilen korunur, kalanlar büyükten küçüğe, önce kendi panosunda en boş faza
    var top = [0, 0, 0], pf = {}; P9.forEach(function (q) { pf[q.id] = [0, 0, 0]; });
    var koy = function (d, i) { d.fazI = i; pf[d.q.ust][i] += d.P * d.ku; top[i] += d.P * d.ku; }, tek = Object.keys(D).map(function (i) { return D[i]; }).filter(function (d) { return d.tip !== 'pano' && d.fz === 1 && d.tip !== 'yedek'; });
    tek.forEach(function (d) { var i = 'RST'.indexOf(d.q.fazEl || '-'); if (i >= 0) koy(d, i); });
    tek.filter(function (d) { return d.fazI == null; }).sort(function (a, b) { return b.P * b.ku - a.P * a.ku; }).forEach(function (d) { var e = 0; [1, 2].forEach(function (i) { var s = function (j) { return pf[d.q.ust][j] + top[j] * 0.3; }; if (s(i) < s(e) - 1e-9) e = i; }); koy(d, e); });
    // ---- aşağıdan yukarı talep
    var topla = function (id) {
      var d = D[id], L = cocuk(p, id).filter(function (c) { return D[c.id]; }); d.c = L.map(function (c) { return c.id; }); d.kurulu = 0; d.Pf = [0, 0, 0]; d.Qf = [0, 0, 0]; d.H3 = [0, 0, 0]; d.TH = [0, 0, 0]; d.Snl = 0;
      L.forEach(function (c) { var e = D[c.id]; if (e.tip === 'pano') { topla(c.id); d.kurulu += e.kurulu; [0, 1, 2].forEach(function (i) { d.Pf[i] += e.Pf[i]; d.Qf[i] += e.Qf[i]; d.H3[i] += e.H3[i]; d.TH[i] += e.TH[i]; }); d.Snl += e.Snl; } else { (e.fz === 1 ? [e.fazI || 0] : [0, 1, 2]).forEach(function (i) { d.H3[i] += e.Ib * e.ku * e.h3 / 100; d.TH[i] += e.Ib * e.ku * e.thd / 100; }); if (e.thd >= 15) d.Snl += e.P / e.cos * e.ku; d.kurulu += e.P; if (e.fz === 1) { d.Pf[e.fazI || 0] += e.P * e.ku; d.Qf[e.fazI || 0] += e.Q * e.ku; } else [0, 1, 2].forEach(function (i) { d.Pf[i] += e.P * e.ku / 3; d.Qf[i] += e.Q * e.ku / 3; }); } });
      d.ks = d.q.ks == null || d.q.ks === '' ? VAR.pano.ks : Math.max(0.05, Math.min(1, num(d.q.ks))); [0, 1, 2].forEach(function (i) { d.Pf[i] *= d.ks; d.Qf[i] *= d.ks; d.H3[i] *= d.ks; d.TH[i] *= d.ks; }); d.Snl *= d.ks;
      if (d.ups) { var pc = d.Pf[0] + d.Pf[1] + d.Pf[2], qc = d.Qf[0] + d.Qf[1] + d.Qf[2], Fy = Math.max.apply(null, [0, 1, 2].map(function (i) { return Math.sqrt(d.Pf[i] * d.Pf[i] + d.Qf[i] * d.Qf[i]); })); d.cikI = Fy * 1000 / UF; d.cikP = pc; d.cikS = Math.sqrt(pc * pc + qc * qc); d.cikH3 = d.cikI ? Math.max.apply(null, d.H3) / d.cikI * 100 : 0; d.U = EK.upsSec(pc, Math.max(d.cikS, 3 * Fy), { S: num(d.q.upsS), eta: Math.min(1, num(d.q.upsEta) || 0.95), t: num(d.q.upsT) || 10, k: num(d.q.upsK) || 2.5 }); d.Pf = [0, 1, 2].map(function () { return d.U.Pg / 3; }); d.Qf = d.Pf.map(function (v) { return v * 0.142; }); d.H3 = [0, 0, 0]; d.TH = d.Pf.map(function (v) { return v * 1.01 * 1000 / UF * EK.HUPS / 100; }); d.Snl = 0; }
      d.P = d.Pf[0] + d.Pf[1] + d.Pf[2]; d.Q = d.Qf[0] + d.Qf[1] + d.Qf[2]; d.S = Math.sqrt(d.P * d.P + d.Q * d.Q); d.cos = d.S ? d.P / d.S : 1; d.If = [0, 1, 2].map(function (i) { return Math.sqrt(d.Pf[i] * d.Pf[i] + d.Qf[i] * d.Qf[i]) * 1000 / UF; }); d.Ib = Math.max.apply(null, d.If); if (d.ups) d.Ib = Math.max(d.Ib, (0.9 * d.U.S / d.U.eta + d.U.sarj) * 1000 / (K3 * UN * 0.99)); d.h3 = d.Ib ? Math.max.apply(null, d.H3) / d.Ib * 100 : 0; d.thd = d.Ib ? Math.max.apply(null, d.TH) / d.Ib * 100 : 0; d.IN3 = d.H3[0] + d.H3[1] + d.H3[2]; var or = (d.If[0] + d.If[1] + d.If[2]) / 3; var eb = Math.max.apply(null, d.If); d.denge = or > 0 ? (eb - Math.min.apply(null, d.If)) / eb * 100 : 0;
    }; topla('adp');
    var ana = D.adp; R.P = ana.P; R.Q = ana.Q; R.S = ana.S; R.cos = ana.cos; R.Ib = ana.Ib; R.kurulu = ana.kurulu;
    // ---- kaynak
    var kz = R.kay = { tip: kay.tip === 'sebeke' ? 'sebeke' : 'trafo' }, Rz, Xz, R1, X1;
    if (kz.tip === 'trafo') {
      kz.Sel = num(kay.S); kz.S = kz.Sel || ust(OG.GUC.concat([2000, 2500, 3150]), R.P / A.cos2 * (1 + num(A.yedek) / 100)) || 3150; var T17 = { 25: 0.6, 50: 0.75, 100: 1.25, 160: 1.75, 250: 2.35, 400: 3.25, 630: 4.6, 800: 6, 1000: 7.6, 1250: 9.5, 1600: 12, 2000: 15, 2500: 18.5 };
      kz.uk = num(kay.uk) || (kz.S <= 630 ? 4 : 6); kz.ukOto = !num(kay.uk); kz.pk = num(kay.Pk) ? num(kay.Pk) / 1000 : T17[kz.S] || kz.S * 0.009; kz.pkOto = !num(kay.Pk); kz.skq = num(kay.skq) || 500; kz.In = kz.S * 1000 / (K3 * UN);
      var ZQ = CMAX * UN * UN / (kz.skq * 1000), XQ = 0.995 * ZQ, RQ = 0.1 * XQ, ZT = kz.uk / 100 * UN * UN / kz.S, RT = kz.pk * UN * UN / (kz.S * kz.S), XT = Math.sqrt(Math.max(0, ZT * ZT - RT * RT)); Rz = RQ + RT; Xz = XQ + XT; R1 = 2 / 3 * RQ + RT; X1 = 2 / 3 * XQ + XT; kz.yuk = R.S / kz.S * 100; kz.yukK = R.P / A.cos2 / kz.S * 100;
    } else {
      kz.ik = num(kay.ik) || 10; kz.ikOto = !num(kay.ik); var Zb = CMAX * UN / (K3 * kz.ik); Rz = Xz = Zb / Math.SQRT2; if (num(kay.zs) > 0) R1 = X1 = num(kay.zs) * 1000 / Math.SQRT2; else { R1 = 2 * Rz; X1 = 2 * Xz; }
    }
    var ik3 = function (r, x) { return CMAX * UN / (K3 * Math.sqrt(r * r + x * x)); }, ik1 = function (r, x) { return CMIN * UF / Math.sqrt(r * r + x * x) * 1000; };
    kz.ik3 = ik3(Rz, Xz); kz.kap = 1.02 + 0.98 * Math.exp(-3 * Rz / Xz); kz.ip = kz.kap * Math.SQRT2 * kz.ik3;
    // ---- koruma: anma akımları aşağıdan yukarı
    var sinir = function (d) { var ay = d.tip === 'ayd' || d.tip === 'priz'; return A.du === 'hd' ? (kz.tip === 'trafo' ? (ay ? 6 : 8) : (ay ? 3 : 5)) : ay ? 1.5 : 3; };
    var krSec = function (id) {
      var d = D[id], q = d.q, el = q.krEl && q.kr ? q.kr : null, r = d.kr = {}, ist = A.pay * d.Ib;
      if (d.tip === 'pano') {
        d.c.forEach(function (c) { krSec(c); }); var enb = d.c.reduce(function (m, c) { var e = D[c]; return Math.max(m, e.kr.In); }, 0);
        if (id === 'adp' && kz.tip === 'trafo') ist = Math.max(ist, kz.In); if (enb) ist = Math.max(ist, kademeUst(enb)); ist = Math.max(ist, id === 'adp' ? 40 : 25);
        r.cih = ist <= 40 && id !== 'adp' ? 'MCB' : ist > 1000 ? 'ACB' : 'TMS';
      } else if (d.tip === 'motor' && d.Ib <= 32 && d.fz === 3) r.cih = 'MKS'; else { if (d.tip === 'ayd') ist = Math.max(ist, 10); if (d.tip === 'priz') ist = Math.max(ist, 16); if (d.tip === 'yedek') ist = num(q.In) || 16; r.cih = ist <= 63 && d.tip !== 'motor' ? 'MCB' : ist <= 63 && d.fz === 1 ? 'MCB' : 'TMS'; if (ist > 1600) r.cih = 'ACB'; }
      if (el && CIH[el.cih]) r.cih = el.cih; r.el = !!el;
      if (r.cih === 'MKS') { var m = el && el.mks != null && MKS[el.mks] ? MKS[el.mks] : mksSec(d.Ib) || MKS[MKS.length - 1]; r.a = m[0]; r.b = m[1]; r.In = m[1]; r.i = MKS.indexOf(m); } else { r.In = el && num(el.In) ? num(el.In) : ust(IN[r.cih], ist) || IN[r.cih][IN[r.cih].length - 1]; }
      if (r.cih === 'MCB') r.eg = el && /^[BCD]$/.test(el.eg) ? el.eg : d.tip === 'ayd' ? 'B' : d.tip === 'motor' ? 'D' : 'C';
      if (r.cih === 'TMS' || r.cih === 'ACB') r.ayar = r.In >= 160; r.mag = el && num(el.mag) ? num(el.mag) : 10; r.magOto = !(el && num(el.mag));
      r.kak = +q.kak || 0; r.kaEl = el ? num(el.ka) : 0;
      r.tsd = r.cih === 'ACB' || r.cih === 'TMS' ? (q.tsd != null && q.tsd !== '' ? Math.max(0, Math.min(0.5, num(q.tsd))) : 0) : 0; r.ene = num(q.ene) > 0 ? num(q.ene) * 1000 : 0; r.icw = num(q.icw) > 0 ? num(q.icw) * 1000 : 0;
      // ısıl ayar: ana şalter trafo anma akımına ayarlanır
      r.Ir = id === 'adp' && kz.tip === 'trafo' && r.In > kz.In && kz.In >= 0.4 * r.In && ist <= r.In ? Math.max(kz.In, A.pay * d.Ib) : r.In;
    }; krSec('adp');
    var ia = function (r) { return r.cih === 'MKS' ? 13 * r.b * 1.2 : r.cih === 'MCB' ? { B: 5, C: 10, D: 20 }[r.eg] * r.In : r.mag * r.In * 1.2; };
    // ---- yukarıdan aşağı: kablo, düşüm, kısa devre
    var iste = function (id) { var e = 3, gez = function (i) { D[i].c.forEach(function (c) { var d = D[c]; if (d.tip === 'pano') { if (!d.bina) gez(c); } else if (d.tip !== 'yedek') e = Math.min(e, sinir(d)); }); }; gez(id); return e; };
    var dagit0 = function (d) { return d.tip === 'pano'; };
    var in3 = function (id, ustD) {
      var d = D[id], q = d.q, r = d.kr, b = d.kb = kbOku(q, A, id === 'adp' ? 1 : Math.min(9, D[q.ust].c.filter(function (c) { return D[c].tip !== 'yedek'; }).length)), fz = d.fz, u = ustD || { r3: Rz, x3: Xz, r1: R1, x1: X1, ik: kz.ik3, du: 0, dt: 0 };
      if (id === 'adp') b.L = Math.max(0, num(kay.L)); d.bara = u.ik; d.du0 = u.du;
      if (d.tip === 'yedek') { d.S0 = 0; }
      if (id !== 'adp' && r.cih === 'MCB' && !r.el && u.ik > 15) { r.cih = 'TMS'; r.ayar = false; r.In = r.Ir = ust(IN.TMS, r.In); if (r.magOto) r.mag = 10; }
      r.ka = r.kaEl || ust(KA[r.cih], u.ik) || KA[r.cih][KA[r.cih].length - 1]; var hk = fz === 3 && d.tip !== 'motor' && d.tip !== 'yedek' ? EK.harKat(d.h3) : EK.harKat(0); d.hk = hk; d.Inotr = fz === 3 && d.tip !== 'motor' ? (dagit0(d) ? d.IN3 : 3 * d.Ib * d.h3 / 100) : 0;
      var Ireq = r.Ir, bas = { tip: d.tip, fz: fz, tamN: hk.tam }, lim, sinT = sinir(d), dagit = d.tip === 'pano';
      if (dagit) { var bina = id === 'adp' || d.bina; lim = id === 'adp' ? (kz.tip === 'trafo' ? 1 : 0.5 * iste(id)) : d.bina ? 5 : u.du + 0.5 * (iste(id) - u.du); d.sin = bina ? (kz.tip === 'trafo' ? 5 : A.du === 'hd' ? 3 : 1.5) : null; if (A.du === 'hd' && d.bina) d.sin = null; }
      else { lim = sinT; d.sin = sinT; }
      // panodaki devrelerin ani açma şartı besleme hattının empedansına da bağlıdır: hat, en zor çıkışın istediği akımın 1,2 katını taşıyacak kadar büyür
      var gerek = dagit && !tt ? 1.2 * d.c.reduce(function (m, c) { var e = D[c].kr; return e.kak || D[c].tip === 'yedek' ? m : Math.max(m, e.magOto && e.ayar ? 6 * e.In : ia(e)); }, 0) : 0;
      var dene = function (S, n) {
        var z = izHesap(b, S, n, fz), o = { S: S, n: n, iz: z.iz * hk.k, z0: z.z0, kg: z.kg, ref: z.ref }, rr = r20(b.ile, S) * b.L / n, xx = XK * b.L / n, rp = r20(b.ile, sirI(b.ile, pe(S)) >= 0 ? pe(S) : S) * b.L / n;
        o.dh = dusum(d.Ib, b.L, S, n, fz, d.cos, b, A); o.dt = u.dt + o.dh;
        o.du = A.du === 'hd' ? o.dt : dagit && (id === 'adp' ? kz.tip === 'trafo' : d.bina) ? 0 : u.du + o.dh;
        o.r3 = u.r3 + rr; o.x3 = u.x3 + xx; o.r1 = u.r1 + A.kIk * (rr + rp); o.x1 = u.x1 + 2 * xx; o.ik3 = ik3(o.r3, o.x3); if (fz === 1) o.ik3 = ik1(u.r1 / 1 + rr + rp, u.x1 + 2 * xx) / 1000 * CMAX / CMIN; o.ik1 = ik1(o.r1, o.x1); o.isil = EK.isil(b.ile, b.yal, S, n); return o;
      };
      var gec = EK.gecen(r, id === 'adp' ? 0 : u.ik), enk = b.ile === 'Al' ? 16 : 2.5, uygun = function (o) { if (d.tip === 'yedek') return true; if (o.iz < Ireq - 1e-6 || (hk.n && o.iz < d.Inotr - 1e-6)) return false; if (id !== 'adp' && o.isil < gec.e) return false; var dd = dagit && (id === 'adp' || d.bina) ? o.dt : o.du; if (dd > lim + 1e-9) return false; if (!tt && !r.kak && o.ik1 < (r.magOto && r.ayar ? 5 * r.In * 1.2 : ia(r))) return false; if (gerek && o.ik1 < gerek) return false; return true; };
      var LS = (b.ile === 'Al' ? SAL : S16).filter(function (S) { return S >= enk && S <= b.enS && (!b.tek || S >= 25); }), sec = null, en = null, n, i, o;
      if (q.kbEl) { var Se = num(q.S) || 2.5; if (sirI(b.ile, Se) < 0) Se = b.ile === 'Al' ? 16 : 2.5; sec = dene(Se, Math.max(1, Math.round(num(q.n) || 1))); sec.el = true; }
      else if (b.L > 0 || d.Ib > 0 || dagit) {
        var enN = dagit ? 8 : 4; for (n = 1; n <= enN && !sec; n++) for (i = 0; i < LS.length; i++) { if (n > 1 && LS[i] < 95) continue; o = dene(LS[i], n); if (uygun(o)) { sec = o; break; } if (o.iz >= Ireq) en = en && en.S >= o.S ? en : o; }
        // tek kabloda 185 mm² üstü yerine çift kablo daha küçük toplam kesit veriyorsa o seçilir
        if (sec && sec.n === 1 && sec.S >= 185 && dagit) for (i = 0; i < LS.length; i++) if (LS[i] >= 95) { o = dene(LS[i], 2); if (uygun(o) && 2 * o.S < sec.S) { sec = o; break; } }
        if (!sec) sec = en || dene(LS[LS.length - 1], dagit ? 4 : 1);
      } else sec = dene(enk, 1);
      Object.keys(sec).forEach(function (k9) { d[k9 === 'S' ? 'kes' : k9 === 'n' ? 'adet' : k9] = sec[k9]; }); d.kbEl = !!sec.el; d.kablo = d.tip === 'yedek' ? '' : kbYazi(bas, b, sec.S, sec.n); d.peS = pe(sec.S); d.Ireq = Ireq;
      if (r.magOto && r.ayar) { r.mag = 10; while (r.mag > 5 && ia(r) > d.ik1) r.mag--; }
      r.Ia = ia(r);
      // kesme kapasitesi: ana pano şalteri kendi barasındaki, ötekiler bağlı oldukları baradaki akıma göre
      var ikB = id === 'adp' ? d.ik3 : u.ik; if (fz === 1 && id !== 'adp') ikB = u.ik; r.ikB = ikB; r.ka = r.kaEl || ust(KA[r.cih], ikB) || KA[r.cih][KA[r.cih].length - 1];
      gec = EK.gecen(r, id === 'adp' ? d.ik3 : u.ik); r.gec = gec.e; r.gecK = gec.kay;
      if (d.tip === 'motor') { r.yol = YOL[q.yol] ? q.yol : 'dog'; var kI = YOL[r.yol][1], cs = 0.35, sn = Math.sqrt(1 - cs * cs), Ist = kI * d.Ib; d.Ist = Ist; var Rk = 1.25 * (d.r3 - Rz) + Rz; d.duSt = (fz === 1 ? 2 : 1) * Ist * (Rk * cs + d.x3 * sn) / 1000 / UF * 100; d.r3b = ustD; }
      if (dagit) d.c.forEach(function (c) { in3(c, { r3: d.r3, x3: d.x3, r1: d.r1, x1: d.x1, ik: d.ik3, du: d.du, dt: d.dt, kak: r.kak || u.kak, jen: q.jen ? id : u.jen || null, upsU: d.ups ? id : u.upsU || null }); });
      d.ustKak = u.kak || 0; d.jenU = d.q.jen && dagit ? id : u.jen || null; d.upsU = d.ups ? id : u.upsU || null;
      // ---- denetim
      var ad = q.kod || TUR[d.tip];
      if (d.tip === 'yedek') return;
      if (dagit && !d.c.length) { sorun(id, 'bilgi', 'Boş pano', ad + ' panosunda çıkış yok.'); if (id !== 'adp') return; }
      if (!dagit && d.Pg <= 0) { sorun(id, 'uyari', 'Güç girilmedi', ad + ' için güç yazın.'); return; }
      if (b.L <= 0 && !(id === 'adp' && kz.tip === 'sebeke')) sorun(id, 'uyari', 'Kablo boyu girilmedi', 'Boy yazılmadan gerilim düşümü ve kısa devre hesabı doğru çıkmaz.');
      if (r.Ir < d.Ib - 0.05 || (r.cih === 'MKS' && d.Ib > r.b)) sorun(id, 'hata', 'Şalter küçük', 'Akım ' + f(d.Ib, 1) + ' A, şalter ' + (r.cih === 'MKS' ? fy(r.a) + '–' + fy(r.b) : f(r.In)) + ' A.', K.kor, 'kr'); else if (r.cih === 'MKS' && d.Ib < r.a * 0.98) sorun(id, 'hata', 'Motor koruma aralığı', 'Motor akımı ' + f(d.Ib, 1) + ' A, ayar aralığının (' + fy(r.a) + '–' + fy(r.b) + ' A) altında.', K.kor, 'kr');
      if (Ireq > d.iz + 0.05) sorun(id, 'hata', 'Kablo şalterle korunmuyor', (r.Ir < r.In ? 'Ayar ' + f(r.Ir) : 'In ' + fy(r.In)) + ' A > Iz ' + f(d.iz, 1) + ' A.', K.kor, 'kb');
      if (hk.n && d.iz < d.Inotr - 0.05) sorun(id, 'hata', 'Nötr akımı', 'Üçüncü harmonik nedeniyle nötrden ' + f(d.Inotr) + ' A geçer, kablo ' + f(d.iz) + ' A taşır.', K.har, 'kb');
      if (id !== 'adp' && d.isil < r.gec) sorun(id, r.gecK === 'tipik' ? 'uyari' : 'hata', 'Kablo ısıl dayanımı', 'Kısa devrede şalter ' + f(r.gec / 1000) + ' kA²s geçirir' + (r.gecK === 'tipik' ? ' (tipik değer)' : '') + ', kablo ' + f(d.isil / 1000) + ' kA²s dayanır.' + (r.gecK === 'tipik' ? ' Şalterin katalog değeri küçükse yazın ya da kesiti büyütün.' : ''), K.isil, 'kb');
      if (dagit && d.sin != null) { if (d.dt > d.sin + 0.005 && (kz.tip === 'trafo' || id === 'adp')) sorun(id, 'hata', 'Gerilim düşümü', (kz.tip === 'trafo' ? 'Trafodan buraya' : 'Bağlantı noktasından buraya') + ' %' + f(d.dt, 2) + ', sınır %' + fy(d.sin) + '.', A.du === 'hd' ? K.duHd : K.du, 'kb'); }
      if (!dagit && d.du > d.sin + 0.005) sorun(id, 'hata', 'Gerilim düşümü', 'Toplam %' + f(d.du, 2) + ', sınır %' + fy(d.sin) + (d.du0 >= d.sin ? '. Düşümün %' + f(d.du0, 2) + ' kadarı pano besleme hattında; önce onu büyütün.' : '.'), A.du === 'hd' ? K.duHd : K.du, d.du0 >= d.sin * 0.75 ? 'ust' : 'kb');
      if (r.ka < r.ikB - 0.005) sorun(id, 'hata', 'Kesme kapasitesi', 'Barada ' + f(r.ikB, 1) + ' kA, şalter ' + f(r.ka) + ' kA.', K.icu, 'kr');
      var kakV = r.kak || u.kak; if (tt) { if (!kakV && !(dagit)) sorun(id, 'hata', 'TT şebekede kaçak akım koruması', 'TT düzeninde dolaylı dokunma koruması kaçak akım şalteriyle sağlanır. Devreye ya da panosuna ekleyin.', K.tt, 'kak'); }
      else if (!r.kak && d.ik1 < r.Ia - 0.5) sorun(id, dagit ? 'uyari' : 'hata', 'Hata akımında açma', 'Faz-koruma kısa devresi ' + f(d.ik1) + ' A, ani açma için ' + f(r.Ia) + ' A gerekir.' + (dagit ? ' Dağıtım hattında 5 s içinde açma şalter eğrisinden gösterilebilir.' : ''), K.acma, 'kb');
      if ((d.tip === 'priz') && r.kak !== 30 && u.kak !== 30 && r.In <= 32) sorun(id, 'uyari', 'Prizde 30 mA', 'Priz devresinde 30 mA kaçak akım koruması gerekir.', K.kak, 'kak');
      if (d.tip === 'sarj' && r.kak !== 30) sorun(id, 'uyari', 'Araç şarjda 30 mA', 'Her şarj noktası kendi 30 mA koruması ister (B tipi ya da A tipi + 6 mA DC algılama).', K.sarj, 'kak');
      if ((d.tip === 'ayd' || d.tip === 'priz') && b.ile === 'Cu' && d.kes < 2.5) sorun(id, 'hata', 'En küçük kesit', 'Aydınlatma ve priz linyesi en az 2,5 mm² olmalı.', K.md52, 'kb');
      if (d.tip === 'motor') {
        if (fz === 1 && d.Pg > 3) sorun(id, 'hata', 'Tek fazlı motor', '3 kW üstündeki motor üç fazlı olmalı.', K.md27);
        if (kz.tip === 'trafo') { if (d.duSt > 15) sorun(id, 'hata', 'Yol alma gerilim düşümü', YOL[r.yol][0] + ' yol vermede yaklaşık %' + f(d.duSt, 1) + ', sınır %15. Yıldız-üçgen, yumuşak yol verici ya da daha büyük kesit seçin.', K.md52, 'yol'); }
        else { var ms = SEBEKE[kay.seb] ? SEBEKE[kay.seb] : SEBEKE.hava; if (r.yol === 'dog' && d.Pg > ms[1]) sorun(id, 'hata', 'Doğrudan yol verme sınırı', ms[0] + 'nde en çok ' + fy(ms[1]) + ' kW motor doğrudan çalıştırılır.', K.md52, 'yol'); }
        if (r.yol === 'dog' && (r.cih === 'TMS' || r.cih === 'MCB') && (r.cih === 'MCB' ? { B: 3, C: 5, D: 10 }[r.eg] * r.In : r.mag * r.In * 0.8) < 1.5 * YOL.dog[1] * d.Ib * 0.75) sorun(id, 'uyari', 'Yol almada açma', 'Şalterin ani açma ayarı yol alma akımına yakın (' + f(d.Ist) + ' A). Ayarı ya da yol verme biçimini gözden geçirin.', K.sec, r.cih === 'MCB' ? 'kr' : '');
      }
      if (b.tip === 'NYM' && b.top) sorun(id, 'hata', 'NYM toprakta', 'NYM kablo toprağa döşenmez; NYY ya da N2XY seçin.', 'TS HD 60364-5-52', 'nym');
      if (b.gr === 'D1' && b.gn + d.adet - 1 > 9) sorun(id, 'uyari', 'Boru grubu', 'Yan yana 9 borudan sonrası için çizelge değeri yok; 9 devrenin katsayısı kullanıldı.', K.kat);
      if (dagit) {
        var enb = d.c.reduce(function (m, c) { return D[c].kr && D[c].kr.In > (m ? m.kr.In : 0) ? D[c] : m; }, null);
        if (enb && r.In <= enb.kr.In) sorun(id, 'uyari', 'Seçicilik', 'Besleme şalteri ' + f(r.In) + ' A, panodaki en büyük çıkış ' + fy(enb.kr.In) + ' A (' + (enb.q.kod || '') + '). En az bir kademe büyük olmalı.', K.sec, 'kr');
        if (tek.some(function (e) { return e.q.ust === id; }) && d.denge > 25 && d.Ib > 16) sorun(id, 'bilgi', 'Faz dengesi', 'R ' + f(d.If[0]) + ' A, S ' + f(d.If[1]) + ' A, T ' + f(d.If[2]) + ' A. Tek fazlı yükleri dağıtın.');
      }
    }; in3('adp', null);
    ana.ip = (1.02 + 0.98 * Math.exp(-3 * ana.r3 / ana.x3)) * Math.SQRT2 * ana.ik3;
    // ---- genel
    if (tt && !ana.kr.kak && ana.c.length) sorun('adp', 'uyari', 'TT düzeninde ana koruma', 'Pano gövdeleri ve dağıtım hatları için ana şaltere 300 mA, gecikmeli (S tipi) kaçak akım koruması ekleyin; çıkışlardaki korumalar bunun altında seçici kalır.', K.tt, 'kak');
    if (kz.tip === 'trafo') { if (kz.yuk > 100) sorun('adp', 'hata', 'Trafo gücü', 'Talep ' + f(R.S, 1) + ' kVA, trafo ' + f(kz.S) + ' kVA.', '', 'trafo'); else if (kz.yuk > 90) sorun('adp', 'uyari', 'Trafo yükü', 'Trafo %' + f(kz.yuk) + ' yükleniyor; büyümeye yer kalmıyor.', ''); }
    var kodlar = {}; Object.keys(D).forEach(function (id) { var c = String(D[id].q.kod || '').trim(); if (!c) return; if (kodlar[c]) sorun(id, 'uyari', 'Aynı kod', c + ' kodu iki yerde kullanılmış.', '', 'kod'); kodlar[c] = 1; });
    // ---- jeneratör ve transfer
    var JP = P9.filter(function (q) { if (!q.jen) return false; var u = q.ust, n = 0; while (u && n++ < 20) { var v = bul(p, u); if (!v) break; if (v.jen) return false; u = v.ust; } return true; });
    if (JP.length) {
      var gj = kay.jen || {}, tP = 0, tQ = 0, mot = [], jd = function (id) { var a = D[id]; if (a.tip === 'motor' && a.Ist) mot.push({ id: id, ad: a.q.kod || a.q.ad, Sst: (a.fz === 1 ? U0 : K3 * UN) * a.Ist / 1000 }); (a.c || []).forEach(jd); }; JP.forEach(function (q) { tP += D[q.id].P; tQ += D[q.id].Q; jd(q.id); });
      var J = R.jen = EK.jenSec(tP, tQ, mot, { S: num(gj.S), xd: num(gj.xd) || 12, xt: num(gj.xt) || 25, x0: num(gj.x0) || 6, sinir: num(gj.dus) || 20 }); J.pano = JP.map(function (q) { return q.id; });
      var jb = kbOku({ kTip: gj.kTip, L: gj.L == null || gj.L === '' ? 20 : gj.L }, A); J.L = jb.L; J.kIn = ust(IN.TMS.concat([2000, 2500, 3200, 4000]), J.In) || 4000; J.cih = J.kIn > 1600 ? 'ACB' : 'TMS'; for (var jn = 1; jn <= 8 && !J.kes; jn++) (jb.ile === 'Al' ? SAL : S16).forEach(function (S) { if (!J.kes && S >= 10 && S <= jb.enS && !(jn > 1 && S < 95) && izHesap(jb, S, jn, 3).iz >= J.kIn) { J.kes = S; J.adet = jn; } });
      J.kes = J.kes || 300; J.adet = J.adet || 8; J.kablo = kbYazi({ tip: 'pano', fz: 3 }, jb, J.kes, J.adet); J.kb = jb; J.yakit = 0.25 * J.P; J.tr = {}; var jr = r20(jb.ile, J.kes) * jb.L / J.adet, jp = r20(jb.ile, sirI(jb.ile, pe(J.kes)) >= 0 ? pe(J.kes) : J.kes) * jb.L / J.adet, jx = XK * jb.L / J.adet, acmaz = [];
      J.ikB = CMAX * UN / (K3 * Math.sqrt(jr * jr + Math.pow(J.xd * 1.1 / (1 + 0.6 * (num(gj.xd) || 12) / 100) + jx, 2)));
      JP.forEach(function (q) {
        var a = D[q.id]; J.tr[q.id] = EK.ust(EK.TRA, Math.max(a.kr.In, 0)) || 4000; var gz = function (id) { D[id].c.forEach(function (c) { var e = D[c], r = e.kr; if (e.tip === 'yedek' || (e.tip === 'pano' && !e.c.length)) return; e.ik1j = ik1(A.kIk * (jr + jp) + e.r1 - a.r1, J.X1 + 2 * jx + e.x1 - a.x1); if (!tt && !r.kak && !(e.upsU && e.upsU !== c)) { if (r.magOto && r.ayar) while (r.mag > 5 && ia(r) > e.ik1j) r.mag--; r.Ia = ia(r); if (e.ik1j < r.Ia - 0.5) { acmaz.push(e.q.kod || ''); sorun(c, e.tip === 'pano' ? 'bilgi' : 'uyari', 'Jeneratörde açma', 'Jeneratör çalışırken hata akımı ' + f(e.ik1j) + ' A, ani açma için ' + f(r.Ia) + ' A gerekir. Kaçak akım koruması ekleyin ya da ani açma ayarını küçültün.', K.jen, 'kakJ'); } } if (e.tip === 'pano') gz(c); }); }; gz(q.id);
      }); J.acmaz = acmaz;
      if (J.elle && J.S < J.ist - 0.5) sorun('adp', 'hata', 'Jeneratör gücü', 'Seçilen ' + f(J.S) + ' kVA; ' + (J.neden === 'motor' ? J.enb.ad + ' yol alırken gerilim düşümü %' + f(J.dus, 1) : 'talep ' + f(J.S0, 1) + ' kVA') + '. En az ' + f(J.ist) + ' kVA gerekir.', K.jen, 'jen');
      if (J.yukP < 30) sorun('adp', 'bilgi', 'Jeneratör az yüklü', 'Jeneratör %' + f(J.yukP) + ' yükle çalışır; %30 altında uzun süre çalıştırmak dizel motorda is ve yağ birikmesine yol açar.', '');
    }
    // ---- UPS
    R.ups = P9.filter(function (q) { return D[q.id].ups; }).map(function (q) {
      var d = D[q.id], U = d.U, z = []; U.id = q.id; if (U.elle && U.yuk > 100) sorun(q.id, 'hata', 'UPS gücü', 'Yük ' + f(d.cikS, 1) + ' kVA, UPS ' + fy(U.S) + ' kVA.', '', 'ups'); else if (U.elle && U.yuk > 80.5) sorun(q.id, 'uyari', 'UPS gücü', 'UPS %' + f(U.yuk) + ' yüklü; %80 üstünde büyümeye yer kalmaz.', '', 'ups');
      d.c.forEach(function (c) { var e = D[c]; if (e.tip !== 'yedek' && e.kr && !e.kr.kak && e.kr.Ia > U.ik) z.push(e.q.kod || ''); }); U.zayif = z; if (z.length) sorun(q.id, 'bilgi', 'UPS akü çalışması', 'Evirici kısa devrede en çok ' + f(U.ik) + ' A verir; ' + z.slice(0, 5).join(', ') + (z.length > 5 ? ' …' : '') + ' şalterini akü çalışmasında ani açtıramaz. Bypass varken açma sağlanır.', ''); return U;
    });
    // ---- parafudr: ana panoda, sonra besleme hattı 10 m'yi geçen her panoda
    var hava = kz.tip === 'sebeke' && (kay.seb !== 'yer'); P9.forEach(function (q) { var d = D[q.id], ana1 = q.id === 'adp', v = q.spd === 'yok' ? false : q.spd === 'var' ? true : A.spd !== 'yok' && (ana1 ? d.c.length > 0 : d.c.length > 0 && d.kb.L > 10); if (v) { d.spd = EK.spdSec(ana1 || (d.bina && LPSV(A.lps)), A.lps, hava, tt); d.spd.ayri = d.kr.In > d.spd.sig; } else d.spd = null; });
    if (LPSV(A.lps) && !ana.spd && ana.c.length) sorun('adp', 'hata', 'Parafudr', 'Yıldırımlık bulunan yapıda ana panoda Tip 1 parafudr gerekir.', K.spd, 'spd');
    // ---- seçicilik: her şalter, bağlı olduğu panonun besleme şalteriyle
    R.sec = []; Object.keys(D).forEach(function (id) { var d = D[id]; if (d.tip === 'yedek' || id === 'adp') return; var u = D[d.q.ust]; d.sec = EK.secici(u.kr, d.kr, u.ik3); R.sec.push({ ust: u.id, alt: id, s: d.sec }); });
    // ---- harmonik: trafo, gerilim bozulması
    R.har = { h3: ana.h3, thd: ana.thd, In: ana.IN3, Snl: ana.Snl, gh: 0, thdu: ana.Ib ? EK.thdu(ana.Ib, ana.thd / 100, ana.h3 / 100, ana.x3) : 0, K: EK.trafoK(ana.thd / 100, ana.h3 / 100) }; R.har.gh = ana.Snl / (kz.tip === 'trafo' ? kz.S : Math.max(R.S, 1)) * 100;
    if (kz.tip === 'trafo') { kz.yukH = kz.yuk * R.har.K; if (kz.yukH > 100 && kz.yuk <= 100) sorun('adp', 'uyari', 'Trafo harmonik yükü', 'Harmonik kayıplarla trafo %' + f(kz.yukH) + ' yüklenmiş gibi ısınır (K = ' + f(R.har.K, 2) + ').', 'TS EN 50464-3'); }
    if (R.har.thdu > 8) sorun('adp', 'uyari', 'Gerilim harmonik bozulması', 'Ana barada yaklaşık %' + f(R.har.thdu, 1) + '; sınır %8. Sürücülere şok bobini ya da filtre koyun.', K.thd); else if (R.har.thdu > 5) sorun('adp', 'bilgi', 'Gerilim harmonik bozulması', 'Ana barada yaklaşık %' + f(R.har.thdu, 1) + '. Hassas cihazlar için %5 altı istenir.', K.thd);
    // ---- kompanzasyon
    var tan = function (c) { return Math.tan(Math.acos(Math.min(1, c))); }; R.qc = R.P > 0 && R.cos < A.cos2 ? R.P * (tan(R.cos) - tan(A.cos2)) : 0;
    if (R.qc > 0) { R.sabit = kz.tip === 'trafo' ? OG.sabitKvar(kz.S) : 0; R.kademe = OG.kademe(Math.max(0, R.qc)); R.kvar = R.kademe ? R.kademe.top : R.qc; R.kompI = 1.43 * R.kvar * 1000 / (K3 * UN); R.kompIn = ust(IN.TMS, R.kompI) || 1600; var kq = kbOku({ L: 5 }, A); for (var ci = 0; ci < S16.length; ci++) { if (S16[ci] < 2.5 || S16[ci] > kq.enS) continue; if (izHesap(kq, S16[ci] , 1, 3).iz >= R.kompIn && (kq.ile === 'Cu' || S16[ci] >= 16)) { R.kompS = S16[ci]; break; } } R.kompCiz = A.komp !== false && A.komp !== 'false';
      var kt = R.kompTip = EK.kompTip(R.har.gh, R.har.h3), Sk = K3 * UN * ana.ik3 / 1000; R.rez = Math.sqrt(Sk * 1000 / R.kvar); if (!kt.p && R.har.thd > 5 && R.rez < 13.5) { kt = R.kompTip = { ad: 'Güçlendirilmiş kondansatör (480 V) ve seri reaktör', U: 480, p: R.har.h3 > 10 ? 14 : 7, rez: 1 }; } if (kt.p) kt.f = 50 / Math.sqrt(kt.p / 100); if (kt.filtre) sorun('adp', 'uyari', 'Kompanzasyon ve harmonik', 'Doğrusal olmayan yük kaynak gücünün %' + f(R.har.gh) + '\'i. Hazır kondansatör yerine ölçümle seçilen harmonik filtre gerekir.', ''); }
    // ---- sıra (pano, yükleri, alt panolar) ve durum
    var gez = function (id) { R.sira.push(id); D[id].c.filter(function (c) { return D[c].tip !== 'pano'; }).forEach(function (c) { R.sira.push(c); }); D[id].c.filter(function (c) { return D[c].tip === 'pano'; }).forEach(gez); }; gez('adp');
    var s9 = { hata: 0, uyari: 1, bilgi: 2 }; R.sorun.sort(function (a, b) { return s9[a.sev] - s9[b.sev] || R.sira.indexOf(a.id) - R.sira.indexOf(b.id); }); R.hata = R.sorun.filter(function (q) { return q.sev === 'hata'; }).length; R.uyari = R.sorun.filter(function (q) { return q.sev === 'uyari'; }).length;
    R.sira.forEach(function (id) { var m = R.sorun.filter(function (q) { return q.id === id && q.sev !== 'bilgi'; })[0]; D[id].durum = m ? m.sev : 'uygun'; });
    p.n.forEach(function (q) { delete q.fz; });
    return R;
  }

  // ------------------------------------------------------------ otomatik düzeltme: yalnız sorunlu devrenin elle girilmiş değerleri serbest bırakılır, eksik koruma eklenir
  function duzelt(p) {
    var yap = [], tur, once = hesapla(p), ilk = once.hata + once.uyari;
    for (tur = 0; tur < 6; tur++) {
      var R = hesapla(p), deg = false; R.sorun.forEach(function (s) {
        var q = bul(p, s.id); if (!q || !s.duz) return; var kaydet = function (t) { deg = true; yap.push({ id: s.id, kod: q.kod, ne: t }); };
        if (s.duz === 'kb' && q.kbEl) { q.kbEl = false; kaydet('kesit hesaba bırakıldı'); } else if (s.duz === 'kb' && q.krEl && s.ad !== 'Gerilim düşümü') { q.krEl = false; kaydet('şalter hesaba bırakıldı'); }
        else if (s.duz === 'kr' && q.krEl) { q.krEl = false; kaydet('şalter hesaba bırakıldı'); }
        else if (s.duz === 'kak' && !(s.ad.slice(0, 2) === 'TT' ? +q.kak : +q.kak === 30)) { q.kak = s.ad.slice(0, 2) === 'TT' && (q.tip === 'motor' || q.tip === 'genel' || q.tip === 'pano') ? 300 : 30; kaydet(q.kak + ' mA kaçak akım koruması eklendi'); }
        else if (s.duz === 'yol' && (q.yol || 'dog') === 'dog') { q.yol = 'yd'; kaydet('yıldız-üçgen yol verme seçildi'); } else if (s.duz === 'yol' && q.yol === 'yd') { q.yol = 'sur'; kaydet('frekans sürücüsü seçildi'); }
        else if (s.duz === 'kakJ' && !+q.kak) { q.kak = q.tip === 'priz' || q.tip === 'sarj' ? 30 : 300; kaydet(q.kak + ' mA kaçak akım koruması eklendi'); } else if (s.duz === 'jen' && p.kay.jen && p.kay.jen.S) { p.kay.jen.S = ''; kaydet('jeneratör gücü hesaba bırakıldı'); } else if (s.duz === 'ups' && q.upsS) { q.upsS = ''; kaydet('UPS gücü hesaba bırakıldı'); } else if (s.duz === 'spd') { p.ayar.spd = 'oto'; q.spd = ''; kaydet('parafudr eklendi'); }
        else if (s.duz === 'nym') { q.kTip = 'NYY'; kaydet('kablo NYY yapıldı'); }
        else if (s.duz === 'trafo' && p.kay.S) { p.kay.S = ''; kaydet('trafo gücü hesaba bırakıldı'); }
        else if (s.duz === 'kod') { q.kod = kodUret(p, q.ust, q.tip); kaydet('yeni kod verildi'); }
        else if (s.duz === 'ust' || (s.duz === 'kb' && s.ad === 'Gerilim düşümü')) { var u = bul(p, q.ust); if (u && u.kbEl) { u.kbEl = false; kaydet('pano besleme kesiti hesaba bırakıldı'); } }
      }); if (!deg) break;
    }
    var son = hesapla(p); return { yap: yap, once: ilk, kalan: son.hata + son.uyari };
  }

  // ------------------------------------------------------------ gösterim yazıları
  function krYazi(r) { return r.cih === 'MKS' ? 'MKŞ ' + fy(r.a) + '–' + fy(r.b) + ' A' : r.cih === 'MCB' ? r.eg + f(r.In) : (r.cih === 'ACB' ? 'ATŞ ' : 'TMŞ ') + f(r.In) + ' A'; }
  var KIR = { 'Kablo şalterle korunmuyor': [7, 11], 'Şalter küçük': [5, 7], 'Motor koruma aralığı': [5, 7], 'Gerilim düşümü': [13], 'Hata akımında açma': [16, 17], 'Kesme kapasitesi': [8], 'En küçük kesit': [9], 'NYM toprakta': [9], 'Kablo ısıl dayanımı': [9], 'Nötr akımı': [9, 11], 'Güç girilmedi': [3], 'Kablo boyu girilmedi': [10], 'Prizde 30 mA': [7], 'Araç şarjda 30 mA': [7], 'TT şebekede kaçak akım koruması': [7], 'TT düzeninde ana koruma': [7], 'Seçicilik': [7], 'Yol almada açma': [7], 'Tek fazlı motor': [3, 6], 'Doğrudan yol verme sınırı': [3], 'Aynı kod': [0], 'Boru grubu': [11], 'Jeneratörde açma': [17] };
  function cetvel(R) {   // [Kod, Açıklama, Bağlı, P, cosφ, Ib, Faz, Koruma, Icu, Kablo, L, Iz, ΔU hat, ΔU toplam, Sınır, Ik3, Ik1, Ia, Durum]
    return R.sira.map(function (id) { var d = R.d[id], q = d.q, u = q.ust ? R.d[q.ust].q.kod : R.kay.tip === 'trafo' ? 'TR' : 'Şebeke', y = d.tip === 'yedek'; var kir = {}; R.sorun.forEach(function (s) { if (s.id === id && s.sev !== 'bilgi') (KIR[s.ad] || []).forEach(function (j) { if (kir[j] !== 'hata') kir[j] = s.sev; }); }); return { id: id, pano: d.tip === 'pano', durum: d.durum, kir: kir, h: [q.kod || '', q.ad || '', u, y ? null : d.P, y ? null : d.cos, y ? null : d.Ib, d.fz === 1 ? 'RST'[d.fazI || 0] : 'RST', krYazi(d.kr) + (d.kr.kak ? ' + ' + d.kr.kak + ' mA' : ''), d.kr.ka, y ? '' : d.kablo, y ? null : d.kb.L, y ? null : d.iz, y ? null : d.dh, y ? null : d.tip === 'pano' && !d.du && d.dt ? d.dt : d.du, y ? null : d.sin, y ? null : d.ik3, y ? null : d.ik1, y ? null : d.kr.Ia] }; });
  }
  var BAS = ['Kod', 'Açıklama', 'Bağlı', 'P (kW)', 'cos φ', 'Ib (A)', 'Faz', 'Koruma', 'Icu (kA)', 'Kablo', 'Boy (m)', 'Iz (A)', 'ΔU hat (%)', 'ΔU top. (%)', 'Sınır (%)', 'Ik3 (kA)', 'Ik1 (A)', 'Ia (A)'], OND = [0, 0, 0, 2, 2, 1, 0, 0, 0, 0, 0, 1, 2, 2, 1, 2, 0, 0];

  // I²t ve seçicilik cetveli
  var KBAS = ['Devre', 'Şalter', 'Ik3 (kA)', 'Geçen I²t (kA²s)', 'Kablo k²S² (kA²s)', 'Isıl', 'Üst şalter', 'Ir oranı (en az 1,6)', 'Seçicilik sınırı', 'Seçicilik', 'Jeneratörde Ik1 / Ia (A)'];
  function korumaC(R) {
    var e = function (v) { return v / 1000 >= 1000 ? f(v / 1000) : f(v / 1000, 1); }; return R.sira.map(function (id) {
      var d = R.d[id], r = d.kr, s = d.sec, u = d.q.ust ? R.d[d.q.ust] : null, y = d.tip === 'yedek', ana = id === 'adp', ok = ana || y ? null : d.isil >= r.gec, kir = {}; if (ok === false) kir[5] = r.gecK === 'tipik' ? 'uyari' : 'hata'; if (s && s.son !== 'tam') kir[9] = s.son === 'yok' ? 'uyari' : ''; if (d.ik1j != null && !r.kak && d.ik1j < r.Ia - 0.5) kir[10] = 'uyari';
      return { id: id, pano: d.tip === 'pano', durum: d.durum, kir: kir, h: [d.q.kod || '', krYazi(r) + (r.tsd ? ', ' + fy(r.tsd) + ' s' : ''), f(r.ikB, 1), ana || y ? '-' : e(r.gec) + { std: '', tipik: ' (tipik)', elle: ' (katalog)', sure: ' (süreden)' }[r.gecK], ana ? 'OG tarafı korur' : y ? '-' : e(d.isil), ok == null ? '-' : ok ? 'uygun' : 'yetersiz', u ? u.q.kod || '' : '-', s ? fy(s.oran) : '-', s ? (s.son === 'tam' ? 'bütün akımlarda' : f(s.Is) + ' A') : '-', s ? s.son : '-', d.ik1j != null ? f(d.ik1j) + ' / ' + (r.kak ? 'kaçak akım' : f(r.Ia)) : '-'] };
    });
  }
  function korumaNot(R) {
    return ['Isıl dayanım: şalterin geçirdiği I²t, kablonun k²S² değerinden küçük olmalı (TS HD 60364-4-43 md. 434.5.2). k: bakır XLPE 143, PVC 115; alüminyum XLPE 94, PVC 76.', 'Geçen enerji: otomatik sigortada TS EN 60898-1 Ek ZA sınıf 3 sınırı. Kompakt ve motor koruma şalterinde tipik değerdir, seçilen ürünün kataloğundan doğrulanır.', 'Seçicilik: aşırı yükte ayar oranı en az 1,6; kısa devrede üst şalterin ani açma alt eşiği (ayar x 0,8) alttaki panonun kısa devre akımından büyükse tamdır. "Kısmi" devrede yazılı akıma kadar yalnız alttaki açar.', 'Sınırın üstündeki akımlar için imalatçının seçicilik tablosu kullanılır ya da üst şalterde kısa gecikme (0,1–0,3 s) seçilir.'].concat(R.jen ? ['Jeneratör sütunu: jeneratör çalışırken en küçük faz-koruma akımı (geçici reaktansla) ve ani açma için gereken akım.'] : []);
  }
  function kaynakC(p, R) {   // [{ad, g: sütun genişlikleri, b: başlık, s: satırlar}]
    var o = [], D = R.d, J = R.jen, h = R.har, k = R.kay;
    if (J) o.push({ ad: 'JENERATÖR', g: [62, 70], b: null, s: [['Beslenen panolar', J.pano.map(function (id) { return D[id].q.kod || ''; }).join(', ')], ['Talep', f(J.P, 1) + ' kW, ' + f(J.S0, 1) + ' kVA'], ['En zor yol alma', J.enb ? J.enb.ad + ', ' + f(J.enb.Sst) + ' kVA' : '-'], ['Gereken güç', f(J.ist) + ' kVA (' + (J.neden === 'motor' ? 'motor yol alması' : 'talep, %80 yükleme') + ')'], ['Seçilen', f(J.S) + ' kVA, ' + f(0.8 * J.S) + ' kW, ' + f(J.In) + ' A'], ['Yol almada gerilim düşümü', '%' + f(J.dus, 1)], ['Yüklenme', '%' + f(J.yukP) + ' (kW)'], ['Kısa devre Ik3', f(J.ik3, 2) + ' kA'], ['Şalter', (J.cih === 'ACB' ? 'ATŞ ' : 'TMŞ ') + f(J.kIn) + ' A'], ['Kablo', J.kablo + ', ' + f(J.L) + ' m'], ['Transfer şalteri', J.pano.map(function (id) { return (D[id].q.kod || '') + ' 4x' + f(J.tr[id]) + ' A'; }).join(', ')], ['Yakıt, talep yükünde', 'yaklaşık ' + f(J.yakit) + ' L/saat']] });
    R.ups.forEach(function (U) { var d = D[U.id]; o.push({ ad: 'UPS, ' + (d.q.kod || ''), g: [62, 70], b: null, s: [['Çıkış talebi', f(d.cikP, 1) + ' kW, ' + f(d.cikS, 1) + ' kVA'], ['Seçilen', fy(U.S) + ' kVA, %' + f(U.yuk) + ' yük'], ['Şebekeden çekilen (akü şarjı dahil)', f(U.Pg, 1) + ' kW'], ['Giriş akımı, tam yükte', f(d.Ib) + ' A'], ['Akü süresi', fy(U.t) + ' dk'], ['Akü enerjisi', f(U.E, 1) + ' kWh'], ['Akü grubu', U.blok + ' x 12 V' + (U.kol > 1 ? ', ' + U.kol + ' kol' : '') + ', ' + U.Ah + ' Ah (' + U.Udc + ' V)'], ['Evirici kısa devre akımı', f(U.ik) + ' A']] }); });
    var sp = panolar(p).filter(function (q) { return D[q.id].spd; }); if (sp.length) o.push({ ad: 'PARAFUDRLAR', g: [18, 20, 26, 24, 24, 20], b: ['Pano', 'Tip', 'Iimp / In', 'Uc, Up', 'Ön sigorta', 'PE'], s: sp.map(function (q) { var s = D[q.id].spd; return [q.kod || '', s.tip + ', ' + s.sema, s.iimp ? fy(s.iimp) + ' kA (10/350)' : s.In + ' kA (8/20)', s.Uc + ' V, ' + fy(s.Up) + ' kV', s.ayri ? s.sig + ' A gG' : 'pano şalteri', s.S + ' mm²']; }) });
    o.push({ ad: 'HARMONİK VE KOMPANZASYON', g: [62, 70], b: null, s: [['Ana panoda THDi / 3. harmonik', '%' + f(h.thd, 1) + ' / %' + f(h.h3, 1)], ['Nötr akımı (3. harmonikten)', f(h.In, 1) + ' A'], ['Ana barada gerilim bozulması THDu', 'yaklaşık %' + f(h.thdu, 1) + ' (sınır %8)'], ['Doğrusal olmayan yük / kaynak', '%' + f(h.gh, 1)]].concat(k.tip === 'trafo' ? [['Trafo harmonik katsayısı K', f(h.K, 3) + ', etkin yük %' + f(k.yukH)]] : [], R.qc > 0 ? [['Kompanzasyon', f(R.qc, 1) + ' kVAr gerekli, ' + fy(R.kvar) + ' kVAr'], ['Kondansatör tipi', R.kompTip.ad + (R.kompTip.p ? ', p = %' + R.kompTip.p + ' (' + f(R.kompTip.f) + ' Hz)' : '')], ['Rezonans derecesi', f(R.rez, 1) + ' (' + f(R.rez * 50) + ' Hz)' + (R.kompTip.p ? ', reaktörle önlenir' : '')]] : [['Kompanzasyon', 'gerekmiyor']]) }); return o;
  }
  function yontem(R) {
    var A = R.ayar, k = R.kay, D = duKat(A);
    return [['Güç ve akım', 'Motorda şebekeden çekilen güç P = Pmil / η. Pano talebi: Σ(P · ku) · ks; aktif ve reaktif güçler faz faz toplanır, pano akımı en yüklü fazınkidir. Tek fazlı yükler, fazı elle seçilmemişse, büyükten küçüğe en boş faza dağıtılır. Üç fazda Ib = P / (√3 · 400 · cos φ), tek fazda Ib = P / (230 · cos φ). Motorun cos φ ve verimi yazılmazsa IE3, 4 kutuplu motorların tipik değerleri alınır.', ''],
      ['Akım taşıma', 'Iz = Iz0 · kθ · kg · n; Ib ≤ In ≤ Iz. Hava ' + fy(num(A.th)) + ' °C, toprak ' + fy(num(A.tt)) + ' °C, toprak ısıl direnci 2,5 K·m/W. Devre sayısı yazılmazsa aynı panodan çıkan devrelerin (en çok 9) birlikte gittiği kabul edilir.', K.iz + '; ' + K.kat],
      ['Gerilim düşümü', 'Üç faz ΔU = √3 · Ib · L · (cos φ / (k · S) + x · sin φ) / 400, tek faz ΔU = 2 · Ib · L · (…) / 230; k = ' + fy(D.Cu) + ' (bakır, yönetmelik değeri), ' + fy(D.Al) + ' (alüminyum; yönetmelikte değer yok, varsayım), x = 0,08 Ω/km. Pano hatlarında talep akımı, yüklerde tam yük akımı kullanılır. ' + (A.du === 'hd' ? 'Sınırlar kaynaktan ölçülür: ' + (k.tip === 'trafo' ? 'aydınlatma ve priz %6, diğer %8.' : 'aydınlatma ve priz %3, diğer %5.') : 'Aydınlatma ve priz %1,5, diğer yükler %3; ' + (k.tip === 'trafo' ? 'ana panodan ya da ayrı bina panosundan ölçülür. Trafodan bu panolara en çok %5.' : 'bağlantı noktasından ölçülür.') + ' Ana pano yapı bağlantı kutusu yerine geçer.'), A.du === 'hd' ? K.duHd : K.du],
      ['Kısa devre', 'En büyük akım: c = 1,1, iletkenler 20 °C. En küçük faz-koruma akımı: c = 0,9, iletken direnci ' + fy(A.kIk) + ' · R20, trafonun sıfır bileşen empedansı doğru bileşene eşit. Koruma iletkeni çizelge 54.2 kesitinde. Motorların kısa devreye katkısı eklenmedi.', K.kd + '; TS EN 60228; ' + K.pe],
      ['Koruma', 'In ≥ ' + fy(A.pay) + ' · Ib. Pano besleme şalteri panodaki en büyük çıkıştan en az bir kademe büyük. ' + (A.dagitim === 'TT' ? 'TT düzeninde dolaylı dokunma koruması kaçak akım şalteriyledir.' : 'TN düzeninde Ik1 ≥ Ia: B 5·In, C 10·In, D 20·In; kompakt şalterde ayar · In · 1,2; motor koruma şalterinde 13 · Ir · 1,2.') + ' Kesme kapasitesi bağlı olunan baradaki Ik3 değerinden küçük olamaz.', K.kor + '; ' + (A.dagitim === 'TT' ? K.tt : K.acma) + '; ' + K.icu],
      ['Motor yol verme', k.tip === 'trafo' ? 'Kendi trafosu olan tesiste yol alma anında gerilim düşümü %15 sınırını aşmamalı. Yol alma akımı: doğrudan 6,5, yıldız-üçgen 2,2, yumuşak yol verici 3,5, sürücü 1,2 · Ib; cos φ 0,35 (tipik değerler).' : 'Kendi trafosu olmayan tesiste doğrudan yol verme sınırı: köyde 7,5 kW, havai şebekede 15 kW, yeraltı kablolu şebekede 30 kW.', K.md52],
      ['Isıl dayanım (I²t)', 'Şalterin geçirdiği I²t ≤ k² · S². k: bakır XLPE 143, PVC 115; alüminyum XLPE 94, PVC 76. Otomatik sigortada geçen enerji enerji sınırlama sınıfı 3 için izin verilen en büyük değerdir. Kompakt ve motor koruma şalterinde standart sınır olmadığından gövdeye göre tipik değer alınır; şalterin katalog değeri yazılabilir. Kısa gecikme seçilirse I²t = Ik3² · (gecikme + 0,06 s).', K.isil + '; TS EN 60898-1 Ek ZA'],
      ['Seçicilik', 'Aşırı yükte üst şalter ayarı alttakinin en az 1,6 katı. Kısa devrede sınır, üst şalterin ani açma alt eşiğidir (ayar x 0,8); kısa gecikme varsa şalterin Icw değeri (yazılmazsa 12 · In). Sınırın üstü imalatçı tablosundan doğrulanır. Eğrilerin standart noktaları arası tipiktir.', K.sec + '; ' + K.egri],
      ['Harmonik', 'Üçüncü harmonik payına göre kablo katsayısı: %15\'e kadar 1; %33\'e kadar 0,86 (faz akımıyla); %45\'e kadar 0,86 ve üstünde 1 (nötr akımıyla, IN = 3 · h3 · Ib). %15 üstünde nötr faz kesitindedir. Panolarda yüklerin harmonikleri aritmetik toplanır (güvenli taraf). Gerilim bozulması ve trafo katsayısı 6 darbeli doğrultucu dağılımı kabulüyle yaklaşıktır. Kondansatör tipi doğrusal olmayan yükün kaynak gücüne oranından (%10, %20, %50 sınırları) seçilir.', K.har + '; ' + K.thd + '; TS EN 50464-3']].concat(R.jen ? [['Jeneratör', 'Güç, talebin %80 yüklemeyle karşılığı ile en zor motorun yol almasında gerilim düşümü %' + fy(num(((R.kayG || {}).jen || {}).dus) || 20) + ' sınırından büyük olanıdır: ΔU = x\'d · Sst / (S + x\'d · Sst). Ik3 x"d ile, en küçük hata akımı (2 · x\'d + x0) / 3 ile hesaplanır. Reaktanslar yazılmazsa tipik değerler (x"d %12, x\'d %25, x0 %6) alınır.', K.jen]] : [], R.ups.length ? [['UPS', 'Güç, çıkış talebinin %80 yüklemeyle karşılığıdır. Besleme kablosu ve şalteri UPS tam yükü, verim ve %10 akü şarjına göre seçilir. Akü: E = P · t / 0,95; kısa süreli boşalmada kapasite katsayısı tipiktir, imalatçının boşalma tablosundan doğrulanır.', '']] : [], [
      ['Parafudr', 'Ana panoda ve besleme hattı 10 m\'yi geçen panolarda. Yıldırımlık varsa ya da besleme havai hatlıysa ana panoda Tip 1+2, diğerlerinde Tip 2. Uc 275 V, Up en çok 1,5 kV; bağlantı iletkenleri toplam 0,5 m\'yi geçmez.', K.spd],
      ['Kapsam', 'Kompakt şalterin gerçek I²t ve seçicilik değerleri, UPS ve jeneratörün kesin verileri ile pano ısı hesabı imalatçıdan alınır. Sonuçlar proje müellifinin kontrolüne yardımcıdır, onun yerine geçmez.', '']]);
  }
  function malzeme(p, R) {   // [[grup, [[malzeme, özellik, net, miktar, birim, yer]]]]
    var G = [], g = function (ad) { var L = []; G.push([ad, L]); return L; }, D = R.d, pay = 1 + num(R.ayar.kPay) / 100, M = {}, ek = function (ad, k, kod, m) { var a = M[ad] = M[ad] || {}, e = a[k] = a[k] || { m: 0, y: [] }; e.m += m; if (e.y.indexOf(kod) < 0) e.y.push(kod); };
    var bes = g('Besleme'); if (R.kay.tip === 'trafo') bes.push(['Dağıtım trafosu', f(R.kay.S) + ' kVA, uk %' + fy(R.kay.uk) + ', Dyn11, 400/231 V', '', 1, 'adet', 'TR']); else bes.push(['AG şebeke bağlantısı', 'bağlantı noktasında Ik ' + fy(R.kay.ik) + ' kA', '', 1, 'adet', '-']);
    if (R.jen) { var J = R.jen; bes.push(['Dizel jeneratör grubu', f(J.S) + ' kVA, 400/231 V, cos φ 0,8, otomatik devreye girmeli', '', 1, 'adet', 'JEN']); ek('salter', (J.cih === 'ACB' ? CIH.ACB : CIH.TMS) + '|' + f(J.kIn) + ' A, ' + f(ust(KA[J.cih], J.ik3)) + ' kA, 3P', 'JEN', 1); J.pano.forEach(function (id) { ek('ats', 'Otomatik transfer şalteri|4P, ' + f(J.tr[id]) + ' A, mekanik ve elektrik kilitli', D[id].q.kod || '', 1); }); if (J.L > 0) ek('kablo', J.kablo.replace(/^(\S+) \d+x\(((?:[^()]|\([^()]*\))*)\) mm²$/, '$1 $2 mm²') + '|0,6/1 kV' + (J.kb.ile === 'Al' ? ', alüminyum' : ', bakır'), 'JEN', J.L * J.adet); }
    R.ups.forEach(function (U) { bes.push(['Kesintisiz güç kaynağı (UPS)', fy(U.S) + ' kVA, 3/3 faz, çift çevrim, statik bypass; akü ' + U.kol * U.blok + ' x 12 V ' + U.Ah + ' Ah, ' + fy(U.t) + ' dk', '', 1, 'adet', D[U.id].q.kod || '']); });
    var pn = g('Panolar'); R.sira.forEach(function (id) { var d = D[id]; if (d.tip === 'pano') pn.push([d.q.ad || 'Pano', (d.q.kod || '') + ', ' + d.c.length + ' çıkış, giriş ' + f(d.kr.In) + ' A, bara kısa devresi ' + f(d.ik3, 1) + ' kA', '', 1, 'adet', d.q.kod || '']); });
    R.sira.forEach(function (id) {
      var d = D[id], r = d.kr, k = d.q.kod || '', kut = d.fz === 1 ? '1P+N' : d.tip === 'motor' ? '3P' : r.cih === 'MCB' ? '3P+N' : '3P'; ek('salter', CIH[r.cih] + '|' + (r.cih === 'MKS' ? fy(r.a) + '–' + fy(r.b) + ' A, ' : r.cih === 'MCB' ? r.eg + f(r.In) + ', ' : f(r.In) + ' A, ') + f(r.ka) + ' kA, ' + kut, k, 1);
      if (d.spd) { ek('spd', 'Parafudr|' + d.spd.tip + ', ' + d.spd.sema + ', ' + (d.spd.iimp ? 'Iimp ' + fy(d.spd.iimp) + ' kA' : 'In ' + d.spd.In + ' kA') + ', Uc ' + d.spd.Uc + ' V, Up ≤ ' + fy(d.spd.Up) + ' kV', k, 1); if (d.spd.ayri) ek('spd', 'Parafudr ön sigortası|3 x ' + d.spd.sig + ' A gG, sigortalı ayırıcı', k, 1); }
      if (r.kak) ek('kak', 'Kaçak akım koruma şalteri|' + f(ust([25, 40, 63, 80, 100, 125, 160, 250, 400, 630, 1000, 1600], r.In)) + ' A, ' + r.kak + ' mA' + (d.tip === 'pano' ? ' gecikmeli (S)' : '') + ', ' + (d.fz === 1 ? '2P' : '4P') + (d.tip === 'sarj' ? ', B tipi ya da A tipi + 6 mA DC algılama' : ', A tipi'), k, 1);
      if (d.tip === 'motor') { if (r.yol === 'dog') ek('motor', 'Kontaktör|AC-3, en az ' + f(Math.ceil(d.Ib)) + ' A', k, 1); else if (r.yol === 'yd') { ek('motor', 'Yıldız-üçgen kontaktör takımı|' + fy(d.Pg) + ' kW, ana ve üçgen kontaktörü en az ' + f(Math.ceil(d.Ib * 0.58)) + ' A (AC-3), zaman röleli', k, 1); } else ek('motor', YOL[r.yol][0] + '|' + fy(d.Pg) + ' kW, en az ' + f(Math.ceil(d.Ib)) + ' A', k, 1); if (r.cih !== 'MKS' && r.yol !== 'sur' && r.yol !== 'yum') ek('motor', 'Aşırı akım rölesi|motor akımı ' + f(d.Ib, 1) + ' A' + (r.yol === 'yd' ? ', üçgen kolda ' + f(d.Ib * 0.58, 1) + ' A' : ''), k, 1); }
      if (d.tip !== 'yedek' && d.kb.L > 0) ek('kablo', d.kablo.replace(/^(\S+) \d+x\(((?:[^()]|\([^()]*\))*)\) mm²$/, '$1 $2 mm²') + '|' + (d.kb.tip === 'NYM' ? '300/500 V' : '0,6/1 kV') + (d.kb.ile === 'Al' ? ', alüminyum' : ', bakır'), k, d.kb.L * d.adet);
    });
    var yaz = function (ad, k, br) { var a = M[k]; if (!a) return; var L = g(ad); Object.keys(a).forEach(function (q) { var s = q.split('|'), e = a[q], kb = k === 'kablo'; L.push([s[0], s[1], kb ? e.m : '', kb ? Math.ceil(e.m * pay) : e.m, br, e.y.join(', ')]); }); };
    yaz('Şalterler', 'salter', 'adet'); yaz('Motor yol verme', 'motor', 'adet'); yaz('Kaçak akım koruma', 'kak', 'adet'); yaz('Transfer', 'ats', 'adet'); yaz('Parafudr', 'spd', 'adet'); yaz('Kablolar', 'kablo', 'm');
    if (R.qc > 0) g('Kompanzasyon').push(['Kompanzasyon panosu', 'gereken ' + f(R.qc, 1) + ' kVAr; ' + (R.kademe ? R.kademe.n + ' kademe (2 x ' + fy(R.kademe.a) + ' + ' + (R.kademe.n - 2) + ' x ' + fy(R.kademe.b) + ' kVAr)' : '') + (R.kompTip.p ? ', %' + R.kompTip.p + ' seri reaktörlü' : '') + ', giriş ' + f(R.kompIn) + ' A', '', 1, 'adet', 'ADP']);
    return G;
  }

  // ------------------------------------------------------------ Excel'den yapıştırma. Sütun başlığı varsa adından, yoksa sıradan (kod, açıklama, güç, faz, cos φ, boy, tür, pano) tanınır
  function tl(s) { return String(s == null ? '' : s).replace(/İ/g, 'i').replace(/I/g, 'ı').toLocaleLowerCase('tr').trim(); }
  function turTahmin(kod, ad, tur) {
    var t = tl(tur), a = tl(ad), k = tl(kod); var b = function (s) { return /motor|pompa|fan|kompres|torna|freze|vinç|asans|konvey|pres|testere|hidrofor|aspirat|vantilat|matkap|taşlama|cnc/.test(s) ? 'motor' : /aydınlat|armat|lamba|projekt/.test(s) ? 'ayd' : /priz/.test(s) ? 'priz' : /şarj|sarj|ev charger/.test(s) ? 'sarj' : /yedek/.test(s) ? 'yedek' : /pano|mcc/.test(s) ? 'pano' : ''; };
    return b(t) || (t && /genel|yük|diğer/.test(t) ? 'genel' : '') || b(a) || { m: 'motor', a: 'ayd', p: 'priz', 'ş': 'sarj', y: 'yedek', g: 'genel' }[(/^([a-zçğıöşü])[-\s]?\d/.exec(k) || [])[1]] || 'genel';
  }
  function gucOku(v, bas) { var s = String(v == null ? '' : v).trim(), n = num(s.replace(/[^\d.,-]/g, '')); if (!n) return 0; if (/hp|bg|ps/i.test(s) || /hp|\(bg\)/i.test(bas || '')) return Math.round(n * 0.7355 * 1000) / 1000; if (/kw/i.test(s)) return n; if (/(^|[^k])w\b/i.test(s.replace(/[\d.,\s]/g, '')) || /\(w\)/i.test(bas || '')) return (/^\d{1,3}(\.\d{3})+$/.test(s.replace(/[^\d.,]/g, '')) ? +s.replace(/\D/g, '') : n) / 1000; return n; }
  function oku(metin) {
    var L = String(metin || '').replace(/\r/g, '').split('\n').filter(function (s) { return s.trim(); }); if (!L.length) return { satir: [], hata: [] };
    var ay = L[0].indexOf('\t') >= 0 ? '\t' : L[0].indexOf(';') >= 0 ? ';' : L.some(function (s) { return s.indexOf('\t') >= 0; }) ? '\t' : ';', T = L.map(function (s) { return s.split(ay).map(function (q) { return q.trim().replace(/^"|"$/g, ''); }); });
    var AD = [['kod', /^(kod|no|sıra|poz|tag|etiket)/], ['pano', /pano|bağlı|besle/], ['ad', /açıkla|ad[ıi]?$|yük ad|cihaz|makine|ekipman|tanım|isim/], ['P', /güç|kw|kurulu|\bp\b|hp/], ['faz', /faz/], ['cos', /cos|φ|güç kat/], ['L', /uzun|boy|mesafe|metre|\(m\)/], ['tip', /tür|tip|cins/], ['ku', /kullan|talep|ku$|eş/], ['eta', /verim|η/]], S = {}, bas = null, i;
    for (i = 0; i < Math.min(3, T.length) && !bas; i++) { var es = {}, say = 0; T[i].forEach(function (h, j) { var t = tl(h); if (!t || /^[\d.,]+$/.test(t)) return; for (var a = 0; a < AD.length; a++) if (es[AD[a][0]] == null && AD[a][1].test(t)) { es[AD[a][0]] = j; say++; break; } }); if (say >= 2 && es.P != null) { bas = T[i]; S = es; T = T.slice(i + 1); } }
    if (!bas) S = { kod: 0, ad: 1, P: 2, faz: 3, cos: 4, L: 5, tip: 6, pano: 7 };
    var o = [], h = []; T.forEach(function (r, j) { var al = function (k) { return S[k] == null ? '' : r[S[k]] || ''; }, P = gucOku(al('P'), bas && bas[S.P]), ad = al('ad'), kod = al('kod'), tip = turTahmin(kod, ad, al('tip')); if (tip === 'pano' && P > 0) tip = 'genel'; if (!P && tip !== 'yedek') { if (ad || kod) h.push((j + 1) + '. satır (' + (ad || kod) + '): güç okunamadı'); return; } if (/^(toplam|genel toplam|ara toplam)/.test(tl(ad) || tl(kod))) return;
      var fz = tl(al('faz')); o.push({ kod: kod, ad: ad || kod, P: fy9(P), tip: tip, faz: fz ? (/^1|mono|tek|^[rst]$|l1$/.test(fz) ? 1 : 3) : (tip === 'motor' ? (P <= 1.5 ? 1 : 3) : P > 3.5 ? 3 : 1), fazEl: /^[rst]$/.test(fz) ? fz.toUpperCase() : '', cos: num(al('cos')) > 0 && num(al('cos')) <= 1 ? al('cos') : '', eta: al('eta') ? (num(al('eta')) > 1 ? String(num(al('eta')) / 100).replace('.', ',') : al('eta')) : '', ku: al('ku') ? (num(al('ku')) > 1 ? String(num(al('ku')) / 100).replace('.', ',') : al('ku')) : '', L: al('L').replace(/[^\d.,]/g, ''), pano: al('pano') }); });
    return { satir: o, hata: h, baslik: !!bas };
  }
  function fy9(n) { return String(Math.round(n * 1000) / 1000).replace('.', ','); }
  function yukle(p, ust, L) {   // pano sütunu doluysa o adda / kodda pano aranır, yoksa açılır
    var n = 0, pn = 0; L.forEach(function (s) { var u = ust, ad = String(s.pano || '').trim(); if (ad) { var v = p.n.filter(function (q) { return q.tip === 'pano' && (tl(q.kod) === tl(ad) || tl(q.ad) === tl(ad)); })[0]; if (!v) { v = ekle(p, 'adp', 'pano', { kod: ad.length <= 10 ? ad : '', ad: ad }); pn++; } u = v.id; } var o = { ad: s.ad, P: s.P, faz: s.faz, cos: s.cos, eta: s.eta, ku: s.ku, L: s.L, fazEl: s.fazEl }; if (s.kod && !p.n.some(function (q) { return q.kod === s.kod; })) o.kod = s.kod; ekle(p, u, s.tip, o); n++; }); return { yuk: n, pano: pn };
  }

  // ------------------------------------------------------------ örnek tesis (uydurma)
  function ornek() {
    var p = yeni('Örnek üretim tesisi'); p.kay = { tip: 'trafo', S: '630', skq: '500', L: '20' };
    var a = ekle(p, 'adp', 'pano', { kod: 'KP-1', ad: 'Üretim holü kuvvet panosu', L: '60', ks: '0,7' }).id, b = ekle(p, 'adp', 'pano', { kod: 'KP-2', ad: 'Kompresör ve pompa panosu', L: '85', ks: '0,8' }).id, c = ekle(p, 'adp', 'pano', { kod: 'AP-1', ad: 'Aydınlatma ve priz panosu', L: '40', ks: '0,9' }).id, d = ekle(p, 'adp', 'pano', { kod: 'İP-1', ad: 'İdari bina panosu', L: '120', ks: '0,7', bina: true, dos: 'D2', kTip: 'N2XY' }).id;
    [['Enjeksiyon presi 1', '37', 25], ['Enjeksiyon presi 2', '37', 32], ['Hammadde kırıcı', '18,5', 40], ['Taşıyıcı bant', '4', 45], ['Soğutma kulesi fanı', '7,5', 70]].forEach(function (q) { ekle(p, a, 'motor', { ad: q[0], P: q[1], L: q[2] }); }); ekle(p, a, 'genel', { ad: 'Kurutma fırını', P: '24', cos: '1', L: 30 });
    [['Vidalı kompresör', '55', 15, 'yd'], ['Hidrofor pompası', '5,5', 20, 'sur'], ['Yangın pompası', '22', 25, 'yd']].forEach(function (q) { ekle(p, b, 'motor', { ad: q[0], P: q[1], L: q[2], yol: q[3] }); });
    [['Hol aydınlatması 1', '1,6', 45], ['Hol aydınlatması 2', '1,6', 60], ['Çevre aydınlatması', '1,2', 90], ['Acil aydınlatma', '0,3', 40]].forEach(function (q) { ekle(p, c, 'ayd', { ad: q[0], P: q[1], L: q[2], kTip: 'NYM' }); }); ekle(p, c, 'priz', { ad: 'Bakım prizleri 3 fazlı', P: '7', faz: 3, L: 35 }); ekle(p, c, 'priz', { ad: 'Hol prizleri', P: '2', L: 30 });
    [['Ofis aydınlatması', '1,2', 28, 'ayd'], ['Ofis prizleri 1', '2', 24, 'priz'], ['Ofis prizleri 2', '2', 30, 'priz'], ['Klima dış ünitesi', '9', 18, 'genel']].forEach(function (q) { ekle(p, d, q[3], { ad: q[0], P: q[1], L: q[2], kTip: 'NYM' }); }); ekle(p, d, 'sarj', { ad: 'Araç şarj ünitesi', P: '22', L: 35 });
    ekle(p, 'adp', 'genel', { ad: 'Köprülü vinç 5 t', P: '12', cos: '0,8', ku: '0,3', L: 70 }); ekle(p, 'adp', 'yedek', { In: '32' }); return p;
  }

  var api = { yeni: yeni, ornek: ornek, hesapla: hesapla, duzelt: duzelt, cetvel: cetvel, BAS: BAS, OND: OND, KBAS: KBAS, korumaC: korumaC, korumaNot: korumaNot, kaynakC: kaynakC, malzeme: malzeme, yontem: yontem, oku: oku, yukle: yukle, bul: bul, cocuk: cocuk, panolar: panolar, altMi: altMi, ekle: ekle, sil: sil, kopya: kopya, tasi: tasi, kodUret: kodUret, krYazi: krYazi, motTip: motTip, kademeUst: kademeUst, pe: pe,
    izHesap: izHesap, kbOku: kbOku, IZ: IZ, R20: R20, S16: S16, SAL: SAL, KTIP: KTIP, DOS: DOS, GRAD: GRAD, CIH: CIH, IN: IN, MKS: MKS, KA: KA, TUR: TUR, YOL: YOL, SEBEKE: SEBEKE, AYAR: AYAR, VAR: VAR, K: K, EK: EK, KIR: KIR, r20: r20, U0: U0, num: num, f: f, fy: fy };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanTesis = api;
})(typeof window !== 'undefined' ? window : this);
