/* Ortak DXF yazıcı (v187): DOM'suz, bağımsız. Kolon şeması, paratoner, kompanzasyon, vaziyet planı, AG hat vb. tüm modüller bunu kullanır.
   Biçim: DXF R2013 (AC1027), UTF-8 (Türkçe karakterler olduğu gibi yazılır; \U+ kaçışı gerekmez). AutoCAD 2013 ve sonrası (2027 dahil), BricsCAD, LibreCAD, ezdxf okur.
   yeni({ birim, katmanAd: function (k) → string }): katmanAd verilirse tüm katman adları bu işlevden geçer (ör. e-PYS adları, epys.js).
   Kullanım:
     var d = TuelsanDxf.yeni({ birim: 4 });                  // birim 4 = mm
     d.katman('SEMA_HAT', 7); d.stil('KALIN', 'arialbd.ttf');
     d.cizgi('SEMA_HAT', x1, y1, x2, y2, { lt: 'DASHDOT', ci: 1 });
     d.metin('SEMA_YAZI', x, y, h, 'Şalter', { rot: 0, al: 'c', stil: 'KALIN' });
     d.blok('KOLON_SAYAC', function (b) { b.cizgi('0', 0, 0, 10, 0); });   // AutoCAD bloğu tanımı (ileride kullanıcının blokları buraya)
     d.ekle('KOLON_SAYAC', 'SEMA_SEMBOL', x, y, { olcek: 1, rot: 0 });
     var metin = d.uret();  var bayt = TuelsanDxf.bayt(metin);
   Çizim elemanı listesinden (sema.js biçimi {t:'L'|'R'|'C'|'F'|'T', k: katman}) üretmek için: d.elemanlar(E, katmanRenkleri). */
