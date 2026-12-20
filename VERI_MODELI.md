# BEY PROJE — Veri modeli (şema sürümü 2)

## 1. Uygulama durumu: `S`

`S` (app/00_cekirdek.js) arayüzün çalışma durumudur; kalıcı değildir, yalnız `S.P`, `S.M` ve `S.mimari` kaydedilir. `S` bir anda kaldırılmadı: saf modüller (`calc`, `veri`, `kat`, `sema`, `kurallar`, `kayit`) zaten `S`'yi görmez, `P` alır ve sonuç döndürür.

| Alan | Kalıcı | Anlam |
|---|---|---|
| S.P | evet (proje dokümanı) | Açık proje (aşağıda) |
| S.R | hayır | `TuelsanHesap.hesapla(S.P)` sonucu |
| S.M | evet (`_muellif`) | Müellif ve firma bilgileri (antet, evraklar) |
| S.mimari | evet (`_mim_<planId>`) | Plan kimliğine göre sıkıştırılmış mimari çizim (`TuelsanKat.sikistir`) |
| S.projeler | evet | Proje listesi (kimlik → özet) |
| S.aktif | — | Açık projenin kimliği |
| S.sekme, S.abSec, S.plan… | hayır | Ekran durumu (seçili sekme, abone, açık paneller, onay bekleyen silmeler) |
| S.gocNot | hayır | Proje açılırken yapılan şema göçünün notları (Kontrol sekmesinde gösterilir) |
| S.katDegisti | hayır | Son hesapta tekrarlı kat kopyalarının değişip değişmediği |
| S.depo | hayır | 'db' (claude.ai veritabanı) ya da 'yerel' (localStorage) |

Depolama: claude.ai Artifact veritabanında `data/users/<uid>/` altında her proje bir doküman (`veri` = JSON), ayrıca `_muellif` ve `_mim_<planId>`; veritabanı yoksa localStorage (`tuelsan-projeler-v1`, `bey-mim-<id>`).

## 2. Proje: `P`

```
P = {
  id, ad, surum: 2,                 // şema sürümü (veri.js SURUM)
  bolge: 'SEDAŞ' | 'UEDAŞ' | …,     // dağıtım şirketi → kurallar.js profili
  binaCinsi, isTuru, ada, parsel, adres, …
  ayar: { <proje ayarı>: değer },   // kurallar.js genel değerlerinin önüne geçer
  aboneler: [Abone], mevcutlar: [Mevcut], katlar: [KatTanim],
  aydinlatma: [Mahal], tplan: { aktif, planlar: [Plan] },
  zayif: { …, d: {<abone uid>: {...}}, da: {'<uid>/<alt uid>': {...}}, dm: {<mevcut uid>: {...}} },
  ges: { …, aboneUid }, agb: {...}, takip: {...}, revizyonlar: [...],
  fiyat?: { '<birim>|<malzeme adı>': { f: <birim fiyat TL>, t: 'YYYY-AA-GG' } }   // v146: kullanıcının girdiği birim fiyat ve giriş günü; yoksa fiyat yok
}
P.pafta?           = { kagit: 'A0'…'A4', yon: 'dikey' }        // v151; yoksa oto (A3–A0, tek pafta)
Plan.profil?       = { <güzergâh ayarları>, katman: {…, zayif_<sistem>}, tipKod: {…}, renk: {<öğe>: '#rrggbb'}, renkAci: {<öğe>: 1–255} }   // v149–v150
Plan.temiz.odaAd?  = [{ x, y, s }]                                // v150: adsız odaya kullanıcının verdiği ad (odanın içindeki nokta)
Müellif kaydı (S.M, _muellif): fiyat (v147), cizimProfil (v149), katmanKat {<katman adı>: kategori} (v154), basvuruBelge [tür] (v158)
Belgeler (v157): hesap deposunda data/users/<kimlik>/<proje>/dok/<belge> (bilgi) ve …/dokp/<belge>_<k> (base64 parçaları, ≤ 240 KiB);
                 tarayıcı modunda IndexedDB 'dokm:<proje>:<belge>' ve 'dokv:<proje>:<belge>'. Proje verisine yazılmaz.
Abone   = { uid, ad, cins, kat, faz?, sayacTipi?, sigorta?, kesit?, mesafe?, hatlar: [Hat], altPanolar: [AltPano], katTanim?, kopya?: {k: <şablon uid>, f: <kat>} }
AltPano = { uid, ad, kat, hatlar: [Hat] }
Hat     = { uid, aciklama, adet, guc, sigorta, egri, mesafe, faz, plan?: <plan id>, planLinye?: <linye no> }
Mevcut  = { uid, ad, … (yazıldığı gibi) }
KatTanim= { id, ad, katlar: [...] }               // tekrarlı kat tanımı
Plan    = { id, ad, hedef: '<abone uid>' | '<abone uid>/<alt pano uid>', H, pay, isikW, isikTavan?, ortusme?,
            pano: {x, y}, semboller: [Sembol], temiz: Temizlik, linyeHat?: {<linye no>: <hat uid>}, otoAktar?: true, aktarIz?: {<hat uid>: {aciklama, guc, egri, faz}}, … }
Sembol  = { id, t: <tür>, x, y, r, l: <linye no>, W? }
Temizlik= { mod, gizli: [katman], duvar, aciklik, kat: {katman: kategori}, duzelt?: {<anahtar>: 'kapi'|'pencere'|'yok'|'tamam'} }
```

