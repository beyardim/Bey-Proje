process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
// Aydınlatma hesabı testleri (calc.js aydinlatma, ufAra; kat.js odaYerlesim; kayit.js). Beklenenler el hesabıyla, tolerans açık.
const fs = require('fs'), path = require('path'), C = require('./calc.js'), K = require('./kat.js'), HK = require('./kayit.js'), P = require('./plan.js');
let ok = 0, hata = 0;
const t = (ad, k, ek) => { if (k) ok++; else { hata++; console.log('HATA', ad, ek == null ? '' : ek); } };
const yakin = (a, b, tol) => Math.abs(a - b) <= tol;
const MAX = C.armaturKatalog({}).find(a => a.id === 'wc-maxima-600');

// 1) geriye uyum: η elle girilen satır v128 ile aynı n (d·E·A/(Φ·η) yukarı)
{ const r = C.aydinlatma([{ mahal: 'Ofis', a: '5', b: '4', H: '3', E: '500', phi: '4000', W: '40', eta: '0,5' }]).satirlar[0];
  // A = 20, h = 2,5, k = 20/(2,5·9) = 0,889; n = ⌈1,25·500·20/(4000·0,5)⌉ = ⌈6,25⌉ = 7
  t('A = 20', r.A === 20); t('k = 0,889', yakin(r.k, 20 / 22.5, 1e-9)); t('n = 7', r.n === 7, r.n); t('P = 280 W', r.P === 280);
  t('Eort = 7·4000·0,5/(1,25·20) = 560', yakin(r.Eger, 560, 1e-9)); t('MF = 0,8', yakin(r.MF, 0.8, 1e-12)); t('η elle uyarısı', r.uyari.some(u => /elle/.test(u))); }
// 2) üretici tablosundan η: k tam tablo değerinde ve arada (doğrusal)
{ t('katalog yüklü', !!MAX && MAX.k.length === 9);
  const u1 = C.ufAra(MAX, 1.25, '0.7/0.5/0.2'); t('k = 1,25 → 0,53', yakin(u1.v, 0.53, 1e-12), u1.v);
  const u2 = C.ufAra(MAX, 1.75, '0.7/0.5/0.2'); t('k = 1,75 → (0,56 + 0,59)/2 = 0,575', yakin(u2.v, 0.575, 1e-12), u2.v);
  const u3 = C.ufAra(MAX, 2.2, '0.5/0.3/0.2'); t('k = 2,2, 0,5/0,3/0,2 → 0,56 + 0,4·0,03 = 0,572', yakin(u3.v, 0.572, 1e-12), u3.v);
  const u4 = C.ufAra(MAX, 0.5, '0.7/0.5/0.2'); t('k tablonun altında → uç değer + uyarı', u4.v === 0.44 && /altında/.test(u4.uyari));
  const u5 = C.ufAra(MAX, 6, '0.7/0.5/0.2'); t('k tablonun üstünde → uç değer + uyarı', u5.v === 0.67 && /üstünde/.test(u5.uyari));
  const u6 = C.ufAra(MAX, 1.5, '0.8/0.7/0.2'); t('olmayan yansıma satırı → hata', !!u6.hata); }
// 3) satırda katalog: η tablodan, Φ ve W katalogdan; kaynak raporlanır
{ const r = C.aydinlatma([{ mahal: 'Toplantı', a: '6', b: '5', H: '2,8', E: '500', arm: 'wc-maxima-600' }]).satirlar[0];
  // h = 2,3; k = 30/(2,3·11) = 1,1858 → η = 0,50 + (0,53 − 0,50)·(1,1858 − 1)/0,25
  const k = 30 / (2.3 * 11), eta = 0.50 + 0.03 * (k - 1) / 0.25, n = Math.ceil(1.25 * 500 * 30 / (5400 * eta) - 1e-9);
  t('η tablodan', r.etaOto && yakin(r.eta, eta, 1e-12), r.eta); t('Φ katalogdan 5400', r.phi === 5400); t('W katalogdan 72', r.W === 72);
  t('n el hesabıyla aynı', r.n === n, r.n + ' / ' + n); t('kaynak metninde üretici ve k', /Whitecroft/.test(r.etaKaynak) && /k = 1,19|k = 1.19/.test(r.etaKaynak.replace('.', ',')) || /1.19/.test(r.etaKaynak));
  t('lamba akısı notu', r.kaynak.some(x => /lamba akısı/.test(x)));
  const r2 = C.aydinlatma([{ mahal: 'Toplantı', a: '6', b: '5', H: '2,8', E: '500', arm: 'wc-maxima-600', eta: '0,6' }]).satirlar[0]; t('elle η katalogdan önce gelir', r2.eta === 0.6 && !r2.etaOto); }
