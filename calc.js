/* Tüelsan proje hesap motoru - Excel şablonu v35 formüllerinin JavaScript karşılığı.
   Saf fonksiyon: hesapla(proje) -> sonuç. Arayüzden bağımsız (node ile test edilir). */
(function (root) {
  'use strict';
  // Katsayılar, sınırlar ve tablolar kurallar.js'te kaynağıyla birlikte tutulur (TuelsanKural). Burada yalnız proje seçenekleri.
  var KR = typeof module !== 'undefined' ? require('./kurallar.js') : root.TuelsanKural;
  var AYAR = Object.assign({
    dosemeYontemi: 'C', izKatsayi: 1, kabloKolon: 'Nya', kabloAna: 'NYY', cOtomat: 10, bOtomat: 5, xKablo: 0.08,
    panoKat: 'Zemin', cosKullan: true, ik3: 0, trafoKVA: 0, uk: 0, pk: 0, peKesit: '', peDoseme: ''
  }, KR.ayar('SEDAŞ'));
  var SIGORTA = KR.tablo('sigorta.kademe');
  var KOMPAKT = KR.tablo('kompakt.kademe');
  var CT = KR.tablo('akim.trafo');
  var KESIT = KR.tablo('kesit.kolon');
  var PE = KR.tablo('kesit.pe');
  var IZ = KR.tablo('kablo.iz');   // Vatan Kablo; kolon havada, ana besleme toprakta: sütun 1..8
  var VATAN_YVV = KR.tablo('kablo.vatan.yvv'), VATAN_YAVV = KR.tablo('kablo.vatan.yavv');
  var KABLO = KR.tablo('kablo.tip');
  // v194: kolon hattı Nya/NYAF ise (boruda tek damarlı) Iz = B1 değeri; diğer kablolarda Vatan NYY/NAYY "havada" sütunları (IZ)
  var IZ_NYA = KR.tablo('kablo.iz.nya');
  function nyaMi(kablo) { return /^NYA/i.test(String(kablo || '').trim()); }
  // v195: EİTY md. 57 a.3 — yapı bağlantı kutusu → tüketici toplam ΔU (aydınlatma/priz %1,5, motor %3). Kolon kesiti, linyelere kalan paya göre seçilir:
  // kolon hedefi = min(her linye yolu: sınır − linye ΔU [− alt pano besleme ΔU]) (ana besleme dahilse o da düşülür); en az %0,3, en çok A.duKolon
  function kolonHedef(r, A, anaDu) {
    // linyeler kolona A.duKolonMin'den (varsayılan %0,7) az pay bırakıyorsa önce sınırı belirleyen linyenin kesiti büyütülür (2,5 → 4 → 6 → 10 → 16 mm²); kolonu 25–35 mm²'ye çıkarmaktan ucuzdur
    var mn = num(A.duKolonMin) > 0 ? num(A.duKolonMin) : 0.7, n0b = (r.girdi && r.girdi.hatlar || []).length;
    for (var it = 0; it < 12; it++) {
      var enk = null, pay = Infinity, ADIM, yeni;
      (r.hatlar || []).forEach(function (h, hi) {
        if (hi >= n0b || h.altPano || h.barali || !(h.du > 0)) return;   // baralı panodan çıkan şarj hattı kolondan geçmez
        var p = (motorMu(h.tur) ? A.duMotor : A.duKumulatif) - h.du - (anaDu || 0);
        if (p < pay) { pay = p; enk = h; }
      });
      if (!enk || pay >= mn) break;
      ADIM = [2.5, 4, 6, 10, 16]; yeni = ADIM.filter(function (q) { return q > enk.linyeKesit + 1e-9; })[0];
      if (!yeni) break;
      enk.du = enk.du * enk.linyeKesit / yeni; enk.linyeKesit = yeni; enk.kesitDU = true;
      if (r.enKotu && r.hatlar[r.enKotu.i] === enk) { r.enKotu.du = enk.du; r.enKotu.S = yeni; }
    }
    var h0 = A.duKolon, n0 = (r.girdi && r.girdi.hatlar || []).length, hed = Infinity;
    (r.hatlar || []).forEach(function (h, hi) {
      if (h.altPano || h.barali || !(h.du > 0)) return;
      hed = Math.min(hed, (motorMu(h.tur) ? A.duMotor : A.duKumulatif) - h.du - (anaDu || 0));
    });
    (r.altlar || []).forEach(function (al, ai) {
      var hb = r.hatlar[n0 + ai]; if (!hb || al.barali || !(hb.du > 0)) return;
      (al.hatlar || []).forEach(function (h2) { if (h2.du > 0) hed = Math.min(hed, (motorMu(h2.tur) ? A.duMotor : A.duKumulatif) - hb.du - h2.du - (anaDu || 0)); });
    });
    if (!isFinite(hed)) return h0;
    return Math.max(0.3, Math.min(h0, hed));
  }
  // v195: EİTY md. 18 seçicilik — otomatik sayaç önü sigortası: yük akımı, en büyük linye sigortasından iki kademe (daire panosu girişi araya girer)
  // ve alt pano besleme sigortasından bir kademe büyük
  function sayacSigortaOto(I, r) {
    var STD = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250];
    var ust = function (v) { for (var i = 0; i < STD.length; i++) if (STD[i] > v + 1e-9) return STD[i]; return null; };
    var hs = 0, altS = 0; (r && r.hatlar || []).forEach(function (h) { var s = +h.sigorta || 0; if (h.altPano || h.barali) altS = Math.max(altS, s); else hs = Math.max(hs, s); });
    var q = sec(SIGORTA, roundup(I)), sg = q == null ? null : SIGORTA[q];
    // v252 (kullanıcı onayı): daire panosu girişi de yük akımından küçük olamaz (I_B ≤ I_n, TS HD 60364-4-43 md. 433.1); sayaç önü ondan bir kademe büyüktür (EİTY md. 18)
    var pG = num(I) > 0 ? ust(num(I) - 2e-9) : null;
    var alt = Math.max(hs ? ust(ust(hs)) || 0 : 0, altS ? ust(altS) || 0 : 0, pG ? ust(pG) || 0 : 0);
    if (sg != null && alt > sg) { var q2 = sec(SIGORTA, alt); sg = q2 == null ? sg : SIGORTA[q2]; }
    return sg;
  }
  function izSicaklikF(t) {
    var T = [[10, 1.22], [15, 1.17], [20, 1.12], [25, 1.06], [30, 1.00], [35, 0.94], [40, 0.87], [45, 0.79], [50, 0.71], [55, 0.61], [60, 0.50]];
    t = num(t); if (!(t > 0)) return 1; if (t <= 10) return 1.22; if (t >= 60) return 0.5;
    for (var i = 1; i < T.length; i++) if (t <= T[i][0]) { var a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); }
    return 1;
  }
  function izGrupF(n) {
    var G = [[1, 1], [2, 0.80], [3, 0.70], [4, 0.65], [5, 0.60], [6, 0.57], [7, 0.54], [8, 0.52], [9, 0.50], [12, 0.45], [16, 0.41], [20, 0.38]];
    n = Math.round(num(n)); if (!(n > 1)) return 1; var f = 0.38;
    for (var i = 0; i < G.length; i++) if (n <= G[i][0]) { f = G[i][1]; break; }
    return f;
  }
  function izSutun(kablo, c) { return nyaMi(kablo) && (c === 1 || c === 2) ? IZ.map(function (z, i) { return IZ_NYA[i] ? IZ_NYA[i][c] : 0; }) : IZ.map(function (z) { return z[c - 1]; }); }
  // 'Asma Kat' (v134): zemin katın içinde ara döşeme. Tekrarlı kat sıralarına ve kat mesafesine yalnız projede kullanılıyorsa girer (katKatlari, katMesafe).
  var KATLAR = ['Bodrum 2', 'Bodrum 1', 'Bodrum', 'Zemin', 'Asma Kat'];
  for (var i = 1; i <= 20; i++) KATLAR.push(i + '. Kat');
  KATLAR.push('Çatı');
  var LINYE_SIG = KR.tablo('linye.sigorta'), LINYE_KESIT = KR.tablo('linye.kesit');
  var KA = KR.tablo('ka.mcb'), KA10 = KA.map(function (x) { return Math.round(x * 10); });
  var ICU = KR.tablo('ka.icu'), KA_SAYAC = KR.tablo('ka.sayac.taban');
  // Kesme kapasitesi (kA): elle girilmişse o; değilse kısa devre akımına göre standart kademe (varsayılandan küçük olmaz)
  // daire panosu linye otomatları (TS EN 60898-1): piyasada konut tipi 6 kA standart; daire panosundaki Ik bundan büyükse bir üst kademe.
  // Elle girilmişse (Proje > Şebeke ve kısa devre) o kullanılır.
  var MCB_KA = KR.tablo('ka.mcb'), MCB_TABAN = KR.tablo('ka.mcb.taban');
  function linyeKA(o, A, ks) {
    var g = num(A.linyeKA); if (g > 0) return g;
    var ik = o.ik != null ? o.ik / 1000 : 0, taban = MCB_TABAN;
    for (var i = 0; i < MCB_KA.length; i++) if (MCB_KA[i] >= Math.max(ik, taban) - 1e-9) return MCB_KA[i];
    return 25;
  }
  function kesmeKA(girilen, varsayilan, ik, taban, sig) {
    if (girilen != null && String(girilen).trim() !== '') return { v: /kA/i.test(String(girilen)) ? String(girilen) : String(girilen).trim() + 'kA', oto: false };
    // sigorta büyüklüğüne göre kademe: 32 A ve altı 6 kA, 40 A 10 kA; o noktadaki kısa devre akımı daha büyükse ona göre yükselir
    var kur = sig > 0 && sig <= 40 ? KA_SAYAC : null;   // v173: md. 52/d-viii asgari 10 kA
    if (kur != null) { var i0 = ik > 0 ? sec(ICU, ik) : null, g0 = ik > 0 ? (i0 == null ? null : ICU[i0]) : 0; return { v: g0 == null ? '>100kA' : Math.max(kur, g0) + 'kA', oto: true, gerek: g0 || null }; }
    if (!(ik > 0)) return { v: varsayilan, oto: false };
    var i = sec(ICU, ik), g = i == null ? null : ICU[i], d = taban || kaSayi(varsayilan);   // hesap varsa taban: EİTY md. 52/d-viii asgari 10 kA
    return { v: g == null ? '>100kA' : Math.max(g, d) + 'kA', oto: true, gerek: g };
  }
  var TRAFO = KR.tablo('trafo.liste');
  var TUR = KR.tablo('linye.tur');   // anahtar, sorti sütunu, W/sorti, sabit güç, sigorta, eşik, eşikte sigorta, eğri
  // Elektrikli araç şarj ünitesi: sigorta etiket akımından (230 V / 3x400 V): 3,7 kW 16 A · 7,4 kW 32 A · 11 kW 3x16 A · 22 kW 3x32 A
  var SARJ_SIG = KR.tablo('sarj.sigorta');
  function sarjAkim(guc, rst) { return rst ? guc / (Math.sqrt(3) * 400) : guc / 230; }
  function motorMu(t) { return t >= 0 && ['Motor', 'Kompresör', 'Lift', 'Hidrofor'].indexOf(TUR[t][0]) >= 0; }
  function sarjMi(t) { return t >= 0 && TUR[t][0] === 'Şarj'; }
  var ACIKLAMALAR = ['Priz', 'Aydınlatma', 'Fırın', 'Bulaşık Makinesi', 'Lift', 'Buzdolabı Kompresörü', 'Çamaşır Makinesi', 'Klima', 'Kombi', 'Elektrikli Isıtıcı',
    'Ocak', 'Termosifon', 'Kurutma Makinesi', 'Motor', 'Kompresör', 'Şarj Ünitesi (EV)', 'Hidrofor'];
  var CINSLER = KR.tablo('cins.katsayi');
  // v170: konut talep gücü = 60/40 dilimi; md. 57 a.2: konutlarda eşzamanlı yük 3 kW'dan az olamaz (ayar konutMinTalep, 0 = kapalı)
  // v186: gerilim düşümünde bakır için yönetmelik değeri (EİTY md. 57 a.3: X = 50); alüminyum ve özel değerler olduğu gibi kalır. Kısa devre hesabı A.k (20 °C) ile sürer.
  function duK(k, A) { var f = num(A.kDu); return f > 0 && Math.abs(num(k) - num(A.k)) < 1e-9 ? f : k; }
  function konutTalep(k, A) { var t = k <= A.konutDilim ? k * A.konutK1 : A.konutDilim * A.konutK1 + (k - A.konutDilim) * A.konutK2, mn = num(A.konutMinTalep); return k > 0 && mn > 0 ? Math.max(t, mn) : t; }
  var GN = KR.tablo('esz.konut.gn');   // 3–5: %45 … 56–61: %24 (çizelgedeki değerler; 61 üstünde son değer)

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
  var AYD_KADEME = KR.tablo('esz.isyeri.ayd');
  var PRIZ_KADEME = KR.tablo('esz.isyeri.priz');
  var ASANSOR_K = KR.tablo('esz.asansor'), AKILLI = KR.tablo('sayac.akilli');
  function kademe(w, t) {   // t: [[üst sınır (W) ya da null = kalan, katsayı], ...]
    var kalan = w, top = 0, onceki = 0;
    for (var i = 0; i < t.length && kalan > 0; i++) { var d = t[i][0] == null ? kalan : Math.min(kalan, t[i][0] - onceki); top += d * t[i][1]; kalan -= d; onceki = t[i][0]; }
    return top;
  }
  function asansorKat(A) { var b = A && A.binaCinsi; return ASANSOR_K[b] != null ? ASANSOR_K[b] : ASANSOR_K['diğer']; }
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
      var cosH = tr && tr[7] === 'C' ? 0.8 : (num(A.cos) || 0.8), Ih = fazG === 'RST' ? guc / (Math.sqrt(3) * A.U3 * cosH) : guc / (A.U1 * cosH);
      var ii = sec(LINYE_SIG, Ih - 1e-9); sigAkim = ii == null ? LINYE_SIG[LINYE_SIG.length - 1] : LINYE_SIG[ii];
      sigOto = Math.max(sigOto || 0, sigAkim);
    }
    var sig = sc ? sc.A : sigOto;
    var egriOto = tr ? tr[7] : 'B';
    var egri = !bos(h.egri) ? String(h.egri).toUpperCase() : egriOto;
    return { tur: t, sarj: sarjMi(t), adet: adet, adetOto: bos(h.adet) && adetOto != null, guc: guc, gucOto: bos(h.guc) && gucOto != null,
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
    var asma = String(t && t.tip) === 'Asma' || (t && t.bas) === ASMA;   // asma kat yalnız kendisi için tanımlanınca sayılır
    for (var i = i0, k = 0; k < n; i += yon) { if (i < 0 || i >= KATLAR.length) break; if (KATLAR[i] === ASMA && !asma) continue; out.push(KATLAR[i]); k++; }
    return out;
  }
  var KY_AKTIF = null;   // hesap sırasında kat yükseklikleri: { katAdı: m }
  function katYukHarita(katlar) { var m = {}; (katlar || []).forEach(function (t) { var y = num(t.yuk); if (y > 0) katKatlari(t).forEach(function (k) { m[k] = y; }); }); return m; }
  // iki kat arasındaki düşey mesafe: aradaki her katın kendi yüksekliği (tanım yoksa genel kat yüksekliği)
  // Asma kat (v134): döşemesi zeminden h_asma yukarıda (kat tanımında Asma tipinin yüksekliği; yoksa zemin kat yüksekliğinin yarısı, varsayım).
  // Zemin → Asma = h_asma, Asma → 1. Kat = H_zemin − h_asma; böylece Zemin → 1. Kat yine H_zemin. Asma kullanılmayan projede sonuç önceki ile aynı.
  var ASMA = 'Asma Kat';
  function katMesafe(k1, k2, A) {
    var i1 = katIndeks(k1), i2 = katIndeks(k2); if (i1 < 0 || i2 < 0) return null;
    var h = function (k) { var y = KY_AKTIF && KY_AKTIF[k]; return y > 0 ? y : num(A.katYuk); };
    if (k1 !== ASMA && k2 !== ASMA) {
      var lo = Math.min(i1, i2), hi = Math.max(i1, i2), L = 0;
      for (var i = lo; i < hi; i++) { if (KATLAR[i] === ASMA) continue; L += h(KATLAR[i]); }
      return L;
    }
    if (k1 === ASMA && k2 === ASMA) return 0;
    var diger = k1 === ASMA ? k2 : k1, hZ = h('Zemin'), hA = KY_AKTIF && KY_AKTIF[ASMA] > 0 ? Math.min(KY_AKTIF[ASMA], hZ) : hZ / 2;
    var dZ = katMesafe('Zemin', diger, A), iD = katIndeks(diger), iZ = katIndeks('Zemin');
    return iD <= iZ ? dZ + hA : Math.abs(dZ - hA);   // diğer kat zemin ya da altında: asmaya zeminden yukarı; üstünde: zeminden fark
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
      // v170: md. 52 d-ix/x linye en az 2,5 mm². v197: aydınlatma linyesi kesiti ayrı ayar (aydLinyeKesit, SEDAŞ uygulaması 1,5 mm²; sapma Kontrol'de UYARI)
      var aydK0 = num(A.aydLinyeKesit) || num(AYAR.aydLinyeKesit), minK = (h.tur === 8 && aydK0 > 0) ? aydK0 : (num(A.linyeMinKesit) || 0);
      var S = h.altPano ? h.altPano.kesit : Math.max(si == null ? 2.5 : LINYE_KESIT[si], minK);
      var L = h.mesafe != null ? h.mesafe : num(A.linyeVars);
      h.linyeKesit = S; h.L = L;
      h.du = (h.fazGirilen === 'RST' ? 100 : 200) * h.guc * L / (duK(A.k, A) * S * (h.fazGirilen === 'RST' ? A.U3 * A.U3 : A.U1 * A.U1));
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
  var ALT_SIG = KR.tablo('alt.sigorta'), ALT_KESIT = KR.tablo('alt.kesit');   // v186: tablolar kurallar.js'te
  function katNoC(k) { return (typeof module !== 'undefined' ? require('./veri.js') : root.TuelsanVeri).katNumara(k); }   // v135: tek kat numarası fonksiyonu veri.js'te

  function ustKat(k) { var n = katNoC(k); if (n == null || n >= 99) return k || ''; n = Math.floor(n) + 1; return n === 0 ? 'Zemin' : n < 0 ? (-n) + '. Bodrum' : n + '. Kat'; }
  function altBesleme(kurulu, A, zorlaRST, elleSig, elleKesit) {
    var rst = zorlaRST || kurulu > (num(A.altMonoSinir) > 0 ? num(A.altMonoSinir) : 9000);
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
    // v193: elektrikli araç şarj ünitesi eş zamanlılık 1 ile ayrı eklenir (TS HD 60364-7-722, yük yönetimi yoksa); konut 60/40 ya da cins katsayısı yalnız diğer yüklere
    var sarjTop = function (hs) { return hs.reduce(function (s2, h) { return s2 + (h.sarj && !h.altPano && h.guc > 0 ? h.guc : 0); }, 0); };
    var talepAyir = function (kur, sj) { var dig = Math.max(0, kur - sj); return (dig > 0 ? (cins === 'KONUT' ? konutTalep(dig, A) : dig * cinsKat(cins, A)) : 0) + sj; };
    altlar.forEach(function (al) { al.sarjKurulu = sarjTop(al.hatlar || []); });
    var sarjKurulu = sarjTop(p.hatlar) + altlar.reduce(function (s2, al) { return s2 + al.sarjKurulu; }, 0);
    var talep = talepAyir(kurulu, sarjKurulu);
    var isyeri = null;
    if (cins === 'TİCARETHANE' && kurulu > 0) {
      isyeri = isyeriTalep(p.hatlar.concat(altlar.reduce(function (a, al) { return a.concat(al.hatlar); }, [])), A);
      talep = isyeri.talep;
    }
    // alt pano beslemesi bir kolon hattıdır (EİTY md. 3 a.9): gerilim düşümü eşzamanlı (talep) güçle hesaplanır (md. 57 a.2);
    // konutta 8 kW'a kadar %60, kalanı %40; diğer cinslerde cins katsayısı. Sigorta ve kesit seçimi kurulu güçle kalır (güvenli taraf).
    altlar.forEach(function (al, k) {
      var hb = p.hatlar[(ab.hatlar || []).length + k]; if (!hb || !(hb.guc > 0) || !hb.linyeKesit) return;
      var kur = al.kurulu || 0, sj = al.sarjKurulu || 0, dg = Math.max(0, kur - sj);
      var tal = (cins === 'KONUT' ? (dg <= A.konutDilim ? dg * A.konutK1 : A.konutDilim * A.konutK1 + (dg - A.konutDilim) * A.konutK2) : dg * cinsKat(cins, A)) + sj;
      var rst = hb.fazGirilen === 'RST';
      hb.gucKurulu = hb.guc; hb.gucTalep = tal;
      hb.du = (rst ? 100 : 200) * tal * hb.L / (duK(A.k, A) * hb.linyeKesit * (rst ? A.U3 * A.U3 : A.U1 * A.U1));
    });
    // v205: şarj istasyonu daire panosundan değil, sayaç çıkışındaki baralı panodan beslenir (SEDAŞ ret yazısı, Aralık 2026).
    // Doğrudan şarj linyesi ve bütün yükü şarj olan alt pano baralı panoya geçer; abonede başka yük yoksa abonenin panosu zaten baralı panodur (baraliTek).
    var n0B = (ab.hatlar || []).length, yukB = function (h) { return h.guc > 0; };
    altlar.forEach(function (al) { var y = (al.hatlar || []).filter(yukB); al.sarjPano = y.length > 0 && y.every(function (h) { return h.sarj; }); al.sarjKarma = !al.sarjPano && y.some(function (h) { return h.sarj; }); });
    var barMi = function (h, j) { return yukB(h) && (h.altPano ? !!(altlar[j - n0B] || {}).sarjPano : !!h.sarj); };
    var barVar = p.hatlar.some(barMi), digVar = p.hatlar.some(function (h, j) { return yukB(h) && !barMi(h, j); }), barali = null, daire = null;
    if (barVar && digVar) {
      var bk = 0, fzB = { R: 0, S: 0, T: 0 };
      p.hatlar.forEach(function (h, j) { h.barali = barMi(h, j); if (h.altPano) altlar[j - n0B].barali = h.barali; if (!h.barali) return; bk += h.guc; if (h.faz === 'RST') { fzB.R += h.guc / 3; fzB.S += h.guc / 3; fzB.T += h.guc / 3; } else if (fzB[h.faz] != null) fzB[h.faz] += h.guc; });
      daire = { kurulu: kurulu - bk, talep: Math.max(0, talep - bk), faz: { R: Math.max(0, p.faz.R - fzB.R), S: Math.max(0, p.faz.S - fzB.S), T: Math.max(0, p.faz.T - fzB.T) } };
      barali = { kurulu: bk, talep: bk, enKotu: null };
    }
    // gerilim düşümü: alt panodaki en kötü hat, besleme hattıyla toplanır
    var enKotu = p.enKotu;
    if (barali) {   // daire yolu (kolon + linye) ile şarj yolu (baralı pano + şarj hattı) ayrı değerlendirilir
      enKotu = null; var enB = null;
      p.hatlar.forEach(function (h, i) {
        if (h.altPano || !(h.guc > 0) || h.du == null) return;
        var q = { du: h.du, guc: h.guc, L: h.L, S: h.linyeKesit, i: i, rst: h.fazGirilen === 'RST', tur: h.tur };
        if (h.barali) { q.ad = (girdi[i] || {}).aciklama || 'Şarj ünitesi'; if (!enB || q.du > enB.du) enB = q; }
        else if (!enKotu || q.guc > enKotu.guc || (q.guc === enKotu.guc && q.du > enKotu.du)) enKotu = q;
      });
      altlar.forEach(function (al, k) {
        var hb = p.hatlar[n0B + k]; if (!al.barali || !hb || hb.du == null) return;
        al.hatlar.forEach(function (h2) { if (!(h2.guc > 0) || h2.du == null) return; var t = hb.du + h2.du;
          if (!enB || t > enB.du) enB = { du: t, guc: h2.guc, L: h2.L, S: h2.linyeKesit, rst: h2.fazGirilen === 'RST', tur: h2.tur, ad: al.ad, alt: al.ad, linyeDu: h2.du, besleme: { du: hb.du, guc: hb.guc, L: hb.L, S: hb.linyeKesit, rst: hb.fazGirilen === 'RST' } }; });
      });
      barali.enKotu = enB;
    }
    altlar.forEach(function (al, k) {
      var hb = p.hatlar[(ab.hatlar || []).length + k];
      if (al.barali) return;
      if (al.enKotu && hb && hb.du != null && (!enKotu || al.enKotu.guc > enKotu.guc || (al.enKotu.guc === enKotu.guc && hb.du + al.enKotu.du > enKotu.du))) enKotu = { du: hb.du + al.enKotu.du, guc: al.enKotu.guc, L: al.enKotu.L, S: al.enKotu.S, rst: al.enKotu.rst, tur: al.enKotu.tur, linyeDu: al.enKotu.du, alt: al.ad,
        besleme: { du: hb.du, guc: hb.gucTalep != null ? hb.gucTalep : hb.guc, kurulu: hb.gucKurulu, talepMi: hb.gucTalep != null, L: hb.L, S: hb.linyeKesit, rst: hb.fazGirilen === 'RST' } };
    });
    return { hatlar: p.hatlar, girdiHatlar: girdi, altlar: altlar, kurulu: kurulu, talep: talep, faz: p.faz, dengesizlik: p.dengesizlik, otoDengesizlik: p.otoDengesizlik, elleFaz: p.elleFaz, cins: cins,
      sarjKurulu: sarjKurulu, barali: barali, daire: daire, baraliTek: barVar && !digVar, enKotu: enKotu, asim: p.asim + altlar.reduce(function (s2, al) { return s2 + al.asim; }, 0), isyeri: isyeri,
      cos: cb ? cb[2] : A.cos, toplamSorti: p.hatlar.reduce(function (s2, h) { return s2 + (h.tur >= 0 && TUR[h.tur][1] === 'IŞIK' ? 0 : num(h.adet)); }, 0) };
  }

  // ---------------------------------------------------------------- aydınlatma hesabı (Excel Ek Hesaplar "AYDINLATMA HESABI RAPORU")
  // A = a·b · h = H − 0,5 (girilmediyse) · k = a·b / [h·(a+b)] · n = d·E·A / (Φ·η) yukarı yuvarlanır · d boşsa 1,25
  // E boşsa mahal adına göre önerilen değer (TS EN 12464-1 tipik değerleri)
  var AYD_E = KR.tablo('aydinlatma.E');
  function aydE(mahal) { var t = trLower(mahal), e = null; AYD_E.forEach(function (q) { if (e == null && t.indexOf(q[0]) >= 0) e = q[1]; }); return e; }
  // Kullanım faktörü (UF / η): armatür kataloğunda üretici tablosu varsa oda indeksine (k) ve yansıma katsayılarına göre doğrusal ara değer;
  // yoksa satırdaki η (elle). k tablo aralığı dışındaysa en yakın uç değer kullanılır ve uyarılır (küçük odada η fazla çıkar: armatür az kalabilir).
  var UF_KATALOG = KR.tablo('aydinlatma.uf'), AYD_YANS = KR.tablo('aydinlatma.yansima'), AYD_D = KR.tablo('aydinlatma.d');
  function armaturKatalog(proje) { return UF_KATALOG.concat(((proje && proje.armaturler) || []).filter(function (a) { return a && a.id; })); }
  function ufAra(arm, k, yans) {
    if (!arm || !arm.k || !arm.uf || !(k > 0)) return null;
    var y = yans || AYD_YANS, ri = (arm.yans || []).indexOf(y); if (ri < 0) return { hata: 'tabloda ' + y + ' yansıma satırı yok (' + (arm.yans || []).join(', ') + ')' };
    var K = arm.k, U = arm.uf[ri], uy = '', v;
    if (k <= K[0]) { v = U[0]; if (k < K[0] - 1e-9) uy = 'k = ' + k.toFixed(2).replace('.', ',') + ' tablonun en küçük değerinin (' + K[0] + ') altında: k = ' + K[0] + ' değeri kullanıldı, η fazla çıkabilir; üreticiden küçük k değeri isteyin'; }
    else if (k >= K[K.length - 1]) { v = U[U.length - 1]; if (k > K[K.length - 1] + 1e-9) uy = 'k = ' + k.toFixed(2).replace('.', ',') + ' tablonun en büyük değerinin üstünde: k = ' + K[K.length - 1] + ' değeri kullanıldı (güvenli taraf)'; }
    else for (var i = 1; i < K.length; i++) if (k <= K[i]) { v = U[i - 1] + (U[i] - U[i - 1]) * (k - K[i - 1]) / (K[i] - K[i - 1]); break; }
    return { v: v, uyari: uy, yans: y };
  }
  function aydinlatma(liste, proje) {
    var KAT = armaturKatalog(proje), katBul = function (id) { return KAT.filter(function (a) { return a.id === id; })[0] || null; };
    var sat = (liste || []).map(function (m, i) {
      var a = num(m.a), b = num(m.b), H = num(m.H), hEl = num(m.h) > 0, h = hEl ? num(m.h) : (H > 0 ? H - 0.5 : 0);
      var eOto = bos(m.E) ? aydE(m.mahal) : null, E = !bos(m.E) ? num(m.E) : eOto;
      var d = num(m.d) > 0 ? num(m.d) : AYD_D, arm = m.arm ? katBul(m.arm) : null, uyari = [], kaynak = [];
      var phi = num(m.phi) > 0 ? num(m.phi) : (arm && arm.phi ? arm.phi : 0), W = num(m.W) > 0 ? num(m.W) : (arm && arm.W ? arm.W : 0);
      // oda indeksi: k = A / [h·(a + b)] = 2A / (h·U). Plandan gelen L biçimli odalarda a, b aynı alan ve çevreli eşdeğer dikdörtgen olduğundan formül çevreyle aynıdır.
      var A = a > 0 && b > 0 ? a * b : 0, k = A > 0 && h > 0 ? A / (h * (a + b)) : null;
      var eta = num(m.eta), etaOto = false, etaKaynak = eta > 0 ? 'elle girildi' : '', yans = m.yans || '';
      if (!(eta > 0) && arm && k != null) {
        var u = ufAra(arm, k, yans || null);
        if (u && u.v > 0) { eta = u.v; etaOto = true; yans = u.yans; etaKaynak = arm.ad + ' kullanım faktörü tablosu (' + (arm.uretici || 'kullanıcı kataloğu') + '), k = ' + k.toFixed(2).replace('.', ',') + ', yansıma ' + u.yans.replace(/\./g, ',') + ', doğrusal ara değer'; if (u.uyari) uyari.push(u.uyari); }
        else if (u && u.hata) uyari.push(arm.ad + ': ' + u.hata);
      }
      if (arm && arm.temel === 'lamba') kaynak.push('Kullanım faktörü lamba akısına göre: Φ lamba akısı olmalı' + (arm.phiNot ? ' (' + arm.phiNot + ')' : ''));
      if (eta > 0 && !etaOto) uyari.push('η elle girildi: üretici tablosundan k = ' + (k != null ? k.toFixed(2).replace('.', ',') : '?') + ' için doğrulayın');
      var n = A > 0 && E > 0 && phi > 0 && eta > 0 ? roundup(d * E * A / (phi * eta)) : null;
      var P = n && W > 0 ? n * W : null;
      var eksik = [];
      if (!(A > 0)) eksik.push('a, b'); if (!(h > 0)) eksik.push('H'); if (!(E > 0)) eksik.push('E'); if (!(phi > 0)) eksik.push('Φ'); if (!(eta > 0)) eksik.push('η'); if (!(W > 0)) eksik.push('armatür gücü');
      return { i: i, mahal: m.mahal || ('Mahal ' + (i + 1)), a: a, b: b, H: H, h: h, hOto: !hEl, E: E, eOto: eOto != null, tip: m.tip || (arm ? arm.ad : ''), phi: phi, W: W, eta: eta, etaOto: etaOto, etaKaynak: etaKaynak, yans: yans, arm: arm ? arm.id : '', armAd: arm ? arm.ad : '', shr: arm && arm.shr ? arm.shr : null,
        d: d, dOto: !(num(m.d) > 0), MF: d > 0 ? 1 / d : null, A: A, k: k, n: n, P: P, Eger: n ? n * phi * eta / (d * A) : null, wm2: P && A ? P / A : null, tamam: n != null && P != null, eksik: eksik, uyari: uyari, kaynak: kaynak };
    });
    sat = sat.filter(function (r, k) { var m = liste[k]; return ['mahal', 'a', 'b', 'H', 'h', 'E', 'tip', 'phi', 'W', 'eta', 'arm'].some(function (q) { return !bos(m[q]); }); });   // boş satırlar sayılmaz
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
    // v252 (kullanıcı onayı): topraklama / koruma iletkeni besleme kesitine göre (HD 60364-5-54 Çizelge 54.2: S ≤ 16 → S, 16–35 → 16, > 35 → S/2); örnek paftadaki 6 mm²'den küçük olmaz
    var peH = o.S > 35 ? o.S / 2 : o.S > 16 ? 16 : o.S || 0;
    o.peS = num(Sn.peKesit) > 0 ? num(Sn.peKesit) : [6, 10, 16, 25, 35, 50, 70, 95, 120].filter(function (q) { return q >= Math.max(6, peH) - 1e-9; })[0] || 120; o.peEn = Math.max(6, peH); o.peOk = o.peS >= o.peEn - 1e-9; o.peYazi = '1x' + String(o.peS).replace('.', ',') + ' mm² NYY';
    o.girisA = gA; o.girisYazi = '3x' + gA; o.cikisA = cA; o.cikisYazi = '3x' + cA; o.anaYazi = o.girisYazi;
    o.kakrYazi = !bos(Sn.kakr) ? String(Sn.kakr) : '4x' + Math.max(cA, 32) + 'A'; o.kakrMa = !bos(Sn.kakrMa) ? num(Sn.kakrMa) : 30;
    var x5s = gA > (A.direktSinir || 100); o.sayacYazi = !bos(Sn.sayac) ? String(Sn.sayac) : x5s ? '3x5 A (X5)' : '3x5(100) A';   // gece 2026-12-29: giriş sigortası direkt sayaç sınırını aşınca akım trafolu (X5), abone hesabındaki kuralla aynı
    var sayI = /\((\d+)\)/.exec(o.sayacYazi); o.sayacOk = !(sayI && gA > +sayI[1]);
    // topraklama: Rk = 50 V / Ia (TT sistemi, RA·IΔn ≤ 50 V); tek çubuk Re1 = ρ / (2π·Le) · ln(4·Le / d); n çubuk paralel → Re = Re1 / n
    var tp = { Ia: (o.kakrMa > 0 ? o.kakrMa : 30) / 1000 };
    tp.UL = num(Sn.UL) > 0 ? num(Sn.UL) : 50;   // v195: şantiye / tarım için 25 V seçilebilir
    tp.Rk = tp.UL / tp.Ia; tp.rho = num(Sn.rho) > 0 ? num(Sn.rho) : 100; tp.Le = num(Sn.elL) > 0 ? num(Sn.elL) : 3.5; tp.d = num(Sn.elD) > 0 ? num(Sn.elD) : 20;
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
    if (!o.peOk) o.uyari.push('Topraklama iletkeni (' + o.peS + ' mm²) besleme kesitine göre küçük: en az ' + o.peEn + ' mm² (HD 60364-5-54 Çizelge 54.2)');
    if (!o.sayacOk) o.uyari.push('Giriş sigortası (' + gA + ' A) direkt sayacın en büyük akımından (' + sayI[1] + ' A) büyük: akım trafolu (X5) sayaç gerekir');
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
    // v195: dağıtım tarafı denetimleri (Elektrik Kuvvetli Akım Tesisleri Yönetmeliği md. 46, 58; Elektrik İç Tesisleri Yön. md. 18)
    o.gucYok = !(o.talep > 0);
    if (o.gucYok) o.uyari.push('Talep gücü girilmedi: gerilim düşümü ve akım kontrolü yapılamaz');
    o.yolGecis = G.yolGecis === 'Var';
    o.sartname = [];
    if (o.tip === 'YERALTI') {
      o.sartname.push('Kablo sokak ve alanlarda en az 80 cm, diğer yerlerde en az 60 cm derinliğe gömülür; altında ve üstünde yaklaşık 10 cm elenmiş kum, üstünde tuğla / en az 6 cm beton plaka / plastik koruyucu, koruyucunun yaklaşık 30 cm üstünde en az 10 cm genişlikte ikaz şeridi (EKAT Yön. md. 58 b/11, b/13).');
      if (o.yolGecis) o.sartname.push('Taşıt yolu altında kablo çelik, HDPE ya da beton muhafazalı boru içinde; boru üst kenarı yol yüzeyinden en az 1 m aşağıda (EKAT Yön. md. 58 b/16).');
      o.sartname.push('Telekomünikasyon kablolarıyla en az 30 cm, diğer enerji kablolarıyla en az 7 cm açıklık (EKAT Yön. md. 58 b/14, b/15).');
    } else {
      var Hy = num(G.yukseklik);
      o.sartname.push('Hava hattı iletkenlerinin yerden en küçük yüksekliği (0–1 kV): şehir içi yol 5,5 m, araç geçen arazi 5 m, düz dam 2,5 m, eğik dam 2 m; yalıtılmış hava hattı kablosunda yol ve arazi değerleri 0,5 m azaltılabilir (EKAT Yön. md. 46, Çizelge 8).');
      if (Hy > 0 && Hy < 5) o.uyari.push('Hava hattı yerden yüksekliği ' + Hy + ' m: şehir içi yolda en az 5,5 m (yalıtılmış kabloda 5 m) gerekir (EKAT Yön. md. 46)');
    }
    return o;
  }

  // Jeneratör ve UPS seçimi (Hesaplar sekmesi). Girdi: proje (jen, ups alanları) ve hesap sonucunun toplam talep gücü.
  var JEN_KVA = KR.tablo('jen.kva'), JEN_KALKIS = KR.tablo('jen.kalkis'), JEN_ATS = KR.tablo('jen.ats'), JEN_V = KR.tablo('jen.varsayilan');
  var UPS_KVA = KR.tablo('ups.kva'), AKU_AH = KR.tablo('ups.aku'), UPS_V = KR.tablo('ups.varsayilan');
  function jenUps(proje, toplamTalep) {
    var j = proje.jen || {}, u = proje.ups || {}, n = function (x, d) { var y = parseFloat(String(x == null ? '' : x).replace(',', '.')); return isNaN(y) ? d : y; };
    var Pk = n(j.yuk, +((toplamTalep || 0) / 1000).toFixed(1)), cos = n(j.cos, JEN_V.cos), rez = n(j.rezerv, JEN_V.rezerv) / 100, kd = n(j.duzeltme, 1);
    var Pm = n(j.motor, 0), yv = j.yol || 'Direkt', km = JEN_KALKIS[yv] || JEN_KALKIS['Direkt'], eta = JEN_V.eta, kisa = n(j.kisa, JEN_V.kisa);
    var Ssur = Pk / cos, Sgerek1 = Ssur * (1 + rez) / kd;
    var Skalk = Pm ? (Pk - Pm) / cos + Pm * km / (eta * JEN_V.cosM) : 0, Sgerek2 = Pm ? Skalk / kisa / kd : 0;
    var Sg = Math.max(Sgerek1, Sgerek2), sec = JEN_KVA.filter(function (x) { return x >= Sg - 1e-9; })[0] || null;
    var Ian = sec ? sec * 1000 / (Math.sqrt(3) * 400) : 0, ats = JEN_ATS.filter(function (x) { return x >= Ian; })[0];
    var J = { Pk: Pk, cos: cos, rez: rez, kd: kd, Pm: Pm, yv: yv, km: km, kisa: kisa, Ssur: Ssur, Sgerek1: Sgerek1, Skalk: Skalk, Sgerek2: Sgerek2, Sg: Sg, kva: sec, Ian: Ian, ats: ats, belirleyen: Sgerek2 > Sgerek1 ? 'motor kalkışı' : 'sürekli yük', KALKIS: JEN_KALKIS };
    var Va = n(u.yuk, 0), pf = n(u.pf, UPS_V.pf), urez = n(u.rezerv, UPS_V.rezerv) / 100, t = n(u.sure, UPS_V.sure), Vdc = n(u.vdc, UPS_V.vdc), ev = n(u.verim, UPS_V.verim), dod = n(u.dod, UPS_V.dod);
    var Su = Va / 1000 * (1 + urez), usec = UPS_KVA.filter(function (x) { return x >= Su - 1e-9; })[0] || null;
    var Pw = Va * pf, Ah = Va ? Pw * (t / 60) / (Vdc * ev * dod) : 0, blok = AKU_AH.filter(function (x) { return x >= Ah; })[0], seri = Math.max(1, Math.round(Vdc / 12)), par = 1;
    if (!blok && Ah) { blok = 100; par = Math.ceil(Ah / 100); }
    var U = { Va: Va, pf: pf, rez: urez, t: t, Vdc: Vdc, ev: ev, dod: dod, Su: Su, kva: usec, Pw: Pw, Ah: Ah, blok: blok, seri: seri, par: par };
    return { J: J, U: U };
  }
  function topraklama(A) {
    var rho = num(A.rho) > 0 ? num(A.rho) : 100;
    // Sınır: elle girilmediyse Elektrik Tesislerinde Topraklamalar Yönetmeliği md. 8 (TT sistemi): RA · IΔn ≤ 50 V
    var idn = Math.max(A.anaSigortaDurum !== 'yok' ? kaSayi(A.anaKAR) : 0, kaSayi(A.karYeni), kaSayi(A.karMevcut)) / 1000 || 0.03;
    var elle = num(A.toprakSinir) > 0;
    var t = { rho: rho, UL: 50, IdN: idn, sinirElle: elle, sinir: elle ? num(A.toprakSinir) : 50 / idn, h: num(A.gomulme) > 0 ? num(A.gomulme) : 0.8, a: num(A.temelA), b: num(A.temelB) };
    t.A = t.a > 0 && t.b > 0 ? t.a * t.b : 0;
    // çubuk
    t.rhoC = num(A.rhoCubuk) > 0 ? num(A.rhoCubuk) : rho; t.lc = num(A.cubukL) > 0 ? num(A.cubukL) : 1.5;   // v256: kolon şemasındaki ve topraklama planındaki çubukla aynı (önce 3,5 m idi, çizimlerde 1,5 m yazıyordu)
    t.dc = num(A.cubukD) > 0 ? num(A.cubukD) : 20;
    t.n = A.cubukN == null || A.cubukN === '' ? 4 : Math.max(0, Math.round(num(A.cubukN)));
    t.Rc1 = t.n > 0 ? t.rhoC / (2 * Math.PI * t.lc) * Math.log(4 * t.lc / (t.dc / 1000)) : 0;
    t.Rc = t.n > 0 ? t.Rc1 / t.n : 0;
    // çevre (halka) iletkeni
    t.rhoI = num(A.rhoCevre) > 0 ? num(A.rhoCevre) : rho; t.li = num(A.cevreL); t.di = num(A.cevreD) > 0 ? num(A.cevreD) : 8;
    t.Ri = t.li > 2 * t.h ? t.rhoI / (2 * Math.PI * t.li) * (Math.log(2 * t.li / (t.di / 1000)) + Math.log(t.li / (2 * t.h))) : 0;
    // temel topraklaması şeridi
    t.rhoT = num(A.rhoTemel) > 0 ? num(A.rhoTemel) : rho; t.ltPlan = !(num(A.temelL) > 0) && num(A.temelPlan) > 0;   // v259: elle boy yoksa çizimden ölçülen
    t.lt = num(A.temelL) > 0 ? num(A.temelL) : t.ltPlan ? num(A.temelPlan) : (t.A ? 2 * (t.a + t.b) : 0); t.ltOto = !(num(A.temelL) > 0) && !t.ltPlan && t.lt > 0;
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
    var KPROF = KR.profil(proje.bolge).id, A = Object.assign({}, AYAR, KR.ayar(KPROF), proje.ayar || {});
    // v195: kolon Iz düzeltmesi TS HD 60364-5-52 — ortam sıcaklığı (Çizelge B.52.14, PVC, 30 °C referans) × gruplama (B.52.17, boru/demet içinde devre sayısı)
    A.izSicaklikF = izSicaklikF(A.izSicaklik); A.izGrupF = izGrupF(A.izGrup);
    A.izKolon = (num(A.izKatsayi) > 0 ? num(A.izKatsayi) : 1) * A.izSicaklikF * A.izGrupF;
    KY_AKTIF = katYukHarita(proje.katlar);
    A.duKumulatif = num(A.duKumulatif) || AYAR.duKumulatif; A.duMotor = num(A.duMotor) || AYAR.duMotor;
    var gucArtisi = proje.tur === 'Güç artışı';
    var abs = (proje.aboneler || []).map(function (ab) { var r = aboneHesapla(ab, A); r.girdi = ab; return r; });
    // Mevcut aboneler (Excel İcmal 45-84 mavi satırları): yükleme tablosu yok, değerler yazıldığı gibi; talep boşsa kuraldan
    var mvs = (proje.mevcutlar || []).filter(function (m) { return !bos(m.ad) || num(m.kurulu) > 0; }).map(function (m) {
      var cins = cinsBilgi(m.cins) ? m.cins : 'KONUT', cb = cinsBilgi(cins), k = num(m.kurulu);
      var t = !bos(m.talep) ? num(m.talep) : (cins === 'KONUT' ? konutTalep(k, A) : k * cinsKat(cins, A));
      return { girdi: m, ix: proje.mevcutlar.indexOf(m), cins: cins, kurulu: k, talep: t, talepYazili: !bos(m.talep), cos: cb ? cb[2] : A.cos };
    });

    // Talep ve Kurulu Güç: cinslere göre toplam, konut g(n)
    var liste = abs.map(function (r) { return { ad: r.girdi.ad, cins: r.cins, kurulu: r.kurulu, talep: r.talep }; })
      .concat(mvs.map(function (r) { return { ad: r.girdi.ad, cins: r.cins, kurulu: r.kurulu, talep: r.talep, mevcut: true }; }));
    (proje.ekYukler || []).forEach(function (e) {
      var cb = cinsBilgi(e.cins || 'DİĞER'), k = num(e.kurulu);
      liste.push({ ad: e.ad, cins: e.cins || 'DİĞER', kurulu: k, talep: (e.cins === 'KONUT') ? konutTalep(k, A) : k * cinsKat(e.cins || 'DİĞER', A), ek: true });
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
      if (!bos(ab.sigorta)) sg = sigCoz(ab.sigorta).A; else sg = sayacSigortaOto(Ik, r) || 0;
      if (sg > enSayac) enSayac = sg;
    });
    mvs.forEach(function (r) {
      var fz = (r.girdi.faz === 'Monofaze' || r.girdi.faz === 'Trifaze') ? r.girdi.faz : (r.talep <= A.monoSinir ? 'Monofaze' : 'Trifaze'), Ik = r.talep / ((fz === 'Monofaze' ? A.U1 : Math.sqrt(3) * A.U3) * (A.cosKullan ? r.cos : 1));
      var sy = kaSayi(String(r.girdi.sigorta || '').replace(/^\s*[13]\s*[xX×]\s*/, '')), q = sec(SIGORTA, roundup(Ik));
      var sg = sy > 0 ? sy : (q == null ? 0 : SIGORTA[q]);
      if (sg > enSayac) enSayac = sg;
    });
    // v165: seçicilik ana ≥ en büyük sayaç önü × oran (varsayılan 1,6; 25 A → 40 A). Kademeler Renard R5 dizisinde 1,6 oranlı (16-25-40-63-100):
    // 63 A, 40 A'nın; 50 A, 32 A'nın 1,6 katı kademesi sayılır (oran 1,56–1,6), bu yüzden %2,5 pay. Oran yoksa / geçersizse eski kural: bir kademe büyük.
    var secOran = num(A.anaSecOran) > 1 ? num(A.anaSecOran) : 0;
    var piSec = null; for (var ki2 = 0; ki2 < KOMPAKT.length; ki2++) if ((sigAkim != null && KOMPAKT[ki2] >= sigAkim) && (secOran ? KOMPAKT[ki2] >= enSayac * secOran * 0.975 : KOMPAKT[ki2] > enSayac)) { piSec = KOMPAKT[ki2]; break; }
    // ana besleme ΔU notu ("Enerji müsaadesinden sonra AG bağlantı hattı projesinde gösterilecektir..."): ruhsat / yeni abonelik paftalarında istenmez, güç artışında istenir; proje bazında elle de seçilir
    ana.duNot = A.duAnaNot === 'Göster' ? true : (A.duAnaNot === 'Gizle' ? false : proje.tur === 'Güç artışı');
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
    var rD = sec(KESIT, roundup(100 * toplamTalep * ana.L / (duK(ana.k, A) * A.U3 * A.U3 * A.duKolon)));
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
      ana.du = ana.kesit ? 100 * toplamTalep * ana.L / (duK(ana.k, A) * ana.kesit * A.U3 * A.U3) : null;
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
      var ab = r.girdi, o = { ad: ab.ad, kurulu: r.kurulu, talep: r.talep, cins: r.cins, durum: (gucArtisi && ab.durum !== 'Mevcut') ? 'Güç artışı' : (ab.durum || 'Yeni') };
      o.baslik = (ab.ad || '') + ' (' + o.durum.toLocaleUpperCase('tr') + (o.durum === 'Güç artışı' ? '' : ' ABONE') + ')';
      if (o.durum === 'Güç artışı') o.baslik = (ab.ad || '') + ' (GÜÇ ARTIŞI)';
      var st = ab.sayacTipi || '';
      o.faz = (st === 'Monofaze' || st === 'Trifaze') ? st : (st === 'Kombi' || st === 'X5' ? 'Trifaze' : (r.talep <= A.monoSinir ? 'Monofaze' : 'Trifaze'));
      var mono = o.faz === 'Monofaze';
      o.I = r.talep / ((mono ? A.U1 : Math.sqrt(3) * A.U3) * (A.cosKullan ? r.cos : 1));
      if (!bos(ab.sigorta)) o.sigorta = sigCoz(ab.sigorta).A;
      else o.sigorta = sayacSigortaOto(o.I, r);
      o.sayacTipi = st || ((!mono && o.sigorta != null && o.sigorta > A.direktSinir) ? 'X5' : o.faz);
      o.sayacAmper = o.sayacTipi === 'X5' ? (function () { var c = sec(CT, roundup(o.sigorta || 0)); return (c == null ? 'X' : CT[c]) + '/5 A'; })()
        : (o.sayacTipi === 'Kombi' ? A.kombiAmper : (mono ? A.sayacAmper : A.sayacAmperTri));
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
      var ri = o.sigorta == null ? null : sec(izSutun(o.kablo, c2), roundup(o.sigorta / (A.izKolon * kb2[0])));
      o.duHedef = kolonHedef(r, A, A.duAnaDahil === 'Evet' ? (ana.du || 0) : 0);
      o.kolonTalep = r.daire ? r.daire.talep : r.talep;   // v205: kolon hattı baralı panodan sonra yalnız daire yükünü taşır (akım, sigorta ve kesit alt sınırı toplam güçle kalır)
      var sd = sec(KESIT, roundup(100 * f * o.kolonTalep * o.L / (duK(o.k, A) * U * U * o.duHedef)));
      o.R = ri == null ? 999 : KESIT[ri]; o.S = sd == null ? 999 : KESIT[sd];
      o.T = al2 ? Math.max(A.minAl, mono ? A.minMono : A.minTri) : (mono ? A.minMono : A.minTri);
      var gerek = Math.max(o.R, o.S, o.T);
      if (!bos(ab.kesit)) { o.kesit = num(ab.kesit); o.kesitYetersiz = o.kesit < gerek; o.gerekenKesit = gerek; }
      else o.kesit = gerek >= 999 ? null : gerek;
      o.belirleyici = o.kesit == null ? '' : (!bos(ab.kesit) ? 'elle girilen kesit' : (o.kesit === o.T && o.R <= o.T && o.S <= o.T ? 'minimum kesit' : (o.S === o.kesit ? 'gerilim düşümü' : 'akım kapasitesi')));
      o.kabloYazi = o.kesit ? kabloYazi(o.faz, o.kesit) + ' ' + o.kablo : 'Kontrol';
      o.Iz = o.kesit && KESIT.indexOf(o.kesit) >= 0 ? izSutun(o.kablo, c2)[KESIT.indexOf(o.kesit)] * A.izKolon * kb2[0] : null;
      o.U = U; o.f = f; o.cos = A.cosKullan ? r.cos : 1;
      o.enKotu = r.enKotu;
      o.du = o.kesit ? 100 * f * o.kolonTalep * o.L / (duK(o.k, A) * o.kesit * U * U) : null;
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
      o.barali = !!r.barali; o.baraliTek = !!r.baraliTek; o.sarjYol = r.barali && r.barali.enKotu ? r.barali.enKotu : null; o.sarjDu = o.sarjYol ? anaDu + o.sarjYol.du : null;
      o.duMotor = !!(r.enKotu && motorMu(r.enKotu.tur)); o.duSinir = o.duMotor ? A.duMotor : A.duKumulatif;   // EİTY md. 57: aydınlatma/priz %1,5, motor %3
      // hesap en büyük yüklü linyeyle yapılır; yükü küçük ama uzun/ince başka bir linye sınırı aşıyorsa Kontrol sekmesi uyarır
      var enL = null, nHat = (ab.hatlar || []).length;
      (r.hatlar || []).forEach(function (h, hi) {
        if (h.altPano || !(h.du > 0) || o.du == null) return;
        var k = (h.barali ? 0 : o.du) + anaDu + h.du, sn = motorMu(h.tur) ? A.duMotor : A.duKumulatif;
        if (!enL || k - sn > enL.k - enL.sinir) enL = { k: k, sinir: sn, ad: ((r.girdiHatlar || [])[hi] || {}).aciklama || 'Hat ' + (hi + 1) };
      });
      (r.altlar || []).forEach(function (al, ai) {
        var hb = r.hatlar[nHat + ai]; if (!hb || !(hb.du > 0) || o.du == null) return;
        (al.hatlar || []).forEach(function (h2, hj) {
          if (!(h2.du > 0)) return;
          var k = (al.barali ? 0 : o.du) + anaDu + hb.du + h2.du, sn = motorMu(h2.tur) ? A.duMotor : A.duKumulatif;
          if (!enL || k - sn > enL.k - enL.sinir) enL = { k: k, sinir: sn, ad: al.ad + ' / ' + ((((ab.altPanolar || [])[ai] || {}).hatlar || [])[hj] || {}).aciklama };
        });
      });
      o.linyeEn = enL; o.linyeAsim = !!(enL && enL.k > enL.sinir + 1e-9 && o.kumulatif != null && o.kumulatif <= o.duSinir + 1e-9);
      // ana bara faz ataması (monofaze aboneleri en az yüklü faza)
      o.atananFaz = mono ? (baraDag[icmalSira] || 'R') : 'RST';
      // v257: monofaze abonenin bütün linyeleri abonenin fazındadır (yükleme tablosu, tek hat şeması, faz toplamları); RST linye olduğu gibi kalır
      if (mono) { [r, r.daire].concat(r.altlar || []).forEach(function (z) { if (!z) return; (z.hatlar || []).forEach(function (h) { if (h.faz && h.faz !== 'RST') h.faz = o.atananFaz; }); if (z.faz) { var fT = (z.faz.R || 0) + (z.faz.S || 0) + (z.faz.T || 0); z.faz = Object.assign({}, z.faz, { R: 0, S: 0, T: 0 }); z.faz[o.atananFaz] = fT; } }); r.dengesizlik = 0; }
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
      o.sayacTipi = o.faz; o.sayacAmper = !bos(m.sayacAmper) ? String(m.sayacAmper) : (mono ? A.sayacAmper : A.sayacAmperTri);
      o.x5Gerekir = o.sigorta != null && !mono && o.sigorta > A.direktSinir;
      if (!bos(m.mesafe)) { o.L = num(m.mesafe); o.Lkaynak = 'girilen'; }
      else if (katIndeks(m.kat) >= 0 && katIndeks(A.panoKat) >= 0) { o.L = katMesafe(m.kat, A.panoKat, A) + num(A.kolonPay); o.Lkaynak = 'kat'; }
      else { o.L = num(A.kolonVars); o.Lkaynak = 'varsayılan'; }
      o.kablo = m.kablo || A.kabloKolon;
      var kb3 = KABLO[o.kablo] || [1, A.k, 'Cu'], al3 = kb3[2] === 'Al'; o.k = kb3[1];
      var c3 = (al3 ? 2 : 0) + (mono ? 1 : 2), f3 = mono ? 2 : 1, U3 = mono ? A.U1 : A.U3;
      var ri3 = o.sigortaKural == null ? null : sec(izSutun(o.kablo, c3), roundup(o.sigortaKural / (A.izKolon * kb3[0])));
      var sd3 = sec(KESIT, roundup(100 * f3 * r.talep * o.L / (duK(o.k, A) * U3 * U3 * kolonHedef(r, A, A.duAnaDahil === 'Evet' ? (ana.du || 0) : 0))));
      var T3 = al3 ? Math.max(A.minAl, mono ? A.minMono : A.minTri) : (mono ? A.minMono : A.minTri);
      var gerek3 = Math.max(ri3 == null ? 999 : KESIT[ri3], sd3 == null ? 999 : KESIT[sd3], T3);
      o.kesitKural = gerek3 >= 999 ? null : gerek3;
      // yazılı kablo: "4x10+10", "2x6+6 Nya", "10" -> faz iletkeni kesiti
      var kt = String(m.kesit || '').replace(',', '.'), km = kt.match(/[xX×]\s*([\d.]+)/) || kt.match(/^\s*([\d.]+)/);
      var kesY = km ? parseFloat(km[1]) : 0;
      o.kesit = kesY > 0 ? kesY : o.kesitKural;
      o.kabloYazi = kesY > 0 ? (/[xX×]/.test(kt) ? String(m.kesit).trim() : kabloYazi(o.faz, kesY)) + (/[a-zA-Z]{2,}/.test(kt) ? '' : ' ' + o.kablo) : (o.kesitKural ? kabloYazi(o.faz, o.kesitKural) + ' ' + o.kablo : 'Kontrol');
      o.belirleyici = kesY > 0 ? 'mevcut (yazılı) kablo' : 'kural';
      o.Iz = o.kesit && KESIT.indexOf(o.kesit) >= 0 ? izSutun(o.kablo, c3)[KESIT.indexOf(o.kesit)] * A.izKolon * kb3[0] : null;
      o.U = U3; o.f = f3; o.enKotu = null; o.linyeDu = null; o.asim = 0;
      o.du = o.kesit ? 100 * f3 * r.talep * o.L / (duK(o.k, A) * o.kesit * U3 * U3) : null;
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
    var gA = abs.filter(function (r) { return (gucArtisi && r.girdi.durum !== 'Mevcut') || r.girdi.durum === 'Güç artışı'; });
    var mevcutDurum = {
      sayiOto: mvs.length + abs.filter(function (r) { return r.girdi.durum === 'Mevcut'; }).length + gA.length,
      gucOto: mvs.reduce(function (s2, r) { return s2 + r.kurulu; }, 0) + abs.filter(function (r) { return r.girdi.durum === 'Mevcut'; }).reduce(function (s2, r) { return s2 + r.kurulu; }, 0)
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
    // v166: ana sigorta tipi — Kompakt (TMŞ, varsayılan) ya da C otomat. Otomatta kesme kapasitesi otomat kademelerinden (TS EN 60898-1),
    // en az 10 kA (EİTY md. 52/d-viii: kolon hatlarını koruyan kesiciler); kısa devre akımı bilinmiyorsa 10 kA yazılır.
    ana.tip = A.anaTip === 'C otomat' ? 'C otomat' : (A.anaTip === 'YKŞ' ? 'YKŞ' : 'Kompakt');
    ana.tipYazi = ana.tip === 'C otomat' ? 'C OTOMAT' : (ana.tip === 'YKŞ' ? 'YKŞ' : 'Kompakt');
    if (ana.tip === 'C otomat' && bos((proje.ayar || {}).anaKA)) {
      var ikO = ks.ikKaynak > 0 ? ks.ikKaynak : 0, kO = null;
      for (var mo = 0; mo < MCB_KA.length; mo++) if (MCB_KA[mo] >= Math.max(ikO, 10) - 1e-9) { kO = MCB_KA[mo]; break; }
      ana.kA = kO == null ? '>25kA' : kO + 'kA';
    } else ana.kA = kesmeKA((proje.ayar || {}).anaKA, A.anaKA, ks.ikKaynak, 10, null).v;   // v166: sayaç önü kademesi (≤32 A 6 kA) ana sigortaya uygulanmaz; v165'te 40 A altı ana sigorta bu kurala düşüyordu
    ana.kar = A.anaKAR;
    ana.sigortaYazi = !ana.sigortaVar ? '—' : (ana.sigorta ? '3x' + ana.sigorta : 'Kontrol');
    // v195: kofre (yapı bağlantı kutusu) seçeneği — SEDAŞ kofre uygulamıyor, proje müellifi seçer. Kofre NH sigortası ana sigortadan seçici (1,6 kat kademe)
    if (A.kofre === 'Var') {
      var NH = [40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630], tabanK = ana.sigortaVar && ana.sigorta ? ana.sigorta : (ana.I || 0), kfS = null;
      if (num(A.kofreSigorta) > 0) kfS = num(A.kofreSigorta);
      else for (var kn = 0; kn < NH.length; kn++) if (NH[kn] >= tabanK * 1.6 * 0.975 && NH[kn] > tabanK) { kfS = NH[kn]; break; }
      ana.kofre = { sigorta: kfS, elle: num(A.kofreSigorta) > 0, secici: kfS != null && (!ana.sigortaVar || !ana.sigorta || kfS > ana.sigorta) };
    } else ana.kofre = null;

    // Kompanzasyon: zorunluluk en büyük konut dışı abonenin kurulu gücüne göre (eşik 9 kW, sözleşme/talep gücü üstü);
    // kondansatör gücü o abonenin TALEP gücünden: Qc = P·(tanφ1 − tanφ2). Kademe: Qk ≥ Qc koşulunu en az fazlalıkla sağlayan dizilim.
    var komp = { esik: num(A.kompEsik) * 1000, cos1: num(A.kompCos1 || 0.8), cos2: num(A.kompCos2 || 0.99) };
    var adayKomp = icmal.filter(function (o) { return o.cins !== 'KONUT'; }).sort(function (x, y) { return y.kurulu - x.kurulu; })[0];
    komp.Pk = num(A.kompBaz) > 0 ? num(A.kompBaz) : (adayKomp ? adayKomp.kurulu : 0);
    komp.P = num(A.kompBaz) > 0 ? num(A.kompBaz) : (adayKomp ? adayKomp.talep : 0);
    komp.elle = num(A.kompBaz) > 0;
    komp.abone = komp.elle ? 'elle girilen' : (adayKomp ? adayKomp.ad : '');
    // SEDAŞ ticarethane uygulaması: talep gücü 9 kW'ın üstündeki konut dışı abone için kompanzasyon, kullanıcı isterse (ayar.kompEkle = '1') eklenir.
    // Abone kartında "Kompanzasyon tek hat çizilsin mi?" (kompTekHat: evet / hayir / boş = sorulmadı) yalnız TİCARETHANE ve talep > 9 kW için sorulur.
    var kompIstek = {}; (proje.aboneler || []).forEach(function (a2) { kompIstek[a2.ad] = a2.kompTekHat || ''; });
    var kompAdaylar = icmal.filter(function (o) { return o.cins === 'TİCARETHANE' && o.talep > 9000; }).sort(function (x, y) { return y.talep - x.talep; });
    komp.ekAday = kompAdaylar.length ? kompAdaylar[0].ad : '';
    komp.sorulacak = kompAdaylar.filter(function (o) { return !kompIstek[o.ad]; }).map(function (o) { return o.ad; });
    var evetler = kompAdaylar.filter(function (o) { return kompIstek[o.ad] === 'evet'; });
    if (evetler.length && !num(A.kompBaz)) { komp.Pk = evetler[0].kurulu; komp.P = evetler[0].talep; komp.abone = evetler[0].ad; }
    komp.ekle = (String(A.kompEkle) === '1' || evetler.length > 0) && komp.P > 0;
    komp.hayir = !komp.elle && !!adayKomp && kompIstek[adayKomp.ad] === 'hayir';
    komp.gerekli = (komp.P > komp.esik && !komp.hayir) || komp.ekle;
    // Mevzuat sınıfı (EPDK Kurul Kararı 10961, Tarife Uygulamalarına İlişkin Usul ve Esaslar md. 13, RG 30.04.2022): mesken, aydınlatma, tek fazlı ve
    // kurulu gücü 15 kW'a (dâhil) kadar kullanıcılara reaktif enerji tarifesi uygulanmaz; 50 kVA altında sınır %33 endüktif / %20 kapasitif, 50 kVA ve üstünde %20 / %15.
    // Kurulu güç (kW) kVA yerine konur (cosφ = 1 kabulü, sınıf ayrımı için en güvenli taraf değildir; kesin sınıf için kurulu kVA girilmelidir).
    // Proje zorunluluk eşiği (kompEsik, SEDAŞ uygulaması) bundan bağımsızdır ve değişmez.
    komp.reaktif = (function () {
      var kw = komp.Pk / 1000, r = { kw: kw };
      if (!komp.Pk) { r.sinif = 'yok'; r.yazi = 'Konut dışı abone yok; reaktif enerji tarifesi uygulanmaz.'; return r; }
      if (kw <= 15) { r.sinif = 'muaf'; r.yazi = 'Kurulu güç ≤ 15 kW: reaktif enerji tarifesi uygulanmaz (EPDK 10961 md. 13/1).'; return r; }
      r.sinif = kw < 50 ? 'uygulanir-50alti' : 'uygulanir-50ust'; r.endSinir = kw < 50 ? 33 : 20; r.kapSinir = kw < 50 ? 20 : 15;
      r.yazi = 'Reaktif tarife kapsamında: endüktif sınır %' + r.endSinir + ', kapasitif sınır %' + r.kapSinir + (kw < 50 ? ' (50 kVA altı)' : ' (50 kVA ve üstü)') + '.';
      return r;
    })();
    // Elektrik Projelerinin Hazırlanması tebliği (RG 17.02.2000/23967) kompanzasyon hükümleri: kurulu güç 50 kVA ve üzeri → projede kompanzasyon (md. 1, 5.1); cosφ hedefi 0,95–1,0 (md. 5.1.1);
    // röle ayar dizisi toplamı en az 5 (md. 5.1.7); her grup ayrı sigorta + kontaktör (md. 5.1.8). Burada yalnız denetim satırı üretilir; hesap değişmez.
    komp.tebligZorunlu = komp.Pk / 1000 >= 50;
    komp.denetim = [];
    // Faz dengesine göre monofaze kondansatör önerisi: iki koşul birlikte aranır — (1) tek fazlı yük payı eşiği geçmiş olmalı, (2) faz dengelemesinden sonra bile dengesizlik
    // izin verilen değeri (ayar.dengesizlik) aşmalı. Dengelenebiliyorsa trifaze kondansatör yeter. Faz verisi yoksa öneri yapılmaz, uyarı yazılır.
    // ayar.kompYapi: '' = otomatik (öneriye uy), '1' = mono kondansatör açık, '0' = kapalı. Şönt reaktör + SVC ayrıdır: ayar.kompSvc ('1' = ekle), otomatik eklenmez.
    (function () {
      var ab = abs.filter(function (r2) { return r2.girdi && r2.girdi.ad === komp.abone; })[0], oran = num(A.kompMonoOran) > 0 ? num(A.kompMonoOran) : 0.5;
      var top = 0, tek = 0;
      if (ab) (ab.hatlar || []).forEach(function (h) { if (h.guc > 0 && !h.altPano) { top += h.guc; if (h.fazGirilen !== 'RST') tek += h.guc; } });
      var pay = top > 0 ? tek / top : 0, secim = String(A.kompYapi || ''), deng = Math.max(ab ? ab.dengesizlik : 0, ana && ana.dengesizlik > 0 ? ana.dengesizlik : 0), sinir = num(A.dengesizlik) > 0 ? num(A.dengesizlik) : 0.15;
      var durum = !komp.gerekli ? 'yok' : (!ab || !(top > 0)) ? 'veriyok' : (pay >= oran - 1e-9 && deng > sinir) ? 'oner' : 'yeter';
      komp.monoOneri = { pay: pay, oran: oran, dengesizlik: deng, aboneDeng: ab ? ab.dengesizlik : 0, anaDeng: ana && ana.dengesizlik > 0 ? ana.dengesizlik : 0, sinir: sinir, durum: durum, oner: durum === 'oner' };
      komp.karma = secim === '1' || (secim === '' && durum === 'oner');
      komp.svc = String(A.kompSvc) === '1';
    })();
    if (komp.monoOneri.durum === 'oner') komp.denetim.push('Tek fazlı yük payı %' + Math.round(komp.monoOneri.pay * 100) + ' (eşik %' + Math.round(komp.monoOneri.oran * 100) + ') ve faz dengelemesinden sonra bile dengesizlik %' + Math.round(komp.monoOneri.dengesizlik * 100) + ' (abone %' + Math.round(komp.monoOneri.aboneDeng * 100) + ', ana besleme %' + Math.round(komp.monoOneri.anaDeng * 100) + ')' + ' (sınır %' + Math.round(komp.monoOneri.sinir * 100) + '): monofaze kondansatör önerilir' + (komp.karma ? ' ve tek hata eklendi.' : '; Proje › Kompanzasyon › Dengesiz yük seçeneği kapalı.'));
    if (komp.monoOneri.durum === 'veriyok') komp.denetim.push('Ölçüt sağlanamadı: kompanzasyonlu abonenin faz dağılımı (hat listesi) yok; monofaze kondansatör ihtiyacı faz akımı ölçümüyle doğrulanmalı.');
    if (komp.gerekli) komp.denetim.push('Şönt reaktör / SVC otomatik eklenmez: kapasitif yük (LED, UPS, elektronik sürücü) ve düşük yük saatlerindeki kapasitif oran sayaç endeksiyle (ölçüm) doğrulanmalı; gerekirse Proje › Kompanzasyon › Şönt reaktör seçeneğini açın.');
    if (komp.Pk) {
      if (komp.cos2 < 0.95 || komp.cos2 > 1) komp.denetim.push('Amaçlanan cosφ2 = ' + komp.cos2 + ': tebliğ md. 5.1.1 hedefi 0,95–1,0 aralığıdır.');
      if (komp.hayir && komp.P > komp.esik) komp.denetim.push('Talep gücü ' + (komp.esik / 1000) + ' kW üstünde: SEDAŞ uygulamasında işletmelerde kompanzasyon zorunludur; abone kartında "hayır" seçildi, projede kompanzasyon yer almayacak.');
      if (komp.tebligZorunlu && !komp.gerekli) komp.denetim.push('Kurulu güç ≥ 50 kVA: tebliğ md. 1 uyarınca projede kompanzasyon yer almalıdır (proje eşiği ' + (komp.esik / 1000) + ' kW).');
    }
    komp.not = !komp.Pk ? '' : (komp.ekle && komp.P <= komp.esik ? 'Kullanıcı isteğiyle eklendi (talep gücü 9 kW üstü ticarethane uygulaması).' :
      (komp.gerekli ? '' : (komp.ekAday ? 'SEDAŞ ticarethane uygulaması: ' + komp.ekAday + ' talep gücü 9 kW üstünde' + (komp.sorulacak.length ? '; kompanzasyon tek hat çizilsin mi (abone kartında) henüz seçilmedi.' : '; kompanzasyon eklenmedi.') :
        (komp.reaktif.sinif === 'muaf' ? '' : 'Proje eşiğinin altında; ancak reaktif tarife kapsamında olduğundan kompanzasyon önerilir.'))));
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
    if (komp.kademeler.length) { var kt5 = komp.kademeler.reduce(function (x, y) { return x + y; }, 0) / (komp.u || 1); if (kt5 < 5 - 1e-9) komp.denetim.push('Kademe dizisi toplamı ' + kt5 + ' < 5: tebliğ md. 5.1.7 röle ayar dizisi en az beş olmalıdır.'); }
    // Standart trifaze kondansatör güçleri (400 V, katalog: Grup Arge GA72xx, Entes CMD-400, Siemens MKP): bir kademe tek kondansatör değilse standart kondansatörlerin toplamı olarak ayrıştırılır
    var KOND = [25, 20, 15, 12.5, 10, 7.5, 5, 2.5, 1.5, 1, 0.5];
    komp.kondansator = komp.kademeler.map(function (v) {
      var kalan = Math.round(v * 100) / 100, L2 = [];
      for (var g = 0; g < 40 && kalan > 1e-9; g++) { var c2 = KOND.filter(function (q) { return q <= kalan + 1e-9; })[0]; if (!c2) break; L2.push(c2); kalan = Math.round((kalan - c2) * 100) / 100; }
      return L2;
    });
    var CTP = [30, 40, 50, 60, 75, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1250, 1500, 2000];
    var ctSig = adayKomp && adayKomp.sigorta ? adayKomp.sigorta : (komp.P / (Math.sqrt(3) * A.U3 * komp.cos2));
    komp.ctPrimer = num(A.kompCT) > 0 ? num(A.kompCT) : (function () { var i2 = sec(CTP, roundup(ctSig)); return i2 == null ? 2000 : CTP[i2]; })();
    komp.k = komp.ctPrimer / 5;
    komp.Ic1 = komp.kademeler.length ? komp.kademeler[0] * 1000 / (Math.sqrt(3) * A.U3) : 0;
    komp.ck = komp.k ? komp.Ic1 / komp.k : 0;
    // Akıllı sayaç (EPDK Usul-Esaslar, RG 05.12.2025/33098): ortak panoda 4 ve üzeri sayaçta ⌈n/11⌉ PRO, kalanı EKO (PRO üzerinden haberleşir)
    var nS = icmal.length, nPro = nS >= AKILLI.esik ? Math.ceil(nS / AKILLI.proBasina) : nS;
    icmal.forEach(function (o, i) { o.akilli = nS >= AKILLI.esik ? (i % AKILLI.proBasina === 0 ? 'PRO' : 'EKO') : 'PRO'; });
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
        var hs = (abs[i] ? abs[i].hatlar : []).reduce(function (m, h) { return h.altPano || h.barali ? m : Math.max(m, +h.sigorta || 0); }, 0);
        var barS = (abs[i] ? abs[i].hatlar : []).reduce(function (m, h) { return h.barali ? Math.max(m, +h.sigorta || 0) : m; }, 0);   // baralı panodaki şarj çıkışı
        var altS = (abs[i] ? abs[i].hatlar : []).reduce(function (m, h) { return h.altPano && !h.barali ? Math.max(m, +h.sigorta || 0) : m; }, 0);
        var sig = o.sigorta || 0, yukI = abs[i] ? +o.I || 0 : 0, pano = sig ? Math.min(sig, Math.max(alti(sig), hs ? ustu(hs + 1) : 0, altS, yukI ? ustu(yukI) : 0)) : 0;   // v252: pano girişi ≥ yük akımı (mevcut abonenin panosu tasarlanmaz, eskisi gibi)
        var zincir = [anaS, sig || null, pano || null, hs || null].filter(function (q) { return q != null; });
        var sorun = [];
        if (anaS && sig) { if (sig > anaS) sorun.push('sayaç sigortası (' + sig + ' A) ana sigortadan (' + anaS + ' A) büyük'); else if (sig === anaS) sorun.push('sayaç sigortası ana sigortaya eşit (' + sig + ' A)'); }
        if (sig && pano) { if (pano >= sig) sorun.push('daire panosu girişi (' + pano + ' A) sayaç sigortasından küçük değil' + (yukI > alti(sig) ? '; yük akımı ' + yukI.toFixed(1).replace('.', ',') + ' A olduğu için daha küçük seçilemez, sayaç önü sigortasını büyütün' : '')); }
        if (pano && hs) { if (hs > pano) sorun.push('linye sigortası (' + hs + ' A) daire panosu girişinden (' + pano + ' A) büyük'); else if (hs === pano) sorun.push('linye sigortası daire panosu girişine eşit (' + hs + ' A)'); }
        if (sig && barS && barS >= sig) sorun.push('baralı panodaki şarj çıkışı (' + barS + ' A) sayaç sigortasından (' + sig + ' A) küçük değil');
        var kritik = sorun.length > 0;   // v195: EİTY md. 18 seçicilik zorunlu, eşit kademe de seçici değildir
        return { ad: o.ad, tri: o.faz !== 'Monofaze', ana: anaS, sayac: sig || null, pano: pano || null, linye: hs || null, sarj: barS || null, mevcut: !abs[i],
          zincir: zincir, sorun: sorun, seviye: !sorun.length ? 'UYGUN' : (kritik ? 'KRİTİK' : 'UYARI') };
      });
      return { satirlar: sat, uygun: sat.every(function (q) { return q.seviye === 'UYGUN'; }), kritik: sat.some(function (q) { return q.seviye === 'KRİTİK'; }) };
    })();
    // v196: ana topraklama iletkeni kesiti ana besleme (yoksa en büyük kolon) faz kesitinden: ETTY Çizelge-8 / TS HD 60364-5-54 Tablo 54.2
    // S ≤ 35 mm² → 16 mm² (toprağa döşenen iletkenin en küçük kesiti, ETTY Çizelge-4a); S > 35 → S/2. Toprak içinde çıplak bakır → en az 25 mm².
    (function () {
      var Sf = ana.kesit || 0; icmal.forEach(function (o) { if (o.kesit && o.kesit < 999) Sf = Math.max(Sf, o.kesit); });
      var STD = [16, 25, 35, 50, 70, 95, 120, 150, 185, 240], ist = Sf > 35 ? Sf / 2 : 16, ciplak = /çıplak/i.test(String(A.peDoseme || ''));
      if (ciplak) ist = Math.max(ist, 25);
      var oto = STD.filter(function (k) { return k >= ist - 1e-9; })[0] || 240, gir = num(A.peKesit) > 0 ? num(A.peKesit) : null;
      A.peTemel = { faz: Sf || null, istenen: ist, oto: oto, girilen: gir, ciplak: ciplak };
      A.peKesitOto = oto; A.peKesit = gir || oto;
    })();
    var sonuc = { yildirim: yildirim(proje.yildirim, proje), secicilik: secicilik, akilli: akilli, aydin: aydinlatma(proje.aydinlatma, proje), mevcut: mevcutDurum, gucArtisi: gucArtisi, toprak: topraklama(A), komp: komp, ayar: A, aboneler: abs, icmal: icmal, ana: ana, kaynak: ks, cinsTop: cinsTop, g: g, toplamKurulu: toplamKurulu, toplamTalep: toplamTalep, liste: liste };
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
    // v186: negatif güç / sorti girişi sessizce toplanmasın
    var neg = []; s.aboneler.forEach(function (r) { var ad = (r.girdi && r.girdi.ad) || ''; (r.girdiHatlar || []).forEach(function (g) { if (num(g.guc) < 0 || num(g.adet) < 0) neg.push(ad + ': ' + (g.aciklama || 'hat')); }); });
    ekle('GİRDİ', 'Negatif güç / adet girişi', neg.length ? 'KRİTİK' : 'UYGUN', neg.length + ' hat', neg.slice(0, 5).join(', '), 'Hat gücü ve adedi sıfır ya da pozitif olmalıdır.');
    // v195: EİTY md. 52 d-xiii — tek fazlı linyede en çok 7 priz, 9 aydınlatma sortisi; md. 52 d-xi — konutta en az 2 aydınlatma linyesi, aydınlatma ≥ 12 W/m²
    (function () {
      var sortiK = [], aydK = [], alanK = [], alanYok = [], monoK = [], aydKes = [];
      ic.forEach(function (o, i) {
        var r = (s.aboneler || [])[i]; if (!r || o.mevcut) return;
        var tum = (r.hatlar || []).filter(function (h) { return !h.altPano; }).concat((r.altlar || []).reduce(function (a, al) { return a.concat(al.hatlar || []); }, []));
        var gh = (r.girdiHatlar || []);
        tum.forEach(function (h, j) {
          if (h.fazGirilen === 'RST' || !(h.adet > 0)) return;
          var lim = h.tur === 0 ? 7 : (h.tur === 8 ? 9 : 0);
          if (lim && h.adet > lim) sortiK.push(o.ad + ' / ' + ((gh[j] || {}).aciklama || (h.tur === 0 ? 'priz' : 'aydınlatma')) + ': ' + h.adet + ' sorti (en çok ' + lim + ')');
        });
        var ak = tum.filter(function (h) { return h.tur === 8 && h.guc > 0 && h.linyeKesit && h.linyeKesit < 2.5 - 1e-9; });
        if (ak.length) aydKes.push(o.ad + ' (' + ak.length + ' linye, ' + String(ak[0].linyeKesit).replace('.', ',') + ' mm²)');
        if (o.cins === 'KONUT') {
          var nAyd = tum.filter(function (h) { return h.tur === 8 && h.guc > 0; }).length;
          if (nAyd < 2) aydK.push(o.ad + ' (' + nAyd + ')');
          var alanM = num((r.girdi || {}).alan), ayW = tum.reduce(function (a, h) { return a + (h.tur === 8 && h.guc > 0 ? h.guc : 0); }, 0);
          if (alanM > 0) { if (ayW < 12 * alanM - 1e-9) alanK.push(o.ad + ': ' + Math.round(ayW) + ' W < 12 × ' + alanM + ' m² = ' + Math.round(12 * alanM) + ' W'); }
          else alanYok.push(o.ad);
        }
        if (o.faz === 'Monofaze' && o.talep > A.monoSinir + 1e-9) monoK.push(o.ad + ' (' + Math.round(o.talep) + ' W)');
      });
      ekle('LİNYE', 'Linye başına sorti sayısı', sortiK.length ? 'KRİTİK' : 'UYGUN', sortiK.length + ' linye', sortiK.slice(0, 5).join(' | ') + (sortiK.length > 5 ? ' | +' + (sortiK.length - 5) : ''), 'EİTY md. 52 d-xiii: tek fazlı linyede en çok 7 priz, 9 aydınlatma sortisi. Linyeyi ikiye bölün.');
      ekle('LİNYE', 'Aydınlatma linyesi kesiti', aydKes.length ? 'UYARI' : 'UYGUN', aydKes.length ? aydKes.length + ' abone' : 'en az 2,5 mm²', aydKes.join(', '), aydKes.length ? 'EİTY md. 52 d-ix: aydınlatma sortileri en az 1,5 mm², aydınlatma linyeleri en az 2,5 mm². 1,5 mm² linye ayar gereği seçildi (Proje > Besleme ve kolon hatları); dağıtım şirketi kabul etmezse 2,5 seçin.' : 'EİTY md. 52 d-ix.');
      ekle('LİNYE', 'Konutta aydınlatma linyesi sayısı', aydK.length ? 'KRİTİK' : 'UYGUN', aydK.length + ' abone', aydK.join(', '), 'EİTY md. 52 d-xi: konutlarda en az iki aydınlatma linyesi bulunur.');
      if (alanK.length || alanYok.length) ekle('AYDINLATMA', 'Aydınlatma gücü ≥ 12 W/m²', alanK.length ? 'KRİTİK' : 'BİLGİ', alanK.length ? alanK.length + ' abone' : 'alan girilmedi', alanK.length ? alanK.join(' | ') : alanYok.slice(0, 6).join(', ') + (alanYok.length > 6 ? ' …' : '') + ': kullanım alanı girilmedi, denetlenemedi.', 'EİTY md. 52 d-xi: aydınlatma hesabı yapılmayan yerlerde en az 12 W/m². Abone kartına kullanım alanını girin ya da aydınlatma gücünü artırın.');
      ekle('SAYAÇ', 'Monofaze bağlantı gücü ≤ ' + Math.round(A.monoSinir / 1000) + ' kW', monoK.length ? 'KRİTİK' : 'UYGUN', monoK.length + ' abone', monoK.join(', '), 'EİTY md. 22: faz-nötr arasına bağlanan yük en çok 5 kW; üstü trifaze beslenir. Abone kartında sayaç tipini Oto ya da Trifaze yapın.');
    })();
    // v195: kofre
    if (s.ana && s.ana.kofre) {
      var kfo = s.ana.kofre, tek = ic.length <= 1;
      ekle('KORUMA', 'Kofre (yapı bağlantı kutusu)', tek || !kfo.secici || kfo.sigorta == null ? 'KRİTİK' : 'UYGUN', kfo.sigorta ? '3x' + kfo.sigorta + ' A NH' : '—',
        tek ? 'Yapıda tek sayaç var: kofre yapılamaz (EİTY md. 18).' : (!kfo.secici ? 'Kofre sigortası ana sigortadan büyük değil: seçicilik yok (EİTY md. 18).' : 'Kofre sigortası ana sigortadan seçici (' + kfo.sigorta + ' A › ' + (s.ana.sigorta || '-') + ' A).'),
        'Proje > Ana besleme bölümünde kofreyi kaldırın ya da kofre sigortasını büyütün.');
    }
    // v195: 2028 Bina Yangın Yönetmeliği hazırlığı (RG 27.11.2026, yürürlük 01.01.2028)
    (function () {
      var sj = (s.aboneler || []).filter(function (r) { return r.sarjKurulu > 0; }).map(function (r) { return (r.girdi || {}).ad; });
      if (sj.length) ekle('YANGIN', 'Şarj sisteminde acil elektrik kesme butonu', 'UYARI', sj.length + ' abone', sj.join(', ') + ': şarj sistemi için acil kesme butonu projede gösterilmeli; müstakil konut dışında ev tipi prizden şarj bağlantısı yapılamaz.', 'Bina Yangın Yönetmeliği (RG 27.11.2026) 01.01.2028\'de yürürlüğe girer; kapalı otoparkta kat kapasitesinin en çok %20 (dışa açılan kat) / %10\'u kadar şarj ünitesi.');
      var Hb = num((p.yildirim || {}).H) || num((p.bilgi || {}).yukseklik);
      if (Hb > 30.5 && ic.some(function (o) { return o.cins === 'KONUT'; })) ekle('YANGIN', 'Konutta otomatik yangın algılama', 'UYARI', 'yapı yüksekliği ' + Hb + ' m', 'Yapı yüksekliği 30,50 m\'yi aşan konutlarda otomatik yangın algılama ve uyarı sistemi istenir (01.01.2028\'den itibaren); algılama projesi tesisat projesinden ayrı hazırlanır.', 'Yangın algılama projesini ayrıca hazırlayın.');
      var Mv = KR.MEVZUAT; if (Mv) ekle('MEVZUAT', 'Kuralların karşılaştırıldığı mevzuat', 'BİLGİ', 'denetim ' + Mv.denetim.split('-').reverse().join('.'), Mv.notlar.join(' '), '');
      // v195: mevzuata bağlanmamış kabuller (Excel şablonu / varsayım) — kontrolcüye açıkça gösterilir
      var kab = KR.KURALLAR.filter(function (k) { return k.durum === 'şablon' || k.durum === 'varsayım'; }).filter(function (k) { return !k.kapsam || k.kapsam === 'SEDAŞ'; });
      ekle('MEVZUAT', 'Mevzuata bağlanmamış kabuller', 'BİLGİ', kab.length + ' kalem', kab.slice(0, 12).map(function (k) { var v = String(A[k.ayar] != null ? A[k.ayar] : k.deger); return k.ad + ' = ' + v + (k.birim && k.birim !== '-' && v.indexOf(k.birim) < 0 ? ' ' + k.birim : ''); }).join(' | ') + (kab.length > 12 ? ' | +' + (kab.length - 12) : ''), 'Bu değerler Excel şablonundan ya da proje varsayımından gelir; SEDAŞ yazılı kriteri ya da mevzuat maddesi bulunursa kurallar.js\'te kaynağı güncellenir. Kolon en küçük kesiti: mevzuat 4 mm² (EİTY md. 52 d-viii), kabul 6 mm².');
    })();
    // v170: İç Tesisler Yönetmeliği md. 52 c-viii: konutlarda çamaşır, bulaşık makinesi ve fırın/ocak için ayrı (müstakil) linye
    var ucLinye = []; ic.forEach(function (o, i) {
      var r = (s.aboneler || [])[i]; if (!r || o.cins !== 'KONUT' || o.mevcut || !(r.hatlar || []).length) return;
      var tr = (r.hatlar || []).filter(function (h) { return h.guc > 0; }).map(function (h) { return h.tur; });
      var eks = [[1, 'fırın'], [2, 'bulaşık'], [3, 'çamaşır']].filter(function (q) { return tr.indexOf(q[0]) < 0; }).map(function (q) { return q[1]; });
      if (eks.length) ucLinye.push(o.ad + ' (' + eks.join(', ') + ')');
    });
    ekle('LİNYE', 'Konutta müstakil linyeler (fırın, bulaşık, çamaşır)', ucLinye.length ? 'KRİTİK' : 'UYGUN', ucLinye.length ? ucLinye.length + ' abone' : 'tamam', ucLinye.join('; '), 'Elektrik İç Tesisleri Yönetmeliği md. 52 c-viii: konutlarda çamaşır makinesi, bulaşık makinesi ve elektrikli fırın/ocak için ayrı linye çekilir (barakalar ve basit köy evleri hariç).');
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
    if (s.komp && (s.komp.gerekli || s.komp.ekAday || s.komp.Pk)) {
      var kp = s.komp;
      if (kp.sorulacak && kp.sorulacak.length) ekle('KOMPANZASYON', 'Kompanzasyon tek hat sorusu cevapsız', 'UYARI', kp.sorulacak.length + ' abone', kp.sorulacak.join(', ') + ': talep gücü 9 kW üstü ticarethane; kompanzasyon tek hat çizilsin mi seçilmedi.', 'Abone kartında "Kompanzasyon tek hat çizilsin mi?" alanını Evet ya da Hayır seçin.');
      if (kp.gerekli) ekle('KOMPANZASYON', 'Kompanzasyon', 'BİLGİ', kp.Qk + ' kVAr · ' + kp.kademe + ' kademe', 'Qc = ' + kp.Qc + ' kVAr; ' + kp.reaktif.yazi, '');
      (kp.denetim || []).forEach(function (d) { ekle('KOMPANZASYON', 'Kompanzasyon denetimi', /Kurulu güç ≥ 50|Kademe dizisi|Amaçlanan cosφ|Ölçüt sağlanamadı/.test(d) ? 'UYARI' : 'BİLGİ', '', d, ''); });
    }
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
    if (s.ana && s.ana.beslemeVar && s.ana.du != null) ekle('GERİLİM DÜŞÜMÜ', 'Ana besleme ΔU (trafo çıkışı → bina bağlantı kutusu)', s.ana.du > 5 + 1e-9 ? 'UYARI' : 'UYGUN', '%' + s.ana.du.toFixed(2).replace('.', ','), 'EİTY md. 57 a.3: bina trafodan besleniyorsa trafo çıkışı ile bağlantı kutusu arası en çok %5', 'Kesiti büyütün ya da mesafeyi kısaltın.');
    var fd = ic.filter(function (o) { return o.fazDengesiz; });
    ekle('FAZ', 'Trifaze daire faz dengesizliği', fd.length ? 'UYARI' : 'UYGUN', fd.length + ' abone', fd.map(function (o) { return o.ad; }).join(', '), 'Hat fazlarını değiştirin (Oto seçimi dengeler).');
    var kum = ic.filter(function (o) { return o.kumulatif != null && o.kumulatif > (o.duSinir || A.duKumulatif) + 1e-9; });
    var mxK = ic.reduce(function (m, o) { return Math.max(m, o.kumulatif || 0); }, 0);
    ekle('GERİLİM DÜŞÜMÜ', A.duAnaDahil === 'Evet' ? 'Kümülatif ΔU (ana + kolon + linye)' : 'Kümülatif ΔU (kolon + alt pano + linye)', kum.length ? 'KRİTİK' : 'UYGUN', '%' + mxK.toFixed(2).replace('.', ','), kum.map(function (o) { return o.ad; }).join(', '), 'Sınır (sayaç panosundan en uzak yüke, EİTY md. 57): aydınlatma / priz %' + String(A.duKumulatif).replace('.', ',') + ', motor %' + String(A.duMotor).replace('.', ',') + '. Ana besleme / kolon / linye kesitini büyütün ya da mesafeyi kısaltın.');
    var la = ic.filter(function (o) { return o.linyeAsim; });
    ekle('GERİLİM DÜŞÜMÜ', 'Daha küçük yüklü linyede ΔU', la.length ? 'KRİTİK' : 'UYGUN', la.length + ' abone',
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
    var pt = A.peTemel || {};
    if (pt.girilen && pt.girilen < pt.istenen) ekle('TOPRAKLAMA', 'Ana topraklama iletkeni kesiti', pt.ciplak && pt.girilen < 25 ? 'KRİTİK' : 'UYARI', pt.girilen + ' mm² Cu',
      'En az ' + String(pt.istenen).replace('.', ',') + ' mm² gerekir (' + (pt.ciplak && pt.girilen < 25 ? 'toprak içinde çıplak bakır en az 25 mm², ETTY Çizelge-4a' : 'faz kesiti ' + pt.faz + ' mm²: ETTY Çizelge-8 / TS HD 60364-5-54 Tablo 54.2') + ').',
      pt.ciplak && pt.girilen < 25 ? 'Kesiti en az 25 mm² yapın ya da yalıtılmış iletken kullanın.' : 'Kesiti ' + pt.oto + ' mm² yapın ya da kısa devre ısınma hesabıyla (TS HD 60364-5-54, 543.1.2) küçük kesitin yeterliliğini paftada gösterin.');
    else ekle('TOPRAKLAMA', 'Ana topraklama iletkeni kesiti', 'UYGUN', (pt.girilen || pt.oto) + ' mm² Cu' + (pt.girilen ? '' : ' (otomatik)'),
      (pt.faz ? 'En büyük faz kesiti ' + pt.faz + ' mm²' : 'Faz kesiti yok') + ' → en az ' + String(pt.istenen).replace('.', ',') + ' mm²' + (pt.ciplak ? ' (çıplak bakır, en az 25)' : '') + ' (ETTY Çizelge-4a, Çizelge-8).', '');
    if (esG) ekle('TOPRAKLAMA', 'Ana eşpotansiyel iletkeni kesiti', esG >= esIst ? 'UYGUN' : 'UYARI', esG + ' mm² Cu', 'En az ' + String(esIst).replace('.', ',') + ' mm² (ana topraklama iletkeni ' + peK + ' mm²\'nin yarısı, en az 6 mm²).', 'Kesiti artırın.');
    var hidI = ic.filter(function (o) { return o.hidrofor; }).map(function (o) { return o.ad; });
    s.aboneler.forEach(function (r) { if (hidroforMu(r.girdi)) return; (r.girdiHatlar || []).forEach(function (h) { if (HIDRO_RE.test(h.aciklama)) hidI.push((r.girdi && r.girdi.ad ? r.girdi.ad + ' · ' : '') + h.aciklama); }); });
    if (hidI.length) ekle('BİLGİ', 'Hidrofor', 'UYGUN', hidI.length + ' çıkış', hidI.join(', ') + ': kolon şemasında motor sembolü, 30 mA kaçak akım ve NYY kabloyla çizildi; pompa gövdesi ana PDB\'ye bağlanır.', 'Katı girilmeyen hidrofor sayaç panosunun katında kabul edilir.');
    var tp = s.toprak;
    ekle('TOPRAKLAMA', 'Eşdeğer topraklama direnci Re', !tp.girildi ? (p.tur === SNT_TUR || p.tur === AGB_TUR ? 'BİLGİ' : 'KRİTİK') : (tp.uygun ? 'UYGUN' : 'UYARI'), tp.girildi ? tp.Re.toFixed(2).replace('.', ',') + ' Ω' : '(temel ölçüleri yok)',
      tp.girildi ? 'Rç ' + tp.Rc.toFixed(2).replace('.', ',') + ' · Ri ' + tp.Ri.toFixed(2).replace('.', ',') + ' · Rt ' + tp.Rt.toFixed(2).replace('.', ',') + ' Ω (paralel) · ' + (tp.sinirElle ? 'sınır ' + tp.sinir + ' Ω' : 'RA·IΔn = ' + tp.Ut.toFixed(2).replace('.', ',') + ' V ≤ 50 V koşulu (ETTY md. 8)') : 'Temel şeridi ya da çevre iletkeni uzunluğu (veya temel eni ve boyu) ve toprak özdirenci girilince hesaplanır. Kesin projede topraklama direnci hesabı zorunludur (Elektrik İç Tesisleri Proje Hazırlama Yön. md. 10 c-5).', 'Proje sekmesi > Topraklama hesabı: çubuk sayısını, çevre iletkenini artırın ya da özdirenci kontrol edin.');
    var ay = s.aydin, tic = ic.filter(function (o) { return o.cins === 'TİCARETHANE'; }), ayEk = ay.satirlar.filter(function (r) { return !r.tamam; });
    if (tic.length || ay.satirlar.length) ekle('AYDINLATMA', 'Aydınlatma hesabı raporu', ay.tamam.length && !ayEk.length ? 'UYGUN' : (tic.length && !ay.tamam.length ? 'KRİTİK' : 'BİLGİ'),
      ay.tamam.length ? ay.tamam.length + ' mahal · ' + ay.n + ' armatür · ' + Math.round(ay.P) + ' W' : '(girilmedi)',
      ayEk.length ? 'Eksik: ' + ayEk.map(function (r) { return r.mahal + ' (' + r.eksik.join(', ') + ')'; }).join('; ') : (tic.length && !ay.tamam.length ? 'Ticarethane abonesi var (' + tic.map(function (o) { return o.ad; }).join(', ') + '); SEDAŞ ticarethane projelerinde aydınlatma hesabı raporu ister.' : ''),
      'Hesaplar sekmesi > Aydınlatma hesabı bölümünde mahalleri girin.');
    var sarj = [];
    s.aboneler.forEach(function (r) { var n = r.hatlar.filter(function (h) { return sarjMi(h.tur) && !h.altPano; }).length; (r.altlar || []).forEach(function (al) { n += al.hatlar.filter(function (h) { return sarjMi(h.tur); }).length; }); if (n) sarj.push(r.girdi.ad + ' (' + n + ')'); });
    var karma = []; s.aboneler.forEach(function (r) { (r.altlar || []).forEach(function (al) { if (al.sarjKarma) karma.push((r.girdi && r.girdi.ad || '') + ' · ' + al.ad); }); });
    if (karma.length) ekle('LİNYE', 'Şarj ünitesi başka yüklerle aynı alt panoda', 'KRİTİK', karma.length + ' pano', karma.join(', ') + ': bu pano daire panosundan beslendiği için şarj ünitesi de daire panosundan çıkmış oluyor.', 'Şarj ünitesini kendi alt panosuna ya da doğrudan abonenin hat listesine alın; program onu sayaç çıkışındaki baralı panoya bağlar (SEDAŞ).');
    var sjDu = (s.icmal || []).filter(function (o) { return o.sarjDu != null && o.sarjDu > s.ayar.duKumulatif + 1e-9; });
    if (sjDu.length) ekle('GERİLİM DÜŞÜMÜ', 'Baralı pano › şarj ünitesi ΔU', 'KRİTİK', sjDu.length + ' abone', sjDu.map(function (o) { return o.ad + ' %' + o.sarjDu.toFixed(2).replace('.', ','); }).join(', '), 'Şarj hattının kesitini büyütün ya da mesafeyi kısaltın.');
    if (sarj.length) ekle('LİNYE', 'Elektrikli araç şarj ünitesi koruması', 'BİLGİ', sarj.length + ' abone', sarj.join(', '),
      'Şarj istasyonu daire panosundan değil, sayaç çıkışındaki baralı panodan beslenir (SEDAŞ). Her şarj noktası ayrı linyeden beslenmeli; 30 mA Tip B ya da Tip A + 6 mA DC algılamalı kaçak akım koruma kullanılmalı (TS HD 60364-7-722).');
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
    // v166: ana sigorta C otomat seçildiyse
    if (an.sigortaVar && an.tip === 'C otomat') {
      if (an.sigorta > 63) ekle('KORUMA', 'Ana sigorta C otomat, ' + an.sigortaYazi + ' A', 'UYARI', an.sigortaYazi + ' A', 'Modüler otomatlar konut serilerinde 63 A\'e kadardır; bu akımda kompakt şalter (TMŞ) kullanılır.', 'Proje > Ana sigorta tipi: Kompakt seçin.');
      if (s.kaynak.bilinmiyor) ekle('KISA DEVRE', 'Ana sigorta C otomat: kesme kapasitesi doğrulanmadı', 'BİLGİ', an.kA, 'Kısa devre akımı bilinmiyor; bina girişinde 10 kA otomatın yeterli olduğu trafo gücü ya da SEDAŞ\'ın bildirdiği Ik3 ile doğrulanmalı.', 'Trafo gücünü ya da Ik3\'ü Proje > Şebeke ve kısa devre bölümüne girin; Ik3 10 kA\'i aşarsa kompakt şalter seçin.');
      else if (s.kaynak.ikKaynak > 10) ekle('KISA DEVRE', 'Ana sigorta C otomat: girişte Ik3 > 10 kA', 'UYARI', s.kaynak.ikKaynak.toFixed(2).replace('.', ',') + ' kA', 'Bu noktada ' + an.kA + ' kesme kapasiteli otomat gerekir; konut tipi otomatlar 6–10 kA\'dır, yüksek kesme kapasiteli otomat özel seridir.', 'Kompakt şalter (TMŞ) seçin ya da ' + an.kA + ' otomatın temin edilebildiğini doğrulayın.');
    }
    if (s.kaynak.bilinmiyor) ekle('KISA DEVRE', 'Kesme kapasitesi (ana / abone)', p.tur === AGB_TUR ? 'BİLGİ' : 'KRİTİK', 'kaynak bilinmiyor', 'Kesin projede kısa devre hesabı zorunludur (Elektrik İç Tesisleri Proje Hazırlama Yön. md. 10 c-1). Trafo gücü ya da şebeke Ik3 girilmedi: kısa devre akımı hesaplanamadı, yalnız yönetmelik asgari / varsayılan değerleri yazıldı (giriş ' + (an.kA || A.anaKA) + ', sayaç öncesi ' + (ic[0] ? ic[0].kA : A.aboneKA) + ').',
      'Besleyen dağıtım trafosunun gücünü (kVA) ya da SEDAŞ\'ın bildirdiği Ik3 değerini Proje > Şebeke ve kısa devre bölümüne girin.');
    else {
      var ik = s.kaynak.ikPano, ikA = s.kaynak.ikKaynak, aOK = !an.sigortaVar || kaSayi(an.kA) >= ikA, bOK = ic.every(function (o) { return kaSayi(o.kA) >= ik; });
      ekle('KISA DEVRE', 'Kesme kapasitesi (ana / abone)', aOK && bOK ? 'UYGUN' : 'KRİTİK', 'Ik3 = ' + ikA.toFixed(2).replace('.', ',') + ' / ' + ik.toFixed(2).replace('.', ',') + ' kA',
        (an.sigortaVar ? 'Bina girişi ana ' + (an.tip === 'C otomat' ? 'C otomat' : 'kompakt') + ': Ik3 ' + ikA.toFixed(2).replace('.', ',') + ' kA, kesme kapasitesi ' + an.kA + (aOK ? ' uygun' : ' YETERSİZ') + ' | ' : '') + 'Sayaç önü (pano): Ik3 ' + ik.toFixed(2).replace('.', ',') + ' kA, kesme kapasitesi ' + (ic[0] ? ic[0].kA : A.aboneKA) + (bOK ? ' uygun' : ' YETERSİZ'),
        'Kesme kapasitesi, cihazın bulunduğu noktadaki en büyük kısa devre akımından küçük olamaz (EİTY md. 57/b-2, TS HD 60364-4-43). En az ' + (function () { var i = sec(ICU, ik); return i == null ? '>100' : ICU[i]; })() + ' kA seçin (Proje > Şebeke ve kısa devre).');
      if (ik > 10) ekle('KISA DEVRE', 'Sayaç panosunda Ik3 > 10 kA', 'UYARI', ik.toFixed(2).replace('.', ',') + ' kA', 'Ev tipi otomatik sigortalar (TS EN 60898-1) genellikle 6-10 kA\'dır; bu panoda sayaç öncesi için ' + (ic[0] ? ic[0].kA : '') + ' gerekir.',
        'Sayaç öncesinde kompakt şalter (TS EN 60947-2) ya da NH bıçaklı sigorta kullanın veya üretici tablosuna göre artçı (back-up) koruma uygulayın.');
    }
    return K;
  }

  var api = { KURAL: KR, jenUps: jenUps, hesapla: hesapla, hidroforMu: hidroforMu, HIDRO_RE: HIDRO_RE, AYAR: AYAR, KATLAR: KATLAR, ACIKLAMALAR: ACIKLAMALAR, CINSLER: CINSLER.map(function (c) { return c[0]; }),
    IZ_NYA: IZ_NYA, KABLOLAR: Object.keys(KABLO), BINA_CINSLERI: BINA_CINSLERI, turBul: turBul, TUR: TUR, aydE: aydE, AYD_E: AYD_E, aydinlatma: aydinlatma, ufAra: ufAra, armaturKatalog: armaturKatalog, katKatlari: katKatlari, katMesafe: katMesafe, sigCoz: sigCoz, AGB_KESIT: AGB_KESIT, AGB_TUR: AGB_TUR, SNT_TUR: SNT_TUR, sntVarsayilan: sntVarsayilan, kesitKod: kesitKod, YK_C: YK_C, YK_SEV: YK_SEV, IZ: IZ, KESIT: KESIT, VATAN_YVV: VATAN_YVV, VATAN_YAVV: VATAN_YAVV };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanHesap = api;
})(this);
