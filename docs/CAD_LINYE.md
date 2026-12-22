# Tesisat planı — manuel linye çizimi ve CAD düzenleme (v176)

Kullanıcı güzergâhı kendisi çizer; yazılım çizilen güzergâhı **hiçbir zaman** kendiliğinden değiştirmez. Otomatik güzergâh algoritması (`kat.js` `linyeRota`, `tesisat_duzen.js`) silinmedi: elle çizilmiş hattı olmayan linyelerde yedek olarak çalışır. Kullanıcı arayüzündeki "Alternatif / Birincile dön / N noktayı sil / Güzergâh noktası" düğmeleri kaldırıldı.

## Dosyalar
| Dosya | Görev |
|---|---|
| `tesisat_cad.js` | Saf modül (`TuelsanCad`): veri modeli, OSNAP, ORTHO/POLAR, OFFSET, düzenleme komutları, graf ölçümü, bağlantı kontrolü, çizim elemanları. Tarayıcıya ve Node'a bağımsız; `test_cad.js` ile test edilir. |
| `app/61_tesisat_cad.js` | Arayüz: araçlar, ekran çizimi, durum çubuğu, özellik panelleri, klavye. |
| `kat.js` | `linyeler()` elle çizilmiş hat varsa uzunluğu ve cihaz uzaklığını `linyeOlcu`'dan alır; `planE()` ve `denetim()` CAD'i çağırır. Hesap formülü yok: gerilim düşümü ve kablo `calc.js`'ten. |
| `test_cad.js` / `tpcadapp.js` | Mantık testi (Node) / arayüz testi (tarayıcı). |

## Veri modeli (`plan.cad`)
Geometri ile elektrik ayrıdır.
- `hatlar[]`: `{id:'h1', pts:[[x,y]…] (metre), linye: null | {no, ad, tur, pano, faz, kablo, kesit, koruma, aciklama, renk, katGecisi, montaj, paralel}}`. `linye: null` = yalnız geometri.
- `dugumler[]`: T bağlantıları `{id, ana, x, y, dallar:[{hat,k}]}`.
- `baglar[]`: `{id, hat, k, hedef:{tip:'sembol'|'pano', id, bp}}` — hat köşesi ile cihaz / pano bağlantı noktası.
- `panolar[]`: ek panolar `{id, x, y, r, ad}`; ana pano `plan.pano` (`r` serbest açı).
- `ayar`: OSNAP türleri, ortho/polar, polar açıları, `ofsetMm` (varsayılan **50**), `panoYasla` ('Hayır' = serbest), `noYeniden`, `renkProfil`, `katmanKapali`.
- Kimlikler kalıcıdır (`h`, `d`, `b`, `pn` sayaçları); kayıt ve yeniden açmada korunur. `cad` alanı olmayan eski projeler aynen açılır.

## Araç çubuğu
Seç / taşı · Pano · Sembol grupları · Ölçü · Sembol sil · **Linye çiz · OFFSET · Bağlantı · T bağlantısı · MOVE · COPY · GRIP · JOIN · TRIM · EXTEND · DELETE · UNDO · REDO** · *Gelişmiş ▾*: BREAK, STRETCH, Bağlantı kontrolü, Katmanlar. Gerçekleşmeyen komut gösterilmez.

