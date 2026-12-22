# v174 — Hesaplar sayfasında hesap seçimi

Önceden: gerilim düşümü bloğu en yüksek kümülatif düşümlü 2 aboneyi, akım kontrolü en yüksek akımlı 2 aboneyi + AT'yi otomatik gösteriyordu.
Şimdi: Pafta sekmesi > "Hesaplar sayfasında gösterilecekler" onay kutuları (`P.pafta.hesapGD`, `P.pafta.hesapAkim`). Hiçbiri seçili değilse eski otomatik davranış (eski projeler aynen açılır).
Hesap motoru değişmedi; yalnız çizilecek bloklar seçiliyor. U (220/380 V) ve cosφ (0,9) ayarları değişmedi.
Test: test_dogrulama 88/88; tam takım v174_test_ciktisi.txt.
