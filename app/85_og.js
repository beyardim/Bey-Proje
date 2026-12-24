  // ------------------------------------------------------------ v206: Orta Gerilim sayfası (og.js hesap, burada form + çıktı). Kayıtlar proje kayıtlarından ayrıdır.
  var OGS = { db: null, id: null, t: null };
  function ogYukle() {
    if (OGS.db) return; var d = null; try { d = JSON.parse(localStorage.getItem('bey_og_v1') || 'null'); } catch (e) { }
    OGS.db = d && d.k ? d : { k: {}, son: '' }; OGS.id = OGS.db.k[OGS.db.son] ? OGS.db.son : Object.keys(OGS.db.k)[0] || null;
    if (!OGS.id) ogYeni();
  }
  function ogYeni() { OGS.id = 'og' + Date.now().toString(36); OGS.db.k[OGS.id] = { ad: '' }; OGS.db.son = OGS.id; }
  function ogKaydet() { OGS.db.son = OGS.id; try { localStorage.setItem('bey_og_v1', JSON.stringify(OGS.db)); } catch (e) { } }
  function ogG() { return OGS.db.k[OGS.id]; }
  function ogR() { return window.TuelsanOG.hesapla(ogG()); }
  function ogAlan(k, et, o) {
    o = o || {}; var g = ogG(), V = window.TuelsanOG.VARS, v = g[k] != null ? g[k] : (o.bos ? '' : V[k]);
    if (o.sec) return '<label class="og-f' + (o.tam ? ' tam' : '') + '">' + et + '<select data-og="' + k + '">' + o.sec.map(function (q) { return '<option value="' + esc(q[0]) + '"' + (String(v) === String(q[0]) ? ' selected' : '') + '>' + esc(q[1]) + '</option>'; }).join('') + '</select></label>';
    if (o.kutu) return '<label class="og-f sec tam"><input type="checkbox" data-og="' + k + '"' + (v ? ' checked' : '') + '>' + et + '</label>';
    return '<label class="og-f' + (o.tam ? ' tam' : '') + '">' + et + '<input data-og="' + k + '"' + (o.metin ? '' : ' inputmode="decimal"') + ' placeholder="' + esc(o.yer || '') + '" value="' + esc(typeof v === 'number' ? String(v).replace('.', ',') : v) + '"></label>';
  }
  function ogForm() {
    var g = ogG(), O = window.TuelsanOG;
    return '<fieldset><legend>Trafo merkezi</legend>' +
      ogAlan('tip', 'Tip', { tam: 1, sec: [['direk', 'Direk tipi (400 kVA\'ya kadar)'], ['kosk', 'Beton köşk']] }) +
      ogAlan('tTip', 'Trafo tipi', { sec: [['hermetik', 'Hermetik'], ['genlesme', 'Genleşme depolu'], ['kuru', 'Kuru tip']] }) + (g.tip === 'kosk' ? ogAlan('koruma', 'OG koruması', { sec: [['sigorta', 'Sigorta'], ['kesici', 'Kesici + röle']] }) : '') +
      ogAlan('talepKW', 'Talep gücü (kW)', { yer: 'ör. 310' }) + ogAlan('cos', 'cos φ') +
      ogAlan('trafo', 'Trafo gücü', { sec: [['', 'Hesaptan seç']].concat(O.GUC.map(function (q) { return [q, sayi(q) + ' kVA']; })) }) + ogAlan('Un', 'OG gerilimi', { sec: O.UN.map(function (q) { return [q, O.fy(q) + ' kV']; }) }) +
      ogAlan('skq', 'Şebeke kısa devre gücü (MVA)') + ogAlan('uk', 'Trafo uk (%)', { yer: 'otomatik' }) +
      ogAlan('agL', 'Trafo – pano mesafesi (m)') + ogAlan('cikis', 'AG çıkış sayısı', { sec: [['', 'Şartnameye göre']].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (q) { return [q, q]; })) }) + '</fieldset>' +
      '<fieldset><legend>Kompanzasyon</legend>' + ogAlan('cos1', 'Kompanzasyondan önce cos φ') + ogAlan('cos2', 'Hedef cos φ') + '</fieldset>' +
      '<fieldset><legend>Topraklama</legend>' +
      ogAlan('topTip', 'Koruma ve işletme topraklaması', { tam: 1, sec: [['ayri', 'Ayrı (en az 20 m ara)'], ['birlesik', 'Birleşik']] }) +
      ogAlan('rho', 'Toprak özdirenci (Ω·m)') + ogAlan('tHata', 'Toprak hatası açma süresi', { sec: [['0.15', '0,15 s'], ['0.2', '0,2 s'], ['0.5', '0,5 s'], ['uzun', 'daha uzun']] }) +
      ogAlan('cubukTip', 'Kazık tipi', { sec: [['L', 'L 65x65x7 (TEDAŞ)'], ['yuvarlak', 'Yuvarlak çubuk']] }) + ogAlan('cubukL', 'Kazık boyu (m)') + (g.cubukTip === 'yuvarlak' ? ogAlan('cubukCap', 'Çubuk çapı (mm)') : '') + ogAlan('aralik', 'Kazık aralığı (m)') + ogAlan('rn', 'OG nötr direnci (Ω)') + ogAlan('notr', 'OG nötrü', { sec: [['direnc', 'Dirençle topraklı'], ['direkt', 'Doğrudan topraklı']] }) +
      ogAlan('nKoruma', 'Koruma kazık sayısı', { yer: 'otomatik' }) + (g.topTip === 'birlesik' ? '' : ogAlan('nIsletme', 'İşletme kazık sayısı', { yer: 'otomatik' })) +
      ogAlan('reOlcum', 'Ölçülen koruma direnci (Ω)', { yer: 'varsa' }) + (g.topTip === 'birlesik' ? '' : ogAlan('rbOlcum', 'Ölçülen işletme direnci (Ω)', { yer: 'varsa' })) + '</fieldset>' +
      '<fieldset><legend>OG yeraltı kablosu</legend>' + ogAlan('ogKablo', 'Merkez yeraltı kablosuyla besleniyor', { kutu: 1 }) +
      (g.ogKablo ? ogAlan('ogL', 'Uzunluk (m)') + ogAlan('ogMalz', 'İletken', { sec: [['Al', 'Alüminyum'], ['Cu', 'Bakır']] }) + ogAlan('ogSure', 'Kısa devre açma süresi (s)') : '') + '</fieldset>';
  }
  var OG_SEV = { 'KRİTİK': ['k', 'Kritik'], 'UYARI': ['y', 'Uyarı'], 'UYGUN': ['u', 'Uygun'], 'BİLGİ': ['i', 'Bilgi'] };
  var OG_DOS = { hazir: ['u', 'Hazır'], kismi: ['y', 'Kısmen'], siz: ['k', 'Siz'], yok: ['i', 'İstenmez'] };
  function ogKontSirali(R) { var s = ['KRİTİK', 'UYARI', 'UYGUN', 'BİLGİ']; return R.kont.slice().sort(function (a, b) { return s.indexOf(a.sev) - s.indexOf(b.sev); }); }
  function ogSonuc() {
    var R = ogR(); if (R.eksik) return '<div class="og-bos" role="status">' + esc(R.eksik) + '</div>';
    var oz = [['Trafo', sayi(R.S) + ' kVA'], ['OG / AG akımı', sayi(R.I1, 1) + ' / ' + sayi(R.I2) + ' A'], R.ogSig ? ['OG sigortası', window.TuelsanOG.fy(R.ogSig) + ' A'] : ['OG koruması', 'Kesici'], ['Ana şalter', '3x' + sayi(R.salter) + ' A'], ['AG kısa devre', sayi(R.ik2, 1) + ' kA'], ['Koruma topraklaması', sayi(R.RE, 2) + ' Ω']];
    return '<div class="og-ozet">' + oz.map(function (q) { return '<div><span>' + q[0] + '</span><b>' + q[1] + '</b></div>'; }).join('') + '</div>' +
      '<div class="og-dugmeler"><button type="button" class="btn pri" data-og-is="pdf">Hesap raporu ve şema (PDF)</button><button type="button" class="btn" data-og-is="dxf">Tek hat şeması (DXF)</button></div>' +
      '<h2 style="margin-top:0">Kontroller</h2>' + ogKontSirali(R).map(function (q) { var z = OG_SEV[q.sev]; return '<div class="og-k ' + z[0] + '"><b>' + z[1] + '</b><div><strong>' + esc(q.ad) + ':</strong> ' + esc(q.acik) + (q.kaynak ? '<small>' + esc(q.kaynak) + '</small>' : '') + '</div></div>'; }).join('') +
      '<h2>Tek hat şeması</h2><div class="og-sema">' + window.TuelsanSema.svg(window.TuelsanOG.sema(R, ogG().ad)).replace('aria-label="Kolon şeması"', 'aria-label="Trafo merkezi tek hat şeması"') + '</div>' +
      R.bolum.map(function (b) { return '<h2>' + esc(b.ad) + '</h2><table class="og-t"><tbody>' + b.s.map(function (q) { return '<tr><td>' + esc(q.ad) + '</td><td><b>' + esc(q.deger) + '</b>' + (q.durum === 'varsayım' ? '<span class="og-vars">varsayım</span>' : '') + '<small>' + esc([q.islem, q.kaynak].filter(Boolean).join(' · ')) + '</small></td></tr>'; }).join('') + '</tbody></table>'; }).join('') +
      '<h2>Primer malzeme listesi (TEDAŞ Form-13 kodları)</h2><table class="og-t"><colgroup><col style="width:52px"><col style="width:40%"><col><col style="width:52px"></colgroup><thead><tr><th>Kod</th><th>Malzeme</th><th>Karakteristik</th><th>Adet</th></tr></thead><tbody>' + R.primer.map(function (m) { return '<tr><td><b>' + esc(m[0]) + '</b></td><td>' + esc(m[1]) + '</td><td>' + esc(m[2]) + '</td><td>' + m[3] + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<h2>Proje dosyasında istenenler</h2><p class="note" style="margin:0 0 4px">3. şahıs tüketim tesisi, TEDAŞ onay usulü 2016/1 madde 5.4. “Siz” yazanları program üretmez.</p>' + R.dosya.map(function (q) { var z = OG_DOS[q.durum]; return '<div class="og-k ' + z[0] + '"><b>' + z[1] + '</b><div>' + q.no + '. ' + esc(q.ad) + (q.not ? '<small>' + esc(q.not) + '</small>' : '') + '</div></div>'; }).join('') +
      '<h2>Malzeme listesi</h2><table class="og-t"><colgroup><col style="width:42%"><col><col style="width:78px"></colgroup><thead><tr><th>Malzeme</th><th>Özellik</th><th>Miktar</th></tr></thead><tbody>' + R.malzeme.map(function (m) { return '<tr><td>' + esc(m[0]) + '</td><td>' + esc(m[1]) + '</td><td>' + (m[2] ? sayi(m[2]) + ' ' : '') + m[3] + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<p class="ana-not" style="text-align:left">Ön projedir. “Varsayım” yazan değerler kaynağıyla doğrulanmadı; son kontrol ve sorumluluk proje müellifindedir.</p>';
  }
  function ogUst() {
    var K = OGS.db.k, id = Object.keys(K);
    return '<label class="og-f">Proje adı<input data-og="ad" value="' + esc(ogG().ad || '') + '" placeholder="ör. Yılmaz Gıda trafo merkezi"></label>' +
      (id.length > 1 ? '<label class="og-f">Kayıtlı hesaplar<select data-og-sec="1">' + id.map(function (q) { return '<option value="' + q + '"' + (q === OGS.id ? ' selected' : '') + '>' + esc(K[q].ad || 'Adsız hesap') + '</option>'; }).join('') + '</select></label>' : '') +
      '<button type="button" class="btn" data-og-is="yeni">Yeni hesap</button>' + (id.length > 1 ? '<button type="button" class="btn" data-og-is="sil">Bu hesabı sil</button>' : '');
  }
  function ogCiz() { var e = $('#ogSayfa'); if (!e) return; e.innerHTML = '<div class="og-ust" id="ogUst">' + ogUst() + '</div><div class="og-izgara"><div class="og-form" id="ogForm">' + ogForm() + '</div><div class="og-sonuc" id="ogSonuc">' + ogSonuc() + '</div></div>'; }
  function ogDosya(u) { return (ogG().ad || 'Trafo merkezi').replace(/[\\/:*?"<>|]+/g, ' ').trim() + u; }
  function ogPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var R = ogR(); if (R.eksik) { toast(R.eksik); return; }
    var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), y = 18, M = S.M || {};
    doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
    var bas = function (t, h) { if (y > 262) { doc.addPage(); y = 18; } doc.setFont('TS', 'bold'); doc.setFontSize(h || 11); doc.setTextColor(25, 30, 40); doc.text(t, 15, y); y += 2.5; };
    var tab = function (head, body, kol) { doc.autoTable({ startY: y, head: head ? [head] : undefined, body: body, theme: 'grid', margin: { left: 15, right: 15 }, styles: { font: 'TS', fontSize: 8, cellPadding: 1.2, lineColor: [175, 175, 175], lineWidth: 0.12, textColor: [25, 30, 40], valign: 'middle' }, headStyles: { font: 'TS', fontStyle: 'bold', fillColor: [230, 235, 243], textColor: [25, 30, 40] }, columnStyles: kol, rowPageBreak: 'avoid' }); y = doc.lastAutoTable.finalY + 8; };
    doc.setFont('TS', 'bold'); doc.setFontSize(15); doc.text(ogG().ad || 'Trafo merkezi', 15, y); y += 6;
    doc.setFont('TS', 'normal'); doc.setFontSize(9.5); doc.text((R.g.tip === 'direk' ? 'Direk tipi' : 'Beton köşk') + ' trafo merkezi hesap raporu, ' + sayi(R.S) + ' kVA, ' + window.TuelsanOG.fy(R.g.Un) + '/0,4 kV · ' + new Date().toLocaleDateString('tr-TR'), 15, y); y += 9;
    R.bolum.forEach(function (b) { bas(b.ad); tab(['', 'Değer', 'Hesap', 'Kaynak'], b.s.map(function (q) { return [q.ad, q.deger + (q.durum === 'varsayım' ? ' (varsayım)' : ''), q.islem, q.kaynak]; }), { 0: { cellWidth: 44 }, 1: { cellWidth: 42, fontStyle: 'bold' }, 2: { cellWidth: 48 } }); });
    bas('Kontroller'); tab(['Durum', 'Konu', 'Açıklama'], ogKontSirali(R).map(function (q) { return [OG_SEV[q.sev][1], q.ad, q.acik]; }), { 0: { cellWidth: 16, fontStyle: 'bold' }, 1: { cellWidth: 38 } });
    bas('Primer malzeme listesi (Form-13 kodları)'); tab(['Kod', 'Malzeme', 'Karakteristik', 'Adet'], R.primer.map(function (m) { return m.map(String); }), { 0: { cellWidth: 14, fontStyle: 'bold' }, 1: { cellWidth: 66 }, 3: { cellWidth: 14 } });
    bas('Proje dosyasında istenenler (onay usulü 2016/1, md. 5.4)'); tab(['No', 'Belge', 'Durum', 'Not'], R.dosya.map(function (q) { return [String(q.no), q.ad, { hazir: 'Hazır', kismi: 'Kısmen', siz: 'Projeci ekler', yok: 'İstenmez' }[q.durum], q.not]; }), { 0: { cellWidth: 10 }, 1: { cellWidth: 66 }, 2: { cellWidth: 24, fontStyle: 'bold' } });
    bas('Malzeme listesi'); tab(['Malzeme', 'Özellik', 'Miktar'], R.malzeme.map(function (m) { return [m[0], m[1], (m[2] ? sayi(m[2]) + ' ' : '') + m[3]]; }), { 0: { cellWidth: 66 }, 2: { cellWidth: 24 } });
    doc.addPage(); cizPdf(doc, window.TuelsanOG.sema(R, ogG().ad), 210, 297, 15, 15);
    var n = doc.getNumberOfPages(); for (var i = 1; i <= n; i++) { doc.setPage(i); doc.setFont('TS', 'normal'); doc.setFontSize(7.5); doc.setTextColor(110); doc.text('Ön projedir; “varsayım” yazan değerler doğrulanmalıdır. Sorumluluk proje müellifindedir.', 15, 290); doc.text(i + ' / ' + n, 195, 290, { align: 'right' }); }
    dosyaKaydet(ogDosya(' OG hesap raporu.pdf'), doc.output('arraybuffer'));
  }
  function ogDxf() { var R = ogR(); if (R.eksik) { toast(R.eksik); return; } dxfKaydet(ogDosya(' tek hat.dxf'), dxfUret(window.TuelsanOG.sema(R, ogG().ad))); }
  (function () {
    var k = document.getElementById('ogSayfa'); if (!k) return;
    var degis = function (e) {
      var a = e.target.closest('[data-og]'); if (!a) return; var ad = a.getAttribute('data-og'), v = a.type === 'checkbox' ? a.checked : a.value;
      if (ogG()[ad] === v) return; ogG()[ad] = v; ogKaydet();
      if (ad === 'tip' || ad === 'topTip' || ad === 'ogKablo' || ad === 'cubukTip') { $('#ogForm').innerHTML = ogForm(); var o = $('#ogForm [data-og="' + ad + '"]'); if (o) o.focus(); }
      clearTimeout(OGS.t); OGS.t = setTimeout(function () { $('#ogSonuc').innerHTML = ogSonuc(); }, a.tagName === 'INPUT' && a.type !== 'checkbox' ? 250 : 0);
    };
    k.addEventListener('input', degis); k.addEventListener('change', function (e) {
      if (e.target.closest('[data-og-sec]')) { OGS.id = e.target.value; ogKaydet(); ogCiz(); return; } degis(e);
    });
    k.addEventListener('click', function (e) {
      var b = e.target.closest('[data-og-is]'); if (!b) return; var i = b.getAttribute('data-og-is');
      if (i === 'pdf') ogPdf(); else if (i === 'dxf') ogDxf(); else if (i === 'yeni') { ogYeni(); ogKaydet(); ogCiz(); }
      else if (i === 'sil') { if (b.dataset.onay) { delete OGS.db.k[OGS.id]; OGS.id = Object.keys(OGS.db.k)[0]; ogKaydet(); ogCiz(); } else { b.dataset.onay = 1; b.textContent = 'Silinsin mi? Yeniden basın'; b.classList.add('dan'); } }
    });
    window.BeyOG = { ac: function () { ogYukle(); ogCiz(); } };
  })();
