# v146 — Malzeme listesi (metraj) ve birim fiyat

## A. Yapılan geliştirmeler
1. **Tek malzeme listesi.** İcmal sekmesindeki "Malzeme listesi" artık üç kaynağı tek tabloda topluyor:
   - **Hesaptan** (önceki gibi): kompakt şalter, kaçak akım rölesi, sayaç öncesi sigorta, sayaç, otomatik sigortalar, kablo hat sayıları. Ana besleme ve kolon kablolarına ayrıca hesaptaki mesafe (m) eklendi.
   - **Tesisat planlarından (yeni):** her plan için ayrı bölüm.
     - Linye kablosu, kesite göre metre. Linye toplam boyu (yatay + bağlantı + pano çıkışı + iniş / çıkış + kat geçişi + pay) kullanılıyor; yükleme tablosuna aktarılan "mesafe" (ΔU boyu) değil.
     - Boru, aynı kesit grubunda kablo boyu kadar.
     - Zayıf akım kablosu, sistem ve kablo türüne göre metre.
     - Armatür, güce göre; avize ayrı kalem ("Avize 3×20 W").
     - Priz türleri, anahtar / komütatör, cihaz bağlantı çıkışları.
     - Sıva altı kasa ve buat adedi.
   - **Zayıf akım hesabından:** bina zayıf akım malzemesi (zayıf akım paftasındaki malzeme listesiyle aynı satırlar).
2. **Kesit nereden geliyor.**
   - Plan yükleme tablosuna aktarıldıysa her linyenin kesiti ve fazı tablodaki hesaptan alınır.
   - Aktarılmamışsa aydınlatma 3x1,5, diğerleri 3x2,5 mm² (trifaze priz 5x2,5) sayılır. Listede bunu söyleyen bir not satırı çıkar.
3. **Tekrarlı katlar.** Şablon dairenin planı, kopyası olan daire sayısıyla çarpılır; bölüm adında "(×n daire)" yazar.
4. **Birim fiyat.**
   - Her satıra birim fiyat (TL) girilebilir; girildiği gün "Fiyat tarihi" sütununa yazılır.
   - Tutar ve toplam anında güncellenir. Toplamın yanında fiyatı girilmemiş kalem sayısı görünür.
   - Fiyat projede saklanır. Anahtarı "birim + malzeme adı" olduğundan aynı malzeme farklı bölümlerde aynı fiyatı alır.
   - Uygulama fiyat önermez; fiyat girilmeyen satırın tutarı boştur.
   - "hat" birimli satırlar (kablonun kaç ayrı hat olduğu) fiyatlanmaz.
5. **Kopyala / CSV.** Sütunlar: Bölüm, Malzeme, Birim, Miktar, Birim fiyat, Fiyat tarihi, Tutar.
6. Liste açık bırakıldıysa sekme değişince açık kalır.

## B. Değişen dosyalar
| Dosya | Değişiklik | Neden bu modül |
|---|---|---|
| kat.js | `metraj(pl, Mi, opt)` | Linye ve zayıf hat sonuçları burada. Yeni hesap yok: `linyeler()` ve `zayifHatlar()` sonucunu toplar. |
| app/40_hesaplar.js | `malzemeListe` üç kaynağı birleştirir; birim, fiyat, tutar; `malzemePlanKesit` | Mevcut malzeme listesi burada. Ayrı bir liste motoru yazılmadı. |
| app/90_arayuz.js | Fiyat girişi; kopyala / CSV sütunları; panel açık kalır | Olay yönetimi burada |
| test_duzen.js | v146 metraj denetimleri | |
| mtapp.js (yeni), test/calistir.js | Tarayıcıda uçtan uca metraj testi | |
| docs/VERI_MODELI.md, docs/TESTLER.md | `P.fiyat`; yeni testler | |

Zayıf akım hesabına (sema.js) dokunulmadı; yalnız sonucu okunuyor.

## C. Test (gerçek çıktı: v146_test_ciktisi.txt)
- **Tüm paket: 45 geçti, 0 kaldı, 0 atlandı** (44 + yeni mtapp.js).
- İlk tam koşuda mtapp.js'in 13 denetimi geçti ama paket onu "kaldı" saydı: test çalıştırıcıda yanlış türle kaydedilmişti ("tarayıcı" yerine "sayaç"). Kayıt düzeltildi, paket yeniden koşturuldu.
- **test_duzen.js: 108 denetim (+9):**
  - linye kablosu metrajı linye boyları toplamına eşit (yukarı yuvarlanmış);
  - kesit girilmemişse 3x1,5 / 3x2,5;
  - boru = kablo;
  - avize ayrı kalem; armatür adedi = ışık sembolü adedi; priz ve buat adedi;
  - zayıf akım kablo metrajı = zayıf hat boyları;
  - verilen kesit kullanılıyor (3x4).
- **mtapp.js: 13 denetim (yeni).** Uygulamada abone açılır, plana pano, 8 priz, 5 armatür, 3 anahtar, fırın, data prizi ve zayıf akım panosu konur. Otomatik linye, yükleme tablosuna aktarım, İcmal → Malzeme listesi.
  - Plan bölümündeki linye kablosu toplamı, tesisat planı panelindeki linye toplam boylarıyla aynı (131,4 m → kalem kalem yukarı yuvarlanmış).
  - Aktarılan linyelerde varsayılan kesit notu çıkmıyor.
  - Armatür, priz, anahtar, kasa ve CAT6E metrajı var; hesap kalemleri duruyor; "hat" satırında fiyat alanı yok.
  - 12,50 TL girilince tutar = miktar × fiyat; tarih bugün; toplam güncelleniyor; sekme değişince fiyat ve tarih duruyor, panel açık kalıyor.
  - CSV sütunları doğru. Konsol hatası yok.
- Ekran görüntüsü: `docs/asamalar/v146_malzeme.png`.

## D. Performans
- Liste yalnız İcmal sekmesi açılınca ve kopyala / CSV'de hesaplanır. Her plan için `linyeler()` ve `zayifHatlar()` bir kez daha çalışır; topoloji önbellekte olduğu için güzergâh yeniden kurulmaz.
- Ölçüm (`dev/hiz146.js`): tek panoya 64 dairenin bağlandığı aşırı büyük planda bir metraj 0,71–0,81 s. Topoloji önbellekte değilse ilk açılış daha uzun sürer (aynı planda ilk `linyeler` 4,7 s). Sentetik test dairesinde (topoloji önbellekte) 0,3–1,2 ms (`dev/hiz146s.js`).
- İlk denemede fiyat her tuşta listeyi yeniden hesaplıyordu; bu büyük planda her tuşta 0,7 s demekti. Fiyat miktarı değiştirmediği için artık panelin son listesi kullanılıyor.

## E. Kalan eksikler
- **Boru çapı yok.** Boru satırları kesit grubuna göre metre; çap ve borunun kaç linyeyi taşıdığı projeye göre sizin seçiminiz. Demette yan yana giden linyeler ayrı boru sayılıyor.
- **Zayıf akım borusu sayılmıyor.** Yalnız kablo metrajı var.
- **Kolon ve ana besleme metresi** hesaptaki mesafedir (pay eklenmemiş).
- **Fiyatlar projeye özel.** Başka projeye taşımak için şimdilik kopyala / yapıştır. İsterseniz kullanıcıya ait ortak fiyat listesi sonraki adım olabilir.
- **Malzeme listesi PDF ve teslim paketinde yok.** Kopyala / CSV ile alınıyor.

## F. Yeni sürüm
- `surumler/v146.html`
- Yedekler: `yedek/v146_once`, `yedek/v146`.
