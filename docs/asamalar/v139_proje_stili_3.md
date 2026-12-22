# v139 — Proje stili, aşama 3: odaya giriş ve priz zinciri

## A. Yapılan geliştirmeler
1. **Odaya giriş.** Linye demetten kapı kasası hizasında dik ayrılır. Duvarı buatın olduğu yerden (kapı kasasının yanından) dik geçer. Aydınlatma linyesi buata, priz linyesi aynı noktadan demet aralığı kadar kaydırılmış olarak girer.
2. **Priz zinciri.**
   - Oda içinde hat duvar boyunca gider. Izgara yolu, en yakın duvar yüzüne 0,09 m (profil) mesafede oturtulur (`duvaraOtur`).
   - Her prize duvardan kısa, dik bir uzantı verilir.
   - Hat yalnız o linyenin oda zincirinde dolaşır. Başka odanın içi 8 kat pahalıdır (`odaMaliyet`).
3. **Oda içi serbest duvar parçası.** Kiriş, kemer ya da yarım duvar gibi, iki yanı aynı oda olan çizgiler artık engel değil (`icDuvarAc`). Referans projenin antresinde böyle bir çizgi vardı; hatlar çevresinden dolaşıp holde dikdörtgenler çiziyordu.
4. **Buat yerinde "arka" denetimi.**
   - Buatın konduğu duvarın arkası kapının öbür odası olmalı. Olmazsa hat başka bir odanın içinden dolaşıyordu: referans projede Salon'un hattı yatak odasının içinden geçiyordu.
   - Kilit tarafı uygun değilse menteşe tarafı denenir. İkisi de değilse açıklık doğrultusunda (±0,5 m) uygun duvar aranır. Her seçim uyarıyla bildirilir.
5. **Pano önerisi.** İki yanı da hol olan serbest duvar parçası (kiriş vb.) artık aday değil.

## B. Değişen dosyalar
- **tesisat_duzen.js:** `odaMaliyet`, `duvaraOtur`, `icDuvarAc`; buat aday puanlaması; pano adayı süzgeci; topolojide giriş ve priz zinciri.
- **test_duzen.js:** A3 denetimleri.

Başka modüle dokunulmadı.

## C. Yeni fonksiyonlar
`duvaraOtur` (dışa açık), `odaMaliyet`, `icDuvarAc`.

## D. Entegrasyon
Priz linyelerinin boyu ve ΔU boyu bu güzergâhtan okunur; yükleme tablosuna aktarım aynı yoldan yapılır.

## E. Test sonuçları (gerçek çıktı: v139_test_ciktisi.txt)
- **Tüm paket: 44 geçti, 0 kaldı, 0 atlandı.**
- **test_duzen.js: 55 denetim.** Yeni denetimler:
  - priz hattı noktalarının ≥ %80'i duvar yüzüne 0,075–0,105 m (sentetik dairede sağlandı);
  - prize uzantı ≤ 0,09 m;
  - her giriş parçası bir kapıya w/2 + 0,6 m içinde;
  - priz hattı başka odanın içinden geçmiyor;
  - sentetik dairede buat uyarısı yok.
- Referans proje (yerel) anahtar karşılaştırması değişmedi: 12 odanın 7'sinde sizin anahtarınıza ≤ 15 cm, ortanca 0,11 m.
- **Referans projede ölçüm (v138 → v139):**

| Ölçü | v138 | v139 | Elle çizim |
|---|---|---|---|
| Duvardan 0,30 m'den uzak hat payı | %23 | %19 | %20,5 |
| Priz + özel yük hattı toplamı | 100,7 m | 95,3 m | 103,6 m |
| Aydınlatma hattı toplamı | 78,1 m | 73,9 m | 75,4 m |

- Karşılaştırma resmi (yerel): `altin/yerel_mg/v139_karsilastirma.png`.

## F. Performans
Referans projede topoloji yaklaşık 185 ms. Büyük plan ölçümü son aşamada.

## G. Eksikler
- Referans projenin mimarisinde bazı açıklıklar olduğundan geniş tanınıyor (Salon–Antre 1,90 m, Banyo 2 2,30 m). Bu odalarda buat "açıklık doğrultusundaki en yakın uygun duvara" konuyor ve uyarı veriliyor.
- Priz zinciri, prizler arasında ızgara yolunu izliyor. Bazı nişlerin (dolap, kolon girintisi) çevresinden dolaşabiliyor.

## H. Riskler
Uyarılar elle düzeltme gerektiren yerleri gösteriyor. Buat "Seç / taşı" ile taşınınca güzergâh yeniden kurulur.

## I. Yeni sürüm
- `surumler/v139.html`
- Yedekler: `yedek/v139_once`, `yedek/v139_once2`, `yedek/v139`.
