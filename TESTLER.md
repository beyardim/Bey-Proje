# BEY PROJE — Testler

## Çalıştırma (v133+)

```
npm install                    # Playwright ve testlerin kullandığı PDF / Excel kütüphanelerinin yerel kopyaları (node/)
npx playwright install chromium   # yalnız ilk kez, tarayıcı testleri için
npm test                       # derler, tüm testleri gruplar hâlinde çalıştırır
npm run test:hizli             # tarayıcı testleri olmadan (≈ 10 s)
npm test -- --grup=hesap,veri  # yalnız bu gruplar
npm run test:liste             # grupları ve testleri yaz
```

**Gereken:** Node 18+, Python 3 (derleme için `build.py`).

**Nereden çalışır:**
- Testler kendi klasörlerinde çalışır (her dosyanın ilk satırı `process.chdir(__dirname)`), çalıştırıcı proje kökünü kendi konumundan bulur. Herhangi bir klasörden çalıştırılabilir.
- Boşluk ve Türkçe karakter içeren yolda da denendi ("…/BEY PROJE çalışma/").

**Sonuç:**
- Ekranda grup tablosu ve "Sonuç: N geçti, M kaldı, K atlandı" satırı.
- Ayrıntı `test/sonuc.json`'da.
- Kalan test varsa çıkış kodu 1.

**Gizli veri:**
- Kullanıcının gerçek projeleri (altin/yerel) ve gerçek Excel örneği pakette yoktur.
- Bunlara dayanan adımlar o makinede "ATLANDI …" yazar ve raporda "adım atlandı" olarak görünür. Geçti sayılmaz, saklanmaz.

`bash hepsi.sh` (eski tek komut) da çalışır, aynı testleri sırayla koşar.

## Saf JS (Node, tarayıcı gerekmez)

| Test | Ne denetler |
|---|---|
| test_dogrulama.js | Hesap motoru: elle hesaplanmış örneklerle talep, akım, sigorta, kesit, gerilim düşümü, kısa devre, kompanzasyon, seçicilik zincirleri, asma kat kolon boyu (48); v168: sayaç amperi 5 (80) / 5 (100) / X5 |
| test_bagimsiz.js | test_dogrulama'daki beklenen değerlerin Python ile bağımsız hesabı (altin/bagimsiz.py → bagimsiz_beklenen.json), kalem başına tolerans (39) |
| test_hiz.js | Hızlandırılmış analiz / güzergâh / maliyet önceki yöntemle aynı sonucu veriyor (18) |
| test_depo.js | Sıkıştırma, parçalama, özet, bütünlük, büyük proje (32) |
| test_adlar.js, test_derleme.js | Birleşik kodda ad çakışması yok; derlenmiş HTML'de her betik ve yer imi sözdizimi geçerli, yer tutucu kalmamış |
| test_veri.js | Veri modeli: kalıcı kimlik verme ve çift kimlik düzeltme, v1→v2 göçü, aboneleri yeniden sıralama, tekrarlı kat, kopuk bağ doğrulama, plan linyesi ↔ yükleme satırı; kullanıcının gerçek projeleri göçten sonra aynı icmali verir (26) |
| test_kural.js | Teknik kurallar: zorunlu alanlar, tekillik, profil düşmesi, kullanıcı üstü, tablo kopyası, mevzuat kaynakları, v127 sabitleriyle aynılık; hesap kayıtlarının alanları ve formül = sonuç denetimi (tüm örnek ve gerçek projelerde) |
| test_mimari.js | Mimari: sentetik çizimlerde oda/kapı/pencere/merdiven/asansör/şaft/kolon sayıları, birim tespiti, yanlış başlık notu, ikili DXF = ASCII, DWG uyarısı, kapanmayan oda raporu, düzeltmeler, engel ve tavandan düz güzergâh, önceki sonuçlara göre regresyon (85) |
| test_duzen.js | Proje çizim stili (v137–v142): kapı grafiği, hol, pano önerisi, buat ve anahtar; hol demeti (5 cm, kesişmesiz); odaya giriş ve priz zinciri (duvara 9 cm); buattan armatüre yay (açı, geometri, DXF ARC), tür renkleri ve katmanlar; numara yelpazesi, sırt sırta priz, balkon buatı; zayıf akım demeti; seri priz, oda oda linye, mutfak iki kol, balkon kapısı, avize adedi (v143–v145); metraj: kablo / boru / zayıf hat boyları linye ve zayıf hat sonuçlarıyla aynı, armatür / priz / buat adetleri, yükleme tablosu kesiti (v146); boru çapı, zayıf akım borusu (v147); gizli katmandan oda adı, duvar içinden yürüyen hat (v148); zayıf akım sistem katmanı, profil, virgüllü sayılar (v149). Yerelde kullanıcının elle çizdiği referans projeyle karşılaştırma (altin/yerel_mg, altin/yerel_mg2; pakette yok) (120) |
| duzapp.js | Proje stili arayüzü: stil alanı, Buat ve anahtarları yerleştir, Pano öner, geri al |
| altin/altin.js | **Altın çıktı (golden) regresyonu:** 5 örnek proje (+ yerelde kullanıcının 2 gerçek projesi) için hesap sonucu, zayıf akım, şema, hesap föyü, pafta, şantiye ve AG bağlantı çıktıları kaydedilmiş hâlleriyle 1e-6 hassasiyetle karşılaştırılır (39 çıktı). Bilinçli değişiklikte `node altin/altin.js kaydet`. Anahtar sırası farkı yok sayılır; `YOKSAY=alan1,alan2` belirli alanları dışarıda bırakır. |
| test.js | Eski genel duman testi |

