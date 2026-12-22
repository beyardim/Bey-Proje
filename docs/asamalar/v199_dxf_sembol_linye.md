# v199: AutoCAD planından semboller, linyeler ve yükleme tablosu (22.12.2026)

- Tesisat planı > "Plan DXF'i yükle": çizimdeki priz, armatür, anahtar, cihaz ve pano blokları tanınır (yeni saf modül `cizim_sembol.js`). Bilinmeyen bloğun türü bir kez sorulur, sonra hatırlanır (`S.M.tpBlokEsle`). Sembol blokları ve daire sınırı mimariden çıkarılır, duvar sanılmaz.
- Cihaz prizleri: ayrı adlı blok (FIRIN, BULASIK, CAMASIR, KURUTMA, OCAK, KLIMA, KOMBI, TERMOSIFON) ya da normal prizin yanındaki yazı: F, BM, ÇM, KM (KL, KB, TS ve tam adlar da). Blok içindeki yazı ve öznitelik de okunur. Her yazı en yakın tek prizle eşleşir; arama uzaklığı 1 m, değiştirilebilir. İki prize yakın ya da yanında priz olmayan yazı önizlemede uyarılır.
- Daireler: kapalı çizgi (daire / sınır katmanı) ve içindeki abone adı. Her daire kendi planı, panosu ve abonesi olur. Sınır dışındaki sembol alınmaz, sayısı yazılır.
- Eklenince linyeler çekilir, yükleme tablosu dolar, icmal yenilenir. Panosu olmayan dairede tablo doldurulmaz (mesafe bilinmez); pano işaretlenip elle aktarılır.
- Linye bölme: 1-2 sortilik linye, sığıyorsa en yakın linyeye katılır. Konutta aydınlatma en az iki linyeye bölünür (EİTY md. 52 d-xi).
- Düzeltme: "ÇAMAŞIR KURUTMA" adlı blok artık kurutma makinesi sayılır (Aboneler > AutoCAD planından da).
- Test: `test_cizim_sembol.js` (75), `dxfsembolapp.js` (tarayıcı, 17); deneme çizimi `altin/dxf/v199_iki_daire.dxf` (`altin/dxf_uret4.py`). Gerçek bir AutoCAD projesiyle henüz denenmedi.
