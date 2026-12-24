# v207: OG proje çizim otomasyonu
Orta Gerilim sayfası artık yalnız hesap değil, TEDAŞ antetli A3 pafta takımı üretir (DXF + PDF): vaziyet, YG tek hat ve primer teçhizat listesi, AG tek hat, köşk yerleşim ya da direk montaj, topraklama, kablo kanalı.
- `ogpafta.js`: çizim motoru (DOM'suz). `app/85_og.js`: form, önizleme, parsel yükleme, plana tıklayarak yerleştirme, çıktı.
- Hesaba eklenenler: indirici merkezden kısa devre zinciri, onaylı projedeki sigorta tablosu, sabit kondansatör %4, tip/hesap kazık düzeni, elle OG kesiti.
- Bilinen sınırlar: teçhizat ölçüleri temsilî; direk mekanik (statik) hesabı, seçicilik hesabı ve poz fiyatlı keşif yok. Müşteri çizimleri depoda değildir.
