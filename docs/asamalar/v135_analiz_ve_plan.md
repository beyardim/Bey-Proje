# BEY PROJE v134: Özellik envanteri, sınıflandırma ve geliştirme planı

Bu belge, "Profesyonel elektrik proje çizim ve mühendislik otomasyonu" talimatının (bölüm 3–18) **uygulamaya geçmeden önceki** analizidir.
- Kod değişikliği yapılmadı.
- Sınıflandırma koda ve testlere bakılarak yapıldı. Düğmesi olduğu için "mevcut" sayılan özellik yok.

**Sınıflar:**
- **[1] Tamamen mevcut:** çalışıyor ve otomatik testi var.
- **[2] Kısmen mevcut:** altyapı var, talimattaki eksikler var.
- **[3] Mevcut, test edilmemiş:** kodu var, doğruluğu testle kanıtlanmamış.
- **[4] Yok:** yeni geliştirilecek.

## 0. Mevcut yapı (v134)

| Katman | Dosya | Görev |
|---|---|---|
| Kurallar | kurallar.js | Katsayı, sınır ve tablolar; kaynak ve durum; 7 dağıtım şirketi profili (yalnız SEDAŞ "kullanımda", diğerleri "doğrulanmadı") |
| Hesap | calc.js, kayit.js, veri.js, depo.js | Talep, akım, kesit, ΔU, kısa devre, seçicilik, kompanzasyon, topraklama, yıldırım, aydınlatma. Hesap kayıtları; veri modeli ve göç; depolama |
| DXF | plan.js | LINE, ARC, CIRCLE, LWPOLYLINE, POLYLINE, INSERT (blok açma), TEXT, MTEXT; ikili DXF |
| Mimari + plan | kat.js | Ölçek, katman sınıfı, duvar çifti ve boşluk analizi, özel eleman (merdiven, asansör, şaft, kolon), temizleme, oda, ızgara güzergâhı, linye, aydınlatma yerleşimi, zayıf akım / yangın, pafta varlıkları |
| Şema / çizim | sema.js, ges.js, sembol_veri.js, zayif_sembol.js | Kolon şeması, zayıf akım şeması, GES, semboller, pafta |
| Arayüz | app/00–90 (14 bölüm) | Sekmeler; hesap çağırır, kendisi hesap yapmaz |
| Derleme | build.py → tuelsan_proje.html | Tek HTML |
| Test | test/calistir.js (`npm test`) | 42 test dosyası, 10 grup; v134'te 42/42 |

**Analizde çıkan yapı sorunları (yeni özellikten önce bilinmesi gerekenler):**
1. **Aynı işi yapan üç kat numarası fonksiyonu:** `kat.js katNo`, `calc.js katNoC` ve `sema.js` içindeki `katNo`. v134'te asma kat ikisine eklendi, **kat.js'tekine eklenmedi** (plan yazısından kat bulmada asma tanınmaz). Tek fonksiyonda birleştirilmeli.
2. **İki malzeme listesi:** `app/40 malzemeListe` (koruma / sayaç adedi) ve `sema.js` zayıf akım malzemesi ayrı. Metraj modülü bunları tek kaynakta toplamalı, üçüncü bir liste yazılmamalı.
3. **Eski projeler güncel kurallarla yeniden hesaplanıyor:** Proje açılınca güncel kurallar.js değerleri kullanılıyor. Talimatın §9.3'ü ("eski projelerin hesaplarını otomatik değiştirme") bugün sağlanmıyor. v131 sürüm geçmişi eski hâli saklıyor ama hesap güncel kuralla yapılıyor.
4. **İsim çakışması:** Önerilen `cad.js` adı çalışma klasöründe eski bir test betiğine ait. Çalışma klasöründe ≈ 300 eski sürüm / deneme dosyası var (app.v56.js … sema_yedek13.js). Silinmemeli; `arsiv/` altına taşınması önerilir (onay gerekir).

## 1. Sınıflandırma

### Aşama 1: Mimari analiz ve temizleme (talimat §3)