(function (root) {
  var N = function (x) { x = +x; if (!isFinite(x)) x = 0; return (Math.round(x * 10000) / 10000).toFixed(4); };
  var HEX = function (n) { return n.toString(16).toUpperCase(); };

  function yeni(secenek) {
    var o = secenek || {};
    var birim = o.birim == null ? 4 : o.birim;
    var sonHandle = 0xFF;
    var yeniHandle = function () { return HEX(++sonHandle); };
    var katmanlar = { '0': { renk: 7, lt: 'CONTINUOUS' } };
    var stiller = { STANDARD: 'arial.ttf', KALIN: 'arialbd.ttf' };
    var cizgiTipleri = {
      DASHDOT: { ad: 'DASHDOT', acik: 'Dash dot __ . __ .', desen: [2.0, -0.5, 0.0, -0.5] },
      DASHED: { ad: 'DASHED', acik: 'Dashed __ __ __', desen: [3.0, -1.5] },
      CENTER: { ad: 'CENTER', acik: 'Center ____ _ ____ _', desen: [8.0, -1.5, 1.0, -1.5] }
    };
    var bloklar = {};          // ad → { handle, kayit, varliklar:[] }
    var model = [];            // model uzayı varlıkları (metin olarak)
    var sinir = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
    var ek = function (x, y) { if (x < sinir.x1) sinir.x1 = x; if (x > sinir.x2) sinir.x2 = x; if (y < sinir.y1) sinir.y1 = y; if (y > sinir.y2) sinir.y2 = y; };

    function G(a, k, v) { a.push(String(k)); a.push(String(v)); }

    // hedef: model uzayı (sahip = '17') ya da blok tanımı; varlık yazıcıları ortak
    function yazici(hedef, sahip) {
      var Y = {};
      function bas(tip, katman, s, alt) {
        var a = [];
        G(a, 0, tip); G(a, 5, yeniHandle()); G(a, 330, sahip); G(a, 100, 'AcDbEntity'); G(a, 8, katmanAdi(katman));
        if (s && s.lt && s.lt !== 'CONTINUOUS') { cizgiTipiKaydet(s.lt); G(a, 6, s.lt); }
        if (s && s.ci) G(a, 62, s.ci | 0); else if (s && s.blokRengi) G(a, 62, 0);   // 0 = ByBlock: bloğun yerleştirildiği renge uyar
        if (alt) G(a, 100, alt);
        return a;
      }
      Y.cizgi = function (k, x1, y1, x2, y2, s) {
        var a = bas('LINE', k, s, 'AcDbLine');
        G(a, 10, N(x1)); G(a, 20, N(y1)); G(a, 30, '0.0'); G(a, 11, N(x2)); G(a, 21, N(y2)); G(a, 31, '0.0');
        ek(x1, y1); ek(x2, y2); hedef.push(a.join('\r\n')); return Y;
      };
      Y.lwpoly = function (k, noktalar, kapali, s) {
        if (!noktalar || noktalar.length < 2) return Y;
        var a = bas('LWPOLYLINE', k, s, 'AcDbPolyline');
        G(a, 90, noktalar.length); G(a, 70, kapali ? 1 : 0); if (s && s.gen) G(a, 43, N(s.gen));
        noktalar.forEach(function (q) { G(a, 10, N(q[0])); G(a, 20, N(q[1])); ek(q[0], q[1]); });
        hedef.push(a.join('\r\n')); return Y;
      };
      Y.dikdortgen = function (k, x, y, w, h, s) { return Y.lwpoly(k, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true, s); };
      Y.daire = function (k, x, y, r, s) {
        var a = bas('CIRCLE', k, s, 'AcDbCircle'); G(a, 10, N(x)); G(a, 20, N(y)); G(a, 30, '0.0'); G(a, 40, N(r));
        ek(x - r, y - r); ek(x + r, y + r); hedef.push(a.join('\r\n')); return Y;
      };
      Y.yay = function (k, x, y, r, a1, a2, s) {   // açılar derece, saat yönü tersine
        var a = bas('ARC', k, s, 'AcDbCircle'); G(a, 10, N(x)); G(a, 20, N(y)); G(a, 30, '0.0'); G(a, 40, N(r)); G(a, 100, 'AcDbArc'); G(a, 50, N(a1)); G(a, 51, N(a2));
        ek(x - r, y - r); ek(x + r, y + r); hedef.push(a.join('\r\n')); return Y;
      };
      Y.dolu = function (k, p, s) {   // 3 ya da 4 köşeli SOLID (köşe sırası sema.js ile aynı: 0,1,3,2)
        var q4 = p[3] || p[2], a = bas('SOLID', k, s, 'AcDbTrace');
        [[10, p[0]], [11, p[1]], [12, q4], [13, p[2]]].forEach(function (c) { G(a, c[0], N(c[1][0])); G(a, c[0] + 10, N(c[1][1])); G(a, c[0] + 20, '0.0'); ek(c[1][0], c[1][1]); });
        hedef.push(a.join('\r\n')); return Y;
      };
      // al: 'c' ortalı (cx, y); rot derece; stil: yazı stili adı
      Y.metin = function (k, x, y, h, metin, s) {
        s = s || {};
        var st = s.stil && stiller[s.stil] ? s.stil : 'STANDARD', a = bas('TEXT', k, s, 'AcDbText');
        G(a, 10, N(x)); G(a, 20, N(y)); G(a, 30, '0.0'); G(a, 40, N(h)); G(a, 1, temizMetin(metin)); if (s.rot) G(a, 50, N(s.rot)); G(a, 7, st);
        if (s.al === 'c') { G(a, 72, 1); G(a, 11, N(s.cx == null ? x : s.cx)); G(a, 21, N(y)); G(a, 31, '0.0'); }
        G(a, 100, 'AcDbText');
        ek(x, y); ek(x + h * (String(metin).length * 0.7), y + h);
        hedef.push(a.join('\r\n')); return Y;
      };
      Y.ekle = function (blokAdi, k, x, y, s) {   // blok yerleştirme (INSERT)
        s = s || {};
        if (!bloklar[blokAdi]) throw new Error('DXF: tanımsız blok ' + blokAdi);
        var a = bas('INSERT', k, s, 'AcDbBlockReference');
        G(a, 2, blokAdi); G(a, 10, N(x)); G(a, 20, N(y)); G(a, 30, '0.0');
        if (s.olcek && s.olcek !== 1) { G(a, 41, N(s.olcek)); G(a, 42, N(s.olcek)); G(a, 43, N(s.olcek)); }
        if (s.rot) G(a, 50, N(s.rot));
        ek(x, y); hedef.push(a.join('\r\n')); return Y;
      };
      return Y;
    }

    function esle(k) { k = String(k == null ? '0' : k); return o.katmanAd ? o.katmanAd(k) : k; }
    function katmanAdi(k) { k = esle(k); if (!katmanlar[k]) katmanlar[k] = { renk: 7, lt: 'CONTINUOUS' }; return k.replace(/[<>\/\\":;?*|=`]/g, '_'); }
    function cizgiTipiKaydet(ad) { if (!cizgiTipleri[ad]) cizgiTipleri[ad] = { ad: ad, acik: ad, desen: [2.0, -0.5] }; }
    // DXF metin değerinde satır sonu olamaz; kontrol karakterlerini boşluğa çevir. Türkçe ve diğer Unicode karakterler UTF-8 olarak kalır.
    function temizMetin(s) { return String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F]/g, ' '); }

    var d = {};
    var modelYazici = yazici(model, '17');
    ['cizgi', 'lwpoly', 'dikdortgen', 'daire', 'yay', 'dolu', 'metin', 'ekle'].forEach(function (f) { d[f] = function () { modelYazici[f].apply(null, arguments); return d; }; });

    d.katman = function (ad, renk, lt) { katmanlar[esle(ad)] = { renk: renk == null ? 7 : renk, lt: lt || 'CONTINUOUS' }; if (lt) cizgiTipiKaydet(lt); return d; };
    d.stil = function (ad, yaziTipi) { stiller[String(ad)] = yaziTipi || 'arial.ttf'; return d; };
    d.cizgiTipi = function (ad, acik, desen) { cizgiTipleri[ad] = { ad: ad, acik: acik || ad, desen: desen }; return d; };
    // blok tanımı: fn(b) içinde b.cizgi/daire/metin… çağrılır; katman adı '0' önerilir (yerleştirilen katmana uyar)
    d.blok = function (ad, fn, taban) {
      if (bloklar[ad]) throw new Error('DXF: blok zaten var ' + ad);
      var kayit = yeniHandle(), blok = { ad: ad, kayit: kayit, blokH: yeniHandle(), sonH: yeniHandle(), varliklar: [], taban: taban || [0, 0] };
      bloklar[ad] = blok; fn(yazici(blok.varliklar, kayit)); return d;
    };
    d.blokVarMi = function (ad) { return !!bloklar[ad]; };

    // tek eleman; bk: blok içinde { k: katman, rot } (renk ByBlock)
    function yazEl(Y, E, e0, ix, bk) {
      if (e0.arkParca && !e0.ark) return;
      var e = bk ? Object.assign({}, e0, { k: bk.k }) : e0.dk ? Object.assign({}, e0, { k: e0.dk }) : e0, s = { ci: bk ? 0 : e.ci || 0, lt: e.d ? 'DASHDOT' : null }; if (bk) s.blokRengi = 1;
      if (e.ark) {
        var son = E[ix + e.ark.n - 1] || e, dlt = ((e.ark.a2 - e.ark.a1) % 360 + 360) % 360 * Math.PI / 180, kx = son.x2 - e.x1, ky = son.y2 - e.y1, kr = Math.hypot(kx, ky);
        if (kr > 1e-9 && dlt > 1e-6) { var R0 = kr / (2 * Math.sin(dlt / 2)), hm = R0 * Math.cos(dlt / 2), rt = bk ? bk.rot : 0, ac = function (v) { return ((v - rt) % 360 + 360) % 360; }; Y.yay(e.k, (e.x1 + son.x2) / 2 - ky / kr * hm, (e.y1 + son.y2) / 2 + kx / kr * hm, R0, bk ? ac(e.ark.a1) : e.ark.a1, bk ? ac(e.ark.a2) : e.ark.a2, s); return; }
      }
      if (e.t === 'L' && e.lw) Y.lwpoly(e.k, [[e.x1, e.y1], [e.x2, e.y2]], false, Object.assign({ gen: e.lw }, s));
      else if (e.t === 'L') Y.cizgi(e.k, e.x1, e.y1, e.x2, e.y2, s);
      else if (e.t === 'F') { if (e.p.length > 4) { for (var f = 1; f + 1 < e.p.length; f += 2) Y.dolu(e.k, [e.p[0], e.p[f], e.p[f + 1]].concat(f + 2 < e.p.length ? [e.p[f + 2]] : []), s); } else Y.dolu(e.k, e.p, s); }
      else if (e.t === 'R') e.img || Y.dikdortgen(e.k, e.x, e.y, e.w, e.h, s);
      else if (e.t === 'C') Y.daire(e.k, e.x, e.y, e.r, s);
      else Y.metin(e.k, e.x, e.y, e.h, e.s, { ci: s.ci, blokRengi: s.blokRengi, rot: e.rot, al: e.al, cx: e.cx, stil: (e.b || e.k === 'SEMA_BASLIK' || e.k === 'SEMA_TBASLIK') ? 'KALIN' : 'STANDARD' });
    }
    // v256: aynı görünen semboller tek blok tanımını paylaşır; ölçü ve yön yerleştirmede verilir. Biri eksik kalmış (kırpılmış) sembol eskisi gibi çizgilerle yazılır
    var tanim = {};
    function kutu(L) { var b = [1e9, 1e9, -1e9, -1e9], k = function (x, y) { b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; }; L.forEach(function (e) { if (e.t === 'L') { k(e.x1, e.y1); k(e.x2, e.y2); } else if (e.t === 'F') e.p.forEach(function (p) { k(p[0], p[1]); }); else if (e.t === 'C') { k(e.x - e.r, e.y - e.r); k(e.x + e.r, e.y + e.r); } else if (e.t === 'R') { k(e.x, e.y); k(e.x + e.w, e.y + e.h); } else k(e.x, e.y); }); return b; }
    function blokKoy(L) {
      var et = L[0].bl; if (L.length !== et.n) return false; var b = kutu(L), kt = (b[2] - b[0] + b[3] - b[1]) / et.w, ax = b[0] + et.dx * kt, ay = b[1] + et.dy * kt, sz = et.u * kt; if (!(kt > 0)) return false;
      // içinde yazı ya da dikdörtgen olan sembolün yazısı hep düz okunur: her yön için ayrı tanım
      var rot = L.some(function (e) { return e.t === 'T' || e.t === 'R'; }) ? 0 : et.rot, c = Math.cos(rot * Math.PI / 180), s = Math.sin(rot * Math.PI / 180), T = function (x, y) { x -= ax; y -= ay; return [(x * c + y * s) / sz, (y * c - x * s) / sz]; };
      var Y = L.map(function (e) { var q = { t: e.t }, p; if (e.d) q.d = 1; if (e.lw) q.lw = e.lw / sz; if (e.t === 'L') { p = T(e.x1, e.y1); q.x1 = p[0]; q.y1 = p[1]; p = T(e.x2, e.y2); q.x2 = p[0]; q.y2 = p[1]; if (e.arkParca) q.arkParca = true; if (e.ark) q.ark = e.ark; } else if (e.t === 'F') q.p = e.p.map(function (r) { return T(r[0], r[1]); }); else { p = T(e.x, e.y); q.x = p[0]; q.y = p[1]; if (e.t === 'C') q.r = e.r / sz; else if (e.t === 'R') { q.w = e.w / sz; q.h = e.h / sz; } else { q.h = e.h / sz; q.s = e.s; q.rot = e.rot; q.al = e.al; q.b = e.b; if (e.cx != null) q.cx = T(e.cx, e.y)[0]; } } return q; });
      var yv = function (k, v) { return k === 'ark' ? { n: v.n, a: [v.a1, v.a2].map(function (a) { return Math.round((((a - rot) % 360 + 360) % 360) * 10) % 3600; }) } : typeof v === 'number' ? Math.round(v * 100 + 0.137) / 100 + 0 : v; }, im = JSON.stringify(Y.map(function (q) { return q.t === 'L' && !q.arkParca && (q.x1 - q.x2 > 0.003 || Math.abs(q.x1 - q.x2) <= 0.003 && q.y1 > q.y2) ? Object.assign({}, q, { x1: q.x2, y1: q.y2, x2: q.x1, y2: q.y1 }) : q; }), yv), ana = L[0].dk || L[0].k, anh = et.ad + '|' + im + (o.katmanAd ? '|' + ana : ''), t = tanim[anh];
      if (!t) { var ad = et.ad, no = 1; while (bloklar[ad]) ad = et.ad + '_' + (++no); t = tanim[anh] = { ad: ad, sz: sz }; var icK = o.katmanAd ? ana : '0';
        var Z = Y.map(function (q) { var w = Object.assign({}, q); ['x', 'y', 'x1', 'y1', 'x2', 'y2', 'r', 'w', 'h', 'cx', 'lw'].forEach(function (k) { if (typeof w[k] === 'number') w[k] *= sz; }); if (w.p) w.p = w.p.map(function (r) { return [r[0] * sz, r[1] * sz]; }); return w; });
        d.blok(ad, function (B) { Z.forEach(function (q, i) { yazEl(B, Z, q, i, { k: icK, rot: rot }); }); }); }
      var ol = sz / t.sz; d.ekle(t.ad, ana, ax, ay, { olcek: Math.abs(ol - 1) < 0.002 ? 1 : ol, rot: rot, ci: L[0].ci || 0 }); return true;
    }
    // aynı katman, renk ve kalınlıktaki linye parçaları: yalnız iki parçanın buluştuğu uçlar birleşir, dallanma noktasında çizgi biter
    function zincir(E) {
      var out = {}, G0 = {}; E.forEach(function (e, i) { if (e.t !== 'L' || !e.lw || e.bl || e.ark || e.arkParca || !/^(TP_LINYE|TP_TOPRAK)$/.test(e.k)) return; var k = [e.k, e.dk, e.ci, e.lw, e.d ? 1 : 0].join('|'); (G0[k] = G0[k] || []).push(i); });
      Object.keys(G0).forEach(function (k) {
        var U = {}, an = function (x, y) { return Math.round(x * 200) + ',' + Math.round(y * 200); }, uc = function (i) { var e = E[i]; return [an(e.x1, e.y1), an(e.x2, e.y2)]; }; G0[k].forEach(function (i) { var u = uc(i); if (u[0] === u[1]) return; u.forEach(function (a) { (U[a] = U[a] || []).push(i); }); });
        var bitti = {}, yuru = function (i, a) { var P = [], son = a; for (;;) { var L = U[son]; if (!L || L.length !== 2) break; var j = L[0] === i ? L[1] : L[0]; if (j === i || bitti[j]) break; bitti[j] = 1; var u = uc(j), ters = u[1] === son, e = E[j]; P.push({ i: j, p: ters ? [e.x1, e.y1] : [e.x2, e.y2] }); son = ters ? u[0] : u[1]; i = j; } return { P: P, son: son }; };
        G0[k].forEach(function (i) { if (bitti[i]) return; var u = uc(i), e = E[i]; if (u[0] === u[1]) return; bitti[i] = 1; var s = yuru(i, u[1]), kap = s.son === u[0] && s.P.length > 1, b = kap ? { P: [] } : yuru(i, u[0]); if (!s.P.length && !b.P.length) return;
          var p = b.P.map(function (q) { return q.p; }).reverse().concat([[e.x1, e.y1], [e.x2, e.y2]], s.P.map(function (q) { return q.p; })); if (kap) p.pop(); s.P.concat(b.P).forEach(function (q) { out[q.i] = 1; }); out[i] = { p: p, kapali: kap }; });
      }); return out;
    }
    // sema.js biçimli eleman listesi → DXF (katman renkleri: { KATMAN: ACI })
    d.elemanlar = function (E, renkler) {
      renkler = renkler || {};
      E.forEach(function (e) { var k = e.dk || e.k; if (renkler[k] != null && !katmanlar[esle(k)]) d.katman(k, renkler[k]); else if (e.dk && !katmanlar[esle(e.dk)]) d.katman(e.dk, e.ci || 7); });
      // v256: etiketli semboller AutoCAD bloğu, uç uca eklenen linye parçaları tek çoklu çizgi olarak yazılır
      var ACK = {}, GRP = [], zin = zincir(E); E.forEach(function (e, i) { if (!e.bl) return; var g = ACK[e.bl.id]; if (!g || g.L.length >= e.bl.n) g = ACK[e.bl.id] = { L: [], ok: null }; g.L.push(e); GRP[i] = g; });   // aynı etiket başka paftada yinelenebilir: grup dolunca yenisi başlar
      E.forEach(function (e, ix) {
        if (e.bl) { var g = GRP[ix]; if (g.ok == null) g.ok = blokKoy(g.L); if (g.ok) return; }
        if (zin[ix]) { if (zin[ix] !== 1) d.lwpoly(e.dk || e.k, zin[ix].p, zin[ix].kapali, { gen: e.lw, ci: e.ci || 0, lt: e.d ? 'DASHDOT' : null }); return; }
        yazEl(d, E, e, ix, null);
      });
      return d;
    };

    d.sinir = function () { return sinir.x1 === Infinity ? { x1: 0, y1: 0, x2: 420, y2: 297 } : { x1: sinir.x1, y1: sinir.y1, x2: sinir.x2, y2: sinir.y2 }; };

    d.uret = function () {
      var T = 0x2, tbl = { LAYER: '2', STYLE: '3', APPID: '4', LTYPE: '5', VIEW: '6', UCS: '7', VPORT: '8', BLOCK_RECORD: '9', DIMSTYLE: 'B' };
      // tablo kayıtlarının handle'ları (sınır hesabından sonra, varlık handle'larından büyük olmalı)
      var s = [], b = d.sinir();
      // ---- HEADER
      G(s, 0, 'SECTION'); G(s, 2, 'HEADER');
      G(s, 9, '$ACADVER'); G(s, 1, 'AC1027'); G(s, 9, '$DWGCODEPAGE'); G(s, 3, 'ANSI_1254');
      G(s, 9, '$INSBASE'); G(s, 10, '0.0'); G(s, 20, '0.0'); G(s, 30, '0.0');
      G(s, 9, '$EXTMIN'); G(s, 10, N(b.x1)); G(s, 20, N(b.y1)); G(s, 30, '0.0');
      G(s, 9, '$EXTMAX'); G(s, 10, N(b.x2)); G(s, 20, N(b.y2)); G(s, 30, '0.0');
      G(s, 9, '$LIMMIN'); G(s, 10, '0.0'); G(s, 20, '0.0'); G(s, 9, '$LIMMAX'); G(s, 10, '420.0'); G(s, 20, '297.0');
      G(s, 9, '$LTSCALE'); G(s, 40, '1.0'); G(s, 9, '$MEASUREMENT'); G(s, 70, 1); G(s, 9, '$INSUNITS'); G(s, 70, birim);
      G(s, 9, '$LUNITS'); G(s, 70, 2); G(s, 9, '$LUPREC'); G(s, 70, 4);
      G(s, 9, '$CLAYER'); G(s, 8, '0'); G(s, 9, '$TEXTSTYLE'); G(s, 7, 'STANDARD');
      G(s, 9, '$HANDSEED'); G(s, 5, '@@HS@@');
      G(s, 0, 'ENDSEC');
      // ---- CLASSES (boş)
      G(s, 0, 'SECTION'); G(s, 2, 'CLASSES');
      [['ACDBDICTIONARYWDFLT', 'AcDbDictionaryWithDefault'], ['ACDBPLACEHOLDER', 'AcDbPlaceHolder']].forEach(function (c) { G(s, 0, 'CLASS'); G(s, 1, c[0]); G(s, 2, c[1]); G(s, 3, 'ObjectDBX Classes'); G(s, 90, 0); G(s, 91, 0); G(s, 280, 0); G(s, 281, 0); });
      G(s, 0, 'ENDSEC');
      // ---- TABLES
      G(s, 0, 'SECTION'); G(s, 2, 'TABLES');
      var tablo = function (ad, kayitlar, sayi) { G(s, 0, 'TABLE'); G(s, 2, ad); G(s, 5, tbl[ad]); G(s, 330, 0); G(s, 100, 'AcDbSymbolTable'); G(s, 70, sayi == null ? kayitlar.length : sayi); if (ad === 'DIMSTYLE') G(s, 100, 'AcDbDimStyleTable'); kayitlar.forEach(function (k) { s.push(k); }); G(s, 0, 'ENDTAB'); };
      var kr = function (tip, tablo0, alt, ad, h) { var a = []; G(a, 0, tip); G(a, 5, h || yeniHandle()); G(a, 330, tbl[tablo0]); G(a, 100, 'AcDbSymbolTableRecord'); G(a, 100, alt); G(a, 2, ad); return a; };
      // VPORT
      var vp = kr('VPORT', 'VPORT', 'AcDbViewportTableRecord', '*ACTIVE'); G(vp, 70, 0);
      G(vp, 10, '0.0'); G(vp, 20, '0.0'); G(vp, 11, '1.0'); G(vp, 21, '1.0'); G(vp, 12, N((b.x1 + b.x2) / 2)); G(vp, 22, N((b.y1 + b.y2) / 2)); G(vp, 13, '0.0'); G(vp, 23, '0.0'); G(vp, 14, '10.0'); G(vp, 24, '10.0'); G(vp, 15, '0.0'); G(vp, 25, '0.0');
      G(vp, 16, '0.0'); G(vp, 26, '0.0'); G(vp, 36, '1.0'); G(vp, 17, '0.0'); G(vp, 27, '0.0'); G(vp, 37, '0.0'); G(vp, 40, N(Math.max(b.y2 - b.y1, 50) * 1.1)); G(vp, 41, '1.5'); G(vp, 42, '50.0'); G(vp, 43, '0.0'); G(vp, 44, '0.0'); G(vp, 50, '0.0'); G(vp, 51, '0.0');
      G(vp, 71, 0); G(vp, 72, 1000); G(vp, 73, 1); G(vp, 74, 3); G(vp, 75, 0); G(vp, 76, 0); G(vp, 77, 0); G(vp, 78, 0);
      tablo('VPORT', [vp.join('\r\n')]);
      // LTYPE
      var lt = [];
      [['ByBlock', 'Bloğa göre', []], ['ByLayer', 'Katmana göre', []], ['CONTINUOUS', 'Solid line', []]].forEach(function (q) { var a = kr('LTYPE', 'LTYPE', 'AcDbLinetypeTableRecord', q[0]); G(a, 70, 0); G(a, 3, q[1]); G(a, 72, 65); G(a, 73, 0); G(a, 40, '0.0'); lt.push(a.join('\r\n')); });
      Object.keys(cizgiTipleri).forEach(function (k) {
        var q = cizgiTipleri[k], a = kr('LTYPE', 'LTYPE', 'AcDbLinetypeTableRecord', q.ad), top = q.desen.reduce(function (m, v) { return m + Math.abs(v); }, 0);
        G(a, 70, 0); G(a, 3, q.acik); G(a, 72, 65); G(a, 73, q.desen.length); G(a, 40, N(top));
        q.desen.forEach(function (v) { G(a, 49, N(v)); G(a, 74, 0); });
        lt.push(a.join('\r\n'));
      });
      tablo('LTYPE', lt);
      // LAYER
      var ly = [];
      Object.keys(katmanlar).forEach(function (k) { var q = katmanlar[k], a = kr('LAYER', 'LAYER', 'AcDbLayerTableRecord', katmanAdi(k)); G(a, 70, 0); G(a, 62, q.renk); G(a, 6, q.lt || 'CONTINUOUS'); G(a, 290, 1); G(a, 370, -3); G(a, 390, 'F'); ly.push(a.join('\r\n')); });
      tablo('LAYER', ly);
      // STYLE (TrueType: AutoCAD'in txt.shx yazı tipinde ğ ş ı İ gibi karakterler "?" çıkar)
      var sy = [];
      Object.keys(stiller).forEach(function (k) { var a = kr('STYLE', 'STYLE', 'AcDbTextStyleTableRecord', k); G(a, 70, 0); G(a, 40, '0.0'); G(a, 41, '1.0'); G(a, 50, '0.0'); G(a, 71, 0); G(a, 42, '2.5'); G(a, 3, stiller[k]); G(a, 4, ''); sy.push(a.join('\r\n')); });
      tablo('STYLE', sy);
      tablo('VIEW', []); tablo('UCS', []);
      var ap = kr('APPID', 'APPID', 'AcDbRegAppTableRecord', 'ACAD'); G(ap, 70, 0); tablo('APPID', [ap.join('\r\n')]);
      var ds = []; G(ds, 0, 'DIMSTYLE'); G(ds, 105, yeniHandle()); G(ds, 330, tbl.DIMSTYLE); G(ds, 100, 'AcDbSymbolTableRecord'); G(ds, 100, 'AcDbDimStyleTableRecord'); G(ds, 2, 'STANDARD'); G(ds, 70, 0); G(ds, 40, '1.0'); G(ds, 41, '2.5'); G(ds, 42, '0.625'); G(ds, 43, '3.75'); G(ds, 44, '1.25'); G(ds, 45, '0.0'); G(ds, 46, '0.0'); G(ds, 47, '0.0'); G(ds, 48, '0.0'); G(ds, 49, '2.5'); G(ds, 140, '2.5'); G(ds, 141, '2.5'); G(ds, 142, '0.0'); G(ds, 143, '0.03937007874'); G(ds, 144, '1.0'); G(ds, 145, '0.0'); G(ds, 146, '1.0'); G(ds, 147, '0.625'); G(ds, 148, '0.0'); G(ds, 69, '0'); G(ds, 70, '0'); G(ds, 71, '0'); G(ds, 72, '0'); G(ds, 73, '0'); G(ds, 74, '0'); G(ds, 75, '0'); G(ds, 76, '0'); G(ds, 77, '1'); G(ds, 78, '8'); G(ds, 79, '3'); G(ds, 170, '0'); G(ds, 171, '3'); G(ds, 172, '1'); G(ds, 173, '0'); G(ds, 174, '0'); G(ds, 175, '0'); G(ds, 176, '0'); G(ds, 177, '0'); G(ds, 178, '0'); G(ds, 179, '2'); G(ds, 271, '2'); G(ds, 272, '2'); G(ds, 273, '2'); G(ds, 274, '3'); G(ds, 275, '0'); G(ds, 276, '0'); G(ds, 277, '2'); G(ds, 278, '44'); G(ds, 279, '0'); G(ds, 280, '0'); G(ds, 281, '0'); G(ds, 282, '0'); G(ds, 283, '0'); G(ds, 284, '8'); G(ds, 285, '0'); G(ds, 286, '0'); G(ds, 288, '0'); G(ds, 289, '3'); G(ds, 290, '0'); G(ds, 371, '-2'); G(ds, 372, '-2');
      tablo('DIMSTYLE', [ds.join('\r\n')]);
      // BLOCK_RECORD: *Model_Space (17), *Paper_Space (1B) ve kullanıcı blokları
      var br = [];
      var bk = function (ad, h, yerlesim) { var a = kr('BLOCK_RECORD', 'BLOCK_RECORD', 'AcDbBlockTableRecord', ad, h); G(a, 340, yerlesim); G(a, 70, 0); G(a, 280, 1); G(a, 281, 0); return a.join('\r\n'); };
      br.push(bk('*MODEL_SPACE', '17', '1A')); br.push(bk('*PAPER_SPACE', '1B', '1E'));
      Object.keys(bloklar).forEach(function (k) { br.push(bk(bloklar[k].ad, bloklar[k].kayit, '0')); });
      tablo('BLOCK_RECORD', br);
      G(s, 0, 'ENDSEC');
      // ---- BLOCKS
      G(s, 0, 'SECTION'); G(s, 2, 'BLOCKS');
      var blokYaz = function (ad, kayit, bh, eh, ic, taban) {
        G(s, 0, 'BLOCK'); G(s, 5, bh); G(s, 330, kayit); G(s, 100, 'AcDbEntity'); G(s, 8, '0'); G(s, 100, 'AcDbBlockBegin'); G(s, 2, ad); G(s, 70, 0); G(s, 10, N(taban ? taban[0] : 0)); G(s, 20, N(taban ? taban[1] : 0)); G(s, 30, '0.0'); G(s, 3, ad); G(s, 1, '');
        (ic || []).forEach(function (v) { s.push(v); });
        G(s, 0, 'ENDBLK'); G(s, 5, eh); G(s, 330, kayit); G(s, 100, 'AcDbEntity'); G(s, 8, '0'); G(s, 100, 'AcDbBlockEnd');
      };
      blokYaz('*Model_Space', '17', '18', '19'); blokYaz('*Paper_Space', '1B', '1C', '1D');
      Object.keys(bloklar).forEach(function (k) { var q = bloklar[k]; blokYaz(q.ad, q.kayit, q.blokH, q.sonH, q.varliklar, q.taban); });
      G(s, 0, 'ENDSEC');
      // ---- ENTITIES
      G(s, 0, 'SECTION'); G(s, 2, 'ENTITIES'); model.forEach(function (v) { s.push(v); }); G(s, 0, 'ENDSEC');
      // ---- OBJECTS (kök sözlük + yerleşimler)
      G(s, 0, 'SECTION'); G(s, 2, 'OBJECTS');
      G(s, 0, 'DICTIONARY'); G(s, 5, 'A'); G(s, 330, 0); G(s, 100, 'AcDbDictionary'); G(s, 281, 1); G(s, 3, 'ACAD_GROUP'); G(s, 350, 'C'); G(s, 3, 'ACAD_LAYOUT'); G(s, 350, 'D'); G(s, 3, 'ACAD_PLOTSTYLENAME'); G(s, 350, 'E');
      G(s, 0, 'DICTIONARY'); G(s, 5, 'C'); G(s, 330, 'A'); G(s, 100, 'AcDbDictionary'); G(s, 281, 1);
      G(s, 0, 'DICTIONARY'); G(s, 5, 'D'); G(s, 330, 'A'); G(s, 100, 'AcDbDictionary'); G(s, 281, 1); G(s, 3, 'Model'); G(s, 350, '1A'); G(s, 3, 'Layout1'); G(s, 350, '1E');
      G(s, 0, 'ACDBDICTIONARYWDFLT'); G(s, 5, 'E'); G(s, 330, 'A'); G(s, 100, 'AcDbDictionary'); G(s, 281, 1); G(s, 3, 'Normal'); G(s, 350, 'F'); G(s, 100, 'AcDbDictionaryWithDefault'); G(s, 340, 'F');
      G(s, 0, 'ACDBPLACEHOLDER'); G(s, 5, 'F'); G(s, 330, 'E');
      var yer = function (h, ad, sira, blokKayit, bayrak) {
        G(s, 0, 'LAYOUT'); G(s, 5, h); G(s, 330, 'D'); G(s, 100, 'AcDbPlotSettings'); G(s, 1, ''); G(s, 4, 'A3'); G(s, 6, '');
        G(s, 40, '7.5'); G(s, 41, '20.0'); G(s, 42, '7.5'); G(s, 43, '20.0'); G(s, 44, '420.0'); G(s, 45, '297.0'); G(s, 46, '0.0'); G(s, 47, '0.0'); G(s, 48, '0.0'); G(s, 49, '0.0');
        G(s, 140, '0.0'); G(s, 141, '0.0'); G(s, 142, '1.0'); G(s, 143, '1.0'); G(s, 70, bayrak); G(s, 72, 1); G(s, 73, 0); G(s, 74, 5); G(s, 7, ''); G(s, 75, 16); G(s, 76, 0); G(s, 77, 2); G(s, 78, 300); G(s, 147, '1.0'); G(s, 148, '0.0'); G(s, 149, '0.0');
        G(s, 100, 'AcDbLayout'); G(s, 1, ad); G(s, 70, 1); G(s, 71, sira);
        G(s, 10, '0.0'); G(s, 20, '0.0'); G(s, 11, '420.0'); G(s, 21, '297.0'); G(s, 12, '0.0'); G(s, 22, '0.0'); G(s, 32, '0.0');
        G(s, 14, '1e+20'); G(s, 24, '1e+20'); G(s, 34, '1e+20'); G(s, 15, '-1e+20'); G(s, 25, '-1e+20'); G(s, 35, '-1e+20'); G(s, 146, '0.0');
        G(s, 13, '0.0'); G(s, 23, '0.0'); G(s, 33, '0.0'); G(s, 16, '1.0'); G(s, 26, '0.0'); G(s, 36, '0.0'); G(s, 17, '0.0'); G(s, 27, '1.0'); G(s, 37, '0.0'); G(s, 76, 1); G(s, 330, blokKayit);
      };
      yer('1A', 'Model', 0, '17', 1024); yer('1E', 'Layout1', 1, '1B', 0);
      G(s, 0, 'ENDSEC'); G(s, 0, 'EOF');
      return s.join('\r\n').replace('@@HS@@', HEX(sonHandle + 1)) + '\r\n';
    };
    return d;
  }

  function bayt(metin) {   // UTF-8 bayt dizisi (tarayıcıda ve Node'da)
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(metin);
    return new Uint8Array(Buffer.from(metin, 'utf8'));
  }
  var api = { yeni: yeni, bayt: bayt };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanDxf = api;
})(this);
