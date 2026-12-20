/* Parsel koordinatı (v187, adım 2): TKGM Parsel Sorgu'dan indirilen GeoJSON / KML dosyasını okur, ITRF96 3° TM'ye çevirir,
   vaziyet planının piksel modeline yerleştirir ve parseli gerçek ölçüsüyle DXF'e yazar. DOM'suz; Node'da da çalışır. Siteden veri ÇEKMEZ.
   Koordinat modeli (vaziyet planıyla aynı): x,y piksel (y aşağı); Z.olcek = metre/piksel; Z.tm = { dilim, E0, N0, olcek } ise
     E = E0 + x·olcek,  N = N0 − y·olcek   (E: Y/Doğu, N: X/Kuzey, ITRF96 3° TM, orta meridyen = dilim, k0 = 1, FE = 500000). */
(function (root) {
  'use strict';
  var A = 6378137, F = 1 / 298.257222101, E2 = F * (2 - F), EE = Math.sqrt(E2), N3 = F / (2 - F);
  var RAD = Math.PI / 180;
  var AK = A / (1 + N3) * (1 + N3 * N3 / 4 + Math.pow(N3, 4) / 64 + Math.pow(N3, 6) / 256);
  var AL = [N3 / 2 - 2 * N3 * N3 / 3 + 5 * Math.pow(N3, 3) / 16 + 41 * Math.pow(N3, 4) / 180, 13 * N3 * N3 / 48 - 3 * Math.pow(N3, 3) / 5 + 557 * Math.pow(N3, 4) / 1440, 61 * Math.pow(N3, 3) / 240 - 103 * Math.pow(N3, 4) / 140, 49561 * Math.pow(N3, 4) / 161280];
  var BE = [N3 / 2 - 2 * N3 * N3 / 3 + 37 * Math.pow(N3, 3) / 96 - Math.pow(N3, 4) / 360, N3 * N3 / 48 + Math.pow(N3, 3) / 15 - 437 * Math.pow(N3, 4) / 1440, 17 * Math.pow(N3, 3) / 480 - 37 * Math.pow(N3, 4) / 840, 4397 * Math.pow(N3, 4) / 161280];
  var atanh = function (x) { return 0.5 * Math.log((1 + x) / (1 - x)); };

  function dilimBul(lon) { var d = Math.round(lon / 3) * 3; return Math.max(27, Math.min(45, d)); }
  // enlem/boylam (derece, GRS80) → [E, N] metre, ITRF96 3° TM
  function ileri(lon, lat, dilim) {
    var phi = lat * RAD, lam = (lon - dilim) * RAD, s = Math.sin(phi);
    var t = Math.sinh(atanh(s) - EE * atanh(EE * s));
    var xi0 = Math.atan2(t, Math.cos(lam)), eta0 = atanh(Math.sin(lam) / Math.sqrt(1 + t * t)), xi = xi0, eta = eta0;
    for (var j = 1; j <= 4; j++) { xi += AL[j - 1] * Math.sin(2 * j * xi0) * Math.cosh(2 * j * eta0); eta += AL[j - 1] * Math.cos(2 * j * xi0) * Math.sinh(2 * j * eta0); }
    return [500000 + AK * eta, AK * xi];
  }
  function geri(E, N, dilim) {
    var xi = N / AK, eta = (E - 500000) / AK, xi0 = xi, eta0 = eta;
    for (var j = 1; j <= 4; j++) { xi0 -= BE[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta); eta0 -= BE[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta); }
    var chi = Math.asin(Math.sin(xi0) / Math.cosh(eta0)), lam = Math.atan2(Math.sinh(eta0), Math.cos(xi0)), phi = chi;
    for (var i = 0; i < 12; i++) phi = Math.asin(Math.tanh(atanh(Math.sin(chi)) + EE * atanh(EE * Math.sin(phi))));
    return [dilim + lam / RAD, phi / RAD];
  }
  function mercatorGeri(x, y) { var R = 6378137; return [x / R / RAD, (2 * Math.atan(Math.exp(y / R)) - Math.PI / 2) / RAD]; }

  // ---- dosya okuma
  function alan(h) { var s = 0; for (var i = 0; i < h.length; i++) { var a = h[i], b = h[(i + 1) % h.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
  function ozAra(o, adlar) { if (!o) return ''; var k, i; for (i = 0; i < adlar.length; i++) for (k in o) if (String(k).toLowerCase() === adlar[i] && o[k] != null && o[k] !== '') return String(o[k]); return ''; }
  // "2,831.00" (TKGM), "2831,5" ya da "2831.5" → sayı
  function sayiOku(t) { t = String(t || '').trim(); if (!t) return 0; if (t.indexOf(',') >= 0 && t.indexOf('.') >= 0) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, ''); else if (t.indexOf(',') >= 0) t = t.replace(',', '.'); return parseFloat(t) || 0; }
  function xmlCoz(s) { return String(s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); }
  function geoJson(j) {
    var F0 = j.type === 'FeatureCollection' ? j.features || [] : j.type === 'Feature' ? [j] : [{ type: 'Feature', geometry: j, properties: {} }], out = [];
    F0.forEach(function (f) {
      var g = f && f.geometry; if (!g) return;
      var polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : g.type === 'GeometryCollection' ? (g.geometries || []).filter(function (x) { return x.type === 'Polygon'; }).map(function (x) { return x.coordinates; }) : [];
      polys.forEach(function (p) { if (p && p[0] && p[0].length >= 3) out.push({ halka: p[0].map(function (q) { return [+q[0], +q[1]]; }), delik: Math.max(0, p.length - 1), oz: f.properties || {} }); });
    });
    return out;
  }
  function kml(s) {
    var out = [], pm = s.match(/<Placemark[\s\S]*?<\/Placemark>/gi) || [];
    pm.forEach(function (blok) {
      var oz = {}, ad = /<name>([\s\S]*?)<\/name>/i.exec(blok); if (ad) oz.name = xmlCoz(ad[1]);
      var re = /<SimpleData[^>]*name="([^"]+)"[^>]*>([\s\S]*?)<\/SimpleData>|<Data[^>]*name="([^"]+)"[^>]*>\s*<value>([\s\S]*?)<\/value>/gi, m;
      while ((m = re.exec(blok))) oz[m[1] || m[3]] = xmlCoz(m[2] != null ? m[2] : m[4]);
      var d = /<description>([\s\S]*?)<\/description>/i.exec(blok);
      if (d) { var t = xmlCoz(d[1]), r2 = /([A-Za-zÇĞİÖŞÜçğıöşü ]{2,20})\s*[:=]\s*([^\s;,|]+)/g, q; while ((q = r2.exec(t))) if (!(q[1].trim() in oz)) oz[q[1].trim()] = q[2]; }
      var pol = blok.match(/<Polygon[\s\S]*?<\/Polygon>/gi) || [];
      pol.forEach(function (p) {
        var ob = /<outerBoundaryIs>[\s\S]*?<coordinates>([\s\S]*?)<\/coordinates>/i.exec(p) || /<coordinates>([\s\S]*?)<\/coordinates>/i.exec(p); if (!ob) return;
        var h = ob[1].trim().split(/\s+/).map(function (c) { var a = c.split(','); return [parseFloat(a[0]), parseFloat(a[1])]; }).filter(function (q) { return isFinite(q[0]) && isFinite(q[1]); });
        if (h.length >= 3) out.push({ halka: h, delik: Math.max(0, (p.match(/<innerBoundaryIs>/gi) || []).length), oz: oz });
      });
    });
    return out;
  }
  // metin → { polys: [{halka, delik, oz}], bicim }
  function oku(metin) {
    var s = String(metin || '').replace(/^﻿/, '').trim(), polys, bicim;
    if (!s) throw new Error('Dosya boş');
    if (s.charAt(0) === '{' || s.charAt(0) === '[') { var j; try { j = JSON.parse(s); } catch (e) { throw new Error('GeoJSON okunamadı: ' + e.message); } if (Array.isArray(j)) j = { type: 'FeatureCollection', features: j }; polys = geoJson(j); bicim = 'GeoJSON'; }
    else if (/<kml|<Placemark/i.test(s)) { polys = kml(s); bicim = 'KML'; }
    else throw new Error('Desteklenen biçim: GeoJSON (.geojson, .json) ya da KML (.kml)');
    polys = polys.map(function (p) { var h = p.halka; if (h.length > 3 && h[0][0] === h[h.length - 1][0] && h[0][1] === h[h.length - 1][1]) h = h.slice(0, -1); return { halka: h, delik: p.delik, oz: p.oz }; }).filter(function (p) { return p.halka.length >= 3; });
    if (!polys.length) throw new Error('Dosyada çokgen (parsel sınırı) bulunamadı');
    return { polys: polys, bicim: bicim };
  }
  // koordinat sistemini tanı: 'cog' (boylam/enlem), 'merkator' (EPSG:3857) ya da 'tm' (metre, ITRF96 3° TM)
  function sistem(polys) {
    var q = polys[0].halka[0], x = Math.abs(q[0]), y = Math.abs(q[1]);
    if (x <= 180 && y <= 90) return 'cog';
    if (x > 1e5 && x < 9e5 && y > 3.5e6 && y < 5e6) return 'tm';
    if (x < 2.1e7 && y < 2.1e7) return 'merkator';
    return null;
  }


  // ---- TKGM Parsel Sorgu servisi (kullanıcı düğmeye basınca; siteden otomatik/toplu çekme yok). fetch dışarıdan verilir (test için).
  var TKGM = 'https://cbsapi.tkgm.gov.tr/megsiswebapi.v3/api/';
  function trAd(t) { return String(t == null ? '' : t).replace(/İ/g, 'i').replace(/I/g, 'i').toLowerCase().replace(/ı/g, 'i').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function hataYap(kod, mesaj) { var e = new Error(mesaj); e.kod = kod; return e; }
  function tkgmIstek(fetchFn, yol) {
    return fetchFn(TKGM + yol).then(function (r) {
      return r.text().then(function (t) {
        if (r.status === 403 || /limit/i.test(t)) throw hataYap('limit', 'TKGM günlük sorgu limiti dolmuş; yarın yeniden deneyin ya da parsel dosyasını (GeoJSON/KML) yükleyin');
        if (r.status === 404) throw hataYap('yok', 'Parsel bulunamadı: il, ilçe, mahalle adı ile ada/parsel numarasını TKGM\'deki yazımla kontrol edin');
        if (!r.ok) throw hataYap('http', 'TKGM servisi hata verdi (' + r.status + ')');
        try { return JSON.parse(t); } catch (e) { throw hataYap('http', 'TKGM servisi beklenmeyen cevap verdi'); }
      });
    }, function () { throw hataYap('ag', 'TKGM servisine ulaşılamadı (bu görünümde dış bağlantı engelli olabilir); parsel dosyasını yükleyin'); });
  }
  function adBul(liste, ad, tur) {   // TKGM listesi (FeatureCollection) içinde ada göre ara: önce tam, sonra içerir; birden çok eşleşme belirsizdir
    var q = trAd(ad), L = (liste.features || []).map(function (f) { return f.properties; });
    if (!q) throw hataYap('eksik', tur + ' adı boş: Proje sekmesinde doldurun');
    var tam = L.filter(function (o) { return trAd(o.text) === q; });
    if (tam.length === 1) return tam[0];
    var ic = L.filter(function (o) { var t = trAd(o.text); return t.indexOf(q) >= 0 || q.indexOf(t) >= 0; });
    if (ic.length === 1) return ic[0];
    var ornek = (tam.length ? tam : ic.length ? ic : L).slice(0, 6).map(function (o) { return o.text; }).join(', ');
    throw hataYap('belirsiz', tur + ' "' + ad + '" ' + (ic.length > 1 || tam.length > 1 ? 'birden çok eşleşti' : 'bulunamadı') + ' — TKGM yazımıyla girin. Örnekler: ' + ornek);
  }
  // il/ilçe/mahalle ad listesi bellekte (ve varsa depoda) saklanır; tekrar sorgu atılmaz
  var ONBELLEK = {};
  function liste(fetchFn, yol, depo) {
    if (ONBELLEK[yol]) return Promise.resolve(ONBELLEK[yol]);
    try { var h = depo && depo.getItem('tkgm:' + yol); if (h) { ONBELLEK[yol] = JSON.parse(h); return Promise.resolve(ONBELLEK[yol]); } } catch (e) { }
    return tkgmIstek(fetchFn, yol).then(function (j) { ONBELLEK[yol] = j; try { if (depo) depo.setItem('tkgm:' + yol, JSON.stringify(j)); } catch (e) { } return j; });
  }
  // ad ile: en çok 4 istek (il, ilçe, mahalle listesi ilk seferde; parsel her seferde)
  function tkgmGetir(fetchFn, a, depo) {
    return liste(fetchFn, 'idariYapi/ilListe', depo).then(function (L) {
      var il = adBul(L, a.il, 'İl');
      return liste(fetchFn, 'idariYapi/ilceListe/' + il.id, depo).then(function (L2) {
        var ilce = adBul(L2, a.ilce, 'İlçe');
        return liste(fetchFn, 'idariYapi/mahalleListe/' + ilce.id, depo).then(function (L3) {
          var m = adBul(L3, a.mahalle, 'Mahalle'), ada = String(a.ada || '').trim(), pa = String(a.parsel || '').trim();
          if (!/^\d+$/.test(ada) || !/^\d+$/.test(pa)) throw hataYap('eksik', 'Ada ve parsel numarası sayı olmalı (ör. 1890 ve 3)');
          return tkgmIstek(fetchFn, 'parsel/' + m.id + '/' + ada + '/' + pa);
        });
      });
    }).then(function (f) {
      var p = geoJson(f).map(function (x) { var h = x.halka; if (h.length > 3 && h[0][0] === h[h.length - 1][0] && h[0][1] === h[h.length - 1][1]) h = h.slice(0, -1); return { halka: h, delik: x.delik, oz: x.oz }; }).filter(function (x) { return x.halka.length >= 3; });
      if (!p.length) throw hataYap('yok', 'TKGM cevabında parsel sınırı yok');
      return { polys: p, bicim: 'TKGM' };
    });
  }

  // ---- vaziyet modeline kur
  // secenek: { dilim: 27..45 | 0/undefined (otomatik), ad, sinirli: kanvas px [W,H] }
  function kur(dosya, secenek) {
    var sec = secenek || {}, W = sec.W || 1000, H = sec.H || 700, polys = dosya.polys, sis = sistem(polys);
    if (!sis) throw new Error('Koordinatlar tanınmadı (boylam/enlem ya da ITRF96 3° TM bekleniyor)');
    var dilim = +sec.dilim || 0, cog = null;
    if (sis === 'cog') cog = polys.map(function (p) { return p.halka; });
    else if (sis === 'merkator') cog = polys.map(function (p) { return p.halka.map(function (q) { return mercatorGeri(q[0], q[1]); }); });
    if (cog) { if (!dilim) { var ol = cog[0].reduce(function (s, q) { return s + q[0]; }, 0) / cog[0].length; dilim = dilimBul(ol); } }
    else if (!dilim) throw new Error('Koordinatlar zaten TM; dilimi (orta meridyen) seçin');
    var tm = cog ? cog.map(function (h) { return h.map(function (q) { return ileri(q[0], q[1], dilim); }); }) : polys.map(function (p) { return p.halka.map(function (q) { return [q[0], q[1]]; }); });
    var tum = [].concat.apply([], tm), x1 = Infinity, x2 = -Infinity, y1 = Infinity, y2 = -Infinity;
    tum.forEach(function (q) { x1 = Math.min(x1, q[0]); x2 = Math.max(x2, q[0]); y1 = Math.min(y1, q[1]); y2 = Math.max(y2, q[1]); });
    var cE = (x1 + x2) / 2, cN = (y1 + y2) / 2, k = Math.max((x2 - x1) / (W * 0.62), (y2 - y1) / (H * 0.62), 0.001);
    var olcek = Math.ceil(k * 1000) / 1000;
    var E0 = Math.round((cE - W / 2 * olcek) * 1000) / 1000, N0 = Math.round((cN + H / 2 * olcek) * 1000) / 1000;
    var px = function (q) { return [Math.round((q[0] - E0) / olcek * 1000) / 1000, Math.round((N0 - q[1]) / olcek * 1000) / 1000]; };
    // asıl parsel: en büyük alanlı değil, dosyadaki ilk çokgen (TKGM tek parsel indirir; ek çokgenler komşu sayılır)
    var oz = polys[0].oz || {};
    var bilgi = {
      bicim: dosya.bicim, sistem: sis, dilim: dilim, parselSayisi: polys.length, delik: polys[0].delik,
      alanTM: Math.round(alan(tm[0]) * 100) / 100,
      ada: ozAra(oz, ['adano', 'ada', 'ada_no', 'adaNo'.toLowerCase()]), parsel: ozAra(oz, ['parselno', 'parsel', 'parsel_no']), tapuAlan: sayiOku(ozAra(oz, ['alan', 'tapualan', 'tapu_alan', 'yuzolcum', 'area'])),
      mahalle: ozAra(oz, ['mahallead', 'mahalle']), ilce: ozAra(oz, ['ilcead', 'ilce']), il: ozAra(oz, ['ilad', 'il']), nitelik: ozAra(oz, ['nitelik']), pafta: ozAra(oz, ['paftaad', 'pafta', 'paftano'])
    };
    return { parsel: tm[0].map(px), komsular: tm.slice(1).map(function (h) { return h.map(px); }), olcek: olcek, tm: { dilim: dilim, E0: E0, N0: N0, olcek: olcek }, bilgi: bilgi, tmKoseler: tm[0] };
  }
  // vaziyet verisine (S.P.agb.vaz) yaz: eski geometri silinir
  function uygula(Z, sonuc) {
    ['bina', 'yollar', 'sokaklar', 'acik', 'kablo'].forEach(function (a) { Z[a] = []; });
    ['direk', 'kofre', 'adaYazi', 'kabloYazi', 'direkYazi'].forEach(function (a) { delete Z[a]; });
    Z.parsel = sonuc.parsel; Z.olcek = sonuc.olcek; Z.tm = sonuc.tm;
    sonuc.komsular.forEach(function (h) { Z.acik.push({ k: 'parsel', p: h.concat([h[0]]) }); });
    return Z;
  }
  // piksel → ITRF96 TM (Z.tm yoksa ya da ölçek sonradan değiştiyse yerel metre, 0,0 sol-üst)
  function donusturucu(Z) {
    var o = Z.olcek || 1, tm = Z.tm && Z.tm.olcek === Z.olcek ? Z.tm : null, E0 = tm ? tm.E0 : 0, N0 = tm ? tm.N0 : 0;
    return { gercek: !!tm, dilim: tm ? tm.dilim : 0, f: function (q) { return [E0 + q[0] * o, N0 - q[1] * o]; } };
  }
  var N2 = function (v, n) { return (Math.round(v * Math.pow(10, n)) / Math.pow(10, n)).toFixed(n).replace('.', ','); };

  // ---- DXF (metre, 1:1; ITRF96 3° TM koordinatları, Y=Doğu X=Kuzey)
  function dxfYaz(Z, bilgi) {
    var Dxf = typeof require === 'function' && typeof module !== 'undefined' ? require('./dxfyaz.js') : root.TuelsanDxf;
    var C = donusturucu(Z), d = Dxf.yeni({ birim: 6, katmanAd: (bilgi && bilgi.katmanAd) || null }), P = (Z.parsel || []).map(C.f), I = bilgi || {};
    d.katman('PARSEL', 7).katman('PARSEL_KOMSU', 8).katman('PARSEL_KOSE', 3).katman('PARSEL_OLCU', 2).katman('PARSEL_YAZI', 7).katman('PARSEL_TABLO', 7)
      .katman('VAZ_BINA', 5).katman('VAZ_YOL', 8).katman('VAZ_SOKAK', 2).katman('AG_KABLO', 1).katman('AG_DIREK', 1).katman('AG_KOFRE', 1).katman('VAZ_CIZGI', 7).katman('KUZEY', 7);
    d.stil('KALIN', 'arialbd.ttf');
    var tum = P.slice(); (Z.acik || []).forEach(function (a) { tum = tum.concat((a.p || []).map(C.f)); });
    (Z.bina || []).forEach(function (b) { tum = tum.concat(b.map(C.f)); }); (Z.yollar || []).forEach(function (b) { tum = tum.concat(b.map(C.f)); });
    var x1 = Infinity, x2 = -Infinity, y1 = Infinity, y2 = -Infinity; tum.forEach(function (q) { x1 = Math.min(x1, q[0]); x2 = Math.max(x2, q[0]); y1 = Math.min(y1, q[1]); y2 = Math.max(y2, q[1]); });
    if (!isFinite(x1)) throw new Error('Çizilecek parsel yok');
    var diag = Math.hypot(x2 - x1, y2 - y1), h = Math.max(0.3, Math.round(diag / 65 * 10) / 10);   // yazı yüksekliği (m)
    // komşu ve diğer çizgiler
    (Z.acik || []).forEach(function (a) { var pts = (a.p || []).map(C.f); if (pts.length > 1) d.lwpoly(a.k === 'parsel' ? 'PARSEL_KOMSU' : 'VAZ_CIZGI', pts, false); });
    (Z.bina || []).forEach(function (b) { if (b.length > 2) d.lwpoly('VAZ_BINA', b.map(C.f), true); });
    (Z.yollar || []).forEach(function (b) { if (b.length > 1) d.lwpoly('VAZ_YOL', b.map(C.f), false); });
    (Z.sokaklar || []).forEach(function (q) { if (q.p1 && q.p2 && q.s) { var a = C.f(q.p1), b = C.f(q.p2); d.metin('VAZ_SOKAK', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, h, q.s, { rot: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, al: 'c', cx: (a[0] + b[0]) / 2 }); } });
    var rota = [Z.direk].concat(Z.kablo || [], [Z.kofre]).filter(Boolean);
    if (rota.length > 1) d.lwpoly('AG_KABLO', rota.map(C.f), false, { gen: h / 6 });
    if (Z.direk) { var q1 = C.f(Z.direk); d.daire('AG_DIREK', q1[0], q1[1], h * 0.6); d.daire('AG_DIREK', q1[0], q1[1], h * 0.25); d.metin('AG_DIREK', q1[0] + h, q1[1] + h, h, I.baglanti || 'Direk / TR', { stil: 'KALIN' }); }
    (Z.direkler || []).forEach(function (q) { var w = C.f(q); d.daire('AG_DIREK', w[0], w[1], h * 0.45); d.daire('AG_DIREK', w[0], w[1], h * 0.2); });
    if (Z.kofre) { var q2 = C.f(Z.kofre); d.dikdortgen('AG_KOFRE', q2[0] - h * 0.6, q2[1] - h * 0.6, h * 1.2, h * 1.2); d.metin('AG_KOFRE', q2[0] + h, q2[1] - h * 1.6, h, 'Kofre', { stil: 'KALIN' }); }
    // asıl parsel
    if (P.length > 2) {
      d.lwpoly('PARSEL', P, true, { gen: h / 8 });
      var cx = 0, cy = 0, A2 = 0; for (var i = 0; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length], c = a[0] * b[1] - b[0] * a[1]; A2 += c; cx += (a[0] + b[0]) * c; cy += (a[1] + b[1]) * c; }
      var alanM = Math.abs(A2) / 2; if (A2) { cx /= 3 * A2; cy /= 3 * A2; } else { cx = P[0][0]; cy = P[0][1]; }
      P.forEach(function (q, i2) {
        var a = P[i2], b = P[(i2 + 1) % P.length], ux = b[0] - a[0], uy = b[1] - a[1], L = Math.hypot(ux, uy);
        d.daire('PARSEL_KOSE', a[0], a[1], h * 0.18); d.metin('PARSEL_KOSE', a[0] + h * 0.35, a[1] + h * 0.35, h, String(i2 + 1), { stil: 'KALIN' });
        if (L > h * 2) { var ang = Math.atan2(uy, ux) * 180 / Math.PI; if (ang > 90 || ang < -90) ang += 180; var nx = -uy / L, ny = ux / L, sg = ((cx - (a[0] + b[0]) / 2) * nx + (cy - (a[1] + b[1]) / 2) * ny) > 0 ? -1 : 1;   // yazı parselin dışına
          d.metin('PARSEL_OLCU', (a[0] + b[0]) / 2 + sg * nx * h * 1.4, (a[1] + b[1]) / 2 + sg * ny * h * 1.4, h * 0.8, N2(L, 2) + ' m', { rot: ang, al: 'c', cx: (a[0] + b[0]) / 2 + sg * nx * h * 1.4 }); }
      });
      d.metin('PARSEL_YAZI', cx, cy + h * 1.2, h * 1.2, (I.ada || '-') + ' ADA  ' + (I.parsel || '-') + ' PARSEL', { al: 'c', cx: cx, stil: 'KALIN' });
      d.metin('PARSEL_YAZI', cx, cy - h * 0.2, h, 'Alan (hesaplanan): ' + N2(alanM, 2) + ' m²' + (I.tapuAlan ? '   Tapu alanı: ' + N2(I.tapuAlan, 2) + ' m²' : ''), { al: 'c', cx: cx });
      // köşe koordinat tablosu (sağda)
      var tx = x2 + h * 4, ty = y2, sat = h * 1.6;
      d.metin('PARSEL_TABLO', tx, ty, h * 1.1, 'Köşe koordinatları' + (C.gercek ? ' (ITRF96, ' + C.dilim + '° dilim)' : ' (yerel, metre)'), { stil: 'KALIN' });
      d.metin('PARSEL_TABLO', tx, ty - sat, h, 'No', {}); d.metin('PARSEL_TABLO', tx + h * 4, ty - sat, h, 'Y (Doğu)', {}); d.metin('PARSEL_TABLO', tx + h * 17, ty - sat, h, 'X (Kuzey)', {});
      P.forEach(function (q, i3) { var yy = ty - sat * (i3 + 2); d.metin('PARSEL_TABLO', tx, yy, h, String(i3 + 1)); d.metin('PARSEL_TABLO', tx + h * 4, yy, h, N2(q[0], 2)); d.metin('PARSEL_TABLO', tx + h * 17, yy, h, N2(q[1], 2)); });
      // malzeme listesi (hat tasarımı varsa), köşe tablosunun altında
      if (I.malzeme && I.malzeme.length) {
        var my = ty - sat * (P.length + 3.5);
        d.metin('PARSEL_TABLO', tx, my, h * 1.1, 'Hat malzeme listesi', { stil: 'KALIN' });
        I.malzeme.forEach(function (r, i4) { var yy = my - sat * (i4 + 1); d.metin('PARSEL_TABLO', tx, yy, h, r[0]); d.metin('PARSEL_TABLO', tx + h * 24, yy, h, r[1] + ' ' + r[2]); });
      }
      // kuzey oku (sol üstte)
      var nx0 = x1 - h * 6, ny0 = y2 - h * 2;
      d.lwpoly('KUZEY', [[nx0, ny0 - h * 3], [nx0, ny0 + h * 3]], false); d.dolu('KUZEY', [[nx0, ny0 + h * 3.6], [nx0 - h * 0.7, ny0 + h * 2], [nx0 + h * 0.7, ny0 + h * 2]]); d.metin('KUZEY', nx0 - h * 0.4, ny0 + h * 4, h * 1.3, 'K', { stil: 'KALIN' });
      d.metin('PARSEL_YAZI', x1, y1 - h * 3, h * 0.9, (I.il ? I.il + ' / ' : '') + (I.ilce ? I.ilce + ' / ' : '') + (I.mahalle || '') + (C.gercek ? '   —   Datum: ITRF96, 3° TM, orta meridyen ' + C.dilim + '°' : '   —   Yerel koordinat'), {});
    }
    return d.uret();
  }

  // ---- saha dosyaları: KML (telefonda Google Earth / harita uygulamaları), GeoJSON ve ITRF96 koordinat listesi (CSV). Gerçek TM koordinatı gerekir.
  function saha(Z, I) {
    var C = donusturucu(Z); if (!C.gercek || !Z.parsel || Z.parsel.length < 3) return null;
    I = I || {};
    var w = function (q) { var m = C.f(q), g = geri(m[0], m[1], C.dilim); return { E: m[0], N: m[1], lon: g[0], lat: g[1] }; };
    var nokta = [], hatNok = [Z.direk].concat(Z.kablo || [], [Z.kofre]).filter(Boolean);
    Z.parsel.forEach(function (q, i) { nokta.push(['K' + (i + 1), 'Parsel köşesi', w(q)]); });
    if (Z.direk) nokta.push([I.baglanti || 'Direk / TR', 'Bağlantı noktası', w(Z.direk)]);
    (Z.kablo || []).forEach(function (q, i) { nokta.push(['H' + (i + 1), 'Hat kırılımı', w(q)]); });
    (Z.direkler || []).forEach(function (q, i) { nokta.push(['D' + (i + 1), 'Ara direk', w(q)]); });
    if (Z.kofre) nokta.push(['Kofre', 'Kofre', w(Z.kofre)]);
    var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }, ko = function (g) { return g.lon.toFixed(8) + ',' + g.lat.toFixed(8) + ',0'; };
    var ad = (I.ada || '-') + ' ada ' + (I.parsel || '-') + ' parsel';
    var k = ['<?xml version="1.0" encoding="UTF-8"?>', '<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>' + esc(ad) + '</name>',
      '<Style id="p"><LineStyle><color>ff0000ff</color><width>2</width></LineStyle><PolyStyle><color>2200ffff</color></PolyStyle></Style><Style id="h"><LineStyle><color>ff0080ff</color><width>3</width></LineStyle></Style>'];
    k.push('<Placemark><name>' + esc(ad) + '</name><styleUrl>#p</styleUrl><Polygon><outerBoundaryIs><LinearRing><coordinates>' + Z.parsel.concat([Z.parsel[0]]).map(function (q) { return ko(w(q)); }).join(' ') + '</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>');
    if (hatNok.length > 1) k.push('<Placemark><name>AG bağlantı hattı</name><styleUrl>#h</styleUrl><LineString><coordinates>' + hatNok.map(function (q) { return ko(w(q)); }).join(' ') + '</coordinates></LineString></Placemark>');
    nokta.forEach(function (n) { k.push('<Placemark><name>' + esc(n[0]) + '</name><description>' + esc(n[1] + ' — Y ' + N2(n[2].E, 2) + ' X ' + N2(n[2].N, 2) + ' (ITRF96, ' + C.dilim + '° dilim)') + '</description><Point><coordinates>' + ko(n[2]) + '</coordinates></Point></Placemark>'); });
    k.push('</Document></kml>');
    var f = [{ type: 'Feature', properties: { ad: ad, tur: 'parsel' }, geometry: { type: 'Polygon', coordinates: [Z.parsel.concat([Z.parsel[0]]).map(function (q) { var g = w(q); return [+g.lon.toFixed(8), +g.lat.toFixed(8)]; })] } }];
    if (hatNok.length > 1) f.push({ type: 'Feature', properties: { ad: 'AG bağlantı hattı', tur: 'hat' }, geometry: { type: 'LineString', coordinates: hatNok.map(function (q) { var g = w(q); return [+g.lon.toFixed(8), +g.lat.toFixed(8)]; }) } });
    nokta.forEach(function (n) { f.push({ type: 'Feature', properties: { ad: n[0], tur: n[1], Y: +n[2].E.toFixed(3), X: +n[2].N.toFixed(3) }, geometry: { type: 'Point', coordinates: [+n[2].lon.toFixed(8), +n[2].lat.toFixed(8)] } }); });
    var csv = '\uFEFFNokta;Tür;Y (Doğu);X (Kuzey);Enlem;Boylam\r\n' + nokta.map(function (n) { return [n[0], n[1], N2(n[2].E, 3), N2(n[2].N, 3), N2(n[2].lat, 8), N2(n[2].lon, 8)].join(';'); }).join('\r\n') + '\r\n';
    return { kml: k.join('\r\n'), geojson: JSON.stringify({ type: 'FeatureCollection', features: f }, null, 1), csv: csv, nokta: nokta.length, dilim: C.dilim };
  }
  var api = { dilimBul: dilimBul, ileri: ileri, geri: geri, oku: oku, sistem: sistem, kur: kur, uygula: uygula, donusturucu: donusturucu, dxfYaz: dxfYaz, saha: saha, alan: alan, sayiOku: sayiOku, tkgmGetir: tkgmGetir, trAd: trAd };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanParsel = api;
})(this);
