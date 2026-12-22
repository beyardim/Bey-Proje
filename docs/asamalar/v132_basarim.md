# v132 — Başarım (görev §13)

İlke: önce ölç, darboğazı profilde gör, sonucu değiştirmeden hızlandır, sonra yine ölç.
- Hesap sonuçları, güzergâhlar, kablo boyları ve oda / açıklık tanıma hızlandırmadan önceki sürümle (v131) **birebir aynıdır**. Bölüm 5'te nasıl denetlendiği yazılı.
- Ölçülmeyen hiçbir şey için "hızlandı" denmedi.

## 1. Ölçüm düzeni

- **Araç:** `node perfapp.js [dxf]`. Gerçek derlemeyi (t.html) Chromium'da açar ve her adımı CDP profilcisi altında çalıştırır. Adım süresini ve en çok zaman alan fonksiyonları yazar. `PERF_HTML=<başka derleme>` ile önceki sürüm de aynı senaryoyla ölçülür.
- **Çıktılar:** docs/olcum/perf_v131.txt / .json ve perf_v132.txt.
- **Zor durum (bilerek abartılı):** `buyuk_plan.dxf`, 5,3 MB, 36.608 çizgi, 8 × 8 = 64 daire, tek çizimde 537 oda.
  - Senaryo: DXF yükle → planı ekle → pano → odaları aydınlatma hesabına aktar → armatürleri yerleştir (1.021 armatür) → otomatik linye (≈ 170 linye) → yakınlaştır → yaz → sekmeler arasında gez → sayfayı yeniden aç.
- **Makine:** bulut kapsayıcısı, tek iş parçacığı. Süreler makineye göre değişir; oranlar anlamlıdır.
- **Saf JS ölçümleri:** `node test_hiz.js` (6 × 6 çoğaltılmış planlar) ve test_depo.js içindeki başarım satırı.

## 2. Darboğazlar (v131 profili)

| Adım | v131 | Profilde ne vardı |
|---|---|---|
| DXF oku + çözümle | 5,1 s | `analiz`: her boşluk adayı için **tüm** çizgiler taranıyordu (36.608 × binlerce aday); duvar parçası örtüşme / kesişme denetimi de tüm parçalarla yapılıyordu |
| Armatür yerleştir | 3,7 s | `yolBul`: her sorti için 2 × 360.000 elemanlı dizi ayrılıp dolduruluyordu; `maliyet`: her linyede tüm ızgara yeniden hesaplanıyordu; `linyeler`: her linye için tüm semboller süzülüyordu |
| Otomatik linye | 2,7 s | aynı (yolBul) |
| Hesaplar sekmesi | 4,0 s | 24.000 düğümlü sayfada **4 ayrı zorunlu yerleşim hesabı** (layout, her biri ≈ 0,7 s): sekme geçiş animasyonu, tablo sığdırma ölçümü, çizim genişliği ölçümü, boyut gözlemcisi |
| Tesisat planı sekmesi | 0,8 s | `sayi()` her çağrıda yeni Intl.NumberFormat kuruyordu (binlerce çağrı); tuval boyu okunurken erken yerleşim hesabı |
| Plan adı yazarken (tuş başına) | 0,39 s | Her tuşta tüm sekme yeniden kuruluyor ve 36.000 çizgi yeniden çiziliyordu |

## 3. Yapılan değişiklikler

