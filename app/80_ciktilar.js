  // ------------------------------------------------------------ teslim dosyası: tüm PDF çıktıları tek dosyada (pdf-lib ile birleştirilir)
  var PDFLIB_URL = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js', pdfLibSoz = null;
  function pdfLibYukle() {
    if (window.PDFLib) return Promise.resolve(window.PDFLib);
    if (!pdfLibSoz) pdfLibSoz = new Promise(function (ok, red) {
      var sc = document.createElement('script'); sc.src = PDFLIB_URL; sc.onload = function () { window.PDFLib ? ok(window.PDFLib) : red(new Error('pdf-lib')); };
      sc.onerror = function () { pdfLibSoz = null; red(new Error('pdf-lib yüklenemedi')); }; document.head.appendChild(sc);
    });
    return pdfLibSoz;
  }
  function teslimParcalari() {
    var L = [['Onay dosyası (kapak, raporlar, hesaplar, tablolar)', onayPdf], ['Elektrik paftası', paftaPdf]];
    try { var Hz = window.TuelsanSema.zayifHesap(S.P, S.R); if (Hz && Hz.daireler.some(function (q) { return q.dahil; })) { L.push(['Zayıf akım paftası', zayifPdf]); L.push(['Kuvvetli + zayıf akım kolon şeması', birlesikPdf]); } } catch (e) { }
    L.push(['Hesap föyü', foyPdf]); L.push(['Ölçüm ve test tutanağı', tutanakPdf]);
    try { if (malzemeListe().length) L.push(['Malzeme listesi', function () { malzemePdf(false); }]); } catch (e) { }   // v147: fiyatsız
    if (window.TuelsanKat && tpPaftalar().length) L.splice(2, 0, ['Elektrik tesisat planı', tpPdf]);
    if (window.TuelsanGes && gesAktif()) L.push(['Çatı GES projesi', gesPdf]);
    return L;
  }
  function teslimPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var parca = [], hata = [];
    teslimParcalari().forEach(function (q) {
      PAKET = { liste: [], klasor: '' };
      try { q[1](); } catch (e) { console.error(e); }
      var f = PAKET.liste.filter(function (x) { return /\.pdf$/i.test(x.ad); })[0]; PAKET = null;
      if (f) parca.push({ ad: q[0], veri: f.veri }); else hata.push(q[0]);
    });
    if (!parca.length) { toast('PDF oluşturulamadı'); return; }
    toast('Teslim dosyası birleştiriliyor…');
    pdfLibYukle().then(function (PL) {
      var hedef, sayfa = [];
      return PL.PDFDocument.create().then(function (d) { hedef = d; return parca.reduce(function (pr, q) {
        return pr.then(function () { return PL.PDFDocument.load(q.veri).then(function (src) { return hedef.copyPages(src, src.getPageIndices()).then(function (pg) { q.bas = hedef.getPageCount() + 2; pg.forEach(function (x) { hedef.addPage(x); }); q.son = hedef.getPageCount() + 1; }); }); });
      }, Promise.resolve()); }).then(function () {
        // içindekiler sayfası (en başa)
        var P = S.P, R = S.R, M = S.M || {}, b = P.bilgi || {}, doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
        doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
        doc.setFont('TS', 'bold'); doc.setFontSize(18); doc.text('TESLİM DOSYASI', 105, 40, { align: 'center' });
        doc.setFont('TS', 'normal'); doc.setFontSize(11);
        var y = 54, satir = function (a, v) { doc.setFont('TS', 'bold'); doc.text(a, 25, y); doc.setFont('TS', 'normal'); doc.text(String(v || '—'), 75, y); y += 7; };
        satir('Proje', P.ad); satir('Yapı sahibi', P.musteri); satir('Adres', [P.il, P.ilce, P.mahalle].filter(Boolean).join(' / ') + (P.ada ? ' · Ada ' + P.ada : '') + (P.parsel ? ' Parsel ' + P.parsel : ''));
        satir('Proje türü', P.tur); satir('Kurulu / talep güç', sayi(R.toplamKurulu) + ' W / ' + sayi(R.toplamTalep) + ' W'); satir('Müellif', [M.muellifAd, M.unvan, M.odaSicil ? 'Oda sicil ' + M.odaSicil : ''].filter(Boolean).join(', '));
        var tk = P.takip || {}; if (tk.rev) satir('Revizyon', 'REV. ' + tk.rev); satir('Tarih', bugunTr());
        y += 6; doc.setFont('TS', 'bold'); doc.setFontSize(13); doc.text('İÇİNDEKİLER', 25, y); y += 9; doc.setFontSize(11);
        parca.forEach(function (q, i) {
          doc.setFont('TS', 'normal'); doc.text((i + 1) + '.  ' + q.ad, 25, y);
          var sy = q.bas === q.son ? 's. ' + q.bas : 's. ' + q.bas + '–' + q.son; doc.text(sy, 185, y, { align: 'right' });
          doc.setDrawColor(190); doc.setLineDashPattern([0.6, 1.2], 0); doc.line(25 + doc.getTextWidth((i + 1) + '.  ' + q.ad) + 2, y - 0.8, 183 - doc.getTextWidth(sy), y - 0.8); doc.setLineDashPattern([], 0);
          y += 8;
        });
        var kr = R.kontrol.filter(function (k) { return k.seviye === 'KRİTİK'; });
        if (kr.length) { y += 4; doc.setTextColor(170, 30, 30); doc.setFont('TS', 'bold'); doc.text('Dikkat: ' + kr.length + ' kritik kontrol açık (başvurudan önce düzeltin).', 25, y); doc.setTextColor(0); }
        if (hata.length) { y += 8; doc.setFont('TS', 'normal'); doc.setFontSize(9); doc.text('Oluşturulamayan: ' + hata.join(', '), 25, y); }
        return PL.PDFDocument.load(doc.output('arraybuffer')).then(function (ic) { return hedef.copyPages(ic, [0]).then(function (pg) { hedef.insertPage(0, pg[0]); }); });
      }).then(function () { hedef.setTitle((S.P.ad || 'Proje') + ' · Teslim dosyası'); hedef.setAuthor('BEY PROJE'); return hedef.save(); })
        .then(function (bytes) { dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + '_Teslim_Dosyasi.pdf', bytes); if (hata.length) setTimeout(function () { toast('Eklenemeyen: ' + hata.join(', ')); }, 1800); });
    }).catch(function (e) { console.error(e); toast('Teslim dosyası birleştirilemedi: ' + (e && e.message || 'hata')); });
  }
  var PAKET = null;   // proje paketi toplanırken dosyalar indirilmez, buraya eklenir
  function bayt(v) { if (v instanceof Uint8Array) return v; if (v instanceof ArrayBuffer) return new Uint8Array(v); if (ArrayBuffer.isView(v)) return new Uint8Array(v.buffer, v.byteOffset, v.byteLength); return new TextEncoder().encode(String(v)); }
  // v187: DXF üretimi tek noktadan; Müellif ve firma ayarındaki katman adı seçimi (e-PYS adları taslak esaslıdır) uygulanır
  function dxfKat() { return (S.M && S.M.dxfKatman) === 'epys' ? 'epys' : ''; }
  function dxfUret(E) { return window.TuelsanSema.dxf(E, { katman: dxfKat(), surum: (S.M && S.M.dxfSurum) === 'r12' ? 'r12' : '' }); }
  function dxfKaydet(ad, veri) { if (PAKET) dosyaKaydet(ad, veri); else dosyaKaydet(ad.replace(/\.dxf$/, '.zip'), window.TuelsanSema.zip([{ ad: ad, veri: veri }])); }
  function yedekJson() { dosyaKaydet(dosyaAdi('json'), JSON.stringify({ format: 'tuelsan-proje', surum: 1, proje: S.P }, null, 1)); }
  // v159: "Kütüphanedeki belgeleri ekle" işaretliyse belgeler önce okunur (zaman uyumsuz), sonra paket kurulur (7_Belgeler/)
  function paketIndir() {
    if (!S.P.paketBelge || !S.P.id) return paketKur([]);
    toast('Belgeler okunuyor…');
    dokTumVeri(S.P.id).then(function (L) { paketKur(L); }, function (e) { toast('Belgeler okunamadı, paket belgesiz kuruluyor: ' + (e && e.message || e)); paketKur([]); });
  }
  function paketKur(belgeler) {
    var kok = dosyaAdi('x').replace(/\.x$/, ''), hata = [];
    PAKET = { liste: [], klasor: '' };
    var adim = function (klasor, ad, f) { var n0 = PAKET.liste.length; PAKET.klasor = klasor; try { f(); } catch (e) { console.error(e); } if (PAKET.liste.length === n0) hata.push(ad); };
    adim('1_Basvuru/', 'Onay dosyası (PDF)', onayPdf);
    if (((S.P.takip || {}).anliklar || []).length) { var r0 = PAKET.liste.length; try { revPdf(); } catch (e) { console.error(e); } if (PAKET.liste.length > r0) PAKET.liste[PAKET.liste.length - 1].ad = '1_Basvuru/' + PAKET.liste[PAKET.liste.length - 1].ad.replace(/^.*\//, ''); }
    adim('2_Pafta/', 'Elektrik paftası (PDF)', paftaPdf);
    adim('2_Pafta/', 'Elektrik paftası (DXF)', paftaDxf);
    adim('3_Semalar/', 'Kolon şeması (PDF)', semaPdf);
    adim('3_Semalar/', 'Kolon şeması (DXF)', semaDxf);
    adim('3_Semalar/', 'Tek hat şemaları (PDF)', tekHatPdf);
    adim('3_Semalar/', 'Tek hat şemaları (DXF)', tekHatDxf);
    adim('3_Semalar/', 'Hesaplar (PDF)', hesapPdf);
    adim('3_Semalar/', 'Hesap föyü (PDF)', foyPdf);
    adim('3_Semalar/', 'Ölçüm tutanağı (PDF)', tutanakPdf);
    adim('3_Semalar/', 'Sayaç panosu (PDF)', panoPdf);
    adim('3_Semalar/', 'Sayaç panosu (DXF)', panoDxf);
    adim('4_Evraklar/', 'Word evrakları', function () { Object.keys(EVRAK).forEach(function (ad) { dosyaKaydet(kok + '_' + ad, evrakDoldur(ad).veri); }); });
    if (tpPaftalar().length) { adim('3_Semalar/', 'Tesisat planı (PDF)', tpPdf); adim('3_Semalar/', 'Tesisat planı (DXF)', tpDxf); }
    if (gesAktif()) { adim('3_Semalar/', 'Çatı GES projesi (PDF)', gesPdf); adim('3_Semalar/', 'Çatı GES projesi (DXF)', gesDxf); }
    adim('5_Tablolar/', 'Proje tabloları (PDF)', pdfOlustur);
    adim('5_Tablolar/', 'Excel tabloları (XLSX)', xlsxOlustur);
    adim('5_Tablolar/', 'Malzeme listesi (PDF)', function () { malzemePdf(false); });
    adim('5_Tablolar/', 'Malzeme listesi (CSV)', function () { dosyaKaydet(dosyaAdi('csv').replace(/\.csv$/, '') + '_Malzeme_Listesi.csv', malzemeCsvVeri(true)); });   // v147; v150: fiyatsız (paket müşteriye verilebilir)
    adim('6_Yedek/', 'Proje yedeği (JSON)', yedekJson);
    adim('8_Portal/', 'Portal bilgileri', function () {   // v186: SEDAŞ portalına girilecek bilgilerin okunur listesi + abone tablosu
      var parcalar = portalVerisi().split('§').slice(1), satir = ['SEDAŞ PORTAL BİLGİLERİ (' + (S.P.ad || '') + ')', ''];
      parcalar.forEach(function (q) { var i = q.indexOf('=>'); if (i > 0 && q.slice(0, i).charAt(0) !== '@') satir.push(q.slice(0, i).replace(/^\?/, '') + ': ' + q.slice(i + 2)); });
      dosyaKaydet('portal_bilgileri.txt', '\ufeff' + satir.join('\r\n') + '\r\n');
      dosyaKaydet('abone_tablosu.tsv', '\ufeff' + ['Blok\tPano\tDerinlik\tEn\tBoy\tBağımsız No\tTesisat Türü\tKurulu Güç (kW)\tTalep Güç (kW)\tSayaç Cinsi'].concat(portalAboneTablosu()).join('\r\n') + '\r\n');
    });
    var kul = {}; belgeler.forEach(function (b) { var ad = String(b.ad || 'belge').replace(/[\\/:*?"<>|]+/g, '_'), k = ad, n = 2; while (kul[k]) { k = ad.replace(/(\.[^.]+)?$/, '_' + (n++) + '$1'); } kul[k] = 1; PAKET.liste.push({ ad: '7_Belgeler/' + k, veri: b.veri }); });
    var L = PAKET.liste; PAKET = null;
    var R = S.R, ic = ['BEY PROJE · PROJE PAKETİ', 'Proje: ' + (S.P.ad || ''), 'Tarih: ' + new Date().toLocaleString('tr-TR'), 'Abone: ' + R.icmal.length + ' · kurulu güç ' + sayi(R.toplamKurulu) + ' W · talep gücü ' + sayi(R.toplamTalep) + ' W', '',
      'İÇİNDEKİLER'].concat(L.map(function (f) { return '  ' + f.ad; }));
    try {   // v186: teslim öncesi hazırlık özeti
      var tm = teslimMaddeleri(), te = tm.filter(function (q) { return q.durum === 'eksik'; }), tu = tm.filter(function (q) { return q.durum === 'uyari'; });
      ic = ic.concat(['', 'TESLİM ÖNCESİ HAZIRLIK: ' + (tm.length - te.length - tu.length) + '/' + tm.length + ' madde tamam' + (te.length ? ', ' + te.length + ' eksik' : '') + (tu.length ? ', ' + tu.length + ' öneri' : '')],
        te.map(function (q) { return '  EKSİK: ' + q.grup + ' / ' + q.ad + (q.not ? ' (' + q.not + ')' : ''); }), tu.map(function (q) { return '  ÖNERİ: ' + q.grup + ' / ' + q.ad + (q.not ? ' (' + q.not + ')' : ''); }));
    } catch (e) { console.error(e); }
    var kr = R.kontrol.filter(function (k) { return k.seviye === 'KRİTİK'; });
    if (kr.length) ic = ic.concat(['', 'KRİTİK KONTROLLER (başvurudan önce düzeltin)'], kr.map(function (k) { return '  - ' + k.ad + ': ' + k.deger + (k.aciklama ? ' (' + k.aciklama + ')' : ''); }));
    if (hata.length) ic = ic.concat(['', 'OLUŞTURULAMAYANLAR'], hata.map(function (h) { return '  - ' + h; }));
    L.unshift({ ad: '0_Icindekiler.txt', veri: new TextEncoder().encode('\ufeff' + ic.join('\r\n') + '\r\n') });
    dosyaKaydet(kok + '_Proje_Paketi.zip', window.TuelsanSema.zip(L));
    if (hata.length) setTimeout(function () { toast('Pakete eklenemeyen: ' + hata.join(', ')); }, 1800);
  }
  function dosyaKaydet(ad, veri) {
    if (PAKET) { PAKET.liste.push({ ad: PAKET.klasor + ad, veri: bayt(veri) }); return; }
    var c = window.claude;
    if (!c || !c.use) {   // v206: claude.ai dışında (GitHub sayfası, bilgisayara kaydedilmiş dosya) tarayıcının kendi indirmesi
      try { var u = URL.createObjectURL(new Blob([veri])), k = document.createElement('a'); k.href = u; k.download = ad; document.body.appendChild(k); k.click(); setTimeout(function () { URL.revokeObjectURL(u); k.remove(); }, 1500); toast(ad + ' indirildi'); } catch (e) { toast('Bu görünümde dosya indirilemiyor'); }
      return;
    }
    c.use('downloads').then(function (dl) {
      if (!dl) { toast('Bu görünümde dosya indirilemiyor'); return; }
      return dl.save({ filename: ad, data: veri }).then(function () { toast(ad + ' hazır'); }, function (e) {
        if (e && e.code === 'declined') return; toast('İndirilemedi: ' + ((e && e.message) || 'hata'));
      });
    });
  }
  function dosyaAdi(uzanti) { return ((S.P.ad || 'proje').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'proje') + '.' + uzanti; }

  function hatAciklama(r, j, gh) { var g = (gh || r.girdiHatlar || (r.girdi && r.girdi.hatlar) || [])[j]; return (g && g.aciklama) || ''; }
  function yuklemeSatirlari(r, gh) {
    return r.hatlar.map(function (x, j) {
      if (x.barali && r.barali) return null;   // v205: baralı panodaki şarj çıkışı kendi tablosunda
      var ac = x.aciklamaYazi && x.no ? x.aciklamaYazi : hatAciklama(r, j, gh), isik = /aydınlatma|ışık/i.test(ac);
      return [x.no || j + 1, isik ? '-' : (x.adet || '-'), isik ? (x.adet || '-') : '-', x.sigorta ? (x.faz === 'RST' ? '3x' : '') + x.sigorta : '', x.cinsi, x.guc || '', x.faz === 'R' ? 'x' : '', x.faz === 'S' ? 'x' : '', x.faz === 'T' ? 'x' : '', x.faz === 'RST' ? 'x' : '', ac, x.mesafe != null ? x.mesafe : ''];
    }).filter(Boolean);
  }
  function sortiToplam(r, gh, isikMi) { return r.hatlar.reduce(function (s2, x, j) { var i2 = /aydınlatma|ışık/i.test(hatAciklama(r, j, gh)); return s2 + (i2 === isikMi ? (+x.adet || 0) : 0); }, 0); }
  var YUK_BAS = ['LİNYE NO', 'PRİZ', 'IŞIK', 'AMP.(A)', 'CİNSİ', 'GÜCÜ (W)', 'R', 'S', 'T', 'RST', 'AÇIKLAMA', 'HAT MES. (m)'];
  var IC_BAS = ['SAYAÇ PANOSU', 'KURULU GÜÇ (W)', 'TALEP GÜÇ (W)', 'ABONE CİNSİ', 'SAYAÇ AMPER', 'SİGORTA', 'kA', 'ŞALTER KAR.', 'KAÇAK AKIM RÖLESİ', 'FAZ / SAYAÇ TİPİ', 'KABLO KESİTİ', 'MESAFE (m)', 'GERİLİM DÜŞÜMÜ (%)'];
  function icmalSatirlari(R) {
    var rows = R.icmal.map(function (o) { return [o.baslik, Math.round(o.kurulu), Math.round(o.talep), o.cins, o.sayacAmper, o.sigortaYazi, o.kA, o.otomat, o.kar, o.sayacTipi, o.kabloYazi, o.L, o.du != null ? +o.du.toFixed(2) : '']; });
    var a = R.ana;
    rows.push(['TOPLAM', Math.round(a.kurulu), Math.round(a.talep), '', '', a.sigortaYazi, a.sigortaVar ? a.kA : '—', a.sigortaVar ? (a.tipYazi || 'Kompakt') : '—', a.kar, 'Trifaze', a.kabloYazi, a.beslemeVar ? a.L : '—', a.beslemeVar && a.du != null ? +a.du.toFixed(2) : '—']);
    return rows;
  }
  function pdfOlustur() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
    doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
    tablolariEkle(doc, true);
    var n = doc.getNumberOfPages();
    for (var p = 1; p <= n; p++) { doc.setPage(p); doc.setFontSize(7.5); doc.setTextColor(120); doc.text('Bey Proje · ' + new Date().toLocaleDateString('tr-TR') + ' · Sayfa ' + p + ' / ' + n, 283, 203, { align: 'right' }); }
    dosyaKaydet(dosyaAdi('pdf'), doc.output('arraybuffer'));
  }
  function tablolariEkle(doc, ilkSayfa) {
    var R = S.R, P = S.P;
    if (!ilkSayfa) doc.addPage('a4', 'landscape');
    doc.setFont('TS', 'bold');
    var lac = [20, 40, 90];
    var bas = function (t) { doc.setFont('TS', 'bold'); doc.setFontSize(13); doc.setTextColor(20, 40, 90); doc.text(t, 14, 14); doc.setFont('TS', 'normal'); doc.setFontSize(8.5); doc.setTextColor(90);
      doc.text([(P.ad || 'Adsız proje'), [P.il, P.ilce, P.mahalle].filter(Boolean).join(' / ') + (P.ada ? '  Ada ' + P.ada : '') + (P.parsel ? '  Parsel ' + P.parsel : '')].filter(Boolean), 283, 10, { align: 'right' }); doc.setTextColor(0); };
    var stil = { font: 'TS', fontSize: 8, cellPadding: 1.4, lineColor: [150, 160, 180], lineWidth: 0.15, textColor: [20, 25, 35] };
    var bs = { font: 'TS', fontStyle: 'bold', fillColor: lac, textColor: 255, halign: 'center', valign: 'middle' };
    bas('YÜKLEME TABLOLARI');
    var y = 20;
    var tabloCiz = function (r, gh, baslik, body, i, son) {
      doc.autoTable({ startY: y, head: [[{ content: baslik, colSpan: 12, styles: { halign: 'left', fillColor: [227, 233, 246], textColor: [20, 40, 90] } }], YUK_BAS],
        body: body, styles: stil, headStyles: bs, theme: 'grid', margin: { left: 14, right: 14 },
        columnStyles: { 0: { halign: 'center', cellWidth: 16 }, 1: { halign: 'center', cellWidth: 14 }, 2: { halign: 'center', cellWidth: 14 }, 3: { halign: 'center', cellWidth: 16 }, 4: { cellWidth: 26 }, 5: { halign: 'right', cellWidth: 20 },
          6: { halign: 'center', cellWidth: 14 }, 7: { halign: 'center', cellWidth: 14 }, 8: { halign: 'center', cellWidth: 14 }, 9: { halign: 'center', cellWidth: 14 }, 11: { halign: 'right', cellWidth: 22 } } });
      y = doc.lastAutoTable.finalY + 6;
      if (y > 175 && !son) { doc.addPage('a4', 'landscape'); bas('YÜKLEME TABLOLARI'); y = 20; }
    };
    var toplamSatir = function (r, gh, ek) {
      return [{ content: 'TOPLAM', styles: { fontStyle: 'bold' } }, sortiToplam(r, gh, false), sortiToplam(r, gh, true), '', '', { content: sayi(r.kurulu), styles: { fontStyle: 'bold' } },
        sayi(r.faz.R), sayi(r.faz.S), sayi(r.faz.T), '', { content: ek, colSpan: 2 }];
    };
    R.aboneler.forEach(function (r, i) {
      var o = R.icmal[i], Dr = r.daire || r, bp = window.TuelsanSema.baraliPano(r, o);
      var body = yuklemeSatirlari(r);
      var priz = sortiToplam(r, null, false), isik = sortiToplam(r, null, true);
      body.push([{ content: 'TOPLAM', styles: { fontStyle: 'bold' } }, priz, isik, '', '', { content: sayi(Dr.kurulu), styles: { fontStyle: 'bold' } },
        sayi(Dr.faz.R), sayi(Dr.faz.S), sayi(Dr.faz.T), '', { content: 'Kurulu ' + sayi(Dr.kurulu) + ' W   ·   Talep ' + sayi(Dr.talep) + ' W   ·   Dengesizlik %' + sayi(r.dengesizlik * 100), colSpan: 2 }]);
      var altlar = r.altlar || [], ga = (r.girdi && r.girdi.altPanolar) || [];
      tabloCiz(r, null, o.baslik + '   ·   ' + o.cins + '   ·   ' + o.sigortaYazi + ' A   ·   ' + o.kabloYazi, body, i, i === R.aboneler.length - 1 && !altlar.length && !bp);
      if (bp) { var bb = yuklemeSatirlari(bp, []); bb.push(toplamSatir(bp, [], 'Kurulu ' + sayi(r.kurulu) + ' W   ·   Talep ' + sayi(r.talep) + ' W')); tabloCiz(bp, [], o.baslik + ' > BARALI PANO (SAYAÇ ÇIKIŞI)', bb, i, i === R.aboneler.length - 1 && !altlar.length); }
      altlar.forEach(function (al, k) {
        var gh = (ga[k] || {}).hatlar || [], b2 = yuklemeSatirlari(al, gh);
        b2.push(toplamSatir(al, gh, 'Besleme ' + al.besleme.sigorta + ' A · ' + (al.besleme.rst ? '5x' : '3x') + al.besleme.kesit + ' mm² · ' + sayi(al.mesafe) + ' m'));
        tabloCiz(al, gh, o.baslik + (al.barali ? ' > ŞARJ PANOSU (baralı panodan): ' : ' > ALT PANO: ') + al.ad, b2, i, i === R.aboneler.length - 1 && k === altlar.length - 1);
      });
    });
    doc.addPage('a4', 'landscape'); bas('İCMAL TABLOSU');
    doc.autoTable({ startY: 20, head: [IC_BAS], body: icmalSatirlari(R).map(function (r) { return r.map(function (v, k) { return (k === 1 || k === 2) && typeof v === 'number' ? sayi(v) : (k === 12 && v !== '' ? sayi(v, 2) : v); }); }),
      styles: stil, headStyles: bs, theme: 'grid', margin: { left: 14, right: 14 },
      didParseCell: function (d) { if (d.section === 'body' && d.row.index === R.icmal.length) { d.cell.styles.fontStyle = 'bold'; d.cell.styles.fillColor = [238, 241, 246]; } if (d.section === 'body' && (d.column.index === 1 || d.column.index === 2 || d.column.index >= 11)) d.cell.styles.halign = 'right'; } });
    var y2 = doc.lastAutoTable.finalY + 8;
    doc.autoTable({ startY: y2, head: [['YÜK CİNSİ', 'ADET', 'KURULU GÜÇ (W)', 'KATSAYI', 'TALEP GÜCÜ (W)']],
      body: R.cinsTop.filter(function (c) { return c.adet > 0; }).map(function (c) { return [c.cins, c.adet, sayi(c.kurulu), sayi(c.katsayi, 2), sayi(c.talep)]; })
        .concat([['TOPLAM', '', sayi(R.toplamKurulu), sayi(R.toplamKurulu ? R.toplamTalep / R.toplamKurulu : 0, 2), sayi(R.toplamTalep)]]),
      styles: stil, headStyles: bs, theme: 'grid', margin: { left: 14 }, tableWidth: 150,
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } } });
    doc.addPage('a4', 'landscape'); bas('HESAPLAR');
    cizPdf(doc, hesapEleman(), 297, 210, 14, 20);
    doc.setFont('TS', 'normal');
    doc.addPage('a4', 'landscape'); bas('PROJE KONTROLÜ');
    var K = R.kontrol.slice().sort(function (a, b) { return SIRA[a.seviye] - SIRA[b.seviye]; });
    doc.autoTable({ startY: 20, head: [['GRUP', 'KONTROL', 'SONUÇ', 'DEĞER', 'AÇIKLAMA']], body: K.map(function (k) { return [k.grup, k.ad, k.seviye, k.deger, k.aciklama]; }),
      styles: stil, headStyles: bs, theme: 'grid', margin: { left: 14, right: 14 }, columnStyles: { 0: { cellWidth: 28 }, 1: { cellWidth: 70 }, 2: { cellWidth: 22 }, 3: { cellWidth: 40 } },
      didParseCell: function (d) { if (d.section === 'body' && d.column.index === 2) { var c = { 'KRİTİK': [180, 35, 24], 'UYARI': [161, 92, 0], 'BİLGİ': [59, 91, 143], 'UYGUN': [29, 122, 70] }[d.cell.raw]; if (c) { d.cell.styles.textColor = c; d.cell.styles.fontStyle = 'bold'; } } } });
  }
  function xlsxOlustur() {
    if (!window.XLSX) { toast('Excel kitaplığı yüklenemedi'); return; }
    var R = S.R, X = window.XLSX, wb = X.utils.book_new();
    var y = [['YÜKLEME TABLOLARI', '', '', '', '', '', '', '', '', '', '', S.P.ad || '']];
    R.aboneler.forEach(function (r, i) {
      var o = R.icmal[i];
      y.push([]); y.push([o.baslik, '', 'Kurulu (W)', Math.round((r.daire || r).kurulu), 'Talep (W)', Math.round((r.daire || r).talep), 'Cinsi', o.cins]);
      y.push(YUK_BAS);
      yuklemeSatirlari(r).forEach(function (row) { y.push(row.map(function (v) { return v === '' ? null : v; })); });
      var Dr = r.daire || r, bp = window.TuelsanSema.baraliPano(r, o);
      y.push(['Faz yükü (W)', '', '', '', '', '', Math.round(Dr.faz.R), Math.round(Dr.faz.S), Math.round(Dr.faz.T)]);
      if (bp) { y.push([]); y.push([o.baslik + ' > BARALI PANO (SAYAÇ ÇIKIŞI)', '', 'Kurulu (W)', Math.round(r.kurulu), 'Talep (W)', Math.round(r.talep)]); y.push(YUK_BAS); yuklemeSatirlari(bp, []).forEach(function (row) { y.push(row.map(function (v) { return v === '' ? null : v; })); }); }
      (r.altlar || []).forEach(function (al, k) {
        var gh = (((r.girdi && r.girdi.altPanolar) || [])[k] || {}).hatlar || [];
        y.push([]); y.push([o.baslik + (al.barali ? ' > ŞARJ PANOSU (baralı panodan): ' : ' > ALT PANO: ') + al.ad, '', 'Kurulu (W)', Math.round(al.kurulu), 'Besleme', al.besleme.sigorta + ' A', 'Kesit', al.besleme.kesit]);
        y.push(YUK_BAS);
        yuklemeSatirlari(al, gh).forEach(function (row) { y.push(row.map(function (v) { return v === '' ? null : v; })); });
      });
    });
    var s1 = X.utils.aoa_to_sheet(y); s1['!cols'] = [10, 8, 8, 9, 14, 11, 7, 7, 7, 7, 22, 12].map(function (w) { return { wch: w }; });
    X.utils.book_append_sheet(wb, s1, 'Yükleme');
    var s2 = X.utils.aoa_to_sheet([IC_BAS].concat(icmalSatirlari(R))); s2['!cols'] = [24, 12, 12, 12, 11, 9, 7, 11, 10, 12, 16, 9, 10].map(function (w) { return { wch: w }; });
    X.utils.book_append_sheet(wb, s2, 'İcmal');
    var s3 = X.utils.aoa_to_sheet([['YÜK CİNSİ', 'ADET', 'KURULU GÜÇ (W)', 'KATSAYI', 'TALEP GÜCÜ (W)']].concat(R.cinsTop.filter(function (c) { return c.adet > 0; }).map(function (c) { return [c.cins, c.adet, Math.round(c.kurulu), +c.katsayi.toFixed(3), Math.round(c.talep)]; }))
      .concat([['TOPLAM', '', Math.round(R.toplamKurulu), '', Math.round(R.toplamTalep)]]));
    s3['!cols'] = [20, 8, 14, 10, 14].map(function (w) { return { wch: w }; });
    X.utils.book_append_sheet(wb, s3, 'Talep');
    if (R.aydin.tamam.length) {
      var ay = R.aydin, xs = [['AYDINLATMA HESABI RAPORU'], ['n = d·E·A / (Φ·η)   ;   oda indeksi k = a·b / [h·(a + b)]   ;   η: armatür üreticisinin kullanım faktörü tablosundan (k ve tavan-duvar-zemin yansıma katsayılarına göre)   ;   d: kirlenme / bakım faktörü (genellikle 1,25)'],
        ['Kullanıldığı yer (mahal)', 'a (m)', 'b (m)', 'H (m)', 'h (m)  boş = H − 0,5', 'E (lux)', 'Armatür tipi', 'Φ (lm)', 'Armatür gücü (W)', 'η', 'd', 'A (m²)', 'k', 'n (adet)', 'Toplam güç (W)']]
        .concat(ay.tamam.map(function (r) { return [r.mahal, r.a, r.b, r.H || null, r.hOto ? null : r.h, r.eOto ? r.E : r.E, r.tip, r.phi, r.W, r.eta, r.dOto ? null : r.d, +r.A.toFixed(2), +r.k.toFixed(3), r.n, r.P]; }))
        .concat([['TOPLAM', null, null, null, null, null, null, null, null, null, null, null, null, ay.n, ay.P], []]);
      aydSecili().forEach(function (r) { xs.push(['SEÇİLİ MAHAL RAPORU']); xs.push(['Rapor mahalli', null, r.mahal]); xs.push(['Parametre', 'Sembol', 'Değer', 'Birim', 'Hesaplama Yöntemi / Kaynak']); aydRaporSatir(r).forEach(function (q) { xs.push(q); }); xs.push([]); });
      var s5 = X.utils.aoa_to_sheet(xs);
      s5['!cols'] = [30, 7, 7, 7, 9, 8, 26, 8, 10, 6, 6, 8, 7, 8, 12].map(function (w) { return { wch: w }; });
      X.utils.book_append_sheet(wb, s5, 'Aydınlatma');
    }
    var s4 = X.utils.aoa_to_sheet([['GRUP', 'KONTROL', 'SONUÇ', 'DEĞER', 'AÇIKLAMA', 'ÖNERİ']].concat(R.kontrol.map(function (k) { return [k.grup, k.ad, k.seviye, k.deger, k.aciklama, k.oneri]; })));
    s4['!cols'] = [14, 36, 10, 18, 50, 50].map(function (w) { return { wch: w }; });
    X.utils.book_append_sheet(wb, s4, 'Kontrol');
    dosyaKaydet(dosyaAdi('xlsx'), X.write(wb, { type: 'array', bookType: 'xlsx' }));
  }

  // ============================================================ PAFTA (antetli elektrik paftası)
  function paftaHesap() {   // v250: tesisat planı da paftada; kâğıt seçiliyse plan küçültülmeden sığan ilk ölçekle (1/50, 1/100, 1/200) girer
    var SM = window.TuelsanSema, ek = []; try { ek = tpPaftaEk(0); } catch (e) { console.error(e); } if (!ek.length) return SM.paftaCiz(S.P, S.R, S.M);
    var pf = SM.paftaCiz(S.P, S.R, S.M, { ek: ek }); if (!(S.P.pafta || {}).kagit) return pf;
    for (var k = 0; k < 2 && (pf.kucult || []).some(function (q) { return q.id === 'tplan'; }); k++) pf = SM.paftaCiz(S.P, S.R, S.M, { ek: tpPaftaEk([100, 200][k]) }); return pf;
  }
  // v197: Hesaplar sayfası seçimi değişince tüm sekme yeniden kurulmaz (sayfa zıplıyor, çizim yeniden yükleniyordu).
  // Yalnız seçim paneli ve pafta çizimi yerinde yenilenir; yakınlaştırma ve kaydırma konumu korunur.
  function hesapSecPanelHtml() {
    var h = '';
      var R0 = S.R || {}, ic = (R0.icmal || []).filter(function (o) { return o.du != null; }), ic2 = (R0.icmal || []).filter(function (o) { return o.I != null; }), PS = (S.P && S.P.pafta) || {};
      var sg = PS.hesapGD || [], sa = PS.hesapAkim || [], hic = !sg.length && !sa.length;
      // v190: seçim abone adına göre yapılır; aynı adlı aboneler tek kutu olur, ayrıca uyarılır
      var tekAd = function (L) { var g = {}; return L.filter(function (o) { if (g[o.ad]) return false; g[o.ad] = 1; return true; }); };
      var cift = (function () { var n = {}; (R0.icmal || []).forEach(function (o) { n[o.ad] = (n[o.ad] || 0) + 1; }); return Object.keys(n).filter(function (a) { return n[a] > 1; }); })();
      ic = tekAd(ic); ic2 = tekAd(ic2);
      var kut = function (g, ad, sec) { var on = sec.indexOf(ad) >= 0; return '<label style="display:inline-flex;align-items:center;gap:4px;white-space:nowrap;margin:0 6px 6px 0;padding:3px 9px;border:1px solid ' + (on ? 'var(--marka)' : 'var(--kenar)') + ';border-radius:14px;cursor:pointer;font-size:13px;background:' + (on ? 'var(--panel-2)' : 'transparent') + '"><input type="checkbox" data-act="hesapSec" data-g="' + g + '" data-ad="' + esc(ad) + '"' + (on ? ' checked' : '') + ' style="margin:0">' + esc(ad) + '</label>'; };
      // v196: grup başına "Tümünü seç" düğmesi (hepsi seçiliyse "Seçimi kaldır")
      var tum = function (g, adlar, sec) { if (!adlar.length) return ''; var hep = adlar.every(function (a) { return sec.indexOf(a) >= 0; }); return '<button class="btn sm" type="button" data-act="hesapSecTum" data-g="' + g + '" data-hep="' + (hep ? 1 : 0) + '" data-ads="' + esc(JSON.stringify(adlar)) + '" style="margin:0 0 0 8px;padding:1px 8px">' + (hep ? 'Seçimi kaldır' : 'Tümünü seç') + '</button>'; };
      var adGD = ic.map(function (o) { return o.ad; }), adAK = ['AT'].concat(ic2.map(function (o) { return o.ad; }));
      h += '<section class="panel" id="hesapSecPanel" style="margin:12px 0"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>Hesaplar sayfasında gösterilecekler</b>' + (hic ? '<span class="note">Otomatik</span>' : '<button class="btn sm" data-act="hesapSecTemiz" type="button">Otomatiğe dön</button>') + '</div>' +
        '<div class="note" style="margin:8px 0 4px;display:flex;align-items:center">Gerilim düşümü' + tum('GD', adGD, sg) + '</div><div>' + (ic.length ? ic.map(function (o) { return kut('GD', o.ad, sg); }).join('') : '<span class="note">Abone yok</span>') + '</div>' +
        '<div class="note" style="margin:4px 0 4px;display:flex;align-items:center">Akım kontrolü' + tum('AK', adAK, sa) + '</div><div>' + kut('AK', 'AT', sa) + ic2.map(function (o) { return kut('AK', o.ad, sa); }).join('') + '</div>' +
        (cift.length ? '<div class="banner warn" style="margin-top:8px">Aynı adla birden çok abone var: <b>' + cift.map(esc).join(', ') + '</b>. Hesaplarda ve şemada karışmaması için Aboneler sekmesinde adlarını ayırın (ör. D-3 ve D-4).</div>' : '') +
        (hic ? '<p class="note" style="margin:4px 0 0">Seçim yoksa en kötü 2 abone (ve AT) gösterilir.</p>' : '') + '</section>';
    return h;
  }
  var paftaSecZ = null;
  function paftaSecimYenile() {
    var sp = main.querySelector('#hesapSecPanel'); if (sp) sp.outerHTML = hesapSecPanelHtml();
    clearTimeout(paftaSecZ);
    paftaSecZ = setTimeout(function () {
      var ps = main.querySelector('#paftaSayfalar'); if (!ps || S.sekme !== 'pafta') return;
      var pf = paftaHesap(), kaps = ps.querySelectorAll('[data-zoom]'), imza = pf.kagit + '|' + pf.W + 'x' + pf.H + '|' + pf.sayfalar.length;
      var yerinde = ps.dataset.kagit === imza && kaps.length === pf.sayfalar.length && Array.prototype.every.call(kaps, function (k) { return k._z && k._olc; });
      if (!yerinde) {   // kâğıt boyu ya da pafta sayısı değişti: yalnız çizim alanı yeniden kurulur, sayfa konumu korunur
        var se = document.scrollingElement || document.documentElement, y = se.scrollTop, mt = main.scrollTop;
        render(); se.scrollTop = y; main.scrollTop = mt; return;
      }
      pf.sayfalar.forEach(function (E, i) {
        var tmp = document.createElement('div'); tmp.innerHTML = window.TuelsanSema.svg(E);
        var yeni = tmp.querySelector('svg'), sv = kaps[i].querySelector('.zoom-ic svg'); if (!yeni || !sv) return;
        sv.setAttribute('viewBox', yeni.getAttribute('viewBox')); sv.innerHTML = yeni.innerHTML; kaps[i]._olc();
      });
    }, 120);
  }
  function renderPafta() {
    var pf = paftaHesap();
    var h = '<h2>Elektrik paftası</h2><p class="lead">Kolon şeması, tesisat planı, hesaplar, icmal ve yükleme tabloları, daire panosu tek hat şemaları, sembol listesi ve antet tek paftada. ' + (pf.secim ? 'Kâğıt: ' + pf.kagit + ' ' + (pf.yon || (pf.W >= pf.H ? 'yatay' : 'dikey')) + (pf.sayfalar.length > 1 ? ', ' + pf.sayfalar.length + ' pafta' : '') + '.' : 'Kağıt boyutu içeriğe göre seçilir (' + pf.kagit + (pf.sayfalar.length > 1 ? ', ' + pf.sayfalar.length + ' pafta' : '') + ').') + ' Antet bilgileri Proje sekmesindeki "Pafta ve antet" ile "Müellif ve firma" bölümlerinden gelir.</p><div class="row" style="margin-bottom:12px"><span class="spacer"></span>' +
      '<button class="btn sm pri" data-act="paftaDxf" type="button">DXF indir (.zip)</button><button class="btn sm" data-act="paftaPdf" type="button">PDF indir</button></div>';
    // v151: kâğıt boyu ve yön (tüm paftalar: elektrik, tesisat planı, zayıf akım, birleşik, GES)
    h += '<section class="panel" style="margin:12px 0"><div class="fields">' + alan('Kâğıt boyu', 'pafta.kagit', { secenek: [['', 'Oto (A3–A0, tek pafta)'], ['A0', 'A0 (1189 × 841)'], ['A1', 'A1 (841 × 594)'], ['A2', 'A2 (594 × 420)'], ['A3', 'A3 (420 × 297)'], ['A4', 'A4 (297 × 210)'], ['S300', 'Şerit 300 (yükseklik 300, genişlik otomatik)'], ['S600', 'Şerit 600'], ['S900', 'Şerit 900']] }) +
      (tpVeri().planlar.some(function (p) { return p.semboller.length; }) ? alan('Tesisat planı', 'pafta.tplan', { secenek: [['', 'Bu paftada göster'], ['yok', 'Yalnız kendi paftasında']], not: 'Kuvvetli akım planı ve lejantı. Zayıf akım planı kendi paftasındadır' }) : '') + alan('Yön', 'pafta.yon', { secenek: [['', 'Yatay'], ['dikey', 'Dikey']], not: 'Oto seçimde yön yataydır; şeritte yön yoktur (yatay)' }) + '</div>' +
      '<p style="margin:6px 0 0" id="paftaBilgi"><b>' + pf.kagit + ' ' + (pf.yon || (pf.W >= pf.H ? 'yatay' : 'dikey')) + (pf.sayfalar.length > 1 ? ' · ' + pf.sayfalar.length + ' pafta' : ' · tek pafta') + '</b>' + (pf.secim ? '' : ' (otomatik seçim)') + '</p>' + '<p class="note" style="margin:6px 0 0">Seçilen kâğıda sığmayan çizimler küçültülür, içerik gerekirse birden çok paftaya bölünür; her paftada antet bulunur' + (pf.antetOlcek < 1 ? ' (bu kâğıtta antet %' + Math.round(pf.antetOlcek * 100) + ' boyutunda)' : '') + '.</p>' +
      (function () { if (!pf.secim || !window.TuelsanKat) return ''; var tl = []; try { tl = tpPaftalar(); } catch (e) { } return tl.length ? '<p class="note" style="margin:6px 0 0" id="tpOlcekBilgi">Tesisat planları: ' + tl.map(function (q) { var kc = (q.kucult || []).some(function (z) { return z.i === 0; }); return esc(q.plan) + (q.akim === 'zayif' ? ' zayıf akım ' : q.akim === 'toprak' ? ' ' : ' kuvvetli akım ') + (q.olcek ? '1/' + q.olcek : 'oto') + (kc ? ' (küçültüldü: ölçek yazısı geçersiz)' : ''); }).join(' · ') + '. Plan ölçeği "Oto" ise kâğıda küçültmeden sığan ilk ölçek (1/50, 1/100, 1/200) seçilir.</p>' : ''; })() +
      (pf.kucult && pf.kucult.length ? '<div class="banner warn" style="margin-top:8px">' + pf.kucult.length + ' çizim kâğıda sığmadığı için küçültüldü (en çok %' + Math.round(Math.min.apply(null, pf.kucult.map(function (q) { return q.f; })) * 100) + '). Küçültülen çizimlerde yazılı ölçek (1/50, 1/100) geçerli değildir; ölçekli basım için daha büyük kâğıt seçin.</div>' : '') + '</section>';
    h += hesapSecPanelHtml();   // v174/v175: Hesaplar sayfasında gösterilecek GD ve akım kontrolü hesapları (boş = otomatik)
    h += '<div id="paftaSayfalar" data-kagit="' + esc(pf.kagit + '|' + pf.W + 'x' + pf.H + '|' + pf.sayfalar.length) + '">';
    pf.sayfalar.forEach(function (E, i) {
      h += (pf.sayfalar.length > 1 ? '<h3>Pafta ' + (i + 1) + '</h3>' : '') + tembel(function () { return zoomHtml(window.TuelsanSema.svg(E), true); }, 480);
    });
    h += '</div>';
    if (!S.M.muellifAd || !S.M.firmaUnvan) h += '<div class="banner warn">Antette müellif ya da firma bilgisi eksik: Proje sekmesi > Müellif ve firma bölümünü doldurun (bir kez girilir, tüm projelerde kullanılır).</div>';
    main.innerHTML = h;
  }
  function paftaDxf() {
    var pf = paftaHesap(), tum = [];
    pf.sayfalar.forEach(function (E) { tum = tum.concat(E); });
    var ad = dosyaAdi('dxf').replace(/\.dxf$/, '') + '_Elektrik_Paftasi_' + pf.kagit + '.dxf';
    dxfKaydet(ad, dxfUret(tum));
  }
  function paftaPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var pf = paftaHesap(), doc = null;
    pf.sayfalar.forEach(function (E, i) {
      var b = window.TuelsanSema.sinir(E);
      if (!doc) { doc = new window.jspdf.jsPDF({ orientation: pf.W >= pf.H ? 'landscape' : 'portrait', unit: 'mm', format: [pf.W, pf.H] }); doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold'); }
      else doc.addPage([pf.W, pf.H], pf.W >= pf.H ? 'landscape' : 'portrait');
      cizPdf(doc, E, pf.W, pf.H, 0, 0);
    });
    dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + '_Elektrik_Paftasi.pdf', doc.output('arraybuffer'));
  }

  // ============================================================ ortak metinler
  function adresYazi(P) {
    var b = P.bilgi || {};
    return [P.mahalle && P.mahalle + ' MAH.', b.cadde && b.cadde + ' CAD.', b.sokak && b.sokak + ' SK.', b.kapiNo && 'NO:' + b.kapiNo, [P.ilce, P.il].filter(Boolean).join('/')].filter(Boolean).join(' ');
  }
  function projeBasligi(P) { var b = P.bilgi || {}; return b.baslik || (P.tur === 'Güç artışı' ? 'ELEKTRİK TESİSATI GÜÇ ARTIŞ PROJESİ' : 'ELEKTRİK TESİSATI PROJESİ'); }
  var BIR = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], ON = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
  function ucBasamak(n) { var y = Math.floor(n / 100), o = Math.floor(n % 100 / 10), b = n % 10; return (y ? (y > 1 ? BIR[y] : '') + 'yüz' : '') + ON[o] + BIR[b]; }
  function yaziyla(n) {
    n = Math.floor(+n || 0); if (!n) return 'sıfır';
    var gr = [['milyar', 1e9], ['milyon', 1e6], ['bin', 1e3]], s2 = '';
    gr.forEach(function (g) { var k = Math.floor(n / g[1]); if (k) { s2 += (g[0] === 'bin' && k === 1 ? '' : ucBasamak(k)) + g[0]; n %= g[1]; } });
    s2 += ucBasamak(n);
    return s2.charAt(0).toLocaleUpperCase('tr') + s2.slice(1);
  }
  function anahtarlar() {
    var P = S.P, R = S.R, M = S.M, b = P.bilgi || {}, sd = P.sedas || {};
    var bedel = +String(b.bedel || '').replace(/\./g, '').replace(',', '.') || 0;
    var m = {
      TARIH: b.tarih || new Date().toLocaleDateString('tr-TR'), ADRES: adresYazi(P), ADA_PARSEL: [b.pafta && b.pafta + ' pafta', P.ada && P.ada + ' ada', P.parsel && P.parsel + ' parsel'].filter(Boolean).join(', '),
      PROJE_BASLIGI: projeBasligi(P), DAGITIM_SIRKETI: P.bolge || 'SEDAŞ', PROJE_NO: b.projeNo || '', PROJE_ADI: P.ad || '',
      KURULU_GUC_W: Math.round(R.toplamKurulu), KURULU_GUC_KW: sayi(R.toplamKurulu / 1000, 2), TALEP_GUCU_W: Math.round(R.toplamTalep), TALEP_GUCU_KW: sayi(R.toplamTalep / 1000, 2),
      ABONE_SAYISI: R.icmal.length, PROJE_BEDELI: bedel ? sayi(bedel, 2) : '......', PROJE_BEDELI_YAZIYLA: bedel ? yaziyla(bedel) + ' Türk Lirası' : '......'
    };
    var etiket = {
      'Proje adı': P.ad, 'Proje no': b.projeNo, 'Proje tarihi': m.TARIH, 'Kapak proje başlığı (listeden seçin)': m.PROJE_BASLIGI, 'Çizen': b.cizen, 'Antet köşe harfi / pafta no': b.paftaNo,
      'Yapı sahibi': P.musteri, 'Yapı ve yapı sahibi': [P.ad, P.musteri].filter(Boolean).join(' - '), 'Projeyi yaptıranın adı soyadı (tesisat no)': P.musteri, 'Projeyi yaptıranın vergi dairesi': b.vergiDairesi,
      'Projeyi yaptıranın vergi no': b.vergiNo, 'İl': P.il, 'İlçe': P.ilce, 'Mahalle': P.mahalle, 'Cadde': b.cadde, 'Sokak': b.sokak, 'Kapı no': b.kapiNo, 'Pafta': b.pafta, 'Ada': P.ada, 'Parsel': P.parsel,
      'Kullanım amacı': b.kullanim, 'Yapı sınıfı / taşıyıcı sistem': b.yapiSinifi, 'Toplam inşaat alanı (m²)': b.insaatAlani, 'Bağımsız bölüm sayısı': b.bbSayisi, 'Ölçek': b.olcek,
      'Proje sorumlusu (müellif)': M.muellifAd, 'Adı soyadı': M.muellifAd, 'Ünvanı': M.unvan, 'Kayıtlı bulunduğu oda': M.oda, 'Vergi dairesi ve vergi sicil no': M.vergi, 'Oda sicil no': M.odaSicil,
      'Belge no (SMM)': M.smm, 'Diploma no': M.diploma, 'Dağıtım şirketi kayıt no': M.dagitimKayit, 'Firma (kapak başlığı)': M.firmaUnvan, 'Firma kısa adı (kapak başlığı)': M.firmaKisa || M.firmaUnvan,
      'Firma ticari unvanı': M.firmaUnvan, 'Firma adresi': M.firmaAdres, 'Proje türü': P.tur, 'Dağıtım bölgesi': P.bolge, 'Tesisat no': sd.tesisatNo, 'Kofre no': sd.kofreNo,
      'Enerji müsaadesi no': sd.emNo, 'Başvuru sahibi (kişi / kurum)': sd.sahip || P.musteri, 'Başvuru sahibi telefonu': sd.telefon
    };
    Object.keys(etiket).forEach(function (k) { m[k] = etiket[k] == null ? '' : etiket[k]; });
    return m;
  }

  // ============================================================ EVRAKLAR (Word şablonları)
  // ekranda Türkçe ad; dosya adı değişmez (zip ve e-posta eklerinde sorun çıkmasın)
  var EVRAK_AD = { Proje_Onay_Basvuru_Dilekcesi: 'Proje onay başvuru dilekçesi', Muellif_Taahhutnamesi: 'Müellif taahhütnamesi', Fiyat_Teklifi: 'Fiyat teklifi', Muhendislik_Hizmet_Sozlesmesi: 'Mühendislik hizmet sözleşmesi', Yetkilendirme: 'Yetkilendirme' };
  function evrakAdi(ad) { var k = ad.replace(/^\d+_/, '').replace('.docx', ''); return EVRAK_AD[k] || k.replace(/_/g, ' '); }
  function b64Bayt(b64) { var s2 = atob(b64), u = new Uint8Array(s2.length); for (var i = 0; i < s2.length; i++) u[i] = s2.charCodeAt(i); return u; }
  function zipOku(u) {   // sıkıştırmasız zip (şablonlar böyle paketlendi)
    var dv = new DataView(u.buffer, u.byteOffset, u.byteLength), p = 0, out = [];
    while (p + 30 < u.length && dv.getUint32(p, true) === 0x04034b50) {
      var boy = dv.getUint32(p + 18, true), nl = dv.getUint16(p + 26, true), el = dv.getUint16(p + 28, true);
      var ad = new TextDecoder().decode(u.subarray(p + 30, p + 30 + nl));
      out.push({ ad: ad, veri: u.subarray(p + 30 + nl + el, p + 30 + nl + el + boy) });
      p += 30 + nl + el + boy;
    }
    return out;
  }
  function xmlEsc(s2) { return String(s2).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ' ').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function evrakDoldur(ad) {
    var m = anahtarlar(), kucuk = {}; Object.keys(m).forEach(function (k) { kucuk[k.toLocaleLowerCase('tr')] = m[k]; });
    var bos = [];
    var dosyalar = zipOku(b64Bayt(EVRAK[ad])).map(function (f) {
      if (!/^word\/(document|header\d*|footer\d*)\.xml$/.test(f.ad)) return f;
      var x = new TextDecoder().decode(f.veri).replace(/\{\{([^}]+)\}\}/g, function (t, k) {
        var v = kucuk[k.trim().toLocaleLowerCase('tr')];
        if (v == null || v === '') { bos.push(k); return '......'; }
        return xmlEsc(v);
      });
      return { ad: f.ad, veri: new TextEncoder().encode(x) };
    });
    return { veri: window.TuelsanSema.zip(dosyalar), bos: bos };
  }
  function evrakIndir(ad) {
    var r = evrakDoldur(ad);
    dosyaKaydet(dosyaAdi('x').replace(/\.x$/, '') + '_' + ad, r.veri);
    if (r.bos.length) toast('Boş kalan alanlar: ' + Array.from(new Set(r.bos)).slice(0, 4).join(', ') + (r.bos.length > 4 ? '…' : ''));
  }
  function evrakHepsi() {
    var dosyalar = Object.keys(EVRAK).map(function (ad) { return { ad: ad, veri: evrakDoldur(ad).veri }; });
    dosyaKaydet(dosyaAdi('x').replace(/\.x$/, '') + '_Evraklar.zip', window.TuelsanSema.zip(dosyalar));
  }

  // ============================================================ SEDAŞ PORTAL
  function portalVerisi() {
    var P = S.P, R = S.R, sd = P.sedas || {}, b = P.bilgi || {}, kw = R.toplamKurulu / 1000;
    var kir = kw <= 15 ? '0 - 15 kW' : kw <= 50 ? '15 - 50 kW' : kw <= 100 ? '50 - 100 kW' : '100 kW üzeri';
    var ack = sd.aciklama || (projeBasligi(P).toLocaleLowerCase('tr').replace(/^./, function (c) { return c.toLocaleUpperCase('tr'); }) + ' - kurulu güç ' + sayi(kw, 2) + ' kW, talep gücü ' + sayi(R.toplamTalep / 1000, 2) + ' kW, ' + R.icmal.length + ' abone');
    var alan2 = [['Gerilim', sd.gerilim || 'Alçak Gerilim'], ['Talep türü', sd.talep], ['Proje & tesisat bilgileri', sd.tesisatBilgi], ['Tesisat No', sd.tesisatNo], ['Kofre No', sd.kofreNo],
      ['Enerji Müsaadesi No', sd.emNo], ['Kurulu Güç Kırılımı', kir], ['Açıklama', ack], ['Proje Revizyon Durumu', sd.revizyon], ['Ret Proje Numarası', sd.retNo],
      ['Adına Başvurulan Kişi/Kurum', sd.sahip || P.musteri], ['Adına Başvurulan Telefon', sd.telefon], ['Ada', P.ada], ['Parsel', P.parsel], ['İl', P.il], ['İlçe', P.ilce], ['Bucak', sd.bucak],
      ['Köy', sd.koy], ['Mahalle', P.mahalle], ['Cadde / Sokak', [b.cadde, b.sokak].filter(Boolean).join(' / ')], ['Dış Kapı No (Bina)', b.kapiNo], ['İç Kapı No (Daire)', sd.icKapi],
      ['Cadde', b.cadde], ['Sokak', b.sokak], ['Pafta', b.pafta], ['Enerji Müsaadesi Tarihi', sd.emTarih],
      // v158: isteğe bağlı alanlar ('?'): portal formunda bu adla bir alan varsa doldurulur, yoksa önizlemede görünmez
      ['?Monofaze Sayaç Sayısı', R.icmal.filter(function (o) { return /mono|tek/i.test(o.sayacTipi || ''); }).length || ''], ['?Trifaze Sayaç Sayısı', R.icmal.filter(function (o) { return /^tri|üç/i.test(o.sayacTipi || ''); }).length || ''], ['?Kombi Sayaç Sayısı', R.icmal.filter(function (o) { return /kombi/i.test(o.sayacTipi || ''); }).length || ''], ['?X5 Sayaç Sayısı', R.icmal.filter(function (o) { return /x5/i.test(o.sayacTipi || ''); }).length || ''],
      ['?Bina No', b.kapiNo], ['?Daire No', sd.icKapi], ['?Kullanım Türü', sd.kullanim || (R.icmal.every(function (o) { return /KONUT/i.test(o.cins); }) ? 'Mesken' : '')], ['?Bağlantı Gücü', sd.baglantiGucu], ['?Enerji Müsaadesi Türü', sd.emTuru],
      ['?Talep Edilen Güç (kW)', sayi(R.toplamTalep / 1000, 2)], ['?Proje Tipi', sd.tesisatBilgi], ['?Bağlantı Hattı Proje CRM No', sd.crmNo], ['?Abonelik Sayısı', R.icmal.length],
      ['?Kurulu Güç (kW)', sayi(kw, 2)], ['?Talep Gücü (kW)', sayi(R.toplamTalep / 1000, 2)], ['?Abone Sayısı', R.icmal.length], ['?Bağımsız Bölüm Sayısı', b.bbSayisi], ['?İnşaat Alanı', b.insaatAlani],
      ['?Yapı Sınıfı', b.yapiSinifi], ['?Kullanım Amacı', b.kullanim], ['?Kat Sayısı', b.katSayisi], ['?Proje Tarihi', b.tarih], ['?Proje No', b.projeNo],
      ['?Proje Müellifi', (S.M || {}).muellifAd], ['?Oda Sicil No', (S.M || {}).odaSicil], ['?SMM Belge No', (S.M || {}).smm]];
    alan2 = alan2.filter(function (a2) { return a2[0].charAt(0) !== '?' || (a2[1] != null && String(a2[1]).trim() !== ''); });
    return 'TUELSAN1' + alan2.map(function (a2) { return '§' + a2[0] + '=>' + String(a2[1] == null ? '' : a2[1]).replace(/§/g, ''); }).join('') +
      portalAboneTablosu().map(function (r) { return '§@abone=>' + r.replace(/\t/g, '|'); }).join('');   // v185: abone tablosu satırları da aynı veride gider
  }
  // v185: "SEDAŞ Abone Doldur" yer imi için abone tablosu: Blok · Pano · Derinlik · En · Boy · Bağımsız No · Tesisat türü · Kurulu · Talep · Sayaç cinsi (sekmeyle ayrık)
  function portalAboneTablosu() {
    var R = S.R, A = R.ayar || {}, n = R.icmal.length;
    var sut = Math.max(1, Math.min(8, parseInt(A.panoSutun, 10) || Math.min(4, Math.ceil(Math.sqrt(Math.max(1, n)))))), sira = Math.max(1, Math.ceil(n / sut));
    var derin = Math.max(25, parseFloat(String(A.panoDerinlik || '').replace(',', '.')) || 25);
    var en = Math.round((2 * 25 + sut * 250) / 10), boy = Math.round((2 * 45 + 60 + (R.ana && R.ana.sigortaVar ? 150 : 0) + sira * 500) / 10);
    var f = function (q) { return (Math.round(q / 10) / 100).toFixed(2).replace('.', ','); };
    var tc = function (t) { t = String(t || '').toLocaleLowerCase('tr'); return t.replace(/^./, function (c) { return c.toLocaleUpperCase('tr'); }); };
    return R.icmal.map(function (o, i) {
      var ad = String(o.ad || o.baslik || ('D-' + (i + 1))).replace(/[\t\n]/g, ' ').slice(0, 16);
      return ['A', 'Tüm', derin, en, boy, ad, tc(o.cins), f(o.kurulu), f(o.talep), o.sayacTipi || ''].join('\t');
    });
  }
  // v158: SEDAŞ başvurusu: adımlar ve belge listesi. Belge listesi doküman kütüphanesinden okunur; hangi belgelerin gerektiğini kullanıcı işaretler (S.M.basvuruBelge).
  var BASVURU_BELGE_VARS = ['Tapu', 'Yapı ruhsatı', 'Mimari proje'];
  function basvuruBelgeleri() { var M = S.M || {}; return Array.isArray(M.basvuruBelge) ? M.basvuruBelge : BASVURU_BELGE_VARS; }
  function basvuruHtml() {
    var R = S.R, P = S.P, t = P.takip || {}, kr = (R.kontrol || []).filter(function (k) { return k.seviye === 'KRİTİK'; }).length, tkr = 0;
    try { ((P.tplan || {}).planlar || []).forEach(function (pl) { tkr += tpDenetim(pl).filter(function (d) { return d.seviye === 'KRİTİK'; }).length; }); } catch (e) { }
    var L = DOK.pid === P.id ? DOK.liste : null, var_ = function (tur) { return L ? L.filter(function (b) { return b.tur === tur; }).length : null; };
    var gerek = basvuruBelgeleri(), eksik = L ? gerek.filter(function (g) { return !var_(g); }) : null;
    var M = S.M || {}, mEk = !M.muellifAd || !M.odaSicil;
    var adim = function (no, ad, durum, ac, ek) { var c = durum === true ? 'ok' : durum === false ? 'bad' : 'info'; return '<li class="bas-adim" data-durum="' + (durum === true ? 'tamam' : durum === false ? 'eksik' : 'bilgi') + '"><span class="chip ' + c + '">' + (durum === true ? 'tamam' : durum === false ? 'eksik' : '—') + '</span> <b>' + no + '. ' + esc(ad) + '</b>' + (ac ? '<div class="note" style="margin:2px 0 0 0">' + ac + '</div>' : '') + (ek || '') + '</li>'; };
    var h = '<section class="panel" id="basvuruPanel" style="margin-bottom:16px"><h3>SEDAŞ başvurusu: adımlar</h3><ol style="list-style:none;padding:0;margin:0;display:grid;gap:8px">' +
      adim(1, 'Proje kontrolü', kr + tkr === 0, kr + tkr ? esc(kr + tkr) + ' kritik madde var (Kontrol sekmesi).' : 'Kritik madde yok.', kr + tkr ? ' <button class="btn sm k-git" data-act="sekmeGit" data-s="kontrol" type="button">Kontrol →</button>' : '') +
      adim(2, 'Müellif bilgileri', !mEk, mEk ? 'Ad soyad ve oda sicil no antette ve portalda gerekir.' : esc(M.muellifAd) + ' · sicil ' + esc(M.odaSicil)) +
      adim(3, 'Proje belgeleri', L ? !eksik.length : null, L ? (eksik.length ? 'Kütüphanede yok: ' + eksik.map(esc).join(', ') + '.' : 'Gerekli belgelerin hepsi kütüphanede.') : 'Belgeler okunuyor…',
        '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:6px">' + DOK_TUR.map(function (tr) { var n = var_(tr); return '<label class="agb-opak" title="Bu başvuruda gerekli mi"><input type="checkbox" data-basbelge="' + esc(tr) + '"' + (gerek.indexOf(tr) >= 0 ? ' checked' : '') + '> ' + esc(tr) + (n ? ' <span class="chip ok">' + n + '</span>' : '') + '</label>'; }).join('') + '</div><p class="note" style="margin:4px 0 0">İşaretli olanlar bu listede aranır; işaretler tüm projelerde geçerli. Belgeler Takip sekmesindeki doküman kütüphanesine eklenir.</p>') +
      adim(4, 'Uygulama çıktıları', null, 'Onay dosyası ve elektrik paftası (aşağıda); tek dosya için Teslim dosyası.') +
      adim(5, 'Portala aktarma', null, '"Başvuru bilgilerini kopyala", sonra portalda yer imine basın. Önizlemede eşleşmeleri kontrol edin.') +
      adim(6, 'Başvuruyu kaydet', !!(t.basvuruTarihi || /SEDAŞ|Onay/.test(t.durum || '')), t.basvuruTarihi ? 'Başvuru tarihi ' + esc(t.basvuruTarihi) + ' (Takip).' : 'Portala gönderince Takip sekmesinde "Başvuru yapıldı" kaydı ekleyin; projenin o anki hâli revizyon karşılaştırması için saklanır.') +
      '</ol></section>';
    return h;
  }
  function basvuruYaz() { var el = $('#basvuruPanel'); if (el) el.outerHTML = basvuruHtml(); basvuruBagla(); }
  function basvuruBagla() { main.querySelectorAll('[data-basbelge]').forEach(function (c) { c.addEventListener('change', function () { S.M = S.M || {}; var L = basvuruBelgeleri().slice(), tr = c.dataset.basbelge, i = L.indexOf(tr); if (c.checked && i < 0) L.push(tr); if (!c.checked && i >= 0) L.splice(i, 1); S.M.basvuruBelge = L; muellifKaydetPlanla(); basvuruYaz(); }); }); }
  function panoyaKopyala(metin, tamam) {
    var yedek = function () { var t = document.createElement('textarea'); t.value = metin; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); toast(tamam); } catch (e) { toast('Kopyalanamadı'); } t.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(metin).then(function () { toast(tamam); }, yedek); else yedek();
  }

  // ============================================================ PROJE KAPAĞI (v191)
  function kapakCiz(doc) {
    if ((S.M || {}).kapakTip === 'eski') cizPdf(doc, window.TuelsanSema.antet(S.P, S.M, S.R), 210, 297, 15, 17);
    else cizPdf(doc, window.TuelsanSema.kapak(S.P, S.M, S.R), 210, 297, 0, 0, true);
  }
  function kapakPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
    doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
    kapakCiz(doc);
    dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + '_Kapak.pdf', doc.output('arraybuffer'));
  }
  // ============================================================ ONAY DOSYASI PDF
  function onayPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var P = S.P, R = S.R, M = S.M, b = P.bilgi || {}, doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
    doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
    var lac = [20, 40, 90], orta = function (t, y, size, bold) { doc.setFont('TS', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.text(t, 105, y, { align: 'center' }); };
    // KAPAK: v191 BEY kapağı (Müellif > Kapak düzeni = eski ise pafta antetiyle aynı SEDAŞ düzeni)
    kapakCiz(doc);
    // PROJE BİLGİLERİ
    doc.addPage(); doc.setTextColor(lac[0], lac[1], lac[2]); orta('PROJE BİLGİLERİ', 20, 14, true); doc.setTextColor(0);
    var stil = { font: 'TS', fontSize: 9, cellPadding: 1.6, lineColor: [150, 160, 180], lineWidth: 0.15 };
    var satir = [['Proje adı', P.ad], ['Proje başlığı', projeBasligi(P)], ['Proje no / tarih', [b.projeNo, b.tarih].filter(Boolean).join(' / ')], ['Yapı sahibi', P.musteri], ['Adres', adresYazi(P)],
      ['Pafta / ada / parsel', [b.pafta, P.ada, P.parsel].map(function (q) { return q || '-'; }).join(' / ')], ['Kullanım amacı', b.kullanim], ['Yapı sınıfı / kat sayısı', [b.yapiSinifi, b.katSayisi].filter(Boolean).join(' / ')],
      ['İnşaat alanı (m²)', b.insaatAlani], ['Bağımsız bölüm sayısı', b.bbSayisi], ['Toplam abone sayısı', R.icmal.length], ['Mevcut abone sayısı', R.mevcut.sayi], ['Mevcut kurulu güç (W)', sayi(R.mevcut.guc)],
      ['Toplam kurulu güç (W)', sayi(R.toplamKurulu)], ['İlave kurulu güç (W)', sayi(R.mevcut.ilave)], ['Toplam talep gücü (W)', sayi(R.toplamTalep)], ['Dağıtım şirketi', P.bolge], ['Şebeke tipi', R.ayar.sebekeTipi], ['Proje türü', P.tur],
      ['Tesisat no / kofre no', [(P.sedas || {}).tesisatNo, (P.sedas || {}).kofreNo].filter(Boolean).join(' / ')], ['Müellif', [M.muellifAd, M.unvan].filter(Boolean).join(' - ')],
      ['Oda / sicil / SMM', [M.oda, M.odaSicil, M.smm].filter(Boolean).join(' / ')], ['Firma', M.firmaUnvan], ['Firma adresi', M.firmaAdres]].map(function (r) { return [r[0], r[1] == null ? '' : String(r[1])]; });
    doc.autoTable({ startY: 28, body: satir, styles: stil, theme: 'grid', columnStyles: { 0: { cellWidth: 55, fontStyle: 'bold', fillColor: [238, 241, 246] } }, margin: { left: 18, right: 18 } });
    // GEREKÇE RAPORU
    doc.addPage(); doc.setTextColor(lac[0], lac[1], lac[2]); orta('GEREKÇE RAPORU', 20, 14, true); doc.setTextColor(20);
    var a = R.ana, ks = R.kaynak, tp = R.toprak;
    var par = [
      'Bu proje, ' + (adresYazi(P) || '...') + ' adresindeki ' + (P.ad || 'yapının') + ' için ' + projeBasligi(P).toLocaleLowerCase('tr') + ' olarak ' + (P.bolge || 'SEDAŞ') + ' onayına sunulmak üzere hazırlanmıştır.',
      R.gucArtisi ? 'Proje bir güç artışı projesidir. ' + R.mevcut.artislar.map(function (x) { return x.ad + ' abonesinin kurulu gücü ' + (x.eski > 0 ? sayi(x.eski) + ' W\'tan ' : '') + sayi(x.yeni) + ' W\'a çıkarılmaktadır' + (x.eski > 0 ? ' (artış ' + sayi(x.yeni - x.eski) + ' W)' : ''); }).join('; ') +
        '. Binadaki mevcut abone sayısı ' + R.mevcut.sayi + ', mevcut kurulu güç ' + sayi(R.mevcut.guc) + ' W, ilave kurulu güç ' + sayi(R.mevcut.ilave) + ' W\'tır.' : '',
      R.mevcut.mevcutSatir ? R.mevcut.mevcutSatir + ' mevcut abonenin sigorta ve kablo değerleri mevcut tesisattan alınmış, kurallara göre kontrol edilmiştir' + (R.icmal.some(function (o) { return o.kuralFarki; }) ? '; kural sonucundan farklı olanlar icmal notlarında belirtilmiştir.' : '.') : '',
      'Projede ' + R.icmal.length + ' abone bulunmaktadır. Toplam kurulu güç ' + sayi(R.toplamKurulu) + ' W, eşzamanlılık katsayıları uygulanarak bulunan toplam talep gücü ' + sayi(R.toplamTalep) + ' W\'tır. Konut dairelerinde talep gücü ilk 8000 W için %60, kalan kısım için %40 alınmış; konut grubu için daire sayısına göre g(n) = ' + sayi(R.g, 2) + ' eşzamanlılık katsayısı uygulanmıştır.',
      a.beslemeVar && a.kesit ? 'Ana besleme akımı I = ' + sayi(a.I, 2) + ' A olup ' + a.kabloYazi + ' kablo seçilmiştir; kablonun akım taşıma kapasitesi ' + sayi(a.Iz) + ' A, gerilim düşümü %' + sayi(a.du, 2) + '\'dir (sınır %' + R.ayar.duKolon + ').' : 'Projede ana besleme hattı bulunmamaktadır.',
      a.sigortaVar && a.sigorta ? (a.tip === 'YKŞ' ? 'Ana girişte ' + a.sigortaYazi + ' A YKŞ (kompakt şalter + ' + a.kar + ' yangın koruma amaçlı kaçak akım koruma) kullanılmıştır.' : 'Ana girişte ' + a.sigortaYazi + ' A kompakt şalter ve ' + a.kar + ' yangın koruma amaçlı kaçak akım rölesi kullanılmıştır.') : '',
      'Abone kolon hatları, sigorta akımını taşıyabilecek, gerilim düşümü sınırını sağlayacak ve asgari kesit koşulunu karşılayacak şekilde seçilmiştir. ' + (R.ayar.duAnaDahil === 'Evet' ? 'Ana besleme, kolon ve en kötü linye' : 'Sayaç panosundan itibaren kolon, alt pano ve en kötü linye') + ' gerilim düşümleri toplamı en çok %' + sayi(R.icmal.reduce(function (m2, o) { return Math.max(m2, o.kumulatif || 0); }, 0), 2) + ' olup aydınlatma / priz devreleri için %' + sayi(R.ayar.duKumulatif, 1) + ', motor devreleri için %' + sayi(R.ayar.duMotor, 0) + ' sınırının (Elektrik İç Tesisleri Yönetmeliği md. 57) ' + (R.icmal.every(function (o) { return (o.kumulatif || 0) <= (o.duSinir || R.ayar.duKumulatif) + 1e-9; }) ? 'altındadır.' : 'üstünde kalan aboneler vardır; kontrol listesine bakınız.'),
      ks.bilinmiyor ? '' : 'Sayaç panosundaki üç fazlı kısa devre akımı ' + sayi(ks.ikPano, 2) + ' kA olarak hesaplanmış, koruma elemanlarının kesme kapasiteleri buna göre seçilmiştir.',
      'Tüm abone girişlerinde ' + R.ayar.karYeni + ' kaçak akım koruma şalteri bulunmaktadır. Şebeke tipi ' + R.ayar.sebekeTipi + ' olup koruma iletkeni potansiyel dengeleme barası üzerinden topraklayıcıya bağlanmaktadır.' + (tp.girildi ? ' Eşdeğer topraklama direnci (' + [tp.n > 0 ? tp.n + ' adet topraklama çubuğu' : '', tp.Ri > 0 ? 'çevre topraklaması iletkeni' : '', tp.Rt > 0 ? 'temel topraklaması iletkeni' : ''].filter(Boolean).join(', ') + ' paralel) Re = ' + sayi(tp.Re, 2) + ' Ω olarak hesaplanmıştır. ' + (tp.sinirElle ? 'Bu değer ' + tp.sinir + ' Ω sınır değerinin ' + (tp.uygun ? 'altındadır.' : 'üstündedir; topraklayıcı ilave edilmelidir.')
        : 'TT sistemde RA·IΔn = ' + sayi(tp.Re, 2) + ' × ' + sayi(tp.IdN, 2) + ' = ' + sayi(tp.Ut, 2) + ' V olup Elektrik Tesislerinde Topraklamalar Yönetmeliği md. 8\'deki RA·IΔn ≤ 50 V koşulu ' + (tp.uygun ? 'sağlanmaktadır.' : 'sağlanmamaktadır; topraklayıcı ilave edilmelidir.')) : ''),
      R.akilli.n ? 'Sayaç panosunda ' + R.akilli.n + ' sayaç bulunmaktadır; EPDK Akıllı Sayaç Sistemlerinin Yaygınlaştırılmasına ve Kullanımına İlişkin Usul ve Esaslar uyarınca ' + (R.akilli.n >= 4 ? R.akilli.n + '/11 yukarı yuvarlanarak ' + R.akilli.pro + ' adet Akıllı Sayaç PRO, ' + R.akilli.eko + ' adet Akıllı Sayaç EKO' : R.akilli.pro + ' adet Akıllı Sayaç PRO') + ' tesis edilecektir. Sayaç bölmeleri üç fazlı/kombi sayaç azami ölçüsüne (20 x 28 cm, TEDAŞ-MLZ/2017-062.B) göre boyutlandırılmış, pano derinliği ' + Math.max(25, parseFloat(String((P.ayar || {}).panoDerinlik || '').replace(',', '.')) || 25) + ' cm alınmıştır; pano detayı projede yer almaktadır.' : '',
      'Sayaç panosu ' + (R.ayar.panoKat || 'Zemin').replace(/^Zemin$/, 'zemin kat').replace(/(\d+)\. Kat/, '$1. kat') + ((P.ayar || {}).panoYer ? ', ' + String(P.ayar.panoYer).toLocaleLowerCase('tr') : '') + ' konumunda tesis edilecektir.',
      R.aydin.tamam.length ? 'Aydınlatma hesabı ' + R.aydin.tamam.length + ' mahal için yapılmış (n = d·E·A / Φ·η); toplam ' + R.aydin.n + ' armatür, ' + sayi(R.aydin.P) + ' W aydınlatma gücü bulunmuştur. Ayrıntılar aydınlatma hesabı raporundadır.' : '',
      R.komp.P ? (R.komp.elle ? 'Kompanzasyon baz gücü ' + sayi(R.komp.P) + ' W alınmıştır; ' : 'Konut dışı abonelerden en büyüğünün (' + R.komp.abone + ') kurulu gücü ' + sayi(R.komp.Pk) + ' W, talep gücü ' + sayi(R.komp.P) + ' W\'tır; ') +
        (R.komp.gerekli ? 'kompanzasyon gerekli olup Qc = ' + sayi(R.komp.Qc, 2) + ' kVAr için ' + R.komp.kademe + ' kademeli ' + sayi(R.komp.Qk, 1) + ' kVAr kondansatör tesis edilecektir.' : 'kurulu güç ' + sayi(R.komp.esik / 1000) + ' kW sınırının altında kaldığından kompanzasyon zorunlu değildir.') : '',
      'Hesaplar ve seçimler Elektrik İç Tesisleri Yönetmeliği ile dağıtım şirketi şartnamesine göre yapılmıştır.'].filter(Boolean);
    doc.setFont('TS', 'normal'); doc.setFontSize(10.5);
    var yy = 34; par.forEach(function (t) { var sat = doc.splitTextToSize(t, 170); doc.text(sat, 20, yy); yy += sat.length * 5.4 + 3; });
    yy += 10; doc.text((M.muellifAd || '') + (M.unvan ? ', ' + M.unvan : ''), 190, yy, { align: 'right' }); doc.text('İmza', 190, yy + 6, { align: 'right' });
    if (R.aydin.tamam.length) aydinlatmaRaporu(doc, lac);
    // HESAPLAR + TABLOLAR + KONTROL
    doc.addPage('a4', 'landscape'); doc.setTextColor(0); cizPdf(doc, hesapEleman(), 297, 210, 12, 14);
    tablolariEkle(doc);
    var n = doc.getNumberOfPages();
    for (var p2 = 2; p2 <= n; p2++) { doc.setPage(p2); doc.setFont('TS', 'normal'); doc.setFontSize(7.5); doc.setTextColor(120); var w = doc.internal.pageSize.getWidth(), hh = doc.internal.pageSize.getHeight(); doc.text((P.ad || '') + ' · Sayfa ' + p2 + ' / ' + n, w - 12, hh - 6, { align: 'right' }); }
    dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + '_Onay_Dosyasi.pdf', doc.output('arraybuffer'));
  }

  function aydinlatmaRaporu(doc, lac) {   // Excel Ek Hesaplar düzeni: başlık bandı, formül satırı, girdi tablosu, toplam, seçili mahal raporu
    var ay = S.R.aydin, f = function (q, d) { return q ? sayi(q, d) : ''; }, tire = function (t) { return String(t).replace(/−/g, '-'); };
    var mavi = [31, 78, 121], gri = [242, 242, 242], acik = [221, 235, 247];
    doc.addPage('a4', 'landscape');
    doc.setFillColor(mavi[0], mavi[1], mavi[2]); doc.rect(12, 10, 273, 9, 'F');
    doc.setTextColor(255); doc.setFont('TS', 'bold'); doc.setFontSize(12.5); doc.text('AYDINLATMA HESABI RAPORU', 148.5, 16.2, { align: 'center' });
    doc.setTextColor(40); doc.setFont('TS', 'normal'); doc.setFontSize(8.5);
    doc.text(doc.splitTextToSize('n = d·E·A / (Φ·η)   ;   oda indeksi k = a·b / [h·(a + b)]   ;   η: armatür üreticisinin kullanım faktörü tablosundan (k ve tavan-duvar-zemin yansıma katsayılarına göre)   ;   d: kirlenme / bakım faktörü (genellikle 1,25)', 270), 148.5, 24.5, { align: 'center' });
    var stil = { font: 'TS', fontSize: 8, cellPadding: 1.4, lineColor: [160, 160, 160], lineWidth: 0.15, textColor: [20, 25, 35], halign: 'center', valign: 'middle' };
    var bs = { font: 'TS', fontStyle: 'bold', fillColor: gri, textColor: 0, halign: 'center', valign: 'middle' };
    var kalin = { fontStyle: 'bold' };
    doc.autoTable({ startY: 31, head: [['Kullanıldığı yer (mahal)', 'a (m)', 'b (m)', 'H (m)', 'h (m)', 'E (lux)', 'Armatür tipi', 'Φ (lm)', 'Armatür gücü (W)', 'η', 'd', 'A (m²)', 'k', 'n (adet)', 'Toplam güç (W)']],
      body: ay.tamam.map(function (r) { return [r.mahal, f(r.a, 2), f(r.b, 2), f(r.H, 2), f(r.h, 2), f(r.E), r.tip, f(r.phi), f(r.W), f(r.eta, 2), f(r.d, 2),
        { content: f(r.A, 2), styles: kalin }, { content: f(r.k, 2), styles: kalin }, { content: String(r.n), styles: kalin }, { content: f(r.P), styles: kalin }]; })
        .concat([[{ content: 'TOPLAM', styles: { fontStyle: 'bold', fillColor: gri } }].concat(new Array(12).join('.').split('.').map(function () { return { content: '', styles: { fillColor: gri } }; }))
          .concat([{ content: String(ay.n), styles: { fontStyle: 'bold', fillColor: gri } }, { content: f(ay.P), styles: { fontStyle: 'bold', fillColor: gri } }])]),
      styles: stil, headStyles: bs, theme: 'grid', margin: { left: 12, right: 12 }, columnStyles: { 0: { halign: 'left', cellWidth: 40 }, 6: { halign: 'left', cellWidth: 40 } } });
    var y = doc.lastAutoTable.finalY + 8;
    aydSecili().forEach(function (r) {
      if (y > 120) { doc.addPage('a4', 'landscape'); y = 14; }
      doc.autoTable({ startY: y, head: [[{ content: 'SEÇİLİ MAHAL RAPORU', colSpan: 5, styles: { halign: 'left', fillColor: acik, textColor: [31, 56, 100] } }],
        [{ content: 'Rapor mahalli: ' + r.mahal, colSpan: 5, styles: { halign: 'left', fillColor: [255, 255, 255], textColor: [31, 56, 100], fontStyle: 'normal' } }],
        ['Parametre', 'Sembol', 'Değer', 'Birim', 'Hesaplama Yöntemi / Kaynak']],
        body: aydRaporSatir(r).map(function (q) { return [q[0], q[1], { content: tire(q[2]), styles: kalin }, q[3], { content: tire(q[4]), styles: { textColor: [89, 89, 89] } }]; }),
        styles: { font: 'TS', fontSize: 8, cellPadding: 1.3, lineColor: [160, 160, 160], lineWidth: 0.15, textColor: [20, 25, 35] }, headStyles: bs, theme: 'grid', margin: { left: 12 }, tableWidth: 190, pageBreak: 'avoid',
        columnStyles: { 0: { cellWidth: 55 }, 1: { cellWidth: 16, halign: 'center' }, 2: { cellWidth: 34, halign: 'center' }, 3: { cellWidth: 16, halign: 'center' } } });
      y = doc.lastAutoTable.finalY + 8;
    });
  }

  // ============================================================ EXCEL'DEN AKTARMA
  function excelAktar(buf) {
    var X = window.XLSX; if (!X) { toast('Excel kitaplığı yüklenemedi'); return; }
    var wb = X.read(buf, { type: 'array', cellFormula: true, cellNF: true });
    var y = wb.Sheets['Yükleme Tablosu'], g = wb.Sheets['PROJE GİRİŞİ'];
    if (!y) { toast('Bu dosyada "Yükleme Tablosu" sayfası yok'); return; }
    var hc = function (sh, ref) { var c = sh && sh[ref]; return c ? c : null; };
    var deger = function (sh, ref) { var c = hc(sh, ref); if (!c || c.v == null) return '';
      if (c.t === 'n' && c.z && /d|yy/i.test(String(c.z)) && !/0\.0|#/.test(String(c.z))) { var dc = X.SSF.parse_date_code(c.v); if (dc) return ('0' + dc.d).slice(-2) + '.' + ('0' + dc.m).slice(-2) + '.' + dc.y; }
      return c.v; };
    var sayiDeger = function (sh, ref) { var v = deger(sh, ref); return typeof v === 'number' && v > 0 ? v : (typeof v === 'string' && /^\s*\d+([.,]\d+)?\s*$/.test(v) ? v.trim() : ''); };
    var girilen = function (sh, ref) { var c = hc(sh, ref); return c && !c.f && c.v != null && c.v !== '' && c.v !== '-' ? c.v : ''; };
    var P = bosProje(); P.aboneler = []; P.ad = '';
    // PROJE GİRİŞİ: etiket (B) -> değer (C)
    if (g) {
      var et = {}; var rg = X.utils.decode_range(g['!ref'] || 'A1:D200');
      for (var r = 1; r <= rg.e.r + 1; r++) { var l = deger(g, 'B' + r); if (l) et[String(l).trim()] = deger(g, 'C' + r); }
      var e = function (k) { return et[k] == null ? '' : String(et[k]); };
      P.ad = e('Proje adı'); P.musteri = e('Yapı sahibi') || e('Yapı ve yapı sahibi'); P.il = e('İl'); P.ilce = e('İlçe'); P.mahalle = e('Mahalle'); P.ada = e('Ada'); P.parsel = e('Parsel');
      if (/artı/i.test(e('Proje türü') + e('Proje tipi (şablon)'))) P.tur = 'Güç artışı';
      if (e('Dağıtım bölgesi')) P.bolge = e('Dağıtım bölgesi');
      P.bilgi = { mevcutSayi: e('Mevcut abone sayısı'), mevcutGuc: e('Mevcut kurulu güç (W)'), baslik: e('Kapak proje başlığı (listeden seçin)'), tarih: e('Proje tarihi'), katSayisi: e('Yapı yüksekliği (m) / kat sayısı'), projeNo: e('Proje no'), cizen: e('Çizen'), paftaNo: e('Antet köşe harfi / pafta no'), cadde: e('Cadde'), sokak: e('Sokak'), kapiNo: e('Kapı no'), pafta: e('Pafta'),
        kullanim: e('Kullanım amacı'), yapiSinifi: e('Yapı sınıfı / taşıyıcı sistem'), insaatAlani: e('Toplam inşaat alanı (m²)'), bbSayisi: e('Bağımsız bölüm sayısı'), olcek: e('Ölçek'),
        vergiDairesi: e('Projeyi yaptıranın vergi dairesi'), vergiNo: e('Projeyi yaptıranın vergi no') };
      P.ayar = { ik3: e('Şebeke kısa devre akımı Ik3 (kA)'), trafoKVA: e('Trafo gücü (kVA)'), anaBesMesafe: e('Ana besleme mesafesi (m)'), kolonVars: e('Varsayılan kolon mesafesi (m)'),
        panoKat: e('Sayaç panosunun bulunduğu kat'), katYuk: e('Kat yüksekliği (m)'), kolonPay: e('Kolon yatay mesafe + bağlantı payı (m)'), rho: e('Toprak özdirenci ρ (Ω·m)'),
        cubukL: e('Topraklama çubuğu boyu L (m)'), cubukD: e('Çubuk çapı d (mm)'), cubukN: e('Çubuk adedi n'), eta: e('Kullanım katsayısı η'), temelA: e('Temel eni a (m)'), temelB: e('Temel boyu b (m)'),
        temelL: e('Temel çevre şerit uzunluğu L (m)'), gomulme: e('Gömülme derinliği h (m)'), toprakSinir: e('Topraklama direnci sınır değeri (Ω)'), sebekeTipi: e('Şebeke tipi') };
      Object.keys(P.ayar).forEach(function (k) { if (P.ayar[k] === '' || P.ayar[k] === '0') delete P.ayar[k]; });
      P.sedas = { gerilim: e('Gerilim seviyesi') || 'Alçak Gerilim', talep: e('Talep türü'), tesisatBilgi: e('Proje ve tesisat bilgileri'), tesisatNo: e('Tesisat no'), kofreNo: e('Kofre no'),
        emNo: e('Enerji müsaadesi no'), revizyon: e('Proje revizyon durumu'), retNo: e('Ret proje numarası'), sahip: e('Başvuru sahibi (kişi / kurum)'), telefon: e('Başvuru sahibi telefonu'),
        bucak: e('Bucak'), koy: e('Köy'), icKapi: e('İç kapı no (daire)'), aciklama: e('Başvuru açıklaması') };
      // müellif / firma: web'de boşsa Excel'dekini al (tüm projelerde ortak)
      var mEsle = { muellifAd: 'Adı soyadı', unvan: 'Ünvanı', oda: 'Kayıtlı bulunduğu oda', vergi: 'Vergi dairesi ve vergi sicil no', odaSicil: 'Oda sicil no', smm: 'Belge no (SMM)',
        diploma: 'Diploma no', dagitimKayit: 'Dağıtım şirketi kayıt no', firmaUnvan: 'Firma ticari unvanı', firmaKisa: 'Firma kısa adı (kapak başlığı)', firmaAdres: 'Firma adresi' }, mDegisti = false;
      Object.keys(mEsle).forEach(function (k) { var v = e(mEsle[k]).trim(); if (v && !S.M[k]) { S.M[k] = v; mDegisti = true; } });
      if (mDegisti) muellifKaydetPlanla();
    }
    // İcmal: proje türü (B3) ve mevcut abone satırları (45-84, mavi satırlar)
    var icS = wb.Sheets['İcmal Tablosu'];
    if (icS) {
      if (/ARTI/i.test(String(deger(icS, 'B3') || ''))) P.tur = 'Güç artışı';
      P.mevcutlar = [];
      for (var mr = 45; mr <= 84; mr++) {
        var mad = String(girilen(icS, 'A' + mr) || '').trim(); if (!mad) continue;
        var mfz = String(girilen(icS, 'J' + mr) || '');
        var mc = String(girilen(icS, 'D' + mr) || '').trim().toLocaleUpperCase('tr');
        P.mevcutlar.push({ ad: mad.replace(/\s*\((mevcut|yeni)[^)]*\)\s*$/i, ''), cins: H.CINSLER.indexOf(mc) >= 0 ? mc : 'KONUT', kat: String(girilen(icS, 'AI' + mr) || ''),
          kurulu: String(girilen(icS, 'B' + mr) || ''), talep: String(girilen(icS, 'C' + mr) || ''), faz: /mono/i.test(mfz) ? 'Monofaze' : (mfz ? 'Trifaze' : ''),
          sigorta: String(girilen(icS, 'F' + mr) || ''), kesit: String(girilen(icS, 'K' + mr) || ''), mesafe: String(girilen(icS, 'L' + mr) || ''),
          sayacAmper: String(girilen(icS, 'E' + mr) || ''), salter: String(girilen(icS, 'H' + mr) || ''), kar: String(girilen(icS, 'I' + mr) || '') });
      }
    }
    var ekS = wb.Sheets['Ek Hesaplar'];   // aydınlatma hesabı girdileri (B63:L74)
    if (ekS) {
      P.aydinlatma = [];
      for (var ar = 63; ar <= 74; ar++) {
        var ao = {}, dolu = false;
        AYD_SUT.forEach(function (c, k) { var v = girilen(ekS, String.fromCharCode(66 + k) + ar); ao[c[0]] = v === '' ? '' : String(v); if (v !== '' && c[0] !== 'd') dolu = true; });
        if (dolu && /^aydınlatma/i.test(String(deger(ekS, 'B60') || '')) === false && String(deger(ekS, 'B62') || '').indexOf('Kullanıldığı') < 0) dolu = false;
        if (dolu) P.aydinlatma.push(ao);
      }
      if (P.aydinlatma.length) { var sec2 = String(deger(ekS, 'D78') || '').trim(), si = P.aydinlatma.map(function (q) { return q.mahal; }).indexOf(sec2); P.aydinSecili = si >= 0 ? String(si) : ''; }
    }
    var gaMod = P.tur === 'Güç artışı';
    // Yükleme blokları: A sütununda "YÜKLEME TABLOSU" olan satır t; abone adı A(t+3); hatlar E sütununda "Toplam" görünene kadar
    var ry = X.utils.decode_range(y['!ref']), bloklar = [];
    for (var t = 1; t <= ry.e.r + 1; t++) {
      if (String(deger(y, 'A' + t)).trim().toLocaleUpperCase('tr') !== 'YÜKLEME TABLOSU') continue;
      var adHam = String(deger(y, 'A' + (t + 3)) || '').trim() || ('Abone ' + (bloklar.length + 1));
      var ad = adHam.replace(/\s*\(.*$/, '').trim(), durum = /mevcut/i.test(adHam) ? 'Mevcut' : (/artı|arti/i.test(adHam) ? 'Güç artışı' : 'Yeni');
      var ab = { ad: ad, durum: durum, cins: String(deger(y, 'L' + t) || 'KONUT').trim() || 'KONUT', kat: String(girilen(y, 'X' + (t + 2)) || ''), kolonMesafe: String(girilen(y, 'R' + (t + 2)) || ''),
        sayacTipi: String(girilen(y, 'T' + (t + 2)) || ''), sigorta: String(girilen(y, 'U' + (t + 2)) || ''), kesit: String(girilen(y, 'V' + (t + 2)) || ''), kablo: String(girilen(y, 'W' + (t + 2)) || ''),
        baraFaz: '', hatlar: [], altPanolar: [], _ust: String(girilen(y, 'W' + t) || ''), _linye: girilen(y, 'Y' + t) };
      if (H.CINSLER.indexOf(ab.cins) < 0) ab.cins = 'KONUT';
      for (var rr = t + 3; rr < t + 200; rr++) {
        var eS = deger(y, 'E' + rr);
        if (/^toplam/i.test(String(eS).trim())) break;
        // F/G/J: formülle gelse de hesaplanmış değeri al (sihirbaz satırları); H/I yalnız elle girildiyse (web kendisi hesaplar)
        var ac = String(deger(y, 'O' + rr) || '').trim(), j = sayiDeger(y, 'J' + rr), f = sayiDeger(y, 'F' + rr), gl = sayiDeger(y, 'G' + rr), hA = girilen(y, 'H' + rr), cin = girilen(y, 'I' + rr);
        if (!ac && !j && !f && !gl) continue;
        var faz = String(deger(y, 'N' + rr)).toLowerCase() === 'x' ? 'RST' : (String(deger(y, 'K' + rr)).toLowerCase() === 'x' ? 'R' : (String(deger(y, 'L' + rr)).toLowerCase() === 'x' ? 'S' : (String(deger(y, 'M' + rr)).toLowerCase() === 'x' ? 'T' : '')));
        var egri = /^\s*C/i.test(String(cin)) ? 'C' : (/^\s*B/i.test(String(cin)) ? 'B' : '');
        var isik = /aydınlatma|ışık/i.test(ac);
        if (!hA) { var tb = H.turBul(ac), tv = tb >= 0 ? H.TUR[tb] : null; if (!tv || !(tv[4] > 0)) hA = sayiDeger(y, 'H' + rr); }   // varsayılan sigortası olmayan yükler (klima vb.): Excel'in hesapladığı değer
        ab.hatlar.push({ aciklama: ac, adet: String(isik ? gl : f) || '', guc: String(j || ''), sigorta: String(hA || ''), egri: egri, mesafe: String(girilen(y, 'P' + rr) || ''), faz: faz === 'RST' ? 'RST' : '', _no: deger(y, 'E' + rr) });
      }
      ab._adli = !!String(deger(y, 'A' + (t + 3)) || '').trim();
      if (ab.hatlar.length || ab._adli) bloklar.push(ab);
    }
    // alt tablolar (W1 = üst tablo adı) üst aboneye alt pano olarak bağlanır
    bloklar.forEach(function (ab) {
      if (!ab._ust) return;
      var ust = bloklar.filter(function (q) { return q !== ab && q.ad.toLocaleLowerCase('tr') === String(ab._ust).replace(/\s*\(.*$/, '').trim().toLocaleLowerCase('tr'); })[0];
      if (!ust) return;
      ust.altPanolar.push({ ad: ab.ad, mesafe: '', trifaze: '', kat: ab.kat && ab.kat !== ust.kat ? ab.kat : '', hatlar: ab.hatlar });
      if (ab._linye) ust.hatlar = ust.hatlar.filter(function (h) { return String(h._no) !== String(ab._linye); });
      ab._alt = true;
    });
    if (gaMod) { var ilk = bloklar.filter(function (ab) { return !ab._alt; })[0]; bloklar = bloklar.filter(function (ab) { return ab === ilk || (ab._alt && ilk && ilk.altPanolar.some(function (al) { return al.ad === ab.ad; })); }); if (ilk) ilk.durum = 'Güç artışı'; }
    P.aboneler = bloklar.filter(function (ab) { return !ab._alt; }).map(function (ab) {
      delete ab._ust; delete ab._linye; delete ab._adli; ab.hatlar.forEach(function (h) { delete h._no; }); ab.altPanolar.forEach(function (al) { al.hatlar.forEach(function (h) { delete h._no; }); }); return ab;
    });
    if (!P.aboneler.length && !(P.mevcutlar || []).length) { toast('Excel dosyasında abone bloğu bulunamadı'); return; }
    if (!P.ad) P.ad = 'Excel\'den aktarılan proje';
    S.P = P; S.aktif = P.id; S.abSec = 0; S.sekme = 'aboneler'; hesapla(); kaydet(); render();
    toast(P.aboneler.length + ' yükleme tablosu' + ((P.mevcutlar || []).length ? ', ' + P.mevcutlar.length + ' mevcut abone' : '') + ' aktarıldı: ' + P.ad);
  }

