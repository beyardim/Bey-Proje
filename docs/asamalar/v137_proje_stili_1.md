# v137 — Proje stili, aşama 1: kapı grafiği, hol, pano önerisi, buat ve anahtar

Kaynak talimat: "BEY PROJE — Tesisat Planı Çizim Mantığı" belgesi ve onaylanan prompt (6 aşama). Bu aşama 1.

## A. Yapılan geliştirmeler
1. **Yeni saf modül `tesisat_duzen.js`.** "Proje" çizim stilinin kurallarını tutar. Kendi duvar, oda ya da kapı tanıması yapmaz; kat.js'teki `analiz`, `odalar` ve `kapiKanatlari` sonuçlarını kullanır.
2. **Kapı grafiği.**
   - Her kapı ya da kapısız geçiş için şunlar çıkarılır: iki yanındaki oda, boşluğun iki ucu, menteşe ucu ve kilit ucu.
   - Menteşe ucu kanat yayından alınır. Yay yoksa tahmin edilir: köşeye yakın uç menteşe, uzak uç kilit tarafıdır.
   - Odalar düğüm, kapılar kenardır. Oda dışı (dış kapı, balkon) −1 düğümüdür.
3. **Hol tespiti (her kat için).** Hol puanla seçilir:
   - artı: Hol / antre / koridor / giriş adı, kapı sayısı, dışa açılan kapı;
   - eksi: ıslak hacim, salon, yatak odası, mutfak.
4. **Giriş kapısı.** Holün oda dışına ya da merdivene açılan kapısıdır.
5. **Pano önerisi.**
   - Pano holün duvar yüzüne, giriş kapısına (yoksa merdivene) en yakın uygun noktaya önerilir.
   - Kapı boşluğu, holün içine açılan kanadın alanı ve pencereler aday dışıdır. Buat ve anahtarlara 0,65 m'den yakın noktalar da (anahtar sapı odaya yaklaşık 37 cm uzanır) aday dışıdır.
   - Çok katlı çizimde öbür katlara kat geçişi önerilir; yer merdiven ya da hol yanıdır.
6. **Buat ve anahtar yerleşimi.**
   - Her oda için kapı grafiğinde holden odaya giden yolun son kapısı ana kapı sayılır. Buat bu kapının kilit tarafında, kasadan 12 cm ötede, odanın iç duvar yüzüne konur.
   - Islak hacimde buat ve anahtar kapının dış yüzüne (hol tarafına) konur.
   - Anahtar buatın önündedir. Elle çizimdeki gibi buattan odaya dik çıkan bir sap çizilir, ucunda daire ve kuyruk vardır. Sap ile daire birlikte 1/50'de yaklaşık 37 cm'dir.
   - Anahtar, odadaki lambanın linyesine bağlanır.
   - Holden kapıyla ulaşılamayan oda (kapı tanınmamışsa) holle ortak duvardan beslenir ve kullanıcıya uyarı verilir.
   - Kilit tarafında yer yoksa anahtar menteşe tarafına konur ve uyarı verilir.
7. **Elle düzeltme.**
   - Otomatik anahtar "Seç / taşı" ile taşınınca buatı da onunla gelir. İkisi elle konmuş sayılır ve yeniden yerleştirmede korunur.
   - Anahtar silinince buatı da silinir.
8. **Arayüz.**
   - Plan alanlarına "Çizim stili" eklendi: Serbest ya da Proje. Yeni planlar Proje stiliyle açılır, eski planlar kaydedildikleri stille.
   - Araç çubuğuna "Pano öner" ile "Buat ve anahtarları yerleştir" düğmeleri eklendi. İkisi de geri alınabilir.
   - İşlemden sonra tuvalin üstünde bir özet notu gösterilir.
9. **plan.js hata düzeltmesi (OCS).**
   - Sorun: AutoCAD'de aynalanmış kapı yayları, çoklu çizgiler ve bloklar (ekstrüzyonu −Z) yanlış yerde okunuyordu; x ekseni ters çıkıyordu.
   - Etkisi: referans projede 13 kapı yayından yalnız 2'si kapıya oturuyordu. Düzeltmeden sonra 7'si oturuyor. Kalan yaylar kapı boşluğu tanınamayan yerlerde.
   - LINE nesneleri her zaman dünya koordinatındadır; değişmedi.
10. **kat.js küçük değişiklik.** Temizlenmiş görünüm (`temizle`) kanat yaylarını da taşıyor. Önceden temizleme açıkken kapı yönü bilgisi kayboluyordu.

