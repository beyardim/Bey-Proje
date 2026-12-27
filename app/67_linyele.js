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
      '<button type="button" class="btn sm lin-say" id="linSay" data-act="linGoster" title="Linyesiz sembolleri seçer" hidden></button>';
  }
  function linTazele() {
    var pl = tpPlan(), b = $('#linSay'), n = linSay(pl); if (!b) return; b.hidden = !n || tpAkim() === 'zayif'; b.textContent = 'Linyesiz: ' + n;
    var s = $('#tpLinyeSec'); if (s && s.options[0]) s.options[0].textContent = linElle(pl) ? 'Linyesiz (sonra bağlanır)' : 'Oto (türe göre)';
  }
  // yeni konan sembol: seçilen linye elle çizilmişse hatta da bağlanır
  function linYeni(pl, q) { if (q.l == null) { delete q.l; return; } if (!linM().manuelMi(pl, q.l) || !(pl.cad.hatlar.some(function (h) { return h.linye && h.linye.no === q.l && h.linye.kitap; }))) return; var no = q.l; V.kimlikVer(S.P); linSonuc(linM().tikla(pl, tpMimari(pl), [q], no)); }
  function linSonuc(r) { toast((r.ok ? 'L' + r.no + (r.yeni ? ' oluşturuldu' : '') + (r.say ? ': ' + r.say + ' sembol' + (r.ek ? ' ve ' + r.ek + ' anahtar' : '') : r.sembol ? ': ' + r.sembol + ' sembol bağlandı' : ' hattı eklendi') : r.msg) + ((r.uyari || []).length ? ' · Dikkat: ' + r.uyari.join('; ') : '')); }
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
    geriIzle(); var r = linDene(pl, function () { return linM().tikla(pl, tpMimari(pl), S0, L.no); }); linSonuc(r); if (r.ok) TPV.lin = { ids: [], no: null }; tpDegisti(); tpKomut();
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

  // ---- "Hat çiz" bitince: çizgi düzeltilir, değdiği semboller, pano ve hatla birleştirilir. false: olduğu gibi çizim olarak eklenir
  function linDuzelt(pl) { return pl.hatDuzelt !== false && tpAkim() !== 'zayif'; }
  function linCizimBitir(pl, pts) {
    if (!linDuzelt(pl)) return false; V.kimlikVer(S.P); var r = linDene(pl, function () { return linM().cizimUygula(pl, tpMimari(pl), pts, { tol: linTol() }); });
    if (r.serbest) return false; linSonuc(r); CAD.cizim = null; CAD.sec = []; TPV.sec = null; cadBilgi(r.ok ? 'L' + r.no + ' bağlandı · yeni hat için tıklayın' : r.msg); cadDeg(); return true;
  }
  function linHatSil(pl, idler) { var C = cadM(); return idler.some(function (id) { var h = C.hatBul(pl, id); return h && h.linye && h.linye.kitap; }) ? linM().hatSil(pl, idler) : C.sil(pl, idler); }

  // ---- otomatik linyele: linyesiz varsa yalnız onlar; yoksa kullanıcının verdikleri korunur
  function linOto() {
    var pl = tpPlan(); if (!pl) return; var X = linM(), S1 = pl.semboller.filter(X.linyelenir), n0 = linSay(pl), el = S1.some(function (q) { return q.lel || (typeof q.l === 'number' && X.manuelMi(pl, q.l)); }); geriIzle(); V.kimlikVer(S.P);
    if (n0 && (n0 < S1.length || linElle(pl)) || el) { var n = X.otomatik(pl, tpMimari(pl), linSec(), !linElle(pl)); toast(n ? n + ' sembol linyelendi; sizin linyeledikleriniz aynı kaldı' : 'Linyesiz sembol yok'); }
    else if (linElle(pl)) toast('Linyesiz sembol yok'); else { tpOtoTamam(pl); tpOtoLinye(pl); }
    TPV.linye = 'oto'; kaydetPlanla(); render();
  }
  // ---- çıktı öncesi: linyesiz sembol sessizce geçmesin
  function linPaftaSor(act) {
    var L = tpVeri().planlar.map(function (p) { return [p, linSay(p)]; }).filter(function (x) { return x[1]; }), im = act + L.map(function (x) { return x[0].id + x[1]; }).join(); if (!L.length || TPV.linOnay === im) return true; TPV.linBekle = { act: act, im: im };
    pencere('<h3>Linyesiz sembol var</h3><p class="note">' + L.map(function (x) { return '<b>' + esc(x[0].ad) + '</b>: ' + x[1] + ' sembol'; }).join('<br>') + '</p><p class="note">Bu sembollerin hattı çizilmez, yükleme tablosuna ve icmale de girmezler.</p><div class="pencere-alt"><button type="button" class="btn" data-act="pencereKapat">Vazgeç</button><button type="button" class="btn pri" data-act="linYine">Yine de indir</button></div>'); return false;
  }
  function linAct(act, b) {
    var pl = tpPlan(); if (!pl) return;
    if (act === 'linMod') { var e = b.dataset.m === 'elle'; if (e === linElle(pl)) return; geriIzle(); if (e) pl.linyeleme = 'elle'; else delete pl.linyeleme; TPV.linye = 'oto'; main.querySelectorAll('[data-act=linMod]').forEach(function (x) { var s = (x.dataset.m === 'elle') === e; x.classList.toggle('pri', s); x.classList.toggle('ikincil', !s); x.setAttribute('aria-pressed', String(s)); }); var s0 = $('#tpLinyeSec'); if (s0) s0.value = 'oto'; tpDegisti(); toast(e ? 'Yeni semboller linyesiz konacak. Şimdiki linyeler değişmedi' : 'Yeni semboller hemen linyelenecek' + (linSay(pl) ? '. Bekleyen ' + linSay(pl) + ' linyesiz sembol için "Otomatik linyele"ye basın' : '')); return; }
    if (act === 'linGoster') { tpArac('sec'); var X = linM(), L = X.linyesizler(pl); TPV.sec = null; TPV.secler = L.map(function (q) { return pl.semboller.indexOf(q); }); tpSecAracYenile(); tpSecPanel(); tpCiz(); return; }
    if (act === 'linBitir') { linBitir(); return; } if (act === 'linTemizle') { TPV.lin = { ids: [], no: null }; linPanelYaz(); tpKomut(); tpCiz(); return; }
    if (act === 'linSecim') { V.kimlikVer(S.P); TPV.lin = { ids: (TPV.secler || []).map(function (i) { return pl.semboller[i]; }).filter(function (q) { return q && linM().linyelenir(q); }).map(function (q) { return q.id; }), no: null }; var n = TPV.lin; TPV.secler = []; tpSecAracYenile(); tpArac('linyele'); TPV.lin = n; linPanelYaz(); tpCiz(); return; }
    if (act === 'linYine') { var B = TPV.linBekle; if (!B) return; TPV.linOnay = B.im; pencereKapat(); if (B.act === 'tpPdf') tpPdf(); else tpDxf(); }
  }
  document.addEventListener('keydown', function (e) {
    if (S.sekme !== 'tplan' || TPV.arac !== 'linyele' || e.ctrlKey || e.metaKey || /INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '')) return;
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); linBitir(); } else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); e.stopPropagation(); if (TPV.lin && TPV.lin.ids.length) { TPV.lin.ids.pop(); linPanelYaz(); tpKomut(); tpCiz(); } }
  }, true);
