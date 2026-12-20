# v171 — Pafta: Sayaç Akım Kontrolü tablosu

- HESAPLAR sayfasına "SAYAÇ AKIM KONTROLÜ" bloğu eklendi (Abone, Sayaç, In(Imaks), Sigorta, Sonuç).
- Kural: direkt sayaç önü sigorta ≤ Imaks (tek faz 5(80) A, üç faz ve kombi 5(100) A); X5'te trafo birincil akımı ≥ sigorta. Eşikler değişmedi (X5 sınırı 80 A).
- Aynı sayaç/sigortaya sahip aboneler gruplanır.
- Talep formülündeki "en az 3000 W" bilgisi taşan satırdan ayrı küçük nota alındı (sayfa sığımı).
- Sütun dengeleme `oynar` içine 'SA' eklendi; görsel kontrol: 02_buyuk_apartman, çakışma yok.

Test: test_dogrulama 84/84 (4 yeni test), golden 39 çıktı yeniden kaydedildi (yalnız pafta/hesap yerleşimi değişti, sayısal sonuçlar aynı).
Tam takım çıktısı: `v171_test_ciktisi.txt`.
