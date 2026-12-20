# v188: sürüm birleştirme + v187 sonrası değişiklikler

## Sürüm yönetimi
- Tek kaynak: `SURUM` dosyası (şu an `v188`). `build.py` bunu HTML'e yazar (`<meta name="bey-surum">`, `window.BEY_SURUM`).
- Kaynak klasörü adı (`BEY_PROJE_v188`), `OKU_BENI.txt` başlığı, HTML ve en son `docs/asamalar/vNNN_*.md` notu aynı sürümü göstermeli; `test_surum.js` denetler (hepsi.sh'de).
- Önceki durum: klasör adı v184, içerik v187'ydi; bu not karışıklığı kapatır.

## v187'den sonra yapılanlar
- AutoCAD DXF açılış hataları: PlotStyleName (LAYER 390 + ACAD_PLOTSTYLENAME sözlüğü/placeholder + CLASSES), AcDbDimStyleTable (tablo başlığında 100 işareti).
- GT akım kontrolü, seçicilik (YKŞ 4x), "Enerji müsaadesinden sonra…" notu ayarı (`duAnaNot`).
- Sol üst adres bloğu (elektrik paftası ve tesisat planı paftası).
- Şerit pafta S300/S600/S900: kullanıcı blok sırası korunur, sembol listesi antetin yanında.
- GD hesabı şekilleri ortalandı; kolon hattı boyu etiketi (`kolonBoy`); monofaze sigorta etiketi 1x.
- Testler: test_ga_pafta.js (37 kontrol).

## Doğrulanmadı
- AutoCAD 2027'de yeni DXF açılışı; TKGM canlı parsel çekme (08.12.2026'da servis günlük limit 403 verdi).
