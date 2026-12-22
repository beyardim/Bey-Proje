# v185 — Periyodik Kontrol Raporları sayfası + ana giriş ekranı

## Yapılanlar
- **Ana giriş ekranı** kaynağa işlendi (sablon.html): Proje Hazırlama / Mühendislik Araçları; gerçek BEY logosu; ana sayfa düğmesi. Test: tpana.js (12/12).
- **Periyodik Kontrol Raporları** (Mühendislik Araçları → yeni kart): 11 resmî 2026 şablonu
  (iç tesisat gözle kontrol, AG topraklama, doğal gaz topraklama, yıldırımdan korunma, yangın algılama, akümülatör,
  katodik koruma, jeneratör, EV şarj, Y.G. işletme sorumluluğu bina/direk tipi).
- Şablonlar orijinal .docx olarak gömülü (rapor_sablon.js, ~940 KB); `rapor_sablon_uret.py` yapıyı (tablo, hücre, boş alan,
  seçenek grubu) çıkarır. Çıktı = şablonun kendisi; yalnız boş hücrelere değer yazılır, seçilen ○ → ● olur (seçili seçenek ayrıca kalın).
- Form: şablon tablolarını birebir yansıtır; boş alan sayacı ve ilerleme çubuğu; "Eksikleri göster"; "Boşlara — yaz";
  firma/adres/sicil gibi ortak alanlar yeni raporda otomatik dolar; ölçüm cihazı kütüphanesi (kalibrasyon süresi dolmuşsa uyarı);
  otomatik kayıt (localStorage) ve .json yedek / içe aktarma.
- Eksiksizlik kuralı: etiketli satırlardaki her boş alan ve her seçenek grubu zorunlu sayılır; ölçüm ızgarası satırı, içinde bir
  hücre dolduysa tamamen zorunlu olur (kullanılmayan boş satırlar eksik sayılmaz).

## Test (tprapor.js — 119/119)
Her şablon için: satır/ızgara uyumu; formda her boş hücre ve seçenek grubu için girdi; boş rapor eksik gösterir; tam doldurunca eksik 0;
girilen her değer .docx içinde; ○→● dönüşümü; çıktı XML geçerli ve dosya sayısı korunur; LibreOffice dosyayı açıp PDF üretir.
UI: yazınca sayaç, seçenek işaretleme, eksik vurgusu, kayıt ve yenileme sonrası kalıcılık.

## Bilinen sınırlar (dürüst)
- Microsoft Word'de açılış denenmedi (yalnız LibreOffice). Geçerli OOXML üretildiği test edildi; Word ile ilk denemede kontrol edin.
- Fotoğraf ve imza alanı yok; Word'de elle eklenir. PDF çıktısı yok (Word'den PDF alınır).
- Seçilen ilk-sıradaki seçenek (paragraf madde işaretli) için madde işareti ● kopya listeye çevrilir; Word'de görünüm LibreOffice'ten az farklı olabilir.
- Raporlar yalnız tarayıcıda saklanır; tarayıcı verisi silinirse gider → .json yedek alın.
- Kriter/sınır değerleri uygulamada hesaplanmaz; yalnız veri girişi ve eksiksizlik denetimi yapar.
- Telefonda tablo yatay kaydırılır; dokunmatik denenmedi.

