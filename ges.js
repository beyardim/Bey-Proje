/* Çatı GES (lisanssız, öz tüketim) elektrik projesi: string / inverter uyumu, DC-AC kablo ve koruma seçimi, tek hat şeması.
   gesHesap(P, R) -> sonuç; gesCiz(G) / gesTablo(G) / gesNotlar(G) -> çizim ilkel listesi (sema.js düzeni). */
(function (root) {
  var Sm = typeof module !== 'undefined' ? require('./sema.js') : root.TuelsanSema;
  var yaziGen = Sm.yaziGen;
  var KRg = function (kod) { try { return (typeof module !== 'undefined' ? require('./kurallar.js') : root.TuelsanKural).tablo(kod); } catch (e) { return null; } };
  var num = function (v, d) { if (v == null || String(v).trim() === '') return d; var x = parseFloat(String(v).replace(',', '.')); return isNaN(x) ? d : x; };
  var v = function (x, k) { return x == null || isNaN(x) ? '—' : Number(x).toFixed(k == null ? 1 : k).replace('.', ','); };
  var SIG = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100];
  var KESIT_SIG = [[16, 2.5], [25, 4], [32, 6], [40, 10], [63, 16], [80, 25], [100, 35]];   // AC: sigortaya göre en küçük kesit (NYY)
  var SPD_DC = [600, 1000, 1100, 1500];
  var SOLAR_IZ = { 4: 55, 6: 70, 10: 98 };   // H1Z2Z2-K, açıkta tek damar (yaklaşık, 60 °C)

  function gesHesap(P, R) {
    var g = (P && P.ges) || {}, ic = (R && R.icmal) || [];
    var otoI = 0; for (var q = 0; q < ic.length; q++) if (/KONUT|TİCARET/.test(ic[q].cins || '')) { otoI = q; break; }
    var uI = -1; if (g.aboneUid) ((P && P.aboneler) || []).forEach(function (a, i) { if (a.uid === g.aboneUid) uI = i; });
    var ai = uI >= 0 ? uI : g.abone == null || g.abone === '' ? otoI : +g.abone, ab = ic[ai] || null;
    var pn = { wp: num(g.wp, 550), voc: num(g.voc, 49.9), vmp: num(g.vmp, 41.9), isc: num(g.isc, 14.0), imp: num(g.imp, 13.13), bVoc: num(g.bVoc, -0.27), marka: g.panel || 'Monokristal 550 Wp' };
    var inv = { kw: num(g.invKw, 5), tri: g.invFaz === 'Trifaze', vdc: num(g.vdcMax, 600), mMin: num(g.mpptMin, 90), mMax: num(g.mpptMax, 550), mSay: Math.max(1, Math.round(num(g.mpptSay, 2))), mI: num(g.mpptI, 16), marka: g.inv || 'Şebeke bağlantılı inverter' };
    var N = Math.max(1, Math.round(num(g.adet, 10))), Tmin = num(g.tmin, -10), Th = num(g.thucre, 70);
    var kT = function (t) { return 1 + pn.bVoc / 100 * (t - 25); };
    var dene = function (s) {
      var ns = N / s; if (ns !== Math.floor(ns)) return null;
      var spm = Math.ceil(s / inv.mSay);
      var o = { s: s, ns: ns, spm: spm, vocMax: ns * pn.voc * kT(Tmin), vmpSoguk: ns * pn.vmp * kT(Tmin), vmpSicak: ns * pn.vmp * kT(Th), vmpStc: ns * pn.vmp, iMppt: spm * pn.imp, iscMppt: spm * pn.isc };
      o.ok = o.vocMax <= inv.vdc && o.vmpSicak >= inv.mMin && o.vmpSoguk <= inv.mMax && o.iMppt <= inv.mI;
      return o;
    };
    var st = null, elle = num(g.stringSay, 0) > 0;
    if (elle) st = dene(Math.round(num(g.stringSay, 1))) || { s: Math.round(num(g.stringSay, 1)), ns: N / Math.round(num(g.stringSay, 1)), bolunmez: true };
    else { for (var s = 1; s <= inv.mSay * 3 && !st; s++) { var o = dene(s); if (o && o.ok) st = o; } if (!st) st = dene(1) || { s: 1, ns: N }; }
    if (st.bolunmez) { st.spm = Math.ceil(st.s / inv.mSay); st.vocMax = Math.ceil(st.ns) * pn.voc * kT(Tmin); st.vmpSoguk = Math.ceil(st.ns) * pn.vmp * kT(Tmin); st.vmpSicak = Math.floor(st.ns) * pn.vmp * kT(Th); st.vmpStc = st.ns * pn.vmp; st.iMppt = st.spm * pn.imp; st.iscMppt = st.spm * pn.isc; }
    var G = { girdi: g, pn: pn, inv: inv, N: N, st: st, Tmin: Tmin, Th: Th, abone: ab, aboneI: ai };
    G.pdc = N * pn.wp / 1000; G.pac = inv.kw; G.oran = G.pdc / (G.pac || 1);
    G.uretim = G.pdc * num(g.verim, 1350);
    // DC kablo
    var dcS = num(g.dcS, 6), dcL = num(g.dcL, 25), Idc = 1.25 * pn.isc;
    G.dc = { S: dcS, L: dcL, I: Idc, Iz: SOLAR_IZ[dcS] || 0, du: 200 * dcL * pn.imp / (56 * dcS * (st.vmpStc || 1)) };
    G.dc.akimOk = G.dc.Iz ? G.dc.Iz >= Idc : true;
    // string sigortası (paralel string ≥ 3 ise; IEC 60364-7-712): 1,5·Isc ≤ In ≤ 2,4·Isc
    G.stringSig = st.spm >= 3 ? { gerek: true, In: [10, 12, 15, 16, 20, 25].filter(function (x) { return x >= 1.5 * pn.isc && x <= 2.4 * pn.isc; })[0] || Math.ceil(1.5 * pn.isc) } : { gerek: false };
    var vk = Math.max(st.vocMax || 0, 0);
    G.dcAyirici = { U: SPD_DC.filter(function (x) { return x >= vk; })[0] || 1500, I: SIG.filter(function (x) { return x >= 1.25 * (st.iscMppt || pn.isc); })[0] || 63 };
    G.dcSpd = { Ucpv: SPD_DC.filter(function (x) { return x >= 1.2 * vk; })[0] || 1500 };
    // AC
    var U = inv.tri ? 400 : 230, Iac = inv.kw * 1000 / (inv.tri ? Math.sqrt(3) * U : U);
    var sig = num(g.acSig, 0) || SIG.filter(function (x) { return x >= 1.25 * Iac; })[0] || 100;
    var kmin = (KESIT_SIG.filter(function (q) { return sig <= q[0]; })[0] || [0, 35])[1];
    var acL = num(g.acL, 15), acS = num(g.acS, 0) || kmin;
    var duAc = function (S) { return (inv.tri ? 100 : 200) * inv.kw * 1000 * acL / (56 * S * (inv.tri ? 400 * 400 : 230 * 230)); };
    if (!num(g.acS, 0)) { var adim = [2.5, 4, 6, 10, 16, 25, 35]; while (duAc(acS) > 1 && adim.indexOf(acS) < adim.length - 1) acS = adim[adim.indexOf(acS) + 1]; }
    G.ac = { U: U, I: Iac, sig: sig, S: acS, Smin: kmin, L: acL, du: duAc(acS), kakMa: num(g.kakMa, 30), kakTip: g.kakTip || 'A', kakA: [25, 40, 63, 80].filter(function (x) { return x >= sig; })[0] || 100, spd: g.paratoner === 'Var' ? 'T1+T2' : 'T2' };
    G.kablo = (inv.tri ? '5x' : '3x') + String(acS).replace('.', ',') + ' mm² NYY';
    G.dcKablo = '2x(1x' + String(dcS).replace('.', ',') + ') mm² H1Z2Z2-K';
    G.toprak = num(g.toprakS, 16);
    // sözleşme gücü (bağlı abonenin talep gücü varsayılır)
    G.sozlesme = num(g.sozlesme, ab ? +(ab.talep / 1000).toFixed(2) : 0);
    // kontroller
    var K = G.kontrol = [], k = function (seviye, ad, deger, aciklama) { K.push({ seviye: seviye, ad: ad, deger: deger, aciklama: aciklama || '' }); };
    if (st.bolunmez) k('KRİTİK', 'String dizilimi', N + ' panel / ' + st.s + ' string', 'Panel sayısı string sayısına tam bölünmüyor; eşit uzunlukta string kurun.');
    k(st.vocMax <= inv.vdc ? 'UYGUN' : 'KRİTİK', 'En yüksek DC gerilim (Voc, ' + Tmin + ' °C)', v(st.vocMax, 0) + ' V ≤ ' + inv.vdc + ' V', 'Voc,max = Ns · Voc · [1 + β(Tmin − 25)]');
    k(st.vmpSicak >= inv.mMin ? 'UYGUN' : 'KRİTİK', 'MPPT alt sınırı (Vmp, ' + Th + ' °C hücre)', v(st.vmpSicak, 0) + ' V ≥ ' + inv.mMin + ' V', 'Sıcakta gerilim MPPT aralığının altına düşmemeli.');
    k(st.vmpSoguk <= inv.mMax ? 'UYGUN' : 'UYARI', 'MPPT üst sınırı (Vmp, ' + Tmin + ' °C)', v(st.vmpSoguk, 0) + ' V ≤ ' + inv.mMax + ' V', '');
    k(st.iMppt <= inv.mI ? 'UYGUN' : 'KRİTİK', 'MPPT giriş akımı', v(st.iMppt, 1) + ' A ≤ ' + inv.mI + ' A', st.spm + ' paralel string · Imp');
    k(G.oran >= 0.9 && G.oran <= 1.3 ? 'UYGUN' : 'UYARI', 'DC/AC oranı', v(G.oran, 2), 'Önerilen aralık 0,90 – 1,30.');
    k(G.dc.akimOk ? 'UYGUN' : 'KRİTİK', 'DC kablo akım taşıma', v(Idc, 1) + ' A ≤ ' + (G.dc.Iz || '—') + ' A', '1,25 · Isc; ' + G.dcKablo);
    k(G.dc.du <= 1 ? 'UYGUN' : G.dc.du <= 1.5 ? 'UYARI' : 'KRİTİK', 'DC gerilim düşümü', '%' + v(G.dc.du, 2), 'Hedef ≤ %1 (en fazla %1,5).');
    k(G.ac.du <= 1 ? 'UYGUN' : 'UYARI', 'AC gerilim düşümü (inverter → sayaç)', '%' + v(G.ac.du, 2), 'Hedef ≤ %1.');
    if (G.sozlesme) k(G.pac <= G.sozlesme ? 'UYGUN' : 'KRİTİK', 'Kurulu güç / sözleşme gücü', v(G.pac, 2) + ' kWe ≤ ' + v(G.sozlesme, 2) + ' kW', 'Çatı uygulamasında üretim tesisi gücü, tüketim tesisinin bağlantı anlaşmasındaki sözleşme gücünü aşamaz (Lisanssız Elektrik Üretim Yönetmeliği).');
    else k('UYARI', 'Sözleşme gücü', 'girilmedi', 'Bağlı aboneliğin sözleşme gücünü girin.');
    if (ab) k(!inv.tri && ab.faz === 'Trifaze' ? 'UYARI' : inv.tri && ab.faz !== 'Trifaze' ? 'KRİTİK' : 'UYGUN', 'Bağlantı fazı', (inv.tri ? 'trifaze' : 'monofaze') + ' inverter · ' + (ab.ad || '') + ' ' + String(ab.faz || '').toLocaleLowerCase('tr'),
      inv.tri && ab.faz !== 'Trifaze' ? 'Trifaze inverter monofaze aboneliğe bağlanamaz.' : !inv.tri && ab.faz === 'Trifaze' ? 'Monofaze inverter trifaze aboneliğe bağlanabilir; faz dengesizliği ve dağıtım şirketinin monofaze üst sınırını kontrol edin.' : '');
    // v134: tek fazlı bağlantı üst sınırı (kurallar.js ges.mono.sinir; kaynak teyit edilmedi → UYARI, KRİTİK değil)
    var monoS = KRg('ges.mono.sinir');
    if (!inv.tri && monoS > 0) k(G.pac <= monoS ? 'UYGUN' : 'UYARI', 'Tek fazlı bağlantı gücü', v(G.pac, 2) + ' kWe ' + (G.pac <= monoS ? '≤ ' : '> ') + v(monoS, 0) + ' kWe',
      G.pac <= monoS ? '' : 'Tek fazlı bağlanabilecek üretim tesisi en çok ' + v(monoS, 0) + ' kWe (Lisanssız Üretim Tebliği; kaynak teyit edilmedi, dağıtım şirketine sorun). Trifaze inverter seçin ya da gücü düşürün.');
    k(G.stringSig.gerek ? 'BİLGİ' : 'UYGUN', 'String sigortası', G.stringSig.gerek ? 'gPV ' + G.stringSig.In + ' A' : 'gerekmez', G.stringSig.gerek ? 'MPPT başına 3 ve daha fazla paralel string: her stringe gPV sigorta (1,5·Isc ≤ In ≤ 2,4·Isc).' : 'MPPT başına en fazla 2 paralel string.');
    return G;
  }

  // ------------------------------------------------------------------ tek hat şeması
  function gesCiz(G) {
    var E = [];
    var L = function (k, x1, y1, x2, y2, d) { E.push({ t: 'L', k: k, x1: x1, y1: y1, x2: x2, y2: y2, d: !!d }); };
    var B = function (k, x, y, w, h) { E.push({ t: 'R', k: k, x: x, y: y, w: w, h: h }); };
    var C = function (k, x, y, r) { E.push({ t: 'C', k: k, x: x, y: y, r: r }); };
    var T = function (k, x, y, h, s, b) { E.push({ t: 'T', k: k, x: x, y: y, h: h, s: String(s), rot: 0, b: !!b }); };
    var Tc = function (k, cx, y, h, s, b) { T(k, cx - yaziGen(s, h) / 2, y, h, s, b); E[E.length - 1].al = 'c'; E[E.length - 1].cx = cx; };
    var F = function (k, p) { E.push({ t: 'F', k: k, p: p }); };
    var st = G.st, inv = G.inv, pn = G.pn, ms = Math.min(st.s, 6);
    var satir = 13, ust = 0, yS = function (i) { return ust - 8 - i * satir; };
    var x0 = 4, xDc = 52, xInv = 112, xAc = 140, xSy = 196, xSon = 222;
    Tc('SEMA_BASLIK', 115, 13.4, 3.2, 'ÇATI GES TEK HAT ŞEMASI', true);
    Tc('SEMA_YAZI', 115, 8.9, 1.6, G.pdc.toFixed(2).replace('.', ',') + ' kWp DC / ' + G.pac.toFixed(2).replace('.', ',') + ' kWe AC · ' + G.N + ' adet ' + pn.wp + ' Wp panel · ' + (inv.tri ? 'trifaze' : 'monofaze') + ' bağlantı');
    // PV stringleri
    var yOrt = [];
    for (var i = 0; i < ms; i++) {
      var y = yS(i), m = i % inv.mSay + 1;
      for (var j = 0; j < 3; j++) { var px = x0 + j * 7.5; B('SEMA_SEMBOL', px, y - 2.6, 6, 5.2); L('SEMA_SEMBOL', px, y - 2.6, px + 6, y + 2.6); if (j < 2) L('SEMA_HAT', px + 6, y, px + 7.5, y, j === 1); }
      T('SEMA_YAZI', x0, y + 3.6, 1.3, 'String ' + (i + 1) + ' · ' + Math.round(st.ns) + ' x ' + pn.wp + ' Wp' + (inv.mSay > 1 ? ' · MPPT ' + m : ''));
      L('SEMA_HAT', x0 + 21, y, xDc, y);
      T('SEMA_ETIKET', x0 + 23, y + 0.8, 1.15, G.dcKablo); T('SEMA_ETIKET', x0 + 23, y - 2.1, 1.1, G.dc.L + ' m');
      yOrt.push(y);
    }
    if (st.s > ms) T('SEMA_YAZI', x0, yS(ms) + 3, 1.3, '… toplam ' + st.s + ' string');
    var yU = yOrt[0] + 7, yA = yOrt[yOrt.length - 1] - 9, yM = (yU + yA) / 2;
    // DC kutusu
    B('SEMA_CERCEVE', xDc, yA, 44, yU - yA); T('SEMA_BASLIK', xDc + 1, yU + 1.4, 1.5, 'DC BİRLEŞTİRME / KORUMA KUTUSU', true);
    yOrt.forEach(function (y) {
      var xx = xDc + 3;
      if (G.stringSig.gerek) { B('SEMA_SEMBOL', xx, y - 0.7, 4, 1.4); L('SEMA_SEMBOL', xx, y, xx + 4, y); xx += 6; }
      else { L('SEMA_HAT', xx, y, xx + 6, y); xx += 6; }
      L('SEMA_HAT', xx, y, xx + 4, y); L('SEMA_SEMBOL', xx + 4, y, xx + 8, y + 2.2); L('SEMA_HAT', xx + 8, y, xDc + 34, y);   // DC yük ayırıcı
      L('SEMA_HAT', xDc + 34, y, xDc + 34, yM);
    });
    T('SEMA_ETIKET', xDc + 3, yA + 6.5, 1.15, (G.stringSig.gerek ? 'gPV ' + G.stringSig.In + ' A · ' : '') + 'DC yük ayırıcı ' + G.dcAyirici.U + ' V ' + G.dcAyirici.I + ' A');
    // DC SPD
    var xs = xDc + 38; L('SEMA_HAT', xDc + 34, yM, xDc + 44, yM); L('SEMA_HAT', xs, yM, xs, yM - 3); B('SEMA_SEMBOL', xs - 1.2, yM - 6, 2.4, 3); L('SEMA_SEMBOL', xs, yM - 3.4, xs - 0.6, yM - 4.6); L('SEMA_SEMBOL', xs - 0.6, yM - 4.6, xs + 0.6, yM - 4.4); L('SEMA_SEMBOL', xs + 0.6, yM - 4.4, xs, yM - 5.6);
    L('SEMA_PE', xs, yM - 6, xs, yA - 6, true);
    T('SEMA_ETIKET', xDc + 3, yA + 2.5, 1.15, 'SPD DC Tip 2 · Ucpv ≥ ' + G.dcSpd.Ucpv + ' V');
    // inverter
    L('SEMA_HAT', xDc + 44, yM, xInv, yM);
    B('SEMA_SEMBOL', xInv, yM - 7, 14, 14); L('SEMA_SEMBOL', xInv, yM - 7, xInv + 14, yM + 7);
    T('SEMA_YAZI', xInv + 2, yM + 3, 2.2, '='); T('SEMA_YAZI', xInv + 8.5, yM - 5.5, 2.2, '~');
    Tc('SEMA_BASLIK', xInv + 7, yM + 9, 1.5, 'İNVERTER', true); Tc('SEMA_YAZI', xInv + 7, yM - 10, 1.2, String(inv.kw).replace('.', ',') + ' kW · ' + (inv.tri ? '3~' : '1~') + ' · ' + inv.mSay + ' MPPT');
    Tc('SEMA_YAZI', xInv + 7, yM - 12, 1.1, inv.marka);
    // AC pano
    L('SEMA_HAT', xInv + 14, yM, xAc, yM);
    T('SEMA_ETIKET', xInv + 15, yM + 0.8, 1.15, G.kablo); T('SEMA_ETIKET', xInv + 15, yM - 2.1, 1.1, G.ac.L + ' m');
    var aW = 50; B('SEMA_CERCEVE', xAc + 2, yM - 13, aW, 26); T('SEMA_BASLIK', xAc + 3, yM + 14.4, 1.5, 'GES AC PANOSU', true);
    var xx2 = xAc + 6;
    L('SEMA_HAT', xAc, yM, xx2, yM); L('SEMA_SEMBOL', xx2, yM, xx2 + 4, yM + 2.2); B('SEMA_SEMBOL', xx2 + 1.2, yM + 0.3, 1.4, 1.1); L('SEMA_HAT', xx2 + 4, yM, xx2 + 12, yM);   // otomatik sigorta
    T('SEMA_ETIKET', xx2, yM + 3.2, 1.2, (inv.tri ? '3x' : '1x') + 'C' + G.ac.sig + 'A');
    var xk = xx2 + 12; B('SEMA_SEMBOL', xk, yM - 1.6, 6, 3.2); Tc('SEMA_YAZI', xk + 3, yM - 0.6, 1.1, 'IΔn'); L('SEMA_HAT', xk + 6, yM, xk + 16, yM);
    T('SEMA_ETIKET', xk - 0.5, yM + 3.2, 1.2, (inv.tri ? '4x' : '2x') + G.ac.kakA + 'A ' + G.ac.kakMa + 'mA Tip ' + G.ac.kakTip);
    var xp = xk + 11; L('SEMA_HAT', xp, yM, xp, yM - 4); B('SEMA_SEMBOL', xp - 1.2, yM - 7, 2.4, 3); L('SEMA_PE', xp, yM - 7, xp, yA - 6, true);
    T('SEMA_ETIKET', xk - 0.5, yM - 10.5, 1.15, 'SPD AC ' + G.ac.spd);
    L('SEMA_HAT', xk + 16, yM, xSy, yM);
    // çift yönlü sayaç
    B('SEMA_SEMBOL', xSy, yM - 4, 10, 8); Tc('SEMA_YAZI', xSy + 5, yM + 0.6, 1.3, 'kWh');
    L('SEMA_SEMBOL', xSy + 2, yM - 2, xSy + 8, yM - 2); F('SEMA_SEMBOL', [[xSy + 8.6, yM - 2], [xSy + 7.6, yM - 1.5], [xSy + 7.6, yM - 2.5]]); F('SEMA_SEMBOL', [[xSy + 1.4, yM - 2], [xSy + 2.4, yM - 1.5], [xSy + 2.4, yM - 2.5]]);
    Tc('SEMA_YAZI', xSy + 5, yM + 6, 1.2, 'ÇİFT YÖNLÜ'); Tc('SEMA_YAZI', xSy + 5, yM - 6.5, 1.2, (inv.tri ? '3x' : '1x') + '5(100) A');
    L('SEMA_HAT', xSy + 10, yM, xSon, yM); F('SEMA_HAT', [[xSon + 1.6, yM], [xSon, yM + 0.7], [xSon, yM - 0.7]]);
    var ad = G.abone ? (G.abone.ad || '') + ' panosu' : 'tüketim tesisi';
    T('SEMA_YAZI', xSon + 2.4, yM + 0.6, 1.3, 'Mevcut ' + ad); T('SEMA_YAZI', xSon + 2.4, yM - 1.6, 1.15, 'SEDAŞ AG şebekesi');
    // topraklama: konstrüksiyon, SPD'ler, inverter gövdesi → PDB
    var yP = yA - 6;
    L('SEMA_PE', x0 + 3, yOrt[yOrt.length - 1] - 2.6, x0 + 3, yP, true); L('SEMA_PE', xInv + 7, yM - 13, xInv + 7, yP, true);
    L('SEMA_PE', x0 + 3, yP, xp, yP, true);
    B('SEMA_TOPRAK', xp + 4, yP - 0.8, 20, 1.6); for (var hx = xp + 4; hx < xp + 23.5; hx += 1.2) L('SEMA_TOPRAK', hx, yP - 0.8, Math.min(hx + 1.2, xp + 24), yP + 0.8);
    L('SEMA_PE', xp, yP, xp + 4, yP, true);
    T('SEMA_YAZI', xp + 4, yP - 3.2, 1.2, 'PDB (bina potansiyel dengeleme barası)');
    T('SEMA_ETIKET', x0 + 5, yP + 0.8, 1.15, 'Panel çerçeveleri ve konstrüksiyon: ' + G.toprak + ' mm² Cu · inverter gövdesi ve SPD\'ler: ' + G.toprak + ' mm² Cu');
    return olcekle(E, 1.5);
  }

  function olcekle(E, f) {
    E.forEach(function (e) {
      ['x', 'y', 'x1', 'y1', 'x2', 'y2', 'w', 'h', 'r', 'cx'].forEach(function (k) { if (typeof e[k] === 'number') e[k] *= f; });
      if (e.p) e.p = e.p.map(function (q) { return [q[0] * f, q[1] * f]; });
    });
    return E;
  }
  function gesTablo(G) {
    var E = [], T = function (x, y, h, s, b) { E.push({ t: 'T', k: 'SEMA_YAZI', x: x, y: y, h: h, s: String(s), rot: 0, b: !!b }); };
    var L = function (x1, y1, x2, y2) { E.push({ t: 'L', k: 'SEMA_TABLO', x1: x1, y1: y1, x2: x2, y2: y2 }); };
    var st = G.st, pn = G.pn, inv = G.inv;
    var S = [['PANEL', ''], ['Panel', pn.marka], ['Panel gücü / adet', pn.wp + ' Wp · ' + G.N + ' adet'], ['Voc / Vmp', v(pn.voc) + ' V / ' + v(pn.vmp) + ' V'], ['Isc / Imp', v(pn.isc, 2) + ' A / ' + v(pn.imp, 2) + ' A'], ['β (Voc)', v(pn.bVoc, 2) + ' %/°C'],
      ['İNVERTER', ''], ['İnverter', inv.marka], ['AC güç / faz', v(inv.kw, 2) + ' kW · ' + (inv.tri ? 'trifaze' : 'monofaze')], ['Vdc,max / MPPT aralığı', inv.vdc + ' V / ' + inv.mMin + '–' + inv.mMax + ' V'], ['MPPT sayısı / akım', inv.mSay + ' · ' + inv.mI + ' A'],
      ['DİZİLİM', ''], ['String', st.s + ' string x ' + v(st.ns, 0) + ' panel'], ['Voc,max (' + G.Tmin + ' °C)', v(st.vocMax, 0) + ' V'], ['Vmp (' + G.Th + ' °C hücre)', v(st.vmpSicak, 0) + ' V'], ['MPPT akımı', v(st.iMppt, 1) + ' A'],
      ['GÜÇ', ''], ['DC kurulu güç', v(G.pdc, 2) + ' kWp'], ['AC kurulu güç', v(G.pac, 2) + ' kWe'], ['DC/AC oranı', v(G.oran, 2)], ['Yıllık üretim (tahmini)', Math.round(G.uretim).toLocaleString('tr-TR') + ' kWh'],
      ['KABLO VE KORUMA', ''], ['DC kablo', G.dcKablo + ' · ' + G.dc.L + ' m · %' + v(G.dc.du, 2)], ['AC kablo', G.kablo + ' · ' + G.ac.L + ' m · %' + v(G.ac.du, 2)], ['AC sigorta / kaçak akım', (inv.tri ? '3x' : '1x') + 'C' + G.ac.sig + ' A · ' + G.ac.kakMa + ' mA Tip ' + G.ac.kakTip],
      ['Parafudr (SPD)', 'DC Tip 2 ' + G.dcSpd.Ucpv + ' V · AC ' + G.ac.spd], ['Topraklama', G.toprak + ' mm² Cu → PDB']];
    var W = [46, 70], rh = 4.4, y = 0;
    T(0, 2.4, 2.2, 'GES HESAP ÖZETİ', true);
    L(0, y, W[0] + W[1], y);
    S.forEach(function (r) {
      if (!r[1]) { T(1, y - rh + 1.3, 1.45, r[0], true); }
      else { T(1, y - rh + 1.3, 1.35, r[0]); T(W[0] + 1, y - rh + 1.3, 1.35, r[1]); }
      y -= rh; L(0, y, W[0] + W[1], y);
    });
    L(0, 0, 0, y); L(W[0] + W[1], 0, W[0] + W[1], y); L(W[0], 0, W[0], y);
    return E;
  }

  function gesKontrolTablo(G) {
    var E = [], T = function (x, y, h, s, b, k) { E.push({ t: 'T', k: k || 'SEMA_YAZI', x: x, y: y, h: h, s: String(s), rot: 0, b: !!b }); };
    var L = function (x1, y1, x2, y2) { E.push({ t: 'L', k: 'SEMA_TABLO', x1: x1, y1: y1, x2: x2, y2: y2 }); };
    var W = [62, 38, 22], X = [0, 62, 100, 122], rh = 4.4, y = 0;
    T(0, 2.4, 2.2, 'GES KONTROLLERİ', true);
    L(0, y, X[3], y); ['Kontrol', 'Değer', 'Sonuç'].forEach(function (b, i) { T(X[i] + 1, y - rh + 1.3, 1.4, b, true); }); y -= rh; L(0, y, X[3], y);
    G.kontrol.forEach(function (q) {
      T(X[0] + 1, y - rh + 1.3, 1.3, q.ad); T(X[1] + 1, y - rh + 1.3, 1.3, q.deger);
      T(X[2] + 1, y - rh + 1.3, 1.3, q.seviye === 'UYGUN' ? 'UYGUN' : q.seviye === 'BİLGİ' ? 'BİLGİ' : q.seviye === 'UYARI' ? 'KONTROL' : 'UYGUN DEĞİL', q.seviye !== 'UYGUN', q.seviye === 'KRİTİK' ? 'SEMA_FAZ' : 'SEMA_YAZI');
      y -= rh; L(0, y, X[3], y);
    });
    X.forEach(function (x) { L(x, 0, x, y); });
    return E;
  }

  function gesNotlar(G) {
    var E = [], y = 0, T = function (s, b, h) { E.push({ t: 'T', k: b ? 'SEMA_BASLIK' : 'SEMA_YAZI', x: 0, y: y, h: h || 1.35, s: s, rot: 0, b: !!b }); y -= (h || 1.35) * 1.75; };
    T('NOTLAR', true, 2.2); y -= 1;
    ['1. Tesis, Elektrik Piyasasında Lisanssız Elektrik Üretim Yönetmeliği kapsamında çatı uygulaması (öz tüketim) olarak tasarlanmıştır.',
      '2. Üretim tesisinin AC kurulu gücü, bağlı tüketim tesisinin bağlantı anlaşmasındaki sözleşme gücünü aşamaz.',
      '3. DC tarafta güneş kablosu (H1Z2Z2-K, UV dayanımlı, çift yalıtımlı) kullanılacak; + ve − hatları ayrı güzergâhta, kısa ve döngü oluşturmayacak şekilde çekilecektir.',
      '4. Panel çerçeveleri ve taşıyıcı konstrüksiyon ' + G.toprak + ' mm² Cu iletkenle bina potansiyel dengeleme barasına (PDB) bağlanacaktır.',
      '5. DC ve AC taraflarda parafudr (SPD) kullanılacak; bina paratonerliyse ayırma mesafesi korunacak, sağlanamıyorsa Tip 1+2 seçilecektir.',
      '6. İnverterin dahili DC kaçak akım izleme (RDC-MU) özelliği yoksa AC tarafta Tip B kaçak akım rölesi kullanılacaktır.',
      '7. Sayaç, dağıtım şirketince onaylı çift yönlü elektronik sayaç olacak; şebeke kesildiğinde inverter adalanma korumasıyla devreden çıkacaktır.',
      '8. DC ve AC tarafta "DİKKAT: İKİ KAYNAKTAN BESLENEN TESİS" uyarı etiketleri pano ve sayaç üzerine konulacaktır.'].forEach(function (s) {
      var par = [], cur = '';
      s.split(' ').forEach(function (w) { if (yaziGen(cur + ' ' + w, 1.35) > 120 && cur) { par.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; });
      if (cur) par.push(cur); par.forEach(function (p) { T(p); });
    });
    return E;
  }

  function gesPafta(P, R, M) {
    var G = gesHesap(P, R);
    return Sm.paftaCiz(P, R, M || {}, { bloklar: [gesCiz(G), gesTablo(G), gesKontrolTablo(G), gesNotlar(G)], baslik: 'ÇATI GES ELEKTRİK PROJESİ', no: 'G' });
  }

  var api = { gesHesap: gesHesap, gesCiz: gesCiz, gesTablo: gesTablo, gesKontrolTablo: gesKontrolTablo, gesNotlar: gesNotlar, gesPafta: gesPafta };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanGes = api;
})(typeof window !== 'undefined' ? window : this);
