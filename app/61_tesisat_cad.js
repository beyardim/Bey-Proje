  // ================================================================================================================
  // v176 — TESİSAT PLANI: MANUEL LİNYE ÇİZİMİ, OFFSET, OSNAP, GRIP, T BAĞLANTISI VE CİHAZ BAĞLANTISI (arayüz)
  // Veri ve hesap tesisat_cad.js'tedir (saf modül, testli). Burada yalnız etkileşim, ekran çizimi ve paneller vardır.
  // Kurallar: yazılım kullanıcının çizdiği güzergâhı ASLA kendiliğinden değiştirmez; OSNAP yalnız konum yakalar,
  // elektriksel bağlantı yalnız BAĞLANTI / T BAĞLANTISI araçlarıyla kurulur. Geri alma: projenin genel anlık görüntüsü.
  // ================================================================================================================
  var CAD = { cizim: null, imlec: null, sec: [], panoSec: null, grip: null, surukle: null, ofs: { taraf: 'sol', adet: 1 }, bagla: null, t: null, hareket: null, birle: null, pen: null, silOnay: null, ipucu: '' };
  var CADARAC = ['cad_cizim', 'cad_offset', 'cad_bagla', 'cad_t', 'cad_move', 'cad_copy', 'cad_grip', 'cad_join', 'cad_linbir', 'cad_trim', 'cad_extend', 'cad_sil', 'cad_kir', 'cad_gerdir'];
  var CAD_AD = { cad_cizim: 'Linye çiz', cad_offset: 'OFFSET', cad_bagla: 'Bağlantı', cad_t: 'T bağlantısı', cad_move: 'MOVE', cad_copy: 'COPY', cad_grip: 'GRIP', cad_join: 'JOIN', cad_linbir: 'Linye birleştir', cad_trim: 'TRIM', cad_extend: 'EXTEND', cad_sil: 'DELETE', cad_kir: 'BREAK', cad_gerdir: 'STRETCH' };
  var CAD_IP = {
    cad_cizim: 'Hat çiz: panodan sembollere kabaca tıklayın; bitince düzeltilir ve değdiği sembollere bağlanır. Enter / çift tık: bitir · Esc: iptal · Backspace: son noktayı geri al · sayı yazıp Enter: uzunluk (2,5) veya uzunluk<açı (2,5<45)',
    cad_offset: 'OFFSET: paralel kopyalanacak hatlara tıklayın (Shift: çoklu), sağdaki panelden mesafe ve tarafı seçip Uygula',
    cad_bagla: 'BAĞLANTI: hattın bir köşesine (ya da hat üzerine) tıklayın, sonra priz / anahtar / armatür / pano bağlantı noktasına tıklayın (ters sırada da olur)',
    cad_t: 'T BAĞLANTISI: ana hat üzerinde dalın çıkacağı noktaya tıklayın, dal köşelerini tıklayıp Enter ile bitirin',
    cad_move: 'MOVE: hat(lar) seçin (Shift: çoklu), taban noktasına, sonra hedef noktaya tıklayın',
    cad_copy: 'COPY: hat(lar) seçin, taban noktasına, sonra hedef noktaya tıklayın (kopya yeni geometridir; linye bilgisi isteğe bağlı)',
    cad_grip: 'GRIP: hattı seçin; köşeyi sürükleyin, orta noktaya tıklayıp köşe ekleyin, köşeye sağ tık / Delete ile köşeyi silin',
    cad_linbir: 'Linye birleştir: kalacak linyenin hattına, sonra ona katılacak linyenin hattına tıklayın. Aynı numaralı tek linye olurlar',
    cad_join: 'JOIN: birleştirilecek iki hatta sırayla tıklayın (uçları aynı noktada olmalı)',
    cad_trim: 'TRIM: kesen hatlar arasında kalan parçaya tıklayın; parça silinir',
    cad_extend: 'EXTEND: uzatılacak hattın ucuna yakın tıklayın; doğrultusunda ilk kesen hatta uzar',
    cad_sil: 'DELETE: silinecek hatta tıklayın (bağlantısı varsa uyarı verir, ikinci tıklama onaylar)',
    cad_kir: 'BREAK: hattı kırmak istediğiniz noktaya tıklayın (iki parça olur)',
    cad_gerdir: 'STRETCH: pencerenin iki köşesine tıklayın, sonra taban noktasına ve hedef noktaya'
  };
  function cadM() { return window.TuelsanCad || null; }
  function cadAcik() { return TPV.arac && TPV.arac.indexOf('cad_') === 0; }
  function cadPanoYasla(pl) { return cadM() && cadM().veri(pl).ayar.panoYasla === 'Evet'; }
  function cadAyar(pl) { return cadM().veri(pl).ayar; }
  function cadTol(pl) { return (cadAyar(pl).yakalaPx || 12) * (window.devicePixelRatio || 1) / (TPV.s || 1); }
  function cadFmt(v, n) { return (+v).toFixed(n == null ? 2 : n).replace('.', ','); }
  function cadDeg() { tpDegisti(); cadDurumYenile(); }

  // ---- imleç: OSNAP + ORTHO / POLAR (OSNAP önceliklidir; yakalanmamışsa ORTHO / POLAR uygulanır)
  function cadImlec(pl, w, ref, opt) {
    var C = cadM(), A = cadAyar(pl), tol = cadTol(pl), Mi = tpMimari(pl), yk = null, kis = null, p = w.slice();
    yk = C.yakala(pl, w, { tol: tol, ref: ref || null, Mi: Mi, haric: opt && opt.haric });
    var izl = cadAcik() && A.osnapAcik !== false ? cadIzle(C, yk, ref, w, tol * 0.7) : null;   // v240
    if (yk) { p = yk.p.slice(); if (ref) kis = { uz: Math.hypot(p[0] - ref[0], p[1] - ref[1]), aci: C.aciDeg(ref, p), tip: 'osnap' }; }
    else if (izl) { p = izl.p.slice(); if (ref) kis = { uz: Math.hypot(p[0] - ref[0], p[1] - ref[1]), aci: C.aciDeg(ref, p), tip: 'iz' }; }
    else if (ref) { kis = C.kisitla(ref, w, { ortho: !!A.ortho, polar: !!A.polar && !A.ortho, polarAci: A.polarAci, polarTol: A.polarTol, ekAci: (A.polar && !A.ortho && A.duvarPolar !== false && Mi) ? C.yakinDuvarAci(Mi, w, 3) : [] }); p = kis.p.slice(); }
    var sonuc = { p: [+p[0].toFixed(3), +p[1].toFixed(3)], snap: yk, kis: kis, iz: yk ? null : izl };
    return sbImlecEk(pl, w, sonuc, ref);   // v184: serbest çizim nesnelerinin uç / orta / merkez noktaları
  }
  // v240: imleç bir uçta 0,2 sn beklerse o nokta izlenir (en çok 3); hizasına gelince yeşil kesik çizgi çıkar. Tıklayınca izleme sıfırlanır
  function cadIzle(C, yk, ref, w, tol) {
    var now = Date.now(), B = CAD.izB, k = yk && /^(uc|kesisim|orta|sembol|pano|merkez|dugum)$/.test(yk.tip) ? yk.p[0].toFixed(3) + ',' + yk.p[1].toFixed(3) : null; CAD.izl = CAD.izl || [];
    if (B && now - B.t >= 200 && !CAD.izl.some(function (q) { return Math.hypot(q[0] - B.p[0], q[1] - B.p[1]) < 0.004; })) CAD.izl = CAD.izl.concat([B.p]).slice(-3);
    if (!k) CAD.izB = null; else if (!B || B.k !== k) CAD.izB = { k: k, p: yk.p.slice(), t: now }; return yk ? null : C.izle(CAD.izl, ref, w, tol);
  }
  function cadIzSil() { CAD.izl = []; CAD.izB = null; }
  function cadHatYakin(pl, w, px) {   // fare noktasına en yakın hat: { hat, seg, p, d, k (en yakın köşe | -1) }
    var C = cadM(), en = null, tol = (px || 12 * (window.devicePixelRatio || 1)) / TPV.s;
    ((pl.cad && pl.cad.hatlar) || []).forEach(function (h) {
      if (C.katmanKilitli(pl, h)) return;   // kilitli ya da kapalı katman: seçilemez
      var r = C.polyYakin(C.belParca(h) ? C.gorPts(h) : h.pts, w); if (!r || r.d > tol) return;
      if (!en || r.d < en.d) {
        var kk = -1, kd = Infinity; h.pts.forEach(function (q, i) { var d = Math.hypot(q[0] - w[0], q[1] - w[1]); if (d < kd) { kd = d; kk = i; } });
        en = { hat: h, seg: r.seg, p: r.p, d: r.d, k: kd <= tol ? kk : -1 };
      }
    });
    return en;
  }
  function cadSembolYakin(pl, w, px) { var i = tpYakin(pl, w, px || 14 * (window.devicePixelRatio || 1)); return i >= 0 ? pl.semboller[i] : null; }
  // ---- v245 (kullanıcı kararı): seçili ana panonun iki kenarında tutamaç. Çekilen kenar gider, öbürü ve linyeler yerinde kalır; çıkan linyenin 4 cm yanından içeri girmez
  function panoTut(pl) {
    if (TPV.arac !== 'sec' || CAD.panoSec !== 'ana' || !pl.pano || pl.pano.r == null || pl.stil !== 'proje') return null; var a = pl.pano.r * Math.PI / 180, n = [Math.cos(a), Math.sin(a)], t = [n[1], -n[0]], P = pl.pano, L = tpLinyeler(pl), D = window.TuelsanDuzen, e = D.panoEn(P, L.length), h = D.PROFIL.panoDer;
    var nok = function (u) { return [P.x + u * t[0] + n[0] * h / 2, P.y + u * t[1] + n[1] * h / 2]; }; return { t: t, n: n, h: h, sol: e.sol, sag: e.sag, L: [{ yan: 'sol', p: nok(-e.sol) }, { yan: 'sag', p: nok(e.sag) }], lin: L };
  }
  function panoEnAz(pl, Z, yan) { var P = pl.pano, en = 0.06; Z.lin.forEach(function (l) { if (l.rota) linM().parcalar(l).forEach(function (s) { if (!s.d) [s.a, s.b].forEach(function (p) { var dx = p[0] - P.x, dy = p[1] - P.y, v = dx * Z.n[0] + dy * Z.n[1], u = dx * Z.t[0] + dy * Z.t[1]; if (Math.abs(v - Z.h) < 0.03 && Math.abs(u) < 1.2) en = Math.max(en, yan === 'sag' ? u : -u); }); }); }); return Math.ceil((en + 0.04) * 100) / 100; }
  function panoBoy(pl, Z, yan, v) { pl.pano[yan] = Math.round(Math.max(panoEnAz(pl, Z, yan), Math.min(3, v)) * 100) / 100; }
  function panoTutBas(pl, w) { var Z = panoTut(pl); if (!Z) return false; var d = 9 * (window.devicePixelRatio || 1) / TPV.s, g = Z.L.map(function (q) { return { q: q, u: Math.hypot(q.p[0] - w[0], q.p[1] - w[1]) }; }).sort(function (a, b) { return a.u - b.u; })[0]; if (g.u > d) return false; CAD.surukle = { tip: 'panoBoy', yan: g.q.yan, Z: Z, oynadi: false }; tpKomut('Pano kenarını çekin: boy değişir, linyeler yerinde kalır'); return true; }
  function panoTutCiz(g, pl, dpr) { var Z = panoTut(pl); if (!Z) return; Z.L.forEach(function (q) { var e = tpEk(q.p[0], q.p[1]), y = Math.abs(Z.t[0]) > 0.7, s = CAD.surukle && CAD.surukle.yan === q.yan, w = y ? [4, 9] : [9, 4]; g.fillStyle = s ? '#e8590c' : '#1c7ed6'; g.strokeStyle = '#fff'; g.lineWidth = dpr; g.beginPath(); g.rect(e[0] - w[0] * dpr, e[1] - w[1] * dpr, 2 * w[0] * dpr, 2 * w[1] * dpr); g.fill(); g.stroke(); }); }
  function cadPanoYakin(pl, w, px) {
    var C = cadM(), tol = (px || 16 * (window.devicePixelRatio || 1)) / TPV.s, en = null;
    C.panolar(pl).forEach(function (pn) { var g = C.panoGeo(pn), d = Math.hypot(g.merkez[0] - w[0], g.merkez[1] - w[1]); if (d <= Math.max(tol, 0.32) && (!en || d < en.d)) en = { pano: pn, d: d }; });
    return en && en.pano;
  }
  function cadEnYakinBP(list, w) { var en = null; list.forEach(function (b) { var d = Math.hypot(b.p[0] - w[0], b.p[1] - w[1]); if (!en || d < en.d) en = { b: b, d: d }; }); return en && en.b; }
  function cadSecimId(h) { var i = CAD.sec.indexOf(h.id); if (i >= 0) CAD.sec.splice(i, 1); else CAD.sec.push(h.id); }
  function cadSecHatlar(pl) { var C = cadM(); return CAD.sec.map(function (id) { return C.hatBul(pl, id); }).filter(Boolean); }
  function cadBilgi(m, hata) { CAD.ipucu = m || ''; tpKomut(m); if (m && hata) toast(m); }
  function cadSonuc(r, ok) {
    if (!r) return false;
    if (r.ok === false || (r.hata && r.hata.length && r.ok !== true && !r.idler)) { toast(r.msg || (r.hata && r.hata.join(' · ')) || 'İşlem yapılamadı'); return false; }
    if (ok) toast(ok); return true;
  }

  // ================================================== işaretçi olayları (60_tesisat_plani.js tpOlaylar içinden çağrılır)
  function cadBas(e, pl, w, p) {
    var C = cadM(); if (!C || !pl) return false;
    var acik = cadAcik(), sec = TPV.arac === 'sec';
    if (!acik && !sec) return false;
    if (e.button !== 0) return false;
    if (acik) CAD.panoSec = null;
    var tol = 14 * (window.devicePixelRatio || 1);
    if (sec) {   // Seç aracı: sembol ve ana pano mevcut davranışta; boş yerde hat / ek pano seçilir
      if (!e.shiftKey && (panoTutBas(pl, w) || tutBas(pl, w))) return true; CAD.tut = null; CAD.otoSec = null;   // v236
      if (e.shiftKey && !(CAD.sec.length) && !SB.sec.length) return false; if (e.shiftKey && (TPV.secler || []).length && !cadHatYakin(pl, w)) return false;
      var tyk = tpYakin(pl, w, tol); if (tyk >= 0) { if ((TPV.secler || []).indexOf(tyk) < 0) CAD.sec = []; CAD.panoSec = null; return false; }
      var pn = cadPanoYakin(pl, w);
      if (pn) { CAD.sec = []; CAD.panoSec = pn.id || 'ana'; TPV.sec = null; TPV.secler = []; if (pn.id && pn.id !== 'ana') { CAD.surukle = { tip: 'pano', pano: pn, ilk: w, oynadi: false }; } else { CAD.surukle = null; return false; } tpSecPanel(); tpCiz(); return true; }
      var hy = cadHatYakin(pl, w);
      if (hy) { if (e.shiftKey) cadSecimId(hy.hat); else CAD.sec = [hy.hat.id]; CAD.panoSec = null; TPV.sec = null; TPV.secler = []; tpSecPanel(); tpCiz(); return true; }
      if (sbSecSec(pl, w, e)) return true;   // v184: serbest çizim nesnesi seçimi
      if (CAD.sec.length || CAD.panoSec) { CAD.sec = []; CAD.panoSec = null; tpSecPanel(); }
      if (!e.shiftKey && tpAkim() !== 'zayif') { var on = linM().hatBul(pl, tpMimari(pl), w, 6 * (window.devicePixelRatio || 1) / TPV.s); if (on != null) { CAD.otoSec = { plan: pl.id, no: on, w: w.slice() }; TPV.sec = null; TPV.secler = []; tpSecPanel(); tpKomut('L' + on + ' seçildi · ortadaki mavi tutamacı sürükleyin'); tpCiz(); return true; } }
      return false;
    }
    if (TPV.arac === 'cad_cizim') return cadCizimTik(pl, w, e);
    if (TPV.arac === 'cad_offset') { var ho = cadHatYakin(pl, w); if (!ho) { if (!e.shiftKey) CAD.sec = []; tpSecPanel(); tpCiz(); return true; } if (e.shiftKey) cadSecimId(ho.hat); else CAD.sec = [ho.hat.id]; tpSecPanel(); tpCiz(); return true; }
    if (TPV.arac === 'cad_bagla') return cadBaglaTik(pl, w);
    if (TPV.arac === 'cad_t') return cadTTik(pl, w, e);
    if (TPV.arac === 'cad_move' || TPV.arac === 'cad_copy') return cadHareketTik(pl, w, e);
    if (TPV.arac === 'cad_grip') return cadGripBas(pl, w, e);
    if (TPV.arac === 'cad_linbir') { linBirTik(pl, w); return true; }
    if (TPV.arac === 'cad_join') {
      var hj = cadHatYakin(pl, w); if (!hj) { CAD.birle = null; cadBilgi('Bir hatta tıklayın'); tpCiz(); return true; }
      if (!CAD.birle) { CAD.birle = hj.hat.id; CAD.sec = [hj.hat.id]; cadBilgi('JOIN: birleştirilecek ikinci hatta tıklayın'); tpCiz(); return true; }
      if (CAD.birle === hj.hat.id) return true;
      geriIzle(); var rj = C.birlestir(pl, CAD.birle, hj.hat.id); CAD.birle = null; CAD.sec = [];
      if (!cadSonuc(rj, 'Hatlar birleştirildi')) return true; CAD.sec = [rj.hat ? rj.hat.id : '']; cadDeg(); return true;
    }
    if (TPV.arac === 'cad_trim') { var ht = cadHatYakin(pl, w); if (!ht) return true; geriIzle(); var rt = C.trim(pl, ht.hat.id, w); if (cadSonuc(rt, 'Parça silindi')) cadDeg(); return true; }
    if (TPV.arac === 'cad_extend') { var he = cadHatYakin(pl, w, 24 * (window.devicePixelRatio || 1)); if (!he) return true; geriIzle(); var re = C.uzat(pl, he.hat.id, w); if (cadSonuc(re, 'Hat ' + cadFmt(re.uzunluk || 0) + ' m uzatıldı')) cadDeg(); return true; }
    if (TPV.arac === 'cad_kir') { var hk = cadHatYakin(pl, w); if (!hk) return true; geriIzle(); var rk = C.kir(pl, hk.hat.id, cadImlec(pl, w, null).p); if (cadSonuc(rk, 'Hat iki parçaya bölündü')) cadDeg(); return true; }
    if (TPV.arac === 'cad_sil') {
      var hs = cadHatYakin(pl, w); if (!hs) return true;
      var bagN = pl.cad.baglar.filter(function (b) { return b.hat === hs.hat.id; }).length + pl.cad.dugumler.filter(function (d) { return d.dallar.some(function (x) { return x.hat === hs.hat.id; }); }).length;
      if (bagN && CAD.silOnay !== hs.hat.id) { CAD.silOnay = hs.hat.id; CAD.sec = [hs.hat.id]; cadBilgi('Bu hattın ' + bagN + ' bağlantısı var; silinirse kopar. Silmek için hatta tekrar tıklayın', true); tpCiz(); return true; }
      geriIzle(); var rs = linHatSil(pl, [hs.hat.id]); CAD.silOnay = null; CAD.sec = []; if (cadSonuc(rs)) { toast('Hat silindi' + (rs.linyesiz ? ' · ' + rs.linyesiz + ' sembol linyesiz kaldı' : rs.kayip && rs.kayip.length ? ' · ' + rs.kayip.join('; ') : '')); cadDeg(); } return true;
    }
    if (TPV.arac === 'cad_gerdir') return cadGerdirTik(pl, w);
    if (sbAraci(TPV.arac)) return sbTik(pl, w, e);   // v184: serbest çizim araçları
    if (cadEkAraci(TPV.arac)) return cadEkTik(pl, w, e);
    return false;
  }
  function cadHareket(e, pl, w, p) {
    var C = cadM(); if (!C || !pl) return false;
    TPV.fare = p; if (CAD.surukle && CAD.surukle.tip === 'tut') { tutHareket(pl, w); tpCiz(); return true; }
    if (CAD.surukle && CAD.surukle.tip === 'panoBoy') { var B9 = CAD.surukle, u9 = (w[0] - pl.pano.x) * B9.Z.t[0] + (w[1] - pl.pano.y) * B9.Z.t[1]; if (!B9.oynadi) { geriIzle(); B9.oynadi = true; } panoBoy(pl, B9.Z, B9.yan, B9.yan === 'sag' ? u9 : -u9); var e9 = window.TuelsanDuzen.panoEn(pl.pano, B9.Z.lin.length); tpKomut('Pano boyu ' + cadFmt((e9.sol + e9.sag) * 100, 0) + ' cm'); tpCiz(); return true; }
    if (CAD.surukle && CAD.surukle.tip === 'pano') {   // ek pano sürükleme (Seç aracı)
      var D = CAD.surukle; if (!D.oynadi) { geriIzle(); D.oynadi = true; } D.pano.x = +w[0].toFixed(2); D.pano.y = +w[1].toFixed(2); cadBagliTasi(pl); tpCiz(); return true; }
    if (CAD.surukle && CAD.surukle.tip === 'grip') {
      var G = CAD.surukle, h = C.hatBul(pl, G.hat); if (!h) return true; var im = cadImlec(pl, w, h.pts[G.k - 1] || h.pts[G.k + 1] || null, { haric: [h.id] }); G.p = im.p; CAD.imlec = im; tpCiz(); return true; }
    if (!cadAcik()) return false;
    var ref = cadRef(pl), im2 = cadImlec(pl, w, ref); CAD.imlec = im2; cadDurumYenile(); return false;   // false: mevcut koordinat / çizim akışı da çalışsın
  }
  function cadBirak(pl) {
    var C = cadM(), G = CAD.surukle; if (!G) return false; CAD.surukle = null;
    if (G.tip === 'panoBoy') { tpKomut(); if (G.oynadi) { tpDegisti(); tpSecPanel(); } tpCiz(); return true; }
    if (G.tip === 'tut') { if (G.oynadi && G.v != null) tutKoy(pl, G.g, G.v); else tpCiz(); return true; }
    if (G.tip === 'pano') { if (G.oynadi) cadDeg(); return true; }
    if (G.tip === 'grip' && G.p) { var h = C.hatBul(pl, G.hat); if (h) { geriIzle(); var r = C.koseTasi(pl, G.hat, G.k, G.p); if (cadSonuc(r)) cadDeg(); } CAD.imlec = null; tpCiz(); return true; }
    return true;
  }
  function cadRef(pl) {
    var sbr = sbRef(); if (sbr) return sbr;   // v184: serbest çizim araçlarının son noktası
    if (TPV.arac === 'cad_yay' && CADEK.yay && CADEK.yay.length) return CADEK.yay[CADEK.yay.length - 1];
    if (TPV.arac === 'cad_cizim' && CAD.cizim && CAD.cizim.pts.length) return CAD.cizim.pts[CAD.cizim.pts.length - 1];
    if (TPV.arac === 'cad_t' && CAD.t) return CAD.t.pts.length ? CAD.t.pts[CAD.t.pts.length - 1] : CAD.t.p;
    if ((TPV.arac === 'cad_move' || TPV.arac === 'cad_copy') && CAD.hareket && CAD.hareket.a) return CAD.hareket.a;
    return null;
  }
  function cadBagliTasi(pl) {   // pano veya sembol hareket edince ona bağlı hat uçları onunla gider; güzergâhın geri kalanı değişmez
    var C = cadM(); if (pl.cad && pl.cad.baglar) pl.cad.baglar.forEach(function (b) { var h = C.hatBul(pl, b.hat), p = C.hedefNokta(pl, b.hedef); if (h && p) h.pts[b.k] = [+p[0].toFixed(3), +p[1].toFixed(3)]; });
  }

  // ---- LİNYE ÇİZ
  function cadCizimTik(pl, w, e) {
    var C = cadM(); if (!CAD.cizim) { CAD.cizim = { pts: [] }; }
    var im = cadImlec(pl, w, cadRef(pl)); CAD.imlec = im;
    if (e && e.detail >= 2 && CAD.cizim.pts.length >= 2) { cadCizimBitir(pl); return true; }
    var son = CAD.cizim.pts[CAD.cizim.pts.length - 1];
    if (son && Math.hypot(im.p[0] - son[0], im.p[1] - son[1]) < 1e-6) return true;
    CAD.par = null; CAD.cizim.pts.push(im.p); cadBilgi('Linye çiz: ' + CAD.cizim.pts.length + ' nokta · toplam ' + cadFmt(C.uzunluk(CAD.cizim.pts)) + ' m · Enter: bitir' + (CAD.cizim.pts.length > 1 ? ', P: yakın linyeyle paralel' : '') + ', Esc: iptal'); tpCiz(); return true;
  }
  function cadCizimBitir(pl) {
    var C = cadM(); if (!CAD.cizim || CAD.cizim.pts.length < 2) { cadBilgi('Linye için en az iki nokta gerekir'); return; }
    geriIzle(); if (CAD.par && parBitir(pl, CAD.cizim.pts)) return; if (linCizimBitir(pl, CAD.cizim.pts)) return; var r = C.hatEkle(pl, CAD.cizim.pts); if (!cadSonuc(r)) return;
    cadOtoUygula(pl, r.hat);
    CAD.sec = [r.hat.id]; CAD.cizim = null; TPV.sec = null; cadBilgi('Polyline eklendi: ' + cadFmt(C.uzunluk(r.hat.pts)) + ' m · linye atamak için sağdaki panel'); cadDeg(); tpSecPanel();
  }
  function cadCizimIptal() { sbSifirla(); cadEkSifirla(); CAD.cizim = null; CAD.par = null; CAD.t = null; CAD.hareket = null; CAD.bagla = null; CAD.birle = null; CAD.pen = null; CAD.silOnay = null; cadBilgi(''); tpCiz(); }
  function cadGirdi(m) {   // durum çubuğundaki sayısal giriş: "2,5" uzunluk, "2,5<45" uzunluk<açı, "@1,2" göreli
    if (sbGirdi(m)) return;   // v184: serbest çizim sayısal girişi
    var pl = tpPlan(), C = cadM(); if (!pl || !CAD.cizim) { toast('Sayısal giriş için önce Linye çiz ile ilk noktayı tıklayın'); return; }
    var pts = CAD.cizim.pts; if (!pts.length) { toast('Önce ilk noktayı tıklayın'); return; }
    var son = pts[pts.length - 1], yon = CAD.imlec && CAD.imlec.kis && CAD.imlec.kis.aci != null ? CAD.imlec.kis.aci : (pts.length > 1 ? C.aciDeg(pts[pts.length - 2], son) : 0);
    var r = C.girdiCoz(m, son, yon); if (!r) { toast('Girdi anlaşılamadı: 2,5 · 2,5<45 · @1,2'); return; }
    pts.push([+r.p[0].toFixed(3), +r.p[1].toFixed(3)]); cadBilgi('Nokta eklendi (' + cadFmt(r.uz) + ' m, ' + cadFmt(r.aci, 1) + '°)'); tpCiz();
  }

  // ---- BAĞLANTI
  function cadBaglaTik(pl, w) {
    var C = cadM(), tol = 14 * (window.devicePixelRatio || 1), bekleyen = CAD.bagla, hatOnce = !!(bekleyen && bekleyen.hedef);   // bekleyen bir cihaz varsa hat, bekleyen bir hat varsa cihaz öncelikli (çakışık noktalarda belirsizlik olmasın)
    var q = hatOnce ? null : cadSembolYakin(pl, w, tol), pn = (q || hatOnce) ? null : cadPanoYakin(pl, w), hy = (q || pn) ? null : cadHatYakin(pl, w);
    if (hy) {   // hat köşesi (yoksa hat üzerine köşe eklenir)
      var k = hy.k;
      if (k < 0) { geriIzle(); var re = C.koseEkle(pl, hy.hat.id, hy.seg, hy.p); if (!cadSonuc(re)) return true; k = hy.seg + 1; }
      if (bekleyen && bekleyen.hedef) { var r1 = C.baglanti(pl, hy.hat.id, k, bekleyen.hedef); if (bekleyen && k >= 0 && hy.k < 0) { /* köşe zaten eklendi */ } if (!cadSonuc(r1)) return true; (r1.mesaj || []).forEach(function (m) { toast(m); }); CAD.bagla = null; CAD.sec = [hy.hat.id]; cadBilgi('Bağlantı kuruldu'); cadDeg(); return true; }
      CAD.bagla = { hat: hy.hat.id, k: k }; CAD.sec = [hy.hat.id]; cadBilgi('BAĞLANTI: şimdi priz / anahtar / armatür / pano bağlantı noktasına tıklayın'); tpCiz(); return true;
    }
    var hedef = null;
    if (q) { var bpq = cadEnYakinBP(C.sembolBP(q), w); hedef = { tip: 'sembol', id: q.id, bp: bpq ? bpq.id : 'c' }; if (!q.id) { toast('Sembolün kimliği yok; planı yeniden açın'); return true; } }
    else if (pn) { var gp = C.panoGeo(pn), bpp = cadEnYakinBP(gp.bp, w); hedef = { tip: 'pano', id: pn.id || 'ana', bp: bpp ? bpp.id : 'on' }; }
    if (!hedef) { cadBilgi('Hat köşesine, sembole veya panoya tıklayın'); return true; }
    if (bekleyen && bekleyen.hat) { geriIzle(); var r2 = C.baglanti(pl, bekleyen.hat, bekleyen.k, hedef); if (!cadSonuc(r2)) return true; (r2.mesaj || []).forEach(function (m) { toast(m); }); CAD.bagla = null; cadBilgi('Bağlantı kuruldu'); cadDeg(); return true; }
    CAD.bagla = { hedef: hedef }; cadBilgi('BAĞLANTI: şimdi hattın bağlanacak köşesine (ya da hat üzerine) tıklayın'); tpCiz(); return true;
  }

  // ---- T BAĞLANTISI
  function cadTTik(pl, w, e) {
    var C = cadM();
    if (!CAD.t) {
      var hy = cadHatYakin(pl, w); if (!hy) { cadBilgi('T bağlantısı: önce ana hat üzerinde bir noktaya tıklayın'); return true; }
      var im = cadImlec(pl, hy.p, null); CAD.t = { ana: hy.hat.id, p: [hy.p[0], hy.p[1]], pts: [] }; CAD.sec = [hy.hat.id]; cadBilgi('T bağlantısı: dal köşelerini tıklayın, Enter ile bitirin'); tpCiz(); return true;
    }
    var im2 = cadImlec(pl, w, cadRef(pl)); if (e && e.detail >= 2 && CAD.t.pts.length >= 1) { cadTBitir(pl); return true; }
    CAD.t.pts.push(im2.p); cadBilgi('Dal: ' + CAD.t.pts.length + ' nokta · Enter: bitir'); tpCiz(); return true;
  }
  function cadTBitir(pl) {
    var C = cadM(), T = CAD.t; if (!T || !T.pts.length) { cadBilgi('Dal için en az bir nokta tıklayın'); return; }
    geriIzle(); var r = C.tBaglanti(pl, T.ana, T.p, T.pts); if (!cadSonuc(r)) return;
    CAD.sec = [r.dal.id]; CAD.t = null; cadBilgi('T bağlantısı kuruldu: dal ' + cadFmt(C.uzunluk(r.dal.pts)) + ' m'); cadDeg();
  }

  // ---- MOVE / COPY
  function cadHareketTik(pl, w, e) {
    var C = cadM(), hy = cadHatYakin(pl, w), H = CAD.hareket;
    if (!H || !H.a) {
      if (hy && !H) { if (e.shiftKey) cadSecimId(hy.hat); else if (CAD.sec.indexOf(hy.hat.id) < 0) CAD.sec = [hy.hat.id]; tpSecPanel(); tpCiz(); return true; }
      if (!CAD.sec.length) { cadBilgi('Önce hat seçin', true); return true; }
      var im = cadImlec(pl, w, null); CAD.hareket = { a: im.p, b: im.p }; cadBilgi((TPV.arac === 'cad_move' ? 'MOVE' : 'COPY') + ': hedef noktaya tıklayın'); tpCiz(); return true;
    }
    var im2 = cadImlec(pl, w, H.a), dx = im2.p[0] - H.a[0], dy = im2.p[1] - H.a[1];
    if (Math.hypot(dx, dy) < 1e-6) { CAD.hareket = null; tpCiz(); return true; }
    geriIzle();
    if (TPV.arac === 'cad_move') { var r = C.tasi(pl, { hatlar: CAD.sec.slice() }, dx, dy); if (!cadSonuc(r, 'Taşındı: ' + cadFmt(Math.hypot(dx, dy)) + ' m')) { CAD.hareket = null; return true; } (r.mesaj || []).forEach(function (m) { toast(m); }); }
    else { var el = !!(cadAyar(pl).kopyaElektrik), yeni = []; CAD.sec.forEach(function (id) { var r2 = C.kopyala(pl, id, dx, dy, el); if (r2.ok) yeni.push(r2.hat.id); }); CAD.sec = yeni; toast(yeni.length + ' hat kopyalandı' + (el ? ' (linye bilgisiyle)' : ' (yeni geometri, elektriksel bilgi kopyalanmadı)')); }
    CAD.hareket = null; cadDeg(); return true;
  }

  // ---- GRIP
  function cadGripBas(pl, w, e) {
    var C = cadM(), tol = 12 * (window.devicePixelRatio || 1) / TPV.s;
    var h = CAD.sec.length === 1 ? C.hatBul(pl, CAD.sec[0]) : null;
    if (h) {
      for (var k = 0; k < h.pts.length; k++) if (Math.hypot(h.pts[k][0] - w[0], h.pts[k][1] - w[1]) <= tol) { CAD.grip = { hat: h.id, k: k }; CAD.surukle = { tip: 'grip', hat: h.id, k: k, p: null }; return true; }
      for (var s = 0; s < h.pts.length - 1; s++) { var m = [(h.pts[s][0] + h.pts[s + 1][0]) / 2, (h.pts[s][1] + h.pts[s + 1][1]) / 2]; if (Math.hypot(m[0] - w[0], m[1] - w[1]) <= tol) { geriIzle(); var r = C.koseEkle(pl, h.id, s, m); if (cadSonuc(r, 'Köşe eklendi')) cadDeg(); return true; } }
    }
    var hy = cadHatYakin(pl, w); if (hy) { CAD.sec = [hy.hat.id]; CAD.grip = null; tpSecPanel(); cadBilgi('GRIP: köşeyi sürükleyin · orta nokta: köşe ekle · Delete: seçili köşeyi sil'); } else { CAD.sec = []; CAD.grip = null; tpSecPanel(); }
    tpCiz(); return true;
  }
  function cadGripSil() {
    var pl = tpPlan(), C = cadM(); if (!pl || !CAD.grip) return false;
    geriIzle(); var r = C.koseSil(pl, CAD.grip.hat, CAD.grip.k); if (cadSonuc(r, 'Köşe silindi')) { CAD.grip = null; cadDeg(); } return true;
  }

  // ---- STRETCH
  function cadGerdirTik(pl, w) {
    var C = cadM(), P = CAD.pen; if (!P) { CAD.pen = { a: w, b: null, ta: null }; cadBilgi('STRETCH: pencerenin ikinci köşesine tıklayın'); tpCiz(); return true; }
    if (!P.b) { P.b = w; cadBilgi('STRETCH: taban noktasına tıklayın'); tpCiz(); return true; }
    if (!P.ta) { P.ta = cadImlec(pl, w, null).p; cadBilgi('STRETCH: hedef noktaya tıklayın'); tpCiz(); return true; }
    var im = cadImlec(pl, w, P.ta), dx = im.p[0] - P.ta[0], dy = im.p[1] - P.ta[1];
    geriIzle(); var r = C.gerdir(pl, [Math.min(P.a[0], P.b[0]), Math.min(P.a[1], P.b[1]), Math.max(P.a[0], P.b[0]), Math.max(P.a[1], P.b[1])], dx, dy);
    CAD.pen = null; if (cadSonuc(r, (r.say || 0) + ' köşe gerildi')) cadDeg(); return true;
  }

  // ---- klavye
  function cadTus(e) {
    var pl = tpPlan(); if (!pl || !$('#tpTuval')) return false; var C = cadM(); if (!C) return false;
    var t = e.target, yaz = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    if (e.key === 'F3') { e.preventDefault(); cadSwitch('osnapAcik'); return true; }
    if (e.key === 'F8') { e.preventDefault(); cadSwitch('ortho'); return true; }
    if (e.key === 'F10') { e.preventDefault(); cadSwitch('polar'); return true; }
    if (yaz) return false;
    if (sbTus(e, pl)) return true;   // v184: serbest çizim klavye (Enter, Backspace, Delete)
    if (e.key === 'Escape' && CAD.par) { parBirak(); e.stopImmediatePropagation(); return true; }
    if (e.key === 'Escape') { if (CAD.surukle && CAD.surukle.tip === 'tut') { CAD.surukle = null; tpKomut(); tpCiz(); return true; } if (CAD.otoSec || CAD.tut) { CAD.otoSec = null; CAD.tut = null; CAD.sec = []; tpSecPanel(); tpCiz(); return true; } if (cadAcik() || CAD.sec.length || SB.sec.length || SB.imp) { cadCizimIptal(); CAD.sec = []; CAD.grip = null; tpSecPanel(); return true; } return false; }
    if (e.key === 'Delete' && !cadAcik() && (TPV.pncrOto || CAD.sec.length && (TPV.secler || []).length)) { pncrSil(pl); return true; }
    if (!cadAcik() && !CAD.sec.length) return false;
    if (e.key === 'Enter') { if (TPV.arac === 'cad_cizim') { cadCizimBitir(pl); return true; } if (TPV.arac === 'cad_t') { cadTBitir(pl); return true; } if (TPV.arac === 'cad_offset') { cadOfsUygula(); return true; } }
    if (e.key === 'Backspace' && TPV.arac === 'cad_cizim' && CAD.cizim) { e.preventDefault(); CAD.par = null; CAD.cizim.pts.pop(); if (!CAD.cizim.pts.length) CAD.cizim = null; cadBilgi('Son nokta geri alındı'); tpCiz(); return true; }
    if (e.key === 'Backspace' && TPV.arac === 'cad_t' && CAD.t && CAD.t.pts.length) { e.preventDefault(); CAD.t.pts.pop(); tpCiz(); return true; }
    if (e.key === 'Delete') {
      if (TPV.arac === 'cad_grip' && CAD.grip) return cadGripSil();
      if (CAD.sec.length) { geriIzle(); var r = linHatSil(pl, CAD.sec.slice()); CAD.sec = []; if (cadSonuc(r)) { toast('Silindi' + (r.linyesiz ? ' · ' + r.linyesiz + ' sembol linyesiz kaldı' : r.kayip && r.kayip.length ? ' · ' + r.kayip.join('; ') : '')); cadDeg(); tpSecPanel(); } return true; }
    }
    return false;
  }
  function cadSwitch(k) { var pl = tpPlan(); if (!pl) return; var A = cadAyar(pl); A[k] = !A[k]; if (k === 'ortho' && A.ortho) A.polar = false; kaydetPlanla(); cadDurumYenile(); toast((k === 'osnapAcik' ? 'OSNAP' : k === 'ortho' ? 'ORTHO' : 'POLAR') + (A[k] ? ' açık' : ' kapalı')); tpCiz(); }

  // ================================================== ekran çizimi (tpCiz sonunda)
  function cadCiz(g, pl, dpr) {
    var C = cadM(); if (!C || !pl) return;
    var yol = function (pts) { pts.forEach(function (q, i) { var e = tpEk(q[0], q[1]); if (i) g.lineTo(e[0], e[1]); else g.moveTo(e[0], e[1]); }); };
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    // seçili hatlar
    cadSecHatlar(pl).forEach(function (h) { g.strokeStyle = 'rgba(47,111,237,.35)'; g.lineWidth = 9 * dpr; g.beginPath(); yol(C.gorPts(h)); g.stroke(); });
    // pano seçimi
    if (panoTut(pl)) panoTutCiz(g, pl, dpr); else if (CAD.panoSec) { var ps = C.panoBul(pl, CAD.panoSec); if (ps) { var gm = C.panoGeo(ps), c = tpEk(gm.merkez[0], gm.merkez[1]); g.strokeStyle = '#2f6fed'; g.lineWidth = 2 * dpr; g.strokeRect(c[0] - 20 * dpr, c[1] - 14 * dpr, 40 * dpr, 28 * dpr); gm.bp.forEach(function (b) { var e = tpEk(b.p[0], b.p[1]); g.fillStyle = '#2f6fed'; g.beginPath(); g.arc(e[0], e[1], 3 * dpr, 0, 6.3); g.fill(); }); } }
    // GRIP köşeleri
    if (TPV.arac === 'cad_grip' && CAD.sec.length === 1) {
      var hg = C.hatBul(pl, CAD.sec[0]); if (hg) {
        hg.pts.forEach(function (q, k) { var e = tpEk(q[0], q[1]), bg = C.baglantiBul(pl, hg.id, k) || C.dugumBul(pl, hg.id, k); var sec = CAD.grip && CAD.grip.k === k; g.fillStyle = sec ? '#e8590c' : bg ? '#2a9d3a' : '#2f6fed'; g.fillRect(e[0] - 4.5 * dpr, e[1] - 4.5 * dpr, 9 * dpr, 9 * dpr); g.strokeStyle = '#fff'; g.lineWidth = 1 * dpr; g.strokeRect(e[0] - 4.5 * dpr, e[1] - 4.5 * dpr, 9 * dpr, 9 * dpr); });
        for (var s = 0; s < hg.pts.length - 1; s++) { var m = tpEk((hg.pts[s][0] + hg.pts[s + 1][0]) / 2, (hg.pts[s][1] + hg.pts[s + 1][1]) / 2); g.strokeStyle = '#2f6fed'; g.lineWidth = 1.5 * dpr; g.beginPath(); g.moveTo(m[0], m[1] - 4 * dpr); g.lineTo(m[0] + 4 * dpr, m[1] + 3 * dpr); g.lineTo(m[0] - 4 * dpr, m[1] + 3 * dpr); g.closePath(); g.stroke(); }
        if (CAD.surukle && CAD.surukle.tip === 'grip' && CAD.surukle.p) { var G = CAD.surukle, ge = hg.pts.slice(); ge[G.k] = G.p; g.strokeStyle = '#e8590c'; g.setLineDash([6 * dpr, 4 * dpr]); g.lineWidth = 2 * dpr; g.beginPath(); yol(ge); g.stroke(); g.setLineDash([]); }
      }
    }
    // aktif çizim (lastik bant)
    var im = CAD.imlec, on = TPV.arac === 'cad_cizim' && CAD.cizim ? CAD.cizim.pts : TPV.arac === 'cad_t' && CAD.t ? [CAD.t.p].concat(CAD.t.pts) : null;
    if (on && on.length) {
      var uz = C.uzunluk(on); g.strokeStyle = '#e8590c'; g.lineWidth = 2.4 * dpr; g.beginPath(); yol(on); if (im) { var e2 = tpEk(im.p[0], im.p[1]); g.lineTo(e2[0], e2[1]); } g.stroke();
      on.forEach(function (q) { var e = tpEk(q[0], q[1]); g.fillStyle = '#e8590c'; g.fillRect(e[0] - 3 * dpr, e[1] - 3 * dpr, 6 * dpr, 6 * dpr); });
      if (im && im.kis) { var son = on[on.length - 1], mp = tpEk((son[0] + im.p[0]) / 2, (son[1] + im.p[1]) / 2); g.fillStyle = '#e8590c'; g.font = '600 ' + (11 * dpr) + 'px Inter, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(cadFmt(im.kis.uz) + ' m < ' + cadFmt(im.kis.aci, 1) + '°' + (im.kis.tip === 'ortho' ? ' ORTHO' : im.kis.tip === 'polar' ? ' POLAR' : ''), mp[0] + 10 * dpr, mp[1] - 8 * dpr); }
    }
    // bekleyen bağlantı
    if (CAD.bagla) { var bn = CAD.bagla.hedef ? C.hedefNokta(pl, CAD.bagla.hedef) : (function () { var hb = C.hatBul(pl, CAD.bagla.hat); return hb && hb.pts[CAD.bagla.k]; })(); if (bn) { var eb = tpEk(bn[0], bn[1]); g.strokeStyle = '#2a9d3a'; g.lineWidth = 2.5 * dpr; g.beginPath(); g.arc(eb[0], eb[1], 9 * dpr, 0, 6.3); g.stroke(); } }
    // OFFSET önizleme
    if (TPV.arac === 'cad_offset' && CAD.sec.length) {
      var pr = C.offsetPlan(pl, CAD.sec, cadOfsOpt(pl)); g.setLineDash([7 * dpr, 4 * dpr]); g.lineWidth = 2 * dpr; g.strokeStyle = pr.ok ? '#e8590c' : '#e03131';
      pr.yeni.forEach(function (y) { g.beginPath(); yol(y.pts); g.stroke(); }); g.setLineDash([]);
    }
    // MOVE / COPY önizleme
    if ((TPV.arac === 'cad_move' || TPV.arac === 'cad_copy') && CAD.hareket && CAD.hareket.a && im) {
      var dx = im.p[0] - CAD.hareket.a[0], dy = im.p[1] - CAD.hareket.a[1]; g.setLineDash([7 * dpr, 4 * dpr]); g.strokeStyle = '#e8590c'; g.lineWidth = 2 * dpr;
      cadSecHatlar(pl).forEach(function (h) { g.beginPath(); yol(h.pts.map(function (q) { return [q[0] + dx, q[1] + dy]; })); g.stroke(); }); g.setLineDash([]);
    }
    // STRETCH penceresi
    if (CAD.pen && CAD.pen.a) { var pb = CAD.pen.b || (im && im.p), a1 = tpEk(CAD.pen.a[0], CAD.pen.a[1]); if (pb) { var b1 = tpEk(pb[0], pb[1]); g.strokeStyle = '#2f6fed'; g.fillStyle = 'rgba(47,111,237,.10)'; g.lineWidth = 1.2 * dpr; g.setLineDash([5 * dpr, 3 * dpr]); g.fillRect(Math.min(a1[0], b1[0]), Math.min(a1[1], b1[1]), Math.abs(b1[0] - a1[0]), Math.abs(b1[1] - a1[1])); g.strokeRect(Math.min(a1[0], b1[0]), Math.min(a1[1], b1[1]), Math.abs(b1[0] - a1[0]), Math.abs(b1[1] - a1[1])); g.setLineDash([]); } }
    // v240: izleme noktaları ve yeşil kesik hiza çizgisi
    if (cadAcik() && (CAD.izl || []).length) { g.strokeStyle = '#12a150'; g.lineWidth = 1.4 * dpr; g.beginPath(); CAD.izl.forEach(function (q) { var e = tpEk(q[0], q[1]); g.moveTo(e[0] - 5 * dpr, e[1]); g.lineTo(e[0] + 5 * dpr, e[1]); g.moveTo(e[0], e[1] - 5 * dpr); g.lineTo(e[0], e[1] + 5 * dpr); }); g.stroke();
      if (im && im.iz) { g.setLineDash([5 * dpr, 4 * dpr]); g.beginPath(); im.iz.cz.forEach(function (c) { var a = tpEk(c[0][0], c[0][1]), b = tpEk(c[1][0], c[1][1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; g.moveTo(a[0], a[1]); g.lineTo(b[0] + (b[0] - a[0]) / L * 4000, b[1] + (b[1] - a[1]) / L * 4000); }); g.stroke(); g.setLineDash([]);
        var c0 = im.iz.cz[0], e0 = tpEk(im.p[0], im.p[1]); g.beginPath(); g.moveTo(e0[0] - 5 * dpr, e0[1] - 5 * dpr); g.lineTo(e0[0] + 5 * dpr, e0[1] + 5 * dpr); g.moveTo(e0[0] + 5 * dpr, e0[1] - 5 * dpr); g.lineTo(e0[0] - 5 * dpr, e0[1] + 5 * dpr); g.stroke(); g.fillStyle = '#12a150'; g.font = '600 ' + (11 * dpr) + 'px Inter, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(im.iz.cz.length > 1 ? 'İzleme kesişimi' : 'Uçtan ' + cadFmt(Math.hypot(im.p[0] - c0[0][0], im.p[1] - c0[0][1])) + ' m', e0[0] + 12 * dpr, e0[1] + 18 * dpr); } }
    // OSNAP işareti
    if (im && im.snap && cadAcik()) {
      var sn = im.snap, es = tpEk(sn.p[0], sn.p[1]), r = 7 * dpr; g.strokeStyle = '#12a150'; g.lineWidth = 2 * dpr; g.beginPath();
      if (sn.tip === 'uc' || sn.tip === 'sembol' || sn.tip === 'pano') g.rect(es[0] - r, es[1] - r, 2 * r, 2 * r);
      else if (sn.tip === 'orta') { g.moveTo(es[0], es[1] - r); g.lineTo(es[0] + r, es[1] + r); g.lineTo(es[0] - r, es[1] + r); g.closePath(); }
      else if (sn.tip === 'kesisim') { g.moveTo(es[0] - r, es[1] - r); g.lineTo(es[0] + r, es[1] + r); g.moveTo(es[0] + r, es[1] - r); g.lineTo(es[0] - r, es[1] + r); }
      else if (sn.tip === 'dugum') { g.arc(es[0], es[1], r, 0, 6.3); g.moveTo(es[0] - r, es[1]); g.lineTo(es[0] + r, es[1]); }
      else if (sn.tip === 'merkez') { g.arc(es[0], es[1], r, 0, 6.3); }
      else if (sn.tip === 'dik') { g.moveTo(es[0] - r, es[1]); g.lineTo(es[0] - r, es[1] + r); g.lineTo(es[0], es[1] + r); }
      else { g.moveTo(es[0] - r, es[1] - r); g.lineTo(es[0] + r, es[1] - r); g.lineTo(es[0] - r, es[1] + r); g.lineTo(es[0] + r, es[1] + r); }
      g.stroke(); g.fillStyle = '#12a150'; g.font = '600 ' + (10 * dpr) + 'px Inter, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(sn.ad || sn.tip, es[0] + 10 * dpr, es[1] - 10 * dpr);
    }
    sbCiz(g, pl, dpr);   // v184: serbest çizim seçimi, lastik bant ve önizlemeler
    cadEkCiz(g, pl, dpr);
    g.restore();
  }

  // ================================================== durum çubuğu (komut, koordinat, mesafe, açı, OSNAP / ORTHO / POLAR, birim, OFFSET)
  function cadDurumHtml(pl) {
    var C = cadM(), A = C.veri(pl).ayar, d = function (k, ad, ip, acik) { return '<button type="button" class="btn sm' + (acik ? ' pri' : ' ikincil') + '" data-cadsw="' + k + '" aria-pressed="' + String(!!acik) + '" title="' + esc(ip) + '">' + ad + '</button>'; };
    var os = C.OSNAP_AD, kk = ['uc', 'orta', 'kesisim', 'yakin', 'dik', 'merkez', 'dugum', 'sembol', 'pano', 'mimari'];
    return '<div class="agb-arac cad-durum" id="cadDurum" style="margin-top:6px;gap:6px;align-items:center;flex-wrap:wrap">' +
      d('osnapAcik', 'OSNAP', 'F3: nesne yakalama (yalnız konum yakalar; elektriksel bağlantı kurmaz)', A.osnapAcik !== false) + d('ortho', 'ORTHO', 'F8: yalnız yatay / dikey', A.ortho) + d('polar', 'POLAR', 'F10: kutupsal açı yakalama (' + (A.polarAci || []).join('/') + '°)', A.polar) +
      '<details class="acilir"><summary class="btn sm" title="Yakalama türleri: birden çok tür aynı anda açık olabilir">OSNAP türleri ▾</summary><div class="acilir-ic" style="display:grid;gap:4px;min-width:200px">' +
      kk.map(function (k) { return '<label class="agb-opak" style="margin:0"><input type="checkbox" data-cados="' + k + '"' + (A.osnap[k] ? ' checked' : '') + '> ' + esc(os[k] || (k === 'mimari' ? 'Mimari (duvar uçları)' : k)) + '</label>'; }).join('') + '</div></details>' +
      '<label class="agb-opak" title="POLAR açıları, virgülle (derece)">Açılar <input id="cadPolarAci" class="num" style="width:11em" value="' + esc((A.polarAci || []).join(',')) + '"></label>' +
      '<label class="agb-opak" title="OFFSET varsayılanı: merkez çizgiden merkez çizgiye gerçek mesafe">OFFSET <input id="cadOfsMm" class="num" style="width:4em" inputmode="decimal" value="' + esc(A.ofsetMm) + '"> mm</label>' +
      '<label class="agb-opak" title="Sayısal giriş (Linye çiz): 2,5 · 2,5<45 · @1,2 — Enter">Giriş <input id="cadGirdi" class="num" style="width:7em" placeholder="2,5<45" autocomplete="off"></label>' +
      '<span class="note" id="cadOlcu" style="margin:0"></span><span class="note" style="margin:0">Birim: m</span><label class="agb-opak" title="Kapalıyken çizgi olduğu gibi kalır, bağlantıyı siz kurarsınız"><input type="checkbox" id="linDuzelt"' + (pl.hatDuzelt !== false ? ' checked' : '') + '> Çizdiğim hattı düzelt ve bağla</label></div>';
  }
  function cadDurumYenile() {
    var el = $('#cadOlcu'), pl = tpPlan(); if (!el || !pl) return; var im = CAD.imlec, C = cadM(), s = [];
    if (im) { s.push('x ' + cadFmt(im.p[0]) + ' y ' + cadFmt(im.p[1])); if (im.kis && im.kis.uz != null) s.push('Δ ' + cadFmt(im.kis.uz) + ' m'), s.push(cadFmt(im.kis.aci, 1) + '°'); if (im.snap) s.push(im.snap.ad); }
    el.textContent = s.join(' · ');
    var A = cadAyar(pl); [['osnapAcik', A.osnapAcik !== false], ['ortho', A.ortho], ['polar', A.polar]].forEach(function (x) { var b = main.querySelector('[data-cadsw="' + x[0] + '"]'); if (b) { b.classList.toggle('pri', !!x[1]); b.classList.toggle('ikincil', !x[1]); b.setAttribute('aria-pressed', String(!!x[1])); } });
  }
  function cadKomutMetni() { return CAD_IP[TPV.arac] || ''; }

  // ================================================== özellik panelleri
  function cadOfsOpt(pl) { var C = cadM(); return { mesafe: CAD.ofs.mesafe > 0 ? CAD.ofs.mesafe / 1000 : C.ofsetM(pl), taraf: CAD.ofs.taraf, adet: CAD.ofs.adet, kose: CAD.ofs.kose ? 'yuvarla' : 'sivri', kesisimEngel: !!CAD.ofs.kesisimEngel }; }
  function cadOfsUygula() {
    var pl = tpPlan(), C = cadM(); if (!pl || !CAD.sec.length) return;
    var pr = C.offsetPlan(pl, CAD.sec, cadOfsOpt(pl)); if (!pr.ok) { toast(pr.hata.join(' · ')); return; }
    geriIzle(); var r = C.offsetUygula(pl, CAD.sec, cadOfsOpt(pl)); if (!r.ok) { toast((r.hata || []).join(' · ') || 'OFFSET yapılamadı'); return; }
    CAD.sec = []; toast(r.idler.length + ' paralel hat oluşturuldu' + (r.uyari && r.uyari.length ? ' · ' + r.uyari.length + ' kesişme (elektriksel bağlantı kurulmadı)' : '')); cadDeg(); tpSecPanel();
  }
  function cadOfsOnMetin(pr) { return pr ? (pr.ok ? 'Önizleme: ' + pr.yeni.length + ' yeni hat' + (pr.uyari.length ? ' · ' + esc(pr.uyari.slice(0, 2).join('; ')) : '') : '<span style="color:#e03131">' + esc(pr.hata.slice(0, 2).join(' · ')) + (pr.hata.length > 2 ? ' · … (+' + (pr.hata.length - 2) + ')' : '') + '</span>') : 'Paralel kopyalanacak hatlara tıklayın (Shift: çoklu).'; }
  function cadOfsOnizle() {   // yazarken yalnız önizleme metni ve düğme durumu yenilenir (alan yeniden çizilmez)
    var pl = tpPlan(), pr = pl && CAD.sec.length ? cadM().offsetPlan(pl, CAD.sec, cadOfsOpt(pl)) : null, o = $('#cadOfsOn'), b = $('#cadOfsBtn'); if (o) o.innerHTML = cadOfsOnMetin(pr); if (b) b.disabled = !(pr && pr.ok); tpCiz();
  }
  function cadPanelHtml(pl) {
    var C = cadM(), K = window.TuelsanKat; if (!C) return ''; if (tutKimlik(pl) != null) return tutPanel(pl);
    var A = cadAyar(pl), H = cadSecHatlar(pl), h0 = '<div class="agb-arac cad-panel" style="margin-top:8px;flex-direction:column;align-items:stretch;gap:6px;border:1px solid var(--cizgi,#d0d7de);border-radius:8px;padding:8px">';
    var inp = function (k, ad, v, ip, w) { return '<label class="agb-opak">' + ad + ' <input data-cadalan="' + k + '" class="num" style="width:' + (w || 6) + 'em" value="' + esc(v == null ? '' : v) + '"' + (ip ? ' title="' + esc(ip) + '"' : '') + '></label>'; };
    var sbh = CAD.panoSec ? '' : sbPanel(pl); if (sbh) return sbh;   // v184: serbest çizim paneli
    if (!CAD.panoSec) { var ek = cadEkPanel(pl); if (ek) return ek; if (H.length > 1 && TPV.arac !== 'cad_offset') return cadEkTopluPanel(pl); }
    if (CAD.panoSec) {
      var pn = C.panoBul(pl, CAD.panoSec); if (!pn) return '';
      var ana = CAD.panoSec === 'ana';
      return h0 + '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>' + (ana ? 'Ana pano' : esc(pn.ad || pn.id)) + '</b>' +
        '<label class="agb-opak">x (m) <input data-cadpano="x" class="num" style="width:6em" value="' + esc(pn.x) + '"></label><label class="agb-opak">y (m) <input data-cadpano="y" class="num" style="width:6em" value="' + esc(pn.y) + '"></label>' +
        '<label class="agb-opak" title="Boş = dönmemiş. Her açı girilebilir (0–360°)">Açı (°) <input data-cadpano="r" class="num" style="width:5em" value="' + esc(pn.r == null ? '' : pn.r) + '"></label>' +
        (ana ? '<label class="agb-opak"><input type="checkbox" data-cadpano="yasla"' + (A.panoYasla === 'Evet' ? ' checked' : '') + '> Duvara yasla</label>' : '<label class="agb-opak">Ad <input data-cadpano="ad" style="width:8em" value="' + esc(pn.ad || '') + '"></label>') +
        (ana && panoTut(pl) ? '<label class="agb-opak" title="Planda panonun mavi kenarını da çekebilirsiniz">Boy (cm) <input data-cadpano="boy" class="num" style="width:5em" value="' + Math.round((panoTut(pl).sol + panoTut(pl).sag) * 100) + '"></label>' + (pl.pano.sol || pl.pano.sag ? '<button class="btn sm" data-cadkom="panoBoyOto" type="button">Boyu otomatik yap</button>' : '') : '') +
        '<button class="btn sm" data-cadkom="panoKopya" type="button">Panoyu kopyala</button>' + (ana ? '' : '<button class="btn sm dan" data-cadkom="panoSil" type="button">Sil</button>') + '</div>' +
        '<span class="note" style="margin:0">Bağlantı noktaları: ' + C.panoGeo(pn).bp.map(function (b) { return esc(b.ad); }).join(', ') + '. Bağlı hat uçları panoyla gider; güzergâhın geri kalanı değişmez.</span></div>';
    }
    if (TPV.arac === 'cad_offset') {
      var pr = H.length ? C.offsetPlan(pl, CAD.sec, cadOfsOpt(pl)) : null;
      return h0 + '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>OFFSET</b><span class="note" style="margin:0">' + H.length + ' hat seçili' + (H.length > 1 ? ' (toplu)' : '') + '</span>' +
        '<label class="agb-opak" title="Boş: varsayılan ' + esc(A.ofsetMm) + ' mm">Mesafe (mm) <input data-cadofs="mesafe" class="num" style="width:5em" placeholder="' + esc(A.ofsetMm) + '" value="' + esc(CAD.ofs.mesafe || '') + '"></label>' +
        '<label class="agb-opak">Taraf <select data-cadofs="taraf"><option value="sol"' + (CAD.ofs.taraf === 'sol' ? ' selected' : '') + '>Sol</option><option value="sag"' + (CAD.ofs.taraf === 'sag' ? ' selected' : '') + '>Sağ</option><option value="iki"' + (CAD.ofs.taraf === 'iki' ? ' selected' : '') + '>İki taraf</option></select></label>' +
        '<label class="agb-opak">Kopya adedi <input data-cadofs="adet" class="num" style="width:3.5em" value="' + CAD.ofs.adet + '"></label>' +
        '<label class="agb-opak" title="Dış köşeler yayla yuvarlanır (varsayılan: sivri)"><input type="checkbox" data-cadofs="kose"' + (CAD.ofs.kose ? ' checked' : '') + '> Yuvarlak köşe</label><label class="agb-opak" title="Sonuç mevcut bir hatla kesişirse uygulamayı engeller (varsayılan: yalnız uyarı)"><input type="checkbox" data-cadofs="kesisimEngel"' + (CAD.ofs.kesisimEngel ? ' checked' : '') + '> Kesişmeyi engelle</label>' +
        '<button class="btn sm pri" id="cadOfsBtn" data-cadkom="ofsUygula" type="button"' + (pr && pr.ok ? '' : ' disabled') + '>Uygula</button><button class="btn sm" data-cadkom="iptal" type="button">İptal</button></div>' +
        '<span class="note" id="cadOfsOn" style="margin:0">' + cadOfsOnMetin(pr) + '</span></div>';
    }
    if (!H.length) return '';
    var h = H[0], L = h.linye, ol = L ? C.linyeOlcu(pl, L.no) : null, hl = null; try { hl = L ? K.linyeler(pl).filter(function (x) { return x.no === L.no; })[0] : null; } catch (e) { hl = null; }
    var hn = C.hatRenk(pl, h), dal = pl.cad.dugumler.some(function (d) { return d.dallar.some(function (x) { return x.hat === h.id && x.k === 0 && d.ana !== h.id; }); });
    var cak = L && C.noCakisir(pl, L.no, h.id);
    var s = h0 + '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>' + (L ? 'Linye L' + L.no : 'Çizim') + '</b><span class="note" style="margin:0">' + esc(h.id) + (dal ? ' · dal' : '') + ' · ' + h.pts.length + ' köşe · geometrik uzunluk ' + cadFmt(C.uzunluk(h.pts)) + ' m</span></div>';
    if (!L) return s + '<div class="row" style="gap:8px"><span class="note" style="margin:0">Elektriksel olarak tanımsız çizim (yalnız geometri). Linyeye çevirmek için:</span><button class="btn sm pri" data-cadkom="linyeAta" type="button">Linye ata (L' + C.yeniNo(pl) + ')</button></div></div>';
    var tur = L.tur || '';
    s += '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">' + inp('no', 'No', L.no, 'Linye numarası; kullanımdaki bir numara kabul edilmez', 3.5) + inp('ad', 'Ad', L.ad, '', 8) +
      '<label class="agb-opak">Tür <select data-cadalan="tur"><option value=""' + (!tur ? ' selected' : '') + '>Tanımsız</option><option value="priz"' + (tur === 'priz' ? ' selected' : '') + '>Priz</option><option value="isik"' + (tur === 'isik' ? ' selected' : '') + '>Aydınlatma</option><option value="cihaz"' + (tur === 'cihaz' ? ' selected' : '') + '>Özel cihaz</option></select></label>' +
      '<label class="agb-opak">Pano <select data-cadalan="pano">' + C.panolar(pl).map(function (p) { return '<option value="' + esc(p.id || 'ana') + '"' + ((L.pano || 'ana') === (p.id || 'ana') ? ' selected' : '') + '>' + esc(p.ad || p.id) + '</option>'; }).join('') + '</select></label>' +
      '<label class="agb-opak">Faz <select data-cadalan="faz">' + ['', 'R', 'S', 'T', 'RST'].map(function (f) { return '<option value="' + f + '"' + (L.faz === f ? ' selected' : '') + '>' + (f || '—') + '</option>'; }).join('') + '</select></label>' +
      inp('kablo', 'Kablo', L.kablo, 'Kablo tipi (bilgi)', 6) + inp('kesit', 'Kesit', L.kesit, 'mm² — boşsa hesap motoru seçer (bilgi)', 4) + inp('koruma', 'Koruma', L.koruma, 'Sigorta / koruma (bilgi)', 5) + inp('aciklama', 'Açıklama', L.aciklama, '', 12) + '</div>';
    s += '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">' + inp('katGecisi', 'Kat geçişi (m)', L.katGecisi || '', 'Düşey kat geçişi boyu: yatay uzunluktan ayrı saklanır', 4) + inp('montaj', 'Montaj payı (m)', L.montaj || '', 'Bağlantı / montaj payı', 4) + inp('paralel', 'Paralel kablo', L.paralel || '', 'Paralel kablo adedi (kablo metrajını çarpar)', 3) +
      '<label class="agb-opak" title="Yalnız görsel; hesaba girmez">Renk <input type="color" data-cadalan="renk" value="' + esc(L.renk || hn[0]) + '"></label><button class="btn sm ikincil" data-cadkom="renkSifirla" type="button">Renk: oto</button>' +
      '<button class="btn sm" data-cadkom="linyeKaldir" type="button" title="Hat geometri olarak kalır, linye bilgisi silinir">Linyeden çıkar</button></div>';
    if (cak) s += '<span class="note" style="margin:0;color:#e03131">L' + L.no + ' numarası başka bir hatta da kayıtlı; aynı numaralı hatlar tek linye sayılır.</span>';
    if (ol && hl) s += '<span class="note" style="margin:0">Geometrik uzunluk ' + cadFmt(ol.yatay) + ' m (' + ol.hatSayisi + ' hat' + (ol.dallar.length ? ', ' + ol.dallar.length + ' dal' : '') + ') · malzeme (pay, düşey dahil) ' + cadFmt(hl.L) + ' m · gerilim düşümü boyu ' + cadFmt(hl.Lu) + ' m · bağlı cihaz ' + ol.bagliSembol.length + (ol.panoBagli ? ' · panoya bağlı' : ' · panoya bağlı DEĞİL') + '</span>';
    s += cadEkUyariHtml(pl, h) + '</div>'; return L.kitap ? linBirSec(pl, L.no) + linBilgiHtml(pl, L.no).replace('class="lin-bilgi"', 'class="lin-bilgi" id="linBilgi"') + '<details class="lin-oz" style="margin-top:8px"><summary><b>Linye L' + L.no + '</b> <span class="note">Mavi tutamacı sürükleyin · Delete: sil · Özellikler ▾</span></summary>' + s + '</details>' : s;
  }
  function cadPanelBagla(el, pl) {
    var C = cadM(); cadEkBagla(el, pl); sbBagla(el, pl);
    el.querySelectorAll('[data-cadkom]').forEach(function (b) { b.addEventListener('click', function () { cadKomut(b.dataset.cadkom); }); });
    el.querySelectorAll('[data-cadofs]').forEach(function (i) { var yaz = function () { var k = i.dataset.cadofs; if (k === 'mesafe') CAD.ofs.mesafe = parseFloat(String(i.value).replace(',', '.')) || 0; else if (k === 'adet') CAD.ofs.adet = Math.max(1, Math.min(50, Math.round(+i.value) || 1)); else CAD.ofs[k] = i.type === 'checkbox' ? i.checked : i.value; cadOfsOnizle(); }; i.addEventListener('input', yaz); i.addEventListener('change', yaz); });
    el.querySelectorAll('[data-cadalan]').forEach(function (i) { i.addEventListener('change', function () {
      var h = cadSecHatlar(pl)[0]; if (!h || !h.linye) return; var k = i.dataset.cadalan, v = i.value;
      if (k === 'no') { var n = Math.round(+v); if (!(n > 0)) { toast('Linye numarası pozitif tam sayı olmalı'); tpSecPanel(); return; } if (C.noCakisir(pl, n, h.id)) { toast('L' + n + ' numarası başka bir linyede kullanılıyor'); tpSecPanel(); return; } geriIzle(); C.linyeAta(pl, h.id, { no: n }); cadYenidenBagla(pl, h, n); cadDeg(); tpSecPanel(); return; }
      var o = {}; if (['katGecisi', 'montaj', 'paralel'].indexOf(k) >= 0) { var x = parseFloat(String(v).replace(',', '.')); o[k] = x > 0 ? x : 0; } else o[k] = v;
      geriIzle(); C.linyeAta(pl, h.id, o); cadDeg(); tpSecPanel(); }); });
    el.querySelectorAll('[data-cadpano]').forEach(function (i) { i.addEventListener('change', function () {
      var pn = C.panoBul(pl, CAD.panoSec); if (!pn) return; var k = i.dataset.cadpano; geriIzle();
      if (k === 'yasla') { cadAyar(pl).panoYasla = i.checked ? 'Evet' : 'Hayır'; if (i.checked) tpYasla(pl, pl.pano); }
      else if (k === 'boy') { var by = parseFloat(String(i.value).replace(',', '.')) / 200, Zb = panoTut(pl); if (by > 0 && Zb) { panoBoy(pl, Zb, 'sol', by); panoBoy(pl, Zb, 'sag', by); } }
      else if (k === 'r') { var a = String(i.value).trim() === '' ? null : parseFloat(String(i.value).replace(',', '.')); var hedef = CAD.panoSec === 'ana' ? pl.pano : pn; if (a == null || isNaN(a)) delete hedef.r; else hedef.r = ((a % 360) + 360) % 360; }
      else if (k === 'ad') { pn.ad = i.value; }
      else { var v = parseFloat(String(i.value).replace(',', '.')); if (!isNaN(v)) { (CAD.panoSec === 'ana' ? pl.pano : pn)[k] = +v.toFixed(2); } }
      cadBagliTasi(pl); cadDeg(); tpSecPanel(); }); });
  }
  function cadYenidenBagla(pl, h, no) { (pl.semboller || []).forEach(function (q) { if (q.id && pl.cad.baglar.some(function (b) { return b.hedef.tip === 'sembol' && b.hedef.id === q.id && cadM().hatBul(pl, b.hat) && cadM().hatBul(pl, b.hat).linye && cadM().hatBul(pl, b.hat).linye.no === no; })) q.l = no; }); }
  function cadKomut(k) {
    var pl = tpPlan(), C = cadM(); if (!pl) return;
    if (k.indexOf('sb:') === 0) { sbKomut(k.slice(3)); return; }   // v184: serbest çizim komutları
    if (cadEkKomut(k)) return;
    if (k === 'undo') { geriAlGenel(); return; } if (k === 'redo') { yineleGenel(); return; }
    if (k === 'iptal') { cadCizimIptal(); CAD.sec = []; tpSecPanel(); return; }
    if (k === 'ofsUygula') { cadOfsUygula(); return; }
    if (k === 'kontrol') { TPV.altSekme = 'denetim'; var b = main.querySelector('[data-act=tpAltSekme][data-s=denetim]'); if (b) b.click(); return; }
    if (k === 'katman') { var A = cadAyar(pl); A.katmanKapali = A.katmanKapali || {}; var ad = Object.keys(C.KATMAN).map(function (x) { return C.KATMAN[x]; }); var acik = ad.filter(function (x) { return !A.katmanKapali[x]; }); var sec = ad.filter(function (x) { return A.katmanKapali[x]; })[0]; geriIzle(); if (sec) { delete A.katmanKapali[sec]; toast(sec + ' açıldı'); } else { A.katmanKapali[C.KATMAN.baglanti] = 1; toast(C.KATMAN.baglanti + ' kapatıldı (tekrar basınca açılır)'); } cadDeg(); return; }
    var h = cadSecHatlar(pl)[0];
    if (k === 'linyeAta' && h) { geriIzle(); C.linyeAta(pl, h.id, {}); cadDeg(); tpSecPanel(); return; }
    if (k === 'linyeKaldir' && h) { geriIzle(); C.linyeKaldir(pl, h.id); cadDeg(); tpSecPanel(); return; }
    if (k === 'renkSifirla' && h && h.linye) { geriIzle(); h.linye.renk = null; cadDeg(); tpSecPanel(); return; }
    if (k === 'panoBoyOto') { geriIzle(); delete pl.pano.sol; delete pl.pano.sag; tpDegisti(); tpSecPanel(); tpCiz(); return; }
    if (k === 'panoKopya') { var pn = C.panoBul(pl, CAD.panoSec); if (!pn) return; geriIzle(); var c = C.veri(pl); c.sayac.pn = (c.sayac.pn || 0) + 1; c.panolar.push({ id: 'pn' + c.sayac.pn, ad: 'Pano ' + (c.panolar.length + 2), x: +(pn.x + 0.8).toFixed(2), y: +(pn.y).toFixed(2), r: pn.r }); CAD.panoSec = 'pn' + c.sayac.pn; cadDeg(); tpSecPanel(); return; }
    if (k === 'panoSil') { var ps = C.panoBul(pl, CAD.panoSec); if (!ps || CAD.panoSec === 'ana') return; var bn = pl.cad.baglar.filter(function (b) { return b.hedef.tip === 'pano' && b.hedef.id === ps.id; }).length; geriIzle(); pl.cad.baglar = pl.cad.baglar.filter(function (b) { return !(b.hedef.tip === 'pano' && b.hedef.id === ps.id); }); pl.cad.panolar = pl.cad.panolar.filter(function (x) { return x.id !== ps.id; }); CAD.panoSec = null; toast('Pano silindi' + (bn ? ' · ' + bn + ' hat bağlantısı koptu' : '')); cadDeg(); tpSecPanel(); return; }
  }

  // ================================================== tek seferlik bağlamalar (düğmeler, durum çubuğu, klavye)
  main.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cadkom],[data-cadsw]'); if (!b || !main.contains(b)) return;
    if (b.dataset.cadsw) { cadSwitch(b.dataset.cadsw); return; }
    if (b.closest('#tpSecim')) return;   // panel düğmeleri kendi dinleyicisinde
    cadKomut(b.dataset.cadkom);
  });
  main.addEventListener('change', function (e) {
    var t = e.target, pl = tpPlan(); if (!pl || !t.dataset) return;
    if (t.dataset.cados) { cadAyar(pl).osnap[t.dataset.cados] = t.checked ? 1 : 0; kaydetPlanla(); tpCiz(); }
    else if (t.id === 'linDuzelt') { geriIzle(); if (t.checked) delete pl.hatDuzelt; else pl.hatDuzelt = false; kaydetPlanla(); }
    else if (t.id === 'cadPolarAci') { var a = String(t.value).split(/[;,\s]+/).map(function (x) { return parseFloat(String(x).replace(',', '.')); }).filter(function (x) { return !isNaN(x); }).map(function (x) { return ((x % 360) + 360) % 360; }); if (a.length) { cadAyar(pl).polarAci = a; kaydetPlanla(); toast('POLAR açıları: ' + a.join(', ') + '°'); } }
    else if (t.id === 'cadOfsMm') { var v = parseFloat(String(t.value).replace(',', '.')); if (v > 0) { cadAyar(pl).ofsetMm = v; kaydetPlanla(); toast('OFFSET varsayılanı ' + v + ' mm'); tpSecPanel(); } else { t.value = cadAyar(pl).ofsetMm; } }
  });
  main.addEventListener('keydown', function (e) {
    if (e.target && e.target.id === 'cadGirdi' && e.key === 'Enter') { e.preventDefault(); var m = e.target.value.trim(); e.target.value = ''; if (m) cadGirdi(m); else if (CAD.cizim) cadCizimBitir(tpPlan()); }
  });
  document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) || e.altKey) return; if (cadTus(e)) e.stopPropagation(); }, true);
  main.addEventListener('contextmenu', function (e) {
    if (!e.target || e.target.id !== 'tpTuval' || !cadAcik()) return; var pl = tpPlan(); if (!pl) return;
    if (TPV.arac === 'cad_grip' && CAD.grip) { e.preventDefault(); cadGripSil(); }
    else if (TPV.arac === 'cad_cizim' && CAD.cizim) { e.preventDefault(); cadCizimBitir(pl); }
  });
  window.__cadPlan = function () { var pl = tpPlan(); return pl ? JSON.parse(JSON.stringify(pl)) : null; };   // v176: tarayıcı testleri için salt okunur kopya
