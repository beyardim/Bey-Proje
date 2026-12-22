# v184 eki — istek matrisi ve gerçek AutoCAD projesiyle doğrulama

Uygulama (HTML) değişmedi; yeni olan: `tpgercek.js` testi, `docs/PROMPT_UYGUNLUK_MATRISI.md`, `docs/KULLANIM_CAD.md`.

- 21 bölümlük isteğin her maddesi koda ve teste eşlendi; eksik çıkan işlev bulunmadı. Yalnız TEST 15'in PDF ayağı otomatik kanıtlanmamıştı: şimdi `tpgercek.js` ile kanıtlandı.
- Gerçek AutoCAD DXF'i (AC1032): okuma 0,2 sn (3,2 MB) ve 1,6 sn (38 MB); plan eklendi, linye çizildi, DXF ve PDF çıktı; 7/7 denetim, sayfa hatası yok.
- Test harness düzeltmesi: PDF `ArrayBuffer` olarak gelir; kaydı `Uint8Array` ile okumak gerekir (`Array.from(ArrayBuffer)` boş döner).
- Doğrulanamayan: DXF'in AutoCAD/ZWCAD/BricsCAD'de görsel açılışı; dokunmatik.
