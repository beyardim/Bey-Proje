# v180 — Aşama 5 — hesap ve metraj: linyeler() entegrasyonu, ΔU boyu, kablo metrajı, paralel kablo, DXF / PDF katmanları

- `linyeOlcu`: gerçek polyline toplamı, dallar ayrı, cihaza panodan graf mesafesi (Dijkstra), bileşen sayısı, panoya bağlılık; kat geçişi, montaj payı ve paralel kablo ayrı alanlar.
- kat.js `linyeler()`: elle çizilmiş hatlı linye otomatik güzergâh yerine bu ölçüyü kullanır; `dokum.manuel` geometrik uzunluğu ayrı taşır. Yeni formül yok: ΔU boyu (`Lu`) mevcut hesapla, yükleme tablosu mesafesi `ceil(Lu)`, gerilim düşümü calc.js'te.
- Köşe, uç, dal ya da bağlantı değişince uzunluk, metraj ve ΔU güncellenir (test: uzun güzergâhta Lu, kablo metrajı ve calc.js ΔU artar; `mesafe = ceil(Lu)`).
- planE: hatlar ELEKTRIK_LINYE (linye rengi), düğüm ve bağlantılar ELEKTRIK_BAGLANTI, ek panolar ELEKTRIK_PANO; ekran, PDF ve DXF aynı eleman akışından. DXF yazıcıyla doğrulandı. `ayar.katmanKapali` üç çıktıya da uygulanır.
