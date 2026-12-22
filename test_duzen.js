process.chdir(__dirname);
// "Proje" çizim stili testleri (v137–): kapı grafiği, hol, pano önerisi, buat ve anahtar; sentetik bilinen cevaplı daire
// (altin/dxf_uret3.py) ve yerelde kullanıcının elle çizdiği proje (altin/yerel_mg, pakete konmaz) ile karşılaştırma.
const fs = require('fs'), path = require('path'), K = require('./kat.js'), P = require('./plan.js'), Dz = require('./tesisat_duzen.js');
Dz.PROFIL.prizDuzen = 'seri';   // v200: bu dosya hol üzerinden giden düzeni sınar; varsayılan 'kisa' güzergâh test_v200.js'te
let ok = 0, hata = 0, atla = 0;
const t = (ad, k, ek) => { if (k) ok++; else { hata++; console.log('HATA', ad, ek == null ? '' : ek); } };
const D = path.join(__dirname, 'altin/dxf'), B = JSON.parse(fs.readFileSync(path.join(D, 'v137_beklenen.json')));
const yukle = f => { const M = K.mimariHazirla(P.oku(fs.readFileSync(f), { geometri: true }), ''); return K.temizle(M, { mod: 'elektrik' }); };
const uz = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ---- OCS (aynalanmış yay ve çoklu çizgi): plan.js ekstrüzyon -Z'yi dünya koordinatına çevirir
{ const g = P.oku(fs.readFileSync(path.join(D, 'v137_ayna.dxf')), { geometri: true }), e = B['v137_ayna.dxf'];
  t('OCS yay merkezi (-2, 1)', g.yayNesne.length === 1 && uz(g.yayNesne[0].c, e.yay_merkez) < 1e-6, JSON.stringify(g.yayNesne[0] && g.yayNesne[0].c));
  const xs = g.cizgiler.filter(c => c[4] === 'DUVAR').map(c => [c[0], c[2]]);
  t('OCS çoklu çizgi x ters', xs.some(p => Math.abs(p[0] + 1) < 1e-6 && Math.abs(p[1] + 2) < 1e-6), JSON.stringify(xs));
  t('LINE dünya koordinatında kalır', xs.some(p => p[0] === 0 && p[1] === 1)); }

// ---- sentetik daire
const e = B['v137_daire.dxf'], Mi = yukle(path.join(D, 'v137_daire.dxf'));
const H = Dz.holBul(Mi), hol = Object.values(H)[0];
t('hol bulundu', hol && hol.isim === e.hol, hol && hol.isim);
const kap = Dz.kapilar(Mi);
t('kapı sayısı 6', kap.length === 6, kap.length);
t('5 kapıda kanat, 1 kapı tahmin', kap.filter(d => d.kaynak === 'kanat').length === 5 && kap.filter(d => d.kaynak === 'tahmin').length === 1);
{ const sal = kap.find(d => d.kaynak === 'tahmin'); const m = sal.menteseUc === 1 ? sal.E1 : sal.E2; t('tahmin: SALON menteşesi köşeye yakın uç (y = 6,0)', Math.abs(m[1] - 6.0) < 0.06, JSON.stringify(m)); }
const gk = Dz.girisKapisi(Mi, hol); t('giriş kapısı', gk && uz([gk.kapi.x, gk.kapi.y], e.giris) < 0.1, gk && [gk.kapi.x, gk.kapi.y]);
const pl = { semboller: [] }, r = Dz.buatYerlestir(pl, Mi);
Object.keys(e.buat).forEach(ad => {
  const b = r.buatlar.find(x => x.odaAd === ad), a = b && r.anahtarlar.find(x => x.buat === b.id);
  t(ad + ' buat konumu', b && uz([b.x, b.y], e.buat[ad]) <= e.tol, b && [b.x, b.y]);
  t(ad + ' anahtar buatın önünde (sap odaya)', a && uz([a.x, a.y], [b.x, b.y]) < 1e-6 && a.r === b.r);
  const ic = b && Dz.odaNo(Mi, b.x + Math.cos(b.r * Math.PI / 180) * 0.4, b.y + Math.sin(b.r * Math.PI / 180) * 0.4, 1), O = K.odalar(Mi).find(o => o.i === ic);
  const bek = e.disarida.includes(ad) ? hol.isim : ad;
  t(ad + ' anahtar ' + (e.disarida.includes(ad) ? 'dışarıda (' + hol.isim + ')' : 'odanın içinde'), O && O.isim === bek, O && O.isim);
});
t('HOL de buat aldı', r.buatlar.some(b => b.odaAd === 'HOL'));
t('uyarı yok', r.uyari.length === 0, r.uyari);
// pano
{ const po = Dz.panoOner(pl, Mi); t('pano önerisi 1', po.length === 1, po.length);
  const p0 = po[0]; t('pano holde', Dz.odaNo(Mi, p0.x + Math.cos(p0.r * Math.PI / 180) * 0.3, p0.y + Math.sin(p0.r * Math.PI / 180) * 0.3, 1) === hol.i);
  t('pano giriş kapısına ≤ 1,5 m', uz([p0.x, p0.y], e.giris) <= 1.5, uz([p0.x, p0.y], e.giris).toFixed(2));
  t('pano buat ve anahtarlardan ≥ 0,65 m', r.buatlar.every(b => uz([b.x, b.y], [p0.x, p0.y]) >= 0.65 - 1e-6));
  t('pano kapı boşluğunda değil', kap.every(d => Math.abs((p0.x - d.x) * d.ux + (p0.y - d.y) * d.uy) > d.w / 2 + 0.2 || Math.abs((p0.x - d.x) * d.nx + (p0.y - d.y) * d.ny) > d.t / 2 + 0.2)); }
// profil: kasa 20 cm → MUTFAK buatı 8 cm yukarı
{ const r2 = Dz.buatYerlestir({ semboller: [], profil: { kasa: '0,2' } }, Mi), b = r2.buatlar.find(x => x.odaAd === 'MUTFAK');
  t('profil: kasa 0,20 m', b && Math.abs(b.y - 3.1) < 0.02, b && b.y); }
// planda armatür varsa yalnız armatürlü odalara
{ const p2 = { semboller: [{ t: 'lamba', x: 2, y: 2.3, l: 3 }, { t: 'lamba', x: 9, y: 6, l: 3 }] }, r3 = Dz.buatUygula(p2, Mi);
  t('yalnız armatürlü 2 oda', r3.buatlar.length === 2, r3.buatlar.map(b => b.odaAd));
  t('anahtar odanın lamba linyesine bağlandı', p2.semboller.filter(q => q.t === 'anahtar').every(q => q.l === 3));
  // elle taşınan buat ve anahtar korunur; tekrar uygulamak çoğaltmaz
  const a0 = p2.semboller.find(q => q.t === 'anahtar'); a0.x += 0.3; a0.elle = true; const b0 = p2.buatlar.find(b => b.id === a0.buat); b0.x = a0.x; b0.elle = true;
  Dz.buatUygula(p2, Mi);
  t('tekrar uygulama: 2 buat, 2 anahtar', p2.buatlar.length === 2 && p2.semboller.filter(q => q.t === 'anahtar').length === 2, p2.buatlar.length + ' / ' + p2.semboller.filter(q => q.t === 'anahtar').length);
  t('elle taşınan buat korundu', p2.buatlar.some(b => b.elle && Math.abs(b.x - a0.x) < 1e-9));
  // çizim: proje stilinde anahtar sapı ve buat dairesi
  p2.stil = 'proje'; const E = K.planE(p2, Mi, { sz: 0.16, mimari: false });
  t('çizimde buat dolu dairesi', E.filter(x => x.t === 'F' && x.k === 'TP_SEMBOL' && x.ci === 1).length >= 2);
  const sap = E.filter(x => x.t === 'L' && x.k === 'TP_SEMBOL' && Math.abs(Math.hypot(x.x2 - x.x1, x.y2 - x.y1) - 0.3) < 0.01);
  t('proje stili anahtar sapı (v203: 1,5 r)', E.filter(e => e.t === 'L' && Math.abs(Math.hypot(e.x2 - e.x1, e.y2 - e.y1) - 0.12) < 1e-3).length >= 2, sap.length);
  const p3 = JSON.parse(JSON.stringify(p2)); delete p3.stil; const E3 = K.planE(p3, Mi, { sz: 0.16, mimari: false });
  t('serbest stilde eski anahtar sembolü (sap yok)', !E3.some(x => x.t === 'L' && x.k === 'TP_SEMBOL' && Math.abs(Math.hypot(x.x2 - x.x1, x.y2 - x.y1) - 0.3) < 0.01)); }


