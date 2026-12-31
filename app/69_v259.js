  // ------------------------------------------------------------ v259: deneme agent'ının altı çizim bulgusu ve iki gece önerisi (kullanıcı onayı 31.12.2026)
  // ---- 1) hat çizilirken Geri al yalnız son noktayı alır, Yinele geri koyar
  function nokListe() { return S.sekme !== 'tplan' ? null : TPV.arac === 'cad_cizim' && CAD.cizim ? CAD.cizim.pts : TPV.arac === 'cad_t' && CAD.t ? CAD.t.pts : null; }
  function nokVar() { var L = nokListe(); return !!(L && L.length); }
  function nokYaz(m) { CAD.par = null; var L = nokListe(); cadBilgi(m + (L && L.length ? ' · ' + L.length + ' nokta kaldı' : TPV.arac === 'cad_t' ? ' · dal köşesine tıklayın' : ' · ilk noktaya tıklayın')); geriDugme(); tpCiz(); }
  function nokGeri() { if (!nokVar()) return false; (CAD.nokIleri = CAD.nokIleri || []).push(nokListe().pop()); if (CAD.cizim && !CAD.cizim.pts.length) CAD.cizim = null; nokYaz('Son nokta geri alındı'); return true; }
  function nokIleri() {
    if (!(CAD.nokIleri || []).length || S.sekme !== 'tplan' || TPV.arac !== 'cad_cizim' && !(TPV.arac === 'cad_t' && CAD.t)) { CAD.nokIleri = []; return false; }
    if (TPV.arac === 'cad_cizim' && !CAD.cizim) CAD.cizim = { pts: [] }; nokListe().push(CAD.nokIleri.pop()); nokYaz('Nokta geri geldi'); return true;
  }
  // ---- 2) fareyle basılan düğme odakta kalmaz: komut harfleri, sayı, Esc ve Enter hemen çizime gider. Tab ile gelinen düğmede Enter düğmeye basar
  document.addEventListener('click', function (e) {
    if (!e.detail || (S.sekme !== 'tplan' && S.sekme !== 'agb')) return; var b = e.target && e.target.closest && e.target.closest('button, summary'); if (!b || b.closest('dialog, .pencere') || !b.closest('#tpCizim, .agb-arac, .agb-cizim, #agbSvg, .bar')) return;
    setTimeout(function () { var a = document.activeElement; if (a && /^(BUTTON|SUMMARY)$/.test(a.tagName) && !a.closest('dialog, .pencere')) a.blur(); }, 0);
  });
  // ---- 3) Ctrl+C / Ctrl+V: semboller ve aralarındaki hatlar; başka plana da. Ctrl+Shift+V: aynı koordinata
  function tkKaynak(pl) { V.kimlikVer(S.P); var K = tkM().kaynak(pl, (TPV.secler || []).map(function (i) { return pl.semboller[i]; }).filter(Boolean), CAD.sec); Object.defineProperty(K, 'Mi', { value: tpMimari(pl), enumerable: false }); if (!linElle(pl)) K.uy = {}; return K; }
  function panoAl() {
    var pl = tpPlan(); if (!pl) return false; if (!(TPV.secler || []).length && typeof TPV.sec === 'number') { TPV.secler = [TPV.sec]; TPV.sec = null; } if (!(TPV.secler || []).length) return false;
    var K = tkKaynak(pl), H = CAD.sec.slice(); CAD.kopya = { plan: pl.id, kay: K, S: K.S, zayif: tpAkim() === 'zayif', nh: H.length }; tpSecPanel(); tpSecAracYenile(); tpCiz();
    toast(K.S.length + ' sembol' + (K.hatlar.length && linElle(pl) ? ', ' + K.hatlar.length + ' hat' : '') + ' alındı · Ctrl+V: tıkladığınız yere, Ctrl+Shift+V: aynı yerine (başka katta da)'); return true;
  }
  function panoKoy(ayni) {
    var pl = tpPlan(), P = CAD.kopya; if (!pl || !P) return false; tpAkimSec(P.zayif ? 'zayif' : 'kuvvet'); TPV.secler = []; TPV.sec = null; CAD.sec = []; tpArac('cad_copy');
    var a = [P.S[0].x, P.S[0].y]; CAD.hareket = { a: a, b: a, S: JSON.parse(JSON.stringify(P.S)), hat: P.kay.hatlar.map(function (h) { return h.id; }), kay: P.kay, oto: null, pn: null, yol: linElle(pl) ? P.kay.hatlar.map(function (h) { return h.pts; }) : [] };
    if (!ayni) { cadBilgi('Yapıştır: ' + P.S.length + ' sembolün yerine tıklayın, her tıklama bir kopya · Esc: bitir'); if (TPV.fare) tkOnizle(pl, tpDun(TPV.fare[0], TPV.fare[1]), { p: tpDun(TPV.fare[0], TPV.fare[1]) }); tpCiz(); return true; }
    var Mi = tpMimari(pl); if (Mi && P.S.every(function (q) { return q.x < 0 || q.y < 0 || q.x > Mi.W || q.y > Mi.H; })) { tpArac('sec'); toast('Bu yerler bu planın dışında kalıyor; Ctrl+V ile tıklayarak koyun'); return true; }
    geriAdim(); tkKopya(pl, CAD.hareket, tkYerler(pl, a, a, false), 0, 0); tpArac('sec'); return true;
  }
  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || S.sekme !== 'tplan' || !$('#tpTuval') || document.querySelector('dialog[open]')) return; var k = e.key.toLowerCase(); if (k !== 'c' && k !== 'v') return; var t = document.activeElement; if (t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable)) return;
    if (k === 'c') { var m = window.getSelection && String(window.getSelection()); if (m || e.shiftKey) return; if (panoAl()) e.preventDefault(); return; } if (panoKoy(e.shiftKey)) e.preventDefault();
  });
  // ---- 4) hat ve armatür yazısını sürükleyerek taşıma. Çift tık: programın seçtiği yer
  function ytKutu(e) {   // yazının ekrandaki dört köşesi değil, dünya koordinatında yerel kutusu: { x, y (sol alt), w, h, rot }
    var h = Math.max(e.h, (e.yz ? 0 : 9 * (window.devicePixelRatio || 1)) / (1.38 * TPV.s)), w = e.s.length * h * 0.74; return e.rot ? { x: e.x, y: e.y, w: w, h: h, rot: e.rot } : { x: (e.al === 'c' ? e.cx - w / 2 : e.x), y: e.y, w: w, h: h, rot: 0 };
  }
  function ytIc(e, w) { var k = ytKutu(e), a = k.rot * Math.PI / 180, dx = w[0] - k.x, dy = w[1] - k.y, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a), p = 2 * (window.devicePixelRatio || 1) / TPV.s; return u > -p && u < k.w + p && v > -k.h * 0.15 - p && v < k.h * 1.05 + p; }
  function ytGor(e) { return !(e.yz && e.h * TPV.s * 1.38 < 6 * (window.devicePixelRatio || 1)); }
  function ytBul(w) { return (TPV.yaziE || []).filter(function (e) { return ytGor(e) && ytIc(e, w); })[0] || null; }
  function ytMerkez(L) { var t = L.map(function (e) { var w = e.s.length * e.h * 0.62, k = { x: e.rot || e.al !== 'c' ? e.x : e.cx - w / 2, y: e.y, w: w, h: e.h, rot: e.rot || 0 }, a = k.rot * Math.PI / 180; return [k.x + Math.cos(a) * k.w / 2 - Math.sin(a) * k.h / 2, k.y + Math.sin(a) * k.w / 2 + Math.cos(a) * k.h / 2]; }); return [t.reduce(function (s, p) { return s + p[0]; }, 0) / t.length, t.reduce(function (s, p) { return s + p[1]; }, 0) / t.length]; }
  function ytBas(pl, w, p) {
    var dpr = window.devicePixelRatio || 1, e = ytBul(w), i = e ? tpYakin(pl, w, 9 * dpr) : -1; if (!e || i >= 0) return false; if (tutListe(pl).some(function (g) { return Math.hypot(g.p[0] - w[0], g.p[1] - w[1]) * TPV.s < 9 * dpr; })) return false;
    var son = TPV.ytTik; TPV.ytTik = { k: e.yt, t: Date.now() }; if (son && son.k === e.yt && Date.now() - son.t < 450 && (pl.yaziYer || {})[e.yt]) { TPV.ytTik = null; geriAdim(); delete pl.yaziYer[e.yt]; if (!Object.keys(pl.yaziYer).length) delete pl.yaziYer; tpDegisti(); toast('Yazı programın seçtiği yere döndü · Ctrl+Z geri alır'); return true; }
    V.kimlikVer(S.P); CAD.surukle = { tip: 'yazi', k: e.yt, ilk: w, p: p, c: ytMerkez((TPV.yaziE || []).filter(function (z) { return z.yt === e.yt; })), oynadi: false }; return true;
  }
  function ytCek(pl, w) {
    var D = CAD.surukle, dpr = window.devicePixelRatio || 1; if (!D.oynadi) { if (Math.hypot(w[0] - D.ilk[0], w[1] - D.ilk[1]) * TPV.s < 3 * dpr) return; geriAdim(); D.oynadi = true; }
    var c = [D.c[0] + w[0] - D.ilk[0], D.c[1] + w[1] - D.ilk[1]], r = function (v) { return Math.round(v * 1000) / 1000; }, z = null, m = /^t:(.+)$/.exec(D.k); if (m) { var q = pl.semboller.filter(function (s) { return s.id === m[1]; })[0]; if (q) z = { d: [r(c[0] - q.x), r(c[1] - q.y)] }; }
    else { var no = +D.k.split(':')[1], K = window.TuelsanKat; if (!D.P) { var l = null; K.planE(pl, tpMimari(pl), { sz: 0.2, mimari: false, zayif: false, iz: D.iz = {} }); l = (D.iz.L || []).filter(function (x) { return x.no === no; })[0]; D.P = l ? K.hatParca(l, D.k.charAt(0) === 'd') : []; } var n = K.yakinNok(D.P, c); if (n) z = { a: [r(n.p[0]), r(n.p[1])], d: [r(c[0] - n.p[0]), r(c[1] - n.p[1])] }; }
    if (z) { pl.yaziYer = Object.assign({}, pl.yaziYer); pl.yaziYer[D.k] = z; } tpKomut('Yazıyı bırakın: orada kalır · çift tık: eski yerine döner'); tpCizKare();
  }
  function ytBirak(pl, D) {
    if (D.oynadi) { TPV.ytTik = null; tpDegisti(); tpKomut(); return; } var m = /^t:(.+)$/.exec(D.k); TPV.secler = []; tpSecAracYenile();   // sürüklenmediyse yazının ait olduğu armatür ya da hat seçilir
    if (m) { var i = pl.semboller.findIndex(function (q) { return q.id === m[1]; }); if (i >= 0) { TPV.sec = i; CAD.sec = []; CAD.panoSec = null; tpSecPanel(); } } else { var e = { button: 0, shiftKey: false }; TPV.sec = null; CAD.sec = []; if (!cadBas(e, pl, D.ilk, D.p)) tpSecPanel(); } tpCiz();
  }
  function ytCiz(g, E, dpr) {   // üstüne gelinen yazının çerçevesi
    TPV.yaziE = E.filter(function (e) { return e.t === 'T' && e.yt; }); if (TPV.arac !== 'sec' || !TPV.fare || TPV.surukle || TPV.kutu) return; var D = CAD.surukle && CAD.surukle.tip === 'yazi' ? CAD.surukle.k : null; if (CAD.surukle && !D) return; var b = D ? null : ytBul(tpDun(TPV.fare[0], TPV.fare[1])), k = D || b && b.yt; if (!k) return;
    g.save(); g.strokeStyle = '#2f6fed'; g.lineWidth = 1.2 * dpr; g.setLineDash([3 * dpr, 2 * dpr]); TPV.yaziE.forEach(function (e) { if (e.yt !== k || !ytGor(e)) return; var z = ytKutu(e), a = z.rot * Math.PI / 180, P = [[0, -z.h * 0.12], [z.w, -z.h * 0.12], [z.w, z.h * 1.02], [0, z.h * 1.02]]; g.beginPath(); P.forEach(function (q, i) { var s = tpEk(z.x + q[0] * Math.cos(a) - q[1] * Math.sin(a), z.y + q[0] * Math.sin(a) + q[1] * Math.cos(a)); if (i) g.lineTo(s[0], s[1]); else g.moveTo(s[0], s[1]); }); g.closePath(); g.stroke(); }); g.restore();
  }
  // ---- 5) duvar sembolünü koyarken / sürüklerken köşeye (kapı kenarına) uzaklık; sayı + Enter tam o uzaklığa koyar
  function olSembol(pl) { if (TPV.hayal && window.TuelsanKat.TUR[TPV.arac] && TPV.arac !== 'pano' && TPV.hayal.r != null) return TPV.hayal; var D = TPV.surukle; if (D && D.tip === 'sembol' && D.oynadi && pl) { var q = pl.semboller[D.i]; return q && q.r != null ? q : null; } return null; }
  function olBak(pl) { var q = pl && olSembol(pl), Mi = q && tpMimari(pl); return Mi ? tkM().duvarOlcu(Mi, q) : null; }
  function olVar() { return !!(S.sekme === 'tplan' && TPV.hayal && window.TuelsanKat.TUR[TPV.arac] && TPV.hayal.r != null && olBak(tpPlan())); }
  function olKoy(pl, m) {
    var v = parseFloat(String(m).replace(',', '.')), o = olBak(pl); if (!(v >= 0) || !o) { toast('Köşeden uzaklığı metre olarak yazın: 0,3'); return; } if (v > o.L + 0.001) { toast('Bu duvar ' + cadFmt(o.L) + ' m; daha kısa bir uzaklık yazın'); return; }
    var q = { t: TPV.arac, x: Math.round((o.e[0] + o.u[0] * v) * 1000) / 1000, y: Math.round((o.e[1] + o.u[1] * v) * 1000) / 1000, r: TPV.hayal.r }; if (pl.semboller.some(function (z) { return Math.hypot(z.x - q.x, z.y - q.y) < 0.05; })) { toast('Orada zaten sembol var'); return; }
    geriAdim(); TPV.simP = null; TPV.armP = null; if (window.TuelsanKat.TUR[TPV.arac].g !== 'zayif') q.l = tpLinyeSec(pl, TPV.arac); pl.semboller.push(q); linYeni(pl, q); tpDegisti(); toast('Köşeden ' + cadFmt(v) + ' m uzağa kondu');
  }
  function olCiz(g, pl, dpr) {
    var o = olBak(pl), q = o && olSembol(pl); if (!o) return; var n = [Math.cos(q.r * Math.PI / 180), Math.sin(q.r * Math.PI / 180)], k = 26 * dpr / TPV.s, P = function (p, v) { return tpEk(p[0] + n[0] * v, p[1] + n[1] * v); }, a = P(o.e, k), b = P([o.e[0] + o.u[0] * o.d, o.e[1] + o.u[1] * o.d], k), a0 = P(o.e, 0), b0 = P([o.e[0] + o.u[0] * o.d, o.e[1] + o.u[1] * o.d], 0), m = cadFmt(o.d) + ' m';
    g.save(); g.strokeStyle = g.fillStyle = '#0b7285'; g.lineWidth = dpr; g.globalAlpha = 0.85; g.beginPath(); [[a0, a], [b0, b], [a, b]].forEach(function (s) { g.moveTo(s[0][0], s[0][1]); g.lineTo(s[1][0], s[1][1]); }); g.stroke(); g.font = '600 ' + 12 * dpr + 'px Inter, system-ui, sans-serif'; var w = g.measureText(m).width + 8 * dpr, c = P([o.e[0] + o.u[0] * o.d / 2, o.e[1] + o.u[1] * o.d / 2], k + 13 * dpr / TPV.s); if (Math.abs(n[0]) > 0.7) c = [c[0] + (n[0] > 0 ? 1 : -1) * (w / 2 - 8 * dpr), c[1]]; g.globalAlpha = 0.9; g.fillStyle = '#fff'; g.fillRect(c[0] - w / 2, c[1] - 8 * dpr, w, 16 * dpr); g.fillStyle = '#0b7285'; g.textAlign = 'center'; g.fillText(m, c[0], c[1] + 4 * dpr); g.restore();
  }
  window.__tpYazi = function (re) { var r = new RegExp(re); return (TPV.yaziE || []).filter(function (e) { return r.test(e.s); }).map(function (e) { var m = ytMerkez([e]); return { s: e.s, yt: e.yt, x: m[0], y: m[1] }; }); };   // otomatik testler
