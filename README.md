# BEY PROJE

Tarayıcıda çalışan, tek dosyalık elektrik proje otomasyonu: yükleme ve icmal, hesaplar, kolon şeması, tesisat planı, pafta (PDF / DXF), Word evrakları, kontrol listesi, AG bağlantı hattı ve şantiye projeleri.

**Uygulama:** https://beyardim.github.io/Bey-Proje/

Projeler GitHub'a gönderilmez, kullandığınız tarayıcıda (IndexedDB) saklanır. Başka bilgisayara ya da adrese geçmek için *Projeler > Tüm projeleri yedekle* ile yedek alıp orada geri yükleyin.

## Klasörler

| Yer | İçerik |
|---|---|
| kök | Hesap ve çizim modülleri (`kurallar.js`, `calc.js`, `sema.js` …), testler, `build.py` |
| `app/` | Arayüz; dosya adı sırasıyla birleştirilir |
| `portal/` | SEDAŞ portalı doldurucusu |
| `vendor/` | Dış kütüphaneler ve lisansları |
| `altin/` | Örnek projeler ve test çizimleri |
| `test/` | `npm test` çalıştırıcısı |
| `docs/` | Belgeler; sürüm notları `docs/asamalar/` altında |

Bu klasörler korunmalıdır: dosyalar tek klasöre yüklenirse `build.py` çalışmaz.

## Derleme ve test

```
python3 build.py        # tuelsan_proje.html ve index.html üretir
bash hepsi.sh hizli     # tarayıcısız testler
npm install && npx playwright install chromium && bash hepsi.sh
```

Özel dosya isteyen testler (gerçek proje çizimleri, `altin/hiz_beklenen.json`) bu depoda çalışmaz.

## Yeni sürüm

1. `SURUM`, `OKU_BENI.txt` 1. satırı ve `docs/asamalar/vNNN_*.md` notunu güncelleyin.
2. `python3 build.py` ve testleri çalıştırın.
3. Değişen dosyaları klasör yapısıyla birlikte gönderin.
