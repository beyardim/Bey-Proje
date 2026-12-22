# v162 — Yeni görünüm: göstergeler, grafik, puan halkası, sade üst çubuk

## A. Yapılan geliştirmeler
1. **Proje sayfasının üstü.**
   - **Bilgi notları:** iki not alt alta değil, yan yana tek satırda.
   - **Bölüm gezinmesi:**
     - Çerçeveli düğmeler yerine ince sekme satırı. Örnek projede iki kısa satır.
     - Parantezli adlar kısaltıldı; tam ad fareyle üzerine gelince görünüyor. Örnek: "Ek yükler (icmalde satırı olmayan)" → "Ek yükler".
   - **"Bu projede ayrıca"** modül düğmeleri sayfa başlığının sağına taşındı.
   - Özet kartları önceki sürümde 390 px'te başlıyordu, şimdi 297 px'te.
2. **Özet kartlarında gösterge çubuğu.**
   - **Kurulu / talep gücü:** talep / kurulu oranı.
   - **Ana sigorta ve besleme:** I akımı. Dikey çizgi Iz değeri; yeşil ya da kırmızı.
   - **Gerilim düşümü:** en kötü abonenin değeri. Dikey çizgi sınır; aşınca uyarı rengi.
   - **Proje kontrolü:** kritik / uyarı / uygun madde oranı, parçalı çubuk.
   - Kartlar düz beyaz. Durum sol kenardaki renkli çizgi ve renkli değerle gösteriliyor; sarı ya da kırmızı dolu zemin kaldırıldı.
3. **İcmal: abone bazında gerilim düşümü grafiği.**
   - Her abone bir yatay çubuk; dikey çizgi abonenin sınırı.
   - Sınırı aşan abone uyarı renginde. Başlıkta "N abone sınırı aşıyor" ya da "hepsi sınır içinde" yazıyor.
   - Değerler tablodaki "Toplam ΔU" sütunuyla aynı.
4. **Kontrol sayfası.**
   - En üstte puan halkası: sorunsuz madde (uygun + bilgi) / toplam. Rengi en kötü seviyeye göre değişiyor.
   - Yanında Kritik / Uyarı / Bilgi / Uygun sayıları küçük etiketlerle.
   - Teslim öncesi hazırlık listesi halkanın altında. Eksik madde varken "Önerilen bilgiler (N)" katlı geliyor; ekranda önce eksikler görünüyor.
5. **Basit görünümde üst çubuk ve İndir.**
   - "+ Yeni" ve "Çoğalt" ⋯ menüsüne alındı. Telefonda zaten orada duruyorlardı; Uzman görünümde eskisi gibi üst çubukta.
   - Sağ alttaki İndir çubuğu tek düğme. Tıklayınca PDF / DXF / Excel / Paket açılıyor; formun üstünü kapatmıyor.

Koyu temada da aynı düzen geçerli (`shots/gor_koyu.png`).

## B. Değişen dosyalar
| Dosya | Değişiklik |
|---|---|
| app/10_proje.js | Not grubu; kart göstergeleri (`cubuk`, `olcek`); sekme satırı ve başlık yanında modüller |
| app/30_icmal_kontrol_takip.js | `duGrafik(R)`; kontrol puan halkası; öneriler katlı; halka hazırlık listesinin üstünde |
| app/90_arayuz.js | Açıklama kısaltma seçicisi `h2:first-of-type` (başlık önüne modül düğmeleri geldiği için) |
| sablon.html | v162 CSS bloğu |
| gorapp.js (yeni), test/calistir.js | Denetimler |

Hesap motoruna ve veri modeline dokunulmadı. Grafikler mevcut sonuçlardan (`S.R`) okunuyor.

## C. Test
- **gorapp.js (yeni): 15 denetim.**
  - 4 kartta gösterge var; ΔU göstergesi sınırı aşınca sınır çizgisini geçiyor ve uyarı renginde.
  - Gezinme sekme satırı; kısa ad ve tam ad doğru; modüller başlığın yanında; açıklama kısaltması çalışıyor.
  - Basit görünümde Yeni ⋯ menüsünde; İndir kapalı, tıklayınca açılıyor.
  - ΔU grafiğinde her abone bir satır; değerler tablodaki Toplam ΔU ile aynı.
  - Halka = (uygun + bilgi) / toplam; halka listenin üstünde; öneriler katlı.
  - Konsol hatası yok.
- **Geliştirme sırasında testin yakaladığı kusur:**
  - İlk tam koşu: 56 geçti, 1 kaldı. `tasma3.js` 600 px ve altındaki genişliklerde bölüm sekmelerinin ekran dışına taştığını buldu (yatay kaydırma vardı).
  - Düzeltme: dar ekranda sekmeler alt satıra sarıyor. `tasma3.js` tek başına taşmasız.
  - Tüm paket yeniden koşturuldu: **57 geçti, 0 kaldı, 0 atlandı** (`v162_test_ciktisi.txt`).
- **Önce / sonra görselleri:** `v162_once_sonra_proje.png`, `v162_once_sonra_kontrol.png`, `v162_once_sonra_icmal.png`.

## D. Performans
Ek hesap yok. Grafik ve halka düz HTML / küçük SVG; mevcut sonuçtan çiziliyor.

## E. Kalan eksikler
- Hesaplar, kolon şeması ve pafta çizimleri bilerek değiştirilmedi; SEDAŞ'a giden teknik çizim biçiminde kalıyorlar.
- İcmal tablosu satırlarındaki "Belirleyici" notları tablo içinde kutu olarak görünüyor; bu sürümde dokunulmadı.
- Görünüm yalnız örnek projede ve 1440 px ile telefon genişliklerinde denetlendi.

## F. Yeni sürüm
- `surumler/v162.html`
- Yedekler: `yedek/v162_once`, `yedek/v162`.
