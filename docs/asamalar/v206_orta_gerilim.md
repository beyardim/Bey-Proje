# v206: Orta Gerilim bölümü

- Ana ekrana üçüncü kart: Orta Gerilim. Sayfa `#ogSayfa`, arayüz `app/85_og.js`, hesap `og.js` (DOM'suz).
- Hesap: trafo gücü, anma akımları, OG sigortası, ayırıcı/parafudr, OG kablosu (kısa devre), AG kısa devre (IEC 60909), ana şalter, bara, akım trafosu, trafo-pano kablosu, sabit kondansatör, koruma/işletme topraklaması (UE - UTp), malzeme listesi, tek hat şeması. PDF ve DXF.
- Her satır kaynağını ya da işlemini taşır. Kaynağı bulunamayan değerler "varsayım" etiketiyle görünür: 400 kVA (15 kV ve altında 250 kVA) üstü OG sigortası (2 x In ön seçim), 250 kVA üstü sabit kondansatör (%2), 500 MVA.
- Kontrol örnekleri: MEGEP 310 kW -> 400 kVA; İTÜ örnek 22 (RE = 2 ohm -> 995 A, 1,99 kV).
- Kapsam dışı: direk mekanik hesabı, havai hat, köşk yerleşim ve topraklama planı, OG ölçü hücresi, koruma rölesi ayarı.
- Kayıtlar `localStorage: bey_og_v1`; proje kayıtlarına dokunmaz, yalnız o tarayıcıda durur.
- GitHub sayfasında dosya indirme artık çalışır (tarayıcı indirmesi).

## TEDAŞ şartname sayfası taraması (24.12.2026)
Kaynak: tedas.gov.tr Şartnameler sayfası (88 malzeme şartnamesi + proje kılavuzları). Uygulananlar:
- 99-032.E: Yzn11 yalnız 100 kVA'ya kadar, 160 kVA ve üstü Dyn11; uk 36 kV'ta %4,5 (<= 630 kVA), %6 üstü; 1000-1600 kVA kayıpları.
- 017.02.96-24 (01.01.2027'den itibaren zorunlu): ayırıcı en az 630 A, 16/25 kA 1 s (400 A yok).
- 96-019.B: parafudr Ur/Uc nötr durumuna göre; 10 kA DH.
- 006.04.03-26 (Kasım 2026; 01.01.2028'den itibaren zorunlu, eski sürüm o tarihe kadar geçerli): çıkış sayıları, Tip 1+2 AG parafudr.
- 96-004.B: şalter dizisi, Icu 50/65 kA, ayar aralıkları. 2004-045.A: akım trafosu.
- 2020-069: köşkte trafo-pano kablosu (Tablo 6), PDB ve topraklama kesitleri (EK-2). 96-018.B: OG kablo kesit/siper. 2004-048: L 65x65x7 kazık, 30x3 şerit.
- OG sigorta tablosu hiçbir TEDAŞ şartnamesinde yok; 99-024.B, 2006-002.D ve 95-007.E bunu imalatçının cetveline bırakıyor.
AG tarafı: sayaç şartnamesinin 2026 sürümünde (062.04.17-26) azami üç faz ölçü 200x280 mm, pano çizimi değişmedi. calc.js uk = %4 bırakıldı (en büyük kısa devre için güvenli taraf).
Okunamayan: proje hazırlama teknik kılavuzları ve şartnameleri (rar, 2014), tip projeler.

İkinci tarama: kuru tip ve genleşme depolu trafo seçeneği (99-031.B, 95-012.F), köşkte kesici + röle koruması (95-008.B, 96-027.D, 96-010.B), DSYA kablo aralıkları (2002-042.B), 2006-052.B ile köşk kablo tablosu doğrulaması.
Okunan madde no: 1.2, 1.3, 1.5, 1.7, 1.8, 1.9, 1.11, 1.12, 1.13, 1.15, 1.16, 1.19, 1.20, 1.21, 1.26, 1.30, 1.32, 1.33, 1.34, 1.35, 1.38, 1.39, 1.41, 1.42, 1.44, 1.47, 1.48, 1.49, 1.50, 1.51, 1.58, 1.61.1 (ilk bölüm), 1.70, 1.77, 1.80 (ilk bölüm). Kalanlar sırada.

Proje onay usulü (TEDAŞ 2016/1, 62 sayfa) okundu ve işlendi: md. 5.4 dosya listesi, md. 7.2/7 trafo koruma hücresi kuralı, Form-13 malzeme kodları, Form-16 sembolleri (yük ayırıcı, sigorta, trafo), etiket gücü üzerinden kompanzasyon, faz-toprak kısa devresi, kablo güç kaybı. Kazık boyu 2 m, 4 m ara, en az 50 cm derinlik: T-15 trafo direği çizimi.
