# v167 — Tasarım belirteçleri (yalnız CSS)

**Kapsam:** sablon.html. Hesap, kayıt yapısı, düğme işlevleri ve JS değişmedi.

## Yapılanlar
- Tek kaynak belirteç bloğu (açık/koyu): marka, zemin, panel, panel-2, kanvas, kenar, yazı/yazı-2/yazı-3, uygun, uyarı, hata, bilgi, odak.
  Eski değişkenler (--bg, --surface, --ink, --accent, --ok, --warn, --bad, --info, --line, --focus, --vurgu) bu belirteçlerden beslenir; eski kurallar bozulmadı.
- Yazı basamakları: 11/12/13/14/16/20/28 px (--t-xs … --t-3xl). CSS'teki 153 boyut bildirimi en yakın basamağa çekildi (eşitlikte küçük). Önceki: 20 farklı boyut.
- Boşluk (4 px ızgara) ve kontrol yüksekliği (32 / 28 px) belirteçleri; .btn min-yükseklik 32, .btn.sm 28.
- Genel :focus-visible odak halkası (--odak); girdi alanlarındaki mevcut odak stili korunur.
- --ink-3 (soluk metin) açık temada #8a93a6 → #6b7487: kontrast ≈3,2:1 → ≈4,8:1.
- Marka rengi açık temada #00205b → #1e3a6e (düğme/vurgu), koyu temada #9bb6f0 → #7ea6e8.

## Kapsam dışı (sonraki sürümlerde)
- CSS içindeki sabit hex renklerin (≈140) kademeli olarak var()'a çevrilmesi; üst bant (#00205b) şimdilik aynı.
- app/*.js içindeki satır içi renk/yazı boyutları ve SVG çizimler.

## Test
Tam takım 60/60 (v167_test_ciktisi.txt). Önce/sonra ekran ölçümü: tüm sekmelerde düğme ve alan sayıları aynı; sayfa yükseklikleri ±%1.
