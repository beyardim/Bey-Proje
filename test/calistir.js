#!/usr/bin/env node
// BEY PROJE test çalıştırıcı (v133, görev §14). `npm test` buradan başlar.
// - Göreli yola bağlı değildir: proje kökü bu dosyanın bir üstüdür; her test kökten, mutlak yolla çalıştırılır.
// - Önce derler (python3 build.py), sonra test sayfalarını (t.html, t_gercek.html) üretir, testleri gruplar hâlinde çalıştırır.
// - Kullanım:
//     npm test                      hepsi
//     npm test -- --hizli           tarayıcı testleri olmadan
//     npm test -- --grup=hesap,veri yalnız bu gruplar
//     npm test -- --liste           grupları ve testleri yaz, çalıştırma
// - Sonuç: ekranda grup tablosu, test/sonuc.json (makine okur). Bir test kalırsa çıkış kodu 1.
// - Kullanıcının gerçek proje verisi (altin/yerel*) bu makinede yoksa ona dayanan denetimler "atlandı" sayılır, geçti sayılmaz.
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const KOK = path.resolve(__dirname, '..');
const arg = process.argv.slice(2), hizli = arg.includes('--hizli'), liste = arg.includes('--liste');
const grupSec = (arg.find(a => a.startsWith('--grup=')) || '').slice(7).split(',').filter(Boolean);

