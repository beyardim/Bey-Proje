/* v185: Periyodik Kontrol Raporları — resmî 2026 EMO/ÇSGB .docx şablonlarını eksiksiz doldurma sayfası.
   Bağımsız modül (uygulama hesaplarına dokunmaz). Şablon yapısı window.TuelsanRaporSablon (rapor_sablon_uret.py üretir).
   Çıktı: ORİJİNAL şablonun kendisi; yalnız boş hücrelere değer yazılır, seçili seçenek ● yapılır. */
(function () {
  'use strict';
  var SB = window.TuelsanRaporSablon || {};
  var W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  var DEPO = 'bey_rapor_v1';
  var SIRA = ['ic-tesisat', 'ag-topraklama', 'dogalgaz-topraklama', 'yildirim', 'yangin', 'akumulator', 'katodik', 'jenerator', 'sarj', 'yg-bina', 'yg-direk'];
  var ORTAK = /firma ad|adres|sgk|isg|yetkili|unvan|oda sicil|ad soyad|yetki belge|telefon|e-?posta|sözleşme/i;   // yeni raporda otomatik hatırlanan etiketler
  var CIHAZ_ET = ['cihaz adı', 'kalibrasyon tarihi', 'kalibrasyon geçerlilik tarihi', 'seri numarası'];

  /* ---------------------------------------------------------------- yardımcılar */
  function el(t, a, c) { var e = document.createElement(t); if (a) for (var k in a) { if (k === 'class') e.className = a[k]; else if (k === 'text') e.textContent = a[k]; else e.setAttribute(k, a[k]); } (c || []).forEach(function (x) { if (x) e.appendChild(x); }); return e; }
  function norm(s) { return String(s || '').toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim(); }
  function b64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function bugun() { var d = new Date(); return ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear(); }
  function tarihCoz(s) { var m = /(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/.exec(String(s || '')); if (!m) return null; var d = new Date(+m[3], +m[2] - 1, +m[1]); return d.getDate() === +m[1] && d.getMonth() === +m[2] - 1 ? d : null; }
  function yukle() { try { var o = JSON.parse(localStorage.getItem(DEPO) || 'null'); if (o && o.raporlar) return o; } catch (e) {} return { raporlar: {}, profil: {}, cihazlar: [], tesisler: {}, silinen: {}, ayar: {} }; }
  var DB = yukle(); DB.tesisler = DB.tesisler || {}; DB.silinen = DB.silinen || {}; DB.ayar = DB.ayar || {};
  function kaydet() { try { localStorage.setItem(DEPO, JSON.stringify(DB)); } catch (e) {} bulutPlan(); }
  var kaydetT = null; function kaydetGec() { clearTimeout(kaydetT); kaydetT = setTimeout(kaydet, 350); }

  /* ---------------------------------------------------------------- ZIP (okuma: deflate-raw; yazma: sıkıştırmasız) */
  var CRC = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function inflate(u) {
    var ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(); w.write(u); w.close();
    return new Response(ds.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function zipOku(u) {                       // → Promise<[{ad, veri}]> (sıra korunur)
    var dv = new DataView(u.buffer, u.byteOffset, u.byteLength), e = u.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) return Promise.reject(new Error('Geçersiz .docx'));
    var n = dv.getUint16(e + 10, true), p = dv.getUint32(e + 16, true), isler = [];
    for (var i = 0; i < n; i++) {
      var yontem = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      var ad = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
      var ln = dv.getUint16(lo + 26, true), lx = dv.getUint16(lo + 28, true), bas = lo + 30 + ln + lx, ham = u.subarray(bas, bas + csz);
      isler.push({ ad: ad, yontem: yontem, ham: ham });
      p += 46 + nl + xl + cl;
    }
    return Promise.all(isler.map(function (f) { return f.yontem === 0 ? Promise.resolve(f.ham) : inflate(f.ham); })).then(function (v) { return isler.map(function (f, i) { return { ad: f.ad, veri: v[i] }; }); });
  }
  function zipYaz(dosyalar) {
    var par = [], mer = [], ofs = 0, u16 = function (v) { return [v & 255, (v >>> 8) & 255]; }, u32 = function (v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; };
    var d = new Date(), tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    dosyalar.forEach(function (f) {
      var ad = new TextEncoder().encode(f.ad), v = f.veri, c = crc32(v);
      var bas = [].concat([0x50, 0x4B, 0x03, 0x04], u16(20), u16(0x0800), u16(0), u16(tm), u16(dt), u32(c), u32(v.length), u32(v.length), u16(ad.length), u16(0));
      par.push(new Uint8Array(bas), ad, v);
      mer.push(new Uint8Array([].concat([0x50, 0x4B, 0x01, 0x02], u16(20), u16(20), u16(0x0800), u16(0), u16(tm), u16(dt), u32(c), u32(v.length), u32(v.length), u16(ad.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(ofs))), ad);
      ofs += bas.length + ad.length + v.length;
    });
    var mu = mer.reduce(function (s, p) { return s + p.length; }, 0);
    var son = new Uint8Array([].concat([0x50, 0x4B, 0x05, 0x06], u16(0), u16(0), u16(dosyalar.length), u16(dosyalar.length), u32(mu), u32(ofs), u16(0)));
    var hep = par.concat(mer, [son]), top = hep.reduce(function (s, p) { return s + p.length; }, 0), out = new Uint8Array(top), k = 0;
    hep.forEach(function (p) { out.set(p, k); k += p.length; }); return out;
  }

  /* ---------------------------------------------------------------- şema yardımcıları */
  function anah(ti, ri, c) { return ti + '.' + ri + '.' + c; }
  function tablolar(tpl) { return tpl.ogeler.filter(function (o) { return o.t === 'tbl'; }); }
  function metinKutusu(h) { return /açıklama|not|kanaat|sonuç|kapsam|kusur|öneri|detay|tanım|değerlendirme/i.test((h.l || '') + ' ' + (h.b || '')); }
  /* Tüm doldurulacak alanlar: [{k, ti, ri, c, etiket, zorunlu(satır doluysa), tur}] */
  function imzaHucreleri(tpl) {       // “İmzası” etiketinin altındaki / yanındaki boş hücre: imza görseli yeri
    if (tpl._imza) return tpl._imza; var M = {};
    tablolar(tpl).forEach(function (t) { t.rows.forEach(function (r, ri) { r.forEach(function (h, hi) {
      if (h.k !== 'etiket' || ['imza', 'imzası'].indexOf(String(h.x || '').trim().replace(/:$/, '').toLocaleLowerCase('tr')) < 0) return;
      var alt = (t.rows[ri + 1] || []).filter(function (x) { return x.g === h.g && x.k === 'alan'; })[0] || r[hi + 1] && r[hi + 1].k === 'alan' && r[hi + 1];
      if (alt) M[anah(t.i, ri + (alt === r[hi + 1] ? 0 : 1), alt.c)] = true;
    }); }); });
    tpl._imza = M; return M;
  }
  /* Çoğaltılabilir satır blokları: etiketsiz, aynı yapıda, ≥3 boş hücreli art arda satırlar (ölçüm/kontrol ızgaraları). */
  function bloklarBul(t) {
    if (t._bl) return t._bl; var L = [], rows = t.rows;
    function uygun(r) { return !r.some(function (h) { return h.k === 'etiket' || h.k === 'sec' || h.k === 'cont' || h.rs > 1; }) && r.filter(function (h) { return h.k === 'alan'; }).length >= 3; }
    function imza(r) { return r.map(function (h) { return h.c + ':' + h.span; }).join(','); }
    for (var i = 0; i < rows.length; i++) {
      if (!uygun(rows[i])) continue; var j = i;
      while (j + 1 < rows.length && uygun(rows[j + 1]) && imza(rows[j + 1]) === imza(rows[i])) j++;
      if (j > i) L.push({ bs: i, be: j }); i = j;
    }
    t._bl = L; return L;
  }
  function satirListesi(t, R) {      // görüntülenecek satırlar: [{id, ri(yapı satırı), row, blok}]; id: özgün satır için sayı, eklenen için '<bs>x<n>'
    var out = [], bl = bloklarBul(t), of = {}, ri = 0;
    bl.forEach(function (b) { of[b.bs] = b; });
    while (ri < t.rows.length) {
      var b = of[ri];
      if (!b) { out.push({ id: ri, ri: ri, row: t.rows[ri] }); ri++; continue; }
      var ids = (R && R.bl && R.bl[t.i + '.' + b.bs]) || null;
      if (!ids) { ids = []; for (var k = b.bs; k <= b.be; k++) ids.push(k); }
      ids.forEach(function (id, sn) { var kr = typeof id === 'number' ? id : b.be; out.push({ id: id, ri: kr, row: t.rows[kr], blok: b, sira: sn + 1 }); });
      ri = b.be + 1;
    }
    return out;
  }
  var NO_RE = /^(no|s\.?\s?no|sıra|sıra no)\.?$/;       // “No.” sütunu: blok satırlarında otomatik sıra numarası
  function otoSutun(h) { return h.k === 'alan' && NO_RE.test(norm(h.b || '')); }
  function satirIcerik(t, R, e) {          // satırın No. dışı herhangi bir hücresi dolu mu
    return e.row.some(function (h) { return h.k === 'alan' && !otoSutun(h) && String(R.v[anah(t.i, e.id, h.c)] || '').trim() !== ''; });
  }
  function otoDeger(t, R, e, h) { return e.blok && otoSutun(h) ? (satirIcerik(t, R, e) ? String(e.sira) : '') : null; }
  function alanlar(tpl, R) {
    var L = [], IM = imzaHucreleri(tpl);
    tablolar(tpl).forEach(function (t) {
      satirListesi(t, R).forEach(function (e) {
        var r = e.row, ri = e.ri, rid = e.id, etiketli = r.some(function (h) { return h.k === 'etiket'; });
        r.forEach(function (h) {
          var k = anah(t.i, rid, h.c);
          if (h.k === 'alan') L.push({ k: k, ti: t.i, ri: ri, rid: rid, c: h.c, h: h, tur: 'alan', satirSabit: etiketli, imza: !!IM[k], oto: !!(e.blok && otoSutun(h)), sira: e.sira });
          else if (h.k === 'sec') L.push({ k: k, ti: t.i, ri: ri, rid: rid, c: h.c, h: h, tur: 'sec', satirSabit: true });
        });
      });
    });
    return L;
  }
  function satirEkle(R, t, b) {
    R.bl = R.bl || {}; var key = t.i + '.' + b.bs, ids = (R.bl[key] || satirListesi(t, R).filter(function (e) { return e.blok === b; }).map(function (e) { return e.id; })).slice(), mx = 0;
    ids.forEach(function (x) { if (typeof x === 'string') mx = Math.max(mx, +x.split('x')[1]); });
    ids.push(b.bs + 'x' + (mx + 1)); R.bl[key] = ids; R.g = Date.now();
  }
  function tabloYapistir(R, t, b, metin) {   // Excel/sekme-ayrımlı metni blok satırlarına yazar; yazılan satır sayısını döndürür
    var satirlar = String(metin || '').replace(/\r/g, '').split('\n').map(function (l) { return l.split('\t'); }).filter(function (c) { return c.some(function (x) { return x.trim() !== ''; }); });
    if (!satirlar.length) return 0;
    var kolonlar = t.rows[b.be].filter(function (h) { return h.k === 'alan' && !otoSutun(h); }), n = 0;
    var mevcut = satirListesi(t, R).filter(function (e) { return e.blok === b; }), hedef = mevcut.filter(function (e) { return !satirIcerik(t, R, e); });
    satirlar.forEach(function (hc) {
      var e = hedef.shift();
      if (!e) { satirEkle(R, t, b); e = satirListesi(t, R).filter(function (x) { return x.blok === b; }).pop(); }
      kolonlar.forEach(function (h, ci) { var v = (hc[ci] || '').trim(), k = anah(t.i, e.id, h.c); if (v !== '') R.v[k] = v; });
      n++;
    });
    R.g = Date.now(); return n;
  }
  function yapistirPenceresi(R, t, b, bitti) {
    var ov = el('div', { class: 'rp-saha', role: 'dialog', 'aria-label': 'Excel’den yapıştır' }), ta = el('textarea', { rows: '10', 'data-yapistir': '1', placeholder: 'Excel’de satırları seçip kopyalayın (Ctrl+C) ve buraya yapıştırın (Ctrl+V). Her satır tablodaki bir satıra, her sütun soldan sağa bir alana yazılır; “No.” sütunu otomatiktir.' });
    ta.style.cssText = 'flex:1;min-height:160px;font:inherit;padding:10px;border:1px solid var(--cizgi,#9aa4b0);border-radius:8px;background:transparent;color:inherit;box-sizing:border-box;width:100%';
    var ok = el('button', { type: 'button', class: 'rp-d rp-ana', text: 'Tabloya aktar' }), iptal = el('button', { type: 'button', class: 'rp-d', text: 'Vazgeç' });
    iptal.addEventListener('click', function () { ov.remove(); });
    ok.addEventListener('click', function () { var n = tabloYapistir(R, t, b, ta.value); ov.remove(); if (!n) { bildir('Yapıştırılacak satır bulunamadı.'); return; } kaydet(); bitti(n); });
    ov.appendChild(el('b', { text: 'Excel’den yapıştır' })); ov.appendChild(ta); ov.appendChild(el('div', { class: 'rp-saha-alt' }, [iptal, ok])); document.body.appendChild(ov); ta.focus();
  }
  function satirKopya(R, t, b, id) {      // satırı hemen altına çoğaltır (hücre değerleri birlikte)
    R.bl = R.bl || {}; var key = t.i + '.' + b.bs, ids = (R.bl[key] || satirListesi(t, R).filter(function (e) { return e.blok === b; }).map(function (e) { return e.id; })).slice(), mx = 0;
    ids.forEach(function (x) { if (typeof x === 'string') mx = Math.max(mx, +x.split('x')[1]); });
    var yeni = b.bs + 'x' + (mx + 1), at = ids.indexOf(id); if (at < 0) return null; ids.splice(at + 1, 0, yeni); R.bl[key] = ids;
    Object.keys(R.v).forEach(function (k) { if (k.indexOf(t.i + '.' + id + '.') === 0) R.v[t.i + '.' + yeni + '.' + k.slice((t.i + '.' + id + '.').length)] = R.v[k]; });
    R.g = Date.now(); return yeni;
  }
  function satirSil(R, t, b, id) {
    R.bl = R.bl || {}; var key = t.i + '.' + b.bs, ids = (R.bl[key] || satirListesi(t, R).filter(function (e) { return e.blok === b; }).map(function (e) { return e.id; })).slice();
    if (ids.length <= 1) return false; ids = ids.filter(function (x) { return x !== id; }); R.bl[key] = ids;
    Object.keys(R.v).forEach(function (k) { if (k.indexOf(t.i + '.' + id + '.') === 0) delete R.v[k]; }); R.g = Date.now(); return true;
  }
  function dolu(R, a) { if (a.imza && (R.imza || R.kase)) return true; return a.tur === 'sec' ? !!(R.s[a.k] && R.s[a.k].length) : String(R.v[a.k] || '').trim() !== ''; }
  /* Eksik/ilerleme: etiketli satırlarda her alan zorunlu; ızgara satırında satırın herhangi bir hücresi doluysa tüm satır zorunlu. */
  function durum(tpl, R) {
    var L = alanlar(tpl, R), satir = {}, eksik = [], tamam = 0, gerekli = 0;
    L.forEach(function (a) { if (a.oto) return; var sk = a.ti + '.' + a.rid; if (dolu(R, a)) satir[sk] = 1; });
    L.forEach(function (a) {
      if (a.oto) return;
      var zor = a.satirSabit || satir[a.ti + '.' + a.rid];
      if (!zor) return; gerekli++;
      if (dolu(R, a)) tamam++; else eksik.push(a);
    });
    return { tamam: tamam, gerekli: gerekli, eksik: eksik, tum: L.length, doluToplam: L.filter(function (a) { return dolu(R, a); }).length };
  }


  /* ---------------------------------------------------------------- fotoğraflar (IndexedDB; localStorage kotasını doldurmaz) */
  var FONT = { reg: '%%FONTREG%%', bold: '%%FONTBOLD%%', serif: '%%FONTSERIF%%', serifb: '%%FONTSERIFB%%' }, BELLEK = {};
  function idb() { return new Promise(function (ok, no) { try { var r = indexedDB.open('bey_rapor_img', 1); r.onupgradeneeded = function () { r.result.createObjectStore('f'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; } catch (e) { no(e); } }); }
  function idbIs(mod, f) { return idb().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction('f', mod), q = f(t.objectStore('f')); t.oncomplete = function () { ok(q && q.result); }; t.onerror = function () { no(t.error); }; }); }); }
  function fotoYaz(id, v) { BELLEK[id] = v; return idbIs('readwrite', function (s) { return s.put(v, id); }).catch(function () {}).then(function () { bulutPlan(); }); }
  function fotoOku(id) { if (BELLEK[id]) return Promise.resolve(BELLEK[id]); return idbIs('readonly', function (s) { return s.get(id); }).catch(function () { return null; }).then(function (v) { if (v) return v; return bulutFotoOku(id).then(function (b) { if (b) { BELLEK[id] = b; idbIs('readwrite', function (s) { return s.put(b, id); }).catch(function () {}); } return b; }); }); }
  function fotoSil(id) { delete BELLEK[id]; bulutFotoSil(id); return idbIs('readwrite', function (s) { return s.delete(id); }).catch(function () {}); }
  function resimKucult(file) {
    return createImageBitmap(file).then(function (bm) {
      var m = 1280, s = Math.min(1, m / Math.max(bm.width, bm.height)), w = Math.max(1, Math.round(bm.width * s)), h = Math.max(1, Math.round(bm.height * s)), c = document.createElement('canvas');
      c.width = w; c.height = h; var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(bm, 0, 0, w, h);
      return new Promise(function (ok) { c.toBlob(function (b) { b.arrayBuffer().then(function (a) { ok({ u8: new Uint8Array(a), w: w, h: h, t: 'jpg' }); }); }, 'image/jpeg', 0.78); });
    });
  }
  function imzaYukle(R) {
    var l = [R.imza && R.imza.id, R.kase && R.kase.id].map(function (id) { return id ? fotoOku(id) : Promise.resolve(null); });
    return Promise.all(l).then(function (v) { return { imza: v[0], kase: v[1] }; });
  }
  function imzaPadi() {      // → Promise<{u8,w,h,t:'png',sakla}|null>; Pointer Events: fare, kalem ve dokunmatik aynı kodla
    return new Promise(function (ok) {
      var ov = el('div', { style: 'position:fixed;inset:0;z-index:2147483100;background:rgba(10,20,30,.55);display:flex;align-items:center;justify-content:center;padding:10px' });
      var kart = el('div', { style: 'background:var(--panel,#fff);color:inherit;border-radius:12px;padding:14px;width:min(640px,100%);display:flex;flex-direction:column;gap:10px' });
      var cv = el('canvas', { 'aria-label': 'İmza alanı' }), W0 = 600, H0 = 220, dpr = window.devicePixelRatio || 1;
      cv.width = W0 * dpr; cv.height = H0 * dpr; cv.style.cssText = 'width:100%;aspect-ratio:' + W0 + '/' + H0 + ';border:2px dashed var(--kenar,#9aa);border-radius:8px;background:#fff;touch-action:none;cursor:crosshair';
      var g = cv.getContext('2d'); g.scale(dpr, dpr); g.lineWidth = 2.6; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#000';
      var ciz = false, son = null, kirli = false;
      function nokta(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W0 / r.width, y: (e.clientY - r.top) * H0 / r.height }; }
      cv.addEventListener('pointerdown', function (e) { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} ciz = true; son = nokta(e); g.beginPath(); g.moveTo(son.x, son.y); g.lineTo(son.x + .01, son.y + .01); g.stroke(); kirli = true; });
      cv.addEventListener('pointermove', function (e) { if (!ciz) return; e.preventDefault(); var p = nokta(e), m = { x: (son.x + p.x) / 2, y: (son.y + p.y) / 2 }; g.beginPath(); g.moveTo(son.x, son.y); g.quadraticCurveTo(son.x, son.y, m.x, m.y); g.stroke(); son = p; });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { cv.addEventListener(n, function () { ciz = false; }); });
      var sakla = el('input', { type: 'checkbox', id: 'rpImzaSakla' }); sakla.checked = true;
      var bk = el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center' });
      bk.appendChild(dugme('Temizle', function () { g.clearRect(0, 0, W0, H0); kirli = false; }));
      bk.appendChild(dugme('İptal', function () { ov.remove(); ok(null); }));
      bk.appendChild(dugme('Kaydet', function () {
        if (!kirli) { bildir('Önce imzanızı atın.'); return; }
        var id = g.getImageData(0, 0, cv.width, cv.height), d = id.data, x0 = cv.width, y0 = cv.height, x1 = 0, y1 = 0;
        for (var y = 0; y < cv.height; y++) for (var x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        var pd = 6 * dpr; x0 = Math.max(0, x0 - pd); y0 = Math.max(0, y0 - pd); x1 = Math.min(cv.width - 1, x1 + pd); y1 = Math.min(cv.height - 1, y1 + pd);
        var w = x1 - x0 + 1, h = y1 - y0 + 1, c2 = document.createElement('canvas'); c2.width = w; c2.height = h; c2.getContext('2d').drawImage(cv, x0, y0, w, h, 0, 0, w, h);
        c2.toBlob(function (b) { b.arrayBuffer().then(function (a) { ov.remove(); ok({ u8: new Uint8Array(a), w: w, h: h, t: 'png', sakla: sakla.checked }); }); }, 'image/png');
      }, true));
      bk.appendChild(el('label', { style: 'display:flex;gap:5px;align-items:center;font-size:12px' }, [sakla, el('span', { text: 'Sonraki raporlar için kayıtlı imzam olarak sakla' })]));
      kart.appendChild(el('b', { text: 'İmzanızı kutuya parmakla veya fareyle çizin' })); kart.appendChild(cv); kart.appendChild(bk);
      kart.appendChild(el('p', { class: 'rp-not', text: 'Bu çizilmiş bir imza görselidir; güvenli elektronik imza (5070 sayılı Kanun) yerine geçmez.' }));
      ov.appendChild(kart); document.body.appendChild(ov);
    });
  }
  function fotolariYukle(R) { return Promise.all((R.fo || []).map(function (f) { return fotoOku(f.id).then(function (v) { return v ? { u8: v.u8, w: v.w, h: v.h, acik: (f.madde ? f.madde + (f.acik ? ' — ' + f.acik : '') : (f.acik || '')) } : null; }); })).then(function (l) { return l.filter(Boolean); }); }
  var WNS = { w: W, wp: 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing', a: 'http://schemas.openxmlformats.org/drawingml/2006/main', pic: 'http://schemas.openxmlformats.org/drawingml/2006/picture', r: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships' };
  function xesc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function gorselCtx(dosyalar) {
    var relF = dosyalar.filter(function (f) { return f.ad === 'word/_rels/document.xml.rels'; })[0], ctF = dosyalar.filter(function (f) { return f.ad === '[Content_Types].xml'; })[0];
    if (!relF || !ctF) return null;
    return { dosyalar: dosyalar, relF: relF, ctF: ctF, rel: new TextDecoder().decode(relF.veri), ct: new TextDecoder().decode(ctF.veri), n: 0 };
  }
  function gorselKaydet(cx, f) {
    cx.n++; var ext = f.t === 'png' ? 'png' : 'jpg', ad = 'media/beyg' + cx.n + '.' + ext, rid = 'rIdBeyG' + cx.n;
    cx.dosyalar.push({ ad: 'word/' + ad, veri: f.u8 });
    cx.rel = cx.rel.replace('</Relationships>', '<Relationship Id="' + rid + '" Type="' + WNS.r + '/image" Target="' + ad + '"/></Relationships>');
    if (!new RegExp('Extension="' + ext + '"', 'i').test(cx.ct)) cx.ct = cx.ct.replace('</Types>', '<Default Extension="' + ext + '" ContentType="' + (ext === 'png' ? 'image/png' : 'image/jpeg') + '"/></Types>');
    return { rid: rid, n: cx.n };
  }
  function gorselBitir(cx) { if (!cx) return; cx.relF.veri = new TextEncoder().encode(cx.rel); cx.ctF.veri = new TextEncoder().encode(cx.ct); }
  function cizimXml(rid, n, cx, cy) {
    return '<w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + (9000 + n) + '" name="Gorsel ' + n + '"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="' + WNS.pic + '"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="beygorsel' + n + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing>';
  }
  function xmlParca(d, xml) {
    var kok = new DOMParser().parseFromString('<root xmlns:w="' + WNS.w + '" xmlns:wp="' + WNS.wp + '" xmlns:a="' + WNS.a + '" xmlns:pic="' + WNS.pic + '" xmlns:r="' + WNS.r + '">' + xml + '</root>', 'application/xml');
    return Array.prototype.slice.call(kok.documentElement.childNodes).map(function (nd) { return d.importNode(nd, true); });
  }
  function fotoBolumuEkle(d, govde, gc, fotolar) {
    if (!gc) return; var xml = '';
    fotolar.forEach(function (f, i) {
      var g = gorselKaydet(gc, f), mw = 4320000, mh = 3240000, sc = Math.min(mw / f.w, mh / f.h), cx = Math.round(f.w * sc), cy = Math.round(f.h * sc);
      xml += '<w:p><w:pPr><w:keepNext/><w:spacing w:before="160" w:after="40"/><w:jc w:val="center"/></w:pPr><w:r>' + cizimXml(g.rid, g.n, cx, cy) + '</w:r></w:p>' +
        '<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t xml:space="preserve">Fotoğraf ' + (i + 1) + (f.acik ? ': ' + xesc(f.acik) : '') + '</w:t></w:r></w:p>';
    });
    var sect = dogru(govde, 'sectPr')[0];
    xmlParca(d, '<w:p><w:r><w:br w:type="page"/></w:r></w:p><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>FOTOĞRAFLAR</w:t></w:r></w:p>' + xml).forEach(function (nd) { govde.insertBefore(nd, sect || null); });
  }
  function imzaYaz(d, tc, gc, im) {            // imza (+ kaşe) görselini imza hücresine satır içi koyar
    if (!gc) return; var p = dogru(tc, 'p')[0]; if (!p) { p = ns(d, 'p'); tc.appendChild(p); }
    var xml = '';
    [['imza', 1152000, 576000], ['kase', 936000, 936000]].forEach(function (x) {
      var f = im[x[0]]; if (!f) return; var g = gorselKaydet(gc, f), sc = Math.min(x[1] / f.w, x[2] / f.h);
      xml += '<w:r>' + cizimXml(g.rid, g.n, Math.round(f.w * sc), Math.round(f.h * sc)) + '</w:r>';
    });
    xmlParca(d, xml).forEach(function (nd) { p.appendChild(nd); });
  }

  /* ---------------------------------------------------------------- PDF (jsPDF + autoTable; şablon yapısını birebir tablo olarak çizer) */
  var NOKTA_RE = /[.…_]{2,}|…/;
  /* fotoğraf sayfaları (+ isteğe bağlı sayfa numarası) */
  function pdfSon(doc, fotolar, M, no) {
    if (fotolar && fotolar.length) {
      doc.addPage(); doc.setFont('TS', 'bold'); doc.setFontSize(11); doc.text('FOTOĞRAFLAR', 105, 12, { align: 'center' }); doc.setFont('TS', 'normal'); doc.setFontSize(8);
      var py = 18, kol = 0, BW = 92, BH = 68;
      fotolar.forEach(function (f, i) {
        var sc = Math.min(BW / f.w, BH / f.h), w = f.w * sc, h = f.h * sc, x = M + kol * (BW + 10);
        if (py + BH + 8 > 288) { doc.addPage(); py = 12; }
        doc.addImage(f.u8, 'JPEG', x + (BW - w) / 2, py + (BH - h) / 2, w, h);
        doc.text('Fotoğraf ' + (i + 1) + (f.acik ? ': ' + f.acik : ''), x + BW / 2, py + BH + 4, { align: 'center', maxWidth: BW });
        if (kol === 1) { py += BH + 10; kol = 0; } else kol = 1;
      });
    }
    var n = doc.getNumberOfPages(); if (no || n > 1) for (var s = 1; s <= n; s++) { doc.setPage(s); doc.setFont('TS', 'normal'); doc.setFontSize(7); doc.text('Sayfa ' + s + '/' + n, 202, 292, { align: 'right' }); }
  }
  /* YG işletme sorumluluğu formları: orijinal formun görünümü (Times, çizgili beyaz tablo, ortalı başlık, imza bloğu) */
  var YG_BASLIK = { 'yg-bina': ['YG TESİSLERİ İŞLETME SORUMLULUĞU', 'PERİYODİK KONTROL FORMU', '“BİNA TİPİ TRAFO MERKEZİ İÇİN”'], 'yg-direk': ['YG TESİSLERİ İŞLETME SORUMLULUĞU', 'PERİYODİK KONTROL FORMU', '“DİREK TİPİ TRAFO MERKEZİ İÇİN”'] };
  function pdfYg(id, R, fotolar, im) {
    var tpl = SB[id], J = window.jspdf, doc = new J.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    doc.addFileToVFS('TS.ttf', FONT.reg); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT.bold); doc.addFont('TSB.ttf', 'TS', 'bold');
    doc.addFileToVFS('SF.ttf', FONT.serif); doc.addFont('SF.ttf', 'SF', 'normal'); doc.addFileToVFS('SFB.ttf', FONT.serifb); doc.addFont('SFB.ttf', 'SF', 'bold');
    var M = 14, GEN = 182, y = 20; doc.setFont('SF', 'bold'); doc.setFontSize(13);
    YG_BASLIK[id].forEach(function (satir) { doc.text(satir, 105, y, { align: 'center' }); y += 6; }); y += 4;
    var o = tablolar(tpl)[0], top = o.grid.reduce(function (s, x) { return s + x; }, 0) || 1, cs = {};
    o.grid.forEach(function (w, i) { cs[i] = { cellWidth: GEN * w / top }; });
    var body = satirListesi(o, R).map(function (e) {
      var sat = [], baslik = e.row.some(function (h) { return h.k === 'etiket' && /^UYGUN$/i.test((h.x || '').trim()); });
      e.row.forEach(function (h) {
        if (h.k === 'cont') return; var k = anah(o.i, e.id, h.c), c = { colSpan: h.span, rowSpan: h.rs };
        if (h.k === 'etiket') { c.content = h.x; c.styles = baslik ? { fontStyle: 'bold', halign: /KONTROL/i.test(h.x) ? 'left' : 'center' } : {}; }
        else if (h.k === 'alan') { c.content = String(R.v[k] || ''); if (h.dg) c.styles = { halign: 'center', valign: 'middle', fontStyle: 'bold', fontSize: 12 }; }
        else { var sec = R.s[k] || []; c.content = h.o.map(function (x, oi) { return (sec.indexOf(oi) >= 0 ? '(X) ' : '( ) ') + x.e; }).join('\n'); }
        sat.push(c);
      });
      return sat;
    });
    doc.autoTable({ body: body, startY: y, margin: { left: M, right: M }, theme: 'grid', tableWidth: GEN, columnStyles: cs, rowPageBreak: 'avoid',
      styles: { font: 'SF', fontSize: 8.4, cellPadding: { top: 0.5, bottom: 0.5, left: 1.2, right: 1.2 }, lineWidth: 0.2, lineColor: [35, 31, 32], textColor: [0, 0, 0], fillColor: false, overflow: 'linebreak', valign: 'middle', minCellHeight: 4.4 } });
    y = doc.lastAutoTable.finalY + 5; if (y > 258) { doc.addPage(); y = 20; }
    doc.setFont('SF', 'normal'); doc.setFontSize(10); doc.text('Diğer:', M + 3, y);
    if (R.v.diger) { var dx = M + 3 + doc.getTextWidth('Diğer:') + 2, dl = doc.splitTextToSize(String(R.v.diger), GEN - (dx - M) - 2); dl.forEach(function (ln, i) { if (y > 270) { doc.addPage(); y = 20; } doc.text(ln, dx, y); if (i < dl.length - 1) y += 4.6; }); }
    y += 5;
    var imL = im && [im.imza, im.kase].filter(Boolean); if (imL && imL.length) { var bw = 28; imL.forEach(function (f, i) { var sc = Math.min(bw / f.w, 15 / f.h), w = f.w * sc, h = f.h * sc; doc.addImage(f.u8, f.t === 'png' ? 'PNG' : 'JPEG', 138 + i * (bw + 2) + (bw - w) / 2, y + (15 - h) / 2, w, h); }); }
    y += 17; doc.setFont('SF', 'bold'); doc.setFontSize(8.5); doc.text('TESİS YETKİLİSİ', 58, y, { align: 'center' }); doc.text('YG İŞLETME SORUMLUSU', 150, y, { align: 'center' });
    doc.setFont('SF', 'normal'); doc.setFontSize(8); doc.text('Adı Soyadı, Kaşe, İmza', 58, y + 4.5, { align: 'center' }); doc.text('Adı Soyadı, EMO Sicil No, İmza', 150, y + 4.5, { align: 'center' });
    pdfSon(doc, fotolar, M, false);
    return Promise.resolve(new Uint8Array(doc.output('arraybuffer')));
  }
  function pdfUret(id, R, fotolar, im) {
    var tpl = SB[id], J = window.jspdf;
    if (!J || !J.jsPDF) return Promise.reject(new Error('PDF kitaplığı yüklenemedi (çevrimdışı olabilir)'));
    if (YG_BASLIK[id]) return pdfYg(id, R, fotolar, im);
    var doc = new J.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    doc.addFileToVFS('TS.ttf', FONT.reg); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT.bold); doc.addFont('TSB.ttf', 'TS', 'bold');
    doc.setFont('TS', 'bold'); doc.setFontSize(10); doc.text(tpl.ad.toLocaleUpperCase('tr') + ' — PERİYODİK KONTROL RAPORU', 105, 9, { align: 'center', maxWidth: 190 });
    var y = 18, M = 8, GEN = 194, IM = imzaHucreleri(tpl), imzaVar = im && (im.imza || im.kase);
    function pdfParagraf(baslik, metin, sonuc) {   // tablo dışı başlık/metin blokları (kusur açıklamaları, notlar, sonuç cümlesi)
      var satirlar = [];
      if (baslik) satirlar.push([baslik, true]);
      if (metin) doc.setFont('TS', 'normal'), doc.setFontSize(8), String(metin).split('\n').forEach(function (ln) { doc.splitTextToSize(ln, GEN).forEach(function (x) { satirlar.push([x, false]); }); });
      if (y + satirlar.length * 3.6 > 282) { doc.addPage(); y = 12; }
      satirlar.forEach(function (q) { doc.setFont('TS', q[1] ? 'bold' : 'normal'); doc.setFontSize(q[1] ? 8.5 : 8); doc.text(q[0], M, y + 3); y += 3.8; });
      y += 1.5;
    }
    tpl.ogeler.forEach(function (o) {
      if (o.t === 'p') {
        if (/^\s*\d+\.\s*KUSUR AÇIKLAMALARI/.test(o.m)) { if (!kusurHucre(tpl)) pdfParagraf(o.m, R.v.kusur, false); }
        else if (/^\s*\d+\.\s*NOTLAR/.test(o.m)) { if (R.v.notlar) pdfParagraf(o.m, R.v.notlar, false); }
        else if (SONUC_RE.test(o.m)) { var sm = sonucMetni(tpl, R, o.m); if (sm) pdfParagraf('', sm, true); }
        return;
      }
      if (o.t !== 'tbl') return;
      var top = o.grid.reduce(function (s, x) { return s + x; }, 0) || 1, cs = {};
      o.grid.forEach(function (w, i) { cs[i] = { cellWidth: GEN * w / top }; });
      var body = satirListesi(o, R).map(function (e) {
        var sat = [], r = e.row, ri = e.id;
        r.forEach(function (h) {
          if (h.k === 'cont') return;
          var k = anah(o.i, ri, h.c), c = { colSpan: h.span, rowSpan: h.rs };
          if (h.k === 'etiket') { c.content = sonucMetni(tpl, R, h.x); c.styles = { fillColor: [232, 238, 244], fontStyle: 'bold' }; }
          else if (h.k === 'alan') { var od = otoDeger(o, R, e, h); c.content = od != null ? od : String(R.v[k] || ''); if (h.dg) c.styles = { halign: 'center', fontStyle: 'bold', fontSize: 9 }; if (imzaVar && IM[k]) { c.imzaK = 1; c.styles = { minCellHeight: 16 }; } }
          else { var sec = R.s[k] || []; c.content = h.o.map(function (x, oi) { var dv = R.v[k + '#' + oi]; return (sec.indexOf(oi) >= 0 ? '(X) ' : '( ) ') + (dv ? x.e.replace(NOKTA_RE, dv) : x.e); }).join('\n'); }
          sat.push(c);
        });
        return sat;
      });
      doc.autoTable({ body: body, startY: y, margin: { left: M, right: M }, theme: 'grid', tableWidth: GEN, columnStyles: cs, styles: { font: 'TS', fontSize: 6.5, cellPadding: 0.9, lineWidth: 0.1, lineColor: [110, 110, 110], overflow: 'linebreak', valign: 'middle' },
        didDrawCell: function (d) {
          if (d.section !== 'body' || !d.cell.raw || !d.cell.raw.imzaK) return;
          var L = [im.imza, im.kase].filter(Boolean), bw = (d.cell.width - 2) / L.length;
          L.forEach(function (f, i) { var sc = Math.min(bw / f.w, (d.cell.height - 2) / f.h), w = f.w * sc, h = f.h * sc; doc.addImage(f.u8, f.t === 'png' ? 'PNG' : 'JPEG', d.cell.x + 1 + i * bw + (bw - w) / 2, d.cell.y + 1 + (d.cell.height - 2 - h) / 2, w, h); });
        } });
      y = doc.lastAutoTable.finalY + 3;
      if (y > 275) { doc.addPage(); y = 12; }
    });
    pdfSon(doc, fotolar, M, true);
    return Promise.resolve(new Uint8Array(doc.output('arraybuffer')));
  }



  /* ---------------------------------------------------------------- hesaba bağlı depo ile eşitleme (cihazlar arası; veri yalnız kullanıcının kendi alanında) */
  var BULUT = { rc: null, hazir: false, gonderilen: {}, fotoVar: {}, zaman: null, gelen: 0, durum: '' };
  var APP_URL = 'https://claude.ai/artifact/PTJC9yWnMhr6oqo93WtcLa';
  function temiz(R) { var o = {}; Object.keys(R).forEach(function (k) { if (k.charAt(0) !== '_') o[k] = R[k]; }); return o; }
  function bulutBaslat() {
    var c = window.claude; if (!c || !c.use) return;
    Promise.all([c.use('db'), c.use('user')]).then(function (r) {
      if (!r[0] || !r[1]) return;
      return r[1].id().then(function (uid) {
        BULUT.rc = r[0].collection('data/users/' + uid).doc('_rapor').collection('d'); BULUT.hazir = true; BULUT.durum = 'bağlandı';
        BULUT.rc.onSnapshot(bulutAl, function () { BULUT.durum = 'okunamadı'; });
        bulutPlan(0);
      });
    }).catch(function () { BULUT.durum = 'yok'; });
  }
  function bulutPlan(gec) { if (!BULUT.hazir) return; clearTimeout(BULUT.zaman); BULUT.zaman = setTimeout(bulutEsitle, gec == null ? 900 : gec); }
  function parcala(str, n) { var l = []; for (var i = 0; i < str.length; i += n) l.push(str.slice(i, i + n)); return l; }
  function u8b64(u) { var s = '', k = 0x8000; for (var i = 0; i < u.length; i += k) s += String.fromCharCode.apply(null, u.subarray(i, i + k)); return btoa(s); }
  function bulutFotoYaz(id) {
    if (BULUT.fotoVar[id]) return Promise.resolve();
    return fotoOku(id).then(function (v) {
      if (!v) return; var parca = parcala(u8b64(v.u8), 150000), isler = [BULUT.rc.doc('fm_' + id).set({ n: parca.length, w: v.w, h: v.h, t: v.t || 'jpg' })];
      parca.forEach(function (p, i) { isler.push(BULUT.rc.doc('f_' + id + '_' + i).set({ v: p })); });
      return Promise.all(isler).then(function () { BULUT.fotoVar[id] = 1; });
    });
  }
  function bulutFotoOku(id) {
    if (!BULUT.hazir) return Promise.resolve(null);
    return BULUT.rc.doc('fm_' + id).get().then(function (m) {
      if (!m || !m.exists) return null; var md = m.data(), l = [];
      for (var i = 0; i < md.n; i++) l.push(BULUT.rc.doc('f_' + id + '_' + i).get().then(function (d) { return d.exists ? d.data().v : ''; }));
      return Promise.all(l).then(function (p) { var u = b64(p.join('')); return { u8: u, w: md.w, h: md.h, t: md.t }; });
    }).catch(function () { return null; });
  }
  function bulutFotoSil(id) {
    if (!BULUT.hazir) return; BULUT.rc.doc('fm_' + id).get().then(function (m) { if (!m || !m.exists) return; var n = m.data().n, l = [BULUT.rc.doc('fm_' + id).delete()]; for (var i = 0; i < n; i++) l.push(BULUT.rc.doc('f_' + id + '_' + i).delete()); delete BULUT.fotoVar[id]; return Promise.all(l); }).catch(function () {});
  }
  function fotoKimlikleri(R) { return (R.fo || []).map(function (f) { return f.id; }).concat(R.imza ? [R.imza.id] : [], R.kase ? [R.kase.id] : []); }
  function bulutEsitle() {
    if (!BULUT.hazir) return; var isler = [];
    Object.keys(DB.raporlar).forEach(function (id) {
      var R = DB.raporlar[id]; if (DB.silinen[id]) return;
      fotoKimlikleri(R).forEach(function (f) { isler.push(bulutFotoYaz(f)); });
      if (BULUT.gonderilen[id] !== R.g) { var g = R.g; isler.push(BULUT.rc.doc('r_' + id).set({ g: g, v: JSON.stringify(temiz(R)) }).then(function () { BULUT.gonderilen[id] = g; })); }
    });
    Object.keys(DB.silinen).forEach(function (id) { if (BULUT.gonderilen['_s' + id]) return; isler.push(BULUT.rc.doc('r_' + id).delete().then(function () { BULUT.gonderilen['_s' + id] = 1; })); });
    var ay = JSON.stringify({ profil: DB.profil, cihazlar: DB.cihazlar, tesisler: DB.tesisler, silinen: DB.silinen, imzam: DB.imzam || null, ayar: DB.ayar });
    if (BULUT.ayar !== ay) isler.push(BULUT.rc.doc('ayar').set({ v: ay }).then(function () { BULUT.ayar = ay; }));
    Promise.all(isler).then(function () { BULUT.durum = 'eşitlendi'; bulutDurumYaz(); }, function (e) { BULUT.durum = 'hata: ' + (e && e.message || ''); bulutDurumYaz(); });
  }
  function bulutAl(snap) {
    var degisti = false;
    snap.docs.forEach(function (d) {
      var id = d.id, v = d.data(); if (!v) return;
      if (id === 'ayar') {
        try {
          var a = JSON.parse(v.v), yerelAy = JSON.stringify({ profil: DB.profil, cihazlar: DB.cihazlar, tesisler: DB.tesisler, silinen: DB.silinen, imzam: DB.imzam || null, ayar: DB.ayar });
          if (BULUT.ayar === v.v) return; BULUT.ayar = v.v;
          Object.keys(a.silinen || {}).forEach(function (k) { if (!DB.silinen[k]) { DB.silinen[k] = a.silinen[k]; if (DB.raporlar[k]) { delete DB.raporlar[k]; degisti = true; } } });
          Object.keys(a.tesisler || {}).forEach(function (k) { var u = a.tesisler[k], y = DB.tesisler[k]; if (!y || (u.g || 0) > (y.g || 0)) { DB.tesisler[k] = u; degisti = true; } });
          Object.keys(a.profil || {}).forEach(function (k) { if (DB.profil[k] == null) { DB.profil[k] = a.profil[k]; degisti = true; } });
          (a.cihazlar || []).forEach(function (c) { if (!DB.cihazlar.some(function (x) { return x.ad === c.ad && x.seri === c.seri; })) { DB.cihazlar.push(c); degisti = true; } });
          if (a.imzam && !DB.imzam) { DB.imzam = a.imzam; degisti = true; }
          Object.keys(a.ayar || {}).forEach(function (k) { if (DB.ayar[k] == null) { DB.ayar[k] = a.ayar[k]; degisti = true; } });
          if (JSON.stringify({ profil: DB.profil, cihazlar: DB.cihazlar, tesisler: DB.tesisler, silinen: DB.silinen, imzam: DB.imzam || null, ayar: DB.ayar }) !== v.v) bulutPlan();   // yerel ek var: geri gönder
        } catch (e) {}
        return;
      }
      var m = /^r_(.+)$/.exec(id); if (!m) return;
      var rid = m[1]; if (DB.silinen[rid]) return;
      var yerel = DB.raporlar[rid];
      if (!yerel || (v.g || 0) > (yerel.g || 0)) { try { DB.raporlar[rid] = JSON.parse(v.v); BULUT.gonderilen[rid] = v.g; degisti = true; if (AKTIF && AKTIF.rid === rid && !yerel) {} } catch (e) {} }
      else BULUT.gonderilen[rid] = BULUT.gonderilen[rid] || (yerel.g === v.g ? v.g : undefined);
    });
    if (degisti) { try { localStorage.setItem(DEPO, JSON.stringify(DB)); } catch (e) {} if (KOK && !KOK.hidden && !AKTIF) { if (TESIS_AKTIF && DB.tesisler[TESIS_AKTIF]) tesisSayfa(TESIS_AKTIF); else liste(); } }
    BULUT.gelen++; bulutDurumYaz(); if (BEKLEYEN_KOD) kodlaAc(BEKLEYEN_KOD, true);
  }
  function bulutDurumYaz() { var e = document.getElementById('rpBulut'); if (e) e.textContent = BULUT.hazir ? '☁ ' + (BULUT.durum || 'bağlı') : '⌂ Yalnız bu cihaz'; }

  /* ---------------------------------------------------------------- tesis kodu, QR, tesis sayfası, QR okuma */
  var TESIS_AKTIF = null, BEKLEYEN_KOD = null;
  function kodUret() { var h = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', k; do { k = ''; for (var i = 0; i < 6; i++) k += h.charAt(Math.floor(Math.random() * h.length)); } while (Object.keys(DB.tesisler).some(function (t) { return DB.tesisler[t].kod === k; })); return k; }
  function tesisEkle(ad) { var id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4); DB.tesisler[id] = { id: id, ad: ad, kod: kodUret(), g: Date.now() }; kaydet(); return id; }
  function tesisKod(t) { if (!t.kod) { t.kod = kodUret(); t.g = Date.now(); kaydet(); } return t.kod; }
  function uygUrl() { return String(DB.ayar.url || APP_URL).replace(/#.*$/, ''); }
  function qrMetin(t) { return uygUrl() + '#t=' + tesisKod(t); }
  function qrCanvas(metin, px) {
    var q = qrcode(0, 'M'); q.addData(metin); q.make(); var n = q.getModuleCount(), h = Math.max(3, Math.floor(px / (n + 8))), c = document.createElement('canvas'); c.width = c.height = h * (n + 8);
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect((k + 4) * h, (r + 4) * h, h, h);
    return c;
  }
  function kodCoz(m) { var t = /[#?&]t=([A-Za-z0-9]{4,12})/.exec(String(m || '')); if (t) return t[1].toUpperCase(); t = /^\s*([A-Za-z0-9]{4,12})\s*$/.exec(String(m || '')); return t ? t[1].toUpperCase() : null; }
  function tesisBulKod(kod) { var l = Object.keys(DB.tesisler).filter(function (k) { return DB.tesisler[k].kod === kod; }); return l[0] || null; }
  function kodlaAc(kod, devam) {
    var id = tesisBulKod(kod);
    if (id) { BEKLEYEN_KOD = null; ac(); tesisSayfa(id); return true; }
    if (!devam) { BEKLEYEN_KOD = kod; ac(); GOV.innerHTML = ''; UST.innerHTML = ''; UST.appendChild(dugme('← Raporlar', function () { BEKLEYEN_KOD = null; liste(); })); UST.appendChild(el('h2', { text: 'Tesis aranıyor: ' + kod })); GOV.appendChild(el('p', { text: BULUT.hazir ? 'Kayıtlı tesisler eşitleniyor…' : 'Bu tesis bu cihazda kayıtlı değil. Hesap deposuna bağlanılamadı; tesis başka cihazda kayıtlı olabilir.' })); setTimeout(function () { if (BEKLEYEN_KOD === kod) { BEKLEYEN_KOD = null; if (!tesisBulKod(kod)) { GOV.innerHTML = ''; GOV.appendChild(el('p', { class: 'rp-uyari', text: kod + ' kodlu tesis bulunamadı. Tesis başka hesapta veya cihazda kayıtlı olabilir.' })); } } }, 9000); }
    return false;
  }
  function qrModal(tid) {
    var t = DB.tesisler[tid], ov = el('div', { style: 'position:fixed;inset:0;z-index:2147483100;background:rgba(10,20,30,.55);display:flex;align-items:center;justify-content:center;padding:10px' });
    var kart = el('div', { style: 'background:var(--panel,#fff);color:inherit;border-radius:12px;padding:16px;width:min(420px,100%);display:flex;flex-direction:column;gap:8px;align-items:center;max-height:96vh;overflow:auto' });
    var metin = qrMetin(t), cv = qrCanvas(metin, 280); cv.style.cssText = 'width:min(280px,100%);height:auto;image-rendering:pixelated;border:1px solid var(--kenar,#ccd)'; cv.id = 'rpQr';
    kart.appendChild(el('b', { text: t.ad })); kart.appendChild(cv); kart.appendChild(el('div', { style: 'font:700 20px monospace;letter-spacing:2px', text: tesisKod(t) }));
    kart.appendChild(el('p', { class: 'rp-not', style: 'text-align:center;word-break:break-all', text: metin }));
    kart.appendChild(el('p', { class: 'rp-not', style: 'text-align:center', text: 'QR yalnızca bağlantı ve tesis kodunu içerir; rapor verisi içermez. Açmak için sizin hesabınızla giriş gerekir.' }));
    var bk = el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;justify-content:center' });
    bk.appendChild(dugme('PNG indir', function () { cv.toBlob(function (b) { b.arrayBuffer().then(function (a) { dosyaKaydet('QR_' + tesisKod(t) + '.png', new Uint8Array(a)); }); }); }));
    bk.appendChild(dugme('PDF etiket (A6)', function () { etiketPdf(t, cv).then(function (u) { dosyaKaydet('QR_Etiket_' + tesisKod(t) + '.pdf', u); }, function (e) { bildir(e.message); }); }, true));
    bk.appendChild(dugme('Uygulama bağlantısı', function () { sor('Uygulama bağlantısı', [{ e: 'QR’ın açacağı uygulama bağlantısı:', d: uygUrl() }], function (v) { DB.ayar.url = v[0].trim(); kaydet(); ov.remove(); qrModal(tid); }); }));
    bk.appendChild(dugme('Kapat', function () { ov.remove(); }));
    kart.appendChild(bk); ov.appendChild(kart); document.body.appendChild(ov);
  }
  function etiketPdf(t, cv) {
    var J = window.jspdf; if (!J || !J.jsPDF) return Promise.reject(new Error('PDF kitaplığı yüklenemedi (çevrimdışı olabilir)'));
    var doc = new J.jsPDF({ unit: 'mm', format: 'a6', orientation: 'portrait' });
    doc.addFileToVFS('TS.ttf', FONT.reg); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT.bold); doc.addFont('TSB.ttf', 'TS', 'bold');
    doc.setFont('TS', 'bold'); doc.setFontSize(12); doc.text('PERİYODİK KONTROL — TESİS KİMLİĞİ', 52.5, 12, { align: 'center', maxWidth: 95 });
    doc.addImage(cv.toDataURL('image/png'), 'PNG', 17.5, 20, 70, 70);
    doc.setFontSize(16); doc.text(tesisKod(t), 52.5, 100, { align: 'center' });
    doc.setFont('TS', 'normal'); doc.setFontSize(10); doc.text(t.ad, 52.5, 110, { align: 'center', maxWidth: 90 });
    doc.setFontSize(7); doc.text('Okutunca BEY PROJE’de bu tesisin kayıtları açılır (hesap girişi gerekir).', 52.5, 140, { align: 'center', maxWidth: 90 });
    return Promise.resolve(new Uint8Array(doc.output('arraybuffer')));
  }
  function taraModal() {
    var ov = el('div', { style: 'position:fixed;inset:0;z-index:2147483100;background:rgba(10,20,30,.6);display:flex;align-items:center;justify-content:center;padding:10px' });
    var kart = el('div', { style: 'background:var(--panel,#fff);color:inherit;border-radius:12px;padding:14px;width:min(460px,100%);display:flex;flex-direction:column;gap:8px' }), akim = null, dur = false;
    function kapa() { dur = true; if (akim) akim.getTracks().forEach(function (x) { x.stop(); }); ov.remove(); }
    kart.appendChild(el('b', { text: 'Tesis QR’ını okutun veya kodu yazın' }));
    var vd = el('video', { playsinline: '', muted: '' }); vd.style.cssText = 'width:100%;border-radius:8px;background:#000;max-height:50vh'; kart.appendChild(vd);
    var d = el('p', { class: 'rp-not', id: 'rpTaraDurum', text: '' }); kart.appendChild(d);
    var inp = el('input', { type: 'text', id: 'rpKodGir', placeholder: 'Tesis kodu (örn. K7M2QX)', 'aria-label': 'Tesis kodu' }); inp.style.cssText = 'font:inherit;padding:8px;border:1px solid var(--kenar,#c5ccd3);border-radius:6px;text-transform:uppercase';
    var bk = el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap' });
    bk.appendChild(dugme('Aç', function () { var k = kodCoz(inp.value); if (!k) { d.textContent = 'Geçerli bir kod veya QR bağlantısı yazın.'; return; } kapa(); kodlaAc(k); }, true)); bk.appendChild(dugme('Kapat', kapa));
    kart.appendChild(inp); kart.appendChild(bk); ov.appendChild(kart); document.body.appendChild(ov);
    if (!window.BarcodeDetector || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { vd.style.display = 'none'; d.textContent = 'Bu tarayıcı uygulama içinden QR okumayı desteklemiyor. Telefonun kamerasıyla QR’ı okutun veya kodu yazın.'; return; }
    var det; try { det = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { vd.style.display = 'none'; d.textContent = 'QR okuyucu başlatılamadı; kodu yazın.'; return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (s) {
      akim = s; vd.srcObject = s; vd.play(); d.textContent = 'QR’ı kameraya gösterin…';
      (function dong() { if (dur) return; det.detect(vd).then(function (r) { var k = r && r[0] && kodCoz(r[0].rawValue); if (k) { kapa(); kodlaAc(k); } else setTimeout(dong, 300); }, function () { setTimeout(dong, 500); }); })();
    }, function () { vd.style.display = 'none'; d.textContent = 'Kamera izni verilmedi; kodu yazın.'; });
  }
  function tesisSayfa(tid) {
    var t = DB.tesisler[tid]; if (!t) { liste(); return; } TESIS_AKTIF = tid; AKTIF = null; BEKLEYEN_KOD = null; UST.innerHTML = ''; GOV.innerHTML = '';
    UST.appendChild(dugme('← Raporlar', function () { TESIS_AKTIF = null; liste(); }));
    var ad = el('input', { type: 'text', value: t.ad, 'aria-label': 'Tesis adı' }); ad.style.cssText = 'flex:1;min-width:200px;font:700 15px inherit;padding:6px 8px;border:1px solid var(--kenar,#c5ccd3);border-radius:6px;background:var(--panel-2,#fff);color:inherit';
    ad.addEventListener('input', function () { t.ad = ad.value; t.g = Date.now(); kaydetGec(); }); UST.appendChild(ad);
    UST.appendChild(el('span', { class: 'rp-not', id: 'rpTesisKod', text: 'Kod: ' + tesisKod(t) }));
    UST.appendChild(dugme('QR etiketi', function () { qrModal(tid); }, true));
    var kay = Object.keys(DB.raporlar).map(function (k) { return DB.raporlar[k]; }).filter(function (R) { return R.tesis === tid; }).sort(function (a, b) { return b.g - a.g; });
    GOV.appendChild(el('div', { class: 'rp-bolum', text: 'Bu tesisin raporları (' + kay.length + ')' }));
    var iz = el('div', { class: 'rp-izgara' });
    kay.forEach(function (R) { var d = durum(SB[R.tpl], R), k = el('button', { type: 'button', class: 'rp-kart' }, [el('b', { text: R.baslik || SB[R.tpl].ad }), el('span', { text: SB[R.tpl].ad + ' · %' + (d.gerekli ? Math.round(100 * d.tamam / d.gerekli) : 0) + ' dolu · ' + new Date(R.g).toLocaleDateString('tr-TR') })]); k.addEventListener('click', function () { duzenle(R.id); }); iz.appendChild(k); });
    if (!kay.length) iz.appendChild(el('p', { class: 'rp-not', text: 'Henüz rapor yok.' })); GOV.appendChild(iz);
    GOV.appendChild(el('div', { class: 'rp-bolum', text: 'Bu tesis için yeni rapor (geçen yılın kimlik bilgileri otomatik dolar)' }));
    var iz2 = el('div', { class: 'rp-izgara' });
    SIRA.forEach(function (id) { if (!SB[id]) return; var k = el('button', { type: 'button', class: 'rp-kart', 'data-tpl-tesis': id }, [el('b', { text: SB[id].ad })]); k.addEventListener('click', function () { yeni(id, tid); }); iz2.appendChild(k); }); GOV.appendChild(iz2);
  }

  /* ---------------------------------------------------------------- tesis kaydı, geçen yıldan doldurma, tutarsızlık denetimi */
  var KIMLIK = /firma|adres|sgk|isg|sicil|yetkili|enerji sağlayan|şebeke tipi|topraklayıcı tipi|yapı cinsi|tesis|abone|sözleşme|işletme|ünvan|unvan/i, KIMLIK_HAR = /rapor|tarih|başlangıç|bitiş|bir sonraki|numara/i;
  function kimlikMi(h) { var e = (h.l || '') + ' ' + (h.b || ''); return KIMLIK.test(e) && !KIMLIK_HAR.test(e); }
  function oncekiRapor(R) {
    if (!R.tesis) return null;
    var l = Object.keys(DB.raporlar).map(function (k) { return DB.raporlar[k]; }).filter(function (x) { return x.id !== R.id && x.tesis === R.tesis && x.tpl === R.tpl; }).sort(function (a, b) { return b.g - a.g; });
    return l[0] || null;
  }
  function gecenYildanDoldur(R) {   // yalnız kimlik alanları (firma, adres, şebeke tipi...) ve yalnız boş olanlar; ölçümler ve tarihler ASLA taşınmaz
    var P = oncekiRapor(R); if (!P) return 0; var n = 0;
    alanlar(SB[R.tpl]).forEach(function (a) {
      if (!kimlikMi(a.h)) return;
      if (a.tur === 'alan' && !String(R.v[a.k] || '').trim() && String(P.v[a.k] || '').trim()) { R.v[a.k] = P.v[a.k]; n++; }
      else if (a.tur === 'sec' && !(R.s[a.k] || []).length && (P.s[a.k] || []).length) { R.s[a.k] = P.s[a.k].slice(); n++; }
    });
    return n;
  }
  function gecenYilMetni(P, a) {
    if (!P) return '';
    if (a.tur === 'alan') return String(P.v[a.k] || '').trim();
    return (P.s[a.k] || []).map(function (i) { return a.h.o[i] && a.h.o[i].e; }).filter(Boolean).join(', ');
  }
  /* Tutarsızlıklar: engellemez, uyarır. Sınır değerleri yok; yalnız tarih ve cihaz mantığı. */
  function tutarsizliklar(tpl, R) {
    var U = [], L = alanlar(tpl).filter(function (a) { return a.tur === 'alan'; });
    function bul(re) { return L.filter(function (a) { return re.test(norm((a.h.l || '') + ' ' + (a.h.b || ''))); }); }
    function deg(a) { return String(R.v[a.k] || '').trim(); }
    var rt = bul(/^rapor tarihi/)[0], raporT = rt && tarihCoz(deg(rt)), ref = raporT || new Date();
    L.forEach(function (a) {
      var et = norm((a.h.l || '') + ' ' + (a.h.b || '')), v = deg(a);
      if (!/tarih/.test(et) || !v || v === '—' || v === '-') return;
      if (!tarihCoz(v)) U.push({ k: a.k, m: '“' + (a.h.l || a.h.b) + '” tarih biçiminde değil (gg.aa.yyyy): ' + v });
    });
    bul(/kalibrasyon geçerlilik tarihi/).forEach(function (g) {
      var gt = tarihCoz(deg(g)); if (!gt) return;
      if (gt < ref) U.push({ k: g.k, m: 'Ölçüm cihazının kalibrasyon geçerlilik tarihi (' + deg(g) + ') ' + (raporT ? 'rapor tarihinden' : 'bugünden') + ' önce: süresi dolmuş cihazla ölçüm yapılmış görünüyor.' });
      var ks = L.filter(function (a) { return a.ti === g.ti && a.ri === g.ri - 1 && /kalibrasyon tarihi/.test(norm(a.h.l)) && a.h.g === g.h.g; })[0] || L.filter(function (a) { return a.ti === g.ti && /kalibrasyon tarihi/.test(norm(a.h.l)) && a.h.g === g.h.g && a.ri < g.ri; }).pop();
      var kt = ks && tarihCoz(deg(ks)); if (kt && kt > gt) U.push({ k: g.k, m: 'Kalibrasyon tarihi (' + deg(ks) + ') geçerlilik tarihinden (' + deg(g) + ') sonra.' });
    });
    var bas = bul(/başlangıç/)[0], bit = bul(/bitiş/)[0], bs = bas && tarihCoz(deg(bas)), bt = bit && tarihCoz(deg(bit));
    if (bs && bt && bs > bt) U.push({ k: bit.k, m: 'Kontrol bitiş tarihi başlangıç tarihinden önce.' });
    if (raporT && bt && raporT < bt) U.push({ k: rt.k, m: 'Rapor tarihi kontrol bitiş tarihinden önce.' });
    var sn = bul(/bir sonraki/)[0], snt = sn && tarihCoz(deg(sn)); if (snt && raporT && snt <= raporT) U.push({ k: sn.k, m: 'Bir sonraki periyodik kontrol tarihi rapor tarihinden önce veya aynı gün.' });
    return U;
  }

  /* ---------------------------------------------------------------- DOCX yazıcı */
  function ns(d, ad) { return d.createElementNS(W, 'w:' + ad); }
  function dogru(n, ad) { var r = []; for (var c = n.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && c.localName === ad && c.namespaceURI === W) r.push(c); return r; }
  function metinYaz(d, p, deger) {
    var ppr = dogru(p, 'pPr')[0], rpr0 = ppr && dogru(ppr, 'rPr')[0];
    var satirlar = String(deger).split(/\r?\n/);
    var r = ns(d, 'r');
    if (rpr0) { var rp = rpr0.cloneNode(true); ['ins', 'del', 'rPrChange'].forEach(function (x) { dogru(rp, x).forEach(function (y) { rp.removeChild(y); }); }); r.appendChild(rp); }
    satirlar.forEach(function (s, i) { if (i) r.appendChild(ns(d, 'br')); var t = ns(d, 't'); t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve'); t.textContent = s; r.appendChild(t); });
    p.appendChild(r);
  }
  function isaretBicim(d, tc, p) {   // ✓/✗ sütunlarındaki X: hücrede yatay-dikey ortalı, kalın, biraz büyük
    var ppr = dogru(p, 'pPr')[0]; if (!ppr) { ppr = ns(d, 'pPr'); p.insertBefore(ppr, p.firstChild); }
    dogru(ppr, 'jc').forEach(function (x) { ppr.removeChild(x); }); var jc = ns(d, 'jc'); jc.setAttributeNS(W, 'w:val', 'center'); ppr.appendChild(jc);
    dogru(p, 'r').forEach(function (r) { kalin(d, r); var rp = dogru(r, 'rPr')[0]; ['sz', 'szCs'].forEach(function (n) { dogru(rp, n).forEach(function (x) { rp.removeChild(x); }); var z = ns(d, n); z.setAttributeNS(W, 'w:val', '24'); rp.appendChild(z); }); });
    var tcp = dogru(tc, 'tcPr')[0]; if (!tcp) { tcp = ns(d, 'tcPr'); tc.insertBefore(tcp, tc.firstChild); }
    dogru(tcp, 'vAlign').forEach(function (x) { tcp.removeChild(x); }); var va = ns(d, 'vAlign'); va.setAttributeNS(W, 'w:val', 'center'); tcp.appendChild(va);
  }
  function kalin(d, run) { var rp = dogru(run, 'rPr')[0]; if (!rp) { rp = ns(d, 'rPr'); run.insertBefore(rp, run.firstChild); } if (!dogru(rp, 'b').length) rp.insertBefore(ns(d, 'b'), rp.firstChild); }
  function koyuMadde(d, num, numId) {        // içi boş madde işareti numId → dolu (●) kopya numId; önbellekli
    var kok = num.documentElement; if (!num._k) num._k = {};
    if (num._k[numId]) return num._k[numId];
    var nn = dogru(kok, 'num').filter(function (n) { return n.getAttributeNS(W, 'numId') === numId; })[0]; if (!nn) return numId;
    var absId = dogru(nn, 'abstractNumId')[0].getAttributeNS(W, 'val');
    var ab = dogru(kok, 'abstractNum').filter(function (a) { return a.getAttributeNS(W, 'abstractNumId') === absId; })[0];
    var enb = 0; dogru(kok, 'abstractNum').forEach(function (a) { enb = Math.max(enb, +a.getAttributeNS(W, 'abstractNumId') || 0); });
    var ennum = 0; dogru(kok, 'num').forEach(function (a) { ennum = Math.max(ennum, +a.getAttributeNS(W, 'numId') || 0); });
    var yAb = ab.cloneNode(true); yAb.setAttributeNS(W, 'w:abstractNumId', String(enb + 1));
    dogru(yAb, 'nsid').forEach(function (x) { yAb.removeChild(x); }); dogru(yAb, 'tmpl').forEach(function (x) { yAb.removeChild(x); });
    dogru(yAb, 'lvl').forEach(function (l) {
      var lt = dogru(l, 'lvlText')[0]; if (lt && (lt.getAttributeNS(W, 'val') === 'o' || lt.getAttributeNS(W, 'val') === '○')) {
        lt.setAttributeNS(W, 'w:val', '●');
        var rp = dogru(l, 'rPr')[0]; if (rp) { dogru(rp, 'rFonts').forEach(function (x) { rp.removeChild(x); }); var rf = ns(d, 'rFonts'); ['ascii', 'hAnsi', 'cs'].forEach(function (a) { rf.setAttributeNS(W, 'w:' + a, 'Arial'); }); rp.insertBefore(rf, rp.firstChild); }
      }
    });
    var ilkAb = dogru(kok, 'abstractNum')[0]; kok.insertBefore(yAb, dogru(kok, 'num')[0] || null);
    var yNum = nn.cloneNode(true); yNum.setAttributeNS(W, 'w:numId', String(ennum + 1)); dogru(yNum, 'abstractNumId')[0].setAttributeNS(W, 'w:val', String(enb + 1));
    dogru(yNum, 'lvlOverride').forEach(function (x) { yNum.removeChild(x); });
    kok.appendChild(yNum); num._k[numId] = String(ennum + 1); return num._k[numId];
  }
  function docxUret(id, R, fotolar, im) {                 // → Promise<Uint8Array>
    var tpl = SB[id]; if (!tpl) return Promise.reject(new Error('Şablon yok: ' + id));
    return zipOku(b64(tpl.docx)).then(function (dosyalar) {
      var P = new DOMParser(), S = new XMLSerializer(), pre = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
      var doc = dosyalar.filter(function (f) { return f.ad === 'word/document.xml'; })[0];
      var numF = dosyalar.filter(function (f) { return f.ad === 'word/numbering.xml'; })[0];
      var d = P.parseFromString(new TextDecoder().decode(doc.veri), 'application/xml');
      var num = numF ? P.parseFromString(new TextDecoder().decode(numF.veri), 'application/xml') : null;
      var govde = dogru(d.documentElement, 'body')[0], tbls = dogru(govde, 'tbl'), gc = gorselCtx(dosyalar);
      var satirEl = {};
      tablolar(tpl).forEach(function (t) {
        var tbl = tbls[t.i]; if (!tbl) return; var trs = dogru(tbl, 'tr');
        trs.forEach(function (tr, i) { satirEl[t.i + '|' + i] = tr; });
        bloklarBul(t).forEach(function (b) {
          var ids = R.bl && R.bl[t.i + '.' + b.bs]; if (!ids) return; var tut = {}, prev = null;
          ids.forEach(function (x) { tut[x] = 1; });
          for (var i = b.bs; i <= b.be; i++) if (!tut[i] && trs[i].parentNode) tbl.removeChild(trs[i]);
          ids.forEach(function (id) {
            var e;
            if (typeof id === 'number') e = trs[id];
            else { e = trs[b.be].cloneNode(true); var at = prev ? prev.nextSibling : (b.bs > 0 ? trs[b.bs - 1].nextSibling : dogru(tbl, 'tr')[0] || null); tbl.insertBefore(e, at); }
            satirEl[t.i + '|' + id] = e; prev = e;
          });
        });
      });
      var otoNoMap = {};
      tablolar(tpl).forEach(function (t) { satirListesi(t, R).forEach(function (e) { if (e.blok && satirIcerik(t, R, e)) otoNoMap[t.i + '|' + e.id] = String(e.sira); }); });
      if (R.v.diger && YG_BASLIK[tpl.id]) {   // "Diğer:" paragrafının sonuna yazı
        var dp = dogru(govde, 'p').filter(function (p) { return /^\s*Diğer\s*:/.test(p.textContent); })[0];
        if (dp) { var dr = dogru(dp, 'r'), son = dr[dr.length - 1], rp0 = son && dogru(son, 'rPr')[0]; metinYaz(d, dp, ' ' + R.v.diger); if (rp0) { var yr = dogru(dp, 'r'); var nr = yr[yr.length - 1], ex = dogru(nr, 'rPr')[0]; if (ex) nr.removeChild(ex); nr.insertBefore(rp0.cloneNode(true), nr.firstChild); } }
      }
      // Bu şablonlarda başlıklar ve mavi kutular yüzen şekillerdir; yazı, başlığın bağlı olduğu paragrafın altına akış içinde eklenir.
      // Notlar, kusur metninin altına “Notlar:” ön ekiyle yazılır (NOTLAR kutusunun içine yazmak yüksekliği sabit olduğu için taşar).
      if (!kusurHucre(tpl)) { var kn = [R.v.kusur, R.v.notlar ? 'Notlar: ' + R.v.notlar : ''].filter(Boolean).join('\n'); wordBaslikAltina(d, govde, /^\d+\.\s*KUSUR AÇIKLAMALARI/, kn); }
      alanlar(tpl, R).forEach(function (a) {
        var tr = satirEl[a.ti + '|' + a.rid], tc = tr && dogru(tr, 'tc')[a.c]; if (!tc) return;
        if (a.oto) { var no = otoNoMap[a.ti + '|' + a.rid]; if (no) metinYaz(d, dogru(tc, 'p')[0] || tc.appendChild(ns(d, 'p')), no); return; }
        if (a.tur === 'alan' && a.imza && im && (im.imza || im.kase)) imzaYaz(d, tc, gc, im);
        if (a.tur === 'alan') {
          var v = R.v[a.k]; if (v == null || String(v).trim() === '') return;
          var p = dogru(tc, 'p')[0]; if (!p) { p = ns(d, 'p'); tc.appendChild(p); }
          metinYaz(d, p, v);
          if (a.h.dg) isaretBicim(d, tc, p);
        } else {
          var sel = R.s[a.k] || []; if (!sel.length) return;
          var ps = dogru(tc, 'p');
          sel.forEach(function (oi) {
            var o = a.h.o[oi]; if (!o) return; var p = ps[o.p]; if (!p) return;
            var runs = dogru(p, 'r');
            if (o.ro >= 0 && runs[o.ro]) { var tt = dogru(runs[o.ro], 't')[0]; if (tt) tt.textContent = '●'; }
            else if (o.m && num) {
              var ppr = dogru(p, 'pPr')[0], np = ppr && dogru(ppr, 'numPr')[0], ni = np && dogru(np, 'numId')[0];
              if (ni) ni.setAttributeNS(W, 'w:val', koyuMadde(num, num, ni.getAttributeNS(W, 'val')));
            }
            for (var i = o.ro + 1; i <= o.a && i < runs.length; i++) kalin(d, runs[i]);
            var dv = R.v[a.k + '#' + oi];
            if (dv) {   // "....." yerine yazılan değer
              var bulundu = false;
              for (var j = o.ro + 1; j <= o.a && j < runs.length; j++) {
                var tj = dogru(runs[j], 't')[0]; if (!tj) continue; var m = NOKTA_RE.exec(tj.textContent);
                if (!bulundu && m) { tj.textContent = tj.textContent.slice(0, m.index) + dv + tj.textContent.slice(m.index + m[0].length); tj.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve'); bulundu = true; }
                else if (bulundu && /^[.…_]+$/.test(tj.textContent)) tj.textContent = '';
              }
            }
          });
        }
      });
      if (fotolar && fotolar.length) fotoBolumuEkle(d, govde, gc, fotolar);
      gorselBitir(gc);
      wordSonucUygula(d, tpl, R);
      doc.veri = new TextEncoder().encode(pre + S.serializeToString(d.documentElement));
      if (numF && num && num._k) numF.veri = new TextEncoder().encode(pre + S.serializeToString(num.documentElement));
      return zipYaz(dosyalar);
    });
  }

  /* ---------------------------------------------------------------- form arayüzü */
  var CSS = '#raporSayfa{scroll-padding-top:130px;position:fixed;inset:0;z-index:2147483000;background:var(--zemin,#f4f6f8);color:var(--yazi,#16202a);overflow:auto;font:14px/1.45 system-ui,-apple-system,Segoe UI,sans-serif}' +
    '#raporSayfa *{box-sizing:border-box}#raporSayfa[hidden]{display:none}' +
    '.rp-ust{position:sticky;top:0;z-index:5;background:var(--panel,#fff);border-bottom:1px solid var(--kenar,#d5dbe1);padding:10px 16px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}' +
    '.rp-ust h2{margin:0;font-size:16px;flex:1;min-width:180px}' +
    '.rp-d{border:1px solid var(--kenar,#c5ccd3);background:var(--panel-2,#fff);color:inherit;border-radius:8px;padding:7px 12px;font:inherit;cursor:pointer}' +
    '.rp-d:hover{border-color:var(--marka,#0b5fff)}.rp-d.rp-ana{background:var(--marka,#0b5fff);border-color:var(--marka,#0b5fff);color:#fff}' +
    '.rp-gov{max-width:1180px;margin:0 auto;padding:16px}' +
    '.rp-ara{width:100%;max-width:360px;margin:0 0 12px;padding:8px 12px;border:1px solid var(--kenar,#d5dbe1);border-radius:10px;font:inherit;background:var(--panel,#fff);color:inherit}.rp-grup{margin:0 0 14px}.rp-grup-ad{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;opacity:.65;margin:0 0 6px}.rp-liste{grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}.rp-sablon{display:flex;align-items:center;min-height:52px;padding:10px 14px}.rp-sablon b{margin:0;font-size:14px;line-height:1.3}' +
    '.rp-kayit-izgara{grid-template-columns:repeat(auto-fill,minmax(300px,1fr))}.rp-sec-kut{margin-left:auto;display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:600;cursor:pointer;pointer-events:auto!important}.rp-sec-kut input{width:16px;height:16px;margin:0;accent-color:var(--marka,#0b5fff)}.rp-kayit-kart .ku-tur{font-size:12px;opacity:.7}' +
    '.rp-dv{display:flex;gap:3px;justify-content:center}.rp-dvb,.rp-dgb{min-width:30px;height:28px;padding:0 4px;border:1px solid var(--kenar,#c5ccd3);border-radius:6px;background:var(--panel,#fff);color:#6b7280;font:600 14px/1 inherit;cursor:pointer}.rp-dgh{text-align:center}.rp-dgb{width:34px;height:30px;font-size:17px}.rp-dvb:hover,.rp-dgb:hover{background:var(--panel-2,#eef2f6)}.rp-dvb.d0.ac,.rp-dgb.d0.ac{background:#e3f4ea;border-color:#1f9d55;color:#157a41}.rp-dvb.d1.ac,.rp-dgb.d1.ac{background:#fde8e6;border-color:#c0392b;color:#b3261e}.rp-dvb.d2.ac{background:#eceff3;border-color:#7b8794;color:#374151}' +
    '.rp-ks{margin:6px 0;padding:8px;border:1px solid var(--cizgi,#d0d7de);border-radius:8px;background:rgba(127,127,127,.06);text-align:left}.rp-ks-baslik{display:block;margin:0 0 6px}.rp-ks-sat{margin:0 0 8px;padding:6px;border:1px solid var(--cizgi,#d0d7de);border-radius:6px}.rp-ks-ust{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 4px}.rp-ks-ust>b,.rp-ks-ust>input{flex:1 1 180px;min-width:0}.rp-ks-der,.rp-sonuc{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.rp-ks-d{padding:8px 12px;min-height:40px;border:1px solid var(--cizgi,#9aa4b0);border-radius:8px;background:transparent;color:inherit;font:inherit;cursor:pointer}.rp-ks-d.ac{background:#e8a317;border-color:#e8a317;color:#000;font-weight:700}.rp-ks-d.agir.ac{background:#c0392b;border-color:#c0392b;color:#fff}.rp-ks-sil{min-width:40px;min-height:40px;border:0;background:transparent;color:inherit;font-size:18px;cursor:pointer}.rp-ks-acik{display:flex;gap:6px;align-items:flex-start;margin:4px 0}.rp-ks-acik>input,.rp-ks-acik>textarea{flex:1;min-width:0;box-sizing:border-box;padding:8px 10px;border:1px solid var(--cizgi,#9aa4b0);border-radius:8px;background:transparent;color:inherit;font:inherit}.rp-ses{min-width:44px;min-height:44px;border:1px solid var(--cizgi,#9aa4b0);border-radius:50%;background:transparent;font-size:18px;cursor:pointer}.rp-ses.ac{background:#c0392b;color:#fff}.rp-bas{font-weight:700;margin-bottom:0}.rp-sonuc{margin:8px 0 4px}.rp-ks-durum{margin:4px 0 0}' +
    '.rp-vurgu{outline:3px solid #e8a317;outline-offset:-3px}' +
    '.rp-tbl-arac{margin:0 0 6px}.rp-saha{position:fixed;inset:0;z-index:2147483600;background:var(--panel,#fff);color:inherit;display:flex;flex-direction:column;gap:14px;padding:14px;overflow:auto}.rp-saha-ust{display:flex;justify-content:space-between;align-items:center;gap:8px}.rp-saha-md{font-size:20px;font-weight:700;line-height:1.3;flex:1;display:flex;align-items:center}.rp-saha-dg{display:flex;flex-direction:column;gap:12px}.rp-saha-b{min-height:72px;font:inherit;font-size:20px;font-weight:700;border:2px solid var(--cizgi,#9aa4b0);border-radius:14px;background:transparent;color:inherit;cursor:pointer}.rp-saha-b.d0.ac{background:#2e8b57;border-color:#2e8b57;color:#fff}.rp-saha-b.d1.ac{background:#c0392b;border-color:#c0392b;color:#fff}.rp-saha-b.d2.ac{background:#6c7a89;border-color:#6c7a89;color:#fff}.rp-saha-alt{display:flex;gap:8px}.rp-saha-alt .rp-d{flex:1;min-height:52px}' +
    '.rp-diger{margin:12px 0}.rp-diger b{display:block;margin:0 0 4px}.rp-diger textarea{width:100%;max-width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--kenar,#c5ccd3);border-radius:8px;font:inherit;background:#fff7ed;color:inherit;resize:vertical}' +
    '.rp-sekme{display:flex;gap:6px;margin:0 0 10px}.rp-sek{padding:6px 14px;border:1px solid var(--kenar,#d5dbe1);border-radius:999px;background:var(--panel,#fff);font:inherit;color:inherit;cursor:pointer}.rp-sek.ac{background:var(--marka,#0b5fff);border-color:var(--marka,#0b5fff);color:#fff}.rp-cubuk{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 8px;padding:8px 10px;border:1px solid var(--kenar,#d5dbe1);border-radius:10px;background:var(--panel,#fff)}.rp-cubuk .rp-not{margin:0 8px 0 0}.rp-eylem-sil{color:#b3261e}.rp-satirlar{display:grid;gap:8px}.rp-satir{display:flex;align-items:center;gap:10px}.rp-satir>input,.rp-hepsi{flex:0 0 18px;width:18px;height:18px;margin:0;accent-color:var(--marka,#0b5fff)}.rp-kayit{flex:1;min-width:0}' +
    '.rp-izgara{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}' +
    '.rp-kart{border:1px solid var(--kenar,#d5dbe1);background:var(--panel,#fff);border-radius:12px;padding:14px;cursor:pointer;text-align:left;font:inherit;color:inherit}' +
    '.rp-kart:hover{border-color:var(--marka,#0b5fff)}.rp-kart b{display:block;margin-bottom:4px}.rp-kart span{font-size:12px;opacity:.7}' +
    '.rp-bar{height:8px;background:var(--kenar,#dde3e8);border-radius:6px;overflow:hidden;min-width:160px;flex:0 0 200px}.rp-bar i{display:block;height:100%;background:#12A150;width:0}' +
    '.rp-bolum{margin:16px 0 6px;font-weight:700}' +
    '.rp-tbl{border-collapse:collapse;width:100%;table-layout:fixed;background:var(--panel,#fff);margin-bottom:14px}' +
    '.rp-tbl td{border:1px solid var(--kenar,#c9d0d6);padding:3px 5px;vertical-align:middle;word-wrap:break-word;font-size:13px}' +
    '.rp-tbl td.l{background:var(--panel-2,#eef2f6);font-weight:600}' +
    '.rp-tbl input[type=text],.rp-tbl textarea{width:100%;border:1px solid transparent;background:transparent;font:inherit;color:inherit;padding:3px 4px;border-radius:4px;min-height:26px}' +
    '.rp-tbl textarea{resize:vertical;min-height:54px}.rp-tbl input:focus,.rp-tbl textarea:focus{border-color:var(--marka,#0b5fff);background:var(--panel,#fff);outline:none}' +
    '.rp-tbl td.bos{background:#fff1e0}.rp-eksik .rp-tbl td.bos{background:#ffd9d4;box-shadow:inset 0 0 0 2px #e5483a}' +
    '.rp-sec{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px 14px;align-items:start;padding:2px 0}.rp-sec.kisa{display:flex;flex-wrap:wrap;gap:4px 16px}.rp-sec label{display:flex;gap:7px;align-items:flex-start;cursor:pointer;font-weight:500;line-height:1.3;margin:0;padding:0;width:auto;min-width:0}.rp-sec input[type=checkbox]{flex:0 0 16px;width:16px;height:16px;min-width:16px;min-height:16px;margin:1px 0 0;padding:0;accent-color:var(--marka,#0b5fff);cursor:pointer}.rp-sec span{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}' +
    '.rp-tbl-kap{overflow-x:auto}.rp-not{font-size:12px;opacity:.75;margin:6px 0}' +
    '@media (max-width:760px){#raporSayfa .rp-ust{position:static}#raporSayfa .rp-gov{max-width:100%;overflow-x:hidden}#raporSayfa .rp-not,#raporSayfa .rp-tbl td{overflow-wrap:anywhere}#raporSayfa .rp-tbl-kap{overflow-x:visible;padding-right:0!important}#raporSayfa .rp-tbl,#raporSayfa .rp-tbl tbody,#raporSayfa .rp-tbl tr,#raporSayfa .rp-tbl td{display:block;width:100%!important;box-sizing:border-box}#raporSayfa .rp-tbl colgroup{display:none}' +
    '#raporSayfa .rp-tbl{background:transparent}#raporSayfa .rp-tbl tr{border:1px solid var(--kenar,#c9d0d6);border-radius:10px;margin:0 0 10px;overflow:hidden;background:var(--panel,#fff)}#raporSayfa .rp-tbl td{border:0;border-bottom:1px solid var(--kenar,#e1e6eb);padding:7px 11px;font-size:15px}#raporSayfa .rp-tbl td:last-child{border-bottom:0}#raporSayfa .rp-tbl td:empty{display:none}' +
    '#raporSayfa .rp-tbl td.l{white-space:normal!important;font-size:12.5px;padding:6px 11px 2px;border-bottom:0;background:var(--panel-2,#eef2f6)}#raporSayfa .rp-tbl td.l+td{padding-top:4px;background:var(--panel-2,#eef2f6)}#raporSayfa .rp-tbl .rp-blok tr.rp-etr,#raporSayfa .rp-tbl.rp-blok tr.rp-etr{display:none}' +
    '#raporSayfa .rp-tbl td[data-et]::before{content:attr(data-et);display:block;font-size:12px;font-weight:600;opacity:.75;margin-bottom:2px}#raporSayfa .rp-tbl td.l+td[data-et]::before{display:none}' +
    '#raporSayfa .rp-tbl input[type=text],#raporSayfa .rp-tbl textarea{font-size:16px;min-height:40px;border:1px solid var(--kenar,#c9d0d6);background:var(--panel,#fff)}#raporSayfa .rp-eylem{position:static;transform:none;margin:8px 0 0;justify-content:flex-end}#raporSayfa .rp-satsil,#raporSayfa .rp-satkop{width:38px;height:38px}' +
    '#raporSayfa .rp-sec{grid-template-columns:1fr}#raporSayfa .rp-sec label{padding:5px 0;font-size:15px}#raporSayfa .rp-sec input[type=checkbox]{flex:0 0 22px;width:22px;height:22px}}' +
    '.rp-yan{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:10px 12px;margin-bottom:12px;border:1px solid var(--kenar,#d5dbe1);border-radius:10px;background:var(--panel,#fff)}' +
    '.rp-yan select,.rp-yan input{font:inherit;padding:5px 7px;border:1px solid var(--kenar,#c5ccd3);border-radius:6px;background:var(--panel-2,#fff);color:inherit}' +
    '.rp-eylem{position:absolute;left:100%;top:50%;transform:translateY(-50%);margin-left:6px;display:flex;gap:4px;z-index:2}.rp-satsil,.rp-satkop{width:24px;height:24px;display:flex;align-items:center;justify-content:center;border:1px solid var(--kenar,#c5ccd3);border-radius:6px;background:var(--panel,#fff);cursor:pointer;padding:0;font-size:12px;line-height:1}.rp-satsil{color:#b3261e}.rp-satkop{color:var(--marka,#0b5fff)}.rp-satsil:hover,.rp-satkop:hover{background:var(--panel-2,#eef2f6)}.rp-uyari{color:#b3261e;font-weight:600}@media(max-width:760px){#raporSayfa .rp-tbl{min-width:0!important}}';

  var KOK = null, GOV = null, UST = null, AKTIF = null;   // AKTIF: {id, rid}
  function kur() {
    if (KOK) return;
    document.head.appendChild(el('style', { text: CSS }));
    KOK = el('div', { id: 'raporSayfa', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Periyodik Kontrol Raporları', hidden: '' });
    UST = el('div', { class: 'rp-ust' }); GOV = el('div', { class: 'rp-gov' });
    KOK.appendChild(UST); KOK.appendChild(GOV); document.body.appendChild(KOK);
  }
  function ac() { kur(); KOK.hidden = false; liste(); }
  function kapat() { kaydet(); if (KOK) KOK.hidden = true; AKTIF = null; }
  /* Sayfa içi iletişim pencereleri: yayınlanmış sayfa kutu (iframe) içinde çalıştığından tarayıcının prompt/confirm/alert pencereleri
     engellenir (sessizce iptal sayılır). Bu yüzden sayfa içi pencere kullanılır; otomatik testlerde (webdriver) yerel pencere korunur. */
  function yerelPencere() { return !!(navigator.webdriver && !window.__rpIcDiyalog); }
  function pencere(baslik, govde, dugmeler, ilkOdak) {
    var ov = el('div', { role: 'dialog', id: 'rpPencere', 'aria-modal': 'true', 'aria-label': baslik || 'İleti', style: 'position:fixed;inset:0;z-index:2147483640;background:rgba(10,20,30,.55);display:flex;align-items:center;justify-content:center;padding:12px' });
    var kart = el('div', { style: 'background:var(--panel,#fff);color:var(--yazi,#16202a);border-radius:12px;padding:18px;max-width:460px;width:100%;display:flex;flex-direction:column;gap:10px;box-shadow:0 10px 40px rgba(0,0,0,.35);font:14px/1.45 system-ui,-apple-system,Segoe UI,sans-serif' });
    ov.appendChild(kart);
    if (baslik) kart.appendChild(el('b', { text: baslik }));
    govde.forEach(function (g) { kart.appendChild(g); });
    var alt = el('div', { style: 'display:flex;gap:8px;justify-content:flex-end;margin-top:6px' });
    dugmeler.forEach(function (d) { var b = el('button', { type: 'button', class: 'rp-d' + (d.ana ? ' rp-ana' : ''), text: d.t }); b.addEventListener('click', function () { if (d.f && d.f() === false) return; ov.remove(); }); alt.appendChild(b); });
    kart.appendChild(alt); document.body.appendChild(ov);
    ov.addEventListener('keydown', function (e) { if (e.key === 'Escape') ov.remove(); });
    (ilkOdak || alt.querySelector('.rp-ana') || alt.lastChild).focus(); return ov;
  }
  function bildir(m) {
    if (yerelPencere()) { window.alert(m); return; }
    pencere('', [el('p', { text: String(m) })], [{ t: 'Tamam', ana: true }]);
  }
  function onayla(m, evet) {
    if (yerelPencere()) { if (window.confirm(m)) evet(); return; }
    pencere('', [el('p', { text: String(m) })], [{ t: 'Vazgeç' }, { t: 'Tamam', ana: true, f: function () { setTimeout(evet, 0); } }]);
  }
  function sor(baslik, alanlar, tamam) {     // alanlar: [{e: etiket, d: varsayılan}]; ilk alan zorunludur; tamam(değerler)
    if (yerelPencere()) {
      var v = []; for (var i = 0; i < alanlar.length; i++) { var x = window.prompt(alanlar[i].e, alanlar[i].d || ''); if (x === null || (i === 0 && !x)) return; v.push(x); }
      tamam(v); return;
    }
    var gir = alanlar.map(function (a) {
      var i = el('input', { type: 'text', 'aria-label': a.e, placeholder: a.e }); i.value = a.d || ''; i.style.cssText = 'width:100%;box-sizing:border-box;padding:9px;font:inherit;border:1px solid var(--cizgi,#9aa4b0);border-radius:8px;background:transparent;color:inherit'; return i;
    });
    var govde = []; alanlar.forEach(function (a, k) { govde.push(el('label', { text: a.e, class: 'rp-not' })); govde.push(gir[k]); });
    function bitir() { var v = gir.map(function (i) { return i.value.trim(); }); if (!v[0]) { gir[0].focus(); return false; } setTimeout(function () { tamam(v); }, 0); }
    var ov = pencere(baslik, govde, [{ t: 'Vazgeç' }, { t: 'Kaydet', ana: true, f: bitir }], gir[0]);
    ov.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { if (bitir() !== false) ov.remove(); } });
  }
  function dugme(t, f, ana) { var b = el('button', { type: 'button', class: 'rp-d' + (ana ? ' rp-ana' : ''), text: t }); b.addEventListener('click', f); return b; }

  /* ---------------------------------------------------------------- kusurlar ve sonuç hükmü (otomatik) */
  var UD_DEGER = { 'Uygun Değil': 1, 'UD': 1 };
  var SONUC_RE = /(?:uygundur|UYGUNDUR)\s*\/\s*(?:(?:kullanımı|KULLANIMI)\s+)?(?:uygun\s+değildir|UYGUN\s+DEĞİLDİR)/;
  var HAFIF_NOT_RE = /^\s*Tespit edilen hafif kusurların/;
  var TALIMAT_SATIR_RE = /^\s*\(?\s*(?:Bu not,?\s*)?[Ss]adece hafif kusur tespit edilmesi durumunda yazılacaktır\.?\s*\)?\s*$/i;
  var TALIMAT_IC_RE = /\s*\(\*\)\s*Bu not, sadece hafif kusur tespit edilmesi durumunda yazılacaktır\.|\s*\((?:Bu not, )?[Ss]adece hafif kusur tespit edilmesi durumunda yazılacaktır\.\)/;
  function kusurHucre(tpl) {          // "KUSUR AÇIKLAMALARI" başlıklı tablonun yazı hücresi → {ti, ri, c, k}
    var bul = null;
    tablolar(tpl).forEach(function (t) {
      if (bul || !t.rows.length || !t.rows[0].some(function (h) { return h.k === 'etiket' && /KUSUR AÇIKLAMALARI/.test(h.x || ''); })) return;
      for (var ri = 1; ri < t.rows.length && !bul; ri++) t.rows[ri].forEach(function (h) { if (!bul && h.k === 'alan') bul = { ti: t.i, ri: ri, c: h.c, k: anah(t.i, ri, h.c) }; });
    });
    return bul;
  }
  function kusurVar(tpl) { return !!kusurHucre(tpl) || tpl.ogeler.some(function (o) { return o.t === 'p' && /KUSUR AÇIKLAMALARI/.test(o.m); }); }
  function sonucVar(tpl) {
    return tpl.ogeler.some(function (o) { return (o.t === 'p' && SONUC_RE.test(o.m)) || (o.t === 'tbl' && o.rows.some(function (r) { return r.some(function (h) { return h.k === 'etiket' && SONUC_RE.test(h.x || ''); }); })); });
  }
  function satirEtiketi(tpl, a) {
    var t = tablolar(tpl).filter(function (x) { return x.i === a.ti; })[0], r = t && t.rows[a.ri], x = '';
    if (r) r.forEach(function (h) { if (!x && h.k === 'etiket' && (h.x || '').trim()) x = h.x.replace(/\s*\n\s*/g, ' ').trim(); });
    return x;
  }
  function kusurListe(tpl, R) {       // Uygun Değil işaretli maddeler (otomatik) + elle eklenenler
    var L = []; R.ks = R.ks || {};
    alanlar(tpl, R).forEach(function (a) {
      if (a.tur !== 'alan') return; var h = a.h, v = R.v[a.k];
      if (!((h.dv && UD_DEGER[v]) || (h.dg === 2 && v === 'X'))) return;
      L.push({ id: a.k, madde: h.dg ? satirEtiketi(tpl, a) : (h.l || satirEtiketi(tpl, a)), e: R.ks[a.k] || (R.ks[a.k] = {}), oto: true });
    });
    (R.km || []).forEach(function (m) { L.push({ id: m.id, madde: m.m, e: m, man: true }); });
    return L;
  }
  function kusurMetni(tpl, R) {
    var n = 0, s = [];
    kusurListe(tpl, R).forEach(function (x) { var a = (x.e.a || '').trim(); if (!x.madde && !a) return; n++; s.push(n + '. ' + (x.madde || '') + (a ? (x.madde ? ': ' : '') + a : '') + (x.e.d ? ' (' + x.e.d + ')' : '')); });
    return s.join('\n');
  }
  function degerlendirmeDurumu(tpl, R) {   // {n: değerlendirme hücre/satır sayısı, bos: cevapsız}
    var n = 0, bos = 0;
    tablolar(tpl).forEach(function (t) {
      satirListesi(t, R).forEach(function (e) {
        var dvl = e.row.filter(function (h) { return h.k === 'alan' && h.dv; }), dgl = e.row.filter(function (h) { return h.k === 'alan' && h.dg; });
        dvl.forEach(function (h) { n++; if (!R.v[anah(t.i, e.id, h.c)]) bos++; });
        if (dgl.length) { n++; if (!dgl.some(function (h) { return R.v[anah(t.i, e.id, h.c)] === 'X'; })) bos++; }
      });
    });
    return { n: n, bos: bos };
  }
  function sonucKarar(tpl, R) {       // 'U' | 'UD' | null (belirsiz → şablondaki iki seçenekli cümle olduğu gibi kalır)
    if (R.sonuc === 'U' || R.sonuc === 'UD') return R.sonuc;
    var L = kusurListe(tpl, R), agir = false, cozumsuz = false;
    L.forEach(function (x) { if (x.e.d === '**') agir = true; else if (x.e.d !== '*') cozumsuz = true; });
    if (agir) return 'UD';
    if (cozumsuz) return null;
    var d = degerlendirmeDurumu(tpl, R); return d.n && !d.bos ? 'U' : null;
  }
  function hafifVar(tpl, R) { return kusurListe(tpl, R).some(function (x) { return x.e.d === '*'; }); }
  function sonucMetni(tpl, R, x) {    // etiket/paragraf metnine sonuç hükmünü ve hafif kusur notunu uygula
    if (!x || !R) return x; var k = sonucKarar(tpl, R); if (!k && !kusurListe(tpl, R).length) return x;
    var y = k ? x.replace(SONUC_RE, function (m) { var up = m === m.toLocaleUpperCase('tr'), t = k === 'U' ? 'uygundur' : 'uygun değildir'; return up ? t.toLocaleUpperCase('tr') : t; }) : x;
    var hv = hafifVar(tpl, R);
    return y.split('\n').filter(function (ln) { return !TALIMAT_SATIR_RE.test(ln) && !(!hv && HAFIF_NOT_RE.test(ln)); }).map(function (ln) { return ln.replace(TALIMAT_IC_RE, ''); }).join('\n');
  }
  function paraDegistir(p, re, fn) {   // paragraftaki metinde (çalıştırmalar boyunca) ilk eşleşmeyi değiştirir
    var ts = [].slice.call(p.getElementsByTagNameNS(W, 't')), tam = ts.map(function (t) { return t.textContent; }).join(''), m = re.exec(tam); if (!m) return false;
    var bas = m.index, son = bas + m[0].length, pos = 0, yazildi = false, yeni = fn(m);
    ts.forEach(function (t) {
      var s = t.textContent, a = pos, b = pos + s.length; pos = b; if (b <= bas || a >= son) return;
      var ls = Math.max(bas, a) - a, le = Math.min(son, b) - a, ek = yazildi ? '' : yeni; yazildi = true;
      t.textContent = s.slice(0, ls) + ek + s.slice(le); t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve');
    });
    return true;
  }
  function paraSil(p) {
    var ebeveyn = p.parentNode; if (!ebeveyn) return;
    if (ebeveyn.localName === 'tc' && dogru(ebeveyn, 'p').length === 1) { [].slice.call(p.getElementsByTagNameNS(W, 't')).forEach(function (t) { t.textContent = ''; }); return; }
    ebeveyn.removeChild(p);
  }
  function wordSonucUygula(d, tpl, R) {   // Word belgesinde sonuç cümlesi, hafif kusur notu ve talimat satırları
    var k = sonucKarar(tpl, R); if (!k && !kusurListe(tpl, R).length) return; var hv = hafifVar(tpl, R);
    [].slice.call(d.getElementsByTagNameNS(W, 'p')).forEach(function (p) {
      var t = p.textContent;
      if (TALIMAT_SATIR_RE.test(t)) { paraSil(p); return; }
      if (!hv && HAFIF_NOT_RE.test(t)) { paraSil(p); return; }
      if (k) paraDegistir(p, SONUC_RE, function (m) { var up = m[0] === m[0].toLocaleUpperCase('tr'), x = k === 'U' ? 'uygundur' : 'uygun değildir'; return up ? x.toLocaleUpperCase('tr') : x; });
      paraDegistir(p, TALIMAT_IC_RE, function () { return ''; });
    });
  }
  function wordBaslikAltina(d, govde, baslikRe, metin) {   // "N. BAŞLIK" paragrafının altına satır satır paragraf ekler
    if (!metin) return;
    var ps = dogru(govde, 'p'), h = ps.filter(function (p) { return baslikRe.test(p.textContent.trim()); })[0]; if (!h) return;
    var sb = h.nextSibling; while (sb && sb.localName !== 'p') sb = sb.nextSibling;
    var rpr0 = sb && dogru(dogru(sb, 'r')[0] || sb, 'rPr')[0], at = h.nextSibling;
    String(metin).split(/\r?\n/).forEach(function (ln) {
      var p = ns(d, 'p'), r = ns(d, 'r'); if (rpr0) r.appendChild(rpr0.cloneNode(true));
      var t = ns(d, 't'); t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve'); t.textContent = ln; r.appendChild(t); p.appendChild(r);
      govde.insertBefore(p, at);
    });
  }
  /* sesle yazma (tarayıcının konuşma tanıması; Türkçe) */
  function sesDugmesi(hedef) {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return null;
    var b = el('button', { type: 'button', class: 'rp-ses', title: 'Sesle yaz (Türkçe)', 'aria-label': 'Sesle yaz', text: '🎤' }), r = null, acik = false;
    function bitir() { acik = false; b.classList.remove('ac'); b.textContent = '🎤'; }
    b.addEventListener('click', function () {
      if (acik) { try { r.stop(); } catch (e) {} bitir(); return; }
      try {
        r = new SR(); r.lang = 'tr-TR'; r.interimResults = false; r.continuous = false; r.maxAlternatives = 1;
        r.onresult = function (ev) { var t = ''; for (var i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) t += ev.results[i][0].transcript; t = t.trim(); if (!t) return; hedef.value = (hedef.value ? hedef.value.replace(/\s+$/, '') + ' ' : '') + t.charAt(0).toLocaleUpperCase('tr') + t.slice(1); hedef.dispatchEvent(new Event('input')); };
        r.onerror = function (ev) { bitir(); if (ev && (ev.error === 'not-allowed' || ev.error === 'service-not-allowed')) bildir('Mikrofon izni verilmedi ya da bu ortamda sesle yazma kapalı.'); };
        r.onend = bitir; r.start(); acik = true; b.classList.add('ac'); b.textContent = '⏺';
      } catch (e) { bitir(); }
    });
    return b;
  }
  function kusurPaneli(R, tpl) {
    var kok = el('div', { class: 'rp-ks' }), liste = el('div', { class: 'rp-ks-liste' }), sig = null;
    var onizle = el('textarea', { rows: '4', 'aria-label': 'Kusur açıklamaları metni', 'data-kusur-metin': '1', placeholder: 'Kusur açıklamaları metni: “Uygun Değil” maddelerinden otomatik oluşur, isterseniz düzenleyin.' });
    var durumEl = el('p', { class: 'rp-not rp-ks-durum' }), otoDon = dugme('Otomatiğe dön', function () { R.kusurEl = false; sig = null; kusurYaz(); ciz(); kaydetGec(); }); otoDon.hidden = true;
    function guncelleDis() { kaydetGec(); if (R._guncelle) R._guncelle(); }
    function kusurYaz() {
      var kh = kusurHucre(tpl);
      if (!R.kusurEl) {
        var m = kusurMetni(tpl, R), d = degerlendirmeDurumu(tpl, R);
        if (!m && d.n && !d.bos && !(R.km || []).length) m = 'Kusur tespit edilmemiştir.';
        if (m) R.v.kusur = m; else delete R.v.kusur;
      }
      if (kh) { if (R.v.kusur) R.v[kh.k] = R.v.kusur; else delete R.v[kh.k]; var hi = GOV.querySelector('input[data-k="' + kh.k + '"]'); if (hi) hi.value = R.v.kusur || ''; }
      onizle.value = R.v.kusur || ''; otoDon.hidden = !R.kusurEl; R.g = Date.now();
    }
    function karar() {
      var k = sonucKarar(tpl, R), L = kusurListe(tpl, R), m;
      if (R.sonuc) m = 'Elle seçildi: ' + (R.sonuc === 'U' ? 'UYGUNDUR' : 'UYGUN DEĞİLDİR');
      else if (k === 'UD') m = 'Otomatik: UYGUN DEĞİLDİR (ağır kusur var)';
      else if (k === 'U') m = 'Otomatik: UYGUNDUR (tüm maddeler değerlendirildi, kusur yok ya da yalnız hafif kusur)';
      else m = L.some(function (x) { return x.e.d !== '*' && x.e.d !== '**'; }) ? 'Sonuç bekliyor: kusurların derecesini (hafif/ağır) seçin.' : 'Sonuç bekliyor: tüm maddeler değerlendirilince otomatik belirlenir; isterseniz elle seçin.';
      durumEl.textContent = m;
    }
    function ciz() {
      var L = kusurListe(tpl, R), s2 = L.map(function (x) { return x.id; }).join('|') + '#' + (R.sonuc || '');
      if (s2 !== sig) {
        sig = s2; liste.innerHTML = '';
        if (!L.length) liste.appendChild(el('p', { class: 'rp-not', text: '“Uygun Değil” işaretlediğiniz maddeler burada otomatik listelenir. Tablo dışı bir kusur için “＋ Kusur ekle”.' }));
        L.forEach(function (x, i) {
          var sat = el('div', { class: 'rp-ks-sat' }), ust = el('div', { class: 'rp-ks-ust' });
          if (x.man) { var mi = el('input', { type: 'text', placeholder: 'Kusurun yeri / maddesi', 'aria-label': 'Kusur maddesi' }); mi.value = x.e.m || ''; mi.addEventListener('input', function () { x.e.m = mi.value; kusurYaz(); guncelleDis(); }); ust.appendChild(mi); }
          else ust.appendChild(el('b', { text: (i + 1) + '. ' + (x.madde || '(madde adı yok)') }));
          var der = el('div', { class: 'rp-ks-der' });
          [['*', 'Hafif *'], ['**', 'Ağır **']].forEach(function (d) {
            var b = el('button', { type: 'button', 'data-derece': d[0], class: 'rp-ks-d' + (x.e.d === d[0] ? ' ac' + (d[0] === '**' ? ' agir' : '') : ''), text: d[1] });
            b.addEventListener('click', function () { x.e.d = x.e.d === d[0] ? '' : d[0]; sig = null; kusurYaz(); ciz(); guncelleDis(); }); der.appendChild(b); });
          ust.appendChild(der);
          if (x.man) { var sb = el('button', { type: 'button', class: 'rp-ks-sil', title: 'Bu kusuru kaldır', 'aria-label': 'Kusuru kaldır', text: '✕' }); sb.addEventListener('click', function () { R.km = (R.km || []).filter(function (m) { return m.id !== x.id; }); sig = null; kusurYaz(); ciz(); guncelleDis(); }); ust.appendChild(sb); }
          sat.appendChild(ust);
          var ai = el('input', { type: 'text', placeholder: 'Açıklama (ör. topraklama bağlantısı yok)', 'aria-label': 'Kusur açıklaması' }); ai.value = x.e.a || '';
          ai.addEventListener('input', function () { x.e.a = ai.value; kusurYaz(); guncelleDis(); });
          var kt = el('div', { class: 'rp-ks-acik' }, [ai]), sd = sesDugmesi(ai); if (sd) kt.appendChild(sd); sat.appendChild(kt); liste.appendChild(sat);
        });
      }
      kusurYaz(); karar();
    }
    var ekle = dugme('＋ Kusur ekle', function () { R.km = R.km || []; R.km.push({ id: 'm' + Date.now().toString(36), m: '', d: '', a: '' }); sig = null; kusurYaz(); ciz(); guncelleDis(); });
    onizle.addEventListener('input', function () { R.kusurEl = true; if (onizle.value) R.v.kusur = onizle.value; else delete R.v.kusur; var kh = kusurHucre(tpl); if (kh) { if (R.v.kusur) R.v[kh.k] = R.v.kusur; else delete R.v[kh.k]; } otoDon.hidden = false; R.g = Date.now(); guncelleDis(); });
    var sk = el('div', { class: 'rp-sonuc' }, [el('b', { text: 'Sonuç hükmü:' })]);
    [['', 'Otomatik'], ['U', 'Uygundur'], ['UD', 'Uygun değildir']].forEach(function (x) {
      var b = el('button', { type: 'button', 'data-sonuc': x[0] || 'oto', class: 'rp-ks-d' + ((R.sonuc || '') === x[0] ? ' ac' + (x[0] === 'UD' ? ' agir' : '') : ''), text: x[1] });
      b.addEventListener('click', function () { R.sonuc = x[0]; R.g = Date.now(); sig = null; sk.querySelectorAll('button').forEach(function (q) { q.className = 'rp-ks-d'; }); b.className = 'rp-ks-d ac' + (x[0] === 'UD' ? ' agir' : ''); kusurYaz(); ciz(); guncelleDis(); }); sk.appendChild(b); });
    kok.appendChild(el('b', { class: 'rp-ks-baslik', text: 'Kusurlar' })); kok.appendChild(liste); kok.appendChild(ekle);
    var ot = el('div', { class: 'rp-ks-acik' }, [onizle]), sd2 = sesDugmesi(onizle); if (sd2) ot.appendChild(sd2); kok.appendChild(ot); kok.appendChild(otoDon);
    kok.appendChild(sk); kok.appendChild(durumEl);
    R._kusurYenile = ciz; ciz(); return kok;
  }
  function notlarKutusu(R) {
    var kok = el('div', { class: 'rp-diger' }), t = el('textarea', { 'data-notlar': '1', rows: '3', placeholder: 'Notlar (Word ve PDF’te “NOTLAR” bölümüne eklenir)', 'aria-label': 'Notlar' }); t.value = R.v.notlar || '';
    t.addEventListener('input', function () { if (t.value) R.v.notlar = t.value; else delete R.v.notlar; R.g = Date.now(); kaydetGec(); });
    var sat = el('div', { class: 'rp-ks-acik' }, [t]), sd = sesDugmesi(t); if (sd) sat.appendChild(sd); kok.appendChild(sat); return kok;
  }
  /* ---------------------------------------------------------------- uygunluk işaretleri */
  var DEGER = { 1: [['Uygun', '✓'], ['Uygun Değil', '✗'], ['Uygulanamaz', '–']], 2: [['U', '✓'], ['UD', '✗'], ['X', '–']], 3: [['U', '✓'], ['UD', '✗'], ['UG', '–']] };
  var DEGER_AD = ['Uygun', 'Uygun Değil', 'Uygulanamaz'];
  function degerSecici(tur, inp) {   // her satır için ✓ Uygun / ✗ Uygun Değil / – Uygulanamaz
    var kap = el('div', { class: 'rp-dv', role: 'group', 'aria-label': 'Değerlendirme' }), bl = [];
    function boya() { bl.forEach(function (b, i) { var ac = inp.value === DEGER[tur][i][0]; b.className = 'rp-dvb d' + i + (ac ? ' ac' : ''); b.setAttribute('aria-pressed', ac ? 'true' : 'false'); }); }
    DEGER[tur].forEach(function (d, i) {
      var b = el('button', { type: 'button', title: DEGER_AD[i] + (tur > 1 ? ' (' + d[0] + ')' : ''), 'aria-label': DEGER_AD[i], 'data-dv': d[0], text: d[1] });
      b.addEventListener('click', function () { inp.value = inp.value === d[0] ? '' : d[0]; inp.dispatchEvent(new Event('input')); boya(); }); bl.push(b); kap.appendChild(b); });
    boya(); return kap;
  }
  function isaretDugme(tur, inp, tr) {   // UYGUN / UYGUN DEĞİL sütunları: ✓ ya da ✗ işareti, hücreye X yazılır
    var b = el('button', { type: 'button', title: tur === 1 ? 'Uygun (işaretle)' : 'Uygun değil (işaretle)', 'aria-label': tur === 1 ? 'Uygun' : 'Uygun değil', 'data-dg': tur }), sib = tr._dg = tr._dg || [];
    function boya() { var ac = inp.value === 'X'; b.className = 'rp-dgb d' + (tur - 1) + (ac ? ' ac' : ''); b.textContent = ac ? (tur === 1 ? '✓' : '✗') : ''; b.setAttribute('aria-pressed', ac ? 'true' : 'false'); }
    var kayit = { inp: inp, boya: boya }; sib.push(kayit);
    b.addEventListener('click', function () {
      var ac = inp.value === 'X'; inp.value = ac ? '' : 'X'; inp.dispatchEvent(new Event('input'));
      if (!ac) sib.forEach(function (q) { if (q !== kayit && q.inp.value === 'X') { q.inp.value = ''; q.inp.dispatchEvent(new Event('input')); q.boya(); } }); boya(); });
    boya(); return b;
  }
  /* ---------------------------------------------------------------- toplu "Uygun yap" ve saha modu */
  function degerlendirmeSatirlari(kok) {   // formdaki değerlendirme maddeleri: [{tr, tur:'dv'|'dg', etiket, dugmeler, bos()}]
    var L = [];
    kok.querySelectorAll('tr').forEach(function (tr) {
      var dvl = [].slice.call(tr.querySelectorAll('.rp-dv')), dgl = [].slice.call(tr.querySelectorAll('button[data-dg]'));
      function etiketi(ref) {
        var n = ref, t = '';
        while (n && !t) { n = n.previousElementSibling; if (n && n.classList.contains('l')) t = n.textContent.trim(); }
        if (!t) { var l = tr.querySelector('td.l'); t = l ? l.textContent.trim() : ''; }
        return t.replace(/\s+/g, ' ');
      }
      dvl.forEach(function (kap) {
        var td = kap.closest('td'), inp = td && td.querySelector('input[data-k]');
        L.push({ tr: tr, tur: 'dv', etiket: etiketi(td) || 'Madde', kap: kap, inp: inp, bos: function () { return !inp.value; } });
      });
      if (dgl.length) {
        var kyt = tr._dg || [];
        L.push({ tr: tr, tur: 'dg', etiket: (tr.querySelector('td.l') ? tr.querySelector('td.l').textContent : 'Madde').replace(/\s+/g, ' ').trim(), dugmeler: dgl, bos: function () { return !kyt.some(function (q) { return q.inp.value === 'X'; }); } });
      }
    });
    return L;
  }
  function topluUygun(kok) {      // boş değerlendirme maddelerini “Uygun” yapar; dolu olanlara dokunmaz; yapılan sayısını döndürür
    var n = 0;
    degerlendirmeSatirlari(kok).forEach(function (m) {
      if (!m.bos()) return;
      var b = m.tur === 'dv' ? m.kap.querySelector('button') : m.dugmeler.filter(function (x) { return x.getAttribute('data-dg') === '1'; })[0];
      if (b) { b.click(); n++; }
    });
    return n;
  }
  function sahaModu(kok, kapanis) {
    var L = degerlendirmeSatirlari(kok); if (!L.length) { bildir('Bu raporda değerlendirme maddesi yok.'); return; }
    var i = Math.max(0, L.findIndex(function (m) { return m.bos(); }));
    var ov = el('div', { class: 'rp-saha', role: 'dialog', 'aria-label': 'Saha modu' }), ust = el('div', { class: 'rp-saha-ust' }), sayi = el('b'), cub = el('div', { class: 'rp-cubuk' }), dol = el('i'),
      baslik = el('div', { class: 'rp-saha-md' }), dug = el('div', { class: 'rp-saha-dg' }), alt = el('div', { class: 'rp-saha-alt' });
    cub.appendChild(dol);
    var kapat = el('button', { type: 'button', class: 'rp-d', text: '✕ Kapat' }); kapat.addEventListener('click', function () { ov.remove(); document.body.classList.remove('rp-saha-acik'); if (kapanis) kapanis(); });
    ust.appendChild(sayi); ust.appendChild(kapat); ov.appendChild(ust); ov.appendChild(cub); ov.appendChild(baslik); ov.appendChild(dug); ov.appendChild(alt);
    function git(k) { i = Math.min(L.length - 1, Math.max(0, k)); ciz(); }
    function sonrakiBos(ileri) { for (var k = 1; k <= L.length; k++) { var j = (i + (ileri ? k : -k) + L.length * 2) % L.length; if (L[j].bos()) { git(j); return; } } bildir('Tüm maddeler değerlendirildi.'); }
    function ciz() {
      var m = L[i], dolu = L.filter(function (x) { return !x.bos(); }).length;
      sayi.textContent = (i + 1) + ' / ' + L.length + ' · ' + dolu + ' değerlendirildi'; dol.style.width = (100 * dolu / L.length) + '%';
      baslik.textContent = m.etiket; dug.innerHTML = '';
      function ekle(etk, cls, tikla, ac) { var b = el('button', { type: 'button', class: 'rp-saha-b ' + cls + (ac ? ' ac' : ''), text: etk }); b.addEventListener('click', function () { tikla(); ciz(); if (!m.bos() && i < L.length - 1) setTimeout(function () { git(i + 1); }, 180); }); dug.appendChild(b); }
      if (m.tur === 'dv') {
        [].slice.call(m.kap.querySelectorAll('button')).forEach(function (b, k) { ekle(['✓ Uygun', '✗ Uygun Değil', '– Uygulanamaz'][k] || b.title, 'd' + k, function () { b.click(); }, b.classList.contains('ac')); });
      } else {
        m.dugmeler.forEach(function (b) { var u = b.getAttribute('data-dg') === '1'; ekle(u ? '✓ Uygun' : '✗ Uygun Değil', u ? 'd0' : 'd1', function () { b.click(); }, b.classList.contains('ac')); });
      }
      m.tr.scrollIntoView({ block: 'center' });
    }
    var onc = el('button', { type: 'button', class: 'rp-d', text: '◀ Önceki' }), snr = el('button', { type: 'button', class: 'rp-d', text: 'Sonraki ▶' }), bos = el('button', { type: 'button', class: 'rp-d', text: 'Sıradaki boş' });
    onc.addEventListener('click', function () { git(i - 1); }); snr.addEventListener('click', function () { git(i + 1); }); bos.addEventListener('click', function () { sonrakiBos(true); });
    alt.appendChild(onc); alt.appendChild(bos); alt.appendChild(snr);
    document.body.appendChild(ov); document.body.classList.add('rp-saha-acik'); ciz();
  }
  /* ---------------------------------------------------------------- kayıt yönetimi: seç, arşivle, yedekle, sil */
  var GORUNUM = 'aktif', SECILI = {};
  function kayitYonetimi(tum, nAkt, nArs) {
    GOV.appendChild(el('div', { class: 'rp-bolum', text: 'Kayıtlı raporlarım' }));
    var sek = el('div', { class: 'rp-sekme' });
    [['aktif', 'Aktif (' + nAkt + ')'], ['arsiv', 'Arşiv (' + nArs + ')']].forEach(function (x) {
      var b = el('button', { type: 'button', class: 'rp-sek' + (GORUNUM === x[0] ? ' ac' : ''), 'data-gorunum': x[0], text: x[1] });
      b.addEventListener('click', function () { GORUNUM = x[0]; SECILI = {}; liste(); }); sek.appendChild(b); });
    GOV.appendChild(sek);
    var gor = tum.filter(function (r) { return GORUNUM === 'arsiv' ? !!r.ar : !r.ar; });
    if (!gor.length) { GOV.appendChild(el('p', { class: 'rp-not', text: GORUNUM === 'arsiv' ? 'Arşivde rapor yok. Eski raporları seçip “Arşivle” derseniz burada saklanır.' : 'Aktif rapor yok.' })); return; }
    var cubuk = el('div', { class: 'rp-cubuk' }), hepsi = el('input', { type: 'checkbox', 'aria-label': 'Tümünü seç', class: 'rp-hepsi' }), say = el('span', { class: 'rp-not', text: '0 seçili' });
    cubuk.appendChild(hepsi); cubuk.appendChild(say);
    var bAr = dugme(GORUNUM === 'arsiv' ? 'Arşivden çıkar' : 'Arşivle', function () { var ids = secili(); if (!ids.length) return; ids.forEach(function (id) { DB.raporlar[id].ar = GORUNUM === 'arsiv' ? 0 : 1; DB.raporlar[id].g = Date.now(); }); SECILI = {}; kaydet(); liste(); });
    var bYe = dugme('Seçilileri yedekle (.json)', function () { var ids = secili(); if (!ids.length) return; yedekUret(ids).then(function (j) { dosyaKaydet('Periyodik_Rapor_Secili_Yedek.json', new TextEncoder().encode(j)); }); });
    var bSil = dugme('Seçilileri sil', function () {
      var ids = secili(); if (!ids.length) return;
      onayla(ids.length + ' rapor kalıcı olarak silinecek (fotoğraf ve imzaları dahil). Bu işlem geri alınamaz. Önce yedek almanız önerilir. Silinsin mi?', function () {
        ids.forEach(function (id) { if (!DB.raporlar[id]) return; fotoKimlikleri(DB.raporlar[id]).forEach(function (f) { fotoSil(f); }); delete DB.raporlar[id]; DB.silinen[id] = Date.now(); });
        SECILI = {}; kaydet(); liste(); }); });
    bAr.classList.add('rp-eylem-ar'); bYe.classList.add('rp-eylem-ye'); bSil.classList.add('rp-eylem-sil');
    [bAr, bYe, bSil].forEach(function (b) { cubuk.appendChild(b); }); GOV.appendChild(cubuk);
    function secili() { return Object.keys(SECILI).filter(function (k) { return SECILI[k] && DB.raporlar[k]; }); }
    var kutular = [];
    function yenile() { var n = secili().length; say.textContent = n + ' seçili'; [bAr, bYe, bSil].forEach(function (b) { b.disabled = !n; b.style.opacity = n ? '' : '.45'; }); hepsi.checked = n === gor.length; }
    hepsi.addEventListener('change', function () { gor.forEach(function (r) { SECILI[r.id] = hepsi.checked; }); kutular.forEach(function (c) { c.checked = hepsi.checked; }); yenile(); });
    var iz = el('div', { class: 'rp-izgara rp-kayit-izgara' });
    gor.forEach(function (R) {
      var d = durum(SB[R.tpl], R), yuz = d.gerekli ? Math.round(100 * d.tamam / d.gerekli) : 0, tes = R.tesis && DB.tesisler[R.tesis] ? DB.tesisler[R.tesis].ad : '';
      var kart = el('article', { class: 'ku-kart rp-kayit-kart' });
      var ac = el('button', { type: 'button', class: 'ku-ac rp-kayit-ac', 'aria-label': (R.baslik || SB[R.tpl].ad) + ' raporunu aç' }); ac.addEventListener('click', function () { duzenle(R.id); }); kart.appendChild(ac);
      var cb = el('input', { type: 'checkbox', 'data-sec': R.id, 'aria-label': 'Seç' }); cb.checked = !!SECILI[R.id]; kutular.push(cb);
      cb.addEventListener('change', function () { SECILI[R.id] = cb.checked; yenile(); });
      var durumM = !d.eksik.length ? ['Tamam', 'ok'] : yuz ? ['Dolduruluyor', 'warn'] : ['Boş', 'info'];
      kart.appendChild(el('div', { class: 'ku-ust' }, [el('span', { class: 'chip ' + durumM[1], text: durumM[0] }), el('label', { class: 'rp-sec-kut' }, [cb, document.createTextNode(' Seç')])]));
      kart.appendChild(el('h4', { text: R.baslik || SB[R.tpl].ad }));
      var bar = el('span', { class: 'hazir-bar' }, [el('i', {})]); bar.firstChild.style.width = yuz + '%';
      kart.appendChild(el('div', { class: 'ku-asama' }, [bar, el('span', { class: 'note', text: '%' + yuz + ' dolu · ' + d.eksik.length + ' eksik' })]));
      kart.appendChild(el('p', { class: 'ku-alt', text: (R.baslik && R.baslik !== SB[R.tpl].ad ? SB[R.tpl].ad + ' · ' : '') + (tes || 'Tesis seçilmedi') }));
      kart.appendChild(el('div', { class: 'ku-say' }, [el('span', { class: 'ku-zaman', text: new Date(R.g).toLocaleDateString('tr-TR') })]));
      var isl = el('div', { class: 'ku-islem' });
      var bAc = el('button', { type: 'button', class: 'btn sm', text: 'Aç' }); bAc.addEventListener('click', function () { duzenle(R.id); });
      var bA = el('button', { type: 'button', class: 'btn sm ikincil', text: R.ar ? 'Arşivden çıkar' : 'Arşivle' });
      bA.addEventListener('click', function () { R.ar = R.ar ? 0 : 1; R.g = Date.now(); delete SECILI[R.id]; kaydet(); liste(); });
      var bS = el('button', { type: 'button', class: 'btn sm dan ku-sil', 'data-sil': R.id, text: 'Sil', title: 'Raporu sil' });
      bS.addEventListener('click', function () {
        isl.innerHTML = ''; var ev = el('button', { type: 'button', class: 'btn sm dan ku-sil', 'data-sil-evet': R.id, text: 'Silinsin mi? Evet' }), vz = el('button', { type: 'button', class: 'btn sm ku-sil', text: 'Vazgeç' });
        ev.addEventListener('click', function () { fotoKimlikleri(R).forEach(function (f) { fotoSil(f); }); delete DB.raporlar[R.id]; DB.silinen[R.id] = Date.now(); delete SECILI[R.id]; kaydet(); liste(); });
        vz.addEventListener('click', function () { liste(); }); isl.appendChild(ev); isl.appendChild(vz); });
      var bB = el('button', { type: 'button', class: 'btn sm ikincil', 'data-benzer': R.id, text: 'Benzerinden başla', title: 'Bu raporun değerlerini kopyalayarak yeni rapor aç (fotoğraf, imza ve kaşe kopyalanmaz)' });
      bB.addEventListener('click', function () { benzerindenBasla(R.id); });
      [bAc, bB, bA, bS].forEach(function (x) { isl.appendChild(x); }); kart.appendChild(isl); iz.appendChild(kart); });
    GOV.appendChild(iz); yenile();
  }
  /* yedek: raporlar + bağlı tesisler + fotoğraf/imza/kaşe (base64) */
  function yedekUret(ids) {
    var o = { raporlar: {}, tesisler: {}, profil: DB.profil, cihazlar: DB.cihazlar, foto: {} }, fl = [];
    ids.forEach(function (id) { var R = DB.raporlar[id]; if (!R) return; o.raporlar[id] = R; if (R.tesis && DB.tesisler[R.tesis]) o.tesisler[R.tesis] = DB.tesisler[R.tesis]; fotoKimlikleri(R).forEach(function (f) { fl.push(f); }); });
    return Promise.all(fl.map(function (f) { return fotoOku(f).then(function (v) { if (v && v.u8) { var c = {}; Object.keys(v).forEach(function (k) { c[k] = k === 'u8' ? u8b64(v.u8) : v[k]; }); o.foto[f] = c; } }); })).then(function () { return JSON.stringify(o); });
  }
  function liste() {
    AKTIF = null; UST.innerHTML = ''; GOV.innerHTML = '';
    UST.appendChild(dugme('← Araçlar', kapat)); UST.appendChild(el('h2', { text: 'Periyodik Kontrol Raporları (2026)' }));
    UST.appendChild(el('span', { class: 'rp-not', id: 'rpBulut' })); bulutDurumYaz(); UST.appendChild(dugme('QR tara / kod gir', taraModal)); UST.appendChild(dugme('Yeni tesis', function () { sor('Yeni tesis', [{ e: 'Tesis adı:' }], function (v) { tesisSayfa(tesisEkle(v[0])); }); }));
    UST.appendChild(dugme('Yedek içe aktar', yedekIce));
    UST.appendChild(dugme('Tüm raporları yedekle (.json)', function () { yedekUret(Object.keys(DB.raporlar)).then(function (j) { var o = JSON.parse(j); o.silinen = DB.silinen; o.tesisler = DB.tesisler; dosyaKaydet('Periyodik_Rapor_Yedek.json', new TextEncoder().encode(JSON.stringify(o))); }); }));
    TESIS_AKTIF = null;
    var tl = Object.keys(DB.tesisler).map(function (k) { return DB.tesisler[k]; });
    if (tl.length) { GOV.appendChild(el('div', { class: 'rp-bolum', text: 'Tesislerim' })); var tz = el('div', { class: 'rp-izgara' }); tl.forEach(function (t) { var n = Object.keys(DB.raporlar).filter(function (k) { return DB.raporlar[k].tesis === t.id; }).length, k = el('button', { type: 'button', class: 'rp-kart', 'data-tesis': t.id }, [el('b', { text: t.ad }), el('span', { text: 'Kod ' + tesisKod(t) + ' · ' + n + ' rapor' })]); k.addEventListener('click', function () { tesisSayfa(t.id); }); tz.appendChild(k); }); GOV.appendChild(tz); }
    var tum = Object.keys(DB.raporlar).map(function (k) { return DB.raporlar[k]; }).sort(function (a, b) { return b.g - a.g; });
    var nAkt = tum.filter(function (r) { return !r.ar; }).length, nArs = tum.length - nAkt;
    if (tum.length) kayitYonetimi(tum, nAkt, nArs);
    GOV.appendChild(el('div', { class: 'rp-bolum', text: 'Yeni rapor başlat' }));
    var GRUP = [['Tesisat', '#0b5fff', ['ic-tesisat', 'yangin']], ['Topraklama ve koruma', '#0f8a5f', ['ag-topraklama', 'dogalgaz-topraklama', 'yildirim', 'katodik']], ['Enerji ekipmanı', '#b7791f', ['akumulator', 'jenerator', 'sarj']], ['Yüksek gerilim', '#b3261e', ['yg-bina', 'yg-direk']]];
    var ara = el('input', { type: 'search', class: 'rp-ara', placeholder: 'Rapor türü ara…', 'aria-label': 'Rapor türü ara' }); GOV.appendChild(ara);
    var gruplar = [];
    GRUP.forEach(function (g) {
      var kap = el('div', { class: 'rp-grup' }); kap.appendChild(el('div', { class: 'rp-grup-ad', text: g[0] })); var iz2 = el('div', { class: 'rp-izgara rp-liste' });
      g[2].forEach(function (id) { var t = SB[id]; if (!t) return;
        var k = el('button', { type: 'button', class: 'rp-kart rp-sablon', 'data-tpl': id, 'data-ad': t.ad.toLocaleLowerCase('tr') }, [el('b', { text: t.ad })]); k.style.borderLeft = '4px solid ' + g[1];
        k.addEventListener('click', function () { yeni(id); }); iz2.appendChild(k); });
      kap.appendChild(iz2); GOV.appendChild(kap); gruplar.push(kap); });
    ara.addEventListener('input', function () { var q = ara.value.toLocaleLowerCase('tr').trim(); gruplar.forEach(function (kap) { var say = 0; kap.querySelectorAll('.rp-sablon').forEach(function (k) { var g = !q || k.getAttribute('data-ad').indexOf(q) >= 0; k.style.display = g ? '' : 'none'; if (g) say++; }); kap.style.display = say ? '' : 'none'; }); });
    GOV.appendChild(el('p', { class: 'rp-not', text: 'Kayıtlar yalnız bu tarayıcıda saklanır. Önemli raporlar için “yedekle (.json)” kullanın. Çıktı, resmî şablonun kendisidir (Word); fotoğraf ve imza Word’de eklenir.' }));
  }
  function benzerindenBasla(id) {
    var K = DB.raporlar[id]; if (!K) return null;
    var rid = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), R = JSON.parse(JSON.stringify(K));
    R.id = rid; delete R.fo; delete R.imza; delete R.kase; delete R.ar; delete R._guncelle; delete R._kusurYenile; delete R._uyari;
    R.baslik = (K.baslik || SB[K.tpl].ad) + ' (kopya)'; R.g = Date.now(); DB.raporlar[rid] = R; kaydet(); duzenle(rid); return rid;
  }
  function yeni(id, tesisId) {
    var rid = 'r' + Date.now().toString(36), R = { id: rid, tpl: id, baslik: '', v: {}, s: {}, g: Date.now() }; if (tesisId) R.tesis = tesisId;
    alanlar(SB[id]).forEach(function (a) { if (a.tur !== 'alan') return; var et = a.h.l || ''; if (ORTAK.test(et) && DB.profil[norm(et)] != null) R.v[a.k] = DB.profil[norm(et)]; });
    DB.raporlar[rid] = R; if (tesisId) gecenYildanDoldur(R); kaydet(); duzenle(rid);
  }
  function duzenle(rid) {
    var R = DB.raporlar[rid]; if (!R) return; var tpl = SB[R.tpl]; AKTIF = { id: R.tpl, rid: rid };
    UST.innerHTML = ''; GOV.innerHTML = ''; GOV.classList.remove('rp-eksik');
    var ilerle = el('i'), yazi = el('span', { class: 'rp-sayi' }), bar = el('div', { class: 'rp-bar' }, [ilerle]);
    var baslik = el('input', { type: 'text', 'aria-label': 'Rapor adı', placeholder: tpl.ad + ' — rapor adı (örn. firma / tarih)', value: R.baslik || '' });
    baslik.style.cssText = 'flex:1;min-width:200px;font:inherit;padding:6px 8px;border:1px solid var(--kenar,#c5ccd3);border-radius:6px;background:var(--panel-2,#fff);color:inherit';
    baslik.addEventListener('input', function () { R.baslik = baslik.value; R.g = Date.now(); kaydetGec(); });
    UST.appendChild(dugme('← Raporlar', function () { kaydet(); liste(); }));
    UST.appendChild(baslik); UST.appendChild(bar); UST.appendChild(yazi);
    var goster = false;
    UST.appendChild(dugme('⏭ Sıradaki boş alan', function () {
      var td = GOV.querySelector('td.bos'); if (!td) { bildir('Boş alan kalmadı.'); return; }
      td.scrollIntoView({ block: 'center' });
      var b = [].slice.call(td.querySelectorAll('input[type=text],textarea')).filter(function (x) { return x.style.display !== 'none'; })[0]; if (b) { try { b.focus({ preventScroll: true }); } catch (e) {} }
      td.classList.add('rp-vurgu'); setTimeout(function () { td.classList.remove('rp-vurgu'); }, 1200);
    }));
    UST.appendChild(dugme('📱 Saha modu', function () { sahaModu(GOV, guncelle); }));
    UST.appendChild(dugme('Eksikleri göster', function () { goster = !goster; GOV.classList.toggle('rp-eksik', goster); if (goster) { var b = GOV.querySelector('td.bos'); if (b) b.scrollIntoView({ block: 'center' }); } }));
    UST.appendChild(dugme('Boşlara “—” yaz', function () {
      var d = durum(tpl, R); if (!d.eksik.length) return;
      onayla(d.eksik.length + ' eksik alana “—” (uygulanamaz) yazılsın mı? Seçenek gruplarına dokunulmaz.', function () {
        d.eksik.forEach(function (a) { if (a.tur === 'alan') { R.v[a.k] = '—'; var i = GOV.querySelector('[data-k="' + a.k + '"]'); if (i) i.value = '—'; } });
        R.g = Date.now(); kaydet(); guncelle();
      });
    }));
    UST.appendChild(dugme('Word (.docx) indir', function () {
      var d = durum(tpl, R);
      function indir() { Promise.all([fotolariYukle(R), imzaYukle(R)]).then(function (x) { return docxUret(R.tpl, R, x[0], x[1]); }).then(function (u) { dosyaKaydet(dosyaAdiRapor(R, tpl), u); }, function (e) { bildir('Oluşturulamadı: ' + e.message); }); }
      if (d.eksik.length || tutarsizliklar(tpl, R).length) onayla(d.eksik.length + ' boş alan, ' + tutarsizliklar(tpl, R).length + ' tutarsızlık var. Yine de indirilsin mi?', indir); else indir();
    }, true));
    UST.appendChild(dugme('PDF indir', function () {
      // PDF eksik olsa da doğrudan indirilir (yazının görünümünü denemek için); onay sorulmaz
      Promise.all([fotolariYukle(R), imzaYukle(R)]).then(function (x) { return pdfUret(R.tpl, R, x[0], x[1]); }).then(function (u) { dosyaKaydet(dosyaAdiRapor(R, tpl).replace(/\.docx$/, '.pdf'), u); }, function (e) { bildir('Oluşturulamadı: ' + e.message); });
    }, true));
    UST.appendChild(dugme('Yedek (.json)', function () { dosyaKaydet(dosyaAdiRapor(R, tpl).replace(/\.docx$/, '') + '_yedek.json', new TextEncoder().encode(JSON.stringify(R))); }));
    UST.appendChild(dugme('Sil', function () { onayla('Bu rapor silinsin mi?', function () { (R.fo || []).forEach(function (f) { fotoSil(f.id); }); delete DB.raporlar[rid]; DB.silinen[rid] = Date.now(); kaydet(); R.tesis ? tesisSayfa(R.tesis) : liste(); }); }));

    tesisPaneli(R, tpl); var uyBox = el('div', { class: 'rp-yan', id: 'rpUyari', style: 'flex-direction:column;align-items:stretch', hidden: '' }); GOV.appendChild(uyBox);
    cihazPaneli(R, tpl);
    var KH = kusurHucre(tpl), sonucEl = [];
    tpl.ogeler.forEach(function (o) {
      if (o.t === 'p') {
        if (/^\s*\d+\.\s*KUSUR AÇIKLAMALARI/.test(o.m)) { GOV.appendChild(el('p', { class: 'rp-not rp-bas', text: o.m })); GOV.appendChild(kusurPaneli(R, tpl)); return; }
        var pe = el('p', { class: 'rp-not', text: sonucMetni(tpl, R, o.m) }); if (SONUC_RE.test(o.m)) sonucEl.push({ e: pe, x: o.m });
        GOV.appendChild(pe); if (/^\s*\d+\.\s*NOTLAR/.test(o.m)) GOV.appendChild(notlarKutusu(R)); return;
      }
      var kap = el('div', { class: 'rp-tbl-kap' }), tb = el('table', { class: 'rp-tbl' }), cg = el('colgroup'), top = o.grid.reduce(function (s, x) { return s + x; }, 0) || 1;
      o.grid.forEach(function (w) { var c = el('col'); c.style.width = (100 * w / top).toFixed(2) + '%'; cg.appendChild(c); }); tb.appendChild(cg);
      var sl = satirListesi(o, R); if (sl.some(function (x) { return x.blok; })) { kap.style.paddingRight = '60px'; tb.classList.add('rp-blok'); }
      var dvVar = o.rows.some(function (r) { return r.some(function (h) { return h.k === 'alan' && (h.dv || h.dg); }); });
      if (dvVar) kap.appendChild(el('div', { class: 'rp-tbl-arac' }, [dugme('✓ Boşları “Uygun” yap', function () { var n = topluUygun(tb); if (!n) bildir('Bu tabloda boş değerlendirme yok.'); })]));
      sl.forEach(function (e, ei) {
        var r = e.row, ri = e.id, tr = el('tr');
        r.forEach(function (h) {
          if (h.k === 'cont') return;
          var td = el('td'); if (h.span > 1) td.setAttribute('colspan', h.span); if (h.rs > 1) td.setAttribute('rowspan', h.rs);
          var k = anah(o.i, ri, h.c);

          if (h.k === 'etiket') { td.className = 'l'; td.textContent = sonucMetni(tpl, R, h.x); if (SONUC_RE.test(h.x)) sonucEl.push({ e: td, x: h.x }); if (h.x.length <= 4) td.style.whiteSpace = 'nowrap'; }
          else if (h.k === 'alan') {
            td.setAttribute('data-hk', k); td.setAttribute('data-et', h.l || h.b || '');
            var tx = metinKutusu(h) && h.span >= 3;
            var inp = tx ? el('textarea', { 'data-k': k, 'aria-label': h.l || h.b || 'alan' }) : el('input', { type: 'text', 'data-k': k, 'aria-label': h.l || h.b || 'alan' });
            if (/tarih/i.test((h.l || '') + (h.b || ''))) { inp.placeholder = 'gg.aa.yyyy'; inp.addEventListener('dblclick', function () { if (!inp.value) { inp.value = bugun(); inp.dispatchEvent(new Event('input')); } }); }
            if (imzaHucreleri(tpl)[k]) { inp.style.display = 'none'; var kap0 = el('div', { class: 'rp-imza' }); td.appendChild(kap0); imzaCiz(kap0); }
            inp.value = R.v[k] || ''; if (e.blok && otoSutun(h)) { inp.value = String(e.sira); inp.readOnly = true; inp.tabIndex = -1; inp.title = 'Otomatik sıra numarası'; inp.style.cssText = 'opacity:.6;text-align:center'; inp.setAttribute('data-oto', '1'); }
            var gy = gecenYilMetni(oncekiRapor(R), { tur: 'alan', k: k, h: h }); if (gy) inp.placeholder = 'Geçen yıl: ' + gy;
            inp.addEventListener('input', function () { R.v[k] = inp.value; R.g = Date.now(); var et = h.l || ''; if (ORTAK.test(et) && inp.value.trim()) DB.profil[norm(et)] = inp.value; kaydetGec(); guncelle(); });
            td.appendChild(inp);
            if (KH && k === KH.k) { inp.style.display = 'none'; td.appendChild(kusurPaneli(R, tpl)); }
            else if (h.dv) { inp.style.display = 'none'; td.appendChild(degerSecici(h.dv, inp)); }
            else if (h.dg) { inp.style.display = 'none'; td.classList.add('rp-dgh'); td.appendChild(isaretDugme(h.dg, inp, tr)); }
          } else if (h.k === 'sec') {
            td.setAttribute('data-hk', k); td.setAttribute('data-et', h.l || h.b || ''); var gy2 = gecenYilMetni(oncekiRapor(R), { tur: 'sec', k: k, h: h }); if (gy2) td.title = 'Geçen yıl: ' + gy2; var ex = h.o.every(function (x) { return x.e.length <= 24; }), kutu = el('div', { class: 'rp-sec' + (ex && h.o.length <= 3 ? ' kisa' : '') });
            h.o.forEach(function (x, oi) {
              var cb = el('input', { type: 'checkbox', 'data-k': k, 'data-o': oi }); cb.checked = (R.s[k] || []).indexOf(oi) >= 0;
              var sec = function (acik) {
                var s = (R.s[k] || []).slice(), i = s.indexOf(oi);
                if (acik) { if (ex) { s = []; kutu.querySelectorAll('input[type=checkbox]').forEach(function (c) { if (c !== cb) c.checked = false; }); } if (s.indexOf(oi) < 0) s.push(oi); } else if (i >= 0) s.splice(i, 1);
                R.s[k] = s; R.g = Date.now(); kaydetGec(); guncelle();
              };
              cb.addEventListener('change', function () { sec(cb.checked); });
              var sp = el('span', {}), nm = NOKTA_RE.exec(x.e);
              if (nm) {   // "....." yazılan yerler: yazı kutusu
                sp.appendChild(document.createTextNode(x.e.slice(0, nm.index)));
                var yk = el('input', { type: 'text', class: 'rp-nokta', 'data-k': k + '#' + oi, placeholder: 'yazın', 'aria-label': x.e.slice(0, nm.index).trim() || 'değer' }); yk.value = R.v[k + '#' + oi] || ''; yk.style.cssText = 'display:inline-block;width:96px;max-width:100%;';
                yk.addEventListener('input', function () { R.v[k + '#' + oi] = yk.value; if (!yk.value) delete R.v[k + '#' + oi]; R.g = Date.now(); if (yk.value && !cb.checked) { cb.checked = true; sec(true); } else { kaydetGec(); guncelle(); } });
                sp.appendChild(yk); sp.appendChild(document.createTextNode(x.e.slice(nm.index + nm[0].length)));
              } else sp.textContent = x.e;
              kutu.appendChild(el('label', {}, [cb, sp]));
            });
            td.appendChild(kutu);
          }
          tr.appendChild(td);
        });
        if (tr.children.length && Array.prototype.every.call(tr.children, function (c) { return c.className === 'l'; })) tr.className = 'rp-etr';
        if (e.blok && tr.lastChild) {          // satır eylemleri: tablonun en sağında, son sütunun dışında (yükleme tablosundaki gibi)
          var son = tr.lastChild; son.style.position = 'relative'; var ey = el('div', { class: 'rp-eylem' }); son.appendChild(ey);
          var sb = el('button', { type: 'button', class: 'rp-satsil', title: 'Bu satırı sil', 'aria-label': 'Satırı sil', text: '✕' });
          sb.addEventListener('click', function () { var dolu0 = Object.keys(R.v).some(function (kk) { return kk.indexOf(o.i + '.' + e.id + '.') === 0 && R.v[kk]; }); function sil() { var st = KOK.scrollTop; if (satirSil(R, o, e.blok, e.id)) { kaydet(); duzenle(R.id); KOK.scrollTop = st; } else bildir('Tabloda en az bir satır kalmalı.'); } if (dolu0) onayla('Bu satırdaki değerler silinecek. Devam?', sil); else sil(); });
          var kb = el('button', { type: 'button', class: 'rp-satkop', title: 'Bu satırı kopyala (altına)', 'aria-label': 'Satırı kopyala' }); kb.innerHTML = '<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="4" y="4" width="7" height="7" rx="1"/><path d="M1.5 8V2a.5.5 0 0 1 .5-.5h6"/></svg>';
          kb.addEventListener('click', function () { var st = KOK.scrollTop; if (satirKopya(R, o, e.blok, e.id)) { kaydet(); duzenle(R.id); KOK.scrollTop = st; } });
          ey.appendChild(kb); ey.appendChild(sb);
        }
        tb.appendChild(tr);
        var sn = sl[ei + 1];
        if (e.blok && (!sn || sn.blok !== e.blok)) {
          var etr = el('tr'), etd = el('td', { colspan: o.grid.length }); etd.style.cssText = 'background:var(--panel-2,#eef2f6);text-align:center';
          var eb = dugme('＋ Satır ekle', function () { var st = KOK.scrollTop; satirEkle(R, o, e.blok); kaydet(); duzenle(R.id); KOK.scrollTop = st; }); eb.setAttribute('data-satir-ekle', o.i + '.' + e.blok.bs); etd.appendChild(eb);
          var yb = dugme('📋 Excel’den yapıştır', function () { yapistirPenceresi(R, o, e.blok, function () { var st = KOK.scrollTop; duzenle(R.id); KOK.scrollTop = st; }); }); yb.setAttribute('data-yapistir-ac', o.i + '.' + e.blok.bs); yb.style.marginLeft = '8px'; etd.appendChild(yb); etr.appendChild(etd); tb.appendChild(etr);
        }
      });
      kap.appendChild(tb); GOV.appendChild(kap);
    });
    if (YG_BASLIK[tpl.id]) {   // YG formlarında tablonun altındaki "Diğer:" satırına serbest yazı
      var dk = el('div', { class: 'rp-diger' }), dt = el('textarea', { 'data-diger': '1', rows: '3', placeholder: 'Diğer: (istediğiniz notu yazın; Word ve PDF’te “Diğer:” satırına eklenir)', 'aria-label': 'Diğer' }); dt.value = R.v.diger || '';
      dt.addEventListener('input', function () { if (dt.value) R.v.diger = dt.value; else delete R.v.diger; R.g = Date.now(); kaydetGec(); });
      var dsr = el('div', { class: 'rp-ks-acik' }, [dt]), dsd = sesDugmesi(dt); if (dsd) dsr.appendChild(dsd);
      dk.appendChild(el('b', { text: 'Diğer:' })); dk.appendChild(dsr); GOV.appendChild(dk);
    }
    var fp = el('div', { class: 'rp-yan', id: 'rpFoto', style: 'flex-direction:column;align-items:stretch' }), fl = el('div', { style: 'display:flex;flex-wrap:wrap;gap:10px' }), fi = el('input', { type: 'file', accept: 'image/*', multiple: '', id: 'rpFotoSec', 'aria-label': 'Fotoğraf ekle' });
    function fotoCiz() {
      fl.innerHTML = '';
      (R.fo || []).forEach(function (f, i) {
        var im = el('img'); im.style.cssText = 'width:140px;height:100px;object-fit:cover;border-radius:6px;border:1px solid var(--kenar,#ccd)';
        fotoOku(f.id).then(function (v) { if (v) im.src = URL.createObjectURL(new Blob([v.u8], { type: 'image/jpeg' })); });
        var ac = el('input', { type: 'text', placeholder: 'Açıklama (örn. Pano görünümü)', value: f.acik || '', 'aria-label': 'Fotoğraf açıklaması' }); ac.style.width = '140px';
        ac.addEventListener('input', function () { f.acik = ac.value; kaydetGec(); });
        var sil = dugme('Sil', function () { fotoSil(f.id); R.fo.splice(i, 1); R.g = Date.now(); kaydet(); fotoCiz(); });
        var md = el('select', { 'aria-label': 'Fotoğraf hangi maddeye ait', 'data-foto-madde': '1' }); md.style.cssText = 'width:140px;font:inherit;padding:4px';
        md.appendChild(el('option', { value: '', text: '— madde yok —' })); if (f.madde) md.appendChild(el('option', { value: f.madde, text: f.madde.slice(0, 50), selected: '' }));
        md.addEventListener('focus', function () { var cur = f.madde || '', gor = {}; md.innerHTML = ''; md.appendChild(el('option', { value: '', text: '— madde yok —' }));
          degerlendirmeSatirlari(GOV).map(function (m) { return m.etiket; }).concat(kusurListe(tpl, R).map(function (x) { return x.madde; })).forEach(function (et) { et = (et || '').trim(); if (!et || gor[et]) return; gor[et] = 1; var o = el('option', { value: et, text: et.slice(0, 50) }); if (et === cur) o.selected = true; md.appendChild(o); }); });
        md.addEventListener('change', function () { if (md.value) f.madde = md.value; else delete f.madde; R.g = Date.now(); kaydetGec(); });
        fl.appendChild(el('div', { class: 'rp-foto', style: 'display:flex;flex-direction:column;gap:4px' }, [im, md, ac, sil]));
      });
    }
    fi.addEventListener('change', function () {
      var dl = Array.prototype.slice.call(fi.files); R.fo = R.fo || [];
      dl.reduce(function (p, file) { return p.then(function () { return resimKucult(file).then(function (v) { var id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); return fotoYaz(id, v).then(function () { R.fo.push({ id: id, acik: '' }); }); }); }).catch(function () { bildir(file.name + ' okunamadı'); }); }, Promise.resolve()).then(function () { R.g = Date.now(); kaydet(); fotoCiz(); fi.value = ''; });
    });
    var kam = el('input', { type: 'file', accept: 'image/*', capture: 'environment', id: 'rpFotoKam', 'aria-label': 'Kamerayla fotoğraf çek' }); kam.addEventListener('change', function () { var dt = new DataTransfer(); Array.prototype.forEach.call(kam.files, function (f) { dt.items.add(f); }); fi.files = dt.files; fi.dispatchEvent(new Event('change')); kam.value = ''; });
    var kamEt = el('label', { class: 'rp-d', style: 'display:inline-block;width:max-content' }, [el('span', { text: '📷 Kamerayla çek' }), kam]); kam.style.display = 'none';
    fp.appendChild(el('b', { text: 'Fotoğraflar (Word ve PDF çıktısının sonuna eklenir)' })); fp.appendChild(kamEt); fp.appendChild(fi); fp.appendChild(fl); GOV.appendChild(fp); fotoCiz();
    function imzaCiz(kap) {
      kap.innerHTML = '';
      var satir = el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;align-items:center' });
      [['imza', 'İmza'], ['kase', 'Kaşe/mühür']].forEach(function (x) {
        if (!R[x[0]]) return; var im = el('img'); im.style.cssText = 'height:44px;max-width:110px;object-fit:contain;border:1px solid var(--kenar,#ccd);border-radius:4px;background:#fff'; im.alt = x[1];
        fotoOku(R[x[0]].id).then(function (v) { if (v) im.src = URL.createObjectURL(new Blob([v.u8], { type: v.t === 'png' ? 'image/png' : 'image/jpeg' })); });
        satir.appendChild(im); satir.appendChild(dugme('Kaldır', function () { R[x[0]] = null; R.g = Date.now(); kaydet(); imzaCiz(kap); guncelle(); }));
      });
      kap.appendChild(satir);
      var b = el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:4px' });
      b.appendChild(dugme(R.imza ? 'İmzayı yenile' : 'İmza at', function () { imzaPadi().then(function (v) { if (!v) return; var id = 'i' + Date.now().toString(36); fotoYaz(id, v).then(function () { R.imza = { id: id }; if (v.sakla) DB.imzam = { id: id }; R.g = Date.now(); kaydet(); imzaCiz(kap); guncelle(); }); }); }));
      if (!R.imza && DB.imzam) b.appendChild(dugme('Kayıtlı imzamı kullan', function () { R.imza = { id: DB.imzam.id }; R.g = Date.now(); kaydet(); imzaCiz(kap); guncelle(); }));
      var kf = el('input', { type: 'file', accept: 'image/*', 'aria-label': 'Kaşe veya mühür görseli' }); kf.style.cssText = 'max-width:150px;font-size:11px';
      kf.addEventListener('change', function () { if (!kf.files[0]) return; resimKucult(kf.files[0]).then(function (v) { var id = 'k' + Date.now().toString(36); return fotoYaz(id, v).then(function () { R.kase = { id: id }; R.g = Date.now(); kaydet(); imzaCiz(kap); guncelle(); }); }); });
      b.appendChild(kf); kap.appendChild(b);
    }
    function guncelle() {
      var d = durum(tpl, R), satirDolu = {};
      yazi.textContent = d.tamam + '/' + d.gerekli + ' dolu · ' + d.eksik.length + ' eksik'; yazi.className = 'rp-sayi' + (d.eksik.length ? ' rp-uyari' : '');
      ilerle.style.width = (d.gerekli ? 100 * d.tamam / d.gerekli : 0) + '%';
      var U = tutarsizliklar(tpl, R), ub = GOV.querySelector('#rpUyari');
      if (ub) { ub.hidden = !U.length; ub.innerHTML = ''; if (U.length) { ub.appendChild(el('b', { class: 'rp-uyari', text: '⚠ ' + U.length + ' tutarsızlık (indirmeyi engellemez, kontrol edin)' })); U.forEach(function (u) { var b = el('button', { type: 'button', class: 'rp-d', text: u.m }); b.style.textAlign = 'left'; b.addEventListener('click', function () { var t = GOV.querySelector('[data-hk="' + u.k + '"]'); if (t) { t.scrollIntoView({ block: 'center' }); var i = t.querySelector('input,textarea'); if (i) i.focus(); } }); ub.appendChild(b); }); } }
      R._uyari = U.length;
      if (R._kusurYenile) R._kusurYenile(); sonucEl.forEach(function (q) { q.e.textContent = sonucMetni(tpl, R, q.x); });
      GOV.querySelectorAll('td.bos').forEach(function (t) { t.classList.remove('bos'); });
      d.eksik.forEach(function (a) { var t = GOV.querySelector('[data-hk="' + a.k + '"]'); if (t) t.classList.add('bos'); });
    }
    guncelle(); window.scrollTo(0, 0); KOK.scrollTop = 0;
    R._guncelle = guncelle;
  }
  function dosyaAdiRapor(R, tpl) { return (R.baslik || tpl.ad).replace(/[\\/:*?"<>|]+/g, ' ').trim().replace(/\s+/g, '_') + '.docx'; }


  function tesisPaneli(R, tpl) {
    var kutu = el('div', { class: 'rp-yan', id: 'rpTesis' }), sec = el('select', { 'aria-label': 'Tesis' }), bilgi = el('span', { class: 'rp-not' });
    function doldur() {
      sec.innerHTML = ''; sec.appendChild(el('option', { value: '', text: 'Tesis seç…' }));
      Object.keys(DB.tesisler).forEach(function (k) { var o = el('option', { value: k, text: DB.tesisler[k].ad }); if (R.tesis === k) o.selected = true; sec.appendChild(o); });
      var P = oncekiRapor(R); bilgi.textContent = R.tesis ? (P ? 'Bu tesisin önceki raporu: ' + (P.baslik || new Date(P.g).toLocaleDateString('tr-TR')) + ' — boş alanlarda “Geçen yıl” değeri soluk görünür.' : 'Bu tesis için önceki rapor yok.') : '';
    }
    doldur();
    sec.addEventListener('change', function () { R.tesis = sec.value || null; R.g = Date.now(); kaydet(); duzenle(R.id); });
    kutu.appendChild(el('b', { text: 'Tesis:' })); kutu.appendChild(sec);
    kutu.appendChild(dugme('Yeni tesis', function () {
      sor('Yeni tesis', [{ e: 'Tesis adı (örn. “X Apartmanı” veya firma/adres):' }], function (v) { var id = tesisEkle(v[0]); R.tesis = id; R.g = Date.now(); kaydet(); duzenle(R.id); });
    }));
    kutu.appendChild(dugme('Geçen yıldan doldur', function () {
      var n = gecenYildanDoldur(R); kaydet(); if (!n) { bildir(oncekiRapor(R) ? 'Doldurulacak boş kimlik alanı kalmadı.' : 'Bu tesis için önceki rapor yok.'); return; }
      duzenle(R.id);
    }));
    kutu.appendChild(bilgi); GOV.appendChild(kutu);
  }

  /* Ölçüm cihazı kütüphanesi: kalibrasyon bilgisini bir kez kaydet, her rapora tek tıkla uygula; süresi geçeni uyar. */
  function cihazPaneli(R, tpl) {
    var L = alanlar(tpl).filter(function (a) { return a.tur === 'alan' && CIHAZ_ET.indexOf(norm(a.h.l)) >= 0; });
    if (!L.length) return;
    var kutu = el('div', { class: 'rp-yan' }), sec = el('select', { 'aria-label': 'Kayıtlı ölçüm cihazı' });
    function doldur() {
      sec.innerHTML = ''; sec.appendChild(el('option', { value: '', text: 'Kayıtlı cihaz seç…' }));
      DB.cihazlar.forEach(function (c, i) { var b = tarihCoz(c.gecerlilik), gec = b && b < new Date(); sec.appendChild(el('option', { value: i, text: c.ad + ' · ' + (c.seri || '-') + (gec ? ' (KALİBRASYON SÜRESİ DOLMUŞ)' : '') })); });
    }
    doldur();
    kutu.appendChild(el('b', { text: 'Ölçüm cihazı:' })); kutu.appendChild(sec);
    kutu.appendChild(dugme('Rapora uygula', function () {
      if (sec.value === '') { bildir(DB.cihazlar.length ? 'Önce listeden bir ölçüm cihazı seçin.' : 'Kayıtlı cihaz yok. Önce “Yeni cihaz kaydet” ile cihazı ekleyin.'); return; }
      var c = DB.cihazlar[+sec.value]; if (!c) return;
      var b = tarihCoz(c.gecerlilik);
      if (b && b < new Date()) onayla('Bu cihazın kalibrasyon geçerlilik tarihi geçmiş. Yine de uygulansın mı?', uygula); else uygula();
      function uygula() {
      var bos = { 'cihaz adı': c.ad, 'kalibrasyon tarihi': c.tarih, 'kalibrasyon geçerlilik tarihi': c.gecerlilik, 'seri numarası': c.seri };
      var grp = {}; L.forEach(function (a) { var g = a.ti + '.' + a.ri + '.' + a.h.g; (grp[a.ti + '|' + Math.floor(a.h.g / 2)] = grp[a.ti + '|' + Math.floor(a.h.g / 2)] || []).push(a); });
      var ilk = Object.keys(grp).map(function (k) { return grp[k]; }).filter(function (g) { return g.every(function (a) { return !String(R.v[a.k] || '').trim(); }); })[0] || [];
      ilk.forEach(function (a) { var v = bos[norm(a.h.l)]; if (v) { R.v[a.k] = v; var i = GOV.querySelector('[data-k="' + a.k + '"]'); if (i) i.value = v; } });
      R.g = Date.now(); kaydet(); R._guncelle && R._guncelle();
      }
    }));
    kutu.appendChild(dugme('Yeni cihaz kaydet', function () {
      sor('Yeni ölçüm cihazı', [{ e: 'Cihaz adı / modeli:' }, { e: 'Seri numarası:' }, { e: 'Kalibrasyon tarihi (gg.aa.yyyy):' }, { e: 'Kalibrasyon geçerlilik tarihi (gg.aa.yyyy):' }], function (v) {
        DB.cihazlar.push({ ad: v[0], seri: v[1], tarih: v[2], gecerlilik: v[3] }); kaydet(); doldur(); sec.value = String(DB.cihazlar.length - 1);
      });
    }));
    var ug = DB.cihazlar.filter(function (c) { var b = tarihCoz(c.gecerlilik); return b && b < new Date(); });
    if (ug.length) kutu.appendChild(el('span', { class: 'rp-uyari', text: '⚠ ' + ug.length + ' kayıtlı cihazın kalibrasyon süresi dolmuş' }));
    GOV.appendChild(kutu);
  }

  /* ---------------------------------------------------------------- dosya işlemleri */
  function dosyaKaydet(ad, veri) {
    var c = window.claude;
    if (c && c.use) { c.use('downloads').then(function (dl) { if (!dl) return yerel(ad, veri); return dl.save({ filename: ad, data: veri }).catch(function (e) { if (!(e && e.code === 'declined')) bildir('İndirilemedi: ' + ((e && e.message) || 'hata')); }); }); return; }
    yerel(ad, veri);
  }
  function yerel(ad, veri) { var u = URL.createObjectURL(new Blob([veri])), a = el('a', { href: u, download: ad }); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 500); }
  function yedekIce() {
    var f = el('input', { type: 'file', accept: '.json,application/json' });
    f.addEventListener('change', function () {
      var r = new FileReader(); r.onload = function () {
        try {
          var o = JSON.parse(r.result), n = 0;
          if (o && o.raporlar) { Object.keys(o.raporlar).forEach(function (k) { if (SB[o.raporlar[k].tpl]) { DB.raporlar[k] = o.raporlar[k]; n++; } }); (o.cihazlar || []).forEach(function (c) { DB.cihazlar.push(c); }); Object.keys(o.tesisler || {}).forEach(function (k) { DB.tesisler[k] = o.tesisler[k]; }); Object.keys(o.profil || {}).forEach(function (k) { DB.profil[k] = o.profil[k]; }); }
          else if (o && o.tpl && SB[o.tpl]) { o.id = o.id || 'r' + Date.now().toString(36); DB.raporlar[o.id] = o; n = 1; }
          var fp = Object.keys(o.foto || {}).map(function (id) { var c = o.foto[id], v = {}; Object.keys(c).forEach(function (k) { v[k] = k === 'u8' ? b64(c[k]) : c[k]; }); return fotoYaz(id, v); });
          Promise.all(fp).then(function () { kaydet(); liste(); bildir(n + ' rapor içe aktarıldı' + (fp.length ? ' (' + fp.length + ' fotoğraf/imza dahil)' : '') + '.'); });
        } catch (e) { bildir('Yedek okunamadı: ' + e.message); }
      }; r.readAsText(f.files[0]);
    });
    f.click();
  }

  /* ---------------------------------------------------------------- bağlantı + test arayüzü */
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#raporAc')) ac(); });
  function hashKontrol() { var k = kodCoz(location.hash); if (k && /[#?&]t=/.test(location.hash)) kodlaAc(k); }
  window.addEventListener('hashchange', hashKontrol);
  bulutBaslat(); setTimeout(hashKontrol, 400);
  window.TuelsanRapor = { benzerindenBasla: benzerindenBasla, tabloYapistir: tabloYapistir, ac: ac, kapat: kapat, sablonlar: SB, alanlar: alanlar, durum: durum, docxUret: docxUret, zipOku: zipOku, DB: function () { return DB; }, yeni: yeni, duzenle: duzenle, tesisSayfa: tesisSayfa, tesisEkle: tesisEkle, qrMetin: qrMetin, kodCoz: kodCoz, kodlaAc: kodlaAc, bulut: BULUT, bulutEsitle: bulutEsitle, tutarsizliklar: tutarsizliklar, gecenYildanDoldur: gecenYildanDoldur, oncekiRapor: oncekiRapor, pdfUret: pdfUret, imzaHucreleri: imzaHucreleri, satirEkle: satirEkle, satirKopya: satirKopya, satirSil: satirSil, satirListesi: satirListesi, bloklarBul: bloklarBul, imzaYukle: imzaYukle, fotolariYukle: fotolariYukle, resimKucult: resimKucult };
})();
