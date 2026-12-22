# v136 — Mimari 1: mimari tanıma iyileştirmeleri

Mimari çizim salt okunurdur (onaylı karar). Bu aşamada çizim değiştirilmez; yalnız okunması ve raporlanması iyileştirildi.

## A. Yapılan geliştirmeler
1. **LWPOLYLINE yay (bulge) desteği**: DXF grup kodu 42 artık polyline ve VERTEX'te bulge olarak okunuyor (INSERT'te ölçek olarak kalıyor). Yaylar yerel koordinatta parçalanıyor. Önceden yay düz çizgi sayılıyordu: test odasında 43,94 m² çıkıyordu, doğrusu 56 m²; artık ±%4 içinde. Bulge içermeyen dosyalarda çıktı birebir aynı.
2. **Çok eşli duvar eşleştirmesi**: bir çizginin aynı uzaklıkta (±2 cm) birden fazla karşı çizgisi varsa hepsi eşleniyor. Önceden yalnız ilki alınıyordu. Bu, ortasında T birleşimi olan duvarlarda eksik duvarı düzeltir.
3. **Duvar grafiği** (yeni saf modül `mimari_graf.js`):
   - Aynı şeritteki parçalar (birleşim boşluğu ya da açıklıkla ayrılmış olanlar) tek duvar olarak birleştiriliyor.
   - Eğrisel duvar zinciri: en az 3 kiriş ve 4–30° dönüş.
   - L, T ve X birleşimleri bulunuyor.
   - Açıkta kalan duvar uçları (açıklık kenarında olmayanlar) listeleniyor.
   - Kalınlık dağılımı çıkarılıyor.
   - Kendi duvar tanıması yok; tanıma tek yerde, `kat.js analiz`.
4. **Kapı kanadı ve açılma yönü** (`kapiKanatlari`):
   - Kapı boşluğunun ucuna oturan 60–120° yay, yarıçapı kapı genişliğine yakınsa kanat sayılıyor.
   - Çıktı: menteşe noktası, genişlik, menteşe tarafı, açıldığı oda / karşı oda, içe ya da dışa açılma ve açılma alanı (ileride güzergâh engeli olarak kullanılacak, v140).
   - Tesisat planında yeşil çeyrek daire ve menteşe noktası olarak çiziliyor.
5. **Mimari analiz raporu** (`analizRaporu`), tesisat planı analiz panelinde gösteriliyor. İçeriği:
   - duvar (eğri ve tek çizgi dahil), birleşimler, açık uç, kalınlık;
   - oda, kapı, kanat, pencere, kolon, şaft, merdiven, asansör;
   - üst üste çizgi, tanımsız nesne, temizlenen nesne sayısı (katman / kopya / kısa);
   - oda yazısı ve odaya oturan yazı sayısı, ölçek.
6. **Güven puanı** (sezgisel, kodda açıklamalı). Puanı oluşturan bileşenler raporda ayrıca gösteriliyor.
   - Bileşenler: ölçek 25 + duvar 25 + oda 25 + süreklilik 15 (her açık uç −3) + kapı 10.
   - Düzey: 75 ve üstü yüksek, 50–74 orta, 50'nin altı düşük.