| Özellik | Sınıf | Kanıt / eksik |
|---|---|---|
| Çift çizgi duvar tanıma, paralel eşleştirme | [1] | `analiz` parça çiftleri; test_mimari (85), test_hiz |
| Duvar kalınlığı otomatik | [1] | çift aralığı, ölçek tahmininde de kullanılıyor; test_mimari |
| Tek çizgi duvar | [2] | Duvar katmanındaki tek çizgi engel sayılıyor; katman adı anlamsızsa tanınmıyor |
| Duvar başlangıç / bitiş, birleşik duvar, köşe, T ve L birleşimi | [4] | Duvar nesnesi (grafik) yok; parçalar bağımsız |
| Eğrisel duvar (ARC) | [2] / [3] | ARC 15°'lik kirişlere bölünüyor, çift yay duvar olarak eşleşmiyor; testi yok |
| LWPOLYLINE | [2] | Okunuyor, **yay kodu (bulge, 42) okunmuyor**: yaylı polyline düz çiziliyor |
| Açıkta kalan duvar ucu, kapanmayan oda | [1] | `sorunlar`; mimapp |
| Üst üste binen çizgi tespiti | [3] | `analiz` yorumunda var, ayrı testi yok |
| Duvarın iç / dış tarafı | [2] | Bina dışı bölge yalnız kaçış kapısı için hesaplanıyor |
| Kolonu duvardan ayırma | [2] | Özel eleman "kolon" tanınıyor (test_guzergah); taşıyıcı / duvar ayrımı raporlanmıyor |
| Kapı ve pencere boşluğu | [1] | test_guzergah "kapı tanındı", "pencere kapalı"; düzeltme testli |
| Kapı sembolü (yay), kanat, açılma yönü | [4] | Yaylar yalnız ölçek tahmininde kullanılıyor |
| Pencere genişliği | [2] | Boşluk genişliği hesaplanıyor, raporlanmıyor |
| Kapı açılma alanı güzergâhta engel | [4] | |
| Temizleme: gereksiz katmanları gizleme (mobilya, ölçü, tarama, yazı, aks) | [1] / [2] | `temizle` mod "elektrik"; m1app. **Katman adına göre** çalışıyor, ayrı katmana taşımıyor (gizliyor) |
| Temizleme: üst üste çizgi silme, duvar birleştirme, gereksiz blok | [4] | |
| Ayrı Mimari Temizleme arayüzü | [2] | Tesisat planı içinde panel olarak var |
| Önce / sonra: orijinali koruma, temiz görünüm | [1] | "Orijinale dön" görünümü, orijinal veri saklı |
| Silinen nesne listesi, birleştirilen duvarlar | [4] | Yalnız katman sayıları var |
| Algılanan kapı / pencereyi işaretleme, elle düzeltme | [1] | `tpAnalizCiz`, `duzeltUygula`; test_mimari |
| Geri al / yinele | [1] | `geriIzle`; rotapp ve yanapp'te geri al testli |
| Analiz raporu (oda, kapı, pencere, özel eleman, açık duvar) | [2] | `tpAnalizHtml`; duvar sayısı, temizlenen çizgi, tanımlanamayan nesne ve **güven seviyesi yok** |

### Aşama 1b: CAD araçları (talimat §4)

| Özellik | Sınıf | Kanıt / eksik |
|---|---|---|
| OSNAP (uç, orta, merkez, kesişim, dik, en yakın, çeyrek, teğet) | [4] | Yalnız duvara yaslama var |
| ORTHO | [4] | |
| OFFSET, TRIM, EXTEND, ROTATE, MIRROR, SCALE, FILLET, EXPLODE, JOIN | [4] | |
| MOVE | [2] | Yalnız sembol sürükleme (Seç / taşı) |
| COPY | [4] | |
| DIST, AREA | [2] | Oda alanı otomatik; serbest ölçme aracı yok |
| Katman gizleme | [1] | Mimari katman seçimi; m1app |
| Katman oluşturma, silme, kilit, renk, kalınlık, çizgi tipi, filtre, grup | [4] | Elektrik tarafında katman kavramı yok; sembol türleri sabit renkte |
| Sembol kütüphanesi ve kategoriler | [1] | Yerleşik semboller ve araç grupları |
| Sembol döndürme | [2] | Duvara yaslanınca otomatik açı; elle döndürme yok |
| Kullanıcı sembolü, blok özellikleri, bağlantı noktaları | [4] | Hat sembol merkezine bağlanıyor |

### Aşama 2: Yerleştirme ve linye (talimat §5)

