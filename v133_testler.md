# v133: Test altyapısı (görev §14)

## 1. Mevcut durum (v132)

- **Tek komut:** `bash hepsi.sh`. Bash gerektiriyor, Windows'ta çalışmıyor; grup ve makine okur sonuç yok.
- **Proje dışı dosyalar:**
  - `../kat/mimari.dxf` ve `../m1/test_mimari.dxf`: altin/dxf'teki dosyalarla bayt bayt aynı.
  - `../xt/test_ga.xlsx`: gerçek müşteri adı içeriyor.
  - `/tmp/...` sabit yolları.
- **Çalışma klasörü bağımlılığı:** `shots/`, `altin/yerel`, `../kat` gibi yollar çalışma klasörüne göre çözülüyordu. Test başka klasörden başlatılınca kırılıyordu.
- **Gizli veri sessizce atlanıyordu:** kullanıcının gerçek projeleri (altin/yerel) bu makinede yoksa ilgili denetimler hiçbir şey söylemeden atlanıyordu. Rapor bunları "geçti" gibi gösteriyordu.
- **"39 test":** test_dogrulama.js'in 39 denetimi. Beklenen değerlerin çoğu testin içinde aynı formül JavaScript'le yeniden yazılarak bulunuyordu. Programla aynı yanlış formül iki yerde de olsa test geçerdi.
  - Seçicilik bölümündeki zincir denetimi yalnız UYGUN satırda çalışıyordu. O girdide UYGUN satır yoktu: **0 denetim**.

## 2. Yapılanlar

| Dosya | Değişiklik |
|---|---|
| package.json (yeni) | `npm test`, `npm run test:hizli`, `npm run test:liste`, `npm run build`. `npm install` Playwright'ı ve CDN kütüphanelerinin yerel kopyalarını (node/) kurar |
| test/calistir.js (yeni) | Node ile çalışır (bash gerekmez). Derler, test sayfalarını üretir, testleri **10 grupta** çalıştırır. Grup tablosu, `test/sonuc.json`; kalan varsa çıkış kodu 1. `--grup=hesap,veri`, `--hizli`, `--liste`. Playwright yoksa tarayıcı testleri "atlandı" sayılır, geçti sayılmaz |
| Tüm test dosyaları | İlk satır `process.chdir(__dirname)`: hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır |
| tpapp, zpapp, katz, kt2, m1app, aydapp | Proje dışı çizimler yerine aynı içerikli altin/dxf dosyaları |
| kuralapp, depoapp | `/tmp` yerine işletim sisteminin geçici klasörü (`os.tmpdir()`) |
| tasma3, test_veri, test_kural, altin/altin.js | Gizli veri yoksa `ATLANDI …` satırı yazılır; çalıştırıcı bunu raporda gösterir |
| altin/bagimsiz.py (yeni) | Beklenen değerlerin **Python ile bağımsız** hesabı (calc.js'ten ve JS'ten hiçbir şey okumaz) → altin/bagimsiz_beklenen.json (36 kalem: değer, tolerans, formül, kaynak) |
| test_bagimsiz.js (yeni) | calc.js sonuçlarını bu bağımsız değerlerle, kalem başına toleransla karşılaştırır (39 denetim). test_dogrulama.js'teki elle yazılmış sabitin de doğruluğuna bakar |
| test_dogrulama.js | 9. bölüm: seçicilik açık beklenen değerlerle (UYARI / KRİTİK / UYGUN zincirleri). 39 → 43 denetim |

## 3. Gruplar

| Grup | Testler |
|---|---|
| hesap | test_dogrulama, test_bagimsiz, altin (altın çıktı), test_kural, test_aydinlatma, foy |
| veri | test_veri, test_adlar |
| abone/kat | katapp, katz, tasma3, yerlesimapp |
| mimari | test_mimari, test_hiz, m1app, mimapp, kuralapp |
| güzergâh | test_guzergah, rotapp, tpapp, aydapp, aydkatapp |
| zayıf | test_zayif, zapp, zpapp, yanapp |
| kolon şeması | altsema, bapp, bapp2, hidapp |
| PDF/DXF | altpdf, gapp, villa2, zt, zt2, kt2 |
| kaydet/geri yükle | test_depo, depoapp |
| uçtan uca | test.js (+ tpapp, gapp, depoapp kendi gruplarında uçtan uca akışlardır) |

