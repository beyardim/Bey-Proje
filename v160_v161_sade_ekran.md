# v160–v161 — Sade ekran (8 öneri)

## A. Yapılan geliştirmeler

### v160 — Tesisat planı ve Kontrol
1. **Araç grupları.** Araç çubuğundaki 70'i aşkın düğme gruplara ayrıldı (Priz, Aydınlatma, Anahtar, Cihaz, Zayıf akım, Yangın, Kutular). Pano, buat, seç, ölçü gibi temel araçlar ayrı düğme olarak kaldı.
   - Her grupta tek düğme var ve gruptan son kullandığınız aracı gösterir. Yanındaki "Ad ▾" ile grubun menüsü açılır.
   - Menü dışarı tıklayınca ya da Esc ile kapanır.
2. **Çizim önde.** Plan ayarları (dosya, kat, tavan yüksekliği, pay, profil…) kanvasın altına, katlanır **Plan ayarları** bölümüne taşındı.
   - Planda henüz sembol yoksa bölüm açık gelir. Açık / kapalı tercihiniz hatırlanır.
3. **Kanvas altında sekmeler.** Linyeler, Denetim ve Pafta artık alt alta değil; kanvasın altında üç sekme olarak duruyor.
4. **Kontrol sayfası.** UYGUN maddeler "N madde uygun ▸" satırına katlandı; ekranda yalnız eksik ve uyarılar kalır. Tesisat planı denetiminde de aynısı yapıldı.

### v161 — Basit / Uzman, modüller, Proje ve Çıktılar
5. **Basit / Uzman görünüm** (üst çubukta düğme, varsayılan **Basit**). Tercih tarayıcıda saklanır.
   - Basit görünümde şu alanlar gizlenir:
     - kural profili ve bedel paneli;
     - "Şebeke ve kısa devre";
     - tesisat planında ışık tavan payı, örtüşme, dönüş, yaslama, ofset;
     - çizim profili.
   - Gizlenen alanlardaki değerler hesapta kullanılmaya devam eder; yalnız ekrandan kalkar.
6. **Kullanılmayan modül sekmeleri gizli.** Zayıf akım, GES ve AG bağlantı sekmeleri, projede o modül kullanılmıyorsa görünmez.
   - Proje sayfasındaki **"Bu projede ayrıca"** düğmeleriyle açılır.
   - Modülde veri varsa sekme her zaman görünür.
   - Örnek projede görünen sekme sayısı 14'ten 11'e indi.
7. **Proje sayfası.**
   - Üstte bölüm gezinmesi var; tıklayınca ilgili bölüme kayar.
   - Eksik bilgisi olan bölümün yanında nokta çıkar (hazırlık adımlarıyla aynı kaynak).
   - Uzun açıklamalar iki satıra kısaltıldı; tıklayınca açılır.
8. **Çıktılar sayfası.**
   - Kartlar "Başvuru için" ve "Diğer çıktılar" olarak ikiye ayrıldı.
   - Her kartta tek ana (renkli) düğme kaldı; diğerleri sade düğme.

## B. Değişen dosyalar
| Dosya | Değişiklik |
|---|---|
| app/60_tesisat_plani.js | Araç grupları (`TP_GRUP`, `tpGrupHtml`), `tpAyarCekmece`, alt sekmeler (`TPV.altSekme`), uzman alanlar |
| app/00 (`alan`) | `uzman: true` seçeneği → `uzman` sınıfı |
| app/10 | `projeSade()`: bölüm gezinmesi, eksik noktaları, modül düğmeleri; uzman paneller |
| app/75 | `ciktiSade()`: iki grup, tek ana düğme |
| app/90_arayuz.js | `gorunum()`, `modulKullaniliyor()`, `sadeUygula()`; olaylar `gorunumDegis`, `modul`, `projeBolum`, `tpGrupAc`, `tpAltSekme`; açıklama açma |
| sablon.html | Görünüm düğmesi ve CSS (gruplar, menü, çekmece, basit görünüm, modül sekmesi gizleme) |
| sadeapp.js (yeni), test/calistir.js | Uçtan uca denetim |
| 20 kadar test dosyası | Gizli öğelere tıklama, `#tpAyar` açma, uzman alan kullanan testlerde uzman görünüm |

Veri: `P.moduller` (projede elle açılan modüller) eklendi. Bu alan yoksa modül, verisine bakılarak görünür. Eski projeler aynen açılır.

## C. Test
- **v160: tüm paket 55 geçti, 0 kaldı** (`v160_test_ciktisi.txt`).
- **v161:**
  - İlk tam koşu: 55 geçti, 1 kaldı. `foy.js` "Şebeke ve kısa devre"deki trafo gücü alanını dolduramadı; alan Basit görünümde gizli.
  - Sebep: test dosyasındaki uzman görünüm satırı çalışma klasörüne eklenmiş, test kopyasına aktarılmamıştı. Kopyalandı.
  - Tek başına `foy.js`: geçti (`[]`).
  - Tüm paket yeniden koşturuldu: **56 geçti, 0 kaldı, 0 atlandı** (`v161_test_ciktisi.txt`).
- **sadeapp.js (yeni), 17 denetim:**
  - varsayılan Basit; uzman alanlar gizli, Uzman'da görünüyor;
  - kullanılmayan modül sekmesi gizli, "Bu projede ayrıca" ile açılıyor;
  - araç grubu menüsü açılıyor, seçilen araç grubun düğmesine geçiyor, Esc ile kapanıyor;
  - plan ayarları çekmecesi; alt sekmeler;
  - Kontrol'de uygun maddeler katlı;
  - Çıktılar'da iki grup ve kart başına tek ana düğme;
  - konsol hatası yok.

## D. Ölçüm
Örnek proje, bir abone ve sembolsüz bir tesisat planı. 1440 px ekran; yalnız görünen öğeler sayıldı (`dev/olcum2.js`).

| Sayfa | v159 | v161 |
|---|---|---|
| Görünen sekme | 14 | 11 |
| Proje | 2521 px, 9 düğme, 44 alan | 2443 px, 21 düğme, 44 alan |
| Tesisat planı | 3817 px, 76 düğme, 29 alan | 3431 px, 52 düğme, 24 alan |
| Kontrol | 3445 px | 2635 px |
| Çıktılar | 1739 px, 19 düğme | 1843 px, 19 düğme |

Ölçümün sınırları:
- Tesisat planında plan sembolsüz olduğu için ayarlar çekmecesi açık ölçüldü. Sembol konulmuş planda çekmece kapalı açılır ve sayfa daha kısadır.
- Proje sayfasında düğme sayısı arttı: bölüm gezinmesi ve modül düğmeleri eklendi. Bu örnekte proje sayfasındaki alanlar uzman bölüme girmediği için alan sayısı değişmedi.
- Çıktılar sayfası, iki grup başlığı yüzünden biraz uzadı.

## E. Kalan eksikler
- Basit görünümde hangi alanların gizleneceği ilk seçim. Eksik ya da fazla bulduğunuz alan olursa söyleyin.
- Aynı tercih bütün projelerde geçerli; proje başına görünüm yok.
- Araç gruplarının sırası sabit; kişiselleştirilemiyor.

## F. Yeni sürüm
- `surumler/v160.html`, `surumler/v161.html`
- Yedekler: `yedek/v160_once`, `yedek/v161_once`, `yedek/v161`.