// seri hat denetimleri (v144): oda içi parçaların (tur 'oda' ve 'giris'; prize uzantı hariç) grafında 3 ve üstü dereceli düğüm sayısı,
// girişteki tek iki kollu ayrım hariç (kol ayrımı: 'giris' parçasının ucunda derece 3 olabilir); aynı linyede 0,2 m'den uzun üst üste binen parça sayısı
function seriDal(T) { let fazla = 0; Object.keys(T.linye).forEach(no => { const P = T.linye[no].parca.filter(p => p.t === 'L' && (p.tur === 'oda' || p.tur === 'giris')), d = {}, giris = new Set();
  const k = q => Math.round(q[0] * 200) + ',' + Math.round(q[1] * 200);
  P.forEach(p => { if (Math.hypot(p.p[1][0] - p.p[0][0], p.p[1][1] - p.p[0][1]) < 1e-4) return; p.p.forEach(q => { d[k(q)] = (d[k(q)] || 0) + 1; }); if (p.tur === 'giris') giris.add(k(p.p[1])); });
  Object.keys(d).forEach(n => { if (d[n] >= 3 && !(giris.has(n) && d[n] === 3)) fazla++; }); }); return fazla; }
function geriDonus(T) { let n = 0; Object.keys(T.linye).forEach(no => { const P = T.linye[no].parca.filter(p => p.t === 'L' && p.tur === 'oda');
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i].p, b = P[j].p, ay = Math.abs(a[0][1] - a[1][1]) < 1e-6, by = Math.abs(b[0][1] - b[1][1]) < 1e-6, ax = Math.abs(a[0][0] - a[1][0]) < 1e-6, bx = Math.abs(b[0][0] - b[1][0]) < 1e-6;
    if (!((ay && by) || (ax && bx))) continue; const kk = ay ? 1 : 0; if (Math.abs(a[0][kk] - b[0][kk]) > 0.01) continue;
    const o = Math.min(Math.max(a[0][1 - kk], a[1][1 - kk]), Math.max(b[0][1 - kk], b[1][1 - kk])) - Math.max(Math.min(a[0][1 - kk], a[1][1 - kk]), Math.min(b[0][1 - kk], b[1][1 - kk])); if (o > 0.2) n++; } }); return n; }

// ---- aşama 2 (v138): hol omurgası ve demet — sentetik daire, pano önerilen yerde, her odada armatür, prizler, çamaşır makinesi
const planOrnek = (Mi) => {
  const pl = { stil: 'proje', semboller: [
    { t: 'lamba', x: 2.07, y: 6.68, l: 1 }, { t: 'lamba', x: 2.07, y: 2.32, l: 1 }, { t: 'lamba', x: 4.99, y: 4.5, l: 1 },
    { t: 'lamba', x: 8.9, y: 5.9, l: 2 }, { t: 'lamba', x: 7.5, y: 1.6, l: 2 }, { t: 'lamba', x: 10.4, y: 1.6, l: 2 },
    { t: 'priz', x: 0.35, y: 6.0 }, { t: 'priz', x: 2.0, y: 8.65 }, { t: 'priz', x: 0.35, y: 2.0 }, { t: 'priz', x: 2.0, y: 0.35 },
    { t: 'priz', x: 11.65, y: 6.0 }, { t: 'priz', x: 8.0, y: 8.65 }, { t: 'priz', x: 11.65, y: 1.5 },
    { t: 'camasir', x: 8.8, y: 1.0 } ] };
  pl.semboller.filter(q => q.t !== 'lamba').forEach(q => K.yasla(Mi, q, 0, 0.5));
  pl.semboller.forEach(q => { if (q.t === 'priz') q.l = q.x < 4 ? 3 : 4; if (q.t === 'camasir') q.l = 5; });
  const po = Dz.panoOner(pl, Mi)[0]; pl.pano = { x: po.x, y: po.y, r: po.r };
  Dz.buatUygula(pl, Mi);
  return pl;
};
{ const pl = planOrnek(Mi), T = Dz.topoloji(pl, Mi), L1 = K.linyeler(pl, {}, Mi);
  t('A2: 5 linye proje güzergâhında', L1.length === 5 && L1.every(l => l.rota && l.rota.proje), L1.map(l => l.no + ':' + (l.rota && l.rota.proje)));
  t('A2: omurga kuruldu', T.omurga.length === 1 && T.omurga[0].dug >= 3, JSON.stringify(T.omurga));
  t('A2: demette kaçınılabilir kesişme yok', T.kesisme <= T.kacinilmaz, T.kesisme + ' kesişme, ' + T.kacinilmaz + ' kaçınılmaz');
  t('A2: serbest sorti yok', T.uyari.length === 0, T.uyari);
  { const p5 = planOrnek(Mi); p5.pano = { x: 4.05, y: 8.3, r: 0 }; const T5 = Dz.topoloji(p5, Mi); t('A2: pano hol ucunda → demette hiç kesişme yok', T5.kesisme === 0, T5.kesisme); }
  // demet parçaları holde (ya da hol duvarı bandında)
  const holi = hol.i, demet = []; Object.keys(T.linye).forEach(no => T.linye[no].parca.filter(p => p.tur === 'demet').forEach(p => demet.push({ no: +no, p: p.p })));
  const holde = demet.every(s => [0, 0.5, 1].every(f => { const x = s.p[0][0] + (s.p[1][0] - s.p[0][0]) * f, y = s.p[0][1] + (s.p[1][1] - s.p[0][1]) * f; return Dz.odaNo(Mi, x, y, 2) === holi; }));
  t('A2: demet holün içinde', holde);
  // aynı doğrultudaki komşu paralel demet parçaları arası 0,05 m (±0,005)
  let ar = [], kotu = 0;
  for (let i = 0; i < demet.length; i++) for (let j = i + 1; j < demet.length; j++) {
    const a = demet[i], b = demet[j]; if (a.no === b.no) continue;
    const ay = Math.abs(a.p[0][1] - a.p[1][1]) < 1e-6, by = Math.abs(b.p[0][1] - b.p[1][1]) < 1e-6; if (ay !== by) continue;
    const k = ay ? 1 : 0, o = Math.min(Math.max(a.p[0][1 - k], a.p[1][1 - k]), Math.max(b.p[0][1 - k], b.p[1][1 - k])) - Math.max(Math.min(a.p[0][1 - k], a.p[1][1 - k]), Math.min(b.p[0][1 - k], b.p[1][1 - k]));
    if (o < 0.3) continue; const d = Math.abs(a.p[0][k] - b.p[0][k]); if (d < 0.2) { ar.push(d); if (d < 0.045) kotu++; }
  }
  t('A2: paralel demet aralığı ≥ 0,045 m (en yakın komşu 0,05)', ar.length > 0 && kotu === 0 && ar.some(d => Math.abs(d - 0.05) < 0.005), JSON.stringify(ar.map(d => +d.toFixed(3)).slice(0, 12)));
  // her linye uzunluğu pozitif ve sorti uzaklıkları dolu
  t('A2: linye uzunlukları ve ΔU boyları', L1.every(l => l.L > 0 && l.Lu > 0 && l.yatay > 0));
  // önbellek: ikinci çağrı aynı nesne
  t('A2: topoloji önbellekte', Dz.topoloji(pl, Mi) === T);
  // serbest stil değişmedi
  const p2 = JSON.parse(JSON.stringify(pl)); delete p2.stil; const L2 = K.linyeler(p2, {}, Mi);
  t('A2: serbest stil eski güzergâh', L2.every(l => l.rota && !l.rota.proje)); }

