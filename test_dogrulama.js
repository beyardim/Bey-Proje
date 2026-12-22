process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
// Hesap doğrulama: calc.js sonuçları, formülün KAĞIT/ELLE çözümüyle karşılaştırılır.
// Beklenen değerler testte hesap makinesi mantığıyla yazılmıştır (calc.js'ten okunmaz).
const H = require('./calc.js');
let ok = 0, kotu = 0;
function yakin(ad, bulunan, beklenen, tolYuzde) {
  const hata = Math.abs(bulunan - beklenen) / Math.max(Math.abs(beklenen), 1e-12) * 100;
  if (hata <= (tolYuzde == null ? 0.05 : tolYuzde)) { ok++; } else { kotu++; console.log('  HATA', ad, 'bulunan', bulunan, 'beklenen', beklenen, '(%' + hata.toFixed(3) + ')'); }
}
function dogru(ad, kosul, ek) { if (kosul) ok++; else { kotu++; console.log('  HATA', ad, ek || ''); } }
const L = (a, adet, guc, sig, faz) => ({ aciklama: a, adet, guc, sigorta: sig, faz: faz || '' });
const temel = () => ({ ad: 'T', tur: 'Yeni abonelik', aboneler: [{ ad: 'NT-1', durum: 'Yeni', cins: 'KONUT', hatlar: [L('Priz', 6, 1800, 16)] }] });

// 1) Yıldırımdan korunma (TS IEC 61024-1-1 risk yöntemi): L=20, W=12, H=18, Td=40
{ const p = temel(); p.yildirim = { L: 20, W: 12, H: 18, Td: 40 }; const y = H.hesapla(p).yildirim;
  const Ng = 0.04 * Math.pow(40, 1.25), Ae = 20 * 12 + 6 * 18 * 32 + 9 * Math.PI * 18 * 18, Nd = Ng * Ae * 0.5e-6, Nc = 5.5e-3 / 1, E = 1 - Nc / Nd;
  yakin('Yıldırım Ng', y.Ng, 4.0238); yakin('Yıldırım Ae', y.Ae, Ae); yakin('Yıldırım Nd', y.Nd, Nd); yakin('Yıldırım Nc', y.Nc, Nc); yakin('Yıldırım E', y.E, E);
  dogru('Yıldırım gerekli', y.gerekli === true); dogru('Yıldırım seviye IV (E<0,80)', y.seviye === 'IV', y.seviye);
  // küçük bina: paratoner gerekmez
  const q = temel(); q.yildirim = { L: 8, W: 6, H: 6, Td: 20 }; dogru('Küçük binada paratoner gerekmez', H.hesapla(q).yildirim.gerekli === false); }

// 2) Aydınlatma, lümen yöntemi: 6x4 m, H=3 → h=2,5 · E=500 lx · Φ=3300 lm · η=0,6 · d=1,25 (varsayılan)
{ const p = temel(); p.aydinlatma = [{ mahal: 'Ofis', a: 6, b: 4, H: 3, E: 500, phi: 3300, W: 36, eta: 0.6 }]; const a = H.hesapla(p).aydin.satirlar[0];
  yakin('Aydınlatma A', a.A, 24); yakin('Aydınlatma h', a.h, 2.5); yakin('Aydınlatma k', a.k, 24 / (2.5 * 10));
  dogru('Aydınlatma n = ⌈1,25·500·24/(3300·0,6)⌉ = ⌈7,58⌉ = 8', a.n === 8, a.n); yakin('Aydınlatma P', a.P, 8 * 36); }

// 3) Kompanzasyon: konut dışı abone 30 kW (eşik 9 kW), cosφ 0,80 → 0,99
{ const p = temel(); p.aboneler.push({ ad: 'DK-1', durum: 'Yeni', cins: 'DÜKKAN', hatlar: [L('Motor', 1, 30000, 63, 'RST')] }); const k = H.hesapla(p).komp;
  const dt = Math.tan(Math.acos(0.8)) - Math.tan(Math.acos(0.99)), Qc = 30000 * dt / 1000;
  dogru('Kompanzasyon gerekli (30 kW > 9 kW)', k.gerekli === true); yakin('Kompanzasyon Qc (kVAr)', k.Qc, Qc, 0.1);
  dogru('Kademe toplamı ≥ Qc', k.Qk >= k.Qc - 1e-9); dogru('Kademe fazlalığı < 5 kVAr', k.Qk - k.Qc < 5, k.Qk - k.Qc);
  yakin('Kademelerin toplamı = Qk', k.kademeler.reduce((a, b) => a + b, 0), k.Qk, 0.01);
  const q = temel(); q.aboneler.push({ ad: 'DK-2', durum: 'Yeni', cins: 'DÜKKAN', hatlar: [L('Motor', 1, 20000, 40, 'RST')] }); dogru('20 kW dükkanda kompanzasyon gerekir (9 kW üstü)', H.hesapla(q).komp.gerekli === true); }

