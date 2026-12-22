# v197: aydınlatma linyesi kesiti, pafta seçimi, kaçak akım cetveli (22.12.2026)

- Yeni ayar "Aydınlatma linyesi kesiti" (`aydLinyeKesit`, kural `linye.ayd.kesit`): varsayılan 1,5 mm² (kullanıcı kararı). EİTY md. 52 d-ix en az 2,5 mm² istediği için 1,5 seçiliyken Kontrol sekmesi UYARI verir.
- Pafta > Hesaplar sayfasında gösterilecekler: seçim değişince sekme baştan kurulmaz, yalnız çizim yenilenir; yakınlaştırma ve kaydırma korunur.
- Kaçak akım cetveli: sütun genişlikleri yazıya göre, açıklama satırlara bölünür.
- Depo: dosyalar ait oldukları klasörlere taşındı; v196 yüklemesinde hepsi kök dizine düşmüştü. Ana README yeniden yazıldı.
- Bu not, `test_v197.js` ve `test_dogrulama.js` düzeltmesi depo düzenlenirken yazıldı; ilk v197 paketindekilerden farklı olabilir. Uygulama dosyası yayındaki v197 ile aynıdır.