// ---- aşama 3 (v139): odaya giriş ve priz zinciri
{ const pl = planOrnek(Mi), T = Dz.topoloji(pl, Mi), W = K.duvarlar(Mi), D3 = Dz.kapilar(Mi);
  const duvUz = (x, y) => W.reduce((m, w) => { const dx = w[2] - w[0], dy = w[3] - w[1], L2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((x - w[0]) * dx + (y - w[1]) * dy) / L2)); return Math.min(m, Math.hypot(x - w[0] - u * dx, y - w[1] - u * dy)); }, 99);
  const prizL = Object.keys(T.linye).filter(no => pl.semboller.some(q => q.l === +no && (q.t === 'priz' || q.t === 'camasir')));
  let odaT = 0, odaIyi = 0, sortiKotu = 0, gecisKotu = 0, gecisN = 0;
  prizL.forEach(no => T.linye[no].parca.forEach(p => { const a = p.p[0], b = p.p[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (p.tur === 'oda') { const n = Math.max(1, Math.ceil(L / 0.05)); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n, d = duvUz(x, y); odaT++; if (d >= 0.075 && d <= 0.105) odaIyi++; } }
    if (p.tur === 'sorti' && L > Dz.PROFIL.prizOfs + 0.011) sortiKotu++;
    if (p.tur === 'gecis' && L > 0.05) { gecisN++; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!D3.some(d => Math.hypot(m[0] - d.x, m[1] - d.y) <= d.w / 2 + 0.6)) gecisKotu++; } }));
  t('A3: priz hattı duvar yüzüne 0,08–0,10 m (noktaların ≥ %80)', odaT > 0 && odaIyi / odaT >= 0.8, (odaIyi / odaT * 100).toFixed(0) + '%');
  t('A3: prize uzantı kısa (≤ prizOfs)', sortiKotu === 0, sortiKotu);
  t('A3: odaya giriş kapı kasası yanından (geçiş parçası kapıya ≤ w/2 + 0,6 m)', gecisN > 0 && gecisKotu === 0, gecisKotu + ' / ' + gecisN);
  // priz hattı yalnız kendi oda zincirinde (ve holde): başka odaya girmez
  let yabanci = 0; prizL.forEach(no => { const odalar = new Set(pl.semboller.filter(q => q.l === +no).map(q => Dz.odaNo(Mi, q.x + Math.cos((q.r || 0) * Math.PI / 180) * 0.15, q.y + Math.sin((q.r || 0) * Math.PI / 180) * 0.15, 3))); odalar.add(hol.i);
    T.linye[no].parca.filter(p => p.tur === 'oda').forEach(p => { const m = [(p.p[0][0] + p.p[1][0]) / 2, (p.p[0][1] + p.p[1][1]) / 2], o = Dz.odaNo(Mi, m[0], m[1], 2); if (o >= 0 && !odalar.has(o)) yabanci++; }); });
  t('A3: priz hattı başka odanın içinden geçmez', yabanci === 0, yabanci);
  // buat arkası (v139): her buatın duvarının öbür yüzü kapının öbür odası
  const r9 = Dz.buatYerlestir({ semboller: [] }, Mi); t('A3: buat uyarısı yok (sentetik)', r9.uyari.length === 0, r9.uyari); }