## Ek (v185 devamı)
- PDF çıktısı (jsPDF + autoTable, şablon tablolarını çizer) ve fotoğraf ekleme (IndexedDB; Word + PDF sonuna eklenir). Test: tprapor2.js 14/14.
- Tesis kaydı, geçen yıldan yalnız kimlik alanlarını doldurma, tutarsızlık denetimi (kalibrasyon/tarih mantığı). Test: tprapor3.js 15/15.
- İmza kutusu (Pointer Events), kaşe/mühür görseli, kayıtlı imza, telefon kamerası girdisi; imza “İmzası” hücresine Word ve PDF'te yerleşir. Test: tprapor4.js 23/23.
- Sınır: çizilmiş imza güvenli elektronik imza (5070) değildir; dokunmatik cihazda denenmedi (Pointer Events ile yazıldı, fare ile test edildi); kayıtlar hâlâ yalnız tarayıcıda.
- Tesis sayfası, tesis kodu (6 karakter), QR etiketi (PNG + A6 PDF; qrcode-generator, MIT), uygulama içinden QR okuma (BarcodeDetector varsa) veya kod yazma, `#t=KOD` bağlantısıyla doğrudan açma.
- Hesaba bağlı depo ile eşitleme (data/users/<uid>/_rapor/d): raporlar, tesisler, cihazlar, imza, fotoğraf (parçalı); son yazan kazanır; silme yayılır. Test: tprapor5.js 20/20 (sahte depoyla iki cihaz).
- Doğrulanamayanlar: gerçek claude.ai hesabında eşitleme; telefon kamerasıyla QR'ın claude.ai içinde `#t=` parçasını koruyup korumadığı (korumazsa uygulama içi “QR tara / kod gir” kullanılır).
- Araçlar sayfasından 6 kısayol kartı (Hesaplar … Kontrol) kaldırıldı; geriye Periyodik Kontrol Raporları kartı ve dış bağlantı kaldı.
- Ölçüm/kontrol tablolarında satır ekleme ve silme (iç tesisat 3 tablo, AG topraklama 1, katodik 1): etiketsiz, aynı yapıda ≥3 boş hücreli art arda satır blokları otomatik tanınır. Word'de satır klonlanır/silinir, PDF ve eksik sayacı buna uyar. Test: tprapor6.js 19/19.
- Satır kopyalama (satırı hücre değerleriyle hemen altına çoğaltır) ve “No.” sütununun otomatik sıra numarası (form, Word, PDF; yalnız içeriği olan satırlarda yazılır; eksik sayılmaz). Test: tprapor7.js 14/14. “No.” sütunu olmayan tablolarda (katodik) numara üretilmez.

## Satır eylemleri ve seçenek kutuları düzeni
- Satır kopyala/sil düğmeleri "No." hücresinden çıkarıldı; tablonun en sağına, son sütunun dışına alındı (yükleme tablosu gibi).
- Seçenek (kutucuk) grupları grid düzenine alındı: sabit 16 px kutu, düzgün hizalı sütunlar, kısa Var/Yok grupları tek satırda.
- Test: tprapor 1-7 geçti. Görsel kontrol yalnızca Chromium'da yapıldı.

## Başlık süs hücreleri, "...." yazı girişi, eksik PDF
- Başlık satırının iki yanındaki boş (logo) hücreler artık forma girdi olarak çıkmıyor; şema üreticisi bunları süs hücresi sayıyor.
- Seçenek metinlerinde "....." / "…" geçen yerler (örn. "Tip ....", "Nominal Akım .....", "... kV") için yazı kutusu eklendi; değer Word'de noktaların yerine, PDF'de etikete yazılır. Yazınca kutucuk otomatik işaretlenir. Anahtar: `<hücre anahtarı>#<seçenek no>`.
- Eksik/tutarsız raporda PDF için iki ayrı onay istenir (1/2, 2/2).
- Test: tprapor 1-8 geçti (tprapor8 yeni). Word çıktısı yalnızca LibreOffice ve XML kontrolüyle doğrulandı, Microsoft Word'de denenmedi.

## Şablon seçim ekranı
- Kartlardaki "N alan · N seçenek grubu" alt yazısı kaldırıldı; şablonlar 4 gruba ayrıldı (Tesisat, Topraklama ve koruma, Enerji ekipmanı, Yüksek gerilim), grup rengi sol kenarda, üstte arama kutusu.

## Kayıt yönetimi (seç, arşivle, yedekle, sil)
- "Kayıtlı raporlarım": Aktif/Arşiv sekmeleri, satır başında seçim kutusu, "tümünü seç", toplu Arşivle / Arşivden çıkar / Seçilileri yedekle / Seçilileri sil (kalıcı silmede onay; fotoğraf-imza-kaşe de silinir; silinenler eşitlemede mezar taşıyla tutulur).
- Arşiv bayrağı `R.ar`; arşivdeki rapor tarayıcıda (ve bulut eşitleme açıksa orada) durur, aktif listeden çıkar.
- JSON yedekleri artık fotoğraf/imza/kaşeyi base64 olarak içerir ve içe aktarırken geri yükler (önceden yalnız metin alanları yedekleniyordu).
- Test: tprapor9 (10/10), diğerleri geçti. Fotoğraflı yedeğin içe aktarma turu otomatik testte yok; elle denenmedi.

