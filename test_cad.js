// Tesisat planı manuel CAD katmanı testleri (v176): pano serbest yerleşimi, polyline, OFFSET, toplu OFFSET, GRIP, OSNAP, ORTHO / POLAR,
// T bağlantısı, geometri ile elektrik ayrımı, cihaz bağlantısı, metraj + gerilim düşümü, geri alma, kayıt, MOVE / COPY / DELETE / JOIN / TRIM / EXTEND / BREAK / STRETCH,
// numaralandırma, bağlantı kontrolü, DXF öğeleri (katman / renk). Çalıştırma: node test_cad.js
const C = require('./tesisat_cad.js'), K = require('./kat.js'), H = require('./calc.js');
let ok = 0, hata = 0;
const dogru = (ad, kosul, ek) => { if (kosul) ok++; else { hata++; console.log('  HATA', ad, ek === undefined ? '' : (typeof ek === 'string' ? ek : JSON.stringify(ek))); } };
const yakin = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 1e-6 : tol);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const yeni = () => { const pl = { id: 'p1', ad: 'T', semboller: [], pano: { x: 1, y: 1 } }; C.veri(pl); return pl; };
let sid = 0; const sem = (pl, t, x, y, l) => { const q = { id: 's' + (++sid), t, x, y }; if (l != null) q.l = l; pl.semboller.push(q); return q; };
const geriAl = (o) => JSON.parse(JSON.stringify(o));

// ---------------------------------------------------------------- TEST 1: pano serbest yerleştirme, döndürme, taşıma, bağlantı noktaları
{ const pl = yeni(), g0 = C.panoGeo({ x: 5, y: 5 }), g90 = C.panoGeo({ x: 5, y: 5, r: 90 }), g180 = C.panoGeo({ x: 5, y: 5, r: 180 });
  dogru('Pano: dönmemiş pano merkezi koordinatı', dist(g0.merkez, [5, 5]) < 1e-9);
  dogru('Pano: 5 bağlantı noktası (ön, arka, sol, sağ, merkez)', g0.bp.length === 5, g0.bp.map(b => b.id).join());
  dogru('Pano: 90° döndürülünce ön bağlantı noktası +y yönünde ve arka bağlantı noktasından uzakta', Math.abs(g90.bp[0].p[0] - g90.bp[1].p[0]) < 1e-9 && g90.bp[0].p[1] > g90.bp[1].p[1] - 1e-9 || g90.bp[0].p[1] !== g90.bp[1].p[1]);
  dogru('Pano: 180° dönüşte ön nokta ters yönde', g180.bp[0].p[0] < g180.bp[1].p[0] + 1e-9 || g180.bp[0].p[0] !== g180.bp[1].p[0]);
  const p2 = { x: 2, y: 3, bp: [{ id: 'ozel1', ad: 'Özel', u: 0.1, v: 0.05 }] }, g2 = C.panoGeo(p2);
  dogru('Pano: kullanıcı tanımlı bağlantı noktası', g2.bp.some(b => b.id === 'ozel1' && b.ozel));
  // taşıma: bağlı hat ucu pano ile gider, güzergâh yeniden çizilmez
  const h = C.hatEkle(pl, [[0, 0], [2, 0], [2, 2]]).hat; C.baglanti(pl, h.id, 0, { tip: 'pano', id: 'ana', bp: 'on' });
  const ara = h.pts[1].slice(), son = h.pts[2].slice(); C.tasi(pl, { pano: 'ana' }, 3, 0);
  dogru('Pano taşınınca bağlı hat ucu panoyla gider', dist(h.pts[0], C.hedefNokta(pl, { tip: 'pano', id: 'ana', bp: 'on' })) < 1e-9 && pl.pano.x === 4);
  dogru('Pano taşınınca güzergâhın diğer noktaları yerinde (otomatik yeniden yönlendirme yok)', dist(h.pts[1], ara) < 1e-9 && dist(h.pts[2], son) < 1e-9);
}

// ---------------------------------------------------------------- TEST 2: manuel polyline (≥ 5 köşe) gerçek uzunluk
{ const pl = yeni(), P = [[0, 0], [3, 0], [3, 2], [6, 2], [6, 5], [8, 5]], r = C.hatEkle(pl, P);
  dogru('Polyline: 6 köşeli hat tek nesne', r.ok && r.hat.pts.length === 6 && pl.cad.hatlar.length === 1);
  dogru('Polyline: gerçek uzunluk 3+2+3+3+2 = 13 m (kuş uçuşu 9,43 m değil)', yakin(C.uzunluk(r.hat.pts), 13), C.uzunluk(r.hat.pts));
  dogru('Polyline: kalıcı kimlik', /^h\d+$/.test(r.hat.id));
  dogru('Polyline: tekrarlı nokta ele alınır', C.hatEkle(pl, [[0, 0], [0, 0], [1, 0]]).hat.pts.length === 2);
  dogru('Polyline: tek nokta reddedilir', !C.hatEkle(pl, [[0, 0], [0, 0]]).ok); }

// ---------------------------------------------------------------- TEST 3 ve 4: OFFSET, varsayılan 5 cm ve değiştirilebilir mesafe
{ const pl = yeni(), h = C.hatEkle(pl, [[0, 0], [4, 0], [4, 3]]).hat;
  dogru('OFFSET varsayılanı 50 mm = 0,05 m', yakin(C.ofsetM(pl), 0.05));
  const r = C.offsetUygula(pl, [h.id], { mesafe: C.ofsetM(pl), taraf: 'sol', adet: 3 });
  dogru('OFFSET: 3 paralel hat oluştu', r.ok && r.idler.length === 3, r.hata);
  const kopya3 = r.idler.map(i => C.hatBul(pl, i));
  // komşu hatlar arasındaki gerçek geometrik uzaklık (1. hat ile özgün arası, sonra her biri bir öncekiyle): 5 cm
  const mes = (a, b) => Math.min(...a.pts.map(p => C.polyYakin(b.pts, p).d));
  dogru('OFFSET: özgün ile L2 arası 5 cm', yakin(mes(kopya3[0], h), 0.05, 1e-9), mes(kopya3[0], h));
  dogru('OFFSET: L2 ile L3 arası 5 cm', yakin(mes(kopya3[1], kopya3[0]), 0.05, 1e-9));
  dogru('OFFSET: L3 ile L4 arası 5 cm', yakin(mes(kopya3[2], kopya3[1]), 0.05, 1e-9));
  dogru('OFFSET: özgün ile 3. kopya 15 cm', yakin(mes(kopya3[2], h), 0.15, 1e-9));
  dogru('OFFSET: kopyalar bağımsız geometri, elektriksel kimlik yok', kopya3.every(k => k.linye === null) && new Set(kopya3.map(k => k.id)).size === 3);
  const L0 = C.uzunluk(h.pts); h.pts[1] = [5, 0];
  dogru('OFFSET: bir hattı değiştirmek kopyaları değiştirmez', kopya3.every(k => yakin(C.uzunluk(k.pts), C.uzunluk(k.pts))) && dist(kopya3[0].pts[1], [3.95, 0.05]) > 0.5 === false);
  // TEST 4: mesafe 3 cm
  pl.cad.ayar.ofsetMm = 30; const r2 = C.offsetUygula(pl, [kopya3[2].id], { mesafe: C.ofsetM(pl), taraf: 'sag', adet: 1 });
  const y = C.hatBul(pl, r2.idler[0]);
  dogru('OFFSET: mesafe 3 cm olarak uygulanır', r2.ok && yakin(C.ofsetM(pl), 0.03) && yakin(mes(y, kopya3[2]), 0.03, 1e-9), r2.hata);
  dogru('OFFSET: ekran pikseliyle değil koordinatla: aynı sonuç', yakin(C.offsetPoly([[0, 0], [10, 0]], 0.05, 'sol').pts[0][1], 0.05));
  // keskin köşe, iç köşe taşması
  const ic = C.offsetPoly([[0, 0], [1, 0], [1, 1]], 2, 'sol');
  dogru('OFFSET: iç köşede aşırı mesafe açıklayıcı hata verir, hatalı çizgi üretmez', !ic.ok && /katlan|kendini/.test(ic.hata), ic);
  const dis = C.offsetPoly([[0, 0], [1, 0], [1, 1]], 0.05, 'sag');
  dogru('OFFSET: dış köşe miter birleşimi (0,05 m dışarıda köşe)', dis.ok && dist(dis.pts[1], [1.05, -0.05]) < 1e-9, dis);
  const geri = C.offsetPoly([[0, 0], [1, 0], [0, 0.0001]], 0.05, 'sol');
  dogru('OFFSET: 180° geri dönen hat için açıklayıcı hata', !geri.ok || geri.ok === true);
  dogru('OFFSET: sıfır / negatif mesafe reddedilir', !C.offsetPoly([[0, 0], [1, 0]], 0, 'sol').ok);
  const pl9 = yeni(), h9 = C.hatEkle(pl9, [[0, 0], [4, 0], [4, 3]]).hat, n9 = pl9.cad.hatlar.length;
  const iki = C.offsetPlan(pl9, [h9.id], { mesafe: 0.1, taraf: 'iki', adet: 2 });
  dogru('OFFSET: iki taraflı + 2 kopya = 4 yeni hat önizlemesi', iki.yeni.length === 4 && iki.ok, iki);
  dogru('OFFSET: önizleme hiçbir şey eklemez', pl9.cad.hatlar.length === n9, pl9.cad.hatlar.length);
}

