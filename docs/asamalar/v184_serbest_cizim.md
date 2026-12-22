# v184 — Tesisat planı: serbest çizim katmanı ve DXF geri okuma

## Amaç
Tesisat planında AutoCAD'e girmeden çizim yapabilmek (Faz 1) ve AutoCAD'de değiştirilen DXF'i plana geri alabilmek (Faz 3).

## Ne eklendi
- `tesisat_serbest.js` (saf modül `TuelsanSerbest`): nesne modeli, dönüşümler, blok, tarama, ölçü, DXF geri okuma çözümleyicisi.
- `app/63_tesisat_serbest.js`: araçlar ve panel. "Serbest çizim ▾" menüsü: çizgi, çoklu çizgi, dikdörtgen, daire, yay (3 nokta), yazı, ölçü, tarama, seç, taşı, kopyala, döndür, yansıt, ölçekle, dizi, blok yap/ekle, DXF'ten al.
- Veri: `pl.cad.serbest = {v, n:[...], bloklar, sayac}`. Hesaba, metraja ve bağlantı grafiğine girmez; ekranda, PDF'te ve DXF'te görünür. Eski projeler değişmeden açılır (alan yoksa boş).
- DXF ankrajı: DXF dışa aktarımında `BEY_ANKRAJ` katmanında iki görünmez (0,2 mm) yazı (`BEY|planId|px|py`). Geri okumada ölçek ve başlangıç bundan bulunur; pafta küçültme/ötelemesi olsa da koordinat plan koordinatına döner.
- `plan.js`: `oku(buf,{ham:true})` (bloklar, DIMENSION, renk, dönüklük, atlanan tür sayımı). Ham olmayan davranış değişmedi.
- Düzeltmeler: yalnız serbest çizim içeren plan artık paftaya/DXF'e giriyor (`tpPaftalar`); ekranda yazı dönüklüğü; araç değişince panel hemen yenilenir; yeni katman adı menüde hemen görünür.

## Testler (gerçek çıktı: v184_test_ciktisi.txt)
test_serbest.js 100/100, tpserbest.js 40/40, test_cad.js 228/0, tpcadek, tpcadapp, tpagbcad temiz, altın 39 birebir aynı. Tam set sonucu çıktı dosyasında.

## Bilinen sınırlar
- Ölçü ve blok DXF'e dağılmış (patlatılmış) varlık olarak yazılır; DXF'te BLOCK/DIMENSION/HATCH nesnesi yok. AutoCAD'den dönüşte ilişki (associativity) kaybolur.
- HATCH, SPLINE, SOLID içe alınmaz; atlananlar raporda sayılır. Dolgulu tarama yok (çizgi taraması).
- Serbest nesnelerde tutamaç (grip) yok; dokunmatik denenmedi.
- Ankrajı olmayan (bu uygulamadan çıkmamış) DXF'te birim seçimi gerekir, başlangıç doğrulanmaz.
- "Hat olarak al" bağlantısız, linyesiz hat üretir; AutoCAD'de taşınan çizgi yeni hat olur, eskisi kalır.
- Faz 2 (komut satırı, özellik paleti) ve Faz 4 (Windows eklentisi) yapılmadı.