## Kayıt kartları ve uygunluk işaretleri
- Kayıtlı raporlar, BEY projelerindeki kart biçimine alındı: durum etiketi, ilerleme çubuğu, "Seç" kutusu, Aç / Arşivle / Sil düğmeleri (Sil için kartın içinde "Silinsin mi? Evet / Vazgeç" onayı).
- Şema üreticisi `degerlendirme_isaretle`: "Değerlendirme" başlıklı sütunların altındaki alanlar `dv`, yg-bina/yg-direk "UYGUN / UYGUN DEĞİL" sütunları `dg` olarak işaretlenir. Başlıksız devam tabloları (katodik, şarj) önceki tablonun sütununu sürdürür; "Fotoğraf tarihi/no" hücreleri hariç.
- Formda `dv` hücreleri ✓ Uygun / ✗ Uygun Değil / – Uygulanamaz düğmesi olur; hücreye şablonun ifadesi yazılır: çoğu şablonda tam ifade, katodik/şarj başlığında "(U)/(UD)/(X)" olduğu için kısaltma, yangında U/UD/UG. `dg` hücrelerinde ✓ veya ✗ işareti hücreye "X" yazar, aynı satırdaki diğer işaret kalkar.
- Kapsam dışı (bilinçli): doğal gaz şablonundaki UYGUN / UYGUN DEĞİL hücreleri doldurulan alan değil etiket; ag-topraklama "Sonuç (Uygunluk notu)" sütunları serbest metin kaldı.
- Test: tprapor10 (9/9) ve önceki testler.

## YG işletme formları: orijinal görünümlü PDF, ortalı kalın X
- yg-bina / yg-direk için ayrı PDF çizicisi (`pdfYg`): Times benzeri (Liberation Serif, alt kümeli, SIL OFL) yazı tipi, beyaz zeminli ince siyah çizgili tablo, ortalı 3 satır başlık, "Diğer:" ve imza bloğu (TESİS YETKİLİSİ / YG İŞLETME SORUMLUSU), tek sayfa. Diğer şablonların PDF'i eski genel biçimde kaldı.
- Şema üreticisi hücre içi paragrafları '\n' ile ayırır (örn. "Eden\nKuruluş"); önceden sözcükler yapışıyordu.
- ✓/✗ sütunlarındaki X: Word'de yatay-dikey ortalı, kalın, 12 pt; PDF'te de ortalı ve kalın.
- Bilinçli fark: kullanıcının gösterdiği örnek formdaki üst turkuaz "…Hizmetleri-2024" başlık satırı yüklenen 2026 şablonlarında yok; eklenmedi.
- Test: tprapor1-10 geçti; YG PDF'i görsel olarak orijinalin LibreOffice çıktısıyla karşılaştırıldı (tek sayfa).

## Kusur/sonuç otomasyonu, saha modu, benzerinden başla, yapıştırma, ses (v185 devamı)