| # | Dosya | Değişiklik | Neden sonuç değişmez |
|---|---|---|---|
| 1 | kat.js `analiz` | Çizgiler 1 m'lik ızgarada dizinlenir (`cizgiIzgara`). Her boşluk adayı için yalnız yakındaki çizgiler denenir. Duvar parçaları doğrultu kovalarına ayrılır: örtüşme ±4°, kesişme dik ±7° kovalardan aranır | Atlanan çizgiler koşulu zaten sağlayamaz (uzaklık / açı sınırı). Aday listesi sıra numarasına göre sıralı, tam taramayla aynı sıra |
| 2 | kat.js `ozelBul` | Asansör / şaft yazısından çıkan ışın yalnız ışının değdiği hücrelerdeki çizgilerle denenir | Kesişme toleransı (u ∈ [−0,001; 1,001]) kadar genişletilmiş sınır kutusu kullanılır; en yakın kesişim aynı |
| 3 | kat.js `odalar` | Duvar ucundan dik duvara 1,3 m'lik ışın, yalnız yakın duvarlarla | Aynı (genişletme %1) |
| 4 | kat.js `yolBul` | Uzaklık ve ata dizileri çağrılar arasında saklanır, "damga" dizisiyle sıfırlanır (360.000 elemanı her seferinde doldurmak yerine) | Aynı algoritma, aynı yığın sırası, aynı karşılaştırmalar |
| 5 | kat.js `maliyet` | Duvar uzaklığına bağlı taban maliyet ızgara başına bir kez hesaplanır (bant / tavan anahtarıyla); dolu / ceza her çağrıda eklenir | Float32 yuvarlama sırası aynı (taban → engel → dolu → ceza); bit düzeyinde aynı |
| 6 | kat.js `linyeler` | Linye başına sembol listesi bir kez kurulur (`q.l === no` ile aynı küme ve sıra) | Aynı liste |
| 7 | app/00 `sayi` | Biçimleyici ondalık hanesine göre saklanır | Çıktı aynı (2.000 rastgele ve sınır değerde denendi) |
| 8 | app/90 tablo sığdırma / çizim ölçümü | Tüm yazmalar → **tek okuma turu** → yazmalar. Sekme animasyonu Web Animations ile, zorunlu yerleşim hesabı yok. Boyut gözlemcisi yalnız genişlik değişince her şeyi ölçer; yükseklik değişiminde yalnız kabı ya da içeriği değişen tablo ve çizimleri ölçer | Kart görünümü ve çizim genişliği kararları aynı değerlerden. yerlesimapp.js: 2 ekran genişliği × 8 sekme + içerik / pencere değişimi, kararlar sayfa durduktan sonraki taze ölçümle aynı; v131 ile çıktı aynı |
| 9 | app/60 `tpCiz` | Mimari çizgiler ve yazılar ayrı bir tuvalde saklanır; ölçek, kaydırma, boyut, tema ve çizim değişmedikçe yeniden çizilmez. Görünür alan dışındaki çizgi ve yazılar atlanır. Aynı renk / kalınlık / kesiklikteki ardışık sembol çizgileri tek yolda çizilir | Önbellek anahtarı görünümün tamamı + çizim nesnesi. Piksel karşılaştırması: kenar yumuşatma kaynaklı küçük ton farkı piksellerin %0,4–0,9'unda; belirgin (> 32/255) fark %0,002 (16 piksel). Eksik çizim yok |
| 10 | app/60 `renderTplan` | Sekme kurulunca tuval bir sonraki karede çizilir (erken yerleşim hesabı yok) | Aynı çizim, bir kare sonra |
| 11 | app/90 `degisti` | Plan adı yazılırken yalnız plan düğmesi ve yan panel güncellenir (tüm sekme değil) | Ad yalnız bu düğmede ve yan panelde görünür; hesap her tuşta yine tam yapılır |

## 4. Sonuçlar (aynı makine, aynı senaryo)

| Adım | v131 | v132 | |
|---|---|---|---|
| Açılış (boş) | 478 ms | 473 ms | aynı |
| DXF oku + çözümle (5,3 MB) | 5.087 ms | 706 ms | **7,2×** |
| Planı ekle | 5.265 ms | 989 ms | **5,3×** |
| Aydınlatma hesabına aktar | 416 ms | 340 ms | |
| Armatürleri yerleştir (1.021) | 3.693 ms | 1.257 ms | **2,9×** |
| Otomatik linye ve güzergâh | 2.720 ms | 683 ms | **4,0×** |
| Yakınlaştırma (1 adım) | 107 ms | 109 ms | değişmedi (her adımda 36.000 çizgi yeniden çizilir, aşağıda) |
| Tuş: plan adı (kare dahil) | 393 ms | 94 ms | **4,2×** |
| Tuş: abone hat adedi (kare dahil) | 32 ms | 31 ms | zaten hızlı |
| Tuş: proje adı (kare dahil) | 32 ms | 31 ms | zaten hızlı |
| Sekme: Hesaplar (24.000 düğüm) | 4.034 ms | 2.196 ms | **1,8×** |
| Sekme: Tesisat planı | 844 ms | 488 ms | 1,7× |
| Yeniden açılış (kayıtlı proje + 650 KB mimari) | 4.934 ms | 948 ms | **5,2×** |
| Tesisat planı ilk açılış (güzergâhlar yeniden) | 2.963 ms | 804 ms | 3,7× |

