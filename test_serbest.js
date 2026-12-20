// v184: Tesisat planı serbest çizim katmanı (saf modül) ve DXF geri okuma testi
const S = require('./tesisat_serbest.js'), C = require('./tesisat_cad.js'), P = require('./plan.js'), SM = require('./sema.js');
let ok = 0, hata = 0;
const dogru = (ad, k, ek) => { if (k) ok++; else { hata++; console.log('  HATA', ad, ek === undefined ? '' : JSON.stringify(ek)); } };
const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), yak = (a, b, t) => Math.abs(a - b) <= (t || 1e-6);
const yeniPl = () => { const pl = { id: 'p1', semboller: [], ad: 'Test' }; C.veri(pl); return pl; };

// ---- ekleme ve doğrulama
let pl = yeniPl(), r;
r = S.ekle(pl, { t: 'cizgi', p1: [0, 0], p2: [3, 4] }); dogru('çizgi eklenir, kimlik z1, varsayılan katman SERBEST, renk 7', r.ok && r.n.id === 'z1' && r.n.katman === 'SERBEST' && r.n.ci === 7, r);
dogru('sıfır uzunluklu çizgi reddedilir', !S.ekle(pl, { t: 'cizgi', p1: [1, 1], p2: [1, 1] }).ok);
dogru('çizgide NaN reddedilir', !S.ekle(pl, { t: 'cizgi', p1: [NaN, 0], p2: [1, 1] }).ok);
dogru('negatif yarıçaplı daire reddedilir', !S.ekle(pl, { t: 'daire', x: 0, y: 0, r: -1 }).ok);
dogru('boş yazı reddedilir', !S.ekle(pl, { t: 'yazi', x: 0, y: 0, h: 0.2, s: '' }).ok);
dogru('bilinmeyen tür reddedilir', !S.ekle(pl, { t: 'spline' }).ok);
dogru('tek noktalı çoklu çizgi reddedilir', !S.ekle(pl, { t: 'pl', p: [[0, 0]] }).ok);
dogru('yay açısı sıfır reddedilir', !S.ekle(pl, { t: 'yay', x: 0, y: 0, r: 1, a1: 30, a2: 30 }).ok || S.yayAcisi({ a1: 30, a2: 30 }) === 360);
dogru('sık tarama reddedilir', !S.ekle(pl, { t: 'tarama', p: [[0, 0], [100, 0], [100, 100], [0, 100]], aralik: 0.01 }).ok);
dogru('olmayan blok reddedilir', !S.ekle(pl, { t: 'ekle', blok: 'YOK', x: 0, y: 0 }).ok);
dogru('katman adı temizlenir', S.katmanAdi('a/b:c') === 'A_B_C' && S.katmanAdi('') === 'SERBEST');
dogru('hesaba giren veri değişmedi: hat, düğüm, bağ yok', pl.cad.hatlar.length === 0 && pl.cad.dugumler.length === 0 && pl.cad.baglar.length === 0);