// 4) Şantiye: besleme 4x6 NYY, L = 30 + 20 m; linyeler 1100 W (RST) ve 300 W (R)
{ const p = { ad: 'S', tur: H.SNT_TUR, aboneler: [], agb: { kesit: '4x6', kablo: 'NYY', parselDisi: '30', parselIci: '20' }, snt: { linyeler: [{ ad: 'Vibratör', guc: '1100', faz: 'RST', sigorta: '' }, { ad: 'Priz', guc: '300', faz: 'R', sigorta: '' }], rho: 100, elL: 3.5, elD: 20, elN: 2, kakrMa: 30 } };
  const r = H.hesapla(p), s = r.snt;
  yakin('Şantiye linye 1 akımı (1100/(1,73·380))', s.linyeler[0].I, 1100 / (1.73 * 380), 0.01); yakin('Şantiye linye 2 akımı (300/220)', s.linyeler[1].I, 300 / 220, 0.01);
  yakin('Şantiye toplam akım', s.I, 1400 / (1.73 * 380), 0.01);
  yakin('Şantiye %e = 0,0124·L·N/S', s.du1, 0.0124 * 50 * 1.4 / 6, 0.01);
  yakin('Topraklama Rk = 50 V / 30 mA', s.top.Rk, 50 / 0.03, 0.01);
  yakin('Topraklama tek çubuk Re1 = ρ/(2πL)·ln(4L/d)', s.top.Re1, 100 / (2 * Math.PI * 3.5) * Math.log(4 * 3.5 / 0.02), 0.01); yakin('İki çubuk paralel', s.top.Re, s.top.Re1 / 2, 0.01); }

// 5) AG bağlantı hattı: talep 20698 W, L = 10 + 20 m, 4x6 Cu → %e = 0,0124·P·L/S ; I = P/(√3·U·cosφ)
{ const p = { ad: 'A', tur: H.AGB_TUR, aboneler: [], agb: { kurulu: '79340', talep: '20698', kesit: '4x6', kablo: 'NYY', parselDisi: '10', parselIci: '20', sigorta: '40' } };
  const g = H.hesapla(p).agb, U = H.AYAR && H.AYAR.U3 ? H.AYAR.U3 : 380;
  yakin('AG bağlantı %e', g.du, 0.0124 * 20.698 * 30 / 6, 0.01); yakin('AG bağlantı akımı', g.I, 20698 / (Math.sqrt(3) * U * 0.8), 0.01);
  const q = JSON.parse(JSON.stringify(p)); q.agb.kablo = 'NAYY'; q.agb.kesit = '4x50'; yakin('Alüminyum %e (c = 0,0198)', H.hesapla(q).agb.du, 0.0198 * 20.698 * 30 / 50, 0.01); }

// 6) Kısa devre (IEC 60909-0): c=1,10 · Un=400 V · Ik'' = c·Un/(√3·Zk)
{ const p = temel(); p.ayar = { ik3: 10 }; let k = H.hesapla(p).kaynak;
  yakin('Kaynak: 10 kA verilirse kaynak Zs ile aynı akım', k.ikKaynak, 10, 0.1); yakin('Zs = c·Un/(√3·Ik)', k.Zs_mohm, 1.1 * 400 / (Math.sqrt(3) * 10), 0.1);
  dogru('Pano kısa devresi kaynaktan küçük', k.ikPano < k.ikKaynak); dogru('Minimum (cmin=0,95) kısa devre pano değerinden küçük', k.ikPanoMin < k.ikPano);
  const a = temel(); a.ayar = { trafoKVA: 630, uk: 4 }; const b = temel(); b.ayar = { trafoKVA: 1600, uk: 6 };
  const ka = H.hesapla(a).kaynak, kb = H.hesapla(b).kaynak, sonsuz630 = 1.1 * 400 / (Math.sqrt(3) * (0.04 * 400 * 400 / 630)) ;
  dogru('630 kVA %4: sonsuz şebeke sınırının altında ve onun %90 ü üstünde', ka.ikKaynak < sonsuz630 && ka.ikKaynak > 0.9 * sonsuz630, ka.ikKaynak + ' / ' + sonsuz630);
  dogru('Büyük trafo daha büyük kısa devre akımı verir', kb.ikKaynak > ka.ikKaynak); }

