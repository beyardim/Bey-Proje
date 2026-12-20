  // ================================================================ DEPOLAMA (v131)
  // İki arka uç: claude.ai veritabanı (S.depo = 'db') ve bu tarayıcı (S.depo = 'yerel': IndexedDB, olmazsa localStorage).
  // - Veritabanında bir belge en çok 256 KiB olabilir (db.d.ts). Büyük proje ve mimari çizimler önce gzip ile sıkıştırılır, yine sığmazsa
  //   parçalara bölünür (_pp_<id>_<k>, _mp_<id>_<k>). Okurken birleştirilir ve özet (FNV-1a) ile bütünlük denetlenir.
  // - Sürüm geçmişi: her proje için otomatik sürümler (en çok 10 dakikada bir, ayrıca geri yüklemeden ve içe aktarmadan önce), en çok 30.
  //   Veritabanında projenin alt koleksiyonunda (<id>/surum/<zaman>), tarayıcıda IndexedDB'de.
  // - Silinen proje 30 gün çöp kutusunda (_cop_<id>) durur.
  var DEPO_SINIR = window.TuelsanDepo.DEPO_SINIR, SURUM_ARALIK = 10 * 60 * 1000, SURUM_EN_COK = 30, COP_GUN = 30;
  var DP = window.TuelsanDepo, baytSay = DP.bayt, ozetAl = DP.ozetAl, gzVar = DP.gzVar, sikistirStr = DP.sikistirStr, acStr = DP.acStr, belgeHazirla = DP.belgeHazirla, belgeAc = DP.belgeAc, projeDenetle = DP.projeDenetle;
  // ---------------------------------------------------------------- IndexedDB (bağımsız / tarayıcı modu)
  var IDB = null;
  function idbAc() {
    if (IDB) return Promise.resolve(IDB);
    return new Promise(function (ok, red) {
      if (typeof indexedDB === 'undefined') { red(new Error('IndexedDB yok')); return; }
      var r; try { r = indexedDB.open('bey-proje', 1); } catch (e) { red(e); return; }
      r.onupgradeneeded = function () { var d = r.result; if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); if (!d.objectStoreNames.contains('surum')) d.createObjectStore('surum'); };
      r.onsuccess = function () { IDB = r.result; ok(IDB); };
      r.onerror = function () { red(r.error || new Error('IndexedDB açılamadı')); };
      r.onblocked = function () { red(new Error('IndexedDB başka sekmede kilitli')); };
    });
  }
  function idbIs(depo, mod, fn) {
    return idbAc().then(function (d) { return new Promise(function (ok, red) { var tx = d.transaction(depo, mod), st = tx.objectStore(depo), sonuc; var r = fn(st); if (r) r.onsuccess = function () { sonuc = r.result; }; tx.oncomplete = function () { ok(sonuc); }; tx.onerror = function () { red(tx.error); }; tx.onabort = function () { red(tx.error || new Error('iptal')); }; }); });
  }
  function idbAl(k, depo) { return idbIs(depo || 'kv', 'readonly', function (st) { return st.get(k); }); }
  function idbKoy(k, v, depo) { return idbIs(depo || 'kv', 'readwrite', function (st) { return st.put(v, k); }); }
  function idbSil(k, depo) { return idbIs(depo || 'kv', 'readwrite', function (st) { return st.delete(k); }); }
  function idbHepsi(depo, on) {   // { anahtar: değer }; on: anahtar öneki
    return idbAc().then(function (d) { return new Promise(function (ok, red) {
      var out = {}, tx = d.transaction(depo, 'readonly'), r = tx.objectStore(depo).openCursor();
      r.onsuccess = function () { var c = r.result; if (!c) return; if (!on || String(c.key).indexOf(on) === 0) out[c.key] = c.value; c.continue(); };
      tx.oncomplete = function () { ok(out); }; tx.onerror = function () { red(tx.error); };
    }); });
  }
  // localStorage'daki eski kayıtları (v130 ve öncesi) IndexedDB'ye bir kez taşır. Eski kayıtlar SİLİNMEZ (geri dönüş için yerinde kalır).
  function yerelTasi() {
    return idbAl('_tasindi').then(function (t) {
      if (t) return 0;
      var n = 0, isler = [], eski = {};
      try { eski = JSON.parse(localStorage.getItem(YEREL) || '{}'); } catch (e) { eski = {}; }
      Object.keys(eski).forEach(function (id) { var k = eski[id]; if (k && k.veri) { n++; isler.push(idbKoy('proje:' + id, { id: id, ad: k.ad, guncelleme: k.guncelleme, veri: k.veri, ozet: ozetAl(k.veri) })); } });
      try { for (var i = 0; i < localStorage.length; i++) { var key = localStorage.key(i); if (key && key.indexOf('bey-mim-') === 0) isler.push(idbKoy('mim:' + key.slice(8), localStorage.getItem(key))); } } catch (e) { }
      try { var m = localStorage.getItem('tuelsan-muellif'); if (m) isler.push(idbKoy('muellif', m)); } catch (e) { }
      return Promise.all(isler).then(function () { return idbKoy('_tasindi', { t: Date.now(), proje: n }); }).then(function () { return n; });
    });
  }
  // tarayıcı deposunun kullanımı ve kotası (navigator.storage); kalıcılık isteği (tarayıcı izin verirse temizlikte silinmez)
  function depoTahmin() {
    try { if (navigator.storage && navigator.storage.estimate) return navigator.storage.estimate(); } catch (e) { }
    return Promise.resolve(null);
  }
  function depoKalici() { try { if (navigator.storage && navigator.storage.persist) return navigator.storage.persist(); } catch (e) { } return Promise.resolve(false); }

  // ---------------------------------------------------------------- sürüm geçmişi
  S.sonSurum = S.sonSurum || {};
  function surumAl(P, neden, zorla) {
    if (!P || !P.id || P.ornek) return Promise.resolve(null);
    var t = Date.now(); if (!zorla && S.sonSurum[P.id] && t - S.sonSurum[P.id] < SURUM_ARALIK) return Promise.resolve(null);
    S.sonSurum[P.id] = t;
    var veri = JSON.stringify(P), kayit = { t: t, ad: P.ad || 'Adsız proje', neden: neden || 'otomatik', boyut: baytSay(veri), ozet: ozetAl(veri) };
    return sikistirStr(veri).then(function (gz) {
      if (gz && baytSay(gz) <= DEPO_SINIR) kayit.veriGz = gz; else if (baytSay(veri) <= DEPO_SINIR) kayit.veri = veri; else { kayit.atlandi = 'sürüm için çok büyük'; return null; }
      if (S.depo === 'db' && col) return col.doc(P.id).collection('surum').doc(String(t)).set(kayit).then(function () { return surumBuda(P.id); }).then(function () { return kayit; });
      return idbKoy(P.id + '|' + t, kayit, 'surum').then(function () { return surumBuda(P.id); }).then(function () { return kayit; });
    }).catch(function (e) { console.error('sürüm', e); return null; });
  }
  function surumListe(pid) {
    if (S.depo === 'db' && col) return col.doc(pid).collection('surum').orderBy('t', 'desc').limit(100).get().then(function (s) { return s.docs.map(function (d) { return d.data(); }); });
    return idbHepsi('surum', pid + '|').then(function (o) { return Object.keys(o).map(function (k) { return o[k]; }).sort(function (a, b) { return b.t - a.t; }); }).catch(function () { return []; });
  }
  function surumBuda(pid) {
    return surumListe(pid).then(function (l) {
      var sil = l.slice(SURUM_EN_COK);
      return Promise.all(sil.map(function (k) { return S.depo === 'db' && col ? col.doc(pid).collection('surum').doc(String(k.t)).delete() : idbSil(pid + '|' + k.t, 'surum'); }));
    });
  }
  function surumMetin(k) { return belgeAc(k, function () { return null; }); }

  // ---------------------------------------------------------------- yerel (tarayıcı) yazma
  function yerelProjeYaz(id) {
    var k = S.projeler[id]; if (!k || k.bos || !k.veri) return Promise.resolve(false);
    if (S.yerelIdb) return idbKoy('proje:' + id, { id: id, ad: k.ad, guncelleme: k.guncelleme, veri: k.veri, ozet: ozetAl(k.veri) }).then(function () { return true; }, function () { return yerelYaz(); });
    return Promise.resolve(yerelYaz());
  }
  function yerelProjeSil(id) { if (S.yerelIdb) return idbSil('proje:' + id).catch(function () { }); return Promise.resolve(yerelYaz()); }
  function yerelMimariYaz(id, veri) {
    if (S.yerelIdb) return idbKoy('mim:' + id, veri).then(function () { return true; });
    try { localStorage.setItem('bey-mim-' + id, veri); return Promise.resolve(true); } catch (e) { return Promise.reject(e); }
  }
