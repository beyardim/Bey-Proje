# v129 — Güzergâh algoritması (görev §9)

## 1. Mevcut durumun teknik analizi (v128)

`kat.js`:

- **`izgara(Mi)`**: Çizimi 10 cm'lik (büyük planda kabalaşan, en çok 90.000 hücre) ızgaraya çevirir.
  - Duvar çizgileri dolu hücredir.
  - Tanınan kapı ve boşluk açıklıkları duvar kesilmemiş olsa bile geçilebilir; pencere açıklıkları kapalıdır.
  - Merdiven, asansör ve şaft kutuları v128'den beri "engel"dir.
  - Her hücrenin duvara uzaklığı BFS ile hesaplanır.
- **`maliyet()`**: Duvardan belirli bir bant uzaklığındaki hücre en ucuzdur (kablo duvar kenarından gider). Oda ortası pahalıdır, duvarı kesmek çok pahalıdır.
- **`yolBul()`**: Dijkstra; durum = hücre × yön, her yön değişikliğine sabit 8 birim ceza.
- **`linyeRota()`**: Panodan başlayıp sortileri yakınlık sırasıyla ağaca bağlar. Pano olmayan katlar düşey kat geçişinden beslenir.
- **`linyeler()`**: Toplam kablo = (yatay + pano çıkışı + iniş/çıkışlar + kat geçişi) × (1 + pay). ΔU boyu = panodan en uzak sortiye olan yol.

## 2. Tespit edilen problemler

| # | Problem | Etki |
|---|---|---|
| 1 | Kolon kutuları ızgarada yalnız kolon katmanı duvar sayıldığında engeldi; tanınmış kolon elemanı ayrıca işlenmiyordu | Kolon ortasından geçen güzergâh |
| 2 | Şaft yalnız engeldi, düşey geçişte kullanılmıyordu | Kat geçişi panonun düşey izdüşümüne konuyordu (gerçekte kablolar şafttan çıkar) |
| 3 | Dönüş cezası sabit (8) | "Az dönüş" tercihi yapılamıyordu |
| 4 | Linyeler yalnız ayrışabiliyordu | Ortak güzergâhta toplanıp sonra ayrılan (takip eden) düzen kurulamıyordu |
| 5 | Kullanıcı güzergâhı değiştiremiyordu | Algoritmanın seçtiği yol tek seçenekti |
| 6 | Alternatif güzergâh yoktu | — |
| 7 | Sorti / pano ile ızgara arasındaki bağlantı parçaları (≈ 15 cm) uzunluğa girmiyordu | Kablo boyu linye başına birkaç on cm eksik |
| 8 | Uzunluğun dökümü görünmüyordu | Mühendis yatay / düşey ayrımını denetleyemiyordu |
| 9 | Plan aktarıldıktan sonra değişirse yükleme tablosundaki mesafe eski kalıyordu ve uyarı yoktu | **Gerilim düşümü eski uzunlukla hesaplanıyordu** |

## 3. Değiştirilen kaynak dosyaları

| Dosya | Değişiklik |
|---|---|
| kat.js | `izgara` (kolon), `gecisNoktasi` (şaft), `maliyet` (takip, ceza), `linyeRota` (elle noktalar, dönüş seçeneği, bağlantı uzunluğu, dönüş sayısı), `linyeler` (uzunluk dökümü, alternatif seçimi), yeni `altRota`, `linyeAlternatif`, `rotaNoktalari` |
| app/60_tesisat_plani.js | "Güzergâh noktası" aracı, nokta çizimi, alternatif çizimi, güzergâh tablosu (döküm + düğmeler), `tpAktarFark`, plan ayarları (Dönüş, Linyeler arası ilişki) |
| app/90_arayuz.js | `tpAlt`, `tpAltUygula`, `tpAltKapat`, `tpNoktaSil` eylemleri |
| app/30_icmal_kontrol_takip.js | Kontrol → Veri bütünlüğü: plan ↔ yükleme tablosu farkı |
| test_guzergah.js (yeni), rotapp.js (yeni), hepsi.sh | Testler |

## 4. Yeni veri alanları (plan nesnesi)

```
pl.rotaNokta = { <linye no>: [[x, y], …] }   // elle güzergâh noktaları (sırayla)
pl.rotaAlt   = { <linye no>: 1 }             // alternatif güzergâh seçildi (deterministik, her açılışta aynı yol üretilir)
pl.donus     = '' | 'az' | 'serbest'         // dönüş cezası 8 / 18 / 3
pl.ortusme   = '' | 'Takip' | 'Hayır'        // ayrış (önceki linyelerin hücrelerine +0,35) / takip (×0,55) / serbest
pl.isikTavan = '' | '1'                       // (v128) aydınlatma tavandan düz
```

Eski planlarda bu alanlar yoktur, varsayılanlar v128 davranışıdır. Geriye uyum: v128'de kaydedilmiş bir plan v129'da aynı güzergâhı üretir. Tek fark bağlantı parçalarının uzunluğa eklenmesi; linye başına ≈ 0,15 m × (sorti + 1) kadar.

## 5. Kriterler ve uygulanış

