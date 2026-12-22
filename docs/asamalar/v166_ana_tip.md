# v166 — Ana sigorta tipi: Kompakt / C otomat; v165'teki kesme kapasitesi kusuru

## A. Yapılan geliştirmeler
1. **"Ana sigorta tipi" seçeneği** (Proje → Ana sigorta (A) alanının altında; Basit görünümde de görünür).
   - **Kompakt şalter (TMŞ):** varsayılan. Eski projeler böyle açılır.
   - **C otomat:**
     - İcmal TOPLAM satırında, PDF / Excel tablosunda ve sayaç panosu çiziminde "C OTOMAT" / "Ana C otomatik sigorta + kaçak akım rölesi" yazar.
     - Malzeme listesinde "C otomatik sigorta" çıkar.
     - Sigorta akımı aynı kuralla (seçicilik × 1,6) seçilir.
2. **C otomatta kesme kapasitesi** otomat kademelerinden (3 / 4,5 / 6 / 10 / 15 / 25 kA) seçiliyor, en az 10 kA (EİTY md. 52/d-viii).
   - Kısa devre akımı bilinmiyorsa 10 kA.
   - Bilinirse Ik3'ü karşılayan kademe.
   - Elle girilirse o değer.
3. **Kontrol maddeleri (yalnız C otomat seçiliyken):**
   - **Kısa devre akımı bilinmiyor:** BİLGİ — "kesme kapasitesi doğrulanmadı"; trafo gücü ya da Ik3 girilmeli.
   - **Girişte Ik3 > 10 kA:** UYARI — kompakt önerilir.
   - **Ana sigorta 63 A'nın üstünde:** UYARI — modüler otomat konut serilerinde 63 A'e kadar.
4. **v165 kusuru düzeltildi.**
   - Ana sigorta 40 A ve altına indiğinde kesme kapasitesi, sayaç önü sigortasının kuralına düşüyordu (≤32 A 6 kA, 40 A 10 kA). Ana girişte 25 kA olması gereken değer 10 kA, şantiye örneğinde 6 kA görünüyordu.
   - v165 yayımda yaklaşık 1,5 saat kaldı.
   - Ana sigorta artık bu kurala girmiyor; değerler v164'teki gibi (kaynak bilinmiyorsa 25 kA, biliniyorsa Ik3'e göre, en az 10 kA). Altın çıktı bunu doğruluyor: villa, şantiye ve yerel gerçek projede 25 kA'ya döndü.

## B. Değişen dosyalar
| Dosya | Değişiklik |
|---|---|
| calc.js | `ana.tip`, `ana.tipYazi`; otomat kesme kapasitesi; Kontrol maddeleri; ana kesme kapasitesi sayaç önü kuralından ayrıldı |
| sema.js | Yükleme tablosu TOPLAM satırı, sayaç panosu çizimi |
| app/10_proje.js | "Ana sigorta tipi" alanı |
| app/30, app/40, app/80 | İcmal, malzeme listesi, Excel / PDF tablo |
| test_dogrulama.js | +9 denetim |
| anaapp.js (yeni), test/calistir.js | Arayüz denetimi |

Veri: `P.ayar.anaTip` ('' = Kompakt, 'C otomat').

## C. Test
- **test_dogrulama.js: 65 (+9):**
  - varsayılan Kompakt ve 25 kA;
  - C otomat: C OTOMAT, 3×40, 10 kA, BİLGİ maddesi;
  - Ik3 20 kA'da kesme kapasitesi ≥ Ik ve UYARI;
  - 3×100 C otomatta UYARI;
  - elle kesme kapasitesi korunuyor.
- **anaapp.js (yeni): 6 denetim.**
  - Alan Basit görünümde görünür.
  - İcmal TOPLAM satırında Kompakt ↔ C OTOMAT değişiyor.
  - Kontrol maddesi çıkıyor.
  - Konsol hatası yok.
- **Ötekiler:** test_bagimsiz 39, test_kural 516 geçti. Altın çıktı kaydedildi: 39 çıktı birebir.
- **Tüm paket: 60 geçti, 0 kaldı, 0 atlandı** (`v166_test_ciktisi.txt`).

## D. Yeni sürüm
- `surumler/v166.html`
- Yedekler: `yedek/v166_once`, `yedek/v166`.