// 7) Kablo kısa devre: ana kolon hattı R = L/(κ·S), X = x'·L (IEC 60909) — L ve S sonuçtan okunur, formül elle uygulanır
{ const p = temel(); p.ayar = { ik3: 10 }; const r = H.hesapla(p), A = H.AYAR, k = r.kaynak, Lm = r.ana.L, S = r.ana.kesit;
  yakin('Kablo direnci Rk = L/(κ·S)·1000 mΩ (L=' + Lm + ' m, S=' + S + ' mm²)', k.Rk, Lm / (A.k * S) * 1000, 0.01); yakin('Kablo reaktansı Xk = x\'·L', k.Xk, A.xKablo * Lm, 0.01);
  const Zs = k.Zs_mohm, Rs = k.Rs, Xs = k.Xs, Zp = Math.sqrt(Math.pow(Rs + k.Rk, 2) + Math.pow(Xs + k.Xk, 2));
  yakin('Pano kısa devre akımı = c·Un/(√3·Zp)', k.ikPano, 1.1 * 400 / (Math.sqrt(3) * Zp), 0.01); }

// 8) Seçicilik: ana > sayaç öncesi > daire panosu > linye
{ const p = temel(); p.aboneler.push({ ad: 'NT-2', durum: 'Yeni', cins: 'KONUT', hatlar: [L('Priz', 6, 1800, 16), L('Fırın', 1, 2000, 25)] }); const r = H.hesapla(p);
  dogru('Seçicilik satırı var', r.secicilik.satirlar.length === 2);
  r.secicilik.satirlar.forEach(q => { const z = q.zincir; let azalan = true; for (let i = 1; i < z.length; i++) if (z[i] > z[i - 1]) azalan = false; if (q.seviye === 'UYGUN') dogru('UYGUN seçiciliğin zinciri azalan: ' + z.join('›'), azalan && new Set(z).size === z.length); }); }

// 9) Seçicilik, açık beklenen değerlerle (v133): 8. bölümdeki zincir denetimi yalnız UYGUN satırda çalışıyordu ve o girdide UYGUN satır yoktu
//    (0 denetim). Kural: zincirde her sigorta altındakinden en az bir kademe büyük olmalı; eşitse UYARI, alttaki büyükse KRİTİK.
{ const p = temel(); p.aboneler.push({ ad: 'NT-2', durum: 'Yeni', cins: 'KONUT', hatlar: [L('Priz', 6, 1800, 16), L('Fırın', 1, 2000, 25)] });
  p.aboneler.push({ ad: 'NT-3', durum: 'Yeni', cins: 'KONUT', hatlar: [L('Priz', 6, 1800, 16), L('Fırın', 1, 3000, 16), L('Klima', 1, 2500, 16), L('Aydınlatma', 8, 800, 10), L('Priz', 6, 1800, 16), L('Termosifon', 1, 2000, 16)] });
  const S = H.hesapla(p).secicilik.satirlar, s = ad => S.filter(q => q.ad === ad)[0] || {};
  // v195: otomatik sayaç önü sigortası linyeden iki kademe büyük seçilir (EİTY md. 18); eşit kademe KRİTİK; talep > 5 kW trifaze (md. 22)
  dogru('Seçicilik NT-1: oto sayaç 25 › daire 20 › linye 16 → UYGUN', s('NT-1').seviye === 'UYGUN' && s('NT-1').zincir.join('›') === '63›25›20›16', JSON.stringify(s('NT-1')));
  dogru('Seçicilik NT-2: fırın linyesi 25 A → oto sayaç 40 › daire 32 › 25 → UYGUN', s('NT-2').seviye === 'UYGUN' && s('NT-2').zincir.join('›') === '63›40›32›25', JSON.stringify(s('NT-2')));
  dogru('Seçicilik NT-3: talep 6360 W > 5 kW → trifaze, sayaç 25 › 20 › 16 → UYGUN', s('NT-3').seviye === 'UYGUN' && s('NT-3').tri && s('NT-3').zincir.join('›') === '63›25›20›16', JSON.stringify(s('NT-3')));
  { const p2 = temel(); p2.aboneler.push({ ad: 'NT-9', durum: 'Yeni', cins: 'KONUT', sigorta: '20', hatlar: [L('Priz', 6, 1800, 16), L('Fırın', 1, 2000, 25)] });
    const q = H.hesapla(p2).secicilik.satirlar.filter(x => x.ad === 'NT-9')[0];
    dogru('Seçicilik elle 20 A sayaç, linye 25 A → KRİTİK', q && q.seviye === 'KRİTİK', JSON.stringify(q)); }
  const z = s('NT-3').zincir || []; dogru('UYGUN zincir kesin azalan', z.length === 4 && z.every((v, i) => i === 0 || v < z[i - 1])); }

