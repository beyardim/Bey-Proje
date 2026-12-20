# v149 — Çizim profili ekranı, zayıf akım katmanları, iki eski hata

## A. Yapılan geliştirmeler
1. **Çizim profili ekranı** (Tesisat planı → plan ayarlarının altında, yalnız proje stilinde).
   - **Güzergâh:** priz hattı ve hol demetinin duvara uzaklığı, demette hat aralığı, buatın kapı kasasına uzaklığı, anahtar uzantısı, armatür yay açısı, iki kol oranı, priz hattı düzeni (seri / ağaç), ıslak hacim anahtarı (kapının dışında / içinde).
   - **DXF katmanları:** aydınlatma, priz ve cihaz linyesi, semboller, tip yazısı, linye numarası, pano, buat.
   - **Zayıf akım katmanları:** tümü için bir ad, ayrıca her sistem için ayrı ad (data, TV, fiber, diafon, zil, yangın, kamera). Boş bırakılan sistem "tümü" adını alır (varsayılan TELEFON).
   - **Armatür tip harfi:** tavan, aplik, etanj, spot, avize (J, C, E, S, N).
   - Boş alan varsayılanı kullanır; varsayılan değer alanda soluk yazıyla görünür. Değişiklik güzergâhı ve çizimi hemen yeniden kurar.
   - **Düğmeler:**
     - **Varsayılanım yap:** bu planın profili size ait varsayılan olur; müellif kaydınızla saklanır, tüm projelerde geçerlidir. Yeni eklenen planlar onunla açılır.
     - **Varsayılanımı bu plana uygula.**
     - **Uygulama varsayılanına dön.**
2. **Hata: virgüllü tavan yüksekliği okunmuyordu.**
   - "Tavan yüksekliği" alanına "3,2" yazınca sayı okunamıyor, 2,8 m kullanılıyordu. "Kablo payı" ve "Işık sortisi gücü" alanlarında da aynı sorun vardı. Alanın soluk örneği "2,8" olduğu için virgüllü yazmak doğaldı.
   - Artık virgül ve nokta ikisi de okunuyor.
   - Varsayılan dışında bir tavan yüksekliğini virgülle yazdıysanız eski linye boyları 2,8 m ile hesaplanmıştı. Plan yeniden açılınca doğru değerle hesaplanır. Yükleme tablosuna aktardıysanız yeniden aktarın; "aktarılandan farklı" uyarısı bunu gösterir.
3. **Hata: plan alanları değişince çizim yenilenmiyordu.**
   - v138'de bir satır, yorumun içinde kalmıştı. Tavan yüksekliği, pay, ışık gücü gibi alanlar değişince linye tablosu ve çizim ancak sekme değişince yenileniyordu.
   - Düzeltildi.

## B. Değişen dosyalar
| Dosya | Değişiklik | Neden bu modül |
|---|---|---|
| tesisat_duzen.js | `cizimProfil`: boş alan varsayılan; `profil`: evet / hayır seçimi | Profil burada |
| kat.js | Zayıf akım hattı sistem katmanı (`zayif_<sistem>`); virgüllü sayılar (`sy`) | Çizim ve linye hesabı burada |
| app/60_tesisat_plani.js | Profil ekranı; yeni plana varsayılan profil | Arayüz |
| app/90_arayuz.js | Profil düğmeleri; plan alanı değişince yenileme | Olaylar |
| test_duzen.js, prfapp.js (yeni) | Denetimler | |

Veri: `pl.profil` (plan) ve `S.M.cizimProfil` (müellif kaydı). Eski planlar profilsiz açılır ve varsayılanı kullanır.

## C. Test (gerçek çıktı: v149_test_ciktisi.txt)
- **Tüm paket: 46 geçti, 0 kaldı, 0 atlandı.**
- **test_duzen.js: 120 denetim (+5):**
  - data hattı DATA katmanında, TV hattı varsayılan TELEFON'da;
  - boş katman adı varsayılanı kullanıyor;
  - "Kapının içinde" seçimi okunuyor;
  - virgüllü profil sayıları okunuyor;
  - "3,2" ve "12,5" yazılınca linye boyları 3.2 / 12.5 ile aynı.
- **prfapp.js: 10 denetim (yeni):**
  - profil paneli var; yeni plan "varsayılan";
  - tavan yüksekliği 3,5 yazılınca linye tablosu hemen yenileniyor (eski kod bu denetimde kaldı);
  - profil değişince "bu planda değiştirilmiş" yazıyor;
  - DXF'te profildeki katman adı var;
  - "Varsayılanım yap" sonrası yeni plan aynı profille açılıyor; varsayılana dönüş ve varsayılanı uygulama çalışıyor;
  - panel açık kalıyor; konsol hatası yok.
- Ekran: `docs/asamalar/v149_profil.png`.

## D. Performans
Profil yalnız okunuyor; ek hesap yok.

## E. Kalan eksikler
- Renkler profil ekranında yok (kodda var). Gerekirse eklenir.
- Zayıf akım kolonu (merdivendeki düşey hat) için ayrı sembol yok. Kök, plandaki zayıf akım kutusu.
- Kural profilleri (dağıtım şirketine göre hesap kuralları) ayrı ekranda zaten var; bu ekran yalnız çizim düzeni.

## F. Yeni sürüm
- `surumler/v149.html`
- Yedekler: `yedek/v148`, `yedek/v149`.
