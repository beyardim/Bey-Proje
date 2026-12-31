(function () {
  'use strict';
  var H = window.TuelsanHesap, V = window.TuelsanVeri;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var main = $('#main');
  var S = { M: {}, mimari: {}, projeler: {}, aktif: null, P: null, R: null, sekme: 'proje', abSec: 0, depo: 'baslatiliyor', kirli: false, silOnay: false, abSilOnay: false };
  var db = null, col = null, kayitZinciri = Promise.resolve(), kayitZamanlayici = null, ilkGeldi = false;

  // ------------------------------------------------------------ yardımcılar
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // hız (v132): toLocaleString her çağrıda yeni bir Intl.NumberFormat kurar (büyük planda tek çizimde binlerce çağrı); biçimleyici ondalık hanesine göre saklanır. Çıktı aynı.
  var SAYI_BIC = {};
  function sayi(n, d) { if (n == null || n === '' || !isFinite(n)) return ''; d = d || 0; var f = SAYI_BIC[d]; if (!f) { try { f = SAYI_BIC[d] = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }); } catch (e) { return Number(n).toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }); } } return f.format(Number(n)); }
  function yuzde(n) { return n == null ? '' : '%' + sayi(n, 2); }
  function yeniId() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function klon(o) { return JSON.parse(JSON.stringify(o)); }
  function toast(m) { document.querySelectorAll('.toast').forEach(function (x) { x.remove(); }); var t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.style.opacity = '0'; }, 2400); setTimeout(function () { t.remove(); }, 2700); }
  function yolAl(o, yol) { return yol.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function yolKoy(o, yol, v) { var p = yol.split('.'), son = p.pop(), a = p.reduce(function (x, k) { if (x[k] == null) x[k] = {}; return x[k]; }, o); a[son] = v; }

  function hat(a, adet, guc, sig) { return { aciklama: a, adet: adet == null ? '' : String(adet), guc: guc == null ? '' : String(guc), sigorta: sig == null ? '' : String(sig), egri: '', mesafe: '', faz: '' }; }
  function trLowerTr(s) { return String(s || '').replace(/İ/g, 'i').replace(/I/g, 'ı').toLocaleLowerCase('tr'); }
  function tipikDaire(ad) {
    return { ad: ad, durum: 'Yeni', cins: 'KONUT', kat: '', kolonMesafe: '', sayacTipi: '', sigorta: '', kesit: '', kablo: '',
      hatlar: [hat('Fırın'), hat('Bulaşık Makinesi'), hat('Çamaşır Makinesi'),
        hat('Priz', 6), hat('Priz', 6), hat('Priz', 4, null, 10), hat('Aydınlatma', 8, 800), hat('Aydınlatma', 7, 700)] };
  }
  function ornekProje() {
    var a = tipikDaire('NT-7'), b = tipikDaire('NT-8');
    a.kat = '1. Kat'; b.kat = '2. Kat';
    return { id: yeniId(), ornek: true, ad: 'Örnek - 2 daireli apartman', tur: 'Yeni abonelik', bolge: 'SEDAŞ', il: 'Sakarya', ilce: '', mahalle: '', ada: '', parsel: '',
      musteri: '', ayar: {}, aboneler: [a, b], ekYukler: [] };
  }
  function bosProje() {
    return { id: yeniId(), ad: '', tur: 'Yeni abonelik', bolge: 'SEDAŞ', il: '', ilce: '', mahalle: '', ada: '', parsel: '', musteri: '', ayar: {}, aboneler: [], ekYukler: [] };
  }

  // ------------------------------------------------------------ depolama
  var YEREL = 'tuelsan-projeler-v1';
  function yerelOku() { try { return JSON.parse(localStorage.getItem(YEREL) || '{}'); } catch (e) { return {}; } }
  function yerelYaz() { try { var k = {}; Object.keys(S.projeler).forEach(function (i) { if (!S.projeler[i].bos) k[i] = S.projeler[i]; }); localStorage.setItem(YEREL, JSON.stringify(k)); return true; } catch (e) { return false; } }
  function durumYaz(t, ok) {   // kayıt başarılıysa kısa işaret; ayrıntı üzerine gelince görünür. Hata ve uyarılar açık yazılır.
    var d = $('#durum'), hata = /kaydedilemedi|koptu|ulaşılamadı/.test(t);
    d.textContent = ok ? 'kaydedildi' : t; d.title = t;
    d.className = 'durum' + (ok ? ' kaydedildi' : '') + (hata ? ' hata' : '');
  }

  function depoBaslat() {
    var bitti = false;
    var zaman = setTimeout(function () { if (!bitti) { bitti = true; yereleGec('Hesap deposuna ulaşılamadı'); } }, 10000);
    var c = window.claude;
    if (!c || !c.use) { clearTimeout(zaman); yereleGec(); return; }
    Promise.all([c.use('db'), c.use('user')]).then(function (r) {
      if (bitti) return;
      db = r[0]; var user = r[1];
      if (!db || !user) { bitti = true; clearTimeout(zaman); yereleGec(); return; }
      return user.id().then(function (uid) {
        col = db.collection('data/users/' + uid);
        var snapNo = 0;
        col.onSnapshot(function (snap) {
          if (!bitti) { bitti = true; clearTimeout(zaman); }
          S.depo = 'db';
          // büyük kayıtlar sıkıştırılmış ya da parçalı olabilir (05_depo.js): tüm belgeler bir haritada, parçalar oradan birleştirilir
          var no = ++snapNo, docs = {}, yeni = {}, bekle = [], cop = [], parca = {};
          snap.docs.forEach(function (d) { var v = d.data(); if (v) docs[d.id] = v; });
          Object.keys(docs).forEach(function (id) {
            var v = docs[id], m = /^_(pp|mp)_(.+)_(\d+)$/.exec(id);
            if (m) { parca[m[2]] = Math.max(parca[m[2]] || 0, +m[3] + 1); return; }
            if (id.indexOf('_cop_') === 0) { cop.push({ id: id.slice(5), ad: v.ad, silinme: v.silinme, boyut: v.boyut }); return; }
            if (id.indexOf('_mim_') === 0) { var mid = id.slice(5); if (S.mimari[mid] && S.mimariOzet && S.mimariOzet[mid] === v.ozet && v.ozet) return;
              bekle.push(belgeAc(v, function (k) { return (docs['_mp_' + mid + '_' + k] || {}).veri; }).then(function (t) { S.mimari[mid] = JSON.parse(t); (S.mimariOzet = S.mimariOzet || {})[mid] = v.ozet; }, function (e) { (S.mimariHata = S.mimariHata || {})[mid] = e.message; })); return; }
            if (id === '_muellif') { if (!S.mKirli) { try { S.M = JSON.parse(v.veri || '{}'); } catch (er) { } } return; }
            if (id.charAt(0) === '_') return;
            var kay = yeni[id] = { id: id, ad: v.ad, guncelleme: v.guncelleme, veri: null, boyut: v.boyut || (typeof v.veri === 'string' ? baytSay(v.veri) : 0), sikistirma: v.veriGz ? 'gzip' : v.parca ? v.parca + ' parça' : '' };
            if (typeof v.veri === 'string' && (!v.ozet || ozetAl(v.veri) === v.ozet)) kay.veri = v.veri;
            else bekle.push(belgeAc(v, function (k) { return (docs['_pp_' + id + '_' + k] || {}).veri; }).then(function (t) { kay.veri = t; }, function (e) { kay.bozuk = e.message; }));
          });
          S.parcaSay = parca; S.cop = cop;
          var devam = function () {
            if (no !== snapNo) return;   // bu arada daha yeni bir anlık görüntü geldi
            var aktifUzak = S.aktif && yeni[S.aktif];
            S.projeler = yeni;
            if (S.P && S.P.ornek && !yeni[S.P.id]) S.projeler[S.P.id] = { id: S.P.id, ad: S.P.ad, guncelleme: 0, veri: null, gecici: true };
            if (S.P && S.kirli && S.aktif && !yeni[S.aktif]) S.projeler[S.aktif] = { id: S.aktif, ad: S.P.ad, guncelleme: Date.now(), veri: JSON.stringify(S.P) };
            if (!ilkGeldi) { ilkGeldi = true; ilkSecim(); }
            else if (aktifUzak && !S.kirli && S.P && aktifUzak.veri && aktifUzak.veri !== JSON.stringify(S.P)) { projeAc(S.aktif, true); }
            projeListesi();
            if (!S.kirli) durumYaz('hesabınızda kayıtlı', true);
            if (S.sekme === 'kutuphane' && typeof kuListe === 'function') kuListe();
          };
          if (bekle.length) Promise.all(bekle).then(devam); else devam();
        }, function () { if (!ilkGeldi) { bitti = true; clearTimeout(zaman); yereleGec('Hesap deposu hata verdi'); } else durumYaz('bağlantı koptu - sayfayı yenileyin'); });
      });
    }).catch(function () { if (!bitti) { bitti = true; clearTimeout(zaman); yereleGec(); } });
  }
  function yereleGec(neden) {
    S.depo = 'yerel'; db = null; col = null;
    try { S.M = JSON.parse(localStorage.getItem('tuelsan-muellif') || '{}'); } catch (e) { S.M = {}; }
    var bitir = function (not) { ilkGeldi = true; ilkSecim(); projeListesi(); durumYaz('bu tarayıcıda kayıtlı' + (neden ? ' (' + neden + ')' : '') + (not ? ' · ' + not : '')); };
    // IndexedDB: localStorage'ın ≈5 MB sınırı yok; eski localStorage kayıtları bir kez taşınır, silinmez
    idbAc().then(function () { return yerelTasi(); }).then(function (tasinan) {
      return Promise.all([idbHepsi('kv', 'proje:'), idbHepsi('kv', 'mim:'), idbAl('muellif'), idbHepsi('kv', 'cop:')]).then(function (r) {
        S.yerelIdb = true; var p = {};
        Object.keys(r[0]).forEach(function (k) { var v = r[0][k]; if (!v || !v.id) return; var kay = p[v.id] = { id: v.id, ad: v.ad, guncelleme: v.guncelleme, veri: v.veri, boyut: v.veri ? baytSay(v.veri) : 0 }; if (v.ozet && v.veri && ozetAl(v.veri) !== v.ozet) { kay.bozuk = 'özet tutmuyor (kayıt bozulmuş)'; } });
        Object.keys(r[1]).forEach(function (k) { try { S.mimari[k.slice(4)] = JSON.parse(r[1][k]); } catch (e) { (S.mimariHata = S.mimariHata || {})[k.slice(4)] = 'okunamadı'; } });
        if (r[2]) { try { S.M = JSON.parse(r[2]); } catch (e) { } }
        S.cop = Object.keys(r[3]).map(function (k) { var v = r[3][k]; return { id: k.slice(4), ad: v.ad, silinme: v.silinme, boyut: v.boyut }; });
        S.projeler = p;
        depoKalici();
        bitir(tasinan ? tasinan + ' proje tarayıcı veritabanına taşındı' : '');
      });
    }).catch(function (e) { console.warn('IndexedDB kullanılamadı, localStorage', e); S.yerelIdb = false; S.projeler = yerelOku(); bitir(); });
  }
  // uygulama boş açılır: örnek proje kendiliğinden eklenmez (kütüphanede "Örnek projeyi ekle" ile istenirse eklenir)
  var ornekGizli = true; try { if (localStorage.getItem('bey-ornek-goster') === '1') ornekGizli = false; } catch (e) { }
  function ilkSecim() {
    copBuda();
    var ids = Object.keys(S.projeler).filter(function (id) { return S.projeler[id].veri; }).sort(function (a, b) { return (S.projeler[b].guncelleme || 0) - (S.projeler[a].guncelleme || 0); });
    if (ids.length) projeAc(ids[0]);
    else if (ornekGizli) { Object.keys(S.projeler).forEach(function (i) { if (S.projeler[i].bos) delete S.projeler[i]; }); var bo = bosProje(); S.projeler[bo.id] = { id: bo.id, ad: '', guncelleme: 0, veri: null, gecici: true, bos: true }; S.P = bo; S.aktif = bo.id; S.sekme = 'kutuphane'; hesapla(); render(); }
    else { var o = ornekProje(); S.projeler[o.id] = { id: o.id, ad: o.ad, guncelleme: 0, veri: null, gecici: true }; S.P = o; S.aktif = o.id; hesapla(); render(); }
  }
  function projeAc(id, sessiz) {
    var k = S.projeler[id]; if (!k) return;
    if (k.bozuk || !k.veri) { if (k.bozuk) { S.bozukAc = id; S.sekme = 'kutuphane'; render(); toast('Proje okunamadı: ' + k.bozuk + '. Kütüphanede sürüm geçmişinden geri yükleyebilirsiniz.'); } return; }
    var dn = projeDenetle(k.veri); if (!dn.ok) { k.bozuk = dn.neden; S.bozukAc = id; S.sekme = 'kutuphane'; render(); toast('Proje okunamadı: ' + dn.neden); return; }
    S.P = dn.P;
    S.P.id = id; S.aktif = id; S.kirli = false; S.silOnay = false; S.abSilOnay = false;
    if (!sessiz) S.abSec = 0;
    if (S.abSec >= (S.P.aboneler || []).length) S.abSec = 0;
    geriSifirla(); hesapla(); render(); projeListesi();
  }
  function kaydetPlanla() {
    geriIzle();
    S.kirli = true; durumYaz('kaydediliyor…');
    clearTimeout(kayitZamanlayici);
    kayitZamanlayici = setTimeout(kaydet, 900);
  }
  function kaydet() {
    if (!S.P) return;
    var P = S.P; delete P.ornek;
    var veri = JSON.stringify(P), kayit = { ad: P.ad || 'Adsız proje', guncelleme: Date.now() };
    S.projeler[P.id] = { id: P.id, ad: kayit.ad, guncelleme: kayit.guncelleme, veri: veri, boyut: baytSay(veri) };
    projeListesi();
    var Pk = klon(P);   // sürüm için o anki hâl
    if (S.depo === 'db' && col) {
      var pid = P.id;
      kayitZinciri = kayitZinciri.then(function () { return belgeHazirla(veri); }).then(function (b) {
        var ana = Object.assign({}, kayit, b.ana), eskiN = (S.parcaSay || {})[pid] || 0;
        return Promise.all(b.parcalar.map(function (t, k) { return col.doc('_pp_' + pid + '_' + k).set({ veri: t }); }))
          .then(function () { return col.doc(pid).set(ana); })
          .then(function () { var sil = []; for (var k = b.parcalar.length; k < eskiN; k++) sil.push(col.doc('_pp_' + pid + '_' + k).delete()); return Promise.all(sil); })
          .then(function () { if (b.ana.veriGz || b.ana.parca) S.projeler[pid].sikistirma = b.ana.veriGz ? 'gzip' : b.ana.parca + ' parça'; });
      }).then(function () {
        S.kirli = false; durumYaz('hesabınızda kayıtlı', true); surumAl(Pk);
      }, function (e) { durumYaz('kaydedilemedi: ' + ((e && e.code) || 'hata')); toast(e && e.code === 'quota_exceeded' ? 'Hesap deposu dolu: eski projeleri ya da çöp kutusunu temizleyin. Yedek için Kütüphane > Tüm projeleri yedekle.' : 'Kaydedilemedi. Yedek almak için Çıktılar > JSON yedek.'); });
    } else {
      yerelProjeYaz(P.id).then(function (ok) { S.kirli = false; durumYaz(ok ? 'bu tarayıcıda kayıtlı' : 'kaydedilemedi (tarayıcı izin vermiyor)', ok); if (ok) surumAl(Pk); });
    }
  }
  var mZaman = null;
  function muellifKaydetPlanla() {
    S.mKirli = true; clearTimeout(mZaman);
    mZaman = setTimeout(function () {
      var veri = JSON.stringify(S.M);
      try { localStorage.setItem('tuelsan-muellif', veri); } catch (e) { }
      if (S.yerelIdb) idbKoy('muellif', veri).catch(function () { });
      if (S.depo === 'db' && col) kayitZinciri = kayitZinciri.then(function () { return col.doc('_muellif').set({ ad: '_muellif', guncelleme: Date.now(), veri: veri }); }).then(function () { S.mKirli = false; }, function () { });
      else S.mKirli = false;
      durumYaz('müellif bilgileri kaydedildi', true);
    }, 900);
  }
  function projeSilGercek(hedef) {
    var id = hedef || S.aktif; if (!id) return;
    if (id === S.aktif) clearTimeout(kayitZamanlayici);
    var k = S.projeler[id], veri = id === S.aktif && S.P ? JSON.stringify(S.P) : k && k.veri;
    delete S.projeler[id];
    var sonra = function () { if (id === S.aktif) { S.P = null; S.aktif = null; ilkSecim(); } projeListesi(); if (S.sekme === 'kutuphane') render(); toast('Proje silindi (' + COP_GUN + ' gün çöp kutusunda)'); };
    // çöp kutusu: silinen projenin son hâli (sıkıştırılmış) 30 gün saklanır
    var copKayit = veri ? sikistirStr(veri).then(function (gz) { var c = { ad: (k && k.ad) || 'Adsız proje', silinme: Date.now(), boyut: baytSay(veri), ozet: ozetAl(veri) }; if (gz && baytSay(gz) <= DEPO_SINIR) c.veriGz = gz; else if (baytSay(veri) <= DEPO_SINIR) c.veri = veri; else return null; return c; }) : Promise.resolve(null);
    if (S.depo === 'db' && col) {
      kayitZinciri = kayitZinciri.then(function () { return copKayit; }).then(function (c) { return c ? col.doc('_cop_' + id).set(c) : null; })
        .then(function () { var n = (S.parcaSay || {})[id] || 0, sil = [col.doc(id).delete()]; for (var j = 0; j < n; j++) sil.push(col.doc('_pp_' + id + '_' + j).delete()); return Promise.all(sil); }).then(sonra, function () { toast('Silinemedi'); });
    } else {
      copKayit.then(function (c) { return c && S.yerelIdb ? idbKoy('cop:' + id, c).then(function () { (S.cop = S.cop || []).push({ id: id, ad: c.ad, silinme: c.silinme, boyut: c.boyut }); }) : null; }).catch(function () { }).then(function () { return yerelProjeSil(id); }).then(sonra);
    }
  }
  // çöp kutusundan geri al (aynı kimlikle; o kimlikte proje varsa yeni kimlikle)
  function copGeriAl(id) {
    var al = S.depo === 'db' && col ? col.doc('_cop_' + id).get().then(function (d) { return d.exists ? d.data() : null; }) : idbAl('cop:' + id);
    return al.then(function (c) { if (!c) throw new Error('çöp kutusunda yok'); return belgeAc(c, function () { return null; }); }).then(function (veri) {
      var dn = projeDenetle(veri); if (!dn.ok) throw new Error(dn.neden);
      var P = dn.P; if (S.projeler[P.id]) { P.id = yeniId(); P.ad = (P.ad || 'Proje') + ' (geri alındı)'; }
      if (S.kirli) { clearTimeout(kayitZamanlayici); kaydet(); }
      S.P = P; S.aktif = P.id; kaydet();
      S.cop = (S.cop || []).filter(function (x) { return x.id !== id; });
      if (S.depo === 'db' && col) kayitZinciri = kayitZinciri.then(function () { return col.doc('_cop_' + id).delete(); }); else idbSil('cop:' + id).catch(function () { });
      geriSifirla(); hesapla(); render(); toast('"' + (P.ad || 'Proje') + '" geri alındı');
    }).catch(function (e) { toast('Geri alınamadı: ' + e.message); });
  }
  // çöp kutusunda 30 günü geçenleri kalıcı sil (uygulama açılışında bir kez)
  function copBuda() {
    var sinir = Date.now() - COP_GUN * 86400000;
    (S.cop || []).filter(function (c) { return c.silinme && c.silinme < sinir; }).forEach(function (c) {
      if (S.depo === 'db' && col) kayitZinciri = kayitZinciri.then(function () { return col.doc('_cop_' + c.id).delete(); }); else idbSil('cop:' + c.id).catch(function () { });
      if (typeof dokTumSil === 'function') dokTumSil(c.id);   // v157: projenin belgeleri de
    });
    S.cop = (S.cop || []).filter(function (c) { return !(c.silinme && c.silinme < sinir); });
  }
  // sürümü geri yükle: önce şimdiki hâlin sürümü alınır (geri dönülebilir)
  function surumGeriYukle(pid, t) {
    return surumListe(pid).then(function (l) { var k = l.filter(function (x) { return x.t === t; })[0]; if (!k) throw new Error('sürüm bulunamadı'); return surumMetin(k); }).then(function (veri) {
      var dn = projeDenetle(veri); if (!dn.ok) throw new Error(dn.neden);
      var simdi = pid === S.aktif && S.P ? S.P : (S.projeler[pid] && S.projeler[pid].veri ? JSON.parse(S.projeler[pid].veri) : null);
      return (simdi ? surumAl(simdi, 'geri yükleme öncesi', true) : Promise.resolve()).then(function () {
        var P = dn.P; P.id = pid; S.P = P; S.aktif = pid; if (S.projeler[pid]) delete S.projeler[pid].bozuk; kaydet(); geriSifirla(); hesapla(); render();
        toast('Sürüm geri yüklendi (' + new Date(t).toLocaleString('tr-TR') + ')');
      });
    }).catch(function (e) { toast('Geri yüklenemedi: ' + e.message); });
  }
  // ------------------------------------------------------------ hesap ve üst şerit
  function hesapla() {
    try { var gc = V.goc(S.P); if (gc.degisti) S.gocNot = gc.notlar; } catch (e) { console.error(e); }
    try { S.katDegisti = katSenkron(); } catch (e) { console.error(e); }
    try { tpAydSenkron(); } catch (e) { console.error(e); }
    try { aydArmSenkron(); } catch (e) { console.error(e); }
    try { tprOto(); } catch (e) { console.error(e); }   // v259
    try { S.R = H.hesapla(S.P); } catch (e) { S.R = null; console.error(e); }
    try { if (S.R) tpPrizDenetim(S.R); } catch (e) { console.error(e); }
    tpZayifYenile();
    try { if (S.R && ortakYuk()) { S.R = H.hesapla(S.P); tpPrizDenetim(S.R); tpZayifYenile(); } } catch (e) { console.error(e); }   // v230
    var ab = (S.P.aboneler || []).length;
    $('#cAb').textContent = ab;
    var c = $('#cKon');
    if (S.R) {
      var kr = S.R.kontrol.filter(function (k) { return k.seviye === 'KRİTİK'; }).length, uy = S.R.kontrol.filter(function (k) { return k.seviye === 'UYARI'; }).length;
      c.textContent = kr ? kr + ' kritik' : (uy ? uy + ' uyarı' : 'uygun');
      c.className = 'chip ' + (kr ? 'bad' : (uy ? 'warn' : 'ok'));
      kontrolGecmisYaz(kr, uy);
    }
  }
  // kontrol geçmişi: kritik / uyarı sayısı değiştikçe kayıt (bir dakika içindeki ardışık değişiklikler tek kayıtta birleşir; en çok 40 kayıt)
  function kontrolGecmisYaz(kr, uy) {
    if (!S.P || S.P.ornek) return;
    var G = S.P.kontrolGecmis = S.P.kontrolGecmis || [], son = G[G.length - 1], simdi = Date.now();
    var kAd = S.R.kontrol.filter(function (k) { return k.seviye === 'KRİTİK'; }).map(function (k) { return k.grup + ': ' + k.ad; }).slice(0, 8);
    if (son && son.kr === kr && son.uy === uy) return;
    var kayit = { t: simdi, kr: kr, uy: uy, kritik: kAd };
    if (son && simdi - son.t < 60000 && G.length > 1) G[G.length - 1] = kayit; else G.push(kayit);
    if (G.length > 40) G.splice(0, G.length - 40);
  }
  function projeListesi() {
    var sel = $('#projSec');
    var ids = Object.keys(S.projeler).sort(function (a, b) { return (S.projeler[b].guncelleme || 0) - (S.projeler[a].guncelleme || 0); });
    var cku = $('#cKu'); if (cku) cku.textContent = ids.filter(function (id) { return !S.projeler[id].gecici; }).length || ids.length;
    ids = ids.filter(function (id) { return !S.projeler[id].bos || id === S.aktif; });
    sel.innerHTML = ids.map(function (id) { var p = S.projeler[id]; return '<option value="' + esc(id) + '"' + (id === S.aktif ? ' selected' : '') + '>' + esc(p.ad || 'Adsız proje') + '</option>'; }).join('');
    $('#silAlan').innerHTML = S.silOnay
      ? '<span class="confirm">Silinsin mi? <button class="btn sm dan" data-act="projeSilEvet" type="button">Evet, sil</button><button class="btn sm" data-act="projeSilVazgec" type="button">Vazgeç</button></span>'
      : '<button class="btn sm dan" data-act="projeSil" type="button">Projeyi sil</button>';
  }

  // ------------------------------------------------------------ form parçaları
  function alan(etiket, yol, o) {
    o = o || {};
    var v = /^M\./.test(yol) ? yolAl(S.M, yol.slice(2)) : yolAl(S.P, yol); v = v == null ? '' : v;
    var id = 'f-' + yol.replace(/\./g, '-');
    var inp;
    if (o.secenek) {
      inp = '<select id="' + id + '" data-bind="' + yol + '">' + o.secenek.map(function (s) {
        var val = Array.isArray(s) ? s[0] : s, lab = Array.isArray(s) ? s[1] : s;
        return '<option value="' + esc(val) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + esc(lab) + '</option>';
      }).join('') + '</select>';
    } else {
      inp = '<input id="' + id + '" data-bind="' + yol + '" value="' + esc(v) + '"' + (o.num ? ' class="num" inputmode="decimal"' : '') +
        (o.ph != null ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.liste ? ' list="' + id + '-l"' : '') + ' autocomplete="off">' +
        (o.liste ? '<datalist id="' + id + '-l">' + o.liste.map(function (q) { return '<option value="' + esc(q) + '">'; }).join('') + '</datalist>' : '');
    }
    return '<div class="f' + (o.uzman ? ' uzman' : '') + '"><label for="' + id + '">' + esc(etiket) + '</label>' + inp + (o.not ? '<small>' + esc(o.not) + '</small>' : '') + '</div>';   // v161: o.uzman → yalnız Uzman görünümde
  }
  // v196: il ve ilçe açılır listeleri (Türkiye'nin 81 ili; il seçilince o ilin ilçeleri)
  function trEsit(a, b) { return trLowerTr(String(a || '').trim()) === trLowerTr(String(b || '').trim()); }
  function ilBul(v) { var T = window.TR_IL_ILCE || {}; return Object.keys(T).filter(function (k) { return trEsit(k, v); })[0] || null; }
  function ilceSecenek(il, v) {
    var T = window.TR_IL_ILCE || {}, k = ilBul(il), L = k ? T[k] : [], bul = L.filter(function (q) { return trEsit(q, v); })[0];
    var h = '<option value="">' + (k ? 'İlçe seçin' : 'Önce il seçin') + '</option>';
    if (v && !bul) h += '<option value="' + esc(v) + '" selected>' + esc(v) + ' (listede yok)</option>';
    return h + L.map(function (q) { return '<option value="' + esc(q) + '"' + (q === bul ? ' selected' : '') + '>' + esc(q) + '</option>'; }).join('');
  }
  function ilIlceAlan() {
    var T = window.TR_IL_ILCE || {}, il = S.P.il || '', ilce = S.P.ilce || '', k = ilBul(il);
    var ilH = '<option value="">İl seçin</option>' + (il && !k ? '<option value="' + esc(il) + '" selected>' + esc(il) + ' (listede yok)</option>' : '') +
      Object.keys(T).map(function (q) { return '<option value="' + esc(q) + '"' + (q === k ? ' selected' : '') + '>' + esc(q) + '</option>'; }).join('');
    return '<div class="f"><label for="f-il">İl</label><select id="f-il" data-bind="il">' + ilH + '</select></div>' +
      '<div class="f"><label for="f-ilce">İlçe</label><select id="f-ilce" data-bind="ilce">' + ilceSecenek(il, ilce) + '</select></div>';
  }
  var A0 = H.AYAR;