## Kullanım
- **Pano:** Pano aracıyla tıklayın; serbest yerleşir (duvara yaslama yalnız panelden "Duvara yasla" işaretliyse). Seç ile panoya tıklayınca panelde x, y, **açı (her değer)**, ad ve "Panoyu kopyala" çıkar. Bağlı hat uçları panoyla gider, güzergâh yeniden çizilmez. Bağlantı noktaları: ön, arka, sol, sağ, merkez (+ tanımlı özel noktalar).
- **Linye çiz (PLINE):** köşelere tıklayın; Enter / çift tık / sağ tık = bitir, Esc = iptal, Backspace = son noktayı geri al. Durum çubuğundaki **Giriş** kutusuna `2,5` (uzunluk), `2,5<45` (uzunluk<açı) ya da `@1,2` yazıp Enter. Polyline tek nesnedir. Yeni çizim elektriksel olarak tanımsızdır; sağ panelden "Linye ata" ile linyeye çevrilir.
- **OFFSET:** hat(lar)ı seçin (Shift: çoklu), mesafe (varsayılan 50 mm, merkezden merkeze, gerçek koordinat), taraf (sol / sağ / iki), kopya adedi; önizleme turuncu kesik çizgi; **Uygula**. Köşeler miter; kendi kendini kesen ya da mevcut hatla üst üste binen sonuç reddedilir ve nedeni yazılır. Kopyalar bağımsız geometridir, elektriksel kimlik taşımaz. Toplu işlem tek geri alma adımıdır.
- **Bağlantı:** hat köşesine (ya da hat üzerine; köşe eklenir) ve ardından priz / anahtar / armatür / pano bağlantı noktasına tıklayın (ters sıra da olur). Cihaz hattın linyesine alınır; başka linyedeyse bildirilir. Bir linyeye çok cihaz bağlanabilir.
- **T bağlantısı:** ana hatta dalın çıkacağı noktaya tıklayın, dal köşelerini tıklayın, Enter. Dal ana linyenin numarasını alır; dal boyu ayrı ölçülür; ana hattın kimliği değişmez.
- **GRIP:** hattı seçin; köşe kareleri sürüklenir (OSNAP açık), orta üçgen köşe ekler, Delete / sağ tık köşeyi siler. Bağlı köşe kendiliğinden koparılmaz (önce bağlantıyı kaldırın).
- **MOVE / COPY / JOIN / TRIM / EXTEND / DELETE / BREAK / STRETCH:** komut satırındaki ipucu her adımı söyler. DELETE, bağlantısı olan hatta ikinci tıklama ister. COPY geometriyi kopyalar; elektrik bilgisi isteğe bağlıdır (`ayar.kopyaElektrik`).
- **OSNAP:** uç, orta, kesişim, en yakın, dik, merkez, düğüm, sembol bağlantısı, pano bağlantısı, isteğe bağlı mimari uçlar; F3 aç/kapat, tür menüsünden çoklu seçim. OSNAP yalnız **konum** yakalar; elektriksel bağlantı kurmaz. **ORTHO** (F8) ve **POLAR** (F10; 0/45/90/135/180/225/270/315 + kullanıcı açıları) çakışmaz (ORTHO önceliklidir; OSNAP ikisinden de önce). Yakalanan açı ve uzunluk imleçte yazılır.
- **Özellik paneli:** no (çakışma engellenir), ad, tür, pano, faz, kablo, kesit, koruma, açıklama, kat geçişi, montaj payı, paralel kablo, renk (yalnız görsel). Altta geometrik uzunluk, malzeme uzunluğu, gerilim düşümü boyu, bağlı cihaz sayısı ve panoya bağlılık.
- **Numaralama:** otomatik (en büyük + 1; silinen numara yeniden kullanılmaz) ya da elle; "yeniden kullan" politikası `ayar.noYeniden='evet'`.

## Hesap entegrasyonu
- Yatay uzunluk = polyline + dalların gerçek toplamı (kuş uçuşu yok). Cihazın gerilim düşümü uzaklığı = panodan hat grafı üzerindeki yol.
- Kat geçişi, montaj payı ve paralel kablo yatay uzunluktan ayrı saklanır; **geometrik uzunluk** ile **malzeme (pay + düşey dahil)** ayrı gösterilir.
- Köşe, uç, dal ya da bağlantı değişince `linyeler()` yeniden çalışır: yükleme tablosu mesafesi (`ceil(Lu)`), metraj ve `calc.js` gerilim düşümü güncellenir.
- Hatta bağlanmamış cihaz için uyarı çıkar ve o cihazın boyu tahmini (dik açılı) hesaplanır.

## Bağlantı kontrolü (Denetim sekmesi, "ÇİZİM BAĞLANTISI")
Bağlanmamış priz / armatür / anahtar, panoya ulaşmayan linye (KRİTİK), kopuk linye parçası, aynı cihazın birden çok hatta bağlanması (KRİTİK), boşta düğüm, linyesiz çizim.

