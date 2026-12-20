# v177 — Aşama 2 — CAD yardımcıları: OSNAP (9 tür), ORTHO/POLAR, sayısal giriş, durum çubuğu

- OSNAP (`yakala`): sembol bağlantısı, pano bağlantısı, düğüm, uç, kesişim, orta, merkez, dik, en yakın, isteğe bağlı mimari uç; öncelik sırası sabit, türler tek tek açılıp kapanır, birden çoğu aynı anda açık olabilir, işaret şekli türe göre (kare, üçgen, X, daire…) ve etiket yazılır. OSNAP yalnız konum yakalar; bağ kurmaz (test: "yakalama elektriksel bağlantı kurmaz").
- ORTHO / POLAR (`kisitla`): 0/45/90/135/180/225/270/315 ve kullanıcı açıları (durum çubuğunda virgüllü liste); ORTHO önce, sonra POLAR, yakalanmazsa serbest; yakalanan açı ve uzunluk imleçte. F3 / F8 / F10.
- Sayısal giriş (`girdiCoz`): `2,5`, `2,5<45`, `@dx,dy`; geçersiz girdi reddedilir.
- Durum çubuğu: komut ipucu, x/y, Δ, açı, yakalama adı, OSNAP/ORTHO/POLAR, OSNAP türleri, POLAR açıları, OFFSET varsayılanı (mm), sayısal giriş, birim (m).
Test: test_cad.js "OSNAP" ve "ORTHO / POLAR / sayısal giriş" blokları; cadapp.js fare akışı.
