  // ------------------------------------------------------------ KOLON ŞEMASI
  function semaEleman() { return window.TuelsanSema.semaCiz(S.P, S.R); }
  // v229: kolon şemasında ortak tesisat: acil aydınlatma, merdiven otomatiği, asansör kuyu aydınlatması
  function ortakHtml() {
    var SM = window.TuelsanSema, o = SM.ortakTesisat(S.P, S.R), O = S.P.ortakTes || {}, y = 'ortakTes.', T3 = SM.ORTAK_TES, kuyu = O.kuyu === 'Var'; if (!o.katlar.length) return '';
    var gz = function (k, t, i) { var yol = y + 'kat.' + k.no + '.' + t[0], v = ((O.kat || {})[k.no] || {})[t[0]], ph = t[0] === 'kuyu' ? 1 : k.plan[t[0]]; return '<td class="n"><input class="num" style="width:4.5em" inputmode="numeric" data-bind="' + yol + '" value="' + esc(v == null ? '' : v) + '" placeholder="' + ph + '" aria-label="' + esc(k.ad + ', ' + t[1]) + '"' + (t[0] === 'kuyu' && !kuyu ? ' disabled' : '') + '></td>'; };
    return '<details class="panel" id="ortakPanel" style="margin-top:14px"' + (S.ortakAcik ? ' open' : '') + '><summary><h3 style="display:inline">Ortak tesisat</h3> <span class="note" id="ortakOzet">' + esc(ortakOzet(o)) + '</span></summary>' +
      '<div class="fields" style="margin-top:10px">' + alan('Asansör kuyu aydınlatması', y + 'kuyu', { secenek: [['', 'Yok'], ['Var', 'Var']] }) + alan('Yükleme tablosuna ekle', y + 'yuk', { secenek: [['', 'Evet'], ['Hayır', 'Hayır']] }) + alan('Acil armatür gücü (W)', y + 'acilW', { num: 1, ph: T3[0][2] }) + alan('Merdiven armatürü gücü (W)', y + 'merdivenW', { num: 1, ph: T3[1][2] }) + alan('Kuyu armatürü gücü (W)', y + 'kuyuW', { num: 1, ph: T3[2][2] }) + '</div>' +
      '<div class="scroll" style="margin-top:10px"><table><thead><tr><th>Kat</th><th class="n">Acil aydınlatma</th><th class="n">Merdiven</th><th class="n">Asansör kuyusu</th></tr></thead><tbody>' + o.katlar.slice().reverse().map(function (k) { return '<tr><td><b>' + esc(k.ad) + '</b></td>' + T3.map(function (t, i) { return gz(k, t, i); }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
      '<p class="note" id="ortakNot" style="margin:8px 0 0">' + ortakNot(o) + '</p></details>';
  }
  // v230: ortak tesisatın gücü ortak alan panosunun yükleme tablosuna linye olarak yazılır (linyede en çok 9 sorti) ve sayılar değişince güncellenir.
  // Kullanıcının kendi yazdığı aynı işlevdeki satır varsa ikinci kez eklenmez. Eski projeler, ortak tesisat girilmedikçe değişmez.
  var ORTAK_YUK = { acil: ['Acil aydınlatma', /acil/i], merdiven: ['Merdiven aydınlatması', /merdiven|ayd[ıi]nlatma/i], kuyu: ['Kuyu aydınlatması', /kuyu/i] };
  function ortakYuk() {
    var P = S.P, O = P.ortakTes, var0 = function (a) { return (a.hatlar || []).some(function (h) { return h.ortakTes; }); }, eski = (P.aboneler || []).some(var0); S.ortakVar = {}; if (!O && !eski && !((P.tplan || {}).planlar || []).some(function (pl) { return (pl.semboller || []).some(function (q) { return q.t === 'acil'; }); })) return false;
    var o = window.TuelsanSema.ortakTesisat(P, S.R), hedef = o.iA >= 0 ? P.aboneler[o.iA] : null, iz = function () { return JSON.stringify((P.aboneler || []).map(function (a) { return (a.hatlar || []).filter(function (h) { return h.ortakTes; }).map(function (h) { return [a.uid, h.ortakTes, h.adet, h.guc]; }); })); }, once = iz();
    (P.aboneler || []).forEach(function (a) { if (a !== hedef && var0(a)) a.hatlar = a.hatlar.filter(function (h) { return !h.ortakTes; }); });
    if (hedef) o.hepsi.forEach(function (t) {
      var L = hedef.hatlar = hedef.hatlar || [], B = ORTAK_YUK[t.k], n = (O || {}).yuk === 'Hayır' ? 0 : t.yukN || 0; if (n && L.some(function (h) { return !h.ortakTes && B[1].test(h.aciklama || '') && !(t.k === 'merdiven' && /acil|kuyu/i.test(h.aciklama)); })) { S.ortakVar[t.k] = 1; n = 0; }
      var kac = Math.ceil(n / 9), M = L.filter(function (h) { return h.ortakTes === t.k; }); M.slice(kac).forEach(function (h) { L.splice(L.indexOf(h), 1); });
      for (var i = 0, kal = n; i < kac; i++) { var q = Math.ceil(kal / (kac - i)), h = M[i]; kal -= q; if (!h) { h = hat(B[0], '', ''); h.ortakTes = t.k; h.uid = V.kimlik('h'); L.push(h); } h.adet = String(q); h.guc = String(Math.round(q * t.W * 10) / 10); }
    });
    return iz() !== once;
  }
  function ortakPanoEkle() { S.P.aboneler = S.P.aboneler || []; S.P.aboneler.push({ uid: V.kimlik('a'), ad: 'GENEL AYD.', durum: 'Yeni', cins: 'M.OTO', kat: '', kolonMesafe: '', sayacTipi: '', sigorta: '', kesit: '', kablo: '', hatlar: [] }); S.P.ortakTes = S.P.ortakTes || {}; }
  function ortakOzet(o) { return o.tes.length ? o.tes.map(function (t) { return t.n + ' ' + { acil: 'acil', merdiven: 'merdiven', kuyu: 'kuyu' }[t.k] + ' armatürü'; }).join(', ') : 'şemada yok'; }
  function ortakNot(o) { return 'Soluk sayılar tesisat planından gelir; yazdığınız sayı onun yerine geçer. Sigorta 1x10 A ve kablo 3x1,5 mm² varsayımdır. ' + ortakYukNot(o) + (o.dis.length ? ' Kolon şemasında katı bulunmayan plan: ' + esc(o.dis.join(', ')) + '.' : ''); }
  function ortakYukNot(o) {
    if (!o.tes.length) return ''; if (!o.panoVar) return '<b>Ortak alan abonesi yok, güç hiçbir panoya eklenmedi.</b> <button type="button" class="btn sm" data-act="ortakPano">Ortak alan panosu ekle</button>'; if ((S.P.ortakTes || {}).yuk === 'Hayır') return 'Güç yükleme tablosuna eklenmiyor.';
    var L = (S.P.aboneler[o.iA].hatlar || []).filter(function (h) { return h.ortakTes; }), W = L.reduce(function (t, h) { return t + (+h.guc || 0); }, 0), v = Object.keys(S.ortakVar || {}); return (L.length ? '<b>' + esc(S.P.aboneler[o.iA].ad || 'Ortak alan') + ' yükleme tablosunda: ' + L.length + ' linye, ' + sayi(W) + ' W.</b>' : '') + (o.hepsi[1].n > o.hepsi[1].yukN ? ' Planda çizili merdiven lambaları kendi linyesinde sayılır.' : '') + (v.length ? ' ' + v.map(function (k) { return ORTAK_YUK[k][0]; }).join(', ') + ': tabloda sizin yazdığınız satır var, ikinci kez eklenmedi.' : '');
  }
  function ortakYenile() {
    var o = window.TuelsanSema.ortakTesisat(S.P, S.R), z = $('#ortakOzet'), n = $('#ortakNot'), k = $('#semaKap'), ku = (S.P.ortakTes || {}).kuyu === 'Var'; if (z) z.textContent = ortakOzet(o); if (n) n.innerHTML = ortakNot(o); if (k) k.innerHTML = zoomHtml(window.TuelsanSema.svg(semaEleman()), true); main.querySelectorAll('#ortakPanel [data-bind$=".kuyu"]').forEach(function (e) { if (e.tagName === 'INPUT') e.disabled = !ku; });
  }
  function renderSema() {
    var R = S.R; if (!R) return;
    var h = '<h2>Kolon şeması</h2><p class="lead">Enerji girişi, ana kompakt ve kaçak akım koruma, sayaç panosu barası (S.D.), sayaç öncesi sigortalar ve sayaçlar, kolon hatları ve iki yanda daire panoları. Üç fazlı sigortada üç çizik, monofazede bir çizik. Değerler icmalden gelir.</p><div class="row" style="margin-bottom:12px"><span class="spacer"></span>' +
      '<button class="btn sm" data-act="semaDxf" type="button">DXF indir (.zip)</button><button class="btn sm" data-act="semaPdf" type="button">PDF indir</button></div>' +
      '<div id="semaKap">' + tembel(function () { return zoomHtml(window.TuelsanSema.svg(semaEleman()), true); }, 480) + '</div>' + ortakHtml()   /* v164: kolon şeması ekrana sığar */ +
      '<p class="note" style="margin-top:8px">DXF katmanları: SEMA_HAT, SEMA_SEMBOL, SEMA_KORUMA, SEMA_PE, SEMA_TOPRAK, SEMA_YAZI, SEMA_ETIKET, SEMA_FAZ, SEMA_BASLIK. Abonelerin ilk yarısı sola, kalanı sağa dizilir. Topraklama bilgileri Proje sekmesinden değiştirilir. Araç şarj üniteleri daire panosundan değil, sayaç çıkışındaki baralı panodan çıkar. Daire panosu girişindeki otomat, sayaç öncesi sigortanın bir alt kademesidir (linye sigortalarından küçük olmaz). Tarayıcı .dxf dosyasını doğrudan indirtmediği için zip içinde gelir.</p>';
    var th = window.TuelsanSema.tekHatlar(S.P, R);
    h += '<section class="panel" style="margin-top:20px"><h3>Daire panosu tek hat şemaları</h3>' +
      '<div class="row" style="margin-bottom:10px"><p class="note" style="margin:0;flex:1">Her abone panosu için linyelerden çizilir: kolon girişi, kaçak akım koruma şalteri, bara, linye sigortaları, kesitler ve faz. Linyeleri aynı olan panolar tek şemada gösterilir (' + th.length + ' şema, ' + R.aboneler.length + ' pano). Paftaya da eklenir.</p>' +
      '<button class="btn sm pri" data-act="tekHatDxf" type="button">DXF indir (.zip)</button><button class="btn sm" data-act="tekHatPdf" type="button">PDF indir</button></div>' +
      th.map(function (t) { return '<div class="sema-kutu tekhat" style="margin-bottom:12px">' + window.TuelsanSema.svg(t.E) + '</div>'; }).join('') + '</section>';
    h += '<section class="panel" style="margin-top:20px" id="panoPanel">' + panoIc() + '</section>';
    main.innerHTML = h;
  }
  function panoIc() {
    var A = S.P.ayar || {}, n = S.R.icmal.length;
    return '<h3>Sayaç panosu ön görünüşü (pano detayı)</h3><div class="row" style="margin-bottom:10px"><p class="note" style="margin:0;flex:1 1 320px">SEDAŞ\'ın 01.03.2026 sonrası pano kriterlerine göre: her sayaç bölmesi üç fazlı/kombi sayaç azami ölçüsüne (20 x 28 cm, TEDAŞ-MLZ/2017-062.B) göre 25 x 35 cm, pano derinliği en az 25 cm. 4 ve üzeri sayaçta sayaç sayısı / 11 (yukarı yuvarlanır) kadar Akıllı Sayaç PRO, diğerleri EKO (EPDK Usul ve Esasları). Bölmeler: P60 bara, P150 ana şalter, her sıra için P350 sayaç ve P150 sigorta; yanında daire panolarının modül dizilişi. Paftaya da eklenir.</p>' +
      '<div class="f" style="min-width:150px"><label for="f-ayar-panoSutun">Sütun sayısı</label><select id="f-ayar-panoSutun" data-bind="ayar.panoSutun">' + [['', 'Otomatik']].concat([1, 2, 3, 4, 5, 6].map(function (q) { return [String(q), q + ' sütun']; })).map(function (q) { return '<option value="' + q[0] + '"' + (String(A.panoSutun || '') === q[0] ? ' selected' : '') + '>' + q[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="f" style="min-width:110px"><label for="f-ayar-panoDerinlik">Derinlik (cm)</label><input id="f-ayar-panoDerinlik" data-bind="ayar.panoDerinlik" class="num" inputmode="decimal" placeholder="25 (en az)" value="' + esc(A.panoDerinlik || '') + '"></div>' +
      '<button class="btn sm pri" data-act="panoDxf" type="button">DXF indir (.zip)</button><button class="btn sm" data-act="panoPdf" type="button">PDF indir</button></div>' +
      (n ? '<div id="panoCizim">' + tembel(function () { return zoomHtml(window.TuelsanSema.svg(window.TuelsanSema.panoCiz(S.P, S.R))); }) + '</div>' : '<p class="note">Abone yok.</p>');
  }
  function panoYenile() { var e = $('#panoPanel'); if (e) e.innerHTML = panoIc(); }
  function panoDxf() { dxfKaydet(dosyaAdi('dxf').replace(/\.dxf$/, '') + '_Sayac_Panosu.dxf', dxfUret(window.TuelsanSema.panoCiz(S.P, S.R))); }
  function panoPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var E = window.TuelsanSema.panoCiz(S.P, S.R), b = window.TuelsanSema.sinir(E), dik = (b.y2 - b.y1) > (b.x2 - b.x1) * 1.15;
    var doc = new window.jspdf.jsPDF({ orientation: dik ? 'portrait' : 'landscape', unit: 'mm', format: 'a4' });
    doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
    var W = dik ? 210 : 297, Hh = dik ? 297 : 210; cizPdf(doc, E, W, Hh, 15, 15);
    doc.setFont('TS', 'normal'); doc.setFontSize(8); doc.setTextColor(120); doc.text((S.P.ad || '') + ' · Bey Proje', W - 15, Hh - 8, { align: 'right' });
    dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + '_Sayac_Panosu.pdf', doc.output('arraybuffer'));
  }
  function semaDxf() {
    var E = semaEleman(), Hs = hesapEleman(), bs = window.TuelsanSema.sinir(E), bh = window.TuelsanSema.sinir(Hs);
    var dx = bs.x1 - 25 - bh.x2, dy = bs.y2 - bh.y2;
    Hs.forEach(function (e) {
      if (e.t === 'L') { e.x1 += dx; e.x2 += dx; e.y1 += dy; e.y2 += dy; }
      else if (e.t === 'F') e.p = e.p.map(function (q) { return [q[0] + dx, q[1] + dy]; });
      else { e.x += dx; e.y += dy; if (e.cx != null) e.cx += dx; }
    });
    var veri = dxfUret(E.concat(Hs));
    var ad = dosyaAdi('dxf').replace(/\.dxf$/, '') + '_Kolon_Semasi.dxf';
    dxfKaydet(ad, veri);
  }
  function tekHatDxf() {
    var th = window.TuelsanSema.tekHatlar(S.P, S.R), tum = [], ox = 0;
    th.forEach(function (t) {
      var b = window.TuelsanSema.sinir(t.E), dx = ox - b.x1;
      t.E.forEach(function (e) {
        if (e.t === 'L') { e.x1 += dx; e.x2 += dx; } else if (e.t === 'F') e.p = e.p.map(function (q) { return [q[0] + dx, q[1]]; });
        else { e.x += dx; if (e.cx != null) e.cx += dx; }
      });
      tum = tum.concat(t.E); ox += (b.x2 - b.x1) + 20;
    });
    var ad = dosyaAdi('dxf').replace(/\.dxf$/, '') + '_Tek_Hat_Semalari.dxf';
    dxfKaydet(ad, dxfUret(tum));
  }
  function tekHatPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var th = window.TuelsanSema.tekHatlar(S.P, S.R), doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
    th.forEach(function (t, k) { if (k) doc.addPage('a4', 'landscape'); cizPdf(doc, t.E, 297, 210, 15, 15); });
    dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + '_Tek_Hat_Semalari.pdf', doc.output('arraybuffer'));
  }
  function cizPdf(doc, E, W, Hh, m, ust, birebir) {   // birebir: çizim birimi = mm, sol alt köşe (0,0) sayfanın sol alt köşesi
    var b = window.TuelsanSema.sinir(E);
    var sc = birebir ? 1 : Math.min((W - 2 * m) / (b.x2 - b.x1), (Hh - ust - m - 8) / (b.y2 - b.y1), 3);
    var X = birebir ? function (x) { return x; } : function (x) { return m + (x - b.x1) * sc; }, Y = birebir ? function (y) { return Hh - y; } : function (y) { return ust + (b.y2 - y) * sc; };
    var renk = { AG_KABLO: [215, 150, 0], AG_KOFRE: [0, 135, 170], AG_PARSEL: [20, 140, 50], AG_YOL: [115, 115, 120], SEMA_DOLGU: [226, 231, 240], SEMA_HAT: [20, 25, 35], SEMA_SEMBOL: [20, 25, 35], SEMA_KORUMA: [190, 40, 40], SEMA_PE: [200, 50, 50], SEMA_TOPRAK: [90, 95, 105], SEMA_YAZI: [20, 25, 35], SEMA_ETIKET: [30, 90, 160], SEMA_FAZ: [170, 120, 0], SEMA_CERCEVE: [140, 145, 155], SEMA_BASLIK: [20, 40, 90] };
    var kalinVar = !!((doc.getFontList() || {}).TS || []).some(function (st) { return st === 'bold'; });
    doc.setFont('TS', 'normal'); doc.setLineWidth(0.2);
    E.forEach(function (e) {
      if (e.t === 'T') doc.setFont('TS', kalinVar && (e.k === 'SEMA_TBASLIK' || e.b) ? 'bold' : 'normal');
      var c = e.c ? [parseInt(e.c.slice(1, 3), 16), parseInt(e.c.slice(3, 5), 16), parseInt(e.c.slice(5, 7), 16)] : (renk[e.k] || [0, 0, 0]); doc.setDrawColor(c[0], c[1], c[2]); doc.setTextColor(c[0], c[1], c[2]); doc.setFillColor(c[0], c[1], c[2]);
      doc.setLineDashPattern(e.d ? [1.6, 0.5, 0.2, 0.5] : [], 0);
      if (e.t === 'L') { if (e.lw) doc.setLineWidth(e.lw * sc); doc.line(X(e.x1), Y(e.y1), X(e.x2), Y(e.y2)); if (e.lw) doc.setLineWidth(0.2); }
      else if (e.t === 'R' && e.img) doc.addImage(e.img, 'JPEG', X(e.x), Y(e.y + e.h), e.w * sc, e.h * sc, undefined, 'FAST');
      else if (e.t === 'R') doc.rect(X(e.x), Y(e.y + e.h), e.w * sc, e.h * sc);
      else if (e.t === 'C') doc.circle(X(e.x), Y(e.y), e.r * sc, e.f ? 'F' : 'S');
      else if (e.t === 'F') {
        var q = e.p;
        if (q.length === 4) { doc.triangle(X(q[0][0]), Y(q[0][1]), X(q[1][0]), Y(q[1][1]), X(q[2][0]), Y(q[2][1]), 'F'); doc.triangle(X(q[0][0]), Y(q[0][1]), X(q[2][0]), Y(q[2][1]), X(q[3][0]), Y(q[3][1]), 'F'); }
        else for (var fi = 1; fi + 1 < q.length; fi++) doc.triangle(X(q[0][0]), Y(q[0][1]), X(q[fi][0]), Y(q[fi][1]), X(q[fi + 1][0]), Y(q[fi + 1][1]), 'F');   // v256: çok köşeli dolgu (bağlantı noktası) tam dolar
      }
      else { doc.setFontSize(e.h * sc * 1.38 / 0.3528); if (e.al === 'c' && !e.rot) doc.text(e.s, X(e.cx), Y(e.y), { align: 'center' }); else doc.text(e.s, X(e.x), Y(e.y), e.rot ? { angle: e.rot } : undefined); }
    });
    doc.setLineDashPattern([], 0); doc.setTextColor(0); doc.setDrawColor(0);
  }
  function hesapEleman() { return window.TuelsanSema.hesapCiz(S.P, S.R); }
  function semaPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var E = semaEleman(), b = window.TuelsanSema.sinir(E);
    var dik = (b.y2 - b.y1) > (b.x2 - b.x1);
    var doc = new window.jspdf.jsPDF({ orientation: dik ? 'portrait' : 'landscape', unit: 'mm', format: 'a3' });
    doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
    var W = dik ? 297 : 420, Hh = dik ? 420 : 297, m = 15;
    cizPdf(doc, E, W, Hh, m, m);
    doc.setFontSize(8); doc.setTextColor(120); doc.text('Bey Proje · ' + new Date().toLocaleDateString('tr-TR'), W - m, Hh - 8, { align: 'right' });
    dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + '_Kolon_Semasi.pdf', doc.output('arraybuffer'));
  }

  // ------------------------------------------------------------ ZAYIF AKIM
  function zayifEleman(o) { return window.TuelsanSema.zayifCiz(S.P, S.R, o); }
  function zayifCizimHtml() { return zoomHtml(window.TuelsanSema.svg(zayifPafta().sayfalar[0]), true); }
  function zayifMalzHtml() {
    var Hz = window.TuelsanSema.zayifHesap(S.P, S.R);
    if (!Hz.malz.length) return '<p class="note">Şemaya alınan daire ya da seçili sistem yok.</p>';
    return '<div class="scroll"><table class="za-malz"><thead><tr><th>Malzeme</th><th class="n">Adet</th><th>Yeri</th></tr></thead><tbody>' +
      Hz.malz.map(function (m) { return '<tr><td>' + esc(m[0]) + '</td><td class="n">' + m[1] + '</td><td>' + esc(m[2]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  function zayifYenile() { var zp = $('#zaPlan'); if (zp && !zp.contains(document.activeElement)) zp.outerHTML = zayifPlanHtml(window.TuelsanSema.zayifHesap(S.P, S.R)); var kk = $('#zaKontrol'); if (kk) kk.innerHTML = zayifKontrolHtml(window.TuelsanSema.zayifHesap(S.P, S.R)); var c = $('#zaCizim'); if (c) c.innerHTML = zayifCizimHtml(); var m = $('#zaMalz'); if (m) m.innerHTML = zayifMalzHtml(); var bz = $('#zaBirlesik'); if (bz) bz.innerHTML = birlesikHtml(); }
  // tesisat planı ↔ kolon şeması karşılaştırması
  function zayifPlanHtml(Hz) {
    var pk = Hz.plan;
    var h = '<section class="panel" style="margin-top:16px" id="zaPlan"><div class="row" style="align-items:center;margin-bottom:8px"><h3 style="margin:0;flex:1">Tesisat planı ↔ kolon şeması</h3>' +
      (pk ? '<span class="chip ' + (pk.hata ? 'bad' : pk.uyari ? 'warn' : 'ok') + '">' + (pk.hata ? pk.hata + ' hata' : pk.uyari ? pk.uyari + ' uyarı' : 'uygun') + '</span>' : '') + '</div>';
    if (!pk) return h + '<p class="note" style="margin:0">Tesisat planında zayıf akım cihazı yok. Tesisat planı sekmesinde "Zayıf akım" araçlarıyla data / TV / F/O prizi, diafon, zil, dedektör, buton, siren ve kutuları yerleştirdiğinizde adetler bu şemaya kendiliğinden gelir ve burada karşılaştırılır.</p></section>';
    h += '<p class="note" style="margin:0 0 8px">Plandaki adetler şemaya kendiliğinden gelir; daire tablosunda elle girilen sayı plana göre önceliklidir ve farklıysa hata olarak gösterilir. Yangın algılama ve zil tesisatı yalnızca plandan çizilir.</p>' +
      '<div class="scroll"><table><thead><tr><th>Durum</th><th>Yer</th><th>Cihaz</th><th class="n">Planda</th><th class="n">Şemada</th><th>Not</th></tr></thead><tbody>' +
      pk.satir.map(function (r) { return '<tr><td><span class="chip ' + (r.seviye === 'HATA' ? 'bad' : r.seviye === 'UYARI' ? 'warn' : 'ok') + '">' + esc(r.seviye) + '</span></td><td>' + esc(r.yer) + '</td><td>' + esc(r.cihaz) + '</td><td class="n">' + esc(r.plan) + '</td><td class="n">' + esc(r.sema) + '</td><td>' + esc(r.not) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="fields" style="margin-top:10px">' + alan('Yangın algılama kablosu', 'zayif.yanginKablo', { ph: 'JE-H(St)H 2x2x0,8 FE180', liste: ['JE-H(St)H 2x2x0,8 FE180', 'JE-H(St)H 1x2x0,8', 'NHXH FE180 2x1,5'] }) + alan('Zil kablosu', 'zayif.zilKablo', { ph: '2x0,8 mm zil teli' }) + '</div></section>';
    return h;
  }
  function zayifKontrolHtml(Hz) {
    var bn = Hz.bina;
    return '<h3>Şartname kontrolü</h3><p class="note" style="margin:0 0 4px">Projeden: ' + bn.n + ' daire' + (Hz.mevcutN ? ' (' + Hz.mevcutN + ' mevcut)' : '') + ', ' + (bn.katSayi || '-') + ' kat · giriş ekipmanı: ' + esc(Hz.proje.yer) + ' (sayaç panosuyla aynı yer)' + ' · diafon beslemesi: ' + esc(Hz.proje.kaynakYazi) + ', ' + esc(Hz.proje.diafonSig) + ' · topraklama: ' + esc(Hz.proje.pe) + ' Cu ile PDB</p><p class="note" style="margin:0 0 8px">' + bn.n + ' daire · ' + esc(bn.giris.toLocaleLowerCase('tr')) + (bn.odaZorunlu ? ' (en az ' + String(bn.odaM2).replace('.', ',') + ' m², dikey şaft en az ' + String(bn.saftM2).replace('.', ',') + ' m²)' : '') + ' · bina ek odası ' + esc(bn.ekOda) + ' · ' + bn.hdpe + ' x Ø100 HDPE</p><ul class="za-kontrol">' +
      Hz.kontrol.map(function (k) { return '<li class="' + (k.ok ? 'ok' : 'warn') + '"><span class="chip ' + (k.ok ? 'ok' : 'warn') + '">' + (k.ok ? 'uygun' : 'dikkat') + '</span> <b>md. ' + esc(k.madde) + '</b> ' + esc(k.s) + (k.not ? ' <span class="note">(' + esc(k.not) + ')</span>' : '') + '</li>'; }).join('') + '</ul>';
  }
  // tesisat planlarından kat ve daire bazında cihaz sayımı (tekrarlı kat kopyaları dahil)
  function zayifSayimHtml() {
    var PZ = S.R && S.R.planZayif, K = window.TuelsanKat; if (!PZ || !K) return '';
    var satir = [], turler = {};
    (S.P.aboneler || []).forEach(function (a, i) {
      var ad = (S.R.icmal && S.R.icmal[i] && S.R.icmal[i].ad) || a.ad || ('Abone ' + (i + 1));
      var ekle = function (yer, kat, say, kopya) { if (!say) return; var t = 0; Object.keys(say).forEach(function (k) { if (K.TUR[k] && K.TUR[k].g === 'zayif') { turler[k] = 1; t += say[k]; } }); if (t) satir.push({ yer: yer, kat: kat, say: say, kopya: kopya }); };
      ekle(ad, a.kat || '', PZ.daire[a.uid], !!a.kopya);
      (a.altPanolar || []).forEach(function (al) { ekle('↳ ' + (al.ad || ad), al.kat || '', PZ.alt[a.uid + '/' + al.uid], !!a.kopya); });
    });
    if (!satir.length) return '';
    var T = Object.keys(K.TUR).filter(function (k) { return turler[k]; }), katTop = {}, genel = {};
    satir.forEach(function (r) { var kt = katTop[r.kat || '—'] = katTop[r.kat || '—'] || {}; T.forEach(function (k) { var v = r.say[k] || 0; kt[k] = (kt[k] || 0) + v; genel[k] = (genel[k] || 0) + v; }); });
    var bas = '<tr><th>Daire / pano</th><th>Kat</th>' + T.map(function (k) { return '<th class="c" title="' + esc(K.TUR[k].ad) + '">' + esc(K.TUR[k].kisa) + '</th>'; }).join('') + '</tr>';
    var h = '<section class="panel" style="margin-top:16px"><details' + (S.zaSayimAcik ? ' open' : '') + '><summary><h3>Cihaz sayımı: kat ve daire (tesisat planlarından)</h3></summary>' +
      '<p class="note" style="margin:0 0 8px">Kısaltmalar sütun başlığında (üzerine gelince adı). Tekrarlı kat kopyaları şablon dairenin planından sayılır.</p><div class="scroll"><table><thead>' + bas + '</thead><tbody>' +
      satir.map(function (r) { return '<tr><td>' + esc(r.yer) + (r.kopya ? ' <span class="note">kopya</span>' : '') + '</td><td>' + esc(r.kat || '—') + '</td>' + T.map(function (k) { return '<td class="c">' + (r.say[k] || '') + '</td>'; }).join('') + '</tr>'; }).join('') +
      Object.keys(katTop).map(function (k) { return '<tr class="ara"><td><b>' + esc(k) + ' toplamı</b></td><td></td>' + T.map(function (t) { return '<td class="c"><b>' + (katTop[k][t] || '') + '</b></td>'; }).join('') + '</tr>'; }).join('') +
      '<tr class="ara"><td><b>Bina toplamı</b></td><td></td>' + T.map(function (t) { return '<td class="c"><b>' + (genel[t] || '') + '</b></td>'; }).join('') + '</tr></tbody></table></div></details></section>';
    return h;
  }
  function renderZayif() {
    var Hz = window.TuelsanSema.zayifHesap(S.P, S.R), sis = Hz.sis, bn = Hz.bina, ev = [['', 'Var'], ['Hayır', 'Yok']], ye = [['', 'Yok'], ['Evet', 'Var']];
    var h = '<h2>Zayıf akım kolon şeması</h2><p class="lead">BTK Bina İçi Elektronik Haberleşme Tesisatı Teknik Şartnamesine göre (Elektrik İç Tesisleri Yönetmeliği, RG 21.02.2018/30339): her daireye F/O, CAT6 ve çatıdan RG6; daire içi zayıf akım panosu; sistem odası ya da ana giriş terminal kutusu; bina ek odası. Diafon ve güvenlik kamerası isteğe bağlıdır. Daireler Aboneler sayfasından katlarıyla gelir; çıktı projenin antetiyle ayrı bir zayıf akım paftasıdır.</p>';
    // şartname kontrolü
    h += '<section class="panel" id="zaKontrol">' + zayifKontrolHtml(Hz) + '</section>';
    h += '<section class="panel" style="margin-top:16px"><h3>Elektronik haberleşme (zorunlu)</h3><div class="fields">' +
      alan('Daire içi data prizi (CAT6)', 'zayif.dataAdet', { num: 1, ph: '3', not: 'en az 3 bölüm (md. 7.4)' }) + alan('Daire içi TV prizi (RG6)', 'zayif.tvAdet', { num: 1, ph: '3', not: 'en az 3 bölüm (md. 7.4)' }) +
      alan('Çatıdan daireye RG6', 'zayif.rg6Adet', { num: 1, ph: '1', not: 'en az 1 (md. 7.2)' }) + alan('Daire içi F/O prizi (her kat)', 'zayif.foPrizAdet', { num: 1, ph: '1', not: 'optik sonlandırmadan' }) + alan('Daireye F/O kıl sayısı', 'zayif.foKil', { num: 1, ph: '3', not: 'en az 3 (md. 7.1)' }) + alan('Daireye CAT6 hattı', 'zayif.cat6Adet', { num: 1, ph: '1', not: 'en az 1 (md. 7.1)' }) +
      alan('Sistem odasından ayrıca RG6', 'zayif.ek1b', { secenek: [['', 'Hayır'], ['Evet', 'Evet (Tablo-3 ilçesi)']], not: 'Ek-1(b): listedeki ilçelerde' }) +
      alan('Uydu anteni', 'zayif.anten', { ph: 'Ø120 cm ofset', liste: ['Ø80 cm ofset', 'Ø100 cm ofset', 'Ø120 cm ofset'] }) + alan('LNB', 'zayif.lnb', { ph: 'Quattro', liste: ['Quattro', 'Quad', 'Wideband'] }) + alan('Anten iniş kablosu', 'zayif.antenKablo', { ph: 'RG11' }) + alan('Data kablosu', 'zayif.dataKablo', { ph: 'CAT6E', liste: ['CAT6E', 'CAT6', 'CAT6A', 'CAT7'] }) + alan('Daire hattı borusu', 'zayif.boru', { ph: '16PVC' }) + alan('Kolon borusu', 'zayif.kolonBoru', { ph: '25PVC' }) +
      alan('Giriş ekipmanının yeri', 'zayif.yer', { ph: Hz.proje.yer, not: 'boşsa sayaç panosunun yeri' }) + '</div>' +
      (Hz.ms ? '<p class="note" style="margin-top:10px">Çatıdan toplam ' + Hz.top.rg6 + ' RG6 hattı: multiswitch <b>' + esc(Hz.ms.yazi) + '</b> (4 uydu + 1 karasal giriş).</p>' : '') + '</section>';
    h += '<section class="panel" style="margin-top:16px"><h3>Diafon ve güvenlik (isteğe bağlı)</h3><div class="fields">' +
      alan('Diafon / interkom', 'zayif.diafon', { secenek: ev }) + (sis.diafon ? alan('Diafon tipi', 'zayif.diafonTip', { secenek: [['', 'Görüntülü'], ['Sesli', 'Sesli']] }) + alan('Kapı kilidi', 'zayif.kapiOto', { secenek: ev }) +
        alan('Diafon kablosu', 'zayif.diafonKablo', { ph: 'CAT6E', liste: ['CAT6E', 'CAT6', '4x0,8 JY(St)Y'] }) + alan('Besleme sigortası', 'zayif.sigorta', { ph: Hz.proje.diafonSig, not: Hz.proje.kaynakYazi }) : '') +
      alan('Güvenlik kamerası', 'zayif.kamera', { secenek: ye }) + (sis.kamera ? alan('Kamera sayısı', 'zayif.kameraAdet', { num: 1, ph: '4' }) : '') + '</div></section>';
    var sut = [['data', 'CAT6 priz', Hz.Z.dataAdet || 3, true], ['foPriz', 'F/O priz', Hz.Z.foPrizAdet || 1, true], ['tv', 'TV priz', Hz.Z.tvAdet || 3, true], ['rg6', 'Çatıdan RG6', Hz.Z.rg6Adet || 1, true], ['diafon', 'Diafon', 1, sis.diafon]].filter(function (c) { return c[3]; });
    h += zayifPlanHtml(Hz);
    h += zayifSayimHtml();
    h += '<section class="panel" style="margin-top:16px"><h3>Daireler</h3>';
    if (!Hz.daireler.length) h += '<p class="note">Henüz abone yok. Daireleri Aboneler sayfasında katlarıyla girin.</p>';
    else {
      h += '<p class="note" style="margin:0 0 8px">Boş hücre yukarıdaki varsayılanı kullanır. Konut ve ticarethaneler şemaya kendiliğinden alınır; ortak alan, asansör gibi aboneler alınmaz.</p><div class="scroll"><table class="za-tablo"><thead><tr><th>Abone</th><th>Kat</th><th>Cinsi</th><th class="c">Şemaya al</th>' +
        sut.map(function (c) { return '<th class="c">' + c[1] + '</th>'; }).join('') + '</tr></thead><tbody>';
      Hz.daireler.forEach(function (q) {
        var mv = q.mevcut, j = q.anahtar, d = ((S.P.zayif || {})[mv ? 'dm' : 'd'] || {})[j] || {}, yol = 'zayif.' + (mv ? 'dm.' : 'd.') + j + '.';
        h += '<tr><td><b>' + esc(q.ad) + '</b>' + (mv ? ' <span class="note">mevcut</span>' : '') + '</td><td>' + esc(q.kat || '—') + '</td><td>' + esc(String(q.cins).toLocaleLowerCase('tr')) + '</td>' +
          '<td class="c"><select data-bind="' + yol + 'dahil" aria-label="' + esc(q.ad) + ' şemaya al">' + [['', q.otoDahil ? 'Evet (oto)' : 'Hayır (oto)'], ['Evet', 'Evet'], ['Hayır', 'Hayır']].map(function (o) { return '<option value="' + o[0] + '"' + (String(d.dahil || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></td>' +
          sut.map(function (c) { return '<td class="c"><input data-bind="' + yol + c[0] + '" inputmode="numeric" placeholder="' + esc(q.kaynak && q.kaynak[c[0]] === 'plan' ? q[c[0]] + ' plan' : c[2]) + '" value="' + esc(d[c[0]] == null ? '' : d[c[0]]) + '" aria-label="' + esc(q.ad + ' ' + c[1]) + '"' + (q.kaynak && q.kaynak[c[0]] === 'plan' ? ' title="Tesisat planından: ' + q[c[0]] + ' adet. Boş bırakırsanız plandaki adet kullanılır."' : '') + '></td>'; }).join('') + '</tr>';
        (q.alts || []).forEach(function (al) {
          var da = ((S.P.zayif || {}).da || {})[al.key] || {}, ya = 'zayif.da.' + al.key + '.';
          h += '<tr><td>↳ <b>' + esc(al.ad) + '</b> <span class="note">' + esc(q.ad) + ' üst kat</span></td><td>' + esc(al.kat || '—') + '</td><td>aynı daire</td><td class="c"><span class="note">daire panosundan</span></td>' +
            sut.map(function (c) { if (c[0] === 'rg6') return '<td class="c">—</td>'; var ph = al.kaynak && al.kaynak[c[0]] === 'plan' ? al[c[0]] + ' plan' : c[0] === 'diafon' ? 0 : c[0] === 'foPriz' ? (Hz.Z.foPrizAdet || 1) : 2; return '<td class="c"><input data-bind="' + ya + c[0] + '" inputmode="numeric" placeholder="' + ph + '" value="' + esc(da[c[0]] == null ? '' : da[c[0]]) + '" aria-label="' + esc(al.ad + ' ' + c[1]) + '"></td>'; }).join('') + '</tr>';
        });
      });
      h += '</tbody></table></div>';
    }
    h += '</section>';
    h += '<section class="panel" style="margin-top:16px"><div class="row" style="margin-bottom:10px"><h3 style="margin:0;flex:1">Zayıf akım paftası</h3><button class="btn sm pri" data-act="zayifPdf" type="button">PDF indir</button><button class="btn sm" data-act="zayifDxf" type="button">DXF indir</button></div>' +
      '<p class="note" style="margin:0 0 8px">Kolon şeması, malzeme listesi, şartname notları, semboller ve projenin anteti ("ZAYIF AKIM TESİSATI PROJESİ", pafta no Z) tek paftada; kağıt boyu kendiliğinden seçilir.</p>' +
      '<div id="zaCizim">' + tembel(zayifCizimHtml, 480) + '</div></section>';
    h += '<section class="panel" style="margin-top:16px"><div class="row" style="margin-bottom:10px"><h3 style="margin:0;flex:1">Kuvvetli + zayıf akım kolon şeması</h3><button class="btn sm pri" data-act="birlesikPdf" type="button">PDF indir</button><button class="btn sm" data-act="birlesikDxf" type="button">DXF indir</button></div>' +
      '<p class="note" style="margin:0 0 8px">Kolon şemasıyla aynı kat bantlarında, her dairenin zayıf akım hatları kuvvetli akımın yanında; ayrı pafta (pafta no KZ), malzeme listesi ve semboller ile. İcmaldeki mevcut daireler kolon şemasında olmadığı için bu şemada yer almaz.</p>' +
      '<div id="zaBirlesik">' + tembel(birlesikHtml, 480) + '</div></section>';
    h += '<section class="panel" style="margin-top:16px"><h3>Malzeme listesi</h3><div id="zaMalz">' + zayifMalzHtml() + '</div></section>';
    main.innerHTML = h;
  }
  function birlesikHtml() { return zoomHtml(window.TuelsanSema.svg(window.TuelsanSema.birlesikCiz(S.P, S.R)), true); }
  function birlesikPafta() { return window.TuelsanSema.birlesikPafta(S.P, S.R, S.M || {}); }
  function birlesikPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var pf = birlesikPafta(), doc = null;
    pf.sayfalar.forEach(function (E) {
      if (!doc) { doc = new window.jspdf.jsPDF({ orientation: pf.W >= pf.H ? 'landscape' : 'portrait', unit: 'mm', format: [pf.W, pf.H] }); doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold'); }
      else doc.addPage([pf.W, pf.H], pf.W >= pf.H ? 'landscape' : 'portrait');
      cizPdf(doc, E, pf.W, pf.H, 0, 0);
    });
    dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + '_Kuvvetli_Zayif_Kolon_Semasi_' + pf.kagit + '.pdf', doc.output('arraybuffer'));
  }
  function birlesikDxf() {
    var pf = birlesikPafta(), tum = []; pf.sayfalar.forEach(function (E) { tum = tum.concat(E); });
    dxfKaydet(dosyaAdi('dxf').replace(/\.dxf$/, '') + '_Kuvvetli_Zayif_Kolon_Semasi_' + pf.kagit + '.dxf', dxfUret(tum));
  }


