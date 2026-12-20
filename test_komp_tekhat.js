process.chdir(__dirname);
const S = require('./sema.js'); let ok = 0, hata = 0;
const t = (a, k, e) => { if (k) ok++; else { hata++; console.log('HATA', a, e == null ? '' : e); } };
const K = { gerekli: true, Qk: 60, Qc: 55.3, kademeler: [5, 10, 10, 10, 15, 10], ctPrimer: 150, ck: 0.04 };
const E = S.kompTekHatCiz({}, { komp: K, ayar: { U3: 400 } });
t('çizim üretildi', E && E.length > 50);
const yz = E.filter(e => e.t === 'T').map(e => e.s).join('|');
t('başlık', /KOMPANZASYON TEK HAT/.test(yz));
t('6 kademe kVAr etiketi', ['5 kVAr', '15 kVAr'].every(s => yz.indexOf(s) >= 0) && (yz.match(/\|C\d/g) || []).length === 6);
t('AT oranı', /AT 150\/5 A/.test(yz)); t('röle ve cos φ', /Röle/.test(yz) && /Cos φ/.test(yz)); t('OTOMATİK', /O T O M A T İ K/.test(yz));
t('besleme 60 kVAr: In 86,6 A → TMŞ 125 A, kablo 50 mm²', /3x125 A TMŞ/.test(yz) && /3x50 mm² NYY/.test(yz), yz.slice(0,400));
t('kademe 5 kVAr: 3x16A, 3x2,5 NYAF; 10 kVAr: 3x25A, 3x4; 15 kVAr: 3x40A, 3x10', /3x16A/.test(yz) && /3x25A/.test(yz) && /3x40A/.test(yz) && /3x2,5 NYAF/.test(yz) && /3x4 NYAF/.test(yz) && /3x10 NYAF/.test(yz));
t('gerekmiyorsa çizilmez', S.kompTekHatCiz({}, { komp: Object.assign({}, K, { gerekli: false }), ayar: {} }) === null);
t('komp yoksa çizilmez', S.kompTekHatCiz({}, { ayar: {} }) === null);
const C = require('./calc.js'), lst = [['A', 12000], ['B', 40000], ['C', 80000]];
const hes = g => { const pr = { ad: 't', tur: 'Yeni', ayar: { kompBaz: g }, aboneler: [{ ad: 'D1', cins: 'TİCARETHANE', durum: 'Yeni', hatlar: [{ ad: 'p', tip: 'Priz', guc: 2000, adet: 1 }] }] }; try { return (C.hesapla ? C.hesapla(pr) : C.hesap(pr)).komp; } catch (e) { return null; } };
lst.forEach(([n, g]) => { const k = hes(g); if (!k) { t('hesap çağrısı ' + n, false); return; }
  t(n + ': reaktif sınıf', g <= 15000 ? k.reaktif.sinif === 'muaf' : g < 50000 ? k.reaktif.sinif === 'uygulanir-50alti' && k.reaktif.endSinir === 33 && k.reaktif.kapSinir === 20 : k.reaktif.sinif === 'uygulanir-50ust' && k.reaktif.endSinir === 20 && k.reaktif.kapSinir === 15, JSON.stringify(k.reaktif));
  t(n + ': tebliğ 50 kVA', k.tebligZorunlu === (g >= 50000)); t(n + ': proje eşiği 9 kW (talep gücü üstü) uygulanır', k.gerekli === (g > 9000)); });
{ const mk = e => ({ ad: 't', tur: 'Yeni', ayar: e === 1 ? { kompEkle: '1' } : {}, aboneler: [{ kompTekHat: e === 2 ? 'evet' : (e === 3 ? 'hayir' : ''), ad: 'DUKKAN', cins: 'TİCARETHANE', durum: 'Yeni', kat: 'Zemin', hatlar: [{ aciklama: 'Priz', adet: '1', guc: '12000', sigorta: '', egri: '', mesafe: '', faz: '' }, { aciklama: 'Klima', adet: '1', guc: '6000', sigorta: '', egri: '', mesafe: '', faz: '' }] }] });
  const h = e => (C.hesapla ? C.hesapla(mk(e)) : C.hesap(mk(e))).komp;
  const k0 = h(0), k1 = h(1), k2 = h(2), k3 = h(3);
  t('ticarethane aday bulunur', !!k0.ekAday, JSON.stringify([k0.ekAday, k0.P, k0.Pk]));
  t('talep gücü 9 kW üstü ticarethane: zorunlu (SEDAŞ)', k0.P > 9000 ? k0.gerekli : !k0.gerekli);
  t('abone kartında Evet: kompanzasyon eklenir ve baz o abone', k2.ekle && k2.gerekli && k2.abone === 'DUKKAN' && k2.sorulacak.length === 0, JSON.stringify([k2.ekle, k2.abone, k2.sorulacak]));
  t('abone kartında Hayır: eklenmez, soru kapanır', !k3.ekle && !k3.gerekli && k3.sorulacak.length === 0);
  t('yanıtsız: sorulacak listesinde', k0.sorulacak.length === 1);
  t('düğme açıkken kompanzasyon eklenir', k1.ekle && k1.gerekli && k1.kademeler.length > 0, JSON.stringify([k1.ekle, k1.gerekli]));
}
{
  const Kk = { gerekli: true, Qk: 14, Qc: 13.5, kademeler: [5, 2.5, 2.5, 1.5, 1.5, 1], ctPrimer: 100, ck: 0.04 };
  const Ek = S.kompTekHatCiz({}, { komp: Kk, ayar: { U3: 400, kompYapi: '1' } });
  const yk = Ek.filter(e => e.t === 'T').map(e => e.s).join('|');
  t('karma: 12 kademe, 3 mono kondansatör (0,83) ve 3 şönt reaktör', /12 kademeli/.test(yk) && (yk.match(/0,83 kVAr/g) || []).length === 3 && (yk.match(/ŞR\d/g) || []).length === 3, yk.slice(0, 300));
  t('karma: monofaze sigorta 1x10A ve reaktör 1x16A', /1x10A/.test(yk) && /1x16A/.test(yk));
  t('karma: SVC sürücü 4,5 kVAr ve 3x40 A TMŞ + 10 mm² (mono dahil akım)', /SVC SÜRÜCÜ\s+4,5/.test(yk) && /3x40 A TMŞ/.test(yk) && /3x10 mm² NYY/.test(yk));
  t('karma kapalı: mono/reaktör yok', !/ŞR1/.test(Ek.length && S.kompTekHatCiz({}, { komp: Kk, ayar: { U3: 400 } }).filter(e => e.t === 'T').map(e => e.s).join('|')));
}
{
  const mk2 = (faz, yapi) => ({ ad: 't', tur: 'Yeni', ayar: Object.assign({ kompEkle: '1' }, yapi === undefined ? {} : { kompYapi: yapi }), aboneler: [{ kompTekHat: 'evet', ad: 'DUKKAN', cins: 'TİCARETHANE', durum: 'Yeni', kat: 'Zemin', hatlar: [{ aciklama: 'Priz', adet: '1', guc: '12000', sigorta: '', egri: '', mesafe: '', faz: '' }, { aciklama: 'Klima', adet: '1', guc: '6000', sigorta: '', egri: '', mesafe: '', faz: faz }] }] });
  const hh = (f, y) => (C.hesapla ? C.hesapla(mk2(f, y)) : C.hesap(mk2(f, y))).komp;
  const a0 = hh('', undefined), a1 = hh('RST', undefined), a2 = hh('', '0'), a3 = hh('RST', '1');
  t('faz dengesi: tek fazlı yük payı %100 → monofaze önerilir ve otomatik açılır', a0.monoOneri.oner && a0.karma && a0.denetim.some(d => /monofaze kondansatör/.test(d)), JSON.stringify(a0.monoOneri));
  t('faz dengesi: Klima RST iken pay %67 (priz tek faz) → yine önerilir', a1.monoOneri.pay > 0.6 && a1.monoOneri.pay < 0.7, JSON.stringify(a1.monoOneri));
  t('Hayır seçimi öneriyi kapatır ama uyarı kalır', a2.monoOneri.oner && !a2.karma);
  t('Evet seçimi önerisiz de açar', a3.karma);
}
{
  const mk3 = (ayar, hatlar) => ({ ad: 't', tur: 'Yeni', ayar: Object.assign({ kompEkle: '1' }, ayar), aboneler: [{ kompTekHat: 'evet', ad: 'DUKKAN', cins: 'TİCARETHANE', durum: 'Yeni', kat: 'Zemin', hatlar: hatlar.map(g => ({ aciklama: 'Priz', adet: '1', guc: String(g), sigorta: '', egri: '', mesafe: '', faz: '' })) }] });
  const hk = (ay, h) => (C.hesapla ? C.hesapla(mk3(ay, h)) : C.hesap(mk3(ay, h))).komp;
  const d1 = hk({}, [6000, 6000, 6000]), d2 = hk({ kompBaz: 12000 }, [6000, 6000, 6000]), d3 = hk({ kompSvc: '1' }, [12000, 6000]);
  t('dengelenebilir: tek fazlı pay yüksek ama dengesizlik düşük → trifaze yeter, öneri yok', d1.monoOneri.durum === 'yeter' && !d1.karma && !d1.denetim.some(x => /monofaze kondansatör önerilir/.test(x)), JSON.stringify(d1.monoOneri));
  t('faz verisi yok → ölçüt sağlanamadı uyarısı, öneri yok', d2.monoOneri.durum === 'veriyok' && !d2.karma && d2.denetim.some(x => /Ölçüt sağlanamadı/.test(x)), JSON.stringify(d2.monoOneri));
  t('şönt reaktör otomatik gelmez, yalnız elle; ölçüm uyarısı her zaman', !d1.svc && d3.svc && d1.denetim.some(x => /Şönt reaktör \/ SVC otomatik eklenmez/.test(x)));
  const Ks = { gerekli: true, Qk: 14, Qc: 13.5, kademeler: [5, 2.5, 2.5, 1.5, 1.5, 1], ctPrimer: 100, ck: 0.04, karma: true, svc: false };
  const ys = S.kompTekHatCiz({}, { komp: Ks, ayar: { U3: 400 } }).filter(e => e.t === 'T').map(e => e.s).join('|');
  t('yalnız mono: 9 kademe, şönt reaktör/SVC yok', /9 kademeli/.test(ys) && !/ŞR1|SVC SÜRÜCÜ/.test(ys) && (ys.match(/0,83 kVAr/g) || []).length === 3, ys.slice(0, 200));
}
{
  const mk4 = (ayar, sor) => ({ ad: 't', tur: 'Yeni', ayar: ayar, aboneler: [{ kompTekHat: sor || '', ad: 'DUKKAN', cins: 'TİCARETHANE', durum: 'Yeni', kat: 'Zemin', hatlar: [{ aciklama: 'Priz', adet: '1', guc: '12000', sigorta: '', egri: '', mesafe: '', faz: '' }, { aciklama: 'Klima', adet: '1', guc: '6000', sigorta: '', egri: '', mesafe: '', faz: '' }] }] });
  const H = (ay, sor) => (C.hesapla ? C.hesapla(mk4(ay, sor)) : C.hesap(mk4(ay, sor)));
  const r1 = H({}, ''), r2 = H({}, 'evet'), r3 = H({ kompBaz: 48000, kompEsik: 10 }, '');
  t('Kontrol sekmesi: cevapsız kompTekHat uyarısı', (r1.kontrol || []).some(q => q.grup === 'KOMPANZASYON' && q.seviye === 'UYARI' && /cevapsız/.test(q.ad)), JSON.stringify((r1.kontrol || []).filter(q => q.grup === 'KOMPANZASYON').map(q => q.ad)));
  t('Kontrol sekmesi: soru cevaplanınca uyarı kalkar', !(r2.kontrol || []).some(q => /cevapsız/.test(q.ad)));
  t('Kontrol sekmesi: kompanzasyon bilgi satırı', (r2.kontrol || []).some(q => q.grup === 'KOMPANZASYON' && q.ad === 'Kompanzasyon'));
  t('mono önerisi ana besleme dengesizliğini de gösterir', typeof r2.komp.monoOneri.anaDeng === 'number' && typeof r2.komp.monoOneri.aboneDeng === 'number', JSON.stringify(r2.komp.monoOneri));
  const k3 = r3.komp;
  t('kademeler 1,1,2,2,3,3,3,5,5,5 (Qc ≈ 29): standart kondansatör toplamlarına ayrıştırılır', JSON.stringify(k3.kademeler) === '[1,1,2,2,3,3,3,5,5,5]' && JSON.stringify(k3.kondansator) === '[[1],[1],[1.5,0.5],[1.5,0.5],[2.5,0.5],[2.5,0.5],[2.5,0.5],[5],[5],[5]]', JSON.stringify([k3.kademeler, k3.kondansator]));
  t('her ayrışma kademe gücüne eşit, hepsi katalog serisinde', k3.kademeler.every((v, i) => Math.abs(k3.kondansator[i].reduce((a, b) => a + b, 0) - v) < 1e-9 && k3.kondansator[i].every(z => [0.5, 1, 1.5, 2.5, 5, 7.5, 10, 12.5, 15, 20, 25].includes(z))));
  const ek = S.kompTekHatCiz({}, { komp: Object.assign({ gerekli: true, Qk: 12, Qc: 10, ctPrimer: 100, ck: 0.04 }, { kademeler: k3.kademeler, kondansator: k3.kondansator }), ayar: { U3: 400 } }).filter(e => e.t === 'T').map(e => e.s).join('|');
  t('tek hat: ayrışma etiketi (1,5+0,5) çizilir', /\(1,5\+0,5\)/.test(ek) && /\(2,5\+0,5\)/.test(ek), ek.slice(0, 200));
}
console.log(ok + ' geçti, ' + hata + ' hata');
