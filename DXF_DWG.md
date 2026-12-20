# BEY PROJE — Mimari DXF okuma, tanıma algoritmaları ve DWG

## 1. Okuyucu (plan.js)

| Biçim | Durum |
|---|---|
| ASCII DXF R12 … 2018+ | okunur (önceki sürümde de) |
| **İkili (binary) DXF**, R12 (1 baytlık grup kodu) ve R13+ (2 baytlık) | **v128'de eklendi.** Değer türleri AutoCAD DXF başvurusundaki tabloya göre (ezdxf `lldxf/tagger.py` ile aynı). Metin kodlaması $ACADVER / $DWGCODEPAGE'den: 2007+ UTF-8, öncesi Windows-1254/1252. ASCII ile birebir aynı sonucu verdiği testle doğrulanır. |
| DWG | Okunmaz. Dosyanın ilk 6 baytındaki sürüm kodu (AC1015, AC1032…) tanınır ve kullanıcıya nasıl DXF'e çevireceği açıklanır (aşağıda §5). |

Okuyucu ayrıca başlıktan `$INSUNITS` değerini ve kapı yayı adayı olan (60–120°) yayların yarıçaplarını döndürür; bunlar birim doğrulamasında kullanılır.

## 2. Birim ve ölçek doğrulaması (kat.js `olcekBul`)

v127'de birim yalnız çizimin açıklığından tahmin ediliyordu (açıklık > 1000 ise mm, > 100 ise cm). 10 m'lik bir planı cm ile çizip ölçü çizgileri eklemek açıklığı 1000'in üstüne çıkarıyor ve plan **10 kat küçük** okunuyordu: örnek `test_mimari.dxf`'te hiç oda ve açıklık bulunamıyordu.

Yeni yöntem, her aday birim (mm, cm, m) için geometriden kanıt toplar:

- Paralel duvar çizgileri arasındaki aralığın 7–50 cm'ye düşen oranı (ağırlık 2),
- 60–120°'lik yayların yarıçapının 55–130 cm'ye (kapı kanadı) düşen oranı (ağırlık 1),
- Çizim boyunun 2–500 m arasında olması.

En yüksek puanlı birim seçilir. `$INSUNITS` geometriyle uyuşuyorsa başlık esas alınır; uyuşmuyorsa geometri seçilir ve kullanıcıya not düşülür: "DXF başlığı birimi m diyor, ancak duvar kalınlıkları ve kapı yayları cm ile tutarlı". Kanıt yoksa eski kural uygulanır ve "birim kesin anlaşılamadı" uyarısı verilir.

Yükleme ekranında ayrıca **ölçek denetimi** gösterilir: baskın duvar kalınlığı ve kapı genişlikleri. Olağan dışıysa (duvar 7–50 cm, kapı 50–260 cm, plan 2–500 m dışında) uyarı çıkar. Kullanıcı birimi elle değiştirince önizleme hemen yeniden hesaplanır.

## 3. Tanıma algoritmaları (kat.js `analiz`)

