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
  // gece 2027-01-02: yazının ortası (ekleme noktası değil). Dar odanın adı komşu odanın üstünden başlayabilir; hangi odaya ait olduğu ortasından anlaşılır. Genişlik harf sayısından tahmindir
  function yaziOrta(e) {
    var h = e.r || 0, mt = e.tip === 'MTEXT', sat = mt ? String(e.metin || '').split(/\\P/).map(yaziTemizle).filter(Boolean) : [yaziTemizle(e.metin)], w = sat.reduce(function (a, q) { return Math.max(a, q.length); }, 0) * h * 0.65, H = h * (1 + 1.6 * (sat.length - 1)); if (!h || !w) return undefined;
    var a = mt && e.x2 != null && e.y2 != null && (e.x2 || e.y2) ? Math.atan2(e.y2, e.x2) : (e.rot || 0) * Math.PI / 180, x = e.x, y = e.y, kx = 0.5, ky = 0.5;   // kx, ky: ekleme noktasından ortaya, genişlik ve yükseklik katı
    if (mt) { var b = e.h71 >= 1 && e.h71 <= 9 ? e.h71 : 1; kx = [0.5, 0, -0.5][(b - 1) % 3]; ky = [-0.5, 0, 0.5][Math.floor((b - 1) / 3)]; }
    else if ((e.h72 || e.h73) && e.x2 != null && e.y2 != null) { if (e.h72 === 3 || e.h72 === 5) { x = (e.x + e.x2) / 2; y = (e.y + e.y2) / 2; kx = 0; } else { x = e.x2; y = e.y2; kx = e.h72 === 1 || e.h72 === 4 ? 0 : e.h72 === 2 ? -0.5 : 0.5; if (e.h72 === 4) ky = 0; else ky = [0.5, 0.5, 0, -0.5][e.h73 || 0]; } }
    return [x + Math.cos(a) * w * kx - Math.sin(a) * H * ky, y + Math.sin(a) * w * kx + Math.cos(a) * H * ky];
  }
  function yaziTemizle(s) {
    return String(s || '')
      .replace(/\\U\+([0-9A-Fa-f]{4})/g, function (m, h) { return String.fromCharCode(parseInt(h, 16)); })
      .replace(/\\[PpNn~]/g, ' ').replace(/\\[A-Za-z][^;\\{}]*;/g, '').replace(/[{}]/g, '')
      .replace(/%%[cC]/g, 'Ø').replace(/%%[dD]/g, '°').replace(/%%[pP]/g, '±').replace(/%%[uUoO]/g, '')
      .replace(/\s+/g, ' ').trim();
  }
  // ---------------------------------------------------------------- ikili (binary) DXF: grup kodu / değer çiftleri
  // Biçim: 22 baytlık imza, ardından R12'de 1 bayt (255 = ardından 2 bayt), R13+'da 2 bayt grup kodu; değer türü koda göre
  // (AutoCAD DXF başvuru kitabı "Binary DXF Files"; ezdxf lldxf/tagger.py ile aynı tablo).
  var IKILI_IMZA = 'AutoCAD Binary DXF\r\n\x1a\x00';
  function ikiliMi(u) { if (u.length < 22) return false; for (var i = 0; i < 22; i++) if (u[i] !== IKILI_IMZA.charCodeAt(i)) return false; return true; }
  function aralik(c, a) { for (var i = 0; i < a.length; i += 2) if (c >= a[i] && c < a[i + 1]) return true; return false; }
  var B_IKILI = [310, 320, 1004, 1005], B_BOOL = [290, 300], B_I16 = [60, 80, 170, 180, 270, 290, 370, 390, 400, 410, 1060, 1071],
    B_I32 = [90, 100, 420, 430, 440, 460, 1071, 1072], B_I64 = [160, 170], B_DBL = [10, 60, 110, 150, 210, 240, 460, 470, 1010, 1060];
  function ikiliCiftler(u) {
    var dv = new DataView(u.buffer, u.byteOffset, u.byteLength), lat = new TextDecoder('latin1');
    var bul = function (ad) { var b = lat.decode(u.subarray(0, Math.min(u.length, 4096))), k = b.indexOf(ad); if (k < 0) return ''; var j = k + ad.length + 1; while (j < b.length && !/[A-Z]/.test(b[j])) j++; var e = j; while (e < b.length && b.charCodeAt(e) !== 0) e++; return b.slice(j, e); };
    var surum = bul('$ACADVER') || 'AC1009', kp = bul('$DWGCODEPAGE');
    var r12 = surum <= 'AC1009', dec;
    try { dec = new TextDecoder(surum >= 'AC1021' ? 'utf-8' : (/1254/.test(kp) ? 'windows-1254' : (/1252/.test(kp) || !kp ? 'windows-1252' : 'utf-8'))); } catch (e) { dec = new TextDecoder('utf-8'); }
    var out = [], i = 22, n = u.length;
    while (i < n) {
      var c = u[i];
      if (r12) { if (c === 255) { if (i + 2 >= n) break; c = u[i + 1] | (u[i + 2] << 8); i += 3; } else i += 1; }
      else { if (i + 1 >= n) break; c = c | (u[i + 1] << 8); i += 2; }
      var v;
      if (aralik(c, B_IKILI)) { var L = u[i]; i += 1 + L; v = ''; }
      else if (aralik(c, B_BOOL)) { v = u[i]; i += 1; }
      else if (aralik(c, B_I16)) { if (i + 2 > n) break; v = dv.getInt16(i, true); i += 2; }
      else if (aralik(c, B_I32)) { if (i + 4 > n) break; v = dv.getInt32(i, true); i += 4; }
      else if (aralik(c, B_I64)) { if (i + 8 > n) break; v = Number(dv.getBigInt64 ? dv.getBigInt64(i, true) : 0); i += 8; }
      else if (aralik(c, B_DBL)) { if (i + 8 > n) break; v = dv.getFloat64(i, true); i += 8; }
      else { var e = i; while (e < n && u[e] !== 0) e++; v = dec.decode(u.subarray(i, e)); i = e + 1; }
      out.push(c, v);
      if (c === 0 && v === 'EOF') break;
    }
    return { ciftler: out, surum: surum };
  }
  // DWG (AutoCAD'in kapalı biçimi): ilk 6 bayt sürüm kodu "AC1015", "AC1032"… Tarayıcıda okunmaz; açıklamalı hata verilir.
  function dwgMi(u) { if (u.length < 6) return false; var t = String.fromCharCode(u[0], u[1], u[2], u[3], u[4], u[5]); return /^AC1\d{3}$/.test(t); }
  var DWG_SURUM = { AC1012: 'R13', AC1014: 'R14', AC1015: '2000', AC1018: '2004', AC1021: '2007', AC1024: '2010', AC1027: '2013', AC1032: '2018' };
  function hataMetni(e) {
    var m = e && e.message;
    if (m === 'dwg') return 'Bu DWG dosyası okunamadı. AutoCAD\'de “Farklı kaydet → DXF” ile kaydedip onu yükleyin.';
    if (m === 'bos') return 'DXF okundu ama çizim nesnesi bulunamadı (dosya boş ya da yalnız kâğıt alanında çizim var).';
    return 'DXF okunamadı' + (m ? ' (' + m + ')' : '') + '. Dosyayı AutoCAD\'de DXF olarak yeniden kaydedip deneyin.';
  }
  function oku(buf, opt) {
    var u0 = buf instanceof Uint8Array ? buf : new Uint8Array(buf), cift, n, i = 0, ikili = ikiliMi(u0), BC = null;
    if (dwgMi(u0)) throw new Error('dwg');
    if (ikili) {
      BC = ikiliCiftler(u0).ciftler; n = BC.length;
      cift = function () { var c = BC[i], v = BC[i + 1]; i += 2; return [c, typeof v === 'string' ? v : String(v)]; };
    } else {
      var t = metinCoz(u0), sat = t.split(/\r?\n/); n = sat.length - 1;
      cift = function () { var c = parseInt(sat[i], 10), v = sat[i + 1]; i += 2; return [c, v == null ? '' : v.replace(/\s+$/, '')]; };
    }
    var bloklar = {}, ents = [], bolum = null, blok = null, cur = null, sonInsert = null, poly = null, hdr = null, insunits = null, acadver = '', ham = !!(opt && opt.ham), atlananTip = {};   // v184: ham = ham varlık listesi (DXF geri okuma)
    function bitir() {
      if (!cur) return;
      var e = cur; cur = null;
      var hedef = blok ? blok.ents : (bolum === 'ENTITIES' ? ents : null);
      if (e.tip === 'ATTRIB') { if (sonInsert) sonInsert.attr[(e.etiket || '').toUpperCase()] = yaziTemizle(e.metin); return; }
      if (e.tip === 'VERTEX') { if (poly) poly.p.push([e.x, e.y, e.bulge || 0]); return; }
      if (e.tip === 'SEQEND') { if (poly && hedef) hedef.push(poly); poly = null; sonInsert = null; return; }
      if (!hedef || e.kagit) return;
      if (ham && e.tip === 'DIMENSION' && e.etiket) { var dz = { tip: 'INSERT', katman: e.katman, ad: e.etiket, x: 0, y: 0, sx: 1, sy: 1, rot: 0, attr: {} }; hedef.push(dz); return; }   // ölçü: kendi bloğundaki çizgi ve yazılarla gelir
      if (e.tip === 'INSERT') { e.attr = {}; hedef.push(e); sonInsert = e; return; }
      if (e.tip === 'POLYLINE') { poly = { tip: 'POLY', katman: e.katman, kapali: !!(e.bayrak & 1), p: [], ez: e.ez }; return; }
      if (e.tip === 'LWPOLYLINE') { hedef.push({ tip: 'POLY', katman: e.katman, kapali: !!(e.bayrak & 1), p: e.p, ez: e.ez, renk: e.renk }); return; }
      if (e.tip === 'TEXT' || e.tip === 'MTEXT') { hedef.push({ tip: 'YAZI', katman: e.katman, x: e.x, y: e.y, s: yaziTemizle(e.metin), h: e.r || 0, ez: e.tip === 'TEXT' ? e.ez : undefined, rot: e.rot, renk: e.renk, m: ham ? undefined : yaziOrta(e) }); return; }
      if (e.tip === 'LINE') { hedef.push({ tip: 'LINE', katman: e.katman, x: e.x, y: e.y, x2: e.x2, y2: e.y2, renk: e.renk }); return; }
      if (e.tip === 'ARC' || e.tip === 'CIRCLE') { hedef.push({ tip: 'ARC', katman: e.katman, x: e.x, y: e.y, r: e.r, a1: e.tip === 'CIRCLE' ? 0 : e.rot, a2: e.tip === 'CIRCLE' ? 360 : e.a2, ez: e.ez, renk: e.renk }); return; }
      if (ham && e.tip !== '_BLOCK') atlananTip[e.tip] = (atlananTip[e.tip] || 0) + 1;   // v184: okunmayan varlık türleri (HATCH, SPLINE, SOLID...) raporlanır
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
      if (bolum === 'HEADER') { if (c === 9) hdr = v.trim(); else if (hdr === '$INSUNITS' && c === 70) insunits = parseInt(v, 10); else if (hdr === '$ACADVER' && c === 1) acadver = v.trim(); continue; }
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
        case 42:   // v136: LWPOLYLINE / VERTEX'te yay (bulge = tan(açı/4)); INSERT'te y ölçeği
          if (cur.tip === 'LWPOLYLINE') { if (cur.p.length) cur.p[cur.p.length - 1][2] = +v || 0; }
          else if (cur.tip === 'VERTEX') cur.bulge = +v || 0;
          else cur.sy = +v || 1;
          break;
        case 50: cur.rot = +v || 0; break;
        case 71: cur.h71 = +v || 0; break;
        case 72: cur.h72 = +v || 0; break;
        case 73: cur.h73 = +v || 0; break;
        case 62: cur.renk = +v || 0; break;   // v184: ACI renk (ham okumada)
        case 66: break;
        case 67: if (+v === 1) cur.kagit = true; break;
        case 70: cur.bayrak = +v || 0; break;
        case 230: cur.ez = +v; break;   // v137: ekstrüzyon z (aynalanmış blok / yay: OCS ekseni -Z ise x ters döner)
      }
    }
    bitir();
    if (ham) return { ents: ents, bloklar: bloklar, atlanan: atlananTip, insunits: insunits, surum: acadver, ikili: ikili };   // v184: DXF geri okuma — blok açma / düzleştirme yapılmaz
    // iç içe blokları aç (en çok 4 seviye): model alanındaki her INSERT ve içindeki INSERT'ler, konumları dönüştürülerek
    var semboller = [], yazilar = [], poligonlar = [], cizgiler = [], yaylar = [], yayNesne = [], geo = !!(opt && opt.geometri);
    // yay noktaları (yerel koordinatta, dönüşümden önce): merkez, yarıçap, başlangıç açısı, işaretli tarama açısı (derece; + saat yönünün tersi)
    function yayNoktalari(cx, cy, r, a0, tar) {
      var nA = Math.max(2, Math.min(48, Math.ceil(Math.abs(tar) / 15))), out = [];
      for (var q = 0; q <= nA; q++) { var aa = (a0 + tar * q / nA) * Math.PI / 180; out.push([cx + r * Math.cos(aa), cy + r * Math.sin(aa)]); }
      return out;
    }
    // yay nesnesi (kapı kanadı tanıma için): dönüşmüş merkez, uç noktalar ve orta nokta
    function yayKaydet(cx, cy, r, a0, tar, tf, katman) {
      if (Math.abs(tar) >= 359) return;
      var at = function (a) { var aa = a * Math.PI / 180; return tf(cx + r * Math.cos(aa), cy + r * Math.sin(aa)); };
      var c = tf(cx, cy), p1 = at(a0), p2 = at(a0 + tar), pm = at(a0 + tar / 2);
      yayNesne.push({ c: c, p1: p1, p2: p2, pm: pm, r: Math.hypot(p1[0] - c[0], p1[1] - c[1]), tar: Math.abs(tar), katman: katman, sem: semUst });
    }
    // LWPOLYLINE / POLYLINE köşeleri: yay kodlu (bulge) kenarlar yay noktalarına açılır. b = tan(θ/4), θ işaretli iç açı.
    function polyNoktalari(p, kapali, tf, katman, kayit) {
      var out = [], n = p.length;
      for (var i2 = 0; i2 < n; i2++) {
        var P = p[i2], Q = p[(i2 + 1) % n], b = P[2] || 0; out.push([P[0], P[1]]);
        if (!b || (i2 === n - 1 && !kapali)) continue;
        var th = 4 * Math.atan(b), dx = Q[0] - P[0], dy = Q[1] - P[1], c = Math.hypot(dx, dy); if (c < 1e-9) continue;
        var sh = c / 2 / Math.tan(th / 2), mx = (P[0] + Q[0]) / 2, my = (P[1] + Q[1]) / 2, cx = mx - dy / c * sh, cy = my + dx / c * sh;
        var r = Math.hypot(P[0] - cx, P[1] - cy), a0 = Math.atan2(P[1] - cy, P[0] - cx) * 180 / Math.PI, tar = th * 180 / Math.PI;
        var ara = yayNoktalari(cx, cy, r, a0, tar); ara.slice(1, -1).forEach(function (q) { out.push(q); });
        if (kayit) { yayKaydet(cx, cy, r, a0, tar, tf, katman); if (Math.abs(tar) >= 60 && Math.abs(tar) <= 120) yaylar.push(r); }
      }
      return out;
    }
    var semUst = -1;   // v199: açılmakta olan bloğun semboller sırası (çizgi ve yaylar hangi bloktan geldiğini taşır)
    function ac(liste, tf0, derinlik, ustKatman) {
      liste.forEach(function (e) {
        // v137: OCS ekstrüzyonu (0,0,-1): AutoCAD'de aynalanmış yay, çoklu çizgi, blok ve yazıların yerel x ekseni ters (WCS x = -OCS x). LINE her zaman WCS.
        var tf = e.ez < 0 && e.tip !== 'LINE' ? function (x, y) { return tf0(-x, y); } : tf0;
        var p = tf(e.x, e.y);
        if (e.tip === 'INSERT') {
          var b = bloklar[e.ad];
          // gece 2026-12-27: bloğun baktığı yön (yerel x ve y ekseni, derece; ayna ve dönüş dahil): üst üste binen kopyayı sırt sırta duran sembolden ayırır
          var yn = function (ux, uy) { var c = Math.cos((e.rot || 0) * Math.PI / 180), s = Math.sin((e.rot || 0) * Math.PI / 180), q = tf(e.x + ux * c - uy * s, e.y + ux * s + uy * c); return (Math.round(Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI) + 360) % 360; };
          semboller.push({ yon: yn(e.sx < 0 ? -1 : 1, 0) + '/' + yn(0, e.sy < 0 ? -1 : 1), ad: e.ad, x: p[0], y: p[1], katman: e.katman === '0' && ustKatman ? ustKatman : e.katman, attr: e.attr || {}, derinlik: derinlik, ust: semUst });
          var semOnce = semUst; semUst = semboller.length - 1;
          if (b && derinlik < 4 && b.ents.length) {
            var r = (e.rot || 0) * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r);
            var tf2 = function (x, y) { var dx = (x - b.x) * e.sx, dy = (y - b.y) * e.sy; return tf(e.x + dx * cs - dy * sn, e.y + dx * sn + dy * cs); };
            ac(b.ents, tf2, derinlik + 1, e.katman);
          }
          semUst = semOnce;
        } else if (e.tip === 'YAZI') { if (derinlik === 0 && e.s) yazilar.push({ s: e.s, x: p[0], y: p[1], katman: e.katman, derinlik: derinlik, h: e.h, m: e.m ? tf(e.m[0], e.m[1]) : undefined }); else if (e.s && semUst >= 0) (semboller[semUst].ic = semboller[semUst].ic || []).push(e.s); }
        else if (geo && (e.tip === 'LINE' || e.tip === 'ARC' || e.tip === 'POLY')) {   // mimari çizim: blok içindekiler dönüştürülerek düz çizgilere açılır
          var kt = e.katman === '0' && ustKatman ? ustKatman : e.katman, pts;
          if (e.tip === 'LINE') pts = [p, tf(e.x2 || 0, e.y2 || 0)];
          else if (e.tip === 'ARC') { var a1 = e.a1 || 0, a2 = e.a2 == null ? 360 : e.a2; if (a2 <= a1) a2 += 360; if (a2 - a1 >= 60 && a2 - a1 <= 120 && derinlik < 3) yaylar.push(e.r * Math.abs(e.sx || 1)); yayKaydet(e.x, e.y, e.r, a1, a2 - a1, tf, kt); var nA = Math.max(4, Math.min(48, Math.ceil((a2 - a1) / 15))); pts = []; for (var q = 0; q <= nA; q++) { var aa = (a1 + (a2 - a1) * q / nA) * Math.PI / 180; pts.push(tf(e.x + e.r * Math.cos(aa), e.y + e.r * Math.sin(aa))); } }
          else { pts = polyNoktalari(e.p, e.kapali, tf, kt, derinlik < 3).map(function (q) { return tf(q[0], q[1]); }); if (e.kapali && pts.length > 2) { if (derinlik === 0) poligonlar.push({ katman: e.katman, p: pts.slice() }); pts.push(pts[0]); } }   // v199: kapalı çizgi geometri modunda da daire sınırı olabilir
          for (var q2 = 1; q2 < pts.length; q2++) cizgiler.push([pts[q2 - 1][0], pts[q2 - 1][1], pts[q2][0], pts[q2][1], kt, semUst]);
        }
        else if (e.tip === 'POLY' && e.kapali && e.p.length >= 3 && derinlik === 0) poligonlar.push({ katman: e.katman, p: polyNoktalari(e.p, true, tf, e.katman, false).map(function (q) { return tf(q[0], q[1]); }) });
      });
    }
    ac(ents, function (x, y) { return [x, y]; }, 0, null);
    // dış kabuk bloklar (planın tamamı bir blok ise) sayımdan çıkarılır: içinde sembol barındıran bloklar "kap" sayılır
    var kap = {};
    Object.keys(bloklar).forEach(function (ad) { var k = bloklar[ad].ents.filter(function (e) { return e.tip === 'INSERT'; }).length; if (k >= 3) kap[ad] = k; });
    // $INSUNITS: 1 inç, 2 ft, 4 mm, 5 cm, 6 m (0 = birimsiz). Başlıktaki değer çoğu zaman şablondan gelir ve yanlış olabilir: mimariHazirla geometriyle karşılaştırır.
    return { semboller: semboller, yazilar: yazilar, poligonlar: poligonlar, kap: kap, cizgiler: cizgiler, yaylar: yaylar, yayNesne: yayNesne, insunits: insunits, surum: acadver, ikili: ikili };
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
    if (/kurutma/.test(a)) return 'kurutma';   // v199: "çamaşır kurutma" çamaşır makinesi sayılmasın
    if (/çama[şs]|camas/.test(a)) return 'camasir';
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

  var api = { oku: oku, hataMetni: hataMetni, ikiliMi: ikiliMi, dwgMi: dwgMi, tahmin: tahmin, dagit: dagit, TURLER: TURLER, yaziEkle: yaziEkle };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanPlan = api;
})(this);
