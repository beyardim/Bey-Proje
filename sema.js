/* Kolon şeması: Excel eklentisindeki KolonSemasiDXF (modDXF) çiziminin JavaScript karşılığı.
   semaCiz(proje, sonuc, yerlesim) -> ilkel listesi; svg / dxf / zip yazıcıları. */
(function (root) {
  // metin genişliği (mm): karakter sınıfına göre em genişliği; em ≈ 1,4·h (SVG font-size 1,38·h, DXF/PDF aynı oran)
  // gece 2027-01-01: yerine sığmayan abone adı iki satıra bölünür, yine sığmazsa küçülür. Dönüş: [{ s, h, y }], y: son satıra göre yükseklik
  function adSatir(ad, h, W) {
    var g = function (q) { return yaziGen(q, h) * 0.97; }, t = String(ad == null ? '' : ad), K = t.split(' '), L = [t], en = Infinity; if (g(t) > W) for (var i = 1; i < K.length; i++) { var a = K.slice(0, i).join(' '), b = K.slice(i).join(' '), m = Math.max(g(a), g(b)); if (m < en) { en = m; L = [a, b]; } }
    var f = Math.min(1, Math.max(0.55, W / Math.max.apply(null, L.map(g).concat([0.1])))); return L.map(function (q, j) { return { s: q, h: h * f, y: (L.length - 1 - j) * h * 1.35 }; });
  }
  // v169: sayaç etiketi In(Imaks) — Milli Akıllı Sayaç Teknik Şartnamesi md. 54 (tek faz 5(80) A, üç faz direkt/kombi 5(100) A; X5: 3x5 A)
  function sayacEtiket(o, tri) {
    if (o.sayacTipi === 'X5') return '3x5A';
    var s = String(o.sayacAmper || (tri ? '5(100)' : '5(80)')).replace(/\s+/g, '');
    return (tri ? '3x' : '') + s + 'A';
  }
  function yaziGen(s, h) {
    var w = 0; s = String(s);
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (/[0-9]/.test(c)) w += 0.64;
      else if (c === ' ') w += 0.27;
      else if (/[.,:;'!|·]/.test(c)) w += 0.28;
      else if (/[()\[\]\/]/.test(c)) w += 0.36;
      else if (/[%]/.test(c)) w += 0.88;
      else if (/[=+<>≤≥×−\-]/.test(c)) w += 0.62;
      else if (/[MWŞĞÜÖÇİ]/.test(c) && /[MW]/.test(c)) w += 0.88;
      else if (/[A-ZÇĞİÖŞÜΩ]/.test(c)) w += 0.70;
      else if (/[mw]/.test(c)) w += 0.86;
      else if (/[iljıtf]/.test(c)) w += 0.30;
      else if (/[²³]/.test(c)) w += 0.42;
      else w += 0.57;
    }
    return w * 1.4 * h;
  }
  'use strict';
  // Örnek proje kolon şeması (SEDAŞ düzeni) - ölçüler kullanıcının AutoCAD örneğinden alındı
  var STD = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 630];
  var HIDRO_RE = { test: function (t) { return /hidrofor|hydrofor|su deposu|pompa/.test(String(t || '').toLocaleLowerCase('tr').replace(/ı/g, 'i')); } };
  var RCD1 = [16, 20, 25, 32, 40, 63, 80, 100, 125], RCD3 = [25, 40, 63, 80, 100, 125, 160, 200, 250, 400, 630];
  function ustu(liste, I) { for (var i = 0; i < liste.length; i++) if (liste[i] >= I - 1e-9) return liste[i]; return liste[liste.length - 1]; }
  function alti(I) { var v = null; for (var i = 0; i < STD.length; i++) if (STD[i] < I - 1e-9) v = STD[i]; return v || I; }
  function tam(n) { return String(Math.round(n)); }
  function kablo(k) { return String(k || '').replace(/^(\S+)\s+/, '$1 mm² '); }

  // Kolon şeması - kullanıcının AutoCAD örneğindeki ikinci düzen (sayaç panosu barası S.D., daireler iki yanda)
  // ana potansiyel dengeleme barasına bağlanacaklar (yönetmelik + örnek projeler harmanı)
  function esAnaKesit(A0) { var pe = +(A0.peKesit || 16), y = Math.max(6, pe / 2); var st = [6, 10, 16, 25]; for (var i = 0; i < st.length; i++) if (st[i] >= y) return +(A0.anaEsKesit || st[i]); return +(A0.anaEsKesit || 25); }
  function esBaglantilar(P, R) {
    var A0 = (R.ayar || {}), es = esAnaKesit(A0), l = [];
    var cinsVar = function (c) { return (R.icmal || []).some(function (o) { return o.cins === c; }); };
    var hidro = (R.icmal || []).some(function (o, i) { return o.hidrofor || (((R.aboneler[i] || {}).girdiHatlar) || []).some(function (h) { return HIDRO_RE.test(h.aciklama); }); });
    if (hidro) l.push({ ad: 'Hidrofor / su deposu metal gövdesi', kesit: es });
    l.push({ ad: 'Ana su tesisatı (bina girişi)', kesit: es });
    if (A0.esGaz !== 'Yok') l.push({ ad: 'Doğalgaz tesisatı (yalıtım parçasından sonra)', kesit: es });
    if (A0.esIsitma !== 'Yok') l.push({ ad: 'Kalorifer / ısıtma tesisatı', kesit: es });
    if (cinsVar('ASANSÖR')) l.push({ ad: 'Asansör rayları ve metal aksamı', kesit: es });
    if (A0.esParatoner === 'Var') l.push({ ad: 'Paratoner iniş iletkeni (ayırma klemensi)', kesit: 16 });
    String(A0.esEk || '').split(/[;\n]/).map(function (t) { return t.trim(); }).filter(Boolean).forEach(function (t) { l.push({ ad: t, kesit: es }); });
    if (A0.esZayif !== 'Yok') l.push({ ad: 'Zayıf akım (Z.A.K., T.K., anten, diafon)', kesit: 16, zayif: true });   // en sağda, en üstte: birleşik şemada zayıf akım tarafına uzar
    return l;
  }
  // v229: ortak tesisatın kat kat armatür sayıları. Elle yazılan değer önce gelir; yoksa tesisat planından; kuyu aydınlatması "Var" ise kat başına 1.
  var ORTAK_TES = [['acil', 'ACİL AYDINLATMA', '3'], ['merdiven', 'MERDİVEN OTOMATİĞİ', '15'], ['kuyu', 'ASANSÖR KUYU AYDINLATMASI', '11']];
  function ortakTesisat(P, R) {
    var VR = typeof module !== 'undefined' ? require('./veri.js') : root.TuelsanVeri, no = function (k) { return VR.katNumara(k, { ayir: true }); }, O = P.ortakTes || {}, gir = O.kat || {}, KT = {}, sy = function (v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : null; };
    var kat = function (k) { var n = no(k); if (n == null) return null; return KT[n] = KT[n] || { no: n, ad: /^zemin$/i.test(String(k).trim()) ? 'Zemin kat' : String(k), plan: { acil: 0, merdiven: 0, kuyu: 0 } }; };
    (R.icmal || []).forEach(function (o, i) { kat(((P.aboneler || [])[i] || {}).kat || o.kat || ''); ((R.aboneler[i] && R.aboneler[i].altlar) || []).forEach(function (al) { kat(al.kat); }); }); var L = Object.keys(KT).map(function (k) { return KT[k]; }).sort(function (a, b) { return a.no - b.no; }), dis = [];
    ((R.planZayif && R.planZayif.ortak) || []).forEach(function (q) { var n = no(q.kat), k = n == null ? null : KT[n]; if (!k) { if (q.acil || q.merdiven) dis.push(q.kat || 'adsız kat'); return; } k.plan.acil += q.acil; k.plan.merdiven += q.merdiven; });
    var iA = -1, kaynak = null; (R.icmal || []).forEach(function (o, i) { var c = o.cins || ((P.aboneler || [])[i] || {}).cins; if (c === 'ORTAK ALAN' && (!kaynak || kaynak !== 'ORTAK ALAN')) { iA = i; kaynak = c; } else if (c === 'M.OTO' && iA < 0) { iA = i; kaynak = c; } });
    var tes = ORTAK_TES.map(function (t) { var W = sy(O[t[0] + 'W']) > 0 ? sy(O[t[0] + 'W']) : +t[2], v = L.map(function (k) { var e = sy((gir[k.no] || {})[t[0]]); return e != null ? Math.max(0, Math.round(e)) : t[0] === 'kuyu' ? (O.kuyu === 'Var' ? 1 : 0) : k.plan[t[0]]; }); return { k: t[0], ad: t[1], W: W, kat: v, n: v.reduce(function (a, b) { return a + b; }, 0), yukN: L.reduce(function (a, k, i) { return a + (t[0] === 'merdiven' && k.plan.merdiven ? 0 : v[i]); }, 0) /* planda çizili merdiven lambası kendi linyesinde zaten sayılır */, sig: O[t[0] + 'Sig'] || '1x10A', kablo: O[t[0] + 'Kab'] || '3x1,5 mm²' }; }); if (O.kuyu !== 'Var') tes[2].n = tes[2].yukN = 0; tes.forEach(function (t) { var q = Math.ceil(t.n / 9); if (q > 1 && !O[t.k + 'Sig']) t.sig = q + ' linye, 1x10A'; });
    return { katlar: L, hepsi: tes, tes: tes.filter(function (t) { return t.n > 0; }), dis: dis, panoAd: iA >= 0 ? String(R.icmal[iA].ad || 'Ortak alan').toLocaleUpperCase('tr') + ' PANOSU' : 'ORTAK ALAN PANOSU', panoYer: iA >= 0 ? String((P.aboneler[iA] || {}).kat || '') : 'ortak alan abonesi yok', panoVar: iA >= 0, iA: iA };
  }
  function semaCiz(P, R) {
    var E = [];
    var L = function (k, x1, y1, x2, y2, d) { E.push({ t: 'L', k: k, x1: x1, y1: y1, x2: x2, y2: y2, d: !!d }); };
    var B = function (k, x, y, w, h) { E.push({ t: 'R', k: k, x: x, y: y, w: w, h: h }); };
    var C = function (k, x, y, r) { E.push({ t: 'C', k: k, x: x, y: y, r: r }); };
    var F = function (k, pts) { E.push({ t: 'F', k: k, p: pts }); };
    var T = function (k, x, y, h, s) { if (s != null && String(s).trim() !== '') E.push({ t: 'T', k: k, x: x, y: y, h: h, s: String(s), rot: 0 }); };
    // sigorta sembolü: kutu + daire + eğik çizik (3 fazlıda üç, monofazede bir çizik)
    var sigortaDik = function (c, y0, tri) {   // dikey hat üzerinde, alt ucu y0
      B('SEMA_SEMBOL', c - 1.14, y0, 2.43, 4.93); C('SEMA_SEMBOL', c + 0.08, y0 + 2.45, 1.22);
      (tri ? [[-0.14], [0.48], [1.26]] : [[0.48]]).forEach(function (o) { L('SEMA_KORUMA', c - 1.86, y0 + o[0], c + 2.01, y0 + o[0] + 3.91); });
    };
    var sigortaYatay = function (x0, y, tri) {  // yatay hat üzerinde, sol ucu x0
      B('SEMA_SEMBOL', x0, y - 1.21, 5.06, 2.42); C('SEMA_SEMBOL', x0 + 2.62, y, 1.21);
      (tri ? [0, 0.69, 1.48] : [0.69]).forEach(function (o) { L('SEMA_KORUMA', x0 + o, y - 1.92, x0 + o + 3.88, y + 1.93); });
    };
    // kaçak akım koruma şalteri (iki kontak + açık kontak + test oku); kontaklar x1 < x2
    var kak = function (x1, y) {
      C('SEMA_SEMBOL', x1, y, 0.56); C('SEMA_SEMBOL', x1 + 2.92, y, 0.56);
      L('SEMA_SEMBOL', x1 + 1.63, y + 2.18, x1, y + 0.55);
      L('SEMA_SEMBOL', x1 + 0.81, y + 1.37, x1 - 1.25, y + 3.43);
      F('SEMA_SEMBOL', [[x1 - 0.82, y + 1.56], [x1 + 0.6, y + 1.56], [x1 - 0.82, y + 2.98]]);
    };
    var a = R.ana, n = Math.max(R.icmal.length, 1), ad = 12, panoXY = {};
    // hidrofor (su deposu pompası) çıkışları: hidrofor abonesinin tüm linyeleri ya da başka panodaki "Hidrofor" linyesi; panodan motor sembolüne kadar çizilir
    var motorlar = function (i) {
      var o = R.icmal[i], r = R.aboneler[i]; if (!o || !r) return [];
      var gh = r.girdiHatlar || [], m = [];
      (r.hatlar || []).forEach(function (h, k) {
        if (h.altPano || !(h.guc > 0)) return;
        var ac = String((gh[k] || {}).aciklama || '');
        if (o.hidrofor || HIDRO_RE.test(ac)) m.push({ h: h, no: k + 1, ayri: !!o.hidrofor, kaynak: o.ad, ad: HIDRO_RE.test(ac) ? ac.toLocaleUpperCase('tr') : 'HİDROFOR', mes: (gh[k] || {}).mesafe });
        else if (h.sarj) m.push({ h: h, no: k + 1, ayri: false, sarj: true, barali: !!h.barali, kaynak: o.ad, ad: 'Araç Şarj', mes: (gh[k] || {}).mesafe });   // EV şarj ünitesi: panodan ayrı çıkış, uçta ok
      });
      return m;
    };
    var motorYazi = function (mo) { var kw = (mo.h.guc || 0) * (mo.h.adet || 1) / 1000; return String(kw.toFixed(kw < 10 ? 2 : 1)).replace(/\.?0+$/, '').replace('.', ',') + ' kW · ' + (mo.h.faz === 'RST' ? '3~ 380V' : '1~ 220V'); };
    // ---- kat bantları: aboneler bulundukları kata göre yerleşir (alt katlar aşağıda); sol/sağ dağılım çizgiler kesişmeyecek sırada
    var katNo = function (k) { return (typeof module !== 'undefined' ? require('./veri.js') : root.TuelsanVeri).katNumara(k, { ayir: true }); };   // v135: veri.js katNumara (numarasız bodrum −1,5: önceki bant sırası)
    var katAd = function (k) { var t = String(k || ''); if (/^zemin$/i.test(t.trim())) return 'ZEMİN KAT'; return t.toLocaleUpperCase('tr').replace(/^(\d+)\.?\s*KAT$/, '$1. KAT') || 'KAT BELİRTİLMEMİŞ'; };
    var ab = R.icmal.map(function (o, i) { var k = (P.aboneler[i] || {}).kat || o.kat || ''; return { i: i, kat: k, no: katNo(k) }; });
    var bantVar = ab.some(function (q) { return q.no != null; });
    var gruplar = [];
    ab.slice().sort(function (x, y) { var a1 = x.no == null ? -999 : x.no, b1 = y.no == null ? -999 : y.no; return a1 - b1 || x.i - y.i; }).forEach(function (q) {
      var key = bantVar ? (q.no == null ? '?' : String(q.no)) : 'tek', g = gruplar[gruplar.length - 1];
      if (!g || g.key !== key) { g = { key: key, ad: q.no == null ? 'KAT BELİRTİLMEMİŞ' : katAd(q.kat), sol: [], sag: [] }; gruplar.push(g); }
      (solT() <= sagT() ? g.sol : g.sag).push(q.i);   // toplamı az olan tarafa
    });
    function solT() { return gruplar.reduce(function (s2, g) { return s2 + (g.sol.length); }, 0); }
    function sagT() { return gruplar.reduce(function (s2, g) { return s2 + (g.sag.length); }, 0); }
    // başka kattaki alt panolar (villa / dubleks üst katı) kendi katının bandına, üst panonun tarafına yerleşir
    var tasinan = {};
    if (bantVar) R.icmal.forEach(function (o, i) {
      ((R.aboneler[i] && R.aboneler[i].altlar) || []).forEach(function (al, k) {
        var no = katNo(al.kat); if (no == null || no === ab[i].no) return;
        var id = 'a' + i + '.' + k, gp = gruplar.filter(function (g) { return g.sol.indexOf(i) >= 0 || g.sag.indexOf(i) >= 0; })[0], sol = gp ? gp.sol.indexOf(i) >= 0 : true;
        var g = gruplar.filter(function (g2) { return g2.key === String(no); })[0];
        if (!g) { g = { key: String(no), ad: katAd(al.kat), sol: [], sag: [] }; gruplar.push(g); }
        (sol ? g.sol : g.sag).push(id); tasinan[id] = true;
      });
    });
    gruplar.sort(function (x, y) { var a1 = x.key === '?' ? -999 : +x.key, b1 = y.key === '?' ? -999 : +y.key; return a1 - b1; });
    var ALT_ADIM = 13.5, altSay = function (i) { if (i == null || typeof i === 'string') return 0; return ((R.aboneler[i] && R.aboneler[i].altlar) || []).filter(function (al, k) { return !tasinan['a' + i + '.' + k]; }).length + motorlar(i).length; };
    var altYOf = {};
    // v205: baralı pano (sayaç çıkışı): şarj çıkışları buradan ayrılır, daire panosundan çıkmaz (SEDAŞ)
    var barSay = function (i) { var r = R.aboneler[i]; if (!r || !r.barali) return 0; return motorlar(i).filter(function (m) { return m.barali; }).length + (r.altlar || []).filter(function (al) { return al.barali; }).length; };
    var BAR_H = 21, BAR_A = 9, barVar = R.icmal.some(function (o, i) { return barSay(i) > 0; }), barY = 30.5, barX2 = -1e9;
    var yOf = {}, yb0 = 48.3 + (barVar ? BAR_H : 0), satir = 22, bantlar = [], yy0 = yb0 - satir / 2;
    gruplar.forEach(function (g) {
      var r = Math.max(g.sol.length, g.sag.length, 1), yb1 = yy0;
      for (var k = 0; k < r; k++) {   // alt panosu olan satır, alt pano kolonları için yukarıya doğru uzar
        var ek = ALT_ADIM * Math.max(altSay(g.sol[k]), altSay(g.sag[k]));
        [g.sol[k], g.sag[k]].forEach(function (q) { if (q == null) return; if (typeof q === 'string') altYOf[q] = yy0 + satir / 2; else yOf[q] = yy0 + satir / 2; });
        yy0 += satir + ek;
      }
      bantlar.push({ ad: g.ad, y1: yb1, y2: yy0 });
    });
    var solL = [], sagL = [];
    var sayi_ = function (q) { return typeof q === 'number'; };
    gruplar.forEach(function (g) { solL = solL.concat(g.sol.filter(sayi_)); sagL = sagL.concat(g.sag.filter(sayi_)); });
    var sira = solL.concat(sagL.slice().reverse()), posOf = {}; sira.forEach(function (i, k) { posOf[i] = k; });
    var nL = solL.length;
    var bx1 = 0, c0 = bx1 + 7.91, 
      colX = (function () { var l = [], x9 = c0; sira.forEach(function (i, k) { var b = barSay(i) * BAR_A; if (k && b && k >= nL) x9 += b + 3; l.push(x9); x9 += ad + (b && k < nL ? b + 3 : 0); }); return l; })(),   // baralı panolu sütunun şarj çıkışları tarafında yer açılır
      col = function (i) { return i < 0 || colX[i] == null ? c0 + i * ad : colX[i]; };
    var bx2 = col(n - 1) + 10.04, yb = 6.93;                 // bara üst kenarı
    var tY = function (i) { return yOf[i] != null ? yOf[i] : yb0; };
    var AL = c0 - 48.29, AR = col(n - 1) + 2.82 + 48.29;      // sol ve sağ daire panolarının hatta bakan kenarı
    // bara (S.D.)
    B('SEMA_HAT', bx1, 0, bx2 - bx1, yb); L('SEMA_HAT', bx1, 3.7, bx2, 3.7);
    F('SEMA_HAT', [[bx1, 0], [bx2, 0], [bx2, 3.7], [bx1, 3.7]]);
    T('SEMA_YAZI', (bx1 + bx2) / 2 - 2.6, 4.16, 2.2, 'S.D.'); T('SEMA_YAZI', bx1 - 5.97, 2.87, 2.2, 'AT');
    // topraklama: ana topraklama iletkeni -> potansiyel dengeleme barası (PDB) -> ayrım düzeneği -> topraklayıcı
    var A0 = (R.ayar || {}), sis = (A0.sebekeTipi || 'TT') + ' SİSTEM', pe = (A0.peKesit || 16) + ' mm²';
    var xt = Math.max(bx2 + 25, bx1 + 52), py = 1.85;
    L('SEMA_PE', bx2, py, xt, py, 1); F('SEMA_PE', [[bx2 - 0.35, py - 0.35], [bx2 + 0.35, py - 0.35], [bx2 + 0.35, py + 0.35], [bx2 - 0.35, py + 0.35]]);
    T('SEMA_YAZI', xt - 23.09, py - 7.9, 2.75, sis);
    L('SEMA_PE', xt, py, xt, -16.2, 1); L('SEMA_TOPRAK', xt - 0.6, -6.5, xt + 0.6, -7.5); L('SEMA_TOPRAK', xt - 0.6, -7.5, xt + 0.6, -6.5); L('SEMA_TOPRAK', xt + 0.9, -7, xt + 4, -7);
    T('SEMA_ETIKET', xt + 4.45, -7.5, 1.48, pe);
    // ana potansiyel dengeleme: PDB'ye bağlanan iletken parçalar (İç Tesisler Yön. / HD 60364-5-54: en büyük koruma iletkeninin yarısı, en az 6 mm² Cu, 25 mm²'yi aşmaz)
    var esZ = null, esB = esBaglantilar(P, R), nB = esB.length, bx0 = xt + 3.6, bdx = 3.3, pdbR = Math.max(xt + 19.03, bx0 + (nB - 1) * bdx + 2.6);
    B('SEMA_TOPRAK', xt - 19.65, -17.75, pdbR - (xt - 19.65), 1.55);
    for (var hx = xt - 19.65; hx < pdbR - 0.5; hx += 1.2) L('SEMA_TOPRAK', hx, -17.75, Math.min(hx + 1.2, pdbR), -16.2);
    [-15, -8, 0].forEach(function (d) { C('SEMA_TOPRAK', xt + d, -16.97, 0.35); });
    T('SEMA_YAZI', xt - 22.78, -10.0, 1.39, 'Potansiyel Dengeleme'); T('SEMA_YAZI', xt - 22.78, -12.2, 1.39, 'Barası (PDB)'); T('SEMA_YAZI', xt - 22.78, -14.4, 1.2, '(30x5) mm Cu bara');
    L('SEMA_TOPRAK', xt - 0.6, -17.75, xt - 0.6, -46); L('SEMA_TOPRAK', xt + 0.6, -17.75, xt + 0.6, -46);
    T('SEMA_YAZI', xt - 15.11, -23.6, 1.39, A0.serit1 || '2(30x3,5 mm)'); T('SEMA_YAZI', xt - 15.11, -25.93, 1.39, A0.serit2 || 'Galvaniz Şerit'); T('SEMA_YAZI', xt - 15.11, -28.1, 1.15, '(bağlantı filizi)');
    var esW = Math.max.apply(null, esB.map(function (b) { return yaziGen(b.ad, 1.2); }).concat([0])), xe = bx0 + nB * bdx + 1.2, yB = function (k) { return -21.2 - (nB - 1 - k) * 3.7; };
    esB.forEach(function (b, k) {     // en soldaki en derine iner: hatlar birbirini kesmez
      var xb = bx0 + k * bdx, yb2 = yB(k);
      C('SEMA_TOPRAK', xb, -16.97, 0.35); var e0 = E.length; L('SEMA_PE', xb, -17.75, xb, yb2, 1); L('SEMA_PE', xb, yb2, xe, yb2, 1);
      L('SEMA_TOPRAK', xe, yb2 - 0.9, xe, yb2 + 0.9); L('SEMA_TOPRAK', xe + 0.5, yb2 - 0.9, xe + 0.5, yb2 + 0.9);
      T('SEMA_YAZI', xe + 1.4, yb2 - 0.55, 1.2, b.ad); T('SEMA_ETIKET', xe + 1.4 + esW + 1.0, yb2 - 0.55, 1.2, b.kesit + ' mm² Cu');
      if (b.zayif) { for (var q = e0; q < E.length; q++) E[q].esz = true; esZ = { x: xb, y: yb2, xe: xe, ad: b.ad, kesit: b.kesit }; }
    });
    var yN = yB(0) - 4.2;
    T('SEMA_YAZI', bx0 - 1, yN, 1.15, 'Banyo / duş mahallerinde tamamlayıcı eşpotansiyel: ' + (A0.esKesit || 4) + ' mm² Cu (her bağımsız bölümde,');
    T('SEMA_YAZI', bx0 - 1, yN - 1.9, 1.15, 'metal küvet, duş teknesi, su ve ısıtma boruları birbirine ve koruma iletkenine bağlanır).');
    B('SEMA_TOPRAK', xt - 1.2, -50.6, 2.4, 4.6); C('SEMA_TOPRAK', xt, -47.2, 0.6); C('SEMA_TOPRAK', xt, -49.4, 0.6);
    T('SEMA_YAZI', xt - 21, -48.8, 1.39, 'Ayrım Düzeneği');
    L('SEMA_TOPRAK', xt - 0.6, -50.6, xt - 0.6, -70); L('SEMA_TOPRAK', xt + 0.6, -50.6, xt + 0.6, -70);
    L('SEMA_TOPRAK', xt - 2, -68.2, xt, -71.2); L('SEMA_TOPRAK', xt + 2, -68.2, xt, -71.2);
    T('SEMA_YAZI', xt - 26, -57.5, 1.39, A0.kazik1 || 'Ø' + String((R.toprak || {}).dc || 20) + ' mm H=' + String((R.toprak || {}).lc || 1.5) + 'm'); T('SEMA_YAZI', xt - 26, -59.9, 1.39, A0.kazik2 || 'Galvaniz Topraklama Kazığı');
    T('SEMA_YAZI', xt - 8.5, -74.6, 1.2, A0.topraklayici || 'Temel Topraklamaya');
    // enerji girişi
    var gx = bx1 - 40.78, gy = -14.09, ex = Math.max(bx1 + 3, Math.min(bx2 - 3, (bx1 + bx2) / 2 - (bx2 - bx1 > 40 ? 10.9 : 0)));
    // v195: yapı bağlantı kutusu (kofre) seçilirse şebeke ile ana sigorta arasına çizilir (EİTY md. 18: kofrede yangın koruma; tek sayaçta kofre yapılmaz)
    var kf = R.ana && R.ana.kofre, sx = kf ? gx - 15 : gx;
    C('SEMA_SEMBOL', sx, gy, 2.07); T('SEMA_YAZI', sx - 2.3, gy - 3.69, 1.15, (P.bolge && P.bolge !== 'Diğer' ? P.bolge : 'SEDAŞ').toLocaleUpperCase('tr'));
    if (kf) {
      var kc = gx - 6.5;
      L('SEMA_HAT', sx + 2.07, gy, kc - 2.2, gy); L('SEMA_HAT', kc + 2.2, gy, gx + 2.07, gy);
      B('SEMA_SEMBOL', kc - 4, gy - 3, 8, 6, true);                        // kofre gövdesi (kesikli)
      B('SEMA_SEMBOL', kc - 2.2, gy - 0.8, 4.4, 1.6); L('SEMA_SEMBOL', kc - 2.2, gy, kc + 2.2, gy);   // NH bıçaklı sigorta
      T('SEMA_YAZI', kc - yaziGen('KOFRE', 1.2) / 2, gy + 3.8, 1.2, 'KOFRE');
      var kyz = '3x' + kf.sigorta + 'A NH'; T('SEMA_ETIKET', kc - yaziGen(kyz, 1.15) / 2, gy - 5.1, 1.15, kyz);
    }
    var mevcut = P.tur === 'Güç artışı' ? '(Mevcut)' : '';
    var x = gx + 2.07;
    if (a.tip === 'YKŞ') {   // tek cihaz: yük kesme + termik/manyetik + kaçak akım (toroid şalterin içinde); yatay hatta, ölçek 0,8
      var ys = 0.8, y0 = gx + 17, ykA = a.sigortaVar && a.sigorta ? a.sigorta : ustu(RCD3, a.I);
      L('SEMA_HAT', x, gy, y0, gy);
      var P_ = function (lx, ly) { return [y0 - ly * ys, gy + lx * ys]; }, YL = function (lx1, ly1, lx2, ly2, dsh) { var p = P_(lx1, ly1), q = P_(lx2, ly2); L('SEMA_SEMBOL', p[0], p[1], q[0], q[1], dsh); };
      YL(0, 0, 0, -5); YL(-0.7, -2.8, 0.7, -1.6); YL(-0.6, -4.4, 0.6, -5.6); YL(0.6, -4.4, -0.6, -5.6);
      YL(0, -10, -2.6, -5.2); YL(0, -10, 0, -11.2);
      YL(-1.2, -11.2, 1.2, -11.2); YL(1.2, -11.2, 1.2, -13.6); YL(1.2, -13.6, -1.2, -13.6); YL(-1.2, -13.6, -1.2, -11.2);
      YL(0, -13.6, 0, -24);
      for (var ei = 0; ei < 24; ei++) { var a1 = ei * Math.PI / 12, a2 = (ei + 1) * Math.PI / 12; YL(2 * Math.cos(a1), -17.2 + 0.8 * Math.sin(a1), 2 * Math.cos(a2), -17.2 + 0.8 * Math.sin(a2)); }   // toroid (elips 2 x 0,8)
      YL(-2, -17.2, -5.8, -17.2); YL(-11, -15.8, -5.8, -15.8); YL(-5.8, -15.8, -5.8, -18.6); YL(-5.8, -18.6, -11, -18.6); YL(-11, -18.6, -11, -15.8);
      YL(-8.4, -15.8, -8.4, -7.6, true); YL(-8.4, -7.6, -1.3, -7.6, true);   // mekanik bağlantı (kesik)
      var pm = P_(-8.4, -17.2), pi = P_(0, -12.4);
      E.push({ t: 'T', k: 'SEMA_ETIKET', x: pm[0] - yaziGen('IΔ>', 1.0) / 2, y: pm[1] - 0.36, h: 1.0, s: 'IΔ>', rot: 0 });
      E.push({ t: 'T', k: 'SEMA_ETIKET', x: pi[0] - yaziGen('I>', 0.9) / 2, y: pi[1] - 0.32, h: 0.9, s: 'I>', rot: 0 });
      var yz = [mevcut, 'YKŞ', '4x' + ykA + 'A', String(a.kar || '300mA').replace('mA', ' mA'), a.kA ? String(a.kA).replace(/\s*kA/i, ' kA') : ''].filter(Boolean);
      yz.forEach(function (q, j) { E.push({ t: 'T', k: 'SEMA_ETIKET', x: gx + 26.6 - yaziGen(q, 1.4) / 2, y: gy + 3.6 + (yz.length - 1 - j) * 2.1, h: 1.4, s: q, rot: 0 }); });
      L('SEMA_HAT', gx + 17 + 24 * ys, gy, gx + 39.02, gy);
    } else {
    if (a.sigortaVar && a.sigorta) {
      L('SEMA_HAT', x, gy, gx + 16.15, gy);
      C('SEMA_SEMBOL', gx + 16.56, gy, 0.41); C('SEMA_SEMBOL', gx + 19.98, gy, 0.41); L('SEMA_SEMBOL', gx + 20.39, gy, gx + 16.87, gy + 3.18);
      L('SEMA_SEMBOL', gx + 19.39, gy + 2.72, gx + 18.31, gy + 1.88); F('SEMA_SEMBOL', [[gx + 19.22, gy + 2.72], [gx + 20.49, gy + 3.94], [gx + 19.57, gy + 2.72]]);
      T('SEMA_ETIKET', gx + 13.76, gy + 7.48, 1.49, mevcut); T('SEMA_ETIKET', gx + 14.65, gy + 4.97, 1.49, '3x' + a.sigorta + 'A'); if (a.kA) T('SEMA_ETIKET', gx + 14.65, gy - 2.6, 1.3, String(a.kA).replace(/\s*kA/i, ' kA'));
      x = gx + 20.35;
    }
    var kr = ustu(RCD3, a.sigortaVar && a.sigorta ? a.sigorta : a.I);
    L('SEMA_HAT', x, gy, gx + 30.55, gy); kak(gx + 31.1, gy); L('SEMA_HAT', gx + 34.56, gy, gx + 39.02, gy);
    T('SEMA_ETIKET', gx + 27.27, gy + 8.3, 1.49, mevcut); T('SEMA_ETIKET', gx + 28.25, gy + 6.09, 1.39, '4x' + kr + 'A'); T('SEMA_ETIKET', gx + 27.95, gy + 3.98, 1.39, String(a.kar || '300mA').replace('mA', ' mA'));
    }
    L('SEMA_HAT', gx + 39.02, gy, gx + 39.02, gy + 10.58); L('SEMA_HAT', gx + 39.02, gy + 10.58, ex, gy + 10.58); L('SEMA_HAT', ex, gy + 10.58, ex, 0);
    T('SEMA_YAZI', gx + 39.97, gy + 6.31, 1.45, 'ENERJİ GİRİŞİ');
    if (a.beslemeVar && a.kesit) T('SEMA_ETIKET', gx + 40.54, gy + 3.79, 1.36, kablo(a.kabloYazi) + ' -- ' + tam(a.L) + 'm.');
    // aboneler
    R.icmal.forEach(function (o, i) {
      var c = col(posOf[i]), tri = o.faz !== 'Monofaze', g = P.aboneler[i] || {}, y = tY(i), sol = posOf[i] < nL;
      var hs = (R.aboneler[i] ? R.aboneler[i].hatlar : []).reduce(function (m, h) { return h.altPano || h.barali ? m : Math.max(m, +h.sigorta || 0); }, 0);
      var sc_ = R.secicilik && R.secicilik.satirlar[i];   // daire panosu girişi seçicilik hesabıyla aynı
      var sig = o.sigorta || 0, ust = sc_ && sc_.pano ? sc_.pano : Math.min(sig || Infinity, Math.max(alti(sig), hs ? ustu(STD, hs + 1) : 0)), rc = ustu(tri ? RCD3 : RCD1, ust);
      // sayaç öncesi sigorta ve sayaç
      L('SEMA_HAT', c, yb, c, 10.13); sigortaDik(c, 10.13, tri); L('SEMA_HAT', c, 15.06, c, 18.82);
      var sgY = (tri ? '3x' : '1x') + sig + 'A', sgH = 1.53 * Math.min(1, 5 / sgY.length); T('SEMA_ETIKET', c - 2.2 - sgY.length * sgH * 0.8, 11.91, sgH, sgY);   // 3x100A yandaki kolonun koruma iletkenine binmez
      if (o.kA) { var kat_ = String(o.kA).replace(/\s*kA/i, ' kA'); T('SEMA_ETIKET', c - 2.2 - kat_.length * 1.3 * 0.8, 9.7, 1.3, kat_); }
      L('SEMA_PE', c + 2.82, yb, c + 2.82, 18.82, 1);
      B('SEMA_SEMBOL', c - 1.24, 18.82, 5.86, 8.78); L('SEMA_SEMBOL', c - 1.24, 20.29, c + 4.62, 20.29); L('SEMA_SEMBOL', c - 1.24, 21.21, c + 4.62, 21.21);
      T('SEMA_YAZI', c - 0.22, 22.36, 1.53, o.sayacTipi === 'X5' ? 'X5' : 'Wh');
      if (o.sayacTipi === 'Kombi') T('SEMA_YAZI', c - 0.5, 25.2, 1.0, 'Kombi');
      var seT = sayacEtiket(o, tri); if (seT) E.push({ t: 'T', k: 'SEMA_ETIKET', x: c - 1.24 - 0.6, y: 23.21 - yaziGen(seT, 1.4) / 2, h: 1.4, s: seT, rot: 90 });   // sayaç kutusunun soluna, 90° döndürülmüş
      // kolon hattı: faz düz, PE kesik; dönüşte PE altta kalır, çizgiler kesişmez
      var xf = sol ? c + 2.82 : c, xp = sol ? c : c + 2.82;
      L('SEMA_HAT', xf, 27.6, xf, y); L('SEMA_PE', xp, 27.6, xp, y - 2.92, 1);
      // v205: baralı pano: sayaçtan gelen hat baraya girer; daire kolonu ve her şarj çıkışı (kendi sigortasıyla) baradan ayrılır
      var nB = barSay(i), Rd = (R.aboneler[i] || {}).daire, bCik = [], dB = sol ? 1 : -1, hB = function (k) { return xf + dB * (BAR_A * (k + 1) - 2.2); };
      if (nB) {
        var bL = barY, bBar = barY + 9, bUst = barY + BAR_H - 3.2, xB1 = sol ? c - 2.2 : hB(nB - 1) - 5, xB2 = sol ? hB(nB - 1) + 5.4 : c + 5, xPb = sol ? xp : xp, yPb = barY + 6;
        barX2 = Math.max(barX2, xB2); B('SEMA_SEMBOL', xB1, bL, xB2 - xB1, bUst - bL);
        var xu1 = sol ? c - 1 : hB(nB - 1) - 1.6, xu2 = sol ? hB(nB - 1) + 1.6 : c + 1.2;
        F('SEMA_HAT', [[xu1, bBar - 0.35], [xu2, bBar - 0.35], [xu2, bBar + 0.35], [xu1, bBar + 0.35]]); C('SEMA_HAT', xf, bBar, 0.45);
        [['BARALI PANO', 1.25, 3.4, 'SEMA_BASLIK'], ['(bara mühürlü)', 1.0, 1.4, 'SEMA_KORUMA']].forEach(function (q) { var gB = yaziGen(q[0], 1), hB2 = Math.min(q[1], (xB2 - xB1 - 7) / gB); T(q[3], sol ? xf + 1.1 : xf - 1.1 - gB * hB2, bL + q[2], hB2, q[0]); });
        L('SEMA_PE', xPb, yPb, hB(nB - 1) - dB * 3.1, yPb, 1);
        bCik = Array.apply(null, Array(nB)).map(function (q, k) { return { f: hB(k), p: hB(k) - dB * 3.1 }; });
      }
      var bNo = 0, barCikis = function (ya, h3, tri3, sigY) {   // k. çıkış: bara, sigorta, dikey hat ve koruma iletkeni; yatay dönüş ya
        var q = bCik[bNo++]; L('SEMA_HAT', q.f, bBar, q.f, bBar + 1.6); sigortaDik(q.f, bBar + 1.6, tri3); L('SEMA_HAT', q.f, bBar + 6.53, q.f, ya); L('SEMA_PE', q.p, yPb, q.p, ya - 2.1, 1);
        E.push({ t: 'T', k: 'SEMA_ETIKET', x: sol ? q.f + 3.5 : q.f - 2.2, y: bBar + 1.7, h: 1.15, s: sigY, rot: 90 }); return q;
      };
      var A = sol ? AL : AR, s = sol ? 1 : -1;                     // s: panodan hatta doğru yön
      var X = function (d) { return A + s * d; };
      L('SEMA_HAT', X(17.13), y, xf, y); L('SEMA_PE', A, y - 2.92, xp, y - 2.92, 1);
      sigortaYatay(sol ? X(12.07) : X(17.13), y, tri);
      T('SEMA_ETIKET', (sol ? X(12.07) : X(17.13)) + 0.95, y + 2.86, 1.4, (tri ? '3x' : '1x') + ust + 'A');
      L('SEMA_HAT', X(6.58), y, X(12.07), y);
      kak(sol ? X(3.1) : X(6.02), y); L('SEMA_HAT', A, y, X(2.54), y);
      T('SEMA_ETIKET', (sol ? X(3.1) : X(6.02)) - 0.27, y + 6.58, 1.4, (tri ? '4x' : '2x') + rc + ' A'); T('SEMA_ETIKET', (sol ? X(3.1) : X(6.02)) - 0.26, y + 4.14, 1.4, String(o.kar || '30mA').replace('mA', ' mA'));
      var kbY = String(o.kabloYazi).replace(/^(\S+)/, '$1mm²'), kbG = yaziGen(kbY, 1.45) * 0.95; T('SEMA_ETIKET', (sol ? X(12.07) : X(17.13)) + 0.76, y - 4.9, sol || kbG < 16.1 ? 1.45 : 1.45 * 16 / kbG, kbY);   // sağda daire panosuna binmez
      if (o.L > 0 && (R.ayar || {}).kolonBoy !== 'Gizle') T('SEMA_ETIKET', (sol ? X(12.07) : X(17.13)) + 0.76, y - 6.9, 1.45, String(Math.round(o.L * 10) / 10).replace('.', ',') + ' m');   // kolon hattı boyu (hesaptaki L)
      // daire panosu
      var px = sol ? A - 3.37 : A; panoXY[i] = { cx: px + 1.685, y: y, alt: y - 5.52, ust: y + 5.5, sol: sol };
      B('SEMA_SEMBOL', px, y - 5.52, 3.37, 11.02); F('SEMA_SEMBOL', [[px + (sol ? 1.68 : 0), y - 5.52], [px + (sol ? 3.37 : 1.69), y - 5.52], [px + (sol ? 3.37 : 1.69), y + 5.5], [px + (sol ? 1.68 : 0), y + 5.5]]);
      var tx = sol ? A - 21.37 : A + 5.4;
      // yazı hiyerarşisi: abone adı kalın ve büyük, durum ve güçler ince ve eşit boyda
      if (o.ad != null && String(o.ad).trim() !== '') adSatir(o.ad, 1.65, sol ? 17.2 : 99).forEach(function (q) { E.push({ t: 'T', k: 'SEMA_BASLIK', x: tx, y: y + 2.75 + q.y, h: q.h, s: q.s, rot: 0, b: true }); });
      T('SEMA_YAZI', tx, y + 0.75, 1.2, o.durum === 'Güç artışı' ? 'GÜÇ ARTIŞI' : (o.durum.toLocaleUpperCase('tr') + ' ABONE'));
      T('SEMA_YAZI', tx, y - 1.3, 1.2, 'K.G.: ' + tam(Rd ? Rd.kurulu : o.kurulu) + ' W'); T('SEMA_YAZI', tx, y - 3.2, 1.2, 'T.G.: ' + tam(Rd ? Rd.talep : o.talep) + ' W');
      if (o.baraliTek) T('SEMA_YAZI', tx, y - 7.0, 1.2, 'Baralı pano (sayaç çıkışı)');   // yalnız şarj abonesi: panonun kendisi baralı pano
      T('SEMA_FAZ', tx, y - 5.1, 1.2, ((g.kat || o.kat) ? (g.kat || o.kat) + ' · ' : '') + 'Faz ' + o.atananFaz);
      // alt panolar: daire panosundan çıkan ayrı kolon (sigorta + kablo) ve ayrı pano olarak çizilir
      var altL = (R.aboneler[i] && R.aboneler[i].altlar) || [], xc = px + 1.685, d = sol ? -1 : 1;
      var kk = 0;
      // hidrofor çıkışları alt panolardan önce (en alttaki satırlar); alt pano varsa ayrı yükselen hatla, kesişmeden
      var mOf = altL.length ? 1.25 : 0, mPE = altL.length ? 0.45 : -1.1, mSon = null;
      var motL = motorlar(i), altBar = altL.filter(function (al, k) { return al.barali && !tasinan['a' + i + '.' + k]; }).length, kkB = motL.length + altL.filter(function (al, k) { return !tasinan['a' + i + '.' + k]; }).length - altBar - motL.filter(function (m) { return m.barali; }).length;   // baralı pano çıkışları üst satırlarda: panodan yükselen hatları kesmez
      motL.forEach(function (mo, k) {
        var ks = mo.barali ? kkB++ : kk++, ya = y + 17 + ALT_ADIM * ks, h = mo.h, tri = h.faz === 'RST';
        var xcm = xc + d * mOf, xpe = xc + d * mPE;
        var xs = sol ? xc - 8.06 : xc + 3, xm = sol ? xc - 19.6 : xc + 19.6, rm = 2.1;   // sigorta sol kenarı, motor merkezi
        var bq = mo.barali ? barCikis(ya, h, tri, (tri ? '3x' : '') + (h.egri || 'C') + (h.sigorta || '') + 'A') : null;
        if (bq) L('SEMA_HAT', bq.f, ya, sol ? xs : xs + 5.06, ya);
        else { L('SEMA_HAT', xcm, mSon != null ? mSon : y + 5.5, xcm, ya);
        L('SEMA_HAT', xcm, ya, sol ? xs + 5.06 : xs, ya); sigortaYatay(xs, ya, tri); }
        var xr = sol ? xc - 14.5 : xc + 11.6, rcA = ustu(tri ? RCD3 : RCD1, +h.sigorta || 0);
        L('SEMA_HAT', sol ? xm + rm : xs + 5.06, ya, xr - 0.56, ya); kak(xr, ya); L('SEMA_HAT', xr + 3.48, ya, sol ? xs : xm - rm, ya);
        T('SEMA_ETIKET', xr - 0.3, ya + 5.9, 1.2, (tri ? '4x' : '2x') + rcA + ' A'); T('SEMA_ETIKET', xr - 0.3, ya + 4.0, 1.2, '30 mA');
        if (!bq) T('SEMA_ETIKET', xs + 0.2, ya + 2.5, 1.3, (tri ? '3x' : '') + (h.egri || 'C') + (h.sigorta || '') + 'A');
        // motor (pompa): daire içinde M ve faz sayısı; gövdesi koruma iletkeniyle bağlı
        if (mo.sarj) { var xp0 = sol ? xm + rm - 3 : xm - rm; B('SEMA_SEMBOL', xp0, ya - 3, 3, 6); F('SEMA_KORUMA', [[xp0, ya + 3], [xp0 + 3, ya + 3], [xp0 + 3, ya - 3]]); }   // şarj panosu: kutu + dolu üçgen (daire panosu gibi)
        else { C('SEMA_SEMBOL', xm, ya, rm); T('SEMA_YAZI', xm - yaziGen('M', 1.3) / 2, ya + 0.05, 1.3, 'M'); T('SEMA_YAZI', xm - yaziGen(tri ? '3~' : '1~', 0.95) / 2, ya - 1.45, 0.95, tri ? '3~' : '1~'); }
        if (!bq) L('SEMA_PE', xpe, mSon != null ? mSon - 2.1 : y + 5.5, xpe, ya - 2.1, 1); L('SEMA_PE', bq ? bq.p : xpe, ya - 2.1, mo.sarj ? (sol ? xm + rm : xm - rm) : xm, ya - 2.1, 1);
        var adY = mo.ad, kgY = mo.sarj ? 'K.G.: ' + tam((h.guc || 0) * (h.adet || 1)) + ' W   T.G.: ' + tam((h.guc || 0) * (h.adet || 1)) + ' W' : motorYazi(mo), kyY = mo.sarj ? 'İlave Güç' : (mo.ayri ? '' : (mo.kaynak || '') + ' panosundan · L' + mo.no);
        var xb = sol ? xm - rm - 1.4 - Math.max(yaziGen(adY, 1.35), yaziGen(kgY, 1.15), kyY ? yaziGen(kyY, 1.1) : 0) : xm + rm + 1.4;
        if (mo.sarj) {   // kısa dört satır: sol tarafta kat bandının çizgisine taşmaz
          var kgW = 'K.G.: ' + tam((h.guc || 0) * (h.adet || 1)) + ' W', tgW = 'T.G.: ' + tam((h.guc || 0) * (h.adet || 1)) + ' W';
          xb = sol ? xm - rm - 1.4 - Math.max(yaziGen(adY, 1.35), yaziGen(kgW, 1.15), yaziGen(kyY, 1.1)) : xm + rm + 1.4;
          E.push({ t: 'T', k: 'SEMA_BASLIK', x: xb, y: ya + 2.7, h: 1.35, s: adY, rot: 0, b: true });
          T('SEMA_YAZI', xb, ya + 0.6, 1.15, kgW); T('SEMA_YAZI', xb, ya - 1.3, 1.15, tgW); T('SEMA_FAZ', xb, ya - 3.2, 1.1, kyY);
        } else {
        E.push({ t: 'T', k: 'SEMA_BASLIK', x: xb, y: ya + 0.5, h: 1.35, s: adY, rot: 0, b: true });
        T('SEMA_YAZI', xb, ya - 1.7, 1.15, kgY);
        if (kyY) T('SEMA_FAZ', xb, ya - 3.6, 1.1, kyY);
        }
        var mes = +String(mo.mes || '').replace(',', '.') || h.L;
        T('SEMA_ETIKET', sol ? xm - rm : xr + 3.9, ya - 4.95, 1.15, (mo.sarj ? (tri ? '5x' : '3x') : (tri ? '4x' : '3x')) + String(h.linyeKesit || 2.5).replace('.', ',') + 'mm² NYY' + (mes ? ' -- ' + tam(mes) + 'm.' : ''));
        if (!bq) mSon = ya;
      });
      var aSon = null;
      altL.forEach(function (al, k) {
        var id = 'a' + i + '.' + k, tas = !!tasinan[id], ks = tas ? 0 : al.barali ? kkB++ : kk++;
        var ya = tas ? altYOf[id] : y + 17 + ALT_ADIM * ks, bs = al.besleme || {}, rst = !!bs.rst;
        var xs = sol ? xc - 8.06 : xc + 3, xk = sol ? xc - 20.4 : xc + 17.03;      // sigorta ve alt pano kutusunun sol kenarları
        var aOnc = !tas && aSon != null ? aSon : null; if (!tas && !al.barali) aSon = ya;
        var bq2 = al.barali ? barCikis(ya, null, rst, (rst ? '3x' : '1x') + bs.sigorta + 'A') : null;
        if (bq2) L('SEMA_HAT', bq2.f, ya, sol ? xs : xs + 5.06, ya);
        else { L('SEMA_HAT', xc, aOnc != null ? aOnc : y + 5.5, xc, ya);            // daire panosundan çıkan hat (başka kattaysa o kata çıkar)
        L('SEMA_HAT', xc, ya, sol ? xs + 5.06 : xs, ya); sigortaYatay(xs, ya, rst); }
        var xr = sol ? xc - 14.5 : xc + 11.6, rcA = ustu(rst ? RCD3 : RCD1, +bs.sigorta || 0);   // alt panonun kendi kaçak akım koruma şalteri
        L('SEMA_HAT', sol ? xk + 3.37 : xs + 5.06, ya, xr - 0.56, ya); kak(xr, ya); L('SEMA_HAT', xr + 3.48, ya, sol ? xs : xk, ya);
        T('SEMA_ETIKET', xr - 0.3, ya + 5.9, 1.2, (rst ? '4x' : '2x') + rcA + ' A'); T('SEMA_ETIKET', xr - 0.3, ya + 4.0, 1.2, '30 mA');
        if (!bq2) L('SEMA_PE', xc - d * 1.1, aOnc != null ? aOnc - 2.1 : y + 5.5, xc - d * 1.1, ya - 2.1, 1); L('SEMA_PE', bq2 ? bq2.p : xc - d * 1.1, ya - 2.1, sol ? xk + 3.37 : xk, ya - 2.1, 1);
        B('SEMA_SEMBOL', xk, ya - 3.3, 3.37, 6.6); F('SEMA_SEMBOL', [[xk + (sol ? 1.68 : 0), ya - 3.3], [xk + (sol ? 3.37 : 1.69), ya - 3.3], [xk + (sol ? 3.37 : 1.69), ya + 3.3], [xk + (sol ? 1.68 : 0), ya + 3.3]]);
        var xy = sol ? xk : xc + 3;
        if (!bq2) T('SEMA_ETIKET', xs + 0.4, ya + 2.5, 1.3, (rst ? '3x' : '1x') + bs.sigorta + 'A');
        // pano bilgileri kutunun dış yanında (daire panosundaki gibi), kablo yazısı hattın altında
        var adY = (bq2 ? '' : 'ALT PANO ') + String(al.ad || ''), kgY = 'K.G.: ' + tam(al.kurulu) + ' W';
        var xb = sol ? xk - 1.6 - Math.max(yaziGen(adY, 1.35), yaziGen(kgY, 1.15)) : xk + 3.37 + 1.6;
        E.push({ t: 'T', k: 'SEMA_BASLIK', x: xb, y: ya + 0.5, h: 1.35, s: adY, rot: 0, b: true });
        T('SEMA_YAZI', xb, ya - 1.7, 1.15, kgY);
        if (tas || bq2) T('SEMA_FAZ', xb, ya - 3.6, 1.1, (tas ? String(al.kat || '') + ' · ' : '') + (bq2 ? 'Baralı panodan' : (o.ad || '') + ' panosundan'));
        T('SEMA_ETIKET', xy + (sol ? 4.2 : 0), ya - 4.95, 1.15, (rst ? '5x' : '3x') + String(bs.kesit).replace('.', ',') + 'mm² -- ' + tam(al.mesafe) + 'm.');
      });
    });
    // kat bantları (telefon kolon şemasındaki gibi): solda dik kat adı şeridi, katlar arası yatay çizgi
    if (bantVar && R.icmal.length) {
      var sagW = 0;
      E.forEach(function (e) { if (e.t === 'T' && e.x >= AR && !e.rot) sagW = Math.max(sagW, e.x + yaziGen(e.s, e.h) - AR); });
      var altW = function (solMu) { var w = 0; R.icmal.forEach(function (o, i) { if ((posOf[i] < nL) !== solMu) return; ((R.aboneler[i] && R.aboneler[i].altlar) || []).forEach(function (al) { w = Math.max(w, 23.7 + Math.max(yaziGen('ALT PANO ' + String(al.ad || ''), 1.35), yaziGen('K.G.: ' + tam(al.kurulu) + ' W', 1.15))); }); motorlar(i).forEach(function (mo) { w = Math.max(w, 25 + Math.max(yaziGen(mo.ad, 1.35), yaziGen(motorYazi(mo), 1.15), mo.ayri ? 0 : yaziGen((mo.kaynak || '') + ' panosundan · L' + mo.no, 1.1))); }); }); return w; };
      var kx1 = AL - Math.max(21.37, altW(true) + 1.5) - 12, kx2 = AR + Math.max(30, sagW + 3, altW(false) + 3), sw = 6;
      B('SEMA_CERCEVE', kx1, bantlar[0].y1, kx2 - kx1, bantlar[bantlar.length - 1].y2 - bantlar[0].y1);
      L('SEMA_CERCEVE', kx1 + sw, bantlar[0].y1, kx1 + sw, bantlar[bantlar.length - 1].y2);
      bantlar.forEach(function (b2, k) {
        if (k) L('SEMA_CERCEVE', kx1, b2.y1, kx2, b2.y1);
        var hh = Math.min(2.2, (b2.y2 - b2.y1 - 3) / (yaziGen(b2.ad, 1) || 1)), w2 = yaziGen(b2.ad, hh);
        E.push({ t: 'T', k: 'SEMA_BASLIK', x: kx1 + sw / 2 + hh / 2, y: (b2.y1 + b2.y2) / 2 - w2 / 2, h: hh, s: b2.ad, rot: 90 });
      });
    }
    // v229: ortak tesisat (acil aydınlatma, merdiven otomatiği, asansör kuyu aydınlatması): çerçevenin sağında, aynı kat bantlarında
    var kxD = kx2, ort = bantVar && R.icmal.length ? ortakTesisat(P, R) : null;
    if (ort && ort.tes.length) {
      var gn = 34, ox = kx2 + 4, oxE = ox + gn * ort.tes.length + 2, oyA = bantlar[0].y1, oyU = bantlar[bantlar.length - 1].y2, pU = oyA - 7, pA2 = pU - 7;
      bantlar.forEach(function (b2, k) { if (k) L('SEMA_CERCEVE', kx2, b2.y1, oxE, b2.y1); }); L('SEMA_CERCEVE', kx2, oyA, oxE, oyA); L('SEMA_CERCEVE', kx2, oyU, oxE, oyU); L('SEMA_CERCEVE', oxE, oyA, oxE, oyU);
      B('SEMA_SEMBOL', ox + 2, pA2, gn * ort.tes.length - 6, pU - pA2); T('SEMA_YAZI', ox + 4, pU - 2.9, 1.4, ort.panoAd); T('SEMA_YAZI', ox + 4, pU - 5.4, 1.15, ort.panoYer);
      ort.tes.forEach(function (t, k) {
        var xr = ox + 7 + gn * k, uk = -1; bantlar.forEach(function (b2, j) { if (t.kat[j] > 0) uk = j; }); if (uk < 0) return; var yS = function (b2) { return Math.min(b2.y1 + 11, (b2.y1 + b2.y2) / 2); };
        L('SEMA_HAT', xr, pU, xr, pU + 0.8); sigortaDik(xr, pU + 0.8, false); T('SEMA_ETIKET', xr + 3, pU + 2.4, 1.15, t.sig); L('SEMA_HAT', xr, pU + 5.73, xr, yS(bantlar[uk]));
        T('SEMA_BASLIK', xr - 1.5, oyU + 3.6, 1.35, t.ad); T('SEMA_ETIKET', xr - 1.5, oyU + 1.3, 1.1, t.kablo);
        bantlar.forEach(function (b2, j) { var n = t.kat[j]; if (!(n > 0)) return; var ys = yS(b2), xs = xr + 7; F('SEMA_HAT', [[xr - 0.35, ys - 0.35], [xr + 0.35, ys - 0.35], [xr + 0.35, ys + 0.35], [xr - 0.35, ys + 0.35]]); L('SEMA_HAT', xr, ys, xs - 1.6, ys);
          if (t.k === 'acil') { B('SEMA_SEMBOL', xs - 1.6, ys - 1.6, 3.2, 3.2); L('SEMA_SEMBOL', xs - 1.6, ys - 1.6, xs + 1.6, ys + 1.6); L('SEMA_SEMBOL', xs - 1.6, ys + 1.6, xs + 1.6, ys - 1.6); }
          else { var c7 = 1.6 * Math.SQRT1_2; C('SEMA_SEMBOL', xs, ys, 1.6); L('SEMA_SEMBOL', xs - c7, ys - c7, xs + c7, ys + c7); L('SEMA_SEMBOL', xs - c7, ys + c7, xs + c7, ys - c7); }
          if (t.k === 'merdiven') { L('SEMA_HAT', xr, ys - 4, xs - 1, ys - 4); F('SEMA_HAT', [[xr - 0.35, ys - 4.35], [xr + 0.35, ys - 4.35], [xr + 0.35, ys - 3.65], [xr - 0.35, ys - 3.65]]); C('SEMA_SEMBOL', xs, ys - 4, 1); C('SEMA_SEMBOL', xs, ys - 4, 0.35); T('SEMA_ETIKET', xs + 2.6, ys - 4.5, 1.1, 'buton'); }
          T('SEMA_ETIKET', xs + 2.6, ys - 0.6, 1.3, n + ' x ' + t.W + ' W'); });
      }); kx2 = oxE;
    }
    // sayaç panosu: sayaçlar ve bara kesikli çerçeve içinde, yeri solunda yazılı
    if (R.icmal.length) {
      var fx1 = bx1 - 8, fx2 = Math.max(bx2 + 2.5, barX2 + 1), fy1 = -1.6, fy2 = barVar ? barY + 10.1 : 31.8;   // v205: baralı panonun bara bölmesi mühürlü alanda, şarj sigortası dışında (mühür bozulmadan kaldırılır)
      L('SEMA_CERCEVE', fx1, fy1, fx2, fy1, 1); L('SEMA_CERCEVE', fx2, fy1, fx2, fy2, 1); L('SEMA_CERCEVE', fx2, fy2, fx1, fy2, 1); L('SEMA_CERCEVE', fx1, fy2, fx1, fy1, 1);
      var pk = katAd(A0.panoKat || 'Zemin'), pkK = pk.charAt(0) + pk.slice(1).toLocaleLowerCase('tr');
      var pyer = String(A0.panoYer || '').trim(), sat1 = 'SAYAÇ PANOSU', sat2 = pkK + (pyer ? ' · ' + pyer : '');
      var sat3 = 'MÜHÜRLÜ ALAN', hP = 1.6, sx = fx1 - 2.5 - Math.max(yaziGen(sat1, hP), yaziGen(sat2, hP), yaziGen(sat3, hP));
      T('SEMA_BASLIK', sx, 9.8, hP, sat1); T('SEMA_YAZI', sx, 6.9, hP, sat2); T('SEMA_KORUMA', sx, 4.0, hP, sat3);
    }
    // başlık
    var ust_ = Math.max.apply(null, R.icmal.map(function (o, i) { return tY(i) + ALT_ADIM * altSay(i); }).concat(Object.keys(altYOf).map(function (q) { return altYOf[q] + 8; })).concat([yb0])) + 18;
    var mx = (AL - 21.37 + AR + 30) / 2;
    var hT = 4.6, hA = 2.0;   // başlık şemaya oranla ölçülü; proje adı altında
    E.push({ t: 'T', k: 'SEMA_BASLIK', x: mx - yaziGen('KOLON ŞEMASI', hT) / 2, y: ust_ - 2, h: hT, s: 'KOLON ŞEMASI', rot: 0, al: 'c', cx: mx, b: true });
    if (P.ad) E.push({ t: 'T', k: 'SEMA_YAZI', x: mx - yaziGen(String(P.ad), hA) / 2, y: ust_ - 6.2, h: hA, s: String(P.ad), rot: 0, al: 'c', cx: mx });
    E.meta = { pano: panoXY, yOf: yOf, altYOf: altYOf, bantlar: bantlar, kx1: typeof kx1 === 'number' ? kx1 : null, kx2: typeof kx2 === 'number' ? kx2 : null, baslikY: ust_ - 2, esZ: esZ, kxD: typeof kxD === 'number' ? kxD : null, ortak: ort };
    return E;
  }

  // ---------------------------------------------------------------- hesap kutuları (örnek paftadaki gibi)
  function v(n, d) { return n == null || !isFinite(n) ? '-' : Number(n).toFixed(d == null ? 2 : d).replace('.', ','); }
  function hesapCiz(P, R) {
    var E = [], A = R.ayar;
    var L = function (k, x1, y1, x2, y2, d) { E.push({ t: 'L', k: k, x1: x1, y1: y1, x2: x2, y2: y2, d: !!d }); };
    var B = function (k, x, y, w, h) { E.push({ t: 'R', k: k, x: x, y: y, w: w, h: h }); };
    var F = function (k, pts) { E.push({ t: 'F', k: k, p: pts }); };
    var T = function (k, x, y, h, s2) { if (s2 != null && String(s2) !== '') E.push({ t: 'T', k: k, x: x, y: y, h: h, s: String(s2), rot: 0 }); };
    var gen = function (s2, h) { return yaziGen(s2, h); };
    // kesir: sol ucu x, kesir çizgisi y; genişliği döndürür
    var frac = function (x, y, ust, alt, h) {
      var w = Math.max(gen(ust, h), gen(alt, h)) + 1.2;
      T('SEMA_YAZI', x + (w - gen(ust, h)) / 2, y + 0.8, h, ust); L('SEMA_HAT', x, y, x + w, y); T('SEMA_YAZI', x + (w - gen(alt, h)) / 2, y - h - 0.8, h, alt);
      return w;
    };
    var yaz = function (x, y, h, s2, k) { T(k || 'SEMA_YAZI', x, y - h / 2, h, s2); return gen(s2, h) + 0.8; };
    var baslik = function (x, y, s2, w) {   // kutu başlığı: ortalı, altı çizili
      var h = Math.min(2.4, 2.4 * (w - 6) / gen(s2, 2.4)), gw = gen(s2, h), cx = x + w / 2;
      E.push({ t: 'T', k: 'SEMA_BASLIK', x: cx - gw / 2, y: y, h: h, s: String(s2), rot: 0, al: 'c', cx: cx });
      L('SEMA_HAT', cx - gw / 2 - 1, y - 1, cx + gw / 2 + 1, y - 1);
      icerikBas = E.length;
    };
    // kutu çerçevesi: başlıktan sonraki içerik kutunun yatay ortasına kaydırılır (kendi içindeki hizalama korunur)
    var icerikBas = 0;
    var kutu = function (x, y, w, h) {
      var parca = E.slice(icerikBas);
      if (parca.length) {
        var bb = sinir(parca), dx = x + w / 2 - (bb.x1 + bb.x2) / 2;
        if (bb.x2 - bb.x1 < w - 4 && Math.abs(dx) > 0.2) tasi(parca, dx, 0);
      }
      E.push({ t: 'R', k: 'SEMA_CERCEVE', x: x, y: y, w: w, h: h });
      icerikBas = E.length;
    };
    // tüm kutularda ortak: alt başlık ve çerçeveli sonuç bloğu
    var altBas = function (x, s2) { T('SEMA_BASLIK', x, y, 1.75, s2); y -= 6.4; };
    var sonucCerceve = function (xL, w, satirlar) {   // satirlar: { s, ok (false: kırmızı), h, etiket, ara }
      y += 1; var ys = y, son = y, hq = satirlar[0].h || 1.8; y -= 4.2;
      satirlar.forEach(function (q) {   // çerçevedeki tüm satırlar aynı boyda ve ortalı
        var w2 = gen(q.s, hq), cx = xL + w / 2;
        E.push({ t: 'T', k: q.etiket ? 'SEMA_ETIKET' : (q.ok === false ? 'SEMA_KORUMA' : 'SEMA_YAZI'), x: cx - w2 / 2, y: y - hq / 2, h: hq, s: String(q.s), rot: 0, al: 'c', cx: cx });
        son = y; y -= hq * 2.3;
      });
      var sonH = hq;
      y = son - sonH / 2 - 2.8;
      E.push({ t: 'R', k: 'SEMA_CERCEVE', x: xL, y: y, w: w, h: ys - y }); y -= 3;
    };
    var ortala = function (i0, xL, w) { var p = E.slice(i0); if (!p.length) return; var bb = sinir(p), dx = xL + w / 2 - (bb.x1 + bb.x2) / 2; if (Math.abs(dx) > 0.05) tasi(p, dx, 0); };
    var hukum = function (ok) { return ok ? '  →  UYGUNDUR' : '  →  UYGUN DEĞİL'; };
    var bar = function (x, y) { B('SEMA_SEMBOL', x, y - 4, 2.6, 8); F('SEMA_SEMBOL', [[x, y - 4], [x + 1.3, y - 4], [x + 1.3, y + 4], [x, y + 4]]); };
    var pano = function (x, y) { B('SEMA_SEMBOL', x, y - 4, 2.6, 8); F('SEMA_SEMBOL', [[x, y - 4], [x + 2.6, y + 4], [x, y + 4]]); };
    var hat = function (x1, x2, y, ust, alt) {
      L('SEMA_HAT', x1, y, x2, y); L('SEMA_TOPRAK', x1 + 1, y + 1.2, x1 + 2.2, y + 3); L('SEMA_TOPRAK', x1 + 2.2, y + 3, x2 - 2.2, y + 3); L('SEMA_TOPRAK', x2 - 2.2, y + 3, x2 - 1, y + 1.2);
      T('SEMA_ETIKET', (x1 + x2) / 2 - gen(ust, 1.6) / 2, y + 3.6, 1.6, ust); T('SEMA_ETIKET', (x1 + x2) / 2 - gen(alt, 1.6) / 2, y - 3, 1.6, alt);
    };
    var a = R.ana, W1 = 100, x1 = 0, x2 = 106, W2 = 100;
    var kDu0 = +A.kDu > 0 ? +A.kDu : A.k, c3 = 100 * 1000 / (kDu0 * A.U3 * A.U3), c1 = 200 * 1000 / (kDu0 * A.U1 * A.U1);
    // ---------- GERİLİM DÜŞÜMÜ HESABI (sol sütun)
    var y = 0, yb = y;
    baslik(x1, y - 4, 'GERİLİM DÜŞÜMÜ HESABI', W1); y -= 10;
    var duSonuc = [];
    if (a.beslemeVar && a.kesit) {
      altBas(x1 + 4, 'ANA BESLEME'); y -= 2;
      var iFigA = E.length;   // şekil (SEDAŞ → AT) kutuda ortalanır
      T('SEMA_YAZI', x1 + 4, y - 0.8, 1.7, (P.bolge && P.bolge !== 'Diğer' ? P.bolge : 'SEDAŞ'));
      F('SEMA_HAT', [[x1 + 12.6, y - 0.5], [x1 + 13.6, y - 0.5], [x1 + 13.6, y + 0.5], [x1 + 12.6, y + 0.5]]);
      hat(x1 + 13.1, x1 + 60, y, a.kesit + ' mm²', v(a.L, 0) + ' m'); bar(x1 + 60, y); T('SEMA_YAZI', x1 + 60, y + 5, 1.8, 'AT'); T('SEMA_ETIKET', x1 + 55, y - 7, 1.6, v(a.talep / 1000, 3) + ' kW');
      y -= 14; T('SEMA_ETIKET', x1 + 4, y + 7.5, 1.5, '% ε (ana besleme)');
      ortala(iFigA, x1, W1);
      var cA = 100 * 1000 / (((a.k && a.k !== A.k ? a.k : kDu0) || A.k) * A.U3 * A.U3);
      var iA = E.length, xx = x1 + 4; xx += yaz(xx, y, 2.2, '%ε = ' + v(cA, 4) + ' x'); xx += frac(xx, y, v(a.L, 0) + ' x ' + v(a.talep / 1000, 3), String(a.kesit), 2.2) + 0.8;
      xx += yaz(xx, y, 2.2, '= ' + v(a.du)); ortala(iA, x1, W1);
      duSonuc.push({ s: 'Ana besleme (' + (P.bolge && P.bolge !== 'Diğer' ? P.bolge : 'SEDAŞ') + ' - AT arası): %' + v(a.du) + (a.du <= A.duKolon ? ' ≤ %' : ' > %') + v(A.duKolon, 1) + hukum(a.du <= A.duKolon), ok: a.du <= A.duKolon, h: 1.8 });
      if (A.duAnaDahil !== 'Evet' && a.duNot) { T('SEMA_YAZI', x1 + 4, y - 6.2, 1.3, 'Enerji müsaadesinden sonra AG bağlantı hattı projesinde gösterilecektir;'); T('SEMA_YAZI', x1 + 4, y - 8.2, 1.3, 'prensip olarak hesaplanmıştır. Kolon + linye toplamına katılmaz.'); y -= 6.5; }
      y -= 9;
    } else { T('SEMA_YAZI', x1 + 4, y, 1.8, 'Ana besleme hattı yok.'); y -= 8; }
    // v174: Pafta sekmesinde seçim yapıldıysa (P.pafta.hesapGD / hesapAkim: abone adları) yalnız seçilenler; boşsa otomatik (en kötü 2)
    var PSc = (P && P.pafta) || {}, secGD = Array.isArray(PSc.hesapGD) ? PSc.hesapGD : [], secAK = Array.isArray(PSc.hesapAkim) ? PSc.hesapAkim : [];
    var kritik = R.icmal.map(function (o, i) { return { o: o, i: i }; }).filter(function (q) { return q.o.du != null; });
    // güç artışı projesinde artışı yapılan abone (GT) her durumda hesapta gösterilir: kontrolü SEDAŞ'ın ilk baktığı yer
    var gaMi = function (o) { return o.durum === 'Güç artışı'; };
    kritik = secGD.length ? kritik.filter(function (q) { return secGD.indexOf(q.o.ad) >= 0 || gaMi(q.o); })
      : kritik.slice().sort(function (p1, p2) { return (p2.o.kumulatif || 0) - (p1.o.kumulatif || 0); }).slice(0, 2).concat(kritik.filter(function (q) { return gaMi(q.o); })).filter(function (q, i, d) { return d.indexOf(q) === i; });
    kritik.forEach(function (q) {
      var o = q.o, k = o.enKotu, mono = o.faz === 'Monofaze', ck = (mono ? 2 : 1) * 100 * 1000 / ((+A.kDu > 0 && Math.abs(o.k - A.k) < 1e-9 ? +A.kDu : o.k) * o.U * o.U);   // hesapla aynı iletkenlik (bakırda yönetmelik değeri kDu)
      altBas(x1 + 4, String(o.ad + ' (' + o.durum + ')').toLocaleUpperCase('tr') + ' - KOLON + LİNYE'); y -= 2.4;
      var iFig = E.length;   // şekil kutuda ortalanır (solda kalmaz)
      bar(x1 + 4, y); T('SEMA_YAZI', x1 + 4, y + 5, 1.8, 'AT');
      var bs = k && k.besleme, xp = bs ? 40 : 50, xl = bs ? 62 : 52.6, xe = bs ? 86 : 78;
      hat(x1 + 6.6, x1 + xp, y, o.kesit + ' mm²', v(o.L, 0) + ' m'); pano(x1 + xp, y); T('SEMA_ETIKET', x1 + xp - 4, y - 7, 1.6, v((o.kolonTalep != null ? o.kolonTalep : o.talep) / 1000, 3) + ' kW');
      E.push({ t: 'T', k: 'SEMA_YAZI', x: x1 + xp + 1.3 - gen(o.ad, 1.8) / 2, y: y + 5, h: 1.8, s: String(o.ad), rot: 0, al: 'c', cx: x1 + xp + 1.3 });
      if (bs) {   // alt pano zinciri: daire panosu -> besleme hattı -> alt pano -> linye
        hat(x1 + xp + 2.6, x1 + 60, y, String(bs.S).replace('.', ',') + ' mm²', v(bs.L, 0) + ' m'); pano(x1 + 60, y);
        T('SEMA_ETIKET', x1 + 56, y - 7, 1.6, v(bs.guc / 1000, 2) + ' kW'); E.push({ t: 'T', k: 'SEMA_YAZI', x: x1 + 61.3 - gen(k.alt, 1.8) / 2, y: y + 5, h: 1.8, s: String(k.alt), rot: 0, al: 'c', cx: x1 + 61.3 });
      }
      if (k) {
        hat(x1 + xl, x1 + xe, y, String(k.S).replace('.', ',') + ' mm²', v(k.L, 0) + ' m'); L('SEMA_HAT', x1 + xe, y, x1 + xe, y - 4);
        F('SEMA_HAT', [[x1 + xe - 0.8, y - 4], [x1 + xe + 0.8, y - 4], [x1 + xe, y - 5.4]]); T('SEMA_ETIKET', x1 + xe - 2.5, y - 8, 1.6, v(k.guc / 1000, 2) + ' kW');
      }
      y -= 15; T('SEMA_ETIKET', x1 + 4, y + 8, 1.5, bs ? '% ε (kolon + alt pano + linye)' : '% ε (kolon + linye)'); ortala(iFig, x1, W1); var iF = E.length;
      var cH = function (rst) { return rst ? c3 : c1; };
      var xx = x1 + 2; xx += yaz(xx, y, 2.0, '%ε = ' + v(ck, 4) + ' x');
      xx += frac(xx, y, v((o.kolonTalep != null ? o.kolonTalep : o.talep) / 1000, 3) + ' x ' + v(o.L, 0), String(o.kesit), 2.0) + 0.6;
      var sag = x1 + W1 - 3;
      var terim = function (c, ust, alt) {   // sığmazsa alt satıra geçer
        var w = gen('+ ' + v(c, 4) + ' x', 2.0) + 0.8 + Math.max(gen(ust, 2.0), gen(alt, 2.0)) + 1.8 + gen('= 0,00', 2.0);
        if (xx + w > sag) { y -= 10; xx = x1 + 10; }
        xx += yaz(xx, y, 2.0, '+ ' + v(c, 4) + ' x'); xx += frac(xx, y, ust, alt, 2.0) + 0.6;
      };
      if (bs) terim(cH(bs.rst), v(bs.guc / 1000, 2) + ' x ' + v(bs.L, 0), String(bs.S).replace('.', ','));
      if (k) terim(cH(k.rst), v(k.guc / 1000, 2) + ' x ' + v(k.L, 0), String(k.S).replace('.', ','));
      var kl = o.du + (o.linyeDu || 0);
      yaz(xx, y, 2.0, '= ' + v(kl)); ortala(iF, x1, W1);
      y -= 7;
      var sn = o.duSinir || A.duKumulatif, ok = o.kumulatif <= sn + 1e-9;
      duSonuc.push({ s: o.ad + (o.anaDuDahil ? ': ana + kolon + linye = ' + v(a.beslemeVar ? a.du : 0) + ' + ' + v(kl) + ' = %' : ': kolon' + (k && k.besleme ? ' + alt pano' : '') + ' + linye = %') + v(o.kumulatif) + (ok ? ' ≤ %' : ' > %') + v(sn, 1) + (o.duMotor ? ' (motor)' : '') + hukum(ok), ok: ok, h: 1.8 });
      y -= 2;
      if (o.sarjYol) {   // v205: şarj hattı kolondan geçmez, baralı panodan ayrılır
        var sy = o.sarjYol, sb = sy.besleme, xx2 = x1 + 2, iS2 = E.length;
        T('SEMA_ETIKET', x1 + 4, y, 1.5, '% ε (baralı pano > ' + sy.ad + ')'); y -= 7;
        xx2 += yaz(xx2, y, 2.0, '%ε = ' + v(cH(sb ? sb.rst : sy.rst), 4) + ' x'); xx2 += sb ? frac(xx2, y, v(sb.guc / 1000, 2) + ' x ' + v(sb.L, 0), String(sb.S).replace('.', ','), 2.0) + 0.6 : frac(xx2, y, v(sy.guc / 1000, 2) + ' x ' + v(sy.L, 0), String(sy.S).replace('.', ','), 2.0) + 0.6;
        if (sb) { xx2 += yaz(xx2, y, 2.0, '+ ' + v(cH(sy.rst), 4) + ' x'); xx2 += frac(xx2, y, v(sy.guc / 1000, 2) + ' x ' + v(sy.L, 0), String(sy.S).replace('.', ','), 2.0) + 0.6; }
        yaz(xx2, y, 2.0, '= ' + v(sy.du)); ortala(iS2, x1, W1); y -= 8;
        var okS = o.sarjDu <= A.duKumulatif + 1e-9;
        duSonuc.push({ s: o.ad + (o.anaDuDahil ? ': ana + şarj hattı = ' + v(a.beslemeVar ? a.du : 0) + ' + ' + v(sy.du) + ' = %' : ': şarj hattı (baralı panodan) = %') + v(o.sarjDu) + (okS ? ' ≤ %' : ' > %') + v(A.duKumulatif, 1) + hukum(okS), ok: okS, h: 1.8 });
      }
    });
    if (duSonuc.length) { y += 1; sonucCerceve(x1 + 3, W1 - 6, duSonuc); }
    kutu(x1, y, W1, yb - y);
    var iGD = E.length, yGD = y;
    // ---------- TOPRAKLAMA HESABI (sol sütun, altta)
    var tp = R.toprak; y -= 3; var yt = y;
    baslik(x1, y - 4, 'TOPRAKLAMA HESABI', W1); y -= 10;
    if (!tp || !tp.girildi) { T('SEMA_YAZI', x1 + 4, y, 1.7, 'Temel şeridi / çevre iletkeni girilmedi (Proje > Topraklama hesabı).'); y -= 6; }
    else {
      // her topraklayıcı: başlık, formül (kesirli) ve değerler yerine konmuş hali aynı satırda; sığmazsa değerler alt satıra
      var hF = 1.9, sag = x1 + W1 - 3;
      var gW = function (lst) { return lst.reduce(function (s2, q) { return s2 + (Array.isArray(q) ? Math.max(gen(q[0], hF), gen(q[1], hF)) + 1.7 : gen(q, hF) + 0.8); }, 0); };
      var diz = function (xx, lst) { lst.forEach(function (q) { xx += Array.isArray(q) ? frac(xx, y, q[0], q[1], hF) + 0.5 : yaz(xx, y, hF, q); }); return xx; };
      var bas2 = function (t2) { T('SEMA_BASLIK', x1 + 4, y, 1.75, t2); y -= 6.4; };
      var form = function (sem, say, son, not) {
        var i0 = E.length, xx = x1 + 6;
        if (xx + gW(sem) + gW(say) + gen(son, hF) > sag) { xx = diz(xx, sem); y -= 9.5; xx = diz(x1 + 10, say); }
        else xx = diz(xx, sem.concat(say));
        xx += yaz(xx, y, hF, son);
        if (not) T('SEMA_ETIKET', xx + 0.6, y - 0.7, 1.4, not);
        ortala(i0, x1, W1);
        y -= 7.8;
      };
      var paralel = [], degerler = [];
      if (tp.n > 0) {
        bas2('TOPRAKLAMA ÇUBUĞU DİRENCİ (Rç)');
        form(['Rç =', ['ρ', '2π·L'], '· ln', ['4L', 'd']], ['=', [v(tp.rhoC, 0), '2π·' + v(tp.lc, 1)], '· ln', ['4·' + v(tp.lc, 1), v(tp.dc / 1000, 3)]], '= ' + v(tp.Rc1) + ' Ω', tp.n > 1 ? '(1 çubuk)' : '');
        if (tp.n > 1) { y += 1.6; var iN = E.length; yaz(x1 + 6, y, hF, tp.n + ' adet çubuk:  Rç = ' + v(tp.Rc1) + ' / ' + tp.n + ' = ' + v(tp.Rc) + ' Ω'); ortala(iN, x1, W1); y -= 6.6; }
        paralel.push('1/Rç'); degerler.push('1/' + v(tp.Rc));
      }
      if (tp.Ri > 0) {
        bas2('ÇEVRE TOPRAKLAMASI İLETKENİ DİRENCİ (Ri)');
        form(['Ri =', ['ρ', '2π·L'], '· [ln', ['2L', 'd'], '+ ln', ['L', '2h'], ']'],
          ['=', [v(tp.rhoI, 0), '2π·' + v(tp.li, 1)], '· [ln', ['2·' + v(tp.li, 1), v(tp.di / 1000, 3)], '+ ln', [v(tp.li, 1), '2·' + v(tp.h, 2)], ']'], '= ' + v(tp.Ri) + ' Ω');
        paralel.push('1/Ri'); degerler.push('1/' + v(tp.Ri));
      }
      if (tp.Rt > 0) {
        bas2('TEMEL TOPRAKLAMASI İLETKENİ DİRENCİ (Rt)');
        form(['Rt =', ['ρ', 'π·L'], '· ln', ['2L', 'd']], ['=', [v(tp.rhoT, 0), 'π·' + v(tp.lt, 1)], '· ln', ['2·' + v(tp.lt, 1), v(tp.dt / 1000, 4)]], '= ' + v(tp.Rt) + ' Ω', tp.ltOto ? '(L = 2(a+b))' : '');
        paralel.push('1/Rt'); degerler.push('1/' + v(tp.Rt));
      }
      // sonuç: çerçeveli kısım
      var reYazi = 'Re = 1/(' + paralel.join(' + ') + ')' + (paralel.length > 1 ? ' = 1/(' + degerler.join(' + ') + ')' : '') + ' = ' + v(tp.Re) + ' Ω';
      if (gen(reYazi, 2.0) > W1 - 12) reYazi = 'Re = 1/(' + paralel.join(' + ') + ') = ' + v(tp.Re) + ' Ω';
      var ts = [{ s: reYazi, h: 1.85 }];
      if (tp.sinirElle) ts.push({ s: 'Re = ' + v(tp.Re) + ' Ω' + (tp.uygun ? ' < ' : ' > ') + v(tp.sinir, tp.sinir % 1 ? 1 : 0) + ' Ω' + hukum(tp.uygun), ok: tp.uygun });
      else ts.push({ s: 'TT sistem: RA·IΔn = ' + v(tp.Re) + ' x ' + v(tp.IdN, 2) + ' A = ' + v(tp.Ut) + ' V' + (tp.uygun ? ' ≤ ' : ' > ') + '50 V' + hukum(tp.uygun), ok: tp.uygun },
        { s: '(Elektrik Tesislerinde Topraklamalar Yönetmeliği md. 8)', etiket: true });
      y += 1; sonucCerceve(x1 + 3, W1 - 6, ts);
    }
    kutu(x1, y, W1, yt - y);
    // ---------- v195: KISA DEVRE HESABI (Proje Hazırlama Yön. md. 10 c-1; IEC 60909-0)
    (function () {
      var kaSayiS = function (q) { var m = String(q || '').match(/([\d.,]+)\s*kA/i); return m ? parseFloat(m[1].replace(',', '.')) : null; }, num = function (q) { return parseFloat(String(q || '').replace(',', '.')) || 0; };
      var ks = R.kaynak || {}, yk = y - 3, an = R.ana || {};
      y -= 3; baslik(x1, y - 4, 'KISA DEVRE HESABI', W1); y -= 10;
      var sat = function (t2, h2) { var i0 = E.length; T('SEMA_YAZI', x1 + 6, y, h2 || 1.75, t2); ortala(i0, x1, W1); y -= 5.6; };
      if (ks.bilinmiyor) {
        E.push({ t: 'T', k: 'SEMA_YAZI', x: x1 + 4, y: y, h: 1.7, s: 'Trafo gücü ya da şebeke Ik3 girilmedi: kısa devre hesabı yapılamadı.', rot: 0, c: '#c0392b' }); y -= 5;
        T('SEMA_ETIKET', x1 + 4, y, 1.4, 'Kesin projede kısa devre hesabı zorunludur (Elektrik İç Tesisleri Proje Hazırlama Yön. md. 10 c-1).'); y -= 6;
      } else {
        sat(ks.yol === 'ik3' ? 'Şebeke (SEDAŞ bildirimi): Ik3 = ' + v(num(A.ik3), 2) + ' kA' : 'Dağıtım trafosu ' + v(num(A.trafoKVA), 0) + ' kVA, uk = %' + v(ks.uk, 0) + ' · Zs = ' + v(ks.Zs_mohm, 2) + ' mΩ');
        sat('Ik3 = c·Un / (√3·Z)  (c = ' + v(ks.c, 2) + ', Un = ' + ks.Un + ' V)');
        var ok1 = kaSayiS(an.kA) == null || kaSayiS(an.kA) >= ks.ikPano - 1e-9;
        var rows = [{ s: 'Bağlantı noktası Ik3 = ' + v(ks.ikKaynak, 2) + ' kA', h: 1.8 },
          { s: 'Ana pano girişi Ik3 = ' + v(ks.ikPano, 2) + ' kA' + (an.kA ? (ok1 ? ' ≤ ' : ' > ') + 'ana kesici ' + an.kA + hukum(ok1) : ''), ok: ok1, h: 1.8 }];
        var ic2 = (R.icmal || []).filter(function (o) { return o.ik > 0; });
        if (ic2.length) {
          var kt = ic2.reduce(function (m, o) { return !m || o.ik < m.ik ? o : m; }, null), kaK = kaSayiS(kt.kA), ok2 = kaK == null || kaK >= ks.ikPano - 1e-9;
          rows.push({ s: 'Sayaç önü kesiciler ' + (kt.kA || '-') + (ok2 ? ' ≥ ' : ' < ') + v(ks.ikPano, 2) + ' kA' + hukum(ok2), ok: ok2, h: 1.8 });
          rows.push({ s: 'En küçük kolon sonu Ik1 (' + kt.ad + ') = ' + v(kt.ik / 1000, 2) + ' kA  (otomat açma denetimi: Kontrol sekmesi)', etiket: true });
        }
        y += 1; sonucCerceve(x1 + 3, W1 - 6, rows);
      }
      kutu(x1, y, W1, yk - y);
    })();
    // ---------- v195: KAÇAK AKIM KORUMA SEÇİM VE YÜKLEME CETVELİ (Proje Hazırlama Yön. md. 10 c-5; EİTY md. 18)
    (function () {
      var yk = y - 3, an = R.ana || {}, grp = {};
      y -= 3; baslik(x1, y - 4, 'KAÇAK AKIM KORUMA CETVELİ', W1); y -= 9;
      // v197: sütun genişlikleri yazıya göre (taşma ve üst üste binme olmasın), açıklama satırlara bölünür
      var rows = [['Yer', 'Adet', 'IΔn', 'Tip', 'Görev']];
      if (an.kar && an.kar !== '—') rows.push(['Ana pano / bina girişi', 1, an.kar, 'AC / A', 'Yangın koruma']);
      (R.icmal || []).forEach(function (o) { if (!o.kar) return; var k2 = o.kar; grp[k2] = (grp[k2] || 0) + 1; });
      Object.keys(grp).forEach(function (k2) { rows.push(['Sayaç kolonu / daire panosu', grp[k2], k2, 'A', 'Hayat koruma']); });
      var sj = (R.aboneler || []).filter(function (a2) { return a2.sarjKurulu > 0; }).length;
      if (sj) rows.push(['Elektrikli araç şarj devresi', sj, '30mA', 'B ya da A + 6 mA DC', 'Hayat koruma']);
      var Wk = W1 - 8, cw = [0, 1, 2, 3, 4].map(function (i) { return Math.max.apply(null, rows.map(function (r2, j) { return yaziGen(String(r2[i]), j ? 1.5 : 1.45); })) + 3; });
      var top = cw.reduce(function (q, w) { return q + w; }, 0), art = (Wk - top) / 5;
      cw = cw.map(function (w) { return top <= Wk ? w + art : w * Wk / top; });
      var hs = top <= Wk ? 1 : Wk / top, cx = [x1 + 4];
      cw.forEach(function (w, i) { cx.push(cx[i] + w); });
      rows.forEach(function (cells, j) { cells.forEach(function (c2, i) { T(j ? 'SEMA_YAZI' : 'SEMA_BASLIK', cx[i] + 0.8, y, (j ? 1.5 : 1.45) * hs, String(c2 == null ? '' : c2)); }); y -= 4.2; });
      y -= 0.5;
      var not = 'EİTY md. 18: yapı bağlantı kutusunda yangın koruma, sayaç kolon devrelerinde hayat koruma eşikli düzenek; düzenekler arasında seçicilik (300 mA › 30 mA).';
      var sat = [''], kel = not.split(' ');
      kel.forEach(function (k) { var d = sat[sat.length - 1] ? sat[sat.length - 1] + ' ' + k : k; if (yaziGen(d, 1.3) > Wk && sat[sat.length - 1]) sat.push(k); else sat[sat.length - 1] = d; });
      sat.forEach(function (sx) { T('SEMA_ETIKET', x1 + 4, y, 1.3, sx); y -= 2.6; });
      y -= 1.9;
      kutu(x1, y, W1, yk - y);
    })();
    var ySol = y, iTP = E.length;
    // ---------- AKIM KONTROLÜ (sağ sütun)
    y = 0;
    var akim = function (ad, N, mono, U, cos, I, Iz, kablo, In) {
      var y0 = y;
      baslik(x2, y - 4, 'AKIM KONTROLÜ (' + ad + ')', W2); y -= 13;
      var iI = E.length, xx = x2 + 4; xx += yaz(xx, y, 2.1, 'I =');
      xx += frac(xx, y, 'N', mono ? 'U x cosφ' : '√3 x U x cosφ', 2.1) + 0.6; xx += yaz(xx, y, 2.1, '=');
      xx += frac(xx, y, String(Math.round(N)), mono ? U + ' x ' + v(cos, 2) : '1,73 x ' + U + ' x ' + v(cos, 2), 2.1) + 0.6;
      // v193: Ib ≤ In ≤ Iz (sigorta da kablonun taşıma kapasitesini aşmamalı)
      In = In > 0 ? In : null;
      var ok = Iz != null && I <= Iz && (In == null || (I <= In && In <= Iz));
      yaz(xx, y, 2.1, '= ' + v(I) + ' A'); ortala(iI, x2, W2);
      y -= 8;
      var sat = Iz == null ? 'I = ' + v(I) + ' A  (akım taşıma kapasitesi bulunamadı)'
        : In == null ? 'I = ' + v(I) + ' A' + (ok ? ' ≤ ' : ' > ') + 'Iz = ' + v(Iz, 0) + ' A' + hukum(ok)
        : 'I = ' + v(I) + ' A' + (I <= In ? ' ≤ ' : ' > ') + 'In = ' + v(In, 0) + ' A' + (In <= Iz ? ' ≤ ' : ' > ') + 'Iz = ' + v(Iz, 0) + ' A' + hukum(ok);
      sonucCerceve(x2 + 3, W2 - 6, [{ s: sat, ok: ok, h: 1.85 },
        { s: 'Besleme kablosu ' + String(kablo).replace(/^(\S+)/, '$1 mm²') + ' seçilmiştir', etiket: true }]);
      kutu(x2, y, W2, y0 - y); y -= 3;
    };
    if (a.beslemeVar && a.kesit && (!secAK.length || secAK.indexOf('AT') >= 0)) akim('AT', a.talep, false, A.U3, A.cosKullan ? a.cos : 1, a.I, a.Iz, a.kabloYazi, a.sigortaVar !== false && a.sigorta || a.sigortaAkim);   // gece 2026-12-29: kutuda kolon şemasındaki ana sigorta yazar (seçicilik için büyütülmüşse o); önce yalnız akıma yeten kademe yazıyordu
    (secAK.length ? R.icmal.filter(function (o) { return (secAK.indexOf(o.ad) >= 0 || gaMi(o)) && o.I != null; })
      : (function (en) { return en.concat(R.icmal.filter(function (o) { return gaMi(o) && o.I != null && en.indexOf(o) < 0; })); })(R.icmal.slice().sort(function (p1, p2) { return p2.I - p1.I; }).slice(0, 2))).forEach(function (o) {
      akim(o.ad, o.talep, o.faz === 'Monofaze', o.U, o.cos, o.I, o.Iz, o.kabloYazi, o.sigorta);
    });
    // ---------- KOMPANZASYON
    var iAK = E.length;
    var K = R.komp, y0 = y, wk = 52;
    baslik(x2, y - 4, 'KOMPANZASYON HESABI', wk); y -= 10;
    if (!K.P) { T('SEMA_YAZI', x2 + 4, y, 1.7, 'Konut dışı abone yok;'); y -= 3.5; T('SEMA_YAZI', x2 + 4, y, 1.7, 'kompanzasyon gerekmez.'); y -= 6; }
    else {
      var iK = E.length, hK = 1.6;
      [[K.elle ? 'Baz güç P' : 'Talep gücü P', v(K.P / 1000, 2) + ' kW'], ['Düzeltilmemiş cosφ1', v(K.cos1, 2)], ['Amaçlanan cosφ2', v(K.cos2, 2)], ['tanφ1 - tanφ2', v(K.dtan, 2)],
        ['Qc = ' + v(K.dtan, 2) + ' x ' + v(K.P / 1000, 2), v(K.Qc, 2) + ' kVAr'], ['Kademe', K.kademe + ' x (birim ' + v(K.u, 1) + ')']]
        .forEach(function (r2) { T('SEMA_YAZI', x2 + 4, y, hK, r2[0]); T('SEMA_YAZI', x2 + 27, y, hK, '= ' + r2[1]); y -= 3.7; });
      ortala(iK, x2, wk);
      y -= 0.6;
      if (K.reaktif && K.reaktif.sinif && K.reaktif.sinif.indexOf('uygulanir') === 0) { T('SEMA_YAZI', x2 + 4, y, 1.3, 'Reaktif sınır: endüktif %' + K.reaktif.endSinir + ', kapasitif %' + K.reaktif.kapSinir); y -= 3.2; }
      else if (K.reaktif && K.reaktif.sinif === 'muaf') { T('SEMA_YAZI', x2 + 4, y, 1.3, 'Kurulu güç ≤ 15 kW: reaktif tarife yok'); y -= 3.2; }
      sonucCerceve(x2 + 2, wk - 4, [{ s: 'Qk = ' + v(K.Qk, 1) + ' kVAr ≥ Qc = ' + v(K.Qc, 2) + ' kVAr', h: 1.5, ok: true }]);
    }
    kutu(x2, y, wk, y0 - y);
    var yk = y;
    // C/k ve kondansatör grupları
    y = y0; var x3 = x2 + wk + 2, w3 = W2 - wk - 2;
    baslik(x3, y - 4, 'C/k ORANI', w3); y -= 10;
    if (K.kademeler.length) {
      var iC = E.length;
      T('SEMA_YAZI', x3 + 2, y, 1.5, 'C = 1. kademe akımı'); y -= 3.2; T('SEMA_YAZI', x3 + 2, y, 1.5, 'k = akım trafosu oranı'); ortala(iC, x3, w3); y -= 8;
      var iC2 = E.length, xx = x3 + 2; xx += yaz(xx, y, 1.8, 'c/k ='); xx += frac(xx, y, v(K.Ic1), K.ctPrimer + '/5', 1.8) + 0.6; yaz(xx, y, 1.8, '= ' + v(K.ck, 3)); ortala(iC2, x3, w3); y -= 7;
      sonucCerceve(x3 + 2, w3 - 4, [{ s: 'c/k = ' + v(K.ck, 3) + '  ·  AT ' + K.ctPrimer + '/5 A', h: 1.5 }]);
      var iG = E.length; T('SEMA_BASLIK', x3 + 2, y, 1.6, 'KONDANSATÖR GRUPLARI'); ortala(iG, x3, w3); y -= 3.4;
      var iG2 = E.length;
      K.kademeler.forEach(function (q, i) { T('SEMA_YAZI', x3 + 2 + (i % 2) * 22, y - Math.floor(i / 2) * 2.8, 1.3, (i + 1) + '. kademe = ' + v(q, 1) + ' kVAr'); });
      ortala(iG2, x3, w3);
      y -= Math.ceil(K.kademeler.length / 2) * 2.8 + 2;
    } else { T('SEMA_YAZI', x3 + 2, y, 1.5, '-'); y -= 6; }
    y = Math.min(y, yk);
    kutu(x3, y, w3, y0 - y);
    var iKO = E.length, yKO = y;
    // ---------- SEÇİCİLİK KONTROLÜ
    var SC = R.secicilik, ySE = y - 3, iSE0 = E.length; y = ySE;
    if (SC && SC.satirlar.length) {
      baslik(x2, y - 4, 'SEÇİCİLİK KONTROLÜ', W2); y -= 10;
      var gr = [], gAna = {};
      SC.satirlar.forEach(function (q) {
        var key = [q.tri, q.ana, q.sayac, q.pano, q.linye, q.seviye].join('|');
        if (!gAna[key]) { gAna[key] = { q: q, adlar: [] }; gr.push(gAna[key]); }
        gAna[key].adlar.push(q.ad);
      });
      var kol = [['ABONE', 26], ['ANA', 13], ['SAYAÇ ÖNÜ', 15], ['DAİRE PANO', 15], ['LİNYE', 11], ['SONUÇ', 14]], xs = [x2 + 3];
      kol.forEach(function (c) { xs.push(xs[xs.length - 1] + c[1]); });
      var sat = gr.length > 9 ? gr.slice(0, 8) : gr, hRow = 3.9, hHead = 4.4, yT = y + 1.5, yy = yT;
      var hucre = function (k, i, yUst, h, s2, hz, katman) {
        if (s2 == null || s2 === '') return;
        var w = kol[i][1] - 1.2, hh = Math.min(hz, hz * w / (gen(String(s2), hz) || 1)), cx = (xs[i] + xs[i + 1]) / 2;
        E.push({ t: 'T', k: katman || 'SEMA_YAZI', x: cx - gen(String(s2), hh) / 2, y: yUst - h / 2 - hh / 2, h: hh, s: String(s2), rot: 0, al: 'c', cx: cx });
      };
      L('SEMA_TABLO', xs[0], yy, xs[6], yy);
      kol.forEach(function (c, i) { hucre('', i, yy, hHead, c[0], 1.3, 'SEMA_TBASLIK'); });
      yy -= hHead; L('SEMA_TABLO', xs[0], yy, xs[6], yy);
      var fz = function (q, v2, mono) { return v2 == null ? '-' : (mono ? '' : (q.tri ? '3x' : '1x')) + v2; };
      sat.forEach(function (g) {
        var q = g.q, ad = g.adlar.length <= 2 ? g.adlar.join(', ') : g.adlar[0] + ' … ' + g.adlar[g.adlar.length - 1] + ' (' + g.adlar.length + ')';
        hucre('', 0, yy, hRow, ad, 1.4); hucre('', 1, yy, hRow, q.ana == null ? '-' : (a.tipYazi === 'YKŞ' ? '4x' : '3x') + q.ana, 1.4); hucre('', 2, yy, hRow, fz(q, q.sayac), 1.4);
        hucre('', 3, yy, hRow, fz(q, q.pano), 1.4); hucre('', 4, yy, hRow, q.linye == null ? '-' : q.linye + ' A', 1.4);
        hucre('', 5, yy, hRow, q.seviye === 'UYGUN' ? 'UYGUN' : 'SEÇİCİ DEĞİL', 1.3, q.seviye === 'UYGUN' ? 'SEMA_YAZI' : 'SEMA_KORUMA');
        yy -= hRow; L('SEMA_TABLO', xs[0], yy, xs[6], yy);
      });
      if (sat.length < gr.length) { var kalan = gr.slice(sat.length), nk = kalan.reduce(function (t, g) { return t + g.adlar.length; }, 0), bozuk = kalan.some(function (g) { return g.q.seviye !== 'UYGUN'; });
        E.push({ t: 'T', k: bozuk ? 'SEMA_KORUMA' : 'SEMA_YAZI', x: xs[0] + 2, y: yy - hRow / 2 - 0.65, h: 1.3, s: '+ ' + nk + ' abone daha (' + (bozuk ? 'seçici olmayan var' : 'tümü uygun') + ')', rot: 0 });
        yy -= hRow; L('SEMA_TABLO', xs[0], yy, xs[6], yy); }
      xs.forEach(function (x, i) { if (i === 0 || i === 6) L('SEMA_TABLO', x, yT, x, yy); else L('SEMA_TABLO', x, yT, x, sat.length < gr.length ? yy + hRow : yy); });
      y = yy - 4.5;
      var iN2 = E.length; T('SEMA_ETIKET', x2 + 4, y, 1.35, 'Koşul: her koruma, altındakinden en az bir standart kademe büyük olmalı'); ortala(iN2, x2, W2); y -= 3.5;
      var nBoz = SC.satirlar.filter(function (q) { return q.seviye !== 'UYGUN'; }).length;
      sonucCerceve(x2 + 3, W2 - 6, [{ s: nBoz ? nBoz + ' abonede seçicilik sağlanmıyor' + hukum(false) : 'Tüm koruma zincirleri seçicidir' + hukum(true), ok: !nBoz, h: 1.8 }]);
      kutu(x2, y, W2, ySE - y);
    } else y = ySE + 3;
    var iSE = E.length, ySEa = y;
    // ---------- YILDIRIMDAN KORUNMA HESABI
    var YK = R.yildirim, yYK = y - 3, iYK0 = E.length;
    if (YK && YK.girildi) {
      y = yYK;
      baslik(x1, y - 4, 'YILDIRIMDAN KORUNMA HESABI', W1); y -= 11;
      var hY = 1.8, satY = function (sol, sag, not) { var iq = E.length, xx = x1 + 6; xx += yaz(xx, y, hY, sol); if (sag) xx += yaz(xx, y, hY, sag); if (not) T('SEMA_ETIKET', xx + 0.6, y - 0.7, 1.35, not); ortala(iq, x1, W1); y -= 5.4; };
      var iY = E.length, xx2 = x1 + 6;
      T('SEMA_YAZI', xx2, y - 0.9, 1.6, 'Bina: L = ' + v(YK.L, 1) + ' m  ·  W = ' + v(YK.W, 1) + ' m  ·  H = ' + v(YK.H, 1) + ' m  ·  Td = ' + v(YK.Td, 0) + ' gün/yıl'); ortala(iY, x1, W1); y -= 6;
      satY('Ng = 0,04 · Td^1,25 = 0,04 · ' + v(YK.Td, 0) + '^1,25', '= ' + v(YK.Ng, 2) + ' /km²·yıl');
      satY('Ae = L·W + 6H(L+W) + 9πH²', '= ' + v(YK.Ae, 0) + ' m²');
      var iF2 = E.length, xf = x1 + 6; xf += yaz(xf, y, hY, 'Nd = Ng · Ae · C1 · 10'); T('SEMA_YAZI', xf - 0.6, y + 0.4, 1.2, '-6'); xf += 1.8;
      xf += yaz(xf, y, hY, '= ' + v(YK.Ng, 2) + ' · ' + v(YK.Ae, 0) + ' · ' + v(YK.C1, 2) + ' · 10'); T('SEMA_YAZI', xf - 0.6, y + 0.4, 1.2, '-6'); xf += 1.8; yaz(xf, y, hY, '= ' + v(YK.Nd, 4)); ortala(iF2, x1, W1); y -= 9;
      var iF3 = E.length, xn = x1 + 6; xn += yaz(xn, y, hY, 'Nc ='); xn += frac(xn, y, '0,0055', 'C2 · C3 · C4 · C5', hY) + 0.6; xn += yaz(xn, y, hY, '=');
      xn += frac(xn, y, '0,0055', v(YK.C2, 1) + ' · ' + v(YK.C3, 1) + ' · ' + v(YK.C4, 1) + ' · ' + v(YK.C5, 0), hY) + 0.6; yaz(xn, y, hY, '= ' + v(YK.Nc, 4)); ortala(iF3, x1, W1); y -= 8;
      var iK2 = E.length;
      [['C1', YK.C1ad], ['C2', YK.C2ad], ['C3', YK.C3ad], ['C4', YK.C4ad], ['C5', YK.C5ad]].forEach(function (q) { T('SEMA_ETIKET', x1 + 6, y, 1.3, q[0] + ' = ' + v(YK[q[0]], q[0] === 'C5' ? 0 : 2) + '  (' + q[1] + ')'); y -= 2.6; });
      ortala(iK2, x1, W1); y -= 2.5;
      var ys2 = [];
      if (YK.gerekli) {
        var iE = E.length, xe = x1 + 6; xe += yaz(xe, y, hY, 'E = 1 -'); xe += frac(xe, y, 'Nc', 'Nd', hY) + 0.6; xe += yaz(xe, y, hY, '= 1 -'); xe += frac(xe, y, v(YK.Nc, 4), v(YK.Nd, 4), hY) + 0.6; yaz(xe, y, hY, '= ' + v(YK.E, 3)); ortala(iE, x1, W1); y -= 8;
        ys2.push({ s: 'Nd = ' + v(YK.Nd, 4) + ' > Nc = ' + v(YK.Nc, 4) + '  →  YILDIRIMDAN KORUNMA GEREKLİ', h: 1.75, ok: true });
        ys2.push({ s: 'Koruma seviyesi ' + YK.seviye + (YK.ekOnlem ? ' + ek önlemler' : '') + '  ·  göz ' + YK.goz + 'x' + YK.goz + ' m  ·  ' + YK.inisSayi + ' iniş iletkeni (en çok ' + YK.inisAralik + ' m ara)' });
        ys2.push({ s: 'Yıldırım topraklama direnci ≤ 10 Ω', etiket: true });
      } else ys2.push({ s: 'Nd = ' + v(YK.Nd, 4) + ' ≤ Nc = ' + v(YK.Nc, 4) + '  →  yıldırımdan korunma tesisatı gerekmez', h: 1.75, ok: true });
      sonucCerceve(x1 + 3, W1 - 6, ys2);
      kutu(x1, y, W1, yYK - y);
    } else y = yYK + 3;
    var iYK = E.length, yYKa = y;
    // ---------- KURULU GÜÇ VE TALEP GÜCÜ HESABI (eş zamanlılık)
    var yTG = y - 3, iTG0 = E.length;
    // tablo çizici: kol = [[başlık, genişlik]], satırlar = [[hücreler], { katman, kalin }]
    var tablo = function (kol, satirlar, hH) {
      var xs2 = [x1 + 3]; kol.forEach(function (c) { xs2.push(xs2[xs2.length - 1] + c[1]); });
      var hR = 3.9, yT2 = y + 1.5, yq = yT2, xe = xs2[xs2.length - 1];
      var hz = function (i, yUst, h, s2, hz0, kat) {
        if (s2 == null || s2 === '') return;
        var w = kol[i][1] - 1.2, hh = Math.min(hz0, hz0 * w / (gen(String(s2), hz0) || 1)), cx = (xs2[i] + xs2[i + 1]) / 2;
        E.push({ t: 'T', k: kat || 'SEMA_YAZI', x: cx - gen(String(s2), hh) / 2, y: yUst - h / 2 - hh / 2, h: hh, s: String(s2), rot: 0, al: 'c', cx: cx });
      };
      L('SEMA_TABLO', xs2[0], yq, xe, yq);
      kol.forEach(function (c, i) { hz(i, yq, hH || 4.4, c[0], 1.3, 'SEMA_TBASLIK'); });
      yq -= hH || 4.4; L('SEMA_TABLO', xs2[0], yq, xe, yq);
      satirlar.forEach(function (sr) {
        sr[0].forEach(function (c2, i) { hz(i, yq, hR, c2, 1.4, (sr[1] && sr[1].katman) || (sr[1] && sr[1].kalin ? 'SEMA_TBASLIK' : 'SEMA_YAZI')); });
        yq -= hR; L('SEMA_TABLO', xs2[0], yq, xe, yq);
      });
      xs2.forEach(function (x) { L('SEMA_TABLO', x, yT2, x, yq); });
      y = yq - 4.5;
    };
    if (R.cinsTop && R.toplamKurulu > 0) {
      y = yTG;
      baslik(x1, y - 4, 'KURULU GÜÇ VE TALEP GÜCÜ HESABI', W1); y -= 11;
      var Ay = R.ayar || {}, dil = Ay.konutDilim || 8000, k1 = Ay.konutK1 != null ? Ay.konutK1 : 0.6, k2 = Ay.konutK2 != null ? Ay.konutK2 : 0.4;
      var KN = R.cinsTop[0], bazK = KN.baz === 'kurulu';
      var w0 = function (n) { return n == null || !isFinite(n) ? '-' : String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };   // binlik ayraçlı tam sayı
      var konutlar = (R.liste || []).filter(function (q) { return q.cins === 'KONUT'; });
      if (konutlar.length) {
        // 1) daire talep güçleri (60/40)
        var iD = E.length;
        T('SEMA_YAZI', x1 + 6, y - 0.8, 1.55, bazK ? '1) Konut daireleri: kurulu güçler toplanır' : '1) Daire talep gücü:  Pt,d = ' + v(k1, 1) + ' x min(Pk,d ; ' + dil + ') + ' + v(k2, 1) + ' x max(Pk,d - ' + dil + ' ; 0)');
        ortala(iD, x1, W1); y -= 6;
        if (!bazK && Ay.konutMinTalep > 0) { var iM = E.length; T('SEMA_ETIKET', x1 + 6, y + 2.6, 1.3, 'Konutta eş zamanlı yük en az ' + w0(Ay.konutMinTalep) + ' W alınır (İç Tesisleri Yön. md. 57 a.2).'); ortala(iM, x1, W1); y -= 2.4; }
        var sjK = (R.aboneler || []).reduce(function (s2, a2) { return s2 + (a2.sarjKurulu || 0); }, 0);
        if (sjK > 0) { var iS = E.length; T('SEMA_ETIKET', x1 + 6, y + 2.6, 1.3, 'Elektrikli araç şarj ünitesi (' + w0(sjK) + ' W) 60/40 kuralına girmez; eş zamanlılık 1,00 ile eklenir (TS HD 60364-7-722).'); ortala(iS, x1, W1); y -= 2.4; }
        var gq = [], gm = {};
        konutlar.forEach(function (q) { var key = Math.round(q.kurulu) + '|' + Math.round(q.talep) + '|' + (q.mevcut ? 1 : 0); if (!gm[key]) { gm[key] = { q: q, ad: [] }; gq.push(gm[key]); } gm[key].ad.push(q.ad || '-'); });
        var gSat = gq.length > 8 ? gq.slice(0, 7) : gq;
        var satK = gSat.map(function (gr2) {
          var ad2 = gr2.ad.length <= 3 ? gr2.ad.join(', ') : gr2.ad.slice(0, 2).join(', ') + ', …';
          return [[ad2 + (gr2.q.mevcut ? ' (mevcut)' : ''), String(gr2.ad.length), w0(gr2.q.kurulu), w0(gr2.q.talep), w0((bazK ? gr2.q.kurulu : gr2.q.talep) * gr2.ad.length)]];
        });
        if (gSat.length < gq.length) { var kal = gq.slice(gSat.length), nAd = kal.reduce(function (t, q2) { return t + q2.ad.length; }, 0);
          satK.push([['+ ' + nAd + ' daire daha', String(nAd), '', '', w0(kal.reduce(function (t, q2) { return t + (bazK ? q2.q.kurulu : q2.q.talep) * q2.ad.length; }, 0))]]); }
        satK.push([['TOPLAM', String(konutlar.length), w0(KN.kurulu), '', w0(bazK ? KN.kurulu : KN.talepHam)], { kalin: true }]);
        tablo([['DAİRE', 30], ['ADET', 10], ['Pk,d (W)', 17], ['Pt,d (W)', 17], [bazK ? 'Σ Pk (W)' : 'Σ Pt,d (W)', 20]], satK);
        // 2) eş zamanlılık
        var iG = E.length;
        T('SEMA_YAZI', x1 + 6, y - 0.8, 1.55, '2) n = ' + konutlar.length + ' daire için eş zamanlılık katsayısı  g(n) = ' + v(KN.katsayi, 2)); ortala(iG, x1, W1); y -= 5.6;
        var iG2 = E.length;
        T('SEMA_YAZI', x1 + 6, y - 0.8, 1.7, 'Pt,konut = g(n) x ' + (bazK ? 'Σ Pk,d' : 'Σ Pt,d') + ' = ' + v(KN.katsayi, 2) + ' x ' + w0(bazK ? KN.kurulu : KN.talepHam) + ' = ' + w0(KN.talep) + ' W'); ortala(iG2, x1, W1); y -= 7;
      }
      // 3) yük cinslerine göre toplam
      var iC = E.length;
      T('SEMA_YAZI', x1 + 6, y - 0.8, 1.55, (konutlar.length ? '3) ' : '') + 'Yük cinslerine göre talep gücü:  Pt,j = kj x Pk,j'); ortala(iC, x1, W1); y -= 6;
      var mekKis = R.cinsTop.filter(function (c) { return c.cins === 'MEKANİK-KIŞ'; })[0], mekYaz = R.cinsTop.filter(function (c) { return c.cins === 'MEKANİK-YAZ'; })[0];
      var satC = R.cinsTop.filter(function (c) { return c.adet > 0; }).map(function (c) {
        var kat2 = c.cins === 'KONUT' ? (bazK ? 'g(n) ' + v(c.katsayi, 2) : k1 * 100 + '/' + k2 * 100 + ' x ' + v(c.katsayi, 2)) : v(c.katsayi, 2);
        var dis = (c.cins === 'MEKANİK-KIŞ' && mekYaz && mekYaz.talep > c.talep) || (c.cins === 'MEKANİK-YAZ' && mekKis && mekKis.talep >= c.talep);
        return [[c.cins, String(c.adet), w0(c.kurulu), kat2, dis ? '(' + w0(c.talep) + ')' : w0(c.talep)]];
      });
      satC.push([['TOPLAM', '', w0(R.toplamKurulu), v(R.toplamTalep / R.toplamKurulu, 2), w0(R.toplamTalep)], { kalin: true }]);
      tablo([['YÜK CİNSİ', 30], ['ADET', 10], ['KURULU (W)', 17], ['KATSAYI', 17], ['TALEP (W)', 20]], satC);
      var notlar = [];
      if ((mekKis && mekKis.adet) || (mekYaz && mekYaz.adet)) notlar.push('Mekanik kış ve yaz yüklerinden büyük olan alınır (parantezdeki eklenmez).');
      var asn = R.cinsTop.filter(function (c) { return c.cins === 'ASANSÖR' && c.adet; })[0];
      if (asn) notlar.push('Asansör talep katsayısı ' + v(asn.katsayi, 2) + (R.ayar.binaCinsi ? ' (' + R.ayar.binaCinsi + ')' : '') + '; mutfak 0,70; diğer yükler 1,00.');
      if (R.aboneler.some(function (a) { return a.isyeri; })) notlar.push('İşyeri: priz ilk 10 kVA %100, kalanı %50' + (R.ayar.binaCinsi && R.ayar.binaCinsi !== 'Diğer binalar' ? '; aydınlatma kademeli (' + R.ayar.binaCinsi + ')' : '; aydınlatma %100') + '.');
      notlar.forEach(function (n2) { var iq = E.length; T('SEMA_ETIKET', x1 + 6, y, 1.3, n2); ortala(iq, x1, W1); y -= 2.8; });
      if (notlar.length) y -= 1;
      // açıklama cümlesi (örnek projelerdeki gibi)
      var adlar = { 'TİCARETHANE': 'işyeri', 'M.OTO': 'merdiven otomatiği', 'ORTAK ALAN': 'ortak alan', 'ASANSÖR': 'asansör', 'MEKANİK-YIL BOYU': 'mekanik', 'MEKANİK-KIŞ': 'mekanik', 'MEKANİK-YAZ': 'mekanik', 'MUTFAK': 'mutfak', 'DİĞER': 'diğer yük', 'EV ŞARJ': 'EV şarj' };
      var digerAd = []; R.cinsTop.forEach(function (c) { if (c.adet && c.cins !== 'KONUT' && digerAd.indexOf(adlar[c.cins]) < 0) digerAd.push(adlar[c.cins]); });
      var ac = konutlar.length
        ? (bazK ? 'Daire kurulu güçleri toplanarak ' : 'Daire talep güçleri (ilk ' + v(dil / 1000, 0) + ' kW %' + Math.round(k1 * 100) + ', kalanı %' + Math.round(k2 * 100) + ') toplanarak ') + konutlar.length + ' daire için ' + v(KN.katsayi, 2) + ' eş zamanlılık katsayısı ile çarpıldı.' +
          (digerAd.length ? ' Çıkan sonuca ' + (digerAd.length > 1 ? digerAd.slice(0, -1).join(', ') + ' ve ' + digerAd[digerAd.length - 1] : digerAd[0]) + ' talep güçleri eklenerek bina talep gücü belirlendi.' : ' Bulunan değer bina talep gücüdür.')
        : 'Yükler cinslerine göre talep katsayıları ile çarpılıp toplanarak bina talep gücü belirlendi.';
      var sat3 = [], kel = ac.split(' '), sr3 = '', hA2 = 1.4, wMax = W1 - 12;
      kel.forEach(function (kk) { var dn = sr3 ? sr3 + ' ' + kk : kk; if (gen(dn, hA2) > wMax && sr3) { sat3.push(sr3); sr3 = kk; } else sr3 = dn; }); if (sr3) sat3.push(sr3);
      sat3.forEach(function (st) { var iq = E.length; T('SEMA_ETIKET', x1 + 6, y, hA2, st); ortala(iq, x1, W1); y -= 2.9; });
      y -= 0.8;
      sonucCerceve(x1 + 3, W1 - 6, [
        { s: 'Toplam kurulu güç  Pk = ' + w0(R.toplamKurulu) + ' W', h: 1.75 },
        { s: 'Toplam talep gücü  Pt = ' + w0(R.toplamTalep) + ' W' },
        { s: 'Ortalama eş zamanlılık  Pt / Pk = ' + v(R.toplamTalep / R.toplamKurulu, 2), etiket: true }]);
      kutu(x1, y, W1, yTG - y);
    } else y = yTG + 3;
    var iTG = E.length, yTGalt = y;
    // ---------- SAYAÇ AKIM KONTROLÜ (v171): sayaç In(Imaks) ve sayaç önü sigorta; Milli Akıllı Sayaç Sistemleri Teknik Şartnamesi md. 54
    var iSA0 = E.length, ySA = y - 3, sayGr = {};
    R.icmal.forEach(function (o) {
      if (!(o.sigorta > 0) || !o.sayacAmper) return;
      var x5 = o.sayacTipi === 'X5', ct = x5 ? parseFloat(String(o.sayacAmper)) : 0, im = x5 ? 10 : parseFloat(String(o.sayacAmper).replace(/^.*\(/, ''));
      var tip = x5 ? 'Akım trafolu (X5)' : o.sayacTipi === 'Kombi' ? 'Kombi direkt' : o.faz === 'Monofaze' ? 'Tek faz direkt' : 'Üç faz direkt';
      var akim = x5 ? String(o.sayacAmper).replace(/\s+/g, '') : String(o.sayacAmper).replace(/\s+/g, '') + ' A', ok = x5 ? (ct >= o.sigorta) : (im >= o.sigorta);
      var kk = [tip, akim, o.sigorta, ok].join('|'); (sayGr[kk] = sayGr[kk] || { tip: tip, akim: akim, sig: o.sigorta, ok: ok, adlar: [], mono: o.faz === 'Monofaze' }).adlar.push(o.ad);
    });
    var sayL = Object.keys(sayGr).map(function (q) { return sayGr[q]; });
    if (sayL.length) {
      y = ySA; baslik(x1, y - 4, 'SAYAÇ AKIM KONTROLÜ', W1); y -= 11;
      tablo([['Abone', 28], ['Sayaç', 24], ['In(Imaks)', 17], ['Sigorta', 13], ['Sonuç', 12]], sayL.map(function (g) {
        var ad = g.adlar.length <= 2 ? g.adlar.join(', ') : g.adlar[0] + ' … ' + g.adlar[g.adlar.length - 1] + ' (' + g.adlar.length + ')';
        return [[ad, g.tip, g.akim, (g.mono ? '1x' : '3x') + g.sig + ' A', g.ok ? 'UYGUN' : 'UYGUN DEĞİL'], g.ok ? null : { kalin: true }];
      }));
      var nSA = 'Direkt sayaç: sayaç önü sigorta ≤ Imaks. Akım trafolu: trafo birincil akımı ≥ sigorta; sayaç 5(10) A ya da 1(6) A. Değerler: Milli Akıllı Sayaç Sistemleri Teknik Şartnamesi md. 54 (tek faz 5(80) A; üç faz direkt ve kombi 5(100) A).', sSA = '', saSat = [];
      nSA.split(' ').forEach(function (kk) { var dn = sSA ? sSA + ' ' + kk : kk; if (gen(dn, 1.3) > W1 - 12 && sSA) { saSat.push(sSA); sSA = kk; } else sSA = dn; }); if (sSA) saSat.push(sSA);
      saSat.forEach(function (st) { T('SEMA_ETIKET', x1 + 6, y, 1.3, st); y -= 2.7; });
      y -= 0.8; kutu(x1, y, W1, ySA - y);
    } else y = ySA + 3;
    var iSA = E.length, ySAalt = y;
    // sütun dengesi: sabit ilk kutular (gerilim düşümü solda, akım kontrolü sağda); diğerleri iki sütunun boyu en yakın olacak şekilde dağıtılır
    var bl = { GD: { i0: 0, i1: iGD, x: x1, ust: 0, h: -yGD }, TP: { i0: iGD, i1: iTP, x: x1, ust: yt, h: yt - ySol },
      AK: { i0: iTP, i1: iAK, x: x2, ust: 0, h: iAK > iTP ? -(y0 + 3) : 0 }, KO: { i0: iAK, i1: iKO, x: x2, ust: y0, h: y0 - yKO },
      SE: { i0: iSE0, i1: iSE, x: x2, ust: ySE, h: iSE > iSE0 ? ySE - ySEa : 0 }, YK: { i0: iYK0, i1: iYK, x: x1, ust: yYK, h: iYK > iYK0 ? yYK - yYKa : 0 },
      TG: { i0: iTG0, i1: iTG, x: x1, ust: yTG, h: iTG > iTG0 ? yTG - yTGalt : 0 },
      SA: { i0: iSA0, i1: iSA, x: x1, ust: ySA, h: iSA > iSA0 ? ySA - ySAalt : 0 } };
    var oynar = ['TG', 'TP', 'KO', 'SE', 'YK', 'SA'], varsSol = { TG: 0, TP: 1, KO: 0, SE: 0, YK: 1, SA: 0 };
    var boy = function (l) { var t = 0, n = 0; l.forEach(function (k) { if (bl[k].h > 0) { t += bl[k].h; n++; } }); return t + Math.max(0, n - 1) * 3; };
    var dizilim = function (m) {   // m: bit maskesi, 1 = sol
      var sol = ['GD'], sag = ['AK'];
      oynar.forEach(function (k, i) { ((m >> i) & 1 ? sol : sag).push(k); });
      return { sol: sol, sag: sag, m: Math.max(boy(sol), boy(sag)) };
    };
    var m0 = oynar.reduce(function (t, k, i) { return t | (varsSol[k] << i); }, 0), enIyiD = dizilim(m0);
    for (var mm = 0; mm < (1 << oynar.length); mm++) { var dd = dizilim(mm); if (dd.m < enIyiD.m - 2) enIyiD = dd; }
    [[enIyiD.sol, x1], [enIyiD.sag, x2]].forEach(function (kc) {
      var yy2 = 0;
      kc[0].forEach(function (k) {
        var b = bl[k]; if (!(b.h > 0)) return;
        if (Math.abs(yy2 - b.ust) > 0.01 || b.x !== kc[1]) tasi(E.slice(b.i0, b.i1), kc[1] - b.x, yy2 - b.ust);
        yy2 -= b.h + 3;
      });
    });
    // dış başlık
    var bT = sinir(E), bas_ = 'HESAPLAR' + (P.ad ? ' - ' + P.ad : ''), hb = Math.min(4, 4 * (bT.x2 - bT.x1 - 10) / yaziGen(bas_, 4)), cxT = (bT.x1 + bT.x2) / 2;
    E.push({ t: 'T', k: 'SEMA_BASLIK', x: cxT - yaziGen(bas_, hb) / 2, y: 9, h: hb, s: bas_, rot: 0, al: 'c', cx: cxT });
    return E;
  }

  // ---------------------------------------------------------------- tablolar (SEDAŞ düzeni)
  // Genel ızgara tablo: kolonlar [{w, b}] (b: başlık), başlık satırları ayrı verilebilir. Sol üst köşe (x, y).
  // tablo: başlık hücreleri {s, span (yatay birleşik), rs: 2 (iki başlık satırı boyunca dikey birleşik)}; s dizi ise alt alta satırlar
  function izgara(E, x, y, kol, satirlar, o) {
    o = o || {};
    var h = o.h || 1.6, sh = o.sh || 4.2, xs = [x];
    kol.forEach(function (c) { xs.push(xs[xs.length - 1] + c.w); });
    var W = xs[xs.length - 1] - x, yy = y, dikey = [];
    var bas = o.baslik || [], hb = sh * 1.15, rsSut = {};          // rsSut: dikey birleşik hücrenin kapladığı sütunlar
    var yazHucre = function (c, i, span, yUst, yuk, kalin) {
      var satir = Array.isArray(c) ? c : [c], h2 = kalin ? h * 0.92 : h, ara = h2 * 1.95;
      var x0 = xs[i], x9 = xs[Math.min(i + span, xs.length - 1)];
      satir.forEach(function (t, k) {
        if (t == null || t === '') return;
        var txt = String(t), hz = kalin && o.basOrtala ? 'c' : (kol[i].hz || (i === 0 ? 'c' : (typeof t === 'number' ? 'r' : 'l')));
        var hU = h2, tw = yaziGen(txt, h2), yer = x9 - x0 - (hz === 'c' ? 0.6 : 1.2); if (tw * 0.92 > yer) { hU = h2 * Math.max(0.55, yer / (tw * 0.92)); tw = yaziGen(txt, hU); }   // gece 2027-01-01: hücreye sığmayan yazı komşu sütuna taşmaz, küçülür
        var cx = hz === 'c' ? x0 + (x9 - x0 - tw) / 2 : (hz === 'r' ? x9 - tw - 0.8 : x0 + 0.8);
        var yOrta = yUst - yuk / 2 + (satir.length - 1) * ara / 2 - k * ara;
        E.push({ t: 'T', k: kalin ? 'SEMA_TBASLIK' : 'SEMA_YAZI', x: cx, y: yOrta - hU / 2, h: hU, s: txt, rot: 0, al: hz === 'c' ? 'c' : '', cx: (x0 + x9) / 2 });
      });
    };
    var cizSatir = function (hucre, kalin, yuk, basIdx) {
      var hh = yuk || sh, atla = {}, altAtla = {};
      for (var hi = 0, i = 0; hi < hucre.length && i < kol.length; hi++) {
        var c = hucre[hi], span = 1, rs = 1;
        if (c && typeof c === 'object' && !Array.isArray(c)) { span = c.span || 1; rs = c.rs || 1; c = c.s; }
        for (var q = 1; q < span; q++) atla[i + q] = 1;
        if (basIdx === 1 && rsSut[i]) { i += span; continue; }      // üstteki dikey birleşik hücrenin altı
        if (rs > 1 && basIdx === 0) { for (var q2 = 0; q2 < span; q2++) { rsSut[i + q2] = 1; altAtla[i + q2] = 1; } yazHucre(c, i, span, yy, hh * rs, kalin); }
        else if (c != null && c !== '') yazHucre(c, i, span, yy, hh, kalin);
        i += span;
      }
      // alt çizgi: dikey birleşik sütunlarda çizilmez
      var bas0 = null;
      for (var k = 0; k <= kol.length; k++) {
        var ciz = k < kol.length && !altAtla[k];
        if (ciz && bas0 == null) bas0 = xs[k];
        if (!ciz && bas0 != null) { E.push({ t: 'L', k: 'SEMA_TABLO', x1: bas0, y1: yy - hh, x2: xs[k], y2: yy - hh }); bas0 = null; }
      }
      if (basIdx === 1) Object.keys(rsSut).forEach(function (k2) { var kk = +k2; if (atla[kk]) delete atla[kk]; });
      dikey.push({ y1: yy, y2: yy - hh, atla: atla });
      yy -= hh;
    };
    E.push({ t: 'L', k: 'SEMA_TABLO', x1: x, y1: y, x2: x + W, y2: y });
    bas.forEach(function (r, k) { cizSatir(r, true, bas.length === 1 && o.basYuk ? sh * o.basYuk : hb, bas.length === 2 ? k : -1); });
    satirlar.forEach(function (r) { cizSatir(r, !!r.kalin); });
    xs.forEach(function (xx, i) {
      var bas1 = null;
      dikey.forEach(function (d, k) {
        var ciz = i === 0 || i === xs.length - 1 || !d.atla[i];
        if (ciz && bas1 == null) bas1 = d.y1;
        if ((!ciz || k === dikey.length - 1) && bas1 != null) { E.push({ t: 'L', k: 'SEMA_TABLO', x1: xx, y1: bas1, x2: xx, y2: ciz ? d.y2 : d.y1 }); bas1 = null; }
      });
    });
    return { w: W, h: y - yy };
  }

  // v205: sayaç çıkışındaki baralı pano (daire panosu çıkışı + şarj çıkışları) kendi yükleme satırlarıyla
  function baraliPano(r, o, gh) {
    if (!r || !r.barali) return null; gh = gh || r.girdiHatlar || [];
    var pAd = (o.cins === 'KONUT' ? 'Daire panosu ' : 'Abone panosu ') + (o.ad || ''), n = 1;
    var hat = [{ no: 1, ana: true, guc: r.daire.kurulu, adet: '', sigorta: 0, cinsi: '', faz: o.faz === 'Monofaze' ? o.atananFaz : 'RST', linyeKesit: o.kesit, tur: -1, aciklamaYazi: pAd, L: o.L }];
    r.hatlar.forEach(function (h, j) { if (h.barali) hat.push(Object.assign({}, h, { no: ++n, barali: false, altPano: null, aciklamaYazi: h.altPano ? h.altPano.ad : ((gh[j] || {}).aciklama || 'Şarj Ünitesi (EV)') })); });
    return { hatlar: hat, kurulu: r.kurulu, talep: r.talep, faz: r.faz };
  }
  function yuklemeTablosu(E, x, y, r, o, baslikAd) {
    var kol = [{ w: 11, hz: 'c' }, { w: 9, hz: 'c' }, { w: 9, hz: 'c' }, { w: 10, hz: 'c' }, { w: 17, hz: 'c' }, { w: 15, hz: 'c' }, { w: 7, hz: 'c' }, { w: 7, hz: 'c' }, { w: 7, hz: 'c' }, { w: 8, hz: 'c' }, { w: 34, hz: 'l' }];
    var W = kol.reduce(function (s2, c) { return s2 + c.w; }, 0);
    E.push({ t: 'T', k: 'SEMA_TBASLIK', x: x, y: y + 1.5, h: 2.2, s: baslikAd, rot: 0 });
    var satir = [], priz = 0, isik = 0;
    r.hatlar.forEach(function (h, j) {
      if (!(h.guc > 0) && !h.sigorta || (h.barali && r.barali)) return;   // v205: baralı panodaki şarj çıkışı daire tablosunda yer almaz
      var isikMi = /aydınlatma|ışık/i.test(h.aciklamaYazi || '') || (h.tur === 7);
      var ad = h.altPano ? 'Alt pano ' + h.altPano.ad : (h.aciklamaYazi || '');
      if (isikMi) isik += +h.adet || 0; else priz += +h.adet || 0;
      satir.push([h.no || j + 1, isikMi ? '-' : (h.adet || '-'), isikMi ? (h.adet || '-') : '-', h.sigorta ? (h.faz === 'RST' ? '3x' : '') + h.sigorta : '', h.cinsi || '', Math.round(h.guc),
        h.faz === 'R' ? 'x' : '', h.faz === 'S' ? 'x' : '', h.faz === 'T' ? 'x' : '', h.faz === 'RST' ? 'x' : '', ad]);
    });
    var Dr = r.daire || r, top = ['TOPLAM', priz, isik, '', '', Math.round(Dr.kurulu), Math.round(Dr.faz.R), Math.round(Dr.faz.S), Math.round(Dr.faz.T), '', ''];
    top.kalin = true; satir.push(top);
    var ust = [{ s: ['LİNYE', 'NO'], rs: 2 }, { s: 'SORTİ', span: 2 }, { s: 'SİGORTA', span: 2 }, { s: ['LİNYE', 'GÜCÜ(W)'], rs: 2 }, { s: 'FAZLAR', span: 4 }, { s: 'AÇIKLAMA', rs: 2 }];
    var alt = ['', 'PRİZ', 'IŞIK', 'AMP.(A)', 'CİNSİ', '', 'R', 'S', 'T', 'RST', ''];
    var t = izgara(E, x, y, kol, satir, { baslik: [ust, alt], basOrtala: true });
    var yy = y - t.h - 1;
    E.push({ t: 'T', k: 'SEMA_YAZI', x: x, y: yy - 2, h: 1.7, s: 'KURULU GÜÇ: ' + Math.round(Dr.kurulu) + ' W     TALEP GÜCÜ: ' + Math.round(Dr.talep) + ' W' + (o ? '     ' + o.sigortaYazi + ' A   ' + o.kabloYazi : ''), rot: 0 });
    return { w: W, h: t.h + 6.5 };
  }

  function icmalTablosu(E, x, y, R) {
    var kol = [{ w: 30, hz: 'l' }].concat([15, 15, 16, 14, 12, 9, 17, 14, 15, 22, 11, 13].map(function (w) { return { w: w, hz: 'c' }; }));
    var bas = [['SAYAÇ PANOSU', ['KURULU', 'GÜÇ (W)'], ['TALEP', 'GÜÇ (W)'], ['ABONE', 'CİNSİ'], ['SAYAÇ', 'AMPER'], 'SİGORTA', 'kA', ['ŞALTER', 'KARAKT.'], ['KAÇAK AKIM', 'RÖLESİ'], ['FAZ /', 'SAYAÇ TİPİ'], 'KABLO KESİTİ', ['MESAFE', '(m)'], ['GER. DÜŞ.', '(%)']]];
    var satir = R.icmal.map(function (o) { return [o.baslik, Math.round(o.kurulu), Math.round(o.talep), o.cins, o.sayacAmper, o.sigortaYazi, o.kA, o.otomat, o.kar, o.sayacTipi, o.kabloYazi, Math.round(o.L), o.du != null ? v(o.du) : '']; });
    var a = R.ana, top = ['TOPLAM', Math.round(a.kurulu), Math.round(a.talep), '', '', a.sigortaYazi, a.sigortaVar ? a.kA : '—', a.sigortaVar ? (a.tipYazi || 'Kompakt') : '—', a.kar, 'Trifaze', a.kabloYazi, a.beslemeVar ? Math.round(a.L) : '—', a.beslemeVar ? v(a.du) : '—'];
    top.kalin = true; satir.push(top);
    // gece 2026-12-31: hücreye sığmayan yazı (MEKANİK-YIL BOYU) komşu sütuna taşmaz, yalnız o sütun genişler
    satir.forEach(function (r) { r.forEach(function (h, i) { var g = yaziGen(h == null ? '' : h, 1.5); if (kol[i] && g * 0.9 > kol[i].w) kol[i].w = Math.ceil(g + 1); }); });
    E.push({ t: 'T', k: 'SEMA_TBASLIK', x: x, y: y + 1.5, h: 2.6, s: 'İCMAL TABLOSU', rot: 0 });
    var t = izgara(E, x, y, kol, satir, { baslik: bas, h: 1.5, basOrtala: true, basYuk: 2.3 });
    return { w: t.w, h: t.h + 4 };
  }

  // ---------------------------------------------------------------- talep gücü hesabı tablosu (uygulamadaki İcmal sekmesi ile aynı; pafta ayrı blok)
  function talepTablosu(E, x, y, R) {
    if (!R.cinsTop || !(R.toplamKurulu > 0)) return null;
    var f2 = function (q) { return (+q).toFixed(2).replace('.', ','); };
    var Aq = R.ayar || {}, dl = Aq.konutDilim || 8000, k1q = Aq.konutK1 != null ? Aq.konutK1 : 0.6, k2q = Aq.konutK2 != null ? Aq.konutK2 : 0.4, mnq = +Aq.konutMinTalep || 0;
    var kol = [{ w: 34, hz: 'l' }].concat([12, 20, 16, 20].map(function (w) { return { w: w, hz: 'c' }; }));
    var bas = [['YÜK CİNSİ', 'ADET', ['KURULU', '(W)'], 'KATSAYI', ['TALEP', '(W)']]];
    var satir = R.cinsTop.filter(function (c) { return c.adet > 0; }).map(function (c) { return [c.cins, c.adet, Math.round(c.kurulu), f2(c.katsayi), Math.round(c.talep)]; });
    var top = ['TOPLAM', '', Math.round(R.toplamKurulu), f2(R.toplamTalep / R.toplamKurulu), Math.round(R.toplamTalep)]; top.kalin = true; satir.push(top);
    E.push({ t: 'T', k: 'SEMA_TBASLIK', x: x, y: y + 1.5, h: 2.6, s: 'TALEP GÜCÜ HESABI', rot: 0 });
    var t = izgara(E, x, y, kol, satir, { baslik: bas, h: 1.5, basOrtala: true, basYuk: 2.3 });
    E.push({ t: 'T', k: 'SEMA_YAZI', x: x, y: y - t.h - 3.2, h: 1.4, s: 'Konut dairesi: ilk ' + Math.round(dl) + ' W x ' + f2(k1q) + ', kalanı x ' + f2(k2q) + (mnq > 0 ? ' (en az ' + Math.round(mnq) + ' W)' : '') + '; daire talepleri toplamı x eş zamanlılık katsayısı (' + R.cinsTop[0].adet + ' daire için ' + f2(R.g) + ')' + ((R.aboneler || []).some(function (a2) { return a2.sarjKurulu > 0; }) ? '; elektrikli araç şarj ünitesi 1,00 ile eklenir' : '') + '.', rot: 0 });
    return { w: t.w, h: t.h + 4 + 3.6 };
  }

  // ---------------------------------------------------------------- aydınlatma hesabı tablosu (ticarethane)
  function aydinlatmaTablosu(E, x, y, R) {   // Excel Ek Hesaplar sütun düzeni
    var ay = R.aydin, f = function (q, d) { return !q ? '' : (+q).toFixed(d).replace('.', ','); };
    var kol = [{ w: 34, hz: 'l' }].concat([10, 10, 10, 10, 10, 30, 12, 13, 9, 9, 12, 9, 11, 15].map(function (w, i) { return { w: w, hz: i === 5 ? 'l' : 'c' }; }));
    var bas = [[['KULLANILDIĞI', 'YER (MAHAL)'], ['a', '(m)'], ['b', '(m)'], ['H', '(m)'], ['h', '(m)'], ['E', '(lux)'], 'ARMATÜR TİPİ', ['Φ', '(lm)'], ['ARMATÜR', 'GÜCÜ (W)'], 'η', 'd', ['A', '(m²)'], 'k', ['n', '(adet)'], ['TOPLAM', 'GÜÇ (W)']]];
    var satir = ay.tamam.map(function (r) { return [r.mahal, f(r.a, 2), f(r.b, 2), f(r.H, 2), f(r.h, 2), Math.round(r.E), r.tip, Math.round(r.phi), Math.round(r.W), f(r.eta, 2), f(r.d, 2), f(r.A, 2), f(r.k, 2), r.n, Math.round(r.P)]; });
    var top = ['TOPLAM', '', '', '', '', '', '', '', '', '', '', '', '', ay.n, Math.round(ay.P)]; top.kalin = true; satir.push(top);
    E.push({ t: 'T', k: 'SEMA_TBASLIK', x: x, y: y + 1.5, h: 2.6, s: 'AYDINLATMA HESABI RAPORU', rot: 0 });
    var t = izgara(E, x, y, kol, satir, { baslik: bas, h: 1.5, basOrtala: true, basYuk: 2.3 });
    E.push({ t: 'T', k: 'SEMA_YAZI', x: x, y: y - t.h - 3.2, h: 1.4, s: 'n = d·E·A / (Φ·η)  ;  oda indeksi k = a·b / [h·(a + b)]  ;  h boşsa H - 0,5  ;  η: üretici kullanım faktörü tablosu  ;  d: kirlenme / bakım faktörü (genellikle 1,25)', rot: 0 });
    return { w: t.w, h: t.h + 4 + 3.6 };
  }

  // ---------------------------------------------------------------- sembol listesi
  // ---------------------------------------------------------------- tablo yardımcısı (pafta tabloları)
  function tabloHucre(E, k, x1, x2, yUst, h, s2, hz) {
    if (s2 == null || s2 === '') return;
    s2 = String(s2); var w = x2 - x1 - 1, hh = Math.min(hz, hz * w / (yaziGen(s2, hz) || 1)), cx = (x1 + x2) / 2;
    E.push({ t: 'T', k: k, x: cx - yaziGen(s2, hh) / 2, y: yUst - h / 2 - hh / 2, h: hh, s: s2, rot: 0, al: 'c', cx: cx });
  }
  // ---------------------------------------------------------------- kablo akım taşıma tablosu (örnek paftadaki "KABLO KESİTİ" düzeni; NYY ve NAYY toprakta, Vatan Kablo = hesaptaki Iz)
  function kabloAkimTablosu(E, x, y, R) {
    var H = (typeof module !== 'undefined' ? require('./calc.js') : root.TuelsanHesap) || {};
    if (!H.VATAN_YVV) return;
    var L = function (k, x1, y1, x2, y2) { E.push({ t: 'L', k: k, x1: x1, y1: y1, x2: x2, y2: y2 }); };
    var B = function (k, xx, yy2, w, h) { E.push({ t: 'R', k: k, x: xx, y: yy2, w: w, h: h }); };
    var A = R.ayar || {}, kblA = String((R.ana && R.ana.kablo) || A.kabloAna || 'NYY'), alAna = /^NA/.test(kblA);
    var kolonAl = function (o) { return /^NA/.test(String(o.kabloYazi || '').split(' ').pop()); };
    var ks = function (q) { return String(q).replace('.', ','); };
    var anaSec = R.ana && R.ana.beslemeVar !== false && R.ana.kesit ? R.ana.kesit : null;
    var wK = 40, wC = 37, W = wK + 2 * wC, hBas = 9, hK = 6.2, sh = 5.2, yy = y;
    var aralik = function (t) { return t.split('').join(' ').replace(/   /g, '    '); };
    B('SEMA_TABLO', x, yy - hBas, W, hBas);
    tabloHucre(E, 'SEMA_BASLIK', x, x + W, yy, hBas, aralik('KABLO KESİTİ'), 4.2);
    yy -= hBas + 1.6;
    var y0 = yy, xs = [x, x + wK, x + wK + wC, x + W];
    L('SEMA_TABLO', x, yy, x + W, yy);
    tabloHucre(E, 'SEMA_TBASLIK', xs[0], xs[1], yy, hK, 'ANMA KESİTİ mm²', 1.75);
    tabloHucre(E, 'SEMA_TBASLIK', xs[1], xs[2], yy, hK, 'NYY TOPRAKTA (A)', 1.75);
    tabloHucre(E, 'SEMA_TBASLIK', xs[2], xs[3], yy, hK, 'NAYY TOPRAKTA (A)', 1.75);
    yy -= hK; L('SEMA_TABLO', x, yy, x + W, yy);
    H.VATAN_YVV.forEach(function (r) {
      var al = H.VATAN_YAVV.filter(function (q) { return q[0] === r[0]; })[0];
      var adK = r[0] <= 16 ? '4x' + ks(r[0]) : '3x' + ks(r[0]) + '/' + ks(r[5]);
      var sCu = anaSec === r[0] && !alAna, sAl = anaSec === r[0] && alAna;
      var dl = function (i) { E.push({ t: 'F', k: 'SEMA_DOLGU', p: [[xs[i] + 0.3, yy - sh + 0.3], [xs[i + 1] - 0.3, yy - sh + 0.3], [xs[i + 1] - 0.3, yy - 0.3], [xs[i] + 0.3, yy - 0.3]] }); };
      if (sCu) dl(1); if (sAl) dl(2);
      tabloHucre(E, (sCu || sAl) ? 'SEMA_TBASLIK' : 'SEMA_YAZI', xs[0], xs[1], yy, sh, adK, 1.8);
      tabloHucre(E, sCu ? 'SEMA_TBASLIK' : 'SEMA_YAZI', xs[1], xs[2], yy, sh, String(r[4]), 1.8);
      tabloHucre(E, sAl ? 'SEMA_TBASLIK' : 'SEMA_YAZI', xs[2], xs[3], yy, sh, al ? String(al[4]) : '-', 1.8);
      yy -= sh; L('SEMA_TABLO', x, yy, x + W, yy);
    });
    [x, xs[1], xs[2], x + W].forEach(function (xx) { L('SEMA_TABLO', xx, y0, xx, yy); });
    yy -= 3;
    // notlar: kaynak, ana besleme ve hesapta kolonlar için kullanılan havada değerleri
    var notlar = ['Değerler: Vatan Kablo YVV (NYY) ve YAVV (NAYY) 0,6/1 kV, 3-4 damarlı, toprakta (hesaptaki Iz değerleriyle aynı).'];
    if (anaSec) notlar.push('Gölgeli hücre ana besleme kablosudur: ' + String(R.ana.kabloYazi || '') + '.');
    var kv = [], gor = {};
    R.icmal.forEach(function (o) {
      if (!o.kesit || o.mevcut) return;
      var alK = kolonAl(o), m = o.faz === 'Monofaze', key = (alK ? 'a' : 'c') + o.kesit + (m ? 'm' : 't') + String(o.kablo || ''); if (gor[key]) return; gor[key] = 1;
      if (/^NYA/i.test(String(o.kablo || '')) && H.IZ_NYA) { var rn = H.IZ_NYA.filter(function (q) { return q[0] === o.kesit; })[0]; kv.push((m ? '2x' : '4x') + ks(o.kesit) + ' Nya boruda ' + (rn ? (m ? rn[1] : rn[2]) : '-') + ' A (B1)'); return; }
      var tb = alK ? H.VATAN_YAVV : H.VATAN_YVV, r = tb.filter(function (q) { return q[0] === o.kesit; })[0];
      kv.push((m ? '2x' : '4x') + ks(o.kesit) + (alK ? ' NAYY' : '') + ' havada ' + (r ? (m ? r[1] : r[3]) : '-') + ' A');
    });
    if (kv.length) notlar.push('Kolon hatlarının akım kontrolünde kullanılan değerler: ' + kv.join(', ') + '.');
    var Az = R.ayar || {}; if (Az.izKolon && Math.abs(Az.izKolon - 1) > 1e-6) notlar.push('Kolon Iz düzeltmesi (TS HD 60364-5-52): sıcaklık ' + String((Az.izSicaklikF || 1).toFixed(2)).replace('.', ',') + ' × gruplama ' + String((Az.izGrupF || 1).toFixed(2)).replace('.', ',') + ' = ' + String(Az.izKolon.toFixed(3)).replace('.', ',') + ' (yukarıdaki değerler düzeltilmeden önce).');
    notlar.forEach(function (n2) { E.push({ t: 'T', k: 'SEMA_ETIKET', x: x, y: yy, h: 1.3, s: n2, rot: 0 }); yy -= 2.6; });
    return { w: W, h: y - yy };
  }
  // ---------------------------------------------------------------- NV iletkenleri için en küçük boru iç çapları
  var BORU_CAP = [
    ['1,5', ['11', '11', '11', '11', '11', '13,5(11)', '13,5(11)', '13,5(11)']], ['2,5', ['11', '11', '11', '11', '13,5', '13,5', '16', '16']],
    ['4', ['11', '11', '11', '13,5', '13,5', '16', '16', '21']], ['6', ['11', '11', '13,5', '16', '16(13,5)', '21(16)', '21(16)', '23(21)']],
    ['10', ['11', '11', '16', '21(16)', '16', '23(21)', '23', '29(23)']], ['16', ['11', '13,5', '16', '23', '23', '29(23)', '23', '29']],
    ['25', ['13,5', '16', '23', '29(23)', '23', '29', '29', '36']], ['35', ['16', '16', '29', '36(29)', '29', '36', '36', '42(36)']],
    ['50', ['16', '21', '29', '36', '36', '42', '42', '48']], ['70', ['21', '23', '36', '42', '42', '42', '48', '48']],
    ['95', ['23', '29', '36', '42', '48', '48', '48', '48']], ['120', ['23', '29', '42', '48', '48', '48', '48', '-']],
    ['150', ['29', '36', '48', '48', '48', '-', '-', '-']], ['185', ['36(29)', '36', '48', '-', '-', '-', '-', '-']]];

  // ---------------------------------------------------------------- temel topraklaması detayları (klemensler + demir donatılı temel topraklayıcı)
  function temelDetay(E) {
    var L = function (k, x1, y1, x2, y2, d) { E.push({ t: 'L', k: k, x1: x1, y1: y1, x2: x2, y2: y2, d: !!d }); };
    var B = function (k, x, y, w, h) { E.push({ t: 'R', k: k, x: x, y: y, w: w, h: h }); };
    var C = function (k, x, y, r) { E.push({ t: 'C', k: k, x: x, y: y, r: r }); };
    var T = function (k, x, y, h, s2, b) { E.push({ t: 'T', k: k, x: x, y: y, h: h, s: s2, rot: 0, b: !!b }); };
    var Tc = function (k, cx, y, h, s2, b) { E.push({ t: 'T', k: k, x: cx - yaziGen(s2, h) / 2, y: y, h: h, s: s2, rot: 0, al: 'c', cx: cx, b: !!b }); };
    var W = 124, bas = 'TEMEL TOPRAKLAMASI DETAYLARI';
    Tc('SEMA_TBASLIK', W / 2, 0, 2.6, bas, true);
    // ok ucu
    var ok = function (x, y, dx, dy) { var l = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / l, uy = dy / l; E.push({ t: 'F', k: 'SEMA_ETIKET', p: [[x, y], [x - 1.6 * ux - 0.55 * uy, y - 1.6 * uy + 0.55 * ux], [x - 1.6 * ux + 0.55 * uy, y - 1.6 * uy - 0.55 * ux]] }); };
    // ölçü çizgisi (yatay / dikey) ve 60 yazısı
    var olcuY = function (x1, x2, y, s2) { L('SEMA_ETIKET', x1, y, x2, y); L('SEMA_ETIKET', x1, y - 1, x1, y + 1); L('SEMA_ETIKET', x2, y - 1, x2, y + 1); ok(x1, y, -1, 0); ok(x2, y, 1, 0); Tc('SEMA_ETIKET', (x1 + x2) / 2, y + 0.8, 1.1, s2); };
    var olcuD = function (x, y1, y2, s2) { L('SEMA_ETIKET', x, y1, x, y2); L('SEMA_ETIKET', x - 1, y1, x + 1, y1); L('SEMA_ETIKET', x - 1, y2, x + 1, y2); ok(x, y1, 0, -1); ok(x, y2, 0, 1); E.push({ t: 'T', k: 'SEMA_ETIKET', x: x - 0.8, y: (y1 + y2) / 2 - yaziGen(s2, 1.1) / 2, h: 1.1, s: s2, rot: 90 }); };
    // klemens planı: 60x60 mm plaka, 4 cıvata; "kanal" seçeneği üst kapakta şerit kanalını gösterir
    var plan = function (x, y, kanal) {
      var a = 16; B('SEMA_SEMBOL', x, y - a, a, a);
      [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]].forEach(function (q) { C('SEMA_SEMBOL', x + q[0] * a, y - a + q[1] * a, 2.2); });
      L('SEMA_SEMBOL', x + a / 2, y, x + a / 2, y - a); 
      if (kanal) { L('SEMA_TOPRAK', x, y - a / 2 + 1.6, x + a, y - a / 2 + 1.6); L('SEMA_TOPRAK', x, y - a / 2 - 1.6, x + a, y - a / 2 - 1.6); }
      olcuY(x, x + a, y + 2.6, '60'); olcuD(x - 2.6, y - a, y, '60');
    };
    // ek başlığı yan görünüşü: iki plaka arasında şerit, iki cıvata
    var yan = function (x, y, donati) {
      var a = 16; B('SEMA_SEMBOL', x, y - 2.2, a, 2.2); B('SEMA_SEMBOL', x, y - 5.4, a, 2.2);
      L('SEMA_TOPRAK', x - 3, y - 2.8, x + a + 3, y - 2.8); L('SEMA_TOPRAK', x - 3, y - 3.4, x + a + 3, y - 3.4);
      [0.27, 0.73].forEach(function (q) { var cx = x + q * a; B('SEMA_SEMBOL', cx - 0.7, y - 8, 1.4, 8.6); B('SEMA_SEMBOL', cx - 1.6, y + 0.6, 3.2, 1.2); B('SEMA_SEMBOL', cx - 1.6, y - 9.2, 3.2, 1.2); });
      if (donati) { C('SEMA_HAT', x + a / 2, y - 7.4, 1.4); }
    };
    var y0 = -9;
    T('SEMA_YAZI', 2, y0 + 2.2, 1.25, 'Şerit galvaniz için özel tip'); T('SEMA_YAZI', 2, y0 + 0.2, 1.25, 'çapraz bağlantı elemanı (istavroz klemensi)');
    T('SEMA_YAZI', 66, y0 + 2.2, 1.25, 'Şerit galvaniz için özel tip donatıya'); T('SEMA_YAZI', 66, y0 + 0.2, 1.25, 'bağlantı klemensi');
    var yp = y0 - 5;
    plan(6, yp, false); plan(30, yp, false); plan(70, yp, false); plan(94, yp, true);
    Tc('SEMA_YAZI', 38, yp - 19.5, 1.3, 'Üst kapak', true); Tc('SEMA_YAZI', 102, yp - 19.5, 1.3, 'Üst kapak', true);
    yan(6, yp - 24, false); yan(70, yp - 24, true);
    Tc('SEMA_YAZI', 14, yp - 37, 1.25, 'Özel tip ek başlığı'); Tc('SEMA_YAZI', 78, yp - 37, 1.25, 'Özel tip ek başlığı');
    // ---- demir donatılı temel topraklayıcı (eğik izdüşüm): iki temel kirişi köşede birleşir
    var ox = 14, oy = yp - 81, kx = 0.55, ky = 0.38;
    var P3 = function (x, y, z) { return [ox + x + kx * y, oy + z + ky * y]; };
    var L3 = function (k, a, b, d) { var p = P3(a[0], a[1], a[2]), q = P3(b[0], b[1], b[2]); L(k, p[0], p[1], q[0], q[1], d); };
    var kutu = function (x1, y1, x2, y2, h) {   // beton kiriş dış çizgileri (kesik)
      var c = [[x1, y1, 0], [x2, y1, 0], [x2, y2, 0], [x1, y2, 0]];
      for (var i = 0; i < 4; i++) { var a = c[i], b = c[(i + 1) % 4]; L3('SEMA_CERCEVE', a, b, true); L3('SEMA_CERCEVE', [a[0], a[1], h], [b[0], b[1], h], true); L3('SEMA_CERCEVE', a, [a[0], a[1], h], true); }
    };
    var Lx = 100, D = 12, H = 10, Ly = 62, e = 1.4;
    kutu(0, 0, Lx, D, H); kutu(0, D, D, Ly, H);
    // boyuna donatılar ve etriyeler
    [[e, e], [D - e, e], [e, H - e], [D - e, H - e]].forEach(function (q) {
      L3('SEMA_SEMBOL', [0, q[0], q[1]], [Lx, q[0], q[1]]);           // 1. kiriş (x yönü)
      L3('SEMA_SEMBOL', [q[0], 0, q[1]], [q[0], Ly, q[1]]);           // 2. kiriş (y yönü)
    });
    for (var ex = 4; ex < Lx; ex += 6.5) { L3('SEMA_SEMBOL', [ex, e, e], [ex, D - e, e]); L3('SEMA_SEMBOL', [ex, D - e, e], [ex, D - e, H - e]); L3('SEMA_SEMBOL', [ex, D - e, H - e], [ex, e, H - e]); L3('SEMA_SEMBOL', [ex, e, H - e], [ex, e, e]); }
    for (var ey = D + 4; ey < Ly; ey += 6.5) { L3('SEMA_SEMBOL', [e, ey, e], [D - e, ey, e]); L3('SEMA_SEMBOL', [D - e, ey, e], [D - e, ey, H - e]); L3('SEMA_SEMBOL', [D - e, ey, H - e], [e, ey, H - e]); L3('SEMA_SEMBOL', [e, ey, H - e], [e, ey, e]); }
    // 30x3,5 mm galvaniz şerit: alt donatı seviyesinde, kirişler boyunca; köşede çapraz bağlantı elemanı
    var zs = e + 0.9, ys = D / 2;
    L3('SEMA_TOPRAK', [ys - 0.6, ys, zs], [Lx + 8, ys, zs]); L3('SEMA_TOPRAK', [ys - 0.6, ys - 0.9, zs], [Lx + 8, ys - 0.9, zs]);
    L3('SEMA_TOPRAK', [ys, ys - 0.6, zs], [ys, Ly + 6, zs]); L3('SEMA_TOPRAK', [ys - 0.9, ys - 0.6, zs], [ys - 0.9, Ly + 6, zs]);
    var kl = function (x, y, z, w) { var p = P3(x, y, z); B('SEMA_TOPRAK', p[0] - w / 2, p[1] - w / 2, w, w); E.push({ t: 'F', k: 'SEMA_TOPRAK', p: [[p[0] - w / 2, p[1] - w / 2], [p[0] + w / 2, p[1] - w / 2], [p[0] + w / 2, p[1] + w / 2], [p[0] - w / 2, p[1] + w / 2]] }); return p; };
    var pk = kl(ys, ys, zs, 2.2);                                  // çapraz bağlantı elemanı (köşe)
    var b1 = kl(36, ys, zs, 1.6), b2 = kl(72, ys, zs, 1.6), b3 = kl(ys, 40, zs, 1.6);   // donatıya bağlantı klemensleri
    // bağlantı filizi: köşeden yukarı, beton dışına çıkar (PDB'ye)
    var fz = H + 24, f0 = P3(1.2, 1.2, zs), f1 = P3(1.2, 1.2, fz);
    L('SEMA_TOPRAK', f0[0], f0[1], f1[0], f1[1]); L('SEMA_TOPRAK', f0[0] + 0.8, f0[1], f1[0] + 0.8, f1[1]); L('SEMA_TOPRAK', f1[0], f1[1], f1[0] + 0.8, f1[1]);
    var lp = P3(1.2, 1.2, zs); L('SEMA_TOPRAK', lp[0], lp[1], pk[0], pk[1]);
    // açıklamalar (kılavuz çizgili)
    var not = function (px, py, tx, ty, s2) { L('SEMA_ETIKET', px, py, tx, ty); var w = yaziGen(s2, 1.3); L('SEMA_ETIKET', tx, ty, tx + (tx >= px ? w + 1 : -(w + 1)), ty); T('SEMA_YAZI', tx >= px ? tx + 0.5 : tx - w - 0.5, ty + 0.5, 1.3, s2); ok(px, py, px - tx, py - ty); };
    not(f1[0] + 0.4, f1[1] - 2, f1[0] + 7, f1[1] + 3, 'Bağlantı filizi (PDB\'ye)');
    not(pk[0], pk[1] - 0.8, pk[0] + 4, oy - 4.5, 'Çapraz bağlantı elemanı');
    var b4 = P3(Lx * 0.55, ys, zs); not(b1[0], b1[1], b1[0] + 14, b1[1] + 26, 'Bağlantı klemensi');
    var ps = P3(Lx + 6, ys, zs); not(ps[0], ps[1], ps[0] - 8, ps[1] + 14, '30x3,5 mm galvaniz şerit');
    Tc('SEMA_YAZI', W / 2, oy - 10, 1.6, 'Demir donatılı temel topraklayıcı', true);
    T('SEMA_YAZI', 2, oy - 14, 1.15, 'Şerit temel betonu içinde, alt donatı seviyesinde, her 2 m\'de bir donatıya klemensle bağlanır; köşe ve eklerde çapraz bağlantı elemanı kullanılır.');
    T('SEMA_YAZI', 2, oy - 16.2, 1.15, 'Bağlantı filizi beton dışına en az 1,5 m çıkarılır ve potansiyel dengeleme barasına (PDB) bağlanır (Elektrik Tesislerinde Topraklamalar Yönetmeliği, DIN 18014).');
    return E;
  }
  // v147: tablodan boru iç çapı (mm): kesit (mm²), borudaki NV iletken sayısı (1–4), sıva altı mı. Tabloda yoksa null.
  // Parantezli değerlerde (örn. "13,5(11)") ana değer alınır.
  function boruCap(kesit, n, sivaAlti) {
    var k = String(kesit).replace('.', ','), r = BORU_CAP.filter(function (q) { return q[0] === k; })[0]; if (!r || !(n >= 1 && n <= 4)) return null;
    var v = r[1][2 * (n - 1) + (sivaAlti === false ? 0 : 1)]; if (!v || v === '-') return null; return v.replace(/\(.*\)/, '');
  }
  function boruCapTablosu(E, x, y) {
    var L = function (k, x1, y1, x2, y2) { E.push({ t: 'L', k: k, x1: x1, y1: y1, x2: x2, y2: y2 }); };
    var C = function (xx, yy, r) { E.push({ t: 'C', k: 'SEMA_SEMBOL', x: xx, y: yy, r: r }); };
    var wK = 16, wC = 11.5, W = wK + 8 * wC, hSem = 16, h1 = 4.2, h2 = 4.4, h3 = 0, sh = 3.9;
    E.push({ t: 'T', k: 'SEMA_TBASLIK', x: x, y: y + 1.5, h: 2.4, s: 'NV İLETKENLERİ İÇİN GEREKLİ EN KÜÇÜK BORU İÇ ÇAPLARI', rot: 0 });
    var yy = y, xs = [x, x + wK]; for (var i = 1; i <= 8; i++) xs.push(x + wK + i * wC);
    L('SEMA_TABLO', x, yy, x + W, yy);
    // sembol satırı: borudaki iletken sayısı
    tabloHucre(E, 'SEMA_YAZI', x, x + wK, yy, hSem / 2, 'İletkenlerin', 1.2); tabloHucre(E, 'SEMA_YAZI', x, x + wK, yy - hSem / 4, hSem / 2, 'borudaki', 1.2); tabloHucre(E, 'SEMA_YAZI', x, x + wK, yy - hSem / 2, hSem / 2, 'durumu', 1.2);
    var ic = [[[0, 0]], [[-0.9, 0], [0.9, 0]], [[0, 0.9], [-0.9, -0.6], [0.9, -0.6]], [[-0.85, 0.85], [0.85, 0.85], [-0.85, -0.85], [0.85, -0.85]]];
    for (var n = 0; n < 4; n++) {
      var cx = (xs[1 + 2 * n] + xs[3 + 2 * n]) / 2, cy = yy - hSem / 2 + 1.2;
      C(cx, cy, 3); ic[n].forEach(function (q) { C(cx + q[0], cy + q[1], 0.6); });
      tabloHucre(E, 'SEMA_YAZI', xs[1 + 2 * n], xs[3 + 2 * n], yy - hSem + 4.2, 4, (n + 1) + ' NV', 1.4);
    }
    yy -= hSem; L('SEMA_TABLO', x, yy, x + W, yy);
    tabloHucre(E, 'SEMA_YAZI', x, x + wK, yy, h1 + h2 + h3, 'Kesit mm²', 1.3);
    tabloHucre(E, 'SEMA_TBASLIK', xs[1], xs[9], yy, h1, 'BORU İÇ ÇAPI (mm)', 1.35); L('SEMA_TABLO', xs[1], yy - h1, xs[9], yy - h1);
    yy -= h1;
    for (var j = 0; j < 8; j++) tabloHucre(E, 'SEMA_YAZI', xs[1 + j], xs[2 + j], yy, h2, j % 2 ? 'Sıva altı' : 'Sıva üstü', 1.1);
    yy -= h2;
    yy -= h3; L('SEMA_TABLO', x, yy, x + W, yy);
    BORU_CAP.forEach(function (r) {
      tabloHucre(E, 'SEMA_YAZI', x, x + wK, yy, sh, r[0], 1.35);
      r[1].forEach(function (d, j3) { tabloHucre(E, 'SEMA_YAZI', xs[1 + j3], xs[2 + j3], yy, sh, d, 1.3); });
      yy -= sh;
    });
    L('SEMA_TABLO', x, yy, x + W, yy);
    // dikey çizgiler: sembol satırında yalnızca NV grupları, altta tüm sütunlar
    L('SEMA_TABLO', x, y, x, yy); L('SEMA_TABLO', x + W, y, x + W, yy); L('SEMA_TABLO', xs[1], y, xs[1], yy);
    for (var g2 = 1; g2 < 4; g2++) { L('SEMA_TABLO', xs[1 + 2 * g2], y, xs[1 + 2 * g2], y - hSem); L('SEMA_TABLO', xs[1 + 2 * g2], y - hSem - h1, xs[1 + 2 * g2], yy); }
    for (var g3 = 0; g3 < 4; g3++) L('SEMA_TABLO', xs[2 + 2 * g3], y - hSem - h1, xs[2 + 2 * g3], yy);
    return { w: W, h: y - yy };
  }
  // ---------------------------------------------------------------- kullanıcının DXF'inden gelen çizimler (sembol listesi, tipik kompanzasyon pano detayı)
  function sembolVeri() { try { return typeof module !== 'undefined' ? require('./sembol_veri.js') : root.SEMBOL_VERI; } catch (e) { return null; } }
  function renkli(e, V, dz, i) {   // şablon varlığına örnek DXF'teki rengi ekle (c: kağıtta okunur ton, ci: AutoCAD renk indeksi)
    var k = dz && dz[i];
    if (k && V.pal && V.pal[k - 1]) { e.c = V.pal[k - 1][0]; e.ci = V.pal[k - 1][1]; }
    return e;
  }
  function dxfCizim(V, o, th) {   // sıkıştırılmış veri → çizim elemanları, o = ölçek; uzun yatay/dikey çizgiler tablo çizgisi sayılır
    var E = [], i;
    for (i = 0; i + 3 < V.L.length; i += 4) {
      var x1 = V.L[i] * o, y1 = V.L[i + 1] * o, x2 = V.L[i + 2] * o, y2 = V.L[i + 3] * o, uz = Math.abs(x2 - x1) + Math.abs(y2 - y1);
      var tablo = uz > 18 * o && (Math.abs(x2 - x1) < 0.01 || Math.abs(y2 - y1) < 0.01);
      E.push(renkli({ t: 'L', k: tablo ? 'SEMA_TABLO' : 'SEMA_SEMBOL', x1: x1, y1: y1, x2: x2, y2: y2 }, V, V.LC, i / 4));
    }
    for (i = 0; i + 2 < V.C.length; i += 3) E.push(renkli({ t: 'C', k: 'SEMA_SEMBOL', x: V.C[i] * o, y: V.C[i + 1] * o, r: V.C[i + 2] * o }, V, V.CC, i / 3));
    V.F.forEach(function (f, fi) { var p = []; for (var j = 0; j + 1 < f.length; j += 2) p.push([f[j] * o, f[j + 1] * o]); E.push(renkli({ t: 'F', k: 'SEMA_SEMBOL', p: p }, V, V.FC, fi)); });
    V.T.forEach(function (t, ti) {
      var h = t[2] * o * (th || 1), s2 = String(t[3]), w = yaziGen(s2, h), e = { t: 'T', k: t[6] ? 'SEMA_TBASLIK' : 'SEMA_YAZI', x: t[0] * o, y: t[1] * o, h: h, s: s2, rot: t[4] || 0 };
      if (t[5] != null) { e.al = 'c'; e.cx = t[5] * o; e.x = e.cx - w / 2; } else if (t[7]) e.x -= w;
      E.push(renkli(e, V, V.TC, ti));
    });
    return E;
  }
  function sembolListesiDxf(E) { var V = sembolVeri(); if (!V || !V.liste) return false; dxfCizim(V.liste, 1, 0.9).forEach(function (e) { E.push(e); }); return true; }
  // tipik kompanzasyon pano detayı + projenin kompanzasyon bilgileri
  function kompPanoDxf(E, R) {
    var V = sembolVeri(), K = R.komp; if (!V || !V.komp || !K || !K.gerekli) return false;
    var o = 2, D = dxfCizim(V.komp, o);
    D.forEach(function (e) { if (e.t === 'T' && /^0-\d+\/5A$/.test(e.s) && K.ctPrimer) { e.s = '0-' + K.ctPrimer + '/5A'; } });
    D.forEach(function (e) { E.push(e); });
    var b = sinir(D), v2 = function (n, d) { return Number(n).toFixed(d).replace('.', ','); }, yy = b.y1 - 6, x0 = b.x1;
    var sat = ['Kompanzasyon gücü Qk = ' + v2(K.Qk, 1) + ' kVAr (gerekli Qc = ' + v2(K.Qc, 2) + ' kVAr), ' + K.kademe + ' kademeli reaktif güç rölesi',
      'Kondansatör kademeleri: ' + K.kademeler.map(function (q) { return v2(q, 1); }).join(' + ') + ' kVAr',
      'Akım trafosu ' + K.ctPrimer + '/5 A  ·  c/k = ' + v2(K.ck, 3) + '  ·  cos φ ' + v2(K.cos1, 2) + ' → ' + v2(K.cos2, 2),
      'Pano detayı tipiktir; kademe sayısı ve kondansatör güçleri yukarıdaki değerlere göre düzenlenir.'];
    E.push({ t: 'T', k: 'SEMA_TBASLIK', x: x0, y: yy, h: 1.9, s: 'KOMPANZASYON PANOSU', rot: 0 }); yy -= 3.6;
    sat.forEach(function (s2, i) { E.push({ t: 'T', k: i === sat.length - 1 ? 'SEMA_ETIKET' : 'SEMA_YAZI', x: x0, y: yy, h: 1.5, s: s2, rot: 0 }); yy -= 2.9; });
    return true;
  }
  // ---------------------------------------------------------------- AG BAĞLANTI HATTI TESİS PROJESİ (A4 dikey, örnek SEDAŞ sayfası düzeni)
  // Şablon (çerçeve, tablolar, sabit yazılar, kanal detayı, kuzey oku) kullanıcının DXF'inden; değerler ve vaziyet planı projeden.
  function agbCiz(P, R, M) {
    var V = sembolVeri(), G = (R && R.agb) || {}, A = P.agb || {}, E = [];
    if (!V || !V.agb) return E;
    M = M || {};
    var X0 = 6.86, Y0 = 5.82;   // örnek DXF'teki sayfa köşesi (şablon koordinatları bu noktaya göre)
    // şablondan yalnızca çizgiler, kanal detayı yazıları ve kuzey oku harfi alınır; tablo yazıları hücrelere ortalanarak yeniden yazılır
    dxfCizim(V.agb, 1).forEach(function (e) { if (e.t !== 'T' || (e.x < 62 - X0 && e.y < 81 - Y0 && e.y > 46 - Y0) || e.s === 'K') E.push(e); });
    var v2 = function (n, d) { return n == null || !isFinite(n) ? '-' : Number(n).toFixed(d).replace('.', ','); };
    // hücre yazısı: (x1..x2, yAlt..yUst) kutusunda dikey ortalı; sığmazsa iki satıra böler, yine sığmazsa küçültür
    var hucre = function (x1, x2, yUst, yAlt, s2, o) {
      if (s2 == null || String(s2).trim() === '') return;
      o = o || {}; s2 = String(s2).trim();
      var h = o.h || 2.12, pad = o.pad == null ? 1.1 : o.pad, w = x2 - x1 - 2 * pad, yuk = yUst - yAlt, k = o.k || 'SEMA_YAZI', sat = [s2];
      if (yaziGen(s2, h) > w && s2.indexOf(' ') > 0 && yuk >= h * 2.5) {
        var kel = s2.split(' '), en = null;
        for (var i = 1; i < kel.length; i++) {   // en dengeli bölme; ikinci satır birinciden uzunsa hafif ceza (üst satır dolu dursun)
          var a = kel.slice(0, i).join(' '), b = kel.slice(i).join(' '), wa = yaziGen(a, h), wb = yaziGen(b, h), m = Math.max(wa, wb) + (wb > wa ? 0.6 * (wb - wa) : 0);
          if (!en || m < en.m) en = { m: m, l: [a, b] };
        }
        sat = en.l;
      }
      var gen2 = Math.max.apply(null, sat.map(function (q) { return yaziGen(q, h); }));
      if (gen2 > w) h = h * w / gen2;
      if (sat.length > 1 && yaziGen(s2, o.h || 2.12) * 0.86 <= w) { sat = [s2]; h = Math.min(o.h || 2.12, (o.h || 2.12) * w / yaziGen(s2, o.h || 2.12)); }   // biraz küçültmek yetiyorsa tek satır
      var ara = h * 1.3, ym = (yUst + yAlt) / 2, y0 = ym + (sat.length - 1) * ara / 2 - h * 0.36;
      sat.forEach(function (q, j) {
        var e = { t: 'T', k: k, y: y0 - j * ara - Y0, h: h, s: q, rot: 0, b: !!o.b };
        if (o.al === 'c') { var cx = (x1 + x2) / 2 - X0; e.al = 'c'; e.cx = cx; e.x = cx - yaziGen(q, h) / 2; } else e.x = x1 + pad - X0;
        E.push(e);
      });
    };
    // başlık
    hucre(14.93, 205.85, 285.46, 276.28, 'AG BAĞLANTI HATTI TESİS PROJESİ', { h: 4.3, al: 'c', k: 'SEMA_TBASLIK', b: true });
    // sol tablo: 9 satır
    var solY = [265.68, 258.49, 251.3, 244.11, 236.92, 229.73, 222.54, 215.35, 208.15, 200.96];
    [['Yapı Sahibi', P.musteri], ['Kullanım Amacı', A.kullanim || 'Konut'], ['Kofre', A.kofre], ['Onaylı İç Tesisat Proje No', A.icProjeNo], ['Enerji Müsaadesi No', A.enerjiNo],
      ['Tesisat No', A.tesisatNo], ['Kurulu Güç', G.kurulu ? Math.round(G.kurulu) + ' W' : ''], ['Talep Güç', G.talep ? Math.round(G.talep) + ' W' : ''], ['Bağlantı Noktası', A.baglantiNoktasi]]
      .forEach(function (r, i) { hucre(14.93, 43.68, solY[i], solY[i + 1], r[0]); hucre(43.68, 75.32, solY[i], solY[i + 1], r[1]); });
    // sağ tablo: başlık + 5 satır (etiket 81,36..118; değer 118..140,1)
    var sagY = [258.86, 251.67, 244.48, 237.29, 230.1, 222.91, 215.72];
    var mt = function (n) { return n || n === 0 ? String(n).replace('.', ',') + ' mt.' : ''; };
    hucre(81.36, 140.1, sagY[0], sagY[1], 'Tesis Edilen Bağlantı Hattına Ait Bilgiler', { al: 'c' });
    [['Parsel Dışı Mesafe', !bos2(A.parselDisi) ? mt(G.disi) : ''], ['Parsel İçi Mesafe', !bos2(A.parselIci) ? mt(G.ici) : ''], ['Bağlantı Hattı Tipi (Yeraltı/Havai)', G.tip],
      ['Bağlantı Kablosu Kesiti', G.kesitYazi ? G.kesitYazi.replace('.', ',') + ' mm²' : ''], ['Bağlantı Hattı Uzunluğu', G.L ? mt(G.L) : '']]
      .forEach(function (r, i) { hucre(81.36, 118.5, sagY[i + 1], sagY[i + 2], r[0]); hucre(118.5, 140.1, sagY[i + 1], sagY[i + 2], r[1]); });
    // proje sorumlusu kutusu
    hucre(144.1, 205.52, 258.86, 251.67, 'Proje Sorumlusu: ' + (M.ad || ''));
    hucre(144.1, 205.52, 251.67, 246.52, 'Oda Sicil No: ' + (M.sicil || ''), { h: 1.95 });
    hucre(144.1, 205.52, 246.52, 241.37, 'SEDAŞ No: ' + (M.sedasNo || ''), { h: 1.95 });
    // hesap satırları: sütunlar 14,93 | 49,97 | 111,44 | 152,62 | 205,85
    var hk = [14.93, 49.97, 111.44, 152.62, 205.85];
    hucre(hk[0], hk[1], 196.89, 189.7, 'Gerilim Düşümü % :'); hucre(hk[1], hk[2], 196.89, 189.7, String(G.c || 0.0124).replace('.', ',') + ' x P x L / S', { al: 'c' });
    hucre(hk[0], hk[1], 189.7, 182.51, 'Akım Taşıma Kapasitesi :'); hucre(hk[1], hk[2], 189.7, 182.51, 'P / (√3 x U x cosφ)', { al: 'c' });
    if (G.du != null && !G.gucYok) {
      hucre(hk[2], hk[3], 196.89, 189.7, v2(G.du, 3) + (G.duOk ? '  <  ' : '  >  ') + v2(G.duSinir, 1), { al: 'c' });
      hucre(hk[3], hk[4], 196.89, 189.7, G.duOk ? 'UYGUNDUR' : 'UYGUN DEĞİL', { al: 'c', k: G.duOk ? 'SEMA_YAZI' : 'SEMA_KORUMA' });
    }
    if (G.talep) {
      hucre(hk[2], hk[3], 189.7, 182.51, v2(G.I, 2) + ' A' + (G.IOk ? '  <  ' : '  >  ') + (G.Iz ? G.Iz + ' A' : '-'), { al: 'c' });
      hucre(hk[3], hk[4], 189.7, 182.51, G.IOk ? 'UYGUNDUR' : 'UYGUN DEĞİL', { al: 'c', k: G.IOk ? 'SEMA_YAZI' : 'SEMA_KORUMA' });
    }
    // kısa devre kesme kapasitesi satırı (182,51..177,26)
    var kaY = String(G.kA || '').replace(/\s*kA/i, ' kA'), kdo = { h: 1.85 };
    var kcz = function (x1, y1, x2, y2) { E.push({ t: 'L', k: 'SEMA_TABLO', x1: x1 - X0, y1: y1 - Y0, x2: x2 - X0, y2: y2 - Y0 }); };
    [14.93, hk[1], hk[2], hk[3], 205.85].forEach(function (xx) { kcz(xx, 182.51, xx, 177.26); });
    hucre(hk[0], hk[1], 182.51, 177.26, 'Kısa Devre Kesme Kapasitesi :', kdo); hucre(hk[1], hk[2], 182.51, 177.26, 'Ik3 = c x Un / (√3 x Zk)   (TS EN 60909-0)', { h: 1.85, al: 'c' });
    if (G.ikKofre != null) {
      hucre(hk[2], hk[3], 182.51, 177.26, 'Ik3 = ' + v2(G.ikKofre, 2) + ' kA' + (G.kAOk ? '  <  ' : '  >  ') + kaY, { h: 1.85, al: 'c' });
      hucre(hk[3], hk[4], 182.51, 177.26, G.kAOk ? 'UYGUNDUR' : 'UYGUN DEĞİL', { h: 1.85, al: 'c', k: G.kAOk ? 'SEMA_YAZI' : 'SEMA_KORUMA' });
    } else if (kaY) hucre(hk[2], hk[3], 182.51, 177.26, 'Kofre kesme kapasitesi: ' + kaY, { h: 1.85, al: 'c' });
    if (G.yolGecis) E.push({ t: 'T', k: 'SEMA_ETIKET', x: 15 - X0, y: 82.5 - Y0, h: 1.5, s: 'Taşıt yolu geçişinde boru üst kenarı yol yüzeyinden en az 1 m (EKAT Yön. md. 58)', rot: 0 });
    hucre(14.93, 205.85, 177.26, 170.07, 'Vaziyet Planı', { al: 'c' });
    // koordinat satırı (14,93 | 66,85 | 114,2 | 131,24) ve alt yazılar
    hucre(14.93, 66.85, 45.9, 40.22, 'X: ' + (A.x || ''), { h: 2.8 }); hucre(66.85, 114.2, 45.9, 40.22, 'Y: ' + (A.y || ''), { h: 2.8 });
    hucre(114.2, 131.24, 45.9, 40.22, (A.noktaTuru || 'DİREK').toLocaleUpperCase('tr'), { h: 2.8, al: 'c' });
    hucre(14.75, 205.66, 37.06, 29.87, 'Projeniz Elektrik İç Tesisleri Yönetmeliğine uygun bulunmuş ve onaylanmıştır.', { h: 2.6 });
    hucre(14.75, 205.66, 29.87, 24.5, 'SEDAŞ ONAYI :', { h: 2.6 });
    vazCiz(E, P, A, G, [60 - X0, 50 - Y0, 203 - X0, 166 - Y0], [15.5 - X0, 46.5 - Y0, 205 - X0, 169.5 - Y0], [[18 - X0, 136 - Y0, 38 - X0, 170 - Y0], [14 - X0, 45 - Y0, 58 - X0, 81 - Y0]], {});
    return E;
  }
  // vaziyet planı: kullanıcının çizimi cz alanına sığdırılır; yazılar 'alan' içinde, 'yasak' kutularına girmeden yerleştirilir
  function vazCiz(E, P, A, G, cz, alan, yasak, o) {
    // vaziyet planı: kullanıcının çizimi alana sığdırılır (kuzey oku ve kanal detayı solda kalır)
    var Z = A.vaz || {}, pts = []; o = o || {};
    var top = function (l) { (l || []).forEach(function (q) { if (q && q.length === 2) pts.push(q); }); };
    top(Z.parsel); (Z.bina || []).forEach(top); (Z.yollar || []).forEach(top); (Z.acik || []).forEach(function (a2) { top(a2.p); }); (Z.sokaklar || []).forEach(function (q) { top([q.p1, q.p2]); });
    if (Z.direk) pts.push(Z.direk); if (Z.kofre) pts.push(Z.kofre); top(Z.kablo);
    if (pts.length >= 2) {
      var bx1 = Infinity, by1 = Infinity, bx2 = -Infinity, by2 = -Infinity;
      pts.forEach(function (q) { bx1 = Math.min(bx1, q[0]); bx2 = Math.max(bx2, q[0]); by1 = Math.min(by1, q[1]); by2 = Math.max(by2, q[1]); });
      var ax1 = cz[0], ay1 = cz[1], ax2 = cz[2], ay2 = cz[3];
      var sc = Math.min((ax2 - ax1) / Math.max(1, bx2 - bx1), (ay2 - ay1) / Math.max(1, by2 - by1));
      var ox = ax1 + ((ax2 - ax1) - (bx2 - bx1) * sc) / 2, oy = ay2 - ((ay2 - ay1) - (by2 - by1) * sc) / 2;
      var tx = function (q) { return [ox + (q[0] - bx1) * sc, oy - (q[1] - by1) * sc]; };
      var cizgi = function (l, k, kapali) { var t2 = l.map(tx); for (var i = 0; i + 1 < t2.length; i++) E.push({ t: 'L', k: k, x1: t2[i][0], y1: t2[i][1], x2: t2[i + 1][0], y2: t2[i + 1][1] }); if (kapali && t2.length > 2) E.push({ t: 'L', k: k, x1: t2[t2.length - 1][0], y1: t2[t2.length - 1][1], x2: t2[0][0], y2: t2[0][1] }); };
      var vazBas = E.length;
      (Z.yollar || []).forEach(function (l) { if (l && l.length > 1) cizgi(l, 'AG_YOL'); });
      if (Z.parsel && Z.parsel.length > 2) cizgi(Z.parsel, 'SEMA_HAT', true);
      (Z.acik || []).forEach(function (a2) { if (a2 && a2.p && a2.p.length > 1) cizgi(a2.p, 'SEMA_HAT'); });
      (Z.bina || []).forEach(function (l) { if (l && l.length > 2) cizgi(l, 'SEMA_HAT', true); });
      (Z.sokaklar || []).forEach(function (q) {
        if (!q.ad || !q.p1 || !q.p2) return;
        var a = tx(q.p1), b2 = tx(q.p2), ang = Math.atan2(b2[1] - a[1], b2[0] - a[0]) * 180 / Math.PI;
        if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
        var h = o.sokakH || 5.0, w = yaziGen(q.ad, h), cx = (a[0] + b2[0]) / 2, cy = (a[1] + b2[1]) / 2, rr = ang * Math.PI / 180;
        E.push({ t: 'T', k: 'AG_YOL', x: cx - Math.cos(rr) * w / 2 + Math.sin(rr) * h / 2, y: cy - Math.sin(rr) * w / 2 - Math.cos(rr) * h / 2, h: h, s: q.ad, rot: ang });
      });
      // ada / parsel yazısı
      if (!o.adaYok && (P.ada || P.parsel) && Z.parsel && Z.parsel.length > 2) {
        // varsayılan yer: parselin en alt köşesinin hemen üstü (örnek projelerdeki gibi parselin alt-sol köşesinde)
        var pp = Z.adaYazi ? tx(Z.adaYazi) : (function () {
          var t3 = Z.parsel.map(tx), alt = t3.reduce(function (m, q) { return q[1] < m[1] ? q : m; }, t3[0]), mx = 0, my = 0;
          t3.forEach(function (q) { mx += q[0]; my += q[1]; }); mx /= t3.length; my /= t3.length;
          return [alt[0] + (mx - alt[0]) * 0.3 - 4, alt[1] + (my - alt[1]) * 0.3 + 2];   // en alt köşeden parselin içine doğru
        })();
        E.push({ t: 'T', k: 'AG_PARSEL', x: pp[0], y: pp[1], h: 2.66, s: (P.ada || '-') + ' ADA', rot: 0 });
        E.push({ t: 'T', k: 'AG_PARSEL', x: pp[0], y: pp[1] - 3.9, h: 2.66, s: (P.parsel || '-') + ' PARSEL', rot: 0 });
      }
      // kablo: direkten kofreye (ara noktalarla)
      if (Z.direk && Z.kofre) {
        var yol = [Z.direk].concat(Z.kablo || [], [Z.kofre]), ty = yol.map(tx);
        var kb0 = E.length; cizgi(yol, 'AG_KABLO'); for (var kq = kb0; kq < E.length; kq++) E[kq].lw = 0.6;   // bağlantı hattı kalın
        var dk = ty[0], kf = ty[ty.length - 1], kx = kf[0], ky = kf[1];
        E.push({ t: 'C', k: 'AG_KABLO', x: dk[0], y: dk[1], r: 1.6 }); E.push({ t: 'C', k: 'AG_KABLO', x: dk[0], y: dk[1], r: 1.1 });
        (Z.direkler || []).forEach(function (q) { var tq = tx(q); E.push({ t: 'C', k: 'AG_KABLO', x: tq[0], y: tq[1], r: 1.0 }); E.push({ t: 'C', k: 'AG_KABLO', x: tq[0], y: tq[1], r: 0.5 }); });
        // kofre (YKR) sembolü + topraklama
        E.push({ t: 'F', k: 'AG_KABLO', p: [[kx - 4, ky + 1.2], [kx, ky], [kx - 4, ky - 1.2]] }); E.push({ t: 'F', k: 'AG_KABLO', p: [[kx + 4, ky + 1.2], [kx, ky], [kx + 4, ky - 1.2]] });
        E.push({ t: 'R', k: 'AG_KABLO', x: kx - 4, y: ky - 1.2, w: 8, h: 2.4 });
        E.push({ t: 'L', k: 'AG_KOFRE', x1: kx, y1: ky - 1.2, x2: kx, y2: ky - 4.4 });
        [[1.7, 4.4], [1.1, 5.15], [0.5, 5.9]].forEach(function (q) { E.push({ t: 'L', k: 'AG_KOFRE', x1: kx - q[0], y1: ky - q[1], x2: kx + q[0], y2: ky - q[1] }); });

        // ---- yazı yerleşimi: adaylar arasından çizgilere ve diğer yazılara en az çakışanı seçilir
        var segs = [], kutular = [[kx - 4.3, ky - 6.2, kx + 4.3, ky + 1.5], [dk[0] - 1.9, dk[1] - 1.9, dk[0] + 1.9, dk[1] + 1.9]], noktalar = [];
        E.slice(vazBas).forEach(function (e) {
          if (e.t === 'L') segs.push([e.x1, e.y1, e.x2, e.y2]);
          else if (e.t === 'T') {
            var w3 = yaziGen(e.s, e.h);
            if (!e.rot) kutular.push([e.x, e.y - e.h * 0.25, e.x + w3, e.y + e.h * 1.0]);
            else { var r3 = e.rot * Math.PI / 180, c3 = Math.cos(r3), s3 = Math.sin(r3); for (var d3 = 0; d3 <= w3; d3 += 1) noktalar.push([e.x + c3 * d3 - s3 * e.h * 0.4, e.y + s3 * d3 + c3 * e.h * 0.4, e.h * 0.6]); }
          }
        });
        var kesis = function (a, b, c, d) {   // iki doğru parçası kesişiyor mu
          var o = function (p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); };
          var d1 = o(c, d, a), d2 = o(c, d, b), d4 = o(a, b, c), d5 = o(a, b, d);
          return ((d1 > 0) !== (d2 > 0)) && ((d4 > 0) !== (d5 > 0));
        };
        var segKutu = function (g, r) {
          var ic = function (x, y) { return x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]; };
          if (ic(g[0], g[1]) || ic(g[2], g[3])) return true;
          var a = [g[0], g[1]], b = [g[2], g[3]], k4 = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
          for (var i = 0; i < 4; i++) if (kesis(a, b, k4[i], k4[(i + 1) % 4])) return true;
          return false;
        };
        var ortusme = function (a, b) { var w4 = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h4 = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return w4 > 0 && h4 > 0 ? w4 * h4 : 0; };
        var puan = function (r, sira) {
          var p2 = sira * 0.05, m = [r[0] - 0.5, r[1] - 0.5, r[2] + 0.5, r[3] + 0.5];
          if (r[0] < alan[0] || r[2] > alan[2] || r[1] < alan[1] || r[3] > alan[3]) p2 += 100;
          yasak.forEach(function (y) { if (ortusme(m, y) > 0) p2 += 100; });
          segs.forEach(function (g) { if (segKutu(g, m)) p2 += 6; });
          kutular.forEach(function (k) { p2 += ortusme(m, k) * 3; });
          noktalar.forEach(function (n) { if (n[0] > m[0] - n[2] && n[0] < m[2] + n[2] && n[1] > m[1] - n[2] && n[1] < m[3] + n[2]) p2 += 1.5; });
          return p2;
        };
        // satırlar: [[yazı, h, katman]]; kutu sol-alt köşesi (x0, y0) ile yerleştirilir
        var blok = function (satir) { var w5 = 0, h5 = 0; satir.forEach(function (q, j) { w5 = Math.max(w5, yaziGen(q[0], q[1])); h5 += q[1] * (j ? 1.35 : 1); }); return { w: w5, h: h5 + 0.6 }; };
        var yerlestir = function (satir, adaylar, sagaYasla) {   // adaylar: blok merkezleri [cx, cy]
          var bb = blok(satir), en2 = null;
          adaylar.forEach(function (c, i) { var r = [c[0] - bb.w / 2, c[1] - bb.h / 2, c[0] + bb.w / 2, c[1] + bb.h / 2], p3 = puan(r, i) + (c[2] || 0); if (!en2 || p3 < en2.p) en2 = { p: p3, r: r }; });
          var r = en2.r, y5 = r[3];
          satir.forEach(function (q, j) {
            y5 -= q[1] * (j ? 1.35 : 1);
            var w6 = yaziGen(q[0], q[1]);
            E.push({ t: 'T', k: q[2], x: sagaYasla ? r[2] - w6 : r[0], y: y5 + 0.3, h: q[1], s: q[0], rot: 0 });
          });
          kutular.push(r);
          return r;
        };
        // 1) kofre: sigorta / YKR / kaçak akım
        var ky1 = (o.kofreSatir || [G.sigorta ? '3x' + G.sigorta + ' A' + (G.kA ? ' · ' + String(G.kA).replace(/\s*kA/i, ' kA') : '') : '', G.ykr ? '4x' + G.ykr + ' A YKR' : '', G.ykr ? (G.ykrMa || 300) + ' mA' : '']).filter(Boolean).map(function (q) { return [q, 1.95, 'AG_KOFRE']; });
        if (ky1.length) {
          var bk = blok(ky1), ad1 = [];
          [[1, 0], [-1, 0], [1, -0.6], [-1, -0.6], [1, 0.6], [-1, 0.6], [0, -1], [0, 1]].forEach(function (d) {
            ad1.push([kx + d[0] * (4.8 + bk.w / 2), ky + d[1] * (6.6 + bk.h / 2) + (d[1] ? 0 : -1.2)]);
          });
          var rk = yerlestir(ky1, ad1, false);
          // sağa yaslı görünüm: kofrenin solundaysa yazıları sağa yasla
          if ((rk[0] + rk[2]) / 2 < kx) { var n3 = ky1.length; E.splice(E.length - n3, n3); var y7 = rk[3]; ky1.forEach(function (q, j) { y7 -= q[1] * (j ? 1.35 : 1); E.push({ t: 'T', k: q[2], x: rk[2] - yaziGen(q[0], q[1]), y: y7 + 0.3, h: q[1], s: q[0], rot: 0 }); }); }
        }
        // 2) bağlantı noktası (TR) yazısı: direğin çevresinde 8 yön
        if (A.baglantiNoktasi) {
          var bt = blok([[A.baglantiNoktasi, 3]]), od = function (dx, dy) { return [dk[0] + dx * (2.4 + bt.w / 2), dk[1] + dy * (2.4 + bt.h / 2)]; };
          var adT = Z.direkYazi ? [tx(Z.direkYazi)] : [od(0, 1), od(0, -1), od(1, 0), od(-1, 0), od(0.8, 0.8), od(-0.8, 0.8), od(0.8, -0.8), od(-0.8, -0.8)]
            .concat([od(0, 1.9), od(0, -1.9), od(1.6, 0), od(-1.6, 0)].map(function (c) { c[2] = 2; return c; }));
          yerlestir([[A.baglantiNoktasi, 3, 'AG_KABLO']], adT);
        }
        // 3) kablo yazısı: her kablo parçasında üç nokta, iki yanda iki uzaklık
        var et1 = (G.kesitYazi ? G.kesitYazi.replace('.', ',') + ' mm² ' : '') + G.kablo, et2 = '-' + (G.L ? String(G.L).replace('.', ',') : '') + ' m';
        var sk = [[et1, 2.8, 'AG_KABLO'], [et2, 2.8, 'AG_KABLO']], bkb = blok(sk), adK = [];
        if (Z.kabloYazi) adK.push(tx(Z.kabloYazi));
        else {
          var parca = []; for (var i = 0; i + 1 < ty.length; i++) parca.push([ty[i], ty[i + 1], Math.hypot(ty[i + 1][0] - ty[i][0], ty[i + 1][1] - ty[i][1])]);
          parca.sort(function (a, b) { return b[2] - a[2]; });
          parca.forEach(function (pc) {
            var ux = (pc[1][0] - pc[0][0]) / (pc[2] || 1), uy = (pc[1][1] - pc[0][1]) / (pc[2] || 1), nx = -uy, ny = ux;
            [0.5, 0.35, 0.65, 0.2, 0.8].forEach(function (t, ti) {
              var px = pc[0][0] + (pc[1][0] - pc[0][0]) * t, py = pc[0][1] + (pc[1][1] - pc[0][1]) * t;
              [1, -1].forEach(function (sg) { [0.7, 1, 1.25].forEach(function (k5, ki) {
                var dd = Math.abs(nx) * bkb.w / 2 + Math.abs(ny) * bkb.h / 2 + 0.9 * k5;   // yazı kutusu kabloya değmeden, hemen yanında
                adK.push([px + sg * nx * dd, py + sg * ny * dd, ki * 1.5 + Math.ceil(ti / 2) * 0.8 + (pc === parca[0] ? 0 : 1)]);   // kabloya yakın ve ortada olan tercih edilir
              }); });
            });
          });
        }
        yerlestir(sk, adK);
      }
    } else {
      E.push({ t: 'T', k: 'SEMA_ETIKET', x: (cz[0] + cz[2]) / 2 - yaziGen('Vaziyet planı çizilmedi', 2.4) / 2, y: (cz[1] + cz[3]) / 2, h: 2.4, s: 'Vaziyet planı çizilmedi', rot: 0 });
    }
  }
  // ---- şantiye projesi: tek sayfa (1223 x 296 mm); sabit kısımlar şablondan, vaziyet / hesap / tablo / kolon şeması / antet değerleri hesaptan
  function sntCiz(P, R, M) {
    var V = sembolVeri(), E = [], T = (R && R.snt) || {}, A = P.agb || {}, Sn = P.snt || {};
    if (!V || !V.santiye) return E;
    M = M || {};
    var inB = function (x, y) { return x >= 425.5 && x <= 600 && y >= 145 && y <= 292; };   // şablondaki sabit topraklama bloğu (yerine hesaplanan blok çizilir)
    // gece 2027-01-01: şablonda çizginin üstüne binen yazılar: [x, y, dik mi] (x: sol uç; dik yazıda taban çizgisi, y: orta)
    var SYER = { 'İkaz Bandı': [503.1, 56.9], 'NYY Kablo': [502.8, 27], '28 CM': [363.1, 225.6, 1], '110 CM': [424, 230.4, 1], '25 CM': [418.8, 185] };
    dxfCizim(V.santiye, 1, 0.86).forEach(function (e) {
      var yr = e.t === 'T' && SYER[e.s]; if (yr) { delete e.al; delete e.cx; e.x = yr[0]; e.y = yr[2] ? yr[1] - yaziGen(e.s, e.h) / 2 : yr[1]; if (yr[2]) e.rot = 90; }
      if (e.t === 'T' ? inB(e.x, e.y) : e.t === 'L' ? inB(e.x1, e.y1) && inB(e.x2, e.y2) : e.t === 'F' ? e.p.every(function (q) { return inB(q[0], q[1]); }) : e.t === 'C' && inB(e.x, e.y)) return;
      if (e.t === 'T' && e.s === 'W') e.s = 'Ω'; if (e.t === 'T' && e.x > 430 && e.x < 700 && e.y < 92) { var w0 = yaziGen(e.s, e.h); e.h *= 0.84; if (e.al === 'c') e.x = e.cx - yaziGen(e.s, e.h) / 2; else if (e.x + w0 > 696) e.x = Math.min(e.x, 696 - yaziGen(e.s, e.h)); } E.push(e); });
    var v2 = function (n, d) { return n == null || !isFinite(n) ? '-' : Number(n).toFixed(d).replace('.', ','); };
    var kw = function (w) { return v2(w / 1000, w % 100 ? 2 : 1); };
    var Y = function (x, y, h, s2, o) {   // yazı: o.c ortalı (x = merkez), o.r sağa yaslı, o.w en çok genişlik (sığmazsa küçülür)
      if (s2 == null || String(s2).trim() === '') return 0;
      o = o || {}; s2 = String(s2);
      var w = yaziGen(s2, h); if (o.w && w > o.w) { h = h * o.w / w; w = o.w; }
      var e = { t: 'T', k: o.k || 'SEMA_YAZI', x: o.c ? x - w / 2 : (o.r ? x - w : x), y: y, h: h, s: s2, rot: 0, b: !!o.b };
      if (o.c) { e.al = 'c'; e.cx = x; }
      E.push(e); return w;
    };
    var L = function (x1, y1, x2, y2, k, lw) { var e = { t: 'L', k: k || 'SEMA_TABLO', x1: x1, y1: y1, x2: x2, y2: y2 }; if (lw) e.lw = lw; E.push(e); };
    var B = function (x1, y1, x2, y2, k) { L(x1, y1, x2, y1, k); L(x2, y1, x2, y2, k); L(x2, y2, x1, y2, k); L(x1, y2, x1, y1, k); };
    var sar = function (s2, h, w) { var o = [], sat = ''; String(s2).split(' ').forEach(function (kel) { var d = (sat + ' ' + kel).trim(); if (sat && yaziGen(d, h) > w) { o.push(sat); sat = kel; } else sat = d; }); if (sat) o.push(sat); return o; };
    var TR = function (s2) { return String(s2 || '').toLocaleUpperCase('tr'); };

    // ---------- 1) vaziyet bölgesi (x 0..323)
    var bas = [TR(P.musteri), P.mahalle ? TR(P.mahalle) + (/MAH/i.test(P.mahalle) ? '' : ' MAHALLESİ') : '', TR(Sn.sokak),
      ((Sn.kapiNo ? 'NO:' + Sn.kapiNo + '   ' : '') + TR(P.ilce) + (P.ilce && P.il ? ' / ' : '') + TR(P.il)).trim(), (P.ada || P.parsel) ? (P.ada || '-') + ' ADA ' + (P.parsel || '-') + ' PARSEL' : ''].filter(Boolean);
    bas.forEach(function (q, i) { Y(8, 283 - i * 7.6, 5.4, q, { k: 'AG_PARSEL', w: 262 }); });
    // kuzey oku
    (function (cx, cy) {
      var u = 13, k2 = 2.6;
      [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(function (d) {
        var ux = d[0] * u, uy = d[1] * u, nx = -d[1] * k2, ny = d[0] * k2;
        E.push({ t: 'F', k: 'AG_KABLO', p: [[cx, cy], [cx + ux, cy + uy], [cx + nx + d[0] * k2, cy + ny + d[1] * k2]] });
        L(cx, cy, cx + ux, cy + uy, 'AG_KABLO'); L(cx + ux, cy + uy, cx - nx + d[0] * k2, cy - ny + d[1] * k2, 'AG_KABLO'); L(cx + ux, cy + uy, cx + nx + d[0] * k2, cy + ny + d[1] * k2, 'AG_KABLO');
      });
      Y(cx, cy + u + 1.5, 6, 'K', { c: 1, k: 'AG_KABLO' });
    })(298, 262);
    // not kutusu
    Y(7, 89, 3.6, 'NOT:', { k: 'AG_KOFRE' }); B(6, 24, 70, 86, 'SEMA_KORUMA');
    sar(Sn.not || 'Sayaç panosu parsel sınırları içerisinde kaide üzerine monte edilecek ve topraklaması yapılacaktır. Direkten alınan bağlantı hattı çelik ya da galvaniz koruma boruları (3 m) ile korunmalıdır. Galvaniz direkler en az iki noktadan galvaniz kelepçe ile desteklenmelidir.', 2.7, 60)
      .slice(0, 15).forEach(function (q, i) { Y(8, 81.5 - i * 3.9, 2.7, q, { k: 'AG_KOFRE' }); });
    Y(195, 7, 5.4, 'VAZİYET PLANI 1/200', { c: 1, k: 'AG_KOFRE' });
    // çizim: AG vaziyet çiziciyle yarı ölçekte üretilir, sonra 2 kat büyütülüp yerine taşınır
    var kq = 2, gec = [], G2 = { kesitYazi: T.kesitYazi, kablo: T.kablo, L: T.L };
    var bol = function (r) { return r.map(function (v) { return v / kq; }); };
    vazCiz(gec, P, A, G2, bol([76, 24, 316, 244]), bol([74, 16, 320, 248]), [bol([286, 240, 320, 290])], { kofreSatir: ['SAYAÇ PANO'], adaYok: true, sokakH: 3.4 });
    gec.forEach(function (e) {
      ['x', 'y', 'x1', 'y1', 'x2', 'y2', 'w', 'h', 'r', 'cx'].forEach(function (k) { if (typeof e[k] === 'number') e[k] *= kq; });
      if (e.p) e.p = e.p.map(function (q) { return [q[0] * kq, q[1] * kq]; });
      if (e.lw) e.lw *= 1.6;
      E.push(e);
    });

    // ---------- 1b) topraklama hesabı (kaçak akım, özgül direnç ve elektrot ölçülerinden)
    (function () {
      var tp = T.top; if (!tp) return;
      var x0 = 430, gw = 146, yb = 284, ok = tp.ok, f1 = function (n) { return v2(n, n % 1 ? 1 : 0); };
      var wb = Y(x0, yb, 4.4, 'TOPRAKLAMA HESABI', { b: 1, k: 'SEMA_TBASLIK' }); L(x0, yb - 1.6, x0 + wb, yb - 1.6, 'AG_PARSEL');
      [['Koruma aygıtının açma akımı (Ia)', v2(tp.Ia, 3) + ' A  (' + Math.round(tp.Ia * 1000) + ' mA)'], ['Toprak özgül direnci (ρ)', f1(tp.rho) + ' Ω·m'],
        ['Toprak elektrodunun uzunluğu (Le)', f1(tp.Le) + ' m'], ['Toprak elektrodunun çapı (d)', v2(tp.d / 1000, 3) + ' m  (' + f1(tp.d) + ' mm)'], ['Toprak elektrodu sayısı (n)', tp.n + ' adet']]
        .forEach(function (r, i) { var yy = 273 - i * 6.4; Y(x0, yy, 3.4, r[0]); Y(x0 + gw, yy, 3.4, r[1], { r: 1, b: 1 }); L(x0, yy - 1.9, x0 + gw, yy - 1.9, 'SEMA_TABLO'); });
      Y(x0, 237, 3.6, 'MAKSİMUM KORUMA DİRENCİ', { b: 1, k: 'SEMA_TBASLIK' });
      Y(x0, 230, 3.4, 'Rk = UL / Ia = ' + (tp.UL || 50) + ' / ' + v2(tp.Ia, 3) + ' = ' + v2(tp.Rk, 1) + ' Ω', { w: gw });
      Y(x0, 218, 3.6, 'TOPRAK ELEKTRODU GEÇİŞ DİRENCİ', { b: 1, k: 'SEMA_TBASLIK' });
      Y(x0, 211, 3.4, 'Re = ρ / (2 x π x Le) x ln (4 x Le / d)', { w: gw });
      Y(x0, 204.5, 3.4, 'Re = ' + f1(tp.rho) + ' / (2 x π x ' + f1(tp.Le) + ') x ln (4 x ' + f1(tp.Le) + ' / ' + v2(tp.d / 1000, 3) + ') = ' + v2(tp.Re1, 2) + ' Ω', { w: gw });
      var yy = 198;
      if (tp.n > 1) { Y(x0, yy, 3.4, tp.n + ' adet elektrot paralel: Re = ' + v2(tp.Re1, 2) + ' / ' + tp.n + ' = ' + v2(tp.Re, 2) + ' Ω', { w: gw }); yy -= 6.6; }
      Y(x0, yy, 3.6, 'Re = ' + v2(tp.Re, 2) + ' Ω ' + (ok ? '<' : '>') + ' Rk = ' + v2(tp.Rk, 1) + ' Ω   ' + (ok ? 'UYGUNDUR' : 'UYGUN DEĞİL'), { w: gw, b: 1, k: ok ? 'SEMA_YAZI' : 'SEMA_KORUMA' });
      sar('Elektrik Tesislerinde Topraklamalar Yönetmeliği: koruma topraklama direnci ile kaçak akım rölesi açma akımının çarpımı ' + (tp.UL || 50) + ' V\'u geçmemelidir (RA x Ia ≤ ' + (tp.UL || 50) + ' V).', 2.7, gw)
        .forEach(function (q, i) { Y(x0, yy - 8 - i * 3.9, 2.7, q, { k: 'AG_KOFRE' }); });
    })();

    // ---------- 2) akım kontrolü ve gerilim düşümü kutusu (x 584,1..688,2 ; y 100,4..289,2)
    var ax = 584.1, bx = 688.2, ust = 289.2, alt = 100.4, cxk = (ax + bx) / 2, gw = bx - ax - 8;
    B(ax, alt, bx, ust); L(ax, 240, bx, 240); L(ax, 188, bx, 188);
    var baslik = function (y, s2) { var w = Y(ax + 5, y, 4, s2, { b: 1, k: 'SEMA_TBASLIK' }); L(ax + 5, y - 1.6, ax + 5 + w, y - 1.6, 'AG_PARSEL'); };
    var kes = (T.kesitYazi || '').replace('.', ',') + ' mm² ' + (T.kablo || 'NYY');
    baslik(281, 'AKIM KONTROLÜ');
    Y(ax + 5, 271, 3.1, 'I = N / (√3 x U)', { w: gw });
    Y(ax + 5, 264, 3.1, 'I = ' + Math.round(T.kurulu || 0) + ' / (1,73 x 380) = ' + v2(T.I, 2) + ' A ' + (T.IOk ? '<' : '>') + ' ' + (T.Iz || '-') + ' A', { w: gw, k: T.IOk ? 'SEMA_YAZI' : 'SEMA_KORUMA' });
    sar(kes + ' kablonun yeraltında çektiği akım ' + (T.Iz || '-') + ' A. ' + v2(T.I, 2) + ' A ' + (T.IOk ? '<' : '>') + ' ' + (T.Iz || '-') + ' A olduğundan seçilen kesit ' + (T.IOk ? 'uygundur.' : 'UYGUN DEĞİLDİR.'), 2.7, gw)
      .forEach(function (q, i) { Y(ax + 5, 256.5 - i * 4, 2.7, q, { k: 'AG_KOFRE' }); });
    // gerilim düşümü: besleme
    baslik(232, 'GERİLİM DÜŞÜMÜ HESABI');
    var hatSema = function (y, ikinci) {
      var x0 = ax + 22, x1 = ikinci ? ax + 58 : ax + 74, x2 = ax + 92;
      Y(ax + 5, y - 1, 2.4, 'SEDAŞ', { k: 'AG_KOFRE' }); L(x0, y, x1, y, 'AG_KABLO');
      Y((x0 + x1) / 2, y + 1.6, 2.4, v2(T.S, T.S % 1 ? 1 : 0) + ' mm²', { c: 1, k: 'AG_KABLO' }); Y((x0 + x1) / 2, y - 4.4, 2.6, v2(T.L, T.L % 1 ? 1 : 0) + ' m', { c: 1, k: 'AG_KOFRE' });
      B(x1, y - 4, x1 + 4, y + 4, 'SEMA_KORUMA'); L(x1, y - 4, x1 + 4, y + 4, 'SEMA_KORUMA'); L(x1, y + 4, x1 + 4, y - 4, 'SEMA_KORUMA');
      Y(x1 + 2, y + 5.4, 2.8, 'ST', { c: 1, k: 'AG_KOFRE' }); Y(x1 + 2, y - 8, 2.6, kw(T.kurulu || 0) + ' kW', { c: 1, k: 'AG_KOFRE' });
      if (ikinci) { L(x1 + 4, y, x2, y, 'AG_KABLO'); Y((x1 + 4 + x2) / 2, y + 1.6, 2.4, v2(T.icS, T.icS % 1 ? 1 : 0) + ' mm²', { c: 1, k: 'AG_KABLO' }); Y((x1 + 4 + x2) / 2, y - 4.4, 2.6, v2(T.icL, T.icL % 1 ? 1 : 0) + ' m', { c: 1, k: 'AG_KOFRE' }); Y(x2 + 1, y - 8, 2.6, kw(T.icP || 0) + ' kW', { c: 1, k: 'AG_KOFRE' }); }
    };
    hatSema(218, false);
    var cS = String(T.c || 0.0124).replace('.', ',');
    Y(ax + 5, 200, 3, '%e = ' + cS + ' x ' + v2(T.L, T.L % 1 ? 1 : 0) + ' x ' + kw(T.kurulu || 0) + ' / ' + v2(T.S, T.S % 1 ? 1 : 0) + ' = ' + v2(T.du1, 3) + ' ' + (T.du1Ok ? '<' : '>') + ' 1,5', { w: gw, k: T.du1Ok ? 'SEMA_YAZI' : 'SEMA_KORUMA' });
    Y(ax + 5, 193, 2.6, T.du1Ok ? 'UYGUNDUR' : 'UYGUN DEĞİL', { k: T.du1Ok ? 'AG_KOFRE' : 'SEMA_KORUMA' });
    // gerilim düşümü: sayaç panosundan en uzak yüke kadar toplam
    hatSema(172, true);
    Y(ax + 5, 154, 3, '%e = ' + cS + ' x (' + v2(T.L, T.L % 1 ? 1 : 0) + ' x ' + kw(T.kurulu || 0) + ' / ' + v2(T.S, T.S % 1 ? 1 : 0) + ' + ' + v2(T.icL, T.icL % 1 ? 1 : 0) + ' x ' + kw(T.icP || 0) + ' / ' + v2(T.icS, T.icS % 1 ? 1 : 0) + ')', { w: gw });
    Y(ax + 5, 147, 3, '%e = ' + v2(T.duTop, 2) + ' ' + (T.duTopOk ? '<' : '>') + ' 3   ' + (T.duTopOk ? 'UYGUNDUR' : 'UYGUN DEĞİL'), { w: gw, k: T.duTopOk ? 'SEMA_YAZI' : 'SEMA_KORUMA' });
    sar('İç tesisat hatlarında sürekli en büyük işletme akımı ve işletme gerilimine göre olan yüzde gerilim düşümü, sayaçlarla motorlar arasında %3\'ü geçmemelidir.', 2.7, gw)
      .forEach(function (q, i) { Y(ax + 5, 136 - i * 4, 2.7, q, { k: 'AG_KOFRE' }); });

    // kısa devre kesme kapasitesi (kutunun alt bölümü)
    L(ax, 122, bx, 122); baslik(116, 'KISA DEVRE KESME KAPASİTESİ');
    var kaS = String(T.kA || '').replace(/\s*kA/i, ' kA');
    if (T.ikPano != null) {
      Y(ax + 5, 109.5, 2.7, 'Ik3 = c x Un / (√3 x Zk) = ' + v2(T.ikPano, 2) + ' kA (pano girişi)', { w: gw });
      Y(ax + 5, 104.2, 2.7, 'Sigorta kesme kapasitesi ' + kaS + (T.kAOk ? ' > ' : ' < ') + v2(T.ikPano, 2) + ' kA   ' + (T.kAOk ? 'UYGUNDUR' : 'UYGUN DEĞİL'), { w: gw, k: T.kAOk ? 'SEMA_YAZI' : 'SEMA_KORUMA' });
    } else {
      Y(ax + 5, 109.5, 2.7, 'Giriş ve çıkış sigortaları (AOS) kesme kapasitesi: ' + kaS, { w: gw });
      Y(ax + 5, 104.2, 2.5, 'Elektrik İç Tesisleri Yönetmeliği md. 52/d-viii: en az 10 kA', { w: gw, k: 'AG_KOFRE' });
    }

    // ---------- 3) yükleme tablosu (x 691..847, üst 289)
    var ln = T.linyeler || [], tx0 = 691, kol = [0, 18, 40, 60, 78, 96, 120, 156], sat = ln.length + 2, rh = Math.min(5.4, 40 / sat), th = rh * 0.52, ty = 289;
    var hucre = function (c, r, s2, o) { o = o || {}; o.c = 1; o.w = kol[c + 1] - kol[c] - 1.5; Y(tx0 + (kol[c] + kol[c + 1]) / 2, ty - (r + 1) * rh + (rh - th) / 2, th, s2, o); };
    for (var r0 = 0; r0 <= sat; r0++) L(tx0, ty - r0 * rh, tx0 + 156, ty - r0 * rh, 'SEMA_KORUMA');
    kol.forEach(function (kx) { L(tx0 + kx, ty, tx0 + kx, ty - sat * rh, 'SEMA_KORUMA'); });
    ['LİNYE', 'SİG. A', 'LAMBA', 'PRİZ', 'FAZ', 'GÜÇ W', 'AÇIKLAMALAR'].forEach(function (q, c) { hucre(c, 0, q, { k: 'SEMA_KORUMA' }); });
    ln.forEach(function (l, i) { [l.no, l.sigYazi, l.lamba, l.priz, l.faz, Math.round(l.guc), l.ad].forEach(function (q, c) { hucre(c, i + 1, q === 0 ? '0' : q); }); });
    ['Top.', T.anaYazi, '-', ln.reduce(function (a, l) { return a + (parseInt(l.priz, 10) || 0); }, 0) || '-', 'RST', Math.round(T.kurulu || 0), 'AT'].forEach(function (q, c) { hucre(c, ln.length + 1, q, { b: 1 }); });
    Y(tx0, ty - sat * rh - 6, 4, 'Kurulu güç = ' + Math.round(T.kurulu || 0) + ' W'); Y(tx0 + 156, ty - sat * rh - 6, 4, 'Talep güç = ' + Math.round(T.talep || 0) + ' W', { r: 1 });

    // ---------- 4) kolon şeması (x 690..868 ; y 174..236)
    var yb = 204, n = Math.max(1, ln.length), busX = 782, yUst = 224, yAlt = 184, ara = n > 1 ? (yUst - yAlt - 6) / (n - 1) : 0;
    var wk = Y(735, 230, 7, 'KOLON ŞEMASI', { c: 1, b: 1, k: 'SEMA_TBASLIK' }); L(735 - wk / 2, 228.1, 735 + wk / 2, 228.1, 'AG_PARSEL');
    var sig = function (x, y, etiket, alt2) {   // sigorta: kutu + çapraz
      B(x - 3, y - 1.2, x + 3, y + 1.2, 'SEMA_KORUMA'); L(x - 3, y - 1.2, x + 3, y + 1.2, 'SEMA_KORUMA');
      if (etiket) Y(x, y + 2.2, 2.1, etiket, { c: 1 }); if (alt2) Y(x, y + 5, 2.1, alt2, { c: 1 });
    };
    var topr = function (x, y1, y2) { L(x, y1, x, y2, 'AG_PARSEL'); [[2.2, 0], [1.4, 0.9], [0.6, 1.8]].forEach(function (q) { L(x - q[0], y2 - q[1], x + q[0], y2 - q[1], 'AG_PARSEL'); }); };
    E.push({ t: 'C', k: 'SEMA_KORUMA', x: 695, y: yb, r: 0.9 }); L(695, yb, 726, yb, 'AG_KABLO'); L(732, yb, busX, yb, 'AG_KABLO');
    Y(692, yb + 8.5, 2.2, kes); topr(696.5, yb, yb - 11); Y(698, yb - 9.5, 2, T.peYazi || '1x6 mm² NYY');
    sig(712, yb, T.girisYazi + 'A', 'AOS'); if (T.kA) Y(712, yb - 4.2, 1.9, String(T.kA).replace(/\s*kA/i, ' kA'), { c: 1 });
    B(721, yb - 5, 737, yb + 9, 'AG_PARSEL'); B(726, yb - 3, 732, yb + 4, 'SEMA_KORUMA'); Y(729, yb - 0.5, 1.8, 'kWh', { c: 1 }); Y(729, yb + 5.6, 1.9, T.sayacYazi, { c: 1, w: 15 });
    sig(747, yb, T.cikisYazi + 'A', 'AOS'); if (T.kA) Y(747, yb - 4.2, 1.9, String(T.kA).replace(/\s*kA/i, ' kA'), { c: 1 });
    // kaçak akım koruma rölesi: açık kontak
    E.push({ t: 'C', k: 'SEMA_KORUMA', x: 762, y: yb, r: 0.6 }); E.push({ t: 'C', k: 'SEMA_KORUMA', x: 768, y: yb, r: 0.6 }); L(762.5, yb + 0.4, 768.5, yb + 3, 'SEMA_KORUMA');
    Y(765, yb + 11.5, 2.1, 'KAKR', { c: 1 }); Y(765, yb + 8.4, 2.1, T.kakrYazi, { c: 1 }); Y(765, yb + 5.3, 2.1, T.kakrMa + ' mA', { c: 1 });
    topr(772, yb, yb - 11); Y(758, yb - 9.5, 2, T.peYazi || '1x6 mm² NYY', { r: 1 });
    Y(770.8, yb - 4.5, 2.4, 'RST', { r: 1 });
    // bara (ST)
    E.push({ t: 'F', k: 'SEMA_KORUMA', p: [[busX - 1.4, yUst + 2], [busX + 1.6, yUst + 2], [busX + 0.4, yAlt - 3]] }); E.push({ t: 'F', k: 'SEMA_KORUMA', p: [[busX - 1.4, yUst + 2], [busX + 0.4, yAlt - 3], [busX - 0.6, yAlt - 3]] });
    Y(busX, yUst + 3.4, 3, 'ST', { c: 1 }); Y(busX, yAlt - 7.5, 2.1, 'KG: ' + Math.round(T.kurulu || 0) + ' W', { c: 1 });
    ln.forEach(function (l, i) {
      var y = n > 1 ? yUst - 3 - i * ara : yb;
      L(busX + 1, y, 826, y, 'AG_KABLO'); Y(busX + 5, y + 0.6, n > 1 ? Math.min(2, ara * 0.55) : 2, String(l.no));
      if (n > 1 && ara < 5.8) { sig(798, y); Y(802.4, y + 0.6, Math.min(1.9, ara * 0.55), l.sigYazi + 'A'); } else sig(798, y, l.sigYazi + 'A');   // gece 2027-01-01: çok linyede sigorta yazısı üstteki sigortaya binmez
      E.push({ t: 'F', k: 'SEMA_KORUMA', p: [[826, y + 1.4], [830, y], [826, y - 1.4]] });
      Y(822, y + 0.8, 2, l.uc ? '3' : '1', { c: 1 });
      if (n > 1 && ara < 5.2) Y(832.5, y - 0.8, Math.min(2.1, ara * 0.62), l.ad + ' · ' + kw(l.guc) + ' kW', { w: 35 }); else { Y(832.5, y + 0.4, 2.1, l.ad, { w: 35 }); Y(832.5, y - 2.5, 2.1, kw(l.guc) + ' kW'); }
    });

    // ---------- 5) antet değerleri
    Y(1126, 279, 7.2, TR(M.firmaKisa || M.firmaUnvan || M.muellifAd), { c: 1, b: 1, k: 'SEMA_TBASLIK', w: 170 });
    if (M.firmaKisa && M.firmaUnvan && M.firmaUnvan !== M.firmaKisa) Y(1126, 270, 3.8, TR(M.firmaUnvan), { c: 1, w: 170 });
    Y(1126, 261.5, 3.8, TR(M.muellifAd), { c: 1, w: 170 });
    Y(1056, 248.7, 2.4, M.firmaAdres, { w: 112 }); Y(1174.5, 248.2, 2.1, M.telefon ? 'TELEFON : ' + M.telefon : '', { w: 44 }); Y(1174.5, 244, 2.1, M.eposta, { w: 44 });
    Y(1069, 224.5, 2, TR(M.muellifAd), { c: 1, w: 30 }); Y(1096, 224.5, 2, M.odaSicil, { c: 1, w: 18 }); Y(1124, 224.5, 2, M.dagitimKayit, { c: 1, w: 28 }); Y(1157, 224.5, 2, M.vergi, { c: 1, w: 30 });
    Y(1080.6, 98.3, 2.7, TR(P.musteri), { w: 135 });
    Y(1047, 58.4, 2.8, TR(P.il), { c: 1, w: 22 }); Y(1072, 58.4, 2.8, TR(P.ilce), { c: 1, w: 21 }); Y(1097, 58.4, 2.8, TR(P.mahalle), { c: 1, w: 26 }); Y(1128, 58.4, 2.8, TR(Sn.sokak), { c: 1, w: 26 });
    Y(1158, 58.4, 2.8, Sn.pafta, { c: 1, w: 22 }); Y(1186, 58.4, 2.8, P.ada, { c: 1, w: 16 }); Y(1208, 58.4, 2.8, P.parsel, { c: 1, w: 16 });
    Y(1206, 23.5, 2.9, String(Math.round(T.kurulu || 0)), { c: 1 }); Y(1168, 3.4, 2.9, String(Math.round(T.talep || 0)), { c: 1 });
    Y(1075, 2.4, 2.7, Sn.tarih || T.tarih, { c: 1, w: 22 }); Y(1113, 2.9, 2.7, Sn.projeNo, { c: 1, w: 20 });
    E.forEach(function (e) {   // sayfa kenarında 5 mm boşluk (sayfa 1233 x 306 mm)
      ['x', 'x1', 'x2', 'cx'].forEach(function (k) { if (typeof e[k] === 'number') e[k] += 5; }); ['y', 'y1', 'y2'].forEach(function (k) { if (typeof e[k] === 'number') e[k] += 5; });
      if (e.p) e.p = e.p.map(function (q) { return [q[0] + 5, q[1] + 5]; });
    });
    return E;
  }
  function bos2(v) { return v == null || String(v).trim() === ''; }
  function sembolListesi(E, x, y) {
    var L = function (k, x1, y1, x2, y2, d) { E.push({ t: 'L', k: k, x1: x1, y1: y1, x2: x2, y2: y2, d: !!d }); };
    var T = function (xx, yy, s2, h) { E.push({ t: 'T', k: 'SEMA_YAZI', x: xx, y: yy, h: h || 1.6, s: s2, rot: 0 }); };
    var B = function (k, xx, yy, w, h) { E.push({ t: 'R', k: k, x: xx, y: yy, w: w, h: h }); };
    var C = function (xx, yy, r) { E.push({ t: 'C', k: 'SEMA_SEMBOL', x: xx, y: yy, r: r }); };
    var F = function (pts) { E.push({ t: 'F', k: 'SEMA_SEMBOL', p: pts }); };
    var W = 72, sh = 7.5, satirlar = [
      ['Anahtarlı otomatik sigorta (A.O.S) - monofaze', function (cx, cy) { B('SEMA_SEMBOL', cx - 2.5, cy - 1.2, 5, 2.4); C(cx, cy, 1.2); L('SEMA_KORUMA', cx - 2, cy - 1.9, cx + 1.9, cy + 1.9); }],
      ['Anahtarlı otomatik sigorta - trifaze (üç çizik)', function (cx, cy) { B('SEMA_SEMBOL', cx - 2.5, cy - 1.2, 5, 2.4); C(cx, cy, 1.2); [-0.7, 0, 0.7].forEach(function (d) { L('SEMA_KORUMA', cx - 2 + d, cy - 1.9, cx + 1.9 + d, cy + 1.9); }); }],
      ['Kaçak akım koruma şalteri (K.A.K.Ş)', function (cx, cy) { C(cx - 1.5, cy, 0.5); C(cx + 1.5, cy, 0.5); L('SEMA_SEMBOL', cx, cy + 2, cx - 1.5, cy + 0.5); L('SEMA_SEMBOL', cx - 0.7, cy + 1.3, cx - 2.6, cy + 3.2); }],
      ['Kompakt şalter', function (cx, cy) { C(cx - 1.8, cy, 0.4); C(cx + 1.8, cy, 0.4); L('SEMA_SEMBOL', cx + 2.2, cy, cx - 1.2, cy + 3); }],
      ['Elektrik sayacı', function (cx, cy) { B('SEMA_SEMBOL', cx - 2.8, cy - 2.6, 5.6, 5.2); L('SEMA_SEMBOL', cx - 2.8, cy - 1.3, cx + 2.8, cy - 1.3); T(cx - 1.6, cy - 0.2, 'Wh', 1.3); }],
      ['Daire / tali dağıtım panosu', function (cx, cy) { B('SEMA_SEMBOL', cx - 1.5, cy - 3, 3, 6); F([[cx, cy - 3], [cx + 1.5, cy - 3], [cx + 1.5, cy + 3], [cx, cy + 3]]); }],
      ['Sayaç panosu barası (S.D.)', function (cx, cy) { B('SEMA_SEMBOL', cx - 6, cy - 1.5, 12, 3); F([[cx - 6, cy - 1.5], [cx + 6, cy - 1.5], [cx + 6, cy], [cx - 6, cy]]); }],
      ['Koruma iletkeni (PE)', function (cx, cy) { L('SEMA_PE', cx - 6, cy, cx + 6, cy, 1); }],
      ['Potansiyel dengeleme barası (PDB)', function (cx, cy) { B('SEMA_TOPRAK', cx - 6, cy - 0.8, 12, 1.6); for (var i = -6; i < 6; i += 1.2) L('SEMA_TOPRAK', cx + i, cy - 0.8, cx + i + 1.2, cy + 0.8); }],
      ['Topraklama kazığı / topraklayıcı', function (cx, cy) { L('SEMA_TOPRAK', cx, cy + 2.5, cx, cy - 1); L('SEMA_TOPRAK', cx - 2, cy - 1, cx + 2, cy - 1); L('SEMA_TOPRAK', cx - 1.3, cy - 1.8, cx + 1.3, cy - 1.8); L('SEMA_TOPRAK', cx - 0.6, cy - 2.6, cx + 0.6, cy - 2.6); }]];
    E.push({ t: 'T', k: 'SEMA_TBASLIK', x: x, y: y + 1.5, h: 2.4, s: 'SEMBOL LİSTESİ', rot: 0 });
    var H = satirlar.length * sh;
    B('SEMA_TABLO', x, y - H, W, H); L('SEMA_TABLO', x + 18, y, x + 18, y - H);
    satirlar.forEach(function (r, i) {
      var cy = y - i * sh - sh / 2;
      if (i) L('SEMA_TABLO', x, y - i * sh, x + W, y - i * sh);
      r[1](x + 9, cy); T(x + 20, cy - 0.8, r[0], 1.6);
    });
    return { w: W, h: H + 4 };
  }

  // ---------------------------------------------------------------- antet
  // ---------------------------------------------------------------- antet / kapak (SEDAŞ proje eki düzeni, dikey blok 180 x 262 mm)
  // Ölçüler örnek proje ekinden (150 dpi px) alındı: sol 262 px, sağ 1350 px, üst 118 px, alt 1700 px
  // BEY logosu (harf biçimleri; 144 üçgen, görünüm kutusu [7.56, 18.43, 56.44, 45.56]): SVG, PDF ve DXF (SOLID) çıktılarında aynı biçimde çizilir
  var BEY_LOGO = { b: [7.56, 18.43, 56.44, 45.56], t: [[7.56,18.43,12.39,31.63,12.48,32.85],[7.56,18.43,12.48,32.85,12.74,33.89],[12.48,30.4,12.39,31.63,7.56,18.43],[12.48,30.4,7.56,18.43,12.5,18.43],[12.48,30.4,12.5,18.43,12.5,26.42],[12.48,30.4,12.5,26.42,12.61,26.42],[12.48,30.4,12.61,26.42,12.98,25.71],[12.48,30.4,12.98,25.71,13.48,25.03],[13.48,25.03,14.13,24.42,14.94,23.94],[13.48,25.03,14.94,23.94,15.92,23.62],[13.48,25.03,15.92,23.62,17.09,23.5],[13.48,25.03,17.09,23.5,18.71,23.72],[13.48,25.03,18.71,23.72,20.21,24.37],[13.48,25.03,20.21,24.37,21.49,25.48],[13.48,25.03,21.49,25.48,22.5,27.06],[13.48,25.03,22.5,27.06,23.16,29.1],[13.48,25.03,23.16,29.1,23.4,31.63],[23.4,31.63,23.17,34.1,22.54,36.12],[23.4,31.63,22.54,36.12,21.55,37.71],[23.4,31.63,21.55,37.71,20.26,38.85],[23.4,31.63,20.26,38.85,18.75,39.53],[23.4,31.63,18.75,39.53,17.06,39.76],[23.4,31.63,17.06,39.76,15.93,39.65],[23.4,31.63,15.93,39.65,14.97,39.35],[23.4,31.63,14.97,39.35,14.16,38.9],[23.4,31.63,14.16,38.9,13.51,38.33],[13.51,38.33,12.99,37.67,12.61,36.97],[12.44,36.97,12.44,39.53,7.56,39.53],[12.44,36.97,7.56,39.53,7.56,18.43],[12.44,36.97,7.56,18.43,12.74,33.89],[12.44,36.97,12.74,33.89,13.18,34.74],[12.44,36.97,13.18,34.74,13.76,35.38],[12.44,36.97,13.76,35.38,14.5,35.77],[12.44,36.97,14.5,35.77,15.37,35.91],[12.44,36.97,15.37,35.91,16.25,35.77],[12.74,29.36,12.48,30.4,13.48,25.03],[12.61,36.97,12.44,36.97,16.25,35.77],[13.17,28.52,12.74,29.36,13.48,25.03],[13.51,38.33,12.61,36.97,16.25,35.77],[13.51,38.33,16.25,35.77,16.98,35.37],[13.76,27.89,13.17,28.52,13.48,25.03],[23.4,31.63,13.51,38.33,16.98,35.37],[23.4,31.63,16.98,35.37,17.56,34.74],[23.4,31.63,17.56,34.74,17.98,33.89],[23.4,31.63,17.98,33.89,18.23,32.84],[23.4,31.63,18.23,32.84,18.32,31.63],[23.4,31.63,18.32,31.63,18.23,30.42],[23.4,31.63,18.23,30.42,17.98,29.38],[23.4,31.63,17.98,29.38,17.56,28.53],[23.4,31.63,17.56,28.53,16.99,27.9],[14.5,27.5,13.76,27.89,13.48,25.03],[13.48,25.03,23.4,31.63,16.99,27.9],[13.48,25.03,16.99,27.9,16.26,27.51],[13.48,25.03,16.26,27.51,15.37,27.37],[13.48,25.03,15.37,27.37,14.5,27.5],[23.93,31.67,28.82,29.94,34.68,29.94],[28.98,29.12,28.82,29.94,23.93,31.67],[28.98,29.12,23.93,31.67,24.18,29.37],[28.98,29.12,24.18,29.37,24.9,27.38],[28.98,29.12,24.9,27.38,26.05,25.76],[28.98,29.12,26.05,25.76,27.6,24.53],[28.98,29.12,27.6,24.53,29.51,23.77],[29.51,23.77,31.74,23.5,33.85,23.74],[29.51,23.77,33.85,23.74,35.69,24.43],[29.51,23.77,35.69,24.43,37.22,25.58],[29.51,23.77,37.22,25.58,38.38,27.16],[29.51,23.77,38.38,27.16,39.11,29.16],[29.51,23.77,39.11,29.16,39.37,31.57],[29.51,23.77,39.37,31.57,39.37,32.82],[34.49,35.11,34.74,34.62,39.14,35.34],[34.49,35.11,39.14,35.34,38.6,36.63],[34.49,35.11,38.6,36.63,37.77,37.73],[34.49,35.11,37.77,37.73,36.67,38.62],[34.49,35.11,36.67,38.62,35.32,39.28],[34.49,35.11,35.32,39.28,33.73,39.69],[34.49,35.11,33.73,39.69,31.92,39.83],[31.92,39.83,29.6,39.58,27.64,38.84],[31.92,39.83,27.64,38.84,26.06,37.65],[31.92,39.83,26.06,37.65,24.9,36.04],[31.92,39.83,24.9,36.04,24.18,34.03],[31.92,39.83,24.18,34.03,23.93,31.67],[29.28,28.43,28.98,29.12,29.51,23.77],[34.15,35.51,34.49,35.11,31.92,39.83],[29.71,27.86,29.28,28.43,29.51,23.77],[33.72,35.83,34.15,35.51,31.92,39.83],[30.28,27.43,29.71,27.86,29.51,23.77],[33.22,36.06,33.72,35.83,31.92,39.83],[30.97,27.17,30.28,27.43,29.51,23.77],[32.65,36.19,33.22,36.06,31.92,39.83],[31.78,27.08,30.97,27.17,29.51,23.77],[32.01,36.24,32.65,36.19,31.92,39.83],[32.58,27.17,31.78,27.08,29.51,23.77],[31.13,36.15,32.01,36.24,31.92,39.83],[33.26,27.42,32.58,27.17,29.51,23.77],[30.36,35.86,31.13,36.15,31.92,39.83],[30.36,35.86,31.92,39.83,23.93,31.67],[33.8,27.84,33.26,27.42,29.51,23.77],[33.8,27.84,29.51,23.77,39.37,32.82],[29.73,35.39,30.36,35.86,23.93,31.67],[34.22,28.4,33.8,27.84,39.37,32.82],[29.25,34.72,29.73,35.39,23.93,31.67],[34.52,29.11,34.22,28.4,39.37,32.82],[28.93,33.87,29.25,34.72,23.93,31.67],[34.68,29.94,34.52,29.11,39.37,32.82],[34.68,29.94,39.37,32.82,28.79,32.82],[28.79,32.82,28.93,33.87,23.93,31.67],[28.79,32.82,23.93,31.67,34.68,29.94],[40.82,45.21,40.41,45.08,41.51,41.47],[40.82,45.21,41.51,41.47,42.14,41.64],[40.82,45.21,42.14,41.64,42.98,41.79],[40.82,45.21,42.98,41.79,43.7,41.77],[40.82,45.21,43.7,41.77,44.29,41.59],[40.82,45.21,44.29,41.59,44.73,41.27],[45.04,39.56,39.14,23.7,44.35,23.7],[45.04,39.56,44.35,23.7,46.71,31.44],[45.04,39.56,46.71,31.44,46.9,32.12],[45.04,39.56,46.9,32.12,47.08,32.8],[45.04,39.56,47.08,32.8,47.23,33.48],[45.04,39.56,47.23,33.48,47.38,34.16],[45.04,39.56,47.38,34.16,47.52,34.86],[45.04,39.56,47.52,34.86,47.65,35.57],[47.65,35.57,47.81,34.86,47.98,34.16],[47.65,35.57,47.98,34.16,48.16,33.47],[47.65,35.57,48.16,33.47,48.35,32.79],[47.65,35.57,48.35,32.79,48.54,32.11],[47.65,35.57,48.54,32.11,48.75,31.44],[47.65,35.57,48.75,31.44,51.29,23.7],[47.65,35.57,51.29,23.7,56.44,23.7],[47.65,35.57,56.44,23.7,49.8,41.2],[47.65,35.57,49.8,41.2,49.25,42.41],[47.65,35.57,49.25,42.41,48.54,43.47],[47.65,35.57,48.54,43.47,47.65,44.34],[47.65,35.57,47.65,44.34,46.54,45],[47.65,35.57,46.54,45,45.18,45.41],[47.65,35.57,45.18,45.41,43.55,45.56],[47.65,35.57,43.55,45.56,42.95,45.54],[42.95,45.54,42.36,45.5,41.8,45.43],[42.95,45.54,41.8,45.43,41.28,45.33],[42.95,45.54,41.28,45.33,40.82,45.21],[42.95,45.54,40.82,45.21,44.73,41.27],[42.95,45.54,44.73,41.27,44.99,40.81],[45.05,40.22,45.04,39.56,47.65,35.57],[47.65,35.57,42.95,45.54,44.99,40.81],[47.65,35.57,44.99,40.81,45.05,40.22]] };
  function logoCiz(E, x, ytop, gen, kat) {
    var b = BEY_LOGO.b, sc = gen / (b[2] - b[0]);
    BEY_LOGO.t.forEach(function (q) {
      var P3 = [[q[0], q[1]], [q[2], q[3]], [q[4], q[5]]].map(function (pt) { return [x + (pt[0] - b[0]) * sc, ytop - (pt[1] - b[1]) * sc]; });
      var ar = (P3[1][0] - P3[0][0]) * (P3[2][1] - P3[0][1]) - (P3[2][0] - P3[0][0]) * (P3[1][1] - P3[0][1]), sg = ar < 0 ? -1 : 1, dd = 0.035, Q = [];   // komşu üçgenler arasında ince çizgi kalmasın: her kenar dd mm dışarı (köşe uzaması sınırlı)
      for (var i = 0; i < 3; i++) {
        var a0 = P3[(i + 2) % 3], c0 = P3[i], b0 = P3[(i + 1) % 3], u1 = [c0[0] - a0[0], c0[1] - a0[1]], u2 = [b0[0] - c0[0], b0[1] - c0[1]], l1 = Math.hypot(u1[0], u1[1]) || 1, l2 = Math.hypot(u2[0], u2[1]) || 1;
        var n1 = [sg * u1[1] / l1, -sg * u1[0] / l1], n2 = [sg * u2[1] / l2, -sg * u2[0] / l2], bx = n1[0] + n2[0], by = n1[1] + n2[1], bl = Math.hypot(bx, by) || 1, ct = Math.max(0.34, (bx * n1[0] + by * n1[1]) / bl);   // ct: köşe açıortayı ile kenar dikmesi arası kosinüs
        Q.push([c0[0] + bx / bl * dd / ct, c0[1] + by / bl * dd / ct]);
      }
      E.push({ t: 'F', k: kat, p: Q });
    });
    return (b[3] - b[1]) * sc;
  }
  function antet(E, x, y, P, M, R) {
    var k = 180 / 1088, X = function (px) { return x + (px - 262) * k; }, Y = function (py) { return y + (1700 - py) * k; };
    var L = function (x1, y1, x2, y2) { E.push({ t: 'L', k: 'SEMA_ANTET', x1: X(x1), y1: Y(y1), x2: X(x2), y2: Y(y2) }); };
    var Rc = function (x1, y1, x2, y2) { E.push({ t: 'R', k: 'SEMA_ANTET', x: X(x1), y: Y(y2), w: (x2 - x1) * k, h: (y2 - y1) * k }); };
    // hücre içinde yazı: hz 'c' ortala / 'l' sola; yy satır ortası; sığmazsa küçülür
    var T = function (s2, x1, x2, yy, h, hz, kat) {
      if (s2 == null || String(s2).trim() === '') return;
      s2 = String(s2); var gen = (x2 - x1) * k - 1.6, hh = Math.max(h * 0.5, Math.min(h, h * gen / yaziGen(s2, h))), w = yaziGen(s2, hh);
      var tx = hz === 'l' ? X(x1) + 0.9 : X(x1) + ((x2 - x1) * k - w) / 2;
      E.push({ t: 'T', k: kat || 'SEMA_YAZI', x: tx, y: Y(yy) - hh / 2, h: hh, s: s2, rot: 0, al: hz === 'l' ? '' : 'c', cx: (X(x1) + X(x2)) / 2 });
    };
    M = M || {}; var b = P.bilgi || {}, sd = P.sedas || {}, md = (R && R.mevcut) || {}, bolge = P.bolge && P.bolge !== 'Diğer' ? P.bolge : 'SEDAŞ';
    var tam = function (n) { return n > 0 ? String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' W' : ''; };
    var AY = ['OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN', 'TEMMUZ', 'AĞUSTOS', 'EYLÜL', 'EKİM', 'KASIM', 'ARALIK'], bugun = new Date();
    var baslik = (b.baslik || (P.tur === 'Güç artışı' ? 'ELEKTRİK TESİSATI GÜÇ ARTIŞ PROJESİ' : 'ELEKTRİK TESİSATI PROJESİ')).toLocaleUpperCase('tr');
    // dış çerçeve
    Rc(262, 118, 1350, 1700);
    // firma bandı
    if (M.logo !== '0') {      // firma başlığının soluna logo; başlık logodan sonraki alana sığacak biçimde küçülür
      var lg = 27, lyuk = (BEY_LOGO.b[3] - BEY_LOGO.b[1]) / (BEY_LOGO.b[2] - BEY_LOGO.b[0]) * lg;
      logoCiz(E, X(262) + 5, Y(208) + lyuk / 2, lg, 'SEMA_TBASLIK');
      T(M.firmaKisa || M.firmaUnvan || 'FİRMA', 262 + (lg + 10) / k, 1350, 208, 17, 'c', 'SEMA_TBASLIK');
    } else T(M.firmaKisa || M.firmaUnvan || 'FİRMA', 262, 1350, 208, 17, 'c', 'SEMA_TBASLIK');
    if (M.firmaKisa && M.firmaUnvan) T(String(M.firmaUnvan).toLocaleUpperCase('tr'), 262, 1350, 340, 3.6, 'c', 'SEMA_TBASLIK');
    T(String(M.firmaAdres || '').toLocaleUpperCase('tr'), 262, 1350, M.firmaKisa && M.firmaUnvan ? 382 : 340, 3.4, 'c', 'SEMA_TBASLIK');
    // proje sorumlusu satırları
    L(262, 415, 1350, 415); L(262, 448, 1350, 448); L(262, 480, 1350, 480); L(262, 507, 1350, 507); L(262, 533, 1350, 533);
    L(832, 415, 832, 533);
    T('Proje Sorumlusunun Kayıtlı Bulunduğu Oda', 262, 832, 431, 2.2, 'l'); T(M.oda, 832, 1350, 431, 2.2, 'l');
    T('Vergi Dairesi ve Vergi Sicil No', 262, 832, 464, 2.2, 'l'); T(M.vergi, 832, 1350, 464, 2.2, 'l');
    var kx = [262, 548, 832, 963, 1090, 1218, 1350];
    kx.slice(1, -1).forEach(function (xx) { if (xx !== 832) L(xx, 480, xx, 533); });
    ['ADI SOYADI', 'ÜNVANI', 'SİCİL NO', 'BELGE NO', 'DİPL. NO', bolge + ' NO'].forEach(function (t2, i) { T(t2, kx[i], kx[i + 1], 494, 2.1, 'c'); });
    [M.muellifAd, M.unvan, M.odaSicil, M.smm, M.diploma, M.dagitimKayit].forEach(function (t2, i) { T(t2 ? String(t2).toLocaleUpperCase('tr') : '', kx[i], kx[i + 1], 520, 2.1, i < 2 ? 'l' : 'c'); });
    // proje başlığı
    L(262, 588, 1350, 588);
    T(baslik, 262, 1350, 561, 2.9, 'c');
    // imza / onay kutuları
    Rc(266, 592, 830, 1300); Rc(834, 592, 1346, 1300); L(266, 900, 830, 900);
    var alti = function (t2, x1, x2, yy) { T(t2, x1, x2, yy, 2.3, 'c'); var w = yaziGen(t2, 2.3); E.push({ t: 'L', k: 'SEMA_ANTET', x1: X((x1 + x2) / 2) - w / 2 - 0.5, y1: Y(yy) - 1.7, x2: X((x1 + x2) / 2) + w / 2 + 0.5, y2: Y(yy) - 1.7 }); };
    alti('PROJE SORUMLUSU', 266, 830, 618); alti('ENSİLATÖR', 266, 830, 922); alti(bolge + ' ONAYI', 834, 1346, 618);
    // yapı bilgileri tablosu
    Rc(266, 1327, 1346, 1697);
    [1362, 1428, 1462, 1496, 1530, 1563, 1630, 1665].forEach(function (yy) { L(266, yy, 1346, yy); });
    L(548, 1327, 548, 1428); T('YAPI SAHİBİ', 266, 548, 1344, 2.3, 'l'); T(String(P.musteri || '').toLocaleUpperCase('tr'), 548, 1346, 1344, 2.3, 'l');
    L(1178, 1362, 1178, 1428); L(1263, 1362, 1263, 1428); L(1178, 1395, 1346, 1395);
    T('Projeyi Yaptıranın Adı Soyadı', 266, 548, 1395, 2.3, 'l'); T(String(sd.sahip || P.musteri || '').toLocaleUpperCase('tr'), 548, 1178, 1395, 2.3, 'l');
    T('Vergi D.', 1178, 1263, 1378, 2.1, 'c'); T('VD. No', 1263, 1346, 1378, 2.1, 'c'); T(b.vergiDairesi, 1178, 1263, 1411, 1.8, 'c'); T(b.vergiNo, 1263, 1346, 1411, 1.8, 'c');
    var adr = [453, 641, 832, 995, 1178]; adr.forEach(function (xx) { L(xx, 1428, xx, 1496); });
    var ax = [266, 453, 641, 832, 995, 1178, 1346];
    ['İL', 'İLÇE', 'MAHALLE', 'CADDE', 'SOKAK', 'KAPI NO'].forEach(function (t2, i) { T(t2, ax[i], ax[i + 1], 1445, 2.3, 'c'); });
    [P.il, P.ilce, P.mahalle, b.cadde, b.sokak, b.kapiNo].forEach(function (t2, i) { T(t2 ? String(t2).toLocaleUpperCase('tr') : '', ax[i], ax[i + 1], 1479, 2.2, 'c'); });
    var kl = [266, 548, 832, 995, 1090, 1178, 1263, 1346]; kl.slice(1, -1).forEach(function (xx) { L(xx, 1496, xx, 1563); });
    ['KULLANIM AMACI', 'İnşaat Alanı (m2)', 'Yapı Sınıfı', 'Pafta', 'Ada', 'Parsel', 'Ölçek'].forEach(function (t2, i) { T(t2, kl[i], kl[i + 1], 1513, 2.3, 'c'); });
    [b.kullanim ? String(b.kullanim).toLocaleUpperCase('tr') : '', b.insaatAlani, b.yapiSinifi ? String(b.yapiSinifi).toLocaleUpperCase('tr') : '', b.pafta, P.ada, P.parsel, b.olcek].forEach(function (t2, i) { T(t2, kl[i], kl[i + 1], 1547, 2.2, 'c'); });
    var gx = [266, 389, 548, 690, 832, 1090, 1346]; gx.slice(1, -1).forEach(function (xx) { L(xx, 1563, xx, 1665); });
    [['Mevcut', 'Abone Sayısı'], ['Bağımsız', 'Bölüm Sayısı'], ['Mevcut', 'Kurulu Güç(W)'], ['İlave', 'Kurulu Güç(W)'], ['Toplam', 'Kurulu Güç(W)'], ['Toplam', 'Talep Güç(W)']].forEach(function (t2, i) {
      T(t2[0], gx[i], gx[i + 1], 1584, 2.2, 'c'); T(t2[1], gx[i], gx[i + 1], 1609, 2.2, 'c'); });
    var mevcutVar = md.guc > 0;
    [md.sayi > 0 ? md.sayi : '', b.bbSayisi, mevcutVar ? tam(md.guc) : '', mevcutVar ? tam(md.ilave) : '', R ? tam(R.toplamKurulu) : '', R ? tam(R.toplamTalep) : ''].forEach(function (t2, i) { T(t2, gx[i], gx[i + 1], 1647, 2.2, 'c'); });
    [389, 690, 832, 1090, 1308].forEach(function (xx) { L(xx, 1665, xx, 1697); });
    T('ÇİZEN', 266, 389, 1681, 2.3, 'l'); T(String(b.cizen || M.muellifAd || '').toLocaleUpperCase('tr'), 389, 690, 1681, 2.1, 'c');
    T('Çizim tarihi', 690, 832, 1681, 2.2, 'c'); T(b.tarih || (AY[bugun.getMonth()] + '/' + bugun.getFullYear()), 832, 1090, 1681, 2.2, 'c');
    T(b.paftaNo || 'E', 1308, 1346, 1681, 3.4, 'c', 'SEMA_TBASLIK');
    var tk = P.takip || {}; if (tk.rev) T('REV. ' + tk.rev + (tk.revTarih ? '  (' + tk.revTarih + ')' : ''), 1090, 1308, 1681, 2.1, 'c');
    return { w: 180, h: 1582 * k };
  }

  // v192: pafta antedi = BEY kapağı (Müellif > Kapak düzeni 'eski' ise eski SEDAŞ antedi). 180 × 262 antet yerine ölçekli, yatayda ortalı.
  function antetSec(E, x, y, P, M, R) {
    if ((M || {}).kapakTip === 'eski') return antet(E, x, y, P, M, R);
    var Ek = kapakBey(P, M, R), f = Math.min(180 / 183, 262 / 283);
    tasi(Ek, -20, -7); olcekle(Ek, f, 0, 0); tasi(Ek, x + (180 - 183 * f) / 2, y);
    Ek.forEach(function (e) { E.push(e); });
  }

  // ---------------------------------------------------------------- v191: BEY proje kapağı (A4 dikey, sayfa mm; sol 20 mm cilt payı)
  // Kullanıcının BEY_Proje_Kapak.html düzeni; değerler proje / müellif / hesap sonuçlarından gelir. Eleman y'si yukarı doğru (sayfa alt kenarı 0).
  function kapakBey(P, M, R) {
    var E = [], PH = 297; P = P || {}; M = M || {}; R = R || {};
    var b = P.bilgi || {}, sd = P.sedas || {}, md = R.mevcut || {}, tk = P.takip || {}, bolge = P.bolge && P.bolge !== 'Diğer' ? P.bolge : 'SEDAŞ';
    var TR = function (s) { return String(s == null ? '' : s).trim().toLocaleUpperCase('tr'); };
    var W = function (n) { return n > 0 ? String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' W' : ''; };
    var ara = function (s) { return String(s).split(' ').map(function (w) { return w.split('').join(' '); }).join('   '); };   // harf aralıklı yazı
    var Ln = function (x1, y1, x2, y2, lw, c) { E.push({ t: 'L', k: 'SEMA_ANTET', x1: x1, y1: PH - y1, x2: x2, y2: PH - y2, lw: lw || 0.3, c: c }); };
    var Kt = function (x, y, w, h, lw) { Ln(x, y, x + w, y, lw); Ln(x + w, y, x + w, y + h, lw); Ln(x + w, y + h, x, y + h, lw); Ln(x, y + h, x, y, lw); };
    // yazı: x1..x2 aralığında, ym satır ortası (sayfa üstünden mm); sığmazsa küçülür
    var Y = function (s, x1, x2, ym, h, hz, kalin, renk) {
      if (s == null || String(s).trim() === '') return; s = String(s);
      var f = kalin ? 1.08 : 1, gen = (x2 - x1) - 1.6, hh = Math.max(h * 0.45, Math.min(h, h * gen / (yaziGen(s, h) * f))), w = yaziGen(s, hh) * f;
      var tx = hz === 'l' ? x1 + 1.2 : x1 + ((x2 - x1) - w) / 2;
      E.push({ t: 'T', k: 'SEMA_YAZI', x: tx, y: PH - (ym + hh / 2), h: hh, s: s, rot: 0, al: hz === 'l' ? '' : 'c', cx: (x1 + x2) / 2, b: !!kalin, c: renk || '#000000' });
    };
    var X0 = 22.5, X1 = 200.5, G = 1.8, IN = 0.35;
    Kt(20, 7, 183, 283, 0.7);   // dış çerçeve
    // 1) antet: logo + firma
    var y = 9.5; Kt(X0, y, X1 - X0, 40, IN);
    if (M.logo !== '0') {
      var cx = X0 + 4 + 17, cy = PH - (y + 20), r = 16.3, n = 48;
      E.push({ t: 'C', k: 'SEMA_ANTET', x: cx, y: cy, r: r, c: '#000000', f: true });   // dolu daire (PDF / SVG)
      E.push({ t: 'C', k: 'SEMA_ANTET', x: cx, y: cy, r: r * 0.875, c: '#ffffff' });
      E.push({ t: 'C', k: 'SEMA_ANTET', x: cx, y: cy, r: r * 0.87, c: '#ffffff' });
      E.push({ t: 'T', k: 'SEMA_YAZI', x: cx, y: cy - 3.9, h: 8.2, s: 'bey', rot: 0, al: 'c', cx: cx, b: true, c: '#ffffff' });
    }
    var tx1 = M.logo !== '0' ? X0 + 43 : X0 + 4, tx2 = X1 - 4;
    var firma = TR(M.firmaKisa || M.firmaUnvan);
    var baslik = TR(b.baslik || (P.tur === 'Güç artışı' ? 'ELEKTRİK TESİSATI GÜÇ ARTIŞ PROJESİ' : 'ELEKTRİK TESİSATI PROJESİ'));
    Y(ara(firma), tx1, tx2, y + 9.8, 6.4, 'c', true);
    Y(ara(baslik), tx1, tx2, y + 18.6, 2.5, 'c', true);
    Ln(tx1 + 3, y + 23.3, tx2 - 3, y + 23.3, IN);
    Y([M.unvan, M.muellifAd].filter(Boolean).join(' '), tx1, tx2, y + 28.7, 3.3, 'c');
    Y([M.firmaKisa && M.firmaUnvan ? M.firmaUnvan : '', M.firmaAdres].filter(Boolean).join(' · '), tx1, tx2, y + 33.6, 1.75, 'c');
    Y([M.telefon ? 'GSM: ' + M.telefon : '', M.eposta ? 'E-posta: ' + M.eposta : ''].filter(Boolean).join('   ·   '), tx1, tx2, y + 37.1, 2.0, 'c');
    // 2) uyarı
    y += 40 + G; Kt(X0, y, X1 - X0, 10, IN);
    Y('- BU PROJE, MÜELLİF MÜHENDİSİN OLURU OLMADAN YAYINLANAMAZ, ÇOĞALTILAMAZ, KULLANILAMAZ VE DEĞİŞTİRİLEMEZ.', X0 + 1, X1 - 1, y + 3.4, 1.6, 'l');
    Y('- 5846 SAYILI FİKİR VE SANAT ESERLERİ YASASI GEREĞİNCE PROJE MÜELLİFİ MÜHENDİSİN HABERİ VE ONAYI OLMADAN PROJEDE DEĞİŞİKLİK YAPILAMAZ.', X0 + 1, X1 - 1, y + 6.8, 1.6, 'l');
    // 3) müellif tablosu (+ kaşe imza)
    y += 10 + G; var mh = 20, mr = 8;
    var kol = [['ODA SİCİL|NO', M.odaSicil, 1], ['SMM NO', M.smm, 1], ['BÜRO|TESCİL NO', M.buroTescil, 1], [bolge + ' NO', M.dagitimKayit, 1], ['DİPLOMA|NO', M.diploma, !!M.diploma], ['VERGİ D. / NO', M.vergi, !!M.vergi]].filter(function (q) { return q[2]; });
    var kW = 48, c0 = (X1 - X0) * 0.24, xk = X1 - kW;
    var eI = !P.bolge || P.bolge === 'SEDAŞ' ? 28 : 0, xe = xk - eI, kw = (xe - X0 - c0) / kol.length;   // v198: e-imza notu yalnız SEDAŞ projelerinde, kaşe–imza kutusunun solunda
    Kt(X0, y, X1 - X0, mh, IN); Ln(X0, y + mr, X0 + c0, y + mr); Ln(xk, y, xk, y + mh, IN); if (eI) Ln(xe, y, xe, y + mh, IN);
    var iki = function (t, x1, x2, ym, h, kalin) { var p = String(t).split('|'); if (p.length === 1) Y(p[0], x1, x2, ym, h, 'c', kalin); else { Y(p[0], x1, x2, ym - h * 0.75, h, 'c', kalin); Y(p[1], x1, x2, ym + h * 0.75, h, 'c', kalin); } };
    iki('ELEKTRİK PROJE MÜELLİFİNİN|ADI SOYADI', X0, X0 + c0, y + mr / 2, 1.6);
    var mad = TR(M.muellifAd), mw = mad.split(/\s+/);
    if (mw.length > 1 && yaziGen(ara(mad), 2.3) > c0 - 2) iki(ara(mw.slice(0, -1).join(' ')) + '|' + ara(mw[mw.length - 1]), X0, X0 + c0, y + mr + (mh - mr) / 2, 2.3, true);
    else Y(ara(mad), X0, X0 + c0, y + mr + (mh - mr) / 2, 2.3, 'c', true);
    if (eI && kol.length > 4) {   // v198: dar alanda 5-6 numara iki satıra bölünür (okunur boyda kalsın)
      var ks = Math.ceil(kol.length / 2), k2 = (xe - X0 - c0) / ks, yr = mh / 2; Ln(X0 + c0, y, X0 + c0, y + mh); Ln(X0 + c0, y + yr, xe, y + yr);
      kol.forEach(function (q, i) { var a = X0 + c0 + (i % ks) * k2, y2 = y + (i < ks ? 0 : yr); if (i % ks) Ln(a, y2, a, y2 + yr); Y(q[0].replace('|', ' '), a, a + k2, y2 + 2.8, 1.5, 'c'); Y(q[1], a, a + k2, y2 + 6.8, 1.9, 'c', true); });
      if (kol.length % 2) Ln(xe - k2, y + yr, xe - k2, y + mh);
    } else {
      Ln(X0 + c0, y + mr, xe, y + mr);
      kol.forEach(function (q, i) { var a = X0 + c0 + i * kw; Ln(a, y, a, y + mh); iki(q[0], a, a + kw, y + mr / 2, 1.55); Y(q[1], a, a + kw, y + mr + (mh - mr) / 2, 1.9, 'c', true); });
    }
    Y('PROJE MÜELLİFİ KAŞE – İMZA', xk, X1, y + 2.4, 1.6, 'l', true);
    if (eI) ['Evrakın e-imzalı suretine', 'https://online.sedas.com', 'adresinden ulaşılabilir.'].forEach(function (t, i) { Y(t, xe, xk, y + mh / 2 + (i - 1) * 3.4, 1.6, 'c', i === 1); });
    // 4) onay kutuları
    y += mh + G; var ow = (X1 - X0 - G) / 2;
    [['E.M.O ONAYI', 'BELEDİYE ONAYI'], ['YAPI DENETİM ONAYI', 'TESİSATÇI / ENSİLATÖR']].forEach(function (sr) {
      sr.forEach(function (t, j) { var xa = X0 + j * (ow + G); Kt(xa, y, ow, 29, IN); Y(t, xa, xa + ow, y + 3.2, 1.9, 'l', true); });
      y += 29 + G;
    });
    // 5) dağıtım şirketi onayı
    Kt(X0, y, X1 - X0, 31, IN); Y(bolge + ' ONAYI', X0, X1, y + 3.2, 1.9, 'l', true);
    // 6) yapının sahibi / kullanım amacı
    y += 31 + G; var lb = 22; Kt(X0, y, X1 - X0, 20, IN); Ln(X0 + lb, y, X0 + lb, y + 20, IN);
    Y('YAPININ', X0, X0 + lb, y + 10, 2.4, 'c', true);
    var sah = 'SAHİBİ : ' + TR(P.musteri || sd.sahip), sw = yaziGen(sah, 2.7) * 0.97;
    Y(sah, X0 + lb + 2, X1 - 2, y + 6.6, 2.7, 'l', true);
    if (sd.tesisatNo) Y('(TESİSAT NO: ' + sd.tesisatNo + ')', Math.min(X1 - 45, X0 + lb + 2 + sw + 1), X1 - 1, y + 6.9, 1.9, 'l');
    Y('KULLANIM AMACI : ' + TR(b.kullanim), X0 + lb + 2, X1 - 2, y + 13.4, 2.7, 'l', true);
    // 7) arsa
    y += 20 + G; var ah = 21, ar = 10.5; Kt(X0, y, X1 - X0, ah, IN); Ln(X0 + lb, y, X0 + lb, y + ah, IN);
    Y('ARSANIN', X0, X0 + lb, y + ah / 2, 2.4, 'c', true);
    var aw = X1 - X0 - lb, yuz = [11, 9, 11.5, 17, 18, 7, 8.83, 8.83, 8.84], ax = [X0 + lb]; yuz.forEach(function (p) { ax.push(ax[ax.length - 1] + aw * p / 100); });
    var bel = String(b.belediye || '').trim(), ayni = !bel || TR(bel) === TR(P.ilce);
    Ln(X0 + lb, y + ar, X1, y + ar);
    ['İLİ', 'İLÇESİ', 'BELEDİYESİ', 'MAHALLE', 'CADDE / SOKAK', 'KAPI|NO', 'PAFTA', 'ADA', 'PARSEL'].forEach(function (t, i) { if (i) Ln(ax[i], y, ax[i], y + (ayni && i === 2 ? ar : ah)); iki(t, ax[i], ax[i + 1], y + ar / 2, i === 2 || i === 5 ? 1.55 : 1.9, true); });
    var av = [TR(P.il), TR(P.ilce), TR(bel), TR(P.mahalle), [b.cadde, b.sokak].filter(Boolean).join(' '), b.kapiNo, b.pafta, P.ada, P.parsel], ym = y + ar + (ah - ar) / 2;
    av.forEach(function (t, i) { if (ayni && i === 2) return; var x2 = ayni && i === 1 ? ax[3] : ax[i + 1]; Y(t, ax[i], x2, ym, i === 4 ? 1.8 : 2.2, 'c', true); });
    // 8) yapının özellikleri
    y += ah + G; var yh = 47.3, vl = 6; Kt(X0, y, X1 - X0, yh, IN); Ln(X0 + vl, y, X0 + vl, y + yh, IN);
    E.push({ t: 'T', k: 'SEMA_YAZI', x: X0 + vl / 2 + 0.8, y: PH - (y + yh / 2 + yaziGen(ara('YAPININ ÖZELLİKLERİ'), 1.7) * 1.08 / 2), h: 1.7, s: ara('YAPININ ÖZELLİKLERİ'), rot: 90, b: true, c: '#000000' });
    var tx0 = X0 + vl, tw = X1 - tx0, cw = tw / 8, h1 = 15.5, h2 = 7.5, gp = 2, h3a = 6.5, h3b = 5, h4 = yh - h1 - h2 - gp - h3a - h3b;
    var r1 = y + h1, r2 = r1 + h2, r3 = r2 + gp, r3a = r3 + h3a, r4 = r3a + h3b;
    [r1, r2, r3, r4].forEach(function (yy) { Ln(tx0, yy, X1, yy); });
    for (var c = 1; c < 8; c++) Ln(tx0 + c * cw, y, tx0 + c * cw, r2);
    var ez = R.toplamKurulu > 0 && R.toplamTalep > 0 ? (R.toplamTalep / R.toplamKurulu).toFixed(2).replace('.', ',') : '';
    var mv = md.guc > 0;
    [['YAPI SINIFI', TR(b.yapiSinifi)], ['TOPLAM KAT|SAYISI', b.katSayisi], ['BAĞIMSIZ|BÖLÜM SAYISI', b.bbSayisi], ['TOPLAM|İNŞAAT ALANI|(m²)', b.insaatAlani], ['MEVCUT|ABONE SAYISI', md.sayi > 0 ? md.sayi : ''],
      ['ESKİ TOPLAM|KURULU GÜÇ|(W)', mv ? W(md.guc) : ''], ['YENİ EKLENEN|KURULU GÜÇ|(W)', mv ? W(md.ilave) : ''], ['EŞ ZAMANLILIK|KATSAYISI', ez]].forEach(function (q, i) {
      var a = tx0 + i * cw, p = q[0].split('|'), hh = 1.6, d = hh * 1.55, y0 = y + h1 / 2 - (p.length - 1) * d / 2;
      p.forEach(function (s, j) { Y(s, a, a + cw, y0 + j * d, hh, 'c'); });
      Y(q[1], a, a + cw, r1 + h2 / 2, 2.1, 'c', true);
    });
    var c16 = tw / 16, sx = tx0 + 4 * c16, tx8 = tx0 + 8 * c16, tx12 = tx0 + 12 * c16;
    [sx, tx8, tx12].forEach(function (xx) { Ln(xx, r3, xx, y + yh); });
    Ln(sx, r3a, tx8, r3a); for (var s = 1; s < 4; s++) Ln(sx + s * c16, r3a, sx + s * c16, y + yh);
    var a0 = R.ana || {};
    Y('YAPI BESLEME KESİTİ', tx0, sx, r3 + (h3a + h3b) / 2, 1.6, 'c');
    Y('SAYAÇ SAYISI', sx, tx8, r3 + h3a / 2, 1.6, 'c');
    ['MONO', 'TRİ', 'KOMBİ', 'X5'].forEach(function (t, i) { Y(t, sx + i * c16, sx + (i + 1) * c16, r3a + h3b / 2, 1.2, 'c'); });
    Y(ara('TOPLAM TALEP GÜCÜ (W)').replace(/   /g, '  '), tx8, tx12, r3 + (h3a + h3b) / 2, 1.6, 'c');
    Y(ara('TOPLAM KURULU GÜÇ (W)').replace(/   /g, '  '), tx12, X1, r3 + (h3a + h3b) / 2, 1.6, 'c');
    var say = { Monofaze: 0, Trifaze: 0, Kombi: 0, X5: 0 };
    (R.icmal || []).forEach(function (o) { var t = o.sayacTipi || o.faz; if (say[t] != null) say[t]++; });
    Y(a0.beslemeVar && a0.kabloYazi && a0.kabloYazi !== '—' ? a0.kabloYazi.replace(/(\d)\s*NYY/, '$1 mm² NYY') : '', tx0, sx, r4 + h4 / 2, 2.1, 'c', true);
    ['Monofaze', 'Trifaze', 'Kombi', 'X5'].forEach(function (t, i) { Y(say[t] || '', sx + i * c16, sx + (i + 1) * c16, r4 + h4 / 2, 2.1, 'c', true); });
    Y(ara(W(R.toplamTalep)).replace(/   /g, '  '), tx8, tx12, r4 + h4 / 2, 2.6, 'c', true);
    Y(ara(W(R.toplamKurulu)).replace(/   /g, '  '), tx12, X1, r4 + h4 / 2, 2.6, 'c', true);
    // 9) alt satır: çizen, (proje no), ölçekler, tarih, harf
    y += yh + G; var fh = 287.5 - y, fr = fh / 2, hw = 24;
    var bugun = new Date(), tarih = b.tarih || [('0' + bugun.getDate()).slice(-2), ('0' + (bugun.getMonth() + 1)).slice(-2), bugun.getFullYear()].join('.');
    // v195: Proje Hazırlama Yön. md. 11 — her paftada aşama ve kontrol eden
    var alt = [['ÇİZEN', TR(b.cizen || M.muellifAd), 0.28], ['KONTROL EDEN', TR(b.kontrolEden || M.muellifAd)], ['AŞAMA', TR(b.asama || 'Kesin proje')]];
    if (b.projeNo) alt.push(['PROJE NO', b.projeNo]);
    alt.push(['ÖLÇEK (VAZİYET)', b.olcekVaziyet || '1/200'], ['ÖLÇEK (PLAN)', b.olcekPlan || (b.olcek && b.olcek !== '-' ? b.olcek : '1/50')], ['TARİH', tarih + (tk.rev ? '  REV.' + tk.rev : '')]);
    var aW2 = X1 - X0 - hw, ilkW = aW2 * 0.2, kW2 = aW2 * 0.2, digW = (aW2 - ilkW - kW2) / (alt.length - 2), xa = X0;
    Kt(X0, y, X1 - X0, fh, IN); Ln(X0, y + fr, X1 - hw, y + fr);
    alt.forEach(function (q, i) { var w = i === 0 ? ilkW : (i === 1 ? kW2 : digW); if (i) Ln(xa, y, xa, y + fh); Y(q[0], xa, xa + w, y + fr / 2, 1.6, 'c'); Y(i > 1 ? q[1] : ara(q[1]), xa, xa + w, y + fr + fr / 2, i > 1 ? 2.0 : 2.2, 'c', true); xa += w; });
    Ln(X1 - hw, y, X1 - hw, y + fh);
    Y(String(b.paftaNo || 'E'), X1 - hw, X1, y + fh / 2, 9, 'c', true);
    return E;
  }


  // ---------------------------------------------------------------- pafta: blokları kağıda yerleştir
  var KAGIT = [['A3', 420, 297], ['A2', 594, 420], ['A1', 841, 594], ['A0', 1189, 841]];
  var KAGIT_TUM = [['A4', 297, 210]].concat(KAGIT);   // v151: kullanıcı seçimi (oto seçim A3–A0 arasında kalır)
  function tasi(E, dx, dy) {
    E.forEach(function (e) {
      if (e.t === 'L') { e.x1 += dx; e.x2 += dx; e.y1 += dy; e.y2 += dy; }
      else if (e.t === 'F') e.p = e.p.map(function (q) { return [q[0] + dx, q[1] + dy]; });
      else { e.x += dx; e.y += dy; if (e.cx != null) e.cx += dx; }
    });
    return E;
  }
  // plan paftasının sol üstündeki adres / konu bloğu: "<Yapı sahibi>'a ait ... Projesi", mahalle, cadde-sokak, kapı no ve ilçe/il, ada-parsel
  function adresBlok(P, R, boy) {
    boy = boy || 4.2;
    var B2 = P.bilgi || {}, TRU = function (s2) { return String(s2 || '').toLocaleUpperCase('tr'); }, TRL = function (s2) { return String(s2 || '').trim(); };
    var ek = function (ad) {
      var m = String(ad || '').toLocaleLowerCase('tr').match(/[aeıioöuü](?=[^aeıioöuü]*$)/), son = String(ad || '').trim().slice(-1).toLocaleLowerCase('tr');
      var on = m && 'eiöü'.indexOf(m[0]) >= 0;
      return '\'' + ('aeıioöuü'.indexOf(son) >= 0 ? 'y' : '') + (on ? 'e' : 'a');
    };
    var ga = (R && R.icmal || []).filter(function (o) { return o.durum === 'Güç artışı'; });
    var mo = ga.length && ga.every(function (o) { return /M\.?\s?OTO|MERDİVEN/i.test(String(o.cins || '')); });
    var konu = (mo ? 'Merdiven Oto. ' : '') + (P.tur === 'Güç artışı' || ga.length ? 'Güç Artış' : 'Elektrik Tesisatı');
    var soyad = function (v2, son, kisa) { v2 = TRL(v2); if (!v2) return ''; return new RegExp(kisa, 'i').test(v2) ? v2 : v2 + ' ' + son; };
    var satir = [
      TRL(P.musteri) ? TRL(P.musteri) + ek(P.musteri) + ' ait ' + konu + ' Projesi' : '',
      soyad(P.mahalle, 'Mahallesi', 'mah'),
      soyad(B2.cadde, 'Caddesi', 'cad|cd\\b|cd\\.|bul'),
      soyad(B2.sokak, 'Sokak', 'sok|sk\\b|sk\\.'),
      ((B2.kapiNo ? 'NO:' + B2.kapiNo + '  ' : '') + TRU(P.ilce) + (P.ilce && P.il ? '/ ' : '') + TRU(P.il)).trim(),
      (P.ada || P.parsel) ? (P.ada || '-') + ' ADA ' + (P.parsel || '-') + ' PARSEL' : ''
    ].filter(Boolean);
    var E = [];
    satir.forEach(function (q, i) { E.push({ t: 'T', k: 'SEMA_BASLIK', x: 0, y: -i * boy * 1.9, h: i === 0 ? boy * 1.1 : boy, s: q, rot: 0 }); });
    return E;
  }
  function blok(E) { var b = sinir(E); return { E: E, w: b.x2 - b.x1, h: b.y2 - b.y1, b: b }; }
  // v151: çizimi (x0, y0) noktasına göre f oranında ölçekle (pafta sığdırma; antet küçültme). Yazı yükseklikleri ve yarıçaplar da ölçeklenir.
  function olcekle(E, f, x0, y0) {
    var X = function (v) { return x0 + (v - x0) * f; }, Y = function (v) { return y0 + (v - y0) * f; };
    E.forEach(function (e) {
      if (e.t === 'L') { e.x1 = X(e.x1); e.x2 = X(e.x2); e.y1 = Y(e.y1); e.y2 = Y(e.y2); }
      else if (e.t === 'F') e.p = e.p.map(function (q) { return [X(q[0]), Y(q[1])]; });
      else { if (e.x != null) e.x = X(e.x); if (e.y != null) e.y = Y(e.y); if (e.cx != null) e.cx = X(e.cx); }
      ['r', 'w', 'h', 'wf'].forEach(function (k) { if (typeof e[k] === 'number' && e.t !== 'L' && e.t !== 'F') e[k] *= f; });
    });
    return E;
  }
  // ---------------------------------------------------------------- daire panosu tek hat şeması
  // Aynı panolar (aynı linyeler, aynı kolon kablosu) tek şemada gösterilir: "D-1, D-3, D-5"
  function tekHatGruplari(P, R) {
    var g = [], anah = {};
    R.aboneler.forEach(function (r, i) {
      var o = R.icmal[i], ab = P.aboneler[i] || {};
      var imza = JSON.stringify([o.kabloYazi, o.sigortaYazi, o.kar, o.faz, r.hatlar.map(function (h, j) { var gh = (r.girdiHatlar || [])[j] || {}; return [gh.aciklama, h.adet, h.guc, h.sigorta, h.egri, h.faz, h.linyeKesit]; }), (r.altlar || []).map(function (al, k) { return [al.ad, ((ab.altPanolar || [])[k] || {}).hatlar, al.besleme]; })]);
      if (anah[imza] == null) { anah[imza] = g.length; g.push({ i: i, adlar: [] }); }
      g[anah[imza]].adlar.push(ab.ad || o.ad);
    });
    return g;
  }
  function tekHatCiz(P, R, i, adlar, altK) {   // altK 'bara': sayaç çıkışındaki baralı pano (v205)
    var barP = altK === 'bara'; if (barP) altK = null;
    var E = [], ust_ = R.aboneler[i], altP = altK != null ? ust_.altlar[altK] : null, r = altP || (barP ? baraliPano(ust_, R.icmal[i]) : ust_), daireB = !altP && !barP && ust_.barali, o = R.icmal[i], A = R.ayar || {};
    var L = function (k, x1, y1, x2, y2, d) { E.push({ t: 'L', k: k, x1: x1, y1: y1, x2: x2, y2: y2, d: !!d }); };
    var B = function (k, x, y, w, h) { E.push({ t: 'R', k: k, x: x, y: y, w: w, h: h }); };
    var C = function (k, x, y, rr) { E.push({ t: 'C', k: k, x: x, y: y, r: rr }); };
    var F = function (k, pts) { E.push({ t: 'F', k: k, p: pts }); };
    var T = function (k, x, y, h, s2, rot) { if (s2 != null && String(s2).trim() !== '') E.push({ t: 'T', k: k, x: x, y: y, h: h, s: String(s2), rot: rot || 0 }); };
    var TC = function (k, cx, y, h, s2) { if (s2 != null && String(s2) !== '') E.push({ t: 'T', k: k, x: cx - yaziGen(s2, h) / 2, y: y, h: h, s: String(s2), rot: 0, al: 'c', cx: cx }); };
    var hat = r.hatlar.filter(function (h) { return (h.guc > 0 || h.sigorta) && !(daireB && h.barali); });
    var gh = barP ? r.hatlar.map(function (h) { return { aciklama: h.aciklamaYazi }; }) : altP ? ((((P.aboneler[i] || {}).altPanolar || [])[altK] || {}).hatlar || []) : (r.girdiHatlar || []);
    var sp = 11, n = Math.max(hat.length, 1), x0 = 30, W = n * sp, xg = 12, tri = altP ? !!altP.besleme.rst : o.faz !== 'Monofaze';
    // başlık
    var bas = barP ? 'BARALI PANO TEK HAT ŞEMASI' : altP && altP.barali ? 'ŞARJ PANOSU TEK HAT ŞEMASI' : altP ? 'ALT PANO TEK HAT ŞEMASI' : 'DAİRE PANOSU TEK HAT ŞEMASI', alt = adlar && adlar.length ? adlar.join(', ') : (o.ad || '');
    var genis = Math.max(x0 + W + 4, 90);
    TC('SEMA_BASLIK', genis / 2, 8, 2.6, bas); TC('SEMA_YAZI', genis / 2, 4, 1.8, alt + '   (' + (barP ? 'sayaç çıkışı' : altP ? (altP.barali ? (o.ad || '') + ' baralı panosundan' : (o.ad || '') + ' panosundan') : o.cins) + ', ' + (tri ? 'trifaze' : 'monofaze') + ')');
    // kolon girişi
    L('SEMA_HAT', xg, 0, xg, -10);
    if (altP) {
      T('SEMA_ETIKET', xg + 1.5, -3, 1.4, (altP.barali ? 'Baralı panodan (' : 'Daire panosundan (') + (o.ad || '') + '): ' + (tri ? '5x' : '3x') + String(altP.besleme.kesit).replace('.', ',') + ' mm²');
      T('SEMA_ETIKET', xg + 1.5, -5.3, 1.4, 'L = ' + Math.round(altP.mesafe || 0) + ' m,  ' + (tri ? '3x' : '1x') + altP.besleme.sigorta + ' A');
    } else {
      T('SEMA_ETIKET', xg + 1.5, -3, 1.4, (daireB ? 'Baralı panodan: ' : barP ? 'Sayaçtan: ' : 'Sayaç panosundan: ') + String(o.kabloYazi || '').replace(/^(\S+)/, '$1 mm²'));
      T('SEMA_ETIKET', xg + 1.5, -5.3, 1.4, (barP ? 'sayaç çıkışında, bara bölmesi mühürlü,  ' : 'L = ' + Math.round(o.L || 0) + ' m,  ') + (o.sigortaYazi || '') + ' A');
    }
    // kaçak akım koruma şalteri (dikey)
    var hs = hat.reduce(function (m, h) { return h.altPano ? m : Math.max(m, +h.sigorta || 0); }, 0);
    var sc_ = !altP && R.secicilik && R.secicilik.satirlar[i];
    var sig = o.sigorta || 0, ust = altP ? (+altP.besleme.sigorta || 0) : sc_ && sc_.pano ? sc_.pano : Math.min(sig || Infinity, Math.max(alti(sig), hs ? ustu(STD, hs + 1) : 0)), rc = ustu(tri ? RCD3 : RCD1, ust);
    if (barP) L('SEMA_HAT', xg, -10, xg, -14.2);   // baralı panoda ortak kaçak akım şalteri yok: her çıkış kendi panosunda korunur
    else {
    C('SEMA_SEMBOL', xg, -10.6, 0.56); C('SEMA_SEMBOL', xg, -13.6, 0.56);
    L('SEMA_SEMBOL', xg - 2.0, -11.3, xg, -13.05);
    L('SEMA_SEMBOL', xg - 1.0, -12.2, xg - 3.2, -12.2, 1);
    F('SEMA_SEMBOL', [[xg - 3.6, -11.5], [xg - 3.6, -12.9], [xg - 2.6, -12.2]]);
    T('SEMA_ETIKET', xg + 1.5, -11.6, 1.4, 'K.A.K.Ş. ' + (tri ? '4x' : '2x') + rc + ' A'); T('SEMA_ETIKET', xg + 1.5, -13.8, 1.4, altP ? '30 mA' : String(o.kar || '30mA').replace('mA', ' mA'));
    }
    L('SEMA_HAT', xg, -14.2, xg, -20);
    // bara
    var yB = -20;
    L('SEMA_HAT', xg, yB, x0 + W - sp / 2, yB);
    F('SEMA_HAT', [[xg, yB - 0.5], [x0 + W - sp / 2 + 1, yB - 0.5], [x0 + W - sp / 2 + 1, yB + 0.5], [xg, yB + 0.5]]);
    T('SEMA_ETIKET', xg - 8, yB - 0.6, 1.4, 'BARA');
    // linyeler
    hat.forEach(function (h, k) {
      var j = r.hatlar.indexOf(h), x = x0 + k * sp, rst = h.faz === 'RST' || h.fazGirilen === 'RST';
      var ac = h.altPano ? 'Alt pano ' + h.altPano.ad : ((gh[j] || {}).aciklama || '');
      L('SEMA_HAT', x, yB, x, yB - 4);
      // sigorta sembolü (kutu + çizik: üç fazlıda üç, monofazede bir)
      if (h.ana) L('SEMA_HAT', x, yB - 4, x, yB - 8.9); else {   // daire kolonu baradan doğrudan çıkar (sayaç önü sigortası ve daire girişi korur)
      B('SEMA_SEMBOL', x - 1.1, yB - 8.9, 2.2, 4.9); C('SEMA_SEMBOL', x, yB - 6.45, 1.0);
      (rst ? [-0.1, 0.5, 1.2] : [0.5]).forEach(function (q) { L('SEMA_KORUMA', x - 1.7, yB - 8.9 + q, x + 1.8, yB - 8.9 + q + 3.6); });
      T('SEMA_ETIKET', x - 1.6 - yaziGen((h.egri || 'B') + (h.sigorta || ''), 1.3), yB - 7.0, 1.3, (h.egri || 'B') + (h.sigorta || '')); }
      L('SEMA_HAT', x, yB - 8.9, x, yB - 30);
      F('SEMA_HAT', [[x - 0.7, yB - 30], [x + 0.7, yB - 30], [x, yB - 31.4]]);
      // dikey yazılar: solda kablo kesiti, sağda açıklama ve güç
      var kes = h.ana ? String(o.kabloYazi || '').replace(/^(\S+)/, '$1 mm²') : (rst ? '5x' : '3x') + String(h.linyeKesit || 2.5).replace('.', ',') + ' mm²';
      var sigH = function (t2, h0) { return Math.min(h0, h0 * 19 / yaziGen(t2, h0)); };   // sigorta ile ok arasına sığdır
      var acY = ac + '  ' + Math.round(h.guc || 0) + ' W';
      T('SEMA_ETIKET', x - 0.5, yB - 29.5, sigH(kes, 1.25), kes, 90);
      T('SEMA_YAZI', x + 1.9, yB - 29.5, sigH(acY, 1.3), acY, 90);
      TC('SEMA_YAZI', x, yB - 34, 1.4, 'L' + (j + 1));
      TC('SEMA_FAZ', x, yB - 36.4, 1.3, h.faz || '');
    });
    var Dr = daireB ? r.daire : r, f = Dr.faz || {};
    T('SEMA_YAZI', xg - 8, yB - 41, 1.6, 'Kurulu güç ' + Math.round(Dr.kurulu) + ' W' + (altP ? '' : '  ·  talep ' + Math.round(Dr.talep) + ' W') + '  ·  faz yükleri R ' + Math.round(f.R || 0) + ' / S ' + Math.round(f.S || 0) + ' / T ' + Math.round(f.T || 0) + ' W');
    return E;
  }
  // ---------------------------------------------------------------- sayaç panosu ön görünüşü (pano detayı, Ö: 1/10, ölçüler mm)
  // Bölmeler yukarıdan aşağı: P60 bara / klemens, P150 ana kompakt (varsa), her sayaç sırası için P150 sayaç + P150 sigorta.
  function panoCiz(P, R) {
    var E = [], A = R.ayar || {}, o = R.icmal, a = R.ana, k = 0.1, n = o.length;
    var L = function (x1, y1, x2, y2, kk, d) { E.push({ t: 'L', k: kk || 'SEMA_SEMBOL', x1: x1 * k, y1: y1 * k, x2: x2 * k, y2: y2 * k, d: !!d }); };
    var B = function (x, y, w, h, kk, d) { if (d) { L(x, y, x + w, y, kk, 1); L(x + w, y, x + w, y + h, kk, 1); L(x + w, y + h, x, y + h, kk, 1); L(x, y + h, x, y, kk, 1); } else E.push({ t: 'R', k: kk || 'SEMA_SEMBOL', x: x * k, y: y * k, w: w * k, h: h * k }); };
    var C = function (x, y, r) { E.push({ t: 'C', k: 'SEMA_SEMBOL', x: x * k, y: y * k, r: r * k }); };
    var T = function (x, y, h, s2, kk, rot) { if (s2 != null && String(s2) !== '') E.push({ t: 'T', k: kk || 'SEMA_YAZI', x: x * k, y: y * k, h: h, s: String(s2), rot: rot || 0 }); };
    var TC = function (cx, y, h, s2, kk) { if (s2 == null || String(s2) === '') return; var w = yaziGen(String(s2), h); E.push({ t: 'T', k: kk || 'SEMA_YAZI', x: cx * k - w / 2, y: y * k, h: h, s: String(s2), rot: 0, al: 'c', cx: cx * k }); };
    var sut = Math.max(1, Math.min(8, parseInt(A.panoSutun, 10) || Math.min(4, Math.ceil(Math.sqrt(Math.max(1, n)))))), sira = Math.max(1, Math.ceil(n / sut));
    // Sayaç bölmesi: üç fazlı/kombi sayaç azami ölçüsü 200 x 280 mm (TEDAŞ-MLZ/2017-062.B) + boşluk → 250 x 350 mm; sigorta bölmesi 150 mm
    var mx = 25, my = 45, pitch = 250, sayW = 200, sayH = 280, bolH = 350, sigH = 150, topH = 60, anaH = a.sigortaVar ? 150 : 0, rowH = bolH + sigH;
    var derin = Math.max(25, parseFloat(String(A.panoDerinlik || '').replace(',', '.')) || 25);
    var W = 2 * mx + sut * pitch, H = 2 * my + topH + anaH + sira * rowH, ic = W - 2 * mx;
    var ddx = derin * 10 * 0.5 * 0.866, ddy = derin * 10 * 0.5 * 0.5;      // derinlik: 30° eğik izdüşüm, yarı boy (kabinet izdüşüm; gerçek boy cephe ölçüsüne göre fazla uzun görünür)
    var Fp = function (pts) { E.push({ t: 'F', k: 'SEMA_DOLGU', p: pts.map(function (q) { return [q[0] * k, q[1] * k]; }) }); };
    Fp([[0, H], [W, H], [W + ddx, H + ddy], [ddx, H + ddy]]); Fp([[W, 0], [W + ddx, ddy], [W + ddx, H + ddy], [W, H]]);
    L(0, H, ddx, H + ddy, 'SEMA_HAT'); L(ddx, H + ddy, W + ddx, H + ddy, 'SEMA_HAT'); L(W, H, W + ddx, H + ddy, 'SEMA_HAT'); L(W + ddx, H + ddy, W + ddx, ddy, 'SEMA_HAT'); L(W, 0, W + ddx, ddy, 'SEMA_HAT');
    B(0, 0, W, H, 'SEMA_HAT');                                  // pano gövdesi (ön yüz)
    B(8, 8, W - 16, H - 16, 'SEMA_CERCEVE', true);              // kapak (kesikli)
    [0.25, 0.75].forEach(function (f) { B(W - 4, H * f - 25, 8, 50, 'SEMA_SEMBOL'); });   // menteşeler
    var y = H - my;
    var bolme = function (h, etiket) { B(mx, y - h, ic, h, 'SEMA_SEMBOL'); T(mx + 4, y - 14, 1.15, etiket, 'SEMA_ETIKET'); C(mx + 9, y - h / 2, 4); y -= h; return y; };
    // P60: bara / klemens
    bolme(topH, 'P60');
    for (var q = 0; q < 6; q++) B(mx + 40 + q * 18, y + 18, 12, 24, 'SEMA_SEMBOL');
    // bölmeye sığdırılan yazı: önce iki satıra böler, yine sığmazsa küçültür (x, avail mm; y satır tabanı mm)
    var sigT = function (x, y, hMax, metin, avail, kk, satirlar) {
      var sat = satirlar || [metin], w = function (l) { return Math.max.apply(null, l.map(function (q) { return yaziGen(q, hMax) / k; })); };
      if (!satirlar && w(sat) > avail && metin.indexOf(' ') > 0) { var p = metin.split(' '), en = null; for (var j = 1; j < p.length; j++) { var l2 = [p.slice(0, j).join(' '), p.slice(j).join(' ')]; if (!en || w(l2) < w(en)) en = l2; } sat = en; }
      var h = Math.min(hMax, hMax * avail / w(sat)), ad = h / k * 1.35;
      sat.forEach(function (q, j) { T(x, y + (sat.length - 1) * ad / 2 - j * ad, h, q, kk); });
    };
    sigT(mx + 40 + 6 * 18 + 6, y + 26, 1.25, 'Bara / klemens', ic - (40 + 6 * 18 + 6) - 8);
    // ana kompakt + KAR
    if (anaH) {
      bolme(anaH, 'P150');
      var dar = ic < 640, kx = mx + (dar ? 22 : 40), ky = y + 22, kw = dar ? 56 : 70, rw = dar ? 36 : 44, rx = kx + kw + (dar ? 8 : 12), tx = rx + rw + (dar ? 8 : 10);
      B(kx, ky, kw, 86, 'SEMA_KORUMA'); L(kx + kw / 2, ky + 22, kx + kw / 2, ky + 62, 'SEMA_KORUMA'); B(kx + kw / 2 - 10, ky + 52, 20, 12, 'SEMA_KORUMA');
      TC(kx + kw / 2, ky + 96, 1.3, a.sigortaYazi + ' A', 'SEMA_YAZI');
      B(rx, ky, rw, 86, 'SEMA_SEMBOL'); TC(rx + rw / 2, ky + 38, 1.15, 'KAR'); if (dar) TC(rx + rw / 2, ky + 18, Math.min(1.0, (rw - 6) * k / (yaziGen(String(a.kar || ''), 1) || 1)), a.kar, 'SEMA_YAZI'); else TC(rx + rw / 2, ky + 96, 1.15, a.kar, 'SEMA_YAZI');
      var yerA = mx + ic - tx - 6;
      sigT(tx, ky + 58, 1.3, '', yerA, 'SEMA_YAZI', a.tip === 'YKŞ' ? (dar ? ['Ana YKŞ', '(kompakt + KAR)'] : ['Ana YKŞ (kompakt şalter + kaçak akım)']) : a.tip === 'C otomat' ? (dar ? ['Ana C otomat', '+ KAR'] : ['Ana C otomatik sigorta + kaçak akım rölesi']) : (dar ? ['Ana kompakt', '+ KAR'] : ['Ana kompakt şalter + kaçak akım rölesi']));
      sigT(tx, ky + 26, 1.15, (a.kA || A.anaKA || '') + (dar ? '' : ' kesme kapasitesi'), yerA, 'SEMA_ETIKET');
    }
    // sayaç sıraları
    for (var r = 0; r < sira; r++) {
      var yS = bolme(bolH, 'P' + bolH), yF;
      for (var c = 0; c < sut; c++) {
        var i = r * sut + c; if (i >= n) break;
        var ab = o[i], cx = mx + pitch * c + pitch / 2, tri = ab.faz !== 'Monofaze', y0 = yS + (bolH - sayH) / 2, pro = ab.akilli === 'PRO';
        // sayaç (her bölme üç fazlı/kombi azami ölçüde)
        // sayaç: gövde, ön yüz (ekran, abone no, LED'ler, optik port), klemens kapağı ve akım değeri
        var sx0 = cx - sayW / 2, Fk = function (kk, x, y, w, h) { E.push({ t: 'F', k: kk, p: [[x * k, y * k], [(x + w) * k, y * k], [(x + w) * k, (y + h) * k], [x * k, (y + h) * k]] }); };
        B(sx0, y0, sayW, sayH, 'SEMA_KORUMA');                                   // gövde
        B(sx0 + 14, y0 + 78, sayW - 28, sayH - 92, 'SEMA_KORUMA');              // ön yüz
        B(cx - 32, y0 + sayH - 52, 64, 22, 'SEMA_KORUMA');                       // ekran
        var adH = Math.min(2.6, 2.6 * ((sayW - 50) * k) / (yaziGen(String(ab.ad), 2.6) || 1));
        TC(cx, y0 + 150, adH, ab.ad, 'SEMA_ETIKET');                              // abone no
        Fk('SEMA_KORUMA', sx0 + 30, y0 + 92, 12, 14); Fk('SEMA_ETIKET', sx0 + 44, y0 + 92, 12, 14);   // LED'ler
        C(sx0 + sayW - 44, y0 + 100, 13);                                        // optik port
        [[sx0 + 8, 1], [sx0 + sayW - 8, -1]].forEach(function (q) { L(q[0], y0 + 66, q[0] + q[1] * 10, y0 + 66, 'SEMA_KORUMA'); });   // klemens kapağı işaretleri
        TC(cx, y0 + 18, 1.3, sayacEtiket(ab, tri), 'SEMA_ETIKET');
        if (i === 0) {   // sayaç ölçüleri
          var dy = y0 + sayH + 10; L(cx - sayW / 2, dy, cx + sayW / 2, dy, 'SEMA_HAT'); L(cx - sayW / 2, dy - 8, cx - sayW / 2, dy + 8, 'SEMA_HAT'); L(cx + sayW / 2, dy - 8, cx + sayW / 2, dy + 8, 'SEMA_HAT');
          TC(cx, dy + 3, 1.3, String(sayW), 'SEMA_ETIKET');
          var dx = cx + sayW / 2 + 12; L(dx, y0, dx, y0 + sayH, 'SEMA_HAT'); L(dx - 8, y0, dx + 8, y0, 'SEMA_HAT'); L(dx - 8, y0 + sayH, dx + 8, y0 + sayH, 'SEMA_HAT');
          T(dx + 17, y0 + sayH / 2 - yaziGen(String(sayH), 1.3) / 2 / k, 1.3, String(sayH), 'SEMA_ETIKET', 90);
        }
      }
      yF = bolme(sigH, 'P' + sigH);
      for (var c2 = 0; c2 < sut; c2++) {
        var i2 = r * sut + c2; if (i2 >= n) break;
        var ab2 = o[i2], cx2 = mx + pitch * c2 + pitch / 2, kut = ab2.faz !== 'Monofaze' ? 3 : 1, bw = 18;
        var gw = kut * bw + 16, x0 = cx2 - gw / 2;
        // sigorta: gövde, kutuplar (tetik pencereli), alt kırmızı bant
        B(x0, yF + 38, gw, 60, 'SEMA_KORUMA'); L(x0, yF + 82, x0 + gw, yF + 82, 'SEMA_KORUMA');
        for (var m = 0; m < kut; m++) { var px = x0 + 8 + m * bw; B(px + 2, yF + 56, bw - 4, 18, 'SEMA_KORUMA'); B(px + 6, yF + 60, bw - 12, 10, 'SEMA_SEMBOL'); }
        E.push({ t: 'F', k: 'SEMA_KORUMA', p: [[(x0 + 8) * k, (yF + 42) * k], [(x0 + gw - 8) * k, (yF + 42) * k], [(x0 + gw - 8) * k, (yF + 48) * k], [(x0 + 8) * k, (yF + 48) * k]] });
        TC(cx2, yF + 106, 1.25, (ab2.sigortaYazi || '').replace(/^1x/, '') + ' A', 'SEMA_ETIKET'); TC(cx2, yF + 18, 1.15, ab2.ad, 'SEMA_ETIKET');
      }
    }
    // ölçüler (mm)
    var olcuY = H + ddy + 30; L(0, olcuY, W, olcuY, 'SEMA_HAT'); L(0, H + 8, 0, olcuY + 8, 'SEMA_HAT'); L(W, H + 8, W, olcuY + 8, 'SEMA_HAT');
    [[0, 1], [W, -1]].forEach(function (q2) { E.push({ t: 'F', k: 'SEMA_HAT', p: [[q2[0] * k, olcuY * k], [(q2[0] + q2[1] * 22) * k, (olcuY + 6) * k], [(q2[0] + q2[1] * 22) * k, (olcuY - 6) * k]] }); });
    TC(W / 2, olcuY + 9, 2.6, String(W), 'SEMA_YAZI');
    var olcuX = -28; L(olcuX, 0, olcuX, H, 'SEMA_HAT'); L(-8, 0, olcuX - 8, 0, 'SEMA_HAT'); L(-8, H, olcuX - 8, H, 'SEMA_HAT');
    [[0, 1], [H, -1]].forEach(function (q2) { E.push({ t: 'F', k: 'SEMA_HAT', p: [[olcuX * k, q2[0] * k], [(olcuX + 6) * k, (q2[0] + q2[1] * 22) * k], [(olcuX - 6) * k, (q2[0] + q2[1] * 22) * k]] }); });
    T(olcuX - 9, H / 2 - yaziGen(String(H), 2.6) / 2 / k, 2.6, String(H), 'SEMA_YAZI', 90);
    // başlık ve not
    var bas = 'SAYAÇ PANOSU ÖN GÖRÜNÜŞÜ';
    E.push({ t: 'T', k: 'SEMA_TBASLIK', x: W / 2 * k - yaziGen(bas, 2.4) / 2, y: (H + ddy + 92) * k, h: 2.4, s: bas, rot: 0, al: 'c', cx: W / 2 * k });
    var oDim = function (a1, a2, nx, ny, off, metin, h, kk, rot) {
      var p1 = [a1[0] + nx * off, a1[1] + ny * off], p2 = [a2[0] + nx * off, a2[1] + ny * off];
      L(a1[0] + nx * 6, a1[1] + ny * 6, p1[0] + nx * 8, p1[1] + ny * 8, 'SEMA_HAT'); L(a2[0] + nx * 6, a2[1] + ny * 6, p2[0] + nx * 8, p2[1] + ny * 8, 'SEMA_HAT');
      L(p1[0], p1[1], p2[0], p2[1], kk || 'SEMA_HAT');
      var ux = (p2[0] - p1[0]), uy = (p2[1] - p1[1]), ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
      [[p1, 1], [p2, -1]].forEach(function (q) { E.push({ t: 'F', k: kk || 'SEMA_HAT', p: [[q[0][0] * k, q[0][1] * k], [(q[0][0] + q[1] * (ux * 16 - uy * 5)) * k, (q[0][1] + q[1] * (uy * 16 + ux * 5)) * k], [(q[0][0] + q[1] * (ux * 16 + uy * 5)) * k, (q[0][1] + q[1] * (uy * 16 - ux * 5)) * k]] }); });
      var ofs = rot === 30 ? 16 : 10, mxp = (p1[0] + p2[0]) / 2 + nx * ofs, myp = (p1[1] + p2[1]) / 2 + ny * ofs, tw = yaziGen(metin, h) / k;
      if (ny < -0.5) { mxp = (p1[0] + p2[0]) / 2; myp = (p1[1] + p2[1]) / 2 - 10 - h / k; }
      if (rot === 30) { rot = 0; ux = 1; uy = 0; mxp = Math.max(p1[0], p2[0]) + 14 + tw / 2; myp = (p1[1] + p2[1]) / 2 - h / k / 2; }
      E.push({ t: 'T', k: kk === 'SEMA_KORUMA' ? 'SEMA_KORUMA' : 'SEMA_YAZI', x: (mxp - ux * tw / 2) * k, y: (myp - uy * tw / 2) * k, h: h, s: metin, rot: rot || 0 });
    };
    oDim([W, 0], [W + ddx, ddy], 0.5, -0.866, 40, String(Math.round(derin * 10)), 2.8, 'SEMA_KORUMA', 30);
    // ---- notlar (büyük; derinlik vurgulu)
    var ak = R.akilli || { pro: 0, eko: 0 }, sagUc = W + ddx + 40, ortaX = (sagUc - 40) / 2;
    var vurgu = 'PANO DERİNLİĞİ ' + derin + ' cm (EN AZ 25 cm)';
    var hV = Math.min(3.2, 3.2 * Math.max(sagUc * k, 120) / yaziGen(vurgu, 3.2));
    var notY = -130;
    E.push({ t: 'T', k: 'SEMA_KORUMA', x: ortaX * k - yaziGen(vurgu, hV) / 2, y: notY * k - hV, h: hV, s: vurgu, rot: 0, al: 'c', cx: ortaX * k });
    var notlar = [n + ' sayaç (' + ak.pro + ' Akıllı Sayaç PRO, ' + ak.eko + ' EKO) · ' + sut + ' sütun x ' + sira + ' sıra · ölçüler mm · Ö: 1/10',
      'Sayaç bölmeleri üç fazlı/kombi sayaç azami ölçüsüne (200 x 280 mm, TEDAŞ-MLZ/2017-062.B) göre ' + pitch + ' x ' + bolH + ' mm boyutlandırılmıştır.',
      (A.panoYer ? 'Yeri: ' + (A.panoKat || 'Zemin') + (/kat/i.test(A.panoKat || 'Zemin') ? '' : ' kat') + ', ' + A.panoYer + ' · ' : '') + 'Kablo Bacası ve Enerji Odası Esasları gereği pano derinliği en az 25 cm olacaktır.',
      n >= 4 ? 'EKO sayaçlar PRO sayaç üzerinden haberleşir (' + n + ' / 11 yukarı yuvarlanır = ' + ak.pro + ' PRO; EPDK Akıllı Sayaç Usul ve Esasları, RG 05.12.2025/33098).' : 'EPDK Akıllı Sayaç Usul ve Esasları (RG 05.12.2025/33098).'];
    var notW = Math.max.apply(null, notlar.map(function (q) { return yaziGen(q, 2.0); })), notH = Math.min(2.0, 2.0 * Math.max(sagUc * k, 120) / notW);
    notlar.forEach(function (q, j) { TC(ortaX, notY - hV / k - 40 - j * notH / k * 1.9, notH, q, 'SEMA_YAZI'); });
    // daire panoları (ön görünüş, modül sayısı): her farklı pano bir kez
    var gx = W + ddx + 120, gy = H;
    // tek pano ön görünüşü: kaçak akım şalteri + linye sigortaları raylara dizilir
    var panoOn = function (x0, ust, hatlar, tri, kar, baslik, bara) {
      var mod = (bara ? [] : [{ w: tri ? 4 : 2, kak: true }]).concat(hatlar.filter(function (h) { return h.guc > 0; }).map(function (h) { return { w: h.faz === 'RST' || h.altPano && h.faz === 'RST' ? 3 : 1, s: h.sigorta }; }));
      var top = mod.reduce(function (s2, q2) { return s2 + q2.w; }, 0), ms = 18, rayMax = 18;
      var raylar = [[]], dolu = 0; mod.forEach(function (q2) { if (dolu + q2.w > rayMax && raylar[raylar.length - 1].length) { raylar.push([]); dolu = 0; } raylar[raylar.length - 1].push(q2); dolu += q2.w; });
      var enGen = Math.max.apply(null, raylar.map(function (ry) { return ry.reduce(function (s2, q2) { return s2 + q2.w; }, 0); }));
      var pw = Math.max(160, enGen * ms + 50), rh = 90, ph = 40 + raylar.length * rh, y0 = ust - ph;
      B(x0, y0, pw, ph, 'SEMA_HAT'); B(x0 + 10, y0 + 10, pw - 20, ph - 20, 'SEMA_SEMBOL');
      raylar.forEach(function (ry, ri) {
        var yc = y0 + ph - 20 - rh / 2 - ri * rh, xx = x0 + 25;
        L(x0 + 15, yc, x0 + pw - 15, yc, 'SEMA_CERCEVE');
        ry.forEach(function (q2) {
          var w2 = q2.w * ms; B(xx, yc - 27, w2, 54, q2.kak ? 'SEMA_KORUMA' : 'SEMA_SEMBOL');
          L(xx + w2 / 2, yc - 2, xx + w2 / 2, yc + 14, q2.kak ? 'SEMA_KORUMA' : 'SEMA_SEMBOL');
          TC(xx + w2 / 2, yc - 22, 0.75, q2.kak ? 'KAK' : String(q2.s || ''), q2.kak ? 'SEMA_KORUMA' : 'SEMA_YAZI');
          xx += w2;
        });
      });
      T(x0, y0 + ph + 10, 1.3, baslik, 'SEMA_TBASLIK');
      var alt = top + ' modül · ' + (bara ? 'bakır bara + ' + mod.length + ' şarj çıkışı · ' : kar + ' kaçak akım + ' + (mod.length - 1) + ' linye · ') + pw + ' x ' + ph + ' mm';
      T(x0, y0 - 18, 1.15, alt, 'SEMA_ETIKET');
      return { w: Math.max(pw, yaziGen(alt, 1.15) / k + 10, yaziGen(baslik, 1.3) / k + 10), h: ph, y0: y0 };
    };
    // daire panoları ve alt panoları (ön görünüş, modül sayısı): her farklı pano bir kez; alt panolar daire panosunun sağında
    tekHatGruplari(P, R).slice(0, 6).forEach(function (g) {
      var rr = R.aboneler[g.i], oo = R.icmal[g.i], tri = oo.faz !== 'Monofaze' || rr.hatlar.some(function (h) { return h.faz === 'RST'; });
      var adl = g.adlar.length > 3 ? g.adlar.slice(0, 3).join(', ') + ' …' : g.adlar.join(', ');
      var p0 = panoOn(gx, gy, rr.hatlar.filter(function (h) { return !(rr.barali && h.barali); }), tri, oo.kar, 'DAİRE PANOSU · ' + adl), xs = gx + p0.w + 60, enAlt = p0.y0;
      if (rr.barali) { var pb = panoOn(xs, gy, rr.hatlar.filter(function (h) { return h.barali; }), tri, '', 'BARALI PANO (sayaç çıkışı, bara bölmesi mühürlü) · ' + adl, true); xs += pb.w + 60; enAlt = Math.min(enAlt, pb.y0); }
      (rr.altlar || []).forEach(function (al) {
        var at = !!(al.besleme && al.besleme.rst) || (al.hatlar || []).some(function (h) { return h.faz === 'RST'; });
        var pa = panoOn(xs, gy, al.hatlar || [], at, '30mA', (al.barali ? 'ŞARJ PANOSU · ' : 'ALT PANO · ') + (al.ad || '') + (al.kat ? ' (' + al.kat + ')' : ''));
        xs += pa.w + 60; enAlt = Math.min(enAlt, pa.y0);
      });
      gy = enAlt - 70;
    });
    return E;
  }
  function tekHatlar(P, R) {
    var l = [];
    tekHatGruplari(P, R).forEach(function (g) {
      if (R.aboneler[g.i].barali) l.push({ adlar: g.adlar, bara: true, E: tekHatCiz(P, R, g.i, g.adlar, 'bara') });
      l.push({ adlar: g.adlar, E: tekHatCiz(P, R, g.i, g.adlar) });
      (R.aboneler[g.i].altlar || []).forEach(function (al, k) { l.push({ adlar: [al.ad], alt: true, E: tekHatCiz(P, R, g.i, [al.ad], k) }); });
    });
    return l;
  }


  // ---------------------------------------------------------------- revizyon tablosu (Başvuru takibindeki "ret / revizyon" kayıtlarından)
  function revTablosu(E, P) {
    var ol = ((P && P.takip && P.takip.olaylar) || []).filter(function (o) { return o.tur === 'ret'; });
    if (!ol.length) return false;
    var L = function (x1, y1, x2, y2, k) { E.push({ t: 'L', k: k || 'SEMA_TABLO', x1: x1, y1: y1, x2: x2, y2: y2 }); };
    var T = function (x, y, h, s2, b, k) { E.push({ t: 'T', k: k || 'SEMA_YAZI', x: x, y: y, h: h, s: s2, rot: 0, b: !!b }); };
    var W = [12, 24, 104], X = [0, 12, 36, 140], rh = 5.2, y = 0;
    T(0, 2.2, 2.2, 'REVİZYONLAR', true, 'SEMA_BASLIK');
    var bas = ['REV.', 'TARİH', 'AÇIKLAMA'];
    var satirlar = ol.map(function (o, i) {
      var m = String(o.metin || '').split(/\r?\n/).map(function (t) { return t.trim(); }).filter(Boolean);
      var ac = m.length ? 'SEDAŞ notları düzeltildi: ' + m.join('; ') : 'SEDAŞ revizyon talebi doğrultusunda düzeltildi';
      var parca = [], cur = '';
      ac.split(' ').forEach(function (w) { if (yaziGen(cur + ' ' + w, 1.5) > W[2] - 3 && cur) { parca.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; });
      if (cur) parca.push(cur);
      return { no: String(i + 1), tarih: o.tarih || '', satir: parca.slice(0, 4) };
    });
    var top = rh + satirlar.reduce(function (s2, q) { return s2 + Math.max(1, q.satir.length) * rh; }, 0);
    L(0, y, X[3], y); L(0, y - top, X[3], y - top); X.forEach(function (x) { L(x, y, x, y - top); });
    bas.forEach(function (b, k) { T(X[k] + 1.2, y - rh + 1.6, 1.6, b, true); });
    y -= rh; L(0, y, X[3], y);
    satirlar.forEach(function (q) {
      var h = Math.max(1, q.satir.length) * rh;
      T(X[0] + 1.2, y - rh + 1.6, 1.5, q.no); T(X[1] + 1.2, y - rh + 1.6, 1.5, q.tarih);
      q.satir.forEach(function (t, j) { T(X[2] + 1.2, y - rh * (j + 1) + 1.6, 1.5, t); });
      y -= h; L(0, y, X[3], y);
    });
    return true;
  }
  // ---------------------------------------------------------------- KOMPANZASYON TEK HAT ŞEMASI (yalnız kompanzasyon gerekli olan projelerde)
  // Örnek SEDAŞ projesindeki düzen: AT (akım trafosu) + röle + cosφ ölçüsü, 3x…A TMŞ ile beslenen kompanzasyon barası, her kademede otomat → kontaktör → kondansatör.
  // Hesap motoru değişmez: kademe kVAr değerleri R.komp'tan gelir; koruma / kesit seçimi yalnız çizim için burada yapılır.
  function kompTekHatCiz(P, R) {
    var K = R.komp; if (!K || !K.gerekli || !K.kademeler || !K.kademeler.length) return null;
    var E = [], AY = R.ayar || {}, U = AY.U3 || 400, sp = 12, x0 = 34, xg = 12, yB = -22;
    // kademe listesi: trifaze kondansatörler; "karma" yapıda ek olarak 3 monofaze kondansatör (L1-L2-L3) ve SVC sürücüsüne bağlı 3 monofaze şönt reaktör
    var adimlar = K.kademeler.map(function (q) { return { q: q, tip: 'tri' }; });
    var karma = K.karma === true || (K.karma === undefined && String(AY.kompYapi) === '1'), qm = +AY.kompMono > 0 ? +AY.kompMono : 0.83, qr = +AY.kompReaktor > 0 ? +AY.kompReaktor : 1.5;
    var svc = K.svc === true || (K.svc === undefined && String(AY.kompYapi) === '1');
    if (karma) ['L1', 'L2', 'L3'].forEach(function (f) { adimlar.push({ q: qm, tip: 'mono', faz: f }); });
    if (svc) ['L1', 'L2', 'L3'].forEach(function (f) { adimlar.push({ q: qr, tip: 'reak', faz: f }); });
    var n = adimlar.length;
    var L = function (k, x1, y1, x2, y2, d) { E.push({ t: 'L', k: k, x1: x1, y1: y1, x2: x2, y2: y2, d: !!d }); };
    var B = function (k, x, y, w, h) { E.push({ t: 'R', k: k, x: x, y: y, w: w, h: h }); };
    var C = function (k, x, y, rr) { E.push({ t: 'C', k: k, x: x, y: y, r: rr }); };
    var F = function (k, pts) { E.push({ t: 'F', k: k, p: pts }); };
    var T = function (k, x, y, h, s2, rot) { if (s2 != null && String(s2).trim() !== '') E.push({ t: 'T', k: k, x: x, y: y, h: h, s: String(s2), rot: rot || 0 }); };
    var TC = function (k, cx, y, h, s2) { if (s2 != null && String(s2) !== '') E.push({ t: 'T', k: k, x: cx - yaziGen(s2, h) / 2, y: y, h: h, s: String(s2), rot: 0, al: 'c', cx: cx }); };
    var v1 = function (x) { return String(Math.round(x * 10) / 10).replace('.', ','); }, v2 = function (x) { return String(Math.round(x * 100) / 100).replace('.', ','); };
    // Bakır PVC kablo, boru içinde (referans yöntem B), üç yüklü iletken: 2,5 mm² 21 A ... 70 mm² 171 A (BS 7671 Tablo 4D1A / IEC 60364-5-52). Kondansatör kablosu en az 2,5 mm².
    var KABLO = [[2.5, 21], [4, 28], [6, 36], [10, 50], [16, 68], [25, 89], [35, 110], [50, 134], [70, 171], [95, 207]];
    var kesitBul = function (I) { for (var i = 0; i < KABLO.length; i++) if (KABLO[i][1] >= I - 1e-9) return '3x' + String(KABLO[i][0]).replace('.', ','); return '3x120'; };
    var KONT = [9, 12, 18, 25, 32, 40, 50, 65, 80];
    // Besleme: Iq = Qk/(√3·U). Termik ayar 1,3–1,5 x In (kondansatör 1,3 x In sürekli akıma dayanır); seçilen 1,5 x In. Kablo hem 1,43 x In hem koruma akımını taşımalı.
    var Iq = (K.Qk + (karma ? 3 * qm : 0)) * 1000 / (Math.sqrt(3) * U), tms = ustu(STD, 1.43 * Iq), besKes = kesitBul(Math.max(tms, 1.43 * Iq)) + ' mm² NYY', SC = K.sec || null; if (SC) { tms = SC.tms; besKes = SC.besKes; }
    var genis = Math.max(x0 + n * sp + 6, 100);
    TC('SEMA_BASLIK', genis / 2, 14, 2.6, 'KOMPANZASYON TEK HAT ŞEMASI');
    TC('SEMA_YAZI', genis / 2, 10, 1.7, 'Qk = ' + v1(K.Qk) + ' kVAr  (Qc = ' + v1(K.Qc) + ' kVAr)  ·  ' + n + ' kademeli reaktif güç rölesi' + (karma || svc ? ' (' + (karma ? 'monofaze kondansatör' : '') + (karma && svc ? ' + ' : '') + (svc ? 'şönt reaktör / SVC' : '') + ')' : '') + '  ·  AT ' + K.ctPrimer + '/5 A' + (K.tip ? '  ·  ' + K.tip : ''));
    // ana pano barası + akım trafosu (besleme hattı üzerinde)
    L('SEMA_HAT', xg - 8, 0, xg + 34, 0); T('SEMA_ETIKET', xg - 8, 1.2, 1.4, 'ANA PANO BARASI');
    L('SEMA_HAT', xg, 0, xg, -3);
    C('SEMA_SEMBOL', xg, -4.2, 1.2); C('SEMA_SEMBOL', xg, -5.4, 1.2);
    L('SEMA_HAT', xg, -6.6, xg, -8);
    T('SEMA_ETIKET', xg + 2.2, -2.3, 1.3, 'AT ' + K.ctPrimer + '/5 A'); T('SEMA_ETIKET', xg + 2.2, -3.9, 1.3, '10 VA  Cl:1');
    // AT sekonderi → röle ve cosφ
    L('SEMA_FAZ', xg + 1.2, -4.8, xg + 14, -4.8, true); L('SEMA_FAZ', xg + 14, -4.8, xg + 14, -9, true);
    B('SEMA_SEMBOL', xg + 10, -13.6, 9, 4.6); TC('SEMA_YAZI', xg + 14.5, -12, 1.6, 'Röle');
    L('SEMA_FAZ', xg + 19, -4.8, xg + 24, -4.8, true); L('SEMA_FAZ', xg + 24, -4.8, xg + 24, -9, true);
    B('SEMA_SEMBOL', xg + 20.5, -13.6, 9, 4.6); TC('SEMA_YAZI', xg + 25, -12, 1.6, 'Cos φ');
    // 3 kutuplu şalter (TMŞ)
    L('SEMA_HAT', xg, -8, xg, -10.6); C('SEMA_SEMBOL', xg, -10.9, 0.3); L('SEMA_SEMBOL', xg, -11.2, xg - 1.1, -13.9); L('SEMA_SEMBOL', xg - 1.1, -13.9, xg - 1.1, -14.4);
    L('SEMA_HAT', xg, -14.4, xg, yB);
    var tA = '3x' + tms + ' A TMŞ'; T('SEMA_ETIKET', xg - 2.6 - yaziGen(tA, 1.4), -10.6, 1.4, tA); T('SEMA_ETIKET', xg - 2.6 - yaziGen(besKes, 1.3), -13.4, 1.3, besKes);
    // kompanzasyon barası
    L('SEMA_HAT', xg, yB, x0 + (n - 1) * sp + 4, yB);
    F('SEMA_HAT', [[xg, yB - 0.5], [x0 + (n - 1) * sp + 4, yB - 0.5], [x0 + (n - 1) * sp + 4, yB + 0.5], [xg, yB + 0.5]]);
    T('SEMA_ETIKET', x0 - 1, yB + 1.6, 1.4, (Iq > 100 ? '30x5' : '25x3') + ' Cu  ·  ' + U + '/' + Math.round(U / Math.sqrt(3)) + ' V');
    // kademeler
    var nreak = 0, svcXa = null, svcXb = null;
    adimlar.forEach(function (ad, k) {
      var q = ad.q, tri = ad.tip === 'tri', rk = ad.tip === 'reak';
      var x = x0 + k * sp, Ik = tri ? q * 1000 / (Math.sqrt(3) * U) : q * 1000 / (U / Math.sqrt(3)), ot = ustu(STD, ((R.ayar || {}).kompSigK || 1.7) * Ik), kt = ustu(KONT, 1.5 * Ik), kb = kesitBul(Math.max(ot, 1.43 * Ik)); if (!tri) kb = kb.replace('3x', '2x'); if (SC && SC.kad[k]) { ot = SC.kad[k].ot; kt = SC.kad[k].kt; kb = SC.kad[k].kb; }
      L('SEMA_HAT', x, yB, x, yB - 4);
      B('SEMA_SEMBOL', x - 1.14, yB - 8.9, 2.43, 4.93); C('SEMA_SEMBOL', x + 0.08, yB - 6.45, 1.22);
      (tri ? [-0.14, 0.48, 1.26] : [0.48]).forEach(function (o) { L('SEMA_KORUMA', x - 1.86, yB - 8.9 + o, x + 2.01, yB - 8.9 + o + 3.91); });
      var sg = (tri ? '3x' : '1x') + ot + 'A'; T('SEMA_ETIKET', x - 2.7 - yaziGen(sg, 1.3), yB - 6.9, 1.3, sg);
      L('SEMA_HAT', x, yB - 8.9, x, yB - 15);
      if (rk) {
        nreak++; if (svcXa === null) svcXa = x - 3; svcXb = x + 3;
        L('SEMA_HAT', x, yB - 15, x, yB - 17); L('SEMA_HAT', x, yB - 22, x, yB - 31.5);
        T('SEMA_ETIKET', x + 1.4, yB - 25, 1.2, 'R' + nreak + ' (' + ad.faz + ')');
        T('SEMA_ETIKET', x - 1.6, yB - 30.6, 1.1, kb + ' NYAF', 90);
        B('SEMA_SEMBOL', x - 1.5, yB - 33.6, 3, 2.1); TC('SEMA_YAZI', x, yB - 32.9, 1.2, 'L');
        L('SEMA_HAT', x, yB - 33.6, x, yB - 35);
        TC('SEMA_YAZI', x, yB - 37, 1.4, v2(q) + ' kVAr'); TC('SEMA_YAZI', x, yB - 39.6, 1.3, 'ŞR' + nreak);
        return;
      }
      // kontaktör kontağı + bobin
      L('SEMA_SEMBOL', x, yB - 15, x, yB - 16.6); L('SEMA_SEMBOL', x - 0.2, yB - 16.6, x + 1.2, yB - 19.6); L('SEMA_SEMBOL', x, yB - 19.6, x, yB - 21);
      C('SEMA_SEMBOL', x, yB - 16.6, 0.3); C('SEMA_SEMBOL', x, yB - 19.6, 0.3);
      B('SEMA_SEMBOL', x - 4.4, yB - 19.2, 2.4, 1.8); L('SEMA_SEMBOL', x - 2, yB - 18.3, x + 0.6, yB - 18.3, true);
      var kAd = 'K' + (k + 1) + (tri ? '' : ' (' + ad.faz + ')'); T('SEMA_ETIKET', Math.min(x - 5.2, x - 0.7 - yaziGen(kAd, 1.2)), yB - 16.4, 1.2, kAd);   /* faz adı hattın üstüne binmez */ T('SEMA_ETIKET', SC ? x - 3.2 - yaziGen(kt, 1.1) : x - 5.2, yB - 22.4, SC ? 1.1 : 1.2, SC ? kt : kt + 'A'); if (K.p && tri) { B('SEMA_SEMBOL', x - 1, yB - 26.4, 2, 2.6); T('SEMA_ETIKET', x + 1.5, yB - 25.6, 1.1, '%' + v1(K.p * 100)); }
      L('SEMA_HAT', x, yB - 21, x, yB - 31.5);
      T('SEMA_ETIKET', x - 1.6, yB - 30.6, 1.1, kb + ' NYAF', 90);
      // kondansatör
      L('SEMA_SEMBOL', x - 1.5, yB - 31.5, x + 1.5, yB - 31.5); L('SEMA_SEMBOL', x - 1.5, yB - 32.7, x + 1.5, yB - 32.7);
      L('SEMA_HAT', x, yB - 32.7, x, yB - 34);
      TC('SEMA_YAZI', x, yB - 37, 1.4, v2(q) + ' kVAr'); TC('SEMA_YAZI', x, yB - 39.6, 1.3, 'C' + (k + 1) + (tri ? '' : ' (' + ad.faz + ')'));
      var kd = tri && K.kondansator && K.kondansator[k]; if (kd && kd.length > 1) TC('SEMA_ETIKET', x, yB - 42, 1, '(' + kd.map(function (z) { return v2(z); }).join('+') + ')');
    });
    if (svcXa !== null) { B('SEMA_SEMBOL', svcXa, yB - 22, svcXb - svcXa, 5); TC('SEMA_YAZI', (svcXa + svcXb) / 2, yB - 20.2, 1.4, 'SVC SÜRÜCÜ  ' + v1(3 * qr) + ' kVAr endüktif'); }
    var xa = x0 - 3, xb = x0 + (n - 1) * sp + 3, yO = yB - 45;
    var xm = (xa + xb) / 2, hw = yaziGen('O T O M A T İ K', 1.5) / 2 + 2;
    L('SEMA_ETIKET', xa, yO, xm - hw, yO); L('SEMA_ETIKET', xm + hw, yO, xb, yO); L('SEMA_ETIKET', xa, yO, xa, yO + 1.5); L('SEMA_ETIKET', xb, yO, xb, yO + 1.5);
    TC('SEMA_ETIKET', xm, yO - 0.6, 1.5, 'O T O M A T İ K');
    T('SEMA_YAZI', xg - 8, yO - 6, 1.5, 'Toplam kondansatör gücü ' + v1(K.Qk) + ' kVAr  ·  besleme akımı ≈ ' + Math.round(Iq) + ' A  ·  c/k = ' + String(K.ck.toFixed(3)).replace('.', ','));
    T('SEMA_ETIKET', xg - 8, yO - 9.2, 1.3, 'Her kademe ayrı sigorta + kontaktör; sigorta ≈ 1,7 x In, kontaktör 1,25–1,8 x In (RG 23967 md. 5.1.8).'); T('SEMA_ETIKET', xg - 8, yO - 11.4, 1.3, 'Kablo ≥ 1,43 x In ve koruma akımını taşır; kesitler mm², Cu PVC borulu (boru içi, 3 yüklü iletken).');
    T('SEMA_ETIKET', xg - 8, yO - 13.6, 1.3, 'Kondansatör kontaktörleri kapasitif yük tipi (AC-6b, ön şarj dirençli; örn. Siemens 3RT26) olmalı, anma kVAr değeri kademe gücünden küçük olmamalıdır.');
    return E;
  }
  function paftaCiz(P, R, M, ozel) {
    var bloklar = [], idler = [], ekle = function (id, bk) { bk.id = id; bloklar.push(bk); idler.push(id); };
    var ekB = ozel && !ozel.bloklar ? ozel.ek || [] : []; if (ekB.length || ozel && !ozel.bloklar) ozel = null;   // v250: elektrik paftasına ek bloklar (tesisat planı)
    if (ozel) {
      bloklar = ozel.bloklar.map(blok);
      if (/TESİSAT PLANI$/.test(ozel.baslik || '')) { var Eadr = adresBlok(P || {}, R || {}); if (Eadr.length) bloklar.unshift(blok(Eadr)); }
    } else {
    // kolon şeması bloğunun üstüne adres / konu yazısı (pafta sol üstü): "<Yapı sahibi>'a ait ... Projesi", mahalle, sokak, kapı no, ada-parsel
    var Ekol = semaCiz(P, R), Eadr2 = adresBlok(P, R, 2.6);
    if (Eadr2.length) { var bK = sinir(Ekol), dy = bK.y2 + 6 + (Eadr2.length - 1) * 2.6 * 1.9; Eadr2.forEach(function (q) { q.x += bK.x1; q.y += dy; Ekol.push(q); }); }
    ekle('kolon', blok(Ekol));
    ekB.forEach(function (q) { ekle(q.id, blok(q.E)); });
    ekle('hesap', blok(hesapCiz(P, R)));
    var Ei = []; icmalTablosu(Ei, 0, 0, R); ekle('icmal', blok(Ei));
    var Etp = []; if (talepTablosu(Etp, 0, 0, R)) ekle('talep', blok(Etp));
    if (R.aydin && R.aydin.tamam.length) { var Ead = []; aydinlatmaTablosu(Ead, 0, 0, R); ekle('aydin', blok(Ead)); }
    R.aboneler.forEach(function (r, i) {
      var Ey = []; r.hatlar.forEach(function (h, j) { h.aciklamaYazi = (r.girdi.hatlar[j] || {}).aciklama || ''; });
      yuklemeTablosu(Ey, 0, 0, r, R.icmal[i], 'YÜKLEME TABLOSU - ' + (R.icmal[i].baslik || ''));
      ekle('yukleme', blok(Ey));
      var bp = baraliPano(r, R.icmal[i]); if (bp) { var Ebp = []; yuklemeTablosu(Ebp, 0, 0, bp, R.icmal[i], 'BARALI PANO (SAYAÇ ÇIKIŞI) - ' + (R.icmal[i].ad || '')); ekle('yukleme', blok(Ebp)); }
      (r.altlar || []).forEach(function (al, k) {
        var Ea = []; al.hatlar.forEach(function (h, j) { h.aciklamaYazi = ((((r.girdi.altPanolar || [])[k] || {}).hatlar || [])[j] || {}).aciklama || ''; });
        al.talep = al.kurulu; yuklemeTablosu(Ea, 0, 0, al, null, (al.barali ? 'ŞARJ PANOSU ' : 'ALT PANO ') + al.ad + ' (' + (R.icmal[i].ad || '') + ')'); ekle('yukleme', blok(Ea));
      });
    });
    tekHatlar(P, R).forEach(function (t) { ekle('tekhat', blok(t.E)); });
    if (R.icmal.length) ekle('pano', blok(panoCiz(P, R)));
    var Es = []; if (!sembolListesiDxf(Es)) sembolListesi(Es, 0, 0); ekle('sembol', blok(Es));
    var Eth = kompTekHatCiz(P, R); if (Eth) ekle('komp', blok(Eth));
    var Ekp = []; if (kompPanoDxf(Ekp, R)) ekle('komp', blok(Ekp));
    var Ek = []; kabloAkimTablosu(Ek, 0, 0, R); if (Ek.length) ekle('kablo', blok(Ek));
    var Eb = []; boruCapTablosu(Eb, 0, 0); ekle('boru', blok(Eb));
    ekle('temel', blok(temelDetay([])));
    }
    var Erv = []; if (revTablosu(Erv, P)) ekle('rev', blok(Erv));
    var bosluk = 12, kenar = 10, aW = 180, aH = 262;
    function yerlestir(KW, KH) {
      var icW = KW - 2 * kenar - 8, icH = KH - 2 * kenar - 8, sayfalar = [[]], x = 0, y = 0, satirH = 0;
      if (icH < aH || icW < aW + 60) return null;
      for (var i = 0; i < bloklar.length; i++) {
        var bk = bloklar[i];
        if (bk.w > icW || bk.h > icH) return null;
        if (x > 0 && x + bk.w > icW) { x = 0; y += satirH + bosluk; satirH = 0; }
        var altSinir = (x + bk.w > icW - aW - 8) ? icH - aH - 6 : icH;   // sağ alttaki antetin üstü
        if (y + bk.h > altSinir) {
          if (x > 0) { x = 0; y += satirH + bosluk; satirH = 0; i--; continue; }          // önce alt satırı dene
          if (y > 0) { sayfalar.push([]); x = 0; y = 0; satirH = 0; i--; continue; }      // sonra yeni pafta
          return null;
        }
        sayfalar[sayfalar.length - 1].push({ bk: bk, x: x, y: y });
        x += bk.w + bosluk; satirH = Math.max(satirH, bk.h);
      }
      return sayfalar;
    }
    // satır düzeni sığmazsa "gökyüzü çizgisi" yerleşimi: her blok, sırası korunarak en üstteki boş yere konur;
    // böylece uzun hesap kutusunun yanındaki tabloların altındaki boşluklar da kullanılır
    var skyAntYok = false, skyGrupNo = null;
    // gece 2027-01-01: kâğıttan uzun hesap bloğu (çok daireli güç artışı) küçültülmez, boşluğundan kesilip yan yana sütunlara ayrılır. esik: küçültme bundan azsa bölünmez
    function hesapBol(Hmax, esik) {
      if (ozel) return; for (var i = 0; i < bloklar.length; i++) { if (idler[i] !== 'hesap' || Hmax / bloklar[i].h >= (esik || 1)) continue;
        var P2 = blokBol(bloklar[i], Hmax).map(function (E) { var b = blok(E); b.id = 'hesap'; return b; }); bloklar.splice.apply(bloklar, [i, 1].concat(P2)); idler.splice.apply(idler, [i, 1].concat(P2.map(function () { return 'hesap'; }))); i += P2.length - 1; }
    }
    // tek paftaya sığmayan bloklar sırayla paftalara dağıtılır: her paftaya sığan kadarı
    function yerlestirCok(KW, KH) {
      var hep = bloklar, out = [], i = 0; try { while (i < hep.length) { var n = 0, son = null; for (var k = i + 1; k <= hep.length; k++) { bloklar = hep.slice(i, k); var y = yerlestirSky(KW, KH); if (!y) break; son = y[0]; n = k - i; } if (!son) return null; out.push(son); i += n; } } finally { bloklar = hep; } return out;
    }
    function yerlestirSky(KW, KH) {
      var icW = KW - 2 * kenar - 8, icH = KH - 2 * kenar - 8;
      if (icH < aH || icW < aW + 60) return null;
      var sky = [{ x: 0, w: icW, y: 0 }], yer = [], antX = icW - aW - 8, antY = icH - aH - 6;
      for (var i = 0; i < bloklar.length; i++) {
        var bk = bloklar[i], enIyi = null;
        if (bk.w > icW || bk.h > icH) return null;
        var minX = 0;   // şerit: önceki gruplardan herhangi bir bloğun sol kenarından daha sola konmaz (gruplar soldan sağa okunur, boşluklar yine de dolar)
        if (skyGrupNo) yer.forEach(function (q) { if (skyGrupNo(q.bk) < skyGrupNo(bk)) minX = Math.max(minX, q.x); });
        for (var j = 0; j < sky.length; j++) {
          var x = sky[j].x; if (x + bk.w > icW + 1e-6 || x < minX - 1e-6) continue;
          var yy = 0; sky.forEach(function (sg) { if (sg.x < x + bk.w - 1e-6 && sg.x + sg.w > x + 1e-6) yy = Math.max(yy, sg.y); });
          var sinirY = (!skyAntYok && x + bk.w > antX) ? antY : icH;
          if (yy + bk.h > sinirY) continue;
          if (!enIyi || yy < enIyi.y - 1e-6 || (Math.abs(yy - enIyi.y) < 1e-6 && x < enIyi.x)) enIyi = { x: x, y: yy };
        }
        if (!enIyi) return null;
        yer.push({ bk: bk, x: enIyi.x, y: enIyi.y });
        var x1 = enIyi.x, x2 = Math.min(icW, enIyi.x + bk.w + bosluk), yN = enIyi.y + bk.h + bosluk, yeni = [];
        sky.forEach(function (sg) {
          var a = sg.x, b = sg.x + sg.w;
          if (b <= x1 || a >= x2) { yeni.push(sg); return; }
          if (a < x1) yeni.push({ x: a, w: x1 - a, y: sg.y });
          if (b > x2) yeni.push({ x: x2, w: b - x2, y: sg.y });
        });
        yeni.push({ x: x1, w: x2 - x1, y: yN });
        yeni.sort(function (p1, p2) { return p1.x - p2.x; });
        sky = yeni;
      }
      return [yer];
    }
    // v151: kullanıcının seçtiği kâğıt ve yön (P.pafta = { kagit: 'A0'…'A4', yon: 'dikey' }). Antet sığmazsa küçültülür; sığmayan blok
    // küçültülür (kucult listesi); bloklar gerekirse birden çok paftaya dağıtılır. Seçim yoksa önceki davranış (A3–A0 arasında tek pafta).
    var PS = (P && P.pafta) || {}, kucult = [], antF = 1, aW0 = aW, aH0 = aH, secK = KAGIT_TUM.filter(function (q) { return q[0] === PS.kagit; })[0];
    var sec_ = null, serM = /^S(\d{3,4})$/.exec(PS.kagit || '');
    if (serM) {
      // v188: ŞERİT düzeni (S300 / S600 / S900): yükseklik sabit, genişlik içeriğe göre uzar; bloklar sırayla sütun sütun soldan sağa dizilir,
      // antet en sağ sütunun altındadır (kullanıcının örnek projesindeki 300 yüksekliğinde tek sıra düzeni)
      var HS = +serM[1], icHs = HS - 2 * kenar - 8;
      antF = Math.min(1, (icHs - 6) / aH0); aW = aW0 * antF; aH = aH0 * antF; hesapBol(icHs, 0.75);
      bloklar = bloklar.map(function (bk, bi) {
        var f = Math.min(1, icHs / bk.h);
        if (f >= 1) return bk;
        f = Math.floor(f * 1000) / 1000; kucult.push(ekB.length ? { i: bi, id: bk.id, f: f, w: bk.w, h: bk.h } : { i: bi, f: f, w: bk.w, h: bk.h });
        var nb = blok(olcekle(JSON.parse(JSON.stringify(bk.E)), f, bk.b.x1, bk.b.y1)); nb.id = bk.id; return nb;
      });
      // sıra, kullanıcının örnek projesindeki gibi: icmal / yükleme → hesaplar → kolon şeması → pano → temel detayı → boru → kablo → sembol listesi → antet
      var SIRA = ['icmal', 'talep', 'aydin', 'yukleme', 'hesap', 'kolon', 'tplan', 'tplejant', 'tekhat', 'pano', 'komp', 'toprakplan', 'temel', 'boru', 'kablo', 'sembol'];
      if (idler.length === bloklar.length) {
        var sx = bloklar.map(function (bk, ix) { var o = SIRA.indexOf(idler[ix]); return { bk: bk, o: o < 0 ? 99 : o, ix: ix }; }).sort(function (p1, p2) { return p1.o - p2.o || p1.ix - p2.ix; });
        bloklar = sx.map(function (q) { return q.bk; });
      }
      // Dizilim: kullanıcının örnek projesindeki sıra KORUNUR (icmal/yükleme → hesaplar → kolon şeması, tek hat, pano, temel → boru, kablo → sembol listesi → antet).
      // Bloklar sütun sütun soldan sağa dolar; her sütunun içinde bloklar "gökyüzü çizgisi" ile en üstteki boş yere konur (dar bloklar yan yana girer),
      // sığmayan blok yeni sütun açar ve önceki sütunlara geri dönülmez.
      var semBk = null, govde = bloklar.filter(function (bk) { if (bk.id === 'sembol' && !semBk) { semBk = bk; return false; } return true; });
      var kolonlar = [], yerS2 = [];
      var sutunaKoy = function (c, bk) {   // c.sky: [{x,w,y}] (sütun içi); en alçak, sonra en soldaki uygun yer
        var en = null;
        for (var j = 0; j < c.sky.length; j++) {
          var x = c.sky[j].x; if (x + bk.w > c.w + 1e-6) continue;
          var yy = 0; c.sky.forEach(function (sg) { if (sg.x < x + bk.w - 1e-6 && sg.x + sg.w > x + 1e-6) yy = Math.max(yy, sg.y); });
          if (yy + bk.h > icHs + 1e-6) continue;
          if (!en || yy < en.y - 1e-6 || (Math.abs(yy - en.y) < 1e-6 && x < en.x)) en = { x: x, y: yy };
        }
        if (!en) return null;
        var x1 = en.x, x2 = Math.min(c.w, en.x + bk.w + bosluk), yN = en.y + bk.h + bosluk, yeni = [];
        c.sky.forEach(function (sg) {
          var a2 = sg.x, b2 = sg.x + sg.w;
          if (b2 <= x1 || a2 >= x2) { yeni.push(sg); return; }
          if (a2 < x1) yeni.push({ x: a2, w: x1 - a2, y: sg.y });
          if (b2 > x2) yeni.push({ x: x2, w: b2 - x2, y: sg.y });
        });
        yeni.push({ x: x1, w: x2 - x1, y: yN }); yeni.sort(function (p1, p2) { return p1.x - p2.x; }); c.sky = yeni;
        return en;
      };
      govde.forEach(function (bk) {
        var c = kolonlar[kolonlar.length - 1], p = c ? sutunaKoy(c, bk) : null;
        if (!p) { c = { w: bk.w, sky: [{ x: 0, w: bk.w, y: 0 }], x: 0 }; kolonlar.push(c); p = sutunaKoy(c, bk); }
        yerS2.push({ bk: bk, c: c, x: p.x, y: p.y });
      });
      var sx = 0; kolonlar.forEach(function (c) { c.x = sx; sx += c.w + bosluk; });
      yerS2 = yerS2.map(function (q) { return { bk: q.bk, x: q.c.x + q.x, y: q.y }; });
      bloklar = govde.concat(semBk ? [semBk] : []);
      var sagX = sx;   // içerik koordinatında: sol alanın bittiği yer
      // yeterince yüksek şeritte (600/900) sembol listesi antetin hemen üstüne konur; 300'de antetin soluna sütun olarak
      var ustte = semBk && icHs >= aH + 6 + semBk.h + bosluk, KWs2;
      if (semBk) yerS2.push({ bk: semBk, x: sagX, y: 0 });
      if (ustte) KWs2 = Math.ceil(sagX + Math.max(aW, semBk.w) + 2 * kenar + 8);
      else KWs2 = Math.ceil(sagX + (semBk ? semBk.w + bosluk : 0) + aW + 2 * kenar + 8);
      bloklar = govde.concat(semBk ? [semBk] : []);
      sec_ = { kagit: ['S' + HS, KWs2, HS], sayfalar: [yerS2] };
    } else
    if (secK) {
      var KW0 = PS.yon === 'dikey' ? Math.min(secK[1], secK[2]) : Math.max(secK[1], secK[2]), KH0 = PS.yon === 'dikey' ? Math.max(secK[1], secK[2]) : Math.min(secK[1], secK[2]);
      var icW0 = KW0 - 2 * kenar - 8, icH0 = KH0 - 2 * kenar - 8;
      antF = Math.min(1, (icW0 - 60) / aW0, (icH0 - 30) / aH0); aW = aW0 * antF; aH = aH0 * antF; hesapBol(icH0, 0.75);
      bloklar = bloklar.map(function (bk, bi) {
        var s1 = Math.min(1, (icW0 - aW - 8) / bk.w, icH0 / bk.h), s2 = Math.min(1, icW0 / bk.w, (icH0 - aH - 6) / bk.h), f = Math.max(s1, s2);
        if (f >= 1) return bk;
        f = Math.floor(f * 1000) / 1000; kucult.push(ekB.length ? { i: bi, id: bk.id, f: f, w: bk.w, h: bk.h } : { i: bi, f: f, w: bk.w, h: bk.h });
        return blok(olcekle(JSON.parse(JSON.stringify(bk.E)), f, bk.b.x1, bk.b.y1));
      });
      sec_ = { kagit: [secK[0], KW0, KH0], sayfalar: yerlestir(KW0, KH0) || [bloklar.map(function (bk) { return { bk: bk, x: 0, y: 0 }; })] };
    }
    for (var k = 0; !sec_ && k < KAGIT.length; k++) {
      var s2 = yerlestir(KAGIT[k][1], KAGIT[k][2]);
      if (!(s2 && s2.length === 1)) s2 = yerlestirSky(KAGIT[k][1], KAGIT[k][2]);
      if (s2 && s2.length === 1) { sec_ = { kagit: KAGIT[k], sayfalar: s2 }; break; }
    }
    if (!sec_) { var son = KAGIT[KAGIT.length - 1], sfl = yerlestir(son[1], son[2]);
      if (!sfl) {   // gece 2027-01-01: en büyük kâğıttan da büyük blok varsa bütün bloklar sol üst köşeye üst üste yığılıyordu; uzun hesap bölünür, kalan büyük blok sığacak kadar küçülür
        var icWs = son[1] - 2 * kenar - 8, icHb = son[2] - 2 * kenar - 8; hesapBol(icHb);
        bloklar = bloklar.map(function (bk, bi) { var f = Math.max(Math.min(1, (icWs - aW - 8) / bk.w, icHb / bk.h), Math.min(1, icWs / bk.w, (icHb - aH - 6) / bk.h)); if (f >= 1) return bk; f = Math.floor(f * 1000) / 1000; kucult.push({ i: bi, id: bk.id, f: f, w: bk.w, h: bk.h }); var nb = blok(olcekle(JSON.parse(JSON.stringify(bk.E)), f, bk.b.x1, bk.b.y1)); nb.id = bk.id; return nb; });
        sfl = yerlestirCok(son[1], son[2]) || yerlestir(son[1], son[2]) || [bloklar.map(function (bk) { return { bk: bk, x: 0, y: 0 }; })]; }
      sec_ = { kagit: son, sayfalar: sfl }; }
    var KW = sec_.kagit[1], KH = sec_.kagit[2], cikti = [];
    sec_.sayfalar.forEach(function (sf, si) {
      var E = [], ox = si * (KW + 40);
      E.push({ t: 'R', k: 'SEMA_ANTET', x: ox, y: 0, w: KW, h: KH });
      E.push({ t: 'R', k: 'SEMA_ANTET', x: ox + kenar, y: kenar, w: KW - 2 * kenar, h: KH - 2 * kenar });
      sf.forEach(function (q) {
        var ex = JSON.parse(JSON.stringify(q.bk.E));
        tasi(ex, ox + kenar + 4 + q.x - q.bk.b.x1, KH - kenar - 4 - q.y - q.bk.b.y2);
        E = E.concat(ex);
      });
      var M2 = M || {}, P2 = JSON.parse(JSON.stringify(P)); P2.bilgi = P2.bilgi || {};
      if (ozel) { P2.bilgi.baslik = ozel.baslik; P2.bilgi.paftaNo = ozel.no; }
      P2.bilgi.paftaNo = (P2.bilgi.paftaNo || 'E') + (sec_.sayfalar.length > 1 ? '-' + (si + 1) : '');
      if (antF < 1) { var Ea = []; antetSec(Ea, 0, 0, P2, M2, R); olcekle(Ea, antF, 0, 0); tasi(Ea, ox + KW - kenar - 4 - aW, kenar + 4); E = E.concat(Ea); }
      else antetSec(E, ox + KW - kenar - 4 - aW, kenar + 4, P2, M2, R);
      cikti.push(E);
    });
    var sonuc = { kagit: sec_.kagit[0], W: KW, H: KH, sayfalar: cikti };
    if (secK || serM) { sonuc.secim = true; sonuc.yon = KW >= KH ? 'yatay' : 'dikey'; sonuc.kucult = kucult; sonuc.antetOlcek = antF; } else if (kucult.length) sonuc.kucult = kucult;   // oto seçimde dönüş önceki sürümle aynı (altın kopya)
    return sonuc;
  }

  // uzun bloğu (hesap kutuları) sütunlarına ayırır, her sütunu Hmax'ı aşmayacak parçalara böler. Kesim yazı ve çizimlerin boşluğundan geçer; yalnız büyük çerçeveler kesilir ve iki yanda kapatılır
  function blokBol(bk, Hmax) {
    var K = bk.E.map(function (e) { var b = sinir([e]); return { e: e, x1: b.x1, x2: b.x2, y1: b.y1, y2: b.y2 }; }), bosluklar = function (L, a, b) { var S = L.map(function (k) { return [k[a], k[b]]; }).sort(function (p, q) { return p[0] - q[0]; }), o = [], son = S.length ? S[0][1] : 0; S.forEach(function (z) { if (z[0] > son + 0.01) o.push([son, z[0]]); son = Math.max(son, z[1]); }); return o; };
    var cer = K.filter(function (k) { return k.e.t === 'R' && k.y2 - k.y1 > 5; }), tepe = Math.max.apply(null, cer.map(function (k) { return k.y2; })), bas = K.filter(function (k) { return k.y1 >= tepe - 0.01; }), gov = K.filter(function (k) { return k.y1 < tepe - 0.01; }); if (!cer.length) return [bk.E];
    var xg = bosluklar(gov, 'x1', 'x2').map(function (z) { return (z[0] + z[1]) / 2; }).concat([Infinity]), SU = xg.map(function (x, i) { return gov.filter(function (k) { var m = (k.x1 + k.x2) / 2; return m < x && (!i || m >= xg[i - 1]); }); }).filter(function (L) { return L.length; }), out = [];
    var x0 = Math.min.apply(null, SU[0].map(function (k) { return k.x1; })), g0 = Math.max.apply(null, SU[0].map(function (k) { return k.x2; })) - x0; bas.forEach(function (k) { var w = k.x2 - k.x1, e = JSON.parse(JSON.stringify(k.e)), d = x0 + Math.max(0, (g0 - w) / 2) - k.x1; if (e.x != null) e.x += d; if (e.cx != null) e.cx += d; if (e.x1 != null) { e.x1 += d; e.x2 += d; } SU[0].push({ e: e, x1: k.x1 + d, x2: k.x2 + d, y1: k.y1, y2: k.y2 }); });   // başlık ilk sütunun üstüne
    SU.forEach(function (L) {
      for (;;) { var ust = Math.max.apply(null, L.map(function (k) { return k.y2; })), alt = Math.min.apply(null, L.map(function (k) { return k.y1; })); if (ust - alt <= Hmax) { out.push(L.map(function (k) { return k.e; })); return; }
        var G = bosluklar(L.filter(function (k) { return !(k.e.t === 'R' && k.y2 - k.y1 > 60); }), 'y1', 'y2').filter(function (z) { return z[1] - z[0] > 1 && ust - (z[0] + z[1]) / 2 <= Hmax - 2; }), yk = G.filter(function (z) { return ust - z[1] > Hmax * 0.7; }), en = (yk.length ? yk : G).reduce(function (a, z) { var d = z[1] - z[0]; return !a || d > a[1] - a[0] + 0.05 || d > a[1] - a[0] - 0.05 && z[0] < a[0] ? z : a; }, null);
        if (!en) { out.push(L.map(function (k) { return k.e; })); return; } var c = (en[0] + en[1]) / 2, U = [], A = [];
        L.forEach(function (k) { if (k.y1 >= c) U.push(k); else if (k.y2 <= c) A.push(k); else { var e = k.e, ic = L.some(function (q) { return q !== k && q.e.t === 'R' && q.y1 < k.y1 - 0.5 && q.y2 > k.y2 + 0.5 && q.x1 < k.x1 - 0.5; }) ? Math.min(1, (en[1] - en[0]) / 4) : 0, pa = Math.min(0.4, (en[1] - en[0]) / 6) + ic, u = JSON.parse(JSON.stringify(e)), a = JSON.parse(JSON.stringify(e));
          u.y = c + pa; u.h = k.y2 - u.y; a.h = c - pa - k.y1; U.push({ e: u, x1: k.x1, x2: k.x2, y1: u.y, y2: k.y2 }); A.push({ e: a, x1: k.x1, x2: k.x2, y1: k.y1, y2: c - pa }); } });
        out.push(U.map(function (k) { return k.e; })); L = A; }
    });
    return out;
  }

  // yaklaşık metin genişliği (DXF yazı yüksekliği h için)
  function genislik(e) { return yaziGen(e.s, e.h); }
  function sinir(E) {
    var b = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
    var ek = function (x, y) { if (x < b.x1) b.x1 = x; if (x > b.x2) b.x2 = x; if (y < b.y1) b.y1 = y; if (y > b.y2) b.y2 = y; };
    E.forEach(function (e) {
      if (e.t === 'L') { ek(e.x1, e.y1); ek(e.x2, e.y2); }
      else if (e.t === 'R') { ek(e.x, e.y); ek(e.x + e.w, e.y + e.h); }
      else if (e.t === 'C') { ek(e.x - e.r, e.y - e.r); ek(e.x + e.r, e.y + e.r); }
      else if (e.t === 'F') e.p.forEach(function (q) { ek(q[0], q[1]); });
      else if (e.rot === 90) { ek(e.x - e.h * 1.1, e.y); ek(e.x + e.h * 0.3, e.y + genislik(e)); }
      else { ek(e.x, e.y - e.h * 0.3); ek(e.x + genislik(e), e.y + e.h); }
    });
    return b;
  }

  function svg(E) {
    var b = sinir(E), p = 4, w = b.x2 - b.x1 + 2 * p, h = b.y2 - b.y1 + 2 * p;
    var X = function (x) { return (x - b.x1 + p).toFixed(2); }, Y = function (y) { return (b.y2 - y + p).toFixed(2); };
    var esc = function (s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); };
    var out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w.toFixed(1) + ' ' + h.toFixed(1) + '" width="' + (w * 6).toFixed(0) + '" class="sema" role="img" aria-label="Kolon şeması">'];
    E.forEach(function (e) {
      var c = 'k-' + e.k.toLowerCase() + (e.d ? ' kesik' : '');
      var rs = e.c ? 'stroke:' + e.c + ';' : '', rf = e.c ? 'fill:' + e.c + ';' : '';
      if (e.t === 'L') out.push('<line class="' + c + '"' + (e.lw || rs ? ' style="' + rs + (e.lw ? 'stroke-width:' + Math.max(1.5, e.lw * 4).toFixed(1) + 'px' : '') + '"' : '') + ' x1="' + X(e.x1) + '" y1="' + Y(e.y1) + '" x2="' + X(e.x2) + '" y2="' + Y(e.y2) + '"/>');
      else if (e.t === 'R' && e.img) out.push('<image href="' + e.img + '" x="' + X(e.x) + '" y="' + Y(e.y + e.h) + '" width="' + e.w + '" height="' + e.h + '" preserveAspectRatio="none" opacity="0.75"/>');
      else if (e.t === 'R') out.push('<rect class="' + c + '"' + (rs ? ' style="' + rs + '"' : '') + ' x="' + X(e.x) + '" y="' + Y(e.y + e.h) + '" width="' + e.w + '" height="' + e.h + '"/>');
      else if (e.t === 'C') out.push('<circle class="' + c + '"' + (rs || e.f ? ' style="' + rs + (e.f ? rf : '') + '"' : '') + ' cx="' + X(e.x) + '" cy="' + Y(e.y) + '" r="' + e.r + '"/>');
      else if (e.t === 'F') out.push('<polygon class="' + c + ' dolu"' + (rf ? ' style="' + rf + '"' : '') + ' points="' + e.p.map(function (q) { return X(q[0]) + ',' + Y(q[1]); }).join(' ') + '"/>');
      else out.push('<text xml:space="preserve" class="' + c + '"' + (rf ? ' style="' + rf + '"' : '') + ' x="' + X(e.al === 'c' ? e.cx : e.x) + '"' + (e.al === 'c' ? ' text-anchor="middle"' : '') + ' y="' + Y(e.y) + '" font-size="' + (e.h * 1.38).toFixed(2) + '"' + (e.b ? ' font-weight="700"' : '') + (e.rot ? ' transform="rotate(' + (-e.rot) + ' ' + X(e.x) + ' ' + Y(e.y) + ')"' : '') + '>' + esc(e.s) + '</text>');
    });
    out.push('</svg>');
    return out.join('');
  }

  // DXF R12 (AC1009), Türkçe metin ANSI_1254 kod sayfasıyla
  var CP = { 'Ğ': 0xD0, 'ğ': 0xF0, 'İ': 0xDD, 'ı': 0xFD, 'Ş': 0xDE, 'ş': 0xFE };
  function cp1254(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var ch = str[i], c = str.charCodeAt(i);
      if (CP[ch]) out.push(CP[ch]);
      else if (c < 256) out.push(c);
      else if (ch === '—' || ch === '–') out.push(0x2D);
      else out.push(0x3F);
    }
    return out;
  }
  // Excel eklentisindeki DxfMetin ile aynı: 126 üstü karakterler \U+XXXX (AutoCAD ve LibreOffice okur)
  function dxfMetin(t) {
    var o = '';
    for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i); o += c > 126 ? '\\U+' + ('0000' + c.toString(16).toUpperCase()).slice(-4) : t[i]; }
    return o;
  }
  var DXF_KATMAN = { TP_MIMARI: 8, TP_LINYE: 1, TP_SEMBOL: 7, TP_PANO: 7, TP_YAZI: 7, TP_GECIS: 7, TP_TOPRAK: 3, TP_ZAYIF: 4, TP_ZAYIF_HAT: 4, AG_KABLO: 2, AG_KOFRE: 4, AG_PARSEL: 3, AG_YOL: 8, SEMA_HAT: 7, SEMA_SEMBOL: 3, SEMA_KORUMA: 1, SEMA_PE: 6, SEMA_TOPRAK: 4, SEMA_YAZI: 7, SEMA_ETIKET: 4, SEMA_FAZ: 2, SEMA_CERCEVE: 22, SEMA_BASLIK: 7, SEMA_TABLO: 8, SEMA_TBASLIK: 7, SEMA_ANTET: 7, SEMA_DOLGU: 254 };
  var YAZ = typeof require === 'function' && typeof module !== 'undefined' ? require('./dxfyaz.js') : root.TuelsanDxf;
  // v187: ortak DXF yazıcı (dxfyaz.js): R2013, UTF-8, LWPOLYLINE, blok desteği. Eski R12 yazıcı dxfR12 olarak durur.
  var EPYS = typeof require === 'function' && typeof module !== 'undefined' ? require('./epys.js') : root.TuelsanEpys;
  // ayar.katman === 'epys': e-PYS katman adları (epys.js, taslak esaslı)
  function dxf(E, ayar) {
    if (!YAZ || (ayar && ayar.surum === 'r12')) return dxfR12(E);
    var ka = ayar && ayar.katman === 'epys' && EPYS ? EPYS.ad : null;
    return YAZ.bayt(YAZ.yeni({ birim: 4, katmanAd: ka }).elemanlar(E, DXF_KATMAN).uret());
  }
  function dxfR12(E) {
    var s = [];
    var G = function (k, v) { s.push(String(k)); s.push(String(v)); };
    var N = function (x) { return (Math.round(x * 10000) / 10000).toFixed(4); };
    var katman = Object.assign({}, DXF_KATMAN);
    G(0, 'SECTION'); G(2, 'HEADER'); G(9, '$ACADVER'); G(1, 'AC1009'); G(9, '$DWGCODEPAGE'); G(3, 'ANSI_1254'); G(0, 'ENDSEC');
    G(0, 'SECTION'); G(2, 'TABLES');
    G(0, 'TABLE'); G(2, 'LTYPE'); G(70, 2); G(0, 'LTYPE'); G(2, 'CONTINUOUS'); G(70, 0); G(3, 'Solid line'); G(72, 65); G(73, 0); G(40, '0.0');
    G(0, 'LTYPE'); G(2, 'DASHDOT'); G(70, 0); G(3, 'Dash dot __ . __ .'); G(72, 65); G(73, 4); G(40, '3.0'); G(49, '2.0'); G(49, '-0.5'); G(49, '0.0'); G(49, '-0.5'); G(0, 'ENDTAB');
    // yazı stilleri: TrueType (Arial) — AutoCAD'in varsayılan txt.shx yazı tipinde ğ, ş, ı, İ, √, ≤ gibi karakterler "?" çıkar
    G(0, 'TABLE'); G(2, 'STYLE'); G(70, 2);
    [['STANDARD', 'arial.ttf'], ['KALIN', 'arialbd.ttf']].forEach(function (st) { G(0, 'STYLE'); G(2, st[0]); G(70, 0); G(40, '0.0'); G(41, '1.0'); G(50, '0.0'); G(71, 0); G(42, '2.5'); G(3, st[1]); G(4, ''); });
    G(0, 'ENDTAB');
    // v140: elemanın kendi DXF katmanı (dk; tesisat planı proje stili: 1-Lamba, 2-Priz, 5-zil, 3-Tek.Yazı, elk) — rengi ilk elemanın ACI rengi
    E.forEach(function (e) { if (e.dk && !(e.dk in katman)) katman[e.dk] = e.ci || 7; });
    G(0, 'TABLE'); G(2, 'LAYER'); G(70, Object.keys(katman).length + 1);
    G(0, 'LAYER'); G(2, '0'); G(70, 0); G(62, 7); G(6, 'CONTINUOUS');
    Object.keys(katman).forEach(function (k) { G(0, 'LAYER'); G(2, k); G(70, 0); G(62, katman[k]); G(6, 'CONTINUOUS'); });
    G(0, 'ENDTAB'); G(0, 'ENDSEC');
    G(0, 'SECTION'); G(2, 'ENTITIES');
    var CI = 0, RK = function () { if (CI) G(62, CI); };   // varlık rengi (şablondan gelenlerde)
    var cizgi = function (k, x1, y1, x2, y2, d) { G(0, 'LINE'); G(8, k); RK(); if (d) G(6, 'DASHDOT'); G(10, N(x1)); G(20, N(y1)); G(30, '0.0'); G(11, N(x2)); G(21, N(y2)); G(31, '0.0'); };
    E.forEach(function (e0, ix) {
      if (e0.arkParca && !e0.ark) return;   // v140: yayın ekran parçaları; DXF'te ilk parçanın taşıdığı ARC yazılır
      var e = e0.dk ? Object.assign({}, e0, { k: e0.dk }) : e0;
      CI = e.ci || 0;
      if (e.ark) {   // ilk parçanın başı (a1 açısındaki nokta) ve son parçanın sonu (a2) → merkez ve yarıçap (saat yönü tersine yay, merkez kirişin solunda)
        var son = E[ix + e.ark.n - 1] || e, dlt = ((e.ark.a2 - e.ark.a1) % 360 + 360) % 360 * Math.PI / 180, kx = son.x2 - e.x1, ky = son.y2 - e.y1, kr = Math.hypot(kx, ky);
        if (kr > 1e-9 && dlt > 1e-6) { var R0 = kr / (2 * Math.sin(dlt / 2)), hm = R0 * Math.cos(dlt / 2), mx = (e.x1 + son.x2) / 2 - ky / kr * hm, my = (e.y1 + son.y2) / 2 + kx / kr * hm;
          G(0, 'ARC'); G(8, e.k); RK(); G(10, N(mx)); G(20, N(my)); G(30, '0.0'); G(40, N(R0)); G(50, N(e.ark.a1)); G(51, N(e.ark.a2)); return; }
      }
      if (e.t === 'L' && e.lw) {   // kalın çizgi: R12'de sabit genişlikli 2B polyline
        G(0, 'POLYLINE'); G(8, e.k); RK(); G(66, 1); G(10, '0.0'); G(20, '0.0'); G(30, '0.0'); G(70, 0); G(40, N(e.lw)); G(41, N(e.lw));
        [[e.x1, e.y1], [e.x2, e.y2]].forEach(function (q) { G(0, 'VERTEX'); G(8, e.k); G(10, N(q[0])); G(20, N(q[1])); G(30, '0.0'); });
        G(0, 'SEQEND'); G(8, e.k);
      }
      else if (e.t === 'L') cizgi(e.k, e.x1, e.y1, e.x2, e.y2, e.d);
      else if (e.t === 'F') { var q = e.p, q4 = q[3] || q[2]; G(0, 'SOLID'); G(8, e.k); RK(); G(10, N(q[0][0])); G(20, N(q[0][1])); G(30, '0.0'); G(11, N(q[1][0])); G(21, N(q[1][1])); G(31, '0.0'); G(12, N(q4[0])); G(22, N(q4[1])); G(32, '0.0'); G(13, N(q[2][0])); G(23, N(q[2][1])); G(33, '0.0'); }
      else if (e.t === 'R') { if (e.img) return; cizgi(e.k, e.x, e.y, e.x + e.w, e.y); cizgi(e.k, e.x + e.w, e.y, e.x + e.w, e.y + e.h); cizgi(e.k, e.x + e.w, e.y + e.h, e.x, e.y + e.h); cizgi(e.k, e.x, e.y + e.h, e.x, e.y); }
      else if (e.t === 'C') { G(0, 'CIRCLE'); G(8, e.k); RK(); G(10, N(e.x)); G(20, N(e.y)); G(30, '0.0'); G(40, N(e.r)); }
      else { G(0, 'TEXT'); G(8, e.k); RK(); G(10, N(e.x)); G(20, N(e.y)); G(30, '0.0'); G(40, N(e.h)); G(1, dxfMetin(e.s)); G(7, e.b || e.k === 'SEMA_BASLIK' || e.k === 'SEMA_TBASLIK' ? 'KALIN' : 'STANDARD'); if (e.rot) G(50, N(e.rot)); if (e.al === 'c') { G(72, 1); G(11, N(e.cx)); G(21, N(e.y)); G(31, '0.0'); } }
    });
    G(0, 'ENDSEC'); G(0, 'EOF');
    return new Uint8Array(cp1254(s.join('\r\n') + '\r\n'));
  }

  // Sıkıştırmasız ZIP (indirme izin listesinde .dxf yok; .zip var)
  var CRC = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function utf8(s) { return new TextEncoder().encode(s); }
  function zip(dosyalar) {
    var parcalar = [], merkez = [], ofs = 0;
    var u16 = function (v) { return [v & 255, (v >>> 8) & 255]; }, u32 = function (v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; };
    var d = new Date(), tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    dosyalar.forEach(function (f) {
      var ad = utf8(f.ad), veri = f.veri, crc = crc32(veri);
      var bas = [].concat([0x50, 0x4B, 0x03, 0x04], u16(20), u16(0x0800), u16(0), u16(tm), u16(dt), u32(crc), u32(veri.length), u32(veri.length), u16(ad.length), u16(0));
      parcalar.push(new Uint8Array(bas), ad, veri);
      merkez.push(new Uint8Array([].concat([0x50, 0x4B, 0x01, 0x02], u16(20), u16(20), u16(0x0800), u16(0), u16(tm), u16(dt), u32(crc), u32(veri.length), u32(veri.length), u16(ad.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(ofs))), ad);
      ofs += bas.length + ad.length + veri.length;
    });
    var mUz = merkez.reduce(function (s, p) { return s + p.length; }, 0);
    var son = new Uint8Array([].concat([0x50, 0x4B, 0x05, 0x06], u16(0), u16(0), u16(dosyalar.length), u16(dosyalar.length), u32(mUz), u32(ofs), u16(0)));
    var hepsi = parcalar.concat(merkez, [son]), top = hepsi.reduce(function (s, p) { return s + p.length; }, 0), out = new Uint8Array(top), k = 0;
    hepsi.forEach(function (p) { out.set(p, k); k += p.length; });
    return out;
  }

  // ---------------------------------------------------------------- zayıf akım (bina içi elektronik haberleşme) kolon şeması
  // Dayanak: Elektrik İç Tesisleri Yönetmeliği değişikliği (RG 21.02.2018, 30339) → BTK Bina İçi Elektronik Haberleşme Tesisatı Teknik Şartnamesi (2018/DK-TED/147)
  var MSW = [4, 6, 8, 12, 16, 24, 32];
  function zayifKatNo(k) {
    var t = String(k || '').toLocaleLowerCase('tr').trim(); if (!t) return null;
    if (/bodrum/.test(t)) { var b = parseInt(t.replace(/\D/g, ''), 10); return -(b || 1) - (b ? 0 : 0.5); }
    if (/zemin/.test(t)) return 0; if (/çatı|cati/.test(t)) return 99; var m = parseInt(t, 10); return isFinite(m) ? m : null;
  }
  function zayifKatAd(k) { var t = String(k || '').trim(); if (/^zemin$/i.test(t)) return 'ZEMİN KAT'; return t.toLocaleUpperCase('tr').replace(/^(\d+)\.?\s*KAT$/, '$1. KAT') || 'KAT BELİRTİLMEMİŞ'; }
  function zayifHesap(P, R) {
    var Z = (P && P.zayif) || {}, evet = function (v) { return String(v == null ? '' : v) !== 'Hayır'; };
    var sayi = function (v, d) { return v == null || String(v).trim() === '' ? d : Math.max(0, parseInt(v, 10) || 0); };
    var PZk = (R && R.planZayif && R.planZayif.kamera) || 0;   // tesisat planlarındaki kamera sayısı (kat.js TUR.kamera)
    var sis = { diafon: evet(Z.diafon), goruntulu: String(Z.diafonTip || '') !== 'Sesli', kapiOto: evet(Z.kapiOto), kamera: String(Z.kamera || '') === 'Evet' || (String(Z.kamera || '') !== 'Hayır' && PZk > 0), ek1b: String(Z.ek1b || '') === 'Evet' };
    var kameraN = String(Z.kameraAdet == null ? '' : Z.kameraAdet).trim() !== '' ? sayi(Z.kameraAdet, 4) : PZk > 0 ? PZk : 4, kameraKay = String(Z.kameraAdet == null ? '' : Z.kameraAdet).trim() !== '' ? 'elle' : PZk > 0 ? 'plan' : 'varsayılan';
    var ab = (P && P.aboneler) || [], ic = (R && R.icmal) || [];
    // tesisat planından gelen cihaz sayıları (app hesaplar: R.planZayif). Elle girilen değer önceliklidir; plan varsa varsayılanın yerine plan sayısı geçer.
    var PZ = (R && R.planZayif) || null, plSay = function (pc, k) { return k === 'data' ? (pc.data || 0) + (pc.tel || 0) : k === 'foPriz' ? (pc.fo || 0) : (pc[k] || 0); };
    var deger = function (d, pc, k, vars, kay) { if (d[k] != null && String(d[k]).trim() !== '') { kay[k] = 'elle'; return sayi(d[k], vars); } if (pc) { kay[k] = 'plan'; return plSay(pc, k); } kay[k] = 'varsayılan'; return vars; };
    var daireler = ab.map(function (a, i) {
      var an = a.uid || String(i), d = (Z.d || {})[an] || (Z.d || {})[i] || {}, cins = ((R && R.aboneler && R.aboneler[i]) || {}).cins || a.cins || 'KONUT', pc = PZ && (PZ.daire[an] || PZ.daire[i]), kay = {};
      // ortak alan panosu: tesisat planında data / TV / F/O prizi varsa şemaya ortak alan düğümü olarak girer (daire sayısına katılmaz; varsayılan adet 0)
      var ortak = cins === 'ORTAK ALAN', ortakPlan = ortak && pc && (plSay(pc, 'data') + (pc.tv || 0) + (pc.fo || 0)) > 0;
      var oto = cins === 'KONUT' || cins === 'TİCARETHANE' || !!ortakPlan;
      var q = { i: i, uid: a.uid || '', anahtar: an, ad: (ic[i] && ic[i].ad) || a.ad || ('Abone ' + (i + 1)), kat: a.kat || '', no: zayifKatNo(a.kat), cins: cins, ortak: ortak, otoDahil: oto, plan: pc || null, kaynak: kay,
        dahil: d.dahil === 'Evet' ? true : d.dahil === 'Hayır' ? false : oto,
        data: deger(d, pc, 'data', ortak ? 0 : sayi(Z.dataAdet, 3), kay), tv: deger(d, pc, 'tv', ortak ? 0 : sayi(Z.tvAdet, 3), kay), rg6: Math.max(1, sayi(d.rg6, sayi(Z.rg6Adet, 1))), foPriz: deger(d, pc, 'foPriz', ortak ? 0 : sayi(Z.foPrizAdet, 1), kay),
        fo: Math.max(3, sayi(Z.foKil, 3)), cat6: Math.max(1, sayi(Z.cat6Adet, 1)), diafon: sis.diafon ? deger(d, pc, 'diafon', 1, kay) : 0 };
      return q;
    });
    // başka kattaki alt pano (villa / dubleks üst katı): aynı bağımsız bölümün o kattaki kısmı; prizleri daire panosundan yıldız beslenir
    daireler.forEach(function (q) {
      q.alts = [];
      (((R && R.aboneler && R.aboneler[q.i]) || {}).altlar || []).forEach(function (al, k) {
        var no = zayifKatNo(al.kat); if (no == null || no === q.no) return;
        var alU = ((ab[q.i] || {}).altPanolar || [])[k] || {}, key = q.uid && alU.uid ? q.uid + '/' + alU.uid : q.i + '_' + k;
        var d = (Z.da || {})[key] || (Z.da || {})[q.i + '_' + k] || {}, pc = PZ && (PZ.alt[key] || PZ.alt[q.i + '_' + k]), kay = {};
        q.alts.push({ id: 'a' + q.i + '.' + k, key: key, ad: al.ad || (q.ad + '.' + (k + 1)), kat: al.kat, no: no, ust: q, plan: pc || null, kaynak: kay,
          data: deger(d, pc, 'data', 2, kay), tv: deger(d, pc, 'tv', 2, kay), foPriz: deger(d, pc, 'foPriz', sayi(Z.foPrizAdet, 1), kay), diafon: sis.diafon ? deger(d, pc, 'diafon', 0, kay) : 0 });
      });
    });
    // icmaldeki mevcut aboneler de binanın daireleridir (güç artışında zayıf akım tüm binaya yapılır)
    ((P && P.mevcutlar) || []).forEach(function (m, j) {
      if (!String(m.ad || '').trim() && !(parseFloat(m.kurulu) > 0)) return;
      var anm = m.uid || String(j), d = (Z.dm || {})[anm] || (Z.dm || {})[j] || {}, cins = m.cins || 'KONUT', oto = cins === 'KONUT' || cins === 'TİCARETHANE';
      daireler.push({ i: 'm' + j, anahtar: anm, mevcut: true, ad: m.ad || ('Mevcut ' + (j + 1)), kat: m.kat || '', no: zayifKatNo(m.kat), cins: cins, otoDahil: oto,
        dahil: d.dahil === 'Evet' ? true : d.dahil === 'Hayır' ? false : oto,
        data: sayi(d.data, sayi(Z.dataAdet, 3)), tv: sayi(d.tv, sayi(Z.tvAdet, 3)), rg6: Math.max(1, sayi(d.rg6, sayi(Z.rg6Adet, 1))), foPriz: sayi(d.foPriz, sayi(Z.foPrizAdet, 1)),
        fo: Math.max(3, sayi(Z.foKil, 3)), cat6: Math.max(1, sayi(Z.cat6Adet, 1)), diafon: sis.diafon ? sayi(d.diafon, 1) : 0 });
    });
    // proje bilgileri: sayaç panosunun yeri (kolon şeması), ortak alan panosu ve varsa diafon linyesi, PE kesiti
    var A = (R && R.ayar) || {}, pkat = zayifKatAd(A.panoKat || 'Zemin'), pkatK = pkat.charAt(0) + pkat.slice(1).toLocaleLowerCase('tr');
    var yerOto = pkatK + (String(A.panoYer || '').trim() ? ' · ' + String(A.panoYer).trim() : '');
    // diafon beslemesi: önce ortak alan panosu; yoksa (tek villa gibi) icmalde zil / diafon / interkom linyesi olan pano
    var oa = null, zilHat = function (r) {
      var hh = null; (r.hatlar || []).forEach(function (h, j) { if (h.altPano) return; var a2 = String((((r.girdi || {}).hatlar || [])[j] || {}).aciklama || h.aciklama || ''); if (!hh && /diafon|interkom|zil|zayıf/i.test(a2)) hh = { h: h, no: j + 1, ac: a2 }; });
      return hh;
    };
    ((R && R.aboneler) || []).forEach(function (r, i) {
      if (oa || !(r.cins === 'ORTAK ALAN' || /ortak/i.test((ic[i] || {}).ad || ''))) return;
      var hh = zilHat(r);
      oa = { i: i, ad: (ic[i] || {}).ad || 'Ortak alan', sig: hh && hh.h.sigorta ? 'B1x' + hh.h.sigorta + 'A' : '', hat: hh, ortak: true };
    });
    if (!oa || !oa.hat) ((R && R.aboneler) || []).forEach(function (r, i) {
      if (oa && oa.hat) return; var hh = zilHat(r); if (!hh) return;
      oa = { i: i, ad: (ic[i] || {}).ad || ('Abone ' + (i + 1)), sig: hh.h.sigorta ? 'B1x' + hh.h.sigorta + 'A' : '', hat: hh, ortak: false };
    });
    var proje = { yer: Z.yer || yerOto, oaAd: oa ? oa.ad : '', kaynakI: oa ? oa.i : null, kaynakYazi: oa ? oa.ad + ' panosundan' + (oa.hat ? ' · L' + oa.hat.no + ' ' + String(oa.hat.ac).toLocaleLowerCase('tr') + ' linyesi' : '') : 'ortak alan panosundan', diafonSig: Z.sigorta || (oa && oa.sig) || 'B1x10A', pe: (A.peKesit || 16) + ' mm²', sebeke: (A.sebekeTipi || 'TT') + ' SİSTEM' };
    daireler.forEach(function (q) { q.alts = q.alts || []; var ek = function (k) { return q.alts.reduce(function (s, a) { return s + a[k]; }, 0); }; q.dataT = q.data + ek('data'); q.tvT = q.tv + ek('tv'); q.foPrizT = q.foPriz + ek('foPriz'); q.diafonT = q.diafon + ek('diafon'); });
    var dl = daireler.filter(function (q) { return q.dahil; }), n = dl.filter(function (q) { return !q.ortak; }).length, top = function (k) { return dl.reduce(function (s, q) { return s + (q[k + 'T'] != null ? q[k + 'T'] : q[k]); }, 0); };
    var t = { data: top('data'), foPriz: top('foPriz'), tv: top('tv'), rg6: top('rg6'), fo: top('fo'), cat6: top('cat6'), diafon: top('diafon') };
    // şartname eşikleri
    var mevcutN = dl.filter(function (q) { return q.mevcut; }).length;
    var odaZorunlu = n >= 8, odaM2 = n >= 80 ? 10 : n >= 40 ? 8 : n >= 8 ? 6 : 0, saftM2 = n >= 80 ? 1 : n >= 40 ? 0.5 : n >= 8 ? 0.3 : 0;
    var katlar = {}; dl.forEach(function (q) { if (q.no != null && q.no > 0 && q.no < 99) katlar[q.no] = 1; });
    var katSayi = Math.max(+((P && P.bilgi) || {}).katSayisi || 0, Object.keys(katlar).length);
    var bina = { n: n, odaZorunlu: odaZorunlu, odaM2: odaM2, saftM2: saftM2, giris: odaZorunlu ? 'ELEKTRONİK HABERLEŞME SİSTEM ODASI' : 'BİNA ANA GİRİŞ TERMİNAL KUTUSU',
      ekOda: n > 7 ? '60x60x80 cm' : '30x30x40 cm', hdpe: n > 7 ? 2 : 1, ekOdaSayisi: katSayi > 20 ? Math.ceil(katSayi / 20) : 1, katSayi: katSayi };
    var ms = null;
    if (t.rg6 > 0) { var c = MSW.filter(function (x) { return x >= t.rg6; })[0]; ms = c ? { adet: 1, cikis: c, yazi: '5/' + c } : { adet: Math.ceil(t.rg6 / 32), cikis: 32, yazi: Math.ceil(t.rg6 / 32) + ' x 5/32 (kaskad)' }; }
    // şartname kontrolü
    var kontrol = [];
    var k = function (ok, madde, s, not) { kontrol.push({ ok: ok, madde: madde, s: s, not: not || '' }); };
    k(true, '7.1', 'Her daireye en az 1 adet CAT6 ve en az 3 kıl F/O kablo', 'şemada ' + (dl[0] ? dl[0].cat6 + ' CAT6 + ' + dl[0].fo + ' kıl F/O' : '-'));
    k(true, '7.2 / Ek-1(a)', 'Çatı merkezi anteninden her daire panosuna en az 1 adet RG6 (yıldız)', ms ? 'multiswitch ' + ms.yazi : '');
    var azB = dl.filter(function (q) { return !q.ortak && (q.dataT < 3 || q.tvT < 3); });
    k(!azB.length, '7.4', 'CAT6 ve RG6 daire panosundan en az 3 bölüme (mutfak ve salon dahil) yıldız dağıtılır', azB.length ? azB.map(function (q) { return q.ad; }).join(', ') + ': 3\'ten az priz' : '');
    k(true, '8.1', 'Her dairede gömme, kapaklı daire içi zayıf akım panosu; panoda 1 adet modem enerji prizi (8.6)');
    k(true, '5.10 / 5.1', odaZorunlu ? n + ' daire: elektronik haberleşme sistem odası zorunlu, en az ' + String(odaM2).replace('.', ',') + ' m² (Tablo-1), kenar ve yükseklik en az 2 m' : n + ' daire: bina ana giriş terminal kutusu yeterli (8 daire ve üzerinde sistem odası gerekir)');
    k(true, '6.2', odaZorunlu ? 'Dikey şaft zorunlu, en az ' + String(saftM2).replace('.', ',') + ' m² (Tablo-2); şaftta galvaniz kablo tavası' : 'Dikey şaft ya da en az 2 x Ø100 mm boru');
    k(true, '6.8 / 6.9', 'Şaft ile daire panosu arası Ø50 mm ya da 2 x Ø32 mm boru, en az 10 atü');
    k(true, '10', 'Bina ek odası ' + bina.ekOda + '; ' + bina.hdpe + ' x Ø100 mm HDPE boru (sistem odası/terminal kutusu → ek oda → tretuvar), en az 40 cm derinlik');
    if (katSayi > 20) k(false, '5.8', 'Bina ' + katSayi + ' katlı: her 20 katta bir ek sistem odası gerekir', bina.ekOdaSayisi + ' sistem odası');
    if (sis.ek1b) k(true, 'Ek-1(b)', 'Tablo-3 ilçesi: sistem odasından her daire panosuna ayrıca 1 adet RG6');
    // malzeme
    var malz = [], ekle = function (ad, adet, yer) { if (adet > 0) malz.push([ad, adet, yer || '']); };
    ekle('Daire içi zayıf akım panosu (gömme, kapaklı)', n, 'her daire');
    ekle('Data prizi (RJ45, ' + (Z.dataKablo || 'CAT6E') + ')', t.data, 'daire içi, yıldız');
    ekle('Fiber optik priz (SC/APC, optik sonlandırmadan)', t.foPriz, 'daire içi, her katta');
    ekle('TV / uydu prizi (RG6)', t.tv, 'daire içi, yıldız');
    ekle('CAT6 kablo hattı (sistem odası → daire panosu)', t.cat6, 'kolon');
    ekle('F/O kablo, ' + (dl[0] ? dl[0].fo : 3) + ' kıl (G.657, SC)', n, 'kolon');
    ekle('RG6 kablo hattı (çatı → daire panosu)', t.rg6, 'kolon');
    if (sis.ek1b) ekle('RG6 kablo hattı (sistem odası → daire panosu)', n, 'kolon');
    ekle(odaZorunlu ? 'Sistem odası terminal blokları (F/O, CAT6, RG6)' : 'Bina ana giriş terminal kutusu', 1, odaZorunlu ? 'sistem odası' : proje.yer);
    ekle('Bina ek odası ' + bina.ekOda, 1, 'bina önü');
    ekle('HDPE boru Ø100 mm', bina.hdpe * 2, 'hat sayısı (iki kesim)');
    if (ms) ekle('Multiswitch ' + ms.yazi, ms.adet, 'çatı');
    ekle('Uydu anteni ' + (Z.anten || 'Ø120 cm ofset') + ' + ' + (Z.lnb || 'Quattro') + ' LNB', t.rg6 ? 1 : 0, 'çatı');
    if (sis.diafon) {
      ekle((sis.goruntulu ? 'Görüntülü' : 'Sesli') + ' diafon iç ünitesi', t.diafon, 'daire giriş holü');
      ekle((sis.goruntulu ? 'Görüntülü' : 'Sesli') + ' interkom santrali + 220/12V adaptör', t.diafon ? 1 : 0, proje.yer);
      ekle('Bina giriş (kapı) paneli', t.diafon ? 1 : 0, 'bina giriş kapısı');
      if (sis.kapiOto) ekle('Elektrikli kapı kilidi', t.diafon ? 1 : 0, 'bina giriş kapısı');
    }
    if (sis.kamera) { var kn = kameraN; ekle('IP güvenlik kamerası', kn, kameraKay === 'plan' ? 'tesisat planından' : 'giriş, otopark, çevre'); ekle('Kayıt cihazı (NVR) + PoE switch', kn ? 1 : 0, odaZorunlu ? 'sistem odası' : (proje.yer)); }
    var plan = zayifPlanKontrol(PZ, daireler, sis);
    if (plan) {
      var yt = plan.yanginTop;
      ekle('Konvansiyonel duman dedektörü', yt.dedektor, 'tesisat planından');
      ekle('Konvansiyonel ısı dedektörü', yt.isidedektor || 0, 'tesisat planından');
      ekle('Yangın ihbar butonu', yt.yanbtn, 'tesisat planından');
      ekle('Yangın sireni (flaşörlü)', yt.siren, 'tesisat planından');
      ekle('Çıkış yönlendirme armatürü (akülü)', yt.cikis, 'tesisat planından');
      ekle('Yangın alarm kontrol paneli', yt.dedektor + (yt.isidedektor || 0) + yt.yanbtn + yt.siren ? Math.max(1, plan.panel) : 0, plan.panel ? 'tesisat planından' : 'planda yok, şemada varsayıldı');
      ekle('Zil + zil butonu (zil trafosu daire panosunda)', plan.zil.reduce(function (a, z) { return a + Math.max(z.zil, z.zilbtn); }, 0), 'tesisat planından');
    }
    return { sis: sis, daireler: daireler, dahil: dl, top: t, ms: ms, bina: bina, kontrol: kontrol, malz: malz, Z: Z, proje: proje, mevcutN: mevcutN, plan: plan, kameraN: kameraN, kameraKay: kameraKay };
  }
  // plan ↔ kolon şeması karşılaştırması: her plan bağlı dairenin şemadaki adedi plandakiyle aynı mı; şemada karşılığı olmayan plan cihazları hata
  function zayifPlanKontrol(PZ, daireler, sis) {
    if (!PZ || !PZ.planlar || !PZ.planlar.length) return null;
    var sat = [], ek = function (sev, yer, cihaz, plan, sema, not) { sat.push({ seviye: sev, yer: yer, cihaz: cihaz, plan: plan, sema: sema, not: not || '' }); };
    var TUR = [['data', 'Data / telefon prizi'], ['tv', 'TV / uydu prizi'], ['foPriz', 'Fiber optik priz'], ['diafon', 'Diafon iç ünitesi']];
    var bak = function (q, ad, dahil) {
      if (!q.plan) return;
      TUR.forEach(function (k) {
        if (k[0] === 'diafon' && !sis.diafon) { var pd = q.plan.diafon || 0; if (pd) ek('HATA', ad, k[1], pd, 0, 'planda var, diafon sistemi "Yok" seçili: şemada gösterilmiyor'); return; }
        var p = k[0] === 'data' ? (q.plan.data || 0) + (q.plan.tel || 0) : k[0] === 'foPriz' ? (q.plan.fo || 0) : (q.plan[k[0]] || 0), sm = dahil ? q[k[0]] : 0;
        if (!p && !sm) return;
        if (!dahil) { ek('HATA', ad, k[1], p, 0, 'daire şemaya alınmamış (Şemaya al: Hayır)'); return; }
        if (p === sm) ek('UYGUN', ad, k[1], p, sm, 'plandan');
        else ek('HATA', ad, k[1], p, sm, q.kaynak[k[0]] === 'elle' ? 'şemada elle ' + sm + ' girilmiş; plana uydurmak için hücreyi boşaltın' : 'şemadaki adet planda yok');
      });
    };
    daireler.forEach(function (q) { if (q.mevcut) return; bak(q, q.ad, q.dahil); (q.alts || []).forEach(function (a) { bak(a, a.ad + ' (' + q.ad + ')', q.dahil); }); });
    var planli = daireler.filter(function (q) { return q.plan && !q.mevcut; }).length;
    daireler.forEach(function (q) { if (!q.mevcut && q.dahil && !q.plan && planli) ek('UYARI', q.ad, 'Tüm cihazlar', '—', q.data + q.tv, 'tesisat planı yok: şema varsayılan adetlerle'); });
    (PZ.uyari || []).forEach(function (u) { ek(u.seviye || 'UYARI', u.yer, u.cihaz || '—', u.plan == null ? '—' : u.plan, '—', u.not); });
    // yangın algılama: kat kat plan sayısı = şemadaki sayı (aynı veriden çizilir)
    var yk = {}; (PZ.yangin || []).forEach(function (r) { var k = r.no == null ? '?' : String(r.no), o = yk[k] = yk[k] || { no: r.no, kat: r.kat, dedektor: 0, isidedektor: 0, yanbtn: 0, siren: 0, cikis: 0, kaynak: [] }; ['dedektor', 'isidedektor', 'yanbtn', 'siren', 'cikis'].forEach(function (t) { o[t] += r[t] || 0; }); if (o.kaynak.indexOf(r.yer) < 0) o.kaynak.push(r.yer); });
    var yangin = Object.keys(yk).map(function (k) { return yk[k]; }).sort(function (a, b) { return (b.no == null ? -999 : b.no) - (a.no == null ? -999 : a.no); });
    var yanginTop = { dedektor: 0, isidedektor: 0, yanbtn: 0, siren: 0, cikis: 0 }; yangin.forEach(function (r) { ['dedektor', 'isidedektor', 'yanbtn', 'siren', 'cikis'].forEach(function (t) { yanginTop[t] += r[t] || 0; }); });
    var ad = { dedektor: 'Duman dedektörü', isidedektor: 'Isı dedektörü', yanbtn: 'Yangın ihbar butonu', siren: 'Yangın sireni', cikis: 'Çıkış yönlendirme armatürü' };
    Object.keys(ad).forEach(function (t) { if (yanginTop[t]) ek('UYGUN', 'Yangın algılama (tüm katlar)', ad[t], yanginTop[t], yanginTop[t], 'kat kat plandan'); });
    if (yanginTop.dedektor + yanginTop.isidedektor + yanginTop.yanbtn + yanginTop.siren && !PZ.panel) ek('UYARI', 'Yangın algılama', 'Yangın alarm kontrol paneli', 0, 1, 'hiçbir planda panel yok: şemada yeri belirtilmeden gösterildi');
    if (PZ.kamera) ek(sis.kamera ? 'UYGUN' : 'HATA', 'Güvenlik kamerası (tüm planlar)', 'IP güvenlik kamerası', PZ.kamera, sis.kamera ? PZ.kamera : 0, sis.kamera ? 'plandan' + (PZ.nvr ? '' : '; planda kayıt cihazı (NVR) yok, şemada sistem odasında varsayıldı') : 'planda var, kamera sistemi "Hayır" seçili');
    (PZ.zil || []).forEach(function (z) { if (z.zil && !z.zilbtn) ek('UYARI', z.yer, 'Zil', z.zil, z.zil, 'zil butonu yok'); if (z.zilbtn && !z.zil) ek('UYARI', z.yer, 'Zil butonu', z.zilbtn, z.zilbtn, 'zil yok'); });
    return { satir: sat, hata: sat.filter(function (r) { return r.seviye === 'HATA'; }).length, uyari: sat.filter(function (r) { return r.seviye === 'UYARI'; }).length, yangin: yangin, yanginTop: yanginTop, panel: PZ.panel || 0, panelYer: PZ.panelYer || '', zil: PZ.zil || [] };
  }
  // kullanıcının örnek DXF'inden alınan semboller (zayif_sembol.js); yoksa basit çizim
  function zsVeri() { try { return typeof module !== 'undefined' ? require('./zayif_sembol.js') : root.ZAYIF_SEMBOL; } catch (e) { return null; } }
  function zsym(E, ad, x, y, s, metinYok) {
    var V = (zsVeri() || {})[ad]; if (!V) return false; s = s || 1; var i;
    for (i = 0; i + 3 < V.L.length; i += 4) E.push({ t: 'L', k: 'SEMA_SEMBOL', x1: x + V.L[i] * s, y1: y + V.L[i + 1] * s, x2: x + V.L[i + 2] * s, y2: y + V.L[i + 3] * s });
    for (i = 0; i + 2 < V.C.length; i += 3) E.push({ t: 'C', k: 'SEMA_SEMBOL', x: x + V.C[i] * s, y: y + V.C[i + 1] * s, r: V.C[i + 2] * s });
    V.F.forEach(function (f) { var p = []; for (var j = 0; j + 1 < f.length; j += 2) p.push([x + f[j] * s, y + f[j + 1] * s]); E.push({ t: 'F', k: 'SEMA_SEMBOL', p: p }); });
    if (!metinYok) V.T.forEach(function (t) { E.push({ t: 'T', k: 'SEMA_YAZI', x: x + t[0] * s, y: y + t[1] * s, h: t[2] * s, s: t[3], rot: t[4] || 0 }); });
    return true;
  }
  function zayifCiz(P, R, o) {
    o = o || {};
    var E = [], H = zayifHesap(P, R), Z = H.Z, sis = H.sis, bn = H.bina;
    var L = function (k, x1, y1, x2, y2, d) { E.push({ t: 'L', k: k, x1: x1, y1: y1, x2: x2, y2: y2, d: !!d }); };
    var B = function (k, x, y, w, h) { E.push({ t: 'R', k: k, x: x, y: y, w: w, h: h }); };
    var C = function (k, x, y, r) { E.push({ t: 'C', k: k, x: x, y: y, r: r }); };
    var F = function (k, pts) { E.push({ t: 'F', k: k, p: pts }); };
    var T = function (k, x, y, h, s, ek) { if (s == null || String(s).trim() === '') return; var e = { t: 'T', k: k, x: x, y: y, h: h, s: String(s), rot: 0 }; if (ek) for (var q in ek) e[q] = ek[q]; E.push(e); };
    var TC = function (k, cx, y, h, s, b) { T(k, cx - yaziGen(String(s), h) / 2, y, h, s, { al: 'c', cx: cx, b: !!b }); };
    var TS = function (k, xr, y, h, s) { T(k, xr - yaziGen(String(s), h), y, h, s); };   // sağa yaslı
    var TR = function (k, x, y, h, s) { T(k, x, y, h, s, { rot: 90 }); };
    var dl = H.dahil;
    if (!dl.length) { TC('SEMA_YAZI', 60, 0, 2, 'Zayıf akım şemasına alınacak daire yok'); return E; }
    var gr = [], sat = [];
    dl.forEach(function (q, s1) { sat.push({ q: q, s: s1, no: q.no, kat: q.kat }); (q.alts || []).forEach(function (a) { sat.push({ q: a, s: s1, no: a.no, kat: a.kat, alt: true }); }); });
    sat.sort(function (a, b) { var x = a.no == null ? -999 : a.no, y = b.no == null ? -999 : b.no; return y - x || a.s - b.s; }).forEach(function (r) {
      var key = r.no == null ? '?' : String(r.no), g = gr[gr.length - 1];
      if (!g || g.key !== key) { g = { key: key, ad: r.no == null ? 'KAT BELİRTİLMEMİŞ' : zayifKatAd(r.kat), l: [] }; gr.push(g); }
      g.l.push(r.q);
    });
    var rowH = 13, cati = 36, boru = Z.boru || '16PVC', kolonBoru = Z.kolonBoru || '25PVC', dk = Z.dataKablo || 'CAT6E';
    var dis = o.yer || null;   // birleşik şemada satır yükseklikleri ve kat bantları kolon şemasından gelir
    if (dis) {
      dl = dl.filter(function (q) { return dis.satirY[q.i] != null; });
      dl.forEach(function (q) { q.alts = (q.alts || []).filter(function (a) { return dis.satirY[a.id] != null; }); });
      if (!dl.length) { T('SEMA_YAZI', dis.x0, dis.yUst - 10, 1.6, 'Zayıf akım: şemaya alınacak daire yok'); return E; }
    }
    var SEK = [], x = dis ? dis.x0 + (sis.diafon ? 0 : 12) : 26;   // diafon yoksa ilk sütun priz yazılarıdır; birleşik şemada daire adına yer kalır
    if (sis.diafon) { SEK.push({ k: 'diafon', ad: (sis.goruntulu ? 'GÖRÜNTÜLÜ ' : '') + 'DİAFON', xs: x, xr: x + 38 }); x += 50; }
    SEK.push({ k: 'data', ad: 'TELEFON - DATA (F/O - CAT6)', xs: x, xr: x + 66 }); x += 78;
    SEK.push({ k: 'tv', ad: 'TV - UYDU (RG6)', xs: x, xr: x + 46 }); x += 100;
    var sd = {}; SEK.forEach(function (s) { sd[s.k] = s; });
    var xEnd = x - 2, yTop = dis ? dis.yUst + cati : 0, y = yTop - cati, satirY = dis ? dis.satirY : {}, bant = [{ ad: 'ÇATI', y1: yTop, y2: y }];
    if (!dis) gr.forEach(function (g) {
      var y1 = y; y -= 4;
      g.l.forEach(function (q) { y -= rowH / 2; satirY[q.id || q.i] = y; y -= rowH / 2; });
      y -= 3; bant.push({ ad: g.ad, y1: y1, y2: y });
    });
    if (dis) y = dis.yAltBant;
    var yEqUst = y, yEq = y - 9, yAlt = y - 60;
    bant.push({ ad: bn.odaZorunlu ? 'SİSTEM ODASI' : 'GİRİŞ', y1: yEqUst, y2: yAlt, alt: H.proje.yer });
    if (dis) { E.meta = { xEnd: xEnd, yTop: yTop, yAlt: yAlt, yEqUst: yEqUst }; T('SEMA_YAZI', SEK[0].xs, yEqUst - 3, 1.2, String(H.proje.yer).toLocaleUpperCase('tr') + ' · ZAYIF AKIM DAĞITIMI'); }
    else {
    L('SEMA_CERCEVE', 0, yTop, xEnd, yTop); L('SEMA_CERCEVE', 0, yAlt, xEnd, yAlt); L('SEMA_CERCEVE', 0, yTop, 0, yAlt); L('SEMA_CERCEVE', xEnd, yTop, xEnd, yAlt); L('SEMA_CERCEVE', 7, yTop, 7, yAlt);
    bant.forEach(function (b, k) {
      if (k) L('SEMA_CERCEVE', 0, b.y1, xEnd, b.y1);
      var h = 1.7, w = yaziGen(b.ad, h), yr9 = b.y1 - b.y2 - 1.2; if (w * 0.93 > yr9) { h *= Math.max(0.5, yr9 / (w * 0.93)); w = yaziGen(b.ad, h); } TR('SEMA_YAZI', 5.0, (b.y1 + b.y2) / 2 - w / 2, h, b.ad);
      if (b.alt) T('SEMA_YAZI', 9, b.y1 - 3, 1.2, String(b.alt).toLocaleUpperCase('tr'));
    });
    var mx = xEnd / 2;
    E.push({ t: 'T', k: 'SEMA_BASLIK', x: mx - yaziGen('ZAYIF AKIM KOLON ŞEMASI', 4.6) / 2, y: yTop + 10, h: 4.6, s: 'ZAYIF AKIM KOLON ŞEMASI', rot: 0, al: 'c', cx: mx, b: true });
    TC('SEMA_YAZI', mx, yTop + 5, 2.0, P.ad || '');
    }
    SEK.forEach(function (s) { T('SEMA_BASLIK', s.xs, yTop - 3.6, 1.5, s.ad, { b: true }); });
    var adW = sis.diafon ? (dis ? 13 : 29) : (dis ? 18.5 : 23), adYaz = function (x, yy, h, ad, W) { adSatir(ad, h, W).forEach(function (q) { T('SEMA_BASLIK', x, yy + q.y, q.h, q.s, { b: true }); }); };   // uzun daire adı ilk sembolün üstüne binmez
    if (!dis) dl.forEach(function (q) { (q.alts || []).forEach(function (a) { var ya = satirY[a.id]; adYaz(9.5, ya + 0.4, 1.6, a.ad, adW); T('SEMA_YAZI', 9.5, ya - 2.2, 1.05, q.ad + ' ' + zayifKatAd(a.kat).toLocaleLowerCase('tr')); }); var yy = satirY[q.i]; adYaz(9.5, yy + 0.4, 1.6, q.ad, adW); T('SEMA_YAZI', 9.5, yy - 2.2, 1.05, (q.cins === 'KONUT' ? 'daire' : String(q.cins).toLocaleLowerCase('tr')) + (q.mevcut ? ' (mevcut)' : '')); });
    // fiber optik sonlandırma (daire zayıf akım panosunda optik priz / ONT): modemin üstünde "F/O" kutusu
    var foPrizS = function (x, yy) {   // fiber optik priz: içinde "FO" yazan priz kutusu
      B('SEMA_SEMBOL', x - 1.4, yy - 1.0, 2.8, 2.0); TC('SEMA_YAZI', x, yy - 0.45, 0.85, 'FO'); L('SEMA_SEMBOL', x + 1.4, yy, x + 2.2, yy);
    };
    var foKutu = function (cx, yy) {
      B('SEMA_SEMBOL', cx - 2.1, yy + 3.0, 4.2, 2.4); TC('SEMA_YAZI', cx, yy + 3.65, 1.1, 'F/O'); T('SEMA_ETIKET', cx + 2.8, yy + 3.65, 0.95, 'optik sonlandırma');
      L('SEMA_HAT', cx, yy + 2.2, cx, yy + 3.0);
    };
    var cift = function (xx, yy, h) { L('SEMA_SEMBOL', xx, yy - h, xx, yy + h); L('SEMA_SEMBOL', xx + 0.7, yy - h, xx + 0.7, yy + h); };   // örnekteki "‖" (modem / ayırıcı)
    var ilk = {}, son = {};
    var nok = function (k, yy) { ilk[k] = ilk[k] == null ? yy : Math.max(ilk[k], yy); son[k] = son[k] == null ? yy : Math.min(son[k], yy); };
    dl.forEach(function (q) {
      var yy = satirY[q.i], s;
      if ((s = sd.diafon) && q.diafon) {   // diafon iç ünitesi (örnek DXF bloğu), sağ kenarı hatta bağlanır
        var xa = s.xs + 20;
        if (!zsym(E, 'diafon', xa, yy, 0.95)) B('SEMA_SEMBOL', xa - 4, yy - 2.6, 4, 5.2);
        if (q.diafon > 1) T('SEMA_ETIKET', xa - 7.5, yy + 2.2, 1.0, q.diafon + ' ADET');
        L('SEMA_HAT', xa, yy, s.xr, yy); C('SEMA_HAT', s.xr, yy, 0.3); nok('df', yy);
        T('SEMA_ETIKET', xa + 1.2, yy + 0.6, 1.0, boru + ' ' + (Z.diafonKablo || 'CAT6E'));
      }
      s = sd.data;
      if (s) {   // "1 ADET / 1 TP / 16PVC CAT 6E" düzeni: yazı + priz sembolü + modem (daire zayıf akım panosu) + kesikli hat
        var xt = s.xs + 18, xp = s.xs + 23;
        TS('SEMA_YAZI', xt, yy + 1.5, 1.05, q.data + ' ADET'); TS('SEMA_YAZI', xt, yy - 0.3, 1.05, q.data + ' ' + dk + ' PRİZ'); TS('SEMA_ETIKET', xt, yy - 2.1, 1.0, boru + ' ' + dk);
        if (!zsym(E, 'tp', xp, yy, 2.0)) B('SEMA_SEMBOL', xp - 1.4, yy - 0.9, 1.4, 1.9);
        var xm = s.xs + 40;
        L('SEMA_HAT', xp, yy, xm, yy); cift(xm, yy, 2.2); TC('SEMA_YAZI', xm + 0.35, yy - 4.0, 0.95, 'MODEM');
        foKutu(xm + 0.35, yy);
        if (q.foPriz) {   // aynı kattaki F/O prizi: optik sonlandırma kutusundan
          var yf = yy + 4.2;
          TS('SEMA_YAZI', xt, yf - 0.3, 1.05, q.foPriz + ' ADET F/O PRİZ'); foPrizS(xp, yf); L('SEMA_HAT', xp + 2.2, yf, xm + 0.35 - 2.1, yf, true);
        }
        L('SEMA_HAT', xm + 0.7, yy, s.xr, yy, true); C('SEMA_HAT', s.xr, yy, 0.3); nok('fo', yy);
        T('SEMA_ETIKET', xm + 2, yy + 0.6, 1.0, boru + ' - ' + q.cat6 + 'x' + dk);
        T('SEMA_ETIKET', xm + 2, yy - 1.8, 1.0, boru + ' - ' + q.fo + ' kıl F/O');
        if (sis.ek1b) T('SEMA_ETIKET', xm + 4.2, yy - 4, 1.0, '+ 1xRG6 (sistem odasından)');
      }
      s = sd.tv;
      if (s) {   // "1 ADET ≥⊐" TV prizi + ayırıcı, RG6 çatıya
        var xv = s.xs + 14;
        TS('SEMA_YAZI', xv - 3.2, yy - 0.4, 1.05, q.tv + ' ADET');
        if (!zsym(E, 'tv', xv, yy, 2.0)) B('SEMA_SEMBOL', xv - 1.4, yy - 0.9, 1.4, 1.9);
        var xc = s.xs + 28; L('SEMA_HAT', xv, yy, xc, yy); cift(xc, yy, 2.2);
        L('SEMA_HAT', xc + 0.7, yy, s.xr, yy); C('SEMA_HAT', s.xr, yy, 0.3); nok('rg', yy);
        T('SEMA_ETIKET', xc + 2, yy + 0.6, 1.0, q.rg6 + 'xRG6');
      }
    });
    // alt kat satırları: prizler aynı dairenin panosuna (modem "‖") ve TV ayırıcısına iner; kolona bağlanmaz
    // alt kattan daire panosuna inen hat: aradaki satırların yatay hatlarını bağlantısız (boşluklu) keser
    var tumY = []; dl.forEach(function (q) { tumY.push(satirY[q.i]); (q.alts || []).forEach(function (a) { tumY.push(satirY[a.id]); }); });
    var inis = function (xx, y1, y2) {
      var lo = Math.min(y1, y2), hi = Math.max(y1, y2), kes = tumY.filter(function (v) { return v > lo + 0.5 && v < hi - 0.5; }).sort(function (a, b) { return a - b; }), cur = lo;
      kes.forEach(function (v) { L('SEMA_HAT', xx, cur, xx, v - 0.8); cur = v + 0.8; }); L('SEMA_HAT', xx, cur, xx, hi);
    };
    var inisK = function (xx, y1, y2) {   // fiber inişi: kesikli, aradaki satır hatlarını boşlukla keser
      var lo = Math.min(y1, y2), hi = Math.max(y1, y2), kes = tumY.filter(function (v) { return v > lo + 0.5 && v < hi - 0.5; }).sort(function (a, b) { return a - b; }), cur = lo;
      kes.forEach(function (v) { L('SEMA_HAT', xx, cur, xx, v - 0.8, true); cur = v + 0.8; }); L('SEMA_HAT', xx, cur, xx, hi, true);
    };
    if (dis) dl.forEach(function (q) {   // birleşik şemada satır adları (kuvvetli taraftaki daireyle eşleşsin)
      adYaz(dis.x0, satirY[q.i] + 0.4, 1.4, q.ad, adW);
      (q.alts || []).forEach(function (a) { adYaz(dis.x0, satirY[a.id] + 0.4, 1.4, a.ad, adW); });
    });
    dl.forEach(function (q) {
      (q.alts || []).forEach(function (a) {
        var ya = satirY[a.id], yu = satirY[q.i], s;
        if ((s = sd.data) && a.data) {
          var xt = s.xs + 18, xp = s.xs + 23, xm = s.xs + 40;
          TS('SEMA_YAZI', xt, ya + 1.5, 1.05, a.data + ' ADET'); TS('SEMA_YAZI', xt, ya - 0.3, 1.05, a.data + ' ' + dk + ' PRİZ'); TS('SEMA_ETIKET', xt, ya - 2.1, 1.0, boru + ' ' + dk);
          if (!zsym(E, 'tp', xp, ya, 2.0)) B('SEMA_SEMBOL', xp - 1.4, ya - 0.9, 1.4, 1.9);
          L('SEMA_HAT', xp, ya, xm - 3, ya); inis(xm - 3, ya, yu); C('SEMA_HAT', xm - 3, yu, 0.3);
          T('SEMA_ETIKET', xm + 1.6, ya + 0.6, 1.0, q.ad + ' panosundan (yıldız)');
        }
        if ((s = sd.data) && a.foPriz) {   // üst kattaki F/O prizi: daire panosundaki optik sonlandırmaya iner (kesikli = fiber)
          var xt2 = s.xs + 18, xp2 = s.xs + 23, xf = s.xs + 40.35, yf2 = ya + 4.2;
          TS('SEMA_YAZI', xt2, yf2 - 0.3, 1.05, a.foPriz + ' ADET F/O PRİZ'); foPrizS(xp2, yf2);
          L('SEMA_HAT', xp2 + 2.2, yf2, xf, yf2, true); inisK(xf, yf2, yu + 5.4);
          T('SEMA_ETIKET', xp2 + 3, yf2 + 0.6, 1.0, boru + ' - 1x2 F/O');
        }
        if ((s = sd.tv) && a.tv) {
          var xv = s.xs + 14, xc = s.xs + 28;
          TS('SEMA_YAZI', xv - 3.2, ya - 0.4, 1.05, a.tv + ' ADET');
          if (!zsym(E, 'tv', xv, ya, 2.0)) B('SEMA_SEMBOL', xv - 1.4, ya - 0.9, 1.4, 1.9);
          L('SEMA_HAT', xv, ya, xc - 3, ya); inis(xc - 3, ya, yu); C('SEMA_HAT', xc - 3, yu, 0.3);
          T('SEMA_ETIKET', xc + 1.2, ya + 0.6, 1.0, a.tv + 'xRG6');
        }
        if ((s = sd.diafon) && a.diafon) {
          var xa = s.xs + 20;
          if (!zsym(E, 'diafon', xa, ya, 0.95)) B('SEMA_SEMBOL', xa - 4, ya - 2.6, 4, 5.2);
          L('SEMA_HAT', xa, ya, xa + 6, ya); inis(xa + 6, ya, yu); C('SEMA_HAT', xa + 6, yu, 0.3);
          T('SEMA_ETIKET', xa + 1.2, ya + 0.6, 1.0, 'paralel');
        }
      });
    });
    var tt = H.top, n = bn.n;
    // kolonlar (örnekteki gibi: data kesikli, TV ve diafon düz)
    var sD = sd.data, sT = sd.tv, sF = sd.diafon;
    if (ilk.fo != null) {
      L('SEMA_HAT', sD.xr, ilk.fo, sD.xr, yEq, true);
      T('SEMA_ETIKET', sD.xr + 1.2, yEqUst - 3, 1.1, kolonBoru + ' - ' + tt.cat6 + 'x' + dk + ' + ' + n + 'x' + (dl[0] ? dl[0].fo : 3) + ' FO' + (sis.ek1b ? ' + ' + n + 'xRG6' : ''));
      T('SEMA_YAZI', sD.xr + 1.2, yEqUst - 5.2, 1.0, bn.odaZorunlu ? 'dikey şaft ≥ ' + String(bn.saftM2).replace('.', ',') + ' m²' : 'şaft ya da 2xØ100 boru');
    }
    if (ilk.rg != null) { L('SEMA_HAT', sT.xr, son.rg, sT.xr, yTop - 15.5); TR('SEMA_ETIKET', sT.xr - 0.8, son.rg + 2, 1.1, tt.rg6 + 'xRG6 U6'); }
    var kutu = function (cx, yy, w, h, s1, s2, s3) {
      B('SEMA_SEMBOL', cx - w / 2, yy - h, w, h); B('SEMA_SEMBOL', cx - w / 2 + 0.5, yy - h + 0.5, w - 1, h - 1);
      var sat = [s1, s2, s3].filter(Boolean), y0 = yy - h / 2 + (sat.length - 1) * 1.1 - 0.5;
      sat.forEach(function (s, i) { TC(i ? 'SEMA_ETIKET' : 'SEMA_YAZI', cx, y0 - i * 2.2, i ? 1.0 : 1.25, s, !i); });
    };
    var zakKutu = function (cx, yy, w, h, s1, s2, s3) {   // örnekteki Z.A.K. kutusu: köşegenli dikdörtgen
      B('SEMA_SEMBOL', cx - w / 2, yy - h, w, h);
      var u0 = 1, u1 = 0; [s1, s2, s3].filter(Boolean).forEach(function (s, i) {   // gece 2027-01-01: köşegen yazıların üstünden geçmez, yazı hizasında kesilir
        var hy = i ? 1.0 : 1.3, by = yy - 2.6 - i * 2.2, yg = yaziGen(s, hy) / 2 + 0.5, a = Math.max((yy - by - hy * 1.1 - 0.35) / h, 0.5 - yg / w), b = Math.min((yy - by + 0.45) / h, 0.5 + yg / w); if (b > a) { u0 = Math.min(u0, a); u1 = Math.max(u1, b); } });
      (u1 > u0 ? [[0, u0], [u1, 1]] : [[0, 1]]).forEach(function (q) { if (q[1] - q[0] > 0.03) L('SEMA_SEMBOL', cx - w / 2 + w * q[0], yy - h * q[0], cx - w / 2 + w * q[1], yy - h * q[1]); });
      [s1, s2, s3].filter(Boolean).forEach(function (s, i) { TC(i ? 'SEMA_ETIKET' : 'SEMA_YAZI', cx, yy - 2.6 - i * 2.2, i ? 1.0 : 1.3, s, !i); });
    };
    // çatı: merkezi anten sistemi + örnekteki ofset anten
    if (sT) {
      kutu(sT.xr, yTop - 6.5, 28, 9, 'ÇATI MERKEZİ ANTEN SİSTEMİ', H.ms ? 'MULTISWITCH ' + H.ms.yazi : '', (Z.lnb || 'Quattro') + ' LNB');
      var xa2 = sT.xr + 21, yA = yTop - cati + 1, xb = xa2 - 5;
      L('SEMA_HAT', sT.xr + 14, yTop - 11, xb, yTop - 11); L('SEMA_HAT', xb, yTop - 11, xb, yA + 6); L('SEMA_HAT', xb, yA + 6, xa2 - 0.6, yA + 6);
      T('SEMA_ETIKET', sT.xr + 14.6, yTop - 10.4, 1.0, '4x' + (Z.antenKablo || 'RG11') + ' U/6');
      if (zsym(E, 'anten', xa2, yA + 12, 1.05)) { L('SEMA_SEMBOL', xa2 - 0.6, yA + 12.2, xa2 - 0.6, yA); L('SEMA_SEMBOL', xa2 + 0.6, yA + 12.2, xa2 + 0.6, yA); L('SEMA_SEMBOL', xa2 - 2.5, yA, xa2 + 2.5, yA); }
      T('SEMA_YAZI', xa2 + 4.5, yA + 15, 1.1, (Z.anten || 'Ø120 cm ofset').replace(/^Ø?\s*(\d+)\s*cm/i, '$1 cm') + ' ANTEN');
      L('SEMA_TOPRAK', xa2 + 2.5, yA, xa2 + 7, yA, true); L('SEMA_TOPRAK', xa2 + 7, yA, xa2 + 7, yA - 3.5, true);
      [[1.8, 0], [1.2, 0.55], [0.6, 1.1]].forEach(function (q) { L('SEMA_TOPRAK', xa2 + 7 - q[0], yA - 3.5 - q[1], xa2 + 7 + q[0], yA - 3.5 - q[1]); });
      T('SEMA_YAZI', xa2 + 9, yA - 3.6, 1.0, '16 mm² Cu'); T('SEMA_YAZI', xa2 + 9, yA - 5.2, 1.0, 'anten direği topraklaması');
    }
    // giriş: Z.A.K. (ana giriş terminal kutusu / sistem odası) → bina ek odası (T.K.) → şebeke
    if (ilk.fo != null) {
      var xg = sD.xr;
      zakKutu(xg, yEq, 42, 10, 'Z.A.K.', bn.giris + (bn.odaZorunlu ? ' (≥ ' + String(bn.odaM2).replace('.', ',') + ' m²)' : ''), 'F/O (SC) · CAT6 · RG6 terminal blokları');
      var yh = yEq - 10;
      if (dis && E.meta) E.meta.pe = { x: xg - 21, y: yEq - 7 };   // birleşik şemada kolon şemasındaki ana PDB'ye bağlanır
      else {
        L('SEMA_PE', xg - 21, yEq - 7, xg - 30, yEq - 7, true); L('SEMA_PE', xg - 30, yEq - 7, xg - 30, yEq - 15, true);
        E.push({ t: 'R', k: 'SEMA_TOPRAK', x: xg - 36, y: yEq - 16.2, w: 12, h: 1.2 }); for (var hx = xg - 36; hx < xg - 24.1; hx += 1.2) L('SEMA_TOPRAK', hx, yEq - 16.2, hx + 1.2, yEq - 15);
        T('SEMA_ETIKET', xg - 29.2, yEq - 11, 1.0, '16 mm² Cu'); T('SEMA_YAZI', xg - 36, yEq - 18.6, 1.0, 'PDB (' + H.proje.sebeke + ')');
      }
      L('SEMA_HAT', xg, yh, xg, yh - 9); T('SEMA_ETIKET', xg + 1.2, yh - 5, 1.0, bn.hdpe + 'xØ100 mm HDPE');
      zakKutu(xg, yh - 9, 22, 8, 'T.K.', 'BİNA EK ODASI', bn.ekOda);
      L('SEMA_HAT', xg, yh - 17, xg, yh - 27); F('SEMA_SEMBOL', [[xg - 0.8, yh - 25.6], [xg + 0.8, yh - 25.6], [xg, yh - 27]]);
      T('SEMA_ETIKET', xg + 1.2, yh - 21.5, 1.0, bn.hdpe + 'xØ100 mm HDPE, en az 40 cm derinlik'); T('SEMA_YAZI', xg + 1.2, yh - 26, 1.1, 'TELEKOM EK ODASINA / ŞEBEKEYE');
      if (sis.kamera) {
        var xk = xg + 40, kn = H.kameraN;
        kutu(xk, yEq - 14, 20, 7, 'NVR + PoE SWITCH', kn + ' adet IP kamera');
        L('SEMA_HAT', xg + 21, yEq - 5, xk, yEq - 5); L('SEMA_HAT', xk, yEq - 5, xk, yEq - 14);
        for (var c4 = 0; c4 < Math.min(kn, 5); c4++) {
          var kx = xk - 9 + c4 * 4.2, ky = yEq - 28;
          L('SEMA_HAT', kx + 1.2, ky + 1.4, kx + 1.2, yEq - 21);
          B('SEMA_SEMBOL', kx, ky, 2.6, 1.4); F('SEMA_SEMBOL', [[kx + 2.6, ky + 0.2], [kx + 3.4, ky - 0.3], [kx + 3.4, ky + 1.7], [kx + 2.6, ky + 1.2]]);
        }
        L('SEMA_HAT', xk - 7.8, yEq - 21, xk + Math.max(0, Math.min(kn, 5) - 1) * 4.2 - 7.8, yEq - 21);
        T('SEMA_ETIKET', xk - 9, yEq - 31, 1.0, dk + ', PoE · kamera yerleri planda');
      }
    }
    // diafon: interkom santrali (örnek blok), besleme, bina giriş kapısı paneli ve kapı otomatiği
    if (sF && ilk.df != null) {
      var xr = sF.xr;
      L('SEMA_HAT', xr, ilk.df, xr, yEq - 1);
      T('SEMA_ETIKET', xr + 1.2, yEqUst + 2.2, 1.1, kolonBoru + ' - ' + (Z.diafonKablo || 'CAT6E'));
      var yi = yEq - 4.2;
      if (!zsym(E, 'interkom', xr, yi, 0.85)) B('SEMA_SEMBOL', xr - 6, yi - 2, 12, 4);
      TC('SEMA_YAZI', xr, yi - 4.2, 1.15, 'İNTERKOM SANTRALİ', true);
      var yb = yi - 0.3, xa3 = xr - 12;
      L('SEMA_HAT', xr - 6.2, yb, xa3 + 1.4, yb, true); C('SEMA_SEMBOL', xa3, yb, 1.4); C('SEMA_SEMBOL', xa3 + 1.1, yb, 1.4); TC('SEMA_ETIKET', xa3 + 0.55, yb + 2.3, 1.0, '220/12V');
      L('SEMA_HAT', xa3 - 1.4, yb, xa3 - 3.5, yb, true);
      B('SEMA_SEMBOL', xa3 - 8.6, yb - 1.0, 5.1, 2.0); C('SEMA_SEMBOL', xa3 - 6.05, yb, 0.95); L('SEMA_KORUMA', xa3 - 8.2, yb - 1.6, xa3 - 3.9, yb + 1.6);
      TC('SEMA_ETIKET', xa3 - 6.05, yb + 2.3, 1.0, H.proje.diafonSig);
      var oaY = H.proje.kaynakYazi; T('SEMA_YAZI', Math.min(xa3 - 6.05 - yaziGen(oaY, 1.0) / 2, xr - 10.5 - yaziGen(oaY, 1.0)), yb - 3.2, 1.0, oaY);
      if (E.meta) E.meta.besleme = { x: xa3 - 8.6, y: yb };
      var xp2 = xr + 11.5, yp = yEq - 22;
      L('SEMA_HAT', xr + 6.2, yi, xp2 - 1.2, yi); L('SEMA_HAT', xp2 - 1.2, yi, xp2 - 1.2, yp + 0.3);
      T('SEMA_ETIKET', xr + 6.6, yi + 0.6, 1.0, Z.diafonKablo || 'CAT6E');
      if (!zsym(E, 'kapi', xp2, yp, 1.3)) B('SEMA_SEMBOL', xp2 - 1.4, yp - 3.7, 4.2, 8.2);
      TC('SEMA_YAZI', xp2 + 0.8, yp - 5.6, 1.0, 'G. KAPISI');
      if (sis.kapiOto) {
        var yk = yp + 1.5;
        L('SEMA_HAT', xp2 + 2.9, yk, xp2 + 7, yk);
        B('SEMA_SEMBOL', xp2 + 7, yk - 0.8, 2.2, 1.6); F('SEMA_SEMBOL', [[xp2 + 9.2, yk - 0.8], [xp2 + 12.4, yk - 0.8], [xp2 + 9.2, yk + 0.8]]);
        T('SEMA_YAZI', xp2 + 7, yk + 1.6, 0.9, 'KAPI OTOMATİĞİ');
      }
    }
    if (!dis && H.plan && (H.plan.yangin.length || H.plan.zil.length)) { var Ey = zayifPlanBlok(H); if (Ey.length) { var bm2 = sinir(E), by2 = sinir(Ey); tasi(Ey, bm2.x2 + 14 - by2.x1, yTop - 4 - by2.y2); E = E.concat(Ey); } }
    if (o.malzeme) { var Em = zayifMalzeme(H); var bm = sinir(E), bt = sinir(Em); tasi(Em, bm.x2 + 10 - bt.x1, yTop - bt.y2); E = E.concat(Em); }
    return E;
  }
  // tesisat planından gelen yangın algılama (kat kat) ve zil tesisatı
  function zayifPlanBlok(H) {
    var E = [], pl = H.plan, L = function (k, x1, y1, x2, y2, d) { E.push({ t: 'L', k: k, x1: x1, y1: y1, x2: x2, y2: y2, d: !!d }); };
    var T = function (k, x, y, h, s, b) { E.push({ t: 'T', k: k, x: x, y: y, h: h, s: String(s), rot: 0, b: !!b }); };
    var y = 0;
    if (pl.yangin.length) {
      T('SEMA_BASLIK', 0, y, 1.8, 'YANGIN ALGILAMA (tesisat planından)', true); y -= 6;
      var yaziM = function (r) { return [['dedektor', 'DUMAN DEDEKTÖRÜ'], ['isidedektor', 'ISI DEDEKTÖRÜ'], ['yanbtn', 'İHBAR BUTONU'], ['siren', 'SİREN'], ['cikis', 'ÇIKIŞ ARMATÜRÜ']].filter(function (k) { return r[k[0]]; }).map(function (k) { return r[k[0]] + ' ' + k[1]; }).join(' · '); };
      var gen = pl.yangin.reduce(function (m, r) { return Math.max(m, yaziGen(yaziM(r), 1.05)); }, 20), xs0 = gen + 4, xr = xs0 + 16, y0 = y;
      pl.yangin.forEach(function (r) {
        T('SEMA_BASLIK', 0, y + 0.4, 1.4, r.no == null ? 'KAT BELİRTİLMEMİŞ' : zayifKatAd(r.kat), true);
        T('SEMA_YAZI', 0, y - 2.2, 1.05, yaziM(r));
        // dedektör simgesi + döngü
        var xs = xs0; E.push({ t: 'C', k: 'SEMA_SEMBOL', x: xs, y: y, r: 1.3 }); L('SEMA_SEMBOL', xs - 0.8, y - 0.5, xs + 0.8, y - 0.5); L('SEMA_SEMBOL', xs - 0.8, y - 0.5, xs, y + 0.8); L('SEMA_SEMBOL', xs, y + 0.8, xs + 0.8, y - 0.5);
        L('SEMA_HAT', xs + 1.3, y, xr, y); E.push({ t: 'C', k: 'SEMA_HAT', x: xr, y: y, r: 0.3 });
        y -= 10;
      });
      var yp = y - 2;
      var pw = Math.max(yaziGen('YANGIN ALARM KONTROL PANELİ', 1.15), yaziGen(pl.panelYer || 'yeri belirlenmedi (planda yok)', 1.0)) + 4;
      L('SEMA_HAT', xr, y0, xr, yp); E.push({ t: 'R', k: 'SEMA_SEMBOL', x: xr - pw / 2, y: yp - 7, w: pw, h: 7 });
      T('SEMA_YAZI', xr - pw / 2 + 2, yp - 2.6, 1.15, 'YANGIN ALARM KONTROL PANELİ', true); T('SEMA_ETIKET', xr - pw / 2 + 2, yp - 5, 1.0, pl.panel ? (pl.panelYer || 'yeri tesisat planında') : 'yeri belirlenmedi (planda yok)');
      T('SEMA_ETIKET', 0, yp - 10, 1.0, 'Simge: duman dedektörü · hat: kat döngüsü panele, kablo ' + (H.Z.yanginKablo || 'JE-H(St)H 2x2x0,8 FE180'));
      T('SEMA_ETIKET', xr + 1.2, (y0 + yp) / 2, 1.0, H.Z.yanginKablo || 'JE-H(St)H 2x2x0,8 FE180');
      y = yp - 14;
    }
    if (pl.zil.length) {
      T('SEMA_BASLIK', 0, y, 1.8, 'ZİL TESİSATI (tesisat planından)', true); y -= 5;
      pl.zil.forEach(function (z) { T('SEMA_YAZI', 0, y, 1.05, z.yer + ': ' + z.zil + ' zil, ' + z.zilbtn + ' zil butonu · daire panosundan, zil trafosu'); y -= 3.2; });
    }
    return E;
  }
  function birlesikCiz(P, R) {
    var K = semaCiz(P, R), m = K.meta || {}, E = K.filter(function (e) { return !e.esz; });
    if (!m.bantlar || !m.bantlar.length || m.kx2 == null) { E.push({ t: 'T', k: 'SEMA_KORUMA', x: 0, y: (E.length ? sinir(E).y1 : 0) - 8, h: 2, s: 'Birleşik şema için abonelerin katlarını girin (Aboneler sayfası).', rot: 0 }); return E; }
    var satirY = {}; Object.keys(m.yOf).forEach(function (i) { satirY[i] = m.yOf[i]; }); Object.keys(m.altYOf).forEach(function (i) { satirY[i] = m.altYOf[i]; });
    // kolon şemasında solda ve sağda aynı yükseklikte duran daireler zayıf akım tarafında üst üste gelmesin: aynı satırı paylaşanlar ayrılır
    var esY = {};
    var zh = zayifHesap(P, R), sira = [];
    zh.dahil.forEach(function (q) { if (satirY[q.i] != null) sira.push(q.i); (q.alts || []).forEach(function (a) { if (satirY[a.id] != null) sira.push(a.id); }); });
    sira.forEach(function (id) { var k = Math.round(satirY[id] * 10); (esY[k] = esY[k] || []).push(id); });
    Object.keys(esY).forEach(function (k) { var l = esY[k]; if (l.length < 2) return; var adim = Math.min(11, 18 / (l.length - 1) * 0 + 11), y0 = satirY[l[0]]; l.forEach(function (id, j) { satirY[id] = y0 + (l.length - 1) * adim / 2 - j * adim; }); });
    var b0 = m.bantlar[0], bS = m.bantlar[m.bantlar.length - 1], cati = 36;
    var Zs = zayifCiz(P, R, { yer: { x0: m.kx2 + 8, satirY: satirY, yUst: bS.y2, yAltBant: b0.y1 } }), zm = Zs.meta || { xEnd: m.kx2 + 60 };
    var xE = zm.xEnd + 6, L = function (x1, y1, x2, y2) { E.push({ t: 'L', k: 'SEMA_CERCEVE', x1: x1, y1: y1, x2: x2, y2: y2 }); };
    // kat bantları zayıf akım tarafına uzar, üstte çatı bandı açılır
    m.bantlar.forEach(function (b) { L(m.kx2, b.y1, xE, b.y1); }); L(m.kx2, bS.y2, xE, bS.y2); L(xE, b0.y1, xE, bS.y2 + cati);
    L(m.kx1, bS.y2 + cati, xE, bS.y2 + cati); L(m.kx1, bS.y2, m.kx1, bS.y2 + cati); L(m.kx1 + 6, bS.y2, m.kx1 + 6, bS.y2 + cati);
    var hh = 2.2, w2 = yaziGen('ÇATI', hh); E.push({ t: 'T', k: 'SEMA_BASLIK', x: m.kx1 + 3 + hh / 2, y: bS.y2 + cati / 2 - w2 / 2, h: hh, s: 'ÇATI', rot: 90 });
    E.push({ t: 'T', k: 'SEMA_BASLIK', x: m.kx1 + 10, y: bS.y2 + cati - 5, h: 1.7, s: 'KUVVETLİ AKIM', rot: 0, b: true });
    var zk = zh.proje.kaynakI, pz = zk != null && m.pano ? m.pano[zk] : null;
    if (pz && zm.besleme) {   // zil / diafon linyesi: daire (ya da ortak alan) panosunun altından interkom adaptörüne
      // kolon kablosunu kesmesin: panonun üstünden çıkar, kaçak akım yazılarının üzerinden sağa, şema kenarından aşağı iner
      var bx = zm.besleme.x, by = zm.besleme.y, xr = (m.kxD || m.kx2) - 3, xs = pz.cx + (pz.sol ? 1.45 : 1.4), yk = pz.y + 8.5, Lz = function (x1, y1, x2, y2) { E.push({ t: 'L', k: 'SEMA_HAT', x1: x1, y1: y1, x2: x2, y2: y2, d: true }); };
      Lz(xs, pz.ust, xs, yk); Lz(xs, yk, xr, yk); Lz(xr, yk, xr, by); Lz(xr, by, bx, by);
      E.push({ t: 'C', k: 'SEMA_HAT', x: xs, y: pz.ust, r: 0.3 });
      E.push({ t: 'T', k: 'SEMA_ETIKET', x: xs + 1.5, y: yk + 0.6, h: 1.1, s: (zh.proje.diafonSig || '') + ' · ' + zh.proje.kaynakYazi, rot: 0 });
    }
    // zayıf akım topraklaması: Z.A.K. / T.K. topraklama barası → kolon şemasındaki ana PDB (tek PDB, örnek projelerdeki gibi)
    if (m.esZ) {
      var ez = m.esZ, Lp = function (x1, y1, x2, y2) { E.push({ t: 'L', k: 'SEMA_PE', x1: x1, y1: y1, x2: x2, y2: y2, d: true }); };
      if (zm.pe) {
        var xp = zm.pe.x - 9;
        Lp(ez.x, -17.75, ez.x, ez.y); Lp(ez.x, ez.y, xp, ez.y); Lp(xp, ez.y, xp, zm.pe.y); Lp(xp, zm.pe.y, zm.pe.x, zm.pe.y);
        E.push({ t: 'T', k: 'SEMA_YAZI', x: ez.xe + 1.4, y: ez.y + 0.7, h: 1.2, s: 'Zayıf akım topraklaması (Z.A.K., T.K., anten, diafon)', rot: 0 });
        E.push({ t: 'T', k: 'SEMA_ETIKET', x: ez.xe + 1.4, y: ez.y - 2.1, h: 1.2, s: ez.kesit + ' mm² Cu', rot: 0 });
        E.push({ t: 'T', k: 'SEMA_ETIKET', x: xp + 0.8, y: zm.pe.y - 4, h: 1.0, s: ez.kesit + ' mm² Cu', rot: 0 });
      } else K.forEach(function (e) { if (e.esz) E.push(e); });
    }
    E = E.concat(Zs);
    // başlık: tüm genişliğe ortalı
    var bas = 'KUVVETLİ + ZAYIF AKIM KOLON ŞEMASI', mx = (m.kx1 + xE) / 2, yb = bS.y2 + cati + 12;
    E = E.filter(function (e) { return !(e.t === 'T' && (e.s === 'KOLON ŞEMASI' || (P.ad && e.s === String(P.ad) && Math.abs(e.y - (m.baslikY - 4.2)) < 0.5))); });
    E.push({ t: 'T', k: 'SEMA_BASLIK', x: mx - yaziGen(bas, 4.6) / 2, y: yb, h: 4.6, s: bas, rot: 0, al: 'c', cx: mx, b: true });
    if (P.ad) E.push({ t: 'T', k: 'SEMA_YAZI', x: mx - yaziGen(String(P.ad), 2) / 2, y: yb - 4.2, h: 2, s: String(P.ad), rot: 0, al: 'c', cx: mx });
    return E;
  }
  function zayifTablo(E, x, y, baslik, kw, satir, hz) {
    var th = 4.0, Wt = kw.reduce(function (a, b) { return a + b; }, 0);
    E.push({ t: 'T', k: 'SEMA_BASLIK', x: x + Wt / 2 - yaziGen(baslik, 2) / 2, y: y + 2, h: 2, s: baslik, rot: 0, al: 'c', cx: x + Wt / 2, b: true });
    satir.forEach(function (sr, k) {
      var yy = y - k * th; E.push({ t: 'L', k: 'SEMA_CERCEVE', x1: x, y1: yy, x2: x + Wt, y2: yy });
      var xx = x; sr.forEach(function (c, j) {
        var s = String(c == null ? '' : c), h = 1.15, w = yaziGen(s, h); if (w > kw[j] - 1.6) { h = h * (kw[j] - 1.6) / w; w = kw[j] - 1.6; }
        var orta = (hz || [])[j] === 'c';
        E.push({ t: 'T', k: k ? 'SEMA_YAZI' : 'SEMA_BASLIK', x: orta ? xx + (kw[j] - w) / 2 : xx + 0.8, y: yy - th + 1.3, h: h, s: s, rot: 0, al: orta ? 'c' : '', cx: xx + kw[j] / 2, b: !k });
        xx += kw[j];
      });
    });
    var yb = y - satir.length * th; E.push({ t: 'L', k: 'SEMA_CERCEVE', x1: x, y1: yb, x2: x + Wt, y2: yb });
    var xx2 = x; E.push({ t: 'L', k: 'SEMA_CERCEVE', x1: x, y1: y, x2: x, y2: yb }); kw.forEach(function (w) { xx2 += w; E.push({ t: 'L', k: 'SEMA_CERCEVE', x1: xx2, y1: y, x2: xx2, y2: yb }); });
    return E;
  }
  function zayifMalzeme(H) { var E = []; zayifTablo(E, 0, 0, 'MALZEME LİSTESİ', [70, 12, 34], [['MALZEME', 'ADET', 'YERİ']].concat(H.malz.map(function (m) { return [m[0], m[1], m[2]]; })), ['', 'c', '']); return E; }
  function zayifNotlar(H) {
    var E = [], b = H.bina, n = b.n, s = [
      'Tesisat BTK Bina İçi Elektronik Haberleşme Tesisatı Teknik Şartnamesine uygun yapılacaktır (Elektrik İç Tesisleri Yönetmeliği, RG 21.02.2018/30339).',
      'Her daireye sistem odasından / ana giriş terminal kutusundan ayrı ve yekpare en az 1 adet CAT6 ve en az 3 kıl F/O kablo çekilecektir (md. 7.1, 5.5).',
      'F/O kılların 2 adedi daire zayıf akım panosunda, 1 adedi merkezi bir odada SC tip konnektörle sonlandırılacaktır (md. 7.5, 5.11).',
      'Çatı merkezi anteninden her daire zayıf akım panosuna en az 1 adet RG6 kablo yıldız olarak çekilecektir (md. 7.2, Ek-1).',
      'Daire panosundan CAT6 ve RG6 en az 3 bölüme (mutfak ve salon dahil) yıldız bağlantıyla, sıva altı dağıtılacaktır (md. 7.4, 7.6, 8.2).',
      'Daire zayıf akım panosu gömme ve kapaklı olacak, panoda 1 adet modem enerji prizi bulunacaktır; kablolar numaralandırılacaktır (md. 8.1, 8.3, 8.6).',
      b.odaZorunlu ? n + ' daire: zemin ya da bodrum katta en az ' + String(b.odaM2).replace('.', ',') + ' m² elektronik haberleşme sistem odası (kenar ve yükseklik ≥ 2 m, ≥ 4 elektrik prizi, topraklama barası) yapılacaktır (md. 5).' :
        n + ' daire: kablolar bina ana giriş terminal kutusunda sonlandırılacaktır; kutuda topraklama barası bulunacaktır (md. 5.10, 5.3).',
      b.odaZorunlu ? 'Sistem odasından çatıya en az ' + String(b.saftM2).replace('.', ',') + ' m² dikey şaft yapılacak, şaftta galvaniz kablo tavası kullanılacaktır (md. 6.2, 6.6).' : 'Dikey şaft yoksa sistem odası / terminal kutusundan çatıya en az 2 x Ø100 mm boru döşenecektir (md. 6.2).',
      'Şaft ile daire panosu arasında Ø50 mm ya da 2 x Ø32 mm, en az 10 atü boru kullanılacaktır (md. 6.8, 6.9).',
      'Bina ek odası ' + b.ekOda + ' olacak; ' + b.hdpe + ' x Ø100 mm HDPE boru en az 40 cm derinlikte döşenecektir (md. 10).',
      'Kablolar daire numarasıyla kalıcı olarak etiketlenecek, terminal kutusunda daire bilgilerini gösteren şema bulundurulacaktır (md. 5.7).',
      'Güvenlik kamerası ve diafon kabloları aynı şafttan geçebilir; kuvvetli akımdan ve nemden etkilenmeyecek şekilde tesis edilir (md. 6.4, 6.5).'
    ];
    E.push({ t: 'T', k: 'SEMA_BASLIK', x: 0, y: 2, h: 2, s: 'NOTLAR', rot: 0, b: true });
    var y = -2.5, W = 116;
    s.forEach(function (t, i) {
      var kel = (i + 1 + '. ' + t).split(' '), sat = '', satirlar = [];
      kel.forEach(function (k) { var d = sat ? sat + ' ' + k : k; if (yaziGen(d, 1.1) > W) { satirlar.push(sat); sat = '   ' + k; } else sat = d; });
      if (sat) satirlar.push(sat);
      satirlar.forEach(function (l) { E.push({ t: 'T', k: 'SEMA_YAZI', x: 0, y: y, h: 1.1, s: l, rot: 0 }); y -= 2.1; });
      y -= 0.6;
    });
    return E;
  }
  function zayifLejant() {
    var E = [], T = function (x, y, s) { E.push({ t: 'T', k: 'SEMA_YAZI', x: x, y: y, h: 1.15, s: s, rot: 0 }); };
    E.push({ t: 'T', k: 'SEMA_BASLIK', x: 0, y: 2, h: 2, s: 'SEMBOLLER', rot: 0, b: true });
    var y = -5;
    zsym(E, 'diafon', 7, y, 0.95); T(12, y - 0.5, 'Görüntülü diafon iç ünitesi'); y -= 8;
    zsym(E, 'tp', 6, y, 1.35); T(12, y - 0.5, 'Data / telefon prizi (CAT6)'); y -= 4.5;
    zsym(E, 'tv', 6, y, 1.35); T(12, y - 0.5, 'TV / uydu prizi (RG6)'); y -= 4.5;
    E.push({ t: 'R', k: 'SEMA_SEMBOL', x: 2.3, y: y - 1.2, w: 4.2, h: 2.4 }); E.push({ t: 'T', k: 'SEMA_YAZI', x: 2.3 + (4.2 - yaziGen('F/O', 1.1)) / 2, y: y - 0.55, h: 1.1, s: 'F/O', rot: 0 }); T(12, y - 0.5, 'Fiber optik sonlandırma (optik priz / ONT, ≥3 kıl F/O)'); y -= 4.5;
    E.push({ t: 'L', k: 'SEMA_SEMBOL', x1: 4, y1: y - 2.2, x2: 4, y2: y + 2.2 }); E.push({ t: 'L', k: 'SEMA_SEMBOL', x1: 4.7, y1: y - 2.2, x2: 4.7, y2: y + 2.2 }); T(12, y - 0.5, 'Daire zayıf akım panosu (modem) / ayırıcı'); y -= 9;
    zsym(E, 'kapi', 3.5, y, 1.3); T(12, y - 0.5, 'Bina giriş (kapı) paneli'); y -= 9;
    zsym(E, 'interkom', 4.5, y, 0.5); T(12, y - 0.5, 'İnterkom santrali'); y -= 5;
    E.push({ t: 'R', k: 'SEMA_SEMBOL', x: 0, y: y - 1.8, w: 9, h: 3.6 }); E.push({ t: 'L', k: 'SEMA_SEMBOL', x1: 0, y1: y + 1.8, x2: 9, y2: y - 1.8 }); T(12, y - 0.5, 'Z.A.K. / terminal kutusu, bina ek odası'); y -= 6;
    E.push({ t: 'L', k: 'SEMA_HAT', x1: 0, y1: y, x2: 9, y2: y, d: true }); T(12, y - 0.5, 'Data kolon hattı (CAT6 + F/O)'); y -= 3.5;
    E.push({ t: 'L', k: 'SEMA_HAT', x1: 0, y1: y, x2: 9, y2: y }); E.push({ t: 'C', k: 'SEMA_HAT', x: 9, y: y, r: 0.3 }); T(12, y - 0.5, 'TV / diafon hattı, kolona bağlantı');
    return E;
  }
  function zayifBloklar(P, R) {
    var H = zayifHesap(P, R), l = [zayifCiz(P, R), zayifMalzeme(H), zayifNotlar(H), zayifLejant()];
    return l;
  }

  var api = { ortakTesisat: ortakTesisat, ORTAK_TES: ORTAK_TES, baraliPano: baraliPano, kompTekHatCiz: kompTekHatCiz, yaziGen: yaziGen, temelDetay: temelDetay, birlesikCiz: birlesikCiz, birlesikPafta: function (P, R, M) { var H = zayifHesap(P, R); return paftaCiz(P, R, M, { bloklar: [birlesikCiz(P, R), zayifMalzeme(H), zayifLejant()], baslik: 'KUVVETLİ + ZAYIF AKIM TESİSATI PROJESİ', no: 'KZ' }); }, zayifCiz: zayifCiz, zayifHesap: zayifHesap, zayifKatNo: zayifKatNo, zayifKatAd: zayifKatAd, zayifPafta: function (P, R, M) { return paftaCiz(P, R, M, { bloklar: zayifBloklar(P, R), baslik: 'ZAYIF AKIM TESİSATI PROJESİ', no: 'Z' }); }, agbCiz: agbCiz, sntCiz: sntCiz, sembolListesiDxf: function () { var E = []; sembolListesiDxf(E); return E; }, kompPanoDxf: function (R) { var E = []; kompPanoDxf(E, R); return E; }, kabloAkimTablosu: function (R) { var E = []; kabloAkimTablosu(E, 0, 0, R); return E; }, boruCap: boruCap, boruCapTablosu: function () { var E = []; boruCapTablosu(E, 0, 0); return E; }, tekHatlar: tekHatlar, antet: function (P, M, R) { var E = []; antet(E, 0, 0, P, M, R); return E; }, kapak: kapakBey, aydinlatmaTablosu: function (R) { var E = []; aydinlatmaTablosu(E, 0, 0, R); return E; }, paftaCiz: paftaCiz, panoCiz: panoCiz, hesapCiz: hesapCiz, semaCiz: semaCiz, svg: svg, dxf: dxf, dxfR12: dxfR12, dxfYazici: YAZ, zip: zip, sinir: sinir, genislik: genislik };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanSema = api;
})(this);
