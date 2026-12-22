# v127 → v128: yapılanlar

Görev: "Kapsamlı yazılım mimarisi, kod iyileştirme ve performans geliştirme". Yazılım sıfırdan yazılmadı; her adım önce ölçüldü ya da karşılaştırıldı, sonra değiştirildi. Hesap sonuçları v127 ile birebir aynı (altın çıktı testi, 39 çıktı).

## 1. Analiz ve güvence ağı (değişiklikten önce)

- **Altın çıktı testi** (altin/altin.js): 5 örnek proje + kullanıcının 2 gerçek projesi için hesap, zayıf akım, şema, föy, pafta, şantiye, AG bağlantı çıktıları kaydedildi; her değişiklikten sonra birebir karşılaştırılıyor.
- **Mimari karşılaştırma** (mimari_rapor.js): DXF'ler v127 ve yeni algoritmayla yan yana çözülüyor.
- **Sentetik test çizimleri** (altin/dxf_uret.py): bilinen oda / kapı / pencere / merdiven / asansör / şaft / kolon sayılarıyla; çift çizgili, tek çizgili, mm başlıksız, yanlış başlıklı, açık geometrili.
- **Tek test komutu**: `bash hepsi.sh` (derleme + 6 saf JS + 17 tarayıcı + 4 çizim betiği).

## 2. Modüler mimari (görev §4)

- 4.293 satırlık `app.js` işlevine göre 11 parçaya bölündü (`app/00_cekirdek` … `app/90_arayuz`); birleşimi v127 ile bayt bayt aynı olacak biçimde başlandı, sonra geliştirildi.
- Üç yeni saf modül: `kurallar.js`, `kayit.js`, `veri.js`. Gereksiz küçük dosya üretilmedi; A–J modüllerinin hangi dosyaya düştüğü docs/MIMARI.md'de.
- Jeneratör / UPS hesabı arayüz kodundan hesap motoruna (`calc.js jenUps`) taşındı.

## 3. Veri mimarisi (görev §5)

- Kalıcı kimlik: abone, alt pano, hat (linye), mevcut abone, kat tanımı, aydınlatma mahalli, tesisat planı, plan sembolü; açıklık ve özel elemanlar için konuma bağlı anahtar.
- İlişkiler kimlikle: plan → pano, zayıf akım verisi → daire / alt pano / mevcut, GES → abone, tekrarlı kat kopyası → şablon, **plan linyesi ↔ yükleme tablosu satırı** (yeniden aktarımda satır kimliği korunur), zayıf akım sembolü → abone / kat / şema satırı.
- Şema sürümü (2) ve geriye uyumlu **göç**: eski projeler açılırken bir kez taşınır, hesap sonucu değişmez, Kontrol sekmesinde not gösterilir.
- **Veri bütünlüğü** denetimi Kontrol sekmesinde (kopuk bağlar).
- Ayrıntı: docs/VERI_MODELI.md.

## 4. Hesap motoru arayüzden ayrı (görev §6)

- `kayit.js`: her hesap adımı için standart kayıt {kod, ad, nesne, girdiler, birimler, formül, değer, birim, sınır, sonuç, kaynak, varsayımlar, uyarılar}: talep, akım, sigorta, kesit, kolon ΔU, toplam ΔU, kısa devre / otomat açma, eşzamanlılık, ana besleme (akım, sigorta, kesit, ΔU), kompanzasyon, akıllı sayaç, koruma seçiciliği, jeneratör, UPS aküsü.
- Formül girdilerden yeniden hesaplanıp motorun sonucuyla karşılaştırılır (test): formül ile hesap ayrışırsa yakalanır.
- Kontrol sekmesinde "Hesap kayıtları" tablosu (süzgeçli: uyarı ve kritik / tümü / uygun / bilgi).
- Kontrol geçmişi: kritik / uyarı sayısı değiştikçe projeye kaydedilir.

## 5. Teknik kurallar koddan ayrı (görev §7)

- `kurallar.js`: 36 tekil değer + 35 tablo; her biri kaynak, durum (mevzuat / standart / katalog / şablon / varsayım), kapsam (genel / SEDAŞ), sürüm, son doğrulama tarihi ile.
- Dağıtım şirketi profilleri: SEDAŞ (kullanımda); UEDAŞ, OEDAŞ, TREDAŞ, BEDAŞ, Başkent EDAŞ, Diğer ("doğrulanmadı" işaretli, genele düşer). Yeni şirket kod değişmeden eklenir.
- Proje sekmesinde "Teknik kurallar ve kaynakları" tablosu; şablon ve varsayım değerleri mevzuat gibi gösterilmez.
- Ayrıntı: docs/KURALLAR.md (dosyadan otomatik üretilir).

## 6. Mimari DXF ve çizim algoritmaları (görev §8)

- İkili (binary) DXF okunuyor (R12 ve R13+); DWG tanınıp açıklama veriliyor; DWG seçenekleri ve lisans durumları docs/DXF_DWG.md §6.
- Birim doğrulaması geometriden (duvar kalınlığı, kapı yayı, plan boyu); `$INSUNITS` çelişirse not. Yükleme ekranında ölçek denetimi ve olağan dışı ölçü uyarısı.
- Tek çizgili duvarlar ve karma (çift + tek) planlar.
- Çift duvar eşleşmesinde katman koşulu (kolon / asansör / eşya çizgisi duvar eşi sayılmıyor); sıva katmanları duvar.
- Dik kesişen duvarın doldurduğu boşluk açıklık sayılmıyor.
- Merdiven, asansör, şaft, kolon tanıma.
- Geometri sorunları listesi ve kullanıcı düzeltmeleri (kapı / pencere / açıklık değil, özel eleman doğru / yanlış, Göster).
- Adı yazılı ama kapanmayan oda raporu.
- Güzergâh: merdiven / asansör / şaft engel; aydınlatmada "tavandan düz"; linyelerin üst üste binmesini azaltma.

## 7. Performans

- Ağır çizimler sekme açıldıktan sonra sırayla ekleniyor: zayıf akım sekmesi 917 → 34 ms, pafta 533 → 58 ms (ilk boyama).
- Tablo ve çizim boyutlandırmasında tekrarlı yerleşim hesabı kaldırıldı.
- Ayrıntı: docs/PERFORMANS.md.

## Bilerek yapılmayanlar / sınırlar

- `S` nesnesi kaldırılmadı (görev gereği bir anda kaldırılmayacaktı); saf modüller zaten `S`'yi görmüyor.
- DWG doğrudan okunmuyor: lisans ve kütüphane seçenekleri belgelendi, karar kullanıcıda.
- UEDAŞ / OEDAŞ / TREDAŞ'a özgü kriter değerleri girilmedi: elimde bu şirketlerin şartnamesi yok; profiller hazır, değerler doğrulanınca `ust` alanına yazılır.
- `kurallar.js`'te "şablon" ve "varsayım" durumundaki değerler (ör. kompanzasyon eşiği 29 kW, monofaze sınırı 9 kW) resmî metinle doğrulanmadı; KURALLAR.md sonunda liste var.
