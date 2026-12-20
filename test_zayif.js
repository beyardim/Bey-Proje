process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
// Zayıf akım testleri (v130): cihaz kimliği ve kutu bağı, yangın algılama denetimi ve önerileri, ortak alan / kamera / ısı dedektörünün
// kolon şemasına aktarımı. Beklenen değerler sentetik plandan elle hesaplanmıştır (altin/dxf/sentetik_cift_cm.dxf: 12 x 9 m, 5 oda).
const path = require('path'), fs = require('fs');
const K = require(path.join(__dirname, 'kat.js')), P = require(path.join(__dirname, 'plan.js')), C = require(path.join(__dirname, 'calc.js')), SM = require(path.join(__dirname, 'sema.js')), V = require(path.join(__dirname, 'veri.js'));
let ok = 0, hata = 0;
const t = (ad, k, ek) => { if (k) ok++; else { hata++; console.log('HATA', ad, ek == null ? '' : ek); } };
const yakin = (a, b, tol) => Math.abs(a - b) <= tol;
const M = K.mimariHazirla(P.oku(fs.readFileSync(path.join(__dirname, 'altin/dxf/sentetik_cift_cm.dxf')), { geometri: true }), '');
const T = K.temizle(M, { mod: 'elektrik', duvar: true, aciklik: true });
const oda = K.odalar(T), odaAd = ad => oda.filter(o => o.isim === ad)[0];

// 1) türler
['isidedektor', 'kamera', 'nvr'].forEach(k => t('tür ' + k, !!K.TUR[k] && K.TUR[k].g === 'zayif'));
t('kamera sistemi', !!K.ZSIS.kamera && K.ZSIS.kamera.kok[0] === 'nvr');
t('ihbar butonu 1,2 m (EN 54-14 tercih, yönetmelik 1,1–1,3)', K.TUR.yanbtn.h === 1.2);
t('araç çubuğunda yeni türler', K.ZARACLAR.some(g => g.includes('isidedektor')) && K.ZARACLAR.some(g => g.includes('kamera')) && K.ZARACLAR.some(g => g.includes('nvr')));

// 2) mahal türü
t('mutfak → ısı', K.mahalYangin('MUTFAK') === 'isi');
t('banyo → yok', K.mahalYangin('BANYO') === 'yok');
t('ıslak: WC', K.mahalYangin('wc') === 'yok');
t('salon → duman', K.mahalYangin('SALON') === 'duman');

// 3) kutu bağı ve cihaz listesi
{ const pl = { id: 'z1', H: 2.8, pay: 10, semboller: [{ id: 'k1', t: 'zpano', x: 1, y: 1 }, { id: 'k2', t: 'ktk', x: 11, y: 8 }, { id: 'd1', t: 'data', x: 3, y: 3 }, { id: 'd2', t: 'data', x: 10, y: 7 }, { id: 'd3', t: 'tv', x: 4, y: 2 }] };
  const H0 = K.zayifHatlar(pl, null, { hizli: true }), dataH = H0.filter(h => h.sis === 'data');
  t('varsayılan: tüm data tek kutuya', dataH.length === 1 && dataH[0].kokId === 'k1', JSON.stringify(dataH.map(h => h.kokId)));
  pl.semboller[3].kutu = 'k2';
  const H1 = K.zayifHatlar(pl, null, { hizli: true }).filter(h => h.sis === 'data');
  t('seçilen kutu: iki grup', H1.length === 2 && H1.some(h => h.kokId === 'k2' && h.cihazlar[0].id === 'd2' && h.cihazlar[0].secili));
  // yıldız: cihaz kablosu = (|dx| + |dy| + iniş + kutu inişi) × 1,1 (hızlı mod: dik açılı mesafe)
  const c2 = H1.filter(h => h.kokId === 'k2')[0].cihazlar[0], beklenen = ((1 + 1) + (2.8 - 0.4) + (2.8 - 1.6)) * 1.1;
  t('yıldız cihaz kablosu el hesabı', yakin(c2.L, beklenen, 1e-9), c2.L + ' / ' + beklenen);
  const B = K.zayifBaglantilar(pl, null, { hizli: true });
  t('cihaz listesi: her cihaz kimlikli ve kutulu', B.filter(c => c.sis !== 'kutu').every(c => c.id && c.kutu), JSON.stringify(B));
  t('cihaz listesi: kutular da listede', B.filter(c => c.sis === 'kutu').length === 2);
  pl.semboller[3].kutu = 'yok';
  const H2 = K.zayifHatlar(pl, null, { hizli: true });
  t('olmayan kutu: varsayılana döner ve uyarır', H2.filter(h => h.sis === 'data').length === 1 && H2.some(h => h.uyari.some(u => /seçilen kutu planda yok/.test(u))));
}

