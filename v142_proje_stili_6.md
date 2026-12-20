# v142 — Proje stili, aşama 6: zayıf akım demeti

## A. Yapılan geliştirmeler
1. **Zayıf akım hatları da hol demetiyle.**
   - Proje stilinde aynı kutudan (zayıf akım panosu, KTK, BTK, TV kutusu…) çıkan tüm sistemler tek bir sözde planda toplanır. Her sistem ve grup orada bir "linye" sayılır.
   - Bu sözde plan aynı topoloji motorundan geçer: hol omurgası, 0,05 m aralıklı demet, kapı yanından odaya giriş, oda içinde duvar boyunca 0,09 m.
   - Sistemler üst üste binmez, elle çizimdeki gibi yan yana gider.
2. **Çizim.**
   - Zayıf akım hatları sürekli çizgi, sistem rengiyle (data camgöbeği, TV mor, fiber turuncu…).
   - DXF katmanı `TELEFON`. Bu ad, referans çiziminizdeki zayıf akım hatlarının katmanından alındı; profilden değiştirilebilir.
3. **Kablo boyları.** Yıldız sistemlerde her cihazın kendi kablosu, hatta sistemlerde hat boyu yine eski kurallarla hesaplanır. Yalnız yatay güzergâh topolojiden okunur.
4. **Serbest stil** değişmedi; zayıf akım hatları eski kesikli görünümüyle çizilir.

## B. Değişen dosyalar
- **kat.js:** `zayifHatlar` proje stilinde kutu başına ortak sözde plan; `planE` zayıf hat çizimi.
  - Neden kat.js: zayıf akım hesabı orada; kendi hesap motoru yazılmadı.
- **tesisat_duzen.js:** `pl.zayif` sözde planında zayıf cihazlar sorti sayılır; zayıf katman adı profilde.
- **test_duzen.js:** A6 denetimleri.

## C. Yeni fonksiyon
Yok. Mevcut `topoloji` ve `linyeRotasi` yeniden kullanıldı.

## D. Entegrasyon
Zayıf akım tablosu (Tesisat planı → Zayıf akım hatları) ve zayıf akım kolon şeması karşılaştırması aynı `zayifHatlar` sonucunu kullanır.

## E. Test sonuçları (gerçek çıktı: v142_test_ciktisi.txt)
- **Tüm paket: 44 geçti, 0 kaldı, 0 atlandı.**
- **Arayüz denetimi.** Uygulama içinde sentetik daireye armatür ve priz kondu; Pano öner, Buat ve anahtarları yerleştir, Otomatik linye kullanıldı. Tuvalde yaylar, tür renkleri, X sembolü, tip yazısı ve pano numaraları görünüyor: `docs/asamalar/v142_arayuz.png`. Konsol hatası yok.
- **test_duzen.js: 79 denetim.** Yeni denetimler:
  - zayıf akım sistemleri proje demetinde;
  - kablo boyları pozitif;
  - hatlar sürekli çizgi, TELEFON katmanında;
  - iki sistem üst üste binmiyor (0,3 m'den uzun ortak demet parçası yok);
  - Serbest stilde eski kesikli görünüm.
- Geliştirme sırasında ilk denemede (her sisteme ayrı duvar bandı) iki sistem 2 yerde üst üste biniyordu ve test kaldı. Izgara 10 cm olduğu için 5 cm'lik bant farkı aynı hücreye düşüyordu. Kutu başına ortak sözde plana geçince test geçti.
- Referans çiziminizde zayıf akım cihazı sembolü çıkarılmadığı için yerel karşılaştırma yok. Sentetik dairede tüm proje stili (kuvvetli + zayıf) görseli: `docs/asamalar/v142_sentetik.png`.

## F. Performans (büyük plan, 5,3 MB, 64 daire; aynı oturumda v136 ve v142 arka arkaya, ms)
| Adım | v136 | v142 | Fark |
|---|---|---|---|
| DXF oku + çözümle | 1078 | 1237 | +159 |
| planı ekle | 1434 | 1484 | +50 |
| armatürleri yerleştir | 1773 | 2505 (aynı derlemede başka koşuda 1947 ve 2214) | +170 … +730 |
| otomatik linye | 732 | 1191 (başka koşularda 1257 ve 852) | +120 … +520 |
| tplan sekmesi | 622 | 682 | +60 |
| yeniden açılış | 1303 | 1302 | 0 |

- "Planı ekle" için konan +300 ms sınırı karşılandı (+50 ms).
- Yeni planlar proje stilinde açıldığı için yerleştirme ve otomatik linye adımları her değişiklikte topolojiyi yeniden kuruyor. Bu adımlar büyük planda 0,1–0,7 s yavaşladı. Profilde `topoloji` öz süresi ~130–170 ms; geri kalanı yol bulucu (`yolBul`, `Yigin.al`).
- Ölçümler gürültülü: aynı derleme üç koşuda 1947–2505 ms arası verdi. Hızlanma iddiası yok; bu iki adım sonraki iyileştirme adayı.

## G. Eksikler
- Zayıf akım kolonundan (merdivendeki düşey hat) daireye giriş için ayrı bir "kolon" sembolü yok. Kök, plandaki kutu sembolüdür.
- Zayıf akım için profil katman adı tek: bütün sistemler `TELEFON` katmanında.

## H. Riskler
Kutu holde değilse (örneğin merdiven boşluğunda), omurga holün dışından başlar; hol bulunamazsa serbest güzergâha düşülür ve uyarı verilir.

## I. Yeni sürüm
- `surumler/v142.html`
- Yedekler: `yedek/v142_once`, `yedek/v142`.
