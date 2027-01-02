// gece 2027-01-02, iş 5 ekran: kural tablosunda "[object Object]" yok, ondalık virgüllü; zayıf akım malzeme listesinin adları tek satır; evrak adları Türkçe
const E = require('./gece/ekran.js');
E.kos({ sekme: 'proje' }, async X => {
  const p = X.p, T = X.T, sk = async t => { await p.$eval('#tabs [data-tab=' + t + ']', e => e.click()); await X.bek(700); };
  const k = await p.$$eval('#kuralPanel td.n', a => a.map(e => e.textContent)); T('kural değerleri okunur', k.length > 40 && !k.some(t => /object|undefined|NaN/.test(t)), k.filter(t => /object|undefined|NaN/.test(t))); T('tabloda ondalık virgül', k.some(t => /\[3; 0,45\]/.test(t)) && !k.some(t => /\[\d+; 0\.\d/.test(t)));
  await sk('zayif'); const m = await p.$$eval('#zaMalz tbody tr', a => a.map(r => [r.cells[0].textContent, r.getBoundingClientRect().height])); T('malzeme adları tek satırda', m.length > 10 && m.every(r => r[1] < 48), m.filter(r => r[1] >= 48));
  await sk('cikti'); const e = await p.$$eval('[data-act=evrak]', a => a.map(b => [b.textContent, b.dataset.ad])); T('evrak adları Türkçe', e.length === 5 && e[0][0] === 'Proje onay başvuru dilekçesi' && e[3][0] === 'Mühendislik hizmet sözleşmesi', e); T('dosya adları aynı', e[0][1] === '01_Proje_Onay_Basvuru_Dilekcesi.docx', e[0]);
});
