/* Tesisat planı: mimari DXF üzerine priz / aydınlatma / anahtar / cihaz yerleştirme, linye güzergâhı ve uzunluğu,
   yükleme tablosu satırları ve tesisat planı paftası. Koordinatlar metre; mimari çizgiler sıkıştırılmış metin olarak saklanır. */
(function (root) {
  'use strict';
  // ---------------------------------------------------------------- sembol türleri
  // g: sayım grubu, h: montaj yüksekliği (m), ac: yükleme tablosu açıklaması (cihazlar), kisa: sembol içi kısaltma
  var TUR = {
    priz: { ad: 'Topraklı priz', g: 'priz', h: 0.4 },
    etanj: { ad: 'Etanj priz (ıslak hacim)', g: 'priz', h: 1.2 },
    priz3: { ad: 'Trifaze priz', g: 'priz3', h: 0.4 },
    lamba: { ad: 'Tavan armatürü', g: 'isik', h: null },
    aplik: { ad: 'Aplik', g: 'isik', h: 2.0 },
    etanjL: { ad: 'Etanj armatür', g: 'isik', h: null },
    spot: { ad: 'Spot', g: 'isik', h: null },
    anahtar: { ad: 'Adi anahtar', g: 'anahtar', h: 1.1 },
    komutator: { ad: 'Komütatör / vaviyen', g: 'anahtar', h: 1.1 },
    firin: { ad: 'Fırın', g: 'cihaz', h: 0.4, ac: 'Fırın', kisa: 'F', w: 2000 },
    ocak: { ad: 'Ocak', g: 'cihaz', h: 0.6, ac: 'Ocak', kisa: 'O', w: 3000 },
    bulasik: { ad: 'Bulaşık makinesi', g: 'cihaz', h: 0.4, ac: 'Bulaşık Makinesi', kisa: 'BM', w: 2500 },
    camasir: { ad: 'Çamaşır makinesi', g: 'cihaz', h: 0.4, ac: 'Çamaşır Makinesi', kisa: 'ÇM', w: 2500 },
    kurutma: { ad: 'Kurutma makinesi', g: 'cihaz', h: 0.4, ac: 'Kurutma Makinesi', kisa: 'KM', w: 2500 },
    klima: { ad: 'Klima', g: 'cihaz', h: 2.2, ac: 'Klima', kisa: 'KL', egri: 'C', w: 2000 },
    kombi: { ad: 'Kombi', g: 'cihaz', h: 1.5, ac: 'Kombi', kisa: 'KB', w: 200 },
    termosifon: { ad: 'Termosifon', g: 'cihaz', h: 1.8, ac: 'Termosifon', kisa: 'T', w: 2000 },
    // zayıf akım (g: 'zayif', sis: sistem). Linyeye girmez, güç almaz; bağlantı hatları sistemine göre kutusuna kurulur.
    data: { ad: 'Data prizi (RJ45)', g: 'zayif', sis: 'data', h: 0.4, kisa: 'D' },
    tel: { ad: 'Telefon prizi (RJ45)', g: 'zayif', sis: 'data', h: 0.4, kisa: 'T' },
    tv: { ad: 'TV / uydu prizi', g: 'zayif', sis: 'tv', h: 0.4, kisa: 'TV' },
    fo: { ad: 'Fiber optik priz', g: 'zayif', sis: 'fo', h: 0.4, kisa: 'FO' },
    diafon: { ad: 'Diafon iç ünitesi', g: 'zayif', sis: 'diafon', h: 1.5, kisa: 'DF' },
    diafonbtn: { ad: 'Diafon kapı paneli (butonu)', g: 'zayif', sis: 'diafon', h: 1.4, kisa: 'KP' },
    zil: { ad: 'Zil', g: 'zayif', sis: 'zil', h: 2.0, kisa: 'Zİ' },
    zilbtn: { ad: 'Zil butonu', g: 'zayif', sis: 'zil', h: 1.4, kisa: 'ZB' },
    dedektor: { ad: 'Duman dedektörü', g: 'zayif', sis: 'yangin', h: null, kisa: 'DD' },
    yanbtn: { ad: 'Yangın ihbar butonu', g: 'zayif', sis: 'yangin', h: 1.4, kisa: 'YB' },
    siren: { ad: 'Yangın sireni (flaşörlü)', g: 'zayif', sis: 'yangin', h: 2.3, kisa: 'S' },
    cikis: { ad: 'Çıkış yönlendirme armatürü', g: 'zayif', sis: 'acil', h: 2.3, kisa: 'ÇIKIŞ' },
    zpano: { ad: 'Daire zayıf akım panosu', g: 'zayif', sis: 'kutu', h: 1.6, kisa: 'ZP', kutu: 1 },
    ktk: { ad: 'Kat terminal kutusu (KTK)', g: 'zayif', sis: 'kutu', h: 1.6, kisa: 'KTK', kutu: 1 },
    btk: { ad: 'Bina giriş terminal kutusu (internet)', g: 'zayif', sis: 'kutu', h: 1.6, kisa: 'BTK', kutu: 1 },
    telkutu: { ad: 'Telefon dağıtım kutusu', g: 'zayif', sis: 'kutu', h: 1.6, kisa: 'TEL', kutu: 1 },
    tvkutu: { ad: 'TV dağıtım kutusu (multiswitch)', g: 'zayif', sis: 'kutu', h: 1.6, kisa: 'TVK', kutu: 1 },
    yanpanel: { ad: 'Yangın alarm kontrol paneli', g: 'zayif', sis: 'kutu', h: 1.6, kisa: 'YAP', kutu: 1 }
  };
  // zayıf akım sistemleri: bağlandığı kutular (öncelik sırasıyla), topoloji (yildiz: her cihaza ayrı kablo, hat: seri / döngü) ve varsayılan kablo
  var ZSIS = {
    data: { ad: 'Data / telefon', kok: ['zpano', 'ktk', 'btk', 'telkutu'], topo: 'yildiz', kablo: 'CAT6', renk: ['#0b7285', 4] },
    tv: { ad: 'TV / uydu', kok: ['zpano', 'tvkutu', 'ktk'], topo: 'yildiz', kablo: 'RG6', renk: ['#6741d9', 6] },
    fo: { ad: 'Fiber optik', kok: ['zpano', 'ktk', 'btk'], topo: 'yildiz', kablo: '1x2 F/O (G.657)', renk: ['#e8590c', 30] },
    diafon: { ad: 'Diafon', kok: ['zpano', 'ktk', 'diafonbtn'], topo: 'yildiz', kablo: 'CAT6', renk: ['#2b8a3e', 3] },
    zil: { ad: 'Zil', kok: ['pano', 'zil'], topo: 'hat', kablo: '2x0,8 mm zil teli', renk: ['#868e96', 8] },
    yangin: { ad: 'Yangın algılama', kok: ['yanpanel'], topo: 'hat', kablo: 'JE-H(St)H 2x2x0,8 FE180', renk: ['#c92a2a', 1] }
  };
  var ARACLAR = [['priz', 'etanj', 'priz3'], ['lamba', 'aplik', 'etanjL', 'spot'], ['anahtar', 'komutator'], ['firin', 'ocak', 'bulasik', 'camasir', 'kurutma', 'klima', 'kombi', 'termosifon']];
  var ZARACLAR = [['data', 'tel', 'tv', 'fo'], ['diafon', 'diafonbtn', 'zil', 'zilbtn'], ['dedektor', 'yanbtn', 'siren', 'cikis'], ['zpano', 'ktk', 'btk', 'telkutu', 'tvkutu', 'yanpanel']];
  var RENK = [['#d62728', 1], ['#1f6fd1', 5], ['#2a9d3a', 3], ['#e07b00', 30], ['#8e44ad', 6], ['#8c564b', 34], ['#d6338a', 211], ['#0e9aa7', 4], ['#9a8b00', 50], ['#555555', 8]];
  function renk(no) { return RENK[(Math.max(1, no) - 1) % RENK.length]; }

  // ---------------------------------------------------------------- mimari: birim, katman süzme, sıkıştırma
  var GIZLI_RE = /dim|ölçü|olcu|olçu|hatch|tarama|tara|text|yazı|yazi|aks|grid|defpoint|mobil|furn|esya|eşya|vitrifiye|peyzaj|kot|xref|title|antet|cerceve|çerçeve|tefri[sş]|dö[sş]eme kapl/i;
  // Türkçe güvenli küçük harf; İ/I/ı hepsi "i" olur (MOBILYA, MERDİVEN, KAPI aynı tanınır)
  function kucuk(a) { var t = String(a || '').replace(/İ/g, 'i').replace(/I/g, 'i'); try { t = t.toLocaleLowerCase('tr'); } catch (e) { t = t.toLowerCase(); } return t.replace(/ı/g, 'i'); }
  function mimariHazirla(geo, birim) {
    var c = geo.cizgiler || [], x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    c.forEach(function (s) { x1 = Math.min(x1, s[0], s[2]); y1 = Math.min(y1, s[1], s[3]); x2 = Math.max(x2, s[0], s[2]); y2 = Math.max(y2, s[1], s[3]); });
    if (!c.length) { x1 = y1 = 0; x2 = y2 = 1; }
    var span = Math.max(x2 - x1, y2 - y1);
    var f = birim === 'mm' ? 0.001 : birim === 'cm' ? 0.01 : birim === 'm' ? 1 : (span > 1000 ? 0.001 : span > 100 ? 0.01 : 1);
    var kat = {}, ad = [];
    c.forEach(function (s) { if (!(s[4] in kat)) { kat[s[4]] = ad.length; ad.push(s[4]); } });
    var katmanlar = ad.map(function (k) { return { ad: k, n: 0, gizli: GIZLI_RE.test(kucuk(k)) }; });
    var seg = [];
    c.forEach(function (s) {
      var a = [(s[0] - x1) * f, (s[1] - y1) * f, (s[2] - x1) * f, (s[3] - y1) * f];
      if (Math.abs(a[0] - a[2]) + Math.abs(a[1] - a[3]) < 0.005) return;
      var ki = kat[s[4]]; katmanlar[ki].n++; seg.push(a[0], a[1], a[2], a[3], ki);
    });
    var yazilar = (geo.yazilar || []).filter(function (y) { return !/^\s*[\d.,]+\s*$/.test(y.s) && y.s.length <= 40; })
      .map(function (y) { return { s: y.s, x: (y.x - x1) * f, y: (y.y - y1) * f, k: y.katman, h: +((y.h || 0) * f).toFixed(3) }; });
    return { seg: seg, katmanlar: katmanlar, f: f, birim: f === 0.001 ? 'mm' : f === 0.01 ? 'cm' : 'm', W: (x2 - x1) * f, H: (y2 - y1) * f, yazilar: yazilar };
  }
  // sıkıştır: cm tamsayı, 36 tabanı; katmanı gizli olanlar atılır
  function sikistir(M, hepsi) {
    var gz = {}; if (!hepsi) M.katmanlar.forEach(function (k, i) { if (k.gizli) gz[i] = 1; });
    var out = [], kl = [], yeni = {};
    for (var i = 0; i < M.seg.length; i += 5) {
      var ki = M.seg[i + 4]; if (gz[ki]) continue;
      if (!(ki in yeni)) { yeni[ki] = kl.length; kl.push(M.katmanlar[ki].ad); }
      out.push([0, 1, 2, 3].map(function (j) { return Math.round(M.seg[i + j] * 100).toString(36); }).join(',') + (yeni[ki] ? ',' + yeni[ki].toString(36) : ''));
    }
    return { v: 1, k: kl, s: out.join(';'), W: M.W, H: M.H, y: (M.yazilar || []).slice(0, 300), hepsi: !!hepsi };
  }
  function ac(Z) {
    if (!Z || !Z.s) return { seg: [], katmanlar: [], W: Z ? Z.W : 0, H: Z ? Z.H : 0, yazilar: (Z && Z.y) || [] };
    var seg = [];
    Z.s.split(';').forEach(function (t) { var p = t.split(','); seg.push(parseInt(p[0], 36) / 100, parseInt(p[1], 36) / 100, parseInt(p[2], 36) / 100, parseInt(p[3], 36) / 100, p[4] ? parseInt(p[4], 36) : 0); });
    return { seg: seg, katmanlar: (Z.k || []).map(function (a) { return { ad: a }; }), W: Z.W, H: Z.H, yazilar: Z.y || [] };
  }

  // ---------------------------------------------------------------- MİMARİ ANALİZ VE TEMİZLEME
  // katman adından kategori; adı bir şey söylemiyorsa geometriden (analizde) karar verilir
  var KATEGORI = [['duvar', /duvar|wall|perde|beton|tu[gğ]la|bims|gazbeton|briket|a-wall|s-wall/i], ['kapi', /kap[ıi]|door|a-door/i], ['pencere', /pencere|window|glaz|do[gğ]rama|cam\b/i],
    ['kolon', /kolon|column|a-col|s-col|ki[rş]i[sş]|beam/i], ['merdiven', /merdiven|stair|rampa|basamak/i], ['mobilya', /mobil|furn|e[sş]ya|vitrifiye|sanit|tefri[sş]|dolap|esya|equip|peyzaj|bitki/i],
    ['olcu', /dim|ölçü|olcu|kot\b|elev/i], ['tarama', /hatch|tarama|\btara|pattern|patt/i], ['yazi', /text|yaz[ıi]|anno|not\b|title|antet|ba[sş]l[ıi]k/i], ['aks', /aks|grid|axis|defpoint|çer[cç]eve|cerceve|frame|xref|viewport/i]];
  var KAT_AD = { duvar: 'Duvar', kapi: 'Kapı', pencere: 'Pencere', kolon: 'Kolon / kiriş', merdiven: 'Merdiven', mobilya: 'Mobilya / vitrifiye', olcu: 'Ölçülendirme', tarama: 'Tarama', yazi: 'Yazı / antet', aks: 'Aks / çerçeve', diger: 'Diğer' };
  var GEREKSIZ = { mobilya: 1, olcu: 1, tarama: 1, yazi: 1, aks: 1 };
  function katmanKategori(ad) { var a = kucuk(ad); for (var i = 0; i < KATEGORI.length; i++) if (KATEGORI[i][1].test(a)) return KATEGORI[i][0]; return 'diger'; }
  // mimari yazılar: oda adı / pafta başlığı / not (malzeme, alan, kot, kod...). Temizlikte notlar gizlenir.
  var ODA_RE = /salon|oturma|mutfak|yatak|[çc]ocuk|banyo|\bwc\b|tuvalet|du[sş]|antre|giri[sş]|hol\b|koridor|balkon|teras|giyinme|[çc]ama[sş][ıi]r|kiler|ofis|b[uü]ro|depo|oda\b|odas[ıi]|merdiven|asans[oö]r|kazan|s[ıi]ğ[ıi]nak|ma[ğg]aza|d[uü]kkan|d[uü]kkân|lobi|bekleme|toplant|y[oö]netici|mescit|otopark|garaj|[çc]al[ıi][sş]ma|ebeveyn|misafir|vestiyer|lavabo|[sş]ofben|elektrik odas|jenerat[oö]r|pano/i;
  function yaziSinif(t) { var a = kucuk(t); if (/kat plan|plan[ıi]\s*$|vaziyet|bodrum kat|zemin kat|normal kat|[çc]at[ıi] kat/.test(a)) return 'baslik'; if (ODA_RE.test(a) && a.length <= 26 && !/izd[uü][sş][uü]m|korkuluk|kapa[ğg]|s[uü]zge[çc]/.test(a)) return 'oda'; return 'not'; }
  function katNo(t) { var a = kucuk(t); if (/bodrum/.test(a)) { var b = a.match(/(\d+)\s*\.?\s*bodrum/); return -(b ? +b[1] : 1); } if (/zemin/.test(a)) return 0; var m = a.match(/(\d+)\s*\.?\s*(normal\s*)?kat/); if (m) return +m[1]; if (/[çc]at[ıi]/.test(a)) return 9; return null; }
  // analiz: duvar çiftleri, kalınlık, boşluklar (kapı / pencere), üst üste binen ve açıkta kalan çizgiler
  function analiz(Mi, over) {
    over = over || {}; var anK = JSON.stringify(over);
    if (Mi._an && Mi._an.k === anK) return Mi._an;
    var S = Mi.seg, n = S.length / 5, kat = Mi.katmanlar.map(function (k) { return over[k.ad] || katmanKategori(k.ad); });
    var ang = new Float32Array(n), off = new Float32Array(n), t1 = new Float32Array(n), t2 = new Float32Array(n), len = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var x1 = S[i * 5], y1 = S[i * 5 + 1], x2 = S[i * 5 + 2], y2 = S[i * 5 + 3], L = Math.hypot(x2 - x1, y2 - y1); len[i] = L;
      var a = Math.atan2(y2 - y1, x2 - x1); if (a < 0) a += Math.PI; if (a >= Math.PI - 1e-6) a = 0; ang[i] = a;
      var ux = Math.cos(a), uy = Math.sin(a); off[i] = -uy * x1 + ux * y1;   // doğrultuya dik uzaklık
      var p1 = ux * x1 + uy * y1, p2 = ux * x2 + uy * y2; t1[i] = Math.min(p1, p2); t2[i] = Math.max(p1, p2);
    }
    // 1) üst üste binen / aynı çizgiler
    var ust = new Uint8Array(n), anah = {}, ustSay = 0;
    for (var j = 0; j < n; j++) {
      var k = Math.round(ang[j] * 573) + ':' + Math.round(off[j] * 200);
      (anah[k] = anah[k] || []).push(j);
    }
    Object.keys(anah).forEach(function (k) { var l = anah[k]; if (l.length < 2) return; l.sort(function (a, b) { return t1[a] - t1[b]; }); var sonB = t2[l[0]], sonI = l[0];
      for (var q = 1; q < l.length; q++) { var s = l[q]; if (t1[s] < sonB - 0.01) { var tamIc = t2[s] <= sonB + 0.005; if (tamIc) { ust[s] = 1; ustSay++; } } if (t2[s] > sonB) { sonB = t2[s]; sonI = s; } } });
    // 2) çift çizgili duvarlar: aynı doğrultuda, 5–50 cm aralıklı, en az 20 cm örtüşen paralel çizgiler
    var DISLA = { kapi: 1, pencere: 1, merdiven: 1 };
    var aday = []; for (var c = 0; c < n; c++) if (!ust[c] && len[c] >= 0.2 && !GEREKSIZ[kat[S[c * 5 + 4]]] && !DISLA[kat[S[c * 5 + 4]]]) aday.push(c);
    var kova = {}; aday.forEach(function (c) { var b = Math.round(ang[c] * 180 / Math.PI) % 180; (kova[b] = kova[b] || []).push(c); });
    var duvarSeg = new Uint8Array(n), parca = [], kal = {};
    Object.keys(kova).forEach(function (b) {
      var l = (kova[b] || []).concat(kova[(+b + 1) % 180] && +b !== 179 ? [] : []).slice().sort(function (p, q) { return off[p] - off[q]; });
      for (var p = 0; p < l.length; p++) {
        var A = l[p];
        for (var q = p + 1; q < l.length; q++) {
          var B = l[q], d = off[B] - off[A]; if (d < 0.07) continue; if (d > 0.5) break;
          var o1 = Math.max(t1[A], t1[B]), o2 = Math.min(t2[A], t2[B]); if (o2 - o1 < 0.2) continue;
          // arada başka paralel çizgi varsa (pencere camı) yine de duvar parçası sayılır; en yakın eş seçilir
          duvarSeg[A] = 1; duvarSeg[B] = 1;
          var tc = Math.round(d * 100); kal[tc] = (kal[tc] || 0) + (o2 - o1);
          parca.push({ a: ang[A], o: (off[A] + off[B]) / 2, t: d, s1: o1, s2: o2 });
          break;
        }
      }
    });
    // 3) boşluklar: aynı duvar şeridindeki (doğrultu + eksen + kalınlık) parçalar arasındaki 0,6–2,6 m aralıklar
    var serit = {};
    // şerit: aynı doğrultu, eksenleri 4 cm içinde (sıvalı / sıvasız parçalar, kalınlığı az farklı parçalar aynı duvar sayılır)
    var akova = {}; parca.forEach(function (w) { var ka = Math.round(w.a * 180 / Math.PI) % 180; (akova[ka] = akova[ka] || []).push(w); });
    Object.keys(akova).forEach(function (ka) { var l = akova[ka].sort(function (a, b) { return a.o - b.o; }), sn = 0, son0 = null;
      l.forEach(function (w) { if (son0 == null || w.o - son0 > 0.04) sn++; son0 = w.o; var k2 = ka + ':' + sn; (serit[k2] = serit[k2] || []).push(w); }); });
    var bosluk = [];
    Object.keys(serit).forEach(function (k2) {
      var l = serit[k2].sort(function (a, b) { return a.s1 - b.s1; }), son = l[0].s2, sonW = l[0];
      for (var q = 1; q < l.length; q++) {
        var g1 = son, g2 = l[q].s1, gw = g2 - g1;
        // boşluk, hemen yanındaki paralel bir duvarla kapanıyorsa (iki ayrı duvarın birleşimi) açıklık değildir
        var ortu = gw >= 0.6 && gw <= 2.6 && parca.some(function (p2) { return Math.abs(Math.sin(p2.a - l[q].a)) < 0.05 && Math.abs(p2.o - (l[q].o + sonW.o) / 2) > 0.04 && Math.abs(p2.o - (l[q].o + sonW.o) / 2) < 0.45 && p2.s1 <= g1 + 0.1 && p2.s2 >= g2 - 0.1; });
        if (gw >= 0.6 && gw <= 2.6 && !ortu) {
          var w = { a: l[q].a, o: (l[q].o + sonW.o) / 2, t: Math.max(l[q].t, sonW.t) }, ux = Math.cos(w.a), uy = Math.sin(w.a), mt = (g1 + g2) / 2, cx = ux * mt - uy * w.o, cy = uy * mt + ux * w.o;
          // boşluğun içinde duvara paralel çizgi var mı (pencere doğraması / camı)?
          var ic = 0, yayL = [0, 0, 0, 0, 0, 0, 0, 0], yayU = [0, 0, 0, 0, 0, 0, 0, 0], yayA = [9, 9, 9, 9, 9, 9, 9, 9], yayB = [-9, -9, -9, -9, -9, -9, -9, -9];
          for (var s = 0; s < n; s++) {
            var mx = (S[s * 5] + S[s * 5 + 2]) / 2, my = (S[s * 5 + 1] + S[s * 5 + 3]) / 2, pt = ux * mx + uy * my, po = -uy * mx + ux * my;
            if (pt > g1 + 0.02 && pt < g2 - 0.02 && Math.abs(po - w.o) < w.t / 2 + 0.02) { var da = Math.abs(ang[s] - w.a); if ((da < 0.05 || da > Math.PI - 0.05) && len[s] > gw * 0.6) ic++; }
            // kapı yayı: kısa parçalar, boşluğun bir ucundaki menteşeye kanat boyu kadar uzak, duvarın dışında
            if (len[s] < 0.4) {
              var ax = S[s * 5], ay = S[s * 5 + 1], bx = S[s * 5 + 2], by = S[s * 5 + 3], at = ux * ax + uy * ay, ao = -uy * ax + ux * ay, bt = ux * bx + uy * by, bo = -uy * bx + ux * by;
              if (Math.min(Math.abs(ao - w.o), Math.abs(bo - w.o)) >= w.t / 2 - 0.01) {
                [g1, g2].forEach(function (gg, gi) { [w.t / 2, -w.t / 2].forEach(function (fo, fi) { [gw, gw / 2].forEach(function (R, ri) {
                  var ra = Math.hypot(at - gg, ao - (w.o + fo)), rb = Math.hypot(bt - gg, bo - (w.o + fo));
                  var mt2 = (at + bt) / 2 - gg, mo2 = (ao + bo) / 2 - (w.o + fo), rr = Math.hypot(mt2, mo2) || 1, teg = Math.abs(((bt - at) * mt2 + (bo - ao) * mo2) / ((len[s] || 1) * rr));
                  if (Math.abs(ra - R) < R * 0.06 + 0.01 && Math.abs(rb - R) < R * 0.06 + 0.01 && (ao - w.o) * fo > 0 && teg < 0.35) {
                    var ix = gi * 4 + fi * 2 + ri, kt = ri ? (g1 + g2) / 2 : (gi ? g1 : g2), kf = w.o + fo, aci = Math.abs(Math.atan2(Math.abs(mo2), Math.abs(mt2)));
                    yayL[ix] += len[s]; yayA[ix] = Math.min(yayA[ix], aci); yayB[ix] = Math.max(yayB[ix], aci);
                    if (Math.hypot(at - kt, ao - kf) < 0.08 || Math.hypot(bt - kt, bo - kf) < 0.08) yayU[ix] = 1;
                  }
                }); }); });
              }
            }
          }
          var kod = '', kodD = 1e9;
          (Mi.yazilar || []).forEach(function (y) { var dy = Math.hypot(y.x - cx, y.y - cy); if (dy < Math.max(1.2, gw * 0.9) && dy < kodD) { var a2 = String(y.s).trim(); if (/^K\s?\d/i.test(a2)) { kod = 'kapi'; kodD = dy; } else if (/^(P|PD|PK)\s?\d{1,2}$/i.test(a2)) { kod = 'pencere'; kodD = dy; } } });
          var kanat = yayL.some(function (L, k) { return yayU[k] && L >= (k % 2 ? gw / 2 : gw) * 0.6 && yayB[k] - yayA[k] > 0.7; });
          bosluk.push({ x: cx, y: cy, w: gw, a: w.a, t: w.t, tip: kod || (kanat ? 'kapi' : ic >= 1 ? 'pencere' : 'bosluk'), guven: kod ? 3 : kanat ? 2 : ic >= 1 ? 1 : 0, g1: g1, g2: g2, o: w.o });
        }
        if (l[q].s2 > son) { son = l[q].s2; sonW = l[q]; }
      }
    });
    // aynı açıklığın kopyaları (sıva + duvar çizgisi gibi iç içe şeritler) tek kayıt
    bosluk.sort(function (a, b) { return b.t - a.t; });
    var tek = []; bosluk.forEach(function (b) { var e = tek.filter(function (q) { return Math.hypot(q.x - b.x, q.y - b.y) < Math.max(0.35, Math.min(q.w, b.w) / 2) && Math.abs(Math.sin(q.a - b.a)) < 0.1; })[0]; if (!e) tek.push(b); else if ((b.guven || 0) > (e.guven || 0)) { e.tip = b.tip; e.guven = b.guven; } });
    bosluk = tek;
    // 3b) duvar kesilmeden üstüne çizilmiş kapılar: kapı katmanındaki çizgi grupları (kanat + yay) en yakın duvara izdüşürülür
    var kk = [], kb = {}, kpar = [];
    for (var s4 = 0; s4 < n; s4++) if (kat[S[s4 * 5 + 4]] === 'kapi' && !ust[s4]) kk.push(s4);
    var kbul = function (i) { while (kpar[i] !== i) { kpar[i] = kpar[kpar[i]]; i = kpar[i]; } return i; };
    kk.forEach(function (s5, i) { kpar[i] = i; [0, 2].forEach(function (o) { var h = Math.round(S[s5 * 5 + o] / 0.05) + ':' + Math.round(S[s5 * 5 + o + 1] / 0.05); if (h in kb) kpar[kbul(i)] = kbul(kb[h]); else kb[h] = i; }); });
    var grup = {}; kk.forEach(function (s5, i) { var r = kbul(i), g = grup[r] = grup[r] || { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9, kisa: 0, yon: {} }; if (len[s5] < 0.35) { g.kisa++; g.yon[Math.round(ang[s5] * 6)] = 1; } g.x1 = Math.min(g.x1, S[s5 * 5], S[s5 * 5 + 2]); g.y1 = Math.min(g.y1, S[s5 * 5 + 1], S[s5 * 5 + 3]); g.x2 = Math.max(g.x2, S[s5 * 5], S[s5 * 5 + 2]); g.y2 = Math.max(g.y2, S[s5 * 5 + 1], S[s5 * 5 + 3]); });
    Object.keys(grup).forEach(function (r) {
      var g = grup[r], boy = Math.max(g.x2 - g.x1, g.y2 - g.y1); if (boy < 0.5 || boy > 2.8) return;
      if (bosluk.some(function (b) { return b.x > g.x1 - 0.2 && b.x < g.x2 + 0.2 && b.y > g.y1 - 0.2 && b.y < g.y2 + 0.2 && Math.abs(b.w - boy) < 0.4 * boy; })) return;   // bu kapı zaten duvar boşluğu olarak bulundu
      var kose = [[g.x1, g.y1], [g.x2, g.y1], [g.x1, g.y2], [g.x2, g.y2]], en = null, ed = 1e9, eS = null;
      parca.forEach(function (w) {
        var ux = Math.cos(w.a), uy = Math.sin(w.a), t1b = 1e9, t2b = -1e9, o1 = 1e9, o2 = -1e9;
        kose.forEach(function (p) { var t = ux * p[0] + uy * p[1], po = -uy * p[0] + ux * p[1]; t1b = Math.min(t1b, t); t2b = Math.max(t2b, t); o1 = Math.min(o1, po); o2 = Math.max(o2, po); });
        var d = Math.min(Math.abs(w.o - o1), Math.abs(w.o - o2));   // kapı (kanat + yay) duvarın bir yanında durur: duvar ekseni kutunun bir kenarındadır
        if (d > w.t / 2 + 0.1 || t2b < w.s1 - 2.6 || t1b > w.s2 + 2.6) return;
        var sp = Math.min(t2b, t1b + 2.6) - t1b; if (sp < 0.5) return;
        if (d < ed || (d === ed && sp > eS[1] - eS[0])) { ed = d; en = w; eS = [t1b, Math.min(t2b, t1b + 2.6)]; }
      });
      if (!en) return;
      var ux = Math.cos(en.a), uy = Math.sin(en.a), gw = eS[1] - eS[0], mt = (eS[0] + eS[1]) / 2, bx = ux * mt - uy * en.o, by = uy * mt + ux * en.o;
      if (bosluk.some(function (b) { return Math.hypot(b.x - bx, b.y - by) < 0.5 && Math.abs(b.w - gw) < 0.3; })) return;
      // grubun kendisi: yay (çok yönlü kısa parçalar) varsa kapı; yoksa yakındaki kod (K.. / P..), o da yoksa pencere
      var yayVar = g.kisa >= 4 && Object.keys(g.yon).length >= 3, kod = '', kodD = 1e9;
      (Mi.yazilar || []).forEach(function (y) { var dy = Math.hypot(y.x - bx, y.y - by); if (dy < Math.max(1.2, gw * 0.9) && dy < kodD) { var a2 = String(y.s).trim(); if (/^K\s?\d/i.test(a2)) { kod = 'kapi'; kodD = dy; } else if (/^(P|PD|PK)\s?\d{1,2}$/i.test(a2)) { kod = 'pencere'; kodD = dy; } } });
      // aynı yerde zaten tanınmış bir açıklık varsa ekleme
      if (bosluk.some(function (b) { return Math.abs(Math.sin(b.a - en.a)) < 0.1 && Math.abs(b.o - en.o) < 0.3 && Math.min(b.g2, eS[1]) - Math.max(b.g1, eS[0]) > -0.05; })) return;
      bosluk.push({ x: bx, y: by, w: gw, a: en.a, t: en.t, tip: kod || (yayVar ? 'kapi' : 'pencere'), g1: eS[0], g2: eS[1], o: en.o, kesik: false, guven: 2 });
    });
    // 4) açıkta kalan duvar uçları: başka hiçbir çizgiye 2 cm'den yakın olmayan duvar çizgisi uçları
    var hucre = {}, hk = function (x, y) { return Math.floor(x / 0.5) + ':' + Math.floor(y / 0.5); };
    for (var s2 = 0; s2 < n; s2++) { if (ust[s2]) continue; var bx1 = Math.min(S[s2 * 5], S[s2 * 5 + 2]), bx2 = Math.max(S[s2 * 5], S[s2 * 5 + 2]), by1 = Math.min(S[s2 * 5 + 1], S[s2 * 5 + 3]), by2 = Math.max(S[s2 * 5 + 1], S[s2 * 5 + 3]);
      for (var gx = Math.floor(bx1 / 0.5); gx <= Math.floor(bx2 / 0.5); gx++) for (var gy = Math.floor(by1 / 0.5); gy <= Math.floor(by2 / 0.5); gy++) { var hh = gx + ':' + gy; (hucre[hh] = hucre[hh] || []).push(s2); } }
    var dSeg = function (px, py, s) { var x1 = S[s * 5], y1 = S[s * 5 + 1], dx = S[s * 5 + 2] - x1, dy = S[s * 5 + 3] - y1, L2 = dx * dx + dy * dy || 1e-12, t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / L2)); return Math.hypot(px - x1 - t * dx, py - y1 - t * dy); };
    var acik = [];
    for (var w2 = 0; w2 < n; w2++) {
      if (!duvarSeg[w2]) continue;
      [[S[w2 * 5], S[w2 * 5 + 1]], [S[w2 * 5 + 2], S[w2 * 5 + 3]]].forEach(function (p) {
        var l = hucre[hk(p[0], p[1])] || [], bagli = l.some(function (s) { return s !== w2 && dSeg(p[0], p[1], s) < 0.02; });
        if (!bagli && !bosluk.some(function (b) { return Math.hypot(p[0] - b.x, p[1] - b.y) < b.w / 2 + b.t; })) acik.push(p);
      });
    }
    // katman özetleri: ad kategori vermiyorsa geometriden (duvar çizgisi oranı)
    var katSay = Mi.katmanlar.map(function () { return { n: 0, duvar: 0 }; });
    for (var s3 = 0; s3 < n; s3++) { var ki = S[s3 * 5 + 4]; katSay[ki].n++; if (duvarSeg[s3]) katSay[ki].duvar++; }
    var katmanlar = Mi.katmanlar.map(function (k, i) { var kt = kat[i]; if (kt === 'diger' && !over[k.ad] && katSay[i].n >= 4 && katSay[i].duvar / katSay[i].n > 0.6) kt = 'duvar'; return { ad: k.ad, kat: kt, n: katSay[i].n, duvarOran: katSay[i].n ? katSay[i].duvar / katSay[i].n : 0 }; });
    var kalinlik = Object.keys(kal).map(function (k3) { return { cm: +k3, m: kal[k3] }; }).sort(function (a, b) { return b.m - a.m; });
    var an = { k: anK, parcalar: parca, katmanlar: katmanlar, duvarSeg: duvarSeg, ust: ust, ustSay: ustSay, parca: parca.length, kalinlik: kalinlik, bosluk: bosluk, acik: acik, n: n };
    try { Object.defineProperty(Mi, '_an', { value: an, enumerable: false, configurable: true }); } catch (e) { }
    return an;
  }
  // temizlenmiş görünüm: mod 'yok' | 'gereksiz' | 'elektrik'; gizli: elle kapatılan katman adları. Orijinal hiç değişmez.
  function temizle(Mi, ayar) {
    ayar = ayar || {};
    var an = analiz(Mi, ayar.kat), mod = ayar.mod || 'yok', gizli = {}; (ayar.gizli || []).forEach(function (a) { gizli[a] = 1; });
    var gizliKat = an.katmanlar.map(function (k) { return !!gizli[k.ad] || (mod !== 'yok' && !!GEREKSIZ[k.kat]); });
    var seg = [], duv = [], kaldi = { n: 0 };
    for (var i = 0; i < an.n; i++) {
      var ki = Mi.seg[i * 5 + 4]; if (gizliKat[ki]) continue;
      if (mod !== 'yok' && an.ust[i]) continue;                                                 // üst üste binen kopyalar
      if (mod === 'elektrik' && an.katmanlar[ki].kat === 'diger' && !an.duvarSeg[i] && Math.hypot(Mi.seg[i * 5 + 2] - Mi.seg[i * 5], Mi.seg[i * 5 + 3] - Mi.seg[i * 5 + 1]) < 0.1) continue;   // kısa süs çizgileri
      if (an.duvarSeg[i] || an.katmanlar[ki].kat === 'duvar' || an.katmanlar[ki].kat === 'kolon') duv.push(seg.length / 5);
      seg.push(Mi.seg[i * 5], Mi.seg[i * 5 + 1], Mi.seg[i * 5 + 2], Mi.seg[i * 5 + 3], ki);
    }
    var yGiz = { olcu: 1, aks: 1, tarama: 1 }, kAd = {}; an.katmanlar.forEach(function (k) { kAd[k.ad] = k.kat; });
    var T = { seg: seg, katmanlar: Mi.katmanlar, W: Mi.W, H: Mi.H, yazilar: (Mi.yazilar || []).filter(function (y) { return !gizli[y.k] && !(mod !== 'yok' && (yGiz[kAd[y.k] || katmanKategori(y.k)] || yaziSinif(y.s) === 'not')); }), an: an, oran: { once: an.n, sonra: seg.length / 5 } };
    var duvK = ayar.duvar !== false && duv.length >= 4;
    T.imza = mod + '|' + (ayar.gizli || []).join(',') + '|' + (duvK ? 'D' : '') + (ayar.aciklik !== false ? 'A' : '');
    try { Object.defineProperty(T, '_duvIdx', { value: duvK ? duv : null, enumerable: false, configurable: true });
      Object.defineProperty(T, '_aciklik', { value: duvK && ayar.aciklik !== false ? an.bosluk : null, enumerable: false, configurable: true }); } catch (e) { }
    return T;
  }


  // ---------------------------------------------------------------- KAT BÖLGELERİ: aynı DXF'te yan yana çizilmiş katlar
  // duvar çizgilerinin 0,5 m ızgarada 1,5 m'den yakın kümeleri ayrı bir kat planıdır
  function bolgeler(Mi) {
    if (!Mi || !Mi.seg || !Mi.seg.length) return [];
    if (Mi._bol) return Mi._bol;
    var S = Mi.seg, idx = [];
    if (Mi._duvIdx) idx = Mi._duvIdx;
    else { var an = Mi.an || analiz(Mi); if (an.parca >= 4 && an.duvarSeg.length === S.length / 5) for (var i = 0; i < an.n; i++) { if (an.duvarSeg[i]) idx.push(i); } }
    if (idx.length < 4) { idx = []; for (var j = 0; j < S.length / 5; j++) if (Math.hypot(S[j * 5 + 2] - S[j * 5], S[j * 5 + 3] - S[j * 5 + 1]) >= 0.35) idx.push(j); }
    var g = 0.5, nx = Math.ceil((Mi.W + 1) / g) + 1, ny = Math.ceil((Mi.H + 1) / g) + 1, dolu = new Uint8Array(nx * ny), et = new Int32Array(nx * ny).fill(-1);
    idx.forEach(function (k) { var x1 = S[k * 5], y1 = S[k * 5 + 1], x2 = S[k * 5 + 2], y2 = S[k * 5 + 3], n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / (g * 0.5)) + 1;
      for (var a = 0; a <= n; a++) { var cx = Math.floor((x1 + (x2 - x1) * a / n) / g), cy = Math.floor((y1 + (y2 - y1) * a / n) / g); if (cx >= 0 && cy >= 0 && cx < nx && cy < ny) dolu[cy * nx + cx] = 1; } });
    var bl = [], R = 3;
    for (var c = 0; c < nx * ny; c++) {
      if (!dolu[c] || et[c] >= 0) continue;
      var no = bl.length, kuy = [c], b = { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9, n: 0 }; et[c] = no;
      while (kuy.length) { var u = kuy.pop(), ux = u % nx, uy = (u / nx) | 0; b.n++; b.x1 = Math.min(b.x1, ux * g); b.y1 = Math.min(b.y1, uy * g); b.x2 = Math.max(b.x2, (ux + 1) * g); b.y2 = Math.max(b.y2, (uy + 1) * g);
        for (var dy = -R; dy <= R; dy++) for (var dx = -R; dx <= R; dx++) { var vx = ux + dx, vy = uy + dy; if (vx < 0 || vy < 0 || vx >= nx || vy >= ny) continue; var v = vy * nx + vx; if (dolu[v] && et[v] < 0) { et[v] = no; kuy.push(v); } } }
      bl.push(b);
    }
    bl = bl.filter(function (b) { return (b.x2 - b.x1) * (b.y2 - b.y1) >= 15 && b.n >= 12; });
    if (bl.length < 2) { try { Object.defineProperty(Mi, '_bol', { value: [], enumerable: false, configurable: true }); } catch (e) { } return []; }
    bl.sort(function (a, b) { return Math.abs(a.x1 - b.x1) > 3 ? a.x1 - b.x1 : b.y1 - a.y1; });
    // adlar: "ZEMİN KAT PLANI", "1. KAT PLANI"... başlık yazısı bölgenin altında / üstünde ya da içinde
    bl.forEach(function (b, i) {
      var en = null, ed = 1e9;
      (Mi.yazilar || []).forEach(function (y) { if (yaziSinif(y.s) !== 'baslik') return; if (y.x < b.x1 - 2 || y.x > b.x2 + 2 || y.y < b.y1 - 5 || y.y > b.y2 + 5) return; var d = Math.hypot(y.x - (b.x1 + b.x2) / 2, y.y - (b.y1 + b.y2) / 2); if (d < ed) { ed = d; en = y; } });
      b.i = i; b.ad = en ? String(en.s).replace(/\s*plan[ıi]?\s*$/i, '').trim() : 'Bölge ' + (i + 1); b.kat = en ? katNo(en.s) : null;
    });
    var bil = bl.filter(function (b) { return b.kat != null; }).length;
    bl.forEach(function (b, i) { if (b.kat == null) b.kat = bil ? null : i; });
    try { Object.defineProperty(Mi, '_bol', { value: bl, enumerable: false, configurable: true }); } catch (e) { }
    return bl;
  }
  function bolgeBul(Mi, x, y) {
    var bl = bolgeler(Mi), en = -1, ed = 1e9;
    bl.forEach(function (b, i) { var dx = x < b.x1 ? b.x1 - x : x > b.x2 ? x - b.x2 : 0, dy = y < b.y1 ? b.y1 - y : y > b.y2 ? y - b.y2 : 0, d = Math.hypot(dx, dy); if (d < ed) { ed = d; en = i; } });
    return en;
  }
  // bir kattaki linyelerin panodan geldiği düşey geçiş noktası: kullanıcı yerleştirdiyse o, yoksa panonun bu kattaki izdüşümü
  function gecisNoktasi(pl, Mi, bi) {
    var bl = bolgeler(Mi), pb = pl.pano ? bolgeBul(Mi, pl.pano.x, pl.pano.y) : -1;
    if (bi < 0 || bi === pb || !bl[bi]) return null;
    var g = pl.gecis && pl.gecis[bi], b = bl[bi], p0 = bl[pb];
    var nok = g ? { x: g.x, y: g.y, elle: true } : { x: pl.pano.x - p0.x1 + b.x1, y: pl.pano.y - p0.y1 + b.y1, elle: false };
    var izx = nok.x - b.x1 + p0.x1, izy = nok.y - b.y1 + p0.y1;   // geçişin pano katındaki izdüşümü
    var kf = b.kat != null && p0.kat != null ? Math.abs(b.kat - p0.kat) : 1, katH = +String(pl.katH || '').replace(',', '.') || 3;
    nok.yatay = Math.abs(izx - pl.pano.x) + Math.abs(izy - pl.pano.y); nok.dusey = kf * katH; nok.ek = nok.yatay + nok.dusey;
    nok.bolge = b; nok.panoBolge = p0;
    return nok;
  }
  // ---------------------------------------------------------------- linyeler
  function linyeTur(pl, no) {
    var s = (pl.semboller || []).filter(function (q) { return q.l === no; });
    var cz = s.filter(function (q) { return TUR[q.t] && TUR[q.t].g === 'cihaz'; })[0];
    if (cz) return { tur: 'cihaz', ac: TUR[cz.t].ac, egri: TUR[cz.t].egri || '', w: TUR[cz.t].w };
    if (s.some(function (q) { return q.t === 'priz3'; })) return { tur: 'priz3', ac: 'Priz', faz: 'RST' };
    if (s.some(function (q) { return TUR[q.t] && TUR[q.t].g === 'priz'; })) return { tur: 'priz', ac: 'Priz' };
    if (s.some(function (q) { return TUR[q.t] && (TUR[q.t].g === 'isik' || TUR[q.t].g === 'anahtar'); })) return { tur: 'isik', ac: 'Aydınlatma' };
    return { tur: 'bos', ac: '' };
  }
  // dikdörtgensel (Manhattan) en küçük kapsayan ağaç: panodan başlayarak (Prim)
  function agac(noktalar) {
    var n = noktalar.length, ic = [true], en = [], ata = [], kenar = [];
    for (var i = 1; i < n; i++) { ic[i] = false; en[i] = Math.abs(noktalar[i][0] - noktalar[0][0]) + Math.abs(noktalar[i][1] - noktalar[0][1]); ata[i] = 0; }
    for (var k = 1; k < n; k++) {
      var b = -1; for (var j = 1; j < n; j++) if (!ic[j] && (b < 0 || en[j] < en[b])) b = j;
      ic[b] = true; kenar.push([ata[b], b, en[b]]);
      for (var j2 = 1; j2 < n; j2++) if (!ic[j2]) { var d = Math.abs(noktalar[j2][0] - noktalar[b][0]) + Math.abs(noktalar[j2][1] - noktalar[b][1]); if (d < en[j2]) { en[j2] = d; ata[j2] = b; } }
    }
    return kenar;
  }
  // ---------------------------------------------------------------- duvar algılama ve yaslama
  var DUVAR_MIN = 0.35;   // bundan kısa çizgiler (kapı yayı parçaları, tarama) duvar sayılmaz
  function duvarlar(Mi) {
    if (!Mi) return [];
    if (Mi._duv) return Mi._duv;
    var d = [], di = Mi._duvIdx;
    if (di) { di.forEach(function (k) { var i = k * 5, x1 = Mi.seg[i], y1 = Mi.seg[i + 1], x2 = Mi.seg[i + 2], y2 = Mi.seg[i + 3], L = Math.hypot(x2 - x1, y2 - y1); if (L >= 0.05) d.push([x1, y1, x2, y2, L]); }); try { Object.defineProperty(Mi, '_duv', { value: d, enumerable: false, configurable: true }); } catch (e) { } return d; }
    for (var i = 0; i < Mi.seg.length; i += 5) { var x1 = Mi.seg[i], y1 = Mi.seg[i + 1], x2 = Mi.seg[i + 2], y2 = Mi.seg[i + 3], L = Math.hypot(x2 - x1, y2 - y1); if (L >= DUVAR_MIN) d.push([x1, y1, x2, y2, L]); }
    try { Object.defineProperty(Mi, '_duv', { value: d, enumerable: false, configurable: true }); } catch (e) { }
    return d;
  }
  // (x, y) noktasına en yakın duvar yüzü: ayak noktası, duvar boyunca birim vektör, odaya bakan normal
  function enYakinDuvar(Mi, x, y, maxD) {
    var en = null, ed = maxD == null ? 0.8 : maxD;
    duvarlar(Mi).forEach(function (s) {
      var dx = s[2] - s[0], dy = s[3] - s[1], t = ((x - s[0]) * dx + (y - s[1]) * dy) / (s[4] * s[4]);
      t = Math.max(0, Math.min(1, t));
      var fx = s[0] + t * dx, fy = s[1] + t * dy, d = Math.hypot(x - fx, y - fy);
      if (d < ed) { ed = d; en = { fx: fx, fy: fy, ux: dx / s[4], uy: dy / s[4], d: d, s: s, t: t }; }
    });
    if (!en) return null;
    var nx = -en.uy, ny = en.ux;
    if ((x - en.fx) * nx + (y - en.fy) * ny < 0) { nx = -nx; ny = -ny; }   // tıklanan taraf = odanın içi
    en.nx = nx; en.ny = ny;
    return en;
  }
  var DUVAR_TUR = { priz: 1, etanj: 1, priz3: 1, anahtar: 1, komutator: 1, aplik: 1, firin: 1, ocak: 1, bulasik: 1, camasir: 1, kurutma: 1, klima: 1, kombi: 1, termosifon: 1, pano: 1,
    data: 1, tel: 1, tv: 1, fo: 1, diafon: 1, diafonbtn: 1, zil: 1, zilbtn: 1, yanbtn: 1, siren: 1, cikis: 1, zpano: 1, ktk: 1, btk: 1, telkutu: 1, tvkutu: 1, yanpanel: 1 };
  // sembolü duvara yasla: konum duvar yüzünde (+ montaj ofseti), r = odaya bakan normalin açısı (derece)
  function yasla(Mi, q, ofs, maxD) {
    if (!Mi || !DUVAR_TUR[q.t || 'pano']) return false;
    var w = enYakinDuvar(Mi, q.x, q.y, maxD);
    if (!w) { delete q.r; return false; }
    var o = +ofs || 0;
    q.x = +(w.fx + w.nx * o).toFixed(3); q.y = +(w.fy + w.ny * o).toFixed(3);
    q.r = Math.round(Math.atan2(w.ny, w.nx) * 180 / Math.PI * 10) / 10;
    return true;
  }
  function normal(q) { if (q.r == null) return null; var a = q.r * Math.PI / 180; return [Math.cos(a), Math.sin(a)]; }

  // ---------------------------------------------------------------- güzergâh: duvar kenarı ızgarası (Dijkstra, 4 yön, dönüş cezası)
  function izgara(Mi) {
    if (Mi._iz) return Mi._iz;
    var W = Mi.W + 1, H = Mi.H + 1, res = 0.1;
    while ((W / res) * (H / res) > 90000) res += 0.05;
    var nx = Math.ceil(W / res) + 2, ny = Math.ceil(H / res) + 2, N = nx * ny, duv = new Uint8Array(N), ox = -0.5, oy = -0.5;
    var hc = function (x, y) { var i = Math.floor((x - ox) / res), j = Math.floor((y - oy) / res); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i; };
    duvarlar(Mi).forEach(function (s) { var n = Math.ceil(s[4] / (res * 0.4)); for (var k = 0; k <= n; k++) { var c = hc(s[0] + (s[2] - s[0]) * k / n, s[1] + (s[3] - s[1]) * k / n); if (c >= 0) duv[c] = 1; } });
    // tanınan açıklıklar: kapı / boşluk geçilebilir (duvar kesilmemiş olsa bile), pencere kapalı (kablo pencereden geçmez)
    (Mi._aciklik || []).forEach(function (b) {
      var ux = Math.cos(b.a), uy = Math.sin(b.a), kap = b.tip === 'pencere', yt = kap ? 0 : b.t / 2 + 0.06, nt = Math.ceil((b.w - (kap ? 0 : 0.1)) / (res * 0.5)), nn = Math.max(1, Math.ceil(yt * 2 / (res * 0.5)));
      for (var a = 0; a <= nt; a++) for (var q = 0; q <= nn; q++) { var tt = -(b.w - (kap ? 0 : 0.1)) / 2 + (b.w - (kap ? 0 : 0.1)) * a / nt, oo = kap ? 0 : -yt + 2 * yt * q / nn, c = hc(b.x + ux * tt - uy * oo, b.y + uy * tt + ux * oo); if (c >= 0) duv[c] = kap ? 1 : 0; if (kap) break; }
    });
    // duvara uzaklık (hücre, 4 komşu BFS)
    var dist = new Int16Array(N).fill(-1), kuy = new Int32Array(N), bas = 0, son = 0;
    for (var c0 = 0; c0 < N; c0++) if (duv[c0]) { dist[c0] = 0; kuy[son++] = c0; }
    while (bas < son) { var c = kuy[bas++], i = c % nx, j = (c / nx) | 0, d = dist[c] + 1;
      if (i > 0 && dist[c - 1] < 0) { dist[c - 1] = d; kuy[son++] = c - 1; } if (i < nx - 1 && dist[c + 1] < 0) { dist[c + 1] = d; kuy[son++] = c + 1; }
      if (j > 0 && dist[c - nx] < 0) { dist[c - nx] = d; kuy[son++] = c - nx; } if (j < ny - 1 && dist[c + nx] < 0) { dist[c + nx] = d; kuy[son++] = c + nx; } }
    for (var c1 = 0; c1 < N; c1++) if (dist[c1] < 0) dist[c1] = 999;
    var iz = { kesin: !!Mi._duvIdx, res: res, nx: nx, ny: ny, N: N, ox: ox, oy: oy, duv: duv, dist: dist, hc: hc, xy: function (c) { return [ox + (c % nx + 0.5) * res, oy + (((c / nx) | 0) + 0.5) * res]; } };
    try { Object.defineProperty(Mi, '_iz', { value: iz, enumerable: false, configurable: true }); } catch (e) { }
    return iz;
  }
  // hücre maliyeti: tercih edilen bant (duvardan "bant" hücre uzakta) en ucuz; oda ortası pahalı; duvarı kesmek çok pahalı (kapı boşlukları serbest)
  function maliyet(iz, bant) {
    var m = new Float32Array(iz.N), r = iz.res, b = Math.max(1, Math.round(bant / r));
    for (var c = 0; c < iz.N; c++) {
      var d = iz.dist[c];
      m[c] = d === 0 ? (iz.kesin ? 400 : 40) : d === b ? 1 : d < b ? 1.12 + (b - d) * 0.1 : d === b + 1 ? 1.12 : 1.12 + Math.min(40, (d - b - 1) * 1.2 * (0.1 / r));
    }
    return m;
  }
  // ikili yığın
  function Yigin() { this.k = []; this.v = []; }
  Yigin.prototype.ekle = function (key, val) { var k = this.k, v = this.v, i = k.length; k.push(key); v.push(val); while (i > 0) { var p = (i - 1) >> 1; if (k[p] <= k[i]) break; var t = k[p]; k[p] = k[i]; k[i] = t; t = v[p]; v[p] = v[i]; v[i] = t; i = p; } };
  Yigin.prototype.al = function () { var k = this.k, v = this.v, top = v[0], tk = k[0], lk = k.pop(), lv = v.pop(); if (k.length) { k[0] = lk; v[0] = lv; var i = 0, n = k.length; for (;;) { var l = 2 * i + 1, r = l + 1, m = i; if (l < n && k[l] < k[m]) m = l; if (r < n && k[r] < k[m]) m = r; if (m === i) break; var t = k[m]; k[m] = k[i]; k[i] = t; t = v[m]; v[m] = v[i]; v[i] = t; i = m; } } this.sk = tk; return top; };
  // başlangıç hücresinden ağaçtaki en yakın hücreye (ağaç: Uint8Array) en ucuz 4-yönlü yol
  function yolBul(iz, m, bas, agacH, donus) {
    var N = iz.N, nx = iz.nx, D = new Float64Array(N * 4).fill(Infinity), ata = new Int32Array(N * 4).fill(-1), Y = new Yigin(), adim = [1, nx, -1, -nx];
    for (var y0 = 0; y0 < 4; y0++) { D[bas * 4 + y0] = 0; Y.ekle(0, bas * 4 + y0); }
    var hedef = -1, say = 0;
    while (Y.k.length) {
      var s = Y.al(), dk = Y.sk; if (dk > D[s]) continue;
      var c = s >> 2, yn = s & 3;
      if (agacH[c]) { hedef = s; break; }
      if (++say > 4 * N) break;
      var i = c % nx;
      for (var y2 = 0; y2 < 4; y2++) {
        if ((y2 === 0 && i === nx - 1) || (y2 === 2 && i === 0)) continue;
        var c2 = c + adim[y2]; if (c2 < 0 || c2 >= N) continue;
        var nd = dk + m[c2] + (y2 !== yn && c !== bas ? donus : 0), s2 = c2 * 4 + y2;
        if (nd < D[s2]) { D[s2] = nd; ata[s2] = s; Y.ekle(nd, s2); }
      }
    }
    if (hedef < 0) return null;
    var yol = [], s3 = hedef; while (s3 >= 0) { yol.push(s3 >> 2); s3 = ata[s3]; }
    return yol;   // ağaçtaki hücreden başlangıca doğru
  }
  // hücre dizisini köşe noktalarına indirger (yalnız 90° dönüşler kalır)
  function sadelestir(iz, hc) {
    var p = hc.map(function (c) { return iz.xy(c); }), o = [p[0]];
    for (var k = 1; k < p.length - 1; k++) { var a = o[o.length - 1], b = p[k], c = p[k + 1]; var dz = (Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(b[0] - c[0]) < 1e-9) || (Math.abs(a[1] - b[1]) < 1e-9 && Math.abs(b[1] - c[1]) < 1e-9); if (!dz) o.push(b); }
    if (p.length > 1) o.push(p[p.length - 1]);
    return o;
  }
  var ROTA_ON = {};
  // bir linyenin duvar kenarından güzergâhı: panodan başlayıp sortiler yakınlık sırasıyla mevcut güzergâha bağlanır (kablo duvar boyunca devam edip dallanır)
  function linyeRota(Mi, pl, no, li) {
    var s = (pl.semboller || []).filter(function (q) { return q.l === no; });
    var anah = JSON.stringify([pl.pano, s.map(function (q) { return [q.t, q.x, q.y, q.r]; }), li, Mi.W, Mi.H, (Mi.seg || []).length, Mi.imza || '', pl.gecis || null, pl.katH || '']);
    var on = ROTA_ON[pl.id + ':' + no]; if (on && on.a === anah) return on.v;
    var iz = izgara(Mi), m = maliyet(iz, 0.1 + (li % 4) * 0.1), bas = function (q) {   // sortinin bağlantı noktası: duvar sembolünde duvarın 15 cm önü
      var n = normal(q), x = q.x + (n ? n[0] * 0.15 : 0), y = q.y + (n ? n[1] * 0.15 : 0), c = iz.hc(x, y); return c < 0 ? iz.hc(Math.max(0, Math.min(Mi.W, x)), Math.max(0, Math.min(Mi.H, y))) : c;
    };
    var kok = pl.pano ? Object.assign({ t: 'pano' }, pl.pano) : s[0], yollar = [], dug = [], nUz = [], gecisler = [], ek = 0;
    // katlara ayır: pano katındakiler panodan, diğer kattakiler o kattaki düşey geçişten beslenir
    var bl = pl.pano ? bolgeler(Mi) : [], grup = {};
    s.forEach(function (q, i) { var bi = bl.length ? bolgeBul(Mi, q.x, q.y) : -1; (grup[bi] = grup[bi] || []).push(i); });
    var pb = bl.length ? bolgeBul(Mi, kok.x, kok.y) : -1;
    var agacKur = function (kokQ, idx, taban) {
      var agacH = new Uint8Array(iz.N), uz = new Float32Array(iz.N), c0 = bas(kokQ);
      if (c0 < 0) return;
      agacH[c0] = 1; uz[c0] = taban;
      idx.map(function (i) { return { q: s[i], i: i, d: Math.abs(s[i].x - kokQ.x) + Math.abs(s[i].y - kokQ.y) }; }).sort(function (a, b) { return a.d - b.d; }).forEach(function (o) {
        var cb = bas(o.q); if (cb < 0) return;
        if (agacH[cb]) { nUz[o.i] = uz[cb]; return; }
        var yol = yolBul(iz, m, cb, agacH, 8); if (!yol) { nUz[o.i] = taban; return; }
        var u = uz[yol[0]];
        for (var k = 1; k < yol.length; k++) { u += iz.res; if (!agacH[yol[k]]) { agacH[yol[k]] = 1; uz[yol[k]] = u; } }
        nUz[o.i] = u; yollar.push(sadelestir(iz, yol));
      });
      var p = iz.xy(c0); dug.push([[kokQ.x, kokQ.y], p]);
    };
    Object.keys(grup).forEach(function (k) {
      var bi = +k;
      if (bi === pb || bi < 0 || !bl.length) { agacKur(kok, grup[k], 0); return; }
      var gn = gecisNoktasi(pl, Mi, bi); if (!gn) { agacKur(kok, grup[k], 0); return; }
      ek += gn.ek; gecisler.push({ x: gn.x, y: gn.y, bolge: bi, ad: gn.panoBolge.ad, dusey: gn.dusey, yatay: gn.yatay, elle: gn.elle, izx: gn.x - gn.bolge.x1 + gn.panoBolge.x1, izy: gn.y - gn.bolge.y1 + gn.panoBolge.y1 });
      agacKur({ t: 'gecis', x: gn.x, y: gn.y }, grup[k], gn.ek);
    });
    var yatay = 0; yollar.forEach(function (p) { for (var k = 1; k < p.length; k++) yatay += Math.abs(p[k][0] - p[k - 1][0]) + Math.abs(p[k][1] - p[k - 1][1]); });
    s.forEach(function (q) { var c = bas(q), p = iz.xy(c); dug.push([[q.x, q.y], p]); });
    var v = { yollar: yollar, dug: dug, yatay: yatay, uz: nUz, ek: ek, gecisler: gecisler };
    ROTA_ON[pl.id + ':' + no] = { a: anah, v: v };
    return v;
  }
  function linyeler(pl, ayar, Mi) {
    ayar = ayar || {};
    var H = +ayar.H || +pl.H || 2.8, pay = (ayar.pay == null ? (pl.pay == null || pl.pay === '' ? 10 : +pl.pay) : +ayar.pay) / 100, panoH = 1.6, isikW = +pl.isikW || 100;
    var pano = pl.pano || null, nolar = {}, rotaVar = !!(Mi && Mi.seg && Mi.seg.length && ayar.hizli !== true);
    (pl.semboller || []).forEach(function (q) { if (q.l) nolar[q.l] = 1; });
    return Object.keys(nolar).map(Number).sort(function (a, b) { return a - b; }).map(function (no, li) {
      var s = pl.semboller.filter(function (q) { return q.l === no; }), lt = linyeTur(pl, no);
      var nk = [pano ? [pano.x, pano.y] : [s[0].x, s[0].y]].concat(s.map(function (q) { return [q.x, q.y]; }));
      var kn = agac(nk), der = nk.map(function () { return 0; });
      kn.forEach(function (e) { der[e[0]]++; der[e[1]]++; });
      var rota = rotaVar ? linyeRota(Mi, pl, no, li) : null, yatay, uz;
      if (rota) { yatay = rota.yatay; uz = [0].concat(s.map(function (q, i) { return rota.uz[i] || 0; })); }
      else {
        yatay = kn.reduce(function (a, e) { return a + e[2]; }, 0);
        var kom = nk.map(function () { return []; }); kn.forEach(function (e) { kom[e[0]].push([e[1], e[2]]); kom[e[1]].push([e[0], e[2]]); });
        uz = nk.map(function () { return -1; }); var yig = [0]; uz[0] = 0;
        while (yig.length) { var u = yig.pop(); kom[u].forEach(function (w) { if (uz[w[0]] < 0) { uz[w[0]] = uz[u] + w[1]; yig.push(w[0]); } }); }
      }
      var dikey = (pano ? H - panoH : 0) + (rota && rota.ek ? rota.ek : 0);
      s.forEach(function (q, i) { var hh = TUR[q.t] ? TUR[q.t].h : null; if (hh == null) return; dikey += (H - hh) * (der[i + 1] > 1 ? 2 : 1); });
      var L = (yatay + dikey) * (1 + pay);
      // gerilim düşümü uzunluğu: panodan güzergâh üzerinde en uzak sortiye (yatay yol + pano çıkışı + o sortinin inişi)
      var Lu = 0; s.forEach(function (q, i) { var hh = TUR[q.t] ? TUR[q.t].h : null; Lu = Math.max(Lu, (uz[i + 1] || 0) + (hh == null ? 0 : H - hh)); });
      Lu = (Lu + (pano ? H - panoH : 0)) * (1 + pay);
      var say = { priz: 0, isik: 0, anahtar: 0, cihaz: 0, priz3: 0 }; s.forEach(function (q) { var g = TUR[q.t] ? TUR[q.t].g : ''; if (g in say) say[g]++; });
      var sorti = lt.tur === 'isik' ? say.isik : lt.tur === 'cihaz' ? 1 : say.priz + say.priz3;
      var guc = lt.tur === 'isik' ? s.reduce(function (a, q) { return a + (TUR[q.t] && TUR[q.t].g === 'isik' ? (+q.W > 0 ? +q.W : isikW) : 0); }, 0) : lt.tur === 'cihaz' ? (lt.w || '') : '';
      var uy = [];
      if (lt.tur === 'priz' && say.priz > 7) uy.push('Priz linyesinde en fazla 7 priz olmalı (' + say.priz + ')');
      if (lt.tur === 'isik' && say.isik > 9) uy.push('Aydınlatma linyesinde ' + say.isik + ' sorti var (önerilen ≤ 9)');
      if (lt.tur === 'cihaz' && s.length > 1) uy.push('Cihaz linyesinde tek cihaz olmalı');
      if (lt.tur === 'isik' && say.isik && !say.anahtar) uy.push('Anahtar yerleştirilmemiş');
      return { no: no, tur: lt.tur, ac: lt.ac, egri: lt.egri || '', faz: lt.faz || '', say: say, sorti: sorti, guc: guc, yatay: yatay, dikey: dikey, L: L, Lu: Lu, kenar: kn, nok: nk, rota: rota, renk: renk(no), uyari: uy };
    });
  }
  function hatlar(pl, ayar, Mi) {
    return linyeler(pl, ayar, Mi).filter(function (l) { return l.tur !== 'bos'; }).map(function (l) {
      return { aciklama: l.ac, adet: String(l.sorti), guc: l.guc === '' ? '' : String(l.guc), sigorta: '', egri: l.egri, mesafe: String(Math.ceil(l.Lu)), faz: l.faz, _plan: true };
    });
  }

  // ---------------------------------------------------------------- ODALAR: duvarlar + kapalı açıklıklarla sınırlanan alanlar
  // ızgarada duvar çizgileri (1 hücre genişletilmiş) ve kapı / pencere / boşluk çizgileri engel; dış alan (kenara değen bölge) atılır.
  // Alan = iç hücreler + sınır kenarlarında duvar yüzüne kadar kalan pay. a, b: aynı alan ve çevreye sahip eşdeğer dikdörtgen.
  function odalar(Mi) {
    if (!Mi || !Mi.seg || !Mi.seg.length) return [];
    if (Mi._oda) return Mi._oda;
    if (!Mi._duvIdx && !Mi.an) {   // temizlik ayarı olmayan (eski) plan: duvar ve açıklık tanıma geçici görünümde yapılır
      var T = temizle(Mi, { mod: 'yok' }), o0 = odalar(T);
      try { Object.defineProperty(Mi, '_oda', { value: o0, enumerable: false, configurable: true }); Object.defineProperty(Mi, '_odaIz', { value: T._odaIz, enumerable: false, configurable: true }); } catch (e) { }
      return o0;
    }
    var res = Math.max(0.05, Math.sqrt((Mi.W + 1) * (Mi.H + 1) / 160000)), nx = Math.ceil((Mi.W + 1) / res) + 2, ny = Math.ceil((Mi.H + 1) / res) + 2, N = nx * ny, ox = -0.5, oy = -0.5;
    var eng = new Uint8Array(N), hc = function (x, y) { var i = Math.floor((x - ox) / res), j = Math.floor((y - oy) / res); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i; };
    var ciz = function (x1, y1, x2, y2) { var n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / (res * 0.4)) + 1; for (var k = 0; k <= n; k++) { var c = hc(x1 + (x2 - x1) * k / n, y1 + (y2 - y1) * k / n); if (c >= 0) eng[c] = 1; } };
    duvarlar(Mi).forEach(function (w) { ciz(w[0], w[1], w[2], w[3]); });
    var an = Mi.an || null;
    ((an && an.bosluk) || Mi._aciklik || []).forEach(function (b) { var ux = Math.cos(b.a), uy = Math.sin(b.a), r = b.w / 2 + 0.05; [-b.t / 2, 0, b.t / 2].forEach(function (o) { ciz(b.x - ux * r - uy * o, b.y - uy * r + ux * o, b.x + ux * r - uy * o, b.y + uy * r + ux * o); }); });
    // duvar ucundan karşıdaki dik duvara kadar 0,6–1,3 m'lik geçişler (kapısız oda girişi): oda ayrımı için kapatılır
    var dS = duvarlar(Mi);
    ((an && an.parcalar) || []).forEach(function (w) {
      var ux = Math.cos(w.a), uy = Math.sin(w.a);
      [[w.s2, 1], [w.s1, -1]].forEach(function (u0) {
        var t0 = u0[0], yon = u0[1], px = ux * t0 - uy * w.o, py = uy * t0 + ux * w.o, enD = 1e9;
        dS.forEach(function (d) {   // ışın: (px,py) + yon·u·t, t ∈ (0.05, 1.3]; dik duvar parçasıyla kesişim
          var dx = d[2] - d[0], dy = d[3] - d[1], rx = ux * yon, ry = uy * yon, den = rx * dy - ry * dx; if (Math.abs(den) < 1e-9) return;
          var ex = d[0] - px, ey = d[1] - py, t = (ex * dy - ey * dx) / den, v = (ex * ry - ey * rx) / den;
          if (t > 0.05 && t < enD && v >= -0.01 && v <= 1.01) enD = t;
        });
        if (enD >= 0.6 && enD <= 1.3) [-w.t / 2, 0, w.t / 2].forEach(function (o) { ciz(px - uy * o, py + ux * o, px + ux * yon * enD - uy * o, py + uy * yon * enD + ux * o); });
      });
    });
    var gen = new Uint8Array(N);   // 1 hücre genişlet: duvar çizgilerindeki küçük kopuklukları kapatır
    for (var c = 0; c < N; c++) if (eng[c]) { var cx = c % nx, cy = (c / nx) | 0; for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var x = cx + dx, y = cy + dy; if (x >= 0 && y >= 0 && x < nx && y < ny) gen[y * nx + x] = 1; } }
    var et = new Int32Array(N).fill(-1), bl = [], kuy = new Int32Array(N);
    for (var c0 = 0; c0 < N; c0++) {
      if (gen[c0] || et[c0] >= 0) continue;
      var no = bl.length, bas = 0, son = 0, b = { n: 0, kenar: 0, dis: false, x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9, sx: 0, sy: 0 };
      kuy[son++] = c0; et[c0] = no;
      while (bas < son) {
        var u = kuy[bas++], ux2 = u % nx, uy2 = (u / nx) | 0; b.n++; b.sx += ux2; b.sy += uy2;
        if (ux2 < ox + 0.5 / res + 0 || ux2 === 0 || uy2 === 0 || ux2 === nx - 1 || uy2 === ny - 1) b.dis = true;
        b.x1 = Math.min(b.x1, ux2); b.x2 = Math.max(b.x2, ux2); b.y1 = Math.min(b.y1, uy2); b.y2 = Math.max(b.y2, uy2);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var vx = ux2 + d[0], vy = uy2 + d[1]; if (vx < 0 || vy < 0 || vx >= nx || vy >= ny) return; var v = vy * nx + vx; if (gen[v]) { b.kenar++; return; } if (et[v] < 0) { et[v] = no; kuy[son++] = v; } });
      }
      bl.push(b);
    }
    var bol = bolgeler(Mi), yaz = (Mi.yazilar || []).filter(function (y) { return yaziSinif(y.s) === 'oda'; }).map(function (y) { return { s: y.s, x: y.x, y: y.y }; });
    // oda adı yazısı: ekleme noktası duvar çizgisine düşmüş olabilir; 0,6 m içindeki en yakın oda hücresi (yazının sağı / üstü öncelikli)
    yaz.forEach(function (y) {
      var ci = Math.floor((y.x - ox) / res), cj = Math.floor((y.y - oy) / res), en = -1, ed = 1e9, R0 = Math.ceil(0.6 / res);
      for (var dj = -R0; dj <= R0; dj++) for (var di = -R0; di <= R0; di++) { var x = ci + di, yy = cj + dj; if (x < 0 || yy < 0 || x >= nx || yy >= ny) continue; var e = et[yy * nx + x]; if (e < 0 || bl[e].dis) continue; var d = di * di + dj * dj - (di > 0 ? 0.5 : 0) - (dj > 0 ? 0.3 : 0); if (d < ed) { ed = d; en = e; } }
      y._oda = en;
    });
    var out = [];
    bl.forEach(function (b, i) {
      if (b.dis) return;
      var A = b.n * res * res + b.kenar * res * res * 1.5, P = b.kenar * res + 0 ;   // genişletme payı: duvar yüzü hücre kenarından 1,5 hücre ötede
      P = P + 4 * 1.5 * res * 2;   // çevre: köşelerde genişletme payı
      if (A < 1.0) return;         // şaft, baca, kolon içi
      var ad = []; yaz.forEach(function (y) { if (y._oda === i) { var t2 = String(y.s).trim(); if (ad.map(function (a) { return a.toLocaleLowerCase('tr'); }).indexOf(t2.toLocaleLowerCase('tr')) < 0) ad.push(t2); } });
      var mx = ox + (b.sx / b.n + 0.5) * res, my = oy + (b.sy / b.n + 0.5) * res;
      var bx1 = ox + b.x1 * res - res * 1.5, by1 = oy + b.y1 * res - res * 1.5, bx2 = ox + (b.x2 + 1) * res + res * 1.5, by2 = oy + (b.y2 + 1) * res + res * 1.5;
      var bw = bx2 - bx1, bh = by2 - by1, ea, eb;
      if (A / (bw * bh) > 0.85) { ea = Math.min(bw, bh) * Math.sqrt(A / (bw * bh)); eb = Math.max(bw, bh) * Math.sqrt(A / (bw * bh)); }   // dikdörtgene yakın: kutu ölçüleri
      else { var yp = P / 2, d = yp * yp - 4 * A; if (d >= 0) { ea = (yp - Math.sqrt(d)) / 2; eb = (yp + Math.sqrt(d)) / 2; } else { ea = eb = Math.sqrt(A); } }
      if (ea < 0.6) return;   // duvar boşluğu, şaft
      out.push({ i: i, ad: ad.slice(0, 2).join(' + '), adlar: ad, dikdortgen: A / (bw * bh) > 0.85, A: A, P: P, a: ea, b: eb, x1: bx1, y1: by1, x2: bx2, y2: by2, x: mx, y: my, bolge: bol.length ? bolgeBul(Mi, mx, my) : -1 });
    });
    // adsız odalar: bölge içinde sıra numarası; aynı adlılar: "Yatak odası 2"
    var say = {};
    out.sort(function (p, q) { return (p.bolge - q.bolge) || (q.y - p.y) || (p.x - q.x); }).forEach(function (o) {
      var k = (o.ad || 'Mahal').toLocaleUpperCase('tr'); say[k] = (say[k] || 0) + 1; o.sira = say[k];
    });
    var cok = {}; out.forEach(function (o) { var k = (o.ad || 'Mahal').toLocaleUpperCase('tr'); cok[k] = Math.max(cok[k] || 0, o.sira); });
    out.forEach(function (o) {
      var k = (o.ad || 'Mahal').toLocaleUpperCase('tr'), b0 = bol[o.bolge];
      o.isim = (o.ad || 'Mahal') + (cok[k] > 1 || !o.ad ? ' ' + o.sira : '');
      o.kat = b0 ? b0.ad : ''; o.anahtar = (b0 ? b0.ad + '|' : '') + o.isim;
    });
    try { Object.defineProperty(Mi, '_oda', { value: out, enumerable: false, configurable: true }); Object.defineProperty(Mi, '_odaIz', { value: { et: et, res: res, nx: nx, ny: ny, ox: ox, oy: oy }, enumerable: false, configurable: true }); } catch (e) { }
    return out;
  }
  // oda içinde armatür yerleşimi: n armatür, odanın eşdeğer en / boy oranına yakın satır x sütun; nokta oda dışına düşerse en yakın oda hücresine
  function odaYerlesim(Mi, oda, n) {
    if (!(n > 0)) return { nx: 0, ny: 0, p: [] };
    odalar(Mi); var iz = Mi._odaIz, w = oda.x2 - oda.x1, h = oda.y2 - oda.y1, en = { k: 1e9 };
    for (var cx = 1; cx <= n; cx++) { var cy = Math.ceil(n / cx); var k = Math.abs(Math.log((w / cx) / (h / cy))) + (cx * cy - n) * 0.3; if (k < en.k) en = { k: k, nx: cx, ny: cy }; }
    var p = [];
    for (var j = 0; j < en.ny && p.length < n; j++) for (var i = 0; i < en.nx && p.length < n; i++) {
      var x = oda.x1 + w * (i + 0.5) / en.nx, y = oda.y2 - h * (j + 0.5) / en.ny, c = iz ? Math.floor((x - iz.ox) / iz.res) + Math.floor((y - iz.oy) / iz.res) * iz.nx : -1;
      if (iz && (c < 0 || iz.et[c] !== oda.i)) {   // oda dışı (L biçimli oda): en yakın oda hücresi
        var bd = 1e9, bc = -1, ci = Math.floor((x - iz.ox) / iz.res), cj = Math.floor((y - iz.oy) / iz.res);
        for (var r = 1; r < 60 && bc < 0; r++) for (var dj = -r; dj <= r; dj++) for (var di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; var x2 = ci + di, y2 = cj + dj; if (x2 < 0 || y2 < 0 || x2 >= iz.nx || y2 >= iz.ny) continue; if (iz.et[y2 * iz.nx + x2] === oda.i) { var dd = di * di + dj * dj; if (dd < bd) { bd = dd; bc = y2 * iz.nx + x2; } } }
        if (bc >= 0) { x = iz.ox + (bc % iz.nx + 0.5) * iz.res; y = iz.oy + (((bc / iz.nx) | 0) + 0.5) * iz.res; }
      }
      p.push([+x.toFixed(2), +y.toFixed(2)]);
    }
    return { nx: en.nx, ny: en.ny, p: p };
  }
  // ---------------------------------------------------------------- ZAYIF AKIM HATLARI
  // her sistemin cihazları, aynı plandaki en uygun kutuya (ZSIS.kok sırası) duvar kenarından bağlanır; başka kattaki cihazlar kat geçişinden
  // kablo: yıldızda her cihaza ayrı kablo (yol + iniş), seri hatta güzergâh boyu + inişler. ayar.kablo: { sistem: 'kablo adı' }
  function zayifHatlar(pl, Mi, ayar) {
    ayar = ayar || {};
    var H = +String(pl.H || '').replace(',', '.') || 2.8, pay = (pl.pay == null || pl.pay === '' ? 10 : +pl.pay) / 100, s = pl.semboller || [], out = [];
    var hizli = ayar.hizli === true || !(Mi && Mi.seg && Mi.seg.length);
    Object.keys(ZSIS).forEach(function (sk, si) {
      var Z0 = ZSIS[sk], cih = s.filter(function (q) { var T0 = TUR[q.t]; return T0 && T0.g === 'zayif' && T0.sis === sk; });
      if (!cih.length) return;
      var kok = null, kokT = '', uy = [], mer = cih.reduce(function (a, q) { return [a[0] + q.x / cih.length, a[1] + q.y / cih.length]; }, [0, 0]);
      Z0.kok.some(function (kt) {
        if (kt === 'pano') { if (pl.pano) { kok = pl.pano; kokT = 'pano'; } return !!kok; }
        var ad = s.filter(function (q) { return q.t === kt; }); if (!ad.length) return false;
        ad.sort(function (a, b) { return Math.hypot(a.x - mer[0], a.y - mer[1]) - Math.hypot(b.x - mer[0], b.y - mer[1]); }); kok = ad[0]; kokT = kt; return true;
      });
      if (!kok) {
        if (sk === 'yangin') uy.push('Bu planda yangın alarm paneli yok: hat panele başka plandan bağlanır; kablo boyu panoya / kat geçişine kadar hesaplandı');
        else uy.push('Bağlanacak kutu yok (' + Z0.kok.filter(function (k) { return k !== 'pano'; }).map(function (k) { return k === 'zil' ? 'zil' : TUR[k].ad; }).join(' / ') + ')');
        kok = pl.pano || cih[0]; kokT = pl.pano ? 'pano' : '';
      }
      var dev = cih.filter(function (q) { return q !== kok; });
      if (!dev.length) return;
      var kokH = kokT === 'pano' ? 1.6 : (TUR[kok.t] && TUR[kok.t].h) || 1.6, hh = function (q) { var h = TUR[q.t].h; return h == null ? 0 : Math.max(0, H - h); };
      var rota = null, yatay = 0, uz = [];
      if (!hizli) {
        var sp = { id: (pl.id || 'p') + ':z:' + sk, pano: { x: kok.x, y: kok.y, r: kok.r }, semboller: dev.map(function (q) { return { t: q.t, x: q.x, y: q.y, r: q.r, l: 1 }; }), gecis: pl.gecis, katH: pl.katH };
        rota = linyeRota(Mi, sp, 1, 3 + si); yatay = rota.yatay + (rota.ek || 0); uz = dev.map(function (q, i) { return rota.uz[i] || 0; });
      } else { uz = dev.map(function (q) { return Math.abs(q.x - kok.x) + Math.abs(q.y - kok.y); }); yatay = uz.reduce(function (a, b) { return Math.max(a, b); }, 0); }
      var inis = dev.reduce(function (a, q) { return a + hh(q); }, 0), L;
      if (Z0.topo === 'yildiz') L = uz.reduce(function (a, b) { return a + b; }, 0) + inis + dev.length * Math.max(0, H - kokH);
      else L = yatay + inis * 2 + Math.max(0, H - kokH);
      var say = {}; dev.forEach(function (q) { say[q.t] = (say[q.t] || 0) + 1; });
      out.push({ sis: sk, ad: Z0.ad, kablo: (ayar.kablo || {})[sk] || Z0.kablo, renk: Z0.renk, topo: Z0.topo, kok: kok, kokT: kokT, kokAd: kokT === 'pano' ? 'elektrik panosu' : kokT ? TUR[kokT].ad : '',
        cihaz: dev.length, say: say, rota: rota, L: L * (1 + pay), hat: Z0.topo === 'yildiz' ? dev.length : 1, uyari: uy });
    });
    return out;
  }
  // plandaki zayıf akım cihaz sayımı (kat bölgesine göre): { bolge: { t: adet } }
  function zayifSay(pl, Mi) {
    var bl = Mi ? bolgeler(Mi) : [], out = {};
    (pl.semboller || []).forEach(function (q) { var T0 = TUR[q.t]; if (!T0 || T0.g !== 'zayif') return; var b = bl.length ? bolgeBul(Mi, q.x, q.y) : -1, o = out[b] = out[b] || {}; o[q.t] = (o[q.t] || 0) + 1; });
    return { bolgeler: bl.map(function (b) { return { ad: b.ad, kat: b.kat }; }), say: out };
  }
  // otomatik linyeleme: cihazlar tek tek, prizler ≤ 7, ışık + anahtarlar ≤ 9 sorti; yakın olanlar aynı linyede (panodan uzaklık sırasıyla)
  function otoLinye(pl) {
    var s = pl.semboller || [], p0 = pl.pano || { x: 0, y: 0 }, no = 0;
    var uz = function (q) { return Math.abs(q.x - p0.x) + Math.abs(q.y - p0.y); };
    var grup = function (liste, mx, sayan) {
      var kalan = liste.slice().sort(function (a, b) { return uz(a) - uz(b); });
      while (kalan.length) {
        no++; var cur = kalan.shift(), n = sayan(cur) ? 1 : 0; cur.l = no;
        while (kalan.length) {
          var bi = -1, bd = Infinity;
          kalan.forEach(function (q, i) { var d = Math.abs(q.x - cur.x) + Math.abs(q.y - cur.y); if (d < bd) { bd = d; bi = i; } });
          var q2 = kalan[bi]; if (sayan(q2) && n >= mx) break;
          kalan.splice(bi, 1); q2.l = no; if (sayan(q2)) n++; cur = q2;
        }
      }
    };
    s.filter(function (q) { return TUR[q.t] && TUR[q.t].g === 'cihaz'; }).forEach(function (q) { q.l = ++no; });
    grup(s.filter(function (q) { return q.t === 'priz3'; }), 4, function () { return true; });
    grup(s.filter(function (q) { return TUR[q.t] && TUR[q.t].g === 'priz'; }), 7, function () { return true; });
    grup(s.filter(function (q) { return TUR[q.t] && (TUR[q.t].g === 'isik' || TUR[q.t].g === 'anahtar'); }), 9, function (q) { return TUR[q.t].g === 'isik'; });
    return no;
  }

  // ---------------------------------------------------------------- çizim (metre biriminde; sz = sembol boyu)
  // duvar sembolleri yerel eksende çizilir: u duvar boyunca, v odanın içine (v = 0 duvar yüzü); q.r normalin açısı
  function sembolE(E, q, sz, c) {
    var r = sz / 2, t = q.t, T0 = TUR[t] || {}, n = normal(q) || [0, 1], tx = n[1], ty = -n[0], duv = q.r != null, kt = T0.g === 'zayif' ? 'TP_ZAYIF' : 'TP_SEMBOL';
    var P = function (u, v) { return [q.x + u * tx + v * n[0], q.y + u * ty + v * n[1]]; };
    var L = function (u1, v1, u2, v2) { var a = P(u1, v1), b = P(u2, v2); E.push({ t: 'L', k: kt, x1: a[0], y1: a[1], x2: b[0], y2: b[1], c: c[0], ci: c[1] }); };
    var Cc = function (u, v, rr) { var a = P(u, v); E.push({ t: 'C', k: kt, x: a[0], y: a[1], r: rr, c: c[0], ci: c[1] }); };
    var Ff = function (pts) { E.push({ t: 'F', k: kt, p: pts.map(function (p) { return P(p[0], p[1]); }), c: c[0], ci: c[1] }); };
    var yay = function (cu, cv, rr, a1, a2) { var k = 10, p = []; for (var i = 0; i <= k; i++) { var a = (a1 + (a2 - a1) * i / k) * Math.PI / 180; p.push([cu + rr * Math.cos(a), cv + rr * Math.sin(a)]); } for (var j = 1; j < p.length; j++) L(p[j - 1][0], p[j - 1][1], p[j][0], p[j][1]); };
    var yaz = function (u, v, s, h) { var a = P(u, v); E.push({ t: 'T', k: 'TP_YAZI', x: a[0], y: a[1] - h * 0.4, h: h, s: s, rot: 0, al: 'c', cx: a[0], c: c[0], ci: c[1] }); };
    var v0 = duv ? 0 : -r * 0.5;   // duvara yaslı semboller duvar yüzünden başlar
    if (T0.g === 'priz' || t === 'priz3') {
      yay(0, v0, r, 0, 180); L(-r, v0, r, v0);                             // yarım daire: düz kenar duvarda, kavis odaya
      L(-r * 0.55, v0 + r * 1.22, r * 0.55, v0 + r * 1.22);                // topraklı priz işareti
      if (t === 'etanj') L(-r * 0.4, v0 + r * 1.45, r * 0.4, v0 + r * 1.45);
      if (t === 'priz3') { [-0.4, 0, 0.4].forEach(function (k) { L(r * k, v0 + r * 0.1, r * k, v0 + r * 0.65); }); }
    } else if (T0.g === 'isik') {
      if (t === 'spot') { Cc(0, 0, r * 0.45); L(-r * 0.3, -r * 0.3, r * 0.3, r * 0.3); return; }
      var cv = t === 'aplik' && duv ? r * 1.0 : 0;
      Cc(0, cv, r * 0.8); var d = r * 0.8 * 0.707; L(-d, cv - d, d, cv + d); L(-d, cv + d, d, cv - d);
      if (t === 'etanjL') Cc(0, cv, r * 1.05);
      if (t === 'aplik') { L(-r * 0.8, duv ? 0 : -r * 1.1, r * 0.8, duv ? 0 : -r * 1.1); if (duv) L(0, 0, 0, r * 0.2); }
    } else if (T0.g === 'anahtar') {
      var av = duv ? r * 0.45 : 0; Cc(0, av, r * 0.35);
      L(r * 0.25, av + r * 0.25, r * 0.95, av + r * 0.95); L(r * 0.95, av + r * 0.95, r * 1.25, av + r * 0.65);
      if (t === 'komutator') { L(-r * 0.25, av + r * 0.25, -r * 0.95, av + r * 0.95); L(-r * 0.95, av + r * 0.95, -r * 1.25, av + r * 0.65); }
    } else if (T0.g === 'cihaz') {
      var cv0 = duv ? 0 : -r * 0.75; L(-r, cv0, r, cv0); L(r, cv0, r, cv0 + 1.5 * r); L(r, cv0 + 1.5 * r, -r, cv0 + 1.5 * r); L(-r, cv0 + 1.5 * r, -r, cv0);
      yaz(0, cv0 + 0.75 * r, T0.kisa || '?', r * 0.7);
    } else if (T0.g === 'zayif') {
      var z0 = duv ? 0 : -r * 0.6, kut = function (w, h) { L(-w, z0, w, z0); L(w, z0, w, z0 + h); L(w, z0 + h, -w, z0 + h); L(-w, z0 + h, -w, z0); };
      if (t === 'data' || t === 'tel' || t === 'tv' || t === 'fo') {         // iletişim prizi: tabanı duvarda üçgen, kısaltma tepede
        L(-r * 0.8, z0, r * 0.8, z0); L(r * 0.8, z0, 0, z0 + r * 1.1); L(0, z0 + r * 1.1, -r * 0.8, z0); yaz(0, z0 + r * 1.75, T0.kisa, r * 0.62);
      } else if (t === 'zil') { yay(0, z0, r * 0.75, 0, 180); L(-r * 0.95, z0, r * 0.95, z0); L(0, z0 + r * 0.75, 0, z0 + r * 1.05); }
      else if (t === 'zilbtn') { Cc(0, z0 + r * 0.45, r * 0.4); Ff([[-r * 0.14, z0 + r * 0.31], [r * 0.14, z0 + r * 0.31], [r * 0.14, z0 + r * 0.59], [-r * 0.14, z0 + r * 0.59]]); }
      else if (t === 'diafon' || t === 'diafonbtn') { kut(r * 0.55, r * 1.3); Cc(0, z0 + r * 0.9, r * 0.22); yaz(0, z0 + r * 0.25, T0.kisa, r * 0.42); }
      else if (t === 'yanbtn') { kut(r * 0.6, r * 1.2); Cc(0, z0 + r * 0.6, r * 0.38); Ff([[-r * 0.2, z0 + r * 0.42], [r * 0.2, z0 + r * 0.42], [r * 0.2, z0 + r * 0.78], [-r * 0.2, z0 + r * 0.78]]); }
      else if (t === 'siren') { kut(r * 0.35, r * 0.6); L(-r * 0.35, z0 + r * 0.6, -r * 0.8, z0 + r * 1.2); L(r * 0.35, z0 + r * 0.6, r * 0.8, z0 + r * 1.2); L(-r * 0.8, z0 + r * 1.2, r * 0.8, z0 + r * 1.2); yaz(0, z0 + r * 1.55, 'S', r * 0.5); }
      else if (t === 'dedektor') { Cc(0, 0, r * 0.65); L(-r * 0.4, -r * 0.25, r * 0.4, -r * 0.25); L(-r * 0.4, -r * 0.25, 0, r * 0.4); L(0, r * 0.4, r * 0.4, -r * 0.25); }
      else if (t === 'cikis') { kut(r * 1.1, r * 0.8); L(-r * 0.7, z0 + r * 0.4, r * 0.6, z0 + r * 0.4); L(r * 0.6, z0 + r * 0.4, r * 0.3, z0 + r * 0.62); L(r * 0.6, z0 + r * 0.4, r * 0.3, z0 + r * 0.18); }
      else { kut(r * 0.95, r * 1.1); L(-r * 0.95, z0, r * 0.95, z0 + r * 1.1); yaz(0, z0 + r * 1.55, T0.kisa, r * 0.5); }   // dağıtım kutuları ve paneller
    }
  }
  function panoE(E, p, sz) {
    var w = sz * 1.6, h = sz * 0.8, n = normal(p) || null;
    if (!n) {
      E.push({ t: 'R', k: 'TP_PANO', x: p.x - w / 2, y: p.y - h / 2, w: w, h: h });
      E.push({ t: 'F', k: 'TP_PANO', p: [[p.x - w / 2, p.y - h / 2], [p.x + w / 2, p.y + h / 2], [p.x + w / 2, p.y - h / 2]] }); return;
    }
    var tx = n[1], ty = -n[0], P = function (u, v) { return [p.x + u * tx + v * n[0], p.y + u * ty + v * n[1]]; };
    var a = P(-w / 2, 0), b = P(w / 2, 0), c = P(w / 2, h), d = P(-w / 2, h);
    [[a, b], [b, c], [c, d], [d, a]].forEach(function (k) { E.push({ t: 'L', k: 'TP_PANO', x1: k[0][0], y1: k[0][1], x2: k[1][0], y2: k[1][1] }); });
    E.push({ t: 'F', k: 'TP_PANO', p: [a, c, b] });
  }
  // plan çizim ilkelleri (metre); opt: { sz, mimari: true/false, etiket, hizli (sürüklerken: güzergâh yerine dik açılı ön izleme) }
  function planE(pl, Mi, opt) {
    opt = opt || {};
    var E = [], sz = opt.sz || 0.35, L1 = linyeler(pl, { hizli: !!opt.hizli }, Mi);
    if (Mi && opt.mimari !== false) {
      for (var i = 0; i < Mi.seg.length; i += 5) E.push({ t: 'L', k: 'TP_MIMARI', x1: Mi.seg[i], y1: Mi.seg[i + 1], x2: Mi.seg[i + 2], y2: Mi.seg[i + 3], c: '#9aa0a6', ci: 8 });
      (Mi.yazilar || []).forEach(function (y) { if (opt.yazi !== false) E.push({ t: 'T', k: 'TP_MIMARI', x: y.x, y: y.y, h: y.h ? Math.max(sz * 0.35, Math.min(y.h, sz * 0.8)) : sz * 0.55, s: y.s, rot: 0, c: '#8a9096', ci: 8 }); });
    }
    L1.forEach(function (l, li) {
      var c = l.renk, dd = l.tur === 'isik';
      var Lp = function (x1, y1, x2, y2) { if (Math.abs(x1 - x2) + Math.abs(y1 - y2) > 1e-6) E.push({ t: 'L', k: 'TP_LINYE', x1: x1, y1: y1, x2: x2, y2: y2, c: c[0], ci: c[1], d: dd }); };
      var etk = null;
      if (l.rota) {   // duvar kenarından güzergâh
        l.rota.yollar.forEach(function (p) { for (var k = 1; k < p.length; k++) Lp(p[k - 1][0], p[k - 1][1], p[k][0], p[k][1]); });
        l.rota.dug.forEach(function (k) { Lp(k[0][0], k[0][1], k[1][0], k[0][1]); Lp(k[1][0], k[0][1], k[1][0], k[1][1]); });
        var en = null; l.rota.yollar.forEach(function (p) { for (var k = 1; k < p.length; k++) { var ln = Math.abs(p[k][0] - p[k - 1][0]) + Math.abs(p[k][1] - p[k - 1][1]); if (!en || ln > en[2]) en = [p[k - 1], p[k], ln]; } });
        if (en) etk = [(en[0][0] + en[1][0]) / 2, (en[0][1] + en[1][1]) / 2, Math.abs(en[0][1] - en[1][1]) < 1e-6];
      } else {
        var dl = (li - (L1.length - 1) / 2) * sz * 0.22;
        l.kenar.forEach(function (e) {
          var a = l.nok[e[0]], b = l.nok[e[1]];
          Lp(a[0], a[1], a[0], a[1] + dl); Lp(a[0], a[1] + dl, b[0] + dl, a[1] + dl); Lp(b[0] + dl, a[1] + dl, b[0] + dl, b[1]); Lp(b[0] + dl, b[1], b[0], b[1]);
        });
        if (l.kenar.length) { var a1 = l.nok[l.kenar[0][0]], b1 = l.nok[l.kenar[0][1]]; etk = [(a1[0] + b1[0]) / 2, a1[1] + dl, true]; }
      }
      if (etk && opt.etiket !== false) E.push({ t: 'T', k: 'TP_YAZI', x: etk[0], y: etk[1] + (etk[2] ? sz * 0.2 : 0), h: sz * 0.5, s: 'L' + l.no, rot: 0, al: 'c', cx: etk[0] + (etk[2] ? 0 : sz * 0.45), c: c[0], ci: c[1], b: true });
    });
    // zayıf akım hatları: sisteme göre renk, kesikli çizgi (TP_ZAYIF_HAT)
    if (opt.zayif !== false) zayifHatlar(pl, Mi, { hizli: !!opt.hizli, kablo: opt.kablo }).forEach(function (z) {
      var c = z.renk, Lz = function (x1, y1, x2, y2) { if (Math.abs(x1 - x2) + Math.abs(y1 - y2) > 1e-6) E.push({ t: 'L', k: 'TP_ZAYIF_HAT', x1: x1, y1: y1, x2: x2, y2: y2, c: c[0], ci: c[1], d: true }); };
      if (z.rota) {
        z.rota.yollar.forEach(function (p) { for (var k = 1; k < p.length; k++) Lz(p[k - 1][0], p[k - 1][1], p[k][0], p[k][1]); });
        z.rota.dug.forEach(function (k) { Lz(k[0][0], k[0][1], k[1][0], k[0][1]); Lz(k[1][0], k[0][1], k[1][0], k[1][1]); });
        var en = null; z.rota.yollar.forEach(function (p) { for (var k = 1; k < p.length; k++) { var ln = Math.abs(p[k][0] - p[k - 1][0]) + Math.abs(p[k][1] - p[k - 1][1]); if (!en || ln > en[2]) en = [p[k - 1], p[k], ln]; } });
        if (en && opt.etiket !== false) E.push({ t: 'T', k: 'TP_YAZI', x: (en[0][0] + en[1][0]) / 2, y: (en[0][1] + en[1][1]) / 2 - sz * 0.55, h: sz * 0.36, s: z.kablo, rot: 0, al: 'c', cx: (en[0][0] + en[1][0]) / 2, c: c[0], ci: c[1] });
      }
    });
    (pl.semboller || []).forEach(function (q) { var T0 = TUR[q.t] || {}; sembolE(E, q, sz, T0.g === 'zayif' ? (T0.sis === 'kutu' || T0.sis === 'acil' ? ['#333333', 7] : ZSIS[T0.sis].renk) : q.l ? renk(q.l) : ['#333333', 7]); });
    if (pl.pano) panoE(E, pl.pano, sz);
    // kat geçişleri: üst / alt kattaki linyelerin panodan geldiği düşey geçiş (her katta bir işaret)
    var gc = {}; L1.forEach(function (l) { ((l.rota && l.rota.gecisler) || []).forEach(function (g) { var k = g.bolge; (gc[k] = gc[k] || { g: g, no: [] }).no.push(l.no); }); });
    if (!opt.hizli) Object.keys(gc).forEach(function (k) { var g = gc[k].g; gecisE(E, g.x, g.y, sz, 'Kat geçişi · ' + g.ad + ' panosundan · L' + gc[k].no.join(', L')); gecisE(E, g.izx, g.izy, sz, 'Kat geçişi · L' + gc[k].no.join(', L')); });
    return E;
  }
  function gecisE(E, x, y, sz, yazi) {
    var r = sz * 0.32, c = '#111111';
    E.push({ t: 'C', k: 'TP_GECIS', x: x, y: y, r: r, c: c, ci: 7 });
    E.push({ t: 'L', k: 'TP_GECIS', x1: x - r * 0.7, y1: y - r * 0.7, x2: x + r * 0.7, y2: y + r * 0.7, c: c, ci: 7 });
    E.push({ t: 'L', k: 'TP_GECIS', x1: x - r * 0.7, y1: y + r * 0.7, x2: x + r * 0.7, y2: y - r * 0.7, c: c, ci: 7 });
    E.push({ t: 'T', k: 'TP_YAZI', x: x + r * 1.4, y: y - sz * 0.15, h: sz * 0.36, s: yazi, rot: 0, c: c, ci: 7 });
  }
  // pafta bloğu: ölçekli plan (mm) + başlık + lejant + linye tablosu
  function paftaBloklar(pl, Mi, olcek) {
    var ol = +olcek || (Math.max(Mi ? Mi.W : 10, Mi ? Mi.H : 10) > 30 ? 100 : 50), s = 1000 / ol, sz = 3.2 / s;
    var E = planE(pl, Mi, { sz: sz, kablo: pl._zkablo }).map(function (e) { var o = Object.assign({}, e); ['x', 'y', 'x1', 'y1', 'x2', 'y2', 'w', 'h', 'r', 'cx'].forEach(function (k) { if (typeof o[k] === 'number') o[k] *= s; }); if (o.p) o.p = o.p.map(function (q) { return [q[0] * s, q[1] * s]; }); return o; });
    var W = (Mi ? Mi.W : 10) * s;
    E.push({ t: 'T', k: 'SEMA_BASLIK', x: 0, y: (Mi ? Mi.H : 10) * s + 6, h: 3.2, s: (pl.ad || 'KAT PLANI').toLocaleUpperCase('tr') + ' ELEKTRİK TESİSAT PLANI', rot: 0, b: true });
    E.push({ t: 'T', k: 'SEMA_YAZI', x: 0, y: (Mi ? Mi.H : 10) * s + 2, h: 1.8, s: 'Ölçek 1/' + ol + (pl.aboneAd ? ' · ' + pl.aboneAd + ' panosu' : ''), rot: 0 });
    // lejant
    var Lj = [], y = 0, T = function (x, yy, h, s2, b) { Lj.push({ t: 'T', k: 'SEMA_YAZI', x: x, y: yy, h: h, s: s2, rot: 0, b: !!b }); };
    T(0, 3, 2.2, 'LEJANT', true); y = -2;
    var kul = {}; (pl.semboller || []).forEach(function (q) { kul[q.t] = 1; });
    panoE(Lj, { x: 3, y: y }, 3.2); T(8, y - 0.7, 1.6, 'Daire / alt pano'); y -= 5.5;
    Object.keys(TUR).filter(function (k) { return kul[k]; }).forEach(function (k) { sembolE(Lj, { t: k, x: 3, y: y }, 3.2, ['#222222', 7]); T(8, y - 0.7, 1.6, TUR[k].ad); y -= 5.5; });
    Lj.push({ t: 'L', k: 'TP_LINYE', x1: 0.5, y1: y, x2: 5.5, y2: y, c: '#222222', ci: 7 }); T(8, y - 0.7, 1.6, 'Priz / cihaz linyesi (tavan / duvar içi, PVC boru)'); y -= 5;
    Lj.push({ t: 'L', k: 'TP_LINYE', x1: 0.5, y1: y, x2: 5.5, y2: y, c: '#222222', ci: 7, d: true }); T(8, y - 0.7, 1.6, 'Aydınlatma linyesi'); y -= 5;
    var ZH = zayifHatlar(pl, Mi, { kablo: (pl._zkablo || {}) });
    ZH.forEach(function (z) { Lj.push({ t: 'L', k: 'TP_ZAYIF_HAT', x1: 0.5, y1: y, x2: 5.5, y2: y, c: z.renk[0], ci: z.renk[1], d: true }); T(8, y - 0.7, 1.6, z.ad + ' hattı (' + z.kablo + ')'); y -= 5; });
    // linye tablosu
    var Tb = [], L1 = linyeler(pl, {}, Mi), X = [0, 12, 46, 58, 74, 94, 116], rh = 4.6, yy = 0;
    var Tt = function (x, y2, h, s2, b, c) { Tb.push({ t: 'T', k: 'SEMA_YAZI', x: x, y: y2, h: h, s: String(s2), rot: 0, b: !!b, c: c && c[0], ci: c && c[1] }); };
    var Ln = function (a, b, c2, d) { Tb.push({ t: 'L', k: 'SEMA_TABLO', x1: a, y1: b, x2: c2, y2: d }); };
    Tt(0, 3, 2.2, 'LİNYE TABLOSU', true);
    ['Linye', 'Tür', 'Sorti', 'Güç (W)', 'ΔU boyu (m)', 'Kablo (m)'].forEach(function (b, i) { Tt(X[i] + 1, yy - rh + 1.4, 1.5, b, true); }); Ln(0, yy, X[6], yy); yy -= rh; Ln(0, yy, X[6], yy);
    L1.forEach(function (l) {
      Tt(X[0] + 1, yy - rh + 1.4, 1.5, 'L' + l.no, true, l.renk); Tt(X[1] + 1, yy - rh + 1.4, 1.5, l.tur === 'cihaz' ? l.ac : l.tur === 'isik' ? 'Aydınlatma' : l.tur === 'priz3' ? 'Trifaze priz' : 'Priz');
      Tt(X[2] + 1, yy - rh + 1.4, 1.5, l.sorti); Tt(X[3] + 1, yy - rh + 1.4, 1.5, l.guc === '' ? (l.tur === 'priz' || l.tur === 'priz3' ? l.sorti * 300 : 'tablodan') : l.guc); Tt(X[4] + 1, yy - rh + 1.4, 1.5, Math.ceil(l.Lu)); Tt(X[5] + 1, yy - rh + 1.4, 1.5, Math.ceil(l.L));
      yy -= rh; Ln(0, yy, X[6], yy);
    });
    X.forEach(function (x) { Ln(x, 0, x, yy); });
    var bl3 = [E, Lj, Tb];
    if (ZH.length) {   // zayıf akım hat tablosu
      var Tz = [], Xz = [0, 30, 66, 80, 94, 116], yz = 0, Tz2 = function (x, y2, h, s2, b, c) { Tz.push({ t: 'T', k: 'SEMA_YAZI', x: x, y: y2, h: h, s: String(s2), rot: 0, b: !!b, c: c && c[0], ci: c && c[1] }); }, Lz = function (a, b, c2, d) { Tz.push({ t: 'L', k: 'SEMA_TABLO', x1: a, y1: b, x2: c2, y2: d }); };
      Tz2(0, 3, 2.2, 'ZAYIF AKIM HATLARI', true);
      ['Sistem', 'Kablo', 'Cihaz', 'Hat', 'Kablo (m)'].forEach(function (b, i) { Tz2(Xz[i] + 1, yz - rh + 1.4, 1.5, b, true); }); Lz(0, yz, Xz[5], yz); yz -= rh; Lz(0, yz, Xz[5], yz);
      ZH.forEach(function (z) { Tz2(Xz[0] + 1, yz - rh + 1.4, 1.5, z.ad, true, z.renk); Tz2(Xz[1] + 1, yz - rh + 1.4, 1.4, z.kablo); Tz2(Xz[2] + 1, yz - rh + 1.4, 1.5, z.cihaz); Tz2(Xz[3] + 1, yz - rh + 1.4, 1.5, z.topo === 'yildiz' ? z.hat + ' (yıldız)' : 'seri'); Tz2(Xz[4] + 1, yz - rh + 1.4, 1.5, Math.ceil(z.L)); yz -= rh; Lz(0, yz, Xz[5], yz); });
      Xz.forEach(function (x) { Lz(x, 0, x, yz); });
      bl3.push(Tz);
    }
    return bl3;
  }

  var api = { odalar: odalar, odaYerlesim: odaYerlesim, ZSIS: ZSIS, ZARACLAR: ZARACLAR, zayifHatlar: zayifHatlar, zayifSay: zayifSay, bolgeler: bolgeler, bolgeBul: bolgeBul, gecisNoktasi: gecisNoktasi, yaziSinif: yaziSinif, katNo: katNo, analiz: analiz, temizle: temizle, katmanKategori: katmanKategori, KAT_AD: KAT_AD, GEREKSIZ: GEREKSIZ, _yolBul: yolBul, _maliyet: maliyet, _rota: linyeRota, yasla: yasla, enYakinDuvar: enYakinDuvar, duvarlar: duvarlar, izgara: izgara, DUVAR_TUR: DUVAR_TUR, TUR: TUR, ARACLAR: ARACLAR, renk: renk, mimariHazirla: mimariHazirla, sikistir: sikistir, ac: ac, linyeler: linyeler, hatlar: hatlar, otoLinye: otoLinye, planE: planE, sembolE: sembolE, paftaBloklar: paftaBloklar, GIZLI_RE: GIZLI_RE };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanKat = api;
})(typeof window !== 'undefined' ? window : this);