| Adım | Yöntem | v128'de değişen |
|---|---|---|
| Çift çizgili duvar | Aynı doğrultudaki paralel çizgiler, 7–50 cm aralık, ≥ 20 cm örtüşme | Eşleşen iki çizgi **aynı katmanda ya da ikisi de duvar katmanında** olmalı. Tek çizgili duvarın yanındaki kolon, asansör ya da eşya çizgisi artık "duvar eşi" sayılmıyor. Sıva katmanları (SIVA, plaster) duvar kategorisine alındı. |
| **Tek çizgili duvar** | Duvar katmanında, çifti bulunmayan, ≥ 60 cm çizgi; bir çift duvarın şeridi içinde kalan (üçüncü çizgi, sıva) ya da çifti eşleşmemiş olanlar hariç. Nominal kalınlık 10 cm, "tek" işaretli. | **Yeni.** Çift ve tek çizgili duvarlar aynı şeritte birlikte işlenir; aralarındaki boşluklar açıklık olarak bulunur. |
| Açıklık | Aynı duvar şeridindeki parçalar arasında 0,6–2,6 m boşluk; tür sırası: kod yazısı (K1, P2…) > kapı kanadı yayı (menteşe konumu ve açı aralığıyla) > boşluktaki paralel cam çizgileri | Boşluğu **dik kesen bir duvar** (T ya da artı birleşim) boşluğun çoğunu dolduruyorsa açıklık sayılmıyor. Türü anlaşılamayan açıklık kullanıcıya soruluyor. |
| Oda | Izgarada duvar + kapalı açıklıklarla sınırlı bölgeler (taşma dolgusu); alan duvar yüzüne kadar | Kullanıcının açıklık düzeltmeleri oda sınırına uygulanır; asansör / şaft yazısı başka bir oda adı varsa oda adına katılmaz. **Adı yazılı ama kapanmayan oda raporlanır** (balkon, teras, giriş gibi açık alanlar hariç). |
| **Merdiven** | Merdiven katmanındaki çizgi kümeleri (en az 4 eşit aralıklı basamak varsa kesin, yoksa sorulur) ya da katman adından bağımsız 0,22–0,38 m aralıklı en az 6 paralel basamak çizgisi | Yeni |
| **Asansör / şaft** | "Asansör", "lift" / "şaft", "shaft", "tesisat boşluğu" yazısını çevreleyen kutu (yazıdan dört yöne ışın) ve çapraz (X) çizgili kutu | Yeni |
| **Kolon** | Kolon katmanında 15–120 cm'lik kapalı küçük kutular | Yeni |

## 4. Sorunlar ve kullanıcı düzeltmeleri (kat.js `sorunlar`, `duzeltUygula`)

Yanlış algılanmış bir geometri sessizce doğru kabul edilmez. Tesisat planı → Mimari analiz panelinde "Geometri sorunları" listesi:

| Tür | Ne zaman | Kullanıcıdan |
|---|---|---|
| Ölçek | Başlık birimi geometriyle çelişiyor ya da kanıt zayıf | Birimi kontrol etmesi |
| Duvar | Hiç duvar tanınmadı | Katman kategorisini "Duvar" seçmesi |
| Açıklık | Türü anlaşılamayan açıklık | **Kapı / Pencere / Açıklık değil** düğmeleri |
| Açık uç | Hiçbir çizgiye bağlanmayan duvar ucu (1 m içindekiler tek kayıt) | Göster |
| Oda | Adı yazılı alan kapalı oda oluşturmuyor (aydınlatma hesabına girmez) | Göster |
| Özel eleman | Zayıf kanıtla tanınan merdiven / asansör / şaft | **Doğru / Yanlış** düğmeleri |
| Kopya | Üst üste binen çizgiler | (temizlikte gizlenir) |

"Göster" planı o noktaya yakınlaştırıp kırmızı halkayla işaretler. Düzeltmeler planın temizlik ayarında (`pl.temiz.duzelt`) konuma bağlı anahtarla saklanır, Geri al ile geri alınır, "Düzeltmeleri kaldır" ile silinir; açıklık türü, oda sınırları ve linye güzergâhı düzeltmeye göre yeniden hesaplanır.

## 5. Güzergâh (kat.js `izgara`, `maliyet`, `linyeRota`)

- Merdiven, asansör ve şaft kutuları güzergâhta **engel**: içlerinden geçmek çok pahalıdır (içlerindeki sortiye yine ulaşılır).
- **Tavandan düz aydınlatma** (plan ayarı): aydınlatma linyesi duvar kenarını izlemez, döşeme içinden armatürler arasında en kısa dik açılı yoldan gider. Sentetik örnekte 3 armatürlü bir linye 15,8 m → 10,5 m.
- **Üst üste binmeyi azaltma** (varsayılan açık): her linye, önceki linyelerin geçtiği hücrelere küçük ek maliyet görür; yoğun planlarda hatlar ayrışır. Linyelerin ayrı bantlara (duvardan 10/20/30/40 cm) kaydırılması önceki sürümden sürüyor.

## 6. DWG desteği: seçenekler ve sınırlamalar

DWG, Autodesk'in belgelenmemiş, kapalı ikili biçimidir; sürümler arasında (R14, 2000, 2004, 2007, 2010, 2013, 2018) değişir. Tek dosyalık bir tarayıcı uygulamasında güvenilir DWG okumak için hazır seçenekler:

