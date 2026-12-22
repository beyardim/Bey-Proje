# v150 — Küçük eksikler

## A. Yapılan geliştirmeler
1. **Proje paketindeki malzeme CSV'si fiyatsız.** Paket müşteriye verilebilir. Fiyatlı liste yalnız malzeme listesindeki "CSV indir" ve "PDF (fiyatlı)" düğmelerinden alınıyor.
2. **Fiyat adı eşleşmesi esnek.**
   - Büyük / küçük harf (Türkçe İ/ı dahil) ve fazla boşluk farkı önemsenmiyor: "topraklı  PRİZ" = "Topraklı priz".
   - Excel'den yapıştırılan ad, listede karşılığı varsa listedeki yazılışla kaydediliyor.
3. **Zayıf akım kolonu sembolü.**
   - Yeni araç "Zayıf kolon" (ZK): merdivendeki düşey hattın daireye girdiği yer.
   - Daire zayıf akım panosuna (yoksa KTK) "Kolon hattı (CAT6 + RG6 + F/O)" ile bağlanıyor.
   - Hat çizimde, metrajda ve profilde ayrı katman olarak (zayif_kolon) yer alıyor.
4. **Profil renkleri.**
   - Çizim profili ekranında 6 öğe için ekran / PDF rengi (renk seçici) ve DXF renk numarası (ACI 1–255) ayrı ayrı ayarlanıyor.
   - Geçersiz değer varsayılanı kullanıyor.
5. **Adsız odaya ad.**
   - "Odalar ve aydınlatma" tablosunda adı bulunamayan odaların ("Mahal n") adı yazılabiliyor. Adını sizin verdiğiniz oda da düzeltilebiliyor.
   - Ad, temizleme ayarına odanın içindeki bir noktaya kullanıcı yazısı olarak kaydediliyor; mimari değişmiyor.
   - Oda adları listesinde olmayan adlar da kabul ediliyor (ör. "Kiler").
   - Diğer adsız odaların numarası kayabilir. Bu yüzden aydınlatma hesabındaki bütün bağlı satırlar oda konumuyla yeni adlara taşınıyor.

## B. Değişen dosyalar
| Dosya | Değişiklik |
|---|---|
| kat.js | `zkolon` sembolü, `kolon` sistemi; odanın iç noktası (`ic`); temizlemede `odaAd` (kullanıcı oda adı) |
| tesisat_duzen.js | `cizimProfil`: renk ve ACI |
| app/40_hesaplar.js | Fiyat adı eşleşmesi; fiyatsız CSV |
| app/60_tesisat_plani.js | Oda adı alanı ve satır taşıma; profil renkleri; araç etiketi |
| app/80_ciktilar.js | Pakette fiyatsız CSV |
| test_duzen.js, mtapp.js, prfapp.js, odaapp.js (yeni) | Denetimler |

## C. Test (gerçek çıktı: v150_test_ciktisi.txt)
- **Tüm paket: 47 geçti, 0 kaldı, 0 atlandı.**
- **test_duzen.js: 125 (+5).**
  - Zayıf akım kolonu panoya bağlanıyor ve metrajda görünüyor.
  - Profil rengi ve ACI uygulanıyor; geçersiz değer varsayılanı kullanıyor.
  - "Mahal 1" → "Kiler"; oda sayısı değişmiyor.
  - Odanın iç noktası her odada kendi odasının içinde.
- **mtapp.js: 25 (+3).**
  - Paketteki CSV fiyatsız.
  - "topraklı  PRİZ / ADET" yapıştırması "Topraklı priz" satırına uygulanıyor ve listede doğru yazılışla kaydediliyor.
- **odaapp.js: 7 (yeni).**
  - İki adsız odada ad alanı var.
  - "Mahal 1" → "Kiler" sonrası iki oda da aydınlatma hesabına bağlı kalıyor; eski "Mahal 2" artık "Mahal 1".
  - Hesap tablosunda "Kiler" yazıyor.
  - Zayıf kolon aracı var.
- **prfapp.js: 11 (+1):** renk alanları var.

## D. Kalan eksikler
- Oda adı alanı yalnız mimarili planlarda (oda bulunan) çıkıyor.
