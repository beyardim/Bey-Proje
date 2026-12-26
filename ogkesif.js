/* Pozlu keşif ve teklif (v213). DOM'suz, Node'da test edilir (test_v213.js).
   Birim fiyatlar programda YOKTUR (TEDAŞ birim fiyat kitabı ücretlidir); kullanıcının yüklediği Excel'den okunur, tarayıcısında kalır.
   Poz numaraları kullanıcının TEDAŞ 2024 keşiflerinden alınmıştır; numarası bilinmeyen kalemde poz boş bırakılır, yüklenen listeden tamamlanır. */
(function (root) {
  'use strict';
  var OG = typeof require === 'function' && typeof module !== 'undefined' ? require('./og.js') : root.TuelsanOG;
  var fy = OG.fy, nm = OG.num;
  // Excel'deki sayı: binlik noktalı, ondalık virgüllü ya da İngilizce yazım, başında boşluk olabilir
  function sayi(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0; var s = String(v == null ? '' : v).replace(/[^\d.,-]/g, ''); if (!s) return 0;
    if (s.indexOf(',') >= 0 && s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.'); else { s = s.replace(/,/g, ''); if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, ''); else if (/^\d{1,3}\.\d{3}$/.test(s)) s = s.replace('.', ''); }
    var n = parseFloat(s); return isFinite(n) ? n : 0;
  }
  // '30.4.1' Excel'de tarihe dönebiliyor (30.04.2001): geri çevrilir
  function poz(v) {
    if (v instanceof Date) { v = new Date(v.getTime() + 432e5); return v.getDate() + '.' + (v.getMonth() + 1) + '.' + v.getFullYear() % 100; } var s = String(v == null ? '' : v).trim(), m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s); if (m) return +m[3] + '.' + +m[2] + '.' + m[1] % 100;
    return s.replace(/\s+/g, '').replace(/\.+$/, '');
  }
  function sade(s) { return String(s == null ? '' : s).toLocaleLowerCase('tr').replace(/,/g, '.').replace(/(\d)\s*[x*]\s*(?=\d)/g, '$1x').replace(/(\d)\s*[şs](?![a-zçğıöşü])/g, '$1').replace(/\s*\/\s*/g, '/').replace(/(\d)\s*kva/g, '$1 kva').replace(/(\d)[.](\d{3})\s*kva/g, '$1$2 kva').replace(/\s+/g, ' ').trim(); }
  // satırlar: [[hücre, …], …] (bir sayfa). Başlık satırını bulur; ikinci satıra bölünmüş başlıkları birleştirir.
  function oku(satirlar) {
    var L = [], K = null, i, j, atla = 0;
    for (i = 0; i < satirlar.length; i++) {
      var r = satirlar[i] || [], b = []; for (j = 0; j < r.length; j++) b.push(sade(typeof r[j] === 'string' ? r[j] : '')); var ip = b.findIndex(function (q) { return /^poz\b/.test(q); }), ia = b.findIndex(function (q) { return /cins|tanım|açıklama|tarif|malzeme(nin)? ad|işin ad/.test(q) && !/fiyat|tutar/.test(q); });
      if (ip >= 0 && ia >= 0) {
        var r2 = (satirlar[i + 1] || []).map(function (q) { return sade(typeof q === 'string' ? q : ''); }), ikili = r2.some(function (q) { return /fiyat|tutar/.test(q); }), ust = '', n = Math.max(b.length, r2.length), H = [];
        for (j = 0; j < n; j++) { if (b[j]) ust = b[j]; H.push(ikili ? ust + ' ' + (r2[j] || '') : b[j] || ''); }
        var bul = function (re, yok) { return H.findIndex(function (q, k) { return k !== ip && k !== ia && re.test(q) && !/tutar|toplam/.test(q) && !(yok && yok.test(q)); }); };
        K = { poz: ip, ad: ia, br: bul(/birim(?!.*(fiyat|bedel))|ölçü/), dem: /demontaj/.test(H.join(' ')) && !H.some(function (q) { return /malzeme.*(fiyat|bedel)/.test(q); }) };
        K.mal = bul(/malzeme.*(fiyat|bedel)/, /nakliye/); K.mon = bul(/montaj.*(fiyat|bedel)/, /demontaj/); K.dmon = bul(/demontaj.*(fiyat|bedel)/); K.nak = bul(/nakliye/); if (K.mal < 0 && !K.dem) K.mal = bul(/fiyat|bedel/, /montaj|nakliye/); atla = ikili ? i + 1 : i; continue;
      }
      if (!K || i <= atla) continue; var p = poz(r[K.poz]), ad = String(r[K.ad] == null ? '' : r[K.ad]).trim(); if (!ad || (!p && ad.length < 4)) continue;
      var q = { poz: /^\d+(\.\d+)+/.test(p) || /^[öo]\.?b\.?f|özel/i.test(p) ? p : '', ad: ad.replace(/\s+/g, ' ').slice(0, 160), br: K.br >= 0 ? String(r[K.br] == null ? '' : r[K.br]).trim() : '' }; if (K.dem) { q.dem = 1; q.mon = K.dmon >= 0 ? sayi(r[K.dmon]) : 0; q.nak = K.nak >= 0 ? sayi(r[K.nak]) : 0; } else { q.mal = K.mal >= 0 ? sayi(r[K.mal]) : 0; q.mon = K.mon >= 0 ? sayi(r[K.mon]) : 0; q.nak = K.nak >= 0 ? sayi(r[K.nak]) : 0; }
      if (q.mal || q.mon || q.nak) L.push(q);
    }
    return L;
  }
  function birlestir(A, B) { var g = {}, o = []; B.concat(A).forEach(function (q) { var k = q.poz + '|' + sade(q.ad) + '|' + (q.dem || 0); if (!g[k]) { g[k] = 1; o.push(q); } }); return o; }
  // kalem için fiyat satırı: poz ön eki ve addaki belirteçler (re: hepsi tutmalı). Poz tutmazsa yalnız adla, tek anlamlıysa.
  function eslesen(F, k) {
    var U = (F || []).filter(function (q) { return !q.dem && k.re && k.re.length && k.re.every(function (r) { return r.test(sade(q.ad)); }); }), P = (k.poz || '').split('|').filter(Boolean), pu = function (q) { return P.some(function (p) { return q.poz === p || q.poz.indexOf(p + '.') === 0 || q.poz.indexOf(p + '-') === 0; }); };
    return U.filter(pu)[0] || (P.length && !k.gevsek ? null : U[0]) || null;
  }
  // keşif kalemleri: {id, poz, ad, br, mk, re, not}. Hücre ve pano içindeki teçhizat ayrıca yazılmaz.
  function kalemler(R, cikis) {
    var g = R.g, o = [], dir = g.tip === 'direk', T = OG.trafolar(R), gaz = g.yalitim === 'gaz', V = R.Um === 36, kv = fy(R.Um) + ' kV', e = function (id, p, ad, br, mk, re, not) { var v = o.filter(function (q) { return q.id === id; })[0]; if (v) v.mk += mk; else o.push({ id: id, poz: V || !/^(22|31|32\.(11|15|25|31|34))/.test(p) ? p : '', ad: ad, br: br, mk: mk, re: re || [], not: not || '' }); };
    T.forEach(function (q) { e('tr' + q.S + q.tTip, q.tTip === 'hermetik' ? '31.6.3' : '', 'Dağıtım trafosu ' + q.S + ' kVA, ' + (V ? '33' : fy(g.Un)) + '/0,4 kV, ' + q.baglanti + ', ' + q.tTip, 'Ad.', 1, [new RegExp('\\b' + q.S + ' kva'), q.tTip === 'hermetik' ? /hermetik/ : q.tTip === 'kuru tip' ? /kuru/ : /genleşme|depolu/, /trafo|transf/]); });
    if (dir) { e('direk', '', (g.direkTip === 'beton' ? 'Beton' : 'Galvanizli demir') + ' trafo direği ' + fy(g.direkBoy) + ' m ve platformu', 'Tk.', 1, [], 'tipi mekanik hesapla kesinleşir'); e('ayir', '', 'Harici tip sigortalı, toprak bıçaklı ayırıcı ' + kv + ', 630 A', 'Ad.', 1, [/ayırıcı/, /sigorta/, /haric|direk/]); }
    else {
      var kt = g.koskTip, ka = OG.koskAd(kt || (R.dm || T.length > 1 ? '2D' : ''), true); if (R.dm || T.length > 1 || /^2/.test(kt || '')) { var h2 = (kt && kt[0] === '2' ? kt[1] : 'D'); e('kosk', { C: '22.7.2', D: '22.5.1.11' }[h2] || '', 'Beton köşk, YG bölümü Tip-2H/' + h2, 'Ad.', 1, [new RegExp('2\\s?h/' + h2.toLowerCase())]); T.forEach(function (q) { var a = q.S > 1000 ? 'B' : 'A'; e('kosk2T' + a, '', 'Beton köşk, trafo + pano bölümü Tip-2T/' + a, 'Ad.', 1, [new RegExp('2\\s?t/' + a.toLowerCase())]); }); }
      else e('kosk', { '1C': '22.5.1.3' }[kt] || '', 'Beton köşk (monoblok kompakt merkez)' + (ka ? ', ' + ka : '') + ', ' + g.koskL + 'x' + g.koskW + ' mm', 'Ad.', 1, kt && kt[0] === '1' ? [new RegExp('tip\\s?-?1\\s?-?/?' + kt[1].toLowerCase() + '\\b')] : kt === '3' ? [/tip\s?-?3/] : [/köşk/]);
      R.huc.forEach(function (h) { if (h.tip === 'bos') return; var P = gaz ? '' : { ya: '22.4.1', sg: '22.4.2', gt: '22.4.3', kc: '22.4.4', kk: '22.4.4', ol: '22.2.1' }[h.tip] || '', gz = gaz ? [/gaz/] : []; e('h' + h.tip, P, (gaz ? 'Gaz yalıtımlı ' : '') + { ya: 'Yük ayırıcılı giriş-çıkış hücresi', sg: 'Sigortalı yük ayırıcılı trafo koruma hücresi', gt: 'Gerilim trafosu hücresi', kc: 'Kesicili giriş-çıkış hücresi', kk: 'Kesicili trafo koruma hücresi', ol: 'Akım-gerilim ölçü hücresi' }[h.tip] || (gaz ? 'Gaz yalıtımlı ' : '') + h.ad, h.tip, 0); var v = o[o.length - 1]; v = o.filter(function (q) { return q.id === 'h' + h.tip; })[0]; v.br = 'Ad.'; v.mk = (typeof v.say === 'number' ? v.say : 0) + 1; v.say = v.mk; v.ad = v.ad.replace(/, .*$/, '') + ', ' + kv + ', ' + (h.tip === 'sg' ? '200 A' : '630 A') + ', 16 kA'; v.re = gz.concat({ ya: [/yük ayırıcılı/, /giriş/], sg: [/sigorta/, /koruma|besleme/], gt: [/gerilim/, /hücre/, /^(?!.*akım)/], kc: [/kesicili/, /giriş/], kk: [/kesicili/, /giriş|koruma/], ol: [/akım/, /gerilim/, /ölçü/] }[h.tip] || [/hücre/, new RegExp(sade(h.kisa).split(' ')[0])]); });
      e('aku', '24.7.2.46', 'Bakımsız akü-redresör grubu, 24 V, 26 Ah', 'Ad.', 1, [/bar-?24|redresör/]);
    }
    if (dir) e('sig' + R.ogSig, '', 'OG sigorta patronu ' + kv + ', ' + fy(R.ogSig) + ' A', 'Ad.', 3, [/sigorta/, /patron|buşon/]);
    if (dir || g.bagTip !== 'merkez') e('paraf', '', 'OG parafudr ' + kv + ', 10 kA, metaloksit', 'Ad.', 3, [/parafudr/, /^(?!.*0\.4)/]);
    if (R.ogKesit) { var ks = R.ogKesit + '/' + R.siper, cu = g.ogMalz === 'Cu', me = cu ? /bakır|cu\b|n2xsy|yxc7v/ : /al\b|al\.|na2xsy|yaxc7v|alüminyum/, kr = new RegExp('1x' + ks.replace('/', '\\s*/\\s*') + '\\b');
      e('ogk', cu ? '32.11|32.15.1' : '32.15.1|32.11', 'OG kablosu 1x' + ks + ' mm² XLPE ' + (cu ? 'Cu' : 'Al') + ', 20,3/35 kV, kanala', 'm', Math.ceil(3 * g.ogL), [kr, me, /kablo/, /^(?!.*(başlı|muf))/]);
      var hr = (dir ? 3 : 0) + (g.bagTip === 'merkez' ? 0 : 3), dh = 6 - hr; if (hr) e('bh', '32.25|32.34', 'Kablo başlığı, harici, 1x' + ks + ' mm² ' + (cu ? 'Cu' : 'Al'), 'Ad.', hr, [/harici/, /başlı/, kr]); if (dh) e('bd', '32.25|32.34', 'Kablo başlığı, dahili, 1x' + ks + ' mm² ' + (cu ? 'Cu' : 'Al'), 'Ad.', dh, [/dahili/, /başlı/, kr]); }
    if (!dir) T.forEach(function (q) { var k = q.ogSig ? '50' : '95', kr = new RegExp('1x' + k + '\\s*/\\s*16\\b'); e('htk' + k, '32.15.1|32.11', 'Hücre – trafo kablosu 1x' + k + '/16 mm² XLPE Cu, 20,3/35 kV', 'm', 21, [kr, /kablo/, /^(?!.*(başlı|muf))/], 'trafo başına 3 x 7 m alındı'); e('hb' + k, '32.25|32.34', 'Kablo başlığı, dahili, 1x' + k + '/16 mm² Cu', 'Ad.', 3, [/dahili/, /başlı/, kr]); e('pb' + k, '32.34.11|32.34', 'Kablo başlığı, plug-in (trafo tarafı), 1x' + k + '/16 mm² Cu', 'Ad.', 3, [/plug/, /başlı/, kr]); });
    T.forEach(function (q) {
      e('pano' + q.S, dir ? '' : '24.4.1', 'AG dağıtım panosu ' + q.S + ' kVA, ' + q.panoTip, 'Ad.', 1, [/pano/, new RegExp('\\b' + q.S + ' kva')]);
      if (q.kosk) e('tp' + q.kosk[1], '32.16', 'Trafo – pano kablosu 1x' + q.kosk[1] + ' mm² Cu N2XH', 'm', Math.ceil(q.kosk[2] * 4 * q.g.agL), [new RegExp('1x' + q.kosk[1] + '\\b'), /n2xh/]);
      if (q.kablo) { var a = '3x' + q.kablo.S + '+' + q.kablo.N; e('tp' + a, '', 'Trafo – pano kablosu ' + a + ' mm² NYY', 'm', Math.ceil(q.kablo.n * q.g.agL), [new RegExp('3x' + q.kablo.S + '\\s*(\\+|/)\\s*' + q.kablo.N), /nyy|yvv/]); }
    });
    (cikis || []).forEach(function (c) { if (!c || !c.kablo) return; var a = c.S > 16 ? '3x' + c.S + '+' + c.kb.N : '4x' + c.S; e('ck' + a, '', 'AG çıkış kablosu ' + a + ' mm² NYY', 'm', Math.ceil((c.L || 0) * c.adet), [new RegExp(a.replace('+', '\\s*(\\+|/)\\s*') + '\\b'), /nyy|yvv/], c.L ? '' : 'boyu girilmedi'); });
    var n = (R.nk || 0) + (R.ni || 0), se = (R.nk && R.tk ? R.tk.serit : 0) + (R.ni && R.ti ? R.ti.serit : 0); if (!dir) se += Math.ceil(2 * (OG.trafolar(R).length + 1) * 8);
    if (n) e('kazik', g.kazikL && g.cubukL === 2 ? '30.4.2' : '', (g.kazikL ? 'Topraklama elektrodu L 65x65x7, ' : 'Topraklama çubuğu Ø' + fy(g.cubukCap) + ' mm, ') + fy(g.cubukL) + ' m, galvanizli', 'Ad.', n, g.kazikL ? [/65\s*x\s*65/] : [/elektro|çubuk/]);
    if (se) e('serit', '30.1.1', 'Topraklama şeridi 30x3,5 mm galvanizli ve gömülmesi', 'm', Math.ceil(se), [/şeri[dt]/, /topraklama|galvaniz/], dir ? '' : 'köşk çevresi ve bağlantılar dahil, yaklaşık');
    if (!R.dm && g.topTip !== 'birlesik') { var ik = OG.islK(R); e('isl', '32.1', 'İşletme topraklaması kablosu 1x' + ik + ' mm² NYY', 'm', 25, [new RegExp('1x' + ik + '\\b'), /nyy|yvv/]); }
    if (!dir) { e('hali', '13.2', 'Yalıtkan halı, 36 kV', 'm²', R.dm ? 7 : 4, [/halı/]); e('sehpa', '13.3', 'Yalıtkan sehpa, 36 kV', 'Ad.', 1, [/sehpa/]); } e('eldiven', '13.1', 'Yalıtkan eldiven, 36 kV', 'Çift', 1, [/eldiven/]); e('levha', '26.2.4', 'Ölüm tehlikesi levhası', 'Ad.', dir ? 1 : 3 + T.length, [/tehlike/, /levha/]);
    return o;
  }
  // köşk bedeline dahil olabilecek kalemler (SEDAŞ birim fiyat tarifi EK-18.1: akü-redresör, iç bağlantı kabloları ve başlıkları, halı, eldiven)
  var DAHIL = /^(aku|hali|sehpa|eldiven|htk|hb|pb)/;
  function hazirla(R, cikis, D, F) { return hazirlaL(kalemler(R, cikis), D, F, R.g.tip === 'kosk'); }
  // L: keşif kalemleri; Tesis Tek Hat da kendi listesiyle kullanır
  function hazirlaL(L0, D, F, kosk) {
    D = D || {}; var U = D.k || {}, S = L0.map(function (k) {
      var u = U[k.id] || {}, m = eslesen(F, k), s = { id: k.id, ad: u.ad || k.ad, br: k.br, mk: u.mk != null && u.mk !== '' ? nm(u.mk) : k.mk, poz: u.poz != null && u.poz !== '' ? u.poz : m && m.poz ? m.poz : (k.poz || '').split('|')[0], mal: u.mal != null && u.mal !== '' ? sayi(u.mal) : m ? m.mal : 0, mon: u.mon != null && u.mon !== '' ? sayi(u.mon) : m ? m.mon : 0, not: k.not, elle: !!(u.mal || u.mon || u.poz || u.mk), kay: m ? m.ad : '', dahil: kosk && !!D.koskDahil && DAHIL.test(k.id), sil: !!u.sil }; return s;
    }).filter(function (s) { return !s.sil; });
    (D.ek || []).forEach(function (q, i) { S.push({ id: 'ek' + i, ekle: i, dem: q.tur === 'dem', ad: q.ad || '', br: q.br || 'Ad.', mk: nm(q.mk), poz: q.poz || '', mal: sayi(q.mal), mon: sayi(q.mon), not: '', elle: true }); });
    S.forEach(function (s) { if (s.dahil) { s.mal = s.mon = 0; s.not = 'köşk bedeline dahil'; } s.tmal = s.mk * s.mal; s.tmon = s.mk * s.mon; s.top = s.tmal + s.tmon; s.bos = !s.dahil && !(s.mal || s.mon) && s.mk > 0; });
    var t = function (L, k) { return L.reduce(function (a, q) { return a + q[k]; }, 0); }, Y = S.filter(function (s) { return !s.dem; }), M = S.filter(function (s) { return s.dem; }), kr = nm(D.kar), kd = D.kdv == null || D.kdv === '' ? 20 : nm(D.kdv);
    var o = { yeni: Y, dem: M, mal: t(Y, 'tmal'), mon: t(Y, 'tmon'), yeniT: t(Y, 'top'), demT: t(M, 'top'), bos: S.filter(function (s) { return s.bos; }).length, pozsuz: S.filter(function (s) { return !s.poz && !s.dahil; }).length, kar: kr, kdvO: kd };
    o.ara = o.yeniT + o.demT; o.karT = o.ara * kr / 100; o.teklif = o.ara + o.karT; o.kdv = o.teklif * kd / 100; o.genel = o.teklif + o.kdv; return o;
  }
  // teklif satırları: kâr birim fiyata dağıtılır, kuruşa yuvarlanır; toplam satırlardan yeniden toplanır
  function teklif(H) { var y = function (n) { return Math.round((n + 1e-9) * 100) / 100; }, L = H.yeni.concat(H.dem).filter(function (s) { return s.mk > 0 && !s.dahil; }).map(function (s) { var b = y((s.mal + s.mon) * (1 + H.kar / 100)); return { ad: (s.dem ? 'Demontaj: ' : '') + s.ad, br: s.br, mk: s.mk, bf: b, tut: y(b * s.mk), bos: s.bos }; }), a = y(L.reduce(function (t, q) { return t + q.tut; }, 0)), k = y(a * H.kdvO / 100); return { L: L, ara: a, kdv: k, genel: y(a + k) }; }
  var api = { oku: oku, sayi: sayi, poz: poz, birlestir: birlestir, eslesen: eslesen, kalemler: kalemler, hazirla: hazirla, hazirlaL: hazirlaL, teklif: teklif };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanOGKesif = api;
})(typeof window !== 'undefined' ? window : this);
