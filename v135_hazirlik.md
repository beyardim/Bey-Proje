# v135: Hazırlık (plan: v135_analiz_ve_plan.md)

**A. Yapılan geliştirmeler**
- **Kat numarası tek fonksiyona indirildi.** Önceden üç ayrı kopya vardı ve davranışları farklıydı:
  - `veri.js katNumara(k, { ayir, metin })` tanımı tek yerde.
  - `calc.js katNoC`, `sema.js katNo` ve `kat.js katNo` artık bu fonksiyonu çağırıyor.
- Birleştirme sırasında kat.js kopyasında bulunan üç hata düzeltildi:
  1. **Asma kat:** tesisat planı bölge başlığında tanınmıyordu, şimdi 0,5.
  2. **"Bodrum 2" yazımı:** −1 okunuyordu, şimdi −2. "2. Bodrum" yazımı zaten doğruydu.
  3. **Çatı bölgesi:** sabit 9. kat sayılıyordu. 3 katlı binada çatı geçişinin düşey boyu 6 kat fazla çıkıyordu. Şimdi çatı, plandaki en üst numaralı katın bir üstü.
- **Çalışma klasörü:** 228 eski sürüm / deneme betiği `arsiv/` altına taşındı, silinmedi. Liste `arsiv/BENIOKU.md`'de.
  - Derleme, testler ve belgeler bunlara başvurmuyor (taranarak doğrulandı).
  - İlk taramada mimari_rapor.js'in kullandığı kat.v127.js ve plan.v127.js de taşınmıştı; bağımlılık denetimi bunu yakaladı, geri alındı.

**B. Değiştirilen dosyalar**
- veri.js: yeni fonksiyon.
- calc.js, sema.js, kat.js: yalnız kat numarası satırları; kat.js'te ayrıca `bolgeler` içinde çatı dönüşümü.
- test_veri.js: yeni testler.
- paket/proje_kopyala.py.

**C. Yeni fonksiyon:** `katNumara`.

**D. Entegrasyon**
- Abone kat mesafesi (calc), kolon şeması kat bantları (sema) ve tesisat planı bölge katı (kat.js) aynı kuralı kullanıyor.
- Kolon şemasının "numarasız bodrum −1,5" bant sırası `ayir` seçeneğiyle korundu.

**E. Test sonuçları**
- `npm test`: **42 geçti, 0 kaldı, 0 atlandı** (v135_test_ciktisi.txt).
- Eşdeğerlik denetimi:
  - Eski calc / sema kopyalarıyla 39 kat adı × 2 biçimde fark 0.
  - Eski kat.js kopyasıyla, çizimlerdeki 114 gerçek plan yazısında fark yalnız yukarıdaki 3 düzeltmede.
- test_veri: 34 → 48 denetim.
- Altın çıktı 39/39 aynı.

**F. Performans:** Değişmedi (yalnız fonksiyon çağrısı).

**G. Eksikler:** Yok (aşama kapsamı tamam).

**H. Riskler / mühendis kontrolü**
- Çatı bölgesinin kat numarası değişti. Kayıtlı bir planda çatı bölgesi varsa kat geçişi düşey boyu yeniden hesaplanır (artık doğru).
- Kat geçişi boyları raporda kontrol edilmeli.

**I. Yeni sürüm:** surumler/v135.html, yedek/v135. claude.ai'de yayımlandı.
