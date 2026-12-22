# v169 — Kolon şeması ve pafta: sayaç etiketi In(Imaks)

**Kapsam:** yalnız sema.js (etiket yazısı). Hesap değişmedi.
- Kolon şeması: sayaç altı etiketi `5A` / `3x5A` → `5(80)A` (tek faz), `3x5(100)A` (üç faz direkt/kombi). X5 sayaç `3x5A` kalır.
- Pafta sayaç detayı: aynı etiket.
- Etiket hatların soluna yaslı (`yaziGen` ile genişlik hesabı); ilk denemede 5(80)A kolon hattıyla çakıştı, ekran görüntüsünde fark edilip düzeltildi.
- Veri: `o.sayacAmper` (kural: sayac.amper 5 (80), sayac.amper.tri 5 (100), sayac.kombi.amper 5 (100)); elle girilen değer aynen yazılır.

## Test
Tam takım 60/60 (v169_test_ciktisi.txt). Altın: 12 fark (yalnız etiket metni ve konumu), yeniden kaydedildi → 39 çıktı birebir.

## Bekleyen (onay): docs'taki Yönetmelik Uyum Denetimi raporu — bölüm A (A1–A7 kural düzeltmeleri), B (eklenecek denetimler), E (paftaya sayaç akım kontrol tablosu).
