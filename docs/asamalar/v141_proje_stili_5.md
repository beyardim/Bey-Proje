# v141 — Proje stili, aşama 5: numara yelpazesi, balkon apliği, özel yük, sırt sırta priz

## A. Yapılan geliştirmeler
1. **Linye numaraları pano çıkışında.**
   - Her linyenin panoya en yakın hat noktasından kısa bir kılavuz çizgi çıkar. Ucunda numaralı bir daire vardır.
   - Daireler pano önünde yelpaze gibi dizilir; sıra, hatların pano yüzü boyunca sırasıdır.
   - Katman `elk`, renk kırmızı. Hat üstüne "L1" yazılmaz.
2. **Balkon ve teras aplikleri.**
   - Odaların dışında kalan her armatür için, ona en yakın odanın duvarının iç yüzüne ayrı bir buat ve anahtar konur. Balkon kapısı ya da pencere önünde duvar olmadığından yanındaki duvar seçilir.
   - Hat önce odanın buatından bu buata duvar boyunca gelir; armatür yayla, açıklığın üstünden bağlanır.
   - Anahtar armatürün linyesine bağlanır. Elle taşınan balkon buatı korunur ve odanın ana buatını etkilemez.
3. **Özel yük.** Çamaşır makinesi, bulaşık makinesi, fırın, kombi ve klima zaten ayrı linye alıyordu. Proje stilinde bu linyeler mavi çizilir; renk aşama 4'te eklendi, burada test edildi.
4. **Sırt sırta priz.**
   - Aynı duvarın iki yüzündeki, aynı linyedeki iki priz (duvar boyunca ≤ 0,30 m kayık, karşılıklı) duvarın içinden kısa bir çizgiyle bağlanır.
   - İkincisi ayrı yoldan dolaşmaz. ΔU boyu birincisinin boyuna bu kısa parça eklenerek hesaplanır.

## B. Değişen dosyalar
- **tesisat_duzen.js:** balkon buatı (`buatYerlestir`), balkon armatürünün topolojide odaya bağlanması, sırt sırta eşleştirme.
- **kat.js:** `planE` numara yelpazesi.
- **test_duzen.js:** A5 denetimleri ve yerel balkon denetimi.

## C. Yeni veri
- `pl.buatlar[]` içinde `{ balkon: true, lamba: [x, y] }`.
- Topolojide `parca.tur === 'sirt'` ve `linye.sirt` (sayısı).

## D. Entegrasyon
Balkon buatı ve anahtarı "Buat ve anahtarları yerleştir" düğmesiyle gelir. Geri alma ve elle taşıma, öbür buatlarla aynı biçimde çalışır.

## E. Test sonuçları (gerçek çıktı: v141_test_ciktisi.txt)
- **Tüm paket: 44 geçti, 0 kaldı, 0 atlandı.**
- **test_duzen.js: 74 denetim.** Yeni denetimler:
  - her linyenin numarası pano çıkışında (numaralı daire);
  - numaralar panoya ≤ 0,6 m;
  - hat üstünde L etiketi yok;
  - çamaşır makinesi linyesi mavi;
  - sırt sırta iki priz duvarın içinden bağlı;
  - yerel: oda dışındaki her aplik için balkon buatı var, buat armatüre ≤ 1,5 m.
- Referans projede 4 balkon / teras buatı kondu. Anahtar karşılaştırması balkon buatları dışında değişmedi (12 odanın 7'si ≤ 15 cm).
- Karşılaştırma resmi (yerel): `altin/yerel_mg/v141_karsilastirma.png`. 1. kattaki iki balkon apliği, sizin çiziminizdeki gibi pencere yanındaki buattan yayla bağlı.

## F. Performans
Referans projede topoloji yaklaşık 200 ms.

## G. Eksikler
- Referans projede sırt sırta priz çifti otomatik linye ataması (`otoLinye`) sonrası aynı linyeye düşmedi; özellik sentetik çizimde doğrulandı.
- Balkon buatı ile kapı arasındaki ilişki (anahtarın balkon kapısının kilit tarafında olması) henüz yok. Buat armatüre en yakın duvara konuyor.

## H. Riskler
Referans projede demetteki kesişme sayısı 8'den 14'e çıktı (kaçınılmaz sayılan: 10). Nedeni balkon hatlarının da demete katılması.

## I. Yeni sürüm
- `surumler/v141.html`
- Yedekler: `yedek/v141_once`, `yedek/v141`.