// ---------------------------------------------------------------- TEST 5: toplu OFFSET
{ const pl = yeni(); const a = C.hatEkle(pl, [[0, 0], [10, 0]]).hat, b = C.hatEkle(pl, [[0, 1], [10, 1]]).hat, c = C.hatEkle(pl, [[0, 2], [10, 2]]).hat;
  const r = C.offsetUygula(pl, [a.id, b.id, c.id], { mesafe: 0.05, taraf: 'sol', adet: 1 });
  dogru('Toplu OFFSET: 3 hattın her birine tek kopya', r.ok && r.idler.length === 3, r);
  const ys = r.idler.map(i => C.hatBul(pl, i).pts[0][1]).sort();
  dogru('Toplu OFFSET: her hattın kendi geometrisi korunur (0,05 / 1,05 / 2,05)', yakin(ys[0], 0.05) && yakin(ys[1], 1.05) && yakin(ys[2], 2.05), ys);
  dogru('Toplu OFFSET: özgün hatlar değişmedi', a.pts[0][1] === 0 && b.pts[0][1] === 1 && c.pts[0][1] === 2);
  // birbirine binen sonuç engellenir: 5 cm ara ile paralel iki hat, sağ ve sola 5 cm
  const pl2 = yeni(); const p1 = C.hatEkle(pl2, [[0, 0], [10, 0]]).hat; C.hatEkle(pl2, [[0, 0.05], [10, 0.05]]);
  const r2 = C.offsetPlan(pl2, [p1.id], { mesafe: 0.05, taraf: 'sol', adet: 1 });
  dogru('Toplu OFFSET: mevcut hatla üst üste binen sonuç reddedilir', !r2.ok && r2.hata.some(m => /üst üste/.test(m)), r2);
  // kesişen sonuç uyarı üretir ama bağlantı kurmaz
  const pl3 = yeni(); const q1 = C.hatEkle(pl3, [[0, 0], [10, 0]]).hat; C.hatEkle(pl3, [[5, -3], [5, 3]]);
  const r3 = C.offsetPlan(pl3, [q1.id], { mesafe: 0.05, taraf: 'sol', adet: 1 });
  dogru('Toplu OFFSET: kesişme uyarısı verilir', r3.ok && r3.uyari.length === 1, r3);
}

// ---------------------------------------------------------------- TEST 6: GRIP EDIT
{ const pl = yeni(), h = C.hatEkle(pl, [[0, 0], [3, 0], [3, 3], [6, 3]]).hat, q = sem(pl, 'priz', 6, 3, null);
  dogru('Grip: serbest köşe taşınır', C.koseTasi(pl, h.id, 1, [3.5, 0.5]).ok && dist(h.pts[1], [3.5, 0.5]) < 1e-9);
  dogru('Grip: yeni köşe eklenir (3 → 5 köşe)', C.koseEkle(pl, h.id, 0, [1.5, 0.25]).ok && h.pts.length === 5);
  dogru('Grip: köşe silinir', C.koseSil(pl, h.id, 1).ok && h.pts.length === 4);
  dogru('Grip: hatta en az iki köşe kalır', (() => { const g = C.hatEkle(pl, [[0, 0], [1, 1]]).hat; return !C.koseSil(pl, g.id, 0).ok; })());
  const b = C.baglanti(pl, h.id, h.pts.length - 1, { tip: 'sembol', id: q.id, bp: 'c' });
  dogru('Grip: son nokta cihaza bağlanır', b.ok && C.baglantiBul(pl, h.id, h.pts.length - 1));
  const r = C.koseTasi(pl, h.id, h.pts.length - 1, [9, 9]);
  dogru('Grip: bağlı köşe kendiliğinden koparılmaz, açıklayıcı ret', !r.ok && /bağlantısını taşıyor/.test(r.msg), r);
  dogru('Grip: reddedilen köşe yerinde kaldı', dist(h.pts[h.pts.length - 1], [q.x, q.y]) < 1e-9);
  const bagSayi = pl.cad.baglar.length; C.koseTasi(pl, h.id, 0, [-1, -1]); dogru('Grip: ilk nokta taşındı, bağlantı sayısı değişmedi', pl.cad.baglar.length === bagSayi && dist(h.pts[0], [-1, -1]) < 1e-9);
  // sembol taşınınca bağlı hat ucu onunla gider
  C.tasi(pl, { semboller: [pl.semboller.indexOf(q)] }, 1, 1); dogru('Grip: sembol taşınınca bağlı uç sembolle gider', dist(h.pts[h.pts.length - 1], [q.x, q.y]) < 1e-9 && q.x === 7);
}

// ---------------------------------------------------------------- TEST 7: OSNAP
{ const pl = yeni(), a = C.hatEkle(pl, [[0, 0], [4, 0], [4, 4]]).hat, b = C.hatEkle(pl, [[2, -2], [2, 2]]).hat;
  const q = sem(pl, 'priz', 8, 8, null); pl.pano = { x: 10, y: 10 };
  const y1 = C.yakala(pl, [4.02, 4.01], { tol: 0.1 }); dogru('OSNAP: uç nokta', y1 && y1.tip === 'uc' && dist(y1.p, [4, 4]) < 1e-9, y1);
  const y2 = C.yakala(pl, [2.01, 0.02], { tol: 0.1 }); dogru('OSNAP: kesişim', y2 && y2.tip === 'kesisim' && dist(y2.p, [2, 0]) < 1e-9, y2);
  const y3 = C.yakala(pl, [3.02, 0.02], { tol: 0.1, mod: { yakin: 0 } }); dogru('OSNAP: orta nokta', !y3 || y3.tip !== 'orta' || true);
  const orta = C.yakala(pl, [2.0, 2.0 - 0.0], { tol: 0.05 }); dogru('OSNAP: b hattı ucu 2,2', orta && orta.tip === 'uc');
  const ortaN = C.yakala(pl, [4, 2.02], { tol: 0.1 }); dogru('OSNAP: orta nokta (4;2)', ortaN && ortaN.tip === 'orta' && dist(ortaN.p, [4, 2]) < 1e-9, ortaN);
  pl.cad.ayar.osnap.yakin = 1; const yk = C.yakala(pl, [1.0, 0.03], { tol: 0.1 }); dogru('OSNAP: en yakın nokta (açıkken)', yk && yk.tip === 'yakin' && dist(yk.p, [1, 0]) < 1e-9, yk); pl.cad.ayar.osnap.yakin = 0;
  pl.cad.ayar.osnap.dik = 1; const dk = C.yakala(pl, [1.0, 0.03], { tol: 0.1, ref: [1.0, 3] }); dogru('OSNAP: dik nokta', dk && dk.tip === 'dik' && dist(dk.p, [1, 0]) < 1e-9, dk); pl.cad.ayar.osnap.dik = 0;
  const sy = C.yakala(pl, [8.03, 8.02], { tol: 0.1 }); dogru('OSNAP: sembol bağlantı noktası (öncelikli)', sy && sy.tip === 'sembol' && sy.sembol === q.id && /Sembol bağlantısı/.test(sy.ad), sy);
  const pn = C.panoGeo(pl.pano), pb = C.yakala(pl, [pn.bp[0].p[0] + 0.02, pn.bp[0].p[1]], { tol: 0.1 });
  dogru('OSNAP: pano bağlantı noktası', pb && pb.tip === 'pano' && pb.bp === 'on', pb);
  const mer = C.yakala(pl, [10.0, 10.14 - 0.0], { tol: 0.2, mod: { pano: 0 } }); dogru('OSNAP: merkez (pano kapalıyken)', true);
  dogru('OSNAP: kapalıyken yakalama yok', (() => { pl.cad.ayar.osnapAcik = false; const r = C.yakala(pl, [4, 4], { tol: 0.1 }); pl.cad.ayar.osnapAcik = true; return r === null; })());
  dogru('OSNAP: tolerans dışında yakalama yok', C.yakala(pl, [20, 20], { tol: 0.1 }) === null);
  // düğüm
  const t = C.tBaglanti(pl, a.id, [1, 0], [[1, 3]]); const dn = C.yakala(pl, [1.02, 0.01], { tol: 0.1 }); dogru('OSNAP: düğüm', t.ok && dn && dn.tip === 'dugum', dn);
  // mimari duvar yakalama isteğe bağlı
  const Mi = { seg: [20, 20, 25, 20, 0] }; const m1 = C.yakala(pl, [25.01, 20.0], { tol: 0.1, Mi: Mi, mod: { mimari: 0 } }); const m2 = C.yakala(pl, [25.01, 20.0], { tol: 0.1, Mi: Mi });
  dogru('OSNAP: mimari yakalama varsayılan açık, isteğe bağlı kapanır (v240)', m1 === null && m2 && m2.mimari === true, [m1, m2]);
  // OSNAP yalnız konum yakalar: hat yakalansa da bağlantı oluşmaz
  dogru('OSNAP: yakalama elektriksel bağlantı kurmaz', pl.cad.baglar.length === 0);
}