- **Gömülü PDF kitaplığı:** jsPDF + autotable `vendor/` altından `build.py` ile HTML'e gömülür; ağ olmadan PDF üretilir (tprapor15). Eski xlsx özelliği hâlâ CDN'den yüklenir (bu özelliğe dokunulmadı).
- **"Diğer:" alanı (YG formları):** serbest metin; Word'de "Diğer:" paragrafının sonuna, PDF'te aynı satıra yazılır.
- **Kusur paneli (tprapor11):** "Uygun Değil" işaretlenen maddeler (dv: Uygun Değil/UD, dg: ✗ sütunu) otomatik listelenir; her biri için derece (hafif * / ağır **) + açıklama; elle "Kusur ekle". Metin `R.v.kusur`'a (ve tablolu şablonlarda kusur hücresinin anahtarına) "n. madde: açıklama (*/**)" olarak yazılır; elle düzenlenirse otomatik üretim durur ("Otomatiğe dön").
- **Sonuç hükmü:** ağır kusur → UYGUN DEĞİLDİR; hafif/kusursuz ve tüm değerlendirme maddeleri cevaplanmış → UYGUNDUR; aksi halde şablondaki iki seçenekli cümle olduğu gibi kalır. Elle seçim ("Otomatik / Uygundur / Uygun değildir") önceliklidir. Hafif kusur yoksa "hafif kusurlar..." notu ve yazarlara yönelik talimat parantezi çıkarılır. Word'de cümle, çalıştırmalar (run) boyunca değiştirilir.
- **Başlığı yüzen şekil olan şablonlar (AG topraklama, yıldırım, jeneratör):** kusur metni Word'de "KUSUR AÇIKLAMALARI" başlığının bağlı olduğu paragrafın altına akış içinde eklenir; "Notlar" kutusu varsa metni "Notlar:" ön ekiyle kusur metninin altına yazılır (mavi kutular sabit yükseklikte şekil olduğundan içine yazılmadı). PDF'te bu şablonlar için ayrı "KUSUR AÇIKLAMALARI" / "NOTLAR" bölümleri çizilir.
- **Toplu "Uygun yap" (tprapor12):** değerlendirme tablolarının üstünde; yalnız boş maddeleri doldurur, dolulara dokunmaz.
- **Saha modu:** tam ekran, madde madde büyük ✓ ✗ – düğmeleri, önceki/sonraki/sıradaki boş; cevap sonrası otomatik ilerler. Uygulama genelindeki `.ana` sınıfı kullanılmaz.
- **Benzerinden başla (tprapor13):** kayıt kartında; değerleri ve satır bloklarını kopyalar, fotoğraf/imza/kaşe kopyalanmaz, başlığa "(kopya)" eklenir.
- **Excel'den yapıştır:** sütunlu ölçüm tablolarında; sekme-ayrımlı metin soldan sağa alanlara (No. sütunu otomatik atlanır), gerekirse yeni satır eklenir.
- **Fotoğraf-madde bağı:** her fotoğrafa madde seçilebilir; Word/PDF alt yazısı "madde — açıklama" olur.
- **Sesle yazma (tprapor14):** kusur açıklaması, notlar ve "Diğer" alanlarında 🎤 (tarayıcının Türkçe konuşma tanıması; destek yoksa düğme gizlenir). "⏭ Sıradaki boş alan" düğmesi.
- **Sınırlar:** MS Word'de denenmedi (LibreOffice + XML denetimi); gerçek telefon/kamera/mikrofon denenmedi (konuşma tanıması test ortamında taklit edildi); kusur eşik/limit değeri otomatik değerlendirmesi (madde 3) yapılmadı — ÇSGB/EMO kriter belgeleri gerekir.

## Kompanzasyon tek hat şeması (pafta)
- sema.js `kompTekHatCiz`: yalnız `R.komp.gerekli` iken Elektrik paftasına blok ekler (PDF + DXF). Besleme TMŞ + kablo → AT (R.komp.ctPrimer/5 A) → röle ve cosφ → kompanzasyon barası → her kademede otomat, kontaktör, NYAF kablo, kondansatör (kVAr = R.komp.kademeler) ve "OTOMATİK" ayracı.
- Koruma/kontaktör/kesit seçimi yalnız çizim içindir (otomat ≥1,6×In, kontaktör ≥1,5×In); hesap motoru değişmedi. Örnek Drawing1.dxf düzenine benzetilmiştir, birebir kopya değildir.

## Kompanzasyon mevzuat entegrasyonu
- Kaynaklar: EPDK Kurul Kararı 10961 md. 13 (RG 30.04.2022) ve Elektrik Projelerinin Hazırlanması Tebliği (RG 17.02.2000/23967). ahateknoloji.com sayfasındaki "9 kW / 30 kW" kaynaksız ve güncel karara uymuyor; 9 kW tebliğdeki "15 kW kurulu + 9 kW bağlantı gücü" muafiyetinden gelir.
- calc.js `komp.reaktif` (muaf ≤15 kW; <50 kVA %33/%20; ≥50 kVA %20/%15), `komp.tebligZorunlu` (≥50 kVA), `komp.denetim` (cosφ2 0,95–1; kademe toplamı ≥5). Proje zorunluluk eşiği (29 kW, SEDAŞ uygulaması) DEĞİŞMEDİ.
- Hesaplar sekmesi ve pafta hesap kutusunda mevzuat/dikkat satırları; tek hatta sigorta ≥1,7×In, kontaktör 1,25–1,8×In; kurallar.js'e komp.muaf, komp.sinir50, komp.teblig50.
- Sınır: kurulu kW kVA yerine konur (cosφ=1 kabulü).

## "Kompanzasyon ekle" (SEDAŞ ticarethane, talep > 9 kW)
- Proje › Kompanzasyon › "Kompanzasyon ekle" (ayar.kompEkle='1'): konut dışı abonenin talep gücü 9 kW üstündeyse kullanıcı isteğiyle kompanzasyon (pano detayı + tek hat) pafta ve çıktılara eklenir. Otomatik uygulanmaz; 29 kW eşiği ayrıca geçerli. calc.js `komp.ekAday`, `komp.ekle`. kurallar.js `komp.ekle9` (varsayım, şartnameyle doğrulanmadı).