## Tarayıcı (Playwright, Chromium)

Hepsi `t.html`'i açar, CDN isteklerini yerel `node/node_modules`'tan karşılar, indirmeleri `window.__saves`'e toplar, son satırda sayfa hatalarını `hata [...]` olarak yazar; boş liste geçer.

| Test | Akış |
|---|---|
| tasma3.js | 7 ekran genişliğinde (360–1920 px) her sekmede yatay taşma |
| foy, altpdf, altsema | Hesap föyü PDF, alt pano PDF ve şemaları |
| zapp, bapp, bapp2 | Zayıf akım ve birleşik şema |
| hidapp | Hidrofor / eşpotansiyel arayüzü |
| gapp | Çatı GES |
| tpapp | Tesisat planı: DXF, semboller, otomatik linye, aktarım, PDF/DXF/teslim paketi |
| mtapp | Malzeme listesi (v146): plan metrajı panelde (linye kablosu = linye boyları), aktarılan linyede tablodaki kesit, zayıf akım kablo metrajı, hesap kalemleri, birim fiyat → tutar, fiyat tarihi, toplam, CSV sütunları; ortak fiyat listesi, Excel'den yapıştırma, silme, PDF (fiyatsız / fiyatlı), proje paketi (v147); konsol hatası (22) |
| odaapp | Adsız odaya ad, aydınlatma bağlantısı korunur, zayıf akım kolonu aracı (v150) |
| pafapp | Pafta kâğıt boyu ve yön, dikey PDF sayfa boyu (v151) |
| denapp | Tesisat planı denetimi Kontrol sekmesinde (v152) |
| katmapp | Katman yöneticisi: arama, sıralama, tümünü / kategoriyi göster-gizle, yalnız bu, hatırlanan kategoriler; temizleme özeti (v154) |
| cadapp | CAD araçları: ölçü, kutu ile çoklu seçim, grup taşıma, kopyala, hizala, eşit aralık, sil (v155) |
| revapp | Revizyonda tesisat planı farkları, etkilenen paftalar, PDF (v156) |
| dokapp | Doküman kütüphanesi: tarayıcı (IndexedDB) ve hesap deposu (sahte veritabanı) — ekle, tür, indir (bayt bayt aynı), kalıcılık, silme (v157) |
| basapp | SEDAŞ başvuru adımları, belge listesi, portal verisinde isteğe bağlı alanlar (v158) |
| kisaapp | Kütüphane belgeleri pakette, kâğıda sığan plan ölçeği, eski fiyat uyarısı (v159) |
| sadeapp | Sade ekran: Basit / Uzman, kullanılmayan modül sekmeleri, Proje gezinmesi, Kontrol'de katlı uygun maddeler, Çıktılar'da tek ana düğme, tesisat planı araç grupları, ayar çekmecesi ve alt sekmeler (v160–v161) |
| gorapp | Yeni görünüm: kart göstergeleri, bölüm sekme satırı, İcmal'de abone bazında ΔU grafiği (tabloyla aynı değer), Kontrol puan halkası, Basit görünümde ⋯ menüsü ve kapalı İndir çubuğu (v162) |
| otoapp | Otomatik aktarım: ilk aktarımdan önce pasif; kapalıyken tablo değişmez ve uyarı çıkar; açıkken priz ekle / sil tabloya yansır; elle girilen sigorta ve açıklama, elle eklenen satır, satır kimliği korunur; Kontrol uyarısı yok; geri alma plan ve tabloyu birlikte döndürür (v163) |
| sade2app | Sadeleştirme 2: Basit'te abone kA / kolon kablosu / bara fazı gizli, Çoğalt / kalıp menüsü ve çoğaltma, satır düğmeleri, Uzman'da alanlar geri, topraklama ayrıntıları gizli + not, kolon şeması ekrana sığar, Diğer çıktılar katlı ve açık kalır (v164) |
| anaapp | Ana sigorta tipi: Proje'de alan, İcmal TOPLAM satırında Kompakt / C OTOMAT, Kontrol maddesi, geri dönüş (v166) |
| prfapp | Çizim profili ekranı (v149): katman adı DXF'e geçer, varsayılanım / uygula / sıfırla, plan alanı değişince linye tablosu yenilenir (10) |
| m1app | Mimari temizleme |
| zpapp | Plandaki zayıf akım sembolü → kolon şeması |
| aydapp | Odalardan aydınlatma hesabı |
| katapp, katz | Tekrarlı kat |
| kuralapp | Dağıtım şirketi profili, teknik kurallar tablosu ve süzgeç, hesap kayıtları, ikili DXF yükleme, DWG uyarısı |
| mimapp | Yanlış başlıklı çizimde ölçek notu, elle birim değişince uyarı, özel eleman özeti, kapanmayan oda sorunu, Göster, tavandan düz seçeneği |
| rotapp, aydkatapp, yanapp | Elle güzergâh ve alternatif; aydınlatma kataloğu ve yerleştirme; yangın algılama denetimi ve öneriler |
| depoapp | Veritabanı belge sınırı, sürüm geçmişi, çöp kutusu, IndexedDB'ye taşıma |
| yerlesimapp | Tablo sığdırma ve çizim genişliği kararları, sayfa durduktan sonraki ölçümle aynı (2 ekran genişliği) |
| portalapp | SEDAŞ portal yer imi yapay portal sayfasında: önizleme, güven, yalnız onaylananların yazılması |
| riskapp | Kopyayı ayır / geri bağla, asma kat, EMO tarife yılı uyarısı, GES tek faz sınırı |

