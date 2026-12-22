# v140 — Proje stili, aşama 4: lamba yayları, tür renkleri, X sembolü, DXF'te ARC

## A. Yapılan geliştirmeler
1. **Buat → armatür yayı.**
   - Aydınlatma bağlantısı artık yay. Açı profilde, varsayılan 30°; bu da bulge ≈ 0,13 demek.
   - Yay, orta noktası duvardan daha uzak olan yana bükülür. Eşitlikte sıra ile dönüşümlü.
   - Uzunluk ve ΔU boyu yay boyuyla (r·θ) hesaplanır.
2. **Her oda kendi buatından.** Çıkış odasının ardındaki bir odanın (örneğin giyinme odasından girilen banyo) kendi buatı varsa, hat önce o buata duvar boyunca gider; armatür oradan yayla bağlanır. Önceden banyo armatürü giyinme odasının lambasından uzun bir yayla bağlanıyordu.
3. **Renkler türe göre.** Önceden renk linye numarasına göre veriliyordu.

   | Tür | Ekran rengi | DXF rengi (ACI) |
   |---|---|---|
   | Aydınlatma | macenta | 6 |
   | Priz | koyu sarı (beyaz zeminde okunsun diye) | 2 |
   | Özel yük | mavi | 5 |
   | Semboller | kırmızı | 1 |
   | Tip yazısı | camgöbeği | 4 |

   Proje stilinde hiçbir hat kesikli değil.
4. **Semboller.**
   - Tavan armatürü dairesiz X ile çizilir. Aplik yarısı dolu dairedir (karşılıklı iki çeyrek dolu). Etanj armatür X ve daire ile çizilir.
   - Altına tip yazısı gelir: tip kodu ve güç, örneğin J20W. Kodlar profilde: J tavan, C aplik. Bunlar sizin çiziminizdeki kodlar; yönetmelik değeri değil.
5. **Lejant ve linye tablosu** proje stilinde aynı renk ve sembollerle.
6. **DXF.**
   - Yaylar `ARC` olarak yazılır. Dosya R12 olduğu için LWPOLYLINE yerine ARC kullanıldı; AutoCAD'de aynı yay olarak açılır.
   - Katmanlar profilden gelir: 1-Lamba, 2-Priz, 5-zil, 3-Tek.Yazı, elk.
   - Yay, ekranda ve PDF'te kısa doğru parçalarıyla çizilir. DXF'te ilk ve son parçanın uçlarından tek bir ARC kurulur. Bu nedenle pafta ölçekleme ve kaydırma dönüşümleri yayı bozmaz.

## B. Değişen dosyalar
| Dosya | Değişiklik | Neden bu modül |
|---|---|---|
| tesisat_duzen.js | `yayParca`, `CIZIM` / `cizimProfil` (renk, katman, tip kodu); topolojide yay ve oda başına buat | Kurallar |
| kat.js | `planE`: tür rengi, yay parçaları, katman (`dk`); `sembolE`: X, aplik, tip yazısı; lejant | Çizim burada |
| sema.js | `dxf()`: elemanın kendi katmanı ve ARC | DXF yazıcısı tek yerde; başka çizimler etkilenmez (dk yoksa eskisi gibi) |
| test_duzen.js | A4 denetimleri | |

## C. Yeni fonksiyonlar
`TuelsanDuzen.yayParca`, `cizimProfil`, `CIZIM`.

## D. Entegrasyon
- Ekran, PDF ve DXF aynı çizim elemanlarından çıkar.
- Serbest stil değişmedi; altın test, hız testi ve DXF testleri bunu doğruluyor.

## E. Test sonuçları (gerçek çıktı: v140_test_ciktisi.txt)
- **Tüm paket: 44 geçti, 0 kaldı, 0 atlandı.**
- **test_duzen.js: 67 denetim.** Yeni denetimler:
  - her armatür bir yayla bağlı;
  - yay açısı 15–45°;
  - yay geometrisi tutarlı: uçlar merkezden r uzakta, boy = r·θ;
  - ilk yay buattan başlıyor;
  - proje stilinde kesikli hat yok;
  - renkler türe göre; katmanlar 1-Lamba / 2-Priz;
  - tip yazısı J20W;
  - tavan armatüründe daire yok;
  - DXF'te her yay bir ARC (1-Lamba);
  - katman tablosunda 1-Lamba, 2-Priz, 5-zil, 3-Tek.Yazı;
  - Serbest stilde eski görünüm.
- **Bağımsız kontrol (ezdxf).** Üretilen DXF'teki 4 ARC'ın uçları, buat ve armatür noktalarına 0,013 mm'den yakın; yay açıları 30,0°.
- **Referans proje ölçümü:**
  - aydınlatma hattı 80,1 m; elle çizimde 75,4 m (%6 fark);
  - priz + özel yük hattı 95,3 m; elle çizimde 103,6 m.
- Karşılaştırma resmi (yerel): `altin/yerel_mg/v140_karsilastirma.png`.

## F. Performans
Referans projede topoloji yaklaşık 190 ms. Yay hesabı armatür başına sabit sürede. Büyük plan ölçümü son aşamada.

## G. Eksikler
- Avize kodu (N3x20W gibi) için armatür adedi alanı yok; çok lambalı avize şimdilik tek armatür.
- Ekran sarısı DXF sarısından koyu; bu bilinçli.

## H. Riskler
Yayların bükülme yanı duvar uzaklığına göre seçiliyor. Çok sık armatürde yaylar birbirine yaklaşabilir.

## I. Yeni sürüm
- `surumler/v140.html`
- Yedekler: `yedek/v140_once`, `yedek/v140`.