| Özellik | Sınıf | Kanıt / eksik |
|---|---|---|
| Duvara hizalama, yatay / dikey duvar | [1] | `yasla`, `tpHizala` |
| Sembolün oda içine bakması | [2] | **En yakın duvar çizgisi + tıklanan taraf** kullanılıyor. Talimat bunu açıkça istemiyor; oda poligonu kullanılmalı |
| Montaj yüksekliği, türlerin ayrı değerlendirilmesi | [1] | Tür başına h; kablo iniş boyunda; test_guzergah "priz inişi" |
| Duvar değişince yön güncelleme | [3] | Yeniden yaslamada güncelleniyor, testi yok |
| Elle döndürme | [4] | |
| Duvar kenarı güzergâhı (gerçek maliyet kuralı) | [1] | Bant maliyeti; test_guzergah |
| 90° dönüş, duvar kesmeme, kapıdan geçiş, pencere / kolon / merdiven / şaft engeli | [1] | test_guzergah (31) |
| Kapı kanadı / açılma alanından geçmeme | [4] | Kapı tanınıyor ama kanat alanı yok |
| Otomatik bağlantı ve sıralama | [1] | `otoLinye`, en kısa ağaç |
| Alternatif güzergâh | [1] | rotapp, test_guzergah |
| Seçenekler: duvar kenarı (varsayılan), tavan, elle, kullanıcı noktası | [1] | test "tavandan düz", "elle noktadan geçer" |
| En kısa uygun güzergâh seçeneği | [2] | "Serbest dönüş" ayarı var, ayrı seçenek olarak sunulmuyor |
| Elle düzenleme: nokta ekleme / silme / sürükleme | [1] / [2] | Güzergâh noktası; rotapp. Hat parçasını seçip sürükleme ve "bu duvar boyunca git" yok |
| Güzergâh denetimi (duvar ihlali, ulaşma, bağlantısız, gereksiz uzunluk, tekrar) | [2] | Izgara duvar ihlalini zaten engelliyor; ayrı denetim raporu yok. Bağlantısız sembol "veri bütünlüğü"nde kısmen |

### Aşama 3: Enerji odası ve kablo şaftı (talimat §6)

| Özellik | Sınıf |
|---|---|
| Şaft algılama (mimariden) | [1] (özel eleman, test_guzergah) |
| Kablo şaftı boyutlandırma (dış çap, doluluk, tava, boru, yerleşim çizimi) | [4] |
| Elektrik odası boyutlandırma, pano çalışma mesafeleri, otomatik pano yerleşimi | [4] |
| Rapor / Excel / pafta aktarımı | [4] |

**Not:** Kablo dış çapları üretici kataloğundan girilmeli. Çalışma mesafeleri (ör. pano önü) için kaynak (İç Tesisler Yönetmeliği, TS HD 60364-7-729) teyit edilmeden "varsayım" olarak işaretlenecek.

### Aşama 4: Metraj ve maliyet (talimat §7)

| Özellik | Sınıf | Kanıt / eksik |
|---|---|---|
| Koruma elemanı ve sayaç adet listesi | [2] | `malzemeListe` (uzunluk ve fiyat yok) |
| Zayıf akım ve yangın malzemesi | [1] | Zayıf akım şeması malzeme listesi; test_zayif |
| Çizimden priz, anahtar, armatür sayımı | [2] | Yükleme tablosu ve zayıf özeti sayıyor; tek metraj tablosu yok |
| Linye kablo boyu (yatay + düşey + pano payı, ×1,1) | [1] | test_guzergah |
| Kablo tipine göre toplam, faz / nötr / PE, fire ayarı, aynı güzergâhtaki ayrı kablolar | [2] | Linye başına boy var; tip bazında toplam ve fire yok |
| Boru, kanal, tava, topraklama malzemesi | [4] | |
| Marka, kod, birim fiyat, işçilik, teklif, KDV, alternatifler | [4] | |

### Aşama 5: Proje kontrol merkezi (talimat §8)

