  // ------------------------------------------------------------ PROJE sekmesi

  // ------------------------------------------------------------ ÖNCEKİ PROJELERDEN ÖNERİ
  var ONERI_ON = { imza: '', v: null };
  var ONERI_ALAN = ['musteri', 'il', 'ilce', 'mahalle', 'bilgi.cadde', 'bilgi.sokak', 'bilgi.vergiDairesi', 'sedas.sahip'];
  function oneriler() {   // diğer projelerde yazılmış değerler: sık kullanılan önce; yapı sahibine göre son kayıt
    var imza = Object.keys(S.projeler).map(function (id) { return id + ':' + (S.projeler[id].guncelleme || 0); }).join('|') + '#' + S.aktif;
    if (ONERI_ON.imza === imza) return ONERI_ON.v;
    var say = {}, kayit = {}, son = {};
    ONERI_ALAN.forEach(function (f) { say[f] = {}; });
    Object.keys(S.projeler).forEach(function (id) {
      var k = S.projeler[id]; if (id === S.aktif || k.bos || k.gecici) return;
      var p = null; try { p = k.veri ? JSON.parse(k.veri) : null; } catch (e) { p = null; } if (!p || p.ornek) return;
      var g = k.guncelleme || 0;
      ONERI_ALAN.forEach(function (f) { var v = String(yolAl(p, f) || '').trim(); if (v) { var m = say[f][v] = say[f][v] || { n: 0, g: 0 }; m.n++; if (g > m.g) m.g = g; } });
      var ad = trLowerTr(String(p.musteri || '').trim());
      if (ad && g >= (son[ad] || 0)) {
        son[ad] = g; var B = p.bilgi || {}, Sd = p.sedas || {};
        kayit[ad] = { il: p.il || '', ilce: p.ilce || '', 'bilgi.vergiDairesi': B.vergiDairesi || '', 'bilgi.vergiNo': B.vergiNo || '', 'sedas.telefon': Sd.telefon || '', 'sedas.sahip': Sd.sahip || '' };
      }
    });
    var liste = {};
    ONERI_ALAN.forEach(function (f) { liste[f] = Object.keys(say[f]).sort(function (a, b) { return (say[f][b].n - say[f][a].n) || (say[f][b].g - say[f][a].g) || a.localeCompare(b, 'tr'); }); });
    ONERI_ON = { imza: imza, v: { liste: liste, kayit: kayit } };
    return ONERI_ON.v;
  }
  function onr(f) { var l = oneriler().liste[f]; return l && l.length ? l : null; }
  var DOLDUR_ET = { il: 'İl', ilce: 'İlçe', 'bilgi.vergiDairesi': 'Vergi dairesi', 'bilgi.vergiNo': 'Vergi no', 'sedas.telefon': 'Başvuru sahibi telefonu', 'sedas.sahip': 'Başvuru sahibi' };
  function musteriDoldur(ad) {   // bilinen yapı sahibi seçilince boş kalan alanları önceki projeden tamamlar (dolu alana dokunmaz)
    var rec = oneriler().kayit[trLowerTr(String(ad || '').trim())]; if (!rec) return;
    var dol = [];
    Object.keys(rec).forEach(function (f) {
      if (!String(rec[f] || '').trim() || String(yolAl(S.P, f) || '').trim()) return;
      yolKoy(S.P, f, rec[f]); dol.push(DOLDUR_ET[f]);
      var el = document.getElementById('f-' + f.replace(/\./g, '-')); if (el) el.value = rec[f];
    });
    if (dol.length) { toast('Önceki projesinden tamamlandı: ' + dol.join(', ')); degisti(); }
  }

  // ------------------------------------------------------------ proje bedeli (EMO en az ücret: PİD = A · BM · MMHK · HDO · HBO · BK)
  function bedelHesap() {
    var P = S.P, b = P.bilgi || {}, e = (S.M && S.M.emo) || {}, pb = P.bedelH || {}, n = function (x, d) { var y = parseFloat(String(x == null ? '' : x).replace(/\./g, '').replace(',', '.')); return isNaN(y) ? d : y; };
    var nk = function (x, d) { var y = parseFloat(String(x == null ? '' : x).replace(',', '.')); return isNaN(y) ? d : y; };
    var A = n(b.insaatAlani, 0), BM = n(pb.bm, n(e.bm, 0)), MM = nk(e.mmhk, 0), HD = nk(e.hdo, 0), HB = nk(e.hbo, 0), BK = nk(e.bk, 1), kes = nk(e.kesin, 0.5);
    var pid = A * BM * MM * HD * HB * BK, kesin = pid * kes;
    var ind = pb.indirim === 'Evet' ? 0.5 : 0, zay = pb.zayif === 'Ayrı' ? 0.3 : pb.zayif === 'Tek sistem' ? 0.1 : 0;
    var net = kesin * (1 - ind) + kesin * zay, kdv = nk(e.kdv, 20) / 100;
    var eks = []; if (!A) eks.push('inşaat alanı'); if (!BM) eks.push('birim maliyet (BM)'); if (!MM) eks.push('MMHK'); if (!HD) eks.push('HDO'); if (!HB) eks.push('HBO');
    // v134 (risk: katsayılar elle giriliyor): yıl ve aralık denetimi. Katsayıların kendisi EMO'nun yıllık Ücret Tanımları kitapçığındandır;
    // program bunları bilmez, yalnız eski yıl / olanaksız değer uyarısı verir (hesabı durdurmaz).
    var uy = [], yil = parseInt(e.yil, 10), buYil = new Date().getFullYear();
    if (!yil) uy.push('Tarife yılı girilmedi: katsayıların hangi yılın EMO Ücret Tanımları\'ndan alındığı bilinmiyor.');
    else if (yil < buYil) uy.push('Katsayılar ' + yil + ' tarifesine ait; ' + buYil + ' için EMO Ücret Tanımları\'ndan güncelleyin.');
    else if (yil > buYil + 1) uy.push('Tarife yılı (' + yil + ') ileri bir yıl; yazımı kontrol edin.');
    if (!(kes > 0 && kes <= 1)) uy.push('Kesin proje oranı 0 ile 1 arasında olmalı (girilen ' + kes + ').');
    if (!(BK > 0)) uy.push('Bölge katsayısı BK sıfırdan büyük olmalı.');
    var kdvY = nk(e.kdv, 20); if (!(kdvY >= 0 && kdvY <= 50)) uy.push('KDV oranı olağan değil (%' + kdvY + ').');
    return { A: A, BM: BM, MM: MM, HD: HD, HB: HB, BK: BK, kes: kes, pid: pid, kesin: kesin, ind: ind, zay: zay, net: net, kdv: kdv, toplam: net * (1 + kdv), eks: eks, uyari: uy, yil: yil || null };
  }
  function bedelSonuc() {
    var B = bedelHesap(), tl = function (x) { return sayi(x, 2) + ' TL'; };
    var uyH = B.uyari && B.uyari.length ? '<div class="banner" style="margin-top:10px">' + B.uyari.map(esc).join('<br>') + '</div>' : '';
    if (B.eks.length) return uyH + '<p class="note" style="margin:10px 0 0">Hesap için eksik: <b>' + esc(B.eks.join(', ')) + '</b>. Katsayıları EMO\'nun yıllık "Ücret Tanımları" kitapçığından bir kez girin; sonraki projelerde hazır gelir.</p>';
    return uyH + '<div class="foy" style="margin-top:10px"><p class="note" style="margin:0">PİD = A · BM · MMHK · HDO · HBO · BK = ' + sayi(B.A, 0) + ' · ' + sayi(B.BM, 2) + ' · ' + sayi(B.MM, 4) + ' · ' + sayi(B.HD, 4) + ' · ' + sayi(B.HB, 4) + ' · ' + sayi(B.BK, 2) + ' = <b>' + tl(B.pid) + '</b></p>' +
      '<p class="note" style="margin:0">Kesin proje = PİD · ' + sayi(B.kes, 2) + ' = ' + tl(B.kesin) + (B.ind ? ' · %50 indirim (50 kW\'a kadar, 1 kV altı)' : '') + (B.zay ? ' · zayıf akım +%' + Math.round(B.zay * 100) : '') + '</p>' +
      '<p class="note" style="margin:0">Proje bedeli: <b>' + tl(B.net) + '</b> + KDV %' + Math.round(B.kdv * 100) + ' = <b>' + tl(B.toplam) + '</b></p>' +
      '<div class="row" style="margin-top:8px"><button class="btn sm pri" data-act="bedelAktar" type="button">Proje bedeline aktar (' + tl(B.net) + ')</button></div></div>';
  }
  // ---------------------------------------------------------------- teknik kurallar (kurallar.js): kaynakları ve projedeki geçerli değerleri
  function kuralProfilNot() {
    var q = H.KURAL.profil(S.P.bolge);
    return q.durum === 'doğrulanmadı' ? 'Bu şirkete özgü kriter girilmedi: genel kurallar ve SEDAŞ şablonu değerleri kullanılır, onay öncesi şirket şartnamesiyle karşılaştırın.' : '';
  }
  var KURAL_DURUM = { 'mevzuat': 'ok', 'standart': 'ok', 'katalog': '', 'şablon': 'warn', 'varsayım': 'warn' };
  function kuralDegerYaz(v) {
    if (v == null) return '—';
    if (typeof v !== 'object') return esc(typeof v === 'number' ? String(v).replace('.', ',') : v);
    if (Array.isArray(v)) { var sy = function (x) { return typeof x === 'number' ? String(x).replace('.', ',') : x; }, t = v.map(function (x) { return Array.isArray(x) ? '[' + x.map(sy).join('; ') + ']' : x && typeof x === 'object' ? String(x.ad || Object.keys(x).join(', ')) : String(sy(x)); }); return esc(t.slice(0, 8).join(' · ') + (t.length > 8 ? ' … (' + t.length + ' satır)' : '')); }
    // v134: iç içe dizi / nesne boşluksuz JSON olarak yazılınca dar ekranda kırılamayan uzun bir sözcük oluyordu (kart görünümünde taşma)
    var ic = function (x) { return Array.isArray(x) ? x.join(', ') : x && typeof x === 'object' ? Object.keys(x).map(function (b) { return b + ' ' + x[b]; }).join(', ') : x; };
    var k = Object.keys(v); return esc(k.slice(0, 6).map(function (a) { return a + ': ' + ic(v[a]); }).join(' · ') + (k.length > 6 ? ' …' : ''));
  }
  function kuralPanel() {
    var KR = H.KURAL, q = KR.profil(S.P.bolge), Ay = S.P.ayar || {}, L = KR.liste(q.id), sayi = {};
    L.forEach(function (k) { sayi[k.durum] = (sayi[k.durum] || 0) + 1; });
    var fil = S.kuralFiltre || '';
    var h = '<details class="panel uzman" id="kuralPanel" style="margin-top:16px"' + (S.kuralAcik ? ' open' : '') + '><summary><h3>Teknik kurallar ve kaynakları</h3></summary>' +
      '<p class="note" style="margin:0 0 8px">Hesapta kullanılan katsayı, sınır ve tabloların kaynağı. Profil: <b>' + esc(q.ad) + '</b> (' + esc(q.durum) + '). ' +
      '<b>Mevzuat</b> ve <b>standart</b> satırları metinden; <b>şablon</b> satırları SEDAŞ uygulamasındaki Excel şablonundan, <b>varsayım</b> satırları mühendislik varsayımıdır. Şablon ve varsayım değerleri mevzuat şartı olarak sunulmaz. ' +
      'Projeye özgü değer, ilgili sekmedeki alana yazılınca bu tablodaki genel değerin önüne geçer (“projede” sütunu).</p>' +
      '<div class="row" style="margin-bottom:8px">' + [['', 'Tümü']].concat(Object.keys(KURAL_DURUM).map(function (d) { return [d, d + ' (' + (sayi[d] || 0) + ')']; })).map(function (d) {
        return '<button type="button" class="btn sm' + (fil === d[0] ? ' pri' : '') + '" data-act="kuralFiltre" data-v="' + esc(d[0]) + '">' + esc(d[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="scroll"><table class="kural"><thead><tr><th>Kod</th><th>Kural</th><th class="n">Değer</th><th>Birim</th><th>Durum</th><th>Kapsam</th><th>Kaynak</th><th class="n">Projede</th></tr></thead><tbody>';
    L.filter(function (k) { return !fil || k.durum === fil; }).forEach(function (k) {
      var pr = k.ayar && Ay[k.ayar] != null && String(Ay[k.ayar]).trim() !== '' ? Ay[k.ayar] : null;
      h += '<tr><td><code>' + esc(k.kod) + '</code></td><td>' + esc(k.ad) + (k.kosul ? '<div class="note">' + esc(k.kosul) + '</div>' : '') + (k.not ? '<div class="note">' + esc(k.not) + '</div>' : '') + '</td>' +
        '<td class="n">' + kuralDegerYaz(k.gecerli) + '</td><td>' + esc(k.birim || '') + '</td><td><span class="chip ' + (KURAL_DURUM[k.durum] || '') + '">' + esc(k.durum) + '</span></td>' +
        '<td>' + esc(k.kapsam) + '</td><td class="note">' + esc(k.kaynak || '') + (k.dogrulama ? ' · ' + esc(k.dogrulama) : '') + '</td><td class="n">' + (pr != null ? '<b>' + esc(pr) + '</b>' : '—') + '</td></tr>';
    });
    return h + '</tbody></table></div><p class="note" style="margin:8px 0 0">Kural sürümü ' + esc(KR.SURUM) + '. Yeni dağıtım şirketi profili kurallar.js içindeki PROFILLER listesine eklenir; kod değişmez.</p></details>';
  }
  function bedelPanel() {
    return '<details class="panel uzman"><summary><h3>Proje bedeli (EMO en az ücret)</h3></summary>' +
      '<p class="note" style="margin:0 0 10px">PİD ücreti = inşaat alanı (A) · birim maliyet (BM) · MMHK · HDO · HBO · BK; kesin proje PİD\'in ' + sayi(((S.M || {}).emo || {}).kesin || 0.5, 2) + ' katı. Katsayılar hesabınızda saklanır (yılda bir güncelleyin); BM yapı sınıfına göre her projede değişebilir.</p>' +
      '<div class="fields">' + alan('Birim maliyet BM (TL/m²)', 'bedelH.bm', { num: 1, ph: ((S.M || {}).emo || {}).bm || 'ÇŞB yapı sınıfı birim maliyeti', not: 'yapı sınıfı: ' + ((S.P.bilgi || {}).yapiSinifi || '—') }) +
      alan('50 kW\'a kadar, 1 kV altı indirim (%50)', 'bedelH.indirim', { secenek: [['', 'Uygulanmaz'], ['Evet', 'Uygulanır']] }) +
      alan('Zayıf akım projesi', 'bedelH.zayif', { secenek: [['', 'Aynı SMM, dahil'], ['Ayrı', 'Sonradan / ayrı SMM (+%30)'], ['Tek sistem', 'Tek sistem ayrıca (+%10)']] }) + '</div>' +
      '<p class="tp-alt">Yıllık katsayılar (tüm projelerde)</p><div class="fields">' + alan('Varsayılan BM (TL/m²)', 'M.emo.bm', { num: 1 }) + alan('MMHK', 'M.emo.mmhk', { num: 1 }) + alan('HDO (elektrik)', 'M.emo.hdo', { num: 1 }) + alan('HBO', 'M.emo.hbo', { num: 1 }) +
      alan('Bölge katsayısı BK', 'M.emo.bk', { num: 1, ph: '1' }) + alan('Kesin proje oranı', 'M.emo.kesin', { num: 1, ph: '0,50' }) + alan('KDV (%)', 'M.emo.kdv', { num: 1, ph: '20' }) + alan('Tarife yılı', 'M.emo.yil', { ph: '2026' }) + '</div>' +
      '<div id="bedelSonuc">' + bedelSonuc() + '</div></details>';
  }
  // gelir listesi: tüm projelerin bedeli ve ödeme / onay durumu (gelir-gider tablosuna aktarmak için)
  function gelirXlsx() {
    if (!window.XLSX) { toast('Excel kitaplığı yüklenemedi'); return; }
    var X = window.XLSX, ay = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    var rows = [['Ay', 'Tarih', 'Proje', 'Yapı sahibi', 'Proje türü', 'Aşama', 'Ödeme alındı', 'Bedel (TL, KDV hariç)']], top = 0, alinan = 0;
    Object.keys(S.projeler).forEach(function (id) {
      var k = S.projeler[id], p = null; if (k.gecici) return;
      if (id === S.aktif) p = S.P; else { try { p = k.veri ? JSON.parse(k.veri) : null; } catch (e) { p = null; } }
      if (!p) return;
      var t = p.takip || {}, d = asamaDurum(t), tar = d.odeme.tarih || t.onayTarihi || t.basvuruTarihi || (p.bilgi || {}).tarih || '', dt = trTarih(tar) || new Date(k.guncelleme || Date.now());
      var bed = parseFloat(String((p.bilgi || {}).bedel || '').replace(/\./g, '').replace(',', '.')) || 0; top += bed; if (d.odeme.ok) alinan += bed;
      rows.push([ay[dt.getMonth()] + ' ' + dt.getFullYear(), dt.toLocaleDateString('tr-TR'), p.ad || 'Adsız proje', p.musteri || '', p.tur || '', asamaOzet(t).yap + '/4', d.odeme.ok ? 'Evet' : 'Hayır', bed || '']);
    });
    var bas = rows.shift(); rows.sort(function (a, b) { return (trTarih(a[1]) || 0) - (trTarih(b[1]) || 0); }); rows.unshift(bas);
    rows.push([]); rows.push(['', '', 'TOPLAM', '', '', '', '', top]); rows.push(['', '', 'Ödemesi alınan', '', '', '', '', alinan]); rows.push(['', '', 'Bekleyen', '', '', '', '', top - alinan]);
    var ws = X.utils.aoa_to_sheet(rows); ws['!cols'] = [{ wch: 14 }, { wch: 12 }, { wch: 34 }, { wch: 24 }, { wch: 16 }, { wch: 8 }, { wch: 12 }, { wch: 18 }];
    var wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Gelirler');
    dosyaKaydet('BEY_PROJE_Gelir_Listesi_' + new Date().toLocaleDateString('tr-TR').replace(/\./g, '-') + '.xlsx', X.write(wb, { bookType: 'xlsx', type: 'array' }));
  }
  function renderProje() {
    var P = S.P;
    var katlar = [['', '—']].concat(H.KATLAR.map(function (k) { return [k, k]; }));
    var h = '<h2>Proje Bilgileri</h2><p class="lead">Proje, besleme ve başvuru bilgilerini eksiksiz doldurunuz. Hesaplar her değişiklikte kendiliğinden yenilenir.</p>';
    h += '<div class="not-grup">';   // v162: bilgi notları yan yana
    if (!S.M.muellifAd && !notKapali('muellif')) h += '<div class="not-satir"><span>Müellif bilgileriniz eksik; kapak, pafta ve evraklarda kullanılır.</span><button class="btn sm ikincil" data-act="muellifGit" type="button">Şimdi gir</button><button class="not-kapat" data-act="notKapat" data-n="muellif" type="button" aria-label="Notu kapat">×</button></div>';
    if (P.ornek && !notKapali('ornek')) h += '<div class="not-satir"><span>Örnek proje: bir alanı değiştirdiğinizde kendi projeniz olarak kaydedilir.</span><button class="not-kapat" data-act="notKapat" data-n="ornek" type="button" aria-label="Notu kapat">×</button></div>';
    h += '</div>';
    if (P.tur === 'Güç artışı') h += '<div class="banner" style="margin-bottom:14px"><b>Güç artışı aşaması</b><ol style="margin:6px 0 8px 18px;padding:0">' +
      '<li><strong>Aboneler</strong> sekmesinde yalnız güç artırılan abonenin yükleme tablosunu girin; "Eski kurulu güç" alanına artıştan önceki gücü yazın.</li>' +
      '<li>Binadaki diğer aboneleri aynı sekmenin altındaki <strong>Mevcut aboneler</strong> tablosuna yazın. Yükleme tablosu gerekmez; sigorta ve kablo yazıldığı gibi alınır, kuralla karşılaştırılır.</li>' +
      '<li>Kapakta, proje bilgilerinde ve gerekçe raporunda mevcut ve ilave kurulu güç kendiliğinden çıkar.</li></ol>' +
      '<button class="btn sm" data-act="mvGit" type="button">Aboneler sekmesine git</button></div>';
    h += '<div class="ozet-kartlar dort" id="antet"></div>';
    h += '<div class="grid2"><div class="stack">';
    h += '<section class="panel"><h3>Proje bilgileri</h3><div class="fields">' +
      alan('Proje adı', 'ad', { ph: 'Örn. Yılmaz Apt. yeni abonelik' }) + alan('Yapı sahibi', 'musteri', { liste: onr('musteri') }) +
      alan('Proje türü', 'tur', { secenek: ['Yeni abonelik', 'Güç artışı', H.AGB_TUR, H.SNT_TUR] }) + alan('Dağıtım bölgesi', 'bolge', { secenek: H.KURAL.PROFILLER.map(function (q) { return [q.id, q.id + (q.durum === 'doğrulanmadı' ? ' (kural profili doğrulanmadı)' : '')]; }), not: kuralProfilNot() }) +
      ilIlceAlan() + alan('Mahalle', 'mahalle', { liste: onr('mahalle') }) + alan('Ada', 'ada') + alan('Parsel', 'parsel') + '</div>' +
      '<div class="row" style="margin-top:10px"><button class="btn sm" data-act="excelAl" type="button">Excel projesinden aktar…</button><span class="note">Yükleme İcmal Otomasyonu Excel şablonundaki aboneler, hatlar ve proje bilgileri yeni bir proje olarak alınır.</span></div></section>';
    var Bi = P.bilgi || {}, Ay = P.ayar || {}, dolu = function (o, l) { return l.some(function (k) { return o[k] != null && String(o[k]).trim() !== ''; }); };
    var mevcutGoster = P.tur === 'Güç artışı' || (P.mevcutlar || []).length || dolu(Bi, ['mevcutSayi', 'mevcutGuc']);
    if (mevcutGoster) h += '<details class="panel" open><summary><h3>Mevcut ve ilave kurulu güç</h3></summary><div class="fields">' +
      alan('Mevcut abone sayısı', 'bilgi.mevcutSayi', { num: 1, not: 'Boş = otomatik (mevcut aboneler + güç artışı aboneleri)' }) +
      alan('Mevcut kurulu güç (W)', 'bilgi.mevcutGuc', { num: 1, not: 'Boş = otomatik (mevcut aboneler + güç artırılan abonenin eski gücü)' }) + '</div><div id="mdOzet" class="note" style="margin-top:10px"></div></details>';
    h += '<details class="panel"><summary><h3>Pafta ve antet bilgileri</h3></summary><div class="fields">' +
      alan('Kapak / antet proje başlığı', 'bilgi.baslik', { ph: P.tur === 'Güç artışı' ? 'ELEKTRİK TESİSATI GÜÇ ARTIŞ PROJESİ' : 'ELEKTRİK TESİSATI PROJESİ' }) +
      alan('Proje no', 'bilgi.projeNo') + alan('Proje tarihi', 'bilgi.tarih', { ph: new Date().toLocaleDateString('tr-TR') }) + alan('Çizen', 'bilgi.cizen') +
      alan('Pafta no', 'bilgi.paftaNo', { ph: 'E' }) + alan('Ölçek', 'bilgi.olcek', { ph: '-' }) + alan('Aşama', 'bilgi.asama', { secenek: [['', 'Kesin proje'], ['Uygulama projesi', 'Uygulama projesi'], ['Son durum projesi', 'Son durum projesi'], ['Tadilat projesi', 'Tadilat projesi']], not: 'Proje Hazırlama Yön. md. 11' }) + alan('Kontrol eden', 'bilgi.kontrolEden', { ph: 'boşsa müellif' }) + alan('Kapak ölçeği (vaziyet)', 'bilgi.olcekVaziyet', { ph: '1/200' }) + alan('Kapak ölçeği (plan)', 'bilgi.olcekPlan', { ph: '1/50' }) + alan('Belediye', 'bilgi.belediye', { ph: 'ilçeyle aynıysa boş' }) +
      alan('Cadde', 'bilgi.cadde', { liste: onr('bilgi.cadde') }) + alan('Sokak', 'bilgi.sokak', { liste: onr('bilgi.sokak') }) + alan('Kapı no', 'bilgi.kapiNo') + alan('Pafta (imar)', 'bilgi.pafta') +
      alan('Kullanım amacı', 'bilgi.kullanim', { ph: 'Konut' }) + alan('Yapı sınıfı', 'bilgi.yapiSinifi') + alan('Kat sayısı', 'bilgi.katSayisi') +
      alan('İnşaat alanı (m²)', 'bilgi.insaatAlani') + alan('Bağımsız bölüm sayısı', 'bilgi.bbSayisi') +
      alan('Yaptıranın vergi dairesi', 'bilgi.vergiDairesi', { liste: onr('bilgi.vergiDairesi') }) + alan('Yaptıranın vergi no', 'bilgi.vergiNo') + alan('Proje bedeli (TL)', 'bilgi.bedel', { not: 'aşağıdaki EMO hesabından aktarılabilir' }) + '</div></details>';
    h += bedelPanel();
    h += '<details class="panel"><summary><h3>Müellif ve firma <span class="note" style="text-transform:none;letter-spacing:0">(tüm projelerde ortak)</span></h3></summary><div class="fields">' +
      alan('Müellif adı soyadı', 'M.muellifAd') + alan('Ünvanı', 'M.unvan', { ph: 'Elektrik Mühendisi' }) + alan('Kayıtlı oda', 'M.oda', { ph: 'EMO ... Şubesi' }) + alan('DXF katman adları', 'M.dxfKatman', { secenek: [['', 'Bey Proje (varsayılan)'], ['epys', 'e-PYS katman adları (EE-KUVA-…, taslak esaslı)']], not: 'e-PYS EK-4 nihai metniyle doğrulanmadı' }) + alan('DXF sürümü', 'M.dxfSurum', { secenek: [['', 'AutoCAD 2013 ve üstü (varsayılan)'], ['r12', 'Eski uyumlu (R12): her AutoCAD sürümü açar']], not: 'Varsayılan sürüm AutoCAD\'de açılmazsa bunu seçin' }) +
      alan('Oda sicil no', 'M.odaSicil') + alan('SMM belge no', 'M.smm') + alan('Büro tescil no', 'M.buroTescil') + alan('Kapak düzeni', 'M.kapakTip', { secenek: [['', 'BEY kapağı (yeni)'], ['eski', 'SEDAŞ antet düzeni (eski)']] }) + alan('Diploma no', 'M.diploma') + alan('Vergi dairesi / no', 'M.vergi') +
      alan('Dağıtım şirketi kayıt no', 'M.dagitimKayit') + alan('Telefon', 'M.telefon') + alan('E-posta', 'M.eposta') +
      alan('Firma ticari unvanı', 'M.firmaUnvan') + alan('Firma kısa adı', 'M.firmaKisa') + alan('Firma adresi', 'M.firmaAdres') + '</div></details>';
    h += '<details class="panel"><summary><h3>SEDAŞ başvuru bilgileri</h3></summary><div class="fields">' +
      alan('Gerilim seviyesi', 'sedas.gerilim', { secenek: ['Alçak Gerilim', 'Orta Gerilim'] }) +
      alan('Talep türü', 'sedas.talep', { secenek: [['', '—'], 'Yeni Bağlantı', 'Güç Artırım', 'Tadilat', 'Geçici (Şantiye) Bağlantı', 'Ek Bağımsız Bölüm'] }) +
      alan('Proje ve tesisat bilgisi', 'sedas.tesisatBilgi', { secenek: [['', '—'], 'Sadece Bağlantı Hattı', 'İç Tesisat', 'İç Tesisat + Bağlantı Hattı', 'Dış Tesisat'] }) +
      alan('Tesisat no', 'sedas.tesisatNo') + alan('Kofre no', 'sedas.kofreNo') + alan('Enerji müsaadesi no', 'sedas.emNo') + alan('Enerji müsaadesi tarihi', 'sedas.emTarih') +
      alan('Revizyon durumu', 'sedas.revizyon', { secenek: [['', '—'], 'İlk Başvuru', 'Revizyon (Ret Sonrası)', 'Revizyon (Tadilat)'] }) + alan('Ret proje no', 'sedas.retNo') +
      alan('Başvuru sahibi', 'sedas.sahip', { ph: 'boşsa yapı sahibi', liste: onr('sedas.sahip') }) + alan('Başvuru sahibi telefonu', 'sedas.telefon') +
      alan('Kullanım türü (portal listesi)', 'sedas.kullanim', { ph: 'boşsa projeden' }) + alan('Bağlantı gücü (portal listesi)', 'sedas.baglantiGucu') + alan('Enerji müsaadesi türü', 'sedas.emTuru') + alan('Bağlantı hattı proje CRM no', 'sedas.crmNo') + alan('Bucak', 'sedas.bucak') + alan('Köy', 'sedas.koy') + alan('İç kapı no', 'sedas.icKapi') + alan('Başvuru açıklaması', 'sedas.aciklama', { ph: 'boşsa otomatik' }) + '</div></details>';
    h += '<section class="panel"><h3>Besleme ve kolon hatları</h3><div class="fields">' +
      alan('Ana sigorta', 'ayar.anaSigortaDurum', { secenek: [['', 'Var'], ['yok', 'Yok']] }) +
      alan('Ana sigorta (A)', 'ayar.anaSigortaA', { num: 1, ph: 'oto', not: 'Boşsa yüklemeye ve seçiciliğe göre otomatik seçilir' }) +
      alan('Kofre (yapı bağlantı kutusu)', 'ayar.kofre', { secenek: [['', 'Yok'], ['Var', 'Var']], not: 'SEDAŞ kofre uygulamıyor; gerekirse seçin. Tek sayaçlı yapıda kofre yapılmaz (EİTY md. 18)' }) +
      alan('Kofre sigortası (A)', 'ayar.kofreSigorta', { num: 1, ph: 'oto', not: 'Boşsa ana sigortadan seçici NH kademe' }) +
      alan('Ana sigorta tipi', 'ayar.anaTip', { secenek: [['', 'Kompakt şalter (TMŞ)'], ['C otomat', 'C otomat'], ['YKŞ', 'YKŞ (kompakt + kaçak akım, tek cihaz)']], not: 'C otomat: 63 A\'e kadar ve girişte Ik3 ≤ 10 kA ise; YKŞ: kolon şemasında tek sembol, akım ana sigortadan, mA ve kA aşağıdaki alanlardan; Kontrol uyarır' }) +
      alan('Aydınlatma linyesi kesiti', 'ayar.aydLinyeKesit', { secenek: [['2.5', '2,5 mm² (EİTY md. 52 d-ix)'], ['1.5', '1,5 mm² (10 A)']], not: 'Yönetmelik aydınlatma linyesi için 2,5 mm² ister; 1,5 seçilirse Kontrol uyarı verir. Gerilim düşümü yetmezse kesit kendiliğinden büyür' }) +
      alan('Ana besleme', 'ayar.anaBeslemeDurum', { secenek: [['', 'Var'], ['yok', 'Yok']] }) +
      alan('Ana besleme kesiti (mm²)', 'ayar.anaKesit', { num: 1, ph: 'oto', not: 'Boşsa yükleme, ana sigorta ve gerilim düşümüne göre otomatik seçilir' }) +
      alan('Ana besleme mesafesi (m)', 'ayar.anaBesMesafe', { num: 1, ph: A0.anaBesMesafe, not: 'Kofre → sayaç panosu' }) +
      alan('Ana besleme kablosu', 'ayar.kabloAna', { secenek: [['', 'NYY (varsayılan)']].concat(H.KABLOLAR.map(function (k) { return [k, k]; })) }) +
      alan('Kolon kablosu', 'ayar.kabloKolon', { secenek: [['', 'Nya (varsayılan)']].concat(H.KABLOLAR.map(function (k) { return [k, k]; })) }) +
      alan('Kolon ortam sıcaklığı (°C)', 'ayar.izSicaklik', { num: 1, ph: '30', not: 'Iz düzeltmesi, TS HD 60364-5-52 Çizelge B.52.14' }) +
      alan('Aynı boru / demetteki devre sayısı', 'ayar.izGrup', { num: 1, ph: '1', not: 'Gruplama katsayısı, Çizelge B.52.17' }) +
      alan('Binanın cinsi', 'ayar.binaCinsi', { secenek: [['', 'Diğer binalar']].concat(H.BINA_CINSLERI.slice(1)), not: 'İşyeri aydınlatma ve asansör eş zamanlılığı için' }) +
      alan('Sayaç panosu yeri', 'ayar.panoYer', { ph: 'Bina giriş holü', liste: ['Bina giriş holü', 'Merdiven altı', 'Merdiven boşluğu', 'Bina girişi dış cephe', 'Otopark girişi', 'Asansör yanı', 'Dükkan girişi', 'Bahçe duvarı (pano dolabı)'], not: 'Kolon şemasında ve pano detayında yazılır' }) + '</div>' +
      '<details class="gelismis"' + (dolu(Ay, ['panoKat', 'katYuk', 'kolonPay', 'kolonVars', 'linyeVars', 'duKumulatif', 'duMotor', 'duAnaDahil', 'duAnaNot', 'kolonBoy']) ? ' open' : '') + '><summary>Gelişmiş: mesafe varsayılanları ve ΔU sınırları</summary><div class="fields">' +
      alan('Sayaç panosu katı', 'ayar.panoKat', { secenek: [['', 'Zemin (varsayılan)']].concat(H.KATLAR.map(function (k) { return [k, k]; })) }) +
      alan('Kat yüksekliği (m)', 'ayar.katYuk', { num: 1, ph: A0.katYuk }) +
      alan('Yatay mesafe + pay (m)', 'ayar.kolonPay', { num: 1, ph: A0.kolonPay }) +
      alan('Varsayılan kolon mesafesi (m)', 'ayar.kolonVars', { num: 1, ph: A0.kolonVars, not: 'Katı girilmeyen abone için' }) +
      alan('Varsayılan linye mesafesi (m)', 'ayar.linyeVars', { num: 1, ph: A0.linyeVars }) +
      alan('ΔU sınırı aydınlatma / priz (%)', 'ayar.duKumulatif', { num: 1, ph: '1,5', not: 'Bina bağlantı kutusu → tüketici (EİTY md. 57)' }) +
      alan('ΔU sınırı motor devreleri (%)', 'ayar.duMotor', { num: 1, ph: '3' }) +
      alan('Ana besleme ΔU toplama', 'ayar.duAnaDahil', { secenek: [['', 'Katılmaz (ayrı ≤ %1,5)'], ['Evet', 'Katılır']], not: 'Örnek projelerde ayrı hesaplanır' }) + alan('Kolon şemasında kablo boyu', 'ayar.kolonBoy', { secenek: [['', 'Göster'], ['Gizle', 'Gizle']], not: 'Kablo kesitinin altına kolon hattı uzunluğu (m)' }) + alan('Ana besleme notu (enerji müsaadesi)', 'ayar.duAnaNot', { secenek: [['', 'Otomatik (güç artışında göster, yeni abonelikte gizle)'], ['Göster', 'Göster'], ['Gizle', 'Gizle']], not: 'Hesaplar sayfasında "Enerji müsaadesinden sonra AG bağlantı hattı projesinde gösterilecektir" notu' }) + '</div></details></section>';
    h += '</div><div class="stack">';
    h += '<section class="panel"><h3>Topraklama (kolon şeması)</h3><div class="fields">' +
      alan('Şebeke tipi', 'ayar.sebekeTipi', { secenek: [['', 'TT (varsayılan)'], 'TN-C-S', 'TN-S'] }) +
      alan('Ana topraklama iletkeni (mm²)', 'ayar.peKesit', { num: 1, ph: String((S.R && S.R.ayar && S.R.ayar.peKesitOto) || 16) + ' (otomatik)', not: 'Bara → PDB → topraklayıcı. Boşsa faz kesitinden: ≤35 mm² → 16, >35 → yarısı' }) +
      alan('Topraklama iletkeni döşemesi', 'ayar.peDoseme', { secenek: [['', 'Yalıtılmış / korozyona karşı korumalı'], ['Çıplak bakır', 'Toprak içinde çıplak bakır (en az 25 mm²)']] }) +
      alan('Ana eşpotansiyel iletkeni (mm²)', 'ayar.anaEsKesit', { uzman: true, num: 1, ph: String(Math.max(6, [6, 10, 16, 25].filter(function (k) { return k >= (+((S.R && S.R.ayar && S.R.ayar.peKesit) || 16) / 2); })[0] || 25)), not: 'PDB → su, gaz, ısıtma, hidrofor (½ PE, en az 6)' }) +
      alan('Banyo tamamlayıcı eşpotansiyel (mm²)', 'ayar.esKesit', { uzman: true, num: 1, ph: A0.esKesit }) +
      alan('PDB: doğalgaz tesisatı', 'ayar.esGaz', { uzman: true, secenek: [['', 'Var (varsayılan)'], 'Yok'] }) +
      alan('PDB: kalorifer / ısıtma', 'ayar.esIsitma', { uzman: true, secenek: [['', 'Var (varsayılan)'], 'Yok'] }) +
      alan('PDB: paratoner', 'ayar.esParatoner', { uzman: true, secenek: [['', 'Yok (varsayılan)'], 'Var'] }) +
      alan('PDB: diğer bağlantılar', 'ayar.esEk', { uzman: true, ph: 'ör. Güneş paneli konstrüksiyonu; Havalandırma kanalı', not: 'Noktalı virgülle ayırın' }) +
      alan('Topraklama şeridi', 'ayar.serit1', { uzman: true, ph: '2(30x3,5 mm)' }) +
      alan('Kazık', 'ayar.kazik1', { uzman: true, ph: 'Ø20 mm H=1.5m' }) +
      alan('Topraklayıcı', 'ayar.topraklayici', { uzman: true, ph: 'Temel Topraklamaya' }) + '</div>' +
      '<p class="note yalniz-basit" style="margin:8px 0 0">Eşpotansiyel kesitleri, PDB bağlantıları, şerit ve kazık varsayılanla çizilir; değiştirmek için üstteki <b>Basit</b> düğmesiyle Uzman görünüme geçin.</p></section>';
    h += '<details class="panel" open><summary><h3>Topraklama hesabı</h3></summary>' +
      '<p class="note" style="margin:0 0 10px">Girilen topraklayıcılar paralel hesaplanır: Re = 1 / (1/Rç + 1/Ri + 1/Rt). Kullanılmayanı boş bırakın; ayrı ρ boşsa genel ρ alınır.</p>' +
      '<div class="fields">' + alan('Toprak özdirenci ρ (Ω·m)', 'ayar.rho', { num: 1, ph: '100' }) + alan('Gömülme derinliği h (m)', 'ayar.gomulme', { num: 1, ph: '0,8' }) +
      alan('Sınır değer (Ω)', 'ayar.toprakSinir', { num: 1, ph: 'yönetmelik', not: 'Boş = RA·IΔn ≤ 50 V (Topraklamalar Yön. md. 8)' }) + '</div>' +
      '<p class="tp-alt">Topraklama çubukları (Rç)</p><div class="fields">' + alan('Çubuk adedi n', 'ayar.cubukN', { num: 1, ph: '4' }) + alan('Çubuk boyu L (m)', 'ayar.cubukL', { num: 1, ph: '1,5', not: 'Kolon şemasına ve topraklama planına da yazılır' }) +
      alan('Çubuk çapı d (mm)', 'ayar.cubukD', { num: 1, ph: '20' }) + alan('ρ çubuk (Ω·m)', 'ayar.rhoCubuk', { num: 1, ph: 'genel ρ' }) + '</div>' +
      '<p class="tp-alt">Çevre topraklaması iletkeni (Ri)</p><div class="fields">' + alan('İletken uzunluğu L (m)', 'ayar.cevreL', { num: 1, ph: 'yok' }) + alan('İletken çapı d (mm)', 'ayar.cevreD', { num: 1, ph: '8', not: '50 mm² Cu ≈ 8 mm' }) +
      alan('ρ çevre (Ω·m)', 'ayar.rhoCevre', { num: 1, ph: 'genel ρ' }) + '</div>' +
      '<p class="tp-alt">Temel topraklaması iletkeni (Rt)</p><div class="fields">' + alan('Şerit uzunluğu L (m)', 'ayar.temelL', { num: 1, ph: (S.P.ayar || {}).temelPlan > 0 ? 'çizimden ' + sayi(S.P.ayar.temelPlan, 1) : '2(a+b)' }) + alan('d (mm)', 'ayar.temelD', { num: 1, ph: '1,5', not: 'Şerit kalınlığının yarısı (30x3 → 1,5)' }) +
      alan('ρ temel (Ω·m)', 'ayar.rhoTemel', { num: 1, ph: 'genel ρ' }) + alan('Temel eni a (m)', 'ayar.temelA', { num: 1, not: 'Karşılaştırma hesapları için' }) + alan('Temel boyu b (m)', 'ayar.temelB', { num: 1 }) + '</div>' +
      '<div id="tpOzet" class="tp-ozet"></div>' + tprHtml() + '</details>';
    var kompAcik = dolu(Ay, ['kompEkle', 'kompBaz', 'kompCos1', 'kompCos2', 'kompKademe', 'kompCT', 'kompEsik', 'kompYapi', 'kompSvc', 'kompMono', 'kompReaktor']) || (S.R && S.R.komp && S.R.komp.gerekli);
    h += '<details class="panel"' + (kompAcik ? ' open' : '') + '><summary><h3>Kompanzasyon</h3></summary><div class="fields">' +
      alan('Kompanzasyon ekle', 'ayar.kompEkle', { secenek: [['', 'Hayır (yalnız eşik aşılırsa)'], ['1', 'Evet, ekle (ticarethane talep > 9 kW)']], not: (S.R && S.R.komp && S.R.komp.ekAday) ? 'Aday: ' + S.R.komp.ekAday + ' (talep gücü 9 kW üstü)' : 'Talep gücü 9 kW üstü konut dışı abone yok' }) +
      alan('Baz güç (W)', 'ayar.kompBaz', { num: 1, ph: 'oto', not: 'Boşsa en büyük konut dışı abonenin talep gücü' }) +
      alan('Mevcut cos φ', 'ayar.kompCos1', { num: 1, ph: '0,8' }) + alan('Hedef cos φ', 'ayar.kompCos2', { num: 1, ph: '0,99' }) +
      alan('Monofaze kondansatör (dengesiz yük)', 'ayar.kompYapi', { secenek: [['', 'Otomatik (tek fazlı yük payına göre)'], ['1', 'Evet: 3 monofaze kondansatör (L1-L2-L3)'], ['0', 'Hayır (yalnız trifaze kondansatör)']], not: (S.R && S.R.komp && S.R.komp.monoOneri && S.R.komp.abone) ? 'Tek fazlı yük payı %' + Math.round(S.R.komp.monoOneri.pay * 100) + ' (eşik %' + Math.round(S.R.komp.monoOneri.oran * 100) + ')' + (S.R.komp.monoOneri.durum === 'oner' ? ': monofaze kondansatör önerilir' : S.R.komp.monoOneri.durum === 'veriyok' ? ': ölçüt sağlanamadı (faz verisi yok)' : ': trifaze yeterli') : 'Kompanzasyonlu abone yok' }) +
      alan('Şönt reaktör + SVC sürücü', 'ayar.kompSvc', { secenek: [['', 'Hayır (ölçümle doğrulanınca ekleyin)'], ['1', 'Evet: SVC sürücü + 3 şönt reaktör']], not: 'Kapasitif yük (LED, UPS) varsa; otomatik eklenmez' }) +
      alan('Monofaze kondansatör (kVAr/faz)', 'ayar.kompMono', { num: 1, ph: '0,83' }) + alan('Şönt reaktör (kVAr/faz)', 'ayar.kompReaktor', { num: 1, ph: '1,5' }) +
      alan('Kademe sayısı', 'ayar.kompKademe', { secenek: [['', 'Otomatik (en az fazlalık)'], '6', '8', '10', '12'] }) +
      alan('Akım trafosu primer (A)', 'ayar.kompCT', { num: 1, ph: 'oto' }) + alan('Zorunluluk eşiği (kW)', 'ayar.kompEsik', { num: 1, ph: '9' }) + '</div></details>';
    h += '<details class="panel uzman"' + (dolu(Ay, ['ik3', 'trafoKVA', 'uk', 'pk', 'aboneKA', 'anaKA', 'linyeKA']) ? ' open' : '') + '><summary><h3>Şebeke ve kısa devre</h3></summary><div class="fields">' +
      alan('Şebeke Ik3 (kA)', 'ayar.ik3', { num: 1, ph: '—', not: 'Dağıtım şirketi bildirdiyse' }) +
      alan('Trafo gücü (kVA)', 'ayar.trafoKVA', { num: 1, ph: '—', not: 'Besleyen dağıtım trafosu; Ik3 yoksa', liste: ['50', '100', '160', '250', '400', '630', '800', '1000', '1250', '1600'] }) +
      alan('Trafo uk (%)', 'ayar.uk', { num: 1, ph: 'oto', not: 'Boşsa 630 kVA\'ya kadar %4, üstü %6' }) +
      alan('Trafo Pk (W)', 'ayar.pk', { num: 1, ph: 'tipik', not: 'Boşsa tipik değer' }) +
      alan('Daire panosu otomatları kA', 'ayar.linyeKA', { secenek: [['', 'Oto (6 kA, Ik büyükse üstü)'], ['3', '3 kA'], ['4.5', '4,5 kA'], ['6', '6 kA'], ['10', '10 kA']], not: 'Yükleme tablosu CİNSİ sütunu' }) +
      alan('Sayaç öncesi sigorta kA', 'ayar.aboneKA', { ph: 'oto', not: 'Boşsa hesaplanır; en az 10 kA' }) + alan('Giriş sigortası kA', 'ayar.anaKA', { ph: 'oto', not: 'Boşsa hesaplanır' }) + '</div>' +
      '<div id="ksOzet" class="note" style="margin-top:10px"></div></details>';
    h += '<section class="panel"><h3>Ek yükler (icmalde satırı olmayan)</h3><p class="note" style="margin:0 0 8px">Asansör, hidrofor, ortak alan gibi yükler talep hesabına girer.</p>' +
      '<div class="scroll"><table><thead><tr><th>Yük adı</th><th>Cinsi</th><th class="n">Kurulu (W)</th><th></th></tr></thead><tbody>' +
      (P.ekYukler || []).map(function (e, i) {
        return '<tr><td><input data-bind="ekYukler.' + i + '.ad" value="' + esc(e.ad) + '" aria-label="Yük adı"></td><td><select data-bind="ekYukler.' + i + '.cins" aria-label="Cinsi">' +
          H.CINSLER.map(function (c) { return '<option' + (c === e.cins ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></td>' +
          '<td><input class="num" inputmode="decimal" data-bind="ekYukler.' + i + '.kurulu" value="' + esc(e.kurulu) + '" aria-label="Kurulu güç"></td>' +
          '<td><button class="icon del" data-act="ekSil" data-i="' + i + '" aria-label="Sil" type="button">×</button></td></tr>';
      }).join('') + '</tbody></table></div><div class="row" style="margin-top:8px"><button class="btn sm" data-act="ekEkle" type="button">+ Ek yük</button></div></section>';
    h += '</div></div>';
    h += kuralPanel();
    main.innerHTML = h;
    hesapYenileProje(); projeSade();
  }
  // v161: Proje sekmesi: üstte bölüm gezintisi ve "bu projede" modülleri; eksik bilgisi olan bölümde kırmızı nokta
  function projeSade() {
    var bas = []; main.querySelectorAll('section.panel > h3, details.panel > summary > h3').forEach(function (h3, i) { var kap = h3.closest('section, details'); if (!kap || kap.closest('.uzman') && document.body.classList.contains('gorunum-basit')) return; kap.id = kap.id || 'pb-' + i; bas.push([kap.id, h3.childNodes[0] ? h3.childNodes[0].textContent.trim() : h3.textContent.trim(), kap.tagName === 'DETAILS']); });
    var eks = {}; hazirlikAdimlari().forEach(function (a) { if (a.ok || a.sekme !== 'proje') return; var id = ADIM_HEDEF[a.ad], el = id && document.getElementById(id), kap = el && el.closest('section.panel, details.panel'); if (kap) eks[kap.id] = 1; });
    Object.keys(eks).forEach(function (id) { var k = document.getElementById(id), h3 = k && k.querySelector('h3'); if (h3 && !h3.querySelector('.eksik-nokta')) h3.insertAdjacentHTML('beforeend', '<span class="eksik-nokta" title="Eksik bilgi var"></span>'); });
    var mod = [['zayif', 'Zayıf akım'], ['ges', 'Çatı GES'], ['agb', 'AG bağlantı hattı']];
    // v162: bölümler tek satırda sekme gibi (kayar, yapışkan); modüller aynı satırın sonunda
    var nav = '<nav class="proje-nav" aria-label="Proje bölümleri"><span class="pn-bol">' + bas.map(function (b) { return '<button type="button" class="pn-btn" data-act="projeBolum" data-id="' + b[0] + '" title="' + esc(b[1]) + '">' + esc(b[1].replace(/\s*\(.*\)\s*$/, '')) + (eks[b[0]] ? ' <span class="eksik-nokta"></span>' : '') + '</button>'; }).join('') + '</span></nav>';
    var modH = '<span class="pn-mod" title="Kapalı modüllerin sekmesi kenar menüde gizlenir"><span class="pn-lab">Bu projede ayrıca</span>' + mod.map(function (m) { var on = modulKullaniliyor(m[0]); return '<button type="button" class="pn-modbtn' + (on ? ' on' : '') + '" data-act="modul" data-m="' + m[0] + '" aria-pressed="' + on + '">' + (on ? '✓ ' : '+ ') + m[1] + '</button>'; }).join('') + '</span>';
    var h2 = main.querySelector('h2'); if (h2 && !main.querySelector('.pn-mod')) h2.insertAdjacentHTML('beforebegin', modH);   // başlığın sağında (h2 + .lead komşuluğu bozulmaz)
    var ilk = main.querySelector('#antet'); if (ilk) ilk.insertAdjacentHTML('beforebegin', nav);
  }
  // Proje sekmesi özet kartları: değer, alt bilgi ve durum rozeti (ok / warn / bad / bilgi)
  function ozetKartlar(R) {
    var a = R.ana, A = R.ayar, tp = R.toprak, K = R.kontrol;
    // v162: gösterge çubuğu g = { o: doluluk 0..1, s: sınır çizgisi 0..1, d: renk } ya da { parca: [[oran, renk]...] }
    var cubuk = function (g) {
      if (!g) return '';
      if (g.parca) return '<span class="ok-bar parca" aria-hidden="true">' + g.parca.filter(function (p) { return p[0] > 0; }).map(function (p) { return '<i class="' + p[1] + '" style="flex:' + p[0] + '"></i>'; }).join('') + '</span>';
      return '<span class="ok-bar" aria-hidden="true"><i class="' + (g.d || '') + '" style="width:' + Math.round(Math.max(0, Math.min(1, g.o)) * 1000) / 10 + '%"></i>' + (g.s != null ? '<b style="left:' + Math.round(g.s * 1000) / 10 + '%"></b>' : '') + '</span>';
    };
    var olcek = function (v, sinir) { var m = Math.max(sinir * 1.25, v * 1.05) || 1; return { o: v / m, s: sinir / m }; };
    var kart = function (lab, deger, alt, durum, rozet, act, gos) {
      var as = act ? act.split(':') : [];
      return '<' + (act ? 'button type="button" data-act="' + as[0] + '"' + (as[1] ? ' data-s="' + as[1] + '"' : '') : 'div') + ' class="ozet-kart ' + (durum || '') + '"><span class="ok-lab">' + esc(lab) + (rozet ? '<span class="chip ' + ({ ok: 'ok', warn: 'warn', bad: 'bad' }[durum] || '') + '">' + esc(rozet) + '</span>' : '') + '</span>' +
        '<span class="ok-deg">' + esc(deger) + '</span>' + cubuk(gos) + '<span class="ok-alt">' + alt + '</span></' + (act ? 'button' : 'div') + '>';
    };
    var kw = function (w) { return sayi(w / 1000, 2) + ' kW'; };
    var mxK = R.icmal.reduce(function (m, o) { return Math.max(m, o.kumulatif || 0); }, 0), kOk = R.icmal.every(function (o) { return (o.kumulatif || 0) <= (o.duSinir || A.duKumulatif) + 1e-9; });
    var kd = K.filter(function (k) { return k.ad === 'Kesme kapasitesi (ana / abone)'; })[0];
    var izOk = a.Iz != null && a.I <= a.Iz;
    var kr = K.filter(function (k) { return k.seviye === 'KRİTİK'; }).length, uy = K.filter(function (k) { return k.seviye === 'UYARI'; }).length;
    var eks = hazirlikAdimlari().filter(function (x) { return !x.ok && x.sekme !== 'kontrol'; });
    var sigD = !a.sigortaVar || !kd ? '' : (kd.seviye === 'KRİTİK' ? 'bad' : ''), besD = a.beslemeVar ? (izOk ? 'ok' : 'bad') : '';
    var abD = sigD === 'bad' || besD === 'bad' ? 'bad' : besD;
    var bosProje = !R.icmal.length && !(R.toplamKurulu > 0);   // henüz yük girilmemiş: hesaplanmış değer gösterme
    if (bosProje) return [
      kart('Kurulu / talep gücü', '—', 'abone ve yük eklenince hesaplanır', '', '', 'sekmeGit:aboneler'),
      kart('Ana sigorta ve besleme', '—', 'yükleme tablosundan seçilir', '', '', 'sekmeGit:aboneler'),
      kart('Gerilim düşümü', '—', 'abone ve linye eklenince hesaplanır', '', '', 'sekmeGit:aboneler'),
      kart('Proje kontrolü', eks.length ? eks.length + ' eksik bilgi' : 'Sorun yok', eks.length ? esc(eks.slice(0, 3).map(function (x) { return x.ad; }).join(' · ')) + ' · <u>ayrıntı</u>' : 'tüm kontroller uygun', eks.length ? 'warn' : 'ok', '', 'kontrolGit')
    ].join('');
    return [
      kart('Kurulu / talep gücü', kw(R.toplamKurulu), 'talep ' + esc(kw(R.toplamTalep)) + ' · g(n) = ' + sayi(R.g, 2) + ' · ' + R.icmal.length + ' abone' + (R.gucArtisi || R.mevcut.sayi ? ' · ilave ' + esc(kw(R.mevcut.ilave)) : ''), '', '', 'sekmeGit:icmal', R.toplamKurulu > 0 ? { o: R.toplamTalep / R.toplamKurulu } : null),
      kart('Ana sigorta ve besleme', (a.sigortaVar ? a.sigortaYazi + ' A' : 'sigorta yok') + (a.beslemeVar ? ' · ' + a.kabloYazi : ''),
        (a.beslemeVar ? 'I = ' + sayi(a.I, 1) + ' A' + (a.Iz != null ? (izOk ? ' ≤ ' : ' > ') + 'Iz ' + sayi(a.Iz) + ' A' : '') + ' · ' + sayi(a.L) + ' m' : 'ana besleme hattı yok') + (a.sigortaVar ? ' · ' + esc(a.kA + ' · ' + a.kar + ' KAR') : ''),
        abD, abD === 'bad' ? (sigD === 'bad' ? 'kesme kap. yetersiz' : 'akım aşıldı') : (abD === 'ok' ? 'uygun' : ''), 'sekmeGit:hesap',
        a.beslemeVar && a.Iz ? Object.assign(olcek(a.I, a.Iz), { d: izOk ? 'ok' : 'bad' }) : null),
      kart('Gerilim düşümü', '%' + sayi(mxK, 2), (A.duAnaDahil === 'Evet' ? 'en kötü abone (ana + kolon + linye)' : 'en kötü abone (kolon + linye)') + ' · sınır %' + sayi(A.duKumulatif, 1) + ' (motor %' + sayi(A.duMotor, 0) + ')' + (a.beslemeVar ? ' · ana %' + sayi(a.du, 2) : ''), R.icmal.length ? (kOk ? 'ok' : 'warn') : '', R.icmal.length ? (kOk ? 'uygun' : 'sınır aşıldı') : '', 'sekmeGit:hesap',
        R.icmal.length ? Object.assign(olcek(mxK, A.duKumulatif), { d: kOk ? 'ok' : 'warn' }) : null),
      kart('Proje kontrolü', kr ? kr + ' kritik' + (uy ? ' · ' + uy + ' uyarı' : '') : (uy ? uy + ' uyarı' : (eks.length ? eks.length + ' eksik bilgi' : 'Sorun yok')),
        kr || uy ? esc(K.filter(function (k) { return k.seviye === (kr ? 'KRİTİK' : 'UYARI'); }).slice(0, 2).map(function (k) { return k.ad; }).join(' · ')) + ' · <u>ayrıntı</u>'
          : (eks.length ? esc(eks.slice(0, 3).map(function (x) { return x.ad; }).join(' · ')) + ' · <u>ayrıntı</u>' : 'tüm kontroller uygun'), kr ? 'bad' : (uy || eks.length ? 'warn' : 'ok'), '', 'kontrolGit',
        { parca: [[kr, 'bad'], [uy, 'warn'], [K.length - kr - uy, 'ok']] })
    ].join('');
  }
  function hesapYenileProje() {
    var R = S.R; if (!R) return;
    var a = R.ana;
    var bs0 = $('#bedelSonuc'); if (bs0) bs0.innerHTML = bedelSonuc();
    $('#antet').innerHTML = ozetKartlar(R);
    var ph = function (id, v, kapali) { var e = document.getElementById(id); if (e) { e.placeholder = v == null ? '—' : String(v); e.disabled = !!kapali; } };
    var bosP = !R.icmal.length && !(R.toplamKurulu > 0);
    ph('f-ayar-anaSigortaA', bosP ? null : a.sigortaOto, !a.sigortaVar);
    ph('f-ayar-anaKesit', bosP ? null : a.kesitOto, !a.beslemeVar);
    ph('f-ayar-anaBesMesafe', A0.anaBesMesafe, !a.beslemeVar);
    var md = R.mevcut;
    ph('f-bilgi-mevcutSayi', md.sayiOto); ph('f-bilgi-mevcutGuc', Math.round(md.gucOto));
    var mdE = $('#mdOzet');
    if (mdE) mdE.innerHTML = 'Mevcut abone <b>' + md.sayi + '</b> · mevcut kurulu güç <b>' + sayi(md.guc) + ' W</b> · toplam kurulu güç ' + sayi(R.toplamKurulu) + ' W · <b>ilave kurulu güç ' + sayi(md.ilave) + ' W</b>';
    var tpE = $('#tpOzet'), tp = R.toprak;
    if (tpE) tpE.innerHTML = !tp.girildi ? 'Temel şeridi ya da çevre iletkeni uzunluğu (veya temel eni ve boyu) girilince hesaplanır.' :
      '<div class="tp-sat">' + (tp.n > 0 ? '<span>Rç = ' + sayi(tp.Rc1, 2) + ' / ' + tp.n + ' = <b>' + sayi(tp.Rc, 2) + ' Ω</b></span>' : '') + (tp.Ri > 0 ? '<span>Ri = <b>' + sayi(tp.Ri, 2) + ' Ω</b></span>' : '') +
      (tp.Rt > 0 ? '<span>Rt = <b>' + sayi(tp.Rt, 2) + ' Ω</b>' + (tp.ltOto ? ' (L = 2(a+b) = ' + sayi(tp.lt, 1) + ' m)' : tp.ltPlan ? ' (L = ' + sayi(tp.lt, 1) + ' m, çizimden)' : '') + '</span>' : '') + '</div>' +
      '<div class="tp-re">Re = <b>' + sayi(tp.Re, 2) + ' Ω</b> ' + (tp.sinirElle ? (tp.uygun ? '<span class="chip ok">&lt; ' + sayi(tp.sinir, tp.sinir % 1 ? 1 : 0) + ' Ω uygun</span>' : '<span class="chip bad">&gt; ' + sayi(tp.sinir, tp.sinir % 1 ? 1 : 0) + ' Ω uygun değil</span>')
        : '· RA·IΔn = ' + sayi(tp.Re, 2) + ' × ' + sayi(tp.IdN, 2) + ' A = <b>' + sayi(tp.Ut, 2) + ' V</b> ' + (tp.uygun ? '<span class="chip ok">≤ 50 V uygun</span>' : '<span class="chip bad">&gt; 50 V uygun değil</span>') + '<div class="note">TT sistem koşulu, Elektrik Tesislerinde Topraklamalar Yönetmeliği md. 8 (IΔn: en büyük kaçak akım rölesi; Re sınırı ' + sayi(tp.sinir, 1) + ' Ω)</div>') + '</div>' +
      (tp.A ? '<div class="note" style="margin-top:6px">Karşılaştırma (yalnız bilgi): temel 2ρ/πD = ' + sayi(tp.RtKonen, 2) + ' Ω · ağ (yönetmelik, Laurent) = ' + sayi(tp.Rlaurent, 2) + ' Ω · Sverak (IEEE 80) = ' + sayi(tp.Rsverak, 2) + ' Ω</div>' : '');
    tprYaz(); var k = R.kaynak, el = $('#ksOzet');
    if (el) el.innerHTML = k.bilinmiyor ? 'Kaynak bilinmiyor: trafo gücü ya da Ik3 girilince kısa devre akımı hesaplanır. Şu an yönetmelik asgari / varsayılan değerleri yazılıyor (giriş ' + esc(R.ana.kA || '') + ', sayaç öncesi ' + esc((R.icmal[0] || {}).kA || '10kA') + ').'
      : 'I"k3 = c·Un / (√3·Zk), c = ' + sayi(k.c, 2) + ', Un = ' + k.Un + ' V (TS EN 60909-0)' + (k.yol === 'trafo' ? ' · trafo uk %' + sayi(k.uk, 1) : '') +
        '<br>Giriş (bağlantı noktası): Zk = ' + sayi(k.Zs_mohm, 2) + ' mΩ → <b>' + sayi(k.ikKaynak, 2) + ' kA</b> · giriş sigortası kesme kapasitesi <b>' + esc(R.ana.sigortaVar ? R.ana.kA : '—') + '</b>' +
        '<br>Sayaç panosu: Zk = ' + sayi(k.Zp, 2) + ' mΩ → <b>' + sayi(k.ikPano, 2) + ' kA</b> (min ' + sayi(k.ikPanoMin, 2) + ' kA, darbe ip ' + sayi(k.ip, 2) + ' kA) · sayaç öncesi sigortalar <b>' + esc((R.icmal[0] || {}).kA || '') + '</b>';
  }

