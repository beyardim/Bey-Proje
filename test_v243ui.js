// v243 ekran: paralel çiz, düzenle, boya, bilgi, çoğalt, PDF/DXF (gerçek tık)
let pw; try { pw = require('playwright'); } catch (e) { console.log('playwright yok, atlandı'); process.exit(0); }
process.chdir(__dirname); process.env.LC_ALL = process.env.LANG = 'C.UTF-8'; const fs = require('fs'), Q = process.env.BEY_SHOT || '/tmp/v243_';
(async () => {
  let ok = 0, ht = 0; const T = (a, k, x) => { if (k) ok++; else { ht++; console.log('HATA', a, x === undefined ? '' : JSON.stringify(x).slice(0, 700)); } };
  const ab = (uid, ad, kat, cins) => ({ uid, ad, kat, cins: cins || 'KONUT', durum: 'Yeni', faz: 'Trifaze', hatlar: [{ uid: uid + 'h', sorti: 5, tur: 'Işık', guc: 100, adet: 1, sigorta: 10 }] });
  fs.writeFileSync('/tmp/v243_y.json', JSON.stringify({ format: 'bey-proje-yedek', surum: 3, projeler: [{ id: 'pt232', ad: 'Ayna deneme', il: 'Kocaeli', aboneler: [ab('a1', 'Daire 1', 'Zemin'), ab('a2', 'Daire 2', 'Zemin'), ab('a3', 'Daire 3', '1. Kat'), ab('a4', 'Daire 4', '1. Kat')] }] }));
  const b = await pw.chromium.launch(), cx = await b.newContext({ viewport: { width: 1534, height: 900 }, acceptDownloads: true }), p = await cx.newPage(), er = []; p.on('pageerror', e => er.push(e.message)); p.on('console', m => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && er.push(m.text())); const bek = n => p.waitForTimeout(n || 400), ic = s => p.$eval(s, e => e.innerText);
  const indir = async s => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), (async () => { await p.click(s); await bek(700); if (await p.$('dialog[open]')) { if (process.env.DBG) console.log(await p.$$eval('dialog[open] button', e => e.map(x => x.innerText))); await p.evaluate(() => { const L = [...document.querySelectorAll('dialog[open] button')]; (L.find(b => /yine de|devam|indir/i.test(b.innerText)) || L[L.length - 1]).click(); }); } })()]); const y = '/tmp/v243_' + d.suggestedFilename(); await d.saveAs(y); return y; };
  await p.goto('file://' + __dirname + '/t.html'); await bek(1500); await p.setInputFiles('#dosyaSec', '/tmp/v243_y.json'); await bek(1200); await p.$eval('#tabs [data-tab=kutuphane]', e => e.click()); await bek(500);
  await p.evaluate(() => { const L = [...document.querySelectorAll('button')].filter(e => e.innerText.trim() === 'Aç'); (L.find(e => { let k = e; while (k && !/abone/.test(k.innerText)) k = k.parentElement; return k && /Ayna deneme/.test(k.innerText); }) || L[0]).click(); }); await bek(900); await p.$eval('#tabs [data-tab=tplan]', e => e.click()); await bek(700);
  await p.setInputFiles('#tpDosya', __dirname + '/altin/dxf/v229_iki_ayna.dxf'); await p.waitForSelector('[data-act=tpYeniEkle]', { timeout: 30000 }); await p.click('[data-act=tpYeniEkle]'); await p.waitForSelector('.tp-serit', { timeout: 60000 }); await bek(2500);
  const sem = () => p.evaluate(() => window.__tpSemboller()), say = () => p.$eval('#linSay', e => e.hidden ? 0 : +e.textContent.replace(/\D/g, '')), top = () => p.evaluate(() => (document.querySelector('.toast') || document.querySelector('#toast') || {}).innerText || '');
  const nok = (x, y) => p.evaluate(([x, y]) => { const e = window.__tpEkr(x, y), r = document.querySelector('#tpTuval').getBoundingClientRect(); return [r.left + e[0], r.top + e[1]]; }, [x, y]), tik = async (x, y) => { const e = await nok(x, y); await p.mouse.move(e[0], e[1]); await p.mouse.click(e[0], e[1]); await bek(120); };
  const kom = () => p.innerText('#tpKomut'), ara = () => p.evaluate(() => (document.querySelector('.toast') || {}).innerText || ''); await p.click('[data-act=tamEkran]'); await bek(600);



  const pc = require('./gece/plan_ciz.js'), x0 = pc.kur('v229_iki_ayna')[0], D = require('./linyeduzen.js'), K = require('./kat.js'), O = K.odalar(x0.Mi), git = async (x, y, n) => { const e = await nok(x, y); await p.mouse.move(e[0], e[1]); await bek(n || 120); return e; };

  await p.click('[data-act=linMod][data-m=elle]'); await bek(300); let s = await sem(); const l = s.findIndex(q => q.t === 'lamba'), q0 = s[l], o = O.find(o => q0.x > o.x1 && q0.x < o.x2 && q0.y > o.y1 && q0.y < o.y2), yer = D.armYer(x0.Mi, o, 1).merkez;
  // lambayı ortadan kaydır, Hatları düzenle önce ortalar
  const e = await git(q0.x, q0.y, 80); await p.mouse.down(); const f = await nok(q0.x + 0.9, q0.y + 0.9); await p.mouse.move(f[0], f[1], { steps: 5 }); await p.mouse.up(); await bek(500); s = await sem(); T('lamba kaydı', Math.hypot(s[l].x - q0.x, s[l].y - q0.y) > 0.6, s[l]);
  await p.click('[data-act=hatDuzen]'); await bek(7000); s = await sem(); T('düzenle önce ortalar', Math.hypot(s[l].x - yer[0], s[l].y - yer[1]) < 0.02, [s[l], yer]); await p.screenshot({ path: Q + '1_duzen.png' }); await p.keyboard.press('Control+z'); await bek(700); s = await sem(); T('tek Ctrl+Z', Math.hypot(s[l].x - q0.x, s[l].y - q0.y) > 0.6);
  await p.click('.sr-yer summary'); await bek(200); await p.click('.sr-yer [data-act=armOrtaAyar]'); await bek(500); const a1 = await sem(); await p.click('[data-act=hatDuzen]'); await bek(7000); s = await sem(); T('ayar kapalıyken lamba yerinde', Math.hypot(s[l].x - a1[l].x, s[l].y - a1[l].y) < 0.001, [a1[l], s[l]]);
  T('JS hatası yok', !er.length, er); await b.close(); console.log(ok + ' geçti, ' + ht + ' hata'); process.exit(ht ? 1 : 0);
})().catch(e => { console.log('HATA', e.message.slice(0, 900)); process.exit(1); });
