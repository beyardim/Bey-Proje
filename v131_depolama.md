# v131 — Depolama sistemi (görev §12)

## 1. Mevcut durumun teknik analizi (v130)

| | claude.ai Artifact (hesap) | Bağımsız / tarayıcı modu |
|---|---|---|
| Proje | Projeye ait tek veritabanı belgesi: `{ad, guncelleme, veri: JSON}` | Tüm projeler **tek localStorage anahtarında** (`tuelsan-projeler-v1`) |
| Mimari çizim | Ayrı belge `_mim_<planId>`: `{veri: JSON}` | Ayrı anahtar `bey-mim-<planId>` |
| Müellif | `_muellif` belgesi | `tuelsan-muellif` |
| Sürüm / yedek | Yok. Tüm projelerin JSON yedeği elle alınıyor; 7 günde bir hatırlatılıyor | Aynı |
| Bütünlük | JSON okunamazsa "Proje okunamadı", o kadar | Aynı |
| Silme | Kalıcı | Kalıcı |

## 2. Tespit edilen problemler

1. **Veritabanı belge sınırı 256 KiB.** claude.ai Artifact veritabanının sözleşmesinde (db.d.ts) yazıyor. v130 bunu bilmiyordu:
   - Büyük bir mimari çizim (≈ 250 KB üstü) ya da çok aboneli bir proje **kaydedilemiyordu**.
   - Yalnızca "kaydedilemedi" uyarısı çıkıyordu; veri kaybı riski vardı.
2. **localStorage ≈ 5 MB.**
   - Tüm projeler tek anahtarda olduğu için her kayıtta bütün projeler yeniden yazılıyordu.
   - Büyük çizimler sığmıyordu.
3. Sürüm geçmişi ve geri yükleme yoktu. Yanlışlıkla silme ya da bozma geri alınamıyordu (sayfa içi Geri al yalnız o oturumda).
4. Bozuk kayıt tespiti yoktu: kayıt yarım ya da değişmiş olabilir.
5. Toplu yedekte mimari çizimler yoktu. Yedekten geri yüklenen projenin tesisat planı boş kalıyordu.

## 3. Araştırma: tarayıcı depolama seçenekleri

| Seçenek | Kapasite | Artı | Eksi |
|---|---|---|---|
| localStorage | Tipik ≈ 5 MB, yalnız metin, senkron | Basit | Küçük; büyük yazma arayüzü dondurur |
| **IndexedDB** | Tarayıcıya göre diskin önemli bir bölümü (MB değil GB mertebesi); gerçek değer `navigator.storage.estimate()` ile görülür | Büyük, asenkron, yapısal veri | API'si dağınık; özel pencerede kısıtlı olabilir |
| Origin Private File System (OPFS) | IndexedDB ile aynı kota | Dosya gibi büyük ikili veri | Yeni; tek HTML'de ek kod; bu veri için gereği yok |
| Cache API | IndexedDB ile aynı kota | — | HTTP yanıtı için tasarlanmış |
| claude.ai `assets` yeteneği | Dosya başına 20 MiB | Gerçek dosya | Ek izin bildirimi, yalnız düzenleyenler, bağımsız modda yok |

Tarayıcı deposu "en iyi çaba" (best-effort) türündedir: disk dolarsa tarayıcı silebilir. Safari bazı durumlarda uzun süre ziyaret edilmeyen sitelerin betikle yazılmış verisini siler. Bu yüzden:
- Uygulama `navigator.storage.persist()` ile kalıcı depolama ister (tarayıcı kendisi karar verir).
- Düzenli dosya yedeği önerisi sürer.