| Özellik | Sınıf | Kanıt / eksik |
|---|---|---|
| Kontrol sekmesi, KRİTİK / UYARI / UYGUN | [1] | test_dogrulama, test_kural |
| Elektrik hesap kontrolleri (güç, akım, kesit, sigorta, ΔU, kısa devre, kesme kapasitesi, faz dağılımı, topraklama, kolon) | [1] | çoğu testli; hesap kayıtları |
| Çizim kontrolleri (bağlantısız priz / armatür, panoya ulaşmayan linye, çakışan / üst üste sembol, yanlış yön) | [2] | Veri bütünlüğü bölümü kısmen; çakışma ve yön yok |
| Plan ↔ icmal ↔ şema tutarlılığı | [2] | Zayıf akımda plan-şema [1] (test_zayif); kuvvetli akımda "plandan aktar" farkı var, sürekli denetim yok |
| Hata konumunu çizimde gösterme | [2] | İlgili sekmeye gidiyor; mimari sorunlarda "Göster" var |
| Düzeltme önerisi / onaylı otomatik düzeltme / düzeltme geçmişi | [2] / [4] | Kontrol geçmişi tablosu var; otomatik düzeltme yok |

### Aşama 6: Dağıtım şirketi profilleri (talimat §9)

| Özellik | Sınıf | Kanıt / eksik |
|---|---|---|
| 7 profil (SEDAŞ, UEDAŞ, OEDAŞ, TREDAŞ, BEDAŞ, Başkent, Diğer) | [1] | test_kural (506) |
| Kural alanları: kod, açıklama, değer, birim, kaynak, durum, kapsam | [1] | |
| Madde, sayfa, yayın tarihi, geçerlilik, son kontrol tarihi | [4] | |
| Profil başına antet, zorunlu açıklama, kabul şartları | [4] | |
| Değişiklik geçmişi, etkilenen hesap / proje listesi | [4] | |
| Eski projeyi eski kuralla bırakma | [4] | Bkz. yapı sorunu 3 |
| Doğrulanmamış profilde kesin sonuç vermeme | [2] | Profil durumu görünüyor; sonuçlar yine kesin dille veriliyor |

### Aşama 7: Pafta ve çıktı (talimat §10)

| Özellik | Sınıf | Kanıt / eksik |
|---|---|---|
| Pafta boyutları | [2] | Kolon şeması paftası A0–A3 / A4; tesisat planı paftası sabit düzen |
| Otomatik antet (proje, sahip, ada / parsel, müellif, tarih) | [1] | Föy ve pafta PDF testleri (foy, gapp) |
| Pafta no, revizyon no, ölçek antette | [2] | Kısmen |
| Lejant / sembol listesi | [1] | |
| Kuzey oku | [2] | Yalnız vaziyet çiziminde |
| Toplu çıktı (elektrik, zayıf, föy, tesisat planı → tek PDF) | [1] | Teslim dosyası; gapp, tpapp |
| Toplu çıktıya metraj ve genel notlar | [4] | |

### Aşama 8: Takip ve revizyon (talimat §11)

| Özellik | Sınıf | Kanıt / eksik |
|---|---|---|
| Durum, başvuru tarihi, olaylar, ret nedenleri, bekleme günü | [1] / [3] | Takip sekmesi; arayüz testi sınırlı |
| 3 ve 7 gün eşik işaretleri | [2] | Gün sayısı gösteriliyor, eşik yok |
| Uygulama içi bildirim | [2] | "Bekleyen işler" panosu |
| Mobil / e-posta bildirimi | [4] | Uygulamanın sunucusu yok |
| Revizyon karşılaştırması (hesap düzeyi: abone, güç, sigorta, kesit) | [1] / [3] | `farklar`, `revPanel`, PDF; ayrı testi yok |
| Sembol / güzergâh düzeyinde fark, renkli gösterim | [4] | |
| Önceki sürüme dönüş | [1] | v131 sürüm geçmişi; depoapp |

### Aşama 9: Teknik doküman kütüphanesi (talimat §12)

| Özellik | Sınıf |
|---|---|
| PDF yükleme, görüntüleme, arama, kategori, sürüm, kurala bağlama | [4] |
| Kural kaynak metinleri (kurallar.js) ve evrak şablonları | [1] |

### Aşama 10: Dağıtım şirketi entegrasyonu (talimat §13)

