# v194: Nya kolon hattı akım taşıma kapasitesi

- Hata: kolon hattı Nya (boruda tek damarlı) iken Iz olarak Vatan NYY 3-4 damarlı "havada" değerleri kullanılıyordu (4x6 → 43 A, 4x10 → 59 A).
- Düzeltme: kablo tipi Nya/NYAF ise Iz = DIN VDE 0298-4 Tablo 3 / TS HD 60364-5-52 Çizelge B.52.4, döşeme B1 (boru içinde tek damarlı), PVC 70 °C, 30 °C ortam:
  6: 41/36 · 10: 57/50 · 16: 76/68 · 25: 101/89 · 35: 125/110 · 50: 151/134 · 70: 192/171 · 95: 232/207 · 120: 269/239 (2 yüklü / 3 yüklü iletken).
  Kesit seçimi (sigortaya göre) ve mevcut abone kontrolü de aynı tabloyu kullanır. Diğer kablolar (NYY, N2XH …) değişmedi; ana besleme Vatan NYY toprakta.
- Kablo kesiti tablosu notu: "4x10 Nya boruda 50 A (B1)".
- kurallar.js: `kablo.iz.nya`. Test: test_v193.js (13).
