# v179 — Aşama 4 — elektriksel bağlantı: T bağlantısı, cihaz / pano bağlantısı, linye özellikleri, bağlantı kontrolü

- Linye ataması (`linyeAta`): no (çakışma engellenir, otomatik = en büyük + 1, silinen numara varsayılan olarak yeniden kullanılmaz), ad, tür, pano, faz, kablo, kesit, koruma, açıklama, renk (yalnız görsel).
- T bağlantısı (`tBaglanti`): düğüm + dal; dal ana linyenin numarasını devralır, ana hattın kimliği ve geometrisi korunur, dal boyu ayrı ölçülür; dalı kopar / uzat / kısalt / sil; ana hat ucunda T kurulamaz.
- Cihaz / pano bağlantısı (`baglanti`): priz, anahtar, armatür ve pano bağlantı noktalarına; bir linyeye çok cihaz; cihaz başka linyedeyse hattın linyesine alınır ve bildirilir; bağlantı noktasının merkez olması gerekmez.
- Geometri ile elektrik ayrı: kesişen hatlar bağlı sayılmaz (test: iki hat kesişir, düğüm ve bağ yok; aynı linyeye atanırsa "ayrı bileşen" uyarısı).
- `kontrol`: bağlanmamış priz / armatür / anahtar, panoya ulaşmayan linye, kopuk parça, aynı cihaz birden çok hatta, boşta düğüm, tanımsız çizim. Denetim sekmesinde "ÇİZİM BAĞLANTISI".
