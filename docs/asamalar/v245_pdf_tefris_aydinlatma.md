# v245: PDF altlık, tefriş tanıma, aydınlatma linyesi (28.12.2026)
Kullanıcı istekleri ve kararları:
- **PDF mimari plan** (`pdfplan.js`, `app/59_pdf_plan.js`, `pdf/`): çizgi içeren PDF'te duvar, yazı ve katman okunur. Ölçek önce ölçü yazılarından, sonra antetten, sonra kapı genişliğinden bulunur; iki noktadan elle verilebilir. Taranmış PDF, JPG ve PNG yalnız resim altlıktır (duvar tanınmaz, DXF'e girmez).
- **Tefriş tanıma** (`tefris.js`): tezgâh, evye, ocak, küvet, duş; önce blok adı, sonra çizim biçimi. "Daire tesisatını kur" fırını ocağa, bulaşık makinesini evyeye koyar. Küvet ve duşa 60 cm'den yakın priz konmaz, varsa Denetim söyler (EİTY md. 63).
- **Aydınlatma linyesi:** 9 armatüre kadar tek linye. Konutta en az iki (EİTY md. 52 d-xi). Sonradan eklenen armatür dolmamış linyeye girer. Fazla linye için Denetim ve "Otomatik linyele" toplama önerir.
- **Ayrık anahtar:** elle hat görünümünde sonradan konan anahtar numara alıp hatsız kalıyordu; artık bağlanır. Eski planlar "Otomatik linyele" ile onarılır.
- **Kırmızı nokta:** hat aynı linyenin hattıyla birleşince, lamba hattı linyeye değince ve hat prizin ayağından geçince. Prizin ayağını kesen hat prizi de bağlar. Ayrı linyelerin kesişmesinde nokta yok: nokta bağlantı demektir.
- **Lamba hattı yayı:** ortadaki nokta yana çekilince hat yay olur (`hat.bel`); boyuna ve DXF'e yay olarak yansır.
- **Pano boyu:** seçili ana panonun kenarı çekilir (`pano.sol`, `pano.sag`); linyeler yerinde kalır.