## Kompanzasyon tek hat: sembol/ölçü düzeltmeleri ve abone kartı sorusu
- Sigorta sembolü IEC biçimine (dikdörtgen + içinden geçen hat); etiketler çakışmasın diye TMŞ yazısı sağa hizalı, NYAF kısa ("3x4 NYAF"), kesit birimi alt nota alındı.
- Seçim kuralları: kademe sigortası ≈1,7×In (MEGEP / RG 23967), kontaktör 1,5×In (1,25–1,8), besleme TMŞ 1,5×In (termik ayar 1,3–1,5), kablo ≥1,43×In ve koruma akımı; kablo akımları Cu PVC borulu 3 yüklü iletken (2,5 mm² 21 A … 70 mm² 171 A). Eski tablo 25 A için 2,5 mm² veriyordu, düzeltildi; en küçük sigorta 16 A zorlaması kaldırıldı.
- Abone kartı: TİCARETHANE ve talep > 9 kW ise "Kompanzasyon tek hat çizilsin mi?" (kompTekHat: evet/hayir/boş). Evet → baz o abone, pafta + çıktıya eklenir. calc `komp.sorulacak` yanıtsızları listeler.

## Kompanzasyon tek hat: sigorta sembolü ve akım seçimi (kullanıcı örnekleri + kaynaklar)
- Kademe sigortası artık uygulamanın otomat sembolü (kutu + daire + 3 eğik çizik), değeri solda "3x16A".
- Seçim: kademe sigortası = 1,7×In → standart üst kademe (alt sınır yok; katsayı komp.sigK, kullanıcı örneğindeki 16 A alışkanlığı bilerek uygulanmadı); kontaktör = 1,5×In (en az 9 A); besleme TMŞ = 1,43×In; kablo = max(koruma akımı; 1,43×In) için Cu PVC borulu tablosu, en az 2,5 mm².
- Dayanak: kullanıcının Drawing1.dxf / _rnek_kolon.dxf / sembol_listesi.dxf örnekleri (tüm kademelerde 3x16A, 9A kontaktör, 3x2,5 NYAF, 15 kVAr için 3x32A TMŞ + 3x6 besleme), MEGEP (sigorta 1,7×In), pwcontrol ve kontrolkalemi seçim tabloları.

## Kompanzasyon: faz dengesine göre monofaze kondansatör önerisi
- calc.js: kompanzasyonlu abonenin tek fazlı yük payı (kurulu güçte, 3 fazlı "RST" olmayan hatlar) ≥ komp.monoOran (varsayılan %50, varsayım) ise komp.monoOneri.oner; denetim uyarısı yazılır.
- Proje › Kompanzasyon › "Dengesiz yük / şönt reaktör": boş = otomatik (öneriye uy), 1 = açık, 0 = kapalı. Açıkken tek hatta 3 monofaze kondansatör (0,83 kVAr) + SVC sürücü ve 3 şönt reaktör (1,5 kVAr) çizilir.

## Kompanzasyon: öneri ölçütü düzeltildi (araştırma sonrası)
- Monofaze kondansatör önerisi iki koşulla: tek fazlı yük payı ≥ komp.monoOran (%50, varsayım) VE faz dengelemesinden sonra dengesizlik > izin verilen (faz.dengesizlik, %15). Dengelenebiliyorsa trifaze yeter. Faz verisi yoksa öneri yok, "ölçüt sağlanamadı" uyarısı.
- Şönt reaktör + SVC ayrı seçenek (ayar.kompSvc), otomatik eklenmez; sayaç endeksi/ölçüm uyarısı yazılır. Kaynaklar: Datakom, Entes, teknoelektrik, delinetciler (dengesizlik → mono kondansatör; kapasitif ceza → şönt reaktör).

