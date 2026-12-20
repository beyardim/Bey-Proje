# v130: Zayıf akım sistemi (görev §11)

## 1. Mevcut durumun teknik analizi (v129)

**Tesisat planı (kat.js):**
- 18 zayıf akım türü vardı: data, telefon, TV, F/O, diafon, kapı paneli, zil, zil butonu, duman dedektörü, ihbar butonu, siren, çıkış armatürü ve 6 kutu türü.
- 6 sistem vardı (`ZSIS`).
- `zayifHatlar`: her sistemin tüm cihazları, plandaki **tek** varsayılan kutuya bağlanıyordu. Kutu, cihazların ağırlık merkezine en yakın olandı. Kablo boyu sistemin topolojisinden hesaplanıyordu (yıldız ya da seri).
- `zayifSay`: cihazları kat bölgesine göre sayıyordu.

**Kolon şeması (sema.js `zayifHesap`):**
- BTK şartnamesine göre daire başına data / TV / F/O / diafon adetleri vardı; plandan gelen sayı varsayılanın önüne geçiyordu.
- Ortak alan, asansör gibi aboneler şemaya alınmıyordu.
- Kamera yalnız elle seçilen "Var" ve elle yazılan adetle gösteriliyordu.
- Yangın algılama kat kat plandan alınıyordu.

**Plan-şema karşılaştırması (sema.js `zayifPlanKontrol`):** data, TV, F/O ve diafon için daire bazında; yangın için kat bazında.

## 2. Tespit edilen problemler

| # | Problem |
|---|---|
| 1 | Ortak alan panosuna bağlı plandaki data / TV prizleri şemaya geçmiyordu ("daire şemaya alınmamış" hatası) |
| 2 | Dedektörün mahal türüne uygunluğu denetlenmiyordu (mutfakta duman dedektörü, banyoda dedektör) |
| 3 | Dedektör kapsaması (algılama yarıçapı) denetlenmiyordu |
| 4 | İhbar butonu yürüme mesafesi denetlenmiyordu; montaj yüksekliği 1,4 m idi (yönetmelik 1,1–1,3 m) |
| 5 | Siren ses düzeyi denetlenmiyordu |
| 6 | Kaçış kapılarında çıkış armatürü denetlenmiyordu |
| 7 | Isı dedektörü, kamera ve kayıt cihazı (NVR) türü yoktu; plandaki kamera sayısı şemaya geçmiyordu |
| 8 | Cihaz ile kutu arasındaki bağ veri modelinde yoktu, her şey hesapla bulunuyordu (kullanıcı değiştiremiyordu) |
| 9 | Kat ve daire bazında toplu cihaz sayımı tablosu yoktu |

## 3. Değiştirilen kaynak dosyaları

| Dosya | Değişiklik |
|---|---|
| kat.js | **Türler:** isidedektor, kamera, nvr; yanbtn yüksekliği 1,2 m. **Sistem:** ZSIS.kamera; araç grupları. **Semboller:** ısı dedektörü ve kamera çizimi. **zayifHatlar:** cihazın seçili kutusu (`q.kutu`), kutuya göre gruplama, cihaz başına bağ ve kablo boyu. **Yeni fonksiyonlar:** `zayifBaglantilar`, `yanginDenetim`, `yanginOner`, `cikisKapilari`, `mahalYangin`, yardımcılar (`odaNoktalari`, `odadaMi`, `yurume`, `duvarSay`) |
| kurallar.js | `yangin.duman.R`, `yangin.isi.R`, `yangin.buton.yurume`, `yangin.buton.h`, `yangin.siren.dB`, `yangin.siren.hesap`, `yangin.mahal` |
| sema.js | Ortak alan düğümü; kamera sayısı plandan; ısı dedektörü malzeme, yangın satırı ve kat bloğunda; kamera plan-şema satırı |
| app/60_tesisat_plani.js | Yangın algılama bölümü (oda tablosu, sorunlar, 4 öneri düğmesi, öneri çizimi); cihaz listesi; "Bağlı kutu" seçimi; `tpZayifOzet`: kamera / NVR sayısı ve tekrarlı kat kopyaları, ısı dedektörü |
| app/50_sema_zayif.js | Kat ve daire bazında cihaz sayımı tablosu |
| app/90_arayuz.js | `tpYanOner`, `tpYanEkle`, `tpYanKapat` |
| test_zayif.js, yanapp.js, hepsi.sh | Testler |

## 4. Veri modeli

```
sembol (zayıf akım cihazı) = { id, t, x, y, r, kutu?: <kutu sembolünün id'si> }
```

`kutu` boşsa sistemin varsayılan kutusu kullanılır. Plana göre öncelik sırası: data için zpano > ktk > btk > telkutu; kamera için nvr > ktk > btk…

`zayifBaglantilar(pl)` her cihaz için şunu verir: `{ id, t, sis, kutu, kutuT, secili, kablo, L }`. Plan → abone / kat / şema satırı bağı v128'den beri `planZayif.sembol[id]`'dedir. Böylece her cihaz için bir zincir kurulur:

**cihaz kimliği → bağlı kutu → kablo → abone / kat → kolon şeması satırı**

Kullanıcı arayüzde "Zayıf akım cihaz listesi" tablosunda bu zinciri görür.

## 5. Kurallar ve kaynakları

