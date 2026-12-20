# v182 — CAD ekleri (eksikler + çizimi kolaylaştıran 12 öneri)

Kapsam: yalnız Tesisat planı CAD modülü (`tesisat_cad.js`, `app/61_*`, yeni `app/62_tesisat_cad_ek.js`). Hesap / mühendislik algoritmalarına dokunulmadı. Yedek: `yedek/v182_once`.

## Eklenenler
Yay (3 nokta), yuvarlak OFFSET köşesi, OFFSET kesişme engelleme, otomatik T ve otomatik bağlantı (varsayılan kapalı), toplu bağlantı (mesafe / pencere), aralıklı yerleştirme, duvar yönü POLAR, duvardan offset, canlı uyarı + kopuk uç halkaları, sıçrama yayı, stil kopyala, çoklu seçimde toplu özellik, katman paneli (göster / kilit / izole), renk profili seçici, sembol / pano bağlantı noktası tanımı, STRETCH ile semboller.

## Veri
Yeni alanlar yalnız ekleme: `hat.yay`, `hat.katman`, `ayar.{otoBagla,otoT,sicrama,uzunUyari,kopukGoster,duvarPolar,katmanKilitli}`, `sembol.bp[]`, `pano.bp[]`. Eski projeler aynen açılır.

## Test
- `node test_cad.js`: 228 kontrol (v181'de 166), hepsi geçti.
- `node tpcadapp.js` (eski akış): 17/17. `node tpcadek.js` (yeni): 16/16.
- Tam suite ve golden sonuçları: `v182_test_ciktisi.txt`.

## Sınırlar
Gerçek DXF ARC yok (yay doğru parçalı); dokunmatik cihazda denenmedi; duvardan offset / duvar POLAR'ı gerçek DXF ile tarayıcıda uçtan uca denenmedi (saf modülde sahte duvar verisiyle test edildi).
