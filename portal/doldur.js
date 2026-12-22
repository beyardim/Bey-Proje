(function () {
  var ID = 'tuelsan-panel';
  var eski = document.getElementById(ID);
  if (eski) eski.remove();

  function norm(s) {
    return String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD')
      .replace(/[̀-ͯ]/g, '').replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]/g, '');
  }
  function normTam(s) {
    return String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD')
      .replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
  }
  function belgeler() {
    var d = [document];
    for (var i = 0; i < window.frames.length; i++) {
      try { if (window.frames[i].document) d.push(window.frames[i].document); } catch (e) {}
    }
    return d;
  }
  function gorunur(el) {
    if (el.disabled || el.readOnly) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  // v185: SEDAŞ portalı Kendo UI kullanır: gerçek <input> gizli, ekrandaki parça ayrı bir kap (wrapper). Alanlar Kendo bileşeninin kendi arayüzüyle (value / select / change) doldurulur.
  var KENDO = ['kendoDropDownList', 'kendoComboBox', 'kendoNumericTextBox', 'kendoMaskedTextBox', 'kendoAutoComplete', 'kendoDatePicker', 'kendoTimePicker'];
  function jq() { return window.jQuery || window.$ || (window.kendo && window.kendo.jQuery) || null; }
  function widget(el) {
    var j = jq(); if (!j || !el) return null;
    for (var i = 0; i < KENDO.length; i++) { try { var w = j(el).data(KENDO[i]); if (w) return w; } catch (e) {} }
    return null;
  }
  function wGorunur(w) { var k = w && w.wrapper && w.wrapper[0]; if (!k) return false; var r = k.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function kontroller() {
    var out = [];
    belgeler().forEach(function (d) {
      d.querySelectorAll('input, select, textarea').forEach(function (el) {
        var t = (el.type || '').toLowerCase();
        if (['hidden', 'button', 'submit', 'reset', 'file', 'image', 'checkbox', 'radio', 'password', 'search'].indexOf(t) >= 0) return;
        if (el.closest('#' + ID)) return;
        if (el.classList && el.classList.contains('k-formatted-value')) return;   // Kendo sayı kutusunun görüntü kopyası
        var w = widget(el);
        if (w) { if (wGorunur(w)) out.push(el); return; }                         // devre dışı (bağlı liste) olsa da görünür bileşen alınır
        if (!gorunur(el)) return;
        out.push(el);
      });
    });
    return out;
  }
  function metinHaric(kap, el) {
    var c = kap.cloneNode(true);
    c.querySelectorAll('select, option, input, textarea, button, script, style').forEach(function (x) { x.remove(); });
    return c.textContent;
  }
  function etiket(el) {
    var d = el.ownerDocument, t = '';
    if (el.id) {
      var l = d.querySelector('label[for="' + (window.CSS && CSS.escape ? CSS.escape(el.id) : el.id) + '"]');
      if (l) t = l.textContent;
    }
    if (!t && el.closest('label')) t = metinHaric(el.closest('label'), el);
    if (!t && el.getAttribute('aria-labelledby')) {
      t = el.getAttribute('aria-labelledby').split(/\s+/).map(function (i) {
        var x = d.getElementById(i); return x ? x.textContent : '';
      }).join(' ');
    }
    if (!t && el.getAttribute('aria-label')) t = el.getAttribute('aria-label');
    if (!t) {
      var p = el.parentElement;
      for (var i = 0; i < 6 && p; i++) {
        if (p.querySelectorAll('input:not([type=hidden]), select, textarea').length > 1) break;
        var m = metinHaric(p, el);
        if (m && m.trim()) { t = m; break; }
        p = p.parentElement;
      }
    }
    if (!t) {   // tablo düzeni: aynı satırdaki önceki hücre
      var td = el.closest('td');
      if (td && td.previousElementSibling) t = td.previousElementSibling.textContent;
    }
    if (!t) t = el.getAttribute('placeholder') || el.getAttribute('name') || el.id || '';
    return t.replace(/\*/g, '').trim();
  }
  // v185: açılır listede ilk seçenek "İl Seç..." gibi yer tutucuysa alan adı oradan da okunur (yan yana iki liste ortak kapsayıcıda olduğundan etiket bulunamıyordu)
  function yerTutucu(el) {
    var t = '';
    if (el.tagName === 'SELECT') { if (!el.options.length) return ''; t = (el.options[0].text || '').trim(); }
    else if (widget(el)) t = etiket(el);
    else return '';
    if (!/se[çc][\s.…]*$/i.test(t)) return '';
    return t.replace(/[\s.…]*se[çc][\s.…]*$/i, '').trim();
  }
  function puan(alan, lab) {
    var a = norm(alan), b = norm(lab);
    if (!a || !b) return 0;
    if (a === b) return 100;
    if (b.length < 2) return 0;
    if (b.indexOf(a) === 0 || a.indexOf(b) === 0) return 60 - Math.abs(a.length - b.length);
    if (a.length >= 4 && b.indexOf(a) >= 0) return 40 - Math.abs(a.length - b.length) / 2;
    if (b.length >= 4 && a.indexOf(b) >= 0) return 30 - Math.abs(a.length - b.length) / 2;
    return 0;
  }
  function olay(el, ad) {
    var e;
    try { e = new Event(ad, { bubbles: true }); } catch (x) { e = document.createEvent('Event'); e.initEvent(ad, true, true); }
    el.dispatchEvent(e);
  }
  // portal listelerinde sık geçen karşılıklar (ör. Alçak Gerilim = AG, Konut = Mesken)
  var SINON = { alcakgerilim: ['AG', 'Alçak'], ortagerilim: ['OG', 'Orta'], konut: ['Mesken'], mesken: ['Konut'], ticarethane: ['Ticari', 'Ticarethane (İşyeri)', 'İşyeri'], monofaze: ['Tek faz', '1 faz', 'Monofaze'], trifaze: ['Üç faz', '3 faz', 'Trifaze'], kombi: ['Kombi'], sanayi: ['Sanayi'] };
  function wDeger(el, w, v) {
    var ad = (w.options && w.options.name) || '', vurgu = function () { if (w.wrapper && w.wrapper[0]) w.wrapper[0].style.outline = '2px solid #2e9e4f'; };
    try {
      if (w.element && w.element.prop && w.element.prop('disabled')) return 'secenek';          // bağlı liste henüz açılmadı: sonra yeniden denenir
      if (ad === 'DropDownList' || ad === 'ComboBox' || ad === 'AutoComplete') {
        var ds = w.dataSource, veri = ds && ds.data ? ds.data() : [];
        if (!veri.length) { try { ds.read(); } catch (e) {} el.__sec = ''; return 'secenek'; }
        var tf = w.options.dataTextField;
        // her kayıttan aranabilir metinler: metin alanı önce, sonra nesnenin tüm metin / sayı değerleri
        var mt = function (it) {
          if (it == null) return [];
          if (typeof it !== 'object') return [String(it)];
          var o = [], k; if (tf && it[tf] != null) o.push(String(it[tf]));
          for (k in it) { if (k.charAt(0) === '_' || k === 'uid' || k === 'parent') continue; var x = it[k]; if ((typeof x === 'string' || typeof x === 'number') && o.indexOf(String(x)) < 0) o.push(String(x)); }
          return o;
        };
        var aday = [v].concat(SINON[normTam(v)] || []), idx = -1, i2, a2, m2;
        for (a2 = 0; a2 < aday.length && idx < 0; a2++) { var nv = normTam(aday[a2]); if (!nv) continue; for (i2 = 0; i2 < veri.length && idx < 0; i2++) if (mt(veri[i2]).some(function (t) { return normTam(t) === nv; })) idx = i2; }
        for (a2 = 0; a2 < aday.length && idx < 0; a2++) { var nv2 = normTam(aday[a2]); if (!nv2) continue; for (i2 = 0; i2 < veri.length && idx < 0; i2++) { var n = normTam(mt(veri[i2])[0]); if (n.length > 2 && nv2.length > 2 && (n.indexOf(nv2) >= 0 || nv2.indexOf(n) >= 0)) idx = i2; } }
        if (idx < 0) { el.__sec = veri.slice(0, 14).map(function (it) { return mt(it)[0]; }).join(' | '); return 'secenek'; }
        var kayit = veri[idx];
        if (ad === 'AutoComplete') { w.value(mt(kayit)[0]); w.trigger('change'); vurgu(); return 'tamam'; }
        // v185: "Seçiniz." gibi bir optionLabel varsa dizin kayar (ilk kayıt seçilemiyordu): kayıt nesnesinin kendisiyle seçilir, sonra doğrulanır
        w.select(function (d) { return d === kayit; });
        var secili = function () { var di = w.dataItem ? w.dataItem() : null; return di === kayit || (di && mt(di)[0] === mt(kayit)[0]); };
        if (!secili()) { var vf = w.options.dataValueField; if (vf && kayit && kayit[vf] != null) w.value(kayit[vf]); else w.value(mt(kayit)[0]); }
        if (!secili()) { el.__sec = 'seçilemedi: ' + mt(kayit)[0]; return 'secenek'; }
        w.trigger('change'); vurgu(); return 'tamam';
      }
      if (ad === 'NumericTextBox') { var sv = String(v), q = parseFloat(sv.indexOf(',') >= 0 ? sv.replace(/\./g, '').replace(',', '.') : sv); if (isNaN(q)) return 'secenek'; w.value(q); w.trigger('change'); vurgu(); return 'tamam'; }
      w.value(v); w.trigger('change'); vurgu(); return 'tamam';
    } catch (e) { return 'secenek'; }
  }
  function deger(el, v) {
    var kw = widget(el); if (kw) return wDeger(el, kw, v);
    if (el.tagName === 'SELECT') {
      var nv = normTam(v), sec = null, opts = Array.prototype.slice.call(el.options);
      opts.forEach(function (o) { if (!sec && normTam(o.text) === nv) sec = o; });
      opts.forEach(function (o) { if (!sec && normTam(o.value) === nv) sec = o; });
      opts.forEach(function (o) { var n = normTam(o.text); if (!sec && n && nv && (n.indexOf(nv) >= 0 || nv.indexOf(n) >= 0) && n.length > 2) sec = o; });
      if (!sec) return 'secenek';
      el.focus(); el.value = sec.value; sec.selected = true;
    } else {
      var proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      var w = el.ownerDocument.defaultView;
      if (w && w !== window) proto = el.tagName === 'TEXTAREA' ? w.HTMLTextAreaElement.prototype : w.HTMLInputElement.prototype;
      el.focus();
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
    }
    olay(el, 'input'); olay(el, 'change'); olay(el, 'blur');
    el.style.outline = '2px solid #2e9e4f';
    return 'tamam';
  }
  function radyoDene(alan, v) {   // seçenek düğmeleri (AG / OG gibi)
    var nv = normTam(v), bulunan = null;
    belgeler().forEach(function (d) {
      d.querySelectorAll('input[type=radio]').forEach(function (r) {
        if (bulunan || !gorunur(r)) return;
        if (normTam(etiket(r)) !== nv && normTam(r.value) !== nv) return;
        var p = r.parentElement, uygun = false;
        for (var i = 0; i < 6 && p; i++) {
          if (puan(alan, p.textContent.slice(0, 200)) > 0 || norm(p.textContent).indexOf(norm(alan)) >= 0) { uygun = true; break; }
          p = p.parentElement;
        }
        if (uygun) bulunan = r;
      });
    });
    if (!bulunan) return false;
    bulunan.click(); olay(bulunan, 'change');
    return true;
  }
  function coz(metin) {
    metin = String(metin || '').trim().replace(/^"|"$/g, '');
    if (metin.indexOf('TUELSAN1') !== 0) {   // v185: "Abone tablosunu kopyala" çıktısı (sekmeli satırlar) de kabul edilir: yalnız abone tablosu doldurulur
      var sat = metin.split(/\r?\n/).map(function (x) { return x.split('\t'); }).filter(function (c) { return c.length >= 10; });
      if (!sat.length) return null;
      var bos = []; bos.abone = sat; return bos;
    }
    var alanlar = []; alanlar.abone = [];
    metin.split('§').slice(1).forEach(function (p) {
      var i = p.indexOf('=>');
      if (p.indexOf('@abone=>') === 0) { alanlar.abone.push(p.slice(8).split('|')); return; }
      if (i > 0) { var ad = p.slice(0, i).trim(), ist = ad.charAt(0) === '?'; alanlar.push({ ad: ist ? ad.slice(1).trim() : ad, v: p.slice(i + 2).trim(), istege: ist }); }   // v158: '?' isteğe bağlı alan (portalda yoksa listelenmez)
    });
    return alanlar;
  }
  // v134: önce eşleştir (yazmadan), kullanıcı önizlemede onaylar, sonra yalnız seçilenler yazılır. Güven: eşleşme puanından
  // (100 tam ad, ≥ 55 baştan eşleşme: yüksek; 30–54 parça eşleşme: orta, işaretli gelir; < 30 düşük, işaretsiz gelir).
  function guven(p) { return p >= 55 ? 'yuksek' : p >= 30 ? 'orta' : 'dusuk'; }
  function planla(alanlar) {
    var kl = kontroller(), etk = kl.map(etiket), alt = kl.map(yerTutucu), ciftler = [];
    alanlar.forEach(function (a, ai) {
      a.durum = a.v ? 'yok' : 'bos'; a.el = null; a.hedef = ''; a.puan = 0;
      if (!a.v) return;
      kl.forEach(function (el, ki) {
        var nl = norm(etk[ki]) + '|' + norm(alt[ki]);
        if (a.ad === 'Cadde / Sokak' && !(nl.indexOf('cadde') >= 0 && nl.indexOf('sokak') >= 0)) return;
        var p = Math.max(puan(a.ad, etk[ki]), puan(a.ad, alt[ki])); if (p > 0) ciftler.push([p, ai, ki]);
      });
    });
    ciftler.sort(function (x, y) { return y[0] - x[0]; });
    var kulA = {}, kulK = {};
    ciftler.forEach(function (c) {
      var a = alanlar[c[1]], el = kl[c[2]];
      if (kulA[c[1]] || kulK[c[2]]) return;
      kulA[c[1]] = 1; kulK[c[2]] = 1;
      a.el = el; a.hedef = (puan(a.ad, etk[c[2]]) >= c[0] ? etk[c[2]] : alt[c[2]]); a.puan = c[0]; a.guven = guven(c[0]); a.durum = 'plan';
      a.secili = a.guven !== 'dusuk';
    });
    // v185: etiketi tanınmayan alanlar için yedek: alan adıyla aynı kısa metni bulup ondan sonra gelen ilk boş denetimi al
    var kul = []; alanlar.forEach(function (a) { if (a.el) kul.push(a.el); });
    alanlar.forEach(function (a) {
      if (a.durum !== 'yok' || !a.v) return;
      var hedefN = norm(a.ad), bul = null;
      belgeler().forEach(function (d) {
        if (bul) return;
        d.querySelectorAll('label, span, div, p, b, strong, small, legend, h5, h6, td, th').forEach(function (e) {
          if (bul || e.closest('#' + ID)) return;
          var tx = metinHaric(e, null); if (!tx || tx.length > 60 || norm(tx) !== hedefN) return;
          var ust = e.parentElement && e.parentElement.parentElement;
          for (var k = 0; k < kl.length; k++) {
            var c = kl[k]; if (kul.indexOf(c) >= 0 || e.contains(c)) continue;
            if (!(e.compareDocumentPosition(c) & 4)) continue;       // e'den sonra gelmeli
            if (ust && ust.contains(c)) { bul = c; break; }
            break;
          }
        });
      });
      if (bul) { a.el = bul; kul.push(bul); a.hedef = a.ad + ' (yakın metin)'; a.puan = 45; a.guven = 'orta'; a.durum = 'plan'; a.secili = true; }
    });
    return alanlar;
  }
  function yaz(alanlar, ustYaz) {
    alanlar.forEach(function (a) {
      if (a.durum !== 'plan') return;
      if (!a.secili) { a.durum = 'atlandi'; return; }
      var el = a.el;
      if (el.tagName !== 'SELECT' && el.value && el.value.trim() && !ustYaz) { a.durum = 'dolu'; return; }
      a.durum = deger(el, a.v);
      if (a.durum === 'tamam' && a.guven !== 'yuksek') el.style.outline = '3px solid #e8a400';   // kontrol edilmesi gereken
    });
    alanlar.forEach(function (a) {
      if (a.durum === 'yok' && radyoDene(a.ad, a.v)) a.durum = 'tamam';
    });
    // birleşik "Cadde / Sokak" ile ayrı Cadde, Sokak alanlarından biri dolduysa diğeri gerekmez
    var ad = {}; alanlar.forEach(function (a) { ad[a.ad] = a; });
    if (ad['Cadde / Sokak'] && (ad['Cadde'] || ad['Sokak'])) {
      var ayri = (ad['Cadde'] && ad['Cadde'].durum === 'tamam') || (ad['Sokak'] && ad['Sokak'].durum === 'tamam');
      if (ayri && ad['Cadde / Sokak'].durum === 'yok') ad['Cadde / Sokak'].durum = 'gereksiz';
      if (ad['Cadde / Sokak'].durum === 'tamam') ['Cadde', 'Sokak'].forEach(function (k) { if (ad[k] && ad[k].durum === 'yok') ad[k].durum = 'gereksiz'; });
    }
    return alanlar;
  }

  // v185: abone tablosu: sütunlar sınıf adlarından bulunur (blok-dropdown, pano-dropdown, pano-derinlik, pano-en, pano-boy, bagimsiz-no, tesisat-dropdown, kurulu-guc, talep-guc, sayac-dropdown);
  // blok seçilince pano listesi yüklenir, o yüzden her adım beklenir
  var SINIF = ['blok-dropdown', 'pano-dropdown', 'pano-derinlik', 'pano-en', 'pano-boy', 'bagimsiz-no', 'tesisat-dropdown', 'kurulu-guc', 'talep-guc', 'sayac-dropdown'];
  function tabloSatirlari() {
    var out = [], gor = [];
    belgeler().forEach(function (d) {
      d.querySelectorAll('input.blok-dropdown').forEach(function (b) {
        var w = widget(b), g = w ? wGorunur(w) : gorunur(b); if (!g) return;
        var tr = b.closest('tr') || b.closest('[role=row]') || b.parentElement.parentElement;
        if (gor.indexOf(tr) >= 0) return; gor.push(tr);
        var h = {}; SINIF.forEach(function (c) { h[c] = tr.querySelector('input.' + c + ':not(.k-formatted-value)'); });
        out.push(h);
      });
    });
    return out;
  }
  function bekleKos(kos, cb, max) { var n = 0, t = setInterval(function () { n++; var k = false; try { k = kos(); } catch (e) {} if (k || n >= max) { clearInterval(t); cb(k); } }, 300); }
  function tabloDoldur(satirlar, bitti, ic) {
    var gv = tabloSatirlari(), ok = 0, sorun = [];
    if (gv.length < satirlar.length && !ic) {   // satır yoksa abonelik sayısı yazılıp satırların oluşması beklenir
      var ac = null; kontroller().forEach(function (el) { if (!ac && norm(etiket(el)).indexOf('aboneliksayisi') === 0) ac = el; });
      if (ac) {
        deger(ac, String(satirlar.length)); olay(ac, 'keyup');
        bekleKos(function () { return tabloSatirlari().length >= satirlar.length; }, function () { tabloDoldur(satirlar, bitti, true); }, 14);
        return;
      }
    }
    if (!gv.length) { bitti(0, 'Abone tablosu bu sayfada görünmüyor (Dijital Onaylı Proje formunu açıp abonelik sayısını girin).'); return; }
    if (gv.length < satirlar.length) sorun.push('portalda ' + gv.length + ' satır var, ' + satirlar.length + ' abone gönderiliyor: abonelik sayısını artırın');
    var i = 0, n = Math.min(satirlar.length, gv.length);
    function yaz1(h, c, val, ad, no) {
      var el = h[c]; if (!el || val === '' || val == null) return;
      var d = deger(el, val); if (d === 'tamam') ok++; else sorun.push(no + '. satır ' + ad + ' "' + val + '" yazılamadı' + (el.__sec ? ' (liste: ' + el.__sec + ')' : ''));
    }
    function satir() {
      if (i >= n) { bitti(ok, sorun.join('; ')); return; }
      var v = satirlar[i], h = gv[i], no = i + 1; i++;
      var blokDeg = function () { return deger(h['blok-dropdown'], v[0]); };
      if (blokDeg() === 'tamam') ok++; else { sorun.push(no + '. satır Blok "' + v[0] + '" yazılamadı' + (h['blok-dropdown'].__sec ? ' (liste: ' + h['blok-dropdown'].__sec + ')' : '')); }
      var pw = widget(h['pano-dropdown']);
      bekleKos(function () { return pw && pw.dataSource && pw.dataSource.data().length > 0 && !(pw.element.prop('disabled')); }, function (hazir) {
        if (hazir) {
          var veri = pw.dataSource.data(), nn = parseInt(v[1], 10), ix = isNaN(nn) ? 0 : Math.min(veri.length, Math.max(1, nn)) - 1;
          var kp = veri[ix]; pw.select(function (d) { return d === kp; }); pw.trigger('change'); ok++;
        } else sorun.push(no + '. satır Sayaç panosu listesi açılmadı');
        yaz1(h, 'pano-derinlik', v[2], 'Derinlik', no); yaz1(h, 'pano-en', v[3], 'En', no); yaz1(h, 'pano-boy', v[4], 'Boy', no);
        var bn = h['bagimsiz-no']; if (bn && v[5]) { var pr = bn.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(pr, 'value').set.call(bn, v[5]); olay(bn, 'input'); olay(bn, 'change'); ok++; }
        yaz1(h, 'tesisat-dropdown', v[6], 'Tesisat türü', no); yaz1(h, 'kurulu-guc', v[7], 'Kurulu güç', no); yaz1(h, 'talep-guc', v[8], 'Talep güç', no); yaz1(h, 'sayac-dropdown', v[9], 'Sayaç cinsi', no);
        setTimeout(satir, 150);
      }, 12);
    }
    satir();
  }
  // v185: bağımlı listeler (il → ilçe → bucak → köy → mahalle → cadde → kapı) seçildikçe açılır; bulunamayan / listede olmayan alanlar için birkaç tur beklenip yeniden denenir
  function turla(al, ustYaz, bitti, tur) {
    tur = tur || 0;
    var bek = al.filter(function (a) { return (a.durum === 'yok' || a.durum === 'secenek') && a.v; });
    if (!bek.length || tur >= 7) { bitti(); return; }
    setTimeout(function () {
      var onceki = bek.map(function (a) { return a.durum; }).join();
      planla(bek); yaz(bek, ustYaz);
      turla(al, ustYaz, bitti, bek.map(function (a) { return a.durum; }).join() === onceki ? tur + 1 : tur + 0.5);
    }, 600);
  }
  function doldur(alanlar, ustYaz) { planla(alanlar); return yaz(alanlar, ustYaz); }   // eski davranış (önizlemesiz): yalnız testler / geriye uyum için
  function vurguKaldir() { kontroller().forEach(function (el) { el.style.outline = ''; }); }
  function listeler() {
    var satir = [];
    belgeler().forEach(function (d) {
      d.querySelectorAll('select').forEach(function (s) {
        if (s.closest('#' + ID)) return;
        var o = Array.prototype.slice.call(s.options).map(function (x) { return x.text.trim(); }).filter(function (x) { return x; });
        satir.push(etiket(s) + ':\n  ' + o.join('\n  '));
      });
    });
    kontroller().forEach(function (el) {   // Kendo açılır listeleri
      var w = widget(el); if (!w || !w.dataSource || !w.options || !/DropDown|Combo/.test(w.options.name || '')) return;
      var tf = w.options.dataTextField, o = w.dataSource.data().map(function (it) { return it != null && typeof it === 'object' ? (tf && it[tf] != null ? it[tf] : JSON.stringify(it).slice(0, 60)) : String(it); });
      satir.push(etiket(el) + ' [Kendo]:\n  ' + o.join('\n  '));
    });
    return satir.length ? satir.join('\n\n') : 'Bu sayfada standart açılır liste bulunamadı (portal özel liste bileşeni kullanıyor olabilir; ekran görüntüsü alın).';
  }

  // ------------------------------------------------------------- panel
  var P = document.createElement('div');
  P.id = ID;
  P.style.cssText = 'position:fixed;top:12px;right:12px;width:380px;max-height:88vh;overflow:auto;z-index:2147483647;' +
    'background:#fff;color:#1a1a1a;border:2px solid #14285a;border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.25);' +
    'font:13px/1.4 Segoe UI,Arial,sans-serif;padding:0';
  P.innerHTML = '<div style="background:#14285a;color:#fff;padding:8px 12px;font-weight:600;display:flex;justify-content:space-between;align-items:center">' +
    '<span>Tüelsan &middot; SEDAŞ doldurucu</span><span id="tk-x" style="cursor:pointer;font-size:18px;line-height:1">&times;</span></div>' +
    '<div id="tk-govde" style="padding:10px 12px"></div>';
  document.body.appendChild(P);
  P.querySelector('#tk-x').onclick = function () { P.remove(); };
  var G = P.querySelector('#tk-govde');
  function dugme(yazi, renk) {
    var b = document.createElement('button');
    b.textContent = yazi; b.type = 'button';
    b.style.cssText = 'margin:4px 6px 4px 0;padding:6px 10px;border:0;border-radius:5px;cursor:pointer;color:#fff;background:' + (renk || '#14285a') + ';font:inherit';
    return b;
  }
  function kopyala(v, b) {
    function ok() { var e = b.textContent; b.textContent = 'Kopyalandı'; setTimeout(function () { b.textContent = e; }, 1200); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(ok, function () { yedek(); });
    else yedek();
    function yedek() { var t = document.createElement('textarea'); t.value = v; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); ok(); } catch (e) {} t.remove(); }
  }
  function girisEkrani(not) {
    G.innerHTML = '';
    var p = document.createElement('div');
    p.innerHTML = (not ? '<div style="color:#b00020;margin-bottom:6px">' + not + '</div>' : '') +
      'Uygulamadan <b>Başvuru bilgilerini kopyala</b>ya basıp buraya yapıştırın (Ctrl+V). Adres ve form alanları bununla dolar; abone tablosu da içindedir:';
    G.appendChild(p);
    var ta = document.createElement('textarea');
    ta.style.cssText = 'width:100%;height:70px;margin-top:6px;box-sizing:border-box;font:12px monospace';
    G.appendChild(ta);
    var lb = document.createElement('label');
    lb.style.cssText = 'display:block;margin-top:4px;font-size:12px';
    lb.innerHTML = '<input type="checkbox" id="tk-ust"> Dolu alanların üzerine yaz';
    G.appendChild(lb);
    var b1 = dugme('Eşleştir (önizleme)', '#2e7d32'), b2 = dugme('Portal listelerini çıkar', '#5a6478'), b3 = dugme('Sayfa tanısı', '#8a6d00');
    G.appendChild(b1); G.appendChild(b2); G.appendChild(b3); b3.onclick = taniEkrani;
    b1.onclick = function () { calis(ta.value, lb.querySelector('input').checked); };
    b2.onclick = listeEkrani;
    ta.focus();
  }

  // v185: sayfa tanısı: doldurucunun bu sayfada gördüğü / görmediği tüm denetimleri ve etiketlerini listeler (sorun gidermek için kopyalanıp gönderilir)
  function tani() {
    var L = [], gizli = 0, golge = 0, ifr = 0, kapali = 0;
    belgeler().forEach(function (d) { d.querySelectorAll('*').forEach(function (e) { if (e.shadowRoot) golge++; }); });
    document.querySelectorAll('iframe').forEach(function () { ifr++; });
    ifr = ifr + ' (erişilebilen çerçeve: ' + (belgeler().length - 1) + ')';
    belgeler().forEach(function (d, di) {
      d.querySelectorAll('input, select, textarea').forEach(function (el) {
        if (el.closest('#' + ID)) return;
        var t = (el.type || '').toLowerCase(); if (['hidden', 'button', 'submit', 'reset', 'image', 'checkbox', 'radio', 'file'].indexOf(t) >= 0) return;
        var kw0 = widget(el), r = el.getBoundingClientRect(), gor = kw0 ? wGorunur(kw0) : (r.width > 0 && r.height > 0);
        if (!gor) gizli++; if (el.disabled || el.readOnly) kapali++;
        var op = el.tagName === 'SELECT' ? ' ilk="' + (el.options[0] ? el.options[0].text.trim() : '') + '" n=' + el.options.length : '';
        L.push((di ? 'F' + di + ' ' : '') + el.tagName.toLowerCase() + (t ? '[' + t + ']' : '') + ' id=' + (el.id || '-') + ' name=' + (el.getAttribute('name') || '-') + ' ' + (gor ? 'görünür' : 'GİZLİ') + (kw0 ? ' KENDO:' + ((kw0.options && kw0.options.name) || '?') : '') + (el.disabled ? ' DEVRE-DIŞI' : '') + (el.readOnly ? ' SADECE-OKUNUR' : '') +
          ' etiket="' + etiket(el).slice(0, 40) + '" yerTutucu="' + yerTutucu(el) + '" ph="' + (el.getAttribute('placeholder') || '') + '"' + op + ' sınıf="' + String(el.className || '').slice(0, 40) + '"');
      });
    });
    return 'TANI ' + location.host + location.pathname + '\nGizli: ' + gizli + ', devre dışı/salt okunur: ' + kapali + ', gölge DOM: ' + golge + ', iframe: ' + ifr + '\nDenetim sayısı: ' + L.length + '\n' + L.join('\n');
  }
  function taniEkrani() {
    G.innerHTML = '<div>Sayfa tanısı hazır. Kopyalayıp sohbete yapıştırın:</div>';
    var ta = document.createElement('textarea'); ta.style.cssText = 'width:100%;height:260px;margin-top:6px;box-sizing:border-box;font:11px monospace'; ta.value = tani(); G.appendChild(ta);
    var b = dugme('Kopyala'), g = dugme('Geri', '#5a6478'); b.onclick = function () { ta.select(); kopyala(ta.value, b); }; g.onclick = function () { girisEkrani(); };
    G.appendChild(b); G.appendChild(g);
  }
  function listeEkrani() {
    G.innerHTML = '<div>Bu sayfadaki açılır listeler. Kopyalayıp Excel <b>Ayarlar DT:DW</b> sütunlarına (her seçenek bir satır) yapıştırın ya da bana gönderin:</div>';
    var ta = document.createElement('textarea');
    ta.style.cssText = 'width:100%;height:260px;margin-top:6px;box-sizing:border-box;font:12px monospace';
    ta.value = listeler();
    G.appendChild(ta);
    var b = dugme('Kopyala'), g = dugme('Geri', '#5a6478');
    b.onclick = function () { kopyala(ta.value, b); };
    g.onclick = function () { girisEkrani(); };
    G.appendChild(b); G.appendChild(g);
  }
  function sonucEkrani(al) {
    var renk = { tamam: '#2e7d32', dolu: '#8a6d00', yok: '#b00020', secenek: '#b00020', bos: '#9aa0a6', gereksiz: '#9aa0a6', atlandi: '#8a6d00' };
    var yazi = { tamam: 'dolduruldu', dolu: 'zaten dolu', yok: 'alan bulunamadı', secenek: 'listede yok', bos: 'Excel\'de boş', gereksiz: '-', atlandi: 'yazılmadı (önizlemede seçilmedi)' };
    var n = al.filter(function (a) { return a.durum === 'tamam'; }).length;
    var elle = al.filter(function (a) { return a.durum === 'yok' || a.durum === 'secenek' || a.durum === 'atlandi'; }).length;
    G.innerHTML = '<div style="margin-bottom:8px"><b>' + n + '</b> alan dolduruldu' +
      (elle ? ', <b style="color:#b00020">' + elle + '</b> alan elle girilecek (Kopyala → portalda alana tıkla → Ctrl+V)' : '') +
      '. Göndermeden önce kontrol edin: yazılan alanlar yeşil, güveni orta olanlar <b style="color:#8a6d00">turuncu</b> çerçeveli.</div>';
    al.forEach(function (a) {
      if (a.durum === 'gereksiz' || a.durum === 'bos') return;
      var r = document.createElement('div');
      r.style.cssText = 'display:flex;align-items:center;gap:6px;border-top:1px solid #e3e6ec;padding:4px 0';
      var s = document.createElement('div');
      s.style.cssText = 'flex:1;min-width:0';
      s.innerHTML = '<div style="font-weight:600">' + a.ad.replace(/</g, '&lt;') + '</div>' +
        '<div style="color:#444;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + a.v.replace(/"/g, '&quot;') + '">' + (a.v ? a.v.replace(/</g, '&lt;') : '<i>boş</i>') + '</div>' +
        '<div style="font-size:11px;color:' + renk[a.durum] + '">' + yazi[a.durum] + (a.hedef && a.durum !== 'yok' ? ' &rarr; ' + a.hedef.replace(/</g, '&lt;').slice(0, 40) : '') + '</div>' + (a.durum === 'secenek' && a.el && a.el.__sec ? '<div style="font-size:11px;color:#444">Portal listesi: ' + a.el.__sec.replace(/</g, '&lt;') + '</div>' : '');
      r.appendChild(s);
      if (a.v) { var b = dugme('Kopyala', '#5a6478'); b.style.margin = '0'; b.onclick = function () { kopyala(a.v, b); }; r.appendChild(b); }
      G.appendChild(r);
    });
    var t = dugme('Tekrar doldur'), l = dugme('Portal listelerini çıkar', '#5a6478'), v = dugme('Vurguları kaldır', '#5a6478');
    t.onclick = function () { girisEkrani(); }; l.onclick = listeEkrani; v.onclick = vurguKaldir;
    var tn = dugme('Sayfa tanısı', '#8a6d00'); tn.onclick = taniEkrani; G.appendChild(t); G.appendChild(l); G.appendChild(v); G.appendChild(tn);
  }
  function onizlemeEkrani(al, ustYaz) {
    var rk = { yuksek: '#2e7d32', orta: '#8a6d00', dusuk: '#b00020' }, yz = { yuksek: 'güven yüksek', orta: 'güven orta: kontrol edin', dusuk: 'güven düşük: işaretlemezseniz yazılmaz' };
    var planli = al.filter(function (a) { return a.durum === 'plan'; }), bulunmayan = al.filter(function (a) { return a.durum === 'yok'; });
    G.innerHTML = '<div style="margin-bottom:8px"><b>Önizleme:</b> ' + planli.length + ' alan eşleşti' + (bulunmayan.length ? ', ' + bulunmayan.length + ' alan bulunamadı' : '') +
      (al.abone && al.abone.length ? ' + <b>' + al.abone.length + ' abone satırı</b> (tablo)' : '') + '. Henüz <b>hiçbir şey yazılmadı</b>. İşaretli olanlar yazılacak; eşleşmeyi kontrol edip <b>Seçilileri doldur</b>\'a basın.</div>';
    al.forEach(function (a, i) {
      if (a.durum !== 'plan') return;
      var r = document.createElement('label');
      r.style.cssText = 'display:flex;gap:6px;align-items:flex-start;border-top:1px solid #e3e6ec;padding:4px 0;cursor:pointer';
      r.innerHTML = '<input type="checkbox" data-i="' + i + '"' + (a.secili ? ' checked' : '') + ' style="margin-top:3px">' +
        '<span style="flex:1;min-width:0"><span style="font-weight:600">' + a.ad.replace(/</g, '&lt;') + '</span> &rarr; <span>' + String(a.hedef).replace(/</g, '&lt;').slice(0, 50) + '</span>' +
        '<span style="display:block;color:#444;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + a.v.replace(/</g, '&lt;') + '</span>' +
        '<span style="display:block;font-size:11px;color:' + rk[a.guven] + '">' + yz[a.guven] + '</span></span>';
      r.onmouseenter = function () { a.el.style.boxShadow = '0 0 0 3px #4c7bd9'; a.el.scrollIntoView && a.el.scrollIntoView({ block: 'nearest' }); };
      r.onmouseleave = function () { a.el.style.boxShadow = ''; };
      r.querySelector('input').onchange = function (e) { a.secili = e.target.checked; };
      G.appendChild(r);
    });
    var b = dugme('Seçilileri doldur', '#2e7d32'), g = dugme('Vazgeç', '#5a6478'), tn2 = dugme('Sayfa tanısı', '#8a6d00'); tn2.onclick = taniEkrani;
    b.onclick = function () {
      al.forEach(function (a) { if (a.el) a.el.style.boxShadow = ''; });
      var sn = yaz(al, ustYaz); sn.abone = al.abone;
      G.innerHTML = '<div style="padding:6px;background:#eef3ff;border-radius:5px">Dolduruluyor… (il / ilçe gibi bağlı listeler sırayla açılır, birkaç saniye sürebilir)</div>';
      turla(al, ustYaz, function () { sonucEkrani(sn); tabloAdimi(); });
      function tabloAdimi() {
      if (al.abone && al.abone.length) {
        var kt = document.createElement('div'); kt.style.cssText = 'margin-top:8px;padding:6px;background:#eef3ff;border-radius:5px'; kt.textContent = 'Abone tablosu dolduruluyor (' + al.abone.length + ' satır)…'; G.insertBefore(kt, G.firstChild);
        setTimeout(function () { tabloDoldur(al.abone, function (n, uyari) { kt.innerHTML = '<b>Abone tablosu:</b> ' + n + ' hücre dolduruldu.' + (uyari ? '<br><span style="color:#b00020">' + uyari.replace(/</g, '&lt;') + '</span>' : ''); }); }, 700);
      }
      }
    };
    g.onclick = function () { al.forEach(function (a) { if (a.el) a.el.style.boxShadow = ''; }); girisEkrani(); };
    G.appendChild(b); G.appendChild(g); G.appendChild(tn2);
  }
  function calis(metin, ustYaz) {
    var al = coz(metin);
    if (!al) { girisEkrani('Pano Tüelsan verisi değil. Uygulamada "Başvuru bilgilerini kopyala"ya basıp yeniden deneyin (abone tablosunu kopyalamak panoyu değiştirir).'); return; }
    var lst = planla(al).filter(function (a) { return !(a.istege && a.durum !== 'plan'); }); lst.abone = al.abone; onizlemeEkrani(lst, ustYaz);   // v134: önce önizleme, onaydan sonra yazılır; v158: bulunamayan isteğe bağlı alanlar gösterilmez
  }
  // Pano okunabiliyorsa doğrudan doldur; yoksa yapıştırma kutusu
  if (navigator.clipboard && navigator.clipboard.readText) {
    navigator.clipboard.readText().then(function (m) { if (coz(m)) calis(m, false); else girisEkrani(); }, function () { girisEkrani(); });
  } else girisEkrani();
})();