// ---- çıktı elemanları
pl = yeniPl();
S.ekle(pl, { t: 'cizgi', p1: [0, 0], p2: [4, 0], ci: 1, katman: 'DUVAR' });
S.ekle(pl, { t: 'daire', x: 2, y: 2, r: 1, ci: 5 });
S.ekle(pl, { t: 'yazi', x: 1, y: 3, h: 0.2, s: 'SALON', rot: 90 });
S.ekle(pl, { t: 'yay', x: 0, y: 0, r: 2, a1: 0, a2: 90 });
let E = []; S.planE(E, pl, 0.35);
const dk = E.filter(e => e.dk === 'DUVAR'); dogru('çizgi elemanı DUVAR katmanında ve kırmızı (ACI 1)', dk.length === 1 && dk[0].ci === 1 && dk[0].c === '#e03131' && dk[0].t === 'L', dk);
dogru('daire C elemanı', E.some(e => e.t === 'C' && e.r === 1 && e.ci === 5));
dogru('yazı T elemanı döndürülmüş', E.some(e => e.t === 'T' && e.s === 'SALON' && e.rot === 90));
const yp = E.filter(e => e.arkParca); dogru('yay: kısa parçalar, ilk parça ark bilgisi taşır', yp.length >= 18 && yp[0].ark && yp[0].ark.a1 === 0 && yp[0].ark.a2 === 90 && yp[0].ark.n === yp.length, yp.length);
dogru('yay uçları (2,0) ve (0,2)', d2([yp[0].x1, yp[0].y1], [2, 0]) < 1e-9 && d2([yp[yp.length - 1].x2, yp[yp.length - 1].y2], [0, 2]) < 1e-9);
// kapalı katman çıktıya girmez
pl.cad.ayar.katmanKapali = { DUVAR: 1 }; E = []; S.planE(E, pl, 0.35); dogru('kapalı katman çıktıya girmez', !E.some(e => e.dk === 'DUVAR') && E.some(e => e.t === 'C'));
pl.cad.ayar.katmanKapali = {};
// DXF'te gerçekten CIRCLE, ARC, TEXT, LINE yazılıyor ve katman var
E = []; S.planE(E, pl, 0.35); const dxfB = SM.dxf(E), dxfT = Buffer.from(dxfB).toString('latin1');
// v187: R2013 yazıcı; varlıklar tutamaç (5), sahip (330) ve alt sınıf (100) kodları taşır → grup çiftlerine ayırıp bakılır
const dxfV = (() => { const L = dxfT.split('\r\n'), V = []; let c = null; for (let i = 0; i + 1 < L.length; i += 2) { if (L[i].trim() === '0') { c = { tip: L[i + 1], g: [] }; V.push(c); } else if (c) c.g.push([L[i].trim(), L[i + 1]]); } return V; })();
const dxfG = (v, k) => (v.g.find(q => q[0] === String(k)) || [])[1];
dogru('DXF: DUVAR katmanı tanımlı', dxfV.some(v => v.tip === 'LAYER' && dxfG(v, 2) === 'DUVAR'));
dogru('DXF: CIRCLE var', dxfV.some(v => v.tip === 'CIRCLE' && dxfG(v, 8) === 'SERBEST'));
dogru('DXF: tek ARC (parçalar çizgi olarak yazılmadı)', dxfV.filter(v => v.tip === 'ARC').length === 1 && dxfV.filter(v => v.tip === 'LINE').length === 1, dxfV.filter(v => v.tip === 'LINE').length);
dogru('DXF: TEXT döndürülmüş (50 = 90)', dxfV.some(v => v.tip === 'TEXT' && dxfG(v, 8) === 'SERBEST' && +dxfG(v, 50) === 90));

// ---- üç noktadan yay
let yy3 = S.yay3([1, 0], [0, 1], [-1, 0]); dogru('yay3: saat yönünün tersi', yy3 && yak(yy3.x, 0) && yak(yy3.y, 0) && yak(yy3.r, 1) && yak(yy3.a1, 0) && yak(yy3.a2, 180), yy3);
yy3 = S.yay3([-1, 0], [0, 1], [1, 0]); dogru('yay3: ters yönde uçlar yer değiştirir ama aynı yay', yy3 && yak(yy3.a1, 0) && yak(yy3.a2, 180) && S.mesafe({ cad: { serbest: { n: [], bloklar: {} } } }, Object.assign({ t: 'yay' }, yy3), [0, 1], 0.1) < 1e-9, yy3);
dogru('yay3: doğrusal üç nokta reddedilir', S.yay3([0, 0], [1, 1], [2, 2]) === null);
yy3 = S.yay3([2, 0], [0, 2], [0, -2]); dogru('yay3: 3/4 çember (a1 = 270 → a2 = 90 ters yön)', yy3 && yak(yy3.r, 2) && S.mesafe({}, Object.assign({ t: 'yay' }, yy3), [0, 2], 0.1) < 1e-9, yy3);

// ---- ölçü
pl = yeniPl(); r = S.ekle(pl, { t: 'olcu', p1: [0, 0], p2: [5, 0], ofs: 1 }); E = []; S.planE(E, pl, 0.35);
dogru('ölçü: metin "5,00"', E.some(e => e.t === 'T' && e.s === '5,00'), E.filter(e => e.t === 'T'));
dogru('ölçü: iki uzantı + ölçü çizgisi + iki işaret = 5 çizgi', E.filter(e => e.t === 'L').length === 5, E.filter(e => e.t === 'L').length);
const ol = E.filter(e => e.t === 'L' && Math.abs(e.y1 - 1) < 1e-9 && Math.abs(e.y2 - 1) < 1e-9); dogru('ölçü çizgisi y=1 hizasında 5 m', ol.length === 1 && yak(Math.abs(ol[0].x2 - ol[0].x1), 5));
S.ozellik(pl, [r.n.id], { metin: 'ÖZEL' }); E = []; S.planE(E, pl, 0.35); dogru('ölçü metni elle değiştirilebilir', E.some(e => e.s === 'ÖZEL'));
r = S.ekle(pl, { t: 'olcu', p1: [0, 0], p2: [3, 4], ofs: -0.5 }); E = []; S.planE(E, pl, 0.35); dogru('eğik ölçü: 5,00', E.some(e => e.s === '5,00'));
const eg = E.filter(e => e.t === 'T' && e.s === '5,00').slice(-1)[0]; dogru('eğik ölçü metni okunur yönde (rot 0-90 ya da 270-360)', eg && (eg.rot <= 90 || eg.rot >= 270), eg);

