/* Tesis Tek Hat ek hesapları (v223): I²t, seçicilik ve zaman-akım eğrileri, harmonik, jeneratör ve transfer, UPS, parafudr, pano barası.
   DOM'suz; tesis.js içinden çağrılır, test_v223.js bağımsız denetler. Birimler: kVA, kW, A, kA, mΩ, A²s, m. */
(function (root) {
  'use strict';
  var K3 = Math.sqrt(3), UN = 400, UF = UN / K3;
  function ust(L, x) { for (var i = 0; i < L.length; i++) if (L[i] >= x - 1e-9) return L[i]; return null; }
  // ------------------------------------------------------------ kablo ısıl dayanımı: k²S². TS HD 60364-4-43 Çizelge 43A (PVC en çok 300 mm²)
  var KIL = { Cu: { pvc: 115, xlpe: 143 }, Al: { pvc: 76, xlpe: 94 } };
  function isil(ile, yal, S, n) { var k = KIL[ile][yal] * S * (n || 1); return k * k; }
  // TS EN 60898-1 Ek ZA, enerji sınırlama sınıfı 3: şalterin geçirebileceği en büyük I²t (A²s). Kesme kapasitesi → [≤16 A, 20–32 A, 40 A, 50–63 A]
  var ZA = { B: { 6: [35e3, 45e3, 54e3, 65e3], 10: [70e3, 90e3, 108e3, 135e3] }, C: { 6: [40e3, 52e3, 63e3, 75e3], 10: [80e3, 100e3, 120e3, 145e3] } };
  // kompakt şalter ve motor koruma şalterinde standart bir sınır yok: gövdeye göre tipik katalog büyüklükleri (varsayım, katalog değeri yazılabilir)
  var TIP = { TMS: [[100, 6e5], [160, 9e5], [250, 1.5e6], [400, 4e6], [630, 8e6]], MKS: [[6.3, 3e4], [14, 6e4], [32, 1e5]] };
  // şalterin geçirdiği enerji. d: {cih, In, eg, ka, tsd (s), ene (A²s)}, ik kA. kay: 'std' | 'tipik' | 'elle' | 'sure'
  function gecen(d, ik) {
    var I2 = ik * ik * 1e6; if (d.ene > 0) return { e: d.ene, kay: 'elle' };
    if (d.tsd > 0) return { e: I2 * (d.tsd + 0.06), kay: 'sure' };
    var bir = I2 * 0.02;   // enerji sınırlanmasa bile ani açmada bir periyottan uzun sürmez
    if (d.cih === 'MCB') { var g = d.In <= 16 ? 0 : d.In <= 32 ? 1 : d.In <= 40 ? 2 : 3, t = ZA[d.eg === 'B' ? 'B' : 'C'], kd = d.ka <= 6 ? 6 : 10, v = t[kd][g] * (d.ka > 10 ? d.ka / 10 : 1); if (d.eg === 'D') v *= 1.2; return { e: Math.min(v, bir), kay: d.eg === 'D' || d.ka > 10 ? 'tipik' : 'std' }; }
    var L = TIP[d.cih]; if (L) for (var i = 0; i < L.length; i++) if (d.In <= L[i][0]) return { e: Math.min(L[i][1], bir), kay: 'tipik' };
    return { e: I2 * 0.03, kay: 'sure' };
  }

  // ------------------------------------------------------------ zaman-akım eğrileri. Standart açma noktaları arası logaritmik; ara değerler tipiktir
  var MAG = { B: [3, 5], C: [5, 10], D: [10, 20] };
  function esik(r) {   // ani (gecikme varsa kısa gecikmeli) açmanın alt ve üst eşiği, A
    if (r.cih === 'MCB') return [MAG[r.eg][0] * r.In, MAG[r.eg][1] * r.In]; if (r.cih === 'MKS') return [13 * r.b * 0.8, 13 * r.b * 1.2]; return [r.mag * r.In * 0.8, r.mag * r.In * 1.2];
  }
  function egri(r, son) {   // {alt: [[I, t]…], ust: […]}: açma bandının alt ve üst sınırı; son: çizilecek en büyük akım A
    var e = esik(r), I = r.cih === 'MKS' ? r.b : r.Ir || r.In, a, u, g = r.tsd || 0, Ii = r.tsd ? (r.icw || 12 * r.In) : 0;
    if (r.cih === 'MCB') { a = [[1.13, 3600], [1.5, 60], [2.55, 1]]; u = [[1.45, 3600], [2, 300], [2.55, r.In > 32 ? 120 : 60], [5, 12], [10, 4]]; }
    else if (r.cih === 'MKS') { a = [[1.05, 7200], [1.5, 60], [3, 12], [7.2, 2]]; u = [[1.2, 7200], [1.5, 240], [3, 40], [7.2, 10], [13, 4]]; }
    else { a = [[1.05, r.In > 63 ? 7200 : 3600], [1.5, 80], [3, 13], [6, 3]]; u = [[1.3, r.In > 63 ? 7200 : 3600], [2, 300], [3, 90], [6, 18], [10, 7]]; }
    var kur = function (L, es, tk, ts) {   // ısıl bölüm eşiğe kadar, sonra ani bölüm
      var o = [], i, son1 = null; L.forEach(function (q) { var x = q[0] * I; if (x < es) o.push([x, q[1]]); }); var b = o[o.length - 1], c = L[L.length - 1], p = L[L.length - 2], eg = Math.log(c[1] / p[1]) / Math.log(c[0] / p[0]);
      for (i = 0; i < L.length - 1; i++) if (es >= L[i][0] * I && es <= L[i + 1][0] * I) { var k = Math.log(L[i + 1][1] / L[i][1]) / Math.log(L[i + 1][0] / L[i][0]); son1 = L[i][1] * Math.pow(es / (L[i][0] * I), k); }
      if (son1 == null) son1 = c[1] * Math.pow(es / (c[0] * I), eg); if (b && son1 > b[1]) son1 = b[1]; son1 = Math.max(son1, tk); o.push([es, son1], [es, tk]); if (ts) o.push([Math.max(es, ts), tk], [Math.max(es, ts), tk > 0.05 ? 0.01 : tk]); o.push([Math.max(son, es * 1.2), ts && tk > 0.05 ? 0.01 : tk]); return o;
    };
    return g ? { alt: kur(a, e[0], g, Ii * 0.9), ust: kur(u, e[1], g + 0.06, Ii * 1.1) } : { alt: kur(a, e[0], 0.004), ust: kur(u, e[1], 0.02) };
  }
  // üst u, alt a (kr kayıtları); ik: alt cihazın barasında Ik3, kA
  function secici(u, a, ik) {
    var eu = esik(u), ea = esik(a), Iu = u.Ir || u.In, Ia = a.cih === 'MKS' ? a.b : a.Ir || a.In, o = { oran: Iu / Ia, as: Iu >= 1.6 * Ia - 1e-9, ik: ik };
    var g = u.tsd || 0, ga = a.tsd || 0; if (g > 0 && (ga === 0 || g >= ga + 0.1 - 1e-9)) { o.Is = Math.min(ik * 1000, u.icw || 12 * u.In); o.yol = 'zaman'; if (eu[0] < ea[1]) { o.not = 'kısa gecikme eşiği alttaki ani açmanın altında'; } } else { o.Is = eu[0]; o.yol = 'akım'; }
    o.tam = o.as && o.Is >= ik * 1000 - 0.5; o.son = !o.as ? 'yok' : o.tam ? 'tam' : 'kısmi'; return o;
  }

  // ------------------------------------------------------------ harmonik. TS HD 60364-5-52 Ek E: üçüncü harmonik payı (%) → katsayı ve kesitin seçildiği akım
  function harKat(h) { return h <= 15 ? { k: 1, n: false, tam: false } : h <= 33 ? { k: 0.86, n: false, tam: true } : h <= 45 ? { k: 0.86, n: true, tam: true } : { k: 1, n: true, tam: true }; }
  // tipik değerler [h3 %, THDi %] (varsayım; yalnız kullanıcı isterse uygulanır)
  var HTIP = { ayd: [20, 25], priz: [25, 30], sarj: [5, 8], genel: [0, 0], motor: [0, 0] }, HSUR = 40, HUPS = 5;
  // trafo etkin yük katsayısı K (TS EN 50464-3 yöntemi): e = 0,1, q = 1,7; 6 darbeli doğrultucu dağılımı (5, 7, 11, 13; Ih ~ 1/h)
  var HS = [5, 7, 11, 13], HB = Math.sqrt(HS.reduce(function (a, h) { return a + 1 / (h * h); }, 0));
  function spektrum(th, h3) { var d = Math.sqrt(Math.max(0, th * th - h3 * h3)) / HB, o = [[3, h3]]; HS.forEach(function (h) { o.push([h, d / h]); }); return o; }   // oranlar (temel = 1)
  function trafoK(th, h3) { var s = spektrum(th, h3), top = 1 + s.reduce(function (a, q) { return a + q[1] * q[1]; }, 0), t = s.reduce(function (a, q) { return a + Math.pow(q[0], 1.7) * q[1] * q[1]; }, 0); return Math.sqrt(1 + 0.1 / 1.1 * t / top); }
  function thdu(I1, th, h3, X) { var s = spektrum(th, h3); return Math.sqrt(s.reduce(function (a, q) { var u = q[0] * X / 1000 * q[1] * I1 / UF * 100; return a + u * u; }, 0)); }   // %, X mΩ
  // kompanzasyon tipi: doğrusal olmayan yük gücü / kaynak gücü (%)
  function kompTip(gh, h3) { return gh <= 10 ? { ad: 'Standart kondansatör', U: 400, p: 0 } : gh <= 20 ? { ad: 'Güçlendirilmiş kondansatör, anma gerilimi %10 yüksek (440 V)', U: 440, p: 0 } : gh <= 50 ? { ad: 'Güçlendirilmiş kondansatör (480 V) ve seri reaktör', U: 480, p: h3 > 10 ? 14 : 7 } : { ad: 'Harmonik filtre (ölçümle projelendirilir)', U: 480, p: h3 > 10 ? 14 : 7, filtre: 1 }; }

  // ------------------------------------------------------------ jeneratör
  var JEN = [22, 33, 50, 66, 88, 110, 150, 165, 200, 250, 300, 350, 400, 450, 500, 550, 660, 700, 825, 900, 1000, 1100, 1250, 1400, 1650, 2000, 2250, 2500, 3000], TRA = [40, 63, 80, 100, 125, 160, 200, 250, 400, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000];
  // P, Q: jeneratörden beslenen talep; mot: [{ad, Sst kVA}]; g: {S, xd, xt, x0, sinir}
  function jenSec(P, Q, mot, g) {
    var S0 = Math.sqrt(P * P + Q * Q), enb = mot.slice().sort(function (a, b) { return b.Sst - a.Sst; })[0] || null, x = g.xt / 100, sn = g.sinir / 100, gS = S0 / 0.8, gP = P / 0.8 / 0.8, gM = enb ? x * enb.Sst * (1 - sn) / sn : 0, ist = Math.max(gS, gP, gM), S = g.S || ust(JEN, ist) || Math.ceil(ist / 100) * 100;
    var o = { S: S, elle: !!g.S, S0: S0, P: P, ist: ist, neden: gM > Math.max(gS, gP) ? 'motor' : 'talep', enb: enb, yuk: S0 / S * 100, yukP: P / (0.8 * S) * 100, In: S * 1000 / (K3 * UN) }; o.dus = enb ? x * enb.Sst / (S + x * enb.Sst) * 100 : 0;
    var Zb = UN * UN / S; o.xd = g.xd / 100 * Zb; o.xt = x * Zb; o.x0 = g.x0 / 100 * Zb; var kg = 1.1 / (1 + g.xd / 100 * 0.6); o.ik3 = 1.1 * UN / (K3 * kg * o.xd); o.X1 = (2 * o.xt + o.x0) / 3; return o;   // mΩ, kA
  }
  // ------------------------------------------------------------ UPS
  var UPS = [1, 2, 3, 6, 10, 15, 20, 30, 40, 60, 80, 100, 120, 160, 200, 250, 300, 400, 500, 600, 800], AKB = [7, 9, 12, 18, 26, 28, 40, 55, 65, 75, 100, 120, 150, 200], AKK = [[5, 0.28], [10, 0.38], [15, 0.45], [30, 0.58], [60, 0.68], [120, 0.78], [600, 1]];
  function akKat(t) { if (t <= AKK[0][0]) return AKK[0][1] * t / AKK[0][0] || 0.05; for (var i = 1; i < AKK.length; i++) if (t <= AKK[i][0]) { var a = AKK[i - 1], b = AKK[i]; return a[1] + (b[1] - a[1]) * Math.log(t / a[0]) / Math.log(b[0] / a[0]); } return 1; }
  // P, S: UPS çıkışındaki talep; g: {S, eta, t dk, k (evirici kısa devre katı)}
  function upsSec(P, S, g) {
    var o = { ist: S / 0.8, elle: !!g.S }; o.S = g.S || ust(UPS, Math.max(o.ist, P / 0.8 / 0.9)) || Math.ceil(o.ist / 100) * 100; o.eta = g.eta; o.t = g.t; o.yuk = S / o.S * 100; o.In = o.S * 1000 / (K3 * UN); o.ik = g.k * o.In; o.sarj = 0.1 * o.S * 0.9; o.Pg = P / g.eta + (P > 0 ? o.sarj : 0); o.kayip = P / g.eta - P;
    o.Udc = o.S <= 10 ? 240 : 480; o.blok = o.Udc / 12; o.E = P * g.t / 60 / 0.95; o.Ah0 = o.E * 1000 / o.Udc / akKat(g.t); o.kol = Math.max(1, Math.ceil(o.Ah0 / 200)); o.Ah = ust(AKB, o.Ah0 / o.kol) || 200; return o;
  }
  // ------------------------------------------------------------ parafudr. TS HD 60364-4-443, 5-534
  var LPS = { I: 25, II: 18.75, III: 12.5, IV: 12.5 };
  function spdSec(ana, lps, hava, tt) {
    var t1 = ana && (LPS[lps] || hava), o = { tip: t1 ? 'T1+T2' : 'T2', iimp: t1 ? LPS[lps] || 12.5 : 0, In: 20, Uc: 275, Up: 1.5, S: t1 ? 16 : 6, sema: tt ? '3+1' : '4+0', sig: t1 ? 160 : 125 }; o.neden = LPS[lps] ? 'yıldırımlık seviyesi ' + lps : t1 ? 'havai hatlı besleme' : ''; o.ad = o.tip + (t1 ? ' ' + String(o.iimp).replace('.', ',') + ' kA' : ' 20 kA'); return o;
  }
  // ------------------------------------------------------------ pano barası: bakır lama, 35 °C ortam 65 °C bara, çıplak (DIN 43671)
  var BARA = [[108, '12x2'], [162, '15x3'], [204, '20x3'], [274, '20x5'], [327, '25x5'], [379, '30x5'], [482, '40x5'], [583, '50x5'], [688, '60x5'], [885, '80x5'], [985, '60x10'], [1240, '80x10'], [1490, '100x10'], [1720, '2x(60x10)'], [2110, '2x(80x10)'], [2480, '2x(100x10)'], [3310, '3x(100x10)']];
  function bara(In) { for (var i = 0; i < BARA.length; i++) if (BARA[i][0] >= In) return { I: BARA[i][0], ad: BARA[i][1] + ' mm' }; return { I: 0, ad: 'imalatçı hesabıyla' }; }

  var api = { ust: ust, KIL: KIL, isil: isil, ZA: ZA, gecen: gecen, esik: esik, egri: egri, secici: secici, harKat: harKat, HTIP: HTIP, HSUR: HSUR, HUPS: HUPS, spektrum: spektrum, trafoK: trafoK, thdu: thdu, kompTip: kompTip, JEN: JEN, TRA: TRA, jenSec: jenSec, UPS: UPS, upsSec: upsSec, akKat: akKat, LPS: LPS, spdSec: spdSec, BARA: BARA, bara: bara };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanTesisEk = api;
})(typeof window !== 'undefined' ? window : this);
