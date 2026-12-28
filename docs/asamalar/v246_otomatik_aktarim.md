# v246: çizim yükleme tablosuna kendiliğinden geçer (28.12.2026, kullanıcı isteği)
- Abonenin tablosu boşsa ya da yalnız hazır örnek satırlar varsa plandaki linyeler ilk linyelemede tabloya ve icmale geçer, sonra her değişiklikte güncellenir.
- Tabloda elle girilmiş satır varsa sorulmadan değişmez: çizimin üstündeki satırda uyarı ve "Yükleme tablosuna aktar" düğmesi çıkar. Bir kez basılınca sonrası kendiliğindendir.
- Projede abone yoksa söylenir; aynı düğme aboneyi ekler ve aktarır.
- Aynı aboneye bağlı ikinci planın ilk aktarımı birinci planın satırlarını silmez.
- "Plan değişince otomatik aktar" kutusu kapatılırsa kapalı kalır (`pl.otoAktar === false`).
- Anahtar çizimi priz gibi (kullanıcı kararı): kendi linyesinde kırmızı nokta, oradan anahtara kırmızı sap. Lamba hattı sapın üstünü boyamaz; sapın üstünden geçen öbür linyelerde kemer çizilmez.