| Kural | Değer | Kaynak | Durum |
|---|---|---|---|
| Duman dedektörü algılama yarıçapı | 6,2 m | EN 54-14 md. 6.5.2.3 | standart |
| Isı dedektörü algılama yarıçapı | 4,5 m | EN 54-14 md. 6.5.2.2 | standart |
| İhbar butonuna yürüme | ≤ 30 m | TS CEN/TS 54-14 (yönetmelik yatay erişim 60 m: metinden doğrulanmadı) | standart |
| Buton yüksekliği | 1,1–1,3 m (tercih 1,2) | EN 54-14 6.5.4 ve yönetmelik | standart |
| Siren | ≥ 65 dB(A); uyuyan kişi ≥ 75 dB(A) | EN 54-14 6.6 | standart |
| Siren tahmini | 100 dB @ 1 m, duvar başına −10 dB | katalog / tipik | varsayım |
| Mahal türü | mutfak, kazan, çamaşır, otopark: ısı; banyo, WC, duş: yok | EN 54-14'ün yanlış alarm ilkesi | varsayım |

Standart değerlerin kaynağı: EMO ETUK 2023 bildirisi (V. Aktaş, "Yangın Algılama ve Yangın Alarm Sistemlerinin EN54-14 Standardı Doğrultusunda Tasarım ve Uygulama Yöntemleri", emo.org.tr/ekler/e59cd57158866fd_ek.pdf).

## 6. Yöntem

- **Kapsama:** Odanın oda ızgarasındaki noktaları 0,5 m aralıkla örneklenir. Her nokta, odadaki uygun bir dedektörün algılama yarıçapı içinde olmalıdır (düz yatay mesafe, düz tavan).
- **Öneri:** Kare dizilimde aralık ≤ R·√2 alınır (duman 8,8 m, ısı 6,4 m; EN 54-14 ile aynı). Oda kutusu nx × ny'ye bölünür; oda dışına düşen noktalar atılır.
- **Yürüme:** Butonlardan başlayan çok kaynaklı BFS, güzergâh ızgarasında yapılır. Duvar ve pencere kapalı, kapı açıktır. Odanın en uzak noktası alınır.
- **Siren:** Lp = L₁ₘ − 20·log₁₀(d) − n·kayıp. d: siren ile oda merkezi arası (≥ 1 m); n: düz çizginin kestiği duvar sayısı.
- **Kaçış kapısı:** Bir yanı bina dışına düşen ya da merdiven kutusuna 1,5 m yakın kapı. Çıkış armatürü kapıya 2 m yakın olmalıdır.

## 7. Test senaryoları ve sonuçları

`node test_zayif.js` → **50 geçti, 0 hata**:

1. **Türler ve araçlar:** yeni türler var; buton yüksekliği 1,2 m.
2. **Mahal türü:** mutfak → ısı, banyo / WC → yok, salon → duman.
3. **Kutu bağı:**
   - Varsayılan: tek kutu.
   - Seçilen kutu: iki grup, `secili` işaretli.
   - Yıldız cihaz kablosu el hesabıyla aynı: (1 + 1 + 2,4 + 1,2) × 1,1 = 6,16 m.
   - Olmayan kutu seçilirse varsayılana döner ve uyarır.
   - Cihaz listesinde her cihazın kimliği ve kutusu var.
4. **Yangın (sentetik 5 odalı plan):**
   - Yalnız panel varken 4 kuru odada "dedektör yok"; ayrıca buton ve siren yok hatası.
   - Öneri: mutfağa ısı dedektörü, banyoya yok, toplam 4 dedektör.
   - Öneriler eklenince hata kalmıyor; her odada kapsama %100, yürüme ≤ 30 m.
   - Mutfağa duman dedektörü ya da banyoya dedektör konursa uyarı.
   - Köşedeki tek dedektör salonu kapsamıyor.
   - Kurallar kurallar.js'ten okunuyor.
5. **Kolon şeması:**
   - Ortak alan plandan şemaya alınıyor (data 2, TV 1), daire sayısına katılmıyor.
   - Kamera plandan geliyor (3); "Hayır" seçiliyken planda varsa HATA; elle girilen adet önce geliyor.
   - Isı dedektörü malzemede ve plan-şema satırında.
   - Şema hatasız çiziliyor.

`node yanapp.js` (tarayıcı):
- Yeni araçlar var.
- Panel konup 4 öneri eklenince yangın tablosunda "MUTFAK … ısı 1 %100" görünüyor ve kritik sorun kalmıyor.
- Geri al çalışıyor.
- Cihaz listesi var; "Bağlı kutu" seçimi listeye "(seçildi)" olarak yansıyor.
- Sonuç: hata [].

## 8. Geriye dönük uyumluluk

- Eski planlarda `kutu` alanı yoktur; davranış v129 ile aynıdır.
- Rota önbellek anahtarı ilk grup için değişmedi.
- Altın çıktı testinde yalnız yeni alanlar eklendi (`ortak`, `kameraN`, `kameraKay`); `YOKSAY` ile 39 çıktı birebir aynı çıktı, taban yeniden kaydedildi.
- **Davranış değişikliği 1:** ihbar butonu yüksekliği 1,4 → 1,2 m. Yangın hattı kablo boyu buton başına 2 × 0,2 m uzar.
- **Davranış değişikliği 2:** Ortak alan panosuna bağlı planda data, TV ya da F/O prizi varsa ortak alan artık şemaya kendiliğinden alınır. "Şemaya al: Hayır" ile kapatılabilir.
