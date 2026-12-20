process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
// Teknik kural sistemi testleri: her kuralın kaynağı/durumu, profil düşmesi, tabloların kopya dönmesi,
// hesap motorunun kurallardan okuduğu değerlerin v127'deki sabitlerle aynı olması.
const KR = require('./kurallar.js'), C = require('./calc.js'), fs = require('fs');
let ok = 0, hata = 0;
const t = (ad, kosul, ek) => { if (kosul) ok++; else { hata++; console.log('HATA', ad, ek == null ? '' : ek); } };
const DURUM = ['mevzuat', 'standart', 'katalog', 'şablon', 'varsayım'];
KR.KURALLAR.forEach(k => {
  ['kod', 'ad', 'birim', 'durum', 'kaynak', 'surum', 'kapsam'].forEach(a => t(k.kod + '.' + a, k[a] != null && String(k[a]) !== '', k[a]));
  t(k.kod + ' durum', DURUM.indexOf(k.durum) >= 0, k.durum);
  t(k.kod + ' değer', k.deger != null);
  t(k.kod + ' doğrulama', k.durum === 'varsayım' ? !k.dogrulama : !!k.dogrulama);
});
Object.keys(KR.TABLOLAR).forEach(kod => { const x = KR.TABLOLAR[kod]; t(kod + ' tablo alanları', x.ad && x.kaynak && DURUM.indexOf(x.durum) >= 0 && x.deger != null); });
// kodlar ve ayar adları tekil
const kodlar = KR.KURALLAR.map(k => k.kod), ayarlar = KR.KURALLAR.filter(k => k.ayar).map(k => k.ayar);
t('kod tekil', new Set(kodlar).size === kodlar.length);
t('ayar tekil', new Set(ayarlar).size === ayarlar.length);
// profiller
t('SEDAŞ varsayılan', KR.profil(undefined).id === 'SEDAŞ' && KR.profil('yok').id === 'SEDAŞ');
['UEDAŞ', 'OEDAŞ', 'TREDAŞ'].forEach(p => { t(p + ' profili var', KR.profil(p).id === p); t(p + ' doğrulanmadı işaretli', KR.profil(p).durum === 'doğrulanmadı'); });
t('UEDAŞ genele düşer', KR.deger('komp.esik', 'UEDAŞ') === 9);
t('kullanıcı üstü', KR.deger('komp.esik', 'SEDAŞ', { 'SEDAŞ': { 'komp.esik': 50 } }) === 50);
// tablo kopyası: hesap değiştiremez
const s1 = KR.tablo('sigorta.kademe'); s1.push(999); t('tablo kopya', KR.tablo('sigorta.kademe').indexOf(999) < 0);
// mevzuat olarak işaretli olanların kaynağında yönetmelik / tebliğ adı geçmeli
KR.liste('SEDAŞ').filter(k => k.durum === 'mevzuat').forEach(k => t(k.kod + ' mevzuat kaynağı', /Yönetmeli|Usul|Tebliğ|EPDK/.test(k.kaynak), k.kaynak));
// v127 sabitleriyle birebir aynılık (calc.v127.js arşivde kaldıysa)
if (fs.existsSync(__dirname + '/calc.v127.js')) {
  const E = require('./calc.v127.js');
  const BILINCLI = { sayacAmper: '5 (80)', kombiAmper: '5 (100)', U1: 230, U3: 400, cos: 0.8, monoSinir: 5000, peKesit: '' };   // v196: topraklama iletkeni boş = faz kesitinden otomatik (ETTY Çizelge-8)   // v195: EİTY md. 22, monofaze ≤ 5 kW talep (kullanıcı teyidi)   // v175: gerilim 230/400 V, cosφ 0,8 (kullanıcı kararı)   // v168: sayaç şartnamesine göre bilinçli değişti (docs/asamalar/v168)
  Object.keys(E.AYAR).forEach(a => t('AYAR.' + a + ((a in BILINCLI) ? ' v168 şartname değeri' : ' v127 ile aynı'), JSON.stringify(C.AYAR[a]) === JSON.stringify((a in BILINCLI) ? BILINCLI[a] : E.AYAR[a]), C.AYAR[a] + ' ≠ ' + (BILINCLI[a] || E.AYAR[a])));
}
// profil seçimi hesap sonucunu bozmaz (şirkete özgü üstü yok)
const P = JSON.parse(fs.readFileSync(__dirname + '/altin/projeler/01_ornek.json'));
const r1 = C.hesapla(Object.assign({}, P, { bolge: 'SEDAŞ' })), r2 = C.hesapla(Object.assign({}, P, { bolge: 'UEDAŞ' }));
t('profil değişimi (üst yok) aynı sonuç', JSON.stringify(r1.icmal) === JSON.stringify(r2.icmal));
// standart hesap kayıtları: alanlar tam, formül girdilerden yeniden hesaplanınca R ile aynı
const HK = require('./kayit.js'), path = require('path');
for (const d of ['altin/projeler', 'altin/yerel']) { const dz = path.join(__dirname, d); if (!fs.existsSync(dz)) { console.log('ATLANDI ' + d + ' hesap kayıtları (klasör yok: kullanıcı verisi, yalnız yerelde)'); continue; }
  for (const f of fs.readdirSync(dz).filter(x => x.endsWith('.json'))) {
    const Pq = JSON.parse(fs.readFileSync(path.join(dz, f))), Rq = C.hesapla(Pq), Lq = HK.kayitlar(Pq, Rq);
    t(f + ' kayıt var', Lq.length > 0);
    Lq.forEach(k => ['kod', 'ad', 'nesne', 'girdiler', 'birimler', 'formul', 'sonuc', 'kaynak', 'kaynakMetin', 'varsayimlar', 'uyarilar'].forEach(a => { if (k[a] == null) t(f + ' ' + k.kod + '.' + a, false); }));
    Lq.forEach(k => { if (['UYGUN', 'UYARI', 'KRİTİK', 'BİLGİ'].indexOf(k.sonuc) < 0) t(f + ' ' + k.kod + ' sonuç', false, k.sonuc); });
    const hq = HK.dogrula(Lq); t(f + ' formül = sonuç', hq.length === 0, hq.slice(0, 3).join(' | '));
    const kodlarq = Lq.map(k => k.kod); t(f + ' kayıt kodu tekil', new Set(kodlarq).size === kodlarq.length);
  } }
// v134: GES tek fazlı bağlantı sınırı (ges.mono.sinir, varsayım → UYARI)
{ const G = require('./ges.js'), Pg = JSON.parse(fs.readFileSync(__dirname + '/altin/projeler/01_ornek.json')), sat = (kw, faz) => { Pg.ges = { aktif: true, invKw: kw, invFaz: faz, adet: 12 }; return (G.gesHesap(Pg, C.hesapla(Pg)).kontrol || []).filter(x => x.ad === 'Tek fazlı bağlantı gücü')[0]; };
  t('GES sınır tablosu 5 kWe, varsayım', KR.tablo('ges.mono.sinir') === 5 && KR.TABLOLAR['ges.mono.sinir'].durum === 'varsayım');
  t('GES 5 kWe monofaze → UYGUN', (sat(5, 'Monofaze') || {}).seviye === 'UYGUN');
  t('GES 6 kWe monofaze → UYARI (KRİTİK değil: kaynak teyit edilmedi)', (sat(6, 'Monofaze') || {}).seviye === 'UYARI');
  t('GES trifaze inverterde tek faz satırı yok', !sat(6, 'Trifaze')); }
console.log(ok + ' geçti, ' + hata + ' hata');
process.exitCode = hata ? 1 : 0;