## 4. test_dogrulama.js'in 39 denetiminin bağımsız doğrulaması

Tür:
- **B:** beklenen değer Python'da ayrı hesaplandı, test_bagimsiz ile karşılaştırılıyor.
- **B-N:** nitel karar Python'da ayrı verildi.
- **İ:** programın kendi çıktıları arasındaki tutarlılık. Dış kaynakla doğrulanamaz, kural denetimi.
- **F:** fiziksel yön / sıralama (her zaman doğru olmalı).
- **Y:** yarı bağımlıydı, bu sürümde bağımsız hâle getirildi.

| # | Denetim | Beklenen (bağımsız) | Tolerans | Tür | Kaynak |
|---|---|---|---|---|---|
| 1 | Yıldırım Ng | 4,02379 | %0,05 | B | TS IEC 61024-1-1 Ek C: 0,04·Td^1,25 |
| 2 | Ae | 12.856,88 m² | %0,05 | B | L·W + 6H(L+W) + 9πH² |
| 3 | Nd | 0,025867 | %0,05 | B | Ng·Ae·C1·10⁻⁶ |
| 4 | Nc | 0,0055 | %0,05 | B | 5,5·10⁻³ / (C2..C5) |
| 5 | E | 0,78737 | %0,05 | B | 1 − Nc/Nd |
| 6 | Koruma gerekli | evet | tam | B-N | Nd > Nc |
| 7 | Seviye IV | IV | tam | B-N | E ≤ 0,80 |
| 8 | Küçük bina gerekmez | hayır | tam | B-N | Nd = 0,00273 < 0,0055 |
| 9 | Aydınlatma A | 24 m² | %0,05 | B | a·b |
| 10 | h | 2,5 m | %0,05 | B | H − 0,5 (program kabulü) |
| 11 | k | 0,96 | %0,05 | B | a·b / [h(a+b)] |
| 12 | n | 8 | tam | B | ⌈7,576⌉ |
| 13 | P | 288 W | %0,05 | B | n·W |
| 14 | Kompanzasyon gerekli | evet | tam | B-N | 30 kW ≥ 29 kW (eşik "şablon" durumunda, KURALLAR.md) |
| 15 | Qc | 18,2252 kVAr (program 18,23, yuvarlanmış) | %0,1 | B | P(tanφ1 − tanφ2) |
| 16 | Kademe toplamı ≥ Qc | — | — | İ | |
| 17 | Kademe fazlası < 5 kVAr | — | — | İ | program kuralı |
| 18 | Kademeler toplamı = Qk | — | %0,01 | İ | |
| 19 | 20 kW'ta gerekmez | hayır | tam | B-N | |
| 20 | Şantiye I1 | 1,67326 A | %0,01 | B | P/(1,73·U), program 1,73 kullanır (Excel ile aynı) |
| 21 | I2 | 1,36364 A | %0,01 | B | P/U |
| 22 | I toplam | 2,12960 A | %0,01 | B | |
| 23 | %e | 0,14467 | %0,01 | B | 0,0124·L·P/S |
| 24 | Rk | 1.666,67 Ω | %0,01 | B | 50 V / 30 mA |
| 25 | Re1 | 29,7896 Ω | %0,01 | B | ρ/(2πL)·ln(4L/d), Topraklamalar Yön. |
| 26 | Re (2 çubuk) | 14,8948 Ω | %0,01 | B | R/2 (karşılıklı etki ihmal: program kabulü) |
| 27 | AG bağlantı %e | 1,28328 | %0,01 | B | |
| 28 | AG bağlantı I | 39,3092 A | %0,01 | B | P/(√3·U·cosφ) |
| 29 | Al %e | 0,245892 | %0,01 | B | c = 0,0198 |
| 30 | 10 kA kaynak | 10,0004 kA | %0,1 | B | IEC 60909-0 |
| 31 | Zs | 25,4025 mΩ | %0,1 | B | **Not:** test_dogrulama ZQ = 25,4034 bekliyordu (R/X ayrımını yok sayan yaklaşık değer, fark %0,004). Bağımsız hesap √(RQ²+XQ²) ile programla tam aynı |
| 32 | Pano Ik < kaynak Ik | — | — | F | |
| 33 | Ik,min < Ik,pano | — | — | F | cmin < cmax |
| 34 | 630 kVA sınır | sonsuz şebeke 25,006 kA'nın altında, %90'ının üstünde | — | Y → B-N | Python'da ayrı |
| 35 | Büyük trafo büyük Ik | — | — | F | |
| 36 | Kablo Rk | 26,7857 mΩ (L = 15 m, S = 10 mm², κ = 56) | %0,01 | Y → B | L ve S artık açık beklenti |
| 37 | Kablo Xk | 1,2 mΩ | %0,01 | Y → B | x′ = 0,08 mΩ/m |
| 38 | Pano Ik | 6,4312 kA | %0,01 | Y → B | Rs, Xs, Rk, Xk bağımsız hesaplandı |
| 39 | Seçicilik satırı var | — | — | İ | 9. bölümde açık değerlerle güçlendirildi (4 yeni denetim) |

