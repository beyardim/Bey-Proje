# v173 — Sayaç önü sigorta kesme kapasitesi tabanı 10 kA

Önceden ≤ 32 A sigorta için 6 kA (piyasa varsayımı) alınıyordu. İç Tesisler Yön. md. 52/d-viii (kolon kesicileri ≥ 10 kA) uyarınca ≤ 40 A için taban 10 kA oldu.
Kural: `ka.sayac.taban` = 10 (kurallar.js). Hesap Ik daha büyükse ona göre yükselir; elle girilen kA değişmez.
Etki: icmal kA değerleri ve şema etiketleri; hesap motoru tek (kesmeKA).
Test: test_dogrulama 85/85, test_kural 549/549, golden yeniden kaydedildi (fark: kA ve etiket konumu). Tam takım: v173_test_ciktisi.txt.
