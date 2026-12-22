# v203: MEGEP Elektrik Tesisat Projeleri kitabına uyum (23.12.2026)

Kaynak: MEB "Elektrik Tesisat Projeleri", 2012 (sayfa numaraları kitabın kendi numaraları). Ölçüt: Şekil 2.17 dairesi (`altin/dxf_kitap.py` ile aynı yerleşimle yeniden kuruldu).

Yapılanlar (kullanıcının 1–23 ve 25–28 listesi):
1. Oda tanıma: sövesi 20 cm'den kısa kapılar ve 0,6 m'den dar pencereler (`kat.js` odalar; `_gecis` kapı listesine girer).
2–4. `anahtarDagit` yeniden: aplik içerideki anahtara; banyo, WC, lavabo, balkon kapının öbür yanındakine; komütatör iki yere; vaviyen çifti; dış lamba. `anahtarKural` yalnız eksik ve yanlış yerdekine dokunur. Linye bölmede kesişme ve oda sınırı bedelli seçenekler.
5–8. Lamba hattı düz ve buattan ayrı; dallarda buat noktası (`T.dot`); sembol hattın odaya bakan yanında (`T.ofs`); pano gövdesi engel, linyeler ön yüzden yan yana, basamakla iner.
9–10. `linyeSirala`: soldan sağa numara; numara hattın yanında (Tablo 1.4). Linye 0,5 mm, kolon 0,6 mm, lamba sortisi ince.
11–13, 18. Tablo 1.3 / 1.4 sembolleri; yeni türler: avize, vaviyen, su ısıtıcısı; iki lamba ya da avizeye komütatör, hole iki vaviyen.
14–17. `girisYeri / girisEkle`: TEDAŞ, ana pano (TA), topraklama, KTK, TELEKOM, kolon; telefon KTK'dan tek linye; TV yukarıdan iniş oku; zil ayrı hat.
19–23. Kesit, boru, iletken sayısı, lamba tipi, pano adı. Giriş yazıları projenin hesabından; değer yoksa yazılmaz.
25–28. Denetimde `kitap.*` maddeleri (konut).
Aydınlatma linyesi varsayılanı 2,5 mm² (EİTY md. 52 d-ix); projede 1,5 seçilmişse o geçerli.

Yapılmayan: 24 (priz linyesinde 2000 VA sınırı) kullanıcı listesinde yoktu.
Bilinen: kitabın Şekil 2.18'i PDF'te yok, yazı yerleri Şekil 2.6–2.9'a göre. Kitap dairesinde linyeler kesişmiyor (uygulama içi; anahtarsız çizimde 1); yalnız fırın, bulaşık, su ısıtıcısı sortileri önlerinden geçen priz hattını dik geçer. Gerçek AutoCAD projesiyle denenmedi.

Linye bölme (`kisaLinye`): iki başlangıç (en ucuz bölme, oda oda bölme); bedel = kablo + kesişme 14 + fazladan linye 5 + bölünen oda 6 + linyedeki fazladan oda 3 + tek prizlik linye 6 + 2,5 mm² gerilim düşümü aşımı 25. Demet içinde kesişen linyelerin sırası değiştirilerek denenir (`takas`). `kisaAgac` önek belleği (`_dzBel`) aynı ön sıraları yeniden aramaz.