// tür: 'sayac' → son satır "N geçti, 0 hata"; 'cikis' → çıkış kodu 0; 'tarayici' → çıkış 0 ve son satır "hata []"
const T = [
  // grup, dosya, tür, açıklama
  ['hesap', 'test_dogrulama.js', 'sayac', 'hesap motoru: elle çözülmüş örnekler'],
  ['hesap', 'test_bagimsiz.js', 'sayac', 'beklenen değerlerin bağımsız (Python) doğrulaması ve toleransları'],
  ['hesap', 'altin/altin.js karsilastir', 'cikis', 'altın çıktı: 5 örnek proje (+ yerel gerçek projeler)'],
  ['hesap', 'test_abone_durum.js', 'sayac', 'güç artışı projesinde abone başına durum (Mevcut/Güç artışı)'],
  ['hesap', 'test_komp_tekhat.js', 'sayac', 'kompanzasyon tek hat şeması (yalnız kompanzasyon gerekliyse)'],
  ['hesap', 'test_kural.js', 'sayac', 'teknik kurallar, kaynaklar, hesap kayıtları'],
  ['hesap', 'test_aydinlatma.js', 'sayac', 'aydınlatma: UF tablosu, lümen yöntemi'],
  ['hesap', 'foy.js', 'tarayici', 'hesap föyü PDF'],
  ['veri', 'test_veri.js', 'sayac', 'veri modeli, kimlikler, göç'],
  ['veri', 'test_adlar.js', 'cikis', 'birleşik kodda ad çakışması yok'],
  ['veri', 'test_derleme.js', 'sayac', 'derlenen HTML: betik sözdizimi, yer tutucu, yer imi'],
  ['abone/kat', 'katapp.js', 'tarayici', 'tekrarlı kat'],
  ['abone/kat', 'katz.js', 'tarayici', 'tekrarlı kat, zayıf akım'],
  ['abone/kat', 'tasma3.js', 'tasma', 'ekran genişliklerinde taşma, Excel içe aktarma'],
  ['abone/kat', 'yerlesimapp.js', 'tarayici', 'tablo sığdırma ve çizim genişliği tutarlılığı'],
  ['abone/kat', 'riskapp.js', 'tarayici', 'kopyayı ayır / geri bağla, asma kat, EMO yılı, GES tek faz'],
  ['mimari', 'test_mimari.js', 'sayac', 'oda, kapı, pencere, özel eleman, birim, DXF/DWG'],
  ['mimari', 'test_hiz.js', 'sayac', 'hızlandırılmış analiz / güzergâh önceki sonuçla aynı'],
  ['mimari', 'm1app.js', 'tarayici', 'mimari temizleme'],
  ['mimari', 'mimapp.js', 'tarayici', 'ölçek notu, özel eleman, kapanmayan oda'],
  ['mimari', 'kuralapp.js', 'tarayici', 'dağıtım şirketi profili, ikili DXF, DWG uyarısı'],
  ['güzergâh', 'test_guzergah.js', 'sayac', 'duvar, kapı, pencere, merdiven, dönüş, kablo boyu'],
  ['güzergâh', 'test_duzen.js', 'sayac', 'proje çizim stili: kapı grafiği, hol, pano, buat, anahtar (+ yerel elle çizim)'],
  ['güzergâh', 'test_cad.js', 'sayac', 'manuel linye çizimi: OFFSET, OSNAP, T bağlantısı, cihaz bağlantısı, metraj, geri alma, kayıt'],
  ['güzergâh', 'tpcadapp.js', 'tarayici', 'tesisat planı manuel CAD arayüzü: çizim, bağlantı, OFFSET, UNDO/REDO, GRIP, T, kayıt'],
  ['güzergâh', 'test_agbcad.js', 'sayac', 'AG vaziyet planı CAD geometrisi: OFFSET, EXTEND, BREAK, JOIN, FILLET, MOVE/ROTATE/MIRROR/SCALE, kesişim, POLAR'],
  ['güzergâh', 'tpagbcad.js', 'tarayici', 'AG vaziyet planı AutoCAD komutları: ofset, taşı, kopyala, döndür, yansıt, ölçekle, dizi, uzat, kır, birleştir, yuvarla, pah, POLAR'],
  ['güzergâh', 'tpcadek.js', 'tarayici', 'tesisat planı CAD ekleri: yay, toplu bağlantı, aralıklı yerleştirme, stil kopyala, bağlantı noktası, katman, otomatik T'],
  ['güzergâh', 'test_serbest.js', 'sayac', 'serbest çizim (v184): nesne modeli, dönüşümler, blok, tarama, ölçü, DXF yazma/geri okuma, ankraj'],
  ['güzergâh', 'tpserbest.js', 'tarayici', 'serbest çizim tarayıcıda (v184): çizim araçları, seçim, taşı/kopyala/döndür/yansıt/dizi, blok, katman, DXF\'e yazma ve geri okuma'],
  ['güzergâh', 'tpgercek.js', 'tarayici', 'gerçek AutoCAD projesi uçtan uca (v185): DXF al, linye çiz, DXF ve PDF çıkar; dosya özeldir, BEY_GERCEK_DXF yoksa atlanır'],
  ['rapor', 'tpana.js', 'tarayici', 'ana giriş ekranı (v185): iki kart, araçlar sayfası, kısayollar, ana sayfa düğmesi'],
  ['rapor', 'tprapor.js', 'tarayici', 'periyodik kontrol raporları (v185): 11 şablonda her alan formda, tam doldurma, Word çıktısı, LibreOffice ile açılma, kayıt'],
  ['rapor', 'tprapor2.js', 'tarayici', 'periyodik rapor PDF çıktısı ve fotoğraf ekleme, Word + PDF (v185; jspdf için BEY_NM)'],
  ['rapor', 'tprapor3.js', 'tarayici', 'periyodik rapor tesis kaydı, geçen yıldan doldurma, tutarsızlık denetimi (v185)'],
  ['rapor', 'tprapor15.js', 'tarayici', 'periyodik rapor sayfa içi pencereler: yeni tesis, cihaz kaydı, silme onayı (v185)'],
  ['arayuz', 'tuhat_ekle.js', 'tarayici', 'Hat ekle: düğme yerinde kalır, yeni satır görünür, imleç açıklamada (v185)'],
  ['rapor', 'tprapor4.js', 'tarayici', 'periyodik rapor imza kutusu, kaşe, kayıtlı imza, kamera, Word/PDF yerleşimi (v185; jspdf için BEY_NM)'],
  ['rapor', 'tprapor5.js', 'tarayici', 'periyodik rapor tesis sayfası, QR üretimi ve okuma, kodla açma, iki cihaz eşitleme (sahte hesap deposu; v185; BEY_NM)'],
  ['rapor', 'tprapor6.js', 'tarayici', 'periyodik rapor ölçüm tablolarında satır ekleme/silme: form, durum, Word, PDF, kalıcılık (v185; BEY_NM)'],
  ['rapor', 'tprapor7.js', 'tarayici', 'periyodik rapor No. sütunu otomatik numara ve satır kopyalama (v185; BEY_NM)'],
  ['rapor', 'tprapor8.js', 'tarayici', 'periyodik rapor "...." yazı girişi (v185; BEY_NM)'],
  ['rapor', 'tprapor9.js', 'tarayici', 'periyodik rapor kayıt yönetimi: seç/arşivle/yedekle/sil (v185; BEY_NM)'],
  ['rapor', 'tprapor10.js', 'tarayici', 'periyodik rapor uygunluk işaretleri ✓/✗ (v185; BEY_NM)'],
  ['rapor', 'tprapor11.js', 'tarayici', 'periyodik rapor kusur paneli + sonuç hükmü + notlar (v185; BEY_NM)'],
  ['rapor', 'tprapor12.js', 'tarayici', 'periyodik rapor toplu Uygun + saha modu (v185; BEY_NM)'],
  ['rapor', 'tprapor13.js', 'tarayici', 'periyodik rapor benzerinden başla + Excel yapıştır + foto-madde (v185; BEY_NM)'],
  ['rapor', 'tprapor14.js', 'tarayici', 'periyodik rapor sesle yazma + sıradaki boş alan (v185; BEY_NM)'],
  ['rapor', 'tprapor15.js', 'tarayici', 'periyodik rapor gömülü jsPDF, ağ olmadan PDF (v185)'],
  ['güzergâh', 'test_cizim_sembol.js', 'sayac', 'DXF sembol blokları, yazıdan cihaz, daire ayırma, linye bölme (v199)'],
  ['güzergâh', 'test_v200.js', 'sayac', 'duvar kenarından en kısa güzergâh: kopuk hat yok, sembole ve panoya değer, kesişme, kablo boyu (v200)'],
  ['güzergâh', 'dxfsembolapp.js', 'tarayici', 'DXF yükle → semboller, linyeler, yükleme tablosu, icmal (v199)'],
  ['güzergâh', 'duzapp.js', 'tarayici', 'proje çizim stili: arayüz düğmeleri ve çizim'],
  ['güzergâh', 'rotapp.js', 'tarayici', 'eski güzergâh arayüzü kaldırıldı; otomatik algoritma ve rotaNokta verisi duruyor'],
  ['güzergâh', 'tpapp.js', 'tarayici', 'tesisat planı uçtan uca'],
  ['hesap', 'mtapp.js', 'sayac', 'malzeme listesi (metraj) ve birim fiyat'],
  ['güzergâh', 'prfapp.js', 'sayac', 'çizim profili ekranı, tesisat planı alanlarında yenileme'],
  ['güzergâh', 'odaapp.js', 'sayac', 'adsız odaya ad, aydınlatma bağlantısı korunur, zayıf akım kolonu aracı'],
  ['çıktı', 'pafapp.js', 'sayac', 'pafta kâğıt boyu ve yön, PDF sayfa boyu'],
  ['hesap', 'denapp.js', 'sayac', 'tesisat planı denetimi (Kontrol sekmesi)'],
  ['mimari', 'katmapp.js', 'sayac', 'katman yöneticisi, temizleme özeti, hatırlanan kategoriler'],
  ['güzergâh', 'cadapp.js', 'sayac', 'CAD araçları: ölçü, çoklu seçim, taşı, kopyala, hizala'],
  ['takip', 'revapp.js', 'sayac', 'revizyonda tesisat planı farkları ve etkilenen paftalar'],
  ['takip', 'dokapp.js', 'sayac', 'doküman kütüphanesi: tarayıcı ve hesap deposu'],
  ['çıktı', 'basapp.js', 'sayac', 'SEDAŞ başvuru adımları, belge listesi, portalda isteğe bağlı alanlar'],
  ['çıktı', 'kisaapp.js', 'sayac', 'belgeler pakette, kâğıda sığan plan ölçeği, eski fiyat uyarısı'],
  ['uçtan uca', 'sadeapp.js', 'sayac', 'sade ekran: basit / uzman, kenar menüsü, kontrol, çıktılar, tesisat planı düzeni ve araç grupları'],
  ['uçtan uca', 'gorapp.js', 'sayac', 'yeni görünüm: kart göstergeleri, bölüm sekmeleri, ΔU grafiği, kontrol halkası, basit üst çubuk'],
  ['uçtan uca', 'otoapp.js', 'sayac', 'plan değişince yükleme tablosuna otomatik aktarım; elle girilen sigorta / açıklama ve elle eklenen satır korunur; geri alma'],
  ['uçtan uca', 'sade2app.js', 'sayac', 'sadeleştirme 2: abone alanları ve menü, topraklama ayrıntıları, kolon şeması ekrana sığar, diğer çıktılar katlı'],
  ['uçtan uca', 'anaapp.js', 'sayac', 'ana sigorta tipi: Kompakt / C otomat (İcmal, Kontrol)'],
  ['güzergâh', 'aydapp.js', 'tarayici', 'odalardan aydınlatma'],
  ['güzergâh', 'aydkatapp.js', 'tarayici', 'aydınlatma katalog ve yerleştirme'],
  ['zayıf', 'test_zayif.js', 'sayac', 'kutu bağı, yangın algılama, ortak alan, kamera'],
  ['zayıf', 'zapp.js', 'tarayici', 'zayıf akım şeması'],
  ['zayıf', 'zpapp.js', 'tarayici', 'plandaki zayıf akım → kolon şeması'],
  ['zayıf', 'yanapp.js', 'tarayici', 'yangın denetimi ve öneriler'],
  ['kolon şeması', 'altsema.js', 'tarayici', 'alt pano şemaları'],
  ['kolon şeması', 'bapp.js', 'tarayici', 'birleşik şema'],
  ['kolon şeması', 'bapp2.js', 'tarayici', 'birleşik şema 2'],
  ['kolon şeması', 'hidapp.js', 'tarayici', 'hidrofor / eşpotansiyel'],
  ['PDF/DXF', 'altpdf.js', 'tarayici', 'alt pano PDF'],
  ['PDF/DXF', 'gapp.js', 'tarayici', 'çatı GES PDF/DXF, teslim dosyası'],
  ['PDF/DXF', 'villa2.js', 'cikis', 'villa çizimi üretimi'],
  ['PDF/DXF', 'zt.js', 'cikis', 'zayıf akım çizimi üretimi'],
  ['PDF/DXF', 'zt2.js', 'cikis', 'zayıf akım çizimi üretimi 2'],
  ['PDF/DXF', 'kt2.js', 'cikis', 'tesisat planı DXF üretimi'],
  ['kaydet/geri yükle', 'test_depo.js', 'sayac', 'sıkıştırma, parçalama, özet, bütünlük'],
  ['kaydet/geri yükle', 'depoapp.js', 'tarayici', 'veritabanı sınırı, sürüm, çöp kutusu, IndexedDB taşıma'],
  ['uçtan uca', 'test.js', 'cikis', 'genel duman testi'],
  ['uçtan uca', 'portalapp.js', 'tarayici', 'SEDAŞ portal yer imi: önizleme ve onaylı doldurma (yapay sayfa)'],
];
const tarayiciTur = t => t === 'tarayici' || t === 'tasma';
let secili = T.filter(x => (!grupSec.length || grupSec.includes(x[0])) && fs.existsSync(path.join(KOK, x[1].split(' ')[0])));
const eksik = T.filter(x => !fs.existsSync(path.join(KOK, x[1].split(' ')[0]))).map(x => x[1]);
if (hizli) secili = secili.filter(x => !tarayiciTur(x[2]));
if (liste) { let g0 = ''; secili.forEach(x => { if (x[0] !== g0) { g0 = x[0]; console.log('\n' + g0); } console.log('  ' + x[1].padEnd(28) + ' ' + x[3]); }); if (eksik.length) console.log('\nbulunamayan:', eksik.join(', ')); process.exit(0); }

