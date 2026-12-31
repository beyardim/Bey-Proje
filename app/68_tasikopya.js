  // ------------------------------------------------------------ Taşı ve Kopyala (gece 2026-12-30): sembolde ve hatta aynı komut. Seçim → taban noktası → hedef. Kopyala açık kalır. Hesap tasikopya.js'te.
  var TK_ARAC = { cad_move: 1, cad_copy: 1 };
  function tkM() { return window.TuelsanTasi; }
  function tkOnce(pl) { V.kimlikVer(S.P); return { semboller: JSON.parse(JSON.stringify(pl.semboller)), cad: pl.cad ? JSON.parse(JSON.stringify(pl.cad)) : null }; }
  function tkOfs(pl, alt) { return { yasla: !alt && tpYaslaAcik(pl), ofs: (parseFloat(String(pl.ofs || '').replace(',', '.')) || 0) / 100 }; }
  // araç açılırken eldeki seçim korunur (tek sembol, çoklu seçim, otomatik linyenin tıklanan hattı, pencereyle seçilen hatlar)
  function tkSecim() { return { sem: (TPV.secler || []).length ? TPV.secler.slice() : typeof TPV.sec === 'number' ? [TPV.sec] : [], oto: CAD.otoSec, pn: TPV.pncrOto || null }; }
  function tkBasla(z) { TPV.secler = z.sem; CAD.otoSec = z.oto; TPV.pncrOto = z.pn; tpSecAracYenile(); }
  function tkVar() { return !!((TPV.secler || []).length || CAD.sec.length || CAD.otoSec || TPV.pncrOto); }
  function tkAd() { return TPV.arac === 'cad_move' ? 'Taşı' : 'Kopyala'; }
  // otomatik linyenin hattı seçiliyse çizgileri (plan değişmeden)
  function tkOtoYol(pl) { var Y = (TPV.pncrOto || []).map(function (h) { return h.pts; }), o = CAD.otoSec, l = o && o.plan === pl.id && tpLinyeler(pl).filter(function (x) { return x.no === o.no; })[0]; return l ? Y.concat(tutYol(l).map(function (y) { return y.pts; })) : Y; }
  function tkSecYaz() { var n = (TPV.secler || []).length, h = CAD.sec.length + (CAD.otoSec ? 1 : 0) + (TPV.pncrOto || []).length; cadBilgi(tkAd() + ': ' + [n ? n + ' sembol' : '', h ? h + ' hat' : ''].filter(Boolean).join(', ') + ' seçili. Taban noktasına tıklayın (Shift + tık: seçime ekle)'); }
  function tkTik(pl, w, e) {
    var H = CAD.hareket; if (H && H.a) { tkUygula(pl, w, e.altKey); return true; }
    if (e.shiftKey || !tkVar()) {   // seçim
      var i = tpYakin(pl, w, 14 * (window.devicePixelRatio || 1)), hy = i < 0 ? cadHatYakin(pl, w) : null, on = i < 0 && !hy && tpAkim() !== 'zayif' ? linM().hatBul(pl, tpMimari(pl), w, 8 * (window.devicePixelRatio || 1) / TPV.s) : null; TPV.secler = TPV.secler || [];
      if (i >= 0) { var x = TPV.secler.indexOf(i); if (x >= 0) TPV.secler.splice(x, 1); else TPV.secler.push(i); } else if (hy) cadSecimId(hy.hat); else if (on != null) CAD.otoSec = { plan: pl.id, no: on, w: w.slice() }; else { cadBilgi(tkAd() + ': önce bir sembole ya da hatta tıklayın', true); return true; }
      tpSecAracYenile(); if (tkVar()) tkSecYaz(); else cadBilgi(''); tpCiz(); return true;
    }
    var im = cadImlec(pl, w, null); V.kimlikVer(S.P);
    CAD.hareket = { a: im.p, b: im.p, S: (TPV.secler || []).map(function (i) { return pl.semboller[i] && JSON.parse(JSON.stringify(pl.semboller[i])); }).filter(Boolean), hat: CAD.sec.slice(), kay: tkKaynak(pl), oto: CAD.otoSec, pn: TPV.pncrOto, yol: cadSecHatlar(pl).map(function (h) { return h.pts.map(function (p) { return p.slice(); }); }).concat(tkOtoYol(pl)) };
    if (TPV.arac === 'cad_copy' && CAD.hareket.S.length) CAD.hareket.yol = linElle(pl) ? CAD.hareket.kay.hatlar.map(function (h) { return h.pts; }) : [];   // v259: önizlemede yalnız gerçekten gelecek hatlar
    cadBilgi(tkAd() + ': ' + (TPV.arac === 'cad_move' ? 'hedefe tıklayın' : 'hedeflere tıklayın, her tıklama bir kopya') + ' · Esc: bitir'); tpCiz(); return true;
  }
  function tkYerler(pl, w, p, alt) { var H = CAD.hareket, o = tkOfs(pl, alt), Mi = tpMimari(pl); return H.S.map(function (q) { return tkM().kondur(Mi, q, [q.x + p[0] - H.a[0], q.y + p[1] - H.a[1]], Object.assign({ yan: [q.x + w[0] - H.a[0], q.y + w[1] - H.a[1]] }, o)); }); }
  function tkYaz(q, y) { q.x = y.x; q.y = y.y; if (y.r == null) delete q.r; else q.r = y.r; return q; }
  function tkOnizle(pl, w, im, alt) { var H = CAD.hareket; TPV.hayalL = null; if (!H || !H.a) return; TPV.hayalL = tkYerler(pl, w, im.p, alt).map(function (y, i) { return tkYaz(Object.assign({}, H.S[i]), y); }); }
  function tkUygula(pl, w, alt, tam) {   // tam: yazılan uzunlukla bulunan nokta (yakalama yok)
    var H = CAD.hareket, im = tam ? { p: tam } : cadImlec(pl, w, H.a), dx = im.p[0] - H.a[0], dy = im.p[1] - H.a[1], Mi = tpMimari(pl), tasi = TPV.arac === 'cad_move'; if (Math.hypot(dx, dy) < 0.004) { cadBilgi(tkAd() + ': hedef, taban noktasıyla aynı'); return; }
    var Y = tkYerler(pl, w, im.p, alt); geriAdim(); if (tasi) tkTasi(pl, Mi, H, Y, dx, dy); else tkKopya(pl, H, Y, dx, dy);
  }
  // otomatik linyenin seçilen hattı, taşınmadan hemen önce çizilmiş hatta döner
  function tkHatlar(pl, Mi, H) {
    var L = H.hat.filter(function (id) { return cadM().hatBul(pl, id); }); if (H.pn && H.pn.length) { linM().hepsiniCevir(pl, Mi, null); H.pn.forEach(function (h) { if (cadM().hatBul(pl, h.id) && L.indexOf(h.id) < 0) L.push(h.id); }); }
    if (H.oto && H.oto.plan === pl.id) { if (!linM().manuelMi(pl, H.oto.no)) linM().elleCevir(pl, Mi, H.oto.no); var en = null; ((pl.cad || {}).hatlar || []).forEach(function (h) { if (!h.linye || h.linye.no !== H.oto.no) return; var d = cadM().polyYakin(h.pts, H.oto.w).d; if (!en || d < en.d) en = { d: d, id: h.id }; }); if (en && L.indexOf(en.id) < 0) L.push(en.id); } return L;
  }
  function tkTasi(pl, Mi, H, Y, dx, dy) {
    var L = tkHatlar(pl, Mi, H), once = tkOnce(pl), sem = H.S.map(function (q) { return pl.semboller.filter(function (z) { return z.id === q.id; })[0]; }), sabit = {}, r = null, m = '';
    if (sem.some(Boolean)) {
      sem.forEach(function (q, i) { if (!q) return; tkYaz(q, Y[i]); if (q.buat) tpBuatIzle(pl, q); }); L.forEach(function (id) { var h = cadM().hatBul(pl, id); if (h) { h.pts = h.pts.map(function (p) { return [+(p[0] + dx).toFixed(3), +(p[1] + dy).toFixed(3)]; }); sabit[id] = 1; } });
      r = tkM().yenile(pl, Mi, once, sabit); m = sem.filter(Boolean).length + ' sembol' + (L.length ? ', ' + L.length + ' hat' : '') + ' taşındı' + (r.kalan ? ' · ' + r.kalan + ' tanesinin hattı köşeyle bağlandı, kontrol edin' : '');
    } else { r = tkM().hatTasi(pl, L, dx, dy); if (!r.ok) { tpArac('sec'); toast('Bağlı hat kendi doğrultusunda kaymaz; yana çekin'); return; } m = L.length + ' hat taşındı, bağlı uçları yerinde'; }
    var ids = sem.filter(Boolean).map(function (q) { return q.id; }); tpArac('sec'); TPV.secler = ids.map(function (id) { return pl.semboller.findIndex(function (q) { return q.id === id; }); }); CAD.sec = L.filter(function (id) { return cadM().hatBul(pl, id); }); CAD.otoSec = null; cadDeg(); tpSecAracYenile(); toast(m + ' · Ctrl+Z geri alır');
  }
  function tkKopya(pl, H, Y, dx, dy) {
    var n = 0, at = 0, nh = 0, es = {}, hr = null; H.S.forEach(function (q0, i) {
      var q = tkYaz(JSON.parse(JSON.stringify(q0)), Y[i]); ['id', 'buat', 'anh', 'oto', 'l', 'lel', 'cizimYazi', 'kutu', 'bp'].forEach(function (k) { delete q[k]; }); if (pl.semboller.some(function (z) { return Math.hypot(z.x - q.x, z.y - q.y) < 0.05; })) { at++; return; }
      if (window.TuelsanKat.TUR[q.t].g !== 'zayif') q.l = tpLinyeSec(pl, q.t); pl.semboller.push(q); if (H.kay && H.kay.uy && H.kay.uy[q0.id]) { V.kimlikVer(S.P); es[q0.id] = q; } else linYeni(pl, q); n++; });
    if (H.kay && H.kay.hatlar.length && linElle(pl)) { hr = tkM().hatKopya(pl, tpMimari(pl), H.kay, es, dx, dy); nh = hr.say; }
    if (!H.S.length) { var el = !!cadAyar(pl).kopyaElektrik; if (H.hat.length) H.hat.forEach(function (id) { if (cadM().kopyala(pl, id, dx, dy, el).ok) nh++; }); if (H.oto || H.pn) H.yol.slice(H.hat.length).forEach(function (P) { if (cadM().hatEkle(pl, P.map(function (p) { return [p[0] + dx, p[1] + dy]; })).ok) nh++; }); }
    cadDeg(); toast(n || nh ? ([n ? n + ' sembol' : '', nh ? nh + ' hat' : ''].filter(Boolean).join(' ve ')) + ' kopyalandı' + (hr && hr.not ? ' · ' + hr.not : H.S.length && H.hat.length && !linElle(pl) ? ' · hatları program çizer' : '') + (at ? ' · ' + at + ' tanesinin yerinde zaten sembol var' : '') + ' · yeni kopya için tıklayın, Esc bitirir' : at ? 'Orada zaten sembol var' : 'Kopyalanamadı'); tkOnizleYaz();
  }
  function tkOnizleYaz() { cadBilgi('Kopyala: yeni hedefe tıklayın · Esc: bitir'); TPV.hayalL = null; tpCiz(); }
  // Seç aracında sürükleyip bırakınca: duvar sembolü duvara, bağlı hat dik köşelerle
  function tkBirak(pl, D, alt) {
    if (!pl || !D.once || (D.tip !== 'sembol' && D.tip !== 'grup')) return; var Mi = tpMimari(pl), sabit = {};
    if (D.tip === 'grup') { var eski = {}; D.once.semboller.forEach(function (q) { eski[q.id] = q; }); (TPV.secler || []).forEach(function (i) { var q = pl.semboller[i], e = q && eski[q.id]; if (!e) return; tkYaz(q, tkM().kondur(Mi, e, [q.x, q.y], tkOfs(pl, alt))); if (q.buat) tpBuatIzle(pl, q); }); }
    (D.hat || []).forEach(function (z) { sabit[z.h.id] = 1; }); var r = tkM().yenile(pl, Mi, D.once, sabit); if (r.kalan) toast(r.kalan + ' sembolün hattı köşeyle bağlandı, kontrol edin'); if (D.hat) D.hat = null;
  }
  function tkCiz(g, pl, dpr, yol, im) {
    if (!TK_ARAC[TPV.arac]) return; if (!CAD.hareket) { g.strokeStyle = 'rgba(47,111,237,.35)'; g.lineWidth = 9 * dpr; tkOtoYol(pl).forEach(function (P) { g.beginPath(); yol(P); g.stroke(); }); return; }
    var H = CAD.hareket, a = tpEk(H.a[0], H.a[1]); g.strokeStyle = '#e8590c'; g.lineWidth = 2 * dpr; g.beginPath(); g.moveTo(a[0] - 6 * dpr, a[1]); g.lineTo(a[0] + 6 * dpr, a[1]); g.moveTo(a[0], a[1] - 6 * dpr); g.lineTo(a[0], a[1] + 6 * dpr); g.stroke(); if (!im || !TPV.fare) return;
    var dx = im.p[0] - H.a[0], dy = im.p[1] - H.a[1], b = tpEk(im.p[0], im.p[1]); g.setLineDash([7 * dpr, 4 * dpr]); g.lineWidth = 1.2 * dpr; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.lineWidth = 2 * dpr; H.yol.forEach(function (P) { g.beginPath(); yol(P.map(function (q) { return [q[0] + dx, q[1] + dy]; })); g.stroke(); }); g.setLineDash([]);
    if (im.kis) { g.fillStyle = '#e8590c'; g.font = '600 ' + (11 * dpr) + 'px Inter, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(cadFmt(im.kis.uz) + ' m', (a[0] + b[0]) / 2 + 10 * dpr, (a[1] + b[1]) / 2 - 8 * dpr); }
  }
