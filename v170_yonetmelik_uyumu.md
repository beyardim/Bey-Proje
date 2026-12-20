# v170 — İç Tesisler Yönetmeliği uyumu

Kapsam (kullanıcı onayı): A1+A2, A3+A5, A4. A6 (ΔU X=50) ve A7 yapılmadı.

| Değişiklik | Yönetmelik | Ayar |
|---|---|---|
| Linye kesit tabanı 2,5 mm² (aydınlatma ve priz) | md. 52 d-ix/x | `linyeMinKesit` (0 = tablo değeri) |
| Konut talep gücü en az 3 kW | md. 57 a.2 | `konutMinTalep` (0 = kapalı) |
| 62+ daire eş zamanlılık %23 | md. 57 a.2 | `esz.konut.gn` son satır `[62, 0.23]` |
| Tip C şablonuna fırın / bulaşık / çamaşır linyeleri | md. 52 c-viii | — |
| Yeni kontrol: "Konutta müstakil linyeler" (eksikse UYARI) | md. 52 c-viii | — |

Notlar
- 10 A priz sigortası 16 A'ya yükseltilmedi; yalnızca kablo 2,5 mm² oldu (yönetmelik 10 A'ya izin veriyor).
- Hesap motoru tek: `konutTalep()` yardımcısı abone, mevcut abone ve ek yüklerde ortak kullanılır.
- Eski projeler açılır; golden çıktıları bilinçli farkla yeniden kaydedildi.

Test: test_dogrulama 80/80 (v170 bloğu), tam takım 60/60 (`v170_test_ciktisi.txt`).
