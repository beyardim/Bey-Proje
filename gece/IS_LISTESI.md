# Gece iş listesi

Üstteki önce yapılır; süre yettiği kadar sırayla inilir. Kullanıcı istediği satırı ekler, çıkarır, yerini değiştirir. Biten iş onaydan sonra silinir.

İlk altı iş çizim denemesinden çıktı, kullanıcı 29 Aralık'ta hepsini onayladı. "Pano" ile ofis panosu veritabanı kastedilir (`acad` koleksiyonu). Yeni düğme eklemek yerine var olan yere yerleştir.

1. **Geri al:** her sembol koyma, taşıma ve silme ayrı geri alınsın. Bugün 1 saniye arayla konan 4 priz tek Ctrl+Z ile siliniyor, yakınlaştırma da başa dönüyor; görünüm korunsun, Yinele de aynı çalışsın.
2. **Taşı ve Kopyala:** taşınan prizin hattı düzgün otursun (bugün çarpık kalıyor), kopyalanan priz duvarın öbür yanına düşmesin. Taşı ve Kopyala sembolde ve hatta aynı çalışsın: taban noktası, hedef; Kopyala art arda kopya koysun, Esc bitirsin. Ayrıntı ve sınama adımları: panoda `acad/20261229-04`.
3. **Pano paneli ve durum kartı** planın üstünden çekilsin; çizim sürerken altındaki tıklamayı yutmasın, kartın düğmesi yanlışlıkla sayfa değiştirmesin.
4. **Benzerini seç, seçilenlerin türünü ve gücünü değiştir:** sembol paneline yerleşsin; yer, yön, linye ve hat bağı korunsun, linye kuralı bozulacaksa program söylesin. Ayrıntı: `acad/20261229-05`, `-06`.
5. **Klavye:** Esc aracı kapatsın, Enter son komutu yinelesin, komut harfleri (L, M, CO, O, TR, EX, E, DI, Z), uzunluğu kutuya tıklamadan yazma; sağ tuşla kaydırmak çizilen hattı bitirmesin. AG hat çizimindeki tek harfli kısayollarla (Z, K, C, U) çakışmayı çöz. Ayrıntı: `acad/20261229-01`, `-02`, `-03`.
6. **Telefon:** sayfa telefon genişliğinde açılsın (viewport satırı); bütün bölümlerde yatay kaydırma olmadığını 360 ve 390 pikselde ölç.
7. **Hatlar, kalan eksikler:** `uzun_koridor` planında hatlar koridorun sonuna gidip dönüyor; ofiste hat demeti açık ofisin kapısından geçiyor. Planlar: `altin/uydurma`, ölçü: `node gece/uydurma_dene.js`.
8. **Bekleme süresi:** "Daire tesisatını kur" çok kesişen planda 12–14 sn, "Ticarethane tesisatını kur" ofiste 30–45 sn sürüyor ve ekran bekliyor; sonucu bozmadan kısalt.
9. **Kesişmeler:** `kitap_sekil_2_17` planında 4, `villa_adli` planında 2 lamba kesişmesi; "Daire tesisatını kur" sonrası `v200_alti_oda` planında 3 linye kesişmesi kaldı. Denenen yollar: `gece/raporlar/2026-12-27.md`, `2026-12-28.md`, `2026-12-29.md`; yineleme.
