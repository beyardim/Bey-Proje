# v129 (2. bölüm) — Aydınlatma hesabı (görev §10)

> Güzergâh (§9) ve aydınlatma (§10) aynı yayında (v129) çıktı: ikisi de tesisat planı ve oda verisini paylaşıyor. Bu belge aydınlatma bölümünün aşama raporudur.

## 1. Mevcut durumun teknik analizi (v128)

`calc.js aydinlatma()`: lümen yöntemi.

- n = ⌈d·E·A / (Φ·η)⌉; A = a·b; h = H − 0,5; k = a·b / [h·(a + b)].
- E boşsa mahal adından TS EN 12464-1 tipik değeri; d boşsa 1,25.
- **η yalnızca elle** giriliyordu. Tesisat planından aktarılan satırlarda varsayılan sabit 0,5 kullanılıyordu.
- **k hesaplanıyor ama hiçbir yerde kullanılmıyordu.**

`app/60`:

- Plandan oda alanı: aynı alan ve çevreli eşdeğer dikdörtgen.
- Konut hedef aydınlıkları uygulama kodunun içindeydi.
- Yerleşim `odaYerlesim`: n armatürü odanın oranına uygun ızgaraya dağıtıyordu, aralık sınırı yoktu.

## 2. Tespit edilen problemler

1. Kullanım faktörü oda indeksinden bağımsız, sabit 0,5. Oysa UF oda indeksiyle belirgin değişir: örneğin Whitecroft Maxima 600×600 tablosunda k = 0,75'te 0,44, k = 5'te 0,67. Sabit değer odanın biçimini hesaba katmaz.
2. Üretici verisi girilecek yer yoktu.
3. Bakım faktörü yalnız "d" olarak vardı; TS EN 12464-1'in istediği MF raporda görünmüyordu.
4. Hesabın kaynağı ve varsayımları (η nereden, E nereden) raporda yoktu.
5. Yerleşimde armatür aralığı denetlenmiyordu: düzgünlük için aralık SHR × h'yi aşabiliyordu.
6. Plana yerleştirilen armatürlerin gücüyle hesap tablosunun tutarlılığı denetlenmiyordu.
7. Hedef aydınlık ve armatür listeleri kodun içindeydi (kurallar sisteminin dışında).

## 3. Değiştirilen kaynak dosyaları

| Dosya | Değişiklik |
|---|---|
| kurallar.js | `aydinlatma.uf` (üretici UF tabloları), `aydinlatma.E.konut`, `aydinlatma.yansima`, `aydinlatma.shr`, `aydinlatma.armatur`; `aydinlatma.d` açıklaması (MF) |
| calc.js | `ufAra` (doğrusal ara değer, tablo dışı uyarısı), `armaturKatalog`, `aydinlatma(liste, proje)` (katalog, η kaynağı, MF, uyarılar); `AYD_E` kurallardan |
| kayit.js | Mahal başına hesap kaydı (n = ⌈d·E·A/(Φ·η)⌉, Eort ≥ E denetimi) + formül denetimi |
| kat.js | `odaYerlesim(Mi, oda, n, smax)`: SHR × h aralık sınırı, eklenen adet, aralık |
| app/40_hesaplar.js | Satıra "Katalog (UF)" ve "ρ t/d/z" sütunları; rapor satırları (kaynak, MF, Eort, uyarılar); armatür kataloğu paneli (ekleme, doğrulama, tüm projelerde kullanma, silme) |
| app/60_tesisat_plani.js | Plan ayarı: katalog armatürü (kuru / ıslak), yansıma; yerleşimde SHR; plan ↔ hesap güç tutarlılığı notu |
| app/90_arayuz.js | `aydArmEkle`, `aydArmSil`, `aydArmTum` |
| app/00_cekirdek.js | `aydArmSenkron` (müellif kataloğundan seçileni projeye kopyalar) |

## 4. Yöntem ve formüller

- **Oda indeksi:** k = a·b / [h·(a + b)] = 2A / (h·çevre). Plandan gelen L biçimli odalarda a ve b, aynı alan ve çevreli eşdeğer dikdörtgendir; bu yüzden formül gerçek çevreyle aynı sonucu verir.
- **Kullanım faktörü (η = UF):** katalogdan armatür seçildiyse üretici tablosundan.
  - Yansıma satırı: tavan/duvar/zemin, varsayılan 0,7/0,5/0,2.
  - k için doğrusal ara değer: η = U(i−1) + [U(i) − U(i−1)]·(k − k(i−1)) / [k(i) − k(i−1)].
  - k tablonun dışındaysa uç değer kullanılır ve uyarılır. Küçük k'da uç değer η'yı fazla gösterir, uyarı bu yüzden açık.
  - Elle girilen η her zaman önce gelir; raporda "elle girildi, doğrulayın" yazar.
