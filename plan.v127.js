// AutoCAD plan DXF'inden yükleme tablosu: blokları sayar, dairelere ve linyelere ayırır.
(function (root) {
  'use strict';

  // ---------------------------------------------------------------- DXF okuma (ASCII)
  function metinCoz(buf) {
    var u = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    var bas = new TextDecoder('latin1').decode(u.subarray(0, Math.min(u.length, 60000)));
    var kp = (bas.match(/\$DWGCODEPAGE\s*\r?\n\s*3\s*\r?\n\s*(\S+)/) || [])[1] || '';
    var acad = (bas.match(/\$ACADVER\s*\r?\n\s*1\s*\r?\n\s*(\S+)/) || [])[1] || '';
    var utf = acad >= 'AC1021';                       // 2007 ve sonrası DXF'ler UTF-8
    var t;
    try { t = new TextDecoder(utf ? 'utf-8' : (/1254/.test(kp) ? 'windows-1254' : (/1252/.test(kp) ? 'windows-1252' : 'utf-8')), { fatal: false }).decode(u); }
    catch (e) { t = new TextDecoder('utf-8').decode(u); }
    return t;
  }
  function yaziTemizle(s) {
    return String(s || '')
      .replace(/\\U\+([0-9A-Fa-f]{4})/g, function (m, h) { return String.fromCharCode(parseInt(h, 16)); })
      .replace(/\\[PpNn~]/g, ' ').replace(/\\[A-Za-z][^;\\{}]*;/g, '').replace(/[{}]/g, '')
      .replace(/%%[cC]/g, 'Ø').replace(/%%[dD]/g, '°').replace(/%%[pP]/g, '±').replace(/%%[uUoO]/g, '')
      .replace(/\s+/g, ' ').trim();
  }
  function oku(buf, opt) {
    var t = metinCoz(buf);
    if (/^AutoCAD Binary DXF/.test(t.slice(0, 22))) throw new Error('ikili');
    var sat = t.split(/\r?\n/), n = sat.length - 1, i = 0;
    var cift = function () { var c = parseInt(sat[i], 10), v = sat[i + 1]; i += 2; return [c, v == null ? '' : v.replace(/\s+$/, '')]; };
    var bloklar = {}, ents = [], bolum = null, blok = null, cur = null, sonInsert = null, poly = null;
    function bitir() {
      if (!cur) return;
      var e = cur; cur = null;
      var hedef = blok ? blok.ents : (bolum === 'ENTITIES' ? ents : null);
      if (e.tip === 'ATTRIB') { if (sonInsert) sonInsert.attr[(e.etiket || '').toUpperCase()] = yaziTemizle(e.metin); return; }
      if (e.tip === 'VERTEX') { if (poly) poly.p.push([e.x, e.y]); return; }
      if (e.tip === 'SEQEND') { if (poly && hedef) hedef.push(poly); poly = null; sonInsert = null; return; }
      if (!hedef || e.kagit) return;
      if (e.tip === 'INSERT') { e.attr = {}; hedef.push(e); sonInsert = e; return; }
      if (e.tip === 'POLYLINE') { poly = { tip: 'POLY', katman: e.katman, kapali: !!(e.bayrak & 1), p: [] }; return; }
      if (e.tip === 'LWPOLYLINE') { hedef.push({ tip: 'POLY', katman: e.katman, kapali: !!(e.bayrak & 1), p: e.p }); return; }
      if (e.tip === 'TEXT' || e.tip === 'MTEXT') { hedef.push({ tip: 'YAZI', katman: e.katman, x: e.x, y: e.y, s: yaziTemizle(e.metin), h: e.r || 0 }); return; }
      if (e.tip === 'LINE') { hedef.push({ tip: 'LINE', katman: e.katman, x: e.x, y: e.y, x2: e.x2, y2: e.y2 }); return; }
      if (e.tip === 'ARC' || e.tip === 'CIRCLE') { hedef.push({ tip: 'ARC', katman: e.katman, x: e.x, y: e.y, r: e.r, a1: e.tip === 'CIRCLE' ? 0 : e.rot, a2: e.tip === 'CIRCLE' ? 360 : e.a2 }); return; }
    }
    while (i < n) {
      var cv = cift(), c = cv[0], v = cv[1];
      if (c === 0) {
        bitir();
        var V = v.trim();
        if (V === 'SECTION') { var s2 = cift(); bolum = s2[1].trim(); continue; }
        if (V === 'ENDSEC') { bolum = null; continue; }
        if (V === 'BLOCK') { blok = { ad: '', x: 0, y: 0, ents: [] }; cur = { tip: '_BLOCK' }; continue; }
        if (V === 'ENDBLK') { if (blok && blok.ad) bloklar[blok.ad] = blok; blok = null; continue; }
        if (V === 'EOF') break;
        cur = { tip: V, katman: '0', x: 0, y: 0, sx: 1, sy: 1, rot: 0, metin: '', p: [], bayrak: 0 };
        continue;
      }
      if (!cur) continue;
      if (cur.tip === '_BLOCK') { if (c === 2) blok.ad = v.trim(); else if (c === 10) blok.x = +v; else if (c === 20) blok.y = +v; continue; }
      switch (c) {
        case 8: cur.katman = v.trim(); break;
        case 2: if (cur.tip === 'INSERT') cur.ad = v.trim(); else cur.etiket = v.trim(); break;
        case 1: cur.metin = cur.tip === 'MTEXT' ? cur.metin + v : v; break;
        case 3: if (cur.tip === 'MTEXT') cur.metin += v; break;
        case 10: if (cur.tip === 'LWPOLYLINE') cur.p.push([+v, 0]); else cur.x = +v; break;
        case 20: if (cur.tip === 'LWPOLYLINE') { if (cur.p.length) cur.p[cur.p.length - 1][1] = +v; } else cur.y = +v; break;
        case 11: cur.x2 = +v; break;
        case 21: cur.y2 = +v; break;
        case 40: cur.r = +v || 0; break;
        case 51: cur.a2 = +v || 0; break;
        case 41: cur.sx = +v || 1; break;
        case 42: cur.sy = +v || 1; break;
        case 50: cur.rot = +v || 0; break;
        case 66: break;
        case 67: if (+v === 1) cur.kagit = true; break;
        case 70: cur.bayrak = +v || 0; break;
      }
    }
    bitir();
    // iç içe blokları aç (en çok 4 seviye): model alanındaki her INSERT ve içindeki INSERT'ler, konumları dönüştürülerek
    var semboller = [], yazilar = [], poligonlar = [], cizgiler = [], geo = !!(opt && opt.geometri);
    function ac(liste, tf, derinlik, ustKatman) {
      liste.forEach(function (e) {
        var p = tf(e.x, e.y);
        if (e.tip === 'INSERT') {
          var b = bloklar[e.ad];
          semboller.push({ ad: e.ad, x: p[0], y: p[1], katman: e.katman === '0' && ustKatman ? ustKatman : e.katman, attr: e.attr || {}, derinlik: derinlik });
          if (b && derinlik < 4 && b.ents.length) {
            var r = (e.rot || 0) * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r);
            var tf2 = function (x, y) { var dx = (x - b.x) * e.sx, dy = (y - b.y) * e.sy; return tf(e.x + dx * cs - dy * sn, e.y + dx * sn + dy * cs); };
            ac(b.ents, tf2, derinlik + 1, e.katman);
          }
        } else if (e.tip === 'YAZI') { if (derinlik === 0 && e.s) yazilar.push({ s: e.s, x: p[0], y: p[1], katman: e.katman, derinlik: derinlik, h: e.h }); }
        else if (geo && (e.tip === 'LINE' || e.tip === 'ARC' || e.tip === 'POLY')) {   // mimari çizim: blok içindekiler dönüştürülerek düz çizgilere açılır
          var kt = e.katman === '0' && ustKatman ? ustKatman : e.katman, pts;
          if (e.tip === 'LINE') pts = [p, tf(e.x2 || 0, e.y2 || 0)];
          else if (e.tip === 'ARC') { var a1 = e.a1 || 0, a2 = e.a2 == null ? 360 : e.a2; if (a2 <= a1) a2 += 360; var nA = Math.max(4, Math.min(48, Math.ceil((a2 - a1) / 15))); pts = []; for (var q = 0; q <= nA; q++) { var aa = (a1 + (a2 - a1) * q / nA) * Math.PI / 180; pts.push(tf(e.x + e.r * Math.cos(aa), e.y + e.r * Math.sin(aa))); } }
          else { pts = e.p.map(function (q) { return tf(q[0], q[1]); }); if (e.kapali && pts.length > 2) pts.push(pts[0]); }
          for (var q2 = 1; q2 < pts.length; q2++) cizgiler.push([pts[q2 - 1][0], pts[q2 - 1][1], pts[q2][0], pts[q2][1], kt]);
        }
        else if (e.tip === 'POLY' && e.kapali && e.p.length >= 3 && derinlik === 0) poligonlar.push({ katman: e.katman, p: e.p.map(function (q) { return tf(q[0], q[1]); }) });
      });
    }
    ac(ents, function (x, y) { return [x, y]; }, 0, null);
    // dış kabuk bloklar (planın tamamı bir blok ise) sayımdan çıkarılır: içinde sembol barındıran bloklar "kap" sayılır
    var kap = {};
    Object.keys(bloklar).forEach(function (ad) { var k = bloklar[ad].ents.filter(function (e) { return e.tip === 'INSERT'; }).length; if (k >= 3) kap[ad] = k; });
    return { semboller: semboller, yazilar: yazilar, poligonlar: poligonlar, kap: kap, cizgiler: cizgiler };
  }

  // ---------------------------------------------------------------- blok türleri
  var TURLER = [['', '— sayılmaz —'], ['priz', 'Priz'], ['priz3', 'Trifaze priz'], ['isik', 'Aydınlatma (armatür, avize, aplik)'], ['firin', 'Fırın'], ['ocak', 'Ocak'],
    ['bulasik', 'Bulaşık makinesi'], ['camasir', 'Çamaşır makinesi'], ['kurutma', 'Kurutma makinesi'], ['klima', 'Klima'], ['kombi', 'Kombi'], ['termosifon', 'Termosifon'], ['isitici', 'Elektrikli ısıtıcı']];
  var CIHAZ = { firin: 'Fırın', ocak: 'Ocak', bulasik: 'Bulaşık Makinesi', camasir: 'Çamaşır Makinesi', kurutma: 'Kurutma Makinesi', klima: 'Klima', kombi: 'Kombi', termosifon: 'Termosifon', isitici: 'Elektrikli Isıtıcı' };
  function kucuk(s) { return String(s || '').replace(/İ/g, 'i').replace(/I/g, 'ı').toLocaleLowerCase('tr'); }
  function tahmin(ad, katman) {
    var h0 = String(ad || '') + ' ' + String(katman || ''), a = kucuk(h0) + ' ' + h0.toLowerCase();   // PRIZ hem 'prız' hem 'priz' olarak denenir
    if (/anahtar|komüt|komut|buton|switch|sw\b|zil|telefon|tv|data|anten|dedekt|duman|ihbar|hoparl/.test(a)) return '';
    if (/fırın|firin|oven/.test(a)) return 'firin';
    if (/ocak/.test(a)) return 'ocak';
    if (/bula[şs]/.test(a)) return 'bulasik';
    if (/çama[şs]|camas/.test(a)) return 'camasir';
    if (/kurutma/.test(a)) return 'kurutma';
    if (/klima|split/.test(a)) return 'klima';
    if (/kombi/.test(a)) return 'kombi';
    if (/termosif|şofben|sofben/.test(a)) return 'termosifon';
    if (/ısıtıcı|isitici|radyat/.test(a)) return 'isitici';
    if (/priz|socket|outlet/.test(a)) return /3|tri|üç|uc faz|380|400/.test(a) ? 'priz3' : 'priz';
    if (/armat|lamba|avize|aplik|spot|floresan|fluor|led|ışık|isik|aydınlat|aydinlat|light|lamp|projekt|glop|etanj/.test(a)) return 'isik';
    return null;      // bilinmiyor
  }

  // ---------------------------------------------------------------- geometri
  function icinde(px, py, p) {
    var c = false;
    for (var i = 0, j = p.length - 1; i < p.length; j = i++) {
      var xi = p[i][0], yi = p[i][1], xj = p[j][0], yj = p[j][1];
      if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi + 1e-12) + xi)) c = !c;
    }
    return c;
  }
  function alan(p) { var a = 0; for (var i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]); return Math.abs(a / 2); }

  // ---------------------------------------------------------------- dağıtım
  // ayar: { esle: {blokAdı: tür}, bolge: { mod: 'tek'|'sinir', katman, hedef }, linye: { mod: 'oto'|'yazi', katman, yaricap }, isikW, adlar: [mevcut abone adları] }
  function dagit(plan, ayar) {
    var es = ayar.esle || {};
    var say = plan.semboller.filter(function (s) { return es[s.ad] && !plan.kap[s.ad]; });
    // bölgeler
    var gruplar = [];
    if (ayar.bolge && ayar.bolge.mod === 'sinir') {
      var polys = plan.poligonlar.filter(function (q) { return q.katman === ayar.bolge.katman; }).sort(function (a, b) { return alan(a.p) - alan(b.p); });
      var adlarK = (ayar.adlar || []).map(kucuk);
      polys.forEach(function (q, k) {
        var ici = plan.yazilar.filter(function (y) { return icinde(y.x, y.y, q.p); });
        var ad = (ici.filter(function (y) { return adlarK.indexOf(kucuk(y.s)) >= 0; })[0] || ici.filter(function (y) { return /^[A-Za-zÇĞİÖŞÜçğıöşü]{1,6}\s*-?\s*\d{1,3}$/.test(y.s); })[0] || {}).s;
        gruplar.push({ ad: ad || ('Bölge ' + (k + 1)), poly: q.p, s: [] });
      });
      var disari = { ad: 'Sınır dışında kalan', s: [], dis: true };
      say.forEach(function (s) { var g = null; for (var k = 0; k < gruplar.length; k++) if (icinde(s.x, s.y, gruplar[k].poly)) { g = gruplar[k]; break; } (g || disari).s.push(s); });
      gruplar = gruplar.filter(function (g) { return g.s.length; });
      if (disari.s.length) gruplar.push(disari);
    } else gruplar.push({ ad: (ayar.bolge && ayar.bolge.hedefAd) || 'Plan', s: say });
    // linyeler
    var lyz = ayar.linye && ayar.linye.mod === 'yazi' ? plan.yazilar.filter(function (y) { return y.katman === ayar.linye.katman && /^\s*[Ll]?\s*\d{1,2}\s*$/.test(y.s); }) : null;
    var R = ayar.linye && +ayar.linye.yaricap > 0 ? +ayar.linye.yaricap : Infinity;
    var isikW = +ayar.isikW > 0 ? +ayar.isikW : 100;
    gruplar.forEach(function (g) {
      g.sayim = {}; g.atama = []; g.s.forEach(function (s) { var t = es[s.ad]; g.sayim[t] = (g.sayim[t] || 0) + 1; });
      var hatlar = [];
      if (lyz) {
        var byNo = {}, kayip = 0;
        g.s.forEach(function (s) {
          var ak = Object.keys(s.attr || {}).filter(function (k) { return /LINYE|LNY|HAT|^NO$/.test(k) && /^\s*[Ll]?\s*\d{1,2}\s*$/.test(s.attr[k]); })[0];
          if (ak) { var no0 = parseInt(s.attr[ak].replace(/\D/g, ''), 10); (byNo[no0] = byNo[no0] || []).push(s); return; }
          var en = null, ed = R;
          lyz.forEach(function (y) { if (g.poly && !icinde(y.x, y.y, g.poly)) return; var d = Math.hypot(y.x - s.x, y.y - s.y); if (d < ed) { ed = d; en = y; } });
          if (!en) { kayip++; return; }
          var no = parseInt(en.s.replace(/\D/g, ''), 10);
          (byNo[no] = byNo[no] || []).push(s);
        });
        Object.keys(byNo).map(Number).sort(function (a, b) { return a - b; }).forEach(function (no) {
          var taban = hatlar.length, yeni = linyeYap(byNo[no].map(function (q) { return es[q.ad]; }), isikW, no);
          byNo[no].forEach(function (q) { var t2 = es[q.ad], k2 = -1; yeni.forEach(function (h, m) { if (k2 < 0 && h._tur === t2) k2 = m; }); if (k2 >= 0) g.atama.push({ x: q.x, y: q.y, j: taban + k2 }); });
          hatlar = hatlar.concat(yeni);
        });
        g.numarasiz = kayip;
      } else {
        var t = g.sayim, tur = function (k) { return zincir(g.s.filter(function (q) { return es[q.ad] === k; })); };
        var ata = function (sem, parcalar, yap) {   // sembolleri komşuluk sırasıyla linyelere böler
          var k = 0; parcalar.forEach(function (a) { var j = hatlar.length; hatlar.push(yap(a)); sem.slice(k, k + a).forEach(function (q) { g.atama.push({ x: q.x, y: q.y, j: j }); }); k += a; });
        };
        Object.keys(CIHAZ).forEach(function (k) { var sm = tur(k); ata(sm, sm.map(function () { return 1; }), function () { return hatO(CIHAZ[k], 1, '', k === 'klima' ? 'C' : ''); }); });
        ata(tur('priz'), bol(t.priz || 0, 7), function (a) { return hatO('Priz', a, ''); });
        ata(tur('priz3'), bol(t.priz3 || 0, 4), function (a) { var h = hatO('Priz', a, ''); h.faz = 'RST'; return h; });
        ata(tur('isik'), bol(t.isik || 0, 9), function (a) { return hatO('Aydınlatma', a, a * isikW); });
      }
      g.hatlar = hatlar;
    });
    return gruplar;
  }
  // en yakın komşu zinciri: sol üstten başlayıp hep en yakın sembole geçer (aynı linyeye düşenler yan yana olur)
  function zincir(l) {
    if (l.length < 3) return l.slice();
    var kalan = l.slice(), sira = [], bas = kalan.reduce(function (m, q) { return (q.y - q.x) > (m.y - m.x) ? q : m; }, kalan[0]);
    kalan.splice(kalan.indexOf(bas), 1); sira.push(bas);
    while (kalan.length) {
      var son = sira[sira.length - 1], en = 0, ed = Infinity;
      for (var i = 0; i < kalan.length; i++) { var d = Math.hypot(kalan[i].x - son.x, kalan[i].y - son.y); if (d < ed) { ed = d; en = i; } }
      sira.push(kalan.splice(en, 1)[0]);
    }
    return sira;
  }
  function bol(n, mx) { var r = []; if (!n) return r; var k = Math.ceil(n / mx), b = Math.floor(n / k), ek = n % k; for (var i = 0; i < k; i++) r.push(b + (i < ek ? 1 : 0)); return r; }
  function hatO(ac, adet, guc, egri) { return { aciklama: ac, adet: String(adet), guc: guc === '' || guc == null ? '' : String(guc), sigorta: '', egri: egri || '', mesafe: '', faz: '' }; }
  function linyeYap(turler, isikW, no) {
    var c = {}; turler.forEach(function (t) { c[t] = (c[t] || 0) + 1; });
    var h = [], tr = function (x, t) { x._tur = t; return x; };
    Object.keys(CIHAZ).forEach(function (k) { if (c[k]) h.push(tr(hatO(CIHAZ[k], c[k] > 1 ? c[k] : 1, '', k === 'klima' ? 'C' : ''), k)); });
    if (c.priz3) { var x = hatO('Priz', c.priz3, ''); x.faz = 'RST'; h.push(tr(x, 'priz3')); }
    if (c.priz) h.push(tr(hatO('Priz', c.priz, ''), 'priz'));
    if (c.isik) h.push(tr(hatO('Aydınlatma', c.isik, c.isik * isikW), 'isik'));
    // aynı numaraya hem priz hem ışık bağlıysa ikisi ayrı satır kalır (not düşülür)
    h.forEach(function (q) { q._no = no; });
    return h;
  }

  // Orijinal plan DXF'ine (baytlar değişmeden) ENTITIES bölümünün sonuna yazılar ekler. yazilar: [{x, y, s, h}]
  function yaziEkle(buf, yazilar, katman) {
    var u = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    var t = new TextDecoder('latin1').decode(u);          // 1 bayt = 1 karakter: indisler bayt konumudur
    var acad = (t.slice(0, 60000).match(/\$ACADVER\s*\r?\n\s*1\s*\r?\n\s*(\S+)/) || [])[1] || 'AC1009', r12 = acad <= 'AC1009';
    var m = /\n\s*0\s*\r?\nSECTION\s*\r?\n\s*2\s*\r?\nENTITIES\s*\r?\n/.exec(t); if (!m) throw new Error('ENTITIES bölümü yok');
    var e = /\n\s*0\s*\r?\nENDSEC/g; e.lastIndex = m.index + m[0].length; var em = e.exec(t); if (!em) throw new Error('ENDSEC yok');
    var nl = /\r\n/.test(t.slice(0, 2000)) ? '\r\n' : '\n', ek = [], N = function (x) { return (Math.round(x * 10000) / 10000).toString(); };
    // R13+: her nesneye tutamaç (handle) ve model alanı sahibi; $HANDSEED buna göre ilerletilir
    var hs = /\$HANDSEED\s*\r?\n\s*5\s*\r?\n([0-9A-Fa-f]+)/.exec(t), tut = hs ? parseInt(hs[1], 16) : 0, sahip = '';
    if (!r12) {
      var br = /\n\s*0\s*\r?\nBLOCK_RECORD\s*\r?\n([\s\S]*?)(?=\n\s*0\s*\r?\n)/g, bm;
      while ((bm = br.exec(t))) { if (/\n\s*2\s*\r?\n\*Model_Space/i.test('\n' + bm[1])) { sahip = ((/(?:^|\n)\s*5\s*\r?\n([0-9A-Fa-f]+)/.exec(bm[1]) || [])[1]) || ''; break; } }
    }
    yazilar.forEach(function (y) {
      var g = ['0', 'TEXT'].concat(!r12 && hs ? ['5', (tut++).toString(16).toUpperCase()] : [], !r12 && sahip ? ['330', sahip] : [], r12 ? [] : ['100', 'AcDbEntity'], ['8', katman, '62', '1'], r12 ? [] : ['100', 'AcDbText'], ['10', N(y.x), '20', N(y.y), '30', '0', '40', N(y.h), '1', String(y.s).replace(/[^\x20-\x7e]/g, '?')], r12 ? [] : ['100', 'AcDbText']);
      ek.push(g.join(nl));
    });
    var ekB = new TextEncoder().encode(nl + ek.join(nl)), kes = em.index;   // em.index: ENDSEC'ten önceki satır sonu
    var parca = [];
    if (!r12 && hs) {   // $HANDSEED değerini yeni tutamaçların ötesine taşı
      var hb = hs.index + hs[0].length - hs[1].length;
      parca.push(u.subarray(0, hb), new TextEncoder().encode(tut.toString(16).toUpperCase()), u.subarray(hb + hs[1].length, kes));
    } else parca.push(u.subarray(0, kes));
    parca.push(ekB, u.subarray(kes));
    var top = parca.reduce(function (a2, q) { return a2 + q.length; }, 0), out = new Uint8Array(top), k = 0;
    parca.forEach(function (q) { out.set(q, k); k += q.length; });
    return out;
  }

  var api = { oku: oku, tahmin: tahmin, dagit: dagit, TURLER: TURLER, yaziEkle: yaziEkle };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanPlan = api;
})(this);
