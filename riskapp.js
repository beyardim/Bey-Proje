process.chdir(__dirname);   // v134: risk düzeltmeleri arayüzde — kopyayı ayır / geri bağla, asma kat, EMO katsayı yılı uyarısı, GES tek faz sınırı
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), os = require('os');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 1100 } }), er = [];
  await p.route('**/cdn.jsdelivr.net/**', r => r.abort()); await p.route('**/fonts.googleapis.com/**', r => r.abort());
  p.on('pageerror', e => er.push(e.message));
  await p.addInitScript(()=>{try{localStorage.setItem('bey-gorunum','uzman')}catch(e){}});   /* v161: bu test uzman alanlarını kullanır */
await p.goto('file://' + __dirname + '/t.html'); await p.waitForTimeout(1200);
  // tekrarlı katlı proje içe aktar
  const hat = (a, n, g, s) => ({ aciklama: a, adet: String(n), guc: String(g), sigorta: String(s) });
  const P = { ad: 'Risk testi', tur: 'Yeni abonelik', aboneler: [{ ad: 'D-1', kat: '1. Kat', cins: 'KONUT', durum: 'Yeni', hatlar: [hat('Priz', 6, 1800, 16), hat('Aydınlatma', 6, 600, 10)], katTanim: 'k1' }],
    katlar: [{ id: 'k1', ad: 'Normal', tip: 'Normal', bas: '1. Kat', sayi: '3' }] };
  const dosya = path.join(os.tmpdir(), 'bey_risk_proje.json'); fs.writeFileSync(dosya, JSON.stringify(P));
  await p.setInputFiles('#dosyaSec', dosya); await p.waitForTimeout(1500);
  await p.$eval('#tabs [data-tab=aboneler]',e=>e.click()); await p.waitForTimeout(500);
  const liste = await p.$$eval('[data-act=abSec]', l => l.map(x => x.textContent));
  console.log('aboneler', liste.length, liste.map(x => x.slice(0, 30)).join(' | '));
  const kI = liste.findIndex(x => /kopya/.test(x)); if (kI < 0) { er.push('kopya daire yok'); }
  await p.click('[data-act=abSec][data-i="' + kI + '"]'); await p.waitForTimeout(300);
  if (!(await p.$('[data-act=kopyaAyir]'))) er.push('"Bu daireyi ayır" düğmesi yok');
  await p.click('[data-act=kopyaAyir]'); await p.waitForTimeout(500);
  let t = await p.$eval('#abEditor', e => e.textContent);
  if (!/şablondan ayrıldı/.test(t)) er.push('ayrılmış daire bandı yok');
  const adet = await p.$('#abEditor input[data-bind$="hatlar.0.adet"]'); if (!adet) er.push('ayrılan dairede hat düzenlenemiyor'); else { await adet.fill('9'); await p.waitForTimeout(400); }
  const liste2 = await p.$$eval('[data-act=abSec]', l => l.map(x => x.textContent));
  if (liste2.length !== liste.length) er.push('ayırınca daire sayısı değişti: ' + liste.length + ' → ' + liste2.length);
  const deg = await p.$eval('#abEditor input[data-bind$="hatlar.0.adet"]', e => e.value).catch(() => '');
  console.log('ayrıldı · daire sayısı', liste2.length, '· düzenlenen adet', deg);
  if (deg !== '9') er.push('ayrılan dairedeki değişiklik kalmadı');
  await p.click('[data-act=kopyaBagla]'); await p.waitForTimeout(500);
  t = await p.$eval('#abEditor', e => e.textContent);
  if (!/kopyası olarak kendiliğinden oluşturuldu/.test(t)) er.push('geri bağlanınca kopya bandı yok');
  // asma kat seçeneği
  await p.$eval('#tabs [data-tab=proje]',e=>e.click()); await p.waitForTimeout(400); await p.$$eval('#main details', d => d.forEach(x => x.open = true));
  const katSec = await p.$$eval('[data-bind="ayar.panoKat"] option', o => o.map(x => x.value || x.textContent));
  console.log('kat seçenekleri içinde Asma Kat:', katSec.includes('Asma Kat'));
  if (!katSec.includes('Asma Kat')) er.push('kat seçeneklerinde Asma Kat yok');
  // EMO katsayı yılı
  await p.$eval('#tabs [data-tab=proje]',e=>e.click()); await p.waitForTimeout(400);
  await p.$$eval('#main details.panel', d => d.forEach(x => x.open = true));
  const yil = await p.$('[data-bind="M.emo.yil"]'); if (!yil) er.push('tarife yılı alanı yok'); else { await yil.fill('2020'); await p.waitForTimeout(400); }
  const bs = await p.$eval('#bedelSonuc', e => e.textContent).catch(() => '');
  console.log('bedel uyarısı:', bs.slice(0, 120));
  if (!/2020 tarifesine ait/.test(bs)) er.push('eski tarife yılı uyarısı yok');
  // GES tek faz sınırı
  await p.$eval('#tabs [data-tab=ges]',e=>e.click()); await p.waitForTimeout(400);
  const ak = await p.$('[data-bind="ges.aktif"]'); if (ak) { const tag = await ak.evaluate(e => e.tagName); if (tag === 'SELECT') await ak.selectOption({ label: 'Evet' }).catch(async () => { await ak.selectOption('Evet'); }); else await ak.check(); await p.waitForTimeout(600); }
  const kw = await p.$('[data-bind="ges.invKw"]'), faz = await p.$('[data-bind="ges.invFaz"]');
  if (!kw || !faz) er.push('inverter güç / faz alanı yok');
  else { await faz.selectOption({ label: 'Monofaze' }).catch(() => faz.selectOption('Monofaze')); await p.waitForTimeout(300); await kw.fill('6'); await p.waitForTimeout(600); }
  const gt = await p.$eval('#main', e => e.textContent);
  const m = gt.match(/Tek fazlı bağlantı gücü[^]{0,60}/); console.log('GES:', m ? m[0].replace(/\s+/g, ' ').slice(0, 70) : 'satır yok');
  if (!m || !/6,00 kWe > 5 kWe/.test(m[0])) er.push('GES tek faz sınırı satırı yok');
  await b.close();
  console.log('hata', er);
})();
