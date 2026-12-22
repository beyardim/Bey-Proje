# v164 — Sadeleştirme 2: Aboneler, Tesisat planı, Kolon şeması, Proje, Çıktılar

## A. Yapılan geliştirmeler
1. **Aboneler**
   - Basit görünümde gizli: "Sayaç önü sigorta Ik / kesme kapasitesi", "Kolon kablosu", "Ana bara fazı". Üçü de boşken otomatik değerle hesaplanıyor; Uzman görünümde geri geliyor.
   - "Çoğalt [n] Kopyala" ve "Kalıp kaydet" tek **"Çoğalt / kalıp ▾"** menüsünde. "Sil" görünür kaldı.
   - Satırdaki ↑ ↓ ⧉ × düğmeleri: fare satıra gelince görünme özelliği uygulamada zaten vardı. Bu sürümde değişmedi; testle doğrulandı.
2. **Tesisat planı**
   - "Pano öner", "Buat ve anahtarları yerleştir", "Duvara hizala" tek **"Yerleştir ▾"** menüsünde.
   - "Planı sil" araç çubuğundan üstteki plan satırının sağına taşındı ("Seçili planı sil").
   - "Yeni sembolün linyesi" listesi proje stilinde Basit görünümde gizli ("Oto" seçiliyken). Serbest stilde ve bir linye seçiliyken görünür.
   - Yangın algılamadaki 4 öneri düğmesi tek **"Yangın cihazı öner ▾"** menüsünde.
   - Araç çubuğu 3 satırdan, son satırı kısa 3 satıra indi. Sayfadaki düğme sayısı 52 → 45.
3. **Kolon şeması** ekrana sığar açılıyor: tüm şema tek ekranda; yakınlaştırma, sürükleme ve "Sığdır" aynı.
   - Hesaplar sayfası (hesap föyü) bilerek değiştirilmedi. Föy çok uzun ve dar; tek ekrana sığdırılınca yazılar okunmuyor.
4. **Proje → Topraklama:** Basit görünümde şebeke tipi ve ana topraklama iletkeni görünür. Eşpotansiyel kesitleri, PDB bağlantıları, şerit, kazık ve topraklayıcı gizli.
   - Gizliyken varsayılanla çiziliyor. Bunu söyleyen tek satır not var.
5. **Çıktılar:** "Diğer çıktılar (5)" katlı geliyor. Açık bırakırsanız sekme değişince açık kalıyor.
6. **Ek düzeltme:** Başvuru adımlarındaki belge onay kutuları ve paketteki "Kütüphanedeki belgeleri ekle" kutusu 110 px genişlikteydi, etiketten uzak duruyordu. Artık etiketin yanında.

Açılır menüler dışarı tıklayınca, Esc ile ya da içindeki bir düğmeye basınca kapanıyor.

## B. Ölçüm (örnek proje, 1440 px, görünen öğeler; `dev/olcum2.js`)
| Sayfa | v163 | v164 |
|---|---|---|
| Proje | 2423 px, 44 alan | 2051 px, 35 alan |
| Aboneler | 1646 px, 69 alan | 1490 px, 65 alan |
| Tesisat planı | 3431 px, 52 düğme | 3403 px, 45 düğme |
| Kolon şeması | 3599 px | 3342 px (şema tek ekranda; altında pano çizimi) |
| Çıktılar | 1843 px, 19 düğme | 1359 px, 7 düğme |

Tesisat planında sayfa boyu az değişti; uzunluk kanvastan ve plan sembolsüzken açık gelen ayar bölümünden geliyor.

## C. Değişen dosyalar
| Dosya | Değişiklik |
|---|---|
| app/20_aboneler.js | Uzman alanlar; Çoğalt / kalıp menüsü |
| app/60_tesisat_plani.js | Yerleştir menüsü, yangın öneri menüsü, Planı sil yeri, linye listesi uzman |
| app/50_sema_zayif.js | Kolon şeması ekrana sığar |
| app/10_proje.js | Topraklama ayrıntıları uzman + not |
| app/75_agb.js | Diğer çıktılar katlı |
| app/90_arayuz.js | Açılır menülerin kapanması |
| sablon.html | `details.acilir`, `.yalniz-basit`, `details.cikti-diger`, onay kutusu genişliği |
| sade2app.js (yeni); yanapp.js, duzapp.js, sadeapp.js | Yeni denetimler; menüye giren düğmelere tıklama kuralı |

Hesap motoruna ve veri modeline dokunulmadı. Gizlenen alanların değerleri hesapta kullanılmaya devam ediyor.

## D. Test
- **sade2app.js (yeni): 16 denetim.**
  - **Aboneler:**
    - üç alan Basit görünümde gizli, Uzman görünümde görünür;
    - Çoğalt / kalıp menüsü kapalı; açılınca Kopyala görünüyor, menüden 2 kopya çoğaltılıyor, menü kapanıyor;
    - satır düğmeleri fare satırdayken görünür.
  - **Proje:** topraklama ayrıntıları gizli, not görünür.
  - **Kolon şeması:** yükseklik ekranın %80'inden az.
  - **Çıktılar:** diğerleri katlı, başvuru kartları açık; açık bırakılınca açık kalıyor; onay kutusu 16 px.
  - Konsol hatası yok.
- **Geliştirmede yakalananlar:**
  - satır düğmesi gizleme zaten varmış; eklediğim kopya kural kaldırıldı;
  - sadeapp.js'teki "Diğer çıktılar" başlık denetimi yeni sayı ekine göre güncellendi;
  - yanapp ve duzapp menüye giren düğmelere tıklama kuralına geçirildi. İkisi de tek başına geçiyor.
- **Tüm paket: 59 geçti, 0 kaldı, 0 atlandı** (`v164_test_ciktisi.txt`).
- Önce / sonra: `v164_once_sonra_{proje,aboneler,tplan,sema,cikti}.png`.

## E. Kalan eksikler
- Hesap föyü uzun kalıyor (yukarıda neden).
- Tesisat planında araç grupları hâlâ iki satır; tek satıra sığdırmak için grupları daha da birleştirmek gerekir, o zaman sık kullanılan araçlar bir tık uzaklaşır.

## F. Yeni sürüm
- `surumler/v164.html`
- Yedekler: `yedek/v164_once`, `yedek/v164`.
