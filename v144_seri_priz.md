# v144 — Seri priz hattı ve oda oda linye

Kaynak: kullanıcının v143 çıktısı üzerine elle çizdiği istenen güzergâh. Kırmızı hat salona holden girip duvarları sırayla dolaşıyor; sarı hat mutfağa tek parça gidiyor.

## A. Yapılan geliştirmeler
1. **Seri priz hattı.**
   - Oda içinde prizler, girişten başlayan tek parça bir hatla sırayla bağlanır. Önceden girişten her prize ayrı kol çıkan bir ağaçtı.
   - Sıra, noktalar arası ızgara yol maliyetlerinden en kısa açık yol olarak bulunur (duvar bandı ucuz, başka oda pahalı). 11 prize kadar tam çözüm (bit maskeli dinamik programlama); fazlasında en yakın komşu.
   - Hat aynı yoldan geri dönmez.
   - En çok iki kol olabilir: girişten iki ayrı yöne çıkıyorlarsa ve toplamları tek hattan en az 0,5 m kısaysa. Aynı yöne çıkan iki kol reddedilir.
   - Hat her prizin uzantı ucundan kesintisiz geçer. Izgara hücresinden prize gidip geri dönen kısa çıkıntılar kaldırıldı (`uclariBagla`).
   - Eski ağaç düzeni profilde duruyor: `prizDuzen: 'agac'`.
2. **Oda oda linye ataması.**
   - Proje stilinde "Otomatik linye" artık prizleri oda oda doldurur: bir odanın prizleri aynı linyede kalır. Odalar panoya uzaklık sırasıyla eklenir; önce panonun bulunduğu kat. Sınırlar değişmedi: priz linyesi en çok 7 priz, aydınlatma en çok 9 armatür.
   - Önceden prizler panoya uzaklığa göre dağıtılıyordu. Mutfağın 5 prizi iki linyeye bölünüyor, iki hat aynı odada üst üste dolaşıyordu.
   - Serbest stilde eski atama aynen duruyor.
3. **Duvarın içine ya da ters konmuş priz.** Prizin önü odanın içi değilse arkasına, sonra odaya girilen ilk noktaya bakılır. Hat odanın içinden geçer; uzantı prize uzanır.

## B. Değişen dosyalar
| Dosya | Değişiklik | Neden bu modül |
|---|---|---|
| tesisat_duzen.js | `seriSira`, `uclariBagla`, `yolBoy`, `odaLinye`; priz uzantı ucu; profil `prizDuzen` | Kurallar |
| kat.js | `otoLinye(pl, Mi)` proje stilinde `odaLinye`'ye yönlendirir | Mevcut düğmenin işlevi |
| app/90_arayuz.js | "Otomatik linye" düğmesi mimariyi de gönderir | Oda bilgisi için gerekli |
| test_duzen.js | Yeni denetimler | |

## C. Test
- **Tüm paket: 44 geçti, 0 kaldı, 0 atlandı.**
- **test_duzen.js: 93 denetim.** Yeni denetimler:
  - sentetik daire: her odanın prizleri tek linyede; seri hatta dal yok; geri dönüş yok; `prizDuzen: 'agac'` eski düzene döndürüyor;
  - sizin planınız (yerel): her odanın prizleri tek linyede; dal yok (girişte en çok iki kol); geri dönüş yok; bina dışında hat ve serbest güzergâh uyarısı yok.
- Geliştirme sırasında yakalanıp düzeltilen kusurlar:
  - iki kolun aynı yöne çıkıp aynı yoldan iki kez geçmesi;
  - prizde ızgara hücresinden kaynaklanan çıkıntılar;
  - duvarın içine konmuş prizde hattın duvara girip geri dönmesi;
  - `odaLinye`'nin oda ızgarası kurulmadan çağrılınca bütün prizleri "odasız" sayması.
- **Referans elle çizimde ölçüm:**
  - priz + özel yük hattı toplamı 90,1 m; elle çizimde 103,6 m;
  - aydınlatma 74,0 m; elle çizimde 75,4 m;
  - duvardan 0,30 m'den uzak pay %19,3 (elle çizim %20,5);
  - serbest uyarı 0.
- Yan yana resim (yerel): `altin/yerel_mg2/v144_istenen_ve_sonuc.png`.

## D. Sizin çiziminizle fark
- **Salon:** Kırmızı hattınızla aynı. Holden açıklıktan giriyor; alt duvar, sol duvar, üst duvar sırayla; sağ duvardaki prizle bitiyor.
- **Mutfak:** Tek parça, ama ters yönde dolaşıyor. Sizin sarı hattınız üst duvardaki prize kısa bir kol atıyor, alt duvara sağ duvardan iniyor. Uygulama üst duvardan sola, sol duvardan aşağı inip alt duvarı soldan sağa alıyor. İki yolun uzunluğu yakın; uygulama tek hattı iki kola tercih ediyor (kol bedeli 0,5 m).
  - "Kapıya yakın duvardan in" gibi bir kural isterseniz eklenebilir.

## E. Performans
Referans projede topoloji 155–175 ms (v143: ~200 ms). Seri sıralama küçük odalarda birkaç ms.

## F. Yeni sürüm
- `surumler/v144.html`
- Yedekler: `yedek/v144_once`, `yedek/v144`.
