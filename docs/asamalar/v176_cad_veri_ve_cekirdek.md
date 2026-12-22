# v176 — Aşama 1 — temel çizim: tesisat_cad.js veri modeli, polyline, pano serbest yerleşim ve taşıma, GRIP komutları

Yedek: yedek/v176_once. Yeni dosya `tesisat_cad.js` (saf modül); build.py `%%PLAN%%` içine eklendi; mevcut hesap / çizim modüllerine dokunulmadı (yalnız kat.js'e köprü, aşama 5).
- Veri: `plan.cad` (hatlar, düğümler, bağlar, ek panolar, ayar, kalıcı kimlik sayaçları). `cad` yoksa hiçbir şey eklenmez: eski projeler aynen açılır (test: "Eski proje").
- Polyline: `hatEkle` (≥2 köşe, tekrarlı noktalar atılır), `koseTasi / koseEkle / koseSil` (GRIP), `tasi`, `kopyala`, `sil` (bağlantı kaybı raporu), `birlestir`, `kir`, `trim`, `uzat`, `gerdir` (STRETCH). Bağlı köşe kendiliğinden koparılmaz.
- Pano: serbest yerleşim (duvara yaslama yalnız `ayar.panoYasla='Evet'`), her açıda döndürme (`pano.r`), sayısal koordinat, kopyalama, 5 bağlantı noktası + özel noktalar. Taşınan panonun bağlı hat uçları onunla gider, güzergâhın geri kalanı yerinde kalır.
- Otomatik güzergâh arayüzü (Alternatif / Birincile dön / N noktayı sil / Güzergâh noktası) kaldırıldı; algoritma duruyor.
Test: test_cad.js "pano", "polyline", "GRIP", "MOVE/COPY/DELETE/JOIN/TRIM/EXTEND/BREAK/STRETCH" blokları.
