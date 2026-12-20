# v143 — Gerçek kullanımdan çıkan güzergâh hataları

Kaynak: kullanıcının uygulamada kurduğu plan (zemin + 1. kat, pano giriş kapısında, yalnız prizler). Plan ve mimari, uygulamanın veritabanındaki kaydından alınıp yerel teste kondu (`altin/yerel_mg2`, pakette yok). Ekrandaki durum bire bir yeniden üretildi.

## A. Bulunan nedenler ve düzeltmeler
1. **Hattın bina dışından dolaşması.** Odası bulunamayan bir priz serbest güzergâha düşüyordu. Serbest güzergâhta bina dışı, oda içiyle aynı maliyetteydi; ızgara yolu hattı dış duvarın dışından dolaştırdı.
   - Bina dışı artık güzergâhın her yerinde neredeyse geçilmez (+60): hol omurgası, oda içi ve serbest güzergâh. Dış bölge, oda ızgarasında çizim köşesindeki dış alanla aynı etiketli hücrelerdir.
   - Bunun bir parçası olarak 2. maddedeki nedenle odası bulunamayan priz de artık odasına bağlanıyor.
2. **Odası bulunamayan priz.** Sembolün "önü" oda dışına düşüyorsa (yön ters ya da sembol duvarın içinde), önce arkasına, sonra 0,3 m yarıçapa bakılır (`sortiOda`).
3. **Pano holün dışında.** Pano giriş kapısının yanında; uygulama holü antre seçiyordu, pano holün dışındaki küçük giriş odasında kalıyordu. Bu oda holle kapıyla bağlıysa, 8 m²'den küçükse ve ıslak / salon / yatak / mutfak değilse, artık holle birlikte dolaşım alanı sayılıyor.
4. **Buatsız odaların girişi.** Planda armatür yoksa buat da yok. Bu durumda odaya giriş kapının kilit ucundan hesaplanıyordu. Salonun 1,90 m'lik açıklığında bu uç banyonun duvarına düştü ve hat banyonun içinden geçti. Artık giriş noktası buat kuralıyla bulunuyor; bu sanal buatlar plana yazılmıyor.
5. **"Kat geçişi · L3" hata değil.** Plandaki 16 prizden biri 1. katta ve L3'e bağlı (1. kat sol üst). İşaret o linyenin 1. kata çıktığı yer. Yalnız 1. kattaki o priz L3'te kaldıkça görünür.
6. **Ekrandaki mavi priz** (teras köşesi) planın kaydında yok. Büyük olasılıkla priz aracı seçiliyken imlecin önizlemesi.

## B. Değişen dosyalar
- **tesisat_duzen.js:** `disMi`, `disCeza`, `sortiOda` yedek araması; `holMaliyet` ek dolaşım odası; topolojide buatsız odalar için sanal buat.
- **test_duzen.js:** yeni denetimler.

Başka modüle dokunulmadı.

## C. Test
- **Tüm paket: 44 geçti, 0 kaldı, 0 atlandı.**
- **test_duzen.js: 85 denetim.** Yeni denetimler:
  - sentetik: dış duvardaki prizin yönü ters → priz odasına bağlanıyor, serbest güzergâh yok; hiçbir hat bina dışında değil;
  - yerel (gerçek planınız): bina dışından geçen hat yok; serbest güzergâh uyarısı yok; odaya girişler kapı yanından; kat geçişi yalnız L3'te.
- **Yeni testler eski kodu yakalıyor mu?** Aynı denetimler v142 koduyla çalıştırıldı ve 3'ü kaldı:
  - ters yönlü priz serbest güzergâha düştü;
  - gerçek planda 2 hat parçası bina dışındaydı;
  - serbest güzergâh uyarısı vardı.
- **Referans elle çizimde ölçüm:**
  - serbest güzergâh uyarısı 3 → 0;
  - demette kesişme 10 (kaçınılmaz 12);
  - duvardan 0,30 m'den uzak pay %19 (elle çizim %20,5).
- Önce / sonra resmi (yerel): `altin/yerel_mg2/v143_once_sonra.png`.

## D. Kalan eksikler
- Mimaride oda yazılarını gizlediğiniz için (Temizleme: YAZI katmanı gizli) odalar "Mahal 1…21" adını alıyor. Hol, ad yerine kapı sayısından bulunuyor. Islak hacim, salon gibi adlara bağlı kurallar (banyo anahtarı dışarıda vb.) bu planda çalışamaz. YAZI katmanını açık bırakmanızı öneririm.
- Priz zincirleri ızgarada yürüdüğü için bazı yerlerde duvarın iki çizgisi arasından gidiyor. Çizimde duvar içi gibi görünür; uzunluğa etkisi birkaç cm.

## E. Yeni sürüm
- `surumler/v143.html`
- Yedekler: `yedek/v143_once`, `yedek/v143`.