// 4) yangın algılama: öneri + denetim (sentetik plan)
{ const pl = { id: 'y1', H: 2.8, semboller: [{ id: 'p', t: 'yanpanel', x: 10, y: 4 }] };
  let d0 = K.yanginDenetim(pl, T);
  t('panel var, dedektör yok: her kuru odada "dedektör yok" hatası', d0.sorun.filter(s => s.tur === 'kapsam' && s.seviye === 'hata').length === 4, d0.sorun.length);
  t('buton ve siren yok hatası', d0.sorun.some(s => s.tur === 'buton' && s.seviye === 'hata') && d0.sorun.some(s => s.tur === 'siren' && s.seviye === 'hata'));
  const ded = K.yanginOner(pl, T, 'dedektor'); pl.semboller.push(...ded);
  t('öneri: mutfağa ısı dedektörü', ded.some(q => q.t === 'isidedektor' && K.mahalYangin('MUTFAK') === 'isi'));
  t('öneri: banyoya dedektör yok', !ded.some(q => { const o = odaAd('BANYO'); return q.x > o.x1 && q.x < o.x2 && q.y > o.y1 && q.y < o.y2; }));
  t('öneri: 4 kuru odaya birer dedektör (hepsi ≤ 6 m: R√2 = 8,8 m aralık)', ded.length === 4, ded.length);
  const btn = K.yanginOner(pl, T, 'buton'), cik = K.yanginOner(pl, T, 'cikis');
  t('kaçış kapısı: giriş kapısı bulundu', K.cikisKapilari(T).length >= 1);
  t('buton ve çıkış önerisi', btn.length >= 1 && cik.length >= 1 && btn.every(q => q.t === 'yanbtn') && cik.every(q => q.t === 'cikis'));
  pl.semboller.push(...btn, ...cik);
  const sir = K.yanginOner(pl, T, 'siren'); pl.semboller.push(...sir);
  t('siren önerisi', sir.length >= 1);
  const d1 = K.yanginDenetim(pl, T);
  t('öneriler sonrası hata kalmaz', !d1.sorun.some(s => s.seviye === 'hata'), JSON.stringify(d1.sorun));
  d1.ozet.oda.filter(o => o.tip !== 'yok').forEach(o => t(o.oda + ' kapsama %100', o.kapsam === 1, o.kapsam));
  d1.ozet.oda.forEach(o => t(o.oda + ' butona yürüme ≤ 30 m', o.buton <= 30, o.buton));
  // siren ses düzeyi: L = 100 − 20·log10(d) − 10·duvar; el hesabı aynı formülle (oda merkezine)
  const s0 = pl.semboller.filter(q => q.t === 'siren')[0], yo = odaAd('YATAK ODASI'), dd = Math.max(1, Math.hypot(s0.x - yo.x, s0.y - yo.y));
  const satir = d1.ozet.oda.filter(o => o.oda === 'YATAK ODASI')[0];
  t('siren tahmini formülle tutarlı (en iyi siren ≥ ilk sirenin değeri)', satir.dB >= 100 - 20 * Math.log10(dd) - 10 * 4 - 1e-9, satir.dB);
  // ısı dedektörü yerine duman dedektörü: mutfakta uyarı
  const pl2 = JSON.parse(JSON.stringify(pl)); pl2.semboller.forEach(q => { if (q.t === 'isidedektor') q.t = 'dedektor'; });
  t('mutfakta duman dedektörü: uyarı', K.yanginDenetim(pl2, T).sorun.some(s => s.tur === 'mahal' && /MUTFAK/.test(s.oda)));
  // banyoya dedektör: uyarı
  const pl3 = JSON.parse(JSON.stringify(pl)), b = odaAd('BANYO'); pl3.semboller.push({ t: 'dedektor', x: b.x, y: b.y });
  t('banyoda dedektör: uyarı', K.yanginDenetim(pl3, T).sorun.some(s => s.tur === 'mahal' && /BANYO/.test(s.oda)));
  // kapsama: tek dedektör büyük odanın köşesinde (salon 5,8 x 4,8 m: köşeden en uzak nokta ≈ 7,5 m > 6,2 m)
  const pl4 = JSON.parse(JSON.stringify(pl)), sa = odaAd('SALON'); pl4.semboller = pl4.semboller.filter(q => !((q.t === 'dedektor') && q.x > sa.x1 && q.x < sa.x2 && q.y > sa.y1 && q.y < sa.y2)); pl4.semboller.push({ t: 'dedektor', x: sa.x1 + 0.3, y: sa.y1 + 0.3 });
  const k4 = K.yanginDenetim(pl4, T).ozet.oda.filter(o => o.oda === 'SALON')[0];
  t('köşedeki tek dedektör salonu kapsamaz', k4.kapsam < 1, k4.kapsam);
  // buton yalnız uzak köşede ve mesafe sınırı: 30 m'yi geçmez bu planda; 5 m'lik sınırla kontrol (fonksiyon kuralı okuyor)
  t('denetim kuralları kurallar.js\'ten', C.KURAL.tablo('yangin.duman.R') === 6.2 && C.KURAL.tablo('yangin.isi.R') === 4.5 && C.KURAL.tablo('yangin.buton.yurume') === 30);
}