**Özet:**
- 39 denetimin 23'ü bağımsız sayısal değerle (B), 6'sı bağımsız nitel kararla (B-N; 34. denetim yarı bağımlıydı), 3'ü yarı bağımlıydı ve şimdi bağımsız sayısal (36–38).
- 4'ü iç tutarlılık (İ), 3'ü fiziksel yön (F).
- Bağımsız hesapla program arasında **tolerans dışı fark yok**. Tek bulgu: 31. denetimin kendi beklentisinin yaklaşık olması.

Sınır: Bağımsız hesap formülü yeniden uygular. Formülün kendisinin doğru olduğu standarda (kaynak sütunu) dayanır; standart metniyle satır satır karşılaştırma kullanıcı / denetçi işidir.

## 5. Test sonuçları

**Yerinde hızlı koşu** (`node test/calistir.js --hizli`, kök dizinden başlatıldı): **17 geçti, 0 kaldı.**

**Taşınabilirlik koşusu 1:**
- Proje, kişisel veri çıkarılarak `…/tasinabilir_deneme/BEY PROJE çalışma/` klasörüne kopyalandı: boşluk ve Türkçe karakterli yol, Playwright dışında hiçbir şey ortak değil.
- Çalıştırıcı `/tmp`'den başlatıldı. Sonuç: **29 geçti, 10 kaldı.**
- **Neden:** Kalan 10 testin hepsi DXF ya da Excel yükleyen tarayıcı testiydi. Bu makinede dil ortamı (LANG) tanımsız; Chromium ASCII dışı karakterli yoldaki dosyayı seçtirince seçim sessizce boş kalıyor. Aynı HTML ASCII yolda ve boşluklu yolda çalıştı, "…/çalışma/…" yolunda çalışmadı; `LANG=C.UTF-8` ile çalıştı.
- **Uygulamanın hatası değil**, test ortamının. Kullanıcı dosyayı tarayıcının kendi penceresinden seçer.
- **Atlanan adımlar:** Gizli veriye dayanan 3 adım "atlandı" olarak raporlandı (altın çıktı, test_kural ve test_veri'de yerel gerçek projeler). tasma3'teki Excel içe aktarma adımı da atlandı.
- **Düzeltme (v134'e girdi):** Çalıştırıcı ve hepsi.sh, dil ortamı tanımsızsa alt süreçlere `LANG=C.UTF-8` verir.

**Taşınabilirlik koşusu 2** v134 ağacıyla yapıldı; sonucu v134_riskler.md'nin sonunda.
