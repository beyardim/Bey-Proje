# BEY PROJE

Elektrik iç tesisat projeleri için tarayıcıda çalışan, tek dosyalık proje otomasyonu. Mesken ve ticarethane projelerinde (yeni abonelik, güç artışı), AG bağlantı hattı ve şantiye projelerinde şunları üretir:

- yükleme ve icmal tabloları, talep gücü, kolon/linye kesit ve gerilim düşümü hesapları
- kolon şeması, hesap paftası, kapak ve antet (PDF ve AutoCAD DXF)
- mevzuata göre kontrol listesi (Elektrik İç Tesisleri Yönetmeliği, Topraklamalar Yönetmeliği, TS HD 60364)
- Word evrakları, malzeme listesi, başvuru takibi

Sunucu gerekmez: veriler tarayıcının yerel deposunda (localStorage) tutulur.

## Kullanım

`index.html` dosyasını tarayıcıda açmanız yeterli. GitHub Pages açıksa uygulama şu adreste çalışır:

```
https://<kullanıcı-adı>.github.io/<depo-adı>/
```

GitHub Pages'i açmak için: depo **Settings → Pages → Build and deployment → Source: Deploy from a branch**, dal `main`, klasör `/ (root)`.

> Projeler tarayıcıda saklanır. Başka bilgisayara geçerken uygulamadaki **Yedek** ile dışa aktarıp içe alın.

## Geliştirme

Kaynak modüllerdir; `build.py` hepsini birleştirip tek dosya üretir.

```bash
python3 build.py          # index.html ve tuelsan_proje.html üretir
node test_v196.js         # tek test
bash hepsi.sh             # tüm testler (tarayıcı testleri için: npm install && npx playwright install chromium)
```

| Dosya / klasör | İçerik |
|---|---|
| `kurallar.js` | Katsayılar, sınırlar ve her kuralın mevzuat kaynağı |
| `calc.js` | Hesap motoru ve kontrol listesi (DOM'suz, Node'da test edilir) |
| `sema.js` | Kolon şeması, hesap paftası, kapak, antet çizimleri |
| `il_ilce.js` | Türkiye il ve ilçe listesi |
| `app/` | Arayüz (sekmeler); ayrıntı `app/BENIOKU.md` |
| `sablon.html` | Sayfa iskeleti |
| `vendor/` | xlsx, jsPDF kitaplıkları |
| `docs/` | Mimari, veri modeli, kurallar; `docs/asamalar/` sürüm notları |
| `altin/` | Örnek projeler ve sentetik DXF test verileri |

### Sürüm

Sürüm tek yerde tutulur: `SURUM` dosyası. Yeni sürümde `SURUM`, `OKU_BENI.txt` ilk satırı ve `docs/asamalar/vNNN_*.md` notu birlikte güncellenir; `node test_surum.js` tutarlılığı denetler.

## Kaynaklar ve lisanslar

- İl/ilçe verisi: [turkey-neighbourhoods](https://www.npmjs.com/package/turkey-neighbourhoods) 4.0.3 veri dosyaları, MIT lisansı.
- `vendor/` altındaki kitaplıklar kendi lisanslarıyla dağıtılır (SheetJS xlsx, jsPDF, jspdf-autotable).

Hesaplar proje müellifinin kontrolüne yardımcı olmak içindir; projenin sorumluluğu müellife aittir.

© Barış Efe Yardım — BEY PROJE
