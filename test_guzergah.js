process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
// Güzergâh testleri (kat.js linyeRota / linyeler / linyeAlternatif): duvar, kapı, pencere, merdiven, kolon, dönüş, paralel linyeler,
// elle noktalar, alternatif, uzunluk dökümü ve elektriksel veri. Çizim: altin/dxf/sentetik_cift_cm.dxf (bilinen geometri, cm).
const fs = require('fs'), path = require('path'), K = require('./kat.js'), P = require('./plan.js');
let ok = 0, hata = 0;
const t = (ad, k, ek) => { if (k) ok++; else { hata++; console.log('HATA', ad, ek == null ? '' : ek); } };
const yakin = (a, b, tol) => Math.abs(a - b) <= tol;
const M = K.mimariHazirla(P.oku(fs.readFileSync(path.join(__dirname, 'altin/dxf/sentetik_cift_cm.dxf')), { geometri: true }), '');
const T = K.temizle(M, { mod: 'elektrik', duvar: true, aciklik: true }), iz = K.izgara(T), an = K.analiz(T);
// Not: sentetik çizimde ölçü çizgileri y = −0,6'da: çizim 0,6 m yukarı kayar (dış duvar y = 0,6 … 9,6).
const oy = -Math.min(...[0]) + 0.6;
let sayac = 0; const plan = (o) => Object.assign({ id: 'g' + (++sayac), H: 2.8, pay: 0 }, o);
const hucreler = (l) => l.rota.hucre;
const icinde = (c, k, pay = 0) => { const p = iz.xy(c); return p[0] > k.x1 + pay && p[0] < k.x2 - pay && p[1] > k.y1 + pay && p[1] < k.y2 - pay; };

// 1) duvardan geçmez, kapıdan geçer
{ // YATAK ODASI (sol alt) → SALON (sağ alt): aradaki duvarda kapı x = 6, y = 2,0–2,9 (+0,6)
  const pl = plan({ pano: { x: 3, y: 2.5 + oy }, semboller: [{ t: 'priz', x: 9, y: 2.5 + oy, l: 1 }] }), l = K.linyeler(pl, {}, T)[0];
  t('duvar hücresinden geçmez', hucreler(l).every(c => !iz.duv[c]), hucreler(l).filter(c => iz.duv[c]).length);
  const kapi = an.bosluk.filter(b => b.tip === 'kapi' && Math.abs(b.x - 6) < 0.2 && b.y > 2 + oy && b.y < 3 + oy)[0];
  t('kapı tanındı', !!kapi);
  if (kapi) t('kapı açıklığından geçer', hucreler(l).some(c => { const p = iz.xy(c); return Math.abs(p[0] - 6) < 0.2 && Math.abs(p[1] - kapi.y) < kapi.w / 2; }));
}
// 2) pencereden geçmez: pencere hücreleri duvar sayılır
{ const pen = an.bosluk.filter(b => b.tip === 'pencere');
  t('pencere hücreleri kapalı', pen.every(b => { const c = iz.hc(b.x, b.y); return c >= 0 && iz.duv[c] === 1; }));
  // dış duvara yakın iki priz: aralarındaki pencere, güzergâhın dışarı çıkıp pencereden girmesine izin vermez
  const pl = plan({ pano: { x: 1.5, y: 0.35 + oy, r: 90 }, semboller: [{ t: 'priz', x: 3.8, y: 0.35 + oy, r: 90, l: 1 }] }), l = K.linyeler(pl, {}, T)[0];
  t('güzergâh bina içinde kalır', hucreler(l).every(c => { const p = iz.xy(c); return p[1] > 0.2 + oy && p[0] > 0.2 && p[0] < 11.8; }));
}
// 3) merdiven, asansör ve şaft engel; kolon duvar gibi
{ const oz = T._ozel, mer = oz.find(o => o.tip === 'merdiven'), asn = oz.find(o => o.tip === 'asansor'), kol = oz.filter(o => o.tip === 'kolon');
  t('özel elemanlar ızgarada', !!iz.engel && !!mer && !!asn && kol.length === 3);
  // SALON içinde merdivenin iki yanı: kısa yol merdivenin içinden geçerdi
  const pl = plan({ pano: { x: 9.9, y: 2.0 + oy }, semboller: [{ t: 'priz', x: 11.7, y: 2.0 + oy, r: 180, l: 1 }] }), l = K.linyeler(pl, {}, T)[0];
  t('merdivenin içinden geçmez', hucreler(l).every(c => !icinde(c, mer, 0.1)), hucreler(l).filter(c => icinde(c, mer, 0.1)).length);
  const pl2 = plan({ pano: { x: 6.3, y: 1.3 + oy }, semboller: [{ t: 'priz', x: 8.3, y: 1.3 + oy, l: 1 }] }), l2 = K.linyeler(pl2, {}, T)[0];
  t('asansörün içinden geçmez', hucreler(l2).every(c => !icinde(c, asn, 0.1)));
  t('kolon hücreleri duvar', kol.every(k => iz.duv[iz.hc((k.x1 + k.x2) / 2, (k.y1 + k.y2) / 2)] === 1));
}
// 4) dönüş: "az" seçeneği dönüş sayısını artırmaz
{ const s = [{ t: 'priz', x: 2, y: 0.35 + oy, r: 90, l: 1 }, { t: 'priz', x: 5, y: 3.5 + oy, l: 1 }, { t: 'priz', x: 8, y: 4.7 + oy, r: 270, l: 1 }];
  const a = K.linyeler(plan({ pano: { x: 1, y: 1 + oy }, semboller: s }), {}, T)[0], b = K.linyeler(plan({ pano: { x: 1, y: 1 + oy }, semboller: s, donus: 'az' }), {}, T)[0];
  t('az dönüş ≤ normal', b.rota.donus <= a.rota.donus, a.rota.donus + ' / ' + b.rota.donus);
  const c = K.linyeler(plan({ pano: { x: 1, y: 1 + oy }, semboller: s, donus: 'serbest' }), {}, T)[0];
  t('serbest dönüş kısa ya da eşit (±2 hücre)', c.yatay <= a.yatay + 2 * iz.res + 1e-9, a.yatay + ' / ' + c.yatay); }