// ---- tarama
const kare = [[0, 0], [10, 0], [10, 10], [0, 10]];
let tc = S.taramaCizgileri(kare, 0, 1); dogru('tarama yatay: 10 çizgi, her biri 10 m', tc.length === 10 && tc.every(q => yak(Math.abs(q[2] - q[0]), 10, 1e-6)), tc.length);
tc = S.taramaCizgileri(kare, 45, 1); dogru('tarama 45°: tüm uçlar kare içinde', tc.length > 10 && tc.every(q => [[q[0], q[1]], [q[2], q[3]]].every(p => p[0] >= -1e-6 && p[0] <= 10 + 1e-6 && p[1] >= -1e-6 && p[1] <= 10 + 1e-6)), tc.length);
const L2 = [[0, 0], [10, 0], [10, 5], [5, 5], [5, 10], [0, 10]];   // L biçimli, içbükey
tc = S.taramaCizgileri(L2, 0, 1); dogru('içbükey tarama: kesik parçalara bölünür (y=7,5 → 5 m)', tc.some(q => yak(q[1], 7.5) && yak(Math.abs(q[2] - q[0]), 5, 1e-6)) && tc.some(q => yak(q[1], 2.5) && yak(Math.abs(q[2] - q[0]), 10, 1e-6)));
const alan = tc.reduce((s, q) => s + Math.abs(q[2] - q[0]) * 1, 0); dogru('içbükey tarama toplam uzunluk = alan / aralık (75)', yak(alan, 75, 1e-6), alan);
pl = yeniPl(); S.ekle(pl, { t: 'tarama', p: kare, aralik: 2, aci: 0, capraz: true }); E = []; S.planE(E, pl, 0.35); dogru('çapraz tarama + sınır', E.length === 5 + 5 + 4, E.length);
pl = yeniPl(); S.ekle(pl, { t: 'tarama', p: kare, aralik: 2, aci: 0, sinir: false }); E = []; S.planE(E, pl, 0.35); dogru('sınırsız tarama', E.length === 5, E.length);

