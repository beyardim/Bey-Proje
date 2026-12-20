/* Tüelsan proje hesap motoru - Excel şablonu v35 formüllerinin JavaScript karşılığı.
   Saf fonksiyon: hesapla(proje) -> sonuç. Arayüzden bağımsız (node ile test edilir). */
(function (root) {
  'use strict';
  var AYAR = {
    kolonVars: 15, dosemeYontemi: 'C', duKolon: 1.5, U1: 220, U3: 380, cos: 0.9, monoSinir: 9000,
    konutDilim: 8000, konutK1: 0.6, konutK2: 0.4, karYeni: '30mA', karMevcut: '30mA', sayacAmper: '10 (80)',
    aboneKA: '10kA', anaKA: '25kA', anaKAR: '300mA', k: 56, kSicak: 48, minMono: 6, minTri: 6, minAl: 16,
    izKatsayi: 1, anaBesMesafe: 15, kabloKolon: 'Nya', kabloAna: 'NYY', cOtomat: 10, bOtomat: 5,
    direktSinir: 80, kombiSinir: 100, kombiAmper: '10 (100)', dengesizlik: 0.15, xKablo: 0.08, duKumulatif: 1.5, duMotor: 3,   // EİTY md. 57: bina bağlantı kutusu → tüketici, aydınlatma/priz %1,5, motor %3
   
    linyeVars: 15, panoKat: 'Zemin', katYuk: 3, kolonPay: 10, cosKullan: true,
    ik3: 0, trafoKVA: 0, uk: 0, pk: 0, skq: 500,
    sebekeTipi: 'TT', peKesit: 16, esKesit: 6
  };
  var SIGORTA = [16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250];
  var KOMPAKT = [63, 80, 100, 125, 160, 200, 250];
  var CT = [50, 75, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000];
  var KESIT = [6, 10, 16, 25, 35, 50, 70, 95, 120];
  var PE = [6, 10, 16, 16, 16, 25, 35, 50, 70];
  // Iz tablosu (Vatan Kablo; kolon havada, ana besleme toprakta): sütun 1..8
  var IZ = [
    [45, 43, 0, 0, 61, 59, 0, 0], [62, 59, 0, 0, 81, 79, 0, 0], [82, 79, 0, 0, 105, 102, 0, 0],
    [110, 106, 85, 82, 136, 133, 104, 102], [134, 129, 104, 100, 162, 159, 125, 123], [163, 157, 125, 119, 192, 188, 148, 144],
    [206, 199, 159, 152, 235, 232, 182, 179], [255, 246, 196, 186, 283, 280, 219, 215], [296, 285, 228, 216, 322, 318, 249, 245]];
  // Vatan Kablo ürün sayfaları (vatan.com.tr): [kesit, 2 damar havada, 2 damar toprakta, 3-4 damar havada, 3-4 damar toprakta, indirgenmiş nötr kesiti]
  // YVV (NYY) 0,6/1 kV TS IEC 60502-1 / VDE 0276-603, bakır; YAVV (NAYY) 0,6/1 kV, alüminyum. IZ tablosu bu değerlerle aynıdır.
  var VATAN_YVV = [[1.5, 20, 29, 20, 27, 0], [2.5, 27, 38, 25, 36, 0], [4, 36, 49, 34, 47, 0], [6, 45, 61, 43, 59, 0], [10, 62, 81, 59, 79, 6], [16, 82, 105, 79, 102, 10],
    [25, 110, 136, 106, 133, 16], [35, 134, 162, 129, 159, 16], [50, 163, 192, 157, 188, 25], [70, 206, 235, 199, 232, 35], [95, 255, 283, 246, 280, 50], [120, 296, 322, 285, 318, 70],
    [150, 339, 362, 326, 359, 70], [185, 390, 410, 374, 406, 95], [240, 464, 476, 445, 473, 120], [300, 534, 538, 511, 535, 150]];
  var VATAN_YAVV = [[25, 85, 104, 82, 102, 16], [35, 104, 125, 100, 123, 16], [50, 125, 148, 119, 144, 25], [70, 159, 182, 152, 179, 35], [95, 196, 219, 186, 215, 50], [120, 228, 249, 216, 245, 70],
    [150, 260, 280, 246, 275, 70], [185, 301, 318, 285, 313, 95], [240, 358, 370, 338, 364, 120], [300, 419, 422, 400, 419, 150]];
  var KABLO = { Nya: [1, 56, 'Cu'], NYM: [1, 56, 'Cu'], NYY: [1, 56, 'Cu'], N2XH: [1.2, 56, 'Cu'], NHXMH: [1.2, 56, 'Cu'],
    N2XY: [1.2, 56, 'Cu'], NAYY: [0.78, 35, 'Al'], NA2XY: [0.94, 35, 'Al'] };
  var KATLAR = ['Bodrum 2', 'Bodrum 1', 'Bodrum', 'Zemin'];
  for (var i = 1; i <= 20; i++) KATLAR.push(i + '. Kat');
  KATLAR.push('Çatı');
  var LINYE_SIG = [6, 10, 16, 20, 25, 32, 40, 50, 63], LINYE_KESIT = [1.5, 1.5, 2.5, 4, 4, 6, 10, 16, 16];
  var KA = [3, 4.5, 6, 10, 15, 25], KA10 = [30, 45, 60, 100, 150, 250];
  var ICU = [4.5, 6, 10, 15, 25, 36, 50, 70, 100];
  // Kesme kapasitesi (kA): elle girilmişse o; değilse kısa devre akımına göre standart kademe (varsayılandan küçük olmaz)
  // daire panosu linye otomatları (TS EN 60898-1): piyasada konut tipi 6 kA standart; daire panosundaki Ik bundan büyükse bir üst kademe.
  // Elle girilmişse (Proje > Şebeke ve kısa devre) o kullanılır.
  var MCB_KA = [3, 4.5, 6, 10, 15, 25];
  function linyeKA(o, A, ks) {
    var g = num(A.linyeKA); if (g > 0) return g;
    var ik = o.ik != null ? o.ik / 1000 : 0, taban = 6;
    for (var i = 0; i < MCB_KA.length; i++) if (MCB_KA[i] >= Math.max(ik, taban) - 1e-9) return MCB_KA[i];
    return 25;
  }
  function kesmeKA(girilen, varsayilan, ik, taban, sig) {
    if (girilen != null && String(girilen).trim() !== '') return { v: /kA/i.test(String(girilen)) ? String(girilen) : String(girilen).trim() + 'kA', oto: false };
    // sigorta büyüklüğüne göre kademe: 32 A ve altı 6 kA, 40 A 10 kA; o noktadaki kısa devre akımı daha büyükse ona göre yükselir
    var kur = sig > 0 && sig <= 32 ? 6 : (sig === 40 ? 10 : null);
    if (kur != null) { var i0 = ik > 0 ? sec(ICU, ik) : null, g0 = ik > 0 ? (i0 == null ? null : ICU[i0]) : 0; return { v: g0 == null ? '>100kA' : Math.max(kur, g0) + 'kA', oto: true, gerek: g0 || null }; }
    if (!(ik > 0)) return { v: varsayilan, oto: false };
    var i = sec(ICU, ik), g = i == null ? null : ICU[i], d = taban || kaSayi(varsayilan);   // hesap varsa taban: EİTY md. 52/d-viii asgari 10 kA
    return { v: g == null ? '>100kA' : Math.max(g, d) + 'kA', oto: true, gerek: g };
  }
  var TRAFO = [[50, 1100], [100, 1750], [160, 2350], [250, 3250], [400, 4600], [630, 6500], [800, 8400], [1000, 10500],
    [1250, 13500], [1600, 17000], [2000, 21000], [2500, 26500]];
  // Tür tablosu (Ayarlar CY:DF): anahtar, sorti sütunu, W/sorti, sabit güç, sigorta, eşik, eşikte sigorta, eğri
  var TUR = [
    ['Priz', 'PRİZ', 300, 0, 16, 0, 0, 'B'], ['Fırın', '', 0, 2000, 16, 0, 0, 'B'], ['Bulaşık', '', 0, 2500, 16, 0, 0, 'B'],
    ['Çamaşır', '', 0, 2500, 16, 0, 0, 'B'], ['Klima', '', 0, 0, 0, 0, 0, 'C'], ['Kompresör', '', 0, 0, 16, 0, 0, 'C'],
    ['Motor', '', 0, 0, 0, 0, 0, 'C'], ['Lift', '', 0, 0, 16, 0, 0, 'C'], ['Aydınlatma', '', 0, 0, 10, 0, 0, 'B'], ['Şarj', '', 0, 7400, 0, 0, 0, 'C'],
    ['Hidrofor', '', 0, 1000, 16, 0, 0, 'C']];   // hidrofor / su deposu pompası: en az 16 A (2,5 mm²), C eğrisi
  // Elektrikli araç şarj ünitesi: sigorta etiket akımından (230 V / 3x400 V): 3,7 kW 16 A · 7,4 kW 32 A · 11 kW 3x16 A · 22 kW 3x32 A
  var SARJ_SIG = [16, 20, 25, 32, 40, 50, 63];
  function sarjAkim(guc, rst) { return rst ? guc / (Math.sqrt(3) * 400) : guc / 230; }
  function motorMu(t) { return t >= 0 && ['Motor', 'Kompresör', 'Lift', 'Hidrofor'].indexOf(TUR[t][0]) >= 0; }
  function sarjMi(t) { return t >= 0 && TUR[t][0] === 'Şarj'; }
  var ACIKLAMALAR = ['Priz', 'Aydınlatma', 'Fırın', 'Bulaşık Makinesi', 'Lift', 'Buzdolabı Kompresörü', 'Çamaşır Makinesi', 'Klima', 'Kombi', 'Elektrikli Isıtıcı',
    'Ocak', 'Termosifon', 'Kurutma Makinesi', 'Motor', 'Kompresör', 'Şarj Ünitesi (EV)', 'Hidrofor'];
  var CINSLER = [['KONUT', 1, 0.9], ['TİCARETHANE', 1, 0.9], ['M.OTO', 1, 0.9], ['ORTAK ALAN', 1, 0.9], ['ASANSÖR', 0.55, 0.8],
    ['MEKANİK-YIL BOYU', 1, 0.8], ['MEKANİK-KIŞ', 1, 0.8], ['MEKANİK-YAZ', 1, 0.8], ['MUTFAK', 0.7, 0.9], ['DİĞER', 1, 0.9],
    ['EV ŞARJ', 1, 0.95]];
  var GN = [[1, 1], [3, 0.45], [6, 0.43], [11, 0.41], [16, 0.39], [21, 0.36], [26, 0.34], [31, 0.31], [36, 0.29], [41, 0.28],
    [46, 0.26], [51, 0.25], [56, 0.24]];   // 3–5: %45 … 56–61: %24 (çizelgedeki değerler; 61 üstünde son değer)

  // Excel'deki COUNTIF(aralık,"<"&değer)+1 yapısı: aralıkta değerden küçük olanların sayısı + 1 (1 tabanlı); taşarsa null
  function sec(liste, deger) {
    var n = 0;
    for (var i = 0; i < liste.length; i++) if (liste[i] < deger) n++;
    return n < liste.length ? n : null;   // 0 tabanlı indeks
  }
  function roundup(x) { return x >= 0 ? Math.ceil(x - 1e-9) : Math.floor(x); }
  function num(v) { var n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : 0; }
  function bos(v) { return v === undefined || v === null || String(v).trim() === ''; }
  function kaSayi(t) { var m = String(t || '').replace(',', '.').match(/[\d.]+/); return m ? parseFloat(m[0]) : 0; }
  function trLower(s) { return String(s || '').replace(/İ/g, 'i').replace(/I/g, 'ı').toLocaleLowerCase('tr'); }
  // İşyeri eş zamanlılığı (çizelge): aydınlatma bina cinsine göre kademeli, priz tüm yapılarda ilk 10 kVA %100 kalanı %50, asansör bina cinsine göre %100 / %85 / %55
  var BINA_CINSLERI = ['Diğer binalar', 'Büro', 'Otel / motel / tatil köyü', 'Hastane', 'Okul', 'Depo'];
  var AYD_KADEME = { 'Hastane': [[50000, 0.4], [null, 0.2]], 'Otel / motel / tatil köyü': [[20000, 0.5], [100000, 0.4], [null, 0.3]], 'Depo': [[12500, 1], [null, 0.5]] };
  var PRIZ_KADEME = [[10000, 1], [null, 0.5]];
  function kademe(w, t) {   // t: [[üst sınır (W) ya da null = kalan, katsayı], ...]
    var kalan = w, top = 0, onceki = 0;
    for (var i = 0; i < t.length && kalan > 0; i++) { var d = t[i][0] == null ? kalan : Math.min(kalan, t[i][0] - onceki); top += d * t[i][1]; kalan -= d; onceki = t[i][0]; }
    return top;
  }
  function asansorKat(A) { var b = A && A.binaCinsi; return b === 'Büro' || b === 'Otel / motel / tatil köyü' ? 1 : (b === 'Okul' || b === 'Hastane' ? 0.85 : 0.55); }
  function cinsKat(c, A) { var cb = cinsBilgi(c); return c === 'ASANSÖR' ? asansorKat(A) : (cb ? cb[1] : 1); }
  function isyeriTalep(hatlar, A) {
    var priz = 0, ayd = 0, dig = 0, bina = A && A.binaCinsi || 'Diğer binalar';
    hatlar.forEach(function (h) {
      if (!(h.guc > 0) || h.altPano) return;
      var ad = h.tur >= 0 ? TUR[h.tur][0] : '';
      if (ad === 'Priz') priz += h.guc; else if (ad === 'Aydınlatma') ayd += h.guc; else dig += h.guc;
    });
    var prizT = kademe(priz, PRIZ_KADEME), aydT = AYD_KADEME[bina] ? kademe(ayd, AYD_KADEME[bina]) : ayd;
    return { priz: priz, prizT: prizT, ayd: ayd, aydT: aydT, dig: dig, bina: bina, talep: prizT + aydT + dig };
  }
  function cinsBilgi(c) { for (var i = 0; i < CINSLER.length; i++) if (CINSLER[i][0] === c) return CINSLER[i]; return null; }

  // sigorta yazımı: "16", "3x16", "1x16", "3X16" → { A: 16, kutup: 3 }
  function sigCoz(v) {
    var m = String(v == null ? '' : v).replace(',', '.').match(/^\s*([1-4])\s*[xX×*]\s*(\d+(?:\.\d+)?)\s*A?\s*$/);
    return m ? { A: +m[2], kutup: +m[1] } : { A: num(v), kutup: 0 };
  }
  function turBul(aciklama) {
    var a = trLower(aciklama), son = -1;
    for (var i = 0; i < TUR.length; i++) if (a && a.indexOf(trLower(TUR[i][0])) >= 0) son = i;
    return son;
  }

  // ---------------------------------------------------------------- linye (hat) satırı
  function hatHesapla(h, A) {
    A = A || AYAR;
    var t = turBul(h.aciklama), tr = t >= 0 ? TUR[t] : null, isik = tr && tr[1] === 'IŞIK';
    var adetOto = tr && tr[3] > 0 && tr[2] === 0 ? 1 : null;
    var adet = !bos(h.adet) ? num(h.adet) : adetOto;
    var gucOto = tr ? tr[3] + tr[2] * num(adet) : null;
    if (tr && gucOto === 0) gucOto = null;
    var guc = !bos(h.guc) ? num(h.guc) : (gucOto || 0);
    var sigOto = tr ? (tr[5] > 0 && num(adet) >= tr[5] ? tr[6] : (tr[4] || null)) : null;
    if (sarjMi(t) && sigOto == null && guc > 0) { var Is = sarjAkim(guc, h.faz === 'RST'); sigOto = SARJ_SIG.filter(function (q) { return q >= Is * 0.99; })[0] || 63; }
    var sc = !bos(h.sigorta) ? sigCoz(h.sigorta) : null;
    var fazG = h.faz || (sc && sc.kutup === 3 ? 'RST' : '');   // 3x16 yazıldıysa ve faz seçilmediyse hat trifaze
    // güç girildiyse sigorta akımdan seçilir: I = P / (U·cosφ); motor yüklerinde (C eğrisi) cosφ 0,8. Hat türünün varsayılan sigortasından küçük olamaz
    // (priz, fırın, bulaşık, çamaşır, lift, kompresör en az 16 A; aydınlatma en az 10 A).
    var sigAkim = null;
    if (!sarjMi(t) && guc > 0) {
      var cosH = tr && tr[7] === 'C' ? 0.8 : (num(A.cos) || 0.9), Ih = fazG === 'RST' ? guc / (Math.sqrt(3) * A.U3 * cosH) : guc / (A.U1 * cosH);
      var ii = sec(LINYE_SIG, Ih - 1e-9); sigAkim = ii == null ? LINYE_SIG[LINYE_SIG.length - 1] : LINYE_SIG[ii];
      sigOto = Math.max(sigOto || 0, sigAkim);
    }
    var sig = sc ? sc.A : sigOto;
    var egriOto = tr ? tr[7] : 'B';
    var egri = !bos(h.egri) ? String(h.egri).toUpperCase() : egriOto;
    return { tur: t, adet: adet, adetOto: bos(h.adet) && adetOto != null, guc: guc, gucOto: bos(h.guc) && gucOto != null,
      sigorta: sig, sigortaOto: bos(h.sigorta) && sigOto != null, egri: egri, egriOto: bos(h.egri),
      mesafe: bos(h.mesafe) ? null : num(h.mesafe), fazGirilen: fazG, kutup: sc ? sc.kutup : 0 };
  }

  // Faz dengeleme: sabit (elle seçilmiş) yükler yerinde kalır; serbest yükler önce büyükten küçüğe en az yüklü faza
  // verilir (LPT), sonra tek yük taşıma ve iki yük takasıyla en büyük - en küçük faz farkı küçültülür.
  var FAZLAR = ['R', 'S', 'T'];
  function fazDengele(ogeler) {
    var yuk = { R: 0, S: 0, T: 0 }, sonuc = ogeler.map(function () { return ''; }), serbest = [];
    ogeler.forEach(function (o, i) {
      if (!(o.w > 0)) return;
      if (o.sabit === 'RST') { FAZLAR.forEach(function (f) { yuk[f] += o.w / 3; }); sonuc[i] = 'RST'; }
      else if (o.sabit) { yuk[o.sabit] += o.w; sonuc[i] = o.sabit; }
      else serbest.push(i);
    });
    serbest.sort(function (a, b) { return ogeler[b].w - ogeler[a].w || a - b; });
    var enAz = function () { return FAZLAR.reduce(function (m, f) { return yuk[f] < yuk[m] - 1e-9 ? f : m; }, 'R'); };
    serbest.forEach(function (i) { var f = enAz(); sonuc[i] = f; yuk[f] += ogeler[i].w; });
    var fark = function () { return Math.max(yuk.R, yuk.S, yuk.T) - Math.min(yuk.R, yuk.S, yuk.T); };
    for (var tur = 0; tur < 60; tur++) {
      var iyi = false, f0 = fark();
      for (var a = 0; a < serbest.length && !iyi; a++) {
        var i = serbest[a], fi = sonuc[i], w = ogeler[i].w;
        for (var q = 0; q < 3 && !iyi; q++) {
          var g = FAZLAR[q]; if (g === fi) continue;
          yuk[fi] -= w; yuk[g] += w;
          if (fark() < f0 - 1e-6) { sonuc[i] = g; iyi = true; } else { yuk[fi] += w; yuk[g] -= w; }
        }
        for (var b = a + 1; b < serbest.length && !iyi; b++) {
          var j = serbest[b], fj = sonuc[j], wj = ogeler[j].w;
          if (fi === fj || w === wj) continue;
          yuk[fi] += wj - w; yuk[fj] += w - wj;
          if (fark() < f0 - 1e-6) { sonuc[i] = fj; sonuc[j] = fi; iyi = true; } else { yuk[fi] -= wj - w; yuk[fj] -= w - wj; }
        }
      }
      if (!iyi) break;
    }
    return sonuc;
  }

  function katIndeks(k) { return KATLAR.indexOf(k); }
  // ---------------------------------------------------------------- tekrarlı katlar (proje.katlar)
  // tanım: { id, ad, tip: Bodrum | Zemin | Normal | Asma | Çatı, bas: ilk kat (KATLAR), sayi: kaç kat, yuk: kat yüksekliği (m) }
  // bodrum tanımı aşağı doğru (Bodrum 1 → Bodrum 2), diğerleri yukarı doğru sayılır
  function katKatlari(t) {
    var i0 = katIndeks(t && t.bas), n = Math.max(1, Math.min(40, parseInt(t && t.sayi, 10) || 1)), yon = String(t && t.tip) === 'Bodrum' ? -1 : 1, out = [];
    if (i0 < 0) return out;
    for (var k = 0; k < n; k++) { var i = i0 + yon * k; if (i < 0 || i >= KATLAR.length) break; out.push(KATLAR[i]); }
    return out;
  }
  var KY_AKTIF = null;   // hesap sırasında kat yükseklikleri: { katAdı: m }
  function katYukHarita(katlar) { var m = {}; (katlar || []).forEach(function (t) { var y = num(t.yuk); if (y > 0) katKatlari(t).forEach(function (k) { m[k] = y; }); }); return m; }
  // iki kat arasındaki düşey mesafe: aradaki her katın kendi yüksekliği (tanım yoksa genel kat yüksekliği)
  function katMesafe(k1, k2, A) {
    var i1 = katIndeks(k1), i2 = katIndeks(k2); if (i1 < 0 || i2 < 0) return null;
    var lo = Math.min(i1, i2), hi = Math.max(i1, i2), L = 0;
    for (var i = lo; i < hi; i++) { var y = KY_AKTIF && KY_AKTIF[KATLAR[i]]; L += y > 0 ? y : num(A.katYuk); }
    return L;
  }
  // hidrofor / su deposu pompası: adı ya da linye açıklamasından tanınır
  var HIDRO_RE = { test: function (t) { return /hidrofor|hydrofor|su deposu|pompa/.test(String(t || '').toLocaleLowerCase('tr').replace(/ı/g, 'i')); } };
  function hidroforMu(ab) { return !!ab && (HIDRO_RE.test(ab.ad || '') || (ab.hatlar || []).some(function (h) { return HIDRO_RE.test(h.aciklama || ''); }) && (ab.hatlar || []).every(function (h) { return HIDRO_RE.test(h.aciklama || '') || /motor/i.test(h.aciklama || ''); })); }

  // ---------------------------------------------------------------- abone (daire panosu / Yükleme bloğu)
  // Bir panonun (daire panosu ya da alt pano) hat listesi: güç, faz dağılımı, linye gerilim düşümü
  function panoHesapla(girdi, A) {
    var hatlar = girdi.map(function (g) { var h = hatHesapla(g, A); if (g.altPano) { h.altPano = g.altPano; } return h; });
    var top = { R: 0, S: 0, T: 0 }, kurulu = 0;
    var dag = fazDengele(hatlar.map(function (h) { return { w: h.guc, sabit: h.fazGirilen }; }));
    var oto = fazDengele(hatlar.map(function (h) { return { w: h.guc, sabit: h.fazGirilen === 'RST' ? 'RST' : '' }; }));
    hatlar.forEach(function (h, i) {
      kurulu += h.guc;
      if (!(h.guc > 0)) { h.onerilenFaz = ''; h.faz = ''; return; }
      h.onerilenFaz = h.fazGirilen ? oto[i] : dag[i];
      h.faz = dag[i];
      if (h.faz === 'RST') { top.R += h.guc / 3; top.S += h.guc / 3; top.T += h.guc / 3; } else top[h.faz] += h.guc;
    });
    var ot = { R: 0, S: 0, T: 0 };
    hatlar.forEach(function (h, i) { if (h.guc > 0) { if (oto[i] === 'RST') FAZLAR.forEach(function (f) { ot[f] += h.guc / 3; }); else ot[oto[i]] += h.guc; } });
    var omx = Math.max(ot.R, ot.S, ot.T), otoDengesizlik = omx === 0 ? 0 : (omx - Math.min(ot.R, ot.S, ot.T)) / omx;
    var elle = hatlar.some(function (h) { return h.guc > 0 && h.fazGirilen && h.fazGirilen !== 'RST'; });
    var mx = Math.max(top.R, top.S, top.T), mn = Math.min(top.R, top.S, top.T);
    var enKotu = null;
    hatlar.forEach(function (h, i) {
      if (!(h.guc > 0)) { h.du = null; return; }
      var si = sec(LINYE_SIG, roundup(num(h.sigorta)));
      var S = h.altPano ? h.altPano.kesit : (si == null ? 2.5 : LINYE_KESIT[si]);
      var L = h.mesafe != null ? h.mesafe : num(A.linyeVars);
      h.linyeKesit = S; h.L = L;
      h.du = (h.fazGirilen === 'RST' ? 100 : 200) * h.guc * L / (A.k * S * (h.fazGirilen === 'RST' ? A.U3 * A.U3 : A.U1 * A.U1));
      // gerilim düşümü hesabına giren linye: panodaki en büyük yük (eşitse düşümü büyük olan); alt pano beslemesi aday değildir
      if (!h.altPano && (!enKotu || h.guc > enKotu.guc || (h.guc === enKotu.guc && h.du > enKotu.du))) enKotu = { du: h.du, guc: h.guc, L: L, S: S, i: i, rst: h.fazGirilen === 'RST', tur: h.tur };
    });
    var asim = hatlar.filter(function (h) {
      if (!(h.guc > 0 && h.sigorta > 0) || h.altPano) return false;
      var rst = h.fazGirilen === 'RST';
      var I = sarjMi(h.tur) ? sarjAkim(h.guc, rst) / 1.01 : (rst ? h.guc / (Math.sqrt(3) * A.U3 * A.cos) : h.guc / (A.U1 * A.cos));
      return I > h.sigorta;
    }).length;
    return { hatlar: hatlar, kurulu: kurulu, faz: top, dengesizlik: mx === 0 ? 0 : (mx - mn) / mx, otoDengesizlik: otoDengesizlik, elleFaz: elle, enKotu: enKotu, asim: asim };
  }

  // Alt pano (dubleks üst kat vb.) besleme hattı: güce göre sigorta ve kesit
  var ALT_SIG = [16, 20, 25, 32, 40, 50, 63], ALT_KESIT = [2.5, 4, 4, 6, 10, 16, 16];
  function katNoC(k) {
    var t = String(k || '').toLocaleLowerCase('tr').trim(); if (!t) return null;
    if (/bodrum/.test(t)) { var b = parseInt(t.replace(/\D/g, ''), 10); return -(b || 1); }
    if (/zemin/.test(t)) return 0; if (/çatı|cati/.test(t)) return 99; var m = parseInt(t, 10); return isFinite(m) ? m : null;
  }
  function ustKat(k) { var n = katNoC(k); if (n == null || n >= 99) return k || ''; n += 1; return n === 0 ? 'Zemin' : n < 0 ? (-n) + '. Bodrum' : n + '. Kat'; }
  function altBesleme(kurulu, A, zorlaRST, elleSig, elleKesit) {
    var rst = zorlaRST || kurulu > A.monoSinir;
    var I = rst ? kurulu / (Math.sqrt(3) * A.U3 * A.cos) : kurulu / (A.U1 * A.cos);
    var i = sec(ALT_SIG, roundup(I));
    var sig = i == null ? 63 : ALT_SIG[i];
    var kesit = i == null ? 16 : ALT_KESIT[i], oto = sig, es = num(elleSig);
    if (es > 0) {   // elle seçilen sigorta: kesit, seçilen sigortanın gerektirdiğinden küçük olamaz
      var j = sec(ALT_SIG, es); sig = es; kesit = Math.max(kesit, j == null ? 16 : ALT_KESIT[j]);
    }
    var ek = num(elleKesit), kesitOto = kesit;   // elle girilen besleme kesiti (gerilim düşümü için büyütülebilir); sigortanın gerektirdiğinden küçükse uyarılır
    if (ek > 0) kesit = ek;
    return { rst: rst, I: I, sigorta: sig, kesit: kesit, kesitOto: kesitOto, kesitElle: ek > 0, kesitKucuk: ek > 0 && ek < kesitOto, sigortaOto: oto, elle: es > 0, yetersiz: es > 0 && es < I };
  }

  // ---------------------------------------------------------------- abone (daire panosu / Yükleme bloğu)
  function aboneHesapla(ab, A) {
    var altlar = (ab.altPanolar || []).map(function (al) {
      var r = panoHesapla(al.hatlar || [], A);
      r.ad = al.ad || 'Alt pano'; r.mesafe = bos(al.mesafe) ? num(A.linyeVars) : num(al.mesafe);
      r.besleme = altBesleme(r.kurulu, A, al.trifaze === true || al.trifaze === 'Evet', al.sigorta, al.kesit);
      // alt panonun katı: boşsa dairenin bir üst katı (dubleks / villa üst katı), "Aynı kat" ya da seçilen kat
      var ks = String(al.kat || '').trim();
      r.katOto = !ks; r.kat = ks === 'Aynı kat' ? (ab.kat || '') : (ks || ustKat(ab.kat));
      return r;
    });
    var girdi = (ab.hatlar || []).concat(altlar.map(function (al) {
      return { aciklama: 'Alt pano ' + al.ad, adet: '', guc: String(al.kurulu || ''), sigorta: String(al.besleme.sigorta), egri: '', mesafe: String(al.mesafe),
        faz: al.besleme.rst ? 'RST' : '', altPano: { ad: al.ad, kesit: al.besleme.kesit } };
    }));
    var p = panoHesapla(girdi, A);
    var kurulu = p.kurulu;
    var cins = ab.cins || 'KONUT', cb = cinsBilgi(cins);
    var talep = cins === 'KONUT'
      ? (kurulu <= A.konutDilim ? kurulu * A.konutK1 : A.konutDilim * A.konutK1 + (kurulu - A.konutDilim) * A.konutK2)
      : kurulu * cinsKat(cins, A);
    var isyeri = null;
    if (cins === 'TİCARETHANE' && kurulu > 0) {
      isyeri = isyeriTalep(p.hatlar.concat(altlar.reduce(function (a, al) { return a.concat(al.hatlar); }, [])), A);
      talep = isyeri.talep;
    }
    // alt pano beslemesi bir kolon hattıdır (EİTY md. 3 a.9): gerilim düşümü eşzamanlı (talep) güçle hesaplanır (md. 57 a.2);
    // konutta 8 kW'a kadar %60, kalanı %40; diğer cinslerde cins katsayısı. Sigorta ve kesit seçimi kurulu güçle kalır (güvenli taraf).
    altlar.forEach(function (al, k) {
      var hb = p.hatlar[(ab.hatlar || []).length + k]; if (!hb || !(hb.guc > 0) || !hb.linyeKesit) return;
      var kur = al.kurulu || 0, tal = cins === 'KONUT' ? (kur <= A.konutDilim ? kur * A.konutK1 : A.konutDilim * A.konutK1 + (kur - A.konutDilim) * A.konutK2) : kur * cinsKat(cins, A);
      var rst = hb.fazGirilen === 'RST';
      hb.gucKurulu = hb.guc; hb.gucTalep = tal;
      hb.du = (rst ? 100 : 200) * tal * hb.L / (A.k * hb.linyeKesit * (rst ? A.U3 * A.U3 : A.U1 * A.U1));
    });
    // gerilim düşümü: alt panodaki en kötü hat, besleme hattıyla toplanır
    var enKotu = p.enKotu;
    altlar.forEach(function (al, k) {
      var hb = p.hatlar[(ab.hatlar || []).length + k];
      if (al.enKotu && hb && hb.du != null && (!enKotu || al.enKotu.guc > enKotu.guc || (al.enKotu.guc === enKotu.guc && hb.du + al.enKotu.du > enKotu.du))) enKotu = { du: hb.du + al.enKotu.du, guc: al.enKotu.guc, L: al.enKotu.L, S: al.enKotu.S, rst: al.enKotu.rst, tur: al.enKotu.tur, linyeDu: al.enKotu.du, alt: al.ad,
        besleme: { du: hb.du, guc: hb.gucTalep != null ? hb.gucTalep : hb.guc, kurulu: hb.gucKurulu, talepMi: hb.gucTalep != null, L: hb.L, S: hb.linyeKesit, rst: hb.fazGirilen === 'RST' } };
    });
    return { hatlar: p.hatlar, girdiHatlar: girdi, altlar: altlar, kurulu: kurulu, talep: talep, faz: p.faz, dengesizlik: p.dengesizlik, otoDengesizlik: p.otoDengesizlik, elleFaz: p.elleFaz, cins: cins,
      enKotu: enKotu, asim: p.asim + altlar.reduce(function (s2, al) { return s2 + al.asim; }, 0), isyeri: isyeri,
      cos: cb ? cb[2] : A.cos, toplamSorti: p.hatlar.reduce(function (s2, h) { return s2 + (h.tur >= 0 && TUR[h.tur][1] === 'IŞIK' ? 0 : num(h.adet)); }, 0) };
  }

  // ---------------------------------------------------------------- aydınlatma hesabı (Excel Ek Hesaplar "AYDINLATMA HESABI RAPORU")
  // A = a·b · h = H − 0,5 (girilmediyse) · k = a·b / [h·(a+b)] · n = d·E·A / (Φ·η) yukarı yuvarlanır · d boşsa 1,25
  // E boşsa mahal adına göre önerilen değer (TS EN 12464-1 tipik değerleri)
  var AYD_E = [['ofis', 500], ['büro', 500], ['toplantı', 500], ['yönetim', 500], ['mağaza', 300], ['satış', 300], ['dükkan', 300], ['market', 300], ['vitrin', 500],
    ['depo', 150], ['arşiv', 200], ['koridor', 100], ['hol', 100], ['merdiven', 150], ['wc', 200], ['tuvalet', 200], ['lavabo', 200], ['restoran', 200], ['kafe', 200],
    ['mutfak', 500], ['bekleme', 200], ['otopark', 75], ['atölye', 300], ['imalat', 300], ['sınıf', 300], ['kuaför', 500], ['eczane', 500], ['banka', 500], ['muayene', 500]];
  function aydE(mahal) { var t = trLower(mahal), e = null; AYD_E.forEach(function (q) { if (e == null && t.indexOf(q[0]) >= 0) e = q[1]; }); return e; }
  function aydinlatma(liste) {
    var sat = (liste || []).map(function (m, i) {
      var a = num(m.a), b = num(m.b), H = num(m.H), hEl = num(m.h) > 0, h = hEl ? num(m.h) : (H > 0 ? H - 0.5 : 0);
      var eOto = bos(m.E) ? aydE(m.mahal) : null, E = !bos(m.E) ? num(m.E) : eOto;
      var d = num(m.d) > 0 ? num(m.d) : 1.25, phi = num(m.phi), eta = num(m.eta), W = num(m.W);
      var A = a > 0 && b > 0 ? a * b : 0, k = A > 0 && h > 0 ? A / (h * (a + b)) : null;
      var n = A > 0 && E > 0 && phi > 0 && eta > 0 ? roundup(d * E * A / (phi * eta)) : null;
      var P = n && W > 0 ? n * W : null;
      var eksik = [];
      if (!(A > 0)) eksik.push('a, b'); if (!(h > 0)) eksik.push('H'); if (!(E > 0)) eksik.push('E'); if (!(phi > 0)) eksik.push('Φ'); if (!(eta > 0)) eksik.push('η'); if (!(W > 0)) eksik.push('armatür gücü');
      return { i: i, mahal: m.mahal || ('Mahal ' + (i + 1)), a: a, b: b, H: H, h: h, hOto: !hEl, E: E, eOto: eOto != null, tip: m.tip || '', phi: phi, W: W, eta: eta, d: d, dOto: !(num(m.d) > 0),
        A: A, k: k, n: n, P: P, Eger: n ? n * phi * eta / (d * A) : null, wm2: P && A ? P / A : null, tamam: n != null && P != null, eksik: eksik };
    });
    sat = sat.filter(function (r, k) { var m = liste[k]; return ['mahal', 'a', 'b', 'H', 'h', 'E', 'tip', 'phi', 'W', 'eta'].some(function (q) { return !bos(m[q]); }); });   // boş satırlar sayılmaz
    var tam = sat.filter(function (r) { return r.tamam; });
    return { satirlar: sat, tamam: tam, n: tam.reduce(function (s, r) { return s + r.n; }, 0), P: tam.reduce(function (s, r) { return s + r.P; }, 0), A: tam.reduce(function (s, r) { return s + r.A; }, 0) };
  }

  // ---------------------------------------------------------------- topraklama hesabı (TOPRAKLAMA HESABI.xls yöntemi)
  // Rç = ρ/(2πL)·ln(4L/d) ve n çubuk için Rç/n · Ri (çevre iletkeni, h derinlikte) = ρ/(2πL)·[ln(2L/d) + ln(L/2h)]
  // Rt (temel şeridi) = ρ/(πL)·ln(2L/d) · Re = 1 / (1/Rç + 1/Ri + 1/Rt)   (girilen topraklayıcılar paralel)
  // Karşılaştırma: temel 2ρ/(πD), D = 1,13·√A (Konen) · ağ ρ/4·√(π/A) + ρ/L (yönetmelik, Laurent) · Sverak (IEEE 80)
  // ---------------------------------------------------------------- yıldırımdan korunma (TS IEC 61024-1-1 risk yöntemi)
  // Ng = 0,04·Td^1,25 ; Ae = L·W + 6H(L+W) + 9πH² ; Nd = Ng·Ae·C1·10⁻⁶ ; Nc = 5,5·10⁻³ / (C2·C3·C4·C5) ; E = 1 − Nc/Nd
  // Seviye (ÇŞB yıldırımdan korunma tesisatı şartnamesi Tablo 1-2): göz aralığı ve iniş iletkeni aralığı seviyeye göre.
  var YK_C = {
    C1: [[0.25, 'Daha yüksek yapı / ağaçlarla çevrili'], [0.5, 'Aynı yükseklikte ya da daha alçak yapılarla çevrili'], [1, 'Yalnız (3H içinde başka yapı yok)'], [2, 'Tepe üzerinde yalnız']],
    C2: [[0.5, 'Metal yapı, metal çatı'], [1, 'Metal yapı, normal çatı'], [2, 'Metal yapı, yanıcı çatı'], [1, 'Normal (betonarme/kagir) yapı, metal çatı'], [1, 'Normal yapı, normal çatı'], [2.5, 'Normal yapı, yanıcı çatı'], [2, 'Yanıcı yapı, metal çatı'], [2.5, 'Yanıcı yapı, normal çatı'], [3, 'Yanıcı yapı, yanıcı çatı']],
    C3: [[0.5, 'Değeri düşük, yanıcı olmayan içerik'], [1, 'Normal değerde / normal yanıcı içerik'], [2, 'Yüksek değerli ya da kolay yanıcı içerik'], [3, 'Paha biçilmez, çok yanıcı ya da patlayıcı içerik']],
    C4: [[0.5, 'İnsan bulunmayan'], [1, 'Normal kullanım (konut, işyeri)'], [3, 'Tahliyesi zor / panik riski (okul, hastane, AVM)']],
    C5: [[1, 'Hizmet sürekliliği gerekmez, çevresel etki yok'], [5, 'Hizmet sürekliliği gerekli, çevresel etki yok'], [10, 'Çevreye etkisi olan']]
  };
  var YK_SEV = [{ ad: 'I', esik: 0.95, goz: 5, inis: 10 }, { ad: 'II', esik: 0.90, goz: 10, inis: 15 }, { ad: 'III', esik: 0.80, goz: 15, inis: 20 }, { ad: 'IV', esik: 0, goz: 20, inis: 25 }];
  function yildirim(Y, proje) {
    Y = Y || {};
    var bi = (proje && proje.bilgi) || {}, kat = num(bi.katSayisi);
    var o = { L: num(Y.L), W: num(Y.W), Hel: num(Y.H) > 0, Td: num(Y.Td) > 0 ? num(Y.Td) : 40, TdOto: !(num(Y.Td) > 0) };
    o.H = num(Y.H) > 0 ? num(Y.H) : (kat > 0 ? kat * 3 : 0);
    ['C1', 'C2', 'C3', 'C4', 'C5'].forEach(function (k) {
      var i = Y[k] === '' || Y[k] == null ? -1 : parseInt(Y[k], 10), tab = YK_C[k];
      var vars = { C1: 1, C2: 4, C3: 1, C4: 1, C5: 0 }[k];     // varsayılan: aynı yükseklikte yapılar arasında normal betonarme bina, normal içerik ve kullanım
      var q = tab[i >= 0 && i < tab.length ? i : vars]; o[k] = q[0]; o[k + 'ad'] = q[1]; o[k + 'i'] = i >= 0 && i < tab.length ? i : vars;
    });
    o.girildi = o.L > 0 && o.W > 0 && o.H > 0;
    if (!o.girildi) return o;
    o.Ng = 0.04 * Math.pow(o.Td, 1.25);
    o.Ae = o.L * o.W + 6 * o.H * (o.L + o.W) + 9 * Math.PI * o.H * o.H;
    o.Nd = o.Ng * o.Ae * o.C1 * 1e-6;
    o.Nc = 5.5e-3 / (o.C2 * o.C3 * o.C4 * o.C5);
    o.gerekli = o.Nd > o.Nc;
    o.E = o.gerekli ? 1 - o.Nc / o.Nd : 0;
    if (o.gerekli) {
      var sv = YK_SEV.filter(function (q) { return o.E > q.esik; })[0] || YK_SEV[3];
      o.seviye = sv.ad; o.ekOnlem = o.E > 0.98; o.goz = sv.goz; o.inisAralik = sv.inis;
      o.cevre = 2 * (o.L + o.W); o.inisSayi = Math.max(2, Math.ceil(o.cevre / sv.inis));
    }
    return o;
  }

  // ---------------------------------------------------------------- AG bağlantı hattı (SEDAŞ tek sayfa proje)
  // %e = c·P·L/S (P kW, L m, S mm²; c = 0,0124 bakır, 0,0198 alüminyum) ≤ 1,5 ; I = P / (√3·U·cosφ) ≤ Iz (Vatan, yeraltı: toprakta, havai: havada)
  var AGB_KESIT = ['4x6', '4x10', '4x16', '3x25/16', '3x35/16', '3x50/25', '3x70/35', '3x95/50', '3x120/70', '3x150/70', '3x185/95', '3x240/120'];
  var AGB_TUR = 'AG bağlantı hattı';
  function kesitKod(S) {   // 16 → '4x16', 25 → '3x25/16' (Vatan indirgenmiş nötr)
    var r = VATAN_YVV.filter(function (q) { return q[0] === S; })[0];
    return S <= 16 || !r || !r[5] ? '4x' + String(S).replace('.', ',') : '3x' + S + '/' + r[5];
  }
  function kesitCoz(t) { var m = String(t || '').replace(',', '.').match(/(\d+)\s*[xX×]\s*(\d+(?:\.\d+)?)/); return m ? +m[2] : null; }
  var SNT_TUR = 'Şantiye projesi';
  function sntVarsayilan() { return [{ ad: 'Vibratör', guc: '1100', faz: 'RST', sigorta: '' }, { ad: 'Asansör motoru', guc: '1500', faz: 'RST', sigorta: '' }, { ad: 'Üç fazlı priz', guc: '1800', faz: 'RST', sigorta: '' }, { ad: 'Priz', guc: '300', faz: 'R', sigorta: '' }]; }
  function sntHesapla(P, A) {   // şantiye projesi: örnek paftalardaki yöntem (I = N / (√3·U); %e = 0,0124·L·N/S; besleme ≤ 1,5, toplam ≤ 3)
    var Sn = P.snt || {}, G = P.agb || {}, o = {}, STD = [10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160];
    var ust = function (v, en) { for (var i = 0; i < STD.length; i++) if (STD[i] >= v && STD[i] >= (en || 0)) return STD[i]; return STD[STD.length - 1]; };
    o.linyeler = (Sn.linyeler || []).map(function (l, i) {
      var p = num(l.guc), uc = !/^[RST]$/.test(String(l.faz || 'RST')), I = uc ? p / (1.73 * 380) : p / 220;
      var sA = !bos(l.sigorta) ? sigCoz(l.sigorta).A : ust(I * 1.25, 16);
      return { no: i + 1, ad: String(l.ad || ''), guc: p, uc: uc, faz: uc ? 'RST' : String(l.faz), I: I, sigA: sA, sigYazi: (uc ? '3x' : '') + sA, sigOk: !sA || I <= sA, priz: bos(l.priz) ? 1 : l.priz, lamba: bos(l.lamba) ? '-' : l.lamba };
    });
    o.kurulu = o.linyeler.reduce(function (a, l) { return a + l.guc; }, 0); o.talep = o.kurulu;
    o.I = o.kurulu / (1.73 * 380);
    o.kesitYazi = String(G.kesit || '4x6').replace(/\s*mm²?/i, '').trim(); o.S = kesitCoz(o.kesitYazi);
    o.kablo = String(G.kablo || 'NYY'); o.al = /^NA/i.test(o.kablo); o.c = o.al ? 0.0198 : 0.0124;
    o.L = num(G.parselDisi) + num(G.parselIci);
    var tb = o.al ? VATAN_YAVV : VATAN_YVV, r = tb.filter(function (q) { return q[0] === o.S; })[0];
    o.Iz = r ? r[4] : null; o.IOk = o.Iz != null && o.I <= o.Iz;
    o.du1 = o.S ? o.c * o.L * (o.kurulu / 1000) / o.S : null; o.du1Ok = o.du1 != null && o.du1 <= 1.5;
    o.icL = !bos(Sn.icL) ? num(Sn.icL) : 3; o.icS = !bos(Sn.icKesit) ? num(Sn.icKesit) : 4;
    o.icP = !bos(Sn.icGuc) ? num(Sn.icGuc) : o.linyeler.reduce(function (a, l) { return Math.max(a, l.guc); }, 0);
    o.du2 = o.icS ? 0.0124 * o.icL * (o.icP / 1000) / o.icS : 0; o.duTop = (o.du1 || 0) + o.du2; o.duTopOk = o.du1 != null && o.duTop <= 3;
    var gA = !bos(Sn.girisSig) ? sigCoz(Sn.girisSig).A : ust(o.I * 1.25, 40), cA = !bos(Sn.cikisSig) ? sigCoz(Sn.cikisSig).A : ust(o.I * 1.25, 32);
    o.girisA = gA; o.girisYazi = '3x' + gA; o.cikisA = cA; o.cikisYazi = '3x' + cA; o.anaYazi = o.girisYazi;
    o.kakrYazi = !bos(Sn.kakr) ? String(Sn.kakr) : '4x' + Math.max(cA, 32) + 'A'; o.kakrMa = !bos(Sn.kakrMa) ? num(Sn.kakrMa) : 30;
    o.sayacYazi = !bos(Sn.sayac) ? String(Sn.sayac) : '3x10(100) A';
    // topraklama: Rk = 50 V / Ia (TT sistemi, RA·IΔn ≤ 50 V); tek çubuk Re1 = ρ / (2π·Le) · ln(4·Le / d); n çubuk paralel → Re = Re1 / n
    var tp = { Ia: (o.kakrMa > 0 ? o.kakrMa : 30) / 1000 };
    tp.Rk = 50 / tp.Ia; tp.rho = num(Sn.rho) > 0 ? num(Sn.rho) : 100; tp.Le = num(Sn.elL) > 0 ? num(Sn.elL) : 3.5; tp.d = num(Sn.elD) > 0 ? num(Sn.elD) : 20;
    tp.n = bos(Sn.elN) ? 1 : Math.max(1, Math.round(num(Sn.elN)));
    tp.Re1 = tp.rho / (2 * Math.PI * tp.Le) * Math.log(4 * tp.Le / (tp.d / 1000)); tp.Re = tp.Re1 / tp.n; tp.ok = tp.Re <= tp.Rk;
    o.top = tp;
    var t = new Date(); o.tarih = (t.getMonth() < 9 ? '0' : '') + (t.getMonth() + 1) + '/' + t.getFullYear();
    var kd = kaynak(A, o.S || 0, o.L || 0, o.al ? 35 : (A.k || 56));
    o.kd = kd; o.ikBas = kd.bilinmiyor ? null : kd.ikKaynak; o.ikPano = kd.bilinmiyor ? null : kd.ikPano;
    o.kA = kesmeKA(Sn.kA, A.aboneKA, o.ikPano).v; o.kAOk = o.ikPano == null || kaSayi(o.kA) >= o.ikPano;
    o.uyari = [];
    if (!o.kAOk) o.uyari.push('Giriş sigortasının kesme kapasitesi (' + o.kA + ') panodaki kısa devre akımından (' + o.ikPano.toFixed(2).replace('.', ',') + ' kA) küçük');
    if (!o.linyeler.length) o.uyari.push('Linye girilmedi');
    if (!o.L) o.uyari.push('Besleme hattı uzunluğu girilmedi');
    if (o.Iz == null) o.uyari.push(o.kesitYazi + ' mm² için Vatan akım değeri yok');
    if (o.Iz != null && gA > o.Iz) o.uyari.push('Giriş sigortası (' + gA + ' A) kablonun taşıma kapasitesinden (' + o.Iz + ' A) büyük');
    if (o.I > gA) o.uyari.push('Hat akımı giriş sigortasından büyük');
    o.linyeler.forEach(function (l) { if (!l.sigOk) o.uyari.push(l.no + '. linye akımı (' + l.I.toFixed(1) + ' A) sigortasından büyük'); });
    if (!tp.ok) o.uyari.push('Topraklama direnci (' + tp.Re.toFixed(2).replace('.', ',') + ' Ω) sınırdan (' + tp.Rk.toFixed(1).replace('.', ',') + ' Ω) büyük');
    o.uygun = o.IOk && o.du1Ok && o.duTopOk && tp.ok && o.kAOk;
    return o;
  }
  function agbHesapla(P, R, A) {
    var G = P.agb || {}, icVar = P.tur !== AGB_TUR && R.icmal && R.icmal.length > 0 && R.toplamKurulu > 0;
    var o = { icVar: icVar, oto: {} };
    if (icVar) o.oto = { kurulu: Math.round(R.toplamKurulu), talep: Math.round(R.toplamTalep), sigorta: R.ana && R.ana.sigorta, kesit: R.ana && R.ana.kesit ? kesitKod(R.ana.kesit) : '',
      L: R.ana && R.ana.L || 0, kablo: R.ana && R.ana.kablo || 'NYY' };
    var dg = function (k) { return !bos(G[k]) ? G[k] : o.oto[k]; };
    o.kurulu = num(dg('kurulu')); o.talep = num(dg('talep'));
    o.sigorta = !bos(G.sigorta) ? sigCoz(G.sigorta).A : (o.oto.sigorta || null);
    o.ykr = !bos(G.ykr) ? sigCoz(G.ykr).A : o.sigorta; o.ykrMa = !bos(G.ykrMa) ? num(G.ykrMa) : 300;
    o.kesitYazi = String(dg('kesit') || '').replace(/\s*mm²?/i, '').trim(); o.S = kesitCoz(o.kesitYazi);
    o.kablo = String(G.kablo || o.oto.kablo || 'NYY'); o.al = /^NA/i.test(o.kablo);
    o.tip = G.tip === 'HAVAİ' ? 'HAVAİ' : 'YERALTI';
    o.disi = num(G.parselDisi); o.ici = num(G.parselIci);
    o.L = (!bos(G.parselDisi) || !bos(G.parselIci)) ? o.disi + o.ici : (o.oto.L || 0);
    o.c = o.al ? 0.0198 : 0.0124; o.cos = !bos(G.cos) ? num(G.cos) : 0.8; o.U = A.U3 || 380;
    o.duSinir = !bos(G.duSinir) ? num(G.duSinir) : 1.5;
    o.du = o.S ? o.c * (o.talep / 1000) * o.L / o.S : null;
    o.I = o.talep / (Math.sqrt(3) * o.U * o.cos);
    var tb = o.al ? VATAN_YAVV : VATAN_YVV, r = tb.filter(function (q) { return q[0] === o.S; })[0];
    o.Iz = r ? (o.tip === 'HAVAİ' ? r[3] : r[4]) : null;
    o.duOk = o.du != null && o.du <= o.duSinir; o.IOk = o.Iz != null && o.I <= o.Iz;
    o.sigOk = o.sigorta == null || o.Iz == null || (o.sigorta <= o.Iz && o.I <= o.sigorta);
    // kısa devre: bağlantı noktası (hat başı) ve kofre (hat sonu); kofre sigortasının kesme kapasitesi ≥ kofredeki Ik3
    var kd = kaynak(A, o.S || 0, o.L || 0, o.al ? 35 : (A.k || 56));
    o.kd = kd; o.ikBas = kd.bilinmiyor ? null : kd.ikKaynak; o.ikKofre = kd.bilinmiyor ? null : kd.ikPano;
    var kk = (icVar && bos(G.kA) && R.ana && R.ana.sigortaVar && R.ana.kA) ? { v: R.ana.kA } : kesmeKA(G.kA, A.anaKA, o.ikKofre, 10);
    o.kA = kk.v; o.kAOk = o.ikKofre == null || kaSayi(o.kA) >= o.ikKofre;
    o.uyari = [];
    if (!o.kAOk) o.uyari.push('Kofre sigortasının kesme kapasitesi (' + o.kA + ') kofredeki kısa devre akımından (' + o.ikKofre.toFixed(2).replace('.', ',') + ' kA) küçük');
    if (o.Iz == null && o.S) o.uyari.push(o.S + ' mm² için Vatan ' + (o.al ? 'YAVV (NAYY)' : 'YVV (NYY)') + ' değeri yok');
    if (o.sigorta && o.Iz && o.sigorta > o.Iz) o.uyari.push('Sigorta (' + o.sigorta + ' A) kablonun taşıma kapasitesinden (' + o.Iz + ' A) büyük');
    if (o.sigorta && o.I > o.sigorta) o.uyari.push('Hat akımı (' + o.I.toFixed(1) + ' A) sigortadan (' + o.sigorta + ' A) büyük');
    return o;
  }

  function topraklama(A) {
    var rho = num(A.rho) > 0 ? num(A.rho) : 100;
    // Sınır: elle girilmediyse Elektrik Tesislerinde Topraklamalar Yönetmeliği md. 8 (TT sistemi): RA · IΔn ≤ 50 V
    var idn = Math.max(A.anaSigortaDurum !== 'yok' ? kaSayi(A.anaKAR) : 0, kaSayi(A.karYeni), kaSayi(A.karMevcut)) / 1000 || 0.03;
    var elle = num(A.toprakSinir) > 0;
    var t = { rho: rho, UL: 50, IdN: idn, sinirElle: elle, sinir: elle ? num(A.toprakSinir) : 50 / idn, h: num(A.gomulme) > 0 ? num(A.gomulme) : 0.8, a: num(A.temelA), b: num(A.temelB) };
    t.A = t.a > 0 && t.b > 0 ? t.a * t.b : 0;
    // çubuk
    t.rhoC = num(A.rhoCubuk) > 0 ? num(A.rhoCubuk) : rho; t.lc = num(A.cubukL) > 0 ? num(A.cubukL) : 3.5; t.dc = num(A.cubukD) > 0 ? num(A.cubukD) : 20;
    t.n = A.cubukN == null || A.cubukN === '' ? 4 : Math.max(0, Math.round(num(A.cubukN)));
    t.Rc1 = t.n > 0 ? t.rhoC / (2 * Math.PI * t.lc) * Math.log(4 * t.lc / (t.dc / 1000)) : 0;
    t.Rc = t.n > 0 ? t.Rc1 / t.n : 0;
    // çevre (halka) iletkeni
    t.rhoI = num(A.rhoCevre) > 0 ? num(A.rhoCevre) : rho; t.li = num(A.cevreL); t.di = num(A.cevreD) > 0 ? num(A.cevreD) : 8;
    t.Ri = t.li > 2 * t.h ? t.rhoI / (2 * Math.PI * t.li) * (Math.log(2 * t.li / (t.di / 1000)) + Math.log(t.li / (2 * t.h))) : 0;
    // temel topraklaması şeridi
    t.rhoT = num(A.rhoTemel) > 0 ? num(A.rhoTemel) : rho; t.lt = num(A.temelL) > 0 ? num(A.temelL) : (t.A ? 2 * (t.a + t.b) : 0); t.ltOto = !(num(A.temelL) > 0) && t.lt > 0;
    t.dt = num(A.temelD) > 0 ? num(A.temelD) : 1.5;
    t.Rt = t.lt > 0 ? t.rhoT / (Math.PI * t.lt) * Math.log(2 * t.lt / (t.dt / 1000)) : 0;
    var g = [t.Rc, t.Ri, t.Rt].filter(function (r) { return r > 0; });
    t.girildi = t.lt > 0 || t.li > 0;            // temel ya da çevre topraklayıcısı olmadan yalnız çubuk hesabı yapılmaz
    t.Re = t.girildi && g.length ? 1 / g.reduce(function (s, r) { return s + 1 / r; }, 0) : 0;
    t.uygun = t.girildi && t.Re <= t.sinir;
    t.Ut = t.Re * t.IdN;                          // RA · IΔn (V)
    // karşılaştırma yöntemleri (temel ölçüleri girildiyse)
    if (t.A) {
      t.D = 1.13 * Math.sqrt(t.A);
      t.RtKonen = 2 * rho / (Math.PI * t.D);
      var Ly = t.lt + t.li, LT = Ly + t.n * t.lc;
      t.Rlaurent = Ly > 0 ? rho / 4 * Math.sqrt(Math.PI / t.A) + rho / Ly : 0;
      t.Rsverak = LT > 0 ? rho * (1 / LT + 1 / Math.sqrt(20 * t.A) * (1 + 1 / (1 + t.h * Math.sqrt(20 / t.A)))) : 0;
    }
    return t;
  }

  // ---------------------------------------------------------------- kaynak empedansı (Kısa Devre ve Motor sayfası)
  function kaynak(A, anaS, anaL, anaK) {
    // IEC 60909-0: I"k3 = c·Un / (√3·Zk); AG şebekede Un = 400 V, gerilim toleransı ±%10 olduğundan cmax = 1,10 (en büyük akım), cmin = 0,95 (en küçük akım)
    var U = 400, c = 1.1, ZQ = 0, RQ, XQ, RT = 0, XT = 0, ZT = 0, pk = 0, ukV = 0;
    if (num(A.ik3) > 0) ZQ = c * U / (Math.sqrt(3) * num(A.ik3));
    else if (num(A.trafoKVA) > 0) ZQ = c * U * U / (num(A.skq) * 1000);
    XQ = 0.995 * ZQ; RQ = 0.1 * XQ;
    if (!(num(A.ik3) > 0) && num(A.trafoKVA) > 0) {
      var S = num(A.trafoKVA);
      ukV = num(A.uk) > 0 ? num(A.uk) : (S >= 800 ? 6 : 4);   // TEDAŞ-MLZ/2003-006.C: 50–630 kVA %4, 800–1600 kVA %6
      ZT = ukV / 100 * U * U / S;
      pk = num(A.pk) > 0 ? num(A.pk) : (function () { var i = sec(TRAFO.map(function (t) { return t[0]; }), S); return i == null ? 26500 : TRAFO[i][1]; })();
      RT = pk * U * U / (S * S * 1000);
      XT = Math.sqrt(Math.max(0, ZT * ZT - RT * RT));
    }
    var Rs = RQ + RT, Xs = XQ + XT, Zs = Math.sqrt(Rs * Rs + Xs * Xs);
    var Rk = anaS > 0 ? anaL / (anaK * anaS) * 1000 : 0, Xk = A.xKablo * anaL;
    var Rp = Rs + Rk, Xp = Xs + Xk, Zp = Math.sqrt(Rp * Rp + Xp * Xp);
    var r = { bilinmiyor: Zs === 0, Zs_mohm: Zs, Zs: Zs / 1000, pk: pk, Rs: Rs, Xs: Xs, Rk: Rk, Xk: Xk, Un: U, c: c, uk: ukV, Zp: Zp, yol: num(A.ik3) > 0 ? 'ik3' : (num(A.trafoKVA) > 0 ? 'trafo' : '') };
    if (Zs > 0) {
      r.ikKaynak = c * U / (Math.sqrt(3) * Zs);
      r.ikPano = c * U / (Math.sqrt(3) * Zp);
      r.ikPanoMin = 0.95 * U / (Math.sqrt(3) * Math.sqrt(Math.pow(Rs + Rk * A.k / A.kSicak, 2) + Xp * Xp));
      r.kappa = 1.02 + 0.98 * Math.exp(-3 * Rp / Math.max(Xp, 0.0001));
      r.ip = r.kappa * Math.SQRT2 * r.ikPano;
    }
    return r;
  }

  // ---------------------------------------------------------------- ana hesap
  function hesapla(proje) {
    var A = Object.assign({}, AYAR, proje.ayar || {});
    KY_AKTIF = katYukHarita(proje.katlar);
    A.duKumulatif = num(A.duKumulatif) || AYAR.duKumulatif; A.duMotor = num(A.duMotor) || AYAR.duMotor;
    var gucArtisi = proje.tur === 'Güç artışı';
    var abs = (proje.aboneler || []).map(function (ab) { var r = aboneHesapla(ab, A); r.girdi = ab; return r; });
    // Mevcut aboneler (Excel İcmal 45-84 mavi satırları): yükleme tablosu yok, değerler yazıldığı gibi; talep boşsa kuraldan
    var mvs = (proje.mevcutlar || []).filter(function (m) { return !bos(m.ad) || num(m.kurulu) > 0; }).map(function (m) {
      var cins = cinsBilgi(m.cins) ? m.cins : 'KONUT', cb = cinsBilgi(cins), k = num(m.kurulu);
      var t = !bos(m.talep) ? num(m.talep) : (cins === 'KONUT' ? Math.min(k, A.konutDilim) * A.konutK1 + Math.max(k - A.konutDilim, 0) * A.konutK2 : k * cinsKat(cins, A));
      return { girdi: m, ix: proje.mevcutlar.indexOf(m), cins: cins, kurulu: k, talep: t, talepYazili: !bos(m.talep), cos: cb ? cb[2] : A.cos };
    });

    // Talep ve Kurulu Güç: cinslere göre toplam, konut g(n)
    var liste = abs.map(function (r) { return { ad: r.girdi.ad, cins: r.cins, kurulu: r.kurulu, talep: r.talep }; })
      .concat(mvs.map(function (r) { return { ad: r.girdi.ad, cins: r.cins, kurulu: r.kurulu, talep: r.talep, mevcut: true }; }));
    (proje.ekYukler || []).forEach(function (e) {
      var cb = cinsBilgi(e.cins || 'DİĞER'), k = num(e.kurulu);
      liste.push({ ad: e.ad, cins: e.cins || 'DİĞER', kurulu: k, talep: (e.cins === 'KONUT') ? Math.min(k, A.konutDilim) * A.konutK1 + Math.max(k - A.konutDilim, 0) * A.konutK2 : k * cinsKat(e.cins || 'DİĞER', A), ek: true });
    });
    var cinsTop = CINSLER.map(function (c) {
      var ls = liste.filter(function (x) { return x.cins === c[0]; });
      return { cins: c[0], adet: ls.length, kurulu: ls.reduce(function (s, x) { return s + x.kurulu; }, 0), talepHam: ls.reduce(function (s, x) { return s + x.talep; }, 0) };
    });
    var konut = cinsTop[0], g = 1;
    for (var gi = 0; gi < GN.length; gi++) if (GN[gi][0] <= konut.adet) g = GN[gi][1];
    if (konut.adet === 0) g = 1;
    // g(n) uygulanan baz: 'talep' = daire talep güçleri toplamı (60/40 sonrası, varsayılan) ; 'kurulu' = daire kurulu güçleri toplamı (EMO uygulaması)
    konut.baz = 'talep';   // tek yöntem: daire talep güçleri toplamı × çizelgedeki eş zamanlılık katsayısı
    konut.katsayi = g; konut.talep = g * (konut.baz === 'kurulu' ? konut.kurulu : konut.talepHam);
    cinsTop.slice(1).forEach(function (c) { c.talep = c.talepHam; c.katsayi = c.kurulu ? c.talep / c.kurulu : cinsKat(c.cins, A); });
    var byC = {}; cinsTop.forEach(function (c) { byC[c.cins] = c; });
    var toplamKurulu = cinsTop.reduce(function (s, c) { return s + c.kurulu; }, 0);
    var toplamTalep = cinsTop.reduce(function (s, c) { return s + (c.cins === 'MEKANİK-KIŞ' || c.cins === 'MEKANİK-YAZ' ? 0 : c.talep); }, 0)
      + Math.max(byC['MEKANİK-KIŞ'].talep, byC['MEKANİK-YAZ'].talep);

    // Ana besleme (İcmal 85) - kesit önce, kaynak empedansı sonra
    var ana = { kurulu: toplamKurulu, talep: toplamTalep, kablo: A.kabloAna, L: num(A.anaBesMesafe) };
    var kb = KABLO[ana.kablo] || [1, A.k, 'Cu'], al = kb[2] === 'Al';
    var hepsi = abs.concat(mvs);
    var sumC = hepsi.reduce(function (s, r) { return s + r.talep; }, 0);
    ana.cos = sumC > 0 ? hepsi.reduce(function (s, r) { return s + r.talep * r.cos; }, 0) / sumC : A.cos;
    ana.I = toplamTalep / (Math.sqrt(3) * A.U3 * (A.cosKullan ? ana.cos : 1));
    // Ana sigorta ve ana besleme isteğe bağlı: 'yok' seçilebilir ya da değer elle girilebilir
    ana.sigortaVar = A.anaSigortaDurum !== 'yok';
    ana.beslemeVar = A.anaBeslemeDurum !== 'yok';
    var pi = sec(KOMPAKT, roundup(ana.I));
    var sigAkim = pi == null ? null : KOMPAKT[pi];
    // Seçicilik: otomatik ana sigorta, en büyük sayaç öncesi sigortadan en az bir kademe büyük olmalı
    var enSayac = 0;
    abs.forEach(function (r) {
      var ab = r.girdi, st = ab.sayacTipi || '';
      var fz = (st === 'Monofaze' || st === 'Trifaze') ? st : (st === 'Kombi' || st === 'X5' ? 'Trifaze' : (r.talep <= A.monoSinir ? 'Monofaze' : 'Trifaze'));
      var Ik = r.talep / ((fz === 'Monofaze' ? A.U1 : Math.sqrt(3) * A.U3) * (A.cosKullan ? r.cos : 1)), sg;
      if (!bos(ab.sigorta)) sg = sigCoz(ab.sigorta).A; else { var q = sec(SIGORTA, roundup(Ik)); sg = q == null ? 0 : SIGORTA[q]; }
      if (sg > enSayac) enSayac = sg;
    });
    mvs.forEach(function (r) {
      var fz = (r.girdi.faz === 'Monofaze' || r.girdi.faz === 'Trifaze') ? r.girdi.faz : (r.talep <= A.monoSinir ? 'Monofaze' : 'Trifaze'), Ik = r.talep / ((fz === 'Monofaze' ? A.U1 : Math.sqrt(3) * A.U3) * (A.cosKullan ? r.cos : 1));
      var sy = kaSayi(String(r.girdi.sigorta || '').replace(/^\s*[13]\s*[xX×]\s*/, '')), q = sec(SIGORTA, roundup(Ik));
      var sg = sy > 0 ? sy : (q == null ? 0 : SIGORTA[q]);
      if (sg > enSayac) enSayac = sg;
    });
    var piSec = null; for (var ki2 = 0; ki2 < KOMPAKT.length; ki2++) if ((sigAkim != null && KOMPAKT[ki2] >= sigAkim) && KOMPAKT[ki2] > enSayac) { piSec = KOMPAKT[ki2]; break; }
    ana.sigortaAkim = sigAkim; ana.enSayac = enSayac;
    ana.sigortaSecicilik = piSec != null && piSec !== sigAkim;
    ana.sigortaOto = piSec;
    ana.sigortaElle = ana.sigortaVar && num(A.anaSigortaA) > 0;
    ana.sigorta = !ana.sigortaVar ? null : (ana.sigortaElle ? num(A.anaSigortaA) : ana.sigortaOto);
    ana.k = kb[1];
    if (!ana.beslemeVar) ana.L = 0;
    var col = 4 + (al ? 2 : 0) + 2;
    var izAkim = ana.sigortaVar ? ana.sigorta : ana.I;     // ana sigorta yoksa kablo akıma göre seçilir
    var rI = izAkim == null ? null : sec(IZ.map(function (z) { return z[col - 1]; }), roundup(izAkim / (A.izKatsayi * kb[0])));
    var rD = sec(KESIT, roundup(100 * toplamTalep * ana.L / (ana.k * A.U3 * A.U3 * A.duKolon)));
    var R = rI == null ? 999 : KESIT[rI], S_ = rD == null ? 999 : KESIT[rD], T_ = al ? Math.max(A.minAl, A.minTri) : A.minTri;
    var gerekAna = Math.max(R, S_, T_);
    ana.kesitOto = gerekAna >= 999 ? null : gerekAna;
    ana.kesitElle = ana.beslemeVar && num(A.anaKesit) > 0;
    if (!ana.beslemeVar) { ana.kesit = null; ana.belirleyici = ''; ana.du = 0; ana.kabloYazi = '—'; }
    else {
      ana.kesit = ana.kesitElle ? num(A.anaKesit) : ana.kesitOto;
      ana.kesitYetersiz = ana.kesitElle && ana.kesit < gerekAna;
      ana.gerekenKesit = gerekAna >= 999 ? null : gerekAna;
      ana.belirleyici = ana.kesit == null ? '' : (ana.kesitElle ? 'elle girilen kesit' : (ana.kesit === T_ && R <= T_ && S_ <= T_ ? 'minimum kesit' : (S_ === ana.kesit ? 'gerilim düşümü' : 'akım kapasitesi')));
      ana.du = ana.kesit ? 100 * toplamTalep * ana.L / (ana.k * ana.kesit * A.U3 * A.U3) : null;
      ana.kabloYazi = ana.kesit ? kabloYazi('Trifaze', ana.kesit) + ' ' + ana.kablo : 'Kontrol';
      ana.Iz = ana.kesit && KESIT.indexOf(ana.kesit) >= 0 ? IZ[KESIT.indexOf(ana.kesit)][col - 1] * A.izKatsayi * kb[0] : null;
    }
    var ks = kaynak(A, ana.kesit || 0, ana.L, ana.k);
    if (ana.kesit) {
      var peI = KESIT.indexOf(ana.kesit), pe = peI >= 0 ? PE[peI] : (ana.kesit <= 16 ? ana.kesit : Math.max(16, ana.kesit / 2));
      ana.AU = ana.L * (1 + ana.kesit / pe) / (A.kSicak * ana.k / A.k * ana.kesit);
      ana.AV = 2 * A.xKablo / 1000 * ana.L;
      ana.ik = ks.Zs > 0 ? 0.95 * A.U1 / Math.sqrt(ana.AU * ana.AU + Math.pow(ana.AV + 2 * ks.Zs, 2)) : 0.8 * A.U1 / Math.sqrt(ana.AU * ana.AU + ana.AV * ana.AV);
    } else { ana.AU = 0; ana.AV = 0; ana.ik = null; }

    // Abone (İcmal) satırları
    var fazAtama = { R: 0, S: 0, T: 0 };
    var baraOn = abs.map(function (r) {
      var ab = r.girdi, st = ab.sayacTipi || '';
      var f = (st === 'Monofaze' || st === 'Trifaze') ? st : (st === 'Kombi' || st === 'X5' ? 'Trifaze' : (r.talep <= A.monoSinir ? 'Monofaze' : 'Trifaze'));
      return { w: r.talep, sabit: f === 'Trifaze' ? 'RST' : (ab.baraFaz || '') };
    });
    var mvFaz = function (r) { var f = r.girdi.faz; return (f === 'Monofaze' || f === 'Trifaze') ? f : (r.talep <= A.monoSinir ? 'Monofaze' : 'Trifaze'); };
    mvs.forEach(function (r) { baraOn.push({ w: r.talep, sabit: mvFaz(r) === 'Trifaze' ? 'RST' : (r.girdi.baraFaz || '') }); });
    var baraDag = fazDengele(baraOn);
    var icmal = abs.map(function (r, icmalSira) {
      var ab = r.girdi, o = { ad: ab.ad, kurulu: r.kurulu, talep: r.talep, cins: r.cins, durum: gucArtisi ? 'Güç artışı' : (ab.durum || 'Yeni') };
      o.baslik = (ab.ad || '') + ' (' + o.durum.toLocaleUpperCase('tr') + (o.durum === 'Güç artışı' ? '' : ' ABONE') + ')';
      if (o.durum === 'Güç artışı') o.baslik = (ab.ad || '') + ' (GÜÇ ARTIŞI)';
      var st = ab.sayacTipi || '';
      o.faz = (st === 'Monofaze' || st === 'Trifaze') ? st : (st === 'Kombi' || st === 'X5' ? 'Trifaze' : (r.talep <= A.monoSinir ? 'Monofaze' : 'Trifaze'));
      var mono = o.faz === 'Monofaze';
      o.I = r.talep / ((mono ? A.U1 : Math.sqrt(3) * A.U3) * (A.cosKullan ? r.cos : 1));
      if (!bos(ab.sigorta)) o.sigorta = sigCoz(ab.sigorta).A;
      else { var si = sec(SIGORTA, roundup(o.I)); o.sigorta = si == null ? null : SIGORTA[si]; }
      o.sayacTipi = st || ((!mono && o.sigorta != null && o.sigorta > A.direktSinir) ? 'X5' : o.faz);
      o.sayacAmper = o.sayacTipi === 'X5' ? (function () { var c = sec(CT, roundup(o.sigorta || 0)); return (c == null ? 'X' : CT[c]) + '/5 A'; })()
        : (o.sayacTipi === 'Kombi' ? A.kombiAmper : A.sayacAmper);
      o.x5Gerekir = o.sigorta != null && o.sayacTipi !== 'X5' && o.sigorta > (o.sayacTipi === 'Kombi' ? A.kombiSinir : A.direktSinir);
      // kolon mesafesi (katı girilmeyen hidrofor: su deposu sayaç panosunun katında kabul edilir)
      o.kat = ab.kat || (hidroforMu(ab) ? (A.panoKat || 'Zemin') : '');
      o.hidrofor = hidroforMu(ab);
      if (!bos(ab.kolonMesafe)) { o.L = num(ab.kolonMesafe); o.Lkaynak = 'girilen'; }
      else if (katIndeks(o.kat) >= 0 && katIndeks(A.panoKat) >= 0) { o.L = katMesafe(o.kat, A.panoKat, A) + num(A.kolonPay); o.Lkaynak = 'kat'; }
      else { o.L = num(A.kolonVars); o.Lkaynak = 'varsayılan'; }
      o.kablo = ab.kablo || A.kabloKolon;
      var kb2 = KABLO[o.kablo] || [1, A.k, 'Cu'], al2 = kb2[2] === 'Al';
      o.k = kb2[1];
      var c2 = (al2 ? 2 : 0) + (mono ? 1 : 2), f = mono ? 2 : 1, U = mono ? A.U1 : A.U3;
      var ri = o.sigorta == null ? null : sec(IZ.map(function (z) { return z[c2 - 1]; }), roundup(o.sigorta / (A.izKatsayi * kb2[0])));
      var sd = sec(KESIT, roundup(100 * f * r.talep * o.L / (o.k * U * U * A.duKolon)));
      o.R = ri == null ? 999 : KESIT[ri]; o.S = sd == null ? 999 : KESIT[sd];
      o.T = al2 ? Math.max(A.minAl, mono ? A.minMono : A.minTri) : (mono ? A.minMono : A.minTri);
      var gerek = Math.max(o.R, o.S, o.T);
      if (!bos(ab.kesit)) { o.kesit = num(ab.kesit); o.kesitYetersiz = o.kesit < gerek; o.gerekenKesit = gerek; }
      else o.kesit = gerek >= 999 ? null : gerek;
      o.belirleyici = o.kesit == null ? '' : (!bos(ab.kesit) ? 'elle girilen kesit' : (o.kesit === o.T && o.R <= o.T && o.S <= o.T ? 'minimum kesit' : (o.S === o.kesit ? 'gerilim düşümü' : 'akım kapasitesi')));
      o.kabloYazi = o.kesit ? kabloYazi(o.faz, o.kesit) + ' ' + o.kablo : 'Kontrol';
      o.Iz = o.kesit && KESIT.indexOf(o.kesit) >= 0 ? IZ[KESIT.indexOf(o.kesit)][c2 - 1] * A.izKatsayi * kb2[0] : null;
      o.U = U; o.f = f; o.cos = A.cosKullan ? r.cos : 1;
      o.enKotu = r.enKotu;
      o.du = o.kesit ? 100 * f * r.talep * o.L / (o.k * o.kesit * U * U) : null;
      if (o.kesit && KESIT.indexOf(o.kesit) >= 0) {
        var pe2 = PE[KESIT.indexOf(o.kesit)];
        o.AU = o.L * (1 + o.kesit / pe2) / (A.kSicak * o.k / A.k * o.kesit);
        o.AV = 2 * A.xKablo / 1000 * o.L;
        // kaynak bilinmiyorsa: kolon + ana besleme empedansı (sonsuz güçlü şebeke); önceden yalnız kolon alınıyordu ve kısa kolonda 25 kA gibi gerçek dışı değerler çıkıyordu
        o.ik = ks.Zs > 0 ? 0.95 * A.U1 / Math.sqrt(Math.pow(o.AU + (ana.AU || 0), 2) + Math.pow(o.AV + (ana.AV || 0) + 2 * ks.Zs, 2))
          : 0.8 * A.U1 / Math.sqrt(Math.pow(o.AU + (ana.AU || 0), 2) + Math.pow(o.AV + (ana.AV || 0), 2));
      } else o.ik = null;
      o.otomat = o.ik != null && o.sigorta ? (o.ik >= A.cOtomat * o.sigorta ? 'C OTOMAT' : (o.ik >= A.bOtomat * o.sigorta ? 'B OTOMAT' : 'KONTROL')) : 'KONTROL';
      o.kar = (o.durum === 'Yeni' || o.durum === 'Güç artışı') ? A.karYeni : A.karMevcut;
      var kAg = kesmeKA(!bos(ab.kA) ? ab.kA : (proje.ayar || {}).aboneKA, A.aboneKA, ks.ikPano, null, o.sigorta); o.kA = kAg.v; o.kAElle = !bos(ab.kA);   // sayaç önü sigortanın kesme kapasitesi (abone için elle girilebilir)
      o.sigortaYazi = o.sigorta != null ? (mono ? '1x' : '3x') + o.sigorta : 'Kompakt';
      o.fazDengesiz = !mono && r.dengesizlik > A.dengesizlik;
      o.asim = r.asim;
      o.linyeDu = r.enKotu ? r.enKotu.du : null;
      // örnek projelerdeki gibi: toplam ΔU sayaç panosundan (AT) en uzak yüke = kolon + alt pano + linye; bağlantı noktası → AT (ana besleme)
      // ayrıca ≤ %1,5 kontrol edilir ("enerji müsaadesinden sonra AG bağlantı hattı projesinde gösterilecektir"). İstenirse ayarla toplama katılır.
      var anaDu = A.duAnaDahil === 'Evet' ? (ana.du || 0) : 0; o.anaDuDahil = A.duAnaDahil === 'Evet';
      o.kumulatif = o.du != null ? o.du + anaDu + (o.linyeDu || 0) : null;
      o.duMotor = !!(r.enKotu && motorMu(r.enKotu.tur)); o.duSinir = o.duMotor ? A.duMotor : A.duKumulatif;   // EİTY md. 57: aydınlatma/priz %1,5, motor %3
      // hesap en büyük yüklü linyeyle yapılır; yükü küçük ama uzun/ince başka bir linye sınırı aşıyorsa Kontrol sekmesi uyarır
      var enL = null, nHat = (ab.hatlar || []).length;
      (r.hatlar || []).forEach(function (h, hi) {
        if (h.altPano || !(h.du > 0) || o.du == null) return;
        var k = o.du + anaDu + h.du, sn = motorMu(h.tur) ? A.duMotor : A.duKumulatif;
        if (!enL || k - sn > enL.k - enL.sinir) enL = { k: k, sinir: sn, ad: ((r.girdiHatlar || [])[hi] || {}).aciklama || 'Hat ' + (hi + 1) };
      });
      (r.altlar || []).forEach(function (al, ai) {
        var hb = r.hatlar[nHat + ai]; if (!hb || !(hb.du > 0) || o.du == null) return;
        (al.hatlar || []).forEach(function (h2, hj) {
          if (!(h2.du > 0)) return;
          var k = o.du + anaDu + hb.du + h2.du, sn = motorMu(h2.tur) ? A.duMotor : A.duKumulatif;
          if (!enL || k - sn > enL.k - enL.sinir) enL = { k: k, sinir: sn, ad: al.ad + ' / ' + ((((ab.altPanolar || [])[ai] || {}).hatlar || [])[hj] || {}).aciklama };
        });
      });
      o.linyeEn = enL; o.linyeAsim = !!(enL && enL.k > enL.sinir + 1e-9 && o.kumulatif != null && o.kumulatif <= o.duSinir + 1e-9);
      // ana bara faz ataması (monofaze aboneleri en az yüklü faza)
      o.atananFaz = mono ? (baraDag[icmalSira] || 'R') : 'RST';
      if (o.atananFaz === 'RST') { fazAtama.R += r.talep / 3; fazAtama.S += r.talep / 3; fazAtama.T += r.talep / 3; } else fazAtama[o.atananFaz] += r.talep;
      // daire panosu otomatları: CİNSİ kesme kapasitesi (Ik daire panosu)
      o.cinsKA = linyeKA(o, A, ks);
      r.hatlar.forEach(function (h) {
        h.cinsi = h.guc > 0 || h.sigorta ? (h.egri || 'B') + ' ( ' + String(o.cinsKA).replace('.', ',') + ' kA )' : '';
        if (o.ik != null && h.guc > 0 && h.sigorta > 0) {
          var L = h.mesafe != null ? h.mesafe : num(A.linyeVars);
          h.ikSon = 1 / (1 / o.ik + 2 * L / (A.kSicak * h.linyeKesit) / (0.8 * A.U1));
          h.ksYetersiz = h.ikSon < (h.egri === 'C' ? A.cOtomat : A.bOtomat) * h.sigorta;
        } else { h.ikSon = null; h.ksYetersiz = false; }
      });
      o.notlar = [];
      if (o.kesit == null) o.notlar.push('Kesit bulunamadı - kompakt/CT gerekir');
      else o.notlar.push('Belirleyici: ' + o.belirleyici);
      if (o.kesitYetersiz) o.notlar.push('GİRİLEN KESİT YETERSİZ (gereken en az ' + o.gerekenKesit + ' mm²)');
      if (o.x5Gerekir) o.notlar.push('X5 (akım trafolu) sayaç gerekir');
      if (o.asim > 0) o.notlar.push('HAT SİGORTASI AŞIMI (' + o.asim + ' hat)');
      if (o.otomat === 'KONTROL') o.notlar.push('KISA DEVRE KONTROL');
      if (o.fazDengesiz) o.notlar.push('FAZ DENGESİZ');
      return o;
    });
    mvs.forEach(function (r, j) {
      var m = r.girdi, o = { ad: m.ad || 'Mevcut ' + (j + 1), kurulu: r.kurulu, talep: r.talep, cins: r.cins, durum: 'Mevcut', mevcut: true, talepYazili: r.talepYazili, mvIx: r.ix, kat: m.kat || '' };
      o.baslik = o.ad + ' (MEVCUT ABONE)';
      o.faz = mvFaz(r); var mono = o.faz === 'Monofaze';
      o.cos = A.cosKullan ? r.cos : 1;
      o.I = r.talep / ((mono ? A.U1 : Math.sqrt(3) * A.U3) * o.cos);
      var si = sec(SIGORTA, roundup(o.I)); o.sigortaKural = si == null ? null : SIGORTA[si];
      var sigY = kaSayi(String(m.sigorta || '').replace(/^\s*[13]\s*[xX×]\s*/, ''));
      o.sigorta = sigY > 0 ? sigY : o.sigortaKural;
      o.sigortaYazi = sigY > 0 ? (mono ? '1x' : '3x') + sigY : (o.sigortaKural != null ? (mono ? '1x' : '3x') + o.sigortaKural : 'Kontrol');
      o.sayacTipi = o.faz; o.sayacAmper = !bos(m.sayacAmper) ? String(m.sayacAmper) : A.sayacAmper;
      o.x5Gerekir = o.sigorta != null && !mono && o.sigorta > A.direktSinir;
      if (!bos(m.mesafe)) { o.L = num(m.mesafe); o.Lkaynak = 'girilen'; }
      else if (katIndeks(m.kat) >= 0 && katIndeks(A.panoKat) >= 0) { o.L = katMesafe(m.kat, A.panoKat, A) + num(A.kolonPay); o.Lkaynak = 'kat'; }
      else { o.L = num(A.kolonVars); o.Lkaynak = 'varsayılan'; }
      o.kablo = m.kablo || A.kabloKolon;
      var kb3 = KABLO[o.kablo] || [1, A.k, 'Cu'], al3 = kb3[2] === 'Al'; o.k = kb3[1];
      var c3 = (al3 ? 2 : 0) + (mono ? 1 : 2), f3 = mono ? 2 : 1, U3 = mono ? A.U1 : A.U3;
      var ri3 = o.sigortaKural == null ? null : sec(IZ.map(function (z) { return z[c3 - 1]; }), roundup(o.sigortaKural / (A.izKatsayi * kb3[0])));
      var sd3 = sec(KESIT, roundup(100 * f3 * r.talep * o.L / (o.k * U3 * U3 * A.duKolon)));
      var T3 = al3 ? Math.max(A.minAl, mono ? A.minMono : A.minTri) : (mono ? A.minMono : A.minTri);
      var gerek3 = Math.max(ri3 == null ? 999 : KESIT[ri3], sd3 == null ? 999 : KESIT[sd3], T3);
      o.kesitKural = gerek3 >= 999 ? null : gerek3;
      // yazılı kablo: "4x10+10", "2x6+6 Nya", "10" -> faz iletkeni kesiti
      var kt = String(m.kesit || '').replace(',', '.'), km = kt.match(/[xX×]\s*([\d.]+)/) || kt.match(/^\s*([\d.]+)/);
      var kesY = km ? parseFloat(km[1]) : 0;
      o.kesit = kesY > 0 ? kesY : o.kesitKural;
      o.kabloYazi = kesY > 0 ? (/[xX×]/.test(kt) ? String(m.kesit).trim() : kabloYazi(o.faz, kesY)) + (/[a-zA-Z]{2,}/.test(kt) ? '' : ' ' + o.kablo) : (o.kesitKural ? kabloYazi(o.faz, o.kesitKural) + ' ' + o.kablo : 'Kontrol');
      o.belirleyici = kesY > 0 ? 'mevcut (yazılı) kablo' : 'kural';
      o.Iz = o.kesit && KESIT.indexOf(o.kesit) >= 0 ? IZ[KESIT.indexOf(o.kesit)][c3 - 1] * A.izKatsayi * kb3[0] : null;
      o.U = U3; o.f = f3; o.enKotu = null; o.linyeDu = null; o.asim = 0;
      o.du = o.kesit ? 100 * f3 * r.talep * o.L / (o.k * o.kesit * U3 * U3) : null;
      if (o.kesit && KESIT.indexOf(o.kesit) >= 0) {
        var pe3 = PE[KESIT.indexOf(o.kesit)];
        o.AU = o.L * (1 + o.kesit / pe3) / (A.kSicak * o.k / A.k * o.kesit);
        o.AV = 2 * A.xKablo / 1000 * o.L;
        o.ik = ks.Zs > 0 ? 0.95 * A.U1 / Math.sqrt(Math.pow(o.AU + (ana.AU || 0), 2) + Math.pow(o.AV + (ana.AV || 0) + 2 * ks.Zs, 2)) : 0.8 * A.U1 / Math.sqrt(Math.pow(o.AU + (ana.AU || 0), 2) + Math.pow(o.AV + (ana.AV || 0), 2));
      } else o.ik = null;
      o.otomat = !bos(m.salter) ? String(m.salter) : (o.ik != null && o.sigorta ? (o.ik >= A.cOtomat * o.sigorta ? 'C OTOMAT' : (o.ik >= A.bOtomat * o.sigorta ? 'B OTOMAT' : 'KONTROL')) : 'KONTROL');
      o.kar = !bos(m.kar) ? (/ma/i.test(m.kar) ? String(m.kar) : m.kar + 'mA') : A.karMevcut;
      o.kA = kesmeKA(!bos(m.kA) ? m.kA : (proje.ayar || {}).aboneKA, A.aboneKA, ks.ikPano, null, o.sigorta).v;
      o.kumulatif = o.du != null ? o.du + (A.duAnaDahil === 'Evet' ? (ana.du || 0) : 0) : null;
      o.atananFaz = mono ? (baraDag[abs.length + j] || 'R') : 'RST';
      if (o.atananFaz === 'RST') { fazAtama.R += r.talep / 3; fazAtama.S += r.talep / 3; fazAtama.T += r.talep / 3; } else fazAtama[o.atananFaz] += r.talep;
      o.cinsKA = linyeKA(o, A, ks);
      // kural karşılaştırması (Excel N45): yazılı sigorta / kablo kuralla aynı mı
      var kuralYazi = (o.sigortaKural != null ? (mono ? '1x' : '3x') + o.sigortaKural : '?') + ' / ' + (o.kesitKural ? kabloYazi(o.faz, o.kesitKural) : '?');
      o.kuralFarki = (sigY > 0 || kesY > 0) && ((sigY > 0 && sigY !== o.sigortaKural) || (kesY > 0 && kesY !== o.kesitKural));
      o.notlar = ['Mevcut abone: ' + (sigY > 0 || kesY > 0 ? 'sigorta ve kablo yazıldığı gibi' : 'değerler kuraldan')];
      if (o.kuralFarki) o.notlar.push('FARK - kural: ' + kuralYazi + ' (yazılı: ' + o.sigortaYazi + ' / ' + o.kabloYazi + ')');
      else if (sigY > 0 || kesY > 0) o.notlar.push('Kurala uygun');
      if (o.kesit == null) o.notlar.push('Kesit bulunamadı');
      if (o.otomat === 'KONTROL') o.notlar.push('KISA DEVRE KONTROL');
      icmal.push(o);
    });
    // Mevcut durum (Kapak / Proje Bilgileri): mevcut abone sayısı, mevcut ve ilave kurulu güç
    var gA = abs.filter(function (r) { return gucArtisi || r.girdi.durum === 'Güç artışı'; });
    var mevcutDurum = {
      sayiOto: mvs.length + abs.filter(function (r) { return r.girdi.durum === 'Mevcut'; }).length + gA.length,
      gucOto: mvs.reduce(function (s2, r) { return s2 + r.kurulu; }, 0) + abs.filter(function (r) { return r.girdi.durum === 'Mevcut' && !gucArtisi; }).reduce(function (s2, r) { return s2 + r.kurulu; }, 0)
        + gA.reduce(function (s2, r) { return s2 + num(r.girdi.eskiGuc); }, 0),
      artislar: gA.map(function (r) { return { ad: r.girdi.ad, eski: num(r.girdi.eskiGuc), yeni: r.kurulu }; }), mevcutSatir: mvs.length
    };
    var bi = proje.bilgi || {};
    mevcutDurum.sayi = !bos(bi.mevcutSayi) ? num(bi.mevcutSayi) : mevcutDurum.sayiOto;
    mevcutDurum.guc = !bos(bi.mevcutGuc) ? num(bi.mevcutGuc) : mevcutDurum.gucOto;
    mevcutDurum.ilave = Math.max(0, toplamKurulu - mevcutDurum.guc);
    var fmx = Math.max(fazAtama.R, fazAtama.S, fazAtama.T), fmn = Math.min(fazAtama.R, fazAtama.S, fazAtama.T);
    ana.dengesizlik = fmx === 0 ? 0 : (fmx - fmn) / fmx;
    ana.fazYuk = fazAtama;
    ana.kA = kesmeKA((proje.ayar || {}).anaKA, A.anaKA, ks.ikKaynak, 10, ana.sigorta).v; ana.kar = A.anaKAR;
    ana.sigortaYazi = !ana.sigortaVar ? '—' : (ana.sigorta ? '3x' + ana.sigorta : 'Kontrol');

    // Kompanzasyon: zorunluluk en büyük konut dışı abonenin kurulu gücüne göre (eşik 29 kW);
    // kondansatör gücü o abonenin TALEP gücünden: Qc = P·(tanφ1 − tanφ2). Kademe: Qk ≥ Qc koşulunu en az fazlalıkla sağlayan dizilim.
    var komp = { esik: num(A.kompEsik || 29) * 1000, cos1: num(A.kompCos1 || 0.8), cos2: num(A.kompCos2 || 0.99) };
    var adayKomp = icmal.filter(function (o) { return o.cins !== 'KONUT'; }).sort(function (x, y) { return y.kurulu - x.kurulu; })[0];
    komp.Pk = num(A.kompBaz) > 0 ? num(A.kompBaz) : (adayKomp ? adayKomp.kurulu : 0);
    komp.P = num(A.kompBaz) > 0 ? num(A.kompBaz) : (adayKomp ? adayKomp.talep : 0);
    komp.elle = num(A.kompBaz) > 0;
    komp.abone = komp.elle ? 'elle girilen' : (adayKomp ? adayKomp.ad : '');
    komp.gerekli = komp.Pk >= komp.esik;
    komp.dtan = (komp.cos1 > 0 && komp.cos1 < 1 && komp.cos2 > 0 && komp.cos2 <= 1) ? Math.tan(Math.acos(komp.cos1)) - Math.tan(Math.acos(komp.cos2)) : 0;
    komp.Qc = Math.round(komp.P * komp.dtan / 10) / 100;
    var ORAN = { 6: [1, 1, 2, 2, 3, 3], 8: [1, 1, 2, 2, 3, 3, 5, 5], 10: [1, 1, 2, 2, 3, 3, 3, 5, 5, 5], 12: [1, 1, 2, 2, 3, 3, 3, 5, 5, 5, 5, 5] };
    var BIRIM = [0.5, 1, 2.5, 5, 10, 25], enIyi = null;
    (ORAN[num(A.kompKademe)] ? [num(A.kompKademe)] : [6, 8, 10, 12]).forEach(function (n) {
      var oran = ORAN[n], top = oran.reduce(function (a2, b2) { return a2 + b2; }, 0);
      var u = BIRIM.filter(function (b2) { return b2 * top >= komp.Qc - 1e-9; })[0] || BIRIM[BIRIM.length - 1], Qk = u * top;
      if (!enIyi || Qk < enIyi.Qk - 1e-9 || (Math.abs(Qk - enIyi.Qk) < 1e-9 && n > enIyi.n)) enIyi = { n: n, oran: oran, top: top, u: u, Qk: Qk };
    });
    komp.kademe = enIyi.n; komp.u = komp.Qc > 0 ? enIyi.u : 0;
    komp.kademeler = komp.u ? enIyi.oran.map(function (o2) { return o2 * komp.u; }) : [];
    komp.Qk = komp.Qc > 0 ? enIyi.Qk : 0;
    var CTP = [30, 40, 50, 60, 75, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1250, 1500, 2000];
    var ctSig = adayKomp && adayKomp.sigorta ? adayKomp.sigorta : (komp.P / (Math.sqrt(3) * A.U3 * komp.cos2));
    komp.ctPrimer = num(A.kompCT) > 0 ? num(A.kompCT) : (function () { var i2 = sec(CTP, roundup(ctSig)); return i2 == null ? 2000 : CTP[i2]; })();
    komp.k = komp.ctPrimer / 5;
    komp.Ic1 = komp.kademeler.length ? komp.kademeler[0] * 1000 / (Math.sqrt(3) * A.U3) : 0;
    komp.ck = komp.k ? komp.Ic1 / komp.k : 0;
    // Akıllı sayaç (EPDK Usul-Esaslar, RG 05.12.2025/33098): ortak panoda 4 ve üzeri sayaçta ⌈n/11⌉ PRO, kalanı EKO (PRO üzerinden haberleşir)
    var nS = icmal.length, nPro = nS >= 4 ? Math.ceil(nS / 11) : nS;
    icmal.forEach(function (o, i) { o.akilli = nS >= 4 ? (i % 11 === 0 ? 'PRO' : 'EKO') : 'PRO'; });
    var akilli = { n: nS, pro: nPro, eko: nS - nPro };
    // Seçicilik: ana kompakt › sayaç öncesi sigorta › daire panosu giriş sigortası › en büyük linye sigortası.
    // Her koruma altındakinden en az bir standart kademe büyük olmalı. Daire panosu girişi kolon şemasıyla aynı kuralla seçilir.
    var secicilik = (function () {
      var STDs = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 630];
      var ustu = function (I) { for (var i = 0; i < STDs.length; i++) if (STDs[i] >= I - 1e-9) return STDs[i]; return STDs[STDs.length - 1]; };
      var alti = function (I) { var v = null; for (var i = 0; i < STDs.length; i++) if (STDs[i] < I - 1e-9) v = STDs[i]; return v || I; };
      var anaS = ana.sigortaVar && ana.sigorta ? ana.sigorta : null;
      var sat = icmal.map(function (o, i) {
        // alt pano beslemesi linye değildir: zincire girmez, yalnızca daire panosu girişi ondan küçük seçilmez
        var hs = (abs[i] ? abs[i].hatlar : []).reduce(function (m, h) { return h.altPano ? m : Math.max(m, +h.sigorta || 0); }, 0);
        var altS = (abs[i] ? abs[i].hatlar : []).reduce(function (m, h) { return h.altPano ? Math.max(m, +h.sigorta || 0) : m; }, 0);
        var sig = o.sigorta || 0, pano = sig ? Math.min(sig, Math.max(alti(sig), hs ? ustu(hs + 1) : 0, altS)) : 0;
        var zincir = [anaS, sig || null, pano || null, hs || null].filter(function (q) { return q != null; });
        var sorun = [];
        if (anaS && sig) { if (sig > anaS) sorun.push('sayaç sigortası (' + sig + ' A) ana sigortadan (' + anaS + ' A) büyük'); else if (sig === anaS) sorun.push('sayaç sigortası ana sigortaya eşit (' + sig + ' A)'); }
        if (sig && pano) { if (pano >= sig) sorun.push('daire panosu girişi (' + pano + ' A) sayaç sigortasından küçük değil'); }
        if (pano && hs) { if (hs > pano) sorun.push('linye sigortası (' + hs + ' A) daire panosu girişinden (' + pano + ' A) büyük'); else if (hs === pano) sorun.push('linye sigortası daire panosu girişine eşit (' + hs + ' A)'); }
        var kritik = (anaS && sig > anaS) || (pano && hs > pano);
        return { ad: o.ad, tri: o.faz !== 'Monofaze', ana: anaS, sayac: sig || null, pano: pano || null, linye: hs || null, mevcut: !abs[i],
          zincir: zincir, sorun: sorun, seviye: !sorun.length ? 'UYGUN' : (kritik ? 'KRİTİK' : 'UYARI') };
      });
      return { satirlar: sat, uygun: sat.every(function (q) { return q.seviye === 'UYGUN'; }), kritik: sat.some(function (q) { return q.seviye === 'KRİTİK'; }) };
    })();
    var sonuc = { yildirim: yildirim(proje.yildirim, proje), secicilik: secicilik, akilli: akilli, aydin: aydinlatma(proje.aydinlatma), mevcut: mevcutDurum, gucArtisi: gucArtisi, toprak: topraklama(A), komp: komp, ayar: A, aboneler: abs, icmal: icmal, ana: ana, kaynak: ks, cinsTop: cinsTop, g: g, toplamKurulu: toplamKurulu, toplamTalep: toplamTalep, liste: liste };
    sonuc.agb = agbHesapla(proje, sonuc, A);
    sonuc.snt = proje.tur === SNT_TUR ? sntHesapla(proje, A) : null;
    sonuc.kontrol = kontroller(proje, sonuc);
    return sonuc;
  }

  function kabloYazi(faz, S) {
    var pe = { 6: 6, 10: 10, 16: 16, 25: 16, 35: 16, 50: 25, 70: 35, 95: 50, 120: 70 }[S];
    return (faz === 'Monofaze' ? '2x' : '4x') + S + '+' + (pe || S);
  }

  // ---------------------------------------------------------------- kontroller
  function kontroller(p, s) {
    var K = [], A = s.ayar;
    function ekle(grup, ad, seviye, deger, aciklama, oneri) { K.push({ grup: grup, ad: ad, seviye: seviye, deger: deger, aciklama: aciklama || '', oneri: oneri || '' }); }
    var ic = s.icmal;
    ekle('PROJE', 'Proje adı', bos(p.ad) ? 'KRİTİK' : 'UYGUN', bos(p.ad) ? '(boş)' : p.ad, bos(p.ad) ? 'Proje adı girilmeden çıktı tamamlanmış sayılmaz.' : '', 'Proje sekmesinde proje adını yazın.');
    ekle('PROJE', 'Abone sayısı', ic.length ? 'UYGUN' : 'KRİTİK', ic.length + ' abone', ic.length ? '' : 'Hiç abone yok.', 'Aboneler sekmesinde abone ekleyin.');
    var sifir = ic.filter(function (o) { return !(o.kurulu > 0); });
    ekle('GİRDİ', 'Gücü sıfır abone', sifir.length ? 'KRİTİK' : 'UYGUN', sifir.length + ' abone', sifir.map(function (o) { return o.ad; }).join(', '), 'Abonenin hatlarına güç ya da sorti girin.');
    var ksz = ic.filter(function (o) { return o.kesit == null; });
    ekle('KABLO', 'Kolon kesiti seçilemeyen abone', ksz.length ? 'KRİTİK' : 'UYGUN', ksz.length + ' abone', ksz.map(function (o) { return o.ad; }).join(', '), 'Akım çok büyük: X5 / kompakt ya da paralel kablo gerekir.');
    var ky = ic.filter(function (o) { return o.kesitYetersiz; });
    ekle('KABLO', 'Elle girilen kesit yeterli mi', ky.length ? 'KRİTİK' : 'UYGUN', ky.length + ' abone', ky.map(function (o) { return o.ad + ' (en az ' + o.gerekenKesit + ' mm²)'; }).join(', '), 'Kesit alanını boşaltın ya da büyütün.');
    var an = s.ana;
    var altY = []; (s.aboneler || []).forEach(function (r) { (r.altlar || []).forEach(function (al) { if (al.besleme && al.besleme.yetersiz) altY.push(al.ad + ' (' + al.besleme.sigorta + ' A < ' + (Math.round(al.besleme.I * 10) / 10) + ' A)'); }); });
    if (altY.length) ekle('KORUMA', 'Alt pano sigortası yük akımından küçük', 'KRİTİK', altY.length + ' alt pano', altY.join(', '), 'Alt pano sigortasını büyütün ya da "Oto" bırakın.');
    var altK = []; (s.aboneler || []).forEach(function (r) { (r.altlar || []).forEach(function (al) { if (al.besleme && al.besleme.kesitKucuk) altK.push(al.ad + ' (' + al.besleme.kesit + ' < ' + al.besleme.kesitOto + ' mm²)'); }); });
    if (altK.length) ekle('KABLO', 'Alt pano besleme kesiti sigortaya göre küçük', 'KRİTİK', altK.length + ' alt pano', altK.join(', '), 'Kesiti sigortanın gerektirdiği değere çıkarın ya da "Oto" bırakın.');
    if (!an.beslemeVar) ekle('KABLO', 'Ana besleme kesiti', 'BİLGİ', 'ana besleme yok', 'Projede ana besleme hattı yok sayıldı; kolon hatları doğrudan bağlantı noktasından başlar.', '');
    else if (an.kesitYetersiz) ekle('KABLO', 'Ana besleme kesiti', 'KRİTİK', an.kabloYazi, 'Elle girilen kesit yetersiz: en az ' + an.gerekenKesit + ' mm² gerekir.', 'Kesit alanını boşaltın ya da büyütün.');
    else ekle('KABLO', 'Ana besleme kesiti', an.kesit ? 'UYGUN' : 'KRİTİK', an.kesit ? an.kabloYazi : 'seçilemedi', an.kesit ? 'Belirleyici: ' + an.belirleyici : 'Ana besleme akımı tablonun üstünde.', 'Ana besleme kablo çeşidini ya da mesafesini kontrol edin.');
    if (!an.sigortaVar) ekle('KORUMA', 'Ana kompakt şalter', 'BİLGİ', 'ana sigorta yok', 'Projede ana sigorta yok sayıldı.', '');
    else if (an.sigortaElle && an.sigortaOto != null && an.sigorta < an.I) ekle('KORUMA', 'Ana kompakt şalter', 'KRİTİK', an.sigortaYazi, 'Elle girilen ana sigorta akımdan küçük (I = ' + an.I.toFixed(1) + ' A).', 'Ana sigortayı büyütün ya da otomatik bırakın.');
    else ekle('KORUMA', 'Ana kompakt şalter', an.sigorta ? 'UYGUN' : 'KRİTİK', an.sigortaYazi, an.sigorta ? 'I = ' + an.I.toFixed(1) + ' A' + (an.sigortaElle ? ' (elle girildi)' : (an.sigortaSecicilik ? ' · akıma göre ' + an.sigortaAkim + ' A yeterdi, seçicilik için en büyük sayaç sigortasından (' + an.enSayac + ' A) bir kademe büyük seçildi' : '')) : (an.sigortaAkim != null && an.enSayac ? 'Seçicilik için ana sigorta ' + an.enSayac + ' A sayaç sigortasından büyük olmalı; kompakt şalter serisi (250 A) yetmiyor: OG / trafo ya da sayaç sigortası düşürülmeli' : '250 A üstü: OG / trafo gerekir'), '');
    if (s.yildirim && s.yildirim.girildi) {
      var yk = s.yildirim;
      ekle('KORUMA', 'Yıldırımdan korunma', 'BİLGİ', yk.gerekli ? 'Seviye ' + yk.seviye + (yk.ekOnlem ? ' + ek önlem' : '') : 'gerekli değil',
        'Nd = ' + yk.Nd.toFixed(4).replace('.', ',') + ' · Nc = ' + yk.Nc.toFixed(4).replace('.', ',') + (yk.gerekli ? ' · E = ' + yk.E.toFixed(3).replace('.', ',') + ' · ' + yk.inisSayi + ' iniş iletkeni, göz ' + yk.goz + 'x' + yk.goz + ' m' : ' (Nd ≤ Nc)') + (yk.TdOto ? ' · Td varsayılan 40 gün' : ''),
        yk.TdOto ? 'Bölgenin yıllık gök gürültülü gün sayısını (Td) Hesaplar > Yıldırımdan korunma bölümüne girin.' : '');
    }
    if (s.secicilik && s.secicilik.satirlar.length) {
      var sc = s.secicilik, kotu = sc.satirlar.filter(function (q) { return q.seviye !== 'UYGUN'; }), ornek = kotu[0] || sc.satirlar[0];
      ekle('KORUMA', 'Seçicilik (ana › sayaç › daire › linye)', sc.kritik ? 'KRİTİK' : (kotu.length ? 'UYARI' : 'UYGUN'), ornek.zincir.join(' › ') + ' A',
        kotu.length ? kotu.slice(0, 4).map(function (q) { return q.ad + ': ' + q.sorun.join('; '); }).join(' | ') + (kotu.length > 4 ? ' | +' + (kotu.length - 4) + ' abone' : '') : 'Tüm koruma zincirlerinde her sigorta altındakinden en az bir kademe büyük.',
        kotu.length ? 'Üstteki sigortayı bir kademe büyütün ya da alttakini küçültün; gerekirse kesme eğrilerini karşılaştırın.' : '');
    }
    var x5 = ic.filter(function (o) { return o.x5Gerekir; });
    ekle('SAYAÇ', 'Direkt sayaç sınırı', x5.length ? 'UYARI' : 'UYGUN', x5.length + ' abone', x5.map(function (o) { return o.ad; }).join(', '), 'Sayaç tipini X5 seçin.');
    var as = ic.filter(function (o) { return o.asim > 0; });
    ekle('LİNYE', 'Hat sigortası aşımı', as.length ? 'UYARI' : 'UYGUN', as.reduce(function (t, o) { return t + o.asim; }, 0) + ' hat', as.map(function (o) { return o.ad; }).join(', '), 'Hat gücü sigortanın taşıyabileceğinden büyük: hattı bölün ya da sigortayı büyütün.');
    var kd = ic.filter(function (o) { return o.otomat === 'KONTROL'; });
    ekle('KISA DEVRE', 'Kolon sonu kısa devre (otomat açma)', kd.length ? 'UYARI' : 'UYGUN', kd.length + ' abone', kd.map(function (o) { return o.ad; }).join(', '), 'Kolon kesitini büyütün ya da mesafeyi kısaltın.');
    var ls = 0, lsAd = [];
    s.aboneler.forEach(function (r) { var n = r.hatlar.filter(function (h) { return h.ksYetersiz; }).length; if (n) { ls += n; lsAd.push(r.girdi.ad + ' (' + n + ')'); } });
    ekle('KISA DEVRE', 'Linye sonu kısa devre akımı', ls ? 'UYARI' : 'UYGUN', ls + ' hat', lsAd.join(', '), 'Daha kısa hat, daha kalın kesit ya da C yerine B eğrisi seçin.');
    var fd = ic.filter(function (o) { return o.fazDengesiz; });
    ekle('FAZ', 'Trifaze daire faz dengesizliği', fd.length ? 'UYARI' : 'UYGUN', fd.length + ' abone', fd.map(function (o) { return o.ad; }).join(', '), 'Hat fazlarını değiştirin (Oto seçimi dengeler).');
    var kum = ic.filter(function (o) { return o.kumulatif != null && o.kumulatif > (o.duSinir || A.duKumulatif) + 1e-9; });
    var mxK = ic.reduce(function (m, o) { return Math.max(m, o.kumulatif || 0); }, 0);
    ekle('GERİLİM DÜŞÜMÜ', A.duAnaDahil === 'Evet' ? 'Kümülatif ΔU (ana + kolon + linye)' : 'Kümülatif ΔU (kolon + alt pano + linye)', kum.length ? 'UYARI' : 'UYGUN', '%' + mxK.toFixed(2).replace('.', ','), kum.map(function (o) { return o.ad; }).join(', '), 'Sınır (sayaç panosundan en uzak yüke, EİTY md. 57): aydınlatma / priz %' + String(A.duKumulatif).replace('.', ',') + ', motor %' + String(A.duMotor).replace('.', ',') + '. Ana besleme / kolon / linye kesitini büyütün ya da mesafeyi kısaltın.');
    var la = ic.filter(function (o) { return o.linyeAsim; });
    ekle('GERİLİM DÜŞÜMÜ', 'Daha küçük yüklü linyede ΔU', la.length ? 'UYARI' : 'UYGUN', la.length + ' abone',
      la.length ? la.map(function (o) { return o.ad + ': ' + o.linyeEn.ad + ' %' + o.linyeEn.k.toFixed(2).replace('.', ','); }).join(' | ') : 'Hesap en büyük yüklü linyeyle yapılır; diğer linyeler de sınırın (aydınlatma / priz %' + String(A.duKumulatif).replace('.', ',') + ', motor %' + String(A.duMotor).replace('.', ',') + ') altında.',
      'Bu linye en büyük yüklü değil ama mesafesi ya da kesiti yüzünden sınırı (aydınlatma / priz %' + String(A.duKumulatif).replace('.', ',') + ', motor %' + String(A.duMotor).replace('.', ',') + ') aşıyor. Mesafeyi kısaltın ya da kesiti büyütün.');
    var iy = s.aboneler.filter(function (a) { return a.isyeri; });
    if (iy.length) ekle('BİLGİ', 'İşyeri eş zamanlılığı', 'BİLGİ', iy.length + ' işyeri',
      iy.map(function (a) { return a.girdi.ad + ': ' + Math.round(a.kurulu) + ' W → ' + Math.round(a.talep) + ' W'; }).join(' | '),
      'Priz ilk 10 kVA %100, kalanı %50; aydınlatma ve asansör "Binanın cinsi" alanına göre (' + (A.binaCinsi || 'Diğer binalar') + '). Proje sekmesinden değiştirilir.');
    var mf = ic.filter(function (o) { return o.mevcut && o.kuralFarki; });
    if (ic.some(function (o) { return o.mevcut; })) ekle('BİLGİ', 'Mevcut abone kural farkı', mf.length ? 'BİLGİ' : 'UYGUN', mf.length + ' abone', mf.map(function (o) { return o.ad; }).join(', '), 'Yazılı sigorta / kablo kural sonucundan farklı. Farklar bilinçli değilse mevcut abone değerlerini kontrol edin.');
    var gaT = p.tur === 'Güç artışı', bas = String((p.bilgi || {}).baslik || '');
    if (bas) ekle('GİRDİ', 'Kapak başlığı ile proje türü', (/GÜÇ ART/i.test(bas) !== gaT) ? 'UYARI' : 'UYGUN', p.tur || '', (/GÜÇ ART/i.test(bas) !== gaT) ? 'Kapak başlığı ile proje türü (yeni abonelik / güç artışı) çelişiyor.' : '', 'Proje türünü ya da kapak başlığını düzeltin.');
    if (gaT) {
      var eksik = s.mevcut.artislar.filter(function (x) { return !(x.eski > 0); });
      ekle('GİRDİ', 'Güç artışı: eski kurulu güç', !s.mevcut.artislar.length ? 'UYARI' : (eksik.length ? 'UYARI' : 'UYGUN'), s.mevcut.artislar.length ? (s.mevcut.artislar.length - eksik.length) + ' / ' + s.mevcut.artislar.length : 'güç artışı abonesi yok',
        !s.mevcut.artislar.length ? 'Güç artışı yapılacak abonenin yükleme tablosunu Aboneler sekmesinde girin.' : eksik.map(function (x) { return x.ad; }).join(', '), 'Abone ayarlarında "Eski kurulu güç" girilince kapakta mevcut ve ilave güç doğru çıkar.');
      var azal = s.mevcut.artislar.filter(function (x) { return x.eski > 0 && x.yeni <= x.eski; });
      if (azal.length) ekle('GİRDİ', 'Güç artışı: yeni güç eskiden büyük mü', 'UYARI', azal.length + ' abone', azal.map(function (x) { return x.ad + ' (' + Math.round(x.eski) + ' → ' + Math.round(x.yeni) + ' W)'; }).join(', '), 'Yükleme tablosundaki kurulu güç, eski güçten büyük olmalı.');
      if (s.aboneler.length > 1) ekle('GİRDİ', 'Güç artışında yükleme tablosu sayısı', 'BİLGİ', s.aboneler.length + ' tablo', 'Güç artışı projesinde yalnız güç artırılan abonenin tablosu gerekir; diğerlerini Mevcut aboneler tablosuna yazabilirsiniz.', '');
    }
    var vs = ic.filter(function (o) { return o.Lkaynak === 'varsayılan'; });
    ekle('BİLGİ', 'Varsayılan kolon mesafesi kullanılan', vs.length ? 'BİLGİ' : 'UYGUN', vs.length + ' abone', vs.length ? vs.map(function (o) { return o.ad; }).join(', ') + ' için ' + A.kolonVars + ' m alındı.' : '', 'Abonenin katını ya da kolon mesafesini girin.');
    // ana potansiyel dengeleme iletkeni: en büyük koruma iletkeninin yarısı, en az 6 mm² Cu (HD 60364-5-54, 544.1)
    var peK = num(A.peKesit) || 16, esIst = Math.max(6, peK / 2), esG = num(A.anaEsKesit);
    if (esG) ekle('TOPRAKLAMA', 'Ana eşpotansiyel iletkeni kesiti', esG >= esIst ? 'UYGUN' : 'UYARI', esG + ' mm² Cu', 'En az ' + String(esIst).replace('.', ',') + ' mm² (ana topraklama iletkeni ' + peK + ' mm²\'nin yarısı, en az 6 mm²).', 'Kesiti artırın.');
    var hidI = ic.filter(function (o) { return o.hidrofor; }).map(function (o) { return o.ad; });
    s.aboneler.forEach(function (r) { if (hidroforMu(r.girdi)) return; (r.girdiHatlar || []).forEach(function (h) { if (HIDRO_RE.test(h.aciklama)) hidI.push((r.girdi && r.girdi.ad ? r.girdi.ad + ' · ' : '') + h.aciklama); }); });
    if (hidI.length) ekle('BİLGİ', 'Hidrofor', 'UYGUN', hidI.length + ' çıkış', hidI.join(', ') + ': kolon şemasında motor sembolü, 30 mA kaçak akım ve NYY kabloyla çizildi; pompa gövdesi ana PDB\'ye bağlanır.', 'Katı girilmeyen hidrofor sayaç panosunun katında kabul edilir.');
    var tp = s.toprak;
    ekle('TOPRAKLAMA', 'Eşdeğer topraklama direnci Re', !tp.girildi ? 'BİLGİ' : (tp.uygun ? 'UYGUN' : 'UYARI'), tp.girildi ? tp.Re.toFixed(2).replace('.', ',') + ' Ω' : '(temel ölçüleri yok)',
      tp.girildi ? 'Rç ' + tp.Rc.toFixed(2).replace('.', ',') + ' · Ri ' + tp.Ri.toFixed(2).replace('.', ',') + ' · Rt ' + tp.Rt.toFixed(2).replace('.', ',') + ' Ω (paralel) · ' + (tp.sinirElle ? 'sınır ' + tp.sinir + ' Ω' : 'RA·IΔn = ' + tp.Ut.toFixed(2).replace('.', ',') + ' V ≤ 50 V koşulu (ETTY md. 8)') : 'Temel şeridi ya da çevre iletkeni uzunluğu (veya temel eni ve boyu) girilince hesaplanır.', 'Proje sekmesi > Topraklama hesabı: çubuk sayısını, çevre iletkenini artırın ya da özdirenci kontrol edin.');
    var ay = s.aydin, tic = ic.filter(function (o) { return o.cins === 'TİCARETHANE'; }), ayEk = ay.satirlar.filter(function (r) { return !r.tamam; });
    if (tic.length || ay.satirlar.length) ekle('AYDINLATMA', 'Aydınlatma hesabı raporu', ay.tamam.length && !ayEk.length ? 'UYGUN' : (tic.length && !ay.tamam.length ? 'UYARI' : 'BİLGİ'),
      ay.tamam.length ? ay.tamam.length + ' mahal · ' + ay.n + ' armatür · ' + Math.round(ay.P) + ' W' : '(girilmedi)',
      ayEk.length ? 'Eksik: ' + ayEk.map(function (r) { return r.mahal + ' (' + r.eksik.join(', ') + ')'; }).join('; ') : (tic.length && !ay.tamam.length ? 'Ticarethane abonesi var (' + tic.map(function (o) { return o.ad; }).join(', ') + '); SEDAŞ ticarethane projelerinde aydınlatma hesabı raporu ister.' : ''),
      'Hesaplar sekmesi > Aydınlatma hesabı bölümünde mahalleri girin.');
    var sarj = [];
    s.aboneler.forEach(function (r) { var n = r.hatlar.filter(function (h) { return sarjMi(h.tur); }).length; (r.altlar || []).forEach(function (al) { n += al.hatlar.filter(function (h) { return sarjMi(h.tur); }).length; }); if (n) sarj.push(r.girdi.ad + ' (' + n + ')'); });
    if (sarj.length) ekle('LİNYE', 'Elektrikli araç şarj ünitesi koruması', 'BİLGİ', sarj.length + ' abone', sarj.join(', '),
      'Her şarj noktası ayrı linyeden beslenmeli; 30 mA Tip B ya da Tip A + 6 mA DC algılamalı kaçak akım koruma kullanılmalı (TS HD 60364-7-722).');
    var pd = num(A.panoDerinlik);
    if (ic.length) {
      ekle('SAYAÇ', 'Sayaç panosu derinliği', pd && pd < 25 ? 'KRİTİK' : 'UYGUN', (pd || 25) + ' cm', pd && pd < 25 ? 'Girilen derinlik 25 cm\'den az.' : 'Sayaç bölmeleri üç fazlı/kombi sayaç azami ölçüsüne (20 x 28 cm) göre çizilir.',
        'SEDAŞ: pano derinliği en az 25 cm olmalı (Kablo Bacası ve Enerji Odası Esasları).');
      ekle('SAYAÇ', 'Akıllı sayaç (PRO / EKO)', 'BİLGİ', s.akilli.pro + ' PRO · ' + s.akilli.eko + ' EKO', s.akilli.n >= 4 ? s.akilli.n + ' sayaç / 11 = ' + s.akilli.pro + ' PRO (yukarı yuvarlanır); diğerleri PRO üzerinden haberleşen EKO.' : '4\'ten az sayaç: her sayaç PRO kabul edildi.',
        'EPDK Akıllı Sayaç Usul ve Esasları (RG 05.12.2025, 33098); 01.03.2026 sonrası yeni sayaç tesislerinde zorunlu.');
    }
    var kaMin = ic.filter(function (o) { return kaSayi(o.kA) < 10; });
    if (kaMin.length) ekle('KISA DEVRE', 'Sayaç öncesi sigorta 10 kA altında', 'UYARI', kaMin.length + ' abone', kaMin.map(function (o) { return o.ad + ' (' + o.kA + ')'; }).join(', '),
      'Elektrik İç Tesisleri Yönetmeliği md. 52/d-viii: kolon hatlarını koruyan kesicilerin kısa devre kesme kapasitesi en az 10 kA olmalıdır.');
    if (s.kaynak.bilinmiyor) ekle('KISA DEVRE', 'Kesme kapasitesi (ana / abone)', 'BİLGİ', 'kaynak bilinmiyor', 'Trafo gücü ya da şebeke Ik3 girilmedi: kısa devre akımı hesaplanamadı, yönetmelik asgari / varsayılan değerleri yazıldı (giriş ' + (an.kA || A.anaKA) + ', sayaç öncesi ' + (ic[0] ? ic[0].kA : A.aboneKA) + ').',
      'Besleyen dağıtım trafosunun gücünü (kVA) ya da SEDAŞ\'ın bildirdiği Ik3 değerini Proje > Şebeke ve kısa devre bölümüne girin.');
    else {
      var ik = s.kaynak.ikPano, ikA = s.kaynak.ikKaynak, aOK = !an.sigortaVar || kaSayi(an.kA) >= ikA, bOK = ic.every(function (o) { return kaSayi(o.kA) >= ik; });
      ekle('KISA DEVRE', 'Kesme kapasitesi (ana / abone)', aOK && bOK ? 'UYGUN' : 'KRİTİK', 'Ik3 = ' + ikA.toFixed(2).replace('.', ',') + ' / ' + ik.toFixed(2).replace('.', ',') + ' kA',
        (an.sigortaVar ? 'Bina girişi ana kompakt: Ik3 ' + ikA.toFixed(2).replace('.', ',') + ' kA, kesme kapasitesi ' + an.kA + (aOK ? ' uygun' : ' YETERSİZ') + ' | ' : '') + 'Sayaç önü (pano): Ik3 ' + ik.toFixed(2).replace('.', ',') + ' kA, kesme kapasitesi ' + (ic[0] ? ic[0].kA : A.aboneKA) + (bOK ? ' uygun' : ' YETERSİZ'),
        'Kesme kapasitesi, cihazın bulunduğu noktadaki en büyük kısa devre akımından küçük olamaz (EİTY md. 57/b-2, TS HD 60364-4-43). En az ' + (function () { var i = sec(ICU, ik); return i == null ? '>100' : ICU[i]; })() + ' kA seçin (Proje > Şebeke ve kısa devre).');
      if (ik > 10) ekle('KISA DEVRE', 'Sayaç panosunda Ik3 > 10 kA', 'UYARI', ik.toFixed(2).replace('.', ',') + ' kA', 'Ev tipi otomatik sigortalar (TS EN 60898-1) genellikle 6-10 kA\'dır; bu panoda sayaç öncesi için ' + (ic[0] ? ic[0].kA : '') + ' gerekir.',
        'Sayaç öncesinde kompakt şalter (TS EN 60947-2) ya da NH bıçaklı sigorta kullanın veya üretici tablosuna göre artçı (back-up) koruma uygulayın.');
    }
    return K;
  }

  var api = { hesapla: hesapla, hidroforMu: hidroforMu, HIDRO_RE: HIDRO_RE, AYAR: AYAR, KATLAR: KATLAR, ACIKLAMALAR: ACIKLAMALAR, CINSLER: CINSLER.map(function (c) { return c[0]; }),
    KABLOLAR: Object.keys(KABLO), BINA_CINSLERI: BINA_CINSLERI, turBul: turBul, TUR: TUR, aydE: aydE, AYD_E: AYD_E, aydinlatma: aydinlatma, katKatlari: katKatlari, katMesafe: katMesafe, sigCoz: sigCoz, AGB_KESIT: AGB_KESIT, AGB_TUR: AGB_TUR, SNT_TUR: SNT_TUR, sntVarsayilan: sntVarsayilan, kesitKod: kesitKod, YK_C: YK_C, YK_SEV: YK_SEV, IZ: IZ, KESIT: KESIT, VATAN_YVV: VATAN_YVV, VATAN_YAVV: VATAN_YAVV };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanHesap = api;
})(this);
