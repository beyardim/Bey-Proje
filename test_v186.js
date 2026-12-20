process.chdir(__dirname);   // v186: yönetmelik (EİTY md. 57) uyumu, veri/içe aktarma korumaları — saf Node, gizli veri gerekmez
const C = require('./calc.js'), V = require('./veri.js');
let ok = 0, say = 0; const t = (a, k, e) => { say++; if (k) ok++; else console.log('  HATA', a, e === undefined ? '' : JSON.stringify(e)); };
const abone = (ad, hatlar, ek) => Object.assign({ ad, durum: 'Yeni', cins: 'KONUT', kat: '1. Kat', kolonMesafe: '', sayacTipi: '', sigorta: '', kesit: '', kablo: '', hatlar }, ek || {});
const H = (aciklama, guc, extra) => Object.assign({ aciklama, adet: '', guc: String(guc), sigorta: '', egri: '', mesafe: '10', faz: '' }, extra || {});
const proje = (n, guc, ayar) => ({ id: 'x', ad: 'T', tur: 'Yeni', bolge: 'SEDAŞ', il: 'Sakarya', ayar: ayar || {}, ekYukler: [], aboneler: Array.from({ length: n }, (_, i) => abone('D' + (i + 1), [H('Priz', guc)])) });

// 1) EİTY md. 57 a.2: konut talep 8 kW'a kadar %60, kalanı %40, en az 3 kW
const r1 = C.hesapla(proje(1, 13300)); t('13,3 kW konut: 8000x0,6 + 5300x0,4 = 6920 W', Math.round(r1.toplamTalep) === 6920, r1.toplamTalep);
const r2 = C.hesapla(proje(1, 2000)); t('2 kW konut: talep alt sınırı 3000 W', Math.round(r2.toplamTalep) === 3000, r2.toplamTalep);
// 2) g(n) çizelgesi: 3-5 daire 0,45; 62+ 0,23; 1-2 daire 1
const g = n => C.hesapla(proje(n, 13300)).g;
t('g(1)=1 g(2)=1', g(1) === 1 && g(2) === 1);
t('g(3)=0,45 g(5)=0,45', g(3) === 0.45 && g(5) === 0.45);
t('g(6)=0,43 g(11)=0,41 g(62)=0,23', g(6) === 0.43 && g(11) === 0.41 && g(62) === 0.23, [g(6), g(11), g(62)]);
// 3) gerilim düşümü: bakır için yönetmelik X = 50 (v186). Hat: 3000 W, 40 m, 2,5 mm², 230 V tek faz → 200·P·L/(X·S·U²)
const hat = (kDu) => { const P = proje(1, 3000, kDu ? { kDu } : {}); P.aboneler[0].hatlar = [H('Priz', 3000, { mesafe: '40', sigorta: '16' })]; const R = C.hesapla(P); return R.aboneler[0].hatlar[0]; };
const h50 = hat(), h56 = hat(56);
const bek = (X, S, U) => 200 * 3000 * 40 / (X * S * U * U);
t('ΔU varsayılan X=50', Math.abs(h50.du - bek(50, h50.linyeKesit, 230)) < 1e-6, [h50.du, bek(50, h50.linyeKesit, 230)]);
t('ΔU kDu=56 yazılırsa eski sonuç', Math.abs(h56.du - bek(56, h56.linyeKesit, 230)) < 1e-6, [h56.du]);
t('X=50 daha büyük ΔU verir', h50.du > h56.du);
// 4) kısa devre 20 °C iletkenlikle (56) sürer: kDu Ik'yı değiştirmez
const ik = d => C.hesapla(Object.assign(proje(2, 5000, Object.assign({ trafoKVA: 400 }, d)))).kaynak.ikPano;
t('Ik, kDu ayarından etkilenmez', Math.abs(ik({}) - ik({ kDu: 56 })) < 1e-9, [ik({}), ik({ kDu: 56 })]);
// 5) negatif güç → KRİTİK
const rn = C.hesapla(proje(1, -5000)); t('negatif güç KRİTİK kontrol', rn.kontrol.some(k => /Negatif/.test(k.ad) && k.seviye === 'KRİTİK'));
t('negatif güç yokken UYGUN', C.hesapla(proje(1, 5000)).kontrol.some(k => /Negatif/.test(k.ad) && k.seviye === 'UYGUN'));
// 6) 63 A üstü hat: uyarı / kritik üretilir (sessiz geçmez)
const P60 = proje(1, 0); P60.aboneler[0].hatlar = [H('Motor', 60000, { faz: 'RST' })];
const r60 = C.hesapla(P60); t('60 kW motor hattı: sigorta aşımı uyarısı', r60.kontrol.some(k => /aşımı/.test(k.ad) && k.seviye !== 'UYGUN'));
// 7) şema sürümü: daha yeni sürüm düşürülmez
const Pn = { surum: 3, aboneler: [] }, gn = V.goc(Pn); t('sürüm 3 korunur', Pn.surum === 3 && gn.surum === 3 && gn.notlar.length === 1, gn);
const Pe = { aboneler: [{ ad: 'a' }] }; V.goc(Pe); t('sürümsüz proje 2 olur', Pe.surum === 2);
console.log(ok + '/' + say); process.exit(ok === say ? 0 : 1);
