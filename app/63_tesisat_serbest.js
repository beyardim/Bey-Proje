  // ================================================================================================================
  // v184 — TESİSAT PLANI SERBEST ÇİZİM (arayüz): çizgi, çoklu çizgi, dikdörtgen, daire, yay, yazı, ölçü, tarama, blok;
  // seçim (tıkla / pencere), taşı, kopyala, döndür, yansıt, ölçekle, dizi, sil, patlat; DXF'ten geri okuma (AutoCAD gidiş-dönüş).
  // Veri ve geometri tesisat_serbest.js'tedir (saf modül, testli). Burada yalnız etkileşim, ekran çizimi ve paneller vardır.
  // İlke: serbest nesneler HESABA GİRMEZ ve elektriksel bağlantı kurmaz; yalnız çizilir (ekran, PDF, DXF). DXF'ten "hat" olarak alma
  // yalnız kullanıcı o katmanı açıkça "Hat" seçerse yapılır; alınan hat linyesiz ve bağlantısızdır.
  // ================================================================================================================
  var SB = { katman: 'SERBEST', ci: 7, d: false, sec: [], p: [], islem: null, son: null, pen: null, imp: null,
    yazi: { s: '', h: 0.2, rot: 0 }, olcu: { h: 0.12 }, tarama: { aci: 45, aralik: 0.1, capraz: false, sinir: true },
    dizi: { sat: 2, sut: 2, dx: 1, dy: 1 }, blok: { ad: '' }, ekle: { ad: '', rot: 0, olcek: 1 }, yansit: { koru: true }, olcek: { k: 2 } };
  var SBARAC = ['cad_sb_sec', 'cad_sb_cizgi', 'cad_sb_pl', 'cad_sb_dik', 'cad_sb_daire', 'cad_sb_yay', 'cad_sb_yazi', 'cad_sb_olcu', 'cad_sb_tarama',
    'cad_sb_tasi', 'cad_sb_kopya', 'cad_sb_dondur', 'cad_sb_yansit', 'cad_sb_olcek', 'cad_sb_dizi', 'cad_sb_blok', 'cad_sb_ekle'];
  SBARAC.forEach(function (k) { CADARAC.push(k); });
  Object.assign(CAD_AD, { cad_sb_sec: 'Seç', cad_sb_cizgi: 'Çizgi', cad_sb_pl: 'Çoklu çizgi', cad_sb_dik: 'Dikdörtgen', cad_sb_daire: 'Daire', cad_sb_yay: 'Yay', cad_sb_yazi: 'Yazı', cad_sb_olcu: 'Ölçü',
    cad_sb_tarama: 'Tarama', cad_sb_tasi: 'Taşı', cad_sb_kopya: 'Kopyala', cad_sb_dondur: 'Döndür', cad_sb_yansit: 'Yansıt', cad_sb_olcek: 'Ölçekle', cad_sb_dizi: 'Dizi', cad_sb_blok: 'Blok yap', cad_sb_ekle: 'Blok ekle' });
  Object.assign(CAD_IP, {
    cad_sb_sec: 'SEÇ (serbest çizim): nesneye tıklayın (Shift: ekle / çıkar); boş yerde iki köşe tıklayın — soldan sağa tamamen içindekiler, sağdan sola değenler',
    cad_sb_cizgi: 'ÇİZGİ: iki noktaya tıklayın; zincir sürer (Enter / Esc: bitir). Sayı yazıp Enter: uzunluk (2,5) ya da uzunluk<açı (2,5<45)',
    cad_sb_pl: 'ÇOKLU ÇİZGİ: köşelere tıklayın; Enter ya da çift tık: bitir, panelden "Kapat" ile kapalı yapılır (Backspace: son nokta)',
    cad_sb_dik: 'DİKDÖRTGEN: iki karşıt köşeye tıklayın',
    cad_sb_daire: 'DAİRE: merkeze, sonra çevre noktasına tıklayın (ya da yarıçapı yazıp Enter)',
    cad_sb_yay: 'YAY: başlangıç, yay üzerinde bir nokta, bitiş noktasına tıklayın (gerçek yay: DXF\'te ARC olarak yazılır)',
    cad_sb_yazi: 'YAZI: önce panelden yazıyı girin, sonra konuma tıklayın (her tık bir kopya yerleştirir)',
    cad_sb_olcu: 'ÖLÇÜ: iki noktaya, sonra ölçü çizgisinin geçeceği yere tıklayın. Metin otomatik (m); panelden elle değiştirilebilir',
    cad_sb_tarama: 'TARAMA: kapalı bir serbest nesnenin (daire, kapalı çizgi, dikdörtgen) içine tıklayın; yoksa sınır köşelerini tıklayıp Enter ile kapatın',
    cad_sb_tasi: 'TAŞI: önce Seç ile nesne(ler) seçin; taban noktasına, sonra hedef noktaya tıklayın',
    cad_sb_kopya: 'KOPYALA: önce Seç ile nesne(ler) seçin; taban noktasına, sonra her kopyanın yerine tıklayın (Esc: bitir)',
    cad_sb_dondur: 'DÖNDÜR: seçili nesneler için dönme merkezine, sonra yön noktasına tıklayın (açı = merkezden o noktaya yön); ya da açıyı yazıp Enter',
    cad_sb_yansit: 'YANSIT: seçili nesneler için yansıma ekseninin iki noktasına tıklayın',
    cad_sb_olcek: 'ÖLÇEKLE: seçili nesneler için taban noktasına tıklayın, çarpanı panelden ya da yazarak girin',
    cad_sb_dizi: 'DİZİ: seçili nesneleri satır x sütun çoğaltır; değerleri panelden girip "Uygula"',
    cad_sb_blok: 'BLOK YAP: seçili nesneler için adı panelden girin, taban noktasına tıklayın; seçim tek bir blok yerleşimine dönüşür',
    cad_sb_ekle: 'BLOK EKLE: panelden bloğu seçin, yerleştirilecek konuma tıklayın (döndürme ve ölçek panelden)'
  });
  function sbM() { return window.TuelsanSerbest || null; }
  function sbAraci(a) { return SBARAC.indexOf(a) >= 0; }
  function sbKontrol() { if (SB.son !== TPV.arac) { SB.p = []; SB.islem = null; SB.pen = null; SB.son = TPV.arac; } }
  function sbRef() { if (!sbAraci(TPV.arac)) return null; if (SB.p.length) return SB.p[SB.p.length - 1]; return SB.islem && SB.islem.a ? SB.islem.a : null; }
  function sbIm(pl, w) { var im = cadImlec(pl, w, sbRef()); CAD.imlec = im; return im; }
  function sbSayi(v) { var x = parseFloat(String(v).replace(',', '.')); return isNaN(x) ? 0 : x; }
  function sbSecTemizle(pl) { var S = sbM(); if (!S) return; SB.sec = SB.sec.filter(function (id) { return S.bul(pl, id); }); }
  function sbSecNesneler(pl) { var S = sbM(); return SB.sec.map(function (id) { return S.bul(pl, id); }).filter(Boolean); }
  function sbSecVar(pl) { sbSecTemizle(pl); if (!SB.sec.length) { toast('Önce Seç aracıyla nesne(ler) seçin'); return false; } return true; }
  function sbKatmanlar(pl) { var S = sbM(); if (!S) return []; var k = S.katmanlar(pl); return Object.keys(k).sort(); }
  function sbSifirla() {   // Esc: önce bekleyen işlem, ikinci Esc seçim
    if (SB.p.length || SB.islem || SB.pen) { SB.p = []; SB.islem = null; SB.pen = null; return true; }
    if (SB.sec.length) { SB.sec = []; return true; } SB.imp = null; return false;
  }
  function sbYeni(pl, o) {
    o.katman = SB.katman; o.ci = SB.ci; if (SB.d) o.d = true; geriAdim(); var r = sbM().ekle(pl, o);
    if (!cadSonuc(r)) return null; sbKatListeYenile(pl); return r.n;
  }
  function sbKatListeYenile(pl) { var el = $('#cadKatListe'); if (el && pl) el.innerHTML = cadEkKatSatirlari(pl); }   // yeni katman adı menüde hemen görünür

  // ---------------------------------------------------------------- yakalama: serbest nesne uç, orta, merkez, kadran noktaları (OSNAP'e eklenir)
  function sbAdaylar(pl, w, tol) {
    var S = sbM(), A = cadAyar(pl), o = [], os = A.osnap || {}; if (!S || !S.varMi(pl) || A.osnapAcik === false) return o;
    var yakin = function (p) { return Math.abs(p[0] - w[0]) <= tol * 1.5 && Math.abs(p[1] - w[1]) <= tol * 1.5; };
    var ekle = function (p, tip, ad) { if (os[tip] !== 0 && yakin(p)) o.push({ p: [p[0], p[1]], tip: tip, ad: ad }); };
    var seg = function (a, b) { ekle(a, 'uc', 'Uç'); ekle(b, 'uc', 'Uç'); ekle([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 'orta', 'Orta'); };
    pl.cad.serbest.n.forEach(function (n) {
      if (cadAyar(pl).katmanKapali && cadAyar(pl).katmanKapali[n.katman]) return;
      if (n.t === 'cizgi') seg(n.p1, n.p2);
      else if (n.t === 'pl') { for (var i = 1; i < n.p.length; i++) seg(n.p[i - 1], n.p[i]); if (n.kapali && n.p.length > 2) seg(n.p[n.p.length - 1], n.p[0]); }
      else if (n.t === 'daire') { ekle([n.x, n.y], 'merkez', 'Merkez'); [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(function (d) { ekle([n.x + d[0] * n.r, n.y + d[1] * n.r], 'uc', 'Kadran'); }); }
      else if (n.t === 'yay') { ekle([n.x, n.y], 'merkez', 'Merkez'); ekle(S.yayNokta(n, n.a1), 'uc', 'Uç'); ekle(S.yayNokta(n, n.a2), 'uc', 'Uç'); ekle(S.yayNokta(n, n.a1 + S.yayAcisi(n) / 2), 'orta', 'Orta'); }
      else if (n.t === 'yazi') ekle([n.x, n.y], 'uc', 'Yazı');
      else if (n.t === 'olcu') { ekle(n.p1, 'uc', 'Ölçü'); ekle(n.p2, 'uc', 'Ölçü'); }
      else if (n.t === 'tarama') n.p.forEach(function (q) { ekle(q, 'uc', 'Uç'); });
      else if (n.t === 'ekle') ekle([n.x, n.y], 'uc', 'Blok');
    });
    return o;
  }
  function sbImlecEk(pl, w, res, ref) {   // cadImlec sonucuna serbest nesne yakalaması ekler (başka bir yakalama yoksa)
    if (res.snap || !pl || !pl.cad || !pl.cad.serbest || !pl.cad.serbest.n.length) return res;
    var tol = cadTol(pl), ad = sbAdaylar(pl, w, tol), en = null;
    ad.forEach(function (a) { var d = Math.hypot(a.p[0] - w[0], a.p[1] - w[1]); if (d <= tol && (!en || d < en.d)) en = { d: d, a: a }; });
    if (!en) return res;
    var p = en.a.p, kis = ref ? { uz: Math.hypot(p[0] - ref[0], p[1] - ref[1]), aci: cadM().aciDeg(ref, p), tip: 'osnap' } : null;
    return { p: [+p[0].toFixed(3), +p[1].toFixed(3)], snap: { tip: en.a.tip, p: p, ad: en.a.ad }, kis: kis };
  }

  // ---------------------------------------------------------------- tıklamalar
  function sbTik(pl, w, e) {
    var S = sbM(); if (!S) return false; sbKontrol(); var a = TPV.arac, im = sbIm(pl, w), p = im.p, ayni = function (q, r) { return Math.hypot(q[0] - r[0], q[1] - r[1]) < 1e-4; }, cift = e && e.detail >= 2;
    if (a === 'cad_sb_sec') return sbSecTik(pl, w, e, p);
    if (a === 'cad_sb_cizgi') {
      if (!SB.p.length) { SB.p = [p]; cadBilgi('ÇİZGİ: ikinci noktaya tıklayın (Esc: bitir)'); tpCiz(); return true; }
      if (ayni(SB.p[0], p)) { if (cift) SB.p = []; tpCiz(); return true; }
      var n = sbYeni(pl, { t: 'cizgi', p1: SB.p[0], p2: p }); if (n) { SB.p = [p]; cadBilgi('Çizgi eklendi: ' + cadFmt(Math.hypot(n.p2[0] - n.p1[0], n.p2[1] - n.p1[1])) + ' m · sonraki nokta (Esc: bitir)'); } cadDeg(); return true;
    }
    if (a === 'cad_sb_pl') {
      if (SB.p.length && ayni(SB.p[SB.p.length - 1], p)) { if (cift) sbPlBitir(pl, false); return true; }
      SB.p.push(p); cadBilgi('ÇOKLU ÇİZGİ: ' + SB.p.length + ' nokta · Enter: bitir'); if (cift && SB.p.length >= 3) { SB.p.pop(); sbPlBitir(pl, false); return true; } tpCiz(); return true;
    }
    if (a === 'cad_sb_dik') {
      if (!SB.p.length) { SB.p = [p]; cadBilgi('DİKDÖRTGEN: karşıt köşeye tıklayın'); tpCiz(); return true; }
      var q = SB.p[0]; if (Math.abs(q[0] - p[0]) < 1e-4 || Math.abs(q[1] - p[1]) < 1e-4) { toast('Dikdörtgenin genişliği ve yüksekliği sıfırdan büyük olmalı'); return true; }
      var nd = sbYeni(pl, { t: 'pl', p: [[q[0], q[1]], [p[0], q[1]], [p[0], p[1]], [q[0], p[1]]], kapali: true }); SB.p = []; if (nd) cadBilgi('Dikdörtgen eklendi'); cadDeg(); return true;
    }
    if (a === 'cad_sb_daire') {
      if (!SB.p.length) { SB.p = [p]; cadBilgi('DAİRE: yarıçap için çevre noktasına tıklayın (ya da yarıçapı yazıp Enter)'); tpCiz(); return true; }
      var r = Math.hypot(p[0] - SB.p[0][0], p[1] - SB.p[0][1]); if (r < 1e-3) { toast('Yarıçap sıfır olamaz'); return true; }
      var nc = sbYeni(pl, { t: 'daire', x: SB.p[0][0], y: SB.p[0][1], r: r }); SB.p = []; if (nc) cadBilgi('Daire eklendi: r = ' + cadFmt(r) + ' m'); cadDeg(); return true;
    }
    if (a === 'cad_sb_yay') {
      SB.p.push(p); if (SB.p.length < 3) { cadBilgi('YAY: ' + (SB.p.length === 1 ? 'yay üzerinde bir noktaya' : 'bitiş noktasına') + ' tıklayın'); tpCiz(); return true; }
      var y = S.yay3(SB.p[0], SB.p[1], SB.p[2]); SB.p = []; if (!y) { toast('Üç nokta doğrusal: yay oluşturulamaz'); tpCiz(); return true; }
      y.t = 'yay'; if (sbYeni(pl, y)) cadBilgi('Yay eklendi'); cadDeg(); return true;
    }
    if (a === 'cad_sb_yazi') {
      if (!String(SB.yazi.s || '').length) { toast('Önce panelden yazıyı girin'); var gi = main.querySelector('[data-sb="yazi.s"]'); if (gi) gi.focus(); return true; }
      if (sbYeni(pl, { t: 'yazi', x: p[0], y: p[1], h: SB.yazi.h > 0 ? SB.yazi.h : 0.2, s: SB.yazi.s, rot: SB.yazi.rot || 0 })) cadBilgi('Yazı eklendi'); cadDeg(); return true;
    }
    if (a === 'cad_sb_olcu') {
      SB.p.push(p);
      if (SB.p.length === 1) { cadBilgi('ÖLÇÜ: ikinci noktaya tıklayın'); tpCiz(); return true; }
      if (SB.p.length === 2) { if (ayni(SB.p[0], SB.p[1])) { SB.p.pop(); return true; } cadBilgi('ÖLÇÜ: ölçü çizgisinin geçeceği yere tıklayın'); tpCiz(); return true; }
      var o = sbOlcuOfs(SB.p[0], SB.p[1], SB.p[2]); var no = sbYeni(pl, { t: 'olcu', p1: SB.p[0], p2: SB.p[1], ofs: Math.abs(o) < 1e-3 ? 0.3 : o, h: SB.olcu.h > 0 ? SB.olcu.h : 0.12 }); SB.p = [];
      if (no) cadBilgi('Ölçü eklendi: ' + S.metinOlcu(Math.hypot(no.p2[0] - no.p1[0], no.p2[1] - no.p1[1])) + ' m'); cadDeg(); return true;
    }
    if (a === 'cad_sb_tarama') return sbTaramaTik(pl, w, p, cift);
    if (a === 'cad_sb_tasi' || a === 'cad_sb_kopya') {
      if (!sbSecVar(pl)) return true;
      if (!SB.islem) { SB.islem = { a: p }; cadBilgi((a === 'cad_sb_tasi' ? 'TAŞI' : 'KOPYALA') + ': hedef noktaya tıklayın'); tpCiz(); return true; }
      var dx = p[0] - SB.islem.a[0], dy = p[1] - SB.islem.a[1]; geriAdim(); var rt = S.tasi(pl, SB.sec.slice(), dx, dy, a === 'cad_sb_kopya');
      if (!cadSonuc(rt)) return true; if (a === 'cad_sb_tasi') SB.islem = null; cadBilgi(rt.say + ' nesne ' + (a === 'cad_sb_tasi' ? 'taşındı' : 'kopyalandı')); cadDeg(); return true;
    }
    if (a === 'cad_sb_dondur') {
      if (!sbSecVar(pl)) return true;
      if (!SB.islem) { SB.islem = { a: p }; cadBilgi('DÖNDÜR: yön noktasına tıklayın (ya da açıyı yazıp Enter)'); tpCiz(); return true; }
      var ac = cadM().aciDeg(SB.islem.a, p); return sbDondurUygula(pl, ac);
    }
    if (a === 'cad_sb_yansit') {
      if (!sbSecVar(pl)) return true;
      if (!SB.p.length) { SB.p = [p]; cadBilgi('YANSIT: eksenin ikinci noktasına tıklayın'); tpCiz(); return true; }
      geriAdim(); var ry = S.yansit(pl, SB.sec.slice(), SB.p[0], p, SB.yansit.koru); SB.p = []; if (!cadSonuc(ry)) return true;
      if (SB.yansit.koru && ry.idler) SB.sec = ry.idler.slice(); cadBilgi('Yansıtıldı'); cadDeg(); return true;
    }
    if (a === 'cad_sb_olcek') {
      if (!sbSecVar(pl)) return true; SB.islem = { a: p }; cadBilgi('ÖLÇEKLE: çarpanı panelden girip "Uygula" ya da yazıp Enter (' + String(SB.olcek.k).replace('.', ',') + ')'); tpSecPanel(); tpCiz(); return true;
    }
    if (a === 'cad_sb_dizi') { cadBilgi('DİZİ: önce Seç ile nesneleri seçin, değerleri panelden girip "Uygula"'); return true; }
    if (a === 'cad_sb_blok') {
      if (!sbSecVar(pl)) return true; if (!String(SB.blok.ad || '').trim()) { toast('Önce panelden blok adını girin'); var gb = main.querySelector('[data-sb="blok.ad"]'); if (gb) gb.focus(); return true; }
      geriAdim(); var rb = S.blokTanimla(pl, SB.blok.ad, SB.sec.slice(), p, true); if (!cadSonuc(rb)) return true;
      SB.sec = rb.n ? [rb.n.id] : []; SB.ekle.ad = rb.ad; SB.blok.ad = ''; cadBilgi('Blok tanımlandı: ' + rb.ad); cadDeg(); return true;
    }
    if (a === 'cad_sb_ekle') {
      if (!SB.ekle.ad || !S.blokVar(pl, SB.ekle.ad)) { toast('Önce panelden bir blok seçin'); return true; }
      if (sbYeni(pl, { t: 'ekle', blok: SB.ekle.ad, x: p[0], y: p[1], rot: SB.ekle.rot || 0, olcek: SB.ekle.olcek || 1 })) cadBilgi('Blok yerleştirildi'); cadDeg(); return true;
    }
    return false;
  }
  function sbOlcuOfs(p1, p2, p3) { var dx = p2[0] - p1[0], dy = p2[1] - p1[1], L = Math.hypot(dx, dy) || 1; return ((p3[0] - p1[0]) * (-dy) + (p3[1] - p1[1]) * dx) / L; }
  function sbPlBitir(pl, kapali) {
    if (SB.p.length < 2) { cadBilgi('Çoklu çizgi için en az iki nokta gerekir'); return; }
    var n = sbYeni(pl, { t: 'pl', p: SB.p.slice(), kapali: !!kapali && SB.p.length >= 3 }); SB.p = []; if (n) cadBilgi('Çoklu çizgi eklendi: ' + n.p.length + ' nokta'); cadDeg();
  }
  function sbDondurUygula(pl, ac) {
    var S = sbM(); if (!SB.islem || !SB.islem.a) { toast('Önce dönme merkezine tıklayın'); return true; }
    geriAdim(); var r = S.dondur(pl, SB.sec.slice(), SB.islem.a, ac, false); SB.islem = null; if (!cadSonuc(r)) return true; cadBilgi(r.say + ' nesne ' + cadFmt(ac, 1) + '° döndürüldü'); cadDeg(); return true;
  }
  // kapalı serbest nesnenin sınır çokgeni (tarama için)
  function sbKapaliSinir(pl, w) {
    var S = sbM(), en = null;
    pl.cad.serbest.n.forEach(function (n) {
      var P = null; if (n.t === 'pl' && n.kapali && n.p.length >= 3) P = n.p; else if (n.t === 'tarama') P = n.p; else if (n.t === 'daire') { P = []; for (var i = 0; i < 48; i++) P.push([n.x + n.r * Math.cos(i * Math.PI / 24), n.y + n.r * Math.sin(i * Math.PI / 24)]); }
      if (!P || !S.icinde(w, P)) return; var b = S.sinir(pl, n), alan = (b[2] - b[0]) * (b[3] - b[1]); if (!en || alan < en.alan) en = { P: P, alan: alan };
    });
    return en && en.P;
  }
  function sbTaramaTik(pl, w, p, cift) {
    var S = sbM(), T = SB.tarama;
    if (!SB.p.length) { var P = sbKapaliSinir(pl, w); if (P) { var n = sbYeni(pl, { t: 'tarama', p: P.map(function (q) { return [q[0], q[1]]; }), aci: T.aci, aralik: T.aralik, capraz: T.capraz, sinir: false }); if (n) cadBilgi('Tarama eklendi (sınırı kendi nesnesi)'); cadDeg(); return true; } }
    SB.p.push(p); cadBilgi('TARAMA: sınır köşesi ' + SB.p.length + ' · Enter: kapat ve tara'); if (cift && SB.p.length >= 4) { SB.p.pop(); sbTaramaBitir(pl); return true; } tpCiz(); return true;
  }
  function sbTaramaBitir(pl) {
    var T = SB.tarama; if (SB.p.length < 3) { cadBilgi('Tarama sınırı için en az üç köşe gerekir'); return; }
    var n = sbYeni(pl, { t: 'tarama', p: SB.p.slice(), aci: T.aci, aralik: T.aralik, capraz: T.capraz, sinir: T.sinir }); SB.p = []; if (n) cadBilgi('Tarama eklendi'); cadDeg();
  }

  // ---------------------------------------------------------------- seçim
  function sbSecTik(pl, w, e, p) {
    var S = sbM(), tol = 14 * (window.devicePixelRatio || 1) / (TPV.s || 1);
    if (SB.pen) {   // ikinci köşe: pencere seçimi
      var a = SB.pen.a; SB.pen = null; var kes = p[0] < a[0], id = S.pencereSec(pl, a, p, kes);
      if (e && e.shiftKey) id.forEach(function (x) { if (SB.sec.indexOf(x) < 0) SB.sec.push(x); }); else SB.sec = id;
      CAD.sec = []; TPV.sec = null; cadBilgi(SB.sec.length + ' nesne seçildi'); tpSecPanel(); tpCiz(); return true;
    }
    var h = S.enYakin(pl, w, tol);
    if (h) { sbSecId(h.n.id, e && e.shiftKey); CAD.sec = []; CAD.panoSec = null; TPV.sec = null; cadBilgi(SB.sec.length + ' nesne seçili'); tpSecPanel(); tpCiz(); return true; }
    SB.pen = { a: p }; cadBilgi('SEÇ: pencerenin ikinci köşesine tıklayın (soldan sağa: içindekiler, sağdan sola: değenler)'); tpCiz(); return true;
  }
  function sbSecId(id, ekle) { var i = SB.sec.indexOf(id); if (ekle) { if (i >= 0) SB.sec.splice(i, 1); else SB.sec.push(id); } else SB.sec = [id]; }
  function sbSecSec(pl, w, e) {   // Seç / taşı aracında: boş yere değil, serbest nesneye tıklanınca onu seçer
    var S = sbM(); if (!S || !S.varMi(pl)) { if (SB.sec.length) { SB.sec = []; tpSecPanel(); } return false; }
    var h = S.enYakin(pl, w, 14 * (window.devicePixelRatio || 1) / (TPV.s || 1));
    if (h) { sbSecId(h.n.id, e && e.shiftKey); CAD.sec = []; CAD.panoSec = null; TPV.sec = null; TPV.secler = []; tpSecPanel(); tpCiz(); return true; }
    if (SB.sec.length) { SB.sec = []; tpSecPanel(); tpCiz(); } return false;
  }

  // ---------------------------------------------------------------- klavye ve sayısal giriş
  function sbTus(e, pl) {
    var a = TPV.arac, arac = sbAraci(a); sbKontrol(); if (!arac && !SB.sec.length) return false;
    if (e.key === 'Enter' && arac) {
      if (a === 'cad_sb_pl') { sbPlBitir(pl, false); return true; } if (a === 'cad_sb_tarama' && SB.p.length) { sbTaramaBitir(pl); return true; }
      if (a === 'cad_sb_cizgi' || a === 'cad_sb_yay' || a === 'cad_sb_olcu' || a === 'cad_sb_dik' || a === 'cad_sb_daire') { SB.p = []; cadBilgi(''); tpCiz(); return true; }
      if (a === 'cad_sb_olcek' && SB.islem) { sbKomut('olcekUygula'); return true; }
    }
    if (e.key === 'Backspace' && arac && SB.p.length) { e.preventDefault(); SB.p.pop(); cadBilgi('Son nokta geri alındı'); tpCiz(); return true; }
    if (e.key === 'Delete' && SB.sec.length && !CAD.sec.length) { sbKomut('sil'); return true; }
    return false;
  }
  function sbGirdi(m) {   // durum çubuğundaki sayısal giriş (cadGirdi başında çağrılır); işlediyse true
    var pl = tpPlan(), S = sbM(); if (!pl || !S || !sbAraci(TPV.arac)) return false; sbKontrol(); var a = TPV.arac;
    if (a === 'cad_sb_daire' && SB.p.length) { var r = sbSayi(m); if (!(r > 0)) { toast('Yarıçap sıfırdan büyük olmalı'); return true; } var n = sbYeni(pl, { t: 'daire', x: SB.p[0][0], y: SB.p[0][1], r: r }); SB.p = []; if (n) cadBilgi('Daire eklendi: r = ' + cadFmt(r) + ' m'); cadDeg(); return true; }
    if (a === 'cad_sb_dondur' && SB.islem) { if (!sbSecVar(pl)) return true; return sbDondurUygula(pl, sbSayi(m)); }
    if (a === 'cad_sb_olcek' && SB.islem) { SB.olcek.k = sbSayi(m); sbKomut('olcekUygula'); return true; }
    if ((a === 'cad_sb_cizgi' || a === 'cad_sb_pl') && SB.p.length) {
      var son = SB.p[SB.p.length - 1], yon = CAD.imlec && CAD.imlec.kis && CAD.imlec.kis.aci != null ? CAD.imlec.kis.aci : 0, c = cadM().girdiCoz(m, son, yon); if (!c) { toast('Girdi anlaşılamadı: 2,5 · 2,5<45 · @1,2'); return true; }
      var q = [+c.p[0].toFixed(3), +c.p[1].toFixed(3)];
      if (a === 'cad_sb_cizgi') { var nl = sbYeni(pl, { t: 'cizgi', p1: son, p2: q }); if (nl) SB.p = [q]; cadDeg(); } else { SB.p.push(q); tpCiz(); } return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- komutlar (panel / menü düğmeleri: data-cadkom="sb:...")
  function sbKomut(k) {
    var pl = tpPlan(), S = sbM(); if (!pl || !S) return;
    if (k === 'sil') { sbSecTemizle(pl); if (!SB.sec.length) return; geriAdim(); var r = S.sil(pl, SB.sec.slice()); SB.sec = []; toast(r.say + ' nesne silindi'); cadDeg(); return; }
    if (k === 'secBirak') { SB.sec = []; SB.p = []; SB.islem = null; tpSecPanel(); tpCiz(); return; }
    if (k === 'tumunu') { SB.sec = pl.cad && pl.cad.serbest ? pl.cad.serbest.n.filter(function (n) { var A = cadAyar(pl); return !(A.katmanKilitli && A.katmanKilitli[n.katman]) && !(A.katmanKapali && A.katmanKapali[n.katman]); }).map(function (n) { return n.id; }) : []; CAD.sec = []; tpSecPanel(); tpCiz(); return; }
    if (k === 'plKapat') { if (SB.p.length >= 3) sbPlBitir(pl, true); else toast('Kapatmak için en az üç nokta gerekir'); return; }
    if (k === 'patlat') { sbSecTemizle(pl); var ids = SB.sec.slice(), say = 0, yeni = []; geriAdim(); ids.forEach(function (id) { var n = S.bul(pl, id); if (n && n.t === 'ekle') { var q = S.blokPatlat(pl, id); if (q.ok) { say++; q.idler.forEach(function (x) { yeni.push(x); }); } } });
      if (!say) { toast('Seçimde blok yok'); return; } SB.sec = yeni; toast(say + ' blok parçalandı'); cadDeg(); return; }
    if (k === 'diziUygula') { if (!sbSecVar(pl)) return; geriAdim(); var rd = S.dizi(pl, SB.sec.slice(), SB.dizi); if (cadSonuc(rd, rd.ok ? rd.say + ' kopya oluşturuldu' : '')) cadDeg(); return; }
    if (k === 'olcekUygula') {
      if (!sbSecVar(pl)) return; if (!SB.islem || !SB.islem.a) { toast('Önce taban noktasına tıklayın'); return; } if (!(SB.olcek.k > 0)) { toast('Çarpan sıfırdan büyük olmalı'); return; }
      geriAdim(); var ro = S.olcekle(pl, SB.sec.slice(), SB.islem.a, SB.olcek.k, false); SB.islem = null; if (cadSonuc(ro, ro.ok ? ro.say + ' nesne ölçeklendi' : '')) cadDeg(); return; }
    if (k.indexOf('blokSil:') === 0) { var ad = k.slice(8), kul = pl.cad.serbest.n.some(function (n) { return n.t === 'ekle' && n.blok === ad; }) || Object.keys(pl.cad.serbest.bloklar).some(function (b) { return b !== ad && pl.cad.serbest.bloklar[b].n.some(function (n) { return n.t === 'ekle' && n.blok === ad; }); });
      if (kul) { toast('Blok çizimde kullanılıyor; önce yerleşimlerini silin ya da patlatın'); return; } geriAdim(); delete pl.cad.serbest.bloklar[ad]; if (SB.ekle.ad === ad) SB.ekle.ad = ''; cadDeg(); return; }
    if (k === 'taramaBitir') { sbTaramaBitir(pl); return; }
    if (k === 'impIptal') { SB.imp = null; tpSecPanel(); return; }
    if (k === 'impUygula') { sbImpUygula(pl); return; }
  }

  // ---------------------------------------------------------------- DXF geri okuma
  function sbDxfYukle(dosya) {
    var pl = tpPlan(), S = sbM(); if (!pl || !S) return; var r = new FileReader();
    r.onload = function () { dwgCoz(r.result, function (veri) {
      try {
        var ham = window.TuelsanPlan.oku(veri, { ham: true }); if (!ham.ents.length && !Object.keys(ham.bloklar).length) { toast('DXF\'te okunabilir çizim nesnesi bulunamadı'); return; }
        var ank = S.ankrajDonusum(S.ankrajBul(ham.ents), pl.id), tas = S.katmanTaslak(ham, pl, !!ank), secim = {}; tas.forEach(function (t) { secim[t.ad] = t.oneri; });
        var ins = ham.insunits, carp = ins === 4 ? 0.001 : ins === 5 ? 0.01 : ins === 1 ? 0.0254 : ins === 2 ? 0.3048 : 1;
        SB.imp = { ad: dosya.name, ham: ham, taslak: tas, secim: secim, carp: carp, ank: ank, yerineKoy: true };
        TPV.arac = 'cad_sb_sec'; tpArac('cad_sb_sec'); tpSecPanel(); cadBilgi('DXF okundu: katmanları seçip "Aktar" düğmesine basın');
      } catch (x) { console.error(x); toast(window.TuelsanPlan.hataMetni(x)); }
    }); };
    r.readAsArrayBuffer(dosya);
  }
  function sbImpUygula(pl) {
    var S = sbM(), I = SB.imp; if (!I) return; if (!Object.keys(I.secim).some(function (k) { return I.secim[k] !== 'atla'; })) { toast('Aktarılacak en az bir katman seçin'); return; }
    geriAdim(); var rap = S.dxfAl(pl, I.ham, { katmanlar: I.secim, donusum: I.ank ? I.ank.f : null, carp: I.carp, yerineKoy: I.yerineKoy });
    SB.imp = null; SB.sec = []; sbKatListeYenile(pl); toast(S.raporMetni(rap)); cadBilgi(S.raporMetni(rap)); cadDeg();
  }
  main.addEventListener('change', function (e) {
    var t = e.target; if (!t) return;
    if (t.id === 'sbDxfDosya') { if (t.files && t.files[0]) sbDxfYukle(t.files[0]); t.value = ''; }
  });

  // ---------------------------------------------------------------- ekran
  function sbCizE(g, E, dpr, renk, kalin, kesik) {
    g.save(); g.strokeStyle = renk; g.fillStyle = renk; g.lineWidth = kalin * dpr; g.lineCap = 'round'; g.lineJoin = 'round'; if (kesik) g.setLineDash([6 * dpr, 4 * dpr]);
    E.forEach(function (e) {
      if (e.t === 'L') { var a = tpEk(e.x1, e.y1), b = tpEk(e.x2, e.y2); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
      else if (e.t === 'C') { var c = tpEk(e.x, e.y); g.beginPath(); g.arc(c[0], c[1], Math.abs(e.r * TPV.s), 0, 6.2832); g.stroke(); }
      else if (e.t === 'T') { var w = String(e.s).length * e.h * 0.6 * TPV.s, h = e.h * TPV.s, o = tpEk(e.x, e.y), r = (e.rot || 0) * Math.PI / 180; g.save(); g.translate(o[0], o[1]); g.rotate(-r); g.strokeRect(0, -h, w, h * 1.2); g.restore(); }
    });
    g.restore();
  }
  function sbCiz(g, pl, dpr) {
    var S = sbM(); if (!S || !pl) return; sbKontrol(); var im = CAD.imlec, sz = Math.max(0.12, 16 * dpr / (TPV.s || 1)), a = TPV.arac, arac = sbAraci(a);
    // seçili nesneler
    sbSecTemizle(pl); SB.sec.forEach(function (id) { var n = S.bul(pl, id); if (n) sbCizE(g, S.elemanlar(pl, n, sz), dpr, 'rgba(47,111,237,.45)', 8, false); });
    if (!arac) return;
    var onizle = function (n) { if (S.dogrula(Object.assign({ katman: SB.katman, ci: 7 }, n))) return; var o = Object.assign({ id: 'on', katman: SB.katman, ci: SB.ci }, n); try { sbCizE(g, S.elemanlar(pl, o, sz), dpr, '#e8590c', 2.2, true); } catch (x) { /* önizleme çizilemedi */ } };
    var P = SB.p, q = im && im.p;
    if (a === 'cad_sb_cizgi' && P.length && q) onizle({ t: 'cizgi', p1: P[0], p2: q });
    if (a === 'cad_sb_pl' && P.length) { var pts = P.slice(); if (q) pts.push(q); if (pts.length >= 2) onizle({ t: 'pl', p: pts }); }
    if (a === 'cad_sb_dik' && P.length && q) onizle({ t: 'pl', p: [[P[0][0], P[0][1]], [q[0], P[0][1]], [q[0], q[1]], [P[0][0], q[1]]], kapali: true });
    if (a === 'cad_sb_daire' && P.length && q) { var r = Math.hypot(q[0] - P[0][0], q[1] - P[0][1]); if (r > 1e-3) onizle({ t: 'daire', x: P[0][0], y: P[0][1], r: r }); }
    if (a === 'cad_sb_yay' && P.length) { if (P.length === 2 && q) { var y = S.yay3(P[0], P[1], q); if (y) { y.t = 'yay'; onizle(y); } } else if (P.length === 1 && q) onizle({ t: 'cizgi', p1: P[0], p2: q }); else if (P.length === 2) onizle({ t: 'cizgi', p1: P[0], p2: P[1] }); }
    if (a === 'cad_sb_olcu' && P.length && q) { if (P.length === 1) onizle({ t: 'cizgi', p1: P[0], p2: q }); else if (P.length === 2) onizle({ t: 'olcu', p1: P[0], p2: P[1], ofs: Math.abs(sbOlcuOfs(P[0], P[1], q)) < 1e-3 ? 0.3 : sbOlcuOfs(P[0], P[1], q), h: SB.olcu.h }); }
    if (a === 'cad_sb_tarama') { if (P.length && q) { var tp = P.slice(); tp.push(q); onizle({ t: 'pl', p: tp }); } else if (q && sbKapaliSinir(pl, q)) { var Q = sbKapaliSinir(pl, q); onizle({ t: 'pl', p: Q, kapali: true }); } }
    if (a === 'cad_sb_yazi' && q && SB.yazi.s) onizle({ t: 'yazi', x: q[0], y: q[1], h: SB.yazi.h || 0.2, s: SB.yazi.s, rot: SB.yazi.rot || 0 });
    if (a === 'cad_sb_ekle' && q && SB.ekle.ad && S.blokVar(pl, SB.ekle.ad)) onizle({ t: 'ekle', blok: SB.ekle.ad, x: q[0], y: q[1], rot: SB.ekle.rot || 0, olcek: SB.ekle.olcek || 1 });
    var sec = SB.sec.map(function (id) { return S.bul(pl, id); }).filter(Boolean);
    if ((a === 'cad_sb_tasi' || a === 'cad_sb_kopya') && SB.islem && q) { var dx = q[0] - SB.islem.a[0], dy = q[1] - SB.islem.a[1]; sec.forEach(function (n) { sbCizE(g, S.elemanlar(pl, S.don(n, { tip: 'tasi', dx: dx, dy: dy }), sz), dpr, '#e8590c', 2, true); }); }
    if (a === 'cad_sb_dondur' && SB.islem && q) { var ac = cadM().aciDeg(SB.islem.a, q); sec.forEach(function (n) { sbCizE(g, S.elemanlar(pl, S.don(n, { tip: 'dondur', c: SB.islem.a, a: ac }), sz), dpr, '#e8590c', 2, true); }); }
    if (a === 'cad_sb_yansit' && P.length && q && Math.hypot(q[0] - P[0][0], q[1] - P[0][1]) > 1e-4) { sec.forEach(function (n) { sbCizE(g, S.elemanlar(pl, S.don(n, { tip: 'yansit', a: P[0], b: q }), sz), dpr, '#e8590c', 2, true); }); }
    if (a === 'cad_sb_olcek' && SB.islem && SB.olcek.k > 0) sec.forEach(function (n) { sbCizE(g, S.elemanlar(pl, S.don(n, { tip: 'olcek', c: SB.islem.a, k: SB.olcek.k }), sz), dpr, '#e8590c', 2, true); });
    if (SB.islem && SB.islem.a) { var c = tpEk(SB.islem.a[0], SB.islem.a[1]); g.save(); g.fillStyle = '#e8590c'; g.fillRect(c[0] - 4 * dpr, c[1] - 4 * dpr, 8 * dpr, 8 * dpr); g.restore(); }
    P.forEach(function (pt) { var c2 = tpEk(pt[0], pt[1]); g.save(); g.fillStyle = '#e8590c'; g.fillRect(c2[0] - 3 * dpr, c2[1] - 3 * dpr, 6 * dpr, 6 * dpr); g.restore(); });
    if (SB.pen && q) { var a1 = tpEk(SB.pen.a[0], SB.pen.a[1]), b1 = tpEk(q[0], q[1]), kes = q[0] < SB.pen.a[0]; g.save(); g.strokeStyle = kes ? '#2a9d3a' : '#2f6fed'; g.fillStyle = kes ? 'rgba(42,157,58,.10)' : 'rgba(47,111,237,.10)'; g.lineWidth = 1.2 * dpr; g.setLineDash(kes ? [5 * dpr, 3 * dpr] : []); g.fillRect(Math.min(a1[0], b1[0]), Math.min(a1[1], b1[1]), Math.abs(b1[0] - a1[0]), Math.abs(b1[1] - a1[1])); g.strokeRect(Math.min(a1[0], b1[0]), Math.min(a1[1], b1[1]), Math.abs(b1[0] - a1[0]), Math.abs(b1[1] - a1[1])); g.restore(); }
  }

  // ---------------------------------------------------------------- paneller
  function sbPanel(pl) {
    var S = sbM(); if (!S) return ''; sbKontrol(); sbSecTemizle(pl); var a = TPV.arac, arac = sbAraci(a), sec = sbSecNesneler(pl);
    if (SB.imp) return sbImpPanel(pl);
    if (!arac && !sec.length) return '';
    var kat = sbKatmanlar(pl), tum = kat.indexOf(SB.katman) < 0 ? kat.concat([SB.katman]) : kat, A = cadAyar(pl);
    var g = function (k, ad, v, w, ip) { return '<label class="agb-opak">' + ad + ' <input data-sb="' + k + '" class="num" style="width:' + (w || 5) + 'em" value="' + esc(v == null ? '' : String(v).replace('.', ',')) + '"' + (ip ? ' title="' + esc(ip) + '"' : '') + '></label>'; };
    var cb = function (k, ad, v, ip) { return '<label class="agb-opak" title="' + esc(ip || '') + '"><input type="checkbox" data-sb="' + k + '"' + (v ? ' checked' : '') + '> ' + ad + '</label>'; };
    var renkSec = function (k, v) { return '<select data-sb="' + k + '" title="Renk (ACI)">' + [[1, 'Kırmızı'], [2, 'Sarı'], [3, 'Yeşil'], [4, 'Camgöbeği'], [5, 'Mavi'], [6, 'Eflatun'], [7, 'Siyah / beyaz'], [8, 'Koyu gri'], [9, 'Açık gri']].map(function (r) { return '<option value="' + r[0] + '"' + (+v === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select>'; };
    var h = cadEkCerceve() + '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>Serbest çizim</b><span class="note" style="margin:0">Hesaba girmez; ekranda, PDF\'te ve DXF\'te görünür</span></div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><label class="agb-opak">Katman <input data-sb="katman" list="sbKatListe" style="width:9em" value="' + esc(SB.katman) + '" title="Yeni nesnelerin katmanı; yeni ad yazarak katman oluşturabilirsiniz"></label><datalist id="sbKatListe">' + tum.map(function (k) { return '<option value="' + esc(k) + '">'; }).join('') + '</datalist>' +
      '<label class="agb-opak">Renk ' + renkSec('ci', SB.ci) + '</label>' + cb('d', 'Kesikli', SB.d, 'Yeni çizgiler kesikli çizilir') + '</div>';
    if (a === 'cad_sb_yazi') h += '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><label class="agb-opak">Yazı <input data-sb="yazi.s" style="width:14em" value="' + esc(SB.yazi.s) + '" placeholder="örn. SALON"></label>' + g('yazi.h', 'Yükseklik (m)', SB.yazi.h, 4, '1/50 çıktıda 0,2 m = 4 mm') + g('yazi.rot', 'Açı (°)', SB.yazi.rot, 4) + '</div>';
    if (a === 'cad_sb_olcu') h += '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">' + g('olcu.h', 'Yazı yüksekliği (m)', SB.olcu.h, 4) + '<span class="note" style="margin:0">Ölçü metni uzunluğu otomatik yazar; eklenen ölçü seçilince metin elle değiştirilebilir</span></div>';
    if (a === 'cad_sb_tarama') h += '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">' + g('tarama.aci', 'Açı (°)', SB.tarama.aci, 4) + g('tarama.aralik', 'Aralık (m)', SB.tarama.aralik, 4, '1/50 çıktıda 0,1 m = 2 mm') + cb('tarama.capraz', 'Çapraz', SB.tarama.capraz) + cb('tarama.sinir', 'Sınır çiz', SB.tarama.sinir, 'Köşe tıklayarak çizilen taramada sınır çizgisi de çizilir') +
      (SB.p.length ? '<button class="btn sm pri" data-cadkom="sb:taramaBitir" type="button">Kapat ve tara</button>' : '') + '</div>';
    if (a === 'cad_sb_pl' && SB.p.length >= 3) h += '<div class="row" style="gap:8px;align-items:center"><button class="btn sm" data-cadkom="sb:plKapat" type="button">Kapat</button><span class="note" style="margin:0">Son noktayı ilkiyle birleştirir</span></div>';
    if (a === 'cad_sb_dizi') h += '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">' + g('dizi.sat', 'Satır', SB.dizi.sat, 3) + g('dizi.sut', 'Sütun', SB.dizi.sut, 3) + g('dizi.dx', 'X aralığı (m)', SB.dizi.dx, 4) + g('dizi.dy', 'Y aralığı (m)', SB.dizi.dy, 4) + '<button class="btn sm pri" data-cadkom="sb:diziUygula" type="button"' + (sec.length ? '' : ' disabled') + '>Uygula</button></div>';
    if (a === 'cad_sb_olcek') h += '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">' + g('olcek.k', 'Çarpan', SB.olcek.k, 4) + '<button class="btn sm pri" data-cadkom="sb:olcekUygula" type="button"' + (sec.length && SB.islem ? '' : ' disabled') + '>Uygula</button><span class="note" style="margin:0">' + (SB.islem ? 'Taban noktası seçildi' : 'Önce taban noktasına tıklayın') + '</span></div>';
    if (a === 'cad_sb_yansit') h += '<div class="row" style="gap:8px;align-items:center">' + cb('yansit.koru', 'Asıl nesneleri koru (kopya yansıt)', SB.yansit.koru) + '</div>';
    if (a === 'cad_sb_blok') h += '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><label class="agb-opak">Blok adı <input data-sb="blok.ad" style="width:10em" value="' + esc(SB.blok.ad) + '" placeholder="örn. KOLON"></label><span class="note" style="margin:0">Adı yazın, seçili nesneler için taban noktasına tıklayın</span></div>';
    if (a === 'cad_sb_ekle' || a === 'cad_sb_blok' || Object.keys(pl.cad.serbest ? pl.cad.serbest.bloklar : {}).length && a === 'cad_sb_ekle') {
      var BL = Object.keys((pl.cad.serbest && pl.cad.serbest.bloklar) || {}).sort();
      if (a === 'cad_sb_ekle') h += '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><label class="agb-opak">Blok <select data-sb="ekle.ad"><option value="">— seçin —</option>' + BL.map(function (b) { return '<option value="' + esc(b) + '"' + (SB.ekle.ad === b ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('') + '</select></label>' + g('ekle.rot', 'Açı (°)', SB.ekle.rot, 4) + g('ekle.olcek', 'Ölçek', SB.ekle.olcek, 4) +
        (SB.ekle.ad ? '<button class="btn sm dan" data-cadkom="sb:blokSil:' + esc(SB.ekle.ad) + '" type="button" title="Tanımı sil (çizimde kullanılmıyorsa)">Tanımı sil</button>' : '') + (BL.length ? '' : '<span class="note" style="margin:0">Henüz blok yok: nesneleri seçip "Blok yap"</span>') + '</div>';
    }
    if (sec.length) {
      var ozet = {}; sec.forEach(function (n) { ozet[S.TUR_AD[n.t]] = (ozet[S.TUR_AD[n.t]] || 0) + 1; });
      h += '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>' + sec.length + ' nesne seçili</b><span class="note" style="margin:0">' + Object.keys(ozet).map(function (k) { return ozet[k] + ' ' + esc(k.toLowerCase()); }).join(', ') + '</span>' +
        '<label class="agb-opak">Katman <input data-sb="sel.katman" list="sbKatListe" style="width:8em" value="' + esc(sec.every(function (n) { return n.katman === sec[0].katman; }) ? sec[0].katman : '') + '" placeholder="karışık"></label><label class="agb-opak">Renk ' + renkSec('sel.ci', sec.every(function (n) { return n.ci === sec[0].ci; }) ? sec[0].ci : 7) + '</label>' +
        '<button class="btn sm dan" data-cadkom="sb:sil" type="button" title="Delete">Sil</button><button class="btn sm" data-cadkom="sb:secBirak" type="button">Seçimi bırak</button>' + (sec.some(function (n) { return n.t === 'ekle'; }) ? '<button class="btn sm" data-cadkom="sb:patlat" type="button">Blok parçala</button>' : '') + '</div>';
      if (sec.length === 1) {
        var n = sec[0], ek = '';
        if (n.t === 'yazi') ek = '<label class="agb-opak">Yazı <input data-sb="sel.s" style="width:14em" value="' + esc(n.s) + '"></label>' + g('sel.h', 'Yükseklik (m)', n.h, 4) + g('sel.rot', 'Açı (°)', n.rot, 4);
        else if (n.t === 'olcu') ek = '<label class="agb-opak">Metin <input data-sb="sel.metin" style="width:8em" value="' + esc(n.metin != null ? n.metin : '') + '" placeholder="' + esc(S.metinOlcu(Math.hypot(n.p2[0] - n.p1[0], n.p2[1] - n.p1[1]))) + '" title="Boş bırakılırsa uzunluk otomatik yazılır"></label>' + g('sel.ofs', 'Çizgi uzaklığı (m)', n.ofs, 4);
        else if (n.t === 'daire' || n.t === 'yay') ek = g('sel.r', 'Yarıçap (m)', n.r, 5);
        else if (n.t === 'tarama') ek = g('sel.aci', 'Açı (°)', n.aci, 4) + g('sel.aralik', 'Aralık (m)', n.aralik, 4) + cb('sel.capraz', 'Çapraz', n.capraz) + cb('sel.sinir', 'Sınır', n.sinir !== false);
        else if (n.t === 'cizgi') ek = '<span class="note" style="margin:0">Uzunluk: ' + cadFmt(Math.hypot(n.p2[0] - n.p1[0], n.p2[1] - n.p1[1])) + ' m</span>';
        else if (n.t === 'pl') { var u = 0; for (var i = 1; i < n.p.length; i++) u += Math.hypot(n.p[i][0] - n.p[i - 1][0], n.p[i][1] - n.p[i - 1][1]); if (n.kapali) u += Math.hypot(n.p[0][0] - n.p[n.p.length - 1][0], n.p[0][1] - n.p[n.p.length - 1][1]); ek = '<span class="note" style="margin:0">' + (n.kapali ? 'Çevre' : 'Uzunluk') + ': ' + cadFmt(u) + ' m</span>'; }
        if (ek) h += '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>' + esc(S.TUR_AD[n.t]) + '</b>' + ek + '<label class="agb-opak" title="Kesikli çizgi"><input type="checkbox" data-sb="sel.d"' + (n.d ? ' checked' : '') + '> Kesikli</label></div>';
      }
    }
    return h + '</div>';
  }
  function sbImpPanel(pl) {
    var I = SB.imp, S = sbM(), kat = I.taslak;
    var sec = function (ad, v) { return '<select data-sbimp="k:' + esc(ad) + '"><option value="serbest"' + (v === 'serbest' ? ' selected' : '') + '>Serbest çizim</option><option value="hat"' + (v === 'hat' ? ' selected' : '') + '>Elektrik hattı</option><option value="atla"' + (v === 'atla' ? ' selected' : '') + '>Alma</option></select>'; };
    var h = cadEkCerceve() + '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>DXF\'ten al: ' + esc(I.ad) + '</b>' +
      (I.ank ? '<span class="note" style="margin:0;color:#2a9d3a">Ankraj bulundu: koordinatlar plana kendiliğinden oturtuldu (ölçek ' + cadFmt(I.ank.olcek, 3) + ' birim / m)</span>' : '<span class="note" style="margin:0;color:#e8590c">Ankraj yok: dosya bu uygulamadan çıkmamış ya da ankrajsız. Koordinatlar plan başlangıcına göre yorumlanır; yerleşim yanlışsa geri alın (Ctrl+Z)</span>') + '</div>' +
      (I.ank ? '' : '<div class="row" style="gap:8px;align-items:center"><label class="agb-opak">Çizim birimi <select data-sbimp="carp">' + [[1, 'metre'], [0.01, 'santimetre'], [0.001, 'milimetre'], [0.0254, 'inç'], [0.3048, 'fit']].map(function (b) { return '<option value="' + b[0] + '"' + (I.carp === b[0] ? ' selected' : '') + '>' + b[1] + '</option>'; }).join('') + '</select></label></div>') +
      '<div style="display:grid;grid-template-columns:minmax(120px,1fr) auto auto;gap:4px 10px;align-items:center;max-height:220px;overflow:auto">' + kat.map(function (k) { return '<span>' + esc(k.ad) + '</span><span class="note" style="margin:0">' + k.say + ' nesne</span>' + sec(k.ad, I.secim[k.ad]); }).join('') + '</div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><label class="agb-opak" title="Seçilen serbest katmanlardaki mevcut nesneler silinir, DXF\'tekilerle değiştirilir (AutoCAD\'de düzenleyip geri alma)"><input type="checkbox" data-sbimp="yerine"' + (I.yerineKoy ? ' checked' : '') + '> Serbest katmanlardaki mevcut nesnelerin yerine koy</label>' +
      '<button class="btn sm pri" data-cadkom="sb:impUygula" type="button">Aktar</button><button class="btn sm" data-cadkom="sb:impIptal" type="button">Vazgeç</button></div>' +
      '<span class="note" style="margin:0">"Elektrik hattı": çizgiler bitişik parçalar birleşerek linyesiz, bağlantısız hat olur (linyeyi ve bağlantıyı siz atarsınız); aynı geometride mevcut hat varsa atlanır. Ölçü, tarama ve blok varlıkları patlatılmış (çizgi, yazı) gelir; HATCH, SPLINE ve SOLID alınmaz ve raporlanır.</span></div>';
    return h;
  }
  function sbBagla(el, pl) {
    var S = sbM(); if (!S) return;
    el.querySelectorAll('[data-sb]').forEach(function (i) { i.addEventListener('change', function () {
      var k = i.dataset.sb, v = i.type === 'checkbox' ? i.checked : i.value, sayi = sbSayi(v);
      if (k === 'katman') SB.katman = S.katmanAdi(v); else if (k === 'ci') SB.ci = +v; else if (k === 'd') SB.d = !!v;
      else if (k === 'yazi.s') SB.yazi.s = String(v); else if (k === 'yazi.h') SB.yazi.h = sayi > 0 ? sayi : 0.2; else if (k === 'yazi.rot') SB.yazi.rot = sayi;
      else if (k === 'olcu.h') SB.olcu.h = sayi > 0 ? sayi : 0.12;
      else if (k === 'tarama.aci') SB.tarama.aci = sayi; else if (k === 'tarama.aralik') SB.tarama.aralik = sayi > 0 ? sayi : 0.1; else if (k === 'tarama.capraz') SB.tarama.capraz = !!v; else if (k === 'tarama.sinir') SB.tarama.sinir = !!v;
      else if (k === 'dizi.sat') SB.dizi.sat = Math.max(1, Math.round(sayi)); else if (k === 'dizi.sut') SB.dizi.sut = Math.max(1, Math.round(sayi)); else if (k === 'dizi.dx') SB.dizi.dx = sayi; else if (k === 'dizi.dy') SB.dizi.dy = sayi;
      else if (k === 'blok.ad') SB.blok.ad = String(v); else if (k === 'ekle.ad') SB.ekle.ad = String(v); else if (k === 'ekle.rot') SB.ekle.rot = sayi; else if (k === 'ekle.olcek') SB.ekle.olcek = sayi > 0 ? sayi : 1;
      else if (k === 'yansit.koru') SB.yansit.koru = !!v; else if (k === 'olcek.k') SB.olcek.k = sayi;
      else if (k.indexOf('sel.') === 0) {   // seçili nesnelerin özellikleri
        sbSecTemizle(pl); if (!SB.sec.length) return; var o = {}, a = k.slice(4);
        if (a === 'katman') { if (!String(v).trim()) return; o.katman = v; } else if (a === 'ci') o.ci = +v; else if (a === 'd') o.d = !!v; else if (a === 's') { if (!String(v).length) { toast('Yazı boş olamaz'); tpSecPanel(); return; } o.s = String(v); }
        else if (a === 'metin') o.metin = String(v); else if (a === 'capraz') o.capraz = !!v; else if (a === 'sinir') o.sinir = !!v; else { if (a === 'ofs' || a === 'aci' || a === 'rot') o[a] = sayi; else o[a] = sayi; if ((a === 'h' || a === 'r' || a === 'aralik') && !(sayi > 0)) { toast('Değer sıfırdan büyük olmalı'); tpSecPanel(); return; } }
        geriAdim(); var r = S.ozellik(pl, SB.sec.slice(), o); if (!cadSonuc(r)) return; cadDeg(); return;
      }
      setTimeout(function () { tpSecPanel(); tpCiz(); }, 0); }); });   // odaktaki alan silinirken blur olayı panel kurulumuyla çakışmasın
    el.querySelectorAll('[data-sbimp]').forEach(function (i) { i.addEventListener('change', function () {
      var I = SB.imp; if (!I) return; var k = i.dataset.sbimp;
      if (k.indexOf('k:') === 0) I.secim[k.slice(2)] = i.value; else if (k === 'carp') I.carp = parseFloat(i.value) || 1; else if (k === 'yerine') I.yerineKoy = !!i.checked; }); });
  }

  // ---------------------------------------------------------------- araç çubuğu menüsü
  function sbMenuHtml(pl, ar) {
    var a = function (k) { return ar(k, CAD_AD[k], CAD_IP[k]); };
    return '<details class="acilir"><summary class="btn sm" title="AutoCAD benzeri serbest çizim: çizgi, daire, yay, yazı, ölçü, tarama, blok. Hesaba girmez; yalnız çizilir">Serbest çizim ▾</summary><div class="acilir-ic" style="display:grid;gap:4px;min-width:230px">' +
      '<b style="font-size:12px">Çiz</b><div style="display:flex;flex-wrap:wrap;gap:4px">' + ['cad_sb_cizgi', 'cad_sb_pl', 'cad_sb_dik', 'cad_sb_daire', 'cad_sb_yay', 'cad_sb_yazi', 'cad_sb_olcu', 'cad_sb_tarama'].map(a).join('') + '</div>' +
      '<b style="font-size:12px;margin-top:4px">Düzenle</b><div style="display:flex;flex-wrap:wrap;gap:4px">' + ['cad_sb_sec', 'cad_sb_tasi', 'cad_sb_kopya', 'cad_sb_dondur', 'cad_sb_yansit', 'cad_sb_olcek', 'cad_sb_dizi'].map(a).join('') +
      '<button type="button" class="btn sm" data-cadkom="sb:tumunu" title="Serbest çizimin tüm nesnelerini seç">Tümünü seç</button><button type="button" class="btn sm dan" data-cadkom="sb:sil" title="Seçili serbest nesneleri sil (Delete)">Sil</button></div>' +
      '<b style="font-size:12px;margin-top:4px">Blok</b><div style="display:flex;flex-wrap:wrap;gap:4px">' + ['cad_sb_blok', 'cad_sb_ekle'].map(a).join('') + '<button type="button" class="btn sm" data-cadkom="sb:patlat" title="Seçili blok yerleşimlerini parçala">Blok parçala</button></div>' +
      '<b style="font-size:12px;margin-top:4px">AutoCAD ile gidiş-dönüş</b>' +
      '<label class="btn sm ikincil" style="cursor:pointer" title="AutoCAD\'de düzenlediğiniz DXF\'i geri okur: katmanları siz seçersiniz; serbest çizim, ölçü, blok ve yazılar gelir">DXF\'ten al…<input type="file" id="sbDxfDosya" accept=".dxf,.DXF" style="display:none"></label>' +
      '<span class="note" style="margin:0;max-width:260px">DXF dışa aktarımına iki görünmez ankraj yazısı eklenir; geri okurken konum ve ölçek kendiliğinden oturur.</span></div></details>';
  }