// 5) paralel linyeler: ayrış < serbest < takip (ortak hücre oranı)
{ const s = [{ t: 'priz', x: 4, y: 8.9 + oy, r: 270, l: 1 }, { t: 'priz', x: 4.5, y: 8.9 + oy, r: 270, l: 2 }, { t: 'priz', x: 5, y: 8.9 + oy, r: 270, l: 3 }];
  const ortak = (o) => { const L = K.linyeler(plan({ pano: { x: 1, y: 1 + oy }, semboller: s, ortusme: o }), {}, T), A = new Set(L[0].rota.hucre); let e = 0, n = 0; L.slice(1).forEach(l => l.rota.hucre.forEach(c => { n++; if (A.has(c)) e++; })); return e / n; };
  const ay = ortak(''), se = ortak('Hayır'), ta = ortak('Takip');
  t('ayrış ≤ serbest', ay <= se + 1e-9, ay.toFixed(2) + ' / ' + se.toFixed(2)); t('takip ≥ serbest', ta >= se - 1e-9, ta.toFixed(2) + ' / ' + se.toFixed(2)); }
// 6) elle noktalar: güzergâh noktadan geçer; yoksa yok sayılır
{ const w = [0.6, 8.4 + oy], pl = plan({ pano: { x: 1, y: 1 + oy }, semboller: [{ t: 'priz', x: 5, y: 3.5 + oy, l: 1 }], rotaNokta: { 1: [w] } }), l = K.linyeler(pl, {}, T)[0];
  t('elle noktadan geçer', l.rota.hucre.some(c => { const p = iz.xy(c); return Math.hypot(p[0] - w[0], p[1] - w[1]) < 2 * iz.res; }));
  t('elle nokta uzunluğu artırır', l.yatay > K.linyeler(plan({ pano: { x: 1, y: 1 + oy }, semboller: pl.semboller }), {}, T)[0].yatay); }
// 7) alternatif: farklı, deterministik; seçildiğinde aynı güzergâh
{ const s = [{ t: 'priz', x: 2, y: 0.35 + oy, r: 90, l: 1 }, { t: 'priz', x: 5, y: 3.5 + oy, l: 1 }, { t: 'priz', x: 8, y: 4.7 + oy, r: 270, l: 1 }];
  const pl = plan({ pano: { x: 1, y: 1 + oy }, semboller: s }), a1 = K.linyeAlternatif(pl, T, 1), a2 = K.linyeAlternatif(plan({ pano: { x: 1, y: 1 + oy }, semboller: s }), T, 1);
  t('alternatif farklı', a1.ortak < 0.85, a1.ortak); t('alternatif deterministik', a1.yatay === a2.yatay);
  const ls = K.linyeler(plan({ pano: { x: 1, y: 1 + oy }, semboller: s, rotaAlt: { 1: 1 } }), {}, T)[0];
  t('seçilen alternatif kullanılır', ls.rota.alternatifSecili && yakin(ls.yatay, a1.yatay, 1e-9)); }
