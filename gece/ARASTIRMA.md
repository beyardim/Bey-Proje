# İncelenen benzer uygulamalar

Her satır bir kez yazılır; aynı uygulama yeniden incelenmez. Kişi adı ve iletişim bilgisi yazılmaz.

| Tarih | Uygulama / kaynak | Ne yapıyor | Bizde olmayan | Sonuç |
|---|---|---|---|---|
| 2026-12-27 | [FalcoCAD](https://www.falcocad.com/) (+ [forum tanıtımı, 2022](https://cizimokulu.com/t18386-falcocad--elektrik-ic-tesisat-programi-turkce-last.html)) | Kendi çizim ortamında iç tesisat; tablo, şema ve hesap çizimden çıkar; aydınlatma hesabıyla armatür yerleştirir; pano kontrol komutu bağlantıları denetler | Yüklemede kopya sembol uyarısı bizde yoktu (onların sayfasında da yazmıyor) | Yakın işlevler bizde var (plan denetimi) |
| 2026-12-27 | [Pwire](https://www.pwire.com.tr/) | Linye, kolon şeması, gerilim düşümü, enerji odası, kablo bacası hesabı; kesit ve kesiciyi en alt sınırdan atar; proje gönderimi ve onay takibi | Yok: sigorta ve kesit yükleme tablosunda otomatik | Eklenmedi |
| 2026-12-27 | [CADprofi Electrical](https://www.cadprofi.com/main/tr/products/cadprofi/cadprofi-electrical) | CAD içi eklenti; devre numaralama ve numara doğruluk kontrolü, malzeme listesi, otomatik lejant | Yok: plan paftasının lejantı zaten kullanılan sembollerden çıkıyor (kat.js) | Eklenmedi |
| 2026-12-27 | [Stabicad](https://www.trimble.com/blog/construction/en-US/article/simplified-electrical-drawing-with-stabicad) | Tek hat, malzeme listesi, tek tıkla hesap, çizimde aykırılık bulma | Yüklenen çizimde aykırılık bulma: üst üste sembol | **Fikir dalında eklendi** |
| 2026-12-27 | [PowerCad-M](https://marketplace.autodesk.com/apps/fafa6614-1c2c-4ecb-9673-0b455ed0d080) | Revit modelinde bağlanmamış pano ve cihazı bulur, yük hesaplar, Excel'e aktarır | Yok (linyesiz sembol denetimi bizde var) | Eklenmedi |
| 2026-12-27 | [SEE Electrical](https://etap.com/product/see-electrical), [AutoCAD Electrical](https://www.autodesk.com/solutions/aec/electrical-drawings-plans-with-autocad) | Kumanda ve pano şeması, kablo numarası, malzeme listesi | Kumanda devresi işi; bina tesisatına uymuyor | Eklenmedi |
| 2026-12-27 | LinkedIn | Üç arama yapıldı; uygun açık uygulama gönderisi çıkmadı, çıkanlar kişi profilleriydi ve açılmadı | – | – |
| 2026-12-28 | [CircuitBreakerPlanner](https://bp2008.github.io/CircuitBreakerPlanner/) | Tarayıcıda pano yerleşimi, faz dengesi, yazdırılabilir sigorta etiketi | Pano kapağı linye listesi ve kesilecek etiket | **Fikir dalında eklendi** (veri plandaki linyelerden; kod ve görünüm alınmadı) |
| 2026-12-28 | [Kopperfield](https://kopperfield.com/panel-schedule) | Pano çizelgesi, devre rehberi ve etiket PDF'i | Aynı: hangi sigorta hangi odayı besliyor listesi | **Fikir dalında eklendi** (yukarıdakiyle aynı özellik) |
| 2026-12-28 | [SEE Electrical Building+](https://www.ige-xao.com/wp-content/uploads/documentation/tr/SEB+/SEE-Electrical-Building+-V8R2-TR-201905-Screen.pdf) (Türkçe broşür) | Plandan dağıtım şeması, devre tanımı, kablo kanalı, pano yerleşimi, malzeme listesi | Kablo kanalı doluluğu ve kanaldan döşeme | Eklenmedi: konut projesinde boru kullanılıyor |
| 2026-12-28 | [Electrical Layout Designer](https://apps.apple.com/app/id6761975350) | PDF plan üstüne sembol, pano çizelgesi, faz dengesi, PDF ve CSV | Planı PDF'ten altlık olarak alma | Eklenmedi: tek gecelik iş değil, öneri olarak yazıldı |
| 2026-12-28 | [DDS-CAD](https://docs.dds-cad.net/10/int/history/Content/Content_History/History_04.htm) | Yükün panoya otomatik toplanması, gerilim düşümü | Yok: yükleme tablosunda var | Eklenmedi |
| 2026-12-28 | [ETAP pano yazılımı](https://etap.com/product/panel-systems-software) | Pano çizelgesi ve faz dengesi | Yok | Eklenmedi |
| 2026-12-28 | [sld](https://github.com/Trpz3/sld) | Tarayıcıda tek hat şeması | Yok | Eklenmedi |
| 2026-12-28 | [YÖK tezi, iç tesisat çizim programı](https://acikbilim.yok.gov.tr/handle/20.500.12812/99142) | Duvara göre çizim, faz dengesi, kesit ve sigorta seçimi, armatür önerisi | Yok | Eklenmedi |
| 2026-12-28 | LinkedIn | İki arama; çıkanlar kişi profilleri ve kurum sayfasıydı, açılmadı | – | – |

Üst üste blok sorununun kaynağı: [Autodesk forumu](https://forums.autodesk.com/t5/autocad-forum/autocad-lisp-to-find-double-overlayed-blocks/td-p/11676479) (üst üste konan blok sayımı bozuyor), [OVERKILL](https://autodesk.com/support/technical/article/Using-OVERKILL).