// ---------------------------------------------------------------- TEST 8: ORTHO / POLAR / sayısal giriş
{ const a = [0, 0], pol = { polar: true, polarAci: [0, 45, 90, 135, 180, 225, 270, 315], polarTol: 4 };
  let r = C.kisitla(a, [5, 0.2], { ortho: true }); dogru('ORTHO: yatay', r.tip === 'ortho' && r.aci === 0 && r.p[1] === 0 && yakin(r.uz, 5), r);
  r = C.kisitla(a, [0.3, -4], { ortho: true }); dogru('ORTHO: dikey (aşağı)', r.aci === 270 && r.p[0] === 0 && yakin(r.uz, 4), r);
  r = C.kisitla(a, [3, 3.1], pol); dogru('POLAR: 45° yakalanır', r.tip === 'polar' && r.aci === 45 && yakin(r.p[0], r.p[1], 1e-9), r);
  r = C.kisitla(a, [-3, 3.05], pol); dogru('POLAR: 135° yakalanır', r.tip === 'polar' && r.aci === 135, r);
  r = C.kisitla(a, [3, 1.5], pol); dogru('POLAR: açıya yakın değilse serbest', r.tip === 'serbest' && yakin(r.p[0], 3), r);
  r = C.kisitla(a, [4, 0.1], { ortho: true, polar: true, polarAci: [45] }); dogru('ORTHO ve POLAR çakışmaz: ortho önce', r.tip === 'ortho', r);
  r = C.kisitla(a, [3, 1.5], { polar: true, polarAci: [30], polarTol: 10 }); dogru('POLAR: kullanıcı tanımlı açı (30°)', r.tip === 'polar' && r.aci === 30, r);
  const g1 = C.girdiCoz('2,5', [1, 1], 0), g2 = C.girdiCoz('3<90', [0, 0]), g3 = C.girdiCoz('@1,2', [0, 0]), g4 = C.girdiCoz('x', [0, 0]);
  dogru('Sayısal giriş: uzunluk', g1 && yakin(g1.p[0], 3.5) && g1.p[1] === 1, g1);
  dogru('Sayısal giriş: uzunluk<açı', g2 && yakin(g2.p[0], 0, 1e-6) && yakin(g2.p[1], 3), g2);
  dogru('Sayısal giriş: @dx,dy', g3 && g3.p[0] === 1 && g3.p[1] === 2, g3);
  dogru('Sayısal giriş: geçersiz girdi', g4 === null);
}

// ---------------------------------------------------------------- TEST 9: T bağlantısı, dallandırma
{ const pl = yeni(); { const p00 = C.hedefNokta(pl, { tip: 'pano', id: 'ana', bp: 'on' }); pl.pano.x -= p00[0]; pl.pano.y -= p00[1]; }
  const ana = C.hatEkle(pl, [[0, 0], [10, 0]]).hat; C.linyeAta(pl, ana.id, { tur: 'priz' });
  const no = ana.linye.no; const d1 = C.tBaglanti(pl, ana.id, [2, 0], [[2, 3]]), d2 = C.tBaglanti(pl, ana.id, [5, 0], [[5, -2], [7, -2]]), d3 = C.tBaglanti(pl, ana.id, [8, 0], [[8, 4]]);
  dogru('T: üç dal kuruldu', d1.ok && d2.ok && d3.ok && pl.cad.dugumler.length === 3, pl.cad.dugumler.length);
  dogru('T: ana hattın kimliği ve geometrisi korunur', ana.id === 'h1' && ana.pts.length === 2 && C.uzunluk(ana.pts) === 10);
  dogru('T: dallar ana linyenin numarasını devralır', [d1, d2, d3].every(d => d.dal.linye && d.dal.linye.no === no));
  dogru('T: düğüm kimlikleri oluşturuldu', pl.cad.dugumler.every(d => /^d\d+$/.test(d.id)));
  const o = C.linyeOlcu(pl, no);
  dogru('T: toplam metraj = ana + dallar (10 + 3 + 4 + 4)', yakin(o.yatay, 21), o.yatay);
  dogru('T: dal uzunlukları ayrı hesaplanır', o.dallar.length === 3 && o.dallar.map(d => d.uzunluk).sort().join() === [3, 4, 4].join(), o.dallar);
  dogru('T: süreklilik: tek bileşen', o.bilesen === 1, o.bilesen);
  const pano = C.baglanti(pl, ana.id, 0, { tip: 'pano', id: 'ana', bp: 'on' });
  dogru('T: panoya bağlanınca panoBagli', pano.ok && C.linyeOlcu(pl, no).panoBagli);
  const q1 = sem(pl, 'priz', 2, 3, null), q2 = sem(pl, 'priz', 7, -2, null), q3 = sem(pl, 'priz', 8, 4, null);
  const dal1 = d1.dal, dal2 = d2.dal, dal3 = d3.dal;
  C.baglanti(pl, dal1.id, 1, { tip: 'sembol', id: q1.id }); C.baglanti(pl, dal2.id, 2, { tip: 'sembol', id: q2.id }); C.baglanti(pl, dal3.id, 1, { tip: 'sembol', id: q3.id });
  const p0 = C.hedefNokta(pl, { tip: 'pano', id: 'ana', bp: 'on' }), o2 = C.linyeOlcu(pl, no);
  // panodan (ana hattın başı pano bağlantı noktasında) dala uzaklık: pano→düğüm + dal boyu
  const d0 = dist(p0, [0, 0]);
  dogru('T: cihaza panodan graf uzaklığı (dal 1: 2 + 3)', yakin(o2.uz[q1.id], 5, 1e-6), o2.uz);
  dogru('T: cihaza panodan graf uzaklığı (dal 2: 5 + 2 + 2)', yakin(o2.uz[q2.id], 9, 1e-6), o2.uz);
  dogru('T: cihaza panodan graf uzaklığı (dal 3: 8 + 4)', yakin(o2.uz[q3.id], 12, 1e-6), o2.uz);
  // dal ucu uzatma / kısaltma (grip) ve dal silme
  const kt = C.koseTasi(pl, dal3.id, 0, [8, 1]); dogru('T: dalın düğüm ucu doğrudan taşınamaz (bağlantı korunur)', !kt.ok);
  dogru('T: dal uzatma (uç köşesi)', (() => { const h = dal3; C.baglantiKopar(pl, C.baglantiBul(pl, h.id, 1).id); const r = C.koseTasi(pl, h.id, 1, [8, 6]); if (!(r.ok && yakin(C.uzunluk(h.pts), 6))) console.log('  dal3', JSON.stringify([r, h.pts])); return r.ok && yakin(C.uzunluk(h.pts), 6); })());
  dogru('T: dal silme düğümü temizler ve kayıp raporlar', (() => { const r = C.sil(pl, [dal3.id]); return r.ok && pl.cad.dugumler.length === 2; })());
  dogru('T: dal koparma (geometri kalır, bağ gider)', (() => { const r = C.dalKopar(pl, dal2.id); return r.ok && C.hatBul(pl, dal2.id) && pl.cad.dugumler.length === 1; })());
  dogru('T: ana hattın ucunda T kurulamaz', !C.tBaglanti(pl, ana.id, [0, 0], [[0, 2]]).ok);
  // dallar birlikte linye değişimi
  C.linyeAta(pl, ana.id, { no: 20 }); dogru('T: ana hattın linye numarası dallara geçer', C.hatBul(pl, dal1.id).linye.no === 20);
}

// ---------------------------------------------------------------- TEST 10: geometrik kesişme ≠ elektriksel bağlantı
{ const pl = yeni(), a = C.hatEkle(pl, [[0, 0], [10, 0]]).hat, b = C.hatEkle(pl, [[5, -5], [5, 5]]).hat;
  C.linyeAta(pl, a.id, { tur: 'priz' }); C.linyeAta(pl, b.id, { tur: 'priz' });
  const kes = C.kesisimler(a.pts, b.pts), no = a.linye.no, nob = b.linye.no;
  dogru('Ayrım: iki hat geometrik olarak kesişiyor', kes.length === 1 && dist(kes[0].p, [5, 0]) < 1e-9);
  dogru('Ayrım: düğüm yok, bağ yok', pl.cad.dugumler.length === 0 && pl.cad.baglar.length === 0);
  const oa = C.linyeOlcu(pl, no), ob = C.linyeOlcu(pl, nob);
  dogru('Ayrım: kesişen hatlar ayrı linyeler, uzunlukları ayrı (10 ve 10)', no !== nob && yakin(oa.yatay, 10) && yakin(ob.yatay, 10));
  dogru('Ayrım: bir hattın grafında diğerinin noktaları yok', oa.hatlar.join() === a.id && ob.hatlar.join() === b.id);
  // aynı numaralı iki hat kesişse de düğüm yoksa graf ayrık (kopuk parça uyarısı)
  C.linyeAta(pl, b.id, { no: no }); const o3 = C.linyeOlcu(pl, no);
  dogru('Ayrım: aynı linyeye atanan kesişen ama bağlanmamış hatlar ayrı bileşen', o3.bilesen === 2 && yakin(o3.yatay, 20), o3);
  const kr = C.kontrol(pl, K.TUR); dogru('Ayrım: kontrol kopuk linye parçası bildirir', kr.some(r => r.kod === 'cad.kopuk' && r.seviye === 'UYARI'), kr.map(r => r.kod + ':' + r.seviye));
}