Saf JS (node, test_hiz.js, 6 × 6 çoğaltılmış planlar):
- analiz: 590 → 83 ms ve 1.210 → 148 ms
- linyeler: 774 → 318 ms
- odalar: 269 → 137 ms (büyük plan)

Kayıt (test_depo.js): 200 aboneli proje (156 KB) için kaydetme hazırlığı 0,5 ms. Hesap (`hesapla`) 200 abone ≈ 35 ms; tipik projede 0,3–1,2 ms.

## 5. Sonucun değişmediği nasıl denetlendi

- **test_hiz.js (18 denetim):**
  - Çizgi ızgarası: 3.000 rastgele çizgi × 300 sorgu × 3 genişletme. Kutuya değen her çizgi listede; liste sıralı ve tekrarsız.
  - `yolBul`: 60 rastgele arama. Izgara boyu büyüyüp küçülüyor (tampon yeniden kullanımı). Önceki yöntemle aynı yol.
  - `maliyet`: 384 bileşim (bant, tavan, dolu, takip, ceza, kesin / değil, 3 çözünürlük). Bit düzeyinde aynı; dönen dizi bozulursa önbellek etkilenmiyor.
  - 3 sentetik plan 6 × 6 çoğaltılarak (180 oda, ≈ 800 armatür, ≈ 85 linye):
    - `analiz` (boşluk, parça, özel eleman), `odalar`, güzergâh ve kablo boyları;
    - v131 kat.js ile üretilmiş özetlerle (altin/hiz_beklenen.json) aynı.
  - Sayı biçimi aynı.
- **Gerçek çizimler:**
  - altin/dxf'teki 15 çizim, kullanıcının villa çizimi (yalnız yerelde) ve 5,3 MB büyük plan için `analiz` + `odalar` çıktısı hızlandırmadan önce kaydedildi, sonra karşılaştırıldı: fark yok.
  - Büyük planda 1.514 sembol / 169 linye güzergâh özeti aynı (d89be914…).
- **Tüm test takımı:** altın çıktı (39 çıktı), test_guzergah, test_mimari, tarayıcı akışları (aşağıda).
- **Önbellekler eski sonuç veremez:**
  - Taban maliyet ızgara nesnesine bağlıdır. Izgara, mimari çizim nesnesine (`Mi._iz`) bağlıdır. Çizim değişince (temizlik, katman, düzeltme) yeni nesne → yeni ızgara → yeni taban.
  - Mimari tuval katmanı görünüm anahtarı ve çizim nesnesi kimliğiyle saklanır.
  - Güzergâh önbelleği (`ROTA_ON`) v128'den beri tüm girdilerin JSON imzasıyla anahtarlanır.
  - Uygulamada çizim dizilerini yerinde değiştiren kod yok (arandı).

## 6. Değerlendirilen ama yapılmayanlar

- **Web Worker (arka planda hesap):**
  - **Gerekmiyor:** Ölçümlere göre tipik projede tuş başına iş 10–30 ms. En ağır tek işlem (64 daireli tek çizimde armatür yerleştirme) 1,3 s ve kullanıcı düğmesiyle başlıyor.
  - **Riskli:** Tek HTML dosyasında worker ancak `blob:` adresinden kurulabilir. claude.ai yayın ortamının güvenlik politikası buna izin vermeyebilir (doğrulanmadı), bu yüzden bir yedek yol da gerekirdi. 650 KB'lık mimari her işte kopyalanırdı. Durum (hesap, plan) iki yerde tutulurdu.
  - Yapılmadı. İleride gerekirse aday işler: `analiz` ve otomatik linye.
