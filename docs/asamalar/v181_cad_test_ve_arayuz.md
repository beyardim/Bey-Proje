# v181 — Aşama 6 — arayüz (araç çubuğu, paneller, durum çubuğu), tarayıcı testi, belgeler

- Arayüz: app/61_tesisat_cad.js (araçlar, lastik bant, OSNAP işareti, GRIP kareleri, OFFSET / MOVE / COPY / STRETCH önizlemesi, durum çubuğu, hat / pano / çoklu panelleri, F3 F8 F10 Enter Esc Backspace Delete). Mevcut toolbar sadeleştirildi; Gelişmiş ▾ menüsü.
- Testler: `test_cad.js` (Node, mantık), `tpcadapp.js` (tarayıcı: pano serbest yerleşim, 5 köşeli polyline, 5 cihaz + pano bağlantısı, OFFSET ×3 5 cm, UNDO/REDO, GRIP sürükleme, 3 dallı T, kesişme ≠ bağlantı, kayıt ve yeniden açma, DXF katmanı). İkisi de test/calistir.js'te ("güzergâh" grubu).
- Belgeler: docs/CAD_LINYE.md (kullanım, veri modeli, v1'de olmayanlar), TESTLER.md, VERI_MODELI.md, app/BENIOKU.md.
