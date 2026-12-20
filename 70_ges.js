  // ------------------------------------------------------------ ÇATI GES sekmesi
  function gesAktif() { return !!(S.P && S.P.ges && S.P.ges.aktif === 'Evet'); }
  function gesG() { return window.TuelsanGes.gesHesap(S.P, S.R); }
  function gesSonucHtml() {
    var G = gesG(), v2 = function (x, k) { return sayi(x, k == null ? 2 : k); };
    var say = function (sv) { return G.kontrol.filter(function (k) { return k.seviye === sv; }).length; };
    var h = '<div class="kpis">' + [['DC kurulu güç', v2(G.pdc) + ' kWp'], ['AC kurulu güç', v2(G.pac) + ' kWe'], ['DC/AC oranı', v2(G.oran)], ['Yıllık üretim', sayi(G.uretim, 0) + ' kWh'], ['Dizilim', G.st.s + ' string x ' + sayi(G.st.ns, 0)]]
      .map(function (q) { return '<div class="kpi"><b>' + q[0] + '</b><span>' + q[1] + '</span></div>'; }).join('') + '</div>';
    h += '<p class="note" style="margin:10px 0 8px">' + (say('KRİTİK') ? '<span class="chip bad">' + say('KRİTİK') + ' uygun değil</span> ' : '') + (say('UYARI') ? '<span class="chip warn">' + say('UYARI') + ' kontrol edin</span> ' : '') + (!say('KRİTİK') && !say('UYARI') ? '<span class="chip ok">tüm kontroller uygun</span>' : '') + '</p>';
    h += '<div class="kl">' + G.kontrol.map(function (k) {
      return '<div class="k ' + k.seviye + '"><span class="g">GES</span><span class="t">' + esc(k.ad) + '</span><span class="v"><span class="chip ' + ({ 'KRİTİK': 'bad', 'UYARI': 'warn', 'BİLGİ': 'info', 'UYGUN': 'ok' })[k.seviye] + '">' + esc(k.deger) + '</span></span>' + (k.aciklama ? '<span class="d">' + esc(k.aciklama) + '</span>' : '') + '</div>';
    }).join('') + '</div>';
    h += '<p class="tp-alt" style="margin-top:16px">Seçilen ekipman</p><div class="scroll"><table><tbody>' + [
      ['DC kablo', G.dcKablo + ' · ' + G.dc.L + ' m · ΔU %' + sayi(G.dc.du, 2)], ['String sigortası', G.stringSig.gerek ? 'gPV ' + G.stringSig.In + ' A (her string)' : 'gerekmez (MPPT başına ≤ 2 string)'],
      ['DC yük ayırıcı', G.dcAyirici.U + ' V DC · ' + G.dcAyirici.I + ' A'], ['DC parafudr', 'Tip 2 · Ucpv ≥ ' + G.dcSpd.Ucpv + ' V'],
      ['AC kablo', G.kablo + ' · ' + G.ac.L + ' m · ΔU %' + sayi(G.ac.du, 2)], ['AC sigorta', (G.inv.tri ? '3x' : '1x') + 'C' + G.ac.sig + ' A (Iac = ' + sayi(G.ac.I, 1) + ' A)'],
      ['Kaçak akım rölesi', (G.inv.tri ? '4x' : '2x') + G.ac.kakA + ' A · ' + G.ac.kakMa + ' mA · Tip ' + G.ac.kakTip], ['AC parafudr', G.ac.spd], ['Sayaç', 'Çift yönlü elektronik ' + (G.inv.tri ? '3x' : '1x') + '5(100) A'], ['Topraklama', G.toprak + ' mm² Cu → PDB']
    ].map(function (r) { return '<tr><th style="text-align:left;width:34%">' + r[0] + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    return h;
  }
  function gesCizimHtml() { return zoomHtml(window.TuelsanSema.svg(window.TuelsanGes.gesPafta(S.P, S.R, S.M || {}).sayfalar[0]), true); }
  function gesYenile() { var a = $('#gesSonuc'); if (a) a.innerHTML = gesSonucHtml(); var c = $('#gesCizim'); if (c) c.innerHTML = gesCizimHtml(); }
  function renderGes() {
    var P = S.P, g = P.ges = P.ges || {}, ic = S.R.icmal, ak = gesAktif();
    var h = '<h2>Çatı GES projesi</h2><p class="lead">Lisanssız çatı uygulaması (öz tüketim): string ve inverter uyumu, DC / AC kablo ve koruma seçimi, tek hat şeması ve pafta.</p>';
    h += '<section class="panel"><h3>Proje</h3><div class="fields">' + alan('Bu projede çatı GES var', 'ges.aktif', { secenek: [['', 'Hayır'], ['Evet', 'Evet']] }) +
      (ak ? alan('Bağlı olduğu abone', 'ges.aboneUid', { secenek: [['', 'Oto: ' + ((ic[gesG().aboneI] || {}).ad || '—')]].concat(ic.filter(function (o, i) { return S.P.aboneler[i]; }).map(function (o, i) { return [S.P.aboneler[i].uid, (o.ad || ('Abone ' + (i + 1))) + ' · ' + String(o.faz || '').toLocaleLowerCase('tr')]; })) }) +
        alan('Sözleşme gücü (kW)', 'ges.sozlesme', { num: 1, ph: gesG().abone ? sayi(gesG().abone.talep / 1000, 2) : '', not: 'boşsa abonenin talep gücü' }) +
        alan('Yıllık özgül üretim (kWh/kWp)', 'ges.verim', { num: 1, ph: '1350', not: 'Sakarya ve çevresi için yaklaşık' }) + alan('Binada paratoner', 'ges.paratoner', { secenek: [['', 'Yok'], ['Var', 'Var']] }) : '') + '</div></section>';
    if (!ak) { main.innerHTML = h + '<section class="panel" style="margin-top:16px"><p class="note" style="margin:0">"Bu projede çatı GES var" seçeneğini <b>Evet</b> yapınca panel, inverter ve kablo girişleri, kontroller, tek hat şeması ve pafta açılır. GES paftası proje paketine ve teslim dosyasına da eklenir.</p></section>'; return; }
    h += '<div class="grid2" style="margin-top:16px"><div class="stack"><section class="panel"><h3>Panel</h3><div class="fields">' +
      alan('Panel (marka / model)', 'ges.panel', { ph: 'Monokristal 550 Wp' }) + alan('Panel sayısı', 'ges.adet', { num: 1, ph: '10' }) + alan('Panel gücü (Wp)', 'ges.wp', { num: 1, ph: '550' }) +
      alan('Voc (V)', 'ges.voc', { num: 1, ph: '49,9' }) + alan('Vmp (V)', 'ges.vmp', { num: 1, ph: '41,9' }) + alan('Isc (A)', 'ges.isc', { num: 1, ph: '14,0' }) + alan('Imp (A)', 'ges.imp', { num: 1, ph: '13,13' }) +
      alan('Voc sıcaklık katsayısı (%/°C)', 'ges.bVoc', { num: 1, ph: '-0,27' }) + '</div></section>' +
      '<section class="panel"><h3>İnverter</h3><div class="fields">' + alan('İnverter (marka / model)', 'ges.inv', { ph: 'Şebeke bağlantılı inverter' }) + alan('AC nominal güç (kW)', 'ges.invKw', { num: 1, ph: '5' }) +
      alan('Faz', 'ges.invFaz', { secenek: [['', 'Monofaze'], ['Trifaze', 'Trifaze']] }) + alan('En yüksek DC giriş gerilimi (V)', 'ges.vdcMax', { num: 1, ph: '600' }) +
      alan('MPPT alt sınırı (V)', 'ges.mpptMin', { num: 1, ph: '90' }) + alan('MPPT üst sınırı (V)', 'ges.mpptMax', { num: 1, ph: '550' }) + alan('MPPT sayısı', 'ges.mpptSay', { num: 1, ph: '2' }) + alan('MPPT başına en yüksek akım (A)', 'ges.mpptI', { num: 1, ph: '16' }) + '</div></section>' +
      '<section class="panel"><h3>Dizilim, kablo ve koruma</h3><div class="fields">' + alan('String sayısı', 'ges.stringSay', { num: 1, ph: 'oto' }) + alan('En düşük ortam sıcaklığı (°C)', 'ges.tmin', { num: 1, ph: '-10' }) + alan('En yüksek hücre sıcaklığı (°C)', 'ges.thucre', { num: 1, ph: '70' }) +
      alan('DC kablo uzunluğu, string başı (m)', 'ges.dcL', { num: 1, ph: '25' }) + alan('DC kablo kesiti', 'ges.dcS', { secenek: [['', '6 mm²'], ['4', '4 mm²'], ['10', '10 mm²']] }) +
      alan('AC kablo uzunluğu (m)', 'ges.acL', { num: 1, ph: '15' }) + alan('AC kablo kesiti (mm²)', 'ges.acS', { num: 1, ph: 'oto' }) + alan('AC sigorta (A)', 'ges.acSig', { num: 1, ph: 'oto' }) +
      alan('Kaçak akım (mA)', 'ges.kakMa', { num: 1, ph: '30' }) + alan('Kaçak akım tipi', 'ges.kakTip', { secenek: [['', 'Tip A'], ['B', 'Tip B']], not: 'inverterde DC kaçak izleme yoksa Tip B' }) + alan('Topraklama iletkeni (mm²)', 'ges.toprakS', { num: 1, ph: '16' }) + '</div></section></div>' +
      '<div class="stack"><section class="panel"><h3>Hesap ve kontroller</h3><div id="gesSonuc">' + gesSonucHtml() + '</div></section></div></div>';
    h += '<section class="panel" style="margin-top:16px"><div class="row" style="margin-bottom:10px"><h3 style="margin:0;flex:1">Çatı GES paftası</h3><button class="btn sm pri" data-act="gesPdf" type="button">PDF indir</button><button class="btn sm" data-act="gesDxf" type="button">DXF indir</button></div>' +
      '<p class="note" style="margin:0 0 8px">Tek hat şeması, hesap özeti, kontroller ve notlar projenin anteti ile ("ÇATI GES ELEKTRİK PROJESİ", pafta no G).</p><div id="gesCizim">' + gesCizimHtml() + '</div></section>';
    main.innerHTML = h;
  }
  function gesPafta() { return window.TuelsanGes.gesPafta(S.P, S.R, S.M || {}); }
  function gesPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var pf = gesPafta(), doc = null;
    pf.sayfalar.forEach(function (E) {
      if (!doc) { doc = new window.jspdf.jsPDF({ orientation: pf.W >= pf.H ? 'landscape' : 'portrait', unit: 'mm', format: [pf.W, pf.H] }); doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold'); }
      else doc.addPage([pf.W, pf.H], pf.W >= pf.H ? 'landscape' : 'portrait');
      cizPdf(doc, E, pf.W, pf.H, 0, 0);
    });
    dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + '_Cati_GES_' + pf.kagit + '.pdf', doc.output('arraybuffer'));
  }
  function gesDxf() {
    var pf = gesPafta(), tum = []; pf.sayfalar.forEach(function (E) { tum = tum.concat(E); });
    dxfKaydet(dosyaAdi('dxf').replace(/\.dxf$/, '') + '_Cati_GES_' + pf.kagit + '.dxf', dxfUret(tum));
  }
  function zayifPafta() { return window.TuelsanSema.zayifPafta(S.P, S.R, S.M || {}); }
  function zayifPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var pf = zayifPafta(), doc = null;
    pf.sayfalar.forEach(function (E) {
      if (!doc) { doc = new window.jspdf.jsPDF({ orientation: pf.W >= pf.H ? 'landscape' : 'portrait', unit: 'mm', format: [pf.W, pf.H] }); doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold'); }
      else doc.addPage([pf.W, pf.H], pf.W >= pf.H ? 'landscape' : 'portrait');
      cizPdf(doc, E, pf.W, pf.H, 0, 0);
    });
    dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + '_Zayif_Akim_Paftasi_' + pf.kagit + '.pdf', doc.output('arraybuffer'));
  }
  function zayifDxf() {
    var pf = zayifPafta(), tum = [];
    pf.sayfalar.forEach(function (E) { tum = tum.concat(E); });
    dxfKaydet(dosyaAdi('dxf').replace(/\.dxf$/, '') + '_Zayif_Akim_Paftasi_' + pf.kagit + '.dxf', dxfUret(tum));
  }

