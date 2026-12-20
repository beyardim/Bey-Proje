# v183 — AG bağlantı hattı vaziyet planına AutoCAD komutları

Yedek: `yedek/v183_once`. Yeni dosyalar: `agb_cad.js` (saf geometri, build'e eklendi), `app/76_agb_cad.js` (arayüz). Değişen: `app/75_agb.js` (yakalama, komut satırı, önizleme kancaları), `app/90_arayuz.js` (araç seçimi: CAD komutlarında seçim korunur). Hesap / çıktı / veri biçimi değişmedi.
Komutlar ve sınırlar: `docs/AGB_CAD.md`.
Test: `test_agbcad.js` 46/46, `tpagbcad.js` 22/22; tam suite ve golden sonuçları `v183_test_ciktisi.txt`.
