  // ------------------------------------------------------------ BİNA SİHİRBAZI
  // Hat şablonları Excel "Şablonlar" sayfasındaki tip dairelerden (Priz gücü boş = 300 W/sorti otomatik)
  var SABLON = {
    A: { ad: 'Tip A (3+1, NT-7 örneği)', h: [['Fırın', 1], ['Bulaşık Makinesi', 1], ['Çamaşır Makinesi', 1], ['Priz', 7], ['Priz', 6], ['Priz', 4, null, 10], ['Aydınlatma', 8, 660], ['Aydınlatma', 8, 720]] },
    B: { ad: 'Tip B (2+1, NT-8 örneği)', h: [['Fırın', 1], ['Bulaşık Makinesi', 1], ['Çamaşır Makinesi', 1], ['Priz', 5], ['Priz', 5], ['Priz', 4, null, 10], ['Aydınlatma', 8, 760], ['Aydınlatma', 7, 560]] },
    C: { ad: 'Tip C (1+1)', h: [['Fırın', 1], ['Bulaşık Makinesi', 1], ['Çamaşır Makinesi', 1], ['Priz', 5], ['Priz', 4, null, 10], ['Aydınlatma', 6, 500]] },
    T: { ad: 'Site varsayılanı (tipik daire)', h: null },
    D: { ad: 'Dükkan', h: [['Klima', 1, 2500, 16], ['Priz', 5], ['Priz', 5], ['Aydınlatma', 6, 600]] }
  };
  function sablonHatlar(k) {
    if (/^kopya:/.test(k)) { var src = (S.P.aboneler || [])[+k.split(':')[1]]; return src ? klon(src.hatlar || []) : []; }
    var sb = SABLON[k] || SABLON.T;
    if (!sb.h) return tipikDaire('x').hatlar;
    return sb.h.map(function (q) { var x = hat(q[0], q[1], q[2], q[3]); if (q[0] === 'Klima') x.egri = 'C'; return x; });
  }
  function shVarsayilan() {
    return { onek: 'D-', bas: '1', altKat: 'Zemin', ustKat: '3. Kat', kattaDaire: '2', sablon: 'A', dukkan: '0', dukkanKat: 'Zemin', dukkanOnek: 'DÜKKAN-', asansor: '', hidrofor: '', genel: '', sarjSayi: '', sarjGuc: '7,4', sarjKat: '', mod: 'ekle' };
  }
  function shUret() {
    var q = S.sh, K = H.KATLAR, i1 = K.indexOf(q.altKat), i2 = K.indexOf(q.ustKat), n = Math.max(0, Math.min(20, parseInt(q.kattaDaire, 10) || 0));
    var no = parseInt(q.bas, 10) || 1, liste = [];
    if (i1 >= 0 && i2 >= i1) for (var k = i1; k <= i2; k++) for (var d = 0; d < n; d++) if (K[k] !== 'Asma Kat' || k === i1 || k === i2) liste.push(   // v134: aralıktaki asma kata daire konmaz (yalnız uç olarak seçilirse)
     { ad: (q.onek || '') + (no++), durum: 'Yeni', cins: 'KONUT', kat: K[k], kolonMesafe: '', sayacTipi: '', sigorta: '', kesit: '', kablo: '', hatlar: sablonHatlar(q.sablon) });
    var dn = Math.max(0, Math.min(20, parseInt(q.dukkan, 10) || 0));
    for (var j = 1; j <= dn; j++) liste.push({ ad: (q.dukkanOnek || 'DÜKKAN-') + j, durum: 'Yeni', cins: 'TİCARETHANE', kat: q.dukkanKat || 'Zemin', kolonMesafe: '', sayacTipi: '', sigorta: '', kesit: '', kablo: '', hatlar: sablonHatlar('D') });
    var kw = function (v) { return parseFloat(String(v || '').replace(',', '.')) || 0; };
    var motor = function (ad, cins, p) { var x = hat('Motor', 1, Math.round(p * 1000)); x.egri = 'C'; if (p >= 3) x.faz = 'RST'; return { ad: ad, durum: 'Yeni', cins: cins, kat: '', kolonMesafe: '', sayacTipi: p >= 3 ? 'Trifaze' : '', sigorta: '', kesit: '', kablo: '', hatlar: [x] }; };
    if (kw(q.asansor) > 0) liste.push(motor('ASANSÖR', 'ASANSÖR', kw(q.asansor)));
    if (kw(q.hidrofor) > 0) { var hm = motor('HİDROFOR', 'MEKANİK-YIL BOYU', kw(q.hidrofor)); hm.hatlar[0].aciklama = 'Hidrofor'; liste.push(hm); }
    var sn = Math.max(0, Math.min(40, parseInt(q.sarjSayi, 10) || 0)), sg = kw(q.sarjGuc || '7,4') || 7.4;
    if (sn) {
      var sa = { ad: 'EV ŞARJ', durum: 'Yeni', cins: 'EV ŞARJ', kat: q.sarjKat || '', kolonMesafe: '', sayacTipi: sn * sg * 1000 > 9000 || sg >= 11 ? 'Trifaze' : '', sigorta: '', kesit: '', kablo: '', hatlar: [] };
      for (var u = 0; u < sn; u++) { var hs = hat('Şarj Ünitesi (EV)', 1, Math.round(sg * 1000)); hs.egri = 'C'; if (sg >= 11) hs.faz = 'RST'; sa.hatlar.push(hs); }
      liste.push(sa);
    }
    var gs = Math.max(0, Math.min(200, parseInt(q.genel, 10) || 0));
    if (gs) {
      var ga = { ad: 'GENEL AYD.', durum: 'Yeni', cins: 'M.OTO', kat: '', kolonMesafe: '', sayacTipi: '', sigorta: '', kesit: '', kablo: '', hatlar: [] };
      for (var kalan = gs; kalan > 0; kalan -= 9) { var a2 = Math.min(9, kalan); ga.hatlar.push(hat('Aydınlatma', a2, a2 * 100)); }
      liste.push(ga);
    }
    return liste;
  }
  function shOzet() {
    var l = shUret(), d = l.filter(function (x) { return x.cins === 'KONUT'; }).length, dk = l.filter(function (x) { return x.cins === 'TİCARETHANE'; }).length;
    if (!l.length) return 'Oluşturulacak abone yok: kat aralığını ve kattaki daire sayısını kontrol edin.';
    return '<b>' + l.length + ' abone</b> oluşturulacak: ' + d + ' daire' + (dk ? ', ' + dk + ' dükkan' : '') + (l.length - d - dk ? ', ' + (l.length - d - dk) + ' ortak yük' : '') +
      (function () { var sa = l.filter(function (x) { return x.cins === 'EV ŞARJ'; })[0]; return sa ? ' (' + sa.hatlar.length + ' şarj ünitesi)' : ''; })() +
      ' (' + esc(l[0].ad) + (l.length > 1 ? ' … ' + esc(l[l.length - 1].ad) : '') + ').' + (S.sh.mod === 'degistir' && (S.P.aboneler || []).length ? ' <span class="chip warn">mevcut ' + S.P.aboneler.length + ' abone silinecek</span>' : '');
  }
  function sihirbazHtml() {
    var q = S.sh = S.sh || shVarsayilan(), K = H.KATLAR;
    var sec = function (k, ops) { return '<select data-sh="' + k + '">' + ops.map(function (o2) { var v = Array.isArray(o2) ? o2[0] : o2, l = Array.isArray(o2) ? o2[1] : o2; return '<option value="' + esc(v) + '"' + (String(q[k]) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>'; };
    var inp = function (k, num, ph) { return '<input data-sh="' + k + '" value="' + esc(q[k]) + '"' + (num ? ' class="num" inputmode="decimal"' : '') + (ph ? ' placeholder="' + esc(ph) + '"' : '') + ' autocomplete="off">'; };
    var f = function (lab, inner, not) { return '<div class="f"><label>' + esc(lab) + '</label>' + inner + (not ? '<small>' + esc(not) + '</small>' : '') + '</div>'; };
    var sabl = Object.keys(SABLON).filter(function (k) { return k !== 'D'; }).map(function (k) { return [k, SABLON[k].ad]; })
      .concat((S.P.aboneler || []).map(function (ab, i) { return ['kopya:' + i, 'Kopya: ' + (ab.ad || 'abone ' + (i + 1))]; }));
    return '<section class="panel" id="sihirbaz" style="margin-bottom:18px"><h3>Bina sihirbazı</h3>' +
      '<p class="note" style="margin:0 0 12px">Kat aralığı ve kattaki daire sayısını girin; daireler seçilen tip dairenin linyeleriyle, dükkanlar ve ortak yükler ayrı abone olarak oluşur. Sonra her aboneyi ayrıca düzenleyebilirsiniz.</p>' +
      '<p class="tp-alt" style="margin-top:0;border:0;padding:0">Daireler</p><div class="fields">' + f('Ad öneki', inp('onek', 0, 'D-')) + f('Başlangıç no', inp('bas', 1)) + f('En alt kat', sec('altKat', K)) + f('En üst kat', sec('ustKat', K)) +
      f('Kattaki daire sayısı', inp('kattaDaire', 1)) + f('Tip daire (linyeler)', sec('sablon', sabl)) + '</div>' +
      '<p class="tp-alt">Dükkanlar ve ortak yükler</p><div class="fields">' + f('Dükkan sayısı', inp('dukkan', 1, '0')) + f('Dükkan katı', sec('dukkanKat', K)) + f('Dükkan öneki', inp('dukkanOnek', 0, 'DÜKKAN-')) +
      f('Asansör motoru (kW)', inp('asansor', 1, 'yok'), 'ASANSÖR abonesi, katsayı bina cinsine göre (varsayılan 0,55)') + f('Hidrofor (kW)', inp('hidrofor', 1, 'yok'), 'Mekanik (yıl boyu)') + f('Genel aydınlatma sorti', inp('genel', 1, 'yok'), 'Merdiven otomatiği, 100 W/sorti') + '</div>' +
      '<p class="tp-alt">Otopark elektrikli araç şarjı</p><div class="fields">' + f('Şarj ünitesi sayısı', inp('sarjSayi', 1, 'yok'), 'EV ŞARJ abonesi, her ünite ayrı linye') +
      f('Ünite gücü (kW)', sec('sarjGuc', [['3,7', '3,7 kW (16 A monofaze)'], ['7,4', '7,4 kW (32 A monofaze)'], ['11', '11 kW (3x16 A trifaze)'], ['22', '22 kW (3x32 A trifaze)']])) +
      f('Otopark katı', sec('sarjKat', [['', '—']].concat(K.map(function (k) { return [k, k]; })))) + '</div>' +
      '<div class="row" style="margin-top:14px">' + sec("mod", [["ekle", "Mevcut abonelere ekle"], ["degistir", "Mevcut aboneleri sil, yeniden oluştur"]]).replace("<select ", "<select style=\"max-width:330px\" ") +
      '<button class="btn pri" data-act="shUygula" type="button">Aboneleri oluştur</button><button class="btn" data-act="shKapat" type="button">Kapat</button></div>' +
      '<p class="note" id="shOzet" style="margin:10px 0 0">' + shOzet() + '</p></section>';
  }

  // ------------------------------------------------------------ AUTOCAD PLANINDAN AKTARMA
  function planYukle(buf, dosyaAd) {
    var TP = window.TuelsanPlan, pl;
    try { pl = TP.oku(buf); } catch (e) { toast(TP.hataMetni(e)); return; }
    if (!pl.semboller.length) { toast('Planda blok (sembol) bulunamadı. Semboller blok olarak çizilmiş olmalı.'); return; }
    var esle = {}, hafiza = S.M.blokEsle || {}, adlar = {};
    pl.semboller.forEach(function (q) { (adlar[q.ad] = adlar[q.ad] || { n: 0, katman: {} }).n++; adlar[q.ad].katman[q.katman] = 1; });
    Object.keys(adlar).forEach(function (a) { if (pl.kap[a]) return; var t = hafiza[a] != null ? hafiza[a] : TP.tahmin(a, Object.keys(adlar[a].katman).join(' ')); esle[a] = t || ''; adlar[a].bilinmiyor = hafiza[a] == null && t == null; });
    var polyK = {}; pl.poligonlar.forEach(function (q) { polyK[q.katman] = (polyK[q.katman] || 0) + 1; });
    var noK = {}; pl.yazilar.forEach(function (y) { if (/^\s*[Ll]?\s*\d{1,2}\s*$/.test(y.s)) noK[y.katman] = (noK[y.katman] || 0) + 1; });
    var enCok = function (o) { return Object.keys(o).sort(function (a, b) { return o[b] - o[a]; })[0] || ''; };
    var xs = pl.semboller.map(function (q) { return q.x; }), ys = pl.semboller.map(function (q) { return q.y; });
    var diag = Math.hypot(Math.max.apply(null, xs) - Math.min.apply(null, xs), Math.max.apply(null, ys) - Math.min.apply(null, ys));
    var daireK = Object.keys(polyK).filter(function (k) { return /daire|bolge|bölge|sınır|sinir|bb|abone/i.test(k); })[0];
    S.plan = { pl: pl, buf: buf, dosya: dosyaAd, adlar: adlar, polyK: polyK, noK: noK,
      ayar: { esle: esle, bolge: { mod: daireK ? 'sinir' : 'tek', katman: daireK || enCok(polyK), hedef: String(S.abSec) }, linye: { mod: Object.keys(noK).length ? 'yazi' : 'oto', katman: enCok(noK), yaricap: String(Math.round(diag * 0.04) || '') }, isikW: '100' } };
    S.shAcik = false; render();
    setTimeout(function () { var e5 = $('#planPanel'); if (e5) e5.scrollIntoView({ behavior: 'smooth' }); }, 30);
  }
  function planGruplar() {
    var p = S.plan, a = p.ayar, abs = S.P.aboneler || [];
    var hedefAd = a.bolge.hedef === 'yeni' ? (p.dosya || 'Plan').replace(/\.dxf$/i, '') : ((abs[+a.bolge.hedef] || {}).ad || 'Plan');
    return window.TuelsanPlan.dagit(p.pl, { esle: a.esle, bolge: { mod: a.bolge.mod, katman: a.bolge.katman, hedefAd: hedefAd }, linye: a.linye, isikW: a.isikW, adlar: abs.map(function (x) { return x.ad; }) });
  }
  function planOnizleme() {
    var abs = S.P.aboneler || [], gr = planGruplar(), a = S.plan.ayar;
    if (!gr.length || !gr.some(function (g) { return g.hatlar.length; })) return '<p class="note">Sayılacak sembol yok: blok türlerini seçin.</p>';
    return gr.map(function (g) {
      var var_ = a.bolge.mod === 'tek' ? (a.bolge.hedef !== 'yeni') : abs.some(function (x) { return String(x.ad).toLocaleLowerCase('tr') === String(g.ad).toLocaleLowerCase('tr'); });
      return '<div class="olay' + (g.dis ? ' ret' : '') + '"><div class="row"><b>' + esc(g.ad) + '</b><span class="note">' + (g.dis ? 'aktarılmaz (daire sınırı dışında)' : (var_ ? 'mevcut abonenin linyeleri yenilenir' : 'yeni abone')) + '</span>' +
        (g.numarasiz ? '<span class="chip warn">' + g.numarasiz + ' sembol linye numarasına bağlanamadı</span>' : '') + '</div>' +
        '<div class="note">' + g.hatlar.map(function (h) { return (h._no != null ? 'L' + h._no + ' ' : '') + esc(h.aciklama) + ' ' + h.adet + (h.faz === 'RST' ? ' (3F)' : ''); }).join(' · ') + '</div></div>';
    }).join('');
  }
  // Plandan aktarılan sembollerin yanına linye numarası ve sigorta yazılır; planın kendisi değişmez (BEY_LINYE katmanı eklenir)
  function planLinyeDxf() {
    var ps = S.planSon; if (!ps) return;
    var R = S.R, abs = S.P.aboneler || [], yz = [], nok = [];
    ps.gruplar.forEach(function (g) { g.atama.forEach(function (q) { nok.push(q); }); });
    var yakin = nok.map(function (q) { var m = Infinity; for (var k = 0; k < nok.length; k++) { if (nok[k] === q) continue; var d = Math.hypot(nok[k].x - q.x, nok[k].y - q.y); if (d > 1e-6 && d < m) m = d; } return m; }).filter(isFinite).sort(function (x, y) { return x - y; });
    var hh = yakin.length ? yakin[Math.floor(yakin.length / 2)] * 0.14 : 15;
    var eksik = 0;
    ps.gruplar.forEach(function (g) {
      var i = abs.indexOf(g.ab), r = i >= 0 ? R.aboneler[i] : null;
      if (!r) { eksik += g.atama.length; return; }
      g.atama.forEach(function (q) {
        var hx = r.hatlar[q.j]; if (!hx) { eksik++; return; }
        yz.push({ x: q.x + hh * 0.5, y: q.y + hh * 0.9, h: hh, s: 'L' + (q.j + 1) + (hx.sigorta ? ' ' + hx.sigorta + 'A' : '') + (hx.faz === 'RST' ? ' 3F' : '') });
      });
    });
    if (!yz.length) { toast('Planda yazılacak linye bulunamadı'); return; }
    var veri = window.TuelsanPlan.yaziEkle(ps.buf, yz, 'BEY_LINYE');
    dxfKaydet(String(ps.dosya || 'plan').replace(/\.dxf$/i, '') + '_linye.dxf', veri);
    if (eksik) setTimeout(function () { toast(eksik + ' sembol, abonesi silindiği ya da linyesi değiştiği için yazılamadı'); }, 1500);
  }
  function planIc() {
    var p = S.plan, a = p.ayar, abs = S.P.aboneler || [], TP = window.TuelsanPlan;
    var sel = function (key, ops, v) { return '<select data-pl="' + key + '">' + ops.map(function (o2) { var val = Array.isArray(o2) ? o2[0] : o2, l = Array.isArray(o2) ? o2[1] : o2; return '<option value="' + esc(val) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>'; };
    var f = function (lab, inner, not) { return '<div class="f"><label>' + esc(lab) + '</label>' + inner + (not ? '<small>' + esc(not) + '</small>' : '') + '</div>'; };
    var ad = Object.keys(p.adlar).filter(function (k) { return !p.pl.kap[k]; }).sort(function (x, y) { return p.adlar[y].n - p.adlar[x].n; });
    var bil = ad.filter(function (k) { return p.adlar[k].bilinmiyor; }).length;
    var h = '<h3>AutoCAD planından aktarma</h3><p class="note" style="margin:0 0 12px">' + esc(p.dosya || '') + ': ' + p.pl.semboller.length + ' blok, ' + ad.length + ' farklı sembol, ' + p.pl.poligonlar.length + ' kapalı çizgi, ' + p.pl.yazilar.length + ' yazı. ' +
      'Seçtiğiniz blok türleri hatırlanır; sonraki planlarda kendiliğinden gelir.</p>';
    h += '<p class="tp-alt" style="margin-top:0;border:0;padding:0">1. Semboller' + (bil ? ' <span class="chip warn">' + bil + ' sembolün türü tanınamadı</span>' : '') + '</p><div class="scroll"><table class="pl"><thead><tr><th>Blok adı</th><th>Katman</th><th class="n">Adet</th><th>Tür</th></tr></thead><tbody>' +
      ad.map(function (k) { return '<tr' + (p.adlar[k].bilinmiyor ? ' class="mevcut-satir"' : '') + '><td><b>' + esc(k) + '</b></td><td class="note">' + esc(Object.keys(p.adlar[k].katman).join(', ')) + '</td><td class="n">' + p.adlar[k].n + '</td><td>' + sel('esle:' + k, TP.TURLER, a.esle[k]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    var polyOps = Object.keys(p.polyK).map(function (k) { return [k, k + ' (' + p.polyK[k] + ')']; });
    h += '<p class="tp-alt">2. Dairelere ayırma</p><div class="fields">' + f('Yöntem', sel('bolge.mod', [['tek', 'Hepsi tek aboneye']].concat(polyOps.length ? [['sinir', 'Daire sınırlarına göre (kapalı çizgi)']] : []), a.bolge.mod)) +
      (a.bolge.mod === 'tek' ? f('Hedef abone', sel('bolge.hedef', abs.map(function (x, i) { return [String(i), x.ad || ('Abone ' + (i + 1))]; }).concat([['yeni', '+ Yeni abone (dosya adıyla)']]), a.bolge.hedef))
        : f('Daire sınırı katmanı', sel('bolge.katman', polyOps, a.bolge.katman), 'Sınırın içindeki abone adı yazısı (D-1, NT-7…) eşleştirmede kullanılır')) + '</div>';
    var noOps = Object.keys(p.noK).map(function (k) { return [k, k + ' (' + p.noK[k] + ' numara)']; });
    h += '<p class="tp-alt">3. Linyelere ayırma</p><div class="fields">' + f('Yöntem', sel('linye.mod', [['oto', 'Otomatik (priz 7, aydınlatma 9 sortide bir linye)']].concat(noOps.length ? [['yazi', 'Linye numarası yazılarına göre']] : []), a.linye.mod)) +
      (a.linye.mod === 'yazi' ? f('Linye numarası katmanı', sel('linye.katman', noOps, a.linye.katman)) + f('Arama yarıçapı (çizim birimi)', '<input data-pl="linye.yaricap" class="num" inputmode="decimal" value="' + esc(a.linye.yaricap) + '">', 'Sembole bu mesafedeki en yakın numara') : '') +
      f('Aydınlatma gücü (W/sorti)', '<input data-pl="isikW" class="num" inputmode="decimal" value="' + esc(a.isikW) + '">') + '</div>';
    h += '<p class="tp-alt">4. Önizleme</p><div id="plOnizleme" class="stack" style="gap:8px">' + planOnizleme() + '</div>' +
      '<div class="row" style="margin-top:14px"><button class="btn pri" data-act="planUygula" type="button">Yükleme tablolarına aktar</button><button class="btn" data-act="planKapat" type="button">Kapat</button></div>';
    return h;
  }
  function planUygula() {
    var p = S.plan, a = p.ayar, abs = S.P.aboneler = S.P.aboneler || [], gr = planGruplar().filter(function (g) { return !g.dis && g.hatlar.length; }), n = 0;
    var temiz = function (hs) { return hs.map(function (h) { var x = Object.assign({}, h); delete x._no; delete x._tur; return x; }); };
    var son = { buf: p.buf, dosya: p.dosya, gruplar: [] };
    gr.forEach(function (g) {
      var i = a.bolge.mod === 'tek' ? (a.bolge.hedef === 'yeni' ? -1 : +a.bolge.hedef) : abs.map(function (x) { return String(x.ad).toLocaleLowerCase('tr'); }).indexOf(String(g.ad).toLocaleLowerCase('tr'));
      if (i >= 0 && abs[i]) abs[i].hatlar = temiz(g.hatlar);
      else { var y = tipikDaire(g.ad); y.hatlar = temiz(g.hatlar); abs.push(y); i = abs.length - 1; }
      son.gruplar.push({ ab: abs[i], atama: g.atama || [] });
      n++; S.abSec = i;
    });
    S.planSon = son;
    var hz = S.M.blokEsle = S.M.blokEsle || {}; Object.keys(a.esle).forEach(function (k) { hz[k] = a.esle[k]; }); muellifKaydetPlanla();
    S.plan = null; toast(n + ' abonenin yükleme tablosu plandan oluşturuldu');
  }

  // ------------------------------------------------------------ ABONELER sekmesi

  // ------------------------------------------------------------ TEKRARLI KATLAR
  // P.katlar: kat tanımları. Tanıma bağlanan abone (ab.katTanim) ilk katın "şablon" dairesidir; diğer katlardaki kopyalar
  // (ab.kopya = { k: şablon uid, f: kat }) her hesaptan önce şablondan yeniden üretilir. Kopyalar gerçek abonedir: yükleme, icmal,
  // kolon şeması, metraj ve zayıf akım onları kendiliğinden görür. Tanıma bağlanmayan abone (ortak pano, asansör, dükkan) çoğalmaz.
  var KAT_TIP = ['Normal', 'Bodrum', 'Zemin', 'Asma', 'Çatı'];
  function uid() { return V.kimlik('k'); }
  // tekrarlı kat kopyaları veri katmanında (veri.js katSenkron); burada yalnızca seçili abone korunur
  function katSenkron() {
    var secA = (S.P.aboneler || [])[S.abSec], d = V.katSenkron(S.P, H.KATLAR, H.katKatlari, klon);
    if (d) { var js = S.P.aboneler.indexOf(secA); S.abSec = js >= 0 ? js : Math.min(S.abSec, Math.max(0, S.P.aboneler.length - 1)); }
    return d;
  }
  function katOzet(t) {
    var abs = S.P.aboneler || [], sb = abs.filter(function (a) { return a.katTanim === t.id && !a.kopya; }), kl = H.katKatlari(t);
    return { katlar: kl, sablon: sb.length, toplam: sb.length * kl.length, kopya: abs.filter(function (a) { return a.kopya && sb.some(function (q) { return q.uid === a.kopya.k; }); }).length };
  }
  function katCakisma() { return V.katCakisma(S.P, H.katKatlari); }
  function katPanelSayilar() {   // yazarken odağı kaybetmeden hesaplanan sütunları güncelle
    var kp = $('#katPanel'); if (!kp) return; var rows = kp.querySelectorAll('tbody tr');
    (S.P.katlar || []).forEach(function (t, i) { var r = rows[i]; if (!r) return; var o = katOzet(t), td = r.children; td[5].textContent = o.katlar.length ? o.katlar[0] + (o.katlar.length > 1 ? ' … ' + o.katlar[o.katlar.length - 1] : '') : '—'; td[6].textContent = o.sablon; td[7].innerHTML = '<b>' + o.toplam + '</b>'; });
  }
  function katPanelHtml() {
    var T = S.P.katlar || [], K = H.KATLAR;
    var h = '<section class="panel" id="katPanel" style="margin-bottom:18px"><div class="row" style="align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0;flex:1">Katlar ve tekrarlı katlar</h3><button class="btn sm pri" data-act="katEkle" type="button">+ Kat tanımı</button></div>' +
      '<p class="note" style="margin:6px 0 10px">Bir kat tipini (ör. Normal kat, 1. Kat\'tan başlayarak 4 kat) tanımlayın, o katın dairelerini abone ayarlarındaki "Tekrarlı kat" alanından bu tanıma bağlayın: diğer katlardaki daireler kendiliğinden oluşur ve şablonla birlikte güncellenir. Tanıma bağlanmayan aboneler (ortak pano, asansör, dükkan) çoğalmaz. Kat yüksekliği kolon mesafesinde kullanılır.</p>';
    if (!T.length) return h + '<p class="note" style="margin:0">Henüz kat tanımı yok.</p></section>';
    h += '<div class="scroll"><table><thead><tr><th>Kat adı</th><th>Kat tipi</th><th>Kaçıncı kat (ilk)</th><th class="n">Kat sayısı</th><th class="n">Kat yüksekliği (m)</th><th>Katlar</th><th class="n">Şablon daire</th><th class="n">Toplam abone</th><th></th></tr></thead><tbody>';
    T.forEach(function (t, i) {
      var o = katOzet(t), b = 'katlar.' + i + '.', sel = function (k, ops) { return '<select data-bind="' + b + k + '" aria-label="' + k + '">' + ops.map(function (q) { var v = Array.isArray(q) ? q[0] : q, l = Array.isArray(q) ? q[1] : q; return '<option value="' + esc(v) + '"' + (String(t[k] == null ? '' : t[k]) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>'; };
      h += '<tr><td><input data-bind="' + b + 'ad" value="' + esc(t.ad || '') + '" aria-label="Kat adı" style="min-width:120px"></td><td>' + sel('tip', KAT_TIP) + '</td><td>' + sel('bas', K) + '</td>' +
        '<td class="n"><input data-bind="' + b + 'sayi" class="num" inputmode="numeric" value="' + esc(t.sayi || '') + '" placeholder="1" style="width:64px" aria-label="Kat sayısı"></td>' +
        '<td class="n"><input data-bind="' + b + 'yuk" class="num" inputmode="decimal" value="' + esc(t.yuk || '') + '" placeholder="' + esc(String((S.R && S.R.ayar.katYuk) || 3).replace('.', ',')) + '" style="width:64px" aria-label="Kat yüksekliği"></td>' +
        '<td>' + esc(o.katlar.length ? o.katlar[0] + (o.katlar.length > 1 ? ' … ' + o.katlar[o.katlar.length - 1] : '') : '—') + '</td><td class="n">' + o.sablon + '</td><td class="n"><b>' + o.toplam + '</b></td>' +
        '<td><button class="icon del" data-act="katSil" data-i="' + i + '" type="button" aria-label="Kat tanımını sil" title="Sil (kopyalar da silinir)">×</button></td></tr>';
    });
    h += '</tbody></table></div>';
    var cak = katCakisma();
    if (cak.length) h += '<div class="banner" style="margin-top:10px">Tekrarlı katlarda tanım dışında da girilmiş daireler var: <b>' + esc(cak.map(function (a) { return a.ad + ' (' + a.kat + ')'; }).join(', ')) + '</b>. Bunlar kopyalarla aynı katta ayrıca sayılır. <button class="btn sm dan" data-act="katCakisSil" type="button">Bunları sil</button></div>';
    var bos = T.filter(function (t) { return !katOzet(t).sablon; });
    if (bos.length) h += '<p class="note" style="margin:8px 0 0">' + esc(bos.map(function (t) { return t.ad || 'Adsız'; }).join(', ')) + ': bu tanıma bağlı daire yok. Dairenin abone ayarlarında "Tekrarlı kat" alanından seçin.</p>';
    return h + '</section>';
  }
  function renderAboneler() {
    var P = S.P, abs = P.aboneler || [];
    var h = '<h2>Aboneler ve Yükleme Tabloları</h2><p class="lead">Her abone için linyeleri girin; sigorta, kesit ve faz dağılımı otomatik hesaplanır.</p>' + (S.shAcik ? sihirbazHtml() : '') + (S.katAcik || (S.P.katlar || []).length ? katPanelHtml() : '') + (S.plan ? '<section class="panel" id="planPanel" style="margin-bottom:18px">' + planIc() + '</section>' : '') +
      (S.planSon && !S.plan ? '<div class="banner" style="margin-bottom:14px"><b>Plandan aktarıldı.</b> Linye numaralarını ve sigortaları planın üzerine, her sembolün yanına yazan DXF\'i indirebilirsiniz (BEY_LINYE katmanı; planın kendisi değişmez). Hatları değiştirirseniz indirmeden önce değişiklikler de yansır. ' +
        '<div class="row" style="margin-top:8px"><button class="btn sm pri" data-act="planLinye" type="button">Linye numaralı planı indir (DXF)</button><button class="btn sm" data-act="planSonKapat" type="button">Kapat</button></div></div>' : '') + '<div class="ab-layout"><aside class="stack" style="gap:8px"><div class="row"><button class="btn sm pri" data-act="abEkle" type="button">+ Abone</button>' + kalipSecHtml() + '<button class="btn sm ikincil" data-act="shAc" type="button">Bina sihirbazı</button><button class="btn sm ikincil" data-act="katAc" type="button" title="Normal kat × 4 gibi tekrarlı katlar">Katlar</button><button class="btn sm ikincil" data-act="planAc" type="button">AutoCAD planından</button><span class="note">' + abs.length + ' abone</span></div>' +
      '<div class="ab-list" id="abListe"></div></aside><section id="abEditor" style="min-width:0"></section></div>' +
      '<section class="panel" id="mevcutPanel" style="margin-top:20px"></section>' +
      '<datalist id="aciklamaListe">' + H.ACIKLAMALAR.map(function (a) { return '<option value="' + esc(a) + '">'; }).join('') + '</datalist>';
    main.innerHTML = h;
    abListe(); abEditor(); mevcutPanel();
  }
  var MV_FAZ = [['', 'Oto'], 'Monofaze', 'Trifaze'];
  function mevcutPanel() {
    var el = $('#mevcutPanel'); if (!el) return;
    var mv = S.P.mevcutlar || [], kat = [['', '—']].concat(H.KATLAR.map(function (k) { return [k, k]; }));
    var sel = function (yol, v, ops, lab) { return '<select data-bind="' + yol + '" aria-label="' + lab + '">' + ops.map(function (o2) { var val = Array.isArray(o2) ? o2[0] : o2, l2 = Array.isArray(o2) ? o2[1] : o2; return '<option value="' + esc(val) + '"' + (String(val) === String(v || '') ? ' selected' : '') + '>' + esc(l2) + '</option>'; }).join('') + '</select>'; };
    var inp = function (yol, v, lab, num, w) { return '<input data-bind="' + yol + '" id="' + yol.replace(/\./g, '-') + '" value="' + esc(v == null ? '' : v) + '" aria-label="' + lab + '"' + (num ? ' class="num" inputmode="decimal"' : '') + (w ? ' style="width:' + w + '"' : '') + ' autocomplete="off">'; };
    var h = '<h3>Mevcut aboneler (yükleme tablosu olmadan)</h3>' +
      '<p class="note" style="margin:0 0 10px">Binadaki diğer aboneler: icmale, talep hesabına, ana besleme ve faz dağılımına girer. Sigorta ve kablo boşsa kuraldan gelir; yazılırsa yazıldığı gibi alınır ve kuralla karşılaştırılır (Excel icmalindeki mavi satırlar).</p>';
    if (mv.length) {
      h += '<div class="scroll"><table class="mv"><thead><tr><th class="c">No</th><th>Abone adı</th><th>Cinsi</th><th>Kat</th><th class="n">Kurulu (W)</th><th class="n">Talep (W)</th><th>Faz</th><th class="n">Sigorta (A)</th><th>Kablo</th><th class="n">Mesafe (m)</th><th></th></tr></thead><tbody>' +
        mv.map(function (m, j) {
          var y = 'mevcutlar.' + j + '.';
          return '<tr><td class="c calc">' + (j + 1) + '</td><td>' + inp(y + 'ad', m.ad, 'Abone adı', 0) + '</td><td>' + sel(y + 'cins', m.cins || 'KONUT', H.CINSLER, 'Cinsi') + '</td><td>' + sel(y + 'kat', m.kat, kat, 'Kat') + '</td>' +
            '<td>' + inp(y + 'kurulu', m.kurulu, 'Kurulu güç', 1, '84px') + '</td><td>' + inp(y + 'talep', m.talep, 'Talep güç', 1, '80px') + '</td><td>' + sel(y + 'faz', m.faz, MV_FAZ, 'Faz') + '</td>' +
            '<td>' + inp(y + 'sigorta', m.sigorta, 'Sigorta', 1, '64px') + '</td><td>' + inp(y + 'kesit', m.kesit, 'Kablo', 0, '96px') + '</td><td>' + inp(y + 'mesafe', m.mesafe, 'Mesafe', 1, '60px') + '</td>' +
            '<td style="white-space:nowrap"><button class="icon" data-act="mvKopya" data-i="' + j + '" type="button" aria-label="Satırı çoğalt" title="Çoğalt">⧉</button><button class="icon del" data-act="mvSil" data-i="' + j + '" type="button" aria-label="Sil">×</button></td></tr>' +
            '<tr class="not-satir mv-sonuc"><td colspan="11" class="note" id="mv' + j + 's"></td></tr>';
        }).join('') + '</tbody></table></div>';
    } else h += '<p class="note">Henüz mevcut abone yok.</p>';
    h += '<div class="row" style="margin-top:10px"><button class="btn sm pri" data-act="mvEkle" type="button">+ Mevcut abone</button><button class="btn sm" data-act="mvEkle5" type="button">+ 5 satır</button>' +
      '<button class="btn sm ikincil" data-act="mvYapistirAc" type="button">Excel\'den yapıştır</button>' + (mv.length ? '<button class="btn sm dan" data-act="mvTemizle" type="button">Tümünü sil</button>' : '') + '<span class="note" id="mvOzet"></span></div>' +
      '<div id="mvYapistir" hidden style="margin-top:10px"><textarea id="mvMetin" rows="5" style="width:100%" placeholder="Excel\'den satırları kopyalayıp buraya yapıştırın. Sütunlar: Abone adı, Kurulu (W), Talep (W), Cinsi, Sigorta, Kablo, Mesafe. Tüelsan icmalinin A–L sütunları da olduğu gibi yapıştırılabilir."></textarea>' +
      '<div class="row" style="margin-top:6px"><button class="btn sm pri" data-act="mvYapistirEkle" type="button">Satırları ekle</button><span class="note">Boş sütunlar otomatik hesaplanır.</span></div></div>';
    el.innerHTML = h;
    mevcutYenile();
  }
  function mevcutYenile() {
    var R = S.R; if (!R) return;
    var mv = S.P.mevcutlar || [], say = 0;
    R.icmal.forEach(function (o) {
      if (!o.mevcut) return; say++;
      var c = document.getElementById('mv' + o.mvIx + 's'); if (!c) return;
      c.innerHTML = '→ ' + esc(o.sigortaYazi) + ' · ' + esc(o.kabloYazi) + ' · ' + esc(o.otomat) + ' · ΔU ' + yuzde(o.du) + ' · toplam ' + yuzde(o.kumulatif) + ' · faz ' + o.atananFaz +
        (o.kuralFarki ? ' · <span class="chip warn">kuraldan farklı: ' + esc(o.notlar[1].replace(/^FARK - kural: /, 'kural ').replace(/\s*\(yazılı.*$/, '')) + '</span>' : '');
      var y = 'mevcutlar-' + o.mvIx + '-';
      var ph = function (id, v) { var e = document.getElementById(y + id); if (e) e.placeholder = v; };
      ph('talep', Math.round(o.talep)); ph('sigorta', o.sigortaKural == null ? '' : o.sigortaKural); ph('kesit', o.kesitKural ? (o.faz === 'Monofaze' ? '2x' : '4x') + o.kesitKural : ''); ph('mesafe', sayi(o.L));
    });
    var oz = $('#mvOzet');
    if (oz) { var t = R.icmal.filter(function (o) { return o.mevcut; }); oz.textContent = t.length ? t.length + ' mevcut abone · kurulu ' + sayi(t.reduce(function (s2, o) { return s2 + o.kurulu; }, 0)) + ' W · talep ' + sayi(t.reduce(function (s2, o) { return s2 + o.talep; }, 0)) + ' W' : ''; }
  }
  function mevcutYapistir(metin) {
    var mv = S.P.mevcutlar = S.P.mevcutlar || [], n = 0;
    var cinsBul = function (v) { var u = String(v || '').trim().toLocaleUpperCase('tr'); return H.CINSLER.indexOf(u) >= 0 ? u : ''; };
    var temiz = function (v) { v = String(v == null ? '' : v).trim(); return v === '-' ? '' : v; };
    String(metin || '').split(/\r?\n/).forEach(function (sat) {
      if (!sat.trim()) return;
      var c = sat.split(sat.indexOf('\t') >= 0 ? '\t' : ';').map(temiz);
      if (!c[0] || /^(sayaç panosu|abone)/i.test(c[0])) return;
      var m;
      if (c.length >= 10) m = { ad: c[0], kurulu: c[1], talep: c[2], cins: cinsBul(c[3]) || 'KONUT', sigorta: c[5], faz: /mono/i.test(c[9]) ? 'Monofaze' : (/tri|kombi|x5/i.test(c[9]) ? 'Trifaze' : ''), kesit: c[10], mesafe: c[11] || '' };
      else m = { ad: c[0], kurulu: c[1] || '', talep: c[2] || '', cins: cinsBul(c[3]) || 'KONUT', sigorta: c[4] || '', kesit: c[5] || '', mesafe: c[6] || '' };
      m.ad = m.ad.replace(/\s*\((mevcut|yeni)[^)]*\)\s*$/i, '');
      ['kurulu', 'talep', 'mesafe'].forEach(function (k) { m[k] = String(m[k] || '').replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, ''); });
      mv.push(m); n++;
    });
    return n;
  }
  function abListe() {
    var el = $('#abListe'); if (!el) return;
    el.innerHTML = (S.P.aboneler || []).map(function (ab, i) {
      var r = S.R && S.R.aboneler[i], o = S.R && S.R.icmal[i];
      var sorun = o && (o.notlar.length > 1 || o.kesit == null);
      return '<button class="ab-item" type="button" data-act="abSec" data-i="' + i + '" aria-current="' + (i === S.abSec) + '"><span class="ad"><span>' + esc(ab.ad || 'Adsız') + '</span>' +
        (o ? '<span class="chip ' + (sorun ? 'warn' : '') + '">' + esc(o.faz === 'Monofaze' ? '1F' : '3F') + '</span>' : '') + '</span>' +
        '<span class="mt">' + (r ? sayi(r.kurulu) + ' / ' + sayi(r.talep) + ' W' : '') + '</span>' +
        '<span class="mt">' + esc(ab.cins || 'KONUT') + (ab.kat ? ' · ' + esc(ab.kat) : '') + (ab.kopya ? ' · kopya' : ab.katTanim ? ' · şablon' : '') + '</span></button>';
    }).join('') || '<p class="note">Henüz abone yok.</p>';
    var mvn = (S.P.mevcutlar || []).length;
    if (mvn) el.innerHTML += '<button class="ab-item" type="button" data-act="mvKaydir" style="border-left-color:var(--mute-btn)"><span class="ad"><span>Mevcut aboneler</span><span class="chip">' + mvn + '</span></span><span class="mt">yükleme tablosu yok</span><span class="mt">aşağıdaki tabloda ↓</span></button>';
  }
  function abEditor() {
    var el = $('#abEditor'); if (!el) return;
    var i = S.abSec, ab = (S.P.aboneler || [])[i];
    if (!ab) { el.innerHTML = '<div class="panel"><p class="note">Soldan bir abone seçin ya da <b>+ Abone</b> ile ekleyin.</p></div>'; return; }
    var b = 'aboneler.' + i + '.';
    if (ab.kopya) {
      var sbI = (S.P.aboneler || []).map(function (q) { return q.uid; }).indexOf(ab.kopya.k), sb0 = S.P.aboneler[sbI], tn = sb0 && (S.P.katlar || []).filter(function (t) { return t.id === sb0.katTanim; })[0];
      el.innerHTML = '<div class="panel stack"><div class="row bas"><h2 style="margin:0">' + esc(ab.ad) + '</h2><span class="spacer"></span><span class="chip">' + esc(ab.kat) + '</span></div>' +
        '<div class="banner">Bu daire <b>' + esc(tn ? tn.ad || 'tekrarlı kat' : 'tekrarlı kat') + '</b> tanımından, <b>' + esc(sb0 ? sb0.ad : 'şablon') + '</b> dairesinin kopyası olarak kendiliğinden oluşturuldu. Linyeler, sayaç ve kablo şablondan gelir; değiştirmek için şablonu düzenleyin. Kat sayısı Katlar tablosundan değişir.</div>' +
        '<div class="row">' + (sbI >= 0 ? '<button class="btn sm pri" data-act="abSec" data-i="' + sbI + '" type="button">Şablona git: ' + esc(sb0.ad) + '</button>' : '') +
        '<button class="btn sm" data-act="kopyaAyir" type="button" title="Bu daire şablondan ayrılır ve tek başına düzenlenir; şablondaki sonraki değişiklikler buna yansımaz. Geri bağlanabilir.">Bu daireyi ayır, tek başına düzenle</button></div>' +
        '<p class="note">Kurulu ' + sayi((S.R && S.R.aboneler[i] || {}).kurulu || 0) + ' W · talep ' + sayi((S.R && S.R.aboneler[i] || {}).talep || 0) + ' W · ' + ab.hatlar.length + ' linye</p></div>';
      return;
    }
    var ayrikBant = '';
    if (ab.ayrik) {   // v134: şablondan ayrılmış kopya
      var sbA = (S.P.aboneler || []).filter(function (q) { return q.uid === ab.ayrik.k; })[0];
      ayrikBant = '<div class="banner">Bu daire ' + (sbA ? '<b>' + esc(sbA.ad) + '</b> şablonunun ' : 'bir şablonun ') + esc(ab.ayrik.f || '') + ' kopyasıydı; şablondan <b>ayrıldı</b>, tek başına düzenleniyor. Şablondaki değişiklikler buna yansımaz.' +
        (sbA ? ' <button class="btn sm" data-act="kopyaBagla" type="button" title="Yaptığınız değişiklikler silinir, daire yeniden şablonun kopyası olur">Şablona geri bağla</button>' : '') + '</div>';
    }
    var h = '<div class="panel stack">';
    h += '<div class="row bas"><h2 style="margin:0">' + esc(ab.ad || 'Adsız abone') + '</h2><span class="spacer"></span>' +
      // v164: çoğaltma ve kalıp tek açılır menüde
      '<details class="acilir"><summary class="btn sm">Çoğalt / kalıp ▾</summary><div class="acilir-ic">' +
      '<div class="row" style="gap:6px;align-items:center"><label class="note" for="cogN">Kopya sayısı</label><input id="cogN" class="num" style="width:56px" value="1" inputmode="numeric" aria-label="Kopya sayısı">' +
      '<button class="btn sm" data-act="abCogalt" type="button">Kopyala</button></div>' +
      '<button class="btn sm" data-act="kalipKaydet" type="button" title="Bu yükleme tablosunu kalıp olarak sakla">Kalıp olarak kaydet</button></div></details>' +
      (S.abSilOnay ? '<span class="confirm">Silinsin mi? <button class="btn sm dan" data-act="abSilEvet" type="button">Evet</button><button class="btn sm" data-act="abSilVazgec" type="button">Vazgeç</button></span>'
        : '<button class="btn sm dan" data-act="abSil" type="button">Sil</button>') + '</div>';
    h += ayrikBant;
    h += '<div class="fields">' +
      alan('Abone / pano adı', b + 'ad') +
      (S.P.tur === 'Güç artışı' ? alan('Durum', b + 'durum', { secenek: ['Güç artışı', 'Mevcut'], not: 'Güç artışı yapılacak abone / değişmeyecek mevcut abone' }) : alan('Durum', b + 'durum', { secenek: ['Yeni', 'Mevcut', 'Güç artışı'] })) +
      ((S.P.tur === 'Güç artışı' && ab.durum !== 'Mevcut') || ab.durum === 'Güç artışı' ? alan('Eski kurulu güç (W)', b + 'eskiGuc', { num: 1, ph: 'artıştan önceki güç', not: 'Kapakta mevcut / ilave güç için' }) : '') +
      alan('Abone cinsi', b + 'cins', { secenek: H.CINSLER }) +
      (ab.katTanim ? '<div class="f"><label>Kat</label><input value="' + esc(ab.kat || '') + '" disabled aria-label="Kat"><small>Tekrarlı katın ilk katı</small></div>' : alan('Kat', b + 'kat', { secenek: [['', '—']].concat(H.KATLAR.map(function (k) { return [k, k]; })), not: 'Kolon mesafesi kattan hesaplanır' })) +
      ((S.P.katlar || []).length ? alan('Tekrarlı kat', b + 'katTanim', { secenek: [['', 'Yok (çoğalmaz)']].concat(S.P.katlar.map(function (t) { var kl = H.katKatlari(t); return [t.id, (t.ad || 'Kat') + ' × ' + kl.length + (kl.length ? ' (' + kl[0] + (kl.length > 1 ? ' … ' + kl[kl.length - 1] : '') + ')' : '')]; })), not: 'Bu daire şablon olur, diğer katlarda kopyalanır' }) : '') +
      alan('Kolon mesafesi (m)', b + 'kolonMesafe', { num: 1, ph: 'oto' }) +
      alan('Kullanım alanı (m²)', b + 'alan', { num: 1, ph: '—', not: 'Aydınlatma en az 12 W/m² denetimi (EİTY md. 52 d-xi)' }) +
      alan('Sayaç tipi', b + 'sayacTipi', { secenek: [['', 'Oto'], 'Monofaze', 'Trifaze', 'Kombi', 'X5'] }) +
      alan('Sayaç önü sigorta (A)', b + 'sigorta', { num: 1, ph: 'oto' }) +
      alan('Sayaç önü sigorta Ik / kesme kapasitesi (kA)', b + 'kA', { ph: 'oto', liste: ['6', '10', '15', '25'], not: 'Boşsa: ≤32 A 6 kA, 40 A 10 kA (proje ayarı varsa o)', uzman: true }) +
      alan('Kolon kesiti (mm²)', b + 'kesit', { num: 1, ph: 'oto' }) +
      (function () {
        var ic = (S.R && S.R.icmal || []).filter(function (o) { return o.ad === ab.ad; })[0];
        if (!(ab.cins === 'TİCARETHANE' && ic && ic.talep > 9000)) return '';
        return alan('Kompanzasyon tek hat çizilsin mi?', b + 'kompTekHat', { secenek: [['', '— Seçiniz'], ['evet', 'Evet, çizilsin'], ['hayir', 'Hayır, çizilmesin']],
          not: 'Talep gücü ' + (Math.round(ic.talep / 10) / 100).toLocaleString('tr-TR') + ' kW (9 kW üstü ticarethane). Evet derseniz paftaya kompanzasyon pano detayı ve tek hat şeması eklenir.' });
      })() +
      alan('Kolon kablosu', b + 'kablo', { secenek: [['', 'Proje varsayılanı']].concat(H.KABLOLAR.map(function (k) { return [k, k]; })), uzman: true }) +
      alan('Ana bara fazı', b + 'baraFaz', { secenek: [['', 'Oto'], 'R', 'S', 'T'], not: 'Monofaze abone için; trifaze RST', uzman: true }) + '</div>';
    h += '<div class="kpis" id="abKpi"></div>';
    h += hatTablosu(ab.hatlar, b + 'hatlar.', 'h', '');
    h += '<div class="row"><button class="btn sm" data-act="hatEkle" type="button">+ Hat ekle</button><button class="btn sm ikincil" data-act="hatSirala" type="button" title="Büyük tek linyeli yükler önce, ardından prizler, aydınlatma en sonda">Sırala</button><button class="btn sm" data-act="fazOto" id="fazOtoBtn" type="button" hidden>Fazları otomatik dağıt</button><span class="note">Gri italik değerler otomatik gelir (Priz 300 W/sorti, 16 A · Aydınlatma 10 A · Fırın / makineler 1 sorti · Şarj ünitesi 7,4 kW, sigorta etiket akımından). Üzerine yazarsanız sizin değeriniz kullanılır.</span></div>';
    h += '<div id="abUyari"></div>';
    h += '<h3 style="margin-top:6px">Alt panolar <span class="note" style="text-transform:none;letter-spacing:0">(dubleks üst kat, bahçe, çatı katı vb.: daire panosundan beslenir; yalnız şarj ünitesi olan pano sayaç çıkışındaki baralı panodan beslenir)</span></h3>';
    (ab.altPanolar || []).forEach(function (al, k) {
      var ap = b + 'altPanolar.' + k + '.';
      h += '<div class="panel" style="background:var(--surface-2)"><div class="row"><div class="fields" style="flex:1">' + alan('Alt pano adı', ap + 'ad') + alan('Kat', ap + 'kat', { secenek: [['', 'Oto: bir üst kat' + (((S.R && S.R.aboneler[i] && S.R.aboneler[i].altlar || [])[k] || {}).kat ? ' (' + S.R.aboneler[i].altlar[k].kat + ')' : '')], ['Aynı kat', 'Daireyle aynı kat']].concat(H.KATLAR.map(function (q) { return [q, q]; })), not: 'Villa / dubleks üst katı kolon şemasında o kata çizilir' }) + alan('Besleme mesafesi (m)', ap + 'mesafe', { num: 1, ph: S.R ? S.R.ayar.linyeVars : 15 }) +
        alan('Besleme', ap + 'trifaze', { secenek: [['', 'Oto (güce göre)'], ['Evet', 'Trifaze']] }) + alan('Sigorta (A)', ap + 'sigorta', { secenek: [['', 'Oto (güce göre)']].concat([16, 20, 25, 32, 40, 50, 63].map(function (x) { return [String(x), x + ' A']; })) }) + alan('Besleme kesiti (mm²)', ap + 'kesit', { secenek: [['', 'Oto (sigortaya göre)']].concat([2.5, 4, 6, 10, 16, 25].map(function (x) { return [String(x), String(x).replace('.', ',') + ' mm²']; })) }) + '</div><button class="btn sm dan" data-act="altSil" data-k="' + k + '" type="button">Alt panoyu sil</button></div>' +
        '<p class="note" id="a' + k + 'ozet" style="margin:6px 0"></p>' + hatTablosu(al.hatlar || [], ap + 'hatlar.', 'a' + k + 'h', k) +
        '<div class="row" style="margin-top:6px"><button class="btn sm" data-act="altHatEkle" data-k="' + k + '" type="button">+ Hat ekle</button></div></div>';
    });
    h += '<div class="row"><button class="btn sm" data-act="altEkle" type="button">+ Alt pano</button></div>';
    h += '</div>';
    el.innerHTML = h;
    hesapYenileAbone();
  }
  function hatTablosu(hatlar, yolOn, idOn, altK) {
    var alt = altK !== '' && altK != null, dk = alt ? ' data-k="' + altK + '"' : '';
    var h = '<div class="scroll"><table class="hat"><thead><tr><th class="c">No</th><th>Açıklama</th><th class="n">Sorti / ışık</th><th class="n">Güç (W)</th><th class="n">Sigorta (A)</th><th class="c">Eğri</th><th class="n">Mesafe (m)</th><th class="c">Faz</th><th>Cinsi</th><th class="n">ΔU</th><th></th></tr></thead><tbody>';
    hatlar.forEach(function (x, j) {
      var p = yolOn + j + '.', id = idOn + j;
      h += '<tr><td class="c calc no" data-l="Linye">' + (j + 1) + '</td>' +
        '<td class="w-ac"><input list="aciklamaListe" data-bind="' + p + 'aciklama" value="' + esc(x.aciklama) + '" aria-label="Açıklama"></td>' +
        '<td class="w-s"><input class="num" inputmode="decimal" id="' + id + 'adet" data-bind="' + p + 'adet" value="' + esc(x.adet) + '" aria-label="Sorti"></td>' +
        '<td class="w-n"><input class="num" inputmode="decimal" id="' + id + 'guc" data-bind="' + p + 'guc" value="' + esc(x.guc) + '" aria-label="Güç"></td>' +
        '<td class="w-s"><input class="num" inputmode="text" autocomplete="off" id="' + id + 'sig" data-bind="' + p + 'sigorta" value="' + esc(x.sigorta) + '" aria-label="Sigorta" title="16 ya da trifaze için 3x16 yazabilirsiniz"></td>' +
        '<td><select id="' + id + 'egri" data-bind="' + p + 'egri" aria-label="Eğri"><option value="">Oto</option><option' + (x.egri === 'B' ? ' selected' : '') + '>B</option><option' + (x.egri === 'C' ? ' selected' : '') + '>C</option></select></td>' +
        '<td class="w-s"><input class="num" inputmode="decimal" id="' + id + 'mes" data-bind="' + p + 'mesafe" value="' + esc(x.mesafe) + '" aria-label="Hat mesafesi"></td>' +
        '<td><select id="' + id + 'faz" data-bind="' + p + 'faz" aria-label="Faz"><option value="">Oto</option>' + ['R', 'S', 'T', 'RST'].map(function (f) { return '<option' + (x.faz === f ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select></td>' +
        '<td class="calc" id="' + id + 'cins"></td><td class="n calc" id="' + id + 'du"></td>' +
        '<td class="islem" style="white-space:nowrap"><button class="icon" data-act="' + (alt ? 'altHatYukari' : 'hatYukari') + '" data-j="' + j + '"' + dk + ' aria-label="Yukarı" type="button">↑</button><button class="icon" data-act="' + (alt ? 'altHatAsagi' : 'hatAsagi') + '" data-j="' + j + '"' + dk + ' aria-label="Aşağı" type="button">↓</button><button class="icon" data-act="' + (alt ? 'altHatKopya' : 'hatKopya') + '" data-j="' + j + '"' + dk + ' aria-label="Satırı kopyala" title="Satırı kopyala (Ctrl+D)" type="button">⧉</button><button class="icon del" data-act="' + (alt ? 'altHatSil' : 'hatSil') + '" data-j="' + j + '"' + dk + ' aria-label="Hattı sil" type="button">×</button></td></tr>';
    });
    return h + '</tbody></table></div>';
  }
  function hatHesapYaz(hatlar, idOn, linyeVars) {
    hatlar.forEach(function (x, j) {
      var id = idOn + j;
      var set = function (k, v) { var e = document.getElementById(id + k); if (e) e.placeholder = v == null ? '' : v; };
      set('adet', x.adetOto ? x.adet : ''); set('guc', x.gucOto ? x.guc : ''); set('sig', x.sigortaOto ? (x.faz === 'RST' ? '3x' : '') + x.sigorta : ''); set('mes', linyeVars);
      var eg = document.getElementById(id + 'egri'); if (eg) eg.options[0].textContent = 'Oto (' + (H.TUR[x.tur] ? H.TUR[x.tur][7] : 'B') + ')';
      var fz = document.getElementById(id + 'faz'); if (fz) fz.options[0].textContent = !fz.value && x.faz && (x.onerilenFaz || x.kutup === 3) ? 'Oto (' + x.faz + ')' : 'Oto';
      var c = document.getElementById(id + 'cins'); if (c) c.innerHTML = esc(x.cinsi || '') + (x.ksYetersiz ? ' <span class="chip warn" title="Linye sonunda kısa devre akımı otomatı manyetik bölgede açtırmaya yetmiyor">Ik</span>' : '');
      var d = document.getElementById(id + 'du'); if (d) d.textContent = x.du != null ? yuzde(x.du) : '';
    });
  }
  function hesapYenileAbone() {
    var i = S.abSec, r = S.R && S.R.aboneler[i], o = S.R && S.R.icmal[i];
    if (!r) return;
    hatHesapYaz(r.hatlar.slice(0, (r.girdi.hatlar || []).length), 'h', S.R.ayar.linyeVars);
    (r.altlar || []).forEach(function (al, k) {
      hatHesapYaz(al.hatlar, 'a' + k + 'h', S.R.ayar.linyeVars);
      var oz = document.getElementById('a' + k + 'ozet');
      var hb = r.hatlar[(r.girdi.hatlar || []).length + k];
      if (oz) oz.textContent = 'Kurulu ' + sayi(al.kurulu) + ' W · besleme ' + (al.besleme.rst ? '3x' : '1x') + al.besleme.sigorta + ' A' + (al.besleme.elle ? ' (elle; oto ' + al.besleme.sigortaOto + ' A)' : '') + (al.besleme.yetersiz ? ' · UYARI: yük akımı ' + sayi(al.besleme.I) + ' A, sigorta küçük' : '') + ', ' + String(al.besleme.kesit).replace('.', ',') + ' mm²' +
        (hb && hb.faz ? ', faz ' + hb.faz : '') + (hb && hb.du != null ? ' · besleme ΔU ' + yuzde(hb.du) : '') + ' · alt pano dengesizliği %' + sayi(al.dengesizlik * 100);
    });
    var fk = document.getElementById('f-aboneler-' + i + '-kA'); if (fk && !o.kAElle) fk.placeholder = 'oto: ' + String(o.kA || '').replace('kA', ' kA');
    var fs = document.getElementById('f-aboneler-' + i + '-sigorta'); if (fs) fs.placeholder = 'oto: ' + (o.sigorta || '');
    var f = r.faz, top = f.R + f.S + f.T || 1;
    var k = $('#abKpi');
    if (k) k.innerHTML = [['Kurulu', sayi(r.kurulu) + ' W', 'talep ' + sayi(r.talep) + ' W'], ['Sayaç önü sigorta', o.sigortaYazi + ' A', o.faz + ' · ' + String(o.kA || '').replace('kA', ' kA')],
      ['Kolon', o.kabloYazi, sayi(o.L) + ' m'], ['ΔU toplam', yuzde(o.kumulatif), 'kolon ' + yuzde(o.du)]]
      .concat(+r.girdi.eskiGuc > 0 && ((S.P.tur === 'Güç artışı' && r.girdi.durum !== 'Mevcut') || r.girdi.durum === 'Güç artışı') ? [['İlave güç', '+' + sayi(r.kurulu - r.girdi.eskiGuc) + ' W', sayi(+r.girdi.eskiGuc) + ' → ' + sayi(r.kurulu) + ' W']] : [])
      .map(function (x) { return '<div class="kpi"><b>' + esc(x[0]) + '</b><span title="' + esc(x[1]) + '">' + esc(x[1]) + '</span>' + (x[2] ? '<i>' + esc(x[2]) + '</i>' : '') + '</div>'; }).join('') +
      '<div class="kpi"><b>Faz yükü · dengesizlik %' + sayi(r.dengesizlik * 100) + '</b><span class="faz-lej" style="font-size:13px;color:var(--ink)"><span><i style="background:#8b5a2b"></i>R ' + sayi(f.R) + '</span><span><i style="background:#23262b"></i>S ' + sayi(f.S) + '</span><span><i style="background:#9aa0a8"></i>T ' + sayi(f.T) + '</span></span>' +
      '<div class="fazbar"><i class="R" style="width:' + (100 * f.R / top) + '%"></i><i class="S" style="width:' + (100 * f.S / top) + '%"></i><i class="T" style="width:' + (100 * f.T / top) + '%"></i></div></div>';
    var fb = $('#fazOtoBtn');
    if (fb) { fb.hidden = !r.elleFaz; fb.textContent = 'Fazları otomatik dağıt (dengesizlik %' + sayi(r.otoDengesizlik * 100) + ')'; }
    var u = $('#abUyari');
    if (u) {
      var not = o.notlar.slice(1);
      var ls = r.hatlar.filter(function (x) { return x.ksYetersiz; }).length;
      if (ls) not.push(ls + ' hatta linye sonu kısa devre akımı yetersiz (Ik işaretli)');
      u.innerHTML = not.length ? '<div class="banner warn">' + not.map(esc).join(' · ') + '</div>' : '';
    }
    abListe();
  }