| Seçenek | Lisans / maliyet | Artı | Eksi |
|---|---|---|---|
| **AutoCAD'de "Farklı kaydet → DXF"** | Kullanıcıda AutoCAD var | En güvenilir; ikili DXF de artık okunuyor | Elle bir adım |
| **ODA File Converter** (Open Design Alliance) | Ücretsiz, kurulum gerekir (Windows/macOS/Linux) | Toplu DWG → DXF, tüm sürümler | Kullanıcının bilgisayarında ayrı program |
| **LibreDWG** (GNU, `dwg2dxf`, WebAssembly derlemesi de var) | GPLv3 | Açık kaynak, tarayıcıda çalıştırılabilir | GPLv3 uygulamaya gömülünce BEY PROJE'nin de GPL ile dağıtılmasını gerektirir; yeni sürümlerde (2004+) bazı nesneler eksik/kararsız; birkaç MB ek boyut |
| **ODA Drawings SDK (Teigha) / Web SDK** | Ticari üyelik (yıllık ücretli) | En eksiksiz DWG okuma/yazma, WebAssembly sürümü var | Ücret, lisans sözleşmesi, büyük kütüphane |
| **Bulut dönüştürme** (ör. Autodesk Platform Services) | Kullanım başına ücretli API, hesap gerekir | Kurulum yok | Müşteri çizimi üçüncü tarafa gider (gizlilik), internet ve anahtar yönetimi gerekir |

**Öneri:** Şimdilik DWG için uygulama içi açıklama + ODA File Converter / AutoCAD ile DXF'e çevirme. Uygulama DWG'yi tanır ve bunu söyler; yanlış okuyup sessizce boş plan göstermez. DWG'yi doğrudan açmak gerçekten gerekirse en uygun yol ODA'nın ticari Web SDK'sıdır; GPL lisansı kabul edilirse LibreDWG WebAssembly ikinci seçenektir.

## 7. Karşılaştırmalı test

`node mimari_rapor.js`, `altin/dxf/` içindeki her çizimi v127 algoritmasıyla (kat.v127.js, plan.v127.js) ve yeni algoritmayla çözüp `altin/mimari_rapor.md`'ye yazar. Sentetik çizimler (`altin/dxf_uret.py`) bilinen oda / kapı / pencere / özel eleman sayılarıyla üretilir:

| Çizim | v127 | v128 | Beklenen |
|---|---|---|---|
| sentetik_cift_cm (çift çizgili, cm, $INSUNITS doğru) | birim mm sanıldı: 0 oda, 0 açıklık | 5 oda, 6 kapı, 5 pencere, 1 merdiven, 1 asansör, 1 şaft, 3 kolon | aynı |
| sentetik_tek_m (tek çizgili, m) | 0 oda, 3 kapı | 5 oda, 6 kapı, 5 pencere | aynı |
| sentetik_cift_mm_basliksiz (mm, başlık yok) | 5 oda, 6 kapı, 5 pencere (özel eleman yok) | 5 oda, 6 kapı, 5 pencere | aynı |
| sentetik_yanlis_baslik (cm çizim, başlık m) | birim mm sanıldı | cm + "başlık m diyor" notu | aynı |
| sentetik_acik_cm (üst duvar eksik) | birim mm sanıldı: 0 oda, rapor yok | 3 oda, MUTFAK ve BANYO "kapanmıyor" raporu, açık uçlar | aynı |
| test_mimari (M1 örneği, cm) | 0 oda, 0 açıklık | 3 oda, 3 kapı, 4 pencere | aynı |
| kat_mimari (mm) | 5 oda, 5 kapı | 5 oda, 5 kapı (değişmedi) | aynı |
| Kullanıcının villa planı (yerel, pakete konmaz) | 29 açıklık, 15 oda | 29 açıklık (14 kapı, 15 pencere), 15 oda; 2 gerçek merdiven kesin, balkon korkulukları "merdiven mi?" diye soruluyor; 19 kolon | — |

`test_mimari.js` bu sayıları, ikili = ASCII eşitliğini, birim tespitini, DWG uyarısını, düzeltmeleri ve güzergâh seçeneklerini denetler (85 kontrol).
