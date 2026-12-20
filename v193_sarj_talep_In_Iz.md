# v193: EV şarj talebi, akım kontrolünde In ≤ Iz, "SK" tekrarı

Bir güç artışı paftası (müşteri adı gizlendi) incelemesinden.
- calc.js aboneHesapla: elektrikli araç şarj ünitesi (TUR 'Şarj', ana pano ve alt panolar) konut 60/40 ya da cins katsayısına girmez, eş zamanlılık 1,00 ile eklenir (TS HD 60364-7-722, yük yönetimi yoksa). `r.sarjKurulu`, `al.sarjKurulu`. Alt pano besleme hattı ΔU gücü de aynı kuralla (örnekte 10,40 kW → 22 kW).
  Örnek: 9.860 W ev yükü + 22 kW şarj: talep 14.344 W → 27.544 W.
- Hesap paftası "Kurulu güç ve talep" bölümüne ve talep tablosu notuna şarj açıklaması; İcmal sekmesi notu.
- Pafta akım kontrolü: Ib ≤ In ≤ Iz denetlenir; sigorta Iz'den büyükse "UYGUN DEĞİL" (önceden yalnız Ib ≤ Iz).
- Adres bloğu: "476.SK" gibi noktasız kısaltmada "Sokak" eklenmez (sk\b, cd\b).
- Test: test_v193.js (10).
