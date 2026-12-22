# v148 — Gizli yazı katmanından oda adları, duvar içinden yürüyen hat

## A. Yapılan geliştirmeler
1. **Oda adları gizli katmandan da okunuyor.**
   - Temizlemede YAZI katmanını gizlediğinizde odalar "Mahal 1…21" adını alıyordu. Sonuçları:
     - adına bağlı kurallar çalışmıyordu (ıslak hacim, salon, mutfak, banyo anahtarı dışarıda);
     - hol, ad yerine yalnız kapı sayısından bulunuyordu.
   - Temizleme yalnız görünümdür. Oda adı artık gizlenen katmanlardaki yazılardan da okunuyor; planda yazılar yine görünmez.
   - Sizin planınızda 21 odanın 17'si adını aldı (Salon, Mutfak, Banyo 1–3, Yatak odası 1–4, Hol + gemici merdiveni…). Kalan 4'ünün içinde oda yazısı yok.
   - **Eski kayıtlar.** Aydınlatma hesabındaki satırlar odaya "Mahal n" adıyla bağlıydı. Açılışta aynı odaya, yeni adıyla bağlanıyor. Tablodaki mahal adı da "Mahal n" ise yeni adla değişiyor. Elle değiştirdiğiniz adlara dokunulmuyor.
2. **Hat duvarın iki çizgisi arasından yürümüyor.**
   - **Neden:** Güzergâh ızgarası 10 cm. 20 cm'lik bir duvarın iki çizgisi arasındaki hücre duvara bitişik olduğu için "duvar bandı" kadar ucuz sayılıyordu. Hat yer yer duvarın içinden gidiyordu.
   - **Düzeltme:** İki yanında 0,5 m içinde duvar çizgisi olan hücreler (x ya da y yönünde "sandviç") artık cezalı. Kapı ve geçiş açıklıkları ile bina dışı bu cezanın dışında. Hücreler geçilebilir; yalnız tercih edilmiyor.
   - **Kapsam:** Proje stilinde oda içi priz hattı ve hol demeti. Serbest stil değişmedi.

## B. Değişen dosyalar
| Dosya | Değişiklik | Neden bu modül |
|---|---|---|
| kat.js | Temizlenmiş mimaride `_odaYazi` (gizli katmanlar dahil oda yazıları); odalar adını bundan alır; `anahtarYazisiz` | Oda tanıma burada |
| tesisat_duzen.js | `duvIcCeza` (oda ve hol maliyetine) | Proje stili güzergâhı burada |
| app/60_tesisat_plani.js | Aydınlatma satırını eski "Mahal n" anahtarından yeni odaya taşıma | Bağlantı burada tutuluyor |
| test_duzen.js | Yeni denetimler | |

## C. Test (gerçek çıktı: v148_test_ciktisi.txt)
- **Tüm paket: 45 geçti, 0 kaldı, 0 atlandı.**
- **test_duzen.js: 115 denetim (+3)**, sizin planınızda (yerel, pakette yok):
  - gizli YAZI katmanından oda adları (Salon, Mutfak, Banyo 1);
  - eski "Mahal n" anahtarlarının hepsi aynı konumdaki odaya eşleniyor;
  - duvar içinden yürüyen hat ≤ 0,8 m. Ölçüm: v147'de 1,32 m, v148'de 0,70 m (sorti uzantıları hariç). Otomatik linyeden sonra 1,02 → 0,40 m. Kalan parçalar duvar çıkıntısı / pilastr yanında 0,3 m'lik geçişler.
- **Değişmeyenler:**
  - planınızda linye ataması aynı; uyarı 0, kesişme 0;
  - referans elle çizim ölçümleri aynı: kesişme 10 (kaçınılmaz 12), duvardan 0,30 m'den uzak pay %18,9, priz hattı 90,1 m, aydınlatma 75,5 m.
- **Görsel (yerel):** `altin/yerel_mg2/v148_duvar_ici_once_sonra.png`. Alt bölümde duvar bandı boyunca giden ve duvarın içinden aşağı inen hat kalktı.

## D. Performans
Büyük plan, topoloji (`dev/hiz145.js`): v147 4,2 s / 3,7 s, v148 4,7 s / 3,5 s (ilk / bir sembol oynadıktan sonra). Aynı anda test paketi çalışıyordu; fark gürültü düzeyinde. Duvar içi hücre listesi plan başına bir kez kurulup önbellekte tutuluyor.

## E. Kalan eksikler
- Hat kapı kasasının hemen yanından duvarı keserek odaya giriyor ("kapı yanından giriş" kuralı). Elle çizimde de böyle; değiştirmedim.
- İçinde oda yazısı olmayan odalar yine "Mahal n".
- Zayıf akım sistemlerine ayrı DXF katmanı ve kolon sembolü bir sonraki adımda, profil ekranıyla birlikte: katman adları oradan seçilecek.

## F. Yeni sürüm
- `surumler/v148.html`
- Yedekler: `yedek/v148_once`, `yedek/v148`.
