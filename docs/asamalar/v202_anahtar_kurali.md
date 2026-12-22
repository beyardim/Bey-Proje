# v202: anahtar yeri kuralı (23.12.2026)

Kural (kullanıcı; MEGEP 2.2.2 ile aynı): banyo ve tuvalet dışında anahtar odanın içinde, kapının açıldığı tarafın tersinde (kilit tarafı) olur. Kapı sola açılıyorsa anahtar girişin sağındadır. Banyo ve tuvalette anahtar dışarıdadır, yine kilit tarafında.

- `anahtarKural` (tesisat_duzen.js): kurala uyan anahtar yerinde kalır; menteşe tarafındaki ya da yanlış odadaki anahtar taşınır (türü korunur); eksik olan eklenir. Dönüş: `eklenen, tasinan, tahmin, ters`.
- Çamaşır odası gibi öbür ıslak yerlerde anahtar artık içeride; dışarıda olanlar yalnız banyo, duş, WC, tuvalet, lavabo, hela (`anahtarDisi`).
- Kilit tarafında duvar yoksa önce köşeyi dönen yan duvar, en son menteşe tarafı denenir; menteşe tarafında kalan `ters` listesinde bildirilir.
- Kapı kanadı çizimde yoksa açılma yönü tahmindir: doğru odadaki anahtara dokunulmaz, ekranda "kontrol edin" yazar.
- Yükleme ekranında seçenek (açık gelir) ve yükleme sonrası "Anahtar yerleri" raporu.
- Aydınlatma linyeleri başka hatları kesiyorsa bir buat öbür aydınlatma linyesine alınarak denenir; kesişme azalıyorsa kalır.
- Bilinen sınır: hol karşılıklı duvar uçlarında bölgelere ayrılırsa hol anahtarı daire giriş kapısına değil, lambanın bulunduğu bölümdeki kapıya konur. Deneme çizimleriyle sınandı; gerçek AutoCAD projesiyle denenmedi.
- Test: `test_v202.js` (36; sol ve sağ açılan kapılar, düz ve aynalı), `dxfsembolapp.js`; çizim `altin/dxf_uret5.py`.
