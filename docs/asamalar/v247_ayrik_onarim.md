# v247: hattan ayrık anahtar (28.12.2026)
- Neden: anahtar armatürüne lamba hattıyla bağlıysa program onu "bağlı" sayıyordu; panodan gelen linyeye değip değmediğine bakmıyordu. "Otomatik linyele" ve "Hatları düzenle" bu yüzden bir şey yapmıyordu.
- Şimdi panodan gelen hatta değmeyen her anahtar, priz ve cihaz ayrık sayılır (yalnız vaviyen eşi lamba hattıyla beslenebilir). Çizimin üstünde "Hattan ayrık: n · Bağla" düğmesi çıkar; "Otomatik linyele", "Hatları düzenle" ve Denetim'deki Düzelt de bağlar.
- 3'ten az ayrıkta yalnız eksik parça çekilir. Çoksa eksikleri eklemek ile aydınlatmayı baştan çekmek karşılaştırılır, düzgün olan kalır. Kullanıcının çizdiği anahtar ↔ armatür eşi korunur (`q.anh`).
- Yalnız anahtar ↔ armatür çizilmiş linye, dolmamış aydınlatma linyesine katılır (en çok 9 armatür). Boşta biten hat ucu son bağlantıya kadar kısalır.