## Katmanlar (ekran, PDF, DXF)
`ELEKTRIK_PANO`, `ELEKTRIK_LINYE` (linye renkli), `ELEKTRIK_BAGLANTI`, `ELEKTRIK_PRIZ`, `ELEKTRIK_AYDINLATMA`, `ELEKTRIK_ANAHTAR`, `ELEKTRIK_KAT_GECISI`, `ZAYIF_AKIM`, `MIMARI`. `ayar.katmanKapali` ile kapatılan katman üç çıktıya da girmez.

## v182 eklemeleri (hepsi testli; ayrıntı: asamalar/v182_cad_ekler.md)
- **Yay** (3 nokta): doğru parçalı polyline olarak saklanır (7,5° adım), `hat.yay = true`; DXF / PDF / metraj normal hat gibi çalışır.
- **OFFSET**: "Yuvarlak köşe" (dış köşelerde yay) ve "Kesişmeyi engelle" onay kutuları.
- **Otomatik bağlantı / otomatik T**: Çizim araçları ▾ → Katmanlar / ayarlar ▾ içinde, varsayılan KAPALI. Açıksa yalnız yeni çizilen hat için, çizim bitince çalışır (uç cihaza / panoya değiyorsa bağ; ucu başka hattın gövdesine değiyorsa T).
- **Toplu bağlantı**: bir hat seç, mesafe ya da pencere ile bağlanmamış cihazları bağla (hat üzerindekiler köşeyle, uzaktakiler dik açılı dalla; ana güzergâh değişmez; zayıf akım cihazları atlanır).
- **Aralıklı yerleştirme**: hat boyunca her N m'de bir sembol; her biri köşe oluşturup otomatik bağlanır.
- **Duvar yönü (POLAR)**: imlecin yakınındaki duvarların doğrultusu POLAR'a eklenir (`ayar.duvarPolar`, varsayılan açık).
- **Duvardan offset**: duvara tıkla, mm gir; o duvarın doğrultusundaki bitişik parçalar boyunca, tıklanan tarafta hat çizilir.
- **Canlı uyarı** (panelde): panoya bağlı değil, kopuk uç, uzun hat (`ayar.uzunUyari`, varsayılan 30 m). **Kopuk uçlar** ekranda kırmızı halka (`ayar.kopukGoster`).
- **Sıçrama yayı**: sonra çizilen hat önceki hattı kesen yerde küçük yayla atlar; yalnız görünüm / çıktı, elektriksel bağlantı kurmaz (`ayar.sicrama`, varsayılan açık; düğüm noktalarında yok).
- **Stil kopyala** ve **çoklu seçimde toplu özellik** (tür, faz, kablo, kesit, koruma; numara ve ad hariç).
- **Katman paneli**: katman başına göster / kilitle / izole + "hepsini göster". Kilitli ya da kapalı katmandaki hatlar seçilemez ve düzenlenemez. **Renk profili** seçici (linye / faz / tür / pano).
- **Bağlantı noktası tanımla**: sembole ya da panoya tıkla, noktanın yerine tıkla; nokta nesnenin eksenlerinde saklanır (taşıma / döndürmeyle birlikte gider), bağlıyken silinemez.
- **STRETCH**: pencere içindeki semboller de gerilir, bağlı hat uçları onlarla gider.

## Hâlâ olmayanlar (dürüst liste)
- Yay gerçek DXF ARC değil, doğru parçalı hattır (gerçek ARC / spline üretilmez).
- Sıçrama yayı kesişen hatların *çizim sırasına* göre belirlenir; elle sıra değiştirme yok.
- Duvardan offset yalnız doğrusal duvar parçalarında çalışır; eğri duvar ve kapı / pencere boşluklarını atlayan akıllı birleştirme yok (bitişik, eşdoğrultulu parçalar birleşir).
- Dokunmatik: işaretçi (pointer) olayları kullanılır, ancak gerçek dokunmatik cihazda **denenmedi**; çok parmaklı hareket (kıstırma / iki parmak kaydırma) CAD araçlarına özel tanımlı değil.
- Duvardan offset ve duvar yönü POLAR'ı tarayıcıda gerçek DXF ile uçtan uca denenmedi; saf modülde sahte duvar verisiyle test edildi.

## v184 — Serbest çizim
Tesisat planında hesaba girmeyen serbest çizim katmanı (`pl.cad.serbest`) ve DXF geri okuma. Ayrıntı: asamalar/v184_serbest_cizim.md