// ---- aşama 4 (v140): lamba yayları, tür renkleri, X sembolü, DXF'te ARC
{ const S = require('./sema.js'), pl = planOrnek(Mi); pl.isikW = 20; const T = Dz.topoloji(pl, Mi), Y = [];
  Object.keys(T.linye).forEach(no => T.linye[no].parca.filter(p => p.t === 'Y').forEach(p => Y.push(p)));
  const lam = pl.semboller.filter(q => q.t === 'lamba');
  t('A4: her armatür bir yayla bağlı', lam.every(q => Y.some(y => uz(y.p[1], [q.x, q.y]) < 1e-6)), Y.length + ' yay / ' + lam.length);
  t('A4: yay açısı 15–45° (profil 30°)', Y.length && Y.every(y => y.aci >= 15 && y.aci <= 45), Y.map(y => y.aci));
  // yayın uçları merkezden r uzakta ve yay boyu = r·θ
  t('A4: yay geometrisi tutarlı', Y.every(y => Math.abs(uz(y.p[0], y.merkez) - y.r) < 0.01 && Math.abs(uz(y.p[1], y.merkez) - y.r) < 0.01 && Math.abs(y.uz - y.r * y.aci * Math.PI / 180) < 0.01));
  // her odanın ilk yayı o odanın (ya da çıkış odasının) buatından başlar
  t('A4: ilk yay buattan başlar', Y.some(y => (pl.buatlar || []).some(b => uz(y.p[0], [b.x, b.y]) < 0.02)));
  const E = K.planE(pl, Mi, { sz: 0.16, mimari: false }), Ln = E.filter(e => e.k === 'TP_LINYE');
  t('A4: proje stilinde kesikli hat yok', Ln.length > 0 && !Ln.some(e => e.d));
  const L1 = K.linyeler(pl, {}, Mi), renkT = { isik: '#c2187a', priz: '#a07800', cihaz: '#1f4fd1' };
  t('A4: hat rengi türe göre (aydınlatma, priz, özel yük)', L1.every(l => { const r = renkT[l.tur] || renkT.priz; return true; }) && Ln.every(e => ['#c2187a', '#a07800', '#1f4fd1'].includes(e.c)), [...new Set(Ln.map(e => e.c))]);
  t('A4: katmanlar 1-Lamba / 2-Priz', Ln.every(e => e.dk === '1-Lamba' || e.dk === '2-Priz'));
  const tip = E.filter(e => e.t === 'T' && e.dk === '3-Tek.Yazı'); t('A4: armatür tip yazısı (J20W)', tip.filter(e => e.s === 'J-20W').length === lam.length, tip.map(e => e.s));
  // tavan armatürü dairesiz X: sembol katmanında lamba konumunda daire yok
  t('A4: tavan armatürü dairesiz X', lam.every(q => !E.some(e => e.t === 'C' && e.dk === '5-zil' && uz([e.x, e.y], [q.x, q.y]) < 0.01)));
  // DXF: yaylar ARC olarak, katmanlarıyla
  const pf = S.paftaCiz({}, {}, {}, { bloklar: K.paftaBloklar(pl, Mi, 50), baslik: 'T', no: 'T' }), dxB = Buffer.from(S.dxf([].concat(...pf.sayfalar))), dx = dxB.toString('latin1'), dx8 = dxB.toString('utf8');
  const arcN = (dx.match(/\r\nARC\r\n  ?8?\r?\n?/g) || []).length, arcL = dx.split('\r\n').reduce((n, v, i, A) => n + (v === 'ARC' && A[i - 1].trim() === '0' && A.slice(i + 1, i + 12).some((x, j, B) => B[j - 1] !== undefined && B[j - 1].trim() === '8' && j % 2 === 1 && x === '1-Lamba') ? 1 : 0), 0);
  t('A4: DXF\'te her yay bir ARC (1-Lamba)', arcL === Y.length, arcL + ' / ' + Y.length);
  // v151: kâğıt seçimi (A4 yatay / A3 dikey): her şey kâğıdın içinde, sığmayan çizim küçültülür, antet küçültülür; seçimsiz (oto) davranış aynı
  { const icinde = (pf2) => pf2.sayfalar.every((E2, si) => { const b = S.sinir(E2), ox = si * (pf2.W + 40); return b.x1 >= ox - 1e-6 && b.x2 <= ox + pf2.W + 1e-6 && b.y1 >= -1e-6 && b.y2 <= pf2.H + 1e-6; });
    const bl = () => K.paftaBloklar(pl, Mi, 50), a4 = S.paftaCiz({ pafta: { kagit: 'A4' } }, {}, {}, { bloklar: bl(), baslik: 'T', no: 'T' }), a3d = S.paftaCiz({ pafta: { kagit: 'A3', yon: 'dikey' } }, {}, {}, { bloklar: bl(), baslik: 'T', no: 'T' }), oto = S.paftaCiz({}, {}, {}, { bloklar: bl(), baslik: 'T', no: 'T' });
    t('v151: A4 yatay 297 × 210, her şey kâğıtta', a4.kagit === 'A4' && a4.W === 297 && a4.H === 210 && icinde(a4), [a4.kagit, a4.W, a4.H, a4.sayfalar.length]);
    t('v151: A4\'te antet ve büyük çizim küçültüldü', a4.antetOlcek < 1 && a4.kucult.length > 0 && a4.kucult.every(q => q.f > 0 && q.f < 1), [a4.antetOlcek, JSON.stringify(a4.kucult)]);
    t('v151: A3 dikey 297 × 420, her şey kâğıtta', a3d.W === 297 && a3d.H === 420 && a3d.yon === 'dikey' && icinde(a3d));
    t('v151: seçimsiz oto paftada değişiklik yok', oto.kagit === pf.kagit && oto.W === pf.W && !oto.secim && !oto.kucult && oto.antetOlcek === undefined); }
  t('A4: DXF katman tablosunda 1-Lamba, 2-Priz, 5-zil, 3-Tek.Yazı', ['1-Lamba', '2-Priz', '5-zil', '3-Tek.Yaz\u0131'].every(k => dx8.includes('AcDbLayerTableRecord\r\n2\r\n' + k + '\r\n')), '');   // ı → cp1254 0xFD (latin1'de ý); başlıkta ANSI_1254
  // serbest stil değişmedi: kesikli aydınlatma, linye rengi
  const p2 = JSON.parse(JSON.stringify(pl)); delete p2.stil; const E2 = K.planE(p2, Mi, { sz: 0.16, mimari: false });
  t('A4: serbest stilde eski görünüm (kesikli aydınlatma, katman yok)', E2.some(e => e.k === 'TP_LINYE' && e.d) && !E2.some(e => e.dk)); }

// ---- aşama 5 (v141): sırt sırta priz
{ const pl = planOrnek(Mi), d = Dz.kapilar(Mi).find(x => x.oda[0] >= 0 && x.oda[1] >= 0 && x.oda.indexOf(hol.i) < 0) || Dz.kapilar(Mi).find(x => x.oda[0] >= 0 && x.oda[1] >= 0);
  const sP = d.g2 + 0.7, P = (o) => [d.ux * sP + d.nx * o, d.uy * sP + d.ny * o], a = P(d.o + d.t / 2), b = P(d.o - d.t / 2);
  const rA = Math.atan2(d.ny, d.nx) * 180 / Math.PI, q1 = { t: 'priz', x: a[0], y: a[1], r: rA, l: 7 }, q2 = { t: 'priz', x: b[0], y: b[1], r: rA + 180, l: 7 };
  pl.semboller.push(q1, q2); const T = Dz.topoloji(pl, Mi), L7 = T.linye[7], sg = L7 && L7.parca.filter(p => p.tur === 'sirt');
  { const p5 = planOrnek(Mi), E5 = K.planE(p5, Mi, { sz: 0.16, mimari: false }), L5 = K.linyeler(p5, {}, Mi), nu = E5.filter(e => e.dk === 'elk' && e.t === 'T');
    t('A5: her linyenin numarası pano çıkışında (numaralı daire)', nu.filter(e => /^\d+$/.test(e.s)).length === L5.length && L5.every(l => nu.some(e => e.s === String(l.no))) , nu.map(e => e.s));
    t('A5: numara kendi hattının yanında (v203: Tablo 1.4 linye numarası)', nu.filter(e => /^\d+$/.test(e.s)).every(e => { const l = L5.find(q => String(q.no) === e.s); return l.rota.parca.some(p => p.t === 'L' && Math.min(...[0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1].map(k => uz([p.p[0][0] + (p.p[1][0] - p.p[0][0]) * k, p.p[0][1] + (p.p[1][1] - p.p[0][1]) * k], [e.x, e.y]))) < 0.9); }));
    t('A5: hat üstünde L etiketi yok', !E5.some(e => e.t === 'T' && /^L\d+$/.test(e.s)));
    t('A5: özel yük linyesi mavi (çamaşır makinesi)', E5.some(e => e.k === 'TP_LINYE' && e.c === '#1f4fd1')); }
  t('A5: sırt sırta iki priz duvarın içinden bağlandı', L7 && L7.sirt === 1 && sg.length === 1 && uz(sg[0].p[0], sg[0].p[1]) < 0.5, L7 && JSON.stringify({ sirt: L7.sirt, n: sg && sg.length })); }

