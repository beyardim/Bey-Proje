# v252: 29 Aralık gece çalışması (kullanıcı hepsini onayladı)

Gece dalından (`gece/raporlar/2026-12-29.md`):
- **Lamba hatları:** aydınlatma linyesi en az kestiği şeritte. Kitap planında lamba hattı kesişmesi 8 → 4.
- **Daire tesisatını kur:** olağan sonuç çok kesişiyorsa altı ayrı başlangıç denenir. `v200_alti_oda` 8 → 3 linye kesişmesi.
- **10 uydurma plan** (`altin/uydurma_uret.py`, `gece/uydurma_dene.js`): önerilen pano köşeye sığar, kapısız küçük boşluğa armatür konmaz, sembolün yanında boş uç kalmaz.
- **Ticarethane tesisatını kur:** dükkân ve ofise armatür, genel priz, kasa ve tabela çıkışı. Priz sayısı ve güçler öneridir.
- **Deneme bulguları:** akım kontrolü (AT) kutusu gerçek ana sigortayı yazar; şantiye ve AG hattında uygun olmayan hesap indirmeden önce söylenir; giriş sigortası direkt sayaç sınırını aşınca X5; avize gücü planda ve tabloda aynı.
- **Önceki planla karşılaştır** (fikir): aynı daireye yenilenen çizim yüklenince eklenen, kalkan, taşınan semboller Denetim'de listelenir.

Onayda eklenen (gece karar bekleyen iki bulgu):
- **Daire panosu girişi yük akımından küçük olmaz** (I_B ≤ I_n, TS HD 60364-4-43 md. 433.1). Otomatik sayaç önü sigortası bu yüzden pano girişinden bir kademe büyük seçilir (EİTY md. 18); gerekirse kolon kesiti ve ana sigorta da büyür. Örnek: villada 50 › 32 › 25 › 16 yerine 63 › 40 › 32 › 16, kolon 6 yerine 10 mm². Elle girilen sigorta değişmez; küçükse seçicilik denetimi nedenini yazar. Mevcut abonelerin değerine dokunulmaz.
- **Şantiyede topraklama iletkeni** besleme kesitine göre (HD 60364-5-54 Çizelge 54.2: S ≤ 16 → S, 16–35 → 16, > 35 → S/2), en az 6 mm². Elle değiştirilebilir, küçükse uyarır.
- Altın çıktıda 02 ve 03 numaralı örnekler bu kural yüzünden yenilendi.
