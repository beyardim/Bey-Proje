process.chdir(__dirname);   // v134: derlenen tek HTML — her satır içi betik sözdizimi bakımından geçerli mi, yer tutucu kalmış mı, yer imi derlenmiş mi
const fs = require('fs'), path = require('path');
let ok = 0, hata = 0; const t = (ad, k, ek) => { if (k) ok++; else { hata++; console.log('HATA', ad, ek == null ? '' : ek); } };
const h = fs.readFileSync(path.join(__dirname, 'tuelsan_proje.html'), 'utf8');
const ss = [...h.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*text\/plain)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
// v226: gömülü paratoner sayfası (base64 metin) çözülür, içindeki betikler ayrıca denetlenir
{ const g = (h.match(/<script type="text\/plain" id="prtKaynak">([^<]*)</) || [])[1], ic = g ? Buffer.from(g, 'base64').toString() : '', bt = [...ic.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]); t('gömülü paratoner sayfası', bt.length >= 3 && /window\.BEY_DXF/.test(ic) && !/import\(/.test(ic), bt.length); bt.forEach((s, i) => { try { new Function(s); t('paratoner betik ' + i, true); } catch (e) { t('paratoner betik ' + i + ' sözdizimi', false, e.message); } }); }
t('en az bir satır içi betik', ss.length > 0, ss.length);
ss.forEach((s, i) => { try { new Function(s); t('betik ' + i + ' sözdizimi', true); } catch (e) { t('betik ' + i + ' sözdizimi', false, e.message); } });
t('yer tutucu kalmadı', !/%%[A-Z]+%%/.test(h), (h.match(/%%[A-Z]+%%/) || [])[0]);
const bm = h.match(/var BOOKMARKLET = ("(?:[^"\\]|\\.)*")/);
t('yer imi var', !!bm);
if (bm) { const js = decodeURIComponent(JSON.parse(bm[1]).replace(/^javascript:/, '')); try { new Function(js); t('yer imi sözdizimi', true); } catch (e) { t('yer imi sözdizimi', false, e.message); } }
console.log(ok + ' geçti, ' + hata + ' hata');
process.exitCode = hata ? 1 : 0;