// ---- dönüşümler
pl = yeniPl(); S.ekle(pl, { t: 'cizgi', p1: [0, 0], p2: [2, 0] }); S.ekle(pl, { t: 'daire', x: 1, y: 1, r: 0.5 }); S.ekle(pl, { t: 'yay', x: 0, y: 0, r: 1, a1: 0, a2: 90 }); S.ekle(pl, { t: 'yazi', x: 0, y: 0, h: 0.2, s: 'A', rot: 0 });
S.ekle(pl, { t: 'olcu', p1: [0, 0], p2: [2, 0], ofs: 1 });
const idler = pl.cad.serbest.n.map(n => n.id);
r = S.tasi(pl, idler, 3, 4); dogru('taşı: tüm türler', r.ok && r.say === 5 && d2(S.bul(pl, 'z1').p1, [3, 4]) < 1e-9 && d2([S.bul(pl, 'z2').x, S.bul(pl, 'z2').y], [4, 5]) < 1e-9);
r = S.tasi(pl, idler, 1, 0, true); dogru('kopya: yeni kimlikler, kaynak yerinde', r.ok && r.idler.length === 5 && pl.cad.serbest.n.length === 10 && d2(S.bul(pl, 'z1').p1, [3, 4]) < 1e-9);
S.sil(pl, r.idler); dogru('sil', pl.cad.serbest.n.length === 5);
r = S.dondur(pl, ['z3'], [3, 4], 90); const y3 = S.bul(pl, 'z3'); dogru('yay döndür: açılar +90', r.ok && yak(y3.a1, 90) && yak(y3.a2, 180), y3);
const yz = S.bul(pl, 'z4'); S.dondur(pl, ['z4'], [0, 0], 90); dogru('yazı döndür: rot 90', S.bul(pl, 'z4').rot === 90);
pl = yeniPl(); S.ekle(pl, { t: 'yay', x: 0, y: 0, r: 1, a1: 0, a2: 90 }); S.yansit(pl, ['z1'], [0, 0], [1, 0]); let ya = S.bul(pl, 'z1'); dogru('yay x ekseninde yansıt: 270-360', yak(ya.a1, 270) && yak(ya.a2, 0, 1e-6) || yak(ya.a2, 360, 1e-6), ya);
S.ekle(pl, { t: 'olcu', p1: [0, 0], p2: [4, 0], ofs: 1 }); S.yansit(pl, ['z2'], [0, 0], [10, 0]);
E = []; S.planE(E, pl, 0.35); const yl = E.filter(e => e.t === 'L' && e.x1 !== undefined && !e.arkParca && Math.abs(e.y1 + 1) < 1e-9 && Math.abs(e.y2 + 1) < 1e-9); dogru('ölçü yansıyınca ölçü çizgisi karşı tarafta (y=-1)', yl.length === 1, yl.length);
pl = yeniPl(); S.ekle(pl, { t: 'daire', x: 2, y: 0, r: 1 }); r = S.olcekle(pl, ['z1'], [0, 0], 2); dogru('ölçekle: merkez ve yarıçap', yak(S.bul(pl, 'z1').x, 4) && yak(S.bul(pl, 'z1').r, 2));
dogru('ölçek sıfır reddedilir', !S.olcekle(pl, ['z1'], [0, 0], 0).ok);
dogru('yansıma ekseni aynı nokta reddedilir', !S.yansit(pl, ['z1'], [1, 1], [1, 1]).ok);
r = S.dizi(pl, ['z1'], { sat: 2, sut: 3, dx: 5, dy: 4 }); dogru('dizi 2x3: 5 kopya', r.ok && r.say === 5 && pl.cad.serbest.n.length === 6);
dogru('dizi 400 üstü reddedilir', !S.dizi(pl, ['z1'], { sat: 30, sut: 30, dx: 1, dy: 1 }).ok);
// kilitli katman dönüşümü engeller
pl = yeniPl(); S.ekle(pl, { t: 'cizgi', p1: [0, 0], p2: [1, 0], katman: 'K' }); pl.cad.ayar.katmanKilitli = { K: 1 }; dogru('kilitli katman taşınmaz', !S.tasi(pl, ['z1'], 1, 1).ok && S.enYakin(pl, [0.5, 0], 0.1) === null);

// ---- seçim
pl = yeniPl(); S.ekle(pl, { t: 'cizgi', p1: [0, 0], p2: [10, 0] }); S.ekle(pl, { t: 'daire', x: 5, y: 5, r: 2 }); S.ekle(pl, { t: 'tarama', p: [[20, 0], [24, 0], [24, 4], [20, 4]], aralik: 1 });
dogru('enYakin: çizgi', S.enYakin(pl, [3, 0.05], 0.2).n.id === 'z1');
dogru('enYakin: daire çevresi', S.enYakin(pl, [7.05, 5], 0.2).n.id === 'z2' && S.enYakin(pl, [5, 5], 0.2) === null);
dogru('enYakin: tarama içi seçilir', S.enYakin(pl, [22, 2], 0.2).n.id === 'z3');
dogru('enYakin: boş yer', S.enYakin(pl, [15, 15], 0.2) === null);
dogru('pencere: tamamen içindekiler', JSON.stringify(S.pencereSec(pl, [-1, -1], [11, 1], false)) === '["z1"]');
dogru('pencere: kesişenler', S.pencereSec(pl, [4, -1], [6, 8], true).sort().join() === 'z1,z2', S.pencereSec(pl, [4, -1], [6, 8], true));

