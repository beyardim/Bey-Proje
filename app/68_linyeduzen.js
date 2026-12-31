  // ------------------------------------------------------------ v239: paralel çiz, hatları düzenle, linye boya, linye bilgisi, çoğalt. Hesap linyeduzen.js'te.
  function ldM() { return window.TuelsanLinyeDuzen; }
  function ldKopya(pl) { return Object.assign({}, pl, { semboller: JSON.parse(JSON.stringify(pl.semboller)), cad: pl.cad ? JSON.parse(JSON.stringify(pl.cad)) : undefined, pano: pl.pano ? JSON.parse(JSON.stringify(pl.pano)) : null }); }

  // ---- 1) paralel çiz: P ya da düğme. Enter'dan önce kesikli önizleme; P yeniden: sıradaki yakın linye
  function parCiz() {
    var pl = tpPlan(); if (!pl) return; if (TPV.arac !== 'cad_cizim') { tpArac('cad_cizim'); tpKomut('Paralel çiz: panoya, isterseniz bir iki ara noktaya ve prize tıklayın, sonra P'); return; }
    if (!CAD.cizim || CAD.cizim.pts.length < 2) { tpKomut('Paralel çiz: önce en az iki nokta (pano ve priz), sonra P'); return; }
    V.kimlikVer(S.P); parHesap(pl, CAD.par ? CAD.par.sira + 1 : 0); tpCiz();
  }
  function parHesap(pl, sira) {
    var kp = ldKopya(pl), eski = {}, r; ((kp.cad || {}).hatlar || []).forEach(function (h) { eski[h.id] = 1; }); try { r = ldM().paralelUygula(kp, tpMimari(pl), CAD.cizim.pts, sira, linTol()); } catch (e) { console.error(e); r = { ok: false, msg: 'Paralel yol bulunamadı; normal çiziliyor' }; }
    if (!r.ok) { CAD.par = null; toast(r.msg); tpKomut(r.msg + ' · Enter: bitir'); return; }
    CAD.par = { sira: r.sira, no: r.izlenen, aday: r.aday, on: kp.cad.hatlar.filter(function (h) { return !eski[h.id]; }).map(function (h) { return h.pts; }) };
    tpKomut('L' + r.izlenen + ' izleniyor (' + (r.sira + 1) + '/' + r.aday + ') · Enter: kabul' + (r.aday > 1 ? ' · P: sıradaki linye' : '') + ' · Esc: paralelden vazgeç' + (r.uyari.length ? ' · Dikkat: ' + r.uyari.join('; ') : ''));
  }
  function parBitir(pl, pts) {   // Enter: önizlenen yol plana işlenir
    var P = CAD.par, r = linDene(pl, function () { return ldM().paralelUygula(pl, tpMimari(pl), pts, P.sira, linTol()); }); CAD.par = null; if (!r.ok) { toast(r.msg); return false; }
    linSonuc(r); CAD.cizim = null; CAD.sec = []; TPV.sec = null; cadBilgi('L' + r.no + ', L' + r.izlenen + ' ile paralel çizildi · yeni hat için tıklayın'); cadDeg(); return true;
  }
  function parBirak() { CAD.par = null; tpKomut('Paralelden vazgeçildi · Enter: çizdiğiniz gibi bitir · Esc: çizimi iptal et'); tpCiz(); }
  function kesikli(g, P, dpr, renk) { g.save(); g.strokeStyle = renk; g.lineWidth = 2.4 * dpr; g.setLineDash([8 * dpr, 5 * dpr]); P.forEach(function (pts) { g.beginPath(); pts.forEach(function (p, i) { var e = tpEk(p[0], p[1]); if (i) g.lineTo(e[0], e[1]); else g.moveTo(e[0], e[1]); }); g.stroke(); }); g.restore(); }

  // ---- 2) hatları düzenle
  function hatDuzen() {
    var pl = tpPlan(); if (!pl) return; if (!pl.semboller.some(function (q) { return typeof q.l === 'number'; })) { toast('Düzenlenecek linye yok'); return; }
    // gece 2026-12-31: kısa hazırlık (ayrık semboller, armatür ortalama) burada, düzenleme arka planda. Plan ve tablo bağları iş bitince değişir
    V.kimlikVer(S.P); var hd = tpHedef(pl), Hn = hd && hd.o.hatlar || [], bagOku = function () { return Hn.map(function (h) { return h.planLinye; }); }, bagYaz = function (L) { Hn.forEach(function (h, i) { if (L[i] === undefined) delete h.planLinye; else h.planLinye = L[i]; }); }, don = function (m) { var y = JSON.parse(m); Object.keys(pl).forEach(function (k) { delete pl[k]; }); Object.assign(pl, y); };
    var once = JSON.stringify(pl), bag0 = bagOku(), ao = 0, on = null, r = linDene(pl, function () { on = ldM().onar(pl, tpMimari(pl), linSec()); if (on.once || on.ayri) oeNumara(pl); if (pl.armOrta !== false && tpMimari(pl)) ao = ldM().armOrtala(pl, tpMimari(pl)); return { ok: true }; }), yeni = JSON.stringify(pl), bag1 = bagOku(); don(once); bagYaz(bag0); if (!r.ok) { toast(r.msg); return; }
    dkArka(pl, once, yeni, { is: 'duzenle' }, 'Hatlar düzenleniyor', 'Büyük planda 10 saniye kadar sürebilir', function (c) {
      var x = c.x; CAD.sec = []; CAD.otoSec = null; CAD.tut = null; if (!x.ok) { toast(x.msg || 'Hatlar düzenlenemedi'); return; } if (!x.degisen && !ao && !on.once && !on.ayri) { toast('Hatlar zaten düzenli' + (x.once.kesisme ? ': kalan ' + x.once.kesisme + ' kesişme bu yerleşimde giderilemiyor' : '')); return; }
      geriAdim(); don(JSON.stringify(c.pl)); bagYaz(bag1); tpDegisti(); toast((on && on.once ? (on.once - on.son) + ' ayrık sembol bağlandı · ' : '') + (ao ? ao + ' armatür ortalandı · ' : '') + x.degisen + ' linye ' + (x.yeni ? 'duvar dibinden yeniden çekildi' : 'düzenlendi') + ': kesişme ' + x.once.kesisme + ' → ' + x.sonra.kesisme + (x.once.binme ? ', üst üste binme ' + x.once.binme + ' → ' + x.sonra.binme : '') + ' · Ctrl+Z geri alır'); });
  }

  // ---- v241: simetrik sembol. Yerleştirirken ve sürüklerken karşıdakinin tam hizasına oturur (Alt: kapalı)
  function simOturt(pl, q) { var z = ldM().simetriOturt(pl, tpMimari(pl), q, 0.25); return z ? { a: [z.x, z.y], b: [q.x, q.y] } : null; }
  function simCiz(g, dpr) { var s = TPV.simP, a = tpEk(s.a[0], s.a[1]), b = tpEk(s.b[0], s.b[1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], k = 45 * dpr; g.strokeStyle = '#12a150'; g.lineWidth = 1.5 * dpr; g.setLineDash([5 * dpr, 4 * dpr]); g.beginPath(); g.moveTo(a[0] - u[0] * k, a[1] - u[1] * k); g.lineTo(b[0] + u[0] * k, b[1] + u[1] * k); g.stroke(); g.setLineDash([]); g.fillStyle = '#12a150'; g.font = '600 ' + (11 * dpr) + 'px Inter, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText('Simetrik', b[0] + u[0] * k + 6 * dpr, b[1] + u[1] * k + 4 * dpr); }
  function karsiKoy() {
    var pl = tpPlan(), Mi = pl && tpMimari(pl); if (!pl) return; var L = (TPV.secler || []).length ? TPV.secler.slice() : TPV.sec != null ? [TPV.sec] : []; if (!L.length) { toast('Önce bir sembol seçin'); return; } if (!Mi) { toast('Mimari plan yok'); return; }
    var yer = L.map(function (i) { var q = pl.semboller[i], k = q && ldM().karsi(pl, Mi, q); return k && !pl.semboller.some(function (z) { return z.r === k.r && Math.hypot(z.x - k.x, z.y - k.y) < 0.2; }) ? [q, k] : null; }).filter(Boolean); if (!yer.length) { toast('Karşı yüze konamadı: duvarın arkasında oda yok, sembol duvarda değil ya da orada zaten sembol var'); return; }
    geriAdim(); var yeni = yer.map(function (y) { var q = JSON.parse(JSON.stringify(y[0])); delete q.id; delete q.buat; delete q.anh; delete q.oto; delete q.l; delete q.lel; q.x = y[1].x; q.y = y[1].y; q.r = y[1].r; if (window.TuelsanKat.TUR[q.t].g !== 'zayif') q.l = tpLinyeSec(pl, q.t); pl.semboller.push(q); linYeni(pl, q); return pl.semboller.length - 1; });
    TPV.sec = null; TPV.secler = []; CAD.sec = []; if (yeni.length === 1) TPV.sec = yeni[0]; else TPV.secler = yeni; tpSecAracYenile(); tpDegisti(); toast(yeni.length + ' sembol karşı yüze simetrik kondu' + (L.length > yeni.length ? ' · ' + (L.length - yeni.length) + ' tanesi atlandı' : ''));
  }
  function simHizala() {
    var pl = tpPlan(), Mi = pl && tpMimari(pl); if (!pl) return; if (!Mi) { toast('Mimari plan yok'); return; } geriAdim(); V.kimlikVer(S.P); var L = (TPV.secler || []).map(function (i) { return pl.semboller[i]; }).filter(Boolean), r = ldM().simetriHizala(pl, Mi, 0.25, L.length ? L : null); tpDegisti();
    toast(r.say ? r.say + ' çift tam karşılıklı oldu' + (r.kalan ? ' · ' + r.kalan + ' çift hattı ya da duvarı uygun olmadığı için kaldı' : '') + ' · Ctrl+Z geri alır' : r.kalan ? r.kalan + ' çift hizalanamadı: hattı ya da duvarı uygun değil' : 'Kaymış karşılıklı sembol yok');
  }

  // v255: aç / kapat düğmesi basılınca yazısı da yenilenir (menü yeniden çizilmez)
  function ayarYaz(act, ad, ac) { document.querySelectorAll('[data-act=' + act + ']').forEach(function (b) { b.setAttribute('aria-pressed', String(!!ac)); b.textContent = ad + ': ' + (ac ? 'açık' : 'kapalı'); }); }
  // v255: hat, dar ve uzun koridoru dik geçebilsin mi (varsayılan kapalı)
  function koridorAyar() {
    var pl = tpPlan(), Mi = pl && tpMimari(pl); if (!pl) return; if (!pl.koridorDik && (!Mi || !window.TuelsanDuzen.koridorVar(Mi))) { toast('Bu planda dar ve uzun koridor yok, geçiş gerekmiyor'); return; }
    geriAdim(); if (pl.koridorDik) { delete pl.koridorDik; delete pl.koridor; } else { pl.koridorDik = 1; if (pl.semboller.some(function (q) { return typeof q.l === 'number'; })) pl.koridor = 1; }
    tpDegisti(); ayarYaz('koridorAyar', 'Koridoru dik geç', pl.koridorDik); toast(pl.koridorDik ? 'Hatlar koridoru dik geçebilir. Çizili hatlar için "Hatları düzenle"ye basın' : 'Hatlar koridoru dik geçmez. Çizili hatlar için "Hatları düzenle"ye basın');
  }
  function armOrtaAyar() { var pl = tpPlan(); if (!pl) return; geriAdim(); if (pl.armOrta === false) delete pl.armOrta; else pl.armOrta = false; tpDegisti(); ayarYaz('armOrtaAyar', 'Düzenlerken ortala', pl.armOrta !== false); toast('Hatları düzenle armatürleri ' + (pl.armOrta === false ? 'yerinde bırakır' : 'önce ortalar')); }
  // ---- v242: armatür yeri. Armatür konurken ya da sürüklenirken odanın tam ortası ve en verimli yerler görünür; yaklaşınca oturur (Alt: kapalı)
  function armSayi(pl, o, var_) {   // aydınlatma hesabı yapılmışsa oradaki adet; yoksa 20 m²'ye kadar 1, üstünde 2 (kitap kuralı); odadaki armatür daha çoksa o sayı
    var m = tpAydSatir(pl, o), r = m && S.R && S.R.aydin ? S.R.aydin.satirlar.filter(function (q) { return q.i === S.P.aydinlatma.indexOf(m); })[0] : null; return r && r.n > 0 ? { n: Math.max(r.n, var_), k: 'hesap' } : { n: Math.max(o.A > 20 ? 2 : 1, var_), k: o.A > 20 ? '20 m² üstü en az 2' : '' };
  }
  function armOturt(pl, q, bosta) {
    var M = ldM(), Mi = tpMimari(pl); if (!Mi || !M.armatur(q)) return null; var od = window.TuelsanDuzen.odaNo(Mi, q.x, q.y, 0), o = tpOdalar(pl).filter(function (z) { return z.i === od; })[0]; if (!o) return null;
    var D = pl.semboller.filter(function (z) { return z !== q && M.armatur(z) && window.TuelsanDuzen.odaNo(Mi, z.x, z.y, 1) === od; }), s = armSayi(pl, o, D.length + 1), Y = M.armYer(Mi, o, s.n), en = null, tol = Math.max(0.2, Math.min(0.5, 16 * (window.devicePixelRatio || 1) / TPV.s)); var bos = Y.yer.map(function (p) { return !D.some(function (z) { return Math.hypot(z.x - p[0], z.y - p[1]) < 0.3; }); });
    if (!bosta) Y.yer.concat([Y.merkez]).forEach(function (p, i) { if (i < Y.yer.length && !bos[i]) return; var d = Math.hypot(p[0] - q.x, p[1] - q.y); if (d <= tol && (!en || d < en.d - 1e-6)) en = { d: d, p: p, i: i }; }); if (en) { q.x = en.p[0]; q.y = en.p[1]; }
    return { o: o, Y: Y, bos: bos, sec: en ? en.p : null, n: s.n, k: s.k, m: [q.x, q.y] };
  }
  function armCiz(g, dpr) {
    var a = TPV.armP, Y = a.Y, m = tpEk(Y.merkez[0], Y.merkez[1]), k1 = tpEk(Y.x1, Y.y2), k2 = tpEk(Y.x2, Y.y1), r = 9 * dpr; g.save(); g.strokeStyle = '#12a150'; g.fillStyle = '#12a150'; g.lineWidth = 1.2 * dpr; g.setLineDash([6 * dpr, 5 * dpr]); g.beginPath(); g.moveTo(k1[0], m[1]); g.lineTo(k2[0], m[1]); g.moveTo(m[0], k1[1]); g.lineTo(m[0], k2[1]); g.stroke(); g.setLineDash([]);
    g.font = '600 ' + (11 * dpr) + 'px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(cadFmt(Y.merkez[0] - Y.x1) + ' m', (k1[0] + m[0]) / 2, m[1] - 5 * dpr); g.fillText(cadFmt(Y.x2 - Y.merkez[0]) + ' m', (k2[0] + m[0]) / 2, m[1] - 5 * dpr); g.textAlign = 'left'; g.fillText(cadFmt(Y.y2 - Y.merkez[1]) + ' m', m[0] + 5 * dpr, (k1[1] + m[1]) / 2); g.fillText(cadFmt(Y.merkez[1] - Y.y1) + ' m', m[0] + 5 * dpr, (k2[1] + m[1]) / 2);
    Y.yer.forEach(function (p, i) { var e = tpEk(p[0], p[1]), on = a.sec && Math.hypot(a.sec[0] - p[0], a.sec[1] - p[1]) < 0.01; g.beginPath(); g.arc(e[0], e[1], r, 0, 6.3); g.lineWidth = (on ? 3 : 1.6) * dpr; g.globalAlpha = a.bos[i] ? 0.18 : 0.05; g.fill(); g.globalAlpha = 1; g.stroke(); });
    g.lineWidth = 1.6 * dpr; g.beginPath(); g.moveTo(m[0] - 5 * dpr, m[1]); g.lineTo(m[0] + 5 * dpr, m[1]); g.moveTo(m[0], m[1] - 5 * dpr); g.lineTo(m[0], m[1] + 5 * dpr); g.stroke(); var ort = a.sec && Math.hypot(a.sec[0] - Y.merkez[0], a.sec[1] - Y.merkez[1]) < 0.01, f = tpEk(a.m[0], a.m[1]); g.textAlign = 'left'; g.fillText(a.sec ? (ort ? 'Odanın tam ortası' : 'En verimli yer') : a.o.isim + ': ' + a.n + ' armatür' + (a.k ? ' (' + a.k + ')' : ''), f[0] + 14 * dpr, f[1] - 14 * dpr); g.restore();
  }
  function armOrtala(hepsi) {
    var pl = tpPlan(), Mi = pl && tpMimari(pl); if (!pl) return; if (!Mi) { toast('Mimari plan yok'); return; } var L = hepsi ? [] : (TPV.secler || []).concat(TPV.sec != null ? [TPV.sec] : []).map(function (i) { return pl.semboller[i]; }).filter(function (q) { return q && ldM().armatur(q); }); if (!pl.semboller.some(ldM().armatur)) { toast('Planda armatür yok'); return; }
    geriAdim(); V.kimlikVer(S.P); var n = ldM().armOrtala(pl, Mi, L.length ? L : null); tpDegisti(); toast(n ? n + ' armatür en verimli yerine taşındı · Ctrl+Z geri alır' : 'Armatürler zaten yerinde');
  }

  // ---- 3) linye bilgisi: yükleme tablosuna aktarılmışsa güç, kesit ve sigorta oradan; yoksa varsayılan kabulle
  function linBilgi(pl, no) {
    var l = tpLinyeler(pl).filter(function (x) { return x.no === no; })[0]; if (!l || l.tur === 'bos') return null; var A = (S.R && S.R.ayar) || {}, satir = null, hd = tpHedef(pl), u = pl.linyeHat && pl.linyeHat[no];
    if (hd && u && S.R && S.R.aboneler && S.R.aboneler[hd.i]) { var Rp = S.R.aboneler[hd.i]; if (hd.al) Rp = (Rp.altlar || [])[hd.k]; var j = -1; (hd.o.hatlar || []).forEach(function (h, i) { if (h.uid === u) j = i; }); satir = Rp && j >= 0 ? (Rp.hatlar || [])[j] : null; }
    var K = window.TuelsanKat, cz = pl.semboller.filter(function (q) { return q.l === no && K.TUR[q.t] && K.TUR[q.t].g === 'cihaz'; })[0], guc = satir && satir.guc > 0 ? satir.guc : +l.guc > 0 ? +l.guc : cz ? +K.TUR[cz.t].w || 0 : l.sorti * 300, rst = satir ? (satir.fazGirilen || satir.faz) === 'RST' : l.tur === 'priz3' || l.faz === 'RST', S0 = satir && satir.linyeKesit || 2.5, k = +A.kDu || 50, U = rst ? +A.U3 || 380 : +A.U1 || 220;
    return { no: no, ad: l.tur === 'cihaz' ? l.ac : l.tur === 'isik' ? 'Aydınlatma' : l.tur === 'priz3' ? 'Trifaze priz' : 'Priz', sorti: l.sorti, guc: guc, L: l.L, Lu: l.Lu, kesit: S0, rst: rst, sigorta: satir && satir.sigorta, du: (rst ? 100 : 200) * guc * Math.ceil(l.Lu) / (k * S0 * U * U), tablo: !!satir, renk: l.renk[0] };
  }
  function linBilgiHtml(pl, no, boya) {
    if (TPV.boya && !boya) return '';   // boya panelinde zaten yazar
    var b = linBilgi(pl, no); if (!b) return ''; var g = function (ad, v, ip) { return '<span' + (ip ? ' title="' + esc(ip) + '"' : '') + '><i>' + ad + '</i> <b>' + v + '</b></span>'; };
    return '<div class="lin-bilgi" data-no="' + no + '">' + g('Tür', esc(b.ad)) + g('Sorti', b.sorti) + g('Güç', sayi(b.guc) + ' W', b.tablo ? 'Yükleme tablosundan' : 'Tabloya aktarılmadı: priz 300 W, armatür plandaki gücü') + g('Kablo', sayi(b.L, 1) + ' m', 'İnişler ve pay dahil toplam kablo') + g('En uzak sorti', sayi(b.Lu, 1) + ' m', 'Gerilim düşümünde kullanılan boy') + g('Kesit', (b.rst ? '5x' : '3x') + String(b.kesit).replace('.', ',')) + (+b.sigorta > 0 ? g('Sigorta', b.sigorta + ' A') : '') + g('Gerilim düşümü', '%' + sayi(b.du, 2), 'Yalnız bu linye; kolon hattı dahil değil. ' + (b.tablo ? 'Güç ve kesit yükleme tablosundan' : 'Güç ve 2,5 mm² kesit varsayılan')) + (b.tablo ? '' : '<span class="note">yaklaşık: tabloya aktarılmadı</span>') + '</div>';
  }

  // ---- 4) linye boya: seçilen linye renkli, öbürleri soluk (yalnız ekran)
  function boyaNo(pl) {
    if (!TPV.boya || !pl || tpAkim() === 'zayif') return null; var h = CAD.sec.length === 1 && cadM().hatBul(pl, CAD.sec[0]), q = TPV.sec != null ? pl.semboller[TPV.sec] : null, n = CAD.otoSec && CAD.otoSec.plan === pl.id ? CAD.otoSec.no : h && h.linye ? h.linye.no : q && typeof q.l === 'number' ? q.l : null;
    if (n != null) TPV.boyaNo = { plan: pl.id, no: n }; return TPV.boyaNo && TPV.boyaNo.plan === pl.id && tpLinyeler(pl).some(function (l) { return l.no === TPV.boyaNo.no; }) ? TPV.boyaNo.no : null;
  }
  function boyaYaz() {
    var el = $('#linBoya'), pl = tpPlan(); main.querySelectorAll('[data-act=linBoya]').forEach(function (b) { b.setAttribute('aria-pressed', String(!!TPV.boya)); }); if (!el || !pl) return; if (!TPV.boya || tpAkim() === 'zayif') { if (el.innerHTML) el.innerHTML = ''; return; }
    var no = boyaNo(pl), L = tpLinyeler(pl).filter(function (l) { return l.tur !== 'bos'; }), im = no + '|' + L.map(function (l) { return l.no; }).join(); if (el._im === im && el.innerHTML) return; el._im = im;
    el.innerHTML = '<div class="lin-boya"><b>Linye boya</b>' + L.map(function (l) { return '<button type="button" class="btn sm' + (l.no === no ? ' pri' : ' ikincil') + '" data-act="linBoyaSec" data-no="' + l.no + '" aria-pressed="' + String(l.no === no) + '">L' + l.no + '</button>'; }).join('') + (L.length ? '' : '<span class="note">Linye yok</span>') + '<button type="button" class="btn sm" data-act="linBoya">Kapat</button></div>' + (no != null ? linBilgiHtml(pl, no, true) : '<p class="note" style="margin:4px 0 0">Bir linyeye ya da numarasına tıklayın</p>');
  }

  // ---- 5) çoğalt: kaynak sembol, sonra yön
  function cogA() { return TPV.cog = TPV.cog || { id: null, adet: 3, aralik: 1.5, bol: false }; }
  function cogKaynak(pl) { var A = cogA(); return A.id ? pl.semboller.filter(function (q) { return q.id === A.id; })[0] || null : null; }
  function cogBasla() { var pl = tpPlan(), q = pl && TPV.sec != null ? pl.semboller[TPV.sec] : null; V.kimlikVer(S.P); var id = q ? q.id : null; tpArac('cogalt'); cogA().id = id; cogPanelYaz(); tpKomut(); tpCiz(); }
  function cogYer(pl, w) { var q = cogKaynak(pl), A = cogA(); return q ? ldM().cogalt(pl, tpMimari(pl), q, w, A) : { yer: [], atlanan: 0 }; }
  function cogTik(pl, w) {
    var A = cogA(), q = cogKaynak(pl); if (!q) { var i = tpYakin(pl, w, 16 * (window.devicePixelRatio || 1)); if (i < 0) { tpKomut('Önce çoğaltılacak sembole tıklayın'); return; } V.kimlikVer(S.P); A.id = pl.semboller[i].id; cogPanelYaz(); tpKomut(); tpCiz(); return; }
    var R = cogYer(pl, w); if (!R.yer.length) { toast(R.atlanan ? 'Yer yok: duvar bitiyor, kapı ya da başka sembol var' : 'Yönü göstermek için kaynağın yanına tıklayın'); return; } geriAdim(); var X = linM(), T0 = window.TuelsanKat.TUR[q.t];
    R.yer.forEach(function (y) { var z = JSON.parse(JSON.stringify(q)); ['id', 'l', 'lel', 'anh', 'buat', 'oto', 'bp', 'cizimYazi', 'kutu'].forEach(function (k) { delete z[k]; }); z.x = y.x; z.y = y.y; if (y.r != null) z.r = y.r; if (T0.g !== 'zayif') z.l = tpLinyeSec(pl, q.t); pl.semboller.push(z); linYeni(pl, z); }); V.kimlikVer(S.P);
    A.id = pl.semboller[pl.semboller.length - 1].id; tpDegisti(); toast(R.yer.length + ' ' + T0.ad.toLocaleLowerCase('tr') + ' eklendi, aralık ' + sayi(R.aralik, 2) + ' m' + (R.atlanan ? ' · ' + R.atlanan + ' yer uygun değildi, atlandı' : '') + (linElle(pl) && X.linyelenir(q) ? ' · linyesiz' : ''));
  }
  function cogPanelYaz() {
    var el = $('#tpSecim'), pl = tpPlan(); if (!el || !pl || TPV.arac !== 'cogalt') return; var A = cogA(), q = cogKaynak(pl);
    el.innerHTML = '<div class="agb-arac" id="cogPanel" style="margin-top:8px"><b>Çoğalt</b><span class="note" style="margin:0">' + (q ? esc(window.TuelsanKat.TUR[q.t].ad) + ' seçildi: gideceği yöne tıklayın' : 'Çoğaltılacak sembole tıklayın') + '</span><label class="agb-opak">Adet <input data-cog="adet" class="num" style="width:4em" inputmode="numeric" value="' + A.adet + '"></label>' +
      '<label class="agb-opak">Yöntem <select data-cog="bol"><option value="">Sabit aralık</option><option value="1"' + (A.bol ? ' selected' : '') + '>Tıkladığım yere kadar eşit böl</option></select></label>' + (A.bol ? '' : '<label class="agb-opak">Aralık (m) <input data-cog="aralik" class="num" style="width:5em" inputmode="decimal" value="' + String(A.aralik).replace('.', ',') + '"></label>') + (q ? '<button type="button" class="btn sm ikincil" data-act="cogBirak">Başka sembol seç</button>' : '') + '</div>';
    el.querySelectorAll('[data-cog]').forEach(function (i) { i.addEventListener('change', function () { var k = i.dataset.cog, v = parseFloat(String(i.value).replace(',', '.')); if (k === 'bol') A.bol = !!i.value; else if (v > 0) A[k] = k === 'adet' ? Math.max(1, Math.min(50, Math.round(v))) : Math.max(0.1, Math.min(50, v)); cogPanelYaz(); tpCiz(); }); });
  }

  // ---- ortak: önizleme çizimi, düğmeler, klavye
  function ldCiz(g, pl, dpr) {
    if (CAD.par && CAD.cizim && TPV.arac === 'cad_cizim') kesikli(g, CAD.par.on, dpr, '#12b886');
    if (TPV.arac === 'cogalt') { var q = cogKaynak(pl); if (q) { var e = tpEk(q.x, q.y); g.strokeStyle = '#e8590c'; g.lineWidth = 2.4 * dpr; g.beginPath(); g.arc(e[0], e[1], 14 * dpr, 0, 2 * Math.PI); g.stroke(); if (TPV.fare) cogYer(pl, tpDun(TPV.fare[0], TPV.fare[1])).yer.forEach(function (y, i) { var p = tpEk(y.x, y.y); g.fillStyle = 'rgba(18,184,134,.35)'; g.strokeStyle = '#12b886'; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(p[0], p[1], 9 * dpr, 0, 2 * Math.PI); g.fill(); g.stroke(); }); } }
  }
  function ldAct(act, b) {
    var pl = tpPlan(); if (!pl) return; if (act === 'parCiz') parCiz(); else if (act === 'hatDuzen') hatDuzen(); else if (act === 'koridorAyar') koridorAyar(); else if (act === 'cogalt') cogBasla(); else if (act === 'karsiKoy') karsiKoy(); else if (act === 'simHizala') simHizala(); else if (act === 'armOrtala') armOrtala(!!(b && b.dataset.hepsi)); else if (act === 'armOrtaAyar') armOrtaAyar(); else if (act === 'cogBirak') { cogA().id = null; cogPanelYaz(); tpKomut(); tpCiz(); }
    else if (act === 'linBoya') { TPV.boya = !TPV.boya; if (!TPV.boya) TPV.boyaNo = null; tpSecPanel(); boyaYaz(); tpCiz(); tpKomut(TPV.boya ? 'Linye boya: bir hatta, sembole ya da numaraya tıklayın; yalnız o linye renkli kalır' : ''); }
    else if (act === 'linBoyaSec') { CAD.sec = []; CAD.tut = null; TPV.sec = null; CAD.otoSec = null; TPV.boyaNo = { plan: pl.id, no: +b.dataset.no }; tpSecPanel(); boyaYaz(); tpCiz(); }
  }
  document.addEventListener('keydown', function (e) {
    if (S.sekme !== 'tplan' || e.ctrlKey || e.metaKey || e.altKey || !$('#tpTuval') || /INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '')) return;
    if ((e.key === 'k' || e.key === 'K') && TPV.arac === 'sec' && (TPV.sec != null || (TPV.secler || []).length)) { e.preventDefault(); e.stopPropagation(); karsiKoy(); return; }
    if ((e.key === 'p' || e.key === 'P') && (TPV.arac === 'cad_cizim' || TPV.arac === 'sec')) { e.preventDefault(); e.stopPropagation(); parCiz(); }
  }, true);
