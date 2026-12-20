# AG bağlantı hattı — AutoCAD benzeri düzenleme komutları (v183)

Vaziyet planı ekranında (AG bağlantı hattı ve şantiye projesi) önceden vardı: Seç (tıklama, kutu / kement, Shift ile çıkar), Kırp (hızlı), çizim araçları, ORTHO (F8), uç + orta nokta yakalama (F3), sayı yazarak uzunluk, ölçek, geri al, yakınlaştırma.
v183 ile eklenenler (araç çubuğunda yeni düğmeler; her komutun ipucu komut satırında görünür):

| Komut | Akış |
|---|---|
| OFFSET | mesafeyi yaz + Enter (ya da iki noktaya tıkla) → çizgiye tıkla → tarafı tıkla; tekrarlanır, Esc bitirir. Kapalı şekilde iç / dış, açıkta sol / sağ. Parsel ofseti kapalı açık çizgi olur |
| MOVE / COPY | nesne seç (+ Enter) → taban → hedef (ya da mesafe yaz). COPY tekrarlar |
| ROTATE | nesne + Enter → merkez → açı için tıkla ya da derece yaz |
| MIRROR | nesne + Enter → eksenin iki noktası; özgün korunur, ayna kopyası eklenir |
| SCALE | nesne + Enter → taban → katsayı yaz |
| ARRAY | nesne + Enter → (adet yaz) → taban → adım noktası |
| EXTEND | açık çizginin ucuna tıkla; doğrultusunda ilk kesen çizgiye uzar |
| BREAK | çizgiye tıkla; açık çizgi ikiye bölünür, kapalı şekil açılır |
| JOIN | iki açık çizgiye tıkla (aynı tür, uçlar yakın); kapanırsa kapalı şekil olur |
| FILLET / CHAMFER | yarıçap / mesafeyi yaz + Enter → köşeye tıkla; tekrarlanır |
| Yakalama | kesişim ve dik ayak eklendi (F3 ile açılır / kapanır); POLAR (F10): 45° katları |

Nesneleri önceden Seç aracıyla (kutu / kement) seçip komuta geçebilirsiniz; seçim korunur.
Birim: ölçek tanımlıysa metre, değilse piksel. Her komut tek geri al (Ctrl+Z) adımıdır.
Kablo, direk ve kofre bu komutlarla değişmez (Seç aracıyla taşınmaya devam eder). Hesap, çıktı ve veri biçimi değişmedi; eski projeler aynen açılır.

## Sınırlar (dürüst liste)
- "Yakın nokta" (nearest) yakalama yok; kesişim ve dik var.
- Yay ve eğri yok (FILLET yayı doğru parçalı çizgidir).
- OFFSET'te köşeler sivridir (miter); çok yakın köşelerde sonuç kendini kesiyorsa komut reddeder.
- Sokak yazıları yalnız MOVE / COPY / ROTATE / MIRROR / SCALE / ARRAY ile işlenir.
- Dokunmatik cihazda denenmedi.
