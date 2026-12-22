# v145 — Proje stili ek işleri: mutfak iki kol, balkon anahtarı, avize adedi, hızlandırma

## A. Yapılan geliştirmeler
1. **Mutfak / oda girişinde iki kol.**
   - Seri priz hattı girişten iki ayrı yöne çıkabiliyor. Bunun için toplam boyun tek hattın en çok 1,3 katı olması yeterli (`kolOran: 1.3`, profilde).
   - Önceden iki kol yalnız tek hattan kısaysa seçiliyordu. Sizin mutfak çiziminizdeki gibi "üst duvara kısa kol, alt duvara kapı tarafından in" düzeni maliyette biraz uzun kaldığı için reddediliyordu.
   - Aynı yöne çıkan iki kol yine reddedilir.
2. **Balkon anahtarı balkon kapısında.**
   - Balkon / teras armatürünün buatı ve anahtarı, balkona açılan kapının kilit tarafına konur. Balkon kapısı, bir yanı bina dışında kalan ve armatüre 4 m içindeki kapıdır.
   - Kapı mimaride pencere olarak çizilmişse (pencere-kapı), 1,5 m içinde en az 0,6 m'lik açıklığın ucu kullanılır.
   - Bu buatların kaynağı `balkon-kapı` olarak işaretlenir.
3. **Avize adedi.**
   - Armatür seçiliyken panelde **Güç (W)** ve **Lamba adedi** alanları var.
   - Güç = adet × W. Örnek: 3 × 20 W avize, hesapta 60 W.
   - Plandaki tip yazısı `N3x20W`. Sembol, X'in çevresinde bir halka ile çizilir.
4. **Hızlandırma.**
   - Yol bulucu önce iki uç çevresinde 3 m pay bırakılmış bir kutuda arar; yol bulunamazsa tüm ızgaraya döner. Sonuç değişmez.
   - Oda maliyet ızgarasının taban kısmı önbellekte tutulur (en çok 24 oda).

## B. Değişen dosyalar
| Dosya | Değişiklik | Neden bu modül |
|---|---|---|
| tesisat_duzen.js | `kolOran`, balkon kapısı buatı, `kutuYap` / kutulu yol, oda maliyet önbelleği | Kurallar ve güzergâh |
| kat.js | `yolBul` kutu sınırı; armatür gücü × adet; `N{adet}x{W}W` tip yazısı; avize halkası | Hesap ve çizim burada |
| app/60_tesisat_plani.js | Seçim panelinde Güç ve Lamba adedi alanları | Arayüz |
| test_duzen.js | v145 ve yerel denetimler | |

## C. Test (gerçek çıktı: v145_test_ciktisi.txt)
- **Tüm paket: 44 geçti, 0 kaldı, 0 atlandı.**
- **test_duzen.js: 99 denetim.** Yeni denetimler:
  - avize: 3 × 20 W armatür linye gücünü 40 W artırıyor (1 × 20 W'a göre); tip yazısı `N3x20W`; X halka içinde; profilde `kolOran` 1,3;
  - sizin planınız (yerel): mutfakta üst duvardaki prize giden yol, alt duvar prizlerine gidenlerden kısa (çiziminizdeki kısa kol);
  - referans elle çizim (yerel): balkon buatlarından en az ikisi `balkon-kapı`; her balkon buatı armatüre en çok 2,5 m.
- **Referans elle çizimde ölçüm:**
  - demette kesişme 10 (kaçınılmaz 12);
  - duvardan 0,30 m'den uzak pay %18,9 (elle çizim %20,5);
  - serbest güzergâh uyarısı 0.
- **Sizin planınız:** uyarı yok, kesişme 0.

## D. Performans
Büyük plan (5,3 MB, 64 daire), uygulama içinde, v144 ve v145 aynı oturumda arka arkaya (ms):

| Adım | v144 | v145 |
|---|---|---|
| DXF oku + çözümle | 884 | 971 |
| planı ekle | 910 | 1174 |
| armatürleri yerleştir | 2250 | 2329 |
| otomatik linye | 994 | 915 |
| tplan sekmesi | 1075 | 970 |
| yeniden açılış | 1313 | 1179 |

- Uygulama içi adımlarda belirgin fark yok; farklar ölçüm gürültüsü düzeyinde (önceki sürümlerde aynı derleme ±%25 oynadı). Hızlanma iddiası yok.
- Hızlandırmanın etkisi tek başına topoloji ölçümünde görülüyor: tek panoya 64 dairenin bağlandığı aşırı durumda (`dev/hiz145.js`) topoloji 14,6 s → 3,6 s. Bu durum gerçek kullanımda olmaz (her daire kendi panosuna bağlanır); en kötü durumdaki darboğazı ölçmek için kuruldu.

## E. Kalan eksikler
- Mutfakta iki kol seçimi uzunluğa bağlı. Oranı profilden değiştirebilirsiniz (1,0 = yalnız kısaysa).
- Balkon kapısı mimaride ne kapı ne açıklık olarak çiziliyse buat eski kurala döner (odanın kendi kapısı).

## F. Yeni sürüm
- `surumler/v145.html`
- Yedekler: `yedek/v145_once`, `yedek/v145`.
