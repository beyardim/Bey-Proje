# Tesisat planı CAD — kullanım talimatı

1. **Plan açma:** Tesisat planı sekmesi → "Boş plan" ya da "DXF'ten plan" (mimari altlık) → katmanları seçin → "Planı ekle".
2. **Pano:** Pano aracı → tıklayın (duvara yaslanmaz). Seç ile panoya tıklayın; panelde x, y, açı, ad, "Panoyu kopyala".
3. **Semboller:** Sembol gruplarından seçip yerleştirin; duvara hizalama mevcut davranışıyla çalışır.
4. **Linye çiz:** köşelere tıklayın. Enter / çift tık / sağ tık = bitir, Esc = iptal, Backspace = son nokta. Alttaki Giriş kutusu: `2,5` uzunluk, `2,5<45` uzunluk<açı, `@1,2` göreli. F3 OSNAP, ORTHO/POLAR düğmeleri durum çubuğunda.
5. **OFFSET:** hattı seçin (Shift ile çoklu) → mesafe (varsayılan 50 mm) → sağ / sol / iki taraf → kopya adedi → önizleme → Uygula. Geri almak tek adımdır.
6. **Düzenleme:** GRIP (köşe sürükle, ortadaki üçgenle köşe ekle, Delete ile köşe sil), MOVE, COPY, JOIN, TRIM, EXTEND, BREAK, STRETCH, DELETE. Komut satırı her adımı söyler.
7. **Elektrik tanımı:** hattı seçin → panelde linye numarası, tür, pano, faz, kablo, kesit, koruma. Çizim ile elektrik ayrıdır; tanımlanmayan hat yalnız geometridir.
8. **Bağlantı:** Bağlantı aracı → hat köşesi → priz / anahtar / armatür / pano noktası. Dal için T bağlantısı.
9. **Kontrol:** Denetim sekmesi → "ÇİZİM BAĞLANTISI": bağlanmamış cihaz, panoya ulaşmayan linye, kopuk parça, çift bağlı cihaz, boşta düğüm.
10. **Hesap:** hat değişince uzunluk, metraj ve gerilim düşümü kendiliğinden yenilenir. Geometrik uzunluk ile malzeme uzunluğu ayrı gösterilir.
11. **Serbest çizim (v184):** "Serbest çizim ▾" menüsü: çizgi, daire, yay, yazı, ölçü, tarama, blok. Hesaba girmez; DXF'e yazılır. AutoCAD'de değiştirip "DXF'ten al" ile geri alabilirsiniz (ankraj sayesinde konum korunur).
12. **Çıktı:** DXF (katmanlar ve renkler korunur) ve PDF pafta düğmeleri.
