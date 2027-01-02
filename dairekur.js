/* Tek tuşla daire tesisatı: oda adına göre priz, cihaz, armatür, anahtar, TV / telefon yerleştirir; panoyu yoksa önerir. Yeni kural koymaz: priz sayısının altı EİTY md. 52 c-viii
   (Kontrol'deki "Oda başına priz sayısı" ile aynı), cihaz ve lamba düzeni MEGEP "Elektrik Tesisat Projeleri" örneklerindeki gibidir (kat.js kitap.* denetimleri). Kullanıcının koyduğu
   sembol silinmez, oynatılmaz; yalnız eksik olan eklenir. DOM'suz; Node'da da çalışır. */
(function (root) {
  'use strict';
  var nd = typeof module !== 'undefined' && module.exports;
  function Kt() { return nd ? require('./kat.js') : root.TuelsanKat; }
  function Dz() { return nd ? require('./tesisat_duzen.js') : root.TuelsanDuzen; }
  function Ld() { return nd ? require('./linyeduzen.js') : root.TuelsanLinyeDuzen; }
  function Oe() { return nd ? require('./odaeksik.js') : root.TuelsanOdaEksik; }
  function Tf() { return nd ? require('./tefris.js') : root.TuelsanTefris; }
  function kucuk(s) { return String(s || '').toLocaleLowerCase('tr'); }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  var CIHAZ = [['firin', 'Fırın', 1], ['bulasik', 'Bulaşık makinesi', 1], ['suisitici', 'Su ısıtıcısı', 1], ['camasir', 'Çamaşır makinesi', 1], ['termosifon', 'Termosifon / şofben', 0], ['kombi', 'Kombi', 0]];
  // mimari çizimde cihazın yeri yazılıysa (F, BM, ÇM …) cihaz oraya konur
  var YAZI = { firin: /^(F|FR|FIRIN)$/, bulasik: /^(BM|B\.M\.?|BULAŞIK( MAK(İNESİ|\.)?)?)$/, camasir: /^(ÇM|Ç\.M\.?|ÇAMAŞIR( MAK(İNESİ|\.)?)?)$/, suisitici: /^(SI|SU ISITICISI)$/, termosifon: /^(ŞB|ŞOFBEN|TERMOSİFON)$/, kombi: /^(KB|KOMBİ)$/ };
  function tur(ad) { ad = kucuk(ad); return /merdiven|asans|şaft|saft|sahanl|baca|kat hol|bina hol|ayd[ıi]nl[ıi]k|galeri bo/.test(ad) ? 'ortak' : /balkon|teras|veranda/.test(ad) ? 'balkon' : /mutfak/.test(ad) ? 'mutfak' : /banyo|duş/.test(ad) ? 'banyo' : /\bwc\b|tuvalet|hela|lavabo/.test(ad) ? 'wc' : /çamaşır/.test(ad) ? 'camasir' : /\bhol\b|hol[üu]|antre|koridor|giri[şs]/.test(ad) ? 'hol' : /salon|oturma|oda|yatak|çocuk|çalışma/.test(ad) ? 'oda' : 'diger'; }

  // gece 2026-12-29: ticarethane (dükkân, ofis). Priz sıklığı ve çıkış güçleri yönetmelik değeri değildir, öneridir; pencerede ve sembolde değiştirilir
  var ISYERI = [['kasa', 'Kasa (yazarkasa) çıkışı', 1], ['tabela', 'Tabela çıkışı', 1], ['suisitici', 'Su ısıtıcısı (mutfak ya da çay ocağı varsa)', 1]], ONERI = { satisM2: 15, ofisM2: 8 };
  function isyeriTur(ad) { ad = kucuk(ad); return /dükk[aâ]n|mağaza|market|satış|showroom|sergi|kuaför|berber|lokanta|restoran|kafe|eczane|vitrin/.test(ad) ? 'satis' : /çay oca|ofis mut/.test(ad) ? 'mutfak' : /depo|arşiv|ardiye|stok|kiler/.test(ad) ? 'depo' : tur(ad) === 'oda' || /ofis|büro|toplantı|yönet|müdür|resepsiyon|sekreter|muhasebe|bekleme|muayene/.test(ad) ? 'ofis' : tur(ad); }
  // armatür sayısı programın kendi aydınlatma hesabıyla (E: TS EN 12464-1 tipik değerleri, armatür listesi, η 0,5); hesap yapılamazsa EİTY md. 52 d-xi: en az 12 W/m²
  function isyeriArm(pl, o, t) {
    var H = nd ? require('./calc.js') : root.TuelsanHesap, etanj = t === 'depo' || t === 'mutfak' || t === 'camasir', ad = etanj ? 'LED etanj 120 cm (36 W)' : t === 'hol' || t === 'diger' ? 'LED downlight (18 W)' : 'LED panel 60x60 (40 W)', ar = H.KURAL.tablo('aydinlatma.armatur').filter(function (q) { return q[0] === ad; })[0];
    var E = t === 'satis' ? H.aydE('mağaza') : t === 'ofis' ? H.aydE('ofis') : t === 'depo' ? H.aydE(o.isim) || H.aydE('depo') : t === 'hol' ? H.aydE('koridor') : t === 'mutfak' ? H.aydE('mutfak') : H.aydE(o.isim); if (!ar) return { n: Math.max(1, Math.ceil(o.A / 9)), t: 'lamba' };
    var r = E ? H.aydinlatma([{ mahal: o.isim, a: String(o.a), b: String(o.b), H: String(pl.H || '2,8'), E: String(E), phi: String(ar[1]), W: String(ar[2]), eta: '0,5' }], null).satirlar[0] : null;
    return { n: r && r.n > 0 ? r.n : Math.max(1, Math.ceil(o.A * 12 / ar[2])), W: ar[2], t: etanj ? 'etanjL' : t === 'hol' || t === 'diger' ? 'lamba' : 'ledpanel', E: E };
  }

  // odanın duvar yüzündeki uygun yerler, duvar duvar: [{ r, n, L: [{ x, y, t }] }]; kapı ve kanadının önü, köşe (25 cm) ve pencere altı (pen: işaretli) ayrılır
  function yuzler(Mi, o, hepsi) {   // hepsi: önü tezgâh, küvet gibi çizgi dolu olan yerler de
    var K = Kt(), D = Dz(), KP = D.kapilar(Mi), pen = (Mi._aciklik || (Mi.an || {}).bosluk || []).filter(function (b) { return b.tip === 'pencere'; }), G = {}, gir = function (x, y) { return D.odaNo(Mi, x, y, 0) === o.i; };
    K.duvarlar(Mi).forEach(function (w) { var L = w[4], ux = (w[2] - w[0]) / L, uy = (w[3] - w[1]) / L; if (Math.min(Math.abs(ux), Math.abs(uy)) > 0.02 || Math.max(w[0], w[2]) < o.x1 - 0.3 || Math.min(w[0], w[2]) > o.x2 + 0.3 || Math.max(w[1], w[3]) < o.y1 - 0.3 || Math.min(w[1], w[3]) > o.y2 + 0.3) return;
      [1, -1].forEach(function (sg) { var n = [Math.round(-uy * sg), Math.round(ux * sg)], ek = n[0] ? 0 : 1; for (var s = 0.05; s < L; s += 0.1) { var x = w[0] + ux * s, y = w[1] + uy * s, t = ek ? x : y; if (!gir(x + n[0] * 0.15, y + n[1] * 0.15) || !gir(x + n[0] * 0.45, y + n[1] * 0.45) || gir(x - n[0] * 0.12, y - n[1] * 0.12)) continue;
        if (!gir(x + n[0] * 0.15 + ux * 0.25, y + n[1] * 0.15 + uy * 0.25) || !gir(x + n[0] * 0.15 - ux * 0.25, y + n[1] * 0.15 - uy * 0.25)) continue;
        if (KP.some(function (d) { var ds = (x - d.x) * d.ux + (y - d.y) * d.uy, dn = (x - d.x) * d.nx + (y - d.y) * d.ny; return Math.abs(dn) < d.t / 2 + 0.3 && Math.abs(ds) < d.w / 2 + 0.3 || d.kanatAlan && d.acilanOda === o.isim && Math.hypot(x - d.kanatAlan.c[0], y - d.kanatAlan.c[1]) < d.kanatAlan.r + 0.1; })) continue;
        if ((Mi._ozel || []).some(function (z) { return z.tip === 'kolon' && x > z.x1 - 0.05 && x < z.x2 + 0.05 && y > z.y1 - 0.05 && y < z.y2 + 0.05; })) continue;   // kolona priz konmaz
        if (!hepsi && Oe().kalabalik(Mi, [x + n[0] * 0.5, y + n[1] * 0.5])) continue;   // önü merdiven, asansör, şaft
        var ya = K.enYakinDuvar(Mi, x + n[0] * 0.13, y + n[1] * 0.13, 0.115); if (ya && Math.abs(ya.nx * n[0] + ya.ny * n[1]) > 0.9) continue;   // gece 2027-01-02: ince duvarda (10 cm) odaya bakan yüz öndeki çizgidir; priz arkadaki yüze, duvarın öbür yanına konuyordu
        var c = Math.round((ek ? y : x) * 100), k = n.join() + ':' + c, g = G[k] = G[k] || { n: n, r: Math.round(Math.atan2(n[1], n[0]) * 180 / Math.PI), L: [] }; g.L.push({ x: r3(ek ? x : c / 100), y: r3(ek ? c / 100 : y), t: t, n: n, r: g.r, pen: pen.some(function (b) { return Math.abs((x - b.x) * Math.cos(b.a) + (y - b.y) * Math.sin(b.a)) < b.w / 2 + 0.1 && Math.hypot(x - b.x, y - b.y) < b.w / 2 + 0.4; }) }); } }); });
    return Object.keys(G).sort().map(function (k) { var g = G[k]; g.L.sort(function (a, b) { return a.t - b.t; }); g.L = g.L.filter(function (p, i) { return !i || p.t - g.L[i - 1].t > 0.01; }); return g; }).filter(function (g) { return g.L.length; });
  }
  // kesintisiz duvar parçaları (aralık 15 cm'yi aşmaz)
  function parcala(Y, penOlur) { var out = []; Y.forEach(function (g) { var cur = null; g.L.forEach(function (p) { if (p.pen && !penOlur) { cur = null; return; } if (!cur || p.t - cur[cur.length - 1].t > 0.15) out.push(cur = []); cur.push(p); }); }); return out.sort(function (a, b) { return b.length - a.length; }); }

  // o: { cihaz: { firin: true … }, isyeri: true (dükkân, ofis), satisM2, ofisM2: bir genel prize düşen alan }. Dönüş: { ek: [{ t, oda }], pano: 'metin' | '', not: [metin] }
  function yerlestir(pl, Mi, o) {
    o = o || {}; var iy = !!o.isyeri, K = Kt(), D = Dz(), S = pl.semboller = pl.semboller || [], ek = [], not = [], ist = o.cihaz || {}; (iy ? ISYERI : CIHAZ).forEach(function (c) { if (ist[c[0]] == null) ist[c[0]] = !!c[2]; });
    var O = Mi ? K.odalar(Mi) : []; if (!O.length) return { hata: 'Planda oda bulunamadı. "Oda sınırı" aracıyla açık yerleri kapatın.' };
    var g = function (q) { return (K.TUR[q.t] || {}).g || ''; }, eski = S.map(function (q) { return [q, q.x, q.y, q.r]; }), pano = '';
    if (!pl.pano) { var sah = { profil: pl.profil, semboller: S.slice() }, en = null;   // önü merdiven gibi çizgi dolu olan yer atlanır: önerici o noktadan uzak tutulup yeniden sorulur
      for (var k = 0; k < 14; k++) { var po = D.panoOner(sah, Mi), a = po.filter(function (q) { return /giriş/.test(q.neden); })[0] || po[0]; if (!a) break; if (!en) en = a; var ra = a.r * Math.PI / 180; if (!Oe().kalabalik(Mi, [a.x + Math.cos(ra) * 0.5, a.y + Math.sin(ra) * 0.5])) { en = a; break; } sah.semboller.push({ t: 'anahtar', x: a.x, y: a.y }); }
      if (!en) return { hata: 'Pano yeri bulunamadı. Önce "Pano" aracıyla panoyu koyun, sonra yeniden deneyin.' }; pl.pano = sigdir(Mi, { x: en.x, y: en.y, r: en.r }); pano = en.hol + ', ' + en.neden; }
    // gece 2026-12-29: adsız, kapısız ve 3 m²'den küçük kapalı boşluk (kalın duvar, baca, kolon arası) mahal değildir: armatür konmaz
    var yab = K.yabanciOdalar(pl, Mi), KP = D.kapilar(Mi), odalar = O.filter(function (x) { if (yab[x.i] || x.A < 1 || tur(x.isim) === 'ortak') return false; return !(/^mahal \d/i.test(x.isim) && x.A < 3 && !KP.some(function (d) { return d.oda.indexOf(x.i) >= 0; })); }), satisAd = null, turu = function (x) { return iy ? x === satisAd ? 'satis' : isyeriTur(x.isim) : tur(x.isim); }, camOda = odalar.some(function (x) { return tur(x.isim) === 'camasir'; }), banyo1 = null, kitchen = null;
    // ticarethanede satış alanı: adı yazmıyorsa dışarı kapısı olan en büyük adsız mahal
    var disKapi = function (x) { return KP.filter(function (d) { return d.oda.indexOf(x.i) >= 0 && d.oda.some(function (i) { return i < 0; }); }); };
    if (iy && !odalar.some(function (x) { return /satis|ofis/.test(turu(x)); })) { satisAd = odalar.filter(function (x) { return /^mahal \d/i.test(x.isim) && x.A > 10 && disKapi(x).length; }).sort(function (a, b) { return b.A - a.A; })[0] || null; if (satisAd) not.push(satisAd.isim + ' (adı yazmıyor) satış alanı sayıldı'); }
    odalar.forEach(function (x) { var t = turu(x); if (t === 'banyo' && (!banyo1 || x.A > banyo1.A)) banyo1 = x; if (t === 'mutfak' && (!kitchen || x.A > kitchen.A)) kitchen = x; });
    var icte = function (x) { return S.filter(function (q) { return D.sortiOda(Mi, q) === x.i; }); }, koy = function (t, p, x) { var q = { t: t, x: r3(p.x), y: r3(p.y), oto: 'daire' }; if (p.r != null) q.r = p.r; S.push(q); ek.push({ t: t, oda: x.isim }); return q; };
    var bos = function (p, ar) { return !S.concat([pl.pano]).some(function (q, i, A) { return Math.hypot(q.x - p.x, q.y - p.y) < (i === A.length - 1 ? 0.8 : q.r === p.r ? ar : 0.3) && (q.r === p.r || i === A.length - 1 || Math.hypot(q.x - p.x, q.y - p.y) < 0.25 && g(q) === 'isik'); }); };
    var kapiUz = function (x, p) { return KP.filter(function (d) { return d.oda.indexOf(x.i) >= 0; }).reduce(function (m, d) { return Math.min(m, Math.hypot(d.x - p.x, d.y - p.y)); }, 99); };
    // önce armatür ve anahtar (anahtarın yeri kapıya bağlıdır), sonra priz ve cihaz boş kalan duvara
    odalar.forEach(function (x) {
      var t = turu(x); if (icte(x).some(function (q) { return g(q) === 'isik' && q.t !== 'aplik'; })) return; if (t === 'banyo' || t === 'wc') return;   // bunları banyoLamba koyar
      if (iy && t !== 'balkon') { var ia = isyeriArm(pl, x, t); K.odaYerlesim(Mi, x, ia.n, 0, ia.n > 2).p.forEach(function (p) { if (Oe().kalabalik(Mi, p)) p = tenha(Mi, x, p) || p; var q = koy(ia.t, { x: p[0], y: p[1] }, x); if (ia.W) q.W = ia.W; }); return; }
      var n = x.A > 20 && t !== 'hol' && t !== 'balkon' ? 2 : 1, Y = Ld().armYer(Mi, x, n); Y.yer.slice(0, n).forEach(function (p) { if (Oe().kalabalik(Mi, p)) p = tenha(Mi, x, p) || p; koy(t === 'balkon' ? 'etanjL' : 'lamba', { x: p[0], y: p[1] }, x); });
    });
    var sB = S.length; D.banyoLamba(pl, Mi).forEach(function (ad) { ek.push({ t: 'etanjL', oda: ad }); }); if (iy) S.slice(sB).forEach(function (q) { if (g(q) === 'isik' && !(+q.W > 0)) q.W = 18; }); D.yonDuzelt(Mi, pl.pano);
    var say0 = S.length, yer0 = eski.map(function (z) { return z[0].buat; }), rk = D.anahtarTamamla(pl, Mi, true); S.slice(say0).forEach(function (q) { ek.push({ t: q.t, oda: (O.filter(function (x) { return x.i === D.sortiOda(Mi, q); })[0] || {}).isim || '' }); });
    eski.forEach(function (z, i) { var q = z[0]; if (q.x === z[1] && q.y === z[2] && q.r === z[3]) return; q.x = z[1]; q.y = z[2]; if (z[3] == null) delete q.r; else q.r = z[3]; if (q.buat && q.buat !== yer0[i]) { pl.buatlar = (pl.buatlar || []).filter(function (b) { return b.id !== q.buat; }); if (yer0[i]) q.buat = yer0[i]; else delete q.buat; not.push('Bir anahtar kapının ters yanında görünüyor; sizin koyduğunuz yerde bırakıldı'); } });
    // gece 2027-01-02: programın koyduğu iki anahtar aynı noktadaysa (köşeye bitişik iki kapı) ikincisi duvar boyunca ya da köşeyi dönen yan duvarda en yakın boş yere geçer
    S.slice(say0).forEach(function (q) { if (q.r == null || g(q) !== 'anahtar' || !S.some(function (w) { return w !== q && g(w) === 'anahtar' && Math.hypot(w.x - q.x, w.y - q.y) < 0.12; })) return;
      var o = D.sortiOda(Mi, q), a = q.r * Math.PI / 180, ad = []; [0.15, -0.15, 0.2, -0.2, 0.3, -0.3, 0.4, -0.4, 0.5, -0.5].forEach(function (u) { ad.push({ x: q.x - Math.sin(a) * u, y: q.y + Math.cos(a) * u, r: q.r }); });
      KP.forEach(function (d) { if (d.oda.indexOf(o) >= 0 && Math.hypot(d.x - q.x, d.y - q.y) < d.w / 2 + 0.5) ad = ad.concat(D.yanDuvar(Mi, d, d.oda[0] === o ? 1 : -1, o)); });
      var y = ad.filter(function (z) { var b = z.r * Math.PI / 180, n = [Math.cos(b), Math.sin(b)], w = K.enYakinDuvar(Mi, z.x + n[0] * 0.03, z.y + n[1] * 0.03, 0.05); return w && w.nx * n[0] + w.ny * n[1] > 0.9 && D.odaNo(Mi, z.x + n[0] * 0.15, z.y + n[1] * 0.15, 1) === o && !KP.some(function (d) { return Math.hypot(d.x - z.x, d.y - z.y) < d.w / 2 + 0.06; }) && !S.concat([pl.pano]).some(function (w2) { return w2 !== q && Math.hypot(w2.x - z.x, w2.y - z.y) < (w2 === pl.pano ? 0.6 : 0.14); }); })[0];
      if (y) { q.x = r3(y.x); q.y = r3(y.y); q.r = y.r; if (q.buat) { (pl.buatlar || []).forEach(function (b) { if (b.id === q.buat) { b.x = q.x; b.y = q.y; b.r = q.r; } }); } } });
    Object.keys(YAZI).forEach(function (c) { if (!ist[c] || S.some(function (q) { return q.t === c && !yab[D.sortiOda(Mi, q)]; })) return; (Mi.yazilar || []).some(function (y) { if (!YAZI[c].test(String(y.s).trim().toLocaleUpperCase('tr'))) return false; var h = y.h || 0.12, q = { t: c, x: y.x + String(y.s).length * h * 0.37, y: y.y + h / 2 }, x = odalar.filter(function (o) { return o.i === D.odaNo(Mi, q.x, q.y, 2); })[0]; if (!x || !K.yasla(Mi, q, 0, 1) || !bos(q, 0.4) || D.sortiOda(Mi, q) !== x.i) return false; koy(c, q, x); return true; }); });
    var TF = Tf().bul(o.ham, Mi);   // v245: tezgâh, evye, ocak, küvet, duş
    if (iy) cikislar();
    odalar.forEach(function (x) {
      var t = turu(x), ic = icte(x), F = TF[x.i] || { tezgah: [], L: [] }, Y = yuzler(Mi, x, F.L.length > 0 || F.tezgah.length > 0), P = parcala(Y, false), hep = [].concat.apply([], parcala(Y, true)), np = ic.filter(function (q) { return /^priz3?$/.test(g(q)); }).length; if (!hep.length) return;
      var varMi = function (c) { return S.some(function (q) { return q.t === c && !yab[D.sortiOda(Mi, q)]; }); };
      if (t === 'satis' || iy && t === 'ofis') { var gm = Math.max(2, Math.min(20, Math.round(x.A / (t === 'satis' ? +o.satisM2 > 0 ? +o.satisM2 : ONERI.satisM2 : +o.ofisM2 > 0 ? +o.ofisM2 : ONERI.ofisM2)))), G2 = []; for (var i2 = np; i2 < gm; i2++) G2.push('priz'); uzak(G2, hep, x, 1.2); return; }
      if (t === 'depo') { if (np < 1) uzak(['priz'], hep, x, 0.6); return; }
      if (t === 'mutfak') {   // tezgâh: en uzun kesintisiz duvar; priz, fırın, bulaşık, su ısıtıcısı, priz sırayla
        var L = [], kisi = x === kitchen; if (np < 2) L.push('priz'); if (kisi) ['bulasik', 'suisitici', 'firin'].forEach(function (c) { if (ist[c] && !varMi(c)) L.push(c); }); if (np < 1) L.push('priz'); if (kisi && ist.kombi && !varMi('kombi')) L.push('kombi'); if (F.tezgah.length) L = tezgahta(L, F, x); dizi(L, P, x); return; }
      if (t === 'banyo') {   // EİTY md. 63: küvet ve duş teknesinin kenarından 60 cm içine priz konmaz
        var once = hep.length; hep = hep.filter(function (p) { return !Tf().korumada(TF, x.i, p); }); if (once && !hep.length) { not.push(x.isim + ': küvet ve duştan 60 cm uzakta boş duvar yok, priz konmadı (EİTY md. 63)'); return; }
        var acik = hep.filter(function (p) { return !F.L.some(function (k) { return k.t !== 'makine' && Tf().uzak(k, p) < 0.3; }); }), mak = F.L.filter(function (k) { return k.t === 'makine'; })[0];
        if (np < 1) { var ka = hep.filter(function (p) { return !p.pen && bos(p, 0.5); }).sort(function (a, b) { return kapiUz(x, a) - kapiUz(x, b) || a.x - b.x || a.y - b.y; })[0]; if (ka) koy('etanj', ka, x); }
        if (x === banyo1) { var B = []; if (ist.camasir && !camOda && !varMi('camasir')) B.push('camasir'); if (ist.termosifon && !varMi('termosifon')) B.push('termosifon'); if (mak && B[0] === 'camasir') { var mp = hep.filter(function (p) { return Tf().uzak(mak, p) < 0.3 && bos(p, 0.4); }).sort(function (a, b) { return orta(mak, a) - orta(mak, b); })[0]; if (mp) koy(B.shift(), mp, x); } uzak(B, acik.length ? acik : hep, x, 0.7); } return; }
      if (t === 'camasir') { if (ist.camasir && !varMi('camasir')) uzak(['camasir'], hep, x, 0.6); if (np < 1) uzak(['etanj'], hep, x, 0.6); return; }
      if (t === 'hol') { if (np < 1 && x.A >= 5) uzak(['priz'], hep, x, 0.6); return; }
      if (t !== 'oda') return; var ger = Math.max(2, Math.min(5, Math.round(x.A / 5))), Z = []; for (var i = np; i < ger; i++) Z.push('priz'); uzak(Z, hep, x, 1.2);
    });
    if (!iy) D.telTvEkle(pl, Mi).forEach(function (ad) { ek.push({ t: / TV$/.test(ad) ? 'tv' : 'tel', oda: ad.replace(/ (TV|telefon)$/, '') }); });
    // ticarethane: tabela, girişin olduğu cephe duvarında kapıya en yakın yer (yoksa dış duvardaki en yakın yer); kasa, satış alanında (yoksa girişe en yakın ofiste) girişi gören, kapıdan en az 1 m
    // uzaktaki en yakın boş duvar; vitrin duvarı en son
    function cikislar() {
      var dk = null; odalar.forEach(function (x) { disKapi(x).forEach(function (d) { var p = (turu(x) === 'satis' ? 10 : 0) + d.w; if (!dk || p > dk.p) dk = { d: d, p: p, x: x }; }); }); var d = dk && dk.d, var1 = function (c) { return S.some(function (q) { return q.t === c && !yab[D.sortiOda(Mi, q)]; }); };
      var kd = function (p) { return d ? Math.hypot(p.x - d.x, p.y - d.y) : 0; }, cephe = function (p) { return d && Math.abs((p.x - d.x) * d.nx + (p.y - d.y) * d.ny) < 0.35 && Math.abs(p.n[0] * d.nx + p.n[1] * d.ny) > 0.9; }, yak = function (L, f) { return L.sort(function (a, b) { return f(a[1]) - f(b[1]) || a[1].x - b[1].x || a[1].y - b[1].y; })[0]; };
      var nok = function (x) { return [].concat.apply([], parcala(yuzler(Mi, x, false), true)).map(function (p) { return [x, p]; }); }, kuru = odalar.filter(function (x) { return !/banyo|wc/.test(turu(x)); }), hep = [].concat.apply([], kuru.map(nok));
      if (ist.tabela && !var1('tabela')) { var T0 = hep.filter(function (z) { return bos(z[1], 0.5); }), t1 = yak(T0.filter(function (z) { return dk && z[0] === dk.x && cephe(z[1]); }), kd) || yak(T0.filter(function (z) { return turu(z[0]) !== 'mutfak' && D.disMi(Mi, z[1].x - z[1].n[0] * 0.5, z[1].y - z[1].n[1] * 0.5); }), kd); if (t1) koy('tabela', t1[1], t1[0]); else not.push('Tabela çıkışı için dış duvarda boş yer bulunamadı'); }
      if (ist.kasa && !var1('kasa')) { var sA = kuru.filter(function (x) { return turu(x) === 'satis'; }), al = sA.length ? sA : kuru.filter(function (x) { return turu(x) === 'ofis'; }); if (!al.length) al = kuru; var K0 = hep.filter(function (z) { return al.indexOf(z[0]) >= 0 && !z[1].pen && kapiUz(z[0], z[1]) >= 1 && bos(z[1], 0.8); }), k1 = yak(K0, function (p) { return kd(p) + (cephe(p) ? 3 : 0); }); if (k1) koy('kasa', k1[1], k1[0]); else not.push('Kasa çıkışı için boş duvar bulunamadı'); }
    }
    // birbirinden ve var olanlardan en uzak yerler: prizler odaya yayılır, kapı arkasına ve pencereye gelmez
    function uzak(L, hep, x, ar) { L.forEach(function (c) { var en = null, var_ = icte(x).filter(function (q) { return /^(priz|priz3|cihaz)$/.test(g(q)); }); hep.forEach(function (p) { if (p.pen && c !== 'priz' || !bos(p, c === 'priz' || c === 'etanj' ? 0.6 : 0.7)) return; var u = var_.length ? Math.min.apply(null, var_.map(function (q) { return Math.hypot(q.x - p.x, q.y - p.y); })) : Math.min(kapiUz(x, p), 3), pu = u - (p.pen ? 0.8 : 0) ; if (var_.length && u < Math.min(ar, 0.7) ) return; if (!en || pu > en.u + 1e-9) en = { u: pu, p: p }; }); if (en) koy(c, en.p, x); else not.push(x.isim + ': ' + (K.TUR[c] || {}).ad + ' için boş duvar bulunamadı'); }); }
    // plandan tanınan tezgâhta: fırın ocağın altında, bulaşık makinesi evyenin yanında; su ısıtıcısı ve prizler evyeden uzakta, aralıklı. Yer kalmayan cihaz döner
    function orta(k, p) { return Math.hypot((k.x1 + k.x2) / 2 - p.x, (k.y1 + k.y2) / 2 - p.y); }
    function tezgahta(L, F, x) {
      var T = F.tezgah.filter(function (p) { return !p.pen; }), bulT = function (t) { return F.L.filter(function (k) { return k.t === t; })[0]; }, oc = bulT('ocak'), ev = bulT('evye'), kal = [], sec = function (A, f) { return A.sort(function (a, b) { return f(a) - f(b) || a.x - b.x || a.y - b.y; })[0]; };
      L = L.slice().sort(function (a, b) { var s = { firin: 0, bulasik: 1 }; return (s[a] == null ? 2 : s[a]) - (s[b] == null ? 2 : s[b]); });
      L.forEach(function (c) {
        var A = T.filter(function (p) { return bos(p, 0.4); }), p = null;
        if (c === 'firin' && oc) p = sec(F.tezgah.filter(function (q) { return bos(q, 0.3) && Tf().uzak(oc, q) < 0.35; }), function (q) { return orta(oc, q); });
        else if (c === 'bulasik' && ev) p = sec(F.tezgah.filter(function (q) { return bos(q, 0.3) && Tf().uzak(ev, q) > 0.12 && Tf().uzak(ev, q) < 0.8 && (!oc || Tf().uzak(oc, q) > 0.3); }), function (q) { return Math.abs(Tf().uzak(ev, q) - 0.35); });
        if (!p) { A = A.filter(function (q) { return (!ev || Tf().uzak(ev, q) >= 0.3) && (!oc || Tf().uzak(oc, q) >= 0.3); }); p = sec(A, function (q) { return -Math.min.apply(null, [3].concat(icte(x).filter(function (z) { return /^(priz|priz3|cihaz)$/.test(g(z)); }).map(function (z) { return Math.hypot(z.x - q.x, z.y - q.y); }), ev ? [Tf().uzak(ev, q)] : [])); }); }
        if (p) koy(c, p, x); else kal.push(c); });
      return kal;
    }
    function dizi(L, P, x) { P.forEach(function (d) { if (!L.length) return; var B = d.filter(function (p) { return bos(p, 0.5); }), boy = B.length ? B[B.length - 1].t - B[0].t : 0; if (!B.length) return; var n = Math.min(L.length, Math.floor(boy / 0.55) + 1), ad = n > 1 ? Math.min(0.9, boy / (n - 1)) : 0, t0 = B[0].t + (boy - ad * (n - 1)) / 2;
      for (var i = 0; i < n; i++) { var h = t0 + ad * i, p = B.slice().sort(function (a, b) { return Math.abs(a.t - h) - Math.abs(b.t - h); })[0]; if (Math.abs(p.t - h) > 0.25 || !bos(p, 0.45)) continue; koy(L.shift(), p, x); } }); L.forEach(function (c) { not.push(x.isim + ': ' + (K.TUR[c] || {}).ad + ' için boş duvar bulunamadı'); }); }
    return { ek: ek, pano: pano, tefris: Tf().ozet(TF), not: not.filter(function (v, i, A) { return A.indexOf(v) === i; }) };
  }
  // gece 2026-12-29: önerilen pano köşeye ya da kapıya, gövdesi sığmayacak kadar yakınsa duvar boyunca en az kaydırılır (gövde 60 cm'yi bulur; köşedeki panoda linyelerin bir bölümü
  // gövdenin dışından çıkıyordu). Sığan yer yoksa öneri olduğu gibi kalır
  function sigdir(Mi, p) { var K = Kt(), D = Dz(), a = p.r * Math.PI / 180, n = [Math.cos(a), Math.sin(a)], t = [-n[1], n[0]], o = -1, KP = D.kapilar(Mi); [0, 0.1, -0.1, 0.2, -0.2, 0.3, -0.3].forEach(function (s) { if (o < 0) o = D.odaNo(Mi, p.x + n[0] * 0.15 + t[0] * s, p.y + n[1] * 0.15 + t[1] * s, 0); }); if (o < 0) return p;
    var sigar = function (s0) { for (var s = -0.35; s <= 0.351; s += 0.05) { var x = p.x + t[0] * (s0 + s), y = p.y + t[1] * (s0 + s); if (Math.abs(s) < 0.31 && D.odaNo(Mi, x + n[0] * 0.15, y + n[1] * 0.15, 0) !== o || !K.enYakinDuvar(Mi, x, y, 0.08) || KP.some(function (d) { return Math.abs((x - d.x) * d.ux + (y - d.y) * d.uy) < d.w / 2 + 0.02 && Math.abs((x - d.x) * d.nx + (y - d.y) * d.ny) < d.t / 2 + 0.1; })) return false; } return true; };
    for (var k = 0; k <= 20; k++) { var L = k ? [k * 0.05, -k * 0.05] : [0]; for (var i = 0; i < L.length; i++) if (sigar(L[i])) return { x: r3(p.x + t[0] * L[i]), y: r3(p.y + t[1] * L[i]), r: p.r }; } return p; }
  // odada hedefe en yakın, çizgi kalabalığı olmayan yer
  function tenha(Mi, o, h) { var D = Dz(), en = null; for (var x = o.x1 + 0.4; x <= o.x2 - 0.4; x += 0.1) for (var y = o.y1 + 0.4; y <= o.y2 - 0.4; y += 0.1) { var u = Math.hypot(x - h[0], y - h[1]); if (en && u >= en.u) continue; if ([[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].some(function (d) { return D.odaNo(Mi, x + d[0], y + d[1], 0) !== o.i; }) || Oe().kalabalik(Mi, [x, y])) continue; en = { u: u, p: [r3(x), r3(y)] }; } return en && en.p; }
  // eklenenlerin özeti: "12 priz, 7 armatür, 6 anahtar, 4 cihaz, 5 TV / telefon"
  function ozet(ek) { var K = Kt(), n = {}; ek.forEach(function (e) { var g = (K.TUR[e.t] || {}).g; g = g === 'priz3' ? 'priz' : g; n[g] = (n[g] || 0) + 1; }); return [['priz', 'priz'], ['cihaz', 'cihaz'], ['isik', 'armatür'], ['anahtar', 'anahtar'], ['zayif', 'TV / telefon']].filter(function (z) { return n[z[0]]; }).map(function (z) { return n[z[0]] + ' ' + z[1]; }).join(', '); }
  var api = { yerlestir: yerlestir, CIHAZ: CIHAZ, ISYERI: ISYERI, ONERI: ONERI, isyeriTur: isyeriTur, isyeriArm: isyeriArm, tur: tur, ozet: ozet, yuzler: yuzler };
  if (nd) module.exports = api; else root.TuelsanDaireKur = api;
})(typeof window !== 'undefined' ? window : this);
