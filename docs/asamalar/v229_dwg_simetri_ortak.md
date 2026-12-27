# v229: DWG açma, simetrik daire, ortak tesisat, linye sırası
- DWG: AutoCAD R13–2018 biçimleri tarayıcıda açılır (acad-ts, MIT, `dwg/`). Önce DXF metnine çevrilir, sonra bilinen okuyucu çalışır. 69 dosyada bağımsız ikinci okuyucuyla nesne sayıları karşılaştırıldı: 68'i aynı.
- Yerleştir → "Simetrik daireye aktar": karşı daire oda ölçülerinden bulunur (ayna, dönük, aynı yön). Pano, sembol, anahtar ve buatlar taşınır; duvara oturmayan listelenir.
- Kolon şeması → "Ortak tesisat": acil aydınlatma, merdiven otomatiği, asansör kuyu aydınlatması kat kat. Sayılar plandan ya da elle.
- Linye numarası: "Panonun sağından sola" (yeni planlarda varsayılan) ya da türe göre. Güzergâh değişmez, tablo bağı korunur.
- Tek çizimde yan yana iki daire varsa komşunun banyosuna kendiliğinden lamba konmaz.
# Varsayımlar
- Ortak tesisat: sigorta 1x10 A, kablo 3x1,5 mm², acil 3 W, merdiven 15 W, kuyu 11 W ve kat başına 1 armatür. Güç yükleme tablosuna eklenmez.