- **Akı temeli:** tablo lamba akısına göreyse Φ lamba akısı, armatür akısına göreyse (LED) armatür akısı yazılmalı. Katalog kaydında belirtilir ve rapora geçer.
- **Bakım:** d = 1 / MF. Varsayılan d = 1,25 → MF = 0,80. Raporda ikisi de görünür.
- **Sayı:** n = ⌈d·E·A / (Φ·η)⌉.
- **Elde edilen aydınlık:** Eort = n·Φ·η / (d·A). Hesap kaydında Eort ≥ E denetlenir.
- **Yerleşim:** n armatür, odanın en/boy oranına yakın nx × ny ızgaraya dağıtılır; duvara uzaklık aralığın yarısıdır. Aralık SHR × h'yi aşarsa nx, ny artırılır ve eklenen adet gösterilir. SHR katalogdan; yoksa 1,5 (varsayım).

## 5. Kaynaklar

| Veri | Kaynak | Durum |
|---|---|---|
| Whitecroft Broadspread Maxima 600×600 4×18 W, Maxima 1200×300 2×36 W, Verona 600×600 UF tabloları | Whitecroft Lighting fotometrik veri sayfası (whitecroftlighting.com, `page_287_1.pdf`) | katalog |
| Bu armatürlerin Φ değeri (T8 18 W ≈ 1350 lm, 36 W ≈ 3350 lm) | Tipik lamba değeri | varsayım (raporda belirtilir) |
| İşyeri hedef aydınlıkları | TS EN 12464-1 tipik değerleri | standart |
| Konut: mutfak 250 lx | MEB MEGEP "Aydınlatma Projeleri" Tablo 1.2 | kaynaklı |
| Konut: diğer mahaller | Uygulama değeri (TS EN 12464-1 konutları kapsamaz) | varsayım |
| MF 0,80, SHR 1,5, yansıma 0,7/0,5/0,2, çalışma yüzeyi 0,5 m | Mühendislik uygulaması | varsayım |

Kullanıcı kendi armatürünü eklerken üretici / kaynak belge alanı zorunludur ve raporda η'nın yanında yazılır.

## 6. Test senaryoları ve sonuçları

`node test_aydinlatma.js` → **33 geçti, 0 hata**:

1. Geriye uyum (η elle): 5 × 4 × 3 m ofis, E 500, Φ 4000, η 0,5 → A 20, k 0,889, n = ⌈6,25⌉ = 7, P 280 W, Eort 560 lx, MF 0,8; "elle" uyarısı.
2. Tablo: k = 1,25 → 0,53 (tablo değeri). k = 1,75 → 0,575 (ara değer). k = 2,2 (0,5/0,3/0,2) → 0,572. k = 0,5 ve 6 → uç değer + uyarı. Olmayan yansıma satırı → hata.
3. Satırda katalog: η tablodan, Φ 5400 ve W 72 katalogdan, n el hesabıyla aynı. Kaynak metninde üretici ve k var; lamba akısı notu var. Elle η katalogdan önce gelir.
4. Kullanıcı kataloğu (4 noktalı tablo): η ve n el hesabıyla aynı.
5. d = 1,5 → MF = 0,667.
6. "Büro 1" → E = 500 lx (otomatik).
7. Hesap kaydı: formül denetimi temiz, Eort ≥ E → UYGUN.
8. Yerleşim: yatak odası 5,75 × 4,25 m, h 2,3, SHR 1,5 → aralık ≤ 3,45 m. 2 armatür yetmez, 4'e çıkar (eklenen 2 raporlanır); ilk armatür duvardan aralığın yarısında.

`node aydkatapp.js` (tarayıcı):

- 6 × 5 × 2,8 m toplantı odası, E 500, katalogdan Whitecroft → n 7; raporda kaynak ve "MF = 1/d = 0,80".
- Kullanıcı armatürü ekle (Φ 3600, tablo 4 nokta) → seçenekte görünür. Seçince n = 8; el hesabı: k = 1,186, η = 0,678, ⌈1,25·500·30 / (3600·0,678)⌉ = 8.
- Hatalı tablo ("k: 1 0,8") reddedilir ve nedeni yazılır.

## 7. Geriye dönük uyumluluk

- η elle girilmiş eski satırlar aynı sonucu verir: altın çıktı testinde aydınlatma sonuçları aynı, yalnız yeni alanlar (etaOto, etaKaynak, MF, uyarı…) eklendi. Taban yeniden kaydedildi.
- Eski satırlarda `arm` alanı yoktur, davranış değişmez.
- Excel'den yapıştırma sütun sırası (B63:L74) değişmedi: yeni sütunlar ayrı.