## B. Değişen / eklenen dosyalar
| Dosya | Değişiklik | Neden bu modül |
|---|---|---|
| tesisat_duzen.js (yeni) | Kapı grafiği, hol, giriş, pano önerisi, buat ve anahtar | Kurallar tek yerde |
| plan.js | Grup kodu 230 (ekstrüzyon) ve OCS dönüşümü | Kanat yayları yanlış okunuyordu; buat tarafı buna bağlı |
| kat.js | `temizle` yayları taşır; `sembolE` proje stilinde anahtar sapı; `planE` buatları çizer; `buatE` | Çizim kat.js'te |
| build.py | PLAN'a tesisat_duzen.js eklendi | Derleme |
| app/60_tesisat_plani.js | Stil alanı, iki düğme, özet notu, `tpBuatIzle`, `tpSembolSil`; yeni plan `stil: 'proje'` | Arayüz |
| app/90_arayuz.js | `tpPanoOner`, `tpBuat`; sil ve Delete buatı da siler | Olay yönetimi |
| altin/dxf_uret3.py (yeni) | Sentetik daire (v137_daire.dxf) ve OCS çizimi (v137_ayna.dxf), beklenen değerler | Bilinen cevaplı test |
| test_duzen.js, duzapp.js (yeni) | 40 denetim + arayüz testi | |
| test/calistir.js | İki test eklendi (grup güzergâh) | |
| paket/proje_kopyala.py | Yeni dosyalar pakete | |

## C. Yeni fonksiyonlar
`TuelsanDuzen`:
- `kapilar`, `kapiGrafi`
- `holBul`, `girisKapisi`, `panoOner`
- `anaKapilar`, `buatYerlestir`, `buatUygula`
- `profil`, `PROFIL`, `odaNo`, `islakMi`

kat.js: `buatE`.

## D. Veri modeli (geriye uyumlu)
- `pl.stil`: `'proje'` ya da boş. Boş = serbest; eski planların hepsi böyle açılır.
- `pl.buatlar[]`: `{ id, oda, odaAd, x, y, r, kapi, kaynak, disarida, elle? }`.
- Otomatik anahtar: `{ t: 'anahtar', oto: 'duzen', buat: id, oda, l, elle? }`.
- `pl.profil` (isteğe bağlı): ölçüleri plan başına değiştirir.
  - Varsayılanlar: kasa 0,12; anahtarBoy 0,37; demet 0,05; holBant 0,10; prizOfs 0,09; yayAci 30; kose 0,05.
  - Varsayılanlar kullanıcının elle çizdiği referans projeden ölçüldü. Yönetmelik değeri değildir; büro alışkanlığıdır.

## E. Test sonuçları
- **Tüm paket: 44 geçti, 0 kaldı, 0 atlandı.** 42 eski test ve 2 yeni test: test_duzen.js (40 denetim) ve duzapp.js (arayüz). Gerçek çıktı: v137_test_ciktisi.txt.

- **Sentetik daire.** Her şey beklenen konumda çıktı:
  - hol HOL, giriş kapısı, 6 kapı (5 kanatlı, 1 tahmin);
  - 5 odada buat (±15 cm) ve anahtar yönü;
  - banyonun anahtarı dışarıda;
  - pano holde, girişe 1,5 m'den yakın, buatlardan 0,65 m'den uzak;
  - profil ile kasa ölçüsü değişiyor;
  - elle taşınan buat korunuyor, tekrar uygulamak çoğaltmıyor;
  - serbest stilde çizim eskisi gibi.
- **OCS.** Aynalanmış yay ve çoklu çizgi doğru yerde okunuyor; LINE değişmedi.
- **Yerel karşılaştırma** (sizin çiziminiz, pakette yok): uygulama 12 odaya anahtar koydu. Bunların 7'si sizin anahtarınıza 15 cm'den yakın; ortanca fark 0,11 m.
  - Uzak kalan 5 oda: Salon, zemin Merdiven, Banyo 2, Giyinme odası, 1. kat hol.
  - Nedenler: kapının mimaride tanınmaması (Giyinme odasının hole kapısı yok; Banyo 2'ye giyinme odasından giriliyor), çok geniş açıklık (Salon–Antre 1,90 m) ve holde anahtar yeri tercihi.
  - Sizin çiziminizdeki 3 anahtar teras / balkon kapısında. Bunlar aşama 5'in konusu.
- **Altın test 39/39, hız testi 18/18, mimari 126/126.** OCS düzeltmesi mevcut sonuçları değiştirmedi.

## F. Performans
- Sentetik dairede `buatYerlestir` 10 ms'nin altında.
- Referans projede (2 kat, 15 oda) yaklaşık 120 ms; bunun çoğu oda ızgarası, ve o zaten önbellekte.
- Serbest stil (büyük plan ölçümü) etkilenmez: yeni kod yalnız düğmeye basılınca ve proje stilinde çalışır.

## G. Eksikler (sonraki aşamalar)
- Linye güzergâhı henüz serbest stildeki ızgara yolu. Hol demeti aşama 2'de, oda içi aşama 3'te, yay ve renkler aşama 4'te.
- Balkon ve teras aplikleri için buat ve anahtar yok; aşama 5'te.
- Hol anahtarının yeri girişe göre seçiliyor; sizin çiziminizde bazen başka kapının yanında. Elle taşınabilir.

## H. Riskler
- Kapı tanınmayan yerlerde (mimarideki eksik ya da hatalı çizim) ana kapı yanlış seçilebilir. Bu durumda uyarı veriliyor ve elle taşınabilir.
- Menteşe tahmini (yay olmayan kapı) her zaman doğru değil. Kaynağı her buatta `kaynak: 'tahmin'` olarak tutuluyor.

## I. Yeni sürüm
- `surumler/v137.html`
- Yedek: `yedek/v137_once` (değişiklik öncesi) ve `yedek/v137`.
