# e-PYS katman adları (taslak esaslı) — Bey Proje

Müellif ve firma > "DXF katman adları" = e-PYS seçilince tüm DXF çıktıları `epys.js` tablosuyla yeniden adlandırılır (varsayılan: Bey Proje adları).

## Dayanak
- 5 Ağustos 2026 tarihli, 33331 sayılı Resmî Gazete: Mimarlık ve Mühendislik Projelerinin Dijital Olarak Hazırlanması Hakkında Yönetmelik (yürürlük 1 Eylül 2027). Madde 7: CAD katman ve sembol adları EK-4'e göre.
- EK-4'ün **nihai metni doğrulanamadı** (Resmî Gazete ek PDF'ine erişilemedi). Kullanılan kural, Bakanlığın Kasım 2025 taslak belgesindendir:
  - Şablon `EE-XXXX-KELİME`; disiplin zorunlu; alanlar tire ile; büyük harf; Ç Ğ İ Ö Ş Ü kullanılmaz; malzeme/tip en çok 15 karakter; "0" katmanına çizim yapılmaz.
  - Alt disiplin kodları (EK-2 Tablo 2.6): KUVA, ZAYA, AYDT, GUDT, DJGT, ÇAYT, TOST, OGET, TBIA, MYAS, YAVA, CTVS, GENL, DIGR.
- Taslak ile nihai metin arasında fark olabilir (örnek: dosya türü kodları; taslakta "ELP", bir özet kaynakta "ELC"; ayraç tire ya da alt çizgi). Dosya adlandırması (EK-1/EK-2) bu yüzden uygulanmadı.

## Yapılacak
Nihai EK-4 PDF'i alınınca `epys.js` içindeki `TABLO` doğrulanıp güncellenir; renk, çizgi tipi ve yazı tipi kuralları o zaman eklenir.
