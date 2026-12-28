# PDF okuyucu
- `pdfjs.min.js.gz`: Mozilla PDF.js 3.11.174 (`pdfjs-dist`, Apache 2.0, lisans metni LICENSE dosyasında). `build/pdf.min.js` ile `build/pdf.worker.min.js` art arda eklenip gzip'lendi; değiştirilmedi.
- Sayfaya base64 olarak gömülür, yalnız PDF seçilince açılır. Dış sunucuya bağlanmaz, dosya bilgisayardan çıkmaz.
- `isEvalSupported: false` ile açılır (CVE-2024-4367: yazı tipi dosyasından kod çalıştırma). Bu ayar kaldırılmaz.
- PDF'ten çizgi, yazı ve ölçek çıkarma: `pdfplan.js`. Ekran: `app/59_pdf_plan.js`.
