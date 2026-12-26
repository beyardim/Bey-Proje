# v219: Tesis Tek Hat

Ana sayfada dördüncü bölüm. Fabrika, atölye, otel gibi tesislerin alçak gerilim dağıtımı: trafo ya da AG şebeke → ana pano → tali panolar → yükler.

- `tesis.js`: hesap çekirdeği (DOM'suz). Talep ve faz dağılımı, kablo kesiti, gerilim düşümü, kısa devre, şalter, kaçak akım, motor yol verme, kompanzasyon, malzeme, Excel'den yük listesi, otomatik düzeltme.
- `tesispafta.js`: A3 tek hat şeması ve hesap cetveli. Semboller, antet ve tablo Orta Gerilim paftalarıyla ortaktır (`ogpafta.js` → `ic`).
- `app/87_tesis.js`: sayfa. Kayıtlar tarayıcıda `bey_tesis_v1` altında, proje kayıtlarından ayrı; tek dosyalık yedeğe girer.

## Hesap kabulleri
- Gerilim düşümü: Elektrik İç Tesisleri Yönetmeliği md. 57. Aydınlatma ve priz %1,5, diğer %3; kendi trafosu olan tesiste ana panodan ölçülür, trafodan panoya en çok %5. Bakırda k = 50, x = 0,08 Ω/km eklenir. Alüminyumda k = 31 varsayımdır.
- Akım taşıma: TS HD 60364-5-52 çizelgeleri; aynı panodan çıkan devreler (en çok 9) yan yana kabul edilir, elle değiştirilir.
- Kısa devre: TS EN 60909-0, c = 1,1 / 0,9; faz-koruma akımında iletken direnci 1,5 · R20.
- Koruma: Ib ≤ In ≤ Iz, kesme kapasitesi ≥ baradaki Ik3, TN'de Ik1 ≥ ani açma akımı, TT'de kaçak akım koruması, prizde 30 mA.
- Motor: kendi trafosu varsa yol almada en çok %15 düşüm; yoksa doğrudan yol verme sınırı 7,5 / 15 / 30 kW (md. 52).

## Bu sürümde yok
I²t, seçicilik eğrisi, jeneratör ve transfer, UPS, harmonik, parafudr seçimi, pano ön görünüşü, pozlu keşif.
