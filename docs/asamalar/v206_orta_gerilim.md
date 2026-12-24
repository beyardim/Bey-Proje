# v206: Orta Gerilim bölümü

- Ana ekrana üçüncü kart: Orta Gerilim. Sayfa `#ogSayfa`, arayüz `app/85_og.js`, hesap `og.js` (DOM'suz).
- Hesap: trafo gücü, anma akımları, OG sigortası, ayırıcı/parafudr, OG kablosu (kısa devre), AG kısa devre (IEC 60909), ana şalter, bara, akım trafosu, trafo-pano kablosu, sabit kondansatör, koruma/işletme topraklaması (UE - UTp), malzeme listesi, tek hat şeması. PDF ve DXF.
- Her satır kaynağını ya da işlemini taşır. Kaynağı bulunamayan değerler "varsayım" etiketiyle görünür: bağlantı grubu, 400 kVA (15 kV ve altında 250 kVA) üstü OG sigortası (2 x In ön seçim), 250 kVA üstü sabit kondansatör (%2), 500 MVA.
- Kontrol örnekleri: MEGEP 310 kW -> 400 kVA; İTÜ örnek 22 (RE = 2 ohm -> 995 A, 1,99 kV).
- Kapsam dışı: direk mekanik hesabı, havai hat, köşk yerleşim ve topraklama planı, OG ölçü hücresi, koruma rölesi ayarı.
- Kayıtlar `localStorage: bey_og_v1`; proje kayıtlarına dokunmaz, yalnız o tarayıcıda durur.
- GitHub sayfasında dosya indirme artık çalışır (tarayıcı indirmesi).
