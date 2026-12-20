# BEY PROJE — İnceleme rehberi (başka bir yapay zekâ / geliştirici için)

## Ne bu?
Elektrik mühendisleri için tek dosyalık (tuelsan_proje.html) web uygulaması. Mesken/ticari elektrik projelerinde (SEDAŞ'a onaylatma) yükleme icmali, talep gücü, kolon şeması, pafta (PDF/DXF), hesap föyü, Word evrakları, başvuru takibi ve SEDAŞ portalı için bilgi aktarımı üretir. Dil: Türkçe. Tarayıcıda çalışır; sunucu yok (claude.ai Artifact veritabanı ya da localStorage).

## Derleme ve çalıştırma
- `python3 build.py` → `sablon.html` + modüller + yazı tipleri birleşip `tuelsan_proje.html` (tek dosya) olur.
- `npm install` + `npx playwright install chromium`; testler: `bash hepsi.sh` (tam), `bash hepsi.sh hizli`. Ayrıntı: docs/TESTLER.md.
- Gerçek proje verisi ve özel DXF'ler pakette YOKTUR; "altın karşılaştırma" testleri atlanır / kısmen çalışır. 

## Mimari (docs/VERI_MODELI.md, app/BENIOKU.md)
- Saf, DOM'suz katmanlar (Node'da test edilir): kurallar.js (katsayı/sınır tabloları + kaynak durumu), calc.js (hesap motoru), kayit.js (hesap kayıtları), veri.js (şema + göç), plan.js/kat.js (mimari DXF analizi), sema.js (çizim eleman modeli `{t:'L'|'R'|'C'|'F'|'T',k:katman}`, pafta/şema/tablo üretimi; PDF ve DXF aynı elemanlardan).
- app/*.js: arayüz; build.py dosya adı sırasıyla tek IIFE'ye ekler (ortak kapsam: S, H, esc, alan, toast).
  - 30_icmal_kontrol_takip.js: icmal, kontrol listesi, takip, teslim öncesi hazırlık (teslimMaddeleri)
  - 80_ciktilar.js: PDF/DXF/XLSX/Word çıktıları, proje paketi (paketKur), SEDAŞ portal verisi (portalVerisi)
  - 90_arayuz.js: render + tüm tıklama işleyicileri (`data-act` anahtarlı switch)
- portal/doldur.js (+ doldur.min.js): SEDAŞ portalındaki (Kendo UI) formları yer imi (bookmarklet) ile dolduran betik. Veri biçimi: `TUELSAN1§Alan=>değer§…§@abone=>…`.

## Mevzuat / kural varsayımları (docs/KURALLAR.md)
Her kural durum etiketi taşır: mevzuat · standart · katalog · şablon · varsayım. "Şablon" ve "varsayım" değerleri resmî metinle doğrulanmamıştır; en çok bunlar incelenmeli (sayaç/sigorta seçimi, talep katsayıları, gerilim düşümü sınırları, kısa devre, topraklama, GES tek faz sınırı).

## Özellikle bakılmasını istediğimiz noktalar
1. Hesap doğruluğu: talep gücü (konut 8000 W ilk kısım ×0.60 / kalan ×0.40, g katsayısı), kablo kesiti/gerilim düşümü, sigorta–şalter koordinasyonu, kısa devre.
2. Veri göçü ve geriye dönük uyumluluk (veri.js şema sürümü 2).
3. Güvenlik/sağlamlık: kullanıcı verisi HTML'e basılırken kaçışlama (`esc`), yer imi (portal) betiği, dosya içe aktarma (DXF/JSON/ZIP).
4. Başvuru öncesi kontrol (teslimMaddeleri) eksik/yanlış pozitif maddeleri.
5. Kod yapısı: 30 ve 90 numaralı dosyalar büyük; tek IIFE; test kapsamı boşlukları.

## v186 sonrası durum (yönetmelik metniyle doğrulanmış)
- ΔU bakır iletkenliği EİTY md. 57 a.3'e göre 50 (ayar `kDu`); kısa devre 56 ile. g(n), 60/40, 3 kW, ΔU sınırları, kesme kapasiteleri yönetmelik metniyle eşleşti. Ayrıntı: docs/asamalar/v185_periyodik_rapor.md son bölüm.
- Hâlâ doğrulanmamış: şablon/varsayım etiketli değerler (sayaç/sigorta seçimi, faz sınırı 9 kW, SEDAŞ sayaç amperleri), kablo akım tabloları.

## Bilinen sınırlar
- SEDAŞ portal doldurucu gerçek portalda son sürümüyle henüz doğrulanmadı (Kendo bileşenleri sahte portalda sınandı).
- Tam test takımında ~23 bilinen başarısız/atlanan test vardır (çoğu ortam/gizli veri kaynaklı).
- AutoCAD linye→yükleme tablosu içe aktarma yapılmadı.

## Son sürüm değişiklikleri
docs/asamalar/v185_periyodik_rapor.md (sondaki bölümler: icmal, portal doldurucu, evrak/hatırlatma/paket).