**Karar:**
- Bağımsız mod için **IndexedDB**, açılamazsa localStorage'a düşülür.
- Hesap modunda veritabanı belgeleri; büyük kayıtlar için **gzip sıkıştırma** (tarayıcının yerleşik CompressionStream'i; kütüphane eklenmedi) ve gerekirse **parçalama**.
- `assets` yeteneği gereksiz izin ve bağımsız modda çalışmama nedeniyle seçilmedi.

## 4. Değiştirilen / yeni dosyalar

| Dosya | Değişiklik |
|---|---|
| **depo.js** (yeni, saf) | `bayt`, `ozetAl` (FNV-1a), `sikistirStr` / `acStr` (gzip + base64, `gz1:` öneki), `parcala`, `belgeHazirla`, `belgeAc` (özet denetimli), `projeDenetle` |
| **app/05_depo.js** (yeni) | IndexedDB (`kv`, `surum` depoları), localStorage → IndexedDB taşıma, kota tahmini, kalıcılık isteği, sürüm al / listele / buda, yerel yazma |
| app/00_cekirdek.js | Okuma: parçaları birleştir, sıkıştırmayı aç, özeti denetle, bozuk kaydı işaretle. Kaydetme: büyükse sıkıştır / parçala, otomatik sürüm. Silme: çöp kutusu. Yeni: `copGeriAl`, `copBuda`, `surumGeriYukle`. Yerel mod IndexedDB'den |
| app/60_tesisat_plani.js | Mimari çizim kaydı: sıkıştırma / parçalama, eski parçaları silme |
| app/30_icmal_kontrol_takip.js | Kütüphane → "Depolama ve yedekler" paneli |
| app/90_arayuz.js | Sürüm ve çöp kutusu eylemleri; toplu yedek sürüm 2 (mimari dahil, proje özetleri) |
| build.py | `%%CALC%%` içine depo.js |
| test_depo.js, depoapp.js, hepsi.sh | Testler |

## 5. Kayıt biçimleri

```
Hesap veritabanı (data/users/<uid>/…)
  <projeId>                 { ad, guncelleme, ozet, boyut, veri | veriGz | parca }
  _pp_<projeId>_<k>         { veri: <k. parça> }                   (yalnız parça > 0 ise)
  _mim_<planId>             { ad: '_mim', guncelleme, ozet, boyut, veri | veriGz | parca }
  _mp_<planId>_<k>          { veri }
  _cop_<projeId>            { ad, silinme, boyut, ozet, veriGz | veri }   (30 gün)
  <projeId>/surum/<zaman>   { t, ad, neden, boyut, ozet, veriGz | veri }  (en çok 30)
  _muellif                  { veri }

Tarayıcı (IndexedDB "bey-proje")
  kv:    proje:<id> → { id, ad, guncelleme, veri, ozet } · mim:<planId> → metin · muellif · cop:<id> · _tasindi
  surum: <projeId>|<zaman> → sürüm kaydı
```

- `ozet`: düz JSON metninin FNV-1a özeti. Bozulmayı tespit eder; güvenlik amaçlı değildir.
- Yazma sırası: önce parçalar, sonra ana belge, sonra artık eski parçalar. Ana belgedeki parça sayısı her zaman yazılmış parçaları gösterir.

## 6. Geriye dönük uyumluluk

- v130 ve öncesindeki düz kayıtlar (`veri`, özetsiz) aynen okunur. Bir sonraki kaydetmede özet eklenir.
- **localStorage'daki eski projeler silinmez.** İlk açılışta IndexedDB'ye kopyalanır (`_tasindi` işareti), sonra IndexedDB'den okunur. Herhangi bir sorunda eski kopya yerinde durur.
- IndexedDB yoksa (bazı özel pencereler) v130 davranışı (localStorage) sürer.
- Toplu yedek sürüm 1 dosyaları aynen yüklenir. Sürüm 2 dosyalarında mimari ve proje özetleri de var; özeti tutmayan proje atlanır ve bildirilir.

## 7. Test senaryoları ve sonuçları

`node test_depo.js` → **32 geçti, 0 hata**:
- Türkçe karakter bayt sayısı; özet tek karakter farkını yakalıyor.
- gzip gidiş-dönüş.
- Küçük kayıt düz; 3000 aboneli proje (≈ 937 KB) tek sıkıştırılmış belgede (< 240 KiB).
- Sıkıştırılamayan 700 KB rastgele veri parçalara bölünüyor, her parça sınırın altında, geri birleşiyor.
- Eksik parça ve tek karakterlik bozulma yakalanıyor; eski (özetsiz) kayıt okunuyor.
- Proje bütünlük denetimi: bozuk JSON, proje olmayan JSON, AG projesi.
- 5 örnek proje: gidiş-dönüş ve **aynı icmal**.
- Başarım (200 abone, 156 KB): JSON 0,7 ms, kayıt hazırlığı 0,5 ms, açma 0,2 ms, hesap ≈ 35 ms.

`node depoapp.js` (tarayıcı; claude.ai veritabanının bellekte taklidi, 256 KiB sınırı dahil):
- v130 biçimindeki eski proje açılıyor; düzenlenince özetli kaydediliyor ve ilk otomatik sürüm alınıyor.
- Özeti tutmayan kayıt kütüphanede "Okunamayan kayıt (özet tutmuyor)" olarak çıkıyor; "Sürümlerini göster" düğmesi var.
- 900 aboneli proje içe aktarılınca 957 KB veri tek sıkıştırılmış belgeye yazılıyor (taklit, sınırı aşan yazmayı reddediyor).
- "Şimdi sürüm al" → sürüm listesi. "Geri yükle" → önce şimdiki hâlin sürümü alınıyor (3 → 4), sonra eski sürüm açılıyor.
- Sil → `_cop_` belgesi; çöp kutusunda görünüyor → "Geri al" ile proje aynı kimlikle dönüyor.
- Tarayıcı modu:
  - localStorage'daki eski proje ve çizim IndexedDB'ye taşınıyor ("1 proje tarayıcı veritabanına taşındı").
  - localStorage kopyası korunuyor.
  - İkinci açılışta yeniden taşınmıyor.
- Sonuç: hata [].

### Tam takımda yakalanan hata ve düzeltmesi

- İlk tam çalıştırmada **34 test geçti, 2 test kaldı** (gapp, tpapp: "Teslim dosyası birleştirme" adımında pdf-lib hatası).
- **Neden:** app/*.js dosyaları tek bir fonksiyon kapsamında birleşiyor. Yeni app/05_depo.js içindeki `var bayt = DP.bayt` (bayt sayısı), app/80_ciktilar.js'teki `function bayt` (Uint8Array dönüştürücü) fonksiyonunun üzerine yazıyordu. Bu yüzden proje paketine PDF yerine sayı ekleniyordu.
- **Düzeltme:**
  - Depolama tarafındaki ad `baytSay` yapıldı.
  - Bu tür çakışmayı derlemeden önce yakalayan **test_adlar.js** eklendi. Üst düzeyde iki kez tanımlanan `function` / `var` adlarını arar. Eski hâline karşı denendi ve çakışmayı buldu.
- Düzeltmeden sonra gapp ve tpapp geçti. Tam takım yeniden çalıştırıldı (sonuç aşağıda).

## 8. Sınırlar

- Hesap veritabanının toplam sınırı (25.000 belge, toplam boyut kotası) aşılırsa yazma `quota_exceeded` ile reddedilir ve kullanıcıya açıkça söylenir. Sürümler 30, çöp kutusu 30 günle sınırlı.
- Sürüm geçmişi aynı depodadır: depo tümüyle kaybolursa (hesap silinmesi, tarayıcı verisinin temizlenmesi) sürümler de gider. Bu yüzden dosya yedeği hatırlatması korunuyor.
- Sıkıştırma CompressionStream ister (Chrome 80+, Firefox 113+, Safari 16.4+). Yoksa büyük kayıt sıkıştırılmadan parçalanır; sıkıştırılmış kaydı o tarayıcı açamaz ve bunu söyler.
