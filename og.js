/* Orta Gerilim (v206): trafo merkezi hesabı, tek hat şeması, malzeme listesi. DOM'suz, Node'da test edilir (test_v206.js).
   Her sonuç kaynağını taşır. durum: 'kaynak' (belgede yazan değer/kural), 'hesap' (formülle), 'varsayım' (kaynağı bulunamadı ya da ön seçim, projede kesinleşir). */
(function (root) {
  'use strict';
  var KR = typeof require === 'function' && typeof module !== 'undefined' ? require('./kurallar.js') : root.TuelsanKural;
  var F13 = typeof require === 'function' && typeof module !== 'undefined' ? require('./form13.js') : root.TuelsanForm13;
  var K0 = { usul: 'TEDAŞ Proje Onay Usul ve Esasları 2016/1',
    pano: 'TEDAŞ.MLZ.006.04.03-26 (AG dağıtım panoları, Kasım 2026)', tmk: 'TEDAŞ-MLZ/96-004.B (AG devre kesicileri)', ayir: 'TEDAŞ.MLZ.017.02.96-24 (YG ayırıcıları)', paraf: 'TEDAŞ-MLZ/96-019.B (OG parafudr)', hucre: 'TEDAŞ-MLZ/2006-002.D ve 95-007.E (OG hücreleri)', kompakt: 'TEDAŞ-MLZ/2020-069 (beton mahfazalı kompakt merkez)', ogk: 'TEDAŞ-MLZ/96-018.B (OG XLPE kablo)', agp: 'TEDAŞ-MLZ/2022-077 (AG parafudr)', kazik: 'TEDAŞ-MLZ/2004-048 (galvanizli topraklama malzemeleri)',
    trafo: 'TEDAŞ-MLZ/99-032.E (hermetik OG/AG trafo)',
    sigorta: 'TEDAŞ-MLZ/99-024.B (YG sigortaları)',
    topr: 'Elektrik Tesislerinde Topraklamalar Yönetmeliği',
    itu: 'İTÜ topraklama ders notu (34,5 kV örnekleri)',
    megep: 'MEGEP YG Tesis Proje ve Şemaları',
    megepTm: 'MEGEP Transformatör Merkezleri',
    sedas: 'SEDAŞ AG pano teknik şartnamesi',
    secim: 'Trafolarda teçhizat seçim tablosu (Güleç Mühendislik)',
    vatan: 'Vatan Kablo YVV (NYY), 3-4 damar havada',
    onayli: 'Onaylı proje notu (UEDAŞ/TEDAŞ 2026, 31,5 kV sigortalar)',
    iec: 'IEC 60909-0', ieee: 'IEEE 80 (Schwarz) / BS 7430', dizi: 'IEC 60947-2 anma akımı dizisi'
  };
  var K = K0;
  var UM = [[34.5, 36], [31.5, 36], [15.8, 17.5], [10.5, 12], [6.3, 7.2]];
  // [kVA, ana bara A, ana şalter A (null: şartname metninden okunamadı), akım trafosu, bara kesiti, pano girişi kısa devre etken kA / tepe kA]
  var PANO = [[50, 72, 80, '100/5', '20x3', 2, 3], [100, 145, 160, '200/5', '20x3', 4, 6], [160, 230, 250, '300/5', '20x5', 6, 10], [250, 360, 400, '400/5', '30x5', 9, 15], [400, 580, 630, '600/5', '40x10', 15, 30],
    [630, 910, null, '1000/5', '60x10', 23, 48], [800, 1155, null, '1200/5', '80x10', 19, 38], [1000, 1445, null, '1600/5', '100x10', 24, 50], [1250, 1800, null, '2000/5', '120x10', 30, 63], [1600, 2312, null, '2500/5', '2x(100x10)', 38, 80]];
  // [kVA, P0, Pk] W
  var KAYIP36 = [[50, 105, 825], [100, 170, 1375], [160, 242, 1925], [250, 345, 2585], [400, 495, 3575], [630, 690, 5060], [800, 750, 6600], [1000, 885, 8360], [1250, 1095, 10450], [1600, 1380, 13200]];
  var KAYIP17 = [[50, 90, 750], [100, 145, 1250], [160, 210, 1750], [250, 300, 2350], [400, 430, 3250], [630, 600, 4600], [800, 650, 6000], [1000, 770, 7600], [1250, 950, 9500], [1600, 1200, 12000]];
  // kuru tip: [kVA, P0, Pk] W; uk %6, Dyn11
  var KURU36 = [[400, 865, 4950], [630, 1265, 7810], [800, 1495, 8800], [1000, 1785, 9900], [1250, 2070, 12100], [1600, 2530, 14300]];
  var KURU17 = [[400, 750, 4500], [630, 1100, 7100], [800, 1300, 8000], [1000, 1550, 9000], [1250, 1800, 11000], [1600, 2200, 13000]];
  var TTIP = { hermetik: ['hermetik', 'TEDAŞ-MLZ/99-032.E (hermetik OG/AG trafo)'], genlesme: ['genleşme depolu', 'TEDAŞ-MLZ/95-012.F (genleşme depolu OG/AG trafo)'], kuru: ['kuru tip', 'TEDAŞ-MLZ/99-031.B (kuru tip OG/AG trafo)'] };
  var OGSIG = [2, 4, 6.3, 10, 16, 20, 25, 31.5, 40, 50, 63, 80, 100, 125, 160, 200];
  var OGSIG_TABLO = { 36: { 50: 6.3, 100: 6.3, 160: 10, 250: 20, 400: 20, 630: 25, 800: 31.5, 1000: 40 }, 17.5: { 50: 6.3, 100: 10, 160: 16, 250: 20 }, 12: { 50: 6.3, 100: 16, 160: 25, 250: 31.5 } };
  // sabit kondansatör: onaylı iki projede trafo gücünün %4'ü (1000 kVA 40, 1250 kVA 50 kVAr); en yakın standart güç
  var KVAR = [2.5, 5, 7.5, 10, 12.5, 15, 20, 25, 30, 40, 50, 60];
  function sabitKvar(S) { return KVAR.reduce(function (a, q) { return Math.abs(q - 0.04 * S) < Math.abs(a - 0.04 * S) ? q : a; }, KVAR[0]); }
  // otomatik kompanzasyon kademeleri: 1:1:2:2:… oranı, standart güçler
  function kademe(q) { if (!(q > 0)) return null; var U = [[2.5, 5], [5, 10], [7.5, 15], [10, 20], [12.5, 25], [15, 30], [20, 40], [25, 50], [30, 60]], n = q <= 50 ? 6 : q <= 150 ? 8 : q <= 300 ? 10 : 12; for (var i = 0; i < U.length; i++) if (U[i][0] * (2 * n - 2) >= q - 1e-9) return { n: n, a: U[i][0], b: U[i][1], top: U[i][0] * (2 * n - 2) }; return { n: n, a: 30, b: 60, top: 30 * (2 * n - 2) }; }
  // OG hat iletkenleri: ad, R (Ω/km, 20 °C), X (Ω/km, yaklaşık), havai mi
  var HAT = [['Swallow (3 AWG)', 1.074, 0.40, 1], ['Raven (1/0 AWG)', 0.536, 0.38, 1], ['Pigeon (3/0 AWG)', 0.337, 0.36, 1], ['Partridge (266,8 MCM)', 0.214, 0.35, 1], ['Hawk (477 MCM)', 0.120, 0.33, 1], ['XLPE 95 mm² Cu', 0.193, 0.13, 0], ['XLPE 150 mm² Al', 0.206, 0.12, 0], ['XLPE 240 mm² Al', 0.125, 0.11, 0]];
  var SALTER = [80, 160, 250, 400, 630, 1000, 1250, 1600, 2000, 2500, 3200];
  // parafudr beyan / sürekli işletme gerilimi (kV): [direkt topraklı Ur, Uc, dirençle topraklı Ur, Uc]
  var PARAF = { 7.2: [6, 5, 7, 6], 12: [10, 8, 12, 10], 17.5: [15, 12, 18, 15], 36: [30, 24, 36, 28.8] };
  // kompakt merkez trafo – AG pano: [kVA, faz başına Cu kesit, adet, faz başına Al kesit, adet]
  var KOSKKB = [[250, 185, 1, 300, 1], [400, 185, 2, 300, 2], [630, 185, 3, 300, 3], [800, 185, 3, 300, 3], [1000, 185, 4, 300, 4], [1250, 240, 4, 300, 5], [1600, 240, 6, 240, 9]];
  // AG pano çıkışları (DSYA): [A, adet] ..., yedekler hariç
  var CIKIS = { 50: [[160, 4]], 100: [[160, 4]], 160: [[160, 4]], 250: [[160, 2], [250, 2]], 400: [[160, 2], [250, 3]], 630: [[160, 4], [250, 4]], 800: [[160, 4], [250, 4]], 1000: [[250, 4], [400, 4]], 1250: [[250, 5], [400, 5]], 1600: [[250, 5], [400, 5]] };
  var UTP = { '0.15': 600, '0.2': 500, '0.5': 200, uzun: 75 };
  var OGKESIT = [35, 50, 70, 95, 120, 150, 185, 240];
  var VARS = { tip: 'direk', tTip: 'hermetik', koruma: 'sigorta', huc: '', yalitim: 'hava', ekP: '', bagTip: 'hat', cikBilgi: '', cikDos: 'toprak', koskTip: '', trs: '', dmKVA: '', sokak: false, talepKW: '', cos: 0.95, yuklenme: 100, trafo: '', Un: 34.5, skq: '', tmAd: '', tmS: '', tmUk: '', hat1: '', hat1L: '', hat2: '', hat2L: '', topCizim: 'tip', uk: '', topTip: 'ayri', rn: 20, tHata: '0.2', rn2: '', notr: 'direnc', rho: 100, cubukTip: 'L', cubukL: 2, cubukCap: 20, aralik: 4, cos1: 0.8, cos2: 0.98, nKoruma: '', nIsletme: '', reOlcum: '', rbOlcum: '', agL: 15, cikis: '', panoYer: '', direkBoy: 13, direkTip: 'demir', koskL: 7500, koskW: 2500, koskH: 3500, ogKablo: false, ogL: 100, ogKes: '', ogMalz: 'Al', ogSure: 1 };

  // v208: köşkteki OG hücreleri (enerji müsaadesindeki sırayla). kod: Form-13; seri: baraya seri girer, kablo: kablo bağlantılı
  // [ad, hava yalıtımlı kod (17), gaz yalıtımlı kod (16)]
  var HUC = { ya: ['Giriş-çıkış, yük ayırıcılı', '17A', '16B'], af: ['Giriş-çıkış, ayırıcılı', '17F', '17F'], kb: ['Kablo bağlama', '17G', '16F'], ks: ['Kesici', '17L', '17L'], kc: ['Giriş-çıkış, kesicili', '17D', '16D'], ol: ['Ölçü, akım-gerilim', '17H', '16G'], ao: ['Ölçü, yalnız akım', '17K', '17K'], gt: ['Gerilim trafosu', '17C', '16H'],
    sg: ['Koruma, sigortalı', '17B', '16C'], kk: ['Koruma, kesicili', '17D', '16D'], ym: ['Bara bölme, ayırıcılı', '17M', '16E'], kp: ['Bara bağlama (kuplaj)', '17E', '17E'], by: ['Bara yükseltme', '17I', '17I'], ay: ['Bara yükseltme + akım ölçü', '17J', '17J'], bos: ['Boş (yedek) hücre yeri', '', ''] }, HUCN = 7;
  // tek parçalı, içeriden işletilen kompakt merkez: [ad, en çok boy mm] (TEDAŞ-MLZ/2020-069 EK-1A Tablo-2; en 2550, yükseklik 3700, en çok 1600 kVA)
  var KOSK = { '1A': ['Tip-1A', 5500], '1B': ['Tip-1B', 6500], '1C': ['Tip-1C', 7500],
    // iki parçalı (EK-1B): boy YG bölümünün (2H) boyudur, her trafo ayrı 2T bölümündedir; Tip-3 (EK-1C) gaz yalıtımlı, dışarıdan işletilir
    '2A': ['Tip-2H/A + 2T', 4500], '2B': ['Tip-2H/B + 2T', 5500], '2C': ['Tip-2H/C + 2T', 6500], '2D': ['Tip-2H/D + 2T', 7500], '3': ['Tip-3 (gaz yalıtımlı)', 4350] };
  function koskAd(k, dm) { return !k ? '' : k[0] === '2' ? 'Tip-2H/' + k[1] + (dm ? '' : ' + 2T') : 'Tip-' + k; }
  // merkezdeki trafolar: tek trafoda [R], çok trafoda [R, TR-2, …], dağıtım merkezinde boş
  function trafolar(R) { return R.dm ? [] : [R].concat(R.trs || []); }
  var KISA = { gt: 'gerilim trafosu', kp: 'kuplaj', by: 'bara yükseltme', ay: 'akım ölçü', ao: 'akım ölçü', ym: 'bara bölme', kb: 'kablo bağlama', ol: 'ölçü', bos: 'boş' };
  function hucreler(huc, koruma, gaz) {
    var L = (Array.isArray(huc) ? huc : []).filter(function (q) { return HUC[q]; }).slice(0, HUCN); if (!L.length) L = ['ya', koruma === 'kesici' ? 'kk' : 'sg'];
    var girdi = false; return L.map(function (t, i) {
      var h = { tip: t, no: 'H' + (i + 1) }, git = function (a, b, ka, kb) { h.kablo = 1; h.giris = !girdi; h.ad = girdi ? b : a; h.kisa = girdi ? kb : ka; girdi = true; };
      if (t === 'ya') git('Yük ayırıcılı giriş hücresi', 'Yük ayırıcılı çıkış hücresi', 'giriş', 'çıkış');
      else if (t === 'af') git('Ayırıcılı giriş hücresi', 'Ayırıcılı çıkış hücresi', 'giriş', 'çıkış');
      else if (t === 'kb') git('Kablo giriş hücresi', 'Kablo bağlama hücresi', 'kablo giriş', 'kablo çıkış');
      else if (t === 'kc' || (t === 'ks' && !girdi)) { h.kesici = 1; if (t === 'ks') h.tip = 'kc'; git('Kesicili giriş hücresi', 'Kesicili çıkış hücresi', 'kesicili giriş', 'kesicili çıkış'); }
      else if (t === 'ks') { h.seri = 1; h.kesici = 1; h.ad = 'Kesici hücresi'; h.kisa = 'kesici'; }
      else if (t === 'sg') { h.trafo = 1; h.ad = 'Sigortalı trafo koruma'; h.kisa = 'trafo koruma'; }
      else if (t === 'kk') { h.trafo = 1; h.kesici = 1; h.ad = 'Kesicili trafo koruma'; h.kisa = 'trafo koruma'; }
      else { h.ad = { ol: 'Akım-gerilim ölçü hücresi', ao: 'Akım ölçü hücresi', gt: 'Gerilim trafosu hücresi', ym: 'Yük ayırıcılı bara bölme hücresi', kp: 'Bara bağlama hücresi (kuplaj)', by: 'Bara yükseltme hücresi', ay: 'Akım ölçü + bara yükseltme hücresi', bos: 'Boş (yedek) hücre yeri' }[t]; h.kisa = KISA[t]; if (/^(ol|ao|ym|kp|by|ay)$/.test(t)) h.seri = 1; }
      h.olc = /^(ol|ao|ay)$/.test(t); h.gt = t === 'ol' || t === 'gt'; h.kod = HUC[h.tip][gaz ? 2 : 1]; h.adT = h.kod ? F13.kod[h.kod][1] : ''; return h;
    });
  }
  function num(v) { if (typeof v === 'number') return isFinite(v) ? v : 0; var s = String(v == null ? '' : v).trim(); if (/^\d{1,3}(\.\d{3})+,\d+$/.test(s)) s = s.replace(/\./g, ''); var n = parseFloat(s.replace(',', '.')); return isFinite(n) ? n : 0; }
  function f(n, d) { return Number(n).toLocaleString('tr-TR', { minimumFractionDigits: d == null ? 0 : d, maximumFractionDigits: d == null ? 0 : d }); }
  function fy(n) { return Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 2 }); }
  function ust(dizi, x) { for (var i = 0; i < dizi.length; i++) if (dizi[i] >= x - 1e-9) return dizi[i]; return null; }
  function bul(T, k) { for (var i = 0; i < T.length; i++) if (T[i][0] === k) return T[i]; return null; }

  // çubuk grubu + çubukları bağlayan şerit. Çubuk: R1 = ρ/(2πL)·ln(4L/d); düz sıra ek katsayısı λ = 2·Σ(1/k), k = 2..n (BS 7430); şerit ve ortak direnç: IEEE 80 Schwarz
  function toprak(rho, L, d, a, n) {
    var R1 = rho / (2 * Math.PI * L) * Math.log(4 * L / d), l = 0; for (var k = 2; k <= n; k++) l += 2 / k;
    var Rc = R1 / n * (1 + l * rho / (2 * Math.PI * R1 * a)); if (n < 2) return { R1: R1, Rc: R1, Rs: null, R: R1, serit: 0 };
    var Ls = (n - 1) * a, b = 0.015, Rs = rho / (Math.PI * Ls) * Math.log(2 * Ls / b), Rm = Rs - rho / (Math.PI * Ls) * (Math.log(L / b) - 1);
    var R = (Rs * Rc - Rm * Rm) / (Rs + Rc - 2 * Rm); if (!(R > 0) || R > Rc) R = Rc;
    return { R1: R1, Rc: Rc, Rs: Rs, R: R, serit: Ls };
  }
  function cubukSay(g, hedef) { for (var n = 1; n <= 80; n++) if (toprak(g.rho, g.cubukL, g.cubukCap / 1000, g.aralik, n).R <= hedef) return n; return null; }

  function hesapla(G0) {
    var g = {}, k; for (k in VARS) g[k] = G0 && G0[k] != null && G0[k] !== '' ? G0[k] : VARS[k];
    ['talepKW', 'cos', 'yuklenme', 'trafo', 'Un', 'skq', 'uk', 'rn', 'rho', 'cubukL', 'cubukCap', 'aralik', 'nKoruma', 'nIsletme', 'reOlcum', 'rbOlcum', 'agL', 'cikis', 'ogL', 'ogKes', 'ogSure', 'cos1', 'cos2', 'tmS', 'tmUk', 'hat1L', 'hat2L', 'direkBoy', 'koskL', 'koskW', 'koskH'].forEach(function (q) { g[q] = num(g[q]); });
    var dm = g.tip === 'dm', subs = [], ST, I1T; if (dm) { g.tip = 'kosk'; g.huc = (Array.isArray(g.huc) ? g.huc : []).filter(function (q) { return HUC[q] && !/^(sg|kk)$/.test(q); }); if (!g.huc.length) g.huc = ['kc', 'kc', 'kc', 'gt']; }
    if (g.tip === 'kosk') { var hc = hucreler(g.huc, g.koruma, g.yalitim === 'gaz'), hp = -1; hc.forEach(function (q, i) { if (q.trafo && hp < 0) hp = i; }); g.koruma = hp >= 0 && hc[hp].tip === 'kk' ? 'kesici' : 'sigorta'; }
    // TM'den bağlantı noktasına kadar kısa devre zinciri (154 kV tarafı sonsuz güçlü alınır)
    var tmv = null, skV = g.Un > 17.5 ? 1000 : 500; g.skqKay = g.skq > 0 ? 'elle' : 'varsayim';
    if (g.tmS > 0 && g.tmUk > 0) {
      var tX = g.tmUk / 100 * g.Un * g.Un / g.tmS, tR = 0, tXt = tX, hl = [];
      [['hat1', 'hat1L'], ['hat2', 'hat2L']].forEach(function (q) { var h = bul(HAT, g[q[0]]); if (h && g[q[1]] > 0) { tR += h[1] * g[q[1]]; tX += h[2] * g[q[1]]; hl.push([h[0], g[q[1]], h[3]]); } });
      tmv = { Xt: tXt, R: tR, X: tX, Z: Math.sqrt(tR * tR + tX * tX), hat: hl }; tmv.S = 1.1 * g.Un * g.Un / tmv.Z; tmv.barS = 1.1 * g.Un * g.Un / tXt; g.skq = tmv.S; g.skqKay = 'tm';
    }
    if (!(g.skq > 0)) g.skq = skV;
    g.cos = Math.min(1, g.cos || 0.95); g.yuklenme = Math.min(100, g.yuklenme || 100); g.kazikL = g.cubukTip !== 'yuvarlak'; if (g.kazikL) g.cubukCap = 54.6;
    K = K0; g.dmKVA = num(g.dmKVA); var R = { dm: dm, trs: subs, g: g, tm: tmv, huc: hc || null, trH: g.tip === 'kosk' ? hp : 0, kont: [], bolum: [], K: K }, B;
    var bolum = function (ad) { B = { ad: ad, s: [] }; R.bolum.push(B); };
    var s = function (ad, deger, islem, kaynak, durum) { B.s.push({ ad: ad, deger: deger, islem: islem || '', kaynak: kaynak || '', durum: durum || 'hesap' }); };
    var kont = function (sev, ad, acik, kaynak) { R.kont.push({ sev: sev, ad: ad, acik: acik, kaynak: kaynak || '' }); };
    var gecersiz = ['skq', 'rho', 'cubukL', 'cubukCap', 'aralik', 'rn'].filter(function (q) { return !(g[q] > 0); });
    if (gecersiz.length) { R.eksik = 'Sıfırdan büyük olmalı: ' + gecersiz.map(function (q) { return { skq: 'şebeke kısa devre gücü', rho: 'toprak özdirenci', cubukL: 'çubuk boyu', cubukCap: 'çubuk çapı', aralik: 'çubuk aralığı', rn: 'OG nötr direnci' }[q]; }).join(', ') + '.'; return R; }

    // çok trafolu merkez: TR-2 ve TR-3 kendi hesabıyla çözülür; koruma tipi, hücre sırasındaki 2. ve 3. trafo koruma hücresinden gelir
    if (g.tip === 'kosk' && !dm && G0 && Array.isArray(G0.trs)) {
      var tcs = hc.filter(function (q) { return q.trafo; });
      for (k = 0; k < Math.min(2, G0.trs.length); k++) {
        var tq = G0.trs[k] || {}, sb = hesapla(Object.assign({}, G0, { trs: null, trafo: tq.trafo, talepKW: tq.talepKW, ck: tq.ck, agL: tq.agL || G0.agL, cikis: tq.cikis || '', uk: tq.uk || '', sokak: false, ekP: '', huc: ['ya', (tcs[k + 1] || { tip: 'sg' }).tip] }));
        if (sb.eksik) { R.eksik = 'TR-' + (k + 2) + ': ' + sb.eksik; return R; } sb.ck = tq.ck || []; sb.trNo = k + 2; subs.push(sb);
      }
    }
    // 1. trafo gücü
    var S = 0, ger = 0;
    if (dm) {
      if (!(g.dmKVA > 0)) { R.eksik = 'Dağıtım merkezinden geçen toplam gücü (kVA) girin.'; return R; }
      var Um = bul(UM, g.Un) ? bul(UM, g.Un)[1] : 36; R.Um = Um; R.S = 0; R.uk = 0; R.baglanti = ''; R.tTip = ''; R.pano = null; R.cikis = null; R.krAT = 0; R.ik2 = 0;
    } else {
    if (g.talepKW > 0) { ger = g.talepKW / g.cos / (g.yuklenme / 100); }
    var oto = ger > 0 ? ust(PANO.map(function (q) { return q[0]; }), ger) : null;
    S = g.trafo || oto || 0;
    if (!S) { R.eksik = ger > 0 ? 'Gereken güç ' + f(ger, 1) + ' kVA: tek trafoda 1600 kVA aşılıyor. Yükü birden fazla trafoya bölün.' : 'Talep gücünü (kW) girin ya da trafo gücünü seçin.'; return R; }
    g.cikisOto = !(g.cikis >= 1); var CK = CIKIS[S]; g.cikis = g.cikisOto ? CK.reduce(function (a, q) { return a + q[1]; }, 0) : Math.min(10, Math.round(g.cikis));
    var P = bul(PANO, S); R.S = S; R.oto = oto; R.gereken = ger; R.pano = P;
    Um = bul(UM, g.Un) ? bul(UM, g.Un)[1] : 36; R.Um = Um;
    bolum('Trafo seçimi');
    if (ger > 0) {
      s('Gereken görünür güç', f(ger, 1) + ' kVA', f(g.talepKW, 1) + ' kW / ' + f(g.cos, 2) + (g.yuklenme < 100 ? ' / %' + f(g.yuklenme) + ' yüklenme' : ''), K.megep);
      R.dolu = g.talepKW / g.cos / S * 100;
      s('Seçilen trafo', f(S) + ' kVA', g.trafo ? 'elle seçildi' + (oto ? ' (hesaptan ' + f(oto) + ' kVA)' : '') : 'bir üst standart güç', K.trafo, 'kaynak');
      s('Yüklenme', '%' + f(R.dolu, 1), 'talep / trafo gücü');
      if (R.dolu > 100) kont('KRİTİK', 'Trafo gücü', 'Seçilen ' + f(S) + ' kVA talebi karşılamıyor (%' + f(R.dolu, 1) + '). En az ' + (oto ? f(oto) + ' kVA' : 'iki trafo') + ' gerekir.', K.megep);
    } else s('Seçilen trafo', f(S) + ' kVA', 'elle seçildi', K.trafo, 'kaynak');
    var kuru = g.tTip === 'kuru', TK = TTIP[g.tTip] || TTIP.hermetik; R.tTip = TK[0]; K = Object.assign({}, K0, { trafo: TK[1] }); R.K = K;
    if (kuru && S < 400) { R.eksik = 'TEDAŞ kuru tip şartnamesi 400 kVA\'dan başlıyor. ' + f(S) + ' kVA için yağlı trafo seçin.'; return R; }
    if (kuru && g.tip === 'direk') kont('KRİTİK', 'Trafo tipi', 'Kuru tip trafo bina içi kullanım içindir; direk tipi merkezde yağlı trafo seçin.', TK[1]);
    var ky = bul(kuru ? (Um > 17.5 ? KURU36 : KURU17) : Um > 17.5 ? KAYIP36 : KAYIP17, S), uk = g.uk > 0 ? g.uk : (kuru || S >= 800 ? 6 : Um > 17.5 ? 4.5 : 4), pk;
    if (ky) { pk = ky[2]; s('Boşta / yükte kayıp', f(ky[1]) + ' W / ' + f(ky[2]) + ' W', 'en büyük değerler', K.trafo, 'kaynak'); }
    else { var kt = KR.tablo('trafo.liste').filter(function (q) { return q[0] === S; })[0]; pk = kt ? kt[1] : 10 * S; s('Yükte kayıp', f(pk) + ' W', 'trafo kataloğuyla değiştirin', 'Dağıtım trafosu katalogları', 'varsayım'); }
    R.uk = uk; R.pk = pk;
    s('Kısa devre gerilimi uk', '%' + fy(uk), g.uk > 0 ? 'elle girildi' : kuru ? 'kuru tipte bütün güçlerde %6' : '630 kVA\'ya kadar 36 kV\'ta %4,5, daha düşük gerilimde %4; üstünde %6', K.trafo, g.uk > 0 ? 'hesap' : 'kaynak');
    R.baglanti = S <= 100 ? 'Yzn11' : 'Dyn11';
    s('Bağlantı grubu', R.baglanti, '100 kVA\'ya kadar Yzn11, 160 kVA ve üstü Dyn11', K.trafo, 'kaynak');
    s('YG sargısı ve kademe', Um > 17.5 ? '33 kV, 28,5–36 kV arası 6 kademe' : '±2 x %2,5', 'boşta ayarlanır', K.trafo, 'kaynak');
    if (kuru) kont('BİLGİ', 'Trafo koruması', 'Her fazda AG sargısına en az bir sıcaklık algılayıcı ve ona bağlı açma ünitesi istenir.', K.trafo);
    else if (S >= 630) kont('BİLGİ', 'Trafo koruması', g.tTip === 'genlesme' ? '630 kVA ve üstünde Buchholz rölesi, kontaklı termometre ve klemens kutusu istenir.' : '630 kVA ve üstünde çok fonksiyonlu koruma rölesi (sıcaklık, basınç, gaz, yağ kaçağı) ve klemens kutusu istenir.', K.trafo);
    if (g.tip === 'direk') {
      if (S > 400) kont('KRİTİK', 'Merkez tipi', 'Direk tipi trafo merkezi 400 kVA\'ya kadar kurulur. ' + f(S) + ' kVA için beton köşk seçin.', K.megepTm);
      else { R.direkEk = S <= 250 ? 300 : 500; kont('BİLGİ', 'Trafo direği', 'Direk seçiminde hat kuvvetlerine trafo için ' + R.direkEk + ' kg eklenir. Direk mekanik hesabı bu sürümde yok.', K.megep); }
    }

    }

    // 2. akımlar
    bolum('Anma akımları');
    var I1 = S / (Math.sqrt(3) * g.Un), I2 = S / (Math.sqrt(3) * 0.4); R.I1 = I1; R.I2 = I2;
    ST = dm ? g.dmKVA : subs.reduce(function (a, q) { return a + q.S; }, S); I1T = ST / (Math.sqrt(3) * g.Un); R.ST = ST; R.I1T = I1T;
    if (dm || subs.length) s('Merkezin toplam OG akımı', f(I1T, 2) + ' A', f(ST) + ' kVA / (√3 × ' + fy(g.Un) + ')' + (subs.length ? '; ' + [R].concat(subs).map(function (q) { return f(q.S); }).join(' + ') + ' kVA' : '; merkezden geçen toplam güç'));
    if (!dm) s('OG anma akımı', f(I1, 2) + ' A', f(S) + ' / (√3 × ' + fy(g.Un) + ')'); if (!dm) s('AG anma akımı', f(I2, 1) + ' A', f(S) + ' / (√3 × 0,4)');

    // 3. OG tarafı
    bolum('OG tarafı');
    R.ik1 = g.skq / (Math.sqrt(3) * g.Un);
    var ts = (OGSIG_TABLO[Um] || {})[S]; var sg = ust(OGSIG, 2 * I1); R.ogSig = ts || (sg ? Math.max(6.3, sg) : 0); R.ogSigDurum = ts ? 'kaynak' : 'varsayım';
    if (dm) { R.ogSig = 0; kont('BİLGİ', 'Dağıtım merkezi', 'Dağıtım merkezinde bütün enerji giriş ve çıkışları kesicili hücreyle yapılır.', K.usul + ' md. 7.2/6'); if (hc.some(function (q) { return q.kablo && !q.kesici; })) kont('UYARI', 'Dağıtım merkezi', hc.filter(function (q) { return q.kablo && !q.kesici; }).map(function (q) { return q.no; }).join(', ') + ' kesicisiz giriş-çıkış hücresi. DM\'de kesicili hücre istenir; ring üzerindeki KÖK için dağıtım şirketine danışın.', K.usul + ' md. 7.2/6'); if (!hc.some(function (q) { return q.gt; })) kont('UYARI', 'Dağıtım merkezi', 'Gerilim trafosu hücresi yok; röle, ölçü ve akü-redresör beslemesi için gerekir.'); }
    else if (g.tip === 'kosk') {
      if (g.koruma === 'kesici') kont('BİLGİ', 'Trafo koruma hücresi', 'Kesicili trafo koruma hücresi yalnız 3. şahıs tüketim tesislerinde kullanılabilir. Dağıtım şirketine devredilecek merkezde 1600 kVA\'ya kadar sigortalı yük ayırıcılı hücre istenir.', K.usul + ' md. 7.2/7');
      else kont('UYGUN', 'Trafo koruma hücresi', '1600 kVA\'ya kadar (dahil) trafoda sigortalı yük ayırıcılı koruma hücresi kullanılır.', K.usul + ' md. 7.2/7');
    }
    if (dm) { /* trafo yok */ } else if (g.koruma === 'kesici' && g.tip === 'kosk') {
      R.ogSig = 0; R.kesici = '630 A, 16 kA / 3 s';
      s('OG kesicisi', fy(Um) + ' kV, ' + R.kesici, 'açma en çok 50 ms, vakumlu ya da SF6; açma çevrimi A – 0,3 s – KA – 3 dk – KA', 'TEDAŞ-MLZ/95-008.B (OG kesicileri)', 'kaynak');
      s('Koruma rölesi', '50/51, 50N/51N', 'gecikmeli kademe 0,05–2 × In, ani kademe 2–20 × Is, ani açma en çok 40 ms; 2. harmonik tutucu (demeraj) seçenek', 'TEDAŞ-MLZ/96-027.D (31.12.2026\'dan itibaren zorunlu)', 'kaynak');
      s('OG akım trafosu', 'ölçü 0,5S Fs 5, koruma 5P10', 'primer akım fidere göre; Ith en az ' + f(ust([5, 10, 12.5, 16, 20], R.ik1) || 20, 1) + ' kA / 1 s', 'TEDAŞ-MLZ/96-010.B (YG akım trafoları)', 'kaynak');
      kont('UYARI', 'Koruma ayarı', 'Röle ayarları ön öneridir; SEDAŞ\'ın üst fider ayarı alınıp eğrilerle birlikte seçicilik gösterilmeli.', 'TEDAŞ-MLZ/96-027.D');
      
    } else if (!R.ogSig) { s('OG koruması', 'kesici + koruma rölesi', '2 × ' + f(I1, 1) + ' A, 200 A\'lik en büyük sigortayı aşıyor', K.sigorta, 'varsayım'); kont('KRİTİK', 'OG koruması', 'Bu akım için sigorta yetmiyor; trafo kesici ve röleyle korunmalı. Kesici ve röle ayarı bu sürümde hesaplanmıyor.', K.sigorta); }
    else { s('OG sigortası', fy(R.ogSig) + ' A, ' + fy(Um) + ' kV', ts ? f(S) + ' kVA satırı' + (S < 160 && Um > 17.5 ? ' (paftada 6 A yazar, standart patron 6,3 A)' : '') : 'ön seçim: 2 × ' + f(I1, 2) + ' A üstündeki ilk değer', ts ? (Um > 17.5 ? K.onayli : K.secim) : K.sigorta, R.ogSigDurum);
    kont(ts ? 'BİLGİ' : 'UYARI', 'OG sigortası', (ts ? '' : 'Bu güç ve gerilim için kaynaklı bir tablo değeri bulunamadı; ' + fy(R.ogSig) + ' A yalnız ön seçimdir. ') + 'Kesin değeri sigorta üreticisinin trafo seçim cetvelinden alın; TEDAŞ şartnamesi de bu cetveli üreticiden ister.', K.sigorta); }
    s(g.tip === 'direk' ? 'OG ayırıcısı' : 'OG hücresi', fy(Um) + ' kV, ' + (g.tip === 'direk' ? '630 A, ' + (R.ik1 > 16 ? 25 : 16) + ' kA / 1 s, sigortalı toprak bıçaklı' : dm ? '630 A, 16 kA modüler hücre' : '630 A, 16 kA / 1 s yük ayırıcılı hücre'), g.tip === 'direk' ? 'en küçük anma akımı 630 A; topraklama bağlantısı en az 50 mm² örgülü bakır' : '', g.tip === 'direk' ? K.ayir : K.hucre, 'kaynak');
    if (R.huc) {
      var hs = R.huc, adet = function (k) { return hs.filter(function (q) { return q[k]; }).length; }, sr = function (fn) { for (var i = 0; i < hs.length; i++) if (fn(hs[i])) return i; return -1; }, iO = sr(function (q) { return q.olc; }), iG = sr(function (q) { return q.gt; }), iK = sr(function (q) { return q.kesici; });
      s('Hücre sırası', hs.map(function (q) { return q.no + ' ' + q.kisa; }).join(' → '), 'enerji müsaadesine göre siz belirlersiniz', K.usul + ' Form-13 kodları', 'hesap');
      if (iO >= 0) {
        R.olAT = ust([5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 150, 200, 300], I1T);
        s('Ölçü akım trafosu', '3 x ' + R.olAT + '/5 A, 0,5S, FS 5, 10 VA', f(I1T, 2) + ' A üstündeki ilk standart değer; yükü sayaca göre seçilir', 'TEDAŞ-MLZ/96-010.B (YG akım trafoları)');
      }
      if (iG >= 0) {
        s('Ölçü gerilim trafosu', '3 x ' + fy(g.Un) + '/√3 : 0,1/√3 kV, 0,5, 10 VA', 'faz-toprak bağlı, OG sigortalı (2 A)', 'Form-13 9A: Sn 1, 60 VA. Enerji ölçümü için 0,5 alındı; yükü sayaca göre', 'varsayım');
      }
      if (iO >= 0) {
        if (iG < 0) kont('UYARI', 'Hücre sırası', 'Akım ölçü hücresi var ama gerilim trafosu yok; enerji ölçümü için gerilim trafosu hücresi ekleyin.');
        kont('BİLGİ', 'Ölçü akım trafosu', R.olAT + ' A primerde ' + f(R.ik1, 1) + ' kA / 1 s dayanım, anma akımının ' + f(R.ik1 * 1000 / R.olAT) + ' katıdır. İmalatçıdan teyit alın; oranı ve sınıfı SEDAŞ müsaadesinde yazıyorsa o esas alınır.', 'TEDAŞ-MLZ/96-010.B');
      }
      if (iK >= 0) {
        R.krAT = ust([50, 100, 200, 300, 400, 500], I1T);
        if (g.koruma !== 'kesici') s('OG kesicisi', fy(Um) + ' kV, 630 A, 16 kA / 3 s', 'röle 50/51, 50N/51N', 'TEDAŞ-MLZ/95-008.B (OG kesicileri)', 'kaynak');
        s('Koruma akım trafosu', '3 x ' + R.krAT + '/5 A, 5P10, 15 VA', (dm ? 'toplam akım ' : 'trafo akımı ') + f(I1T, 2) + ' A üstündeki ilk Form-13 değeri; sınıf 5P10 (formda Sn 3, n>10)', K.usul + ' Form-13');
        if (!dm && g.koruma !== 'kesici') kont('UYARI', 'Koruma ayarı', 'Röle ayarları ön öneridir; SEDAŞ\'ın üst fider ayarı alınıp eğrilerle birlikte seçicilik gösterilmeli.', 'TEDAŞ-MLZ/96-027.D');
        if (R.ik1 > 16) kont(g.skqKay === 'varsayim' ? 'UYARI' : 'KRİTİK', 'OG kesicisi', 'OG kısa devre akımı ' + f(R.ik1, 1) + ' kA, 16 kA kesicinin üstünde' + (g.skqKay === 'varsayim' ? ' (şebeke değeri varsayım; SEDAŞ değeriyle yeniden bakın).' : '.'), 'TEDAŞ-MLZ/95-008.B');
      }
      if (!hs.some(function (q) { return q.giris; })) kont('KRİTİK', 'Hücre sırası', 'Giriş hücresi yok. Giriş ayırıcısı ya da kesicili giriş ekleyin.');
      else if (!hs[0].giris) kont('UYARI', 'Hücre sırası', 'Giriş hücresi ilk sırada değil.');
      if (dm) { /* trafo yok */ } else if (R.trH < 0) kont('KRİTİK', 'Hücre sırası', 'Trafo koruma hücresi yok; trafo korumasız kalıyor.');
      else {
        if (iO > R.trH) kont('KRİTİK', 'Hücre sırası', 'Trafo koruma hücresi ölçüden önce: trafonun enerjisi ölçülmez. Ölçüyü öne alın.');
        hs.forEach(function (q, i) { if (q.seri && q.kesici && i > R.trH) kont('UYARI', 'Hücre sırası', q.no + ' kesicisi trafo korumadan sonra kalıyor, trafoyu kesmez.'); });
        var nT = 1 + subs.length; if (adet('trafo') > nT) kont('UYARI', 'Hücre sırası', nT === 1 ? 'Birden fazla trafo koruma hücresi var; tek trafo ' + hs[R.trH].no + ' hücresine bağlandı. İkinci trafo varsa “Trafo ekle” ile girin.' : adet('trafo') + ' trafo koruma hücresi var, trafo sayısı ' + nT + '.');
        if (adet('trafo') < nT) kont('KRİTİK', 'Hücre sırası', nT + ' trafo var ama trafo koruma hücresi ' + adet('trafo') + ' tane. Her trafoya ayrı koruma hücresi ekleyin.');
      }
      if (iO >= 0) hs.forEach(function (q, i) { if (q.kablo && !q.giris && i > iO) kont('UYARI', 'Hücre sırası', q.no + ' çıkışı ölçüden sonra: bu fiderin enerjisi de sizin sayacınızdan geçer.'); });
      hs.forEach(function (q, i) { if (/^(by|ay)$/.test(q.tip) && !(i && hs[i - 1].seri)) kont('UYARI', 'Hücre sırası', q.no + ' bara yükseltme hücresi bir bara bölme, kesici ya da ölçü hücresinden hemen sonra gelir.'); });
      if (adet('olc') > 1) kont('UYARI', 'Hücre sırası', 'Birden fazla ölçü hücresi var.');
    }
    var pf = PARAF[Um], dg = g.notr === 'direkt' ? 0 : 2; R.paraf = 'Ur ' + fy(pf[dg]) + ' kV, Uc ' + fy(pf[dg + 1]) + ' kV, 10 kA';
    s('OG parafudr', '3 adet, ' + R.paraf + ' (DH)', (dg ? 'nötr dirençle' : 'nötr doğrudan') + ' topraklı; şartnamede 5 kA (DM) sınıfı da var. Toprak bağlantısı en az 25 mm² örgülü bakır', K.paraf, 'kaynak');
    if (tmv) { s('İndirici merkez bara kısa devresi', f(tmv.barS / (Math.sqrt(3) * g.Un), 1) + ' kA', (g.tmAd ? g.tmAd + ', ' : '') + f(g.tmS) + ' MVA, uk %' + fy(g.tmUk) + '; X = ' + f(tmv.Xt, 3) + ' Ω, c = 1,1; 154 kV tarafı sonsuz güçlü alındı', K.iec);
      if (tmv.hat.length) s('Hat empedansı (TM – bağlantı noktası)', f(tmv.R, 3) + ' + j' + f(tmv.X - tmv.Xt, 3) + ' Ω', tmv.hat.map(function (q) { return q[0] + ' ' + fy(q[1]) + ' km'; }).join(' + ') + '; reaktans yaklaşık değerdir', 'IEC 60228 / ACSR iletken cetveli'); }
    s('OG kısa devre akımı', f(R.ik1, 1) + ' kA', f(g.skq) + ' MVA / (√3 × ' + fy(g.Un) + ')', g.skqKay === 'tm' ? 'İndirici merkezden itibaren hesaplandı' : g.skqKay === 'elle' ? 'Kısa devre gücü dağıtım şirketinden alınır' : 'TEDAŞ-MLZ/95-013.B sistem değeri', g.skqKay === 'varsayim' ? 'varsayım' : 'hesap');
    if (g.skqKay === 'varsayim') kont('UYARI', 'Şebeke kısa devre gücü', 'Şartnamedeki sistem değeri ' + f(g.skq) + ' MVA alındı. SEDAŞ\'tan bağlantı noktasındaki değeri ya da indirici merkez ve hat bilgisini alıp yazın.');
    if (R.ik1 > 16) kont('UYARI', 'OG teçhizatı', 'OG kısa devre akımı ' + f(R.ik1, 1) + ' kA. Ayırıcıda 25 kA seçilmeli' + (g.tip === 'direk' ? '.' : '; yük ayırıcılı hücreler 16 kA içindir, dağıtım şirketine danışın.'), g.tip === 'direk' ? K.ayir : K.hucre);
    if (g.ogKablo && g.ogL > 0) {
      var kk = g.ogMalz === 'Cu' ? 143 : 94, smin = R.ik1 * 1000 * Math.sqrt(g.ogSure || 1) / kk, os = g.ogKes > 0 ? g.ogKes : ust(OGKESIT, smin); if (g.ogKes > 0 && g.ogKes < smin) kont('KRİTİK', 'OG kablosu', 'Seçilen ' + f(g.ogKes) + ' mm², kısa devre için gereken ' + f(smin) + ' mm² altında.', 'IEC 60949'); R.ogSmin = smin; R.ogKesit = os;
      s('OG kablosu en küçük kesiti', f(smin, 1) + ' mm²', f(R.ik1, 1) + ' kA × √' + fy(g.ogSure || 1) + ' s / ' + kk, 'IEC 60949, XLPE yalıtkan 90 → 250 °C');
      R.siper = os > 120 ? 25 : 16;
      s('OG kablosu', os ? '3x(1x' + os + '/' + R.siper + ') mm² XLPE ' + g.ogMalz + ', ' + f(g.ogL) + ' m' : 'tek kablo yetmiyor', (g.ogKes > 0 ? 'elle seçildi' : 'kısa devreye göre üst kesit; dağıtım şirketinin standart kesiti daha büyük olabilir') + ', siper ' + R.siper + ' mm²; akım ' + f(I1T, 1) + ' A. Akım taşıma değeri üreticiden alınır', K.ogk);
      if (os) { var ro = (g.ogMalz === 'Cu' ? 1 / 56 : 1 / 35) / os * 1000, du = Math.sqrt(3) * I1T * g.ogL / 1000 * (ro * g.cos + 0.12 * Math.sqrt(1 - g.cos * g.cos)) / (g.Un * 1000) * 100; R.ogDu = du; s('OG kablosunda gerilim düşümü', '%' + f(du, 3), 'sınır %7; güç kaybı ' + f(3 * I1T * I1T * ro * g.ogL / 1000, 1) + ' W', K.megep); if (du > 7) kont('KRİTİK', 'OG gerilim düşümü', '%' + f(du, 2) + ', sınır %7.', K.megep); }
      else kont('KRİTİK', 'OG kablosu', 'Kısa devre için ' + f(smin) + ' mm² gerekiyor. Koruma açma süresini ve kısa devre gücünü gözden geçirin.');
    }

    // 4. AG tarafı
    if (!dm) {
    bolum('AG tarafı');
    var U = 400, c = 1.1, ZQ = c * U * U / (g.skq * 1000), XQ = 0.995 * ZQ, RQ = 0.1 * XQ, ZT = uk / 100 * U * U / S, RT = pk * U * U / (S * S * 1000), XT = Math.sqrt(Math.max(0, ZT * ZT - RT * RT)), Z = Math.sqrt(Math.pow(RQ + RT, 2) + Math.pow(XQ + XT, 2));
    R.ik2 = c * U / (Math.sqrt(3) * Z); var kap = 1.02 + 0.98 * Math.exp(-3 * (RQ + RT) / (XQ + XT)); R.ip2 = kap * Math.SQRT2 * R.ik2;
    s('AG kısa devre akımı (trafo çıkışı)', f(R.ik2, 1) + ' kA', 'c = 1,1; Z = ' + f(Z, 2) + ' mΩ; tepe ' + f(R.ip2, 1) + ' kA', K.iec);
    // faz-toprak kısa devresi: Dyn11 için R0 = RT, X0 = 0,95·XT; Yzn11 için R0 = 0,4·RT, X0 = 0,1·XT (IEC 60909-4 örnek oranları)
    var yz = R.baglanti === 'Yzn11', R0 = (yz ? 0.4 : 1) * RT, X0 = (yz ? 0.1 : 0.95) * XT;
    R.ik1f = Math.sqrt(3) * c * U / Math.sqrt(Math.pow(2 * (RQ + RT) + R0, 2) + Math.pow(2 * (XQ + XT) + X0, 2));
    s('AG faz-toprak kısa devresi', f(R.ik1f, 1) + ' kA', 'trafo çıkışında; ' + (yz ? 'X0 = 0,1 × XT' : 'X0 = 0,95 × XT') + ' alındı', K.iec + '; istenen hesap: ' + K.usul + ' md. 5.4/7');
    R.salter = P[2] || ust(SALTER, I2);
    s('Ana şalter', '3x' + f(R.salter) + ' A termik manyetik', 'termik ayar en çok ' + f(I2) + ' A', P[2] ? K.pano : K.tmk + ' anma akımı dizisi', P[2] ? 'kaynak' : 'hesap');
    R.icu = R.salter >= 2000 ? 65 : 50;
    s('Şalter kesme kapasitesi', 'Icu ' + R.icu + ' kA, Ics = %100 Icu', 'hesaplanan ' + f(R.ik2, 1) + ' kA', K.tmk + (R.icu === 50 ? '; ' + K.sedas : ''), 'kaynak');
    s('Şalter ayarı', 'termik ' + f(I2) + ' A (' + f(I2 / R.salter, 2) + ' × In)', 'termik 0,7–1 × In; manyetik ' + (R.salter <= 250 ? '8 ya da 10 × In sabit' : '5–8 × In ayarlı'), K.tmk);
    if (I2 / R.salter < 0.7) kont('UYARI', 'Şalter ayarı', 'Trafo akımı şalterin en düşük termik ayarının altında kalıyor.', K.tmk);
    if (R.ik2 > R.icu) kont('KRİTİK', 'Kesme kapasitesi', 'AG kısa devre akımı ' + R.icu + ' kA üstünde.', K.tmk);
    s('Ana bara', f(P[1]) + ' A, ' + P[4] + ' mm² bakır', f(S) + ' kVA pano', K.pano, 'kaynak'); s('Akım trafosu', '3 adet ' + P[3] + ' A', f(S) + ' kVA pano', K.pano, 'kaynak');
    R.panoDirek = g.tip === 'direk' && (g.panoYer === 'direk' || (g.panoYer !== 'kaide' && S <= 160)); R.panoTip = g.tip === 'direk' ? (R.panoDirek ? 'harici, direk tipi' : 'harici, kaide tipi') : 'dahili, kaide tipi';
    s('AG pano', R.panoTip + ', ' + f(S) + ' kVA', g.tip === 'direk' ? 'harici pano 400 kVA\'ya kadar' : '', K.pano, 'kaynak');
    R.cikis = g.cikisOto ? CK : null; R.cikisYazi = R.cikis ? CK.map(function (q) { return q[1] + ' x ' + q[0] + ' A'; }).join(' + ') : g.cikis + ' çıkış (yüke göre)';
    s('Pano çıkışları', R.cikisYazi, g.cikisOto ? 'dikey sigortalı yük ayırıcısı, gG buşonlu; bakır kablo 160 A\'de 6–70, 250 A\'de 25–120, 400 A\'de 50–240 mm²' + (S >= 250 ? '. Ayrıca yedek' : '') : 'elle girildi', g.cikisOto ? K.pano + ' Tablo-6; TEDAŞ-MLZ/2002-042.B (dikey yük ayırıcısı)' : '', g.cikisOto ? 'kaynak' : 'hesap');
    if (g.tip === 'direk' && S > 160 && S <= 400) kont('BİLGİ', 'AG pano', '2003-006.B sürümünde direğe asılan pano 160 kVA\'da bitiyordu, 2026 sürümünde 400 kVA\'ya çıktı. Eski sürüm 01.01.2028\'e kadar yürürlükte; ' + f(S) + ' kVA için hangisini istediğini SEDAŞ\'a sorun.', K.pano);
    var kb = null, VT = KR.tablo('kablo.vatan.yvv').filter(function (q) { return q[0] >= 25; });
    var kk0 = g.tip === 'kosk' ? bul(KOSKKB, S) : null; R.kosk = kk0;
    if (!kk0) [1, 2].some(function (n) { return VT.some(function (q) { if (n === 2 && q[0] > 240) return false; if (n === 1 && q[0] > 240) return false; if (q[3] * n >= I2) { kb = { n: n, S: q[0], N: q[5], iz: q[3] * n }; return true; } }); });
    R.kablo = kb;
    if (kk0) {
      R.kabloYazi = 'faz başına ' + kk0[2] + ' x (1x' + kk0[1] + ') mm² Cu, N2XH'; var kS = kk0[1] * kk0[2];
      s('Trafo – pano bağlantısı', R.kabloYazi, 'ya da faz başına ' + kk0[4] + ' x (1x' + kk0[3] + ') mm² Al; tek damarlı, halojensiz, nötr faz kesitinde', K.kompakt + ' Tablo 6; TEDAŞ-MLZ/2006-052.B (prefabrik bina) aynı değerler', 'kaynak');
      R.agDu = Math.sqrt(3) * I2 * g.agL * (g.cos / (56 * kS) + 0.00008 / kk0[2] * Math.sqrt(1 - g.cos * g.cos)) / 400 * 100;
      s('Bu bağlantıda gerilim düşümü', '%' + f(R.agDu, 2), f(g.agL) + ' m, tam yükte');
      R.agKayip = 3 * I2 * I2 * g.agL / (56 * kS); s('Bu bağlantıda güç kaybı', f(R.agKayip) + ' W', '3 × I² × R, tam yükte', K.usul + ' md. 5.4/9');
    } else if (kb) {
      R.kabloYazi = (kb.n > 1 ? kb.n + '(3x' + kb.S + '+' + kb.N + ')' : '3x' + kb.S + '+' + kb.N) + ' mm² NYY';
      s('Trafo – pano kablosu', R.kabloYazi, 'Iz = ' + f(kb.iz) + ' A ≥ ' + f(I2) + ' A', K.vatan);
      R.agDu = Math.sqrt(3) * I2 * g.agL * (g.cos / (56 * kb.S * kb.n) + 0.00008 / kb.n * Math.sqrt(1 - g.cos * g.cos)) / 400 * 100;
      s('Bu kabloda gerilim düşümü', '%' + f(R.agDu, 2), f(g.agL) + ' m, tam yükte');
      R.agKayip = 3 * I2 * I2 * g.agL / (56 * kb.S * kb.n);
      s('Bu kabloda güç kaybı', f(R.agKayip) + ' W', '3 × I² × R, tam yükte', K.usul + ' md. 5.4/9');
      if (kb.n > 1) kont('BİLGİ', 'Paralel kablo', 'İki kablo yan yana değerse taşıma kapasitesi düşer; aralıklı döşeyin ya da bir üst kesiti seçin.', K.vatan);
    } else { s('Trafo – pano bağlantısı', 'bara ya da tek damarlı kablo', 'iki paralel çok damarlı kablo ' + f(I2) + ' A\'ye yetmiyor', K.vatan, 'varsayım'); kont('UYARI', 'Trafo – pano bağlantısı', f(I2) + ' A için bara ya da tek damarlı kablo hesabı ayrıca yapılmalı.'); }
    R.sabit = sabitKvar(S);
    s('Sabit kondansatör', fy(R.sabit) + ' kVAr', 'trafo gücünün yaklaşık %4\'ü, en yakın standart güç; trafo test raporundaki boşta akımla doğrulayın', 'Onaylı iki projedeki oran (1000 kVA 40, 1250 kVA 50 kVAr)', 'kaynak');
    var c1 = Math.min(0.99, g.cos1 || 0.8), c2 = Math.min(1, g.cos2 || 0.98), kq = Math.tan(Math.acos(c1)) - Math.tan(Math.acos(c2));
    R.qc = Math.max(0, S * c1 * kq);
    s('Kompanzasyon gücü', f(R.qc) + ' kVAr', f(S) + ' × ' + fy(c1) + ' × ' + f(kq, 3) + ' (cos φ ' + fy(c1) + ' → ' + fy(c2) + '), trafo etiket gücü üzerinden', K.usul + ' md. 5.4/6');
    R.kademe = kademe(R.qc - R.sabit);
    if (R.kademe) s('Otomatik kademeler', R.kademe.n + ' kademe, ' + fy(R.kademe.top) + ' kVAr', '2 x ' + fy(R.kademe.a) + ' + ' + (R.kademe.n - 2) + ' x ' + fy(R.kademe.b) + ' kVAr; gereken ' + f(R.qc) + ' - sabit ' + fy(R.sabit) + ' = ' + f(R.qc - R.sabit, 1) + ' kVAr', K.usul + ' md. 5.4/6');
    if (R.ik2 > P[5]) kont('UYARI', 'AG pano dayanımı', 'Hesaplanan ' + f(R.ik2, 1) + ' kA, ' + f(S) + ' kVA pano için şartnamedeki ' + f(P[5]) + ' kA değerinin üstünde (hesapta c = 1,1 ile en büyük akım alındı). Panoyu en az ' + f(ust([5, 10, 15, 20, 25, 30, 35, 40, 50, 65], R.ik2)) + ' kA dayanımlı isteyin.', K.pano);
    var tk0 = (G0 && Array.isArray(G0.ck) ? G0.ck : []).reduce(function (a, q) { return a + num(q && q.kW); }, 0);
    if (tk0 > 0 && g.talepKW > 0 && Math.abs(tk0 - g.talepKW) > 0.02 * g.talepKW) kont('UYARI', 'Yük uyumu', 'Pano çıkışlarının toplamı ' + f(tk0, 1) + ' kW, trafo hesabındaki talep ' + f(g.talepKW, 1) + ' kW. TEDAŞ bu ikisinin uyumuna bakar; farkı açıklayın ya da düzeltin.', K.usul + ' md. 7.2/3-4');
    if (tk0 > S * g.cos) kont('KRİTİK', 'Yük uyumu', 'Pano çıkışlarının toplamı (' + f(tk0, 1) + ' kW) trafonun verebileceği güçten büyük.', K.usul + ' md. 7.2/3-4');
    s('AG parafudr', 'Tip 1+2, Uc en az 253 V', 'en az 16 mm² bakırla, baraya sigortalı yük ayırıcısı üstünden; toplam bağlantı boyu en çok 0,5 m', K.pano + '; ' + K.agp, 'kaynak');
    s('Ölçü akım trafosu sınıfı', '0,5S, x/5 A, FS 5', 'sekonder 1 A de olabilir, sayaca göre', 'TEDAŞ-MLZ/2004-045.A (AG akım transformatörleri)', 'kaynak');

    // koruma ve seçicilik (md. 5.4/8): ön ayar önerisi
    bolum('Koruma ve seçicilik');
    var Iy = R.ik2 * 400 / g.Un, mk = R.salter <= 250 ? 10 : 8; R.Iy = Iy;
    s('AG arızasının OG\'ye yansıması', f(Iy) + ' A', f(R.ik2, 1) + ' kA × 0,4 / ' + fy(g.Un) + ' kV (AG barada 3 faz)', K.iec);
    s('Ana şalter ayarı', 'termik ' + f(I2) + ' A, manyetik ' + f(mk * R.salter) + ' A', mk + ' × In; AG çıkış buşonlarıyla seçicilik için üst ayar', K.tmk);
    if (g.koruma !== 'kesici' && R.ogSig) s('OG sigortası – ana şalter', 'AG arızasında ' + f(Iy / R.ogSig, 1) + ' × In', 'önce şalter açmalı (≈ 0,1 s): sigortanın ' + f(Iy) + ' A\'deki erime süresi bundan uzun olmalı; imalatçı eğrisiyle gösterilir', K.sigorta, 'varsayım');
    if (R.huc && R.huc.some(function (q) { return q.kesici; })) {
      var iA = Math.ceil(1.2 * I1T), iB = Math.ceil(Math.max(1.3 * Iy, 12 * I1T) / 10) * 10, tms = 0.4 * (Math.pow(Iy / iA, 0.02) - 1) / 0.14, tN = g.tHata === 'uzun' ? 0.5 : Math.min(0.2, +g.tHata), iMin = 0.866 * R.ik1 * 1000; R.role = { I: iA, II: iB, tms: tms };
      s('Röle 51 (I>)', f(iA) + ' A, TMS ' + f(tms, 2), '1,2 × ' + f(I1T, 1) + ' A; IEC normal ters eğri, AG arızasında 0,4 s (şalter 0,1 s + 0,3 s seçicilik payı)', 'IEC 60255-151', 'varsayım');
      s('Röle 50 (I>>)', f(iB) + ' A, en çok 0,05 s', '1,3 × ' + f(Iy) + ' A (AG arızasında açmasın) ile 12 × In = ' + f(12 * I1T) + ' A (demeraj) değerlerinin büyüğü', 'IEC 60255-151', 'varsayım');
      s('Röle 51N / 50N', f(0.2 * (R.krAT || 50)) + ' A, ' + fy(tN) + ' s', 'akım trafosu primerinin 0,2 katı; süre topraklama hesabındaki açma süresiyle uyumlu', K.topr, 'varsayım');
      if (iB > 0.8 * iMin) kont('UYARI', 'Röle ayarı', 'I>> ' + f(iB) + ' A, OG\'deki en küçük faz arası arıza akımına (' + f(iMin) + ' A) çok yakın.');
    }
    } else if (hc.some(function (q) { return q.kesici; })) kont('UYARI', 'Röle koordinasyonu', 'Fider röle ayarları hesaplanmadı. Üst merkezin ve çıkış fiderlerinin ayarı dağıtım şirketinden alınıp koordinasyon hesabı eklenmeli.', K.usul + ' md. 5.2/8');
    // YG gerilim düşümü ve güç kaybı (Form-8)
    var f8 = []; [['hat1', 'hat1L'], ['hat2', 'hat2L']].forEach(function (q) { var h = bul(HAT, g[q[0]]); if (h && g[q[1]] > 0) f8.push([h[0] + ' (mevcut)', g[q[1]], h[1], h[2]]); });
    if (R.ogKesit) f8.push(['1x' + R.ogKesit + ' mm² ' + g.ogMalz + ' (yeni)', g.ogL / 1000, (g.ogMalz === 'Cu' ? 1000 / 56 : 1000 / 35) / R.ogKesit, 0.12]);
    if (f8.length) {
      bolum('YG gerilim düşümü ve güç kaybı (Form-8)'); var tU = 0, tP = 0, yz8 = function (x) { return x < 0.001 ? '< %0,001' : '%' + f(x, 3); };
      f8.forEach(function (q) { var rL = q[2] * q[1], xL = q[3] * q[1], dU = ST * (rL * g.cos + xL * Math.sqrt(1 - g.cos * g.cos)) / (g.Un * g.Un * 10), dP = 3 * I1T * I1T * rL / 1000; tU += dU; tP += dP; s(q[0], yz8(dU) + ', ' + f(dP, 3) + ' kW', fy(q[1]) + ' km, ' + f(ST * q[1], 1) + ' kVA·km; R = ' + f(q[2], 3) + ', X = ' + f(q[3], 2) + ' Ω/km', K.usul + ' Form-8'); });
      R.f8 = { u: tU, p: tP }; s('Toplam', yz8(tU) + ', güç kaybı ' + yz8(tP / (ST * g.cos) * 100), (dm || subs.length ? 'yalnız bu merkezin yükü;' : 'yalnız bu trafonun yükü;') + ' mevcut fiderin öteki yükleri dahil değil. Sınır %7', K.megep); if (tU > 7) kont('KRİTİK', 'YG gerilim düşümü', '%' + f(tU, 2) + ', sınır %7.', K.megep);
    }

    // 5. topraklama
    bolum('Topraklama');
    var Utp = UTP[g.tHata] || 75, U0 = 1.1 * g.Un * 1000 / Math.sqrt(3), birlesik = !dm && g.topTip === 'birlesik'; R.Utp = Utp;
    var sinirU = birlesik ? 2 * Utp : 4 * Utp, reMax = sinirU * g.rn / (U0 - sinirU); if (!(reMax > 0)) reMax = 99; R.reMax = reMax;
    var hedef = Math.min(birlesik ? 2 : 4, reMax); R.hedef = hedef;
    var tipD = g.topCizim === 'tip'; R.nkHesap = cubukSay(g, hedef); var nk = Math.round(g.nKoruma) || (g.reOlcum > 0 ? 0 : tipD ? (g.tip === 'kosk' ? 4 : 3) : R.nkHesap); R.nkOto = !Math.round(g.nKoruma);
    var tk = toprak(g.rho, g.cubukL, g.cubukCap / 1000, g.aralik, nk || 80), RE = g.reOlcum > 0 ? g.reOlcum : tk.R; R.RE = RE; R.nk = nk || (g.reOlcum > 0 ? 0 : 80); R.tk = tk;
    if (!g.reOlcum) s('Tek çubuk direnci', f(tk.R1, 1) + ' Ω', 'ρ = ' + f(g.rho) + ' Ω·m, L = ' + fy(g.cubukL) + ' m, ' + (g.kazikL ? 'L 65x65x7 köşebent, eşdeğer çap 0,84 × 65 = ' : 'd = ') + fy(g.cubukCap) + ' mm', 'RE = ρ/(2πL)·ln(4L/d), ' + K.itu);
    s((birlesik ? 'Birleşik topraklama' : 'Koruma topraklaması') + ' direnci', f(RE, 2) + ' Ω', g.reOlcum > 0 ? 'ölçülen değer' : R.nk + ' çubuk + ' + f(tk.serit) + ' m şerit, ' + fy(g.aralik) + ' m arayla düz sıra', g.reOlcum > 0 ? '' : K.ieee);
    var IE = U0 / (g.rn + RE), UE = IE * RE; R.IE = IE; R.UE = UE;
    s('OG toprak hatası akımı', f(IE) + ' A', '1,1 × ' + fy(g.Un) + ' kV / (√3 × (' + fy(g.rn) + ' + ' + f(RE, 2) + '))', K.itu, g.Un === 34.5 ? 'hesap' : 'varsayım');
    s('Topraklama gerilimi UE', f(UE) + ' V', f(IE) + ' A × ' + f(RE, 2) + ' Ω');
    s('İzin verilen dokunma gerilimi UTp', f(Utp) + ' V', g.tHata === 'uzun' ? 'uzun süreli hata' : 'hata ' + fy(+g.tHata) + ' s içinde kesilirse', K.topr + ' Şekil-6' + (g.tHata === 'uzun' ? '' : '; sayı ' + K.itu), 'kaynak');
    if (g.Un !== 34.5) kont('UYARI', 'OG nötr direnci', fy(g.Un) + ' kV şebekede nötrün nasıl topraklandığı bölgeye göre değişir. ' + fy(g.rn) + ' Ω değerini dağıtım şirketinden doğrulayın.', K.itu);
    if (birlesik) {
      if (UE <= 2 * Utp) kont('UYGUN', 'Birleşik topraklama', 'UE = ' + f(UE) + ' V ≤ 2 × UTp = ' + f(2 * Utp) + ' V. Bu sınır, AG şebekede PEN birden çok noktada topraklıysa geçerlidir; tek noktadaysa sınır ' + f(Utp) + ' V olur.', K.itu);
      else kont('KRİTİK', 'Birleşik topraklama', 'UE = ' + f(UE) + ' V, 2 × UTp = ' + f(2 * Utp) + ' V sınırını aşıyor. Koruma ve işletme topraklamasını ayırın ya da direnci ' + f(reMax, 2) + ' Ω altına indirin.', K.itu);
    } else {
      R.mOnlem = UE > 2 * Utp;
      if (UE <= 2 * Utp) kont('UYGUN', 'Koruma topraklaması', 'UE = ' + f(UE) + ' V ≤ 2 × UTp = ' + f(2 * Utp) + ' V. Ek önlem gerekmez.', K.topr);
      else if (UE <= 4 * Utp + 0.5) kont('UYARI', 'Koruma topraklaması', 'UE = ' + f(UE) + ' V; 2 × UTp (' + f(2 * Utp) + ' V) ile 4 × UTp (' + f(4 * Utp) + ' V) arasında. M ek önlemleri gerekir: potansiyel düzenleme halkası topraklama planına çizildi ve notlara yazıldı.', K.topr);
      else kont('KRİTİK', 'Koruma topraklaması', 'UE = ' + f(UE) + ' V, 4 × UTp = ' + f(4 * Utp) + ' V sınırını aşıyor. Direnç ' + f(reMax, 2) + ' Ω altına inmeli ya da dokunma gerilimi ölçüyle kanıtlanmalı.', K.topr);
      if (RE > 4) kont('UYARI', 'Koruma topraklaması direnci', f(RE, 2) + ' Ω; trafo merkezi ve direklerde önerilen değer 4 Ω altı.', K.itu);
      if (dm) { R.ni = 0; R.niHesap = 0; R.ti = null; R.RB = 0; kont('BİLGİ', 'Topraklama', 'Merkezde trafo yok; işletme topraklaması istenmez, yalnız koruma topraklaması yapılır.', K.topr); } else {
      R.niHesap = cubukSay(g, 2); var ni = Math.round(g.nIsletme) || (g.rbOlcum > 0 ? 0 : tipD ? 3 : R.niHesap), ti = toprak(g.rho, g.cubukL, g.cubukCap / 1000, g.aralik, ni || 80); R.ni = ni || (g.rbOlcum > 0 ? 0 : 80); R.ti = ti; R.RB = g.rbOlcum > 0 ? g.rbOlcum : ti.R;
      s('İşletme topraklaması direnci', f(R.RB, 2) + ' Ω', g.rbOlcum > 0 ? 'ölçülen değer' : R.ni + ' çubuk + ' + f(ti.serit) + ' m şerit', 'önerilen 2 Ω altı, ' + K.itu);
      kont(R.RB <= 2 ? 'UYGUN' : 'UYARI', 'İşletme topraklaması', f(R.RB, 2) + ' Ω, önerilen değer 2 Ω altı.', K.itu);
      s('İki topraklama arası', 'en az 20 m', '50 kV altı tesisler', K.topr, 'kaynak');
      kont('BİLGİ', 'Topraklamaların ayrılması', 'Koruma ve işletme topraklayıcıları arasında en az 20 m bırakın; işletme topraklaması yalıtkan kabloyla götürülür.', K.topr);
      }
    }
    if (tipD && !g.reOlcum) kont('UYARI', 'Kazık sayısı', 'Onaylı projelerdeki tip düzen çizildi: ' + R.nk + ' koruma' + (birlesik || dm ? '' : ', ' + R.ni + ' işletme') + ' kazığı. ρ = ' + f(g.rho) + ' Ω·m için hesap ' + (R.nkHesap || '80\'den fazla') + (birlesik || dm ? '' : ' ve ' + (R.niHesap || '80\'den fazla')) + ' kazık istiyor. Paftaya "sınır değer sağlanana kadar kazık eklenir" notu yazılır; ölçüm sonucu olmadan işletmeye alınmaz.', K.topr);
    if (Math.max(R.nk || 0, R.ni || 0) > 20) kont('UYARI', 'Çubuk sayısı', 'Bu özdirençte çubuk sayısı yüksek çıkıyor (' + Math.max(R.nk || 0, R.ni || 0) + '). Daha uzun çubuk ya da göz (ağ) topraklayıcı düşünün.');
    if (g.kazikL && !g.reOlcum) kont('BİLGİ', 'Topraklama kazığı', 'TEDAŞ kazığı L 65x65x7 mm galvanizli köşebenttir. Boy 2 m, gömme derinliği en az 50 cm, direğe uzaklık 4 m T-15 trafo direği çizimindendir. 0,84 eşdeğer çap katsayısı yaygın yaklaşımdır.', K.kazik);
    var tS = g.tHata === 'uzun' ? 5 : +g.tHata, sCu = IE * Math.sqrt(tS) / 159, sFe = IE * Math.sqrt(tS) / 58;
    s('Topraklama iletkeni en küçük kesiti', f(Math.max(16, Math.ceil(sCu))) + ' mm² bakır / ' + f(Math.max(50, Math.ceil(sFe))) + ' mm² çelik', 'S = I·√t / k; mekanik alt sınır 16 / 50 mm². TEDAŞ örgülü çelik iletkeni 95 mm²', K.topr + ' Madde 5, Çizelge-7', 'kaynak');

    if (g.tip === 'kosk') {
      var dk = g.notr === 'direkt';
      s('OG hücre ve kablo ekranları – PDB', 'en az ' + (dk ? 95 : 35) + ' mm² bakır', dk ? 'OG nötrü doğrudan topraklı' : 'OG nötrü dirençle topraklı', K.kompakt + ' EK-2', 'kaynak');
      s((dm ? 'Hücreler – PDB arası' : 'Trafo – AG pano – PDB arası'), 'en az ' + (S > 1000 ? 200 : 120) + ' mm² bakır', S > 1000 ? '1600 kVA\'ya kadar merkez' : '1000 kVA\'ya kadar merkez', K.kompakt + ' EK-2', 'kaynak');
      s('Potansiyel dengeleme barası (PDB)', 'en az ' + (S > 1000 ? 200 : 125) + ' mm² kaplı bakır', 'kapı, panjur, tel fens, ray ve donatı en az 35 mm² ile', K.kompakt + ' EK-2', 'kaynak');
    }
    if (!dm && S <= 100) kont('BİLGİ', 'Bağlantı grubu', 'Trafo şartnamesi 100 kVA\'ya kadar Yzn11 yazıyor; 2016/1 malzeme kod listesinde (Form-13) ise bütün güçler Dyn11. Güncel şartname esas alındı.', K.trafo);
    // çok trafolu merkez: öteki trafoların bölümleri ve yalnız o trafoya ait uyarılar
    subs.forEach(function (q) {
      var on = 'TR-' + q.trNo + ': '; q.bolum.forEach(function (b) { var L = b.ad === 'OG tarafı' ? b.s.filter(function (x) { return /^OG (sigortası|kesicisi)$/.test(x.ad); }) : /^(Trafo seçimi|Anma akımları|AG tarafı|Koruma ve seçicilik)$/.test(b.ad) ? b.s.filter(function (x) { return !/^Röle/.test(x.ad); }) : []; if (L.length) R.bolum.push({ ad: on + b.ad, s: L, tr: q.trNo }); });
      q.kont.forEach(function (x) { if (/^(Trafo gücü|Şalter ayarı|Kesme kapasitesi|Trafo – pano bağlantısı|AG pano dayanımı|Yük uyumu|OG koruması)$/.test(x.ad)) R.kont.push(Object.assign({}, x, { ad: on + x.ad })); });
    });
    if (subs.length) kont('BİLGİ', 'Çok trafolu merkez', 'Trafoların AG tarafı ayrıdır, paralel çalıştırılmaz. AG baraları arasında kuplaj istenirse kilitleme projesi ayrıca hazırlanır.');
    R.malzeme = malzeme(R); R.primer = primer(R); R.dosya = dosya(R);
    R.varsayim = R.bolum.reduce(function (a, b) { return a.concat(b.s.filter(function (q) { return q.durum === 'varsayım'; }).map(function (q) { return q.ad; })); }, []);
    return R;
  }

  function hucSay(R) { var o = []; (R.huc || []).forEach(function (q) { if (!q.kod) return; var ad = q.adT + (q.tip === 'kk' ? ' (trafo koruma)' : ''), v = o.filter(function (x) { return x.ad === ad; })[0]; if (v) v.n++; else o.push({ kod: q.kod, tip: q.tip, ad: ad, kesici: q.kesici, n: 1 }); }); return o; }
  // Form-13 kodlarıyla primer malzeme listesi (36 kV dışında küçük harf kullanılır)
  function primer(R) {
    var g = R.g, M = [], kv = fy(R.Um) + ' kV', dir = g.tip === 'direk', kk = function (q) { return R.Um === 36 ? q : q.toLowerCase(); }, e = function (kod, ad, oz, mk) { M.push([kk(kod), ad, oz, mk]); };
    var H = { 50: 'A', 100: 'B', 160: 'C', 250: 'D', 400: 'E', 630: 'F', 800: 'G', 1000: 'H', 1250: 'I', 1600: 'J' }, HK = { 250: 'A', 400: 'B', 630: 'C', 1000: 'D', 1250: 'E', 1600: 'F' };
    var SK = { '6.3': 'B', 10: 'C', 16: 'D', 20: 'E', 25: 'F', 31.5: 'G', 40: 'H', 50: 'I', 63: 'J', 80: 'K', 100: 'L' };
    var bk = R.ogKesit ? '1x' + R.ogKesit + '/' + R.siper : '';
    var mrk = g.bagTip === 'merkez', n2A = (dir ? 3 : 0) + (mrk ? 0 : 3), n2B = (dir ? 0 : 3) + (mrk ? 3 : 0); if (bk) { if (n2A) e('2A', 'Büzüşmeli tip harici kablo başlığı', kv + ', ' + bk + ' mm²', n2A); if (n2B) e('2B', 'Büzüşmeli tip dahili kablo başlığı', kv + ', ' + bk + ' mm²', n2B); }
    if (!dir) { var ck = R.huc.filter(function (q) { return q.kablo && !q.giris; }).length; if (ck) e('2B', 'Dahili kablo başlığı (çıkış fideri)', kv + ', ' + (g.cikBilgi || 'kesiti çıkış kablosuna göre'), 3 * ck); }
    if (!dir) trafolar(R).forEach(function (q) { e('2C', 'Trafo ve koruma hücresi kablo başlığı (geçmeli)', kv + ', 1x' + (q.ogSig ? 50 : 95) + '/16 mm²', R.trH >= 0 ? 6 : 3); });
    if (dir) e('4E', 'Harici tip sigortalı ayırıcı', kv + ', 630 A, ' + (R.ik1 > 16 ? 25 : 16) + ' kA', 1);
    if (dir || g.bagTip !== 'merkez') e('6B', 'Parafudr', R.paraf + ', metaloksit', 3);
    trafolar(R).forEach(function (q) { var ku = q.tTip === 'kuru tip', kod = ku ? (HK[q.S] ? '8C' + HK[q.S] : '8C') : (q.tTip === 'hermetik' ? '8A' : '8B') + H[q.S];
      e(kod, 'Dağıtım trafosu', (R.Um === 36 ? '33' : fy(g.Un)) + '/0,4 kV, ' + f(q.S) + ' kVA, ' + q.baglanti + ' (' + q.tTip + ')', 1); });
    var ol = !dir && !!R.olAT, gt = !dir && R.huc.some(function (q) { return q.gt; }), nK = dir ? 0 : R.huc.filter(function (q) { return q.kesici; }).length; if (gt) e(R.Um === 36 ? '9A' : '9a', 'Gerilim trafosu (ölçü)', fy(g.Un) + '/√3 : 0,1/√3 kV, 0,5, 10 VA', 3); if (ol) e('3P', 'Akım trafosu (enerji ölçümü)', kv + ', ' + R.olAT + '/5 A, 0,5S, FS 5, 10 VA', 3); if (nK) e('3' + { 50: 'A', 100: 'B', 200: 'C', 300: 'D', 400: 'E', 500: 'F' }[R.krAT], 'Akım trafosu (koruma)', kv + ', ' + R.krAT + '/5 A, 5P10, 15 VA', 3 * nK);
    trafolar(R).forEach(function (q) { var sk = SK[q.ogSig]; if (q.ogSig && (dir || R.trH >= 0)) e(sk ? '10' + sk : '10', 'OG sigorta patronu', kv + ', ' + fy(q.ogSig) + ' A' + (q.ogSigDurum === 'varsayım' ? ' (ön seçim)' : ''), 3); });
    if (!dir) { e('11A', 'Bakımsız akü-redresör grubu', 'BAR-24, 24 V', 1); if (g.yalitim === 'gaz') e('14A', R.dm ? 'Betonarme köşk (gaz yalıtımlı dağıtım merkezi)' : 'Betonarme trafo köşkü (gaz yalıtımlı)', kv + (R.dm ? '' : ', ' + trafolar(R).map(function (q) { return f(q.S); }).join(' + ') + ' kVA') + (g.koskTip ? ', ' + koskAd(g.koskTip, R.dm) : ''), 1); else e('15A', R.dm ? 'Beton köşk (dağıtım merkezi)' : 'Beton trafo köşkü', koskAd(g.koskTip || (R.dm || R.trs.length ? '2D' : '1'), R.dm) + (R.trs.length ? ' x ' + (1 + R.trs.length) : '') + ', ' + g.koskL + 'x' + g.koskW + 'x' + g.koskH + ' mm', 1); hucSay(R).forEach(function (q) { e(q.kod, q.ad, kv + (q.tip === 'gt' ? ', ' + fy(g.Un) + '/√3 : 0,1/√3 kV' : q.tip === 'sg' ? ', 200 A, 16 kA (sigorta: ' + trafolar(R).filter(function (v) { return v.ogSig; }).map(function (v) { return f(v.S); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ') + ' kVA için)' : ', 630 A, 16 kA' + (q.kesici ? ', röle 50/51, 50N/51N' : '')), q.n); }); }
    // kullanıcının Form-13 arşivinden ekledikleri
    (Array.isArray(g.ekP) ? g.ekP : []).forEach(function (q) { var F = F13.kod[q.kod]; if (F) M.push([kk(q.kod), F[1], q.oz != null && q.oz !== '' ? String(q.oz) : F[2], num(q.adet) || F[3], 1]); });
    M = M.reduce(function (a, q) { var v = !q[4] && a.filter(function (x) { return !x[4] && x[0] === q[0] && x[1] === q[1] && x[2] === q[2]; })[0]; if (v) v[3] += q[3]; else a.push(q); return a; }, []);
    return M.map(function (q, i) { return [q, i]; }).sort(function (a, b) { var x = F13.anahtar(a[0][0]), y = F13.anahtar(b[0][0]); return x < y ? -1 : x > y ? 1 : a[1] - b[1]; }).map(function (q) { return q[0]; });
  }
  // md. 5.4: 3. şahıs tüketim tesisi proje dosyası. durum: 'hazir' programda, 'kismi' bir bölümü programda, 'siz' projeci ekler, 'yok' bu tesiste istenmez
  function dosya(R) {
    var g = R.g, dir = g.tip === 'direk', D = [], e = function (no, ad, d, not) { D.push({ no: no, ad: ad, durum: d, not: not || '' }); };
    e(1, 'Tesis bilgi formu (Form-4.d)', 'kismi', 'taslağı hesap raporunun başında; müsaade tarih ve sayısı ile mevcut tesis bilgilerini ekleyin');
    e(2, 'Yetki yazısı ve ekleri', 'siz'); e(3, 'Enerji müsaade yazısı ya da bağlantı anlaşması', 'siz', 'proje buna uygun hazırlanır');
    e(4, 'Keşif özeti', 'kismi', 'Keşif ve teklif bölümünden; fiyat listenizi (Excel) yükleyin');
    e(5, 'Trafo gücü hesabı', R.dm ? 'yok' : g.talepKW > 0 ? 'hazir' : 'siz', R.dm || g.talepKW > 0 ? '' : 'talep gücünü yazın'); e(6, 'Kompanzasyon hesabı', R.dm ? 'yok' : 'hazir', R.dm ? '' : 'etiket gücü üzerinden, kademeler dahil');
    e(7, 'Kısa devre hesabı', 'kismi', 'TM\'den itibaren hazır; SEDAŞ\'ın merkez ve hat bilgisini girin'); e(8, 'Seçicilik (selektivite) hesabı', R.dm ? 'siz' : 'kismi', R.dm ? 'röle koordinasyonu; dağıtım şirketinin fider ayarlarıyla hazırlanır' : 'ön ayarlar hazır; SEDAŞ üst fider ayarı ve imalatçı eğrileri eklenecek');
    e(9, 'YG/AG kablo hesapları', 'kismi', R.dm ? 'OG kablosu hazır; fider çıkışlarını ekleyin' : 'trafo – pano' + (R.ogKesit ? ' ve OG kablosu' : '') + ' ve pano çıkışları hazır; toprak 1 K·m/W, 20 °C alındı, farklıysa düzeltin'); e(10, 'Topraklama hesabı', 'hazir');
    e(12, 'Havalandırma hesabı', dir ? 'yok' : 'yok', dir ? '' : 'yalnız tip dışı binada'); e(13, 'Aydınlatma ve acil aydınlatma hesabı', 'yok', dir ? '' : 'yalnız tip dışı binada');
    e(14, 'Uygunluk belgesi', 'yok', 'yalnız tip dışı köşk ya da panoda'); e(15, 'Genel yerleşim planı', 'siz', '1/1000 ya da 1/2000, imar planı veya kadastro üstüne');
    e(16, 'YG/AG tek hat şeması', 'hazir', 'enerjinin alındığı noktanın adını ve hat uzunluklarını ekleyin'); e(17, 'Primer malzeme listesi (Form-13 kodlu)', 'hazir');
    e(18, 'YG/AG güç dağıtım vaziyet planı', 'kismi', 'parsel dosyasını yükleyin, yerleri işaretleyin'); e(20, 'Topraklama planı', 'hazir'); e(21, 'Hücre ve trafo montaj planı', 'hazir', 'ölçüler temsilî; imalatçı ölçüsüyle kesinleşir');
    e(22, 'Mevcut tesisin onaylı tek hat şemaları', 'siz', 'mevcut tesis varsa'); e(23, 'Kablo kanal planı ve kanal detayı', 'hazir', 'kesitler hazır; güzergâh vaziyet planında');
    return D;
  }

  function islK(R) { return R.S >= 1000 ? 185 : R.S >= 630 ? 95 : 50; }
  function malzeme(R) {
    var pfv = R.g.tip === 'direk' || R.g.bagTip !== 'merkez', g = R.g, M = [], e = function (ad, oz, mk, br) { M.push([ad, oz, mk, br]); }, dir = g.tip === 'direk';
    var TRL = trafolar(R); TRL.forEach(function (q) { e('Dağıtım trafosu', (R.Um === 36 ? '33' : fy(g.Un)) + '/0,4 kV, ' + f(q.S) + ' kVA, ' + q.baglanti + ', ' + q.tTip, 1, 'ad'); });
    if (dir) { e('Trafo direği ve platformu', 'tipi mekanik hesapla belirlenir', 1, 'tk'); e('Sigortalı, toprak bıçaklı ayırıcı', fy(R.Um) + ' kV, 630 A, ' + (R.ik1 > 16 ? 25 : 16) + ' kA, harici', 1, 'ad'); }
    else { e(R.dm ? 'Beton köşk (dağıtım merkezi)' : 'Beton köşk (kompakt merkez)', R.dm ? koskAd(g.koskTip || '2D', true) : TRL.map(function (q) { return f(q.S); }).join(' + ') + ' kVA trafoya uygun', 1, 'ad'); hucSay(R).forEach(function (q) { e('OG hücresi: ' + q.ad.replace(/ hücresi/, '').toLocaleLowerCase('tr'), q.kod + ', ' + fy(R.Um) + ' kV, 16 kA', q.n, 'ad'); }); if (R.olAT) e('Ölçü akım trafosu', R.olAT + '/5 A, 0,5S, FS 5', 3, 'ad'); if (R.huc.some(function (q) { return q.gt; })) { e('Ölçü gerilim trafosu', fy(g.Un) + '/√3 : 0,1/√3 kV, 0,5', 3, 'ad'); } if (R.krAT) e('Koruma akım trafosu', R.krAT + '/5 A, 5P10', 3 * R.huc.filter(function (q) { return q.kesici; }).length, 'ad'); }
    var nk2 = dir ? 0 : R.huc.filter(function (q) { return q.kesici; }).length; TRL.forEach(function (q) { if (q.ogSig && (dir || R.trH >= 0)) e('OG sigorta patronu', fy(R.Um) + ' kV, ' + fy(q.ogSig) + ' A', 3, 'ad'); }); if (nk2) e('OG kesicisi ve koruma rölesi (hücre içinde)', fy(R.Um) + ' kV, 630 A, 16 kA', nk2, 'tk'); else if (!R.ogSig) e('OG kesicisi ve koruma rölesi', fy(R.Um) + ' kV' + (R.kesici ? ', ' + R.kesici : ''), 1, 'tk'); if (pfv) e('OG parafudr', R.paraf + ', metaloksit', 3, 'ad'); if (!dir && !R.dm) e('Hücre – trafo kablosu', '1x' + (R.ogSig ? 50 : 95) + ' mm² Cu XLPE, ' + fy(R.Um) + ' kV', 0, 'boyu yerleşime göre');
    if (R.ogKesit) { e('OG kablosu', '1x' + R.ogKesit + '/' + R.siper + ' mm² XLPE ' + g.ogMalz + ', ' + fy(R.Um) + ' kV', Math.ceil(3 * g.ogL), 'm'); e('OG kablo başlığı', fy(R.Um) + ' kV, 1x' + R.ogKesit + ' mm²', 6, 'ad'); }
    TRL.forEach(function (R) { var g = R.g;
    e('AG dağıtım panosu', f(R.S) + ' kVA, ' + R.panoTip, 1, 'ad'); e('Termik manyetik şalter (ana)', '3x' + f(R.salter) + ' A, ' + R.icu + ' kA', 1, 'ad'); e('Akım trafosu', R.pano[3] + ' A, 0,5S', 3, 'ad');
    if (R.cikis) R.cikis.forEach(function (q) { e('Sigortalı yük ayırıcısı (çıkış)', q[0] + ' A, dikey tip', q[1], 'ad'); }); else e('Sigortalı yük ayırıcısı (çıkış)', 'yüke göre', g.cikis, 'ad'); e('Sabit kondansatör', fy(R.sabit) + ' kVAr, 400 V', 1, 'ad'); e('AG parafudr', 'Tip 1+2, 3 faz + nötr', 1, 'tk');
    if (R.kosk) e('Trafo – pano kablosu', '1x' + R.kosk[1] + ' mm² Cu N2XH, 0,6/1 kV', Math.ceil(R.kosk[2] * 4 * g.agL), 'm');
    if (R.kablo) e('Trafo – pano kablosu', '3x' + R.kablo.S + '+' + R.kablo.N + ' mm² NYY', Math.ceil(R.kablo.n * g.agL), 'm');
    });
    var nt = (R.nk || 0) + (R.ni || 0), se = (R.nk ? R.tk.serit : 0) + (R.ni ? R.ti.serit : 0);
    if (nt) { e('Topraklama kazığı', (g.kazikL ? 'L 65x65x7 mm' : 'Ø' + fy(g.cubukCap) + ' mm') + ', ' + fy(g.cubukL) + ' m, galvanizli', nt, 'ad'); e('Topraklama şeridi', '30x3,5 mm galvanizli çelik', Math.ceil(se), 'm'); var ek = Math.max(0, (R.nkHesap || 0) - (R.nk || 0)) + (g.topTip === 'birlesik' ? 0 : Math.max(0, (R.niHesap || 0) - (R.ni || 0))); if (g.topCizim === 'tip' && !g.reOlcum && ek) e('Ek topraklama kazığı (ölçüm tutmazsa)', 'hesaba göre en çok', ek, 'ad'); }
    if (!R.dm && g.topTip !== 'birlesik') e('İşletme topraklaması kablosu', '1x' + islK(R) + ' mm² NYY', 20, 'm');
    e('Tehlike levhası', '', 1, 'ad');
    return M.reduce(function (a, q) { var v = a.filter(function (x) { return x[0] === q[0] && x[1] === q[1] && x[3] === q[3]; })[0]; if (v) v[2] += q[2]; else a.push(q); return a; }, []);
  }

  // ---------------------------------------------------------------- tek hat şeması (sema.js öğe biçimi, mm)
  function sema(R, bas) {
    if (!R || R.eksik) return [];
    var E = [], g = R.g, H = 'SEMA_HAT', SY = 'SEMA_SEMBOL', KO = 'SEMA_KORUMA', TP = 'SEMA_TOPRAK', Y = 'SEMA_YAZI';
    var L = function (k, a, b, c, d, o) { E.push(Object.assign({ t: 'L', k: k, x1: a, y1: b, x2: c, y2: d }, o || {})); }, C = function (k, x, y, r, dolu) { E.push({ t: 'C', k: k, x: x, y: y, r: r, f: !!dolu }); };
    var T = function (x, y, h, s, o) { var q = Object.assign({ t: 'T', k: Y, x: x, y: y, h: h, s: s }, o || {}); if (q.al === 'c') q.x = q.cx - s.length * h * 0.29; E.push(q); }, B = function (k, x, y, w, h) { E.push({ t: 'R', k: k, x: x, y: y, w: w, h: h }); };
    var topr = function (x, y, ad, alt) { L(TP, x - 3, y, x + 3, y); L(TP, x - 2, y - 1, x + 2, y - 1); L(TP, x - 1, y - 2, x + 1, y - 2); if (ad) T(x, y - 5.5, 1.9, ad, { al: 'c', cx: x, b: 1 }); (alt || []).forEach(function (q, i) { T(x, y - 8.6 - 2.9 * i, 1.7, q, { al: 'c', cx: x }); }); };
    var yaz = function (y, a, b, c) { T(12, y, 2.3, a, { b: 1 }); if (b) T(12, y - 3.6, 1.9, b); if (c) T(12, y - 6.8, 1.9, c); };
    var sig = function (x, y, og) { B(KO, x - 1.5, y - 7, 3, 7); L(KO, x, y, x, y - 7); if (og) [2, 3.5, 5].forEach(function (d) { L(KO, x - 3, y - d, x + 3, y - d); }); };
    var yuk = function (x, y) { C(SY, x, y - 0.9, 0.9); L(SY, x - 1.4, y, x + 1.4, y); L(SY, x, y - 8, x - 4, y - 1.6); C(SY, x, y - 8, 0.4, true); };
    var paraf = function (x, y, ad, alt) { B(KO, x - 1.8, y - 8, 3.6, 8); L(KO, x, y, x, y - 4.6); E.push({ t: 'F', k: KO, p: [[x - 1, y - 4], [x + 1, y - 4], [x, y - 6]] }); L(TP, x, y - 8, x, y - 11); topr(x, y - 11); T(x - 5, y - 3.4, 2, ad, { al: 'c', cx: x - 17, b: 1 }); if (alt) T(x - 5, y - 6.6, 1.7, alt, { al: 'c', cx: x - 17 }); };
    var bicak = function (x, y, k) { C(k, x, y, 0.6, true); C(k, x, y - 8, 0.6, true); L(k, x, y - 8, x - 4, y - 1); };
    // OG hat
    if (bas) T(-52, 14, 3.4, bas, { b: 1 });
    T(-52, 8.6, 2.3, (g.tip === 'direk' ? 'Direk tipi' : 'Beton köşk') + ' trafo merkezi tek hat şeması, ' + f(R.S) + ' kVA');
    L(H, -14, 0, 14, 0, { lw: 0.45 }); T(16, -0.8, 2.3, fy(g.Un) + ' kV, 50 Hz OG şebekesi', { b: 1 });
    [-1.6, 0, 1.6].forEach(function (d) { L(H, d - 1, -3.4, d + 1, -1.8); });
    L(H, 0, 0, 0, -12); C(H, 0, -9, 0.6, true); L(H, 0, -9, -22, -9); L(H, -22, -9, -22, -12); paraf(-22, -12, 'OG parafudr', '3 x Ur ' + fy(PARAF[R.Um][g.notr === 'direkt' ? 0 : 2]) + ' kV, 10 kA');
    var y = -12;
    if (R.ogKesit) { L(H, 0, y, 0, y - 12, { d: 1 }); yaz(y - 4, 'OG kablosu', '3x(1x' + R.ogKesit + '/' + R.siper + ') mm² XLPE ' + g.ogMalz + ', ' + f(g.ogL) + ' m'); y -= 12; }
    if (g.tip !== 'direk') { yuk(0, y); yaz(y - 3, 'Giriş hücresi', 'yük ayırıcısı ' + fy(R.Um) + ' kV, 630 A'); y -= 8; L(H, 0, y, 0, y - 6); y -= 6; L(H, -8, y, 8, y, { lw: 0.45 }); L(H, 0, y, 0, y - 5); y -= 5; }
    if (g.tip !== 'direk' && R.ogSig) yuk(0, y); else bicak(0, y, SY); yaz(y - 2, g.tip === 'direk' ? 'Ayırıcı (toprak bıçaklı)' : 'Trafo koruma hücresi', g.tip === 'direk' ? fy(R.Um) + ' kV, 630 A, ' + (R.ik1 > 16 ? 25 : 16) + ' kA' : (R.ogSig ? 'sigortalı yük ayırıcısı ' : 'kesicili hücre ') + fy(R.Um) + ' kV');
    y -= 8; L(H, 0, y, 0, y - 4); y -= 4; if (!R.ogSig) { B(KO, -2.5, y - 6, 5, 5); L(KO, -2.5, y - 6, 2.5, y - 1); L(KO, -2.5, y - 1, 2.5, y - 6); L(H, 0, y, 0, y - 1); L(H, 0, y - 6, 0, y - 7); yaz(y - 3, 'OG kesicisi' + (R.kesici ? ' ' + R.kesici : ''), 'koruma rölesi 50/51, 50N/51N'); } else sig(0, y, true); if (R.ogSig) yaz(y - 3, 'OG sigortası', '3 x ' + fy(R.ogSig) + ' A, ' + fy(R.Um) + ' kV' + (R.ogSigDurum === 'varsayım' ? ' (ön seçim)' : '')); y -= 7; L(H, 0, y, 0, y - 6); y -= 6;
    // trafo
    C(SY, 0, y - 6, 6); C(SY, 0, y - 14, 6); L(SY, -2, y - 6.4, 2, y - 6.4); L(SY, -2, y - 6.4, 0, y - 3); L(SY, 2, y - 6.4, 0, y - 3); L(SY, 0, y - 14.8, 0, y - 17); L(SY, 0, y - 14.8, -1.9, y - 13.4); L(SY, 0, y - 14.8, 1.9, y - 13.4); yaz(y - 5, 'Trafo ' + f(R.S) + ' kVA', fy(g.Un) + '/0,4 kV, ' + R.baglanti + (R.tTip === 'hermetik' ? '' : ', ' + R.tTip) + ', uk = %' + fy(R.uk), 'OG ' + f(R.I1, 2) + ' A, AG ' + f(R.I2, 1) + ' A');
    L(TP, -6, y - 6, -30, y - 6); L(TP, -30, y - 6, -30, y - 10); T(-29, y - 4.6, 1.7, 'gövde');
    if (g.topTip === 'birlesik') { L(TP, -6, y - 14, -14, y - 14); L(TP, -14, y - 14, -14, y - 6); C(TP, -14, y - 6, 0.6, true); T(-13, y - 12.6, 1.7, 'nötr'); topr(-30, y - 10, 'Birleşik topraklama', ['RE = ' + f(R.RE, 2) + ' Ω']); }
    else { topr(-30, y - 10, 'Koruma topraklaması', ['RE = ' + f(R.RE, 2) + ' Ω']); L(TP, -6, y - 14, -12, y - 14); L(TP, -12, y - 14, -12, y - 26); L(TP, -12, y - 26, -26, y - 26); L(TP, -26, y - 26, -26, y - 29); T(-11.2, y - 17.4, 1.7, 'nötr'); topr(-26, y - 29, 'İşletme topraklaması', ['RB = ' + f(R.RB, 2) + ' Ω', 'korumadan en az 20 m']); }
    y -= 20; L(H, 0, y, 0, y - 23); yaz(y - 9, 'Trafo – pano bağlantısı', R.kabloYazi ? R.kabloYazi + ', ' + f(g.agL) + ' m' : 'bara ya da tek damarlı kablo (ayrıca hesap)'); y -= 23;
    // pano
    var ust0 = y - 2, n = g.cikis, sl = Math.max(64, (n + 2) * 16), x0 = -52, w = Math.max(sl + 8, 122);
    T(x0 + 3, ust0 - 5, 2.4, 'AG dağıtım panosu', { b: 1 }); T(x0 + 3, ust0 - 8.8, 1.9, f(R.S) + ' kVA, ' + R.panoTip); T(x0 + 3, ust0 - 12, 1.9, 'Ana bara ' + f(R.pano[1]) + ' A, ' + R.pano[4] + ' mm² Cu');
    L(H, 0, y, 0, y - 10); y -= 10; bicak(0, y, KO); L(KO, -1.2, y - 1.2, 1.2, y + 1.2); L(KO, -1.2, y + 1.2, 1.2, y - 1.2); yaz(y - 2, 'Ana şalter 3x' + f(R.salter) + ' A', 'termik manyetik, ' + R.icu + ' kA, ayar ≤ ' + f(R.I2) + ' A'); y -= 8; L(H, 0, y, 0, y - 16);
    C(SY, 0, y - 7, 2.2); L(SY, 2.2, y - 7, 8, y - 7); yaz(y - 6, 'Akım trafosu 3 x ' + R.pano[3] + ' A', 'sayaç ve ölçü aletleri'); y -= 16;
    var bx = x0 + 6; L(H, bx, y, bx + (n + 1) * 16 + 2 > 6 ? bx + (n + 1) * 16 + 2 : 6, y, { lw: 0.6 }); C(H, 0, y, 0.7, true);
    var cy = y;
    for (var i = 0; i < n; i++) { var cx = bx + 4 + i * 16; L(H, cx, cy, cx, cy - 5); sig(cx, cy - 5); L(H, cx, cy - 12, cx, cy - 24); L(H, cx, cy - 24, cx - 1.2, cy - 21.4); L(H, cx, cy - 24, cx + 1.2, cy - 21.4); T(cx + 1.6, cy - 18, 1.8, 'Ç' + (i + 1)); if (R.cikis) { var ia = 0, ka = i; while (ka >= R.cikis[ia][1]) ka -= R.cikis[ia++][1]; T(cx + 2.2, cy - 9.4, 1.7, R.cikis[ia][0] + ' A'); } }
    var kx = bx + 4 + n * 16; L(H, kx, cy, kx, cy - 5); sig(kx, cy - 5); L(H, kx, cy - 12, kx, cy - 16); L(SY, kx - 3, cy - 16, kx + 3, cy - 16, { lw: 0.35 }); L(SY, kx - 3, cy - 17.6, kx + 3, cy - 17.6, { lw: 0.35 }); T(kx - 6, cy - 21.4, 1.8, 'C ' + fy(R.sabit) + ' kVAr', { al: 'c', cx: kx });
    // AG parafudr: baranın sağ ucunda
    var px = kx + 14, bar = bx + (n + 1) * 16 + 2; if (px > bar) { L(H, bar - 0.01, y, px, y, { lw: 0.6 }); }
    L(H, px, cy, px, cy - 5); B(KO, px - 1.8, cy - 13, 3.6, 8); L(KO, px, cy - 5, px, cy - 9.6); E.push({ t: 'F', k: KO, p: [[px - 1, cy - 9], [px + 1, cy - 9], [px, cy - 11]] }); L(TP, px, cy - 13, px, cy - 15); topr(px, cy - 15); T(px, cy - 20.6, 1.8, 'AG parafudr', { al: 'c', cx: px });
    T(x0 + 3, cy + 3, 1.9, '400/231 V');
    w = Math.max(w, px + 12 - x0); E.push({ t: 'R', k: 'SEMA_CERCEVE', x: x0, y: cy - 27, w: w, h: ust0 - (cy - 27) });
    T(x0, cy - 32, 1.7, 'Ç: dikey sigortalı yük ayırıcılı çıkış' + (R.cikis ? '' : ' (akım yüke göre)') + '. Değerlerin kaynağı hesap raporundadır.');
    return E;
  }
  var api = { hesapla: hesapla, sema: sema, toprak: toprak, VARS: VARS, GUC: PANO.map(function (q) { return q[0]; }), HAT: HAT, HUC: HUC, HUCN: HUCN, KOSK: KOSK, koskAd: koskAd, trafolar: trafolar, islK: islK, hucreler: hucreler, UN: UM.map(function (q) { return q[0]; }), KAYNAK: K, num: num, fy: fy, sabitKvar: sabitKvar, kademe: kademe };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanOG = api;
})(typeof window !== 'undefined' ? window : this);
