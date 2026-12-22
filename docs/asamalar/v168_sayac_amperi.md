# v168 — Sayaç amper değerleri (şartnameye göre)

**Kaynak:** Milli Akıllı Sayaç Sistemleri Teknik Şartnamesi (Aralık 2020, v11), madde 54 akım tablosu.
Doğrudan bağlı sayaçlarda anma akımı In = 5 A; Imaks tek faz 80 A, üç faz ve kombi 100 A; akım trafolu 5(10) A veya 1(6) A.
İkinci dosya (EK-C Birlikte Çalışabilirlik Teknik Kılavuzu, Temmuz 2025) sayaç akım değeri içermiyor (yalnız modem akımı >500 mA); proje değerleri için kaynak değil.

## Değişenler (önce → sonra)
| Yer | Önce | Sonra |
|---|---|---|
| Tek faz sayaç (icmal/hesap) | 10 (80) | **5 (80)** |
| Üç faz direkt sayaç | 10 (80) (tek ayar) | **5 (100)** (yeni ayar `sayacAmperTri`) |
| Kombi sayaç | 10 (100) | **5 (100)** |
| Şema/pafta sayaç etiketi | 10A / 3x10A | **5A / 3x5A** |
| Şantiye ve ÇatıGES sayaç yazısı, AGB yer tutucu | 3x10(100) A | **3x5(100) A** |
| X5 (akım trafolu) | …/5 A | değişmedi |

## Değişmeyenler (karar gerektirir)
- Direkt/X5 geçiş sınırları (`direktSinir` 80 A, `kombiSinir` 100 A): şartname üç faz direkt Imaks'ı 100 A veriyor, fakat SEDAŞ uygulaması 80 A üstünü X5 yapıyor. Hesap sonucunu değiştireceği için dokunulmadı.
- Daha önce kaydedilmiş projelerde elle girilen sayaç amperi (mevcut abone satırı) korunur.

## Test
Tam takım 60/60 (v168_test_ciktisi.txt). test_dogrulama +5 (tek faz/üç faz/kombi/X5/kural kaydı). Altın: 20 fark, hepsi sayaç amperi/etiketi (şantiye metin genişliği 726,5→726,7); yeniden kaydedildi, 39 çıktı birebir. test_kural: sayacAmper/kombiAmper için v127 karşılaştırmasına bilinçli istisna.