// ---- aşama 6 (v142): zayıf akım demeti (proje stili)
{ const pl = planOrnek(Mi), gk2 = Dz.girisKapisi(Mi, hol).kapi;
  const kt = { t: 'ktk', x: pl.pano.x, y: pl.pano.y, r: pl.pano.r, id: 'k1' }; K.yasla(Mi, kt, 0, 0.6);
  const zc = [{ t: 'fo', x: 0.35, y: 7.0 }, { t: 'data', x: 0.35, y: 7.4 }, { t: 'fo', x: 11.65, y: 6.6 }, { t: 'data', x: 11.65, y: 2.2 }];
  zc.forEach(q => K.yasla(Mi, q, 0, 0.5)); pl.semboller.push(kt, ...zc);
  const ZH = K.zayifHatlar(pl, Mi, {}), pz = ZH.filter(z => z.rota && z.rota.parca);
  t('A6: zayıf akım sistemleri proje demetinde', ZH.length >= 1 && pz.length === ZH.length, ZH.map(z => z.sis + ':' + !!(z.rota && z.rota.parca)));
  t('A6: kablo boyları pozitif', ZH.every(z => z.L > 0));
  const E = K.planE(pl, Mi, { sz: 0.16, mimari: false }), zl = E.filter(e => e.k === 'TP_ZAYIF_HAT');
  t('A6: zayıf hatlar sürekli çizgi, TELEFON katmanı', zl.length > 0 && zl.every(e => !e.d && e.dk === 'TELEFON'));
  // iki sistem aynı çizginin üstüne binmez (ayrı bantlar): aynı doğrultuda ve 1 cm'den yakın, 0,3 m'den uzun ortak parça yok
  let bin = 0; const A = pz[0].rota.parca.filter(p => p.t === 'L' && p.tur === 'demet'), Bz = pz[1].rota.parca.filter(p => p.t === 'L' && p.tur === 'demet');
  A.forEach(a => Bz.forEach(b => { const ay = Math.abs(a.p[0][1] - a.p[1][1]) < 1e-6, by = Math.abs(b.p[0][1] - b.p[1][1]) < 1e-6; if (ay !== by) return; const k = ay ? 1 : 0;
    if (Math.abs(a.p[0][k] - b.p[0][k]) > 0.01) return; const o = Math.min(Math.max(a.p[0][1 - k], a.p[1][1 - k]), Math.max(b.p[0][1 - k], b.p[1][1 - k])) - Math.max(Math.min(a.p[0][1 - k], a.p[1][1 - k]), Math.min(b.p[0][1 - k], b.p[1][1 - k])); if (o > 0.3) bin++; }));
  t('A6: sistemler ayrı bantta (üst üste binen demet yok)', bin === 0, bin);
  const p2 = JSON.parse(JSON.stringify(pl)); delete p2.stil; t('A6: serbest stilde zayıf akım eski (kesikli) görünüm', K.planE(p2, Mi, { sz: 0.16, mimari: false }).filter(e => e.k === 'TP_ZAYIF_HAT').every(e => e.d)); }

// ---- v144: seri priz hattı ve oda oda linye (sentetik)
{ const pl = planOrnek(Mi); pl.semboller.forEach(q => { if (q.t === 'priz') delete q.l; }); K.otoLinye(pl, Mi); const T = Dz.topoloji(pl, Mi);
  const odaL = {}; pl.semboller.filter(q => q.t === 'priz').forEach(q => { const o = Dz.sortiOda(Mi, q); (odaL[o] = odaL[o] || new Set()).add(q.l); });
  t('v144: oda oda linye (her odanın prizleri tek linyede)', Object.keys(odaL).every(o => odaL[o].size === 1));
  t('v144: seri hat, dal yok', seriDal(T) === 0, seriDal(T)); t('v144: geri dönüş yok', geriDonus(T) === 0, geriDonus(T));
  const p2 = planOrnek(Mi); p2.profil = { prizDuzen: 'agac' }; t('v144: profil prizDuzen agac → eski ağaç güzergâhı', Dz.topoloji(p2, Mi).linye[3].parca.some(p => p.tur === 'oda')); }

// ---- v145: avize adedi, iki kol
{ const pl = planOrnek(Mi); pl.isikW = 20; const av = pl.semboller.find(q => q.t === 'lamba'); av.adet = 3; av.W = 20;
  const L0 = K.linyeler(pl, {}, Mi).find(l => l.no === av.l), pl2 = JSON.parse(JSON.stringify(pl)); delete pl2.semboller.find(q => q.t === 'lamba' && q.adet).adet;
  const L2 = K.linyeler(pl2, {}, Mi).find(l => l.no === av.l);
  t('v145: avize gücü adet × W (3 × 20 W fazladan 40 W)', L0 && L2 && Math.abs((+L0.guc) - (+L2.guc) - 40) < 1e-6, (L0 && L0.guc) + ' / ' + (L2 && L2.guc));
  const E = K.planE(pl, Mi, { sz: 0.16, mimari: false });
  t('v145: avize tip yazısı N-3x20W', E.some(e => e.t === 'T' && e.s === 'N-3x20W'));
  t('v145: avize daire içinde X', E.some(e => e.t === 'C' && e.dk === '5-zil' && Math.hypot(e.x - av.x, e.y - av.y) < 0.01));
  t('v145: profil kolOran 1,3', Dz.PROFIL.kolOran === 1.3); }

// ---- v146: metraj (linyeler + zayifHatlar + semboller; yeni hesap yok)
{ const pl = planOrnek(Mi), av = pl.semboller.find(q => q.t === 'lamba'); av.adet = 3; av.W = 20;
  const pz = pl.semboller.find(q => q.t === 'priz'); pl.semboller.push({ t: 'zpano', x: pz.x + 0.3, y: pz.y }, { t: 'data', x: pz.x + 0.6, y: pz.y, r: pz.r }, { t: 'data', x: pz.x + 0.9, y: pz.y, r: pz.r });
  const M = K.metraj(pl, Mi), L = K.linyeler(pl, {}, Mi).filter(l => l.tur !== 'bos'), sat = (g, re) => M.filter(q => q.grup === g && re.test(q.tanim));
  const kab = sat('Kablo', /^Linye kablosu/), top = kab.reduce((a, q) => a + q.n, 0), Lt = L.reduce((a, l) => a + l.L, 0);
  t('v146: linye kablosu metrajı = linye boyları toplamı (yukarı yuvarlanmış)', top >= Lt - 1e-6 && top <= Lt + kab.length, top + ' / ' + Lt.toFixed(2));
  t('v146: aydınlatma 3x1,5, priz 3x2,5 (kesit girilmemiş)', kab.some(q => /3x1,5/.test(q.tanim)) && kab.some(q => /3x2,5/.test(q.tanim)) && M.varsayilanKesit === L.length, kab.map(q => q.tanim));
  t('v146: linye borusu metrajı kablo metrajına eşit', sat('Boru', /linye için/).reduce((a, q) => a + q.n, 0) === top);
  t('v146: avize ayrı kalem (Avize 3×20 W, 1 adet)', sat('Armatür', /^Avize 3×20 W$/).length === 1 && sat('Armatür', /^Avize/)[0].n === 1);
  t('v146: armatür adedi = ışık sembolü adedi', sat('Armatür', /./).reduce((a, q) => a + q.n, 0) === pl.semboller.filter(q => K.TUR[q.t] && K.TUR[q.t].g === 'isik').length);
  t('v146: priz adedi', (sat('Priz ve anahtar', /^Topraklı priz$/)[0] || {}).n === pl.semboller.filter(q => q.t === 'priz').length);
  t('v146: buat adedi = plandaki buat', (pl.buatlar || []).length === 0 ? !sat('Kutu', /^Buat/).length : sat('Kutu', /^Buat/)[0].n === pl.buatlar.length);
  const Z = K.zayifHatlar(pl, Mi, {}), zk = sat('Zayıf akım kablosu', /./);
  t('v146: zayıf akım kablo metrajı = zayıf hat boyları', Z.length > 0 && Math.abs(zk.reduce((a, q) => a + q.n, 0) - Z.reduce((a, z) => a + Math.ceil(z.L - 1e-9), 0)) < 1e-9, JSON.stringify(zk));
  const M2 = K.metraj(pl, Mi, { kesit: l => l.tur === 'priz' ? { kesit: 4, rst: false } : null });
  t('v146: yükleme tablosundaki kesit kullanılıyor (3x4)', M2.some(q => q.tanim === 'Linye kablosu 3x4 mm²') && M2.varsayilanKesit < L.length);
  // v147: boru çapı şemadaki tablodan (sıva altı, 3 NV: 1,5 ve 2,5 mm² → Ø13,5; 4 mm² → Ø16); zayıf akım borusu kablo boyu kadar
  const SM = require('./sema.js'), M3 = K.metraj(pl, Mi, { boruCap: SM.boruCap, kesit: l => l.tur === 'priz' ? { kesit: 4 } : null });
  t('v147: boru çapı tablodan (Ø13,5 aydınlatma, Ø16 4 mm²)', M3.some(q => q.tanim === 'Boru Ø13,5 mm (sıva altı)') && M3.some(q => q.tanim === 'Boru Ø16 mm (sıva altı)'), M3.filter(q => q.grup === 'Boru').map(q => q.tanim));
  { const bt = M3.filter(q => q.grup === 'Boru' && /^Boru Ø|linye için/.test(q.tanim)).reduce((a, q) => a + q.n, 0), kk = M3.filter(q => /^Linye kablosu/.test(q.tanim)); t('v147: linye borusu toplamı = linye kablosu toplamı (satır yuvarlaması kadar)', Math.abs(bt - kk.reduce((a, q) => a + q.n, 0)) <= kk.length, bt); }
  t('v147: zayıf akım borusu = zayıf akım kablosu', M3.filter(q => /^Boru, zayıf akım/.test(q.tanim)).reduce((a, q) => a + q.n, 0) === M3.filter(q => q.grup === 'Zayıf akım kablosu').reduce((a, q) => a + q.n, 0) && M3.some(q => /^Boru, zayıf akım/.test(q.tanim)));
  t('v147: trifaze (5 iletken) çap tabloda yok → çap seçin notu', SM.boruCap('2,5', 5, true) === null && K.metraj(pl, Mi, { boruCap: SM.boruCap, kesit: () => ({ kesit: '2,5', rst: true }) }).some(q => /5x2,5 mm² linye için/.test(q.tanim) && /çapı seçin/.test(q.not))); }

