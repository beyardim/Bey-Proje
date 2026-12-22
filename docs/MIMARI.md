# BEY PROJE — Yazılım mimarisi (v128)

Bu belge kodun hangi dosyada, hangi sorumlulukla durduğunu ve modüllerin birbirine nasıl bağlandığını anlatır. Amaç: bir hesabı ya da bir çizim kuralını değiştirirken başka bir yeri bozmamak.

## 1. Katmanlar

```
┌────────────────────────────── Arayüz (app/*.js, tek IIFE) ──────────────────────────────┐
│ 00 çekirdek · 10 proje · 20 aboneler · 30 icmal/kontrol · 40 hesaplar · 50 şema/zayıf   │
│ 60 tesisat planı · 70 GES · 75 AG bağlantı/şantiye · 80 çıktılar · 90 arayüz/olaylar    │
└───────────────┬───────────────────────────────┬──────────────────────────┬──────────────┘
                │ S.P (proje verisi)            │ S.R (hesap sonucu)       │ çizim elemanları
┌───────────────▼──────────┐  ┌─────────────────▼─────────┐  ┌─────────────▼───────────────┐
│ Veri katmanı  veri.js    │  │ Hesap motoru  calc.js     │  │ Çizim  sema.js · ges.js     │
│ UID, şema sürümü, göç,   │  │ + kurallar.js (katsayılar)│  │ sembol_veri · zayif_sembol  │
│ tekrarlı kat, doğrulama  │  │ + kayit.js (hesap kayıtları)│ │ SVG / PDF / DXF üretimi    │
└──────────────────────────┘  └───────────────────────────┘  └─────────────────────────────┘
                     ┌────────────────── Mimari ──────────────────┐
                     │ plan.js  DXF okuyucu (ASCII + ikili)       │
                     │ kat.js   birim, duvar, açıklık, oda, özel   │
                     │          eleman, sorunlar, güzergâh, sembol │
                     └────────────────────────────────────────────┘
```

Alt katmanlardaki dosyalar **saf**tır: DOM'a, `S` nesnesine ve tarayıcıya dokunmazlar. Hem tarayıcıda (`window.Tuelsan…`) hem Node'da (`module.exports`) çalışırlar. Bu yüzden testler tarayıcısız çalışır.

| Dosya | Genel ad | Sorumluluk |
|---|---|---|
| kurallar.js | TuelsanKural | Teknik kural sistemi: katsayı, sınır ve tablolar kaynak/durum/kapsam ile; dağıtım şirketi profilleri. Ayrıntı: KURALLAR.md |
| calc.js | TuelsanHesap | Hesap motoru: kurulu/talep güç, eşzamanlılık, faz, akım, sigorta, kesit, gerilim düşümü, kısa devre, kesme kapasitesi, kompanzasyon, aydınlatma, kontrol listesi. Girdi `P`, çıktı `R`. |
| kayit.js | TuelsanKayit | Standart hesap kayıtları: `R`'den her hesap adımı için {kod, ad, girdiler, birimler, formül, değer, sınır, sonuç, kaynak, varsayımlar, uyarılar}. Formülü yeniden hesaplayıp `R` ile karşılaştırır. |
| veri.js | TuelsanVeri | Veri modeli: kalıcı kimlikler, şema sürümü ve göç, tekrarlı kat kopyaları, ilişki doğrulama. Ayrıntı: VERI_MODELI.md |
| plan.js | TuelsanPlan | DXF okuma (ASCII, ikili R12 ve R13+), blok açma, $INSUNITS, DWG tanıma ve açıklama |
| kat.js | TuelsanKat | Mimari analiz ve tesisat planı algoritmaları. Ayrıntı: DXF_DWG.md |
| sema.js | TuelsanSema | Kolon şeması, pano şemaları, zayıf akım, pafta; SVG / PDF / DXF eleman modeli |
| ges.js | TuelsanGes | Çatı GES hesabı ve çizimi |

## 2. İstenen modüllerin (A–J) kodda karşılığı

Görevde önerilen 10 modül yeni dosyalara bölünmedi; mevcut dosya sınırları zaten bu ayrıma büyük ölçüde uyuyordu. Gereksiz küçük dosya üretmemek için yalnız gerçekten ayrı sorumluluk taşıyan üç yeni dosya eklendi (kurallar.js, kayit.js, veri.js) ve 4.300 satırlık app.js işlevine göre 11 parçaya ayrıldı.

