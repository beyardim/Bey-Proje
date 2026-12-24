# v205: şarj istasyonu sayaç çıkışındaki baralı panodan (24.12.2026)
SEDAŞ ret yazısı: şarj istasyonu talepleri sayaç çıkışına tesis edilecek baralı pano ile karşılanmalı, daire panosundan çıkış alınmamalı.
- calc.js `aboneHesapla`: şarj linyesi (`h.barali`) ve bütün yükü şarj olan alt pano (`al.barali`) baralı panoya geçer; `r.barali`, `r.daire`, yalnız şarj abonesinde `r.baraliTek`.
- Sayaç, sayaç önü sigortası ve akım toplam güçle; kolon ΔU daire yüküyle (`o.kolonTalep`); şarj hattı ΔU ayrı (`o.sarjYol`, `o.sarjDu`). Kolon kesiti sayaç önü sigortasına göre kalır; bu yüzden baradan çıkan daire kolonuna ayrıca sigorta konmaz.
- Karışık alt pano (şarj + başka yük) KRİTİK uyarı. Seçicilikte şarj çıkışı sayaç önü sigortasından küçük olmalı.
- sema.js: kolon şemasında sayaç üstünde BARALI PANO, `baraliPano()` yükleme tablosu, tek hat, pano ön görünüşü; PDF/Excel yükleme tabloları.
- Bara bölmesi mühürlü alanda, şarj çıkış sigortası mühürlü alanın dışında (müellif isteği, 24.12.2026).
