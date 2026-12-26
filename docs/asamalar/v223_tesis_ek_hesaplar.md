# v223: Tesis Tek Hat, bağlı şema ve ek hesaplar

## Çizim ve kullanım
- Tali pano, sığdığı sürece beslendiği şalterin altına bağlı çizilir. A3'e sığmayan pano ayrı paftaya geçer; "Tek parça şema" seçilirse paftanın boyu uzar, bütün tesis tek çizimde kalır.
- Hatlar yalnız ekranda durum rengindedir (yeşil, turuncu, kırmızı). ΔU yanında sınırı yazar.
- Hesap cetvelinde sorunlu hücre renkli, seçili satır boyalıdır.
- Tesis dosyası (.beytesis.json) kaydet / aç, başlangıç penceresi, kablo boyu çubuğu, ip, Ik1 katsayısı, Ctrl+P rapor, 25/315/500/3150 kVA.

## Hesaplar (`tesisek.js`)
- I²t: TS HD 60364-4-43 k değerleri. Otomatik sigortada TS EN 60898-1 Ek ZA sınıf 3; kompakt ve motor koruma şalterinde TİPİK değer (varsayım, katalog değeri yazılabilir). Otomatik kesit bu şartı da sağlar.
- Seçicilik: ayar oranı 1,6; ani açma alt eşiği; kısa gecikme ve Icw (yazılmazsa 12 x In). Eğrilerin ara bölümleri tipiktir.
- Harmonik: TS HD 60364-5-52 Ek E; THDu ve trafo K katsayısı 6 darbeli doğrultucu dağılımıyla yaklaşık; kondansatör tipi Gh/Sn sınırlarıyla (%10, %20, %50).
- Jeneratör: %80 yükleme ya da motor yol alma düşümü; x"d 12, x'd 25, x0 6 varsayım. Transferli her devrede jeneratörle açma denetlenir.
- UPS: %80 yükleme, tam yük giriş akımı, akü (boşalma katsayıları tipik), eviricide açma bilgisi.
- Parafudr: ana pano ve besleme hattı 10 m'yi geçen panolar; yıldırımlık ya da havai hatta Tip 1+2.
- Pano görünüşü (`tesispano.js`): cihaz gövdeleri yaygın ölçüler, bara DIN 43671. Isı hesabı yoktur.
- Pozlu keşif: Orta Gerilim fiyat listesi ve çıktıları ortak. Programda birim fiyat ve poz bulunmaz.