// 1) derleme ve test sayfaları
// Dil ortamı tanımsızsa (LANG yok, ör. bazı sunucular / kapsayıcılar) Chromium ASCII dışı karakterli yoldaki dosyayı yükleyemiyor (ör. "…/çalışma/…"):
// dosya seçimi sessizce boş kalıyor. Bu yüzden alt süreçlere UTF-8 dil ortamı verilir (Windows'ta gerekmez).
const ORTAM = Object.assign({}, process.env, { BEY_KOK: KOK }, process.platform !== 'win32' && !process.env.LANG && !process.env.LC_ALL ? { LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' } : {});
function kos(komut, args, zaman) { return spawnSync(komut, args, { cwd: KOK, encoding: 'utf8', timeout: zaman || 180000, maxBuffer: 64 * 1024 * 1024, env: ORTAM }); }
const py = ['python3', 'python'].find(k => { const r = spawnSync(k, ['--version'], { encoding: 'utf8' }); return r.status === 0; });
if (!py) { console.error('python3 bulunamadı: derleme (build.py) için gerekli.'); process.exit(2); }
const d = kos(py, ['build.py']);
if (d.status !== 0) { console.error('Derleme başarısız:\n' + (d.stderr || d.stdout)); process.exit(1); }
const html = fs.readFileSync(path.join(KOK, 'tuelsan_proje.html'), 'utf8');
fs.writeFileSync(path.join(KOK, 't_gercek.html'), html);
fs.writeFileSync(path.join(KOK, 't.html'), html.replace('var ornekGizli = true;', 'var ornekGizli = false;'));
fs.mkdirSync(path.join(KOK, 'shots'), { recursive: true });
let pw = true; try { require.resolve('playwright', { paths: [KOK] }); } catch (e) { pw = false; }
console.log('Derleme tamam (' + Math.round(html.length / 1024) + ' KB). Node ' + process.version + (pw ? ', Playwright var' : ', Playwright YOK: tarayıcı testleri atlanacak'));

// 2) testler
const sonuc = [];
for (const [grup, dosya, tur, acik] of secili) {
  const p = dosya.split(' '), t0 = Date.now();
  if (tarayiciTur(tur) && !pw) { sonuc.push({ grup, dosya, durum: 'atlandı', neden: 'Playwright kurulu değil', ms: 0 }); continue; }
  const r = kos(process.execPath, [path.join(KOK, p[0])].concat(p.slice(1)), tarayiciTur(tur) ? 240000 : 180000);
  const out = ((r.stdout || '') + (r.stderr || '')).trim(), satir = out.split('\n'), son = (satir[satir.length - 1] || '').trim(), ms = Date.now() - t0;
  let gecti = r.status === 0, ayr = '';
  if (tur === 'sayac') { const m = out.match(/(\d+) geçti, (\d+) hata\s*$/); gecti = gecti && !!m && m[2] === '0'; ayr = m ? m[1] + ' denetim' : ''; }
  if (tur === 'tarayici') gecti = gecti && /^(hata )?\[\]$/.test(son);
  if (tur === 'tasma') gecti = gecti && !/taşma [1-9]|hata|Error/i.test(out.replace(/0 hata/g, ''));
  if (r.error && r.error.code === 'ETIMEDOUT') { gecti = false; ayr = 'zaman aşımı'; }
  const atl = (out.match(/^ATLANDI .*/gm) || []);
  sonuc.push({ grup, dosya, durum: gecti ? 'geçti' : 'kaldı', ayrinti: ayr, atlanan: atl.map(a => a.slice(8)), ms, cikti: gecti ? undefined : satir.slice(-12).join('\n') });
  process.stdout.write((gecti ? '  ✓ ' : '  ✗ ') + grup.padEnd(18) + dosya.padEnd(28) + String(ms).padStart(7) + ' ms ' + ayr + (atl.length ? ' (' + atl.length + ' adım atlandı: yerel veri yok)' : '') + '\n');
  if (!gecti) console.log(satir.slice(-8).map(s => '      ' + s).join('\n'));
}

// 3) özet
const gruplar = [...new Set(sonuc.map(s => s.grup))];
console.log('\nGrup'.padEnd(20) + 'geçti  kaldı  atlandı');
gruplar.forEach(g => { const l = sonuc.filter(s => s.grup === g); console.log(g.padEnd(19) + String(l.filter(s => s.durum === 'geçti').length).padStart(5) + String(l.filter(s => s.durum === 'kaldı').length).padStart(7) + String(l.filter(s => s.durum === 'atlandı').length).padStart(9)); });
const G = sonuc.filter(s => s.durum === 'geçti').length, Kq = sonuc.filter(s => s.durum === 'kaldı').length, A = sonuc.filter(s => s.durum === 'atlandı').length;
console.log('\nSonuç: ' + G + ' geçti, ' + Kq + ' kaldı, ' + A + ' atlandı' + (eksik.length ? ' · bulunamayan dosya: ' + eksik.join(', ') : ''));
fs.writeFileSync(path.join(__dirname, 'sonuc.json'), JSON.stringify({ tarih: new Date().toISOString(), makine: os.platform() + ' ' + os.arch() + ', ' + os.cpus().length + ' çekirdek', node: process.version, gecti: G, kaldi: Kq, atlandi: A, testler: sonuc }, null, 1));
process.exitCode = Kq ? 1 : 0;
