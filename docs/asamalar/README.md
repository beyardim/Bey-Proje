# Aşamalı yol haritası ve aşama raporları (görev §16–17)

**Kurallar:**
- Her aşama ayrı bir sürümdür ve ayrı bir rapor dosyası vardır.
- Her raporda şunlar yazılıdır:
  - mevcut durumun analizi ve tespit edilen problemler,
  - değişen / yeni dosyalar (modül yapısı ve fonksiyonlar),
  - entegrasyon (nereden çağrılıyor),
  - yöntem / formül ve kaynak,
  - test senaryoları ve **gerçek** test çıktısı,
  - geriye dönük uyumluluk.
- Her aşamadan önce kaynakların yedeği alındı (`yedek/v1xx_once`, `yedek/v1xx`). Yayımlanan her derleme `surumler/v1xx.html` olarak saklı.

| Sürüm | Görev | Kapsam | Rapor | Test sonucu |
|---|---|---|---|---|
| v128 | mimari / refaktör | Modüller, kurallar.js, veri modeli, altın çıktı testi | ../DEGISIKLIKLER_v128.md | tam takım geçti |
| v129 | §9 güzergâh, §10 aydınlatma | Duvar / kapı / pencere / merdiven / kolon / şaft engelleri, dönüş cezası, paralel linye, elle güzergâh ve alternatif, düşey boylar; UF tablosu, oda indeksi, bakım faktörü, katalog, yerleşim | v129_guzergah.md, v129_aydinlatma.md | tam takım geçti |
| v130 | §11 zayıf akım | Ortak alan, dedektör türü ve kapsaması, buton yürüme mesafesi, siren dB, çıkış armatürü, kamera / NVR, cihaz kimliği ve kutu bağı, kat / daire sayımı | v130_zayif_akim.md | 34/34 |
| v131 | §12 depolama | Sıkıştırma, parçalama, özet, sürüm geçmişi, çöp kutusu, IndexedDB, toplu yedek v2 | v131_depolama.md | 37/37 (ilk koşuda 2 test kaldı, nedeni ve düzeltmesi raporda) |
| v132 | §13 başarım | Ölçüm aracı; analiz, güzergâh, çizim, yerleşim hesabı hızlandırmaları; sonuç değişmedi | v132_basarim.md | 39/39 |
| v133 | §14 test altyapısı | `npm test`, gruplar, göreli yol / proje dışı dosya bağımlılığının kaldırılması, gizli veri "atlandı", 39 denetimin bağımsız (Python) doğrulaması | v133_testler.md | taşınabilirlik koşusu: raporda |
| v134 | §15 riskler | Öncelik tablosu; yer imi önizlemesi, GES tek faz sınırı, tekrarlı kat kopyasını ayırma, asma kat, EMO katsayı denetimi, derleme sözdizimi testi | v134_riskler.md | raporda |
| v135 | Analiz ve plan | Özellik envanteri (4 sınıf), v135–v148 yol haritası, kat numarası tek fonksiyonda | v135_analiz_ve_plan.md | 42/42 |
| v136 | Mimari 1 | LWPOLYLINE yayı, çok eşli duvar eşleşmesi, duvar grafiği, kapı kanadı, mimari analiz raporu ve güven puanı | v136_mimari.md | 42/42 |
| v137 | Proje stili 1 | Kapı grafiği, hol, pano önerisi, buat ve anahtar (elle çizim düzeni) | v137_proje_stili_1.md | 44/44 |
| v138 | Proje stili 2 | Hol omurgası ve 5 cm demet; proje stilinde alternatif / güzergâh noktası gizli | v138_proje_stili_2.md | 44/44 |
| v139 | Proje stili 3 | Odaya giriş, priz zinciri (duvara 9 cm), buat arkası denetimi, oda içi serbest duvar | v139_proje_stili_3.md | 44/44 |
| v140 | Proje stili 4 | Buattan armatüre yay, tür renkleri, X / aplik sembolü, tip yazısı, DXF ARC ve katmanlar | v140_proje_stili_4.md | raporda |
| v141 | Proje stili 5 | Linye numara yelpazesi, balkon / teras buatı, özel yük rengi, sırt sırta priz | v141_proje_stili_5.md | raporda |
| v142 | Proje stili 6 | Zayıf akım hol demeti (kutu başına ortak demet, sürekli çizgi, TELEFON katmanı) | v142_proje_stili_6.md | raporda |

**Not:** v133'te uygulama dosyası (tuelsan_proje.html) değişmedi, yalnız testler ve belgeler değişti. Bu yüzden claude.ai'deki yayın v132'den v134'e geçti.

## Sonraki aşamalar için öneriler (yapılmadı)

1. **Dağıtım şirketi kullanıcı değerleri:** Bir şirket için tüm projelere geçerli kullanıcı değeri arayüzden girilebilmeli. kurallar.js API'si hazır, arayüze ve hesaba bağlanacak.
2. **Mimari yay duvarlar:** ARC duvarları kirişlere bölünerek oda sınırına katılabilir.
3. **Hesaplar sekmesi:** 500+ odalı aydınlatma tablosu sayfalara bölünebilir (bkz. v132 başarım raporu).
4. **Yer imi:** gerçek SEDAŞ portalında ilk kullanımın önizleme ekran görüntüsüyle eşleşme tablosu güncellenebilir.
5. **GES tek faz sınırı:** güncel Tebliğ metni Resmî Gazete'den teyit edilince durum "mevzuat" yapılır ve aşım KRİTİK'e çevrilebilir.