| Modül | Hesap / mantık (saf) | Arayüz |
|---|---|---|
| A. Proje yönetimi | veri.js (göç, UID, doğrulama) | 00_cekirdek (depolama, kaydet/aç), 10_proje, 30 (kütüphane, revizyon), 90 (yedek, geri al/yinele) |
| B. Abone yönetimi | veri.js (katSenkron, katCakisma, hedefCoz) | 20_aboneler |
| C. Hesap motoru | calc.js + kurallar.js + kayit.js | 40_hesaplar, 30 (icmal) |
| D. Koruma koordinasyonu | calc.js (sigorta/otomat seçimi, `kesmeKA`, `linyeKA`, seçicilik, KAR) | 40_hesaplar, 50 (pano şemaları) |
| E. Mimari analiz | plan.js, kat.js (`mimariHazirla`, `olcekBul`, `analiz`, `ozelBul`, `odalar`, `sorunlar`, `temizle`, `bolgeler`) | 60_tesisat_plani (analiz paneli, sorunlar) |
| F. Tesisat çizimi | kat.js (`yasla`, `linyeler`, `linyeRota`, `otoLinye`, `paftaBloklar`) | 60_tesisat_plani |
| G. Zayıf akım | sema.js (`zayifHesap`, `zayifPlanKontrol`), kat.js (`zayifHatlar`, `zayifSay`) | 50_sema_zayif, 60 (zayıf araçları) |
| H. Çizim ve şema | sema.js, ges.js | 50, 70, 75 |
| I. Çıktı | sema.js (`dxf`, `svg`), 80_ciktilar (PDF, Excel, Word, paket) | 80_ciktilar |
| J. Kontrol | calc.js (`kontrol`), kayit.js, veri.js (`dogrula`), kat.js (`sorunlar`), sema.js (`zayifPlanKontrol`) | 30 (kontrol listesi, hesap kayıtları, veri bütünlüğü) |

## 3. Veri akışı

Her değişiklikten sonra `hesapla()` (app/00_cekirdek.js) aynı sırayla çalışır:

1. `V.goc(S.P)`: eski proje ise yeni şemaya taşınır (bir kez; notu `S.gocNot`).
2. `katSenkron()` → `V.katSenkron`: tekrarlı kat kopyaları şablonla eşitlenir.
3. `tpAydSenkron()`: tesisat planındaki oda alanları aydınlatma tablosuna.
4. `H.hesapla(S.P)` → `S.R`. Proje ayarı, `kurallar.js` profilinin üstüne yazılır: `A = AYAR ⊕ KR.ayar(profil) ⊕ P.ayar`.
5. `tpZayifYenile()`: plandaki zayıf akım sembolleri sayılır (UID'lerle) ve şemaya bağlanır.

Ekranlar `S.R`'yi ve gerektiğinde `TuelsanKayit.kayitlar(S.P, S.R)`'yi okur. Hesap sonucu HTML'e yazılmadan önce `R` ve kayıt nesnelerinde durur.

## 4. Derleme

`build.py`, `sablon.html` içindeki yer tutucuları doldurur:

| Yer tutucu | İçerik |
|---|---|
| %%CALC%% | kurallar.js + calc.js + kayit.js + veri.js |
| %%SEMA%% | sembol_veri.js + zayif_sembol.js + sema.js + ges.js |
| %%PLAN%% | plan.js + kat.js |
| %%APP%% | app/*.js ad sırasıyla (tek IIFE) |
| %%FONTREG%% / %%FONTBOLD%% | DejaVu Sans Condensed (base64) |
| %%EVRAK%% | Word şablonları (evrak.json) |
| %%BOOKMARKLET%% | SEDAŞ portalı yer imi |

Çıktı tek dosyadır (`tuelsan_proje.html`): claude.ai Artifact'ı olarak yayımlanır.

## 5. Değişiklik yaparken

- Yeni bir katsayı ya da tablo: kodda sabit yazmayın, `kurallar.js`'e kaynağıyla ekleyin ve `KR.tablo()` / `A.<ayar>` ile okuyun.
- Yeni bir hesap adımı: `calc.js`'te hesaplayın, `kayit.js`'e kaydını ekleyin; formül yeniden hesaplanabiliyorsa `YENIDEN` tablosuna da ekleyin (test otomatik denetler).
- Abone, hat, plan, sembol arası bağ: dizin değil UID kullanın (`V.hedefCoz`, `V.aboneBul`).
- Mimari algoritma değişikliği: önce `node mimari_rapor.js` ile eski/yeni karşılaştırın, `test_mimari.js` geçmeli.
- Her değişiklikten sonra `bash hepsi.sh` (TESTLER.md).
