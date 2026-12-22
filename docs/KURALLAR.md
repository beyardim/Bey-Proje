# BEY PROJE — Teknik kural sistemi (kurallar.js, sürüm 2026.11.18)

Hesap motorunun kullandığı katsayı, sınır ve tablolar `kurallar.js` dosyasında, kaynağıyla birlikte tutulur. Bu belge o dosyadan otomatik üretilir (`node docs/kurallar_belge.js`).

## Durum sınıfları

| Durum | Anlamı | Arayüzde |
|---|---|---|
| mevzuat | Yönetmelik / tebliğ metninden okundu | yeşil |
| standart | TS / EN / IEC / HD standardından | yeşil |
| katalog | Üretici kataloğundan | gri |
| şablon | Kullanıcının SEDAŞ'a onaylanmış Excel şablonundan; resmî metinle ayrıca doğrulanmadı | sarı |
| varsayım | Mühendislik varsayımı; doğrulanmadı | sarı |

Şablon ve varsayım değerleri hiçbir yerde "mevzuat şartı" olarak sunulmaz: hesap kayıtlarında (Kontrol → Hesap kayıtları) "varsayımlar" sütununda ayrıca yazılır.

## Kapsam ve profiller

Her kural `kapsam: 'genel'` ya da bir dağıtım şirketi kodudur (şu an yalnız SEDAŞ'a özgü olanlar işaretli). Proje sekmesindeki **Dağıtım bölgesi** profili seçer:

| Profil | Durum | Not |
|---|---|---|
| SEDAŞ | kullanımda | Kurallar kullanıcının SEDAŞ'a onaylanmış projelerinden ve Excel şablonundan |
| UEDAŞ | doğrulanmadı | Şirkete özgü kriter girilmedi: genel kurallar ve SEDAŞ şablonu değerleri kullanılır |
| OEDAŞ | doğrulanmadı | Şirkete özgü kriter girilmedi |
| TREDAŞ | doğrulanmadı | Şirkete özgü kriter girilmedi |
| BEDAŞ | doğrulanmadı | Şirkete özgü kriter girilmedi |
| Başkent EDAŞ | doğrulanmadı | Şirkete özgü kriter girilmedi |
| Diğer | doğrulanmadı | Genel kurallar |

Değer sırası: **proje ayarı** (ilgili sekmedeki alan) > **profil üstü** (`PROFILLER[].ust`) > **genel**. Yeni bir şirket (ör. UEDAŞ'ın kendi kompanzasyon eşiği) eklemek için kod değişmez:

```js
{ id: 'UEDAŞ', ad: 'Uludağ Elektrik Dağıtım (UEDAŞ)', durum: 'kullanımda', not: 'UEDAŞ … şartnamesi, 2026', ust: { 'komp.esik': 30 } }
```

Bir kuralın alanları: `kod, ad, deger, birim, kaynak, surum, gecerlilik, kosul, dogrulama (son doğrulama tarihi; varsayımda boş), durum, kapsam`; tekil değerlerde ayrıca `ayar` (hesap motorundaki proje ayarı adı).

## Tekil değerler

| Kod | Ad | Değer | Birim | Durum | Kapsam | Kaynak | Koşul / not |
|---|---|---|---|---|---|---|---|
| `gerilim.mono` | Monofaze hesap gerilimi | 230 | V | varsayım | genel | AG şebeke anma gerilimi 230/400 V (TS EN 50160); İç Tesisler Yön. md. 57 a.3: U işletme gerilimi | v175: 220 V → 230 V (kullanıcı kararı; Excel şablonu 220 V idi) |
| `gerilim.tri` | Trifaze hesap gerilimi | 400 | V | varsayım | genel | AG şebeke anma gerilimi 230/400 V (TS EN 50160); İç Tesisler Yön. md. 57 a.3: U işletme gerilimi (üç fazda faz arası) | v175: 380 V → 400 V (kullanıcı kararı; Excel şablonu 380 V idi) |
| `cos.genel` | Güç katsayısı (genel) | 0.8 | - | varsayım | genel | Kullanıcı kararı (yönetmelik değer vermez, md. 57 a.3) | v175: 0,9 → 0,8 |
| `iletken.k.cu` | Bakır iletkenlik | 56 | m/(Ω·mm²) | standart | genel | Bakır özdirenci 0,0178 Ω·mm²/m (20 °C) |  |
| `iletken.k.du` | Bakır iletkenlik (gerilim düşümü hesabı) | 50 | m/(Ω·mm²) | mevzuat | genel | Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle) md. 57 a.3: bakır için X = 50 m/(Ω·mm²) | v186: gerilim düşümü yönetmelikteki 50 ile hesaplanır (önceden 56). Kısa devre hesabı 20 °C değeriyle (56) devam eder. 56 yazılırsa eski sonuçlar elde edilir. |
| `iletken.k.cu.sicak` | Bakır iletkenlik (sıcak iletken) | 48 | m/(Ω·mm²) | varsayım | genel | Yaklaşık 70 °C iletken sıcaklığı |  |
| `talep.konut.dilim` | Konut talep dilimi | 8000 | W | mevzuat | genel | Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle) md. 57 a.2 | konut |
| `talep.konut.k1` | Konut talep katsayısı (dilime kadar) | 0.6 | - | mevzuat | genel | Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle) md. 57 a.2 | konut, ilk 8 kW |
| `talep.konut.k2` | Konut talep katsayısı (dilim üstü) | 0.4 | - | mevzuat | genel | Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle) md. 57 a.2 | konut, 8 kW üstü |
| `secicilik.ana` | Ana sigorta seçiciliği: ana sigorta ≥ en büyük sayaç önü sigorta × oran | 1.6 | × | varsayım | genel | Yaygın pratik (akım seçiciliği, 1,6 oranı) | v165: önceden "bir kademe büyük" |
| `linye.ayd.kesit` | Aydınlatma linyesi kesiti (Cu) | 1.5 | mm² | şablon | genel | Kullanıcı kararı (SEDAŞ projelerinde aydınlatma linyesi 3x1,5 mm², 10 A) | v197: EİTY md. 52 d-ix aydınlatma linyesi için en az 2,5 mm² ister; 1,5 seçiliyse Kontrol UYARI verir. 2,5 seçilirse yönetmelik değeri |
| `linye.kesit.min` | Aydınlatma ve priz linyesi en küçük kesiti (Cu) | 2.5 | mm² | mevzuat | genel | Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle) md. 52 d-ix, d-x | v170: önceden 10 A linye 1,5 mm² idi; sorti hattı 1,5 mm² kalır. 0 yazılırsa tablo değeri kullanılır |
| `talep.konut.min` | Konut eşzamanlı yük alt sınırı | 3000 | W | mevzuat | genel | Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle) md. 57 a.2 | konut; v170. Köy, kasaba, imar planı olmayan alandaki tek ev ve yazlıkta uygulanmayabilir: 0 yazılırsa devre dışı |
| `du.kolon` | Kolon hattı kesit seçiminde ΔU hedefi | 1.5 | % | şablon | genel | Yükleme İcmal Otomasyonu Excel şablonu v35 (kullanıcının SEDAŞ uygulaması) |  |
| `du.kumulatif` | Toplam ΔU sınırı (aydınlatma / priz) | 1.5 | % | mevzuat | genel | Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle) md. 57 | yapı bağlantı kutusu → tüketici |
| `du.motor` | Toplam ΔU sınırı (motor) | 3 | % | mevzuat | genel | Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle) md. 57 | motorlu yük |
| `faz.mono.sinir` | Monofaze abone üst sınırı (talep / bağlantı gücü) | 5000 | W | mevzuat | genel | Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle) md. 22 | v195: faz-nötr arasına bağlanan yük en çok 5 kW; SEDAŞ uygulaması 5 kW talep gücü (kullanıcı teyidi, 19.12.2026). Abone kartında sayaç tipi elle Monofaze seçilirse uyarı verilir. |
| `faz.alt.sinir` | Alt pano beslemesi monofaze üst sınırı (kurulu) | 9000 | W | şablon | genel | Yükleme İcmal Otomasyonu Excel şablonu v35 (kullanıcının SEDAŞ uygulaması) | v195: alt pano (dubleks üst kat vb.) beslemesinin faz sayısı; abone monofaze sınırından ayrı |
| `sayac.amper` | Tek fazlı direkt sayaç amperi (In (Imaks)) | 5 (80) | A | standart | genel | Milli Akıllı Sayaç Sistemleri Teknik Şartnamesi (Aralık 2020, v11) madde 54: akım tablosu | v168: önceden 10 (80) (Excel şablonu) |
| `sayac.amper.tri` | Üç fazlı direkt sayaç amperi (In (Imaks)) | 5 (100) | A | standart | genel | Milli Akıllı Sayaç Sistemleri Teknik Şartnamesi (Aralık 2020, v11) madde 54: akım tablosu | v168: önceden tek değer 10 (80) idi |
| `sayac.direkt.sinir` | Direkt sayaç üst sigorta sınırı (üstü X5) | 80 | A | şablon | SEDAŞ | Yükleme İcmal Otomasyonu Excel şablonu v35 (kullanıcının SEDAŞ uygulaması) |  |
| `sayac.kombi.amper` | Kombi sayaç amperi (In (Imaks)) | 5 (100) | A | standart | genel | Milli Akıllı Sayaç Sistemleri Teknik Şartnamesi (Aralık 2020, v11) madde 54: akım tablosu | v168: önceden 10 (100) |
| `sayac.kombi.sinir` | Kombi sayaç üst sigorta sınırı | 100 | A | şablon | SEDAŞ | Yükleme İcmal Otomasyonu Excel şablonu v35 (kullanıcının SEDAŞ uygulaması) |  |
| `kar.yeni` | Abone kaçak akım rölesi (yeni) | 30mA | mA | mevzuat | genel | Elektrik Tesislerinde Topraklamalar Yönetmeliği; Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle) |  |
| `kar.mevcut` | Abone kaçak akım rölesi (mevcut) | 30mA | mA | şablon | genel | Yükleme İcmal Otomasyonu Excel şablonu v35 (kullanıcının SEDAŞ uygulaması) |  |
| `kar.ana` | Ana kaçak akım (yangın koruma) rölesi | 300mA | mA | şablon | SEDAŞ | Yükleme İcmal Otomasyonu Excel şablonu v35 (kullanıcının SEDAŞ uygulaması) |  |
| `ka.abone` | Sayaç önü sigorta varsayılan kesme kapasitesi | 10kA | kA | şablon | genel | Yükleme İcmal Otomasyonu Excel şablonu v35 (kullanıcının SEDAŞ uygulaması) | Kısa devre hesabı varsa sigortaya ve Ik'ya göre seçilir |
| `ka.ana` | Ana kompakt varsayılan kesme kapasitesi | 25kA | kA | şablon | genel | Yükleme İcmal Otomasyonu Excel şablonu v35 (kullanıcının SEDAŞ uygulaması) | Kısa devre hesabı varsa Ik'ya göre |
| `faz.dengesizlik` | İzin verilen faz dengesizliği | 0.15 | - | varsayım | genel | Mühendislik uygulaması |  |
| `kesit.min.mono` | Monofaze kolon en küçük kesiti | 6 | mm² | şablon | SEDAŞ | Yükleme İcmal Otomasyonu Excel şablonu v35 (kullanıcının SEDAŞ uygulaması) |  |
| `kesit.min.tri` | Trifaze kolon en küçük kesiti | 6 | mm² | şablon | SEDAŞ | Yükleme İcmal Otomasyonu Excel şablonu v35 (kullanıcının SEDAŞ uygulaması) |  |
| `kesit.min.al` | Alüminyum en küçük kesit | 16 | mm² | şablon | genel | Yükleme İcmal Otomasyonu Excel şablonu v35 (kullanıcının SEDAŞ uygulaması) |  |
| `es.min` | Ana eşpotansiyel iletkeni en küçük kesiti | 6 | mm² Cu | standart | genel | HD 60364-5-54, 544.1 |  |
| `mesafe.kat` | Kat yüksekliği (varsayılan) | 3 | m | varsayım | genel | Proje varsayılanı |  |
| `mesafe.kolonPay` | Kolon yatay mesafe + bağlantı payı | 10 | m | varsayım | genel | Proje varsayılanı |  |
| `mesafe.kolon` | Kolon mesafesi (kat bilinmiyorsa) | 15 | m | varsayım | genel | Proje varsayılanı |  |
| `mesafe.linye` | Linye mesafesi (girilmediyse) | 15 | m | varsayım | genel | Proje varsayılanı |  |
| `mesafe.anaBesleme` | Ana besleme mesafesi (girilmediyse) | 15 | m | varsayım | genel | Proje varsayılanı |  |
| `komp.esik` | Kompanzasyon zorunluluk eşiği (konut dışı abone, sözleşme/talep gücü üstü) | 9 | kW | mevzuat | SEDAŞ | SEDAŞ Dağıtım Direktörü açıklaması (31.08.2018): işletmelerde sözleşme gücü 9 kW üstü kompanzasyon zorunlu; EPDK Kurul Kararı 10961 md. 13: bağlantı gücü 9 kW'a dâhil kadar olanlara reaktif tarife uygulanmaz | Eski 29 kW şablon değeri bırakıldı. Resmî SEDAŞ şartnamesi bulunamadı; dayanak SEDAŞ'ın yayımlanmış açıklamasıdır. Karşılaştırma talep (sözleşme) gücü ile yapılır, 9 kW dâhil muaftır |
| `komp.kondStd` | Trifaze kondansatör (400 V) en küçük standart güç; seri: 0,5 · 1 · 1,5 · 2,5 · 5 · 7,5 · 10 · 12,5 · 15 · 20 · 25 | 0.5 | kVAr | katalog | Türkiye | Grup Arge GA7201–GA7209, Entes ENT.CMD-400-0,5…12,5, Chint 799019–799025, Siemens MKP 400 V (1–5 kVAr) | Kademe değeri bu serinin tek elemanı değilse standart kondansatörlerin toplamı olarak gösterilir (örn. 3 kVAr = 2,5 + 0,5) |
| `komp.ekle9` | SEDAŞ ticarethane: talep gücü bu değerin üstünde ise kompanzasyon zorunlu (abone kartında "hayır" ile istisna yapılabilir) | 9 | kW (talep) | mevzuat | SEDAŞ | SEDAŞ Dağıtım Direktörü açıklaması (31.08.2018); EPDK Kurul Kararı 10961 md. 13 (9 kW dâhil muaf) | komp.esik ile aynı değer; ticarethanede abone kartı sorusu bu eşiğin üstünde sorulur |
| `komp.monoOran` | Monofaze kondansatör önerisi: kompanzasyonlu abonenin tek fazlı yük payı eşiği | 0.5 | - (kurulu güç oranı) | varsayım | Proje | Mühendislik uygulaması; mevzuatta sayısal eşik bulunamadı | Aşılırsa monofaze kondansatör + şönt reaktör (SVC) önerilir; kaynak: Entes kompanzasyon kataloğu (dengesiz yüklerde monofaze kondansatör) |
| `komp.sigK` | Kompanzasyon kademe sigortası katsayısı (sigorta ≥ k × kondansatör In) | 1.7 | × In | mevzuat | Türkiye | Reaktif Güç Kompanzasyonu Tesislerinin Hazırlanması Tebliği (RG 17.02.2000/23967): sigorta nominal kondansatör akımından %70 büyük; MEGEP Kompanzasyon Cihazları ve Montajı | Gecikmeli (gG) tip; sonuç standart değere yuvarlanır, sabit alt sınır yoktur |
| `komp.muaf` | Reaktif enerji tarifesi muafiyeti: mesken, aydınlatma, tek faz ve kurulu güç | 15 | kW (dâhil) | mevzuat | Türkiye | EPDK Kurul Kararı 10961 (RG 30.04.2022), Tarife Uygulamalarına İlişkin Usul ve Esaslar md. 13/1 | Bu değere kadar reaktif bedel uygulanmaz; kompanzasyon proje eşiği (komp.esik) ayrıdır. Bazı kaynaklardaki 9 kW, 2004 tarihli eski karara aittir |
| `komp.sinir50` | Reaktif bedel sınıf ayrımı: 50 kVA altı %33 endüktif / %20 kapasitif; 50 kVA ve üstü %20 / %15 | 50 | kVA | mevzuat | Türkiye | EPDK Kurul Kararı 10961 md. 13/2-3 | Sınır aşılırsa ölçülen reaktifin tamamına bedel uygulanır; 30 kW diye bir ayrım resmî metinde yoktur |
| `komp.teblig50` | Projede kompanzasyon: kurulu güç / besleme trafosu toplamı | 50 | kVA | mevzuat | Türkiye | Elektrik Projelerinin Hazırlanması Tebliği, RG 17.02.2000/23967, md. 1 ve 5.1 | Cosφ hedefi 0,95–1,0 (5.1.1); röle dizisi toplamı ≥5 ve gerilim koruması (5.1.7); her grup ayrı sigorta+kontaktör, sigorta ≥1,7 x In, kapatma anahtarı 1,25–1,8 x In (5.1.8); ayrı pano (5.1.4). Aynı kaynakta 15 kW kurulu + 9 kW bağlantı gücüne kadar üç fazlı aboneler reaktif tarifeden muaf (9 kW'ın kaynağı budur) |
| `komp.cos1` | Kompanzasyon öncesi cosφ | 0.8 | - | varsayım | genel | Mühendislik varsayımı |  |
| `komp.cos2` | Hedef cosφ | 0.99 | - | varsayım | genel | Mühendislik varsayımı |  |
| `sebeke.tip` | Şebeke sistemi | TT | - | şablon | SEDAŞ | SEDAŞ AG şebekesi uygulaması |  |
| `sebeke.skq` | OG şebeke kısa devre gücü (varsayılan) | 500 | MVA | varsayım | genel | IEC 60909 örnekleri |  |

## Tablolar

| Kod | Ad | Durum | Kapsam | Kaynak | Değer (özet) |
|---|---|---|---|---|---|
| `sigorta.kademe` | Sayaç önü / ana sigorta kademeleri | standart | genel | IEC 60898 / IEC 60947-2 standart anma akımları | 16, 20, 25, 32, 40, 50 … (13) |
| `kompakt.kademe` | Kompakt şalter kademeleri | katalog | genel | Üretici katalogları (MCCB; ör. 3P 25 kA 16–63 A) | 16, 20, 25, 32, 40, 50 … (13) |
| `akim.trafo` | X5 sayaç akım trafoları | katalog | genel | Üretici katalogları | 50, 75, 100, 150, 200, 250 … (12) |
| `kesit.kolon` | Kolon / besleme kesit kademeleri | standart | genel | TS IEC 60228 | 6, 10, 16, 25, 35, 50 … (9) |
| `kesit.pe` | Kesite karşılık koruma iletkeni | standart | genel | HD 60364-5-54 Çizelge 54.2 | 6, 10, 16, 16, 16, 25 … (9) |
| `kablo.iz` | Akım taşıma kapasitesi (kolon havada, ana besleme toprakta), sütun 1..8 | katalog | genel | Vatan Kablo NYY / NAYY ürün sayfaları | [45; 43; 0; 0; 61; 59; 0; 0], [62; 59; 0; 0; 81; 79; 0; 0], [82; 79; 0; 0; 105; 102; 0; 0], [110; 106; 85; 82; 136; 133; 104; 102], [134; 129; 104; 100; 162; 159; 125; 123], [163; 157; 125; 119; 192; 188; 148; 144] … (9) |
| `kablo.iz.nya` | NYA (H07V) tek damarlı, boru içinde (B1), PVC 70 °C, 30 °C ortam: [kesit, 2 yüklü iletken (monofaze), 3 yüklü iletken (trifaze)] | standart | genel | DIN VDE 0298-4 Tablo 3 / TS HD 60364-5-52 Çizelge B.52.4 (B1) | [6; 41; 36], [10; 57; 50], [16; 76; 68], [25; 101; 89], [35; 125; 110], [50; 151; 134] … (9) |
| `kablo.vatan.yvv` | YVV (NYY) 0,6/1 kV: [kesit, 2 damar havada, 2 damar toprakta, 3-4 damar havada, 3-4 damar toprakta, indirgenmiş nötr] | katalog | genel | Vatan Kablo (vatan.com.tr), TS IEC 60502-1 | [1.5; 20; 29; 20; 27; 0], [2.5; 27; 38; 25; 36; 0], [4; 36; 49; 34; 47; 0], [6; 45; 61; 43; 59; 0], [10; 62; 81; 59; 79; 6], [16; 82; 105; 79; 102; 10] … (16) |
| `kablo.vatan.yavv` | YAVV (NAYY) 0,6/1 kV: aynı sütunlar | katalog | genel | Vatan Kablo (vatan.com.tr) | [25; 85; 104; 82; 102; 16], [35; 104; 125; 100; 123; 16], [50; 125; 148; 119; 144; 25], [70; 159; 182; 152; 179; 35], [95; 196; 219; 186; 215; 50], [120; 228; 249; 216; 245; 70] … (10) |
| `kablo.tip` | Kablo tipleri: [akım katsayısı, iletkenlik, malzeme] | şablon | genel | Yükleme İcmal Otomasyonu Excel şablonu v35 (kullanıcının SEDAŞ uygulaması) | Nya: [1,56,"Cu"], NYM: [1,56,"Cu"], NYY: [1,56,"Cu"], N2XH: [1.2,56,"Cu"], NHXMH: [1.2,56,"Cu"] … |
| `linye.sigorta` | Linye sigorta kademeleri | standart | genel | TS EN 60898-1 | 6, 10, 16, 20, 25, 32 … (9) |
| `alt.sigorta` | Alt pano / daire besleme sigorta kademeleri | standart | genel | TS EN 60898-1 / 60947 kademeleri | 16, 20, 25, 32, 40, 50 … (7) |
| `alt.kesit` | Alt pano beslemesi: sigortaya karşılık Cu kesit | standart | genel | HD 60364-5-52 akım taşıma ve EİTY md. 52 | 2.5, 4, 4, 6, 10, 16 … (7) |
| `linye.kesit` | Linye sigortasına karşılık kesit (Cu) | standart | genel | HD 60364-5-52 akım taşıma (B2 döşeme) ve EİTY md. 52 | 1.5, 1.5, 2.5, 4, 4, 6 … (9) |
| `ka.mcb` | Linye otomatı kesme kapasitesi kademeleri | standart | genel | TS EN 60898-1 (konut tipi 6 kA standart) | 3, 4.5, 6, 10, 15, 25 |
| `ka.sayac.taban` | Sayaç önü sigorta en küçük kesme kapasitesi (≤ 40 A) | standart | genel | Elektrik İç Tesisleri Yönetmeliği md. 52/d-viii (kolon kesicileri ≥ 10 kA) | 10 |
| `ka.mcb.taban` | Linye otomatı en küçük kesme kapasitesi | varsayım | genel | Piyasa uygulaması: konut tipi otomat 6 kA | 6 |
| `ka.icu` | Kesme kapasitesi kademeleri (Icu) | standart | genel | IEC 60947-2 | 4.5, 6, 10, 15, 25, 36 … (9) |
| `trafo.liste` | Trafo gücü → anma akımı (yaklaşık) | katalog | genel | Dağıtım trafosu katalogları | [50; 1100], [100; 1750], [160; 2350], [250; 3250], [400; 4600], [630; 6500] … (12) |
| `linye.tur` | Linye türleri: [anahtar, sorti sütunu, W/sorti, sabit güç, sigorta, eşik, eşikte sigorta, eğri] | şablon | genel | Yükleme İcmal Otomasyonu Excel şablonu v35 (kullanıcının SEDAŞ uygulaması) (Ayarlar CY:DF) | [Priz; PRİZ; 300; 0; 16; 0; 0; B], [Fırın; ; 0; 2000; 16; 0; 0; B], [Bulaşık; ; 0; 2500; 16; 0; 0; B], [Çamaşır; ; 0; 2500; 16; 0; 0; B], [Klima; ; 0; 0; 0; 0; 0; C], [Kompresör; ; 0; 0; 16; 0; 0; C] … (11) |
| `sarj.sigorta` | Elektrikli araç şarj ünitesi sigorta kademeleri | standart | genel | IEC 61851 / üretici etiketleri | 16, 20, 25, 32, 40, 50 … (7) |
| `cins.katsayi` | Abone cinsleri: [cins, eşzamanlılık, cosφ] | şablon | genel | Yükleme İcmal Otomasyonu Excel şablonu v35 (kullanıcının SEDAŞ uygulaması); asansör katsayısı bina cinsine göre ayrıca | [KONUT; 1; 0.8], [TİCARETHANE; 1; 0.8], [M.OTO; 1; 0.8], [ORTAK ALAN; 1; 0.8], [ASANSÖR; 0.55; 0.8], [MEKANİK-YIL BOYU; 1; 0.8] … (11) |
| `esz.konut.gn` | Konut sayısına göre eşzamanlılık g(n): [en az konut sayısı, katsayı] | mevzuat | genel | Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle) md. 57 a.2 çizelgesi (3–5: 0,45 … 62 ve üzeri: 0,23); 1–2 daire için çizelge katsayı vermez, 1 alınır | [1; 1], [3; 0.45], [6; 0.43], [11; 0.41], [16; 0.39], [21; 0.36] … (14) |
| `esz.isyeri.ayd` | İşyeri aydınlatma kademeleri (bina cinsine göre): [üst sınır W ya da kalan, katsayı] | mevzuat | genel | Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle) md. 57 çizelgesi | Hastane: [[50000,0.4],[null,0.2]], Otel / motel / tatil köyü: [[20000,0.5],[100000,0.4],[null,0.3]], Depo: [[12500,1],[null,0.5]] |
| `esz.isyeri.priz` | İşyeri priz kademeleri: ilk 10 kVA %100, kalanı %50 | mevzuat | genel | Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle) md. 57 çizelgesi | [10000; 1], [; 0.5] |
| `esz.asansor` | Asansör eşzamanlılığı (bina cinsine göre) | mevzuat | genel | Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle) md. 57 çizelgesi | Büro: 1, Otel / motel / tatil köyü: 1, Okul: 0.85, Hastane: 0.85, diğer: 0.55 |
| `sayac.akilli` | Akıllı sayaç: ortak panoda en az sayaç sayısı ve PRO başına sayaç | mevzuat | genel | EPDK Akıllı Sayaç Usul ve Esasları (RG 05.12.2025/33098) | esik: 4, proBasina: 11 |
| `linye.sorti` | Linye başına en fazla sorti (tek faz) | mevzuat | genel | Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle) md. 52 d/xiii | priz: 7, aydinlatma: 9 |
| `aydinlatma.konut.linye` | Konutta en az aydınlatma linyesi | mevzuat | genel | Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle) md. 52 d/xi | 2 |
| `aydinlatma.min.wm2` | Aydınlatma hesabı yapılmayan küçük yapı birimlerinde en az aydınlatma gücü | mevzuat | genel | Elektrik İç Tesisleri Yönetmeliği (RG 04.11.1984/18565, değişiklikleriyle) md. 52 d/xi (EMO yayımı metinden okundu) | 12 |
| `aydinlatma.E` | Mahal adına göre önerilen aydınlık düzeyi | standart | genel | TS EN 12464-1 tipik değerleri (konutları kapsamaz) | [ofis; 500], [büro; 500], [toplantı; 500], [yönetim; 500], [mağaza; 300], [satış; 300] … (29) |
| `jen.kva` | Jeneratör standart güçleri | katalog | genel | Dizel jeneratör üretici katalogları (prime güç) | 10, 15, 20, 30, 40, 50 … (23) |
| `jen.kalkis` | Motor yol verme yöntemine göre kalkış akımı katsayısı (x In) | varsayım | genel | Tipik değerler; motor ve yol verici kataloğuyla doğrulanmalı | Direkt: 6, Yıldız-üçgen: 2.5, Yumuşak yolverici: 3, Hız kontrol (sürücü): 1.5 |
| `jen.ats` | Otomatik transfer şalteri anma akımları | katalog | genel | Transfer şalteri üretici katalogları | 25, 40, 63, 80, 100, 125 … (19) |
| `jen.varsayilan` | Jeneratör hesabı varsayılanları: cosφ, rezerv %, kısa süreli kalkış kapasitesi (x anma), motor verimi, motor cosφ | varsayım | genel | Mühendislik varsayımı; kullanıcı değiştirebilir | cos: 0.8, rezerv: 25, kisa: 2, eta: 0.9, cosM: 0.85 |
| `ups.kva` | UPS standart güçleri | katalog | genel | UPS üretici katalogları | 1, 2, 3, 6, 10, 15 … (17) |
| `ups.aku` | 12 V akü blok kapasiteleri | katalog | genel | VRLA akü katalogları | 7, 9, 12, 18, 26, 40 … (11) |
| `ups.varsayilan` | UPS hesabı varsayılanları: yük cosφ, rezerv %, süre (dk), DC gerilim, inverter verimi, deşarj derinliği | varsayım | genel | Mühendislik varsayımı; kullanıcı değiştirebilir | pf: 0.9, rezerv: 25, sure: 15, vdc: 48, verim: 0.9 … |
| `aydinlatma.E.konut` | Konut mahalleri için hedef aydınlık düzeyi | varsayım | genel | Mutfak 250 lx: MEB MEGEP "Aydınlatma Projeleri" Tablo 1.2; diğerleri uygulama değeri (TS EN 12464-1 konutları kapsamaz), proje başına düzenlenebilir | [mutfak; 250; MEB MEGEP "Aydınlatma Projeleri" Tablo 1.2], [salon; 150], [oturma; 150], [yatak; 100], [ebeveyn; 100], [çocuk; 200] … (16) |
| `aydinlatma.yansima` | Yansıma katsayıları (tavan / duvar / zemin) varsayılanı | varsayım | genel | Açık renk tavan ve duvar, orta zemin: üretici tablolarındaki 0,7/0,5/0,2 sütunu | 0.7/0.5/0.2 |
| `aydinlatma.shr` | Armatür aralığı / montaj yüksekliği oranı (SHR) varsayılanı | varsayım | genel | Üretici SHR NOM verisi yoksa 1,5 (doğrudan dağılımlı armatürlerde tipik) | 1.5 |
| `aydinlatma.armatur` | Armatür listesi: [ad, Φ (lm), güç (W), kaynak] | varsayım | genel | Örnek projeler ve tipik LED değerleri; projede üretici kataloğundaki değerle değiştirin | [LED armatür 1x27 W; 2700; 27; örnek proje], [Akkor telli armatür 100 W (J100W); 1340; 100; örnek proje], [Akkor telli armatür 60 W (C60W); 710; 60; örnek proje], [Akkor telli armatür 40 W (C40W); 415; 40; örnek proje], [Avize 3x100 W (N3x100W); 4020; 300; örnek proje], [Tasarruflu armatür 20 W (C20W / J20W); 1200; 20; örnek proje] … (24) |
| `aydinlatma.uf` | Üretici kullanım faktörü (UF) tabloları | katalog | genel | Whitecroft Lighting fotometrik veri sayfası (whitecroftlighting.com, knowledge_source/page_287_1.pdf, erişim 2026-11-19) | [object Object], [object Object], [object Object] |
| `yangin.duman.R` | Duman dedektörü en büyük algılama yarıçapı (düz tavan) | standart | genel | EN 54-14 (EMO ETUK 2023 bildirisi: V. Aktaş, “Yangın Algılama ve Yangın Alarm Sistemlerinin EN54-14 Standardı Doğrultusunda Tasarım ve Uygulama Yöntemleri”), madde 6.5.2.3 | 6.2 |
| `yangin.isi.R` | Isı dedektörü en büyük algılama yarıçapı (düz tavan) | standart | genel | EN 54-14 (EMO ETUK 2023 bildirisi: V. Aktaş, “Yangın Algılama ve Yangın Alarm Sistemlerinin EN54-14 Standardı Doğrultusunda Tasarım ve Uygulama Yöntemleri”), madde 6.5.2.2 | 4.5 |
| `yangin.buton.yurume` | Yangın ihbar butonuna en fazla yürüme mesafesi | standart | genel | TS CEN/TS 54-14 (aynı bildiriden); Yangından Korunma Yönetmeliği yatay erişim için 60 m verir (metinden ayrıca doğrulanmadı) | 30 |
| `yangin.buton.h` | Yangın ihbar butonu montaj yüksekliği | standart | genel | EN 54-14 (EMO ETUK 2023 bildirisi: V. Aktaş, “Yangın Algılama ve Yangın Alarm Sistemlerinin EN54-14 Standardı Doğrultusunda Tasarım ve Uygulama Yöntemleri”), madde 6.5.4 (0,9–1,4 m, tercihen 1,2 m); yönetmelik 1,1–1,3 m | min: 1.1, max: 1.3, tercih: 1.2 |
| `yangin.siren.dB` | Sesli alarm en düşük ses düzeyi (genel / uyuyan kişi, yatak başı) | standart | genel | EN 54-14 (EMO ETUK 2023 bildirisi: V. Aktaş, “Yangın Algılama ve Yangın Alarm Sistemlerinin EN54-14 Standardı Doğrultusunda Tasarım ve Uygulama Yöntemleri”), madde 6.6 | genel: 65, uyku: 75 |
| `yangin.siren.hesap` | Siren ses düzeyi tahmini: sirenin 1 m'deki düzeyi ve duvar başına kayıp | varsayım | genel | Siren katalog değeri ve tipik iç duvar ses kaybı; ölçümle doğrulanmalı | L1m: 100, duvar: 10 |
| `ges.mono.sinir` | Tek fazlı (monofaze) bağlanabilecek en büyük üretim tesisi gücü | varsayım | genel | Lisanssız Elektrik Üretim Yönetmeliğinin Uygulanmasına Dair Tebliğ: "Kurulu gücü 5 kWe'a eşit veya daha düşük olan üretim tesisi şebekeye AG seviyesinden tek fazlı olarak bağlanabilir." 2012 (RG 28229, md. 6.6) ve 2013 tebliğlerinde aynı hüküm; 2019 tebliğindeki (md. 5/2) metin ikincil kaynaktan okundu, Resmî Gazete metninden teyit edilmedi. Dağıtım şirketi farklı sınır uygulayabilir. | 5 |
| `yangin.mahal` | Mahale göre dedektör türü: ısı dedektörü (yanlış alarm riski: buhar / duman) ve dedektör konmayan ıslak hacimler | varsayım | genel | EN 54-14'ün yanlış alarm riskine göre dedektör seçimi ilkesi; mahal listesi uygulama değeridir | isi: ["mutfak","kazan","kalorifer","ocak","çamaşır","otopark"], yok: ["banyo","wc","duş","tuvalet","lavabo","sauna","hamam"] |
| `aydinlatma.d` | Kirlenme (eskime) katsayısı d = 1 / MF varsayılanı (MF = bakım faktörü 0,80) | varsayım | genel | Lümen yöntemi uygulaması; TS EN 12464-1 bakım faktörünün projede belirtilmesini ister (temiz ortam, LED, yıllık temizlik için tipik MF 0,8) | 1.25 |