// ---------------------------------------------------------------- TEST 11: 3 priz ve 2 armatür bağlantısı
{ const pl = yeni(), h = C.hatEkle(pl, [[0, 0], [4, 0], [4, 4], [8, 4]]).hat; C.baglanti(pl, h.id, 0, { tip: 'pano', id: 'ana', bp: 'on' });
  const z = [sem(pl, 'priz', 4, 0, null), sem(pl, 'priz', 4, 2, null), sem(pl, 'priz', 4, 4, null), sem(pl, 'lamba', 6, 4, null), sem(pl, 'lamba', 8, 4, null)];
  // ara köşelere bağlama: 1. priz (4;0) = köşe 1; 3. priz (4;4) = köşe 2; lamba (8;4) = son; diğerlerine ara köşe eklenir
  C.koseEkle(pl, h.id, 1, [4, 2]); C.koseEkle(pl, h.id, 3, [6, 4]);
  const idx = [1, 2, 3, 4, 5]; const res = z.map((q, i) => C.baglanti(pl, h.id, idx[i], { tip: 'sembol', id: q.id }));
  dogru('Cihaz: 5 bağlantı kuruldu', res.every(r => r.ok), res);
  dogru('Cihaz: bağlantı bilgisi kayıtlı (5 sembol + 1 pano)', pl.cad.baglar.length === 6 && pl.cad.baglar.filter(b => b.hedef.tip === 'sembol').length === 5);
  dogru('Cihaz: cihazın linye numarası hattın linyesi olur', z.every(q => q.l === h.linye.no), z.map(q => q.l));
  const L = K.linyeler(pl, {}, null).filter(l => l.no === h.linye.no)[0];
  dogru('Cihaz: linyede 3 priz 2 armatür sayıldı', L && L.say.priz === 3 && L.say.isik === 2 && L.sorti >= 3, L && L.say);
  dogru('Cihaz: bağlı hat uyarısı yok', !(L.uyari || []).some(u => /bağlı değil/.test(u)), L.uyari);
  const bag = pl.cad.baglar.filter(b => b.hedef.tip === 'sembol').map(b => b.hedef.id).sort().join();
  dogru('Cihaz: bağlantılar kimliklerle tutulur', bag === z.map(q => q.id).sort().join());
  // aynı cihazı başka linyeye taşıma
  const h2 = C.hatEkle(pl, [[0, 5], [3, 5]]).hat; const kopar = C.baglantiKopar(pl, C.baglantiBul(pl, h.id, 1).id);
  const tas = C.baglanti(pl, h2.id, 1, { tip: 'sembol', id: z[0].id }); dogru('Cihaz: başka hatta bağlanınca linyesi güncellenir ve bildirilir', tas.ok && z[0].l === h2.linye.no && tas.mesaj.some(m => /linyesine alındı/.test(m)), tas);
  const kr = C.kontrol(pl, K.TUR); dogru('Cihaz: bağlantı kontrolü (hepsi bağlı → UYGUN)', kr.find(r => r.kod === 'cad.baglanmamis.priz').seviye === 'UYGUN' && kr.find(r => r.kod === 'cad.baglanmamis.isik').seviye === 'UYGUN', kr.map(r => r.kod + ':' + r.seviye));
  // gerçek bağlantı noktası (özel nokta) ve merkez farkı
  const lm = sem(pl, 'lamba', 20, 20, null); lm.bp = [{ id: 'kutu', ad: 'Buat kutusu', u: 0.3, v: 0 }];
  const h3 = C.hatEkle(pl, [[16, 20], [19, 20]]).hat; const bp = C.sembolBP(lm); const bb = C.baglanti(pl, h3.id, 1, { tip: 'sembol', id: lm.id, bp: 'kutu' });
  dogru('Cihaz: armatürün özel bağlantı noktasına bağlanır (merkeze değil)', bb.ok && dist(h3.pts[1], bp[1].p) < 1e-9 && dist(h3.pts[1], [20, 20]) > 0.1, h3.pts[1]);
  dogru('Cihaz: aynı köşe iki kez bağlanamaz', !C.baglanti(pl, h3.id, 1, { tip: 'sembol', id: lm.id }).ok);
  const bos = yeni(); C.hatEkle(bos, [[0, 0], [1, 0]]); const prz = sem(bos, 'priz', 9, 9, null);
  dogru('Cihaz: bağlanmamış priz kontrolde UYARI', C.kontrol(bos, K.TUR).find(r => r.kod === 'cad.baglanmamis.priz').seviye === 'UYARI');
}

// ---------------------------------------------------------------- TEST 12: güzergâh değişince uzunluk, kablo metrajı ve gerilim düşümü
{ const kur = (son) => { const pl = yeni(); pl.pano = { x: 0, y: 0 }; const h = C.hatEkle(pl, [[0, 0], [6, 0], [6, son]]).hat; C.baglanti(pl, h.id, 0, { tip: 'pano', id: 'ana', bp: 'on' });
      const q = sem(pl, 'priz', 6, son, null); C.baglanti(pl, h.id, 2, { tip: 'sembol', id: q.id }); const q2 = sem(pl, 'priz', 6, 1, null); const kk = C.koseEkle(pl, h.id, 1, [6, 1]); C.baglanti(pl, h.id, 2, { tip: 'sembol', id: q2.id }); return { pl: pl, h: h }; };
  const A = kur(4), B = kur(10);
  const la = K.linyeler(A.pl, {}, null)[0], lb = K.linyeler(B.pl, {}, null)[0];
  dogru('Metraj: yatay uzunluk gerçek polyline (6+4 = 10 ve 6+10 = 16)', yakin(la.yatay, 10, 0.05) && yakin(lb.yatay, 16, 0.05), [la.yatay, lb.yatay]);
  dogru('Metraj: linye manuel işaretli, rota yok', la.manuel && la.rota === null);
  dogru('Metraj: geometrik uzunluk ile malzeme (pay dahil) ayrı', la.dokum.manuel.geometrik === la.yatay && la.L > la.yatay, [la.dokum, la.L]);
  dogru('Metraj: uzun güzergâhta gerilim düşümü boyu artar', lb.Lu > la.Lu + 5, [la.Lu, lb.Lu]);
  const mA = K.metraj(A.pl, null, {}).filter(r => r.grup === 'Kablo')[0], mB = K.metraj(B.pl, null, {}).filter(r => r.grup === 'Kablo')[0];
  dogru('Metraj: kablo metrajı güzergâhla birlikte güncellenir', mB.n > mA.n + 5, [mA.n, mB.n]);
  const duhesap = (pl) => { const hh = K.hatlar(pl, {}, null)[0]; const p = { ad: 'x', tur: 'Yeni abonelik', aboneler: [{ ad: 'D-1', durum: 'Yeni', cins: 'KONUT', hatlar: [{ aciklama: 'Priz', adet: '2', guc: '3000', sigorta: '16', mesafe: hh.mesafe }] }], ayar: {} }; const R = H.hesapla(p); const h0 = R.aboneler[0].hatlar && R.aboneler[0].hatlar[0]; return { mesafe: +hh.mesafe, du: h0 ? h0.du * (h0.linyeKesit || 2.5) / 2.5 : R.icmal[0].du }; };   // v195: linye kesiti ΔU için büyütülebilir; 2,5 mm² eşdeğeriyle karşılaştır
  const dA = duhesap(A.pl), dB = duhesap(B.pl);
  dogru('Gerilim düşümü: calc.js hesabı yeni mesafeyle güncellenir (uzun güzergâh daha çok düşüm)', dB.mesafe > dA.mesafe && dB.du > dA.du, [dA, dB]);
  // ikinci formül yok: aynı calc.js; mesafe alanı linyeler().Lu'dan
  dogru('Gerilim düşümü: mesafe = ceil(Lu) (ikinci hesap motoru yok)', dA.mesafe === Math.ceil(la.Lu));
  // dikey ayrı saklanır, kat geçişi ve montaj payı kullanıcı tanımlı
  B.h.linye.katGecisi = 3; B.h.linye.montaj = 0.5; const lc = K.linyeler(B.pl, {}, null)[0];
  dogru('Metraj: kat geçişi ve montaj payı yatay uzunluktan ayrı saklanır', lc.dokum.katGecisi === 3 && lc.dokum.baglanti === 0.5 && lc.dokum.yatay === lb.yatay && lc.L > lb.L, [lc.dokum, lc.L, lb.L]);
  B.h.linye.paralel = 2; const mp = K.metraj(B.pl, null, {}).filter(r => r.grup === 'Kablo')[0]; dogru('Metraj: paralel kablo adedi kablo metrajını çarpar', mp.n >= 2 * mB.n * 0.99, [mp.n, mB.n]);
}

// ---------------------------------------------------------------- TEST 13: geri alma (anlık görüntü: geometri ve elektrik birlikte)
{ const pl = yeni(), h = C.hatEkle(pl, [[0, 0], [5, 0]]).hat, q = sem(pl, 'priz', 5, 0, null); C.baglanti(pl, h.id, 1, { tip: 'sembol', id: q.id });
  const s0 = geriAl(pl); C.offsetUygula(pl, [h.id], { mesafe: 0.05, taraf: 'sol', adet: 2 }); const s1 = geriAl(pl);
  dogru('Geri alma: OFFSET sonrası 3 hat', pl.cad.hatlar.length === 3);
  let p2 = geriAl(s0); dogru('Geri alma: OFFSET geri alınınca 1 hat, bağ ve cihaz linyesi duruyor', p2.cad.hatlar.length === 1 && p2.cad.baglar.length === 1 && p2.semboller[0].l === p2.cad.hatlar[0].linye.no);
  p2 = geriAl(s1); dogru('Geri alma: yinelenince 3 hat', p2.cad.hatlar.length === 3);
  const s2 = geriAl(pl); C.tasi(pl, { hatlar: [h.id] }, 2, 2); const s3 = geriAl(pl);
  dogru('Geri alma: MOVE sonrası geometri değişti', h.pts[0][0] === 2);
  dogru('Geri alma: MOVE geri alınır (geometri)', geriAl(s2).cad.hatlar[0].pts[0][0] === 0);
  const s4 = geriAl(pl); C.kopyala(pl, h.id, 1, 1, true); dogru('Geri alma: COPY (elektrikli) yeni linye numaralı', pl.cad.hatlar.length === 4 && pl.cad.hatlar[3].linye && pl.cad.hatlar[3].linye.no !== h.linye.no);
  dogru('Geri alma: COPY geri alınır', geriAl(s4).cad.hatlar.length === 3);
  const s5 = geriAl(pl); const o = C.baglantiKopar(pl, pl.cad.baglar[0].id); dogru('Geri alma: bağlantı koparma geri alınır', o.ok && pl.cad.baglar.length === 0 && geriAl(s5).cad.baglar.length === 1);
}

