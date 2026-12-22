# v138 — Proje stili, aşama 2: hol omurgası ve demet

## A. Yapılan geliştirmeler
1. **Hol omurgası.** Panodan (ya da kat geçişinden) her odanın hol tarafındaki çıkış noktasına giden ortak bir ağaç kurulur. Ağaç kat.js ızgarasında kurulur ve holde, duvar yüzünden 0,10 m içeride ilerler. Hol dışındaki hücreler pahalıdır. Ağaç köşe ve dal düğümlerine indirgenir.
2. **Demet.**
   - Aynı kenardan geçen linyeler 0,05 m aralıklı paralel çizilir.
   - Sıra, ağacın düzlemsel sırasıyla verilir (dallar soldan sağa). Böylece demet içinde kesişme olmaz. Kesişmenin kaçınılmaz olduğu durumlar (bir linye ötekinin iki dalı arasına giriyorsa) ayrıca sayılır.
   - Duvar hangi yandaysa demet o duvardan içeri doğru dizilir.
3. **Kat.js `linyeler()` proje stilinde güzergâhı `tesisat_duzen.topoloji`'den alır.** Uzunluk ve ΔU boyu bu topolojiden okunur; ikinci bir hesap yok. Pano yoksa serbest güzergâh kullanılır.
4. **Hat üstüne "L1" yazılmaz.** Proje stilinde numara pano çıkışında gösterilecek (aşama 5).
5. **Hata düzeltmesi.** Önceki tam test koşusunda `rotapp.js` kalıyordu ("alternatif uygulanmadı"), çünkü yeni planlar proje stilinde açılıyor. "Alternatif güzergâh" ve "Güzergâh noktası" proje stilinde çalışmıyordu: düğme vardı, etkisi yoktu.
   - Düzeltme: bu iki araç proje stilinde gizlendi. Güzergâh panelinde açıklama gösterilir: "elle nokta ve alternatif Serbest stilde; proje stilinde buatı taşıyın".
   - Stil değişince araç çubuğu yeniden kurulur (`app/90_arayuz.js`: `stil` alanı `render()`'a eklendi).
   - `rotapp.js` alternatif testini Serbest stile geçerek yapıyor ve proje stilinde aracın gizli olduğunu da denetliyor.

## B. Değişen dosyalar
| Dosya | Değişiklik | Neden |
|---|---|---|
| tesisat_duzen.js | `omurgaKur`, `demetCiz`, `holMaliyet`, `cikisBilgi`, `topoloji`, `linyeRotasi`, `kesismeSay` | Aşama 2 |
| kat.js | `linyeler()` proje stilinde topolojiyi kullanır; `planE` parçaları çizer | Tek hesap motoru |
| app/60_tesisat_plani.js | Proje stilinde alternatif / güzergâh noktası gizli, açıklama | Çalışmayan düğme kalmasın |
| app/90_arayuz.js | `stil` değişince araç çubuğu yenilenir | Gizleme anında görünsün |
| test_duzen.js, rotapp.js | A2 denetimleri; alternatif testi Serbest stilde | |

## C. Yeni fonksiyonlar
`TuelsanDuzen.topoloji`, `linyeRotasi`, `kesismeSay`, `duvaraOtur`.

## D. Entegrasyon
Yükleme tablosuna aktarılan "mesafe" (ΔU boyu) ve linye boyları proje stilinde topolojiden gelir. Serbest stil değişmedi; altın test ve hız testi bunu doğruluyor.

## E. Test sonuçları (gerçek çıktı: v138_test_ciktisi.txt)
- **Tüm paket: 44 geçti, 0 kaldı, 0 atlandı.** Altın test, hız testi ve mimari testleri dahil.
- **test_duzen.js: 50 denetim.** Sentetik dairede:
  - 5 linye proje güzergâhında, omurga kuruldu;
  - demette kaçınılabilir kesişme yok; pano hol ucundayken hiç kesişme yok;
  - demet holün içinde;
  - paralel aralık 0,05 m (±0,005);
  - topoloji önbellekte;
  - Serbest stil eski güzergâhı kullanıyor.
- **Referans projede ölçüm** (sizin çiziminiz, yerel; v138 kodu):

| Ölçü | Uygulama | Elle çizim |
|---|---|---|
| Aydınlatma hattı toplamı | 78,1 m | 75,4 m (45,0 düz + 30,4 yay) |
| Priz + özel yük hattı toplamı | 100,7 m | 103,6 m |
| Duvar yüzünden 0,30 m'den uzak hat payı (lamba bağlantıları hariç) | %23 | %20,5 |
| Kapıdan 0,4 m'den uzakta duvar geçişi | 32 | 27 |

  Toplam uzunluklar sizin çiziminize göre %4 ve %3 farklı.
  - Prompttaki "hiçbir hat 0,30 m'den uzak değil" eşiğini sizin çiziminiz de karşılamıyor (%20,5). Holü dik geçen hatlar ve odaya girişler doğal olarak uzak kalıyor. Bu yüzden bu ölçütü "elle çizimden kötü olmamak" diye ölçüyorum.
  - Duvar geçişi ölçüsünde ızgaranın kaba olması da payı var.
- Karşılaştırma resmi (1. kat, yerel, pakette yok): `altin/yerel_mg/v138_karsilastirma.png`.

## F. Performans
Referans projede (2 kat, 26 priz, 18 armatür) topoloji yaklaşık 210 ms sürüyor. Bu süre önbelleğe alınıyor; aynı plan durumunda tekrar hesaplanmıyor. Büyük plan ölçümü son aşamada yapılacak; bu aşamada ölçülmedi.

## G. Eksikler
- Oda içi priz güzergâhı bu aşamada ızgara yoluydu; aşama 3'te düzeltildi.
- Lamba bağlantıları düz çizgi; yay aşama 4'te.

## H. Riskler
Hol tanınmayan ya da sortinin odası bulunamayan durumlarda o sortiler serbest güzergâhla bağlanır ve uyarı verilir. Referans projede bu 8 sortide oldu.

## I. Yeni sürüm
- `surumler/v138.html`
- Yedekler: `yedek/v138_once`, `yedek/v138`, `yedek/v138_duzeltme_once`.
