# v178 — Aşama 3 — OFFSET (5 cm varsayılan, ayarlanır), toplu OFFSET, miter köşe, geçerlilik denetimi

- `offsetPoly`: miter köşe (çok dar açıda pah), kendi kendini kesme ve katlanma denetimi; sıfır / negatif mesafe, 180° geri dönüş ve iç köşede aşırı mesafe açıklayıcı hata verir, hatalı çizgi üretmez.
- Mesafe varsayılanı **50 mm** (`ayar.ofsetMm`), merkez çizgiden merkez çizgiye, gerçek koordinat (metre); ekran pikseli ya da ölçekten bağımsız. 30 mm ve her değer girilebilir.
- Sol / sağ / iki taraf, çoklu kopya (her kopya bir öncekinden mesafe kadar), önizleme (`offsetPlan`, hiçbir şey eklemez), onay (`offsetUygula`), iptal. Kopyalar bağımsız geometri, elektriksel kimlik yok.
- Toplu OFFSET: seçili birden çok hat; mevcut hatla üst üste binen sonuç reddedilir, kesişme uyarı üretir ama bağ kurmaz; tek geri alma adımı.
Test: 5 cm ×3 (özgün-L2, L2-L3, L3-L4 = 5 cm, özgün-L4 = 15 cm), 3 cm, toplu, iki taraflı, iç/dış köşe; cadapp.js panelden 3 kopya + UNDO/REDO.
