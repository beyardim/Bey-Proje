# BEY PROJE — Performans

Ölçüm: `node perf.js` (Chromium, 1440 px, 38 aboneli büyük apartman örneği `altin/projeler/02_buyuk_apartman.json`). `HTML=t127.html node perf.js` aynı ölçümü v127 ile yapar. CPU profili: `node prof.js zayif,pafta`.

## Sekme geçişi (ms)

"İlk boyama": sekmeye tıklandıktan sonra sayfanın ekranda görünmesi. "Tamamı": ağır çizimler dahil.

| Sekme | v127 ilk boyama | v128 ilk boyama | v128 tamamı |
|---|---|---|---|
| Zayıf akım | 917 | **34** | 795 |
| Pafta | 533 | **58** | 534 |
| Kolon şeması | 147 | **115** | 145 |
| Kontrol | 34 | 42 | 42 (artık hesap kayıtları ve veri bütünlüğü de var) |
| Hesaplar | 91 | 94 | 94 |
| Aboneler | 55 | 39 | 40 |
| İcmal | 67 | 59 | 59 |
| AG bağlantı | 111 | 68 | 68 |
| Yükleme tablosunda bir hücreyi değiştirme (hesap + ekran) | 22 ort. / 32 en çok | 19 / 27 | — |
| Uygulamanın açılışı (DOMContentLoaded) | 364 | 340 | — |

## Yapılan iyileştirmeler

1. **Ağır çizimler ertelenir** (`tembel()`, app/90_arayuz.js): kolon şeması, pano şemaları, zayıf akım paftası, birleşik şema ve elektrik paftası sekme açılırken değil, sayfa ilk boyandıktan hemen sonra sırayla eklenir. Yerlerinde "Çizim hazırlanıyor…" görünür. Sekme anında açılır; büyük SVG'nin ayrıştırılması ve yerleşimi arka arkaya gelen kısa işlere bölünür.
2. **Yerleşim hesabı (layout) tekrarı kaldırıldı**: tabloların kart görünümüne geçip geçmeyeceği (`sigdir`) ve çizim önizlemelerinin boyu (`zoomKur`) önce hepsi okunup sonra hepsi yazılarak hesaplanır. v127'de her tablo ve her çizim için tarayıcı ayrı ayrı yerleşim hesabı yapıyordu (pafta sekmesinde tek başına ≈ 280 ms).
3. **Mimari analiz**: kullanıcının villa planında (6.854 çizgi) analiz 294 → ≈ 200 ms (çift duvar eşleşmesinde katman koşulu gereksiz eşleşmeleri baştan eliyor). Analiz, oda ve güzergâh ızgarası çizim başına önbellekte tutulur; temizlik ayarı ya da düzeltme değişmedikçe yeniden hesaplanmaz.
4. **Hesap motoru** zaten hızlıydı: 38 aboneli projede tam hesap ≈ 7 ms, hesap kayıtlarının üretimi ≈ 2 ms (Node ölçümü).

## Sınırlar

- Çizimlerin tamamının ekrana gelmesi hâlâ SVG'nin büyüklüğüyle orantılıdır (zayıf akım paftası 38 dairede ≈ 0,8 s). Bunu daha da azaltmak için önizlemeyi SVG yerine resim (`<img>`) olarak göstermek mümkün; ancak o zaman gömülü yazı tipi kullanılamaz ve yakınlaştırmada yazılar sistem yazı tipine döner. Bu yüzden yapılmadı.
- Linye güzergâhı her linye için Dijkstra ızgarasında çalışır; çok büyük planlarda (90.000 hücre sınırı) ızgara çözünürlüğü kendiliğinden kabalaşır.
