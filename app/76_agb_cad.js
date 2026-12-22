  // ================================================================================================================
  // v183 — AG BAĞLANTI HATTI VAZİYET PLANI: AutoCAD benzeri düzenleme komutları (arayüz)
  // OFFSET, MOVE, COPY, ROTATE, MIRROR, SCALE, ARRAY, EXTEND, BREAK, JOIN, FILLET, CHAMFER + kesişim / dik / yakın yakalama + POLAR.
  // Geometri agb_cad.js'tedir (saf modül, testli). Burada yalnız etkileşim ve ekran vardır. Hesap ve çıktı mantığına dokunulmaz:
  // komutlar yalnız vaziyet verisini (parsel, bina, yol, açık çizgi, sokak yazısı) değiştirir; kablo / direk / kofre bu komutlarla değişmez.
  // Komutlar önce nesne seçimi ister (ya da Seç aracıyla önceden seçilmiş nesneleri kullanır); Enter ile ilerler, Esc çıkar.
  // ================================================================================================================
  var AGBC = window.TuelsanAgbCad;
  var AGB_CAD_ARAC = [
    ['ofset', 'OFFSET', 'önce mesafeyi yazıp Enter (ya da iki noktaya tıklayın), sonra çizgiye, sonra paralelin çıkacağı tarafa tıklayın · Esc: bitir'],
    ['tasi', 'MOVE', 'nesne seçin (ya da Seç aracıyla önceden seçin) + Enter · taban noktasına, sonra hedefe tıklayın (ya da mesafe yazıp Enter)'],
    ['kopya', 'COPY', 'nesne seçin + Enter · taban noktasına, sonra hedef(ler)e tıklayın; Esc: bitir'],
    ['dondur', 'ROTATE', 'nesne seçin + Enter · merkeze tıklayın, sonra açı için tıklayın (ya da derece yazıp Enter)'],
    ['yansit', 'MIRROR', 'nesne seçin + Enter · yansıma ekseninin iki noktasına tıklayın (özgün nesne korunur, ayna kopyası eklenir)'],
    ['buyut', 'SCALE', 'nesne seçin + Enter · taban noktasına tıklayın, sonra katsayıyı yazıp Enter (ör. 1,5)'],
    ['dizi', 'ARRAY', 'nesne seçin + Enter · taban noktasına, sonra adım noktasına tıklayın; önce adedi yazıp Enter ile değiştirebilirsiniz'],
    ['uzat', 'EXTEND', 'uzatılacak açık çizginin ucuna yakın tıklayın; doğrultusunda ilk kesen çizgiye uzar'],
    ['kir', 'BREAK', 'çizgiyi bölmek istediğiniz noktaya tıklayın (kapalı şekil açılır)'],
    ['birles', 'JOIN', 'birleştirilecek iki açık çizgiye sırayla tıklayın (uçları yakın olmalı)'],
    ['yuvarla', 'FILLET', 'önce yarıçapı yazıp Enter, sonra yuvarlatılacak köşeye tıklayın · Esc: bitir'],
    ['pah', 'CHAMFER', 'önce pah mesafesini yazıp Enter, sonra köşeye tıklayın · Esc: bitir']
  ];
  AGB_CAD_ARAC.forEach(function (a) { AGB_ARAC.push(a); });
  var AGB_CAD_ID = AGB_CAD_ARAC.map(function (a) { return a[0]; });
  var AGB_POLAR = [0, 45, 90, 135, 180, 225, 270, 315];
  AGB.cad = null; AGB.polar = false; AGB.ofsMesafe = 0; AGB.yaricap = 0; AGB.diziAdet = 3;
  function agbCadMi(a) { return AGB_CAD_ID.indexOf(a) >= 0; }
  function agbCadBirim() { return agbVaz().olcek ? 'm' : 'px'; }
  function agbCadPx(v) { var o = agbVaz().olcek; return o ? v / o : v; }
  function agbCadMetin(px) { var o = agbVaz().olcek; return o ? (Math.round(px * o * 100) / 100 + ' m') : (Math.round(px * 10) / 10 + ' px'); }
  function agbCadRef() { var C = AGB.cad; if (!C) return null; if (C.adim === 'hedef' || C.adim === 'aci' || C.adim === 'katsayi') return C.taban || null; if (C.adim === 'e2') return C.e1 || null; return null; }
  function agbCadIp(m) { if (AGB.cad) AGB.cad.ip = m; agbKomutYaz(); }
  // ---------------------------------------------------------------- başlatma / sıfırlama
  function agbCadBasla() {
    AGB.cad = null; if (!agbCadMi(AGB.arac)) return;
    var a = AGB.arac, sec = AGB.secim.filter(function (s) { return s.tur !== 'kablo'; }); AGB.cad = { adim: 'sec', ip: '' };
    var toplu = ['tasi', 'kopya', 'dondur', 'yansit', 'buyut', 'dizi'];
    if (toplu.indexOf(a) >= 0) { AGB.secim = sec; if (sec.length) agbCadIleri(); else agbCadIp(agbCadAd(a) + ': nesneleri seçin (Shift: çıkar), bitince Enter. Çoklu seçim için önce Seç aracıyla kutu / kement kullanın'); return; }
    if (a === 'ofset') { AGB.secim = []; if (AGB.ofsMesafe > 0) { AGB.cad.adim = 'nesne'; agbCadIp('OFFSET (' + agbCadMetin(AGB.ofsMesafe) + '): ofsetlenecek çizgiye tıklayın · yeni mesafe için sayı yazıp Enter'); } else { AGB.cad.adim = 'mesafe'; agbCadIp('OFFSET: mesafeyi yazıp Enter (' + agbCadBirim() + ') ya da iki noktaya tıklayın'); } return; }
    if (a === 'uzat') { AGB.secim = []; AGB.cad.adim = 'nesne'; agbCadIp('EXTEND: uzatılacak açık çizginin ucuna yakın tıklayın'); return; }
    if (a === 'kir') { AGB.secim = []; AGB.cad.adim = 'nokta'; agbCadIp('BREAK: bölünecek noktaya tıklayın'); return; }
    if (a === 'birles') { AGB.secim = []; AGB.cad.adim = 'a'; agbCadIp('JOIN: birinci açık çizgiye tıklayın'); return; }
    if (a === 'yuvarla' || a === 'pah') { AGB.secim = []; AGB.cad.adim = AGB.yaricap > 0 ? 'kose' : 'yaricap'; agbCadIp(AGB.yaricap > 0 ? agbCadAd(a) + ' (' + agbCadMetin(AGB.yaricap) + '): köşeye tıklayın · yeni değer için sayı yazıp Enter' : agbCadAd(a) + ': ' + (a === 'pah' ? 'pah mesafesini' : 'yarıçapı') + ' yazıp Enter (' + agbCadBirim() + ')'); }
  }
  function agbCadAd(a) { var x = AGB_CAD_ARAC.filter(function (t) { return t[0] === a; })[0]; return x ? x[1] : a; }
  function agbCadBitirAraci() { AGB.cad = null; AGB.secim = []; agbAracSec('sec'); }
  // seçim tamamlandı: ilk nokta adımına geç
  function agbCadIleri() {
    var a = AGB.arac, C = AGB.cad; if (!C) return;
    if (!AGB.secim.filter(function (s) { return s.tur !== 'kablo'; }).length) { agbCadIp(agbCadAd(a) + ': önce nesne seçin'); C.adim = 'sec'; return; }
    if (a === 'yansit') { C.adim = 'e1'; agbCadIp('MIRROR: yansıma ekseninin birinci noktasına tıklayın'); }
    else { C.adim = 'taban'; agbCadIp(agbCadAd(a) + ': ' + (a === 'dondur' ? 'dönme merkezine' : 'taban noktasına') + ' tıklayın (' + AGB.secim.length + ' nesne)'); }
    agbTuvalCiz();
  }
  // ---------------------------------------------------------------- şekil erişimi
  function agbCadPts(s) {
    var Z = agbVaz();
    if (s.tur === 'parsel') return Z.parsel && Z.parsel.length ? { pts: Z.parsel, kapali: true } : null;
    if (s.tur === 'bina') return Z.bina[s.i] ? { pts: Z.bina[s.i], kapali: true } : null;
    if (s.tur === 'yol') return Z.yollar[s.i] ? { pts: Z.yollar[s.i], kapali: false } : null;
    if (s.tur === 'acik') return Z.acik[s.i] ? { pts: Z.acik[s.i].p, kapali: false } : null;
    if (s.tur === 'sokak') { var q = Z.sokaklar[s.i]; return q && q.p1 && q.p2 ? { pts: [q.p1, q.p2], kapali: false } : null; }
    return null;
  }
  // yeni şekil ekler (kopya / sonuç): tür korunur; kapalı parsel çıktısı kapalı açık çizgi olur
  function agbCadEkle(tur, pts, kapali, kaynak) {
    var Z = agbVaz(), g = pts.map(function (q) { return [q[0], q[1]]; });
    if (tur === 'bina') Z.bina.push(g);
    else if (tur === 'yol') Z.yollar.push(g);
    else if (tur === 'parsel') { if (kapali) g.push([g[0][0], g[0][1]]); Z.acik.push({ k: 'parsel', p: g }); }
    else if (tur === 'acik') Z.acik.push({ k: (kaynak && kaynak.k) || 'parsel', p: g });
    else if (tur === 'sokak') Z.sokaklar.push({ p1: g[0], p2: g[1], ad: (kaynak && kaynak.ad) || '' });
  }
  function agbCadYaz(s, g) {   // yerinde değiştir
    var Z = agbVaz();
    if (s.tur === 'parsel') Z.parsel = g; else if (s.tur === 'bina') Z.bina[s.i] = g; else if (s.tur === 'yol') Z.yollar[s.i] = g; else if (s.tur === 'acik') Z.acik[s.i].p = g;
    else if (s.tur === 'sokak') { Z.sokaklar[s.i].p1 = g[0]; Z.sokaklar[s.i].p2 = g[1]; }
  }
  function agbCadSecimUygula(fn, kopya) {
    var Z = agbVaz(), n = 0, atlanan = 0, liste = AGB.secim.slice();
    agbKaydetGeri();
    liste.forEach(function (s) {
      var sk = agbCadPts(s); if (!sk) { atlanan++; return; } var g = fn(sk.pts); if (!g) { atlanan++; return; }
      if (kopya) agbCadEkle(s.tur, g, sk.kapali, s.tur === 'acik' ? Z.acik[s.i] : s.tur === 'sokak' ? Z.sokaklar[s.i] : null); else agbCadYaz(s, g); n++;
    });
    return { n: n, atlanan: atlanan };
  }
  function agbCadSekilVer(ham) {   // tıklanan şekil: { tur, i, sk } (direk / kofre / kablo hariç)
    var en = agbEnYakin(ham); if (!en || en.tur === 'direk' || en.tur === 'kofre' || en.tur === 'kablo') return null;
    var sk = agbCadPts(en); return sk ? { tur: en.tur, i: en.i, sk: sk } : null;
  }
  // ---------------------------------------------------------------- tıklama akışı
  function agbCadTikla(q) {
    if (!agbCadMi(AGB.arac)) return false;
    if (!AGB.cad) agbCadBasla(); var C = AGB.cad, a = AGB.arac, ham = AGB.ham || q, Z = agbVaz(), u = agbBirim();
    if (!C) return true;
    if (C.adim === 'sec') {
      var en = agbCadSekilVer(ham); if (!en) { agbCadIp(agbCadAd(a) + ': nesneye tıklayın (Enter: seçimi bitir)'); return true; }
      if (AGB.shift) AGB.secim = AGB.secim.filter(function (x) { return !(x.tur === en.tur && x.i === en.i); }); else if (!agbSecMi(en.tur, en.i)) AGB.secim.push({ tur: en.tur, i: en.i });
      agbCadIp(agbCadAd(a) + ': ' + AGB.secim.length + ' nesne seçili · Enter: devam'); agbTuvalCiz(); return true;
    }
    var dx, dy, r, sec;
    switch (a) {
      case 'tasi': case 'kopya':
        if (C.adim === 'taban') { C.taban = q; C.adim = 'hedef'; agbCadIp(agbCadAd(a) + ': hedef noktaya tıklayın ya da mesafe yazıp Enter' + (a === 'kopya' ? ' · Esc: bitir' : '')); agbTuvalCiz(); return true; }
        dx = q[0] - C.taban[0]; dy = q[1] - C.taban[1]; if (!dx && !dy) return true;
        r = agbCadSecimUygula(function (p) { return AGBC.tasi(p, dx, dy); }, a === 'kopya'); agbCadSonuc(r, a === 'kopya' ? 'kopyalandı' : 'taşındı');
        if (a === 'tasi') { agbCadBitirAraci(); agbDegisti(); return true; } agbDegisti(); return true;
      case 'dondur':
        if (C.adim === 'taban') { C.taban = q; C.adim = 'aci'; agbCadIp('ROTATE: açı için tıklayın (merkezden o yöne döner) ya da derece yazıp Enter'); agbTuvalCiz(); return true; }
        agbCadDondurUygula(AGBC.aciDeg(C.taban, q)); return true;
      case 'yansit':
        if (C.adim === 'e1') { C.e1 = q; C.adim = 'e2'; agbCadIp('MIRROR: eksenin ikinci noktasına tıklayın'); agbTuvalCiz(); return true; }
        if (Math.hypot(q[0] - C.e1[0], q[1] - C.e1[1]) < 1e-6) return true;
        r = agbCadSecimUygula(function (p) { return AGBC.yansit(p, C.e1, q); }, true); agbCadSonuc(r, 'yansıtıldı (ayna kopyası eklendi)'); agbCadBitirAraci(); agbDegisti(); return true;
      case 'buyut':
        if (C.adim === 'taban') { C.taban = q; C.adim = 'katsayi'; agbCadIp('SCALE: katsayıyı yazıp Enter (ör. 1,5 · 0,5)'); agbTuvalCiz(); return true; }
        return true;
      case 'dizi':
        if (C.adim === 'taban') { C.taban = q; C.adim = 'hedef'; agbCadIp('ARRAY: adım noktasına tıklayın (' + AGB.diziAdet + ' kopya) · adedi değiştirmek için sayı yazıp Enter'); agbTuvalCiz(); return true; }
        dx = q[0] - C.taban[0]; dy = q[1] - C.taban[1]; if (!dx && !dy) return true;
        agbKaydetGeri(); var topl = 0, ssec = AGB.secim.slice(); for (var k = 1; k <= AGB.diziAdet; k++) { var o = k; var rr = agbCadSecimUygulaSessiz(ssec, function (p) { return AGBC.tasi(p, dx * o, dy * o); }); topl += rr; }
        toast(topl + ' kopya eklendi (Ctrl+Z geri alır)'); agbCadBitirAraci(); agbDegisti(); return true;
      case 'ofset':
        if (C.adim === 'mesafe') { if (!C.m1) { C.m1 = q; agbCadIp('OFFSET: ikinci noktaya tıklayın'); agbTuvalCiz(); return true; } var dm = Math.hypot(q[0] - C.m1[0], q[1] - C.m1[1]); C.m1 = null; if (dm > 0) agbCadMesafeAyarla(dm); return true; }
        if (C.adim === 'nesne' || C.adim === 'taraf') {
          if (C.adim === 'taraf' && C.nes) { agbCadOfsetUygula(q); return true; }
          var os = agbCadSekilVer(ham); if (!os || os.tur === 'sokak') { agbCadIp('OFFSET: bir çizgiye ya da şekle tıklayın'); return true; }
          C.nes = os; AGB.secim = [{ tur: os.tur, i: os.i }]; C.adim = 'taraf'; agbCadIp('OFFSET: paralelin çıkacağı tarafa tıklayın'); agbTuvalCiz(); return true;
        }
        return true;
      case 'uzat':
        var us = agbCadSekilVer(ham); if (!us || us.sk.kapali || us.tur === 'sokak') { agbCadIp('EXTEND: açık bir çizginin ucuna tıklayın'); return true; }
        var pts = us.sk.pts, n = pts.length, uc = Math.hypot(ham[0] - pts[0][0], ham[1] - pts[0][1]) <= Math.hypot(ham[0] - pts[n - 1][0], ham[1] - pts[n - 1][1]) ? 0 : n - 1;
        var kenar = []; agbSekiller().forEach(function (sk) { if (sk.tur === us.tur && sk.i === us.i) return; if (sk.tur === 'sokak') return; var p = sk.pts, m = sk.kapali ? p.length : p.length - 1; for (var i = 0; i < m; i++) kenar.push([p[i], p[(i + 1) % p.length]]); });
        var ru = AGBC.uzat(pts, uc, kenar); if (!ru.ok) { toast(ru.msg); return true; }
        agbKaydetGeri(); agbCadYaz({ tur: us.tur, i: us.i }, ru.pts); toast('Çizgi ' + agbCadMetin(ru.uzunluk) + ' uzatıldı'); AGB.secim = []; agbDegisti(); return true;
      case 'kir':
        var ks = agbCadSekilVer(ham); if (!ks || ks.tur === 'sokak') { agbCadIp('BREAK: bir çizgiye ya da şekle tıklayın'); return true; }
        var rk = AGBC.kir(ks.sk.pts, AGBC.polyYakin(ks.sk.pts, ham, ks.sk.kapali).p, ks.sk.kapali); if (!rk.ok) { toast(rk.msg); return true; }
        agbKaydetGeri();
        if (ks.sk.kapali) { if (ks.tur === 'parsel') Z.parsel = []; else Z.bina.splice(ks.i, 1); Z.acik.push({ k: ks.tur, p: rk.parcalar[0] }); }
        else if (ks.tur === 'yol') { Z.yollar[ks.i] = rk.parcalar[0]; Z.yollar.push(rk.parcalar[1]); }
        else { var kk = Z.acik[ks.i].k; Z.acik[ks.i].p = rk.parcalar[0]; Z.acik.push({ k: kk, p: rk.parcalar[1] }); }
        toast(ks.sk.kapali ? 'Kapalı şekil bu noktadan açıldı' : 'Çizgi iki parçaya bölündü'); AGB.secim = []; agbDegisti(); return true;
      case 'birles':
        var bs = agbCadSekilVer(ham); if (!bs || bs.sk.kapali || bs.tur === 'sokak') { agbCadIp('JOIN: açık bir çizgiye tıklayın'); return true; }
        if (C.adim === 'a') { C.a = bs; AGB.secim = [{ tur: bs.tur, i: bs.i }]; C.adim = 'b'; agbCadIp('JOIN: ikinci açık çizgiye tıklayın'); agbTuvalCiz(); return true; }
        if (bs.tur === C.a.tur && bs.i === C.a.i) return true;
        if (bs.tur !== C.a.tur || (bs.tur === 'acik' && Z.acik[bs.i].k !== Z.acik[C.a.i].k)) { toast('Yalnız aynı türdeki çizgiler birleştirilir'); return true; }
        var rb = AGBC.birlestir(C.a.sk.pts, bs.sk.pts, 12 * u); if (!rb.ok) { toast(rb.msg); return true; }
        agbKaydetGeri();
        var ia = C.a.i, ib = bs.i, tur = bs.tur, kf = tur === 'acik' ? Z.acik[ia].k : null;
        if (tur === 'yol') { Z.yollar[ia] = rb.pts; Z.yollar.splice(ib, 1); }
        else { Z.acik.splice(Math.max(ia, ib), 1); Z.acik.splice(Math.min(ia, ib), 1); if (rb.kapali && kf === 'bina') Z.bina.push(rb.pts); else if (rb.kapali && kf === 'parsel' && !(Z.parsel && Z.parsel.length)) Z.parsel = rb.pts; else Z.acik.push({ k: kf, p: rb.kapali ? rb.pts.concat([rb.pts[0].slice()]) : rb.pts }); }
        toast(rb.kapali ? 'Çizgiler birleşip kapalı şekil oldu' : 'Çizgiler birleştirildi'); AGB.secim = []; C.a = null; C.adim = 'a'; agbCadIp('JOIN: birinci açık çizgiye tıklayın'); agbDegisti(); return true;
      case 'yuvarla': case 'pah':
        if (C.adim !== 'kose') { agbCadIp(agbCadAd(a) + ': önce ' + (a === 'pah' ? 'mesafeyi' : 'yarıçapı') + ' yazıp Enter'); return true; }
        var fs = agbCadSekilVer(ham); if (!fs || fs.tur === 'sokak') { agbCadIp(agbCadAd(a) + ': bir şeklin köşesine tıklayın'); return true; }
        var kose = -1, kd = Infinity; fs.sk.pts.forEach(function (p, i) { var d = Math.hypot(p[0] - ham[0], p[1] - ham[1]); if (d < kd) { kd = d; kose = i; } });
        if (kd > 16 * u) { agbCadIp(agbCadAd(a) + ': köşe noktasına daha yakın tıklayın'); return true; }
        var rf = (a === 'pah' ? AGBC.koseKes : AGBC.koseYuvarla)(fs.sk.pts, kose, AGB.yaricap, fs.sk.kapali); if (!rf.ok) { toast(rf.msg); return true; }
        agbKaydetGeri(); agbCadYaz({ tur: fs.tur, i: fs.i }, rf.pts); toast(a === 'pah' ? 'Köşe kesildi' : 'Köşe yuvarlatıldı'); agbDegisti(); return true;
    }
    return true;
  }
  function agbCadSecimUygulaSessiz(liste, fn) {   // ARRAY: geri-al kaydı dışarıda yapılır
    var Z = agbVaz(), n = 0; liste.forEach(function (s) { var sk = agbCadPts(s); if (!sk) return; var g = fn(sk.pts); if (!g) return; agbCadEkle(s.tur, g, sk.kapali, s.tur === 'acik' ? Z.acik[s.i] : s.tur === 'sokak' ? Z.sokaklar[s.i] : null); n++; });
    return n;
  }
  function agbCadSonuc(r, ek) { if (r.n) toast(r.n + ' nesne ' + ek + (r.atlanan ? ' · ' + r.atlanan + ' atlandı' : '') + ' (Ctrl+Z geri alır)'); else toast('İşlem uygulanamadı'); }
  function agbCadDondurUygula(deg) {
    var C = AGB.cad; if (!C || !C.taban) return;
    var r = agbCadSecimUygula(function (p) { return AGBC.dondur(p, C.taban, deg); }, false); agbCadSonuc(r, Math.round(deg * 10) / 10 + '° döndürüldü'); agbCadBitirAraci(); agbDegisti();
  }
  function agbCadMesafeAyarla(px) { AGB.ofsMesafe = px; if (AGB.cad) { AGB.cad.adim = 'nesne'; agbCadIp('OFFSET (' + agbCadMetin(px) + '): ofsetlenecek çizgiye tıklayın'); } agbTuvalCiz(); }
  // OFFSET: tarafı belirle ve uygula (önizleme de aynı hesabı kullanır)
  function agbCadOfsetHesap(q) {
    var C = AGB.cad; if (!C || !C.nes) return null; var sk = agbCadPts({ tur: C.nes.tur, i: C.nes.i }); if (!sk) return null;
    var taraf;
    if (sk.kapali) { var ic = false, p = sk.pts; for (var i = 0, j = p.length - 1; i < p.length; j = i++) { if (((p[i][1] > q[1]) !== (p[j][1] > q[1])) && (q[0] < (p[j][0] - p[i][0]) * (q[1] - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0])) ic = !ic; } taraf = ic ? 'ic' : 'dis'; }
    else { var y = AGBC.polyYakin(sk.pts, q, false), a = sk.pts[y.seg], b = sk.pts[y.seg + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; taraf = ((q[0] - a[0]) * uy - (q[1] - a[1]) * ux) > 0 ? 'sol' : 'sag'; }
    var r = AGBC.ofset(sk.pts, AGB.ofsMesafe, taraf, sk.kapali); r.kapali = sk.kapali; r.sk = sk; return r;
  }
  function agbCadOfsetUygula(q) {
    var C = AGB.cad, r = agbCadOfsetHesap(q); if (!r) return; if (!r.ok) { toast(r.msg); return; }
    agbKaydetGeri(); var Z = agbVaz(); agbCadEkle(C.nes.tur, r.pts, r.kapali, C.nes.tur === 'acik' ? Z.acik[C.nes.i] : null);
    toast('Paralel çizgi eklendi (' + agbCadMetin(AGB.ofsMesafe) + ')'); C.nes = null; C.adim = 'nesne'; AGB.secim = []; agbCadIp('OFFSET (' + agbCadMetin(AGB.ofsMesafe) + '): sıradaki çizgiye tıklayın · Esc: bitir'); agbDegisti();
  }
  // yazılan sayı (agbUzunlukGir içinden çağrılır): true = işlendi
  function agbCadYazim(d) {
    if (!agbCadMi(AGB.arac) || !AGB.cad) return false; var C = AGB.cad, a = AGB.arac, q = AGB.fare && AGB.fare.q;
    if (a === 'ofset') { agbCadMesafeAyarla(agbCadPx(d)); C.m1 = null; if (C.nes) C.adim = 'taraf'; return true; }
    if (a === 'yuvarla' || a === 'pah') { AGB.yaricap = agbCadPx(d); C.adim = 'kose'; agbCadIp(agbCadAd(a) + ' (' + agbCadMetin(AGB.yaricap) + '): köşeye tıklayın'); return true; }
    if (a === 'buyut' && C.adim === 'katsayi') { var r = agbCadSecimUygula(function (p) { return AGBC.olcekle(p, C.taban, d); }, false); agbCadSonuc(r, '× ' + d + ' ölçeklendi'); agbCadBitirAraci(); agbDegisti(); return true; }
    if (a === 'dondur' && C.adim === 'aci') { agbCadDondurUygula(d); return true; }
    if (a === 'dizi' && C.adim !== 'sec') { AGB.diziAdet = Math.max(1, Math.min(50, Math.round(d))); agbCadIp('ARRAY: ' + AGB.diziAdet + ' kopya · ' + (C.adim === 'taban' ? 'taban noktasına' : 'adım noktasına') + ' tıklayın'); return true; }
    if ((a === 'tasi' || a === 'kopya') && C.adim === 'hedef' && q && C.taban) {   // mesafe + imleç yönü
      var dx = q[0] - C.taban[0], dy = q[1] - C.taban[1], L = Math.hypot(dx, dy); if (!L) return true; var px = agbCadPx(d);
      agbCadTikla([C.taban[0] + dx / L * px, C.taban[1] + dy / L * px]); return true;
    }
    return false;
  }
  // Enter / boşluk / sağ tık: seçimi bitir ya da komutu kapat. true = işlendi
  function agbCadBitir() {
    if (!agbCadMi(AGB.arac)) return false; var C = AGB.cad;
    if (C && C.adim === 'sec') { agbCadIleri(); return true; }
    agbCadBitirAraci(); agbTuvalCiz(); return true;
  }
  // ---------------------------------------------------------------- önizleme (geçici katman)
  function agbCadOnizleHesap() {
    var C = AGB.cad, q = AGB.fare && AGB.fare.q, a = AGB.arac, o = []; if (!C || !q) return o;
    var al = function (fn) { AGB.secim.forEach(function (s) { var sk = agbCadPts(s); if (!sk) return; var g = fn(sk.pts); if (g) o.push({ pts: g, kapali: sk.kapali }); }); };
    if ((a === 'tasi' || a === 'kopya') && C.adim === 'hedef') { var dx = q[0] - C.taban[0], dy = q[1] - C.taban[1]; al(function (p) { return AGBC.tasi(p, dx, dy); }); }
    else if (a === 'dondur' && C.adim === 'aci') { var dg = AGBC.aciDeg(C.taban, q); al(function (p) { return AGBC.dondur(p, C.taban, dg); }); }
    else if (a === 'yansit' && C.adim === 'e2') al(function (p) { return AGBC.yansit(p, C.e1, q); });
    else if (a === 'dizi' && C.adim === 'hedef') { var ex = q[0] - C.taban[0], ey = q[1] - C.taban[1]; for (var k = 1; k <= AGB.diziAdet; k++) (function (kk) { al(function (p) { return AGBC.tasi(p, ex * kk, ey * kk); }); })(k); }
    else if (a === 'ofset' && C.adim === 'taraf' && C.nes) { var r = agbCadOfsetHesap(q); if (r && r.ok) o.push({ pts: r.pts, kapali: r.kapali }); else if (r) o.push({ pts: r.sk.pts, kapali: r.kapali, hata: true }); }
    return o;
  }
  function agbCadOnizle() {
    var sv = $('#agbSvg'); if (!sv) return; var g = sv.querySelector('#gOnizle'); if (!g) return;
    var u = agbBirim(), h = '';
    agbCadOnizleHesap().forEach(function (s) { h += '<' + (s.kapali && s.pts.length > 2 ? 'polygon' : 'polyline') + ' fill="none" stroke="' + (s.hata ? '#e03131' : '#e8590c') + '" stroke-width="' + 1.8 * u + '" stroke-dasharray="' + 6 * u + ' ' + 4 * u + '" points="' + s.pts.map(function (q) { return q[0] + ',' + q[1]; }).join(' ') + '"/>'; });
    var C = AGB.cad; if (C && C.taban && AGB.cad.adim !== 'sec') h += '<circle cx="' + C.taban[0] + '" cy="' + C.taban[1] + '" r="' + 4 * u + '" fill="#e8590c"/>';
    if (C && C.e1) h += '<circle cx="' + C.e1[0] + '" cy="' + C.e1[1] + '" r="' + 4 * u + '" fill="#e8590c"/>';
    g.innerHTML = h;
  }
  // ---------------------------------------------------------------- yakalama eklentileri: kesişim, dik, yakın
  function agbYakalaEk(ham, en, haric) {
    if (!AGB.osnap || !AGBC) return en; var u = agbBirim(), tol = 11 * u, sk = agbSekiller().filter(function (s) { return s.tur !== 'kablo' && s.tur !== 'sokak'; });
    AGBC.kesisimler(sk).forEach(function (q) { var d = Math.hypot(q[0] - ham[0], q[1] - ham[1]); if (d < tol && (!en || d < en.d - 2 * u)) en = { q: q, d: d, tur: 'kesişim' }; });
    if (en) return en;
    var ref = agbAktifNoktalar().slice(-1)[0] || agbCadRef(), best = null;
    sk.forEach(function (s) { var p = s.pts, m = s.kapali ? p.length : p.length - 1;
      for (var i = 0; i < m; i++) { var a = p[i], b = p[(i + 1) % p.length]; if (!a || !b) continue;
        if (ref) { var f = AGBC.dikAyak(ref, a, b); if (f && Math.hypot(f[0] - ref[0], f[1] - ref[1]) > 2 * u) { var dd = Math.hypot(f[0] - ham[0], f[1] - ham[1]); if (dd < tol && (!best || dd < best.d)) best = { q: f, d: dd, tur: 'dik' }; } }
      } });
    return best || en;
  }
  // ---------------------------------------------------------------- bağlamalar: POLAR düğmesi / F10, araç değişimi
  main.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act=agbPolar]'); if (!b || !main.contains(b)) return;
    AGB.polar = !AGB.polar; if (AGB.polar) AGB.ortho = false; b.setAttribute('aria-pressed', String(AGB.polar)); var bo = main.querySelector('[data-act=agbOrtho]'); if (bo) bo.setAttribute('aria-pressed', String(AGB.ortho)); toast('POLAR ' + (AGB.polar ? 'açık (45° katları)' : 'kapalı'));
  });
  document.addEventListener('keydown', function (e) {
    if (S.sekme !== 'agb' || e.key !== 'F10' || /INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return;
    e.preventDefault(); var b = main.querySelector('[data-act=agbPolar]'); if (b) b.click(); else { AGB.polar = !AGB.polar; toast('POLAR ' + (AGB.polar ? 'açık' : 'kapalı')); }
  }, true);
  window.__agbVaz = function () { try { return JSON.parse(JSON.stringify(agbVaz())); } catch (e) { return null; } };   // test kancası: vaziyet verisinin kopyası
  window.__agbDur = function () { return { arac: AGB.arac, adim: AGB.cad && AGB.cad.adim, secim: AGB.secim.length, ofs: AGB.ofsMesafe, polar: AGB.polar }; };