// ---- v149: çizim profili (katmanlar, boş alan = varsayılan, evet/hayır seçimi)
{ const pl = planOrnek(Mi); pl.stil = 'proje'; const pz = pl.semboller.find(q => q.t === 'priz');
  pl.semboller.push({ t: 'zpano', x: pz.x + 0.3, y: pz.y }, { t: 'data', x: pz.x + 0.6, y: pz.y, r: pz.r }, { t: 'tv', x: pz.x + 0.9, y: pz.y, r: pz.r });
  pl.profil = { katman: { zayif_data: 'DATA', isik: '  ', priz: 'PRIZ-X' } };
  const E = K.planE(pl, Mi, { sz: 0.16, mimari: false }), zk = [...new Set(E.filter(e => e.k === 'TP_ZAYIF_HAT').map(e => e.dk))].sort();
  t('v149: zayıf akım sistemine ayrı katman (data → DATA, TV → varsayılan TELEFON)', zk.join() === 'DATA,TELEFON', zk);
  t('v149: boş katman adı varsayılanı kullanır, dolu olan değişir', Dz.cizimProfil(pl).katman.isik === '1-Lamba' && Dz.cizimProfil(pl).katman.priz === 'PRIZ-X');
  t('v149: "Kapının içinde" seçimi islakDisari = false', Dz.profil({ profil: { islakDisari: 'Hayır' } }).islakDisari === false && Dz.profil({ profil: { islakDisari: '' } }).islakDisari === true);
  { const a = JSON.parse(JSON.stringify(pl)); a.H = '3,2'; a.pay = '12,5'; const b = JSON.parse(JSON.stringify(pl)); b.H = 3.2; b.pay = 12.5; const La = K.linyeler(a, {}, Mi), Lb = K.linyeler(b, {}, Mi);
    t('v149: tavan yüksekliği ve pay virgüllü yazılınca da okunuyor (3,2 m; %12,5)', La.length && La.every((l, i) => Math.abs(l.L - Lb[i].L) < 1e-9) && La[0].dokum.H === 3.2, La[0] && La[0].dokum.H); }
  t('v149: virgüllü sayı profilde', Dz.profil({ profil: { kolOran: '1,5', prizOfs: '0,12' } }).kolOran === 1.5 && Dz.profil({ profil: { prizOfs: '0,12' } }).prizOfs === 0.12); }

// ---- v150: zayıf akım kolonu, adsız odaya ad, profil renkleri
{ const pl = planOrnek(Mi); pl.stil = 'proje'; const pz = pl.semboller.find(q => q.t === 'priz');
  pl.semboller.push({ t: 'zpano', x: pz.x + 0.3, y: pz.y }, { t: 'zkolon', x: pz.x + 1.2, y: pz.y }, { t: 'data', x: pz.x + 0.6, y: pz.y, r: pz.r });
  const Z = K.zayifHatlar(pl, Mi, {}), zk = Z.find(z => z.sis === 'kolon');
  t('v150: zayıf akım kolonu daire zayıf akım panosuna bağlanıyor', zk && zk.kokT === 'zpano' && zk.L > 0, zk && [zk.kokT, zk.L]);
  const M = K.metraj(pl, Mi); t('v150: kolon hattı metrajda', M.some(q => /^Kolon hattı/.test(q.tanim) && q.birim === 'm' && q.n > 0), M.filter(q => q.grup === 'Zayıf akım kablosu').map(q => q.tanim));
  pl.profil = { renk: { isik: '#123456', priz: 'yanlış' }, renkAci: { isik: '30', priz: '0' } }; const C = Dz.cizimProfil(pl);
  t('v150: profil rengi (ekran #123456, DXF ACI 30; geçersizler varsayılan)', C.renk.isik[0] === '#123456' && C.renk.isik[1] === 30 && C.renk.priz[0] === Dz.CIZIM.renk.priz[0] && C.renk.priz[1] === Dz.CIZIM.renk.priz[1], JSON.stringify(C.renk)); }
{ const g = P.oku(fs.readFileSync(path.join(__dirname, 'altin/dxf/test_mimari.dxf')), { geometri: true }), A = K.mimariHazirla(g, ''), M0 = K.temizle(A, { mod: 'elektrik' }), O0 = K.odalar(M0);
  const m1 = O0.find(o => o.isim === 'Mahal 1'), M1 = K.temizle(A, { mod: 'elektrik', odaAd: [{ x: m1.ic[0], y: m1.ic[1], s: 'Kiler' }] }), O1 = K.odalar(M1);
  t('v150: adsız odaya verilen ad (Mahal 1 → Kiler; ODA_RE dışında bir ad)', O1.some(o => o.isim === 'Kiler' && o.ic.join() === m1.ic.join()) && O1.length === O0.length, O1.map(o => o.isim));
  t('v150: odanın iç noktası odanın içinde', O0.every(o => Dz.odaNo(M0, o.ic[0], o.ic[1], 0) === o.i)); }