// 10) Asma kat (v134): pano zeminde, kat yüksekliği 3 m, kolon payı 10 m. Asma döşemesi varsayılan olarak zemin kat yüksekliğinin yarısında (1,5 m);
//     kat tanımında Asma tipine yükseklik verilirse o değer. Zemin → 1. Kat mesafesi asma kat olsa da değişmez.
{ const K = (ad, kat, cins) => ({ ad, kat, durum: 'Yeni', cins: cins || 'DÜKKAN', hatlar: [L('Priz', 4, 1800, 16)] });
  const p = { ad: 'T', tur: 'Yeni abonelik', aboneler: [K('Z', 'Zemin'), K('A', 'Asma Kat'), K('D1', '1. Kat', 'KONUT')] }, r = H.hesapla(p), Lb = ad => r.icmal.filter(o => o.ad === ad)[0].L;
  yakin('Asma kat kolon boyu = 10 + 1,5', Lb('A'), 11.5, 0.001); yakin('1. kat kolon boyu asma varken = 10 + 3', Lb('D1'), 13, 0.001);
  p.katlar = [{ id: 'a', tip: 'Asma', bas: 'Asma Kat', sayi: '1', yuk: '2.2' }]; yakin('Asma yüksekliği tanımlıysa = 10 + 2,2', H.hesapla(p).icmal.filter(o => o.ad === 'A')[0].L, 12.2, 0.001);
  dogru('Zeminden başlayan tekrarlı kat asmayı atlar', H.katKatlari({ tip: 'Normal', bas: 'Zemin', sayi: '3' }).join() === 'Zemin,1. Kat,2. Kat');
  dogru('Asma tanımı yalnız asma katı verir', H.katKatlari({ tip: 'Asma', bas: 'Asma Kat', sayi: '1' }).join() === 'Asma Kat'); }

// v165: ana sigorta 63 A altı kademeler ve seçicilik ≥ en büyük sayaç önü × 1,6 (kademeler 1,6 oranlı: %2,5 pay)
{ const P2 = (st, sig) => ({ ayar: {}, aboneler: [{ ad: 'A', cinsi: 'KONUT', durum: 'Yeni', sigorta: sig, sayacTipi: st, hatlar: [{ aciklama: 'Priz', adet: 6 }] }] });
  const ana = (st, sig, ay) => { const p = P2(st, sig); if (ay) p.ayar = ay; return H.hesapla(p).ana; };
  const mer = ['16', '20', '25', '32', '40', '50', '63', '80'].map(s => ana('Trifaze', '3x' + s).sigorta).join();
  dogru('Seçicilik merdiveni 16→25 20→32 25→40 32→50 40→63 50→80 63→100 80→125', mer === '25,32,40,50,63,80,100,125', mer);
  const d1 = ana('Trifaze', '3x25');
  dogru('Tek abone 3x25: ana 3x40 (önceden 3x63)', d1.sigorta === 40, d1.sigorta);
  dogru('Tek abone 3x25: ana besleme 4x6+6 NYY, belirleyici minimum kesit', d1.kabloYazi === '4x6+6 NYY' && d1.belirleyici === 'minimum kesit', d1.kabloYazi + ' ' + d1.belirleyici);
  dogru('Monofaze 1x40: ana 3x63', ana('Monofaze', '1x40').sigorta === 63);
  dogru('Ana sigorta talep akımından küçük olmaz', ana('Trifaze', '3x16', { cosKullan: true }).sigorta >= ana('Trifaze', '3x16').sigortaAkim);
  dogru('Oran ayarı 1 (geçersiz) ise eski kural: bir kademe büyük (3x25 → 3x32)', ana('Trifaze', '3x25', { anaSecOran: 1 }).sigorta === 32);
  dogru('Elle girilen ana sigorta korunur', ana('Trifaze', '3x25', { anaSigortaA: 63 }).sigorta === 63);
  const kod = H.KURAL.kurallar ? H.KURAL.kurallar.find(k => k.kod === 'secicilik.ana') : null;
  dogru('Kural kaydı: secicilik.ana = 1,6 (kaynaklı)', !H.KURAL.kurallar || (kod && kod.deger === 1.6 && !!kod.kaynak)); }