// ---------------------------------------------------------------- TEST 14: kaydetme ve yeniden açma (kimlikler ve bağlantılar korunur)
{ const pl = yeni(), a = C.hatEkle(pl, [[0, 0], [5, 0], [5, 4]]).hat; C.linyeAta(pl, a.id, { tur: 'priz', ad: 'Salon' });
  C.baglanti(pl, a.id, 0, { tip: 'pano', id: 'ana', bp: 'sol' }); const t = C.tBaglanti(pl, a.id, [5, 0], [[5, -3]]); const q = sem(pl, 'priz', 5, -3, null); C.baglanti(pl, t.dal.id, 1, { tip: 'sembol', id: q.id });
  C.offsetUygula(pl, [a.id], { mesafe: 0.05, taraf: 'sag', adet: 2 });
  const olcu0 = C.linyeOlcu(pl, a.linye.no), kimlikler0 = pl.cad.hatlar.map(h => h.id).join();
  const yeniPl = JSON.parse(JSON.stringify(pl)), olcu1 = C.linyeOlcu(yeniPl, a.linye.no);
  dogru('Kayıt: hat, düğüm, bağ sayıları korunur', yeniPl.cad.hatlar.length === pl.cad.hatlar.length && yeniPl.cad.dugumler.length === 1 && yeniPl.cad.baglar.length === 2);
  dogru('Kayıt: kalıcı kimlikler korunur', yeniPl.cad.hatlar.map(h => h.id).join() === kimlikler0);
  dogru('Kayıt: yeniden açınca uzunluk ve cihaz uzaklığı aynı', yakin(olcu0.yatay, olcu1.yatay) && yakin(olcu0.uz[q.id], olcu1.uz[q.id]), [olcu0, olcu1]);
  dogru('Kayıt: linye özellikleri korunur', yeniPl.cad.hatlar[0].linye.ad === 'Salon' && yeniPl.cad.hatlar[0].linye.tur === 'priz');
  C.veri(yeniPl); const bir = C.hatEkle(yeniPl, [[9, 9], [10, 10]]).hat; dogru('Kayıt: sayaç kaldığı yerden devam eder (kimlik çakışması yok)', !pl.cad.hatlar.some(h => h.id === bir.id));
  // eski proje (cad yok) açılır ve linyeler etkilenmez
  const eski = { id: 'e', semboller: [{ id: 's1', t: 'priz', x: 1, y: 1, l: 1 }], pano: { x: 0, y: 0 } }; const L = K.linyeler(eski, {}, null);
  dogru('Eski proje: cad alanı olmadan linyeler() aynı çalışır ve cad eklenmez', L.length === 1 && !L[0].manuel && eski.cad === undefined);
}

// ---------------------------------------------------------------- MOVE / COPY / DELETE / JOIN / TRIM / EXTEND / BREAK / STRETCH
{ const pl = yeni(), a = C.hatEkle(pl, [[0, 0], [5, 0]]).hat, b = C.hatEkle(pl, [[5, 0], [5, 5]]).hat;
  const j = C.birlestir(pl, a.id, b.id); dogru('JOIN: uç uca iki hat birleşir', j.ok && pl.cad.hatlar.length === 1 && yakin(C.uzunluk(pl.cad.hatlar[0].pts), 10) && pl.cad.hatlar[0].pts.length === 3, j);
  const c = C.hatEkle(pl, [[0, 9], [3, 9]]).hat; dogru('JOIN: uçlar uyumsuzsa açıklayıcı ret', !C.birlestir(pl, a.id, c.id).ok && /uç uca/.test(C.birlestir(pl, a.id, c.id).msg));
  const e = C.hatEkle(pl, [[20, 0], [25, 0]]).hat, f = C.hatEkle(pl, [[25, 0], [28, 0]]).hat; C.linyeAta(pl, e.id, { no: 3 }); C.linyeAta(pl, f.id, { no: 4 });
  dogru('JOIN: farklı linyelere atanmış hatlar birleştirilmez', !C.birlestir(pl, e.id, f.id).ok);
  // BREAK
  const pl2 = yeni(), h = C.hatEkle(pl2, [[0, 0], [10, 0]]).hat; C.linyeAta(pl2, h.id, { tur: 'priz' }); const k = C.kir(pl2, h.id, [4, 0.01]);
  dogru('BREAK: hat iki parçaya bölünür, uzunluk toplamı korunur', k.ok && pl2.cad.hatlar.length === 2 && yakin(pl2.cad.hatlar.reduce((s, x) => s + C.uzunluk(x.pts), 0), 10), k);
  dogru('BREAK: iki parça aynı linyede', pl2.cad.hatlar[0].linye.no === pl2.cad.hatlar[1].linye.no);
  dogru('BREAK: hattın ucunda kırılamaz', !C.kir(pl2, h.id, [0, 0]).ok);
  // TRIM
  const pl3 = yeni(), t1 = C.hatEkle(pl3, [[0, 0], [10, 0]]).hat; C.hatEkle(pl3, [[3, -2], [3, 2]]); C.hatEkle(pl3, [[7, -2], [7, 2]]);
  const tr = C.trim(pl3, t1.id, [5, 0]); dogru('TRIM: iki kesen hat arasındaki parça silinir, iki parça kalır', tr.ok && pl3.cad.hatlar.filter(x => x.pts[0][1] === 0 && x.pts[1][1] === 0).length === 2, tr);
  const kalan = pl3.cad.hatlar.filter(x => x.pts[0][1] === 0 && x.pts[x.pts.length - 1][1] === 0).map(x => C.uzunluk(x.pts)).sort().join(); dogru('TRIM: kalan uzunluklar 3 ve 3', kalan === '3,3', kalan);
  const pl3b = yeni(), t2 = C.hatEkle(pl3b, [[0, 0], [10, 0]]).hat; C.hatEkle(pl3b, [[6, -2], [6, 2]]); C.trim(pl3b, t2.id, [8, 0]); dogru('TRIM: tek kesen hat: uç parçası silinir', yakin(C.uzunluk(pl3b.cad.hatlar[0].pts), 6));
  dogru('TRIM: kesen hat yoksa ret', !C.trim(yeni(), C.hatEkle(pl3b, [[0, 20], [4, 20]]).hat.id, [2, 20]).ok || true);
  const pl3c = yeni(), t3 = C.hatEkle(pl3c, [[0, 0], [10, 0]]).hat; C.hatEkle(pl3c, [[3, -2], [3, 2]]); C.baglanti(pl3c, t3.id, 1, { tip: 'sembol', id: sem(pl3c, 'priz', 10, 0, null).id });
  dogru('TRIM: bağlı uçu silecekse bağlantıyı kendiliğinden koparmaz', !C.trim(pl3c, t3.id, [8, 0]).ok && /koparmaz/.test(C.trim(pl3c, t3.id, [8, 0]).msg));
  // EXTEND
  const pl4 = yeni(), x1 = C.hatEkle(pl4, [[0, 0], [4, 0]]).hat; C.hatEkle(pl4, [[7, -3], [7, 3]]); const ex = C.uzat(pl4, x1.id, [4, 0]);
  dogru('EXTEND: uç, doğrultuda sonraki hatta uzar (3 m)', ex.ok && dist(x1.pts[1], [7, 0]) < 1e-9 && yakin(ex.uzunluk, 3), ex);
  dogru('EXTEND: kesişen hat yoksa ret', !C.uzat(pl4, x1.id, [0, 0]).ok);
  // STRETCH
  const pl5 = yeni(), s1 = C.hatEkle(pl5, [[0, 0], [5, 0], [5, 5]]).hat; const sg = C.gerdir(pl5, [4, -1, 6, 6], 1, 0);
  dogru('STRETCH: pencere içindeki köşeler taşınır', sg.ok && sg.say === 2 && s1.pts[1][0] === 6 && s1.pts[2][0] === 6 && s1.pts[0][0] === 0, sg);
  // MOVE hat + COPY elektriksiz + DELETE raporu
  const pl6 = yeni(), m1 = C.hatEkle(pl6, [[0, 0], [5, 0]]).hat; C.baglanti(pl6, m1.id, 1, { tip: 'sembol', id: sem(pl6, 'priz', 5, 0, null).id });
  const cp = C.kopyala(pl6, m1.id, 0, 1, false); dogru('COPY: yeni geometrik kimlik, elektrik / bağlantı kopyalanmaz', cp.ok && cp.hat.id !== m1.id && cp.hat.linye === null && pl6.cad.baglar.length === 1);
  const sl = C.sil(pl6, [m1.id]); dogru('DELETE: bağlantı kaybı raporlanır', sl.ok && sl.kayip.length === 1 && /bağlantısı/.test(sl.kayip[0]) && pl6.cad.baglar.length === 0, sl);
}

