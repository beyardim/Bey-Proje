  // ------------------------------------------------------------ v233: linyeleme seçeneği (Otomatik / Ben linyeleyeceğim), tıklayarak ve çizerek linyeleme. Hesap linyele.js'te; burada yalnız etkileşim vardır.
  function linM() { return window.TuelsanLinye; }
  function linElle(pl) { return !!pl && pl.linyeleme === 'elle'; }
  function linTol() { return Math.max(0.25, Math.min(0.6, 22 * (window.devicePixelRatio || 1) / (TPV.s || 1))); }
  function linSec() { var pl = tpPlan(), h = pl && tpHedef(pl); return h && !h.al && h.o.cins === 'KONUT' ? { aydEnAz: 2 } : null; }
  function linSecili(pl) { return ((TPV.lin || {}).ids || []).map(function (id) { return pl.semboller.filter(function (q) { return q.id === id; })[0]; }).filter(Boolean); }
  function linSay(pl) { return pl ? linM().linyesizler(pl).length : 0; }
  // çizim üstü satır
  function linHtml(pl) {
    var b = function (k, ad, ip) { var s = linElle(pl) === (k === 'elle'); return '<button type="button" class="btn sm' + (s ? ' pri' : ' ikincil') + '" data-act="linMod" data-m="' + k + '" aria-pressed="' + String(s) + '" title="' + esc(ip) + '">' + ad + '</button>'; };
    return '<span class="lin-mod" role="group" aria-label="Linyeleme"><span class="note" style="margin:0">Linyeleme</span>' + b('oto', 'Otomatik', 'Sembol konunca linyesi verilir, hattı çizilir') + b('elle', 'Ben linyeleyeceğim', 'Konan ve yüklenen sembol linyesiz kalır; "Linyele" ya da "Hat çiz" ile siz bağlarsınız') + '</span>' +
      '<button type="button" class="btn sm lin-say" id="linSay" data-act="linGoster" title="Linyesiz sembolleri seçer" hidden></button><button type="button" class="btn sm lin-say" id="linAyrik" data-act="linBagla" title="Panodan gelen linyesine değmeyen anahtar, priz ve armatürleri bağlar; aydınlatma linyesine karışmış prizi ve prizle aynı linyede kalmış cihazı ayrı linyeye alır" hidden></button>';
  }
  function linTazele() {
    var pl = tpPlan(), b = $('#linSay'), n = linSay(pl); boyaYaz(); if (!b) return; b.hidden = !n || tpAkim() === 'zayif'; b.textContent = 'Linyesiz: ' + n;
    var ba = $('#linAyrik'), na = 0; if (ba) { try { if (pl && tpAkim() !== 'zayif') { na = linM().kopukSem(pl).length + linM().karisik(pl).length + linM().soluk(pl).length; } } catch (e) { console.error(e); } ba.hidden = !na; ba.textContent = 'Hat sorunu: ' + na + ' · Düzelt'; }
    var s = $('#tpLinyeSec'); if (s && s.options[0]) s.options[0].textContent = linElle(pl) ? 'Linyesiz (sonra bağlanır)' : 'Oto (türe göre)';
  }
  // v250 (kullanıcı kararı): "Hat çiz" bırakılınca ya da plan açılınca, panodan gelen aydınlatma hattına değmeyen anahtar ve armatürler kendiliğinden bağlanır. Çizilmiş hatlar değişmez, yalnız dal eklenir.
  // Geri alınırsa aynı durum için yeniden yapılmaz; hat silinince de çalışmaz (yalnız uyarı çıkar)
  function linOtoOnar(pl) {
    if (TPV.arac === 'cad_cizim' || CAD.surukle || linOtoOnar.is) return; var X = linM(), A; if (!TPV.topar || !TPV.topar[pl.id]) { (TPV.topar = TPV.topar || {})[pl.id] = 1; if (tpMimari(pl) && pl.cad && X.toparla(pl, tpMimari(pl), 1)) kaydetPlanla(); } A = X.otoAday(pl); if (!A.length || !tpMimari(pl)) return; var iz = pl.id + '|' + A.map(function (q) { return q.id + ':' + q.l; }).join(); TPV.otoOnar = TPV.otoOnar || {}; if (TPV.otoOnar[iz]) return; TPV.otoOnar[iz] = 1; linOtoOnar.is = 1;
    setTimeout(function () { linOtoOnar.is = 0; if (tpPlan() !== pl || S.sekme !== 'tplan' || TPV.arac === 'cad_cizim' || CAD.surukle) { delete TPV.otoOnar[iz]; return; } geriIzle(); V.kimlikVer(S.P); var n = 0, r = linDene(pl, function () { var o = X.onar(pl, tpMimari(pl), linSec(), 1); n = o.once - o.son; if (n > 0) oeNumara(pl); return { ok: n > 0 }; }); if (!r.ok) return; CAD.sec = []; CAD.otoSec = null; CAD.tut = null; tpDegisti(); hesapla(); toast(n + ' ayrık anahtar / armatür linyesine bağlandı · Ctrl+Z geri alır'); }, 30);
  }
  // yeni konan sembol: seçilen linye elle çizilmişse hatta da bağlanır
  function linYeni(pl, q) { if (q.l == null) { delete q.l; return; } if (!linM().manuelMi(pl, q.l) || !(pl.cad.hatlar.some(function (h) { return h.linye && h.linye.no === q.l && h.linye.kitap; }))) return; var no = q.l; V.kimlikVer(S.P); linSonuc(linM().tikla(pl, tpMimari(pl), [q], no)); }
  function linSonuc(r) { toast((r.ok ? 'L' + r.no + (r.yeni ? ' oluşturuldu' : '') + (r.birlesti ? ' ile L' + r.birlesti + ' birleşti' : '') + (r.say ? ': ' + r.say + ' sembol' + (r.ek ? ' ve ' + r.ek + ' anahtar' : '') : r.sembol ? ': ' + r.sembol + ' sembol bağlandı' : ' hattı eklendi') : r.msg) + ((r.uyari || []).length ? ' · Dikkat: ' + r.uyari.join('; ') : '')); }
  // işlem yarıda kalırsa plan ilk hâline döner
  function linDene(pl, f) { var y = JSON.stringify([pl.semboller, pl.cad || null, pl.pano || null]), r; try { r = f(); } catch (e) { console.error(e); r = { ok: false, msg: 'Linye oluşturulamadı' }; } if (!r.ok) { y = JSON.parse(y); pl.semboller = y[0]; if (y[1]) pl.cad = y[1]; else delete pl.cad; if (y[2]) pl.pano = y[2]; } return r; }

  // ---- "Linyele" aracı
  function linTik(pl, w) {
    var X = linM(), L = TPV.lin = TPV.lin || { ids: [], no: null }, d = window.devicePixelRatio || 1; if (tpAkim() === 'zayif') { tpAkimSec('kuvvet'); }
    var i = tpYakin(pl, w, 16 * d), q = i >= 0 ? pl.semboller[i] : null;
    if (q) {
      if (!X.linyelenir(q)) { tpKomut('Zayıf akım cihazı linyeye bağlanmaz'); return; } if (!q.id) V.kimlikVer(S.P);
      var k = L.ids.indexOf(q.id); if (k >= 0) L.ids.splice(k, 1); else if (X.bagliMi(pl, q)) { if (L.ids.length) tpKomut('Bu sembol L' + q.l + ' hattına bağlı. Başka linyeye almak için önce hattını silin'); else { L.no = q.l; tpKomut('Hedef L' + q.l + ': eklenecek sembollere tıklayın, Enter'); } linPanelYaz(); tpCiz(); return; } else L.ids.push(q.id);
      tpKomut(L.ids.length + ' sembol seçili · Enter: ' + (L.no ? 'L' + L.no + ' linyesine ekle' : 'tek linye yap') + ' · Backspace: sonuncuyu bırak');
    } else { var no = X.hatBul(pl, tpMimari(pl), w, 10 * d / TPV.s); if (no != null) { L.no = L.no === no ? null : no; tpKomut(L.no ? 'Hedef L' + no + ': eklenecek sembollere tıklayın, Enter' : 'Yeni linye'); } }
    linPanelYaz(); tpCiz();
  }
  function linBitir() {
    var pl = tpPlan(); if (!pl) return; var L = TPV.lin || { ids: [] }, S0 = linSecili(pl); if (!S0.length) { tpKomut('Önce linyelenecek sembollere tıklayın'); return; }
    if (!pl.pano) { toast('Önce panonun yerini işaretleyin'); return; }
    geriAdim(); var r = linDene(pl, function () { return linM().tikla(pl, tpMimari(pl), S0, L.no); }); linSonuc(r); if (r.ok) TPV.lin = { ids: [], no: null }; tpDegisti(); tpKomut();
  }
  function linPanelHtml(pl) {
    var L = TPV.lin || { ids: [], no: null }, K = window.TuelsanKat, S0 = linSecili(pl), say = {}, N = tpLinyeler(pl).filter(function (l) { return l.tur !== 'bos'; }); S0.forEach(function (q) { var a = K.TUR[q.t].ad; say[a] = (say[a] || 0) + 1; });
    return '<div class="agb-arac" id="linPanel" style="margin-top:8px"><b>Linyele</b><label class="agb-opak">Hedef <select data-linno><option value="">Yeni linye</option>' + N.map(function (l) { return '<option value="' + l.no + '"' + (l.no === L.no ? ' selected' : '') + '>L' + l.no + ' · ' + esc(l.ac) + ' (' + l.sorti + ')</option>'; }).join('') + '</select></label>' +
      '<span class="note" style="margin:0">' + (S0.length ? S0.length + ' seçili: ' + esc(Object.keys(say).map(function (k) { return say[k] + ' ' + k.toLocaleLowerCase('tr'); }).join(', ')) : 'Sembollere sırayla tıklayın') + '</span>' +
      '<button type="button" class="btn sm pri" data-act="linBitir"' + (S0.length ? '' : ' disabled') + '>' + (L.no ? 'L' + L.no + ' linyesine ekle' : 'Tek linye yap') + '</button><button type="button" class="btn sm ikincil" data-act="linTemizle"' + (S0.length || L.no ? '' : ' disabled') + '>Seçimi bırak</button></div>';
  }
  function linPanelYaz() { var el = $('#tpSecim'), pl = tpPlan(); if (!el || !pl || TPV.arac !== 'linyele') return; el.innerHTML = linPanelHtml(pl); var s = el.querySelector('[data-linno]'); s.addEventListener('change', function () { TPV.lin = TPV.lin || { ids: [] }; TPV.lin.no = +s.value || null; linPanelYaz(); tpKomut(); }); }
  function linCiz(g, pl, dpr) {
    if (TPV.arac !== 'linyele') return; linSecili(pl).forEach(function (q, i) { var p = tpEk(q.x, q.y); g.strokeStyle = '#e8590c'; g.fillStyle = '#e8590c'; g.lineWidth = 2.4 * dpr; g.beginPath(); g.arc(p[0], p[1], 14 * dpr, 0, 2 * Math.PI); g.stroke(); g.font = '600 ' + (11 * dpr) + 'px Inter, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(String(i + 1), p[0] + 13 * dpr, p[1] - 11 * dpr); });
  }

  // ---- v253: linye birleştir (düğme: iki hatta tıkla; ya da seçili hattın panelinden)
  function linBirTik(pl, w) {
    var X = linM(), no = X.hatBul(pl, tpMimari(pl), w, linTol() / 2); if (no == null) { tpKomut('Bir linye hattına tıklayın'); return; }
    if (!CAD.linBir || CAD.linBir.plan !== pl.id || !tpLinyeler(pl).some(function (l) { return l.no === CAD.linBir.no; })) { CAD.linBir = { plan: pl.id, no: no }; CAD.sec = []; CAD.otoSec = { plan: pl.id, no: no, w: w.slice() }; tpKomut(X.linAd(pl, no) + ' seçildi: şimdi ona katılacak linyenin hattına tıklayın · Esc: bırak'); tpCiz(); return; }
    if (CAD.linBir.no === no) { tpKomut('Bu da L' + no + ' hattı: başka bir linyenin hattına tıklayın'); return; } var a = CAD.linBir.no; if (linBirYap(pl, a, no)) CAD.linBir = null;
  }
  function linBirYap(pl, a, b) {
    geriAdim(); V.kimlikVer(S.P); var r = linDene(pl, function () { return linM().linyeBirlestir(pl, tpMimari(pl), a, b); }); if (!r.ok) { toast(r.msg); tpKomut(r.msg); return false; }
    CAD.sec = []; CAD.otoSec = null; CAD.tut = null; TPV.sec = null; toast('L' + r.eski + ' ile L' + r.no + ' birleşti: L' + r.no + ', ' + r.say + ' sembol' + (r.uyari.length ? ' · Dikkat: ' + r.uyari.join('; ') : '') + ' · Ctrl+Z geri alır'); cadDeg(); hesapla(); tpSecPanel(); tpKomut(); return true;
  }
  function linBirSec(pl, no) {   // seçili linyenin panelindeki satır
    var X = linM(), N = tpLinyeler(pl).filter(function (l) { return l.tur !== 'bos' && !X.birlesir(pl, l.no, no); }); if (!N.length) return '';
    return '<div class="agb-arac" id="linBirSatir" data-no="' + no + '" style="margin-top:6px"><label class="agb-opak" style="white-space:nowrap">Başka linyeyle birleştir <select id="linBirNo">' + N.map(function (l) { return '<option value="' + l.no + '">L' + l.no + ' · ' + esc(l.ac) + ' (' + l.sorti + ')</option>'; }).join('') + '</select></label><button type="button" class="btn sm" data-act="linBirlestir" title="Bu linyenin sembolleri ve hatları seçtiğiniz linyeye geçer, arası bağlanır">Birleştir</button></div>';
  }
  function linBirPanel() { var pl = tpPlan(), e = $('#linBirSatir'), s = $('#linBirNo'); if (pl && e && s) linBirYap(pl, +s.value, +e.dataset.no); }

  // ---- "Hat çiz" bitince: çizgi düzeltilir, değdiği semboller, pano ve hatla birleştirilir. false: olduğu gibi çizim olarak eklenir
  function linDuzelt(pl) { return pl.hatDuzelt !== false && tpAkim() !== 'zayif'; }
  function linCizimBitir(pl, pts) {
    if (!linDuzelt(pl)) return false; V.kimlikVer(S.P); var r = linDene(pl, function () { return ldM().ciz(pl, tpMimari(pl), pts, { tol: linTol() }); });
    if (r.serbest) return false; linSonuc(r); CAD.cizim = null; CAD.sec = []; TPV.sec = null; cadBilgi(r.ok ? 'L' + r.no + ' bağlandı · yeni hat için tıklayın' : r.msg); cadDeg(); return true;
  }
  function linHatSil(pl, idler) { var C = cadM(); return idler.some(function (id) { var h = C.hatBul(pl, id); return h && h.linye && h.linye.kitap; }) ? linM().hatSil(pl, idler) : C.sil(pl, idler); }

  // ---- v247: hattan ayrık sembolleri bağlar
  function linBagla() {
    var pl = tpPlan(); if (!pl) return; toast('Ayrık semboller bağlanıyor'); setTimeout(function () { geriAdim(); V.kimlikVer(S.P); var o = null, sk = null, r = linDene(pl, function () { o = ldM().onar(pl, tpMimari(pl), linSec()); if (linM().soluk(pl).length) sk = linM().solukTamam(pl, tpMimari(pl), linSec()); V.kimlikVer(S.P); oeNumara(pl); return { ok: true }; }); if (!r.ok || !o) { toast('Bağlanamadı'); return; }
      CAD.sec = []; CAD.otoSec = null; CAD.tut = null; TPV.sec = null; var m9 = []; if (sk && sk.say) m9.push(sk.say + ' linyesiz armatür / anahtar bağlandı' + (sk.anahtar.length ? ' (' + sk.anahtar.join(', ') + ' için anahtar eklendi)' : '')); if (o.once || o.ayri || !m9.length) m9.push(onarMetin(o)); else m9.push('Ctrl+Z geri alır'); if (o.ayri || sk && sk.say) m9.push('hatlar üst üste geldiyse "Hatları düzenle"ye basın'); toast(m9.join(' · ')); tpDegisti(); hesapla(); }, 40);
  }
  function onarMetin(o) { var a = o.ayri ? o.ayri + ' sembol yanlış linyedeydi, ayrı linyeye alındı' : ''; return !o.once ? a ? a + ' · Ctrl+Z geri alır' : 'Hat sorunu yok' : (a ? a + ' · ' : '') + (o.once - o.son) + ' ayrık sembol linyesine bağlandı' + (o.yeni ? ', aydınlatma hatları yeniden çekildi' : '') + (o.son ? ' · ' + o.son + ' tanesi bağlanamadı: "Hat çiz" ile bağlayın' : '') + ' · Ctrl+Z geri alır'; }
  // ---- v245 (kullanıcı kararı): 9 armatüre kadar tek aydınlatma linyesi
  function aydSor(pl, fz) { pencere('<h3>Aydınlatma linyelerini topla</h3><p>' + fz.n + ' armatür ' + fz.var + ' linyeye bölünmüş, ' + fz.gerek + ' linye yeter (linye başına en çok 9 armatür' + (linSec() ? ', konutta en az iki aydınlatma linyesi' : '') + ').</p><p class="note">Aydınlatma linyeleri ve lamba hatları yeniden çekilir. Priz ve cihaz linyelerine dokunulmaz. Ctrl+Z geri alır.</p><div class="pencere-alt"><button type="button" class="btn" data-act="pencereKapat">Vazgeç</button><button type="button" class="btn pri" data-act="aydTopla" autofocus>Topla</button></div>'); }
  function aydTopla() {
    pencereKapat(); var pl = tpPlan(); if (!pl) return; geriAdim(); V.kimlikVer(S.P); var Mi = tpMimari(pl), r = linDene(pl, function () { var r = linM().aydTopla(pl, Mi, linSec()); if (r.ok && linElle(pl)) { try { ldM().duzenle(pl, Mi); } catch (e) { console.error(e); } } return r; });
    toast(r.ok ? 'Aydınlatma ' + r.once + ' linyeden ' + r.son + ' linyeye toplandı · Ctrl+Z geri alır' : r.msg); CAD.sec = []; CAD.otoSec = null; TPV.sec = null; TPV.linye = 'oto'; tpDegisti(); hesapla(); kaydetPlanla(); render();
  }
  // ---- otomatik linyele: linyesiz varsa yalnız onlar; yoksa kullanıcının verdikleri korunur
  function linOto() {
    var pl = tpPlan(); if (!pl) return; var X = linM(), S1 = pl.semboller.filter(X.linyelenir), n0 = linSay(pl), el = S1.some(function (q) { return q.lel || (typeof q.l === 'number' && X.manuelMi(pl, q.l)); }); geriAdim(); V.kimlikVer(S.P);
    var ms = [], n = 0, on = null; if (n0 && (n0 < S1.length || linElle(pl)) || el) { var sk0 = X.soluk(pl).length ? X.solukTamam(pl, tpMimari(pl), linSec()) : null; V.kimlikVer(S.P); if (sk0 && sk0.say) ms.push(sk0.say + ' sembol linyelendi' + (sk0.anahtar.length ? ' (' + sk0.anahtar.join(', ') + ' için anahtar eklendi)' : '')); n = X.otomatik(pl, tpMimari(pl), linSec(), !linElle(pl)); if (n) ms.push(n + ' sembol linyelendi'); if (X.kopukSem(pl).length || X.karisik(pl).length) { on = ldM().onar(pl, tpMimari(pl), linSec()); if (on.once || on.ayri) oeNumara(pl); if (on.once || on.ayri) ms.push(onarMetin(on)); } if (!ms.length) ms.push('Linyesiz ya da ayrık sembol yok'); toast(ms.join(' · ')); }
    else if (linElle(pl)) toast('Linyesiz sembol yok'); else { tpOtoTamam(pl); tpOtoLinye(pl); }
    var fz = el || linElle(pl) ? X.aydFazla(pl, linSec()) : null; if (fz) { TPV.linye = 'oto'; kaydetPlanla(); render(); aydSor(pl, fz); return; }
    TPV.linye = 'oto'; kaydetPlanla(); render();
  }
  // ---- çıktı öncesi: linyesiz sembol sessizce geçmesin
  function linPaftaSor(act) {
    var L = tpVeri().planlar.map(function (p) { return [p, linSay(p)]; }).filter(function (x) { return x[1]; }), im = act + L.map(function (x) { return x[0].id + x[1]; }).join(); if (!L.length || TPV.linOnay === im) return true; TPV.linBekle = { act: act, im: im };
    pencere('<h3>Linyesiz sembol var</h3><p class="note">' + L.map(function (x) { return '<b>' + esc(x[0].ad) + '</b>: ' + x[1] + ' sembol'; }).join('<br>') + '</p><p class="note">Bu sembollerin hattı çizilmez, yükleme tablosuna ve icmale de girmezler.</p><div class="pencere-alt"><button type="button" class="btn" data-act="pencereKapat">Vazgeç</button><button type="button" class="btn pri" data-act="linYine">Yine de indir</button></div>'); return false;
  }
  function linAct(act, b) {
    var pl = tpPlan(); if (!pl) return;
    if (act === 'linMod') { var e = b.dataset.m === 'elle'; if (e === linElle(pl)) return; geriAdim(); if (e) pl.linyeleme = 'elle'; else delete pl.linyeleme; TPV.linye = 'oto'; main.querySelectorAll('[data-act=linMod]').forEach(function (x) { var s = (x.dataset.m === 'elle') === e; x.classList.toggle('pri', s); x.classList.toggle('ikincil', !s); x.setAttribute('aria-pressed', String(s)); }); var s0 = $('#tpLinyeSec'); if (s0) s0.value = 'oto'; tpDegisti(); toast(e ? 'Yeni semboller linyesiz konacak. Şimdiki linyeler değişmedi' : 'Yeni semboller hemen linyelenecek' + (linSay(pl) ? '. Bekleyen ' + linSay(pl) + ' linyesiz sembol için "Otomatik linyele"ye basın' : '')); return; }
    if (act === 'linGoster') { tpArac('sec'); var X = linM(), L = X.linyesizler(pl); TPV.sec = null; TPV.secler = L.map(function (q) { return pl.semboller.indexOf(q); }); tpSecAracYenile(); tpSecPanel(); tpCiz(); return; }
    if (act === 'linBitir') { linBitir(); return; } if (act === 'linTemizle') { TPV.lin = { ids: [], no: null }; linPanelYaz(); tpKomut(); tpCiz(); return; }
    if (act === 'linSecim') { V.kimlikVer(S.P); TPV.lin = { ids: (TPV.secler || []).map(function (i) { return pl.semboller[i]; }).filter(function (q) { return q && linM().linyelenir(q); }).map(function (q) { return q.id; }), no: null }; var n = TPV.lin; TPV.secler = []; tpSecAracYenile(); tpArac('linyele'); TPV.lin = n; linPanelYaz(); tpCiz(); return; }
    if (act === 'linYine') { var B = TPV.linBekle; if (!B) return; TPV.linOnay = B.im; pencereKapat(); if (B.act === 'tpPdf') tpPdf(); else tpDxf(); }
  }
  document.addEventListener('keydown', function (e) {
    if (S.sekme !== 'tplan' || TPV.arac !== 'linyele' || e.ctrlKey || e.metaKey || /INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '')) return;
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); linBitir(); } else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); e.stopPropagation(); if (TPV.lin && TPV.lin.ids.length) { TPV.lin.ids.pop(); linPanelYaz(); tpKomut(); tpCiz(); } }
  }, true);

  // ------------------------------------------------------------ v236: seçili hattın tutamaçları (köşe ve parça ortası). Ortadaki sürüklenince parça paralel kayar; ok tuşları 5 cm, Shift ile 1 cm.
  function tutKimlik(pl) { if (CAD.otoSec && CAD.otoSec.plan !== pl.id) CAD.otoSec = null; return CAD.otoSec ? CAD.otoSec.no : null; }
  // v249 (kullanıcı kararı): yalnız tıklanan hat seçilir ve kayar, linyenin öbür kolları gelmez
  function tutYol(l) { var X = linM(), Y = X.yolla(X.parcalar(l)), w = CAD.otoSec && CAD.otoSec.w, en = null; if (!w) return Y; Y.forEach(function (y) { var d = cadM().polyYakin(y.pts, w).d; if (!en || d < en.d) en = { d: d, y: y }; }); return en ? [en.y] : []; }
  function tutEk() { }   // tutEk.L: seçili hattın prizlerden sonra düz devam eden parçaları
  function tutListe(pl) {
    var C = cadM(), X = linM(), Y = [], B = [], no = null; tutEk.L = []; if (tpAkim() === 'zayif') return [];
    if (CAD.sec.length === 1) { var h = C.hatBul(pl, CAD.sec[0]); if (!h) return []; no = h.linye ? h.linye.no : null; if (!h.lamba && h.linye) tutEk.L = X.duzDevam(pl.cad.hatlar.filter(function (x) { return !x.lamba && x.linye && x.linye.no === no; }), h); [h].forEach(function (x) { if (!x.lamba) Y.push({ hat: x.id, pts: x.pts }); else B.push(belTut(x.id, no, x.pts, x)); }); }
    else { no = tutKimlik(pl); if (no == null) return []; var l = tpLinyeler(pl).filter(function (x) { return x.no === no; })[0]; if (!l) return []; tutYol(l).forEach(function (y) { if (!y.d && CAD.otoSec.w) tutEk.L = X.duzDevam(X.yolla(X.parcalar(l)).filter(function (z) { return !z.d && JSON.stringify(z.pts) !== JSON.stringify(y.pts); }), y); if (!y.d) Y.push({ hat: null, pts: y.pts }); else B.push(belTut(null, no, y.pts, null)); }); }
    var Z = [], K = [];
    Y.forEach(function (y) { for (var i = 1; i < y.pts.length; i++) { var a = y.pts[i - 1], b = y.pts[i], k = Math.abs(a[0] - b[0]) < 0.004 ? 0 : Math.abs(a[1] - b[1]) < 0.004 ? 1 : -1; if (k >= 0) Z.push({ hat: y.hat, i: i, k: k, c: a[k], lo: Math.min(a[1 - k], b[1 - k]), hi: Math.max(a[1 - k], b[1 - k]) }); }
      y.pts.forEach(function (p, j) { if (j && j < y.pts.length - 1) K.push({ tip: 'kose', no: no, hat: y.hat, j: j, p: p.slice() }); }); });
    tutEk.L.forEach(function (e) { [0, 1].forEach(function (k) { if (Math.abs(e.a[k] - e.b[k]) < 0.004) Z.push({ hat: Y[0].hat, i: 0, k: k, c: e.a[k], lo: Math.min(e.a[1 - k], e.b[1 - k]), hi: Math.max(e.a[1 - k], e.b[1 - k]) }); }); });
    for (var dg = true; dg;) { dg = false; for (var m = 0; m < Z.length && !dg; m++) for (var n = m + 1; n < Z.length; n++) { var u = Z[m], v = Z[n]; if (u.k === v.k && Math.abs(u.c - v.c) < 0.004 && u.lo <= v.hi + 0.004 && v.lo <= u.hi + 0.004) { u.lo = Math.min(u.lo, v.lo); u.hi = Math.max(u.hi, v.hi); Z.splice(n, 1); dg = true; break; } } }
    var L = Z.map(function (z) { var o = (z.lo + z.hi) / 2; return { tip: 'orta', no: no, hat: z.hat, i: z.i, k: z.k, c: z.c, lo: z.lo, hi: z.hi, p: z.k ? [o, z.c] : [z.c, o] }; }), dpr = window.devicePixelRatio || 1;
    return L.filter(function (z) { return (z.hi - z.lo) * TPV.s > 22 * dpr; }).concat(K, B.filter(function (z) { return z && Math.hypot(z.a[0] - z.b[0], z.a[1] - z.b[1]) * TPV.s > 30 * dpr; }));
  }
  // v245 (kullanıcı kararı): lamba hattının ortasındaki yuvarlak nokta. Yana çekilince hat yay olur, düze yaklaşınca düzelir
  function belTut(id, no, P, h) { var C = cadM(), k = 1; for (var i = 2; i < P.length; i++) if (Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) > Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]) + 1e-9) k = i; var a = P[k - 1], b = P[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!(L > 0.2)) return null; var s = h && h.bel || 0, y = s ? C.belNok(a, b, s, 10)[5] : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return { tip: 'bel', no: no, hat: id, a: a.slice(), b: b.slice(), p: y, s: s }; }
  function belDeger(g, w) { var dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1], L = Math.hypot(dx, dy), s = (-(w[0] - (g.a[0] + g.b[0]) / 2) * dy + (w[1] - (g.a[1] + g.b[1]) / 2) * dx) / L; s = Math.max(-L / 2, Math.min(L / 2, s)); return Math.abs(s) * TPV.s < 7 * (window.devicePixelRatio || 1) ? 0 : Math.round(s * 1000) / 1000; }
  function belUygula(pl, g, v) {
    var C = cadM(), h = g.hat && C.hatBul(pl, g.hat); if (!h) { linM().hepsiniCevir(pl, tpMimari(pl), g.no); var en = null; pl.cad.hatlar.forEach(function (x) { if (!x.lamba || !x.linye || x.linye.no !== g.no) return; [0, 1].forEach(function (t) { var a = x.pts[0], b = x.pts[x.pts.length - 1], u = t ? Math.hypot(a[0] - g.b[0], a[1] - g.b[1]) + Math.hypot(b[0] - g.a[0], b[1] - g.a[1]) : Math.hypot(a[0] - g.a[0], a[1] - g.a[1]) + Math.hypot(b[0] - g.b[0], b[1] - g.b[1]); if (u < 0.6 && (!en || u < en.u)) en = { u: u, h: x, t: t }; }); }); if (!en) return { ok: false, msg: 'Lamba hattı bulunamadı' }; h = en.h; if (en.t) v = -v; }
    if (v) h.bel = v; else delete h.bel; return { ok: true, hat: h.id };
  }
  // gerçek hat ve parça: sürükleme anında (otomatik linye ise önce bütün linyeler olduğu yerde elle hatta çevrilir)
  function tutUygula(pl, g, v) {
    if (g.tip === 'bel') return belUygula(pl, g, v);
    var X = linM(), C = cadM(), Mi = tpMimari(pl), h = g.hat && C.hatBul(pl, g.hat), i = g.i, j = g.j;
    if (!h) { X.hepsiniCevir(pl, Mi, g.no); pl.cad.hatlar.some(function (x) { if (!x.linye || x.linye.no !== g.no || x.lamba) return false; for (var m = 0; m < x.pts.length; m++) { if (g.tip === 'kose' && m && m < x.pts.length - 1 && Math.hypot(x.pts[m][0] - g.p[0], x.pts[m][1] - g.p[1]) < 0.01) { h = x; j = m; return true; } if (g.tip === 'orta' && m && Math.abs(x.pts[m][g.k] - g.c) < 0.006 && Math.abs(x.pts[m - 1][g.k] - g.c) < 0.006 && Math.min(x.pts[m][1 - g.k], x.pts[m - 1][1 - g.k]) >= g.lo - 0.02 && Math.max(x.pts[m][1 - g.k], x.pts[m - 1][1 - g.k]) <= g.hi + 0.02) { h = x; i = m; return true; } } return false; }); }
    if (!h) return { ok: false, msg: 'Parça bulunamadı' }; var r = g.tip === 'orta' ? X.parcaTasi(pl, h.id, i, v, 1) : X.koseTasi(pl, h.id, j, v, 1); r.hat = h.id; return r;
  }
  window.__tpHayal = function () { return TPV.hayal; };   // test
  window.__tutSay = function () { var o = {}; tutListe(tpPlan()).forEach(function (z) { o[z.hat] = 1; }); return Object.keys(o); }; window.__tutOrta = function () { return tutListe(tpPlan()).filter(function (z) { return z.tip === 'orta'; }).map(function (z) { return z.p; }); };   // test
  function tutBas(pl, w) {
    var d = 9 * (window.devicePixelRatio || 1) / TPV.s, en = null; tutListe(pl).forEach(function (g) { var u = Math.hypot(g.p[0] - w[0], g.p[1] - w[1]); if (u <= d && (!en || u < en.u)) en = { u: u, g: g }; }); if (!en) return false;
    CAD.tut = en.g; CAD.surukle = { tip: 'tut', g: en.g, ilk: w, oynadi: false, v: null, on: null, bas: null }; TPV.sec = null; TPV.secler = []; tpKomut(en.g.tip === 'bel' ? 'Yana çekin: lamba hattı yay olur · ortaya getirince düzelir' : en.g.tip === 'orta' ? 'Sürükleyin: parça paralel kayar · ok tuşları 5 cm, Shift ile 1 cm' : 'Sürükleyin: köşe taşınır, açı 90° kalır'); tpCiz(); return true;
  }
  function tutHareket(pl, w) {
    var D = CAD.surukle, g = D.g, X = linM(), tol = 7 * (window.devicePixelRatio || 1) / TPV.s; if (!D.oynadi && Math.hypot(w[0] - D.ilk[0], w[1] - D.ilk[1]) * TPV.s < 4 * (window.devicePixelRatio || 1)) return; D.oynadi = true;
    if (!D.bas) { var kp = Object.assign({}, pl, { semboller: JSON.parse(JSON.stringify(pl.semboller)), cad: pl.cad ? JSON.parse(JSON.stringify(pl.cad)) : undefined, pano: pl.pano ? JSON.parse(JSON.stringify(pl.pano)) : null }); if (!g.hat) X.hepsiniCevir(kp, tpMimari(pl), g.no); D.bas = kp; }
    var yk = function (k, lo, hi) { return X.yakala(pl, tpMimari(pl), k, w[k], lo, hi, tol, g.no); }; D.v = g.tip === 'bel' ? belDeger(g, w) : g.tip === 'orta' ? yk(g.k, g.lo, g.hi) : [yk(0, g.p[1] - 0.5, g.p[1] + 0.5), yk(1, g.p[0] - 0.5, g.p[0] + 0.5)];
    var o = Object.assign({}, D.bas, { cad: JSON.parse(JSON.stringify(D.bas.cad)), pano: JSON.parse(JSON.stringify(D.bas.pano)) }); try { D.on = tutUygula(o, g, D.v).ok ? o.cad.hatlar.filter(function (h) { return h.linye ? h.linye.no === g.no : h.id === g.hat; }) : null; } catch (e) { D.on = null; }
    if (g.tip === 'bel') { tpKomut(D.v ? 'Yay: ortadan ' + cadFmt(Math.abs(D.v) * 100, 0) + ' cm' : 'Düz hat'); return; }
    tpKomut(g.tip === 'orta' ? (g.k ? 'Yukarı / aşağı ' : 'Sağa / sola ') + cadFmt((D.v - g.c) * 100, 0) + ' cm' : 'x ' + cadFmt(D.v[0]) + '  y ' + cadFmt(D.v[1]) + ' m');
  }
  function tutKoy(pl, g, v) { geriAdim(); V.kimlikVer(S.P); var r = linDene(pl, function () { return tutUygula(pl, g, v); }); if (!r.ok) { toast(r.msg || 'Parça taşınamadı'); tpCiz(); return; } CAD.otoSec = null; CAD.sec = [r.hat]; cadDeg(); var T = tutListe(pl), en = null; T.forEach(function (z) { if (g.tip === 'bel') { if (z.tip === 'bel' && z.hat === r.hat) en = { d: 0, z: z }; return; } if (z.tip !== g.tip || (z.tip === 'orta' && (z.k !== g.k || Math.abs(z.c - v) > 0.004))) return; var d = z.tip === 'orta' ? Math.abs(z.p[1 - z.k] - g.p[1 - z.k]) : Math.hypot(z.p[0] - v[0], z.p[1] - v[1]); if (!en || d < en.d) en = { d: d, z: z }; }); CAD.tut = en ? en.z : null; tpCiz(); }
  function tutCiz(g, pl, dpr) {
    if (TPV.arac !== 'sec') return; var D = CAD.surukle && CAD.surukle.tip === 'tut' ? CAD.surukle : null, L = tutListe(pl), no = tutKimlik(pl);
    if (no != null && !D) { g.save(); g.strokeStyle = 'rgba(47,111,237,.35)'; g.lineWidth = 9 * dpr; g.lineCap = 'round'; var l = tpLinyeler(pl).filter(function (x) { return x.no === no; })[0]; if (l) tutYol(l).forEach(function (y) { g.beginPath(); y.pts.forEach(function (p, i) { var a = tpEk(p[0], p[1]); if (i) g.lineTo(a[0], a[1]); else g.moveTo(a[0], a[1]); }); g.stroke(); }); g.restore(); }
    if (!D && tutEk.L.length) { g.save(); g.strokeStyle = 'rgba(47,111,237,.35)'; g.lineWidth = 9 * dpr; tutEk.L.forEach(function (z) { var a = tpEk(z.a[0], z.a[1]), b = tpEk(z.b[0], z.b[1]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }); g.restore(); }
    if (D && D.on) { g.save(); g.strokeStyle = '#e8590c'; g.lineWidth = 2.2 * dpr; g.setLineDash([7 * dpr, 4 * dpr]); D.on.forEach(function (h) { g.beginPath(); cadM().gorPts(h).forEach(function (p, i) { var e = tpEk(p[0], p[1]); if (i) g.lineTo(e[0], e[1]); else g.moveTo(e[0], e[1]); }); g.stroke(); }); g.restore(); return; }
    L.forEach(function (z) { var e = tpEk(z.p[0], z.p[1]), s = CAD.tut && z.tip === CAD.tut.tip && Math.hypot(z.p[0] - CAD.tut.p[0], z.p[1] - CAD.tut.p[1]) < 0.006; if (z.tip === 'bel') { g.fillStyle = s ? '#e8590c' : '#1c7ed6'; g.strokeStyle = '#fff'; g.lineWidth = 1.5 * dpr; g.beginPath(); g.arc(e[0], e[1], 6 * dpr, 0, 7); g.fill(); g.stroke(); return; } var w = z.tip === 'orta' ? (z.k ? [9, 3.5] : [3.5, 9]) : [4.5, 4.5]; g.fillStyle = s ? '#e8590c' : '#1c7ed6'; g.strokeStyle = '#fff'; g.lineWidth = 1 * dpr; g.beginPath(); g.rect(e[0] - w[0] * dpr, e[1] - w[1] * dpr, 2 * w[0] * dpr, 2 * w[1] * dpr); g.fill(); g.stroke(); });
  }
  function tutPanel(pl) { var no = tutKimlik(pl); return no == null ? '' : '<div class="agb-arac" style="margin-top:8px"><b>Linye L' + no + '</b><span class="note" style="margin:0">Ortadaki mavi tutamacı sürükleyin: parça paralel kayar. Köşedeki tutamaç köşeyi taşır. Lamba hattının ortasındaki noktayı yana çekin: hat yay olur.</span></div>' + linBirSec(pl, no) + linBilgiHtml(pl, no); }
  document.addEventListener('keydown', function (e) {
    if (S.sekme !== 'tplan' || TPV.arac !== 'sec' || !CAD.tut || CAD.tut.tip !== 'orta' || e.ctrlKey || e.metaKey || !/^Arrow/.test(e.key) || /INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '')) return; var pl = tpPlan(), g = CAD.tut, yon = { ArrowUp: [1, 1], ArrowDown: [1, -1], ArrowRight: [0, 1], ArrowLeft: [0, -1] }[e.key];
    if (!pl || yon[0] !== g.k || !tutListe(pl).some(function (z) { return z.tip === 'orta' && Math.hypot(z.p[0] - g.p[0], z.p[1] - g.p[1]) < 0.006; })) return; e.preventDefault(); e.stopPropagation(); tutKoy(pl, g, Math.round((g.c + yon[1] * (e.shiftKey ? 0.01 : 0.05)) * 1000) / 1000);
  }, true);
