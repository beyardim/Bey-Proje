# v256: DXF'te blok semboller ve topraklama planı (kullanıcı isteği)

- DXF'te her sembol tek AutoCAD bloğudur (TOPRAKLI_PRIZ, ADI_ANAHTAR, AVIZE, PANO …). Aynı sembol aynı tanımı paylaşır; yön ve ölçü yerleştirmededir. Güç yazıları ayrı kalır. R12 seçilirse eskisi gibi çizgidir.
- Uç uca gelen linye parçaları tek çoklu çizgidir; dallanmada çizgi biter. Priz kavisi tek yaydır.
- Topraklama planı: dış duvar ekseninde kapalı galvaniz şerit, köşelerde çubuk, panoya yakın duvarda PDB ve filiz. Balkon ve teras halkaya girmez; 20 m'yi aşan binada ara şerit çizilir.
- Tesisat planı çıktılarında ayrı pafta (TP), Elektrik Paftası'nda blok. Kat seçimi ve kapatma: Proje > Topraklama hesabı.
- Çizimden ölçülen şerit boyu hesaptakiyle karşılaştırılır, "Hesaba al" ile geçer.
- Çubuk boyu varsayılanı 3,5 m yerine 1,5 m: kolon şeması ve plan da hesaptaki boyu yazar. Boyu elle girilmemiş projede Re biraz büyür.