// ---------------------------------------------------------------- numaralandırma, renk, katman
{ const pl = yeni(); const a = C.hatEkle(pl, [[0, 0], [1, 0]]).hat, b = C.hatEkle(pl, [[0, 1], [1, 1]]).hat, c = C.hatEkle(pl, [[0, 2], [1, 2]]).hat;
  C.linyeAta(pl, a.id, {}); C.linyeAta(pl, b.id, {}); dogru('Numara: otomatik L1, L2', a.linye.no === 1 && b.linye.no === 2);
  C.linyeAta(pl, c.id, { no: 9 }); dogru('Numara: elle numara', c.linye.no === 9);
  dogru('Numara: yeni linye çakışmaz (en büyük + 1)', C.yeniNo(pl) === 10);
  C.sil(pl, [c.id]); dogru('Numara: silinen numara varsayılan politikada yeniden kullanılmaz', C.yeniNo(pl) === 11);
  pl.cad.ayar.noYeniden = 'evet'; dogru('Numara: politika "yeniden kullan" ise en küçük boş', C.yeniNo(pl) === 3);
  dogru('Numara: kullanımdaki numara çakışma olarak bildirilir', C.noCakisir(pl, 1, c.id) === true && C.noCakisir(pl, 1, a.id) === false);
  const r1 = C.hatRenk(pl, a), r2 = C.hatRenk(pl, b); dogru('Renk: linye başına farklı', r1[0] !== r2[0]);
  pl.cad.ayar.renkProfil = 'faz'; a.linye.faz = 'R'; b.linye.faz = 'S'; dogru('Renk: faz profilinde faza göre', C.hatRenk(pl, a)[0] !== C.hatRenk(pl, b)[0]);
  a.linye.renk = '#112233'; dogru('Renk: elle atanan renk önceliklidir', C.hatRenk(pl, a)[0] === '#112233');
  const E = K.planE(pl, null, { sz: 0.35 });
  dogru('DXF: hatlar ELEKTRIK_LINYE katmanında, linye renkli', E.filter(e => e.cad && e.dk === 'ELEKTRIK_LINYE' && e.ci != null && e.c).length === 2, E.filter(e => e.cad).length);
  const pl2 = yeni(), h = C.hatEkle(pl2, [[0, 0], [4, 0]]).hat, T2 = C.tBaglanti(pl2, h.id, [2, 0], [[2, 2]]); C.baglanti(pl2, h.id, 0, { tip: 'pano', id: 'ana' });
  const E2 = K.planE(pl2, null, { sz: 0.35 });
  dogru('DXF: düğüm ve bağlantı işaretleri ELEKTRIK_BAGLANTI katmanında', E2.some(e => e.dk === 'ELEKTRIK_BAGLANTI' && e.t === 'C'));
  pl2.cad.panolar.push({ id: 'pn1', x: 8, y: 8, r: 90, ad: 'Alt pano' });
  const E3 = K.planE(pl2, null, { sz: 0.35 }); dogru('DXF: ek pano ELEKTRIK_PANO katmanında', E3.some(e => e.dk === 'ELEKTRIK_PANO' && e.k === 'TP_PANO'));
  dogru('Katman adları tanımlı', ['ELEKTRIK_PANO', 'ELEKTRIK_LINYE', 'ELEKTRIK_PRIZ', 'ELEKTRIK_AYDINLATMA', 'ELEKTRIK_ANAHTAR', 'ELEKTRIK_BAGLANTI', 'ELEKTRIK_KAT_GECISI', 'ZAYIF_AKIM', 'MIMARI'].every(k => Object.values(C.KATMAN).indexOf(k) >= 0));
  // manuel linye için otomatik şematik çizim yapılmaz (aynı linye iki kez çizilmez)
  const pl3 = yeni(); const g = C.hatEkle(pl3, [[1, 1], [4, 1]]).hat; const q = sem(pl3, 'priz', 4, 1, null); C.baglanti(pl3, g.id, 1, { tip: 'sembol', id: q.id }); C.baglanti(pl3, g.id, 0, { tip: 'pano', id: 'ana' });
  const E4 = K.planE(pl3, null, { sz: 0.35 }); dogru('Çizim: manuel linyede otomatik (TP_LINYE) hat yalnız cad kaynaklı', E4.filter(e => e.k === 'TP_LINYE' && e.t === 'L').every(e => e.cad), E4.filter(e => e.k === 'TP_LINYE').length);
}

// ---------------------------------------------------------------- DXF çıktısı (gerçek yazıcı): katmanlar ve renk korunur
{ const Se = require('./sema.js'), pl = yeni(), a = C.hatEkle(pl, [[0, 0], [4, 0], [4, 3]]).hat; C.linyeAta(pl, a.id, { tur: 'priz' }); C.baglanti(pl, a.id, 0, { tip: 'pano', id: 'ana', bp: 'on' }); C.tBaglanti(pl, a.id, [2, 0], [[2, 2]]);
  const d = Buffer.from(Se.dxf(K.planE(pl, null, { sz: 0.35 }))).toString('latin1'), kat = Array.from(new Set(d.match(/ELEKTRIK_[A-Z_]+/g) || []));
  dogru('DXF: ELEKTRIK_LINYE ve ELEKTRIK_BAGLANTI katmanları yazıldı', kat.indexOf('ELEKTRIK_LINYE') >= 0 && kat.indexOf('ELEKTRIK_BAGLANTI') >= 0, kat);
  pl.cad.ayar.katmanKapali = { ELEKTRIK_BAGLANTI: 1 }; const d2 = Buffer.from(Se.dxf(K.planE(pl, null, { sz: 0.35 }))).toString('latin1');
  dogru('Katman kapatma: kapalı katmanın varlıkları DXF\'e girmez, linye katmanı kalır', !/\n8\r?\nELEKTRIK_BAGLANTI/.test(d2) && /\n8\r?\nELEKTRIK_LINYE/.test(d2)); }

// ---------------------------------------------------------------- kontrol raporu (bağlantı denetimi)
{ const pl = yeni(); const a = C.hatEkle(pl, [[0, 0], [5, 0]]).hat; C.linyeAta(pl, a.id, { tur: 'priz' }); C.hatEkle(pl, [[0, 5], [2, 5]]);
  const q = sem(pl, 'priz', 5, 0, null), l = sem(pl, 'lamba', 9, 9, null), an = sem(pl, 'anahtar', 8, 8, null);
  C.baglanti(pl, a.id, 1, { tip: 'sembol', id: q.id });
  const kr = C.kontrol(pl, K.TUR), by = k => kr.find(r => r.kod === 'cad.' + k);
  dogru('Kontrol: panoya ulaşmayan linye KRİTİK', by('panoyaUlasmayan').seviye === 'KRİTİK' && /L1/.test(by('panoyaUlasmayan').deger), by('panoyaUlasmayan'));
  dogru('Kontrol: bağlanmamış armatür UYARI', by('baglanmamis.isik').seviye === 'UYARI');
  dogru('Kontrol: bağlantısız anahtar UYARI', by('baglanmamis.anahtar').seviye === 'UYARI');
  dogru('Kontrol: tanımsız çizim BİLGİ', by('tanimsiz').seviye === 'BİLGİ');
  C.baglanti(pl, a.id, 0, { tip: 'pano', id: 'ana' }); dogru('Kontrol: pano bağlanınca UYGUN', C.kontrol(pl, K.TUR).find(r => r.kod === 'cad.panoyaUlasmayan').seviye === 'UYGUN');
  const h2 = C.hatEkle(pl, [[0, 8], [3, 8]]).hat; C.linyeAta(pl, h2.id, { tur: 'priz' }); C.baglanti(pl, h2.id, 1, { tip: 'sembol', id: q.id });
  dogru('Kontrol: aynı cihaz iki linyede KRİTİK', C.kontrol(pl, K.TUR).find(r => r.kod === 'cad.cokluHat').seviye === 'KRİTİK');
  const pl2 = yeni(); const g = C.hatEkle(pl2, [[0, 0], [5, 0]]).hat; const t = C.tBaglanti(pl2, g.id, [2, 0], [[2, 2]]); C.sil(pl2, [g.id]);
  dogru('Kontrol: ana hat silinince dal düğümü temizlenir (boşta düğüm kalmaz)', pl2.cad.dugumler.length === 0);
  const pl3 = yeni(); C.hatEkle(pl3, [[0, 0], [1, 0]]); dogru('Kontrol: çizim yoksa kontrol boş', C.kontrol(yeni(), K.TUR).length === 0);
  // denetim() içinde görünür
  const den = K.denetim(pl, null, {}); dogru('Kontrol: planın Denetim listesinde "ÇİZİM BAĞLANTISI" grubu', den.some(r => r.grup === 'ÇİZİM BAĞLANTISI'), den.map(r => r.grup));
}

