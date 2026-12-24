  // ------------------------------------------------------------ v206: Orta Gerilim sayfası (og.js hesap, burada form + çıktı). Kayıtlar proje kayıtlarından ayrıdır.
  var OGS = { db: null, id: null, t: null };
  function ogYukle() {
    if (OGS.db) return; var d = null; try { d = JSON.parse(localStorage.getItem('bey_og_v1') || 'null'); } catch (e) { }
    OGS.db = d && d.k ? d : { k: {}, son: '' }; OGS.id = OGS.db.k[OGS.db.son] ? OGS.db.son : Object.keys(OGS.db.k)[0] || null;
    if (!OGS.id) ogYeni();
  }
  function ogYeni() { OGS.id = 'og' + Date.now().toString(36); OGS.db.k[OGS.id] = { ad: '' }; OGS.db.son = OGS.id; }
  function ogKaydet() { OGS.db.son = OGS.id; OGS.db.z = Date.now(); try { localStorage.setItem('bey_og_v1', JSON.stringify(OGS.db)); OGS.hata = 0; } catch (e) { if (!OGS.hata) toast('Orta Gerilim kaydı yapılamadı (tarayıcı alanı dolu). Yedek alın.'); OGS.hata = 1; } yedekUyari(); }
  // v212: yedek. Boş kayıtlar yedeğe girmez.
  function ogDolu(g) { return !!g && Object.keys(g).some(function (k) { var v = g[k]; return v != null && v !== '' && v !== false && !(Array.isArray(v) && !v.length); }); }
  function ogYedek() { ogYukle(); var K = OGS.db.k, o = {}; Object.keys(K).forEach(function (q) { if (ogDolu(K[q])) o[q] = K[q]; }); return o; }
  function ogYedekZaman() { ogYukle(); return Object.keys(ogYedek()).length ? OGS.db.z || 1 : 0; }
  // aynı kayıt atlanır; aynı kimlikte farklı içerik varsa ayrı kayıt olarak eklenir (var olanın üzerine yazılmaz)
  function ogYedekten(k, ozet) {
    var n = 0, bozuk = 0, ilk = ''; ogYukle(); var K = OGS.db.k, var0 = Object.keys(K).map(function (q) { return JSON.stringify(K[q]); });
    Object.keys(k || {}).forEach(function (q, i) {
      var g = k[q], v = JSON.stringify(g), id = q; if (!g || typeof g !== 'object' || Array.isArray(g) || !/^og[a-z0-9]+$/.test(q) || (ozet && ozet[q] && ozetAl(v) !== ozet[q])) { bozuk++; return; } if (!ogDolu(g)) return;
      if (var0.indexOf(v) >= 0) return; g = JSON.parse(v); if (K[id]) { if (ogDolu(K[id])) g.ad = (g.ad || 'Adsız hesap') + ' (yedekten)'; if (var0.indexOf(JSON.stringify(g)) >= 0) return; if (ogDolu(K[id])) id = 'og' + Date.now().toString(36) + i.toString(36); }
      K[id] = g; ilk = ilk || id; n++;
    });
    if (n) { Object.keys(K).forEach(function (q) { if (!ogDolu(K[q])) delete K[q]; }); if (!K[OGS.id]) OGS.id = ilk; ogKaydet(); if ($('#ogForm')) ogCiz(); }
    return { n: n, bozuk: bozuk };
  }
  function ogG() { return OGS.db.k[OGS.id]; }
  function ogR() { return window.TuelsanOG.hesapla(ogG()); }
  function ogAlan(k, et, o) {
    o = o || {}; var g = ogG(), V = window.TuelsanOG.VARS, v = g[k] != null ? g[k] : (o.bos ? '' : V[k]);
    if (o.sec) return '<label class="og-f' + (o.tam ? ' tam' : '') + '">' + et + '<select data-og="' + k + '">' + o.sec.map(function (q) { return '<option value="' + esc(q[0]) + '"' + (String(v) === String(q[0]) ? ' selected' : '') + '>' + esc(q[1]) + '</option>'; }).join('') + '</select></label>';
    if (o.kutu) return '<label class="og-f sec tam"><input type="checkbox" data-og="' + k + '"' + (v ? ' checked' : '') + '>' + et + '</label>';
    return '<label class="og-f' + (o.tam ? ' tam' : '') + '">' + et + '<input data-og="' + k + '"' + (o.metin ? '' : ' inputmode="decimal"') + ' placeholder="' + esc(o.yer || '') + '" value="' + esc(typeof v === 'number' ? String(v).replace('.', ',') : v) + '"></label>';
  }
  // v207: antet, pano çıkışları, vaziyet
  function ogP() { var g = Object.assign({}, ogG()), M = S.M || {}; if (!g.muellif) g.muellif = M.muellifAd || ''; if (!g.firma) g.firma = M.firmaUnvan || ''; if (!g.odaNo) g.odaNo = M.emo || ''; return g; }
  function ogKapali(k, ad, ic) { return '<details class="og-grup" data-og-grup="' + k + '"' + (OGS.acik && OGS.acik[k] ? ' open' : '') + '><summary>' + ad + '</summary><fieldset>' + ic + '</fieldset></details>'; }
  function ogCkForm() {
    var L = ogG().ck || [], n = Math.max(1, L.length);
    var h = '<div class="og-ck tam"><div class="og-ck-b"><span>Beslenen yer</span><span>kW</span><span>Boy (m)</span><span></span></div>'; for (var i = 0; i < n; i++) { var q = L[i] || {}; h += '<div class="og-ck-s">' + [['ad', 'ör. A blok'], ['kW', ''], ['L', '']].map(function (k) { return '<input data-og-ck="' + i + '.' + k[0] + '" aria-label="' + (i + 1) + '. çıkış ' + { ad: 'adı', kW: 'gücü kW', L: 'boyu m' }[k[0]] + '"' + (k[0] === 'ad' ? '' : ' inputmode="decimal"') + ' placeholder="' + k[1] + '" value="' + esc(q[k[0]] || '') + '">'; }).join('') + '<button type="button" class="btn sm" data-og-is="cksil" data-i="' + i + '" aria-label="' + (i + 1) + '. çıkışı sil">×</button></div>'; }
    return h + '<button type="button" class="btn sm" data-og-is="ckekle">+ Çıkış ekle</button></div>';
  }
  // v208: hücre sırası (enerji müsaadesine göre)
  function ogHuc() { var g = ogG(), O = window.TuelsanOG; return (Array.isArray(g.huc) && g.huc.length ? g.huc.slice() : O.hucreler(g.huc, g.koruma).map(function (h) { return h.tip; })); }
  function ogHucForm() {
    var L = ogHuc(), H = window.TuelsanOG.HUC, n = L.length;
    return ogAlan('yalitim', 'Hücre yalıtımı', { tam: 1, sec: [['hava', 'Hava yalıtımlı modüler (17)'], ['gaz', 'Gaz yalıtımlı (16)']] }) + '<div class="og-huc tam"><p class="note" style="margin:0">Müsaadedeki hücreleri soldan sağa çizilecek sırayla dizin.</p>' + L.map(function (t, i) { return '<div class="og-huc-s"><b>H' + (i + 1) + '</b><select data-og-huc="' + i + '" aria-label="H' + (i + 1) + ' hücresi">' + Object.keys(H).map(function (k) { return '<option value="' + k + '"' + (k === t ? ' selected' : '') + '>' + (H[k][1] ? H[k][ogG().yalitim === 'gaz' ? 2 : 1] + ' · ' : '') + H[k][0] + '</option>'; }).join('') + '</select>' + [['yukari', '↑', 'öne al', !i], ['asagi', '↓', 'arkaya al', i === n - 1], ['hsil', '×', 'sil', n < 2]].map(function (b) { return '<button type="button" class="btn sm" data-og-is="' + b[0] + '" data-i="' + i + '" aria-label="H' + (i + 1) + ' hücresini ' + b[2] + '"' + (b[3] ? ' disabled' : '') + '>' + b[1] + '</button>'; }).join('') + '</div>'; }).join('') +
      (n < window.TuelsanOG.HUCN ? '<button type="button" class="btn sm" data-og-is="hekle">+ Hücre ekle</button>' : '<p class="note" style="margin:0">Bir paftaya en çok ' + n + ' hücre sığar.</p>') + '</div>';
  }
  function ogHucYaz(L, odak) { ogG().huc = L; ogKaydet(); ogTazele(true); var o = $('[data-og-huc="' + odak + '"]'); if (o) o.focus({ preventScroll: true }); }
  function ogForm() {
    var g = ogG(), O = window.TuelsanOG, pm = S.M || {};
    var t = OGS.pafta || 0, eks = ogR().eksik, G = {}, fs = function (ad, ic) { return '<fieldset><legend>' + ad + '</legend>' + ic + '</fieldset>'; };
    G.antet = ogKapali('antet', 'Antet bilgileri', ogAlan('isAdi', 'İşin adı', { bos: 1, metin: 1, tam: 1, yer: 'boşsa yer ve proje adından yazılır' }) + ogAlan('il', 'İl', { bos: 1, metin: 1 }) + ogAlan('ilce', 'İlçe', { bos: 1, metin: 1 }) + ogAlan('mahalle', 'Mahalle', { bos: 1, metin: 1, tam: 1 }) + ogAlan('ada', 'Ada', { bos: 1, metin: 1 }) + ogAlan('parsel', 'Parsel', { bos: 1, metin: 1 }) + ogAlan('projeNo', 'Proje no', { bos: 1, metin: 1 }) + ogAlan('tarih', 'Tarih', { bos: 1, metin: 1, yer: 'aa.yyyy' }) +
        ogAlan('idare', 'Dağıtım şirketi', { bos: 1, metin: 1, yer: 'SEDAŞ' }) + ogAlan('bolge', 'TEDAŞ bölgesi', { bos: 1, metin: 1, yer: 'varsa' }) + ogAlan('firma', 'Proje firması', { bos: 1, metin: 1, tam: 1, yer: pm.firmaUnvan || '' }) + ogAlan('firmaAdres', 'Firma adresi', { bos: 1, metin: 1, tam: 1 }) + ogAlan('muellif', 'Proje müellifi', { bos: 1, metin: 1, tam: 1, yer: pm.muellifAd || '' }) + ogAlan('odaNo', 'Oda no', { bos: 1, metin: 1, yer: pm.emo || '' }) + ogAlan('smmNo', 'SMM no', { bos: 1, metin: 1 }) + ogAlan('sahip', 'Tesis sahibi', { bos: 1, metin: 1, tam: 1 }) + ogAlan('musaade', 'Enerji müsaadesi tarihi ve sayısı', { bos: 1, metin: 1, tam: 1 }) + ogAlan('kuruluKW', 'Kurulu güç (kW)', { bos: 1 }) + ogAlan('kesifYil', 'Keşif yılı', { bos: 1 }) + ogAlan('harita', 'Harita mühendisi', { bos: 1, metin: 1 }) + ogAlan('haritaOda', 'Harita müh. oda no', { bos: 1, metin: 1 }));
    var temel =
      ogAlan('tip', 'Tip', { tam: 1, sec: [['direk', 'Direk tipi (400 kVA\'ya kadar)'], ['kosk', 'Beton köşk']] }) +
      ogAlan('tTip', 'Trafo tipi', { sec: [['hermetik', 'Hermetik'], ['genlesme', 'Genleşme depolu'], ['kuru', 'Kuru tip']] }) +
      ogAlan('talepKW', 'Talep gücü (kW)', { yer: 'ör. 310' }) + ogAlan('cos', 'cos φ') +
      ogAlan('trafo', 'Trafo gücü', { sec: [['', 'Hesaptan seç']].concat(O.GUC.map(function (q) { return [q, sayi(q) + ' kVA']; })) }) + ogAlan('Un', 'OG gerilimi', { sec: O.UN.map(function (q) { return [q, O.fy(q) + ' kV']; }) }) +
      ogAlan('uk', 'Trafo uk (%)', { yer: 'otomatik' });
    // YG tek hatta (ve güç girilmeden önce) açık, öteki paftalarda kapalı durur
    var ta = OGS.acik && OGS.acik['temel' + t]; if (ta == null) ta = t === 1 || eks;
    G.temel = '<details class="og-grup" data-og-grup="temel' + t + '"' + (ta ? ' open' : '') + '><summary>Trafo merkezi</summary><fieldset>' + temel + '</fieldset></details>';
    G.pano = fs('AG pano', ogAlan('agL', 'Trafo – pano mesafesi (m)') + ogAlan('cikis', 'AG çıkış sayısı', { sec: [['', 'Şartnameye göre']].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (q) { return [q, q]; })) }));
    G.yer = g.tip === 'kosk' ? fs('Köşk ölçüleri', ogAlan('koskTip', 'Köşk tipi', { tam: 1, sec: [['', 'Elle gireceğim']].concat(Object.keys(O.KOSK).map(function (q) { return [q, O.KOSK[q][0] + ' (en çok ' + sayi(O.KOSK[q][1]) + ' mm)']; })) }) + ogAlan('koskL', 'Köşk boyu (mm)') + ogAlan('koskW', 'Köşk eni (mm)') + ogAlan('koskH', 'Köşk yüksekliği (mm)')) : fs('Direk', ogAlan('direkTip', 'Direk', { sec: [['demir', 'Galvanizli demir'], ['beton', 'Beton']] }) + ogAlan('direkBoy', 'Direk boyu (m)') + ogAlan('panoYer', 'AG panonun yeri', { sec: [['', 'Güce göre'], ['direk', 'Direk üstünde'], ['kaide', 'Yerde, kaide üstünde']] }));
    G.huc = g.tip === 'kosk' ? fs('OG hücreleri', ogHucForm() + (ogR().huc && ogR().huc.some(function (h) { return h.kablo && !h.giris && !h.koruma; }) ? ogAlan('cikBilgi', 'Çıkış fideri kablosu ve boyu', { bos: 1, metin: 1, tam: 1, yer: 'ör. 3x(1x240/25) mm² XLPE Al, 185 m' }) : '')) : '';
    G.ck = fs('AG pano çıkışları', ogCkForm() + ogAlan('sokak', 'Sokak aydınlatma çıkışı var', { kutu: 1 }) + ogAlan('cikDos', 'Çıkış kablolarının döşenmesi', { tam: 1, sec: [['toprak', 'Kanalda, toprakta'], ['hava', 'Havada (tava, merdiven)']] }));
    G.bag = fs('Bağlantı noktası', ogAlan('bagAd', 'Bağlantı noktasının adı', { bos: 1, metin: 1, tam: 1, yer: 'ör. TR-18 trafo merkezi' }) + ogAlan('bagTip', 'Bağlantı yeri', { tam: 1, sec: [['hat', 'Havai hat direği'], ['merkez', 'DM ya da köşk hücresi']] }));
    G.sebeke = ogKapali('sebeke', 'Şebeke bilgisi (SEDAŞ)', ogAlan('skq', 'Kısa devre gücü (MVA)', { yer: 'biliniyorsa' }) + ogAlan('tmAd', 'İndirici merkez', { metin: 1 }) + ogAlan('tmS', 'Merkez trafosu (MVA)', { yer: 'ör. 100' }) + ogAlan('tmUk', 'Merkez trafosu uk (%)', { yer: 'ör. 11,85' }) +
        [1, 2].map(function (i) { return ogAlan('hat' + i, i + '. hat iletkeni', { sec: [['', 'yok']].concat(O.HAT.map(function (q) { return [q[0], q[0]]; })) }) + ogAlan('hat' + i + 'L', i + '. hat boyu (km)'); }).join(''));
    G.komp = fs('Kompanzasyon', ogAlan('cos1', 'Kompanzasyondan önce cos φ') + ogAlan('cos2', 'Hedef cos φ'));
    G.top = fs('Topraklama', ogAlan('topTip', 'Koruma ve işletme topraklaması', { tam: 1, sec: [['ayri', 'Ayrı (en az 20 m ara)'], ['birlesik', 'Birleşik']] }) +
      ogAlan('topCizim', 'Kazık sayısı', { tam: 1, sec: [['tip', 'Onaylı projelerdeki tip düzen, ölçüme göre eklenir'], ['hesap', 'Hesabın istediği kadar']] }) + ogAlan('rho', 'Toprak özdirenci (Ω·m)') + ogAlan('tHata', 'Toprak hatası açma süresi', { sec: [['0.15', '0,15 s'], ['0.2', '0,2 s'], ['0.5', '0,5 s'], ['uzun', 'daha uzun']] }) +
      ogAlan('cubukTip', 'Kazık tipi', { sec: [['L', 'L 65x65x7 (TEDAŞ)'], ['yuvarlak', 'Yuvarlak çubuk']] }) + ogAlan('cubukL', 'Kazık boyu (m)') + (g.cubukTip === 'yuvarlak' ? ogAlan('cubukCap', 'Çubuk çapı (mm)') : '') + ogAlan('aralik', 'Kazık aralığı (m)') + ogAlan('rn', 'OG nötr direnci (Ω)') + ogAlan('notr', 'OG nötrü', { sec: [['direnc', 'Dirençle topraklı'], ['direkt', 'Doğrudan topraklı']] }) +
      ogAlan('nKoruma', 'Koruma kazık sayısı', { yer: 'otomatik' }) + (g.topTip === 'birlesik' ? '' : ogAlan('nIsletme', 'İşletme kazık sayısı', { yer: 'otomatik' })) +
      ogAlan('reOlcum', 'Ölçülen koruma direnci (Ω)', { yer: 'varsa' }) + (g.topTip === 'birlesik' ? '' : ogAlan('rbOlcum', 'Ölçülen işletme direnci (Ω)', { yer: 'varsa' })));
    G.ogk = fs('OG yeraltı kablosu', ogAlan('ogKablo', 'Merkez yeraltı kablosuyla besleniyor', { kutu: 1 }) +
      (g.ogKablo ? ogAlan('ogL', 'Uzunluk (m)') + ogAlan('ogKes', 'Kesit (mm²)', { sec: [['', 'Hesaptan']].concat([35, 50, 70, 95, 120, 150, 185, 240].map(function (q) { return [q, q]; })) }) + ogAlan('ogMalz', 'İletken', { sec: [['Al', 'Alüminyum'], ['Cu', 'Bakır']] }) + ogAlan('ogSure', 'Kısa devre açma süresi (s)') : ''));
    if (eks) return G.temel + G.antet;
    var yaz = function (L) { return L.map(function (k) { return G[k]; }).join(''); };
    return yaz(OG_PAFTA[t][0]) + '<div class="og-sonuc og-hesap" id="ogHesap"></div>' + yaz(OG_PAFTA[t][1]) + G.antet;
  }
  // v209: seçili paftanın girdileri (sol sütun)
  // [hesapların üstündeki girdiler, altındakiler]
  var OG_PAFTA = [[['bag', 'ogk'], ['temel']], [['temel', 'huc'], ['sebeke', 'ogk', 'bag']], [['pano', 'ck'], ['komp', 'temel']], [['yer', 'huc'], ['temel']], [['top'], ['temel']], [['ogk', 'ck'], ['temel']]];
  function ogBolum(R, ad, re) { return R.bolum.filter(function (b) { return b.ad === ad; }).reduce(function (a, b) { return a.concat(b.s); }, []).filter(function (q) { return !re || re.test(q.ad); }); }
  // seçili paftanın hesapları: [başlık, satırlar]
  function ogHesapListe(R) {
    var t = OGS.pafta || 0, p = OGS.L[t], sat = function (L) { return (L || []).map(function (q) { return { ad: q[0], deger: q[1], islem: q[2] || '', kaynak: q[3] || '', durum: q[4] || '' }; }); }, kab = ogBolum(R, 'OG tarafı', /^OG kablosu/);
    if (t === 0) return [['Hat boyları', sat([[R.g.ogKablo ? 'YG kablosu' : 'YG hattı', sayi(p.ogU, 1) + ' m', p.temsil ? 'temsilî plandan; parsel yükleyip yerleri işaretleyin' : 'plandan ölçüldü'], ['AG kablosu', sayi(p.agU, 1) + ' m', p.temsil ? 'temsilî plandan' : 'plandan ölçüldü']])], ['OG kablosu', kab], ['YG gerilim düşümü ve güç kaybı (Form-8)', ogBolum(R, 'YG gerilim düşümü ve güç kaybı (Form-8)')]];
    if (t === 1) return [['Trafo seçimi', ogBolum(R, 'Trafo seçimi')], ['Anma akımları', ogBolum(R, 'Anma akımları')], ['OG tarafı', ogBolum(R, 'OG tarafı')], ['Koruma ve seçicilik', ogBolum(R, 'Koruma ve seçicilik')]];
    if (t === 2) return [['Çıkışlar', sat(p.cikis.c.map(function (c, i) { return c && c.kW ? ['Ç' + (i + 1) + ' ' + c.ad, c.kablo || 'kablo bulunamadı', sayi(c.kW, 1) + ' kW → ' + sayi(c.I, 1) + ' A, gG ' + (c.bus || '-') + ' A' + (c.iz ? ', Iz ' + sayi(c.iz) + ' A' : '') + (c.du != null ? ', düşüm %' + sayi(c.du, 2) : '') + (c.dp != null ? ', kayıp ' + sayi(c.dp, 2) + ' kW' : '')] : null; }).filter(Boolean))], ['AG tarafı', ogBolum(R, 'Anma akımları', /^AG/).concat(ogBolum(R, 'AG tarafı'))]];
    if (t === 3) return [[R.g.tip === 'kosk' ? 'Yerleşim' : 'Direk ve platform', sat(p.hesap)]];
    if (t === 4) return [['Topraklama', ogBolum(R, 'Topraklama')]];
    return [['Kanal ölçüleri', sat(p.hesap)], ['OG kablosu', kab]];
  }
  function ogHesap(R) {
    if (R.eksik || !OGS.L || !OGS.L.length) return ''; var L = ogHesapListe(R).filter(function (b) { return b[1].length; });
    return L.map(function (b) { return '<h2>' + esc(b[0]) + '</h2><table class="og-t"><tbody>' + b[1].map(function (q) { return '<tr><td>' + esc(q.ad) + '</td><td><b>' + esc(q.deger) + '</b>' + (q.durum === 'varsayım' ? '<span class="og-vars">varsayım</span>' : '') + '<small>' + esc([q.islem, q.kaynak].filter(Boolean).join(' · ')) + '</small></td></tr>'; }).join('') + '</tbody></table>'; }).join('');
  }
  function ogSekme() { return OGS.L && OGS.L.length && !ogR().eksik ? '<div class="og-sekme" role="tablist" aria-label="Paftalar">' + OGS.L.map(function (q, i) { return '<button type="button" role="tab" aria-selected="' + (i === (OGS.pafta || 0)) + '" data-og-pafta="' + i + '">' + (i + 1) + '. ' + q.kisa + '</button>'; }).join('') + '</div>' : ''; }
  function ogFormCiz() { $('#ogForm').innerHTML = ogForm(); ogYan(); }
  function ogTazele(formDa) { if (formDa) $('#ogForm').innerHTML = ogForm(); $('#ogSonuc').innerHTML = ogSonuc(); ogYan(); }
  function ogYan() { var R = ogR(), hE = $('#ogHesap'); if (hE) hE.innerHTML = ogHesap(R); var od = document.activeElement && document.activeElement.closest('[data-og-pafta]'); $('#ogSekme').innerHTML = ogSekme(); if (od) { var y = $('[data-og-pafta="' + (OGS.pafta || 0) + '"]'); if (y) y.focus({ preventScroll: true }); } }
  var OG_SEV = { 'KRİTİK': ['k', 'Kritik'], 'UYARI': ['y', 'Uyarı'], 'UYGUN': ['u', 'Uygun'], 'BİLGİ': ['i', 'Bilgi'] };
  var OG_DOS = { hazir: ['u', 'Hazır'], kismi: ['y', 'Kısmen'], siz: ['k', 'Siz'], yok: ['i', 'İstenmez'] };
  function ogKontSirali(R) { var s = ['KRİTİK', 'UYARI', 'UYGUN', 'BİLGİ']; return R.kont.concat(OGS.L && OGS.L.kont || []).sort(function (a, b) { return s.indexOf(a.sev) - s.indexOf(b.sev); }); }
  // pafta önizleme
  var OG_YER = [['bag', 'Bağlantı noktası'], ['kog', 'YG dönüşü'], ['tr', 'Trafo'], ['pano', 'AG pano'], ['kag', 'AG dönüşü'], ['yapi', 'Beslenen tesis'], ['isl', 'İşletme topr.']];
  function ogTakim(R) { try { return window.TuelsanOGPafta.takim(R, ogP()); } catch (e) { console.error(e); return []; } }
  function ogPaftaHtml(R) {
    var L = ogTakim(R); OGS.L = L; if (!L.length) return '<div class="og-bos">Paftalar çizilemedi.</div>'; var a = Math.min(OGS.pafta || 0, L.length - 1), p = L[a], u = '';
    if (p.kisa === 'Vaziyet') {
      var g = ogG(), yer = OG_YER.filter(function (q) { return q[0] !== 'pano' || (g.tip !== 'kosk' && !R.panoDirek); });
      u = '<div class="og-vaz"><label class="btn sm" style="cursor:pointer">Parsel dosyası yükle<input type="file" id="ogParsel" accept=".geojson,.json,.kml" hidden></label>' + yer.map(function (q) { return '<button type="button" class="btn sm' + (OGS.yer === q[0] ? ' pri' : '') + '" data-og-yer="' + q[0] + '" aria-pressed="' + (OGS.yer === q[0]) + '">' + q[1] + '</button>'; }).join('') + '<button type="button" class="btn sm" data-og-is="vazsil">Yerleri sıfırla</button></div>' +
        '<p class="note" style="margin:0 0 8px">' + (OGS.yer ? 'Planda <b>' + OG_YER.filter(function (q) { return q[0] === OGS.yer; })[0][1].toLocaleLowerCase('tr') + '</b> için bir yere tıklayın.' : (p.temsil ? 'TKGM Parsel Sorgu\'dan indirdiğiniz GeoJSON ya da KML dosyasını yükleyin. ' : '') + 'Yer değiştirmek için yukarıdan seçip plana tıklayın.') + (g.ogKablo && !p.temsil && L.kont.some(function (q) { return q.ad === 'Plan – hesap uyumu' && /^YG/.test(q.acik); }) ? ' Plandaki YG boyu ' + sayi(p.ogU) + ' m, hesapta ' + sayi(R.g.ogL) + ' m. <button type="button" class="btn sm" data-og-is="boyal" data-boy="' + (Math.ceil(p.ogU) + 8) + '">Plandaki boy + 8 m iniş-çıkış payı kullan</button>' : '') + '</p>';
    }
    return (p.sigmiyor ? '<div class="og-k y"><b>Uyarı</b><div>Bu köşk boyuna seçtiğiniz hücreler sığmıyor; en az ' + sayi(p.gerek) + ' mm gerekir' + (R.g.koskTip ? ' (Tip-' + R.g.koskTip + ' yetmiyor)' : '') + '. <button type="button" class="btn sm" data-og-is="koskboy" data-boy="' + p.gerek + '">Köşk boyunu ' + sayi(p.gerek) + ' mm yap</button></div></div>' : '') + (p.cikis && p.cikis.tasan.length ? '<div class="og-k k"><b>Kritik</b><div>Panoda uygun çıkış kalmadı: ' + esc(p.cikis.tasan.map(function (q) { return q.ad + ' (' + sayi(q.kW, 1) + ' kW)'; }).join(', ')) + '. Çıkış sayısını ya da trafo gücünü artırın.</div></div>' : '') + u +
      '<div class="og-pafta' + (OGS.yer && p.kisa === 'Vaziyet' ? ' sec' : '') + '">' + ogSvg(p) + '</div><div class="og-dugmeler" style="margin-top:8px"><button type="button" class="btn sm" data-og-is="buyut">Tam ekran</button><button type="button" class="btn sm" data-og-is="tekdxf">Bu pafta (DXF)</button><span class="note">A3, ölçek ' + p.olcek + '</span></div>';
  }
  function ogSvg(p) { return window.TuelsanSema.svg(p.E).replace('aria-label="Kolon şeması"', 'aria-label="' + esc(p.ad) + '"').replace(/ width="\d+" class/, ' class').replace(/stroke-width:([\d.]+)px/g, function (m, w) { return 'stroke-width:' + (w / 2.4).toFixed(2) + 'px'; }); }
  function ogPaftaCiz() { var e = $('#ogPafta'), R = ogR(); if (e && !R.eksik) { e.innerHTML = ogPaftaHtml(R); ogYan(); } }
  function ogYerSec(e) {   // plana tıklama: ekran → kâğıt mm → arazi m
    var sv = e.target.closest('svg'), p = OGS.L[OGS.pafta || 0]; if (!sv || !p.don || !OGS.yer) return false; var m = sv.getScreenCTM(), q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()), b = window.TuelsanSema.sinir(p.E), X = q.x + b.x1 - 4, Yk = b.y2 + 4 - q.y, d = p.don, n = [Math.round((X - d.ox) / d.s * 100) / 100, Math.round((Yk - d.oy) / d.s * 100) / 100];
    if (X > 297 || X < 20) return true; var g = ogG(); g.vaz = g.vaz || {}; if (OGS.yer === 'kog' || OGS.yer === 'kag') (g.vaz[OGS.yer] = g.vaz[OGS.yer] || []).push(n); else { g.vaz[OGS.yer] = n; OGS.yer = ''; } ogKaydet(); ogPaftaCiz(); return true;
  }
  function ogParselOku(dosya) {
    var o = new FileReader(); o.onload = function () {
      try {
        var PR = window.TuelsanParsel, d = PR.oku(o.result), h = d.polys[0].halka, sis = PR.sistem(d.polys), g = ogG(), ad = 'yerel'; if (!sis) throw new Error('Koordinatlar tanınmadı');
        if (sis === 'merkator') { h = h.map(function (q) { return [q[0] / 20037508.342789244 * 180, (2 * Math.atan(Math.exp(q[1] / 6378137)) - Math.PI / 2) * 180 / Math.PI]; }); sis = 'cog'; }
        if (sis === 'cog') { var dl = PR.dilimBul(h[0][0]); h = h.map(function (q) { return PR.ileri(q[0], q[1], dl); }); ad = 'ITRF96 TM' + dl; } else ad = 'ITRF96 3° TM';
        var x0 = Math.floor(Math.min.apply(null, h.map(function (q) { return q[0]; }))), y0 = Math.floor(Math.min.apply(null, h.map(function (q) { return q[1]; }))), oz = d.polys[0].oz || {}, al = function (re) { for (var k in oz) if (re.test(k) && oz[k]) return String(oz[k]); return ''; };
        g.vaz = { parsel: h.map(function (q) { return [Math.round((q[0] - x0) * 100) / 100, Math.round((q[1] - y0) * 100) / 100]; }), x0: x0, y0: y0, sis: ad }; g.ada = al(/^ada(no)?$/i) || g.ada || ''; g.parsel = al(/^parsel(no)?$/i) || g.parsel || ''; ogKaydet(); ogCiz(); toast('Parsel yüklendi; trafo ve bağlantı yerini işaretleyin');
      } catch (e) { toast('Parsel okunamadı: ' + e.message); }
    }; o.readAsText(dosya);
  }
  function ogTakPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; } var R = ogR(); if (R.eksik) { toast(R.eksik); return; }
    var L = ogTakim(R), doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a3' }); doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
    L.forEach(function (p, i) { if (i) doc.addPage('a3', 'landscape'); cizPdf(doc, p.E, 420, 297, 0, 0, true); }); dosyaKaydet(ogDosya(' OG paftaları.pdf'), doc.output('arraybuffer'));
  }
  function ogTakDxf(tek) { var R = ogR(); if (R.eksik) { toast(R.eksik); return; } var L = ogTakim(R); if (tek) L = [L[Math.min(OGS.pafta || 0, L.length - 1)]]; dxfKaydet(ogDosya(tek ? ' ' + L[0].no + ' ' + L[0].kisa + '.dxf' : ' OG paftaları.dxf'), dxfUret(window.TuelsanOGPafta.yanYana(L))); }
  function ogBuyut() {
    var p = OGS.L[OGS.pafta || 0], d = document.createElement('dialog'), z = 1; d.className = 'og-tam'; d.innerHTML = '<div class="og-tam-ust"><b>' + esc(p.no + '. ' + p.ad) + '</b><span><button type="button" class="btn sm" data-z="-1" aria-label="Küçült">−</button> <button type="button" class="btn sm" data-z="1" aria-label="Büyüt">+</button> <button type="button" class="btn sm" data-z="0">Kapat</button></span></div><div class="og-tam-ic"><div class="og-pafta">' + ogSvg(p) + '</div></div>';
    d.addEventListener('click', function (e) { var b = e.target.closest('[data-z]'); if (!b) return; var v = +b.dataset.z; if (!v) { d.close(); return; } z = Math.max(1, Math.min(5, z * (v > 0 ? 1.4 : 1 / 1.4))); d.querySelector('.og-pafta').style.width = z * 100 + '%'; }); d.addEventListener('close', function () { d.remove(); }); document.body.appendChild(d); d.showModal();
  }
  // v208: Form-13 arşivi (bütün kodlar); buradan primer teçhizat listesine ek yapılır
  function ogEk() { var g = ogG(); return Array.isArray(g.ekP) ? g.ekP : []; }
  function ogArsivListe() {
    var ara = (OGS.ara || '').toLocaleLowerCase('tr').trim().split(/\s+/).filter(Boolean), n = 0, F = window.TuelsanForm13.grup;
    var h = F.map(function (g) { var L = g[2].filter(function (q) { var t = (q[0] + ' ' + q[1] + ' ' + q[2] + ' ' + g[1]).toLocaleLowerCase('tr'); return ara.every(function (a) { return t.indexOf(a) >= 0; }); }); n += L.length; return L.length ? '<h3>' + esc(g[0] + '. ' + g[1]) + '</h3>' + L.map(function (q) { return '<div class="og-ars-s"><b>' + esc(q[0]) + '</b><span>' + esc(q[1]) + (q[2] ? '<small>' + esc(q[2]) + '</small>' : '') + '</span><button type="button" class="btn sm" data-og-is="arsekle" data-kod="' + esc(q[0]) + '" aria-label="' + esc(q[0]) + ' kodunu listeye ekle">Ekle</button></div>'; }).join('') : ''; }).join('');
    return n ? h : '<p class="note">Bu aramaya uyan kod yok.</p>';
  }
  function ogArsiv() {
    var E = ogEk();
    return (E.length ? '<h3 class="og-ek-b">Listeye eklediklerim</h3>' + E.map(function (q, i) { var F = window.TuelsanForm13.kod[q.kod]; return '<div class="og-ek"><b>' + esc(q.kod) + '</b><input data-og-ek="' + i + '.oz" aria-label="' + esc(q.kod) + ' karakteristiği" value="' + esc(q.oz != null ? q.oz : F ? F[2] : '') + '"><input data-og-ek="' + i + '.adet" inputmode="numeric" aria-label="' + esc(q.kod) + ' adedi" value="' + esc(q.adet) + '"><button type="button" class="btn sm" data-og-is="arssil" data-i="' + i + '" aria-label="' + esc(q.kod) + ' satırını sil">×</button></div>'; }).join('') : '') +
      '<details class="og-grup" data-og-grup="arsiv"' + (OGS.acik && OGS.acik.arsiv ? ' open' : '') + '><summary>Form-13 arşivi (' + Object.keys(window.TuelsanForm13.kod).length + ' kod)</summary><label class="og-f">Kod ya da malzeme ara<input id="ogAra" value="' + esc(OGS.ara || '') + '" placeholder="ör. 12A, röle, akım trafosu"></label><div class="og-ars" id="ogArs">' + ogArsivListe() + '</div><p class="note">TEDAŞ onay usulü 2016/1, Form-13. Kodlar 36 kV içindir; başka gerilimde küçük harfle yazılır.</p></details>';
  }
  function ogSonuc() {
    var R = ogR(); if (R.eksik) return '<div class="og-bos" role="status">' + esc(R.eksik) + '</div>';
    var oz = [['Trafo', sayi(R.S) + ' kVA'], ['OG / AG akımı', sayi(R.I1, 1) + ' / ' + sayi(R.I2) + ' A'], R.ogSig ? ['OG sigortası', window.TuelsanOG.fy(R.ogSig) + ' A'] : ['OG koruması', 'Kesici'], ['Ana şalter', '3x' + sayi(R.salter) + ' A'], ['AG kısa devre', sayi(R.ik2, 1) + ' kA'], ['Koruma topraklaması', sayi(R.RE, 2) + ' Ω']];
    return '<div class="og-ozet">' + oz.map(function (q) { return '<div><span>' + q[0] + '</span><b>' + q[1] + '</b></div>'; }).join('') + '</div>' +
      '<div class="og-dugmeler"><button type="button" class="btn pri" data-og-is="takdxf">Pafta takımı (DXF)</button><button type="button" class="btn pri" data-og-is="takpdf">Pafta takımı (PDF)</button><button type="button" class="btn" data-og-is="pdf">Hesap raporu (PDF)</button></div>' +
      '<div id="ogPafta">' + ogPaftaHtml(R) + '</div>' +
      '<h2>Kontroller</h2>' + ogKontSirali(R).map(function (q) { var z = OG_SEV[q.sev]; return '<div class="og-k ' + z[0] + '"><b>' + z[1] + '</b><div><strong>' + esc(q.ad) + ':</strong> ' + esc(q.acik) + (q.kaynak ? '<small>' + esc(q.kaynak) + '</small>' : '') + '</div></div>'; }).join('') +
      ((OGS.pafta || 0) === 1 ? '<h2>Primer malzeme listesi (TEDAŞ Form-13 kodları)</h2><table class="og-t"><colgroup><col style="width:52px"><col style="width:40%"><col><col style="width:52px"></colgroup><thead><tr><th>Kod</th><th>Malzeme</th><th>Karakteristik</th><th>Adet</th></tr></thead><tbody>' + R.primer.map(function (m) { return '<tr><td><b>' + esc(m[0]) + '</b></td><td>' + esc(m[1]) + '</td><td>' + esc(m[2]) + '</td><td>' + m[3] + '</td></tr>'; }).join('') + '</tbody></table>' + ogArsiv() : '') +
      '<details class="og-grup" data-og-grup="dosya"' + (OGS.acik && OGS.acik.dosya ? ' open' : '') + '><summary>Proje dosyasında istenenler</summary><p class="note" style="margin:0 0 4px">3. şahıs tüketim tesisi, TEDAŞ onay usulü 2016/1 madde 5.4. “Siz” yazanları program üretmez.</p>' + R.dosya.map(function (q) { var z = OG_DOS[q.durum]; return '<div class="og-k ' + z[0] + '"><b>' + z[1] + '</b><div>' + q.no + '. ' + esc(q.ad) + (q.not ? '<small>' + esc(q.not) + '</small>' : '') + '</div></div>'; }).join('') + '</details>' +
      '<details class="og-grup" data-og-grup="malzeme"' + (OGS.acik && OGS.acik.malzeme ? ' open' : '') + '><summary>Malzeme listesi</summary><table class="og-t"><colgroup><col style="width:42%"><col><col style="width:78px"></colgroup><thead><tr><th>Malzeme</th><th>Özellik</th><th>Miktar</th></tr></thead><tbody>' + ogMalz(R).map(function (m) { return '<tr><td>' + esc(m[0]) + '</td><td>' + esc(m[1]) + '</td><td>' + (m[2] ? sayi(m[2]) + ' ' : '') + m[3] + '</td></tr>'; }).join('') + '</tbody></table></details>' +
      '<p class="ana-not" style="text-align:left">Ön projedir. “Varsayım” yazan değerler kaynağıyla doğrulanmadı; son kontrol ve sorumluluk proje müellifindedir.</p>';
  }
  // malzeme listesi + pano çıkış kabloları (kesite göre toplam)
  function ogMalz(R) {
    var K = {}, C = OGS.L && OGS.L[2] ? OGS.L[2].cikis.c.filter(function (c) { return c && c.kablo; }) : [];
    C.forEach(function (c) { var k = (c.S > 16 ? '3x' + c.S + '+' + c.kb.N : '4x' + c.S) + ' mm² NYY'; if (!c.L) k += ', boyu girilmedi'; K[k] = (K[k] || 0) + (c.L || 0) * c.adet; });
    return R.malzeme.concat(Object.keys(K).map(function (k) { return ['Pano çıkış kablosu', k, Math.ceil(K[k]), 'm']; }));
  }
  function ogUst() {
    var K = OGS.db.k, id = Object.keys(K);
    return '<label class="og-f">Proje adı<input data-og="ad" value="' + esc(ogG().ad || '') + '" placeholder="ör. Yılmaz Gıda trafo merkezi"></label>' +
      (id.length > 1 ? '<label class="og-f">Kayıtlı hesaplar<select data-og-sec="1">' + id.map(function (q) { return '<option value="' + q + '"' + (q === OGS.id ? ' selected' : '') + '>' + esc(K[q].ad || 'Adsız hesap') + '</option>'; }).join('') + '</select></label>' : '') +
      '<button type="button" class="btn" data-og-is="yeni">Yeni hesap</button><button type="button" class="btn" data-og-is="yedek">Yedekle</button><button type="button" class="btn" data-act="jsonYukle">Yedekten yükle</button>' + (id.length > 1 ? '<button type="button" class="btn" data-og-is="sil">Bu hesabı sil</button>' : '');
  }
  function ogCiz() { var e = $('#ogSayfa'); if (!e) return; OGS.dolu = ogR().eksik ? 0 : 1; var s = ogSonuc(); e.innerHTML = '<div class="og-ust" id="ogUst">' + ogUst() + '</div><div id="ogSekme"></div><div class="og-izgara"><div class="og-form"><div id="ogForm">' + ogForm() + '</div></div><div class="og-sonuc" id="ogSonuc">' + s + '</div></div>'; ogYan(); }
  function ogDosya(u) { return (ogG().ad || 'Trafo merkezi').replace(/[\\/:*?"<>|]+/g, ' ').trim() + u; }
  // v210: tesis bilgi formu taslağı (Form-4.d, 3. şahıs tüketim tesisi); boş kalanı projeci doldurur
  function ogForm4d(R, bas, tab) {
    var g = ogP(), b = '(doldurulacak)', dr = R.g.tip === 'direk', v0 = OGS.L[0], cR = OGS.L[2].cikis.c.filter(function (c) { return c && c.kablo; }), agM = cR.reduce(function (a, c) { return a + (c.L || 0) * c.adet; }, 0), km = function (m) { return m ? sayi(m / 1000, 3) + ' km' : '-'; };
    bas('Tesis bilgi formu taslağı (Form-4.d)');
    tab(null, [['Dağıtım şirketi', g.idare || 'SEDAŞ'], ['İl / ilçe / mahalle', [g.il, g.ilce, g.mahalle].filter(Boolean).join(' / ') || b], ['Ada / parsel', (g.ada || '-') + ' / ' + (g.parsel || '-')], ['A1. Tüketim tesisinin adı', g.isAdi || g.ad || b], ['A2. Tesis sahibi', g.sahip || b], ['A3. Kurulu güç / talep gücü', (g.kuruluKW ? g.kuruluKW + ' kW' : b) + ' / ' + sayi(R.g.talepKW, 1) + ' kW'], ['A4. Enerji müsaadesi alınan kurum', g.idare || 'SEDAŞ'], ['A5. Enerji müsaadesi tarihi ve sayısı', g.musaade || b], ['B. Mevcut tüketim tesisi', 'yeni tesis; mevcut trafo, direk ve kablo varsa yazılır'],
      ['C1. YG/AG trafo sayısı', dr ? 'direk tipi 1 adet, ' + sayi(R.S) + ' kVA' : 'bina tipi (beton köşk) 1 adet, ' + sayi(R.S) + ' kVA'], ['C2. Direkler', dr ? (R.g.direkTip === 'beton' ? 'beton' : 'demir') + ' trafo direği 1 adet' : '-'], ['C3. YG kablo uzunluğu', R.ogKesit ? km(+R.g.ogL) + ', 3x(1x' + R.ogKesit + '/' + R.siper + ') mm² XLPE ' + R.g.ogMalz : '-'], ['C3. AG kablo uzunluğu', km(agM)],
      ['D. Açıklamalar', (g.isAdi || g.ad || 'Tesis') + ' için ' + sayi(R.g.talepKW, 1) + ' kW talep gücünü karşılamak üzere ' + sayi(R.S) + ' kVA, ' + (R.Um === 36 ? '33' : window.TuelsanOG.fy(R.g.Un)) + '/0,4 kV trafo merkezi projelendirilmiştir. Bağlantı noktası: ' + (g.bagAd || b) + '. Keşif yılı: ' + (g.kesifYil || b) + '. Esas alınanlar: Elektrik Kuvvetli Akım Tesisleri Yönetmeliği, Elektrik Tesislerinde Topraklamalar Yönetmeliği, Elektrik Tesisleri Proje Yönetmeliği, TEDAŞ 2016/1 onay usulü ve yürürlükteki TEDAŞ şartnameleri.']], { 0: { cellWidth: 60, fontStyle: 'bold' } });
  }
  function ogPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var R = ogR(); if (R.eksik) { toast(R.eksik); return; }
    var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), y = 18, M = S.M || {};
    doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
    var bas = function (t, h) { if (y > 262) { doc.addPage(); y = 18; } doc.setFont('TS', 'bold'); doc.setFontSize(h || 11); doc.setTextColor(25, 30, 40); doc.text(t, 15, y); y += 2.5; };
    var tab = function (head, body, kol) { doc.autoTable({ startY: y, head: head ? [head] : undefined, body: body, theme: 'grid', margin: { left: 15, right: 15 }, styles: { font: 'TS', fontSize: 8, cellPadding: 1.2, lineColor: [175, 175, 175], lineWidth: 0.12, textColor: [25, 30, 40], valign: 'middle' }, headStyles: { font: 'TS', fontStyle: 'bold', fillColor: [230, 235, 243], textColor: [25, 30, 40] }, columnStyles: kol, rowPageBreak: 'avoid' }); y = doc.lastAutoTable.finalY + 8; };
    doc.setFont('TS', 'bold'); doc.setFontSize(15); doc.text(ogG().ad || 'Trafo merkezi', 15, y); y += 6;
    doc.setFont('TS', 'normal'); doc.setFontSize(9.5); doc.text((R.g.tip === 'direk' ? 'Direk tipi' : 'Beton köşk') + ' trafo merkezi hesap raporu, ' + sayi(R.S) + ' kVA, ' + window.TuelsanOG.fy(R.g.Un) + ' kV şebeke · ' + new Date().toLocaleDateString('tr-TR'), 15, y); y += 9;
    OGS.L = ogTakim(R); ogForm4d(R, bas, tab);
    R.bolum.forEach(function (b) { bas(b.ad); tab(['', 'Değer', 'Hesap', 'Kaynak'], b.s.map(function (q) { return [q.ad, q.deger + (q.durum === 'varsayım' ? ' (varsayım)' : ''), q.islem, q.kaynak]; }), { 0: { cellWidth: 44 }, 1: { cellWidth: 42, fontStyle: 'bold' }, 2: { cellWidth: 48 } }); });
    var cR = OGS.L[2] ? OGS.L[2].cikis.c.filter(function (c) { return c && c.kablo; }) : [];
    if (cR.length) { bas('AG pano çıkış kabloları'); tab(['Çıkış', 'kW', 'Akım (A)', 'gG (A)', 'Kablo', 'Iz (A)', 'Boy (m)', 'Düşüm (%)', 'Kayıp (kW)'], cR.map(function (c) { return [c.ad, sayi(c.kW, 1), sayi(c.I, 1), String(c.bus), c.kablo, sayi(c.iz), c.L ? sayi(c.L) : '-', c.du != null ? sayi(c.du, 2) : '-', c.dp != null ? sayi(c.dp, 2) : '-']; }), { 0: { cellWidth: 36 }, 4: { cellWidth: 44 } }); }
    bas('Kontroller'); tab(['Durum', 'Konu', 'Açıklama'], ogKontSirali(R).map(function (q) { return [OG_SEV[q.sev][1], q.ad, q.acik]; }), { 0: { cellWidth: 16, fontStyle: 'bold' }, 1: { cellWidth: 38 } });
    bas('Primer malzeme listesi (Form-13 kodları)'); tab(['Kod', 'Malzeme', 'Karakteristik', 'Adet'], R.primer.map(function (m) { return m.slice(0, 4).map(String); }), { 0: { cellWidth: 14, fontStyle: 'bold' }, 1: { cellWidth: 66 }, 3: { cellWidth: 14 } });
    bas('Proje dosyasında istenenler (onay usulü 2016/1, md. 5.4)'); tab(['No', 'Belge', 'Durum', 'Not'], R.dosya.map(function (q) { return [String(q.no), q.ad, { hazir: 'Hazır', kismi: 'Kısmen', siz: 'Projeci ekler', yok: 'İstenmez' }[q.durum], q.not]; }), { 0: { cellWidth: 10 }, 1: { cellWidth: 66 }, 2: { cellWidth: 24, fontStyle: 'bold' } });
    bas('Malzeme listesi'); tab(['Malzeme', 'Özellik', 'Miktar'], ogMalz(R).map(function (m) { return [m[0], m[1], (m[2] ? sayi(m[2]) + ' ' : '') + m[3]]; }), { 0: { cellWidth: 66 }, 2: { cellWidth: 24 } });
    
    var n = doc.getNumberOfPages(); for (var i = 1; i <= n; i++) { doc.setPage(i); doc.setFont('TS', 'normal'); doc.setFontSize(7.5); doc.setTextColor(110); doc.text('Ön projedir; “varsayım” yazan değerler doğrulanmalıdır. Sorumluluk proje müellifindedir.', 15, 290); doc.text(i + ' / ' + n, 195, 290, { align: 'right' }); }
    dosyaKaydet(ogDosya(' OG hesap raporu.pdf'), doc.output('arraybuffer'));
  }
  (function () {
    var k = document.getElementById('ogSayfa'); if (!k) return;
    k.addEventListener('toggle', function (e) { var d = e.target.closest && e.target.closest('[data-og-grup]'); if (d) { OGS.acik = OGS.acik || {}; OGS.acik[d.getAttribute('data-og-grup')] = d.open; } }, true);
    // güç ilk girildiğinde öteki alanlar da gelir; yazılan alan ve imleç korunur
    var ogFormSessiz = function () { var a = document.activeElement, ad = a && a.getAttribute('data-og'), b = a && a.selectionStart; if (a && a.closest('#ogForm') || !a || a === document.body) { ogFormCiz(); var y = ad && $('#ogForm [data-og="' + ad + '"]'); if (y) { y.focus({ preventScroll: true }); try { y.setSelectionRange(b, b); } catch (e) { } } } };
    var yenile = function (ms) { clearTimeout(OGS.t); OGS.t = setTimeout(function () { ogTazele(); if (!OGS.dolu && !ogR().eksik) { OGS.dolu = 1; ogFormSessiz(); } }, ms); };
    var degis = function (e) {
      var hs = e.target.closest('[data-og-huc]'); if (hs) { var hL = ogHuc(), hi = +hs.getAttribute('data-og-huc'); if (hL[hi] !== hs.value) { hL[hi] = hs.value; ogHucYaz(hL, hi); } return; }
      if (e.target.id === 'ogAra') { if ((OGS.ara || '') === e.target.value) return; OGS.ara = e.target.value; $('#ogArs').innerHTML = ogArsivListe(); return; }
      var ek = e.target.closest('[data-og-ek]'); if (ek) { var ey = ek.getAttribute('data-og-ek').split('.'), eS = ogEk()[+ey[0]]; if (!eS || String(eS[ey[1]] == null ? '' : eS[ey[1]]) === ek.value) return; eS[ey[1]] = ek.value; ogKaydet(); yenile(900); return; }
      var ck = e.target.closest('[data-og-ck]'); if (ck) { var y = ck.getAttribute('data-og-ck').split('.'), L = ogG().ck = ogG().ck || []; while (L.length <= +y[0]) L.push({}); if ((L[+y[0]][y[1]] || '') === ck.value) return; L[+y[0]][y[1]] = ck.value; ogKaydet(); yenile(300); return; }
      var a = e.target.closest('[data-og]'); if (!a) return; var ad = a.getAttribute('data-og'), v = a.type === 'checkbox' ? a.checked : a.value;
      if (ogG()[ad] === v) return; ogG()[ad] = v; ogKaydet();
      if (ad === 'koskTip' && v) { var kT = window.TuelsanOG.KOSK[v]; ogG().koskL = String(kT[1]); ogG().koskW = '2550'; ogG().koskH = '3700'; ogKaydet(); }
      if (ad === 'koskTip' || ad === 'tip' || ad === 'topTip' || ad === 'ogKablo' || ad === 'cubukTip' || ad === 'yalitim') { ogFormCiz(); var o = $('#ogForm [data-og="' + ad + '"]'); if (o) o.focus(); }
      yenile(a.tagName === 'INPUT' && a.type !== 'checkbox' ? 300 : 0);
    };
    k.addEventListener('input', degis); k.addEventListener('change', function (e) {
      if (e.target.id === 'ogParsel') { if (e.target.files[0]) ogParselOku(e.target.files[0]); return; }
      if (e.target.closest('[data-og-sec]')) { OGS.id = e.target.value; ogKaydet(); ogCiz(); return; } degis(e);
    });
    k.addEventListener('click', function (e) {
      var s = e.target.closest('[data-og-pafta]'); if (s) { OGS.pafta = +s.getAttribute('data-og-pafta'); OGS.yer = ''; ogTazele(true); return; }
      s = e.target.closest('[data-og-yer]'); if (s) { var yk = s.getAttribute('data-og-yer'); OGS.yer = OGS.yer === yk ? '' : yk; ogPaftaCiz(); return; }
      if (OGS.yer && e.target.closest('#ogPafta .og-pafta') && ogYerSec(e)) return;
      var b = e.target.closest('[data-og-is]'); if (!b) return; var i = b.getAttribute('data-og-is');
      if (i === 'pdf') ogPdf(); else if (i === 'takpdf') ogTakPdf(); else if (i === 'takdxf') ogTakDxf(); else if (i === 'tekdxf') ogTakDxf(true); else if (i === 'buyut') ogBuyut();
      else if (i === 'ckekle') { var ck = ogG().ck = ogG().ck && ogG().ck.length ? ogG().ck : [{}]; ck.push({}); ogKaydet(); ogFormCiz(); var yi = $('[data-og-ck="' + (ck.length - 1) + '.ad"]'); if (yi) yi.focus(); }
      else if (i === 'cksil') { (ogG().ck || []).splice(+b.dataset.i, 1); ogKaydet(); ogFormCiz(); yenile(0); }
      else if (i === 'hekle') { var h1 = ogHuc(), hy = h1.length && /^(sg|kk)$/.test(h1[h1.length - 1]) ? h1.length - 1 : h1.length; h1.splice(hy, 0, h1.indexOf('ks') < 0 ? 'ks' : h1.indexOf('ol') < 0 ? 'ol' : 'bos'); ogHucYaz(h1, hy); }
      else if (i === 'hsil') { var h2 = ogHuc(); h2.splice(+b.dataset.i, 1); ogHucYaz(h2, Math.max(0, +b.dataset.i - 1)); }
      else if (i === 'yukari' || i === 'asagi') { var h3 = ogHuc(), n0 = +b.dataset.i, n1 = n0 + (i === 'yukari' ? -1 : 1), hg = h3[n0]; h3[n0] = h3[n1]; h3[n1] = hg; ogHucYaz(h3, n1); }
      else if (i === 'arsekle') { var aE = ogEk(), aK = b.dataset.kod, aF = window.TuelsanForm13.kod[aK]; aE.push({ kod: aK, oz: aF[2], adet: aF[3] }); ogG().ekP = aE; ogKaydet(); ogTazele(); toast(aK + ' primer teçhizat listesine eklendi'); }
      else if (i === 'arssil') { ogEk().splice(+b.dataset.i, 1); ogKaydet(); yenile(0); }
      else if (i === 'koskboy') { var kB = +b.dataset.boy, kO = window.TuelsanOG.KOSK, kS = Object.keys(kO).filter(function (q) { return kO[q][1] >= kB; })[0]; if (ogG().koskTip) { ogG().koskTip = kS || ''; if (kS) kB = kO[kS][1]; } ogG().koskL = String(kB); ogKaydet(); ogFormCiz(); yenile(0); }
      else if (i === 'vazsil') { var v = ogG().vaz || {}; ogG().vaz = v.parsel ? { parsel: v.parsel, x0: v.x0, y0: v.y0, sis: v.sis } : null; OGS.yer = ''; ogKaydet(); ogPaftaCiz(); }
      else if (i === 'boyal') { ogG().ogL = b.dataset.boy; ogKaydet(); ogFormCiz(); yenile(0); }
      else if (i === 'yedek') tumYedek();
      else if (i === 'yeni') { ogYeni(); ogKaydet(); ogCiz(); }
      else if (i === 'sil') { if (b.dataset.onay) { delete OGS.db.k[OGS.id]; OGS.id = Object.keys(OGS.db.k)[0]; ogKaydet(); ogCiz(); } else { b.dataset.onay = 1; b.textContent = 'Silinsin mi? Yeniden basın'; b.classList.add('dan'); } }
    });
    window.BeyOG = { ac: function () { ogYukle(); ogCiz(); } };
  })();
