# v151 — Pafta düzeni: A0–A4, yatay / dikey

## A. Yapılan geliştirmeler
1. **Kâğıt seçimi.**
   - Pafta sekmesinde Kâğıt boyu (Oto, A0, A1, A2, A3, A4) ve Yön (yatay / dikey) seçilebiliyor.
   - Seçim projeye kaydediliyor ve bütün paftalara uygulanıyor: elektrik paftası, tesisat planı, zayıf akım, birleşik kolon şeması, GES.
2. **Sığdırma.**
   - Seçilen kâğıda sığmayan çizim küçültülüyor. Bu çizimlerde yazılı ölçek (1/50, 1/100) geçerli olmuyor; uyarı bunu söylüyor.
   - İçerik gerekirse birden çok paftaya bölünüyor; her paftada antet var.
   - Antet kâğıda sığmazsa (A4) orantılı küçültülüyor. A4 yatayda %58.
3. **PDF sayfa yönü.** Dikey seçimde PDF de dikey çıkıyor. Önceden PDF'ler hep yatay açılıyordu.
4. **Oto seçim değişmedi.** A3–A0 arasında içeriğin sığdığı en küçük kâğıt, tek pafta. Altın kopya karşılaştırması birebir aynı.

## B. Değişen dosyalar
- **sema.js:** `olcekle`, A4, kâğıt seçimi, antet küçültme.
- **app/80_ciktilar.js:** seçim alanları ve bilgi satırı.
- **app/50, 60, 70:** PDF sayfa yönü.
- **app/90_arayuz.js:** seçim değişince yeniden çizim.

## C. Test
- **İlk tam koşu (v151_test_ciktisi.txt):** 1 kaldı. Altın kopya karşılaştırması, pafta sonucuna eklenen yeni alanları (secim, yon…) fark saydı. Düzeltme: bu alanlar yalnız kâğıt seçildiğinde ekleniyor; oto sonuç önceki sürümle aynı. Son tam koşu v152'de: 49/49.
- **test_duzen.js (+4):**
  - A4 yatay 297 × 210, her öğe kâğıdın içinde;
  - A4'te antet ve büyük çizim küçültülüyor;
  - A3 dikey 297 × 420, her öğe kâğıdın içinde;
  - seçimsiz oto pafta aynı.
- **pafapp.js (yeni, 6 denetim):**
  - seçim alanları var;
  - A4'te birden çok pafta ve antet notu;
  - dikey A4 PDF'in sayfa boyu 595 × 842 pt;
  - Oto'ya dönünce eski düzen.
- **Görsel:** `v151_A4.png` (örnek projenin A4 ilk paftası).