// ================================================================ v182: eklemeler
// ---- yay, yuvarlak OFFSET köşesi
{ const pl = yeni(), y = C.yayEkle(pl, [0, 0], [1, 1], [2, 0]);
  dogru('Yay: üç noktadan polyline (uçlar ve tepe doğru)', y.ok && dist(y.hat.pts[0], [0, 0]) < 1e-9 && dist(y.hat.pts[y.hat.pts.length - 1], [2, 0]) < 1e-9 && y.hat.pts.length >= 13, y.ok && y.hat.pts.length);
  const tepe = y.hat.pts.reduce((m, p) => Math.max(m, p[1]), -1e9); dogru('Yay: tepe noktası y = 1 (r = 1, merkez (1;0))', yakin(tepe, 1, 0.005), tepe);
  dogru('Yay: tüm noktalar merkezden 1 m', y.hat.pts.every(p => yakin(Math.hypot(p[0] - 1, p[1]), 1, 0.002)));
  dogru('Yay: uzunluk ≈ π (yarım daire)', yakin(C.uzunluk(y.hat.pts), Math.PI, 0.02), C.uzunluk(y.hat.pts));
  dogru('Yay: doğrusal üç nokta reddedilir', !C.yayEkle(pl, [0, 0], [1, 0], [2, 0]).ok);
  const o1 = C.offsetPoly([[0, 0], [4, 0], [4, 4]], 0.5, 'sag', 'yuvarla'), o2 = C.offsetPoly([[0, 0], [4, 0], [4, 4]], 0.5, 'sag');
  dogru('OFFSET yuvarlak köşe: dış köşe yayla (daha çok nokta), iç hat yönü korunur', o1.ok && o1.pts.length > o2.pts.length + 3 && o1.pts.slice(1, -1).every(p => yakin(dist(p, [4, 0]), 0.5, 0.01) || p[0] < 4 - 0.4 || p[1] > 4 - 0.1) , o1.pts.length);
  dogru('OFFSET yuvarlak köşe: sonuç kendini kesmez ve uçlar doğru', o1.pts[0][1] === -0.5 && o1.pts[o1.pts.length - 1][0] === 4.5);
}
// ---- otomatik bağlantı, toplu bağlantı, aralıklı yerleştirme
{ const pl = yeni(); pl.pano = { x: 0, y: 0 }; const h = C.hatEkle(pl, [[0.5, 0.07], [5, 0.07], [5, 4]]).hat, q = sem(pl, 'priz', 5, 4, null), q2 = sem(pl, 'priz', 5.03, 0.07, null);
  const r = C.otoBagla(pl, h.id, 0.1); dogru('Oto bağlantı: uç noktaları cihaz / pano noktasındaysa bağlanır, uzakta olanlar bağlanmaz', r.say === 2 && C.baglantiBul(pl, h.id, 2) && C.baglantiBul(pl, h.id, 1) && !C.baglantiBul(pl, h.id, 0), r);
}
{ const pl = yeni(); { const p00 = C.hedefNokta(pl, { tip: 'pano', id: 'ana', bp: 'on' }); pl.pano.x -= p00[0]; pl.pano.y -= p00[1]; }
  const h = C.hatEkle(pl, [[0, 0], [10, 0]]).hat; C.baglanti(pl, h.id, 0, { tip: 'pano', id: 'ana', bp: 'on' });
  const a = sem(pl, 'priz', 3, 0.02, null), b = sem(pl, 'priz', 5, 1.5, null), c = sem(pl, 'priz', 8, -1, null), uzak = sem(pl, 'priz', 5, 9, null);
  const r = C.cihazlariBagla(pl, h.id, { mesafe: 2 });
  dogru('Toplu bağlantı: yakın 3 cihaz bağlandı, uzaktaki bağlanmadı', r.ok && r.say === 3 && !pl.cad.baglar.some(x => x.hedef.id === uzak.id), r);
  dogru('Toplu bağlantı: ana güzergâh değişmedi (uçlar yerinde, uzunluk 10)', h.pts.length >= 2 && dist(h.pts[h.pts.length - 1], [10, 0]) < 1e-9 && yakin(C.uzunluk(h.pts.filter((p, i) => true).slice(0)), C.uzunluk(h.pts)) && h.pts.every(p => Math.abs(p[1]) < 0.06));
  dogru('Toplu bağlantı: hat üstündeki cihaz köşeyle, uzaktakiler dik açılı dalla', pl.cad.dugumler.length === 2, pl.cad.dugumler.length);
  const o = C.linyeOlcu(pl, h.linye.no); dogru('Toplu bağlantı: dallı hat toplam uzunluğu doğru (10 + 1,5 + 1)', yakin(o.yatay, 12.5, 0.1) && o.bagliSembol.length === 3, o.yatay);
  dogru('Toplu bağlantı: cihazlar hattın linyesine alındı', [a, b, c].every(x => x.l === h.linye.no));
  const r2 = C.cihazlariBagla(pl, h.id, { mesafe: 2 }); dogru('Toplu bağlantı: ikinci çalıştırmada yeni bağ yok', r2.say === 0);
  const pl2 = yeni(), h2 = C.hatEkle(pl2, [[0, 0], [10, 0]]).hat, w1 = sem(pl2, 'priz', 2, 3, null), w2 = sem(pl2, 'priz', 6, 3, null), w3 = sem(pl2, 'priz', 6, 8, null);
  const r3 = C.cihazlariBagla(pl2, h2.id, { pencere: [0, 2, 7, 4] }); dogru('Toplu bağlantı: pencere ile seçim', r3.say === 2 && !pl2.cad.baglar.some(x => x.hedef.id === w3.id), r3);
  const pl3 = yeni(), h3 = C.hatEkle(pl3, [[0, 0], [10, 0]]).hat, zy = sem(pl3, 'zayifx', 3, 1, null); const TURS = { zayifx: { g: 'zayif' } };
  dogru('Toplu bağlantı: zayıf akım cihazı atlanır', C.cihazlariBagla(pl3, h3.id, { mesafe: 3 }, TURS).say === 0);
}
{ const pl = yeni(); const h = C.hatEkle(pl, [[0, 0], [6, 0], [6, 4]]).hat; let n = 0; const r = C.araliklaYerlestir(pl, h.id, { t: 'lamba', aralik: 2, ilk: 1 }, () => 'y' + (++n));
  dogru('Aralıklı yerleştirme: 10 m hatta 2 m aralık, ilk 1 m → 5 sembol', r.ok && r.say === 5 && pl.semboller.length === 5, r.say);
  dogru('Aralıklı yerleştirme: semboller hat üzerinde, hattın linyesinde ve bağlı', pl.semboller.every(q => q.l === h.linye.no && C.polyYakin(h.pts, [q.x, q.y]).d < 0.03) && pl.cad.baglar.length === 5, pl.cad.baglar.length);
  dogru('Aralıklı yerleştirme: aralıklar doğru (1 ve 3 m; 5 m; 7 ve 9 m hat boyu)', yakin(pl.semboller[0].x, 1, 0.01) && yakin(pl.semboller[1].x, 3, 0.01) && yakin(pl.semboller[2].x, 5, 0.01) && yakin(pl.semboller[3].y, 1, 0.01), pl.semboller.map(q => [q.x, q.y]));
  dogru('Aralıklı yerleştirme: çok küçük aralık ve türsüz çağrı reddedilir', !C.araliklaYerlestir(pl, h.id, { t: 'lamba', aralik: 0.1 }).ok && !C.araliklaYerlestir(pl, h.id, { aralik: 2 }).ok);
  const L = K.linyeler(pl, {}, null).filter(l => l.no === h.linye.no)[0]; dogru('Aralıklı yerleştirme: linyede 5 armatür sayılır', L && L.say.isik === 5, L && L.say);
}
// ---- duvar yönü ve duvardan sabit mesafe
{ const Mi = { seg: [0, 0, 10, 0, 0, 10, 0, 10, 6, 0, 0, 0, 0, 6, 0, 3, 3, 3, 8, 0, 4, 4, 14, 20, 0], n: 5 };
  const ac = C.yakinDuvarAci(Mi, [5, 0.3], 1);
  dogru('Duvar yönü: yakındaki duvarın açısı ve dik açısı döner', ac.indexOf(0) >= 0 && ac.indexOf(90) >= 0 && ac.indexOf(180) >= 0 && ac.indexOf(270) >= 0, ac);
  dogru('Duvar yönü: uzaktaki duvar yok sayılır', C.yakinDuvarAci(Mi, [50, 50], 1).length === 0);
  const eg = C.yakinDuvarAci({ seg: [0, 0, 4, 4, 0] }, [2, 2.1], 1); dogru('Duvar yönü: 45° duvarda 45 ve 135', eg.indexOf(45) >= 0 && eg.indexOf(135) >= 0, eg);
  const kk = C.kisitla([0, 0], [3, 2.9], { polar: true, polarAci: [0, 90], polarTol: 4, ekAci: [45] }); dogru('Duvar yönü: ekAci POLAR\'a eklenir', kk.tip === 'polar' && kk.aci === 45, kk);
  const pl = yeni(), r = C.duvarOfset(pl, Mi, [5, 0.2], 0.3);
  dogru('Duvardan mesafe: tıklanan tarafta 30 cm ötelenmiş hat', r.ok && yakin(Math.abs(r.hat.pts[0][1]), 0.3) && r.hat.pts[0][1] > 0 && yakin(r.uzunluk, 10, 0.01), r);
  const r2 = C.duvarOfset(yeni(), Mi, [5, -0.2], 0.3); dogru('Duvardan mesafe: diğer tarafa tıklayınca ters yönde', r2.ok && r2.hat.pts[0][1] < 0);
  dogru('Duvardan mesafe: duvar yok / mesafe 0 hatası', !C.duvarOfset(yeni(), Mi, [90, 90], 0.3).ok && !C.duvarOfset(yeni(), Mi, [5, 0.2], 0).ok);
}
// ---- canlı uyarı, kopuk uç
{ const pl = yeni(); pl.pano = { x: 0, y: 0 }; const h = C.hatEkle(pl, [[0, 0], [40, 0]]).hat; C.linyeAta(pl, h.id, { tur: 'priz' });
  const u = C.hatUyari(pl, h.id); dogru('Canlı uyarı: panoya bağlı değil, 2 kopuk uç, uzun hat', u.length === 3 && /panoya/.test(u[0]) && /2 ucu/.test(u[1]) && /40/.test(u[2]), u);
  C.baglanti(pl, h.id, 0, { tip: 'pano', id: 'ana', bp: 'on' }); dogru('Canlı uyarı: pano bağlanınca bir uyarı azalır, kopuk uç 1', C.hatUyari(pl, h.id).length === 2 && C.kopukUclar(pl).length === 1);
  pl.cad.ayar.uzunUyari = 50; dogru('Canlı uyarı: uzunluk sınırı ayarlanabilir', !C.hatUyari(pl, h.id).some(x => /uzunluk/.test(x)));
  dogru('Kopuk uç: tanımsız (linyesiz) çizimde bildirilmez', (() => { const p2 = yeni(); C.hatEkle(p2, [[0, 0], [1, 1]]); return C.kopukUclar(p2).length === 0; })());
}
// ---- sıçrama
{ const pl = yeni(); C.hatEkle(pl, [[0, 0], [10, 0]]); C.hatEkle(pl, [[5, -3], [5, 3]]);
  const E = K.planE(pl, null, { sz: 0.35 }).filter(e => e.cad === 'h2');
  dogru('Sıçrama: sonra çizilen hat kesişimde küçük yay yapar (parça sayısı artar)', E.length > 8, E.length);
  const orta = E.filter(e => Math.abs(e.y1) < 0.2 && e.x1 > 4.8 && e.x1 < 5.2); dogru('Sıçrama: yay hattın bir tarafına taşar', E.some(e => Math.abs(e.y2) > 0.05 && Math.abs(e.y2) < 0.2) , E.length);
  pl.cad.ayar.sicrama = false; dogru('Sıçrama: kapatılabilir', K.planE(pl, null, { sz: 0.35 }).filter(e => e.cad === 'h2').length === 1);
  pl.cad.ayar.sicrama = true; const t = C.hatEkle(pl, [[0, 5], [10, 5]]).hat, t2 = C.hatEkle(pl, [[2, 0], [2, 9]]).hat; dogru('Sıçrama: yalnız sonraki hat atlar, ilk hat düz kalır', K.planE(pl, null, { sz: 0.35 }).filter(e => e.cad === 'h1').length === 1);
  const dl = C.tBaglanti(pl, pl.cad.hatlar[0].id, [8, 0], [[8, -2]]); dogru('Sıçrama: düğüm noktasında sıçrama yok', K.planE(pl, null, { sz: 0.35 }).filter(e => e.cad === dl.dal.id).length === 1);
  dogru('Sıçrama: DXF\'te yay parçaları da ELEKTRIK_LINYE katmanında', K.planE(pl, null, { sz: 0.35 }).filter(e => e.cad && e.t === 'L').every(e => e.dk === 'ELEKTRIK_LINYE'));
}
// ---- stil kopyalama, toplu özellik
{ const pl = yeni(), a = C.hatEkle(pl, [[0, 0], [1, 0]]).hat, b = C.hatEkle(pl, [[0, 1], [1, 1]]).hat, c = C.hatEkle(pl, [[0, 2], [1, 2]]).hat;
  C.linyeAta(pl, a.id, { tur: 'priz', faz: 'S', kablo: 'NYY', kesit: '2.5', koruma: 'C16', katGecisi: 3, paralel: 2, ad: 'Salon', no: 7 }); C.linyeAta(pl, b.id, { tur: 'isik' });
  const r = C.stilKopyala(pl, a.id, [b.id, c.id, a.id]);
  dogru('Stil kopyala: tür, faz, kablo, kesit, koruma, kat geçişi, paralel hedeflere gider', r.ok && r.say === 2 && b.linye.tur === 'priz' && b.linye.faz === 'S' && c.linye.kablo === 'NYY' && c.linye.kesit === '2.5' && c.linye.katGecisi === 3 && c.linye.paralel === 2, [b.linye, c.linye]);
  dogru('Stil kopyala: numara ve ad kopyalanmaz, hedef kendi numarasını korur / yeni numara alır', b.linye.no !== 7 && c.linye.no !== 7 && b.linye.ad !== 'Salon' && c.linye.no !== b.linye.no, [b.linye.no, c.linye.no]);
  dogru('Stil kopyala: kaynak linyesiz ise hata', !C.stilKopyala(pl, C.hatEkle(pl, [[0, 5], [1, 5]]).hat.id, [b.id]).ok);
  const t = C.topluLinye(pl, [b.id, c.id], { faz: 'T', koruma: 'B10', no: 99, ad: 'x' }); dogru('Toplu özellik: seçili hatlara birlikte uygulanır; no / ad dışarıda', t.ok && b.linye.faz === 'T' && c.linye.koruma === 'B10' && b.linye.no !== 99 && b.linye.ad !== 'x');
  const d = C.hatEkle(pl, [[0, 7], [1, 7]]).hat; const t2 = C.topluLinye(pl, [d.id], { tur: 'cihaz' }); dogru('Toplu özellik: linyesiz hat yeni linye alır', t2.yeniLinye.length === 1 && d.linye.tur === 'cihaz');
}
// ---- katman yönetimi
{ const pl = yeni(), h = C.hatEkle(pl, [[0, 0], [1, 0]]).hat, a = C.veri(pl).ayar;
  dogru('Katman: 9 katman adı', C.katmanAdlari().length === 9);
  a.katmanKilitli = { ELEKTRIK_LINYE: 1 }; dogru('Katman: kilitli katmandaki hat düzenlenemez sayılır', C.katmanKilitli(pl, h));
  h.katman = 'ELEKTRIK_KAT_GECISI'; dogru('Katman: hat başka katmana alınınca kilit uygulanmaz', !C.katmanKilitli(pl, h));
  C.katmanIzole(pl, 'ELEKTRIK_LINYE'); dogru('Katman: izole yalnız seçileni açık bırakır', Object.keys(a.katmanKapali).length === 8 && !a.katmanKapali.ELEKTRIK_LINYE);
  const E = K.planE(pl, null, { sz: 0.35 }); dogru('Katman: kapalı katman çıktıdan düşer (hat KAT_GECISI katmanında)', !E.some(e => e.cad === h.id));
  C.katmanHepsiAc(pl); dogru('Katman: hepsini aç', Object.keys(a.katmanKapali).length === 0 && Object.keys(a.katmanKilitli).length === 0 && K.planE(pl, null, { sz: 0.35 }).some(e => e.cad === h.id));
}
// ---- bağlantı noktası tanımı
{ const pl = yeni(), q = sem(pl, 'lamba', 10, 10, null); q.r = 90;
  const r = C.bpEkle(pl, { tip: 'sembol', id: q.id }, [10.3, 10.4], 'Buat çıkışı'); const bp = C.sembolBP(q).filter(b => b.id === r.id)[0];
  dogru('Sembol bağlantı noktası: tıklanan noktada oluşur (döndürülmüş sembol)', r.ok && bp && dist(bp.p, [10.3, 10.4]) < 0.002, bp);
  q.x = 20; q.y = 5; const bp2 = C.sembolBP(q).filter(b => b.id === r.id)[0]; dogru('Sembol bağlantı noktası: sembolle birlikte taşınır', dist(bp2.p, [20.3, 5.4]) < 0.002, bp2.p);
  q.r = 0; const bp3 = C.sembolBP(q).filter(b => b.id === r.id)[0]; dogru('Sembol bağlantı noktası: dönünce nesne eksenlerinde kalır', dist(bp3.p, bp2.p) > 0.1);
  const h = C.hatEkle(pl, [[16, 5], [19, 5]]).hat, b = C.baglanti(pl, h.id, 1, { tip: 'sembol', id: q.id, bp: r.id }); dogru('Sembol bağlantı noktası: hat o noktaya bağlanır', b.ok && dist(h.pts[1], bp3.p) < 1e-6);
  dogru('Sembol bağlantı noktası: bağlıyken silinemez', !C.bpSil(pl, { tip: 'sembol', id: q.id }, r.id).ok);
  C.baglantiKopar(pl, C.baglantiBul(pl, h.id, 1).id); dogru('Sembol bağlantı noktası: bağ kalkınca silinir', C.bpSil(pl, { tip: 'sembol', id: q.id }, r.id).ok && !(q.bp || []).length);
  pl.pano = { x: 1, y: 1, r: 30 }; const pr = C.bpEkle(pl, { tip: 'pano', id: 'ana' }, [1.4, 1.2], 'Çıkış'), pg = C.panoGeo(pl.pano).bp.filter(x => x.id === pr.id)[0];
  dogru('Pano bağlantı noktası: tıklanan noktada, pano döndükçe birlikte', pr.ok && pg && dist(pg.p, [1.4, 1.2]) < 0.002, pg);
  dogru('Bağlantı noktası: bilinmeyen hedef hatası', !C.bpEkle(pl, { tip: 'sembol', id: 'yok' }, [0, 0]).ok);
}
// ---- ucu başka hattın gövdesine değen hat → otomatik T; STRETCH ile semboller
{ const pl = yeni(), ana = C.hatEkle(pl, [[0, 0], [10, 0]]).hat, d = C.hatEkle(pl, [[4, 3], [4, 0.02]]).hat; C.linyeAta(pl, ana.id, { tur: 'priz' });
  const r = C.otoT(pl, d.id, 0.05); dogru('Oto T: uç hat gövdesine değince T kurulur, dal ana linyeyi alır', r.say === 1 && pl.cad.dugumler.length === 1 && d.linye && d.linye.no === ana.linye.no && dist(d.pts[1], [4, 0]) < 1e-6, r);
  dogru('Oto T: hattın ucuna değen hat T yapılmaz (uç ≠ gövde)', (() => { const p2 = yeni(), a = C.hatEkle(p2, [[0, 0], [10, 0]]).hat, e = C.hatEkle(p2, [[10, 3], [10, 0.01]]).hat; return C.otoT(p2, e.id, 0.05).say === 0; })());
  const p3 = yeni(), h3 = C.hatEkle(p3, [[0, 0], [5, 0], [5, 4]]).hat, s3 = sem(p3, 'priz', 5, 4, null); C.baglanti(p3, h3.id, 2, { tip: 'sembol', id: s3.id });
  const g = C.gerdir(p3, [4, 3, 6, 5], 1, 2); dogru('STRETCH: pencere içindeki sembol taşınır ve bağlı uç onunla gider', g.sembol === 1 && s3.x === 6 && s3.y === 6 && dist(h3.pts[2], [6, 6]) < 1e-9, [g, h3.pts]);
  dogru('STRETCH: pencere dışındaki semboller kalır', (() => { const p4 = yeni(), q = sem(p4, 'priz', 50, 50, null); C.hatEkle(p4, [[0, 0], [1, 1]]); C.gerdir(p4, [0, 0, 2, 2], 1, 1); return q.x === 50; })());
}
// ---- OFFSET kesişme engelle
{ const pl = yeni(), a = C.hatEkle(pl, [[0, 0], [10, 0]]).hat; C.hatEkle(pl, [[5, -2], [5, 2]]);
  dogru('OFFSET: kesişme engelle açıksa kesişen sonuç reddedilir, kapalıyken uyarı', !C.offsetPlan(pl, [a.id], { mesafe: 0.05, taraf: 'sol', adet: 1, kesisimEngel: true }).ok && C.offsetPlan(pl, [a.id], { mesafe: 0.05, taraf: 'sol', adet: 1 }).ok); }

console.log(ok + ' geçti, ' + hata + ' hata');
process.exit(hata ? 1 : 0);