## 3. Kalıcı kimlikler

| Nesne | Alan | Önek | Veren |
|---|---|---|---|
| Abone | uid | a… | `V.kimlikVer` (her hesapta eksik/çift olanlara) |
| Alt pano | uid | p… | 〃 |
| Hat (linye satırı) | uid | h… | 〃; plandan aktarılan satır kimliğini yeniden aktarımda korur |
| Mevcut abone | uid | m… | 〃 |
| Kat tanımı | id | k… | 〃 |
| Aydınlatma mahalli | uid | y… | 〃 |
| Tesisat planı | id | p… | 〃 |
| Plan sembolü | id | s… | 〃 |
| Çizim nesnesi (açıklık, özel eleman) | anahtar | b:x,y / o:tür:x,y | `kat.js` (konumdan, 10 cm; elle düzeltmeler bu anahtarla saklanır) |

İlişkiler:

- Plan → pano: `pl.hedef` (UID); `V.hedefCoz(P, hedef)` → {abone, alt pano, dizin, ad}.
- Plan linyesi → yükleme satırı: `pl.linyeHat[no] = hat.uid`, satırda `hat.plan`, `hat.planLinye`.
- v163: `pl.otoAktar` plan değişince otomatik aktarım (yalnız plan bir kez aktarıldıysa). `pl.aktarIz` son aktarımda plandan gelen açıklama / güç / eğri / faz; tablodaki değer bundan farklıysa elle değiştirilmiş sayılır ve yeniden aktarımda korunur. Elle girilen sigorta her zaman korunur.
- Zayıf akım sembolü → abone / kat / şema satırı: `tpZayifOzet` → `out.sembol[sembol id] = {sistem, tür, anahtar (abone uid ya da uid/alt uid), abone, alt, kat, katNo, plan}`.
- Tekrarlı kat kopyası → şablon: `abone.kopya.k` (şablon UID).
- GES → abone: `ges.aboneUid`.

Aboneleri yeniden sıralamak artık hiçbir bağı bozmaz (test_veri.js "yeniden sıralama" testi).

## 4. Göç (eski projeler)

`V.goc(P)` her hesapta çağrılır, yalnız gerektiğinde iş yapar ve geri dönüşsüzdür:

| Sürüm 1 (v127 ve öncesi) | Sürüm 2 |
|---|---|
| `tplan.planlar[].aboneI = "i"` ya da `"i:k"` | `hedef = "<uid>"` ya da `"<uid>/<alt uid>"` |
| `zayif.d[i]` | `zayif.d[<uid>]` |
| `zayif.da["i_k"]` | `zayif.da["<uid>/<alt uid>"]` |
| `zayif.dm[j]` | `zayif.dm[<mevcut uid>]` |
| `ges.abone = "i"` | `ges.aboneUid` |

Göç sonrası hesap sonucu değişmez (test_veri.js, kullanıcının gerçek projeleriyle de denendi; altın çıktılar aynı). Okuyucular geriye dönük de çalışır: `sema.js` ve `ges.js` eski alan varsa onu da okur.

## 5. Doğrulama

`V.dogrula(P)` kopuk bağları listeler; Kontrol sekmesinde "Veri bütünlüğü" başlığıyla görünür:

- bağlı olduğu pano silinmiş tesisat planı (HATA)
- şablonu silinmiş tekrarlı kat kopyası (HATA)
- olmayan kat tanımına bağlı abone (UYARI)
- yükleme tablosundan silinmiş plan linyesi (UYARI)
- bağlı abonesi silinmiş GES (UYARI)

## Tesisat planı CAD verisi (v176)
`tplan.planlar[].cad = { v, hatlar[{id,pts,linye|null}], dugumler[{id,ana,x,y,dallar[{hat,k}]}], baglar[{id,hat,k,hedef{tip,id,bp}}], panolar[{id,x,y,r,ad}], ayar{…}, sayac, sonNo }`; `pano.r` serbest açı. v182: `hat.yay`, `hat.katman`, `ayar.{otoBagla, otoT, sicrama, uzunUyari, kopukGoster, duvarPolar, katmanKilitli, katmanKapali, renkProfil}`, `sembol.bp[] / pano.bp[] = {id, ad, u, v}` (nesne eksenlerinde). Ayrıntı: docs/CAD_LINYE.md. Alan yoksa eski plan olarak açılır.

## pl.cad.serbest (v184)
`{v:1, n:[nesne], bloklar:{AD:{n:[]}}, sayac}`; nesne türleri cizgi, pl, daire, yay, yazi, olcu, tarama, ekle; ortak alanlar katman, ci, d. DXF ankrajı: BEY_ANKRAJ katmanında `BEY|planId|px|py`.