### Sade ekran sonrası test kuralları (v160–v161)
- Açılır menüdeki (`details.acilir`) düğmeler de gizlidir; aynı kural geçerli (v164: tpYanOner, tpBuat, tpPanoOner, tpHizala, abCogalt, kalipKaydet).
- Menüde ya da gizli sekmede kalan öğelere `p.$eval(sel, e => e.click())` ile tıklanır: araç düğmeleri `[data-act=tpArac][data-a=X]`, `tpDxf` / `tpPdf`, sekmeler `#tabs [data-tab=X]`.
- `tpYeniEkle` sonrası plan ayarları alanı kullanılacaksa `#tpAyar` açılır: `document.querySelector('#tpAyar').open = true`.
- Uzman alan kullanan testler sayfa açılmadan uzman görünüme geçer: `addInitScript(() => localStorage.setItem('bey-gorunum', 'uzman'))`. Bu testler: bapp2, foy, kuralapp, mimapp, prfapp, riskapp, yerlesimapp.

## Node çizim betikleri

villa2, zt, zt2, kt2: çizim üretimi hatasız biter (çıkış kodu 0).

## Karşılaştırma ve ölçüm araçları (test değil)

- `node mimari_rapor.js` → altin/mimari_rapor.md (v127 ve yeni mimari algoritma yan yana); `kaydet` ile regresyon beklentisi.
- `node mimari_ciz.js <dxf> <çıktı.html>` → analiz görseli (duvar, açıklık, oda, özel eleman, sorun).
- `node perfapp.js [dxf]` → büyük mimaride adım süreleri ve en çok zaman alan fonksiyonlar (CDP profili); `PERF_HTML=<derleme>` ile önceki sürümle karşılaştırma (v132).
- `node perf.js` → büyük projede sekme geçiş ve giriş süreleri; `node prof.js zayif,pafta` → CPU profili.
- `python3 altin/dxf_uret.py` → sentetik test çizimleri.

- `node test_cad.js` → tesisat planı manuel CAD katmanı: pano, polyline, OFFSET (5 cm ×3, 3 cm, toplu), GRIP, OSNAP, ORTHO/POLAR, T bağlantısı, cihaz bağlantısı, metraj + ΔU, geri alma, kayıt, DXF katmanları, bağlantı kontrolü.
- `node tpcadapp.js` → aynısının tarayıcıdaki fare akışı (playwright).
- `node test_agbcad.js` → AG vaziyet planı CAD geometrisi (saf modül, 46 kontrol); `node tpagbcad.js` → AG ekranında komutların fare + klavye akışı (22 kontrol).
- `node tpcadek.js` → v182 eklerinin tarayıcı akışı: yay, toplu bağlantı, aralıklı yerleştirme, stil kopyala, toplu özellik, bağlantı noktası, otomatik T, katman kilit / izole, renk profili.

- v184: test_serbest.js (sayaç, 100) ve tpserbest.js (tarayıcı, 40) — serbest çizim ve DXF geri okuma
