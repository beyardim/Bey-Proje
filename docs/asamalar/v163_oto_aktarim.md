# v163 — Plan değişince yükleme tablosuna otomatik aktarım

## A. Yapılan geliştirmeler
1. **"Plan değişince otomatik aktar" seçeneği.** Tesisat planında "Yükleme tablosuna aktar" düğmesinin yanında.
   - Plan bir kez elle aktarılana kadar pasif. Hangi satırın hangi linye olduğu ilk aktarımda kuruluyor.
   - Açıkken plana sembol eklediğinizde, sildiğinizde ya da taşıdığınızda değişiklik yükleme tablosuna kendiliğinden yazılıyor. Plan alanı değişince de (tavan yüksekliği, pay…) aynısı oluyor.
   - Değişiklikler: sorti, mesafe (ΔU boyu), güç, linye sayısı. Ardından hesap yenileniyor; icmal ve gerilim düşümü güncel.
   - Aktarım olunca kısa bir bildirim çıkıyor: "D-3: yükleme tablosu plana göre güncellendi (n linye)".
   - Seçenek plan başına saklanıyor; varsayılan kapalı. Kapalıyken eski davranış geçerli: sarı uyarı ve Kontrol'de UYARI.
2. **Yeniden aktarımda elle girdikleriniz korunuyor** (elle ve otomatik aktarımda).
   - **Sigorta:** tabloda yazdıysanız korunur (plan sigorta vermez).
   - **Açıklama, güç, eğri, faz:** son aktarımdan sonra tabloda değiştirdiyseniz korunur; değiştirmediyseniz plandaki yeni değer gelir.
   - **Elle eklediğiniz satırlar** (plana bağlı olmayan) silinmez, plan linyelerinin altında kalır.
   - **Önceki davranış:** yeniden aktarım satırları tamamen yeniliyordu; tabloda elle yazılan sigorta, açıklama ve sonradan eklenen satırlar gidiyordu.
   - **İlk aktarım değişmedi:** abonenin şablon satırları (Fırın, Bulaşık makinesi…) plandakilerle değiştirilir.
3. **Geri alma.** Otomatik aktarım ayrı bir geri alma adımı oluşturmaz. Bir sembol eklemeyi geri aldığınızda plan ve tablo birlikte eski haline döner.

## B. Değişen dosyalar
| Dosya | Değişiklik |
|---|---|
| app/60_tesisat_plani.js | `tpAktarUygula` (ortak aktarım, elle değerleri koruma); `tpOtoGerek`, `tpOtoAktar`; seçenek ve açıklama; test kancası `__tpHedefHat` |
| app/90_arayuz.js | `tpOtoAktar` olayı |
| sablon.html | `label.chk` stili |
| otoapp.js (yeni), test/calistir.js | Denetimler |
| docs/VERI_MODELI.md, docs/TESTLER.md | `pl.otoAktar`, `pl.aktarIz`; yeni test |

Veri: `pl.otoAktar` ve `pl.aktarIz` (son aktarımda plandan gelen açıklama / güç / eğri / faz). Eski projelerde bu alanlar yok:
- seçenek kapalı açılır;
- `aktarIz` olmayan satırlarda açıklama / güç / eğri / faz eskisi gibi plandan gelir, sigorta korunur.

Hesap motoruna (kat.js `hatlar`) dokunulmadı.

## C. Test
- **otoapp.js (yeni): 19 denetim.** Uygulamada abone, plan, pano ve 8 priz; gerçek tıklama ve klavye ile.
  - İlk aktarımdan önce seçenek pasif; elle aktarım yapıldı.
  - Kapalıyken priz eklenince tablo değişmiyor, "yükleme tablosundan farklı" uyarısı çıkıyor.
  - Açınca hemen aktarılıyor (sorti +1), uyarı kalkıyor.
  - Tabloya sigorta 20 ve açıklama "Salon prizleri" yazılıp elle bir satır eklendi. Ardından plana priz eklenince:
    - otomatik aktarıldı (sorti +2);
    - sigorta ve açıklama korundu;
    - elle eklenen satır duruyor;
    - satır kimliği aynı.
  - Kontrol'de "aktarımdan sonra değişti" uyarısı yok.
  - Sembol silinince sorti azalıyor. Seçenek kapatılınca aktarım duruyor.
  - Açıkken priz ekleyip geri alınca plan ve tablo birlikte dönüyor.
  - Konsol hatası yok.
- Test yazılırken bulunanlar uygulama kusuru değildi, testin kurgusuydu:
  - tablo düzenlemesi yanlış aboneye gidiyordu;
  - sembol duvara yapıştığı için tıklama ıskalıyordu;
  - geri alma son adımı (seçeneği açmayı) geri alıyordu, bu doğru davranış.
- **Tüm paket: 58 geçti, 0 kaldı, 0 atlandı** (`v163_test_ciktisi.txt`).
- Ekran: `shots/oto1.png`.

## D. Performans
Her plan değişikliğinde bir kez daha `hatlar()` çalışıyor (önbellekteki topolojiyle). Yalnız seçenek açıkken ve plan aktarılmışken. Fark yoksa tablo yazılmıyor.

## E. Kalan eksikler
- Otomatik aktarım Tesisat planı ekranında yapılan değişikliklerde çalışıyor. Plan başka yoldan değişirse (ör. mimari dosyası yenilenirse) aktarım, Tesisat planı sekmesi açıldığında yapılır.
- Elle değiştirdiğiniz güç korunur. Plandaki armatür gücünü sonradan değiştirirseniz tabloya gelmez; tablodaki değeri plandakiyle aynı yazarsanız bağ yeniden kurulur.

## F. Yeni sürüm
- `surumler/v163.html`
- Yedekler: `yedek/v163_once`, `yedek/v163`.