## Kompanzasyon: kontrol uyarısı, eşik kaynakları, kademe standardı, ana besleme dengesizliği
- Kontrol sekmesi: yeni KOMPANZASYON grubu — cevapsız "kompanzasyon tek hat" sorusu uyarı, kompanzasyon özet satırı ve denetim notları (ölçüt sağlanamadı, tebliğ, cosφ, kademe toplamı).
- komp.esik (29 kW) durumu "şablon" → "varsayım": hiçbir resmî kaynakta 29 kW yok. Bulunan dayanaklar: SEDAŞ Dağıtım Direktörü açıklaması (31.08.2018): işletmelerde sözleşme gücü 9 kW üstü kompanzasyon zorunlu (eski sınıflar 9–29,9 kW %33/%20, 30 kW üstü %20/%15 — 2022 EPDK 10961 ile 50 kVA ayrımına dönüştü); Enerjisa SSS: mesken/aydınlatma/tek faz/bağlantı gücü 9 kW'a kadar ve kurulu güç 15 kW'a kadar muaf. 29 kW değeri eski 9–29,9 kW sınıfından türemiş olabilir; 9 kW için "Kompanzasyon ekle" ve abone kartı sorusu kullanılır.
- Kademe standardı: 0,5 kVAr trifaze kondansatör gerçekten katalogda (Grup Arge GA7201, Entes CMD-400-0,5, Chint 799019). Seri: 0,5·1·1,5·2,5·5·7,5·10·12,5·15·20·25. 1:1:2:2:3:3 dizisinde birim 1 kVAr olunca 2 ve 3 kVAr tek kondansatör değildir; komp.kondansator ile standart kondansatörlerin toplamına ayrıştırılır (2 = 1,5+0,5; 3 = 2,5+0,5) ve tek hatta kademe altında gösterilir. Kural: komp.kondStd (katalog).
- Mono kondansatör ölçütü: dengesizlik = max(abone, ana besleme) (calc: ana.dengesizlik).

