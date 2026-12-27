/* Teknik kural sistemi: hesap motorunun kullandığı katsayılar, sınırlar ve tablolar kodun dışında, kaynağıyla birlikte.
   Her kural: kod, ad, değer, birim, kaynak, sürüm, geçerlilik, koşul (uygulanabilirlik), son doğrulama, durum, kapsam.
     durum : 'mevzuat'  - yönetmelik / tebliğ metninden
             'standart' - TS / EN / IEC / HD standardından
             'katalog'  - üretici kataloğu
             'şablon'   - kullanıcının Excel şablonundan (Yükleme İcmal Otomasyonu v35) ve dağıtım şirketi uygulamasından; resmî metinle ayrıca doğrulanmadı
             'varsayım' - mühendislik varsayımı / piyasa uygulaması; doğrulanmadı
     kapsam: 'genel' (her dağıtım bölgesi) ya da dağıtım şirketi kodu ('SEDAŞ'…)
   Dağıtım şirketi profilleri yalnızca genel kuralların ÜSTÜNE yazılan değerleri tutar; yeni şirket eklemek için PROFILLER'e bir kayıt
   eklemek yeterlidir (kod değişmez). Kullanıcının kendi değişiklikleri (müellif ayarı) profilin de üstüne yazılır.
   Tarayıcıda TuelsanKural, Node'da module.exports. */
