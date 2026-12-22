# v200: duvar kenarından en kısa linye güzergâhı (22.12.2026)

Kullanıcı isteği: hat duvar kenarından gitsin, en kısa yolu seçsin (malzeme ve işçilik), hatlar sembollere değsin.

## Kurallar ve dayanak
| Kural | Dayanak |
|---|---|
| Hat duvarı izler, 90° döner; paralel linyeler eşit aralıklı (1/50'de 1 mm = 5 cm), kesişmez | MEGEP Elektrik Tesisat Projeleri 2.2.7 |
| Lamba ile anahtar buatta birleşir, en kısa yoldan bağlanır; her buat planda gösterilir | MEGEP 2.2.4, 2.2.7 |
| Sıva altı hat anahtar ve prizden yatay / düşey gider; baca duvarından geçmez | EİTY md. 58 a.4 |
| Banyo / duştan başka yerin hattı geçmez | EİTY md. 63 a.3 |
| Linyede en çok 7 priz, 9 aydınlatma sortisi; konutta en az 2 aydınlatma linyesi | EİTY md. 52 d-xi, d-xiii |

"En kısa toplam kablo" ve "duvar geçişi ≈ 1 m hatta bedel" mühendislik kabulüdür; kaynaklarda sayı yoktur. Duvara uzaklık (10 cm) da kaynaklarda yoktur, önceki değer korundu.
Kullanıcının eklediği Elektrik Tesisleri Proje Yönetmeliği üretim / iletim / dağıtım tesislerinin proje onayıyla ilgilidir; bina içi linye çizimi hükmü içermez.

## Yapılan
- tesisat_duzen.js `topolojiKisa`: linyeler ortak bir güzergâh ağacını paylaşır; her sorti kendi linyesine en az ek kabloyla bağlanır. Birkaç linye sırası denenir, kablosu ve kesişmesi en az olan seçilir. Pano arkasından, kapı boşluğundan, şafttan, asansörden, merdivenden, kolondan geçilmez.
- `kisaLinye`: linyelere bölme güzergâh sırasına göre (toplam kablo en az). Tek katlı planda geçerli; çok katlı çizimde önceki oda bazlı bölme.
- Anahtar: DXF'ten gelen ya da elle konan anahtarın buatı gösterilir, hat ona bağlanır; lamba odasındaki en yakın anahtardan beslenir. Anahtarı olmayan odaya DXF yüklenirken kapı yanına anahtar eklenir.
- Hata: bir hat düğümde hem dönüp hem düz devam edince düz parça birkaç cm kopuk başlıyordu (v138'den beri). Düzeltildi.
- Hata: duvar çizgisinin tam üstündeki sembol duvarın dış yüzüne dönebiliyordu (`yonDuzelt`).
- Çizim profili > "Linye güzergâhı": En kısa (varsayılan), Hol üzerinden seri (v144), Hol üzerinden kollu (v139).
- Kesişme kalırsa uyarı yazılır.

## Sonuç (deneme çizimleri; yatay hat toplamı ve gerçek kesişme sayısı)
| Çizim | Önce | v200 |
|---|---|---|
| İki daire, D-1 | 90,7 m · 12 kesişme | 74,4 m · 0 |
| İki daire, D-2 | 112,6 m · 16 | 90,4 m · 1 |
| Altı oda | 179,5 m · 63 | 96,3 m · 3 |

Eski planlarda da varsayılan güzergâh değişir: mesafeler farklı çıkar, yükleme tablosuna yeniden aktarmak gerekir.
Zayıf akım hatları değişmedi. Gerçek bir AutoCAD projesiyle henüz denenmedi.
