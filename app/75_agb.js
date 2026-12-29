  // ------------------------------------------------------------ AG BAĞLANTI HATTI
  var AGB_ARAC = [['sec', 'Seç / düzenle', 'nesneye tıklayın: seçime ekler · Shift + tıklama: çıkarır · boş yere tıklayıp kutu açın ya da basılı sürükleyin (kement) · sağa: içinde kalanlar, sola: değenler · Delete: sil · Esc: bırak · orta tuş: kaydır'],
    ['kirp', 'Kırp (Trim)', 'kırpılacak parçaya tıklayın ya da basılı tutup üstünden geçin · kesişimler arasındaki parça silinir · Esc, Enter ya da sağ tık: bitir'],
    ['parsel', 'Parsel', 'köşelere tıklayın · K: kapat · Enter, boşluk ya da sağ tık: bitir · U ya da Backspace: son noktayı sil · sayı yazıp Enter: o uzunlukta çiz'],
    ['bina', 'Bina', 'köşelere tıklayın · K: kapat · Enter, boşluk ya da sağ tık: bitir · U: son noktayı sil · sayı + Enter: uzunluk'],
    ['yol', 'Yol kenarı', 'noktalara tıklayın · Enter, boşluk ya da sağ tık: bitir · U: son noktayı sil · sayı + Enter: uzunluk'],
    ['sokak', 'Sokak adı', 'yazının başına ve sonuna tıklayın'], ['direk', 'Direk / TR', 'bağlantı noktasına tıklayın'], ['kofre', 'Kofre', 'kofrenin yerine tıklayın'],
    ['kablo', 'Kablo kırılımı', 'direkten kofreye kablonun dönüş noktaları'], ['ada', 'Ada/parsel yazısı', 'yazının yerine tıklayın'],
    ['kabloYazi', 'Kablo yazısı', 'kablo yazısının yerine tıklayın (boş bırakılırsa çakışmayan yere kendiliğinden konur)'], ['direkYazi', 'TR yazısı', 'bağlantı noktası yazısının yerine tıklayın'],
    ['olcek', 'Ölçek', 'uzunluğunu bildiğiniz bir kenarın iki ucuna tıklayın, sonra metresini yazıp Enter']];
  var AGB_GIZLI = ['proje', 'aboneler', 'icmal', 'hesap', 'sema', 'zayif', 'tplan', 'ges', 'pafta', 'kontrol', 'cikti'];   // AG bağlantı hattı projesinde gizlenen sekmeler
  var AGB = { arac: 'parsel', aktif: null, geri: [], opak: 0.6, ortho: false, osnap: true, view: null, secim: [], kutu: null, kement: null, fare: null, yazim: '', olcekP: null, kaydir: null, tutma: null };
  function asansorYuzde() { var b = (S.R && S.R.ayar.binaCinsi) || ''; return b === 'Büro' || b === 'Otel / motel / tatil köyü' ? 100 : (b === 'Okul' || b === 'Hastane' ? 85 : 55); }
  function agbMi() { return S.P && (S.P.tur === H.AGB_TUR || S.P.tur === H.SNT_TUR); }   // tek sayfalık proje türleri (AG bağlantı hattı, şantiye)
  function sntMi() { return S.P && S.P.tur === H.SNT_TUR; }
  function agbVaz() { S.P.agb = S.P.agb || {}; var Z = S.P.agb.vaz = S.P.agb.vaz || {}; Z.bina = Z.bina || []; Z.yollar = Z.yollar || []; Z.sokaklar = Z.sokaklar || []; Z.acik = Z.acik || []; Z.kablo = Z.kablo || []; return Z; }
  function agbMuellif() { var M = S.M || {}; return { ad: M.muellifAd || '', sicil: M.odaSicil || '', sedasNo: M.dagitimKayit || '' }; }
  function agbEleman() { return sntMi() ? window.TuelsanSema.sntCiz(S.P, S.R, S.M || {}) : window.TuelsanSema.agbCiz(S.P, S.R, agbMuellif()); }
  function agbVazHtml() {
    return '<section class="panel" style="margin-top:16px" id="agbVazPanel"><h3>Vaziyet planı</h3><p class="note" style="margin:0 0 10px">Parsel dosyasını (GeoJSON / KML) buraya sürükleyin, yapıştırın (Ctrl+V) ya da Parsel dosyası düğmesiyle yükleyin; ya da belediye parsel sorgu ekranının görüntüsünü yükleyin ya da kopyalayıp bu sayfaya yapıştırın (Ctrl+V), sonra üzerine çizin. Görsel yalnızca altlıktır, çıktıya girmez; çizim sayfadaki vaziyet alanına sığdırılır.</p>' +
      '<div class="agb-arac" role="toolbar" aria-label="Vaziyet çizim araçları">' + AGB_ARAC.map(function (a) { return '<button type="button" class="btn sm" data-act="agbArac" data-a="' + a[0] + '" aria-pressed="' + String(AGB.arac === a[0]) + '" title="' + esc(a[2] + kyIpucu(KY_AGB, a[0])) + '">' + esc(a[1]) + '</button>'; }).join('') +
      '<input id="agbSokakAd" placeholder="Sokak adı (ör. Firdevs Sk.)" aria-label="Sokak adı" autocomplete="off"' + (AGB.arac === 'sokak' ? '' : ' hidden') + '>' +
      '<span class="agb-ayrac"></span><button type="button" class="btn sm" data-act="agbBitir">Bitir</button><button type="button" class="btn sm" data-act="agbGeri">Geri al</button><button type="button" class="btn sm dan" data-act="agbSil">Seçili aracı temizle</button></div>' +
      '<div class="agb-arac" style="margin-top:8px"><button type="button" class="btn sm agb-mod" data-act="agbOrtho" aria-pressed="' + AGB.ortho + '" title="Yalnız yatay / dikey çizim (F8, ya da Shift basılı tutun)">ORTHO <kbd>F8</kbd></button>' +
      '<button type="button" class="btn sm agb-mod" data-act="agbOsnap" aria-pressed="' + AGB.osnap + '" title="Köşe ve orta noktalara yakalama (F3)">YAKALAMA <kbd>F3</kbd></button>' +
      '<button type="button" class="btn sm agb-mod" data-act="agbPolar" aria-pressed="' + AGB.polar + '" title="45° katlarına yakalama (F10)">POLAR <kbd>F10</kbd></button>' +
      '<button type="button" class="btn sm" data-act="agbSigdir" title="Tümünü göster (Z)">Sığdır</button><span class="agb-ayrac"></span>' +
      '<label class="btn sm ikincil" style="cursor:pointer">Görsel yükle<input type="file" id="agbGorsel" accept="image/*" hidden></label>' +
      '<label class="btn sm ikincil" style="cursor:pointer" title="TKGM Parsel Sorgu\'dan indirdiğiniz GeoJSON ya da KML: parsel gerçek ölçüsüyle çizilir">Parsel dosyası<input type="file" id="agbParsel" accept=".geojson,.json,.kml,application/json,application/geo+json,application/vnd.google-earth.kml+xml" hidden></label>' +
      '<button type="button" class="btn sm ikincil" data-act="agbTkgm" title="Proje bilgilerindeki il/ilçe/mahalle/ada/parsel ile TKGM Parsel Sorgu servisinden bu parselin sınırını getirir (günlük sorgu limiti vardır)">TKGM\'den getir</button>' +
      '<select id="agbDilim" class="btn sm" aria-label="TM dilimi (orta meridyen)" title="ITRF96 3° TM orta meridyeni; Otomatik: parselin boylamından"><option value="">Dilim: otomatik</option>' + [27, 30, 33, 36, 39, 42, 45].map(function (d) { return '<option value="' + d + '"' + (AGB.dilim === d ? ' selected' : '') + '>' + d + '° dilim</option>'; }).join('') + '</select>' +
      (agbVaz().parsel && agbVaz().parsel.length > 2 ? '<button type="button" class="btn sm" data-act="agbSaha" title="Parsel, direk, kofre ve hat noktalarını telefonda açılan KML, GeoJSON ve koordinat listesi (CSV) olarak indirir">Saha dosyaları</button><button type="button" class="btn sm" data-act="agbParselDxf" title="Gerçek ölçülü parsel DXF (ITRF96 3° TM koordinatlarıyla)">Parsel DXF</button>' : '') +
      '<label class="agb-opak">Altlık <input type="range" id="agbOpak" min="0" max="1" step="0.05" value="' + AGB.opak + '"></label>' +
      (S.P.agb && S.P.agb.gorsel ? '<button type="button" class="btn sm" data-act="agbGorselSil">Görseli kaldır</button>' : '') + '</div>' +
      '<div id="agbTuval" class="agb-tuval"></div><div class="agb-komut" aria-live="polite"><span id="agbKomut"></span><span id="agbKoord"></span></div>' +
      '<p class="note" style="margin:6px 0 0">Fare tekerleği: yakınlaştır · orta tuş ya da Seç aracında boş yeri sürükle: kaydır · sağ tık, Enter ya da boşluk: bitir · Esc: iptal · Ctrl+Z: geri al</p></section>';
  }
  function agbBagla() {
    var gi = $('#agbGorsel'); if (gi) gi.addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; if (f) agbGorselOku(f); e.target.value = ''; });
    var pi = $('#agbParsel'); if (pi) pi.addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; if (f) agbParselOku(f); e.target.value = ''; });
    ['#f-agb-hatPay', '#f-agb-hatAralik', '#f-agb-parselDisi', '#f-agb-parselIci', '#f-agb-kesit'].forEach(function (id) { var e = $(id); if (e) { e.addEventListener('input', function () { setTimeout(agbHatOzetle, 50); }); e.addEventListener('change', function () { setTimeout(agbHatOzetle, 50); }); } });
    agbHatOzetle();
    var dl = $('#agbDilim'); if (dl) dl.addEventListener('change', function () { AGB.dilim = +dl.value || 0; });
    var op = $('#agbOpak'); if (op) op.addEventListener('input', function () { AGB.opak = +op.value; var im = main.querySelector('#agbTuval image'); if (im) im.setAttribute('opacity', AGB.opak); });
  }
  // ---- şantiye projesi sekmesi
  function sntHazirla() { var P = S.P; P.agb = P.agb || {}; P.snt = P.snt || {}; if (!P.snt.linyeler) P.snt.linyeler = H.sntVarsayilan(); if (!P.agb.kesit) P.agb.kesit = '4x6'; }
  function renderSnt() {
    sntHazirla(); if (!S.R.snt) hesapla();
    var T = S.R.snt || {}, Sn = S.P.snt;
    var h = '<h2>Şantiye elektrik projesi</h2><p class="lead">Elektrik tesisat şantiye projesi: vaziyet planı, pano detayı, hesaplar, yükleme tablosu ve kolon şemasıyla tek sayfa.</p>';
    h += '<section class="panel"><h3>Proje bilgileri</h3><div class="fields">' + alan('Proje adı', 'ad') + alan('Proje türü', 'tur', { secenek: ['Yeni abonelik', 'Güç artışı', H.AGB_TUR, H.SNT_TUR] }) +
      alan('Yapı sahibi', 'musteri') + ilIlceAlan() + alan('Mahalle', 'mahalle') + alan('Sokak / cadde', 'snt.sokak') + alan('Kapı no', 'snt.kapiNo') +
      alan('Pafta', 'snt.pafta') + alan('Ada', 'ada') + alan('Parsel', 'parsel') + alan('Proje no', 'snt.projeNo') + alan('Çizim tarihi', 'snt.tarih', { ph: T.tarih || 'aa/yyyy' }) + '</div></section>';
    h += '<section class="panel" style="margin-top:16px"><h3>Besleme hattı ve şantiye panosu</h3><div class="fields">' +
      alan('Bağlantı noktası (direk / trafo no)', 'agb.baglantiNoktasi', { ph: 'TR1093A26' }) +
      alan('Kablo kesiti', 'agb.kesit', { secenek: H.AGB_KESIT.map(function (k) { return [k, k + ' mm²']; }) }) + alan('Kablo tipi', 'agb.kablo', { secenek: [['', 'NYY (bakır)'], ['NAYY', 'NAYY (alüminyum)']] }) +
      alan('Besleme hattı uzunluğu (m)', 'agb.parselDisi', { num: 1, ph: 'ör. 120' }) +
      alan('Giriş sigortası (AOS)', 'snt.girisSig', { ph: T.girisYazi || '3x40' }) + alan('Sayaç', 'snt.sayac', { ph: T.sayacYazi || '3x5(100) A' }) + alan('Çıkış sigortası (AOS)', 'snt.cikisSig', { ph: T.cikisYazi || '3x32' }) +
      alan('Kaçak akım rölesi', 'snt.kakr', { ph: T.kakrYazi || '4x32A' }) +
      alan('Besleyen trafo gücü (kVA)', 'ayar.trafoKVA', { num: 1, ph: '—', not: 'kısa devre hesabı için', liste: ['50', '100', '160', '250', '400', '630', '800', '1000', '1250', '1600'] }) + alan('Şebeke Ik3 (kA)', 'ayar.ik3', { num: 1, ph: '—', not: 'SEDAŞ bildirdiyse; trafo yerine' }) +
      alan('Sigorta kesme kapasitesi (kA)', 'snt.kA', { ph: T.kA || 'oto', not: 'boşsa hesaplanır; en az 10 kA' }) + '</div>' +
      '<p class="tp-alt" style="margin-top:16px">Topraklama</p><div class="fields">' + alan('Kaçak akım rölesi açma akımı (mA)', 'snt.kakrMa', { num: 1, ph: '30' }) + alan('Topraklama iletkeni (mm² Cu)', 'snt.peKesit', { num: 1, ph: String(T.peS || 6) }) + alan('İzin verilen dokunma gerilimi UL', 'snt.UL', { secenek: [['', '50 V'], ['25', '25 V (şantiye / tarım)']] }) + alan('Toprak özgül direnci (Ω·m)', 'snt.rho', { num: 1, ph: '100' }) +
      alan('Elektrot uzunluğu (m)', 'snt.elL', { num: 1, ph: '3,5' }) + alan('Elektrot çapı (mm)', 'snt.elD', { num: 1, ph: '20' }) + alan('Elektrot sayısı', 'snt.elN', { num: 1, ph: '1' }) + '</div></section>';
    h += '<section class="panel" style="margin-top:16px"><h3>Yükleme tablosu (linyeler)</h3><div class="scroll"><table class="hat snt-tablo"><thead><tr><th>No</th><th>Açıklama</th><th>Güç (W)</th><th>Faz</th><th>Sigorta (A)</th><th>Priz</th><th>Lamba</th><th></th></tr></thead><tbody>' +
      Sn.linyeler.map(function (l, i) {
        var b = 'snt.linyeler.' + i + '.', o = (T.linyeler || [])[i] || {};
        return '<tr><td class="num">' + (i + 1) + '</td><td class="w-ac"><input data-bind="' + b + 'ad" value="' + esc(l.ad || '') + '" aria-label="Açıklama"></td>' +
          '<td><input class="num" inputmode="decimal" data-bind="' + b + 'guc" value="' + esc(l.guc || '') + '" aria-label="Güç"></td>' +
          '<td><select data-bind="' + b + 'faz" aria-label="Faz">' + ['RST', 'R', 'S', 'T'].map(function (f) { return '<option' + ((l.faz || 'RST') === f ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select></td>' +
          '<td><input class="num" data-bind="' + b + 'sigorta" value="' + esc(l.sigorta || '') + '" placeholder="' + esc(o.sigYazi || '') + '" aria-label="Sigorta"></td>' +
          '<td><input class="num" data-bind="' + b + 'priz" value="' + esc(l.priz == null ? '' : l.priz) + '" placeholder="1" aria-label="Priz"></td>' +
          '<td><input class="num" data-bind="' + b + 'lamba" value="' + esc(l.lamba == null ? '' : l.lamba) + '" placeholder="-" aria-label="Lamba"></td>' +
          '<td class="islem"><button class="btn sm dan" type="button" data-act="sntLinSil" data-i="' + i + '" aria-label="Linyeyi sil" title="Sil">×</button></td></tr>';
      }).join('') + '</tbody></table></div><div class="row" style="margin-top:10px"><button class="btn sm" type="button" data-act="sntLinEkle"' + (Sn.linyeler.length >= 8 ? ' disabled' : '') + '>+ Linye ekle</button><span class="note">En çok 8 linye. Sigorta boş bırakılırsa güce göre seçilir (en az 16 A).</span></div>' +
      '<p class="tp-alt" style="margin-top:16px">Pano sonrası en uzak yük (toplam gerilim düşümü için)</p><div class="fields">' +
      alan('Uzaklık (m)', 'snt.icL', { num: 1, ph: '3' }) + alan('Kesit (mm²)', 'snt.icKesit', { num: 1, ph: '4' }) + alan('Güç (W)', 'snt.icGuc', { num: 1, ph: T.icP ? String(Math.round(T.icP)) : 'en büyük linye' }) + '</div>' +
      '<div class="ayd-sonuc" id="agbSonuc" style="margin-top:14px"></div></section>';
    h += agbVazHtml().replace('<h3>Vaziyet planı</h3>', '<h3>Vaziyet planı</h3>').replace('Kofrenin yerine', 'Sayaç panosunun yerine');
    h += '<section class="panel" style="margin-top:16px"><div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><h3 style="margin:0">Sayfa önizlemesi</h3><div class="row" style="gap:8px"><button class="btn pri" data-act="agbPdf" type="button">PDF indir</button><button class="btn ikincil" data-act="agbDxf" type="button">DXF indir</button></div></div>' +
      '<div id="agbOnizleme" style="margin-top:12px"></div></section>';
    main.innerHTML = h;
    agbSonucYaz(); agbTuvalCiz(); agbOnizle(true); agbBagla();
  }
  function sntSonucYaz(e) {
    var T = S.R && S.R.snt; if (!T) return;
    var c = function (ok) { return '<span class="chip ' + (ok ? 'ok' : 'bad') + '">' + (ok ? 'UYGUNDUR' : 'UYGUN DEĞİL') + '</span>'; };
    e.innerHTML = 'Kurulu güç = talep gücü = <b>' + sayi(T.kurulu) + ' W</b><br>' +
      'Akım: I = ' + sayi(T.kurulu) + ' / (1,73 · 380) = <b>' + sayi(T.I, 2) + ' A</b> ' + (T.IOk ? '≤' : '>') + ' Iz = ' + (T.Iz || '-') + ' A (Vatan, toprakta) ' + c(T.IOk) + '<br>' +
      'Besleme gerilim düşümü: %e = ' + String(T.c).replace('.', ',') + ' · ' + sayi(T.L) + ' · ' + sayi(T.kurulu / 1000, 2) + ' / ' + sayi(T.S) + ' = <b>' + (T.du1 == null ? '-' : sayi(T.du1, 3)) + '</b> ' + (T.du1Ok ? '≤' : '>') + ' 1,5 ' + c(T.du1Ok) + '<br>' +
      'Toplam (en uzak yüke kadar): <b>' + sayi(T.duTop, 2) + '</b> ' + (T.duTopOk ? '≤' : '>') + ' 3 ' + c(T.duTopOk) + '<br>' +
      kdSatir(T.kd, T.ikPano, 'pano girişi', T.kA, T.kAOk, 'Giriş sigortası') + '<br>' +
      (T.top ? 'Topraklama: Rk = 50 / ' + sayi(T.top.Ia, 3) + ' = <b>' + sayi(T.top.Rk, 1) + ' Ω</b>, Re = ' + (T.top.n > 1 ? sayi(T.top.Re1, 2) + ' / ' + T.top.n + ' = ' : '') + '<b>' + sayi(T.top.Re, 2) + ' Ω</b> ' + (T.top.ok ? '≤' : '>') + ' Rk ' + c(T.top.ok) : '') +
      (T.uyari.length ? '<br><span style="display:inline-block;margin-top:6px">' + T.uyari.map(function (u) { return '<span class="chip warn">' + esc(u) + '</span>'; }).join(' ') + '</span>' : '');
  }
  function renderAgb() {
    if (sntMi()) { renderSnt(); return; }
    var G = S.R.agb, o = G.oto || {}, ag = agbMi();
    var ph = function (v, son) { return v == null || v === '' ? '' : String(v) + (son || ''); };
    var h = '<h2>AG bağlantı hattı projesi</h2><p class="lead">' + (ag ? 'SEDAŞ AG bağlantı hattı tesis projesi: tek sayfa A4, hesaplar ve vaziyet planıyla.' : 'Bu projenin iç tesisat hesabından AG bağlantı hattı projesi. Gri değerler hesaptan gelir, istediğinizi değiştirebilirsiniz.') + '</p>';
    if (ag) h += '<section class="panel"><h3>Proje bilgileri</h3><div class="fields">' + alan('Proje adı', 'ad') + alan('Proje türü', 'tur', { secenek: ['Yeni abonelik', 'Güç artışı', H.AGB_TUR, H.SNT_TUR] }) +
      alan('Yapı sahibi', 'musteri') + ilIlceAlan() + alan('Mahalle', 'mahalle') + alan('Ada', 'ada') + alan('Parsel', 'parsel') + '</div></section>';
    h += '<section class="panel" style="margin-top:16px"><h3>Başvuru bilgileri</h3><div class="fields">' +
      alan('Kullanım amacı', 'agb.kullanim', { ph: 'Konut', liste: ['Konut', 'Ticarethane', 'Konut + Ticarethane', 'Sanayi', 'Tarımsal sulama', 'Şantiye'] }) +
      alan('Kofre no', 'agb.kofre') + alan('Onaylı iç tesisat proje no', 'agb.icProjeNo') + alan('Enerji müsaadesi no', 'agb.enerjiNo') + alan('Tesisat no', 'agb.tesisatNo') +
      alan('Bağlantı noktası', 'agb.baglantiNoktasi', { ph: 'TR2502F10' }) + alan('Bağlantı noktası türü', 'agb.noktaTuru', { secenek: [['', 'Direk'], ['TRAFO', 'Trafo'], ['KOFRE', 'Kofre'], ['DAĞITIM KUTUSU', 'Dağıtım kutusu']] }) +
      alan('Koordinat X', 'agb.x', { ph: '40.693313' }) + alan('Koordinat Y', 'agb.y', { ph: '29.960372' }) + '</div></section>';
    h += '<section class="panel" style="margin-top:16px"><h3>Hat bilgileri</h3><div class="fields">' +
      alan('Kurulu güç (W)', 'agb.kurulu', { num: 1, ph: ph(o.kurulu) }) + alan('Talep güç (W)', 'agb.talep', { num: 1, ph: ph(o.talep) }) +
      alan('Sigorta (A)', 'agb.sigorta', { ph: o.sigorta ? '3x' + o.sigorta : '3x40', not: 'iç tesisat projesindeki ana sigorta' }) + alan('YKR (A)', 'agb.ykr', { ph: 'sigorta ile aynı' }) + alan('YKR kaçak akım (mA)', 'agb.ykrMa', { num: 1, ph: '300' }) +
      alan('Kablo kesiti', 'agb.kesit', { secenek: [['', o.kesit ? 'Projeden: ' + o.kesit + ' mm²' : 'Seçin']].concat(H.AGB_KESIT.map(function (k) { return [k, k + ' mm²']; })), not: 'mevcut projedeki kesit' }) +
      alan('Kablo tipi', 'agb.kablo', { secenek: [['', 'NYY (bakır)'], ['NAYY', 'NAYY (alüminyum)']] }) + alan('Bağlantı hattı tipi', 'agb.tip', { secenek: [['', 'Yeraltı'], ['HAVAİ', 'Havai']] }) +
      alan('Taşıt yolu geçişi', 'agb.yolGecis', { secenek: [['', 'Yok'], ['Var', 'Var (boru, en az 1 m)']], not: 'EKAT Yön. md. 58 b/16' }) + alan('Havai hat yerden yükseklik (m)', 'agb.yukseklik', { num: 1, ph: '—', not: 'Havai hatta; EKAT Yön. md. 46' }) +
      alan('Parsel dışı mesafe (m)', 'agb.parselDisi', { num: 1, ph: o.L ? 'toplam ' + o.L : '' }) + alan('Parsel içi mesafe (m)', 'agb.parselIci', { num: 1 }) +
      alan('Besleyen trafo gücü (kVA)', 'ayar.trafoKVA', { num: 1, ph: '—', not: 'kısa devre hesabı için', liste: ['50', '100', '160', '250', '400', '630', '800', '1000', '1250', '1600'] }) + alan('Şebeke Ik3 (kA)', 'ayar.ik3', { num: 1, ph: '—', not: 'SEDAŞ bildirdiyse; trafo yerine' }) +
      alan('Kofre sigortası kesme kapasitesi (kA)', 'agb.kA', { ph: G.kA || 'oto', not: 'boşsa hesaplanır' }) +
      '</div><div class="ayd-sonuc" id="agbSonuc" style="margin-top:14px"></div></section>';
    h += agbVazHtml();
    h += agbHatHtml();
    h += '<section class="panel" style="margin-top:16px"><div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><h3 style="margin:0">Sayfa önizlemesi</h3><div class="row" style="gap:8px"><button class="btn pri" data-act="agbPdf" type="button">PDF indir</button><button class="btn ikincil" data-act="agbDxf" type="button">DXF indir</button></div></div>' +
      '<div id="agbOnizleme" style="margin-top:12px"></div></section>';
    main.innerHTML = h;
    agbSonucYaz(); agbTuvalCiz(); agbOnizle(true); agbBagla();
  }
  function agbSonucYaz() {
    var e = $('#agbSonuc'), G = S.R && S.R.agb; if (!e || !G) return;
    if (sntMi()) { sntSonucYaz(e); return; }
    if (!G.talep || !G.S) { e.innerHTML = 'Hesap için talep gücü ve kablo kesitini girin.'; return; }
    var c = function (ok) { return '<span class="chip ' + (ok ? 'ok' : 'bad') + '">' + (ok ? 'UYGUNDUR' : 'UYGUN DEĞİL') + '</span>'; };
    e.innerHTML = 'Gerilim düşümü: %e = ' + String(G.c).replace('.', ',') + ' · ' + sayi(G.talep / 1000, 3) + ' · ' + sayi(G.L) + ' / ' + sayi(G.S) + ' = <b>' + sayi(G.du, 3) + '</b> ' + (G.duOk ? '≤' : '>') + ' ' + sayi(G.duSinir, 1) + ' ' + c(G.duOk) + '<br>' +
      'Akım: I = ' + sayi(G.talep) + ' / (√3 · ' + G.U + ' · ' + sayi(G.cos, 2) + ') = <b>' + sayi(G.I, 2) + ' A</b> ' + (G.IOk ? '≤' : '>') + ' Iz = ' + (G.Iz || '-') + ' A (Vatan ' + (G.al ? 'YAVV' : 'YVV') + ', ' + (G.tip === 'HAVAİ' ? 'havada' : 'toprakta') + ') ' + c(G.IOk) +
      '<br>' + kdSatir(G.kd, G.ikKofre, 'kofre', G.kA, G.kAOk, 'Kofre sigortası') +
      (G.uyari.length ? '<br>' + G.uyari.map(function (u) { return '<span class="chip warn">' + esc(u) + '</span>'; }).join(' ') : '') +
      ((G.sartname || []).length ? '<ul class="note" style="margin:6px 0 0 16px">' + G.sartname.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ul>' : '');
  }
  function kdSatir(kd, ik, yer, kA, ok, cihaz) {   // kısa devre özeti (AG hattı ve şantiye)
    var c = function (o2) { return '<span class="chip ' + (o2 ? 'ok' : 'bad') + '">' + (o2 ? 'UYGUNDUR' : 'UYGUN DEĞİL') + '</span>'; };
    if (!kd || kd.bilinmiyor) return 'Kısa devre: trafo gücü ya da Ik3 girilmedi; ' + cihaz.toLocaleLowerCase('tr') + ' kesme kapasitesi <b>' + esc(kA || '') + '</b> (varsayılan) yazıldı.';
    return 'Kısa devre: I"k3 = c·Un / (√3·Zk) = ' + String(kd.c).replace('.', ',') + ' · ' + kd.Un + ' / (√3 · ' + sayi(kd.Zp, 2) + ' mΩ) = <b>' + sayi(ik, 2) + ' kA</b> (' + yer + '; bağlantı noktasında ' + sayi(kd.ikKaynak, 2) + ' kA) · ' + cihaz + ' kesme kapasitesi <b>' + esc(kA) + '</b> ' + c(ok);
  }
  var agbOnZ = 0;
  function agbOnizle(hemen) {
    clearTimeout(agbOnZ);
    var f = function () { var c = $('#agbOnizleme'); if (c && S.R) c.innerHTML = zoomHtml(window.TuelsanSema.svg(agbEleman()), true); };
    if (hemen) f(); else agbOnZ = setTimeout(f, 400);
  }
  // ---- vaziyet çizim tuvali (görsel piksel koordinatları, y aşağı) · AutoCAD benzeri: lastik çizgi, yakalama, ortho, uzunluk girişi, tutamaçlar
  function agbBoyut() { var A = S.P.agb || {}; return A.gorselW ? [A.gorselW, A.gorselH] : [1000, 700]; }
  function agbBirim() { var sv = $('#agbSvg'), v = AGB.view; if (!sv || !v) return 1; return v[2] / Math.max(1, sv.getBoundingClientRect().width); }   // 1 ekran pikseli = ? görsel birimi
  function agbSigdir() { var b = agbBoyut(); AGB.view = [0, 0, b[0], b[1]]; }
  function agbAktifNoktalar() {   // çizilmekte olan şeklin noktaları
    var Z = agbVaz();
    if (AGB.aktif === 'parsel') return Z.parsel || [];
    if (AGB.aktif === 'bina') return Z.bina[Z.bina.length - 1] || [];
    if (AGB.aktif === 'yol') return Z.yollar[Z.yollar.length - 1] || [];
    if (AGB.aktif === 'kablo') return [Z.direk].concat(Z.kablo).filter(Boolean);
    if (AGB.aktif === 'sokak') { var sk = Z.sokaklar[Z.sokaklar.length - 1]; return sk && sk.p1 && !sk.p2 ? [sk.p1] : []; }
    if (AGB.arac === 'olcek' && AGB.olcekP && AGB.olcekP.length === 1) return AGB.olcekP;
    return [];
  }
  function agbSekiller() {   // seçilebilir şekiller: { tur, i, pts, kapali }
    var Z = agbVaz(), l = [];
    if (Z.parsel && Z.parsel.length) l.push({ tur: 'parsel', i: 0, pts: Z.parsel, kapali: true });
    Z.bina.forEach(function (b, i) { l.push({ tur: 'bina', i: i, pts: b, kapali: true }); });
    Z.yollar.forEach(function (b, i) { l.push({ tur: 'yol', i: i, pts: b, kapali: false }); });
    Z.acik.forEach(function (a, i) { l.push({ tur: 'acik', i: i, pts: a.p, kapali: false }); });
    Z.sokaklar.forEach(function (q, i) { if (q.p1 && q.p2) l.push({ tur: 'sokak', i: i, pts: [q.p1, q.p2], kapali: false }); });
    var kp = [Z.direk].concat(Z.kablo, [Z.kofre]).filter(Boolean); if (kp.length > 1) l.push({ tur: 'kablo', i: 0, pts: kp, kapali: false });
    return l;
  }
  function agbKoseler() {   // tutamaçlar: { q, set(q) }
    var Z = agbVaz(), l = [];
    var dizi = function (a) { (a || []).forEach(function (q, j) { l.push({ q: q, set: function (n) { a[j] = n; } }); }); };
    dizi(Z.parsel); Z.bina.forEach(dizi); Z.yollar.forEach(dizi); Z.acik.forEach(function (a) { dizi(a.p); }); dizi(Z.kablo);
    Z.sokaklar.forEach(function (s3) { if (s3.p1) l.push({ q: s3.p1, set: function (n) { s3.p1 = n; } }); if (s3.p2) l.push({ q: s3.p2, set: function (n) { s3.p2 = n; } }); });
    ['direk', 'kofre', 'adaYazi', 'kabloYazi', 'direkYazi'].forEach(function (k) { if (Z[k]) l.push({ q: Z[k], set: function (n) { Z[k] = n; } }); });
    return l;
  }
  function agbYakala(ham, haric) {   // nesne yakalama (uç ve orta nokta), sonra ortho
    var u = agbBirim(), tol = 11 * u, en = null;
    if (AGB.osnap) {
      var bak = function (q, tur) { if (!q || q === haric) return; var d = Math.hypot(q[0] - ham[0], q[1] - ham[1]); if (d < tol && (!en || d < en.d - (tur === 'uç' ? 2 * u : 0))) en = { q: [q[0], q[1]], d: d, tur: tur }; };
      agbKoseler().forEach(function (k) { bak(k.q, 'uç'); });
      agbSekiller().forEach(function (sk) { var p = sk.pts; for (var i = 0; i < p.length - (sk.kapali ? 0 : 1); i++) { var a = p[i], b = p[(i + 1) % p.length]; if (a && b && a !== haric && b !== haric) bak([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 'orta'); } });
      agbAktifNoktalar().forEach(function (q) { bak(q, 'uç'); });
    }
    en = agbYakalaEk(ham, en, haric);
    if (en) return { q: en.q, tur: en.tur };
    var son = agbAktifNoktalar().slice(-1)[0] || agbCadRef(), q2 = ham.slice();
    if (AGB.polar && !AGB.ortho && !AGB.shift && son) { var pk = window.TuelsanAgbCad.polarKisitla(son, q2, AGB_POLAR, 4); if (pk.tip) return { q: [Math.round(pk.p[0] * 10) / 10, Math.round(pk.p[1] * 10) / 10], tur: 'polar' }; }
    if ((AGB.ortho || AGB.shift) && son) { if (Math.abs(ham[0] - son[0]) >= Math.abs(ham[1] - son[1])) q2[1] = son[1]; else q2[0] = son[0]; return { q: q2, tur: 'ortho' }; }
    return { q: q2, tur: null };
  }
  function agbOlcuYaz(a, b) {
    var Z = agbVaz(), d = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.round(Math.atan2(a[1] - b[1], b[0] - a[0]) * 180 / Math.PI);
    if (ang < 0) ang += 360;
    return (Z.olcek ? sayi(d * Z.olcek, 2) + ' m' : sayi(d) + ' px') + ' · ' + ang + '°';
  }
  function agbKomutYaz() {
    var k = $('#agbKomut'); if (!k) return;
    var ar = AGB_ARAC.filter(function (a) { return a[0] === AGB.arac; })[0], t;
    if (AGB.arac === 'olcek' && AGB.olcekP && AGB.olcekP.length === 2) t = 'Ölçek: bu iki nokta arası kaç metre? Yazıp Enter: ' + (AGB.yazim || '…');
    else if (agbCadMi(AGB.arac) && AGB.cad && AGB.cad.ip) t = AGB.cad.ip + (AGB.yazim ? '  [' + AGB.yazim + ' ↵]' : '');
    else if (AGB.yazim) t = 'Uzunluk' + (agbVaz().olcek ? ' (m)' : ' (px; önce Ölçek tanımlayın)') + ': ' + AGB.yazim + '  ↵';
    else t = (ar ? ar[1] + ': ' : '') + (ar ? ar[2] : '');
    k.textContent = t;
  }
  function agbTuvalCiz() {
    var el = $('#agbTuval'); if (!el) return;
    var Z = agbVaz(), A = S.P.agb, b = agbBoyut(), W = b[0], Hh = b[1];
    if (!AGB.view) agbSigdir();
    var v = AGB.view, u = v[2] / Math.max(1, el.getBoundingClientRect().width || 800);   // ekran pikseli başına birim
    var pl = function (l, cls, kapali, tur, i) {
      if (!l || !l.length) return '';
      var sec = agbSecMi(tur, i);
      return '<' + (kapali && l.length > 2 ? 'polygon' : 'polyline') + ' class="' + cls + (sec ? ' v-secili' : '') + '" points="' + l.map(function (q) { return q[0] + ',' + q[1]; }).join(' ') + '"/>';
    };
    var s2 = '<svg viewBox="' + v.join(' ') + '" preserveAspectRatio="xMidYMid meet" id="agbSvg" role="img" aria-label="Vaziyet planı çizimi">';
    if (A.gorsel) s2 += '<image href="' + A.gorsel + '" x="0" y="0" width="' + W + '" height="' + Hh + '" opacity="' + AGB.opak + '"/>';
    Z.yollar.forEach(function (l, i) { s2 += pl(l, 'v-yol', false, 'yol', i); });
    Z.acik.forEach(function (a, i) { s2 += pl(a.p, (a.k === 'bina' ? 'v-bina' : 'v-parsel') + ' v-acik', false, 'acik', i); });
    s2 += pl(Z.parsel, 'v-parsel', AGB.aktif !== 'parsel', 'parsel', 0);
    Z.bina.forEach(function (l, i) { s2 += pl(l, 'v-bina', !(AGB.aktif === 'bina' && i === Z.bina.length - 1), 'bina', i); });
    Z.sokaklar.forEach(function (q, i) { if (q.p1 && q.p2) { var ang = Math.atan2(q.p2[1] - q.p1[1], q.p2[0] - q.p1[0]) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180; var cx = (q.p1[0] + q.p2[0]) / 2, cy = (q.p1[1] + q.p2[1]) / 2; s2 += '<line class="v-sokakc' + (agbSecMi('sokak', i) ? ' v-secili' : '') + '" x1="' + q.p1[0] + '" y1="' + q.p1[1] + '" x2="' + q.p2[0] + '" y2="' + q.p2[1] + '"/><text class="v-sokak" x="' + cx + '" y="' + cy + '" font-size="' + u * 15 + '" text-anchor="middle" transform="rotate(' + ang + ' ' + cx + ' ' + cy + ')">' + esc(q.ad || '') + '</text>'; } });
    if (Z.direk || Z.kofre) s2 += pl([Z.direk].concat(Z.kablo, [Z.kofre]).filter(Boolean), 'v-kablo', false, 'kablo', 0);
    (Z.direkler || []).forEach(function (q) { s2 += '<circle class="v-direk" cx="' + q[0] + '" cy="' + q[1] + '" r="' + u * 4 + '"/>'; });
    if (Z.direk) s2 += '<circle class="v-direk" cx="' + Z.direk[0] + '" cy="' + Z.direk[1] + '" r="' + u * 7 + '"/><text class="v-etiket" x="' + Z.direk[0] + '" y="' + (Z.direk[1] - u * 11) + '" font-size="' + u * 12 + '" text-anchor="middle">' + esc((S.P.agb.baglantiNoktasi || 'DİREK')) + '</text>';
    if (Z.kofre) {
      var G = S.R.agb || {}, kx = Z.kofre[0], ky = Z.kofre[1], son2 = [Z.direk].concat(Z.kablo).filter(Boolean).pop(), sola = son2 && son2[0] > kx, k1 = u * 10;
      s2 += '<polygon class="v-kofre" points="' + [[kx - k1, ky - k1 / 3], [kx, ky], [kx - k1, ky + k1 / 3]].join(' ') + '"/><polygon class="v-kofre" points="' + [[kx + k1, ky - k1 / 3], [kx, ky], [kx + k1, ky + k1 / 3]].join(' ') + '"/>';
      s2 += '<g class="v-toprak"><line x1="' + kx + '" y1="' + (ky + k1 / 3) + '" x2="' + kx + '" y2="' + (ky + k1 * 1.1) + '"/>' + [[0.45, 1.1], [0.3, 1.32], [0.14, 1.54]].map(function (q) { return '<line x1="' + (kx - k1 * q[0]) + '" y1="' + (ky + k1 * q[1]) + '" x2="' + (kx + k1 * q[0]) + '" y2="' + (ky + k1 * q[1]) + '"/>'; }).join('') + '</g>';
      var yz = [G.sigorta ? '3x' + G.sigorta + ' A' : '', G.ykr ? '4x' + G.ykr + ' A YKR' : '', G.ykr ? (G.ykrMa || 300) + ' mA' : ''].filter(Boolean);
      if (sntMi()) yz = ['SAYAÇ PANO']; else if (!yz.length) yz = ['KOFRE'];
      yz.forEach(function (q, j) { s2 += '<text class="v-kofret" x="' + (sola ? kx - u * 13 : kx + u * 13) + '" y="' + (ky - u * 2 + j * u * 11) + '" font-size="' + u * 10 + '" text-anchor="' + (sola ? 'end' : 'start') + '">' + esc(q) + '</text>'; });
    }
    [[Z.kabloYazi, 'kablo yazısı'], [Z.direkYazi, 'TR yazısı']].forEach(function (q) { if (q[0]) s2 += '<g class="v-yer"><circle cx="' + q[0][0] + '" cy="' + q[0][1] + '" r="' + u * 4 + '"/><text x="' + (q[0][0] + u * 6) + '" y="' + (q[0][1] + u * 4) + '" font-size="' + u * 10 + '">' + q[1] + '</text></g>'; });
    if (Z.adaYazi) s2 += '<text class="v-ada" x="' + Z.adaYazi[0] + '" y="' + Z.adaYazi[1] + '" font-size="' + u * 13 + '">' + esc((S.P.ada || '-') + ' ADA ' + (S.P.parsel || '-') + ' PARSEL') + '</text>';
    if (AGB.olcekP) AGB.olcekP.forEach(function (q) { s2 += '<circle class="v-olcekn" cx="' + q[0] + '" cy="' + q[1] + '" r="' + u * 4 + '"/>'; });
    if (AGB.olcekP && AGB.olcekP.length === 2) s2 += '<line class="v-olcekc" x1="' + AGB.olcekP[0][0] + '" y1="' + AGB.olcekP[0][1] + '" x2="' + AGB.olcekP[1][0] + '" y2="' + AGB.olcekP[1][1] + '"/>';
    // köşe noktaları: çizilen şekilde ve Seç aracında tutamaç olarak
    var g = u * 3.2;
    if (AGB.arac === 'sec') agbKoseler().forEach(function (k) { s2 += '<rect class="v-tutamac" x="' + (k.q[0] - g) + '" y="' + (k.q[1] - g) + '" width="' + 2 * g + '" height="' + 2 * g + '"/>'; });
    else agbAktifNoktalar().forEach(function (q) { s2 += '<rect class="v-kose" x="' + (q[0] - g * 0.8) + '" y="' + (q[1] - g * 0.8) + '" width="' + 1.6 * g + '" height="' + 1.6 * g + '"/>'; });
    // geçici katman: artı imleç, lastik çizgi, yakalama işareti, ölçü
    s2 += '<g id="agbGeci" pointer-events="none"><line id="gArtiY" class="v-arti"/><line id="gArtiD" class="v-arti"/><line id="gLastik" class="v-lastik"/><line id="gKapat" class="v-lastik2"/><polygon id="gSecim" class="v-secim" points=""/><polyline id="gVurgu" class="v-vurgu" points=""/><g id="gOnizle"></g><rect id="gYakala" class="v-yakala" width="0" height="0"/><text id="gOlcu" class="v-olcu" font-size="' + u * 12 + '"></text></g>';
    s2 += '</svg>';
    el.innerHTML = s2;
    agbKomutYaz(); agbGeciGuncelle();
  }
  function agbGeciGuncelle() {   // fare hareketinde yalnız geçici katman güncellenir
    var sv = $('#agbSvg'); if (!sv) return;
    var f = AGB.fare, v = AGB.view, u = agbBirim(), q = f ? f.q : null;
    var set = function (id, at) { var e = sv.querySelector('#' + id); if (!e) return; Object.keys(at).forEach(function (k) { e.setAttribute(k, at[k]); }); };
    var gizle = function (id) { set(id, { x1: 0, y1: 0, x2: 0, y2: 0 }); };
    var gs = sv.querySelector('#gSecim'), hm = AGB.ham, gv = sv.querySelector('#gVurgu');
    if (gv) {
      var vp = null, vc = 'v-vurgu';
      if (hm && f && !AGB.kement && !AGB.tutma && !AGB.kutu) {
        if (AGB.arac === 'kirp') { var kh = agbKirpHesap(hm, 8); if (kh && !kh.yasak) { vp = kh.silinen; vc += ' kirp'; } }
        else if (AGB.arac === 'sec') { var eh = agbEnYakin(hm); if (eh && eh.tur !== 'direk' && eh.tur !== 'kofre') agbSekiller().forEach(function (sk) { if (sk.tur === eh.tur && sk.i === eh.i) vp = sk.kapali ? sk.pts.concat([sk.pts[0]]) : sk.pts; }); }
      }
      gv.setAttribute('points', vp ? vp.filter(Boolean).map(function (x) { return x[0] + ',' + x[1]; }).join(' ') : ''); gv.setAttribute('class', vc);
    }
    if (gs) {
      var pp = null, pen = true;
      if (AGB.kement && AGB.kement.pts.length > 1) { pp = AGB.kement.pts; pen = AGB.kement.pencere; }
      else if (AGB.kutu && hm && AGB.arac === 'sec') { var k1 = AGB.kutu.p1; pp = [k1, [hm[0], k1[1]], hm, [k1[0], hm[1]]]; pen = hm[0] >= k1[0]; }
      gs.setAttribute('points', pp ? pp.map(function (x) { return x[0] + ',' + x[1]; }).join(' ') : ''); gs.setAttribute('class', 'v-secim' + (pen ? '' : ' degen'));
    }
    if (!q) { ['gArtiY', 'gArtiD', 'gLastik', 'gKapat'].forEach(gizle); set('gYakala', { width: 0, height: 0 }); set('gOlcu', {}); var o0 = sv.querySelector('#gOlcu'); if (o0) o0.textContent = ''; return; }
    set('gArtiY', { x1: v[0] - v[2], y1: q[1], x2: v[0] + 2 * v[2], y2: q[1] }); set('gArtiD', { x1: q[0], y1: v[1] - v[3], x2: q[0], y2: v[1] + 2 * v[3] });
    var son = AGB.tutma ? AGB.tutma.komsu : (agbAktifNoktalar().slice(-1)[0] || agbCadRef()), ilk = agbAktifNoktalar()[0], olc = sv.querySelector('#gOlcu');
    if (son && AGB.arac !== 'sec' || AGB.tutma && son) { set('gLastik', { x1: son[0], y1: son[1], x2: q[0], y2: q[1] }); olc.textContent = agbOlcuYaz(son, q); set('gOlcu', { x: q[0] + u * 14, y: q[1] - u * 10 }); }
    else { gizle('gLastik'); olc.textContent = ''; }
    if ((AGB.aktif === 'parsel' || AGB.aktif === 'bina') && ilk && agbAktifNoktalar().length > 1) set('gKapat', { x1: q[0], y1: q[1], x2: ilk[0], y2: ilk[1] }); else gizle('gKapat');
    var g = u * 6; if (f.tur === 'uç' || f.tur === 'orta' || f.tur === 'kesişim' || f.tur === 'dik') set('gYakala', { x: q[0] - g, y: q[1] - g, width: 2 * g, height: 2 * g, 'class': 'v-yakala ' + (f.tur === 'orta' || f.tur === 'dik' ? 'orta' : '') }); else set('gYakala', { width: 0, height: 0 });
    agbCadOnizle();
    var kd = $('#agbKoord'); if (kd) kd.textContent = (f.tur === 'uç' ? 'Uç nokta · ' : f.tur === 'orta' ? 'Orta nokta · ' : f.tur === 'kesişim' ? 'Kesişim · ' : f.tur === 'dik' ? 'Dik · ' : f.tur === 'polar' ? 'Polar · ' : f.tur === 'ortho' ? 'Ortho · ' : '') + 'x ' + Math.round(q[0]) + '  y ' + Math.round(q[1]);
  }
  function agbNokta(ev) {
    var sv = $('#agbSvg'); if (!sv) return null;
    var pt = sv.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    var m = sv.getScreenCTM(); if (!m) return null;
    var q = pt.matrixTransform(m.inverse()); return [Math.round(q.x * 10) / 10, Math.round(q.y * 10) / 10];
  }
  function agbKaydetGeri() { AGB.geri.push(JSON.stringify(agbVaz())); if (AGB.geri.length > 80) AGB.geri.shift(); }
  function agbDegisti() { hesapla(); agbTuvalCiz(); agbOnizle(); menuIlerleme(); kaydetPlanla(); try { agbHatOzetle(); } catch (e) { } }
  function agbEnYakin(q) {   // imlece en yakın çizgi ya da direk / kofre işareti
    var u = agbBirim(), en = null, Z = agbVaz();
    agbSekiller().forEach(function (sk) { var p = sk.pts; for (var i = 0; i < p.length - (sk.kapali ? 0 : 1); i++) { var a = p[i], b = p[(i + 1) % p.length]; if (!a || !b) continue; var dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2)), d = Math.hypot(a[0] + t * dx - q[0], a[1] + t * dy - q[1]); if (d < 9 * u && (!en || d < en.d)) en = { d: d, tur: sk.tur, i: sk.i }; } });
    [['direk', Z.direk], ['kofre', Z.kofre]].forEach(function (x) { if (!x[1]) return; var d = Math.hypot(x[1][0] - q[0], x[1][1] - q[1]); if (d < 11 * u && (!en || d < en.d)) en = { d: d, tur: x[0], i: 0 }; });
    return en;
  }
  function agbKirpHesap(q, tol) {   // AutoCAD TRIM (hızlı kip): tüm nesneler kesme kenarıdır; imlecin değdiği parça iki kesişim arasında silinir, kesişim yoksa nesne silinir
    var u = agbBirim(), en = null, sek = agbSekiller();
    sek.forEach(function (sk) { var p = sk.pts; for (var i = 0; i < p.length - (sk.kapali ? 0 : 1); i++) { var a = p[i], b = p[(i + 1) % p.length]; if (!a || !b) continue; var dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2)), d = Math.hypot(a[0] + t * dx - q[0], a[1] + t * dy - q[1]); if (d < (tol || 6) * u && (!en || d < en.d)) en = { d: d, sk: sk, s: i + t }; } });
    if (!en) return null;
    if (en.sk.tur === 'kablo') return { sk: en.sk, yasak: true };
    var kap = en.sk.kapali && en.sk.pts.length > 2, P = en.sk.pts.map(function (x) { return [x[0], x[1]]; }), n = P.length, N = kap ? n : n - 1, kes = [];
    var uc = function (i) { return P[(i + 1) % n]; };
    for (var i = 0; i < N; i++) {
      var a = P[i], b = uc(i), rx = b[0] - a[0], ry = b[1] - a[1];
      sek.forEach(function (o) {
        if (o === en.sk) return; var p = o.pts;
        for (var j = 0; j < p.length - (o.kapali ? 0 : 1); j++) {
          var c = p[j], d2 = p[(j + 1) % p.length]; if (!c || !d2) continue;
          var sx = d2[0] - c[0], sy = d2[1] - c[1], den = rx * sy - ry * sx; if (Math.abs(den) < 1e-9) continue;
          var t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, w = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
          if (t >= -1e-6 && t <= 1 + 1e-6 && w >= -1e-6 && w <= 1 + 1e-6) kes.push(i + Math.max(0, Math.min(1, t)));
        }
      });
    }
    var eps = 1e-4, yu = function (v) { return Math.round(v * 10) / 10; };
    var nok = function (k) { var i = Math.min(N - 1, Math.floor(k)), t = k - i, a = P[i], b = uc(i); return [yu(a[0] + (b[0] - a[0]) * t), yu(a[1] + (b[1] - a[1]) * t)]; };
    var yol = function (k1, k2) {   // k1'den k2'ye (k2 > k1) parametre aralığındaki noktalar
      var l = [nok(k1 >= N ? k1 - N : k1)]; for (var m = Math.floor(k1 + eps) + 1; m < k2 - eps; m++) l.push(P[m % n].slice()); var s2 = k2 > N + eps ? k2 - N : k2; l.push(kap && Math.abs(s2 - N) < eps ? P[0].slice() : nok(Math.min(s2, N))); return l;
    };
    var uzun = function (l) { var t = 0; for (var i = 1; i < l.length; i++) t += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return t > 0.2; };
    var kalan = [], silinen;
    if (kap) {
      var fark = kes.filter(function (k, i2) { return !kes.some(function (z, j2) { return j2 < i2 && (Math.abs(z - k) < eps || Math.abs(Math.abs(z - k) - N) < eps); }); });
      if (fark.length < 2) silinen = P.concat([P[0]]);
      else {
        var once = null, sonra = null;   // imleçten geriye ve ileriye doğru en yakın kesişimler (çevrimsel)
        fark.forEach(function (k) { var g = ((en.s - k) % N + N) % N, il = ((k - en.s) % N + N) % N; if (once == null || g < once.d) once = { d: g, k: k }; if (sonra == null || il < sonra.d) sonra = { d: il, k: k }; });
        var bas = once.k, bit = bas + once.d + sonra.d;
        silinen = yol(bas, bit); var kl = yol(bit >= N ? bit - N : bit, (bit >= N ? bit - N : bit) + (N - (once.d + sonra.d))); if (uzun(kl)) kalan.push(kl);
      }
    } else {
      var alt = null, ust = null;
      kes.forEach(function (k) { if (k < en.s - eps && (alt == null || k > alt)) alt = k; if (k > en.s + eps && (ust == null || k < ust)) ust = k; });
      if (alt != null && alt > eps) { var l1 = yol(0, alt); if (uzun(l1)) kalan.push(l1); }
      if (ust != null && ust < N - eps) { var l2 = yol(ust, N); if (uzun(l2)) kalan.push(l2); }
      silinen = yol(alt == null ? 0 : alt, ust == null ? N : ust);
    }
    return { sk: en.sk, kalan: kalan, silinen: silinen };
  }
  function agbKirp(q, tol) {
    var h = agbKirpHesap(q, tol); if (!h) return 0; if (h.yasak) return -1;
    var Z = agbVaz(), sk = h.sk, par = h.kalan;
    agbKaydetGeri(); AGB.aktif = null; AGB.secim = [];
    if (sk.tur === 'yol') Array.prototype.splice.apply(Z.yollar, [sk.i, 1].concat(par));
    else if (sk.tur === 'sokak') { var ad = Z.sokaklar[sk.i].ad; Array.prototype.splice.apply(Z.sokaklar, [sk.i, 1].concat(par.map(function (l) { return { p1: l[0], p2: l[l.length - 1], ad: ad }; }))); }
    else if (sk.tur === 'acik') { var kk = Z.acik[sk.i].k; Array.prototype.splice.apply(Z.acik, [sk.i, 1].concat(par.map(function (l) { return { k: kk, p: l }; }))); }
    else if (sk.tur === 'parsel') { Z.parsel = []; par.forEach(function (l) { Z.acik.push({ k: 'parsel', p: l }); }); }
    else if (sk.tur === 'bina') { Z.bina.splice(sk.i, 1); par.forEach(function (l) { Z.acik.push({ k: 'bina', p: l }); }); }
    agbDegisti(); return 1;
  }
  function agbKirpYol(a, b, sg) {   // imlecin a'dan b'ye geçtiği yol boyunca değen her parça kırpılır
    var u = agbBirim(), L = Math.hypot(b[0] - a[0], b[1] - a[1]), ad = Math.max(1, Math.min(60, Math.ceil(L / (3 * u))));
    for (var i = 1; i <= ad; i++) { var r = agbKirp([a[0] + (b[0] - a[0]) * i / ad, a[1] + (b[1] - a[1]) * i / ad], 4); if (r === 1) sg.n++; else if (r === -1) sg.kapali = true; }
  }
  function agbAracSec(a) { var b = main.querySelector('[data-act=agbArac][data-a=' + a + ']'); if (b) b.click(); }
  function agbTikla(q) {
    if (agbCadTikla(q)) return;
    var Z = agbVaz();
    if (AGB.arac === 'kirp') { var kr0 = agbKirp(q, 8); if (kr0 === -1) toast('Kablo kırpılmaz; kırılım noktalarını Seç aracıyla taşıyın'); return; }
    if (AGB.arac === 'sec') {   // en yakın çizgiyi seç
      if (AGB.kutu) { var k0 = AGB.kutu.p1; AGB.kutu = null; agbBolgeSec([k0, [q[0], k0[1]], q, [k0[0], q[1]]], q[0] >= k0[0], AGB.shift); return; }
      var en = agbEnYakin(q); if (en && (en.tur === 'direk' || en.tur === 'kofre')) en = null;
      if (en) { if (AGB.shift) AGB.secim = AGB.secim.filter(function (x) { return !(x.tur === en.tur && x.i === en.i); }); else if (!agbSecMi(en.tur, en.i)) AGB.secim.push({ tur: en.tur, i: en.i }); }
      else AGB.kutu = { p1: q };
      agbTuvalCiz(); return;
    }
    if (AGB.arac === 'olcek') { AGB.olcekP = AGB.olcekP && AGB.olcekP.length === 1 ? AGB.olcekP.concat([q]) : [q]; AGB.yazim = ''; agbTuvalCiz(); return; }
    // çokgende ilk noktaya tıklamak şekli kapatır
    var ilk = agbAktifNoktalar()[0];
    if ((AGB.aktif === 'parsel' || AGB.aktif === 'bina') && ilk && agbAktifNoktalar().length > 2 && Math.hypot(q[0] - ilk[0], q[1] - ilk[1]) < 1e-6) { agbBitir(); return; }
    agbKaydetGeri();
    switch (AGB.arac) {
      case 'parsel': if (AGB.aktif !== 'parsel') { Z.parsel = []; AGB.aktif = 'parsel'; } Z.parsel.push(q); break;
      case 'bina': if (AGB.aktif !== 'bina') { Z.bina.push([]); AGB.aktif = 'bina'; } Z.bina[Z.bina.length - 1].push(q); break;
      case 'yol': if (AGB.aktif !== 'yol') { Z.yollar.push([]); AGB.aktif = 'yol'; } Z.yollar[Z.yollar.length - 1].push(q); break;
      case 'sokak':
        var son = Z.sokaklar[Z.sokaklar.length - 1];
        if (AGB.aktif === 'sokak' && son && !son.p2) { son.p2 = q; son.ad = ($('#agbSokakAd') || {}).value || son.ad || 'Sokak'; AGB.aktif = null; }
        else { Z.sokaklar.push({ p1: q, ad: ($('#agbSokakAd') || {}).value || '' }); AGB.aktif = 'sokak'; }
        break;
      case 'direk': Z.direk = q; AGB.aktif = null; break;
      case 'kofre': Z.kofre = q; AGB.aktif = null; break;
      case 'kablo': Z.kablo.push(q); AGB.aktif = 'kablo'; break;
      case 'ada': Z.adaYazi = q; AGB.aktif = null; break;
      case 'kabloYazi': Z.kabloYazi = q; AGB.aktif = null; break;
      case 'direkYazi': Z.direkYazi = q; AGB.aktif = null; break;
    }
    agbDegisti();
  }
  function agbBitir() {
    if (agbCadBitir()) return;
    var Z = agbVaz();
    if (AGB.aktif === 'parsel' && Z.parsel && Z.parsel.length < 3) Z.parsel = [];
    if (AGB.aktif === 'bina' && Z.bina.length && Z.bina[Z.bina.length - 1].length < 3) Z.bina.pop();
    if (AGB.aktif === 'yol' && Z.yollar.length && Z.yollar[Z.yollar.length - 1].length < 2) Z.yollar.pop();
    if (AGB.aktif === 'sokak') { var s3 = Z.sokaklar[Z.sokaklar.length - 1]; if (s3 && !s3.p2) Z.sokaklar.pop(); }
    AGB.aktif = null; AGB.yazim = ''; agbDegisti();
  }
  function agbSonNoktaSil() {
    var p = agbAktifNoktalar(); if (!p.length || AGB.aktif === 'kablo' && !agbVaz().kablo.length) return;
    agbKaydetGeri();
    var Z = agbVaz();
    if (AGB.aktif === 'parsel') Z.parsel.pop(); else if (AGB.aktif === 'bina') Z.bina[Z.bina.length - 1].pop(); else if (AGB.aktif === 'yol') Z.yollar[Z.yollar.length - 1].pop(); else if (AGB.aktif === 'kablo') Z.kablo.pop();
    agbDegisti();
  }
  function agbUzunlukGir() {   // yazılan sayı: son noktadan imleç yönünde o uzunlukta nokta (ölçek varsa metre)
    var d = parseFloat(String(AGB.yazim).replace(',', '.')); AGB.yazim = '';
    if (!(d > 0)) { agbKomutYaz(); return; }
    var Z = agbVaz();
    if (agbCadYazim(d)) return;
    if (AGB.arac === 'olcek' && AGB.olcekP && AGB.olcekP.length === 2) {
      var px = Math.hypot(AGB.olcekP[1][0] - AGB.olcekP[0][0], AGB.olcekP[1][1] - AGB.olcekP[0][1]);
      if (px > 0) { agbKaydetGeri(); Z.olcek = d / px; toast('Ölçek tanımlandı: 1 px = ' + sayi(Z.olcek, 3) + ' m'); }
      AGB.olcekP = null; agbDegisti(); return;
    }
    var son = agbAktifNoktalar().slice(-1)[0], f = AGB.fare && AGB.fare.q;
    if (!son || !f) { agbKomutYaz(); return; }
    var dx = f[0] - son[0], dy = f[1] - son[1], L = Math.hypot(dx, dy); if (!L) return;
    var bir = Z.olcek ? d / Z.olcek : d;
    agbTikla([Math.round((son[0] + dx / L * bir) * 10) / 10, Math.round((son[1] + dy / L * bir) * 10) / 10]);
  }
  function agbSecMi(tur, i) { return AGB.secim.some(function (x) { return x.tur === tur && x.i === i; }); }
  function agbSeciliSil() {
    if (!AGB.secim.length) return; var Z = agbVaz(); agbKaydetGeri();
    AGB.secim.slice().sort(function (a, b) { return b.i - a.i; }).forEach(function (s3) {
      if (s3.tur === 'parsel') Z.parsel = []; else if (s3.tur === 'bina') Z.bina.splice(s3.i, 1); else if (s3.tur === 'yol') Z.yollar.splice(s3.i, 1); else if (s3.tur === 'sokak') Z.sokaklar.splice(s3.i, 1); else if (s3.tur === 'acik') Z.acik.splice(s3.i, 1); else if (s3.tur === 'kablo') Z.kablo = [];
    });
    var n = AGB.secim.length; AGB.secim = []; agbDegisti(); if (n > 1) toast(n + ' nesne silindi (Ctrl+Z geri alır)');
  }
  function agbBolgeSec(pol, pencere, cikar) {   // AutoCAD seçimi: pencere = tamamı içinde kalanlar, değilse değen her şey
    var ic = function (q) { var c = false; for (var i = 0, j = pol.length - 1; i < pol.length; j = i++) { var a = pol[i], b = pol[j]; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    var kes = function (a, b, c, d) { var o = function (p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); }; return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
    var n0 = AGB.secim.length;
    agbSekiller().forEach(function (sk) {
      var p = sk.pts.filter(Boolean); if (p.length < 2 || agbSecMi(sk.tur, sk.i) !== !!cikar) return;
      var hep = p.every(ic), al = hep;
      if (!pencere && !hep) {
        al = p.some(ic);
        for (var i = 0; !al && i < p.length - (sk.kapali ? 0 : 1); i++) for (var j = 0; !al && j < pol.length; j++) al = kes(p[i], p[(i + 1) % p.length], pol[j], pol[(j + 1) % pol.length]);
      }
      if (al && cikar) AGB.secim = AGB.secim.filter(function (x) { return !(x.tur === sk.tur && x.i === sk.i); }); else if (al) AGB.secim.push({ tur: sk.tur, i: sk.i });
    });
    agbTuvalCiz(); var ek = AGB.secim.length - n0; toast(ek > 0 ? ek + ' nesne seçildi · toplam ' + AGB.secim.length + ' · Delete: sil' : ek < 0 ? -ek + ' nesne seçimden çıkarıldı' : 'Seçim alanında nesne yok');
  }
  function agbYakinlastir(k, merkez) {
    var v = AGB.view; if (!v) return; var b = agbBoyut();
    var w = Math.max(b[0] / 60, Math.min(b[0] * 6, v[2] * k)), h = w * v[3] / v[2];
    var cx = merkez ? merkez[0] : v[0] + v[2] / 2, cy = merkez ? merkez[1] : v[1] + v[3] / 2, fx = (cx - v[0]) / v[2], fy = (cy - v[1]) / v[3];
    AGB.view = [cx - fx * w, cy - fy * h, w, h];
  }
  // fare / dokunma olayları (tuval her çizimde yenilendiği için ana kapsayıcıya bağlı)
  var agbBas = null;
  main.addEventListener('pointerdown', function (e) {
    var sv = e.target.closest && e.target.closest('#agbSvg'); if (!sv || S.sekme !== 'agb') return;
    var ham = agbNokta(e); if (!ham) return;
    if (e.button === 2 || (e.button === 0 && AGB.arac === 'kirp')) { AGB.silgi = { x: e.clientX, y: e.clientY, oynadi: false, n: 0, tus: e.button, son: ham }; if (e.button === 0) agbBas = { x: e.clientX, y: e.clientY, t: Date.now() }; try { sv.setPointerCapture(e.pointerId); } catch (er) { } return; }
    if (e.button === 0 && AGB.arac === 'sec' && e.pointerType === 'mouse' && !agbTutamac(ham)) { AGB.kement = { x: e.clientX, y: e.clientY, pts: [ham], aktif: false, pencere: true }; agbBas = { x: e.clientX, y: e.clientY, t: Date.now() }; e.preventDefault(); try { sv.setPointerCapture(e.pointerId); } catch (er) { } return; }
    if (e.button === 1 || (e.button === 0 && AGB.arac === 'sec' && !agbTutamac(ham))) { AGB.kaydir = { x: e.clientX, y: e.clientY, v: AGB.view.slice(), u: agbBirim(), oynadi: e.button === 1 }; e.preventDefault(); sv.setPointerCapture && sv.setPointerCapture(e.pointerId); if (e.button === 0) agbBas = { x: e.clientX, y: e.clientY, t: Date.now() }; return; }
    if (e.button === 0 && AGB.arac === 'sec') { var t = agbTutamac(ham); AGB.tutma = { set: t.set, eski: t.q, komsu: t.q }; sv.setPointerCapture && sv.setPointerCapture(e.pointerId); e.preventDefault(); return; }
    if (e.button === 0) { agbBas = { x: e.clientX, y: e.clientY, t: Date.now() }; try { sv.setPointerCapture(e.pointerId); } catch (er) { } }
  });
  main.addEventListener('pointercancel', function () { agbBas = null; AGB.kaydir = null; AGB.tutma = null; AGB.kement = null; });
  function agbTutamac(q) { var u = agbBirim(), en = null; agbKoseler().forEach(function (k) { var d = Math.hypot(k.q[0] - q[0], k.q[1] - q[1]); if (d < 8 * u && (!en || d < en.d)) en = { d: d, q: k.q, set: k.set }; }); return en; }
  main.addEventListener('pointermove', function (e) {
    if (S.sekme !== 'agb') return;
    var sv = $('#agbSvg'); if (!sv) return;
    AGB.shift = e.shiftKey;
    if (AGB.silgi) {   // sağ tık basılı sürükleme: imlecin değdiği nesne silinir
      var sg = AGB.silgi;
      if (!(e.buttons & (sg.tus === 0 ? 1 : 2))) { AGB.silgi = null; }
      else {
        if (!sg.oynadi && Math.hypot(e.clientX - sg.x, e.clientY - sg.y) > 8) sg.oynadi = true;
        if (sg.oynadi) { var hs = agbNokta(e); if (hs) { agbKirpYol(sg.son, hs, sg); sg.son = hs; AGB.ham = hs; AGB.fare = { q: hs, tur: null }; agbGeciGuncelle(); } sv.style.cursor = 'crosshair'; return; }
      }
    }
    if (AGB.kement) {
      var km = AGB.kement;
      if (!(e.buttons & 1)) AGB.kement = null;
      else {
        if (!km.aktif && Math.hypot(e.clientX - km.x, e.clientY - km.y) > 10) { km.aktif = true; km.pencere = e.clientX >= km.x; AGB.kutu = null; }
        if (km.aktif) { var hk = agbNokta(e); if (hk) { km.pts.push(hk); AGB.ham = hk; AGB.fare = { q: hk, tur: null }; agbGeciGuncelle(); } return; }
      }
    }
    if (AGB.kaydir) {
      var k = AGB.kaydir, dx = (e.clientX - k.x) * k.u, dy = (e.clientY - k.y) * k.u;
      if (Math.hypot(e.clientX - k.x, e.clientY - k.y) > 8) k.oynadi = true;
      if (k.oynadi) { AGB.view = [k.v[0] - dx, k.v[1] - dy, k.v[2], k.v[3]]; sv.setAttribute('viewBox', AGB.view.join(' ')); }
      return;
    }
    if (!(e.target.closest && e.target.closest('#agbSvg')) && !AGB.tutma) { if (AGB.fare) { AGB.fare = null; agbGeciGuncelle(); } return; }
    var ham = agbNokta(e); if (!ham) return;
    AGB.ham = ham;
    AGB.fare = (AGB.arac === 'sec' || AGB.arac === 'kirp') && !AGB.tutma ? { q: ham, tur: null } : agbYakala(ham, AGB.tutma ? AGB.tutma.eski : null);
    agbGeciGuncelle();
  });
  main.addEventListener('pointerup', function (e) {
    if (S.sekme !== 'agb') return;
    AGB.shift = e.shiftKey;
    if (AGB.silgi && e.button === AGB.silgi.tus) { var sg2 = AGB.silgi; AGB.silgi = null; if (sg2.oynadi) { agbBas = null; if (sg2.tus === 2) AGB.silgiSon = Date.now(); var s9 = $('#agbSvg'); if (s9) s9.style.cursor = ''; if (sg2.n) toast(sg2.n + ' parça kırpıldı (Ctrl+Z geri alır)'); else if (sg2.kapali) toast('Kablo kırpılmaz; kırılım noktalarını Seç aracıyla taşıyın'); return; } }
    if (AGB.kement) { var km2 = AGB.kement; AGB.kement = null; if (km2.aktif) { agbBas = null; if (km2.pts.length > 2) agbBolgeSec(km2.pts, km2.pencere, e.shiftKey); else agbTuvalCiz(); return; } }
    if (AGB.kaydir) { var oy = AGB.kaydir.oynadi; AGB.kaydir = null; if (oy) { agbBas = null; return; } }
    if (AGB.tutma) { var t = AGB.tutma; AGB.tutma = null; var yeni = AGB.fare ? AGB.fare.q : null; if (yeni && Math.hypot(yeni[0] - t.eski[0], yeni[1] - t.eski[1]) > 0.05) { agbKaydetGeri(); t.set(yeni); agbDegisti(); } else agbTuvalCiz(); return; }
    if (!agbBas || e.button !== 0) return;
    var b0 = agbBas; agbBas = null;
    // tıklarken elin biraz kayması tıklamayı iptal etmez: kısa basışta 30 px, uzun basışta 12 px'e kadar tıklama sayılır
    var kay = Math.hypot(e.clientX - b0.x, e.clientY - b0.y);
    if (kay > (Date.now() - b0.t < 350 ? 30 : 12)) return;
    var sv2 = $('#agbSvg'); if (!sv2) return;
    var kut = sv2.getBoundingClientRect(); if (e.clientX < kut.left || e.clientX > kut.right || e.clientY < kut.top || e.clientY > kut.bottom) return;
    var ham = agbNokta(e); if (!ham) return; AGB.ham = ham;
    if (AGB.arac === 'sec' || AGB.arac === 'kirp') { agbTikla(ham); return; }
    var y = agbYakala(ham); agbTikla(y.q);
  });
  main.addEventListener('contextmenu', function (e) { if (S.sekme === 'agb' && e.target.closest && e.target.closest('#agbSvg')) { e.preventDefault(); if (AGB.silgiSon && Date.now() - AGB.silgiSon < 500) return; if (AGB.arac === 'kirp') { agbAracSec('sec'); return; } if (AGB.yazim) agbUzunlukGir(); else if (AGB.arac === 'sec' && !AGB.kutu && KY.agbSon) agbAracSec(KY.agbSon); else agbBitir(); } });
  main.addEventListener('wheel', function (e) {
    if (S.sekme !== 'agb' || !(e.target.closest && e.target.closest('#agbSvg'))) return;
    e.preventDefault(); var q = agbNokta(e); agbYakinlastir(e.deltaY > 0 ? 1.18 : 1 / 1.18, q); agbTuvalCiz();
  }, { passive: false });
  main.addEventListener('dblclick', function (e) { if (S.sekme === 'agb' && e.target.closest && e.target.closest('#agbSvg')) e.preventDefault(); });
  document.addEventListener('keydown', function (e) {
    if (S.sekme !== 'agb' || /INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return;
    var k = e.key; if (kyAgbTus(e)) return;
    if (k === 'F8') { e.preventDefault(); AGB.ortho = !AGB.ortho; var b1 = main.querySelector('[data-act=agbOrtho]'); if (b1) b1.setAttribute('aria-pressed', AGB.ortho); toast('Ortho ' + (AGB.ortho ? 'açık' : 'kapalı')); return; }
    if (k === 'F3') { e.preventDefault(); AGB.osnap = !AGB.osnap; var b2 = main.querySelector('[data-act=agbOsnap]'); if (b2) b2.setAttribute('aria-pressed', AGB.osnap); toast('Yakalama ' + (AGB.osnap ? 'açık' : 'kapalı')); return; }
    if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z')) { e.preventDefault(); agbGeriAl(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[0-9]$/.test(k) || ((k === ',' || k === '.') && AGB.yazim.indexOf(',') < 0)) { AGB.yazim += k === '.' ? ',' : k; agbKomutYaz(); e.preventDefault(); return; }
    if (k === 'Backspace' && AGB.yazim) { AGB.yazim = AGB.yazim.slice(0, -1); agbKomutYaz(); e.preventDefault(); return; }
    if (k === 'Enter' || k === ' ') { e.preventDefault(); if (AGB.arac === 'kirp') { agbAracSec('sec'); return; } if (AGB.yazim) agbUzunlukGir(); else agbBitir(); return; }
    if (k === 'Escape') { e.preventDefault(); AGB.yazim = ''; AGB.olcekP = null; if (AGB.secim.length || AGB.kutu) { AGB.secim = []; AGB.kutu = null; agbTuvalCiz(); } else if (AGB.arac !== 'sec') { if (AGB.aktif) agbBitir(); agbAracSec('sec'); } return; }
    if (k === 'u' || k === 'U' || k === 'Backspace') { e.preventDefault(); agbSonNoktaSil(); return; }
    if ((k === 'k' || k === 'K' || k === 'c' || k === 'C') && (AGB.aktif === 'parsel' || AGB.aktif === 'bina')) { e.preventDefault(); agbBitir(); return; }
    if (k === 'Delete' && AGB.secim.length) { e.preventDefault(); agbSeciliSil(); return; }
  });
  document.addEventListener('keyup', function (e) { if (e.key === 'Shift') AGB.shift = false; });
  main.addEventListener('keydown', function (e) {   // Ctrl+D: bulunulan hat satırını kopyalar
    if (!((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'D'))) return;
    var el = e.target; if (!el.closest || !el.closest('table.hat')) return;
    var kb = el.closest('tr').querySelector('[data-act=hatKopya], [data-act=altHatKopya]'); if (!kb) return;
    e.preventDefault(); el.dispatchEvent(new Event('change', { bubbles: true }));
    var tablolar = Array.prototype.slice.call(main.querySelectorAll('table.hat')), ti = tablolar.indexOf(el.closest('table')), ri = Array.prototype.indexOf.call(el.closest('tbody').children, el.closest('tr'));
    kb.click();
    setTimeout(function () { var t2 = main.querySelectorAll('table.hat')[ti], tr2 = t2 && t2.querySelectorAll('tbody tr')[ri + 1], i2 = tr2 && (tr2.querySelector('input[id$=guc]') || tr2.querySelector('input')); toast('Satır kopyalandı'); if (i2) { i2.focus(); if (i2.select) i2.select(); } }, 120);
  });
  main.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.altKey || e.isComposing) return;
    var inp = e.target; if (!inp.matches || !inp.matches('table.hat input')) return;
    e.preventDefault();
    var td = inp.closest('td'), tr = td.parentElement, tablo = tr.closest('table'), kol = Array.prototype.indexOf.call(tr.children, td);
    var sonraki = tr.nextElementSibling;
    if (sonraki) { var h2 = sonraki.children[kol] && sonraki.children[kol].querySelector('input,select'); if (h2) { h2.focus(); if (h2.select) h2.select(); } return; }
    var tablolar = Array.prototype.slice.call(main.querySelectorAll('table.hat')), ti = tablolar.indexOf(tablo);
    var kap = tablo.closest('.panel[style]') || null, ekle = kap ? kap.querySelector('[data-act=altHatEkle]') : main.querySelector('[data-act=hatEkle]');
    if (!ekle) return;
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    ekle.click();
    setTimeout(function () { var t2 = main.querySelectorAll('table.hat')[ti]; if (!t2) return; var sat = t2.querySelectorAll('tbody tr'), son = sat[sat.length - 1]; var i2 = son && son.querySelector('td.w-ac input'); if (i2) i2.focus(); }, 60);
  });
  // üst bant: sayfa kaydırılınca ince şerit olarak üstte kalır
  (function () {
    var hdr = document.querySelector('header.bar'), bi = document.querySelector('.bar-in'); if (!hdr || !bi) return;
    var bak = function () {
      var ince = window.scrollY > hdr.offsetHeight - 40, simdi = document.body.classList.contains('ince');
      if (ince === simdi) return;
      if (ince) hdr.style.setProperty('--barH', bi.offsetHeight + 'px');
      document.body.classList.toggle('ince', ince);
    };
    window.addEventListener('scroll', bak, { passive: true }); bak();
  })();
  function agbGorselOku(f) {
    var rd = new FileReader();
    rd.onload = function () {
      var im = new Image();
      im.onload = function () {
        // kayıt sınırı için küçült: en uzun kenar 1400 px, JPEG; ~170 kB'ı aşarsa kalite düşer
        var mx = 1400, k = Math.min(1, mx / Math.max(im.width, im.height)), w = Math.round(im.width * k), hh = Math.round(im.height * k);
        var cv = document.createElement('canvas'); cv.width = w; cv.height = hh; var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, hh); cx.drawImage(im, 0, 0, w, hh);
        var q = 0.72, url = cv.toDataURL('image/jpeg', q);
        while (url.length > 175000 && q > 0.3) { q -= 0.08; url = cv.toDataURL('image/jpeg', q); }
        if (url.length > 175000) { var k2 = Math.sqrt(175000 / url.length); cv.width = Math.round(w * k2); cv.height = Math.round(hh * k2); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); url = cv.toDataURL('image/jpeg', 0.6); w = cv.width; hh = cv.height; }
        var A = S.P.agb = S.P.agb || {}, eskiW = A.gorselW, eskiH = A.gorselH;
        // önceki çizim varsa yeni görsel boyutuna ölçekle
        if (eskiW && (eskiW !== w || eskiH !== hh)) { var fx = w / eskiW, fy = hh / eskiH; agbOlcekle(fx, fy); }
        else if (!eskiW) { var b0 = [1000, 700]; agbOlcekle(w / b0[0], hh / b0[1]); }
        A.gorsel = url; A.gorselW = w; A.gorselH = hh; AGB.view = null;
        kaydetPlanla(); render(); toast('Görsel yüklendi; şimdi parselin köşelerine tıklayarak çizin');
      };
      im.onerror = function () { toast('Görsel açılamadı'); };
      im.src = rd.result;
    };
    rd.readAsDataURL(f);
  }
  function agbOlcekle(fx, fy) {
    var Z = agbVaz(), f = function (q) { return q ? [q[0] * fx, q[1] * fy] : q; }, fl = function (l) { return (l || []).map(f); };
    if (Z.parsel) Z.parsel = fl(Z.parsel); Z.bina = Z.bina.map(fl); Z.yollar = Z.yollar.map(fl); Z.acik.forEach(function (a) { a.p = fl(a.p); }); Z.kablo = fl(Z.kablo); if (Z.direkler) Z.direkler = fl(Z.direkler);
    Z.sokaklar.forEach(function (q) { q.p1 = f(q.p1); q.p2 = f(q.p2); }); Z.direk = f(Z.direk); Z.kofre = f(Z.kofre); Z.adaYazi = f(Z.adaYazi); Z.kabloYazi = f(Z.kabloYazi); Z.direkYazi = f(Z.direkYazi);
    if (Z.olcek) Z.olcek = Z.olcek / Math.sqrt(fx * fy);
  }
  document.addEventListener('paste', function (e) {
    if (S.sekme !== 'agb') return;
    var it = [].slice.call((e.clipboardData && e.clipboardData.items) || []).filter(function (x) { return /^image\//.test(x.type); })[0];
    if (it) { e.preventDefault(); agbGorselOku(it.getAsFile()); return; }
    // v187: panodaki GeoJSON / KML metni (alanlara yazarken karışmaz)
    var tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || (e.target && e.target.isContentEditable)) return;
    var tx = e.clipboardData && e.clipboardData.getData('text'); if (tx && /^\s*(\{|\[|<\?xml|<kml)/i.test(tx) && window.TuelsanParsel) {
      var d; try { d = window.TuelsanParsel.oku(tx); } catch (er) { return; } e.preventDefault(); agbParselUygula(d);
    }
  });
  // v187: dosyayı vaziyet planının üstüne sürükleyip bırak (parsel GeoJSON/KML ya da görsel)
  document.addEventListener('dragover', function (e) { if (S.sekme === 'agb' && e.target.closest && e.target.closest('#agbVazPanel') && e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) e.preventDefault(); });
  document.addEventListener('drop', function (e) {
    if (S.sekme !== 'agb' || !e.target.closest || !e.target.closest('#agbVazPanel')) return;
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (!f) return; e.preventDefault();
    if (/\.(geojson|json|kml)$/i.test(f.name) || /json|kml/.test(f.type)) agbParselOku(f); else if (/^image\//.test(f.type)) agbGorselOku(f); else toast('Desteklenen dosyalar: GeoJSON, KML ya da görsel');
  });
  function agbGeriAl() { if (!AGB.geri.length) { toast('Geri alınacak adım yok'); return; } S.P.agb.vaz = JSON.parse(AGB.geri.pop()); AGB.aktif = null; AGB.secim = []; agbDegisti(); }
  function agbPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var snt = sntMi(), doc = snt ? new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: [306, 1233] }) : new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
    if (snt) cizPdf(doc, agbEleman(), 1233, 306, 0, 0, true); else cizPdf(doc, agbEleman(), 210, 297, 0, 0, true);
    dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + (snt ? '_Santiye_Projesi.pdf' : '_AG_Baglanti_Hatti.pdf'), doc.output('arraybuffer'));
  }
  // v187 adım 2: TKGM parsel dosyası (GeoJSON / KML) → ITRF96 3° TM → vaziyet planı (gerçek ölçü)
  // v187 adım 3: hat tasarımı (güzergâh önerisi, direk yerleşimi, hat boyunu çizimden alma, malzeme listesi)
  function agbHatHtml() {
    return '<section class="panel" style="margin-top:16px" id="agbHatPanel"><h3>Hat tasarımı</h3><p class="note" style="margin:0 0 10px">Önce vaziyette parseli, bağlantı noktasını (Direk / TR) çizin. Sonra güzergâh önerilir; hat boyu parsel içi ve dışı olarak çizimden ölçülür, gerilim düşümü ve malzeme listesi buna göre hesaplanır.</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" data-act="agbHatOner" title="Kofreyi bağlantı noktasına en yakın parsel sınırına koyar, hattı düz çizer">Güzergâh öner</button>' +
      '<button type="button" class="btn sm" data-act="agbHatDirek" title="Havai hatta dönüşlere ve açıklığı aşan parçalara ara direk koyar">Direkleri yerleştir</button>' +
      '<button type="button" class="btn sm pri" data-act="agbHatAl" title="Parsel dışı ve içi mesafe alanlarını çizimden ölçülen değerle doldurur">Hat boyunu çizimden al</button></div>' +
      '<div class="fields" style="margin-top:10px">' + alan('Kablo payı (%)', 'agb.hatPay', { num: 1, ph: '0', not: 'uç, kıvrım ve çıkışlar için; boşsa pay eklenmez' }) + alan('Direk açıklığı (m)', 'agb.hatAralik', { num: 1, ph: '40', not: 'havai hatta en çok' }) + '</div>' +
      '<div id="agbHatOzet" style="margin-top:10px"></div></section>';
  }
  function agbHatOzetle() {
    var el = $('#agbHatOzet'); if (!el) return;
    var T = window.TuelsanAgbHat, Z = agbVaz(), A = S.P.agb || {}, G = (S.R && S.R.agb) || {}, esc2 = function (x) { return String(x == null ? '' : x).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); };
    if (!T || !Z.olcek || !Z.direk || !Z.kofre) { el.innerHTML = '<p class="note" style="margin:0">Ölçülü hat için: parsel (dosyadan ya da Ölçek ile), Direk / TR ve Kofre noktaları gerekli.</p>'; return; }
    var m = T.malzeme(G, Z, { pay: A.hatPay, aralik: A.hatAralik }), h = '';
    var girilen = (parseFloat(String(A.parselDisi || '0').replace(',', '.')) || 0) + (parseFloat(String(A.parselIci || '0').replace(',', '.')) || 0);
    h += '<p style="margin:0 0 6px"><b>Hat boyu (çizimden): ' + sayi(m.L, 1) + ' m</b> · parsel dışı ' + sayi(m.dis, 1) + ' m · parsel içi ' + sayi(m.ic, 1) + ' m' + (G.du != null ? ' · gerilim düşümü <b>' + yuzde(G.du) + '</b> (sınır ' + yuzde(G.duSinir) + (G.duOk ? ', uygun' : ', <span style="color:#c92a2a">sınırı aşıyor</span>') + ')' : '') + '</p>';
    if (Math.abs(girilen - m.L) > Math.max(0.5, m.L * 0.03)) h += '<div class="banner warn" style="margin:6px 0">Hesapta kullanılan mesafe (' + sayi(girilen, 1) + ' m) çizimdeki hat boyundan (' + sayi(m.L, 1) + ' m) farklı. Eşitlemek için "Hat boyunu çizimden al"a basın.</div>';
    T.kontrol(Z).forEach(function (w) { h += '<div class="banner warn" style="margin:6px 0">' + esc2(w) + '</div>'; });
    h += '<table class="tbl" style="width:100%;table-layout:fixed;border-collapse:collapse"><thead><tr><th style="text-align:left;width:34%">Malzeme</th><th style="text-align:right;width:12%">Miktar</th><th style="text-align:left;width:10%">Birim</th><th style="text-align:left">Not</th></tr></thead><tbody>' +
      m.satir.map(function (r) { return '<tr><td style="word-break:break-word">' + esc2(r[0]) + '</td><td style="text-align:right">' + esc2(r[1]) + '</td><td>' + esc2(r[2]) + '</td><td style="word-break:break-word">' + esc2(r[3]) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<p class="note" style="margin:6px 0 0">Kablo taşıma değerleri Vatan Kablo tablolarından alınır. Boru türü, direk açıklığı ve pay ilgili idarenin şartnamesine göre doğrulanmalıdır.</p>';
    el.innerHTML = h;
  }
  function agbHatOner() {
    var Z = agbVaz(), r = window.TuelsanAgbHat.oner(Z, Z.olcek);
    if (!r) { toast('Önce parsel (dosya ya da çizim) ve Direk / TR noktası gerekli'); return; }
    if (!Z.olcek) { toast('Önce ölçek tanımlayın ya da parsel dosyası yükleyin'); return; }
    agbKaydetGeri(); Z.kofre = r.kofre; Z.kablo = r.kablo; Z.kabloYazi = Z.kabloYazi; if (Z.direkler) Z.direkler = []; agbDegisti(); agbHatOzetle();
    toast('Güzergâh önerildi: kofre bağlantı noktasına en yakın parsel sınırında. Gerekirse kablo kırılımlarını düzenleyin.');
  }
  function agbHatDirek() {
    var Z = agbVaz(), T = window.TuelsanAgbHat; if ((S.P.agb || {}).tip !== 'HAVAİ') { toast('Ara direk yalnız havai hatta yerleştirilir: Bağlantı hattı tipini Havai seçin'); return; }
    if (!Z.olcek || !Z.direk || !Z.kofre) { toast('Önce ölçek, Direk / TR ve Kofre noktaları gerekli'); return; }
    agbKaydetGeri(); Z.direkler = T.direkler(T.hat(Z), Z.olcek, parseFloat(String((S.P.agb || {}).hatAralik || '').replace(',', '.')) || 40); agbDegisti(); agbHatOzetle();
    toast(Z.direkler.length + ' ara direk yerleştirildi');
  }
  function agbHatAl() {
    var Z = agbVaz(), T = window.TuelsanAgbHat; if (!Z.olcek || !Z.direk || !Z.kofre) { toast('Önce ölçek, Direk / TR ve Kofre noktaları gerekli'); return; }
    var ay = T.ayir(T.hat(Z), Z.parsel), A = S.P.agb = S.P.agb || {};
    A.parselDisi = String(Math.round(ay.dis * Z.olcek * 10) / 10); A.parselIci = String(Math.round(ay.ic * Z.olcek * 10) / 10);
    kaydetPlanla(); hesapla(); render(); toast('Hat boyu çizimden alındı: parsel dışı ' + A.parselDisi + ' m, parsel içi ' + A.parselIci + ' m');
  }
  function agbParselOku(f) {
    var T = window.TuelsanParsel; if (!T) { toast('Parsel modülü yüklenemedi'); return; }
    var rd = new FileReader();
    rd.onload = function () {
      var d; try { d = T.oku(rd.result); } catch (e) { toast(e.message); return; }
      agbParselUygula(d);
    };
    rd.onerror = function () { toast('Dosya okunamadı'); };
    rd.readAsText(f, 'utf-8');
  }
  function agbParselUygula(d) {
    var T = window.TuelsanParsel, k, Z = agbVaz(), A = S.P.agb;
    var dolu = (Z.parsel && Z.parsel.length) || Z.bina.length || Z.yollar.length || Z.acik.length || Z.kablo.length || A.gorsel;
    if (dolu && !window.confirm('Parsel koordinatları yüklenince mevcut vaziyet çizimi ve görsel altlık silinir (ölçekler uyuşmaz). Devam edilsin mi? (Ctrl+Z ile geri alınabilir)')) return;
    agbKaydetGeri(); var eskiG = [A.gorsel, A.gorselW, A.gorselH]; delete A.gorsel; delete A.gorselW; delete A.gorselH;
    var b = agbBoyut();
    try { k = T.kur(d, { dilim: AGB.dilim, W: b[0], H: b[1] }); } catch (e2) { toast(e2.message); AGB.geri.pop(); A.gorsel = eskiG[0]; A.gorselW = eskiG[1]; A.gorselH = eskiG[2]; return; }
    T.uygula(Z, k); AGB.view = null; AGB.aktif = null;
    var I = k.bilgi; if (I.ada && !S.P.ada) S.P.ada = I.ada; if (I.parsel && !S.P.parsel) S.P.parsel = I.parsel;
    kaydetPlanla(); hesapla(); render();
    toast('Parsel yüklendi: ' + k.parsel.length + ' köşe, alan ' + sayi(I.alanTM, 2) + ' m²' + (I.tapuAlan ? ' (tapu ' + sayi(I.tapuAlan, 2) + ' m²' + (Math.abs(I.alanTM - I.tapuAlan) > Math.max(2, I.tapuAlan * 0.02) ? ' — fark büyük, dosyayı kontrol edin' : '') + ')' : '') + ' · ITRF96 ' + I.dilim + '° dilim' + (I.parselSayisi > 1 ? ' · ' + (I.parselSayisi - 1) + ' komşu parsel' : '') + (I.delik ? ' · parselde ' + I.delik + ' delik var, yoksayıldı' : ''));
  }
  // TKGM Parsel Sorgu servisinden (yalnız düğmeye basınca, tek parsel): il/ilçe/mahalle/ada/parsel proje bilgilerinden alınır
  var TKGM_MESGUL = false;
  function agbTkgmGetir() {
    var T = window.TuelsanParsel, P = S.P; if (TKGM_MESGUL) return;
    if (!P.il || !P.ilce || !P.mahalle || !P.ada || !P.parsel) { toast('Önce Proje bilgilerinde il, ilçe, mahalle, ada ve parsel numarasını doldurun'); return; }
    TKGM_MESGUL = true; toast('TKGM\'den parsel getiriliyor…');
    var depo = null; try { depo = window.localStorage; } catch (e) { }
    T.tkgmGetir(function (u) { return window.fetch(u); }, { il: P.il, ilce: P.ilce, mahalle: P.mahalle, ada: P.ada, parsel: P.parsel }, depo).then(function (d) { TKGM_MESGUL = false; agbParselUygula(d); }, function (e) { TKGM_MESGUL = false; toast(e.message || 'TKGM sorgusu başarısız'); });
  }
  function agbSaha() {
    var Z = agbVaz(), S2 = window.TuelsanParsel.saha(Z, { ada: S.P.ada, parsel: S.P.parsel, baglanti: (S.P.agb || {}).baglantiNoktasi });
    if (!S2) { toast('Saha dosyaları için gerçek koordinat gerekli: parseli dosyadan ya da TKGM\'den yükleyin (ölçek değiştirilmemiş olmalı)'); return; }
    var T = window.TuelsanDxf, ad = dosyaAdi('dxf').replace(/\.dxf$/, '') + '_Saha';
    dosyaKaydet(ad + '.zip', window.TuelsanSema.zip([{ ad: ad + '.kml', veri: T.bayt(S2.kml) }, { ad: ad + '.geojson', veri: T.bayt(S2.geojson) }, { ad: ad + '_koordinatlar.csv', veri: T.bayt(S2.csv) }]));
  }
  function agbParselDxf() {
    var Z = agbVaz(); if (!Z.parsel || Z.parsel.length < 3) { toast('Önce parsel çizin ya da parsel dosyası yükleyin'); return; }
    var C = window.TuelsanParsel.donusturucu(Z);
    var A0 = S.P.agb || {}, ml = Z.olcek && Z.direk && Z.kofre ? window.TuelsanAgbHat.malzeme((S.R && S.R.agb) || {}, Z, { pay: A0.hatPay, aralik: A0.hatAralik }) : null;
    var veri = window.TuelsanParsel.dxfYaz(Z, { ada: S.P.ada, parsel: S.P.parsel, il: S.P.il, ilce: S.P.ilce, mahalle: S.P.mahalle, baglanti: A0.baglantiNoktasi, malzeme: ml && ml.satir, katmanAd: dxfKat() === 'epys' ? window.TuelsanEpys.ad : null });
    dxfKaydet(dosyaAdi('dxf').replace(/\.dxf$/, '') + '_Parsel_ITRF96.dxf', window.TuelsanDxf.bayt(veri));
    if (!C.gercek) toast('Uyarı: parsel dosyadan gelmedi ya da ölçek sonradan değişti; DXF yerel metre koordinatlıdır');
  }
  function agbDxf() { dxfKaydet(dosyaAdi('dxf').replace(/\.dxf$/, '') + (sntMi() ? '_Santiye_Projesi.dxf' : '_AG_Baglanti_Hatti.dxf'), dxfUret(agbEleman())); }

  // v161: tek ana düğme (Teslim dosyası); kartlar "Başvuru için" ve "Diğer çıktılar" diye ayrılır, diğerlerinin düğmeleri sade
  function ciktiSade() {
    var g = main.querySelector('.out-grid'); if (!g) return;
    var kart = Array.prototype.slice.call(g.children), bas = kart.filter(function (k) { return k.querySelector('.fmt.zorunlu') || /^SEDAŞ$/.test((k.querySelector('.fmt') || {}).textContent || ''); });
    if (!bas.length) return;
    var g2 = document.createElement('div'); g2.className = 'out-grid';
    kart.forEach(function (k) { if (bas.indexOf(k) < 0) { g2.appendChild(k); k.querySelectorAll('.btn.pri').forEach(function (x) { x.classList.remove('pri'); }); } });
    // v164: diğer çıktılar katlı (açık / kapalı hatırlanır)
    var dd = document.createElement('details'); dd.className = 'cikti-diger'; dd.open = !!S.ciktiDigerAcik;
    dd.innerHTML = '<summary class="cikti-baslik">Diğer çıktılar (' + g2.children.length + ') <span class="note">pafta, şema, hesap föyü, tablolar ayrı ayrı</span></summary>'; dd.appendChild(g2);
    dd.addEventListener('toggle', function () { S.ciktiDigerAcik = dd.open; });
    g.insertAdjacentHTML('beforebegin', '<p class="cikti-baslik">Başvuru için</p>'); g.insertAdjacentElement('afterend', dd);
    var pk = main.querySelector('[data-act=paket]'); if (pk) pk.classList.remove('pri');
  }
  function renderCikti() {
    var kr = S.R.kontrol.filter(function (k) { return k.seviye === 'KRİTİK'; }).length;
    var h = '<h2>Çıktılar ve Başvuru Evrakları</h2><p class="lead">Dosyalar bu projenin güncel hesabından üretilir. İndirmeden önce tarayıcı onay ister.</p>' + (agbMi() ? '' : basvuruHtml()) +   // v158: başvuru adımları
      '<section class="panel paket"><div class="paket-ic"><div><h3 style="margin:0 0 4px">Teslim dosyası (tek PDF)</h3><p class="note" style="margin:0">İçindekiler, onay dosyası, elektrik paftası, zayıf akım ve birleşik kolon şeması, hesap föyü, ölçüm tutanağı' + (gesAktif() ? ', çatı GES projesi' : '') + ': tek PDF, sayfa numaralı içindekiler ile.' + (kr ? ' <span class="chip bad">' + kr + ' kritik kontrol var</span>' : '') + '</p></div><button class="btn pri" data-act="teslimPdf" type="button">Teslim dosyasını indir (.pdf)</button></div></section>' +
      '<section class="panel paket"><div class="paket-ic"><div><h3 style="margin:0 0 4px">Proje paketi</h3><p class="note" style="margin:0">Onay dosyası, pafta (PDF ve DXF), kolon ve tek hat şemaları, hesaplar, Word evrakları, tablolar ve proje yedeği klasörlere ayrılmış tek zip dosyasında. DXF dosyaları paketin içinde doğrudan yer alır.' +
      (kr ? ' <span class="chip bad">' + kr + ' kritik kontrol var</span>' : '') + '</p></div><div class="stack" style="gap:6px;align-items:flex-end"><button class="btn pri" data-act="paket" type="button">Proje paketini indir (.zip)</button><label class="agb-opak"><input type="checkbox" id="paketBelge"' + (S.P.paketBelge ? ' checked' : '') + '> Kütüphanedeki belgeleri ekle (7_Belgeler)</label></div></div></section>' +
      '<section class="panel"><h3>Proje dosyaları ve ekler</h3><div class="out-grid">' +
      '<div class="out"><span class="fmt">PDF</span><h3 style="margin:0">Proje tabloları</h3><p>Yükleme tabloları (her abone), icmal tablosu, talep hesabı ve kontrol listesi. A4 yatay.</p><button class="btn pri" data-act="pdf" type="button">PDF indir</button></div>' +
      '<div class="out"><span class="fmt">XLSX</span><h3 style="margin:0">Excel tabloları</h3><p>Aynı tablolar Excel sayfaları olarak: AutoCAD\'e aktarmak ya da elle düzenlemek için.</p><button class="btn pri" data-act="xlsx" type="button">Excel indir</button></div>' +
      '<div class="out"><span class="fmt zorunlu">BAŞVURU</span><h3 style="margin:0">Onay dosyası</h3><p>Kapak, proje bilgileri, gerekçe raporu, hesaplar, yükleme ve icmal tabloları, kontrol listesi: SEDAŞ başvurusu için tek PDF.</p><div class="row"><button class="btn pri" data-act="onayPdf" type="button">Onay dosyası indir</button><button class="btn ikincil" data-act="kapakPdf" type="button">Yalnız kapak</button></div></div>' +
      '<div class="out"><span class="fmt zorunlu">BAŞVURU</span><h3 style="margin:0">Elektrik paftası</h3><p>Antetli pafta: kolon şeması, hesaplar, icmal ve yükleme tabloları, sembol listesi.</p><div class="row"><button class="btn pri" data-act="paftaDxf" type="button">DXF indir</button><button class="btn ikincil" data-act="paftaPdf" type="button">PDF indir</button></div></div>' +
      '<div class="out"><span class="fmt">DOCX</span><h3 style="margin:0">Evraklar</h3><p>Proje bilgileriyle doldurulmuş Word belgeleri.</p><div class="stack" style="gap:6px">' +
        Object.keys(EVRAK).map(function (ad) { return '<button class="btn sm" data-act="evrak" data-ad="' + esc(ad) + '" type="button" style="justify-content:flex-start">' + esc(ad.replace(/^\d+_/, '').replace(/_/g, ' ').replace('.docx', '')) + '</button>'; }).join('') +
        '<button class="btn sm pri" data-act="evrakHepsi" type="button">Hepsini indir (.zip)</button></div></div>' +
      '<div class="out"><span class="fmt">SEDAŞ</span><h3 style="margin:0">Portala aktarma</h3><p>Başvuru formunu SEDAŞ portalında tek tıkla doldurur.</p>' +
        '<details open><summary>Nasıl yapılır?</summary><ol><li>"Başvuru bilgilerini kopyala"ya basın. <b>Bilgiyi bir yere yapıştırmayın</b>; panoda kalsın.</li><li>SEDAŞ portalında formu açın, yer imleri çubuğundaki <b>"Tüelsan SEDAŞ doldurucu"</b> yer imine basın. Pano otomatik okunur; açılan önizlemede eşleşmeleri kontrol edip <b>Seçilileri doldur</b>a basın.</li><li>Yer imi yoksa "Düğme kodunu kopyala", yer imleri çubuğuna sağ tık › Sayfa ekle, adına <b>Tüelsan SEDAŞ doldurucu</b> yazıp URL alanına yapıştırın.</li><li><b>Tek seferde:</b> "Başvuru bilgilerini kopyala" abone tablosunu da içerir. Portalda Dijital Onaylı Proje formunda yer imine bir kez basın: form alanları ve abone tablosu (blok, pano ölçüleri, bağımsız no, tesisat türü, kurulu/talep gücü, sayaç cinsi) birlikte doldurulur. Enerji Müsaadesi ve AG Bağlantı Hattı formlarında da aynı yer imi kullanılır; o sayfada bulunan alanlar doldurulur.</li><li>Panoda hep son kopyalanan şey durur: başka bir şey kopyalarsanız yer imine basmadan önce "Başvuru bilgilerini kopyala"ya yeniden basın.</li><li><b>Dikkat:</b> "Başvuru bilgilerini kopyala" ya da "Düğme kodunu kopyala" çıktısını "SEDAŞ Abone Doldur" kutusuna yapıştırmayın ("Hiçbir şey doldurulmadı… Blok İsmi" hatası); o kutu yalnız abone tablosunu okur.</li></ol></details>' +
        '<div class="stack" style="gap:6px"><button class="btn pri" data-act="portalKopyala" type="button" style="justify-content:center">Başvuru bilgilerini kopyala</button><button class="btn ikincil" data-act="portalKod" type="button" style="justify-content:center">Düğme kodunu kopyala</button></div></div>' +
      '<div class="out"><span class="fmt">DXF · PDF</span><h3 style="margin:0">Kolon şeması</h3><p>Sayaç panosu, koruma elemanları, sayaçlar ve kolon hatları. DXF AutoCAD için (zip içinde), PDF çıktı için.</p><div class="row"><button class="btn pri" data-act="semaDxf" type="button">DXF indir</button><button class="btn ikincil" data-act="semaPdf" type="button">PDF indir</button></div></div>' +
      '<div class="out"><span class="fmt">JSON</span><h3 style="margin:0">Proje yedeği</h3><p>Projenin tüm girdileri. Başka bilgisayarda ya da sonra geri yüklemek için saklayın.</p><div class="stack" style="gap:6px"><button class="btn pri" data-act="json" type="button" style="justify-content:center">Yedek indir</button><button class="btn ikincil" data-act="jsonYukle" type="button" style="justify-content:center">Yedekten yükle</button></div></div>' +
      '</div></section><p class="note" style="margin-top:14px">Kayıt yeri: ' + (S.depo === 'db' ? 'Claude hesabınız (projeleriniz yalnız size görünür; her cihazda aynı)' : 'bu tarayıcı (başka cihazda görünmez; düzenli yedek alın)') + '.</p>';
    main.innerHTML = h; if (!agbMi()) { basvuruBagla(); dokYenile(); ciktiSade(); } var pb = $('#paketBelge'); if (pb) pb.addEventListener('change', function () { if (pb.checked) S.P.paketBelge = true; else delete S.P.paketBelge; kaydetPlanla(); });   // v159
  }