| Özellik | Sınıf | Kanıt / eksik |
|---|---|---|
| Başvuru dosyalarını hazırlama (evrak, teslim PDF) | [1] | gapp |
| Portal formu doldurma (onaylı, önizlemeli) | [1] | portalapp (**yapay sayfa**; gerçek portalda denenmedi) |
| Başvuru no ve ret nedeni kaydı | [1] / [3] | Takip olayları |
| Durumu portaldan otomatik izleme / resmî API | [4] | Bilinen resmî API yok; varmış gibi gösterilmeyecek |

### Aşama 12: Test (talimat §14)

| Grup | Durum |
|---|---|
| Mimari: çift çizgi, kapı, pencere, kolon, şaft, karmaşık oda | [1] |
| Mimari: tek çizgi, eğrisel duvar, üst üste çizgi | [4] (test yok) |
| Linye: yatay / dikey, köşe, kapı, pencere, elle, çok sembol | [1] |
| Linye: çok katlı bina | [2] (kat geçişi testi tek katta 0) |
| Mühendislik: akım, kesit, sigorta, ΔU, kısa devre, topraklama | [1] (bağımsız Python doğrulaması dahil) |
| Mühendislik: şaft, elektrik odası, metraj | [4] |
| Performans: büyük DXF, çok sembol, eski sürümle karşılaştırma | [1] (perfapp, v131–v132) |
| Sürüm başına test raporu | [1] (test/sonuc.json + aşama raporları) |

## 2. Geliştirme planı

**Kurallar:**
- Talimattaki sıra korunur; her aşama ayrı sürümdür.
- Aşama bitmeden (testler geçmeden, rapor yazılmadan) sonrakine geçilmez.
- Her aşamada önce `yedek/v1xx_once`.
- Mevcut hesap motoru tekrar yazılmaz; yeni modül yalnız ihtiyaç olan yeni hesabı içerir.

| Sürüm | Kapsam | Dokunulacak dosyalar | Yeni dosya | Yeni test |
|---|---|---|---|---|
| **v135** | Hazırlık: kat numarası tekleştirme (yapı sorunu 1), arşiv klasörü (onaylanırsa) | calc.js, sema.js, kat.js (yalnız katNo) | — | test_veri ek |
| **v136** | Mimari 1: LWPOLYLINE yay (bulge), çift yay duvar eşleştirme (ARC duvarın oda sınırına girmesi), üst üste / çakışık çizgi tespiti ve listesi, duvar grafiği (uç, L / T / kesişim birleşimleri), kapı kanadı ve açılma yönü (yay + kanat çizgisi), kapı açılma alanı, analiz raporu genişletme + güven seviyesi (kanıtlara dayalı puan, formülü belgede) | plan.js (yay okuma), kat.js (analiz) | `mimari_graf.js` (duvar grafiği, saf) | Sentetik DXF'ler: tek çizgi, eğrisel, üst üste, T / L, kapı kanadı → test_mimari ek + altın beklenen |
| **v137** | Mimari 2: Mimari Temizleme ekranı (ayrı panel): silinen / gizlenen nesne listesi, birleştirilen duvarlar, önce / sonra, geri al / yinele. Temizleme **verisi ayrı tutulur, orijinal değişmez** | app/60 (panel), kat.js `temizle` | `app/62_mimari_temizle.js` | mimtemizapp (tarayıcı) |
| **v138** | CAD 1: OSNAP (uç, orta, merkez, kesişim, dik, en yakın, çeyrek, teğet), ORTHO, DIST, AREA, sembol COPY / ROTATE (elle) / MIRROR | app/60 (fare olayları) | `cizimarac.js` (saf geometri: yakalama noktaları, ölçü) | test_cizimarac (saf) + cadapp |
| **v139** | CAD 2: Elektrik katman yöneticisi (renk, kalınlık, çizgi tipi, kilit, gizle, filtre, grup), kullanıcı sembolü ve bağlantı noktası | kat.js (sembolE renk / katman), app/60 | `katman.js` | test + tarayıcı |
| **v140** | Linye: sembol yönü oda poligonundan, elle döndürme, kapı kanadı alanı güzergâh maliyetinde, "en kısa" seçeneği, hat parçası sürükleme / "bu duvar boyunca", güzergâh denetim raporu | kat.js (yasla, maliyet), app/60 | — | test_guzergah ek, rotapp ek |
| **v141** | Kablo şaftı ve elektrik odası hesabı + yerleşim çizimi + rapor | app (yeni sekme bölümü), kurallar.js (ölçüler, kaynaklı / varsayım) | `saft.js` (saf hesap) | test_saft (elle çözülmüş örnekler, bağımsız Python) |
| **v142** | Metraj ve maliyet: tek metraj motoru (mevcut iki listeyi besleyen), kablo tipi / fire / PE, boru-kanal, fiyat tablosu (kullanıcı girer, tarihli), teklif Excel / PDF | app/40 (liste buradan beslenir), sema.js (zayıf malzeme aynı motordan) | `metraj.js` | test_metraj |
| **v143** | Kontrol merkezi: çizim denetimleri (bağlantısız, çakışan, yön), plan ↔ icmal ↔ şema sürekli tutarlılık, çizimde göster, onaylı otomatik düzeltme + geçmiş | app/30 | `denetim.js` | test_denetim + tarayıcı |
| **v144** | Profiller: kural meta alanları (madde, sayfa, tarihler), değişiklik geçmişi, **proje kural anlık görüntüsü** (eski proje eski kuralla), etkilenen proje raporu | kurallar.js, calc.js (kural seti parametresi) | — | test_kural ek, altın çıktı |
| **v145** | Pafta: A0–A4 tesisat planı paftası, antette pafta / revizyon / ölçek, kuzey oku, toplu çıktıya metraj ve notlar | sema.js / kat.js pafta, app/80 | — | foy / tpapp ek |
| **v146** | Takip: 3 / 7 gün eşikleri, açılışta hatırlatma, sembol / güzergâh düzeyinde revizyon farkı (renkli) | app/30 | `revizyon.js` | test_revizyon |
| **v147** | Teknik kütüphane: PDF yükleme / görüntüleme / arama / sürüm / kurala bağlama | yeni sekme | `dokuman.js` | tarayıcı |
| **v148** | Portal entegrasyonu: başvuru kaydı alanları, durum takibi (elle, onaylı); API yoksa "yok" yazılır | app/30, portal | — | portalapp ek |