// v166: ana sigorta tipi Kompakt / C otomat
{ const P3 = (ay, n, sig) => ({ ayar: ay || {}, aboneler: Array.from({ length: n || 1 }, (_, i) => ({ ad: 'A' + i, cinsi: 'KONUT', durum: 'Yeni', sigorta: sig || '3x25', sayacTipi: 'Trifaze', hatlar: [{ aciklama: 'Priz', adet: 6 }] })) });
  const kon = (R, ad) => R.kontrol ? R.kontrol.filter(k => (k.kalem || k.ad || '').indexOf(ad) >= 0) : [];
  let R = H.hesapla(P3({}));
  dogru('Varsayılan tip Kompakt', R.ana.tip === 'Kompakt' && R.ana.tipYazi === 'Kompakt');
  dogru('Kompakt, kaynak bilinmiyor: 25 kA (değişmedi)', R.ana.kA === '25kA', R.ana.kA);
  R = H.hesapla(P3({ anaTip: 'C otomat' }));
  dogru('C otomat: tip yazısı C OTOMAT, sigorta yine 3x40', R.ana.tipYazi === 'C OTOMAT' && R.ana.sigorta === 40);
  dogru('C otomat, kaynak bilinmiyor: 10 kA', R.ana.kA === '10kA', R.ana.kA);
  const kb = JSON.stringify(R.kontrol || R.kontroller || '');
  dogru('C otomat, kaynak bilinmiyor: Kontrol BİLGİ "doğrulanmadı"', /C otomat: kesme kapasitesi doğrulanmadı/.test(kb));
  R = H.hesapla(P3({ anaTip: 'C otomat', ik3: 20 }));
  const k2 = JSON.stringify(R.kontrol || R.kontroller || '');
  dogru('C otomat, Ik3 20 kA: kesme kapasitesi otomat kademesinden ≥ Ik', parseFloat(R.ana.kA) >= R.kaynak.ikKaynak, R.ana.kA + ' / ' + R.kaynak.ikKaynak);
  dogru('C otomat, Ik3 > 10 kA: Kontrol UYARI', /girişte Ik3 > 10 kA/.test(k2));
  R = H.hesapla(P3({ anaTip: 'C otomat' }, 1, '3x63'));
  dogru('C otomat 3x100 (63 A üstü): Kontrol UYARI', R.ana.sigorta === 100 && /Ana sigorta C otomat, 3x100/.test(JSON.stringify(R.kontrol || R.kontroller || '')), R.ana.sigorta);
  R = H.hesapla(P3({ anaTip: 'C otomat', anaKA: '15' }));
  dogru('C otomat, elle kA korunur', /15/.test(R.ana.kA), R.ana.kA); }

