# v213: keşif ve teklif, şablonlar, kopyala, çok trafolu merkez, dağıtım merkezi, Tip-3 köşk
- **Keşif ve teklif** (`ogkesif.js`): poz no, malzeme ve montaj fiyatı, demontaj keşfi, kâr, KDV; keşif özeti (Excel, PDF) ve müşteri teklifi (PDF). Programda fiyat yoktur: TEDAŞ kitabı ücretlidir, fiyatlar kullanıcının Excel'inden okunur, tarayıcıda ve yedekte kalır. Poz numarası bilinmeyen kalemde poz boş bırakılır. "Köşk bedeline dahil" seçeneği SEDAŞ birim fiyat tarifine göredir.
- **Hazır şablonlar** (11 tane) ve **Kopyala**. Şablondaki yükler örnektir; değiştirilene kadar kontrollerde uyarı durur.
- **Çok trafolu merkez**: en çok 3 trafo. Her trafo kendi gücü, yükü ve AG panosuyla hesaplanır; YG tarafı toplam akıma göredir. Yerleşim Tip-2 (2H + 2T) düzenindedir.
- **Dağıtım merkezi (DM / KÖK)**: trafosuz merkez, 5 pafta. Kesicisiz fider ve eksik gerilim trafosu uyarılır.
- **Tip-3 köşk** (gaz yalıtımlı, dışarıdan işletilen) ve Tip-2H/A-D, TEDAŞ-MLZ/2020-069 EK-1B ve EK-1C ölçüleriyle.