## 3. Onayına sunulan kararlar (büyük mimari değişiklikler)

1. **CAD düzenleme kapsamı:** OFFSET / TRIM / EXTEND / FILLET / JOIN mimari çizgileri değiştirir. Öneri:
   - Mimari çizim **salt okunur** kalsın; bu araçlar yalnız elektrik çizimi ve kullanıcının eklediği yardımcı çizgiler için olsun.
   - Mimari düzeltme mevcut "düzeltme" katmanı gibi ayrı bir fark kaydıyla yapılsın (orijinal hiç değişmez).
2. **Eski projeleri eski kuralla hesaplama (v144):** Hesap motoruna kural seti parametresi eklenir (calc.js API değişikliği, geriye uyumlu). Öneri: proje ilk kaydedilirken kural sürümü saklanır; açılışta fark varsa kullanıcıya sorulur.
3. **Teknik kütüphane PDF'leri (v147):** Büyük dosya gerektirir.
   - Seçenek a: claude.ai'nin `assets` yeteneği (dosya başına 20 MiB, yalnız düzenleyenler; bağımsız modda yok).
   - Seçenek b: bağımsız modda IndexedDB.
   - Yayın yeteneği eklemek mimari değişikliktir, onay gerekir.
4. **Mobil / e-posta bildirim:** Uygulamanın sunucusu yok. Uygulama içi hatırlatma yapılabilir. Mobil / e-posta için harici zamanlanmış görev (ör. bu ortamın zamanlanmış görevleri) gerekir; ayrı karar.
5. **Fiyatlar:** "Yetkilendirilmiş güncel fiyat kaynağı" bilinmiyor. Öneri: fiyatlar kullanıcı tablosu, her fiyatta tarih; 90 günden eskiyse uyarı. Dış kaynak bağlantısı sonraki adım.
6. **Çalışma klasörü temizliği:** ≈ 300 eski deneme / sürüm dosyasının `arsiv/` altına taşınması (silinmeden).

## 4. Tahmini yük

Bu planın tamamı on dört sürümlük bir iştir. En büyükleri:
- v136 (mimari grafiği),
- v138–v139 (CAD),
- v141 (şaft / oda: kaynak araştırması dahil),
- v142 (metraj).

Her sürüm sonunda derlenmiş HTML, değişiklik raporu (A–I başlıkları) ve `npm test` sonucu teslim edilir.