| Kriter | Nasıl |
|---|---|
| Duvarlardan geçmeme | Duvar hücresinin maliyeti 400 (kesin temizlikte); test: güzergâh hiçbir duvar hücresine girmez |
| Kapı açıklıklarından geçebilme | Kapı açıklığı hücreleri duvar sayılmaz; test: iki oda arası güzergâh kapı açıklığından geçer |
| Pencerelerden geçmeme | Pencere hücreleri duvar sayılır; test |
| Merdiven boşlukları engel | Kutu içi +60 maliyet; test: merdivenin iki yanındaki sortiler arasında yol kutunun dışından |
| Kolon ve şaft | Kolon = duvar (test). Şaft = engel + **otomatik kat geçişi yeri** (pano katında şaft varsa düşey geçiş panoya en yakın şafttan) |
| Gereksiz dönüş | Dönüş cezası seçilebilir; güzergâh tablosunda dönüş sayısı; test: "az" ≤ "normal" |
| Paralel linyeler | Her linye duvardan ayrı bantta (10/20/30/40 cm) ve "Ayrış" ile önceki linyelerin hücrelerinden kaçar; test: ortak hücre oranı ayrış ≤ serbest ≤ takip |
| Mevcut linye güzergâhını takip | "Takip et": önceki linyelerin hücreleri %45 ucuz; kablolar ortak hatta toplanıp sonra ayrılır |
| Elle değiştirme | "Güzergâh noktası" aracı: seçili linye panodan bu noktalardan geçerek ana hattı oluşturur, sortiler bu hatta bağlanır. Sil aracı noktayı siler. |
| Alternatif | Birincil yolun hücreleri ve komşuları pahalılaştırılıp yeniden çözülür. Planda turuncu kesikli gösterilir; uzunluk farkı, dönüş sayısı ve ortak kısım oranı yazılır. "Alternatifi kullan" planda `rotaAlt` işaretini saklar. |
| Kablo uzunluğu | Yatay (ızgara yolu) + bağlantı parçaları + pano çıkışı + iniş/çıkışlar (ara sortide iki kez) + kat geçişi, sonra pay. Döküm tablosunda her kalem ayrı. |
| Düşey iniş / çıkış | Pano: H − 1,6 m. Sorti: H − montaj yüksekliği (priz 0,4, anahtar 1,1, aplik 2,0; tavan armatürü 0). Kat geçişi: kat farkı × kat yüksekliği + izdüşüm yatayı. |
| Geri alınabilme | Güzergâh bilgisi (noktalar, alternatif seçimi, ayarlar) proje verisinde durduğu için genel Geri al / Yinele geçmişine girer; her işlem ayrı adım (test: Geri al noktayı ve alternatif seçimini kaldırır) |
| Elektriksel doğruluk | Yükleme satırının mesafesi = ⌈ΔU boyu⌉ (test). Plan aktarımdan sonra değişirse tesisat planında ve Kontrol'de uyarı verilir (mesafe, sorti ya da linye farkı). |

## 6. Test senaryoları ve sonuçları

`node test_guzergah.js` → **31 geçti, 0 hata**. Senaryolar (sentetik_cift_cm.dxf, geometrisi bilinen 5 odalı plan):

1. Yatak odası → salon: duvar hücresine girmez; kapı (x = 6, y = 2,0–2,9) tanınır ve yol o açıklıktan geçer.
2. Pencere hücreleri kapalı; dış duvara yakın iki priz arası yol bina içinde kalır.
3. Merdivenin iki yanındaki sortiler: yol merdiven kutusunun içinden geçmez. Asansör kutusu da öyle. Üç kolon ızgarada duvar.
4. Dönüş: az ≤ normal. Serbest dönüş en kısa (±2 hücre).
5. Üç paralel linye: ortak hücre oranı ayrış ≤ serbest ≤ takip.
6. Elle nokta: yol noktanın 2 hücre yakınından geçer ve uzunluk artar.
7. Alternatif: birincille ortak kısmı < %85. İki kez hesaplanınca aynı (deterministik). Seçilince linye o yolu kullanır.
8. El hesabı (duvar üzerinde 3,5 m arayla pano ve priz, H = 2,8 m, pay %10):
   - yatay ≈ 3,5 m (+ bant), bağlantı ≈ 0,5 m;
   - pano çıkışı = 1,2 m; priz inişi = 2,4 m;
   - toplam = (yatay + bağlantı + düşey) × 1,1 (tam eşit);
   - ΔU boyu ≤ toplam; yükleme satırı mesafesi = ⌈ΔU boyu⌉; satır linye numarasını taşır;
   - iki prizde iniş toplamı 2 ya da 3 iniş.
9. Tavandan düz ≤ duvar boyunca.
10. Tek katta kat geçişi 0.
11. Önbellek: aynı plan → aynı sonuç; sembol taşınınca yeniden hesaplanır (eski sonuç dönmez).

`node rotapp.js` (tarayıcı): planı yükle → pano ve 3 priz yerleştir → güzergâh tablosu.

- Elle nokta ekle → "1 noktayı sil" düğmesi; Geri al → nokta kalkar.
- Alternatif öneri → kullan → "Birincile dön"; Geri al → birincil.
- Yükleme tablosuna aktar → priz ekle → "Plan yükleme tablosundan farklı" uyarısı.

Sonuç: hata [].

Tüm testler (`bash hepsi.sh`): bkz. sürüm notu.

## 7. Geriye dönük uyumluluk

- Yeni alanlar isteğe bağlı; yoksa v128 davranışı.
- Altın çıktı testi (hesap, şema, pafta…) değişmedi: hesap motoruna dokunulmadı.
- Tesisat planı kablo uzunlukları bağlantı parçaları kadar (birkaç on cm) artar. Bu bir düzeltmedir. Önceden aktarılmış planlarda fark %10'u ve 1 m'yi aşarsa uyarı çıkar.
