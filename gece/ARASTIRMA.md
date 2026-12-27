# İncelenen benzer uygulamalar

Her satır bir kez yazılır; aynı uygulama yeniden incelenmez. Kişi adı ve iletişim bilgisi yazılmaz.

| Tarih | Uygulama / kaynak | Ne yapıyor | Bizde olmayan | Sonuç |
|---|---|---|---|---|
| 2026-12-27 | [FalcoCAD](https://www.falcocad.com/) (+ [forum tanıtımı, 2022](https://cizimokulu.com/t18386-falcocad--elektrik-ic-tesisat-programi-turkce-last.html)) | Kendi çizim ortamında iç tesisat; tablo, şema ve hesap çizimden çıkar; aydınlatma hesabıyla armatür yerleştirir; pano kontrol komutu bağlantıları denetler | Yüklemede kopya sembol uyarısı bizde yoktu (onların sayfasında da yazmıyor) | Yakın işlevler bizde var (plan denetimi) |
| 2026-12-27 | [Pwire](https://www.pwire.com.tr/) | Linye, kolon şeması, gerilim düşümü, enerji odası, kablo bacası hesabı; kesit ve kesiciyi en alt sınırdan atar; proje gönderimi ve onay takibi | Tek düğmeyle en küçük uygun kesit ve kesici (bizde karşılığı kodda aranmadı) | Öneri |
| 2026-12-27 | [CADprofi Electrical](https://www.cadprofi.com/main/tr/products/cadprofi/cadprofi-electrical) | CAD içi eklenti; devre numaralama ve numara doğruluk kontrolü, malzeme listesi, otomatik lejant | Plan paftasında yalnız kullanılan sembollerden lejant (bizde sabit sembol listesi var; paftaya göre doğrulanmadı) | Öneri |
| 2026-12-27 | [Stabicad](https://www.trimble.com/blog/construction/en-US/article/simplified-electrical-drawing-with-stabicad) | Tek hat, malzeme listesi, tek tıkla hesap, çizimde aykırılık bulma | Yüklenen çizimde aykırılık bulma: üst üste sembol | **Fikir dalında eklendi** |
| 2026-12-27 | [PowerCad-M](https://marketplace.autodesk.com/apps/fafa6614-1c2c-4ecb-9673-0b455ed0d080) | Revit modelinde bağlanmamış pano ve cihazı bulur, yük hesaplar, Excel'e aktarır | Yok (linyesiz sembol denetimi bizde var) | Eklenmedi |
| 2026-12-27 | [SEE Electrical](https://etap.com/product/see-electrical), [AutoCAD Electrical](https://www.autodesk.com/solutions/aec/electrical-drawings-plans-with-autocad) | Kumanda ve pano şeması, kablo numarası, malzeme listesi | Kumanda devresi işi; bina tesisatına uymuyor | Eklenmedi |
| 2026-12-27 | LinkedIn | Üç arama yapıldı; uygun açık uygulama gönderisi çıkmadı, çıkanlar kişi profilleriydi ve açılmadı | – | – |

Üst üste blok sorununun kaynağı: [Autodesk forumu](https://forums.autodesk.com/t5/autocad-forum/autocad-lisp-to-find-double-overlayed-blocks/td-p/11676479) (üst üste konan blok sayımı bozuyor), [OVERKILL](https://autodesk.com/support/technical/article/Using-OVERKILL).