## Kompanzasyon eşiği 9 kW (kullanıcı kararı)
- komp.esik varsayılanı 29 → 9 kW, durum 'mevzuat' (SEDAŞ Dağıtım Direktörü 31.08.2018: işletmelerde sözleşme gücü 9 kW üstü kompanzasyon zorunlu; EPDK 10961 md.13: 9 kW'a dâhil muaf).
- Karşılaştırma kurulu güç yerine talep (sözleşme) gücü, kesin "üstü": gerekli = talep > 9 kW (9 kW dâhil muaf). Abone kartında açık "hayır" istisnadır; bu durumda denetim uyarısı yazılır.

## Periyodik rapor: işlevsiz görünen düğmeler (prompt/confirm/alert engeli)
- Belirti: "Yeni tesis", "Yeni cihaz kaydet", "Rapora uygula" vb. düğmelerde hiçbir şey olmuyor, listeler boş kalıyordu.
- Neden: yayınlanmış sayfa kutu (iframe) içinde çalışır; tarayıcı prompt/confirm/alert pencerelerini engeller (prompt boş, confirm "hayır" döner), yani kayıt hiç oluşmuyordu. Aynı neden Sil, Seçilileri sil, Boşlara "—" yaz, satır silme, Word indirme onayı, QR uygulama bağlantısı düğmelerini de etkiliyordu.
- Çözüm: rapor.js içinde sayfa içi pencereler (bildir / onayla / sor); webdriver (otomatik test) altında yerel pencere korunur, tprapor15.js zorla sayfa içi yolu sınar. "Rapora uygula" artık cihaz seçilmediyse neden olmadığını açıklar; yeni cihaz kaydedilince listede seçili gelir.

## Periyodik rapor: telefonda tek sütun görünümü
- ≤760 px genişlikte rapor tabloları alt alta kartlara döner (yatay kaydırma yok): etiket hücresi üstte, giriş altta; ölçüm tablolarında her satır bir kart ve her alanın üstünde sütun başlığı (data-et); başlık satırı gizlenir; satır kopyala/sil düğmeleri kartın altında büyük; giriş yazısı 16 px (telefonda yakınlaştırma yapmaz); seçenek kutuları büyük, tek sütun; üst düğme çubuğu sabit değil (ekran kaplamaz); uzun metinler satır sonuna bölünür.
- Eski kural (min-width:640px, yatay kaydırma) kaldırıldı. Masaüstü görünümü değişmedi. 11 şablonun hepsinde 390 px genişlikte taşma 0.

## Antet: BEY logosu
- Pafta/kapak antedinde (sema.js antet) firma başlığının soluna BEY logosu eklendi; başlık logodan sonraki alana sığacak biçimde küçülür. Logo, uygulamadaki logodan çıkarılan harf biçimlerinin 144 üçgene bölünmüş hâli (BEY_LOGO); böylece SVG, PDF (üçgen dolgu) ve DXF (SOLID) çıktılarının üçünde aynı çizilir. Üçgenler birleşim çizgisi kalmasın diye kenarlarından 0,035 mm taşırılır. Katman: SEMA_TBASLIK.
- Kapatmak için firma bilgisinde M.logo = '0' (arayüz alanı henüz yok).
- Şantiye tek paftasındaki üst başlık (sntCiz) bu turda değiştirilmedi.

## Aboneler: "Hat ekle" davranışı
- Belirti: Hat ekle'ye basınca yeni satır ekranın altında kalıyor, düğme her basışta 37 px aşağı iniyor (aynı yere tekrar basınca ıskalama / kaydırma gerekiyor), imleç hiçbir alanda değil.
- Çözüm (90_arayuz.js, click işleyicisi): düğme ekranda aynı yerde kalacak biçimde sayfa kaydırılır; yeni satırın Açıklama alanına imleç gelir (yazmaya hemen başlanır). Alt pano "Hat ekle" (altHatEkle) için de aynı. Test: tuhat_ekle.js.

## İcmal kart görünümü, pafta talep tablosu, portal yönergesi
- İcmal ana tablosu `data-kartsiz`: sığmazsa kart yığınına dönüşmez, yatay kayar (sigdirHazirla atlar).
- Paftaya "TALEP GÜCÜ HESABI" bloğu eklendi (yük cinsi / adet / kurulu / katsayı / talep + toplam; sema.js talepTablosu).
- Portal: "SEDAŞ Abone Doldur" eski Excel yer imidir ve uygulamanın verisini (TUELSAN1§…=>…) okuyamaz; doğru yer imi "Tüelsan SEDAŞ doldurucu". Kart ve Rehber metinleri buna göre düzeltildi.
- "Abone tablosunu kopyala" (Çıktılar › Portala aktarma): portaldaki "SEDAŞ Abone Doldur" yer imi için sekmeli satırlar (Blok, Pano, Derinlik, En, Boy, Bağımsız No, Tesisat türü, Kurulu, Talep, Sayaç cinsi); 20 satırlık parçalar.
- Tek sefer doldurma: portalVerisi artık Kullanım Türü, Bağlantı Gücü, EM Türü, Talep Edilen Güç, Proje Tipi, CRM No, Abonelik Sayısı ve `@abone=>` satırlarını da taşır; portal/doldur.js abone tablosunu başlıklardan bulup satır satır doldurur (blok → pano listesi beklenir). Yapay sayfada doğrulandı.
- Doldurucu: etiketi tanınmayan alanlar için "yakın metin" yedeği (Ada, Parsel…); bağlı listeler (il → ilçe → bucak → köy → mahalle → cadde → kapı) için bekleyip yeniden deneme turları (turla). Yapay sayfada doğrulandı.
- Doldurucu: açılır listelerde ilk seçenek yer tutucusu ("İl Seç...") alan adı olarak da okunur (yan yana iki liste etiketsiz kalıyordu); Bina No / Daire No takma adları; abone tablosu satırı yoksa abonelik sayısı yazılıp satırlar beklenir.
- SEDAŞ portalı Kendo UI (sayfa tanısı ile doğrulandı: gerçek input gizli, görünür parça wrapper): doldurucu Kendo bileşenlerini (DropDownList / ComboBox / NumericTextBox) value/select/change ile doldurur; devre dışı bağlı listeler turla ile beklenir; abone tablosu sınıf adlarından (blok-dropdown, pano-dropdown, pano-derinlik…) bulunur. Sayaç sayıları (Monofaze/Trifaze/Kombi/X5) payload'a eklendi. Kendo benzeri yapay sayfada doğrulandı (gerçek portalda denenmedi).
- Kendo açılır listelerde optionLabel ("Seçiniz.") dizini kaydırıyor (ilk kayıt seçilemiyordu, Blok A / Monofaze / Alçak Gerilim): seçim kayıt nesnesiyle (select(fn)) yapılır ve doğrulanır; içerme eşleşmesi yalnız metin alanına bakar.

## Başvuru evrakları, hatırlatma, portal uyumu, paket (v186)
- Takip sekmesi: "Başvuru evrakları" paneli. Portal formlarındaki belge kutuları (Dijital Onaylı Proje / Enerji Müsaadesi / AG Bağlantı Hattı) zorunlu-isteğe bağlı işaretli onay kutuları olarak listelenir; işaretler `P.takip.evrak[form]` altında saklanır (app/30: EVRAK_FORM, evrakDurum, evrakPanel; 90_arayuz: `evrakIsaret`). Form türü proje türüne göre otomatik, elle değiştirilebilir (`takip.evrakForm`).
- Hatırlatma tarihi + notu (`takip.hatirlat`, `takip.hatirlatNot`): tarihi gelen/geçen işler (onaylanmamış) "Bugün yapılacaklar" (kuIsler) listesinde en üstte kırmızı çıkar; liste 6'dan 8 satıra çıktı.
- Teslim öncesi hazırlık (teslimMaddeleri): yeni "Portal uyumu" grubu (Bağımsız no ≤16 karakter, abone adları benzersiz, sayaç cinsi dolu, Kofre no) ve "Başvuru evrakları" (zorunlu belgeler hazır; AG/şantiye projelerinde de).
- Proje paketi (paketKur): yeni `8_Portal/` klasörü (portal_bilgileri.txt = portala girilecek alanların okunur listesi, abone_tablosu.tsv); `0_Icindekiler.txt` artık teslim öncesi hazırlık özetini (eksik/öneri maddeleri) taşır.
- Testler: tuevrak.js (panel, işaret, hatırlatma alanı), tupaket186.js (zip içinde 8_Portal + özet; "İndirmeden önce" penceresinde ciktiYine ile devam edilir).

## Yönetmelik uyumu ve inceleme düzeltmeleri (v186)
Kaynak: Elektrik İç Tesisleri Yönetmeliği md. 57 ve md. 52 metni (ELDER kopyası) okundu.
- **Gerilim düşümü iletkenliği:** md. 57 a.3 bakır için X = 50 m/(Ω·mm²) alır (uygulama 56 kullanıyordu → ΔU yaklaşık %12 düşük çıkıyordu). Yeni ayar `kDu` (kurallar.js `iletken.k.du`, mevzuat, varsayılan 50); calc.js `duK()` ile hat, alt pano, kolon, ana besleme ΔU'su ve kolon kesiti seçimi, sema.js ΔU tablosu ve kayit.js hesap kayıtları bunu kullanır. Kısa devre hesabı 20 °C iletkenliğiyle (56) sürer. Proje ayarına `kDu: 56` yazılırsa eski sonuç gelir. **Beklenen etki:** ΔU'ya bağlı kolon kesitleri ve uyarılar bazı projelerde bir kademe büyüyebilir.
- **g(n) çizelgesi** md. 57 a.2 ile birebir doğrulandı (3–5: 0,45 … 62+: 0,23; 1–2 daire çizelgede yok → 1). 2'den 3 daireye geçişte toplam eşzamanlı yükün düşmesi yönetmelik çizelgesinden gelir; durum "mevzuat" yapıldı, nota yazıldı.
- Doğrulananlar: 8 kW %60 / kalan %40, alt sınır 3 kW; ΔU sınırları (aydınlatma/priz %1,5, motor %3; trafodan besleniyorsa trafo çıkışı–bağlantı kutusu %5); iş yeri aydınlatma/priz/asansör/mutfak/mekanik katsayıları; kolon kesicisi ≥ 10 kA; priz linyesi kesicisi ≥ 3 kA; linye en az 2,5 mm²; bakır kolon en az 4 mm² (uygulama SEDAŞ şablonu gereği 6 mm²).
- Yeni kontroller: "Ana besleme ΔU (trafo çıkışı → bağlantı kutusu) ≤ %5" ve "Negatif güç / adet girişi" (KRİTİK).
- `ALT_SIG` / `ALT_KESIT` kurallar.js'e taşındı (`alt.sigorta`, `alt.kesit`). cos yedeği 0,9 → 0,8.
- veri.js: daha yeni şema sürümlü proje (`surum > 2`) artık 2'ye düşürülmez, not düşülür.
- JSON içe aktarma: `aboneler` dizi olmalı, elemanlar nesne, `hatlar` dizi; aksi halde "yedek değil" uyarısı.
- Word evrakı: XML'de geçersiz kontrol karakterleri (ör. dikey sekme) boşluğa çevrilir.
- İnceleme notlarından geri alınanlar: alt pano talep formülünde 3 kW alt sınırının olmaması hata değildir (alt pano dairenin parçasıdır, alt sınır daire toplamına uygulanır); IEC 60909 trafo düzeltme faktörü K_T'nin olmaması maksimum Ik'yı yaklaşık %1–2 yüksek gösterir (kesme kapasitesi için güvenli taraf).
- Test: test_v186.js (14 madde, saf Node). test_kural.js 630/0.
