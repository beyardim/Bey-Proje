# Tesisat planı CAD isteğinin (21 bölüm) uygulama durumu — v184/v185

Her satır, isteğin bir bölümünün nerede ve hangi testle doğrulandığını gösterir. "Test" sütunundaki her ad `test/calistir.js` listesinde kayıtlıdır; son tam çalıştırma: **67/67 geçti** (docs/asamalar/v184_test_ciktisi.txt).

| Bölüm | İstek | Uygulama | Test |
|---|---|---|---|
| 2.1 | "Otomatiğe Dön" arayüzden kalksın, algoritma silinmesin | Arayüzde yok; `linyeRota` (kat.js) ve `tesisat_duzen.js` duruyor | tpcadapp.js, duzapp.js |
| 2.2 | Sadeleşmiş araç çubuğu, yapılmamış komut görünmesin | Seç, Pano, Sembol, Linye çiz, OFFSET, Bağlantı, T, MOVE, COPY, GRIP, JOIN, TRIM, EXTEND, DELETE, UNDO, REDO; gelişmişler "Çizim araçları ▾" | tpcadapp.js |
| 3 | Pano serbest, döndürme, koordinat girişi, kopyalama, bağlantı noktaları | `plan.panolar[]`, `ayar.panoYasla`, panel: x, y, açı, kopyala, bağlantı noktası tanımla | test_cad.js TEST 1, tpcadek.js |
| 4 | PLINE benzeri manuel linye, Enter/çift tık, Esc, geri al | `hatlar[]` tek polyline; Backspace son nokta | TEST 2, tpcadapp.js |
| 5–6 | OFFSET, 50 mm varsayılan, sağ/sol/iki taraf, çoklu, toplu, köşe, kesişme | `TuelsanCad.ofset`; gerçek koordinat (metre), merkezden merkeze; kopyalar bağımsız | TEST 3, 4, 5; "OFFSET kesişme engelle" |
| 7 | GRIP EDIT | köşe taşı, ekle, sil, uç; bağlı köşe kendiliğinden kopmaz | TEST 6 |
| 8 | OSNAP (9 mod, çoklu, yalnız konum) | uç, orta, kesişim, en yakın, dik, merkez, düğüm, sembol, pano; mimari isteğe bağlı | TEST 7 |
| 9 | ORTHO, POLAR, açı gösterimi | varsayılan 8 açı, özel açı, ortho açılınca polar kapanır, duvar yönü | TEST 8 |
| 10 | Geometri ile elektrik ayrı, özellik paneli, numara, renk | `linye: null` = yalnız geometri; panel alanları; numara çakışması engellenir; renk profili | TEST 10, "numaralandırma, renk, katman" |
| 11 | T bağlantısı, dallandırma | `dugumler[]`; dal boyu ayrı; ana kimlik korunur | TEST 9 |
| 12 | Cihaz bağlama ve bağlantı denetimi | `baglar[]`; Denetim sekmesinde "ÇİZİM BAĞLANTISI" | TEST 11, "kontrol raporu" |
| 13 | MOVE, COPY, DELETE, JOIN, TRIM, EXTEND, BREAK, STRETCH | hepsi uygulandı | "MOVE / COPY / DELETE / JOIN / TRIM / EXTEND / BREAK" |
| 14 | Metraj ve hesap | `linyeler()` → `calc.js`; ikinci formül yok; geometrik uzunluk ile malzeme ayrı | TEST 12 |
| 15 | Araç çubuğu, sağ panel, alt durum çubuğu | komut, koordinat, mesafe, açı, OSNAP/ORTHO/POLAR, birim, OFFSET mesafesi | tpcadapp.js |
| 16 | Katmanlar | ELEKTRIK_*, ZAYIF_AKIM, MIMARI; göster/kilitle/izole | "katman yönetimi" |
| 17 | Kayıt, UID, UNDO/REDO | kalıcı kimlikler; eski projeler açılır; anlık görüntü ile geri alma | TEST 13, 14 |
| 18 | TEST 1–15 | 1–14 test_cad.js'te; **TEST 15 (DXF + PDF)**: DXF yazıcı test_cad.js'te, PDF ve gerçek proje **tpgercek.js** (v185) | bkz. aşağı |
| 19 | Kurallar | kaynak sıfırdan yazılmadı; eski projeler açılır; altın çıktı 39/39 aynı | altin, hepsi.sh |
| 21 | Aşamalı geliştirme | v176–v183 aşamalar, v184 serbest çizim | docs/asamalar |

## TEST 15 ve gerçek AutoCAD projesi (v185)
`tpgercek.js`, AutoCAD'de çizilmiş gerçek DXF'leri (AC1032) uygulamaya alır, "Planı ekle" der, üzerine 4 köşeli linye çizer, DXF ve PDF çıkarır. Dosyalar özel olduğu için pakete girmez; `BEY_GERCEK_DXF=/yol/a.dxf:/yol/b.dxf node tpgercek.js` ile çalışır, yoksa atlanır. Sonuç (bu çalışma): orta boy proje (3,2 MB, 6 bin varlık) ve 38 MB'lık çizim (yaklaşık 135 bin varlık) için **7/7 denetim**, sayfa hatası yok.

## Doğrulanamayanlar (dürüst liste)
- DXF'in AutoCAD / ZWCAD / BricsCAD'de görsel olarak açılması bu ortamda denenemedi; yalnız yazılan dosyanın yeniden okunması ve katman/varlık içeriği doğrulandı.
- Dokunmatik ekran denenmedi.
- Yay gerçek DXF ARC değil, parçalı polyline'dır (serbest çizimdeki yay ise gerçek ARC yazar).
- Gerçek projedeki mimari çizgi, katman ve sembol *tanıma doğruluğu* (hangi blok hangi cihaz) ayrı bir konudur; bu test yalnız açma, çizme ve çıkarma zincirinin hatasız çalıştığını gösterir.
