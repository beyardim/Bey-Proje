# v196: topraklama iletkeni, il/ilçe listesi, GitHub düzeni (20.12.2026)

- Ana topraklama iletkeni artık sabit 16 mm² değil. Boş bırakılırsa ana besleme (yoksa en büyük kolon) faz kesitinden hesaplanır: ≤35 mm² → 16 mm², >35 mm² → yarısı (standart kademeye yuvarlanır). Dayanak: ETTY Çizelge-8 ve TS HD 60364-5-54 Tablo 54.2; toprağa döşenen iletkende en küçük kesit ETTY Çizelge-4a.
- Yeni ayar "Topraklama iletkeni döşemesi": toprak içinde çıplak bakırda en az 25 mm².
- Kontrol: elle girilen kesit küçükse UYARI (çıplak bakırda 25'in altı KRİTİK). Ana eşpotansiyel iletkeni öneri değeri yeni kesitten (½, en az 6, en çok 25).
- Pafta > Hesaplar sayfasında gösterilecekler: Gerilim düşümü ve Akım kontrolü gruplarına "Tümünü seç / Seçimi kaldır".
- İl ve ilçe açılır liste: 81 il, 973 ilçe (il_ilce.js; kaynak turkey-neighbourhoods 4.0.3 verisi, MIT). İl değişince ilçe listesi yenilenir; listede olmayan eski değer "(listede yok)" olarak korunur. Proje, şantiye ve AG sekmelerinde.
- GitHub: build.py index.html de üretir (GitHub Pages), README.md ve .gitignore eklendi; testlerdeki gerçek müşteri adları ve adresleri örnek verilerle değiştirildi.