// 4) projenin kendi kataloğu (kullanıcının girdiği üretici tablosu)
{ const proje = { armaturler: [{ id: 'arm1', ad: 'Deneme LED panel', uretici: 'Deneme', temel: 'armatur', phi: 3600, W: 36, k: [0.6, 1, 2, 5], yans: ['0.7/0.5/0.2'], uf: [[0.5, 0.65, 0.8, 0.9]] }] };
  const r = C.aydinlatma([{ mahal: 'Oda', a: '4', b: '4', H: '2,8', E: '300', arm: 'arm1' }], proje).satirlar[0];
  const k = 16 / (2.3 * 8), eta = 0.5 + 0.15 * (k - 0.6) / 0.4;   // k = 0,8696
  t('kullanıcı kataloğundan η', yakin(r.eta, eta, 1e-12), r.eta); t('n = ⌈1,25·300·16/(3600·η)⌉', r.n === Math.ceil(1.25 * 300 * 16 / (3600 * eta) - 1e-9)); }
// 5) bakım faktörü: d girilirse MF = 1/d
{ const r = C.aydinlatma([{ mahal: 'X', a: '4', b: '4', H: '3', E: '300', phi: '3000', W: '30', eta: '0,6', d: '1,5' }]).satirlar[0]; t('MF = 1/1,5', yakin(r.MF, 1 / 1.5, 1e-12)); t('d girdisi', !r.dOto); }
// 6) hedef aydınlık: mahal adından TS EN 12464-1 tipik
{ const r = C.aydinlatma([{ mahal: 'Büro 1', a: '4', b: '4', H: '3', phi: '3000', W: '30', eta: '0,6' }]).satirlar[0]; t('büro → 500 lx (otomatik)', r.E === 500 && r.eOto); }
// 7) hesap kaydı: formül = sonuç
{ const Pq = { aboneler: [], aydinlatma: [{ mahal: 'Toplantı', a: '6', b: '5', H: '2,8', E: '500', arm: 'wc-maxima-600' }] }, Rq = C.hesapla(Pq), L = HK.kayitlar(Pq, Rq).filter(k => /^ayd\./.test(k.kod));
  t('aydınlatma kaydı', L.length === 1); t('kayıt formül denetimi', HK.dogrula(L).length === 0, HK.dogrula(L)); t('kayıt sonucu UYGUN (Eort ≥ E)', L[0] && L[0].sonuc === 'UYGUN'); }
// 8) armatür yerleşimi: SHR × h sınırı ve duvar mesafesi
{ const M = K.mimariHazirla(P.oku(fs.readFileSync(path.join(__dirname, 'altin/dxf/sentetik_cift_cm.dxf')), { geometri: true }), ''), T = K.temizle(M, { mod: 'elektrik', duvar: true, aciklik: true });
  const oda = K.odalar(T).find(o => o.isim === 'YATAK ODASI'), w = oda.x2 - oda.x1, h = oda.y2 - oda.y1;
  const y1 = K.odaYerlesim(T, oda, 2); t('2 armatür, sınırsız', y1.p.length === 2 && !y1.artis);
  const y2 = K.odaYerlesim(T, oda, 2, 2.3 * 1.5); t('SHR sınırı → aralık ≤ 3,45 m', y2.aralik[0] <= 3.45 + 1e-9 && y2.aralik[1] <= 3.45 + 1e-9, JSON.stringify(y2.aralik)); t('eklenen adet raporlanır', y2.p.length === 2 + y2.artis && y2.artis > 0, y2.artis);
  t('ilk armatür duvardan aralığın yarısı', yakin(y2.p[0][0] - oda.x1, y2.aralik[0] / 2, 0.11)); }
console.log(ok + ' geçti, ' + hata + ' hata');
process.exitCode = hata ? 1 : 0;