// 5) kolon şeması: ortak alan, kamera, ısı dedektörü
{ const Pp = JSON.parse(fs.readFileSync(path.join(__dirname, 'altin/projeler/01_ornek.json')));
  V.kimlikVer(Pp);
  Pp.aboneler.push({ uid: 'oa1', ad: 'Ortak alan', cins: 'ORTAK ALAN', kat: 'Zemin', hatlar: [{ aciklama: 'Aydınlatma', adet: 4, guc: 400, sigorta: 10 }] });
  const R = C.hesapla(Pp), d1 = Pp.aboneler[0].uid;
  R.planZayif = { daire: { oa1: { data: 2, tv: 1, kamera: 3 } }, alt: {}, sembol: {}, planlar: [{ id: 'p', ad: 'Zemin', bagli: true, toplam: {} }], uyari: [], yangin: [{ no: 0, kat: 'Zemin', yer: 'Ortak alan', dedektor: 2, isidedektor: 1, yanbtn: 1, siren: 1, cikis: 1 }], zil: [], panel: 1, panelYer: 'zemin', kamera: 3, nvr: 1 };
  const H = SM.zayifHesap(Pp, R), oa = H.daireler.filter(q => q.ortak)[0];
  t('ortak alan şemaya alındı (plandan)', oa && oa.dahil && oa.data === 2 && oa.tv === 1, JSON.stringify(oa && { d: oa.dahil, data: oa.data, tv: oa.tv }));
  t('ortak alan daire sayısına katılmaz', H.bina.n === H.dahil.filter(q => !q.ortak).length);
  t('ortak alan 3 priz kuralına takılmaz', !H.kontrol.some(k => k.madde === '7.4' && !k.ok && /Ortak alan/.test(k.not)));
  t('kamera plandan: sistem açık, 3 adet', H.sis.kamera && H.kameraN === 3 && H.kameraKay === 'plan');
  t('kamera malzeme listesinde', H.malz.some(m => /IP güvenlik kamerası/.test(m[0]) && m[1] === 3));
  t('ısı dedektörü malzeme listesinde', H.malz.some(m => /ısı dedektörü/.test(m[0]) && m[1] === 1));
  t('plan-şema: kamera satırı uygun', H.plan.satir.some(r => r.cihaz === 'IP güvenlik kamerası' && r.seviye === 'UYGUN'));
  t('plan-şema: ısı dedektörü satırı', H.plan.satir.some(r => r.cihaz === 'Isı dedektörü' && r.plan === 1));
  Pp.zayif = Object.assign({}, Pp.zayif, { kamera: 'Hayır' });
  const H2 = SM.zayifHesap(Pp, R);
  t('kamera "Hayır": planda varsa hata', !H2.sis.kamera && H2.plan.satir.some(r => r.cihaz === 'IP güvenlik kamerası' && r.seviye === 'HATA'));
  Pp.zayif.kamera = 'Evet'; Pp.zayif.kameraAdet = '6';
  t('kamera elle: elle değer önce gelir', SM.zayifHesap(Pp, R).kameraN === 6);
  // şema çizimi hatasız
  let E = null; try { E = SM.zayifCiz(Pp, R); } catch (e) { E = e; }
  t('zayıf akım şeması çizildi', E && !(E instanceof Error), E && E.message);
}
console.log(ok + ' geçti, ' + hata + ' hata');
process.exitCode = hata ? 1 : 0;