// ---- blok
pl = yeniPl(); S.ekle(pl, { t: 'daire', x: 1, y: 1, r: 0.5 }); S.ekle(pl, { t: 'cizgi', p1: [1, 1], p2: [3, 1] });
r = S.blokTanimla(pl, 'priz', ['z1', 'z2'], [1, 1], true); dogru('blok tanımla: ad büyük harf, seçim yerleşime dönüştü', r.ok && r.ad === 'PRIZ' && pl.cad.serbest.n.length === 1 && pl.cad.serbest.n[0].t === 'ekle', r);
dogru('blok içi taban noktasına göre', JSON.stringify(pl.cad.serbest.bloklar.PRIZ.n[1].p1) === '[0,0]');
dogru('aynı adla blok reddedilir', !S.blokTanimla(pl, 'PRIZ', ['z3'], [0, 0]).ok);
r = S.ekle(pl, { t: 'ekle', blok: 'PRIZ', x: 10, y: 10, rot: 90, olcek: 2 }); E = []; S.elemanlar(pl, r.n, 0.35, E);
const bl = E.filter(e => e.t === 'L')[0]; dogru('blok yerleşimi: 90° dönüş + ölçek 2: çizgi (10,10)→(10,14)', d2([bl.x1, bl.y1], [10, 10]) < 1e-9 && d2([bl.x2, bl.y2], [10, 14]) < 1e-9, bl);
const bc = E.filter(e => e.t === 'C')[0]; dogru('blok içindeki daire ölçeklendi (r=1) ve (10,10) merkezli', bc && yak(bc.r, 1) && d2([bc.x, bc.y], [10, 10]) < 1e-9, bc);
r = S.ekle(pl, { t: 'ekle', blok: 'PRIZ', x: 0, y: 0, ayna: true }); E = []; S.elemanlar(pl, r.n, 0.35, E); const ay = E.filter(e => e.t === 'L')[0]; dogru('blok ayna: çizgi sola gider', yak(ay.x2, -2), ay);
// yansıtma ile blok yerleşimi, patlatılmışın yansımasıyla aynı yeri verir
pl = yeniPl(); S.ekle(pl, { t: 'cizgi', p1: [0, 0], p2: [2, 1] }); S.blokTanimla(pl, 'B1', ['z1'], [0, 0], true);
const ins = S.ekle(pl, { t: 'ekle', blok: 'B1', x: 3, y: 2, rot: 30, olcek: 1.5 }).n.id;
const M = { tip: 'yansit', a: [1, 1], b: [4, 2] };
const sol = S.don(S.bul(pl, ins), M), a1 = []; S.elemanlar(pl, sol, 0.35, a1);
const pat = S.don(S.bul(pl, ins), { tip: 'tasi', dx: 0, dy: 0 }); const b0 = S.blokNesneleri(pl, pat, 0).map(o => S.don(o, M)), b1 = [];
b0.forEach(o => S.elemanlar(pl, o, 0.35, b1));
dogru('blok yansıtma = patlatıp yansıtma', a1.length === b1.length && a1.every((e, i) => d2([e.x1, e.y1], [b1[i].x1, b1[i].y1]) < 1e-3 && d2([e.x2, e.y2], [b1[i].x2, b1[i].y2]) < 1e-3), [a1[0], b1[0]]);   // 4 ondalık yuvarlama payı
r = S.blokPatlat(pl, ins); dogru('blok patlat: nesneler ayrışır', r.ok && r.say === 1 && S.bul(pl, ins) === null && pl.cad.serbest.n.some(n => n.t === 'cizgi'));

// ---- JSON gidiş-dönüş (kayıt) ve eski proje
pl = yeniPl(); S.ekle(pl, { t: 'daire', x: 1, y: 1, r: 1 }); S.ekle(pl, { t: 'tarama', p: kare, aralik: 2 });
const kopya = JSON.parse(JSON.stringify(pl)); dogru('JSON gidiş-dönüş aynı çıktıyı verir', (() => { const e1 = [], e2 = []; S.planE(e1, pl, 0.35); S.planE(e2, kopya, 0.35); return JSON.stringify(e1) === JSON.stringify(e2) && e1.length > 0; })());
const eski = { id: 'eski', semboller: [] }; E = []; S.planE(E, eski, 0.35); dogru('serbest verisi olmayan eski plan: çıktı boş, veri oluşmaz', E.length === 0 && !eski.cad);
dogru('varMi', !S.varMi(eski) && S.varMi(pl));

