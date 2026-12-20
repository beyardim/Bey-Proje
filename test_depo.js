process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
// Depolama testleri (v131): belge sınırı, sıkıştırma, parçalama, özet ile bozulma tespiti, proje bütünlük denetimi, büyük proje başarımı.
const path = require('path'), fs = require('fs');
const D = require(path.join(__dirname, 'depo.js')), C = require(path.join(__dirname, 'calc.js'));
let ok = 0, hata = 0;
const t = (ad, k, ek) => { if (k) ok++; else { hata++; console.log('HATA', ad, ek == null ? '' : ek); } };
(async () => {
  // 1) temel
  t('bayt: Türkçe karakter UTF-8 2 bayt', D.bayt('ğüşİöç') === 12);
  t('özet sabit ve 8 hane', D.ozetAl('BEY PROJE') === D.ozetAl('BEY PROJE') && /^[0-9a-f]{8}$/.test(D.ozetAl('x')));
  t('özet tek karakter farkını yakalar', D.ozetAl('{"a":1}') !== D.ozetAl('{"a":2}'));
  t('sıkıştırma var (Node 18+ / tarayıcı)', D.gzVar());
  const s0 = 'çok tekrarlı metin '.repeat(1000), gz = await D.sikistirStr(s0);
  t('gzip gidiş-dönüş', gz.startsWith('gz1:') && await D.acStr(gz) === s0);
  t('gzip küçültür', D.bayt(gz) < D.bayt(s0) / 10, D.bayt(gz));
  t('düz metin acStr ile aynen döner', await D.acStr('abc') === 'abc');
  // 2) belge hazırlama: küçük → düz, büyük sıkıştırılabilir → veriGz, büyük sıkıştırılamaz → parçalı
  const kucuk = JSON.stringify({ aboneler: [{ ad: 'D1' }] });
  let b = await D.belgeHazirla(kucuk);
  t('küçük: düz veri', b.ana.veri === kucuk && !b.parcalar.length && b.ana.ozet === D.ozetAl(kucuk));
  const buyuk = JSON.stringify({ aboneler: Array.from({ length: 3000 }, (_, i) => ({ ad: 'Daire ' + i, kat: (i % 20) + '. Kat', hatlar: [{ aciklama: 'Priz', adet: '7', guc: '2100', sigorta: '16' }] })) });
  t('büyük proje sınırı aşar', D.bayt(buyuk) > D.DEPO_SINIR, D.bayt(buyuk));
  b = await D.belgeHazirla(buyuk);
  t('büyük: sıkıştırılmış tek belge', typeof b.ana.veriGz === 'string' && !b.parcalar.length && D.bayt(b.ana.veriGz) <= D.DEPO_SINIR, D.bayt(b.ana.veriGz || ''));
  t('büyük: geri kurulur', await D.belgeAc(b.ana, () => null) === buyuk);
  // sıkıştırılamaz (rastgele) 700 KB → parçalar
  const r = require('crypto').randomBytes(520000).toString('base64');   // rastgele: gzip küçültemez
  const rj = JSON.stringify({ aboneler: [], cizim: r });
  b = await D.belgeHazirla(rj);
  t('sıkıştırılamaz: parçalı', b.ana.parca >= 2 && b.parcalar.length === b.ana.parca, b.ana.parca);
  t('her parça sınırın altında', b.parcalar.every(p => D.bayt(p) <= D.DEPO_SINIR));
  t('parçalar birleşir', await D.belgeAc(b.ana, k => b.parcalar[k]) === rj);
  let e1 = null; try { await D.belgeAc(b.ana, k => k === 1 ? undefined : b.parcalar[k]); } catch (e) { e1 = e.message; }
  t('eksik parça yakalanır', /eksik parça/.test(e1 || ''), e1);
  // bozulma: tek karakter değişirse özet tutmaz
  const boz = Object.assign({}, (await D.belgeHazirla(kucuk)).ana, { veri: kucuk.replace('D1', 'D2') });
  let e2 = null; try { await D.belgeAc(boz, () => null); } catch (e) { e2 = e.message; }
  t('bozulma (özet) yakalanır', /özet tutmuyor/.test(e2 || ''), e2);
  // eski kayıt (özetsiz düz veri) okunur: geriye dönük uyum
  t('eski kayıt (özet yok) okunur', await D.belgeAc({ veri: kucuk }, () => null) === kucuk);
  // 3) proje denetimi
  t('geçerli proje', D.projeDenetle(kucuk).ok);
  t('bozuk JSON', !D.projeDenetle('{"aboneler":[').ok);
  t('proje olmayan JSON', !D.projeDenetle('[1,2]').ok && !D.projeDenetle('{"x":1}').ok);
  t('AG bağlantı projesi geçerli', D.projeDenetle('{"agb":{}}').ok);
  // 4) gerçek örnek projeler: gidiş-dönüş ve aynı hesap sonucu
  for (const f of fs.readdirSync(path.join(__dirname, 'altin/projeler'))) {
    const v = fs.readFileSync(path.join(__dirname, 'altin/projeler', f), 'utf8'), P = JSON.parse(v), s = JSON.stringify(P);
    const bh = await D.belgeHazirla(s), geri = await D.belgeAc(bh.ana, k => bh.parcalar[k]);
    t(f + ' gidiş-dönüş', geri === s);
    t(f + ' aynı icmal', JSON.stringify(C.hesapla(JSON.parse(geri)).icmal) === JSON.stringify(C.hesapla(P).icmal));
  }
  // 5) başarım: 200 aboneli büyük proje (02 örneğinden çoğaltılmış)
  const P2 = JSON.parse(fs.readFileSync(path.join(__dirname, 'altin/projeler/02_buyuk_apartman.json'), 'utf8')), ab = P2.aboneler;
  while (P2.aboneler.length < 200) P2.aboneler = P2.aboneler.concat(JSON.parse(JSON.stringify(ab)));
  P2.aboneler = P2.aboneler.slice(0, 200);
  let t0 = process.hrtime.bigint(); const s2 = JSON.stringify(P2); const tJ = Number(process.hrtime.bigint() - t0) / 1e6;
  t0 = process.hrtime.bigint(); const b2 = await D.belgeHazirla(s2); const tG = Number(process.hrtime.bigint() - t0) / 1e6;
  t0 = process.hrtime.bigint(); await D.belgeAc(b2.ana, k => b2.parcalar[k]); const tA = Number(process.hrtime.bigint() - t0) / 1e6;
  t0 = process.hrtime.bigint(); C.hesapla(P2); const tH = Number(process.hrtime.bigint() - t0) / 1e6;
  console.log('başarım 200 abone:', (D.bayt(s2) / 1024).toFixed(0) + ' KB', 'JSON ' + tJ.toFixed(1) + ' ms', 'hazırla ' + tG.toFixed(1) + ' ms', 'aç ' + tA.toFixed(1) + ' ms', 'hesap ' + tH.toFixed(1) + ' ms', b2.ana.veriGz ? 'gzip ' + (D.bayt(b2.ana.veriGz) / 1024).toFixed(0) + ' KB' : 'düz');
  t('200 abone: kaydetme hazırlığı < 500 ms', tG < 500, tG);
  console.log(ok + ' geçti, ' + hata + ' hata');
  process.exitCode = hata ? 1 : 0;
})();