## Doğrulama bekleyenler

- `gerilim.mono` Monofaze hesap gerilimi (varsayım)
- `gerilim.tri` Trifaze hesap gerilimi (varsayım)
- `cos.genel` Güç katsayısı (genel) (varsayım)
- `iletken.k.cu.sicak` Bakır iletkenlik (sıcak iletken) (varsayım)
- `secicilik.ana` Ana sigorta seçiciliği: ana sigorta ≥ en büyük sayaç önü sigorta × oran (varsayım)
- `linye.ayd.kesit` Aydınlatma linyesi kesiti (Cu) (şablon)
- `du.kolon` Kolon hattı kesit seçiminde ΔU hedefi (şablon)
- `faz.alt.sinir` Alt pano beslemesi monofaze üst sınırı (kurulu) (şablon)
- `sayac.direkt.sinir` Direkt sayaç üst sigorta sınırı (üstü X5) (şablon)
- `sayac.kombi.sinir` Kombi sayaç üst sigorta sınırı (şablon)
- `kar.mevcut` Abone kaçak akım rölesi (mevcut) (şablon)
- `kar.ana` Ana kaçak akım (yangın koruma) rölesi (şablon)
- `ka.abone` Sayaç önü sigorta varsayılan kesme kapasitesi (şablon)
- `ka.ana` Ana kompakt varsayılan kesme kapasitesi (şablon)
- `faz.dengesizlik` İzin verilen faz dengesizliği (varsayım)
- `kesit.min.mono` Monofaze kolon en küçük kesiti (şablon)
- `kesit.min.tri` Trifaze kolon en küçük kesiti (şablon)
- `kesit.min.al` Alüminyum en küçük kesit (şablon)
- `mesafe.kat` Kat yüksekliği (varsayılan) (varsayım)
- `mesafe.kolonPay` Kolon yatay mesafe + bağlantı payı (varsayım)
- `mesafe.kolon` Kolon mesafesi (kat bilinmiyorsa) (varsayım)
- `mesafe.linye` Linye mesafesi (girilmediyse) (varsayım)
- `mesafe.anaBesleme` Ana besleme mesafesi (girilmediyse) (varsayım)
- `komp.monoOran` Monofaze kondansatör önerisi: kompanzasyonlu abonenin tek fazlı yük payı eşiği (varsayım)
- `komp.cos1` Kompanzasyon öncesi cosφ (varsayım)
- `komp.cos2` Hedef cosφ (varsayım)
- `sebeke.tip` Şebeke sistemi (şablon)
- `sebeke.skq` OG şebeke kısa devre gücü (varsayılan) (varsayım)
- `kablo.tip` Kablo tipleri: [akım katsayısı, iletkenlik, malzeme] (şablon)
- `ka.mcb.taban` Linye otomatı en küçük kesme kapasitesi (varsayım)
- `linye.tur` Linye türleri: [anahtar, sorti sütunu, W/sorti, sabit güç, sigorta, eşik, eşikte sigorta, eğri] (şablon)
- `cins.katsayi` Abone cinsleri: [cins, eşzamanlılık, cosφ] (şablon)
- `jen.kalkis` Motor yol verme yöntemine göre kalkış akımı katsayısı (x In) (varsayım)
- `jen.varsayilan` Jeneratör hesabı varsayılanları: cosφ, rezerv %, kısa süreli kalkış kapasitesi (x anma), motor verimi, motor cosφ (varsayım)
- `ups.varsayilan` UPS hesabı varsayılanları: yük cosφ, rezerv %, süre (dk), DC gerilim, inverter verimi, deşarj derinliği (varsayım)
- `aydinlatma.E.konut` Konut mahalleri için hedef aydınlık düzeyi (varsayım)
- `aydinlatma.yansima` Yansıma katsayıları (tavan / duvar / zemin) varsayılanı (varsayım)
- `aydinlatma.shr` Armatür aralığı / montaj yüksekliği oranı (SHR) varsayılanı (varsayım)
- `aydinlatma.armatur` Armatür listesi: [ad, Φ (lm), güç (W), kaynak] (varsayım)
- `yangin.siren.hesap` Siren ses düzeyi tahmini: sirenin 1 m'deki düzeyi ve duvar başına kayıp (varsayım)
- `ges.mono.sinir` Tek fazlı (monofaze) bağlanabilecek en büyük üretim tesisi gücü (varsayım)
- `yangin.mahal` Mahale göre dedektör türü: ısı dedektörü (yanlış alarm riski: buhar / duman) ve dedektör konmayan ıslak hacimler (varsayım)
- `aydinlatma.d` Kirlenme (eskime) katsayısı d = 1 / MF varsayılanı (MF = bakım faktörü 0,80) (varsayım)

## Testler

`test_kural.js`: her kuralın zorunlu alanları, kod tekilliği, profil düşmesi, kullanıcı üstü, tabloların kopya dönmesi (hesap tabloyu değiştiremez), mevzuat kaynaklarında yönetmelik adı, v127 sabitleriyle birebir aynılık ve hesap kayıtlarının formül denetimi.