7. **Temizleme kaydı**: `temizle` silinen çizgileri nedenine göre (katman / kopya / kısa) ayrı tutuyor (`T._silinen`). Orijinal veri değişmiyor. Bu kayıt v137 Temizleme ekranının altyapısıdır.
8. **Kat numarası tek fonksiyonda** (v135'te başlandı, `veri.katNumara`). calc, sema ve kat aynı fonksiyonu kullanıyor.

## B. Değişen / eklenen dosyalar
| Dosya | Değişiklik |
|---|---|
| plan.js | bulge, `yayNoktalari`, `yayKaydet`, `polyNoktalari`, `yayNesne` çıktısı |
| mimari_graf.js (yeni) | `duvarGrafi` |
| kat.js | çok eşli eşleştirme, `M.yaylar`, sıkıştırmada yay alanı (`a`), `T._silinen`, `analizRaporu`, `kapiKanatlari` |
| build.py | PLAN = plan.js + mimari_graf.js + kat.js |
| app/60_tesisat_plani.js | rapor paneli (`tpRapor`, `tpRaporHtml`), kanat çizimi |
| test_mimari.js | v136 bölümü (toplam 126 denetim) |
| altin/dxf_uret2.py (yeni) | 6 sentetik bilinen-cevaplı çizim ve v136_beklenen.json |
| altin/mimari_beklenen.json | bilinçli değişikliklerle yeniden kaydedildi |
| paket/proje_kopyala.py | yeni dosyalar pakete eklendi |

Başka modüllere müdahale edilmedi. build.py yalnız yeni modülü derlemeye katmak için değişti.

## C. Yeni fonksiyonlar
- `TuelsanMimariGraf.duvarGrafi(an)`
- `TuelsanKat.analizRaporu(Mi, ayar)`
- `TuelsanKat.kapiKanatlari(Mi)`: sonuç önbellekte tutuluyor.
- Uygulama tarafında `tpRapor` ve `tpRaporHtml`.

## D. Entegrasyon
- Rapor ve kanat çizimi tesisat planı analiz ekranında görünüyor.
- Sıkıştırılmış kayıt yayları taşıyor (en fazla 2000), bu yüzden kanatlar yeniden açılışta korunuyor.
- Eski kayıtlarda yay bilgisi yok. Bu projelerde kanat görmek için DXF'in yeniden yüklenmesi gerekir; diğer her şey eskisi gibi açılıyor.

## E. Test sonuçları (gerçek çıktı: v136_test_ciktisi.txt)
- Tüm paket: **42 geçti, 0 kaldı, 0 atlandı**.
- test_mimari: **126 denetim**. Bilinen-cevaplı çizimlerde sonuçlar:

| Çizim | Sonuç |
|---|---|
| Eğri, ARC ve LWPOLYLINE | alan 56 m² ±%4, 1 eğri duvar |
| Tek çizgi | 2 oda, 5 duvar, 4 L, 2 T |
| Üst üste | 3 kopya tespit |
| L / T | 5 duvar, 4 L, 2 T, kalınlık 20/10 cm |
| Kapı | 2 kanat (menteşe, genişlik, iç/dış doğru); sıkıştır / aç sonrası korunuyor |

- Sentetik raporlar: kapı 6, pencere 5, kolon 3, şaft 1, merdiven 1, asansör 1.
- Altın test 39/39. Hız testi 18/18 (v131 özetleri değişmedi).
- Gerçek villa projesinde (yerel, pakette yok) analiz karşılaştırmasında yalnız bilinçli farklar çıktı. Örnek: 1,80 m "kapı" olarak sayılan açıklık artık 1,40 m pencere. Pencere çerçevesine oturuyor; ekranda kanatlarla da doğrulandı.

## F. Performans (büyük plan, 5,3 MB, 64 daire; v135 → v136)
| Adım | v135 | v136 |
|---|---|---|
| DXF oku + çözümle | 751 ms | 854 ms |
| planı ekle | 868 ms | 1199 ms |
| yerleştir | 1327 ms | 1485 ms |
| otomatik linye | 716 ms | 757 ms |
| tplan sekmesi | 586 ms | 523 ms |
| yeniden açılış | 1097 ms | 1078 ms |

Planı ekle adımı yaklaşık 330 ms yavaşladı. Ölçülen nedenleri (Node):
- rapor yaklaşık 100 ms;
- duvar grafiği yaklaşık 35 ms;
- kanat yaklaşık 21 ms (önbellek ve ızgara ile 73 ms'den düşürüldü).

DXF oku ve yerleştir adımlarındaki 100–150 ms fark ölçüm gürültüsü sınırında. Yay parçalama yalnız bulge bulunan dosyalarda ek iş yapıyor. Hızlanma iddiası yok.

## G. Eksikler
- Temizleme ekranı (liste, önce/sonra, geri al): v137.
- Kanat açılma alanı henüz güzergâhta engel değil: v140.
- Güven puanı sezgiseldir, gerçek projelerle kalibre edilmedi.
- Eğrisel duvar çizimde yay olarak değil kiriş zinciri olarak raporlanıyor.

## H. Riskler
- Yaylar mimari çizimde başka amaçla da (mobilya, dekor) kullanılabiliyor. Bu tür yaylar ancak bir kapı boşluğu ucunda ve uygun yarıçaptaysa kanat sayılıyor, ama yanlış eşleşme ihtimali sıfır değil.
- Çok eşli eşleştirme, birbirine çok yakın paralel çizgilerde (kaplama ya da denizlik) fazladan duvar üretebilir. Villa ve büyük planda gözlenmedi.

## I. Yeni sürüm
- `surumler/v136.html`: build ile byte düzeyinde aynı.
- Yedekler: `yedek/v135_once` (değişiklik öncesi) ve `yedek/v136`.
- Yayın: BEY PROJE artifact'ı güncellendi.
