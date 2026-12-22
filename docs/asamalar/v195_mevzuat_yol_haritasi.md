# v195: mevzuat kontrol raporu yol haritası (16 madde), kofre, AG bağlantı hattı şartname denetimi

Kaynak: "Bey Proje örnek projeleri: mevzuata göre proje kontrol raporu" (19.12.2026).

1. ΔU (EİTY md. 57 a.3): kolon kesiti kolon + linye toplamı %1,5 (motor %3) olacak şekilde seçilir (`kolonHedef`); linyeler kolona %0,7'den az pay bırakırsa önce sınırı belirleyen linye 2,5 → 4 → 6 → 10 → 16 mm² büyütülür. Kümülatif aşım KRİTİK. Dört örnek projede toplam ΔU ≤ %1,5.
2. Seçicilik (md. 18): eşit kademe de KRİTİK; otomatik sayaç önü sigortası yük akımı, en büyük linye sigortasından iki kademe ve alt pano beslemesinden bir kademe büyük (`sayacSigortaOto`).
3. Monofaze sınırı 5 kW talep (md. 22, kullanıcı teyidi). Alt pano beslemesi için ayrı `altMonoSinir` (9 kW, şablon). Elle monofaze > 5 kW KRİTİK.
4. Kısa devre: Ik3/trafo girilmezse KRİTİK (Proje Haz. Yön. md. 10 c-1); hesap paftasına KISA DEVRE HESABI bloğu.
5. Topraklama: Re hesaplanmamışsa KRİTİK (md. 10 c-5).
6. Sorti: tek fazlı linyede > 7 priz / > 9 aydınlatma KRİTİK (md. 52 d-xiii).
7. Abone kartına kullanım alanı (m²); konutta < 2 aydınlatma linyesi ve < 12 W/m² KRİTİK (md. 52 d-xi). Müstakil linye eksikliği KRİTİK (md. 52 c-viii).
8. Tesisat planından oda başına priz sayısı (salon > 20 m² ve mutfak 2, oda ve banyo 1; md. 52 c-viii).
9. Kapak / pafta antedi: AŞAMA ve KONTROL EDEN (Proje Haz. Yön. md. 11).
10. Hesap paftasına KAÇAK AKIM KORUMA CETVELİ (ana 300 mA yangın, sayaç kolonu 30 mA hayat, şarj Tip B / A + 6 mA DC).
11. Ticarethane aydınlatma hesabı yoksa KRİTİK.
12. Kolon Iz düzeltmesi: ortam sıcaklığı (B.52.14) × gruplama (B.52.17), Proje > ayarlar.
13. Kontrol sekmesinde "mevzuata bağlanmamış kabuller" listesi.
14. Şantiye: dokunma gerilimi UL 50 / 25 V seçimi.
15. 2028 Bina Yangın Yönetmeliği: şarj acil kesme butonu ve 30,50 m üstü konutta yangın algılama uyarıları.
16. kurallar.js `MEVZUAT` (denetim tarihi, mevzuat sürümleri) Kontrol sekmesinde.

Kofre: Proje > ana besleme "Kofre: Var", kofre NH sigortası (oto: ana × 1,6 kademe); kolon şemasında şebeke ile ana sigorta arasında; tek sayaçta ve seçici değilse KRİTİK.

AG bağlantı hattı (EKAT Yön. md. 46, 58): yeraltı döşeme koşulları, taşıt yolu geçişi (boru, ≥ 1 m) seçeneği ve paftaya notu, havai hat yerden yükseklik denetimi; talep yokken ΔU "UYGUNDUR" yazılmaz; kesme kapasitesi etiketi düzeltildi. Şablondaki kanal detayı (80 cm, 10 cm kum, tuğla, ikaz bandı) md. 58 ile uyumlu.

Testler: test_v195.js (28); test_dogrulama, test_kural, test_ga_pafta, test_cad beklentileri yeni kurallara göre güncellendi.