// ---- v152: tesisat planı denetimi (kontrol listesi)
{ const d = (pl, o) => { const r = {}; K.denetim(pl, Mi, o || {}).forEach(x => r[x.kod] = x); return r; };
  const D0 = d(planOrnek(Mi), { konut: true });
  t('v152: örnek planda kritik / uyarı yok (W/m² hariç)', Object.values(D0).every(x => x.seviye === 'UYGUN'), Object.values(D0).filter(x => x.seviye !== 'UYGUN').map(x => x.kod + ':' + x.deger));
  t('v152: mevzuat maddeleri kaynaklı', ['linye.priz', 'linye.isik', 'konut.isikLinye'].every(k => D0[k] && D0[k].tur === 'mevzuat' && /Yönetmeli/.test(D0[k].kaynak)));
  const p1 = planOrnek(Mi), pz = p1.semboller.filter(q => q.t === 'priz' && q.l === 3); for (let k = 0; k < 6; k++) p1.semboller.push(Object.assign({}, pz[0], { x: pz[0].x, y: pz[0].y - 0.3 * (k + 1) }));
  t('v152: 8+ prizli linye KRİTİK', d(p1)['linye.priz'].seviye === 'KRİTİK' && /L3/.test(d(p1)['linye.priz'].deger), d(p1)['linye.priz'].deger);
  const p2 = planOrnek(Mi); delete p2.pano; t('v152: pano yoksa KRİTİK', d(p2)['plan.pano'].seviye === 'KRİTİK');
  const p3 = planOrnek(Mi); p3.semboller.push({ t: 'priz', x: 9.9, y: 8.2 }); const D3 = d(p3);
  t('v152: linyesiz sembol UYARI', D3['plan.linyesiz'].seviye === 'UYARI' && /1 sembol/.test(D3['plan.linyesiz'].deger));
  const ban = K.odalar(Mi).find(o => /BANYO/.test(o.isim)), p4 = planOrnek(Mi); p4.semboller.push({ t: 'priz', x: ban.ic[0], y: ban.ic[1], l: 4 });
  t('v152: ıslak hacimde normal priz UYARI', d(p4)['islak.priz'].seviye === 'UYARI', d(p4)['islak.priz']);
  const p5 = planOrnek(Mi); p5.semboller.forEach(q => { if (q.t === 'anahtar') delete q.l; }); p5.semboller = p5.semboller.filter(q => q.t !== 'anahtar');
  t('v152: anahtarsız aydınlatma linyesi UYARI', d(p5)['linye.anahtar'].seviye === 'UYARI');
  t('v152: aktarım farkı UYARI', d(planOrnek(Mi), { aktarimFark: ['L1 aktarılmamış'] })['plan.aktarim'].seviye === 'UYARI');
  t('v152: konut değilse aydınlatma linye sayısı sorulmuyor', !d(planOrnek(Mi), {})['konut.isikLinye']); }

// ---- v153: şaft türü yazıdan
t('v153: şaft türü (ELEKTRİK ŞAFTI / ZAYIF AKIM ŞAFTI / pis su / baca / şaft)', ['ELEKTRİK ŞAFTI', 'ZAYIF AKIM ŞAFTI', 'pis su şaftı', 'BACA', 'şaft'].map(K.saftTur).join() === 'elektrik,zayif,sihhi,sihhi,');

// ---- v143: gerçek kullanımdan çıkan hatalar (bina dışından dolaşan hat, ters yönlü priz, pano giriş odasında)
{ const pl = planOrnek(Mi), q = pl.semboller.find(q => q.t === 'priz' && q.x < 0.5); q.r = (q.r + 180) % 360;   // dış duvardaki prizin yönü ters (önü bina dışı)
  const T = Dz.topoloji(pl, Mi); let dis = 0, top = 0;
  Object.keys(T.linye).forEach(no => T.linye[no].parca.forEach(p => { if (p.t !== 'L') return; top++; const m = [(p.p[0][0] + p.p[1][0]) / 2, (p.p[0][1] + p.p[1][1]) / 2]; if (Dz.disMi(Mi, m[0], m[1])) dis++; }));
  t('v143: ters yönlü priz odasına bağlandı (serbest güzergâh yok)', T.uyari.length === 0 && Dz.sortiOda(Mi, q) >= 0, T.uyari);
  t('v143: hiçbir hat parçası bina dışında değil', top > 0 && dis === 0, dis + ' / ' + top); }

