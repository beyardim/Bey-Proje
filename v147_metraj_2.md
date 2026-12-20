# v147 — Metraj tamamlama: ortak fiyat listesi, boru çapı, zayıf akım borusu, PDF ve paket

## A. Yapılan geliştirmeler
1. **Ortak fiyat listesi.**
   - Girdiğiniz birim fiyat artık projeye değil size ait listeye yazılıyor. Müellif bilgilerinizle aynı kayıtta tutuluyor ve bütün projelerinizde aynı malzemeye uygulanıyor.
   - v146'da projeye yazılmış fiyatlar okunmaya devam ediyor. Aynı kalem ortak listede varsa ortak liste geçerli. Projedeki fiyatı değiştirdiğinizde ortak listeye taşınıyor.
   - Malzeme listesinin altında **Ortak fiyat listesi** bölümü var:
     - tüm fiyatlar, giriş tarihleri, satır satır silme;
     - **Excel'den yapıştır**. "Kopyala" ile aldığınız listeyi Excel'de fiyatlayıp aynen geri yapıştırabilirsiniz; sütunlar başlıktan bulunur. Başlık yoksa Malzeme | Birim | Fiyat sırası kabul edilir.
     - Malzeme adı, birimi (m / adet) ya da fiyatı eksik satırlar atlanır ve sayısı bildirilir.
2. **Boru çapı.**
   - Linye boruları çapa göre toplanıyor. Çap, şema paftasındaki "NV iletkenleri için gerekli en küçük boru iç çapları" tablosundan alınıyor: sıva altı, borudaki 3 iletken.
   - Sonuç: 1,5 ve 2,5 mm² → Ø13,5; 4 mm² → Ø16; 6 mm² → Ø21. Tablo uygulamada zaten vardı; ikinci bir tablo yazılmadı.
   - Trifaze linye (5 iletken) tabloda yok. Bu satır "çapı seçin" notuyla kesite göre kalıyor.
3. **Zayıf akım borusu.** Her sistem için kablo boyu kadar boru. Yıldız sistemlerde her kabloya ayrı boru sayılıyor. Çap projeye göre.
4. **PDF.**
   - Malzeme listesinde iki düğme:
     - **PDF:** fiyatsız. Proje bilgisi, bölüm bölüm kalemler, açıklama ve hazırlayan.
     - **PDF (fiyatlı):** birim fiyat, fiyat tarihi, tutar ve toplam. Size özel maliyet listesi.
   - **Teslim dosyası:** fiyatsız malzeme listesi eklendi.
   - **Proje paketi:** `5_Tablolar/` klasörüne fiyatsız PDF ve fiyatlı CSV eklendi.

## B. Değişen dosyalar
| Dosya | Değişiklik | Neden bu modül |
|---|---|---|
| sema.js | `boruCap(kesit, iletken, sivaAlti)`: mevcut boru çapı tablosundan okur | Tablo burada |
| kat.js | `metraj`: boru çapı, zayıf akım borusu | Metraj burada |
| app/40_hesaplar.js | Ortak fiyat (`S.M.fiyat`), fiyat listesi bölümü, yapıştırma, `malzemePdf` | Malzeme listesi burada |
| app/80_ciktilar.js | Teslim dosyası ve paket | Çıktılar burada |
| app/90_arayuz.js | Düğmeler; bölümler açık kalır | Olaylar |
| test_duzen.js, mtapp.js | Yeni denetimler | |

Kayıt biçimi: `S.M.fiyat` müellif kaydına eklendi (`_muellif` belgesi). Proje verisi değişmedi; eski projeler aynen açılır.

## C. Test (gerçek çıktı: v147_test_ciktisi.txt)
- **Tüm paket: 45 geçti, 0 kaldı, 0 atlandı.**
- **test_duzen.js: 112 denetim (+4):**
  - boru çapı tablodan (Ø13,5 aydınlatma, Ø16 4 mm²);
  - linye borusu toplamı = linye kablosu toplamı (satır yuvarlaması kadar fark);
  - zayıf akım borusu = zayıf akım kablosu;
  - trifaze linyede "çapı seçin".
- **mtapp.js: 22 denetim (+9):**
  - Ø13,5 ve zayıf akım borusu panelde;
  - girilen fiyat ortak listede;
  - Excel başlıklı yapıştırma: fiyat uygulandı, tutar doğru; eksik ve geçersiz satırlar atlandı;
  - bölümler açık kalıyor; silme çalışıyor;
  - fiyatsız ve fiyatlı PDF üretildi;
  - proje paketinde PDF ve CSV var.
- Geliştirme sırasında yakalanan kusur: fiyat silinince "n kalem" sayısı güncellenmiyordu. Düzeltildi.
- Örnek çıktı: `docs/asamalar/v147_malzeme_maliyet.pdf` (test dairesi).

## D. Performans
Teslim dosyası ve paket, malzeme listesini bir kez daha hesaplıyor. Ölçümler için v146 raporuna bakın: aşırı büyük planda 0,7 s, normal dairede milisaniyeler.

## E. Kalan eksikler
- Zayıf akım borusunun çapı yok. Tabloda zayıf akım kabloları yok; uydurulmadı.
- Fiyat listesinde ad eşleşmesi birebir. Ad farklı yazılırsa (ör. "Topraklı Priz") eşleşmez; atlanan satır sayısı bildiriliyor.
- Fiyatlı CSV pakete giriyor. Paketi müşteriye verecekseniz bu dosyayı çıkarın ya da söyleyin, kaldırayım.

## F. Yeni sürüm
- `surumler/v147.html`
- Yedekler: `yedek/v147_once`, `yedek/v147`.