// v168: sayaç akım değerleri, Milli Akıllı Sayaç Teknik Şartnamesi (Aralık 2020 v11) madde 54
{ const mk = (tip, sig) => ({ ayar: {}, aboneler: [{ ad: 'A0', cinsi: 'KONUT', durum: 'Yeni', sigorta: sig, sayacTipi: tip, hatlar: [{ aciklama: 'Priz', adet: 6 }] }] });
  const sa = (tip, sig) => { const R = H.hesapla(mk(tip, sig)); return R.icmal[0].sayacAmper; };
  dogru('Sayaç amperi: tek faz 5 (80) A', sa('Monofaze', '1x25') === '5 (80)', sa('Monofaze', '1x25'));
  dogru('Sayaç amperi: üç faz direkt 5 (100) A', sa('Trifaze', '3x25') === '5 (100)', sa('Trifaze', '3x25'));
  dogru('Sayaç amperi: kombi 5 (100) A', sa('Kombi', '3x25') === '5 (100)', sa('Kombi', '3x25'));
  dogru('Sayaç amperi: akım trafolu X5 (…/5 A)', /\/5 A$/.test(String(sa('X5', '3x100'))), sa('X5', '3x100'));
  const kk = H.KURAL.kurallar || [];
  dogru('Kural kayıtları: sayaç amperi 5 (80) / 5 (100), kaynaklı', !kk.length || ['sayac.amper', 'sayac.amper.tri', 'sayac.kombi.amper'].every(k => { const r = kk.find(x => x.kod === k); return r && /^5 \((80|100)\)$/.test(r.deger) && !!r.kaynak; })); }

