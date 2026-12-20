# v191: BEY proje kapağı

- Kullanıcının BEY_Proje_Kapak.html / Ornek_Kapak.pdf düzeni uygulamaya alındı: `sema.js` `kapakBey(P, M, R)` (API: `TuelsanSema.kapak`), A4 dikey, sol 20 mm cilt payı, vektör (PDF/SVG).
- Onay dosyasının ilk sayfası artık bu kapak; Çıktılar > Onay dosyası kartında "Yalnız kapak" düğmesi (`kapakPdf`).
- Müellif > "Kapak düzeni": BEY kapağı (varsayılan) / SEDAŞ antet düzeni (eski). Pafta antedi değişmedi.
- Kapağa giden değerler: firma kısa adı, proje başlığı, ünvan + müellif, firma unvanı · adres, telefon/e-posta; oda sicil, SMM, büro tescil (yeni alan `M.buroTescil`), dağıtım şirketi no, diploma ve vergi (doluysa sütun); yapı sahibi, tesisat no, kullanım amacı; il, ilçe, belediye (yeni `bilgi.belediye`; ilçeyle aynıysa birleşik), mahalle, cadde/sokak, kapı, pafta, ada, parsel; yapı sınıfı, kat, BB, inşaat alanı, mevcut abone, eski/ilave kurulu güç, eş zamanlılık (= toplam talep / toplam kurulu), ana besleme kesiti, sayaç sayıları (mono/tri/kombi/X5, icmal sayaç tipinden), toplam talep ve kurulu güç; çizen, proje no (doluysa), ölçek vaziyet/plan (yeni alanlar, boşsa 1/200 ve 1/50), tarih (+ REV), pafta harfi.
- Onay kutuları sabit: EMO, Belediye, Yapı denetim, Tesisatçı/Ensilatör + dağıtım şirketi onayı.
- cizPdf: `C` elemanı `f: true` ile dolu daire (logo).
- Test: test_kapak.js (13).
