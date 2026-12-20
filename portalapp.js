process.chdir(__dirname);   // v134: SEDAŞ portal doldurucusu (yer imi) yapay portal sayfasında: önizleme, güven, yalnız onaylananların yazılması
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1300, height: 900 } }), er = [];
  p.on('pageerror', e => er.push(e.message));
  await p.goto('file://' + __dirname + '/altin/portal_mock.html');
  // yayımlanan derlemedeki yer imi (javascript: adresi) çalıştırılır
  const html = fs.readFileSync(__dirname + '/tuelsan_proje.html', 'utf8'), m = html.match(/var BOOKMARKLET = ("(?:[^"\\]|\\.)*")/) || html.match(/("javascript:[^"]+")/);
  if (!m) { console.log('hata', ['derlemede yer imi bulunamadı']); await b.close(); return; }
  const js = decodeURIComponent(JSON.parse(m[1]).replace(/^javascript:/, ''));
  await p.evaluate(js);
  const veri = 'TUELSAN1§Gerilim=>Alçak Gerilim§Talep türü=>Yeni Bağlantı§Tesisat No=>4000001§Kofre No=>K-1§Kurulu Güç Kırılımı=>15 - 50 kW§Açıklama=>Elektrik projesi - kurulu güç 26,00 kW§Adına Başvurulan Kişi/Kurum=>ÖRNEK KİŞİ§Adına Başvurulan Telefon=>5000000000§Ada=>101§Parsel=>7§İl=>SAKARYA§İlçe=>ÖRNEKİLÇE§Mahalle=>ÖRNEK§Cadde / Sokak=>DENEME§Dış Kapı No (Bina)=>12§Cadde=>DENEME§Sokak=>';
  await p.fill('#tuelsan-panel textarea', veri);
  await p.click('#tuelsan-panel button:has-text("Eşleştir")');
  const on = await p.evaluate(() => ({ yazilan: ['a1', 'a2', 'ac', 'b1', 'b2', 'b3'].filter(i => document.getElementById(i).value).length, satir: document.querySelectorAll('#tuelsan-panel input[type=checkbox][data-i]').length,
    isaretsiz: Array.from(document.querySelectorAll('#tuelsan-panel input[type=checkbox][data-i]')).filter(c => !c.checked).map(c => c.closest('label').textContent.slice(0, 40)), metin: document.querySelector('#tuelsan-panel').textContent }));
  console.log('önizlemede yazılan', on.yazilan, '· satır', on.satir, '· işaretsiz', JSON.stringify(on.isaretsiz));
  if (on.yazilan !== 0) er.push('önizlemede alan yazıldı');
  if (!/Henüz hiçbir şey yazılmadı/.test(on.metin)) er.push('önizleme notu yok');
  if (!on.isaretsiz.some(x => /Telefon/.test(x))) er.push('düşük güvenli Telefon eşleşmesi işaretsiz gelmeli');
  await p.click('#tuelsan-panel button:has-text("Seçilileri doldur")');
  const r = await p.evaluate(() => ({ g: document.querySelector('input[value=AG]').checked, tt: document.getElementById('tt').selectedOptions[0].text, a1: a1.value, ac: ac.value, b1: b1.value, b2: b2.value, b3: b3.value, il: il.value, dk: dk.value, ch: window.changes, sonuc: document.querySelector('#tuelsan-panel').textContent }));
  console.log(JSON.stringify(Object.assign({}, r, { sonuc: r.sonuc.slice(0, 160) })));
  if (!(r.g && r.tt === 'Yeni Bağlantı' && r.a1 === '4000001' && r.b1 === 'ÖRNEK KİŞİ' && r.b3 === '101' && r.il === 'SAKARYA')) er.push('yüksek güvenli alanlar yazılmadı');
  if (r.b2 !== '') er.push('işaretsiz düşük güvenli alan yazıldı: ' + r.b2);
  if (r.dk !== '99') er.push('dolu alanın üzerine yazıldı');
  if (!/yazılmadı \(önizlemede seçilmedi\)/.test(r.sonuc)) er.push('sonuçta atlanan alan gösterilmedi');
  await b.close();
  console.log('hata', er);
})();