(function (root) {
  'use strict';
  var EITY = 'Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle)';
  var EXCEL = 'Yükleme İcmal Otomasyonu Excel şablonu v35 (kullanıcının SEDAŞ uygulaması)';
  // ------------------------------------------------------------ tekil değerler (hesapta proje ayarı olarak kullanılır: A.<ayar>)
  var K = [
    // gerilim ve güç katsayısı
    { kod: 'gerilim.mono', ayar: 'U1', ad: 'Monofaze hesap gerilimi', deger: 230, birim: 'V', durum: 'varsayım', kaynak: 'AG şebeke anma gerilimi 230/400 V (TS EN 50160); İç Tesisler Yön. md. 57 a.3: U işletme gerilimi', not: 'v175: 220 V → 230 V (kullanıcı kararı; Excel şablonu 220 V idi)' },
    { kod: 'gerilim.tri', ayar: 'U3', ad: 'Trifaze hesap gerilimi', deger: 400, birim: 'V', durum: 'varsayım', kaynak: 'AG şebeke anma gerilimi 230/400 V (TS EN 50160); İç Tesisler Yön. md. 57 a.3: U işletme gerilimi (üç fazda faz arası)', not: 'v175: 380 V → 400 V (kullanıcı kararı; Excel şablonu 380 V idi)' },
    { kod: 'cos.genel', ayar: 'cos', ad: 'Güç katsayısı (genel)', deger: 0.8, birim: '-', durum: 'varsayım', kaynak: 'Kullanıcı kararı (yönetmelik değer vermez, md. 57 a.3)', not: 'v175: 0,9 → 0,8' },
    { kod: 'iletken.k.cu', ayar: 'k', ad: 'Bakır iletkenlik', deger: 56, birim: 'm/(Ω·mm²)', durum: 'standart', kaynak: 'Bakır özdirenci 0,0178 Ω·mm²/m (20 °C)' },
    { kod: 'iletken.k.du', ayar: 'kDu', ad: 'Bakır iletkenlik (gerilim düşümü hesabı)', deger: 50, birim: 'm/(Ω·mm²)', durum: 'mevzuat', kaynak: EITY + ' md. 57 a.3: bakır için X = 50 m/(Ω·mm²)', not: 'v186: gerilim düşümü yönetmelikteki 50 ile hesaplanır (önceden 56). Kısa devre hesabı 20 °C değeriyle (56) devam eder. 56 yazılırsa eski sonuçlar elde edilir.' },
    { kod: 'iletken.k.cu.sicak', ayar: 'kSicak', ad: 'Bakır iletkenlik (sıcak iletken)', deger: 48, birim: 'm/(Ω·mm²)', durum: 'varsayım', kaynak: 'Yaklaşık 70 °C iletken sıcaklığı' },
    // talep (eşzamanlılık)
    { kod: 'talep.konut.dilim', ayar: 'konutDilim', ad: 'Konut talep dilimi', deger: 8000, birim: 'W', durum: 'mevzuat', kaynak: EITY + ' md. 57 a.2', kosul: 'konut' },
    { kod: 'talep.konut.k1', ayar: 'konutK1', ad: 'Konut talep katsayısı (dilime kadar)', deger: 0.6, birim: '-', durum: 'mevzuat', kaynak: EITY + ' md. 57 a.2', kosul: 'konut, ilk 8 kW' },
    { kod: 'talep.konut.k2', ayar: 'konutK2', ad: 'Konut talep katsayısı (dilim üstü)', deger: 0.4, birim: '-', durum: 'mevzuat', kaynak: EITY + ' md. 57 a.2', kosul: 'konut, 8 kW üstü' },
    // gerilim düşümü
    { kod: 'secicilik.ana', ayar: 'anaSecOran', ad: 'Ana sigorta seçiciliği: ana sigorta ≥ en büyük sayaç önü sigorta × oran', deger: 1.6, birim: '×', durum: 'varsayım', kaynak: 'Yaygın pratik (akım seçiciliği, 1,6 oranı)', not: 'v165: önceden "bir kademe büyük"' },
    { kod: 'linye.ayd.kesit', ayar: 'aydLinyeKesit', ad: 'Aydınlatma linyesi kesiti (Cu)', deger: 2.5, birim: 'mm²', durum: 'mevzuat', kaynak: EITY + ' md. 52 d-ix; MEGEP Elektrik Tesisat Projeleri s. 38, 51', not: 'v203: 1,5 → 2,5 (kullanıcı kararı: yönetmeliğe göre). Lamba sortisi 1,5 mm² kalır. 1,5 seçilirse Kontrol UYARI verir' },
    { kod: 'linye.kesit.min', ayar: 'linyeMinKesit', ad: 'Aydınlatma ve priz linyesi en küçük kesiti (Cu)', deger: 2.5, birim: 'mm²', durum: 'mevzuat', kaynak: EITY + ' md. 52 d-ix, d-x', not: 'v170: önceden 10 A linye 1,5 mm² idi; sorti hattı 1,5 mm² kalır. 0 yazılırsa tablo değeri kullanılır' },
    { kod: 'talep.konut.min', ayar: 'konutMinTalep', ad: 'Konut eşzamanlı yük alt sınırı', deger: 3000, birim: 'W', durum: 'mevzuat', kaynak: EITY + ' md. 57 a.2', kosul: 'konut', not: 'v170. Köy, kasaba, imar planı olmayan alandaki tek ev ve yazlıkta uygulanmayabilir: 0 yazılırsa devre dışı' },
    { kod: 'du.kolon', ayar: 'duKolon', ad: 'Kolon hattı kesit seçiminde ΔU hedefi', deger: 1.5, birim: '%', durum: 'şablon', kaynak: EXCEL },
    { kod: 'du.kumulatif', ayar: 'duKumulatif', ad: 'Toplam ΔU sınırı (aydınlatma / priz)', deger: 1.5, birim: '%', durum: 'mevzuat', kaynak: EITY + ' md. 57', kosul: 'yapı bağlantı kutusu → tüketici' },
    { kod: 'du.motor', ayar: 'duMotor', ad: 'Toplam ΔU sınırı (motor)', deger: 3, birim: '%', durum: 'mevzuat', kaynak: EITY + ' md. 57', kosul: 'motorlu yük' },
    // abone, sayaç ve koruma (SEDAŞ uygulaması)
    { kod: 'faz.mono.sinir', ayar: 'monoSinir', ad: 'Monofaze abone üst sınırı (talep / bağlantı gücü)', deger: 5000, birim: 'W', durum: 'mevzuat', kaynak: EITY + ' md. 22', not: 'v195: faz-nötr arasına bağlanan yük en çok 5 kW; SEDAŞ uygulaması 5 kW talep gücü (kullanıcı teyidi, 19.12.2026). Abone kartında sayaç tipi elle Monofaze seçilirse uyarı verilir.' },
    { kod: 'faz.alt.sinir', ayar: 'altMonoSinir', ad: 'Alt pano beslemesi monofaze üst sınırı (kurulu)', deger: 9000, birim: 'W', durum: 'şablon', kaynak: EXCEL, not: 'v195: alt pano (dubleks üst kat vb.) beslemesinin faz sayısı; abone monofaze sınırından ayrı' },
    { kod: 'sayac.amper', ayar: 'sayacAmper', ad: 'Tek fazlı direkt sayaç amperi (In (Imaks))', deger: '5 (80)', birim: 'A', durum: 'standart', kaynak: 'Milli Akıllı Sayaç Sistemleri Teknik Şartnamesi (Aralık 2020, v11) madde 54: akım tablosu', not: 'v168: önceden 10 (80) (Excel şablonu)' },
    { kod: 'sayac.amper.tri', ayar: 'sayacAmperTri', ad: 'Üç fazlı direkt sayaç amperi (In (Imaks))', deger: '5 (100)', birim: 'A', durum: 'standart', kaynak: 'Milli Akıllı Sayaç Sistemleri Teknik Şartnamesi (Aralık 2020, v11) madde 54: akım tablosu', not: 'v168: önceden tek değer 10 (80) idi' },
    { kod: 'sayac.direkt.sinir', ayar: 'direktSinir', ad: 'Direkt sayaç üst sigorta sınırı (üstü X5)', deger: 80, birim: 'A', durum: 'şablon', kaynak: EXCEL, kapsam: 'SEDAŞ' },
    { kod: 'sayac.kombi.amper', ayar: 'kombiAmper', ad: 'Kombi sayaç amperi (In (Imaks))', deger: '5 (100)', birim: 'A', durum: 'standart', kaynak: 'Milli Akıllı Sayaç Sistemleri Teknik Şartnamesi (Aralık 2020, v11) madde 54: akım tablosu', not: 'v168: önceden 10 (100)' },
    { kod: 'sayac.kombi.sinir', ayar: 'kombiSinir', ad: 'Kombi sayaç üst sigorta sınırı', deger: 100, birim: 'A', durum: 'şablon', kaynak: EXCEL, kapsam: 'SEDAŞ' },
    { kod: 'kar.yeni', ayar: 'karYeni', ad: 'Abone kaçak akım rölesi (yeni)', deger: '30mA', birim: 'mA', durum: 'mevzuat', kaynak: 'Elektrik Tesislerinde Topraklamalar Yönetmeliği; ' + EITY },
    { kod: 'kar.mevcut', ayar: 'karMevcut', ad: 'Abone kaçak akım rölesi (mevcut)', deger: '30mA', birim: 'mA', durum: 'şablon', kaynak: EXCEL },
    { kod: 'kar.ana', ayar: 'anaKAR', ad: 'Ana kaçak akım (yangın koruma) rölesi', deger: '300mA', birim: 'mA', durum: 'şablon', kaynak: EXCEL, kapsam: 'SEDAŞ' },
    { kod: 'ka.abone', ayar: 'aboneKA', ad: 'Sayaç önü sigorta varsayılan kesme kapasitesi', deger: '10kA', birim: 'kA', durum: 'şablon', kaynak: EXCEL, not: 'Kısa devre hesabı varsa sigortaya ve Ik\'ya göre seçilir' },
    { kod: 'ka.ana', ayar: 'anaKA', ad: 'Ana kompakt varsayılan kesme kapasitesi', deger: '25kA', birim: 'kA', durum: 'şablon', kaynak: EXCEL, not: 'Kısa devre hesabı varsa Ik\'ya göre' },
    { kod: 'faz.dengesizlik', ayar: 'dengesizlik', ad: 'İzin verilen faz dengesizliği', deger: 0.15, birim: '-', durum: 'varsayım', kaynak: 'Mühendislik uygulaması' },
    // kesit
    { kod: 'kesit.min.mono', ayar: 'minMono', ad: 'Monofaze kolon en küçük kesiti', deger: 6, birim: 'mm²', durum: 'şablon', kaynak: EXCEL, kapsam: 'SEDAŞ' },
    { kod: 'kesit.min.tri', ayar: 'minTri', ad: 'Trifaze kolon en küçük kesiti', deger: 6, birim: 'mm²', durum: 'şablon', kaynak: EXCEL, kapsam: 'SEDAŞ' },
    { kod: 'kesit.min.al', ayar: 'minAl', ad: 'Alüminyum en küçük kesit', deger: 16, birim: 'mm²', durum: 'şablon', kaynak: EXCEL },
    { kod: 'es.min', ayar: 'esKesit', ad: 'Ana eşpotansiyel iletkeni en küçük kesiti', deger: 6, birim: 'mm² Cu', durum: 'standart', kaynak: 'HD 60364-5-54, 544.1' },
    // mesafe varsayılanları
    { kod: 'mesafe.kat', ayar: 'katYuk', ad: 'Kat yüksekliği (varsayılan)', deger: 3, birim: 'm', durum: 'varsayım', kaynak: 'Proje varsayılanı' },
    { kod: 'mesafe.kolonPay', ayar: 'kolonPay', ad: 'Kolon yatay mesafe + bağlantı payı', deger: 10, birim: 'm', durum: 'varsayım', kaynak: 'Proje varsayılanı' },
    { kod: 'mesafe.kolon', ayar: 'kolonVars', ad: 'Kolon mesafesi (kat bilinmiyorsa)', deger: 15, birim: 'm', durum: 'varsayım', kaynak: 'Proje varsayılanı' },
    { kod: 'mesafe.linye', ayar: 'linyeVars', ad: 'Linye mesafesi (girilmediyse)', deger: 15, birim: 'm', durum: 'varsayım', kaynak: 'Proje varsayılanı' },
    { kod: 'mesafe.anaBesleme', ayar: 'anaBesMesafe', ad: 'Ana besleme mesafesi (girilmediyse)', deger: 15, birim: 'm', durum: 'varsayım', kaynak: 'Proje varsayılanı' },
    // kompanzasyon
    { kod: 'komp.esik', ayar: 'kompEsik', ad: 'Kompanzasyon zorunluluk eşiği (konut dışı abone, sözleşme/talep gücü üstü)', deger: 9, birim: 'kW', durum: 'mevzuat', kaynak: 'SEDAŞ Dağıtım Direktörü açıklaması (31.08.2018): işletmelerde sözleşme gücü 9 kW üstü kompanzasyon zorunlu; EPDK Kurul Kararı 10961 md. 13: bağlantı gücü 9 kW\'a dâhil kadar olanlara reaktif tarife uygulanmaz', kapsam: 'SEDAŞ', not: 'Eski 29 kW şablon değeri bırakıldı. Resmî SEDAŞ şartnamesi bulunamadı; dayanak SEDAŞ\'ın yayımlanmış açıklamasıdır. Karşılaştırma talep (sözleşme) gücü ile yapılır, 9 kW dâhil muaftır' },
    { kod: 'komp.kondStd', ad: 'Trifaze kondansatör (400 V) en küçük standart güç; seri: 0,5 · 1 · 1,5 · 2,5 · 5 · 7,5 · 10 · 12,5 · 15 · 20 · 25', deger: 0.5, birim: 'kVAr', durum: 'katalog', kaynak: 'Grup Arge GA7201–GA7209, Entes ENT.CMD-400-0,5…12,5, Chint 799019–799025, Siemens MKP 400 V (1–5 kVAr)', kapsam: 'Türkiye', not: 'Kademe değeri bu serinin tek elemanı değilse standart kondansatörlerin toplamı olarak gösterilir (örn. 3 kVAr = 2,5 + 0,5)' },
    { kod: 'komp.ekle9', ad: 'SEDAŞ ticarethane: talep gücü bu değerin üstünde ise kompanzasyon zorunlu (abone kartında "hayır" ile istisna yapılabilir)', deger: 9, birim: 'kW (talep)', durum: 'mevzuat', kaynak: 'SEDAŞ Dağıtım Direktörü açıklaması (31.08.2018); EPDK Kurul Kararı 10961 md. 13 (9 kW dâhil muaf)', kapsam: 'SEDAŞ', not: 'komp.esik ile aynı değer; ticarethanede abone kartı sorusu bu eşiğin üstünde sorulur' },
    { kod: 'komp.monoOran', ayar: 'kompMonoOran', ad: 'Monofaze kondansatör önerisi: kompanzasyonlu abonenin tek fazlı yük payı eşiği', deger: 0.5, birim: '- (kurulu güç oranı)', durum: 'varsayım', kaynak: 'Mühendislik uygulaması; mevzuatta sayısal eşik bulunamadı', kapsam: 'Proje', not: 'Aşılırsa monofaze kondansatör + şönt reaktör (SVC) önerilir; kaynak: Entes kompanzasyon kataloğu (dengesiz yüklerde monofaze kondansatör)' },
    { kod: 'komp.sigK', ayar: 'kompSigK', ad: 'Kompanzasyon kademe sigortası katsayısı (sigorta ≥ k × kondansatör In)', deger: 1.7, birim: '× In', durum: 'mevzuat', kaynak: 'Reaktif Güç Kompanzasyonu Tesislerinin Hazırlanması Tebliği (RG 17.02.2000/23967): sigorta nominal kondansatör akımından %70 büyük; MEGEP Kompanzasyon Cihazları ve Montajı', kapsam: 'Türkiye', not: 'Gecikmeli (gG) tip; sonuç standart değere yuvarlanır, sabit alt sınır yoktur' },
    { kod: 'komp.muaf', ad: 'Reaktif enerji tarifesi muafiyeti: mesken, aydınlatma, tek faz ve kurulu güç', deger: 15, birim: 'kW (dâhil)', durum: 'mevzuat', kaynak: 'EPDK Kurul Kararı 10961 (RG 30.04.2022), Tarife Uygulamalarına İlişkin Usul ve Esaslar md. 13/1', kapsam: 'Türkiye', not: 'Bu değere kadar reaktif bedel uygulanmaz; kompanzasyon proje eşiği (komp.esik) ayrıdır. Bazı kaynaklardaki 9 kW, 2004 tarihli eski karara aittir' },
    { kod: 'komp.sinir50', ad: 'Reaktif bedel sınıf ayrımı: 50 kVA altı %33 endüktif / %20 kapasitif; 50 kVA ve üstü %20 / %15', deger: 50, birim: 'kVA', durum: 'mevzuat', kaynak: 'EPDK Kurul Kararı 10961 md. 13/2-3', kapsam: 'Türkiye', not: 'Sınır aşılırsa ölçülen reaktifin tamamına bedel uygulanır; 30 kW diye bir ayrım resmî metinde yoktur' },
    { kod: 'komp.teblig50', ad: 'Projede kompanzasyon: kurulu güç / besleme trafosu toplamı', deger: 50, birim: 'kVA', durum: 'mevzuat', kaynak: 'Elektrik Projelerinin Hazırlanması Tebliği, RG 17.02.2000/23967, md. 1 ve 5.1', kapsam: 'Türkiye', not: 'Cosφ hedefi 0,95–1,0 (5.1.1); röle dizisi toplamı ≥5 ve gerilim koruması (5.1.7); her grup ayrı sigorta+kontaktör, sigorta ≥1,7 x In, kapatma anahtarı 1,25–1,8 x In (5.1.8); ayrı pano (5.1.4). Aynı kaynakta 15 kW kurulu + 9 kW bağlantı gücüne kadar üç fazlı aboneler reaktif tarifeden muaf (9 kW\'ın kaynağı budur)' },
    { kod: 'komp.cos1', ayar: 'kompCos1', ad: 'Kompanzasyon öncesi cosφ', deger: 0.8, birim: '-', durum: 'varsayım', kaynak: 'Mühendislik varsayımı' },
    { kod: 'komp.cos2', ayar: 'kompCos2', ad: 'Hedef cosφ', deger: 0.99, birim: '-', durum: 'varsayım', kaynak: 'Mühendislik varsayımı' },
    // şebeke
    { kod: 'sebeke.tip', ayar: 'sebekeTipi', ad: 'Şebeke sistemi', deger: 'TT', birim: '-', durum: 'şablon', kaynak: 'SEDAŞ AG şebekesi uygulaması', kapsam: 'SEDAŞ' },
    { kod: 'sebeke.skq', ayar: 'skq', ad: 'OG şebeke kısa devre gücü (varsayılan)', deger: 500, birim: 'MVA', durum: 'varsayım', kaynak: 'IEC 60909 örnekleri' }
  ];
  // ------------------------------------------------------------ tablolar
  var T = {
    'sigorta.kademe': { ad: 'Sayaç önü / ana sigorta kademeleri', birim: 'A', durum: 'standart', kaynak: 'IEC 60898 / IEC 60947-2 standart anma akımları', deger: [16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250] },
    'kompakt.kademe': { ad: 'Kompakt şalter kademeleri', birim: 'A', durum: 'katalog', kaynak: 'Üretici katalogları (MCCB; ör. 3P 25 kA 16–63 A)', not: 'v165: 63 A altı eklendi (önceden 63 A\'dan başlıyordu)', deger: [16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250] },
    'akim.trafo': { ad: 'X5 sayaç akım trafoları', birim: 'A', durum: 'katalog', kaynak: 'Üretici katalogları', deger: [50, 75, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000] },
    'kesit.kolon': { ad: 'Kolon / besleme kesit kademeleri', birim: 'mm²', durum: 'standart', kaynak: 'TS IEC 60228', deger: [6, 10, 16, 25, 35, 50, 70, 95, 120] },
    'kesit.pe': { ad: 'Kesite karşılık koruma iletkeni', birim: 'mm²', durum: 'standart', kaynak: 'HD 60364-5-54 Çizelge 54.2', deger: [6, 10, 16, 16, 16, 25, 35, 50, 70] },
    'kablo.iz': { ad: 'Akım taşıma kapasitesi (kolon havada, ana besleme toprakta), sütun 1..8', birim: 'A', durum: 'katalog', kaynak: 'Vatan Kablo NYY / NAYY ürün sayfaları', deger: [
      [45, 43, 0, 0, 61, 59, 0, 0], [62, 59, 0, 0, 81, 79, 0, 0], [82, 79, 0, 0, 105, 102, 0, 0],
      [110, 106, 85, 82, 136, 133, 104, 102], [134, 129, 104, 100, 162, 159, 125, 123], [163, 157, 125, 119, 192, 188, 148, 144],
      [206, 199, 159, 152, 235, 232, 182, 179], [255, 246, 196, 186, 283, 280, 219, 215], [296, 285, 228, 216, 322, 318, 249, 245]] },
    'kablo.iz.nya': { ad: 'NYA (H07V) tek damarlı, boru içinde (B1), PVC 70 °C, 30 °C ortam: [kesit, 2 yüklü iletken (monofaze), 3 yüklü iletken (trifaze)]', birim: 'mm² / A', durum: 'standart', kaynak: 'DIN VDE 0298-4 Tablo 3 / TS HD 60364-5-52 Çizelge B.52.4 (B1)', deger: [[6, 41, 36], [10, 57, 50], [16, 76, 68], [25, 101, 89], [35, 125, 110], [50, 151, 134], [70, 192, 171], [95, 232, 207], [120, 269, 239]] },
    'kablo.vatan.yvv': { ad: 'YVV (NYY) 0,6/1 kV: [kesit, 2 damar havada, 2 damar toprakta, 3-4 damar havada, 3-4 damar toprakta, indirgenmiş nötr]', birim: 'mm² / A', durum: 'katalog', kaynak: 'Vatan Kablo (vatan.com.tr), TS IEC 60502-1', deger: [[1.5, 20, 29, 20, 27, 0], [2.5, 27, 38, 25, 36, 0], [4, 36, 49, 34, 47, 0], [6, 45, 61, 43, 59, 0], [10, 62, 81, 59, 79, 6], [16, 82, 105, 79, 102, 10],
      [25, 110, 136, 106, 133, 16], [35, 134, 162, 129, 159, 16], [50, 163, 192, 157, 188, 25], [70, 206, 235, 199, 232, 35], [95, 255, 283, 246, 280, 50], [120, 296, 322, 285, 318, 70],
      [150, 339, 362, 326, 359, 70], [185, 390, 410, 374, 406, 95], [240, 464, 476, 445, 473, 120], [300, 534, 538, 511, 535, 150]] },
    'kablo.vatan.yavv': { ad: 'YAVV (NAYY) 0,6/1 kV: aynı sütunlar', birim: 'mm² / A', durum: 'katalog', kaynak: 'Vatan Kablo (vatan.com.tr)', deger: [[25, 85, 104, 82, 102, 16], [35, 104, 125, 100, 123, 16], [50, 125, 148, 119, 144, 25], [70, 159, 182, 152, 179, 35], [95, 196, 219, 186, 215, 50], [120, 228, 249, 216, 245, 70],
      [150, 260, 280, 246, 275, 70], [185, 301, 318, 285, 313, 95], [240, 358, 370, 338, 364, 120], [300, 419, 422, 400, 419, 150]] },
    'kablo.tip': { ad: 'Kablo tipleri: [akım katsayısı, iletkenlik, malzeme]', birim: '-', durum: 'şablon', kaynak: EXCEL, deger: { Nya: [1, 56, 'Cu'], NYM: [1, 56, 'Cu'], NYY: [1, 56, 'Cu'], N2XH: [1.2, 56, 'Cu'], NHXMH: [1.2, 56, 'Cu'], N2XY: [1.2, 56, 'Cu'], NAYY: [0.78, 35, 'Al'], NA2XY: [0.94, 35, 'Al'] } },
    'linye.sigorta': { ad: 'Linye sigorta kademeleri', birim: 'A', durum: 'standart', kaynak: 'TS EN 60898-1', deger: [6, 10, 16, 20, 25, 32, 40, 50, 63] },
    'alt.sigorta': { ad: 'Alt pano / daire besleme sigorta kademeleri', birim: 'A', durum: 'standart', kaynak: 'TS EN 60898-1 / 60947 kademeleri', deger: [16, 20, 25, 32, 40, 50, 63] },
    'alt.kesit': { ad: 'Alt pano beslemesi: sigortaya karşılık Cu kesit', birim: 'mm²', durum: 'standart', kaynak: 'HD 60364-5-52 akım taşıma ve EİTY md. 52', deger: [2.5, 4, 4, 6, 10, 16, 16] },
    'linye.kesit': { ad: 'Linye sigortasına karşılık kesit (Cu)', birim: 'mm²', durum: 'standart', kaynak: 'HD 60364-5-52 akım taşıma (B2 döşeme) ve EİTY md. 52', deger: [1.5, 1.5, 2.5, 4, 4, 6, 10, 16, 16] },
    'ka.mcb': { ad: 'Linye otomatı kesme kapasitesi kademeleri', birim: 'kA', durum: 'standart', kaynak: 'TS EN 60898-1 (konut tipi 6 kA standart)', deger: [3, 4.5, 6, 10, 15, 25] },
    'ka.sayac.taban': { ad: 'Sayaç önü sigorta en küçük kesme kapasitesi (≤ 40 A)', birim: 'kA', durum: 'standart', kaynak: 'Elektrik İç Tesisleri Yönetmeliği md. 52/d-viii (kolon kesicileri ≥ 10 kA)', not: 'v173: önceden ≤ 32 A için 6 kA (piyasa varsayımı) idi', deger: 10 },
    'ka.mcb.taban': { ad: 'Linye otomatı en küçük kesme kapasitesi', birim: 'kA', durum: 'varsayım', kaynak: 'Piyasa uygulaması: konut tipi otomat 6 kA', deger: 6 },
    'ka.icu': { ad: 'Kesme kapasitesi kademeleri (Icu)', birim: 'kA', durum: 'standart', kaynak: 'IEC 60947-2', deger: [4.5, 6, 10, 15, 25, 36, 50, 70, 100] },
    'trafo.liste': { ad: 'Trafo gücü → anma akımı (yaklaşık)', birim: 'kVA / A', durum: 'katalog', kaynak: 'Dağıtım trafosu katalogları', deger: [[50, 1100], [100, 1750], [160, 2350], [250, 3250], [400, 4600], [630, 6500], [800, 8400], [1000, 10500], [1250, 13500], [1600, 17000], [2000, 21000], [2500, 26500]] },
    'linye.tur': { ad: 'Linye türleri: [anahtar, sorti sütunu, W/sorti, sabit güç, sigorta, eşik, eşikte sigorta, eğri]', birim: '-', durum: 'şablon', kaynak: EXCEL + ' (Ayarlar CY:DF)', deger: [
      ['Priz', 'PRİZ', 300, 0, 16, 0, 0, 'B'], ['Fırın', '', 0, 2000, 16, 0, 0, 'B'], ['Bulaşık', '', 0, 2500, 16, 0, 0, 'B'],
      ['Çamaşır', '', 0, 2500, 16, 0, 0, 'B'], ['Klima', '', 0, 0, 0, 0, 0, 'C'], ['Kompresör', '', 0, 0, 16, 0, 0, 'C'],
      ['Motor', '', 0, 0, 0, 0, 0, 'C'], ['Lift', '', 0, 0, 16, 0, 0, 'C'], ['Aydınlatma', '', 0, 0, 10, 0, 0, 'B'], ['Şarj', '', 0, 7400, 0, 0, 0, 'C'],
      ['Hidrofor', '', 0, 1000, 16, 0, 0, 'C']] },
    'sarj.sigorta': { ad: 'Elektrikli araç şarj ünitesi sigorta kademeleri', birim: 'A', durum: 'standart', kaynak: 'IEC 61851 / üretici etiketleri', deger: [16, 20, 25, 32, 40, 50, 63] },
    'cins.katsayi': { ad: 'Abone cinsleri: [cins, eşzamanlılık, cosφ]', birim: '-', durum: 'şablon', kaynak: EXCEL + '; asansör katsayısı bina cinsine göre ayrıca', deger: [['KONUT', 1, 0.8], ['TİCARETHANE', 1, 0.8], ['M.OTO', 1, 0.8], ['ORTAK ALAN', 1, 0.8], ['ASANSÖR', 0.55, 0.8],
      ['MEKANİK-YIL BOYU', 1, 0.8], ['MEKANİK-KIŞ', 1, 0.8], ['MEKANİK-YAZ', 1, 0.8], ['MUTFAK', 0.7, 0.8], ['DİĞER', 1, 0.8], ['EV ŞARJ', 1, 0.95]] },
    'esz.konut.gn': { ad: 'Konut sayısına göre eşzamanlılık g(n): [en az konut sayısı, katsayı]', birim: '-', durum: 'mevzuat', kaynak: EITY + ' md. 57 a.2 çizelgesi (3–5: 0,45 … 62 ve üzeri: 0,23); 1–2 daire için çizelge katsayı vermez, 1 alınır', not: 'v186: çizelge yönetmelikte böyledir; 2 daireden 3 daireye geçişte toplam eşzamanlı yük düşer. Metinde 5 daire hem 3–5 hem 5–10 aralığında geçer; 5 için 0,45 (büyük olan) kullanılır.', deger: [[1, 1], [3, 0.45], [6, 0.43], [11, 0.41], [16, 0.39], [21, 0.36], [26, 0.34], [31, 0.31], [36, 0.29], [41, 0.28], [46, 0.26], [51, 0.25], [56, 0.24], [62, 0.23]] },
    'esz.isyeri.ayd': { ad: 'İşyeri aydınlatma kademeleri (bina cinsine göre): [üst sınır W ya da kalan, katsayı]', birim: '-', durum: 'mevzuat', kaynak: EITY + ' md. 57 çizelgesi', deger: { 'Hastane': [[50000, 0.4], [null, 0.2]], 'Otel / motel / tatil köyü': [[20000, 0.5], [100000, 0.4], [null, 0.3]], 'Depo': [[12500, 1], [null, 0.5]] } },
    'esz.isyeri.priz': { ad: 'İşyeri priz kademeleri: ilk 10 kVA %100, kalanı %50', birim: '-', durum: 'mevzuat', kaynak: EITY + ' md. 57 çizelgesi', deger: [[10000, 1], [null, 0.5]] },
    'esz.asansor': { ad: 'Asansör eşzamanlılığı (bina cinsine göre)', birim: '-', durum: 'mevzuat', kaynak: EITY + ' md. 57 çizelgesi', deger: { 'Büro': 1, 'Otel / motel / tatil köyü': 1, 'Okul': 0.85, 'Hastane': 0.85, 'diğer': 0.55 } },
    'sayac.akilli': { ad: 'Akıllı sayaç: ortak panoda en az sayaç sayısı ve PRO başına sayaç', birim: 'adet', durum: 'mevzuat', kaynak: 'EPDK Akıllı Sayaç Usul ve Esasları (RG 05.12.2025/33098)', deger: { esik: 4, proBasina: 11 } },
    'linye.sorti': { ad: 'Linye başına en fazla sorti (tek faz)', birim: 'adet', durum: 'mevzuat', kaynak: EITY + ' md. 52 d/xiii', deger: { priz: 7, aydinlatma: 9 } },
    'aydinlatma.konut.linye': { ad: 'Konutta en az aydınlatma linyesi', birim: 'adet', durum: 'mevzuat', kaynak: EITY + ' md. 52 d/xi', deger: 2 },
    'aydinlatma.min.wm2': { ad: 'Aydınlatma hesabı yapılmayan küçük yapı birimlerinde en az aydınlatma gücü', birim: 'W/m²', durum: 'mevzuat', kaynak: EITY + ' md. 52 d/xi (EMO yayımı metinden okundu)', deger: 12 },
    'aydinlatma.E': { ad: 'Mahal adına göre önerilen aydınlık düzeyi', birim: 'lux', durum: 'standart', kaynak: 'TS EN 12464-1 tipik değerleri (konutları kapsamaz)', deger: [['ofis', 500], ['büro', 500], ['toplantı', 500], ['yönetim', 500], ['mağaza', 300], ['satış', 300], ['dükkan', 300], ['market', 300], ['vitrin', 500],
      ['depo', 150], ['arşiv', 200], ['koridor', 100], ['hol', 100], ['merdiven', 150], ['wc', 200], ['tuvalet', 200], ['lavabo', 200], ['restoran', 200], ['kafe', 200],
      ['mutfak', 500], ['bekleme', 200], ['otopark', 75], ['atölye', 300], ['imalat', 300], ['sınıf', 300], ['kuaför', 500], ['eczane', 500], ['banka', 500], ['muayene', 500]] },
    'jen.kva': { ad: 'Jeneratör standart güçleri', birim: 'kVA', durum: 'katalog', kaynak: 'Dizel jeneratör üretici katalogları (prime güç)', deger: [10, 15, 20, 30, 40, 50, 60, 80, 100, 125, 150, 200, 250, 300, 350, 400, 500, 630, 800, 1000, 1250, 1500, 2000] },
    'jen.kalkis': { ad: 'Motor yol verme yöntemine göre kalkış akımı katsayısı (x In)', birim: '-', durum: 'varsayım', kaynak: 'Tipik değerler; motor ve yol verici kataloğuyla doğrulanmalı', deger: { 'Direkt': 6, 'Yıldız-üçgen': 2.5, 'Yumuşak yolverici': 3, 'Hız kontrol (sürücü)': 1.5 } },
    'jen.ats': { ad: 'Otomatik transfer şalteri anma akımları', birim: 'A', durum: 'katalog', kaynak: 'Transfer şalteri üretici katalogları', deger: [25, 40, 63, 80, 100, 125, 160, 200, 250, 315, 400, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200] },
    'jen.varsayilan': { ad: 'Jeneratör hesabı varsayılanları: cosφ, rezerv %, kısa süreli kalkış kapasitesi (x anma), motor verimi, motor cosφ', birim: '-', durum: 'varsayım', kaynak: 'Mühendislik varsayımı; kullanıcı değiştirebilir', deger: { cos: 0.8, rezerv: 25, kisa: 2, eta: 0.9, cosM: 0.85 } },
    'ups.kva': { ad: 'UPS standart güçleri', birim: 'kVA', durum: 'katalog', kaynak: 'UPS üretici katalogları', deger: [1, 2, 3, 6, 10, 15, 20, 30, 40, 60, 80, 100, 120, 160, 200, 300, 400] },
    'ups.aku': { ad: '12 V akü blok kapasiteleri', birim: 'Ah', durum: 'katalog', kaynak: 'VRLA akü katalogları', deger: [7, 9, 12, 18, 26, 40, 55, 65, 100, 150, 200] },
    'ups.varsayilan': { ad: 'UPS hesabı varsayılanları: yük cosφ, rezerv %, süre (dk), DC gerilim, inverter verimi, deşarj derinliği', birim: '-', durum: 'varsayım', kaynak: 'Mühendislik varsayımı; kullanıcı değiştirebilir', deger: { pf: 0.9, rezerv: 25, sure: 15, vdc: 48, verim: 0.9, dod: 0.8 } },
    'aydinlatma.E.konut': { ad: 'Konut mahalleri için hedef aydınlık düzeyi', birim: 'lux', durum: 'varsayım', kaynak: 'Mutfak 250 lx: MEB MEGEP "Aydınlatma Projeleri" Tablo 1.2; diğerleri uygulama değeri (TS EN 12464-1 konutları kapsamaz), proje başına düzenlenebilir', deger: [['mutfak', 250, 'MEB MEGEP "Aydınlatma Projeleri" Tablo 1.2'], ['salon', 150], ['oturma', 150], ['yatak', 100], ['ebeveyn', 100], ['çocuk', 200], ['çalışma', 300], ['banyo', 150], ['duş', 150], ['antre', 100], ['giriş', 100], ['giyinme', 150], ['çamaşır', 150], ['kiler', 100], ['balkon', 50], ['teras', 50]] },
    'aydinlatma.yansima': { ad: 'Yansıma katsayıları (tavan / duvar / zemin) varsayılanı', birim: '-', durum: 'varsayım', kaynak: 'Açık renk tavan ve duvar, orta zemin: üretici tablolarındaki 0,7/0,5/0,2 sütunu', deger: '0.7/0.5/0.2' },
    'aydinlatma.shr': { ad: 'Armatür aralığı / montaj yüksekliği oranı (SHR) varsayılanı', birim: '-', durum: 'varsayım', kaynak: 'Üretici SHR NOM verisi yoksa 1,5 (doğrudan dağılımlı armatürlerde tipik)', deger: 1.5 },
    'aydinlatma.armatur': { ad: 'Armatür listesi: [ad, Φ (lm), güç (W), kaynak]', birim: 'lm / W', durum: 'varsayım', kaynak: 'Örnek projeler ve tipik LED değerleri; projede üretici kataloğundaki değerle değiştirin', deger: [
      ['LED armatür 1x27 W', 2700, 27, 'örnek proje'], ['Akkor telli armatür 100 W (J100W)', 1340, 100, 'örnek proje'], ['Akkor telli armatür 60 W (C60W)', 710, 60, 'örnek proje'],
      ['Akkor telli armatür 40 W (C40W)', 415, 40, 'örnek proje'], ['Avize 3x100 W (N3x100W)', 4020, 300, 'örnek proje'], ['Tasarruflu armatür 20 W (C20W / J20W)', 1200, 20, 'örnek proje'],
      ['Avize 3x15 W tasarruflu (N3x15W)', 2550, 45, 'örnek proje'],
      ['Aplik 60 W', 710, 60, 'sembol listesi'], ['Etanj armatür 100 W', 1340, 100, 'sembol listesi'], ['Fluoresan armatür 2x36 W', 6700, 72, 'sembol listesi'],
      ['Etanj fluoresan armatür 2x36 W', 6700, 72, 'sembol listesi'], ['Kare fluoresan armatür 4x18 W', 5400, 72, 'sembol listesi'], ['Yuvarlak fluoresan armatür 2x26 W', 3600, 52, 'sembol listesi'],
      ['Projektör LED 100 W', 10000, 100, 'sembol listesi'], ['Sodyum buharlı armatür 150 W', 14500, 150, 'sembol listesi'], ['Civa buharlı armatür 125 W', 6300, 125, 'sembol listesi'],
      ['LED panel 60x60 (40 W)', 4000, 40, 'tipik LED'], ['LED panel 30x120 (40 W)', 4000, 40, 'tipik LED'], ['LED downlight (18 W)', 1700, 18, 'tipik LED'], ['LED downlight (24 W)', 2300, 24, 'tipik LED'],
      ['LED etanj 120 cm (36 W)', 3600, 36, 'tipik LED'], ['LED lineer 150 cm (50 W)', 5500, 50, 'tipik LED'], ['LED high-bay (100 W)', 13000, 100, 'tipik LED'], ['LED high-bay (150 W)', 19500, 150, 'tipik LED']] },
    // üretici kullanım faktörü tabloları: k (oda indeksi) sütunları × yansıma (tavan/duvar/zemin) satırları. temel: 'lamba' (UF lamba akısına göre; Φ lamba akısı girilir) ya da 'armatur'
    'aydinlatma.uf': { ad: 'Üretici kullanım faktörü (UF) tabloları', birim: '-', durum: 'katalog', kaynak: 'Whitecroft Lighting fotometrik veri sayfası (whitecroftlighting.com, knowledge_source/page_287_1.pdf, erişim 2026-11-19)', deger: [
      { id: 'wc-maxima-600', ad: 'Whitecroft Broadspread Maxima 600×600 4×18 W T8', uretici: 'Whitecroft Lighting', temel: 'lamba', phi: 5400, W: 72, shr: 1.5, phiNot: 'Φ: 4 × 1350 lm T8 lamba akısı (tipik değer, lamba kataloğuyla doğrulayın); W: lamba gücü (balast hariç)',
        k: [0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5], yans: ['0.7/0.5/0.2', '0.5/0.3/0.2', '0/0/0'],
        uf: [[0.44, 0.50, 0.53, 0.56, 0.59, 0.62, 0.63, 0.65, 0.67], [0.41, 0.47, 0.51, 0.53, 0.56, 0.59, 0.60, 0.62, 0.63], [0.40, 0.45, 0.49, 0.51, 0.53, 0.55, 0.56, 0.58, 0.59]] },
      { id: 'wc-maxima-1200x300', ad: 'Whitecroft Broadspread Maxima 1200×300 2×36 W T8', uretici: 'Whitecroft Lighting', temel: 'lamba', phi: 6700, W: 72, shr: 1.5, phiNot: 'Φ: 2 × 3350 lm T8 lamba akısı (tipik değer, lamba kataloğuyla doğrulayın)',
        k: [0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5], yans: ['0.7/0.5/0.2', '0.5/0.3/0.2', '0/0/0'],
        uf: [[0.46, 0.51, 0.53, 0.56, 0.58, 0.60, 0.61, 0.63, 0.64], [0.44, 0.48, 0.51, 0.53, 0.56, 0.57, 0.58, 0.60, 0.61], [0.43, 0.47, 0.49, 0.51, 0.53, 0.54, 0.55, 0.56, 0.57]] },
      { id: 'wc-verona-600', ad: 'Whitecroft Broadspread Verona 600×600 4×18 W T8 (opal difüzör)', uretici: 'Whitecroft Lighting', temel: 'lamba', phi: 5400, W: 72, shr: 1.75, phiNot: 'Φ: 4 × 1350 lm T8 lamba akısı (tipik değer)',
        k: [1, 1.25, 1.5, 2, 2.5, 3, 4, 5], yans: ['0.7/0.5/0.2', '0.5/0.3/0.2', '0/0/0'],
        uf: [[0.47, 0.50, 0.53, 0.56, 0.58, 0.60, 0.61, 0.63], [0.43, 0.46, 0.48, 0.52, 0.54, 0.56, 0.58, 0.59], [0.39, 0.42, 0.44, 0.47, 0.49, 0.50, 0.52, 0.53]] }
    ] },
    'yangin.duman.R': { ad: 'Duman dedektörü en büyük algılama yarıçapı (düz tavan)', birim: 'm', durum: 'standart', kaynak: 'EN 54-14 (EMO ETUK 2023 bildirisi: V. Aktaş, \u201cYangın Algılama ve Yangın Alarm Sistemlerinin EN54-14 Standardı Doğrultusunda Tasarım ve Uygulama Yöntemleri\u201d), madde 6.5.2.3', deger: 6.2 },
    'yangin.isi.R': { ad: 'Isı dedektörü en büyük algılama yarıçapı (düz tavan)', birim: 'm', durum: 'standart', kaynak: 'EN 54-14 (EMO ETUK 2023 bildirisi: V. Aktaş, \u201cYangın Algılama ve Yangın Alarm Sistemlerinin EN54-14 Standardı Doğrultusunda Tasarım ve Uygulama Yöntemleri\u201d), madde 6.5.2.2', deger: 4.5 },
    'yangin.buton.yurume': { ad: 'Yangın ihbar butonuna en fazla yürüme mesafesi', birim: 'm', durum: 'standart', kaynak: 'TS CEN/TS 54-14 (aynı bildiriden); Binaların Yangından Korunması Hakkında Yönetmelik md. 75 yatay erişim için en çok 60 m verir (yönetmelik metninden okundu)', deger: 30 },
    'yangin.buton.h': { ad: 'Yangın ihbar butonu montaj yüksekliği', birim: 'm', durum: 'standart', kaynak: 'EN 54-14 (EMO ETUK 2023 bildirisi: V. Aktaş, \u201cYangın Algılama ve Yangın Alarm Sistemlerinin EN54-14 Standardı Doğrultusunda Tasarım ve Uygulama Yöntemleri\u201d), madde 6.5.4 (0,9–1,4 m, tercihen 1,2 m); yönetmelik 1,1–1,3 m', deger: { min: 1.1, max: 1.3, tercih: 1.2 } },
    'yangin.siren.dB': { ad: 'Sesli alarm en düşük ses düzeyi (genel / uyuyan kişi, yatak başı)', birim: 'dB(A)', durum: 'standart', kaynak: 'EN 54-14 (EMO ETUK 2023 bildirisi: V. Aktaş, \u201cYangın Algılama ve Yangın Alarm Sistemlerinin EN54-14 Standardı Doğrultusunda Tasarım ve Uygulama Yöntemleri\u201d), madde 6.6', deger: { genel: 65, uyku: 75 } },
    'yangin.siren.hesap': { ad: 'Siren ses düzeyi tahmini: sirenin 1 m\'deki düzeyi ve duvar başına kayıp', birim: 'dB', durum: 'varsayım', kaynak: 'Siren katalog değeri ve tipik iç duvar ses kaybı; ölçümle doğrulanmalı', deger: { L1m: 100, duvar: 10 } },
    'ges.mono.sinir': { ad: 'Tek fazlı (monofaze) bağlanabilecek en büyük üretim tesisi gücü', birim: 'kWe', durum: 'varsayım', deger: 5,
      kaynak: 'Lisanssız Elektrik Üretim Yönetmeliğinin Uygulanmasına Dair Tebliğ: "Kurulu gücü 5 kWe\'a eşit veya daha düşük olan üretim tesisi şebekeye AG seviyesinden tek fazlı olarak bağlanabilir." 2012 (RG 28229, md. 6.6) ve 2013 tebliğlerinde aynı hüküm; 2019 tebliğindeki (md. 5/2) metin ikincil kaynaktan okundu, Resmî Gazete metninden teyit edilmedi. Dağıtım şirketi farklı sınır uygulayabilir.' },
    'yangin.mahal': { ad: 'Mahale göre dedektör türü: ısı dedektörü (yanlış alarm riski: buhar / duman) ve dedektör konmayan ıslak hacimler', birim: '-', durum: 'varsayım', kaynak: 'EN 54-14\'ün yanlış alarm riskine göre dedektör seçimi ilkesi; mahal listesi uygulama değeridir', deger: { isi: ['mutfak', 'kazan', 'kalorifer', 'ocak', 'çamaşır', 'otopark'], yok: ['banyo', 'wc', 'duş', 'tuvalet', 'lavabo', 'sauna', 'hamam'] } },
    'aydinlatma.d': { ad: 'Kirlenme (eskime) katsayısı d = 1 / MF varsayılanı (MF = bakım faktörü 0,80)', birim: '-', durum: 'varsayım', kaynak: 'Lümen yöntemi uygulaması; TS EN 12464-1 bakım faktörünün projede belirtilmesini ister (temiz ortam, LED, yıllık temizlik için tipik MF 0,8)', deger: 1.25 }
  };
  // ------------------------------------------------------------ dağıtım şirketi profilleri (yalnız genelin üstüne yazılanlar)
  var PROFILLER = [
    { id: 'SEDAŞ', ad: 'Sakarya Elektrik Dağıtım (SEDAŞ)', durum: 'kullanımda', not: 'Kurallar kullanıcının SEDAŞ\'a onaylanmış projelerinden ve Excel şablonundan', ust: {} },
    { id: 'UEDAŞ', ad: 'Uludağ Elektrik Dağıtım (UEDAŞ)', durum: 'doğrulanmadı', not: 'Şirkete özgü kriter girilmedi: genel kurallar ve SEDAŞ şablonu değerleri kullanılır', ust: {} },
    { id: 'OEDAŞ', ad: 'Osmangazi Elektrik Dağıtım (OEDAŞ)', durum: 'doğrulanmadı', not: 'Şirkete özgü kriter girilmedi', ust: {} },
    { id: 'TREDAŞ', ad: 'Trakya Elektrik Dağıtım (TREDAŞ)', durum: 'doğrulanmadı', not: 'Şirkete özgü kriter girilmedi', ust: {} },
    { id: 'BEDAŞ', ad: 'Boğaziçi Elektrik Dağıtım (BEDAŞ)', durum: 'doğrulanmadı', not: 'Şirkete özgü kriter girilmedi', ust: {} },
    { id: 'Başkent EDAŞ', ad: 'Başkent Elektrik Dağıtım', durum: 'doğrulanmadı', not: 'Şirkete özgü kriter girilmedi', ust: {} },
    { id: 'Diğer', ad: 'Diğer dağıtım şirketi', durum: 'doğrulanmadı', not: 'Genel kurallar', ust: {} }
  ];
  var SURUM = '2026.11.18', DOGRULAMA = '2026-11-18';
  K.forEach(function (k) { k.kapsam = k.kapsam || 'genel'; k.surum = k.surum || SURUM; k.dogrulama = k.durum === 'varsayım' ? '' : (k.dogrulama || DOGRULAMA); k.gecerlilik = k.gecerlilik || ''; k.kosul = k.kosul || ''; });
  Object.keys(T).forEach(function (kod) { var t = T[kod]; t.kod = kod; t.kapsam = t.kapsam || 'genel'; t.surum = t.surum || SURUM; t.dogrulama = t.durum === 'varsayım' ? '' : (t.dogrulama || DOGRULAMA); });
  var KOD = {}; K.forEach(function (k) { KOD[k.kod] = k; });
  function profil(id) { for (var i = 0; i < PROFILLER.length; i++) if (PROFILLER[i].id === id) return PROFILLER[i]; return PROFILLER[0]; }
  function kopya(v) { return v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; }
  // tablo değeri (her çağrıda kopya: hesap tabloyu değiştiremez)
  function tablo(kod) { var t = T[kod]; if (!t) throw new Error('Tanımsız kural tablosu: ' + kod); return kopya(t.deger); }
  // tekil değer: kullanıcı üstü > profil üstü > genel
  function deger(kod, profilId, kullanici) {
    var k = KOD[kod]; if (!k) throw new Error('Tanımsız kural: ' + kod);
    var u = kullanici && kullanici[profilId || 'SEDAŞ'] && kullanici[profilId || 'SEDAŞ'][kod]; if (u != null && u !== '') return u;
    var p = profil(profilId); if (p.ust && p.ust[kod] != null) return p.ust[kod];
    return k.deger;
  }
  // hesap motorunun proje ayarı varsayılanları (A.<ayar>)
  function ayar(profilId, kullanici) { var o = {}; K.forEach(function (k) { if (k.ayar) o[k.ayar] = deger(k.kod, profilId, kullanici); }); return o; }
  // arayüz / rapor için düz liste: her kural ve tablonun kaynağı, hangi profilde hangi değer
  function liste(profilId, kullanici) {
    var p = profil(profilId);
    return K.map(function (k) { var v = deger(k.kod, p.id, kullanici), ku = kullanici && kullanici[p.id] && kullanici[p.id][k.kod] != null && kullanici[p.id][k.kod] !== '';
      return Object.assign({}, k, { tur: 'deger', gecerli: v, kaynakTur: ku ? 'kullanıcı' : (p.ust && p.ust[k.kod] != null ? 'profil' : 'genel') }); })
      .concat(Object.keys(T).map(function (kod) { return Object.assign({}, T[kod], { tur: 'tablo', gecerli: T[kod].deger, kaynakTur: 'genel' }); }));
  }
  // v195: mevzuat takibi — kuralların karşılaştırıldığı mevzuat metinleri ve denetim tarihi (yeni metin yayımlanınca güncellenir)
  var MEVZUAT = { denetim: '2026-12-19', notlar: [
    'Elektrik İç Tesisleri Yönetmeliği: 04.11.1984/18565 metni (değişiklikleriyle). TEDAŞ koordinasyonunda yenileme çalışması sürüyor; yeni metin yayımlanınca kurallar güncellenecek.',
    'Bina Yangın Yönetmeliği (RG 27.11.2026): 01.01.2028\'de yürürlüğe girer; o tarihe kadar 2007 tarihli Binaların Yangından Korunması Hakkında Yönetmelik geçerli.',
    'Elektrik Tesisleri Proje Yönetmeliği: son değişiklik 09.02.2025.'] };
  var api = { MEVZUAT: MEVZUAT, SURUM: SURUM, KURALLAR: K, TABLOLAR: T, PROFILLER: PROFILLER, profil: profil, tablo: tablo, deger: deger, ayar: ayar, liste: liste };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanKural = api;
})(typeof window !== 'undefined' ? window : this);
