# v152 — Tesisat planı denetimi

## A. Yapılan geliştirmeler
- Kontrol sekmesinde her plan için **Tesisat planı denetimi** listesi var.
- Her maddenin türü yazılı:
  - **Mevzuat:** kaynağı, kural tablosundaki maddeden (Elektrik İç Tesisleri Yönetmeliği md. 52).
  - **Uygulama:** mevzuat şartı değil.
  - **Proje tutarlılığı.**
- **Maddeler:**
  - pano yerleştirildi (yoksa kritik);
  - her sembol bir linyede;
  - priz linyesinde en çok 7 priz (kritik) ve aydınlatma linyesinde en çok 9 sorti (mevzuat);
  - konutta en az 2 aydınlatma linyesi (mevzuat);
  - aydınlatma linyelerinde anahtar;
  - cihaz linyesinde tek cihaz;
  - plan linyeleri yükleme tablosuyla aynı (aktarılmamış ya da farklı);
  - her odada aydınlatma, yaşam odalarında priz;
  - ıslak hacimde etanj priz;
  - hesap yapılmayan odada en az 12 W/m² (mevzuat);
  - zayıf akım cihazları kutusuna bağlı;
  - güzergâh uyarısı.
- Kritik ya da uyarı varsa liste açık geliyor. "Plana git" ilgili planı açıyor.
- Hesap: yeni motor yok. `kat.js denetim()` linye, oda ve zayıf hat sonuçlarını okuyor.
- Sizin planınızda çıkan gerçek bulgu: bir ıslak hacimde normal priz var (etanj olmalı).

## B. Değişen dosyalar
- **kat.js:** `denetim`.
- **app/60_tesisat_plani.js:** `tpDenetim`, `tpDenetimHtml`.
- **app/30_icmal_kontrol_takip.js:** Kontrol sekmesine ekleme.
- **app/90_arayuz.js:** "Plana git".

## C. Test (v152_test_ciktisi.txt)
- **Tüm paket: 49 geçti, 0 kaldı, 0 atlandı.**
- **test_duzen.js (+9):**
  - örnek plan temiz;
  - mevzuat maddeleri kaynaklı;
  - 8+ prizli linye kritik;
  - pano yoksa kritik;
  - linyesiz sembol uyarı;
  - ıslak hacimde normal priz uyarı;
  - anahtarsız aydınlatma linyesi uyarı;
  - aktarım farkı uyarı;
  - konut değilse aydınlatma linye sayısı sorulmuyor.
- **denapp.js (yeni, 9 denetim):**
  - panosuz plan kritik;
  - kaynak yazıyor;
  - liste açık;
  - "Plana git" çalışıyor;
  - pano ve otomatik linye sonrası maddeler uygun;
  - aktarılmamış plan uyarı.
- **Görsel:** `v152_denetim.png`.

## D. Kalan eksikler
- Banyo bölgeleri (HD 60364-7-701), priz yükseklikleri gibi mevzuat maddeleri eklenmedi. Kaynağını doğrulamadığım kural koymadım.
