# v226: Kompanzasyon ve Fatura, Yıldırımdan Korunma Projesi

İkisi de Mühendislik Araçları'nda.

## Kompanzasyon ve Fatura (`komp.js`, `app/86_komp.js`)
- Aylık aktif, endüktif, kapasitif enerji (elle ya da Excel'den yapıştırma). Oran, sınır ve bedel: EPDK Tarife Uygulamalarına İlişkin Usul ve Esaslar md. 13 (Kurul Kararı 10961). 15 kW dahil muaf; 50 kVA altı %33 / %20, 50 kVA ve üstü %20 / %15; aşılırsa tamamı, ikisi birden aşılırsa büyük olan; iki değer de sıfırsa aktifin 0,90 katı. Bedel vergisizdir, birim fiyatı kullanıcı yazar.
- Gereken güç: Q = P x (tan φ1 - tan φ2), en kötü ay. P: faturadaki talep; yoksa aylık enerji / çalışma saati (uyarı verir).
- Kademe 1:1:2:2:…, 6–12 kademe, en çok 660 kVAr. C/k 0,05'in altına düşmeyecek dizi seçilir (mümkünse). Sigorta 1,7 x In (RG 17.02.2000/23967 md. 5.1.8), ana şalter ve kablo 1,43 x In.
- Kapasitif tarafta ortalama şönt reaktör gücü verilir; oranı sınırın yarısına indirme hedefi bizim kabulümüzdür.
- Sabit kondansatör trafo gücünün %4'ü (Orta Gerilim bölümündeki kural). Çıktı: PDF rapor, tek hat DXF, Excel.

## Yıldırımdan Korunma Projesi (`paratoner/`, `app/86_prt.js`)
- BEY Mühendislik Araçları'ndaki sayfa (araclar deposu, 15.12.2026 sürümü) derlemede tek dosyaya gömülür. Kayıt anahtarları aynıdır (`bey-paratoner-*`), aynı adresteki iki uygulama aynı projeleri görür.
- Projeden il, adres, ada / parsel, bina ölçüleri alınır; yapı sahibi alınmaz. Teklif düğmesi gizlidir. Pafta antetindeki sabit ad kaldırıldı, "Hazırlayan" alanı yazılır.
- Yıllık muayene İş Takibi takvimine düşer, oradan açılır. DXF kitaplığı: @tarikjabiri/dxf (MIT, `paratoner/lib/dxf-LICENSE.md`).

## Diğer
- Sayfa dili Türkçe olarak işaretlendi; büyük harfe çevrilen başlıklardaki "I / İ" düzeldi.