// ---- DXF yaz → geri oku (gidiş-dönüş)
pl = yeniPl();
S.ekle(pl, { t: 'cizgi', p1: [1, 1], p2: [4, 1], ci: 1, katman: 'DUVAR' });
S.ekle(pl, { t: 'pl', p: [[0, 0], [2, 0], [2, 2]], kapali: true, katman: 'DUVAR' });
S.ekle(pl, { t: 'daire', x: 5, y: 5, r: 1.25, katman: 'DUVAR' });
S.ekle(pl, { t: 'yay', x: 0, y: 0, r: 3, a1: 20, a2: 140, katman: 'YAY' });
S.ekle(pl, { t: 'yazi', x: 7, y: 7, h: 0.3, s: 'Mutfak ğüşiöç', rot: 15, katman: 'YAZI' });
E = []; S.planE(E, pl, 0.35); const buf = SM.dxf(E);
const ham = P.oku(buf, { ham: true });
dogru('ham okuma: varlık türleri', ham.ents.some(e => e.tip === 'LINE') && ham.ents.some(e => e.tip === 'ARC') && ham.ents.some(e => e.tip === 'YAZI'), ham.ents.map(e => e.tip));
let tas = S.katmanTaslak(ham, pl, false); dogru('katman taslağı: DUVAR, YAY, YAZI serbest önerilir', ['DUVAR', 'YAY', 'YAZI'].every(k => tas.some(t => t.ad === k && t.oneri === 'serbest')), tas);
const pl2 = yeniPl(); rap = S.dxfAl(pl2, ham, { katmanlar: { DUVAR: 'serbest', YAY: 'serbest', YAZI: 'serbest' }, carp: 1 });
dogru('dxfAl: nesne sayıları', pl2.cad.serbest.n.length === 5 || pl2.cad.serbest.n.length >= 5, rap);
const d1 = pl2.cad.serbest.n.find(n => n.t === 'daire'); dogru('daire geri geldi (5,5) r=1,25', d1 && yak(d1.x, 5, 1e-3) && yak(d1.y, 5, 1e-3) && yak(d1.r, 1.25, 1e-3), d1);
const y1 = pl2.cad.serbest.n.find(n => n.t === 'yay'); dogru('yay geri geldi: r=3, 20°→140°', y1 && yak(y1.r, 3, 1e-3) && yak(y1.a1, 20, 0.01) && yak(y1.a2, 140, 0.01), y1);
const z1 = pl2.cad.serbest.n.find(n => n.t === 'yazi'); dogru('yazı geri geldi: metin, yükseklik, açı ve katman', z1 && z1.s === 'Mutfak ğüşiöç' && yak(z1.h, 0.3, 1e-3) && yak(z1.rot, 15, 0.01) && z1.katman === 'YAZI', z1);
const cz = pl2.cad.serbest.n.filter(n => n.t === 'cizgi' && n.katman === 'DUVAR'); dogru('çizgiler DUVAR katmanında, kapalı poly 3 kenar', cz.length === 4, cz.length);
dogru('renk geri geldi (ACI 1)', pl2.cad.serbest.n.some(n => n.katman === 'DUVAR' && n.ci === 1));
dogru('rapor metni', /Serbest çizim/.test(S.raporMetni(rap)));
// yerineKoy: aynı dosya ikinci kez alınınca çoğalmaz
const say0 = pl2.cad.serbest.n.length; const rap2 = S.dxfAl(pl2, P.oku(buf, { ham: true }), { katmanlar: { DUVAR: 'serbest', YAY: 'serbest', YAZI: 'serbest' }, carp: 1 });
dogru('ikinci aktarım nesne sayısını artırmaz (katman yerine konur)', pl2.cad.serbest.n.length === say0 && rap2.silinen === say0, [pl2.cad.serbest.n.length, say0, rap2.silinen]);
const pl3 = yeniPl(); S.dxfAl(pl3, P.oku(buf, { ham: true }), { katmanlar: { DUVAR: 'serbest' }, carp: 1 }); dogru('yalnız seçilen katman alınır', pl3.cad.serbest.n.every(n => n.katman === 'DUVAR'));
const pl4 = yeniPl(); const rap4 = S.dxfAl(pl4, P.oku(buf, { ham: true }), { katmanlar: {}, carp: 1 }); dogru('hiçbir katman seçilmezse hiçbir şey eklenmez', !pl4.cad.serbest.n.length && Object.keys(rap4.atlanan).length > 0);
// birim çarpanı (cm → m)
const pl5 = yeniPl(); S.dxfAl(pl5, P.oku(buf, { ham: true }), { katmanlar: { DUVAR: 'serbest' }, carp: 0.01 }); const d5 = pl5.cad.serbest.n.find(n => n.t === 'daire'); dogru('birim çarpanı 0,01: r=0,0125', d5 && yak(d5.r, 0.0125, 1e-4), d5);

