/* Tesisat planı "proje" çizim stili (v137–v142): elle çizilen SEDAŞ projelerinin düzeni.
   Saf modül, arayüzden bağımsız. Kendi duvar / oda / kapı tanıması yapmaz (tek yer: kat.js analiz, odalar, kapiKanatlari);
   güzergâh için kat.js ızgarası ve yol bulucusu kullanılır (ikinci bir güzergâh motoru yok). Koordinatlar metre.
   Aşama 1 (v137): kapı grafiği, hol tespiti, pano önerisi, buat ve anahtar yerleşimi.
   Aşama 3 (v139): odaya giriş (kapı kasası yanından, duvara dik) ve priz zinciri (duvara 9 cm paralel, kısa dik uzantılar).
   Aşama 2 (v138): hol omurgası ve demet (linyeler holde 5 cm aralıklı paralel, kesişmesiz); kat.js linyeler() proje stilinde bu güzergâhı kullanır.
   Kurallar ve ölçüler: docs/asamalar/v137_proje_stili.md; ölçüler PROFIL'de, plan başına pl.profil ile değiştirilebilir. */
(function (root) {
  'use strict';
  function Kt() { return typeof module !== 'undefined' ? require('./kat.js') : root.TuelsanKat; }
  // çizim profili (varsayılanlar, kullanıcının elle çizdiği referans projeden ölçüldü; bkz. rapor):
  //   kasa: buatın kapı boşluğu ucuna uzaklığı; anahtarAra: buat–anahtar arası (duvar boyunca; elle çizimde 0: anahtar buatın önünde);
  //   anahtarBoy: anahtar sembolünün duvardan odaya uzanan sapı + dairesi (çizimde buattan dik çıkan çizginin ucundaki daire); demet: paralel linye aralığı;
  //   holBant: hol omurgasının duvar yüzüne uzaklığı; prizOfs: priz hattının duvar yüzüne uzaklığı; yayAci: buat→lamba yayının açısı (derece);
  //   kose: priz hattı köşe yuvarlatma yarıçapı; islakDisari: ıslak hacimde buat ve anahtar kapının dış yüzünde
  var PROFIL = { kasa: 0.12, anahtarAra: 0, anahtarBoy: 0.37, demet: 0.05, holBant: 0.10, prizOfs: 0.09, yayAci: 30, kose: 0.05, islakDisari: true, prizDuzen: 'kisa', kolOran: 1.3, lambaHat: 'duz', panoDer: 0.2 };   // prizDuzen: 'kisa' (v200, varsayılan) panodan her sortiye duvar kenarından en kısa yol; 'seri' (v144) hol + tek parça hat, 'agac' girişten kollar
  // v140: çizim renkleri ve DXF katmanları (elle çizimdeki katman düzeni; ekranda beyaz zemin için sarı koyulaştırıldı, DXF'te ACI rengi aynı)
  //   tipKod: armatür tip yazısının harfi (elle çizimde J20W tavan, C20W aplik, N3x20W avize) — büro alışkanlığı, profilden değiştirilir
  var CIZIM = { renk: { isik: ['#c2187a', 6], priz: ['#a07800', 2], ozel: ['#1f4fd1', 5], sembol: ['#e03131', 1], tip: ['#0e8a96', 4], numara: ['#e03131', 1] },
    katman: { isik: '1-Lamba', priz: '2-Priz', ozel: '2-Priz', sembol: '5-zil', tip: '3-Tek.Yazı', numara: 'elk', pano: '2-Priz', buat: '5-zil', zayif: 'TELEFON' },
    tipKod: { lamba: 'J', aplik: 'B2', etanjL: 'C', spot: 'S', avize: 'N', ledpanel: 'P', lineer: 'F' } };
  function cizimProfil(pl) {
    var u = (pl && pl.profil) || {}, o = JSON.parse(JSON.stringify(CIZIM));
    ['katman', 'tipKod'].forEach(function (k) { if (u[k] && typeof u[k] === 'object') Object.keys(u[k]).forEach(function (a) { if (u[k][a] != null && String(u[k][a]).trim() !== '') o[k][a] = String(u[k][a]).trim(); }); });
    // v150: renk = ekran / PDF rengi (#rrggbb), renkAci = DXF ACI renk numarası (1–255); ikisi ayrı ayarlanır
    if (u.renk && typeof u.renk === 'object') Object.keys(u.renk).forEach(function (a) { var v = u.renk[a]; if (Array.isArray(v)) { if (o.renk[a]) o.renk[a] = v.slice(0, 2); } else if (o.renk[a] && /^#[0-9a-f]{6}$/i.test(String(v || '').trim())) o.renk[a][0] = String(v).trim(); });
    if (u.renkAci && typeof u.renkAci === 'object') Object.keys(u.renkAci).forEach(function (a) { var n = Math.round(+String(u.renkAci[a]).replace(',', '.')); if (o.renk[a] && n >= 1 && n <= 255) o.renk[a][1] = n; });
    return o;
  }
  function profil(pl) { var p = {}, u = (pl && pl.profil) || {}; Object.keys(PROFIL).forEach(function (k) { p[k] = u[k] != null && u[k] !== '' ? (typeof PROFIL[k] === 'number' ? +String(u[k]).replace(',', '.') : typeof PROFIL[k] === 'boolean' ? !(u[k] === false || u[k] === 'Hayır' || u[k] === 'false') : u[k]) : PROFIL[k]; }); return p; }
  var ISLAK_RE = /banyo|du[sş]|wc|tuvalet|lavabo|[cç]ama[sş][iı]r|[iı]slak|hela/i, HOL_RE = /\bhol\b|antre|koridor|giri[sş]|sirk[uü]lasyon|hall|holl/i, MERDIVEN_RE = /merdiven/i;
  function kucuk(a) { var t = String(a || '').replace(/İ/g, 'i').replace(/I/g, 'ı'); try { return t.toLocaleLowerCase('tr'); } catch (e) { return t.toLowerCase(); } }
  function islakMi(ad) { return ISLAK_RE.test(kucuk(ad)); }
  // v202: anahtarı dışarıda olan yerler yalnız banyo, tuvalet ve balkon (MEGEP 2.2.2); çamaşır odası gibi öbür ıslak yerlerde anahtar içeride
  function anahtarDisi(ad) { return /banyo|du[sş]|\bwc\b|tuvalet|lavabo|hela|balkon|teras/i.test(kucuk(ad)); }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function gizliYaz(o, k, v) { try { Object.defineProperty(o, k, { value: v, enumerable: false, configurable: true, writable: true }); } catch (e) { } }

  // noktanın odası (oda ızgarasından; önce kendi hücresi, sonra ±R hücre içindeki en yakın oda hücresi). -1: oda dışı
  function odaNo(Mi, x, y, R) {
    var Z = Mi._odaIz; if (!Z) return -1;
    var gec = Mi._dzGec; if (!gec || gec.o !== Mi._oda) { gec = { o: Mi._oda, v: {} }; (Mi._oda || []).forEach(function (o) { gec.v[o.i] = 1; }); gizliYaz(Mi, '_dzGec', gec); }   // dış bölge ve şaft hücreleri oda sayılmaz
    var i0 = Math.floor((x - Z.ox) / Z.res), j0 = Math.floor((y - Z.oy) / Z.res), en = -1, ed = 1e9, RR = R == null ? 1 : R;
    for (var dj = -RR; dj <= RR; dj++) for (var di = -RR; di <= RR; di++) {
      var a = i0 + di, b = j0 + dj; if (a < 0 || b < 0 || a >= Z.nx || b >= Z.ny) continue;
      var e = Z.et[b * Z.nx + a]; if (e >= 0 && gec.v[e] && di * di + dj * dj < ed) { ed = di * di + dj * dj; en = e; }
    }
    return en;
  }
  // v143: bina dışı (oda ızgarasında çizim köşesindeki dış bölgeyle aynı etiket): güzergâh için neredeyse geçilmez (+60).
  // Önceden dış alan hol dışındaki odalarla aynı cezayı alıyordu; hat binanın dışından dolaşabiliyordu.
  function disMi(Mi, x, y) { var Z = Mi._odaIz; if (!Z) return false; var i = Math.floor((x - Z.ox) / Z.res), j = Math.floor((y - Z.oy) / Z.res); if (i < 0 || j < 0 || i >= Z.nx || j >= Z.ny) return true; var e = Z.et[j * Z.nx + i]; return e >= 0 && e === Z.et[0]; }
  function disCeza(Mi, iz, m) { var onb = Mi._dzDis; if (!onb || onb.iz !== iz) { var d = []; for (var c = 0; c < iz.N; c++) { if (iz.dist[c] === 0) continue; var p = iz.xy(c); if (disMi(Mi, p[0], p[1])) d.push(c); } onb = { iz: iz, d: d }; gizliYaz(Mi, '_dzDis', onb); } onb.d.forEach(function (c) { m[c] += 400; }); return m; }   // v218: 60 → 400, linye ev dışına çıkmaz
  // v148: duvarın iki çizgisi arasında kalan hücreler (hiçbir odada değil, bina dışı değil, kapı / geçiş açıklığında değil).
  // Bu hücreler duvara bitişik olduğu için taban maliyette "bant" kadar ucuzdu; hat duvarın içinden yürüyordu. Ceza eklenir (geçilebilir, tercih edilmez).
  function duvIcCeza(Mi, iz, m, ceza) {
    var onb = Mi._dzDuvIc; if (!onb || onb.iz !== iz) {
      var D = kapilar(Mi), d = [];
      // iki yanında 0,4 m içinde duvar çizgisi olan hücre (x ya da y yönünde "sandviç"); oda kenarındaki bant hücresinin bir yanı oda içidir
      var nx = iz.nx, duv = iz.duv, yan = function (c, di, dj) { var i = c % nx, j = (c / nx) | 0; for (var k = 1; k <= 4; k++) { var ii = i + di * k, jj = j + dj * k; if (ii < 0 || jj < 0 || ii >= nx || jj >= iz.ny) return 0; if (duv[jj * nx + ii]) return k; } return 0; };
      var sand = function (c) { var a = yan(c, -1, 0), b = a && yan(c, 1, 0); if (a && b && a + b <= 5) return true; a = yan(c, 0, -1); b = a && yan(c, 0, 1); return !!(a && b && a + b <= 5); };
      for (var c = 0; c < iz.N; c++) { if (iz.dist[c] === 0 || iz.dist[c] > 2 || !sand(c)) continue; var p = iz.xy(c); if (disMi(Mi, p[0], p[1])) continue;
        if (D.some(function (k) { return Math.hypot(p[0] - k.x, p[1] - k.y) <= k.w / 2 + 0.2; })) continue; d.push(c); }
      onb = { iz: iz, d: d }; gizliYaz(Mi, '_dzDuvIc', onb);
    }
    onb.d.forEach(function (c) { m[c] += ceza; }); return m;
  }
  function odaHarita(Mi) { var h = {}; Kt().odalar(Mi).forEach(function (o) { h[o.i] = o; }); return h; }

  // ---------------------------------------------------------------- 1) KAPI GRAFİĞİ
  // Her kapı (ya da kapısız geçiş): boşluğun iki ucu, iki yanındaki oda, menteşe ucu (kanat yayından; yoksa tahmin) ve kilit ucu.
  // Tahmin: kapı genellikle köşeye yakın konur ve köşe tarafına açılır; boşluğun iki ucundan duvar boyunca odanın köşesine olan
  // uzaklık ölçülür, kısa olan menteşe, uzak olan kilit ucudur (anahtar kilit tarafına konur).
  function kapilar(Mi) {
    var K = Kt(), an = Mi.an || K.analiz(Mi);
    if (Mi._dzKapi && Mi._dzKapi.an === an) return Mi._dzKapi.v;
    K.odalar(Mi);
    var B = (Mi._aciklik || an.bosluk || []).concat(Mi._gecis || []).filter(function (b) { return b.tip === 'kapi' || b.tip === 'bosluk'; });
    var kn = []; try { kn = K.kapiKanatlari(Mi); } catch (e) { kn = []; }
    var out = [];
    B.forEach(function (b) {
      var ux = Math.cos(b.a), uy = Math.sin(b.a), nx = -uy, ny = ux, t = b.t || 0.1;
      var P = function (s, o) { return [ux * s + nx * o, uy * s + ny * o]; };
      var E1 = P(b.g1, b.o), E2 = P(b.g2, b.o), mid = P((b.g1 + b.g2) / 2, b.o);
      var yan = function (s) { for (var k = 0; k < 3; k++) { var d = t / 2 + 0.25 + k * 0.2, q = P((b.g1 + b.g2) / 2, b.o + s * d), o = odaNo(Mi, q[0], q[1], 1); if (o >= 0) return o; } return -1; };
      var A = yan(1), C = yan(-1);
      if (A === C) return;   // iki yanı aynı oda (duvar içi boşluk, niş)
      // kanat yayı: menteşe noktası boşluğun ucunda
      var kanat = null, kd = 9; /* komşu kapının kanadı karışmasın: menteşesi en yakın olan */ kn.forEach(function (k) { var d1 = Math.hypot(k.mentese[0] - E1[0], k.mentese[1] - E1[1]), d2 = Math.hypot(k.mentese[0] - E2[0], k.mentese[1] - E2[1]); if (Math.min(d1, d2) <= t / 2 + 0.2 && Math.abs(k.genislik - b.w) < 0.05 && Math.min(d1, d2) < kd - 1e-9) { kd = Math.min(d1, d2); kanat = { k: k, uc: d1 <= d2 ? 1 : 2 }; } });
      var mUc = null, kaynak = '';
      if (kanat) { mUc = kanat.uc; kaynak = 'kanat'; }
      out.push({ x: r3(mid[0]), y: r3(mid[1]), a: b.a, w: b.w, t: t, g1: b.g1, g2: b.g2, o: b.o, ux: ux, uy: uy, nx: nx, ny: ny, E1: E1, E2: E2,
        oda: [A, C], tip: b.tip, menteseUc: mUc, kaynak: kaynak, acilanOda: kanat ? kanat.k.acilanOda : null, kanatAlan: kanat ? kanat.k.alan : null });
    });
    // tahmin: kanadı olmayan kapılar
    out.forEach(function (d) { if (d.menteseUc) return; var s1 = koseUzak(Mi, d, 1), s2 = koseUzak(Mi, d, 2); d.menteseUc = s1 <= s2 ? 1 : 2; d.kaynak = 'tahmin'; d.koseU = [r3(s1), r3(s2)]; });
    gizliYaz(Mi, '_dzKapi', { an: an, v: out });
    return out;
  }
  // boşluğun uc (1: g1, 2: g2) ucundan, duvar boyunca dışa doğru, odanın (iki yandaki odaların küçük olanı) köşesine uzaklık
  function koseUzak(Mi, d, uc) {
    var Z = Mi._odaIz; if (!Z) return 9;
    var yon = uc === 1 ? -1 : 1, s0 = uc === 1 ? d.g1 : d.g2, en = 9;
    [1, -1].forEach(function (sg) {
      var o = d.o + sg * (d.t / 2 + 0.15), oda = d.oda[sg > 0 ? 0 : 1]; if (oda < 0) return;
      for (var k = 3; k <= 120; k++) {   // kasa çizgisinin hemen yanı (ızgarada duvar payı) atlanır
        var s = s0 + yon * k * 0.05, x = d.ux * s + d.nx * o, y = d.uy * s + d.ny * o, e = odaNo(Mi, x, y, 0);
        if (e !== oda) { en = Math.min(en, k * 0.05); break; }
      }
    });
    return en;
  }
  // kapı grafiği: düğüm oda (o.i), -1 = dış / oda dışı; kenar kapı
  function kapiGrafi(Mi) {
    var D = kapilar(Mi), kom = {};
    D.forEach(function (d, i) { var a = d.oda[0], b = d.oda[1]; (kom[a] = kom[a] || []).push({ oda: b, kapi: i }); (kom[b] = kom[b] || []).push({ oda: a, kapi: i }); });
    return { kapilar: D, kom: kom };
  }

  // ---------------------------------------------------------------- 2) HOL TESPİTİ
  // Bölge (kat) başına hol: adı hol / antre / koridor / giriş olan oda, kapı derecesi yüksek olan; ad yoksa en çok kapısı olan oda.
  function holBul(Mi) {
    var K = Kt(), O = K.odalar(Mi), G = kapiGrafi(Mi), bl = K.bolgeler(Mi), out = {};
    var bolgeler = bl.length ? bl.map(function (b, i) { return i; }) : [-1];
    bolgeler.forEach(function (bi) {
      var en = null;
      O.filter(function (o) { return bl.length ? o.bolge === bi : true; }).forEach(function (o) {
        var der = (G.kom[o.i] || []).filter(function (k) { return k.oda >= 0; }).length, dis = (G.kom[o.i] || []).some(function (k) { return k.oda < 0; });
        var ad = kucuk(o.isim), p = der * 2 + (dis ? (HOL_RE.test(ad) ? 12 : 5) : 0) + (HOL_RE.test(ad) ? 10 : 0) - (islakMi(ad) ? 6 : 0) - (/salon|oturma|yatak|mutfak/.test(ad) ? 3 : 0);
        if (!en || p > en.p) en = { p: p, oda: o };
      });
      if (en) out[bi] = en.oda;
    });
    return out;
  }
  // dairenin giriş kapısı: holün dışarıya (oda dışı) ya da merdivene açılan kapısı
  function girisKapisi(Mi, hol) {
    var G = kapiGrafi(Mi), O = odaHarita(Mi), en = null;
    (G.kom[hol.i] || []).forEach(function (k) {
      var o = O[k.oda], p = k.oda < 0 ? 3 : MERDIVEN_RE.test(kucuk(o && o.isim)) ? 2 : /giri[sş]|kat hol|bina/.test(kucuk(o && o.isim)) ? 1 : 0;
      if (p && (!en || p > en.p)) en = { p: p, kapi: G.kapilar[k.kapi], i: k.kapi };
    });
    return en;
  }

  // ---------------------------------------------------------------- 3) PANO ÖNERİSİ
  // Holün duvar yüzünde, giriş kapısına (yoksa merdivene) en yakın uygun nokta. Kapı boşluğu, kanat açılma alanı ve pencere hariç.
  function panoOner(pl, Mi) {
    var K = Kt(), H = holBul(Mi), bl = K.bolgeler(Mi), D = kapilar(Mi), oz = Mi._ozel || [], out = [];
    var an = Mi.an || K.analiz(Mi), pen = (Mi._aciklik || an.bosluk || []).filter(function (b) { return b.tip === 'pencere'; });
    // buat ve anahtar yerleri (önerilen ya da planda olan): pano bunlardan en az 0,65 m uzakta
    var dolu = []; try { var bz = buatYerlestir(pl || {}, Mi, { panosuz: true }); bz.buatlar.forEach(function (b) { dolu.push([b.x, b.y]); }); bz.anahtarlar.forEach(function (a) { dolu.push([a.x, a.y]); }); } catch (e) { }
    ((pl && pl.semboller) || []).forEach(function (q) { if (q.t === 'anahtar' || q.t === 'komutator') dolu.push([q.x, q.y]); });
    Object.keys(H).forEach(function (k) {
      var bi = +k, hol = H[k], gk = girisKapisi(Mi, hol), hedef = null, neden = '';
      if (gk) { hedef = [gk.kapi.x, gk.kapi.y]; neden = 'giriş kapısı yanı'; }
      else { var m = oz.filter(function (o) { return o.tip === 'merdiven'; }).sort(function (a, b) { return Math.hypot(a.x - hol.x, a.y - hol.y) - Math.hypot(b.x - hol.x, b.y - hol.y); })[0];
        hedef = m ? [m.x, m.y] : [hol.x, hol.y]; neden = m ? 'merdiven yanı' : 'hol'; }
      // aday: hol hücrelerinin duvara bakan noktaları (0,1 m adım)
      var en = null;
      var Z = Mi._odaIz; if (!Z) return;
      for (var j = Math.floor((hol.y1 - Z.oy) / Z.res); j <= Math.ceil((hol.y2 - Z.oy) / Z.res); j++) for (var i = Math.floor((hol.x1 - Z.ox) / Z.res); i <= Math.ceil((hol.x2 - Z.ox) / Z.res); i++) {
        if (i < 1 || j < 1 || i >= Z.nx - 1 || j >= Z.ny - 1 || Z.et[j * Z.nx + i] !== hol.i) continue;
        if (Z.et[j * Z.nx + i + 1] === hol.i && Z.et[j * Z.nx + i - 1] === hol.i && Z.et[(j + 1) * Z.nx + i] === hol.i && Z.et[(j - 1) * Z.nx + i] === hol.i) continue;   // iç hücre
        var x = Z.ox + (i + 0.5) * Z.res, y = Z.oy + (j + 0.5) * Z.res, w = K.enYakinDuvar(Mi, x, y, 0.4); if (!w) continue;
        var fx = w.fx, fy = w.fy;
        if (odaNo(Mi, fx - w.nx * 0.3, fy - w.ny * 0.3, 0) === hol.i) continue;   // v139: iki yanı da hol olan serbest duvar parçası (kiriş, kemer) pano yeri değil
        // kapı boşluğu ya da kanat alanı yakını, pencere: aday değil
        var kotu = D.some(function (d) { var ds = (fx - d.x) * d.ux + (fy - d.y) * d.uy, dn = (fx - d.x) * d.nx + (fy - d.y) * d.ny; if (Math.abs(dn) < d.t / 2 + 0.3 && Math.abs(ds) < d.w / 2 + 0.3) return true; if (d.kanatAlan && Math.hypot(fx - d.kanatAlan.c[0], fy - d.kanatAlan.c[1]) < d.kanatAlan.r + 0.15 && d.acilanOda === hol.isim) return true; return false; })
          || pen.some(function (b) { return Math.hypot(fx - b.x, fy - b.y) < b.w / 2 + 0.2; })
          || dolu.some(function (p) { return Math.hypot(fx - p[0], fy - p[1]) < 0.65; });   // anahtar sapı odaya ≈ 0,37 m uzanır
        if (kotu) continue;
        var dd = Math.hypot(fx - hedef[0], fy - hedef[1]);
        if (!en || dd < en.d) en = { d: dd, x: fx, y: fy, r: Math.atan2(w.ny, w.nx) * 180 / Math.PI };
      }
      if (en) out.push({ bolge: bi, x: r3(en.x), y: r3(en.y), r: Math.round(en.r * 10) / 10, hol: hol.isim, neden: neden, giris: gk ? { x: gk.kapi.x, y: gk.kapi.y } : null });
    });
    return out;
  }

  // ---------------------------------------------------------------- 4) BUAT VE ANAHTAR
  // Odanın ana kapısı: kapı grafiğinde holden odaya giden yolun son kapısı (BFS). Hol için giriş kapısı.
  function anaKapilar(Mi) {
    var G = kapiGrafi(Mi), H = holBul(Mi), out = {};
    Object.keys(H).forEach(function (k) {
      var hol = H[k], ata = {}, kuy = [hol.i]; ata[hol.i] = null;
      while (kuy.length) { var u = kuy.shift(); (G.kom[u] || []).forEach(function (e) { if (e.oda < 0 || e.oda in ata) return; ata[e.oda] = { kapi: e.kapi, ust: u }; kuy.push(e.oda); }); }
      Object.keys(ata).forEach(function (o) { if (ata[o]) out[o] = { kapi: ata[o].kapi, ust: ata[o].ust, hol: hol.i }; });
      var gk = girisKapisi(Mi, hol); out[hol.i] = { kapi: gk ? gk.i : -1, ust: -1, hol: hol.i, giris: true };
      // holden kapıyla ulaşılamayan odalar (kapı tanınmamış ya da başka daireden giriliyor): kapı grafiğindeki her bileşenin
      // hole en yakın odası holle ortak duvardan beslenir (elle çizimdeki gibi buat hol duvarında); bileşenin geri kalanı ondan
      var O = Kt().odalar(Mi), bl = Kt().bolgeler(Mi), kalan = O.filter(function (o) { return !(o.i in out) && (!bl.length || o.bolge === hol.bolge); });
      var kutuUzak = function (a, b) { var dx = Math.max(0, Math.max(a.x1, b.x1) - Math.min(a.x2, b.x2)), dy = Math.max(0, Math.max(a.y1, b.y1) - Math.min(a.y2, b.y2)); return Math.hypot(dx, dy); };
      while (kalan.length) {
        var kok = kalan.slice().sort(function (p, q) { return kutuUzak(p, hol) - kutuUzak(q, hol) || Math.hypot(p.x - hol.x, p.y - hol.y) - Math.hypot(q.x - hol.x, q.y - hol.y); })[0];
        out[kok.i] = { kapi: -1, ust: hol.i, hol: hol.i, duvar: true };
        var kuy2 = [kok.i];
        while (kuy2.length) { var u2 = kuy2.shift(); (G.kom[u2] || []).forEach(function (e) { if (e.oda < 0 || e.oda in out) return; out[e.oda] = { kapi: e.kapi, ust: u2, hol: hol.i }; kuy2.push(e.oda); }); }
        kalan = kalan.filter(function (o) { return !(o.i in out); });
      }
    });
    return out;
  }
  // kapısız besleme: odanın hole (yoksa üst odaya) en yakın duvar yüzü; buat ve anahtar orada
  function duvarNoktasi(Mi, o, hedef) {
    var K = Kt(), Z = Mi._odaIz; if (!Z || !hedef) return null;
    var hed = []; for (var j = Math.floor((hedef.y1 - Z.oy) / Z.res); j <= Math.ceil((hedef.y2 - Z.oy) / Z.res); j += 2) for (var i = Math.floor((hedef.x1 - Z.ox) / Z.res); i <= Math.ceil((hedef.x2 - Z.ox) / Z.res); i += 2) {
      if (i < 0 || j < 0 || i >= Z.nx || j >= Z.ny || Z.et[j * Z.nx + i] !== hedef.i) continue; hed.push([Z.ox + (i + 0.5) * Z.res, Z.oy + (j + 0.5) * Z.res]); }
    if (!hed.length) return null;
    var en = null;
    for (var j2 = Math.floor((o.y1 - Z.oy) / Z.res); j2 <= Math.ceil((o.y2 - Z.oy) / Z.res); j2++) for (var i2 = Math.floor((o.x1 - Z.ox) / Z.res); i2 <= Math.ceil((o.x2 - Z.ox) / Z.res); i2++) {
      if (i2 < 1 || j2 < 1 || i2 >= Z.nx - 1 || j2 >= Z.ny - 1 || Z.et[j2 * Z.nx + i2] !== o.i) continue;
      if (Z.et[j2 * Z.nx + i2 + 1] === o.i && Z.et[j2 * Z.nx + i2 - 1] === o.i && Z.et[(j2 + 1) * Z.nx + i2] === o.i && Z.et[(j2 - 1) * Z.nx + i2] === o.i) continue;
      var x = Z.ox + (i2 + 0.5) * Z.res, y = Z.oy + (j2 + 0.5) * Z.res, d = 1e9;
      hed.forEach(function (h) { var dd = Math.hypot(h[0] - x, h[1] - y); if (dd < d) d = dd; });
      if (!en || d < en.d - 1e-9) en = { d: d, x: x, y: y };
    }
    if (!en) return null;
    var w = K.enYakinDuvar(Mi, en.x, en.y, 0.4); if (!w) return null;
    return { x: w.fx, y: w.fy, r: Math.atan2(w.ny, w.nx) * 180 / Math.PI };
  }
  // kapının kilit ucu ve o uçtan duvar boyunca dışa yön; s: buatın konacağı yan (+1: nx yönü, -1)
  // gece 2026-12-31: kapının kilit tarafında köşeye kadar kalan duvar (m) ve köşeyi dönen yan duvardaki yerler ("Tesisatı kur" dar yerdeki anahtarı oraya alabilir, linyeduzen.js anahtarYan)
  function kilitPay(Mi, d, s, oda) { var u = d.menteseUc === 1 ? d.g2 : d.g1, yn = d.menteseUc === 1 ? 1 : -1, o = d.o + s * (d.t / 2 + 0.12); for (var k = 1; k <= 12; k++) { var v = u + yn * k * 0.05; if (odaNo(Mi, d.ux * v + d.nx * o, d.uy * v + d.ny * o, 0) !== oda) return k * 0.05; } return 9; }
  function yanDuvar(Mi, d, s, oda) {
    var K = Kt(), gs0 = d.menteseUc === 1 ? d.g2 : d.g1, yn = d.menteseUc === 1 ? 1 : -1, L = [];
    [0.2, 0.3, 0.4, 0.5, 0.6].forEach(function (de) { var x = d.ux * (gs0 - yn * 0.05) + d.nx * (d.o + s * (d.t / 2 + de)), y = d.uy * (gs0 - yn * 0.05) + d.ny * (d.o + s * (d.t / 2 + de)), w = null;
      for (var i = 0; i <= 0.5 && !w; i += 0.05) { var w1 = K.enYakinDuvar(Mi, x + d.ux * yn * i, y + d.uy * yn * i, 0.08); if (w1 && (w1.nx * d.ux + w1.ny * d.uy) * yn < -0.9) w = w1; }
      if (w && odaNo(Mi, w.fx + w.nx * 0.12, w.fy + w.ny * 0.12, 1) === oda) L.push({ x: r3(w.fx), y: r3(w.fy), r: Math.round(Math.atan2(w.ny, w.nx) * 1800 / Math.PI) / 10 }); }); return L;
  }
  function kilitNoktasi(d, s, pr, ek) {
    var luc = d.menteseUc === 1 ? 2 : 1, gs = luc === 1 ? d.g1 : d.g2, yon = luc === 1 ? -1 : 1, o = d.o + s * d.t / 2;
    var P = function (sv, ov) { return [d.ux * sv + d.nx * ov, d.uy * sv + d.ny * ov]; };
    return { buat: P(gs + yon * pr.kasa, o), anahtar: P(gs + yon * (pr.kasa + (ek == null ? pr.anahtarAra : ek)), o), yon: yon, s: s, r: Math.atan2(d.ny * s, d.nx * s) * 180 / Math.PI };
  }
  // pl.semboller içindeki lambalar: oda başına; plan hiç armatür içermiyorsa tüm odalar (merdiven, şaft ve 1,2 m²'den küçükler hariç)
  function buatYerlestir(pl, Mi, sec) {
    sec = sec || {};
    var K = Kt(), pr = profil(pl), O = K.odalar(Mi), OM = odaHarita(Mi), D = kapilar(Mi), AK = anaKapilar(Mi), H = holBul(Mi);
    var S = pl.semboller || [], isikOda = {}, isikVar = false;
    S.forEach(function (q) { var T0 = K.TUR[q.t]; if (!T0 || T0.g !== 'isik') return; isikVar = true; var o = odaNo(Mi, q.x, q.y, 3); if (o >= 0) (isikOda[o] = isikOda[o] || []).push(q); });
    var eskiB = (pl.buatlar || []).filter(function (b) { return b.elle; }), elleOda = {}; eskiB.forEach(function (b) { if (!b.balkon) elleOda[b.oda] = 1; });
    var buatlar = eskiB.slice(), anahtarlar = [], uyari = [], pano = (sec.pano || pl.pano);
    O.forEach(function (o) {
      if (elleOda[o.anahtar]) return;
      var ad = kucuk(o.isim);
      if (isikVar ? !isikOda[o.i] : (o.A < 1.2 || MERDIVEN_RE.test(ad) || /[şs]aft|baca|asans/.test(ad))) return;
      var ak = AK[o.i], d = ak && ak.kapi >= 0 ? D[ak.kapi] : null, b, isl = anahtarDisi(o.isim) && pr.islakDisari;
      if (!d && ak && ak.duvar) {
        var dn = duvarNoktasi(Mi, o, OM[ak.ust]);
        if (dn) { b = { id: 'b' + o.i, oda: o.anahtar, odaAd: o.isim, x: r3(dn.x), y: r3(dn.y), r: Math.round(dn.r * 10) / 10, kapi: null, kaynak: 'duvar', disarida: false };
          buatlar.push(b); anahtarlar.push({ t: 'anahtar', x: b.x, y: b.y, r: b.r, oto: 'duzen', buat: b.id, oda: o.anahtar });
          uyari.push(o.isim + ': holden kapı bulunamadı, buat hol duvarına kondu'); return; }
      }
      if (!d) {
        // kapısız (ya da hol için giriş kapısı bulunamadı): panoya en yakın duvar yüzü, yoksa odanın en yakın kapısı
        var yak = D.filter(function (x) { return x.oda.indexOf(o.i) >= 0; }).sort(function (p, q) { return Math.hypot(p.x - o.x, p.y - o.y) - Math.hypot(q.x - o.x, q.y - o.y); })[0];
        if (!yak) { uyari.push(o.isim + ': kapı bulunamadı, buat yerleştirilmedi'); return; }
        d = yak;
      }
      var hedefOda = isl ? (d.oda[0] === o.i ? d.oda[1] : d.oda[0]) : o.i; if (hedefOda < 0) hedefOda = o.i;
      var s = d.oda[0] === hedefOda ? 1 : -1;
      // hol: pano varsa buat panonun yanında (aynı duvar), yoksa giriş kapısının kilit tarafında
      var k = kilitNoktasi(d, s, pr);
      // anahtar odanın içinde ve duvar üstünde değilse (köşe, başka boşluk): kısalt, olmazsa menteşe tarafına al
      var gecerli = function (pt) { return odaNo(Mi, pt[0] + Math.cos(k.r * Math.PI / 180) * 0.12, pt[1] + Math.sin(k.r * Math.PI / 180) * 0.12, 1) === hedefOda && !!K.enYakinDuvar(Mi, pt[0], pt[1], 0.08); };
      // aday yerler: kilit tarafı, kısaltılmış kilit tarafı, menteşe tarafı. v139: puan = arkası kapının öbür odası (2; değilse hat başka odanın
      // içinden dolaşır, geniş açıklık oda köşesindeyse olur) + anahtar odanın içinde ve duvar üstünde (1); eşitlikte bu sıra
      var obur = d.oda[0] === hedefOda ? d.oda[1] : d.oda[0], arka = function (kk) { var a2 = kk.r * Math.PI / 180, o1 = odaNo(Mi, kk.buat[0] - Math.cos(a2) * (d.t + 0.15), kk.buat[1] - Math.sin(a2) * (d.t + 0.15), 0), o2 = odaNo(Mi, kk.buat[0] - Math.cos(a2) * (d.t + 0.35), kk.buat[1] - Math.sin(a2) * (d.t + 0.35), 0);
        return o1 === obur || o2 === obur || (o1 < 0 && o2 < 0) ? obur : (o1 >= 0 ? o1 : o2); };   // arkası belirgin biçimde başka bir oda değilse uygun
      var dm = Object.assign({}, d, { menteseUc: d.menteseUc === 1 ? 2 : 1 });
      // v202: kilit tarafında duvar yoksa (kapı köşede) önce köşeyi dönen yan duvar, en son menteşe tarafı
      var kisaD = pr.prizDuzen === 'kisa', yanK = null; if (kisaD && !gecerli(k.buat)) { var gs0 = d.menteseUc === 1 ? d.g2 : d.g1, yn = d.menteseUc === 1 ? 1 : -1;
        for (var de = 0.2; de <= 0.6 && !yanK; de += 0.1) { var pt0 = [d.ux * (gs0 - yn * 0.05) + d.nx * (d.o + s * (d.t / 2 + de)), d.uy * (gs0 - yn * 0.05) + d.ny * (d.o + s * (d.t / 2 + de))], w0 = null;
          for (var ile = 0; ile <= 0.5 && !w0; ile += 0.05) { var p1 = [pt0[0] + d.ux * yn * ile, pt0[1] + d.uy * yn * ile], w1 = K.enYakinDuvar(Mi, p1[0], p1[1], 0.08); if (w1 && (w1.nx * d.ux + w1.ny * d.uy) * yn < -0.9) w0 = w1; }
          if (w0 && odaNo(Mi, w0.fx + w0.nx * 0.12, w0.fy + w0.ny * 0.12, 1) === hedefOda) yanK = { buat: [w0.fx, w0.fy], anahtar: [w0.fx, w0.fy], r: Math.atan2(w0.ny, w0.nx) * 180 / Math.PI }; } }
      var aday = [{ k: k, n: '' }, { k: kilitNoktasi(d, s, pr, 0.18), n: '' }].concat(yanK ? [{ k: yanK, n: '', yan: true }] : [], [{ k: kilitNoktasi(dm, s, pr), n: 'mentese' }]).map(function (a, ix) { a.p = a.yan ? 3 : kisaD ? (gecerli(a.k.anahtar) && gecerli(a.k.buat) ? 3 : 0) : (obur < 0 || arka(a.k) === obur ? 2 : 0) + (gecerli(a.k.anahtar) ? 1 : 0); a.ix = ix; return a; });   // v202: en kısa güzergâhta buatın arkasındaki oda önemsiz (hat duvardan geçer), kilit tarafı esas
      var sec2 = aday.slice().sort(function (p, q) { return q.p - p.p || p.ix - q.ix; })[0];
      if (sec2.p < 2 && obur >= 0) {   // açıklık mimaride olduğundan geniş tanınmış olabilir: kapı doğrultusunda arkası öbür oda olan en yakın duvar noktası
        var luc = d.menteseUc === 1 ? d.g2 : d.g1, enS = null;
        for (var ss2 = d.g1 - 0.5; ss2 <= d.g2 + 0.5001; ss2 += 0.05) {
          var kk = { buat: [d.ux * ss2 + d.nx * (d.o + s * d.t / 2), d.uy * ss2 + d.ny * (d.o + s * d.t / 2)], r: k.r }; kk.anahtar = kk.buat;
          if (arka(kk) !== obur || !gecerli(kk.buat)) continue;
          if (!enS || Math.abs(ss2 - luc) < enS.d) enS = { d: Math.abs(ss2 - luc), k: kk };
        }
        if (enS) { sec2 = { k: enS.k, p: 3, n: '' }; uyari.push(o.isim + ': açıklık ucunda uygun duvar yok, buat açıklık doğrultusundaki en yakın uygun duvara kondu'); }
      }
      k = sec2.k; if (sec2.n === 'mentese') uyari.push(o.isim + ': kilit tarafı uygun değil (yer yok ya da duvarın arkası ' + ((OM[obur] || {}).isim || 'dış') + ' değil), anahtar menteşe tarafına kondu');
      if (sec2.p < 2) uyari.push(o.isim + ': buatın arkası kapının öbür odası değil; hat başka odadan geçebilir, buatı elle taşıyın');
      b = { id: 'b' + o.i, oda: o.anahtar, odaAd: o.isim, x: r3(k.buat[0]), y: r3(k.buat[1]), r: Math.round(k.r * 10) / 10, kapi: { x: d.x, y: d.y }, kaynak: d.kaynak, disarida: hedefOda !== o.i, mentese: sec2.n === 'mentese' };
      buatlar.push(b);
      anahtarlar.push({ t: 'anahtar', x: r3(k.anahtar[0]), y: r3(k.anahtar[1]), r: b.r, oto: 'duzen', buat: b.id, oda: o.anahtar });
    });
    // v141: balkon / teras armatürü (oda dışında): elle çizimdeki gibi, armatüre en yakın odanın (balkona açılan odanın) o duvarının iç yüzüne
    // ayrı buat ve anahtar; armatür bu buattan yayla bağlanır (topolojide hat önce odanın buatından bu buata duvar boyunca gelir)
    var Z = Mi._odaIz;
    if (Z) S.forEach(function (q, qi) {
      var T0 = K.TUR[q.t]; if (!T0 || T0.g !== 'isik' || odaNo(Mi, q.x, q.y, 3) >= 0) return;
      if (eskiB.some(function (b) { return b.balkon && Math.hypot(b.lamba[0] - q.x, b.lamba[1] - q.y) < 0.05; })) return;
      // armatüre en yakın oda hücreleri (3 m içinde), yakından uzağa; ilk duvara bitişik olan (balkon kapısı / penceresi önünde duvar yok, yanındaki duvar seçilir)
      var i0 = Math.floor((q.x - Z.ox) / Z.res), j0 = Math.floor((q.y - Z.oy) / Z.res), RM = Math.ceil(3 / Z.res), ad = [];
      for (var dj = -RM; dj <= RM; dj++) for (var di = -RM; di <= RM; di++) { var a2 = i0 + di, b2 = j0 + dj; if (a2 < 0 || b2 < 0 || a2 >= Z.nx || b2 >= Z.ny) continue;
        var e = Z.et[b2 * Z.nx + a2]; if (e < 0 || !OM[e] || MERDIVEN_RE.test(kucuk(OM[e].isim))) continue; var xx = Z.ox + (a2 + 0.5) * Z.res, yy = Z.oy + (b2 + 0.5) * Z.res; ad.push({ d: Math.hypot(xx - q.x, yy - q.y), x: xx, y: yy, oda: e }); }
      ad.sort(function (p1, p2) { return p1.d - p2.d; });
      var en = null, w = null; for (var ai = 0; ai < ad.length && ai < 400 && !w; ai++) { w = K.enYakinDuvar(Mi, ad[ai].x, ad[ai].y, 0.15); if (w) en = ad[ai]; }
      if (!w) { uyari.push('Oda dışındaki armatür (' + r3(q.x) + ', ' + r3(q.y) + '): yakınında oda duvarı yok, buat konmadı'); return; }
      var o = OM[en.oda], b = { id: 'bb' + qi, oda: o.anahtar, odaAd: o.isim, x: r3(w.fx), y: r3(w.fy), r: Math.round(Math.atan2(w.ny, w.nx) * 1800 / Math.PI) / 10, kapi: null, kaynak: 'balkon', disarida: false, balkon: true, lamba: [q.x, q.y] };
      // v145: odanın dışarı (balkon / teras) açılan kapısı armatüre 4 m içindeyse buat ve anahtar o kapının kilit tarafına, odanın içine
      // (elle çizimdeki gibi anahtar balkon kapısının yanında; armatür yayla kapının üstünden bağlanır)
      var bk = D.filter(function (d) { return d.oda.indexOf(en.oda) >= 0 && d.oda.some(function (x) { return x !== en.oda && (x < 0 || !OM[x]); }) && Math.hypot(d.x - q.x, d.y - q.y) <= 4; })
        .sort(function (d1, d2) { return Math.hypot(d1.x - q.x, d1.y - q.y) - Math.hypot(d2.x - q.x, d2.y - q.y); })[0];
      if (bk) { var sb = odaNo(Mi, bk.x + bk.nx * (bk.t / 2 + 0.25), bk.y + bk.ny * (bk.t / 2 + 0.25), 1) === en.oda ? 1 : -1, kb = kilitNoktasi(bk, sb, pr);
        if (odaNo(Mi, kb.buat[0] + Math.cos(kb.r * Math.PI / 180) * 0.15, kb.buat[1] + Math.sin(kb.r * Math.PI / 180) * 0.15, 1) === en.oda) { b.x = r3(kb.buat[0]); b.y = r3(kb.buat[1]); b.r = Math.round(kb.r * 10) / 10; b.kapi = { x: bk.x, y: bk.y }; b.kaynak = 'balkon-kapı'; } }
      // kapı olarak tanınmamış balkon kapısı (pencere-kapı, mimaride pencere sembolüyle): armatüre 1,5 m içindeki ≥ 0,6 m açıklığın odadaki ucu
      if (b.kaynak === 'balkon') { var ac = (Mi._aciklik || []).filter(function (x) { return (x.w || 0) >= 0.6 && Math.hypot(x.x - q.x, x.y - q.y) <= 1.5; }).sort(function (x1, x2) { return Math.hypot(x1.x - q.x, x1.y - q.y) - Math.hypot(x2.x - q.x, x2.y - q.y); })[0];
        if (ac) { var ux = Math.cos(ac.a), uy = Math.sin(ac.a), nx = -uy, ny = ux, tt = ac.t || 0.2, sg = odaNo(Mi, ac.x + nx * (tt / 2 + 0.25), ac.y + ny * (tt / 2 + 0.25), 1) === en.oda ? 1 : -1;
          [1, -1].some(function (e) { var px = ac.x + ux * e * (ac.w / 2 + pr.kasa) + nx * sg * tt / 2, py = ac.y + uy * e * (ac.w / 2 + pr.kasa) + ny * sg * tt / 2;
            if (odaNo(Mi, px + nx * sg * 0.15, py + ny * sg * 0.15, 1) !== en.oda) return false;
            b.x = r3(px); b.y = r3(py); b.r = Math.round(Math.atan2(ny * sg, nx * sg) * 1800 / Math.PI) / 10; b.kapi = { x: ac.x, y: ac.y }; b.kaynak = 'balkon-kapı'; return true; }); } }
      buatlar.push(b); anahtarlar.push({ t: 'anahtar', x: b.x, y: b.y, r: b.r, oto: 'duzen', buat: b.id, oda: o.anahtar });
    });
    return { buatlar: buatlar, anahtarlar: anahtarlar, uyari: uyari, hol: Object.keys(H).map(function (k) { return { bolge: +k, ad: H[k].isim }; }) };
  }
  // plana uygula: önceki otomatik anahtarlar (oto: 'duzen') ve elle taşınmamış buatlar yenilenir; anahtarlar odanın aydınlatma linyesine bağlanır
  function buatUygula(pl, Mi) {
    var K = Kt(), r = buatYerlestir(pl, Mi);
    pl.semboller = (pl.semboller || []).filter(function (q) { return !(q.oto === 'duzen' && q.t === 'anahtar' && !q.elle); });
    var elleA = {}; pl.semboller.forEach(function (q) { if (q.buat) elleA[q.buat] = 1; });
    r.anahtarlar.forEach(function (a) {
      if (elleA[a.buat]) return;
      // odanın lambalarının linyesi
      var lno = null; (pl.semboller || []).forEach(function (q) { var T0 = K.TUR[q.t]; if (lno == null && T0 && T0.g === 'isik' && q.l && odaNo(Mi, q.x, q.y, 3) === odaNo(Mi, a.x + Math.cos(a.r * Math.PI / 180) * 0.15, a.y + Math.sin(a.r * Math.PI / 180) * 0.15, 1)) lno = q.l; });
      if (lno == null) { var b = r.buatlar.filter(function (x) { return x.id === a.buat; })[0]; (pl.semboller || []).forEach(function (q) { var T0 = K.TUR[q.t]; if (lno == null && T0 && T0.g === 'isik' && q.l && b && q.oda === b.oda) lno = q.l; }); }
      var bb = r.buatlar.filter(function (x) { return x.id === a.buat && x.balkon; })[0];
      if (bb) { lno = null; (pl.semboller || []).forEach(function (q) { if (lno == null && q.l && Math.hypot(q.x - bb.lamba[0], q.y - bb.lamba[1]) < 0.05) lno = q.l; }); }
      if (lno != null) a.l = lno;
      pl.semboller.push(a);
    });
    pl.buatlar = r.buatlar;
    return r;
  }


  // ---------------------------------------------------------------- 5) HOL OMURGASI VE DEMET (v138)
  // Kök (pano ya da kat geçişi) → her odanın hol tarafındaki çıkış noktası: kat.js ızgarasında holün duvar bandını (holBant) izleyen ortak ağaç.
  // Ağaç köşe / dal düğümlerine indirgenir; her kenardan geçen linyeler 0,05 m aralıklı paralel çizilir. Sıra: ağacın düzlemsel DFS yaprak sırası
  // (soldaki dal önce) → aynı kenarda linyeler kesişmez; duvar hangi yandaysa demet o duvardan içeri doğru dizilir.
  function dirOf(a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; }
  function solN(d) { return [-d[1], d[0]]; }
  // sorti (sembol) hangi odada; duvar sembolünde normalin 15 cm önü
  function sortiOda(Mi, q) { var a = q.r != null ? q.r * Math.PI / 180 : null, x = q.x + (a != null ? Math.cos(a) * 0.15 : 0), y = q.y + (a != null ? Math.sin(a) * 0.15 : 0), o = odaNo(Mi, x, y, 3);
    if (o >= 0 || a == null) return o;
    // v143: duvar sembolünün önü oda değilse (yön ters ya da sembol duvar içinde): arkası, sonra 0,3 m yarıçap
    o = odaNo(Mi, q.x - Math.cos(a) * 0.15, q.y - Math.sin(a) * 0.15, 3); if (o >= 0) return o;
    var Z = Mi._odaIz; return Z ? odaNo(Mi, q.x, q.y, Math.ceil(0.3 / Z.res)) : -1; }
  // v145: yerel arama kutusu. Yol bulucu noktaların çevresindeki dikdörtgende (pay 3 m) arar; büyük planda (çok daireli kat) arama bütün
  // ızgarayı dolaşmaz. Kutuda yol yoksa bütün ızgarada yeniden aranır (sonuç değişmez, yalnız hız).
  function kutuYap(iz, pts, pay) { var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; pts.forEach(function (p) { if (!p) return; x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    if (!isFinite(x0)) return null; pay = pay == null ? 3 : pay; return { i0: Math.floor((x0 - pay - iz.ox) / iz.res), i1: Math.ceil((x1 + pay - iz.ox) / iz.res), j0: Math.floor((y0 - pay - iz.oy) / iz.res), j1: Math.ceil((y1 + pay - iz.oy) / iz.res) }; }
  function yb(iz, m, bas, agacH, donus, kutu) { var K = Kt(), y = kutu ? K._yolBul(iz, m, bas, agacH, donus, kutu) : null; return y || K._yolBul(iz, m, bas, agacH, donus); }
  // ızgara yol ağacı: kök noktasından hedeflere (yakından uzağa) en ucuz yollar; yollar köşe noktalarına indirgenmiş, hedef başına kökten uzaklık
  function izAgac(iz, m, kok, hedefler, donus) {
    var K = Kt(), agacH = new Uint8Array(iz.N), uz = new Float32Array(iz.N), c0 = iz.hc(kok[0], kok[1]), yollar = [], hUz = [], yolI = [];
    var kz = kutuYap(iz, [kok].concat(hedefler));
    if (c0 < 0) return { yollar: [], uz: hedefler.map(function () { return 0; }), hucre: [], yolI: [], kokP: null };
    agacH[c0] = 1; var hucre = [c0];
    hedefler.map(function (h, i) { return { h: h, i: i, d: Math.abs(h[0] - kok[0]) + Math.abs(h[1] - kok[1]) }; }).sort(function (a, b) { return a.d - b.d; }).forEach(function (o) {
      var cb = iz.hc(o.h[0], o.h[1]); if (cb < 0) { hUz[o.i] = 0; return; }
      if (agacH[cb]) { hUz[o.i] = uz[cb]; return; }
      var yol = yb(iz, m, cb, agacH, donus == null ? 8 : donus, kz); if (!yol) { hUz[o.i] = 0; return; }
      var u = uz[yol[0]]; for (var k = 1; k < yol.length; k++) { u += iz.res; if (!agacH[yol[k]]) { agacH[yol[k]] = 1; uz[yol[k]] = u; hucre.push(yol[k]); } }
      hUz[o.i] = u; yollar.push(K._sadelestir(iz, yol)); yolI.push(o.i);
    });
    return { yollar: yollar, uz: hUz, hucre: hucre, yolI: yolI, kokP: iz.xy(c0) };
  }
  // omurga: kökten çıkışlara ağaç (hücre ata işaretçili), sonra köşe / dal düğümleri ve kenarlar
  function omurgaKur(iz, m, kok, cikis, donus, kok0) {   // kok0: pano yüzü (verilirse kökün üstüne sanal düğüm: linyeler panodan paralel çıkar)
    var K = Kt(), N = iz.N, ata = new Int32Array(N).fill(-2), c0 = iz.hc(kok[0], kok[1]); if (c0 < 0) return null;
    ata[c0] = -1;
    var sira = cikis.map(function (h, i) { return { h: h, i: i, d: Math.abs(h[0] - kok[0]) + Math.abs(h[1] - kok[1]) }; }).sort(function (a, b) { return a.d - b.d; }), uc = [];
    var agacH = new Uint8Array(N); agacH[c0] = 1; var kz = kutuYap(iz, [kok].concat(cikis));
    sira.forEach(function (o) {
      var cb = iz.hc(o.h[0], o.h[1]); if (cb < 0) { uc[o.i] = -1; return; }
      uc[o.i] = cb; if (agacH[cb]) return;
      var yol = yb(iz, m, cb, agacH, donus, kz); if (!yol) { uc[o.i] = -1; return; }
      // yol: ağaçtaki hücreden başlangıca (çıkışa); ata: köke doğru
      for (var k = 1; k < yol.length; k++) { if (!agacH[yol[k]]) { agacH[yol[k]] = 1; ata[yol[k]] = yol[k - 1]; } }
    });
    return agacIndir(iz, agacH, ata, c0, uc, kok0);
  }
  // hücre ağacı (ata işaretçili) → köşe / dal / uç düğümleri
  function agacIndir(iz, agacH, ata, c0, uc, kok0) {
    var N = iz.N;
    // çocuk sayısı ve yön değişimi → anahtar düğümler
    var cocuk = {}, hc = []; for (var c = 0; c < N; c++) if (agacH[c] && ata[c] >= 0) { (cocuk[ata[c]] = cocuk[ata[c]] || []).push(c); }
    var ucSet = {}; uc.forEach(function (c) { if (c >= 0) ucSet[c] = 1; });
    var anahtar = function (c) { if (c === c0 || ucSet[c]) return true; var ch = cocuk[c] || []; if (ch.length !== 1) return true; var p = ata[c]; if (p < 0) return true; return (c - p) !== (ch[0] - c); };
    // kenarlar: anahtar düğümden anahtar düğüme (köke doğru yürüyerek)
    var dug = {}, kenar = [];
    var ekle = function (c) { if (!dug[c]) dug[c] = { c: c, p: iz.xy(c), ust: null, cocuk: [], kenar: null }; return dug[c]; };
    ekle(c0);
    Object.keys(cocuk).forEach(function () { });
    for (var c2 = 0; c2 < N; c2++) { if (!agacH[c2] || c2 === c0 || !anahtar(c2)) continue; var a = c2, b = ata[a], uzn = 1; while (b >= 0 && !anahtar(b)) { b = ata[b]; uzn++; } if (b < 0) b = c0; var A = ekle(c2), B = ekle(b); A.ust = B; B.cocuk.push(A); }
    var kk = dug[c0];
    if (kok0 && Math.hypot(kok0[0] - kk.p[0], kok0[1] - kk.p[1]) > 1e-3) { var R0 = { c: 'k0', p: kok0, ust: null, cocuk: [kk], kenar: null }; kk.ust = R0; dug.k0 = R0; kk = R0; }
    return { kok: kk, dug: dug, uc: uc };
  }
  // demet: her linyenin kökten çıkışlarına giden yol; kenar başına linye sırası ve yanal kaydırma; çizgi noktaları
  function demetCiz(Mi, om, linyeCikis, pr, cikisYon, sabit) {   // sabit (v200): düz devam eden hatta linye yerini korur (yanındaki ayrılınca basamak yapmaz)
    //   // cikisYon: çıkış hücresi → odaya doğru birim vektör (yol üstündeki çıkış sahte dal sayılır)
    var K = Kt(), sira = 0, yaprakSira = {};
    // düzlemsel DFS: çocuklar gelen yöne göre soldan sağa (sola dönüş önce)
    cikisYon = cikisYon || {};
    var cocuklar = function (d, gelis) {   // gerçek dallar + düğüm bir çıkışsa odaya doğru sahte dal; gelen yöne göre soldan sağa
      var L0 = d.cocuk.map(function (x) { return { x: x, dr: dirOf(d.p, x.p) }; });
      if (cikisYon[d.c] && d.cocuk.length) L0.push({ x: null, sahte: d.c, dr: cikisYon[d.c] });
      return L0.map(function (o) { o.ac = gelis ? Math.atan2(gelis[0] * o.dr[1] - gelis[1] * o.dr[0], gelis[0] * o.dr[0] + gelis[1] * o.dr[1]) : Math.atan2(o.dr[1], o.dr[0]); return o; }).map(function (o, i, H) {
        // v201: karşı duvardaki sorti (yön tam geri): öbür linyelerin döndüğü yanda sayılır
        if (sabit && !o.x && gelis && Math.abs(o.ac) > 3) { var tp = H.reduce(function (a, k) { return a + (k.x ? k.ac : 0); }, 0); o.ac = tp >= 0 ? Math.PI : -Math.PI; } return o;
      }).sort(function (a, b) { return b.ac - a.ac; });
    };
    var aralik = {};   // düğüm → alt ağacındaki yaprak sıraları [ilk, son]
    var gez = function (d, gelis) {
      var ilk = sira, ch = cocuklar(d, gelis);
      if (!ch.length) { yaprakSira[d.c] = sira++; aralik[d.c] = [ilk, sira - 1]; return; }
      ch.forEach(function (o) { if (o.x) gez(o.x, o.dr); else yaprakSira[o.sahte] = sira++; });
      aralik[d.c] = [ilk, sira - 1];
    };
    gez(om.kok, null);
    // linye sırası: çıkışlarının DFS yaprak sırasının (en küçük, en büyük) çifti, sözlük sırasıyla → her düğümde dallar soldan sağa
    // v201 (sabit): sırayı linyenin bittiği yer belirler; yol üstündeki ara sortiler sırayı değiştirmez
    var bitis = function (no) { if (!sabit) return linyeCikis[no]; var ara = {}; linyeCikis[no].forEach(function (c) { var d = om.dug[c]; d = d && d.ust; while (d) { ara[d.c] = 1; d = d.ust; } }); return linyeCikis[no].filter(function (c) { return !ara[c]; }); };
    var anahtarL = {}; Object.keys(linyeCikis).forEach(function (no) { var m = Infinity, M = -Infinity; bitis(no).forEach(function (c) { if (c >= 0 && yaprakSira[c] != null) { m = Math.min(m, yaprakSira[c]); M = Math.max(M, yaprakSira[c]); } }); anahtarL[no] = m === Infinity ? [1e9, 1e9] : [m, M]; });
    var kars = function (a, b) { if (om.siraZ) return om.siraZ[a] - om.siraZ[b]; return (anahtarL[a][0] - anahtarL[b][0]) || (anahtarL[a][1] - anahtarL[b][1]) || (+a - +b); };
    // kenar (çocuk düğüm c ile anılır) başına linyeler
    var kenarL = {}, yolL = {};
    Object.keys(linyeCikis).forEach(function (no) {
      var set = {};
      linyeCikis[no].forEach(function (c) { if (c < 0 || !om.dug[c]) return; var d = om.dug[c]; while (d && d.ust) { set[d.c] = 1; d = d.ust; } });
      Object.keys(set).forEach(function (c) { (kenarL[c] = kenarL[c] || []).push(no); });
      yolL[no] = set;
    });
    // kenar kaydırmaları
    var kaydir = {};
    var derin = function (c) { var n = 0, d = om.dug[c]; while (d && d.ust) { n++; d = d.ust; } return n; };
    var sirali = Object.keys(kenarL).map(function (c) { return [derin(c), c]; }).sort(function (a, b) { return a[0] - b[0]; }), yanlar = {};
    sirali.forEach(function (dc) {
      var c = dc[1], d = om.dug[c], u = d.ust, dr = dirOf(u.p, d.p), sl = solN(dr), L = kenarL[c].slice().sort(kars), n = L.length, yan;
      // duvar hangi yanda: kenarın iki yanında (0,15 m) duvara ızgara uzaklığı; belirgin fark yoksa demet ortalanır
      var yO = sabit ? (om.yanO = om.yanO || {}) : null; if (yO && yO[c] != null) yan = yO[c]; else { var m = [(u.p[0] + d.p[0]) / 2, (u.p[1] + d.p[1]) / 2], iz = K.izgara(Mi), du = function (s) { var c = iz.hc(m[0] + sl[0] * s * 0.15, m[1] + sl[1] * s * 0.15); return c < 0 ? 99 : iz.dist[c]; };
      var dl = du(1), dr2 = du(-1); yan = dl + 1 < dr2 && dl <= 2 ? 1 : dr2 + 1 < dl && dr2 <= 2 ? -1 : 0;   // +1: duvar solda
      if (sabit && u.ust) { var ps = 0, bo = Math.hypot(d.p[0] - u.p[0], d.p[1] - u.p[1]); for (var kk = 0; kk <= 8; kk++) { var tt = kk / 8, q0 = [u.p[0] + (d.p[0] - u.p[0]) * tt, u.p[1] + (d.p[1] - u.p[1]) * tt], dz = function (s) { for (var w = 1; w <= 3; w++) { var c2 = iz.hc(q0[0] + sl[0] * s * w * 0.08, q0[1] + sl[1] * s * w * 0.08); if (c2 >= 0 && iz.dist[c2] === 0) return w; } return 9; }; var a1 = dz(1), a2 = dz(-1); ps += a1 < a2 ? 1 : a2 < a1 ? -1 : 0; } yan = bo < 0.35 && Math.abs(ps) < 3 ? 0 : ps > 0 ? 1 : ps < 0 ? -1 : yan; }
      // v203: pano önünden yana dönen demet: ilk hat gövdenin hemen önünde, öbürleri dışa doğru (gövdenin ve öbür çıkışların üstüne taşmaz)
      if (sabit && om.panoN && u.ust && u.ust.c === 'k0') { var pd = sl[0] * om.panoN[0] + sl[1] * om.panoN[1]; if (Math.abs(pd) > 0.9) yan = pd > 0 ? -1 : 1; }
      if (yO) yO[c] = yan; }
      yanlar[c] = yan;
    });
    // v218: iki yanı da boş görünen kısa parça (kapı eşiği), düz devam ettiği parçanın duvarına yaslanır; yoksa demet ortalanıp yarısı duvarın içine, eşiğe taşar
    if (sabit) sirali.slice().reverse().forEach(function (dc) {
      var c = dc[1], d = om.dug[c], u = d.ust; if (!yanlar[c] || !u.ust || yanlar[u.c] !== 0) return;
      var a = dirOf(u.ust.p, u.p), b = dirOf(u.p, d.p); if (a[0] * b[0] + a[1] * b[1] > 0.9) yanlar[u.c] = yanlar[c];
    });
    sirali.forEach(function (dc) {
      var c = dc[1], d = om.dug[c], u = d.ust, dr = dirOf(u.p, d.p), L = kenarL[c].slice().sort(kars), n = L.length, yan = yanlar[c];
      if (sabit && u.ust && kaydir[u.c]) { var dg = dirOf(u.ust.p, u.p); if (dg[0] * dr[0] + dg[1] * dr[1] > 0.9 && L.every(function (no) { return kaydir[u.c][no] != null && !(yan > 0 && kaydir[u.c][no] > pr.demet * 0.6) && !(yan < 0 && kaydir[u.c][no] < -pr.demet * 0.6); })) { /* v218: miras alınan kaydırma hattı duvarın içine itiyorsa alınmaz */ kaydir[c] = {}; L.forEach(function (no) { kaydir[c][no] = kaydir[u.c][no]; }); return; } }
      L.forEach(function (no, k) { var o = yan > 0 ? -k * pr.demet : yan < 0 ? (n - 1 - k) * pr.demet : ((n - 1) / 2 - k) * pr.demet; (kaydir[c] = kaydir[c] || {})[no] = o; });
    });
    // linye başına parçalar: her kenar kendi kaydırmasıyla; düğümde gelen ve giden kenar dik ise köşe noktasında birleşir, eş doğrultudaysa dik basamak
    var cizgi = {}, uzun = {};
    Object.keys(linyeCikis).forEach(function (no) {
      var set = yolL[no], seg = [], L = 0, sg = {}, ek = [];
      var nokta = function (d, ust) { var dr = dirOf(ust.p, d.p), sl = solN(dr), o = kaydir[d.c][no]; return { a: [ust.p[0] + sl[0] * o, ust.p[1] + sl[1] * o], b: [d.p[0] + sl[0] * o, d.p[1] + sl[1] * o], dr: dr, sl: sl, o: o, son: null }; };
      Object.keys(set).forEach(function (c) { var d = om.dug[c]; sg[c] = nokta(d, d.ust); L += Math.hypot(d.p[0] - d.ust.p[0], d.p[1] - d.ust.p[1]); });
      // düğümde köşe: dik kenarlarda gelen ve giden çizgi kendi kaydırma doğrularının kesişiminde birleşir (gelen çizgi en uzaktaki köşeye kadar uzar)
      Object.keys(set).forEach(function (c) {
        var d = om.dug[c], u = d.ust; if (!u.ust || !set[u.c]) return;
        var g = sg[u.c], e = sg[c], dik = Math.abs(g.dr[0] * e.dr[0] + g.dr[1] * e.dr[1]) < 0.5;
        if (dik) { var X = [u.p[0] + g.sl[0] * g.o + e.sl[0] * e.o, u.p[1] + g.sl[1] * g.o + e.sl[1] * e.o], pj = (X[0] - u.p[0]) * g.dr[0] + (X[1] - u.p[1]) * g.dr[1]; e.a = X; g.son = g.son == null ? pj : Math.max(g.son, pj); }
        else { g.son = Math.max(g.son == null ? 0 : g.son, 0); if (Math.abs(g.o - e.o) > 1e-6) ek.push([g.b, e.a]); }   // eş doğrultuda kayma: dik basamak. v200: düz devam eden dal varsa gelen çizgi düğüme kadar uzar (arada boşluk kalıyordu)
      });
      Object.keys(sg).forEach(function (c) { var g = sg[c], d = om.dug[c]; if (g.son != null) g.b = [d.p[0] + g.sl[0] * g.o + g.dr[0] * g.son, d.p[1] + g.sl[1] * g.o + g.dr[1] * g.son]; seg.push([g.a, g.b]); });
      ek.forEach(function (x) { seg.push(x); });
      cizgi[no] = seg; uzun[no] = L;
    });
    // kaçınılmaz kesişme: bir düğümde dallar soldan sağa sıralıyken iki linyenin dal aralıkları iç içe geçiyorsa (biri ötekinin iki dalı arasına giriyorsa)
    // düzlemde birinin ötekini kesmesi gerekir. Aralıklar yalnız uçta değiyorsa (paylaşılan dal) kesişmeden çizilebilir.
    var kacinilmaz = 0;
    var gezK = function (d, gelis) {
      var ch = cocuklar(d, gelis);
      if (ch.length > 1) {
        var ara = []; Object.keys(linyeCikis).forEach(function (no) { var m = Infinity, M = -Infinity; ch.forEach(function (o, k) { if (o.x ? yolL[no][o.x.c] : linyeCikis[no].indexOf(o.sahte) >= 0) { m = Math.min(m, k); M = Math.max(M, k); } }); if (m < Infinity) ara.push([m, M]); });
        for (var i = 0; i < ara.length; i++) for (var j = i + 1; j < ara.length; j++) if (!(ara[i][1] <= ara[j][0] || ara[j][1] <= ara[i][0])) kacinilmaz++;
      }
      ch.forEach(function (o) { if (o.x) gezK(o.x, o.dr); });
    };
    gezK(om.kok, null);
    return { cizgi: cizgi, uzun: uzun, kaydir: kaydir, kenarL: kenarL, anahtarL: anahtarL, yolL: yolL, kacinilmaz: kacinilmaz };
  }
  // oda içi serbest duvar parçası (kiriş, kemer, yarım duvar, eşya çizgisi): iki yanı aynı odaysa (±0,25 m) kablo üstünden geçebilir.
  // Elle çizimde hatlar bunları görmezden gelir; ızgarada duvar sayılınca linye çevresinden dolaşıyordu (v139).
  function icDuvarAc(Mi, iz, m) {
    var onb = Mi._dzIcD; if (!onb || onb.iz !== iz) {
      var ac = [], R = 0.25;
      for (var c = 0; c < iz.N; c++) { if (iz.dist[c] !== 0) continue; var p = iz.xy(c);
        var ax = odaNo(Mi, p[0] - R, p[1], 0), bx = odaNo(Mi, p[0] + R, p[1], 0), ay = odaNo(Mi, p[0], p[1] - R, 0), by = odaNo(Mi, p[0], p[1] + R, 0);
        if ((ax >= 0 && ax === bx) || (ay >= 0 && ay === by)) ac.push(c); }
      onb = { iz: iz, ac: ac }; gizliYaz(Mi, '_dzIcD', onb);
    }
    onb.ac.forEach(function (c) { m[c] = Math.min(m[c], 1.5); });
    return m;
  }
  // holde kalmayı ödüllendiren maliyet: kat.js taban maliyeti (duvar bandı ucuz) + hol dışındaki hücrelere ceza
  function holMaliyet(Mi, iz, hol, pr, ekOda) {   // ekOda (v143): holle aynı sayılan dolaşım odası (panonun bulunduğu giriş / antre)
    var anah = hol.i + ':' + (ekOda == null ? '' : ekOda) + ':' + pr.holBant, onb = Mi._dzHolM; if (onb && onb.iz === iz && onb.v[anah]) return onb.v[anah];
    if (!onb || onb.iz !== iz) { onb = { iz: iz, v: {} }; gizliYaz(Mi, '_dzHolM', onb); }
    var m = new Float32Array(Kt()._maliyet(iz, pr.holBant, false, null, false));
    // holün içinde karşı duvara dik geçiş ucuz kalsın (oda ortası cezası 1,3 ile sınırlı); hol dışı pahalı
    for (var c = 0; c < iz.N; c++) { var p = iz.xy(c), o = odaNo(Mi, p[0], p[1], 0); if (o !== hol.i && (ekOda == null || o !== ekOda)) m[c] += 6; else if (iz.dist[c] > 0 && m[c] > 1.3) m[c] = 1.3; }
    icDuvarAc(Mi, iz, m); disCeza(Mi, iz, m); duvIcCeza(Mi, iz, m, 6);
    onb.v[anah] = m; return m;
  }
  // çıkış: odanın (holün çocuğu) hol tarafındaki demet ucu ve odadaki giriş noktası (buat)
  function cikisBilgi(Mi, pl, o, pr, D, AK, buatOda) {
    var b = buatOda[o.anahtar], ak = AK[o.i], d = ak && ak.kapi >= 0 ? D[ak.kapi] : null, pt, nb, t, dis = false;
    if (b) { var a = b.r * Math.PI / 180; pt = [b.x, b.y]; nb = [Math.cos(a), Math.sin(a)]; dis = !!b.disarida; }
    else if (d) { var s = d.oda[0] === o.i ? 1 : -1, k = kilitNoktasi(d, s, pr); pt = k.buat; nb = [Math.cos(k.r * Math.PI / 180), Math.sin(k.r * Math.PI / 180)]; }
    else if (ak && ak.duvar) { var dn = duvarNoktasi(Mi, o, odaHarita(Mi)[ak.ust]); if (!dn) return null; pt = [dn.x, dn.y]; nb = [Math.cos(dn.r * Math.PI / 180), Math.sin(dn.r * Math.PI / 180)]; }
    else return null;
    t = d ? d.t : 0.15;
    var ex = dis ? [pt[0] + nb[0] * pr.holBant, pt[1] + nb[1] * pr.holBant] : [pt[0] - nb[0] * (t + pr.holBant), pt[1] - nb[1] * (t + pr.holBant)];
    return { oda: o, giris: pt, nb: nb, t: t, cikis: ex, disarida: dis, buat: b || null };
  }
  function topoloji(pl, Mi) {
    var K = Kt(), pr = profil(pl), S = pl.semboller || [];
    if (pr.prizDuzen === 'kisa') return topolojiKisa(pl, Mi, pr);   // v200
    var anah = JSON.stringify([pl.pano, S.map(function (q) { return [q.t, q.x, q.y, q.r, q.l]; }), pl.buatlar || [], pl.gecis || null, pl.katH || '', Mi.W, Mi.H, (Mi.seg || []).length, Mi.imza || '', pr, pl.anaPano || null]);
    var onb = Mi._dzTopo || []; for (var oi = 0; oi < onb.length; oi++) if (onb[oi].a === anah) return onb[oi].v;   // son 4 plan durumu (geri al / alternatif karşılaştırma)
    var iz = K.izgara(Mi), O = K.odalar(Mi), OM = odaHarita(Mi), H = holBul(Mi), AK = anaKapilar(Mi), D = kapilar(Mi), bl = K.bolgeler(Mi);
    var buatOda = {}; (pl.buatlar || []).forEach(function (b) { if (!b.balkon) buatOda[b.oda] = b; });
    // v143: buatı olmayan odanın (yalnız priz / cihaz konmuş plan) hol çıkışı da buat kuralıyla bulunur: kilit tarafı, buatın arkası kapının öbür odası,
    // geniş açıklıkta uygun duvar. Bu buatlar plana yazılmaz, yalnız giriş noktası için kullanılır.
    var cikisB = Object.assign({}, buatOda); try { buatYerlestir({ semboller: [], profil: pl.profil }, Mi, { panosuz: true }).buatlar.forEach(function (b) { if (!b.balkon && !cikisB[b.oda]) cikisB[b.oda] = b; }); } catch (e) { }
    var mTaban = disCeza(Mi, iz, new Float32Array(K._maliyet(iz, 0.1, false, null, false))), out = { linye: {}, omurga: [], uyari: [], kesisme: 0, kacinilmaz: 0 };
    var yaySay = 0;
    var L = function (no) { return out.linye[no] = out.linye[no] || { parca: [], yatay: 0, uz: {}, ek: 0, gecisler: [] }; };
    var seg = function (no, a, b, tur) { if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6) return; L(no).parca.push({ t: 'L', p: [a, b], tur: tur || '' }); };
    var polySeg = function (no, p, tur) { for (var k = 1; k < p.length; k++) seg(no, p[k - 1], p[k], tur); };
    var pBol = pl.pano && bl.length ? K.bolgeBul(Mi, pl.pano.x, pl.pano.y) : -1;
    // sortiler: oda ve bölge
    var balkonB = (pl.buatlar || []).filter(function (b) { return b.balkon; }), odaAnah = {}; O.forEach(function (o) { odaAnah[o.anahtar] = o.i; });
    var sor = []; S.forEach(function (q, i) { if (typeof q.l !== 'number' || !K.TUR[q.t] || (K.TUR[q.t].g === 'zayif' && !pl.zayif)) return; /* v142: zayıf akım sözde planı (pl.zayif) cihazları linye sayar */ var so = { q: q, i: i, oda: sortiOda(Mi, q), b: bl.length ? K.bolgeBul(Mi, q.x, q.y) : -1 };
      if (so.oda < 0 && K.TUR[q.t].g === 'isik') { var bb = balkonB.filter(function (b) { return Math.hypot(b.lamba[0] - q.x, b.lamba[1] - q.y) < 0.05; })[0]; if (bb && odaAnah[bb.oda] != null) { so.oda = odaAnah[bb.oda]; so.balkonB = bb; so.b = bl.length ? K.bolgeBul(Mi, bb.x, bb.y) : -1; } }   // v141
      if (K.TUR[q.t].g === 'anahtar' && q.buat) { var ba = balkonB.filter(function (b) { return b.id === q.buat; })[0]; if (ba && odaAnah[ba.oda] != null) so.oda = odaAnah[ba.oda]; }
      sor.push(so); });
    var bolgeler = {}; sor.forEach(function (s) { (bolgeler[s.b] = bolgeler[s.b] || []).push(s); });
    Object.keys(bolgeler).forEach(function (bk) {
      var bi = +bk, ss = bolgeler[bk], hol = H[bi] || H[-1] || null, kok, ekUz = 0, gec = null;
      if (!pl.pano) return;
      if (bi === pBol || bi < 0 || !bl.length) { var pa = pl.pano.r != null ? pl.pano.r * Math.PI / 180 : null; kok = pa != null ? [pl.pano.x + Math.cos(pa) * pr.holBant, pl.pano.y + Math.sin(pa) * pr.holBant] : [pl.pano.x, pl.pano.y]; }
      else { gec = K.gecisNoktasi(pl, Mi, bi); if (!gec) return; kok = [gec.x, gec.y]; ekUz = gec.ek; }
      // odalar: holün çocuğu olan atası (çıkış odası) ve holden itibaren oda zinciri
      var zincir = function (oi) { var z = [], u = oi, g = 0; while (u != null && u >= 0 && AK[u] && u !== (hol && hol.i) && g++ < 20) { z.unshift(u); u = AK[u].ust; } return z; };
      var cikis = {}, liste = [], linyeC = {};
      ss.forEach(function (s) {
        var z = hol && s.oda >= 0 ? zincir(s.oda) : [];
        s.zincir = z;
        var cocuk = z.length ? z[0] : (hol && s.oda === hol.i ? hol.i : -1);
        if (cocuk < 0) { s.serbest = true; return; }
        if (!cikis[cocuk]) {
          var o = OM[cocuk], ci = cocuk === hol.i ? (buatOda[hol.anahtar] ? (function () { var b = buatOda[hol.anahtar], a = b.r * Math.PI / 180, nb = [Math.cos(a), Math.sin(a)]; return { oda: hol, giris: [b.x, b.y], nb: nb, t: 0, cikis: [b.x + nb[0] * pr.holBant, b.y + nb[1] * pr.holBant], disarida: true, buat: b }; })() : null) : cikisBilgi(Mi, pl, o, pr, D, AK, cikisB);
          cikis[cocuk] = ci || false; if (ci) { ci.idx = liste.length; liste.push(ci.cikis); }
        }
        if (!cikis[cocuk]) { s.serbest = true; return; }
        s.cikis = cikis[cocuk]; (linyeC[s.q.l] = linyeC[s.q.l] || {})[cocuk] = 1;
      });
      var k0 = null; if (!gec && pl.pano.r != null) { var c0p = iz.xy(iz.hc(kok[0], kok[1])), pn = [Math.cos(pl.pano.r * Math.PI / 180), Math.sin(pl.pano.r * Math.PI / 180)], dd0 = (c0p[0] - pl.pano.x) * pn[0] + (c0p[1] - pl.pano.y) * pn[1]; k0 = [c0p[0] - pn[0] * dd0, c0p[1] - pn[1] * dd0]; }   // pano yüzünde, kök hücresinin karşısı (dik çıkış)
      // v143: pano holün dışında, hole kapıyla bağlı küçük bir dolaşım odasındaysa (giriş, antre; < 8 m², ıslak / salon / yatak / mutfak değil) o oda da hol sayılır
      var ekOda = null; if (hol && !gec && pl.pano) { var pa2 = pl.pano.r != null ? pl.pano.r * Math.PI / 180 : null, po2 = odaNo(Mi, pl.pano.x + (pa2 != null ? Math.cos(pa2) * 0.3 : 0), pl.pano.y + (pa2 != null ? Math.sin(pa2) * 0.3 : 0), 2);
        if (po2 >= 0 && po2 !== hol.i && OM[po2] && OM[po2].A < 8 && !islakMi(OM[po2].isim) && !/salon|oturma|yatak|mutfak/.test(kucuk(OM[po2].isim)) && D.some(function (d) { return d.oda.indexOf(po2) >= 0 && d.oda.indexOf(hol.i) >= 0; })) ekOda = po2; }
      var om = liste.length && hol ? omurgaKur(iz, holMaliyet(Mi, iz, hol, pr, ekOda), kok, liste, 8, k0) : null, dm = null, dUz = {};
      if (om) {
        var lc = {}; Object.keys(linyeC).forEach(function (no) { lc[no] = Object.keys(linyeC[no]).map(function (c) { return om.uc[cikis[c].idx]; }); });
        var cy = {}; Object.keys(cikis).forEach(function (k) { var C = cikis[k]; if (!C || om.uc[C.idx] < 0) return; var v = [C.giris[0] - C.cikis[0], C.giris[1] - C.cikis[1]], n = Math.hypot(v[0], v[1]); if (n > 1e-6) cy[om.uc[C.idx]] = [v[0] / n, v[1] / n]; });
        dm = demetCiz(Mi, om, lc, pr, cy);
        // düğüm uzaklıkları (merkez çizgisi)
        var gz = function (d, u0) { dUz[d.c] = u0; d.cocuk.forEach(function (x) { gz(x, u0 + Math.hypot(x.p[0] - d.p[0], x.p[1] - d.p[1])); }); }; gz(om.kok, 0);
        out.omurga.push({ bolge: bi, kok: kok, dug: Object.keys(om.dug).length });
        Object.keys(dm.cizgi).forEach(function (no) {
          dm.cizgi[no].forEach(function (sg) { seg(+no, sg[0], sg[1], 'demet'); });
          L(+no).yatay += dm.uzun[no];
        });
        out.kesisme += kesismeSay(dm.cizgi); out.kacinilmaz = (out.kacinilmaz || 0) + dm.kacinilmaz;
      }
      // linye başına: çıkıştan odaya giriş ve oda içi
      var lnolar = {}; ss.forEach(function (s) { lnolar[s.q.l] = 1; });
      Object.keys(lnolar).forEach(function (nk) {
        var no = +nk, sl = ss.filter(function (s) { return s.q.l === no; }), Lr = L(no); Lr.ek = Math.max(Lr.ek, ekUz); if (gec) Lr.gecisler.push({ x: gec.x, y: gec.y, bolge: bi, ad: gec.panoBolge.ad, dusey: gec.dusey, yatay: gec.yatay, elle: gec.elle, izx: gec.x - gec.bolge.x1 + gec.panoBolge.x1, izy: gec.y - gec.bolge.y1 + gec.panoBolge.y1 });
        var isik = sl.some(function (s) { var g = K.TUR[s.q.t].g; return g === 'isik' || g === 'anahtar'; }) && !sl.some(function (s) { var g = K.TUR[s.q.t].g; return g === 'priz' || g === 'priz3' || g === 'cihaz'; });
        // çıkış odalarına göre grupla
        // v141: sırt sırta prizler (aynı duvarın iki yüzünde, aynı linyede, duvar boyunca ≤ 0,30 m kayık): ikincisi duvarın içinden birincisine bağlanır
        var sirt = []; if (!isik) { var dz = sl.filter(function (s) { return s.q.r != null && K.TUR[s.q.t] && (K.TUR[s.q.t].g === 'priz' || K.TUR[s.q.t].g === 'priz3'); }), es = {};
          dz.forEach(function (a) { if (es[a.i] != null) return; dz.forEach(function (b) { if (b === a || es[b.i] != null || es[a.i] != null) return;
            var na = [Math.cos(a.q.r * Math.PI / 180), Math.sin(a.q.r * Math.PI / 180)], nb2 = [Math.cos(b.q.r * Math.PI / 180), Math.sin(b.q.r * Math.PI / 180)], v = [b.q.x - a.q.x, b.q.y - a.q.y];
            if (na[0] * nb2[0] + na[1] * nb2[1] > -0.9) return; var dn = -(v[0] * na[0] + v[1] * na[1]), dt = Math.abs(v[0] * na[1] - v[1] * na[0]);
            if (dn > 0.02 && dn < 0.5 && dt <= 0.3) { es[a.i] = b.i; es[b.i] = a.i; var ilk = a.serbest && !b.serbest ? b : a; sirt.push({ ana: ilk, es: ilk === a ? b : a }); } }); });
          sirt.forEach(function (p) { p.es.sirtEs = true; }); }
        var grp = {}; sl.forEach(function (s) { if (s.serbest || s.sirtEs) return; (grp[s.cikis.oda.i] = grp[s.cikis.oda.i] || []).push(s); });
        Object.keys(grp).forEach(function (ck) {
          var C = cikis[ck], uc = om ? om.uc[C.idx] : -1, ucP = null;
          if (om && dm && uc >= 0 && dm.kaydir) {
            var d = om.dug[uc], u = d && d.ust; if (d && u && dm.kaydir[uc] && dm.kaydir[uc][no] != null) { var dr = dirOf(u.p, d.p), sn = solN(dr), o = dm.kaydir[uc][no]; ucP = [d.p[0] + sn[0] * o, d.p[1] + sn[1] * o]; }
            else if (d && !u) ucP = d.p;
          }
          var tabanUz = (om && uc >= 0 ? dUz[uc] || 0 : 0);
          // giriş noktası: aydınlatma buata; priz / cihaz kilit tarafında buatın ötesinde (demet aralığı kadar kaydırılmış)
          var g = C.giris, gir = g;
          if (!isik) { var dk = [C.nb[1], -C.nb[0]], kac = Object.keys(linyeC).filter(function (x) { return linyeC[x][ck]; }).map(Number).sort(function (a, b) { return a - b; }).indexOf(no) + 1; gir = [g[0] + dk[0] * pr.demet * kac, g[1] + dk[1] * pr.demet * kac]; }
          if (ucP) { var W = [gir[0] + C.nb[0] * ((ucP[0] - gir[0]) * C.nb[0] + (ucP[1] - gir[1]) * C.nb[1]), gir[1] + C.nb[1] * ((ucP[0] - gir[0]) * C.nb[0] + (ucP[1] - gir[1]) * C.nb[1])]; seg(no, ucP, W, 'gecis'); seg(no, W, gir, 'gecis'); Lr.yatay += Math.hypot(ucP[0] - W[0], ucP[1] - W[1]) + Math.hypot(W[0] - gir[0], W[1] - gir[1]); tabanUz += Math.hypot(ucP[0] - W[0], ucP[1] - W[1]) + Math.hypot(W[0] - gir[0], W[1] - gir[1]); }
          // oda içi (aşama 2: ızgara güzergâhı; ışık sortileri buattan düz) — aşama 3 ve 4 bunu değiştirir
          var hedef = grp[ck].map(function (s) { var a = s.q.r != null ? s.q.r * Math.PI / 180 : null; return a != null ? [s.q.x + Math.cos(a) * 0.15, s.q.y + Math.sin(a) * 0.15] : [s.q.x, s.q.y]; });
          if (isik) {
            grp[ck].forEach(function (s) { if (K.TUR[s.q.t].g === 'anahtar') Lr.uz[s.i] = tabanUz + Math.hypot(s.q.x - gir[0], s.q.y - gir[1]); });
            // v140: buat → lamba (ve lambadan lambaya) yay: açı profilde (30°); yay duvardan uzak yana bükülür; uzunluk yay boyu.
            // Çıkış odasının ardındaki odalar (örn. giyinme odasından girilen banyo): kendi buatı varsa hat önce o buata duvar boyunca
            // (oda zinciri içinde) gider, lambaları o buattan yayla bağlanır; elle çizimdeki gibi her oda kendi kapısından aydınlatılır.
            var lam = grp[ck].filter(function (s) { return K.TUR[s.q.t].g === 'isik'; }), odaGr = {}, sira0 = [];
            lam.forEach(function (s) { var bo = s.balkonB || (s.oda >= 0 && OM[s.oda] ? buatOda[OM[s.oda].anahtar] : null), k0 = s.balkonB ? 'bb' + s.balkonB.id : bo && s.oda !== +ck ? 'b' + s.oda : 'c';
              if (!odaGr[k0]) { odaGr[k0] = { b: k0 === 'c' ? null : bo, oda: s.oda, s: [] }; sira0.push(k0); } odaGr[k0].s.push(s); });
            sira0.sort(function (a, b) { return a === 'c' ? -1 : b === 'c' ? 1 : 0; });
            sira0.forEach(function (k0) {
              var G0 = odaGr[k0], son = gir, top = tabanUz;
              if (G0.b) {
                var izin2 = {}; (G0.s[0].zincir.length ? G0.s[0].zincir : [G0.oda]).forEach(function (o) { izin2[o] = 1; });
                var A3 = izAgac(iz, odaMaliyet(Mi, iz, izin2, pr), gir, [[G0.b.x, G0.b.y]], 8);
                if (A3.yollar.length) { A3.yollar[0].forEach(function (pt, k) { if (k) { var q0 = A3.yollar[0][k - 1]; seg(no, q0, pt, 'oda'); Lr.yatay += Math.hypot(pt[0] - q0[0], pt[1] - q0[1]); } });
                  if (A3.kokP) { seg(no, gir, A3.kokP, 'oda'); Lr.yatay += Math.hypot(A3.kokP[0] - gir[0], A3.kokP[1] - gir[1]); } var sonP = A3.yollar[0][A3.yollar[0].length - 1]; seg(no, sonP, [G0.b.x, G0.b.y], 'oda'); Lr.yatay += Math.hypot(sonP[0] - G0.b.x, sonP[1] - G0.b.y); }
                top += (A3.uz[0] || 0); son = [G0.b.x, G0.b.y];
              }
              var kalan = G0.s.slice();
              while (kalan.length) { kalan.sort(function (a, b) { return Math.hypot(a.q.x - son[0], a.q.y - son[1]) - Math.hypot(b.q.x - son[0], b.q.y - son[1]); }); var s0 = kalan.shift(), y0 = yayParca(iz, son, [s0.q.x, s0.q.y], pr.yayAci, yaySay++); if (y0) { L(no).parca.push(y0); var lu = y0.uz; Lr.yatay += lu; top += lu; } Lr.uz[s0.i] = top; son = [s0.q.x, s0.q.y]; }
            });
          } else {
            // v139: priz / cihaz zinciri: giriş noktasından duvara prizOfs mesafede, yalnız zincirdeki odalarda; sortiye duvardan kısa dik uzantı
            var izin = {}; grp[ck].forEach(function (s) { (s.zincir.length ? s.zincir : [s.oda]).forEach(function (o) { izin[o] = 1; }); }); if (C.disarida) izin[hol.i] = 1;
            var mOda = odaMaliyet(Mi, iz, izin, pr), kokP = C.disarida ? [gir[0] + C.nb[0] * pr.prizOfs, gir[1] + C.nb[1] * pr.prizOfs] : [gir[0] + C.nb[0] * pr.prizOfs, gir[1] + C.nb[1] * pr.prizOfs];
            seg(no, gir, kokP, 'giris'); Lr.yatay += pr.prizOfs; tabanUz += pr.prizOfs;
            // prizin uzantı ucu: önü (normal yönünde prizOfs); v144: önü oda dışı / duvar içiyse (sembol ters ya da duvarın öbür yüzünde) arkası
            var ek2 = grp[ck].map(function (s) { var a = s.q.r != null ? s.q.r * Math.PI / 180 : null; if (a == null) return [s.q.x, s.q.y];
              var on = [s.q.x + Math.cos(a) * pr.prizOfs, s.q.y + Math.sin(a) * pr.prizOfs], ar = [s.q.x - Math.cos(a) * pr.prizOfs, s.q.y - Math.sin(a) * pr.prizOfs];
              var yuz = function (sg) { return odaNo(Mi, s.q.x + Math.cos(a) * 0.06 * sg, s.q.y + Math.sin(a) * 0.06 * sg, 1) === s.oda; };
              if (yuz(1)) return on; if (yuz(-1)) return ar;
              // sembol duvarın içinde: önünde (yoksa arkasında) odaya ilk girilen noktadan prizOfs kadar içeri
              for (var sg = 1; sg >= -1; sg -= 2) for (var t0 = 0.03; t0 <= 0.6; t0 += 0.03) { var pp = [s.q.x + Math.cos(a) * t0 * sg, s.q.y + Math.sin(a) * t0 * sg]; if (odaNo(Mi, pp[0], pp[1], 0) === s.oda) return [pp[0] + Math.cos(a) * pr.prizOfs * sg, pp[1] + Math.sin(a) * pr.prizOfs * sg]; }
              return on; });
            var parc = function (a, b) { seg(no, a, b, 'oda'); Lr.yatay += Math.hypot(a[0] - b[0], a[1] - b[1]); };
            if (pr.prizDuzen === 'agac') {   // v139–v143 davranışı: girişten her prize en ucuz kol (ağaç)
              var A = izAgac(iz, mOda, kokP, ek2, 8), kokOturdu = null;
              A.yollar.forEach(function (p, k) {
                var q = duvaraOtur(Mi, p, pr.prizOfs); for (var m = 1; m < q.length; m++) parc(q[m - 1], q[m]);
                if (A.kokP && Math.hypot(p[0][0] - A.kokP[0], p[0][1] - A.kokP[1]) < 1e-6 && !kokOturdu) { kokOturdu = q[0]; parc(kokP, q[0]); }
                parc(q[q.length - 1], ek2[A.yolI[k]]);   // ızgara hücre merkezinden prizin uzantı ucuna
              });
              grp[ck].forEach(function (s, j) { Lr.uz[s.i] = tabanUz + (A.uz[j] || 0) + pr.prizOfs; var h = ek2[j]; seg(no, h, [s.q.x, s.q.y], 'sorti'); Lr.yatay += Math.hypot(h[0] - s.q.x, h[1] - s.q.y); });
            } else {
              // v144: seri hat (elle çizimdeki gibi): prizler girişten başlayıp duvar boyunca tek parça bir hatla sırayla bağlanır; dal yok.
              // Sıra: ızgara yol maliyetleriyle (duvar bandı ucuz, başka oda pahalı) girişten başlayan en kısa açık yol (≤ 11 priz tam, fazlası en yakın komşu)
              var S0 = seriSira(iz, mOda, kokP, ek2, pr.kolOran);
              [S0.sira].concat(S0.kol2 ? [S0.kol2] : []).forEach(function (kol) {
              var son = kokP, top2 = 0;
              kol.forEach(function (j2) {
                var yol = S0.yol(son, ek2[j2]);
                if (yol && yol.length > 1) { var q = uclariBagla(duvaraOtur(Mi, yol, pr.prizOfs), son, ek2[j2]); for (var m = 1; m < q.length; m++) parc(q[m - 1], q[m]);
                  top2 += yolBoy(q); }
                else { parc(son, ek2[j2]); top2 += Math.hypot(ek2[j2][0] - son[0], ek2[j2][1] - son[1]); }
                var s = grp[ck][j2]; Lr.uz[s.i] = tabanUz + top2 + pr.prizOfs; seg(no, ek2[j2], [s.q.x, s.q.y], 'sorti'); Lr.yatay += Math.hypot(ek2[j2][0] - s.q.x, ek2[j2][1] - s.q.y);
                son = ek2[j2];
              });
              });
            }
          }
        });
        sirt.forEach(function (p) { if (p.ana.serbest) { p.es.sirtEs = false; return; } seg(no, [p.ana.q.x, p.ana.q.y], [p.es.q.x, p.es.q.y], 'sirt'); var dd = Math.hypot(p.es.q.x - p.ana.q.x, p.es.q.y - p.ana.q.y); Lr.yatay += dd; Lr.uz[p.es.i] = (Lr.uz[p.ana.i] || 0) + dd; Lr.sirt = (Lr.sirt || 0) + 1; });
        // serbest sortiler (oda / hol bulunamadı): kökten ızgara güzergâhı
        var sr = sl.filter(function (s) { return s.serbest && !s.sirtEs; });
        if (sr.length) { var A2 = izAgac(iz, mTaban, kok, sr.map(function (s) { return [s.q.x, s.q.y]; }), 8); A2.yollar.forEach(function (p) { polySeg(no, p, 'serbest'); for (var k = 1; k < p.length; k++) Lr.yatay += Math.abs(p[k][0] - p[k - 1][0]) + Math.abs(p[k][1] - p[k - 1][1]); }); sr.forEach(function (s, j) { Lr.uz[s.i] = A2.uz[j] || 0; }); out.uyari.push('L' + no + ': ' + sr.length + ' sorti için oda / hol bulunamadı (serbest güzergâh)'); }
      });
    });
    onb = [{ a: anah, v: out }].concat(onb).slice(0, 24); gizliYaz(Mi, '_dzTopo', onb);
    return out;
  }
  // yay parçası: a → b, açı derece; bulge = tan(açı/4) (DXF); merkez, yarıçap, başlangıç / bitiş açısı (saat yönü tersine a1 → a2) ve yay boyu.
  // İki yandan hangisinin orta noktası duvara daha uzaksa o yana bükülür (eşitse sıra no ile dönüşümlü).
  function yayParca(iz, a, b, aci, sira) {
    var dx = b[0] - a[0], dy = b[1] - a[1], c = Math.hypot(dx, dy); if (c < 1e-6) return null;
    var th = Math.max(1, Math.min(170, aci || 30)) * Math.PI / 180, r = c / (2 * Math.sin(th / 2)), h = r - r * Math.cos(th / 2), n = [-dy / c, dx / c], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    var uz = function (sg) { var q = iz.hc(m[0] + n[0] * h * sg, m[1] + n[1] * h * sg); return q < 0 ? 0 : iz.dist[q]; }, u1 = uz(1), u2 = uz(-1);
    var sg = u1 > u2 ? 1 : u2 > u1 ? -1 : (sira % 2 ? -1 : 1);
    // sg = +1: yay sol yana (a→b yönünün solu) bükülür; merkez sağ yanda
    var cx = m[0] - n[0] * sg * (r - h), cy = m[1] - n[1] * sg * (r - h), A1 = Math.atan2(a[1] - cy, a[0] - cx) * 180 / Math.PI, A2 = Math.atan2(b[1] - cy, b[0] - cx) * 180 / Math.PI;
    // saat yönü tersine a1 → a2: sol yana bükülen yay a'dan b'ye saat yönünde gider → başlangıç b
    var a1 = sg > 0 ? A2 : A1, a2 = sg > 0 ? A1 : A2;
    return { t: 'Y', p: [a, b], tur: 'lamba', merkez: [r3(cx), r3(cy)], r: r3(r), a1: Math.round(a1 * 100) / 100, a2: Math.round(a2 * 100) / 100, bulge: r3(Math.tan(th / 4) * (sg > 0 ? -1 : 1)), aci: Math.round(th * 180 / Math.PI), uz: r * th };
  }
  // dik açılı yolun uçlarını tam a ve b noktalarına oturt (ızgara hücre merkezi yerine prizin uzantı ucu): ilk / son parçanın doğrultusu korunur,
  // komşu köşe kaydırılır; böylece hat prizde kesintisiz geçer (geri dönen kısa çıkıntı olmaz)
  function uclariBagla(q, a, b) {
    q = q.map(function (p) { return [p[0], p[1]]; });
    if (q.length === 1) return [a, [b[0], a[1]], b].filter(function (p, i, A) { return i === 0 || Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) > 1e-6; });
    var oturt = function (i0, i1, P) { var yat = Math.abs(q[i0][1] - q[i1][1]) < 1e-6; q[i0] = [P[0], P[1]]; if (yat) q[i1][1] = P[1]; else q[i1][0] = P[0]; };
    oturt(0, 1, a); if (q.length === 2) { q.push(b); var y2 = Math.abs(q[0][1] - q[1][1]) < 1e-6; q[1] = y2 ? [b[0], q[0][1]] : [q[0][0], b[1]]; }
    else oturt(q.length - 1, q.length - 2, b);
    return q.filter(function (p, i, A) { return i === 0 || Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) > 1e-6; });
  }
  function yolBoy(p) { var L = 0; for (var k = 1; k < p.length; k++) L += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]); return L; }
  // v144: seri priz sırası. Noktalar arası ızgara yolları (kat.js yol bulucu, aynı maliyet); maliyet yol hücrelerinin toplamı. Açık yol (girişten başlar,
  // dönmez) en küçük toplam maliyetle: ≤ 11 noktada bit maskeli dinamik programlama (tam), fazlasında en yakın komşu.
  var SH = null;
  function seriSira(iz, m, bas, nok, kolOran) {
    var K = Kt(), P = [bas].concat(nok), n = P.length, hc = P.map(function (p) { return iz.hc(p[0], p[1]); }), onb = {};
    var hedefH = SH && SH.length === iz.N ? SH : (SH = new Uint8Array(iz.N)), kz = kutuYap(iz, P);   // hedef dizisi paylaşılır (her çiftte yeniden ayrılmaz)
    var yolC = function (a, b) {   // a'dan b'ye hücre yolu (b → a sırasında döner), maliyet
      var k = a + ',' + b; if (onb[k]) return onb[k];
      var r = null; if (hc[a] >= 0 && hc[b] >= 0) { if (hc[a] === hc[b]) r = { y: [hc[a]], c: 0 }; else { hedefH[hc[b]] = 1; var y = yb(iz, m, hc[a], hedefH, 8, kz); hedefH[hc[b]] = 0; if (y) { var c = 0; y.forEach(function (h) { c += m[h]; }); r = { y: y.slice().reverse(), c: c }; } } }
      if (!r) r = { y: null, c: 1e4 + Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]) * 100 };
      onb[k] = r; onb[b + ',' + a] = { y: r.y ? r.y.slice().reverse() : null, c: r.c }; return r;
    };
    var sira = [], kol2 = null, kolBedel = 5;
    if (n - 1 <= 11) {
      var N1 = n - 1, F = 1 << N1, dp = new Float64Array(F * N1).fill(Infinity), ata = new Int16Array(F * N1).fill(-1);
      for (var j = 0; j < N1; j++) dp[(1 << j) * N1 + j] = yolC(0, j + 1).c;
      for (var mk = 1; mk < F; mk++) for (var j2 = 0; j2 < N1; j2++) { var v = dp[mk * N1 + j2]; if (!(mk & (1 << j2)) || v === Infinity) continue;
        for (var k2 = 0; k2 < N1; k2++) { if (mk & (1 << k2)) continue; var m2 = mk | (1 << k2), w = v + yolC(j2 + 1, k2 + 1).c; if (w < dp[m2 * N1 + k2]) { dp[m2 * N1 + k2] = w; ata[m2 * N1 + k2] = j2; } } }
      // en fazla iki kol: girişten iki yöne (elle çizimde mutfakta bir kol üst duvara, öbürü sağ duvardan alt duvara). İki kolun toplamı tek kolu
      // kolBedel (≈ 0,5 m) kadar geçmiyorsa tek kol seçilir. kol1 ∪ kol2 = hepsi; her kol kendi içinde en kısa sırada.
      var bestJ = function (mk) { var en = -1, ev = Infinity; for (var j3 = 0; j3 < N1; j3++) if (dp[mk * N1 + j3] < ev) { ev = dp[mk * N1 + j3]; en = j3; } return { c: mk ? ev : 0, j: en }; };
      var geri = function (mk, en) { var o2 = []; while (en >= 0) { o2.unshift(en); var o = ata[mk * N1 + en]; mk &= ~(1 << en); en = o; } return o2; };
      // v145: iki kol, toplamı tek hattın kolOran katına (profil, 1,3) kadar uzun olsa da seçilir: elle çizimde uzak duvardaki prizlere
      // kapıya yakın duvardan inilir, girişe yakın prize kısa ayrı kol atılır (mutfak örneği). Kollar girişten farklı yönlere çıkmalı.
      var tek = bestJ(F - 1), secim = { a: F - 1, c: tek.c }, sinir = tek.c * (kolOran || 1), enIyi = Infinity;
      // iki kol girişten farklı yönlere çıkmalı (aynı yöne çıkan iki kol aynı yoldan iki kez geçer)
      var ilkYon = function (mk) { var o2 = geri(mk, bestJ(mk).j); if (!o2.length) return null; var y = yolC(0, o2[0] + 1).y; return y && y.length > 1 ? y[1] - y[0] : null; };
      for (var mk4 = 1; mk4 < F - 1; mk4++) { if (mk4 & 1) { var b2 = bestJ(mk4), c2 = bestJ((F - 1) ^ mk4), t2 = b2.c + c2.c + kolBedel; if (t2 <= sinir && t2 < enIyi) { var y1 = ilkYon(mk4), y2 = ilkYon((F - 1) ^ mk4); if (y1 == null || y2 == null || y1 !== y2) { secim = { a: mk4, c: t2 }; enIyi = t2; } } } }
      sira = geri(secim.a, bestJ(secim.a).j); if (secim.a !== F - 1) kol2 = geri((F - 1) ^ secim.a, bestJ((F - 1) ^ secim.a).j);
    } else {
      var kal = nok.map(function (p, i) { return i; }), cur = 0;
      while (kal.length) { var bi = 0, bc = Infinity; kal.forEach(function (i, ix) { var c = yolC(cur, i + 1).c; if (c < bc) { bc = c; bi = ix; } }); cur = kal[bi] + 1; sira.push(kal[bi]); kal.splice(bi, 1); }
    }
    var idx = function (p) { if (p === bas) return 0; for (var i = 0; i < nok.length; i++) if (nok[i] === p) return i + 1; return -1; };
    return { sira: sira, kol2: kol2, yol: function (a, b) { var r = yolC(idx(a), idx(b)); return r.y ? K._sadelestir(iz, r.y) : null; } };
  }
  // farklı linyelerin demet parçaları arasındaki kesişmeler (uç noktada değme sayılmaz)
  function kesismeSay(cizgi, liste) {
    var P = []; Object.keys(cizgi).forEach(function (no) { cizgi[no].forEach(function (s) { P.push({ no: no, a: s[0], b: s[1] }); }); });
    var n = 0, ic = function (p, q, r, s) { var d1x = q[0] - p[0], d1y = q[1] - p[1], d2x = s[0] - r[0], d2y = s[1] - r[1], den = d1x * d2y - d1y * d2x; if (Math.abs(den) < 1e-12) return false;
      var t = ((r[0] - p[0]) * d2y - (r[1] - p[1]) * d2x) / den, u = ((r[0] - p[0]) * d1y - (r[1] - p[1]) * d1x) / den; return t > 0.01 && t < 0.99 && u > 0.01 && u < 0.99; };
    for (var i = 0; i < P.length; i++) for (var j = i + 1; j < P.length; j++) if (P[i].no !== P[j].no && ic(P[i].a, P[i].b, P[j].a, P[j].b)) { n++; if (liste) liste.push([P[i].no, P[j].no, P[i].a, P[i].b, P[j].a, P[j].b]); }
    return n;
  }
  // v200: düğümlerde bölünmüş parçalar önce birleştirilir; böylece düğüme denk gelen kesişme de sayılır (kesismeSay uçta değmeyi saymaz)
  function kesismeTam(cizgi, liste) {
    var B = {}; Object.keys(cizgi).forEach(function (no) {
      var G = {}, o = []; cizgi[no].forEach(function (s) { var dx = Math.abs(s[0][0] - s[1][0]), dy = Math.abs(s[0][1] - s[1][1]); if (dx < 1e-6 && dy < 1e-6) return; if (dx > 1e-6 && dy > 1e-6) { o.push(s); return; } var e = dy < 1e-6 ? 1 : 0, k = e + ':' + s[0][e].toFixed(3); (G[k] = G[k] || []).push([Math.min(s[0][1 - e], s[1][1 - e]), Math.max(s[0][1 - e], s[1][1 - e]), e, s[0][e]]); });
      Object.keys(G).forEach(function (k) { var L = G[k].sort(function (a, b) { return a[0] - b[0]; }), c = null, yaz = function () { if (c) o.push(c[2] ? [[c[0], c[3]], [c[1], c[3]]] : [[c[3], c[0]], [c[3], c[1]]]); }; L.forEach(function (q) { if (c && q[0] <= c[1] + 1e-3) c[1] = Math.max(c[1], q[1]); else { yaz(); c = q.slice(); } }); yaz(); }); B[no] = o; });
    var P = []; Object.keys(B).forEach(function (no) { B[no].forEach(function (s) { P.push([no, s]); }); }); var n = 0, E = 2e-3;
    for (var i = 0; i < P.length; i++) for (var j = i + 1; j < P.length; j++) { if (P[i][0] === P[j][0]) continue; var a = P[i][1], b = P[j][1], ya = Math.abs(a[0][1] - a[1][1]) < 1e-6, yb2 = Math.abs(b[0][1] - b[1][1]) < 1e-6; if (ya === yb2) continue; var h = ya ? a : b, v = ya ? b : a, x = v[0][0], y = h[0][1];
      if (x > Math.min(h[0][0], h[1][0]) + E && x < Math.max(h[0][0], h[1][0]) - E && y > Math.min(v[0][1], v[1][1]) + E && y < Math.max(v[0][1], v[1][1]) - E) { n++; if (liste) liste.push([P[i][0], P[j][0], [x, y]]); } }
    return n;
  }
  // kat.js linyeler() için: linyenin güzergâh nesnesi (serbest stildeki linyeRota sonucuyla aynı biçim + parca)
  function linyeRotasi(pl, Mi, no, s) {
    var T = topoloji(pl, Mi), l = T.linye[no]; if (!l) return null;
    var idx = []; (pl.semboller || []).forEach(function (q, i) { if (q.l === no) idx.push(i); });
    return { yollar: [], dug: [], yatay: l.yatay, baglanti: 0, uz: idx.map(function (i) { return l.uz[i] || 0; }), ek: l.ek, ofs: T.ofs || null, gecisler: l.gecisler, tavan: false, hucre: [], donus: 0, noktalar: [], parca: l.parca, proje: true };
  }


  // ---------------------------------------------------------------- 8) EN KISA GÜZERGÂH (v200)
  // Panodan (ya da kat geçişinden) her prize, cihaza ve anahtar buatına duvar kenarından en kısa yol. Kurallar:
  //  - hat duvarları izler, 90° döner; paralel linyeler eşit aralıklıdır ve kesişmez (MEGEP Elektrik Tesisat Projeleri 2.2.7); sıva altı hat yatay / düşey gider (EİTY md. 58 a.4)
  //  - duvar yalnız dik geçilir; geçiş bedeli (≈ 1 m hat) hattı gereksiz delik açmaktan alıkoyar; kapı boşluğundan geçmez, kasanın yanındaki duvardan geçer
  //  - banyo / duştan yalnız kendi sortisi için geçilir (EİTY md. 63 a.3); baca, şaft, asansör, merdiven, kolon ve bina dışı kapalıdır (EİTY md. 58 a.4)
  //  - demet sırası (v201, kullanıcı kuralı): önce biten linye duvardan en uzakta, en uzağa giden duvarın dibinde; biten linyenin sorti ucu devam edenlerin üstünden duvara iner
  //  - lamba: anahtarın buatından yayla (en kısa) bağlanır; anahtarsız lambaya hat doğrudan gider
  // Linyeler ortak bir güzergâh ağacını paylaşır, böylece ortak duvarda demet olurlar. Birkaç linye sırası denenir; kablosu en az, kesişmesi az olan seçilir.
  var KISA = { gecit: 5, gecitL: 30, duvar: 4, orta: 10, derinOrta: 60, bant2: 1.8, yari: 6, ikiz: 3, donus: 3, islak: 20, kapali: 60, derin: 0.12, kapi: 2, kasa: 2, lamba: 2, kesL: 0.4, ters: 1 };   // kapi (v214): kapı açıklığının önünden geçen hat hücresi; yakında başka duvar varsa oradan gidilir. lamba: tavan armatürünün üstünden geçen hücreye ek; kesL: lamba hattının başka linyeyi her kesişi (linye–linye kesişmesi 1)   // derin: panodan uzak yere eklenmenin küçük bedeli (gerilim düşümü)
  // v204: çizimde adı olmayan küçük mahalde etanj priz ya da termosifon varsa ıslak hacim sayılır: hat içinden geçirilmez, anahtarı dışarı konur
  function islakIsaret(pl, Mi, tam) {   // tam: bütün semboller verildi (etanj priz silindiyse ad geri alınır)
    if (!Mi) return; var OM = odaHarita(Mi), var_ = {}, deg = false; (pl.semboller || []).forEach(function (q) { if (q.t === 'etanj' || q.t === 'termosifon') var_[sortiOda(Mi, q)] = 1; });
    Object.keys(OM).forEach(function (k) { var o = OM[k]; if (o._adsiz) { if (tam && !var_[k]) { o.isim = o._adsiz; delete o._adsiz; deg = true; } } else if (var_[k] && /^mahal \d+$/i.test(o.isim) && o.A < 10) { o._adsiz = o.isim; o.isim = 'Islak hacim ' + o.isim.replace(/\D+/, ''); deg = true; } });
    if (deg) { gizliYaz(Mi, '_dzKisaM', null); var iz = Mi._iz; if (iz && iz._dzBel) gizliYaz(iz, '_dzBel', null); }
  }
  function kisaMaliyet(Mi, iz) {
    var onb = Mi._dzKisaM; if (onb && onb.iz === iz) return onb;
    var K = Kt(), OM = odaHarita(Mi), D = kapilar(Mi), N = iz.N, m = new Float32Array(N), sinif = new Uint8Array(N), islak = {}, kapali = {}, c, p;
    Object.keys(OM).forEach(function (k) { var ad = kucuk(OM[k].isim); if (/banyo|du[sş]\b|du[sş] |\bwc\b|tuvalet|lavabo|hela|[ıi]slak/.test(ad + ' ')) islak[k] = 1; if (/baca|[sş]aft|asans/.test(ad)) kapali[k] = 1; });
    (Mi._ozel || []).forEach(function (o) { if (!/^(asansor|saft|baca)$/.test(o.tip)) return; var k = odaNo(Mi, o.x, o.y, 1), O9 = OM[k]; if (O9 && O9.A < 9 && /^(mahal \d+|.*asans.*|.*[sş]aft.*)$/.test(kucuk(O9.isim))) kapali[k] = 1; });   // v217: içinde asansör / şaft yazan adsız küçük hacim: hat geçmez
    var ic = new Float32Array(N); duvIcCeza(Mi, iz, ic, 1);
    for (c = 0; c < N; c++) { var d = iz.dist[c]; m[c] = d === 0 || ic[c] ? KISA.duvar : d === 1 ? 1 : d === 2 ? KISA.bant2 : d === 3 ? KISA.orta : KISA.derinOrta; sinif[c] = d === 0 || ic[c] ? 1 : 0; }
    // oda içindeki serbest duvar parçası (kiriş, eşya çizgisi) engel değildir
    var ac = new Float32Array(N).fill(9); icDuvarAc(Mi, iz, ac); for (c = 0; c < N; c++) if (ac[c] < 9) { m[c] = KISA.bant2; sinif[c] = 0; }
    // kapı: iki yüzü boyunca duvar bandı sürer; eşik (kanat boşluğu) duvar gibi sayılır
    // v218: kapısız geçişin ucu dik duvara dayanıyorsa (sövesi yok) hat o duvarın dibinden düz devam eder; eşik cezası orada yoktur
    D.forEach(function (d) { d.duz = (d.kaynak === 'kanat' && !Mi._kapiDuz) || d.oda[0] < 0 || d.oda[1] < 0 ? [] : [1, 2].filter(function (u) { return koseUzak(Mi, d, u) <= 0.2; }); });
    var duzMu = function (d, s) { return d.duz.some(function (u) { return u === 1 ? s < d.g1 + 0.3 : s > d.g2 - 0.3; }); };
    D.forEach(function (d) {
      for (var s = d.g1 - 0.1; s <= d.g2 + 0.1; s += iz.res * 0.4) for (var o = -d.t / 2 - 0.26; o <= d.t / 2 + 0.26; o += iz.res * 0.4) {
        var q = iz.hc(d.ux * s + d.nx * (d.o + o), d.uy * s + d.ny * (d.o + o)); if (q < 0 || iz.dist[q] === 0) continue; if (Math.abs(o) > d.t / 2 + 0.16) { if (!sinif[q] && s > d.g1 + 0.05 && s < d.g2 - 0.05) m[q] = Math.max(KISA.kapi * 1.5, KISA.bant2); continue; }   // v217: kapı önünden de duvar hizasında geçilir, ikinci sıraya kaçılmaz
        if (Math.abs(o) <= d.t / 2 + 0.02) { if (duzMu(d, s) && s > d.g1 && s < d.g2) { m[q] = KISA.bant2; sinif[q] = 0; } else if (s > d.g1 + 0.05 && s < d.g2 - 0.05) { m[q] = d.tip === 'kapi' || d.w < 1.15 ? 45 : 8; sinif[q] = 1; } }
        else if (!sinif[q]) m[q] = s > d.g1 + 0.05 && s < d.g2 - 0.05 ? KISA.kapi : 1;
      }
    });
    // v215 (kullanıcı kuralı): duvar, kapı kasasının dibinden geçilmez; hat köşeden, duvar boyunca giden demetin yanından geçer ve öbür yüzde düz devam eder. Kasanın yanındaki duvar hücresi pahalıdır
    D.forEach(function (d) { [[d.g1, -1], [d.g2, 1]].forEach(function (u) { if (d.duz.indexOf(u[1] < 0 ? 1 : 2) >= 0) return; var gk = {}; for (var s = 0; s <= 0.45; s += iz.res * 0.4) for (var o = -d.t / 2; o <= d.t / 2 + 1e-9; o += iz.res * 0.4) { var sv = u[0] + u[1] * s, q = iz.hc(d.ux * sv + d.nx * (d.o + o), d.uy * sv + d.ny * (d.o + o)); if (q < 0 || gk[q]) continue; gk[q] = 1; m[q] = Math.max(m[q], KISA.duvar + KISA.kasa); sinif[q] = 1; } }); });
    // v217 (kullanıcı kuralı): linye duvarın sonuna kadar düz gider; duvar ortasından delinip öbür odaya geçilmez, geçiş köşededir (0,45 m)
    var yariC = new Uint8Array(N), kose = new Uint8Array(N), nxK = iz.nx, R9 = Math.round(0.45 / iz.res), bitis = function (c, dv) { for (var k = 1; k <= 2; k++) { var q = c + dv * k; if (q < 0 || q >= N) return false; if (sinif[q]) return true; } return false; };
    for (c = 0; c < N; c++) { if (sinif[c] || iz.dist[c] > 2) continue; if (!(bitis(c, 1) || bitis(c, -1)) || !(bitis(c, nxK) || bitis(c, -nxK))) continue; var i9 = c % nxK, j9 = (c / nxK) | 0; for (var dj9 = -R9; dj9 <= R9; dj9++) for (var di9 = -R9; di9 <= R9; di9++) { var a9 = i9 + di9, b9 = j9 + dj9; if (a9 >= 0 && b9 >= 0 && a9 < nxK && b9 < iz.ny) kose[b9 * nxK + a9] = 1; } }
    for (c = 0; c < N; c++) if (sinif[c] && !kose[c]) { m[c] += KISA.yari; yariC[c] = 1; }
    var wetI = {}, wetN = 0, wetO = new Int32Array(N), wetL = [], ham = null; Object.keys(islak).forEach(function (k) { if (wetN < 30) { wetI[k] = wetN++; wetL.push([]); } });   // v218: ıslak hacimdeki sortinin kendi linyesi odanın içinden, duvar dibinden gider
    var odaVar = Object.keys(OM).length > 0;
    for (c = 0; c < N; c++) { p = iz.xy(c); var od = odaNo(Mi, p[0], p[1], 0);
      if (odaVar && od < 0 && iz.dist[c] > 0 && iz.dist[c] <= 3 && m[c] < KISA.duvar) { var es = D.some(function (k) { return Math.hypot(p[0] - k.x, p[1] - k.y) <= k.w / 2 + 0.3; }); if (!es) { m[c] = KISA.duvar; sinif[c] = 1; if ([1, -1, iz.nx, -iz.nx].some(function (dv) { for (var k = 1; k <= 3; k++) { var q = c + dv * k; if (q < 0 || q >= N || iz.dist[q] === 0) return false; var pq = iz.xy(q); if (disMi(Mi, pq[0], pq[1])) return true; } return false; })) m[c] += 400; } }   // v217: dış duvarın dışına bitişik şerit bina dışıdır   // hiçbir odada olmayan, duvara bitişik hücre: duvarın içi
      if (od >= 0 && islak[od] && wetI[od] != null) { wetO[c] = wetI[od] + 1; wetL[wetI[od]].push([c, m[c]]); } if (od >= 0 && islak[od]) m[c] = Math.min(m[c] * KISA.islak, KISA.kapali - 2); if (od >= 0 && kapali[od]) m[c] += KISA.kapali; if (iz.engel && iz.engel[c]) m[c] += KISA.kapali; }
    // v217: ıslak hacmi saran duvarın içinden boyuna gidilmez (odanın içi pahalı olduğu için hat duvarın içinde yürüyordu)
    if (Object.keys(islak).length) { var yanI = new Uint8Array(N); for (c = 0; c < N; c++) { p = iz.xy(c); var oI = odaNo(Mi, p[0], p[1], 0); if (oI >= 0 && islak[oI]) yanI[c] = 1; } for (c = 0; c < N; c++) { if (!sinif[c] || yanI[c]) continue; var sI = 0; [1, -1, iz.nx, -iz.nx].forEach(function (dv) { for (var k = 1; k <= 5 && !sI; k++) { var q = c + dv * k; if (q < 0 || q >= N) break; if (yanI[q]) sI = wetO[q] || -1; if (!sinif[q]) break; } }); if (sI) { if (sI > 0) wetL[sI - 1].push([c, m[c]]); m[c] = Math.max(m[c], KISA.islak * 2.2); } } }
    // v203: ıslak hacmin kapı boşluğu da ıslak hacim sayılır (WC ile lavabo arasındaki geçişten hat yürüyordu)
    var kpG = {}; D.forEach(function (d) { if (!islak[d.oda[0]] && !islak[d.oda[1]]) return; for (var s = d.g1 + 0.02; s <= d.g2 - 0.02; s += iz.res * 0.4) for (var o = -d.t / 2 - 0.16; o <= d.t / 2 + 0.16; o += iz.res * 0.4) { var q = iz.hc(d.ux * s + d.nx * (d.o + o), d.uy * s + d.ny * (d.o + o)); if (q < 0 || kpG[q]) continue; var pq = iz.xy(q); if (odaNo(Mi, pq[0], pq[1], 0) >= 0) continue; kpG[q] = 1; if (Mi._kapiDuz) [d.oda[0], d.oda[1]].forEach(function (k9) { if (islak[k9] && wetI[k9] != null) wetL[wetI[k9]].push([q, m[q]]); }); m[q] *= KISA.islak; } });   // v240: _kapiDuz (yalnız Hatları düzenle'nin adayı): ıslak hacimdeki sortinin kendi linyesi kapı kasasının dibinden düz girebilir
    (Mi._ozel || []).forEach(function (o) { if (o.tip !== 'kolon') return; for (var x = o.x1; x <= o.x2; x += iz.res * 0.5) for (var y = o.y1; y <= o.y2; y += iz.res * 0.5) { var q = iz.hc(x, y); if (q >= 0 && m[q] < KISA.kapali) m[q] += KISA.kapali; } });
    // v214: şaft, baca ve asansör duvarla çevrilidir: hat çevresinden yürür (yalnız duvar çizgisi arandığı için odanın ortasından dolanıyordu)
    (Mi._ozel || []).forEach(function (o) { if (!/^(saft|asansor|baca)$/.test(o.tip)) return; for (var x = o.x1 - 0.1; x <= o.x2 + 0.1; x += iz.res * 0.4) for (var y = o.y1 - 0.1; y <= o.y2 + 0.1; y += iz.res * 0.4) { if (x > o.x1 && x < o.x2 && y > o.y1 && y < o.y2) continue; var q = iz.hc(x, y); if (q >= 0 && !sinif[q] && !(iz.engel && iz.engel[q]) && m[q] > KISA.bant2 && m[q] <= KISA.derinOrta) m[q] = KISA.bant2 * 1.7; } });
    disCeza(Mi, iz, m);
    // v218: duvarın içinde boyuna yürünmez: her duvar hücresinde, duvarı enine geçen doğrultu (bit 1: yatay, bit 2: düşey) serbest, öbürü pahalı
    var enine = new Uint8Array(N); for (c = 0; c < N; c++) { if (!sinif[c]) { enine[c] = 3; continue; } [[1, 1], [iz.nx, 2]].forEach(function (z) { var a = 9, b = 9; for (var k = 1; k <= 5; k++) { if (a > 8 && c + z[0] * k < N && !sinif[c + z[0] * k]) a = k; if (b > 8 && c - z[0] * k >= 0 && !sinif[c - z[0] * k]) b = k; } if (a + b <= 6) enine[c] |= z[1]; }); }
    onb = { iz: iz, m: m, sinif: sinif, enine: enine, yari: yariC, wet: wetN ? { o: wetO, L: wetL, m0: m } : null }; gizliYaz(Mi, '_dzKisaM', onb); return onb;
  }
  // gece 2026-12-30: dar ve uzun koridorun (en 1,6 m'ye kadar, boyu eninin en az 3 katı) duvardan uzak hücreleri. Plan pl.koridor ile işaretliyse demet koridoru buradan dik geçer:
  // karşı duvardaki sortilere giden bütün hatlar koridorun sonuna kadar gidip dönüyordu. Ortadan boyuna yürümek yine duvar dibinden pahalıdır
  function koridorOrta(Mi, iz) {
    var onb = Mi._dzKorid; if (onb && onb.iz === iz) return onb.L; var L = [], N = iz.N, nx = iz.nx, uz = function (c, dv) { var t = 0; [dv, -dv].forEach(function (e) { for (var q = c + e, k = 0; q >= 0 && q < N && k < 90 && iz.dist[q] !== 0; q += e, k++) t++; }); return (t + 1) * iz.res; }; Kt().odalar(Mi);
    for (var c = 0; c < N; c++) { if (iz.dist[c] < 3 || iz.dist[c] > 8) continue; var p = iz.xy(c), a, b; if (odaNo(Mi, p[0], p[1], 0) < 0) continue; a = uz(c, 1); b = uz(c, nx); if (Math.min(a, b) <= 1.6 && Math.max(a, b) >= 3 * Math.min(a, b)) L.push(c); }
    gizliYaz(Mi, '_dzKorid', { iz: iz, L: L }); return L;
  }
  // v218: çok kaynaklı Dijkstra. AR: diziler (g, on, kap, gs, hed, yığın), damga ile ayrılır (her aramada sıfırlanmaz). bas: [hücre, başlangıç bedeli, geliş yönü]…
  function enYakinHedef(AR, N, nx, mm, sf, enn, ikiz, ikB, agacH, bas, hedL) {
    var g = AR.g, on = AR.on, kap = AR.kap, gs = AR.gs, hed = AR.hed, gy = AR.gy, hK = AR.hK, hV = AR.hV, hn = 0, dmg = ++AR.dmg, disH = 0, donus = KISA.donus, i, u, c, k, kS, vS, l0, di, dv, q, y, i1, gel, g1, m1, dnB;
    for (i = 0; i < hedL.length; i++) { hed[hedL[i]] = dmg; if (mm[hedL[i]] >= 400) disH = 1; }
    if (hK.length < N * 4 + 16) { AR.hK = hK = new Float64Array(N * 4 + 16); AR.hV = hV = new Int32Array(N * 4 + 16); }
    for (var b = 0; b < bas.length; b += 3) { c = bas[b]; k = bas[b + 1]; g[c] = k; gs[c] = dmg; on[c] = -1; gy[c] = bas[b + 2]; i = hn++; while (i > 0) { u = (i - 1) >> 1; if (hK[u] <= k) break; hK[i] = hK[u]; hV[i] = hV[u]; i = u; } hK[i] = k; hV[i] = c; }
    while (hn > 0) {
      c = hV[0]; hn--; kS = hK[hn]; vS = hV[hn]; if (hn > 0) { i = 0; for (;;) { l0 = 2 * i + 1; if (l0 >= hn) break; if (l0 + 1 < hn && hK[l0 + 1] < hK[l0]) l0++; if (hK[l0] >= kS) break; hK[i] = hK[l0]; hV[i] = hV[l0]; i = l0; } hK[i] = kS; hV[i] = vS; }
      if (kap[c] === dmg) continue; kap[c] = dmg; if (hed[c] === dmg) return c;
      i1 = c % nx; gel = on[c] >= 0 ? c - on[c] : gy[c]; g1 = g[c]; m1 = mm[c]; dnB = sf[c] ? 40 : gel !== 0 ? donus : 0;   // duvarın içinde dönülmez, dallanılmaz
      for (di = 0; di < 4; di++) { if ((di === 0 && i1 === nx - 1) || (di === 1 && i1 === 0)) continue; dv = di === 0 ? 1 : di === 1 ? -1 : di === 2 ? nx : -nx; q = c + dv; if (q < 0 || q >= N || kap[q] === dmg || agacH[q] || (mm[q] >= 400 && !disH)) continue;
        y = g1 + (m1 + mm[q]) / 2 + (ikiz[q] ? ikB : 0) + (sf[q] && !(enn[q] & (di < 2 ? 1 : 2)) ? 25 : 0) + (gel === dv ? 0 : dnB);
        if (gs[q] !== dmg || y < g[q] - 1e-9) { gs[q] = dmg; g[q] = y; on[q] = c; if (hn >= hK.length) return -1; i = hn++; while (i > 0) { u = (i - 1) >> 1; if (hK[u] <= y) break; hK[i] = hK[u]; hV[i] = hV[u]; i = u; } hK[i] = y; hV[i] = q; } }
    }
    return -1;
  }
  // Ortak güzergâh ağacı. Hedefler sırayla eklenir; her hedef, kendi linyesinin o ana kadarki hattına en az EK kabloyla bağlanacağı yerden bağlanır
  // (ek kablo = yeni yol + ortak güzergâhta linyenin kendi hattına kadar geri dönüş). Tek hedefte bu, panodan en kısa yoldur. Ağaç hiç halka yapmaz.
  function kisaAgac(iz, M, c0, T, sira, cikmaz) {   // T: [{ no, h: hücre }], sira: linye numaraları; dönüş { agacH, ata, uc }
    var AR = iz._dzAR; if (!AR || AR.N !== iz.N) { AR = { N: iz.N, g: new Float64Array(iz.N), on: new Int32Array(iz.N), kap: new Int32Array(iz.N), gs: new Int32Array(iz.N), hed: new Int32Array(iz.N), gy: new Int32Array(iz.N), hep3: new Uint8Array(iz.N).fill(3), dmg: 0, hK: new Float64Array(4096), hV: new Int32Array(4096), kn: new Int32Array(iz.N), kd: 0, ek: new Int32Array(iz.N), es: new Int32Array(iz.N), ed: 0, ky: new Int32Array(iz.N) }; gizliYaz(iz, '_dzAR', AR); }
    var N = iz.N, nx = iz.nx, ata = new Int32Array(N).fill(-2), agacH = new Uint8Array(N), cocuk = {}, uc = T.map(function () { return -1; }), derin = new Int32Array(N);
    // v217 (kullanıcı kuralı): duvarın iki yüzünden birden hat gitmez. Ağaca giren hücrenin duvarın öbür yüzündeki karşılığı pahalanır; sonraki linyeler aynı yüze katılır
    var ikiz = new Uint8Array(N), ikizle = function (c, ust) { var dv = Math.abs(c - ust) === 1 ? nx : 1; [dv, -dv].forEach(function (d) { var k = 1, q = c + d, duv = 0; while (k <= 2 && q >= 0 && q < N && !M.sinif[q]) { k++; q += d; } if (k > 2) return; while (duv < 9 && q >= 0 && q < N && M.sinif[q]) { duv++; q += d; } if (duv >= 9) return; for (var j = 0; j < 2; j++, q += d) if (q >= 0 && q < N && !M.sinif[q]) ikiz[q] = 1; }); };
    var wetA = M.wet ? new Int32Array(N) : null, wetK = function (c, u) { if (wetA) wetA[c] = wetA[u] | (M.wet.o[c] ? 1 << (M.wet.o[c] - 1) : 0); };   // ağaçta köke giden yolun geçtiği ıslak hacimler
    ata[c0] = -1; agacH[c0] = 1; derin[c0] = 0; var hepsi = [c0];
    // önek belleği: aynı linyeler aynı sırayla eklenmişse ağacın o noktadaki hali yeniden hesaplanmaz (linye seçimi çok sayıda benzer deneme yapar)
    var olu = {};   // gece 2026-12-27: sortinin arkasından duvarı geçen kısa parça çıkmaz sokaktır: yalnız o sortiye gider, başka hat oradan devam etmez (geçiş köşeden)
    var BL = M.anah && !cikmaz ? iz._dzBel || (gizliYaz(iz, '_dzBel', { n: 0, m: new Map() }), iz._dzBel) : null, ikB = M.ikiz == null ? KISA.ikiz : M.ikiz, onK = M.anah + '|' + ikB + '|' + c0 + (cikmaz ? 'c' : ''), atla = 0; if (BL && BL.n > 60000) { BL.m.clear(); BL.n = 0; }
    var anL = sira.map(function (no) { var g = {}; T.forEach(function (h) { if (h.no === no && h.h >= 0) g[h.h] = 1; }); return onK += '/' + Object.keys(g).join(','); });
    if (BL) for (var pi = sira.length - 1; pi >= 0; pi--) { var es = BL.m.get(anL[pi]); if (!es) continue; atla = pi + 1; hepsi = es.h.slice(); for (var hi = 1; hi < hepsi.length; hi++) { var hc = hepsi[hi], ha = es.a[hi]; ata[hc] = ha; agacH[hc] = 1; derin[hc] = derin[ha] + 1; (cocuk[ha] = cocuk[ha] || []).push(hc); ikizle(hc, ha); wetK(hc, ha); } T.forEach(function (h, i) { if (h.h >= 0 && agacH[h.h] && sira.indexOf(h.no) < atla) uc[i] = h.h; }); break; }
    sira.forEach(function (no, sn) { if (sn < atla) return;
      var kendi = AR.kn, kD = ++AR.kd, kendiL = [c0], kalan = {}, nk = 0; kendi[c0] = kD;
      var kat = function (c) { while (c >= 0 && kendi[c] !== kD) { kendi[c] = kD; kendiL.push(c); c = ata[c]; } };
      T.forEach(function (h, i) { if (h.no !== no || h.h < 0) return; if (agacH[h.h]) { uc[i] = h.h; } (kalan[h.h] = kalan[h.h] || []).push(i); });
      nk = Object.keys(kalan).length;
      var benim = 0, mL9 = M.m; if (M.wet) { T.forEach(function (h) { if (h.no === no && h.h >= 0 && M.wet.o[h.h]) benim |= 1 << (M.wet.o[h.h] - 1); }); if (benim) { mL9 = new Float32Array(M.m); M.wet.L.forEach(function (L, i) { if (benim >> i & 1) L.forEach(function (q) { mL9[q[0]] = Math.max(1, q[1] * 1.8 + M.m[q[0]] - M.wet.m0[q[0]]); }); }); } }
      while (nk > 0) {
        // ortak ağaçtaki her hücrenin, bu linyenin hattına ağaç üzerinden uzaklığı
        var ek = AR.ek, es9 = AR.es, eD = ++AR.ed, kuy = AR.ky, kuyN = kendiL.length, b = 0, c, q, ko, z0; for (z0 = 0; z0 < kuyN; z0++) { c = kuy[z0] = kendiL[z0]; ek[c] = 0; es9[c] = eD; }
        while (b < kuyN) { c = kuy[b++]; ko = cocuk[c]; if (ko) for (z0 = 0; z0 < ko.length; z0++) { q = ko[z0]; if (es9[q] !== eD) { es9[q] = eD; ek[q] = ek[c] + 1; kuy[kuyN++] = q; } } q = ata[c]; if (q >= 0 && es9[q] !== eD) { es9[q] = eD; ek[q] = ek[c] + 1; kuy[kuyN++] = q; } }
        // en yakın hedefe Dijkstra: ayrı, yalnız tipli dizilerle çalışan işlev (linye seçimi bunu binlerce kez çağırır)
        var hedL = Object.keys(kalan).map(Number), bas9 = []; for (z0 = 0; z0 < hepsi.length; z0++) { c = hepsi[z0]; if (cikmaz && olu[c]) continue; if (wetA && (wetA[c] & ~benim)) continue; bas9.push(c, (es9[c] === eD ? ek[c] : 0) * 0.95 + derin[c] * KISA.derin, ata[c] >= 0 && !cocuk[c] ? c - ata[c] : 0); }
        var bul = enYakinHedef(AR, N, nx, mL9, M.sinif, M.enine || AR.hep3, ikiz, ikB, agacH, bas9, hedL), on = AR.on;
        if (cikmaz && bul >= 0) { var gx = bul, yab = false; while (!agacH[gx]) { if (M.arka[gx] && !M.arka[gx][bul]) yab = true; gx = on[gx]; } if (yab) { var mY = new Float32Array(mL9); Object.keys(M.arka).forEach(function (w) { mY[w] = M.m1[w]; }); bul = enYakinHedef(AR, N, nx, mY, M.sinif, M.enine || AR.hep3, ikiz, ikB, agacH, bas9, hedL); on = AR.on; } }
        if (bul < 0) break;
        var yol = [], x = bul; while (!agacH[x]) { yol.push(x); x = on[x]; }
        for (var k = yol.length - 1; k >= 0; k--) { var y1 = yol[k]; ata[y1] = x; (cocuk[x] = cocuk[x] || []).push(y1); derin[y1] = derin[x] + 1; agacH[y1] = 1; hepsi.push(y1); ikizle(y1, x); wetK(y1, x); if (cikmaz && (olu[x] || (M.arka[y1] && M.arka[y1][bul]))) olu[y1] = 1; x = y1; }
        kalan[bul].forEach(function (i) { uc[i] = bul; }); delete kalan[bul]; nk--; kat(bul);
      }
      if (BL && !BL.m.has(anL[sn])) { BL.m.set(anL[sn], { h: hepsi.slice(), a: hepsi.map(function (c) { return ata[c]; }) }); BL.n += hepsi.length; }
    });
    return { agacH: agacH, ata: ata, uc: uc };
  }
  // düğümleri duvardan eşit uzaklığa (ofs) ve sortinin tam hizasına oturt; aynı doğrultudaki parçalar birlikte kayar, dik açı bozulmaz
  function dugumOtur(Mi, om, ofs, hiza, sabitK) {   // sabitK (v203): { c, ek, v }: pano önündeki kök düğümün grubu duvara değil pano önü mesafesine oturur
    var W = Kt().duvarlar(Mi), L = Object.keys(om.dug).map(function (k) { return om.dug[k]; });
    [1, 0].forEach(function (ek) {   // ek = 1: yatay parçalar (y ortak), 0: düşey parçalar (x ortak)
      var gor = {};
      L.forEach(function (d0) {
        if (gor[d0.c]) return; var gr = [], yig = [d0]; gor[d0.c] = 1;
        while (yig.length) { var d = yig.pop(); gr.push(d); (d.ust ? [d.ust] : []).concat(d.cocuk).forEach(function (n) { if (gor[n.c] || Math.abs(n.p0[ek] - d.p0[ek]) > 1e-6) return; gor[n.c] = 1; yig.push(n); }); }
        var v = d0.p0[ek], yeni = null;
        if (sabitK && sabitK.ek === ek && gr.some(function (d) { return d.c === sabitK.c; })) { gr.forEach(function (d) { d.p[ek] = sabitK.v; }); return; }
        if (gr.some(function (d) { return d.c === 'k0'; })) return;   // pano hizası sabit
        if (gr.length === 1) { if (hiza[d0.c]) { var h = hiza[d0.c][ek]; if (Math.abs(h - v) <= 0.11) yeni = h; } }
        else {
          var lo = Infinity, hi = -Infinity; gr.forEach(function (d) { lo = Math.min(lo, d.p0[1 - ek]); hi = Math.max(hi, d.p0[1 - ek]); });
          var en = null; W.forEach(function (w) { if (Math.abs(ek ? w[1] - w[3] : w[0] - w[2]) > 1e-6) return; var wc = ek ? w[1] : w[0], a = Math.min(w[1 - ek], w[3 - ek]), b = Math.max(w[1 - ek], w[3 - ek]), ort = Math.min(hi, b) - Math.max(lo, a); if (ort < Math.min(0.15, (hi - lo) * 0.5)) return; var u = Math.abs(wc - v); var yk7 = u <= 0.16; if (u <= 0.24 && (!en || (yk7 && en.u > 0.16) || (yk7 === (en.u <= 0.16) && (ort > en.ort + 0.05 || (Math.abs(ort - en.ort) <= 0.05 && u < en.u))))) en = { u: u, wc: wc, ort: ort }; });
          if (en) yeni = en.wc + (v >= en.wc ? ofs : -ofs);
        }
        if (yeni != null) gr.forEach(function (d) { d.p[ek] = yeni; });
      });
    });
  }
  // v216 (kullanıcı kuralı): demet panonun ön yüzünden çıkar, pano gövdesini geçer geçmez panonun duvarına basamakla iner ve duvar dibinden gider.
  // Önceden pano önündeki sıra (duvardan 0,3 m) ilk dönüşe kadar sürüyordu. Kapı açıklığının önünden de duvar hizasında geçer.
  function duvaraIn(om, iz, M, pano, c0, pDer, ofs, gen, nL, demet, kolSg) {   // kolSg: kolon hattının geldiği yan (duvar dibi onundur, linyeler orada inmez)
    var a = pano.r * Math.PI / 180, n = [Math.cos(a), Math.sin(a)], ek = Math.abs(n[0]) > 0.7 ? 0 : 1, tk = 1 - ek, kok = om.dug[c0]; if (!kok || Math.abs(Math.abs(n[ek]) - 1) > 1e-3) return;
    var isa = n[ek] > 0 ? 1 : -1, vD = pano[ek ? 'y' : 'x'] + isa * ofs, ayni = function (x, y) { return Math.abs(x.p0[ek] - y.p0[ek]) < 1e-6; };
    kok.cocuk.slice().forEach(function (x, xi) { if (!ayni(x, kok)) return; var sg = x.p0[tk] > kok.p0[tk] ? 1 : -1; if (sg === kolSg) return; var uz = function (d) { return (d.p0[tk] - kok.p0[tk]) * sg; }, zin = [kok, x], d = x, y;
      while ((y = d.cocuk.filter(function (z) { return ayni(z, d); })[0])) { zin.push(y); d = y; }
      var son = uz(d), uj = gen / 2 + 0.08 + nL * demet, ix = -1; for (var i = 1; i < zin.length; i++) if (uz(zin[i]) >= uj + 0.2) { ix = i; break; } if (ix < 0) return; uj = Math.max(uj, uz(zin[ix - 1]) + (ix > 1 ? 0.15 : 0)); if (son - uj < 0.6) return;
      // duvardan ayrılıp odaya dönecek kısa yolda inip çıkmak yalnız fazladan köşe olur
      var say9 = function (z) { return 1 + z.cocuk.reduce(function (t9, w) { return t9 + say9(w); }, 0); }, yon9 = 0; zin.forEach(function (z9, k9) { if (k9 < ix) return; z9.cocuk.forEach(function (w) { var f9 = (w.p0[ek] - z9.p0[ek]) * isa; if (Math.abs(f9) > 0.05) yon9 += (f9 > 0 ? 1 : -1) * say9(w); }); }); if (yon9 > 0 && son - uj < 1.4) return;
      // duvar gerçekten sürüyor mu, önünde engel var mı
      var say = 0, iyi = 0; for (var t = uj; t <= son; t += iz.res) { var q = [0, 0]; q[tk] = kok.p0[tk] + sg * t; q[ek] = vD + isa * ofs * 0.4; var c = iz.hc(q[0], q[1]); say++; if (c < 0 || M.m[c] >= KISA.kapali) return; if (!M.sinif[c] && M.m[c] <= KISA.kapi) iyi++; } if (iyi < say * 0.6) return;
      var u = zin[ix - 1], z = zin[ix], J = function (ad, v) { var p = [0, 0]; p[tk] = kok.p0[tk] + sg * uj; p[ek] = v; return om.dug[ad] = { c: ad, p0: p, p: p.slice(), ust: null, cocuk: [], kenar: null }; }, j1 = J('j' + xi, u.p0[ek]), j2 = J('i' + xi, vD);
      u.cocuk[u.cocuk.indexOf(z)] = j1; j1.ust = u; j1.cocuk = [j2]; j2.ust = j1; j2.cocuk = [z]; z.ust = j2; for (var k = ix; k < zin.length; k++) { zin[k].p0 = zin[k].p0.slice(); zin[k].p0[ek] = vD; zin[k].p = zin[k].p0.slice(); } });
  }
  // duvar sembolünün önü oda değil, arkası odaysa yönü çevir (sembol tam duvar çizgisindeyken yaslama öbür yüzü seçebilir)
  function yonDuzelt(Mi, q) {
    if (!q || q.r == null) return; Kt().odalar(Mi); var a = q.r * Math.PI / 180, n = [Math.cos(a), Math.sin(a)], bak = function (sg) { for (var t = 0.1; t <= 0.45; t += 0.05) if (odaNo(Mi, q.x + n[0] * t * sg, q.y + n[1] * t * sg, 0) >= 0) return t; return 9; };
    var o = bak(1), g = bak(-1); if (o <= 0.2 || g >= 9 || g >= o) return;
    q.r = Math.round(((q.r + 180) % 360) * 10) / 10;
  }
  // aydınlatma: hangi lamba hangi buattan / anahtardan beslenir (v203, MEGEP 2.2.2, Şekil 2.14–2.17):
  //  1) aplik (ayna lambası): aynı odadaki en yakın anahtar, banyo / lavaboda içeride olabilir
  //  2) banyo, WC, lavabo, balkon: kapısının öbür yanındaki anahtar; öbür yan da WC / lavabo ise onun kapısının dışı. Komütatör iki yere bakabilir
  //  3) öbür odalar: odadaki anahtarlar; birden çok anahtar ve lamba varsa eşleştirme toplam boyu en az olacak biçimde, her anahtara bir lamba
  //  4) vaviyen çifti tek anahtar gibi sayılır; panoya yakın olan beslenir, öbürü lambaya bağlanır (vav)
  //  5) bina dışındaki lamba (giriş kapısı önü): 3 m içinde boşta kalan anahtar ya da komütatörün ikinci devresi
  // v217: aynı anahtardaki üç ve daha çok lamba: sıralara ayrılır (uzun kenar boyunca), her sıra lambadan lambaya bağlanır, buattan her sıraya bir hat çıkar
  function lambaSiralari(I, S) {
    var kume = function (e) { var L = I.slice().sort(function (a, b) { return S[a][e] - S[b][e]; }), G = []; L.forEach(function (i) { var g = G[G.length - 1]; if (g && S[i][e] - S[g[g.length - 1]][e] <= 0.5) g.push(i); else G.push([i]); }); return G; };
    var Y = kume('y'), X = kume('x'), en = function (G, e) { return G.map(function (g) { return g.slice().sort(function (a, b) { return S[a][e] - S[b][e]; }); }); };
    if (Y.length === X.length) { var w = function (e) { var v = I.map(function (i) { return S[i][e]; }); return Math.max.apply(null, v) - Math.min.apply(null, v); }; return w('x') >= w('y') ? en(Y, 'x') : en(X, 'y'); }
    return Y.length < X.length ? en(Y, 'x') : en(X, 'y');
  }
  function lambaHatlari(b, I, S) {   // → [{ j: lamba, p: çıkış noktası, u: lambanın bağlı olduğu lamba (yoksa buat) }], bağlanma sırasıyla
    if (I.length < 3) return I.map(function (j) { return { j: j, p: b, u: null }; }); var out = [];
    lambaSiralari(I, S).forEach(function (g) { var e = 0; g.forEach(function (j, k) { if (Math.hypot(S[j].x - b[0], S[j].y - b[1]) < Math.hypot(S[g[e]].x - b[0], S[g[e]].y - b[1])) e = k; }); out.push({ j: g[e], p: b, u: null }); for (var k = e + 1; k < g.length; k++) out.push({ j: g[k], p: [S[g[k - 1]].x, S[g[k - 1]].y], u: g[k - 1] }); for (var k2 = e - 1; k2 >= 0; k2--) out.push({ j: g[k2], p: [S[g[k2 + 1]].x, S[g[k2 + 1]].y], u: g[k2 + 1] }); });
    return out;
  }
  function anahtarDagit(pl, Mi) { islakIsaret(pl, Mi);
    var K = Kt(), S = pl.semboller || [], O = K.odalar(Mi), OM = odaHarita(Mi), D = kapilar(Mi), odaAnah = {}, A = [], lam = {}, eksik = [], eksikDis = [], vav = {}, p0 = pl.pano || { x: 0, y: 0 };
    O.forEach(function (o) { odaAnah[o.anahtar] = o.i; });
    var gr = function (i) { var T0 = K.TUR[S[i].t]; return T0 ? T0.g : ''; }, uz = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
    (pl.buatlar || []).forEach(function (b) { A.push({ id: b.id, x: b.x, y: b.y, r: b.r, oda: b.balkon ? -2 : odaAnah[b.oda] == null ? -1 : odaAnah[b.oda], buat: true, balkon: b.balkon ? b.lamba : null, lam: [], sem: [], kom: [] }); });
    S.forEach(function (q, i) { if (gr(i) !== 'anahtar') return; var a = q.buat && A.filter(function (b) { return b.id === q.buat; })[0]; if (a) { a.sem.push(i); a.t = q.t; return; } A.push({ id: 's' + i, x: q.x, y: q.y, r: q.r, t: q.t, oda: sortiOda(Mi, q), lam: [], sem: [i], kom: [], serbest: true }); });
    var bagla = function (a, i) { a.lam.push(i); lam[i] = a; };
    // v247: kullanıcının lamba hattıyla bağladığı anahtar (q.anh = anahtarın kimliği) kuraldan önce gelir
    var oda = {}, dis = []; S.forEach(function (q, i) { if (gr(i) !== 'isik') return;
      if (q.anh) { var ea = A.filter(function (a) { return a.sem.some(function (j) { return S[j].id === q.anh; }); })[0]; if (ea) { ea.elle = true; bagla(ea, i); return; } }
      var bb = A.filter(function (a) { return a.balkon && Math.hypot(a.balkon[0] - q.x, a.balkon[1] - q.y) < 0.05; })[0]; if (bb) { bagla(bb, i); return; }
      var o = sortiOda(Mi, q); if (o < 0 || !OM[o]) dis.push(i); else (oda[o] = oda[o] || []).push(i); });
    var icte = function (k) { return A.filter(function (a) { return a.oda === k && !a.ozel; }); }, dv = function (a) { return a.t === 'komutator' ? 2 : 1; };
    // 1) aplik
    Object.keys(oda).forEach(function (k) { var dk = anahtarDisi(OM[k].isim);
      oda[k] = oda[k].filter(function (i) { if (S[i].t !== 'aplik') return true; var L = icte(+k).filter(function (a) { return a.serbest && a.t !== 'vaviyen' && uz(a, S[i]) <= 1.6; }).sort(function (a, b) { return uz(a, S[i]) - uz(b, S[i]); }); if (!L.length || (!dk && icte(+k).length < 2)) return true; L[0].ozel = true; bagla(L[0], i); return false; });
      if (!oda[k].length) delete oda[k]; });
    // 2) anahtarı dışarıda olan yerler
    Object.keys(oda).map(Number).filter(function (k) { return anahtarDisi(OM[k].isim); }).forEach(function (k) {
      var b0 = icte(k).filter(function (a) { return a.buat; })[0]; if (b0) { oda[k].forEach(function (i) { bagla(b0, i); }); delete oda[k]; return; }
      var bal = /balkon|teras/.test(kucuk(OM[k].isim)), en = null, gez = {}; gez[k] = 1;
      var ara = function (nere, kat) { D.forEach(function (d) { if (d.oda.indexOf(nere) < 0) return; var ob = d.oda[0] === nere ? d.oda[1] : d.oda[0]; if (ob < 0 || !OM[ob] || gez[ob]) return; var kendi = oda[ob] && !anahtarDisi(OM[ob].isim), aday = icte(ob).filter(function (a) { return a.serbest && a.t !== 'vaviyen' && a.kom.length < dv(a); });
          aday.forEach(function (a) { var u = uz(a, d); if (u > (bal ? 3.5 : 1.1)) return; if (kendi && aday.concat(icte(ob).filter(function (x) { return x.t === 'vaviyen' || x.buat; })).length < 2 && dv(a) < 2) return; var pu = u + kat * 10 + (bal ? uz(a, S[oda[k][0]]) * 0.5 : 0); if (!en || pu < en.u) en = { u: pu, a: a }; });
          if (!en && !kat && anahtarDisi(OM[ob].isim)) { gez[ob] = 1; ara(ob, 1); } }); };
      ara(k, 0); if (en) { en.a.kom.push(k); oda[k].forEach(function (i) { bagla(en.a, i); }); delete oda[k]; } });
    // 3) odalar
    Object.keys(oda).map(Number).forEach(function (k) {
      if (anahtarDisi(OM[k].isim)) { eksik.push(k); return; }
      var L = icte(k).filter(function (a) { return !a.kom.length && !a.elle; }); if (!L.length) L = icte(k).filter(function (a) { return !a.kom.length; }); if (!L.length) L = icte(k).filter(function (a) { return a.kom.length < dv(a); }); if (!L.length) { eksik.push(k); return; }
      var V = L.filter(function (a) { return a.t === 'vaviyen'; }).sort(function (a, b) { return uz(a, p0) - uz(b, p0); }), U = L.filter(function (a) { return a.t !== 'vaviyen'; }), I = oda[k];
      if (V.length) { V[0].es = V.slice(1); U.unshift(V[0]); }
      if (V.length > 1 && I.length === 1) { bagla(V[0], I[0]); return; }
      // gece 2027-01-02: odanın armatürleri iki ayrı linyedeyse (9'dan çok armatür) her linyenin kendi anahtarı olur; bir anahtar iki linyeyi kesemez, ikinci linyenin lamba hattı anahtarsız kalıyordu
      if (I.length > 9 && U.length > 1) { var LG = {}; I.forEach(function (i) { var n = S[i].l; if (typeof n === 'number') (LG[n] = LG[n] || []).push(i); }); var LK = Object.keys(LG).sort(function (a, b) { return LG[b].length - LG[a].length; });
        if (LK.length > 1 && LK.length <= U.length && LK.reduce(function (t, n) { return t + LG[n].length; }, 0) === I.length) { var bosU = U.slice(), ort = function (L) { return { x: L.reduce(function (t, i) { return t + S[i].x; }, 0) / L.length, y: L.reduce(function (t, i) { return t + S[i].y; }, 0) / L.length }; }, es = LK.map(function (n) { var o = ort(LG[n]); bosU.sort(function (a, b) { return uz(a, o) - uz(b, o); }); return [bosU.shift(), LG[n]]; });
          es.forEach(function (e) { e[1].forEach(function (i) { bagla(e[0], i); }); }); return; } }
      // v217: büyük salon / işyeri: birden çok anahtar varsa lamba sıraları anahtarlara paylaştırılır (komütatör iki sıra)
      if (I.length >= 4 && U.length > 1) { var Rk = lambaSiralari(I, S); if (Rk.length > 1) { var dU = U.map(dv), tU = dU.reduce(function (a, b) { return a + b; }, 0), uS = U.slice(), k9 = 0, kat9 = Math.max(1, Rk.length / tU); uS.forEach(function (a, ix) { var son = ix === uS.length - 1 ? Rk.length : Math.min(Rk.length, Math.round(dU.slice(0, ix + 1).reduce(function (x, y) { return x + y; }, 0) * kat9)); for (; k9 < son; k9++) Rk[k9].forEach(function (i) { bagla(a, i); }); }); return; } }
      var ata = null; if (U.length > 1 && I.length > 1 && U.length <= 5 && I.length <= 7) { var m = Math.min(U.length, I.length), dene = function (u, kul, top, sec) { if (ata && top >= ata.top) return; if (u === U.length || Object.keys(kul).length === m) { if (Object.keys(kul).length === m) ata = { top: top, sec: sec.slice() }; return; } I.forEach(function (i, ix) { if (kul[ix]) return; kul[ix] = 1; sec.push([U[u], i]); dene(u + 1, kul, top + uz(U[u], S[i]), sec); sec.pop(); delete kul[ix]; }); if (U.length > I.length) dene(u + 1, kul, top, sec); }; dene(0, {}, 0, []); }
      if (ata) ata.sec.forEach(function (s) { bagla(s[0], s[1]); });
      I.forEach(function (i) { if (!lam[i]) bagla(U.slice().sort(function (a, b) { return uz(a, S[i]) - uz(b, S[i]); })[0], i); }); });
    // 5) bina dışı
    dis.forEach(function (i) { var L = A.filter(function (a) { return a.serbest && !a.ozel && OM[a.oda] && !anahtarDisi(OM[a.oda].isim) && a.t !== 'vaviyen' && uz(a, S[i]) <= 3 && (!a.lam.length || (a.t === 'komutator' && a.lam.length < 2)); }).sort(function (a, b) { return uz(a, S[i]) - uz(b, S[i]); }); if (L.length) { L[0].kom.push(-1); bagla(L[0], i); } else eksikDis.push(i); });
    A.forEach(function (a) { if (a.es && a.es.length) a.lam.forEach(function (i) { vav[i] = a.es; }); });
    return { A: A, lam: lam, vav: vav, eksik: eksik.map(function (k) { return OM[k]; }).filter(Boolean), eksikDis: eksikDis };
  }
  // v202 / v203: anahtar yerleri kurala göre (kullanıcı kuralı; MEGEP 2.2.2): odanın içinde, kapının açıldığı tarafın tersinde (kilit tarafı); banyo, WC ve
  // balkonda kapının öbür yanında. Lambası olan ama anahtarı bulunamayan yere: önce kapının yanlış yanındaki boştaki anahtar taşınır, yoksa eklenir.
  // Kapı kanadı çizilmiş kapının menteşe tarafındaki anahtar kilit tarafına alınır. Kanat çizilmemişse yön bilinmez: anahtara dokunulmaz, eklenen 'tahmin' sayılır.
  // Tür: avizeye ya da iki lambaya komütatör; hol / antre / koridora iki vaviyen.
  function anahtarKural(pl, Mi) { islakIsaret(pl, Mi);
    var K = Kt(), S = pl.semboller, OM = odaHarita(Mi), D = kapilar(Mi), rap = { eklenen: [], tasinan: [], tahmin: [], ters: [], tur: [] }, g0 = anahtarDagit(pl, Mi), pr = profil(pl);
    var eks = {}; g0.eksik.forEach(function (o) { eks[o.i] = 1; });
    var L0 = S.filter(function (q, i) { if (!K.TUR[q.t] || K.TUR[q.t].g !== 'isik' || g0.lam[i]) return false; return g0.eksikDis.indexOf(i) >= 0 || eks[sortiOda(Mi, q)]; });
    if (L0.length) {
      var Y = buatYerlestir({ semboller: L0, profil: pl.profil, pano: pl.pano }, Mi), odaAnah = {}; Object.keys(OM).forEach(function (k) { odaAnah[OM[k].anahtar] = +k; });
      var bosA = g0.A.filter(function (a) { return a.serbest && !a.lam.length && a.t !== 'vaviyen'; });
      var ikinci = []; Y.buatlar.forEach(function (b) {
        if ((pl.buatlar || []).some(function (e) { return e.id === b.id; })) return; var kon = Y.anahtarlar.filter(function (a) { return a.buat === b.id; })[0]; if (!kon) return;
        var d = b.kapi && !b.balkon ? D.filter(function (k) { return Math.hypot(k.x - b.kapi.x, k.y - b.kapi.y) < 0.02; })[0] : null, c = null;
        if (d) bosA.forEach(function (a) { if (a.kul || d.oda.indexOf(a.oda) < 0) return; var u = Math.min(Math.hypot(a.x - d.E1[0], a.y - d.E1[1]), Math.hypot(a.x - d.E2[0], a.y - d.E2[1])); if (u <= 1.2 && (!c || u < c.u)) c = { u: u, a: a }; });
        (pl.buatlar = pl.buatlar || []).push(b);
        if (c) { var q = S[c.a.sem[0]]; c.a.kul = true; q.x = kon.x; q.y = kon.y; q.r = kon.r; q.buat = b.id; rap.tasinan.push(b.odaAd); }
        else {
          S.push(kon); rap.eklenen.push(b.balkon ? b.odaAd + ' (dış lamba)' : b.odaAd);
          // hol, antre, koridor: en uzaktaki kapının yanına ikinci vaviyen
          var oi = odaAnah[b.oda]; if (!b.balkon && OM[oi] && HOL_RE.test(kucuk(OM[oi].isim))) {
            var uzK = D.filter(function (k) { return k.oda.indexOf(oi) >= 0 && k !== d && Math.hypot(k.x - b.x, k.y - b.y) > 1.8; }).sort(function (p, q2) { return Math.hypot(q2.x - b.x, q2.y - b.y) - Math.hypot(p.x - b.x, p.y - b.y); });
            uzK.some(function (k) { var kn = kilitNoktasi(k, k.oda[0] === oi ? 1 : -1, pr), ra = kn.r * Math.PI / 180; if (odaNo(Mi, kn.buat[0] + Math.cos(ra) * 0.12, kn.buat[1] + Math.sin(ra) * 0.12, 1) !== oi || !K.enYakinDuvar(Mi, kn.buat[0], kn.buat[1], 0.08)) return false;
              if (S.some(function (q3) { return K.TUR[q3.t] && K.TUR[q3.t].g === 'anahtar' && Math.hypot(q3.x - kn.buat[0], q3.y - kn.buat[1]) < 0.3; })) return false;
              kon.t = 'vaviyen'; S.push({ t: 'vaviyen', x: r3(kn.buat[0]), y: r3(kn.buat[1]), r: Math.round(kn.r * 10) / 10, oto: 'duzen', oda: b.oda }); ikinci.push([S[S.length - 1], k]); return true; }); } }
        if (b.kaynak === 'tahmin') rap.tahmin.push(b.odaAd); if (b.mentese) rap.ters.push(b.odaAd); });
      // ikinci vaviyenin yanına sonradan banyo / WC anahtarı da geldiyse üst üste binmez: vaviyen kapıdan 30 cm öteye kayar
      ikinci.forEach(function (z) { var q = z[0], k = z[1]; if (!S.some(function (w) { return w !== q && K.TUR[w.t] && K.TUR[w.t].g === 'anahtar' && w.r === q.r && Math.hypot(w.x - q.x, w.y - q.y) < 0.2; })) return; var yn = (q.x - k.x) * k.ux + (q.y - k.y) * k.uy > 0 ? 1 : -1, x = q.x + k.ux * yn * 0.3, y = q.y + k.uy * yn * 0.3, a = q.r * Math.PI / 180, w = K.enYakinDuvar(Mi, x + Math.cos(a) * 0.03, y + Math.sin(a) * 0.03, 0.06); if (w && odaNo(Mi, x + Math.cos(a) * 0.15, y + Math.sin(a) * 0.15, 1) === sortiOda(Mi, q)) { q.x = r3(x); q.y = r3(y); return; }
        // gece 2027-01-02: kapı köşeye bitişikse yana yer yoktur: vaviyen köşeyi dönen yan duvara geçer (iki anahtar aynı noktada kalıyordu)
        var o = sortiOda(Mi, q), yd = yanDuvar(Mi, k, k.oda[0] === o ? 1 : -1, o).filter(function (z) { return !S.some(function (w2) { return w2 !== q && K.TUR[w2.t] && Math.hypot(w2.x - z.x, w2.y - z.y) < 0.25; }); })[0]; if (yd) { q.x = r3(yd.x); q.y = r3(yd.y); q.r = Math.round(yd.r * 10) / 10; } });
    }
    // menteşe tarafındaki anahtar kilit tarafına
    S.forEach(function (q) { if (!K.TUR[q.t] || K.TUR[q.t].g !== 'anahtar' || q.buat || q.r == null) return; var o = sortiOda(Mi, q); if (!OM[o]) return;
      var yer = function (k) { var s = q.x * k.ux + q.y * k.uy, orta = (k.g1 + k.g2) / 2; return { u: Math.min(Math.hypot(q.x - k.E1[0], q.y - k.E1[1]), Math.hypot(q.x - k.E2[0], q.y - k.E2[1])), kilit: k.menteseUc === 1 ? s > orta : s < orta }; };
      var d = D.filter(function (k) { return k.oda.indexOf(o) >= 0 && yer(k).u <= 0.8; }).sort(function (p, k) { return yer(p).u - yer(k).u; })[0]; if (!d || d.kaynak !== 'kanat' || yer(d).kilit) return;
      var k = kilitNoktasi(d, d.oda[0] === o ? 1 : -1, pr), ra = k.r * Math.PI / 180;
      if (odaNo(Mi, k.buat[0] + Math.cos(ra) * 0.12, k.buat[1] + Math.sin(ra) * 0.12, 1) !== o || !K.enYakinDuvar(Mi, k.buat[0], k.buat[1], 0.08)) { rap.ters.push(OM[o].isim); return; }
      q.x = r3(k.buat[0]); q.y = r3(k.buat[1]); q.r = Math.round(k.r * 10) / 10; rap.tasinan.push(OM[o].isim); });
    // v217: ikiden çok lamba sırası: her iki sıraya bir komütatör; ek anahtarlar ilkinin yanına, duvar boyunca
    anahtarDagit(pl, Mi).A.slice().forEach(function (a) { if (a.r == null || a.lam.length < 5 || (a.es || []).length || a.sem.length !== 1) return; var R = lambaSiralari(a.lam, S).length; if (R < 3) return; var i0 = a.sem[0], ra = a.r * Math.PI / 180, u = [-Math.sin(ra), Math.cos(ra)], o0 = sortiOda(Mi, S[i0]), gerek = Math.min(4, Math.ceil(R / 2)) - 1, kn = 0;
      [1, -1].forEach(function (sg) { for (var k = 1; k <= 4 && kn < gerek; k++) { var x = a.x + u[0] * sg * k * 0.3, y = a.y + u[1] * sg * k * 0.3; if (odaNo(Mi, x + Math.cos(ra) * 0.15, y + Math.sin(ra) * 0.15, 1) !== o0 || !K.enYakinDuvar(Mi, x, y, 0.08) || kapilar(Mi).some(function (d) { return Math.hypot(d.x - x, d.y - y) < d.w / 2 + 0.12; }) || S.some(function (q) { return Math.hypot(q.x - x, q.y - y) < 0.25; })) break; S.push({ t: 'komutator', x: r3(x), y: r3(y), r: a.r, l: S[i0].l, oto: 'duzen' }); kn++; } });
      if (kn) { S[i0].t = 'komutator'; rap.eklenen.push((OM[o0] || {}).isim + ' (' + R + ' lamba sırası)'); } });
    // tür: iki devre (iki lamba ya da avize) → komütatör
    anahtarDagit(pl, Mi).A.forEach(function (a) { var n = a.lam.reduce(function (t, i) { return t + (S[i].t === 'avize' || +S[i].adet > 1 ? 2 : 1); }, 0); if (a.lam.length >= 3) n = lambaSiralari(a.lam, S).length; if (n < 2) return; a.sem.forEach(function (i) { if (S[i].t !== 'anahtar') return; S[i].t = 'komutator'; var o = OM[sortiOda(Mi, S[a.lam[0]])]; rap.tur.push(o ? o.isim : 'dış lamba'); }); });
    return rap;
  }
  // linye numaraları lambadan anahtara. ekle: anahtar yerleri önce kurala göre tamamlanır; dönüş anahtarKural raporu
  function anahtarTamamla(pl, Mi, ekle) {
    var S = pl.semboller, rap = ekle ? anahtarKural(pl, Mi) : null, d = anahtarDagit(pl, Mi);
    d.A.forEach(function (a) { if (!a.lam.length) return; var l = S[a.lam[0]].l; a.sem.forEach(function (i) { if (l != null) S[i].l = l; }); (a.es || []).forEach(function (e) { e.sem.forEach(function (i) { if (l != null) S[i].l = l; }); }); });
    return rap;
  }
  // hedef hücresi: duvar sembolünün önü (duvardan holBant); önü duvar içi / kapalıysa arkası. h: { x, y, r } → h.h (hücre), h.nb (duvardan odaya birim vektör)
  function hedefHucre(iz, M, T, pr) {
    T.forEach(function (h) {
      if (h.r == null) { h.nb = null; h.h = iz.hc(h.x, h.y); return; }
      var a = h.r * Math.PI / 180, n = [Math.cos(a), Math.sin(a)], bul = function (sg) { for (var t0 = 0.03; t0 <= 0.45; t0 += 0.03) { var c9 = iz.hc(h.x + n[0] * t0 * sg, h.y + n[1] * t0 * sg); if (c9 >= 0 && iz.dist[c9] === 1 && !M.sinif[c9] && M.m[c9] < KISA.kapali) return c9; }   // önce duvara bitişik sıra (hattın yürüdüğü sıra)
        for (var t = 0.05; t <= 0.45; t += 0.05) { var c = iz.hc(h.x + n[0] * t * sg, h.y + n[1] * t * sg); if (c >= 0 && !M.sinif[c] && M.m[c] < KISA.kapali) return c; } return -1; };
      h.h = bul(1); if (h.h < 0) { h.h = bul(-1); if (h.h >= 0) n = [-n[0], -n[1]]; } if (h.h < 0) h.h = iz.hc(h.x, h.y); h.nb = n;
    });
  }
  // v217: duvarın öbür yüzündeki sortiye tam arkasından kısa parçayla geçilir (köşeye kadar gidip geri dönmez)
  function arkaGecis(iz, M, T) {
    var m = null, gor = {}, arka = {}, ym = M.yari; if (!ym) return M; T.forEach(function (h) { if (!h.nb || h.h < 0) return; for (var t = 0; t <= 0.5; t += iz.res * 0.5) { var c = iz.hc(h.x - h.nb[0] * t, h.y - h.nb[1] * t); if (c < 0 || (gor[c] && arka[c][h.h])) continue; if (gor[c]) { arka[c][h.h] = 1; continue; } if (!ym[c]) { if (t > 0.25 && !M.sinif[c]) break; continue; } gor[c] = 1; (arka[c] = {})[h.h] = 1; m = m || new Float32Array(M.m); m[c] = Math.max(1, m[c] - KISA.yari * 0.7); } });
    return m ? { iz: iz, m: m, sinif: M.sinif, enine: M.enine, yari: ym, wet: M.wet, anah: M.anah, arka: arka, m1: M.m } : M;
  }
  // sortinin arkasındaki geçişi kullanıp başka sortiye giden hat sayısı
  function delmeSay(M, A, T) { if (!M.arka) return 0; var n = 0; T.forEach(function (h, i) { for (var c = A.uc[i], k = 0; c >= 0 && k < 1e5; k++) { if (M.arka[c] && !M.arka[c][A.uc[i]]) { n++; return; } c = A.ata[c]; } }); return n; }
  // panonun arkasındaki duvardan geçilmez (pano gövdesi ve demet çıkışı); maliyetin panoya özel kopyası
  // v203: pano gövdesi (derinlik panoDer) de kapalıdır: linyeler panonun ön yüzünden yan yana çıkar, gövdenin üstünden dolanıp duvara basamakla iner (MEGEP Şekil 2.17)
  function panoGenislik(n) { return Math.min(0.9, Math.max(0.5, (n || 0) * 0.05 + 0.1)); }
  // v245: panonun merkezden sola ve sağa payı (m). Kullanıcı kenarından çekip boyunu değiştirdiyse pano.sol / pano.sag; yoksa linye sayısına göre
  function panoEn(pano, n) { var g = panoGenislik(n) / 2; return { sol: pano && pano.sol > 0 ? pano.sol : g, sag: pano && pano.sag > 0 ? pano.sag : g }; }
  function panoMaliyet(Mi, iz, pano, der, gen, kor) {   // kor: koridor dik geçilebilir (pl.koridor)
    var M = kisaMaliyet(Mi, iz); if (!pano || pano.r == null) return M;
    var m = new Float32Array(M.m), a = pano.r * Math.PI / 180, n = [Math.cos(a), Math.sin(a)];
    var uK = Mi._kapiDuz ? 0.95 : 0.45, vK0 = Mi._kapiDuz ? -0.7 : -0.4;   // v242: panonun önünden çıkıp hemen yanından arkasına dönülmez
    for (var u = -uK; u <= uK; u += iz.res * 0.4) for (var v = 0.02; v >= vK0; v -= iz.res * 0.4) { var c = iz.hc(pano.x - n[1] * u + n[0] * v, pano.y + n[0] * u + n[1] * v); if (c >= 0 && M.sinif[c] && m[c] < KISA.kapali) m[c] += KISA.kapali; }
    var vMer = function (c) { var p = iz.xy(c); return (p[0] - pano.x) * n[0] + (p[1] - pano.y) * n[1]; }, ck = der ? iz.hc(pano.x + n[0] * (der + 0.1), pano.y + n[1] * (der + 0.1)) : -1, vK = ck >= 0 ? vMer(ck) : der;   // kök hücresinden duvara yakın olan her sıra gövdedir
    if (der) for (var u1 = -(gen || 0.5) / 2; u1 <= (gen || 0.5) / 2 + 1e-9; u1 += iz.res * 0.4) for (var v1 = 0.02; v1 <= der + 0.12; v1 += iz.res * 0.4) { var c1 = iz.hc(pano.x - n[1] * u1 + n[0] * v1, pano.y + n[0] * u1 + n[1] * v1); if (c1 >= 0 && m[c1] < KISA.kapali && vMer(c1) < vK - iz.res * 0.5) m[c1] += KISA.kapali; }
    // v218: pano önündeki sıra gövdenin iki ucundan da çıkabilsin (yanında kapı varsa sıra "oda ortası" sayılıp demet panonun altından öbür yüze dolanıyordu)
    if (der && ck >= 0) { var p9 = iz.xy(ck), uM = (gen || 0.5) / 2 + 0.3; for (var u2 = -uM; u2 <= uM + 1e-9; u2 += iz.res * 0.5) { var c2 = iz.hc(p9[0] - n[1] * u2, p9[1] + n[0] * u2); if (c2 >= 0 && !M.sinif[c2] && M.m[c2] === KISA.derinOrta) m[c2] = KISA.orta; } }
    if (kor) koridorOrta(Mi, iz).forEach(function (c) { if (m[c] > KISA.gecit && m[c] <= KISA.derinOrta) m[c] = KISA.gecit; });
    return { iz: iz, m: m, sinif: M.sinif, enine: M.enine, yari: M.yari, wet: M.wet };
  }
  // panonun önündeki kök hücresi
  function panoKok(iz, pano, pr) { var a = pano.r != null ? pano.r * Math.PI / 180 : null; var u = pr.panoDer + pr.holBant; return iz.hc(pano.x + (a != null ? Math.cos(a) * u : 0), pano.y + (a != null ? Math.sin(a) * u : 0)); }
  // v200: linyelere bölme, güzergâh sırasıyla. Sortiler önce tek bir en kısa ağaca bağlanır, ağaç soldan sağa gezilir; ardışık sortiler en çok mx'lik
  // linyelere bölünür. Bölme yerleri toplam kablo en az olacak biçimde seçilir (dinamik programlama). Böylece bir linyenin sortileri aynı yönde kalır, linyeler kesişmez.
  function guzergahBol(pl, Mi, pr, T, mx, enAz, fazla) {   // T: [{ x, y, r, n: sorti, q: [semboller] }] → [[T...]] ya da null
    var iz = Kt().izgara(Mi), M = panoMaliyet(Mi, iz, pl.pano, pr.panoDer, 0.5, pl.koridor), c0 = panoKok(iz, pl.pano, pr); if (c0 < 0 || !T.length) return null;
    hedefHucre(iz, M, T, pr); M = arkaGecis(iz, M, T); T.forEach(function (h) { h.no = 1; });
    var A = kisaAgac(iz, M, c0, T, [1]), om = agacIndir(iz, A.agacH, A.ata, c0, A.uc, null); if (!om || A.uc.some(function (c) { return c < 0; })) return null;
    var at = {}, sira = []; T.forEach(function (h, i) { (at[A.uc[i]] = at[A.uc[i]] || []).push(h); });
    var a0 = pl.pano.r != null ? pl.pano.r * Math.PI / 180 : 0, gez = function (d, gelis) {
      var L = d.cocuk.map(function (x) { return { x: x, dr: dirOf(d.p, x.p) }; }); (at[d.c] || []).forEach(function (h) { L.push({ h: h, dr: h.nb ? [-h.nb[0], -h.nb[1]] : gelis }); });
      L.map(function (o) { o.ac = Math.atan2(gelis[0] * o.dr[1] - gelis[1] * o.dr[0], gelis[0] * o.dr[0] + gelis[1] * o.dr[1]); return o; }).sort(function (p, q) { return q.ac - p.ac; }).forEach(function (o) { if (o.h) sira.push(o.h); else gez(o.x, o.dr); });
    }; gez(om.kok, [Math.cos(a0), Math.sin(a0)]);
    var n = sira.length, top = sira.reduce(function (a, h) { return a + h.n; }, 0), hc = sira.map(function (h) { return A.uc[T.indexOf(h)]; });
    var bedel = function (i) {   // i'den başlayan dilimlerin bedeli (hücre): j → kökten ortak hat boyu
      var gor = {}, u = 0, s = 0, o = []; for (var j = i; j < n; j++) { s += sira[j].n; if (s > mx && j > i) break; var c = hc[j]; while (c >= 0 && !gor[c]) { gor[c] = 1; u++; c = A.ata[c]; } o[j] = u + (s <= 2 && top > 2 ? 40 : 0); if (s >= mx) break; } return o; };
    // panodan sonraki ilk çatalın hangi kolunda: linye iki kola yayılmasın (6 m bedel)
    var ayrK = om.kok; while (ayrK.cocuk.length === 1 && !at[ayrK.c]) ayrK = ayrK.cocuk[0]; var kolK = sira.map(function (h) { var d = om.dug[A.uc[T.indexOf(h)]], a = 'k'; while (d && d !== ayrK) { a = d.c; d = d.ust; } return a; });
    var odaK = sira.map(function (h) { return sortiOda(Mi, h.q[0]); });   // v203: linye sınırı oda sınırına denk gelsin (6 m bedel)
    var B = []; for (var i = 0; i < n; i++) B.push(bedel(i));
    for (var k = Math.min(n, Math.max(enAz || 1, Math.ceil(top / mx)) + (fazla || 0)); k <= n; k++) {   // en az linye sayısı; bölünmüyorsa bir fazlası
      var F = [], G = []; for (var a = 0; a <= k; a++) { F.push(new Array(n + 1).fill(Infinity)); G.push(new Array(n + 1).fill(-1)); } F[0][0] = 0;
      for (var a1 = 1; a1 <= k; a1++) for (var i1 = 0; i1 < n; i1++) { if (F[a1 - 1][i1] === Infinity) continue; for (var j1 = i1; j1 < n; j1++) { if (B[i1][j1] == null) break; var v = F[a1 - 1][i1] + B[i1][j1] + (mx === 7 && i1 > 0 && odaK[i1] >= 0 && odaK[i1] === odaK[i1 - 1] ? 60 : 0) + (mx > 1 && kolK[i1] !== kolK[j1] ? 60 : 0); if (v < F[a1][j1 + 1] - 1e-9) { F[a1][j1 + 1] = v; G[a1][j1 + 1] = i1; } } }
      if (F[k][n] < Infinity) { var out = [], e = n; for (var a2 = k; a2 > 0; a2--) { out.unshift(sira.slice(G[a2][e], e)); e = G[a2][e]; } return out; }
    }
    return null;
  }
  // v218: iki arama düzeyi denenir (ekleme sırası düz / karışık); bitmiş güzergâhı daha iyi olan alınır: kablo boyu, kesişme, sıra kuralı
  function kisaLinye(pl, Mi, sec, pr) {
    var ara = function () { delete pl.hatSecim; var no = kisaLinyeSec(pl, Mi, sec, pr); if (no != null && !pl.zayif && !pl.hatSecimYok) lambaKesAzalt(pl, Mi, pr); return no; }; delete pl.koridor; var no0 = ara(), S = pl.semboller || [];
    // gece 2026-12-30: dar uzun koridor varsa güzergâh bir kez de koridor dik geçilerek aranır; hiçbir ölçü kötüleşmeden kablo en az beşte bir kısalıyorsa kalır (pl.koridor, planla saklanır)
    // v255 (kullanıcı kararı 30.12): yalnız planda açıkça izin verildiyse (pl.koridorDik); varsayılan kapalı, hat karşıdan karşıya geçmez
    if (no0 == null || !pl.koridorDik || pl.zayif || pl.hatSecimYok || !pl.pano || pl.pano.r == null || S.length > 80 || !koridorOrta(Mi, Kt().izgara(Mi)).length) return no0;
    var olc = function () { var T = topolojiKisa(pl, Mi, pr), v = planOlcu(pl, Mi, T, true); v.esik = esikSay(Mi, T); return v; }, v0 = olc(), h0 = pl.hatSecim, L0 = S.map(function (q) { return q.l; }), geri = function () { delete pl.koridor; if (h0) pl.hatSecim = h0; else delete pl.hatSecim; S.forEach(function (q, i) { if (L0[i] === undefined) delete q.l; else q.l = L0[i]; }); return no0; };
    pl.koridor = 1; if (olc().boy > v0.boy * 0.9) return geri(); var no1 = ara(); if (no1 == null) return geri(); var v1 = olc();
    if (v1.boy > v0.boy * 0.8 || v1.kes + v1.lam > v0.kes + v0.lam || ['ters', 'kol', 'ust', 'ikiz', 'orta', 'esik'].some(function (k) { return v1[k] > v0[k] + 0.01; })) return geri(); return no1;
  }
  // kapının açıklığından (kasadan değil, ortasından) geçen hat sayısı
  function esikSay(Mi, T) {
    var g = {}; kapilar(Mi).forEach(function (d, j) { Object.keys(T.linye).forEach(function (no) { T.linye[no].parca.forEach(function (c) { if (c.t !== 'L') return; var a = c.p[0], b = c.p[1], n = Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.04)); for (var i = 0; i <= n; i++) { var x = a[0] + (b[0] - a[0]) * i / n - d.x, y = a[1] + (b[1] - a[1]) * i / n - d.y; if (Math.abs(x * d.nx + y * d.ny) < d.t / 2 && Math.abs(x * d.ux + y * d.uy) < d.w / 2 - 0.12) { g[no + ':' + j] = 1; return; } } }); }); }); return Object.keys(g).length;
  }
  // gece 2026-12-29: çizilen lamba hatları öbür linyeleri çok kesiyorsa (3 ve fazlası) güzergâh bir kez de aydınlatma gözetilerek aranır (pl.hatSecim; planla saklanır,
  // çizim her açılışta aynı çıkar): aydınlatma linyesi "en uzağa giden duvarın dibinde" sırasına girmez (kullanıcı kararı, 28.12.2026), en az kestiği şeritte durur; en çok kesilen
  // lambanın anahtarı öbür aydınlatma linyesinde de denenir. Ancak hiçbir ölçü kötüleşmiyor ve kesişme azalıyorsa alınır; yoksa plan olduğu gibi kalır.
  function lambaKesAzalt(pl, Mi, pr) {
    var K = Kt(), S = pl.semboller || []; if (S.length > 80) return; var T0 = topolojiKisa(pl, Mi, pr), v0 = planOlcu(pl, Mi, T0, true); if (v0.lam < 3) return;
    var L0 = S.map(function (q) { return q.l; }), isk = function (i) { return (K.TUR[S[i].t] || {}).g === 'isik'; }, say = {}, kesen = {}; S.forEach(function (q, i) { if (isk(i) && typeof q.l === 'number') say[q.l] = (say[q.l] || 0) + 1; });
    Object.keys(T0.linye).forEach(function (no) { T0.linye[no].parca.forEach(function (c) { if (c.t !== 'D') return; Object.keys(T0.linye).forEach(function (n2) { if (n2 !== no && T0.linye[n2].parca.some(function (g) { return g.t === 'L' && dogruKes(c.p[0], c.p[1], g.p[0], g.p[1]); })) kesen[c.sem] = (kesen[c.sem] || 0) + 1; }); }); });
    var grup = anahtarDagit(pl, Mi).A.map(function (a) { return { k: a.lam.reduce(function (t, i) { return t + (kesen[i] || 0); }, 0), n: a.lam.length, S: a.lam.concat(a.sem, (a.es || []).reduce(function (o, e) { return o.concat(e.sem); }, [])) }; }).filter(function (g) { return g.k; }).sort(function (a, b) { return b.k - a.k; })[0];
    var aday = []; if (grup) Object.keys(say).map(Number).forEach(function (no) { if (no !== S[grup.S[0]].l && say[no] + grup.n <= 9) aday.push(no); }); aday.push(null);
    var iyi = function () { var v = planOlcu(pl, Mi, topolojiKisa(pl, Mi, pr), true); return v.lam >= v0.lam || Object.keys(v0).some(function (k) { return v[k] > v0[k] + 0.01; }) ? null : v; };
    var en = null; aday.forEach(function (no) { [{ a: 1, k: 10, n: v0.n }, { a: 1, k: 4, t: 23, n: v0.n }].forEach(function (hs) { S.forEach(function (q, i) { q.l = L0[i]; }); if (no != null) grup.S.forEach(function (i) { S[i].l = no; }); pl.hatSecim = hs; var v = iyi(); if (!v) return; var p = v.kes * 3 + v.lam + v.ust + v.orta * 0.5 + v.boy * 0.05; if (!en || p < en.p - 1e-6) en = { p: p, hs: hs, l: S.map(function (q) { return q.l; }) }; }); });
    var geri = function (L) { S.forEach(function (q, i) { if (L[i] === undefined) delete q.l; else q.l = L[i]; }); }; delete pl.hatSecim; geri(en ? en.l : L0);
    if (en) { pl.hatSecim = en.hs; linyeSirala(pl, Mi); if (!iyi()) { delete pl.hatSecim; geri(L0); } }
  }
  // saklanan güzergâh seçimi, hangi linye sayısı için denendiyse onda geçerlidir (n): linye eklenir, silinir ya da elle çizilirse olağan arama kullanılır
  function secimi(pl) { var h = pl.hatSecim, g = {}; if (!h || pl.zayif) return {}; (pl.semboller || []).forEach(function (q) { if (typeof q.l === 'number') g[q.l] = 1; }); return Object.keys(g).length === h.n ? h : {}; }
  function kisaLinyeSec(pl, Mi, sec, pr) {
    var S = pl.semboller || [], en = null; [0, 2].forEach(function (k) { if (k && (!en || S.length > 40)) return; gizliYaz(pl, '_sigK', k); var no = kisaLinye1(pl, Mi, sec, pr); gizliYaz(pl, '_sigK', 0); if (no == null) return;
      var T = topolojiKisa(pl, Mi, pr), L = Object.keys(T.linye), lk = 0; Object.keys(T.lamKes || {}).forEach(function (j) { lk += T.lamKes[j]; }); var b = L.reduce(function (t, n) { return t + T.linye[n].yatay; }, 0) + (T.kesisme || 0) * 5 + (T.ters || 0) * 14 + lk * 0.8 + L.length * 2;
      if (!en || b < en.b - 1e-6) en = { b: b, no: no, l: S.map(function (q) { return q.l; }) }; });
    if (!en) return null; var geri = function (l) { S.forEach(function (q, i) { if (l[i] === undefined) delete q.l; else q.l = l[i]; }); }; geri(en.l);
    // gece 2026-12-27: hatlar uzunca bir duvarın iki yüzünden birden gidiyorsa linye bölmesi bir kez de lamba kesişmesi ağır tartılarak aranır.
    // Bulunan bölme ancak hiçbir ölçüsü kötüleşmiyor ve iki yüzden giden boy en az yarıya iniyorsa alınır (kullanıcı kuralı: hep duvarın tek tarafından)
    if (!pl.zayif && S.length <= 80) { var v0 = planOlcu(pl, Mi, topolojiKisa(pl, Mi, pr)); if (v0.ikiz > 1.5) {
      gizliYaz(pl, '_sigL', 2); var no2 = kisaLinye1(pl, Mi, sec, pr); gizliYaz(pl, '_sigL', 0);
      var v2 = no2 == null ? null : planOlcu(pl, Mi, topolojiKisa(pl, Mi, pr)); if (v2 && v2.ikiz <= v0.ikiz / 2 && Object.keys(v0).every(function (k) { return v2[k] <= v0[k] + 0.01; })) return no2;
      geri(en.l); } }
    return en.no;
  }
  // gece 2026-12-27: çizilmiş güzergâhın ölçüsü (hepsi: az olan iyi). ikiz: hatların aynı duvarın iki yüzünden birlikte gittiği boy (m)
  function planOlcu(pl, Mi, T, cizilen) {   // cizilen: lam çizilen lamba hatlarından sayılır (sapın ucundan çıkanlar dahil)
    var K = Kt(), S = pl.semboller || [], iz = K.izgara(Mi), o = { kes: T.kesisme || 0, ters: T.ters || 0, kol: T.kol || 0, lam: 0, ust: 0, ikiz: 0, orta: 0, n: 0, boy: 0 }, H = {}, W = K.duvarlar(Mi);
    var lmb = S.filter(function (q) { return K.TUR[q.t] && K.TUR[q.t].g === 'isik'; });
    if (cizilen) Object.keys(T.linye).forEach(function (no) { T.linye[no].parca.forEach(function (c) { if (c.t !== 'D') return; Object.keys(T.linye).forEach(function (n2) { if (n2 !== no && T.linye[n2].parca.some(function (g) { return g.t === 'L' && dogruKes(c.p[0], c.p[1], g.p[0], g.p[1]); })) o.lam++; }); }); });
    else Object.keys(T.lamKes || {}).forEach(function (j) { o.lam += T.lamKes[j]; });
    Object.keys(T.linye).forEach(function (no) { var ust = {}; o.n++; o.boy += T.linye[no].yatay;
      T.linye[no].parca.forEach(function (c) { if (c.t !== 'L') return; var a = c.p[0], b = c.p[1], u = Math.hypot(a[0] - b[0], a[1] - b[1]), n = Math.max(1, Math.round(u / 0.05));
        for (var i = 0; i <= n; i++) { var h = iz.hc(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); if (h >= 0 && iz.dist[h] > 5) o.orta += u / (n + 1); }
        lmb.forEach(function (q, j) { var x = Math.max(Math.min(a[0], b[0]), Math.min(q.x, Math.max(a[0], b[0]))), y = Math.max(Math.min(a[1], b[1]), Math.min(q.y, Math.max(a[1], b[1]))); if (Math.hypot(x - q.x, y - q.y) < 0.09) ust[j] = 1; });
        if (c.tur === 'sorti') return; var e = Math.abs(a[0] - b[0]) < 1e-6 ? 0 : Math.abs(a[1] - b[1]) < 1e-6 ? 1 : -1; if (e < 0) return;
        for (var t = Math.round(Math.min(a[1 - e], b[1 - e]) * 10), t1 = Math.max(a[1 - e], b[1 - e]) * 10; t < t1; t++) (H[e + ':' + t] = H[e + ':' + t] || []).push(a[e]); });
      o.ust += Object.keys(ust).length; });
    Object.keys(H).forEach(function (k) { var e = +k[0], t = +k.slice(2) / 10, v = H[k].sort(function (a, b) { return a - b; }); for (var i = 1; i < v.length; i++) { var g = v[i] - v[i - 1]; if (g < 0.12 || g > 0.75) continue;
      if (W.some(function (w) { return Math.abs(w[e] - w[e + 2]) < 1e-6 && w[e] > v[i - 1] && w[e] < v[i] && Math.min(w[1 - e], w[3 - e]) <= t && Math.max(w[1 - e], w[3 - e]) >= t; })) { o.ikiz += 0.1; break; } } });
    return o;
  }
  function kisaLinye1(pl, Mi, sec, pr) {
    var K = Kt(), S = pl.semboller || [], no = 0, g = function (q) { var T0 = K.TUR[q.t]; return T0 ? T0.g : ''; }, hd = function (q) { return { x: q.x, y: q.y, r: q.r, n: 1, q: [q] }; };
    var cz = S.filter(function (q) { return g(q) === 'cihaz'; }), p3 = S.filter(function (q) { return q.t === 'priz3'; }), pz = S.filter(function (q) { return g(q) === 'priz' && q.t !== 'priz3'; });
    var Dg = anahtarDagit(pl, Mi), I = []; Dg.A.forEach(function (a) { if (a.lam.length) I.push({ x: a.x, y: a.y, r: a.r, n: a.lam.length, q: a.lam.concat(a.sem).map(function (i) { return S[i]; }) }); });
    S.forEach(function (q, i) { if (g(q) === 'isik' && !Dg.lam[i]) I.push(hd(q)); });
    if (I.some(function (h) { return h.n > 9; })) return null;
    var cG = cz.length ? guzergahBol(pl, Mi, pr, cz.map(hd), 1) : [], uG = p3.length ? guzergahBol(pl, Mi, pr, p3.map(hd), 4) : []; if (!cG || !uG) return null;
    var enI = Math.min((sec && sec.aydEnAz) || 1, I.length), secP = [[]], secI = [[]], tekil = function (L) { var g = {}; return L.filter(function (x) { if (!x) return false; var k = JSON.stringify(x.map(function (G) { return G.map(function (h) { return [h.x, h.y]; }); })); if (g[k]) return false; g[k] = 1; return true; }); };
    if (pz.length) { secP = tekil([0, 1, 2].map(function (f) { return guzergahBol(pl, Mi, pr, pz.map(hd), 7, 1, f); })); if (!secP.length) return null;
      // kitaptaki başlangıç: her oda kendi priz linyesinde (7'yi aşan oda bölünür); gereksiz ayrılanlar aşağıda birleşir
      var oP = {}; pz.forEach(function (q) { var k = sortiOda(Mi, q); (oP[k] = oP[k] || []).push(q); }); var PO = []; Object.keys(oP).forEach(function (k) { var G = guzergahBol(pl, Mi, pr, oP[k].map(hd), 7); if (G) PO = PO.concat(G); else PO = null; }); if (PO && PO.length <= 14) secP = tekil(secP.concat([PO])); }
    if (I.length) { secI = tekil([0, 1].map(function (f) { return guzergahBol(pl, Mi, pr, I, 9, enI, f); })); if (!secI.length) return null; }
    var yazL = function (P, Q) { no = 0; [cG, uG, P, Q].forEach(function (G) { G.forEach(function (L) { no++; L.forEach(function (h) { h.q.forEach(function (q) { q.l = no; }); }); }); });
      // lambası olmayan anahtar: aynı odadaki, yoksa en yakın aydınlatma linyesi; vaviyen eşi lambasının linyesinde
      S.forEach(function (q, qi) { if (g(q) !== 'anahtar') return; if (I.some(function (h) { return h.q.indexOf(q) >= 0; })) return; var es = Dg.A.filter(function (a) { return a.lam.length && (a.es || []).some(function (e) { return e.sem.indexOf(qi) >= 0; }); })[0]; if (es) { q.l = S[es.lam[0]].l; return; } var o = sortiOda(Mi, q), en = null; S.forEach(function (w) { if (g(w) !== 'isik') return; var u = Math.hypot(w.x - q.x, w.y - q.y) + (sortiOda(Mi, w) === o ? 0 : 100); if (!en || u < en.u) en = { u: u, l: w.l }; }); q.l = en ? en.l : ++no; }); };
    var olc = function () { gizliYaz(pl, '_sig', true); var T1 = topolojiKisa(pl, Mi, pr); gizliYaz(pl, '_sig', false); return { k: T1.kesPuan || 0, lamKes: T1.lamKes || {}, kol: T1.kol || 0, uzun: Object.keys(T1.linye).reduce(function (t, n1) { var z = T1.linye[n1].uz, m = 0, W = 0; Object.keys(z).forEach(function (q) { var gq = g(S[q]); if (gq === 'cihaz') return; m = Math.max(m, z[q]); W += gq === 'priz' ? 300 : 100; }); var o = (m + 3) * W / 34000; return t + (o > 1 ? 25 + 20 * (o - 1) : 0); }, 0), u: Object.keys(T1.linye).reduce(function (t, n1) { return t + T1.linye[n1].yatay; }, 0) }; }, puan = function (v, ek, P) { return v.u + v.k * 6 + v.kol * 6 + (v.uzun || 0) + ek * 5 + bolOda(P) * 6 + cokOda(P) * 3 + (P || []).filter(function (L) { return L.length === 1 && L[0].q[0].t !== 'etanj'; }).length * 6; };   // tek prizlik linye bedelli: ancak kesişmeyi ya da uzun hattı önlüyorsa (ıslak hacim prizi kendi linyesinde kalabilir)   // kol: panonun iki yanına birden giden linye; uzun: 2,5 mm² ile %1,5 gerilim düşümünü aşan linye (güç × boy; kolon payı düşülmüş)
    var cokOda = function (P) { return (P || []).reduce(function (t, L) { var o = {}; L.forEach(function (h) { o[sortiOda(Mi, h.q[0])] = 1; }); return t + Math.max(0, Object.keys(o).length - 1); }, 0); };   // bir priz linyesinin beslediği fazladan her oda
    // bir odanın prizleri iki linyeye bölünürse bedel (kitapta her bölge kendi linyesinde)
    var bolOda = function (P) { var o = {}, t = 0; (P || []).forEach(function (L, i) { L.forEach(function (h) { var k = sortiOda(Mi, h.q[0]); (o[k] = o[k] || {})[i] = 1; }); }); Object.keys(o).forEach(function (k) { t += Object.keys(o[k]).length - 1; }); return t; };
    // v203: linye sayısı en azdan başlar; bir ya da iki linye fazlası kesişmeyi azaltıyorsa seçilir (kitapta da mutfak, yatak, salon ayrı linyelerdedir). Bedel: kablo + kesişme başına 14 m + ek linye başına 5 m
    var enP = Math.min.apply(null, secP.map(function (P) { return P.length; })), enQ = Math.min.apply(null, secI.map(function (Q) { return Q.length; })), ekSay = function (P, Q) { return P.length - enP + Q.length - enQ + 3 * Math.max(0, Q.length - Math.max(enI, Math.ceil(Q.reduce(function (t, L) { return t + L.reduce(function (u, h) { return u + h.n; }, 0); }, 0) / 2))) + 12 * Math.max(0, Q.length - Math.max(enI, Math.ceil(I.reduce(function (t, h) { return t + h.n; }, 0) / 9)) - 1); /* v215: aydınlatma linyesi başına ortalama en az 2 lamba. v245 (kullanıcı kararı): 9 armatüre kadar tek linye; linye sayısı gereken en azda kalır (konutta en az iki). Arama bir fazlasıyla yapılır, sonunda en az kesişen çifti birleştirir */ }, en1 = null, enO = null; secP.forEach(function (P, i) { secI.forEach(function (Q, j) { if (en1 && !en1.v.k && !en1.v.kol && !en1.v.uzun && !bolOda(en1.P) && i + j > 3) return; yazL(P, Q); var v = olc(), p = puan(v, ekSay(P, Q), P); var b1 = { p: p, v: v, P: P, Q: Q }; if (P === secP[secP.length - 1] && (!enO || p < enO.p - 1e-6)) enO = b1; if (!en1 || p < en1.p - 1e-6) en1 = b1; }); });
    // kesişme kaldıysa: bir linyedeki bir odanın sortileri ayrı linyeye ya da kapasitesi yeten başka linyeye alınır (kitapta da oda oda); bedel azaldıkça sürer
    // iki başlangıçtan aranır: en ucuz bölme ve oda oda bölme
    var turE = 0, ara1 = function (en1) { if (S.length <= 120) for (var tur1 = 0; tur1 < 6 && (en1.v.k || en1.v.uzun > 3 || ekSay(en1.P, en1.Q) > 0); tur1++) {
      var iyi = null; turE = 0; [['P', 7, 1], ['Q', 9, 1], ['P', 7, 0], ['Q', 9, 0]].forEach(function (W) { if (!W[2] && iyi) return; var G0 = en1[W[0]]; G0.forEach(function (L, li) { var od = {}; L.forEach(function (h) { var k = sortiOda(Mi, h.q[0]); (od[k] = od[k] || []).push(h); }); var ok = Object.keys(od); if (ok.length < 2 && W[2]) return;
        ok.forEach(function (k) { (W[2] ? [-1] : G0.map(function (x, j) { return j; })).forEach(function (j) { if (j === li || turE >= 24) return; var n0 = od[k].reduce(function (t, h) { return t + h.n; }, 0); if (j >= 0 && G0[j].reduce(function (t, h) { return t + h.n; }, 0) + n0 > W[1]) return; turE++;
          var G = G0.map(function (x) { return x.slice(); }); G[li] = G[li].filter(function (h) { return od[k].indexOf(h) < 0; }); if (j < 0) G.push(od[k].slice()); else G[j] = G[j].concat(od[k]); G = G.filter(function (x) { return x.length; }); if (W[0] === 'Q' && G.length < enI) return;
          var P1 = W[0] === 'P' ? G : en1.P, Q1 = W[0] === 'Q' ? G : en1.Q; yazL(P1, Q1); var v = olc(), p = puan(v, ekSay(P1, Q1), P1); if (p < (iyi ? iyi.p : en1.p) - 0.5) iyi = { p: p, v: v, P: P1, Q: Q1 }; }); }); }); });
      if (!iyi) break; en1 = iyi; } return en1; };
    var a1 = ara1(en1), a2 = enO && enO !== en1 && a1.p > a1.v.u + 1 ? ara1(enO) : null; en1 = a2 && a2.p < a1.p ? a2 : a1;
    yazL(en1.P, en1.Q);
    // v214: lambasının hattı başka linyelerin üstünden geçen anahtar öbür aydınlatma linyelerinde de denenir (kitapta banyo lambası, duvarın dibinden geçen linyededir)
    var lkS = function (v, h) { return h.q.reduce(function (t, q) { return t + (v.lamKes[S.indexOf(q)] || 0); }, 0); }, pE = puan(en1.v, ekSay(en1.P, en1.Q), en1.P), dnL = 0;
    if (S.length <= 120) for (var tL = 0; tL < 3 && dnL < 20; tL++) { var deg9 = false, sirL = []; en1.Q.forEach(function (L) { L.forEach(function (h) { var k = lkS(en1.v, h); if (k) sirL.push({ h: h, k: k }); }); }); sirL.sort(function (a, b) { return b.k - a.k; }).slice(0, 4).forEach(function (x) { if (deg9) return; var bi = -1; en1.Q.forEach(function (L, i) { if (L.indexOf(x.h) >= 0) bi = i; });
        en1.Q.forEach(function (L, j) { if (deg9 || j === bi || dnL >= 20 || L.reduce(function (t, h) { return t + h.n; }, 0) + x.h.n > 9) return; var G = en1.Q.map(function (y) { return y.slice(); }); G[bi].splice(G[bi].indexOf(x.h), 1); G[j].push(x.h); G = G.filter(function (y) { return y.length; }); if (G.length < enI) return; dnL++; yazL(en1.P, G); var v = olc(), p = puan(v, ekSay(en1.P, G), en1.P); if (p < pE - 0.5) { en1 = { p: p, v: v, P: en1.P, Q: G }; pE = p; deg9 = true; } }); }); if (!deg9) break; }
    // v245: gerekenden fazla aydınlatma linyesi kaldıysa en az bedelle birleşen iki linye birleşir
    var gerQ = Math.max(enI, Math.ceil(I.reduce(function (t, h) { return t + h.n; }, 0) / 9)), sayQ = function (L) { return L.reduce(function (t, h) { return t + h.n; }, 0); }; while (en1.Q.length > gerQ) { var enB = null; for (var b1 = 0; b1 < en1.Q.length; b1++) for (var b2 = b1 + 1; b2 < en1.Q.length; b2++) { if (sayQ(en1.Q[b1]) + sayQ(en1.Q[b2]) > 9) continue; var GB = en1.Q.filter(function (x, i) { return i !== b1 && i !== b2; }).concat([en1.Q[b1].concat(en1.Q[b2])]); yazL(en1.P, GB); var vB = olc(), pB = puan(vB, ekSay(en1.P, GB), en1.P); if (!enB || pB < enB.p) enB = { p: pB, v: vB, P: en1.P, Q: GB }; } if (!enB) break; en1 = enB; }
    yazL(en1.P, en1.Q);
    // hâlâ kesişme varsa: bir sorti aynı türden başka linyeye alınarak denenir (en çok 14 deneme)
    var en0 = en1.v, u0 = en0.u, den = 0; if (S.length <= 90) [[en1.Q, 9], [en1.P, 7]].forEach(function (W) { var G = W[0].map(function (x) { return x.slice(); }); if (G.length < 2) return; var say = function (x) { return x.reduce(function (t, h) { return t + h.n; }, 0); };
      W[0].forEach(function (x, i) { x.forEach(function (h) { for (var j = 0; j < G.length; j++) { var bi = -1; G.forEach(function (y, k) { if (y.indexOf(h) >= 0) bi = k; }); if (!en0.k || den >= 14 || j === bi || say(G[bi]) <= h.n || say(G[j]) + h.n > W[1]) continue; den++;
        G[bi].splice(G[bi].indexOf(h), 1); G[j].push(h); if (W[1] === 9) yazL(en1.P, G); else yazL(G, en1.Q); var v = olc(); if (v.k < en0.k && v.uzun <= en0.uzun + 1e-6 && v.u <= u0 * 1.08) en0 = v; else { G[j].pop(); G[bi].push(h); } } }); }); if (W[1] === 9) en1.Q = G; else en1.P = G; }); yazL(en1.P, en1.Q);
    linyeSirala(pl, Mi);
    return no;
  }
  // v203 (MEGEP s. 51): linyeler pano çıkışında soldan sağa numaralanır (kâğıttaki yönle; düşey duvardaki panoda yukarıdan aşağı)
  function linyeSirala(pl, Mi) {
    if (!pl.pano || pl.pano.r == null) return; var pr = profil(pl), a = pl.pano.r * Math.PI / 180, yat = Math.abs(Math.sin(a)) > 0.7, S = pl.semboller;
    for (var t = 0; t < 3; t++) {   // iki koldan çıkan linye soldaki koluna göre sıralanır
      var T = topolojiKisa(pl, Mi, pr), L = Object.keys(T.linye).map(function (no) { var en = null; T.linye[no].parca.forEach(function (q) { if (q.t !== 'L') return; q.p.forEach(function (p) { var v = (p[0] - pl.pano.x) * Math.cos(a) + (p[1] - pl.pano.y) * Math.sin(a), w = Math.abs(-(p[0] - pl.pano.x) * Math.sin(a) + (p[1] - pl.pano.y) * Math.cos(a)), d = Math.abs(v - pr.panoDer) < 2e-3 && w < 0.6 ? 0 : 1 + Math.abs(v - pr.panoDer) * 5 + w * 0.1, u = yat ? p[0] : -p[1]; if (!en || d < en.d || (d === 0 && en.d === 0 && u < en.u)) en = { d: d, u: u }; }); }); return { no: +no, u: en ? en.u : 1e9 }; });
      L.sort(function (p, q) { return p.u - q.u || p.no - q.no; }); var es = {}, ayni = true; var nolar = L.map(function (x) { return x.no; }).sort(function (p, q) { return p - q; }); L.forEach(function (x, i) { es[x.no] = nolar[i]; if (nolar[i] !== x.no) ayni = false; }); if (ayni) return;
      S.forEach(function (q) { if (typeof q.l === 'number' && es[q.l]) q.l = es[q.l]; });
    }
  }
  // v203 (MEGEP 2.2.1): ana pano ve KTK bina girişinin yanında, dış duvarda; kolon hattı giriş kapısının kasası yanından dağıtım panosuna.
  // pl.giris: { yon: 1 | -1 } (girişin hangi yanı; varsayılan panonun bulunduğu yan). Dönüş: { x, y (ana pano, dış yüz), n (dışa), t (kapıdan uzağa), kolon: [[x, y]…], ktk, yan }
  function girisKapi(pl, Mi) { return kapilar(Mi).filter(function (d) { return d.oda[0] < 0 !== d.oda[1] < 0; }).map(function (d) { var ic = d.oda[0] >= 0 ? d.oda[0] : d.oda[1], o = odaHarita(Mi)[ic]; return { d: d, o: o, u: (o && HOL_RE.test(kucuk(o.isim)) ? 0 : 20) + (o && anahtarDisi(o.isim) ? 50 : 0) + (pl.pano ? Math.hypot(d.x - pl.pano.x, d.y - pl.pano.y) : 0) }; }).sort(function (a, b) { return a.u - b.u; })[0] || null; }
  // v214: çizimde dışarı açılan kapı yoksa (çok daireli planın dairesi) giriş, panoya en yakın dış duvara konur. Kapı gibi kullanılır, genişliği yoktur
  function girisDuvar(pl, Mi) {
    if (!pl.pano) return null; var W = Kt().duvarlar(Mi), en = null, ic = function (x, y) { return odaNo(Mi, x, y, 0) >= 0; }, dis = function (x, y) { return disMi(Mi, x, y); };
    W.forEach(function (w) { var L = w[4]; if (L < 1.8 || (Math.abs(w[0] - w[2]) > 1e-6 && Math.abs(w[1] - w[3]) > 1e-6)) return; var u = [(w[2] - w[0]) / L, (w[3] - w[1]) / L], a = u[0] + u[1] < 0; if (a) u = [-u[0], -u[1]]; var n = [-u[1], u[0]], s0 = Math.min(w[0] * u[0] + w[1] * u[1], w[2] * u[0] + w[3] * u[1]), s1 = s0 + L, o = w[0] * n[0] + w[1] * n[1];
      [1, -1].forEach(function (sg) { var P = function (s, v) { return [u[0] * s + n[0] * (o + sg * v), u[1] * s + n[1] * (o + sg * v)]; };   // sg: dış yüz yönü
        var sp = pl.pano.x * u[0] + pl.pano.y * u[1]; [1, -1].forEach(function (yn) { var g = Math.max(s0 + (yn < 0 ? 1.65 : 0.15), Math.min(s1 - (yn > 0 ? 1.65 : 0.15), sp - yn * 0.8)); if (g < s0 || g > s1) return; var t = 0; [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4].some(function (k) { var q = P(g, -k - 0.08); if (ic(q[0], q[1])) { t = k; return true; } return false; }); if (!t) return;
          if (W.some(function (z) { var o1 = z[0] * n[0] + z[1] * n[1], o2 = z[2] * n[0] + z[3] * n[1], f = (o1 - o) * sg, a1 = z[0] * u[0] + z[1] * u[1], a2 = z[2] * u[0] + z[3] * u[1]; return Math.abs(o1 - o2) < 1e-3 && f > 0.03 && f < 0.45 && Math.min(a1, a2) < g && Math.max(a1, a2) > g; })) return;   // duvarın iç yüzü: dış yüz aranır
          if (![0, 0.5, 1.25, 1.5].every(function (k) { var q = P(g + yn * k, 0.35); return dis(q[0], q[1]); })) return; var m = P(g, 0), uz = Math.hypot(m[0] - pl.pano.x, m[1] - pl.pano.y); if (!en || uz < en.uz - 1e-6) { var i0 = odaNo(Mi, P(g, -t - 0.08)[0], P(g, -t - 0.08)[1], 0); en = { uz: uz, yon: yn, d: { x: m[0] - n[0] * sg * t / 2, y: m[1] - n[1] * sg * t / 2, ux: u[0], uy: u[1], nx: n[0], ny: n[1], g1: g, g2: g, w: 0, t: t, o: o - sg * t / 2, oda: sg > 0 ? [-1, i0] : [i0, -1], kapisiz: true } }; } }); }); });
    return en;
  }
  function girisYeri(pl, Mi) {
    var K = Kt(); K.odalar(Mi); var gk = girisKapi(pl, Mi), gD = null; if (!gk && pl.pano) { gD = girisDuvar(pl, Mi); if (gD) gk = { d: gD.d }; } if (!gk || !pl.pano) return null; var d = gk.d, s = d.oda[0] < 0 ? 1 : -1, n = [d.nx * s, d.ny * s], iz = K.izgara(Mi);
    var orta = (d.g1 + d.g2) / 2, sp = pl.pano.x * d.ux + pl.pano.y * d.uy, ops = [gD ? gD.yon : sp >= orta ? 1 : -1]; ops.push(-ops[0]); if (pl.giris && (pl.giris.yon === 1 || pl.giris.yon === -1)) ops = [pl.giris.yon];
    var duvarVar = function (yn, u) { var g = yn > 0 ? d.g2 : d.g1, x = d.ux * (g + yn * u) + d.nx * (d.o + s * d.t / 2), y = d.uy * (g + yn * u) + d.ny * (d.o + s * d.t / 2); return !!K.enYakinDuvar(Mi, x, y, 0.12); };
    var yn = ops.filter(function (q) { return duvarVar(q, 0.35) && duvarVar(q, 1.0); })[0] || ops[0], g0 = yn > 0 ? d.g2 : d.g1, t = [d.ux * yn, d.uy * yn];
    var P = function (u, v) { return [d.ux * (g0 + yn * u) + d.nx * (d.o + s * (d.t / 2 + v)), d.uy * (g0 + yn * u) + d.ny * (d.o + s * (d.t / 2 + v))]; };
    var A = P(1.25, 0), ktk = (pl.semboller || []).filter(function (q) { return q.t === 'ktk'; })[0] || null, pr = profil(pl);
    // iç yol: kapı kasasının iç yanından panonun yan yüzüne, duvar kenarından
    var a = pl.pano.r != null ? pl.pano.r * Math.PI / 180 : 0, pn = [Math.cos(a), Math.sin(a)], pt = [pn[1], -pn[0]], nL = {}; (pl.semboller || []).forEach(function (q) { if (typeof q.l === 'number') nL[q.l] = 1; }); var gen = panoGenislik(Object.keys(nL).length) / 2;
    var ic = P(0.06, -(d.t + 0.1)), c0 = iz.hc(ic[0], ic[1]), M = panoMaliyet(Mi, iz, pl.pano, pr.panoDer + Object.keys(nL).length * pr.demet, gen * 2), en = null;   // pano önü (linye çıkışları) kolona kapalı
    if (M.sinif[c0]) { ic = P(-0.1, -(d.t + 0.1)); c0 = iz.hc(ic[0], ic[1]); }
    [1, -1].forEach(function (yan) { var h = [pl.pano.x + pt[0] * yan * (gen + 0.08) + pn[0] * 0.1, pl.pano.y + pt[1] * yan * (gen + 0.08) + pn[1] * 0.1], ch = iz.hc(h[0], h[1]); for (var vv = 0.14; vv < 0.3 && ch >= 0 && M.sinif[ch]; vv += 0.04) ch = iz.hc(h[0] + pn[0] * (vv - 0.1), h[1] + pn[1] * (vv - 0.1)); if (ch < 0 || c0 < 0) return; var H = new Uint8Array(iz.N); H[ch] = 1; if (!M.sinif[ch]) M.m[ch] = 1; var yol = ch === c0 ? [c0] : K._yolBul(iz, M.m, c0, H, 3); if (!yol) return; var c = 0; yol.forEach(function (q) { c += M.m[q]; }); if (!en || c < en.c) en = { c: c, yan: yan, h: h, yol: yol }; });
    var kol = [P(1.25 - 0.27, 0.18), P(0.75, 0.18), P(0.75, 0.05), P(0.06, 0.05)];
    if (ktk) kol = [P(1.25 - 0.27, 0.18), P(0.06, 0.18)];   // v214: KTK kutusunun (derinlik 0,12) önünden geçer, üstünden değil
    if (en) { var N = K._sadelestir(iz, en.yol); if (Math.hypot(N[0][0] - ic[0], N[0][1] - ic[1]) > Math.hypot(N[N.length - 1][0] - ic[0], N[N.length - 1][1] - ic[1])) N = N.slice().reverse(); var uc = [pl.pano.x + pt[0] * en.yan * gen + pn[0] * 0.1, pl.pano.y + pt[1] * en.yan * gen + pn[1] * 0.1]; N = N.length > 1 ? uclariBagla(N, P(0.06, -(d.t + 0.1)), uc) : [P(0.06, -(d.t + 0.1)), [uc[0], P(0.06, -(d.t + 0.1))[1]], uc]; kol = kol.concat(N); }
    // dik açı düzeltmesi: eğik kalan parça köşeye bölünür
    var K2 = [kol[0]]; kol.slice(1).forEach(function (p) { var q = K2[K2.length - 1]; if (Math.abs(p[0] - q[0]) > 1e-3 && Math.abs(p[1] - q[1]) > 1e-3) K2.push([q[0], p[1]]); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6) K2.push(p); });
    return { x: A[0], y: A[1], n: n, t: t, kal: d.t, kolon: K2, ktk: ktk, yan: en ? en.yan : 0, kapi: d, ktkYer: { p: P(0.5, 0), r: Math.round(Math.atan2(n[1], n[0]) * 1800 / Math.PI) / 10 }, zilYer: { b: (function () { var g1 = yn > 0 ? d.g1 : d.g2; return [d.ux * (g1 - yn * 0.15) + d.nx * (d.o + s * d.t / 2), d.uy * (g1 - yn * 0.15) + d.ny * (d.o + s * d.t / 2)]; })(), z: (function () { var g1 = yn > 0 ? d.g1 : d.g2; return [d.ux * (g1 - yn * 0.35) + d.nx * (d.o - s * d.t / 2), d.uy * (g1 - yn * 0.35) + d.ny * (d.o - s * d.t / 2)]; })() } };
  }
  // v203 (MEGEP 2.2.6): her odaya telefon ve TV prizi. Eksik olan, odadaki bir genel prizin yanına (duvar boyunca) eklenir. KTK yoksa giriş kapısının dışına konur
  function telTvEkle(pl, Mi) {
    var K = Kt(), S = pl.semboller, OM = odaHarita(Mi), ek = [], doluMu = function (x, y) { return S.some(function (q) { return Math.hypot(q.x - x, q.y - y) < 0.2; }); };
    Object.keys(OM).map(Number).forEach(function (k) { var o = OM[k]; if (!telTvOda(o)) return; var icte = S.filter(function (q) { return sortiOda(Mi, q) === k; });
      ['tel', 'tv'].forEach(function (t) { if (icte.some(function (q) { return q.t === t || (t === 'tel' && q.t === 'data'); })) return; var yer = null;
        icte.filter(function (q) { return q.t === 'priz' && q.r != null; }).some(function (q) { var a = q.r * Math.PI / 180, n = [Math.cos(a), Math.sin(a)]; return [0.25, -0.25, 0.5, -0.5, 0.75, -0.75].some(function (u) { var x = q.x - n[1] * u, y = q.y + n[0] * u, w = K.enYakinDuvar(Mi, x + n[0] * 0.03, y + n[1] * 0.03, 0.06); if (!w || doluMu(x, y) || odaNo(Mi, x + n[0] * 0.2, y + n[1] * 0.2, 1) !== k) return false; yer = { x: r3(x), y: r3(y), r: q.r }; return true; }); });
        if (yer) { S.push({ t: t, x: yer.x, y: yer.y, r: yer.r, oto: 'kitap' }); ek.push(o.isim + (t === 'tel' ? ' telefon' : ' TV')); } }); });
    if (S.some(function (q) { return q.t === 'tel'; }) && !S.some(function (q) { return /^(ktk|telkutu|zpano|btk)$/.test(q.t); }) && pl.pano) { var G = girisYeri(pl, Mi); if (G) S.push({ t: 'ktk', x: r3(G.ktkYer.p[0]), y: r3(G.ktkYer.p[1]), r: G.ktkYer.r, oto: 'giris' }); }
    return ek;
  }
  function telTvOda(o) { var ad = kucuk(o.isim); return o.A >= 4 && !islakMi(ad) && !HOL_RE.test(ad) && !/balkon|teras|merdiven|asans|[şs]aft|kiler|depo|garaj|otopark|kazan|mahal|s[ıi][ğg][ıi]nak/.test(ad); }
  // v214 (kullanıcı kararı): banyo, duş, WC ve lavaboda hiç lamba yoksa ortasına etanj armatür konur; anahtarı sonra kurala göre kapının dışına eklenir
  function banyoLamba(pl, Mi) {
    var S = pl.semboller, OM = odaHarita(Mi), K = Kt(), ek = [], yab = K.yabanciOdalar(pl, Mi); islakIsaret(pl, Mi);
    Object.keys(OM).map(Number).forEach(function (k) { var o = OM[k]; if (yab[k] /* v229: aynı çizimdeki komşu dairenin banyosu */ || o.A < 0.8 || !/banyo|du[sş]\b|du[sş] |\bwc\b|tuvalet|lavabo|hela|[ıi]slak/.test(kucuk(o.isim) + ' ')) return; if (S.some(function (q) { return K.TUR[q.t] && K.TUR[q.t].g === 'isik' && sortiOda(Mi, q) === k; })) return;
      var Z = Mi._odaIz, x = 0, y = 0, n = 0, en = null, L = []; if (!Z) return; for (var c = 0; c < Z.et.length; c++) if (Z.et[c] === k) { var p = [Z.ox + (c % Z.nx + 0.5) * Z.res, Z.oy + (((c / Z.nx) | 0) + 0.5) * Z.res]; L.push(p); x += p[0]; y += p[1]; n++; } if (!n) return; x /= n; y /= n;
      if (odaNo(Mi, x, y, 0) === k) en = [x, y]; else L.forEach(function (p) { var u = Math.hypot(p[0] - x, p[1] - y); if (!en || u < en[2]) en = [p[0], p[1], u]; });
      S.push({ t: 'etanjL', x: r3(en[0]), y: r3(en[1]), oto: 'kitap' }); ek.push(o.isim); });
    return ek;
  }
  // giriş bölümünü ekle: KTK (telefon prizi varsa), zil butonu dışarıda, zil içeride; ana pano ve besleme hatları planE'de çizilir
  function girisEkle(pl, Mi) {
    pl.giris = pl.giris || {}; if (pl.giris.tip === 'ok') return pl.pano ? [] : null;   // v218: yalnız giriş oku (sayaç panosundan besleniyor)
    var G = girisYeri(pl, Mi); if (!G) { delete pl.giris; return null; } var S = pl.semboller, var0 = function (t) { return S.some(function (q) { return q.t === t; }); }, ek = [];
    var rD = G.ktkYer.r, rI = ((rD + 180) % 360 + 360) % 360, koy = function (t, p, r) { S.push({ t: t, x: r3(p[0]), y: r3(p[1]), r: r, oto: 'giris' }); ek.push(t); };
    if (!var0('ktk')) koy('ktk', G.ktkYer.p, rD); if (G.kapi.kapisiz) return ek; if (!var0('zilbtn')) koy('zilbtn', G.zilYer.b, rD);
    if (!var0('zil')) { var w = Kt().enYakinDuvar(Mi, G.zilYer.z[0], G.zilYer.z[1], 0.12); if (w) koy('zil', G.zilYer.z, rI); else { var pz = [G.zilYer.b[0] - G.n[0] * (G.kal + 0.35), G.zilYer.b[1] - G.n[1] * (G.kal + 0.35)], w2 = Kt().enYakinDuvar(Mi, pz[0], pz[1], 0.6); if (w2) koy('zil', [w2.fx, w2.fy], Math.round(Math.atan2(w2.ny, w2.nx) * 1800 / Math.PI) / 10); } }
    return ek;
  }
  // v203: hat üstüne yazı / numara yeri: linyenin, öbür hatlardan ve sembollerden en az 'pay' uzakta kalan en uzun düz parçası; dönüş { p: [x, y], r: 0|90, L } ya da null
  function hatYeri(parca, digerler, semboller, pay) {
    var en = null; parca.forEach(function (c) { if (c.t !== 'L' || c.tur === 'sorti') return; var a = c.p[0], b = c.p[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.2) return; var ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, bas = null, n = Math.floor(L / 0.05);
      var bos = function (q) { return !digerler.some(function (d) { var x = d[2] - d[0], y = d[3] - d[1], l2 = x * x + y * y, t = l2 > 1e-12 ? Math.max(0, Math.min(1, ((q[0] - d[0]) * x + (q[1] - d[1]) * y) / l2)) : 0; return Math.hypot(d[0] + t * x - q[0], d[1] + t * y - q[1]) < pay; }) && !semboller.some(function (s) { return Math.hypot(s[0] - q[0], s[1] - q[1]) < s[2]; }); };
      for (var i = 0; i <= n + 1; i++) { var u = i * 0.05, ok = i <= n && bos([a[0] + ux * u, a[1] + uy * u]); if (ok && bas == null) bas = u; if (!ok && bas != null) { var l = u - 0.05 - bas; if (!en || l > en.L + 1e-6) en = { L: l, p: [a[0] + ux * (bas + l / 2), a[1] + uy * (bas + l / 2)], r: Math.abs(ux) > Math.abs(uy) ? 0 : 90 }; bas = null; } } });
    return en;
  }
  function dogruKes(a, b, c, d) { var x = function (p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); }; return x(a, b, c) * x(a, b, d) < -1e-9 && x(c, d, a) * x(c, d, b) < -1e-9; }
  // kolon hattı panonun hangi yanından geliyor (dünya ekseninde +1 / -1; giriş bölümü yoksa 0)
  function kolonYani(pl, Mi) { if (!pl.giris || pl.giris.tip === 'ok' || !pl.pano || pl.pano.r == null || pl.zayif) return 0; var k = JSON.stringify([pl.pano, pl.giris]), o = Mi._dzKolY; if (o && o.k === k) return o.v; var v = 0, G = null; try { G = girisYeri(pl, Mi); } catch (e) { G = null; }
    if (G && G.yan) { var a = pl.pano.r * Math.PI / 180, t = Math.abs(Math.cos(a)) > 0.7 ? -Math.cos(a) : Math.sin(a); v = t * G.yan > 0 ? 1 : -1; } gizliYaz(Mi, '_dzKolY', { k: k, v: v }); return v; }
  // demetin arasında kalan priz / anahtarın sapı, sembol görünecek kadar uzar: duvardan sapın ucuna uzaklık (v218; ölçüde ve çizimde aynı hesap)
  function sapBoy(cizgi, no, h, on3, ic0) {
    var ykS = Math.abs(on3[0]) > 0.7 ? 0 : 1, iyS = on3[ykS] > 0 ? 1 : -1, dS9 = ykS ? h.x : h.y, bS = (ykS ? h.y : h.x) * iyS, icS = ic0, dg9 = true;
    while (dg9) { dg9 = false; Object.keys(cizgi).forEach(function (n8) { if (+n8 === no) return; cizgi[n8].forEach(function (g8) { var v8 = g8[0][ykS] * iyS - bS; if (Math.abs(g8[0][ykS] - g8[1][ykS]) < 1e-6 && v8 > icS - 0.02 && v8 < icS + 0.16 && Math.min(g8[0][1 - ykS], g8[1][1 - ykS]) < dS9 + 0.12 && Math.max(g8[0][1 - ykS], g8[1][1 - ykS]) > dS9 - 0.12) { icS = v8 + 0.05; dg9 = true; } }); }); if (icS > 0.8) break; }
    return icS;
  }
  function topolojiKisa(pl, Mi, pr) { islakIsaret(pl, Mi);
    var K = Kt(), S = pl.semboller || [], hS = secimi(pl), isikH = function (h) { return h.lam.length > 0 || (K.TUR[(S[h.sem[0]] || {}).t] || {}).g === 'isik'; };
    var anah = 'k' + (pl._sig ? 's' + (pl._sigK || 0) + '_' + (pl._sigL || 0) : '') + JSON.stringify([pl.pano, S.map(function (q) { return [q.t, q.x, q.y, q.r, q.l, q.buat, q.anh]; }), pl.buatlar || [], pl.gecis || null, pl.katH || '', Mi.W, Mi.H, (Mi.seg || []).length, Mi.imza || '', pr, pl.anaPano || null, pl.giris || null, hS, pl.koridor || 0]);
    var onb = Mi._dzTopo || []; for (var oi = 0; oi < onb.length; oi++) if (onb[oi].a === anah) return onb[oi].v;
    var iz = K.izgara(Mi), bl = K.bolgeler(Mi); K.odalar(Mi);
    var nLin = {}; S.forEach(function (q) { if (typeof q.l === 'number') nLin[q.l] = 1; });
    var pDer = pl.zayif ? 0 : pr.panoDer, kolSg = kolonYani(pl, Mi);
    var M = panoMaliyet(Mi, iz, pl.pano, pDer, panoGenislik(Object.keys(nLin).length) + Object.keys(nLin).length * pr.demet, !pl.zayif && pl.koridor), out = { linye: {}, omurga: [], uyari: [], kesisme: 0, kacinilmaz: 0, ofs: {}, dot: [], sap: [] }, sapU = {}, uclar = [], yaySay = 0; 
    // v214: hat tavan armatürünün üstünden geçmez; zayıf akım hattı elektrik panosunun ve linye çıkışlarının üstünden geçmez (pl.anaPano)
    var lmb = pl.zayif ? [] : S.filter(function (q) { return K.TUR[q.t] && K.TUR[q.t].g === 'isik' && q.t !== 'aplik'; }), aP = pl.zayif && pl.anaPano && pl.anaPano.r != null ? pl.anaPano : null;
    var Dg0 = hS.k ? anahtarDagit(pl, Mi) : null;
    if (lmb.length || aP) { var mL = new Float32Array(M.m), diz = function (x0, y0, x1, y1, f) { for (var x = x0; x <= x1 + 1e-9; x += iz.res * 0.5) for (var y = y0; y <= y1 + 1e-9; y += iz.res * 0.5) { var c = iz.hc(x, y); if (c >= 0) f(c, iz.xy(c)); } }, gL = {};
      lmb.forEach(function (q) { diz(q.x - 0.3, q.y - 0.3, q.x + 0.3, q.y + 0.3, function (c, p) { if (gL[c] || M.sinif[c] || Math.hypot(p[0] - q.x, p[1] - q.y) > 0.3) return; gL[c] = 1; mL[c] += KISA.lamba; }); });
      // şaft, baca ve asansörün dayandığı duvardan (30 cm) geçilmez: öbür odadan gelen demet duvarı orada delip şaftın içine düşüyordu
      if (hS.k) (Mi._ozel || []).forEach(function (o, oi) { if (!/^(saft|asansor|baca)$/.test(o.tip)) return; var gir = function (c) { if (gL['s' + oi + c]) return; gL['s' + oi + c] = 1; if (M.sinif[c] || iz.dist[c] <= 1) mL[c] += KISA.kapali; }; diz(o.x1 + 0.05, o.y1 - 0.3, o.x2 - 0.05, o.y1, gir); diz(o.x1 + 0.05, o.y2, o.x2 - 0.05, o.y2 + 0.3, gir); diz(o.x1 - 0.3, o.y1 + 0.05, o.x1, o.y2 - 0.05, gir); diz(o.x2, o.y1 + 0.05, o.x2 + 0.3, o.y2 - 0.05, gir); });
      if (hS.k) S.forEach(function (q, qi) { if (q.t === 'aplik' && Dg0.lam[qi]) diz(q.x - 0.15, q.y - 0.15, q.x + 0.15, q.y + 0.15, function (c, p) { if (gL['a' + c] || M.sinif[c] && !(M.yari && M.yari[c])) return; if (q.r != null && (p[0] - q.x) * Math.cos(q.r * Math.PI / 180) + (p[1] - q.y) * Math.sin(q.r * Math.PI / 180) < -0.12) return; gL['a' + c] = 1; mL[c] += KISA.lamba * 2; }); });
      if (aP) { var aA = aP.r * Math.PI / 180, nA = [Math.cos(aA), Math.sin(aA)], gA = (aP.gen || 0.5) / 2 + 0.12; diz(aP.x - 1, aP.y - 1, aP.x + 1, aP.y + 1, function (c, p) { var v = (p[0] - aP.x) * nA[0] + (p[1] - aP.y) * nA[1], u = Math.abs(-(p[0] - aP.x) * nA[1] + (p[1] - aP.y) * nA[0]); if (gL['p' + c] || u > gA || v < -0.45 || v > 0.3) return; gL['p' + c] = 1; mL[c] += KISA.kapali * 4; }); }
      // koridordaki lamba ile anahtarları (vaviyen çifti dahil) arasındaki hat: demet koridoru bu hattın dışından geçer
      if (pl.koridor && !pl.zayif) { var DgK = Dg0 || anahtarDagit(pl, Mi); DgK.A.forEach(function (a) { a.lam.forEach(function (i) { var q = S[i], cL = iz.hc(q.x, q.y); if (cL < 0) return; [[a.x, a.y]].concat((a.es || []).map(function (e) { return [e.x, e.y]; })).forEach(function (w) { var L9 = Math.hypot(q.x - w[0], q.y - w[1]), n9 = Math.ceil(L9 / (iz.res * 0.4)); for (var k = 0; k <= n9; k++) { var c = iz.hc(w[0] + (q.x - w[0]) * k / n9, w[1] + (q.y - w[1]) * k / n9); if (c < 0) continue; [c, c + iz.nx, c + 1].forEach(function (z) { if (z < iz.N && M.m[z] === KISA.gecit && !gL['h' + z]) { gL['h' + z] = 1; mL[z] += KISA.gecitL; } }); } }); }); }); }
      M = { iz: iz, m: mL, sinif: M.sinif, enine: M.enine, yari: M.yari, wet: M.wet }; }
    M.anah = pl.pano ? [lmb.map(function (q) { return q.x + ',' + q.y; }).join('_'), aP ? aP.x + ',' + aP.y : '', pl.pano.x, pl.pano.y, pl.pano.r, pDer, Object.keys(nLin).length, pr.demet, hS.k ? 'aplik' : '', !pl.zayif && pl.koridor ? 'kor' : ''].join(';') : '';
    var L = function (no) { return out.linye[no] = out.linye[no] || { parca: [], yatay: 0, uz: {}, ek: 0, gecisler: [] }; };
    var seg = function (no, a, b, tur) { var u = Math.hypot(a[0] - b[0], a[1] - b[1]); if (u < 1e-6) return 0; L(no).parca.push({ t: 'L', p: [a, b], tur: tur || '' }); return u; };
    // zil: pano ile giriş arasında kısa hat (MEGEP Şekil 2.17-b): holün ortasından geçebilir, duvar boyunca dolaşmaz
    if (pl.zayif && S.every(function (q) { return q.t === 'zil' || q.t === 'zilbtn'; })) { var mz = new Float32Array(M.m); for (var cz1 = 0; cz1 < iz.N; cz1++) if (!M.sinif[cz1] && mz[cz1] <= KISA.derinOrta) mz[cz1] = 1; M = { iz: iz, m: mz, sinif: M.sinif, enine: M.enine, yari: M.yari, wet: M.wet }; }
    var pBol = pl.pano && bl.length ? K.bolgeBul(Mi, pl.pano.x, pl.pano.y) : -1;
    var Dg = anahtarDagit(pl, Mi), H = {};   // bölge → hedefler { no, x, y, nb, sem: [i], lam: [i] }
    var hedef = function (no, x, y, r, sem, lam) { if (typeof no !== 'number') return; var b = bl.length ? K.bolgeBul(Mi, x, y) : -1; (H[b] = H[b] || []).push({ no: no, x: x, y: y, r: r, sem: sem, lam: lam || [] }); };
    S.forEach(function (q, i) { var T0 = K.TUR[q.t]; if (typeof q.l !== 'number' || !T0 || (T0.g === 'zayif' && !pl.zayif) || T0.g === 'anahtar') return; if (T0.g === 'isik') { if (!Dg.lam[i]) hedef(q.l, q.x, q.y, q.t === 'aplik' ? q.r : null, [i]); return; } hedef(q.l, q.x, q.y, q.r, [i]); });
    var esMi = {}; Dg.A.forEach(function (a) { if (a.lam.length) (a.es || []).forEach(function (e) { esMi[e.id] = 1; }); });
    Dg.A.forEach(function (a) { if (esMi[a.id]) return; var g = {}; a.lam.forEach(function (i) { if (typeof S[i].l === 'number') (g[S[i].l] = g[S[i].l] || []).push(i); }); if (!Object.keys(g).length) a.sem.forEach(function (i) { if (typeof S[i].l === 'number') g[S[i].l] = []; }); Object.keys(g).forEach(function (no) { hedef(+no, a.x, a.y, a.r, a.sem, g[no]); }); });
    Object.keys(H).forEach(function (bk) {
      if (!pl.pano) return; var bi = +bk, T = H[bk], kok, ekUz = 0, gec = null, k0 = null;
      if (bi === pBol || bi < 0 || !bl.length) { var pa = pl.pano.r != null ? pl.pano.r * Math.PI / 180 : null; kok = pa != null ? [pl.pano.x + Math.cos(pa) * (pDer + pr.holBant), pl.pano.y + Math.sin(pa) * (pDer + pr.holBant)] : [pl.pano.x, pl.pano.y]; }
      else { gec = K.gecisNoktasi(pl, Mi, bi); if (!gec) return; kok = [gec.x, gec.y]; ekUz = gec.ek; }
      var c0 = iz.hc(kok[0], kok[1]); if (c0 < 0) return; var c0p = iz.xy(c0);
      if (!gec) { if (pl.pano.r != null) { var pn = [Math.cos(pl.pano.r * Math.PI / 180), Math.sin(pl.pano.r * Math.PI / 180)], dd = (c0p[0] - pl.pano.x) * pn[0] + (c0p[1] - pl.pano.y) * pn[1] - pDer; k0 = [c0p[0] - pn[0] * dd, c0p[1] - pn[1] * dd]; } }
      hedefHucre(iz, M, T, pr); var Mg = arkaGecis(iz, M, T); if (Mg !== M && M.anah) Mg.anah = M.anah + ';a' + T.map(function (h) { return h.h; }).sort().join(',');
      var nolar = []; T.forEach(function (h) { if (nolar.indexOf(h.no) < 0) nolar.push(h.no); });
      var olc = function (no) { return T.filter(function (h) { return h.no === no; }).length; }, uzak = function (no) { return Math.max.apply(null, T.filter(function (h) { return h.no === no; }).map(function (h) { return Math.abs(h.x - kok[0]) + Math.abs(h.y - kok[1]); })); };
      // v203: ekleme sıraları linye numarasına bağlı değildir (numara değişince güzergâh değişmesin): uzaklık, sorti sayısı ve konum
      var anK = {}; nolar.forEach(function (no) { var L9 = T.filter(function (h) { return h.no === no; }).map(function (h) { return [h.x, h.y]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); anK[no] = { u: uzak(no), n: olc(no), x: L9[0][0], y: L9[0][1] }; });
      var kn = function (a, b) { return anK[a].u - anK[b].u || anK[a].x - anK[b].x || anK[a].y - anK[b].y; }, siraY = function (f) { return nolar.slice().sort(function (a, b) { return f(anK[a], anK[b]) || kn(a, b); }); };
      var siralar = [siraY(function (a, b) { return a.u - b.u; })];
      if (nolar.length > 1 && T.length <= 80) siralar.push(siraY(function (a, b) { return b.n - a.n; }), siraY(function (a, b) { return b.u - a.u; }), siraY(function (a, b) { return a.n - b.n; }));
      var havuz = hS.k && !pl._sig && T.length <= 80 ? [] : null;
      var kurG = {}, kur = function (sira, cikmaz) {
        var kg = sira.join() + (cikmaz ? 'c' : '') + '|' + (Mg.ikiz == null ? '' : Mg.ikiz); if (kurG[kg]) return null; kurG[kg] = 1;   // aynı sıra yeniden kurulmaz: aynı sonuç daha önce karşılaştırıldı
        var A = kisaAgac(iz, Mg, c0, T, sira, cikmaz), delme = delmeSay(Mg, A, T), om = agacIndir(iz, A.agacH, A.ata, c0, A.uc, k0), hiza = {}, lc = {}, cy = {}; if (!om) return null;
        Object.keys(om.dug).forEach(function (k) { om.dug[k].p0 = om.dug[k].p; om.dug[k].p = om.dug[k].p.slice(); });
        // v218 (kullanıcı kuralı): duvarın öbür yüzündeki sortiye giden kısa parça demetin dalı değil sortidir; böylece en uzağa giden linye duvarın dibinde kalır, biten linye dışta
        var arkaY = {}; T.forEach(function (h, i) { var d = om.dug[A.uc[i]], u = d && d.ust; if (!u || !h.nb || d.cocuk.length || u.c === 'k0' || u.c === c0) return; var v = [d.p[0] - u.p[0], d.p[1] - u.p[1]], L9 = Math.hypot(v[0], v[1]); if (L9 < iz.res * 1.6 || L9 > 0.75 || (v[0] * h.nb[0] + v[1] * h.nb[1]) / L9 < 0.99) return; var du = false; for (var t9 = 0.05; t9 < L9; t9 += 0.05) { var c9 = iz.hc(u.p[0] + v[0] / L9 * t9, u.p[1] + v[1] / L9 * t9); if (c9 >= 0 && M.sinif[c9]) du = true; } if (!du) return;
          A.uc.forEach(function (c, j) { if (c === d.c) { A.uc[j] = u.c; arkaY[j] = [-v[0] / L9, -v[1] / L9]; } }); u.cocuk.splice(u.cocuk.indexOf(d), 1); delete om.dug[d.c]; });
        // uçta duvara dik kısa parça (≤ 1 hücre): sorti bağlantısı zaten duvara dik iner, parça kaldırılır
        T.forEach(function (h, i) { var d = om.dug[A.uc[i]], u = d && d.ust; if (!u || !h.nb || d.cocuk.length || u.c === 'k0' || u.c === c0) return; var v = [d.p[0] - u.p[0], d.p[1] - u.p[1]]; if (Math.hypot(v[0], v[1]) > iz.res * 1.6 || Math.abs(v[0] * h.nb[1] - v[1] * h.nb[0]) > 0.01) return;
          A.uc.forEach(function (c, j) { if (c === d.c) A.uc[j] = u.c; }); u.cocuk.splice(u.cocuk.indexOf(d), 1); delete om.dug[d.c]; });
        T.forEach(function (h, i) { var c = A.uc[i]; if (c < 0) return; if (!hiza[c]) hiza[c] = [h.x, h.y]; (lc[h.no] = lc[h.no] || []).push(c); if (h.nb) cy[c] = arkaY[i] || h.nb; });   // v201 (kullanıcı kuralı): önce biten linye demette duvardan en uzakta, en uzağa giden duvarın dibinde
        var sbK = null; if (pDer && !gec && pl.pano.r != null && c0 >= 0) { var ekN = Math.abs(Math.cos(pl.pano.r * Math.PI / 180)) > 0.7 ? 0 : 1; if (Math.abs(Math.abs(ekN ? Math.sin(pl.pano.r * Math.PI / 180) : Math.cos(pl.pano.r * Math.PI / 180)) - 1) < 1e-3) sbK = { c: c0, ek: ekN, v: kok[ekN] }; }
        if (sbK && !pl.zayif) duvaraIn(om, iz, M, pl.pano, c0, pDer, pr.holBant, panoGenislik(Object.keys(nLin).length), Object.keys(lc).length, pr.demet, kolSg);
        dugumOtur(Mi, om, pr.holBant, hiza, sbK);
        if (om.dug.k0) { var kc = om.dug[c0]; if (Math.abs(om.dug.k0.p0[0] - kc.p0[0]) < 1e-6) om.dug.k0.p[0] = kc.p[0]; else om.dug.k0.p[1] = kc.p[1]; }
        // oturtmada boyu sıfıra inen parça ağaçtan çıkarılır (yönü belirsiz kaldığı için demette boşluk oluşuyordu)
        Object.keys(om.dug).forEach(function (k) { var d = om.dug[k], u = d && d.ust; if (!u || d.c === c0 || u.c === 'k0' || Math.hypot(d.p[0] - u.p[0], d.p[1] - u.p[1]) > 1e-6) return;
          A.uc.forEach(function (c, j) { if (c === d.c) A.uc[j] = u.c; }); Object.keys(lc).forEach(function (no) { lc[no] = lc[no].map(function (c) { return c === d.c ? u.c : c; }); }); if (cy[d.c] && !cy[u.c]) cy[u.c] = cy[d.c];
          u.cocuk.splice.apply(u.cocuk, [u.cocuk.indexOf(d), 1].concat(d.cocuk)); d.cocuk.forEach(function (x) { x.ust = u; }); delete om.dug[k]; });
        // panonun iki yanına giden linye panodan iki kolla çıkar (demetin üstünden geçmesin): kol numarası no + k/100
        var ucV = {}; A.uc.forEach(function (c) { ucV[c] = 1; }); var ayr = om.dug[c0]; while (ayr.cocuk.length === 1 && !ucV[ayr.c]) ayr = ayr.cocuk[0];   // ilk çatal
        var uzakC = false, yolC = 0; for (var ya = ayr; ya && ya.ust && ya.c !== c0; ya = ya.ust) yolC += Math.hypot(ya.p[0] - ya.ust.p[0], ya.p[1] - ya.ust.p[1]); uzakC = yolC > 1.5;   // v233: ilk çatal panodan uzaktaysa (planda henüz bir iki linye varken) panodan ikinci kol çekilmez
        var ilkCocuk = function (c) { var d = om.dug[c], a = null; while (d && d.ust && d.c !== ayr.c) { a = d; d = d.ust; } return a ? a.c : 'k'; }, lk = {};
        Object.keys(lc).forEach(function (no) { var g = {}, say = 0; lc[no].forEach(function (c) { var y = pl.zayif || uzakC ? 'k' : ilkCocuk(c); if (!g[y]) g[y] = +no + (say++) / 100; (lk[g[y]] = lk[g[y]] || []).push(c); }); });
        if (pDer && !gec && pl.pano.r != null) om.panoN = [Math.cos(pl.pano.r * Math.PI / 180), Math.sin(pl.pano.r * Math.PI / 180)];
        var ciz = function () { var d9 = demetCiz(Mi, om, lk, pr, cy, true), bir = { cizgi: {}, uzun: {}, kacinilmaz: d9.kacinilmaz, anahtarL: d9.anahtarL, top: 0, Lk: [] }; Object.keys(d9.uzun).forEach(function (k) { var no = Math.floor(+k + 1e-6); bir.top += d9.uzun[k]; bir.uzun[no] = (bir.uzun[no] || 0) + d9.uzun[k]; bir.cizgi[no] = (bir.cizgi[no] || []).concat(d9.cizgi[k]); }); bir.kes = kesismeTam(bir.cizgi, bir.Lk); bir.kesT = 0;
          // sorti ucu: sembolün gövdesi hattından odaya doğru 0,25 m; aradan başka linye geçiyorsa sembolün üstünden geçiyor demektir
          T.forEach(function (h, i) { if (!h.nb || A.uc[i] < 0) return; var P = hatNoktasi(bir.cizgi[h.no], [h.x, h.y], h.nb); if (!P) return; var n = [-h.nb[0], -h.nb[1]]; if (h.r != null) { n = [Math.cos(h.r * Math.PI / 180), Math.sin(h.r * Math.PI / 180)]; } var yk = Math.abs(n[0]) > 0.7 ? 0 : 1, iy = n[yk] > 0 ? 1 : -1, dik = yk ? h.x : h.y, bs = P[yk] * iy;
            // v218 (kullanıcı kuralı): linye burada bitiyor, dışındaki linye duvar boyunca devam ediyorsa sıra terstir (en uzağa giden duvarın dibinde olmalı)
            var ek9 = 1 - yk, uz9 = [0, 0]; bir.cizgi[h.no].forEach(function (g) { if (Math.abs(g[0][yk] - g[1][yk]) > 1e-6 || Math.abs(g[0][yk] - P[yk]) > 0.03 || Math.min(g[0][ek9], g[1][ek9]) > dik + 0.03 || Math.max(g[0][ek9], g[1][ek9]) < dik - 0.03) return; uz9[0] = Math.max(uz9[0], dik - Math.min(g[0][ek9], g[1][ek9])); uz9[1] = Math.max(uz9[1], Math.max(g[0][ek9], g[1][ek9]) - dik); });
            if (!arkaY[i] && !(hS.a && isikH(h)) && (uz9[0] > 0.1) !== (uz9[1] > 0.1)) { var by = uz9[0] > 0.1 ? 1 : -1; Object.keys(bir.cizgi).forEach(function (no) { if (+no === h.no) return; if (bir.cizgi[no].some(function (g) { if (Math.abs(g[0][yk] - g[1][yk]) > 1e-6) return false; var v = g[0][yk] * iy - bs, lo = Math.min(g[0][ek9], g[1][ek9]) - dik, hi = Math.max(g[0][ek9], g[1][ek9]) - dik; return v > 0.01 && v < 0.6 && lo < 0.05 && hi > -0.05 && (by > 0 ? hi > 0.3 : lo < -0.3); })) { bir.kesT += KISA.ters; bir.ters = (bir.ters || 0) + 1; bir.Lk.push([String(h.no), no]); } }); }
            Object.keys(bir.cizgi).forEach(function (no) { if (+no === h.no) return; if (bir.cizgi[no].some(function (g) { var a = g[0], b = g[1]; if (Math.abs(a[yk] - b[yk]) > 1e-6) return false; var v = a[yk] * iy - bs; return v > 0.01 && v < 0.25 && Math.min(a[1 - yk], b[1 - yk]) <= dik + 0.02 && Math.max(a[1 - yk], b[1 - yk]) > dik + 0.02; })) { bir.kesT += h.sem.length && !h.lam.length && (K.TUR[S[h.sem[0]].t] || {}).g === 'cihaz' ? 0.3 : 0.1; bir.Lk.push([String(h.no), no]); } }); });
          // v214: buattan lambaya giden düz hat başka linyenin üstünden geçiyorsa (kitapta geçmez): linye seçimi, sıra ve güzergâh bunu azaltacak biçimde aranır
          if (!pl.zayif) { bir.kesL = 0; bir.lamK = {}; T.forEach(function (h, i) { if (!h.lam.length || A.uc[i] < 0) return; var P = arkaY[i] && !(pl._sig && pl._sigK) && !hS.k ? [h.x, h.y] : hatNoktasi(bir.cizgi[h.no], [h.x, h.y], h.nb); if (!P) return; var P9 = P, ucS = null; if (hS.k && h.nb && h.r != null && !pl._sig) { var o3 = [Math.cos(h.r * Math.PI / 180), Math.sin(h.r * Math.PI / 180)], icP = h.nb[0] * o3[0] + h.nb[1] * o3[1] > 0.9 ? (P[0] - h.x) * o3[0] + (P[1] - h.y) * o3[1] : -1; if (icP < 0.9) { var i0 = Math.max(0, icP), i9 = sapBoy(bir.cizgi, h.no, h, o3, i0); P9 = icP > 0 ? [h.x + o3[0] * icP, h.y + o3[1] * icP] : h.nb ? [h.x, h.y] : P; if (i9 > i0 + 0.01 && i9 <= 0.85) ucS = [h.x + o3[0] * i9, h.y + o3[1] * i9]; } }
              var kac9 = function (p, q) { return Object.keys(bir.cizgi).filter(function (no) { return +no !== h.no && bir.cizgi[no].some(function (g) { return dogruKes(p, q, g[0], g[1]); }); }).length; };
              lambaHatlari(P9, h.lam, S).forEach(function (z9) { var j = z9.j, P = z9.p, Q = [S[j].x, S[j].y]; if (ucS && z9.u == null && Math.hypot(Q[0] - ucS[0], Q[1] - ucS[1]) > 0.3 && kac9(ucS, Q) < kac9(P, Q)) P = ucS; Object.keys(bir.cizgi).forEach(function (no) { if (+no === h.no) return; if (bir.cizgi[no].some(function (g) { return dogruKes(P, Q, g[0], g[1]); })) { bir.kesL++; bir.lamK[j] = (bir.lamK[j] || 0) + 1; bir.Lk.push([String(h.no), no]); } }); }); }); bir.kesT += bir.kesL * (pl._sig && pl._sigL || KISA.kesL); }
          bir.pz = bir.kes + bir.kesT; return bir; };
        om.siraZ = null; var dm = ciz();
        var takas = function () {   // v203: kesişen iki linyenin demetteki yeri değiştirilerek denenir (yol aynı kalır, yalnız sıra değişir)
        if (dm.pz && !pl.zayif) { var den9 = {}, dZ = 0, dM = pl._sig ? 12 : 60, aZ = dm.anahtarL, sr0 = Object.keys(lk).sort(function (p, q) { return aZ[p][0] - aZ[q][0] || aZ[p][1] - aZ[q][1] || +p - +q; });
          for (var tz = 0; tz < 4 && dm.pz && dZ < dM; tz++) { var onceZ = dm; dm.Lk.slice().forEach(function (k) { var ka = sr0.filter(function (x) { return Math.floor(+x + 1e-6) === +k[0]; }), kb = sr0.filter(function (x) { return Math.floor(+x + 1e-6) === +k[1]; });
            ka.forEach(function (x) { kb.forEach(function (y) { [[x, y, 0], [x, y, 1], [y, x, 0], [y, x, 1]].forEach(function (z) { if (!dm.pz || dZ >= dM) return; var s9 = sr0.filter(function (q) { return q !== z[0]; }); s9.splice(s9.indexOf(z[1]) + z[2], 0, z[0]); if (hS.k) { var ks9 = s9.join(); if (den9[ks9]) return; den9[ks9] = 1; } dZ++; var es = om.siraZ; om.siraZ = {}; s9.forEach(function (q, i) { om.siraZ[q] = i; }); var d9 = ciz(); if (d9.pz < dm.pz - 1e-6) { dm = d9; sr0 = s9; } else om.siraZ = es; }); }); }); }); if (dm === onceZ) break; } } return paket(); };
        var paket = function () { var top = dm.top, kes = dm.kes; return { delme: delme, takas: takas, A: A, om: om, dm: dm, kes: kes, kol: Object.keys(lk).length - Object.keys(lc).length, sira: sira, cizgi: dm.cizgi, pz: dm.pz, Lk: dm.Lk, puan: top + dm.kes * 6 + dm.kesT * 2 + (dm.ters || 0) * 6 }; }; var pk9 = paket(); if (havuz && havuz.length < 900) havuz.push(pk9); return pk9;
      };
      var B0 = null; siralar.forEach(function (sr) { var b = kur(sr); if (b && (!B0 || b.puan < B0.puan - 1e-6)) B0 = b; }); if (!B0) return;
      if (B0.pz && !pl._sig) { var b8 = B0.takas(); if (!b8.pz) B0 = b8; }
      // v203: kesişme kaldıysa, kesişen linyeler ekleme sırasında başa / sona alınarak denenir (linye seçimi sırasında kapalı: pl._sig)
      if (B0.pz && !pl._sig && nolar.length > 2 && T.length <= 80) for (var tr = 0, dn = 0; tr < 6 && B0.pz && dn < 90; tr++) { var say9 = {}, once9 = B0; B0.Lk.forEach(function (k) { say9[k[0]] = (say9[k[0]] || 0) + 1; say9[k[1]] = (say9[k[1]] || 0) + 1; });
        Object.keys(say9).map(Number).sort(function (a, b) { return say9[b] - say9[a] || kn(a, b); }).slice(0, 5).forEach(function (no) { [0, 1].forEach(function (son) { if (dn >= 90 || !B0.pz) return; dn++; var y9 = B0.sira.filter(function (n9) { return n9 !== no; }); if (son) y9.push(no); else y9.unshift(no); var b = kur(y9); if (b && b.puan < B0.puan - 1e-6) B0 = b; }); }); if (B0 === once9) break; }
      // v218: en kısa yol: ekleme sırası düzenli karıştırılıp (hep aynı dizi) yeniden kurulur; toplamı azalan alınır
      if (nolar.length > 2 && T.length <= 80) { var toh = hS.t || 7, rs = function () { toh = (toh * 1103515245 + 12345) % 2147483648; return toh / 2147483648; }; for (var ks = 0; ks < (pl._sig ? pl._sigK || 0 : 24); ks++) { var kr = nolar.slice(); for (var ki = kr.length - 1; ki > 0; ki--) { var kj = Math.floor(rs() * (ki + 1)), kt = kr[ki]; kr[ki] = kr[kj]; kr[kj] = kt; } var bk = kur(kr); if (bk && bk.puan < B0.puan - 1e-6) B0 = bk; } }
      // v217: kesişme hâlâ varsa tek yüz kuralı gevşetilerek / sıkılaştırılarak yeniden kurulur; kesişmesi azalan alınır
      if (B0.pz && !pl._sig && nolar.length > 1 && T.length <= 80) { [3, 25].forEach(function (ik) { if (!B0.pz) return; Mg.ikiz = ik; siralar.concat([B0.sira]).forEach(function (sr) { if (!B0.pz) return; var b = kur(sr); if (b && b.puan < B0.puan - 1e-6) B0 = b; }); });
        Mg.ikiz = null; }
      // gece 2026-12-27 (kullanıcı kuralı): hat duvarın sonuna kadar düz gider, köşeden geçer. Bir prizin arkasındaki kısa geçişi başka sortiye giden hat da kullanıyorsa
      // geçiş çıkmaz sayılıp yeniden kurulur; kesişme ve ters sıra artmıyor, kablo en çok 1,5 m uzuyorsa o alınır
      if (B0.delme && !pl._sig && !pl.zayif && T.length <= 80) { var enD = null; siralar.concat([B0.sira]).forEach(function (sr) { var b = kur(sr, true); if (b && b.delme < B0.delme && b.pz <= B0.pz + 1e-6 && (b.dm.ters || 0) <= (B0.dm.ters || 0) && b.dm.top <= B0.dm.top + 1.5 && (!enD || b.delme * 3 + b.puan < enD.delme * 3 + enD.puan - 1e-6)) enD = b; }); if (enD) B0 = enD; }
      if (B0.pz) B0 = B0.takas();
      if (havuz && B0.pz) {
        // adaylar: oda ortasından giden boy ve armatürün üstünden geçen hat da bedellidir (kullanıcı kuralı: duvar dibinden)
        var isk = S.filter(function (q) { return K.TUR[q.t] && K.TUR[q.t].g === 'isik'; }), ek9 = function (b) { var o = 0, u = 0; Object.keys(b.dm.cizgi).forEach(function (no) { var ust = {}; b.dm.cizgi[no].forEach(function (g) { var L = Math.hypot(g[0][0] - g[1][0], g[0][1] - g[1][1]), n = Math.max(1, Math.round(L / 0.05)); for (var i = 0; i <= n; i++) { var x = g[0][0] + (g[1][0] - g[0][0]) * i / n, y = g[0][1] + (g[1][1] - g[0][1]) * i / n, h = iz.hc(x, y); if (h >= 0 && iz.dist[h] > 5) o += L / (n + 1); for (var j = 0; j < isk.length; j++) { var dx = x - isk[j].x; if (dx > 0.1 || dx < -0.1) continue; if (Math.hypot(dx, y - isk[j].y) < 0.1) ust[j] = 1; } } }); u += Object.keys(ust).length; }); return b.puan + o * hS.k + u * 2; };
        var gH = {}, tek9 = havuz.filter(function (b) { var k = b.dm.top.toFixed(2) + '|' + b.puan.toFixed(2); if (gH[k]) return false; gH[k] = 1; b.ek9 = ek9(b); return true; }), ilk9 = tek9.slice().sort(function (a, b) { return a.dm.top - b.dm.top; }).slice(0, 3); tek9.sort(function (a, b) { return a.ek9 - b.ek9; }).slice(0, 6).forEach(function (b) { if (ilk9.indexOf(b) < 0) ilk9.push(b); });
        var pB = ek9(B0); havuz = null; ilk9.forEach(function (b) { var y = b.pz ? b.takas() : b, p = ek9(y); if (p < pB - 1e-6) { pB = p; B0 = y; } }); }
      var A = B0.A, om = B0.om, dm = B0.dm, dUz = {};
      T.forEach(function (h, i) { if (A.uc[i] < 0) out.uyari.push('L' + h.no + ': bir sortiye yol bulunamadı'); });
      var gz = function (d, u0) { dUz[d.c] = u0; d.cocuk.forEach(function (x) { gz(x, u0 + Math.hypot(x.p[0] - d.p[0], x.p[1] - d.p[1])); }); }; gz(om.kok, 0);
      out.omurga.push({ bolge: bi, kok: kok, dug: Object.keys(om.dug).length });
      Object.keys(dm.cizgi).forEach(function (no) { var Lr = L(+no); dm.cizgi[no].forEach(function (g) { seg(+no, g[0], g[1], 'demet'); }); Lr.yatay += dm.uzun[no]; Lr.ek = Math.max(Lr.ek, ekUz); if (gec) Lr.gecisler.push({ x: gec.x, y: gec.y, bolge: bi, ad: gec.panoBolge.ad, dusey: gec.dusey, yatay: gec.yatay, elle: gec.elle, izx: gec.x - gec.bolge.x1 + gec.panoBolge.x1, izy: gec.y - gec.bolge.y1 + gec.panoBolge.y1 }); });
      T.forEach(function (h, i) {
        var c = A.uc[i], no = h.no, Lr = L(no); if (c < 0) return;
        // duvarın arkasından gelen hat sembolün tabanında biter: tabanı geçip odada boşta kalan uç kısaltılır
        if (h.r != null) { var n7 = [Math.cos(h.r * Math.PI / 180), Math.sin(h.r * Math.PI / 180)], de7 = function (p) { return [(p[0] - h.x) * n7[0] + (p[1] - h.y) * n7[1], Math.abs(-(p[0] - h.x) * n7[1] + (p[1] - h.y) * n7[0])]; };
          Lr.parca.forEach(function (q7) { if (q7.t !== 'L' || q7.tur !== 'demet') return; [0, 1].forEach(function (k7) { var a7 = de7(q7.p[k7]), b7 = de7(q7.p[1 - k7]); if (a7[1] > 0.03 || b7[1] > 0.03 || a7[0] < 0.01 || a7[0] > 0.45 || b7[0] > 0.005) return; var uc7 = q7.p[k7]; if (Lr.parca.some(function (z7) { return z7 !== q7 && z7.t === 'L' && hatNoktasi([z7.p], uc7) && Math.hypot(hatNoktasi([z7.p], uc7)[0] - uc7[0], hatNoktasi([z7.p], uc7)[1] - uc7[1]) < 2e-3; })) return; if (T.some(function (h2, i2) { return i2 !== i && h2.no === no && A.uc[i2] === c; })) return;
            var yeni7 = [uc7[0] - n7[0] * a7[0], uc7[1] - n7[1] * a7[0]]; dm.cizgi[no] = dm.cizgi[no].map(function (g7) { return g7[k7] === uc7 && g7[1 - k7] === q7.p[1 - k7] ? (k7 ? [g7[0], yeni7] : [yeni7, g7[1]]) : g7; }); q7.p = k7 ? [q7.p[0], yeni7] : [yeni7, q7.p[1]]; Lr.yatay -= a7[0]; }); }); }
        var d = om.dug[c], P = hatNoktasi(dm.cizgi[no], [h.x, h.y], h.nb) || d.p, top = dUz[c] || 0;
        // v203 (MEGEP Şekil 2.17): hat duvarla sembol arasından geçer. Sembol, hattın odaya bakan yanındadır: sorti hattan odaya doğru çıkar, demetteki öbür linyeleri kesmez
        var on3 = h.nb && h.r != null ? [Math.cos(h.r * Math.PI / 180), Math.sin(h.r * Math.PI / 180)] : null, icO = on3 && h.nb[0] * on3[0] + h.nb[1] * on3[1] > 0.9 ? (P[0] - h.x) * on3[0] + (P[1] - h.y) * on3[1] : -1, sapUc = null, yanO = icO > 0 ? Math.abs(-(P[0] - h.x) * on3[1] + (P[1] - h.y) * on3[0]) : 9, bas = [h.x, h.y];
        // cihaz kutusu, önünden geçen başka linyenin üstüne binmesin: kutu o hattın odaya bakan yanına alınır, sortisi hattı dik geçer
        // v218 (kullanıcı kuralı): priz ve anahtar duvara / kendi hattına en yakın durur; başka linyelerin arasında kalıyorsa sapı, sembol görünecek kadar uzatılır
        if (on3 && icO < 0.9 && h.sem.length && (K.TUR[S[h.sem[0]].t] || {}).g !== 'cihaz') { var ic0 = Math.max(0, icO), icS = sapBoy(dm.cizgi, no, h, on3, ic0);
          if (icS > ic0 + 0.01 && icS <= 0.85) { var sapA = [h.x + on3[0] * ic0, h.y + on3[1] * ic0], sapB = [h.x + on3[0] * icS, h.y + on3[1] * icS]; h.sem.forEach(function (j) { sapU[j] = icS; }); out.sap.push([sapA, sapB]); sapUc = [r3(sapB[0]), r3(sapB[1]), icS - ic0]; Lr.yatay += icS - ic0; } }
        if (icO > 0 && h.sem.length && !h.lam.length && (K.TUR[S[h.sem[0]].t] || {}).g === 'cihaz') { var yk8 = Math.abs(on3[0]) > 0.7 ? 0 : 1, iy8 = on3[yk8] > 0 ? 1 : -1, d8 = yk8 ? h.x : h.y, b8k = (yk8 ? h.y : h.x) * iy8, ic8 = icO; Object.keys(dm.cizgi).forEach(function (n8) { if (+n8 === no) return; dm.cizgi[n8].forEach(function (g8) { var v8 = g8[0][yk8] * iy8 - b8k; if (Math.abs(g8[0][yk8] - g8[1][yk8]) < 1e-6 && v8 > icO && v8 < icO + 0.3 && Math.min(g8[0][1 - yk8], g8[1][1 - yk8]) < d8 + 0.15 && Math.max(g8[0][1 - yk8], g8[1][1 - yk8]) > d8 - 0.15) ic8 = Math.max(ic8, v8 + 0.06); }); }); if (ic8 > icO && ic8 < 0.9) { var p8 = [h.x + on3[0] * ic8, h.y + on3[1] * ic8], e88 = seg(no, [h.x + on3[0] * icO, h.y + on3[1] * icO], p8, 'sorti'); Lr.yatay += e88; top += e88; h.sem.forEach(function (j) { out.ofs[j] = ic8; }); uclar.push([no, p8]); if (yanO > 1e-6) { var e9 = seg(no, P, [h.x + on3[0] * icO, h.y + on3[1] * icO], 'sorti'); Lr.yatay += e9; top += e9; } h.sem.forEach(function (j) { Lr.uz[j] = top; }); return; } }
        if (icO > 0 && icO < 0.9) { bas = [h.x + on3[0] * icO, h.y + on3[1] * icO]; if (yanO > 1e-6) { var e8 = seg(no, P, bas, 'sorti'); Lr.yatay += e8; top += e8; } h.sem.forEach(function (j) { out.ofs[j] = icO; }); if (h.lam.length || !h.sem.length) out.dot.push(bas); else uclar.push([no, bas]); }
        else if (h.nb) { if (h.sem.length && !h.lam.length) uclar.push([no, P]); else out.dot.push([h.x, h.y]); var ic = (h.x - P[0]) * h.nb[0] + (h.y - P[1]) * h.nb[1], W = [h.x - h.nb[0] * ic, h.y - h.nb[1] * ic]; var e = seg(no, P, W, 'sorti') + seg(no, W, [h.x, h.y], 'sorti'); Lr.yatay += e; top += e; }
        else { var W2 = [h.x, P[1]], e2 = seg(no, P, W2, 'sorti') + seg(no, W2, [h.x, h.y], 'sorti'); Lr.yatay += e2; top += e2; }
        h.sem.forEach(function (j) { Lr.uz[j] = top; });
        // v203 (MEGEP 2.2.7, Şekil 2.16): lamba ile buat arası en kısa yoldan, düz çizgi; aynı anahtardaki her lamba buattan ayrı çıkar. Vaviyen: lambadan ikinci anahtara
        // sapı uzatılan anahtarda lamba hattı demetin içinden değil sapın ucundan çıkar (Hatları düzenle'deki gibi): öbür linyeleri kesmez. Yalnız kesişme azalıyorsa
        var kesL = function (p, q) { var m = {}; Object.keys(dm.cizgi).forEach(function (n8) { if (+n8 !== no && dm.cizgi[n8].some(function (g8) { return dogruKes(p, q, g8[0], g8[1]); })) m[n8] = 1; }); return Object.keys(m).length; };
        var uL = {}, topB = top; lambaHatlari(bas, h.lam, S).forEach(function (z9) { var j = z9.j, bas = z9.p, kok9 = null, top = z9.u == null ? topB : uL[z9.u]; if (sapUc && !pl._sig && z9.u == null && pr.lambaHat !== 'yay' && Math.hypot(S[j].x - sapUc[0], S[j].y - sapUc[1]) > 0.3 && kesL([sapUc[0], sapUc[1]], [S[j].x, S[j].y]) < kesL(bas, [S[j].x, S[j].y])) { kok9 = bas; bas = [sapUc[0], sapUc[1]]; top += sapUc[2]; } var u1 = Math.hypot(S[j].x - bas[0], S[j].y - bas[1]); if (pr.lambaHat === 'yay') { var y = yayParca(iz, bas, [S[j].x, S[j].y], pr.yayAci, yaySay++); if (y) { Lr.parca.push(y); u1 = y.uz; } } else { var dP9 = { t: 'D', p: [bas, [S[j].x, S[j].y]], tur: 'lamba', sem: j }; if (kok9) { dP9.kok = true; out.dot.push(bas.slice()); if (!Lr.parca.some(function (z) { return z.sap && Math.hypot(z.p[1][0] - bas[0], z.p[1][1] - bas[1]) < 1e-6; })) Lr.parca.push({ t: 'L', p: [kok9, bas.slice()], tur: 'sorti', sap: true }); /* sap: anahtarın kendi ayağı, ayrıca çizilmez */ } Lr.parca.push(dP9); } Lr.yatay += u1; uL[j] = Lr.uz[j] = top + u1; if (h.lam.length > 2 && z9.u != null) out.dot.push(bas.slice());
          if (h.lam.length < 3 || j === h.lam.slice().sort(function (p, q) { var e0 = (Dg.vav[j] || [])[0]; return e0 ? Math.hypot(S[p].x - e0.x, S[p].y - e0.y) - Math.hypot(S[q].x - e0.x, S[q].y - e0.y) : 0; })[0]) (Dg.vav[j] || []).forEach(function (e) { var u2 = Math.hypot(S[j].x - e.x, S[j].y - e.y); Lr.parca.push({ t: 'D', p: [[S[j].x, S[j].y], [e.x, e.y]], tur: 'vaviyen', sem: j }); Lr.yatay += u2; e.sem.forEach(function (i2) { Lr.uz[i2] = top + u1 + u2; }); out.dot.push([e.x, e.y]); }); });
      });
      out.kesisme += B0.kes; out.ters = (out.ters || 0) + (dm.ters || 0); Object.keys(dm.lamK || {}).forEach(function (j) { (out.lamKes = out.lamKes || {})[j] = dm.lamK[j]; }); out.kesPuan = (out.kesPuan || 0) + B0.pz; out.kol = (out.kol || 0) + B0.kol; out.kacinilmaz += dm.kacinilmaz;
    });
    Object.keys(sapU).forEach(function (j) { out.ofs[j] = sapU[j]; });
    // buat noktaları: hattın kol ayrıldığı her yer (MEGEP 2.2.4); linyenin son prizinde ek yoktur
    var komsu = function (no, q) { var yon = {}; out.linye[no].parca.forEach(function (c) { if (c.t !== 'L') return; var a = c.p[0], b = c.p[1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = Math.hypot(dx, dy); if (L2 < 1e-6) return; var t = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2, y2 = Math.abs(-(q[0] - a[0]) * dy + (q[1] - a[1]) * dx) / L2; if (y2 > 2e-3 || t < -2e-3 || t > L2 + 2e-3) return; var k = function (sg) { return Math.round(sg * dx / L2) + ',' + Math.round(sg * dy / L2); }; if (t > 2e-3) yon[k(-1)] = 1; if (t < L2 - 2e-3) yon[k(1)] = 1; }); return Object.keys(yon).length; };
    uclar.forEach(function (u) { if (komsu(u[0], u[1]) >= 2) out.dot.push(u[1]); });
    Object.keys(out.linye).forEach(function (no) { out.linye[no].parca.forEach(function (c) { if (c.t === 'L') c.p.forEach(function (q) { if (komsu(no, q) >= 3) out.dot.push([q[0], q[1]]); }); }); });
    out.dot = out.dot.filter(function (q, i, L3) { return !L3.slice(0, i).some(function (p) { return Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.045; }); });
    if (out.kesisme) out.uyari.push(out.kesisme + ' yerde linyeler kesişiyor: panonun ya da sortilerin yerini değiştirmek kesişmeyi kaldırabilir');
    onb = [{ a: anah, v: out }].concat(onb).slice(0, 24); gizliYaz(Mi, '_dzTopo', onb);
    return out;
  }
  // sortinin çıkacağı hat noktası: linyenin çizgileri üzerinde, sortiye dik (nb doğrultusunda) en yakın nokta; yoksa en yakın nokta
  function hatNoktasi(cizgi, q, nb) {
    var en = null; (cizgi || []).forEach(function (s) {
      var dx = s[1][0] - s[0][0], dy = s[1][1] - s[0][1], u2 = dx * dx + dy * dy, t = u2 > 1e-12 ? Math.max(0, Math.min(1, ((q[0] - s[0][0]) * dx + (q[1] - s[0][1]) * dy) / u2)) : 0, p = [s[0][0] + dx * t, s[0][1] + dy * t];
      var v = [p[0] - q[0], p[1] - q[1]], u = Math.hypot(v[0], v[1]), yan = nb ? Math.abs(v[0] * nb[1] - v[1] * nb[0]) : 0, on = nb ? v[0] * nb[0] + v[1] * nb[1] : 0, puan = u + yan * 3 + (nb && on < -1e-6 ? 1 : 0);
      if (!en || puan < en.puan) en = { puan: puan, p: p };
    }); return en && en.p;
  }

  // ---------------------------------------------------------------- 6) ODAYA GİRİŞ VE PRİZ ZİNCİRİ (v139)
  // Oda içi güzergâh: kat.js ızgarası, duvar bandı (prizOfs ≈ 1 hücre) ucuz, izin verilen odalar dışı pahalı. Sonra her dik parça
  // en yakın duvar yüzüne prizOfs mesafesine oturtulur (ızgara 10 cm, elle çizimde 9 cm). Prizlere duvardan kısa dik uzantı.
  function odaMaliyet(Mi, iz, odaSet, pr) {
    var anah = Object.keys(odaSet).sort().join(',') + ':' + pr.prizOfs, onb = Mi._dzOdaM; if (onb && onb.iz === iz && onb.v[anah]) return onb.v[anah];
    if (!onb || onb.iz !== iz) { onb = { iz: iz, v: {}, n: 0 }; gizliYaz(Mi, '_dzOdaM', onb); }
    if (onb.n > 24) { onb.v = {}; onb.n = 0; }   // v145: bellek sınırı (büyük planda her dizi N hücre)
    // v145: taban maliyet (duvar bandı, oda içi serbest duvar, bina dışı) ve hücre başına oda numarası bir kez; her oda kümesi için yalnız kopya + toplama
    if (!onb.taban || onb.tabanOfs !== pr.prizOfs) { var t0 = new Float32Array(Kt()._maliyet(iz, Math.max(iz.res, pr.prizOfs), false, null, false)); icDuvarAc(Mi, iz, t0); disCeza(Mi, iz, t0); duvIcCeza(Mi, iz, t0, 6);
      var oh = new Int32Array(iz.N); for (var c0 = 0; c0 < iz.N; c0++) { var p0 = iz.xy(c0); oh[c0] = odaNo(Mi, p0[0], p0[1], 0); } onb.taban = t0; onb.tabanOfs = pr.prizOfs; onb.oh = oh; }
    var m = new Float32Array(onb.taban), oh2 = onb.oh;
    for (var c = 0; c < iz.N; c++) { var o = oh2[c]; if (o >= 0 && !odaSet[o]) m[c] += 8; }
    onb.v[anah] = m; onb.n++; return m;
  }
  // dik açılı polilinin parçalarını en yakın paralel duvar yüzüne (0,25 m içinde) ofs mesafesine oturt (aynı ızgara çizgisi hep aynı yere oturur)
  function duvaraOtur(Mi, p, ofs) {
    if (p.length < 2) return p;
    var W = Kt().duvarlar(Mi), q = p.map(function (a) { return [a[0], a[1]]; });
    for (var k = 0; k < q.length - 1; k++) {
      var a = q[k], b = q[k + 1], yat = Math.abs(a[1] - b[1]) < 1e-6, dus = Math.abs(a[0] - b[0]) < 1e-6; if (!yat && !dus) continue;
      var ek = yat ? 1 : 0, sb = a[ek], lo = Math.min(a[1 - ek], b[1 - ek]), hi = Math.max(a[1 - ek], b[1 - ek]), en = null;
      W.forEach(function (w) {
        var wy = yat ? Math.abs(w[1] - w[3]) < 1e-6 : Math.abs(w[0] - w[2]) < 1e-6; if (!wy) return;
        var wc = yat ? w[1] : w[0], w1 = Math.min(yat ? w[0] : w[1], yat ? w[2] : w[3]), w2 = Math.max(yat ? w[0] : w[1], yat ? w[2] : w[3]);
        var ort = Math.min(hi, w2) - Math.max(lo, w1); if (ort < Math.min(0.15, (hi - lo) * 0.5)) return;
        var d = Math.abs(wc - sb); if (d < 0.25 && (!en || d < en.d)) en = { d: d, wc: wc };
      });
      if (!en) continue;
      var yeni = en.wc + (sb >= en.wc ? ofs : -ofs);
      q[k][ek] = yeni; q[k + 1][ek] = yeni;
    }
    return q;
  }

  // v144: oda oda linye ataması (proje stili). Cihazlar tek tek; trifaze prizler ≤ 4; prizler ≤ 7; armatür + anahtar ≤ 9 armatür.
  // Odalar panoya uzaklık sırasıyla (panonun katındakiler önce) linyeye eklenir; bir oda sığmıyorsa yeni linye açılır, tek başına sınırı aşan oda bölünür.
  // Bir odanın sortileri böylece tek linyede kalır ve oda içinde tek parça (seri) hatla bağlanabilir.
  function odaLinye(pl, Mi, sec) { islakIsaret(pl, Mi, true);
    var K = Kt(); K.odalar(Mi);   // oda ızgarası (sortiOda için)
    var S = pl.semboller || [], p0 = pl.pano || { x: 0, y: 0 }, no = 0, bl = K.bolgeler(Mi), pb = bl.length && pl.pano ? K.bolgeBul(Mi, p0.x, p0.y) : -1;
    var prK = profil(pl); if (prK.prizDuzen === 'kisa' && pl.pano && !pl.zayif && bl.length < 2) { var nk = kisaLinye(pl, Mi, sec, prK); if (nk != null) return nk; }   // v200: tek katlı planda güzergâha göre
    var g = function (q) { var T0 = K.TUR[q.t]; return T0 ? T0.g : ''; };
    S.filter(function (q) { return g(q) === 'cihaz'; }).forEach(function (q) { q.l = ++no; });
    var grupla = function (liste, mx, sayan, enAz) {
      var oda = {}; liste.forEach(function (q) { var o = sortiOda(Mi, q); (oda[o] = oda[o] || []).push(q); });
      var od = Object.keys(oda).map(function (k) { var L = oda[k], c = L.reduce(function (a, q) { return [a[0] + q.x / L.length, a[1] + q.y / L.length]; }, [0, 0]), b = bl.length ? K.bolgeBul(Mi, c[0], c[1]) : -1;
        return { L: L, c: c, d: (b === pb ? 0 : 1000) + Math.hypot(c[0] - p0.x, c[1] - p0.y), b: b }; }).sort(function (a, b) { return a.d - b.d; });
      var G = [], cur = null;   // linyeler: { q: semboller, n: sorti, b: kat bölgesi }
      od.forEach(function (o) {
        var m = o.L.filter(sayan).length;
        if (!cur || cur.n + m > mx || o.b !== cur.b) G.push(cur = { q: [], n: 0, b: o.b });
        o.L.slice().sort(function (a, b) { return Math.hypot(a.x - p0.x, a.y - p0.y) - Math.hypot(b.x - p0.x, b.y - p0.y); }).forEach(function (q) { if (sayan(q) && cur.n >= mx) G.push(cur = { q: [], n: 0, b: o.b }); cur.q.push(q); if (sayan(q)) cur.n++; });
      });
      // v199: 1-2 sortilik linye kalmasın: sığıyorsa aynı kattaki en yakın linyeye katılır
      var orta = function (g0) { return [g0.q.reduce(function (a, q) { return a + q.x; }, 0) / g0.q.length, g0.q.reduce(function (a, q) { return a + q.y; }, 0) / g0.q.length]; };
      for (var i = G.length - 1; i >= 0 && G.length > 1; i--) {
        if (G[i].n > 2) continue;
        var c0 = orta(G[i]), en = -1, ed = Infinity;
        G.forEach(function (g1, j) { if (j === i || g1.b !== G[i].b || g1.n + G[i].n > mx) return; var c1 = orta(g1), d = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]); if (d < ed) { ed = d; en = j; } });
        if (en >= 0) { G[en].q = G[en].q.concat(G[i].q); G[en].n += G[i].n; G.splice(i, 1); }
      }
      // v199: konutta en az iki aydınlatma linyesi: tek linye kaldıysa oda sınırından ikiye bölünür
      if (enAz > 1 && G.length === 1 && od.length > 1 && G[0].n > 1) {
        var yari = G[0].n / 2, A = { q: [], n: 0, b: G[0].b }, B = { q: [], n: 0, b: G[0].b };
        od.forEach(function (o) { var h = A.n < yari || !o.L.some(sayan) ? A : B; o.L.forEach(function (q) { h.q.push(q); if (sayan(q)) h.n++; }); });
        if (A.n && B.n) G = [A, B];
      }
      G.forEach(function (g2) { no++; g2.q.forEach(function (q) { q.l = no; }); });
    };
    grupla(S.filter(function (q) { return q.t === 'priz3'; }), 4, function () { return true; });
    grupla(S.filter(function (q) { return g(q) === 'priz'; }), 7, function () { return true; });
    grupla(S.filter(function (q) { return g(q) === 'isik' || g(q) === 'anahtar'; }), 9, function (q) { return g(q) === 'isik'; }, sec && sec.aydEnAz);
    return no;
  }
  // v240: f çalışırken banyo / WC kapısının dibinden düz girişe izin verir; çizim önbellekleri öncesinde ve sonrasında boşaltılır
  function kapiDuz(Mi, f) { var bos = function (v) { gizliYaz(Mi, '_kapiDuz', v); gizliYaz(Mi, '_dzKisaM', null); gizliYaz(Mi, '_dzTopo', []); if (Mi._iz && Mi._iz._dzBel) gizliYaz(Mi._iz, '_dzBel', null); }; bos(true); try { return f(); } finally { bos(false); } }
  var api = { kilitPay: kilitPay, yanDuvar: yanDuvar, _duvIcCeza: duvIcCeza, kapiDuz: kapiDuz, PROFIL: PROFIL, profil: profil, islakMi: islakMi, odaNo: odaNo, kapilar: kapilar, koridorVar: function (Mi) { return koridorOrta(Mi, Kt().izgara(Mi)).length > 0; }, kapiGrafi: kapiGrafi, holBul: holBul, girisKapisi: girisKapisi,
    panoOner: panoOner, anaKapilar: anaKapilar, buatYerlestir: buatYerlestir, buatUygula: buatUygula,
    disMi: disMi, sortiOda: sortiOda, odaLinye: odaLinye, topoloji: topoloji, anahtarDagit: anahtarDagit, anahtarTamamla: anahtarTamamla, anahtarKural: anahtarKural, anahtarDisi: anahtarDisi, panoGenislik: panoGenislik, panoEn: panoEn, odaHarita: odaHarita, hatYeri: hatYeri, girisYeri: girisYeri, girisEkle: girisEkle, telTvEkle: telTvEkle, banyoLamba: banyoLamba, telTvOda: telTvOda, linyeSirala: linyeSirala, yonDuzelt: yonDuzelt, linyeRotasi: linyeRotasi, kesismeSay: kesismeSay, kesismeTam: kesismeTam, duvaraOtur: duvaraOtur, yayParca: yayParca, CIZIM: CIZIM, cizimProfil: cizimProfil };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanDuzen = api;
})(typeof window !== 'undefined' ? window : this);
