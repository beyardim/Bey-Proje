# app/ — arayüz katmanı

Bu dosyalar derlemede (build.py) dosya adı sırasıyla art arda eklenip **tek bir IIFE** oluşturur; ortak kapsam (S, H, $, esc, alan, toast…) 00_cekirdek.js içinde tanımlıdır. Bu yüzden tek başına çalıştırılamazlar; her dosya bir sekme / iş alanının arayüz kodudur.

| Dosya | İçerik |
|---|---|
| 00_cekirdek.js | Çekirdek: IIFE başı, uygulama durumu (S), yardımcılar, depolama (claude.ai veritabanı / localStorage), hesapla(), form parçaları |
| 10_proje.js | Proje sekmesi, önceki projelerden öneri, proje bedeli (EMO) |
| 20_aboneler.js | Bina sihirbazı, AutoCAD planından aktarma, aboneler ve yükleme tabloları, tekrarlı katlar |
| 30_icmal_kontrol_takip.js | İcmal, kontrol listesi, rehber, başvuru takibi, proje kütüphanesi, revizyon karşılaştırması, teslim öncesi kontrol |
| 40_hesaplar.js | Hesaplar sekmesi: hesap föyü, malzeme listesi, jeneratör/UPS, yıldırım, aydınlatma |
| 50_sema_zayif.js | Kolon şeması ve zayıf akım sekmeleri |
| 61_tesisat_cad.js | Tesisat planı manuel linye çizimi, OFFSET, OSNAP, GRIP, T ve cihaz bağlantısı arayüzü (veri / hesap: ../tesisat_cad.js) |
| 60_tesisat_plani.js | Tesisat planı: mimari DXF, analiz/temizleme, odalar ve aydınlatma, semboller, linyeler, zayıf akım hatları, pafta |
| 68_tasikopya.js | Taşı ve Kopyala: sembolde ve hatta aynı komut (hesap: ../tasikopya.js) |
| 69_klavye.js | Klavye: komut harfleri, Esc, Enter ile yineleme, uzunluğu doğrudan yazma (iki çizim bölümü) |
| 70_ges.js | Çatı GES sekmesi |
| 75_agb.js | AG bağlantı hattı ve şantiye projesi |
| 80_ciktilar.js | Çıktılar: teslim dosyası, pafta, ortak metinler, Word evrakları, SEDAŞ portalı, onay dosyası, Excel'den aktarma |
| 86_komp.js | Kompanzasyon ve Fatura (çekirdek: ../komp.js) |
| 86_prt.js | Yıldırımdan Korunma Projesi: ../paratoner/ sayfasını kendi çerçevesinde açar, projeden bilgi aktarır |
| 89_is.js | İş Takibi: işler, yazılar, takvim (çekirdek: ../is.js). Müşteri bilgisi tutulmaz |
| 90_arayuz.js | Arayüz: ikonlar, çizim önizlemesi, pencere, şablonlar, kalıplar, yedek, geri al/yinele, tema, render ve olay işleyicileri, IIFE sonu |

Saf (DOM'suz, Node'da da çalışan) katmanlar: `kurallar.js` (teknik kurallar), `calc.js` (hesap motoru), `kayit.js` (standart hesap kayıtları), `veri.js` (veri modeli ve göç), `plan.js` / `kat.js` (DXF ve mimari), `sema.js` / `ges.js` (çizim). Ayrıntılı belgeler `docs/` altında: MIMARI.md, VERI_MODELI.md, KURALLAR.md, DXF_DWG.md, PERFORMANS.md, TESTLER.md.