// 8) uzunluk: düz duvar boyunca bilinen mesafe ve iniş/çıkışlar (el hesabı)
{ // SALON üst duvarı (eksen y = 5,0, iç yüz 4,95; +0,6): pano ve priz duvar üzerinde, aralarında 3,5 m; kablo duvardan 10 cm içeride gider
  const pl = plan({ pano: { x: 6.3, y: 4.95 + oy, r: 270 }, semboller: [{ t: 'priz', x: 9.8, y: 4.95 + oy, r: 270, l: 1 }], pay: 10 }), l = K.linyeler(pl, {}, T)[0], d = l.dokum;
  t('yatay ≈ 3,5 m (+ bant iniş/çıkışları, ±2 hücre)', yakin(d.yatay, 3.5, 2 * iz.res + 0.05), d.yatay + ' ' + JSON.stringify(l.rota.yollar));
  t('bağlantı = iki sembolün güzergâha uzaklığı', yakin(d.baglanti, 2 * 0.25, 0.15), d.baglanti);
  t('pano çıkışı = H − 1,6', yakin(d.panoCikis, 2.8 - 1.6, 1e-9)); t('priz inişi = H − 0,4', yakin(d.inisler, 2.8 - 0.4, 1e-9));
  t('toplam = (yatay + bağlantı + düşey) × 1,1', yakin(l.L, (d.yatay + d.baglanti + d.panoCikis + d.inisler + d.katGecisi) * 1.1, 1e-9));
  t('ΔU boyu ≤ toplam', l.Lu <= l.L + 1e-9);
  const h = K.hatlar(pl, {}, T)[0]; t('yükleme satırı mesafesi = ⌈ΔU boyu⌉', +h.mesafe === Math.ceil(l.Lu)); t('satır linye no taşır', h.planLinye === 1);
  // ara sortide gidiş-dönüş: aynı linyede iki priz, ilki ara düğüm → ilk prizin inişi iki kez
  const pl2 = plan({ pano: { x: 6.3, y: 4.95 + oy, r: 270 }, semboller: [{ t: 'priz', x: 7.8, y: 4.95 + oy, r: 270, l: 1 }, { t: 'priz', x: 9.8, y: 4.95 + oy, r: 270, l: 1 }] }), l2 = K.linyeler(pl2, {}, T)[0];
  t('iniş toplamı 2 ya da 3 iniş', [2, 3].some(k => yakin(l2.dokum.inisler, k * 2.4, 1e-9)), l2.dokum.inisler); }
// 9) tavandan düz aydınlatma daha kısa
{ const s = [{ t: 'lamba', x: 2, y: 2 + oy, l: 1 }, { t: 'lamba', x: 4.5, y: 3.5 + oy, l: 1 }, { t: 'lamba', x: 2.5, y: 6.5 + oy, l: 1 }];
  const a = K.linyeler(plan({ pano: { x: 1, y: 1 + oy }, semboller: s }), {}, T)[0], b = K.linyeler(plan({ pano: { x: 1, y: 1 + oy }, semboller: s, isikTavan: '1' }), {}, T)[0];
  t('tavandan düz ≤ duvar boyu', b.yatay <= a.yatay, a.yatay + ' / ' + b.yatay); }
// 10) kat geçişi: iki katlı çizimde düşey uzunluk kat yüksekliği × kat farkı (kat_mimari.dxf tek kat: bölge yoksa ek 0)
{ const pl = plan({ pano: { x: 1, y: 1 + oy }, semboller: [{ t: 'priz', x: 5, y: 3.5 + oy, l: 1 }] }), l = K.linyeler(pl, {}, T)[0]; t('tek katta kat geçişi 0', l.dokum.katGecisi === 0); }
// 11) önbellek: aynı plan iki kez → aynı sonuç; sembol taşınınca yeniden hesaplanır (eski sonuç dönmez)
{ const pl = plan({ pano: { x: 1, y: 1 + oy }, semboller: [{ t: 'priz', x: 5, y: 3.5 + oy, l: 1 }] }), a = K.linyeler(pl, {}, T)[0].yatay, b = K.linyeler(pl, {}, T)[0].yatay;
  pl.semboller[0].x = 3; const c = K.linyeler(pl, {}, T)[0].yatay; t('önbellek tutarlı', a === b); t('değişiklikte yeniden hesap', c !== a, a + ' / ' + c); }
console.log(ok + ' geçti, ' + hata + ' hata');
process.exitCode = hata ? 1 : 0;
