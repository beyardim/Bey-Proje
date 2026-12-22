  // ================================================================================================================
  // v182 — TESİSAT PLANI CAD EKLERİ (arayüz): yay, toplu bağlantı, aralıklı yerleştirme, duvardan offset, stil kopyalama,
  // bağlantı noktası tanımı, katman paneli, renk profili, otomatik bağlantı / T, kopuk uç halkaları, canlı uyarı.
  // Hesap ve veri tesisat_cad.js'tedir; burada yalnız etkileşim vardır. 61_tesisat_cad.js ile aynı kapsamı paylaşır.
  // Kural aynı: yazılım çizilen güzergâhı kendiliğinden değiştirmez; otomatik bağlantı / T yalnız ayar açıksa, çizim bitince çalışır.
  // ================================================================================================================
  var CADEK = { yay: null, toplu: { mesafe: 1.5, pencere: null, bekle: null }, arali: { t: '', aralik: 2, ilk: 1 }, duvar: { mm: 300 }, stil: { kaynak: null }, bp: { hedef: null, ad: '' } };
  ['cad_yay', 'cad_toplu', 'cad_arali', 'cad_duvar', 'cad_stil', 'cad_bp'].forEach(function (k) { CADARAC.push(k); });
  Object.assign(CAD_AD, { cad_yay: 'Yay', cad_toplu: 'Toplu bağlantı', cad_arali: 'Aralıklı yerleştir', cad_duvar: 'Duvardan offset', cad_stil: 'Stil kopyala', cad_bp: 'Bağlantı noktası tanımla' });
  Object.assign(CAD_IP, {
    cad_yay: 'YAY: başlangıç, yay üzerinde bir nokta, bitiş noktasına tıklayın (yay doğru parçalı hat olarak saklanır)',
    cad_toplu: 'TOPLU BAĞLANTI: hatta tıklayın; panelden mesafeyi seçip yakındaki cihazları bağlayın, ya da "Pencere" ile iki köşe tıklayıp pencere içindekileri bağlayın',
    cad_arali: 'ARALIKLI YERLEŞTİRME: hatta tıklayın; panelden sembol türü ve aralığı seçip uygulayın',
    cad_duvar: 'DUVARDAN OFFSET: bir duvara, hattın geçeceği tarafta tıklayın; panelden mesafeyi (mm) ayarlayın',
    cad_stil: 'STİL KOPYALA: önce kaynak hatta, sonra stilin uygulanacağı hatlara tıklayın (Esc: bitir)',
    cad_bp: 'BAĞLANTI NOKTASI TANIMLA: bir sembole ya da panoya tıklayın, sonra bağlantı noktasının olacağı yere tıklayın'
  });
  function cadEkAraci(a) { return ['cad_yay', 'cad_toplu', 'cad_arali', 'cad_duvar', 'cad_stil', 'cad_bp'].indexOf(a) >= 0; }
  function cadEkSifirla() { CADEK.yay = null; CADEK.toplu.bekle = null; CADEK.toplu.pencere = null; CADEK.stil.kaynak = null; CADEK.bp.hedef = null; }
  function cadEkTurler() { var K = window.TuelsanKat, o = []; Object.keys(K.TUR || {}).forEach(function (t) { if (K.TUR[t].g !== 'zayif' && K.TUR[t].g !== 'cihaz') o.push([t, K.TUR[t].ad || t]); }); return o; }
  function cadEkIdUret() { return (window.V && V.kimlik) ? V.kimlik('s') : 's' + Math.random().toString(36).slice(2, 9); }

  // ---------------------------------------------------------------- tıklamalar
  function cadEkTik(pl, w, e) {
    var C = cadM(), a = TPV.arac;
    if (a === 'cad_yay') {
      var im = cadImlec(pl, w, CADEK.yay && CADEK.yay.length ? CADEK.yay[CADEK.yay.length - 1] : null); CAD.imlec = im; CADEK.yay = CADEK.yay || [];
      CADEK.yay.push(im.p);
      if (CADEK.yay.length < 3) { cadBilgi('YAY: ' + (CADEK.yay.length === 1 ? 'yay üzerinde bir noktaya' : 'bitiş noktasına') + ' tıklayın'); tpCiz(); return true; }
      geriIzle(); var r = C.yayEkle(pl, CADEK.yay[0], CADEK.yay[1], CADEK.yay[2]); CADEK.yay = null;
      if (!cadSonuc(r)) return true; CAD.sec = [r.hat.id]; cadBilgi('Yay eklendi: ' + cadFmt(C.uzunluk(r.hat.pts)) + ' m'); cadOtoUygula(pl, r.hat); cadDeg(); tpSecPanel(); return true;
    }
    if (a === 'cad_toplu') {
      var T = CADEK.toplu;
      if (T.bekle) { var pt = cadImlec(pl, w, null).p; if (!T.bekle.a) { T.bekle.a = pt; cadBilgi('PENCERE: ikinci köşeye tıklayın'); tpCiz(); return true; }
        var pc = [Math.min(T.bekle.a[0], pt[0]), Math.min(T.bekle.a[1], pt[1]), Math.max(T.bekle.a[0], pt[0]), Math.max(T.bekle.a[1], pt[1])]; T.bekle = null; T.pencere = pc; cadEkKomut('topluUygula'); return true; }
      var hy = cadHatYakin(pl, w); if (!hy) { CAD.sec = []; tpSecPanel(); tpCiz(); return true; } CAD.sec = [hy.hat.id]; tpSecPanel(); tpCiz(); return true;
    }
    if (a === 'cad_arali') { var ha = cadHatYakin(pl, w); if (!ha) { CAD.sec = []; tpSecPanel(); tpCiz(); return true; } CAD.sec = [ha.hat.id]; tpSecPanel(); tpCiz(); return true; }
    if (a === 'cad_duvar') {
      var Mi = tpMimari(pl); if (!Mi) { cadBilgi('Önce mimari plan (DXF) yükleyin', true); return true; }
      geriIzle(); var rd = C.duvarOfset(pl, Mi, w, Math.max(CADEK.duvar.mm, 1) / 1000);
      if (!cadSonuc(rd)) return true; CAD.sec = [rd.hat.id]; cadBilgi('Duvardan ' + CADEK.duvar.mm + ' mm uzaklıkta ' + cadFmt(rd.uzunluk) + ' m hat eklendi'); cadOtoUygula(pl, rd.hat); cadDeg(); tpSecPanel(); return true;
    }
    if (a === 'cad_stil') {
      var hs = cadHatYakin(pl, w); if (!hs) return true;
      if (!CADEK.stil.kaynak) { if (!hs.hat.linye) { cadBilgi('Kaynak hat bir linyeye atanmamış', true); return true; } CADEK.stil.kaynak = hs.hat.id; CAD.sec = [hs.hat.id]; cadBilgi('STİL KOPYALA: şimdi stilin uygulanacağı hatlara tıklayın (Esc: bitir)'); tpCiz(); return true; }
      if (hs.hat.id === CADEK.stil.kaynak) return true;
      if (C.katmanKilitli(pl, hs.hat)) { cadBilgi('Bu hattın katmanı kilitli', true); return true; }
      geriIzle(); var rs = C.stilKopyala(pl, CADEK.stil.kaynak, [hs.hat.id]); if (cadSonuc(rs, 'Stil uygulandı')) { cadDeg(); tpSecPanel(); } return true;
    }
    if (a === 'cad_bp') {
      var B = CADEK.bp;
      if (!B.hedef) { var q = cadSembolYakin(pl, w), pn = q ? null : cadPanoYakin(pl, w);
        if (q) { if (!q.id) { cadBilgi('Sembolün kimliği yok; planı yeniden açın', true); return true; } B.hedef = { tip: 'sembol', id: q.id }; } else if (pn) B.hedef = { tip: 'pano', id: pn.id || 'ana' }; else { cadBilgi('Bir sembole ya da panoya tıklayın'); return true; }
        cadBilgi('Şimdi bağlantı noktasının olacağı yere tıklayın (OSNAP açıksa yakalar)'); tpSecPanel(); tpCiz(); return true; }
      var pi = cadImlec(pl, w, null).p; geriIzle(); var rb = C.bpEkle(pl, B.hedef, pi, B.ad || ''); if (!cadSonuc(rb, 'Bağlantı noktası eklendi')) return true; cadBilgi('Bağlantı noktası eklendi; BAĞLANTI aracıyla hat bağlanabilir'); cadDeg(); tpSecPanel(); return true;
    }
    return false;
  }
  // otomatik bağlantı / T: yalnız ayar açıksa ve yalnız yeni çizilen hat için
  function cadOtoUygula(pl, h) {
    var C = cadM(), A = cadAyar(pl), s = [];
    if (A.otoT) { var t = C.otoT(pl, h.id, 0.05); if (t.say) s.push(t.say + ' T bağlantısı'); }
    if (A.otoBagla) { var b = C.otoBagla(pl, h.id, 0.06); if (b.say) s.push(b.say + ' cihaz / pano bağlantısı'); }
    if (s.length) toast('Otomatik: ' + s.join(', ') + ' kuruldu');
  }

  // ---------------------------------------------------------------- komutlar (paneller)
  function cadEkKomut(k) {
    var pl = tpPlan(), C = cadM(); if (!pl) return false; var h = cadSecHatlar(pl)[0], T = CADEK.toplu, A = cadAyar(pl);
    if (k === 'topluUygula') {
      if (!h) { toast('Önce bir hat seçin'); return true; } var K = window.TuelsanKat; geriIzle();
      var r = C.cihazlariBagla(pl, h.id, T.pencere ? { pencere: T.pencere } : { mesafe: T.mesafe }, K.TUR); T.pencere = null;
      if (!r.ok) { toast(r.msg || 'Bağlanacak cihaz bulunamadı'); tpSecPanel(); return true; } toast(r.say + ' cihaz bağlandı' + (r.atlanan.length ? ' · ' + r.atlanan.length + ' atlandı: ' + r.atlanan.slice(0, 2).join('; ') : '')); cadDeg(); tpSecPanel(); return true; }
    if (k === 'topluPencere') { T.bekle = { a: null }; cadBilgi('PENCERE: birinci köşeye tıklayın'); tpCiz(); return true; }
    if (k === 'araliUygula') {
      if (!h) { toast('Önce bir hat seçin'); return true; } var P = CADEK.arali; if (!P.t) { toast('Sembol türünü seçin'); return true; }
      geriIzle(); var ra = C.araliklaYerlestir(pl, h.id, { t: P.t, aralik: P.aralik, ilk: P.ilk }, cadEkIdUret); if (!ra.ok) { toast(ra.msg || 'Yerleştirilemedi'); return true; }
      try { V.kimlikVer(S.P); } catch (x) { /* kimlikler kayıtta atanır */ } toast(ra.say + ' sembol yerleştirildi ve hatta bağlandı'); cadDeg(); tpSecPanel(); return true; }
    if (k === 'stilBitir') { CADEK.stil.kaynak = null; CAD.sec = []; tpSecPanel(); tpCiz(); return true; }
    if (k === 'bpIptal') { CADEK.bp.hedef = null; tpSecPanel(); tpCiz(); return true; }
    if (k.indexOf('bpSil:') === 0) { var p = k.split(':'); geriIzle(); var r2 = C.bpSil(pl, { tip: p[1], id: p[2] }, p[3]); if (cadSonuc(r2, 'Nokta silindi')) { cadDeg(); tpSecPanel(); } return true; }
    if (k === 'katmanHepsi') { geriIzle(); C.katmanHepsiAc(pl); cadDeg(); tpSecPanel(); return true; }
    if (k.indexOf('katmanIzole:') === 0) { geriIzle(); C.katmanIzole(pl, k.slice(12)); cadDeg(); tpSecPanel(); return true; }
    if (k === 'kopukGoster') { A.kopukGoster = A.kopukGoster === false; kaydetPlanla(); tpCiz(); return true; }
    return false;
  }

  // ---------------------------------------------------------------- paneller
  function cadEkSayi(v) { var x = parseFloat(String(v).replace(',', '.')); return isNaN(x) ? 0 : x; }
  function cadEkCerceve() { return '<div class="agb-arac cad-panel" style="margin-top:8px;flex-direction:column;align-items:stretch;gap:6px;border:1px solid var(--cizgi,#d0d7de);border-radius:8px;padding:8px">'; }
  function cadEkUyariHtml(pl, h) {
    var u = cadM().hatUyari(pl, h.id); return u.length ? '<span class="note" style="margin:0;color:#e8590c">⚠ ' + u.map(esc).join(' · ') + '</span>' : '';
  }
  function cadEkPanel(pl) {
    var C = cadM(), a = TPV.arac, H = cadSecHatlar(pl), h0 = cadEkCerceve(), g = function (k, ad, v, w, ip) { return '<label class="agb-opak">' + ad + ' <input data-cadek="' + k + '" class="num" style="width:' + (w || 5) + 'em" value="' + esc(v == null ? '' : v) + '"' + (ip ? ' title="' + esc(ip) + '"' : '') + '></label>'; };
    if (a === 'cad_toplu') {
      var T = CADEK.toplu; return h0 + '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>Toplu bağlantı</b><span class="note" style="margin:0">' + (H.length ? esc(H[0].id) + ' seçili' : 'bir hatta tıklayın') + '</span>' +
        g('toplu.mesafe', 'Mesafe (m)', String(T.mesafe).replace('.', ','), 4, 'Hatta bu uzaklıktan yakın, bağlı olmayan cihazlar bağlanır') +
        '<button class="btn sm pri" data-cadkom="topluUygula" type="button"' + (H.length ? '' : ' disabled') + '>Yakındakileri bağla</button><button class="btn sm" data-cadkom="topluPencere" type="button"' + (H.length ? '' : ' disabled') + '>Pencere seç…</button></div>' +
        '<span class="note" style="margin:0">Hat üzerindeki cihaz köşeyle, uzaktakiler dik açılı dalla bağlanır. Ana güzergâh değişmez; zayıf akım cihazları atlanır.</span>' + (H.length ? cadEkUyariHtml(pl, H[0]) : '') + '</div>';
    }
    if (a === 'cad_arali') {
      var P = CADEK.arali, tur = cadEkTurler(); if (!P.t && tur.length) P.t = tur[0][0];
      return h0 + '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>Aralıklı yerleştirme</b><span class="note" style="margin:0">' + (H.length ? esc(H[0].id) + ' · ' + cadFmt(C.uzunluk(H[0].pts)) + ' m' : 'bir hatta tıklayın') + '</span>' +
        '<label class="agb-opak">Sembol <select data-cadek="arali.t">' + tur.map(function (t) { return '<option value="' + esc(t[0]) + '"' + (P.t === t[0] ? ' selected' : '') + '>' + esc(t[1]) + '</option>'; }).join('') + '</select></label>' +
        g('arali.aralik', 'Aralık (m)', String(P.aralik).replace('.', ','), 4) + g('arali.ilk', 'İlk (m)', String(P.ilk).replace('.', ','), 4, 'Hat başından ilk sembole uzaklık') +
        '<button class="btn sm pri" data-cadkom="araliUygula" type="button"' + (H.length ? '' : ' disabled') + '>Yerleştir</button></div><span class="note" style="margin:0">Her sembol hat üzerinde köşe oluşturur ve otomatik bağlanır; hat linyeye atanmamışsa yeni linye alır.</span></div>';
    }
    if (a === 'cad_duvar') return h0 + '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>Duvardan offset</b>' + g('duvar.mm', 'Mesafe (mm)', CADEK.duvar.mm, 5, 'Duvar yüzünden hat eksenine') + '<span class="note" style="margin:0">Duvarın tıkladığınız tarafında, o duvar doğrultusundaki bitişik parçalar boyunca hat çizilir.</span></div></div>';
    if (a === 'cad_stil') return h0 + '<div class="row" style="gap:8px;align-items:center"><b>Stil kopyala</b><span class="note" style="margin:0">' + (CADEK.stil.kaynak ? 'Kaynak: ' + esc(CADEK.stil.kaynak) + ' · hedef hatlara tıklayın' : 'Kaynak hatta tıklayın') + '</span><button class="btn sm" data-cadkom="stilBitir" type="button">Bitir</button></div><span class="note" style="margin:0">Tür, faz, kablo, kesit, koruma, kat geçişi, montaj payı, paralel kablo ve renk kopyalanır; numara ve ad kopyalanmaz.</span></div>';
    if (a === 'cad_bp') {
      var B = CADEK.bp, nesne = null, liste = '';
      var tum = []; (pl.semboller || []).forEach(function (q) { if (q.bp && q.bp.length) q.bp.forEach(function (b) { tum.push({ tip: 'sembol', id: q.id, b: b, ad: q.t }); }); });
      C.panolar(pl).forEach(function (pn) { (pn.bp || []).forEach(function (b) { tum.push({ tip: 'pano', id: pn.id || 'ana', b: b, ad: pn.ad || pn.id || 'Pano' }); }); });
      liste = tum.length ? '<div class="note" style="margin:0">Tanımlı noktalar: ' + tum.map(function (x) { return esc(x.ad) + ' / ' + esc(x.b.ad) + ' <button class="btn sm dan" data-cadkom="bpSil:' + x.tip + ':' + esc(x.id) + ':' + esc(x.b.id) + '" type="button" title="Bağlı hat varsa silinemez">×</button>'; }).join(' · ') + '</div>' : '';
      return h0 + '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>Bağlantı noktası tanımla</b><span class="note" style="margin:0">' + (B.hedef ? 'Hedef: ' + esc(B.hedef.tip) + ' · noktanın yerine tıklayın' : 'Sembol ya da panoya tıklayın') + '</span>' +
        '<label class="agb-opak">Ad <input data-cadek="bp.ad" style="width:9em" value="' + esc(B.ad) + '" placeholder="örn. Buat çıkışı"></label>' + (B.hedef ? '<button class="btn sm" data-cadkom="bpIptal" type="button">Hedefi değiştir</button>' : '') + '</div>' + liste + '</div>';
    }
    return '';
  }
  // çoklu hat seçiminde toplu özellik
  function cadEkTopluPanel(pl) {
    var C = cadM(), H = cadSecHatlar(pl); if (H.length < 2) return '';
    var ortak = function (k) { var v = H.map(function (h) { return h.linye ? h.linye[k] : undefined; }); return v.every(function (x) { return x === v[0]; }) ? v[0] : undefined; };
    var sel = function (k, ad, sec) { var o = ortak(k); return '<label class="agb-opak">' + ad + ' <select data-cadtoplu="' + k + '"><option value="__"' + (o === undefined ? ' selected' : '') + '>— karışık —</option>' + sec.map(function (s) { return '<option value="' + esc(s[0]) + '"' + (o === s[0] ? ' selected' : '') + '>' + esc(s[1]) + '</option>'; }).join('') + '</select></label>'; };
    return cadEkCerceve() + '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>' + H.length + ' hat seçili (toplu özellik)</b>' +
      sel('tur', 'Tür', [['', 'Tanımsız'], ['priz', 'Priz'], ['isik', 'Aydınlatma'], ['cihaz', 'Özel cihaz']]) + sel('faz', 'Faz', [['', '—'], ['R', 'R'], ['S', 'S'], ['T', 'T'], ['RST', 'RST']]) +
      '<label class="agb-opak">Kablo <input data-cadtoplu="kablo" style="width:6em" placeholder="' + esc(ortak('kablo') == null ? 'karışık' : ortak('kablo')) + '"></label><label class="agb-opak">Kesit <input data-cadtoplu="kesit" class="num" style="width:4em" placeholder="' + esc(ortak('kesit') == null ? 'karışık' : ortak('kesit')) + '"></label><label class="agb-opak">Koruma <input data-cadtoplu="koruma" style="width:5em" placeholder="' + esc(ortak('koruma') == null ? 'karışık' : ortak('koruma')) + '"></label>' +
      '<button class="btn sm" data-cadkom="iptal" type="button">Seçimi bırak</button></div><span class="note" style="margin:0">Değiştirdiğiniz alan tüm seçili hatlara uygulanır; linyesi olmayan hatlar yeni linye alır. Numara ve ad değişmez.</span></div>';
  }
  function cadEkBagla(el, pl) {
    var C = cadM();
    el.querySelectorAll('[data-cadek]').forEach(function (i) { i.addEventListener('change', function () {
      var k = i.dataset.cadek, v = i.value;
      if (k === 'toplu.mesafe') CADEK.toplu.mesafe = Math.max(0.1, cadEkSayi(v)) || 1.5;
      else if (k === 'arali.t') CADEK.arali.t = v; else if (k === 'arali.aralik') CADEK.arali.aralik = Math.max(0.2, cadEkSayi(v)) || 2; else if (k === 'arali.ilk') CADEK.arali.ilk = Math.max(0, cadEkSayi(v));
      else if (k === 'duvar.mm') CADEK.duvar.mm = Math.max(1, cadEkSayi(v)) || 300; else if (k === 'bp.ad') CADEK.bp.ad = v; }); });
    el.querySelectorAll('[data-cadtoplu]').forEach(function (i) { i.addEventListener('change', function () {
      var k = i.dataset.cadtoplu, v = i.value; if (v === '__' || v === '') { if (!(k === 'tur' || k === 'faz') || v === '__') return; }
      var o = {}; o[k] = v; geriIzle(); var r = C.topluLinye(pl, CAD.sec.slice(), o); if (cadSonuc(r, r.say + ' hat güncellendi')) { cadDeg(); tpSecPanel(); } }); });
  }

  // ---------------------------------------------------------------- ekran: kopuk uç halkaları, yay / pencere / bağlantı noktası göstergeleri
  function cadEkCiz(g, pl, dpr) {
    var C = cadM(), A = cadAyar(pl), im = CAD.imlec;
    if (A.kopukGoster !== false && ((pl.cad && pl.cad.hatlar) || []).length) {
      g.save(); g.strokeStyle = '#e03131'; g.lineWidth = 2 * dpr;
      C.kopukUclar(pl).forEach(function (u) { var e = tpEk(u.p[0], u.p[1]); g.beginPath(); g.arc(e[0], e[1], 7 * dpr, 0, 6.3); g.stroke(); });
      g.restore();
    }
    if (TPV.arac === 'cad_yay' && CADEK.yay && CADEK.yay.length) {
      var pts = CADEK.yay.slice(); if (im) pts.push(im.p); g.save(); g.strokeStyle = '#e8590c'; g.lineWidth = 2.4 * dpr; g.setLineDash([6 * dpr, 4 * dpr]); g.beginPath();
      var yp = pts.length === 3 ? C.yayNoktalari(pts[0], pts[1], pts[2]) : pts; if (!yp) yp = pts; yp.forEach(function (q, i) { var e = tpEk(q[0], q[1]); if (i) g.lineTo(e[0], e[1]); else g.moveTo(e[0], e[1]); }); g.stroke(); g.restore();
    }
    var T = CADEK.toplu;
    if (TPV.arac === 'cad_toplu' && T.bekle && T.bekle.a && im) { var a1 = tpEk(T.bekle.a[0], T.bekle.a[1]), b1 = tpEk(im.p[0], im.p[1]); g.save(); g.strokeStyle = '#2f6fed'; g.fillStyle = 'rgba(47,111,237,.10)'; g.setLineDash([5 * dpr, 3 * dpr]); g.lineWidth = 1.2 * dpr; g.fillRect(Math.min(a1[0], b1[0]), Math.min(a1[1], b1[1]), Math.abs(b1[0] - a1[0]), Math.abs(b1[1] - a1[1])); g.strokeRect(Math.min(a1[0], b1[0]), Math.min(a1[1], b1[1]), Math.abs(b1[0] - a1[0]), Math.abs(b1[1] - a1[1])); g.restore(); }
    if (TPV.arac === 'cad_bp' || (pl.semboller || []).some(function (q) { return q.bp && q.bp.length; })) {
      g.save(); g.fillStyle = '#7048e8'; (pl.semboller || []).forEach(function (q) { (q.bp || []).forEach(function (b) { var p = C.sembolBP(q).filter(function (x) { return x.id === b.id; })[0]; if (!p) return; var e = tpEk(p.p[0], p.p[1]); g.beginPath(); g.arc(e[0], e[1], 3.2 * dpr, 0, 6.3); g.fill(); }); }); g.restore();
    }
    if (TPV.arac === 'cad_bp' && CADEK.bp.hedef) { var hp = CADEK.bp.hedef.tip === 'sembol' ? (pl.semboller || []).filter(function (q) { return q.id === CADEK.bp.hedef.id; })[0] : C.panoBul(pl, CADEK.bp.hedef.id); if (hp) { var c = hp.x != null ? tpEk(hp.x, hp.y) : null; if (c) { g.save(); g.strokeStyle = '#7048e8'; g.lineWidth = 2.5 * dpr; g.beginPath(); g.arc(c[0], c[1], 14 * dpr, 0, 6.3); g.stroke(); g.restore(); } } }
  }

  // ---------------------------------------------------------------- araç çubuğu: gelişmiş menü ek girişleri + katman paneli + ayarlar
  function cadEkKatSatirlari(pl) {   // katman satırları (v184: serbest çizim katmanları da listelenir; menüyü yeniden kurmadan yenilenebilir)
    var C = cadM(), A = cadAyar(pl), kap = A.katmanKapali || {}, kil = A.katmanKilitli || {};
    return C.katmanAdlari().concat(sbKatmanlar(pl)).map(function (k) { return '<div style="display:flex;gap:8px;align-items:center;white-space:nowrap"><label class="agb-opak" style="margin:0" title="Göster / gizle (ekranda, PDF ve DXF çıktısında)"><input type="checkbox" data-cadkat="' + esc(k) + '"' + (kap[k] ? '' : ' checked') + '> ' + esc(k) + '</label><label class="agb-opak" style="margin:0" title="Kilitle: bu katmandaki hatlar seçilemez ve düzenlenemez"><input type="checkbox" data-cadkil="' + esc(k) + '"' + (kil[k] ? ' checked' : '') + '> kilit</label><button class="btn sm ikincil" type="button" data-cadkom="katmanIzole:' + esc(k) + '" title="Yalnız bu katmanı göster">İzole</button></div>'; }).join('');
  }
  function cadEkMenuHtml(pl, ar) {
    var C = cadM(), A = cadAyar(pl), a = function (k, ad) { return ar(k, ad, CAD_IP[k]); };
    var ch = function (k, ad, ip, acik) { return '<label class="agb-opak" style="margin:0" title="' + esc(ip) + '"><input type="checkbox" data-cadayar="' + k + '"' + (acik ? ' checked' : '') + '> ' + ad + '</label>'; };
    var kap = A.katmanKapali || {}, kil = A.katmanKilitli || {};
    var kat = cadEkKatSatirlari(pl);
    return '<details class="acilir"><summary class="btn sm" title="Çizim yardımcıları">Çizim araçları ▾</summary><div class="acilir-ic" style="display:grid;gap:4px">' + a('cad_yay', 'Yay') + a('cad_toplu', 'Toplu bağlantı') + a('cad_arali', 'Aralıklı yerleştir') + a('cad_duvar', 'Duvardan offset') + a('cad_stil', 'Stil kopyala') + a('cad_bp', 'Bağlantı noktası tanımla') + '</div></details>' +
      '<details class="acilir"><summary class="btn sm" title="Katmanlar, renk profili ve otomatik davranışlar">Katmanlar / ayarlar ▾</summary><div class="acilir-ic" style="display:grid;gap:4px;min-width:260px">' +
      '<b style="font-size:12px">Katmanlar</b><div id="cadKatListe" style="display:grid;gap:4px">' + kat + '</div>' + '<button class="btn sm" type="button" data-cadkom="katmanHepsi">Hepsini göster, kilitleri aç</button>' +
      '<b style="font-size:12px;margin-top:6px">Renk profili</b><select data-cadayar="renkProfil">' + [['linye', 'Linye numarası'], ['faz', 'Faz'], ['tur', 'Tür (priz / aydınlatma)'], ['pano', 'Pano']].map(function (r) { return '<option value="' + r[0] + '"' + ((A.renkProfil || 'linye') === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select>' +
      '<b style="font-size:12px;margin-top:6px">Davranış</b>' +
      ch('otoBagla', 'Otomatik bağlantı (çizim bitince, uç cihaza / panoya değiyorsa)', 'Varsayılan kapalı: elektriksel bağlantı yalnız siz isterseniz kurulur', !!A.otoBagla) + ch('otoT', 'Otomatik T (ucu başka hattın gövdesine değen hat)', 'Varsayılan kapalı', !!A.otoT) +
      ch('duvarPolar', 'Duvar yönlerini POLAR\'a ekle', 'POLAR açıkken imlecin yakınındaki duvarların doğrultusu da yakalanır', A.duvarPolar !== false) + ch('sicrama', 'Kesişimde sıçrama yayı (yalnız görünüm)', 'Hatlar kesişince sonraki hat küçük yayla atlar; elektriksel bağlantı kurmaz', A.sicrama !== false) + ch('kopukGoster', 'Kopuk uçları kırmızı halkayla göster', 'Hiçbir şeye bağlı olmayan hat uçları', A.kopukGoster !== false) +
      '<label class="agb-opak" style="margin:0">Uzun hat uyarısı (m) <input data-cadayar="uzunUyari" class="num" style="width:4em" value="' + esc(A.uzunUyari || 30) + '"></label></div></details>';
  }
  main.addEventListener('change', function (e) {
    var t = e.target, pl = tpPlan(), C = cadM(); if (!pl || !t || !t.dataset || !C) return; var A = cadAyar(pl);
    if (t.dataset.cadayar) { var k = t.dataset.cadayar; if (t.type === 'checkbox') A[k] = t.checked; else if (k === 'uzunUyari') { var v = cadEkSayi(t.value); A[k] = v > 0 ? v : 30; } else A[k] = t.value; kaydetPlanla(); cadDeg(); tpSecPanel(); }
    else if (t.dataset.cadkat) { A.katmanKapali = A.katmanKapali || {}; if (t.checked) delete A.katmanKapali[t.dataset.cadkat]; else A.katmanKapali[t.dataset.cadkat] = 1; kaydetPlanla(); cadDeg(); }
    else if (t.dataset.cadkil) { A.katmanKilitli = A.katmanKilitli || {}; if (t.checked) A.katmanKilitli[t.dataset.cadkil] = 1; else delete A.katmanKilitli[t.dataset.cadkil]; CAD.sec = CAD.sec.filter(function (id) { var h = C.hatBul(pl, id); return h && !C.katmanKilitli(pl, h); }); kaydetPlanla(); cadDeg(); tpSecPanel(); }
  });