// ---- hat olarak alma (elektriksel veri yalnız istenirse)
pl = yeniPl(); const ELEK = [{ t: 'L', k: 'TP_LINYE', dk: 'ELEKTRIK_LINYE', x1: 0, y1: 0, x2: 5, y2: 0, c: '#000', ci: 7 }, { t: 'L', k: 'TP_LINYE', dk: 'ELEKTRIK_LINYE', x1: 5, y1: 0, x2: 5, y2: 3, c: '#000', ci: 7 }, { t: 'L', k: 'TP_LINYE', dk: 'ELEKTRIK_LINYE', x1: 9, y1: 9, x2: 9, y2: 12, c: '#000', ci: 7 }];
const hamE = P.oku(SM.dxf(ELEK), { ham: true }); tas = S.katmanTaslak(hamE, pl, false); dogru('ELEKTRIK_LINYE varsayılanı: atla (kendiliğinden hat olmaz)', tas.find(t => t.ad === 'ELEKTRIK_LINYE').oneri === 'atla');
let rp = S.dxfAl(pl, hamE, { katmanlar: { ELEKTRIK_LINYE: 'atla' } }); dogru('atla: hat oluşmaz', pl.cad.hatlar.length === 0 && rp.hat === 0);
rp = S.dxfAl(pl, hamE, { katmanlar: { ELEKTRIK_LINYE: 'hat' } }); dogru('hat: bitişik parçalar birleşir (2 hat: L biçimli + tek çizgi)', pl.cad.hatlar.length === 2 && rp.hat === 2 && pl.cad.hatlar.some(h => h.pts.length === 3), pl.cad.hatlar.map(h => h.pts));
dogru('alınan hatlar linyesiz ve bağlantısız (elle atanır)', pl.cad.hatlar.every(h => !h.linye) && pl.cad.baglar.length === 0 && pl.cad.dugumler.length === 0);
dogru('hat aktarımı serbest nesne üretmez', !S.varMi(pl));
const hn = pl.cad.hatlar.length; rp = S.dxfAl(pl, hamE, { katmanlar: { ELEKTRIK_LINYE: 'hat' } }); dogru('aynı hatlar ikinci kez eklenmez', pl.cad.hatlar.length === hn && rp.hatAtlanan === 2 && rp.hat === 0, rp);

// ---- ankraj: paftaya yerleşim ve küçültme ne olursa olsun plan koordinatı geri bulunur
dogru('ankraj metni', S.ankrajMetni('p1', 0, 0) === 'BEY|p1|0|0');
const ankE = [], s50 = 20, off = [137.5, 42.25], kf = 0.8;   // 1/50: 20 mm / m; pafta konumu ve küçültme 0,8
const kd = (p) => [off[0] + p[0] * s50 * kf, off[1] + p[1] * s50 * kf];
const an1 = kd([0, 0]), an2 = kd([10, 0]);
ankE.push({ t: 'T', k: 'X', dk: 'BEY_ANKRAJ', x: an1[0], y: an1[1], h: 0.2, s: S.ankrajMetni('p1', 0, 0), rot: 0 }, { t: 'T', k: 'X', dk: 'BEY_ANKRAJ', x: an2[0], y: an2[1], h: 0.2, s: S.ankrajMetni('p1', 10, 0), rot: 0 });
const nk = kd([3, 2]), nk2 = kd([6, 2]); ankE.push({ t: 'L', k: 'X', dk: 'SERBEST', x1: nk[0], y1: nk[1], x2: nk2[0], y2: nk2[1], c: '#000', ci: 7 });
const hamA = P.oku(SM.dxf(ankE), { ham: true }); const al = S.ankrajBul(hamA.ents); dogru('ankraj bulundu (2 adet)', al.length === 2, al);
const dn = S.ankrajDonusum(al, 'p1'); dogru('ankraj ölçeği = 16 mm/m (20 x 0,8)', dn && yak(dn.olcek, 16, 1e-3), dn && dn.olcek);
tas = S.katmanTaslak(hamA, yeniPl(), true); dogru('ankrajlı DXF: bilinmeyen katman SERBEST yine önerilir, BEY_ANKRAJ atlanır', tas.find(t => t.ad === 'BEY_ANKRAJ').oneri === 'atla');
const pl6 = yeniPl(); S.dxfAl(pl6, hamA, { katmanlar: { SERBEST: 'serbest' }, donusum: dn.f }); const c6 = pl6.cad.serbest.n[0];
dogru('ankraj dönüşümüyle plan koordinatı: (3,2)→(6,2)', c6 && d2(c6.p1, [3, 2]) < 1e-2 && d2(c6.p2, [6, 2]) < 1e-2, c6);
dogru('tek ankraj yetmez', S.ankrajDonusum([al[0]], 'p1') === null);
dogru('başka plan ankrajı yok sayılmaz ama en az iki gerekir', S.ankrajDonusum(al, 'baska') !== null);