// v170: İç Tesisler Yönetmeliği uyum düzeltmeleri (md. 52 c-viii, d-ix, d-x; md. 57 a.2)
{ const ayarlar = {}; const PK = (ay, n, hat) => ({ ayar: ay || {}, aboneler: Array.from({ length: n || 1 }, (_, i) => ({ ad: 'D' + i, cinsi: 'KONUT', durum: 'Yeni', hatlar: hat })) });
  const tam = [{ aciklama: 'Fırın', adet: 1 }, { aciklama: 'Bulaşık Makinesi', adet: 1 }, { aciklama: 'Çamaşır Makinesi', adet: 1 }, { aciklama: 'Priz', adet: 4, sigorta: 10 }, { aciklama: 'Aydınlatma', adet: 8, guc: 600 }];
  let R = H.hesapla(PK({}, 1, tam));
  const hk = R.aboneler[0].hatlar;
  dogru('Aydınlatma linyesi varsayılan 2,5 mm² (v203)', hk[4].linyeKesit === 2.5, hk[4].linyeKesit);
  dogru('Priz linyesi (10 A) en az 2,5 mm²', hk[3].linyeKesit === 2.5, hk[3].linyeKesit);
  dogru('Linye kesit tabanı 0 yazılırsa aydınlatma kesiti ayarı geçerli (2,5)', H.hesapla(PK({ linyeMinKesit: 0 }, 1, tam)).aboneler[0].hatlar[4].linyeKesit === 2.5);
  R = H.hesapla(PK({}, 1, [{ aciklama: 'Priz', adet: 2 }]));
  dogru('Konut eşzamanlı yükü en az 3 kW (600 W kurulu → 3000 W)', R.icmal[0].talep === 3000, R.icmal[0].talep);
  R = H.hesapla(PK({}, 1, tam));
  dogru('3 kW altı sınır 3 kW üstü daireyi etkilemez (60/40)', Math.abs(R.icmal[0].talep - (Math.min(R.icmal[0].kurulu, 8000) * 0.6 + Math.max(R.icmal[0].kurulu - 8000, 0) * 0.4)) < 1e-6, R.icmal[0].talep);
  dogru('Konut talep alt sınırı kapatılabilir (konutMinTalep 0)', H.hesapla(PK({ konutMinTalep: 0 }, 1, [{ aciklama: 'Priz', adet: 2 }])).icmal[0].talep < 3000);
  const G = H.KURAL && H.KURAL.tablo ? H.KURAL.tablo('esz.konut.gn') : null;
  dogru('62 ve üstü daire e\u015fzamanl\u0131l\u0131\u011f\u0131 %23', !G || (G[G.length - 1][0] === 62 && G[G.length - 1][1] === 0.23), G && JSON.stringify(G[G.length - 1]));
  const kon = H.hesapla(PK({}, 2, [{ aciklama: 'Fırın', adet: 1 }, { aciklama: 'Priz', adet: 4 }])).kontrol.filter(k => /müstakil/.test(k.ad))[0];
  dogru('Müstakil linye kontrolü: eksik abone KRİTİK (v195)', kon && kon.seviye === 'KRİTİK' && /bulaşık, çamaşır/.test(kon.aciklama), kon && kon.aciklama);
  dogru('Müstakil linye kontrolü: üç linye tam ise UYGUN', H.hesapla(PK({}, 1, tam)).kontrol.filter(k => /müstakil/.test(k.ad))[0].seviye === 'UYGUN');
  const kaynak = require('fs').readFileSync(__dirname + '/app/20_aboneler.js', 'utf8');
  dogru('Tip C şablonunda bulaşık linyesi var', /C: \{ ad: 'Tip C \(1\+1\)', h: \[\['Fırın', 1\], \['Bulaşık Makinesi', 1\]/.test(kaynak)); }

// v171: paftada (Hesaplar) Sayaç Akım Kontrolü tablosu
{ const SM = require('./sema.js'); const mk = (tip, sig) => ({ ayar: {}, aboneler: [{ ad: 'A0', cinsi: 'KONUT', durum: 'Yeni', sigorta: sig, sayacTipi: tip, hatlar: [{ aciklama: 'Priz', adet: 6 }] }] });
  const yazilar = (P) => SM.hesapCiz(P, H.hesapla(P)).filter(e => e.t === 'T').map(e => e.s);
  let y = yazilar(mk('Trifaze', '3x63'));
  dogru('Sayaç akım kontrolü bölümü var', y.indexOf('SAYAÇ AKIM KONTROLÜ') >= 0);
  dogru('Üç faz direkt 3x63 A ≤ 5(100) A: UYGUN', y.indexOf('5(100) A') >= 0 && y.indexOf('3x63 A') >= 0 && y.indexOf('UYGUN DEĞİL') < 0);
  y = yazilar(mk('Trifaze', '3x125'));
  dogru('Üç faz direkt 3x125 A > 5(100) A: UYGUN DEĞİL', y.indexOf('UYGUN DEĞİL') >= 0);
  y = yazilar(mk('X5', '3x125'));
  dogru('Akım trafolu X5: trafo birincil ≥ sigorta, UYGUN', y.indexOf('Akım trafolu (X5)') >= 0 && y.indexOf('UYGUN DEĞİL') < 0, y.filter(q => /\/5 A/.test(q)).join()); }

// v173: sayaç önü sigorta kesme kapasitesi tabanı 10 kA (md. 52/d-viii)
{ const P = { ayar: {}, aboneler: [{ ad: 'A0', cinsi: 'KONUT', durum: 'Yeni', sigorta: 25, hatlar: [{ aciklama: 'Priz', adet: 6 }] }] };
  const R = H.hesapla(P); const k = parseFloat(R.icmal[0].kA);
  dogru('Sayaç önü 25 A sigorta kesme kapasitesi ≥ 10 kA', k >= 10, R.icmal[0].kA); }

// v174: Hesaplar sayfasında gösterilecek GD ve akım kontrolü hesapları seçilebilir
{ const SM = require('./sema.js'); const ab = (ad) => ({ ad, cinsi: 'KONUT', durum: 'Yeni', sigorta: 25, hatlar: [{ aciklama: 'Priz', adet: 6 }] });
  const mk = (pf) => ({ ayar: {}, pafta: pf, aboneler: [ab('D-1'), ab('D-2'), ab('D-3')] });
  const yz = (P) => SM.hesapCiz(P, H.hesapla(P)).filter(e => e.t === 'T').map(e => e.s);
  const say = (y, re) => y.filter(q => re.test(q)).length;
  let y = yz(mk({}));
  dogru('Seçim yok: GD otomatik 2 abone', say(y, /KOLON \+ LİNYE$/) === 2, say(y, /KOLON \+ LİNYE$/));
  y = yz(mk({ hesapGD: ['D-3'], hesapAkim: ['D-2'] }));
  dogru('Seçilen GD: yalnız D-3', say(y, /KOLON \+ LİNYE$/) === 1 && y.some(q => /^D-3 \(YENİ\)/.test(q)));
  dogru('Seçilen akım: yalnız D-2', say(y, /^AKIM KONTROLÜ/) === 1 && y.indexOf('AKIM KONTROLÜ (D-2)') >= 0, y.filter(q => /^AKIM KONTROLÜ/.test(q)).join()); }

console.log(ok + ' geçti, ' + kotu + ' hata');
process.exit(kotu ? 1 : 0);
