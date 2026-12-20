process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
// Yerleşim tutarlılığı (v132): tek okuma turuna geçen tablo sığdırma (kart görünümü) ve çizim genişliği kararları, sayfa durduktan sonra
// baştan ölçülen değerlerle aynı mı? Her sekme, iki ekran genişliği (masaüstü 1440, telefon 390), örnek projeler; içerik değişince ve
// pencere daralınca da denetlenir. Son satır: hata [...]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), er = [];
  for (const [gen, yuk] of [[1440, 1000], [390, 844]]) {
    const p = await b.newPage({ viewport: { width: gen, height: yuk } });
    await p.route('**/cdn.jsdelivr.net/**', r => r.abort()); await p.route('**/fonts.googleapis.com/**', r => r.abort());
    p.on('pageerror', e => er.push(gen + ': ' + e.message));
    await p.addInitScript(()=>{try{localStorage.setItem('bey-gorunum','uzman')}catch(e){}});   /* v161: bu test uzman alanlarını kullanır */
await p.goto('file://' + __dirname + '/t.html'); await p.waitForTimeout(1200);
    const denetle = async (yer) => {
      await p.waitForTimeout(450);   // boyut gözlemcisi gecikmesi (120 ms) + kare
      const r = await p.evaluate(() => {
        const main = document.querySelector('#main'), out = { tablo: 0, kart: 0, zoom: 0, fark: [] };
        main.querySelectorAll('.scroll > table').forEach((t, i) => {
          if (!t.offsetParent) return;   // gizli (kapalı ayrıntı) tablo ölçülemez
          out.tablo++; const k = t.classList.contains('kart'); if (k) out.kart++;
          t.classList.remove('kart'); const tas = t.scrollWidth > t.parentNode.clientWidth + 1; if (k) t.classList.add('kart');
          if (tas !== k) out.fark.push('tablo ' + i + ' kart=' + k + ' ölçüm=' + tas + ' (' + (t.querySelector('th') || {}).textContent + ')');
        });
        main.querySelectorAll('[data-zoom]').forEach((z, i) => {
          if (!z._olc || !z.offsetParent) return; out.zoom++;
          const a = z.querySelector('.zoom-alan'), w = a ? a.clientWidth || z.clientWidth : 0;
          if (z._sonW != null && w !== z._sonW) out.fark.push('çizim ' + i + ' genişlik ' + z._sonW + ' → ' + w);
        });
        return out;
      });
      console.log(gen + 'px', yer.padEnd(28), 'tablo', r.tablo, 'kart', r.kart, 'çizim', r.zoom, r.fark.length ? 'FARK ' + r.fark.join('; ') : 'tutarlı');
      r.fark.forEach(f => er.push(gen + ' ' + yer + ': ' + f));
    };
    const ornekler = await p.$$eval('#projSec option', o => o.map(x => x.value).filter(v => v));
    for (const o of ornekler.slice(0, 3)) {
      await p.selectOption('#projSec', o); await p.waitForTimeout(700);
      for (const s of ['proje', 'aboneler', 'icmal', 'sema', 'zayif', 'hesap', 'kontrol', 'cikti']) {
        const btn = await p.$('#tabs [data-tab=' + s + ']'); if (!btn || !(await btn.isVisible())) continue;
        await btn.click(); await denetle(o.slice(0, 10) + ' ' + s);
      }
    }
    // içerik değişimi: aboneler sekmesinde hat açıklaması uzatılır (tablo genişleyebilir), sonra kısaltılır
    await p.$eval('#tabs [data-tab=aboneler]',e=>e.click()); await p.waitForTimeout(400);
    const alan = await p.$('input[data-bind$=".aciklama"]');
    if (alan) { await alan.fill('Çok uzun bir açıklama metni '.repeat(4)); await denetle('içerik uzadı'); await alan.fill('Priz'); await denetle('içerik kısaldı'); }
    // pencere genişliği değişimi
    await p.setViewportSize({ width: gen === 1440 ? 900 : 360, height: yuk }); await denetle('pencere daraldı');
    await p.setViewportSize({ width: gen, height: yuk }); await denetle('pencere eski hâline');
    await p.close();
  }
  await b.close();
  console.log('hata', er);
})();
