# v134: Risk önceliklendirmesi ve giderme (görev §15)

**Öncelik:**
- **Kritik:** Yanlış teknik sonuç ya da veri kaybı doğurabilir, kullanıcı fark etmeyebilir.
- **Yüksek:** Yanlış başvuru / proje doğurabilir; fark edilmesi zor.
- **Orta:** İş akışını engeller ya da elle denetim gerektirir.
- **Düşük:** Bilinen, sınırlı etki.

**Durum:**
- **giderildi:** bu ya da önceki sürümde, testli.
- **azaltıldı:** risk kalıyor ama görünür kılındı / sınırlandı.
- **açık:** çözüm önerisi var, yapılmadı.

| # | Risk | Öncelik | Durum | Ne yapıldı / önerilen çözüm | Test |
|---|---|---|---|---|---|
| 1 | **Depolama sınırları** (veritabanı belgesi 256 KiB, localStorage ≈ 5 MB): büyük proje / mimari kaydedilemiyordu | Kritik | giderildi (v131) | Sıkıştırma + parçalama, özet ile bütünlük, otomatik sürüm geçmişi, 30 gün çöp kutusu, IndexedDB | test_depo (32), depoapp |
| 2 | **SEDAŞ portal yer imi** yalnız örnek sayfada denendi: gerçek portalda yanlış alana yazabilir | Yüksek | azaltıldı (v134) | Yer imi artık **önce eşleşmeleri gösterir, hiçbir şey yazmaz**. Her eşleşmenin güveni (yüksek / orta / düşük) yazılır. Düşük güvenliler işaretsiz gelir ve yazılmaz. Satırın üstüne gelince hedef alan sayfada vurgulanır. Yazılanlar yeşil, orta güvenliler turuncu çerçeveli. "Vurguları kaldır". Gönder düğmesine hiç dokunulmaz. **Kalan risk:** gerçek portal oturum gerektirdiği için burada denenemedi; ilk kullanımda önizlemeyi dikkatle kontrol edin, uyuşmayan alanı bildirin | portalapp (yapay portal sayfası): önizlemede 0 alan yazılıyor; düşük güvenli Telefon yazılmıyor; dolu alanın üzerine yazılmıyor |
| 3 | **GES monofaze sınırı** doğrulanmamıştı (yalnız faz uyumu bakılıyordu) | Yüksek | azaltıldı (v134) | Kural tablosuna `ges.mono.sinir` = 5 kWe (Lisanssız Üretim Tebliği: "5 kWe'a eşit veya daha düşük … tek fazlı bağlanabilir"; 2012 RG 28229 md. 6.6 ve 2013 metinleri, 2019 md. 5/2 ikincil kaynak). Durum **varsayım**: resmî güncel metinden teyit edilmedi, bu yüzden aşımda KRİTİK değil **UYARI** veriliyor. Monofaze inverter 5 kWe'ı aşınca GES kontrol tablosunda "Tek fazlı bağlantı gücü" satırı çıkıyor | test_kural (+4: 5 kWe uygun, 6 kWe uyarı, trifaze satır yok, tablo durumu), riskapp (arayüzde görünüyor) |
| 4 | **Tekrarlı kat kopyaları tek tek düzenlenemiyor** (her hesapta şablondan yeniden üretiliyordu) | Yüksek | giderildi (v134) | Kopyada "Bu daireyi ayır, tek başına düzenle" düğmesi. Ayrılan daire kimliğini, adını, katını korur; şablon değişiklikleri ona yansımaz; o kat için yeni kopya üretilmez; çift sayım uyarısı vermez. "Şablona geri bağla" ile yeniden kopya olur (kimlik ve plan bağları korunur) | test_veri (+8), riskapp |
| 5 | **Asma kat desteği yok** | Orta | giderildi (v134) | Kat listesine "Asma Kat" (Zemin ile 1. Kat arası). Kolon boyu: zemin → asma = asma yüksekliği (kat tanımında Asma tipinin yüksekliği; yoksa zemin kat yüksekliğinin yarısı, **varsayım**); asma → 1. kat = kalan. **Zemin → 1. kat mesafesi değişmez**, asma kullanmayan projede sonuçlar aynı (altın çıktı 39/39). Tekrarlı kat ve bina sihirbazı aralıkları asmayı atlar (yalnız uç olarak seçilirse sayılır). Kolon şemasında zemin ile 1. kat arasında sıralanır | test_dogrulama 10. bölüm (5), riskapp |
| 6 | **EMO bedel katsayıları elle giriliyor** (yanlış / eski yıl) | Orta | azaltıldı (v134) | Tarife yılı boş, geçmiş yıl ya da ileri yılsa uyarı. Kesin proje oranı (0–1], BK > 0, KDV aralığı denetimi. "Proje bedeline aktar" anında kullanılan katsayılar projede saklanıyor (`bedelKatsayi`), sonradan değişen katsayılar eski projenin bedelini sessizce değiştirmez. Katsayıların kendisi EMO'nun yıllık kitapçığından girilir; program doğru değeri bilemez | riskapp (2020 yılı → uyarı) |
| 7 | **UF tablosu** (aydınlatma kullanım faktörü) | Orta | azaltıldı (v129) | Üretici fotometrik tablolarıyla katalog (Whitecroft, kaynaklı), oda indeksi ve yansımaya göre ara değer; katalog dışı armatürde η elle ve raporda "elle" yazıyor. Kalan: katalog küçük; kullanıcı kendi armatürünü katalog olarak ekleyebiliyor (v129) | test_aydinlatma (33) |
| 8 | **Mimari geometrik sınırlar** (eğri duvar, blok içi çizim, kapalı olmayan oda, eğik plan) | Orta | azaltıldı (v127–v132) | Kapanmayan oda / açık duvar ucu raporu ve plan üstünde gösterim; elle düzeltme (boşluk ekle / sil); ölçek denetimi; özel eleman tanıma. Kalan: yay (ARC) duvarlar düz parçalara bölünmeden oda sınırına girmez; öneri: yayları kirişlere bölmek | test_mimari (85), test_hiz, mimapp |
| 9 | **DWG / ikili DXF** | Orta | azaltıldı (v127) | İkili DXF okunuyor (ASCII ile aynı sonuç testli). DWG okunmuyor: açık uyarı ve dönüştürme yolu (ODA File Converter / AutoCAD "DXF olarak kaydet"). DWG okuyucu eklemek büyük bir kütüphane gerektirir; "gereksiz kütüphane eklenmez" kuralı gereği yapılmadı | test_mimari, kuralapp |
| 10 | **Zayıf akım ortak alan** | Orta | giderildi (v130) | Ortak alan panosuna bağlı data / TV / F/O kolon şemasına kendiliğinden giriyor | test_zayif (50) |
| 11 | **Dağıtım şirketi kriterleri kodun içinde** | Orta | azaltıldı (v128) | Tüm katsayı / sınırlar kurallar.js'te kaynak ve durumla. Şirket profili yalnız veri (kod değişmez). Projeye özgü değer arayüzden girilebiliyor ve "Projede" sütununda görünüyor. Açık: kullanıcının bir şirket için tüm projelere geçerli kendi değerini arayüzden girmesi (API'de `deger(kod, profil, kullanici)` var, arayüze bağlanmadı) | test_kural (506) |
| 12 | **Tek büyük dosya** | Düşük | bilinçli | Kaynak modüller hâlinde (19 dosya + app/ 14 bölüm); build.py tek HTML'e derliyor (claude.ai yayını için gerekli). Ad çakışması (test_adlar) ve sözdizimi (test_derleme, v134) derleme sonrası denetleniyor | test_adlar, test_derleme |
| 13 | **Test ortamı: ASCII dışı klasör yolu** (v133'te bulundu) | Düşük | giderildi (v134) | Dil ortamı tanımsız makinede Chromium "…/çalışma/…" gibi yollardan dosya yükleyemiyordu (testler kaldı, uygulama değil). Çalıştırıcı alt süreçlere UTF-8 dil ortamı veriyor | taşınabilirlik koşusu |
| 14 | **Derlemede sözdizimi hatası yakalanmıyordu** (v134 geliştirirken bir yorum satırı kodu yuttu, tarayıcı testinde yakalandı) | Orta | giderildi (v134) | test_derleme.js: derlenmiş HTML'deki her betik ve yer imi ayrıştırılıyor, kalmış yer tutucu aranıyor | test_derleme (9) |
| 15 | **Teknik kurallar tablosu dar ekranda taşıyordu** (v130'dan beri; taşınabilirlik koşusunda bulundu) | Düşük | giderildi (v134) | İç içe değerler (ör. `yangin.mahal` listeleri) boşluksuz JSON olarak yazılıyordu; 390–600 px genişlikte kart görünümünde bile kırılamayan uzun sözcük → yatay kaydırma. Değerler artık virgül ve boşlukla yazılıyor. Önceden gizli Excel örneği içe aktarılarak test edildiği için örnek projede görülmemişti. v132 derlemesinde de aynı taşma doğrulandı | tasma3 (Excel yokken örnek projeyle) |

## Yapılan değişiklikler (v134)

| Dosya | Değişiklik |
|---|---|
| veri.js | `katSenkron`: ayrılmış kopya (`ayrik`) için kopya üretilmez. Asma kat tekrarlı katta alt pano kaydırmasında sayılmaz. `katCakisma` ayrılmışı saymaz |
| calc.js | `KATLAR` içinde 'Asma Kat'. `katKatlari` asmayı yalnız Asma tanımında sayar. `katMesafe` asma kotu. `katNoC` ve `ustKat` asma |
| sema.js | Kolon şeması kat sırası: asma 0,5 |
| kurallar.js | `ges.mono.sinir` tablosu (5 kWe, varsayım, kaynak metni) |
| ges.js | Tek fazlı bağlantı gücü denetimi (UYARI) |
| app/10_proje.js | EMO bedel uyarıları; kural tablosunda iç içe değerlerin yazımı (dar ekran taşması) |
| app/20_aboneler.js | Kopyayı ayır düğmesi, ayrılmış daire bandı ve geri bağla; bina sihirbazı aralığında asma atlanır |
| app/90_arayuz.js | `kopyaAyir`, `kopyaBagla`; bedel aktarımında katsayıların saklanması |
| app/30, app/75 | Yer imi kullanım metni (önizleme) |
| portal/doldur.js (artık proje içinde: web/portal) | `planla` / `yaz` ayrımı, önizleme ekranı, güven düzeyi, vurgular |
| build.py | Yer imini proje içindeki portal/ klasöründen alır (yoksa eski yer) |
| Testler | test_derleme.js, portalapp.js, riskapp.js, altin/portal_mock.html (yeni); test_veri, test_dogrulama (eklemeler); test/calistir.js (UTF-8 ortamı) |

## Geriye dönük uyumluluk

- Asma kat kullanmayan projelerde hesap sonuçları aynı (altın çıktı 39/39, tabanı yeniden kaydetmeden).
- Eski projelerde `ayrik` / `bedelKatsayi` alanı yoktur; davranış öncekiyle aynı.
- Kat listesine bir değer eklendi. Kaydedilmiş kat adları metin olarak saklandığı için etkilenmez.
- **Yer imi değişti:** kullanıcı tarayıcısındaki eski yer imi çalışmaya devam eder (doğrudan doldurur). Yeni önizlemeli sürüm için yer imini yeniden kurmalı. Arayüz metni bunu söylüyor.

## Test sonuçları

**Proje klasöründe tam koşu** (`node test/calistir.js`, kök dizinden başlatıldı): **42 geçti, 0 kaldı, 0 atlandı.** Çıktı: v134_test_ciktisi.txt.

**Taşınabilirlik koşusu 2:**
- v134 ağacı kişisel veri çıkarılarak "…/BEY PROJE çalışma/" klasörüne kopyalandı ve `/tmp`'den çalıştırıldı.
- İlk sonuç **41 geçti, 1 kaldı**. Kalan tasma3'tü: yukarıdaki 15. risk, teknik kurallar tablosu dar ekranda taşıyordu. Bu hata gizli Excel örneği olmadığında örnek projeyle ortaya çıkıyor.
- Düzeltmeden sonra aynı klasörde abone/kat grubu: **5 geçti, 0 kaldı**; tasma3'te Excel adımı "atlandı" olarak raporlandı.
- Paket (`BEY_PROJE_inceleme_v134`): paketteki kaynaktan yapılan derleme yayımlanan HTML ile bayt bayt aynı. Kişisel veri araması (müşteri adları, mimari kimlikleri) boş.
