process.chdir(__dirname);
// Güç artışı projesinde abone başına Durum: yalnız seçilen abone güç artışı, diğerleri mevcut kalır
const H = require('./calc.js'); let ok = 0, kotu = 0;
const d = (a, k, e) => { if (k) ok++; else { kotu++; console.log('  HATA', a, e || ''); } };
const L = (a, adet, guc, sig) => ({ aciklama: a, adet, guc, sigorta: sig, faz: '' });
const ab = (ad, durum, eski) => ({ ad, durum, cins: 'KONUT', eskiGuc: eski, hatlar: [L('Priz', 6, 1800, 16)] });
let p = { ad: 'T', tur: 'Güç artışı', aboneler: [ab('DÜKKAN', 'Güç artışı', 10000), ab('D-2', 'Mevcut'), ab('D-3', 'Mevcut')] };
let r = H.hesapla(p);
const du = r.icmal.map(x => x.durum);
d('yalnız dükkan güç artışı', du[0] === 'Güç artışı' && du[1] === 'Mevcut' && du[2] === 'Mevcut', du.join());
d('artışlar listesinde 1 abone', r.mevcut.artislar.length === 1 && r.mevcut.artislar[0].ad === 'DÜKKAN');
d('mevcut sayısı 3 (1 artış + 2 mevcut)', r.mevcut.sayiOto === 3, r.mevcut.sayiOto);
// eski davranış: durum seçilmemiş / Yeni → hepsi güç artışı
p = { ad: 'T', tur: 'Güç artışı', aboneler: [ab('A', 'Yeni', 1000), ab('B', undefined, 1000)] }; r = H.hesapla(p);
d('eski dosyalar aynı davranır', r.icmal.every(x => x.durum === 'Güç artışı') && r.mevcut.artislar.length === 2);
console.log(ok + ' geçti, ' + kotu + ' hata'); if (kotu) process.exit(1);
