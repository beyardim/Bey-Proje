  // ------------------------------------------------------------ İCMAL sekmesi
  function renderIcmal() {
    var R = S.R; if (!R) { main.innerHTML = '<p>Hesap yapılamadı.</p>'; return; }
    var a = R.ana;
    var h = '<h2>İcmal tablosu</h2><p class="lead">' + esc(S.P.bolge || 'SEDAŞ') + ' icmal düzeni. Kesit, sigorta ve sayaç seçimleri Excel şablonundaki kurallarla hesaplanır.</p>';
    if (R.gucArtisi || R.mevcut.mevcutSatir) h += '<div class="kpis" style="margin-bottom:16px">' + [['Proje türü', S.P.tur || 'Yeni abonelik'], ['Mevcut abone', String(R.mevcut.sayi)], ['Mevcut kurulu güç', sayi(R.mevcut.guc) + ' W'], ['Toplam kurulu güç', sayi(R.toplamKurulu) + ' W'], ['İlave kurulu güç', sayi(R.mevcut.ilave) + ' W']]
      .map(function (x) { return '<div class="kpi"><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></div>'; }).join('') + '</div>';
    h += duGrafik(R);
    h += '<section class="panel"><h3>Sayaç panoları ve ana besleme</h3><div class="scroll"><table data-kartsiz="1"><thead><tr><th>Sayaç panosu</th><th class="n">Kurulu güç (W)</th><th class="n">Talep güç (W)</th><th>Abone cinsi</th><th>Sayaç amper</th><th>Sigorta</th><th>kA</th><th>Şalter kar.</th><th>Kaçak akım</th><th>Faz / sayaç</th><th>Kablo kesiti</th><th class="n">Mesafe (m)</th><th class="n">ΔU (%)</th><th class="c">Faz</th><th class="n">Toplam ΔU</th></tr></thead><tbody>';
    R.icmal.forEach(function (o) {
      h += '<tr' + (o.mevcut ? ' class="mevcut-satir"' : '') + '><td><b>' + esc(o.baslik) + '</b></td><td class="n">' + sayi(o.kurulu) + '</td><td class="n">' + sayi(o.talep) + '</td><td>' + esc(o.cins) + '</td><td>' + esc(o.sayacAmper) + '</td><td>' + esc(o.sigortaYazi) +
        '</td><td>' + esc(o.kA) + '</td><td>' + esc(o.otomat) + '</td><td>' + esc(o.kar) + '</td><td>' + esc(o.sayacTipi) + '</td><td>' + esc(o.kabloYazi) + '</td><td class="n">' + sayi(o.L) +
        '</td><td class="n">' + sayi(o.du, 2) + '</td><td class="c"><span class="tag ' + o.atananFaz + '">' + o.atananFaz + '</span></td><td class="n">' + sayi(o.kumulatif, 2) + '</td></tr>' + (o.notlar.length ? '<tr class="not-satir"><td colspan="15" class="note">' + esc(o.notlar.join(' | ')) + '</td></tr>' : '');
    });
    h += '<tr class="top"><td>TOPLAM</td><td class="n">' + sayi(a.kurulu) + '</td><td class="n">' + sayi(a.talep) + '</td><td></td><td></td><td>' + esc(a.sigortaYazi) + '</td><td>' + (a.sigortaVar ? esc(a.kA) : '—') + '</td><td>' + (a.sigortaVar ? esc(a.tipYazi || 'Kompakt') : '—') + '</td><td>' + esc(a.kar) +
      '</td><td>Trifaze</td><td>' + esc(a.kabloYazi) + '</td><td class="n">' + (a.beslemeVar ? sayi(a.L) : '—') + '</td><td class="n">' + (a.beslemeVar ? sayi(a.du, 2) : '—') + '</td><td></td><td></td></tr><tr class="not-satir top"><td colspan="15" class="note">' + (a.beslemeVar ? 'Ana besleme | belirleyici: ' + esc(a.belirleyici) : 'Ana besleme yok') + (a.sigortaVar ? '' : ' | ana sigorta yok') + ' | ana bara faz dengesizliği %' + sayi(a.dengesizlik * 100) + ' | cos φ ' + sayi(a.cos, 2) + '</td></tr>';
    h += '</tbody></table></div></section>';
    h += '<div class="grid2" style="margin-top:16px"><section class="panel"><h3>Talep gücü hesabı</h3><div class="scroll"><table><thead><tr><th>Yük cinsi</th><th class="n">Adet</th><th class="n">Kurulu (W)</th><th class="n">Katsayı</th><th class="n">Talep (W)</th></tr></thead><tbody>' +
      R.cinsTop.filter(function (c) { return c.adet > 0; }).map(function (c) { return '<tr><td>' + esc(c.cins) + '</td><td class="n">' + c.adet + '</td><td class="n">' + sayi(c.kurulu) + '</td><td class="n">' + sayi(c.katsayi, 2) + '</td><td class="n">' + sayi(c.talep) + '</td></tr>'; }).join('') +
      '<tr class="top"><td>TOPLAM</td><td></td><td class="n">' + sayi(R.toplamKurulu) + '</td><td class="n">' + sayi(R.toplamKurulu ? R.toplamTalep / R.toplamKurulu : 0, 2) + '</td><td class="n">' + sayi(R.toplamTalep) + '</td></tr></tbody></table></div>' +
      '<p class="note" style="margin:8px 0 0">Konut dairesi: ilk 8000 W ×0,60, kalanı ×0,40' + ((R.aboneler || []).some(function (a2) { return a2.sarjKurulu > 0; }) ? ' (elektrikli araç şarj ünitesi hariç: o 1,00 ile eklenir)' : '') + '; daire talep güçleri toplamı × eş zamanlılık katsayısı (' + R.cinsTop[0].adet + ' daire için %' + sayi(R.g * 100) + '). Hesap paftasında "Kurulu güç ve talep gücü hesabı" kutusu olarak gösterilir. Mekanik kış/yaz yükünden büyük olan alınır.' + (R.aboneler.some(function (a) { return a.isyeri; }) ? ' İşyeri: priz ilk 10 kVA %100, kalanı %50' + (R.ayar.binaCinsi && R.ayar.binaCinsi !== 'Diğer binalar' ? '; aydınlatma ' + esc(R.ayar.binaCinsi) + ' kademeleriyle' : '; aydınlatma %100') + '; asansör %' + sayi(asansorYuzde()) + '.' : '') + '</p></section>';
    h += '<section class="panel"><h3>Ana besleme ve kısa devre</h3><div class="kpis" style="margin:0">' +
      [['Akım', sayi(a.I, 1) + ' A'], [a.tip === 'C otomat' ? 'Ana otomat' : (a.tip === 'YKŞ' ? 'Ana YKŞ' : 'Kompakt'), a.sigortaYazi], ['Kablo', a.kabloYazi], ['ΔU', a.beslemeVar ? yuzde(a.du) : '—'], ['Hat sonu Ik', a.ik ? sayi(a.ik) + ' A' : '—'],
        ['Pano Ik3 maks', R.kaynak.bilinmiyor ? 'kaynak yok' : sayi(R.kaynak.ikPano, 2) + ' kA']].map(function (x) { return '<div class="kpi"><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></div>'; }).join('') + '</div></section></div>';
    h += malzemePanel();
    main.innerHTML = h;
  }

  // ------------------------------------------------------------ KONTROL sekmesi
  var SIRA = { 'KRİTİK': 0, 'UYARI': 1, 'BİLGİ': 2, 'UYGUN': 3 };
  // ------------------------------------------------------------ REHBER
  function renderRehber() {
    var adim = function (no, bas, ic, git) { return '<section class="panel"><h3>' + no + '. ' + bas + '</h3>' + ic + (git ? '<div class="row" style="margin-top:10px"><button class="btn sm" data-act="sekmeGit" data-s="' + git[0] + '" type="button">' + git[1] + '</button></div>' : '') + '</section>'; };
    var li = function (a) { return '<ul class="rehber">' + a.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; };
    var h = '<h2>Kullanım rehberi</h2><p class="lead">SEDAŞ elektrik projesini baştan sona hazırlamak için adımlar. Her adımın düğmesi ilgili sekmeyi açar.</p><div class="stack">';
    h += adim(1, 'Bir kez: müellif ve firma bilgileri', li(['Proje sekmesinde <b>Müellif ve firma</b> bölümünü doldurun: adınız, ünvanınız, oda sicil, belge (SMM), diploma ve SEDAŞ kayıt numaranız; firmanın kısa adı, ticari unvanı ve adresi.',
      'Bu bilgiler bütün projelerde ortaktır; kapak, pafta antedi, onay dosyası ve Word evraklarına kendiliğinden yazılır.']), ['proje', 'Proje sekmesine git']);
    h += adim(2, 'Projeyi başlatın', li(['Üstteki <b>+ Yeni</b> ile boş proje açın; proje adı, yapı sahibi, adres, ada / parsel ve proje türünü (yeni abonelik / güç artışı) girin.',
      'Aboneleri dört yoldan biriyle oluşturun: <b>Bina sihirbazı</b> (kat ve daire sayısından), <b>AutoCAD planından</b> (plan DXF\'indeki sembolleri sayar), <b>Excel projesinden aktar</b> (Yükleme İcmal şablonu) ya da <b>+ Abone</b> ile tek tek.',
      'Güç artışında yalnız güç artırılan abonenin tablosunu girin; diğer aboneleri <b>Mevcut aboneler</b> tablosuna yazın.']), ['aboneler', 'Aboneler sekmesine git']);
    h += adim(3, 'AutoCAD planından aktarma', li(['<b>Önerilen yol:</b> DXF\'i <b>Tesisat planı</b> sekmesine yükleyin. Priz, armatür, anahtar, cihaz ve pano blokları tanınır, linyeler çekilir, yükleme tablosu ve icmal dolar. Cihaz prizinin yanına F, BM, ÇM ya da KM yazabilirsiniz.','Planı AutoCAD\'de <b>DXF</b> olarak kaydedin (Farklı kaydet → AutoCAD DXF). DWG doğrudan okunamaz.',
      'Priz, armatür, fırın gibi semboller <b>blok</b> olmalıdır. İlk seferde her bloğun türünü seçin; seçimler hatırlanır.',
      'Daireleri ayırmak için her dairenin çevresine ayrı bir katmanda kapalı çizgi çizip içine abone adını (D-1, NT-7…) yazın. Linyeleri ayırmak için sembollerin yanına linye numarası yazın; yoksa site linyeleri kendisi böler (priz 7, aydınlatma 9 sortide bir).']), ['aboneler', 'Aboneler sekmesine git']);
    h += adim(4, 'Hesap ve kontrol', li(['Sigorta, kesit, faz dağılımı, gerilim düşümü, kısa devre, kompanzasyon ve topraklama kendiliğinden hesaplanır; gri italik değerler otomatiktir, üzerine yazarsanız sizin değeriniz kullanılır.',
      'Ticarethane varsa <b>Hesaplar</b> sekmesindeki <b>Aydınlatma hesabı</b> bölümüne mahalleri girin; rapor onay dosyasına ve paftaya eklenir. Otopark şarj üniteleri için bina sihirbazındaki şarj alanlarını ya da "Şarj Ünitesi (EV)" hat tipini kullanın.',
      'Göndermeden önce <b>Kontrol</b> sekmesinde kritik hata kalmadığından ve <b>Takip</b> sekmesindeki geçmiş ret nedenlerini işaretlediğinizden emin olun.']), ['kontrol', 'Kontrol sekmesine git']);
    h += adim(5, 'Çıktılar ve SEDAŞ başvurusu', li(['Hepsini birden almak için <b>Proje paketini indir</b>: tüm dosyalar klasörlere ayrılmış tek zip dosyasında gelir.', '<b>Onay dosyası</b> (kapak, proje bilgileri, gerekçe raporu, hesaplar, tablolar) ve antetli <b>elektrik paftası</b> (DXF ve PDF).',
      'Doldurulmuş <b>Word evrakları</b>: dilekçe, taahhütname, fiyat teklifi, sözleşme, yetkilendirme.',
      'Portalda başvuru formunu doldurmak için önce "Başvuru bilgilerini kopyala", sonra portalda "Tüelsan SEDAŞ doldurucu" yer imine basın (eski "SEDAŞ Abone Doldur" yer imi bu bilgiyi okuyamaz). Yer imi önce eşleşmeleri gösterir (henüz bir şey yazmaz); kontrol edip onayladığınız alanlar yazılır. Yer imi bir kez kurulur; bu sürümle güncellendiyse yeniden kurun.',
      'İndirmeden önce tarayıcı onay ister.']), ['cikti', 'Çıktılar sekmesine git']);
    h += adim(6, 'Takip', li(['Başvuru, ret ve onay kayıtlarını <b>Takip</b> sekmesine girin. Ret gelirse nedenleri satır satır yazın: kapakta revizyon numarası çıkar, nedenler sonraki projelerde kontrol listesine eklenir.',
      'Tüm projelerinizin durumu ve SEDAŞ\'ta bekleme süreleri aynı sayfada görünür.']), ['takip', 'Takip sekmesine git']);
    h += adim(7, 'Kayıt ve paylaşım', li(['Projeler hesabınıza kaydedilir; aynı hesapla başka bilgisayardan açtığınızda gelir. Çıktılar sekmesinden JSON yedek de alabilirsiniz.',
      'Siteyi bir arkadaşınızla paylaştığınızda (sayfanın Paylaş menüsü) her kişi yalnız kendi projelerini ve kendi müellif bilgisini görür; projeleriniz başkasına görünmez.']));
    h += '</div>';
    main.innerHTML = h;
  }

  // ------------------------------------------------------------ BAŞVURU TAKİBİ
  var DURUMLAR = ['Hazırlanıyor', 'SEDAŞ\'ta', 'Ret / revizyon', 'Onaylandı', 'İptal'];
  var OLAY = [['basvuru', 'Başvuru yapıldı'], ['ret', 'Ret / revizyon istendi'], ['onay', 'Onaylandı'], ['not', 'Not']];
  function bugunTr() { return new Date().toLocaleDateString('tr-TR'); }
  function trTarih(t) { var m = String(t || '').match(/(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})/); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; }
  function durumChip(d) { var c = { 'Onaylandı': 'ok', 'Ret / revizyon': 'bad', 'SEDAŞ\'ta': 'warn', 'İptal': '' }[d]; return '<span class="chip ' + (c || '') + '">' + esc(d || 'Hazırlanıyor') + '</span>'; }
  // ------------------------------------------------------------ PROJE KÜTÜPHANESİ
  var KU_ONBELLEK = {};
  function kuOzet() {   // her proje için kart bilgisi (kayıtlı JSON'dan; hesap yapılmaz)
    return Object.keys(S.projeler).filter(function (id) { return !S.projeler[id].bos; }).map(function (id) {
      var k = S.projeler[id], p = null;
      if (id === S.aktif) p = S.P; else { try { p = k.veri ? JSON.parse(k.veri) : null; } catch (e) { p = null; } }
      if (!p) return null;
      var abs = p.aboneler || [], mv = (p.mevcutlar || []).filter(function (m) { return String(m.ad || '').trim() || +m.kurulu > 0; }).length;
      var kur = 0;
      var abG = [];
      if (id === S.aktif) { kur = S.R ? S.R.toplamKurulu : 0; abG = S.R ? S.R.icmal.map(function (o) { return o.kurulu || 0; }) : []; }
      else { var ck = KU_ONBELLEK[id]; if (ck && ck.g === k.guncelleme) { kur = ck.kur; abG = ck.ab || []; } else { try { var rr = H.hesapla(p); kur = rr.toplamKurulu || 0; abG = rr.icmal.map(function (o) { return o.kurulu || 0; }); } catch (e) { kur = 0; } KU_ONBELLEK[id] = { g: k.guncelleme, kur: kur, ab: abG }; } }
      return { id: id, ad: p.ad || k.ad || 'Adsız proje', tur: p.tur || 'Yeni abonelik', durum: (p.takip && p.takip.durum) || 'Hazırlanıyor', asama: asamaOzet(p.takip), t: p.takip || {}, abG: abG, musteri: p.musteri || '',
        yer: [p.ilce, p.il].filter(Boolean).join(' / '), parsel: p.ada || p.parsel ? (p.ada || '-') + ' ada ' + (p.parsel || '-') + ' parsel' : '', abone: abs.length, mevcut: mv, kurulu: kur,
        guncelleme: k.guncelleme || 0, gecici: k.gecici, ornek: p.ornek, aktif: id === S.aktif };
    }).filter(Boolean);
  }
  function zamanTr(t) {
    if (!t) return 'kaydedilmedi';
    var d = (Date.now() - t) / 60000;
    if (d < 1) return 'az önce'; if (d < 60) return Math.round(d) + ' dk önce'; if (d < 1440) return Math.round(d / 60) + ' saat önce'; if (d < 1440 * 7) return Math.round(d / 1440) + ' gün önce';
    return new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  // Açılış özeti: durum sayıları ve ilgilenilmesi gereken projeler
  function kuIsler(tum) {
    var L = [];
    tum.forEach(function (p) {
      if (p.ornek || p.durum === 'İptal') return;
      var d = asamaDurum(p.t), bt = trTarih(p.t.basvuruTarihi), gun = bt ? Math.floor((Date.now() - bt) / 864e5) : null;
      var ht = trTarih(p.t.hatirlat), bug = new Date(); bug.setHours(0, 0, 0, 0);
      if (ht && ht <= bug && p.durum !== 'Onaylandı') L.push({ p: p, s: 0, c: 'bad', m: 'Hatırlatma' + (ht < bug ? ' (geçti)' : ' (bugün)') + ': ' + (p.t.hatirlatNot || p.t.hatirlat) });
      if (p.durum === 'Ret / revizyon') L.push({ p: p, s: 0, c: 'bad', m: 'Düzeltme bekliyor' + (p.t.rev ? ' (REV. ' + p.t.rev + ')' : '') });
      else if (p.durum === 'SEDAŞ\'ta' && gun != null && gun >= 10) L.push({ p: p, s: 1, c: 'warn', m: gun + ' gündür SEDAŞ\'ta' });
      if (d.teslim.ok && !d.odeme.ok) L.push({ p: p, s: 2, c: 'warn', m: 'Ödeme alınmadı' });
      if (p.durum === 'Hazırlanıyor' && !p.aktif && p.guncelleme && Date.now() - p.guncelleme > 14 * 864e5) L.push({ p: p, s: 3, c: 'info', m: Math.floor((Date.now() - p.guncelleme) / 864e5) + ' gündür bekliyor' });
    });
    return L.sort(function (a, b) { return a.s - b.s || b.p.guncelleme - a.p.guncelleme; }).slice(0, 8);
  }
  function kuPano(tum, say) {
    var gercek = tum.filter(function (p) { return !p.ornek; }); if (!gercek.length) return '';
    var kut = [['Hazırlanıyor', 'Hazırlanan', ''], ['SEDAŞ\'ta', 'SEDAŞ\'ta bekleyen', 'warn'], ['Ret / revizyon', 'Düzeltme isteyen', 'bad'], ['Onaylandı', 'Onaylanan', 'ok']];
    var isler = kuIsler(tum);
    return '<div class="pano"><div class="pano-say">' + kut.map(function (q) {
      var n = say[q[0]] || 0;
      return '<button type="button" class="pano-kut' + (n && q[2] ? ' ' + q[2] : '') + '" data-act="kuDurum" data-d="' + esc(q[0]) + '"><b>' + n + '</b><span>' + q[1] + '</span></button>';
    }).join('') + '</div><section class="panel pano-is"><h3>İlgilenmeniz gerekenler</h3>' +
      (isler.length ? '<ul>' + isler.map(function (x) { return '<li><button type="button" data-act="kuAc" data-id="' + esc(x.p.id) + '"><i class="nok ' + x.c + '"></i><span class="pi-ad">' + esc(x.p.ad) + '</span><span class="pi-m">' + esc(x.m) + '</span><span class="pi-ok" aria-hidden="true">→</span></button></li>'; }).join('') + '</ul>'
        : '<p class="note" style="margin:0">Bekleyen iş yok.</p>') + '</section></div>';
  }
  function miniCubuk(g) {   // abone güçleri: karttaki küçük çubuk grafik
    g = (g || []).filter(function (v) { return v > 0; }); if (g.length < 2) return '';
    var n = Math.min(g.length, 24), mx = Math.max.apply(null, g), w = 100 / Math.max(n, 14), h = '';
    for (var i = 0; i < n; i++) { var y = Math.max(2, 22 * g[i] / mx); h += '<rect x="' + (i * w + w * 0.15).toFixed(2) + '" y="' + (24 - y).toFixed(1) + '" width="' + (w * 0.7).toFixed(2) + '" height="' + y.toFixed(1) + '" rx="0.8"/>'; }
    return '<svg class="ku-mini" viewBox="0 0 100 24" preserveAspectRatio="none" role="img" aria-label="Abone kurulu güçleri">' + h + '</svg>';
  }
  function renderKutuphane() {
    S.ku = S.ku || { ara: '', tur: '', durum: '', sira: 'yeni' };
    var tum = kuOzet(), say = {};
    tum.forEach(function (q) { say[q.durum] = (say[q.durum] || 0) + 1; });
    var h = '<h2>Proje kütüphanesi</h2><p class="lead">Tüm projeleriniz: arayın, açın ya da benzerinden yeni proje başlatın.</p>' +
      kuPano(tum, say) +
      '<div class="ku-arac"><input id="kuAra" type="search" placeholder="Proje, yapı sahibi, ilçe, ada/parsel ara…" value="' + esc(S.ku.ara) + '" autocomplete="off" aria-label="Projelerde ara">' +
      '<select data-ku="tur" aria-label="Proje türü"><option value="">Tüm türler</option>' + ['Yeni abonelik', 'Güç artışı', H.AGB_TUR, H.SNT_TUR].map(function (t) { return '<option' + (S.ku.tur === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>' +
      '<select data-ku="sira" aria-label="Sıralama"><option value="yeni"' + (S.ku.sira === 'yeni' ? ' selected' : '') + '>Son güncellenen</option><option value="ad"' + (S.ku.sira === 'ad' ? ' selected' : '') + '>Ada göre (A-Z)</option><option value="abone"' + (S.ku.sira === 'abone' ? ' selected' : '') + '>Abone sayısı</option></select>' +
      '<button class="btn pri" type="button" data-act="kuYeni">+ Yeni proje</button><button class="btn ikincil" type="button" data-act="kuYeniAg">+ AG bağlantı hattı</button></div>' +
      '<div class="ku-filtre" role="group" aria-label="Duruma göre süz">' + [''].concat(DURUMLAR).map(function (d) {
        var n = d ? (say[d] || 0) : tum.length;
        return '<button type="button" class="ku-chip" data-act="kuDurum" data-d="' + esc(d) + '" aria-pressed="' + String(S.ku.durum === d) + '">' + esc(d || 'Tümü') + ' <b>' + n + '</b></button>';
      }).join('') + '</div><div id="kuListe" class="ku-grid"></div>';
    h += '<div id="kuDepo">' + kuDepoHtml() + '</div>';
    main.innerHTML = h;
    kuListe(); kuDepoDoldur();
  }
  // ---------------------------------------------------------------- depolama, sürümler, çöp kutusu, bozuk kayıtlar (05_depo.js)
  function kbBoyut(b) { return b == null ? '—' : b >= 1048576 ? sayi(b / 1048576, 1) + ' MB' : sayi(b / 1024, 0) + ' KB'; }
  function kuDepoHtml() {
    var ids = Object.keys(S.projeler || {}).filter(function (id) { return !S.projeler[id].bos && !S.projeler[id].gecici; });
    var bozuk = ids.filter(function (id) { return S.projeler[id].bozuk; });
    var top = ids.reduce(function (a, id) { return a + (S.projeler[id].boyut || 0); }, 0), mimN = Object.keys(S.mimari || {}).length;
    var mimB = Object.keys(S.mimari || {}).reduce(function (a, k) { return a + (S.mimari[k] ? JSON.stringify(S.mimari[k]).length : 0); }, 0);
    var mod = S.depo === 'db' ? 'claude.ai hesabınızın veritabanı' : S.yerelIdb ? 'bu tarayıcı (IndexedDB)' : 'bu tarayıcı (localStorage, ≈ 5 MB sınırlı)';
    var h = '<section class="panel" style="margin-top:22px"><h3>Depolama ve yedekler</h3>' +
      '<p class="note" style="margin:0 0 8px">Kayıt yeri: <b>' + mod + '</b>. Projeler: ' + ids.length + ' (' + kbBoyut(top) + '), mimari çizimler ayrı belgelerde: ' + mimN + ' (' + kbBoyut(mimB) + '). <span id="kuDepoKota"></span></p>' +
      (S.depo === 'db' ? '<p class="note" style="margin:0 0 8px">Hesap veritabanında bir belge en çok 256 KiB olabilir: büyük proje ve çizimler kendiliğinden sıkıştırılır, gerekirse parçalara bölünür; okurken birleştirilip özetle denetlenir.</p>' : '');
    if (bozuk.length) h += '<div class="banner warn" style="margin:0 0 8px"><b>Okunamayan kayıt:</b> ' + bozuk.map(function (id) { return esc(S.projeler[id].ad || id) + ' (' + esc(S.projeler[id].bozuk) + ') <button type="button" class="btn sm" data-act="kuSurumGoster" data-id="' + esc(id) + '">Sürümlerini göster</button>'; }).join(' · ') + '</div>';
    var buyuk = ids.slice().sort(function (a, b) { return (S.projeler[b].boyut || 0) - (S.projeler[a].boyut || 0); }).slice(0, 5).filter(function (id) { return S.projeler[id].boyut; });
    if (buyuk.length) h += '<details><summary class="note">En büyük kayıtlar</summary><div class="scroll"><table><thead><tr><th>Proje</th><th class="n">Boyut</th><th>Saklama</th></tr></thead><tbody>' + buyuk.map(function (id) { var k = S.projeler[id]; return '<tr><td>' + esc(k.ad || id) + '</td><td class="n">' + kbBoyut(k.boyut) + '</td><td>' + esc(k.sikistirma || (k.boyut > 245760 ? 'sıkıştırılacak' : 'düz')) + '</td></tr>'; }).join('') + '</tbody></table></div></details>';
    h += '<div class="row" style="flex-wrap:wrap;gap:6px;margin:10px 0"><button type="button" class="btn sm pri" data-act="tumYedek">Tüm projeleri yedekle (mimari dahil)</button><button type="button" class="btn sm" data-act="jsonYukle">Yedekten / dosyadan geri yükle</button>' +
      (S.P && !S.P.ornek && S.aktif && S.projeler[S.aktif] ? '<button type="button" class="btn sm" data-act="kuSurumGoster" data-id="' + esc(S.aktif) + '">Açık projenin sürüm geçmişi</button><button type="button" class="btn sm" data-act="kuSurumAl">Şimdi sürüm al</button>' : '') + '</div>';
    if (S.kuSurum) {
      var ks = S.kuSurum, ad = (S.projeler[ks.id] || {}).ad || ks.id;
      h += '<h4 style="margin:12px 0 6px">Sürüm geçmişi: ' + esc(ad) + '</h4>';
      if (ks.yukleniyor) h += '<p class="note">Yükleniyor…</p>';
      else if (!ks.l.length) h += '<p class="note">Bu projenin kayıtlı sürümü yok. Sürümler en çok 10 dakikada bir, ayrıca geri yüklemeden önce kendiliğinden alınır (en çok 30).</p>';
      else h += '<div class="scroll"><table><thead><tr><th>Zaman</th><th>Neden</th><th class="n">Boyut</th><th></th></tr></thead><tbody>' + ks.l.map(function (k) { return '<tr><td>' + esc(new Date(k.t).toLocaleString('tr-TR')) + '</td><td>' + esc(k.neden || '') + '</td><td class="n">' + kbBoyut(k.boyut) + '</td><td><button type="button" class="btn sm" data-act="kuSurumGeri" data-id="' + esc(ks.id) + '" data-t="' + k.t + '">Geri yükle</button> <button type="button" class="btn sm ikincil" data-act="kuSurumIndir" data-id="' + esc(ks.id) + '" data-t="' + k.t + '">İndir</button></td></tr>'; }).join('') + '</tbody></table></div>';
    }
    var cop = (S.cop || []).slice().sort(function (a, b) { return (b.silinme || 0) - (a.silinme || 0); });
    h += '<h4 style="margin:14px 0 6px">Çöp kutusu (' + cop.length + ')</h4>' + (cop.length ? '<div class="scroll"><table><thead><tr><th>Proje</th><th>Silinme</th><th class="n">Boyut</th><th></th></tr></thead><tbody>' + cop.map(function (c) { return '<tr><td>' + esc(c.ad || c.id) + '</td><td>' + esc(c.silinme ? new Date(c.silinme).toLocaleDateString('tr-TR') : '') + '</td><td class="n">' + kbBoyut(c.boyut) + '</td><td><button type="button" class="btn sm" data-act="kuCopGeri" data-id="' + esc(c.id) + '">Geri al</button></td></tr>'; }).join('') + '</tbody></table></div><p class="note" style="margin:6px 0 0">Silinen projeler 30 gün sonra kalıcı silinir.</p>' : '<p class="note" style="margin:0">Boş.</p>');
    return h + '</section>';
  }
  function kuDepoDoldur() {
    var el = $('#kuDepoKota'); if (!el || S.depo === 'db') return;
    depoTahmin().then(function (e) { if (!e || !el.isConnected) return; el.textContent = 'Tarayıcı deposu: ' + kbBoyut(e.usage) + ' / ' + kbBoyut(e.quota) + ' kullanılıyor.'; });
  }
  function kuDepoYenile() { var d = $('#kuDepo'); if (d) { d.innerHTML = kuDepoHtml(); kuDepoDoldur(); } }
  function kuListe() {
    var el = $('#kuListe'); if (!el) return;
    var a = S.ku, q = a.ara.trim().toLocaleLowerCase('tr');
    var l = kuOzet().filter(function (p) {
      if (a.tur && p.tur !== a.tur) return false;
      if (a.durum && p.durum !== a.durum) return false;
      return !q || [p.ad, p.musteri, p.yer, p.parsel].join(' ').toLocaleLowerCase('tr').indexOf(q) >= 0;
    });
    l.sort(a.sira === 'ad' ? function (x, y) { return x.ad.localeCompare(y.ad, 'tr'); } : a.sira === 'abone' ? function (x, y) { return (y.abone + y.mevcut) - (x.abone + x.mevcut); } : function (x, y) { return (y.aktif - x.aktif) || (y.guncelleme - x.guncelleme); });
    var dc = { 'Onaylandı': 'ok', 'Ret / revizyon': 'bad', 'SEDAŞ\'ta': 'warn', 'İptal': '' };
    el.innerHTML = l.length ? l.map(function (p) {
      return '<article class="ku-kart' + (p.aktif ? ' aktif' : '') + '">' +
        '<button type="button" class="ku-ac" data-act="kuAc" data-id="' + esc(p.id) + '" aria-label="' + esc(p.ad) + ' projesini aç"></button>' +
        '<div class="ku-ust"><span class="chip ' + (dc[p.durum] || 'info') + '">' + esc(p.durum) + '</span><span class="ku-tur">' + esc(p.tur) + '</span>' + (p.aktif ? '<span class="ku-acik">açık</span>' : '') + '</div>' +
        '<h4>' + esc(p.ad) + '</h4>' +
        '<div class="ku-asama" title="İş aşaması: ' + esc(p.asama.metin) + '"><span class="hazir-bar"><i style="width:' + (100 * p.asama.yap / p.asama.top) + '%"></i></span><span class="note">' + p.asama.yap + '/' + p.asama.top + ' · ' + esc(p.asama.metin) + '</span></div>' +
        '<p class="ku-alt">' + esc(p.musteri || 'Yapı sahibi girilmedi') + '</p>' +
        miniCubuk(p.abG) +
        '<p class="ku-yer">' + esc([p.yer, p.parsel].filter(Boolean).join(' · ') || 'Konum girilmedi') + '</p>' +
        '<div class="ku-say"><span><b>' + p.abone + '</b> abone' + (p.mevcut ? ' + ' + p.mevcut + ' mevcut' : '') + '</span>' + (p.kurulu ? '<span><b>' + sayi(p.kurulu / 1000, 1) + '</b> kW</span>' : '') + '<span class="ku-zaman">' + esc(zamanTr(p.guncelleme)) + '</span></div>' +
        '<div class="ku-islem"><button class="btn sm" type="button" data-act="kuAc" data-id="' + esc(p.id) + '">Aç</button><button class="btn sm ikincil" type="button" data-act="kuBenzer" data-id="' + esc(p.id) + '">Benzerinden başla</button>' +
          (S.kuSilId === p.id ? '<button class="btn sm dan ku-sil" type="button" data-act="kuSilEvet" data-id="' + esc(p.id) + '">Silinsin mi? Evet</button><button class="btn sm ku-sil" type="button" data-act="kuSilVazgec">Vazgeç</button>'
            : '<button class="btn sm dan ku-sil" type="button" data-act="kuSil" data-id="' + esc(p.id) + '" title="Projeyi sil" aria-label="Projeyi sil">Sil</button>') + '</div>' +
        '</article>';
    }).join('') : '<div class="panel ku-bos bos-durum">' + BOS_SVG + '<p style="margin:0">' + (kuOzet().length ? 'Aramaya uyan proje yok.' : 'Henüz kayıtlı proje yok. "+ Yeni proje" ile başlayın.') + '</p>' + (kuOzet().length ? '' : '<p style="margin:10px 0 0"><button class="btn sm" type="button" data-act="kuOrnek">Örnek projeyi ekle</button></p>') + '</div>';
  }
  function kuBenzer(id) {   // yapı ve abone düzenini korur; ada/parsel, yapı sahibi, başvuru ve takip bilgilerini boşaltır
    var k = S.projeler[id], p;
    if (id === S.aktif) p = klon(S.P); else { try { p = JSON.parse(k.veri); } catch (e) { toast('Proje okunamadı'); return; } }
    if (S.kirli) { clearTimeout(kayitZamanlayici); kaydet(); }
    var kaynak = p.ad || 'proje';
    p.id = yeniId(); delete p.ornek;
    p.ad = ''; p.musteri = ''; p.mahalle = ''; p.ada = ''; p.parsel = '';
    p.bilgi = p.bilgi || {};
    ['projeNo', 'tarih', 'cadde', 'sokak', 'kapiNo', 'pafta', 'vergiDairesi', 'vergiNo', 'bedel', 'baslik', 'mevcutSayi', 'mevcutGuc'].forEach(function (f) { delete p.bilgi[f]; });
    p.sedas = {}; p.takip = {};
    if (p.yildirim) { delete p.yildirim.L; delete p.yildirim.W; delete p.yildirim.H; }
    p.benzerKaynak = kaynak;
    S.P = p; S.aktif = p.id; S.abSec = 0; S.sekme = 'proje'; hesapla(); kaydet(); render(); window.scrollTo(0, 0);
    toast('"' + kaynak + '" düzeninden yeni proje başlatıldı; proje adını ve ada/parseli girin');
    setTimeout(function () { var f = $('#f-ad'); if (f) f.focus(); }, 0);
  }
  function tumProjeler() {
    return Object.keys(S.projeler).map(function (id) {
      var k = S.projeler[id], p = null;
      if (id === S.aktif) p = S.P; else { try { p = k.veri ? JSON.parse(k.veri) : null; } catch (e) { p = null; } }
      return { id: id, ad: (p && p.ad) || k.ad || 'Adsız proje', t: (p && p.takip) || {}, guncelleme: k.guncelleme || 0, gecici: k.gecici };
    }).filter(function (q) { return !q.gecici; });
  }

  // İş aşamaları: hazırlandı → ödeme → SEDAŞ'a teslim → (düzeltme) → onay
  var ASAMALAR = [['hazir', 'Proje hazırlandı'], ['odeme', 'Ücret / ödeme alındı'], ['teslim', 'SEDAŞ\'a teslim edildi (başvuru)'], ['duzeltme', 'Düzeltme istendi'], ['onay', 'Onaylandı']];
  function asamaDurum(t) {
    t = t || {}; var a = t.asamalar || {}, ol = t.olaylar || [], var_ = function (tur) { return ol.some(function (o) { return o.tur === tur; }); };
    return {
      hazir: { ok: !!a.hazir, tarih: a.hazir || '' }, odeme: { ok: !!a.odeme, tarih: a.odeme || '' },
      teslim: { ok: !!t.basvuruTarihi || var_('basvuru'), tarih: t.basvuruTarihi || '' }, duzeltme: { ok: (t.rev || 0) > 0, tarih: t.revTarih || '', n: t.rev || 0 },
      onay: { ok: t.durum === 'Onaylandı' || !!t.onayTarihi || var_('onay'), tarih: t.onayTarihi || '' } };
  }
  function asamaOzet(t) {   // kart ve tablo için: tamamlanan/4 ve bir sonraki adım
    var d = asamaDurum(t), zorunlu = ['hazir', 'odeme', 'teslim', 'onay'], yap = zorunlu.filter(function (k) { return d[k].ok; }).length;
    var sonraki = zorunlu.filter(function (k) { return !d[k].ok; })[0], ad = { hazir: 'Proje hazırlanacak', odeme: 'Ödeme bekleniyor', teslim: 'SEDAŞ\'a teslim edilecek', onay: 'Onay bekleniyor' };
    var drm = (t || {}).durum;
    return { yap: yap, top: 4, metin: drm === 'İptal' ? 'İptal edildi' : drm === 'Ret / revizyon' ? 'Düzeltme bekleniyor' : !sonraki ? 'Tamamlandı' : ad[sonraki] };
  }
  function olayEkle(tur, tarih, metin) {
    var P = S.P, tk = P.takip = P.takip || {}; tarih = tarih || bugunTr(); metin = metin || '';
    (tk.olaylar = tk.olaylar || []).push({ tur: tur, tarih: tarih, metin: metin });
    if (tur === 'basvuru') { tk.durum = 'SEDAŞ\'ta'; if (!tk.basvuruTarihi) tk.basvuruTarihi = tarih; anlikAl((tk.rev ? 'REV. ' + tk.rev + ' gönderimi' : 'İlk başvuru') + ' ' + tarih); tk.anlikSec = null; }
    else if (tur === 'onay') { tk.durum = 'Onaylandı'; tk.onayTarihi = tarih; }
    else if (tur === 'ret') {
      tk.durum = 'Ret / revizyon'; tk.rev = (tk.rev || 0) + 1; tk.revTarih = tarih;
      var rl = S.M.retNedenleri = S.M.retNedenleri || [];
      metin.split(/\r?\n/).map(function (x) { return x.replace(/^[-•*\d.)\s]+/, '').trim(); }).filter(Boolean).forEach(function (x) { if (rl.indexOf(x) < 0) rl.push(x); });
      muellifKaydetPlanla();
    }
  }
  function asamaPanel(t) {
    var d = asamaDurum(t), o = asamaOzet(t);
    var h = '<p class="tp-alt">İş aşamaları <span class="note" style="font-weight:400">· ' + o.yap + '/' + o.top + ' · ' + esc(o.metin) + '</span></p><span class="hazir-bar" style="display:block"><i style="width:' + (100 * o.yap / o.top) + '%"></i></span><div class="asamalar">';
    ASAMALAR.forEach(function (q) {
      var k = q[0], x = d[k];
      if (k === 'duzeltme') { h += '<div class="asama' + (x.ok ? ' ok' : '') + '"><span class="as-ad">' + esc(q[1]) + '</span><span class="note as-not">' + (x.ok ? x.n + ' kez' + (x.tarih ? ' · son: ' + esc(x.tarih) : '') : 'yok') + '</span></div>'; return; }
      var kilit = (k === 'teslim' || k === 'onay');   // bu ikisi olay kaydıyla işlenir (durum, anlık hesap ve revizyon bağlantısı)
      h += '<div class="asama' + (x.ok ? ' ok' : '') + '"><label class="as-ad"><input type="checkbox" data-act="asamaIsaret" data-k="' + k + '"' + (x.ok ? ' checked' : '') + (kilit && x.ok ? ' disabled title="Silmek için aşağıdaki kayıt listesinden ilgili kaydı silin"' : '') + '> ' + esc(q[1]) + '</label>' +
        (kilit ? '<span class="note as-not">' + esc(x.tarih || (x.ok ? '' : '—')) + '</span>' : '<input class="as-tarih" data-bind="takip.asamalar.' + k + '" value="' + esc(x.tarih) + '" placeholder="gg.aa.yyyy" aria-label="' + esc(q[1]) + ' tarihi" autocomplete="off">') + '</div>';
    });
    return h + '</div>';
  }
  // v186: başvuru evrakları: portal formlarındaki belge kutuları (ZORUNLU olanlar işaretli). Hangi belgenin hazır olduğu projede saklanır; eksik zorunlular teslim öncesi kontrole girer.
  var EVRAK_FORM = {
    dijital: ['Dijital Onaylı Proje formu', [['proje', 'Proje dosyası (PDF)', 1], ['yetki', 'Yetkilendirme belgesi', 1], ['mimari', 'Mimari proje (varsa)', 0], ['tapu', 'Tapu belgesi', 0], ['emEvrak', 'Enerji müsaadesi evrağı', 0], ['diger', 'Diğer belgeler', 0]]],
    em: ['Enerji Müsaadesi formu', [['dilekce', 'Dilekçe (talep dilekçesi)', 1], ['tapu', 'Tapu belgesi', 0], ['ruhsat', 'Ruhsat / yapı kullanım izni', 0], ['kapak', 'Proje kapağı', 0], ['proje', 'Proje dosyası (varsa)', 0], ['vekalet', 'Vekâletname / taahhütname / muvafakat', 0], ['sozlesme', 'İş sözleşmesi', 0], ['diger', 'Diğer dosyalar', 0]]],
    agb: ['AG Bağlantı Hattı Kabul talebi', [['em', 'Enerji müsaadesi belgesi', 1], ['bhProje', 'Onaylı bağlantı hattı projesi belgesi', 1], ['icTes', 'Onaylı iç tesisat projesi belgesi', 0], ['vekalet', 'Vekâlet belgeleri', 0], ['kazi', 'Kazı izin evrağı', 0], ['video', 'Video', 0], ['foto1', 'Bağlantı hattı fotoğrafı 1 (direkten kablo iniş)', 1], ['foto2', 'Bağlantı hattı fotoğrafı 2 (kablo kanalı)', 1], ['foto3', 'Bağlantı hattı fotoğrafı 3 (diğer)', 1]]]
  };
  function evrakFormAdi() { var t = (S.P && S.P.takip) || {}; return EVRAK_FORM[t.evrakForm] ? t.evrakForm : (S.P && S.P.tur === H.AGB_TUR ? 'agb' : 'dijital'); }
  function evrakDurum() {
    var f = EVRAK_FORM[evrakFormAdi()], iz = ((S.P.takip || {}).evrak || {})[evrakFormAdi()] || {}, L = f[1];
    var tam = L.filter(function (q) { return iz[q[0]]; }), eksZ = L.filter(function (q) { return q[2] && !iz[q[0]]; });
    return { ad: f[0], liste: L, iz: iz, tam: tam.length, toplam: L.length, eksikZorunlu: eksZ.map(function (q) { return q[1]; }) };
  }
  function evrakPanel() {
    var d = evrakDurum();
    return '<section class="panel" style="margin-top:16px"><h3>Başvuru evrakları</h3><p class="note" style="margin:0 0 10px">Portala yüklenecek belgeler hazır mı? Zorunlu olanlar işaretlidir; eksikler teslim öncesi kontrolde görünür.</p>' +
      '<div class="fields">' + alan('Başvuru formu', 'takip.evrakForm', { secenek: [['', 'Otomatik (proje türüne göre)'], ['dijital', EVRAK_FORM.dijital[0]], ['em', EVRAK_FORM.em[0]], ['agb', EVRAK_FORM.agb[0]]] }) + '</div>' +
      '<div class="stack" style="gap:6px;margin-top:8px">' + d.liste.map(function (q) {
        return '<label class="kontrol-madde"><input type="checkbox" data-act="evrakIsaret" data-k="' + q[0] + '"' + (d.iz[q[0]] ? ' checked' : '') + '><span>' + esc(q[1]) + (q[2] ? ' <span class="chip bad" style="margin-left:6px">zorunlu</span>' : '') + '</span></label>';
      }).join('') + '</div>' +
      '<p class="note" style="margin:10px 0 0"><b>' + d.tam + '/' + d.toplam + '</b> belge hazır' + (d.eksikZorunlu.length ? ' · <span class="tm-bad">eksik zorunlu: ' + esc(d.eksikZorunlu.join(', ')) + '</span>' : ' · zorunlu belgelerin hepsi hazır') + '</p></section>';
  }
  function renderTakip() {
    var P = S.P, t = P.takip = P.takip || {}, M = S.M, ret = M.retNedenleri || [];
    var h = '<h2>Başvuru takibi</h2><p class="lead">Projelerin SEDAŞ süreci: başvuru, ret ve onay kayıtları. Ret nedenleri biriktirilir ve sonraki projelerde gönderim öncesi kontrol listesine eklenir.</p>';
    // tüm projeler
    var tp = tumProjeler(), say = {};
    DURUMLAR.forEach(function (d) { say[d] = 0; }); tp.forEach(function (q) { say[q.t.durum || 'Hazırlanıyor'] = (say[q.t.durum || 'Hazırlanıyor'] || 0) + 1; });
    h += '<div class="kpis" style="margin-bottom:16px">' + DURUMLAR.slice(0, 4).map(function (d) { return '<div class="kpi"><b>' + esc(d) + '</b><span>' + say[d] + '</span></div>'; }).join('') + '</div>';
    h += '<div class="grid2"><div class="stack">';
    h += '<section class="panel"><h3>Bu proje: ' + esc(P.ad || 'Adsız proje') + '</h3><div class="fields">' +
      alan('Durum', 'takip.durum', { secenek: DURUMLAR }) + alan('Başvuru no', 'takip.basvuruNo') + alan('Başvuru tarihi', 'takip.basvuruTarihi', { ph: 'gg.aa.yyyy' }) + alan('Onay tarihi', 'takip.onayTarihi', { ph: 'gg.aa.yyyy' }) + alan('Hatırlatma tarihi', 'takip.hatirlat', { ph: 'gg.aa.yyyy' }) + alan('Hatırlatma notu', 'takip.hatirlatNot', { ph: 'ör. SEDAŞ\'ı ara' }) + '</div>' +
      (t.rev ? '<p class="note" style="margin:10px 0 0">Revizyon sayısı: <b>' + t.rev + '</b> · kapakta "REV. ' + t.rev + '" olarak yazılır.</p>' : '') +
      asamaPanel(t) +
      '<p class="tp-alt">Kayıt ekle</p><div class="fields"><div class="f"><label for="olTur">Olay</label><select id="olTur">' + OLAY.map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>'; }).join('') + '</select></div>' +
      '<div class="f"><label for="olTarih">Tarih</label><input id="olTarih" value="' + esc(bugunTr()) + '"></div></div>' +
      '<div class="f" style="margin-top:10px"><label for="olMetin">Açıklama / ret nedenleri</label><textarea id="olMetin" rows="3" placeholder="Ret ise her nedeni ayrı satıra yazın; sonraki projelerde kontrol listesine eklenir."></textarea></div>' +
      '<div class="row" style="margin-top:8px"><button class="btn pri" data-act="olEkle" type="button">Kaydı ekle</button></div>';
    var ol = (t.olaylar || []).slice().reverse();
    h += ol.length ? '<div class="olaylar">' + ol.map(function (o, k) {
      var gi = (t.olaylar.length - 1 - k), lab = (OLAY.filter(function (q) { return q[0] === o.tur; })[0] || ['', o.tur])[1];
      return '<div class="olay ' + esc(o.tur) + '"><div class="row"><b>' + esc(lab) + '</b><span class="note">' + esc(o.tarih || '') + '</span><span class="spacer"></span><button class="icon del" data-act="olSil" data-i="' + gi + '" type="button" aria-label="Kaydı sil">×</button></div>' +
        (o.metin ? '<div class="note" style="white-space:pre-line">' + esc(o.metin) + '</div>' : '') + '</div>';
    }).join('') + '</div>' : '<p class="note" style="margin-top:12px">Henüz kayıt yok.</p>';
    h += '</section>' + evrakPanel() + revPanel() + dokPanel() + '</div><div class="stack">';
    // gönderim öncesi kontrol
    var kt = t.kontrol || {}, isaretsiz = ret.filter(function (r) { return !kt[r]; }).length;
    h += '<section class="panel"><h3>Gönderim öncesi kontrol (geçmiş ret nedenleri)</h3>' +
      (ret.length ? '<p class="note" style="margin:0 0 10px">Önceki projelerde SEDAŞ\'ın ret gerekçeleri. Bu projede kontrol ettiklerinizi işaretleyin' + (isaretsiz ? ' · <b>' + isaretsiz + ' madde işaretsiz</b>' : ' · hepsi işaretli') + '.</p>' +
        '<div class="stack" style="gap:6px">' + ret.map(function (r, i) {
          return '<label class="kontrol-madde"><input type="checkbox" data-act="retIsaret" data-i="' + i + '"' + (kt[r] ? ' checked' : '') + '><span>' + esc(r) + '</span><button class="icon del" data-act="retSil" data-i="' + i + '" type="button" aria-label="Listeden çıkar" title="Listeden çıkar">×</button></label>';
        }).join('') + '</div>' : '<p class="note" style="margin:0">Henüz ret nedeni yok. Bir projeye "Ret / revizyon istendi" kaydı eklediğinizde nedenler buraya gelir.</p>') + '</section>';
    // tüm projeler listesi
    var gun = function (q) { var d = trTarih(q.t.basvuruTarihi); return d && (q.t.durum === 'SEDAŞ\'ta') ? Math.floor((Date.now() - d) / 864e5) : null; };
    h += '<section class="panel"><div class="row" style="margin-bottom:8px"><h3 style="margin:0;flex:1">Tüm projeler</h3><button class="btn sm" data-act="gelirXlsx" type="button" title="Proje bedelleri ve ödeme durumu; gelir-gider tablonuza aktarmak için">Gelir listesi (Excel)</button></div><div class="scroll"><table><thead><tr><th>Proje</th><th>Durum</th><th>Aşama</th><th>Başvuru</th><th class="n">Bekleme (gün)</th><th>Son kayıt</th></tr></thead><tbody>' +
      tp.sort(function (a, b) { return b.guncelleme - a.guncelleme; }).map(function (q) {
        var son = (q.t.olaylar || [])[(q.t.olaylar || []).length - 1], g = gun(q);
        return '<tr' + (q.id === S.aktif ? ' class="top"' : '') + '><td><button class="btn sm" data-act="projeGit" data-id="' + esc(q.id) + '" type="button" style="text-align:left">' + esc(q.ad) + '</button></td><td>' + durumChip(q.t.durum) + '</td><td class="note">' + (function (z) { return z.yap + '/' + z.top + ' · ' + esc(z.metin); })(asamaOzet(q.t)) + '</td><td>' + esc(q.t.basvuruTarihi || '—') +
          '</td><td class="n">' + (g == null ? '—' : g) + '</td><td class="note">' + (son ? esc(son.tarih + ' · ' + ((OLAY.filter(function (x) { return x[0] === son.tur; })[0] || ['', son.tur])[1])) : '—') + '</td></tr>';
      }).join('') + '</tbody></table></div></section>';
    h += '</div></div>';
    main.innerHTML = h; dokPanelYaz(); dokYenile();   // v157
  }
  // ------------------------------------------------------------ REVİZYON KARŞILAŞTIRMASI
  // Başvuru kaydı eklenince (ya da elle) projenin hesap özeti saklanır; ret sonrası düzeltmelerle güncel hal karşılaştırılır.
  function anlikOzet() {
    var R = S.R, a = R.ana, tp = R.toprak, P = S.P;
    var hatYaz = function (r) { return r.hatlar.map(function (x, j) { return { ac: hatAciklama(r, j) || '', adet: x.adet == null ? '' : String(x.adet), guc: Math.round(x.guc || 0), sig: x.sigorta ? (x.faz === 'RST' ? '3x' : '') + x.sigorta : '', faz: x.faz === 'RST' ? 'RST' : '' }; }); };
    return { kurulu: Math.round(R.toplamKurulu), talep: Math.round(R.toplamTalep), abone: R.icmal.length,
      ana: { sig: a.sigortaVar ? a.sigortaYazi : '—', kablo: a.beslemeVar ? a.kabloYazi : '—', L: a.beslemeVar ? Math.round(a.L) : '', du: a.beslemeVar && a.du != null ? +a.du.toFixed(2) : '', kar: a.kar || '' },
      re: tp.girildi ? +tp.Re.toFixed(2) : '', komp: R.komp.P ? +(+R.komp.Qk || 0).toFixed(1) : '', ayd: R.aydin.tamam.length ? R.aydin.n + ' armatür / ' + Math.round(R.aydin.P) + ' W' : '',
      ab: R.icmal.map(function (o, i) {
        var r = o.mevcut ? null : R.aboneler[i];
        return { ad: o.ad, cins: o.cins, kurulu: Math.round(o.kurulu), talep: Math.round(o.talep), sig: o.sigortaYazi || '', kablo: o.kabloYazi || '', L: o.L != null ? Math.round(o.L) : '', du: o.kumulatif != null ? +o.kumulatif.toFixed(2) : '',
          sayac: o.sayacTipi || '', hat: r ? hatYaz(r) : null };
      }), tp: tpAnlik() };
  }
  // v156: tesisat planlarının özeti (revizyonda plan değişikliklerini ve etkilenen paftaları bulmak için)
  function tpAnlik() {
    var K = window.TuelsanKat, t = (S.P.tplan || {}).planlar || []; if (!K) return [];
    return t.map(function (pl) {
      var say = {}; (pl.semboller || []).forEach(function (q) { var T0 = K.TUR[q.t]; if (T0) say[T0.ad] = (say[T0.ad] || 0) + 1; });
      var L = []; try { L = K.linyeler(pl, {}, tpMimari(pl)).filter(function (l) { return l.tur !== 'bos'; }); } catch (e) { }
      return { id: pl.id, ad: pl.ad || '', say: say, linye: L.length, boy: Math.round(L.reduce(function (a, l) { return a + (+l.L || 0); }, 0)), pano: pl.pano ? Math.round(pl.pano.x * 10) / 10 + ',' + Math.round(pl.pano.y * 10) / 10 : '', zayif: (pl.semboller || []).filter(function (q) { return (K.TUR[q.t] || {}).g === 'zayif'; }).length };
    });
  }
  function anlikAl(etiket) {
    var t = S.P.takip = S.P.takip || {}, L = t.anliklar = t.anliklar || [];
    L.push({ tarih: new Date().toLocaleString('tr-TR'), etiket: etiket, rev: t.rev || 0, oz: anlikOzet() });
    if (L.length > 10) L.splice(0, L.length - 10);
  }
  function farklar(e, y) {
    var F = [], ek = function (g, k, a2, b2) { if (String(a2) !== String(b2)) F.push({ grup: g, konu: k, once: a2 === '' || a2 == null ? '—' : String(a2), sonra: b2 === '' || b2 == null ? '—' : String(b2) }); };
    var w = function (v2) { return v2 === '' || v2 == null ? '' : sayi(v2) + ' W'; }, yz = function (v2) { return v2 === '' || v2 == null ? '' : '%' + sayi(v2, 2); };
    ek('Genel', 'Toplam kurulu güç', w(e.kurulu), w(y.kurulu)); ek('Genel', 'Toplam talep gücü', w(e.talep), w(y.talep)); ek('Genel', 'Abone sayısı', e.abone, y.abone);
    ek('Ana besleme', 'Ana sigorta', e.ana.sig, y.ana.sig); ek('Ana besleme', 'Ana besleme kablosu', e.ana.kablo, y.ana.kablo); ek('Ana besleme', 'Ana besleme mesafesi', e.ana.L === '' ? '' : e.ana.L + ' m', y.ana.L === '' ? '' : y.ana.L + ' m');
    ek('Ana besleme', 'Ana besleme gerilim düşümü', yz(e.ana.du), yz(y.ana.du)); ek('Ana besleme', 'Kaçak akım rölesi', e.ana.kar, y.ana.kar);
    ek('Hesaplar', 'Topraklama direnci Re', e.re === '' ? '' : sayi(e.re, 2) + ' Ω', y.re === '' ? '' : sayi(y.re, 2) + ' Ω'); ek('Hesaplar', 'Kompanzasyon', e.komp === '' ? '' : sayi(e.komp, 1) + ' kVAr', y.komp === '' ? '' : sayi(y.komp, 1) + ' kVAr');
    ek('Hesaplar', 'Aydınlatma hesabı', e.ayd, y.ayd);
    var harita = function (l) { var m = {}; l.forEach(function (q) { m[String(q.ad).toLocaleLowerCase('tr')] = q; }); return m; }, me = harita(e.ab), my = harita(y.ab);
    y.ab.forEach(function (q) { if (!me[String(q.ad).toLocaleLowerCase('tr')]) F.push({ grup: q.ad, konu: 'Abone eklendi', once: '—', sonra: q.cins + ' · ' + w(q.kurulu) }); });
    e.ab.forEach(function (q) { if (!my[String(q.ad).toLocaleLowerCase('tr')]) F.push({ grup: q.ad, konu: 'Abone çıkarıldı', once: q.cins + ' · ' + w(q.kurulu), sonra: '—' }); });
    y.ab.forEach(function (q) {
      var o = me[String(q.ad).toLocaleLowerCase('tr')]; if (!o) return;
      ek(q.ad, 'Abone cinsi', o.cins, q.cins); ek(q.ad, 'Kurulu güç', w(o.kurulu), w(q.kurulu)); ek(q.ad, 'Talep gücü', w(o.talep), w(q.talep)); ek(q.ad, 'Sigorta', o.sig, q.sig); ek(q.ad, 'Kolon kablosu', o.kablo, q.kablo);
      ek(q.ad, 'Kolon mesafesi', o.L === '' ? '' : o.L + ' m', q.L === '' ? '' : q.L + ' m'); ek(q.ad, 'Sayaç tipi', o.sayac, q.sayac); ek(q.ad, 'Toplam gerilim düşümü', yz(o.du), yz(q.du));
      if (o.hat && q.hat) {
        var n = Math.max(o.hat.length, q.hat.length), hy = function (h) { return h ? h.ac + ' · ' + (h.adet || '-') + ' sorti · ' + sayi(h.guc) + ' W · ' + (h.sig || '-') + ' A' + (h.faz ? ' · RST' : '') : ''; };
        for (var j = 0; j < n; j++) ek(q.ad, 'Linye ' + (j + 1), hy(o.hat[j]), hy(q.hat[j]));
      }
    });
    if (e.tp && y.tp) {   // v156: tesisat planları (eski anlıklarda yok)
      var pe = {}; e.tp.forEach(function (q) { pe[q.id] = q; });
      y.tp.forEach(function (q) { var o = pe[q.id], g = 'Plan: ' + (q.ad || ''); if (!o) { F.push({ grup: g, konu: 'Plan eklendi', once: '—', sonra: q.linye + ' linye', pafta: 'tp' }); return; }
        var ad = {}; Object.keys(o.say).concat(Object.keys(q.say)).forEach(function (k) { ad[k] = 1; });
        Object.keys(ad).forEach(function (k) { if ((o.say[k] || 0) !== (q.say[k] || 0)) F.push({ grup: g, konu: k + ' sayısı', once: String(o.say[k] || 0), sonra: String(q.say[k] || 0), pafta: 'tp' + (/zayıf|data|tv|dedektör|zil|diafon|kamera|panel|kutu/i.test(k) ? 'z' : '') }); });
        if (o.linye !== q.linye) F.push({ grup: g, konu: 'Linye sayısı', once: String(o.linye), sonra: String(q.linye), pafta: 'tp' });
        if (Math.abs(o.boy - q.boy) >= 1) F.push({ grup: g, konu: 'Linye toplam boyu', once: o.boy + ' m', sonra: q.boy + ' m', pafta: 'tp' });
        if (o.pano !== q.pano) F.push({ grup: g, konu: 'Pano yeri', once: o.pano || '—', sonra: q.pano || '—', pafta: 'tp' }); });
      e.tp.forEach(function (q) { if (!y.tp.some(function (z) { return z.id === q.id; })) F.push({ grup: 'Plan: ' + (q.ad || ''), konu: 'Plan silindi', once: q.linye + ' linye', sonra: '—', pafta: 'tp' }); });
    }
    return F;
  }
  // v156: değişikliğin etkilediği paftalar / çıktılar
  function etkilenen(F) {
    var E = {}, ek = function (k) { E[k] = 1; };
    F.forEach(function (f) {
      if (f.pafta && /^tp/.test(f.pafta)) { ek('Elektrik tesisat planı paftası (T)'); ek('Malzeme listesi'); if (/z$/.test(f.pafta)) { ek('Zayıf akım paftası (Z)'); ek('Kuvvetli + zayıf akım kolon şeması (KZ)'); } return; }
      ek('Elektrik paftası (E): kolon şeması, hesaplar, icmal, yükleme tabloları, tek hat şemaları'); ek('Onay dosyası (raporlar, hesaplar)');
      if (/Aydınlatma/.test(f.konu)) ek('Aydınlatma hesap tablosu'); if (/Kompanzasyon/.test(f.konu)) ek('Kompanzasyon panosu'); if (/Linye|Sigorta|Kurulu|Talep|Kablo|Abone/.test(f.konu)) ek('Malzeme listesi');
    });
    return Object.keys(E);
  }
  function revPanel() {
    var t = S.P.takip || {}, L = t.anliklar || [];
    var h = '<section class="panel" id="revPanel"><h3>Revizyon karşılaştırması</h3>';
    if (!L.length) return h + '<p class="note" style="margin:0 0 10px">Başvuru kaydı eklendiğinde projenin o anki hesabı saklanır. SEDAŞ ret verip düzeltme yaptığınızda burada gönderilen hal ile güncel hal karşılaştırılır.</p><div class="row"><button class="btn sm" data-act="anlikAl" type="button">Şimdiki hâli kaydet</button></div></section>';
    var sec = t.anlikSec != null && L[+t.anlikSec] ? +t.anlikSec : L.length - 1, A = L[sec], F = farklar(A.oz, anlikOzet());
    h += '<div class="row" style="margin-bottom:10px"><label class="note" for="anlikSec" style="margin:0">Karşılaştırılan</label><select id="anlikSec" data-bind="takip.anlikSec" style="max-width:340px">' +
      L.map(function (q, i) { return '<option value="' + i + '"' + (i === sec ? ' selected' : '') + '>' + esc(q.etiket + ' · ' + q.tarih) + '</option>'; }).join('') + '</select>' +
      '<span class="note">→ güncel hal</span><span class="spacer"></span><button class="btn sm" data-act="anlikAl" type="button">Şimdiki hâli kaydet</button></div>';
    if (!F.length) h += '<p class="note" style="margin:0">Gönderilen halden bu yana hesapta değişiklik yok.</p>';
    else {
      var gr = []; F.forEach(function (f) { if (gr.indexOf(f.grup) < 0) gr.push(f.grup); });
      h += '<p class="note" style="margin:0 0 8px"><b>' + F.length + ' değişiklik</b>, ' + gr.length + ' başlıkta.</p><div class="scroll"><table class="rev"><thead><tr><th>Başlık</th><th>Konu</th><th>Önceki</th><th>Yeni</th></tr></thead><tbody>' +
        F.map(function (f, k) { return '<tr><td>' + (k && F[k - 1].grup === f.grup ? '' : '<b>' + esc(f.grup) + '</b>') + '</td><td>' + esc(f.konu) + '</td><td class="rev-eski">' + esc(f.once) + '</td><td class="rev-yeni">' + esc(f.sonra) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div id="revEtki" style="margin-top:10px"><b>Etkilenen paftalar ve çıktılar:</b><ul style="margin:4px 0 0 18px">' + etkilenen(F).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' + (A.oz.tp ? '' : '<p class="note" style="margin:6px 0 0">Bu kayıt v156 öncesi: tesisat planı değişiklikleri karşılaştırılamaz.</p>') +
        '<div class="row" style="margin-top:10px"><button class="btn sm pri" data-act="revPdf" type="button">Değişiklik listesini indir (PDF)</button><span class="note">Revizyon dilekçesine eklenebilir; proje paketine de girer.</span></div>';
    }
    return h + '</section>';
  }
  function revPdfDoc() {
    var t = S.P.takip || {}, L = t.anliklar || []; if (!L.length) return null;
    var sec = t.anlikSec != null && L[+t.anlikSec] ? +t.anlikSec : L.length - 1, A = L[sec], F = farklar(A.oz, anlikOzet()); if (!F.length) return null;
    var P = S.P, M = S.M, doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
    doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
    doc.setFillColor(31, 78, 121); doc.rect(15, 14, 180, 9, 'F'); doc.setTextColor(255); doc.setFont('TS', 'bold'); doc.setFontSize(12.5); doc.text('REVİZYON DEĞİŞİKLİK LİSTESİ', 105, 20.2, { align: 'center' });
    doc.setTextColor(30); doc.setFont('TS', 'normal'); doc.setFontSize(9.5);
    var bil = [['Proje', P.ad || ''], ['Başvuru no', t.basvuruNo || '—'], ['Revizyon', t.rev ? 'REV. ' + t.rev : '—'], ['Karşılaştırılan', A.etiket + ' (' + A.tarih + ')  →  güncel hal (' + new Date().toLocaleDateString('tr-TR') + ')']];
    doc.autoTable({ startY: 27, body: bil, theme: 'plain', styles: { font: 'TS', fontSize: 9.5, cellPadding: 1 }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 34 } }, margin: { left: 15, right: 15 } });
    doc.autoTable({ startY: doc.lastAutoTable.finalY + 4, head: [['Başlık', 'Konu', 'Önceki', 'Yeni']], body: F.map(function (f, k) { return [k && F[k - 1].grup === f.grup ? '' : f.grup, f.konu, f.once, f.sonra]; }),
      theme: 'grid', styles: { font: 'TS', fontSize: 8.5, cellPadding: 1.4, lineColor: [160, 160, 160], lineWidth: 0.15, textColor: [20, 25, 35] }, headStyles: { font: 'TS', fontStyle: 'bold', fillColor: [242, 242, 242], textColor: 0 },
      columnStyles: { 0: { cellWidth: 28, fontStyle: 'bold' }, 1: { cellWidth: 38 }, 3: { textColor: [20, 60, 140] } }, margin: { left: 15, right: 15 } });
    var EK = etkilenen(F), ey = doc.lastAutoTable.finalY + 7; if (ey > 260) { doc.addPage(); ey = 20; } doc.setFont('TS', 'bold'); doc.setFontSize(9.5); doc.text('Etkilenen paftalar ve çıktılar', 15, ey); doc.setFont('TS', 'normal'); doc.setFontSize(9);
    ey += 5; EK.forEach(function (x) { var l = doc.splitTextToSize('• ' + x, 175); doc.text(l, 18, ey); ey += l.length * 4.4; }); doc.setFont('TS', 'normal');
    var yy = ey + 12; if (yy > 270) { doc.addPage(); yy = 30; }
    doc.setFontSize(10); doc.text((M.muellifAd || '') + (M.unvan ? ', ' + M.unvan : ''), 195, yy, { align: 'right' }); doc.text('İmza', 195, yy + 6, { align: 'right' });
    return doc;
  }
  function revPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var doc = revPdfDoc(); if (!doc) { if (!PAKET) toast('Karşılaştırılacak değişiklik yok'); return; }
    dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + '_Revizyon_Degisiklikleri.pdf', doc.output('arraybuffer'));
  }

  // ------------------------------------------------------------ TESLİM ÖNCESİ KONTROL
  // Gönderimden önce eksik/uyumsuz bilgileri tek tek sayar; her madde ilgili alana götürür.
  function teslimMaddeleri() {
    var P = S.P, R = S.R, M = S.M || {}, T = P.takip || {}, Sd = P.sedas || {}, Bi = P.bilgi || {}, L = [];
    var d = function (v) { return String(v == null ? '' : v).trim() !== ''; };
    var ek = function (grup, ad, tamam, seviye, sekme, id, not) { L.push({ grup: grup, ad: ad, durum: tamam ? 'tamam' : seviye, sekme: sekme, id: id || '', not: not || '' }); };
    if (sntMi() || agbMi()) {   // AG hattı ve şantiye: kendi hazırlık adımları + müellif
      hazirlikAdimlari().forEach(function (a) { ek('Hazırlık', a.ad, a.ok, 'eksik', a.sekme, ''); });
      ek('Müellif', 'Müellif adı', d(M.muellifAd), 'eksik', 'proje', 'f-M-muellifAd'); ek('Müellif', 'Oda sicil no', d(M.odaSicil), 'eksik', 'proje', 'f-M-odaSicil');
      ek('Müellif', 'SMM belge no', d(M.smm), 'uyari', 'proje', 'f-M-smm');
      var ed0 = evrakDurum(); ek('Başvuru evrakları', 'Zorunlu belgeler hazır (' + ed0.ad + ')', !ed0.eksikZorunlu.length, 'uyari', 'takip', '', ed0.eksikZorunlu.length ? 'Eksik: ' + ed0.eksikZorunlu.join(', ') : '');
      return L;
    }
    ek('Proje bilgileri', 'Proje adı', d(P.ad), 'eksik', 'proje', 'f-ad'); ek('Proje bilgileri', 'Yapı sahibi', d(P.musteri), 'eksik', 'proje', 'f-musteri');
    ek('Proje bilgileri', 'İl', d(P.il), 'eksik', 'proje', 'f-il'); ek('Proje bilgileri', 'İlçe', d(P.ilce), 'eksik', 'proje', 'f-ilce'); ek('Proje bilgileri', 'Mahalle', d(P.mahalle), 'eksik', 'proje', 'f-mahalle');
    ek('Proje bilgileri', 'Ada', d(P.ada), 'eksik', 'proje', 'f-ada'); ek('Proje bilgileri', 'Parsel', d(P.parsel), 'eksik', 'proje', 'f-parsel');
    ek('Proje bilgileri', 'Cadde / sokak', d(Bi.cadde) || d(Bi.sokak), 'uyari', 'proje', 'f-bilgi-cadde', 'Kapakta ve başvuruda adres olarak yazılır');
    ek('Proje bilgileri', 'Kapı no', d(Bi.kapiNo), 'uyari', 'proje', 'f-bilgi-kapiNo');
    ek('Müellif', 'Müellif adı soyadı', d(M.muellifAd), 'eksik', 'proje', 'f-M-muellifAd'); ek('Müellif', 'Kayıtlı oda', d(M.oda), 'eksik', 'proje', 'f-M-oda');
    ek('Müellif', 'Oda sicil no', d(M.odaSicil), 'eksik', 'proje', 'f-M-odaSicil'); ek('Müellif', 'SMM belge no', d(M.smm), 'uyari', 'proje', 'f-M-smm');
    ek('Müellif', 'Diploma no', d(M.diploma), 'uyari', 'proje', 'f-M-diploma'); ek('Müellif', 'Telefon', d(M.telefon), 'uyari', 'proje', 'f-M-telefon');
    ek('SEDAŞ başvurusu', 'Talep türü', d(Sd.talep), 'uyari', 'proje', 'f-sedas-talep'); ek('SEDAŞ başvurusu', 'Tesisat no', d(Sd.tesisatNo), 'uyari', 'proje', 'f-sedas-tesisatNo');
    ek('SEDAŞ başvurusu', 'Başvuru sahibi telefonu', d(Sd.telefon), 'uyari', 'proje', 'f-sedas-telefon');
    var revMi = (T.rev || 0) > 0 || /Ret/.test(Sd.revizyon || '');
    if (revMi) {
      ek('SEDAŞ başvurusu', 'Ret proje no', d(Sd.retNo), 'eksik', 'proje', 'f-sedas-retNo', 'Revizyon başvurusunda önceki (ret) proje numarası yazılır');
      ek('SEDAŞ başvurusu', 'Revizyon durumu', /Ret/.test(Sd.revizyon || ''), 'uyari', 'proje', 'f-sedas-revizyon', 'Takipte ' + (T.rev || 0) + '. revizyon var; "Revizyon (Ret Sonrası)" seçilmeli');
    }
    var ab = (R && R.icmal) || [];
    ek('Hesaplar', 'Abone yükleri', !!(R && ab.length && R.toplamKurulu > 0), 'eksik', 'aboneler', '');
    var bos = ab.filter(function (o) { return !(o.kurulu > 0); }).map(function (o) { return o.ad; });
    if (bos.length) ek('Hesaplar', 'Gücü girilmemiş abone: ' + bos.join(', '), false, 'eksik', 'aboneler', '');
    ek('Hesaplar', 'Topraklama için bina ölçüleri (L, W, H)', !!(R && R.toprak && R.toprak.girildi), 'uyari', 'hesap', 'f-yildirim-L', 'Yıldırım ve topraklama hesabı bu ölçülerle yapılır');
    ek('Hesaplar', 'Kısa devre kaynağı (trafo gücü ya da Ik3)', !!(R && R.kaynak && !R.kaynak.bilinmiyor), 'uyari', 'proje', 'f-ayar-trafoKVA', 'Girilmezse kesme kapasiteleri hesaplanmadan asgari / varsayılan değerlerle yazılır');
    // v186: portal uyumu (SEDAŞ formundaki sınırlar) ve başvuru evrakları
    var uz = ab.filter(function (o) { return String(o.ad || '').length > 16; }).map(function (o) { return o.ad; });
    ek('Portal uyumu', 'Bağımsız no en çok 16 karakter', !uz.length, 'uyari', 'aboneler', '', uz.length ? 'Portalda kısaltılır: ' + uz.slice(0, 4).join(', ') : '');
    var ad0 = {}, kopya = []; ab.forEach(function (o) { var k = String(o.ad || '').trim().toLowerCase(); if (ad0[k]) kopya.push(o.ad); ad0[k] = 1; });
    ek('Portal uyumu', 'Abone adları benzersiz', !kopya.length, 'eksik', 'aboneler', '', kopya.length ? 'Tekrar eden: ' + kopya.slice(0, 4).join(', ') : '');
    var sy = ab.filter(function (o) { return !d(o.sayacTipi); }).map(function (o) { return o.ad; });
    ek('Portal uyumu', 'Her abonenin sayaç cinsi belli', !sy.length, 'uyari', 'aboneler', '', sy.length ? 'Boş: ' + sy.slice(0, 4).join(', ') : '');
    ek('Portal uyumu', 'Kofre no', d(Sd.kofreNo), 'uyari', 'proje', 'f-sedas-kofreNo', 'Başvuru formunda Kofre No alanı var; boş bırakılırsa portalda elle girilir');
    var ed = evrakDurum();
    ek('Başvuru evrakları', 'Zorunlu belgeler hazır (' + ed.ad + ')', !ed.eksikZorunlu.length, 'uyari', 'takip', '', ed.eksikZorunlu.length ? 'Eksik: ' + ed.eksikZorunlu.join(', ') : '');
    var kr = R ? R.kontrol.filter(function (k) { return k.seviye === 'KRİTİK'; }) : [], uy = R ? R.kontrol.filter(function (k) { return k.seviye === 'UYARI'; }) : [];
    L.push({ grup: 'Hesaplar', ad: 'Kritik hata yok', durum: kr.length ? 'eksik' : 'tamam', sekme: 'kontrol', id: '', not: kr.length ? kr.length + ' kritik madde: ' + kr.slice(0, 3).map(function (k) { return k.ad; }).join('; ') + (kr.length > 3 ? '…' : '') : '', kk: kr.length ? R.kontrol.indexOf(kr[0]) : -1 });
    L.push({ grup: 'Hesaplar', ad: 'Hesap uyarıları', durum: uy.length ? 'uyari' : 'tamam', sekme: 'kontrol', id: '', not: uy.length ? uy.length + ' uyarı: ' + uy.slice(0, 3).map(function (k) { return k.ad; }).join('; ') + (uy.length > 3 ? '…' : '') : '', kk: uy.length ? R.kontrol.indexOf(uy[0]) : -1 });
    var rn = M.retNedenleri || [], kt = T.kontrol || {}, isz = rn.filter(function (r) { return !kt[r]; }).length;
    if (rn.length) ek('Takip', 'Geçmiş ret nedenleri kontrol edildi', !isz, 'uyari', 'takip', '', isz + ' madde işaretsiz');
    return L;
  }
  function teslimPanel() {
    var L = S.tm = teslimMaddeleri(), tam = L.filter(function (q) { return q.durum === 'tamam'; }), eks = L.filter(function (q) { return q.durum === 'eksik'; }), uyr = L.filter(function (q) { return q.durum === 'uyari'; });
    var yuz = Math.round(100 * tam.length / (L.length || 1));
    var satir = function (q) {
      var i = L.indexOf(q), cls = q.durum === 'tamam' ? 'UYGUN' : q.durum === 'eksik' ? 'KRİTİK' : 'UYARI', et = q.durum === 'tamam' ? 'TAMAM' : q.durum === 'eksik' ? 'EKSİK' : 'ÖNERİLEN';
      return '<div class="k ' + cls + '"><span class="g">' + esc(q.grup) + '</span><span class="t">' + esc(q.ad) + '</span><span class="v"><span class="chip ' + ({ UYGUN: 'ok', 'KRİTİK': 'bad', UYARI: 'warn' })[cls] + '">' + et + '</span></span>' +
        (q.not && q.durum !== 'tamam' ? '<span class="d">' + esc(q.not) + '</span>' : '') +
        (q.durum !== 'tamam' ? '<button type="button" class="btn sm k-git" data-act="tGit" data-i="' + i + '">İlgili alana git →</button>' : '') + '</div>';
    };
    var h = '<section class="panel tm-panel" id="teslimPanel"><h3>Teslim öncesi hazırlık</h3>' +
      '<div class="tm-ust"><b>' + tam.length + '/' + L.length + '</b> madde tamam' + (eks.length ? ' · <span class="tm-bad">' + eks.length + ' eksik</span>' : '') + (uyr.length ? ' · <span class="tm-warn">' + uyr.length + ' öneri</span>' : '') + (!eks.length ? ' · <b class="tm-ok">başvuruya hazır</b>' : '') + '</div>' +
      '<span class="hazir-bar" style="display:block"><i style="width:' + yuz + '%"></i></span>';
    if (eks.length) h += '<div class="kl">' + eks.map(satir).join('') + '</div>';
    if (uyr.length) h += (eks.length ? '<details class="tm-oneri"><summary>Önerilen bilgiler (' + uyr.length + ')</summary>' : '') + '<div class="kl">' + uyr.map(satir).join('') + '</div>' + (eks.length ? '</details>' : '');   // v162: eksik varken öneriler katlı
    if (tam.length) h += '<details class="tm-tamam"><summary>Tamamlananlar (' + tam.length + ')</summary><div class="kl">' + tam.map(satir).join('') + '</div></details>';
    return h + '</section>';
  }
  // veri bütünlüğü (kopuk ilişkiler) ve eski proje göçü notları
  function veriButunlukHtml() {
    var d = []; try { d = V.dogrula(S.P); } catch (e) { console.error(e); }
    // plan ile yükleme tablosu: plandan aktarılan linyelerin uzunluk ve sorti tutarlılığı (gerilim düşümü bu mesafeyle hesaplanır)
    try { ((S.P.tplan && S.P.tplan.planlar) || []).forEach(function (pl) { if (!pl.linyeHat || !tpMimari(pl)) return; var f = tpAktarFark(pl, tpLinyeler(pl)); if (f.length) d.push({ seviye: 'UYARI', yer: 'Tesisat planı "' + (pl.ad || '') + '"', not: 'Plan aktarımdan sonra değişti (' + f.join(', ') + '): Tesisat planı → Yükleme tablosuna aktar' }); }); } catch (e) { console.error(e); }
    var h = '';
    if (S.gocNot && S.gocNot.length) h += '<div class="banner" style="margin-bottom:12px"><b>Proje yeni veri modeline taşındı.</b> Eski sürümde kaydedilen bu projede ilişkiler sıra numarası yerine kalıcı kimlikle tutulacak biçimde güncellendi; hesap sonucu değişmedi. ' + esc(S.gocNot.join(' · ')) + '</div>';
    if (d.length) h += '<p class="tp-alt" style="margin-top:22px">Veri bütünlüğü</p><div class="kl">' + d.map(function (x) {
      return '<div class="k ' + (x.seviye === 'HATA' ? 'KRİTİK' : 'UYARI') + '"><span class="g">VERİ</span><span class="t">' + esc(x.yer) + '</span><span class="d">' + esc(x.not) + '</span></div>'; }).join('') + '</div>';
    return h;
  }
  // standart hesap kayıtları (kayit.js): her hesabın girdisi, formülü, sınırı, sonucu ve kaynağı
  function kayitDeger(v) { return v == null ? '—' : (typeof v === 'number' ? sayi(v, Math.abs(v) >= 100 ? 0 : (Math.abs(v) >= 10 ? 1 : 3)) : esc(v)); }
  function hesapKayitHtml() {
    var L = []; try { L = window.TuelsanKayit.kayitlar(S.P, S.R); } catch (e) { console.error(e); return ''; }
    if (!L.length) return '';
    var fil = S.kayitFiltre || 'sorun', gos = L.filter(function (k) { return fil === 'hepsi' || (fil === 'sorun' ? k.sonuc === 'UYARI' || k.sonuc === 'KRİTİK' : k.sonuc === fil); });
    var say = {}; L.forEach(function (k) { say[k.sonuc] = (say[k.sonuc] || 0) + 1; });
    var h = '<details class="panel" id="kayitPanel" style="margin-top:22px"' + (S.kayitAcik ? ' open' : '') + '><summary><h3>Hesap kayıtları (' + L.length + ')</h3></summary>' +
      '<p class="note" style="margin:0 0 8px">Her hesap adımı: girdiler, formül, sınır, sonuç ve kural kaynağı. Değerler hesap motorundan okunur; formül aynı girdilerle yeniden hesaplanarak denetlenir. Şablon ya da varsayım kaynaklı kurallar “varsayımlar” sütununda ayrıca belirtilir.</p>' +
      '<div class="row" style="margin-bottom:8px">' + [['sorun', 'Uyarı ve kritik (' + ((say['UYARI'] || 0) + (say['KRİTİK'] || 0)) + ')'], ['hepsi', 'Tümü'], ['UYGUN', 'Uygun (' + (say['UYGUN'] || 0) + ')'], ['BİLGİ', 'Bilgi (' + (say['BİLGİ'] || 0) + ')']].map(function (d) {
        return '<button type="button" class="btn sm' + (fil === d[0] ? ' pri' : '') + '" data-act="kayitFiltre" data-v="' + d[0] + '">' + esc(d[1]) + '</button>'; }).join('') + '</div>';
    if (!gos.length) return h + '<p class="note">Bu süzgeçte kayıt yok.</p></details>';
    h += '<div class="scroll"><table class="kayit"><thead><tr><th>Nesne</th><th>Hesap</th><th>Girdiler</th><th>Formül</th><th class="n">Sonuç</th><th>Sınır</th><th>Durum</th><th>Kaynak / varsayımlar</th></tr></thead><tbody>' +
      gos.slice(0, 400).map(function (k) {
        var g = Object.keys(k.girdiler).map(function (a) { return esc(a) + ' = ' + kayitDeger(k.girdiler[a]) + (k.birimler[a] && k.birimler[a] !== '-' ? ' ' + esc(k.birimler[a]) : ''); }).join('<br>');
        return '<tr><td>' + esc(k.nesne.ad) + '</td><td>' + esc(k.ad) + '</td><td class="note">' + g + '</td><td><code>' + esc(k.formul) + '</code></td>' +
          '<td class="n"><b>' + kayitDeger(k.deger) + '</b> ' + esc(k.birim || '') + '</td><td>' + (k.sinir ? esc(k.sinir.op) + ' ' + kayitDeger(k.sinir.deger) + ' ' + esc(k.sinir.birim || '') : '—') + '</td>' +
          '<td><span class="chip ' + ({ 'KRİTİK': 'bad', 'UYARI': 'warn', 'BİLGİ': 'info', 'UYGUN': 'ok' })[k.sonuc] + '">' + esc(k.sonuc) + '</span></td>' +
          '<td class="note">' + esc(k.kaynakMetin) + (k.varsayimlar.length ? '<br><i>' + esc(k.varsayimlar.join(' · ')) + '</i>' : '') + (k.uyarilar.length ? '<br><b>' + esc(k.uyarilar.join(' · ')) + '</b>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' + (gos.length > 400 ? '<p class="note">İlk 400 kayıt gösterildi.</p>' : '') + '</details>';
    return h;
  }
  function kontrolGecmisHtml() {
    var G = (S.P.kontrolGecmis || []).slice().reverse(); if (G.length < 2) return '';
    var tz = function (t) { var d = new Date(t); return d.toLocaleDateString('tr-TR') + ' ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); };
    return '<details class="panel" style="margin-top:16px"><summary><h3>Kontrol geçmişi (' + G.length + ')</h3></summary><p class="note" style="margin:0 0 8px">Kritik ve uyarı sayısı her değiştiğinde kaydedilir (proje ile birlikte saklanır).</p>' +
      '<div class="scroll"><table><thead><tr><th>Zaman</th><th class="n">Kritik</th><th class="n">Uyarı</th><th>Kritik maddeler</th></tr></thead><tbody>' +
      G.map(function (g) { return '<tr><td>' + tz(g.t) + '</td><td class="n">' + g.kr + '</td><td class="n">' + g.uy + '</td><td class="note">' + esc((g.kritik || []).join(' · ') || '—') + '</td></tr>'; }).join('') + '</tbody></table></div></details>';
  }
  // v162: abone bazında kümülatif gerilim düşümü, sınır çizgisiyle (yatay çubuk, SVG yok: düz HTML)
  function duGrafik(R) {
    var L = R.icmal.filter(function (o) { return o.kumulatif != null; }); if (!L.length) return '';
    var A = R.ayar, mx = Math.max.apply(null, L.map(function (o) { return Math.max(o.kumulatif, o.duSinir || A.duKumulatif); })) * 1.1 || 1;
    var asan = L.filter(function (o) { return o.kumulatif > (o.duSinir || A.duKumulatif) + 1e-9; }).length;
    return '<section class="panel du-grafik"><h3>Gerilim düşümü (abone bazında)<span class="chip ' + (asan ? 'warn' : 'ok') + '" style="margin-left:8px">' + (asan ? asan + ' abone sınırı aşıyor' : 'hepsi sınır içinde') + '</span></h3><div class="dg-liste">' +
      L.map(function (o) {
        var s = o.duSinir || A.duKumulatif, as = o.kumulatif > s + 1e-9;
        return '<div class="dg-satir' + (as ? ' asan' : '') + '"><span class="dg-ad" title="' + esc(o.baslik) + '">' + esc(o.baslik) + '</span><span class="dg-iz"><i style="width:' + (o.kumulatif / mx * 100).toFixed(1) + '%"></i><b style="left:' + (s / mx * 100).toFixed(1) + '%" title="Sınır %' + sayi(s, 1) + '"></b></span><span class="dg-deg">%' + sayi(o.kumulatif, 2) + '</span></div>';
      }).join('') + '</div><p class="note" style="margin:8px 0 0">Dikey çizgi: abonenin sınırı (%' + sayi(A.duKumulatif, 1) + (A.duMotor ? ', motor %' + sayi(A.duMotor, 0) : '') + ').</p></section>';
  }
  function renderKontrol() {
    var R = S.R; if (!R) return;
    var K = R.kontrol.slice().sort(function (a, b) { return SIRA[a.seviye] - SIRA[b.seviye]; });
    var say = function (s) { return K.filter(function (k) { return k.seviye === s; }).length; };
    var h = '<h2>Proje kontrolü</h2><p class="lead">Excel şablonundaki kontrol listesinin bu sürümdeki karşılıkları. Kritik hata varken çıktı alınabilir ama proje tamamlanmış sayılmaz.</p>';
    var rn = S.M.retNedenleri || [], kt0 = (S.P.takip || {}).kontrol || {}, isz = rn.filter(function (r) { return !kt0[r]; }).length;
    if (isz) h += '<div class="banner warn" style="margin-bottom:14px">Geçmiş projelerdeki ' + rn.length + ' SEDAŞ ret nedeninden <b>' + isz + '</b> tanesi bu projede henüz işaretlenmedi. <button class="btn sm" data-act="takipGit" type="button" style="margin-left:6px">Takip sekmesinde kontrol et</button></div>';
    // v162: üstte puan halkası (uygun / toplam), yanında seviye sayıları
    var top0 = K.length, uyg0 = say('UYGUN') + say('BİLGİ'), ren0 = say('KRİTİK') ? 'bad' : say('UYARI') ? 'warn' : 'ok', cev = 2 * Math.PI * 34;
    h += '<div class="k-ozet"><div class="k-halka ' + ren0 + '" role="img" aria-label="' + uyg0 + ' / ' + top0 + ' madde sorunsuz"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" class="hz"/><circle cx="40" cy="40" r="34" class="hd" stroke-dasharray="' + (top0 ? cev * uyg0 / top0 : 0).toFixed(1) + ' ' + cev.toFixed(1) + '" transform="rotate(-90 40 40)"/></svg><span><b>' + uyg0 + '/' + top0 + '</b><i>sorunsuz</i></span></div>';
    h += '<div class="kpis">' + [['Kritik', say('KRİTİK'), 'bad'], ['Uyarı', say('UYARI'), 'warn'], ['Bilgi', say('BİLGİ'), 'info'], ['Uygun', say('UYGUN'), 'ok']]
      .map(function (x) { return '<div class="kpi"><b>' + x[0] + '</b><span><span class="chip ' + x[2] + '" style="font-size:16px;padding:4px 10px">' + x[1] + '</span></span></div>'; }).join('') + '</div></div>';
    h += teslimPanel();   // v162: puan halkası en üstte, hazırlık listesi altında
    // v160: önce sorunlar; uygun maddeler kapalı tek satırda
    var kSatir = function (k) {
      return '<div class="k ' + k.seviye + '"><span class="g">' + esc(k.grup) + '</span><span class="t">' + esc(k.ad) + '</span><span class="v"><span class="chip ' + ({ 'KRİTİK': 'bad', 'UYARI': 'warn', 'BİLGİ': 'info', 'UYGUN': 'ok' })[k.seviye] + '">' + k.seviye + '</span> ' + esc(k.deger) + '</span>' +
        (k.aciklama ? '<span class="d">' + esc(k.aciklama) + '</span>' : '') + (k.seviye !== 'UYGUN' && k.oneri ? '<span class="o">→ ' + esc(k.oneri) + '</span>' : '') +
        (k.seviye === 'KRİTİK' || k.seviye === 'UYARI' ? '<button type="button" class="btn sm k-git" data-act="kGit" data-i="' + R.kontrol.indexOf(k) + '">İlgili alana git →</button>' : '') + '</div>';
    };
    var kSorun = K.filter(function (k) { return k.seviye !== 'UYGUN'; }), kUygun = K.filter(function (k) { return k.seviye === 'UYGUN'; });
    h += (kSorun.length ? '<div class="kl">' + kSorun.map(kSatir).join('') + '</div>' : '<p class="note">Sorun yok.</p>') +
      (kUygun.length ? '<details class="k-uygun" style="margin-top:10px"><summary class="note" style="cursor:pointer">' + kUygun.length + ' madde uygun ▸</summary><div class="kl" style="margin-top:8px">' + kUygun.map(kSatir).join('') + '</div></details>' : '');
    h += veriButunlukHtml();
    try { if (window.TuelsanKat && window.TuelsanKat.denetim) h += tpDenetimHtml(); } catch (e) { console.error(e); }   // v152
    var eksA = hazirlikAdimlari().filter(function (a) { return !a.ok && a.sekme !== 'kontrol'; });
    if (eksA.length) h += '<p class="tp-alt" style="margin-top:22px">Eksik bilgiler</p><div class="kl">' + eksA.map(function (a) {
      return '<div class="k UYARI"><span class="g">EKSİK</span><span class="t">' + esc(a.ad) + '</span><button type="button" class="btn sm k-git" data-act="adimGit" data-s="' + a.sekme + '" data-h="' + (a.ad === 'Proje bilgileri' ? 'f-' + (['ad', 'musteri', 'il', 'ilce', 'ada', 'parsel'].filter(function (k) { return !String(S.P[k] || '').trim(); })[0] || 'ad') : (ADIM_HEDEF[a.ad] || '')) + '">İlgili alana git →</button></div>'; }).join('') + '</div>';
    h += hesapKayitHtml();
    h += kontrolGecmisHtml();
    main.innerHTML = h;
  }

