/* Oda oda eksik listesi (tesisat planı denetimi): planı mahal mahal gezer, eksiği yeriyle birlikte söyler. Yeni hesap ve yeni sınır yok; odalar, anahtar dağıtımı,
   linyeler ve hat ölçüleri kat.js, tesisat_duzen.js, linyele.js ve linyeduzen.js'ten okunur. DOM'suz; Node'da da çalışır. */
(function (root) {
  'use strict';
  var nd = typeof module !== 'undefined' && module.exports;
  function Kt() { return nd ? require('./kat.js') : root.TuelsanKat; }
  function Dz() { return nd ? require('./tesisat_duzen.js') : root.TuelsanDuzen; }
  function Ln() { return nd ? require('./linyele.js') : root.TuelsanLinye; }
  function Ld() { return nd ? require('./linyeduzen.js') : root.TuelsanLinyeDuzen; }
  function Tf() { return nd ? require('./tefris.js') : root.TuelsanTefris; }
  function Dk() { return nd ? require('./dairekur.js') : root.TuelsanDaireKur; }
  function kucuk(s) { return String(s || '').toLocaleLowerCase('tr'); }
  function r2(v) { return Math.round(v * 100) / 100; }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function met(v) { return v.toFixed(1).replace('.', ','); }
  var ORTAK = /merdiven|asans|şaft|saft|sahanl|baca|kat hol|bina hol|ayd[ıi]nl[ıi]k|galeri bo/, DIS = /balkon|teras|veranda/, HOL = /\bhol\b|hol[üu]|antre|koridor|giri[şs]|geçit/;

  // odada panodan gelen hattın parçaları: linye no → [[a, b]] (lamba bağlantısı hariç)
  function parcalar(pl, Mi, L) {
    var o = {}; L.forEach(function (l) {
      if (l.manuel) { ((pl.cad || {}).hatlar || []).forEach(function (h) { if (!h.linye || h.linye.no !== l.no || h.lamba) return; for (var i = 1; i < h.pts.length; i++) (o[l.no] = o[l.no] || []).push([h.pts[i - 1], h.pts[i]]); }); return; }
      if (l.rota) Ln().parcalar(l).forEach(function (s) { if (!s.d) (o[l.no] = o[l.no] || []).push([s.a, s.b]); });
    }); return o;
  }
  // parçayı en çok 10 cm'lik adımlara böler; f(orta nokta, adım boyu)
  function gez(P, f) { P.forEach(function (s) { var L = dist(s[0], s[1]), n = Math.max(1, Math.round(L / 0.1)); for (var i = 0; i < n; i++) { var u = (i + 0.5) / n; f([s[0][0] + (s[1][0] - s[0][0]) * u, s[0][1] + (s[1][1] - s[0][1]) * u], L / n, s); } }); }

  // armatürün gideceği yerde merdiven, şaft gibi çizgi kalabalığı var mı (80 x 80 cm içinden geçen en az üç çizgi): oraya taşımak önerilmez
  function kalabalik(Mi, p) {
    if ((Mi._ozel || []).some(function (o) { return /^(merdiven|asansor|asansör|saft|şaft)$/.test(o.tip) && p[0] > o.x1 - 0.35 && p[0] < o.x2 + 0.35 && p[1] > o.y1 - 0.35 && p[1] < o.y2 + 0.35; })) return true;
    var s = Mi.seg || [], n = 0; for (var i = 0; i < s.length; i += 5) { var a = [s[i], s[i + 1]], b = [s[i + 2], s[i + 3]], t0 = 0, t1 = 1, ok = true; for (var k = 0; k < 2 && ok; k++) { var d = b[k] - a[k], lo = p[k] - 0.4, hi = p[k] + 0.4; if (Math.abs(d) < 1e-9) { if (a[k] < lo || a[k] > hi) ok = false; continue; } var u = (lo - a[k]) / d, v = (hi - a[k]) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); if (t0 > t1) ok = false; } if (ok && ++n >= 3) return true; }
    return false;
  }
  // Dönüş: [{ oda, no (oda sırası; plan geneli -1), kod, tur: 'eksik' | 'öneri', mesaj, x, y, duzelt: 'ortala' | 'numara' | undefined, hedef: sembol sırası }]
  // opt.tekPlan: linye numaralarının 1'den başlaması da aranır (aynı daireye bağlı ikinci plan varsa aranmaz)
  function liste(pl, Mi, opt) {
    opt = opt || {}; var K = Kt(), D = Dz(), out = [], S = pl.semboller || [], g = function (q) { return (K.TUR[q.t] || {}).g || ''; }; if (!S.length) return out;
    var O = Mi ? K.odalar(Mi) : [], OM = {}, yab = O.length ? K.yabanciOdalar(pl, Mi) : {}, icinde = {}; O.forEach(function (o) { OM[o.i] = o; });
    var ek = function (o, kod, tur, mesaj, x, y, ust) { out.push(Object.assign({ oda: o ? o.isim : 'Plan geneli', no: o ? o.i : -1, kod: kod, tur: tur, mesaj: mesaj, x: r2(x), y: r2(y) }, ust || {})); };
    var orta = {}, ortasi = function (o) { if (orta[o.i]) return orta[o.i]; var Y = Ld().armYer(Mi, o, 1); return orta[o.i] = Y.merkez; }, adS = function (q) { return (K.TUR[q.t] || {}).ad || q.t; };
    S.forEach(function (q) { var o = O.length ? D.sortiOda(Mi, q) : -1; if (o >= 0) (icinde[o] = icinde[o] || []).push(q); });
    var gezilen = O.filter(function (o) { return !yab[o.i] && !ORTAK.test(kucuk(o.isim)) && o.A >= 1; });

    // --- oda oda: armatür, anahtar, priz, armatürün yeri
    var dag = O.length ? D.anahtarDagit(pl, Mi) : { eksik: [] }, anahsiz = {}; dag.eksik.forEach(function (o) { anahsiz[o.i] = 1; });
    Object.keys(dag.lam || {}).forEach(function (i) { if (!dag.lam[i].sem.length) anahsiz[D.sortiOda(Mi, S[i])] = 1; });   // buatı duruyor, anahtarı silinmiş
    var kuvvet = S.some(function (q) { return /^(isik|priz|priz3|anahtar|cihaz)$/.test(g(q)); });   // yalnız zayıf akım olan planda lamba, anahtar, priz aranmaz
    if (kuvvet) gezilen.forEach(function (o) {
      var ic = icinde[o.i] || [], ad = kucuk(o.isim), c = ortasi(o), isik = ic.filter(function (q) { return g(q) === 'isik'; }), dis = DIS.test(ad);
      if (!isik.length) ek(o, 'isik', dis ? 'öneri' : 'eksik', 'Armatür yok', c[0], c[1]);
      else if (anahsiz[o.i]) ek(o, 'anahtar', 'eksik', 'Armatürü yakan anahtar yok', c[0], c[1]);
      // EİTY md. 52 c-viii (Kontrol sekmesindeki "Oda başına priz sayısı" ile aynı sayılar): salon 20 m² üstü ve mutfak 2, oda ve banyo 1. Öbür yerlerde yalnız öneri
      var np = ic.filter(function (q) { return /^priz3?$/.test(g(q)); }).length, gerek = /salon|oturma/.test(ad) ? (o.A > 20 ? 2 : 1) : /mutfak/.test(ad) ? 2 : /banyo|duş|oda|yatak|çocuk|çalışma/.test(ad) ? 1 : 0;
      if (gerek && np < gerek) ek(o, 'priz', 'eksik', (np ? 'Priz ' + np + ' tane, en az ' + gerek + ' olmalı' : 'Priz yok') + ' (EİTY md. 52 c-viii)', c[0], c[1]);
      else if (!gerek && !dis && !ic.some(function (q) { return /^(priz|priz3|cihaz)$/.test(g(q)); }) && !/\bwc\b|tuvalet|hela|kiler/.test(ad)) ek(o, 'priz', 'öneri', 'Priz yok', c[0], c[1]);
      var A = ic.filter(function (q) { return Ld().armatur(q); }); if (A.length) {
        var Y = Ld().armYer(Mi, o, A.length).yer.slice(0, A.length), kal = A.slice(), en = null, sinir = Math.max(0.5, Math.min(o.a || 9, o.b || 9) * 0.15);
        Y.forEach(function (p) { var q = kal.sort(function (a, b) { return dist([a.x, a.y], p) - dist([b.x, b.y], p); }).shift(), u = q ? dist([q.x, q.y], p) : 0; if (q && (!en || u > en.u)) en = { u: u, q: q }; });
        if (en && en.u > sinir && !Y.some(function (p) { return kalabalik(Mi, p); })) ek(o, 'orta', 'öneri', (A.length > 1 ? 'Armatür en uygun yerinden ' : 'Armatür odanın ortasından ') + met(en.u) + ' m uzakta', en.q.x, en.q.y, { duzelt: 'ortala', hedef: S.indexOf(en.q) });
      }
    });

    // --- v245: küvet ve duşun kenarından 60 cm içinde priz ya da anahtar (EİTY md. 63). Küvet ve duş plandan tanınabildiyse bakılır
    if (O.length) { var TF = Tf().bul(opt.ham, Mi); S.forEach(function (q, i) { if (!/^(priz|priz3|anahtar)$/.test(g(q)) && !/^(camasir|kurutma)$/.test(q.t)) return; var no = D.sortiOda(Mi, q), k = (icinde[no] || []).indexOf(q) >= 0 && (TF[no] || {}).L && Tf().korumada(TF, no, q); if (k) ek(OM[no], 'koruma', 'eksik', adS(q) + ' ' + (k.u < 0.05 ? k.t + ' içinde ya da bitişiğinde' : (k.t === 'duş' ? 'duşa ' : 'küvete ') + Math.round(k.u * 100) + ' cm') + ', en az 60 cm olmalı (EİTY md. 63)', q.x, q.y, { hedef: i }); }); }

    // --- gece fikri 2027-01-01: mimari çizimde yazılı (F, BM, ÇM …) ya da çizili (ocak, çamaşır makinesi) cihazın çıkışı var mı. Yönetmelik şartı değildir, öneridir
    if (kuvvet && O.length) cihazYeri(pl, Mi, opt, OM, yab).forEach(function (z) { ek(OM[z.no], 'cihaz', 'öneri', (z.cizim ? 'Mimaride ' + z.ad.toLocaleLowerCase('tr') + ' çizili' : 'Mimaride "' + z.yazi + '" yazıyor') + ', ' + z.ad.toLocaleLowerCase('tr') + ' çıkışı yok', z.x, z.y, { duzelt: 'cihaz', cihaz: z.t }); });

    // --- aynı duvar yüzünde 40 cm'den yakın iki priz (sırt sırta olan başka yüzdedir, sayılmaz)
    var P = S.filter(function (q) { return /^priz3?$/.test(g(q)) && q.r != null && q.r !== ''; });
    P.forEach(function (a, i) { P.slice(i + 1).forEach(function (b) { var ra = a.r * Math.PI / 180, rb = b.r * Math.PI / 180; if (Math.cos(ra - rb) < 0.98) return; var dx = b.x - a.x, dy = b.y - a.y, dik = Math.abs(dx * Math.cos(ra) + dy * Math.sin(ra)), boy = Math.abs(-dx * Math.sin(ra) + dy * Math.cos(ra)); if (dik > 0.1 || boy > 0.395) return;
      var no = O.length ? D.sortiOda(Mi, a) : -1; ek(OM[no], 'yakin', 'öneri', 'Aynı duvarda iki priz ' + Math.round(boy * 100) + ' cm arayla', (a.x + b.x) / 2, (a.y + b.y) / 2, { hedef: S.indexOf(b) }); }); });

    // --- linyesiz, oda dışında ya da panoya bağlanmayan sembol
    S.forEach(function (q, i) { var gr = g(q); if (!gr) return; var no = O.length ? D.sortiOda(Mi, q) : -1;
      if (gr !== 'zayif' && typeof q.l !== 'number') ek(OM[no], 'linyesiz', 'eksik', adS(q) + ' linyesiz', q.x, q.y, { hedef: i }); });
    var L = K.linyeler(pl, {}, Mi).filter(function (l) { return S.some(function (q) { return q.l === l.no && g(q) && g(q) !== 'zayif'; }); });
    if (pl.cad && pl.cad.hatlar && pl.cad.hatlar.length) { var bag = {}; (pl.cad.baglar || []).forEach(function (b) { if (b.hedef.tip === 'sembol') bag[b.hedef.id] = 1; });
      Ln().kopukSem(pl).forEach(function (q) { var i = S.indexOf(q); ek(OM[O.length ? D.sortiOda(Mi, q) : -1], 'bagsiz', 'eksik', adS(q) + ' L' + q.l + ' hattına bağlı değil', q.x, q.y, { hedef: i, duzelt: 'bagla' }); });
      L.forEach(function (l) { if (!l.manuel || !l.dokum || !l.dokum.manuel || l.dokum.manuel.panoBagli) return; var q = S.filter(function (z) { return z.l === l.no; })[0]; ek(null, 'panosuz', 'eksik', 'L' + l.no + ' panoya bağlanmıyor', q.x, q.y); }); }

    // --- v245 (kullanıcı kararı): 9 armatüre kadar tek aydınlatma linyesi
    var fzA = Ln().aydFazla(pl, opt.sec); if (fzA) { var qA = S.filter(function (q) { return g(q) === 'isik' && typeof q.l === 'number'; })[0]; ek(null, 'aydlinye', 'öneri', fzA.n + ' armatür ' + fzA.var + ' linyeye bölünmüş, ' + fzA.gerek + ' linye yeter', qA.x, qA.y, { duzelt: 'aydtopla' }); }

    Ln().karisik(pl).forEach(function (q) { ek(OM[O.length ? D.sortiOda(Mi, q) : -1], 'karisik', 'eksik', adS(q) + ' L' + q.l + (Ln().linSinif(pl, q.l) === 'isik' ? ' aydınlatma linyesinde, ayrı linye olmalı' : ' linyesinde başka sortilerle birlikte, ayrı linye olmalı'), q.x, q.y, { hedef: S.indexOf(q), duzelt: 'bagla' }); });

    // --- linye numarası atlıyor
    var nos = L.map(function (l) { return l.no; }).sort(function (a, b) { return a - b; }), atl = []; if (nos.length) { for (var n = opt.tekPlan ? 1 : nos[0]; n < nos[nos.length - 1]; n++) if (nos.indexOf(n) < 0) atl.push(n); if (atl.length) { var q0 = S.filter(function (z) { return z.l === nos[nos.length - 1]; })[0]; ek(null, 'numara', 'eksik', 'Linye numarası atlıyor: ' + atl.slice(0, 8).join(', ') + ' yok', pl.pano ? pl.pano.x : q0.x, pl.pano ? pl.pano.y : q0.y, { duzelt: 'numara' }); } }

    // --- hat ıslak hacimden, daire dışından ya da duvarın içinden gidiyor
    if (O.length && pl.pano) hatKusur(pl, Mi, L, S, OM, yab, ek);
    out.sort(function (a, b) { return (a.no < 0 ? 1 : 0) - (b.no < 0 ? 1 : 0) || (a.no < 0 ? 0 : String(a.oda).localeCompare(String(b.oda), 'tr') || a.no - b.no) || (a.tur === 'öneri' ? 1 : 0) - (b.tur === 'öneri' ? 1 : 0); });
    return out;
  }

  // kısa kod yalnız cihazın olabileceği mahalde aranır ("F" mutfak dışında aks ya da faz adı olabilir); cihazın adı açıkça yazılıysa her mahalde
  var KISA_YER = { firin: /mutfak/, bulasik: /mutfak/, suisitici: /mutfak/, camasir: /mutfak|banyo|duş|çamaşır|balkon|teras|kiler/, termosifon: /banyo|duş|mutfak|balkon/, kombi: /mutfak|balkon|teras|banyo|kiler/ };
  function cihazYeri(pl, Mi, opt, OM, yab) {
    var K = Kt(), D = Dz(), DK = Dk(), S = pl.semboller || [], out = [], gor = {}, adi = {}; DK.CIHAZ.forEach(function (c) { adi[c[0]] = c[1]; }); adi.ocak = 'Ocak';
    var varMi = function (no, L, x, y) { return S.some(function (q) { return L.indexOf(q.t) >= 0 && (D.sortiOda(Mi, q) === no || Math.hypot(q.x - x, q.y - y) < 1); }); };   // duvarın öbür yüzündeki ya da 1 m içindeki çıkış da sayılır
    var al = function (no, t, L, x, y, ek) { if (no < 0 || !OM[no] || yab[no] || gor[no + t] || varMi(no, L, x, y)) return; gor[no + t] = 1; out.push(Object.assign({ no: no, t: t, ad: adi[t] || (K.TUR[t] || {}).ad || t, x: x, y: y }, ek)); };
    (Mi.yazilar || []).forEach(function (y) { var s = String(y.s).trim(), b = s.toLocaleUpperCase('tr'), h = y.h || 0.12, x0 = y.x + s.length * h * 0.37, y0 = y.y + h / 2, no = D.odaNo(Mi, x0, y0, 2); if (no < 0 || !OM[no]) return;
      Object.keys(DK.YAZI).forEach(function (t) { if (!DK.YAZI[t].test(b) || b.replace(/[^A-ZÇĞİÖŞÜ]/g, '').length <= 2 && !KISA_YER[t].test(kucuk(OM[no].isim))) return; al(no, t, t === 'termosifon' ? ['termosifon', 'kombi'] : [t], x0, y0, { yazi: s }); }); });
    var TF = Tf().bul(opt.ham, Mi); Object.keys(TF).forEach(function (i) { TF[i].L.forEach(function (k) { var x = (k.x1 + k.x2) / 2, y = (k.y1 + k.y2) / 2; if (k.t === 'ocak') al(+i, 'ocak', ['ocak', 'firin'], x, y, { cizim: 1 }); else if (k.t === 'makine') al(+i, 'camasir', ['camasir'], x, y, { cizim: 1 }); }); });
    return out;
  }

  function hatKusur(pl, Mi, L, S, OM, yab, ek) {
    var K = Kt(), D = Dz(), P = parcalar(pl, Mi, L), W = K.duvarlar(Mi), X = Ln(), DS = X.duvarSem(pl), pn = pl.pano;
    var en = function (H, k, p, u) { var h = H[k] = H[k] || { t: 0, L: [] }; h.t += u; h.L.push(p); }, ort = function (h) { return h.L[Math.floor(h.L.length / 2)]; };
    L.forEach(function (l) {
      var var_ = {}, isl = {}, ds = {}, dv = {}; S.forEach(function (q) { if (q.l === l.no) var_[D.sortiOda(Mi, q)] = 1; });
      gez(P[l.no] || [], function (p, u, s) {
        var od = D.odaNo(Mi, p[0], p[1], 0), o = OM[od]; if (Math.hypot(p[0] - pn.x, p[1] - pn.y) < 0.9) return;
        if (o && D.islakMi(o.isim) && !DIS.test(kucuk(o.isim)) && !var_[od] && !yab[od]) en(isl, od, p, u);
        if (o ? ORTAK.test(kucuk(o.isim)) || yab[od] : od < 0 && D.disMi(Mi, p[0], p[1])) en(ds, 'x', p, u);   // bina dışı, merdiven / asansör / şaft ya da komşu daire
        // duvarın içinde: iki duvar çizgisinin arasında ya da çizginin üstünde boyuna gidiş (sembolün duvara giden sapı sayılmaz)
        var k = Math.abs(s[0][0] - s[1][0]) < 0.004 ? 0 : Math.abs(s[0][1] - s[1][1]) < 0.004 ? 1 : -1, al = 9, us = 9; if (k < 0 || dist(s[0], s[1]) < 0.4 || X.sapMi(s[0], s[1], DS)) return;
        W.forEach(function (w) { if (Math.abs(w[k] - w[2 + k]) > 0.01 || Math.abs(w[k] - p[k]) > 0.6 || p[1 - k] < Math.min(w[1 - k], w[3 - k]) || p[1 - k] > Math.max(w[1 - k], w[3 - k])) return; var f = w[k] - p[k]; if (f <= 0) al = Math.min(al, -f); if (f >= 0) us = Math.min(us, f); }); if (Math.min(al, us) < 0.03 || al + us < 0.26) en(dv, 'x', p, u);
      });
      Object.keys(isl).forEach(function (od) { if (isl[od].t < 0.3) return; var p = ort(isl[od]); ek(OM[od], 'islak', 'eksik', 'L' + l.no + ' bu odadan ' + met(isl[od].t) + ' m geçiyor, burada sortisi yok', p[0], p[1]); });
      if (dv.x && dv.x.t >= 0.4) { var p1 = ort(dv.x); ek(null, 'duvar', 'eksik', 'L' + l.no + ' ' + met(dv.x.t) + ' m duvarın içinden gidiyor', p1[0], p1[1]); }
      if (ds.x && ds.x.t >= 0.3) { var p2 = ort(ds.x); ek(null, 'dis', 'eksik', 'L' + l.no + ' ' + met(ds.x.t) + ' m dairenin dışından gidiyor', p2[0], p2[1]); }
    });
  }

  // boş numaralar kapanır, sıra bozulmaz. Dönüş: değişen linye sayısı
  function numaraSirala(pl, ilk) {
    var K = Kt(), v = {}; (pl.semboller || []).forEach(function (q) { if (typeof q.l === 'number') v[q.l] = 1; }); ((pl.cad || {}).hatlar || []).forEach(function (h) { if (h.linye && h.linye.no != null) v[h.linye.no] = 1; });
    var L = Object.keys(v).map(Number).sort(function (a, b) { return a - b; }), h = {}, n = 0; L.forEach(function (no, i) { h[no] = (ilk || 1) + i; if (h[no] !== no) n++; }); if (n) K.numaraEsle(pl, h); return n;
  }
  var api = { liste: liste, numaraSirala: numaraSirala, kalabalik: kalabalik };
  if (nd) module.exports = api; else root.TuelsanOdaEksik = api;
})(typeof window !== 'undefined' ? window : this);