- **Canvas ve SVG:**
  - Tesisat planı zaten canvas'ta (36.000 çizgi + 1.000 sembol).
  - Kolon şeması, zayıf akım ve hesap çizimleri SVG'de. En büyüğü zayıf akım sekmesi: 9.339 düğüm, sekme 0,35 s.
  - SVG; seçilebilir metin, PDF/DXF çıktısıyla aynı öğe modeli ve yakınlaştırma sağlıyor. Ölçülen süreler buna değer; değiştirilmedi.
- **Yakınlaştırma adımı (≈ 105 ms):**
  - Süre yerel çizimde (rasterleştirme); profilde JS payı ≈ 25 ms.
  - Görünür alan dışı ayıklama yakınlaştırılmış görünümde işe yarar. Tüm plan görünürken 36.000 çizgi yine çizilir.
  - Ölçek değişince bitmap önbelleği de kullanılamaz.
  - Daha fazlası için çizgileri ölçeğe göre seyreltmek (LOD) gerekir. Bu görüntüyü değiştirir; yapılmadı.
- **Hesaplar sekmesi (537 satırlık aydınlatma tablosu, 24.000 düğüm):**
  - Kalan 2,2 s'nin çoğu tek bir yerleşim hesabı ve HTML kurulumu.
  - Satır başına katalog seçim kutusu (8 seçenek) en büyük kalem.
  - Tipik projede (≤ 60 oda) sorun değil. 500+ odada tabloyu sayfalara bölmek önerilir; arayüzü değiştirdiği için bu sürümde yapılmadı.
- **Artımlı hesap ("yalnız etkilenen hesap"):**
  - `hesapla()` her değişiklikte tam çalışıyor. Tipik projede 0,3–1,2 ms, 200 abonede 35 ms.
  - Kısmi yeniden hesap eski sonuç riski getirir, ölçülen kazanç yok. Bilerek tam hesapta bırakıldı.
  - Pahalı parçalar (güzergâh, oda, ızgara) zaten girdisine bağlı önbellekte.

## 7. Dosyalar

- kat.js: `cizgiIzgara` (yeni), analiz / ozelBul / odalar / yolBul / maliyet / linyeler / linyeTur. Testler için `_cizgiIzgara`, `_Yigin` dışa açıldı.
- app/00_cekirdek.js: `sayi`.
- app/60_tesisat_plani.js: `tpMimariKatman` (yeni), `tpCiz`, `tpCizKare` (yeni), `tpPlanAdYenile` (yeni), renderTplan.
- app/90_arayuz.js: `zoomHazirla`, `zoomOlc`, `zoomYaz`, `sigdirHazirla`, `sigdirOlc`, `sigdirYaz`, `degisenTablolar`, `sekmeGecisAnim` (yeni); gözlemciler; `degisti` (tesisat planı dalı).
- Testler:
  - test_hiz.js ve altin/hiz_beklenen.json (yeni);
  - yerlesimapp.js (yeni, tarayıcı);
  - perfapp.js (ölçüm aracı, test değil);
  - hepsi.sh.

## 8. Geriye dönük uyumluluk

- Veri biçimi değişmedi. Kayıtlı projeler ve mimari çizimler aynen açılır.
- Davranış farkı yalnız zamanlama:
  - Tesisat planı sekmesi kurulunca tuval bir kare (≈ 16 ms) sonra çizilir.
  - Kart görünümündeki bir tablonun içeriği değişince yeniden ölçüm, eskisi gibi boyut gözlemcisinde (120 ms sonra) yapılır.

## 9. Test sonucu

`bash hepsi.sh` → **39 geçti, 0 kaldı**. Tam çıktı: docs/asamalar/v132_test_ciktisi.txt.
- Yeni testler: test_hiz (18 denetim), yerlesimapp (tarayıcı).
- Hepsi geçti; altın çıktı testi (39 çıktı) tabanı yeniden kaydedilmeden geçti, yani hesap sonuçları aynı.
