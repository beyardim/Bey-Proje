# v159 — Kısa işler

## A. Yapılan geliştirmeler
1. **Belgeler proje paketinde.**
   - Çıktılar → Proje paketi altında "Kütüphanedeki belgeleri ekle (7_Belgeler)" seçeneği. Seçim projeye kaydediliyor.
   - İşaretliyse belgeler paket kurulmadan önce okunuyor ve 7_Belgeler/ klasörüne konuyor.
   - Aynı adlı iki belgeye _2, _3 ekleniyor.
   - Okunamayan belge varsa paket belgesiz kuruluyor ve bunu bildiriyor.
2. **Kâğıda sığan plan ölçeği.**
   - Pafta için kâğıt seçilmişse ve planın ölçeği "Oto" ise, plan küçültülmeden sığan ilk standart ölçek seçiliyor: 1/50, sonra 1/100, sonra 1/200. Paftadaki ölçek yazısı doğru kalıyor.
   - Hiçbiri sığmazsa küçültülüyor ve Pafta sekmesindeki satır bunu söylüyor.
   - Kâğıt "Oto" iken davranış değişmedi.
3. **Eski fiyat uyarısı.**
   - Malzeme listesinde ve ortak fiyat listesinde 90 günden eski fiyatın tarihi sarı işaretleniyor.
   - Toplam satırında eski fiyat sayısı yazıyor.

## B. Değişen dosyalar
| Dosya | Değişiklik |
|---|---|
| app/35_dokuman.js | `dokTumVeri` |
| app/80_ciktilar.js | Pakete belgeler; Pafta sekmesinde tesisat planı ölçek satırı |
| app/75_agb.js | "Belgeleri ekle" seçeneği |
| app/60_tesisat_plani.js | Ölçek seçimi |
| app/40_hesaplar.js | Eski fiyat |
| kisaapp.js (yeni) | Denetimler |

## C. Test (v159_test_ciktisi.txt)
- **Tüm paket: 55 geçti, 0 kaldı, 0 atlandı.**
- **kisaapp.js: 7 denetim.**
  - 2025 tarihli fiyat işaretli; toplamda "1 fiyat 90 günden eski".
  - Örnek plan A4'te küçültülmeden 1/100, A2'de 1/50.
  - Paket zip'inde 7_Belgeler/ruhsat.pdf ve içeriği var.
  - Seçim kalıcı; konsol hatası yok.
