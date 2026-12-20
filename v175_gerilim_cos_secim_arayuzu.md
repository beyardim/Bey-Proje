# v175 — Hesap gerilimi 230/400 V, cosφ 0,8; seçim paneli sadeleştirildi

Kullanıcı kararı (yönetmelik md. 57 a.3 "U: işletme gerilimi" der, sayı vermez; şebeke anma gerilimi 230/400 V):
- `gerilim.mono` 220 → 230 V, `gerilim.tri` 380 → 400 V, `cos.genel` 0,9 → 0,8.
- Abone cinsi cosφ tablosunda 0,9 olanlar (konut, ticarethane, m.oto, ortak alan, mutfak, diğer) 0,8 oldu; asansör/mekanik zaten 0,8, EV şarj 0,95 kaldı.
- Şantiye projesi yöntemi (örnek paftalardaki 380 V / 220 V) bilinçli olarak değişmedi.
- Etki: tüm akım, sigorta/kesit seçimi ve gerilim düşümü sonuçları; eski projeler aynen açılır, sonuçlar yeni varsayılanlarla hesaplanır (projede U1/U3/cos elle girilmişse o geçerli).
- Testler: test_kural BILINCLI listesine eklendi; Seçicilik NT-1/NT-2 beklentisi 16 → 20 A (0,8 cosφ ile 1800 W priz hattı).
Pafta sekmesindeki "Hesaplar sayfasında gösterilecekler" paneli: yuvarlak seçenekler, tek satır, "Otomatiğe dön" düğmesi.
Test: test_kural 549/549, test_dogrulama 88/88; tam takım v175_test_ciktisi.txt.
