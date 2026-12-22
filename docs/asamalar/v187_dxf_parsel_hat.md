# v187: ortak DXF yazıcı, parsel koordinatı, AG hat tasarımı

## Adım 1 — dxfyaz.js (ortak DXF yazıcı)
- DXF R2013 (AC1027), UTF-8; kalın çizgi LWPOLYLINE; blok tanımı/yerleştirme (`blok`, `ekle`) hazır (AutoCAD blokları sonra eklenecek).
- Tüm çıktılar `TuelsanSema.dxf` üzerinden bu yazıcıyı kullanır; eski R12 yazıcı `dxfR12` olarak durur.
- Doğrulama: ezdxf `readfile` + `audit()` 0 hata. AutoCAD 2027'de açılış kullanıcı tarafından kontrol edilecek.

## Adım 2 — parsel.js
- TKGM Parsel Sorgu'dan indirilen GeoJSON / KML okunur (boylam-enlem, EPSG:3857 ya da zaten TM koordinatlar tanınır).
- ITRF96 3° TM (GRS80, k0=1, FE=500000, dilim 27–45 otomatik ya da seçilen); PROJ EPSG:5253–5259 ile fark < 0,1 mm.
- Vaziyet planına gerçek ölçüyle yerleşir (`Z.olcek`, `Z.tm = {dilim,E0,N0,olcek}`); "Parsel DXF" gerçek ITRF96 koordinatlı, metre.
- "TKGM'den getir": proje bilgilerindeki il/ilçe/mahalle/ada/parsel ile servisten tek parsel; liste önbellekli; günlük sorgu limiti (403) için net uyarı.
  Servis resmî/belgeli API değil; dış bağlantı artifact görünümünde engelli olabilir → dosya yükleme her zaman çalışır.

## Adım 3 — agbhat.js (hat tasarımı)
- Güzergâh önerisi: kofre, bağlantı noktasına en yakın parsel sınırında (0,5 m içeride), hat düz.
- Hat boyu çizimden parsel içi / dışı ayrı ölçülür; "Hat boyunu çizimden al" `agb.parselDisi/parselIci` alanlarını doldurur → ΔU, akım, kısa devre mevcut `agbHesapla` (Vatan Kablo tabloları) ile.
- Havai hatta ara direk yerleşimi (açıklık varsayılan 40 m, dönüşlerde direk).
- Malzeme listesi (kablo + %pay, boru, ikaz bandı / ara direk, kofre, kablo ucu, parsel dışı/içi uzunluk); Parsel DXF'e ve ekrana yazılır.
- Varsayımlar (pay %5, açıklık 40 m, boru türü) şartnameye göre doğrulanmalı.

Testler: test_agbhat, test_tkgm, tpparsel (hepsi.sh'ye eklendi).

## Ek (aynı gün)
- epys.js + "DXF katman adları" ayarı (docs/EPYS_KATMAN.md); `TuelsanSema.dxf(E, {katman:'epys'})`, dxfyaz `katmanAd`.
- Saha dosyaları: `TuelsanParsel.saha` → KML, GeoJSON, CSV (ITRF96 + enlem/boylam), zip.
- `TuelsanAgbHat.kontrol`: komşu parselden geçiş, kofre konumu, direk konumu uyarıları.
- Panodan/sürükle-bırak parsel yükleme; TKGM'den getir (ortam izin verirse).
- YKŞ (kompakt + kaçak akım, tek cihaz): Proje bilgileri > Ana sigorta tipi = "YKŞ"; kolon şemasında enerji girişinde tek sembol (4xA, mA, kA yazıları; toroid şalterin içinde), pano ön görünüşü ve hesap/rapor metinleri buna uyar. Sembol kullanıcının YKS_4x50A_Sembol.dxf çizimidir (düz çizim, blok değil).
- Ayar: Müellif ve firma > "DXF sürümü": varsayılan AutoCAD 2013+ (dxfyaz.js), "Eski uyumlu (R12)" (dxfR12). Pafta DXF'i açılmazsa R12 seçilir.
- EV şarj: yükleme tablosundaki "Şarj Ünitesi (EV)" hatları kolon şemasında panodan ayrı çıkış olarak çizilir (hidrofor çıkışı gibi): sigorta, kaçak akım, uçta ok, "ARAÇ ŞARJ", kW; kablo 3x/5x NYY.
