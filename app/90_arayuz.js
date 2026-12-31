  // ------------------------------------------------------------ başlık ikonları (portal görünümü)
  var IKP = {
    pano: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M8 12h8M8 16h5"/>',
    harita: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
    kisi: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    gonder: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    simsek: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    direk: '<path d="M5 21 12 3l7 18M8 13h8M3 7h18M7 17h10"/>',
    gosterge: '<path d="M12 14l4-4"/><path d="M3.5 18a9 9 0 1 1 17 0"/>',
    toprak: '<path d="M12 2v10M4 12h16M7 16h10M10 20h4"/>',
    arti: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    hesap: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h4"/>',
    tablo: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
    klasor: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    belge: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    zayif: '<path d="M5 12.5a10 10 0 0 1 14 0"/><path d="M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1"/><path d="M1.5 9a15 15 0 0 1 21 0"/>',
    sema: '<rect x="9" y="2" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><path d="M12 8v4M5 16v-2a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2"/>',
    veri: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    pano2: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8v8M12 8v8M17 8v8"/>',
    ampul: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>'
  };
  var IK_KURAL = [[/proje bilgi/, 'pano'], [/pafta|antet/, 'harita'], [/müellif/, 'kisi'], [/sedaş|başvuru|portal/, 'gonder'], [/topraklama/, 'toprak'], [/kompanzasyon/, 'gosterge'],
    [/şebeke|kısa devre/, 'direk'], [/besleme/, 'simsek'], [/ek yük/, 'arti'], [/talep/, 'hesap'], [/evrak|onay/, 'belge'], [/icmal|tablo/, 'tablo'], [/dosya|ekler/, 'klasor'],
    [/kolon şema/, 'sema'], [/yede/, 'veri'], [/alt pano/, 'pano2'], [/aydınlatma/, 'ampul'], [/revizyon/, 'belge'], [/sayaç panosu/, 'pano2']];
  function ikonSvg(k) { return '<svg class="ik" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IKP[k] + '</svg>'; }
  function ikonla() {
    main.querySelectorAll('.panel > h3:first-child, details.panel > summary > h3, .out h3').forEach(function (h) {
      if (h.querySelector('.ik')) return;
      var t = h.textContent.toLocaleLowerCase('tr'), k = 'simsek';
      for (var i = 0; i < IK_KURAL.length; i++) if (IK_KURAL[i][0].test(t)) { k = IK_KURAL[i][1]; break; }
      h.insertAdjacentHTML('afterbegin', ikonSvg(k));
    });
  }
  // ------------------------------------------------------------ çizim önizlemesi: yakınlaştırma ve kaydırma (sayfa yana kaymaz)
  // ağır çizimler sekme açılırken değil, sayfa ilk boyandıktan hemen sonra sırayla eklenir: sekme geçişi beklemez
  var TEMBEL = {}, tembelSay = 0, tembelZ = null;
  function tembel(uret, yuk) {
    var k = 't' + (++tembelSay); TEMBEL[k] = uret;
    if (!tembelZ) tembelZ = setTimeout(tembelDoldur, 0);
    return '<div class="tembel" data-tembel="' + k + '" style="min-height:' + (yuk || 320) + 'px"><span class="note">Çizim hazırlanıyor…</span></div>';
  }
  function tembelDoldur() {
    tembelZ = null;
    var el = main.querySelector('[data-tembel]'); if (!el) { TEMBEL = {}; return; }
    var f = TEMBEL[el.dataset.tembel]; delete TEMBEL[el.dataset.tembel];
    try { el.outerHTML = f ? f() : ''; } catch (e) { console.error(e); el.outerHTML = '<p class="note">Çizim oluşturulamadı.</p>'; }
    tembelZ = setTimeout(tembelDoldur, 0);
  }
  function zoomHtml(svg, kapali) {   // kapali: yükseklik ekranın %78'iyle sınırlı (pafta); yoksa tam genişlikte sığar
    return '<div class="zoom" data-zoom="' + (kapali ? 'kap' : '') + '"><div class="zoom-arac"><button class="icon" type="button" data-z="-" aria-label="Uzaklaştır" title="Uzaklaştır">−</button><span class="zoom-oran">100%</span>' +
      '<button class="icon" type="button" data-z="+" aria-label="Yakınlaştır" title="Yakınlaştır">+</button><button class="btn sm" type="button" data-z="fit">Sığdır</button>' +
      '<span class="note zoom-ipucu">Sürükleyerek kaydırın · çift tıklayın, Ctrl + tekerlek ya da iki parmakla yakınlaştırın</span></div><div class="zoom-alan"><div class="zoom-ic">' + svg + '</div></div></div>';
  }
  function zoomBir(kap) {
    if (kap._z) return;
    var alan = kap.querySelector('.zoom-alan'), ic = kap.querySelector('.zoom-ic'), sv = ic.querySelector('svg'); if (!sv) return;
    var vb = sv.viewBox.baseVal, Z = kap._z = { z: 1, tx: 0, ty: 0, W: 0, H: 0, s0: 1 }, oranE = kap.querySelector('.zoom-oran');
    sv.removeAttribute('width'); sv.style.display = 'block';
    var olc = function (W0) {
      var W = W0 || alan.clientWidth || kap.clientWidth; if (!W) return;
      var H = vb.height * W / vb.width; if (kap.dataset.zoom === 'kap') H = Math.max(240, Math.min(H, window.innerHeight * 0.78));
      alan.style.height = Math.round(H) + 'px'; Z.W = W; Z.H = H; Z.s0 = Math.min(W / vb.width, H / vb.height);
    };
    var uygula = function () {
      var s2 = Z.s0 * Z.z, w = vb.width * s2, h = vb.height * s2;
      Z.tx = w <= Z.W ? (Z.W - w) / 2 : Math.min(0, Math.max(Z.W - w, Z.tx));
      Z.ty = h <= Z.H ? (Z.H - h) / 2 : Math.min(0, Math.max(Z.H - h, Z.ty));
      sv.style.width = w + 'px'; sv.style.height = h + 'px'; ic.style.transform = 'translate(' + Z.tx + 'px,' + Z.ty + 'px)';
      oranE.textContent = Math.round(Z.z * 100) + '%'; alan.style.touchAction = Z.z > 1.001 ? 'none' : 'pan-y'; alan.classList.toggle('yakin', Z.z > 1.001);
    };
    var zoomAt = function (f, px, py) { var z2 = Math.max(1, Math.min(16, Z.z * f)), k = z2 / Z.z; Z.tx = px - (px - Z.tx) * k; Z.ty = py - (py - Z.ty) * k; Z.z = z2; uygula(); };
    kap._olc = function (W0) { olc(W0); uygula(); };
    if (!kap._toplu) kap._olc();
    kap.addEventListener('click', function (e) {
      var b = e.target.closest('[data-z]'); if (!b) return;
      if (b.dataset.z === '+') zoomAt(1.6, Z.W / 2, Z.H / 2); else if (b.dataset.z === '-') zoomAt(1 / 1.6, Z.W / 2, Z.H / 2); else { Z.z = 1; uygula(); }
    });
    var yer = function (e) { var r = alan.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    alan.addEventListener('wheel', function (e) { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); var q = yer(e); zoomAt(Math.exp(-e.deltaY * 0.0025), q[0], q[1]); }, { passive: false });
    alan.addEventListener('dblclick', function (e) { var q = yer(e); zoomAt(e.shiftKey ? 0.5 : 2, q[0], q[1]); });
    var ptr = {}, son = null;
    alan.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button !== 0) return; ptr[e.pointerId] = yer(e); try { alan.setPointerCapture(e.pointerId); } catch (er) { } alan.classList.add('surukle'); son = null; });
    alan.addEventListener('pointermove', function (e) {
      if (!ptr[e.pointerId]) return;
      var q = yer(e), ids = Object.keys(ptr);
      if (ids.length === 1) { if (Z.z > 1.001) { Z.tx += q[0] - ptr[e.pointerId][0]; Z.ty += q[1] - ptr[e.pointerId][1]; uygula(); } }
      else if (ids.length === 2) {
        var o = ptr[ids[0] === String(e.pointerId) ? ids[1] : ids[0]], d = Math.hypot(q[0] - o[0], q[1] - o[1]);
        if (son) zoomAt(d / son, (q[0] + o[0]) / 2, (q[1] + o[1]) / 2);
        son = d;
      }
      ptr[e.pointerId] = q;
    });
    var birak = function (e) { delete ptr[e.pointerId]; son = null; if (!Object.keys(ptr).length) alan.classList.remove('surukle'); };
    alan.addEventListener('pointerup', birak); alan.addEventListener('pointercancel', birak);
  }
  // ---------------------------------------------------------------- sığdırma ve yakınlaştırma alanları: yerleşim (layout) bütçesi (v132)
  // Büyük sayfada (ör. 500 odalı aydınlatma tablosu, 24.000 düğüm) her zorunlu yerleşim hesabı ≈ 0,7 s sürer. Önceden bir sekme açılışında 4 kez
  // yapılıyordu (sekme geçiş animasyonu, tablo ölçümü, çizim ölçümü, boyut gözlemcisi). Şimdi: tüm yazmalar → TEK okuma turu → yazmalar.
  // Kart görünümü kararı (tablo genişliği > kap genişliği) ve çizim genişlikleri öncekiyle aynı değerlerden verilir.
  function zoomHazirla() {   // kurulmamış yakınlaştırma alanlarını kurar (yazma); ölçülecekleri döndürür
    var L = Array.prototype.filter.call(main.querySelectorAll('[data-zoom]'), function (k) { return !k._z; });
    L.forEach(function (k) { k._toplu = true; zoomBir(k); k._toplu = false; });
    return L;
  }
  function zoomOlc(L) { return L.map(function (k) { var a = k.querySelector('.zoom-alan'); return a ? a.clientWidth || k.clientWidth : 0; }); }
  function zoomYaz(L, W) { L.forEach(function (k, i) { k._sonW = W[i]; if (k._olc) k._olc(W[i]); }); }
  function zoomKur() { var L = zoomHazirla(); zoomYaz(L, zoomOlc(L)); }

  // ------------------------------------------------------------ yatay kaydırma yok: sığmayan tablo kart görünümüne geçer
  function tabloEtiketle(t) {
    var bas = Array.prototype.map.call(t.querySelectorAll('thead th'), function (th) { return th.textContent.trim(); });
    t.querySelectorAll('tbody tr').forEach(function (tr) {
      var k = 0;
      Array.prototype.forEach.call(tr.children, function (td) {
        if (!td.hasAttribute('data-l') && bas[k]) td.setAttribute('data-l', bas[k]);
        k += +(td.getAttribute('colspan') || 1);
      });
    });
  }
  // tablolar sığmıyorsa kart görünümü. hepsi: tüm tablolar yeniden; aday: içeriği değişen ya da kabı daralan / genişleyen tablolar.
  var KART_KIRLI = [];
  function sigdirHazirla(hepsi, aday) {   // yazma turu: ölçülecek tablolar kart görünümünden çıkarılır
    var L = [];
    main.querySelectorAll('.scroll > table').forEach(function (t) {
      if (t.dataset.kartsiz) { t.classList.remove('kart'); return; }   // v185: İcmal tablosu kart olmaz, yatay kayar
      var ad = !hepsi && aday && aday.indexOf(t) >= 0;
      // içeriği değişen kart görünümlü tablo hemen kart dışına alınıp ölçülmez (her tuşta iki yerleşim hesabı olurdu): boyut gözlemcisinde ölçülür
      if (ad && t.classList.contains('kart')) { tabloEtiketle(t); if (KART_KIRLI.indexOf(t) < 0) KART_KIRLI.push(t); return; }
      if (!hepsi && t.dataset.olcul && !ad) { if (t.classList.contains('kart')) tabloEtiketle(t); return; }
      t.dataset.olcul = '1'; tabloEtiketle(t); t.classList.remove('kart'); L.push(t);
    });
    return L;
  }
  function sigdirOlc(L) { return L.map(function (t) { var g = t.parentNode.clientWidth; return [t.scrollWidth > g + 1, g]; }); }   // okuma turu
  function sigdirYaz(L, o) { L.forEach(function (t, i) { t._gw = o[i][1]; if (o[i][0]) t.classList.add('kart'); }); }
  function sigdir(hepsi, aday) { var L = sigdirHazirla(hepsi, aday); sigdirYaz(L, sigdirOlc(L)); }
  // değişiklik kaydından içeriği değişen (önceden ölçülmüş) tablolar: önceden boyut gözlemcisi bunları gecikmeli, tüm tablolarla birlikte ölçüyordu
  function degisenTablolar(kayit) {
    var out = [];
    (kayit || []).forEach(function (r) { var n = r.target && r.target.nodeType === 1 ? r.target : r.target && r.target.parentElement, t = n && n.closest ? n.closest('.scroll > table') : null; if (t && t.dataset.olcul && out.indexOf(t) < 0) out.push(t); });
    return out;
  }
  var sigdirZ = null, sigdirG = null;
  new MutationObserver(function (kayit) {
    ikonla();
    var T = sigdirHazirla(false, degisenTablolar(kayit)), Z = zoomHazirla();   // yazmalar
    var oT = sigdirOlc(T), oZ = zoomOlc(Z);                                    // tek yerleşim hesabı
    sigdirYaz(T, oT); zoomYaz(Z, oZ);                                           // yazmalar
  }).observe(main, { childList: true, subtree: true });
  // boyut gözlemcisi: bildirim yerleşimden hemen sonra gelir, okumalar ucuzdur. Ana alanın genişliği değiştiyse (pencere, kenar çubuğu) her şey
  // yeniden ölçülür (önceki davranış). Yalnız yükseklik değiştiyse (her çizimde olur) yalnız kabı ya da içeriği değişen tablo ve çizimler ölçülür.
  if (window.ResizeObserver) new ResizeObserver(function () {
    var g = main.clientWidth, tum = sigdirG === null || g !== sigdirG; sigdirG = g;
    var aT = [], aZ = [];
    if (!tum) {
      main.querySelectorAll('.scroll > table').forEach(function (t) { if ((t._gw != null && t.parentNode && t.parentNode.clientWidth !== t._gw) || KART_KIRLI.indexOf(t) >= 0) aT.push(t); });
      Array.prototype.forEach.call(main.querySelectorAll('[data-zoom]'), function (k) { if (!k._olc) return; var a = k.querySelector('.zoom-alan'), w = a ? a.clientWidth || k.clientWidth : 0; if (k._sonW != null && w !== k._sonW) aZ.push(k); });
      if (!aT.length && !aZ.length) return;
    }
    clearTimeout(sigdirZ);
    sigdirZ = setTimeout(function () {
      var T = tum ? sigdirHazirla(true) : sigdirHazirla(false, aT.filter(function (t) { return t.isConnected; }).map(function (t) { t.classList.remove('kart'); return t; }));
      KART_KIRLI = [];
      var Z = tum ? Array.prototype.filter.call(main.querySelectorAll('[data-zoom]'), function (k) { return k._olc; }) : aZ.filter(function (k) { return k.isConnected; });
      var oT = sigdirOlc(T), oZ = zoomOlc(Z);
      sigdirYaz(T, oT); zoomYaz(Z, oZ);
    }, 120);
  }).observe(main);

  // ------------------------------------------------------------ pencere (iletişim kutusu)
  function pencere(html) { var d = $('#pencere'); if (!d) return; d.innerHTML = '<div class="pencere-ic">' + html + '</div>'; if (!d.open) { try { d.showModal(); } catch (e) { d.setAttribute('open', ''); } } var o = d.querySelector('[autofocus]'); if (o) { o.focus(); if (o.select) o.select(); } }
  function pencereKapat() { var d = $('#pencere'); if (d && d.open) { try { d.close(); } catch (e) { d.removeAttribute('open'); } } S.pencereIs = null; }
  function adSor(baslik, varsayilan, is, not) {
    S.pencereIs = is;
    pencere('<h3>' + esc(baslik) + '</h3>' + (not ? '<p class="note">' + esc(not) + '</p>' : '') + '<input id="pAd" value="' + esc(varsayilan || '') + '" aria-label="Ad" autofocus>' +
      '<div class="pencere-alt"><button type="button" class="btn" data-act="pencereKapat">Vazgeç</button><button type="button" class="btn pri" data-act="pencereTamam">Kaydet</button></div>');
  }
  // ------------------------------------------------------------ proje şablonları
  var HAZIR_SABLON = [['bos', 'Boş proje', 'Hiçbir şey eklenmez; abonelerden başlarsınız'], ['apt2', '2 daireli apartman', 'İki daire, 1. ve 2. kat'], ['ev', 'Müstakil ev', 'Tek abone, 3+1 yükleme tablosu'],
    ['dukkan', 'Dükkan güç artışı', 'Ticarethane, güç artışı aşaması'], ['agb', 'AG bağlantı hattı', 'Tek sayfa A4 bağlantı hattı projesi'], ['santiye', 'Şantiye projesi', 'Tek sayfa şantiye elektrik projesi']];
  function aboneKalip(ad, cins, hatlar, kat) { return { ad: ad, durum: 'Yeni', cins: cins || 'KONUT', kat: kat || '', kolonMesafe: '', sayacTipi: '', sigorta: '', kesit: '', kablo: '', hatlar: hatlar }; }
  function sablondanProje(k) {
    var p = bosProje();
    if (k === 'bos') p.bosBas = true;
    if (k === 'apt2') { p.aboneler = [aboneKalip('D-1', 'KONUT', tipikDaire('x').hatlar, '1. Kat'), aboneKalip('D-2', 'KONUT', tipikDaire('x').hatlar, '2. Kat')]; }
    else if (k === 'ev') { p.aboneler = [aboneKalip('EV', 'KONUT', sablonHatlar('A'), 'Zemin')]; }
    else if (k === 'dukkan') { p.tur = 'Güç artışı'; var d1 = aboneKalip('DÜKKAN-1', 'TİCARETHANE', sablonHatlar('D'), 'Zemin'); d1.durum = 'Güç artışı'; p.aboneler = [d1]; }
    else if (k === 'agb') { p.tur = H.AGB_TUR; p.aboneler = []; p.agb = {}; }
    else if (k === 'santiye') { p.tur = H.SNT_TUR; p.aboneler = []; p.agb = { kesit: '4x6' }; p.snt = { linyeler: H.sntVarsayilan() }; }
    else if (/^k:/.test(k)) { var sb = (S.M.sablonlar || [])[+k.slice(2)]; if (sb) { try { var q = JSON.parse(sb.veri); q.id = p.id; p = q; } catch (e) { } } }
    return p;
  }
  function yeniProjeAc(p) {
    if (S.kirli) { clearTimeout(kayitZamanlayici); kaydet(); }
    S.P = p; S.aktif = p.id; S.abSec = 0; S.sekme = agbMi() ? 'agb' : 'proje'; geriSifirla(); hesapla(); kaydet(); render(); window.scrollTo(0, 0);
    setTimeout(function () { var f = $('#f-ad'); if (f) f.focus(); }, 0);
  }
  function sablonPencere() {
    var kul = S.M.sablonlar || [];
    var kart = function (k, ad, alt, sil) { return '<div class="sb-kart"><button type="button" class="sb-sec" data-act="sablonSec" data-k="' + k + '"><b>' + esc(ad) + '</b><span>' + esc(alt) + '</span></button>' + (sil != null ? '<button type="button" class="not-kapat" data-act="sablonSil" data-i="' + sil + '" aria-label="Şablonu sil" title="Şablonu sil">×</button>' : '') + '</div>'; };
    pencere('<h3>Yeni proje</h3><p class="note">Bir başlangıç seçin; sonra her şeyi değiştirebilirsiniz.</p><div class="sb-izgara">' + HAZIR_SABLON.map(function (x) { return kart(x[0], x[1], x[2]); }).join('') + '</div>' +
      (kul.length ? '<p class="tp-alt">Şablonlarım</p><div class="sb-izgara">' + kul.map(function (x, i) { return kart('k:' + i, x.ad, x.ozet || 'kayıtlı şablon', i); }).join('') + '</div>' : '<p class="note" style="margin-top:12px">Sık yaptığınız bir projeyi ⋯ menüsündeki <b>Şablon olarak kaydet</b> ile buraya ekleyebilirsiniz.</p>') +
      '<div class="pencere-alt"><button type="button" class="btn" data-act="pencereKapat">Vazgeç</button></div>');
  }
  function sablonKaydet(ad) {
    var q = klon(S.P); delete q.id; delete q.ornek; delete q.takip; delete q.plan; q.ad = ''; q.musteri = ''; q.ada = ''; q.parsel = ''; q.mahalle = ''; q.sedas = {};
    if (q.bilgi) ['projeNo', 'tarih', 'cadde', 'sokak', 'kapiNo', 'pafta', 'vergiDairesi', 'vergiNo', 'bedel'].forEach(function (k) { delete q.bilgi[k]; });
    if (q.agb) { delete q.agb.gorsel; delete q.agb.gorselW; delete q.agb.gorselH; delete q.agb.vaz; ['kofre', 'icProjeNo', 'enerjiNo'].forEach(function (k) { delete q.agb[k]; }); }
    var veri = JSON.stringify(q);
    if (veri.length > 60000) { toast('Bu proje şablon için çok büyük'); return; }
    var l = S.M.sablonlar = S.M.sablonlar || [];
    if (l.length >= 8) { toast('En çok 8 şablon saklanır; önce birini silin'); return; }
    l.push({ ad: ad, ozet: (q.tur || '') + ' · ' + (q.aboneler || []).length + ' abone', veri: veri });
    muellifKaydetPlanla(); toast('Şablon kaydedildi: ' + ad);
  }
  // ------------------------------------------------------------ abone kalıpları (hazır daire tipleri)
  function kalipSecHtml() {
    var kul = S.M.kaliplar || [];
    return '<select id="kalipSec" class="kalip-sec" aria-label="Kalıptan abone ekle"><option value="">Kalıptan ekle…</option><optgroup label="Hazır tipler">' +
      ['A', 'B', 'C', 'T', 'D'].map(function (k) { return '<option value="h:' + k + '">' + esc(SABLON[k].ad) + '</option>'; }).join('') + '</optgroup>' +
      (kul.length ? '<optgroup label="Kalıplarım">' + kul.map(function (x, i) { return '<option value="k:' + i + '">' + esc(x.ad) + '</option>'; }).join('') + '</optgroup><option value="yonet">Kalıplarımı düzenle…</option>' : '') + '</select>';
  }
  function kalipPencere() {
    var kul = S.M.kaliplar || [];
    pencere('<h3>Kalıplarım</h3>' + (kul.length ? '<div class="sb-liste">' + kul.map(function (x, i) { return '<div class="sb-satir"><span><b>' + esc(x.ad) + '</b> <span class="note">' + esc(x.cins || '') + ' · ' + (x.hatlar || []).length + ' hat</span></span><button type="button" class="not-kapat" data-act="kalipSil" data-i="' + i + '" aria-label="Kalıbı sil">×</button></div>'; }).join('') + '</div>' : '<p class="note">Kayıtlı kalıp yok.</p>') +
      '<div class="pencere-alt"><button type="button" class="btn" data-act="pencereKapat">Kapat</button></div>');
  }
  document.addEventListener('change', function (e) {
    if (e.target.id !== 'kalipSec') return;
    var v = e.target.value; e.target.value = '';
    if (!v) return; if (v === 'yonet') { kalipPencere(); return; }
    var abs = S.P.aboneler = S.P.aboneler || [], ab;
    if (v.slice(0, 2) === 'h:') { var k = v.slice(2); ab = aboneKalip((k === 'D' ? 'DÜKKAN-' : 'D-') + (abs.length + 1), k === 'D' ? 'TİCARETHANE' : 'KONUT', sablonHatlar(k)); }
    else { var kl = (S.M.kaliplar || [])[+v.slice(2)]; if (!kl) return; ab = aboneKalip((kl.cins === 'KONUT' ? 'D-' : kl.ad + '-') + (abs.length + 1), kl.cins, klon(kl.hatlar || [])); if (kl.sayacTipi) ab.sayacTipi = kl.sayacTipi; if (kl.altlar) ab.altlar = klon(kl.altlar); }
    GERI.t = 0; abs.push(ab); S.abSec = abs.length - 1; hesapla(); render(); kaydetPlanla();
  });
  // ------------------------------------------------------------ yedekleme
  function tumYedek() {
    if (S.kirli) { clearTimeout(kayitZamanlayici); kaydet(); }
    var l = Object.keys(S.projeler).map(function (id) { try { return JSON.parse(S.projeler[id].veri); } catch (e) { return null; } }).filter(Boolean);
    var og = ogYedek(), ogs = Object.keys(og), ogOz = {}; ogs.forEach(function (q) { ogOz[q] = ozetAl(JSON.stringify(og[q])); });
    var ts = tsYedek(), tss = Object.keys(ts), tsOz = {}; tss.forEach(function (q) { tsOz[q] = ozetAl(JSON.stringify(ts[q])); });
    var isy = isYedek(), kmy = kmYedek(), pry = prtYedek();
    if (!l.length && !ogs.length && !tss.length && !isy && !kmy && !pry && !ogFiyat().L.length) { toast('Yedeklenecek proje yok'); return; }
    var t = new Date(), iki = function (n) { return (n < 10 ? '0' : '') + n; };
    // sürüm 2: mimari çizimler de (plan kimliğine göre) yedeğe girer; her projenin özeti bütünlük denetimi için
    var mim = {}; l.forEach(function (p) { ((p.tplan || {}).planlar || []).forEach(function (pl) { if (S.mimari[pl.id]) mim[pl.id] = S.mimari[pl.id]; }); });
    var govde = { format: 'bey-proje-yedek', surum: 3, tarih: Date.now(), muellif: S.M, projeler: l, mimari: mim, ozet: l.map(function (p) { return ozetAl(JSON.stringify(p)); }), og: og, ogOzet: ogOz, tesis: ts, tesisOzet: tsOz, is: isy || undefined, komp: kmy || undefined, paratoner: pry || undefined, ogFiyat: ogFiyat().L.length ? ogFiyat() : undefined };
    dosyaKaydet('BeyProje_Yedek_' + t.getFullYear() + '-' + iki(t.getMonth() + 1) + '-' + iki(t.getDate()) + '.json', JSON.stringify(govde));
    try { localStorage.setItem('bey-yedek-zaman', String(Date.now())); } catch (e) { }
    yedekUyari(); toast(l.length + ' proje' + (ogs.length ? ', ' + ogs.length + ' Orta Gerilim kaydı' : '') + (tss.length ? ', ' + tss.length + ' Tesis Tek Hat kaydı' : '') + (isy ? ', İş Takibi' : '') + (kmy ? ', Kompanzasyon' : '') + (pry ? ', Paratoner' : '') + ' tek dosyada yedeklendi');
  }
  function topluYedekYukle(j) {
    var once = S.P, n = 0, bozuk = 0;
    // yedek dosyasındaki mimari çizimler: o kimlikte çizim yoksa eklenir (var olanın üzerine yazılmaz)
    Object.keys(j.mimari || {}).forEach(function (pid) { if (!S.mimari[pid]) tpMimariKaydet(pid, j.mimari[pid]); });
    (j.projeler || []).forEach(function (p, ix) {
      if (j.ozet && j.ozet[ix] && ozetAl(JSON.stringify(p)) !== j.ozet[ix]) { bozuk++; return; }
      if (!p || (!p.aboneler && !p.agb)) return;
      var var0 = p.id && S.projeler[p.id];
      if (var0 && var0.veri === JSON.stringify(p)) return;
      if (!p.id || var0) { p.id = yeniId(); if (var0) p.ad = (p.ad || 'Proje') + ' (yedekten)'; }
      delete p.ornek; S.P = p; kaydet(); n++;
    });
    S.P = once;
    if (j.muellif && !S.M.muellifAd && j.muellif.muellifAd) { S.M = j.muellif; muellifKaydetPlanla(); }
    var o = ogYedekten(j.og, j.ogOzet), o2 = tsYedekten(j.tesis, j.tesisOzet), o3 = isYedekten(j.is), o4 = kmYedekten(j.komp), o5 = prtYedekten(j.paratoner); bozuk += o.bozuk + o2.bozuk + o3.bozuk + o4.bozuk + o5.bozuk; if (j.ogFiyat && Array.isArray(j.ogFiyat.L)) { var fE = ogFiyat(); ogFiyatYaz({ ad: fE.ad || j.ogFiyat.ad || '', z: fE.z || j.ogFiyat.z || 0, L: window.TuelsanOGKesif.birlestir(j.ogFiyat.L, fE.L) }); if ($('#ogForm')) ogCiz(); }
    projeListesi(); render(); toast((n || o.n || o2.n || o3.n || o4.n || o5.n ? [n ? n + ' proje' : '', o.n ? o.n + ' Orta Gerilim kaydı' : '', o2.n ? o2.n + ' Tesis Tek Hat kaydı' : '', o3.n ? o3.n + ' İş Takibi kaydı' : '', o4.n ? o4.n + ' Kompanzasyon kaydı' : '', o5.n ? o5.n + ' Paratoner projesi' : ''].filter(Boolean).join(' ve ') + ' yedekten yüklendi' : 'Yedekteki kayıtlar zaten var') + (bozuk ? ' · ' + bozuk + ' kayıt yedek dosyasında bozuk, atlandı' : ''));
  }
  function yedekUyari() {
    var c = $('#yedekUyari'); if (!c) return;
    var simdi = Date.now(), son = 0, ilk = 0, GUN = 86400000;
    try { son = +localStorage.getItem('bey-yedek-zaman') || 0; ilk = +localStorage.getItem('bey-ilk') || 0; if (!ilk) { ilk = simdi; localStorage.setItem('bey-ilk', String(ilk)); } } catch (e) { }
    var enYeni = 0, say = 0; Object.keys(S.projeler || {}).forEach(function (id) { var k = S.projeler[id]; if (k && k.veri) { say++; enYeni = Math.max(enYeni, k.guncelleme || 0); } });
    [ogYedekZaman(), tsYedekZaman(), isYedekZaman(), kmYedekZaman()].forEach(function (oz) { if (oz) { say++; enYeni = Math.max(enYeni, oz); } });
    var goster = say > 0 && enYeni > son && (son ? simdi - son > 7 * GUN : simdi - ilk > 3 * GUN);
    c.hidden = !goster;
    if (goster) c.title = son ? 'Son yedek ' + Math.round((simdi - son) / GUN) + ' gün önce alındı; o günden beri değişiklik var. Tıklayın: AG, Orta Gerilim, Tesis Tek Hat, İş Takibi ve araç kayıtları, tümü tek dosyaya iner.' : 'Henüz yedek alınmadı. Tıklayın: tüm projeler tek dosyaya iner.';
  }
  // ------------------------------------------------------------ geri al (tüm uygulama)
  var GERI = { yigin: [], ileri: [], son: null, id: null, t: 0, atla: false, tek: false };
  function geriSifirla() { GERI.yigin = []; GERI.ileri = []; GERI.son = S.P ? JSON.stringify(S.P) : null; GERI.id = S.P && S.P.id; GERI.t = 0; geriDugme(); }
  function geriIzle() {   // her değişiklikte çağrılır; art arda yazılan harfler tek adımda toplanır
    if (!S.P || GERI.atla || geriSurukle()) return;
    var simdi = JSON.stringify(S.P);
    if (GERI.id !== S.P.id) { GERI.yigin = []; GERI.ileri = []; GERI.son = simdi; GERI.id = S.P.id; geriDugme(); return; }
    if (simdi === GERI.son) return;
    var z = Date.now();
    if (GERI.son && (z - GERI.t > 1500 || !GERI.yigin.length)) { GERI.yigin.push(GERI.son); if (GERI.yigin.length > 40) GERI.yigin.shift(); }
    GERI.ileri = [];   // yeni değişiklik yineleme geçmişini siler
    GERI.t = z; GERI.son = simdi; geriDugme();
  }
  function geriSurukle() { return S.sekme === 'tplan' && !!(TPV.surukle && TPV.surukle.oynadi || CAD.surukle && CAD.surukle.oynadi); }   // sürükleme bitmeden ara konum adım sayılmaz
  // çizim komutları (koy, taşı, sil …): her komut kendi adımıdır, bir öncekiyle birleşmez. Aynı komut içindeki ikinci çağrı yeni adım açmaz
  function geriAdim() {
    geriIzle(); if (GERI.tek || GERI.atla || geriSurukle()) return;
    GERI.t = 0; GERI.tek = true; setTimeout(function () { GERI.tek = false; }, 0);
  }
  function geriAlGenel() {
    if (nokGeri()) return;   // v259: hat çizilirken yalnız son nokta gider
    if (!GERI.yigin.length || !S.P) { toast('Geri alınacak işlem yok'); return; }
    var onceki = GERI.yigin.pop(), simdi = JSON.stringify(S.P);
    try { var q = JSON.parse(onceki); q.id = S.P.id; S.P = q; } catch (e) { return; }
    GERI.ileri.push(simdi); if (GERI.ileri.length > 40) GERI.ileri.shift();
    geriUygula('Geri alındı');
  }
  function yineleGenel() {
    if (nokIleri()) return;
    if (!GERI.ileri.length || !S.P) { toast('Yinelenecek işlem yok'); return; }
    var sonraki = GERI.ileri.pop();
    GERI.yigin.push(JSON.stringify(S.P));
    try { var q = JSON.parse(sonraki); q.id = S.P.id; S.P = q; } catch (e) { return; }
    geriUygula('Yinelendi');
  }
  function geriUygula(msj) {
    GERI.son = JSON.stringify(S.P); GERI.t = 0; AGB.aktif = null; AGB.secim = []; TPV.sec = null; TPV.secler = []; CAD.sec = []; CAD.otoSec = null; CAD.tut = null; CAD.silOnay = null;
    var pg = S.sekme === 'tplan' && tpPlan(), kay = window.scrollY; if (pg && TPV.s) TPV.gor = { plan: pg.id, s: TPV.s, ox: TPV.ox, oy: TPV.oy };   // çizimin yakınlığı ve yeri korunur
    if (S.abSec >= (S.P.aboneler || []).length) S.abSec = Math.max(0, (S.P.aboneler || []).length - 1);
    GERI.atla = true; hesapla(); render(); kaydetPlanla(); GERI.atla = false; GERI.son = JSON.stringify(S.P);   // hesabın eklediği kayıt yeni adım sayılmaz (Yinele silinmesin)
    if (pg && window.scrollY !== kay) window.scrollTo(0, kay); geriDugme(); toast(msj);
  }
  function geriDugme() { var b = $('#geriAl'); if (b) b.disabled = !GERI.yigin.length && !nokVar(); var y = $('#yinele'); if (y) y.disabled = !GERI.ileri.length && !(CAD.nokIleri || []).length; }
  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey)) return;
    var yin = e.key === 'y' || e.key === 'Y' || (e.shiftKey && (e.key === 'z' || e.key === 'Z')), geri = !e.shiftKey && (e.key === 'z' || e.key === 'Z');
    if (!yin && !geri) return;
    if (/INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return;   // kutu içindeyken tarayıcının kendi geri alması
    if (S.sekme === 'agb') return;   // çizimde kendi geri alması var
    e.preventDefault(); if (yin) yineleGenel(); else geriAlGenel();
  });
  // ------------------------------------------------------------ kontrol maddesinden ilgili alana git
  var K_HEDEF = [[/^Proje adı/, 'proje', 'f-ad'], [/^Ana besleme kesiti/, 'proje', 'f-ayar-anaKesit'], [/^Ana kompakt/, 'proje', 'f-ayar-anaSigortaA'], [/^Kapak başlığı/, 'proje', 'f-bilgi-baslik'],
    [/^Yıldırımdan/, 'hesap', 'f-yildirim-L'], [/^Aydınlatma hesabı/, 'hesap', 'aydPanel'], [/^Daha küçük yüklü linye/, 'aboneler', ''], [/^İşyeri eş zamanlılığı/, 'proje', 'f-ayar-binaCinsi'], [/^Sayaç panosu derinliği/, 'sema', 'f-ayar-panoDerinlik'], [/^Mevcut abone kural/, 'aboneler', 'mevcutPanel']];
  var K_GRUP = { 'KISA DEVRE': ['proje', 'f-ayar-ik3'], 'TOPRAKLAMA': ['proje', 'f-ayar-temelL'], 'KABLO': ['aboneler', ''], 'LİNYE': ['aboneler', ''], 'SAYAÇ': ['aboneler', ''], 'FAZ': ['aboneler', ''], 'GİRDİ': ['aboneler', ''], 'PROJE': ['aboneler', ''], 'BİLGİ': ['aboneler', ''] };
  var ADIM_HEDEF = { 'Proje bilgileri': 'f-ad', 'Müellif bilgileri': 'f-M-muellifAd', 'Topraklama ölçüleri': 'f-ayar-temelL' };
  function alanaGit(sekme, id) {
    S.sekme = sekme; render(); window.scrollTo(0, 0);
    if (!id) return;
    setTimeout(function () {
      var el = document.getElementById(id); if (!el) return;
      for (var d = el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
      el.scrollIntoView({ block: 'center' });
      var kutu = el.closest('.field') || el; kutu.classList.add('isaret'); setTimeout(function () { kutu.classList.remove('isaret'); }, 3200);
      if (el.focus && /INPUT|SELECT|TEXTAREA/.test(el.tagName)) el.focus({ preventScroll: true });
    }, 60);
  }
  // abonedeki düzeltilecek alan: maddenin adına göre; (abone sırası, hesap sonucu) → alan kimliği
  function hatBul(i, f) { var r = S.R && S.R.aboneler[i], h = r ? r.hatlar : [], n = ((S.P.aboneler[i] || {}).hatlar || []).length; for (var j = 0; j < Math.min(n, h.length); j++) if (f(h[j], j)) return j; return -1; }
  var K_ABONE = [
    [/^Seçicilik/, function (i) { return 'f-aboneler-' + i + '-sigorta'; }],
    [/^Kümülatif|^Kolon kesiti seçilemeyen|^Elle girilen kesit|^Kolon sonu kısa devre/, function (i) { return 'f-aboneler-' + i + '-kesit'; }],
    [/^Direkt sayaç/, function (i) { return 'f-aboneler-' + i + '-sayacTipi'; }],
    [/^Gücü sıfır/, function (i) { var j = hatBul(i, function (h) { return !(h.guc > 0); }); return 'h' + Math.max(j, 0) + 'guc'; }],
    [/^Trifaze daire faz/, function (i) { return 'h0faz'; }],
    [/^Hat sigortası aşımı|^Elektrikli araç/, function (i) {
      var A = S.R.ayar, j = hatBul(i, function (h) { if (!(h.guc > 0 && h.sigorta > 0) || h.altPano) return false; var rst = h.fazGirilen === 'RST'; return (rst ? h.guc / (Math.sqrt(3) * A.U3 * A.cos) : h.guc / (A.U1 * A.cos)) > h.sigorta; });
      return 'h' + Math.max(j, 0) + 'sig'; }],
    [/^Linye sonu kısa devre/, function (i) { return 'h' + Math.max(hatBul(i, function (h) { return h.ksYetersiz; }), 0) + 'mes'; }],
    [/^Daha küçük yüklü linye/, function (i) { var le = S.R.icmal[i] && S.R.icmal[i].linyeEn; return 'h' + Math.max(hatBul(i, function (h, j) { return le && (((S.P.aboneler[i].hatlar || [])[j] || {}).aciklama === le.ad); }), 0) + 'mes'; }]
  ];
  function kontrolGit(k) {
    var h = null; K_HEDEF.forEach(function (x) { if (!h && x[0].test(k.ad)) h = [x[1], x[2]]; });
    var kab = null; K_ABONE.forEach(function (x) { if (!kab && x[0].test(k.ad)) kab = x[1]; });
    if (!h && kab) h = ['aboneler', ''];
    if (!h) h = K_GRUP[k.grup] || ['proje', ''];
    if (h[0] === 'aboneler') {   // maddede adı geçen aboneyi seç
      var metin = (k.deger || '') + ' ' + (k.aciklama || ''), abs = S.P.aboneler || [], en = -1, uz = 0;
      abs.forEach(function (a, i) { if (a.ad && metin.indexOf(a.ad) >= 0 && a.ad.length > uz) { en = i; uz = a.ad.length; } });
      if (en >= 0) S.abSec = en;
      if (kab && S.R) { try { h = ['aboneler', kab(S.abSec)]; } catch (e) { } }
    }
    alanaGit(h[0], h[1]);
  }
  // ------------------------------------------------------------ çıktı öncesi son kontrol
  var CIKTI_ACT = ['onayPdf', 'kapakPdf', 'paftaDxf', 'paftaPdf', 'paket', 'pdf', 'semaDxf', 'semaPdf', 'xlsx', 'evrakHepsi', 'agbPdf', 'agbDxf'];
  function ciktiSorunlari() {
    var l = [];
    if (!agbMi() && S.R) S.R.kontrol.forEach(function (k) { if (k.seviye === 'KRİTİK') l.push(['Kritik', k.ad + (k.deger ? ': ' + k.deger : '')]); });
    if (!agbMi() && !sntMi()) ((S.P.tplan && S.P.tplan.planlar) || []).forEach(function (p) { var n = linSay(p); if (n) l.push(['Eksik', 'Tesisat planı "' + p.ad + '": ' + n + ' linyesiz sembol']); });   // v233
    // gece 2026-12-29: şantiye ve AG hattında hesap uygun değilse nedeniyle birlikte yazılır (Kontrol sekmesi olmadığı için hiç söylenmiyordu)
    if (agbMi() && S.R) { var hs = sntMi() ? S.R.snt : S.R.agb, yz = function (v) { return '%' + (+v).toFixed(2).replace('.', ','); }, Lk = []; if (hs) { if (hs.Iz != null && !hs.IOk) Lk.push('Akım kontrolü uygun değil: ' + (+hs.I).toFixed(1).replace('.', ',') + ' A > ' + hs.Iz + ' A'); if (sntMi()) { if (hs.du1 != null && !hs.du1Ok) Lk.push('Besleme hattı gerilim düşümü sınırı aşıyor: ' + yz(hs.du1)); if (hs.du1 != null && !hs.duTopOk) Lk.push('Toplam gerilim düşümü sınırı aşıyor: ' + yz(hs.duTop)); } else { if (hs.du != null && !hs.duOk) Lk.push('Gerilim düşümü sınırı aşıyor: ' + yz(hs.du)); } (hs.uyari || []).forEach(function (u) { if (/büyük|küçük|aş/.test(u)) Lk.push(u); }); Lk.filter(function (u, i) { return Lk.indexOf(u) === i; }).forEach(function (u) { l.push(['Kritik', u]); }); } }
    hazirlikAdimlari().forEach(function (a) { if (!a.ok && a.sekme !== 'kontrol' && !/uygun/i.test(a.ad)) l.push(['Eksik', a.ad]); });
    return l;
  }
  function ciktiOnayla(act) {
    var l = ciktiSorunlari(), imza = (S.P && S.P.id) + '|' + l.map(function (x) { return x[1]; }).join('|');
    if (!l.length || S.ciktiImza === imza) return true;
    S.ciktiBekleyen = { act: act, imza: imza };
    pencere('<h3>İndirmeden önce</h3><p class="note">Bu projede ' + l.length + ' madde açık görünüyor. Dosya yine de oluşturulabilir.</p><ul class="sorun-liste">' +
      l.slice(0, 6).map(function (x) { return '<li><span class="chip ' + (x[0] === 'Kritik' ? 'bad' : 'warn') + '">' + x[0] + '</span> ' + esc(x[1]) + '</li>'; }).join('') + (l.length > 6 ? '<li class="note">+' + (l.length - 6) + ' madde daha</li>' : '') + '</ul>' +
      '<div class="pencere-alt"><button type="button" class="btn" data-act="pencereKapat">Vazgeç</button><button type="button" class="btn" data-act="ciktiKontrol">' + (agbMi() ? 'Eksikleri gör' : 'Kontrole git') + '</button><button type="button" class="btn pri" data-act="ciktiYine" autofocus>Yine de indir</button></div>');
    return false;
  }
  // ------------------------------------------------------------ karanlık / aydınlık görünüm
  var AY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var GUNES = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  function temaSimdi() { var t = document.documentElement.getAttribute('data-theme'); if (t === 'dark' || t === 'light') return t; return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
  function temaUygula(t) {
    if (t === 'dark' || t === 'light') document.documentElement.setAttribute('data-theme', t);
    var b = $('#temaDugme'), k = temaSimdi() === 'dark';
    if (b) { b.innerHTML = k ? GUNES : AY; b.title = k ? 'Aydınlık görünüme geç' : 'Karanlık görünüme geç'; b.setAttribute('aria-pressed', k); }
  }
  (function () { var t = null; try { t = localStorage.getItem('bey-tema'); } catch (e) { } temaUygula(t); })();
  // kapatılan bilgi notları bu tarayıcıda hatırlanır
  function notKapali(k) { try { return (localStorage.getItem('bey-not-kapali') || '').split(',').indexOf(k) >= 0; } catch (e) { return false; } }
  function notKapat(k) { try { var l = (localStorage.getItem('bey-not-kapali') || '').split(',').filter(Boolean); if (l.indexOf(k) < 0) l.push(k); localStorage.setItem('bey-not-kapali', l.join(',')); } catch (e) { } }
  // sabit çıktı çubuğu: her sayfadan tek tıkla PDF / DXF / Excel
  function ciktiCubuk() {
    Array.prototype.forEach.call(document.querySelectorAll('#main .fields input:not([placeholder])'), function (el) { el.setAttribute('placeholder', ' '); });
    var c = $('#ciktiCubuk'); if (!c) return;
    var gizle = !S.P || S.sekme === 'cikti' || S.sekme === 'kutuphane' || S.sekme === 'rehber';
    c.hidden = gizle; if (gizle) return;
    var dg = sntMi() ? [['agbPdf', 'PDF', 'Şantiye projesi (PDF)'], ['agbDxf', 'DXF', 'Şantiye projesi (DXF)']] : agbMi() ? [['agbPdf', 'PDF', 'AG bağlantı projesi (PDF)'], ['agbDxf', 'DXF', 'AG bağlantı projesi (DXF)']]
      : [['onayPdf', 'PDF', 'Onay dosyası (PDF)'], ['paftaDxf', 'DXF', 'Elektrik paftası (DXF)'], ['xlsx', 'Excel', 'Excel tabloları'], ['paket', 'Paket', 'Proje paketi (.zip): tüm dosyalar']];
    var h = '<button type="button" class="cc-lab" data-act="ccAc">İndir</button>' + dg.map(function (x) { return '<button type="button" class="cc-btn" data-act="' + x[0] + '" title="' + x[2] + '">' + x[1] + '</button>'; }).join('');
    if (c.innerHTML !== h) c.innerHTML = h;
  }
  // ------------------------------------------------------------ render ve olaylar
  var BOS_SVG = '<svg class="bos-svg" viewBox="0 0 120 72" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 36h22"/><rect x="30" y="28" width="16" height="16" rx="2"/><path d="M33 41l10-10"/><path d="M46 36h14"/><circle cx="68" cy="36" r="8"/><path d="M64 36h8M68 32v8" opacity=".5"/><path d="M76 36h10M86 16v40M86 16h14M86 36h14M86 56h14"/><rect x="100" y="12" width="12" height="8" rx="1.5"/><rect x="100" y="32" width="12" height="8" rx="1.5"/><rect x="100" y="52" width="12" height="8" rx="1.5"/></svg>';
  function render() {
    if (!S.P) return;
    if (S.sekme !== 'tplan') document.body.classList.remove('tp-tam', 'tp-altacik');
    document.querySelectorAll('#tabs button').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === S.sekme)); });
    var agb = agbMi(); document.body.dataset.agb = agb ? '1' : '';
    Array.prototype.forEach.call(document.querySelectorAll('#tabs [data-tab=agb] span'), function (sp) { if (!sp.children.length && /^(AG bağlantı|Şantiye)$/.test(sp.textContent.trim())) sp.textContent = sntMi() ? 'Şantiye' : 'AG bağlantı'; });
    if (agb && AGB_GIZLI.indexOf(S.sekme) >= 0) { S.sekme = 'agb'; document.querySelectorAll('#tabs button[data-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === 'agb')); }); }
    var BOS_BAS = { icmal: 'İcmal tablosu', hesap: 'Hesaplar', sema: 'Kolon şeması', zayif: 'Zayıf akım kolon şeması', pafta: 'Pafta' };
    if (!agb && BOS_BAS[S.sekme] && S.R && !S.R.icmal.length && !(S.R.toplamKurulu > 0)) {   // boş proje: hesaplanmış varsayılan gösterme
      main.innerHTML = '<h2>' + BOS_BAS[S.sekme] + '</h2><p class="lead">Bu sayfa abone ve yükler girilince oluşur.</p>' +
        '<section class="panel bos-durum">' + BOS_SVG + '<p><b>Henüz abone yok.</b></p><p class="note">Sigorta, kesit, gerilim düşümü ve çizimler yükleme tablosundan hesaplanır; yük girilmeden burada bir değer gösterilmez.</p>' +
        '<button type="button" class="btn pri" data-act="sekmeGit" data-s="aboneler">Abone ekle</button></section>';
      menuIlerleme(); ciktiCubuk(); yedekUyari(); geriDugme(); return;
    }
    (({ agb: renderAgb, kutuphane: renderKutuphane, proje: renderProje, aboneler: renderAboneler, icmal: renderIcmal, hesap: renderHesap, sema: renderSema, zayif: renderZayif, tplan: renderTplan, ges: renderGes, pafta: renderPafta, kontrol: renderKontrol, takip: renderTakip, cikti: renderCikti, rehber: renderRehber })[S.sekme] || renderProje)();
    leadKisalt(); menuIlerleme(); ciktiCubuk(); yedekUyari(); geriDugme(); sadeUygula(); tamUygula();
  }
  // v161: sadelik. Basit / Uzman görünüm (bu cihazda hatırlanır), kullanılmayan bölümler kenar menüsünde gizli, uzun açıklamalar iki satır.
  function gorunum() { try { return localStorage.getItem('bey-gorunum') || 'basit'; } catch (e) { return 'basit'; } }
  function modulKullaniliyor(m) {
    var P = S.P || {}, mo = P.moduller || {}; if (mo[m] === true) return true; if (mo[m] === false) return false;
    if (m === 'ges') return typeof gesAktif === 'function' && gesAktif();
    if (m === 'agb') return !!(P.agb && Object.keys(P.agb).length);
    if (m === 'zayif') { if (S.R && S.R.planZayif) return true; var Z = P.zayif || {}; return Object.keys(Z).some(function (k) { var v = Z[k]; return v && (typeof v !== 'object' || Object.keys(v).length) && !/Kablo$/.test(k); }); }
    return true;
  }
  function sadeUygula() {
    var b = document.body, g = gorunum(); b.classList.toggle('gorunum-basit', g === 'basit');
    var gd = document.getElementById('gorunumDugme'); if (gd) { gd.textContent = g === 'basit' ? 'Basit' : 'Uzman'; gd.setAttribute('aria-pressed', String(g !== 'basit')); }
    ['zayif', 'ges', 'agb'].forEach(function (m) { b.dataset['m' + m] = modulKullaniliyor(m) || S.sekme === m ? '1' : ''; });
    main.querySelectorAll('p.note, small').forEach(function (el) { if (el.classList.contains('kisa-not') || el.closest('.tp-menu, table, .kl, #tpTemizOzet')) return; if ((el.textContent || '').length > 220) { el.classList.add('kisa-not'); el.title = 'Tamamını görmek için tıklayın'; } });
  }
  // v164: açılır menüler (details.acilir) dışarı tıklayınca, Esc ile ya da içindeki bir düğmeye basınca kapanır
  document.addEventListener('click', function (e) {
    var ic = e.target.closest && e.target.closest('details.acilir');
    document.querySelectorAll('details.acilir[open]').forEach(function (d) { if (d !== ic) d.open = false; });
    if (ic && e.target.closest('.acilir-ic button')) ic.open = false;
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.querySelectorAll('details.acilir[open]').forEach(function (d) { d.open = false; }); });
  main.addEventListener('click', function (e) { var n = e.target.closest && e.target.closest('.kisa-not'); if (n && !e.target.closest('a, button, input, select')) n.classList.toggle('acik'); });
  // sayfa başı açıklaması tek satır; uzun metin "?" düğmesiyle açılır
  var KISA_LEAD = {
    proje: 'Proje, besleme ve başvuru bilgileri. Hesaplar her değişiklikte yenilenir.',
    icmal: 'SEDAŞ icmal düzeni; kesit, sigorta ve sayaç Excel kurallarıyla seçilir.',
    hesap: 'Gerilim düşümü, akım, kompanzasyon, topraklama, seçicilik, yıldırımdan korunma ve aydınlatma hesapları.',
    sema: 'Enerji girişinden daire panolarına kolon şeması ve sayaç panosu.',
    tplan: 'Mimari DXF üzerine priz, aydınlatma, anahtar ve cihaz yerleştirme: linyeler, uzunluklar, yükleme tablosu ve tesisat planı paftası.',
    ges: 'Lisanssız çatı GES: string / inverter uyumu, kablo ve koruma seçimi, tek hat şeması ve pafta.',
    zayif: 'BTK bina içi elektronik haberleşme şartnamesine göre zayıf akım kolon şeması ve paftası.',
    pafta: 'Tüm çizim ve tabloların tek antetli paftası.',
    kontrol: 'Gönderim öncesi kontrol listesi.',
    takip: 'SEDAŞ başvuru, ret ve onay kayıtları.',
    kutuphane: 'Tüm projeleriniz; arayın, açın ya da benzerinden yeni proje başlatın.',
    agb: 'SEDAŞ AG bağlantı hattı tesis projesi: tek sayfa A4.'
  };
  function leadKisalt() {
    var ld = main.querySelector(':scope > h2:first-of-type + p.lead'); if (!ld) return;
    var kisa = S.sekme === 'agb' && sntMi() ? 'Şantiye elektrik projesi: vaziyet, pano, hesaplar ve kolon şemasıyla tek pafta.' : KISA_LEAD[S.sekme], uzun = ld.innerHTML;
    if (!kisa || ld.textContent.trim().length <= kisa.length + 10) return;
    ld.innerHTML = esc(kisa) + '<button type="button" class="lead-ac" aria-expanded="false" aria-label="Ayrıntılı açıklama" title="Ayrıntı">?</button>';
    var ek = document.createElement('p'); ek.className = 'lead-ek'; ek.hidden = true; ek.innerHTML = uzun; ld.after(ek);
    ld.querySelector('.lead-ac').addEventListener('click', function () { ek.hidden = !ek.hidden; this.setAttribute('aria-expanded', String(!ek.hidden)); });
  }
  // kenar menüsü: proje hazırlık adımları
  function hazirlikAdimlari() {
    var P = S.P, R = S.R, M = S.M || {}, d = function (v) { return String(v == null ? '' : v).trim() !== ''; };
    if (sntMi()) {
      var A2 = P.agb || {}, T2 = (R && R.snt) || {}, Z2 = A2.vaz || {}, Sn2 = P.snt || {};
      return [
        { ad: 'Proje bilgileri', sekme: 'agb', ok: d(P.musteri) && d(P.il) && d(P.ilce) && d(P.mahalle) && d(P.ada) && d(P.parsel) },
        { ad: 'Besleme hattı', sekme: 'agb', ok: d(A2.baglantiNoktasi) && T2.L > 0 && !!T2.S },
        { ad: 'Yükleme tablosu', sekme: 'agb', ok: T2.kurulu > 0 },
        { ad: 'Vaziyet planı', sekme: 'agb', ok: !!(Z2.parsel && Z2.parsel.length > 2 && Z2.direk && Z2.kofre) },
        { ad: 'Hesaplar uygun', sekme: 'agb', ok: !!T2.uygun },
        { ad: 'Müellif bilgileri', sekme: 'agb', ok: d(M.muellifAd) && d(M.odaSicil) }
      ];
    }
    if (agbMi()) {
      var A = P.agb || {}, G = (R && R.agb) || {}, Z = A.vaz || {};
      return [
        { ad: 'Proje bilgileri', sekme: 'agb', ok: d(P.musteri) && d(P.ada) && d(P.parsel) },
        { ad: 'Başvuru numaraları', sekme: 'agb', ok: d(A.kofre) && d(A.icProjeNo) && d(A.enerjiNo) && d(A.baglantiNoktasi) },
        { ad: 'Hat bilgileri', sekme: 'agb', ok: G.talep > 0 && G.kurulu > 0 && !!G.S && G.L > 0 && !!G.sigorta },
        { ad: 'Vaziyet planı', sekme: 'agb', ok: !!((Z.parsel && Z.parsel.length > 2 || (Z.acik || []).some(function (a) { return a.k !== 'bina'; })) && Z.direk && Z.kofre) },
        { ad: 'Hesaplar uygun', sekme: 'agb', ok: !!(G.duOk && G.IOk) },
        { ad: 'Müellif bilgileri', sekme: 'agb', ok: d(M.muellifAd) && d(M.odaSicil) }
      ];
    }
    return [
      { ad: 'Proje bilgileri', sekme: 'proje', ok: d(P.ad) && d(P.musteri) && d(P.il) && d(P.ilce) && d(P.ada) && d(P.parsel) },
      { ad: 'Müellif bilgileri', sekme: 'proje', ok: d(M.muellifAd) && (d(M.odaSicil) || d(M.smm)) },
      { ad: 'Abone yükleri', sekme: 'aboneler', ok: !!(R && R.icmal.length && R.toplamKurulu > 0) },
      { ad: 'Topraklama ölçüleri', sekme: 'proje', ok: !!(R && R.toprak && R.toprak.girildi) },
      { ad: 'Kritik hata yok', sekme: 'kontrol', ok: !!(R && !R.kontrol.some(function (k) { return k.seviye === 'KRİTİK'; })) }
    ];
  }
  function menuIlerleme() {
    var nav = $('#tabs'); if (!nav || !S.P) return;
    var ad = hazirlikAdimlari(), n = ad.filter(function (a) { return a.ok; }).length, eksik = ad.filter(function (a) { return !a.ok; });
    var kut = $('#hazir');
    if (!kut) { kut = document.createElement('button'); kut.type = 'button'; kut.id = 'hazir'; kut.className = 'hazir'; kut.dataset.act = agbMi() ? '' : 'kontrolGit'; nav.insertBefore(kut, nav.firstChild); }
    kut.dataset.act = agbMi() ? 'sekmeGit' : 'kontrolGit'; if (agbMi()) kut.dataset.s = 'agb';
    kut.innerHTML = '<span class="hazir-ust"><span>' + (eksik.length ? 'Proje hazırlığı' : 'Başvuruya hazır') + '</span><b>' + n + '/' + ad.length + '</b></span><span class="hazir-bar" style="display:block"><i style="width:' + (100 * n / ad.length) + '%"></i></span>';
    kut.title = ad.map(function (a) { return (a.ok ? '✓ ' : '• ') + a.ad; }).join('\n') + '\n(ayrıntı için tıklayın)';
    nav.querySelectorAll('button[data-tab] .chip').forEach(function (c) { c.hidden = /^(0|–|-|)$/.test(c.textContent.trim()); });
    var durumS = {};
    ad.forEach(function (a) { if (a.sekme === 'kontrol') return; durumS[a.sekme] = (durumS[a.sekme] !== false) && a.ok; });
    if (!agbMi()) delete durumS.agb;
    nav.querySelectorAll('button[data-tab]').forEach(function (b) {
      var sv = b.querySelector(':scope > svg, :scope > .ik-kap'); if (!sv) return;
      var kap = sv.classList && sv.classList.contains('ik-kap') ? sv : null;
      if (!kap) { kap = document.createElement('span'); kap.className = 'ik-kap'; sv.replaceWith(kap); kap.appendChild(sv); }
      var nok = kap.querySelector('.adim');
      if (!(b.dataset.tab in durumS)) { if (nok) nok.remove(); return; }
      if (!nok) { nok = document.createElement('i'); kap.appendChild(nok); }
      nok.className = 'adim ' + (durumS[b.dataset.tab] ? 'tamam' : 'eksik');
      nok.title = durumS[b.dataset.tab] ? 'tamamlandı' : 'eksik bilgi var';
    });
  }
  function degisti() {
    hesapla();
    if (S.sekme === 'proje') hesapYenileProje();
    else if (S.sekme === 'aboneler') {
      if (/^aboneler\.\d+\.katTanim$/.test(S.sonYol || '')) { render(); return; }
      if (S.katDegisti || /^katlar\./.test(S.sonYol || '')) { abListe(); var kp = $('#katPanel'); if (kp && !kp.contains(document.activeElement)) kp.outerHTML = katPanelHtml(); else if (kp) katPanelSayilar(); }
      hesapYenileAbone(); mevcutYenile();
    }
    else if (S.sekme === 'icmal' && /^ayar\.gBaz/.test(S.sonYol || '')) render();
    else if (S.sekme === 'agb') { if (S.sonYol === 'tur' || /^snt\.linyeler\.\d+\.faz$/.test(S.sonYol || '')) { render(); } else { agbSonucYaz(); agbOnizle(); if (/^agb\.(baglantiNoktasi|sigorta|ykr|ykrMa)|^ada$|^parsel$/.test(S.sonYol || '')) agbTuvalCiz(); } }
    else if (S.sekme === 'tplan') {
      // plan adı yazılırken (v132): her tuşta tüm sekmeyi yeniden kurmak yerine yalnız plan düğmesinin yazısı ve yan panel (büyük planda 250 → ~30 ms)
      var pAd = /^tplan\.planlar\.(\d+)\.ad$/.exec(S.sonYol || '');
      if (pAd && tpPlanAdYenile(+pAd[1])) tpYan();
      // v138: stil araç çubuğunu değiştirir. v149: önceki sürümde yorumun içinde kalan "else { tpCiz(); tpYan(); }" geri geldi (H, pay vb. değişince çizim yenilenmiyordu)
      else if (/\.numara$/.test(S.sonYol || '')) { var plN = tpPlan(); if (plN && plN.numara === 'sag' && tpMimari(plN)) { var dN = tpNumaraSag(plN); hesapla(); toast(dN ? 'Linyeler panonun sağından numaralandı' + (plN.linyeHat ? '; yükleme tablosuna yeniden aktarın' : '') : 'Numaralar zaten bu sırada'); } render(); }
      else if (/\.(hedef|ad|stil)$/.test(S.sonYol || '')) render();
      else { tpCiz(); tpYan(); var pr0 = $('#tpProfil summary .note'), plp = tpPlan(); if (pr0 && plp) pr0.textContent = tpProfilDolu(plp.profil) ? 'bu planda değiştirilmiş' : 'varsayılan'; }
    }
    else if (S.sekme === 'pafta' && /^pafta\./.test(S.sonYol || '')) render();   // v151: kâğıt / yön
    else if (S.sekme === 'ges') { if (S.sonYol === 'ges.aktif') render(); else gesYenile(); }
    else if (S.sekme === 'zayif') { if (/^zayif\.(diafon|kamera|diafonTip)$|\.dahil$/.test(S.sonYol || '')) render(); else zayifYenile(); }
    else if (S.sekme === 'hesap') { var js0 = $('#jenSonuc'); if (js0) js0.innerHTML = jenUpsSonuc(); aydYenile(); ykYenile(); if (/^yildirim\./.test(S.sonYol || '')) hesapCizimYenile(); }
    else if (S.sekme === 'sema' && /^ortakTes/.test(S.sonYol || '')) ortakYenile();
    else if (S.sekme === 'sema' && /^ayar\.pano/.test(S.sonYol || '')) { if (document.activeElement && document.activeElement.id === 'f-ayar-panoDerinlik') { var cz = $('#panoCizim'); if (cz) cz.innerHTML = zoomHtml(window.TuelsanSema.svg(window.TuelsanSema.panoCiz(S.P, S.R))); } else panoYenile(); }
    menuIlerleme();
    kaydetPlanla();
  }
  main.addEventListener('toggle', function (e) { if (e.target && e.target.id === 'malzemePanel') S.malzAcik = e.target.open; if (e.target && e.target.id === 'ortakPanel') S.ortakAcik = e.target.open; if (e.target && e.target.id === 'fiyatPanel') S.fiyatAcik = e.target.open; if (e.target && e.target.id === 'tpProfil') S.tpProfilAcik = e.target.open; if (e.target && e.target.id === 'tpAyar') S.tpAyarAcik = e.target.open; }, true);   // v146: malzeme listesi açık kalır
  main.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'kuAra') { S.ku.ara = t.value; kuListe(); return; }
    if (t.dataset && t.dataset.ku) { S.ku[t.dataset.ku] = t.value; kuListe(); return; }
    if (t.dataset && t.dataset.fiyat != null) { malzemeFiyatGir(t.dataset.fiyat, t.value); return; }
    if (t.dataset && t.dataset.sh) { S.sh[t.dataset.sh] = t.value; var oz = $('#shOzet'); if (oz) oz.innerHTML = shOzet(); return; }
    if (t.dataset && t.dataset.ts) { tpYeniSecim(t); return; }   // v199: DXF sembolleri
    if (t.dataset && t.dataset.pl && S.plan) {
      var k = t.dataset.pl, a = S.plan.ayar;
      if (/^esle:/.test(k)) { a.esle[k.slice(5)] = t.value; if (S.plan.adlar[k.slice(5)]) S.plan.adlar[k.slice(5)].bilinmiyor = false; }
      else { var pp = k.split('.'); if (pp.length > 1) a[pp[0]][pp[1]] = t.value; else a[k] = t.value; }
      if (t.tagName === 'SELECT' && !/^esle:/.test(k)) { var pn = $('#planPanel'); if (pn) pn.innerHTML = planIc(); }
      else { var po = $('#plOnizleme'); if (po) po.innerHTML = planOnizleme(); }
      return;
    }
    var yol = t.getAttribute('data-bind'); if (!yol) return;
    if (/^M\./.test(yol)) { yolKoy(S.M, yol.slice(2), t.value); muellifKaydetPlanla(); menuIlerleme(); if (/^M\.emo\./.test(yol)) { var bs1 = $('#bedelSonuc'); if (bs1) bs1.innerHTML = bedelSonuc(); } return; }
    yolKoy(S.P, yol, t.value); S.sonYol = yol;
    if (yol === 'il') {   // v196: il değişince ilçe listesi yenilenir; yeni ilde olmayan ilçe temizlenir
      var Tl = window.TR_IL_ILCE || {}, kil = ilBul(t.value), Li = kil ? Tl[kil] : [];
      if (S.P.ilce && !Li.some(function (q) { return trEsit(q, S.P.ilce); })) S.P.ilce = '';
      var si = main.querySelector('#f-ilce'); if (si) si.innerHTML = ilceSecenek(t.value, S.P.ilce);
    }
    var hm = yol.match(/^(.*hatlar\.\d+\.)aciklama$/);   // klima ve buzdolabı kompresörü seçilince sorti her zaman 1
    if (hm && /klima|buzdolab/.test(trLowerTr(t.value))) { yolKoy(S.P, hm[1] + 'adet', '1'); var ia = main.querySelector('[data-bind="' + hm[1] + 'adet"]'); if (ia) ia.value = '1'; }
    var am = yol.match(/^aydinlatma\.(\d+)\.tip$/);
    if (am) {   // listeden armatür seçildiyse boş Φ ve gücü doldur
      var ar = ARMATUR.filter(function (q) { return q[0] === t.value; })[0], mm = S.P.aydinlatma[+am[1]];
      if (ar) [['phi', ar[1]], ['W', ar[2]]].forEach(function (q) { if (!String(mm[q[0]] || '').trim()) { mm[q[0]] = String(q[1]); var ie = document.getElementById('ay-' + am[1] + '-' + q[0]); if (ie) ie.value = q[1]; } });
    }
    if (yol === 'tur' || yol === 'ayar.peDoseme' || yol === 'takip.durum' || yol === 'takip.anlikSec' || /^aboneler\.\d+\.durum$/.test(yol)) { degisti(); render(); return; }
    if (/\.ad$/.test(yol) && /^aboneler\.\d+\.ad$/.test(yol)) { var h2 = main.querySelector('#abEditor h2'); if (h2) h2.textContent = t.value || 'Adsız abone'; }
    degisti();
  });
  // listeli alanlara (açıklama, mahal…) tıklayınca tüm seçenekler görünsün: dolu değer geçici olarak silik ipucuna alınır, seçim yapılmazsa geri gelir
  main.addEventListener('focusin', function (e) { var t = e.target; if (t.tagName !== 'INPUT' || !t.getAttribute('list') || !t.value) return; t.dataset.eski = t.value; t.dataset.eskiPh = t.placeholder || ''; t.placeholder = t.value; t.value = ''; });
  main.addEventListener('focusout', function (e) { var t = e.target; if (t.tagName !== 'INPUT' || t.dataset.eski == null) return; if (t.value === '') t.value = t.dataset.eski; t.placeholder = t.dataset.eskiPh || ''; delete t.dataset.eski; delete t.dataset.eskiPh; });
  main.addEventListener('change', function (e) { var t = e.target; if (t.tagName === 'INPUT' && t.getAttribute('data-bind') === 'musteri') musteriDoldur(t.value); });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.tp-grup') && typeof tpGrupKapat === 'function' && S.sekme === 'tplan') tpGrupKapat();   // v160: menü dışına tıklayınca kapanır
    var b = e.target.closest('[data-act]'); if (!b) return;
    var act = b.dataset.act, P = S.P, abs = P && P.aboneler;
    var ab = abs && abs[S.abSec], odakYol = '', dugmeUst = b.getBoundingClientRect().top;
    if (CIKTI_ACT.indexOf(act) >= 0 && !b.dataset.onayli && !ciktiOnayla(act)) return;
    GERI.t = 0;   // düğmeyle yapılan her işlem ayrı bir geri alma adımı
    switch (act) {
      case 'projeBolum': { var kb = document.getElementById(b.dataset.id); if (kb) { if (kb.tagName === 'DETAILS') kb.open = true; kb.scrollIntoView({ block: 'start', behavior: 'smooth' }); } return; }
      case 'gorunumDegis': { try { localStorage.setItem('bey-gorunum', gorunum() === 'basit' ? 'uzman' : 'basit'); } catch (er) { } render(); toast(gorunum() === 'basit' ? 'Basit görünüm: yalnız gerekli alanlar' : 'Uzman görünüm: tüm ayarlar'); return; }
      case 'modul': { var Pm = S.P; Pm.moduller = Object.assign({}, Pm.moduller); Pm.moduller[b.dataset.m] = !modulKullaniliyor(b.dataset.m); kaydetPlanla(); render(); return; }
      case 'tema': { var yt = temaSimdi() === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('bey-tema', yt); } catch (er) { } temaUygula(yt); return; }
      case 'sntLinEkle': sntHazirla(); if (P.snt.linyeler.length < 8) P.snt.linyeler.push({ ad: 'Priz', guc: '', faz: 'R', sigorta: '' }); break;
      case 'sntLinSil': P.snt.linyeler.splice(+b.dataset.i, 1); break;
      case 'pencereKapat': pencereKapat(); return;
      case 'pencereTamam': { var pa0 = ($('#pAd') || {}).value || '', is0 = S.pencereIs; pencereKapat(); if (is0 && pa0.trim()) is0(pa0.trim()); return; }
      case 'sablonSec': { var yp = sablondanProje(b.dataset.k); pencereKapat(); yeniProjeAc(yp); return; }
      case 'sablonSil': (S.M.sablonlar || []).splice(+b.dataset.i, 1); muellifKaydetPlanla(); sablonPencere(); return;
      case 'sablonKaydet': adSor('Şablon olarak kaydet', P.ad || '', sablonKaydet, 'Aboneler, hatlar ve ayarlar saklanır; yapı sahibi, ada/parsel ve başvuru numaraları saklanmaz.'); return;
      case 'kalipKaydet': if (!ab) return; adSor('Abone kalıbı olarak kaydet', ab.ad || '', function (ad) { var l = S.M.kaliplar = S.M.kaliplar || []; if (l.length >= 20) { toast('En çok 20 kalıp saklanır'); return; } var kk = { ad: ad, cins: ab.cins, sayacTipi: ab.sayacTipi || '', hatlar: klon(ab.hatlar || []) }; if (ab.altlar) kk.altlar = klon(ab.altlar); l.push(kk); muellifKaydetPlanla(); render(); toast('Kalıp kaydedildi: ' + ad); }, 'Bu abonenin yükleme tablosu "Kalıptan ekle" listesine eklenir.'); return;
      case 'kalipSil': (S.M.kaliplar || []).splice(+b.dataset.i, 1); muellifKaydetPlanla(); kalipPencere(); if (S.sekme === 'aboneler') render(); return;
      case 'kuSurumGoster': { var sid = b.dataset.id; S.kuSurum = { id: sid, l: [], yukleniyor: true }; kuDepoYenile(); surumListe(sid).then(function (l) { if (S.kuSurum && S.kuSurum.id === sid) { S.kuSurum = { id: sid, l: l }; kuDepoYenile(); } }); return; }
      case 'kuSurumAl': { if (!S.P) return; if (S.kirli) { clearTimeout(kayitZamanlayici); kaydet(); } surumAl(S.P, 'elle', true).then(function (k) { toast(k ? 'Sürüm alındı' : 'Sürüm alınamadı'); if (S.kuSurum && S.kuSurum.id === S.P.id) surumListe(S.P.id).then(function (l) { S.kuSurum = { id: S.P.id, l: l }; kuDepoYenile(); }); }); return; }
      case 'kuSurumGeri': { var gid = b.dataset.id, gt = +b.dataset.t; surumGeriYukle(gid, gt).then(function () { S.kuSurum = null; }); return; }
      case 'kuSurumIndir': { var iid = b.dataset.id, it = +b.dataset.t; surumListe(iid).then(function (l) { var k = l.filter(function (x) { return x.t === it; })[0]; return k ? surumMetin(k) : null; }).then(function (v) { if (!v) return; var d = new Date(it), ad = ((S.projeler[iid] || {}).ad || 'proje').replace(/[^\wçğıöşüÇĞİÖŞÜ -]/g, '_'); dosyaKaydet(ad + '_surum_' + d.toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.json', v); }).catch(function (e) { toast('İndirilemedi: ' + e.message); }); return; }
      case 'kuCopGeri': { copGeriAl(b.dataset.id); return; }
      case 'tumYedek': try { tumYedek(); } catch (er) { console.error(er); toast('Yedek oluşturulamadı'); } return;
      case 'geriAl': geriAlGenel(); return;
      case 'yinele': yineleGenel(); return;
      case 'kGit': { var kk2 = S.R && S.R.kontrol[+b.dataset.i]; if (kk2) kontrolGit(kk2); return; }
      case 'adimGit': alanaGit(b.dataset.s, b.dataset.h || ''); return;
      case 'ciktiKontrol': { pencereKapat(); if (agbMi()) { S.sekme = 'agb'; render(); } else { S.sekme = 'kontrol'; render(); } window.scrollTo(0, 0); return; }
      case 'ciktiYine': { var bk = S.ciktiBekleyen; pencereKapat(); if (!bk) return; S.ciktiImza = bk.imza; var tb = document.createElement('button'); tb.dataset.act = bk.act; tb.dataset.onayli = '1'; tb.hidden = true; document.body.appendChild(tb); tb.click(); tb.remove(); return; }
      case 'projeSil': S.silOnay = true; projeListesi(); return;
      case 'projeSilVazgec': S.silOnay = false; projeListesi(); return;
      case 'projeSilEvet': S.silOnay = false; projeSilGercek(); return;
      case 'abSec': S.abSec = +b.dataset.i; S.abSilOnay = false; abListe(); abEditor(); return;
      case 'abEkle': { var yd = tipikDaire('D-' + (abs.length + 1)); if (S.P.bosBas) yd.hatlar = []; abs.push(yd); S.abSec = abs.length - 1; break; }   // 'Boş proje'de abone de boş gelir
      case 'katAc': S.katAcik = !S.katAcik; if (S.katAcik && !(S.P.katlar || []).length) { S.P.katlar = [{ id: uid(), ad: 'Normal kat', tip: 'Normal', bas: '1. Kat', sayi: '4', yuk: '' }]; break; } render(); return;
      case 'katCakisSil': { var cs = katCakisma(); P.aboneler = P.aboneler.filter(function (a) { return cs.indexOf(a) < 0; }); S.abSec = 0; toast(cs.length + ' daire silindi'); break; }
      case 'katEkle': (P.katlar = P.katlar || []).push({ id: uid(), ad: 'Kat ' + (P.katlar.length + 1), tip: 'Normal', bas: '1. Kat', sayi: '1', yuk: '' }); S.katAcik = true; break;
      case 'katSil': { var ts = (P.katlar || [])[+b.dataset.i]; if (ts) { (P.aboneler || []).forEach(function (a) { if (a.katTanim === ts.id) delete a.katTanim; }); P.katlar.splice(+b.dataset.i, 1); var kalanUid = {}; P.aboneler.forEach(function (a) { if (!a.kopya && a.katTanim) kalanUid[a.uid] = 1; }); P.aboneler = P.aboneler.filter(function (a) { return !a.kopya || kalanUid[a.kopya.k]; }); S.abSec = Math.min(S.abSec, Math.max(0, P.aboneler.length - 1)); } break; }
      case 'shAc': S.shAcik = !S.shAcik; render(); if (S.shAcik) setTimeout(function () { var e4 = $('#sihirbaz'); if (e4) e4.scrollIntoView({ behavior: 'smooth' }); }, 30); return;
      case 'shKapat': S.shAcik = false; render(); return;
      case 'planAc': $('#planSec').click(); return;
      case 'planKapat': S.plan = null; render(); return;
      case 'planLinye': try { planLinyeDxf(); } catch (er) { console.error(er); toast('Plan DXF\'i oluşturulamadı'); } return;
      case 'planSonKapat': S.planSon = null; render(); return;
      case 'planUygula':
        var var2 = S.plan.ayar.bolge.mod === 'tek' ? S.plan.ayar.bolge.hedef !== 'yeni' : planGruplar().some(function (g) { return abs.some(function (x) { return String(x.ad).toLocaleLowerCase('tr') === String(g.ad).toLocaleLowerCase('tr'); }); });
        if (var2 && !S.plOnay) { S.plOnay = true; b.textContent = 'Mevcut linyeler değişecek, emin misiniz?'; return; }
        S.plOnay = false; planUygula(); break;
      case 'shUygula':
        var yeni = shUret(); if (!yeni.length) { toast('Oluşturulacak abone yok'); return; }
        if (S.sh.mod === 'degistir' && abs.length && !S.shOnay) { S.shOnay = true; b.textContent = 'Emin misiniz? ' + abs.length + ' abone silinecek'; return; }
        S.shOnay = false;
        if (S.sh.mod === 'degistir') abs.length = 0;
        var adlar2 = {}; abs.forEach(function (x) { adlar2[x.ad] = 1; });
        yeni.forEach(function (x) { var ad0 = x.ad, k2 = 2; while (adlar2[x.ad]) x.ad = ad0 + ' (' + (k2++) + ')'; adlar2[x.ad] = 1; abs.push(x); });
        S.abSec = abs.length - yeni.length; S.shAcik = false; toast(yeni.length + ' abone oluşturuldu'); break;
      case 'abSil': S.abSilOnay = true; abEditor(); return;
      case 'kopyaAyir': { if (!ab || !ab.kopya) return; geriIzle(); ab.ayrik = { k: ab.kopya.k, f: ab.kopya.f }; delete ab.kopya; break; }   // v134: tek başına düzenle
      case 'kopyaBagla': { if (!ab || !ab.ayrik) return; geriIzle(); ab.kopya = { k: ab.ayrik.k, f: ab.ayrik.f }; delete ab.ayrik; break; }   // yeniden şablondan üretilir (kimlik korunur)
      case 'abSilVazgec': S.abSilOnay = false; abEditor(); return;
      case 'abSilEvet': abs.splice(S.abSec, 1); S.abSec = Math.max(0, S.abSec - 1); S.abSilOnay = false; break;
      case 'abCogalt':
        var n = Math.max(1, Math.min(60, parseInt(($('#cogN') || {}).value, 10) || 1));
        var ad = ab.ad || 'D', m = ad.match(/^(.*?)(\d+)(\D*)$/);
        var adlar = {}; abs.forEach(function (x) { adlar[x.ad] = 1; });
        var no = m ? parseInt(m[2], 10) : 1;
        for (var k = 1; k <= n; k++) {
          var kp = klon(ab), yeniAd;
          do { no++; yeniAd = m ? m[1] + no + m[3] : ad + ' (' + no + ')'; } while (adlar[yeniAd]);
          adlar[yeniAd] = 1; kp.ad = yeniAd; abs.splice(S.abSec + k, 0, kp);
        }
        toast(n + ' kopya eklendi'); break;
      case 'hatEkle': ab.hatlar.push(hat('', '', '')); odakYol = 'aboneler.' + S.abSec + '.hatlar.' + (ab.hatlar.length - 1) + '.aciklama'; break;
      case 'hatSirala': {   // büyük ve tek linyeli yükler (fırın, bulaşık, çamaşır…) önce, sonra prizler, aydınlatma en sonda; kendi içinde sıra korunur
        var rk = function (h) { var a = trLowerTr(h.aciklama); return /ayd[ıi]nlat/.test(a) ? 2 : (/^priz/.test(a) ? 1 : 0); };
        ab.hatlar = ab.hatlar.map(function (h, i) { return { h: h, i: i }; }).sort(function (x, y) { return (rk(x.h) - rk(y.h)) || (x.i - y.i); }).map(function (q) { return q.h; }); break;
      }
      case 'altEkle': (ab.altPanolar = ab.altPanolar || []).push({ ad: (ab.ad || 'D') + '.' + ((ab.altPanolar || []).length + 1), mesafe: '', trifaze: '', hatlar: [hat('Priz', 5), hat('Aydınlatma', 6, 600)] }); break;
      case 'altSil': ab.altPanolar.splice(+b.dataset.k, 1); break;
      case 'altHatEkle': ab.altPanolar[+b.dataset.k].hatlar.push(hat('', '', '')); odakYol = 'aboneler.' + S.abSec + '.altPanolar.' + (+b.dataset.k) + '.hatlar.' + (ab.altPanolar[+b.dataset.k].hatlar.length - 1) + '.aciklama'; break;
      case 'altHatSil': ab.altPanolar[+b.dataset.k].hatlar.splice(+b.dataset.j, 1); break;
      case 'altHatYukari': case 'altHatAsagi':
        var hl = ab.altPanolar[+b.dataset.k].hatlar, jj = +b.dataset.j, kk = act === 'altHatYukari' ? jj - 1 : jj + 1;
        if (kk >= 0 && kk < hl.length) { var tt = hl[jj]; hl[jj] = hl[kk]; hl[kk] = tt; } break;
      case 'hatKopya': ab.hatlar.splice(+b.dataset.j + 1, 0, JSON.parse(JSON.stringify(ab.hatlar[+b.dataset.j]))); S.odakHat = { k: null, j: +b.dataset.j + 1 }; break;
      case 'altHatKopya': var akh = ab.altPanolar[+b.dataset.k].hatlar; akh.splice(+b.dataset.j + 1, 0, JSON.parse(JSON.stringify(akh[+b.dataset.j]))); break;
      case 'hatSil': ab.hatlar.splice(+b.dataset.j, 1); break;
      case 'hatYukari': var j = +b.dataset.j; if (j > 0) { var t = ab.hatlar[j]; ab.hatlar[j] = ab.hatlar[j - 1]; ab.hatlar[j - 1] = t; } break;
      case 'hatAsagi': var j2 = +b.dataset.j; if (j2 < ab.hatlar.length - 1) { var t2 = ab.hatlar[j2]; ab.hatlar[j2] = ab.hatlar[j2 + 1]; ab.hatlar[j2 + 1] = t2; } break;
      case 'ekEkle': (P.ekYukler = P.ekYukler || []).push({ ad: 'Asansör', cins: 'ASANSÖR', kurulu: '' }); break;
      case 'ekSil': P.ekYukler.splice(+b.dataset.i, 1); break;
      case 'aydEkle': (P.aydinlatma = P.aydinlatma || []).push({ mahal: '', a: '', b: '', H: '', h: '', E: '', tip: '', phi: '', W: '', eta: '', d: '' }); break;
      case 'aydKopya': var akp = klon(P.aydinlatma[+b.dataset.i]); P.aydinlatma.splice(+b.dataset.i + 1, 0, akp); break;
      case 'aydSil': P.aydinlatma.splice(+b.dataset.i, 1); if (P.aydinSecili !== 'hepsi') P.aydinSecili = ''; break;
      case 'aydYapAc': var ay2 = $('#aydYap'); ay2.hidden = !ay2.hidden; if (!ay2.hidden) $('#aydMetin').focus(); return;
      case 'aydYapEkle': var an = aydYapistir(($('#aydMetin') || {}).value); toast(an ? an + ' mahal eklendi' : 'Eklenecek satır bulunamadı'); if (!an) return; break;
      case 'tpArac': {   // v160: menüden seçilince grubun düğmesi o araca döner
        var g0 = b.dataset.grupsec; if (g0) { TPV.grupSon = TPV.grupSon || {}; TPV.grupSon[g0] = b.dataset.a; var gb = main.querySelector('.tp-grup[data-grup="' + g0 + '"] > .btn:first-child'); if (gb) { gb.dataset.a = b.dataset.a; gb.innerHTML = srEl(b.dataset.a); gb.title = b.title; } }
        tpGrupKapat(); tpArac(b.dataset.a); main.querySelectorAll('.tp-grup').forEach(function (el) { el.classList.toggle('aktif', !!el.querySelector('.tp-menu [data-a="' + TPV.arac + '"]')); }); return; }
      case 'ortakPano': geriIzle(); ortakPanoEkle(); hesapla(); kaydetPlanla(); render(); toast('Ortak alan panosu eklendi; güçler yükleme tablosuna yazıldı'); return;
      case 'tamEkran': case 'tamAlt': tamTik(b.dataset.act); return;
      case 'srKontrol': srKontrol(); return;
      case 'tpGrupAc': tpGrupAc(b.dataset.g); return;
      case 'tpAltSekme': { TPV.altSekme = b.dataset.s; main.querySelectorAll('#tpAlt [data-altsekme]').forEach(function (d) { d.hidden = d.dataset.altsekme !== TPV.altSekme; if (!d.hidden && d.dataset.altsekme === 'denetim') d.innerHTML = tpDenetimHtml([tpVeri().aktif]); });
        main.querySelectorAll('#tpAlt [data-act=tpAltSekme]').forEach(function (x) { var on = x.dataset.s === TPV.altSekme; x.classList.toggle('pri', on); x.classList.toggle('ikincil', !on); x.setAttribute('aria-pressed', String(on)); }); pjSonuc(); return; }
      case 'tpPlanSec': document.body.classList.remove('tp-altacik'); tpVeri().aktif = +b.dataset.i; TPV.sec = null; TPV.secler = []; TPV.olc = null; S.tpSilOnay = false; if (b.dataset.git) { alanaGit('tplan', ''); return; }   // v152: denetimden plana git
        render(); return;
      case 'tpYeniEkle': if (TPV.yeni && TPV.yeni.pdf) pdfEkle(); else tpYeniEkle(); return;
      case 'tpAnahtarKapat': TPV.anahtarNot = null; render(); return;
      case 'pdfArac': pdfArac(b.dataset.a); return;
      case 'pdfAlanSil': pdfAlan(null); return;
      case 'pdfOlcuTamam': pdfOlcuTamam(); return;
      case 'tpYeniIptal': TPV.yeni = null; render(); return;
      case 'tpPlanBos': { var tv = tpVeri(); tv.planlar.push({ id: 'p' + Date.now().toString(36), ad: 'Plan ' + (tv.planlar.length + 1), hedef: ((S.P.aboneler || [])[S.abSec || 0] || {}).uid || '', H: '', pay: '', isikW: '', olcek: '', pano: null, semboller: [], profil: tpVarsayilanProfil() }); tv.aktif = tv.planlar.length - 1; TPV.arac = 'pano'; kaydetPlanla(); render(); return; }
      case 'tpKatmanHepsi': case 'tpKatmanKat': case 'tpKatmanIzole': {   // v154: katman yöneticisi
        var plK = tpPlan(), MoK = plK && tpOrijinal(plK); if (!MoK) return; geriAdim(); var TK = tpTemiz(plK), anK = window.TuelsanKat.analiz(MoK, TK.kat), gz = {}; (TK.gizli || []).forEach(function (a) { gz[a] = 1; });
        if (act === 'tpKatmanHepsi') anK.katmanlar.forEach(function (k) { if (b.dataset.v === '1') delete gz[k.ad]; else gz[k.ad] = 1; });
        else if (act === 'tpKatmanKat') { var kc = ($('#tpKatmanKatSec') || {}).value; anK.katmanlar.forEach(function (k) { if (k.kat !== kc) return; if (b.dataset.v === '1') delete gz[k.ad]; else gz[k.ad] = 1; }); }
        else anK.katmanlar.forEach(function (k) { if (k.ad === b.dataset.k) delete gz[k.ad]; else gz[k.ad] = 1; });
        TK.gizli = Object.keys(gz); tpTemizDegisti(); return; }
      case 'tpKatmanHatirla': { var plH = tpPlan(); if (!plH) return; var kat = (plH.temiz || {}).kat || {}; S.M = S.M || {}; S.M.katmanKat = Object.assign({}, S.M.katmanKat || {}, kat); muellifKaydetPlanla(); toast(Object.keys(kat).length + ' katman kategorisi hatırlandı; aynı adlı katmanlar yeni planlarda böyle tanınır'); render(); return; }
      case 'tpBenzer': tpBenzer(); return;
      case 'tpSecKopya': case 'tpSecHizaY': case 'tpSecHizaX': case 'tpSecEsit': case 'tpSecSil': case 'tpSecBirak': tpSecIslem(act); return;   // v155
      case 'dokAc': dokAc(b.dataset.id); return;
      case 'dokSil': dokSil(b.dataset.id); return;
      case 'tpProfilKaydet': { var plk = tpPlan(); if (!plk) return; S.M = S.M || {}; S.M.cizimProfil = JSON.parse(JSON.stringify(plk.profil || {})); muellifKaydetPlanla(); toast('Çizim profili varsayılanınız oldu; yeni planlar onunla açılır'); render(); return; }
      case 'tpProfilUygula': { var plu = tpPlan(); if (!plu || !(S.M || {}).cizimProfil) return; geriAdim(); plu.profil = JSON.parse(JSON.stringify(S.M.cizimProfil)); kaydetPlanla(); render(); return; }
      case 'tpProfilSifirla': { var pls = tpPlan(); if (!pls) return; geriAdim(); delete pls.profil; kaydetPlanla(); render(); return; }
      case 'tpPlanSil': { if (!S.tpSilOnay) { S.tpSilOnay = true; render(); setTimeout(function () { if (S.tpSilOnay) { S.tpSilOnay = false; if (S.sekme === 'tplan') render(); } }, 5000); return; } S.tpSilOnay = false; var tv2 = tpVeri(); geriAdim(); tv2.planlar.splice(tv2.aktif, 1); tv2.aktif = 0; kaydetPlanla(); render(); return; }
      case 'tpTemizMod': case 'tpElektrik': case 'tpDuvarTani': case 'tpAciklik': case 'tpOrijinaleDon': {
        var plt = tpPlan(); if (!plt || !tpOrijinal(plt)) return; geriAdim(); var T = tpTemiz(plt);
        if (act === 'tpTemizMod') T.mod = T.mod === 'gereksiz' ? 'yok' : 'gereksiz';
        else if (act === 'tpElektrik') { if (T.mod === 'elektrik') T.mod = 'yok'; else { T.mod = 'elektrik'; T.duvar = true; T.aciklik = true; } }
        else if (act === 'tpDuvarTani') { T.duvar = !T.duvar; if (!T.duvar) T.aciklik = false; }
        else if (act === 'tpAciklik') { T.aciklik = !T.aciklik; if (T.aciklik) T.duvar = true; }
        else { plt.temiz = { mod: 'yok', gizli: [], duvar: false, aciklik: false, kat: {} }; TPV.once = false; }
        var Vt = tpMimari(plt), ant = Vt.an || window.TuelsanKat.analiz(tpOrijinal(plt), T.kat);
        tpTemizDegisti();
        if (act === 'tpElektrik' && T.mod === 'elektrik') toast((ant.n - Vt.seg.length / 5) + ' çizgi gizlendi · ' + ant.bosluk.filter(function (b) { return b.tip === 'kapi'; }).length + ' kapı, ' + ant.bosluk.filter(function (b) { return b.tip === 'pencere'; }).length + ' pencere tanındı');
        else if (act === 'tpTemizMod' && T.mod === 'gereksiz') toast((ant.n - Vt.seg.length / 5) + ' gereksiz çizgi gizlendi (silinmedi)');
        else if (act === 'tpDuvarTani' && T.duvar && !Vt._duvIdx) toast('Çift çizgili duvar bulunamadı; tüm çizgiler duvar sayılmaya devam ediyor');
        else if (act === 'tpOrijinaleDon') toast('Orijinal mimari görünüm');
        return; }
      case 'tpAydAktar': { var pa = tpPlan(); if (!pa) return; geriAdim(); var ra = tpAydAktar(pa); hesapla(); kaydetPlanla(); render(); toast(ra.yeni + ' oda aydınlatma hesabına eklendi' + (ra.gun ? ', ' + ra.gun + ' oda güncellendi' : '')); return; }
      case 'tpAydYerlestir': { var pb2 = tpPlan(); if (!pb2) return; geriAdim(); if (!(S.P.aydinlatma || []).some(function (m) { return /^plan:/.test(m.kaynak || ''); })) tpAydAktar(pb2); hesapla(); var ny = tpAydYerlestir(pb2); hesapla(); kaydetPlanla(); render(); toast(ny ? ny + ' armatür yerleştirildi; aydınlatma linyeleri güncellendi' : 'Yerleştirilecek armatür yok: hesap tablosunda E, Φ, η ve armatür gücü dolu olmalı'); return; }
      case 'tpOnce': { TPV.once = !TPV.once; render(); return; }
      case 'tpAnGoster': { TPV.anGoster = !TPV.anGoster; render(); return; }
      case 'aydArmEkle': {
        var F = { ad: ($('#armAd') || {}).value || '', uretici: ($('#armUre') || {}).value || '', phi: ($('#armPhi') || {}).value || '', W: ($('#armW') || {}).value || '', temel: ($('#armTemel') || {}).value || 'armatur', shr: ($('#armShr') || {}).value || '', tablo: ($('#armTablo') || {}).value || '' };
        var cz = ufCoz(F.tablo), hz = cz.hata.slice(); if (!F.ad.trim()) hz.unshift('armatür adı boş'); if (!F.uretici.trim()) hz.push('üretici / kaynak belge boş (tablonun nereden alındığı raporda gösterilir)');
        S.armForm = F; S.armAcik = true; if (hz.length) { S.armHata = 'Eklenmedi: ' + hz.join('; '); render(); return; }
        geriIzle(); S.armHata = ''; var nn = function (x) { var v = parseFloat(String(x).replace(',', '.')); return v > 0 ? v : null; };
        (S.P.armaturler = S.P.armaturler || []).push({ id: V.kimlik('arm'), ad: F.ad.trim(), uretici: F.uretici.trim(), kaynak: 'kullanıcı girdisi', temel: F.temel, phi: nn(F.phi), W: nn(F.W), shr: nn(F.shr), k: cz.tablo.k, yans: cz.tablo.yans, uf: cz.tablo.uf });
        S.armForm = {}; hesapla(); kaydetPlanla(); render(); toast('Armatür kataloğa eklendi'); return; }
      case 'aydArmSil': { var ida = b.dataset.id; geriIzle(); S.P.armaturler = (S.P.armaturler || []).filter(function (a) { return a.id !== ida; }); if (S.M && S.M.armaturler) { S.M.armaturler = S.M.armaturler.filter(function (a) { return a.id !== ida; }); muellifKaydetPlanla(); }
        (S.P.aydinlatma || []).forEach(function (m) { if (m.arm === ida) delete m.arm; }); S.armAcik = true; hesapla(); kaydetPlanla(); render(); return; }
      case 'aydArmTum': { var a0 = (S.P.armaturler || []).filter(function (a) { return a.id === b.dataset.id; })[0]; if (!a0) return; S.M.armaturler = (S.M.armaturler || []).filter(function (a) { return a.id !== a0.id; }).concat([JSON.parse(JSON.stringify(a0))]); muellifKaydetPlanla(); S.armAcik = true; render(); toast(a0.ad + ': tüm projelerinizde seçilebilir'); return; }
      case 'tpAlt': { var pa = tpPlan(); if (!pa) return; var no = +b.dataset.no;
        if (pa.rotaAlt && pa.rotaAlt[no]) { geriAdim(); delete pa.rotaAlt[no]; TPV.alt = null; tpDegisti(); toast('L' + no + ': birincil güzergâh'); return; }
        var r = window.TuelsanKat.linyeAlternatif(pa, tpMimari(pa), no); if (!r) { toast('Bu linye için güzergâh yok'); return; }
        TPV.alt = { plan: pa.id, no: no, r: r }; tpYan(); tpCiz(); return; }
      case 'tpAltUygula': { var pu = tpPlan(); if (!pu || !TPV.alt) return; geriAdim(); pu.rotaAlt = Object.assign({}, pu.rotaAlt); pu.rotaAlt[TPV.alt.no] = 1; var nu = TPV.alt.no; TPV.alt = null; tpDegisti(); toast('L' + nu + ' alternatif güzergâhı kullanıyor (Geri al ile geri dönebilirsiniz)'); return; }
      case 'tpAltKapat': { TPV.alt = null; tpYan(); tpCiz(); return; }
      case 'tpNoktaSil': { var pn = tpPlan(); if (!pn || !pn.rotaNokta) return; geriAdim(); delete pn.rotaNokta[b.dataset.no]; tpDegisti(); toast('L' + b.dataset.no + ' güzergâh noktaları silindi'); return; }
      case 'tpYanOner': { var py = tpPlan(); if (!py) return; var yo = []; try { yo = window.TuelsanKat.yanginOner(py, tpMimari(py), b.dataset.ne); } catch (e) { console.error(e); }
        if (!yo.length) { TPV.yanOneri = null; toast('Önerilecek yeni sembol yok'); tpYan(); tpCiz(); return; } TPV.yanOneri = { plan: py.id, y: yo }; tpYan(); tpCiz(); return; }
      case 'tpYanEkle': { var pe = tpPlan(); if (!pe || !TPV.yanOneri || TPV.yanOneri.plan !== pe.id) return; geriAdim(); var nEk = TPV.yanOneri.y.length;
        TPV.yanOneri.y.forEach(function (q) { var yq = Object.assign({}, q); if (yq.t === 'yanbtn' || yq.t === 'cikis') tpYasla(pe, yq); pe.semboller.push(yq); }); TPV.yanOneri = null; tpDegisti(); toast(nEk + ' sembol eklendi'); return; }
      case 'pjAcilOner': case 'pjSis': case 'pjMat': case 'pjAydPdf': case 'pjAydDxf': case 'pjYanPdf': case 'pjYanDxf': pjTik(b.dataset.act, b); return;
      case 'smAc': case 'smKapat': case 'smAktar': case 'smSonKapat': case 'smYabSil': smTik(b.dataset.act, b); return;
      case 'tpYanKapat': { TPV.yanOneri = null; tpYan(); tpCiz(); return; }
      case 'tpDuzelt': { var pd = tpPlan(); if (!pd) return; geriAdim(); var Td = tpTemiz(pd); Td.duzelt = Object.assign({}, Td.duzelt || {}); Td.duzelt[b.dataset.k] = b.dataset.v; tpTemizDegisti(); toast('Düzeltme uygulandı'); return; }
      case 'tpDuzeltSifirla': { var pz = tpPlan(); if (!pz || !pz.temiz) return; geriAdim(); delete pz.temiz.duzelt; tpTemizDegisti(); toast('Elle düzeltmeler kaldırıldı'); return; }
      case 'tpSorunGit': { document.body.classList.remove('tp-altacik'); TPV.anGoster = true; TPV.sorunGit = TPV.odak = [+b.dataset.x, +b.dataset.y]; render(); var cv2 = document.getElementById('tpTuval'); if (cv2) cv2.scrollIntoView({ block: 'center' }); return; }
      case 'okGit': okGit(+b.dataset.i); return;
      case 'dkSor': dkSor(); return; case 'dkKur': dkKur(); return; case 'dkSorIs': dkSorIs(); return; case 'dkKurIs': dkKur(true); return;
      case 'oeGit': case 'oeDuzelt': oeAct(act, b); return;
      case 'pfAc': pfAct(b); return;
      case 'osAc': case 'osGor': case 'osKopya': osAct(act, b); return;
      case 'pkPdf': pkPdf(); return;
      case 'tpOto': linOto(); return;
      case 'aydTopla': aydTopla(); return;
      case 'linBagla': linBagla(); return;
      case 'linBirlestir': linBirPanel(); return;
      case 'tprAl': tprAl(); return;   // v256
      case 'parCiz': case 'hatDuzen': case 'linBoya': case 'linBoyaSec': case 'cogalt': case 'cogBirak': case 'karsiKoy': case 'simHizala': case 'armOrtala': case 'armOrtaAyar': case 'koridorAyar': ldAct(act, b); return;   // v239
      case 'linMod': case 'linGoster': case 'linBitir': case 'linTemizle': case 'linSecim': case 'linYine': linAct(act, b); return;   // v233
      case 'tpSigdir': TPV.s = 0; tpCiz(); return;
      case 'tpPanoOner': { var pp = tpPlan(), Mp = pp && tpMimari(pp); if (!Mp) { toast('Pano önerisi için mimari plan gerekli'); return; }
        var po = window.TuelsanDuzen.panoOner(pp, Mp); if (!po.length) { toast('Hol bulunamadı: panoyu "Pano" aracıyla yerleştirin'); return; }
        var ana = po.filter(function (q) { return /giriş/.test(q.neden); })[0] || po[0]; geriAdim();
        pp.pano = { x: ana.x, y: ana.y, r: ana.r }; var ng = 0;
        po.forEach(function (q) { if (q === ana || q.bolge < 0) return; pp.gecis = pp.gecis || {}; if (!pp.gecis[q.bolge]) { pp.gecis[q.bolge] = { x: q.x, y: q.y }; ng++; } });
        TPV.duzenNot = { plan: pp.id, m: 'Pano: ' + ana.hol + ', ' + ana.neden + '.' + (ng ? ' ' + ng + ' katta kat geçişi önerildi.' : '') + ' Yerini "Seç / taşı" ile değiştirebilirsiniz.' };
        tpZayifYenile(); kaydetPlanla(); render(); toast('Pano önerildi (geri alınabilir)'); return; }
      case 'tpBuat': { var pb = tpPlan(), Mb = pb && tpMimari(pb); if (!Mb) { toast('Buat yerleşimi için mimari plan gerekli'); return; }
        if (pb.stil === 'proje' && !(pb.profil && pb.profil.prizDuzen && pb.profil.prizDuzen !== 'kisa')) {   // v203: kitap kuralı: çizimdeki anahtarlar korunur, eksik ve yanlış yerdekiler düzeltilir
          geriAdim(); var rk = window.TuelsanDuzen.anahtarTamamla(pb, Mb, true); V.kimlikVer(S.P); TPV.anahtarNot = Object.keys(rk).some(function (k) { return rk[k].length; }) ? rk : null; TPV.duzenNot = { plan: pb.id, m: (rk.eklenen.length || rk.tasinan.length) ? rk.eklenen.length + ' anahtar eklendi, ' + rk.tasinan.length + ' anahtar taşındı' : 'Bütün anahtarlar kurala uygun' }; tpDegisti(); render(); toast(TPV.anahtarNot ? rk.eklenen.length + ' anahtar eklendi, ' + rk.tasinan.length + ' anahtar taşındı' : 'Bütün anahtarlar kurala uygun'); return; }
        geriAdim(); var rb = window.TuelsanDuzen.buatUygula(pb, Mb);
        TPV.duzenNot = { plan: pb.id, m: rb.buatlar.length + ' buat, ' + rb.anahtarlar.length + ' anahtar · hol: ' + rb.hol.map(function (h) { return h.ad; }).join(', ') + (rb.uyari.length ? ' · ' + rb.uyari.join(' · ') : '') };
        tpZayifYenile(); kaydetPlanla(); render(); toast(rb.buatlar.length + ' buat ve anahtar yerleştirildi'); return; }
      case 'tpTelTv': { var pt1 = tpPlan(), Mt1 = pt1 && tpMimari(pt1); if (!Mt1) return; geriAdim(); var et1 = window.TuelsanDuzen.telTvEkle(pt1, Mt1); V.kimlikVer(S.P); tpDegisti(); render(); toast(et1.length ? et1.length + ' priz eklendi' : 'Bütün odalarda TV ve telefon prizi var'); return; }
      case 'tpAkim': tpAkimSec(b.dataset.a, true); return;
      case 'tpGiris': { var pg1 = tpPlan(), Mg1 = pg1 && tpMimari(pg1); if (!Mg1) return; var tG1 = b.dataset.v || (pg1.giris ? 'yok' : 'tam'); if (tG1 !== 'yok' && !pg1.pano) { toast('Önce panonun yerini işaretleyin'); return; } geriAdim(); delete pg1.giris; pg1.semboller = pg1.semboller.filter(function (q) { return q.oto !== 'giris'; }); if (tG1 === 'ok') pg1.giris = { tip: 'ok' }; else if (tG1 === 'yok') { } else if (!pg1.pano) { toast('Önce panonun yerini işaretleyin'); return; } else if (!window.TuelsanDuzen.girisEkle(pg1, Mg1)) { toast('Dışarı açılan kapı bulunamadı'); return; } V.kimlikVer(S.P); TPV.sec = null; tpDegisti(); render(); return; }
      case 'tpGirisOk': { var pg4 = tpPlan(); if (!pg4 || !pg4.giris) return; geriAdim(); pg4.giris.yer = ((pg4.giris.yer == null ? -1 : pg4.giris.yer) + 1) % 3; tpDegisti(); render(); return; }
      case 'tpGirisYon': { var pg2 = tpPlan(), Mg2 = pg2 && tpMimari(pg2); if (!Mg2 || !pg2.giris) return; geriAdim(); var gy0 = window.TuelsanDuzen.girisYeri(pg2, Mg2), yn0 = gy0 && gy0.t[0] * gy0.kapi.ux + gy0.t[1] * gy0.kapi.uy > 0 ? 1 : -1; pg2.semboller = pg2.semboller.filter(function (q) { return q.oto !== 'giris'; }); pg2.giris = { yon: -yn0 }; window.TuelsanDuzen.girisEkle(pg2, Mg2); V.kimlikVer(S.P); TPV.sec = null; tpDegisti(); render(); return; }
      case 'tpOdaCizSil': { var pq1 = tpPlan(); if (!pq1 || !pq1.temiz) return; geriAdim(); delete pq1.temiz.odaCiz; tpTemizDegisti(); toast('Elle oda düzeltmeleri kaldırıldı'); return; }
      case 'tpBina': { var pq2 = tpPlan(); if (!pq2) return; geriAdim(); if (pq2.bina === false) delete pq2.bina; else pq2.bina = false; tpDegisti(); render(); return; }
      case 'tpLejantH': { var pgH = tpPlan(); if (!pgH) return; geriAdim(); if (pgH.lejantH) delete pgH.lejantH; else pgH.lejantH = true; tpDegisti(); render(); toast('Lejantta montaj yüksekliği ' + (pgH.lejantH ? 'açık: paftada ve DXF’te yazar' : 'kapalı')); return; }
      case 'tpYaziKay': { var pg4 = tpPlan(); if (!pg4) return; geriAdim(); if (pg4.yaziKay === false) delete pg4.yaziKay; else pg4.yaziKay = false; tpDegisti(); render(); toast('Oda yazıları ' + (pg4.yaziKay === false ? 'mimarideki yerinde' : 'armatürden kaçar')); return; }
      case 'tpHatYazi': { var pg3 = tpPlan(); if (!pg3) return; geriAdim(); if (pg3.hatYazi === false) delete pg3.hatYazi; else pg3.hatYazi = false; tpDegisti(); render(); return; }
      case 'tpHizala': { var plh = tpPlan(); if (plh) { if (!tpMimari(plh)) { toast('Hizalama için mimari plan gerekli'); return; } geriAdim(); var nh = 0; plh.semboller.forEach(function (q) { if (tpYasla(plh, q)) nh++; }); if (plh.pano) tpYasla(plh, plh.pano); tpDegisti(); toast(nh + ' sembol duvara hizalandı'); } return; }
      case 'tpSecSil': { var pl1 = tpPlan(); if (pl1 && TPV.sec != null) { geriAdim(); tpSembolSil(pl1, TPV.sec); TPV.sec = null; tpDegisti(); } return; }
      case 'tpAktar': tpAktar(); return;
      case 'tpAktarHemen': tpAktarHemen(); return;
      case 'tpTabloAc': { var pT = tpPlan(), hT = pT && tpHedef(pT); if (document.body.classList.contains('tp-tam')) { var tT = $('[data-act=tamEkran]'); if (tT) tT.click(); } if (hT) S.abSec = hT.i; alanaGit('aboneler', ''); return; }
      case 'tpOtoAktar': { var plo = tpPlan(); if (!plo) return; if (b.checked) plo.otoAktar = true; else plo.otoAktar = false; kaydetPlanla(); tpYan(); toast(b.checked ? 'Otomatik aktarım açık' : 'Otomatik aktarım kapalı'); return; }
      case 'tpPdf': if (!linPaftaSor('tpPdf')) return; try { tpPdf(); } catch (er) { console.error(er); toast('PDF oluşturulamadı'); } return;
      case 'tpDxf': if (!linPaftaSor('tpDxf')) return; try { tpDxf(); } catch (er) { console.error(er); toast('DXF oluşturulamadı'); } return;
      case 'gesPdf': try { gesPdf(); } catch (er) { console.error(er); toast('PDF oluşturulamadı'); } return;
      case 'gesDxf': try { gesDxf(); } catch (er) { console.error(er); toast('DXF oluşturulamadı'); } return;
      case 'bedelAktar': { var Bd = bedelHesap(); if (!Bd.eks.length) { S.P.bilgi = S.P.bilgi || {}; S.P.bilgi.bedel = sayi(Bd.net, 2); S.P.bedelKatsayi = { yil: Bd.yil, A: Bd.A, BM: Bd.BM, MMHK: Bd.MM, HDO: Bd.HD, HBO: Bd.HB, BK: Bd.BK, kesin: Bd.kes, indirim: Bd.ind, zayif: Bd.zay, kdv: Bd.kdv, net: Bd.net, t: Date.now() }; /* v134: hangi katsayılarla hesaplandığı projede kalır */ kaydetPlanla(); render(); toast('Proje bedeli ' + sayi(Bd.net, 2) + ' TL olarak yazıldı'); } return; }
      case 'gelirXlsx': try { gelirXlsx(); } catch (er) { console.error(er); toast('Excel oluşturulamadı'); } return;
      case 'teslimPdf': try { teslimPdf(); } catch (er) { console.error(er); PAKET = null; toast('Teslim dosyası oluşturulamadı'); } return;
      case 'paket': try { paketIndir(); } catch (er) { console.error(er); PAKET = null; toast('Proje paketi oluşturulamadı'); } return;
      case 'pdf': try { pdfOlustur(); } catch (er) { console.error(er); toast('PDF oluşturulamadı'); } return;
      case 'xlsx': try { xlsxOlustur(); } catch (er) { console.error(er); toast('Excel oluşturulamadı'); } return;
      case 'fazOto': ab.hatlar.forEach(function (x) { if (x.faz !== 'RST') x.faz = ''; }); toast('Fazlar otomatik dağıtıldı'); break;
      case 'semaDxf': try { semaDxf(); } catch (er) { console.error(er); toast('DXF oluşturulamadı'); } return;
      case 'mCogalt': $('#cogaltProje').click(); return;
      case 'ccAc': $('#ciktiCubuk').classList.toggle('acik'); return;
      case 'tutanakPdf': try { tutanakPdf(); } catch (er) { console.error(er); toast('PDF oluşturulamadı'); } return;
      case 'foyPdf': try { foyPdf(); } catch (er) { console.error(er); toast('PDF oluşturulamadı'); } return;
      case 'malzemeKopyala': panoyaKopyala('Bölüm\tMalzeme\tBirim\tMiktar\tBirim fiyat (TL)\tFiyat tarihi\tTutar (TL)\n' + malzemeSatirlar(malzemeListe()).map(function (r) { return r.join('\t'); }).join('\n'), 'Malzeme listesi kopyalandı'); return;
      case 'malzemeCsv': dosyaKaydet(dosyaAdi('csv').replace(/\.csv$/, '') + '_Malzeme_Listesi.csv', malzemeCsvVeri()); return;
      case 'malzemePdf': try { malzemePdf(false); } catch (er) { console.error(er); toast('PDF oluşturulamadı'); } return;
      case 'malzemePdfFiyat': try { malzemePdf(true); } catch (er) { console.error(er); toast('PDF oluşturulamadı'); } return;
      case 'fiyatSil': fiyatYaz(b.dataset.k, 0); muellifKaydetPlanla(); malzemeYenileFiyat(); fiyatListeYenile(); main.querySelectorAll('[data-fiyat]').forEach(function (i) { if (i.dataset.fiyat === b.dataset.k) i.value = ''; }); return;
      case 'fiyatYapistir': { var ta = $('#fiyatYapistirAlan'), sn = fiyatYapistir(ta && ta.value); if (ta && sn.n) ta.value = ''; toast(sn.n + ' fiyat kaydedildi' + (sn.atla ? ', ' + sn.atla + ' satır atlandı (malzeme, birim ya da fiyat eksik)' : '')); if (sn.n) render(); return; }
      case 'hesapPdf': try { hesapPdf(); } catch (er) { console.error(er); toast('PDF oluşturulamadı'); } return;
      case 'tekHatDxf': try { tekHatDxf(); } catch (er) { console.error(er); toast('DXF oluşturulamadı'); } return;
      case 'tekHatPdf': try { tekHatPdf(); } catch (er) { console.error(er); toast('PDF oluşturulamadı'); } return;
      case 'panoDxf': try { panoDxf(); } catch (er) { console.error(er); toast('DXF oluşturulamadı'); } return;
      case 'panoPdf': try { panoPdf(); } catch (er) { console.error(er); toast('PDF oluşturulamadı'); } return;
      case 'semaPdf': try { semaPdf(); } catch (er) { console.error(er); toast('PDF oluşturulamadı'); } return;
      case 'birlesikPdf': try { birlesikPdf(); } catch (er) { console.error(er); toast('PDF oluşturulamadı'); } return;
      case 'birlesikDxf': try { birlesikDxf(); } catch (er) { console.error(er); toast('DXF oluşturulamadı'); } return;
      case 'zayifPdf': try { zayifPdf(); } catch (er) { console.error(er); toast('PDF oluşturulamadı'); } return;
      case 'zayifDxf': try { zayifDxf(); } catch (er) { console.error(er); toast('DXF oluşturulamadı'); } return;
      case 'hesapSec': { P.pafta = P.pafta || {}; var an = b.dataset.g === 'GD' ? 'hesapGD' : 'hesapAkim', ls = (P.pafta[an] || []).slice(), ix = ls.indexOf(b.dataset.ad); if (b.checked && ix < 0) ls.push(b.dataset.ad); if (!b.checked && ix >= 0) ls.splice(ix, 1); P.pafta[an] = ls; degisti(); paftaSecimYenile(); return; }
      case 'hesapSecTum': { P.pafta = P.pafta || {}; var an2 = b.dataset.g === 'GD' ? 'hesapGD' : 'hesapAkim', ads = []; try { ads = JSON.parse(b.dataset.ads || '[]'); } catch (er) { } var ls2 = (P.pafta[an2] || []).filter(function (a) { return ads.indexOf(a) < 0; }); if (b.dataset.hep !== '1') ls2 = ls2.concat(ads); P.pafta[an2] = ls2; degisti(); paftaSecimYenile(); return; }
      case 'hesapSecTemiz': if (P.pafta) { delete P.pafta.hesapGD; delete P.pafta.hesapAkim; } degisti(); paftaSecimYenile(); return;
      case 'paftaDxf': try { paftaDxf(); } catch (er) { console.error(er); toast('DXF oluşturulamadı'); } return;
      case 'paftaPdf': try { paftaPdf(); } catch (er) { console.error(er); toast('PDF oluşturulamadı'); } return;
      case 'onayPdf': try { onayPdf(); } catch (er) { console.error(er); toast('PDF oluşturulamadı'); } return;
      case 'kapakPdf': try { kapakPdf(); } catch (er) { console.error(er); toast('Kapak oluşturulamadı'); } return;
      case 'evrak': try { evrakIndir(b.dataset.ad); } catch (er) { console.error(er); toast('Evrak oluşturulamadı'); } return;
      case 'evrakHepsi': try { evrakHepsi(); } catch (er) { console.error(er); toast('Evraklar oluşturulamadı'); } return;
      case 'portalKopyala': panoyaKopyala(portalVerisi(), 'Başvuru bilgileri panoya kopyalandı'); return;
      case 'portalAbone': (function () { var r = portalAboneTablosu(), pr = +(b.dataset.parca || 0), d = r.slice(pr * 20, pr * 20 + 20); if (!d.length) { toast('Aktarılacak abone yok'); return; } panoyaKopyala(d.join('\n'), (r.length > 20 ? (pr + 1) + '. parça (' + d.length + ' satır) ' : d.length + ' satır ') + 'kopyalandı; Abone Doldur kutusuna yapıştırın'); })(); return;
      case 'portalKod': panoyaKopyala(BOOKMARKLET, 'Düğme kodu kopyalandı'); return;
      case 'excelAl': $('#excelSec').click(); return;
      case 'olEkle': olayEkle($('#olTur').value, $('#olTarih').value.trim() || bugunTr(), $('#olMetin').value.trim()); toast('Kayıt eklendi'); break;
      case 'asamaIsaret':
        var tka = P.takip = P.takip || {}, ak = b.dataset.k;
        if (ak === 'teslim') { if (b.checked) { olayEkle('basvuru', bugunTr(), ''); toast('Teslim işlendi: durum "SEDAŞ\'ta" oldu'); } else { render(); return; } }
        else if (ak === 'onay') { if (b.checked) { olayEkle('onay', bugunTr(), ''); toast('Onay işlendi'); } else { render(); return; } }
        else { tka.asamalar = tka.asamalar || {}; if (b.checked) tka.asamalar[ak] = bugunTr(); else delete tka.asamalar[ak]; }
        kaydetPlanla(); render(); return;
      case 'olSil': P.takip.olaylar.splice(+b.dataset.i, 1); break;
      case 'anlikAl': anlikAl('Elle kaydedildi'); P.takip.anlikSec = null; toast('Projenin şimdiki hâli kaydedildi'); break;
      case 'revPdf': try { revPdf(); } catch (er) { console.error(er); toast('PDF oluşturulamadı'); } return;
      case 'retIsaret': var tk2 = P.takip = P.takip || {}, rr = (S.M.retNedenleri || [])[+b.dataset.i]; tk2.kontrol = tk2.kontrol || {}; if (b.checked) tk2.kontrol[rr] = true; else delete tk2.kontrol[rr]; kaydetPlanla(); render(); return;
      case 'evrakIsaret': (function () { var tk3 = P.takip = P.takip || {}, fa = evrakFormAdi(); tk3.evrak = tk3.evrak || {}; tk3.evrak[fa] = tk3.evrak[fa] || {}; if (b.checked) tk3.evrak[fa][b.dataset.k] = true; else delete tk3.evrak[fa][b.dataset.k]; })(); kaydetPlanla(); render(); return;
      case 'retSil': e.preventDefault(); S.M.retNedenleri.splice(+b.dataset.i, 1); muellifKaydetPlanla(); render(); return;
      case 'takipGit': S.sekme = 'takip'; render(); return;
      case 'tGit': var tq = (S.tm || [])[+b.dataset.i]; if (!tq) return; if (tq.kk != null && tq.kk >= 0) { kontrolGit(S.R.kontrol[tq.kk]); return; } alanaGit(tq.sekme, tq.id); return;
      case 'kontrolGit': S.sekme = 'kontrol'; render(); window.scrollTo(0, 0); return;
      case 'kuSil': S.kuSilId = b.dataset.id; render(); return;
      case 'kuOrnek': { var op = ornekProje(); yeniProjeAc(op); return; }
      case 'kuSilVazgec': S.kuSilId = null; render(); return;
      case 'kuSilEvet': S.kuSilId = null; projeSilGercek(b.dataset.id); return;
      case 'kuAc': if (b.dataset.id !== S.aktif) { if (S.kirli) { clearTimeout(kayitZamanlayici); kaydet(); } projeAc(b.dataset.id); } S.sekme = 'proje'; render(); window.scrollTo(0, 0); return;
      case 'kuBenzer': kuBenzer(b.dataset.id); return;
      case 'kuYeniAg': yeniProjeAc(sablondanProje('agb')); return;
      case 'agbArac': if (AGB.aktif) agbBitir(); if (!agbCadMi(b.dataset.a)) AGB.secim = []; AGB.olcekP = null; AGB.yazim = ''; AGB.arac = b.dataset.a; KY.yazi = ''; if (AGB.arac !== 'sec') KY.agbSon = AGB.arac; if (document.activeElement === b && !b.matches(':focus-visible')) b.blur(); main.querySelectorAll('[data-act=agbArac]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.a === AGB.arac)); }); agbCadBasla(); agbTuvalCiz(); { var sa = $('#agbSokakAd'); if (sa) { sa.hidden = AGB.arac !== 'sokak'; if (!sa.hidden && !sa.value) sa.focus(); } } return;
      case 'agbBitir': if (AGB.yazim) agbUzunlukGir(); else agbBitir(); return;
      case 'agbOrtho': AGB.ortho = !AGB.ortho; b.setAttribute('aria-pressed', AGB.ortho); return;
      case 'agbOsnap': AGB.osnap = !AGB.osnap; b.setAttribute('aria-pressed', AGB.osnap); return;
      case 'agbSigdir': agbSigdir(); agbTuvalCiz(); return;
      case 'agbGeri': agbGeriAl(); return;
      case 'agbSil': if (AGB.arac === 'sec') { if (AGB.secim.length) agbSeciliSil(); else toast('Önce bir çizgi seçin'); return; } { var Z = agbVaz(); agbKaydetGeri(); ({ parsel: function () { Z.parsel = []; }, bina: function () { Z.bina = []; }, yol: function () { Z.yollar = []; }, sokak: function () { Z.sokaklar = []; }, direk: function () { Z.direk = null; }, kofre: function () { Z.kofre = null; }, kablo: function () { Z.kablo = []; }, ada: function () { Z.adaYazi = null; }, kabloYazi: function () { Z.kabloYazi = null; }, direkYazi: function () { Z.direkYazi = null; }, olcek: function () { Z.olcek = null; }, kirp: function () { } })[AGB.arac](); AGB.aktif = null; agbDegisti(); return; }
      case 'agbGorselSil': if (S.P.agb) { delete S.P.agb.gorsel; } kaydetPlanla(); render(); return;
      case 'agbPdf': try { agbPdf(); } catch (er) { console.error(er); toast('PDF oluşturulamadı'); } return;
      case 'agbHatOner': agbHatOner(); return;
      case 'agbHatDirek': agbHatDirek(); return;
      case 'agbHatAl': agbHatAl(); return;
      case 'agbTkgm': agbTkgmGetir(); return;
      case 'agbSaha': try { agbSaha(); } catch (er) { console.error(er); toast('Saha dosyaları oluşturulamadı: ' + er.message); } return;
      case 'agbParselDxf': try { agbParselDxf(); } catch (er) { console.error(er); toast('Parsel DXF oluşturulamadı: ' + er.message); } return;
      case 'agbDxf': try { agbDxf(); } catch (er) { console.error(er); toast('DXF oluşturulamadı'); } return;
      case 'kuYeni': $('#yeniProje').click(); return;
      case 'kuDurum': S.ku.durum = (b.classList.contains('pano-kut') && S.ku.durum === b.dataset.d) ? '' : b.dataset.d; main.querySelectorAll('.pano-kut').forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.d === S.ku.durum)); }); main.querySelectorAll('.ku-chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.d === S.ku.durum)); }); kuListe(); return;
      case 'rehberGit': S.sekme = 'rehber'; render(); return;
      case 'kayitFiltre': S.kayitFiltre = b.dataset.v || 'sorun'; S.kayitAcik = true; render(); return;
      case 'kuralFiltre': S.kuralFiltre = b.dataset.v || ''; S.kuralAcik = true; render(); return;
      case 'notKapat': notKapat(b.dataset.n); var ns = b.closest('.not-satir'); if (ns) ns.remove(); return;
      case 'muellifGit': { var md = Array.prototype.filter.call(main.querySelectorAll('details.panel'), function (d) { return /Müellif/.test((d.querySelector('summary') || {}).textContent || ''); })[0]; if (md) { md.open = true; md.scrollIntoView({ behavior: 'smooth', block: 'start' }); var i0 = md.querySelector('input'); if (i0) setTimeout(function () { i0.focus({ preventScroll: true }); }, 350); } return; }
      case 'sekmeGit': S.sekme = b.dataset.s; render(); window.scrollTo(0, 0); return;
      case 'projeGit': if (S.kirli) { clearTimeout(kayitZamanlayici); kaydet(); } projeAc(b.dataset.id); return;
      case 'mvGit': S.sekme = 'aboneler'; render(); setTimeout(function () { var e2 = $('#mevcutPanel'); if (e2) e2.scrollIntoView({ behavior: 'smooth' }); }, 50); return;
      case 'mvKaydir': var e3 = $('#mevcutPanel'); if (e3) e3.scrollIntoView({ behavior: 'smooth' }); return;
      case 'mvEkle': (P.mevcutlar = P.mevcutlar || []).push({ ad: 'D-' + ((P.mevcutlar.length + (abs || []).length) + 1), cins: 'KONUT', kurulu: '' }); break;
      case 'mvEkle5': P.mevcutlar = P.mevcutlar || []; for (var q = 0; q < 5; q++) P.mevcutlar.push({ ad: 'D-' + (P.mevcutlar.length + (abs || []).length + 1), cins: 'KONUT', kurulu: '' }); break;
      case 'mvKopya': var src = P.mevcutlar[+b.dataset.i], kp2 = klon(src), mm = String(src.ad || '').match(/^(.*?)(\d+)(\D*)$/); if (mm) kp2.ad = mm[1] + (parseInt(mm[2], 10) + 1) + mm[3]; P.mevcutlar.splice(+b.dataset.i + 1, 0, kp2); break;
      case 'mvSil': P.mevcutlar.splice(+b.dataset.i, 1); break;
      case 'mvTemizle': if (!S.mvSilOnay) { S.mvSilOnay = true; b.textContent = 'Emin misiniz? Tekrar basın'; return; } S.mvSilOnay = false; P.mevcutlar = []; break;
      case 'mvYapistirAc': var yb = $('#mvYapistir'); yb.hidden = !yb.hidden; if (!yb.hidden) $('#mvMetin').focus(); return;
      case 'mvYapistirEkle': var nn = mevcutYapistir(($('#mvMetin') || {}).value); toast(nn ? nn + ' mevcut abone eklendi' : 'Eklenecek satır bulunamadı'); if (!nn) return; break;
      case 'json': yedekJson(); return;
      case 'jsonYukle': $('#dosyaSec').click(); return;
      default: return;
    }
    hesapla(); render(); kaydetPlanla();
    if (odakYol) {   // v185: "Hat ekle" düğmesi ekranda aynı yerde kalır (arka arkaya basılabilir), yeni satır hemen üstünde görünür ve imleç açıklama alanındadır
      var yb = main.querySelector('[data-act="' + act + '"]' + (act === 'altHatEkle' ? '[data-k="' + b.dataset.k + '"]' : ''));
      if (yb) { var dy = yb.getBoundingClientRect().top - dugmeUst; if (Math.abs(dy) > 1) window.scrollBy(0, dy); }
      var oi = main.querySelector('[data-bind="' + odakYol + '"]');
      if (oi) { try { oi.focus({ preventScroll: true }); } catch (er) { oi.focus(); } var rc = oi.getBoundingClientRect(); if (rc.top < 60) window.scrollBy(0, rc.top - 100); }
    }
  });
  document.addEventListener('click', function (e) {   // ⋯ menüsü: dışarı tıklayınca ya da bir işlem seçilince kapanır
    var m = $('#projMenu'); if (!m || !m.open) return;
    if (e.composedPath().indexOf(m) < 0) { m.open = false; if (S.silOnay) { S.silOnay = false; projeListesi(); } return; }
    var b = e.target.closest('.menu-ic [data-act]'); if (b && !/^projeSil(Vazgec)?$/.test(b.dataset.act)) m.open = false;
  });
  document.addEventListener('keydown', function (e) {
    if (S.sekme !== 'tplan' || /INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '')) return;
    if (e.key === 'Escape') { tpGrupKapat(); TPV.secler = []; TPV.olc = null; tpArac('sec'); tpSecAracYenile(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && (TPV.secler || []).length) { e.preventDefault(); tpSecIslem('tpSecSil'); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && TPV.sec != null) { var pl = tpPlan(); if (pl) { e.preventDefault(); geriAdim(); tpSembolSil(pl, TPV.sec); TPV.sec = null; tpDegisti(); } }
  });
  window.addEventListener('resize', function () { if (S.sekme === 'tplan') tpCiz(); });
  // sekme geçiş animasyonu: Web Animations ile (zorunlu yerleşim hesabı yaptırmaz). Desteklenmezse eski sınıf yöntemi.
  function sekmeGecisAnim() {
    var az = false; try { az = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
    if (az) return;
    if (main.animate) { try { main.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' }); return; } catch (e) { } }
    main.classList.remove('gecis'); void main.offsetWidth; main.classList.add('gecis');
  }
  $('#tabs').addEventListener('click', function (e) { var b = e.target.closest('button[data-tab]'); if (!b) return; S.sekme = b.dataset.tab; render(); sekmeGecisAnim(); if (b.scrollIntoView && window.innerWidth <= 900) b.scrollIntoView({ block: 'nearest', inline: 'center' }); try { localStorage.setItem('tuelsan-sekme', S.sekme); } catch (er) { } });
  $('#projSec').addEventListener('change', function (e) {
    if (S.kirli) { clearTimeout(kayitZamanlayici); kaydet(); }
    projeAc(e.target.value);
  });
  $('#yeniProje').addEventListener('click', sablonPencere);
  $('#cogaltProje').addEventListener('click', function () {
    var p = klon(S.P); p.id = yeniId(); delete p.ornek; p.ad = (S.P.ad || 'Proje') + ' (kopya)'; S.P = p; S.aktif = p.id; hesapla(); kaydet(); render(); toast('Proje kopyalandı');
  });
  $('#planSec').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () { dwgCoz(new Uint8Array(rd.result), function (v) { try { planYukle(v, f.name); } catch (er) { console.error(er); toast('DXF okunamadı'); } }); e.target.value = ''; };
    rd.readAsArrayBuffer(f);
  });
  $('#excelSec').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () { try { if (S.kirli) { clearTimeout(kayitZamanlayici); kaydet(); } excelAktar(new Uint8Array(rd.result)); } catch (er) { console.error(er); toast('Excel dosyası okunamadı'); } e.target.value = ''; };
    rd.readAsArrayBuffer(f);
  });
  $('#dosyaSec').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try { var j = JSON.parse(rd.result); if (j && j.format === 'bey-proje-yedek') { topluYedekYukle(j); e.target.value = ''; return; } var p = j.proje || j; if (!p || !Array.isArray(p.aboneler) || p.aboneler.some(function (q) { return !q || typeof q !== 'object' || (q.hatlar != null && !Array.isArray(q.hatlar)); })) throw new Error('biçim');
        p.id = yeniId(); delete p.ornek; S.P = p; S.aktif = p.id; S.abSec = 0; hesapla(); kaydet(); render(); toast('Yedek yüklendi: ' + (p.ad || 'Adsız proje'));
      } catch (er) { toast('Bu dosya bir Bey Proje yedeği değil'); }
      e.target.value = '';
    };
    rd.readAsText(f);
  });
  try { var sk = localStorage.getItem('tuelsan-sekme'); if (sk) S.sekme = sk; } catch (e) { }
  depoBaslat();
})();