// ---- DXF blok ve ölçü varlıkları
const dxfBlok = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '0', 'ENDSEC', '0', 'SECTION', '2', 'BLOCKS',
  '0', 'BLOCK', '8', '0', '2', 'KOLON', '70', '0', '10', '0.0', '20', '0.0', '30', '0.0', '3', 'KOLON', '1', '',
  '0', 'CIRCLE', '8', '0', '10', '0.0', '20', '0.0', '30', '0.0', '40', '0.5', '0', 'LINE', '8', '0', '10', '0.0', '20', '0.0', '30', '0.0', '11', '1.0', '21', '0.0', '31', '0.0', '0', 'ENDBLK', '8', '0',
  '0', 'BLOCK', '8', '0', '2', '*D1', '70', '1', '10', '0.0', '20', '0.0', '30', '0.0', '3', '*D1', '1', '',
  '0', 'LINE', '8', 'OLCU', '10', '0.0', '20', '1.0', '30', '0.0', '11', '5.0', '21', '1.0', '31', '0.0', '0', 'TEXT', '8', 'OLCU', '10', '2.0', '20', '1.2', '30', '0.0', '40', '0.2', '1', '5000', '0', 'ENDBLK', '8', '0',
  '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES',
  '0', 'INSERT', '8', 'KOLONLAR', '2', 'KOLON', '10', '10.0', '20', '10.0', '30', '0.0', '41', '2.0', '42', '2.0', '50', '90.0',
  '0', 'DIMENSION', '8', 'OLCU', '2', '*D1', '10', '0.0', '20', '0.0', '70', '0',
  '0', 'HATCH', '8', 'TARAMA', '2', 'SOLID', '0', 'ENDSEC', '0', 'EOF'].join('\r\n') + '\r\n';
const hamB = P.oku(Buffer.from(dxfBlok), { ham: true }); dogru('ham: INSERT, DIMENSION→INSERT, atlanan HATCH', hamB.ents.filter(e => e.tip === 'INSERT').length === 2 && hamB.atlanan.HATCH === 1, [hamB.ents.map(e => e.tip), hamB.atlanan]);
const pl7 = yeniPl(); const rp7 = S.dxfAl(pl7, hamB, { katmanlar: { KOLONLAR: 'serbest', OLCU: 'serbest', TARAMA: 'serbest' }, carp: 1 });
const ek7 = pl7.cad.serbest.n.find(n => n.t === 'ekle' && n.katman === 'KOLONLAR'); dogru('blok yerleşimi: (10,10), 90°, ölçek 2', ek7 && d2([ek7.x, ek7.y], [10, 10]) < 1e-6 && yak(ek7.rot, 90) && yak(ek7.olcek, 2), ek7);
const E7 = []; S.elemanlar(pl7, ek7, 0.35, E7); const c7 = E7.find(e => e.t === 'C'), l7 = E7.find(e => e.t === 'L'); dogru('blok içeriği dönüştü: daire r=1, çizgi (10,10)→(10,12)', c7 && yak(c7.r, 1) && d2([l7.x2, l7.y2], [10, 12]) < 1e-6, [c7, l7]);
dogru('ölçü bloğu: çizgi + yazı getirildi (ölçü patlatılmış)', pl7.cad.serbest.n.some(n => n.katman === 'OLCU' && n.t === 'ekle'), pl7.cad.serbest.n.map(n => n.t + ':' + n.katman));
dogru('alınmayan HATCH raporlandı', /HATCH/.test(S.raporMetni(rp7)), S.raporMetni(rp7));
dogru('blok tanımları sayıldı', rp7.bloklar === 2, rp7.bloklar);

console.log(ok + ' geçti, ' + hata + ' hata'); process.exit(hata ? 1 : 0);
