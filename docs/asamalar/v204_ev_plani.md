# v204: kullanıcının ev planında çıkan hatalar (23.12.2026)
Kaynak: ekran görüntüsü; DXF elde yok, yerleşim `altin/dxf_villa.py` ile yaklaşık kuruldu.
- "Otomatik linyele" eksik anahtarları da tamamlar (`tpOtoTamam`); yüklemede anahtar kutusu kapatıldıysa `pl.anahtarOto = false`, dokunmaz. Panonun yönü odaya çevrilir.
- Duvarla çakışan balkon çizgisi duvarı kopya saydırmıyor; duvar katmanındaki kapı kanadı duvar sayılmıyor (`kanatMi`).
- Adsız küçük mahalde etanj priz varsa ıslak hacim (`islakIsaret`).
- Binadan 3 m'den uzak semboller alınmaz, raporda yazar. Çizimdeki armatür tip yazısı altta kalmaz. Tuvalde linye kalınlığı yakınlaştırmaya bağlı.
