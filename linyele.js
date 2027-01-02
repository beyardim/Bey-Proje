/* v233: tıklayarak ve çizerek linyeleme. Saf modül (DOM yok, Node'da da çalışır). Koordinatlar metre.
   - Tıklama: seçilen semboller tek linye olur; güzergâhı otomatik motor çizer. Linye elle çizilmişse sembol duvar dibinden o hatta bağlanır.
   - Çizim: kabaca çizilen kırık çizgi yatay / dikey yapılır, yakın duvarın dibine çekilir, ucu ve köşesi sembole / panoya / hatta bağlanır.
     Çizilen yol korunur: her parça yalnız kendi doğrultusuna dik, en çok CEK kadar kayar; başka güzergâh aranmaz.
   - Bu yolla çizilen hatların linyesinde kitap:1 vardır: pafta görünümü otomatik linyelerle aynıdır (kat.js planE).
   - Sembolde lel:1 = linyesini kullanıcı verdi; "Otomatik linyele" ona dokunmaz. */
(function (root) {
  'use strict';
  var nd = typeof module !== 'undefined' && module.exports;
  function Kt() { return nd ? Kt.m || (Kt.m = require('./kat.js')) : root.TuelsanKat; }
  function Cd() { return nd ? Cd.m || (Cd.m = require('./tesisat_cad.js')) : root.TuelsanCad; }
  function Dz() { return nd ? Dz.m || (Dz.m = require('./tesisat_duzen.js')) : root.TuelsanDuzen; }
  var ARA = 0.1, SERIT = 0.05, CEK = 0.7, SINIR = { priz: 7, isik: 9, priz3: 4 };
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function g(q) { var T = Kt().TUR[q.t]; return T ? T.g : ''; }
  function linyelenir(q) { var x = g(q); return !!x && x !== 'zayif'; }
  function nrm(q) { return q.r == null || q.r === '' ? null : [Math.round(Math.cos(q.r * Math.PI / 180) * 1e6) / 1e6, Math.round(Math.sin(q.r * Math.PI / 180) * 1e6) / 1e6]; }
  function tavanLamba(q) { return g(q) === 'isik' && q.t !== 'aplik'; }
  function linyesizler(pl) { return (pl.semboller || []).filter(function (q) { return linyelenir(q) && typeof q.l !== 'number'; }); }
  function enBuyuk(pl) { var m = 0; (pl.semboller || []).forEach(function (q) { if (typeof q.l === 'number') m = Math.max(m, q.l); }); ((pl.cad || {}).hatlar || []).forEach(function (h) { if (h.linye) m = Math.max(m, h.linye.no || 0); }); return m; }
  function manuelMi(pl, no) { return ((pl.cad || {}).hatlar || []).some(function (h) { return h.linye && h.linye.no === no; }); }
  function bagliMi(pl, q) { return !!q.id && ((pl.cad || {}).baglar || []).some(function (b) { return b.hedef.tip === 'sembol' && b.hedef.id === q.id; }); }

  // sınır aşımları ve karışık tür: engellemez, yalnız metin döner
  function uyarilar(pl, no) {
    var s = (pl.semboller || []).filter(function (q) { return q.l === no && linyelenir(q); }), n = { priz: 0, isik: 0, priz3: 0, cihaz: 0, anahtar: 0 }, u = [];
    s.forEach(function (q) { n[q.t === 'priz3' ? 'priz3' : g(q)]++; });
    if (n.priz > SINIR.priz) u.push('L' + no + ': ' + n.priz + ' priz var, en çok ' + SINIR.priz + ' olmalı');
    if (n.isik > SINIR.isik) u.push('L' + no + ': ' + n.isik + ' armatür var, en çok ' + SINIR.isik + ' olmalı');
    if (n.cihaz && s.length > 1) u.push('L' + no + ': fırın, bulaşık, çamaşır gibi cihazlar tek başına ayrı linye olmalı');
    else if ((n.priz || n.priz3) && (n.isik || n.anahtar)) u.push('L' + no + ': priz ve aydınlatma aynı linyede');
    else if (n.priz && n.priz3) u.push('L' + no + ': tek fazlı ve üç fazlı priz aynı linyede');
    return u;
  }

  // ------------------------------------------------------------------ otomatik linye: yalnız serbest semboller
  // hepsi: linyesiz yoksa kullanıcının vermediği linyeler yeniden dağıtılır. Dönüş: linyelenen sembol sayısı
  function otomatik(pl, Mi, sec, hepsi) {
    var K = Kt(), D = Dz(), S = linyesizler(pl);
    if (!S.length && hepsi) { var hs = ((pl.cad || {}).hatlar || []).filter(function (h) { return h.linye && h.linye.oto; }).map(function (h) { return h.id; }); if (hs.length) { var hn = {}; hs.forEach(function (id) { hn[Cd().hatBul(pl, id).linye.no] = 1; }); var kor = pl.semboller.filter(function (q) { return hn[q.l]; }).map(function (q) { return [q, q.l]; }); hatSil(pl, hs); kor.forEach(function (z) { z[0].l = z[1]; delete z[0].lel; }); }
      S = (pl.semboller || []).filter(function (q) { return linyelenir(q) && !q.lel && !manuelMi(pl, q.l); }); S.forEach(function (q) { delete q.l; }); }
    if (!S.length) return 0;
    // v245 (kullanıcı kararı): yeni armatür, 9 sortiye dolmamış aydınlatma linyesine katılır; her armatüre ayrı linye açılmaz. Konutta en az iki aydınlatma linyesi (EİTY md. 52 d-xi) korunur
    var kat = 0; S.filter(function (q) { return g(q) === 'isik'; }).sort(function (a, b) { return S.indexOf(a) - S.indexOf(b); }).forEach(function (q) { var L = aydLinye(pl), nos = Object.keys(L), top = nos.reduce(function (t, n) { return t + L[n].length; }, 0); if (!nos.length || nos.length < gerekAyd(top + 1, sec)) return;
      nos.map(function (n) { return { n: +n, d: Math.min.apply(null, L[n].map(function (w) { return dist([w.x, w.y], [q.x, q.y]); })) }; }).filter(function (z) { return L[z.n].length < AYD_EN; }).sort(function (a, b) { return a.d - b.d; }).some(function (z) { var y = JSON.stringify([pl.semboller.map(function (w) { return [w.l, w.lel]; }), pl.cad || null]), r = manuelMi(pl, z.n) ? tikla(pl, Mi, [q], z.n) : { ok: true }; if (!manuelMi(pl, z.n)) { q.l = z.n; delete q.lel; } if (r.ok && q.l === z.n && (!manuelMi(pl, z.n) || bagliMi(pl, q))) { delete q.lel; kat++; return true; }
        y = JSON.parse(y); pl.semboller.forEach(function (w, i) { if (y[0][i][0] == null) delete w.l; else w.l = y[0][i][0]; if (y[0][i][1]) w.lel = y[0][i][1]; else delete w.lel; }); if (y[1]) pl.cad = y[1]; else delete pl.cad; return false; }); });
    if (kat) { var kalan = S.filter(function (q) { return typeof q.l !== 'number'; }); anahtarEsle(pl, Mi, S.filter(function (q) { return typeof q.l === 'number'; })); kalan = kalan.filter(function (q) { return typeof q.l !== 'number'; }); if (!kalan.length) return kat; S = kalan; }
    // tek başına eklenen anahtar da kendi linyesini açmaz: armatürünün linyesine geçer
    var yA = S.filter(function (q) { return g(q) === 'anahtar'; }); if (yA.length && Object.keys(aydLinye(pl)).length && !S.some(function (q) { return g(q) === 'isik'; })) { var nL = pl.semboller.filter(function (q) { return g(q) === 'isik' && typeof q.l === 'number' && !manuelMi(pl, q.l); }); anahtarEsle(pl, Mi, nL); yA.forEach(function (a) { if (typeof a.l === 'number') return; var en = pl.semboller.filter(function (q) { return g(q) === 'isik' && typeof q.l === 'number'; }).sort(function (x, y) { return dist([x.x, x.y], [a.x, a.y]) - dist([y.x, y.y], [a.x, a.y]); })[0]; if (!en) return; if (manuelMi(pl, en.l)) tikla(pl, Mi, [a], en.l); else a.l = en.l; if (typeof a.l === 'number') delete a.lel; });
      var say0 = S.length; S = S.filter(function (q) { return typeof q.l !== 'number'; }); kat += say0 - S.length; if (!S.length) return kat; }
    var m = enBuyuk(pl), aydVar = (pl.semboller || []).some(function (q) { return g(q) === 'isik' && typeof q.l === 'number'; });
    var alt = Object.assign({}, pl, { id: (pl.id || '') + '_lin', semboller: S, cad: undefined, rotaNokta: undefined, rotaAlt: undefined });
    if (m) alt.hatSecimYok = 1; delete alt.hatSecim; delete alt.koridor; K.otoLinye(alt, Mi, aydVar ? null : sec); if (!m) { if (alt.hatSecim) pl.hatSecim = alt.hatSecim; else delete pl.hatSecim; if (alt.koridor) pl.koridor = 1; else delete pl.koridor; } S.forEach(function (q) { if (typeof q.l === 'number') q.l += m; delete q.lel; });
    anahtarEsle(pl, Mi, S); return S.length + kat;
  }
  // v245: linye numarası var ama hattı yok (önceki sürümde elle hat görünümünde sonradan konan anahtar böyle ayrık kalıyordu): en yakın yerden kendi linyesine bağlanır. Dönüş: bağlanan sayısı
  // v247: armatürüne lamba hattıyla bağlı anahtar da, panodan gelen linyeye değmiyorsa ayrıktır (linye kesilmiş görünür). Vaviyen eşi yalnız lamba hattıyla beslenebilir
  function anaHat(pl, no) { return ((pl.cad || {}).hatlar || []).filter(function (h) { return h.linye && h.linye.no === no && !h.lamba; }); }
  function deger(pl, q, no) { return anaHat(pl, no == null ? q.l : no).some(function (h) { return Cd().polyYakin(h.pts, [q.x, q.y]).d < 0.006; }); }
  // v251: linyenin panoya bağlı parçası { hat id: 1 }. Ortasından hat silinmiş linyede panodan ayrı kalan parça da kopuktur. Pano hattı yoksa null
  function panoParca(pl, no) {
    var C = Cd(), H = anaHat(pl, no), g1 = {}, kuy = []; ((pl.cad || {}).baglar || []).forEach(function (b) { if (b.hedef.tip === 'pano') H.forEach(function (h) { if (h.id === b.hat && !g1[h.id]) { g1[h.id] = 1; kuy.push(h); } }); }); if (!kuy.length) return null;
    var S = (pl.semboller || []).filter(function (q) { return q.l === no; }), de = function (a, b) { return [a.pts[0], a.pts[a.pts.length - 1]].some(function (p) { return C.polyYakin(b.pts, p).d < 0.006; }); };
    while (kuy.length) { var h = kuy.pop(); H.forEach(function (x) { if (g1[x.id]) return; if (de(x, h) || de(h, x) || S.some(function (q) { return C.polyYakin(h.pts, [q.x, q.y]).d < 0.006 && C.polyYakin(x.pts, [q.x, q.y]).d < 0.006; })) { g1[x.id] = 1; kuy.push(x); } }); } return g1;
  }
  // kopuk parça bağlanırken kendi parçasına değil, panodan gelen gövdeye çekilir
  function parcaBagla(pl, Mi, q, no) { var P = panoParca(pl, no), G = P ? anaHat(pl, no).filter(function (h) { return !P[h.id]; }) : [], L = G.map(function (h) { return h.linye; }); G.forEach(function (h) { h.linye = Object.assign({}, h.linye, { no: -998 }); }); try { return hattaBagla(pl, Mi, q, no); } finally { G.forEach(function (h, i) { h.linye = L[i]; }); } }
  function kopukTum(pl) { return kopukSem(pl); }
  function kopukSem(pl) {
    var D = {}; return (pl.semboller || []).filter(function (q) { if (!linyelenir(q) || !q.id || typeof q.l !== 'number' || !manuelMi(pl, q.l)) return false; if (deger(pl, q)) { if (D[q.l] == null) D[q.l] = panosuz(pl, q.l) ? 1 : panoParca(pl, q.l) || 0; return D[q.l] === 1 || !!D[q.l] && !anaHat(pl, q.l).some(function (h) { return D[q.l][h.id] && Cd().polyYakin(h.pts, [q.x, q.y]).d < 0.006; }); }
      if (g(q) === 'isik' || q.t === 'vaviyen') return !pl.cad.hatlar.some(function (h) { return h.linye && h.linye.no === q.l && Cd().polyYakin(h.pts, [q.x, q.y]).d < 0.006; }); return true; });
  }
  // v250: panodan gelen aydınlatma linyesi olan planda soluk kalmış armatür ve anahtarlar; anahtarı olmayan odanın armatürleri (anahtarsiz)
  function aydGovde(pl) { return Object.keys(aydLinye(pl)).map(Number).filter(function (n) { return anaHat(pl, n).length && !panosuz(pl, n); }); }
  function soluk(pl) { return solukI(pl).concat(solukP(pl)); }
  function solukI(pl) { return aydGovde(pl).length ? (pl.semboller || []).filter(function (q) { return linyelenir(q) && sinif(q) === 'isik' && typeof q.l !== 'number'; }) : []; }
  // anahtar ile armatür arasında duvar var mı (aynı oda sayılan salon ve hol gibi)
  function duvarVar(Mi, a, L) { var n = nrm(a) || [0, 0], p = [a.x + n[0] * 0.12, a.y + n[1] * 0.12], W = Kt().duvarlar(Mi); return L.every(function (q) { return W.some(function (w) { return Cd().segKesis(p, [q.x, q.y], [w[0], w[1]], [w[2], w[3]]); }); }); }
  // v251: priz linyesi çizilmiş planda linyesiz kalan priz, yeri olan en yakın priz linyesine; yoksa (ve cihazlar) yeni linyeye
  function prizGovde(pl) { return C_no(pl).filter(function (n) { return linSinif(pl, n) === 'priz' && anaHat(pl, n).length && !panosuz(pl, n); }); }
  function C_no(pl) { return Cd().linyeNolari(pl).filter(function (n) { return manuelMi(pl, n); }); }
  function solukP(pl) { return prizGovde(pl).length ? (pl.semboller || []).filter(function (q) { return linyelenir(q) && sinif(q) !== 'isik' && typeof q.l !== 'number'; }) : []; }
  function solukPriz(pl, Mi, sec) {
    var S = solukP(pl), n = 0; if (!S.length) return 0; S.filter(function (q) { return sinif(q) === 'priz'; }).forEach(function (q) { var en = prizGovde(pl).map(function (no) { return { no: no, s: pl.semboller.filter(function (w) { return w.l === no; }).length, d: Math.min.apply(null, anaHat(pl, no).map(function (h) { return Cd().polyYakin(h.pts, [q.x, q.y]).d; })) }; }).filter(function (z) { return z.s < SINIR.priz; }).sort(function (a, b) { return a.d - b.d; })[0]; if (en) { var r = tikla(pl, Mi, [q], en.no); if (r.ok) n++; } });
    if (solukP(pl).length) n += otomatik(pl, Mi, sec, false); return n;
  }
  function hatliMi(pl, q) { return ((pl.cad || {}).hatlar || []).some(function (h) { return h.lamba && [h.pts[0], h.pts[h.pts.length - 1]].some(function (p) { return dist([q.x, q.y], p) < 0.02; }); }); }
  // Soluk armatürün odasında o odayı yakan anahtar yoksa kapı yanına bir anahtar konur; armatürler ona eşlenir ve hepsi dolmamış aydınlatma linyesine bağlanır. Çizilmiş hatlara dokunmaz
  function solukTamam(pl, Mi, sec) {
    var sp = solukPriz(pl, Mi, sec), S = solukI(pl), D = Dz(), ek = [], oda = {}; if (!S.length) return { say: sp, anahtar: [] }; esKaydet(pl); var OD = D.odaHarita(Mi), no = function (q) { return D.sortiOda(Mi, q); }, L0 = S.slice();
    S.filter(function (q) { return g(q) === 'isik'; }).forEach(function (q) { var o = no(q); if (OD[o]) (oda[o] = oda[o] || []).push(q); });
    Object.keys(oda).forEach(function (o) {
      var ic = pl.semboller.filter(function (q) { return g(q) === 'anahtar' && q.r != null && no(q) === +o; }), eslu = {}; pl.semboller.forEach(function (q) { if (q.anh && no(q) !== +o) eslu[q.anh] = 1; });
      var an = ic.filter(function (q) { return !eslu[q.id]; }).sort(function (a, b) { return dist([a.x, a.y], [oda[o][0].x, oda[o][0].y]) - dist([b.x, b.y], [oda[o][0].x, oda[o][0].y]); })[0];
      if (an && duvarVar(Mi, an, oda[o])) an = null;
      var islak = D.islakMi((OD[o] || {}).isim);   // banyo, WC: anahtar kapının dışında
      if (islak && !an) an = pl.semboller.filter(function (q) { return g(q) === 'anahtar' && pl.semboller.some(function (w) { return w.anh === q.id && no(w) === +o; }); })[0];
      if (!an) {
        var kp = Object.assign({}, pl, { semboller: JSON.parse(JSON.stringify(oda[o])), buatlar: [], cad: undefined }); kp.semboller.forEach(function (q) { delete q.anh; }); try { D.anahtarTamamla(kp, Mi, true); } catch (e) { return; }
        an = kp.semboller.slice(oda[o].length).filter(function (q) { return g(q) === 'anahtar' && (islak || no(q) === +o && !duvarVar(Mi, q, oda[o])); })[0];
        if (an && islak) { var y9 = pl.semboller.filter(function (q) { return g(q) === 'anahtar' && dist([q.x, q.y], [an.x, an.y]) < 0.6 && !hatliMi(pl, q) && !pl.semboller.some(function (w) { return w.anh === q.id; }); })[0]; if (y9) { oda[o].forEach(function (q) { q.anh = y9.id; }); return; } }
        if (!an && !islak) { var yk = pl.semboller.filter(function (q) { return g(q) === 'anahtar' && q.r != null && no(q) === +o && !duvarVar(Mi, q, oda[o]); }).sort(function (a, b) { return dist([a.x, a.y], [oda[o][0].x, oda[o][0].y]) - dist([b.x, b.y], [oda[o][0].x, oda[o][0].y]); })[0]; if (!yk) return; an = { t: 'anahtar', x: yk.x, y: yk.y, r: yk.r }; } if (!an) return;   // aynı duvardaki anahtarın yanına delete an.l; delete an.lel; if (an.t === 'vaviyen' || oda[o].length < 2) an.t = 'anahtar';
        var t = [-Math.sin(an.r * Math.PI / 180), Math.cos(an.r * Math.PI / 180)], oA = no(an), bos = function (x, y) { return pl.semboller.every(function (q) { return q.r == null || dist([q.x, q.y], [x, y]) > 0.25; }); }, x0 = an.x, y0 = an.y; [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 9, 0, 0.3, -0.3, 0.6, -0.6].some(function (u, ui) { if (u === 9) return false; var y = { t: an.t, x: x0 + t[0] * u, y: y0 + t[1] * u, r: an.r }; if (!bos(y.x, y.y) || no(y) !== oA) return false; if (ui < 7 && oda[o].some(function (w) { return dist([w.x, w.y], [y.x, y.y]) < 2 && Math.abs((w.x - y.x) * t[0] + (w.y - y.y) * t[1]) < 0.35; }) || ui && !Kt().enYakinDuvar(Mi, y.x, y.y, 0.08)) return false;   /* armatür anahtarın tam karşısındaysa lamba hattı sembolün üstünden geçer: duvar boyunca kayar */ an.x = r3(y.x); an.y = r3(y.y); return true; });
        var i = pl.semboller.length; while (pl.semboller.some(function (q) { return q.id === 'as' + i; })) i++; an.id = 'as' + i; pl.semboller.push(an); ek.push((OD[o] || {}).isim || 'Oda'); L0.push(an);
      }
      if (an) oda[o].forEach(function (q) { q.anh = an.id; });
    });
    // her oda grubu, gövdesi en yakın ve yeri olan aydınlatma linyesine
    var bek = L0.filter(function (q) { return typeof q.l !== 'number'; }), grup = {}; bek.forEach(function (q) { var k = no(q); (grup[k] = grup[k] || []).push(q); });
    Object.keys(grup).forEach(function (k) { var G = grup[k], is = G.filter(function (q) { return g(q) === 'isik'; }).length, an = G.concat(pl.semboller.filter(function (q) { return G.some(function (w) { return w.anh === q.id; }); })).filter(function (q) { return g(q) === 'anahtar'; })[0] || G[0], A = aydLinye(pl);
      if (typeof an.l === 'number' && A[an.l] && A[an.l].length + is <= AYD_EN) { tikla(pl, Mi, G, an.l); return; }
      var hd = aydGovde(pl).filter(function (n) { return (A[n] || []).length + is <= AYD_EN; }).map(function (n) { return { n: n, d: Math.min.apply(null, anaHat(pl, n).map(function (h) { return Cd().polyYakin(h.pts, [an.x, an.y]).d; })) }; }).sort(function (a, b) { return a.d - b.d; })[0];
      if (hd) { G.sort(function (a, b) { return (g(a) === 'anahtar' ? 0 : 1) - (g(b) === 'anahtar' ? 0 : 1); }); tikla(pl, Mi, G, hd.n); } });
    if (solukI(pl).length) otomatik(pl, Mi, sec, false); if (kopukSem(pl).length) onar(pl, Mi, sec); toparla(pl, Mi, 1); return { say: sp + L0.filter(function (q) { return typeof q.l === 'number'; }).length, anahtar: ek };
  }
  function panosuz(pl, no) { return !!pl.pano && !Cd().linyeOlcu(pl, no).panoBagli; }
  function kopukBagla(pl, Mi, sec) { var n0 = kopukSem(pl).length; if (!n0) return 0; onar(pl, Mi, sec); return Math.max(0, n0 - kopukSem(pl).length); }
  // v249 (kullanıcı kararı): priz ile armatür asla aynı linyede olmaz. Türler: 'isik' (armatür ve anahtar), 'priz', 'priz3', 'cihaz' (her biri tek başına)
  function sinif(q) { var x = g(q); return x === 'anahtar' ? 'isik' : q.t === 'priz3' ? 'priz3' : x; }
  function linSinif(pl, no, haric) {   // linyenin türü: çoğunluk (eşitse aydınlatma); sembolü yoksa çizilmiş hattın türü
    var v = {}; (pl.semboller || []).forEach(function (q) { if (q.l === no && linyelenir(q) && !(haric && haric.indexOf(q) >= 0)) v[sinif(q)] = (v[sinif(q)] || 0) + 1; }); var k = ['isik', 'priz', 'priz3'].filter(function (x) { return v[x]; }).sort(function (a, b) { return v[b] - v[a]; })[0] || (v.cihaz ? 'cihaz' : ''); if (k) return k;
    var h = ((pl.cad || {}).hatlar || []).filter(function (x) { return x.linye && x.linye.no === no && x.linye.kitap && x.linye.tur; })[0]; return h && !(haric && haric.length) ? h.linye.tur : '';
  }
  function uyar(pl, q, no) { var k = linSinif(pl, no, [q]), s = sinif(q); return !k || k === s && s !== 'cihaz'; }   // sembol bu linyeye girebilir mi
  var TUR_AD = { isik: 'aydınlatma', priz: 'priz', priz3: 'üç fazlı priz', cihaz: 'cihaz' };
  function uymaz(pl, q, no) { var k = linSinif(pl, no, [q]); return (Kt().TUR[q.t] || {}).ad + ' L' + no + ' linyesine girmez: ' + (k === 'cihaz' || sinif(q) === 'cihaz' ? 'cihaz tek başına linye ister' : TUR_AD[k] + ' linyesi'); }
  // gece 2026-12-30: seçilen sembollerin türü değişir. Yer, yön, linye ve hat bağı aynı kalır; linye kuralı bozulacaksa hiçbiri değişmez. Dönüş: { ok, say, msg }
  var TUR_ES = [['priz', 'etanj', 'priz3'], ['lamba', 'ledpanel', 'lineer', 'avize', 'etanjL', 'spot'], ['anahtar', 'komutator', 'vaviyen']];   // aynı yere konabilen türler (aplik duvarda, tavan armatürleri tavanda)
  function turler(L) { return L.length ? TUR_ES.filter(function (E) { return L.every(function (q) { return E.indexOf(q.t) >= 0; }); })[0] || [] : []; }
  function turDegis(pl, L, t) {
    if (turler(L).indexOf(t) < 0) return { ok: false, msg: 'Bu semboller aynı türden değil' }; var D = L.filter(function (q) { return q.t !== t; }); if (!D.length) return { ok: true, say: 0 };
    var nos = {}; D.forEach(function (q) { if (typeof q.l === 'number') nos[q.l] = 1; }); var U = function () { return Object.keys(nos).reduce(function (o, n) { return o.concat(uyarilar(pl, +n)); }, []); }, k0 = karisik(pl).length, u0 = U(), eski = D.map(function (q) { return q.t; }); D.forEach(function (q) { q.t = t; });
    var u1 = U().filter(function (x) { return u0.indexOf(x) < 0; }), kar = karisik(pl).length > k0; if (kar || u1.length > 0 && U().length > u0.length) { D.forEach(function (q, i) { q.t = eski[i]; }); return { ok: false, msg: 'Tür değişmedi. ' + (u1[0] || 'Linye karışık olur') + '. Önce sembolleri ayrı linyeye alın' }; }
    D.forEach(function (q) { delete q.cizimYazi; }); return { ok: true, say: D.length };
  }
  // yanlış linyede kalmış semboller: azınlıkta kalan tür (priz linyesindeki anahtar, aydınlatma linyesindeki priz), prizle ya da armatürle aynı linyedeki cihaz, ikinci cihaz
  function karisik(pl) {
    var L = {}; (pl.semboller || []).forEach(function (q) { if (linyelenir(q) && typeof q.l === 'number') (L[q.l] = L[q.l] || []).push(q); }); var o = [];
    Object.keys(L).forEach(function (n) { if (L[n].length < 2) return; var k = linSinif(pl, +n), c = L[n].filter(function (q) { return sinif(q) !== k; }); if (!c.length && k === 'cihaz') c = L[n].slice(1); o = o.concat(c); }); return o;
  }
  function cihazAyir(pl, Mi) {   // cihaz kendi yeni linyesine; prizler birlikte yeni priz linyesine (en çok 7); armatür ve anahtarlar lamba hatlarıyla yeni aydınlatma linyesine (gövdesini onar çeker). Kalan hat son bağlantıya kadar kısalır
    var A = karisik(pl), elle = false, pr = [], is = {}; if (!A.length) return 0; A.forEach(function (q) { if (sinif(q) === 'isik') (is[q.l] = is[q.l] || []).push(q); });
    A.forEach(function (q) { if (manuelMi(pl, q.l)) elle = true; if (pl.cad && pl.cad.baglar) pl.cad.baglar = pl.cad.baglar.filter(function (b) { return !(b.hedef.tip === 'sembol' && b.hedef.id === q.id && !(sinif(q) === 'isik' && (Cd().hatBul(pl, b.hat) || {}).lamba)); }); delete q.l; delete q.lel; if (/^priz/.test(sinif(q))) pr.push(q); });
    Object.keys(is).forEach(function (n) { var no = enBuyuk(pl) + 1; is[n].forEach(function (q) { q.l = no; }); ((pl.cad || {}).hatlar || []).forEach(function (h) { if (h.lamba && h.linye && h.linye.no === +n && [h.pts[0], h.pts[h.pts.length - 1]].some(function (p) { return is[n].some(function (q) { return dist([q.x, q.y], p) < 0.02; }); })) { h.linye = Object.assign({}, h.linye, { no: no, tur: 'isik' }); is[n].tas = (is[n].tas || []).concat([h]); } });
      // sapından ayrılan lamba hattı anahtarın kendisine bağlanır; öbür ucu bu linyede olmayan hat silinir
      (is[n].tas || []).forEach(function (h) { [0, h.pts.length - 1].forEach(function (k) { var p = h.pts[k]; if (is[n].some(function (q) { return dist([q.x, q.y], p) < 0.02; })) return; var y = is[n].filter(function (q) { return g(q) === 'anahtar' && dist([q.x, q.y], p) < 0.7; }).sort(function (a, b) { return dist([a.x, a.y], p) - dist([b.x, b.y], p); })[0]; if (y) { h.pts[k] = [r3(y.x), r3(y.y)]; pl.cad.baglar.push({ id: 'bs' + h.id + '_' + k, hat: h.id, k: k, hedef: { tip: 'sembol', id: y.id } }); } else h._sil = 1; }); });
      if (pl.cad && pl.cad.hatlar.some(function (h) { return h._sil; })) { var gd = {}; pl.cad.hatlar = pl.cad.hatlar.filter(function (h) { if (h._sil) gd[h.id] = 1; return !h._sil; }); pl.cad.baglar = (pl.cad.baglar || []).filter(function (b) { return !gd[b.hat]; }); } if (!manuelMi(pl, no) && elle) is[n].forEach(function (q) { q.lel = 1; }); });
    if (elle) ucKis(pl); var yeni = []; A.forEach(function (q) { if (sinif(q) === 'cihaz') { q.l = enBuyuk(pl) + 1; yeni.push(q.l); } });
    if (pr.length) { var m = enBuyuk(pl); Kt().otoLinye(Object.assign({}, pl, { id: (pl.id || '') + '_ayir', semboller: pr, cad: undefined, rotaNokta: undefined, rotaAlt: undefined }), Mi, null); pr.forEach(function (q) { if (typeof q.l === 'number') { q.l += m; if (yeni.indexOf(q.l) < 0) yeni.push(q.l); } delete q.lel; }); }
    if (elle) yeni.forEach(function (n) { elleCevir(pl, Mi, n); }); toparla(pl, Mi, 1); return A.length;
  }
  // çizili lamba hatlarından anahtar ↔ armatür eşleri: hatlar yeniden çekilince de aynı kalır
  function esKaydet(pl) {
    var S = pl.semboller || [], sem = {}, H = ((pl.cad || {}).hatlar || []).filter(function (h) { return h.lamba && h.linye; }); S.forEach(function (q) { if (q.id) sem[q.id] = q; });
    var uc = function (p) { return S.filter(function (q) { return q.id && /^(isik|anahtar)$/.test(g(q)) && dist([q.x, q.y], p) < 0.02; })[0]; }, C = H.map(function (h) { return [h.pts[0], h.pts[h.pts.length - 1]].map(function (p, i) { var b = Cd().baglantiBul(pl, h.id, i ? h.pts.length - 1 : 0); return b && b.hedef.tip === 'sembol' && sem[b.hedef.id] || uc(p); }); }).filter(function (c) { return c[0] && c[1] && c[0] !== c[1]; }), var_ = {};
    C.forEach(function (c) { [[0, 1], [1, 0]].forEach(function (k) { var a = c[k[0]], b = c[k[1]]; if (g(a) === 'isik' && g(b) === 'anahtar' && (!var_[a.id] || b.t !== 'vaviyen')) { a.anh = b.id; var_[a.id] = 1; } }); });
    for (var t = 0; t < 6; t++) C.forEach(function (c) { [[0, 1], [1, 0]].forEach(function (k) { var a = c[k[0]], b = c[k[1]]; if (g(a) === 'isik' && g(b) === 'isik' && !var_[a.id] && var_[b.id]) { a.anh = b.anh; var_[a.id] = 1; } }); });
  }
  // Ayrık anahtar, priz ve armatürü linyesine bağlar; çizilmiş hatlara dokunmaz. Gövdesi olmayan aydınlatma linyesi (yalnız anahtar ↔ armatür çizilmiş) dolmamış en yakın aydınlatma linyesine katılır;
  // öyle bir linye yoksa panodan çekilir. Sonunda boşta kalan uç son bağlantıya kadar kısalır. Dönüş: { once, son }
  // oto (v250): panodan gelen gövdesi olan linyelerin sembolleri (v251: priz ve cihaz da); elle çizilmiş gövdelere dokunulmaz, yalnız dal eklenir
  function otoAday(pl) { var a = aydGovde(pl).length; return kopukSem(pl).filter(function (q) { var gv = anaHat(pl, q.l).length; return sinif(q) === 'isik' ? a && !(gv && panosuz(pl, q.l)) : gv && !panosuz(pl, q.l); }); }
  function onar(pl, Mi, sec, oto) {
    var kopukSem = oto ? otoAday : kopukTum, once = kopukSem(pl), C = Cd(), nolar = {}; once.forEach(function (q) { nolar[q.l] = 1; });
    var yakin = function (no, q) { var en = 99, P = panoParca(pl, no); anaHat(pl, no).forEach(function (h) { if (P && !P[h.id]) return; en = Math.min(en, C.polyYakin(h.pts, [q.x, q.y]).d); }); return en; };
    Object.keys(nolar).map(Number).forEach(function (no) {
      var S = pl.semboller.filter(function (q) { return q.l === no; }), is = S.filter(function (q) { return g(q) === 'isik'; }); if (anaHat(pl, no).length && !panosuz(pl, no)) return;
      if (is.length && S.every(function (q) { return /^(isik|anahtar)$/.test(g(q)); }) && !anaHat(pl, no).length) {
        var A = aydLinye(pl), hd = Object.keys(A).map(Number).filter(function (n) { return n !== no && anaHat(pl, n).length && !panosuz(pl, n) && A[n].length + is.length <= AYD_EN; }).map(function (n) { return { n: n, d: Math.min.apply(null, S.map(function (q) { return yakin(n, q); })) }; }).sort(function (a, b) { return a.d - b.d; })[0];
        if (hd && Object.keys(A).filter(function (n) { return anaHat(pl, +n).length; }).length >= Math.min(2, (sec && sec.aydEnAz) || 1)) { var oz = anaHat(pl, hd.n)[0].linye; S.forEach(function (q) { q.l = hd.n; }); pl.cad.hatlar.forEach(function (h) { if (h.linye && h.linye.no === no) h.linye = JSON.parse(JSON.stringify(oz)); }); return; } }
      var ids = pl.cad.hatlar.filter(function (h) { return h.linye && h.linye.no === no; }).map(function (h) { return h.id; }); var L0 = S.map(function (q) { return [q, q.lel]; }); hatSil(pl, ids); L0.forEach(function (z) { z[0].l = no; if (z[1]) z[0].lel = z[1]; }); elleCevir(pl, Mi, no); });
    kopukSem(pl).sort(function (a, b) { return (g(a) === 'anahtar' ? 0 : 1) - (g(b) === 'anahtar' ? 0 : 1) || yakin(a.l, a) - yakin(b.l, b); }).forEach(function (q) { var no = q.l, lel = q.lel; if (kopukSem(pl).indexOf(q) < 0) return; if (g(q) !== 'isik' || nrm(q)) parcaBagla(pl, Mi, q, no); else tikla(pl, Mi, [q], no); if (q.l == null) q.l = no; if (!lel) delete q.lel; });
    ucKis(pl); toparla(pl, Mi, 1); return { once: once.length, son: kopukSem(pl).length };
  }
  // boşta biten hat ucu: aynı linyenin son bağlantısına (sembol, dal, lamba hattı) kadar kısalır; hiçbir bağlantısı yoksa kalır
  function ucKis(pl, yal) {   // yal: yalnız bu hatlar { id: 1 }
    var C = Cd(); for (var t = 0; t < 30; t++) { var deg = C.kopukUclar(pl).some(function (u) { var h = C.hatBul(pl, u.hat); if (!h || h.lamba || !h.linye.kitap || yal && !yal[h.id]) return false; var son = u.k > 0, P = h.pts.map(function (p) { return p.slice(); }); if (son) P.reverse();
        var L = C.uzunluk(P), en = null, bak = function (p) { var y = C.polyYakin(P, p); if (y.d < 0.006 && y.s > 0.004 && (!en || y.s < en.s)) en = { s: y.s, seg: y.seg, p: y.p }; }; pl.semboller.forEach(function (q) { if (q.l === h.linye.no) bak([q.x, q.y]); }); pl.cad.hatlar.forEach(function (x) { if (x === h || !x.linye || x.linye.no !== h.linye.no) return; [x.pts[0], x.pts[x.pts.length - 1]].forEach(bak); h.pts.forEach(function (p) { if (C.polyYakin(x.pts, p).d < 0.006) bak(p); }); });
        if (!en) {   // v249: panodan çıkıp hiçbir yere varmayan artık kol; linyenin panoya giden başka hattı varsa silinir
          var pb = function (id) { return (pl.cad.baglar || []).some(function (b) { return b.hat === id && b.hedef.tip === 'pano'; }); }; if (!pb(h.id) || !pl.cad.hatlar.some(function (x) { return x !== h && !x.lamba && x.linye && x.linye.no === h.linye.no && pb(x.id); })) return false; en = { s: L }; }
        if (en.s > L - 0.004) { pl.cad.hatlar = pl.cad.hatlar.filter(function (x) { return x !== h; }); pl.cad.baglar = (pl.cad.baglar || []).filter(function (b) { return b.hat !== h.id; }); return true; }
        var B = (pl.cad.baglar || []).filter(function (b) { return b.hat === h.id; }).map(function (b) { return { b: b, p: h.pts[b.k] }; }), i = 0, top = 0; while (i < P.length - 1 && top + dist(P[i], P[i + 1]) <= en.s + 1e-6) { top += dist(P[i], P[i + 1]); i++; }
        var Y = [en.p.map(r3)].concat(P.slice(i + 1).filter(function (p) { return dist(p, en.p) > 0.002; })); if (Y.length < 2) return false; if (son) Y.reverse(); h.pts = Y; B.forEach(function (z) { var k = Y.findIndex(function (p) { return dist(p, z.p) < 0.004; }); if (k >= 0) z.b.k = k; else z.b.sil = 1; }); pl.cad.baglar = (pl.cad.baglar || []).filter(function (b) { return !b.sil; }); return true; }); if (!deg) return; }
  }
  // ---- v251: çizilmiş linyelerin toparlanması. Her değişiklikten sonra çalışır, güzergâhı değiştirmez
  // 1) sembol başka linyeye geçmişse eski hattaki bağı ve ona inen artık uç silinir; 2) hattın türü (rengi) içindeki sembole göre; 3) ikiye bölünmüş düz hat birleşir; 4) sembolün dibinde yana kayan uç sembolle hizalanır
  function toparla(pl, Mi, jog) {
    if (!pl.cad || !pl.cad.hatlar || !pl.cad.hatlar.length) return 0; var C = Cd(), c = C.veri(pl), n = 0, sem = {}, bz = {}, kit = function (h) { return h && h.linye && h.linye.kitap; }; (pl.semboller || []).forEach(function (q) { if (q.id) sem[q.id] = q; });
    c.baglar = c.baglar.filter(function (b) { if (b.hedef.tip !== 'sembol') return true; var h = C.hatBul(pl, b.hat), q = sem[b.hedef.id]; if (!kit(h) || q && q.l === h.linye.no) return true; bz[b.hat] = 1; n++; return false; });
    C.kopukUclar(pl).forEach(function (u) { var h = C.hatBul(pl, u.hat); if (kit(h) && !h.lamba && (pl.semboller || []).some(function (q) { return q.l !== h.linye.no && nrm(q) && dist([q.x, q.y], u.p) < 0.03; })) bz[h.id] = 1; });
    if (Object.keys(bz).length) { ucKis(pl, bz); c = C.veri(pl); var L0 = c.hatlar.length; c.hatlar = c.hatlar.filter(function (h) { return !(bz[h.id] && h.lamba); }); n += L0 - c.hatlar.length; var kal = {}; c.hatlar.forEach(function (h) { kal[h.id] = 1; }); c.baglar = c.baglar.filter(function (b) { return kal[b.hat]; }); c.dugumler = c.dugumler.filter(function (d) { d.dallar = d.dallar.filter(function (x) { return kal[x.hat]; }); return kal[d.ana] && d.dallar.length; }); }
    c.hatlar.forEach(function (h) { if (!kit(h)) return; var t = linSinif(pl, h.linye.no); if (t === 'priz3') t = 'priz'; if (t && h.linye.tur !== t && h.linye.tur !== 'priz3') { h.linye.tur = t; n++; } });
    n += birlestir2(pl); n += ucDuz(pl); n += dugumDuz(pl); n += ayakDuz(pl); if (jog) { Cd().linyeNolari(pl).forEach(function (no) { if ((pl.semboller || []).some(function (q) { return q.l === no; })) return; var ids = pl.cad.hatlar.filter(function (h) { return kit(h) && h.linye.no === no; }).map(function (h) { return h.id; }); if (ids.length) { hatSil(pl, ids); n++; } }); } if (jog) n += jogSil(pl, Mi); return n;
  }
  function gov(pl, no) { return pl.cad.hatlar.filter(function (h) { return h.linye && h.linye.kitap && h.linye.no === no && !h.lamba; }); }
  function birlestir2(pl) {
    var C = Cd(), c = pl.cad, n = 0; for (var t = 0; t < 40; t++) { var ok = c.hatlar.some(function (h) { if (h.lamba || !h.linye || !h.linye.kitap) return false; return [0, 1].some(function (s) {
      var k = s ? h.pts.length - 1 : 0, p = h.pts[k]; if (C.baglantiBul(pl, h.id, k) || (pl.semboller || []).some(function (q) { return q.l === h.linye.no && dist([q.x, q.y], p) < 0.01; })) return false;
      var D = c.hatlar.filter(function (x) { return x !== h && x.linye && x.linye.no === h.linye.no && C.polyYakin(x.pts, p).d < 0.006; }), x = D[0]; if (D.length !== 1 || x.lamba) return false; var e = dist(x.pts[0], p) < 0.006 ? 0 : dist(x.pts[x.pts.length - 1], p) < 0.006 ? 1 : -1; if (e < 0) return false; var kx = e ? x.pts.length - 1 : 0; if (C.baglantiBul(pl, x.id, kx)) return false;
      var P = s ? h.pts.slice() : h.pts.slice().reverse(), Q = e ? x.pts.slice().reverse() : x.pts.slice(), nh = h.pts.length, nx = x.pts.length, Y = P.concat(Q.slice(1)); c.baglar.forEach(function (b) { if (b.hat === h.id) b.k = s ? b.k : nh - 1 - b.k; else if (b.hat === x.id) { b.hat = h.id; b.k = nh - 1 + (e ? nx - 1 - b.k : b.k); } });
      c.dugumler = c.dugumler.filter(function (d) { d.dallar = d.dallar.filter(function (y) { return !(y.hat === h.id && y.k === k || y.hat === x.id && y.k === kx); }); d.dallar.forEach(function (y) { if (y.hat === h.id) y.k = s ? y.k : nh - 1 - y.k; else if (y.hat === x.id) { y.hat = h.id; y.k = nh - 1 + (e ? nx - 1 - y.k : y.k); } }); if (d.ana === x.id) d.ana = h.id; return d.dallar.length; });
      h.pts = Y; c.hatlar = c.hatlar.filter(function (z) { return z !== x; }); noktaSade(pl, h); return true; }); }); if (!ok) break; n++; } return n;
  }
  // gece 2027-01-02: hattın boşta duran ucu dolanıp kendi üstüne dönüyorsa (uzun koridorda 1,3 m'lik gereksiz halka) halka kesilir; üstünde sembol, bağ ya da başka kol varsa dokunulmaz. Dönüş: kesilen halka sayısı
  function halkaKes(pl) {
    var C = Cd(), c = pl.cad, n = 0; c.hatlar.forEach(function (h) { if (h.lamba || !h.linye || !h.linye.kitap) return; [0, 1].forEach(function (s) {
      var N = h.pts.length, k = s ? N - 1 : 0, p = h.pts[k], j = -1, m; if (N < 4 || C.baglantiBul(pl, h.id, k) || C.dugumBul(pl, h.id, k)) return;
      for (m = 2; m < N - 1; m++) { var a = s ? N - 1 - m : m; if (C.segYakin(h.pts[a], h.pts[s ? a - 1 : a + 1], p).d < 0.005) { j = a; break; } } if (j < 0) return;   // j: halkanın son köşesi
      var H = s ? h.pts.slice(j) : h.pts.slice(0, j + 1), ust = function (q) { return dist(q, p) > 0.012 && (C.polyYakin(H, q).d < 0.012 || C.segYakin(h.pts[j], p, q).d < 0.012 && C.segYakin(h.pts[j], h.pts[s ? j - 1 : j + 1], h.pts[j]).d < 0.012); }, ic = function (z) { return z.hat === h.id && (s ? z.k >= j : z.k <= j); };
      if (c.baglar.some(ic) || c.dugumler.some(function (d) { return d.dallar.some(ic); }) || (pl.semboller || []).some(function (q) { return q.l === h.linye.no && ust([q.x, q.y]); }) || c.hatlar.some(function (x) { return x !== h && x.linye && x.linye.no === h.linye.no && (ust(x.pts[0]) || ust(x.pts[x.pts.length - 1])); })) return;
      if (s) h.pts.splice(j, N - j, p); else { h.pts.splice(0, j + 1, p); kKay(pl, h, 0, -j); } n++; }); });
    return n;
  }
  // kurulumdan sonra boşta kalan uç: halka kesilir, hiçbir yere varmayan parça son bağlandığı yere kadar kısalır. Yalnız "Tesisatı kur" çağırır, elle çizilen hatta dokunulmaz. Dönüş: düzelen uç sayısı
  function bosKis(pl) {
    var C = Cd(), kit = function (u) { var h = C.hatBul(pl, u.hat); return h && h.linye && h.linye.kitap && !h.lamba; }, K0 = C.kopukUclar(pl).filter(kit); if (!K0.length) return 0;
    halkaKes(pl); var bz = {}; C.kopukUclar(pl).filter(kit).forEach(function (u) { bz[u.hat] = 1; }); if (Object.keys(bz).length) ucKis(pl, bz); return K0.length - C.kopukUclar(pl).filter(kit).length;
  }
  function noktaSade(pl, h) { for (var i = 1; i < h.pts.length - 1; i++) { var a = h.pts[i - 1], b = h.pts[i], e = h.pts[i + 1], d = Math.abs((e[0] - a[0]) * (b[1] - a[1]) - (e[1] - a[1]) * (b[0] - a[0])) / (dist(a, e) || 1); if (!(dist(a, b) < 0.002 || dist(b, e) < 0.002 || d < 0.002 && (b[0] - a[0]) * (e[0] - b[0]) + (b[1] - a[1]) * (e[1] - b[1]) >= 0) || pl.cad.baglar.some(function (z) { return z.hat === h.id && z.k === i; }) || pl.cad.dugumler.some(function (z) { return z.dallar.some(function (y) { return y.hat === h.id && y.k === i; }); })) continue; h.pts.splice(i, 1); kKay(pl, h, i, -1); i--; } }
  function kKay(pl, h, i, m) { pl.cad.baglar.forEach(function (z) { if (z.hat === h.id && z.k > i) z.k += m; }); pl.cad.dugumler.forEach(function (d) { d.dallar.forEach(function (y) { if (y.hat === h.id && y.k > i) y.k += m; }); }); }
  function ucDuz(pl) {
    var C = Cd(), n = 0; (pl.semboller || []).forEach(function (q) { var nq = nrm(q); if (!nq || typeof q.l !== 'number') return; var k = Math.abs(nq[0]) > 0.7 ? 1 : 0, Q = [q.x, q.y];   // k: duvar boyunca eksen
      gov(pl, q.l).some(function (h) { return [0, 1].some(function (s) { var N = h.pts.length, i0 = s ? N - 1 : 0, d = s ? -1 : 1, p1 = h.pts[i0 + d], p2 = h.pts[i0 + 2 * d]; if (!p2 || dist(h.pts[i0], Q) > 0.006 || Math.abs(p1[1 - k] - Q[1 - k]) > 0.006 || Math.abs(p1[k] - Q[k]) > 0.3 || Math.abs(p1[k] - Q[k]) < 0.004 || Math.abs(p2[k] - p1[k]) > 0.004) return false;
        if (pl.cad.hatlar.some(function (x) { return x !== h && x.linye && x.linye.no === q.l && C.polyYakin(x.pts, p1).d < 0.006; }) || C.baglantiBul(pl, h.id, i0 + d)) return false;
        var y2 = p2.slice(), p3 = h.pts[i0 + 3 * d]; y2[k] = Q[k]; if (C.baglantiBul(pl, h.id, i0 + 2 * d)) return false; if (p3 && Math.abs(p3[1 - k] - p2[1 - k]) > 0.004) return false; if (!p3 && !gov(pl, q.l).some(function (x) { return x !== h && C.polyYakin(x.pts, y2).d < 0.005; })) return false;
        h.pts[i0 + 2 * d] = y2; h.pts.splice(i0 + d, 1); if (s) kKay(pl, h, i0 + d, -1); else kKay(pl, h, 0, -1); noktaSade(pl, h); n++; return true; }); }); }); return n;
  }
  // sembolün dibinde birkaç kolun birleştiği nokta birkaç cm yandaysa hepsi sembolün hizasına gelir
  function dugumDuz(pl) {
    var C = Cd(), n = 0; (pl.semboller || []).forEach(function (q) { var nq = nrm(q); if (!nq || typeof q.l !== 'number') return; var k = Math.abs(nq[0]) > 0.7 ? 1 : 0, Q = [q.x, q.y], h = gov(pl, q.l).filter(function (x) { return x.pts.length === 2 && x.pts.some(function (p) { return dist(p, Q) < 0.006; }) && dist(x.pts[0], x.pts[1]) < 0.12 && Math.abs(x.pts[0][1 - k] - x.pts[1][1 - k]) < 0.004; })[0]; if (!h) return;
      var p1 = dist(h.pts[0], Q) < 0.006 ? h.pts[1] : h.pts[0], O = pl.cad.hatlar.filter(function (x) { return x !== h && x.linye && x.linye.no === q.l && C.polyYakin(x.pts, p1).d < 0.006; }); if (!O.length) return; var is = [];
      if (!O.every(function (x) { var N = x.pts.length, s = dist(x.pts[0], p1) < 0.006 ? 0 : dist(x.pts[N - 1], p1) < 0.006 ? 1 : -1; if (s < 0) return false; if (x.lamba) { is.push([x, s ? N - 1 : 0, Q.slice()]); return true; } var i0 = s ? N - 1 : 0, d = s ? -1 : 1, p2 = x.pts[i0 + d], p3 = x.pts[i0 + 2 * d], y; if (Math.abs(p2[k] - p1[k]) > 0.004 || C.baglantiBul(pl, x.id, i0) || C.baglantiBul(pl, x.id, i0 + d)) return false; y = p2.slice(); y[k] = Q[k]; if (p3 ? Math.abs(p3[1 - k] - p2[1 - k]) > 0.004 : !gov(pl, q.l).some(function (w) { return w !== x && w !== h && C.polyYakin(w.pts, y).d < 0.005; })) return false;
        if (pl.cad.hatlar.some(function (w) { return w !== x && O.indexOf(w) < 0 && w.linye && w.linye.no === q.l && [w.pts[0], w.pts[w.pts.length - 1]].some(function (e) { return dist(e, p2) < 0.006 || C.segYakin(p1, p2, e).d < 0.006 && dist(e, p1) > 0.01; }); })) return false; is.push([x, i0, Q.slice()], [x, i0 + d, y]); return true; })) return;
      is.forEach(function (z) { z[0].pts[z[1]] = z[2]; }); var o = O.filter(function (x) { return !x.lamba; })[0]; pl.cad.baglar.forEach(function (b) { if (b.hat === h.id && b.hedef.tip === 'sembol' && o) { b.hat = o.id; b.k = dist(o.pts[0], Q) < 0.006 ? 0 : o.pts.length - 1; } }); pl.cad.baglar = pl.cad.baglar.filter(function (b) { return b.hat !== h.id; }); pl.cad.hatlar = pl.cad.hatlar.filter(function (x) { return x !== h; }); pl.cad.dugumler = pl.cad.dugumler.filter(function (d) { d.dallar = d.dallar.filter(function (x) { return x.hat !== h.id; }); return d.ana !== h.id && d.dallar.length; }); O.forEach(function (x) { if (!x.lamba) noktaSade(pl, x); }); n++; }); return n;
  }
  // sembole iki yoldan inen artık ayak: a) duvar boyunca gelen kısa kol, sembolün önünden kendi hattı geçiyorsa öne alınır; b) yalnız lamba hattı taşıyan ayak silinir, lamba hattı sembole bağlanır
  function ayakDuz(pl) {
    var C = Cd(), n = 0; (pl.semboller || []).forEach(function (q) { var nq = nrm(q); if (!nq || typeof q.l !== 'number') return; var k = Math.abs(nq[0]) > 0.7 ? 1 : 0, Q = [q.x, q.y], G = gov(pl, q.l), de = function (h) { return C.polyYakin(h.pts, Q).d < 0.006; };
      G.forEach(function (h) { if (h.pts.length !== 2) return; var i = dist(h.pts[0], Q) < 0.006 ? 0 : dist(h.pts[1], Q) < 0.006 ? 1 : -1; if (i < 0) return; var p = h.pts[1 - i], v = (p[0] - Q[0]) * nq[0] + (p[1] - Q[1]) * nq[1];
        if (Math.abs(v) < 0.006 && Math.abs(p[k] - Q[k]) < 0.6 && !G.some(function (x) { return x !== h && de(x); })) { var en = null; G.forEach(function (x) { if (x !== h) for (var j = 1; j < x.pts.length; j++) { var a = x.pts[j - 1], b = x.pts[j]; if (Math.abs(a[1 - k] - b[1 - k]) > 0.004 || Math.min(a[k], b[k]) > Q[k] + 0.004 || Math.max(a[k], b[k]) < Q[k] - 0.004) continue; var w = (a[1 - k] - Q[1 - k]) * nq[1 - k]; if (w > 0.03 && w < 0.6 && (en == null || w < en)) en = w; } }); if (en != null) { h.pts[1 - i] = [r3(Q[0] + nq[0] * en), r3(Q[1] + nq[1] * en)]; n++; } return; }
        if (v < 0.02 || Math.abs(p[k] - Q[k]) > 0.006 || !G.some(function (x) { return x !== h && de(x); })) return; var Lh = pl.cad.hatlar.filter(function (x) { return x.lamba && x.linye && x.linye.no === q.l && [x.pts[0], x.pts[x.pts.length - 1]].some(function (e) { return dist(e, p) < 0.006; }); });
        if (G.some(function (x) { return x !== h && C.polyYakin(x.pts, p).d < 0.006 && !x.pts.some(function (z, j) { return j && C.segYakin(x.pts[j - 1], z, p).d < 0.006 && Math.abs(x.pts[j - 1][k] - z[k]) < 0.006; }); })) return; if (v > 0.6 && !Lh.length) return;
        Lh.forEach(function (x) { if (dist(x.pts[0], p) < 0.006) x.pts[0] = Q.slice(); else x.pts[x.pts.length - 1] = Q.slice(); }); pl.cad.hatlar = pl.cad.hatlar.filter(function (x) { return x !== h; }); G = G.filter(function (x) { return x !== h; }); pl.cad.baglar = pl.cad.baglar.filter(function (b) { return b.hat !== h.id; }); pl.cad.dugumler = pl.cad.dugumler.filter(function (d) { d.dallar = d.dallar.filter(function (x) { return x.hat !== h.id; }); return d.ana !== h.id && d.dallar.length; }); n++; }); }); return n;
  }
  // kapı sövesinin çevresinde kısa süre yana sapıp aynı hizaya dönen hat, duvara girmiyorsa düzleşir
  function jogSil(pl, Mi) {
    var C = Cd(), W = Mi ? Kt().duvarlar(Mi) : [], n = 0, duv = function (P) { var t = 0; for (var i = 1; i < P.length; i++) W.forEach(function (w) { if (C.segKesis(P[i - 1], P[i], [w[0], w[1]], [w[2], w[3]]) || C.segYakin(P[i - 1], P[i], [w[0], w[1]]).d < 0.02) t++; }); return t; };
    pl.cad.hatlar.forEach(function (h) { if (h.lamba || !h.linye || !h.linye.kitap) return; for (var i = 0; i + 3 < h.pts.length; i++) { var a = h.pts[i], b = h.pts[i + 1], e = h.pts[i + 2], f = h.pts[i + 3], k = Math.abs(b[0] - e[0]) < 0.004 ? 0 : Math.abs(b[1] - e[1]) < 0.004 ? 1 : -1; if (k < 0 || Math.abs(a[k] - f[k]) > 0.006 || Math.abs(a[1 - k] - b[1 - k]) > 0.004 || Math.abs(e[1 - k] - f[1 - k]) > 0.004 || Math.abs(a[k] - b[k]) > 0.25 || dist(b, e) > 0.9 || pl.pano && [a, b, e, f].some(function (p) { return dist(p, [pl.pano.x, pl.pano.y]) < 0.8; })) continue;   // pano ağzındaki basamak kalır (v253)
     
      if (pl.cad.baglar.some(function (z) { return z.hat === h.id && (z.k === i + 1 || z.k === i + 2); }) || pl.cad.hatlar.some(function (x) { return x !== h && x.linye && x.linye.no === h.linye.no && [x.pts[0], x.pts[x.pts.length - 1]].some(function (p) { return dist(p, a) > 0.01 && dist(p, f) > 0.01 && C.polyYakin([a, b, e, f], p).d < 0.006; }); }) || duv([a, f]) > duv([a, b, e, f])) continue;
      h.pts.splice(i + 1, 2); kKay(pl, h, i + 1, -2); noktaSade(pl, h); n++; i = -1; } }); return n;
  }
  // boşta biten kısa (20 cm altı) hat parçası: hiçbir yere bağlı değil, silinir
  function artikSil(pl, no) { for (var t = 0; t < 4; t++) { var A = {}, n = 0; Cd().kopukUclar(pl).forEach(function (u) { var h = Cd().hatBul(pl, u.hat); if (h && !h.lamba && h.linye.kitap && (no == null || h.linye.no === no) && Cd().uzunluk(h.pts) < 0.2 && !(pl.semboller || []).some(function (q) { return dist([q.x, q.y], u.p) < 0.006; })) { A[h.id] = 1; n++; } }); if (!n) return; pl.cad.hatlar = pl.cad.hatlar.filter(function (h) { return !A[h.id]; }); pl.cad.baglar = (pl.cad.baglar || []).filter(function (b) { return !A[b.hat]; }); } }
  var AYD_EN = 9;   // bir aydınlatma linyesinde en çok sorti
  function aydLinye(pl) { var L = {}; (pl.semboller || []).forEach(function (q) { if (g(q) === 'isik' && typeof q.l === 'number') (L[q.l] = L[q.l] || []).push(q); }); return L; }
  function gerekAyd(n, sec) { return !n ? 0 : Math.max(Math.ceil(n / AYD_EN), Math.min(n, (sec && sec.aydEnAz) || 1)); }
  // aydınlatma linyeleri gerekenden fazla mı: { var, gerek, n }
  function aydFazla(pl, sec) { var L = aydLinye(pl), k = Object.keys(L), n = k.reduce(function (t, x) { return t + L[x].length; }, 0), gr = gerekAyd(n, sec); return k.length > gr ? { var: k.length, gerek: gr, n: n } : null; }
  // aydınlatmayı baştan, gereken en az sayıda linyeye toplar. Priz ve cihaz linyelerine dokunulmaz; boşalan numaralar kapanır
  function aydTopla(pl, Mi, sec) {
    var L = aydLinye(pl), no = {}; Object.keys(L).forEach(function (n) { if ((pl.semboller || []).every(function (q) { return q.l !== +n || /^(isik|anahtar)$/.test(g(q)); })) no[n] = 1; }); if (Object.keys(no).length < 2) return { ok: false, msg: 'Toplanacak aydınlatma linyesi yok' };
    esKaydet(pl); var elle = Object.keys(no).some(function (n) { return manuelMi(pl, +n); }), once = Object.keys(no).length, A = pl.semboller.filter(function (q) { return no[q.l]; }); var h = ((pl.cad || {}).hatlar || []).filter(function (x) { return x.linye && no[x.linye.no]; }).map(function (x) { return x.id; }); if (h.length) hatSil(pl, h); A.forEach(function (q) { delete q.l; delete q.lel; });
    otomatik(pl, Mi, sec, false); var nos = [], es = {}; pl.semboller.forEach(function (q) { if (typeof q.l === 'number' && nos.indexOf(q.l) < 0) nos.push(q.l); }); nos.sort(function (a, b) { return a - b; });
    var bos = [], mx = nos[nos.length - 1]; for (var i = 1; i <= mx; i++) if (nos.indexOf(i) < 0) bos.push(i); Object.keys(aydLinye(pl)).map(Number).filter(function (n) { return !manuelMi(pl, n); }).sort(function (a, b) { return a - b; }).forEach(function (n) { if (bos.length && bos[0] < n) es[n] = bos.shift(); }); pl.semboller.forEach(function (q) { if (es[q.l]) q.l = es[q.l]; });
    if (elle) Object.keys(aydLinye(pl)).forEach(function (n) { elleCevir(pl, Mi, +n); }); return { ok: true, once: once, son: Object.keys(aydLinye(pl)).length };
  }
  // anahtar, beslediği lambanın linyesini alır; yalnız "dokun" listesindeki lambaların elle hatta bağlı olmayan anahtarları değişir
  function anahtarEsle(pl, Mi, dokun) {
    var D = Dz(); if (!Mi || !D || pl.stil !== 'proje') return []; var S = pl.semboller, d, out = []; try { d = D.anahtarDagit(pl, Mi); } catch (e) { return []; }
    d.A.forEach(function (a) { var i0 = a.lam.filter(function (i) { return dokun.indexOf(S[i]) >= 0; })[0]; if (i0 == null) return; var sem = a.sem.slice(); (a.es || []).forEach(function (e) { sem = sem.concat(e.sem); });
      sem.forEach(function (i) { var q = S[i]; if (q.l === S[i0].l || bagliMi(pl, q) || (typeof q.l === 'number' && a.lam.some(function (k) { return S[k].l === q.l; }))) return; q.l = S[i0].l; if (S[i0].lel) q.lel = 1; else delete q.lel; out.push(q); }); });
    return out;
  }

  // ------------------------------------------------------------------ otomatik linyenin güzergâhını elle hatta çevirme
  function parcalar(l) {   // {a, b, d: lamba bağlantısı, sem, ara: anahtar sapının ucu (hat oradan döner)}
    var o = []; if (!l.rota) return o;
    if (l.rota.parca) l.rota.parca.forEach(function (q) { if (!q.p || q.sap) return; var s = q.kok && l.rota.parca.filter(function (z) { return z.sap && dist(z.p[1], q.p[0]) < 0.004; })[0]; o.push(s ? { a: s.p[0], b: q.p[1], d: true, sem: q.sem, ara: q.p[0] } : { a: q.p[0], b: q.p[1], d: q.t === 'D', sem: q.sem }); });
    else { l.rota.yollar.forEach(function (p) { for (var i = 1; i < p.length; i++) o.push({ a: p[i - 1], b: p[i] }); }); l.rota.dug.forEach(function (k) { var c = [k[1][0], k[0][1]]; o.push({ a: k[0], b: c }); o.push({ a: c, b: k[1] }); }); }
    return o;
  }
  function yolla(P, sabit) {   // parça listesi → dallanma noktalarında (ve verilen sabit noktalarda) bölünmüş kırık çizgiler
    var C = Cd(), SB = {}, n = function (p) { return [r3(p[0]), r3(p[1])]; }, uc = []; P = P.map(function (s) { return { a: n(s.a), b: n(s.b), d: s.d, sem: s.sem, ara: s.ara && n(s.ara) }; }).filter(function (s) { return dist(s.a, s.b) > 0.0015; });
    P.forEach(function (s) { uc.push(s.a, s.b); }); var key = function (p) { return Math.round(p[0] * 1000) + ',' + Math.round(p[1] * 1000); }, E = {}, N = {}; (sabit || []).forEach(function (p) { SB[key(p)] = 1; });
    P.forEach(function (s) { var L = dist(s.a, s.b), ic = [{ t: 0, p: s.a }, { t: 1, p: s.b }]; if (!s.d) uc.forEach(function (p) { var y = C.segYakin(s.a, s.b, p); if (y.d < 0.002 && y.t * L > 0.002 && (1 - y.t) * L > 0.002) ic.push({ t: y.t, p: p }); }); ic.sort(function (x, y) { return x.t - y.t; });
      for (var i = 1; i < ic.length; i++) { var k1 = key(ic[i - 1].p), k2 = key(ic[i].p); if (k1 === k2) continue; var k = k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1; if (!E[k]) { E[k] = { u: k1, v: k2, d: s.d, sem: s.sem, ara: s.ara }; [[k1, ic[i - 1].p], [k2, ic[i].p]].forEach(function (z) { N[z[0]] = N[z[0]] || { p: z[1], e: [] }; N[z[0]].e.push(k); }); } } });
    var gor = {}, out = [], ara = function (k) { var e = N[k].e; return !SB[k] && e.length === 2 && !E[e[0]].d && !E[e[1]].d; };
    var yuru = function (bas, ek) { var pts = [N[bas].p], k = bas, e = ek; for (;;) { gor[e] = 1; k = E[e].u === k ? E[e].v : E[e].u; if (E[e].ara) pts.push(E[e].ara); pts.push(N[k].p); if (E[e].d || !ara(k)) break; var s = N[k].e.filter(function (x) { return !gor[x]; })[0]; if (!s) break; e = s; } return { pts: sadele(pts), d: E[ek].d, sem: E[ek].sem, ara: E[ek].ara }; };
    Object.keys(N).forEach(function (k) { if (ara(k)) return; N[k].e.forEach(function (e) { if (!gor[e]) out.push(yuru(k, e)); }); }); Object.keys(E).forEach(function (e) { if (!gor[e]) out.push(yuru(E[e].u, e)); });
    return out;
  }
  function sadele(p) {   // üst üste noktalar ve aynı doğrultudaki ara noktalar
    var o = []; p.forEach(function (q) { q = [r3(q[0]), r3(q[1])]; if (o.length && dist(o[o.length - 1], q) < 0.004) return; while (o.length > 1) { var a = o[o.length - 2], b = o[o.length - 1], L = dist(a, q); if (Math.abs((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) > 0.003 * Math.max(L, 0.05)) break; o.pop(); } if (o.length && dist(o[o.length - 1], q) < 0.004) return; o.push(q); }); return o;
  }
  function ozellik(no, tur) { return { no: no, ad: '', tur: tur || '', pano: 'ana', faz: '', kablo: 'NYM', kesit: '', koruma: '', aciklama: '', renk: null, kitap: 1 }; }
  // bütün otomatik linyeler aynı anda elle hatta çevrilir: biri tutulup sürüklenince öbürleri yerinden oynamaz (oto:1 = kullanıcı dokunmadı, "Otomatik linyele" yeniden çekebilir)
  function hepsiniCevir(pl, Mi, dokunulan) { Kt().linyeler(pl, {}, Mi).forEach(function (l) { if (l.manuel || l.tur === 'bos') return; elleCevir(pl, Mi, l.no, l); if (l.no !== dokunulan) pl.cad.hatlar.forEach(function (h) { if (h.linye && h.linye.no === l.no) h.linye.oto = 1; }); }); }
  function elleCevir(pl, Mi, no, l) {
    if (manuelMi(pl, no)) return true;
    var K = Kt(), C = Cd(); l = l || K.linyeler(pl, {}, Mi).filter(function (x) { return x.no === no; })[0]; if (!l) return false;
    var P = parcalar(l), S = pl.semboller.filter(function (q) { return q.l === no; }); if (!P.length) return false;
    var enY = function (p) { var en = null; P.forEach(function (s) { if (s.d) return; var y = C.segYakin(s.a, s.b, p); if (!en || y.d < en.d) en = y; }); return en; }, bag = [];
    // sembolün baktığı yönde ilk hat: en yakın nokta panonun çıkışı ya da arkadaki başka bir hat olabilir
    var onY = function (q) { var n = nrm(q), en = null; if (!n) return null; P.forEach(function (s) { if (s.d) return; var dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], pay = n[0] * dy - n[1] * dx; if (Math.abs(pay) < 1e-9) return; var t = ((s.a[0] - q.x) * dy - (s.a[1] - q.y) * dx) / pay, L2 = dx * dx + dy * dy, x = [q.x + n[0] * t, q.y + n[1] * t], u = L2 ? ((x[0] - s.a[0]) * dx + (x[1] - s.a[1]) * dy) / L2 : 0, e = 0.01 / Math.sqrt(L2 || 1); if (t < 0.003 || t > 0.8 || u < -e || u > 1 + e) return; if (!en || t < en.d) en = { d: t, p: u < e ? s.a : u > 1 - e ? s.b : [r3(x[0]), r3(x[1])] }; }); return en; };
    S.forEach(function (q) { var p = [q.x, q.y]; if (P.some(function (s) { return dist(s.a, p) < 0.003 || dist(s.b, p) < 0.003; })) { bag.push(q); return; } 
      var i0 = -1; P.forEach(function (s, i) { if (i0 < 0 && !s.d && C.segYakin(s.a, s.b, p).d < 0.003) i0 = i; }); if (i0 >= 0) { var s0 = P[i0]; P.splice(i0, 1, { a: s0.a, b: p, sem: s0.sem }, { a: p, b: s0.b, sem: s0.sem }); bag.push(q); return; }   // sembol hattın tam üstünde: hat orada bölünür
      var y = onY(q) || enY(p); if (y && y.d < 0.8) { P.push({ a: y.p, b: p }); bag.push(q); } });
    var pb = pl.pano ? enY([pl.pano.x, pl.pano.y]) : null, H = yolla(P, bag.map(function (q) { return [q.x, q.y]; })).map(function (y) { var r = C.hatEkle(pl, y.pts); if (!r.ok) return null; r.hat.linye = ozellik(no, l.tur); if (y.d) r.hat.lamba = 1; if (y.d && y.ara && r.hat.pts.length === 3) r.hat.sap = S.some(function (q) { return dist([q.x, q.y], r.hat.pts[0]) < 0.004; }) ? 2 : 1; return r.hat; }).filter(Boolean);
    // panonun ön yüzünden çıkan her uç panoya bağlanır (iki kollu linyede iki uç; pano önünde dolanan hatta en yakın nokta uç olmayabilir)
    var pn = pl.pano, nP = pn && nrm(pn), kac = 0; if (nP) { var yari = panoYari(pl) + 0.05, say = {}, ky = function (p) { return Math.round(p[0] * 1000) + ',' + Math.round(p[1] * 1000); }; H.forEach(function (h) { [0, h.pts.length - 1].forEach(function (k) { say[ky(h.pts[k])] = (say[ky(h.pts[k])] || 0) + 1; }); });
      H.forEach(function (h) { if (h.lamba) return; [0, h.pts.length - 1].forEach(function (k) { var p = h.pts[k], v = (p[0] - pn.x) * nP[0] + (p[1] - pn.y) * nP[1], u = Math.abs(-(p[0] - pn.x) * nP[1] + (p[1] - pn.y) * nP[0]); if (say[ky(p)] === 1 && v > 0.1 && v < 0.27 && u < yari && !S.some(function (q) { return dist([q.x, q.y], p) < 0.02; }) && panoBagla(pl, [h], p)) kac++; }); }); }
    if (!kac && pb && pb.d < 0.6) panoBagla(pl, H, pb.p);
    bag.forEach(function (q) { H.forEach(function (h) { [0, h.pts.length - 1].forEach(function (k) { if (dist(h.pts[k], [q.x, q.y]) < 0.005 && !C.baglantiBul(pl, h.id, k)) C.baglanti(pl, h.id, k, { tip: 'sembol', id: q.id, bp: 'c' }); }); }); });
    artikSil(pl, no); return true;
  }
  function panoBagla(pl, H, p, panoId) {
    var C = Cd(), id = panoId || 'ana', b = null; H.forEach(function (h) { [0, h.pts.length - 1].forEach(function (k) { if (C.baglantiBul(pl, h.id, k)) return; var d = dist(h.pts[k], p); if (d < 0.05 && (!b || d < b.d)) b = { d: d, h: h, k: k }; }); }); if (!b) return false;
    var pn = C.panoBul(pl, id), v = C.panoGeo(pn).bp.filter(function (x) { return dist(x.p, b.h.pts[b.k]) < 0.004; })[0], bp = v ? v.id : C.bpEkle(pl, { tip: 'pano', id: id }, b.h.pts[b.k], 'Linye çıkışı').id;
    return C.baglanti(pl, b.h.id, b.k, { tip: 'pano', id: id, bp: bp }).ok;
  }

  // ------------------------------------------------------------------ kabaca çizilen hattı düzeltme
  function cizgiler(pl, Mi, haricNo) {   // plandaki öbür hatlar
    var o = []; Kt().linyeler(pl, {}, Mi).forEach(function (l) { if (l.no === haricNo || l.manuel) return; parcalar(l).forEach(function (s) { o.push({ a: s.a, b: s.b, no: l.no, d: s.d }); }); });
    ((pl.cad || {}).hatlar || []).forEach(function (h) { if (h.linye && h.linye.no === haricNo) return; var P = Cd().gorPts(h); for (var i = 1; i < P.length; i++) o.push({ a: P[i - 1], b: P[i], no: h.linye ? h.linye.no : null, hat: h.id, d: !!h.lamba }); }); return o;
  }
  // v259: duvar boyunca çizilen parçanın gittiği oda. Nokta duvar çizgisine yakalandıysa imlecin ham yeri (p.yan) sayılır. Dönüş: (i, paralel yön) → oda | -1
  function parcaOda(Mi, ham) {
    if (!Mi || !Dz()) return function () { return -1; }; var od = odaBul(Mi), B = {}; return function (i, j) { var k = i + ',' + j; if (B[k] !== undefined) return B[k]; var a = ham[i].yan || ham[i], b = ham[j].yan || ham[j], S = {}, n = 0, en = -1;
      for (var t = 0.1; t < 0.95; t += 0.1) { var o = od(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); if (o >= 0) { S[o] = (S[o] || 0) + 1; n++; } } Object.keys(S).forEach(function (o) { if (S[o] >= n * 0.6 && n >= 3) en = +o; }); return B[k] = en; };
  }
  // köşelerin neye değdiği: { tip: 'pano'|'sembol'|'hat'|'', p, q, no, hat }
  function tut(pl, Mi, ham, o) {
    var C = Cd(), T = o.tol || 0.4, ciz = null, son = ham.length - 1, pod = parcaOda(Mi, ham), od9 = odaBul(Mi);
    // v259: hat duvar boyunca bir odadan gidiyorsa duvarın arkasındaki sembolü ve hattı almaz (dik gelip duvarı geçen hat alır)
    // tam üstüne tıklanan sembol (6 cm) her durumda alınır
    var arkada = function (i, yon, oda) { var c = ham[i].yan || ham[i]; return oda >= 0 && od9(c[0], c[1]) !== oda && [i - 1, i + 1].some(function (j) { if (j < 0 || j > son) return false; var dx = Math.abs(ham[j][0] - ham[i][0]), dy = Math.abs(ham[j][1] - ham[i][1]), r = yon ? dy > 2 * dx : dx > 2 * dy; if (!r) return false; var o = pod(Math.min(i, j), Math.max(i, j)); return o >= 0 && o !== oda; }); };
    // uç bu odada bitiyorsa duvarın arkasındaki sembol ancak üstüne tıklanınca (20 cm içinde) alınır
    var uzakArka = function (p, d, n, q) { if (!n || d <= 0.2 || !Mi) return false; var c = p.yan || p, a = od9(c[0], c[1]), b = od9(q.x + n[0] * 0.2, q.y + n[1] * 0.2); return a >= 0 && b >= 0 && a !== b; };
    return ham.map(function (p, i) {
      if (o.basHat && !i) return { tip: 'hat', no: o.basHat, p: p.slice() };
      var en = null; (pl.semboller || []).forEach(function (q) { if (!linyelenir(q) || !q.id || (o.izin && !o.izin[q.id])) return; var n = nrm(q), d = Math.min(dist([q.x, q.y], p), n ? dist([q.x + n[0] * 0.15, q.y + n[1] * 0.15], p) : 9); if (d <= T && (!en || d < en.d) && !(n && d > 0.06 && Math.max(Math.abs(n[0]), Math.abs(n[1])) > 0.99 && arkada(i, Math.abs(n[0]) > 0.7, od9(q.x + n[0] * 0.2, q.y + n[1] * 0.2))) && !uzakArka(p, d, n, q)) en = { d: d, tip: 'sembol', q: q, p: [q.x, q.y] }; });
      if (i === 0 || i === son) C.panolar(pl).forEach(function (pn) { var d = Math.max(0, dist(C.panoGeo(pn).merkez, p) - 0.15), n = nrm(pn); if (d <= T && (!en || d < en.d) && !(n && Math.max(Math.abs(n[0]), Math.abs(n[1])) > 0.99 && arkada(i, Math.abs(n[0]) > 0.7, od9(pn.x + n[0] * 0.3, pn.y + n[1] * 0.3)))) en = { d: d, tip: 'pano', pano: pn, p: [pn.x, pn.y] }; });
      if (!en && (i === 0 || i === son)) { ciz = ciz || cizgiler(pl, Mi, null); ciz.forEach(function (s) { if (s.d || s.no == null) return; var y = C.segYakin(s.a, s.b, p); if (y.d <= Math.min(T, 0.3) && (!en || y.d < en.d) && !arkada(i, Math.abs(s.a[0] - s.b[0]) < 0.004, od9(y.p[0], y.p[1]))) en = { d: y.d, tip: 'hat', no: s.no, hat: s.hat, p: y.p }; }); }
      if (en) en.ham = p.slice(); if (en && en.tip === 'sembol' && typeof en.q.l === 'number' && en.d > 0.12 && i !== 0 && i !== son) en = null;   // v235: hattın köşesine basılmış, sembole değil
      return en || { tip: '', p: p.slice() };
    }).filter(function (a, i, L) { var b = L[i - 1]; return !b || !(a.tip && a.tip === b.tip && (a.tip === 'sembol' ? a.q === b.q : a.tip === 'pano')) && dist(a.p, b.p) > 0.004; });
  }
  function odaBul(Mi) { var K = Kt(), D = Dz(); if (!Mi || !D) return function () { return -1; }; K.odalar(Mi); return function (x, y) { return D.odaNo(Mi, x, y, 0); }; }
  // parçayı (yon 0: yatay, c = y; yon 1: düşey, c = x) yakın paralel duvarın dibine çeker; öbür hatların üstüne bindirmez
  function duvaraCek(Mi, od, yon, c, s1, s2, taban, dolu, alt) {
    var u1 = Math.min(s1, s2), u2 = Math.max(s1, s2), L = u2 - u1, nk = function (s, v) { return yon ? od(v, s) : od(s, v); }, orn = [0.15, 0.35, 0.5, 0.65, 0.85].map(function (t) { return u1 + L * t; });
    var ev = {}, evN = 0; orn.forEach(function (s) { var k = nk(s, c); if (k >= 0) { ev[k] = (ev[k] || 0) + 1; evN++; } }); if (taban >= 0) { ev = {}; ev[taban] = 5; evN = 5; }
    var ad = []; (Mi ? Kt().duvarlar(Mi) : []).forEach(function (d) { var x = yon ? [d[1], d[0], d[3], d[2]] : [d[0], d[1], d[2], d[3]]; if (Math.abs(x[1] - x[3]) > 0.03 * d[4]) return; var w = (x[1] + x[3]) / 2, or = Math.min(u2, Math.max(x[0], x[2])) - Math.max(u1, Math.min(x[0], x[2])); if (Math.abs(w - c) > CEK + 0.3 || or < Math.min(0.25, L * 0.3)) return; [1, -1].forEach(function (sg) { ad.push({ w: w, sg: sg, or: or }); }); });
    var bos = function (v) { return !dolu.some(function (s) { var a = yon ? [s.a[1], s.a[0]] : s.a, b = yon ? [s.b[1], s.b[0]] : s.b; return Math.abs(a[1] - b[1]) < 0.01 && Math.abs(a[1] - v) < SERIT * 0.7 && Math.min(u2, Math.max(a[0], b[0])) - Math.max(u1, Math.min(a[0], b[0])) > 0.08; }); };
    var en = null; ad.forEach(function (a) { var ic = 0, v = null; orn.forEach(function (s) { var k = nk(s, a.w + a.sg * (ARA + 0.08)); if (k >= 0 && (!evN || ev[k])) ic++; }); if (ic < 3) return; if (ad.some(function (z) { return (z.w - a.w) * a.sg > 0.01 && (z.w - a.w) * a.sg < ARA + 0.05; })) return;   // v238: arada duvarın öbür yüzü var
      for (var i = 0; i < 9; i++) { var z = a.w + a.sg * (ARA + i * SERIT); if (alt && (z - alt.v) * alt.sg < -1e-6) continue; if (bos(z)) { v = z; break; } } if (v == null || Math.abs(v - c) > CEK) return; var puan = Math.abs(v - c) + 0.35 * (1 - Math.min(1, a.or / Math.max(L, 0.1))); if (!en || puan < en.puan - 1e-6) en = { v: v, puan: puan }; });
    if (en) return r3(en.v); if (alt && (c - alt.v) * alt.sg < 0) c = alt.v; for (var j = 0; j < 9; j++) for (var s = 1; s >= -1; s -= 2) { var y = c + s * j * SERIT; if ((!alt || (y - alt.v) * alt.sg >= -1e-6) && bos(y)) return r3(y); } return r3(c);
  }
  function panoYari(pl) { var D = Dz(), s = {}; (pl.semboller || []).forEach(function (q) { if (typeof q.l === 'number') s[q.l] = 1; }); return D && D.panoGenislik ? D.panoGenislik(Object.keys(s).length + 1) / 2 : 0.28; }
  // v236: hat panonun gövdesinden geçmez: önünden boş şeritte yana çıkar, kenarını dönüp duvar dibine iner
  function panoDolan(pl, pts, dolu) {
    var pn = pl.pano, C = Cd(); if (!pn || pn.r == null || pl.stil !== 'proje') return pts; var n = nrm({ r: pn.r }); if (Math.max(Math.abs(n[0]), Math.abs(n[1])) < 0.999) return pts;
    var t = [n[1], -n[0]], Y = panoYari(pl), on = Dz().PROFIL.panoDer, L = function (p) { return [(p[0] - pn.x) * t[0] + (p[1] - pn.y) * t[1], (p[0] - pn.x) * n[0] + (p[1] - pn.y) * n[1]]; }, G = function (q) { return [r3(pn.x + t[0] * q[0] + n[0] * q[1]), r3(pn.y + t[1] * q[0] + n[1] * q[1])]; };
    var H = dolu.filter(function (s) { return !s.d; }).map(function (s) { return [L(s.a), L(s.b)]; }), bos = function (k, c, a, b) { return !H.some(function (s) { return Math.abs(s[0][k] - s[1][k]) < 0.004 && Math.abs(s[0][k] - c) < SERIT * 0.7 && Math.min(Math.max(a, b), Math.max(s[0][1 - k], s[1][1 - k])) - Math.max(Math.min(a, b), Math.min(s[0][1 - k], s[1][1 - k])) > 0.03; }); };
    var serit = function (k, c, yn, a, b) { for (var i = 0; i < 10; i++) if (bos(k, c + yn * i * SERIT, a, b)) return c + yn * i * SERIT; return c; };
    var P = pts.map(L);
    // pano önünü yalayan ya da kenarı geçer geçmez biten kısa parça: duvar dibine inip çıkmaz, pano önündeki şeritte düz gider
    var onden = function () { if (P.length < 3 && Math.abs(P[1][1] - on) > 0.004 || Math.abs(P[0][1] - on) > 0.01 || Math.abs(P[0][0]) > Y) return; var v0 = P[1][1], j = 1, son; while (j < P.length && Math.abs(P[j][1] - v0) < 0.004) j++; son = j - 1; if (son === P.length - 1 || (Math.abs(P[1][0] - P[0][0]) > 0.004 && Math.abs(v0 - on) > 0.004)) return; var u2 = P[son][0]; if (v0 > on + 0.04 || v0 < -0.02) return; if (Math.abs(u2) - Y >= 1) { if (Math.abs(P[1][0] - P[0][0]) > 0.004) P.splice(1, 0, [P[0][0], v0]); return; }
      var vf = serit(1, on + ARA, 1, P[0][0], u2); for (var m = 1; m <= son; m++) P[m] = [P[m][0], vf]; if (Math.abs(P[1][0] - P[0][0]) > 0.004) P.splice(1, 0, [P[0][0], vf]); };
    var agiz = function (p) { return Math.abs(p[1] - on) < 0.01 && Math.abs(p[0]) <= Y; }, ters = !agiz(P[0]) && agiz(P[P.length - 1]); if (ters) P.reverse(); onden(); var o = [P[0]], ic = function (u) { return Math.abs(u) < Y + 0.03; }, ger = function (v) { return v > -0.02 && v < on - 0.02; };
    for (var i = 1; i < P.length; i++) {
      var a = o[o.length - 1], b = P[i], v1 = Math.min(a[1], b[1]), v2 = Math.max(a[1], b[1]);
      if (Math.abs(a[0] - b[0]) < 0.004 && ic(a[0]) && v1 < on + (o.length === 1 ? 0.04 : -0.02) && v2 > 0.02) {   // öne dik parça gövdeye giriyor
        var ust = a[1] > b[1] || o.length === 1, kom = ust ? P[i + 1] || b : o[o.length - 2] || a, yn = kom[0] < a[0] ? -1 : 1; if (Math.abs(kom[0] - a[0]) < 0.004) { o.push(b); continue; }
        var u1 = Math.max(a[1], b[1]), vf = u1 >= on + 0.05 ? serit(1, u1, 1, a[0], yn * (Y + 0.1)) : serit(1, on + ARA, 1, a[0], yn * (Y + 0.1)), e = serit(0, yn * (Y + 0.1), yn, vf, v1);
        if (ust) { if (Math.abs(vf - a[1]) > 0.004 && o.length > 1 && Math.abs(o[o.length - 2][0] - a[0]) < 0.004) o[o.length - 1] = [a[0], vf]; else if (Math.abs(vf - a[1]) > 0.004) { if (o.length === 1) o.push([a[0], vf]); else vf = a[1]; } o.push([e, vf], [e, b[1]]); P[i] = [e, b[1]]; }
        else { o.pop(); o.push([e, a[1]], [e, vf], [b[0], vf]); if (i < P.length - 1 && Math.abs(P[i + 1][1] - b[1]) < 0.004) { o.pop(); o[o.length - 1] = [e, b[1]]; } else o.push(b); }
        continue;
      }
      if (Math.abs(a[1] - b[1]) < 0.004 && ger(a[1]) && Math.min(a[0], b[0]) < -Y && Math.max(a[0], b[0]) > Y) {   // önünden değil içinden geçiyor
        var y1 = a[0] < b[0] ? 1 : -1, vo = serit(1, on + ARA, 1, -Y, Y), e1 = serit(0, -y1 * (Y + 0.1), -y1, a[1], vo), e2 = serit(0, y1 * (Y + 0.1), y1, a[1], vo); if ((e1 - a[0]) * y1 < 0) e1 = a[0]; if ((b[0] - e2) * y1 < 0) e2 = b[0]; o.push([e1, a[1]], [e1, vo], [e2, vo], [e2, b[1]], b); continue; }
      o.push(b);
    }
    if (ters) o.reverse(); return sadele(o.map(G));
  }
  // parçanın pano gövdesinden geçip geçmediği (seçenek puanı)
  function govdeden(pl, a, b, Yh) { var pn = pl.pano; if (!pn || pn.r == null || pl.stil !== 'proje') return false; var n = nrm({ r: pn.r }), t = [n[1], -n[0]], Y = Yh || panoYari(pl) - 0.02, on = Dz().PROFIL.panoDer - 0.02, L = function (p) { return [(p[0] - pn.x) * t[0] + (p[1] - pn.y) * t[1], (p[0] - pn.x) * n[0] + (p[1] - pn.y) * n[1]]; }; a = L(a); b = L(b); return Math.min(a[0], b[0]) < Y && Math.max(a[0], b[0]) > -Y && Math.min(a[1], b[1]) < on && Math.max(a[1], b[1]) > 0.02; }
  function panoCikis(pl, pn, hedef, dolu, kac) { kac = kac || 0;   // pano önünde boş çıkış yeri
    var C = Cd(), G = C.panoGeo(pn), D = Dz(), pj = pl.stil === 'proje' && D && pn.r != null, v = pj ? D.PROFIL.panoDer : C.PANO_H, n = G.n, t = G.t, gen = pj ? panoYari(pl) - 0.04 : 0.25, s0 = (hedef[0] - pn.x) * t[0] + (hedef[1] - pn.y) * t[1] < 0 ? -1 : 1, P = function (u) { return [pn.x + t[0] * u + n[0] * (G.v0 + v), pn.y + t[1] * u + n[1] * (G.v0 + v)]; };
    for (var i = 0; i * SERIT <= gen + (pj ? 0.001 : 0.2); i++) for (var k = 0; k < (i ? 2 : 1); k++) { var u = i * SERIT * (k ? -s0 : s0) + 0, p = P(u); if (!dolu.some(function (s) { return C.segYakin(s.a, s.b, p).d < SERIT * 0.7; }) && !kac--) return { p: [r3(p[0]), r3(p[1])], n: n }; } var p0 = P(0); return { p: [r3(p0[0]), r3(p0[1])], n: n };
  }
  // A: tut() sonucu. Dönüş: { hatlar: [{pts, d}], (hepsi uç uca / dallı bağlı) }
  // v235: çizilen yol var olan bir hattı izliyorsa OFFSET gibi yanından gider. Taraf (gidiş yönüne göre sol / sağ) ve sıra bütün yol boyunca aynıdır;
  // binme ve kesişmesi en az olan taraf, sıra ve pano çıkışı seçilir.
  function duzelt(pl, Mi, A, no) {
    var dolu = cizgiler(pl, Mi, no), ilk = duzelt1(pl, Mi, A, no, { dolu: dolu, taraf: 0, n: 0, kac: 0 }), en = null, pano = A.some(function (a) { return a.tip === 'pano'; }), duv = Mi ? Kt().duvarlar(Mi) : [];
    var bak = function (r, ek) { r.puan = puanla(r, dolu, duv, pl, no) + ek + r.parca.filter(function (p) { return !p.d && govdeden(pl, p.a, p.b); }).length * 6; if (!en || r.puan < en.puan - 1e-6) en = r; }; bak(ilk, ilk.izle ? 0.4 : 0); if (!ilk.izle && en.puan < 1) return ilk;
    for (var k = 0; k < (pano ? 6 : 1); k++) { if (!ilk.izle) { if (k) bak(duzelt1(pl, Mi, A, no, { dolu: dolu, taraf: 0, n: 0, kac: k }), k * 0.02); continue; } for (var n = 0; n <= 8; n++) [1, -1].forEach(function (t) { bak(duzelt1(pl, Mi, A, no, { dolu: dolu, taraf: t, n: n, kac: k }), n * 0.1 + k * 0.02); }); }
    return en;
  }
  // v238: hat sembolün duvarının arkasından geliyorsa sembolün hizasına kadar düz gider, duvarı orada dik geçer (yolun ortasında öbür yüze geçmez)
  function gecDel(Mi, pts, W) {
    var w = W.filter(function (z) { return z.tip === 'sembol' && z.nor && dist(z.p, pts[0]) < 0.005; })[0], C = Cd(); if (!w || !Mi || pts.length < 4) return pts; var n = w.nor, k = Math.abs(n[0]) > 0.9 ? 0 : Math.abs(n[1]) > 0.9 ? 1 : -1; if (k < 0) return pts;
    for (var i = 1; i < pts.length - 1 && i < 6; i++) { var a = pts[i], b = pts[i + 1]; if (Math.abs(a[1 - k] - b[1 - k]) > 0.004) continue; var va = (a[k] - w.p[k]) * n[k], vb = (b[k] - w.p[k]) * n[k]; if (!(va > -0.004 && vb < -0.03 && vb > -0.6)) { if (Math.abs(va - vb) > 0.6) break; continue; } if (Math.abs(a[1 - k] - w.p[1 - k]) < 0.004) break;
      if (W.some(function (z) { return z !== w && z.tip === 'sembol' && z.p[1 - k] > Math.min(a[1 - k], w.p[1 - k]) - 0.05 && z.p[1 - k] < Math.max(a[1 - k], w.p[1 - k]) + 0.05 && Math.abs(z.p[k] - w.p[k]) < 0.5 && (z.nor || n)[k] * n[k] > 0; })) break;   // aynı yüzde başka sembol var: hat önünden geçmeli
      var h = w.p.slice(); h[k] = b[k]; var kes = function (P) { var t = 0; for (var j = 1; j < P.length; j++) Kt().duvarlar(Mi).forEach(function (d) { if (C.segKesis(P[j - 1], P[j], [d[0], d[1]], [d[2], d[3]])) t++; }); return t; };
      if (kes([w.p, h, b]) <= kes(pts.slice(0, i + 2))) return sadele([w.p, h].concat(pts.slice(i + 1))); break; }
    return pts;
  }
  // duvar sembolünün hattan duvara inen kısa ucu: çizimde görünmez (sembol hattın önünde durur), kesişme sayılmaz
  function sapMi(a, b, Q) { if (dist(a, b) > 0.6) return false; return Q.some(function (q) { var e = dist(a, q.p) < 0.006 ? b : dist(b, q.p) < 0.006 ? a : null; return !!e && (e[0] - q.p[0]) * q.n[0] + (e[1] - q.p[1]) * q.n[1] > 0.96 * dist(e, q.p); }); }
  function duvarSem(pl, no) { return (pl.semboller || []).filter(function (q) { return linyelenir(q) && typeof q.l === 'number' && nrm(q) && (no == null || q.l === no); }).map(function (q) { return { p: [q.x, q.y], n: nrm(q), no: q.l }; }); }
  // sembolün kendi hattının önünden (odaya bakan yanından) geçen öbür hat: sembolün sapı onu keser. S: [[a, b, lamba]] parçaları
  function onu(q, S) { var k = Math.abs(q.n[0]) > 0.7 ? 0 : 1, u = q.p[1 - k], o = []; S.forEach(function (s) { if (s[2] || Math.abs(s[0][k] - s[1][k]) > 0.004) return; var v = (s[0][k] - q.p[k]) * q.n[k]; if (v > 0.02 && v < 0.75 && Math.min(s[0][1 - k], s[1][1 - k]) <= u + 0.02 && Math.max(s[0][1 - k], s[1][1 - k]) >= u - 0.02 && Math.abs(s[0][1 - k] - s[1][1 - k]) > 0.02) o.push(v); }); return o; }
  function onKes(Q, kendi, oteki) { var t = 0; Q.forEach(function (q) { var a = onu(q, kendi); if (!a.length) return; var v = Math.min.apply(null, a); if (onu(q, oteki).some(function (w) { return w > v + 0.01 && w < v + 0.45; })) t++; }); return t; }
  function puanla(r, dolu, duv, pl, no) {
    var C = Cd(), t = 0, QY = r.W.filter(function (w) { return w.tip === 'sembol' && w.nor; }).map(function (w) { return { p: w.p, n: w.nor }; }), QE = duvarSem(pl).filter(function (q) { return q.no !== no; }), D9 = dolu.filter(function (s) { return s.no !== no; }), grup = {}; D9.forEach(function (s) { if (s.sap == null) s.sap = !s.d && sapMi(s.a, s.b, QE); (grup[s.no] = grup[s.no] || []).push([s.a, s.b, s.d]); });
    var yeniS = r.parca.map(function (p) { p.sap = !p.d && sapMi(p.a, p.b, QY); return [p.a, p.b, p.d]; }); t += 0.6 * onKes(QY, yeniS, D9.map(function (s) { return [s.a, s.b, s.d]; })); QE.forEach(function (q) { if (grup[q.no]) t += 0.6 * onKes([q], grup[q.no], yeniS); }); r.parca.forEach(function (p) {
      var k = Math.abs(p.a[0] - p.b[0]) < 0.004 ? 0 : 1, a = Math.min(p.a[1 - k], p.b[1 - k]), b = Math.max(p.a[1 - k], p.b[1 - k]), c = p.a[k]; t += (b - a) * 0.02;
      dolu.forEach(function (s) { if (!p.d && !s.d && Math.abs(s.a[k] - s.b[k]) < 0.004) { var o = Math.min(b, Math.max(s.a[1 - k], s.b[1 - k])) - Math.max(a, Math.min(s.a[1 - k], s.b[1 - k])); if (Math.abs(s.a[k] - c) < SERIT * 0.7 && o > 0.02) t += 3 + o * 10; return; } if (!p.sap && !s.sap && C.segKesis(p.a, p.b, s.a, s.b)) t += p.d || s.d ? 0.4 : 1.5; });
      if (!p.d && b - a > 0.15) duv.forEach(function (w) { if (Math.abs(w[k] - w[2 + k]) > 0.01) return; var o = Math.min(b, Math.max(w[1 - k], w[3 - k])) - Math.max(a, Math.min(w[1 - k], w[3 - k])); if (o > 0.1 && Math.abs(w[k] - c) < 0.04) t += 4; }); });
    return t + r.ceza;
  }
  function duzelt1(pl, Mi, A, no, o) {
    var C = Cd(), od = odaBul(Mi), dolu = o.dolu, son = A.length - 1, P = [], V = [], i, izle = 0, ceza = 0;
    var kendi = []; ((pl.cad || {}).hatlar || []).forEach(function (h) { if (h.linye && h.linye.no === no) for (var k = 1; k < h.pts.length; k++) kendi.push({ a: h.pts[k - 1], b: h.pts[k] }); }); dolu = dolu.concat(kendi);
    A.forEach(function (a, j) { a = Object.assign({}, a); if (a.tip === 'pano') { a.c = panoCikis(pl, a.pano, (A[j ? j - 1 : 1] || a).p, dolu, o.kac); a.p = a.c.p; a.cik = [a.p[0] + a.c.n[0] * ARA, a.p[1] + a.c.n[1] * ARA]; a.nor = a.c.n; } else if (a.tip === 'sembol') { var n = nrm(a.q); a.nor = n; a.cik = n ? [a.p[0] + n[0] * ARA, a.p[1] + n[1] * ARA] : a.p.slice(); a.oda = Mi && Dz() ? Dz().sortiOda(Mi, a.q) : -1; } else a.cik = a.p.slice(); V.push(a); });
    // parçalar: lamba bağlantısı düz; öbürleri yatay / düşey, belirgin çaprazda köşe eklenir
    var lam = function (a) { return a.tip === 'sembol' && tavanLamba(a.q); }, W = [V[0]], S = [];
    for (i = 1; i <= son; i++) {
      var a = W[W.length - 1], b = V[i], dx = b.cik[0] - a.cik[0], dy = b.cik[1] - a.cik[1];
      if ((lam(a) || lam(b)) && a.tip === 'sembol' && b.tip === 'sembol' && (lam(a) ? g(b.q) === 'isik' || g(b.q) === 'anahtar' : g(a.q) === 'isik' || g(a.q) === 'anahtar')) { S.push({ d: true }); W.push(b); continue; }
      var kc = Math.min(Math.abs(dx), Math.abs(dy)), bu = Math.max(Math.abs(dx), Math.abs(dy)); if (kc < 0.004 || (kc <= 0.4 * bu && kc < 1.2)) { S.push({ yon: Math.abs(dx) >= Math.abs(dy) ? 0 : 1 }); W.push(b); continue; }
      // köşe: duvara yakın ve duvar kesmeyen taraf
      var puan = function (k) { var t = 0; [[a.cik, k], [k, b.cik]].forEach(function (s) { var m = [(s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2], e = Mi ? Kt().enYakinDuvar(Mi, m[0], m[1], 1.5) : null; t += e ? e.d : 1.5; (Mi ? Kt().duvarlar(Mi) : []).forEach(function (d) { if (C.segKesis(s[0], s[1], [d[0], d[1]], [d[2], d[3]])) t += 0.6; }); }); if (Mi && od(k[0], k[1]) < 0) t += 3; return t; };
      var k1 = [b.cik[0], a.cik[1]], k2 = [a.cik[0], b.cik[1]], ilk = puan(k1) <= puan(k2); S.push({ yon: ilk ? 0 : 1 }); W.push({ tip: '', p: ilk ? k1 : k2, cik: ilk ? k1 : k2 }); S.push({ yon: ilk ? 1 : 0 }); W.push(b);
    }
    // art arda aynı yöndeki parçalar arada sembol yoksa tek parçadır (eğri çizgi düzelir)
    for (i = 1; i < S.length; i++) if (!S[i].d && !S[i - 1].d && S[i].yon === S[i - 1].yon && !W[i].tip) { S.splice(i, 1); W.splice(i, 1); i--; }
    S.forEach(function (s, k) {
      if (s.d) return; var a = W[k], b = W[k + 1], y = s.yon ? 0 : 1, x = s.yon ? 1 : 0, c, taban = -1, alt = null;
      var ser = [a, b].filter(function (z) { return !z.tip; }), bag = [a, b].filter(function (z) { return z.tip; }); c = bag.length === 1 && bag[0].tip === 'hat' ? bag[0].p[y] : ser.length ? ser.reduce(function (t, z) { return t + z.cik[y]; }, 0) / ser.length : (a.cik[y] + b.cik[y]) / 2;
      // sembol duvarın öbür yüzündeyse çizilen taraf korunur: hat çizilen odada kalır, sembole duvardan dik geçilir
      var yanO = -1; if (ser.length) { var say = {}, x1 = a.cik[x], x2 = b.cik[x]; [0.2, 0.35, 0.5, 0.65, 0.8].forEach(function (t) { var u = x1 + (x2 - x1) * t, k = s.yon ? od(c, u) : od(u, c); if (k >= 0) say[k] = (say[k] || 0) + 1; }); Object.keys(say).forEach(function (k) { if (say[k] >= 3) yanO = +k; }); }
      bag.forEach(function (z) { if (z.tip === 'sembol' && z.nor && Math.abs(z.nor[y]) > 0.9) { if (yanO >= 0 && z.oda >= 0 && yanO !== z.oda && (c - z.p[y]) * z.nor[y] < 0) return; c = z.cik[y]; taban = z.oda; } }); bag.forEach(function (z) { if (z.tip === 'pano' && Math.abs(z.nor[y]) > 0.9) alt = { v: z.cik[y], sg: z.nor[y] > 0 ? 1 : -1 }; });
      if (alt) alt = null;   // pano önü panoDolan'da çözülür
      // duvar sembolüne dik gelen parça sembolün tam hizasından iner; arkadaki odadan geliyorsa duvarı orada geçer
      var dikU = [[a, b], [b, a]].filter(function (z) { return z[0].tip === 'sembol' && z[0].nor && Math.abs(z[0].nor[x]) > 0.9; }).map(function (z) { var sy = z[0], ob = z[1]; if ((ob.cik[x] - sy.p[x]) * sy.nor[x] < 0) sy.cik = sy.p.slice(); return Math.abs(ob.cik[y] - sy.p[y]) < (Math.abs(ob.cik[x] - sy.p[x]) <= 1.2 ? 0.4 : 0.15) && (!ob.tip || ob.tip === 'hat' && Math.abs(ob.p[y] - sy.p[y]) < 0.004 || ob.tip === 'sembol' && ob.nor && Math.abs(ob.nor[x]) > 0.9 && Math.abs(ob.cik[y] - sy.p[y]) < 0.12) ? sy : null; }).filter(Boolean)[0];
      if (dikU) { s.c = r3(dikU.p[y]); return; }
      // izlenen hat: çizginin üstünde ya da 20 cm yanında, boyunun en az üçte birinde paralel giden hat
      var hc = ser.length ? ser.reduce(function (t, z) { return t + z.cik[y]; }, 0) / ser.length : null, izl = {}, sec = null; if (hc != null) { var u1 = Math.min(a.cik[x], b.cik[x]), u2 = Math.max(a.cik[x], b.cik[x]);
        dolu.forEach(function (z) { if (z.d || Math.abs(z.a[y] - z.b[y]) > 0.004 || Math.abs(z.a[y] - hc) > 0.2) return; var bn = Math.min(u2, Math.max(z.a[x], z.b[x])) - Math.max(u1, Math.min(z.a[x], z.b[x])); if (bn > 0) { var kk = r3(z.a[y]); izl[kk] = (izl[kk] || 0) + bn; } });
        Object.keys(izl).forEach(function (kk) { if (izl[kk] < (u2 - u1) * 0.33 || izl[kk] < 0.1) return; if (sec == null || Math.abs(kk - hc) < Math.abs(sec - hc)) sec = +kk; }); }
      // sıra 0: o taraftaki ilk boş şerit
      var m0 = function (c0, yn) { if (o.n) return o.n; for (var m = 1; m < 12; m++) { var v = c0 + yn * m * SERIT; if (!dolu.some(function (z) { return !z.d && Math.abs(z.a[y] - z.b[y]) < 0.004 && Math.abs(z.a[y] - v) < SERIT * 0.7 && Math.min(Math.max(a.cik[x], b.cik[x]), Math.max(z.a[x], z.b[x])) - Math.max(Math.min(a.cik[x], b.cik[x]), Math.min(z.a[x], z.b[x])) > 0.05; })) return m; } return 1; };
      if (sec != null) { izle++; if (o.taraf) { var gd = b.cik[x] >= a.cik[x] ? 1 : -1; s.c = r3(sec + (s.yon ? -gd : gd) * o.taraf * m0(sec, (s.yon ? -gd : gd) * o.taraf) * SERIT); if (alt && (s.c - alt.v) * alt.sg < -1e-6) ceza += (alt.v - s.c) * alt.sg > 0.075 ? 5 : 1;
        var dv = Mi ? Kt().duvarlar(Mi) : [], lo = Math.min(sec, s.c), hi = Math.max(sec, s.c); dv.forEach(function (w) { if (Math.abs(w[y] - w[2 + y]) > 0.01 || w[y] <= lo || w[y] >= hi) return; if (Math.min(Math.max(a.cik[x], b.cik[x]), Math.max(w[x], w[2 + x])) - Math.max(Math.min(a.cik[x], b.cik[x]), Math.min(w[x], w[2 + x])) > 0.1) ceza += 6; }); return; } }
      s.c = duvaraCek(Mi, od, s.yon, c, a.cik[x], b.cik[x], taban, dolu, alt);
    });
    var pts = [], koy = function (p) { pts.push([r3(p[0]), r3(p[1])]); }, cik = [], dal = [];
    var kes = function () { var y = sadele(pts); if (y.length > 1) cik.push({ pts: y }); pts = []; };
    for (i = 0; i < W.length; i++) {
      var w = W[i], once = S[i - 1], ote = S[i], uc = !once || !ote, q = w.cik, kose = [once && !once.d && once.yon ? once.c : ote && !ote.d && ote.yon ? ote.c : q[0], once && !once.d && !once.yon ? once.c : ote && !ote.d && !ote.yon ? ote.c : q[1]];
      var duz = (once && once.d) || (ote && ote.d);
      if (once && once.d) { cik.push({ pts: [W[i - 1].p, w.p].map(function (p) { return [r3(p[0]), r3(p[1])]; }), d: 1 }); if (!ote) break; if (!ote.d) koy(w.p); }
      // hat sembolün arkasındaki odadan geliyorsa sembolün önüne dolanmaz, duvarı dik geçip tabanında biter
      var kn9 = uc ? (once || ote) : null, ark = !!(kn9 && !kn9.d && w.tip === 'sembol' && w.nor && Math.abs(w.nor[kn9.yon ? 0 : 1]) > 0.9 && (kn9.c - w.p[kn9.yon ? 0 : 1]) * w.nor[kn9.yon ? 0 : 1] < 0); if (ark) q = w.p;
      if (uc && !once && !(ote && ote.d)) { if (w.tip) koy(w.p); if (w.tip && w.tip !== 'hat') koy(q); koy(ote.yon ? [ote.c, q[1]] : [q[0], ote.c]); }
      else if (uc && !ote && !(once && once.d)) { koy(once.yon ? [once.c, q[1]] : [q[0], once.c]); if (w.tip && w.tip !== 'hat') koy(q); if (w.tip) koy(w.p); }
      else if (duz) { if (once && !once.d) { koy(once.yon ? [once.c, q[1]] : [q[0], once.c]); koy(q); koy(w.p); kes(); } if (ote && !ote.d) { koy(q); koy(ote.yon ? [ote.c, q[1]] : [q[0], ote.c]); } }
      else if (!uc) { if (once.yon === ote.yon) { koy(once.yon ? [once.c, q[1]] : [q[0], once.c]); koy(ote.yon ? [ote.c, q[1]] : [q[0], ote.c]); } else koy(kose); if (w.tip === 'sembol') dal.push(w); }
    }
    kes(); cik.forEach(function (h) { if (h.d) return; h.pts = gecDel(Mi, h.pts, W); h.pts = gecDel(Mi, h.pts.slice().reverse(), W).reverse(); }); cik.forEach(function (h) { if (!h.d) h.pts = panoDolan(pl, h.pts, dolu); });
    var P2 = []; cik.forEach(function (h) { for (var k = 1; k < h.pts.length; k++) P2.push({ a: h.pts[k - 1], b: h.pts[k], d: !!h.d }); });
    dal.forEach(function (w) { var en = null; P2.forEach(function (s) { if (s.d) return; var y = C.segYakin(s.a, s.b, w.cik); if (!en || y.d < en.d - 1e-6) en = y; }); if (!en) return; var p = en.p, m = w.nor && Math.abs(w.nor[1]) > 0.9 ? [w.p[0], p[1]] : [p[0], w.p[1]]; if (!w.nor && Math.abs(p[0] - w.p[0]) > 0.004 && Math.abs(p[1] - w.p[1]) > 0.004) m = [w.p[0], p[1]]; P2.push({ a: p, b: m }); P2.push({ a: m, b: w.p }); });
    return { parca: P2, W: W, izle: izle, ceza: ceza };
  }
  // v245 (kullanıcı kararı): çizilen hat linyesiz bir prizin ayağını kesiyorsa oraya tıklanmamış olsa da priz hatta bağlanır (bağlantıda kırmızı nokta çıkar).
  // v248: linyesi olan prize ve cihaza (fırın, bulaşık … ayrı linye ister) dokunulmaz; bulaşık makinesi üstünden geçen priz linyesine karışıyordu.
  function kesilen(pl, ham) {
    var C = Cd(), out = [ham[0]]; for (var i = 1; i < ham.length; i++) { var a = ham[i - 1], b = ham[i], K = [];
      (pl.semboller || []).forEach(function (q) { var n = nrm(q); if (!n || !q.id || !/^priz3?$/.test(g(q)) || typeof q.l === 'number' || !linyelenir(q) || bagliMi(pl, q) || ham.some(function (p) { return dist(p, [q.x, q.y]) < 0.3; })) return; var s1 = [q.x - n[0] * 0.05, q.y - n[1] * 0.05], s2 = [q.x + n[0] * 0.2, q.y + n[1] * 0.2], y = C.segKesis(a, b, s1, s2); if (y || C.segYakin(a, b, [q.x, q.y]).d < 0.03) K.push({ q: q, u: C.segYakin(a, b, [q.x, q.y]).t }); });
      K.sort(function (x, y) { return x.u - y.u; }).forEach(function (k) { out.push([k.q.x, k.q.y]); }); out.push(b); }
    return out;
  }
  // Çizilen hattı plana işler. o: { tol, hedef: linye no | null }. Dönüş: { ok, no, yeni, sembol, pano, uyari: [], msg }
  // ---- v253 (kullanıcı isteği): iki linyeyi tek linye yapma ----
  function linAd(pl, no) { return 'L' + no + (TUR_AD[linSinif(pl, no)] ? ' (' + TUR_AD[linSinif(pl, no)] + ')' : ''); }
  function birlesir(pl, a, b) {   // boş: birleşebilir; değilse nedeni
    if (a === b) return 'İki hat da L' + a + ' linyesinde'; var x = linSinif(pl, a), y = linSinif(pl, b); if (!x || !y) return 'Linye bulunamadı'; if (x === 'cihaz' || y === 'cihaz') return 'Cihaz linyesi (fırın, bulaşık, çamaşır) tek başına kalır, birleştirilmez';
    return x !== y ? linAd(pl, a) + ' ile ' + linAd(pl, b) + ' birleşmez: türleri farklı' : '';
  }
  function panoluMu(pl, no) { return !!panoParca(pl, no); }
  // ek linyesinin sembolleri ve hatları ana linyeye geçer (yalnız numara; hat eklenmez)
  function noAktar(pl, ana, ek) {
    var H = anaHat(pl, ana)[0], oz = H && H.linye; pl.cad.hatlar.forEach(function (h) { if (h.linye && h.linye.no === ek) h.linye = oz ? Object.assign(JSON.parse(JSON.stringify(oz)), { no: ana }) : Object.assign({}, h.linye, { no: ana }); }); pl.semboller.forEach(function (q) { if (q.l === ek) { q.l = ana; q.lel = 1; } });
  }
  // ek linyesinin panodan gelen parçası, ilk sembolüne ya da ilk ayrımına kadar kalkar: birleşen linye panodan tek hatla beslenir
  function beslemeKes(pl, ek) {
    var C = Cd(), c = C.veri(pl), H = anaHat(pl, ek), S = pl.semboller.filter(function (q) { return q.l === ek; }), sil = {}; c.baglar.filter(function (b) { return b.hedef.tip === 'pano' && H.some(function (h) { return h.id === b.hat; }); }).forEach(function (b) {
      var h = C.hatBul(pl, b.hat), P = b.k > 0 ? h.pts.slice().reverse() : h.pts.slice(), L = C.uzunluk(P), en = L, bak = function (p) { var y = C.polyYakin(P, p); if (y.d < 0.006 && y.s > 0.05 && y.s < en) en = y.s; }; S.forEach(function (q) { bak([q.x, q.y]); }); pl.cad.hatlar.forEach(function (x) { if (x !== h && x.linye && x.linye.no === ek) { bak(x.pts[0]); bak(x.pts[x.pts.length - 1]); } });
      if (en > L - 0.006) { sil[h.id] = 1; return; } var t = 0, Y = [C.noktaBoy(P, en).p.map(r3)]; for (var i = 1; i < P.length; i++) { t += dist(P[i - 1], P[i]); if (t > en + 0.004) Y.push(P[i]); }
      c.baglar = c.baglar.filter(function (z) { return z.hat !== h.id; }); c.dugumler = c.dugumler.filter(function (d) { d.dallar = d.dallar.filter(function (x) { return x.hat !== h.id; }); return d.dallar.length; }); h.pts = Y;
      Y.forEach(function (p, k) { var q = S.filter(function (z) { return z.id && dist([z.x, z.y], p) < 0.006; })[0]; if (q) c.baglar.push({ id: 'bb' + h.id + '_' + k, hat: h.id, k: k, hedef: { tip: 'sembol', id: q.id } }); }); });
    c.hatlar = c.hatlar.filter(function (h) { return !sil[h.id]; }); c.baglar = c.baglar.filter(function (b) { return !sil[b.hat]; }); c.dugumler = c.dugumler.filter(function (d) { d.dallar = d.dallar.filter(function (x) { return !sil[x.hat]; }); return !sil[d.ana] && d.dallar.length; });
  }
  // iki noktayı birleştiren hat: aynı hizada ve yakınsa düz, değilse duvar dibinden
  function araYol(pl, Mi, b, u) {
    if ((Math.abs(b[0] - u[0]) < 0.004 || Math.abs(b[1] - u[1]) < 0.004) && dist(b, u) < 1.5) return [b, u]; if (!Mi) return [b, [b[0], u[1]], u];
    try { var sp = { id: '_bir', stil: pl.stil, profil: pl.profil, H: pl.H, pano: { x: r3(b[0]), y: r3(b[1]) }, semboller: [{ t: 'lamba', x: u[0], y: u[1], l: 1 }] }, P = parcalar(Kt().linyeler(sp, {}, Mi)[0]).filter(function (s) { return !s.d; }).map(function (s) { return { a: s.a, b: s.b }; }), Y = yolla(P); if (Y.length === 1) { var y = Y[0].pts; if (dist(y[0], b) > dist(y[y.length - 1], b)) y = y.slice().reverse(); 
      y = [b.slice()].concat(y.slice(1, -1).map(function (p) { return p.slice(); }), [u.slice()]); var m = y.length, eg = function (p, q) { return Math.abs(p[0] - q[0]) > 0.003 && Math.abs(p[1] - q[1]) > 0.003; }, dik = function (p, i, j) { if (!eg(p, y[i])) return; if (Math.abs(y[i][1] - y[j][1]) <= 0.003) y[i][0] = p[0]; else y[i][1] = p[1]; };   // iki uçtaki birkaç cm'lik eğiklik giderilir
      if (m > 3) { dik(y[0], 1, 2); dik(y[m - 1], m - 2, m - 3); } if (m === 3 && (eg(y[0], y[1]) || eg(y[1], y[2]))) y[1] = [b[0], u[1]]; return sadele(y); } } catch (e) { } return [b, [b[0], u[1]], u];
  }
  // panodan ayrı kalan parçayı gövdeye bağlar: önce boştaki uçtan, yoksa en yakın köşesinden
  function parcaKat(pl, Mi, no) {
    var C = Cd(), n = 0; for (var t = 0; t < 12; t++) {
      var P = panoParca(pl, no); if (!P) return n; var ic = anaHat(pl, no).filter(function (h) { return P[h.id]; }), dis = anaHat(pl, no).filter(function (h) { return !P[h.id]; }); if (!dis.length) return n;
      var bos = C.kopukUclar(pl).filter(function (u) { return dis.some(function (h) { return h.id === u.hat; }); }).map(function (u) { return u.p; }), ad = [], aday = function (L, ceza) { L.forEach(function (u) { ic.forEach(function (h) { var y = C.polyYakin(h.pts, u), p = [r3(y.p[0]), r3(y.p[1])]; if (pl.pano && dist(p, [pl.pano.x, pl.pano.y]) < 0.6) y = { d: y.d + 2 }; ad.push({ d: y.d + ceza, b: p, u: u }); }); }); };
      aday(bos, 0); aday(dis.reduce(function (o, h) { return o.concat(h.pts); }, []), bos.length ? 1.2 : 0); ad.sort(function (a, b) { return a.d - b.d; });
      var en = null; ad.filter(function (a, i, X) { return !X.slice(0, i).some(function (z) { return dist(z.b, a.b) < 0.3 && dist(z.u, a.u) < 0.3; }); }).slice(0, 5).forEach(function (a) { var y = araYol(pl, Mi, a.b, a.u), w = C.uzunluk(y) + 0.2 * y.length + (a.d - dist(a.b, a.u)); if (!en || w < en.w) en = { w: w, y: y, a: a }; }); if (!en) return n;
      // yolun gövdenin üstünden giden başı atılır: kol gövdeden ayrıldığı yerde başlar
      var son = 0, Ly = C.uzunluk(en.y), ust = function (z) { var p = C.noktaBoy(en.y, z).p; return ic.some(function (h) { return C.polyYakin(h.pts, p).d < 0.006; }); }; for (var z = 0.02; z < Ly - 0.02 && ust(z); z += 0.02) son = z; if (son) { var s1 = son, s2 = Math.min(Ly, son + 0.02); for (var k9 = 0; k9 < 12; k9++) { var sm = (s1 + s2) / 2; if (ust(sm)) s1 = sm; else s2 = sm; } son = s1; var tk = 0; for (var i9 = 1; i9 < en.y.length; i9++) { tk += dist(en.y[i9 - 1], en.y[i9]); if (Math.abs(tk - son) < 0.012) { son = tk; break; } } var bs = C.noktaBoy(en.y, son).p, t9 = 0, Y9 = [[r3(bs[0]), r3(bs[1])]]; for (var j = 1; j < en.y.length; j++) { t9 += dist(en.y[j - 1], en.y[j]); if (t9 > son + 0.004) Y9.push(en.y[j]); } if (Y9.length > 1) en.y = Y9; }
      var oz = JSON.parse(JSON.stringify(ic[0].linye)), r = C.hatEkle(pl, en.y); if (!r.ok) return n; r.hat.linye = oz; [0, r.hat.pts.length - 1].forEach(function (k) { var an = pl.cad.hatlar.filter(function (x) { return x !== r.hat && x.linye && x.linye.no === no && !x.lamba && C.polyYakin(x.pts, r.hat.pts[k]).d < 0.005; })[0]; if (an) C.tBagla(pl, an.id, r.hat.id, k, r.hat.pts[k]); }); n++; } return n;
  }
  // a, b: linye numaraları. Panodan gelen kalır; ikisi de panodan geliyorsa a kalır, b'nin pano hattı kalkar
  function linyeBirlestir(pl, Mi, a, b) {
    a = +a; b = +b; var ned = birlesir(pl, a, b), uy = []; if (ned) return { ok: false, msg: ned }; if (!elleCevir(pl, Mi, a) || !elleCevir(pl, Mi, b)) return { ok: false, msg: 'Hatlar bulunamadı: önce panoyu yerleştirin' }; esKaydet(pl);
    var pa = panoluMu(pl, a), pb = panoluMu(pl, b); if (!pa && pb) { var t = a; a = b; b = t; } if (pa && pb) { beslemeKes(pl, b); uy.push('L' + b + ' panodan ayrıldı, L' + a + ' üzerinden besleniyor'); } if (!pa && !pb) uy.push('L' + a + ' henüz panoya bağlı değil: panodan bu hatta bir hat çizin');
    noAktar(pl, a, b); if (pa || pb) parcaKat(pl, Mi, a); toparla(pl, Mi); if ((pa || pb) && kopukSem(pl).some(function (q) { return q.l === a; })) onar(pl, Mi, null, 1);
    return { ok: true, no: a, eski: b, say: pl.semboller.filter(function (q) { return q.l === a && linyelenir(q); }).length, uyari: uy.concat(uyarilar(pl, a).filter(function (u) { return uy.indexOf(u) < 0; })) };
  }
  function cizimUygula(pl, Mi, ham, o) {
    o = o || {}; var C = Cd(), uy = [], A = tut(pl, Mi, ham, o), son0 = A.length - 1, tr = '';
    // v253: hat iki ayrı linyeye değiyorsa (biri panodan ayrı duruyorsa) linyeler birleşir
    var ucNo = function (a) { return !a ? null : a.tip === 'hat' ? a.no : a.tip === 'sembol' && typeof a.q.l === 'number' ? a.q.l : null; };
    if (!o.izin && !o.basHat && !(o.hedef > 0) && A.length > 1) {
      var bosU = C.kopukUclar(pl).filter(function (u) { var h = C.hatBul(pl, u.hat); return h && !h.lamba && h.linye.kitap; }); [0, son0].forEach(function (i) { var a = A[i], b = A[son0 - i], tb = ucNo(b) != null ? linSinif(pl, ucNo(b)) : b.tip === 'sembol' ? sinif(b.q) : '', hp = a.ham || a.p, ta = ucNo(a) != null ? linSinif(pl, ucNo(a)) : a.tip === 'sembol' ? sinif(a.q) : ''; if (!tb || ta === tb || a.tip === 'pano') return; var u = bosU.map(function (z) { return { z: z, d: dist(z.p, hp), no: C.hatBul(pl, z.hat).linye.no }; }).filter(function (z) { return z.d <= Math.min(o.tol || 0.4, 0.3) && linSinif(pl, z.no) === tb; }).sort(function (x, y) { return x.d - y.d; })[0]; if (u) A[i] = { d: u.d, tip: 'hat', no: u.no, hat: u.z.hat, p: u.z.p.slice(), ham: hp }; });   // boştaki uca (kırmızı halka) basılmış, yanından geçen başka tür hatta değil
      var n1 = ucNo(A[0]), n2 = ucNo(A[son0]); if (n1 != null && n2 != null && n1 !== n2 && (A[0].tip === 'hat' || A[son0].tip === 'hat') && !birlesir(pl, n1, n2)) {
        var m1 = manuelMi(pl, n1), m2 = manuelMi(pl, n2), p1 = !m1 || panoluMu(pl, n1), p2 = !m2 || panoluMu(pl, n2); if (p1 && p2) uy.push('L' + n1 + ' ve L' + n2 + ' ikisi de panodan geliyor: tek linye yapmak için "Linye birleştir" düğmesini kullanın');
        else if ((m1 || elleCevir(pl, Mi, n1)) && (m2 || elleCevir(pl, Mi, n2))) { var kal = p2 && !p1 ? n2 : n1, git = kal === n1 ? n2 : n1; esKaydet(pl); noAktar(pl, kal, git); A.forEach(function (a) { if (a.tip === 'hat' && a.no === git) a.no = kal; }); o = Object.assign({}, o, { hedef: kal }); var birlesti = git; } } }
    // hattın türü: hedef linye; yoksa uçtaki sembol, sonra dokunulan hat, sonra yol üstündeki sembol. Türü tutmayan sembol hatta girmez, hat onun üstünden geçer
    var ucS = [A[0], A[son0]].filter(function (a) { return a && a.tip === 'sembol'; })[0], ilkH = A.filter(function (a) { return a.tip === 'hat'; })[0], icS = A.filter(function (a) { return a.tip === 'sembol'; })[0], cS = null;
    if (o.hedef > 0) tr = linSinif(pl, +o.hedef); if (!tr && ucS) { tr = sinif(ucS.q); if (tr === 'cihaz') cS = ucS.q; } if (!tr && ilkH) tr = linSinif(pl, ilkH.no); if (!tr && icS) { tr = sinif(icS.q); if (tr === 'cihaz') cS = icS.q; }
    if (!o.izin && !tr) { ham = kesilen(pl, ham); A = tut(pl, Mi, ham, o); icS = A.filter(function (a) { return a.tip === 'sembol'; })[0]; if (icS) tr = sinif(icS.q); } else if (!o.izin && tr === 'priz') { ham = kesilen(pl, ham); A = tut(pl, Mi, ham, o); }
    if (tr) { var red = []; A = A.filter(function (a, i, X) {
      if (a.tip === 'sembol' && (sinif(a.q) !== tr || tr === 'cihaz' && (cS ? a.q !== cS : o.hedef > 0 && a.q.l !== +o.hedef && linSinif(pl, +o.hedef, [a.q])))) { red.push(a.q); if (i === 0 || i === X.length - 1) return false; a.tip = ''; a.p = a.ham || a.p; delete a.q; return true; }
      if (a.tip === 'hat' && !o.basHat) { var hs = linSinif(pl, a.no); if (hs && hs !== tr || tr === 'cihaz' && !(cS && cS.l === a.no)) { var en = null, hp = a.ham || a.p; cizgiler(pl, Mi, null).forEach(function (z) { if (z.d || z.no == null || z.no === a.no || linSinif(pl, z.no) !== tr || tr === 'cihaz') return; var y = C.segYakin(z.a, z.b, hp); if (y.d <= Math.min(o.tol || 0.4, 0.3) && (!en || y.d < en.d)) en = { d: y.d, no: z.no, hat: z.hat, p: y.p }; }); if (en) { a.no = en.no; a.hat = en.hat; a.p = en.p; return true; } uy.push('L' + a.no + ' ' + (TUR_AD[hs] || '') + ' linyesi: ' + TUR_AD[tr] + ' hattı ona bağlanmaz'); return false; } }
      return true; });
      if (red.length && (tr === 'cihaz' || red.some(function (q) { return sinif(q) !== tr; })) && (!A.some(function (a) { return a.tip === 'sembol'; }) || red.some(function (q) { return ucS && q === ucS.q; }))) uy.push(red.map(function (q) { return (Kt().TUR[q.t] || {}).ad; }).filter(function (v, i, X) { return X.indexOf(v) === i; }).join(', ') + ' ' + TUR_AD[tr] + ' hattına bağlanmaz, ayrı linye ister');
      if (uy.length && !A.some(function (a) { return a.tip === 'sembol'; })) return { ok: false, msg: uy.join('; ') }; }
    var bagli = A.filter(function (a) { return a.tip; });
    if (A.length < 2) return { ok: false, msg: 'Hat çok kısa: en az iki ayrı nokta gerekir' }; if (!bagli.length) return { ok: false, serbest: true, msg: 'Çizilen hattın ucu ya da köşesi bir sembole, panoya ya da hatta değmiyor' };
    var sem = A.filter(function (a) { return a.tip === 'sembol'; }).map(function (a) { return a.q; }), pano = A.some(function (a) { return a.tip === 'pano'; }), hat = A.filter(function (a) { return a.tip === 'hat'; }), no = o.hedef > 0 ? +o.hedef : null, yeni = false;
    if (no == null && hat.length) no = hat[0].no;
    var elle = sem.filter(function (q) { return typeof q.l === 'number' && (!pano || manuelMi(pl, q.l)); });
    if (no == null && elle.length) no = elle[0].l;
    if (no == null) {   // panodan çizilen hat, otomatik linyenin bütün sembollerine değiyorsa o linyenin yeni güzergâhıdır
      var ot = sem.filter(function (q) { return typeof q.l === 'number'; }).map(function (q) { return q.l; })[0]; if (ot != null && pl.semboller.every(function (q) { return q.l !== ot || !linyelenir(q) || sem.indexOf(q) >= 0; })) no = ot; else { no = enBuyuk(pl) + 1; yeni = true; } }
    var yol = !yeni && !manuelMi(pl, no) && pano && !hat.length && !(o.hedef > 0);   // yeni güzergâh: eski otomatik yol çevrilmez
    if (!yeni && !yol && pl.semboller.some(function (q) { return q.l === no; })) elleCevir(pl, Mi, no);
    A = A.filter(function (a, i, X) { if (a.tip === 'hat' && a.no !== no) { uy.push('L' + a.no + ' hattına da değdi, L' + no + ' ile birleştirilmedi'); a.tip = ''; } if (a.tip === 'sembol' && a.q.l !== no && (bagliMi(pl, a.q) || (typeof a.q.l === 'number' && !pano))) { uy.push((Kt().TUR[a.q.t] || {}).ad + ' L' + a.q.l + ' linyesinde kaldı'); if (i === 0 || i === X.length - 1) return false; a.tip = ''; a.p = a.ham; delete a.q; } return true; });
    A.forEach(function (a) { if (a.tip !== 'hat') return; var en = null; pl.cad.hatlar.forEach(function (h) { if (!h.linye || h.linye.no !== no || h.lamba) return; var y = C.polyYakin(h.pts, a.p); if (!en || y.d < en.d) en = y; }); if (en) a.p = [r3(en.p[0]), r3(en.p[1])]; });
    if (A.length < 2) return { ok: false, msg: uy.join('; ') || 'Bağlanacak sembol kalmadı' };
    var D = duzelt(pl, Mi, A, no), semA = A.filter(function (a) { return a.tip === 'sembol'; }).map(function (a) { return a.q; }), tur = semA.map(function (q) { return q.t === 'priz3' ? 'priz3' : g(q) === 'anahtar' ? 'isik' : g(q); })[0] || '';
    var H0 = ((pl.cad || {}).hatlar || []).filter(function (h) { return h.linye && h.linye.no === no; })[0], oz = H0 ? H0.linye : null;
    var H = yolla(D.parca).map(function (y) { var r = C.hatEkle(pl, y.pts); if (!r.ok) return null; r.hat.linye = oz ? JSON.parse(JSON.stringify(oz)) : ozellik(no, tur); if (y.d) r.hat.lamba = 1; return r.hat; }).filter(Boolean);
    if (!H.length) return { ok: false, msg: 'Hat oluşturulamadı' };
    C.veri(pl).sonNo = Math.max(C.veri(pl).sonNo || 0, no);
    D.W.forEach(function (w) { if (w.tip === 'pano') panoBagla(pl, H, w.p, w.pano.id || 'ana'); });
    semA.forEach(function (q) { var n = 0; H.forEach(function (h) { [0, h.pts.length - 1].forEach(function (k) { if (dist(h.pts[k], [q.x, q.y]) < 0.005 && !C.baglantiBul(pl, h.id, k) && C.baglanti(pl, h.id, k, { tip: 'sembol', id: q.id, bp: 'c' }).ok) n++; }); if (!n) h.pts.forEach(function (p, k) { if (!n && dist(p, [q.x, q.y]) < 0.005 && !C.baglantiBul(pl, h.id, k) && C.baglanti(pl, h.id, k, { tip: 'sembol', id: q.id, bp: 'c' }).ok) n++; }); }); q.l = no; q.lel = 1; });
    // yeni hattın ucu eski hattın gövdesindeyse T bağlantısı
    A.forEach(function (a) { if (a.tip !== 'hat') return; H.forEach(function (h) { [0, h.pts.length - 1].forEach(function (k) { if (dist(h.pts[k], a.p) > 0.005 || C.dugumBul(pl, h.id, k)) return; var an = pl.cad.hatlar.filter(function (x) { return H.indexOf(x) < 0 && x.linye && x.linye.no === no && C.polyYakin(x.pts, a.p).d < 0.005; })[0]; if (an) C.tBagla(pl, an.id, h.id, k, a.p); }); }); });
    if (!C.linyeOlcu(pl, no).panoBagli) uy.push('L' + no + ' henüz panoya bağlı değil: panodan bu hatta bir hat çizin');
    return { ok: true, no: no, yeni: yeni, birlesti: birlesti || null, sembol: semA.length, pano: pano, hatlar: H.map(function (h) { return h.id; }), uyari: uy.concat(uyarilar(pl, no)) };
  }

  // ------------------------------------------------------------------ tıklayarak linyeleme
  // L: semboller, no: var olan linye ya da null (yeni). Dönüş: { ok, no, yeni, say, ek (anahtar), uyari, msg }
  function tikla(pl, Mi, L, no) {
    var uy = [], bag = L.filter(function (q) { return bagliMi(pl, q) && q.l !== no; }); L = L.filter(function (q) { return bag.indexOf(q) < 0 && linyelenir(q); });
    if (bag.length) uy.push(bag.length + ' sembol elle çizilmiş hatta bağlı, atlandı (önce hattı silin)'); if (!L.length) return { ok: false, msg: uy[0] || 'Linyelenecek sembol seçilmedi' };
    var yeni = !(no > 0);
    if (yeni) { var GR = {}, sira = []; L.forEach(function (q) { var k = sinif(q) === 'cihaz' ? 'c' + pl.semboller.indexOf(q) : sinif(q); if (!GR[k]) { GR[k] = []; sira.push(k); } GR[k].push(q); }); if (sira.length > 1) { var ilkR = null, say9 = 0, ek9 = 0, uy9 = []; sira.forEach(function (k) { var r = tikla(pl, Mi, GR[k], null); if (!r.ok) return; ilkR = ilkR || r; say9 += r.say; ek9 += r.ek; uy9 = uy9.concat(r.uyari || []); }); if (!ilkR) return { ok: false, msg: 'Linyelenecek sembol yok' }; return { ok: true, no: ilkR.no, yeni: true, say: say9, ek: ek9, uyari: uy.concat(['priz, aydınlatma ve cihazlar ayrı linyelere alındı'], uy9) }; } }
    else { var ob = L.filter(function (q) { return q.l !== no && !uyar(pl, q, no); }); if (ob.length) { L = L.filter(function (q) { return ob.indexOf(q) < 0; }); uy.push(uymaz(pl, ob[0], no) + (ob.length > 1 ? ' (' + ob.length + ' sembol atlandı)' : '')); if (!L.length) return { ok: false, msg: uy.join('; ') }; } }
    if (yeni) no = enBuyuk(pl) + 1; var elle = !yeni && manuelMi(pl, no), ilk = L.filter(function (q) { return q.l !== no || (elle && !bagliMi(pl, q)); });
    L.forEach(function (q) { if (!elle) q.l = no; q.lel = 1; }); var ek = elle ? [] : anahtarEsle(pl, Mi, L);
    // lamba, elle çizilmiş linyeye anahtarı üzerinden bağlanır: önce anahtar hatta, sonra düz lamba hattı
    var esi = function (q) { if (!Mi || !Dz() || pl.stil !== 'proje' || !tavanLamba(q)) return null; try { var S = pl.semboller, i = S.indexOf(q), a = Dz().anahtarDagit(pl, Mi).A.filter(function (z) { return z.lam.indexOf(i) >= 0 && z.sem.length; })[0]; return a ? S[a.sem[0]] : null; } catch (e) { return null; } };
    var bagla = function (q) { var a = esi(q); if (!a || (bagliMi(pl, a) && a.l !== no)) return hattaBagla(pl, Mi, q, no); if (!bagliMi(pl, a)) { delete a.l; if (!hattaBagla(pl, Mi, a, no)) return false; ek.push(a); } return cizimUygula(pl, Mi, [[a.x, a.y], [q.x, q.y]], { tol: 0.05, hedef: no }).ok && bagliMi(pl, q); };
    if (elle) ilk.slice().forEach(function (q) { if (bagliMi(pl, q)) return; delete q.l; if (!bagla(q)) { q.l = no; uy.push((Kt().TUR[q.t] || {}).ad + ' hatta bağlanamadı: "Hat çiz" ile bağlayın'); } });
    return { ok: true, no: no, yeni: yeni, say: L.length, ek: ek.length, uyari: uy.concat(uyarilar(pl, no)) };
  }
  // elle çizilmiş linyeye sembol ekleme: en yakın hat noktasından duvar kenarı yolu (motorun serbest güzergâhı), sonra aynı düzeltme
  function hattaBagla(pl, Mi, q, no) {
    var C = Cd(), n = nrm(q), p = n ? [q.x + n[0] * 0.15, q.y + n[1] * 0.15] : [q.x, q.y], A = []; pl.cad.hatlar.forEach(function (h) { if (!h.linye || h.linye.no !== no || h.lamba) return; var L = C.uzunluk(h.pts); for (var s = 0; s <= L + 0.49; s += 0.5) A.push(C.noktaBoy(h.pts, Math.min(s, L)).p); A.push(C.polyYakin(h.pts, p).p); h.pts.forEach(function (z) { var v = z.slice(); v.ks = 0.5; A.push(v); }); });
    // arka arkaya sembol: linyenin hattı duvarın öbür yüzünden geçiyorsa duvar dik delinir
    if (n) { var ark = null, uz = [q.x - n[0] * 0.6, q.y - n[1] * 0.6]; pl.cad.hatlar.forEach(function (h) { if (!h.linye || h.linye.no !== no || h.lamba) return; for (var i = 1; i < h.pts.length; i++) { var k = C.segKesis([q.x, q.y], uz, h.pts[i - 1], h.pts[i]); if (k && (!ark || dist(k.p, [q.x, q.y]) < dist(ark, [q.x, q.y]))) ark = k.p; } h.pts.forEach(function (z) { if (C.segYakin([q.x, q.y], uz, z).d < 0.02 && (!ark || dist(z, [q.x, q.y]) < dist(ark, [q.x, q.y]))) ark = z; }); });
      if (ark && dist(ark, [q.x, q.y]) > 0.02) { var ra = cizimUygula(pl, Mi, [ark, [q.x, q.y]], { tol: 0.12, hedef: no, basHat: no }); if (ra.ok && bagliMi(pl, q)) return true; } }
    var yol = function (b) { if (!Mi) return [b, [q.x, q.y]]; try {   // aynı güzergâh motoru: başlangıç hat üzerindeki nokta, hedef yalnız bu sembol
        var sp = { id: '_lin', stil: pl.stil, profil: pl.profil, H: pl.H, pano: { x: r3(b[0]), y: r3(b[1]) }, semboller: [{ t: q.t, x: q.x, y: q.y, r: q.r, l: 1 }] }, l = Kt().linyeler(sp, {}, Mi)[0], P = parcalar(l).map(function (s) { return { a: s.a, b: s.b }; }); if (!P.length) return [b, [q.x, q.y]];
        var Y = yolla(P); if (Y.length !== 1) return null; var y = Y[0].pts; return dist(y[0], b) > dist(y[y.length - 1], b) ? y.slice().reverse() : y; } catch (e) { return null; } };
    var uzakP = A.filter(function (a) { return !pl.pano || dist(a, [pl.pano.x, pl.pano.y]) > 0.6; }); if (uzakP.length) A = uzakP;   // pano ağzından dal çıkmaz
    A = A.sort(function (a, b) { return dist(a, p) - (a.ks || 0) - dist(b, p) + (b.ks || 0); }).filter(function (a, i, X) { return !X.slice(0, i).some(function (z) { return dist(z, a) < 0.4; }); }).slice(0, 6);
    var en = null; A.forEach(function (b) { var y = yol(b); if (!y) return; var L = C.uzunluk(y) + 0.15 * y.length; if (!en || L < en.L) en = { L: L, b: b, y: y }; }); if (!en) return false;
    var ham = [en.b].concat(sadele(en.y).slice(1, -1), [[q.x, q.y]]), r = cizimUygula(pl, Mi, ham, { tol: 0.12, hedef: no, basHat: no }); return r.ok && bagliMi(pl, q);
  }
  // ------------------------------------------------------------------ tutamaç: seçili parçayı paralel kaydırma
  // aynı doğrultuda uç uca giden parçalar birlikte kayar, dik parçalar uzar / kısalır; sembole bağlı uç yerinde kalır, pano çıkışı pano boyunca kayar
  function parcaTasi(pl, hatId, i, yeni, yalniz) {   // yalniz (v249, kullanıcı kararı): yalnız seçilen hat kayar; aynı doğrultudaki öbür hatlar yerinde kalır, bağ kısa parçayla korunur
    if (yalniz) return parcaYalniz(pl, hatId, i, yeni);
    var C = Cd(), c = C.veri(pl), h0 = C.hatBul(pl, hatId); if (!h0 || !h0.pts[i] || h0.lamba) return { ok: false }; var a = h0.pts[i - 1], b = h0.pts[i], k = Math.abs(a[0] - b[0]) < 0.004 ? 0 : Math.abs(a[1] - b[1]) < 0.004 ? 1 : -1; if (k < 0) return { ok: false, msg: 'Yalnız yatay ve düşey parça kayar' };
    var eski = a[k], lo = Math.min(a[1 - k], b[1 - k]), hi = Math.max(a[1 - k], b[1 - k]), H = h0.linye ? c.hatlar.filter(function (h) { return h.linye && h.linye.no === h0.linye.no; }) : [h0]; yeni = r3(yeni); if (Math.abs(yeni - eski) < 0.0005) return { ok: true, ayni: true };
    for (var dg = true; dg;) { dg = false; H.forEach(function (h) { if (h.lamba) return; for (var j = 1; j < h.pts.length; j++) { var p = h.pts[j - 1], q = h.pts[j]; if (Math.abs(p[k] - eski) > 0.004 || Math.abs(q[k] - eski) > 0.004) continue; var l1 = Math.min(p[1 - k], q[1 - k]), h1 = Math.max(p[1 - k], q[1 - k]); if (l1 <= hi + 0.004 && h1 >= lo - 0.004 && (l1 < lo - 0.0005 || h1 > hi + 0.0005)) { lo = Math.min(lo, l1); hi = Math.max(hi, h1); dg = true; } } }); }
    var ust = function (p) { return Math.abs(p[k] - eski) < 0.004 && p[1 - k] > lo - 0.004 && p[1 - k] < hi + 0.004; }, yap = function (p) { var z = p.slice(); z[k] = yeni; return z; };
    // pano çıkışı: pano boyunca kaydırılabiliyorsa nokta kayar
    var pk = null; c.baglar.forEach(function (g0) { if (g0.hedef.tip !== 'pano') return; var h = H.filter(function (x) { return x.id === g0.hat; })[0]; if (h && ust(h.pts[g0.k])) pk = { b: g0, h: h }; });
    if (pk) { var pn = pk.b.hedef.id === 'ana' ? pl.pano : c.panolar.filter(function (x) { return x.id === pk.b.hedef.id; })[0], G = C.panoGeo(pn), bp = (pn.bp || []).filter(function (x) { return x.id === pk.b.hedef.bp; })[0], e = k ? [0, yeni - eski] : [yeni - eski, 0], du = e[0] * G.t[0] + e[1] * G.t[1], y0 = pl.stil === 'proje' ? panoYari(pl) - 0.02 : C.PANO_W / 2; if (bp && Math.abs(G.t[k]) > 0.9 && Math.abs(+bp.u + du) <= y0) { bp.u = r3(+bp.u + du); pk.tam = 1; } }
    H.forEach(function (h) { var ekle = []; h.pts.forEach(function (p, j) { if (!ust(p)) return; var g0 = C.baglantiBul(pl, h.id, j); if (g0 && !(pk && pk.tam && pk.b === g0)) { [j - 1, j + 1].forEach(function (m) { if (h.pts[m] && ust(h.pts[m])) ekle.push({ s: Math.min(j, m), p: yap(p) }); }); p._sbt = 1; } });
      h.pts = h.pts.map(function (p) { var sb = p._sbt; delete p._sbt; return ust(p) && !sb ? yap(p) : p; }); ekle.sort(function (x, y) { return y.s - x.s; }).forEach(function (z) { h.pts.splice(z.s + 1, 0, z.p); c.baglar.forEach(function (g1) { if (g1.hat === h.id && g1.k > z.s) g1.k++; }); c.dugumler.forEach(function (d1) { d1.dallar.forEach(function (x) { if (x.hat === h.id && x.k > z.s) x.k++; }); }); }); });
    // sembolün kendisinde birleşen dik hatlar: kayan parça ile sembol arasına kısa bağlantı
    c.dugumler.forEach(function (d1) { if (H.some(function (h) { return h.id === d1.ana; }) && ust([d1.x, d1.y])) { var z = yap([d1.x, d1.y]); d1.x = z[0]; d1.y = z[1]; } });
    H.forEach(function (h) { if (h.linye) delete h.linye.oto; }); return { ok: true, eksen: k, eski: eski, yeni: yeni };
  }
  // hat prizlerde parçalara bölünür: seçilen hattın iki ucundan aynı doğrultuda devam eden parçalar da onunla birlikte sayılır, dönen ya da yandan ayrılan kol sayılmaz
  function duzDevam(L, y0) {   // L: [{ id?, pts }], dönüş: [{ y, a, b }] (devam parçaları)
    var var_ = [y0], out = []; [0, 1].forEach(function (s) {
      var P = y0.pts, n = P.length, p = s ? P[n - 1] : P[0], o = s ? P[n - 2] : P[0 + 1]; for (var t = 0; t < 200; t++) {
        var k = Math.abs(p[0] - o[0]) < 0.004 ? 0 : Math.abs(p[1] - o[1]) < 0.004 ? 1 : -1, bul = null; if (k < 0) return; var yn = p[1 - k] > o[1 - k] ? 1 : -1;
        L.some(function (y) { if (var_.indexOf(y) >= 0) return false; var Q = y.pts, m = Q.length; return [[Q[0], Q[1]], [Q[m - 1], Q[m - 2]]].some(function (z) { if (dist(z[0], p) < 0.005 && Math.abs(z[1][k] - p[k]) < 0.004 && (z[1][1 - k] - p[1 - k]) * yn > 0.004) { bul = { y: y, a: z[0], b: z[1] }; return true; } return false; }); });
        if (!bul) return; var_.push(bul.y); out.push(bul); if (bul.y.pts.length > 2) return; o = bul.a; p = bul.b; } }); return out;
  }
  function parcaYalniz(pl, hatId, i, yeni) {
    var C = Cd(), c = C.veri(pl), h0 = C.hatBul(pl, hatId); if (!h0 || !h0.pts[i] || h0.lamba) return { ok: false }; var a = h0.pts[i - 1], b = h0.pts[i], k = Math.abs(a[0] - b[0]) < 0.004 ? 0 : Math.abs(a[1] - b[1]) < 0.004 ? 1 : -1; if (k < 0) return { ok: false, msg: 'Yalnız yatay ve düşey parça kayar' };
    // öbür hatların aynı doğrultudaki parçaları geçici olarak ayrı linye sayılır; kaydırma bitince geri verilir
    var eski = a[k], no = h0.linye && h0.linye.no, DV = duzDevam(c.hatlar.filter(function (h) { return !h.lamba && h.linye && h.linye.no === no; }), h0).map(function (z) { return z.y; }), yan = no == null ? [] : c.hatlar.filter(function (h) { return h !== h0 && DV.indexOf(h) < 0 && !h.lamba && h.linye && h.linye.no === no && h.pts.some(function (p, j) { return j && Math.abs(p[k] - eski) < 0.004 && Math.abs(h.pts[j - 1][k] - eski) < 0.004 && Math.abs(p[1 - k] - h.pts[j - 1][1 - k]) > 0.004; }); }), sak = yan.map(function (h) { return h.linye; });
    var uc = function (h) { return [h.pts[0].slice(), h.pts[h.pts.length - 1].slice()]; }, U0 = uc(h0), UY = yan.map(uc), de = function (h, p) { return C.polyYakin(h.pts, p).d < 0.005; }, D0 = U0.map(function (p) { return yan.filter(function (h) { return de(h, p); }); }), DY = UY.map(function (u) { return u.map(function (p) { return de(h0, p); }); });
    yan.forEach(function (h) { h.linye = Object.assign({}, h.linye, { no: -999 }); }); var r; try { r = parcaTasi(pl, hatId, i, yeni); } finally { yan.forEach(function (h, m) { h.linye = sak[m]; }); } if (!r.ok || r.ayni) return r;
    var basa = function (h, son, p) { var e = son ? h.pts[h.pts.length - 1] : h.pts[0]; if (dist(e, p) < 0.004) return; if (son) h.pts.push(p.slice()); else { h.pts.unshift(p.slice()); c.baglar.forEach(function (g1) { if (g1.hat === h.id && g1.k > 0) g1.k++; }); c.dugumler.forEach(function (d1) { d1.dallar.forEach(function (x) { if (x.hat === h.id && x.k > 0) x.k++; }); }); } if (son) { c.baglar.forEach(function (g1) { if (g1.hat === h.id && g1.k === h.pts.length - 2) g1.k++; }); c.dugumler.forEach(function (d1) { d1.dallar.forEach(function (x) { if (x.hat === h.id && x.k === h.pts.length - 2) x.k++; }); }); } };
    [0, 1].forEach(function (s) { if (D0[s].length && !D0[s].some(function (h) { return de(h, s ? h0.pts[h0.pts.length - 1] : h0.pts[0]); })) basa(h0, s, U0[s]); });
    yan.forEach(function (h, m) { [0, 1].forEach(function (s) { if (!DY[m][s] || de(h0, UY[m][s])) return; var z = UY[m][s].slice(); z[k] = r.yeni; basa(h, s, de(h0, z) ? z : C.polyYakin(h0.pts, z).p.map(r3)); }); });
    return r;
  }
  function koseTasi(pl, hatId, j, p, yalniz) {   // köşe: iki komşu parça birlikte kayar, açı 90° kalır
    var h = Cd().hatBul(pl, hatId), ok = false; if (!h) return { ok: false }; [j, j + 1].forEach(function (i) { h = Cd().hatBul(pl, hatId); if (i < 1 || i >= h.pts.length) return; var k = Math.abs(h.pts[i - 1][0] - h.pts[i][0]) < 0.004 ? 0 : 1, r = parcaTasi(pl, hatId, i, p[k], yalniz); if (r.ok) ok = true; }); return { ok: ok };
  }
  // sürüklerken yakaladığı yerler: duvarın 10 cm dibi ve öbür hatların 5 cm yanı
  function yakala(pl, Mi, k, v, lo, hi, tol, no) {
    var en = null, bak = function (z) { var d1 = Math.abs(z - v); if (d1 <= tol && (!en || d1 < en.d)) en = { d: d1, v: r3(z) }; }, or = function (a, b) { return Math.min(hi, Math.max(a, b)) - Math.max(lo, Math.min(a, b)) > 0.1; };
    (Mi ? Kt().duvarlar(Mi) : []).forEach(function (w) { if (Math.abs(w[k] - w[2 + k]) < 0.01 && or(w[1 - k], w[3 - k])) { [1, -1].forEach(function (sg) { if (!Kt().duvarlar(Mi).some(function (z) { var u = (z[k] - w[k]) * sg; return Math.abs(z[k] - z[2 + k]) < 0.01 && u > 0.01 && u < ARA + 0.05 && or(z[1 - k], z[3 - k]); })) bak(w[k] + sg * ARA); }); } }); cizgiler(pl, Mi, no).forEach(function (s) { if (!s.d && Math.abs(s.a[k] - s.b[k]) < 0.004 && or(s.a[1 - k], s.b[1 - k])) { bak(s.a[k] + SERIT); bak(s.a[k] - SERIT); } }); return en ? en.v : Math.round(v * 100) / 100;
  }
  // sembolü linyesinden çıkarır
  function cikar(pl, L) { var n = 0, at = 0; L.forEach(function (q) { if (bagliMi(pl, q)) { at++; return; } if (typeof q.l === 'number') n++; delete q.l; delete q.lel; }); return { say: n, atlanan: at }; }
  // elle çizilmiş hat silinince: kısa sembol bağlantıları da silinir, hattı kalmayan semboller linyesize döner
  function hatSil(pl, idler) {
    var C = Cd(), c = C.veri(pl), nolar = {}, tum = idler.slice(); idler.forEach(function (id) { var h = C.hatBul(pl, id); if (h && h.linye) nolar[h.linye.no] = 1; });
    var ilgili = {}, isle = function (set) { c.baglar.forEach(function (b) { if (b.hedef.tip === 'sembol' && set.indexOf(b.hat) >= 0) ilgili[b.hedef.id] = 1; }); }; isle(tum);
    var uclar = []; tum.forEach(function (id) { var h = C.hatBul(pl, id); if (h) uclar.push.apply(uclar, h.pts); });
    var r = C.sil(pl, tum), kisa = c.hatlar.filter(function (h) { return h.linye && nolar[h.linye.no] && h.linye.kitap && C.uzunluk(h.pts) <= 0.25 && c.baglar.some(function (b) { return b.hat === h.id && b.hedef.tip === 'sembol'; }) && [h.pts[0], h.pts[h.pts.length - 1]].some(function (p) { return uclar.some(function (u) { return dist(u, p) < 0.005; }) && !c.hatlar.some(function (x) { return x !== h && x.linye && x.linye.no === h.linye.no && C.polyYakin(x.pts, p).d < 0.005; }); }); }).map(function (h) { return h.id; });
    if (kisa.length) { isle(kisa); C.sil(pl, kisa); }
    var n = 0; pl.semboller.forEach(function (q) { if (ilgili[q.id] && !bagliMi(pl, q)) { delete q.l; delete q.lel; n++; } });
    Object.keys(nolar).forEach(function (no) { if (!manuelMi(pl, +no)) pl.semboller.forEach(function (q) { if (q.l === +no) { delete q.l; delete q.lel; n++; } }); }); r.linyesiz = n; return r;
  }
  // imlece en yakın linye (otomatik ya da elle)
  function hatBul(pl, Mi, p, tol) { var C = Cd(), en = null; cizgiler(pl, Mi, null).forEach(function (s) { if (s.no == null) return; var y = C.segYakin(s.a, s.b, p); if (y.d <= tol && (!en || y.d < en.d)) en = { d: y.d, no: s.no }; }); return en ? en.no : null; }

  var api = { halkaKes: halkaKes, bosKis: bosKis, turler: turler, turDegis: turDegis, linyeBirlestir: linyeBirlestir, birlesir: birlesir, linAd: linAd, soluk: soluk, solukTamam: solukTamam, aydGovde: aydGovde, toparla: toparla, solukPriz: solukPriz, otoAday: otoAday, duvarVar: duvarVar, sinif: sinif, linSinif: linSinif, uyar: uyar, uymaz: uymaz, kopukSem: kopukSem, kopukBagla: kopukBagla, onar: onar, karisik: karisik, cihazAyir: cihazAyir, esKaydet: esKaydet, ucKis: ucKis, artikSil: artikSil, aydLinye: aydLinye, aydFazla: aydFazla, aydTopla: aydTopla, sapMi: sapMi, duvarSem: duvarSem, onKes: onKes, panoYari: panoYari, govdeden: govdeden, parcaTasi: parcaTasi, duzDevam: duzDevam, koseTasi: koseTasi, yakala: yakala, hepsiniCevir: hepsiniCevir, parcalar: parcalar, linyesizler: linyesizler, linyelenir: linyelenir, uyarilar: uyarilar, otomatik: otomatik, tikla: tikla, cizimUygula: cizimUygula, duzelt: duzelt, tut: tut, elleCevir: elleCevir, hatSil: hatSil, cikar: cikar, hatBul: hatBul, manuelMi: manuelMi, bagliMi: bagliMi, anahtarEsle: anahtarEsle, sadele: sadele, yolla: yolla };
  if (nd) module.exports = api; else root.TuelsanLinye = api;
})(typeof window !== 'undefined' ? window : this);
