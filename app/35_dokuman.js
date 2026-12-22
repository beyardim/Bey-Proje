  // ------------------------------------------------------------ DOKÜMAN KÜTÜPHANESİ (v157)
  // Projeye ait belgeler (tapu, ruhsat, imar durumu, onaylı proje, SEDAŞ yazısı…). Kullanıcının kararı: projelerle aynı yerde.
  //   Hesap deposu: data/users/<kimlik>/<proje>/dok/<belge> (bilgi) ve …/<proje>/dokp/<belge>_<k> (parçalar). Proje altında ayrı
  //   koleksiyon olduğu için proje listesinin anlık görüntüsüne girmez; liste Takip sekmesi açılınca, dosya "Aç" deyince okunur.
  //   Tarayıcı modu: IndexedDB anahtarları 'dokm:<proje>:<belge>' (bilgi) ve 'dokv:<proje>:<belge>' (dosya).
  //   Bir belge en çok 256 KiB olduğu için dosya base64 olarak 240 KiB'lık parçalara bölünür. Dosya başına sınır 15 MB.
  var DOK_SINIR = 15 * 1024 * 1024, DOK_PARCA = 240 * 1024;
  var DOK_TUR = ['Tapu', 'Yapı ruhsatı', 'İmar durumu / çap', 'Mimari proje', 'Onaylı elektrik projesi', 'SEDAŞ yazısı', 'Abonelik sözleşmesi', 'Vekâletname', 'Diğer'];
  var DOK = { pid: null, liste: null, yukleniyor: false, hata: '' };
  function dokB64(u) { var s = '', k = 0x8000; for (var i = 0; i < u.length; i += k) s += String.fromCharCode.apply(null, u.subarray(i, i + k)); return btoa(s); }
  function dokBayt(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function dokKol(pid, ad) { return col.doc(pid).collection(ad); }
  function dokListeAl(pid) {
    if (S.depo === 'db' && col) return dokKol(pid, 'dok').get().then(function (s) { return s.docs.map(function (d) { return d.data(); }); });
    return idbHepsi('kv', 'dokm:' + pid + ':').then(function (o) { return Object.keys(o).map(function (k) { return o[k]; }); });
  }
  function dokYenile(zorla) {
    var pid = S.P && S.P.id; if (!pid) return;
    if (!zorla && DOK.pid === pid && DOK.liste) return;
    DOK.pid = pid; DOK.liste = null; DOK.yukleniyor = true; DOK.hata = ''; dokPanelYaz();
    dokListeAl(pid).then(function (L) { if (DOK.pid !== pid) return; DOK.liste = L.sort(function (a, b) { return (b.eklenme || 0) - (a.eklenme || 0); }); DOK.yukleniyor = false; dokPanelYaz(); if (typeof basvuruYaz === 'function' && $('#basvuruPanel')) basvuruYaz(); },
      function (e) { DOK.yukleniyor = false; DOK.hata = 'Belgeler okunamadı: ' + (e && e.message || e); DOK.liste = []; dokPanelYaz(); });
  }
  function dokEkle(dosyalar, tur) {
    var pid = S.P && S.P.id; if (!pid || !dosyalar || !dosyalar.length) return;
    if (S.P.ornek) { toast('Örnek projeye belge eklenmez: önce projeyi kaydedin'); return; }
    var is = Promise.resolve(), n = 0, atla = [];
    Array.prototype.forEach.call(dosyalar, function (f) {
      is = is.then(function () {
        if (f.size > DOK_SINIR) { atla.push(f.name + ' (15 MB sınırı)'); return; }
        return f.arrayBuffer().then(function (ab) {
          var b = dokB64(new Uint8Array(ab)), p = []; for (var i = 0; i < b.length; i += DOK_PARCA) p.push(b.slice(i, i + DOK_PARCA));
          var id = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
          var bilgi = { id: id, ad: f.name, tur: tur || 'Diğer', tip: f.type || '', boyut: f.size, parca: p.length, ozet: ozetAl(b), eklenme: Date.now(), tarih: new Date().toLocaleDateString('tr-TR') };
          if (S.depo === 'db' && col) return Promise.all(p.map(function (t, k) { return dokKol(pid, 'dokp').doc(id + '_' + k).set({ v: t }); })).then(function () { return dokKol(pid, 'dok').doc(id).set(bilgi); }).then(function () { n++; });
          return idbKoy('dokv:' + pid + ':' + id, p).then(function () { return idbKoy('dokm:' + pid + ':' + id, bilgi); }).then(function () { n++; });
        });
      });
    });
    toast('Belgeler kaydediliyor…');
    is.then(function () { toast(n + ' belge kaydedildi' + (atla.length ? '; eklenmeyen: ' + atla.join(', ') : '')); dokYenile(true); }, function (e) { toast('Belge kaydedilemedi: ' + (e && e.message || e)); dokYenile(true); });
  }
  function dokVeri(pid, b) {
    if (S.depo === 'db' && col) return Promise.all(Array.apply(null, Array(b.parca)).map(function (x, k) { return dokKol(pid, 'dokp').doc(b.id + '_' + k).get().then(function (d) { return d.exists ? d.data().v : null; }); }));
    return idbAl('dokv:' + pid + ':' + b.id);
  }
  function dokAc(id) {
    var pid = DOK.pid, b = (DOK.liste || []).filter(function (x) { return x.id === id; })[0]; if (!b) return;
    dokVeri(pid, b).then(function (p) {
      if (!p || p.some(function (x) { return typeof x !== 'string'; })) throw new Error('eksik parça');
      var s = p.join(''); if (b.ozet && ozetAl(s) !== b.ozet) throw new Error('özet tutmuyor (kayıt bozulmuş)');
      dosyaKaydet(b.ad, dokBayt(s).buffer);
    }).catch(function (e) { toast('Belge açılamadı: ' + (e && e.message || e)); });
  }
  function dokSil(id) {
    var pid = DOK.pid, b = (DOK.liste || []).filter(function (x) { return x.id === id; })[0]; if (!b) return;
    if (DOK.silOnay !== id) { DOK.silOnay = id; dokPanelYaz(); setTimeout(function () { if (DOK.silOnay === id) { DOK.silOnay = null; dokPanelYaz(); } }, 5000); return; }
    DOK.silOnay = null;
    var is = S.depo === 'db' && col ? dokKol(pid, 'dok').doc(id).delete().then(function () { var sil = []; for (var k = 0; k < b.parca; k++) sil.push(dokKol(pid, 'dokp').doc(id + '_' + k).delete()); return Promise.all(sil); })
      : idbSil('dokm:' + pid + ':' + id).then(function () { return idbSil('dokv:' + pid + ':' + id); });
    is.then(function () { toast(b.ad + ' silindi'); dokYenile(true); }, function (e) { toast('Silinemedi: ' + (e && e.message || e)); });
  }
  function dokTurDegistir(id, tur) {
    var pid = DOK.pid, b = (DOK.liste || []).filter(function (x) { return x.id === id; })[0]; if (!b) return; b.tur = tur;
    (S.depo === 'db' && col ? dokKol(pid, 'dok').doc(id).set(b) : idbKoy('dokm:' + pid + ':' + id, b)).catch(function (e) { toast('Kaydedilemedi: ' + (e && e.message || e)); });
  }
  function dokBoyut(n) { return n >= 1048576 ? sayi(n / 1048576, 1) + ' MB' : sayi(Math.max(1, Math.round(n / 1024))) + ' KB'; }
  function dokPanelIc() {
    var h = '<p class="note" style="margin:0 0 8px">Projeye ait belgeler (tapu, ruhsat, imar durumu, onaylı proje…). Projelerinizle aynı yerde, ' + (S.depo === 'db' ? 'hesabınızda yalnız size açık kayıtta' : 'bu tarayıcıda') + ' saklanır. Dosya başına en çok 15 MB.</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><label class="agb-opak">Tür <select id="dokTur">' + DOK_TUR.map(function (t) { return '<option>' + esc(t) + '</option>'; }).join('') + '</select></label>' +
      '<label class="btn sm pri" style="cursor:pointer">Belge ekle<input type="file" id="dokDosya" multiple hidden accept=".pdf,.jpg,.jpeg,.png,.dwg,.dxf,.doc,.docx,.xls,.xlsx,.zip"></label></div>';
    if (DOK.yukleniyor) return h + '<p class="note" style="margin:10px 0 0">Belgeler okunuyor…</p>';
    if (DOK.hata) h += '<div class="banner warn" style="margin-top:8px">' + esc(DOK.hata) + '</div>';
    var L = DOK.liste || [];
    if (!L.length) return h + '<p class="note" style="margin:10px 0 0" id="dokBos">Bu projede belge yok.</p>';
    return h + '<div class="scroll" style="margin-top:10px"><table id="dokTablo"><thead><tr><th>Belge</th><th>Tür</th><th class="n">Boyut</th><th>Eklenme</th><th></th></tr></thead><tbody>' + L.map(function (b) {
      return '<tr><td>' + esc(b.ad) + '</td><td><select data-dokturu="' + esc(b.id) + '" aria-label="Belge türü">' + DOK_TUR.map(function (t) { return '<option' + (t === b.tur ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></td><td class="n">' + dokBoyut(b.boyut) + '</td><td class="note">' + esc(b.tarih || '') + '</td>' +
        '<td><button class="btn sm" type="button" data-act="dokAc" data-id="' + esc(b.id) + '">İndir</button> <button class="btn sm ' + (DOK.silOnay === b.id ? 'dan' : 'ikincil') + '" type="button" data-act="dokSil" data-id="' + esc(b.id) + '">' + (DOK.silOnay === b.id ? 'Silmeyi onayla' : 'Sil') + '</button></td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function dokPanelYaz() {
    var el = $('#dokPanelIc'); if (!el) return; el.innerHTML = dokPanelIc();
    var fi = $('#dokDosya'); if (fi) fi.addEventListener('change', function () { var tr = ($('#dokTur') || {}).value; dokEkle(fi.files, tr); fi.value = ''; });
    el.querySelectorAll('[data-dokturu]').forEach(function (s0) { s0.addEventListener('change', function () { dokTurDegistir(s0.dataset.dokturu, s0.value); }); });
  }
  function dokPanel() { return '<section class="panel" id="dokPanel" style="margin-top:16px"><h3>Doküman kütüphanesi</h3><div id="dokPanelIc"></div></section>'; }
  // proje çöp kutusundan kalıcı silinince belgeleri de silinir
  function dokTumSil(pid) {
    if (S.depo === 'db' && col) return Promise.all(['dok', 'dokp'].map(function (ad) { return dokKol(pid, ad).get().then(function (sn) { return Promise.all(sn.docs.map(function (d) { return dokKol(pid, ad).doc(d.id).delete(); })); }); })).catch(function () { });
    return Promise.all([idbHepsi('kv', 'dokm:' + pid + ':'), idbHepsi('kv', 'dokv:' + pid + ':')]).then(function (r) { return Promise.all(Object.keys(r[0]).concat(Object.keys(r[1])).map(function (k) { return idbSil(k); })); }).catch(function () { });
  }
  // v159: projenin bütün belgeleri (proje paketine eklemek için): [{ ad, tur, veri: Uint8Array }]
  function dokTumVeri(pid) {
    return dokListeAl(pid).then(function (L) { return Promise.all(L.map(function (b) { return dokVeri(pid, b).then(function (p) {
      if (!p || p.some(function (x) { return typeof x !== 'string'; })) throw new Error(b.ad + ': eksik parça'); var s0 = p.join(''); if (b.ozet && ozetAl(s0) !== b.ozet) throw new Error(b.ad + ': özet tutmuyor');
      return { ad: b.ad, tur: b.tur, veri: dokBayt(s0) }; }); })); });
  }
