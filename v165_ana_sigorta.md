# v165 — Ana sigorta: 63 A altı kademeler, seçicilik × 1,6

## A. Yapılan geliştirmeler
1. **Kompakt kademeleri 63 A'nın altına genişledi:** 16, 20, 25, 32, 40, 50 A eklendi; 63 A ve üstü aynı.
   - Önceden liste 63 A'dan başlıyordu. Akım ne kadar küçük olursa olsun ana sigorta en az 3×63 çıkıyordu.
   - SEDAŞ'ın 3×40 ana sigortayı kabul ettiğini siz belirttiniz.
2. **Seçicilik kuralı:** ana sigorta ≥ en büyük sayaç önü sigorta × **1,6** (önceden "bir kademe büyük").
   - Kademeler zaten 1,6 oranıyla ilerliyor (16–25–40–63–100). 40→63 ve 32→50 da 1,6 adımı sayılsın diye %2,5 pay var.
   - Sonuç merdiveni: 16→25, 20→32, 25→40, 32→50, 40→63, 50→80, 63→100, 80→125.
   - Ana sigorta talep akımından küçük olmaz; elle girilen ana sigorta aynen kullanılır.
   - Oran kural tablosunda: `secicilik.ana` = 1,6 (varsayım: yaygın pratik). Kural profilinden değiştirilebilir. 1 ya da geçersiz girilirse eski kural ("bir kademe büyük") geçerli.
3. **Ana besleme kablosu** yeni sigortaya göre yeniden seçiliyor. Örnek: tek abone, sayaç önü 3×25 → ana 3×40, kablo 4×6+6 NYY (belirleyici: minimum kesit). Önceden 3×63 ve 4×10+10 NYY'ydi.
4. **Tip sütunu ("Kompakt")** değişmedi. Araştırma sonucu: E bölümü.

## B. Etki (altın çıktı karşılaştırması)
| Proje | Önce | Sonra |
|---|---|---|
| 03 villa (1×25 sayaç önü) | 3×63 | 3×40 |
| 05 şantiye | 3×63 | 3×16 (şantiye kendi tek sayfa çizimini kullanıyor; bu değer şantiyede ekranda görünmüyor) |
| Yerel gerçek proje (6 abone, en büyük sayaç önü 63 A, I = 64,9 A) | 3×80 | 3×100 (63 × 1,6). Elle girilmiş 4×16+16 NYY yeterli: Iz 102 A, uyarı yok |
| Diğer örnekler | aynı | aynı |

Altın çıktı yeni değerlerle kaydedildi (`altin.js kaydet`); 39 çıktı birebir.

## C. Değişen dosyalar
| Dosya | Değişiklik |
|---|---|
| kurallar.js | `kompakt.kademe` 16–250 A; yeni kural `secicilik.ana` = 1,6 |
| calc.js | Ana sigorta seçiminde seçicilik × oran (%2,5 pay) |
| altin/bagimsiz.py, bagimsiz_beklenen.json | Temel projede beklenen ana kesit 10 → 6 mm² (kd.ikPano, Rk bundan türüyor) |
| test_dogrulama.js | 8 yeni denetim |
| altin/sonuc | Yeni altın çıktı |

Arayüz dosyalarına dokunulmadı. Proje verisi değişmedi; eski projeler açılınca ana sigorta yeni kurala göre yeniden hesaplanır (elle girilmişse aynı kalır).

## D. Test
- **test_dogrulama.js: 56 (+8):**
  - merdiven;
  - 3×25 → 3×40 ve 4×6+6 NYY;
  - 1×40 → 3×63;
  - talep akımı alt sınırı;
  - oran 1 ise eski kural;
  - elle ana sigorta korunur;
  - kural kaydı.
- **test_bagimsiz.js:** 39 geçti. Önce 3 hata vardı: beklenen kesit 63 A'ya göre yazılmıştı; Python betiği güncellenip beklenen değerler yeniden üretildi.
- **test_kural.js:** 516 geçti.
- **Tüm paket: 59 geçti, 0 kaldı, 0 atlandı** (`v165_test_ciktisi.txt`).

## E. Araştırma: 63 A altında tip "Kompakt" mı "C otomat" mı?
Öneri: **"Kompakt" (TMŞ) kalsın.** Gerekçeler:
1. **Yapı denetimi:** EMO'nun yapı denetim eğitim dokümanları sayaç panosunda ana cihazı "panoya enerji sağlayan ana şalter (TMŞ)" olarak tanımlıyor. Yanında 300 mA yangın koruma kaçak akım rölesi isteniyor; In > 125 A ise toroid bobinli sistem.
2. **Ürün var:** 40 A'lık 3 kutuplu, 25 kA kompakt şalter katalogda mevcut (ör. Hager X160 3P 25 kA 40 A). Yani 63 A altında da "Kompakt" yazmak gerçek bir ürüne karşılık geliyor.
3. **Kesme kapasitesi:** ana girişte kısa devre akımı yüksek olabilir; uygulama trafo bilgisi yokken 25 kA varsayıyor. Konut tipi otomatlar çoğunlukla 6 kA, en çok 10 kA. 25 kA'lık otomat (ör. S800 serisi) özel ve pahalı.
4. **Seçicilik:** otomat–otomat arasında akım seçiciliği yüksek arıza akımlarında zayıf. Kompakt şalter ile alttaki otomatlar arasındaki koordinasyonu üreticiler tablolarla veriyor.
5. **Otomat ne zaman olur:** tek aboneli küçük yapıda, kısa devre akımı 10 kA'nın altındaysa 3×40 C otomat da teknik olarak yeterli. Piyasada da görülüyor. Bu durumda tip seçeneği eklenebilir; bilgi gelirse yapılır.

## F. Yeni sürüm
- `surumler/v165.html`
- Yedekler: `yedek/v165_once`, `yedek/v165`.
