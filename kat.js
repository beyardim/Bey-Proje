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
    ledpanel: { ad: 'LED panel armatür', g: 'isik', h: null }, lineer: { ad: 'Lineer / floresan armatür', g: 'isik', h: null },   // v227
    avize: { ad: 'Avize', g: 'isik', h: null },   // v203: iki lambalı (q.adet, varsayılan 2)
    anahtar: { ad: 'Adi anahtar', g: 'anahtar', h: 1.1 },
    komutator: { ad: 'Komütatör anahtar', g: 'anahtar', h: 1.1 },
    vaviyen: { ad: 'Vaviyen anahtar', g: 'anahtar', h: 1.1 },
    firin: { ad: 'Fırın', g: 'cihaz', h: 0.4, ac: 'Fırın', kisa: 'F', w: 2000 },
    ocak: { ad: 'Ocak', g: 'cihaz', h: 0.6, ac: 'Ocak', kisa: 'O', w: 3000 },
    bulasik: { ad: 'Bulaşık makinesi', g: 'cihaz', h: 0.4, ac: 'Bulaşık Makinesi', kisa: 'BM', w: 2500 },
    camasir: { ad: 'Çamaşır makinesi', g: 'cihaz', h: 0.4, ac: 'Çamaşır Makinesi', kisa: 'ÇM', w: 2500 },
    kurutma: { ad: 'Kurutma makinesi', g: 'cihaz', h: 0.4, ac: 'Kurutma Makinesi', kisa: 'KM', w: 2500 },
    klima: { ad: 'Klima', g: 'cihaz', h: 2.2, ac: 'Klima', kisa: 'KL', egri: 'C', w: 2000 },
    kombi: { ad: 'Kombi', g: 'cihaz', h: 1.5, ac: 'Kombi', kisa: 'KB', w: 200 },
    termosifon: { ad: 'Termosifon', g: 'cihaz', h: 1.8, ac: 'Termosifon', kisa: 'T', w: 2000 },
    suisitici: { ad: 'Su ısıtıcısı', g: 'cihaz', h: 0.4, ac: 'Su Isıtıcısı', kisa: 'SI', w: 2000 },   // v203: MEGEP 2.1.3, mutfakta bağımsız linye
    // gece 2026-12-29: ticarethane çıkışları. Güçler öneridir (yönetmelik değeri değil), sembol seçilince "Güç (W)" alanından değişir. ac: yükleme tablosunda priz / aydınlatma satırı kuralları geçerli olsun diye böyle adlandırıldı
    kasa: { ad: 'Kasa (yazarkasa) çıkışı', g: 'cihaz', h: 0.4, ac: 'Kasa Prizi', kisa: 'KS', w: 500 }, tabela: { ad: 'Tabela çıkışı', g: 'cihaz', h: 2.5, ac: 'Tabela Aydınlatması', kisa: 'TB', w: 300 },
    // zayıf akım (g: 'zayif', sis: sistem). Linyeye girmez, güç almaz; bağlantı hatları sistemine göre kutusuna kurulur.
    data: { ad: 'Data prizi (RJ45)', g: 'zayif', sis: 'data', h: 0.4, kisa: 'D' },
    tel: { ad: 'Telefon prizi', g: 'zayif', sis: 'telefon', h: 0.4, kisa: 'T' },
    tv: { ad: 'TV / uydu prizi', g: 'zayif', sis: 'tv', h: 0.4, kisa: 'TV' },
    fo: { ad: 'Fiber optik priz', g: 'zayif', sis: 'fo', h: 0.4, kisa: 'FO' },
    diafon: { ad: 'Diafon iç ünitesi', g: 'zayif', sis: 'diafon', h: 1.5, kisa: 'DF' },
    diafonbtn: { ad: 'Diafon kapı paneli (butonu)', g: 'zayif', sis: 'diafon', h: 1.4, kisa: 'KP' },
    zil: { ad: 'Zil', g: 'zayif', sis: 'zil', h: 2.0, kisa: 'Zİ' },
    zilbtn: { ad: 'Zil butonu', g: 'zayif', sis: 'zil', h: 1.4, kisa: 'ZB' },
    dedektor: { ad: 'Duman dedektörü', g: 'zayif', sis: 'yangin', h: null, kisa: 'DD' },
    isidedektor: { ad: 'Isı dedektörü', g: 'zayif', sis: 'yangin', h: null, kisa: 'ID' },
    yanbtn: { ad: 'Yangın ihbar butonu', g: 'zayif', sis: 'yangin', h: 1.2, kisa: 'YB' },   // EN 54-14 6.5.4: 0,9–1,4 m, tercihen 1,2 m; yönetmelik 1,1–1,3 m
    kamera: { ad: 'IP güvenlik kamerası', g: 'zayif', sis: 'kamera', h: 2.6, kisa: 'K' },
    siren: { ad: 'Yangın sireni (flaşörlü)', g: 'zayif', sis: 'yangin', h: 2.3, kisa: 'S' },
    cikis: { ad: 'Çıkış yönlendirme armatürü', g: 'zayif', sis: 'acil', h: 2.3, kisa: 'ÇIKIŞ' },
    acil: { ad: 'Acil aydınlatma armatürü', g: 'zayif', sis: 'acil', h: null, kisa: 'ACİL' },   // v227: linyeye sorti yazılmaz; mahallin aydınlatma linyesinden, anahtardan önce beslenir
    zpano: { ad: 'Daire zayıf akım panosu', g: 'zayif', sis: 'kutu', h: 1.6, kisa: 'ZP', kutu: 1 },
    ktk: { ad: 'Kat terminal kutusu (KTK)', g: 'zayif', sis: 'kutu', h: 1.6, kisa: 'KTK', kutu: 1 },
    btk: { ad: 'Bina giriş terminal kutusu (internet)', g: 'zayif', sis: 'kutu', h: 1.6, kisa: 'BTK', kutu: 1 },
    telkutu: { ad: 'Telefon dağıtım kutusu', g: 'zayif', sis: 'kutu', h: 1.6, kisa: 'TEL', kutu: 1 },
    tvkutu: { ad: 'TV dağıtım kutusu (multiswitch)', g: 'zayif', sis: 'kutu', h: 1.6, kisa: 'TVK', kutu: 1 },
    yanpanel: { ad: 'Yangın alarm kontrol paneli', g: 'zayif', sis: 'kutu', h: 1.6, kisa: 'YAP', kutu: 1 },
    nvr: { ad: 'Kamera kayıt cihazı (NVR + PoE switch)', g: 'zayif', sis: 'kutu', h: 1.6, kisa: 'NVR', kutu: 1 },
    // v150: merdivendeki zayıf akım kolonunun (düşey hat) daireye girdiği yer; daire zayıf akım panosuna (yoksa KTK) bağlanır
    zkolon: { ad: 'Zayıf akım kolonu (düşey hat girişi)', g: 'zayif', sis: 'kolon', h: null, kisa: 'ZK' }
  };
  // zayıf akım sistemleri: bağlandığı kutular (öncelik sırasıyla), topoloji (yildiz: her cihaza ayrı kablo, hat: seri / döngü) ve varsayılan kablo
  var ZSIS = {
    data: { ad: 'Data / telefon', kok: ['zpano', 'ktk', 'btk', 'telkutu'], topo: 'yildiz', kablo: 'CAT6', renk: ['#0b7285', 4] },
    telefon: { ad: 'Telefon', kok: ['ktk', 'telkutu', 'zpano', 'btk'], topo: 'hat', kablo: '2x0,5+0,5', renk: ['#0b7285', 4] },   // v203 (MEGEP 2.2.7): KTK'dan tek linye, bütün telefon prizlerini dolaşır
    tv: { ad: 'TV / uydu', kok: ['zpano', 'tvkutu', 'ktk'], topo: 'yildiz', kablo: 'RG6', renk: ['#6741d9', 6] },
    fo: { ad: 'Fiber optik', kok: ['zpano', 'ktk', 'btk'], topo: 'yildiz', kablo: '1x2 F/O (G.657)', renk: ['#e8590c', 30] },
    diafon: { ad: 'Diafon', kok: ['zpano', 'ktk', 'diafonbtn'], topo: 'yildiz', kablo: 'CAT6', renk: ['#2b8a3e', 3] },
    zil: { ad: 'Zil', kok: ['pano', 'zil'], topo: 'hat', kablo: '2x0,8 mm zil teli', renk: ['#868e96', 8] },
    yangin: { ad: 'Yangın algılama', kok: ['yanpanel'], topo: 'hat', kablo: 'JE-H(St)H 2x2x0,8 FE180', renk: ['#c92a2a', 1] },
    kamera: { ad: 'Güvenlik kamerası', kok: ['nvr', 'ktk', 'btk'], topo: 'yildiz', kablo: 'CAT6 (PoE)', renk: ['#495057', 250] },
    kolon: { ad: 'Zayıf akım kolonu bağlantısı', kok: ['zpano', 'ktk'], topo: 'yildiz', kablo: 'Kolon hattı (CAT6 + RG6 + F/O)', renk: ['#343a40', 250] }
  };
  var ARACLAR = [['priz', 'etanj', 'priz3'], ['lamba', 'aplik', 'etanjL', 'spot'], ['anahtar', 'komutator'], ['firin', 'ocak', 'bulasik', 'camasir', 'kurutma', 'klima', 'kombi', 'termosifon']];
  var ZARACLAR = [['data', 'tel', 'tv', 'fo'], ['diafon', 'diafonbtn', 'zil', 'zilbtn', 'kamera'], ['dedektor', 'isidedektor', 'yanbtn', 'siren', 'cikis', 'acil'], ['zpano', 'ktk', 'btk', 'telkutu', 'tvkutu', 'zkolon', 'yanpanel', 'nvr']];
  var RENK = [['#d62728', 1], ['#1f6fd1', 5], ['#2a9d3a', 3], ['#e07b00', 30], ['#8e44ad', 6], ['#8c564b', 34], ['#d6338a', 211], ['#0e9aa7', 4], ['#9a8b00', 50], ['#555555', 8]];
  function renk(no) { return RENK[(Math.max(1, no) - 1) % RENK.length]; }

  // ---------------------------------------------------------------- mimari: birim, katman süzme, sıkıştırma
  var GIZLI_RE = /dim|ölçü|olcu|olçu|hatch|tarama|tara|text|yazı|yazi|aks|grid|defpoint|mobil|furn|esya|eşya|vitrifiye|peyzaj|kot|xref|title|antet|cerceve|çerçeve|tefri[sş]|dö[sş]eme kapl/i;
  // Türkçe güvenli küçük harf; İ/I/ı hepsi "i" olur (MOBILYA, MERDİVEN, KAPI aynı tanınır)
  function kucuk(a) { var t = String(a || '').replace(/İ/g, 'i').replace(/I/g, 'i'); try { t = t.toLocaleLowerCase('tr'); } catch (e) { t = t.toLowerCase(); } return t.replace(/ı/g, 'i'); }
  function tefM() { return typeof module !== 'undefined' && module.exports ? require('./tefris.js') : root.TuelsanTefris; }   // v245: küvet, evye, ocak blokları
  function mimariHazirla(geo, birim) {
    var c = geo.cizgiler || [], x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    c.forEach(function (s) { x1 = Math.min(x1, s[0], s[2]); y1 = Math.min(y1, s[1], s[3]); x2 = Math.max(x2, s[0], s[2]); y2 = Math.max(y2, s[1], s[3]); });
    if (!c.length) { x1 = y1 = 0; x2 = y2 = 1; }
    var span = Math.max(x2 - x1, y2 - y1), olc = null;
    var f = birim === 'mm' ? 0.001 : birim === 'cm' ? 0.01 : birim === 'm' ? 1 : (olc = olcekBul(geo, span)).f;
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
      .map(function (y) { var o = { s: y.s, x: (y.x - x1) * f, y: (y.y - y1) * f, k: y.katman, h: +((y.h || 0) * f).toFixed(3) }; if (y.m && yaziSinif(y.s) === 'oda') o.m = [+((y.m[0] - x1) * f).toFixed(3), +((y.m[1] - y1) * f).toFixed(3)]; return o; });   // m: yazının ortası (yalnız oda adlarında)
    // v136: yay nesneleri (kapı kanadı tanıma): merkez, yarıçap, uçlar ve orta nokta, metre ve çizim kökenine göre
    var Tm = function (q) { return [+((q[0] - x1) * f).toFixed(3), +((q[1] - y1) * f).toFixed(3)]; };
    var yaylarM = (geo.yayNesne || []).filter(function (a) { var r = a.r * f; return r >= 0.4 && r <= 1.6; }).slice(0, 5000)
      .map(function (a) { var c = Tm(a.c); return { c: c, r: +(a.r * f).toFixed(3), p1: Tm(a.p1), p2: Tm(a.p2), pm: Tm(a.pm), tar: Math.round(a.tar), k: a.katman }; });
    var M = { seg: seg, katmanlar: katmanlar, f: f, birim: f === 0.001 ? 'mm' : f === 0.01 ? 'cm' : 'm', W: (x2 - x1) * f, H: (y2 - y1) * f, yazilar: yazilar, yaylar: yaylarM, kx: x1, ky: y1, mob: tefM() ? tefM().bloklar(geo, f, x1, y1) : [] };   // v199: kx, ky = çizim kökeni (DXF sembolleri plana taşınırken)
    M.birimKaynak = birim ? 'kullanıcı' : olc.kaynak; if (olc && olc.not) M.olcekNot = olc.not; if (olc) M.olcekKanit = olc.kanit;
    return M;
  }
  // Çizim birimi: DXF başlığındaki $INSUNITS çoğu zaman şablondan gelir, yanlış olabilir. Geometriden kanıt toplanır:
  //   duvar kalınlığı (paralel çift çizgi aralığı) 7–50 cm, kapı yayı yarıçapı 55–130 cm, çizim boyu 2–500 m olmalı.
  // Her aday birim (mm, cm, m) puanlanır; başlık geometriyle uyuşuyorsa başlık, uyuşmuyorsa geometri seçilir ve not düşülür.
  var INSUNITS_F = { 4: 0.001, 5: 0.01, 6: 1 }, F_AD = { 0.001: 'mm', 0.01: 'cm', 1: 'm' };
  function olcekBul(geo, span) {
    var c = geo.cizgiler || [], aralik = [];
    // uzun çizgiler doğrultu kovasına, kovada dik uzaklığa göre sıralı; ardışık 6 komşuyla örtüşen paralel aralıklar
    var esik = span * 0.01, kova = {};
    for (var i = 0; i < c.length && i < 60000; i++) {
      var s = c[i], dx = s[2] - s[0], dy = s[3] - s[1], L = Math.hypot(dx, dy); if (L < esik) continue;
      var a = Math.atan2(dy, dx); if (a < 0) a += Math.PI; if (a >= Math.PI - 1e-6) a = 0;
      var ux = Math.cos(a), uy = Math.sin(a), p1 = ux * s[0] + uy * s[1], p2 = ux * s[2] + uy * s[3], k = Math.round(a * 180 / Math.PI) % 180;
      (kova[k] = kova[k] || []).push({ o: -uy * s[0] + ux * s[1], t1: Math.min(p1, p2), t2: Math.max(p1, p2) });
    }
    Object.keys(kova).forEach(function (k) {
      var l = kova[k].sort(function (p, q) { return p.o - q.o; });
      for (var i2 = 0; i2 < l.length; i2++) for (var j = i2 + 1; j < Math.min(l.length, i2 + 7); j++) {
        var d = l[j].o - l[i2].o; if (d <= span * 1e-5) continue;
        var ort = Math.min(l[i2].t2, l[j].t2) - Math.max(l[i2].t1, l[j].t1); if (ort > Math.min(l[i2].t2 - l[i2].t1, l[j].t2 - l[j].t1) * 0.5) { aralik.push([d, ort]); break; }
      }
    });
    var yay = geo.yaylar || [], hb = INSUNITS_F[geo.insunits] || null, sonuc = [];
    [0.001, 0.01, 1].forEach(function (f) {
      var duv = 0, top = 0; aralik.forEach(function (q) { top += q[1]; var m = q[0] * f; if (m >= 0.07 && m <= 0.5) duv += q[1]; });
      var kapi = yay.filter(function (r) { var m = r * f; return m >= 0.55 && m <= 1.3; }).length;
      var boy = span * f, boyOk = boy >= 2 && boy <= 500;
      var puan = (top ? duv / top : 0) * 2 + (yay.length ? kapi / yay.length : 0) + (boyOk ? 0.5 : -2);
      sonuc.push({ f: f, puan: puan, duvar: top ? duv / top : 0, kapi: kapi, boy: boy });
    });
    sonuc.sort(function (a, b) { return b.puan - a.puan; });
    var en = sonuc[0], hbS = hb ? sonuc.filter(function (x) { return x.f === hb; })[0] : null;
    var eski = span > 1000 ? 0.001 : span > 100 ? 0.01 : 1;   // v127 kuralı: yalnız çizim açıklığı
    var kanit = { duvarOran: +en.duvar.toFixed(2), kapiYayi: en.kapi, yay: yay.length, aralik: aralik.length, insunits: geo.insunits == null ? null : geo.insunits };
    if (!aralik.length && !yay.length) {   // geometri kanıtı yok: başlık, o da yoksa açıklık kuralı
      return hb ? { f: hb, kaynak: 'DXF başlığı ($INSUNITS)', kanit: kanit } : { f: eski, kaynak: 'çizim boyutu (tahmin)', kanit: kanit, not: 'Birim çizimden kesin anlaşılamadı (duvar çifti ya da kapı yayı yok): ' + F_AD[eski] + ' kabul edildi. Ölçüler yanlışsa birimi elle seçin.' };
    }
    if (hbS && hbS.puan >= en.puan - 0.25) return { f: hb, kaynak: 'DXF başlığı ($INSUNITS), geometriyle uyumlu', kanit: kanit };
    var not = '';
    if (hb && hb !== en.f) not = 'DXF başlığı birimi ' + F_AD[hb] + ' diyor, ancak duvar kalınlıkları ve kapı yayları ' + F_AD[en.f] + ' ile tutarlı: ' + F_AD[en.f] + ' kabul edildi.';
    else if (en.puan < 1) not = 'Birim geometriden zayıf kanıtla ' + F_AD[en.f] + ' seçildi; ölçüler yanlışsa elle değiştirin.';
    return { f: en.f, kaynak: 'geometri (duvar kalınlığı, kapı yayı)', kanit: kanit, not: not || undefined };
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
    var Zs = { v: 1, k: kl, s: out.join(';'), W: M.W, H: M.H, y: (M.yazilar || []).slice(0, 300), hepsi: !!hepsi, a: (M.yaylar || []).slice(0, 2000) }; if ((M.mob || []).length) Zs.m = M.mob; return Zs;   // a: v136 yaylar (eski kayıtta yok)
  }
  function ac(Z) {
    if (!Z || !Z.s) return { seg: [], katmanlar: [], W: Z ? Z.W : 0, H: Z ? Z.H : 0, yazilar: (Z && Z.y) || [], yaylar: [], resim: Z && Z.r || undefined };
    var seg = [];
    Z.s.split(';').forEach(function (t) { var p = t.split(','); seg.push(parseInt(p[0], 36) / 100, parseInt(p[1], 36) / 100, parseInt(p[2], 36) / 100, parseInt(p[3], 36) / 100, p[4] ? parseInt(p[4], 36) : 0); });
    return { seg: seg, katmanlar: (Z.k || []).map(function (a) { return { ad: a }; }), W: Z.W, H: Z.H, yazilar: Z.y || [], yaylar: Z.a || [], mob: Z.m || [] };
  }

  // ---------------------------------------------------------------- MİMARİ ANALİZ VE TEMİZLEME
  // katman adından kategori; adı bir şey söylemiyorsa geometriden (analizde) karar verilir
  var KATEGORI = [['duvar', /duvar|wall|perde|beton|tu[gğ]la|bims|gazbeton|briket|a-wall|s-wall|s[ıi]va|plaster/i], ['kapi', /kap[ıi]|door|a-door/i], ['pencere', /pencere|window|glaz|do[gğ]rama|cam\b/i],
    ['kolon', /kolon|column|a-col|s-col|ki[rş]i[sş]|beam/i], ['merdiven', /merdiven|stair|rampa|basamak/i], ['mobilya', /mobil|furn|e[sş]ya|vitrifiye|sanit|tefri[sş]|dolap|esya|equip|peyzaj|bitki/i],
    ['olcu', /dim|ölçü|olcu|kot\b|elev/i], ['tarama', /hatch|tarama|\btara|pattern|patt/i], ['yazi', /text|yaz[ıi]|anno|not\b|title|antet|ba[sş]l[ıi]k/i], ['aks', /aks|grid|axis|defpoint|çer[cç]eve|cerceve|frame|xref|viewport/i]];
  var KAT_AD = { duvar: 'Duvar', kapi: 'Kapı', pencere: 'Pencere', kolon: 'Kolon / kiriş', merdiven: 'Merdiven', mobilya: 'Mobilya / vitrifiye', olcu: 'Ölçülendirme', tarama: 'Tarama', yazi: 'Yazı / antet', aks: 'Aks / çerçeve', diger: 'Diğer' };
  var GEREKSIZ = { mobilya: 1, olcu: 1, tarama: 1, yazi: 1, aks: 1 };
  function katmanKategori(ad) { var a = kucuk(ad); for (var i = 0; i < KATEGORI.length; i++) if (KATEGORI[i][1].test(a)) return KATEGORI[i][0]; return 'diger'; }
  // mimari yazılar: oda adı / pafta başlığı / not (malzeme, alan, kot, kod...). Temizlikte notlar gizlenir.
  var ODA_RE = /salon|oturma|mutfak|yatak|[çc]ocuk|banyo|\bwc\b|tuvalet|du[sş]|antre|giri[sş]|hol\b|koridor|balkon|teras|giyinme|[çc]ama[sş][ıi]r|kiler|ofis|b[uü]ro|depo|oda\b|odas[ıi]|merdiven|asans[oö]r|kazan|s[ıi]ğ[ıi]nak|ma[ğg]aza|d[uü]kkan|d[uü]kkân|lobi|bekleme|toplant|y[oö]neti[cm]|derslik|s[ıi]n[ıi]f\b|at[oö]lye|[uü]retim alan|sat[ıi][sş] alan|ar[sş]iv|fuaye|resepsiyon|muayene|laboratuvar|yemekhane|soyunma|mescit|otopark|garaj|[çc]al[ıi][sş]ma|ebeveyn|misafir|vestiyer|lavabo|[sş]ofben|elektrik odas|jenerat[oö]r|pano/i;
  function yaziSinif(t) { var a = kucuk(t); if (/kat plan|plan[ıi]\s*$|vaziyet|bodrum kat|zemin kat|normal kat|[çc]at[ıi] kat/.test(a)) return 'baslik'; if (ODA_RE.test(a) && a.length <= 26 && !/izd[uü][sş][uü]m|korkuluk|kapa[ğg]|s[uü]zge[çc]/.test(a)) return 'oda'; return 'not'; }
  function katNo(t) { return (typeof module !== 'undefined' ? require('./veri.js') : root.TuelsanVeri).katNumara(t, { metin: true }); }   // v135: veri.js katNumara (serbest plan yazısı; çatı 99 → bolgeler'de en üst kat + 1)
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
      for (var q = 1; q < l.length; q++) { var s = l[q]; if (t1[s] < sonB - 0.01) { var tamIc = t2[s] <= sonB + 0.005; if (tamIc && !(kat[S[s * 5 + 4]] === 'duvar' && kat[S[sonI * 5 + 4]] !== 'duvar')) { ust[s] = 1; ustSay++; } } if (t2[s] > sonB) { sonB = t2[s]; sonI = s; } } });
    // 2) çift çizgili duvarlar: aynı doğrultuda, 5–50 cm aralıklı, en az 20 cm örtüşen paralel çizgiler
    var DISLA = { kapi: 1, pencere: 1, merdiven: 1 };
    // v204: duvar katmanına çizilmiş kapı kanadı (bir ucu kapı yayının merkezinde, boyu yarıçapı kadar) duvar değildir
    var kanatS = {}, menteseYuz = {};
    // gece 2027-01-02: kapı yayının kirişleri (yay çizilirken kısa çizgilere bölünür) duvar katmanında da olsa duvar değildir; oda kapının önünde bölünüyordu
    var yayUstu = {}; if ((Mi.yaylar || []).length) for (var yi = 0; yi < n; yi++) { if (len[yi] > 0.7 || len[yi] < 0.01) continue; var yx1 = S[yi * 5], yy1 = S[yi * 5 + 1], yx2 = S[yi * 5 + 2], yy2 = S[yi * 5 + 3]; if (Mi.yaylar.some(function (y) { if (!(y.r >= 0.4) || y.tar < 60 || y.tar > 120 || !y.p1 || Math.abs(yx1 - y.c[0]) > y.r + 0.02 || Math.abs(yy1 - y.c[1]) > y.r + 0.02) return false; var d1 = Math.hypot(yx1 - y.c[0], yy1 - y.c[1]), d2 = Math.hypot(yx2 - y.c[0], yy2 - y.c[1]), am = Math.atan2(y.pm[1] - y.c[1], y.pm[0] - y.c[0]), sapma = function (px, py) { var z = Math.atan2(py - y.c[1], px - y.c[0]) - am; return Math.abs(Math.atan2(Math.sin(z), Math.cos(z))) * 180 / Math.PI; }; return Math.abs(d1 - y.r) < 0.012 && Math.abs(d2 - y.r) < 0.012 && Math.max(sapma(yx1, yy1), sapma(yx2, yy2)) < y.tar / 2 + 1.5; /* kirişin iki ucu da taranan açının içindedir; karşı sövenin kapağı yayın ucuna teğettir ama yarısı açının dışına taşar */ })) yayUstu[yi] = 1; }
    var kanatMi = function (i) { if (yayUstu[i]) return kanatS[i] = true; return kanatS[i] = (Mi.yaylar || []).some(function (y) { if (!(y.r >= 0.4) || Math.abs(len[i] - y.r) > y.r * 0.12) return false; var a = Math.hypot(S[i * 5] - y.c[0], S[i * 5 + 1] - y.c[1]), b = Math.hypot(S[i * 5 + 2] - y.c[0], S[i * 5 + 3] - y.c[1]); if (Math.min(a, b) >= 0.07) return false; if (!y.p1 || !y.p2) return true; var u = a < b ? 2 : 0, px = S[i * 5 + u], py = S[i * 5 + u + 1], pay = Math.max(0.1, y.r * 0.12), kn = Math.min(Math.hypot(px - y.p1[0], py - y.p1[1]), Math.hypot(px - y.p2[0], py - y.p2[1])) < pay; if (!kn) menteseYuz[i] = 1; return kn; }); };   // gece 2027-01-02: öbür ucu yayın ucunda değilse kanat değil, menteşenin yanındaki duvar yüzüdür (boyu kapı eni kadar olan duvar kayboluyordu)
    var aday = []; for (var c = 0; c < n; c++) if (!ust[c] && !kanatMi(c) && len[c] >= 0.2 && !GEREKSIZ[kat[S[c * 5 + 4]]] && !DISLA[kat[S[c * 5 + 4]]]) aday.push(c);
    var kova = {}; aday.forEach(function (c) { var b = Math.round(ang[c] * 180 / Math.PI) % 180; (kova[b] = kova[b] || []).push(c); });
    var duvarSeg = new Uint8Array(n), parca = [], kal = {};
    Object.keys(kova).forEach(function (b) {
      var l = (kova[b] || []).concat(kova[(+b + 1) % 180] && +b !== 179 ? [] : []).slice().sort(function (p, q) { return off[p] - off[q]; });
      for (var p = 0; p < l.length; p++) {
        var A = l[p];
        for (var q = p + 1; q < l.length; q++) {
          var B = l[q], d = off[B] - off[A]; if (d < 0.07) continue; if (d > 0.5) break;
          // iki yüz aynı katmanda ya da ikisi de duvar katmanında olmalı: tek çizgili duvarın yanındaki kolon / asansör / eşya çizgisi duvar eşi sayılmaz
          var kA = S[A * 5 + 4], kB = S[B * 5 + 4]; if (kA !== kB && !(kat[kA] === 'duvar' && kat[kB] === 'duvar')) continue;
          var o1 = Math.max(t1[A], t1[B]), o2 = Math.min(t2[A], t2[B]); if (o2 - o1 < 0.2) continue;
          // arada başka paralel çizgi varsa (pencere camı) yine de duvar parçası sayılır; en yakın eş seçilir
          duvarSeg[A] = 1; duvarSeg[B] = 1;
          var tc = Math.round(d * 100); kal[tc] = (kal[tc] || 0) + (o2 - o1);
          parca.push({ a: ang[A], o: (off[A] + off[B]) / 2, t: d, s1: o1, s2: o2 });
          // v136: aynı uzaklıktaki (±2 cm) başka eşler de eşleşir: bir yüzü tek uzun çizgi, öbür yüzü birleşimde bölünmüş duvar
          //       (önceden yalnız ilk parça eşleşiyor, kalan parça tek çizgi duvar sanılıyordu)
          for (var q2 = q + 1; q2 < l.length; q2++) {
            var B2 = l[q2], d2 = off[B2] - off[A]; if (d2 > d + 0.02) break;
            var kB2 = S[B2 * 5 + 4]; if (kA !== kB2 && !(kat[kA] === 'duvar' && kat[kB2] === 'duvar')) continue;
            var u1 = Math.max(t1[A], t1[B2]), u2 = Math.min(t2[A], t2[B2]); if (u2 - u1 < 0.2) continue;
            if (u1 < o2 - 0.01 && u2 > o1 + 0.01) continue;   // aynı aralık (üçüncü çizgi): yeni parça değil
            duvarSeg[B2] = 1; var tc2 = Math.round(d2 * 100); kal[tc2] = (kal[tc2] || 0) + (u2 - u1);
            parca.push({ a: ang[A], o: (off[A] + off[B2]) / 2, t: d2, s1: u1, s2: u2 });
          }
          break;
        }
      }
    });
    // 2b) tek çizgili duvarlar: duvar katmanındaki, çifti bulunmayan, en az 60 cm'lik çizgiler. Bir çift duvarın şeridi içinde kalan
    //     (üçüncü çizgi, sıva) ya da hemen yanında paraleli olan (çifti eşleşmemiş çift duvar) çizgiler tek duvar sayılmaz.
    //     Kalınlık bilinmediği için nominal 10 cm alınır; parça "tek" işaretlenir (açıklık ve oda bulmada çift duvarla aynı işlenir).
    var TEK_T = 0.1, tekSay = 0;
    for (var c1 = 0; c1 < n; c1++) {
      if (duvarSeg[c1] || ust[c1] || len[c1] < 0.6 || kat[S[c1 * 5 + 4]] !== 'duvar') continue;
      var serde = parca.some(function (p2) { var da = Math.abs(p2.a - ang[c1]); return (da < 0.02 || da > Math.PI - 0.02) && Math.abs(off[c1] - p2.o) < p2.t / 2 + 0.06 && Math.min(p2.s2, t2[c1]) - Math.max(p2.s1, t1[c1]) > 0.5 * len[c1]; });
      if (serde || kanatMi(c1)) continue;
      parca.push({ a: ang[c1], o: off[c1], t: TEK_T, s1: t1[c1], s2: t2[c1], tek: true }); duvarSeg[c1] = 1; tekSay++;
    }
    // 3) boşluklar: aynı duvar şeridindeki (doğrultu + eksen + kalınlık) parçalar arasındaki 0,6–2,6 m aralıklar
    var serit = {};
    // şerit: aynı doğrultu, eksenleri 4 cm içinde (sıvalı / sıvasız parçalar, kalınlığı az farklı parçalar aynı duvar sayılır)
    var akova = {}; parca.forEach(function (w) { var ka = Math.round(w.a * 180 / Math.PI) % 180; (akova[ka] = akova[ka] || []).push(w); });
    Object.keys(akova).forEach(function (ka) { var l = akova[ka].sort(function (a, b) { return a.o - b.o; }), sn = 0, son0 = null;
      l.forEach(function (w) { if (son0 == null || w.o - son0 > 0.04) sn++; son0 = w.o; var k2 = ka + ':' + sn; (serit[k2] = serit[k2] || []).push(w); }); });
    // v217: 2,6–4,5 m aralık yalnız içinde doğrama / cam çizgisi varsa açıklıktır (sürme teras kapısı, geniş pencere)
    var bosluk = [], GENIS = 4.5;
    // hız (v132): çizgiler 1 m'lik hücrelere, duvar parçaları doğrultu kovalarına dizinlenir; her boşluk için yalnız yakındaki çizgiler
    // ve paralel / dik parçalar denenir. Sonuç dizinsiz taramayla aynıdır (yalnız koşulu sağlayamayacak olanlar atlanır).
    var IZG = cizgiIzgara(S, n), yakinCizgi = function (cx, cy, r) { return IZG.kutuda(cx - r, cy - r, cx + r, cy + r); };
    var pkova = {}; parca.forEach(function (p2) { var ka = Math.round(p2.a * 180 / Math.PI) % 180; (pkova[ka] = pkova[ka] || []).push(p2); });
    var kovaAl = function (m, y) { var out = []; for (var d = -y; d <= y; d++) { var k = (((m + d) % 180) + 180) % 180; if (pkova[k]) out = out.concat(pkova[k]); } return out; };
    // gece 2027-01-02: kapı ile dik duvar arasında kalan 20 cm'den kısa duvar ucu çift çizgi duvar sayılmıyor, açıklık dik duvarın öbür yanına kadar uzuyordu (kapı geniş ve kanatsız görünüyordu).
    // Ucu kapalı (kapak çizgili) ve iki yüzü aynı yana giden duvar ucu açıklığı böler. Dönüş: [[g1, g2]]
    var DUVK = function (s) { return !ust[s] && !GEREKSIZ[kat[S[s * 5 + 4]]] && !DISLA[kat[S[s * 5 + 4]]]; };
    var ucBol = function (g1, g2, a, o, t) {
      if (!(g2 - g1 >= 0.8 && g2 - g1 <= GENIS)) return [[g1, g2]];
      var ux = Math.cos(a), uy = Math.sin(a), m = (g1 + g2) / 2, L = yakinCizgi(ux * m - uy * o, uy * m + ux * o, (g2 - g1) / 2 + t).filter(DUVK), P = [], K = [];
      L.forEach(function (s) { var x1 = S[s * 5], y1 = S[s * 5 + 1], x2 = S[s * 5 + 2], y2 = S[s * 5 + 3], p = ux * x1 + uy * y1, q = ux * x2 + uy * y2, po = -uy * x1 + ux * y1 - o, qo = -uy * x2 + ux * y2 - o;
        if (Math.abs(po - qo) < 0.01 && Math.abs(Math.abs(po) - t / 2) < 0.03) P.push({ s1: Math.min(p, q), s2: Math.max(p, q), y: po > 0 ? 1 : -1, k: S[s * 5 + 4] });
        else if (Math.abs(p - q) < 0.01 && po * qo < 0 && Math.abs(Math.abs(po) - t / 2) < 0.03 && Math.abs(Math.abs(qo) - t / 2) < 0.03 && p > g1 + 0.02 && p < g2 - 0.02) K.push({ p: p, k: S[s * 5 + 4] }); });
      var bir = []; K.forEach(function (c) { [1, -1].forEach(function (yn) { if ([1, -1].every(function (y) { return P.some(function (f) { return f.y === y && f.k === c.k && (yn > 0 ? Math.abs(f.s1 - c.p) < 0.015 : Math.abs(f.s2 - c.p) < 0.015) && f.s2 - f.s1 >= 0.04; }); })) bir.push({ p: c.p, yn: yn }); }); });
      if (!bir.length) return [[g1, g2]];
      bir.sort(function (x, y) { return x.p - y.p; }); var out = [], bas = g1;   // yn 1: duvar sağa gider (açıklık burada biter), -1: duvar sola gider (açıklık burada başlar)
      bir.forEach(function (c) { if (c.yn > 0) { if (bas != null) out.push([bas, c.p]); bas = null; } else bas = c.p; }); if (bas != null) out.push([bas, g2]);
      out = out.filter(function (z) { return z[1] - z[0] >= 0.595; }); return out.length ? out : [[g1, g2]]; };
    Object.keys(serit).forEach(function (k2) {
      var l = serit[k2].sort(function (a, b) { return a.s1 - b.s1; }), son = l[0].s2, sonW = l[0];
      for (var q = 1; q < l.length; q++) {
        ucBol(son, l[q].s1, l[q].a, (l[q].o + sonW.o) / 2, Math.max(l[q].t, sonW.t)).forEach(function (ar) {
        var g1 = ar[0], g2 = ar[1], gw = g2 - g1;
        // boşluk, hemen yanındaki paralel bir duvarla kapanıyorsa (iki ayrı duvarın birleşimi) açıklık değildir
        var kaQ = Math.round(l[q].a * 180 / Math.PI) % 180;
        var ortu = gw >= 0.595 && gw <= GENIS && kovaAl(kaQ, 4).some(function (p2) { return Math.abs(Math.sin(p2.a - l[q].a)) < 0.05 && Math.abs(p2.o - (l[q].o + sonW.o) / 2) > 0.04 && Math.abs(p2.o - (l[q].o + sonW.o) / 2) < 0.45 && p2.s1 <= g1 + 0.1 && p2.s2 >= g2 - 0.1; });
        // boşluğu dik kesen bir duvar (T / artı birleşim) boşluğun çoğunu dolduruyorsa açıklık değildir
        var kesis = gw >= 0.595 && gw <= GENIS && !ortu && kovaAl(kaQ + 90, 7).some(function (p2) {
          if (Math.abs(Math.cos(p2.a - l[q].a)) > 0.1) return false;
          var vx = Math.cos(l[q].a), vy = Math.sin(l[q].a), wo = (l[q].o + sonW.o) / 2, px2 = Math.cos(p2.a), py2 = Math.sin(p2.a);
          // p2 ekseninin şerit doğrultusundaki konumu (p2.o, şerit koordinatında t) ve p2'nin şerit eksenini kesip kesmediği
          var cx2 = -py2 * p2.o, cy2 = px2 * p2.o, tP = vx * cx2 + vy * cy2, oP = -vy * cx2 + vx * cy2;
          var tAks = (vx * px2 + vy * py2) !== 0 ? null : null;
          var tGec = vx * (-py2 * p2.o) + vy * (px2 * p2.o);   // p2 ekseni üzerindeki bir noktanın şerit boyunca konumu (dik olduğu için sabit)
          var sKes = px2 * (-vy * wo) + py2 * (vx * wo);        // şerit ekseninin p2 boyunca konumu
          return tGec > g1 - 0.05 && tGec < g2 + 0.05 && sKes > p2.s1 - 0.05 && sKes < p2.s2 + 0.05 && p2.t >= gw - 0.3;
        });
        if (gw >= 0.595 && gw <= GENIS && !ortu && !kesis) {
          var w = { a: l[q].a, o: (l[q].o + sonW.o) / 2, t: Math.max(l[q].t, sonW.t) }, ux = Math.cos(w.a), uy = Math.sin(w.a), mt = (g1 + g2) / 2, cx = ux * mt - uy * w.o, cy = uy * mt + ux * w.o;
          // boşluğun içinde duvara paralel çizgi var mı (pencere doğraması / camı)?
          var icP = [], ic = 0, yayL = [0, 0, 0, 0, 0, 0, 0, 0], yayU = [0, 0, 0, 0, 0, 0, 0, 0], yayA = [9, 9, 9, 9, 9, 9, 9, 9], yayB = [-9, -9, -9, -9, -9, -9, -9, -9];
          var adaylar = yakinCizgi(cx, cy, 1.7 * gw + w.t + 0.3);
          for (var si2 = 0; si2 < adaylar.length; si2++) {
            var s = adaylar[si2];
            var mx = (S[s * 5] + S[s * 5 + 2]) / 2, my = (S[s * 5 + 1] + S[s * 5 + 3]) / 2, pt = ux * mx + uy * my, po = -uy * mx + ux * my;
            if (pt > g1 + 0.02 && pt < g2 - 0.02 && Math.abs(po - w.o) < w.t / 2 + 0.02) { var da = Math.abs(ang[s] - w.a); if (da < 0.05 || da > Math.PI - 0.05) { if (len[s] > gw * 0.6) ic++; if (gw > 2.6 && !duvarSeg[s] && !GEREKSIZ[kat[S[s * 5 + 4]]] && (DISLA[kat[S[s * 5 + 4]]] || /pence|dograma|cam\b|window|door|glass|kapi/.test(kucuk(Mi.katmanlar[S[s * 5 + 4]].ad)))) icP.push([Math.max(g1, t1[s]), Math.min(g2, t2[s])]); } }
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
          if (gw > 2.6) { var icS = g1, icU = 0; icP.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (z) { var a = Math.max(icS, z[0]); if (z[1] > a) { icU += z[1] - a; icS = z[1]; } }); if (icU >= 0.6 * gw) ic = Math.max(ic, 1); else ic = -1; }
          var kod = '', kodD = 1e9;
          if (ic >= 0) (Mi.yazilar || []).forEach(function (y) { var dy = Math.hypot(y.x - cx, y.y - cy); if (dy < Math.max(1.2, gw * 0.9) && dy < kodD) { var a2 = String(y.s).trim(); if (/^K\s?\d/i.test(a2)) { kod = 'kapi'; kodD = dy; } else if (/^(P|PD|PK)\s?\d{1,2}$/i.test(a2)) { kod = 'pencere'; kodD = dy; } } });
          var kanat = yayL.some(function (L, k) { return yayU[k] && L >= (k % 2 ? gw / 2 : gw) * 0.6 && yayB[k] - yayA[k] > 0.7; });
          if (ic >= 0) bosluk.push({ x: cx, y: cy, w: gw, a: w.a, t: w.t, tip: kod || (kanat ? 'kapi' : ic >= 1 ? 'pencere' : 'bosluk'), guven: kod ? 3 : kanat ? 2 : ic >= 1 ? 1 : 0, g1: g1, g2: g2, o: w.o });
        }
        });
        if (l[q].s2 > son) { son = l[q].s2; sonW = l[q]; }
      }
    });
    // aynı açıklığın kopyaları (sıva + duvar çizgisi gibi iç içe şeritler) tek kayıt
    bosluk.sort(function (a, b) { return b.t - a.t; });
    var tek = []; bosluk.forEach(function (b) { var e = tek.filter(function (q) { return Math.hypot(q.x - b.x, q.y - b.y) < Math.max(0.35, Math.min(q.w, b.w) / 2) && Math.abs(Math.sin(q.a - b.a)) < 0.1; })[0]; if (!e) tek.push(b); else if ((b.guven || 0) > (e.guven || 0)) { e.tip = b.tip; e.guven = b.guven; } });
    bosluk = tek;
    // v217: kasası / yan camı olan kapı (kanat boşluktan dar): kapı yayının iki ucu da duvar şeridindeyse o kısım kapı, kalanı pencere sayılır
    var ek217 = []; bosluk.forEach(function (b) {
      if (b.guven >= 2) return; var ux = Math.cos(b.a), uy = Math.sin(b.a), en = null, pr = function (p) { return [ux * p[0] + uy * p[1], -uy * p[0] + ux * p[1] - b.o]; }, ic = function (q) { return Math.abs(q[1]) <= b.t / 2 + 0.12 && q[0] > b.g1 - 0.12 && q[0] < b.g2 + 0.12; };
      (Mi.yaylar || []).forEach(function (y) { if (!(y.r >= 0.55 && y.r <= 1.3) || y.tar < 60 || y.tar > 120 || y.r > b.w + 0.1 || !y.p1) return; var c = pr(y.c), a = pr(y.p1), d = pr(y.p2); if (!ic(c) || (!ic(a) && !ic(d))) return; var k = ic(a) ? a : d; if (!en || y.r > en.r) en = { r: y.r, a: Math.min(c[0], k[0]), b: Math.max(c[0], k[0]) }; });
      if (!en) return; var g1 = b.g1, g2 = b.g2, h1 = Math.max(g1, en.a), h2 = Math.min(g2, en.b); if (h2 - h1 < 0.5) return; if (h1 - g1 < 0.12) h1 = g1; if (g2 - h2 < 0.12) h2 = g2;
      var yer = function (o, p, q) { var m = (p + q) / 2; o.g1 = p; o.g2 = q; o.w = q - p; o.x = ux * m - uy * b.o; o.y = uy * m + ux * b.o; return o; };
      [[g1, h1], [h2, g2]].forEach(function (z) { if (z[1] - z[0] > 0.02) ek217.push(yer({ a: b.a, t: b.t, o: b.o, tip: 'pencere', guven: 1, kapiYani: true }, z[0], z[1])); });
      yer(b, h1, h2); b.tip = 'kapi'; b.guven = 2; });
    bosluk = bosluk.concat(ek217);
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
    // 5) özel elemanlar: merdiven, asansör, şaft, kolon (linye güzergâhında engel; raporda gösterilir)
    var ozel = ozelBul(Mi, S, n, kat, ust, duvarSeg, len, ang, off, t1, t2);
    // katman özetleri: ad kategori vermiyorsa geometriden (duvar çizgisi oranı)
    var katSay = Mi.katmanlar.map(function () { return { n: 0, duvar: 0 }; });
    for (var s3 = 0; s3 < n; s3++) { var ki = S[s3 * 5 + 4]; katSay[ki].n++; if (duvarSeg[s3]) katSay[ki].duvar++; }
    var katmanlar = Mi.katmanlar.map(function (k, i) { var kt = kat[i]; if (kt === 'diger' && !over[k.ad] && katSay[i].n >= 4 && katSay[i].duvar / katSay[i].n > 0.6) kt = 'duvar'; return { ad: k.ad, kat: kt, n: katSay[i].n, duvarOran: katSay[i].n ? katSay[i].duvar / katSay[i].n : 0 }; });
    var kalinlik = Object.keys(kal).map(function (k3) { return { cm: +k3, m: kal[k3] }; }).sort(function (a, b) { return b.m - a.m; });
    var an = { k: anK, kanat: kanatS, menteseYuz: menteseYuz, parcalar: parca, katmanlar: katmanlar, duvarSeg: duvarSeg, ust: ust, ustSay: ustSay, parca: parca.length, tek: tekSay, kalinlik: kalinlik, bosluk: bosluk, acik: acik, ozel: ozel, n: n };
    try { Object.defineProperty(Mi, '_an', { value: an, enumerable: false, configurable: true }); } catch (e) { }
    return an;
  }
  // ---------------------------------------------------------------- özel elemanlar
  // merdiven: merdiven katmanındaki çizgi kümeleri ya da (katman adı bilinmese de) 0,22–0,38 m aralıklı en az 6 paralel basamak çizgisi
  // asansör / şaft: "asansör", "lift" / "şaft", "shaft", "tesisat boşluğu" yazısını çevreleyen kutu ya da çapraz çizgili (X) kutu
  // kolon: kolon katmanındaki 15–120 cm'lik kapalı küçük kutular
  var ASANSOR_RE = /asans[oö]r|^lift\b|elevator/i, SAFT_RE = /[şs]aft|shaft|tesisat bo[şs]lu|^baca\b/i;
  // v153: şaftın türü yazısından: elektrik (kuvvetli akım kolonu), zayıf akım, sıhhi / havalandırma / baca (kablo geçmez); belirsizse ''
  var SAFT_ELK_RE = /elektrik|\belk\b|elk\.|enerji|kuvvetli|kablo/i, SAFT_ZAYIF_RE = /zay[ıi]f|tel(ekom|efon)|data|internet/i, SAFT_SIHHI_RE = /su\b|temiz|pis|s[ıi]hh[iî]|tesisat bo[şs]lu|vantil|havaland|baca|gaz|yang[ıi]n/i;
  function saftTur(t) { t = kucuk(String(t || '')); return SAFT_ELK_RE.test(t) ? 'elektrik' : SAFT_ZAYIF_RE.test(t) ? 'zayif' : SAFT_SIHHI_RE.test(t) ? 'sihhi' : ''; }
  var ELK_ODA_RE = /elektrik\s*oda|pano\s*oda|enerji\s*oda|saya[çc]\s*oda|jenerat[oö]r|trafo|elektrik\s*mahal/i;
  function kutuBirlestir(L, pay) {   // örtüşen ya da pay kadar yakın kutuları birleştir
    var deg = true;
    while (deg) { deg = false;
      for (var i = 0; i < L.length && !deg; i++) for (var j = i + 1; j < L.length; j++) { var a = L[i], b = L[j];
        if (a.tip === b.tip && a.x1 <= b.x2 + pay && b.x1 <= a.x2 + pay && a.y1 <= b.y2 + pay && b.y1 <= a.y2 + pay) { if (!a.saftTur && b.saftTur) a.saftTur = b.saftTur; a.x1 = Math.min(a.x1, b.x1); a.y1 = Math.min(a.y1, b.y1); a.x2 = Math.max(a.x2, b.x2); a.y2 = Math.max(a.y2, b.y2); a.guven = Math.max(a.guven, b.guven); if (b.kaynak !== a.kaynak) a.kaynak += ' + ' + b.kaynak; L.splice(j, 1); deg = true; break; } } }
    return L;
  }
  // çizgi ızgarası (v132, hız): her çizgi, sınır kutusunun değdiği h × h hücrelere yazılır. kutuda(): kutuya değen hücrelerdeki çizgiler,
  // tekrarsız ve sıra numarasına göre (tam taramayla aynı sıra). Bir kutuyu kesen her çizgi bu listededir; fazlası koşulla elenir.
  // genis: kesişim denetimi çizgiyi uçlarından boyunun bu oranı kadar uzatıyorsa (u ∈ [-g, 1+g]), sınır kutusu da o kadar büyütülür.
  function cizgiIzgara(S, n, h, genis) {
    h = h || 1; genis = genis || 0; var izg = {}, st = S.length / n | 0;
    for (var si = 0; si < n; si++) {
      var x1 = S[si * st], y1 = S[si * st + 1], x2 = S[si * st + 2], y2 = S[si * st + 3], e = genis ? genis * Math.hypot(x2 - x1, y2 - y1) + 1e-6 : 0;
      var xa = Math.floor((Math.min(x1, x2) - e) / h), xb = Math.floor((Math.max(x1, x2) + e) / h), ya = Math.floor((Math.min(y1, y2) - e) / h), yb = Math.floor((Math.max(y1, y2) + e) / h);
      for (var gx = xa; gx <= xb; gx++) for (var gy = ya; gy <= yb; gy++) { var hk = gx + ':' + gy; (izg[hk] = izg[hk] || []).push(si); }
    }
    return { kutuda: function (x1, y1, x2, y2) {
      var g = {}, out = [];
      for (var gx = Math.floor(x1 / h); gx <= Math.floor(x2 / h); gx++) for (var gy = Math.floor(y1 / h); gy <= Math.floor(y2 / h); gy++) { var l = izg[gx + ':' + gy]; if (l) for (var i = 0; i < l.length; i++) if (!g[l[i]]) { g[l[i]] = 1; out.push(l[i]); } }
      return out.sort(function (a, b) { return a - b; });
    } };
  }
  function ozelBul(Mi, S, n, kat, ust, duvarSeg, len, ang, off, t1, t2) {
    var out = [], kutu = function (idx) { var k = { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 }; idx.forEach(function (i) { k.x1 = Math.min(k.x1, S[i * 5], S[i * 5 + 2]); k.y1 = Math.min(k.y1, S[i * 5 + 1], S[i * 5 + 3]); k.x2 = Math.max(k.x2, S[i * 5], S[i * 5 + 2]); k.y2 = Math.max(k.y2, S[i * 5 + 1], S[i * 5 + 3]); }); return k; };
    // uçları 2 cm içinde birleşen çizgi kümeleri (birleşim-bul)
    var kume = function (idx, tol) {
      var par = idx.map(function (_, i) { return i; }), bul = function (i) { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; }, h = {};
      idx.forEach(function (s, i) { [0, 2].forEach(function (o) { var gx = Math.round(S[s * 5 + o] / tol), gy = Math.round(S[s * 5 + o + 1] / tol); for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) { var k = (gx + dx) + ':' + (gy + dy); if (k in h) par[bul(i)] = bul(h[k]); } h[gx + ':' + gy] = i; }); });
      var g = {}; idx.forEach(function (s, i) { var r = bul(i); (g[r] = g[r] || []).push(s); }); return Object.keys(g).map(function (k) { return g[k]; });
    };
    // merdiven katmanı
    var mk = []; for (var i = 0; i < n; i++) if (!ust[i] && kat[S[i * 5 + 4]] === 'merdiven') mk.push(i);
    var basamak = function (g) {   // kümedeki en uzun eşit aralıklı (0,18–0,40 m) paralel çizgi dizisi; sahanlıklı / dönen merdivende de en az 4 olur
      var kv = {}; g.forEach(function (i) { if (len[i] < 0.5) return; var b = Math.round(ang[i] * 36 / Math.PI); (kv[b] = kv[b] || []).push(off[i]); });
      var en = 0; Object.keys(kv).forEach(function (b) { var o = kv[b].sort(function (x, y) { return x - y; }), r = 1; for (var q = 1; q < o.length; q++) { var d = o[q] - o[q - 1]; if (d < 0.06) continue; if (d >= 0.18 && d <= 0.4) r++; else r = 1; en = Math.max(en, r); } en = Math.max(en, r); });
      return en;
    };
    kume(mk, 0.25).forEach(function (g) { var k = kutu(g); if (Math.max(k.x2 - k.x1, k.y2 - k.y1) < 0.8 || g.length < 4) return; var nb = basamak(g);
      out.push(Object.assign(k, nb >= 4 ? { tip: 'merdiven', kaynak: 'katman (' + nb + ' basamak)', guven: 2 } : { tip: 'merdiven', kaynak: 'katman (basamak dizisi yok)', guven: 1 })); });
    // basamak dizisi (katmandan bağımsız): duvar ve gereksiz katman dışındaki 0,6–3 m çizgiler, doğrultu kovasında dik uzaklığa göre
    var kova = {}; for (var j = 0; j < n; j++) { if (ust[j] || duvarSeg[j] || len[j] < 0.6 || len[j] > 3 || GEREKSIZ[kat[S[j * 5 + 4]]]) continue; var b = Math.round(ang[j] * 180 / Math.PI) % 180; (kova[b] = kova[b] || []).push(j); }
    Object.keys(kova).forEach(function (b) {
      var l = kova[b].sort(function (p, q) { return off[p] - off[q]; }), dizi = [l[0]];
      var bitir = function () { if (dizi.length >= 6) { var k = kutu(dizi); out.push(Object.assign(k, { tip: 'merdiven', kaynak: 'geometri (' + dizi.length + ' basamak)', guven: 1 })); } };
      for (var q = 1; q < l.length; q++) {
        var a = dizi[dizi.length - 1], c = l[q], d = off[c] - off[a], ort = Math.min(t2[a], t2[c]) - Math.max(t1[a], t1[c]);
        if (d < 0.01) continue;
        var ilkD = dizi.length > 1 ? off[dizi[1]] - off[dizi[0]] : d;
        if (d >= 0.22 && d <= 0.38 && Math.abs(d - ilkD) < 0.03 && ort > 0.7 * Math.min(len[a], len[c])) dizi.push(c); else { bitir(); dizi = [c]; }
      }
      bitir();
    });
    // yazıyla işaretli asansör / şaft: yazıyı çevreleyen en küçük kutu (yazıdan dört yöne ışın, ilk çizgiler)
    var yaz = Mi.yazilar || [], IZG2 = null;
    var isin = function (x, y, dx, dy, mx) {
      var en = mx, ad = IZG2.kutuda(Math.min(x, x + dx * mx), Math.min(y, y + dy * mx), Math.max(x, x + dx * mx), Math.max(y, y + dy * mx));
      for (var ai = 0; ai < ad.length; ai++) { var s = ad[ai]; if (ust[s] || GEREKSIZ[kat[S[s * 5 + 4]]]) continue; var ax = S[s * 5], ay = S[s * 5 + 1], ex = S[s * 5 + 2] - ax, ey = S[s * 5 + 3] - ay, den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
        var fx = ax - x, fy = ay - y, t = (fx * ey - fy * ex) / den, u = (fx * dy - fy * dx) / den; if (t > 0.02 && t < en && u >= -0.001 && u <= 1.001) en = t; }
      return en;
    };
    if (yaz.length) IZG2 = cizgiIzgara(S, n, 1, 0.001);
    yaz.forEach(function (y) {
      var t = String(y.s || ''), tip = ASANSOR_RE.test(t) ? 'asansor' : SAFT_RE.test(t) ? 'saft' : null; if (!tip) return;
      var mx = tip === 'asansor' ? 3 : 1.5, r = isin(y.x, y.y, 1, 0, mx), l = isin(y.x, y.y, -1, 0, mx), u = isin(y.x, y.y, 0, 1, mx), d = isin(y.x, y.y, 0, -1, mx);
      var st = tip === 'saft' ? (saftTur(t) || undefined) : undefined;   // boşsa alan eklenmez (analiz imzası önceki sürümle aynı kalır)
      if (r >= mx || l >= mx || u >= mx || d >= mx) out.push({ tip: tip, x1: y.x - 0.4, y1: y.y - 0.4, x2: y.x + 0.4, y2: y.y + 0.4, kaynak: 'yazı (kutu bulunamadı)', guven: 0, saftTur: st });
      else out.push({ tip: tip, x1: y.x - l, y1: y.y - d, x2: y.x + r, y2: y.y + u, kaynak: 'yazı', guven: 2, saftTur: st });
    });
    // çapraz (X) kutular: köşegenleri aynı kutunun köşelerini birleştiren iki çizgi
    var cap = []; for (var c2 = 0; c2 < n; c2++) { if (ust[c2] || duvarSeg[c2] || GEREKSIZ[kat[S[c2 * 5 + 4]]]) continue; var a2 = ang[c2] * 180 / Math.PI; if (len[c2] > 0.7 && len[c2] < 4.3 && ((a2 > 20 && a2 < 70) || (a2 > 110 && a2 < 160))) cap.push(c2); }
    for (var p1 = 0; p1 < cap.length; p1++) for (var p2 = p1 + 1; p2 < cap.length; p2++) {
      var A = cap[p1], B = cap[p2], kA = kutu([A]), kB = kutu([B]);
      if (Math.abs(kA.x1 - kB.x1) < 0.03 && Math.abs(kA.x2 - kB.x2) < 0.03 && Math.abs(kA.y1 - kB.y1) < 0.03 && Math.abs(kA.y2 - kB.y2) < 0.03 && Math.abs(Math.cos(ang[A] - ang[B])) < 0.9) {
        var w = kA.x2 - kA.x1, h = kA.y2 - kA.y1, ici = out.filter(function (o) { return o.x1 <= kA.x1 + 0.1 && o.x2 >= kA.x2 - 0.1 && o.y1 <= kA.y1 + 0.1 && o.y2 >= kA.y2 - 0.1 && (o.tip === 'asansor' || o.tip === 'saft'); })[0];
        if (ici) { ici.guven = 3; ici.kaynak = 'yazı + çapraz'; continue; }
        if (Math.min(w, h) >= 1 && Math.max(w, h) <= 3 && Math.max(w, h) / Math.min(w, h) < 1.6) out.push(Object.assign(kA, { tip: 'asansor', kaynak: 'çapraz kutu', guven: 1 }));
        else if (Math.max(w, h) < 1) out.push(Object.assign(kA, { tip: 'saft', kaynak: 'çapraz kutu', guven: 1 }));
      }
    }
    // kolon katmanı: küçük kapalı kutular
    var kk = []; for (var c3 = 0; c3 < n; c3++) if (!ust[c3] && kat[S[c3 * 5 + 4]] === 'kolon') kk.push(c3);
    kume(kk, 0.02).forEach(function (g) { var k = kutu(g), w = k.x2 - k.x1, h = k.y2 - k.y1; if (g.length >= 3 && Math.min(w, h) >= 0.15 && Math.max(w, h) <= 1.2 && Math.max(w, h) / Math.max(0.01, Math.min(w, h)) <= 4) out.push(Object.assign(k, { tip: 'kolon', kaynak: 'katman', guven: 2 })); });
    out = kutuBirlestir(out.filter(function (o) { return o.tip !== 'kolon'; }), 0.15).concat(out.filter(function (o) { return o.tip === 'kolon'; }));
    // merdivenin içine düşen asansör / şaft yoksa merdiven kutusu kendi; asansör kutusu merdivenle çakışıyorsa (yanlış basamak) merdiven atılır
    out = out.filter(function (o) { return !(o.tip === 'merdiven' && o.guven < 2 && out.some(function (a) { return (a.tip === 'asansor' || a.tip === 'saft') && a.x1 <= o.x1 + 0.1 && a.x2 >= o.x2 - 0.1 && a.y1 <= o.y1 + 0.1 && a.y2 >= o.y2 - 0.1; })); });
    out.forEach(function (o) { o.x = (o.x1 + o.x2) / 2; o.y = (o.y1 + o.y2) / 2; o.anahtar = 'o:' + o.tip + ':' + Math.round(o.x * 10) + ',' + Math.round(o.y * 10); });
    return out;
  }
  // kullanıcı düzeltmeleri: açıklık türü (kapı / pencere / açıklık değil) ve özel elemanın reddi; anahtar konuma göre (10 cm)
  function aciklikAnahtar(b) { return 'b:' + Math.round(b.x * 10) + ',' + Math.round(b.y * 10); }
  function duzeltUygula(an, duz) {
    duz = duz || {};
    var bos = an.bosluk.map(function (b) { var d = duz[aciklikAnahtar(b)]; return d ? Object.assign({}, b, { tip: d, elle: true }) : b; }).filter(function (b) { return b.tip !== 'yok'; });
    var oz = (an.ozel || []).filter(function (o) { return duz[o.anahtar] !== 'yok'; });
    return { bosluk: bos, ozel: oz };
  }
  // geometri sorunları: kullanıcıya gösterilir, gerekirse düzeltme istenir (sessizce doğru kabul edilmez)
  var ACIK_ALAN_RE = /balkon|teras|bah[cç]e|veranda|otopark|[cç]at[ıi]|giri[sş]|sundurma|avlu|revak|pergola|bah[cç]e/;
  // v217: oda adı yazılı olduğu halde kapalı oda bulunamayan yerler (balkon, teras, asansör, şaft sayılmaz)
  function kayipOdalar(Mi) {
    var O = odalar(Mi), Z = Mi._odaIz; if (!Z) return []; var var_ = {}; O.forEach(function (o) { var_[o.i] = 1; });
    return (Mi._odaYazi || Mi.yazilar || []).filter(function (y) { if (yaziSinif(y.s) !== 'oda' || ACIK_ALAN_RE.test(kucuk(y.s)) || ASANSOR_RE.test(y.s) || SAFT_RE.test(y.s) || y.x < 0 || y.y < 0 || y.x > Mi.W || y.y > Mi.H) return false; if (O.some(function (o) { return (o.adlar || []).indexOf(String(y.s).trim()) >= 0; })) return false;
      var q = y.m || [y.x, y.y], i = Math.floor((q[0] - Z.ox) / Z.res), j = Math.floor((q[1] - Z.oy) / Z.res), e = Z.et[j * Z.nx + i]; return !(e >= 0 && var_[e]); });
  }
  function sorunlar(Mi, ayar) {
    ayar = ayar || {};
    var an = analiz(Mi, ayar.kat), d = duzeltUygula(an, ayar.duzelt), L = [];
    if (Mi.olcekNot) L.push({ tur: 'olcek', seviye: 'uyari', mesaj: Mi.olcekNot, x: Mi.W / 2, y: Mi.H / 2 });
    if (!an.parca) L.push({ tur: 'duvarYok', seviye: 'hata', mesaj: 'Duvar tanınamadı: duvar katmanının kategorisini “Duvar” seçin ya da çizimin birimini kontrol edin.', x: Mi.W / 2, y: Mi.H / 2 });
    odalar(Mi); d.bosluk.forEach(function (b) { if (b.tip === 'bosluk' && !b.elle && !(Mi._odaAtla || []).some(function (q) { return q.x === b.x && q.y === b.y; })) L.push({ tur: 'aciklikTuru', seviye: 'soru', mesaj: Math.round(b.w * 100) + ' cm açıklığın türü anlaşılamadı (kapı yayı, kod ya da cam çizgisi yok).', x: b.x, y: b.y, anahtar: aciklikAnahtar(b), secenek: ['kapi', 'pencere', 'yok'] }); });
    // açık duvar uçları: 1 m içindekiler tek kayıt
    var uc = []; an.acik.forEach(function (p) { if (!uc.some(function (q) { return Math.hypot(q[0] - p[0], q[1] - p[1]) < 1; })) uc.push(p); });
    uc.forEach(function (p) { L.push({ tur: 'acikUc', seviye: 'uyari', mesaj: 'Duvar ucu hiçbir çizgiye bağlanmıyor (eksik duvar ya da çizim hatası).', x: p[0], y: p[1] }); });
    // adı yazılı ama kapanmayan oda
    var oda = odalar(Mi), iz = Mi._odaIz, yaz = (Mi.yazilar || []).filter(function (y) { return yaziSinif(y.s) === 'oda'; });
    if (iz) yaz.forEach(function (y) {
      var bulundu = oda.some(function (o) { return (o.adlar || []).indexOf(String(y.s).trim()) >= 0; }); if (bulundu) return;
      if (ACIK_ALAN_RE.test(kucuk(y.s)) || ASANSOR_RE.test(y.s) || SAFT_RE.test(y.s)) return;   // balkon, teras, giriş gibi açık alanların kapanmaması olağan
      L.push({ tur: 'acikOda', seviye: 'uyari', mesaj: '“' + y.s + '” yazısının bulunduğu alan kapalı bir oda oluşturmuyor: dış duvar ya da kapı / pencere eksik olabilir. Bu odanın alanı aydınlatma hesabına girmez.', x: y.x, y: y.y });
    });
    d.ozel.forEach(function (o) { if (o.guven < 2) L.push({ tur: 'ozel', seviye: 'soru', mesaj: ({ merdiven: 'Merdiven', asansor: 'Asansör', saft: 'Şaft', kolon: 'Kolon' })[o.tip] + ' olarak tanındı (' + o.kaynak + '). Doğru mu?', x: o.x, y: o.y, anahtar: o.anahtar, secenek: ['tamam', 'yok'] }); });
    if (an.ustSay) L.push({ tur: 'kopya', seviye: 'bilgi', mesaj: an.ustSay + ' çizgi başka bir çizginin üzerinde (kopya); temizlikte gizlenir.', x: Mi.W / 2, y: Mi.H / 2 });
    return L.filter(function (s) { return !(s.anahtar && ayar.duzelt && ayar.duzelt[s.anahtar] === 'tamam'); });
  }
  // temizlenmiş görünüm: mod 'yok' | 'gereksiz' | 'elektrik'; gizli: elle kapatılan katman adları. Orijinal hiç değişmez.
  function temizle(Mi, ayar) {
    ayar = ayar || {};
    var an = analiz(Mi, ayar.kat), mod = ayar.mod || 'yok', gizli = {}; (ayar.gizli || []).forEach(function (a) { gizli[a] = 1; });
    var gizliKat = an.katmanlar.map(function (k) { return !!gizli[k.ad] || (mod !== 'yok' && !!GEREKSIZ[k.kat]); });
    var seg = [], duv = [], mYuz = [], kaldi = { n: 0 }, sil = { katman: [], kopya: [], kisa: [] };   // v136: gizlenen çizgilerin sıra numaraları (temizleme raporu)
    for (var i = 0; i < an.n; i++) {
      var ki = Mi.seg[i * 5 + 4]; if (gizliKat[ki]) { sil.katman.push(i); continue; }
      if (mod !== 'yok' && an.ust[i]) { sil.kopya.push(i); continue; }                          // üst üste binen kopyalar
      if (mod === 'elektrik' && an.katmanlar[ki].kat === 'diger' && !an.duvarSeg[i] && Math.hypot(Mi.seg[i * 5 + 2] - Mi.seg[i * 5], Mi.seg[i * 5 + 3] - Mi.seg[i * 5 + 1]) < 0.1) { sil.kisa.push(i); continue; }   // kısa süs çizgileri
      if (an.duvarSeg[i] || (an.katmanlar[ki].kat === 'duvar' && !(an.kanat && an.kanat[i])) || an.katmanlar[ki].kat === 'kolon') { if (an.menteseYuz && an.menteseYuz[i]) mYuz.push(seg.length / 5); else duv.push(seg.length / 5); }   // menteşe yanındaki yüz oda ve kapı tanımada duvardır; hat güzergâhı önceki gibi onsuz aranır (kurulumun ikinci yolu onunla da dener)
      seg.push(Mi.seg[i * 5], Mi.seg[i * 5 + 1], Mi.seg[i * 5 + 2], Mi.seg[i * 5 + 3], ki);
    }
    var yGiz = { olcu: 1, aks: 1, tarama: 1 }, kAd = {}; an.katmanlar.forEach(function (k) { kAd[k.ad] = k.kat; });
    var T = { seg: seg, katmanlar: Mi.katmanlar, W: Mi.W, H: Mi.H, yazilar: (Mi.yazilar || []).filter(function (y) { return !gizli[y.k] && !(mod !== 'yok' && (yGiz[kAd[y.k] || katmanKategori(y.k)] || yaziSinif(y.s) === 'not')); }), an: an, oran: { once: an.n, sonra: seg.length / 5 }, yaylar: Mi.yaylar || [], resim: Mi.resim };   // v137: kanat yayları temizlenmiş görünümde de (kapı yönü, anahtar tarafı)
    var duvK = ayar.duvar !== false && duv.length + mYuz.length >= 4;
    T.imza = mod + '|' + (ayar.gizli || []).join(',') + '|' + (duvK ? 'D' : '') + (ayar.aciklik !== false ? 'A' : '') + (ayar.duzelt ? '|' + JSON.stringify(ayar.duzelt) : '') + ((ayar.odaAd || []).length ? '|ad' + JSON.stringify(ayar.odaAd) : '') + ((ayar.odaCiz || []).length ? '|oc' + JSON.stringify(ayar.odaCiz) : '');
    try { Object.defineProperty(T, '_duvIdx', { value: duvK ? duv : null, enumerable: false, configurable: true }); Object.defineProperty(T, '_menteseYuz', { value: mYuz, enumerable: false, configurable: true });
      var dz = duzeltUygula(an, ayar.duzelt);
      Object.defineProperty(T, '_aciklik', { value: duvK && ayar.aciklik !== false ? dz.bosluk : null, enumerable: false, configurable: true });
      Object.defineProperty(T, '_ozel', { value: dz.ozel, enumerable: false, configurable: true });
      Object.defineProperty(T, '_odaCiz', { value: ayar.odaCiz || [], enumerable: false, configurable: true });   // v217: elle oda sınırı { t: 'sinir', a, b } ve birleştirme { t: 'bir', a, b }
      Object.defineProperty(T, '_silinen', { value: sil, enumerable: false, configurable: true });
      // v148: oda adları gizlenen katmanlardaki yazılardan da okunur (temizleme yalnız görünümdür; YAZI katmanı gizlenince odalar "Mahal n" kalıyordu)
      // v150: adı olmayan odaya kullanıcının verdiği ad (pl.temiz.odaAd: [{x, y, s}], x/y odanın içinde bir nokta)
      Object.defineProperty(T, '_odaYazi', { value: (Mi.yazilar || []).filter(function (y) { return yaziSinif(y.s) === 'oda'; }).concat((ayar.odaAd || []).filter(function (q) { return q && String(q.s || '').trim(); }).map(function (q) { return { s: String(q.s).trim(), x: +q.x, y: +q.y, k: '_kullanici' }; })), enumerable: false, configurable: true }); } catch (e) { }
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
    // çatı (99) bölgesi: en üst numaralı katın bir üstü (önceden sabit 9 kat varsayılıyordu; kat geçişi düşey boyu buna göre)
    var ustK = null; bl.forEach(function (b) { if (b.kat != null && b.kat !== 99 && (ustK == null || b.kat > ustK)) ustK = b.kat; });
    bl.forEach(function (b) { if (b.kat === 99) b.kat = ustK == null ? 1 : Math.floor(ustK) + 1; });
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
    // elle işaret yoksa: pano katında tanınmış bir şaft varsa düşey geçiş şafttan (panoya en yakın), yoksa panonun düşey izdüşümü
    // v153: elektrik şaftı önce; sıhhi tesisat / havalandırma / baca şaftından kablo geçmez; türü belirsiz şaft en son
    var saft = null, sOn = function (o) { return o.saftTur === 'elektrik' ? 0 : o.saftTur === 'zayif' ? 1 : 2; }; if (!g) (Mi._ozel || []).forEach(function (o) { if (o.tip !== 'saft' || o.saftTur === 'sihhi' || o.x < p0.x1 || o.x > p0.x2 || o.y < p0.y1 || o.y > p0.y2) return; var d = Math.abs(o.x - pl.pano.x) + Math.abs(o.y - pl.pano.y), k = sOn(o); if (!saft || k < saft.k || (k === saft.k && d < saft.d)) saft = { x: o.x, y: o.y, d: d, k: k, tur: o.saftTur || '' }; });
    var nok = g ? { x: g.x, y: g.y, elle: true } : saft ? { x: saft.x - p0.x1 + b.x1, y: saft.y - p0.y1 + b.y1, elle: false, saft: true, saftTur: saft.tur } : { x: pl.pano.x - p0.x1 + b.x1, y: pl.pano.y - p0.y1 + b.y1, elle: false };
    var izx = nok.x - b.x1 + p0.x1, izy = nok.y - b.y1 + p0.y1;   // geçişin pano katındaki izdüşümü
    var kf = b.kat != null && p0.kat != null ? Math.abs(b.kat - p0.kat) : 1, katH = +String(pl.katH || '').replace(',', '.') || 3;
    nok.yatay = Math.abs(izx - pl.pano.x) + Math.abs(izy - pl.pano.y); nok.dusey = kf * katH; nok.ek = nok.yatay + nok.dusey;
    nok.bolge = b; nok.panoBolge = p0;
    return nok;
  }
  // ---------------------------------------------------------------- linyeler
  function linyeTur(pl, no, s0) {   // s0: linyenin sembolleri önceden ayrıldıysa (aynı liste, aynı sıra)
    var s = s0 || (pl.semboller || []).filter(function (q) { return q.l === no; });
    var cz = s.filter(function (q) { return TUR[q.t] && TUR[q.t].g === 'cihaz'; })[0];
    if (cz) return { tur: 'cihaz', ac: TUR[cz.t].ac, egri: TUR[cz.t].egri || '', w: +cz.W > 0 ? +cz.W : TUR[cz.t].w };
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
  // oda ve açıklık tanıma için: duvarlar + menteşe yanındaki duvar yüzleri
  function duvarTam(Mi) { var d = duvarlar(Mi), m = Mi && Mi._menteseYuz; if (!m || !m.length || !Mi._duvIdx) return d; return d.concat(m.map(function (k) { var i = k * 5, a = Mi.seg; return [a[i], a[i + 1], a[i + 2], a[i + 3], Math.hypot(a[i + 2] - a[i], a[i + 3] - a[i + 1])]; }).filter(function (w) { return w[4] >= 0.05; })); }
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
      if (s[0] - x > ed && s[2] - x > ed || x - s[0] > ed && x - s[2] > ed || s[1] - y > ed && s[3] - y > ed || y - s[1] > ed && y - s[3] > ed) return;   // kutusu bile uzak: bakmaya gerek yok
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
  var DUVAR_TUR = { priz: 1, etanj: 1, priz3: 1, anahtar: 1, komutator: 1, vaviyen: 1, suisitici: 1, kasa: 1, tabela: 1, aplik: 1, firin: 1, ocak: 1, bulasik: 1, camasir: 1, kurutma: 1, klima: 1, kombi: 1, termosifon: 1, pano: 1,
    data: 1, tel: 1, tv: 1, fo: 1, diafon: 1, diafonbtn: 1, zil: 1, zilbtn: 1, yanbtn: 1, siren: 1, cikis: 1, zpano: 1, ktk: 1, btk: 1, telkutu: 1, tvkutu: 1, yanpanel: 1, zkolon: 1 };
  // sembolü duvara yasla: konum duvar yüzünde (+ montaj ofseti), r = odaya bakan normalin açısı (derece)
  function yasla(Mi, q, ofs, maxD) {
    if (!Mi || !DUVAR_TUR[q.t || 'pano']) return false;
    var w = enYakinDuvar(Mi, q.x, q.y, maxD);
    if (!w) { delete q.r; return false; }
    // v217: duvarın içine ya da çok yakınına tıklanınca sembol dış yüze dönebiliyordu. Önü oda olmayan yüz yerine, önü oda olan en yakın yüz alınır
    try {
      var oO = odalar(Mi), Zy = Mi._odaIz, gec = {}, on = function (fx, fy, nx, ny) { return [0.12, 0.2].some(function (t) { var i = Math.floor((fx + nx * t - Zy.ox) / Zy.res), j = Math.floor((fy + ny * t - Zy.oy) / Zy.res); return i >= 0 && j >= 0 && i < Zy.nx && j < Zy.ny && gec[Zy.et[j * Zy.nx + i]]; }); };
      if (Zy && oO.length) { oO.forEach(function (o) { gec[o.i] = 1; });
        if (!on(w.fx, w.fy, w.nx, w.ny)) { var en = null, mx = maxD == null ? 0.8 : maxD; duvarlar(Mi).forEach(function (d) { var dx = d[2] - d[0], dy = d[3] - d[1], t = Math.max(0, Math.min(1, ((q.x - d[0]) * dx + (q.y - d[1]) * dy) / (d[4] * d[4]))), fx = d[0] + t * dx, fy = d[1] + t * dy, u = Math.hypot(q.x - fx, q.y - fy); if (u > Math.min(mx, 0.6) || (en && u >= en.d)) return; [1, -1].forEach(function (sg) { var nx = -dy / d[4] * sg, ny = dx / d[4] * sg; if ((!en || u < en.d) && on(fx, fy, nx, ny)) en = { fx: fx, fy: fy, nx: nx, ny: ny, d: u }; }); }); if (en) w = en; } }
    } catch (e) { }
    var o = +ofs || 0;
    q.x = +(w.fx + w.nx * o).toFixed(3); q.y = +(w.fy + w.ny * o).toFixed(3);
    q.r = Math.round(Math.atan2(w.ny, w.nx) * 180 / Math.PI * 10) / 10;
    return true;
  }
  // v254 (kullanıcı 29.12): pano, imlecin olduğu taraftaki duvar çizgisine oturur; önünün oda olması aranmaz (merdiven boşluğu, bina dışı da olur). Yakında çizgi yoksa serbest kalır
  // kapı / boşluk üstü: aynı hizadaki iki duvar parçasının arası (0,5–2,6 m) da duvar çizgisi sayılır
  function boslukCizgi(Mi) {
    if (Mi._bosCiz) return Mi._bosCiz; var D = duvarlar(Mi).filter(function (d) { return d[4] > 0.02; }), G = {}, out = [];
    D.forEach(function (d) { var ux = (d[2] - d[0]) / d[4], uy = (d[3] - d[1]) / d[4]; if (ux < -1e-6 || Math.abs(ux) <= 1e-6 && uy < 0) { ux = -ux; uy = -uy; } var a = Math.round(Math.atan2(uy, ux) * 180 / Math.PI), c = -d[0] * uy + d[1] * ux, s1 = d[0] * ux + d[1] * uy, s2 = d[2] * ux + d[3] * uy, k = a + '|' + Math.round(c / 0.02); (G[k] = G[k] || []).push({ a: Math.min(s1, s2), b: Math.max(s1, s2), ux: ux, uy: uy, c: c }); });
    Object.keys(G).forEach(function (k) { var L = G[k].sort(function (x, y) { return x.a - y.a; }), son = L[0]; for (var i = 1; i < L.length; i++) { var g = L[i].a - son.b; if (g > 0.5 && g < 2.6 && son.b - son.a > 0.04 && L[i].b - L[i].a > 0.04) out.push({ a: son.b, b: L[i].a, ux: son.ux, uy: son.uy, c: son.c }); if (L[i].b > son.b) son = L[i]; } });
    try { Object.defineProperty(Mi, '_bosCiz', { value: out, enumerable: false, configurable: true }); } catch (e) { } return out;
  }
  function panoOturt(Mi, q, tol) {
    var w = Mi ? enYakinDuvar(Mi, q.x, q.y, tol) : null, bw = null;
    if (Mi) boslukCizgi(Mi).forEach(function (g) { var s = q.x * g.ux + q.y * g.uy, e = -q.x * g.uy + q.y * g.ux - g.c, d = Math.abs(e); if (s < g.a || s > g.b || d > tol || bw && d >= bw.d || w && w.d < d - 1e-6 && w.s[4] > 0.4 && Math.abs(w.ux * g.ux + w.uy * g.uy) > 0.9) return; var y = e < 0 ? -1 : 1; bw = { d: d, fx: s * g.ux - g.c * g.uy, fy: s * g.uy + g.c * g.ux, nx: -g.uy * y, ny: g.ux * y }; });
    if (bw && bw.d > 1e-6) w = bw; if (!w || w.d < 1e-6) return false;
    q.x = +w.fx.toFixed(3); q.y = +w.fy.toFixed(3); q.r = Math.round(Math.atan2(w.ny, w.nx) * 1800 / Math.PI) / 10; return true;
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
    // kolon: taşıyıcı eleman, içinden kablo geçmez (duvar gibi)
    (Mi._ozel || []).forEach(function (o) { if (o.tip !== 'kolon') return; for (var kx = o.x1; kx <= o.x2 + 1e-9; kx += res * 0.5) for (var ky = o.y1; ky <= o.y2 + 1e-9; ky += res * 0.5) { var ck = hc(kx, ky); if (ck >= 0) duv[ck] = 1; } });
    // özel elemanlar (merdiven boşluğu, asansör, şaft): linye bunların içinden geçmez (geçmek çok pahalı, içindeki sortiye yine ulaşılır)
    var engel = new Uint8Array(N), engelSay = 0;
    (Mi._ozel || []).forEach(function (o) { if (o.tip === 'kolon') return;
      for (var ex = o.x1 + 0.05; ex <= o.x2 - 0.05; ex += res * 0.5) for (var ey = o.y1 + 0.05; ey <= o.y2 - 0.05; ey += res * 0.5) { var ce = hc(ex, ey); if (ce >= 0 && !engel[ce]) { engel[ce] = 1; engelSay++; } } });
    // duvara uzaklık (hücre, 4 komşu BFS)
    var dist = new Int16Array(N).fill(-1), kuy = new Int32Array(N), bas = 0, son = 0;
    for (var c0 = 0; c0 < N; c0++) if (duv[c0]) { dist[c0] = 0; kuy[son++] = c0; }
    while (bas < son) { var c = kuy[bas++], i = c % nx, j = (c / nx) | 0, d = dist[c] + 1;
      if (i > 0 && dist[c - 1] < 0) { dist[c - 1] = d; kuy[son++] = c - 1; } if (i < nx - 1 && dist[c + 1] < 0) { dist[c + 1] = d; kuy[son++] = c + 1; }
      if (j > 0 && dist[c - nx] < 0) { dist[c - nx] = d; kuy[son++] = c - nx; } if (j < ny - 1 && dist[c + nx] < 0) { dist[c + nx] = d; kuy[son++] = c + nx; } }
    for (var c1 = 0; c1 < N; c1++) if (dist[c1] < 0) dist[c1] = 999;
    var iz = { kesin: !!Mi._duvIdx, res: res, nx: nx, ny: ny, N: N, ox: ox, oy: oy, duv: duv, dist: dist, engel: engelSay ? engel : null, hc: hc, xy: function (c) { return [ox + (c % nx + 0.5) * res, oy + (((c / nx) | 0) + 0.5) * res]; } };
    try { Object.defineProperty(Mi, '_iz', { value: iz, enumerable: false, configurable: true }); } catch (e) { }
    return iz;
  }
  // hücre maliyeti: tercih edilen bant (duvardan "bant" hücre uzakta) en ucuz; oda ortası pahalı; duvarı kesmek çok pahalı (kapı boşlukları serbest)
  // tavan: aydınlatma linyesi döşemeden (tavandan) düz gider: duvar boyunca yürümez, duvarın üstünden geçer (döşeme içinde)
  // dolu: daha önce çizilen linyelerin hücreleri; üst üste binmeyi azaltmak için hafif ek maliyet
  // hız (v132): duvar uzaklığına bağlı taban maliyet (bant, tavan) ızgara başına bir kez hesaplanır ve kopyalanır; dolu / ceza her çağrıda eklenir.
  // Sıra ve Float32 yuvarlamaları öncekiyle aynı: taban → (+engel) → (dolu) → (+ceza).
  function maliyet(iz, bant, tavan, dolu, takip) {
    var r = iz.res, b = Math.max(1, Math.round(bant / r)), tk = tavan ? 't' : 'b' + b, onb = iz._mTaban || (iz._mTaban = {}), taban = onb[tk];
    if (!taban) {
      taban = onb[tk] = new Float32Array(iz.N);
      for (var c0 = 0; c0 < iz.N; c0++) {
        var d = iz.dist[c0];
        if (tavan) taban[c0] = 1;
        else taban[c0] = d === 0 ? (iz.kesin ? 400 : 40) : d === b ? 1 : d < b ? 1.12 + (b - d) * 0.1 : d === b + 1 ? 1.12 : 1.12 + Math.min(40, (d - b - 1) * 1.2 * (0.1 / r));
        if (iz.engel && iz.engel[c0]) taban[c0] += 60;
      }
    }
    var m = new Float32Array(taban);
    if (dolu || iz.ceza) for (var c = 0; c < iz.N; c++) {
      if (dolu && dolu[c]) { if (takip) m[c] *= 0.55; else m[c] += 0.35; }   // takip: önceki linyelerin yolunu izle (ortak güzergâh); değilse ayrış
      if (iz.ceza && iz.ceza[c]) m[c] += iz.ceza[c];
    }
    return m;
  }
  // ikili yığın
  function Yigin() { this.k = []; this.v = []; }
  Yigin.prototype.ekle = function (key, val) { var k = this.k, v = this.v, i = k.length; k.push(key); v.push(val); while (i > 0) { var p = (i - 1) >> 1; if (k[p] <= k[i]) break; var t = k[p]; k[p] = k[i]; k[i] = t; t = v[p]; v[p] = v[i]; v[i] = t; i = p; } };
  Yigin.prototype.al = function () { var k = this.k, v = this.v, top = v[0], tk = k[0], lk = k.pop(), lv = v.pop(); if (k.length) { k[0] = lk; v[0] = lv; var i = 0, n = k.length; for (;;) { var l = 2 * i + 1, r = l + 1, m = i; if (l < n && k[l] < k[m]) m = l; if (r < n && k[r] < k[m]) m = r; if (m === i) break; var t = k[m]; k[m] = k[i]; k[i] = t; t = v[m]; v[m] = v[i]; v[i] = t; i = m; } } this.sk = tk; return top; };
  // başlangıç hücresinden ağaçtaki en yakın hücreye (ağaç: Uint8Array) en ucuz 4-yönlü yol
  // hız (v132): uzaklık / ata dizileri her çağrıda yeniden ayrılıp doldurulmaz; damga dizisi (dam[s] === tur) o turda yazılmış durumu gösterir,
  // yazılmamış durum Infinity / -1 sayılır. Algoritma ve sonuç aynı (aynı yığın sırası, aynı karşılaştırmalar).
  var YB = null;
  function yolBul(iz, m, bas, agacH, donus, kutu) {   // kutu (v145, isteğe bağlı): { i0, i1, j0, j1 } hücre sınırı; arama bu dikdörtgenin dışına çıkmaz
    var N = iz.N, nx = iz.nx, N4 = N * 4, Y = new Yigin(), adim = [1, nx, -1, -nx];
    if (!YB || YB.n < N4) YB = { n: N4, D: new Float64Array(N4), ata: new Int32Array(N4), dam: new Uint32Array(N4), tur: 0 };
    var D = YB.D, ata = YB.ata, dam = YB.dam, tur = ++YB.tur; if (tur >= 4294967295) { dam.fill(0); YB.tur = tur = 1; }
    for (var y0 = 0; y0 < 4; y0++) { D[bas * 4 + y0] = 0; ata[bas * 4 + y0] = -1; dam[bas * 4 + y0] = tur; Y.ekle(0, bas * 4 + y0); }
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
        if (kutu) { var i2 = c2 % nx, j2 = (c2 - i2) / nx; if (i2 < kutu.i0 || i2 > kutu.i1 || j2 < kutu.j0 || j2 > kutu.j1) continue; }
        var nd = dk + m[c2] + (y2 !== yn && c !== bas ? donus : 0), s2 = c2 * 4 + y2;
        if (dam[s2] !== tur || nd < D[s2]) { D[s2] = nd; ata[s2] = s; dam[s2] = tur; Y.ekle(nd, s2); }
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
  // dönüş cezası: 'az' gereksiz dönüşü daha çok cezalandırır (daha düz, biraz uzun olabilir)
  var DONUS = { '': 8, normal: 8, az: 18, serbest: 3 };
  function rotaNoktalari(pl, no) { var r = pl.rotaNokta && pl.rotaNokta[no]; return Array.isArray(r) ? r.filter(function (p) { return p && isFinite(p[0]) && isFinite(p[1]); }) : []; }
  function linyeRota(Mi, pl, no, li, dolu, doluImza, secenek) {
    secenek = secenek || {};
    var s = (pl.semboller || []).filter(function (q) { return q.l === no; }), tavan = !!pl.isikTavan && linyeTur(pl, no).tur === 'isik';
    var wp = secenek.alternatif ? [] : rotaNoktalari(pl, no), donus = tavan ? 2 : (DONUS[pl.donus || ''] || 8), takip = pl.ortusme === 'Takip';
    var anah = JSON.stringify([pl.pano, s.map(function (q) { return [q.t, q.x, q.y, q.r]; }), li, Mi.W, Mi.H, (Mi.seg || []).length, Mi.imza || '', pl.gecis || null, pl.katH || '', tavan, doluImza || '', wp, donus, takip, secenek.imza || '']);
    var onK = pl.id + ':' + no + (secenek.alternatif ? ':alt' : ''), on = ROTA_ON[onK]; if (on && on.a === anah) return on.v;
    var iz = izgara(Mi);
    if (secenek.ceza) iz.ceza = secenek.ceza;
    var m = maliyet(iz, 0.1 + (li % 4) * 0.1, tavan, dolu, takip); iz.ceza = null;
    var bas = function (q) {   // sortinin bağlantı noktası: duvar sembolünde duvarın 15 cm önü
      var n = normal(q), x = q.x + (n ? n[0] * 0.15 : 0), y = q.y + (n ? n[1] * 0.15 : 0), c = iz.hc(x, y); return c < 0 ? iz.hc(Math.max(0, Math.min(Mi.W, x)), Math.max(0, Math.min(Mi.H, y))) : c;
    };
    var kok = pl.pano ? Object.assign({ t: 'pano' }, pl.pano) : s[0], yollar = [], dug = [], nUz = [], gecisler = [], ek = 0, donusSay = 0, wpKullan = [];
    // katlara ayır: pano katındakiler panodan, diğer kattakiler o kattaki düşey geçişten beslenir
    var bl = pl.pano ? bolgeler(Mi) : [], grup = {};
    s.forEach(function (q, i) { var bi = bl.length ? bolgeBul(Mi, q.x, q.y) : -1; (grup[bi] = grup[bi] || []).push(i); });
    var pb = bl.length ? bolgeBul(Mi, kok.x, kok.y) : -1;
    var agacKur = function (kokQ, idx, taban) {
      var agacH = new Uint8Array(iz.N), uz = new Float32Array(iz.N), c0 = bas(kokQ);
      if (c0 < 0) return;
      agacH[c0] = 1; uz[c0] = taban;
      // elle güzergâh noktaları: önce panodan noktalara sırayla bir ana hat; sortiler bu hatta bağlanır
      if (kokQ.t === 'pano') wp.forEach(function (w) {
        if (bl.length && bolgeBul(Mi, w[0], w[1]) !== pb) return;
        var cw = iz.hc(w[0], w[1]); if (cw < 0 || agacH[cw]) return;
        var yw = yolBul(iz, m, cw, agacH, donus); if (!yw) return;
        var u0 = uz[yw[yw.length - 1]]; for (var k0 = yw.length - 2; k0 >= 0; k0--) { u0 += iz.res; if (!agacH[yw[k0]]) { agacH[yw[k0]] = 1; uz[yw[k0]] = u0; } }
        yollar.push(sadelestir(iz, yw)); wpKullan.push(w);
      });
      idx.map(function (i) { return { q: s[i], i: i, d: Math.abs(s[i].x - kokQ.x) + Math.abs(s[i].y - kokQ.y) }; }).sort(function (a, b) { return a.d - b.d; }).forEach(function (o) {
        var cb = bas(o.q); if (cb < 0) return;
        if (agacH[cb]) { nUz[o.i] = uz[cb]; return; }
        var yol = yolBul(iz, m, cb, agacH, donus); if (!yol) { nUz[o.i] = taban; return; }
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
    var yatay = 0; yollar.forEach(function (p) { for (var k = 1; k < p.length; k++) yatay += Math.abs(p[k][0] - p[k - 1][0]) + Math.abs(p[k][1] - p[k - 1][1]); donusSay += Math.max(0, p.length - 2); });
    s.forEach(function (q) { var c = bas(q), p = iz.xy(c); dug.push([[q.x, q.y], p]); });
    // sorti / pano ile güzergâh ızgarası arasındaki bağlantı parçaları (duvar sembolünde ≈ 15 cm): kablo uzunluğuna eklenir
    var baglanti = 0; dug.forEach(function (d) { baglanti += Math.abs(d[0][0] - d[1][0]) + Math.abs(d[0][1] - d[1][1]); });
    var hucre = []; yollar.forEach(function (p) { for (var k = 1; k < p.length; k++) { var a = p[k - 1], b2 = p[k], nS = Math.ceil((Math.abs(b2[0] - a[0]) + Math.abs(b2[1] - a[1])) / iz.res); for (var j = 0; j <= nS; j++) { var c = iz.hc(a[0] + (b2[0] - a[0]) * j / Math.max(1, nS), a[1] + (b2[1] - a[1]) * j / Math.max(1, nS)); if (c >= 0) hucre.push(c); } } });
    var v = { yollar: yollar, dug: dug, yatay: yatay, baglanti: baglanti, uz: nUz, ek: ek, gecisler: gecisler, tavan: tavan, hucre: hucre, donus: donusSay, noktalar: wpKullan };
    ROTA_ON[onK] = { a: anah, v: v };
    return v;
  }
  function cadM() { try { return typeof module !== 'undefined' ? require('./tesisat_cad.js') : root.TuelsanCad; } catch (e) { return null; } }   // v176: manuel CAD katmanı (saf modül)
  function serbestM() { try { return typeof module !== 'undefined' ? require('./tesisat_serbest.js') : root.TuelsanSerbest; } catch (e) { return null; } }   // v184: serbest çizim (daire, yay, yazı, ölçü, tarama, blok)
  function duzenM() { try { return typeof module !== 'undefined' ? require('./tesisat_duzen.js') : root.TuelsanDuzen; } catch (e) { return null; } }
  function sy(v) { return +String(v == null ? '' : v).trim().replace(',', '.'); }   // v149: virgüllü giriş ("3,2"); önceden +"3,2" = NaN → varsayılan kullanılıyordu
  // v233: çizerek / tıklayarak elle bağlanan linyeler (linye.kitap) otomatik güzergâh hesabına girmez: elle hat eklenince öbür linyeler yerinden oynamaz
  function kitapNo(pl) { var n = {}, v = false; ((pl.cad && pl.cad.hatlar) || []).forEach(function (h) { if (h.linye && h.linye.kitap) { n[h.linye.no] = 1; v = true; } }); return v ? n : null; }
  function rotaPl(pl) { var n = kitapNo(pl); return n ? Object.assign({}, pl, { semboller: (pl.semboller || []).map(function (q) { return n[q.l] ? Object.assign({}, q, { l: undefined }) : q; }) }) : pl; }
  // otomatik hat, elle çizilmiş hattın tam üstüne geliyorsa 5 cm'lik şeritlerle yana alınır (elle çizilen oynamaz). Dönüş: kaydırılan parçalar
  function seritKaydir(pl, Mi, LL) {
    var M = [], kay = []; pl.cad.hatlar.forEach(function (h) { if (h.linye && h.linye.kitap && !h.lamba) for (var i = 1; i < h.pts.length; i++) M.push([h.pts[i - 1], h.pts[i]]); }); if (!M.length) return kay;
    var LA = LL.filter(function (l) { return !l.manuel && l.rota && l.rota.parca; }), duv = duvarlar(Mi), S = pl.semboller || [];
    var ort = function (s, k, c, u1, u2, t) { return Math.abs(s[0][k] - s[1][k]) < 0.004 && Math.abs(s[0][k] - c) < t && Math.min(u2, Math.max(s[0][1 - k], s[1][1 - k])) - Math.max(u1, Math.min(s[0][1 - k], s[1][1 - k])) > 0.05; };
    LA.forEach(function (l) { l.rota = Object.assign({}, l.rota, { parca: l.rota.parca.map(function (q) { return q.p ? Object.assign({}, q, { p: [q.p[0].slice(), q.p[1].slice()] }) : q; }) }); });
    LA.forEach(function (l) {
      var P = l.rota.parca.filter(function (q) { return q.p; }), D = P.filter(function (q) { return q.t === 'L'; });
      for (var tur = 0; tur < 12; tur++) {
        var bul = null; D.some(function (q) { return [0, 1].some(function (k) { if (Math.abs(q.p[0][k] - q.p[1][k]) > 0.004 || q._sbt) return false; var c = q.p[0][k], a = Math.min(q.p[0][1 - k], q.p[1][1 - k]), b = Math.max(q.p[0][1 - k], q.p[1][1 - k]); if (b - a < 0.05 || !M.some(function (m) { return ort(m, k, c, a, b, 0.02); })) return false; bul = { q: q, k: k, c: c, a: a, b: b }; return true; }); }); if (!bul) break;
        var k = bul.k, Z = [bul.q], ek = true; while (ek) { ek = false; D.forEach(function (q) { if (Z.indexOf(q) >= 0 || Math.abs(q.p[0][k] - bul.c) > 0.004 || Math.abs(q.p[1][k] - bul.c) > 0.004) return; var a = Math.min(q.p[0][1 - k], q.p[1][1 - k]), b = Math.max(q.p[0][1 - k], q.p[1][1 - k]); if (a <= bul.b + 0.004 && b >= bul.a - 0.004) { Z.push(q); bul.a = Math.min(bul.a, a); bul.b = Math.max(bul.b, b); ek = true; } }); }
        var uc = S.some(function (s) { return Math.abs((k ? s.y : s.x) - bul.c) < 0.004 && (k ? s.x : s.y) > bul.a - 0.01 && (k ? s.x : s.y) < bul.b + 0.01; }), yeni = null;
        if (!uc) [1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6].some(function (n) { var c = bul.c + n * 0.05, lo = Math.min(c, bul.c), hi = Math.max(c, bul.c);
          if (duv.some(function (w) { return Math.abs((k ? w[1] - w[3] : w[0] - w[2])) < 0.01 && (k ? w[1] : w[0]) > lo - 0.03 && (k ? w[1] : w[0]) < hi + 0.03 && Math.min(bul.b, Math.max(k ? w[0] : w[1], k ? w[2] : w[3])) - Math.max(bul.a, Math.min(k ? w[0] : w[1], k ? w[2] : w[3])) > 0.05; })) return false;
          if (M.some(function (m) { return ort(m, k, c, bul.a, bul.b, 0.03); }) || LA.some(function (o) { return o.rota.parca.some(function (q) { return q.p && q.t === 'L' && Z.indexOf(q) < 0 && ort(q.p, k, c, bul.a, bul.b, 0.03); }); })) return false; yeni = c; return true; });
        if (yeni == null) { Z.forEach(function (q) { q._sbt = 1; }); continue; }
        P.forEach(function (q) { q.p.forEach(function (p) { if (Math.abs(p[k] - bul.c) < 0.004 && p[1 - k] > bul.a - 0.004 && p[1 - k] < bul.b + 0.004) p[k] = yeni; }); }); kay.push({ k: k, c: bul.c, a: bul.a, b: bul.b, y: yeni });
      }
    }); return kay;
  }
  // armatürdeki lamba sayısı: girilen adet; avizede girilmemişse 2 (v203). Plan yazısı, linye gücü, metraj ve W/m² aynı sayıyı kullanır (gece 2026-12-29: yazı 2x100 W iken tabloya 100 W geçiyordu)
  // önünden başka linyeler geçen sembolün sapı nereye kadar uzar. V: önünden geçen hatların uzaklıkları, dik: () → sapla aynı doğrultudaki parçalar [yana uzaklık, baş, son].
  // gece 2026-12-30: 0,15-0,21 m önden geçen hat da gövdenin üstüne geliyordu; uzayınca başka hattın üstüne binecekse eski ölçü kalır
  // gece 2026-12-31: govde (anahtar): uzayan sapın ucundaki daire de bir hattın üstüne gelmez; gelecekse sap o hattı da geçer (yer yoksa eski ölçü kalır)
  function sapUzat(v0, V, sz, dik, govde) {
    var v = sapUzat0(v0, V, sz, dik), y = v, D, degen = function (u) { return V.filter(function (w) { return w > u + sz * 0.9 && w < u + sz * 1.6; }).sort(function (p, r) { return r - p; })[0]; }; if (!govde || v <= v0 + 1e-9) return v;
    for (var i = 0; i < 4 && degen(y) != null; i++) { y = degen(y); if (y - v0 > 0.75) return v; } if (y === v || degen(y) != null) return v; D = dik ? dik() : [];
    return D.some(function (d) { return Math.abs(d[0]) < 0.14 && Math.min(d[1], d[2]) < y + 0.35 && Math.max(d[1], d[2]) > y + 0.06; }) ? v : y;
  }
  function sapUzat0(v0, V, sz, dik) {
    var uz = function (pay) { var v = v0; V.slice().sort(function (p, r) { return p - r; }).forEach(function (w) { if (w > v + 0.01 && w < v + sz * 0.5 + pay && w - v0 < 0.6) v = w; }); return v; }, a = uz(0.05), b = uz(0.11);
    return b > a + 1e-9 && !(dik ? dik() : []).some(function (d) { return Math.abs(d[0]) < 0.14 && Math.min(d[1], d[2]) < b + 0.3 && Math.max(d[1], d[2]) > b + 0.06; }) ? b : a;
  }
  function lambaAdet(q) { var n = Math.round(+q.adet); return n >= 1 ? n : q.t === 'avize' ? 2 : 1; }
  function linyeler(pl, ayar, Mi) {
    var LL = linyeler0(pl, ayar, Mi); if (Mi && Mi.seg && pl.stil === 'proje' && kitapNo(pl) && !(ayar && ayar.hizli)) { try { LL.kay = seritKaydir(pl, Mi, LL); } catch (e) { } } return LL;
  }
  function linyeler0(pl, ayar, Mi) {
    ayar = ayar || {};
    var H = sy(ayar.H) || sy(pl.H) || 2.8, pay = (ayar.pay == null ? (pl.pay == null || pl.pay === '' ? 10 : sy(pl.pay)) : sy(ayar.pay)) / 100, panoH = 1.6, isikW = sy(pl.isikW) || 100;
    var pano = pl.pano || null, nolar = {}, rotaVar = !!(Mi && Mi.seg && Mi.seg.length && ayar.hizli !== true);
    var grupS = {};   // hız (v132): linye başına sembol listesi bir kez (önceden her linye için tüm semboller süzülüyordu); q.l === no ile aynı küme ve sıra
    (pl.semboller || []).forEach(function (q) { if (q.l) nolar[q.l] = 1; if (typeof q.l === 'number') (grupS[q.l] = grupS[q.l] || []).push(q); });
    var cadM0 = cadM(), cadVar = !!(cadM0 && pl.cad && pl.cad.hatlar && pl.cad.hatlar.length); if (cadVar) cadM0.linyeNolari(pl).forEach(function (n) { nolar[n] = 1; });   // v176: yalnız çizimle tanımlı (cihazsız) linyeler de listelenir
    if (cadVar) cadM0.senkron(pl); var plR = cadVar ? rotaPl(pl) : pl;
    var dolu = rotaVar && pl.ortusme !== false && pl.ortusme !== 'Hayır' ? new Uint8Array(izgara(Mi).N) : null, doluImza = 0;
    return Object.keys(nolar).map(Number).sort(function (a, b) { return a - b; }).map(function (no, li) {
      var s = grupS[no] || [], lt = linyeTur(pl, no, s);
      var nk = [pano ? [pano.x, pano.y] : s.length ? [s[0].x, s[0].y] : [0, 0]].concat(s.map(function (q) { return [q.x, q.y]; }));
      var cadO = cadVar ? cadM0.linyeOlcu(pl, no) : null; if (cadO && !cadO.hatSayisi) cadO = null;   // v176: bu linyenin elle çizilmiş polyline'ları varsa uzunluk onlardan
      if (cadO && lt.tur === 'bos' && cadO.hatlar.length) { var hL = pl.cad.hatlar.filter(function (h0) { return h0.linye && h0.linye.no === no; })[0]; if (hL && hL.linye.tur) { lt = { tur: hL.linye.tur, ac: hL.linye.tur === 'isik' ? 'Aydınlatma' : 'Priz', faz: hL.linye.faz }; } }
      var kn = agac(nk), der = nk.map(function () { return 0; });
      kn.forEach(function (e) { der[e[0]]++; der[e[1]]++; });
      // v138: proje çizim stilinde güzergâh tesisat_duzen.js'ten (hol demeti); bulunamazsa (pano yok) serbest güzergâh
      var rota = !cadO && rotaVar && pl.stil === 'proje' && duzenM() ? duzenM().linyeRotasi(plR, Mi, no, s) : null, yatay, uz;
      if (!rota && !cadO && rotaVar) rota = linyeRota(Mi, pl, no, li, dolu, doluImza);
      if (rota && !rota.proje && pl.rotaAlt && pl.rotaAlt[no]) { rota = Object.assign({}, altRota(Mi, pl, no, li, rota), { alternatifSecili: true }); }
      if (rota && dolu) rota.hucre.forEach(function (c) { if (!dolu[c]) { dolu[c] = 1; doluImza = (doluImza * 31 + c) % 1000000007; } });
      if (cadO) {   // v176: gerçek polyline uzunluğu (kuş uçuşu değil); cihaza uzaklık graf üzerinden. Hatta bağlanmamış cihaz için aşağıdaki dik açılı tahmin kullanılır
        yatay = cadO.yatay; uz = [0].concat(s.map(function () { return -1; }));
        var kn0 = agac(nk), kom0 = nk.map(function () { return []; }); kn0.forEach(function (e) { kom0[e[0]].push([e[1], e[2]]); kom0[e[1]].push([e[0], e[2]]); });
        var tah = nk.map(function () { return -1; }), yg0 = [0]; tah[0] = 0; while (yg0.length) { var u0 = yg0.pop(); kom0[u0].forEach(function (w0) { if (tah[w0[0]] < 0) { tah[w0[0]] = tah[u0] + w0[1]; yg0.push(w0[0]); } }); }
        s.forEach(function (q, i) { var dm = q.id != null ? cadO.uz[q.id] : null; uz[i + 1] = dm != null ? dm : Math.max(tah[i + 1], 0); });
      }
      else if (rota) { yatay = rota.yatay; uz = [0].concat(s.map(function (q, i) { return rota.uz[i] || 0; })); }
      else {
        yatay = kn.reduce(function (a, e) { return a + e[2]; }, 0);
        var kom = nk.map(function () { return []; }); kn.forEach(function (e) { kom[e[0]].push([e[1], e[2]]); kom[e[1]].push([e[0], e[2]]); });
        uz = nk.map(function () { return -1; }); var yig = [0]; uz[0] = 0;
        while (yig.length) { var u = yig.pop(); kom[u].forEach(function (w) { if (uz[w[0]] < 0) { uz[w[0]] = uz[u] + w[1]; yig.push(w[0]); } }); }
      }
      // uzunluk dökümü: yatay güzergâh + bağlantı parçaları + pano çıkışı + sorti iniş/çıkışları (ara sortide gidiş-dönüş) + kat geçişi, sonra pay
      var dPano = pano ? H - panoH : 0, dGecis = cadO ? cadO.katGecisi : (rota && rota.ek ? rota.ek : 0), dInis = 0, bag = cadO ? cadO.montaj : (rota ? rota.baglanti || 0 : 0);
      s.forEach(function (q, i) { var hh = TUR[q.t] ? TUR[q.t].h : null; if (hh == null) return; dInis += (H - hh) * (der[i + 1] > 1 ? 2 : 1); });
      var dikey = dPano + dGecis + dInis;
      var L = (yatay + bag + dikey) * (1 + pay);
      var dokum = { yatay: yatay, baglanti: bag, panoCikis: dPano, inisler: dInis, katGecisi: dGecis, pay: (yatay + bag + dikey) * pay, payOran: pay, H: H, panoH: panoH };
      if (cadO) dokum.manuel = { hatlar: cadO.hatlar.length, dallar: cadO.dallar, geometrik: cadO.yatay, panoBagli: cadO.panoBagli, bagliSembol: cadO.bagliSembol.length, bagsizSembol: s.filter(function (q) { return !(q.id != null && q.id in cadO.uz); }).length };
      // gerilim düşümü uzunluğu: panodan güzergâh üzerinde en uzak sortiye (yatay yol + pano çıkışı + o sortinin inişi)
      var Lu = 0; s.forEach(function (q, i) { var hh = TUR[q.t] ? TUR[q.t].h : null; Lu = Math.max(Lu, (uz[i + 1] || 0) + (hh == null ? 0 : H - hh)); });
      Lu = (Lu + (pano ? H - panoH : 0) + (cadO ? dGecis + bag : 0)) * (1 + pay);
      var say = { priz: 0, isik: 0, anahtar: 0, cihaz: 0, priz3: 0 }; s.forEach(function (q) { var g = TUR[q.t] ? TUR[q.t].g : ''; if (g in say) say[g]++; });
      var sorti = lt.tur === 'isik' ? say.isik : lt.tur === 'cihaz' ? 1 : say.priz + say.priz3;
      var guc = lt.tur === 'isik' ? s.reduce(function (a, q) { return a + (TUR[q.t] && TUR[q.t].g === 'isik' ? (+q.W > 0 ? +q.W : isikW) * lambaAdet(q) : 0)   /* v145: avize adedi (q.adet) */; }, 0) : lt.tur === 'cihaz' ? (lt.w || '') : '';
      var uy = [];
      if (lt.tur === 'priz' && say.priz > 7) uy.push('Priz linyesinde en fazla 7 priz olmalı (' + say.priz + ')');
      if (lt.tur === 'isik' && say.isik > 9) uy.push('Aydınlatma linyesinde ' + say.isik + ' sorti var (önerilen ≤ 9)');
      if (lt.tur === 'cihaz' && s.length > 1) uy.push('Cihaz linyesinde tek cihaz olmalı');
      if (lt.tur === 'isik' && say.isik && !say.anahtar) uy.push('Anahtar yerleştirilmemiş');
      if (cadO && dokum.manuel.bagsizSembol) uy.push(dokum.manuel.bagsizSembol + ' sembol çizilen hatta bağlı değil: gerilim düşümü boyu bunlar için tahmini (dik açılı)');
      if (cadO && !cadO.panoBagli) uy.push('Çizilen hat panoya bağlı değil: uzunluk hattın ilk noktasından alındı');
      return { manuel: !!cadO, paralel: cadO ? cadO.paralel : 1, no: no, tur: lt.tur, ac: lt.ac, egri: lt.egri || '', faz: lt.faz || '', say: say, sorti: sorti, guc: guc, yatay: yatay, dikey: dikey, L: L, Lu: Lu, dokum: dokum, kenar: kn, nok: nk, rota: rota, renk: renk(no), uyari: uy };
    });
  }
  // alternatif güzergâh: birincil güzergâhın hücreleri (ve komşuları) pahalılaştırılıp yeniden çözülür. Deterministik: kullanıcı
  // alternatifi seçerse planda yalnız pl.rotaAlt[no] = 1 saklanır ve her açılışta aynı güzergâh yeniden üretilir.
  function altRota(Mi, pl, no, li, birincil) {
    var iz = izgara(Mi), ceza = new Float32Array(iz.N), nx = iz.nx;
    birincil.hucre.forEach(function (c) { ceza[c] = 3; var i = c % nx; [i > 0 ? c - 1 : -1, i < nx - 1 ? c + 1 : -1, c - nx, c + nx].forEach(function (k) { if (k >= 0 && k < iz.N) ceza[k] = Math.max(ceza[k], 1.5); }); });
    var a = linyeRota(Mi, pl, no, li, null, 0, { alternatif: true, ceza: ceza, imza: birincil.hucre.length + ':' + birincil.yatay.toFixed(3) });
    var set = {}, esit = 0; birincil.hucre.forEach(function (c) { set[c] = 1; }); a.hucre.forEach(function (c) { if (set[c]) esit++; });
    a.ortak = a.hucre.length ? esit / a.hucre.length : 1; a.birincilYatay = birincil.yatay; a.birincilDonus = birincil.donus;
    return a;
  }
  function linyeAlternatif(pl, Mi, no) {
    var L = linyeler(pl, {}, Mi), l = L.filter(function (x) { return x.no === no; })[0]; if (!l || !l.rota) return null;
    if (l.rota.alternatifSecili) return { secili: true, yatay: l.rota.yatay, mevcut: l.rota.birincilYatay };
    var a = altRota(Mi, pl, no, L.indexOf(l), l.rota);
    return { rota: a, yatay: a.yatay, mevcut: l.rota.yatay, fark: a.yatay - l.rota.yatay, ortak: a.ortak, donus: a.donus, mevcutDonus: l.rota.donus };
  }
  function hatlar(pl, ayar, Mi) {
    return linyeler(pl, ayar, Mi).filter(function (l) { return l.tur !== 'bos'; }).map(function (l) {
      return { aciklama: l.ac, adet: String(l.sorti), guc: l.guc === '' ? '' : String(l.guc), sigorta: '', egri: l.egri, mesafe: String(Math.ceil(l.Lu)), faz: l.faz, _plan: true, planLinye: l.no };
    });
  }

  // ---------------------------------------------------------------- METRAJ (v146): bir planın miktarları. Yeni hesap yok: uzunluklar linyeler() ve
  // zayifHatlar() sonucundan, adetler sembollerden. opt.kesit(l): yükleme tablosundaki linye kesiti {kesit:'2,5', rst:bool} (yoksa varsayılan),
  // opt.zKablo: zayıf akım kablo adları. Dönüş: [{grup, tanim, birim:'m'|'adet', n, not}] (uzunluklar m, yukarı yuvarlanmış).
  function metraj(pl, Mi, opt) {
    opt = opt || {}; var G = {}, sira = [], s = pl.semboller || [], isikW = sy(pl.isikW) || 100;
    var ek = function (grup, tanim, birim, n, not) { if (!(n > 0)) return; var k = grup + '|' + tanim + '|' + birim; if (!G[k]) { G[k] = { grup: grup, tanim: tanim, birim: birim, n: 0, not: not || '' }; sira.push(k); } G[k].n += n; };
    var L = linyeler(pl, {}, Mi).filter(function (l) { return l.tur !== 'bos'; }), vars = 0;
    L.forEach(function (l) {
      var k = opt.kesit ? opt.kesit(l) : null; if (!k || !k.kesit) { vars++; k = { kesit: l.tur === 'isik' ? '1,5' : '2,5', rst: l.tur === 'priz3' || l.faz === 'RST', varsayilan: true }; }
      var ks = (k.rst ? '5x' : '3x') + String(k.kesit).replace('.', ','), m = (+l.L || 0) * (l.paralel || 1);   // v176: manuel linyede paralel kablo adedi
      ek('Kablo', 'Linye kablosu ' + ks + ' mm²', 'm', m, 'linye toplam boyu (yatay + iniş / çıkış + pay)');
      // v147: çap, şemadaki "NV iletkenleri için gerekli en küçük boru iç çapları" tablosundan (sıva altı); 5 iletken tabloda yok
      var cap = opt.boruCap ? opt.boruCap(k.kesit, k.rst ? 5 : 3, true) : null;
      if (cap) ek('Boru', 'Boru Ø' + cap + ' mm (sıva altı)', 'm', m, 'linye boyu kadar; çap boru çapı tablosundan, her linye ayrı boruda');
      else ek('Boru', 'Boru, ' + ks + ' mm² linye için', 'm', m, opt.boruCap ? 'linye boyu kadar; ' + (k.rst ? 5 : 3) + ' iletken boru çapı tablosunda yok, çapı seçin' : 'linye boyu kadar; çap projeye göre');
    });
    var Z = zayifHatlar(pl, Mi, { kablo: opt.zKablo || {} });
    Z.forEach(function (z) { ek('Zayıf akım kablosu', z.kablo + ' (' + z.ad + ')', 'm', +z.L || 0, z.topo === 'yildiz' ? 'her cihaza ayrı kablo' : 'hat');
      ek('Boru', 'Boru, zayıf akım (' + z.ad + ')', 'm', +z.L || 0, (z.topo === 'yildiz' ? 'her kabloya ayrı boru, ' : '') + 'kablo boyu kadar; çap projeye göre'); });   // v147
    var arm = {}, kasa = 0;
    s.forEach(function (q) {
      var T0 = TUR[q.t]; if (!T0) return;
      if (T0.g === 'isik') { var W = +q.W > 0 ? +q.W : isikW, n = lambaAdet(q), ad = n > 1 ? 'Avize ' + n + '×' + W + ' W' : T0.ad + ' ' + W + ' W' + (+q.W > 0 ? '' : ' (plandaki varsayılan güç)'); ek('Armatür', ad, 'adet', 1); return; }
      if (T0.g === 'priz' || T0.g === 'priz3' || T0.g === 'anahtar') { ek('Priz ve anahtar', T0.ad, 'adet', 1); kasa++; return; }
      if (T0.g === 'cihaz') { ek('Cihaz çıkışı', T0.ad + ' bağlantı çıkışı', 'adet', 1); kasa++; return; }
    });
    ek('Kutu', 'Sıva altı kasa (priz, anahtar, cihaz çıkışı)', 'adet', kasa);
    ek('Kutu', 'Buat (armatür bağlantısı)', 'adet', (pl.buatlar || []).length);
    var out = sira.map(function (k) { var r = G[k]; if (r.birim === 'm') r.n = Math.ceil(r.n - 1e-9); return r; });
    out.varsayilanKesit = vars; out.linye = L.length;
    return out;
  }

  // ---------------------------------------------------------------- DENETİM (v152): tesisat planı kontrol listesi. Yeni hesap yok: linyeler(), odalar(),
  // zayifHatlar() ve topoloji sonuçları okunur. Her madde: { kod, grup, ad, seviye: KRİTİK | UYARI | BİLGİ | UYGUN, deger, aciklama, kaynak, tur: mevzuat | uygulama | tutarlılık }.
  // opt: { sorti: {priz, aydinlatma}, kaynakSorti, minIsikLinye, kaynakIsikLinye, konut: bool, aktarimFark: [metin], hesapliOda: function (oda) → bool, wm2, kaynakWm2 }
  function denetim(pl, Mi, opt) {
    opt = opt || {}; var out = [], s = pl.semboller || [], g = function (q) { return (TUR[q.t] || {}).g || ''; };
    var ek = function (kod, grup, ad, seviye, deger, aciklama, kaynak, tur) { out.push({ kod: kod, grup: grup, ad: ad, seviye: seviye, deger: deger, aciklama: aciklama || '', kaynak: kaynak || '', tur: tur || 'tutarlılık' }); return out[out.length - 1]; }, yerE = function (r, L) { if (L.length) r.yer = L.map(function (o) { return { ad: o.isim, x: o.ic[0], y: o.ic[1] }; }); };   // yer: satırdan gidilecek odalar
    var kuv = s.filter(function (q) { var x = g(q); return x && x !== 'zayif'; });
    if (!kuv.length && !s.length) { ek('plan.bos', 'PLAN', 'Planda sembol', 'BİLGİ', 'yok', 'Planda henüz sembol yok.'); return out; }
    ek('plan.pano', 'PLAN', 'Pano yerleştirildi', kuv.length && !pl.pano ? 'KRİTİK' : 'UYGUN', pl.pano ? 'var' : 'yok', kuv.length && !pl.pano ? 'Linye boyları ve güzergâh panodan hesaplanır.' : '');
    var bos = kuv.filter(function (q) { return typeof q.l !== 'number'; });
    ek('plan.linyesiz', 'LİNYE', 'Her sembol bir linyede', bos.length ? 'UYARI' : 'UYGUN', bos.length ? bos.length + ' sembol linyesiz' : 'tamam', bos.length ? 'Linyesi olmayan sembol yükleme tablosuna ve hesaba girmez ("Linyele", "Hat çiz" ya da "Otomatik linyele" ile atanır).' : '');
    var L = linyeler(pl, {}, Mi).filter(function (l) { return l.tur !== 'bos'; }), sp = (opt.sorti && opt.sorti.priz) || 7, si = (opt.sorti && opt.sorti.aydinlatma) || 9, ks = opt.kaynakSorti || 'Elektrik İç Tesisleri Yönetmeliği md. 52 d/xiii';
    var pFaz = L.filter(function (l) { return l.tur === 'priz' && l.say.priz > sp; }), iFaz = L.filter(function (l) { return l.tur === 'isik' && l.say.isik > si; });
    ek('linye.priz', 'LİNYE', 'Priz linyesinde en çok ' + sp + ' priz', pFaz.length ? 'KRİTİK' : 'UYGUN', pFaz.length ? pFaz.map(function (l) { return 'L' + l.no + ': ' + l.say.priz; }).join(', ') : 'tamam', '', ks, 'mevzuat');
    ek('linye.isik', 'LİNYE', 'Aydınlatma linyesinde en çok ' + si + ' sorti', iFaz.length ? 'UYARI' : 'UYGUN', iFaz.length ? iFaz.map(function (l) { return 'L' + l.no + ': ' + l.say.isik; }).join(', ') : 'tamam', '', ks, 'mevzuat');
    var isikL = L.filter(function (l) { return l.tur === 'isik'; }).length, mn = opt.minIsikLinye || 2;
    if (opt.konut) ek('konut.isikLinye', 'LİNYE', 'Konutta en az ' + mn + ' aydınlatma linyesi', !isikL ? 'BİLGİ' : isikL >= mn ? 'UYGUN' : 'UYARI', isikL + ' linye', !isikL ? 'Planda aydınlatma yok.' : '', opt.kaynakIsikLinye || 'Elektrik İç Tesisleri Yönetmeliği md. 52 d/xi', 'mevzuat');
    var anahsiz = L.filter(function (l) { return l.tur === 'isik' && l.say.isik && !l.say.anahtar; });
    ek('linye.anahtar', 'LİNYE', 'Aydınlatma linyelerinde anahtar', anahsiz.length ? 'UYARI' : 'UYGUN', anahsiz.length ? anahsiz.map(function (l) { return 'L' + l.no; }).join(', ') + ' anahtarsız' : 'tamam', anahsiz.length ? '"Buat ve anahtarları yerleştir" ile eklenebilir.' : '');
    var cokCihaz = L.filter(function (l) { return l.tur === 'cihaz' && s.filter(function (q) { return q.l === l.no; }).length > 1; });
    ek('linye.cihaz', 'LİNYE', 'Cihaz linyesinde tek cihaz', cokCihaz.length ? 'UYARI' : 'UYGUN', cokCihaz.length ? cokCihaz.map(function (l) { return 'L' + l.no; }).join(', ') : 'tamam', '', '', 'uygulama');
    if (opt.aktarimFark) ek('plan.aktarim', 'AKTARIM', 'Plan linyeleri yükleme tablosuyla aynı', opt.aktarimFark.length ? 'UYARI' : 'UYGUN', opt.aktarimFark.length ? opt.aktarimFark.length + ' fark' : 'tamam', opt.aktarimFark.slice(0, 6).join('; ') + (opt.aktarimFark.length > 6 ? '…' : ''));
    var O = Mi ? odalar(Mi) : [], Dz = duzenM();
    // v217: adı çizimde yazan ama kapalı oda olarak bulunamayan mahaller
    var kayip = Mi ? kayipOdalar(Mi) : []; if (O.length || kayip.length) ek('oda.kayip', 'ODA', 'Çizimdeki her oda tanındı', kayip.length ? 'UYARI' : 'UYGUN', kayip.length ? kayip.length + ' oda bulunamadı' : 'tamam', kayip.length ? kayip.map(function (y) { return String(y.s).trim(); }).slice(0, 8).join(', ') + ': bu odaların kapısı, anahtarı ve hatları yanlış çıkar. "Oda sınırı" aracıyla açık kalan yeri kapatın.' : '', '', 'uygulama');
    if (O.length && Dz) {
      var odaS = {}; s.forEach(function (q) { var o = Dz.sortiOda(Mi, q); if (o >= 0) (odaS[o] = odaS[o] || []).push(q); });
      var islak = function (o) { return Dz.islakMi(o.isim); }, kuru = O.filter(function (o) { return o.A >= 2.5 && !/balkon|teras|merdiven|asans|şaft|saft/i.test(o.isim); });
      var isiksiz = kuru.filter(function (o) { return !(odaS[o.i] || []).some(function (q) { return g(q) === 'isik'; }); });
      ek('oda.isik', 'ODA', 'Her odada aydınlatma', isiksiz.length ? 'BİLGİ' : 'UYGUN', isiksiz.length ? isiksiz.length + ' oda' : 'tamam', isiksiz.map(function (o) { return o.isim; }).slice(0, 8).join(', '), '', 'uygulama');
      var prizsiz = kuru.filter(function (o) { return !islak(o) && !/hol|antre|koridor|giriş|giris|wc|kiler/i.test(o.isim) && !(odaS[o.i] || []).some(function (q) { var x = g(q); return x === 'priz' || x === 'priz3'; }); });
      ek('oda.priz', 'ODA', 'Yaşam odalarında priz', prizsiz.length ? 'BİLGİ' : 'UYGUN', prizsiz.length ? prizsiz.length + ' oda' : 'tamam', prizsiz.map(function (o) { return o.isim; }).slice(0, 8).join(', '), '', 'uygulama');
      var isPriz = []; O.filter(islak).forEach(function (o) { (odaS[o.i] || []).forEach(function (q) { if (q.t === 'priz') isPriz.push(o.isim); }); });
      ek('islak.priz', 'ODA', 'Islak hacimde etanj priz', isPriz.length ? 'UYARI' : 'UYGUN', isPriz.length ? isPriz.length + ' normal priz' : 'tamam', isPriz.length ? 'Islak hacimde: ' + isPriz.filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ') + '. Priz türünü "Etanj priz" yapın.' : '', '', 'uygulama');
      // v203: MEGEP Elektrik Tesisat Projeleri kuralları (yalnız konut)
      if (opt.konut) {
        var kt = function (s1) { return 'MEGEP Elektrik Tesisat Projeleri s. ' + s1; }, re = function (o, x) { return x.test(kucuk(o.isim)); }, ic = function (o) { return odaS[o.i] || []; };
        var buyuk = kuru.filter(function (o) { return o.A > 20 && !re(o, /antre|koridor|hol/); }).filter(function (o) { return ic(o).filter(function (q) { return g(q) === 'isik'; }).length < 2; });
        yerE(ek('kitap.lamba20', 'ODA', '20 m² üstü odada en az 2 lamba', buyuk.length ? 'UYARI' : 'UYGUN', buyuk.length ? buyuk.length + ' oda' : 'tamam', buyuk.map(function (o) { return o.isim + ' (' + Math.round(o.A) + ' m²)'; }).join(', '), kt('46'), 'uygulama'), buyuk);
        var ttO = [], tt = O.filter(function (o) { return Dz.telTvOda(o); }).map(function (o) { var v = ic(o).map(function (q) { return q.t; }), e = []; if (v.indexOf('tel') < 0 && v.indexOf('data') < 0) e.push('telefon'); if (v.indexOf('tv') < 0) e.push('TV'); if (e.length) ttO.push(o); return e.length ? o.isim + ': ' + e.join(' ve ') : ''; }).filter(Boolean);
        yerE(ek('kitap.telTv', 'ODA', 'Her odada TV ve telefon prizi', tt.length ? 'UYARI' : 'UYGUN', tt.length ? tt.length + ' oda eksik' : 'tamam', tt.join(', '), kt('47'), 'uygulama'), ttO);
        var baglar = function (o) { var gor = {}; ic(o).forEach(function (q) { if (g(q) === 'cihaz' && typeof q.l === 'number' && s.filter(function (w) { return w.l === q.l; }).length === 1) gor[q.l] = 1; if ((g(q) === 'priz' || g(q) === 'priz3') && typeof q.l === 'number' && s.filter(function (w) { return w.l === q.l; }).length === 1) gor[q.l] = 1; }); return Object.keys(gor).length; };
        var mz = O.filter(function (o) { return re(o, /mutfak/); }), mE = mz.filter(function (o) { return baglar(o) < 3; }); if (mz.length) ek('kitap.mutfak3', 'LİNYE', 'Mutfakta en az 3 bağımsız priz linyesi', mE.length ? 'UYARI' : 'UYGUN', mE.length ? mE.map(baglar).join(', ') + ' linye' : 'tamam', mE.length ? 'Bulaşık makinesi, fırın ve su ısıtıcısı için ayrı ayrı linye gerekir.' : '', kt('39'), 'uygulama');
        var bz = O.filter(function (o) { return re(o, /banyo|du[sş]/); }), bT = bz.reduce(function (t, o) { return Math.max(t, baglar(o)); }, 0); if (bz.length) ek('kitap.banyo2', 'LİNYE', 'Banyoda en az 2 bağımsız priz linyesi', bT < 2 ? 'UYARI' : 'UYGUN', bT + ' linye', bT < 2 ? 'Çamaşır makinesi ve elektrikli şofben / termosifon için ayrı ayrı linye gerekir. Bu cihazlar başka yerdeyse uyarı geçerli değildir.' : '', kt('39'), 'uygulama');
        var lzO = [], lz = O.filter(function (o) { return re(o, /banyo|lavabo/); }).map(function (o) { var v = ic(o), e = [], an9 = v.filter(function (q) { return g(q) === 'anahtar'; }), pz9 = v.filter(function (q) { return g(q) === 'priz'; }); if (!v.some(function (q) { return q.t === 'aplik'; })) e.push('ayna lambası (aplik)'); if (!pz9.some(function (p) { return an9.some(function (a) { return Math.hypot(a.x - p.x, a.y - p.y) <= 1; }); })) e.push('anahtar yanında priz'); if (e.length) lzO.push(o); return e.length ? o.isim + ': ' + e.join(', ') : ''; }).filter(Boolean);
        yerE(ek('kitap.lavabo', 'ODA', 'Lavaboda ayna lambası ve anahtar yanında priz', lz.length ? 'UYARI' : 'UYGUN', lz.length ? lz.length + ' yer eksik' : 'tamam', lz.join(' | '), kt('44'), 'uygulama'), lzO);
      }
      if (opt.hesapliOda) {
        var wm2 = opt.wm2 || 12, az = O.filter(function (o) { return o.A >= 2.5 && !opt.hesapliOda(o); }).filter(function (o) { var W = (odaS[o.i] || []).reduce(function (a, q) { return a + (g(q) === 'isik' ? (+q.W > 0 ? +q.W : (sy(pl.isikW) || 100)) * lambaAdet(q) : 0); }, 0); return W > 0 && W / o.A < wm2; });
        ek('oda.wm2', 'ODA', 'Hesap yapılmayan odada en az ' + wm2 + ' W/m²', az.length ? 'UYARI' : 'UYGUN', az.length ? az.length + ' oda' : 'tamam', az.map(function (o) { return o.isim; }).slice(0, 8).join(', '), opt.kaynakWm2 || 'Elektrik İç Tesisleri Yönetmeliği md. 52 d/xi', 'mevzuat');
      }
    }
    // v153: diğer katlara geçiş şafttan mı (elle işaretlenmemiş ve şaft yoksa pano izdüşümünden geçer)
    if (Mi && pl.pano) { var blG = bolgeler(Mi), pbG = bolgeBul(Mi, pl.pano.x, pl.pano.y), gec = []; blG.forEach(function (b, bi) { if (bi === pbG || !s.some(function (q) { return bolgeBul(Mi, q.x, q.y) === bi; })) return; var gn = gecisNoktasi(pl, Mi, bi); if (gn) gec.push({ ad: b.ad, gn: gn }); });
      if (gec.length) { var sz = gec.filter(function (q) { return !q.gn.elle && !q.gn.saft; }); ek('kat.gecis', 'KAT GEÇİŞİ', 'Diğer katlara geçiş şafttan ya da elle işaretli', sz.length ? 'BİLGİ' : 'UYGUN', sz.length ? sz.map(function (q) { return q.ad; }).join(', ') : gec.map(function (q) { return q.gn.elle ? 'elle' : 'şaft' + (q.gn.saftTur ? ' (' + q.gn.saftTur + ')' : ''); }).join(', '), sz.length ? 'Şaft tanınmadı: düşey hat panonun izdüşümünden geçiyor. Mimaride elektrik şaftını yazıyla işaretleyin ya da "Kat geçişi" aracıyla yerini gösterin.' : '', '', 'uygulama'); } }
    var Z = zayifHatlar(pl, Mi, {}), zuy = []; Z.forEach(function (z) { (z.uyari || []).forEach(function (u) { zuy.push(z.ad + ': ' + u); }); });
    if (s.some(function (q) { return g(q) === 'zayif'; })) ek('zayif.kok', 'ZAYIF AKIM', 'Zayıf akım cihazları kutusuna bağlı', zuy.length ? 'UYARI' : 'UYGUN', zuy.length ? zuy.length + ' uyarı' : 'tamam', zuy.slice(0, 4).join('; '));
    var uy = []; L.forEach(function (l) { (l.uyari || []).forEach(function (u) { if (!/en fazla 7 priz|sorti var \(önerilen|tek cihaz olmalı|Anahtar yerleştirilmemiş/.test(u)) uy.push('L' + l.no + ': ' + u); }); });
    if (pl.stil === 'proje' && Dz && Mi && pl.pano) { try { (Dz.topoloji(pl, Mi).uyari || []).forEach(function (u) { uy.push(typeof u === 'string' ? u : (u.mesaj || JSON.stringify(u))); }); } catch (e) { } }
    ek('guzergah', 'GÜZERGÂH', 'Güzergâh uyarısı yok', uy.length ? 'UYARI' : 'UYGUN', uy.length ? uy.length + ' uyarı' : 'tamam', uy.slice(0, 5).join('; '));
    if (pl.cad && pl.cad.hatlar && pl.cad.hatlar.length && cadM()) cadM().kontrol(pl, TUR).forEach(function (r) { ek(r.kod, 'ÇİZİM BAĞLANTISI', r.ad, r.seviye, r.deger, r.aciklama, 'Manuel linye çizimi (tesisat_cad.js)', 'tutarlılık'); });   // v176
    return out;
  }

  // ---------------------------------------------------------------- ODALAR: duvarlar + kapalı açıklıklarla sınırlanan alanlar
  // ızgarada duvar çizgileri (1 hücre genişletilmiş) ve kapı / pencere / boşluk çizgileri engel; dış alan (kenara değen bölge) atılır.
  // Alan = iç hücreler + sınır kenarlarında duvar yüzüne kadar kalan pay. a, b: aynı alan ve çevreye sahip eşdeğer dikdörtgen.
  // v217: holü bölen sahte geçiş. Karşılıklı iki bölme duvarının (ya da kolonun) arasındaki aralık, holün iki yan duvarına tam oturuyorsa (sövesi yok)
  // açıklık değil, holün kendisidir. Kanadı, camı, kodu olan ve kullanıcının türünü seçtiği açıklıklar sayılmaz.
  function holGecisi(Mi, b, P) {
    if (b.guven || b.elle || b.tip !== 'bosluk' || b.w < 0.9) return false;
    var ux = Math.cos(b.a), uy = Math.sin(b.a), dS = null;
    // gece 2027-01-02: bölmenin hemen yanında kapı varsa holün yan duvarı orada 60 cm'den kısadır; duvar yüzünün kendisine bakılır. Aralığın kendi sövesi (boyu duvar kalınlığı kadar) sayılmaz
    var yuzVar = function (g) { dS = dS || duvarTam(Mi); var yt = Math.min(b.t, 0.25) / 2; return dS.some(function (d) { var vx = (d[2] - d[0]) / d[4], vy = (d[3] - d[1]) / d[4]; if (Math.abs(vx * ux + vy * uy) > 0.1) return false; var t = ux * d[0] + uy * d[1], o1 = -uy * d[0] + ux * d[1] - b.o, o2 = -uy * d[2] + ux * d[3] - b.o, lo = Math.min(o1, o2), hi = Math.max(o1, o2), dis = g === b.g1 ? g - t : t - g; return dis > -0.02 && dis < 0.36 && lo < yt + 0.05 && hi > -yt - 0.05 && (hi > yt + 0.045 || lo < -yt - 0.045); }); };
    return [b.g1, b.g2].every(function (g, gi) { return yuzVar(g) || P.some(function (p) { if (Math.abs(Math.cos(p.a - b.a)) > 0.1 || p.s2 - p.s1 < 0.6) return false;
      var px = Math.cos(p.a), py = Math.sin(p.a), t = ux * (-py * p.o) + uy * (px * p.o), s = px * (-uy * b.o) + py * (ux * b.o);   // t: dik duvarın boşluk doğrultusundaki yeri; s: boşluk ekseninin dik duvar boyunca yeri
      return Math.abs(t - g) < p.t / 2 + 0.16 /* v227: oda duvarı koridor duvarının yakın yüzünde de bitmiş olabilir */ && s > p.s1 - 0.3 && s < p.s2 + 0.3; }); });
  }
  function odalar(Mi) {
    if (!Mi || !Mi.seg || !Mi.seg.length) return [];
    if (Mi._oda) return Mi._oda;
    if (!Mi._odaDene && (Mi._duvIdx || Mi.an)) {   // v217: önce bütün açıklıklar kapalı; sonra holü bölen sahte geçişler açılır (iki yanında ayrı oda adı yoksa)
      var an0 = Mi.an, ac0 = Mi._aciklik || (an0 && an0.bosluk) || [], hg = an0 ? ac0.filter(function (b) { return holGecisi(Mi, b, an0.parcalar || []); }) : [];
      var gizle = function (k, v) { try { Object.defineProperty(Mi, k, { value: v, enumerable: false, configurable: true, writable: true }); } catch (e) { } };
      var o1, Z1; gizle('_odaDene', true); o1 = odalar(Mi); Z1 = Mi._odaIz; var HOLR = /\bhol\b|antre|koridor/;
      if (hg.length || (Mi._gecis || []).length) {
        var yan = function (b, s) { for (var k = 0; k < 3; k++) { var d = b.t / 2 + 0.2 + k * 0.15, x = b.x - Math.sin(b.a) * d * s, y = b.y + Math.cos(b.a) * d * s, e = Z1.et[Math.floor((y - Z1.oy) / Z1.res) * Z1.nx + Math.floor((x - Z1.ox) / Z1.res)]; if (e >= 0) return o1.filter(function (o) { return o.i === e; })[0] || null; } return null; };
        // aralığın iki yanında da hacmin eni aralık kadar olmalı: bir yanı genişse (salona, işyerine açılan geçiş) gerçek bir geçiştir
        var en217 = function (b, s) { var ux = Math.cos(b.a), uy = Math.sin(b.a), d = b.t / 2 + 0.45, x0 = b.x - uy * d * s, y0 = b.y + ux * d * s, et0 = function (k) { return Z1.et[Math.floor((y0 + uy * k - Z1.oy) / Z1.res) * Z1.nx + Math.floor((x0 + ux * k - Z1.ox) / Z1.res)]; }, e = et0(0), t = 0; if (!(e >= 0)) return 9; [1, -1].forEach(function (g) { for (var k = 0.05; k < 3 && et0(k * g) === e; k += 0.05) t += 0.05; }); return t; };
        hg = hg.filter(function (b) { return en217(b, 1) < b.w + 0.3 && en217(b, -1) < b.w + 0.3; });
        // küçük birleşmeden başlanır; birleşen grupta en çok bir oda adı kalabilir (KORİDOR, salona katılmaz)
        var gr = {}, bas = function (o) { while (gr[o.i] && gr[o.i].ust) o = gr[o.i].ust; return gr[o.i] = gr[o.i] || { o: o, ad: o.ad, A: o.A }; }, at = [], Q = hg.map(function (b) { return { b: b, A: yan(b, 1), C: yan(b, -1) }; }).concat((Mi._gecis || []).map(function (b) { return { b: b, A: yan(b, 1), C: yan(b, -1), g: true }; })).filter(function (q) { return q.A && q.C && q.A !== q.C && (!q.g || (!q.A.ad && HOLR.test(kucuk(q.C.ad))) || (!q.C.ad && HOLR.test(kucuk(q.A.ad)))); });   // duvar ucundan karşıya tahmin edilen geçiş: yalnız adsız parça ile hol arasındaysa holün devamıdır
        while (Q.length) { Q.sort(function (p, q) { return bas(p.A).A + bas(p.C).A - bas(q.A).A - bas(q.C).A; }); var q0 = Q.shift(), gA = bas(q0.A), gC = bas(q0.C); if (gA === gC) { at.push(q0.b); continue; } if (gA.ad && gC.ad && gA.ad !== gC.ad) continue; gA.ad = gA.ad || gC.ad; gA.A += gC.A; gC.ust = gA.o; at.push(q0.b); }
        if (at.length) { delete Mi._oda; gizle('_odaAtla', at); o1 = odalar(Mi); } }
      delete Mi._odaDene; return o1;
    }
    if (!Mi._duvIdx && !Mi.an) {   // temizlik ayarı olmayan (eski) plan: duvar ve açıklık tanıma geçici görünümde yapılır
      var T = temizle(Mi, { mod: 'yok' }), o0 = odalar(T);
      try { Object.defineProperty(Mi, '_oda', { value: o0, enumerable: false, configurable: true }); Object.defineProperty(Mi, '_odaIz', { value: T._odaIz, enumerable: false, configurable: true }); } catch (e) { }
      return o0;
    }
    var res = Math.max(0.05, Math.sqrt((Mi.W + 1) * (Mi.H + 1) / 160000)), nx = Math.ceil((Mi.W + 1) / res) + 2, ny = Math.ceil((Mi.H + 1) / res) + 2, N = nx * ny, ox = -0.5, oy = -0.5;
    var eng = new Uint8Array(N), hc = function (x, y) { var i = Math.floor((x - ox) / res), j = Math.floor((y - oy) / res); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i; };
    var ciz = function (x1, y1, x2, y2) { var n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / (res * 0.4)) + 1; for (var k = 0; k <= n; k++) { var c = hc(x1 + (x2 - x1) * k / n, y1 + (y2 - y1) * k / n); if (c >= 0) eng[c] = 1; } };
    duvarTam(Mi).forEach(function (w) { ciz(w[0], w[1], w[2], w[3]); });
    var an = Mi.an || null;
    // gece 2027-01-02: pencere katmanındaki çizgi odayı her zaman kapatır. Duvardan duvara pencerede (yanında duvar parçası yok) açıklık tanınmıyor, oda dışarı açılıp kayboluyordu
    if (an && an.katmanlar) { var pnc = an.katmanlar.map(function (k) { return k.kat === 'pencere'; }); var acP = Mi._aciklik || an.bosluk || [], tanili = function (x, y) { return acP.some(function (b) { return Math.hypot(b.x - x, b.y - y) < b.w / 2 + 0.05; }); }; if (pnc.some(Boolean)) for (var ps = 0; ps < Mi.seg.length; ps += 5) if (pnc[Mi.seg[ps + 4]] && Math.hypot(Mi.seg[ps + 2] - Mi.seg[ps], Mi.seg[ps + 3] - Mi.seg[ps + 1]) >= 0.4 && !tanili((Mi.seg[ps] + Mi.seg[ps + 2]) / 2, (Mi.seg[ps + 1] + Mi.seg[ps + 3]) / 2)) ciz(Mi.seg[ps], Mi.seg[ps + 1], Mi.seg[ps + 2], Mi.seg[ps + 3]); }
    (Mi._aciklik || (an && an.bosluk) || []).forEach(function (b) { if (Mi._odaAtla && Mi._odaAtla.indexOf(b) >= 0) return; var ux = Math.cos(b.a), uy = Math.sin(b.a), r = b.w / 2 + 0.05; [-b.t / 2, 0, b.t / 2].forEach(function (o) { ciz(b.x - ux * r - uy * o, b.y - uy * r + ux * o, b.x + ux * r - uy * o, b.y + uy * r + ux * o); }); });
    // duvar ucundan karşıdaki dik duvara kadar 0,6–1,3 m'lik geçişler (kapısız oda girişi): oda ayrımı için kapatılır
    var dS = duvarTam(Mi), dDuz = [], dIz, uclar = [], atla = function (x, y) { return (Mi._odaAtla || []).some(function (b) { return Math.hypot(b.x - x, b.y - y) < 0.35; }); };
    dS.forEach(function (d) { dDuz.push(d[0], d[1], d[2], d[3]); });
    dIz = cizgiIzgara(dDuz, dS.length, 1, 0.01);   // hız (v132): yalnız ışının (≤ 1,3 m) değdiği hücrelerdeki duvarlar; en yakın kesişim aynı
    ((an && an.parcalar) || []).forEach(function (w) {
      if (w.s2 - w.s1 < Math.max(w.t, 0.3)) return;   // v203: boyu kalınlığından kısa parça duvarın ucu değil (iki pencere arası dolu kısım): balkon korkuluğuna kapı sanılıyordu
      var ux = Math.cos(w.a), uy = Math.sin(w.a);
      [[w.s2, 1], [w.s1, -1]].forEach(function (u0) {
        var t0 = u0[0], yon = u0[1], px = ux * t0 - uy * w.o, py = uy * t0 + ux * w.o, enD = 1e9, qx = px + ux * yon * 1.35, qy = py + uy * yon * 1.35;
        dIz.kutuda(Math.min(px, qx), Math.min(py, qy), Math.max(px, qx), Math.max(py, qy)).forEach(function (di) { var d = dS[di];   // ışın: (px,py) + yon·u·t, t ∈ (0.05, 1.3]; dik duvar parçasıyla kesişim
          var dx = d[2] - d[0], dy = d[3] - d[1], rx = ux * yon, ry = uy * yon, den = rx * dy - ry * dx; if (Math.abs(den) < 1e-9) return;
          var ex = d[0] - px, ey = d[1] - py, t = (ex * dy - ey * dx) / den, v = (ex * ry - ey * rx) / den, pv = d[4] < 0.5 ? 1e-6 : 0.15 / d[4];   // gece 2027-01-02: kapının kapak çizgisi (kısa) için pay yok, yanından geçen ışın sahte geçiş açıyordu
            // v217: karşı duvar köşede 15 cm önce bitmiş olabilir
          if (t < 0.25 && Math.min(Math.abs(v), Math.abs(1 - v)) * d[4] < 0.2 && d[4] >= 0.6) return;   // köşe: duvarın kendi dönüşü
          if (t > 0.05 && t < enD && (v >= -0.01 && v <= 1.01 || t >= 0.6 && v >= -pv && v <= 1 + pv)) enD = t;
        });
        if (enD >= 0.6 && enD <= 1.3 && !atla(px + ux * yon * enD / 2, py + uy * yon * enD / 2)) { uclar.push({ x1: px, y1: py, x2: px + ux * yon * enD, y2: py + uy * yon * enD, t: w.t }); [-w.t / 2, 0, w.t / 2].forEach(function (o) { ciz(px - uy * o, py + ux * o, px + ux * yon * enD - uy * o, py + uy * yon * enD + ux * o); }); }
      });
    });
    // v203: kapı söveleri kısa olan geçişler (duvar ucu 20 cm'den kısa: çift çizgi duvar parçası sayılmaz) ve küçük pencereler.
    // a) sövesi iki yanda da kısa duvar ucu (kapak çizgisi) olan 0,6–1,3 m açıklık. Yalnız birbirine bakan iki kapak çizgisi (≥ %60 örtüşen) alınır.
    var gecis = [], kapak = [], dUc = {}, ucK = function (x, y) { return Math.round(x / 0.02) + ':' + Math.round(y / 0.02); };
    dS.forEach(function (d) { [[d[0], d[1], d[2] - d[0], d[3] - d[1]], [d[2], d[3], d[0] - d[2], d[1] - d[3]]].forEach(function (u) { var k = ucK(u[0], u[1]); (dUc[k] = dUc[k] || []).push(u); }); });
    var ucAl = function (x, y) { var o = [], a = Math.round(x / 0.02), b = Math.round(y / 0.02); for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) o = o.concat(dUc[(a + i) + ':' + (b + j)] || []); return o; };
    dS.forEach(function (d) { var L = d[4]; if (L < 0.06 || L > 0.45) return; var ux = (d[2] - d[0]) / L, uy = (d[3] - d[1]) / L;
      [1, -1].forEach(function (sg) { var nx = -uy * sg, ny = ux * sg;   // n: açıklığa bakan yön; iki yan çizgi tersine gitmeli
        var geri = function (x, y) { return ucAl(x, y).some(function (u) { var l = Math.hypot(u[2], u[3]); return l >= 0.05 && (u[2] * nx + u[3] * ny) / l < -0.98; }); };
        if (geri(d[0], d[1]) && geri(d[2], d[3])) kapak.push({ x: (d[0] + d[2]) / 2, y: (d[1] + d[3]) / 2, nx: nx, ny: ny, L: L }); }); });
    kapak.forEach(function (a, i) { var en = null; kapak.forEach(function (b, j) { if (j === i || a.nx * b.nx + a.ny * b.ny > -0.99) return; var vx = b.x - a.x, vy = b.y - a.y, w = vx * a.nx + vy * a.ny, yan = Math.abs(-vx * a.ny + vy * a.nx); if (w < 0.6 || w > 1.3) return; if ((a.L + b.L) / 2 - yan < 0.6 * Math.min(a.L, b.L)) return; if (!en || w < en.w) en = { w: w, b: b, j: j }; });
      if (!en || en.j < i) return; var b = en.b, dolu0 = dS.some(function (d) { var hx = (a.x + b.x) / 2, hy = (a.y + b.y) / 2, t = Math.max(0, Math.min(1, ((hx - d[0]) * (d[2] - d[0]) + (hy - d[1]) * (d[3] - d[1])) / (d[4] * d[4]))); return Math.hypot(hx - d[0] - t * (d[2] - d[0]), hy - d[1] - t * (d[3] - d[1])) < en.w / 2 - 0.12; }); if (dolu0) return;
      gecis.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, t: Math.min(a.L, b.L) }); });
    // b) duvar ucundan karşı duvara geçişler (yukarıdaki ışın) da kapı listesine girer (kapilar)
    uclar.forEach(function (u) { gecis.push(u); });
    var acL = Mi._aciklik || (an && an.bosluk) || [];
    // geçişin yerinde duvar çizgisi sürüyorsa (T birleşimi, bölünmüş duvar yüzü) açıklık değildir
    var kapaliMi = function (g) { var L = Math.hypot(g.x2 - g.x1, g.y2 - g.y1), ux = (g.x2 - g.x1) / L, uy = (g.y2 - g.y1) / L; return dS.some(function (d) { var vx = (d[2] - d[0]) / d[4], vy = (d[3] - d[1]) / d[4]; if (Math.abs(vx * uy - vy * ux) > 0.05) return false; var mx = (g.x1 + g.x2) / 2 - d[0], my = (g.y1 + g.y2) / 2 - d[1], t = mx * vx + my * vy; return t > 0.05 && t < d[4] - 0.05 && Math.abs(-mx * vy + my * vx) <= g.t / 2 + 0.03; }); };
    gecis = gecis.filter(function (g, i) { var mx = (g.x1 + g.x2) / 2, my = (g.y1 + g.y2) / 2; return !kapaliMi(g) && !atla(mx, my) && !acL.some(function (b) { return Math.hypot(b.x - mx, b.y - my) < 0.45; }) && !gecis.slice(0, i).some(function (h) { return Math.hypot((h.x1 + h.x2) / 2 - mx, (h.y1 + h.y2) / 2 - my) < 0.35; }); });
    gecis.forEach(function (g) { var L = Math.hypot(g.x2 - g.x1, g.y2 - g.y1), ux = (g.x2 - g.x1) / L, uy = (g.y2 - g.y1) / L; [-g.t / 2, 0, g.t / 2].forEach(function (o) { ciz(g.x1 - uy * o, g.y1 + ux * o, g.x2 - uy * o, g.y2 + ux * o); }); });
    try { Object.defineProperty(Mi, '_gecis', { value: gecis.map(function (g) { var a = Math.atan2(g.y2 - g.y1, g.x2 - g.x1); if (a < -1e-9) a += Math.PI; if (a >= Math.PI - 1e-6) a = 0; var ux = Math.cos(a), uy = Math.sin(a), p = ux * g.x1 + uy * g.y1, q = ux * g.x2 + uy * g.y2; return { x: (g.x1 + g.x2) / 2, y: (g.y1 + g.y2) / 2, w: Math.abs(q - p), a: a, t: g.t, tip: 'bosluk', guven: 0, g1: Math.min(p, q), g2: Math.max(p, q), o: -uy * (g.x1 + g.x2) / 2 + ux * (g.y1 + g.y2) / 2, gecis: true }; }), enumerable: false, configurable: true }); } catch (e) { }
    // c) aynı doğrultudaki iki duvar parçası arasında 0,6 m'den dar açıklık (banyo / WC penceresi, menfez): oda dışarı açılmasın diye kapatılır, kapı sayılmaz
    var pk = {}; ((an && an.parcalar) || []).forEach(function (w) { var k = Math.round(w.a * 180 / Math.PI) % 180; (pk[k] = pk[k] || []).push(w); });
    Object.keys(pk).forEach(function (k) { pk[k].forEach(function (w) { var en = null; pk[k].forEach(function (v) { var g = v.s1 - w.s2; if (v !== w && Math.abs(v.o - w.o) <= 0.05 && g > 0.04 && g < 0.6 && (en == null || g < en)) en = g; }); if (en == null) return; var ux = Math.cos(w.a), uy = Math.sin(w.a); [-w.t / 2, 0, w.t / 2].forEach(function (o0) { var o = w.o + o0; ciz(ux * w.s2 - uy * o, uy * w.s2 + ux * o, ux * (w.s2 + en) - uy * o, uy * (w.s2 + en) + ux * o); }); }); });
    (Mi._odaCiz || []).forEach(function (q) { if (q.t === 'sinir') ciz(+q.a[0], +q.a[1], +q.b[0], +q.b[1]); });
    var gen = new Uint8Array(N);   // 1 hücre genişlet: duvar çizgilerindeki küçük kopuklukları kapatır
    for (var c = 0; c < N; c++) if (eng[c]) { var cx = c % nx, cy = (c / nx) | 0; for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var x = cx + dx, y = cy + dy; if (x >= 0 && y >= 0 && x < nx && y < ny) gen[y * nx + x] = 1; } }
    var et = new Int32Array(N).fill(-1), bl = [], kuy = new Int32Array(N);
    for (var c0 = 0; c0 < N; c0++) {
      if (gen[c0] || et[c0] >= 0) continue;
      var no = bl.length, bas = 0, son = 0, b = { n: 0, kenar: 0, dis: false, x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9, sx: 0, sy: 0, c0: c0 };
      kuy[son++] = c0; et[c0] = no;
      while (bas < son) {
        var u = kuy[bas++], ux2 = u % nx, uy2 = (u / nx) | 0; b.n++; b.sx += ux2; b.sy += uy2;
        if (ux2 < ox + 0.5 / res + 0 || ux2 === 0 || uy2 === 0 || ux2 === nx - 1 || uy2 === ny - 1) b.dis = true;
        b.x1 = Math.min(b.x1, ux2); b.x2 = Math.max(b.x2, ux2); b.y1 = Math.min(b.y1, uy2); b.y2 = Math.max(b.y2, uy2);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var vx = ux2 + d[0], vy = uy2 + d[1]; if (vx < 0 || vy < 0 || vx >= nx || vy >= ny) return; var v = vy * nx + vx; if (gen[v]) { b.kenar++; return; } if (et[v] < 0) { et[v] = no; kuy[son++] = v; } });
      }
      bl.push(b);
    }
    // v217: elle birleştirilen odalar tek oda olur
    var kokB = {}, bulB = function (e) { while (kokB[e] != null) e = kokB[e]; return e; }; (Mi._odaCiz || []).forEach(function (q) { if (q.t !== 'bir') return; var al = function (p) { var c = hc(+p[0], +p[1]); return c >= 0 && et[c] >= 0 ? bulB(et[c]) : -1; }, e1 = al(q.a), e2 = al(q.b); if (e1 < 0 || e2 < 0 || e1 === e2 || bl[e1].dis || bl[e2].dis) return; var u = bl[e1], v = bl[e2]; kokB[e2] = e1; u.n += v.n; u.kenar += v.kenar; u.sx += v.sx; u.sy += v.sy; u.x1 = Math.min(u.x1, v.x1); u.y1 = Math.min(u.y1, v.y1); u.x2 = Math.max(u.x2, v.x2); u.y2 = Math.max(u.y2, v.y2); v.n = 0; v.kenar = 0; });
    if (Object.keys(kokB).length) for (var cB = 0; cB < N; cB++) if (et[cB] >= 0 && kokB[et[cB]] != null) et[cB] = bulB(et[cB]);
    var bol = bolgeler(Mi), yaz = (Mi._odaYazi || Mi.yazilar || []).filter(function (y) { return y.k === '_kullanici' || yaziSinif(y.s) === 'oda'; }).map(function (y) { return { s: y.s, x: y.x, y: y.y, k: y.k, m: y.m }; });
    // oda adı yazısı: ekleme noktası duvar çizgisine düşmüş olabilir; 0,6 m içindeki en yakın oda hücresi (yazının sağı / üstü öncelikli)
    yaz.forEach(function (y) {
      // gece 2027-01-02: önce yazının ortası: dar odanın yana taşan adı, ekleme noktasının düştüğü komşu odaya yazılıyor, kendi odası adsız kalıyordu
      if (y.m) { var om = hc(y.m[0], y.m[1]), eo = om >= 0 ? et[om] : -1; if (eo >= 0 && !bl[eo].dis && (bl[eo].n * res * res + bl[eo].kenar * res * res * 1.5) >= 1) { y._oda = eo; return; } }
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
      // odanın içindeki asansör / şaft yazısı (kabin, tesisat kutusu) başka bir oda adı varsa ada katılmaz
      var adO = ad.filter(function (a) { return !ASANSOR_RE.test(a) && !SAFT_RE.test(a); }); if (adO.length) ad = adO;
      var adK = yaz.filter(function (y) { return y._oda === i && y.k === '_kullanici'; }); if (adK.length) ad = [String(adK[adK.length - 1].s).trim()];   // v150: kullanıcının verdiği ad geçerli
      var mx = ox + (b.sx / b.n + 0.5) * res, my = oy + (b.sy / b.n + 0.5) * res;
      var bx1 = ox + b.x1 * res - res * 1.5, by1 = oy + b.y1 * res - res * 1.5, bx2 = ox + (b.x2 + 1) * res + res * 1.5, by2 = oy + (b.y2 + 1) * res + res * 1.5;
      var bw = bx2 - bx1, bh = by2 - by1, ea, eb;
      if (A / (bw * bh) > 0.85) { ea = Math.min(bw, bh) * Math.sqrt(A / (bw * bh)); eb = Math.max(bw, bh) * Math.sqrt(A / (bw * bh)); }   // dikdörtgene yakın: kutu ölçüleri
      else { var yp = P / 2, d = yp * yp - 4 * A; if (d >= 0) { ea = (yp - Math.sqrt(d)) / 2; eb = (yp + Math.sqrt(d)) / 2; } else { ea = eb = Math.sqrt(A); } }
      if (ea < 0.6) return;   // duvar boşluğu, şaft
      out.push({ i: i, ad: ad.slice(0, 2).join(' + '), adlar: ad, dikdortgen: A / (bw * bh) > 0.85, A: A, P: P, a: ea, b: eb, x1: bx1, y1: by1, x2: bx2, y2: by2, x: mx, y: my, ic: [+(ox + (b.c0 % nx + 0.5) * res).toFixed(3), +(oy + (((b.c0 / nx) | 0) + 0.5) * res).toFixed(3)], bolge: bol.length ? bolgeBul(Mi, mx, my) : -1 });   // ic (v150): odanın içinde kesin bir nokta
    });
    // adsız odalar: bölge içinde sıra numarası; aynı adlılar: "Yatak odası 2"
    var say = {};
    out.sort(function (p, q) { return (p.bolge - q.bolge) || (q.y - p.y) || (p.x - q.x); }).forEach(function (o) {
      var k = (o.ad || 'Mahal').toLocaleUpperCase('tr'); say[k] = (say[k] || 0) + 1; o.sira = say[k];
    });
    var cok = {}; out.forEach(function (o) { var k = (o.ad || 'Mahal').toLocaleUpperCase('tr'); cok[k] = Math.max(cok[k] || 0, o.sira); });
    out.forEach(function (o, i) {
      var k = (o.ad || 'Mahal').toLocaleUpperCase('tr'), b0 = bol[o.bolge];
      o.anahtarYazisiz = (b0 ? b0.ad + '|' : '') + 'Mahal ' + (i + 1);
      if (ELK_ODA_RE.test(kucuk((o.adlar || []).join(' ')))) o.elektrikOda = true;   // v153   // v148: hiç oda adı okunmasaydı alacağı anahtar (eski kayıtları eşlemek için)
      o.isim = (o.ad || 'Mahal') + (cok[k] > 1 || !o.ad ? ' ' + o.sira : '');
      o.kat = b0 ? b0.ad : ''; o.anahtar = (b0 ? b0.ad + '|' : '') + o.isim;
    });
    try { Object.defineProperty(Mi, '_oda', { value: out, enumerable: false, configurable: true }); Object.defineProperty(Mi, '_odaIz', { value: { et: et, res: res, nx: nx, ny: ny, ox: ox, oy: oy }, enumerable: false, configurable: true }); } catch (e) { }
    return out;
  }
  // oda içinde armatür yerleşimi: n armatür, odanın eşdeğer en / boy oranına yakın satır x sütun; nokta oda dışına düşerse en yakın oda hücresine
  // armatür yerleşimi: nx × ny ızgara, hücre oranı odanın oranına yakın; duvara uzaklık aralığın yarısı.
  // smax (= SHR × h) verilirse armatür aralığı bunu aşmayacak biçimde gerekirse adet artırılır (düzgünlük); artis: eklenen adet
  function odaYerlesim(Mi, oda, n, smax, tam) {   // tam (v227): eksik sıra bırakılmaz, ızgara dolu (işyeri, otopark)
    if (!(n > 0)) return { nx: 0, ny: 0, p: [] };
    odalar(Mi); var iz = Mi._odaIz, w = oda.x2 - oda.x1, h = oda.y2 - oda.y1, en = { k: 1e9 };
    var sec = function (n0) { var e = { k: 1e9 }; for (var cx = 1; cx <= n0; cx++) { var cy = Math.ceil(n0 / cx); var k = Math.abs(Math.log((w / cx) / (h / cy))) + (cx * cy - n0) * (tam ? 0.12 : 0.3); if (k < e.k) e = { k: k, nx: cx, ny: cy }; } return e; };
    var n1 = n; en = sec(n1);
    if (smax > 0) { var nxm = Math.max(1, Math.ceil(w / smax)), nym = Math.max(1, Math.ceil(h / smax)); if (en.nx < nxm || en.ny < nym) { en = { nx: Math.max(en.nx, nxm), ny: Math.max(en.ny, nym) }; n1 = Math.max(n, en.nx * en.ny); } }
    if (tam) n1 = en.nx * en.ny; var p = [];
    for (var j = 0; j < en.ny && p.length < n1; j++) for (var i = 0; i < en.nx && p.length < n1; i++) {
      var x = oda.x1 + w * (i + 0.5) / en.nx, y = oda.y2 - h * (j + 0.5) / en.ny, c = iz ? Math.floor((x - iz.ox) / iz.res) + Math.floor((y - iz.oy) / iz.res) * iz.nx : -1;
      if (iz && (c < 0 || iz.et[c] !== oda.i)) {   // oda dışı (L biçimli oda): en yakın oda hücresi
        var bd = 1e9, bc = -1, ci = Math.floor((x - iz.ox) / iz.res), cj = Math.floor((y - iz.oy) / iz.res);
        for (var r = 1; r < 60 && bc < 0; r++) for (var dj = -r; dj <= r; dj++) for (var di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; var x2 = ci + di, y2 = cj + dj; if (x2 < 0 || y2 < 0 || x2 >= iz.nx || y2 >= iz.ny) continue; if (iz.et[y2 * iz.nx + x2] === oda.i) { var dd = di * di + dj * dj; if (dd < bd) { bd = dd; bc = y2 * iz.nx + x2; } } }
        if (bc >= 0) { x = iz.ox + (bc % iz.nx + 0.5) * iz.res; y = iz.oy + (((bc / iz.nx) | 0) + 0.5) * iz.res; }
      }
      p.push([+x.toFixed(2), +y.toFixed(2)]);
    }
    return { nx: en.nx, ny: en.ny, p: p, artis: n1 - n, aralik: [w / en.nx, h / en.ny] };
  }
  // ---------------------------------------------------------------- ZAYIF AKIM HATLARI
  // her sistemin cihazları, aynı plandaki en uygun kutuya (ZSIS.kok sırası) duvar kenarından bağlanır; başka kattaki cihazlar kat geçişinden
  // kablo: yıldızda her cihaza ayrı kablo (yol + iniş), seri hatta güzergâh boyu + inişler. ayar.kablo: { sistem: 'kablo adı' }
  function zayifHatlar(pl, Mi, ayar) {
    ayar = ayar || {};
    var H = +String(pl.H || '').replace(',', '.') || 2.8, pay = (pl.pay == null || pl.pay === '' ? 10 : sy(pl.pay)) / 100, s = pl.semboller || [], out = [];
    var hizli = ayar.hizli === true || !(Mi && Mi.seg && Mi.seg.length);
    // v142: proje stilinde tüm zayıf akım sistemleri, aynı kutudan çıkanlar tek sözde planda (her sistem-grup bir "linye"): hol demeti onları
    // 0,05 m aralıkla yan yana dizer (elle çizimdeki gibi). Önce hızlı geçişle kutu / cihaz grupları bulunur, sonra her kutu için bir topoloji.
    var Dz0 = !hizli && pl.stil === 'proje' ? duzenM() : null, zSp = null, zIx = 0;
    if (Dz0) { zSp = []; var on = zayifHatlar(pl, Mi, Object.assign({}, ayar, { hizli: true })), kokG = {};
      on.forEach(function (z, j) { var kk = z.kok, key = Math.round(kk.x * 100) + ',' + Math.round(kk.y * 100), G = kokG[key];
        if (!G) G = kokG[key] = { stil: 'proje', zayif: true, anaPano: pl.pano && kk !== pl.pano ? { x: pl.pano.x, y: pl.pano.y, r: pl.pano.r, gen: Dz0.panoGenislik(Object.keys(s.reduce(function (t, q) { if (typeof q.l === 'number') t[q.l] = 1; return t; }, {})).length) } : null, id: (pl.id || 'p') + ':zp:' + key, pano: { x: kk.x, y: kk.y, r: kk.r }, semboller: [], buatlar: [], gecis: pl.gecis, katH: pl.katH, profil: Object.assign({}, pl.profil, { holBant: 0.05 }) };
        var l = 1 + G.semboller.reduce(function (m, q) { return Math.max(m, q.l); }, 0);
        z.cihazlar.forEach(function (c) { var q0 = s.filter(function (q) { return q.t === c.t && Math.abs(q.x - c.x) < 1e-9 && Math.abs(q.y - c.y) < 1e-9; })[0]; G.semboller.push({ t: c.t, x: c.x, y: c.y, r: q0 ? q0.r : undefined, l: l }); });
        zSp[j] = { sp: G, l: l }; }); }
    Object.keys(ZSIS).forEach(function (sk, si) {
      var Z0 = ZSIS[sk], cih = s.filter(function (q) { var T0 = TUR[q.t]; return T0 && T0.g === 'zayif' && T0.sis === sk; });
      if (!cih.length) return;
      var kok = null, kokT = '', uy = [], mer = cih.reduce(function (a, q) { return [a[0] + q.x / cih.length, a[1] + q.y / cih.length]; }, [0, 0]);
      Z0.kok.some(function (kt) {
        if (kt === 'pano') { if (pl.pano) { kok = pl.pano; kokT = 'pano'; } return !!kok; }
        var ad = s.filter(function (q) { return q.t === kt; }); if (!ad.length) return false;
        ad.sort(function (a, b) { return Math.hypot(a.x - mer[0], a.y - mer[1]) - Math.hypot(b.x - mer[0], b.y - mer[1]); }); kok = ad[0]; kokT = kt; return true;
      });
      if (sk === 'tv' && pl.stil === 'proje' && (!kok || kokT === 'ktk')) return;   // v203 (MEGEP 2.2.7): dağıtım kutusu yoksa TV prizi yukarıdan iniş okuyla gösterilir, kat planında hat çizilmez
      if (!kok) {
        if (sk === 'yangin') uy.push('Bu planda yangın alarm paneli yok: hat panele başka plandan bağlanır; kablo boyu panoya / kat geçişine kadar hesaplandı');
        else uy.push('Bağlanacak kutu yok (' + Z0.kok.filter(function (k) { return k !== 'pano'; }).map(function (k) { return k === 'zil' ? 'zil' : TUR[k].ad; }).join(' / ') + ')');
        kok = pl.pano || cih[0]; kokT = pl.pano ? 'pano' : '';
      }
      // cihaz → kutu bağı: kullanıcı sembolde "bağlı kutu" seçtiyse (q.kutu = kutu sembolünün kimliği) o kutu; yoksa sistemin varsayılan kutusu
      var gruplar = [], gIx = {};
      cih.forEach(function (q) {
        if (q === kok) return;
        var k2 = kok, k2T = kokT;
        if (q.kutu) { var kb = s.filter(function (x) { return x.id === q.kutu && Z0.kok.indexOf(x.t) >= 0; })[0]; if (kb) { k2 = kb; k2T = kb.t; } else uy.push((TUR[q.t] || {}).ad + ': seçilen kutu planda yok, varsayılan kutuya bağlandı'); }
        var key = k2.id || (k2T + ':' + k2.x + ',' + k2.y);
        if (!(key in gIx)) { gIx[key] = gruplar.length; gruplar.push({ kok: k2, kokT: k2T, dev: [] }); }
        gruplar[gIx[key]].dev.push(q);
      });
      gruplar.forEach(function (g, gi) {
        var dev = g.dev, kk = g.kok, kT = g.kokT;
        var kokH = kT === 'pano' ? 1.6 : (TUR[kk.t] && TUR[kk.t].h) || 1.6, hh = function (q) { var h = TUR[q.t].h; return h == null ? 0 : Math.max(0, H - h); };
        var rota = null, yatay = 0, uz = [];
        if (!hizli) {
          var sp = { id: (pl.id || 'p') + ':z:' + sk + (gi ? ':' + gi : ''), pano: { x: kk.x, y: kk.y, r: kk.r }, semboller: dev.map(function (q) { return { t: q.t, x: q.x, y: q.y, r: q.r, l: 1 }; }), gecis: pl.gecis, katH: pl.katH };
          // v142: proje stilinde zayıf akım da hol demetiyle (tesisat_duzen.topoloji, kutu başına ortak sözde plan; yukarıda), sürekli çizgi
          var zr = null, zs = zSp ? zSp[zIx] : null;
          if (zs) { try { zr = Dz0.linyeRotasi(zs.sp, Mi, zs.l); } catch (e) { zr = null; } }
          rota = zr && zr.parca && zr.parca.length ? zr : linyeRota(Mi, sp, 1, 3 + si); yatay = rota.yatay + (rota.ek || 0); uz = dev.map(function (q, i) { return rota.uz[i] || 0; });
        } else { uz = dev.map(function (q) { return Math.abs(q.x - kk.x) + Math.abs(q.y - kk.y); }); yatay = uz.reduce(function (a, b) { return Math.max(a, b); }, 0); }
        var inis = dev.reduce(function (a, q) { return a + hh(q); }, 0), L, kokInis = Math.max(0, H - kokH);
        if (Z0.topo === 'yildiz') L = uz.reduce(function (a, b) { return a + b; }, 0) + inis + dev.length * kokInis;
        else L = yatay + inis * 2 + kokInis;
        var say = {}; dev.forEach(function (q) { say[q.t] = (say[q.t] || 0) + 1; });
        // cihaz başına bağ: yıldızda cihazın kendi kablosu (yol + iniş + kutu inişi), seri hatta hattaki sırası
        var cihazlar = dev.map(function (q, i) { return { id: q.id || '', t: q.t, x: q.x, y: q.y, kutu: kk.id || (kT === 'pano' ? 'pano' : ''), kutuT: kT, secili: !!q.kutu, L: Z0.topo === 'yildiz' ? (uz[i] + hh(q) + kokInis) * (1 + pay) : null }; });
        out.push({ sis: sk, ad: Z0.ad, kablo: (ayar.kablo || {})[sk] || Z0.kablo, renk: Z0.renk, topo: Z0.topo, kok: kk, kokT: kT, kokId: kk.id || (kT === 'pano' ? 'pano' : ''), kokAd: kT === 'pano' ? 'elektrik panosu' : kT ? TUR[kT].ad : '',
          cihaz: dev.length, say: say, rota: rota, L: L * (1 + pay), hat: Z0.topo === 'yildiz' ? dev.length : 1, uyari: gi ? [] : uy, cihazlar: cihazlar });
        zIx++;
      });
    });
    return out;
  }
  // ---------------------------------------------------------------- yangın algılama: plan denetimi ve yerleşim önerisi
  // Kurallar kurallar.js'te (yangin.*): dedektör algılama yarıçapı (EN 54-14 6.5.2), ihbar butonuna yürüme mesafesi (TS CEN/TS 54-14),
  // siren ses düzeyi (EN 54-14 6.6). Mahal türü oda adından: ısı dedektörü gereken ve dedektör konmayan mahaller (varsayım, kurallarda).
  function KRy(kod) { try { return (typeof module !== 'undefined' ? require('./kurallar.js') : root.TuelsanKural).tablo(kod); } catch (e) { return null; } }
  function mahalYangin(ad) {
    var M = KRy('yangin.mahal') || { isi: [], yok: [] }, k = kucuk(ad || '');
    if (M.yok.some(function (a) { return k.indexOf(kucuk(a)) >= 0; })) return 'yok';
    if (M.isi.some(function (a) { return k.indexOf(kucuk(a)) >= 0; })) return 'isi';
    return 'duman';
  }
  // oda hücreleri (oda ızgarasında); adim: örnekleme aralığı (m)
  // ---------------------------------------------------------------- mimari analiz raporu (v136)
  // Sayılar analiz / duvar grafiği / oda / kanat sonuçlarından; hiçbir nesne sessizce atılmaz: tanımlanamayan çizgiler (duvar, kapı, pencere,
  // özel eleman, mobilya / ölçü / tarama / yazı katmanı değil ve hiçbir duvar çiftine girmemiş, ≥ 10 cm) ayrıca sayılır.
  // Güven (0–100, sezgisel, formülü burada): ölçek 25 (kullanıcı ya da başlık + geometri uyumlu 25, yalnız geometri 18, yalnız başlık 12, tahmin 5)
  //   + duvar 25 (duvar katmanı çizgilerinin duvar çiftine / tek duvara girme oranı) + oda 25 (oda yazılarının kapalı odaya oturma oranı;
  //   yazı yoksa bulunan oda varsa 15) + süreklilik 15 (açık duvar ucu başına −3) + kapı 10 (kanadı bulunan kapı oranı; yay yoksa 5).
  //   ≥ 75 yüksek, 50–74 orta, < 50 düşük. Düşük güven: mühendis kontrolü gerekir.
  function analizRaporu(Mi, ayar) {
    ayar = ayar || {};
    var an = analiz(Mi, ayar.kat), dz = duzeltUygula(an, ayar.duzelt), G = null, O = [], K = [];
    try { G = (typeof module !== 'undefined' ? require('./mimari_graf.js') : root.TuelsanMimariGraf).duvarGrafi(an); } catch (e) { G = null; }
    try { O = odalar(Mi); } catch (e) { O = []; }
    try { K = kapiKanatlari(Mi); } catch (e) { K = []; }
    var T = temizle(Mi, { mod: ayar.mod || 'elektrik', gizli: ayar.gizli, kat: ayar.kat }), sil = T._silinen || { katman: [], kopya: [], kisa: [] };
    var say = function (tip) { return dz.ozel.filter(function (o) { return o.tip === tip; }).length; };
    var kapi = dz.bosluk.filter(function (b) { return b.tip === 'kapi'; }).length, pencere = dz.bosluk.filter(function (b) { return b.tip === 'pencere'; }).length;
    var tanimsiz = 0, duvarAday = 0, duvarIc = 0;
    for (var i = 0; i < an.n; i++) {
      var kk = an.katmanlar[Mi.seg[i * 5 + 4]].kat, L = Math.hypot(Mi.seg[i * 5 + 2] - Mi.seg[i * 5], Mi.seg[i * 5 + 3] - Mi.seg[i * 5 + 1]);
      if (kk === 'duvar' && L >= 0.2 && !an.ust[i]) { duvarAday++; if (an.duvarSeg[i]) duvarIc++; }
      if (kk === 'diger' && !an.duvarSeg[i] && !an.ust[i] && L >= 0.1) tanimsiz++;
    }
    var yazOda = (Mi.yazilar || []).filter(function (y) { return yaziSinif(y.s) === 'oda'; }), otur = yazOda.filter(function (y) { return O.some(function (o) { return (o.adlar || []).indexOf(String(y.s).trim()) >= 0; }); }).length;
    var acikUc = G ? G.ozet.acikUc : an.acik.length;
    var gOlcek = Mi.birimKaynak === 'kullanıcı' ? 25 : /geometriyle uyumlu/.test(Mi.birimKaynak || '') ? 25 : /geometri/.test(Mi.birimKaynak || '') ? 18 : /başlık|INSUNITS/.test(Mi.birimKaynak || '') ? 12 : 5;
    var gDuvar = duvarAday ? 25 * duvarIc / duvarAday : (an.parca ? 15 : 0);
    var gOda = yazOda.length ? 25 * otur / yazOda.length : (O.length ? 15 : 0);
    var gSur = Math.max(0, 15 - 3 * acikUc), yayVar = (Mi.yaylar || []).length > 0, gKapi = kapi ? (yayVar ? 10 * K.length / kapi : 5) : 10;
    var guven = Math.round(gOlcek + gDuvar + gOda + gSur + gKapi);
    return {
      duvar: G ? G.ozet.duvar : an.parca, egriDuvar: G ? G.ozet.egri : 0, tekCizgiDuvar: G ? G.ozet.tek : an.tek, birlesim: G ? { L: G.ozet.L, T: G.ozet.T, X: G.ozet.X } : null,
      acikUc: acikUc, kalinlik: an.kalinlik, oda: O.length, kapi: kapi, kanat: K.length, pencere: pencere,
      kolon: say('kolon'), saft: say('saft'), merdiven: say('merdiven'), asansor: say('asansor'),
      ustUste: an.ustSay, tanimsiz: tanimsiz, temizlenen: { toplam: sil.katman.length + sil.kopya.length + sil.kisa.length, katman: sil.katman.length, kopya: sil.kopya.length, kisa: sil.kisa.length },
      odaYazisi: yazOda.length, odayaOturan: otur, olcek: Mi.birimKaynak || '',
      guven: guven, guvenDuzey: guven >= 75 ? 'yüksek' : guven >= 50 ? 'orta' : 'düşük',
      guvenBilesen: { olcek: Math.round(gOlcek), duvar: Math.round(gDuvar), oda: Math.round(gOda), sureklilik: gSur, kapi: Math.round(gKapi) }
    };
  }
  // ---------------------------------------------------------------- kapı kanadı ve açılma yönü (v136)
  // Bir kapı boşluğunun (analiz) bir ucunda merkezlenen, yarıçapı boşluk genişliğine yakın (±%15, en az 12 cm), 60–120° taranmış yay =
  // kapı kanadının izi. Menteşe = yay merkezi; açıldığı taraf = yayın orta noktasının duvar eksenine göre tarafı; açılan mahal o taraftaki oda.
  // Açılma alanı: menteşe merkezli, kanat genişliği yarıçaplı çeyrek daire (güzergâhta engel olarak kullanılmak üzere).
  function kapiKanatlari(Mi) {
    var an = analiz(Mi), Y = Mi.yaylar || [], O = null, out = [];
    if (Mi._kanat && Mi._kanat.an === an) return Mi._kanat.r;   // analiz sonucu aynıysa (çizim ve katman ayarı aynı) önceki sonuç
    try { O = odalar(Mi); } catch (e) { O = []; }
    (an.bosluk || []).forEach(function (b, bi) {
      if (b.tip !== 'kapi') return;
      var ux = Math.cos(b.a), uy = Math.sin(b.a), nx = -uy, ny = ux, P = function (sv, ov) { return [ux * sv + nx * ov, uy * sv + ny * ov]; };
      var E1 = P(b.g1, b.o), E2 = P(b.g2, b.o), en = null, ed = 1e9;
      Y.forEach(function (y, yi) {
        if (y.tar < 60 || y.tar > 120 || Math.abs(y.r - b.w) > Math.max(0.12, 0.15 * b.w)) return;
        [[E1, 1], [E2, 2]].forEach(function (E) {
          var dx = y.c[0] - E[0][0], dy = y.c[1] - E[0][1], dBoy = Math.abs(dx * ux + dy * uy), dDik = Math.abs(dx * nx + dy * ny);
          if (dBoy > b.t / 2 + 0.12 || dDik > b.t / 2 + 0.12) return;
          var d = Math.hypot(dx, dy); if (d < ed) { ed = d; en = { y: y, yi: yi, uc: E[1] }; }
        });
      });
      if (!en) return;
      var y = en.y, ofs = (y.pm[0] - (ux * b.g1 + nx * b.o)) * nx + (y.pm[1] - (uy * b.g1 + ny * b.o)) * ny, taraf = ofs >= 0 ? 1 : -1;
      var orta = P((b.g1 + b.g2) / 2, b.o + taraf * (b.t / 2 + 0.45)), karsi = P((b.g1 + b.g2) / 2, b.o - taraf * (b.t / 2 + 0.45));
      // noktanın odası: oda ızgarasından doğrudan (önce kendi hücresi, sonra ±2 hücre); her oda için ayrı tarama yapılmaz
      var odaAd = function (q) { var Z = Mi._odaIz; if (!Z) return null; var i0 = Math.floor((q[0] - Z.ox) / Z.res), j0 = Math.floor((q[1] - Z.oy) / Z.res), en = -1, ed = 99;
        for (var dj = -2; dj <= 2; dj++) for (var di = -2; di <= 2; di++) { var a = i0 + di, bb = j0 + dj; if (a < 0 || bb < 0 || a >= Z.nx || bb >= Z.ny) continue; var e = Z.et[bb * Z.nx + a]; if (e >= 0 && di * di + dj * dj < ed) { ed = di * di + dj * dj; en = e; } }
        var o = en >= 0 ? (O || []).filter(function (o2) { return o2.i === en; })[0] : null; return o ? o.isim : null; };
      // açık kanat ucu: yay uçlarından duvar ekseninden en uzak olanı
      var uzak = function (q) { return Math.abs((q[0] - E1[0]) * nx + (q[1] - E1[1]) * ny); }, acik = uzak(y.p1) >= uzak(y.p2) ? y.p1 : y.p2;
      var a1 = Math.atan2(acik[1] - y.c[1], acik[0] - y.c[0]), oh = y.c[0] * nx + y.c[1] * ny, kapaliUc = P(en.uc === 1 ? b.g2 : b.g1, oh), a2 = Math.atan2(kapaliUc[1] - y.c[1], kapaliUc[0] - y.c[0]);
      out.push({ bosluk: bi, mentese: [+y.c[0].toFixed(3), +y.c[1].toFixed(3)], menteseUc: en.uc, genislik: +b.w.toFixed(3), r: y.r, taraf: [+(nx * taraf).toFixed(4), +(ny * taraf).toFixed(4)],
        acilanOda: odaAd(orta), karsiOda: odaAd(karsi), yon: odaAd(orta) ? 'ic' : 'dis',
        alan: { c: y.c, r: y.r, a1: +(a1 * 180 / Math.PI).toFixed(1), a2: +(a2 * 180 / Math.PI).toFixed(1) } });
    });
    try { Object.defineProperty(Mi, '_kanat', { value: { an: an, r: out }, enumerable: false, configurable: true, writable: true }); } catch (e) { }
    return out;
  }
  function odaNoktalari(Mi, o, adim) {
    var Z = Mi._odaIz; if (!Z) return [];
    var p = [], st = Math.max(1, Math.round(adim / Z.res));
    for (var j = Math.floor((o.y1 - Z.oy) / Z.res); j <= Math.ceil((o.y2 - Z.oy) / Z.res); j += st) for (var i = Math.floor((o.x1 - Z.ox) / Z.res); i <= Math.ceil((o.x2 - Z.ox) / Z.res); i += st) {
      if (i < 0 || j < 0 || i >= Z.nx || j >= Z.ny) continue; if (Z.et[j * Z.nx + i] === o.i) p.push([Z.ox + (i + 0.5) * Z.res, Z.oy + (j + 0.5) * Z.res]);
    }
    return p;
  }
  function odadaMi(Mi, o, x, y) { var Z = Mi._odaIz; if (!Z) return false; var i = Math.floor((x - Z.ox) / Z.res), j = Math.floor((y - Z.oy) / Z.res); if (i < 0 || j < 0 || i >= Z.nx || j >= Z.ny) return false;
    for (var dj = -2; dj <= 2; dj++) for (var di = -2; di <= 2; di++) { var a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < Z.nx && b < Z.ny && Z.et[b * Z.nx + a] === o.i) return true; } return false; }
  // yürüme mesafesi alanı: verilen noktalardan geçilebilir hücreler üzerinde BFS (güzergâh ızgarası: duvar ve pencere kapalı, kapı açık)
  function yurume(Mi, kaynak) {
    var iz = izgara(Mi), d = new Float32Array(iz.N).fill(Infinity), q = new Int32Array(iz.N), b = 0, e = 0;
    kaynak.forEach(function (p) { var c = iz.hc(p.x, p.y); if (c < 0) return; for (var k = 0; k < 9; k++) { var cc = c + (k % 3 - 1) + ((k / 3 | 0) - 1) * iz.nx; if (cc >= 0 && cc < iz.N && !iz.duv[cc] && d[cc] === Infinity) { d[cc] = 0; q[e++] = cc; } } });
    while (b < e) { var c = q[b++], i = c % iz.nx; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (m) { var ii = i + m[0]; if (ii < 0 || ii >= iz.nx) return; var v = c + m[0] + m[1] * iz.nx; if (v < 0 || v >= iz.N || iz.duv[v] || d[v] !== Infinity) return; d[v] = d[c] + iz.res; q[e++] = v; }); }
    return { d: d, iz: iz };
  }
  // düz çizgi üzerinde kesilen duvar sayısı (ses kaybı için)
  function duvarSay(Mi, a, b) {
    var iz = izgara(Mi), n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (iz.res * 0.5)), say = 0, ic = false;
    for (var k = 1; k < n; k++) { var c = iz.hc(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n), w = c >= 0 && iz.duv[c]; if (w && !ic) say++; ic = !!w; }
    return say;
  }
  function yanginDenetim(pl, Mi) {
    var s = pl.semboller || [], L = [], odaL = odalar(Mi);
    var ded = s.filter(function (q) { return q.t === 'dedektor' || q.t === 'isidedektor'; }), btn = s.filter(function (q) { return q.t === 'yanbtn'; }), sir = s.filter(function (q) { return q.t === 'siren'; }), cik = s.filter(function (q) { return q.t === 'cikis'; });
    var kullan = ded.length + btn.length + sir.length + s.filter(function (q) { return q.t === 'yanpanel'; }).length;
    var ozet = { kullan: !!kullan, oda: [], dedektor: ded.length, buton: btn.length, siren: sir.length, cikis: cik.length };
    if (!kullan || !odaL.length) return { sorun: L, ozet: ozet };
    var R = { duman: KRy('yangin.duman.R') || 6.2, isi: KRy('yangin.isi.R') || 4.5 }, yur = KRy('yangin.buton.yurume') || 30, dB = KRy('yangin.siren.dB') || { genel: 65, uyku: 75 }, sh = KRy('yangin.siren.hesap') || { L1m: 100, duvar: 10 };
    var ek = function (tur, seviye, oda, mesaj, x, y) { L.push({ tur: tur, seviye: seviye, oda: oda, mesaj: mesaj, x: x, y: y }); };
    // 1) dedektör: mahal türü ve kapsama (odanın her noktası en yakın uygun dedektörün algılama yarıçapı içinde)
    var yW = sir.length ? sir : [];
    var yb = btn.length ? yurume(Mi, btn) : null;
    odaL.forEach(function (o) {
      var tip = mahalYangin(o.ad), icD = ded.filter(function (q) { return odadaMi(Mi, o, q.x, q.y); }), uygun = icD.filter(function (q) { return tip === 'isi' ? q.t === 'isidedektor' : q.t === 'dedektor' || q.t === 'isidedektor'; });
      var satir = { oda: o.isim, A: o.A, tip: tip, dedektor: icD.length, kapsam: null, buton: null, dB: null };
      if (tip === 'yok') { if (icD.length) ek('mahal', 'uyari', o.isim, 'Islak hacimde dedektör: buhar yanlış alarm verir; kaldırılması önerilir.', o.x, o.y); }
      else {
        if (tip === 'isi' && icD.some(function (q) { return q.t === 'dedektor'; })) ek('mahal', 'uyari', o.isim, 'Bu mahalde duman dedektörü yanlış alarm verebilir: ısı dedektörü önerilir.', o.x, o.y);
        var p = odaNoktalari(Mi, o, 0.5), ac = 0;
        p.forEach(function (n0) { if (!uygun.some(function (q) { return Math.hypot(q.x - n0[0], q.y - n0[1]) <= (q.t === 'isidedektor' ? R.isi : R.duman); })) ac++; });
        satir.kapsam = p.length ? 1 - ac / p.length : 1;
        if (!uygun.length) ek('kapsam', 'hata', o.isim, (tip === 'isi' ? 'Isı' : 'Duman') + ' dedektörü yok (' + o.A.toFixed(1).replace('.', ',') + ' m²).', o.x, o.y);
        else if (ac) ek('kapsam', 'uyari', o.isim, 'Odanın %' + Math.round(ac / p.length * 100) + '\'si dedektör algılama yarıçapı dışında (' + (tip === 'isi' ? R.isi : R.duman).toString().replace('.', ',') + ' m, EN 54-14 6.5.2): dedektör ekleyin ya da yerini değiştirin.', o.x, o.y);
      }
      // 2) ihbar butonu: odanın en uzak noktasından en yakın butona yürüme
      if (yb) { var en = 0; odaNoktalari(Mi, o, 0.5).forEach(function (n0) { var c = yb.iz.hc(n0[0], n0[1]); if (c >= 0) en = Math.max(en, yb.d[c]); }); satir.buton = en;
        if (en === Infinity) ek('buton', 'uyari', o.isim, 'İhbar butonuna yürüme yolu bulunamadı (kapalı oda ya da kapı tanınmamış).', o.x, o.y);
        else if (en > yur) ek('buton', 'uyari', o.isim, 'En yakın ihbar butonu ' + en.toFixed(0) + ' m yürüme mesafesinde (sınır ' + yur + ' m, TS CEN/TS 54-14).', o.x, o.y); }
      // 3) siren: tahmini ses düzeyi = L1m − 20·log10(d) − duvar sayısı × kayıp; yatak odasında uyuyan kişi sınırı
      if (yW.length && tip !== 'yok') { var gerek = /yatak|uyku/.test(kucuk(o.ad)) ? dB.uyku : dB.genel, enIyi = -Infinity;
        yW.forEach(function (q) { var d = Math.max(1, Math.hypot(q.x - o.x, q.y - o.y)), Lp = sh.L1m - 20 * Math.log10(d) - sh.duvar * duvarSay(Mi, [q.x, q.y], [o.x, o.y]); enIyi = Math.max(enIyi, Lp); });
        satir.dB = enIyi; if (enIyi < gerek) ek('siren', 'uyari', o.isim, 'Tahmini siren düzeyi ' + Math.round(enIyi) + ' dB(A) < ' + gerek + ' dB(A) (EN 54-14 6.6; tahmin: ' + sh.L1m + ' dB @1 m, duvar başına −' + sh.duvar + ' dB).', o.x, o.y); }
      ozet.oda.push(satir);
    });
    if (!btn.length) ek('buton', 'hata', '', 'Planda yangın ihbar butonu yok (her katta, kaçış yolu üzerinde gerekir).', Mi.W / 2, Mi.H / 2);
    if (!sir.length) ek('siren', 'hata', '', 'Planda yangın sireni yok.', Mi.W / 2, Mi.H / 2);
    btn.forEach(function (q) { var h = TUR.yanbtn.h, Hk = KRy('yangin.buton.h'); if (Hk && (h < Hk.min || h > Hk.max)) ek('buton', 'uyari', '', 'İhbar butonu montaj yüksekliği ' + h + ' m: ' + Hk.min + '–' + Hk.max + ' m olmalı.', q.x, q.y); });
    // 4) çıkış yönlendirme: kaçış kapılarının (bina dışına ya da merdivene açılan kapı) 2 m yakınında çıkış armatürü
    cikisKapilari(Mi).forEach(function (k) { if (!cik.some(function (q) { return Math.hypot(q.x - k.x, q.y - k.y) <= 2; })) ek('cikis', 'uyari', '', 'Kaçış kapısının üstünde çıkış yönlendirme armatürü yok.', k.x, k.y); });
    return { sorun: L, ozet: ozet };
  }
  // kaçış kapıları: bir yanı bina dışı (oda ızgarasında dış bölge) ya da merdiven kutusuna 1,5 m yakın olan kapılar
  function cikisKapilari(Mi) {
    var Z = Mi._odaIz, ozel = (Mi._ozel || []).filter(function (o) { return o.tip === 'merdiven'; }), out = [];
    var disMi = function (x, y) { if (!Z) return false; var i = Math.floor((x - Z.ox) / Z.res), j = Math.floor((y - Z.oy) / Z.res); if (i < 0 || j < 0 || i >= Z.nx || j >= Z.ny) return true; var e = Z.et[j * Z.nx + i]; if (e < 0) return null; return !(Mi._oda || []).some(function (o) { return o.i === e; }); };
    (Mi._aciklik || []).forEach(function (b) {
      if (b.tip !== 'kapi') return; var nx = -Math.sin(b.a), ny = Math.cos(b.a), d = b.t / 2 + 0.35;
      var dis = disMi(b.x + nx * d, b.y + ny * d) === true || disMi(b.x - nx * d, b.y - ny * d) === true;
      var mer = ozel.some(function (o) { return b.x > o.x1 - 1.5 && b.x < o.x2 + 1.5 && b.y > o.y1 - 1.5 && b.y < o.y2 + 1.5; });
      if (dis || mer) out.push({ x: b.x, y: b.y, a: b.a, w: b.w, t: b.t, dis: dis, merdiven: mer });
    });
    return out;
  }
  // yerleşim önerisi (yalnız öneri: kullanıcı onaylayınca plana eklenir). ne: 'dedektor' | 'buton' | 'siren' | 'cikis'
  // v228: tavan sembolü başka sembolün (dedektör, armatür) üstüne binmesin: aynı odada en yakın boş yere kayar
  function tavanKaydir(s, q, o, Mi) {
    var bos = function (x, y) { return (!o || odadaMi(Mi, o, x, y)) && !s.some(function (p) { return p !== q && Math.hypot(p.x - x, p.y - y) < 0.6; }); }; if (bos(q.x, q.y)) return q;
    for (var r = 0.6; r <= 1.81; r += 0.3) for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, x = q.x + r * Math.cos(a), y = q.y + r * Math.sin(a); if (bos(x, y) && (!o || odadaMi(Mi, o, x + 0.3 * Math.cos(a), y + 0.3 * Math.sin(a)))) { q.x = +x.toFixed(2); q.y = +y.toFixed(2); return q; } } return q;
  }
  function yanginOner(pl, Mi, ne) {
    var s = pl.semboller || [], yeni = [], odaL = odalar(Mi);
    if (ne === 'dedektor') {
      var R = { duman: KRy('yangin.duman.R') || 6.2, isi: KRy('yangin.isi.R') || 4.5 };
      odaL.forEach(function (o) {
        var tip = mahalYangin(o.ad); if (tip === 'yok') return;
        var t = tip === 'isi' ? 'isidedektor' : 'dedektor', r = R[tip], ar = r * Math.SQRT2 * 0.98;   // kare dizilimde aralık ≤ R·√2 (EN 54-14: 8,8 m duman, 6,4 m ısı)
        if (s.some(function (q) { return (q.t === 'dedektor' || q.t === 'isidedektor') && odadaMi(Mi, o, q.x, q.y); })) return;   // odada zaten var: dokunma
        var w = o.x2 - o.x1, h = o.y2 - o.y1, nx = Math.max(1, Math.ceil(w / ar)), ny = Math.max(1, Math.ceil(h / ar));
        for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++) { var x = o.x1 + w * (i + 0.5) / nx, y = o.y1 + h * (j + 0.5) / ny; if (odadaMi(Mi, o, x, y)) yeni.push({ t: t, x: x, y: y, r: null }); }
        if (!yeni.some(function (q) { return odadaMi(Mi, o, q.x, q.y); })) yeni.push({ t: t, x: o.x, y: o.y, r: null });   // L odada ızgara dışarı düştüyse merkeze
      });
    } else if (ne === 'cikis' || ne === 'buton') {
      cikisKapilari(Mi).forEach(function (k) {
        var t = ne === 'cikis' ? 'cikis' : 'yanbtn', ux = Math.cos(k.a), uy = Math.sin(k.a), nx = -uy, ny = ux;
        // iç yan: dış bölge olmayan yan; buton kapının yanında duvara (0,4 m), çıkış armatürü kapı ortasında
        var ic = (Mi._oda || []).some(function (o) { return odadaMi(Mi, o, k.x + nx * (k.t / 2 + 0.3), k.y + ny * (k.t / 2 + 0.3)); }) ? 1 : -1;
        var off = k.t / 2 + 0.02, ilerle = ne === 'cikis' ? 0 : k.w / 2 + 0.4;
        var x = k.x + ux * ilerle + nx * off * ic, y = k.y + uy * ilerle + ny * off * ic;
        if (s.some(function (q) { return q.t === t && Math.hypot(q.x - x, q.y - y) < 2; })) return;
        yeni.push({ t: t, x: x, y: y, r: Math.atan2(ny * ic, nx * ic) });
      });
    } else if (ne === 'siren') {
      // önce dolaşım alanı (hol, koridor, antre), yoksa en büyük oda; tahmin yetmeyen odalar kalırsa onlara da
      var dol = odaL.filter(function (o) { return /hol|koridor|antre|giri|merdiven|sahanl/.test(kucuk(o.ad)); });
      var ad = (dol.length ? dol : odaL.slice().sort(function (a, b) { return b.A - a.A; }).slice(0, 1));
      ad.forEach(function (o) { if (!s.some(function (q) { return q.t === 'siren' && odadaMi(Mi, o, q.x, q.y); })) yeni.push({ t: 'siren', x: o.x, y: o.y, r: null }); });
      var dene = { semboller: s.concat(yeni) }, d = yanginDenetim(dene, Mi);
      d.sorun.filter(function (r) { return r.tur === 'siren' && r.oda; }).forEach(function (r) { var o = odaL.filter(function (x) { return x.isim === r.oda; })[0]; if (o) yeni.push({ t: 'siren', x: o.x, y: o.y, r: null }); });
    }
    if (ne === 'siren') yeni.forEach(function (q) { tavanKaydir(s, q, odaL.filter(function (o) { return odadaMi(Mi, o, q.x, q.y); })[0], Mi); });
    // duvara yaslanacak semboller (buton, çıkış): yaslama sonradan arayüzde (yasla); tavan sembolleri (dedektör, siren) olduğu gibi
    return yeni;
  }
  // cihaz listesi: her zayıf akım cihazının kimliği, sistemi, bağlı olduğu kutu ve kablo boyu (veri modelindeki bağlantı ilişkisi)
  function zayifBaglantilar(pl, Mi, ayar) {
    var L = []; zayifHatlar(pl, Mi, ayar).forEach(function (h) { h.cihazlar.forEach(function (c) { L.push(Object.assign({ sis: h.sis, sisAd: h.ad, kablo: h.kablo, topo: h.topo, kutuAd: h.kokAd }, c)); }); });
    (pl.semboller || []).forEach(function (q) { var T0 = TUR[q.t]; if (T0 && T0.g === 'zayif' && T0.kutu) L.push({ id: q.id || '', t: q.t, x: q.x, y: q.y, sis: 'kutu', sisAd: 'Dağıtım kutusu', kutu: '', kutuAd: '', L: null }); });
    return L;
  }
  // plandaki zayıf akım cihaz sayımı (kat bölgesine göre): { bolge: { t: adet } }
  function zayifSay(pl, Mi) {
    var bl = Mi ? bolgeler(Mi) : [], out = {}, sem = {};
    (pl.semboller || []).forEach(function (q) { var T0 = TUR[q.t]; if (!T0 || T0.g !== 'zayif') return; var b = bl.length ? bolgeBul(Mi, q.x, q.y) : -1, o = out[b] = out[b] || {}; o[q.t] = (o[q.t] || 0) + 1; if (q.id) sem[q.id] = { b: b, t: q.t, sis: T0.sis }; });
    return { bolgeler: bl.map(function (b) { return { ad: b.ad, kat: b.kat }; }), say: out, sembol: sem };
  }
  // otomatik linyeleme: cihazlar tek tek, prizler ≤ 7, ışık + anahtarlar ≤ 9 sorti; yakın olanlar aynı linyede (panodan uzaklık sırasıyla)
  function otoLinye(pl, Mi, sec) {   // sec (v199): { aydEnAz: 2 } konutta en az iki aydınlatma linyesi (EİTY md. 52 d-xi)
    // v144: proje stilinde (mimari verildiyse) linyeler oda oda doldurulur: bir odanın prizleri / armatürleri aynı linyede kalır (elle çizimdeki gibi)
    if (Mi && pl.stil === 'proje' && duzenM() && duzenM().odaLinye) return duzenM().odaLinye(pl, Mi, sec);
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
  // st: çizim stili ('proje': anahtar elle çizim düzeninde: buattan odaya dik sap, ucunda daire ve kuyruk)
  // v256: DXF'te sembol tek nesne (AutoCAD bloğu) olur. Sembolün elemanlarına ortak etiket yazılır; ekran ve PDF çizimi değişmez. Pafta ölçeği ve yeri sonradan değiştiği için
  // tutunma noktası, elemanların çevre kutusuna göre saklanır (dxfyaz.js geri hesaplar). Güç yazısı gibi başka katmandaki yazılar bloğa girmez (tek tek düzenlenebilsin)
  function blokEtiket(E, n0, ad, x, y, rot, birim) {
    var L = []; for (var i = n0; i < E.length; i++) { var e = E[i]; if (e.t === 'T' && e.dk || e.t === 'R' && e.img) continue; L.push(e); } if (L.length < 2) return;
    var b = elKutu(L), id = ad + '|' + n0 + '|' + (+x).toFixed(3) + '|' + (+y).toFixed(3); if (!(b[2] - b[0] + b[3] - b[1] > 1e-6)) return; var et = { id: id, ad: ad, n: L.length, rot: ((rot || 0) % 360 + 360) % 360, w: b[2] - b[0] + b[3] - b[1], dx: x - b[0], dy: y - b[1], u: birim }; L.forEach(function (e) { e.bl = et; });
  }
  function elKutu(L) { var b = [1e9, 1e9, -1e9, -1e9], k = function (x, y) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }; L.forEach(function (e) { if (e.t === 'L') { k(e.x1, e.y1); k(e.x2, e.y2); } else if (e.t === 'F') e.p.forEach(function (p) { k(p[0], p[1]); }); else if (e.t === 'C') { k(e.x - e.r, e.y - e.r); k(e.x + e.r, e.y + e.r); } else if (e.t === 'R') { k(e.x, e.y); k(e.x + e.w, e.y + e.h); } else k(e.x, e.y); }); return b; }
  var BL_HARF = { 'Ç': 'C', 'Ğ': 'G', 'İ': 'I', 'Ö': 'O', 'Ş': 'S', 'Ü': 'U' };
  function blokAdi(t) { return String((TUR[t] || {}).ad || t).toLocaleUpperCase('tr').replace(/[ÇĞİÖŞÜ]/g, function (h) { return BL_HARF[h]; }).replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 28) || 'SEMBOL'; }
  function sembolE(E, q, sz, c, st, ek) { var n0 = E.length; sembolE0(E, q, sz, c, st, ek); blokEtiket(E, n0, blokAdi(q.t), q.x, q.y, q.r != null && q.t !== 'etanjL' && normal(q) ? Math.round((Math.atan2(normal(q)[1], normal(q)[0]) * 180 / Math.PI - 90) * 1000) / 1000 : 0, sz); }
  function sembolE0(E, q, sz, c, st, ek) {   // ek (v140, proje stili): { tip: { s, c, k } } armatür tip yazısı
    var r = sz / 2, t = q.t, T0 = TUR[t] || {}, n = normal(q) || [0, 1], tx = n[1], ty = -n[0], duv = q.r != null, kt = T0.g === 'zayif' ? 'TP_ZAYIF' : 'TP_SEMBOL';
    var P = function (u, v) { return [q.x + u * tx + v * n[0], q.y + u * ty + v * n[1]]; };
    var L = function (u1, v1, u2, v2) { var a = P(u1, v1), b = P(u2, v2); E.push({ t: 'L', k: kt, x1: a[0], y1: a[1], x2: b[0], y2: b[1], c: c[0], ci: c[1] }); };
    var Cc = function (u, v, rr) { var a = P(u, v); E.push({ t: 'C', k: kt, x: a[0], y: a[1], r: rr, c: c[0], ci: c[1] }); };
    var Ff = function (pts) { E.push({ t: 'F', k: kt, p: pts.map(function (p) { return P(p[0], p[1]); }), c: c[0], ci: c[1] }); };
    var yay = function (cu, cv, rr, a1, a2) { var k = 10, p = []; for (var i = 0; i <= k; i++) { var a = (a1 + (a2 - a1) * i / k) * Math.PI / 180; p.push([cu + rr * Math.cos(a), cv + rr * Math.sin(a)]); } for (var j = 1; j < p.length; j++) { L(p[j - 1][0], p[j - 1][1], p[j][0], p[j][1]); var ey = E[E.length - 1]; ey.arkParca = true; if (j === 1) { var ar = Math.atan2(ty, tx) * 180 / Math.PI; ey.ark = { a1: a1 + ar, a2: a2 + ar, n: k }; } } };   // v256: DXF'te on çizgi yerine tek yay
    var yaz = function (u, v, s, h) { var a = P(u, v); E.push({ t: 'T', k: 'TP_YAZI', x: a[0], y: a[1] - h * 0.4, h: h, s: s, rot: 0, al: 'c', cx: a[0], c: c[0], ci: c[1] }); };
    var tipYaz = function (u, v, yr) { if (!ek || !ek.tip) return; var tp = P(u, v), th = r * 0.62; if (ek.tip.yer) { tp = [ek.tip.yer.x, ek.tip.yer.y + yr + th * 0.85]; } E.push({ t: 'T', k: 'TP_YAZI', dk: ek.tip.k, yt: ek.tip.yt, x: tp[0], y: tp[1] - yr - th * 1.35, h: th, s: ek.tip.s, rot: 0, al: 'c', cx: tp[0], c: ek.tip.c[0], ci: ek.tip.c[1] }); };
    if (t === 'ledpanel' || t === 'lineer') {   // v227: 60x60 panel kare + orta çizgi; lineer: uçları kapalı uzun çizgi
      if (t === 'ledpanel') { var lp = r * 0.75; L(-lp, -lp, lp, -lp); L(lp, -lp, lp, lp); L(lp, lp, -lp, lp); L(-lp, lp, -lp, -lp); L(-lp, 0, lp, 0); tipYaz(0, 0, lp); } else { L(-r * 1.3, 0, r * 1.3, 0); L(-r * 1.3, -r * 0.35, -r * 1.3, r * 0.35); L(r * 1.3, -r * 0.35, r * 1.3, r * 0.35); tipYaz(0, 0, r * 0.4); } return;
    }
    var v0 = duv ? 0 : -r * 0.5;   // duvara yaslı semboller duvar yüzünden başlar
    if (st === 'proje' && duv && (T0.g === 'priz' || t === 'priz3')) {
      // v203 (MEGEP Tablo 1.4, Şekil 2.17): hattan kısa sap, toprak çizgisi, odaya açılan yarım daire; etanj: yarısı dolu; trifaze: 3
      var pr1 = r * 0.72, ps = r * 0.75; L(0, 0, 0, ps); L(-pr1, ps, pr1, ps); yay(0, ps + pr1, pr1, 180, 360);
      if (t === 'etanj') { for (var ie = 0; ie < 6; ie++) { var e1 = (180 + ie * 15) * Math.PI / 180, e2 = (195 + ie * 15) * Math.PI / 180; Ff([[0, ps + pr1], [pr1 * Math.cos(e1), ps + pr1 + pr1 * Math.sin(e1)], [pr1 * Math.cos(e2), ps + pr1 + pr1 * Math.sin(e2)]]); } L(0, ps, 0, ps + pr1); L(-pr1, ps + pr1, 0, ps + pr1); }
      if (t === 'priz3') yaz(r * 1.15, ps + pr1, '3', r * 0.8);
    } else if (st === 'proje' && (t === 'etanjL' || (t === 'aplik' && ek && ek.islak))) {   // etanj armatür: yarısı dolu daire (Şekil 2.14)
      var ev = t === 'aplik' && duv ? r * 1.35 : 0, er = r * 0.85; Cc(0, ev, er); for (var iy = 0; iy < 12; iy++) { var y1 = (-90 + iy * 15) * Math.PI / 180, y2 = y1 + Math.PI / 12; E.push({ t: 'F', k: kt, p: [[0, 0], [Math.cos(y1) * er, Math.sin(y1) * er], [Math.cos(y2) * er, Math.sin(y2) * er]].map(function (p) { var o = P(0, ev); return [o[0] + p[0], o[1] + p[1]]; }), c: c[0], ci: c[1] }); }
      if (t === 'aplik' && duv) L(0, 0, 0, ev - er); tipYaz(0, ev, er);
    } else if (st === 'proje' && T0.g === 'isik' && t !== 'spot') {   // armatür X; aplik: duvardan sap + çizgi + X; avize: daire içinde iki X
      var ap = t === 'aplik' && duv, cv3 = ap ? r * 1.45 : 0, d3 = r * 0.72, avz = t === 'avize' || (ek && ek.avize), Xx = function (u, w) { L(u - w, cv3 - w, u + w, cv3 + w); L(u - w, cv3 + w, u + w, cv3 - w); };
      if (avz) { Cc(0, cv3, r * 1.05); Xx(-r * 0.45, r * 0.3); Xx(r * 0.45, r * 0.3); } else Xx(0, d3);
      if (ap) { L(0, 0, 0, cv3); L(-r * 0.5, r * 0.5, r * 0.5, r * 0.5); } tipYaz(0, cv3, avz ? r * 1.05 : d3);
    } else if (st === 'proje' && T0.g === 'anahtar' && duv) {
      // v203 (Şekil 2.11): kısa sap, küçük daire, ucu kırık kol; komütatörde iki kol, vaviyende çapraz iki kol
      var sv1 = r * 1.5, c1 = r * 0.5; L(0, 0, 0, sv1); Cc(0, sv1 + c1, c1); var kol = function (sg, yn) { var o1 = sv1 + c1; L(sg * c1 * 0.7, o1 + yn * c1 * 0.7, sg * c1 * 2, o1 + yn * c1 * 2); L(sg * c1 * 2, o1 + yn * c1 * 2, sg * c1 * 1.4, o1 + yn * c1 * 2.6); };
      kol(1, 1); if (t === 'komutator') kol(-1, 1); if (t === 'vaviyen') kol(-1, -1);
    } else if (st === 'proje' && T0.g === 'cihaz' && duv) {
      // v203 (Tablo 1.4): fırın çapraz + iki daire, bulaşık üst şerit + daire, çamaşır iki daire; öbürleri kısaltmalı kutu. Üstte kısaltma yazısı
      var ks = r * 0.6, kg = r * 0.85, kh = kg * 2; L(0, 0, 0, ks); L(-kg, ks, kg, ks); L(kg, ks, kg, ks + kh); L(kg, ks + kh, -kg, ks + kh); L(-kg, ks + kh, -kg, ks);
      if (t === 'firin') { L(-kg, ks, kg, ks + kh); L(-kg, ks + kh, kg, ks); } if (t === 'firin' || t === 'camasir' || t === 'kurutma') { Cc(0, ks + kg, kg * 0.5); Cc(0, ks + kg, kg * 0.22); } if (t === 'bulasik') { L(-kg, ks + kh * 0.78, kg, ks + kh * 0.78); Cc(0, ks + kh * 0.4, kg * 0.25); }
      var tb = P(0, ks + kh + r * 0.75); if (/^(firin|bulasik|camasir|kurutma)$/.test(t)) E.push({ t: 'T', k: 'TP_YAZI', x: tb[0], y: tb[1] - r * 0.3, h: r * 0.75, s: T0.kisa, rot: 0, al: 'c', cx: tb[0], c: c[0], ci: c[1] }); else { var tk1 = P(0, ks + kg); E.push({ t: 'T', k: 'TP_YAZI', x: tk1[0], y: tk1[1] - r * 0.35, h: r * 0.85, s: T0.kisa || '?', rot: 0, al: 'c', cx: tk1[0], c: c[0], ci: c[1] }); }
    } else if (st === 'proje' && duv && (t === 'tel' || t === 'tv')) {   // Tablo 1.3: telefon prizi köşeli çatal; TV anten prizi iç içe iki çatal + yukarıdan iniş oku
      var ts = r * 1.0, tw = r * 0.75, cat = function (w, v2, h2) { L(-w, v2, w, v2); L(-w, v2, -w, v2 + h2); L(w, v2, w, v2 + h2); }; L(0, 0, 0, ts); cat(tw, ts, r * 0.9); if (t === 'tv') { cat(tw * 0.55, ts + r * 0.32, r * 0.58);
        var ok = P(0, ts + r * 0.45), ob = [ok[0] + r * 1.5, ok[1] + r * 1.5]; E.push({ t: 'L', k: kt, x1: ob[0], y1: ob[1], x2: ok[0], y2: ok[1], c: c[0], ci: c[1] }); E.push({ t: 'F', k: kt, p: [ok, [ok[0] + r * 0.62, ok[1] + r * 0.28], [ok[0] + r * 0.28, ok[1] + r * 0.62]], c: c[0], ci: c[1] }); }
    } else if (st === 'proje' && duv && t === 'zilbtn') { L(0, 0, 0, r * 0.35); Cc(0, r * 0.85, r * 0.5); Cc(0, r * 0.85, r * 0.12);
    } else if (st === 'proje' && duv && t === 'zil') { L(0, 0, 0, r * 0.7); L(-r * 0.7, r * 0.7, r * 0.7, r * 0.7); yay(0, r * 0.7, r * 0.7, 0, 180);
    } else if (st === 'proje' && duv && t === 'ktk') { var kw = r * 1.7, ky = r * 1.2; L(-kw, 0, kw, 0); L(kw, 0, kw, ky); L(kw, ky, -kw, ky); L(-kw, ky, -kw, 0); ['K', 'T', 'K'].forEach(function (h, i) { var dik = Math.abs(n[0]) > 0.7, q5 = P((dik ? (n[0] > 0 ? 1 : -1) : (n[1] > 0 ? 1 : -1)) * (i - 1) * r * 1.05 * (dik ? -1 : 1) * (dik ? -1 : 1), ky / 2); if (dik) q5 = [P(0, ky / 2)[0], q.y + (1 - i) * r * 1.05]; else q5 = [q.x + (i - 1) * r * 1.05, P(0, ky / 2)[1]]; E.push({ t: 'T', k: 'TP_YAZI', x: q5[0], y: q5[1] - r * 0.32, h: r * 0.8, s: h, rot: 0, al: 'c', cx: q5[0], c: c[0], ci: c[1] }); });
    } else if (T0.g === 'priz' || t === 'priz3') {
      yay(0, v0, r, 0, 180); L(-r, v0, r, v0);                             // yarım daire: düz kenar duvarda, kavis odaya
      L(-r * 0.55, v0 + r * 1.22, r * 0.55, v0 + r * 1.22);                // topraklı priz işareti
      if (t === 'etanj') L(-r * 0.4, v0 + r * 1.45, r * 0.4, v0 + r * 1.45);
      if (t === 'priz3') { [-0.4, 0, 0.4].forEach(function (k) { L(r * k, v0 + r * 0.1, r * k, v0 + r * 0.65); }); }
    } else if (T0.g === 'isik' && st === 'proje' && t !== 'spot') {
      // v140: elle çizim düzeni: tavan armatürü çarpı (X, dairesiz), aplik yarısı dolu daire (karşılıklı iki çeyrek dolu), etanj X + daire;
      // altında tip yazısı (tipKod + güç, örn. J20W) camgöbeği, 3-Tek.Yazı katmanı
      var cv2 = t === 'aplik' && duv ? r * 0.85 : 0, d2 = r * 0.62;
      if (t === 'aplik') { var cr2 = r * 0.7, ce = P(0, cv2); E.push({ t: 'C', k: kt, x: ce[0], y: ce[1], r: cr2, c: c[0], ci: c[1] });
        [[0, 90], [180, 270]].forEach(function (ar) { var pp = [[0, cv2]]; for (var i = 0; i <= 6; i++) { var aa = (ar[0] + (ar[1] - ar[0]) * i / 6) * Math.PI / 180; pp.push([cr2 * Math.cos(aa), cv2 + cr2 * Math.sin(aa)]); } for (var j = 1; j < pp.length - 1; j++) Ff([pp[0], pp[j], pp[j + 1]]); });
        if (duv) L(0, 0, 0, cv2 - cr2); }
      else { L(-d2, cv2 - d2, d2, cv2 + d2); L(-d2, cv2 + d2, d2, cv2 - d2); if (t === 'etanjL' || (ek && ek.avize)) Cc(0, cv2, r * 0.85); }   // avize (v145): daire içinde X
      if (ek && ek.tip) { var tp = ek.tip.yer ? [ek.tip.yer.x, ek.tip.yer.y] : P(0, cv2 - r * (t === 'aplik' ? 1.25 : 1.15)); E.push({ t: 'T', k: 'TP_YAZI', dk: ek.tip.k, yt: ek.tip.yt, x: tp[0], y: tp[1] - r * 0.55 * 0.4, h: r * 0.55, s: ek.tip.s, rot: 0, al: 'c', cx: tp[0], c: ek.tip.c[0], ci: ek.tip.c[1] }); }
    } else if (T0.g === 'isik') {
      if (t === 'spot') { Cc(0, 0, r * 0.45); L(-r * 0.3, -r * 0.3, r * 0.3, r * 0.3); return; }
      var cv = t === 'aplik' && duv ? r * 1.0 : 0;
      Cc(0, cv, r * 0.8); var d = r * 0.8 * 0.707; L(-d, cv - d, d, cv + d); L(-d, cv + d, d, cv - d);
      if (t === 'etanjL') Cc(0, cv, r * 1.05);
      if (t === 'aplik') { L(-r * 0.8, duv ? 0 : -r * 1.1, r * 0.8, duv ? 0 : -r * 1.1); if (duv) L(0, 0, 0, r * 0.2); }
    } else if (T0.g === 'anahtar' && st === 'proje' && duv) {
      // v137: elle çizimdeki gibi: duvar yüzündeki buattan odaya dik sap, ucunda daire (sap + daire ≈ 4,6 r; 1/50'de 37 cm), daireden eğik kuyruk
      var sv = r * 3.75, cr = r * 0.85; L(0, 0, 0, sv); Cc(0, sv + cr, cr);
      var kq = function (sg) { var a0 = sv + cr + cr * 0.7; L(sg * cr * 0.7, a0, sg * cr * 1.5, a0 + cr * 0.9); L(sg * cr * 1.5, a0 + cr * 0.9, sg * cr * 1.15, a0 + cr * 1.25); };
      kq(1); if (t === 'komutator') kq(-1);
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
      else if (t === 'isidedektor') { Cc(0, 0, r * 0.65); L(-r * 0.4, -r * 0.35, -r * 0.4, r * 0.35); L(r * 0.4, -r * 0.35, r * 0.4, r * 0.35); L(-r * 0.4, 0, r * 0.4, 0); }   // dairede "H" (heat)
      else if (t === 'kamera') { kut(r * 0.45, r * 0.9); Ff([[0, z0 + r * 0.9], [-r * 0.55, z0 + r * 1.5], [r * 0.55, z0 + r * 1.5]]); }
      else if (t === 'acil') { var ak = r * 0.6; L(-ak, -ak, ak, -ak); L(ak, -ak, ak, ak); L(ak, ak, -ak, ak); L(-ak, ak, -ak, -ak); L(-ak, -ak, ak, ak); L(-ak, ak, ak, -ak); }   // kare içinde çarpı (IEC 60617)
      else if (t === 'cikis') { kut(r * 1.1, r * 0.8); L(-r * 0.7, z0 + r * 0.4, r * 0.6, z0 + r * 0.4); L(r * 0.6, z0 + r * 0.4, r * 0.3, z0 + r * 0.62); L(r * 0.6, z0 + r * 0.4, r * 0.3, z0 + r * 0.18); }
      else { kut(r * 0.95, r * 1.1); L(-r * 0.95, z0, r * 0.95, z0 + r * 1.1); yaz(0, z0 + r * 1.55, T0.kisa, r * 0.5); }   // dağıtım kutuları ve paneller
    }
  }
  // v245 (kullanıcı kararı): çizerek bağlanan linyede hat aynı linyenin hattıyla birleşince ya da kesişince kırmızı nokta. İki ayrı linyenin kesişmesinde nokta konmaz: nokta elektriksel bağlantı demektir
  function hatDugum(L, pano) {
    var out = []; L.forEach(function (l) {
      var S = []; ((l.rota && l.rota.parca) || []).forEach(function (z) { if (z.t === 'L' && z.p && Math.hypot(z.p[0][0] - z.p[1][0], z.p[0][1] - z.p[1][1]) > 0.02) S.push(z.p); });
      var N = []; S.forEach(function (s, i) { N.push(s[0], s[1]); S.slice(i + 1).forEach(function (r) { var ax = s[1][0] - s[0][0], ay = s[1][1] - s[0][1], bx = r[1][0] - r[0][0], by = r[1][1] - r[0][1], d = ax * by - ay * bx; if (Math.abs(d) < 1e-6) return; var t = ((r[0][0] - s[0][0]) * by - (r[0][1] - s[0][1]) * bx) / d, u = ((r[0][0] - s[0][0]) * ay - (r[0][1] - s[0][1]) * ax) / d; if (t > 0 && t < 1 && u > 0 && u < 1) N.push([s[0][0] + ax * t, s[0][1] + ay * t]); }); });
      N.forEach(function (p) {
        if (pano && Math.hypot(p[0] - pano.x, p[1] - pano.y) < 0.5 || out.some(function (r) { return Math.hypot(r[0] - p[0], r[1] - p[1]) < 0.045; })) return; var Y = [];
        S.forEach(function (s) { var dx = s[1][0] - s[0][0], dy = s[1][1] - s[0][1], u = Math.hypot(dx, dy), t = ((p[0] - s[0][0]) * dx + (p[1] - s[0][1]) * dy) / u; if (t < -0.01 || t > u + 0.01 || Math.abs((p[0] - s[0][0]) * dy - (p[1] - s[0][1]) * dx) / u > 0.01) return; [[t > 0.03, -1], [t < u - 0.03, 1]].forEach(function (z) { if (!z[0]) return; var a = Math.atan2(dy * z[1], dx * z[1]); if (!Y.some(function (b) { return Math.cos(a - b) > 0.99; })) Y.push(a); }); });
        if (Y.length >= 3) out.push([p[0], p[1]]);
      });
      // lamba hattı linyenin gövdesine değdiği yerde de bağlantıdır (armatürün kendi üstünde nokta gerekmez)
      ((l.rota && l.rota.parca) || []).forEach(function (z) { if (z.t !== 'D' || !z.p) return; z.p.forEach(function (p) { if (out.some(function (r) { return Math.hypot(r[0] - p[0], r[1] - p[1]) < 0.045; }) || pano && Math.hypot(p[0] - pano.x, p[1] - pano.y) < 0.5) return; if (S.some(function (s) { var dx = s[1][0] - s[0][0], dy = s[1][1] - s[0][1], u = Math.hypot(dx, dy), t = ((p[0] - s[0][0]) * dx + (p[1] - s[0][1]) * dy) / u; return t > -0.01 && t < u + 0.01 && Math.abs((p[0] - s[0][0]) * dy - (p[1] - s[0][1]) * dx) / u < 0.012; })) out.push([p[0], p[1]]); }); });
    }); return out;
  }
  function buatE(E, b, sz) {
    var rr = sz * 0.09, p = [], c = '#e03131';
    for (var k = 0; k < 12; k++) { var a = k * Math.PI / 6; p.push([b.x + rr * Math.cos(a), b.y + rr * Math.sin(a)]); }
    var n0 = E.length; E.push({ t: 'F', k: 'TP_SEMBOL', p: p, c: c, ci: 1 }); E.push({ t: 'C', k: 'TP_SEMBOL', x: b.x, y: b.y, r: rr, c: c, ci: 1 }); blokEtiket(E, n0, 'BAGLANTI_NOKTASI', b.x, b.y, 0, sz);
  }
  function panoE(E, p, sz, W, D) { var n0 = E.length, n = normal(p); panoE0(E, p, sz, W, D); blokEtiket(E, n0, 'PANO', p.x, p.y, n ? Math.round((Math.atan2(n[1], n[0]) * 180 / Math.PI - 90) * 1000) / 1000 : 0, sz); }
  function panoE0(E, p, sz, W, D) {   // W: genişlik ya da { sol, sag } (v245)
    var en = W && typeof W === 'object' ? W : null, w = en ? en.sol + en.sag : W || sz * 1.6, h = D || sz * 0.8, n = normal(p) || null;
    if (!n) {
      E.push({ t: 'R', k: 'TP_PANO', x: p.x - w / 2, y: p.y - h / 2, w: w, h: h });
      E.push({ t: 'F', k: 'TP_PANO', p: [[p.x - w / 2, p.y - h / 2], [p.x + w / 2, p.y + h / 2], [p.x + w / 2, p.y - h / 2]] }); return;
    }
    var tx = n[1], ty = -n[0], P = function (u, v) { return [p.x + u * tx + v * n[0], p.y + u * ty + v * n[1]]; };
    var u1 = en ? -en.sol : -w / 2, u2 = en ? en.sag : w / 2, a = P(u1, 0), b = P(u2, 0), c = P(u2, h), d = P(u1, h);
    [[a, b], [b, c], [c, d], [d, a]].forEach(function (k) { E.push({ t: 'L', k: 'TP_PANO', x1: k[0][0], y1: k[0][1], x2: k[1][0], y2: k[1][1] }); });
    E.push({ t: 'F', k: 'TP_PANO', p: [a, c, b] });
  }
  // v214: mimari çizimde cihaz sembolünün yanına yazılmış kısaltma (F, BM, ÇM …): program sembolle birlikte aynı yazıyı çizdiği için mimaridekini göstermez
  var CIHAZ_YAZI = { firin: /^(F|FR|FIRIN)$/, bulasik: /^(BM|B\.?M\.?|BULAŞIK( MAK(İNESİ|\.)?)?)$/, camasir: /^(ÇM|CM|Ç\.?M\.?|ÇAMAŞIR( MAK(İNESİ|\.)?)?)$/, kurutma: /^(KM|K\.?M\.?|KURUTMA( MAK(İNESİ|\.)?)?)$/, ocak: /^(O|OC|OCAK)$/, klima: /^(K|KL|KLİMA)$/, suisitici: /^(SI|Sİ|ŞB|SU ISITICISI|ŞOFBEN)$/ };
  function yaziGizli(pl, y) {
    if (!pl || pl.stil !== 'proje') return false; var m = String(y.s || '').trim(); try { m = m.toLocaleUpperCase('tr'); } catch (e) { m = m.toUpperCase(); } if (m.length > 18) return false;
    return (pl.semboller || []).some(function (q) { return CIHAZ_YAZI[q.t] && CIHAZ_YAZI[q.t].test(m) && Math.hypot(q.x - y.x, q.y - y.y) < 0.9; });
  }
  // Pafta temizliği: armatür ya da başka bir sembol oda adının / m² yazısının üstüne binince yazı bloğu aynı odanın içinde en yakın boş yere kayar. Yalnız gösterimdir:
  // mimari veri (Mi.yazilar) değişmez. pl.yaziKay === false: kapalı. Dönüş: { yazı sırası: [x, y] }. Yer, yakınlaştırmadan bağımsızdır (ekranda gezerken yazı oynamaz)
  function yaziKay(pl, Mi, LL, hizli) {
    if (!Mi || !Mi.yazilar || !Mi.yazilar.length || !Mi.seg || !Mi.seg.length || !pl || pl.yaziKay === false || !duzenM()) return {}; var S = pl.semboller || [], G0 = Mi._yaziKay;
    if (hizli) return G0 && G0.id === pl.id ? G0.v : {};   // sürüklerken yerinde durur
    var k0 = JSON.stringify([pl.id, pl.stil, S.map(function (q) { return [q.t, q.x, q.y, q.r, q.l]; }), pl.pano, ((pl.cad || {}).hatlar || []).map(function (h) { return h.pts; })]); if (G0 && G0.k === k0) return G0.v;
    var out = {}, D = duzenM(), O = odalar(Mi), OM = {}, Y = Mi.yazilar; O.forEach(function (o) { OM[o.i] = o; }); var koy = function () { try { Object.defineProperty(Mi, '_yaziKay', { value: { k: k0, id: pl.id, v: out }, enumerable: false, configurable: true, writable: true }); } catch (e) { } return out; }; if (!O.length || !S.length) return koy();
    var bin = function (a, b, p) { return a[0] < b[2] + p && a[2] > b[0] - p && a[1] < b[3] + p && a[3] > b[1] - p; };
    var K = Y.map(function (y) { var h = Math.max(0.07, Math.min(y.h || 0.12, 0.2)); return [y.x, y.y, y.x + String(y.s).length * h * 0.74, y.y + h]; }), od = Y.map(function (y, i) { return D.odaNo(Mi, (K[i][0] + K[i][2]) / 2, (K[i][1] + K[i][3]) / 2, 2); });
    // sembol kutuları; tavan armatürünün altında ve üstünde tip yazısına (J-100W) da yer kalır
    var B = S.filter(function (q) { return TUR[q.t]; }).map(function (q) { var n = normal(q); if (!n || TUR[q.t].h == null) return [q.x - 0.17, q.y - 0.17, q.x + 0.17, q.y + 0.17, TUR[q.t].g === 'isik' ? 0.2 : 0]; var u = 0.36, cx = q.x + n[0] * u / 2, cy = q.y + n[1] * u / 2, a = Math.abs(n[0]) * u / 2 + Math.abs(n[1]) * 0.13, b = Math.abs(n[1]) * u / 2 + Math.abs(n[0]) * 0.13; return [cx - a, cy - b, cx + a, cy + b, 0]; });
    var tet = []; Y.forEach(function (y, i) { if (!OM[od[i]] || yaziGizli(pl, y) || !(yaziSinif(y.s) === 'oda' || /m²|m2/i.test(y.s))) return; if (B.some(function (b) { return bin(K[i], b, 0); })) tet.push(i); }); if (!tet.length) return koy();
    if (typeof LL === 'function') LL = LL(); var H = []; (LL || []).forEach(function (l) { ((l.rota && l.rota.parca) || []).forEach(function (q) { if (q.p) H.push([q.p[0], q.p[1], q.t === 'D' ? 0.8 : 2]); }); }); ((pl.cad || {}).hatlar || []).forEach(function (h) { for (var i = 1; i < h.pts.length; i++) H.push([h.pts[i - 1], h.pts[i], h.lamba ? 0.8 : 2]); });
    var gec = function (b, a, c) { return !!kutuKirp({ x1: b[0], y1: b[1], x2: b[2], y2: b[3] }, [a[0], a[1], c[0], c[1]]); }, bit = {};
    tet.forEach(function (i0) { if (bit[i0]) return; var blok = [i0], o = od[i0], degis = true;   // blok: aynı odada altı altına yazılmış satırlar birlikte kayar
      while (degis) { degis = false; Y.forEach(function (y, j) { if (blok.indexOf(j) >= 0 || od[j] !== o || yaziGizli(pl, y)) return; if (blok.some(function (i) { return Math.min(K[i][2], K[j][2]) - Math.max(K[i][0], K[j][0]) > -0.05 && Math.max(K[i][1], K[j][1]) - Math.min(K[i][3], K[j][3]) < 0.22; })) { blok.push(j); degis = true; } }); }
      blok.forEach(function (i) { bit[i] = 1; }); var b0 = [1e9, 1e9, -1e9, -1e9]; blok.forEach(function (i) { b0 = [Math.min(b0[0], K[i][0]), Math.min(b0[1], K[i][1]), Math.max(b0[2], K[i][2]), Math.max(b0[3], K[i][3])]; });
      var q = OM[o], W = b0[2] - b0[0], V = b0[3] - b0[1], CZ = [], yak = [q.x1, q.y1, q.x2, q.y2], en = null, dig = []; Y.forEach(function (y, j) { if (blok.indexOf(j) < 0 && !yaziGizli(pl, y)) dig.push(out[j] ? [out[j][0], out[j][1], out[j][0] + K[j][2] - K[j][0], out[j][1] + K[j][3] - K[j][1]] : K[j]); });
      for (var s = 0; s < Mi.seg.length; s += 5) { var a = [Mi.seg[s], Mi.seg[s + 1]], c = [Mi.seg[s + 2], Mi.seg[s + 3]]; if (gec(yak, a, c)) CZ.push([a, c]); } var HB = H.filter(function (h) { return gec(yak, h[0], h[1]); }), BB = B.filter(function (b) { return bin(b, yak, 0.3); });
      var aday = []; for (var dx = Math.ceil((q.x1 - b0[0]) * 10); b0[0] + dx * 0.1 + W <= q.x2 + 1e-9; dx++) for (var dy = Math.ceil((q.y1 - b0[1]) * 10); b0[1] + dy * 0.1 + V <= q.y2 + 1e-9; dy++) aday.push([dx * 0.1, dy * 0.1, Math.hypot(dx * 0.13, dy * 0.1)]); aday.sort(function (a, b) { return a[2] - b[2] || a[1] - b[1] || a[0] - b[0]; });
      aday.some(function (p) { var bed = p[2] * 0.6; if (en && bed >= en.b) return true; var b = [b0[0] + p[0], b0[1] + p[1], b0[2] + p[0], b0[3] + p[1]], bp = [b[0] - 0.05, b[1] - 0.05, b[2] + 0.05, b[3] + 0.05];
        for (var i = 0, n = Math.max(1, Math.ceil(W / 0.2)); i <= n; i++) if (D.odaNo(Mi, bp[0] + (bp[2] - bp[0]) * i / n, bp[1], 0) !== o || D.odaNo(Mi, bp[0] + (bp[2] - bp[0]) * i / n, bp[3], 0) !== o) return false;
        if (BB.some(function (z) { return bin(b, [z[0], z[1] - z[4], z[2], z[3] + z[4]], 0.06); }) || dig.some(function (z) { return bin(b, z, 0.05); })) return false;
        CZ.forEach(function (z) { if (gec(bp, z[0], z[1])) bed += 1.5; }); if (en && bed >= en.b) return false; HB.forEach(function (h) { if (gec(bp, h[0], h[1])) bed += h[2]; }); if (!en || bed < en.b - 1e-9) en = { b: bed, p: p }; return false; });
      if (en) blok.forEach(function (i) { out[i] = [Y[i].x + en.p[0], Y[i].y + en.p[1]]; }); });
    return koy();
  }
  // v214: plan yazıları için boş yer arama. Engeller: linye, zayıf akım ve kolon hatları, lamba hatları, semboller, pano, mimari yazılar ve daha önce konan yazılar
  // v259 (kullanıcı onayı): elle taşınan yazı. pl.yaziYer[anahtar]: armatürde { d } sembole göre; hat yazısında { a, d }: a hattın o yazıya en yakın noktası, d yazının ondan uzaklığı.
  // Hat kayınca a yeni hattın en yakın noktasına geçer, yazı hattıyla birlikte gider. 1,5 m içinde hat kalmadıysa yazıyı yine program yerleştirir
  function yakinNok(P, p) { var en = null; P.forEach(function (s) { var dx = s[1][0] - s[0][0], dy = s[1][1] - s[0][1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - s[0][0]) * dx + (p[1] - s[0][1]) * dy) / l)) : 0, x = s[0][0] + dx * t, y = s[0][1] + dy * t, u = Math.hypot(x - p[0], y - p[1]); if (!en || u < en.u) en = { u: u, p: [x, y], dik: Math.abs(dy) > Math.abs(dx) }; }); return en; }
  function yaziElle(pl, k, P) { var z = (pl.yaziYer || {})[k]; if (!z || !z.a) return null; var n = yakinNok(P, z.a); if (!n || n.u > 1.5) return null; return { a: n.p, c: [n.p[0] + z.d[0], n.p[1] + z.d[1]], dik: n.dik }; }
  function hatParca(l, lam) { return ((l.rota && l.rota.parca) || []).filter(function (q) { return q.p && (lam ? q.t === 'D' : q.t === 'L'); }).map(function (q) { return q.p; }); }
  function yaziYeri(pl, Mi, L1, ZL, ofsM, sz, gosA, panoV, enH, YK) {   // enH (v243): ekranda yazının inebileceği en küçük yükseklik (m)
    var D = [], T = [], r = sz / 2, GN = 0.74;   // GN: harf genişliği / yazı yüksekliği (büyük harf yüksekliğine göre)
    var kose = function (x, y, w, h, rot) { var a = (rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(function (p) { return [x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c]; }); };
    var cak = function (A, B) { for (var z = 0; z < 2; z++) { var P = z ? B : A; for (var i = 0; i < P.length; i++) { var p = P[i], q = P[(i + 1) % P.length], nx = p[1] - q[1], ny = q[0] - p[0], L = Math.hypot(nx, ny); if (L < 1e-9) continue; var a1 = Infinity, a2 = -Infinity, b1 = Infinity, b2 = -Infinity; A.forEach(function (v) { var k = (v[0] * nx + v[1] * ny) / L; a1 = Math.min(a1, k); a2 = Math.max(a2, k); }); B.forEach(function (v) { var k = (v[0] * nx + v[1] * ny) / L; b1 = Math.min(b1, k); b2 = Math.max(b2, k); }); if (Math.min(a2, b2) - Math.max(a1, b1) < 0.004) return false; } } return true; };
    var ek = function (k, w, no) { var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity; k.forEach(function (p) { x1 = Math.min(x1, p[0]); x2 = Math.max(x2, p[0]); y1 = Math.min(y1, p[1]); y2 = Math.max(y2, p[1]); }); D.push({ k: k, w: w, no: no, b: [x1, y1, x2, y2] }); };
    var dog = function (a, b, w, no, kal) { var u = Math.hypot(b[0] - a[0], b[1] - a[1]); if (u < 1e-6) return; ek(kose((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, u + kal, kal, Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI), w, no); };
    L1.forEach(function (l) { ((l.rota && l.rota.parca) || []).forEach(function (q) { if (q.p && q.bel) { var by = cadM().belNok(q.p[0], q.p[1], q.bel, 8); for (var bi = 1; bi < by.length; bi++) dog(by[bi - 1], by[bi], 1.5, l.no, 0.012); } else if (q.p) dog(q.p[0], q.p[1], q.t === 'D' ? 1.5 : 3, l.no, q.t === 'D' ? 0.012 : 0.026); }); });
    ZL.forEach(function (z) { ((z.rota && z.rota.parca) || []).forEach(function (q) { if (q.p) dog(q.p[0], q.p[1], 2, 'z' + z.sis, 0.015); }); });
    (pl.semboller || []).forEach(function (q, i) { if (gosA && !gosA(q)) return; var g = (TUR[q.t] || {}).g, n = normal(q), o = ofsM[i] || 0; if (!n || (g === 'isik' && q.t !== 'aplik')) { ek(kose(q.x, q.y, r * 2.1, r * 2.1, 0), 3); return; }
      var v = g === 'anahtar' ? r * 3.6 : g === 'cihaz' ? r * 3.4 : q.t === 'aplik' ? r * 2.3 : g === 'zayif' ? r * 2 : r * 1.6, w = g === 'anahtar' ? r * 2 : r * 1.8; ek(kose(q.x + n[0] * (o + v / 2), q.y + n[1] * (o + v / 2), w, v, Math.atan2(n[1], n[0]) * 180 / Math.PI - 90), 3); });
    if (pl.pano && panoV !== false) { var pn = normal(pl.pano); if (pn) ek(kose(pl.pano.x + pn[0] * 0.1, pl.pano.y + pn[1] * 0.1, (function (e) { return 2 * Math.max(e.sol, e.sag); })(duzenM().panoEn(pl.pano, Math.max(1, L1.length))), 0.2, Math.atan2(pn[1], pn[0]) * 180 / Math.PI - 90), 4); }
    YK = YK || {}; (Mi && Mi.yazilar || []).forEach(function (y, yi) { if (yaziGizli(pl, y)) return; if (YK[yi]) y = { s: y.s, h: y.h, x: YK[yi][0], y: YK[yi][1] }; var h = Math.max(enH || 0, y.h ? Math.max(sz * 0.35, Math.min(y.h, sz * 0.8)) : sz * 0.55), w = String(y.s).length * h * GN; ek(kose(y.x + w / 2, y.y + h / 2, w, h, 0), 4); });
    // v241: yazı duvar çizgisinin üstüne gelmesin. Kestiği duvar çizgisi başına ceza, en çok 1,2
    var DV = Mi ? duvarlar(Mi).map(function (d) { return { k: [[d[0], d[1]], [d[2], d[3]]], b: [Math.min(d[0], d[2]), Math.min(d[1], d[3]), Math.max(d[0], d[2]), Math.max(d[1], d[3])] }; }) : [];
    var duv = function (K) { var t = 0; K.forEach(function (k) { var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity; k.forEach(function (p) { x1 = Math.min(x1, p[0]); x2 = Math.max(x2, p[0]); y1 = Math.min(y1, p[1]); y2 = Math.max(y2, p[1]); }); if (DV.some(function (e) { return !(e.b[0] > x2 || e.b[2] < x1 || e.b[1] > y2 || e.b[3] < y1) && dGec(k, e.k[0], e.k[1]); })) t += 0.6; }); return Math.min(1.2, t); };
    var dGec = function (k, a, b) { var t0 = 0, t1 = 1; for (var i = 0; i < k.length; i++) { var p = k[i], q = k[(i + 1) % k.length], f = function (r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); }, fa = f(a), fb = f(b); if (fa < 0 && fb < 0) return false; if (fa < 0) t0 = Math.max(t0, fa / (fa - fb)); else if (fb < 0) t1 = Math.min(t1, fa / (fa - fb)); } return t1 - t0 > 1e-6; };
    var o = { duv: duv, ek: ek, dog: dog, kose: kose, metin: function (x, y, s, h, rot) { return kose(x, y, String(s).length * h * GN, h * 1.1, rot); },
      puan: function (K, no) { var t = 0; K.forEach(function (k) { var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity; k.forEach(function (p) { x1 = Math.min(x1, p[0]); x2 = Math.max(x2, p[0]); y1 = Math.min(y1, p[1]); y2 = Math.max(y2, p[1]); }); D.forEach(function (e) { if (e.b[0] > x2 || e.b[2] < x1 || e.b[1] > y2 || e.b[3] < y1 || (no != null && e.no === no && e.w === 1.5)) return; if (cak(k, e.k)) t += e.w; }); }); return t; },
      sec: function (A, no) { var en = null; A.sort(function (a, b) { return a.bedel - b.bedel; }).some(function (a) { if (en && a.bedel >= en.p) return true; a.pu = o.puan(a.K, no); a.p = a.pu + a.bedel; if (!en || a.p < en.p - 1e-9) en = a; return false; }); return en; },
      koy: function (a) { a.K.forEach(function (k) { ek(k, 5); }); return a; } };
    return o;
  }
  // plan çizim ilkelleri (metre); opt: { sz, mimari: true/false, etiket, hizli (sürüklerken: güzergâh yerine dik açılı ön izleme) }
  // v217: paftaya yalnız bina alınır (bahçe, yol, otopark, kuzey oku kâğıdı büyütmesin). Kutu: odalar ve semboller + pay; kazanç azsa null
  function binaKutu(pl, Mi) {
    if (!Mi || pl.bina === false) return null; var O = odalar(Mi).filter(function (o) { return o.A >= 1; }); if (!O.length) return null;
    var k = { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 }, ek = function (x, y, p) { k.x1 = Math.min(k.x1, x - p); k.y1 = Math.min(k.y1, y - p); k.x2 = Math.max(k.x2, x + p); k.y2 = Math.max(k.y2, y + p); };
    O.forEach(function (o) { ek(o.x1, o.y1, 1); ek(o.x2, o.y2, 1); }); (pl.semboller || []).concat(pl.pano ? [pl.pano] : []).forEach(function (q) { if (isFinite(q.x) && isFinite(q.y)) ek(q.x, q.y, 1); });
    // kapalı oda bulunamayan ama adı yazılı yerler ve balkon / teras da kutuda kalır
    (Mi._odaYazi || Mi.yazilar || []).forEach(function (y) { if (yaziSinif(y.s) === 'oda' && !/otopark|bah[cç]e|avlu/.test(kucuk(y.s))) ek(y.x, y.y, 1.5); });
    k.x1 = Math.max(0, k.x1); k.y1 = Math.max(0, k.y1); k.x2 = Math.min(Mi.W, k.x2); k.y2 = Math.min(Mi.H, k.y2);
    return (k.x2 - k.x1) * (k.y2 - k.y1) < 0.8 * Mi.W * Mi.H ? k : null;
  }
  function kutuKirp(k, a) {   // Liang–Barsky: doğru parçasını kutuya kırpar
    var t0 = 0, t1 = 1, dx = a[2] - a[0], dy = a[3] - a[1], P = [[-dx, a[0] - k.x1], [dx, k.x2 - a[0]], [-dy, a[1] - k.y1], [dy, k.y2 - a[1]]];
    for (var i = 0; i < 4; i++) { var p = P[i][0], q = P[i][1]; if (Math.abs(p) < 1e-12) { if (q < 0) return null; continue; } var t = q / p; if (p < 0) { if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; } }
    return [a[0] + t0 * dx, a[1] + t0 * dy, a[0] + t1 * dx, a[1] + t1 * dy];
  }
  function gosterF(akim) { return function (q) { var T0 = TUR[q.t] || {}; return akim === 'ayd' ? T0.g === 'isik' || T0.g === 'anahtar' || T0.sis === 'acil' : akim === 'yangin' ? T0.sis === 'yangin' || q.t === 'yanpanel' : T0.g === 'zayif' ? akim !== 'kuvvet' : akim !== 'zayif'; }; }
  function planE(pl, Mi, opt) {
    opt = opt || {};
    // v215 (kullanıcı kararı): kuvvetli akım ve zayıf akım ayrı planlardadır. opt.akim: 'kuvvet' | 'zayif'; verilmezse ikisi birlikte. Güzergâhlar ortak hesaplanır, yalnız gösterim ayrılır
    // v227, v228: 'ayd' yalnız aydınlatma, 'yangin' yalnız yangın algılama paftası; güzergâh kuvvetli / zayıf akım paftasıyla aynı kalır
    var aydA = opt.akim === 'ayd', yanA0 = opt.akim === 'yangin', kvA = opt.akim !== 'zayif' && !yanA0, zyA = opt.akim !== 'kuvvet' && !aydA, gosA = gosterF(opt.akim);
    var E = [], sz = opt.sz || 0.35, L0 = linyeler(pl, { hizli: !!opt.hizli }, Mi), L1 = !kvA ? [] : aydA ? L0.filter(function (l) { return l.tur === 'isik'; }) : L0;
    // v239: yalnız ekranda: öğelere linye numarası (linye boya)
    var AKT = null; if (opt.soluk) E.push = function (e) { if (AKT != null && e.ln == null) e.ln = AKT; return Array.prototype.push.call(E, e); };
    var yK = opt.yazi === false ? {} : yaziKay(pl, Mi, L0, opt.hizli);   // oda yazısının kaydığı yer (yalnız gösterim)
    if (Mi && opt.mimari !== false) {
      if (Mi.resim) E.push({ t: 'R', k: 'TP_MIMARI', x: 0, y: 0, w: Mi.W, h: Mi.H, img: Mi.resim, c: '#9aa0a6', ci: 8 });   // v245: taranmış plan altlığı (PDF ve önizlemede; DXF'e girmez)
      var kK = opt.kirp || null; for (var i = 0; i < Mi.seg.length; i += 5) { var sK = [Mi.seg[i], Mi.seg[i + 1], Mi.seg[i + 2], Mi.seg[i + 3]]; if (kK && !(sK = kutuKirp(kK, sK))) continue; E.push({ t: 'L', k: 'TP_MIMARI', x1: sK[0], y1: sK[1], x2: sK[2], y2: sK[3], c: '#9aa0a6', ci: 8 }); }
      (Mi.yazilar || []).forEach(function (y, yi) { if (kK && (y.x < kK.x1 || y.x > kK.x2 || y.y < kK.y1 || y.y > kK.y2)) return; if (opt.yazi !== false && !yaziGizli(pl, y)) E.push({ t: 'T', k: 'TP_MIMARI', x: yK[yi] ? yK[yi][0] : y.x, y: yK[yi] ? yK[yi][1] : y.y, h: y.h ? Math.max(sz * 0.35, Math.min(y.h, sz * 0.8)) : sz * 0.55, s: y.s, rot: 0, c: '#8a9096', ci: 8 }); });
    }
    var pj = pl.stil === 'proje' && duzenM() ? duzenM().cizimProfil(pl) : null;   // v140: proje stili renk / katman / tip kodu
    var kitapK = { linye: 0.5, kolon: 0.6 };   // v203 (MEGEP 1.1): kuvvetli akım 0,4–0,5 mm, kolon 0,6 mm; lamba sortisi, sembol ve zayıf akım varsayılan ince çizgi (0,2 mm)
    var ofsM = {}, dotM = [], Tp0 = null, plT = rotaPl(pl), elN = pj ? kitapNo(pl) : null; if (pj && Mi && pl.pano && !opt.hizli) { try { Tp0 = duzenM().topoloji(plT, Mi); } catch (e) { Tp0 = null; } if (Tp0) { ofsM = Tp0.ofs || {}; dotM = Tp0.dot || []; } if ((L0.kay || []).length && dotM.length) dotM = dotM.map(function (p) { p = p.slice(); L0.kay.forEach(function (z) { if (Math.abs(p[z.k] - z.c) > 0.004 || p[1 - z.k] < z.a - 0.004 || p[1 - z.k] > z.b + 0.004) return; if (!L0.some(function (l) { return !l.manuel && l.rota && (l.rota.parca || []).some(function (q) { return q.p && q.t === 'L' && Math.abs(q.p[0][z.k] - z.c) < 0.004 && Math.abs(q.p[1][z.k] - z.c) < 0.004 && Math.min(q.p[0][1 - z.k], q.p[1][1 - z.k]) <= p[1 - z.k] + 0.004 && Math.max(q.p[0][1 - z.k], q.p[1][1 - z.k]) >= p[1 - z.k] - 0.004; }); })) p[z.k] = z.y; }); return p; }); }
    L1.forEach(function (l, li) {
      AKT = l.no; if (l.manuel) return;   // v176: elle çizilmiş linye cad katmanından çizilir (otomatik / şematik hat çizilmez)
      var c = l.renk, dd = l.tur === 'isik', dk = null;
      if (pj && l.rota && l.rota.parca) { var tk = l.tur === 'isik' ? 'isik' : l.tur === 'cihaz' ? 'ozel' : 'priz'; c = pj.renk[tk]; dd = false; dk = pj.katman[tk]; }
      var Lp = function (x1, y1, x2, y2) { if (Math.abs(x1 - x2) + Math.abs(y1 - y2) > 1e-6) { var e0 = { t: 'L', k: 'TP_LINYE', x1: x1, y1: y1, x2: x2, y2: y2, c: c[0], ci: c[1], d: dd }; if (dk) { e0.dk = dk; e0.lw = kitapK.linye; } E.push(e0); } };
      // yay: ekranda / PDF'te kısa doğru parçaları; ilk parça yayın açılarını ve parça sayısını taşır (DXF'te ilk ve son parçanın uçlarından tek ARC kurulur;
      // koordinat taşımadığı için pafta ölçekleme / kaydırma dönüşümlerinden etkilenmez)
      var Ya = function (q) { var a1 = q.a1, a2 = q.a2; if (a2 < a1) a2 += 360; var n = Math.max(6, Math.ceil((a2 - a1) / 5)), pr = null;
        for (var k = 0; k <= n; k++) { var aa = (a1 + (a2 - a1) * k / n) * Math.PI / 180, pt = [q.merkez[0] + q.r * Math.cos(aa), q.merkez[1] + q.r * Math.sin(aa)];
          if (pr) { var e1 = { t: 'L', k: 'TP_LINYE', x1: pr[0], y1: pr[1], x2: pt[0], y2: pt[1], c: c[0], ci: c[1], d: dd, arkParca: true }; if (dk) e1.dk = dk; if (k === 1) e1.ark = { a1: q.a1, a2: q.a2, n: n }; E.push(e1); } pr = pt; } };
      var etk = null;
      if (l.rota && l.rota.parca) {   // v138: proje stili (hol demeti); linye etiketi hat üstüne yazılmaz (numara pano çıkışında, aşama 5)
        l.rota.parca.forEach(function (q) { if (q.sap) return; if (q.t === 'L') Lp(q.p[0][0], q.p[0][1], q.p[1][0], q.p[1][1]); else if (q.t === 'D') { var n5 = E.length; Lp(q.p[0][0], q.p[0][1], q.p[1][0], q.p[1][1]); for (; n5 < E.length; n5++) { E[n5].ince = true; delete E[n5].lw; } } else if (q.t === 'Y') Ya(q); });
      } else if (l.rota) {   // duvar kenarından güzergâh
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
    // v233: çizerek bağlanan linyenin parçaları yazı yerleşimine otomatik linye gibi girer (numara, kesit, boru); hattı cad katmanı çizer
    if (elN) L1.forEach(function (l) { if (!l.manuel || !elN[l.no]) return; var P = []; pl.cad.hatlar.forEach(function (h) { if (!h.linye || h.linye.no !== l.no) return; for (var i = 1; i < h.pts.length; i++) P.push(h.lamba ? { t: 'D', tur: 'lamba', kisa: h.pts.length > 2 && h.pts.some(function (p, m) { var f = function (j) { return Math.hypot(h.pts[j][0] - h.pts[j - 1][0], h.pts[j][1] - h.pts[j - 1][1]); }; return m && m !== i && (f(m) > f(i) + 1e-9 || Math.abs(f(m) - f(i)) < 1e-9 && m < i); }), sem: (pl.semboller || []).findIndex(function (q) { return TUR[q.t] && TUR[q.t].g === 'isik' && h.pts.some(function (p) { return Math.hypot(p[0] - q.x, p[1] - q.y) < 0.01; }); }), bel: cadM() && cadM().belParca(h) === i ? h.bel : undefined, p: [h.pts[i - 1], h.pts[i]] } : { t: 'L', p: [h.pts[i - 1], h.pts[i]] }); }); l.rota = { parca: P }; });
    // v234: sembolün ayağı kendi hattına oturur (hat duvarla sembol arasından geçer); önünden başka hat geçiyorsa sapı onun dışına uzar
    var elOfs = {}, elSap = [], elDot = []; if (elN) { ofsM = Object.assign({}, ofsM); (pl.semboller || []).forEach(function (q, qi) {
      var T0 = TUR[q.t], n = T0 && T0.g !== 'zayif' && typeof q.l === 'number' ? normal(q) : null; if (!n || !(elN[q.l] || L0.kay && L0.kay.length || ofsM[qi])) return; var k = Math.abs(n[0]) > 0.7 ? 0 : 1, u = k ? q.x : q.y, H = [];
      L0.forEach(function (l) { ((l.rota && l.rota.parca) || []).forEach(function (z) { if (!z.p || z.t !== 'L' || Math.abs(z.p[0][k] - z.p[1][k]) > 0.004) return; var a = Math.min(z.p[0][1 - k], z.p[1][1 - k]), b = Math.max(z.p[0][1 - k], z.p[1][1 - k]), v = (z.p[0][k] - (k ? q.y : q.x)) * n[k]; if (b - a > 0.02 && a <= u + 0.03 && b >= u - 0.03 && v > 0.02 && v < 0.9) H.push({ v: v, no: l.no, a: a, b: b }); }); });
      var kn = H.filter(function (h) { return h.no === q.l && h.v < 0.6; }).sort(function (p, r) { return p.v - r.v; })[0], v0 = kn ? kn.v : elN[q.l] ? 0 : ofsM[qi] || 0, v = v0; if (!kn && !elN[q.l]) return;
      v = sapUzat(v0, H.map(function (h) { return h.v; }), sz, function () { var D = []; L0.forEach(function (l) { ((l.rota && l.rota.parca) || []).forEach(function (z) { if (z.p && z.t === 'L' && Math.abs(z.p[0][1 - k] - z.p[1][1 - k]) < 0.004) D.push([z.p[0][1 - k] - u, (z.p[0][k] - (k ? q.y : q.x)) * n[k], (z.p[1][k] - (k ? q.y : q.x)) * n[k]]); }); }); return D; }, T0.g === 'anahtar'); if (v > v0) { v += 0.05; elSap.push([[q.x + n[0] * v0, q.y + n[1] * v0], [q.x + n[0] * v, q.y + n[1] * v]]); }
      if (elN[q.l]) { elOfs[q.id] = [n[0] * v0, n[1] * v0]; if (kn && (T0.g === 'anahtar' || H.some(function (h) { return h.no === q.l && Math.abs(h.v - v0) < 0.005 && h.a < u - 0.05; }) && H.some(function (h) { return h.no === q.l && Math.abs(h.v - v0) < 0.005 && h.b > u + 0.05; }))) elDot.push([q.x + n[0] * v0, q.y + n[1] * v0]); }
      if (opt.iz) (opt.iz.sapV = opt.iz.sapV || {})[q.id] = v; if (v > 0) ofsM[qi] = v; else delete ofsM[qi]; });
      L1.forEach(function (l) { if (!l.manuel || !elN[l.no]) return; l.rota.parca.forEach(function (z) { if (z.t === 'L' && z.p.some(function (p) { return (pl.semboller || []).some(function (w) { var o = elOfs[w.id]; return o && Math.hypot(w.x - p[0], w.y - p[1]) < 0.005 && z.p.some(function (r) { return Math.hypot(w.x + o[0] - r[0], w.y + o[1] - r[1]) < 0.005 && r !== p; }); }); })) z.ayak = 1; /* v240: çizilmeyen sembol ayağına numara konmaz */ if (z.t !== 'D') return; z.p = z.p.map(function (p) { var q = (pl.semboller || []).filter(function (w) { return elOfs[w.id] && Math.hypot(w.x - p[0], w.y - p[1]) < 0.005; })[0]; return q ? [p[0] + elOfs[q.id][0], p[1] + elOfs[q.id][1]] : p; }); }); });
      elDot = elDot.concat(hatDugum(L1.filter(function (l) { return l.manuel && elN[l.no]; }), pl.pano)).filter(function (p, i, A) { return !A.slice(0, i).concat(dotM).some(function (r) { return Math.hypot(r[0] - p[0], r[1] - p[1]) < 0.045; }); }); elDot = elDot.filter(function (p) { return !(pl.semboller || []).some(function (q) { var o = elOfs[q.id], w = o ? Math.hypot(o[0], o[1]) : 0; if (w < 0.06) return false; var dx = p[0] - q.x, dy = p[1] - q.y, v = (dx * o[0] + dy * o[1]) / w; return Math.abs(dx * o[1] - dy * o[0]) / w < 0.012 && v > 0.02 && v < w - 0.03; }); });   /* v251: sembolün gizli ayağında nokta olmaz */ if (elDot.length) dotM = dotM.concat(elDot); if (opt.iz) { opt.iz.ofs = elOfs; opt.iz.dot = dotM; } }
    AKT = null; var ZL = opt.zayif !== false && zyA ? zayifHatlar(pl, Mi, { hizli: !!opt.hizli, kablo: opt.kablo }) : []; if (yanA0) ZL = ZL.filter(function (z) { return z.sis === 'yangin'; });
    var panoV = kvA || ZL.length > 0;   // zayıf akım planında da pano gösterilir: hat onun etrafından dolanır, zil ondan beslenir
    if (opt.iz) opt.iz.L = L1;
    var YY = null, tipY = {}, hepL = []; L1.forEach(function (l) { ((l.rota && l.rota.parca) || []).forEach(function (q) { if (q.p && q.t === 'L') hepL.push([q.p[0][0], q.p[0][1], q.p[1][0], q.p[1][1], l.no]); }); });
    // v203 (MEGEP Tablo 1.4 ve s. 50–51): her linyede eğik kılavuz ucunda numara, iletken sayısı kadar eğik çizgi, üstte kesit ve cins, altta boru; lamba sortisinde de aynı yazı
    if (pj && opt.etiket !== false && !opt.hizli) {
      var yh = Math.min(sz * 0.42, 0.1), hk = opt.hatKesit || function () { return null; }; YY = yaziYeri(pl, Mi, L1, ZL, ofsM, sz, gosA, panoV, opt.enH, yK);
      var cizg = function (x, y, rot, n, c, dk) { var ca = Math.cos((rot + 60) * Math.PI / 180), sa = Math.sin((rot + 60) * Math.PI / 180), cu = Math.cos(rot * Math.PI / 180), su = Math.sin(rot * Math.PI / 180); for (var i = 0; i < n; i++) { var u = (i - (n - 1) / 2) * yh * 0.45, px = x + cu * u, py = y + su * u; E.push({ t: 'L', k: 'TP_YAZI', dk: dk, x1: px - ca * yh * 0.55, y1: py - sa * yh * 0.55, x2: px + ca * yh * 0.55, y2: py + sa * yh * 0.55, c: c[0], ci: c[1], yz: 1 }); } };
      // yan (v241): 0 kesit üstte boru altta; 1 / -1: ikisi de hattın aynı yanında, alt alta (öbür yanda duvar varken)
      var yzO = function (x, y, rot, ust, h, yan) { var nx = -Math.sin(rot * Math.PI / 180), ny = Math.cos(rot * Math.PI / 180), o = yan ? (yan > 0 ? yh * 0.75 + (ust ? h * 1.4 : 0) : -yh * 0.75 - h - (ust ? 0 : h * 1.4)) : ust ? yh * 0.75 : -yh * 0.75 - h; return [x + nx * o, y + ny * o, nx, ny]; };
      var yzT = function (x, y, rot, t, ust, c, dk, h, yan, yt) { h = h || yh; var q = yzO(x, y, rot, ust, h, yan), X = q[0], Y = q[1]; E.push({ t: 'T', k: 'TP_YAZI', dk: dk, x: rot ? X - Math.cos(rot * Math.PI / 180) * t.length * h * 0.31 : X, y: rot ? Y - Math.sin(rot * Math.PI / 180) * t.length * h * 0.31 : Y, h: h, s: t, rot: rot, al: rot ? undefined : 'c', cx: X, c: c[0], ci: c[1], yz: 1, yt: yt }); };
      var kilavuz = function (a, b, c, dk, bos) { var u = Math.hypot(b[0] - a[0], b[1] - a[1]); if (u > bos + 0.05) E.push({ t: 'L', k: 'TP_YAZI', dk: dk, x1: a[0], y1: a[1], x2: b[0] + (a[0] - b[0]) * bos / u, y2: b[1] + (a[1] - b[1]) * bos / u, c: c[0], ci: c[1], yz: 1 }); };
      var yzK = function (x, y, rot, t, ust, h, yan) { var q = yzO(x, y, rot, ust, h, yan); return YY.metin(q[0] + q[2] * h / 2, q[1] + q[3] * h / 2, t, h, rot); };
      // v214: armatür tip yazıları önce yerleşir (lambanın altı, üstü, sağı, solu; boş olan)
      (pl.semboller || []).forEach(function (q, qi) { var T0 = TUR[q.t]; if (!T0 || T0.g !== 'isik' || q.t === 'spot' || !kvA) return; var ad0 = lambaAdet(q), w0 = +q.W > 0 ? +q.W : sy(pl.isikW) || 100, t = ad0 > 1 ? (pj.tipKod.avize || 'N') + '-' + ad0 + 'x' + w0 + 'W' : (pj.tipKod[q.t] ? pj.tipKod[q.t] + '-' : '') + w0 + 'W', r = sz / 2, th = Math.max(r * 0.62, opt.enH || 0), w = t.length * th * 0.74, n = normal(q), v = q.t === 'aplik' && n ? r * 1.4 + (ofsM[qi] || 0) : 0, x = q.x + (n ? n[0] * v : 0), y = q.y + (n ? n[1] * v : 0), A = [];
        [[0, -1, 0], [0, 1, 0.1], [1, 0, 0.2], [-1, 0, 0.25], [0.75, -1, 0.3], [-0.75, -1, 0.3], [0.75, 1, 0.35], [-0.75, 1, 0.35], [0, -1.6, 0.5], [0, 1.6, 0.55], [1.4, 0, 0.6], [-1.4, 0, 0.65], [1.1, -1.6, 0.7], [-1.1, -1.6, 0.7], [1.1, 1.6, 0.75], [-1.1, 1.6, 0.75], [0, -2.4, 0.9], [0, 2.4, 0.95], [2, 0, 1], [-2, 0, 1.05], [0, -3.3, 1.3], [0, 3.3, 1.35]].forEach(function (k) { var X = x + (k[1] ? k[0] * w * 0.7 : k[0] * (r * 1.2 + w / 2)), Y = y + (k[1] ? k[1] * (r * 1.15 + th * 0.85) : 0); var KT = [YY.metin(X, Y, t, th, 0)]; A.push({ x: X, y: Y, bedel: k[2] + YY.duv(KT), K: KT }); });   // v243: oda adı, alan yazısı ve duvar çizgisi üstüne gelmesin
        var eA = q.id && (pl.yaziYer || {})['t:' + q.id]; if (eA && eA.d) { var xE = q.x + eA.d[0], yE = q.y + eA.d[1]; tipY[qi] = YY.koy({ x: xE, y: yE, elle: 1, K: [YY.metin(xE, yE, t, th, 0)] }); return; }
        tipY[qi] = YY.koy(YY.sec(A)); });
      L1.forEach(function (l) { AKT = l.no; if (!l.rota || !l.rota.parca) return; var c = pj.renk[l.tur === 'isik' ? 'isik' : l.tur === 'cihaz' ? 'ozel' : 'priz'], dk = pj.katman.tip, nr = pj.renk.numara, nk = pj.katman.numara;
        var k = hk(l) || {}, rst = l.tur === 'priz3' || l.faz === 'RST', ks = String(k.kesit || '2.5').replace('.', ','), n = rst ? 5 : 3, ust = n + 'x' + ks + ' ' + (k.cins || 'NYA'), alt = (k.boru || 18) + ' PVC', yw = Math.max(ust.length * yh * 0.74, yh * 3), hn = yh * 1.25, A = [], B = [], no = String(l.no), pb = (no.length - 1) * hn * 0.55, gen = yw + yh * 3 + pb * 2;
        l.rota.parca.forEach(function (q) { if (q.t !== 'L' || q.tur === 'sorti' || q.ayak) return; var a = q.p[0], b = q.p[1], u = Math.hypot(b[0] - a[0], b[1] - a[1]); if (u < 0.1) return; var dx = (b[0] - a[0]) / u, dy = (b[1] - a[1]) / u, dik = Math.abs(dy) > Math.abs(dx), cu = dik ? 0 : 1, su = dik ? 1 : 0, rot = dik ? 90 : 0;
          // tam yazı: numara + kesit + boru, hattın iki yanında boş yer
          if (pl.hatYazi !== false && u >= gen) for (var m = 0, nm = Math.max(1, Math.floor((u - gen) / 0.15)); m <= nm; m++) { var t = u > gen ? gen / 2 + (u - gen) * m / nm : u / 2, px = a[0] + dx * t, py = a[1] + dy * t, ox = px + cu * yh * 1.2, oy = py + su * yh * 1.2, nx = px - cu * (yw / 2 + yh * 0.2 + pb), ny = py - su * (yw / 2 + yh * 0.2 + pb); [1, -1].forEach(function (yn) { var ux = nx + (dik ? -yn * yh * 1.3 : 0), uy = ny + (dik ? 0 : yn * yh * 1.3); [0, 1, -1].forEach(function (yan) { var KK = [yzK(ox, oy, rot, ust, true, yh, yan), yzK(ox, oy, rot, alt, false, yh, yan), YY.metin(ux, uy, no + ' ', hn, 0)], dv = YY.duv(KK); if (yan && dv) return; A.push({ ox: ox, oy: oy, rot: rot, nx: nx, ny: ny, ux: ux, uy: uy, yan: yan, bedel: Math.abs(t / u - 0.5) * 0.6 + (u < 2 ? 0.3 : 0) + (yn < 0 ? 0.1 : 0) + (yan ? 0.25 : 0) + dv, K: KK }); }); }); }
          // yalnız numara: kılavuz ucunda, demetin dışına çıkabilir
          for (var t2 = Math.min(0.1, u / 2); t2 <= u - Math.min(0.1, u / 2) + 1e-9; t2 += 0.12) { var qx = a[0] + dx * t2, qy = a[1] + dy * t2; [1, -1].forEach(function (yn) { [0.13, 0.19, 0.26, 0.34, 0.43, 0.53].forEach(function (g) { var ex = qx + (dik ? yn * g : g * 0.35), ey = qy + (dik ? g * 0.35 : yn * g), kx = qx + (ex - qx) * (1 - hn * 0.6 / g), ky = qy + (ey - qy) * (1 - hn * 0.6 / g); var KB = [YY.metin(ex, ey, no + ' ', hn, 0)]; B.push({ nx: qx, ny: qy, ux: ex, uy: ey, kx: kx, ky: ky, bedel: g * 1.6 + 0.15 * Math.abs(t2 / u - 0.5) + YY.duv(KB) * 0.5, g: g, K: KB }); }); }); } });
        var kes = function (o) { var say = 0; hepL.forEach(function (h) { if (h[4] === l.no) return; var x = function (p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); }, P = [o.nx, o.ny], Q = [o.kx, o.ky], R = [h[0], h[1]], S1 = [h[2], h[3]]; if (x(P, Q, R) * x(P, Q, S1) < 0 && x(R, S1, P) * x(R, S1, Q) < 0) say++; }); return say; };
        var y = A.length ? YY.sec(A, l.no) : null, tam = y && y.pu < 1.6;
        if (!tam) { B.forEach(function (o) { o.bedel += kes(o) * 0.45; }); y = B.length ? YY.sec(B, l.no) : null; } if (!y) return; var hp9 = pl.yaziYer ? hatParca(l) : null, eN = hp9 && yaziElle(pl, 'n:' + l.no, hp9), eK = hp9 && yaziElle(pl, 'k:' + l.no, hp9); if (!eN && !eK) YY.koy(y);
        if (eN) { y = Object.assign({}, y, { nx: eN.a[0], ny: eN.a[1], ux: eN.c[0], uy: eN.c[1] }); ek9(YY, y, no, hn); kilavuz(eN.a, eN.c, nr, nk, hn * 0.6); E.push({ t: 'T', k: 'TP_YAZI', dk: nk, x: y.ux, y: y.uy - hn / 2, h: hn, s: no, rot: 0, al: 'c', cx: y.ux, b: true, c: nr[0], ci: nr[1], yz: 1, no: l.no, yt: 'n:' + l.no }); }
        else { E.push({ t: 'L', k: 'TP_YAZI', dk: nk, x1: y.nx, y1: y.ny, x2: tam ? y.nx + (y.ux - y.nx) * 0.5 + (y.rot ? 0 : yh * 0.2) : y.kx, y2: tam ? y.ny + (y.uy - y.ny) * 0.5 + (y.rot ? yh * 0.2 : 0) : y.ky, c: nr[0], ci: nr[1], yz: 1 }); E.push({ t: 'T', k: 'TP_YAZI', dk: nk, x: y.ux, y: y.uy - hn / 2, h: hn, s: no, rot: 0, al: 'c', cx: y.ux, b: true, c: nr[0], ci: nr[1], yz: 1, no: l.no, yt: 'n:' + l.no }); if (eK) YY.ek(YY.metin(y.ux, y.uy, no + ' ', hn, 0), 5); }
        if (eK && pl.hatYazi !== false) { var rK = eK.dik ? 90 : 0; cizg(eK.a[0], eK.a[1], rK, n, c, dk); kilavuz(eK.a, eK.c, c, dk, eK.dik ? yh * 2.2 : yh * 2.2); yzT(eK.c[0], eK.c[1], rK, ust, true, c, dk, 0, 0, 'k:' + l.no); yzT(eK.c[0], eK.c[1], rK, alt, false, c, dk, 0, 0, 'k:' + l.no); YY.koy({ K: [yzK(eK.c[0], eK.c[1], rK, ust, true, yh), yzK(eK.c[0], eK.c[1], rK, alt, false, yh)] }); }
        else if (tam) { cizg(y.ox, y.oy, y.rot, n, c, dk); yzT(y.ox, y.oy, y.rot, ust, true, c, dk, 0, y.yan, 'k:' + l.no); yzT(y.ox, y.oy, y.rot, alt, false, c, dk, 0, y.yan, 'k:' + l.no); } });
      // lamba sortileri: normal 2, komütatör (avize) ve vaviyen 3 iletken (Şekil 2.6–2.9). v214: yazı hattın boş yerine konur; boş yer yoksa yalnız iletken çizgisi kalır, kesit lejantta yazar
      if (pl.hatYazi !== false) L1.forEach(function (l) { AKT = l.no; if (!l.rota || !l.rota.parca) return; var c = pj.renk.isik, dk = pj.katman.tip, h = yh * 0.85, YB = [], CZ = []; l.rota.parca.forEach(function (q) { if (q.t !== 'D' || q.kisa) return; var S1 = (pl.semboller || [])[q.sem] || {}, vv = q.tur === 'vaviyen' || l.rota.parca.some(function (w) { return w.tur === 'vaviyen' && w.sem === q.sem; }), ni = vv || S1.t === 'avize' || +S1.adet > 1 ? 3 : 2, dx = q.p[1][0] - q.p[0][0], dy = q.p[1][1] - q.p[0][1], u = Math.hypot(dx, dy); if (u < sz * 2.2) return; var egB = q.bel ? function (t) { var s0 = Math.max(-u / 2, Math.min(u / 2, q.bel)), R = (u * u / 4 + s0 * s0) / (2 * Math.abs(s0)), x0 = (t - 0.5) * u, h0 = (Math.sqrt(Math.max(0, R * R - x0 * x0)) - R + Math.abs(s0)) * (s0 > 0 ? 1 : -1); return [-dy / u * h0, dx / u * h0]; } : function () { return [0, 0]; }; var rot = Math.atan2(dy, dx) * 180 / Math.PI; if (rot > 90.01) rot -= 180; if (rot <= -89.99) rot += 180;
        var t1 = ni + 'x1,5 NYA', w1 = t1.length * h * 0.74, A = []; if (u >= w1 + sz * 1.4) for (var f = w1 / 2 + sz * 0.6; f <= u - w1 / 2 - sz * 0.6 + 1e-9; f += 0.08) { var eb = egB(f / u), x = q.p[0][0] + dx * f / u + eb[0], y = q.p[0][1] + dy * f / u + eb[1]; A.push({ x: x, y: y, bedel: Math.abs(f / u - 0.5) * 0.8, K: [yzK(x, y, rot, t1, true, h), yzK(x, y, rot, '14 PVC', false, h)] }); }
        var en = A.length ? YY.sec(A, l.no) : null; if (en && en.pu < 1.4) YB.push({ en: en, rot: rot, t1: t1, ni: ni, p: en.p - Math.min(3, u) * 0.1 }); CZ.push(function (yaz) { if (yaz) { var kD = 'd:' + l.no + ':' + ni, eD = pl.yaziYer ? yaziElle(pl, kD, hatParca(l, 1)) : null; if (eD) { cizg(en.x, en.y, rot, ni, c, dk); kilavuz(eD.a, eD.c, c, dk, h * 2.2); yzT(eD.c[0], eD.c[1], rot, t1, true, c, dk, h, 0, kD); yzT(eD.c[0], eD.c[1], rot, '14 PVC', false, c, dk, h, 0, kD); YY.koy({ K: [yzK(eD.c[0], eD.c[1], rot, t1, true, h), yzK(eD.c[0], eD.c[1], rot, '14 PVC', false, h)] }); return; } YY.koy(en); cizg(en.x, en.y, rot, ni, c, dk); yzT(en.x, en.y, rot, t1, true, c, dk, h, 0, kD); yzT(en.x, en.y, rot, '14 PVC', false, c, dk, h, 0, kD); return; } var Cz = []; for (var f2 = 0.2; f2 <= 0.801; f2 += 0.05) { var e3 = egB(f2), xb = q.p[0][0] + dx * f2 + e3[0], yb = q.p[0][1] + dy * f2 + e3[1]; Cz.push({ x: xb, y: yb, bedel: Math.abs(f2 - 0.5), K: [YY.kose(xb, yb, yh * 1.6, yh * 1.1, rot)] }); } var e2 = YY.koy(YY.sec(Cz, l.no)); cizg(e2.x, e2.y, rot, ni, c, dk); }); CZ[CZ.length - 1].en = en; });
        // v243: "2x1,5 NYA / 14 PVC" linye başına (iletken sayısı başına) bir kez, en boş yere yazılır; ötekilerde yalnız iletken çizgileri kalır
        var ilk = {}; YB.sort(function (a, b) { return a.p - b.p; }).forEach(function (y) { if (!ilk[y.ni]) ilk[y.ni] = y.en; }); CZ.forEach(function (f) { if (f.en && (f.en === ilk[2] || f.en === ilk[3])) f(true); }); CZ.forEach(function (f) { if (!(f.en && (f.en === ilk[2] || f.en === ilk[3]))) f(false); }); });
    }
    // v203 (MEGEP 2.2.1, s. 50–51): bina girişi: TEDAŞ beslemesi, ana pano (TA), topraklama elektrodu, KTK'ya gelen TELEKOM hattı ve kolon hattı
    AKT = null; var okG = !!(pl.giris && pl.giris.tip === 'ok'), Gb = pj && Mi && pl.pano && pl.giris && !okG && !opt.hizli ? duzenM().girisYeri(pl, Mi) : null, dkP = pj && pj.katman.pano, gy = opt.girisYazi || {};
    if (Gb) {
      var kR = ['#1f2a6b', 5], tR = ['#c92a2a', 1], yG = Math.min(sz * 0.45, 0.11), GP = function (u, v) { return [Gb.x + Gb.t[0] * u + Gb.n[0] * v, Gb.y + Gb.t[1] * u + Gb.n[1] * v]; }, cok = function (P, c, dk, lw, d) { for (var i = 1; i < P.length; i++) { var e = { t: 'L', k: 'TP_LINYE', dk: dk, x1: P[i - 1][0], y1: P[i - 1][1], x2: P[i][0], y2: P[i][1], c: c[0], ci: c[1], d: !!d }; if (lw) e.lw = lw; E.push(e); } };
      var solT = Math.abs(Gb.n[1]) > 0.3 ? Gb.t[0] < 0 : null, yaG = function (p, t, c, ust, solM) { if (!t || opt.etiket === false) return; var sol = solM == null ? Gb.n[0] < -0.3 : solM; E.push({ t: 'T', k: 'TP_YAZI', dk: pj.katman.tip, x: sol ? p[0] - t.length * yG * 0.8 : p[0], y: p[1] + (ust || 0) * yG, h: yG, s: t, rot: 0, c: c[0], ci: c[1], yz: 1 }); };
      var a0 = GP(-0.27, 0.09), a1 = GP(0.27, 0.09), a2 = GP(0.27, 0.27), a3 = GP(-0.27, 0.27), am = GP(0, 0.18); if (kvA) { [[a0, a1], [a1, a2], [a2, a3], [a3, a0]].forEach(function (k) { E.push({ t: 'L', k: 'TP_PANO', dk: dkP, x1: k[0][0], y1: k[0][1], x2: k[1][0], y2: k[1][1] }); }); E.push({ t: 'F', k: 'TP_PANO', dk: dkP, p: [a0, am, a3] }); E.push({ t: 'F', k: 'TP_PANO', dk: dkP, p: [a1, am, a2] });
      var ted = [GP(0.27, 0.18), GP(0.85, 0.18), GP(0.85, 1.35)]; cok(ted, kR, dkP, kitapK.kolon); var tdP = solT == null ? GP(0.85, 0.35) : [GP(0.85, 0)[0] + (solT ? -0.08 : 0.08), GP(0, 0.75)[1]]; yaG(tdP, 'TEDAŞ', kR, 0.5, solT); yaG(tdP, gy.anaKolon, kR, -1.5, solT);
      var tp0 = GP(0.12, 0.27), tp1 = GP(0.12, 0.85), tp2 = GP(0.42, 0.85); cok([GP(0.42 - 0.3, 0.27), tp1], tR, pj.katman.sembol, 0, true); [0.16, 0.1, 0.05].forEach(function (w, i) { var a = GP(0.12 - w, 0.85 + i * 0.05), b = GP(0.12 + w, 0.85 + i * 0.05); cok([a, b], tR, pj.katman.sembol, 0); }); yaG(GP(0.12, 1.05), gy.toprak, tR, Gb.n[1] < -0.3 ? -1.4 : Math.abs(Gb.n[1]) > 0.3 ? 0.4 : -0.4);
      } if (Gb.ktk && zyA) { var kq = Gb.ktk, kn = normal(kq) || Gb.n, dis = kn[0] * Gb.n[0] + kn[1] * Gb.n[1] > 0.5 ? 0.2 : (Gb.kal || 0.2) + 0.02, k1 = [kq.x + Gb.n[0] * dis, kq.y + Gb.n[1] * dis], k2 = [kq.x + Gb.n[0] * 1.25, kq.y + Gb.n[1] * 1.25]; cok([k1, k2], tR, pj.katman.zayif, 0, true); var tlS = solT == null ? null : !solT, tlP = [kq.x + Gb.n[0] * 0.4 + (tlS == null ? 0 : tlS ? -0.06 : 0.06), kq.y + Gb.n[1] * 0.4]; yaG(tlP, 'TELEKOM', tR, 0.4, tlS); yaG(tlP, gy.telefon, tR, -1.3, tlS); }
      if (kvA) cok(Gb.kolon, kR, dkP, kitapK.kolon); if (kvA && Gb.kolon.length > 1 && gy.kolon) { var ku = null; Gb.kolon.forEach(function (p, i) { if (!i) return; var q = Gb.kolon[i - 1], u = Math.hypot(p[0] - q[0], p[1] - q[1]); if (!ku || u > ku.u) ku = { u: u, p: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], dik: Math.abs(p[0] - q[0]) < 1e-6 }; }); var kt9 = gy.kolon; E.push({ t: 'T', k: 'TP_YAZI', dk: pj.katman.tip, x: ku.dik ? ku.p[0] - yG * 0.5 : ku.p[0], y: ku.dik ? ku.p[1] - kt9.length * yG * 0.31 : ku.p[1] - yG * 1.5, h: yG, s: kt9, rot: ku.dik ? 90 : 0, al: ku.dik ? undefined : 'c', cx: ku.p[0], c: kR[0], ci: kR[1], yz: 1 }); }
    }
    // v218 (kullanıcı isteği): sayaç panosundan beslenen daire / kat: panoya yalnız giriş oku ve besleme yazısı. Yer: pl.giris.yer 0 arkadan, 1–2 yandan; verilmezse en boş yan
    if (okG && pj && Mi && pl.pano && kvA && !opt.hizli) {
      var nG = normal(pl.pano) || [0, 1], tG = [nG[1], -nG[0]], eG = duzenM().panoEn(pl.pano, L0.length), wG = 0, dG = duzenM().cizimProfil ? 0.1 : 0.1, bG = 1.25, y1G = String(pl.giris.yazi || '').trim() || 'SAYAÇ PANOSUNDAN', y2G = gy.kolon || '', hG = Math.min(sz * 0.45, 0.11), cG = ['#1f2a6b', 5];
      bG = Math.max(bG, Math.max(y1G.length, y2G.length) * hG * 0.72 + 0.25); var ucG = function (k) { return k === 0 ? [[pl.pano.x, pl.pano.y], [-nG[0], -nG[1]]] : [[pl.pano.x + tG[0] * (k === 1 ? eG.sag : -eG.sol) + nG[0] * dG, pl.pano.y + tG[1] * (k === 1 ? eG.sag : -eG.sol) + nG[1] * dG], [tG[0] * (k === 1 ? 1 : -1), tG[1] * (k === 1 ? 1 : -1)]]; };
      var puG = function (k) { var u = ucG(k), pu = k === 0 ? 0.5 : 0, kX = u[0][0] + u[1][0] * bG, kY = u[0][1] + u[1][1] * bG, dsG = duzenM().disMi(Mi, kX, kY), isG = false; for (var f0 = 0.3; f0 <= bG; f0 += 0.2) { var o0 = odalar(Mi).filter(function (o) { return /BANYO|WC|TUVALET|DUŞ|LAVABO/i.test(o.isim || o.ad || '') && o.i === duzenM().odaNo(Mi, u[0][0] + u[1][0] * f0, u[0][1] + u[1][1] * f0, 0); }); if (o0.length) isG = true; } if (dsG) pu -= 6; if (isG) pu += 6; /* besleme dışarıdan / merdivenden gelir, banyodan geçmez */ for (var f = 0.1; f <= bG; f += 0.1) { var x = u[0][0] + u[1][0] * f, y = u[0][1] + u[1][1] * f; hepL.forEach(function (d) { var dx = d[2] - d[0], dy = d[3] - d[1], l2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((x - d[0]) * dx + (y - d[1]) * dy) / l2)); if (Math.hypot(d[0] + t * dx - x, d[1] + t * dy - y) < 0.2) pu += 1; }); (pl.semboller || []).forEach(function (q) { if (gosA(q) && Math.hypot(q.x - x, q.y - y) < 0.35) pu += 1; }); if (k && f < bG && duvarlar(Mi).some(function (d) { var t = Math.max(0, Math.min(1, ((x - d[0]) * (d[2] - d[0]) + (y - d[1]) * (d[3] - d[1])) / (d[4] * d[4]))); return Math.hypot(d[0] + t * (d[2] - d[0]) - x, d[1] + t * (d[3] - d[1]) - y) < 0.04; })) pu += 1.5; } return pu; };
      var kG = [0, 1, 2].indexOf(pl.giris.yer) >= 0 ? pl.giris.yer : [0, 1, 2].map(function (k) { return [puG(k), k]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; })[0][1], uG = ucG(kG), pU = uG[0], vG = uG[1], sG = [-vG[1], vG[0]], kuy = [pU[0] + vG[0] * bG, pU[1] + vG[1] * bG], bas9 = [pU[0] + vG[0] * 0.2, pU[1] + vG[1] * 0.2];
      E.push({ t: 'L', k: 'TP_LINYE', dk: dkP, x1: kuy[0], y1: kuy[1], x2: bas9[0], y2: bas9[1], c: cG[0], ci: cG[1], lw: kitapK.kolon }); E.push({ t: 'F', k: 'TP_LINYE', dk: dkP, p: [pU, [bas9[0] + sG[0] * 0.07, bas9[1] + sG[1] * 0.07], [bas9[0] - sG[0] * 0.07, bas9[1] - sG[1] * 0.07]], c: cG[0], ci: cG[1] });
      var mG = [(bas9[0] + kuy[0]) / 2, (bas9[1] + kuy[1]) / 2], dikG = Math.abs(vG[1]) > 0.7, yzG = function (s, ust) { if (!s) return; var o = ust ? 0.06 : -0.06 - hG; E.push({ t: 'T', k: 'TP_YAZI', dk: pj.katman.tip, x: dikG ? mG[0] - o - 0 : mG[0], y: dikG ? mG[1] - s.length * hG * 0.31 : mG[1] + o, h: hG, s: s, rot: dikG ? 90 : 0, al: dikG ? undefined : 'c', cx: mG[0], c: cG[0], ci: cG[1], yz: 1 }); }; yzG(y1G, true); yzG(y2G, false);
    }
    // pano adları daire içinde (Tablo 1.4 "tablo numarası"): ana tablo TA, tali tablo T1
    if (pj && pl.pano && panoV && opt.etiket !== false && !opt.hizli) { var pnA = normal(pl.pano) || [0, 1], eA = duzenM().panoEn(pl.pano, L0.length), yanA = Gb && Gb.yan ? -Gb.yan : -1, gA = yanA > 0 ? eA.sag : eA.sol, ad9 = function (x, y, t) { var rA = Math.max(0.085, Math.min(sz * 0.45, 0.13)); E.push({ t: 'C', k: 'TP_YAZI', dk: pj.katman.numara, x: x, y: y, r: rA, c: pj.renk.numara[0], ci: pj.renk.numara[1] }); E.push({ t: 'T', k: 'TP_YAZI', dk: pj.katman.numara, x: x, y: y - rA * 0.4, h: rA * 0.8, s: t, rot: 0, al: 'c', cx: x, c: pj.renk.numara[0], ci: pj.renk.numara[1], yz: 1 }); };
      var pA = [pl.pano.x + pnA[1] * yanA * (gA + 0.14) + pnA[0] * 0.12, pl.pano.y - pnA[0] * yanA * (gA + 0.14) + pnA[1] * 0.12]; if (YY) { var aP = []; if (okG && kuy && pU) { [0, 0.06, 0.14].forEach(function (z) { YY.dog([kuy[0] + sG[0] * z, kuy[1] + sG[1] * z], [pU[0] + sG[0] * z, pU[1] + sG[1] * z], 3, 'kolon', 0.05); }); } if (Gb && kvA) Gb.kolon.forEach(function (p, i) { if (i) YY.dog(Gb.kolon[i - 1], p, 3, 'kolon', 0.03); }); [yanA, -yanA].forEach(function (yn, i) { [[0.14, 0.12, 0], [0.14, -0.12, 0.3], [0.3, 0.12, 0.4], [0.3, -0.12, 0.5], [-0.12, -0.17, 0.6], [-0.3, -0.17, 0.7]].forEach(function (k) { var gY = yn > 0 ? eA.sag : eA.sol, x = pl.pano.x + pnA[1] * yn * (gY + k[0]) + pnA[0] * k[1], y = pl.pano.y - pnA[0] * yn * (gY + k[0]) + pnA[1] * k[1]; aP.push({ x: x, y: y, bedel: k[2] + i * 0.2, K: [YY.kose(x, y, 0.19, 0.19, 0)] }); }); }); var eP = YY.koy(YY.sec(aP)); pA = [eP.x, eP.y]; }
      ad9(pA[0], pA[1], opt.panoAd || pl.panoAd || 'T1'); if (Gb && kvA) { var ta = [Gb.x - Gb.t[0] * 0.4 + Gb.n[0] * 0.42, Gb.y - Gb.t[1] * 0.4 + Gb.n[1] * 0.42]; ad9(ta[0], ta[1], 'TA'); } }
    // zayıf akım hatları: sisteme göre renk, kesikli çizgi (TP_ZAYIF_HAT)
    if (opt.zayif !== false) ZL.forEach(function (z) {
      var c = z.renk, Lz = function (x1, y1, x2, y2) { if (Math.abs(x1 - x2) + Math.abs(y1 - y2) > 1e-6) E.push({ t: 'L', k: 'TP_ZAYIF_HAT', x1: x1, y1: y1, x2: x2, y2: y2, c: c[0], ci: c[1], d: true }); };
      if (z.rota && z.rota.parca) {   // v142: proje stili zayıf akım demeti: sürekli çizgi, sistem rengi, DXF'te zayıf akım katmanı
        z.rota.parca.forEach(function (q) { if (q.t === 'L') E.push({ t: 'L', k: 'TP_ZAYIF_HAT', dk: pj ? (pj.katman['zayif_' + z.sis] || pj.katman.zayif) : undefined, x1: q.p[0][0], y1: q.p[0][1], x2: q.p[1][0], y2: q.p[1][1], c: c[0], ci: c[1], d: z.sis === 'telefon' }); });
        if (z.sis === 'telefon' && YY && pl.hatYazi !== false) { var yh1 = Math.min(sz * 0.36, 0.085), tx1 = z.kablo + ' · 14 PVC', gT = tx1.length * yh1 * 0.74, aT = []; z.rota.parca.forEach(function (q) { if (q.t !== 'L') return; var p = q.p[0], w = q.p[1], u = Math.hypot(w[0] - p[0], w[1] - p[1]), dik = Math.abs(w[1] - p[1]) > Math.abs(w[0] - p[0]); if (u < 0.9) return; for (var f = 0.15; f <= 0.851; f += 0.05) [1, -1].forEach(function (yn) { var x = p[0] + (w[0] - p[0]) * f + (dik ? -yn * yh1 : 0), y = p[1] + (w[1] - p[1]) * f + (dik ? 0 : yn * yh1); aT.push({ x: x, y: y, dik: dik, bedel: Math.abs(f - 0.5) * 0.5 + (yn < 0 ? 0.05 : 0) + (u < gT ? 1 : 0), K: [YY.metin(x, y, tx1, yh1, dik ? 90 : 0)] }); }); });
          var eT = aT.length ? YY.sec(aT) : null; if (eT) { YY.koy(eT); E.push({ t: 'T', k: 'TP_YAZI', dk: pj && pj.katman.tip, x: eT.dik ? eT.x + yh1 * 0.5 : eT.x, y: eT.dik ? eT.y - tx1.length * yh1 * 0.31 : eT.y - yh1 * 0.5, h: yh1, s: tx1, rot: eT.dik ? 90 : 0, al: eT.dik ? undefined : 'c', cx: eT.x, c: c[0], ci: c[1], yz: 1 }); } }
      } else if (z.rota) {
        z.rota.yollar.forEach(function (p) { for (var k = 1; k < p.length; k++) Lz(p[k - 1][0], p[k - 1][1], p[k][0], p[k][1]); });
        z.rota.dug.forEach(function (k) { Lz(k[0][0], k[0][1], k[1][0], k[0][1]); Lz(k[1][0], k[0][1], k[1][0], k[1][1]); });
        var en = null; z.rota.yollar.forEach(function (p) { for (var k = 1; k < p.length; k++) { var ln = Math.abs(p[k][0] - p[k - 1][0]) + Math.abs(p[k][1] - p[k - 1][1]); if (!en || ln > en[2]) en = [p[k - 1], p[k], ln]; } });
        if (en && opt.etiket !== false) E.push({ t: 'T', k: 'TP_YAZI', x: (en[0][0] + en[1][0]) / 2, y: (en[0][1] + en[1][1]) / 2 - sz * 0.55, h: sz * 0.36, s: z.kablo, rot: 0, al: 'c', cx: (en[0][0] + en[1][0]) / 2, c: c[0], ci: c[1] });
      }
    });
    if (pj && kvA && !opt.hizli && Mi && pl.pano && duzenM()) { var Ts = null; try { Ts = duzenM().topoloji(plT, Mi); } catch (e) { } ((Ts && Ts.sap) || []).concat(elSap).forEach(function (q) { E.push({ t: 'L', k: 'TP_SEMBOL', dk: pj.katman.sembol, x1: q[0][0], y1: q[0][1], x2: q[1][0], y2: q[1][1], c: pj.renk.sembol[0], ci: pj.renk.sembol[1] }); }); }   // v218: uzatılan sembol sapları
    var st = pl.stil === 'proje' ? 'proje' : '';
    var isikW0 = sy(pl.isikW) || 100;
    (pl.semboller || []).forEach(function (q, qi) { AKT = typeof q.l === 'number' ? q.l : null; if (!gosA(q)) return; var T0 = TUR[q.t] || {}, n0 = E.length, ek = null; if (ofsM[qi] && q.r != null) { var nO = normal(q); q = Object.assign({}, q, { x: q.x + nO[0] * ofsM[qi], y: q.y + nO[1] * ofsM[qi] }); }
      // v145: çok lambalı armatür (avize): tip yazısı tipKod.avize + adet x güç (örn. N3x20W)
      var ad0 = lambaAdet(q), w0 = +q.W > 0 ? +q.W : isikW0;
      if (pj && T0.g === 'isik') ek = { tip: { s: ad0 > 1 ? (pj.tipKod.avize || 'N') + '-' + ad0 + 'x' + w0 + 'W' : (pj.tipKod[q.t] ? pj.tipKod[q.t] + '-' : '') + w0 + 'W', c: pj.renk.tip, k: pj.katman.tip, yer: tipY[qi], yt: q.id && tipY[qi] ? 't:' + q.id : undefined }, avize: ad0 > 1, islak: q.t === 'aplik' && Mi && duzenM().islakMi((duzenM().odaHarita(Mi)[duzenM().sortiOda(Mi, q)] || {}).isim) };
      sembolE(E, q, sz, pj && T0.g !== 'zayif' ? pj.renk.sembol : T0.g === 'zayif' ? (T0.sis === 'kutu' || T0.sis === 'acil' ? ['#333333', 7] : ZSIS[T0.sis].renk) : q.l ? renk(q.l) : ['#333333', 7], st, ek);
      if (pj && T0.g !== 'zayif') for (var i0 = n0; i0 < E.length; i0++) if (!E[i0].dk && E[i0].k === 'TP_SEMBOL') E[i0].dk = pj.katman.sembol;
      if (opt.soluk && T0.g !== 'zayif' && typeof q.l !== 'number') for (var i3 = n0; i3 < E.length; i3++) E[i3].soluk = 1; });
    AKT = null; if (opt.adres) {   // v228: cihaz adresleri sembolün boş yanına
      var yA = yaziYeri(pl, Mi, L1, ZL, ofsM, sz, gosA, panoV, 0, yK), hA = sz * 0.42; (pl.semboller || []).forEach(function (q, i) { var a = opt.adres[i]; if (!a) return; var n = normal(q), v = n ? sz * 0.5 + (ofsM[i] || 0) : 0, x = q.x + (n ? n[0] * v : 0), y = q.y + (n ? n[1] * v : 0), w = a.length * hA * 0.74, en = yA.koy(yA.sec([[1, 0, 0], [0, -1, 0.05], [0, 1, 0.1], [-1, 0, 0.15], [1, 0.8, 0.2], [1, -0.8, 0.2], [-1, 0.8, 0.3], [-1, -0.8, 0.3], [0, -1.7, 0.4], [0, 1.7, 0.45]].map(function (k) { var X = x + k[0] * (sz * 0.6 + w / 2), Y = y + k[1] * (sz * 0.6 + hA * 0.7); return { x: X, y: Y, bedel: k[2], K: [yA.metin(X, Y, a, hA, 0)] }; })));
        E.push({ t: 'T', k: 'TP_YAZI', x: en.x, y: en.y - hA * 0.4, h: hA, s: a, rot: 0, al: 'c', cx: en.x, c: '#222222', ci: 7, b: true }); });
    }
    if (pl.cad && cadM() && kvA && (!aydA || elN)) { var isikN = {}; if (aydA) L1.forEach(function (l) { isikN[l.no] = 1; }); cadM().planE(E, pl, sz, elN ? Object.assign({}, opt, { kitapNo: elN, kitapOfs: elOfs, kitapTur: L1.reduce(function (o, l) { o[l.no] = l.tur; return o; }, {}), kitapPj: pj, kitapLw: kitapK.linye, yalnizNo: aydA ? isikN : null }) : opt, panoE); }   // v176: elle çizilen hatlar, düğümler, bağlantı noktaları, ek panolar (ELEKTRIK_* katmanları)
    if (pl.cad && pl.cad.serbest && serbestM() && opt.serbest !== false) serbestM().planE(E, pl, sz, opt);   // v184: serbest çizim nesneleri (hesaba girmez; ekran, PDF ve DXF'te görünür)
    // v137: buatlar (dolu küçük daire; 1/50'de ≈ 5,6 cm çap)
    var btl = (pl.buatlar || []).concat(pj ? (pl.semboller || []).filter(function (q) { return TUR[q.t] && TUR[q.t].g === 'anahtar' && !q.buat && q.r != null; }) : []); if (dotM.length) btl = dotM.map(function (p) { return { x: p[0], y: p[1] }; });   // v200: buatı olmayan (elle ya da DXF'ten gelen) anahtarın buatı da gösterilir
    if (kvA) btl.forEach(function (b) { var n1 = E.length; buatE(E, b, sz); if (pj) for (var i1 = n1; i1 < E.length; i1++) E[i1].dk = pj.katman.buat; });
    if (pl.pano && panoV) { var n2 = E.length; if (pj) panoE(E, pl.pano, sz, duzenM().panoEn(pl.pano, L0.length), duzenM().PROFIL.panoDer); else panoE(E, pl.pano, sz); if (pj) for (var i2 = n2; i2 < E.length; i2++) E[i2].dk = pj.katman.pano; }
    // kat geçişleri: üst / alt kattaki linyelerin panodan geldiği düşey geçiş (her katta bir işaret)
    var gc = {}; L1.forEach(function (l) { ((l.rota && l.rota.gecisler) || []).forEach(function (g) { var k = g.bolge; (gc[k] = gc[k] || { g: g, no: [] }).no.push(l.no); }); });
    if (!opt.hizli) Object.keys(gc).forEach(function (k) { var g = gc[k].g; gecisE(E, g.x, g.y, sz, 'Kat geçişi · ' + g.ad + ' panosundan · L' + gc[k].no.join(', L')); gecisE(E, g.izx, g.izy, sz, 'Kat geçişi · L' + gc[k].no.join(', L')); });
    if (opt.soluk) delete E.push; return E;
  }
  function gecisE(E, x, y, sz, yazi) {
    var r = sz * 0.32, c = '#111111';
    E.push({ t: 'C', k: 'TP_GECIS', x: x, y: y, r: r, c: c, ci: 7 });
    E.push({ t: 'L', k: 'TP_GECIS', x1: x - r * 0.7, y1: y - r * 0.7, x2: x + r * 0.7, y2: y + r * 0.7, c: c, ci: 7 });
    E.push({ t: 'L', k: 'TP_GECIS', x1: x - r * 0.7, y1: y + r * 0.7, x2: x + r * 0.7, y2: y - r * 0.7, c: c, ci: 7 });
    E.push({ t: 'T', k: 'TP_YAZI', x: x + r * 1.4, y: y - sz * 0.15, h: sz * 0.36, s: yazi, rot: 0, c: c, ci: 7 });
  }
  // pafta bloğu: ölçekli plan (mm) + başlık + lejant + linye tablosu
  function paftaBloklar(pl, Mi, olcek, akim) {   // akim (v215): 'kuvvet' | 'zayif' ayrı pafta; verilmezse eskisi gibi birlikte
    var aydP = akim === 'ayd', yanP = akim === 'yangin', kvP = akim !== 'zayif' && !yanP, zyP = akim !== 'kuvvet' && !aydP, gosP = gosterF(akim);
    var kK = binaKutu(pl, Mi), ol = +olcek || (Math.max(kK ? kK.x2 - kK.x1 : Mi ? Mi.W : 10, kK ? kK.y2 - kK.y1 : Mi ? Mi.H : 10) > 30 ? 100 : 50), s = 1000 / ol, sz = (pl.stil === 'proje' ? 4 : 3.2) / s;
    var E = planE(pl, Mi, { sz: sz, kablo: pl._zkablo, hatKesit: pl._hatKesit, girisYazi: pl._girisYazi, panoAd: pl._panoAd, akim: akim, adres: pl._adres, serbest: kvP, kirp: kK }).map(function (e) { var o = Object.assign({}, e); ['x', 'y', 'x1', 'y1', 'x2', 'y2', 'w', 'h', 'r', 'cx'].forEach(function (k) { if (typeof o[k] === 'number') o[k] *= s; }); if (o.p) o.p = o.p.map(function (q) { return [q[0] * s, q[1] * s]; }); return o; });
    var W = (Mi ? Mi.W : 10) * s, bsX = kK ? kK.x1 * s : 0, bsY = (kK ? kK.y2 : Mi ? Mi.H : 10) * s;
    if (pl._ankraj && kvP && serbestM()) {   // v184: DXF geri okuma için iki görünmez (0,2 mm) ankraj yazısı: plan (0,0) ve (X,0); kâğıt konumu ve küçültme dönüşte ölçeği verir
      var Sb = serbestM(), aW = Math.max(1, Math.min(10, Math.floor((Mi ? Mi.W : 10) * 10) / 10));
      [[0, 0], [aW, 0]].forEach(function (q) { E.push({ t: 'T', k: 'TP_YAZI', dk: Sb.ANKRAJ_KATMAN, x: q[0] * s, y: q[1] * s, h: 0.2, s: Sb.ankrajMetni(pl.id, q[0], q[1]), rot: 0, c: '#ffffff', ci: 7 }); });
    }
    E.push({ t: 'T', k: 'SEMA_BASLIK', x: bsX, y: bsY + 6, h: 3.2, s: (pl.ad || 'KAT PLANI').toLocaleUpperCase('tr') + ' ' + (akim === 'kuvvet' ? 'KUVVETLİ AKIM' : akim === 'zayif' ? 'ZAYIF AKIM' : aydP ? 'AYDINLATMA' : yanP ? 'YANGIN ALGILAMA' : 'ELEKTRİK') + ' TESİSAT PLANI', rot: 0, b: true });
    E.push({ t: 'T', k: 'SEMA_YAZI', x: bsX, y: bsY + 2, h: 1.8, s: 'Ölçek 1/' + ol + (pl.aboneAd ? ' · ' + pl.aboneAd + ' panosu' : ''), rot: 0 });
    // lejant
    var Lj = [], y = 0, T = function (x, yy, h, s2, b) { Lj.push({ t: 'T', k: 'SEMA_YAZI', x: x, y: yy, h: h, s: s2, rot: 0, b: !!b }); };
    // gece fikir 2026-12-31: istenirse (pl.lejantH) sembol adının yanına yerden montaj yüksekliği. Değer TUR.h: kablo metrajında kullanılan yükseklikle aynıdır, tavan armatüründe yazılmaz
    var yuk = function (k) { var h = pl.lejantH ? TUR[k].h : null; return h ? ', h = ' + (Math.round(h * 100) / 100).toFixed(2).replace('.', ',') + ' m' : ''; };
    T(0, 3, 2.2, 'LEJANT', true); y = -2;
    var kul = {}; (pl.semboller || []).forEach(function (q) { if (gosP(q)) kul[q.t] = 1; });
    var ZH = zyP ? zayifHatlar(pl, Mi, { kablo: (pl._zkablo || {}) }) : []; if (yanP) ZH = ZH.filter(function (z) { return z.sis === 'yangin'; });
    if (kvP || ZH.length) { panoE(Lj, { x: 3, y: y }, 3.2); T(8, y - 0.7, 1.6, 'Daire / alt pano'); y -= 5.5; }
    var pjL = pl.stil === 'proje' && duzenM() ? duzenM().cizimProfil(pl) : null;   // v140: proje stilinde lejant da elle çizim düzeninde (renk türe göre, sürekli çizgi)
    Object.keys(TUR).filter(function (k) { return kul[k]; }).forEach(function (k) { var g0 = TUR[k].g;
      if (pjL) {   // v203: satır yüksekliği ve sembol tabanı türe göre; sembol yazıyla aynı hizada ortalanır, komşu satıra taşmaz. Armatürün tip harfi yanındaki yazıda
        var duv0 = g0 !== 'isik' || k === 'aplik', yks = k === 'aplik' ? 3.6 : g0 === 'anahtar' ? 4.9 : g0 === 'cihaz' ? 5 : g0 === 'isik' ? 3.4 : 3.1, sat = yks + 2.4, yo = y + 2.75 - sat / 2, zs0 = g0 === 'zayif' ? Object.keys(ZSIS).map(function (z) { return ZSIS[z]; }).filter(function (z) { return (z.tur || z.t || []).indexOf && (z.tur || z.t || []).indexOf(k) >= 0 && z.renk; })[0] : null;
        sembolE(Lj, { t: k, x: 3, y: duv0 ? yo - yks / 2 : yo, r: duv0 ? 90 : undefined }, 3.2, g0 !== 'zayif' ? pjL.renk.sembol : zs0 ? zs0.renk : ['#222222', 7], 'proje', k === 'aplik' && Mi && (pl.semboller || []).filter(function (q) { return q.t === 'aplik'; }).every(function (q) { return duzenM().islakMi((duzenM().odaHarita(Mi)[duzenM().sortiOda(Mi, q)] || {}).isim); }) ? { islak: true } : null); T(8, yo - 0.7, 1.6, TUR[k].ad + (g0 === 'isik' && pjL.tipKod[k] ? ' (tip ' + pjL.tipKod[k] + ')' : '') + yuk(k)); y -= sat; return; }
      sembolE(Lj, { t: k, x: 3, y: y }, 3.2, ['#222222', 7], '', null); T(8, y - 0.7, 1.6, TUR[k].ad + yuk(k)); y -= 5.5; });
    if (pl.lejantH) { T(0.5, y - 0.7, 1.4, 'h: bitmiş döşemeden montaj yüksekliği'); y -= 5; }
    if (pjL && kvP) {
      if ((pl.buatlar || []).length) { buatE(Lj, { x: 3, y: y }, 3.2); T(8, y - 0.7, 1.6, 'Buat (anahtar ve lamba bağlantısı)'); y -= 5; }
      [['isik', 'Aydınlatma linyesi (buattan armatüre ince düz çizgi: 1,5 mm² NYA, 14 PVC)'], ['priz', 'Priz linyesi'], ['ozel', 'Özel yük linyesi (ayrı linye)']].filter(function (z) { return !aydP || z[0] === 'isik'; }).forEach(function (z) { Lj.push({ t: 'L', k: 'TP_LINYE', x1: 0.5, y1: y, x2: 5.5, y2: y, c: pjL.renk[z[0]][0], ci: pjL.renk[z[0]][1] }); T(8, y - 0.7, 1.6, z[1]); y -= 5; });
    } else if (kvP) {
    if (!aydP) { Lj.push({ t: 'L', k: 'TP_LINYE', x1: 0.5, y1: y, x2: 5.5, y2: y, c: '#222222', ci: 7 }); T(8, y - 0.7, 1.6, 'Priz / cihaz linyesi (tavan / duvar içi, PVC boru)'); y -= 5; }
    Lj.push({ t: 'L', k: 'TP_LINYE', x1: 0.5, y1: y, x2: 5.5, y2: y, c: '#222222', ci: 7, d: true }); T(8, y - 0.7, 1.6, 'Aydınlatma linyesi'); y -= 5;
    }
    ZH.forEach(function (z) { Lj.push({ t: 'L', k: 'TP_ZAYIF_HAT', x1: 0.5, y1: y, x2: 5.5, y2: y, c: z.renk[0], ci: z.renk[1], d: true }); T(8, y - 0.7, 1.6, z.ad + ' hattı (' + z.kablo + ')'); y -= 5; });
    // linye tablosu
    var Tb = [], L1 = kvP ? linyeler(pl, {}, Mi).filter(function (l) { return !aydP || l.tur === 'isik'; }) : [], X = [0, 12, 46, 58, 74, 94, 116], rh = 4.6, yy = 0;
    var Tt = function (x, y2, h, s2, b, c) { Tb.push({ t: 'T', k: 'SEMA_YAZI', x: x, y: y2, h: h, s: String(s2), rot: 0, b: !!b, c: c && c[0], ci: c && c[1] }); };
    var Ln = function (a, b, c2, d) { Tb.push({ t: 'L', k: 'SEMA_TABLO', x1: a, y1: b, x2: c2, y2: d }); };
    if (kvP) { Tt(0, 3, 2.2, 'LİNYE TABLOSU', true);
    ['Linye', 'Tür', 'Sorti', 'Güç (W)', 'ΔU boyu (m)', 'Kablo (m)'].forEach(function (b, i) { Tt(X[i] + 1, yy - rh + 1.4, 1.5, b, true); }); Ln(0, yy, X[6], yy); yy -= rh; Ln(0, yy, X[6], yy);
    L1.forEach(function (l) {
      Tt(X[0] + 1, yy - rh + 1.4, 1.5, 'L' + l.no, true, pjL && l.rota && l.rota.parca ? pjL.renk[l.tur === 'isik' ? 'isik' : l.tur === 'cihaz' ? 'ozel' : 'priz'] : l.renk); Tt(X[1] + 1, yy - rh + 1.4, 1.5, l.tur === 'cihaz' ? l.ac : l.tur === 'isik' ? 'Aydınlatma' : l.tur === 'priz3' ? 'Trifaze priz' : 'Priz');
      Tt(X[2] + 1, yy - rh + 1.4, 1.5, l.sorti); Tt(X[3] + 1, yy - rh + 1.4, 1.5, l.guc === '' ? (l.tur === 'priz' || l.tur === 'priz3' ? l.sorti * 300 : 'tablodan') : l.guc); Tt(X[4] + 1, yy - rh + 1.4, 1.5, Math.ceil(l.Lu)); Tt(X[5] + 1, yy - rh + 1.4, 1.5, Math.ceil(l.L));
      yy -= rh; Ln(0, yy, X[6], yy);
    });
    X.forEach(function (x) { Ln(x, 0, x, yy); }); }
    var bl3 = kvP ? [E, Lj, Tb] : [E, Lj];
    if (ZH.length) {   // zayıf akım hat tablosu
      var Tz = [], Xz = [0, 30, 66, 80, 94, 116], yz = 0, Tz2 = function (x, y2, h, s2, b, c) { Tz.push({ t: 'T', k: 'SEMA_YAZI', x: x, y: y2, h: h, s: String(s2), rot: 0, b: !!b, c: c && c[0], ci: c && c[1] }); }, Lz = function (a, b, c2, d) { Tz.push({ t: 'L', k: 'SEMA_TABLO', x1: a, y1: b, x2: c2, y2: d }); };
      Tz2(0, 3, 2.2, 'ZAYIF AKIM HATLARI', true);
      ['Sistem', 'Kablo', 'Cihaz', 'Hat', 'Kablo (m)'].forEach(function (b, i) { Tz2(Xz[i] + 1, yz - rh + 1.4, 1.5, b, true); }); Lz(0, yz, Xz[5], yz); yz -= rh; Lz(0, yz, Xz[5], yz);
      ZH.forEach(function (z) { Tz2(Xz[0] + 1, yz - rh + 1.4, 1.5, z.ad, true, z.renk); Tz2(Xz[1] + 1, yz - rh + 1.4, 1.4, z.kablo); Tz2(Xz[2] + 1, yz - rh + 1.4, 1.5, z.cihaz); Tz2(Xz[3] + 1, yz - rh + 1.4, 1.5, z.topo === 'yildiz' ? z.hat + ' (yıldız)' : 'seri'); Tz2(Xz[4] + 1, yz - rh + 1.4, 1.5, Math.ceil(z.L)); yz -= rh; Lz(0, yz, Xz[5], yz); });
      Xz.forEach(function (x) { Lz(x, 0, x, yz); });
      bl3.push(Tz);
    }
    if (pl._ekBlok) bl3 = bl3.concat(pl._ekBlok);   // v227: aydınlık ve acil aydınlatma cetvelleri
    return bl3;
  }

  // v229: kapı ve boşluklarla birbirine açılan odalar: { oda i: [komşu i] }
  function komsuOdalar(Mi) {
    var O = odalar(Mi), k = {}, nk = function (x, y) { return O.filter(function (o) { return odadaMi(Mi, o, x, y); })[0]; };
    (Mi._aciklik || (Mi.an && Mi.an.bosluk) || []).forEach(function (b) { if (b.tip === 'pencere') return; var nx = -Math.sin(b.a), ny = Math.cos(b.a), yan = [1, -1].map(function (s) { for (var u = 0.25; u < 0.8; u += 0.15) { var o = nk(b.x + nx * s * (b.t / 2 + u), b.y + ny * s * (b.t / 2 + u)); if (o) return o; } return null; }); if (yan[0] && yan[1] && yan[0] !== yan[1]) { (k[yan[0].i] = k[yan[0].i] || []).push(yan[1].i); (k[yan[1].i] = k[yan[1].i] || []).push(yan[0].i); } }); return k;
  }
  // panonun dairesinden ayrı, kendi yaşama ve ıslak hacmi olan komşu dairenin odaları (tek çizimde yan yana daireler). Emin olunamazsa boş döner.
  function yabanciOdalar(pl, Mi) {
    if (!pl.pano || !Mi || !Mi.seg) return {}; var O = odalar(Mi), ORT = /merdiven|sahanl|asans|kat hol/, ad = function (o) { return kucuk(o.ad || ''); }, km = komsuOdalar(Mi), grup = {}, G = [], bl = bolgeler(Mi), bn = function (o) { return bl.length > 1 ? bolgeBul(Mi, o.x, o.y) : 0; }, M = {}; O.forEach(function (o) { M[o.i] = o; });
    O.forEach(function (o) { if (grup[o.i] != null || ORT.test(ad(o))) return; var g = G.length, L = [], Q = [o.i]; grup[o.i] = g; while (Q.length) { var i = Q.pop(); L.push(M[i]); (km[i] || []).forEach(function (j) { if (grup[j] == null && !ORT.test(ad(M[j]))) { grup[j] = g; Q.push(j); } }); } G.push(L); });
    var daire = function (L) { return L.length >= 3 && L.some(function (o) { return /banyo|\bwc\b|tuvalet|duş/.test(ad(o)); }) && L.some(function (o) { return /salon|oturma|yatak|mutfak/.test(ad(o)); }); }, a = pl.pano.r == null ? 0 : pl.pano.r * Math.PI / 180, po = O.filter(function (o) { return odadaMi(Mi, o, pl.pano.x + Math.cos(a) * 0.25, pl.pano.y + Math.sin(a) * 0.25); })[0]; if (!po || grup[po.i] == null || !daire(G[grup[po.i]])) return {};
    var out = {}; G.forEach(function (L, g) { if (g !== grup[po.i] && daire(L) && bn(L[0]) === bn(po)) L.forEach(function (o) { out[o.i] = 1; }); }); return out;
  }
  // v229: linyeler panodan çıkış yerine göre numaralanır; odadan panoya bakınca en sağdaki 1. Başka katın linyeleri sona kalır.
  function numaraSag(pl, Mi, yalnizSembol) {
    if (!pl.pano || !Mi) return 0; var ilk = {}, son = {}, S = pl.semboller || []; S.forEach(function (q) { if (typeof q.l === 'number') ilk[q.l] = q.l; });
    for (var tur = 0; tur < 4; tur++) {
      var L = linyeler(pl, {}, Mi).filter(function (l) { return !l.manuel || (l.rota && l.rota.parca); }), n = normal(pl.pano), p = pl.pano, bl = bolgeler(Mi), pb = bl.length > 1 ? bolgeBul(Mi, p.x, p.y) : -1; if (!n || L.length < 2) return 0; var sag = [-n[1], n[0]];
      var K = L.map(function (l) {
        var P = [], en = null; ((l.rota && l.rota.parca) || []).forEach(function (q) { if (q.p && q.t === 'L') P.push(q.p[0], q.p[1]); }); if (!P.length && l.rota && l.rota.yollar) l.rota.yollar.forEach(function (y) { P = P.concat(y); }); if (!P.length) P = l.nok || [];
        P.forEach(function (z) { var dx = z[0] - p.x, dy = z[1] - p.y, d = Math.hypot(dx, dy); if (!en || d < en.d - 1e-6) en = { d: d, u: dx * sag[0] + dy * sag[1] }; }); var q0 = S.filter(function (q) { return q.l === l.no; })[0];
        return { no: l.no, u: en ? en.u : 0, uzak: pb >= 0 && q0 && bolgeBul(Mi, q0.x, q0.y) !== pb ? 1 : 0 };
      }).sort(function (a, b) { return a.uzak - b.uzak || b.u - a.u || a.no - b.no; });
      var nos = K.map(function (k) { return k.no; }).sort(function (a, b) { return a - b; }), h = {}, degis = false; K.forEach(function (k, i) { h[k.no] = nos[i]; if (k.no !== nos[i]) degis = true; }); if (!degis) break;
      numaraEsle(pl, h, yalnizSembol); Object.keys(ilk).forEach(function (k) { if (h[ilk[k]] != null) ilk[k] = h[ilk[k]]; });
    }
    return Object.keys(ilk).filter(function (k) { return +k !== ilk[k]; }).length;
  }
  function numaraEsle(pl, h, yalnizSembol) {   // linye numarasına bağlı her şey birlikte değişir (sembol, elle çizilen hat, güzergâh noktası, tablo bağı)
    (pl.semboller || []).forEach(function (q) { if (h[q.l] != null) q.l = h[q.l]; }); if (yalnizSembol) return; if (pl.cad && pl.cad.hatlar) pl.cad.hatlar.forEach(function (c) { if (c.linye && h[c.linye.no] != null) { if (c.linye.ad === 'L' + c.linye.no) c.linye.ad = 'L' + h[c.linye.no]; c.linye.no = h[c.linye.no]; } });
    ['rotaNokta', 'rotaAlt', 'linyeHat'].forEach(function (k) { if (!pl[k]) return; var o = {}; Object.keys(pl[k]).forEach(function (n) { o[h[n] != null ? h[n] : n] = pl[k][n]; }); pl[k] = o; });
  }
  function ek9(YY, y, no, hn) { YY.ek(YY.metin(y.ux, y.uy, no + ' ', hn, 0), 5); }
  var api = { yakinNok: yakinNok, hatParca: hatParca, kutuKirp: kutuKirp, blokEtiket: blokEtiket, elKutu: elKutu, blokAdi: blokAdi, sapUzat: sapUzat, panoOturt: panoOturt, boslukCizgi: boslukCizgi, hatDugum: hatDugum, katmanKategori: katmanKategori, yaziKay: yaziKay, linyeRota: linyeRota, komsuOdalar: komsuOdalar, yabanciOdalar: yabanciOdalar, numaraSag: numaraSag, numaraEsle: numaraEsle, cadM: cadM, panoE: panoE, saftTur: saftTur, yaziGizli: yaziGizli, denetim: denetim, metraj: metraj, analizRaporu: analizRaporu, kapiKanatlari: kapiKanatlari, yanginDenetim: yanginDenetim, yanginOner: yanginOner, cikisKapilari: cikisKapilari, mahalYangin: mahalYangin, zayifBaglantilar: zayifBaglantilar, linyeAlternatif: linyeAlternatif, rotaNoktalari: rotaNoktalari, olcekBul: olcekBul, sorunlar: sorunlar, kayipOdalar: kayipOdalar, binaKutu: binaKutu, duzeltUygula: duzeltUygula, aciklikAnahtar: aciklikAnahtar, tavanKaydir: tavanKaydir, odadaMi: odadaMi, odaNoktalari: odaNoktalari, odalar: odalar, odaYerlesim: odaYerlesim, ZSIS: ZSIS, ZARACLAR: ZARACLAR, zayifHatlar: zayifHatlar, zayifSay: zayifSay, bolgeler: bolgeler, bolgeBul: bolgeBul, gecisNoktasi: gecisNoktasi, yaziSinif: yaziSinif, katNo: katNo, analiz: analiz, temizle: temizle, katmanKategori: katmanKategori, KAT_AD: KAT_AD, GEREKSIZ: GEREKSIZ, _yolBul: yolBul, _maliyet: maliyet, _sadelestir: sadelestir, _Yigin: Yigin, _cizgiIzgara: cizgiIzgara, _rota: linyeRota, yasla: yasla, enYakinDuvar: enYakinDuvar, duvarlar: duvarlar, izgara: izgara, DUVAR_TUR: DUVAR_TUR, TUR: TUR, ARACLAR: ARACLAR, renk: renk, mimariHazirla: mimariHazirla, sikistir: sikistir, ac: ac, linyeler: linyeler, hatlar: hatlar, otoLinye: otoLinye, planE: planE, sembolE: sembolE, paftaBloklar: paftaBloklar, GIZLI_RE: GIZLI_RE };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanKat = api;
})(typeof window !== 'undefined' ? window : this);