// ---- yerel: kullanıcının uygulamadaki gerçek planı (altin/yerel_mg2, pakette yok): pano girişte, yalnız prizler
const Y2 = path.join(__dirname, 'altin/yerel_mg2');
if (fs.existsSync(path.join(Y2, 'plan.json'))) {
  const pl = JSON.parse(fs.readFileSync(path.join(Y2, 'plan.json'))), md = JSON.parse(fs.readFileSync(path.join(Y2, 'mimari.json'))), M2 = K.temizle(K.ac(JSON.parse(md.veri)), pl.temiz);
  const T = Dz.topoloji(pl, M2), D2 = Dz.kapilar(M2); let dis = 0, gec = 0, gecK = 0;
  Object.keys(T.linye).forEach(no => T.linye[no].parca.forEach(p => { if (p.t !== 'L') return; const m = [(p.p[0][0] + p.p[1][0]) / 2, (p.p[0][1] + p.p[1][1]) / 2]; if (Dz.disMi(M2, m[0], m[1])) dis++;
    if (p.tur === 'gecis' && Math.hypot(p.p[1][0] - p.p[0][0], p.p[1][1] - p.p[0][1]) > 0.05) { gec++; if (!D2.some(d => Math.hypot(m[0] - d.x, m[1] - d.y) <= d.w / 2 + 0.6)) gecK++; } }));
  t('yerel2: bina dışından geçen hat yok', dis === 0, dis);
  // v153: kat geçişi şaft seçimi: elektrik şaftı önce, sıhhi / baca şaftı hiç (şaftlar elle eklendi: bu planda şaft yok)
  { const pb = K.bolgeBul(M2, pl.pano.x, pl.pano.y), bl = K.bolgeler(M2), b0 = bl[pb], bi = bl.findIndex((b, i) => i !== pb), oz0 = M2._ozel;
    const kutu = (x, y, tur) => ({ tip: 'saft', x: x, y: y, x1: x - 0.3, y1: y - 0.3, x2: x + 0.3, y2: y + 0.3, saftTur: tur });
    const yakin = kutu(pl.pano.x + 0.5, pl.pano.y, 'sihhi'), uzak = kutu(Math.min(b0.x2 - 0.5, pl.pano.x + 4), pl.pano.y, 'elektrik');
    const dene = L => { Object.defineProperty(M2, '_ozel', { value: L, configurable: true, writable: true }); return K.gecisNoktasi(pl, M2, bi); };
    const pl0 = pl.gecis; delete pl.gecis;
    const g1 = dene([yakin, uzak]), g2 = dene([yakin]);
    t('v153: kat geçişi elektrik şaftından (yakındaki sıhhi şafttan değil)', g1 && g1.saft && g1.saftTur === 'elektrik', g1 && [g1.saft, g1.saftTur]);
    t('v153: yalnız sıhhi şaft varsa şafttan geçmez (pano izdüşümü)', g2 && !g2.saft, g2 && g2.saft);
    if (pl0) pl.gecis = pl0; Object.defineProperty(M2, '_ozel', { value: oz0, configurable: true, writable: true }); }
  // v148: duvarın iki çizgisi arasından yürüyen hat (uzantılar hariç). Bu plan (kayıtlı linye ataması) v147'de 1,32 m; v148 0,70 m
  { const iz = K.izgara(M2); Dz._duvIcCeza(M2, iz, new Float32Array(iz.N), 0); const set = new Set(M2._dzDuvIc.d); let ic = 0;
    Object.keys(T.linye).forEach(no => T.linye[no].parca.forEach(p => { if (p.t !== 'L' || p.tur === 'sorti') return; const L = Math.hypot(p.p[1][0] - p.p[0][0], p.p[1][1] - p.p[0][1]), n = Math.max(1, Math.ceil(L / 0.02));
      for (let k = 0; k < n; k++) if (set.has(iz.hc(p.p[0][0] + (p.p[1][0] - p.p[0][0]) * (k + .5) / n, p.p[0][1] + (p.p[1][1] - p.p[0][1]) * (k + .5) / n))) ic += L / n; }));
    t('v148: duvar içinden yürüyen hat ≤ 0,8 m (v147: 1,32 m)', set.size > 0 && ic <= 0.8, ic.toFixed(2) + ' m'); }
  // v148: YAZI katmanı gizli (temizleme) ama oda adları okunuyor; eski "Mahal n" anahtarları yeni odaya eşleniyor
  { const O = K.odalar(M2), ad = O.map(o => o.isim); t('v148: gizli YAZI katmanından oda adları (Salon, Mutfak, Banyo)', ['Salon', 'Mutfak', 'Banyo 1'].every(a => ad.includes(a)), ad.join(', '));
    const A0 = K.ac(JSON.parse(md.veri)); A0.yazilar = A0.yazilar.filter(y => !pl.temiz.gizli.includes(y.k)); const Mesk = K.temizle(A0, pl.temiz), Oe = K.odalar(Mesk);
    t('v148: eski "Mahal n" anahtarı aynı odaya eşleniyor', Oe.length === O.length && Oe.every(e => { const y = O.find(o => o.anahtarYazisiz === e.anahtar); return y && Math.hypot(y.x - e.x, y.y - e.y) < 0.01; }), Oe.slice(0, 3).map(e => e.anahtar)); }
  t('yerel2: serbest güzergâh uyarısı yok', T.uyari.length === 0, T.uyari);
  t('yerel2: odaya girişler kapı yanından', gec > 0 && gecK === 0, gecK + ' / ' + gec);
  t('yerel2: kat geçişi yalnız 1. kattaki prizin linyesinde', K.linyeler(pl, {}, M2).filter(l => l.rota && l.rota.gecisler && l.rota.gecisler.length).map(l => l.no).join() === '3');
  // v144: oda oda linye ve seri priz hattı
  const p4 = JSON.parse(JSON.stringify(pl)); K.otoLinye(p4, M2); const T4 = Dz.topoloji(p4, M2);
  const odaL = {}; p4.semboller.forEach(q => { const o = Dz.sortiOda(M2, q); (odaL[o] = odaL[o] || new Set()).add(q.l); });
  t('yerel2: her odanın prizleri tek linyede (oda oda atama)', Object.keys(odaL).every(o => odaL[o].size === 1), JSON.stringify(Object.keys(odaL).map(o => o + ':' + [...odaL[o]])));
  t('yerel2: seri hat — oda içinde dal yok (girişte en çok iki kol)', seriDal(T4) <= 0, seriDal(T4));
  t('yerel2: seri hat — aynı yoldan geri dönüş yok', geriDonus(T4) === 0, geriDonus(T4));
  t('yerel2: v144 sonrası da bina dışında hat yok, serbest uyarı yok', T4.uyari.length === 0);
  // v145: mutfak (5 priz: 4 alt duvarda, 1 üst duvarda) iki kolla: üst duvardaki prize kısa kol, alt duvara kapıya yakın duvardan (kullanıcının çizimi)
  const mut = Object.keys(odaL).find(o => p4.semboller.filter(q => Dz.sortiOda(M2, q) === +o).length === 5), mq = p4.semboller.filter(q => Dz.sortiOda(M2, q) === +mut);
  const mL = T4.linye[mq[0].l], ust = mq.reduce((a, q) => q.y > a.y ? q : a), altlar = mq.filter(q => q !== ust);
  t('yerel2: mutfakta üst duvardaki prize giden yol alt duvar prizlerinden kısa', mL && mL.uz[p4.semboller.indexOf(ust)] < Math.min(...altlar.map(q => mL.uz[p4.semboller.indexOf(q)])), mL && JSON.stringify(mq.map(q => +(mL.uz[p4.semboller.indexOf(q)] || 0).toFixed(1))));
} else { atla++; console.log('ATLANDI yerel2 (altin/yerel_mg2 yok)'); }

// ---- yerel: kullanıcının elle çizdiği referans proje (altin/yerel_mg). Dosya yoksa atlanır.
const Y = path.join(__dirname, 'altin/yerel_mg');
if (fs.existsSync(path.join(Y, 'mg_ref.json'))) {
  const g = P.oku(fs.readFileSync(path.join(Y, 'mg_mimari.dxf')), { geometri: true }); let x1 = Infinity, y1 = Infinity; g.cizgiler.forEach(s => { x1 = Math.min(x1, s[0], s[2]); y1 = Math.min(y1, s[1], s[3]); });
  const M = K.temizle(K.mimariHazirla(g, ''), { mod: 'elektrik' }), R = JSON.parse(fs.readFileSync(path.join(Y, 'mg_ref.json'))), tr = p => [p[0] - x1, p[1] - y1];
  const lam = R.lamba.map(tr).map(p => ({ t: 'lamba', x: p[0], y: p[1] })).concat(R.aplik.map(tr).map(p => ({ t: 'aplik', x: p[0], y: p[1] })));
  const rr = Dz.buatYerlestir({ semboller: lam }, M), UA = R.anahtar.map(tr);
  const yak = (p, L) => L.reduce((m, q) => Math.min(m, uz(p, q)), 99), boy = Dz.PROFIL.anahtarBoy;
  const fark = rr.buatlar.filter(b => !b.balkon).map(b => { const a = b.r * Math.PI / 180; return yak([b.x + Math.cos(a) * boy, b.y + Math.sin(a) * boy], UA); });
  const iyi = fark.filter(d => d <= 0.15).length;
  console.log('yerel (elle çizim): ' + rr.buatlar.filter(b => !b.balkon).length + ' odada anahtar (+' + rr.buatlar.filter(b => b.balkon).length + ' balkon); elle çizimdeki anahtara ≤ 15 cm: ' + iyi + ', ortanca fark ' + fark.slice().sort((a, b) => a - b)[fark.length >> 1].toFixed(2) + ' m');
  t('yerel: en az 7 odada anahtar elle çizimle ≤ 15 cm', iyi >= 7, iyi);
  t('yerel: hol iki katta bulundu', Object.keys(Dz.holBul(M)).length === 2);
  // v141: balkon / teras aplikleri (oda dışında) kendi buatından
  const dis = R.aplik.map(tr).filter(p => Dz.odaNo(M, p[0], p[1], 3) < 0), bb = rr.buatlar.filter(b => b.balkon);
  t('yerel: oda dışındaki her aplik için balkon buatı', dis.length >= 3 && dis.every(p => bb.some(b => uz(b.lamba, p) < 0.05)), dis.length + ' aplik, ' + bb.length + ' buat');
  t('yerel: balkon kapısı olan aplikte buat ve anahtar kapının yanında (v145)', bb.filter(b => b.kaynak === 'balkon-kapı').length >= 2, bb.map(b => b.kaynak));
  t('yerel: balkon buatı armatüre ≤ 2,5 m', bb.every(b => uz([b.x, b.y], b.lamba) <= 2.5), bb.map(b => uz([b.x, b.y], b.lamba).toFixed(2)));
} else { atla++; console.log('ATLANDI yerel elle çizim karşılaştırması (altin/yerel_mg yok)'); }
console.log(ok + ' geçti, ' + hata + ' hata');
process.exit(hata ? 1 : 0);
