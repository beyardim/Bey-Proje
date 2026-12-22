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
  var PROFIL = { kasa: 0.12, anahtarAra: 0, anahtarBoy: 0.37, demet: 0.05, holBant: 0.10, prizOfs: 0.09, yayAci: 30, kose: 0.05, islakDisari: true, prizDuzen: 'kisa', kolOran: 1.3 };   // prizDuzen: 'kisa' (v200, varsayılan) panodan her sortiye duvar kenarından en kısa yol; 'seri' (v144) hol + tek parça hat, 'agac' girişten kollar
  // v140: çizim renkleri ve DXF katmanları (elle çizimdeki katman düzeni; ekranda beyaz zemin için sarı koyulaştırıldı, DXF'te ACI rengi aynı)
  //   tipKod: armatür tip yazısının harfi (elle çizimde J20W tavan, C20W aplik, N3x20W avize) — büro alışkanlığı, profilden değiştirilir
  var CIZIM = { renk: { isik: ['#c2187a', 6], priz: ['#a07800', 2], ozel: ['#1f4fd1', 5], sembol: ['#e03131', 1], tip: ['#0e8a96', 4], numara: ['#e03131', 1] },
    katman: { isik: '1-Lamba', priz: '2-Priz', ozel: '2-Priz', sembol: '5-zil', tip: '3-Tek.Yazı', numara: 'elk', pano: '2-Priz', buat: '5-zil', zayif: 'TELEFON' },
    tipKod: { lamba: 'J', aplik: 'C', etanjL: 'E', spot: 'S', avize: 'N' } };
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
  // v202: anahtarı dışarıda olan yerler yalnız banyo ve tuvalet (MEGEP 2.2.2); çamaşır odası gibi öbür ıslak yerlerde anahtar içeride
  function anahtarDisi(ad) { return /banyo|du[sş]|\bwc\b|tuvalet|lavabo|hela/i.test(kucuk(ad)); }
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
  function disCeza(Mi, iz, m) { var onb = Mi._dzDis; if (!onb || onb.iz !== iz) { var d = []; for (var c = 0; c < iz.N; c++) { if (iz.dist[c] === 0) continue; var p = iz.xy(c); if (disMi(Mi, p[0], p[1])) d.push(c); } onb = { iz: iz, d: d }; gizliYaz(Mi, '_dzDis', onb); } onb.d.forEach(function (c) { m[c] += 60; }); return m; }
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
    var B = (Mi._aciklik || an.bosluk || []).filter(function (b) { return b.tip === 'kapi' || b.tip === 'bosluk'; });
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
      var kanat = null; kn.forEach(function (k) { var d1 = Math.hypot(k.mentese[0] - E1[0], k.mentese[1] - E1[1]), d2 = Math.hypot(k.mentese[0] - E2[0], k.mentese[1] - E2[1]); if (Math.min(d1, d2) <= t / 2 + 0.2 && Math.abs(k.genislik - b.w) < 0.05) kanat = { k: k, uc: d1 <= d2 ? 1 : 2 }; });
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
        var ad = kucuk(o.isim), p = der * 2 + (dis ? 1.5 : 0) + (HOL_RE.test(ad) ? 10 : 0) - (islakMi(ad) ? 6 : 0) - (/salon|oturma|yatak|mutfak/.test(ad) ? 3 : 0);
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
    var kars = function (a, b) { return (anahtarL[a][0] - anahtarL[b][0]) || (anahtarL[a][1] - anahtarL[b][1]) || (+a - +b); };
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
    Object.keys(kenarL).map(function (c) { return [derin(c), c]; }).sort(function (a, b) { return a[0] - b[0]; }).forEach(function (dc) {
      var c = dc[1], d = om.dug[c], u = d.ust, dr = dirOf(u.p, d.p), sl = solN(dr), L = kenarL[c].slice().sort(kars), n = L.length;
      // duvar hangi yanda: kenarın iki yanında (0,15 m) duvara ızgara uzaklığı; belirgin fark yoksa demet ortalanır
      var m = [(u.p[0] + d.p[0]) / 2, (u.p[1] + d.p[1]) / 2], iz = K.izgara(Mi), du = function (s) { var c = iz.hc(m[0] + sl[0] * s * 0.15, m[1] + sl[1] * s * 0.15); return c < 0 ? 99 : iz.dist[c]; };
      var dl = du(1), dr2 = du(-1), yan = dl + 1 < dr2 && dl <= 2 ? 1 : dr2 + 1 < dl && dr2 <= 2 ? -1 : 0;   // +1: duvar solda
      if (sabit && u.ust) { var ps = 0, bo = Math.hypot(d.p[0] - u.p[0], d.p[1] - u.p[1]); for (var kk = 0; kk <= 8; kk++) { var tt = kk / 8, q0 = [u.p[0] + (d.p[0] - u.p[0]) * tt, u.p[1] + (d.p[1] - u.p[1]) * tt], dz = function (s) { for (var w = 1; w <= 3; w++) { var c2 = iz.hc(q0[0] + sl[0] * s * w * 0.08, q0[1] + sl[1] * s * w * 0.08); if (c2 >= 0 && iz.dist[c2] === 0) return w; } return 9; }; var a1 = dz(1), a2 = dz(-1); ps += a1 < a2 ? 1 : a2 < a1 ? -1 : 0; } yan = bo < 0.35 && Math.abs(ps) < 3 ? 0 : ps > 0 ? 1 : ps < 0 ? -1 : yan; }
      if (sabit && u.ust && kaydir[u.c]) { var dg = dirOf(u.ust.p, u.p); if (dg[0] * dr[0] + dg[1] * dr[1] > 0.9 && L.every(function (no) { return kaydir[u.c][no] != null; })) { kaydir[c] = {}; L.forEach(function (no) { kaydir[c][no] = kaydir[u.c][no]; }); return; } }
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
    if (pr.prizDuzen === 'kisa' && !pl.zayif) return topolojiKisa(pl, Mi, pr);   // v200
    var anah = JSON.stringify([pl.pano, S.map(function (q) { return [q.t, q.x, q.y, q.r, q.l]; }), pl.buatlar || [], pl.gecis || null, pl.katH || '', Mi.W, Mi.H, (Mi.seg || []).length, Mi.imza || '', pr]);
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
    onb = [{ a: anah, v: out }].concat(onb).slice(0, 4); gizliYaz(Mi, '_dzTopo', onb);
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
    return { yollar: [], dug: [], yatay: l.yatay, baglanti: 0, uz: idx.map(function (i) { return l.uz[i] || 0; }), ek: l.ek, gecisler: l.gecisler, tavan: false, hucre: [], donus: 0, noktalar: [], parca: l.parca, proje: true };
  }


  // ---------------------------------------------------------------- 8) EN KISA GÜZERGÂH (v200)
  // Panodan (ya da kat geçişinden) her prize, cihaza ve anahtar buatına duvar kenarından en kısa yol. Kurallar:
  //  - hat duvarları izler, 90° döner; paralel linyeler eşit aralıklıdır ve kesişmez (MEGEP Elektrik Tesisat Projeleri 2.2.7); sıva altı hat yatay / düşey gider (EİTY md. 58 a.4)
  //  - duvar yalnız dik geçilir; geçiş bedeli (≈ 1 m hat) hattı gereksiz delik açmaktan alıkoyar; kapı boşluğundan geçmez, kasanın yanındaki duvardan geçer
  //  - banyo / duştan yalnız kendi sortisi için geçilir (EİTY md. 63 a.3); baca, şaft, asansör, merdiven, kolon ve bina dışı kapalıdır (EİTY md. 58 a.4)
  //  - demet sırası (v201, kullanıcı kuralı): önce biten linye duvardan en uzakta, en uzağa giden duvarın dibinde; biten linyenin sorti ucu devam edenlerin üstünden duvara iner
  //  - lamba: anahtarın buatından yayla (en kısa) bağlanır; anahtarsız lambaya hat doğrudan gider
  // Linyeler ortak bir güzergâh ağacını paylaşır, böylece ortak duvarda demet olurlar. Birkaç linye sırası denenir; kablosu en az, kesişmesi az olan seçilir.
  var KISA = { duvar: 4, orta: 3, bant2: 1.2, donus: 3, islak: 8, kapali: 60, derin: 0.12 };   // derin: panodan uzak yere eklenmenin küçük bedeli (gerilim düşümü)
  function kisaMaliyet(Mi, iz) {
    var onb = Mi._dzKisaM; if (onb && onb.iz === iz) return onb;
    var K = Kt(), OM = odaHarita(Mi), D = kapilar(Mi), N = iz.N, m = new Float32Array(N), sinif = new Uint8Array(N), islak = {}, kapali = {}, c, p;
    Object.keys(OM).forEach(function (k) { var ad = kucuk(OM[k].isim); if (/banyo|du[sş]\b|du[sş] /.test(ad + ' ')) islak[k] = 1; if (/baca|[sş]aft|asans/.test(ad)) kapali[k] = 1; });
    var ic = new Float32Array(N); duvIcCeza(Mi, iz, ic, 1);
    for (c = 0; c < N; c++) { var d = iz.dist[c]; m[c] = d === 0 || ic[c] ? KISA.duvar : d === 1 ? 1 : d === 2 ? KISA.bant2 : KISA.orta; sinif[c] = d === 0 || ic[c] ? 1 : 0; }
    // oda içindeki serbest duvar parçası (kiriş, eşya çizgisi) engel değildir
    var ac = new Float32Array(N).fill(9); icDuvarAc(Mi, iz, ac); for (c = 0; c < N; c++) if (ac[c] < 9) { m[c] = KISA.bant2; sinif[c] = 0; }
    // kapı: iki yüzü boyunca duvar bandı sürer; eşik (kanat boşluğu) duvar gibi sayılır
    D.forEach(function (d) {
      for (var s = d.g1 - 0.1; s <= d.g2 + 0.1; s += iz.res * 0.4) for (var o = -d.t / 2 - 0.16; o <= d.t / 2 + 0.16; o += iz.res * 0.4) {
        var q = iz.hc(d.ux * s + d.nx * (d.o + o), d.uy * s + d.ny * (d.o + o)); if (q < 0 || iz.dist[q] === 0) continue;
        if (Math.abs(o) <= d.t / 2 + 0.02) { if (s > d.g1 + 0.05 && s < d.g2 - 0.05) { m[q] = KISA.duvar * 1.5; sinif[q] = 1; } }
        else if (!sinif[q]) m[q] = 1;
      }
    });
    var odaVar = Object.keys(OM).length > 0;
    for (c = 0; c < N; c++) { p = iz.xy(c); var od = odaNo(Mi, p[0], p[1], 0);
      if (odaVar && od < 0 && iz.dist[c] > 0 && iz.dist[c] <= 3 && m[c] < KISA.duvar) { var es = D.some(function (k) { return Math.hypot(p[0] - k.x, p[1] - k.y) <= k.w / 2 + 0.3; }); if (!es) { m[c] = KISA.duvar; sinif[c] = 1; } }   // hiçbir odada olmayan, duvara bitişik hücre: duvarın içi
      if (od >= 0 && islak[od]) m[c] *= KISA.islak; if (od >= 0 && kapali[od]) m[c] += KISA.kapali; if (iz.engel && iz.engel[c]) m[c] += KISA.kapali; }
    (Mi._ozel || []).forEach(function (o) { if (o.tip !== 'kolon') return; for (var x = o.x1; x <= o.x2; x += iz.res * 0.5) for (var y = o.y1; y <= o.y2; y += iz.res * 0.5) { var q = iz.hc(x, y); if (q >= 0 && m[q] < KISA.kapali) m[q] += KISA.kapali; } });
    disCeza(Mi, iz, m);
    onb = { iz: iz, m: m, sinif: sinif }; gizliYaz(Mi, '_dzKisaM', onb); return onb;
  }
  // Ortak güzergâh ağacı. Hedefler sırayla eklenir; her hedef, kendi linyesinin o ana kadarki hattına en az EK kabloyla bağlanacağı yerden bağlanır
  // (ek kablo = yeni yol + ortak güzergâhta linyenin kendi hattına kadar geri dönüş). Tek hedefte bu, panodan en kısa yoldur. Ağaç hiç halka yapmaz.
  function kisaAgac(iz, M, c0, T, sira) {   // T: [{ no, h: hücre }], sira: linye numaraları; dönüş { agacH, ata, uc }
    var N = iz.N, nx = iz.nx, ata = new Int32Array(N).fill(-2), agacH = new Uint8Array(N), cocuk = {}, uc = T.map(function () { return -1; }), derin = {};
    ata[c0] = -1; agacH[c0] = 1; derin[c0] = 0; var hepsi = [c0];
    sira.forEach(function (no) {
      var kendi = {}, kalan = {}, nk = 0; kendi[c0] = 1;
      var kat = function (c) { while (c >= 0 && !kendi[c]) { kendi[c] = 1; c = ata[c]; } };
      T.forEach(function (h, i) { if (h.no !== no || h.h < 0) return; if (agacH[h.h]) { uc[i] = h.h; } (kalan[h.h] = kalan[h.h] || []).push(i); });
      nk = Object.keys(kalan).length;
      while (nk > 0) {
        // ortak ağaçtaki her hücrenin, bu linyenin hattına ağaç üzerinden uzaklığı
        var ek = {}, kuy = Object.keys(kendi).map(Number), b = 0; kuy.forEach(function (c) { ek[c] = 0; });
        while (b < kuy.length) { var c = kuy[b++], ko = (cocuk[c] || []).slice(); if (ata[c] >= 0) ko.push(ata[c]); ko.forEach(function (q) { if (ek[q] == null) { ek[q] = ek[c] + 1; kuy.push(q); } }); }
        var g = new Float64Array(N).fill(Infinity), on = new Int32Array(N).fill(-2), kap = new Uint8Array(N), hK = [], hV = [];
        var koy = function (k, v) { var i = hK.length; hK.push(k); hV.push(v); while (i > 0) { var u = (i - 1) >> 1; if (hK[u] <= hK[i]) break; var x = hK[u], y = hV[u]; hK[u] = hK[i]; hV[u] = hV[i]; hK[i] = x; hV[i] = y; i = u; } };
        var al = function () { var v = hV[0], k = hK.pop(), w = hV.pop(); if (hK.length) { hK[0] = k; hV[0] = w; var i = 0; for (;;) { var l = 2 * i + 1, r = l + 1, e = i; if (l < hK.length && hK[l] < hK[e]) e = l; if (r < hK.length && hK[r] < hK[e]) e = r; if (e === i) break; var x = hK[e], y = hV[e]; hK[e] = hK[i]; hV[e] = hV[i]; hK[i] = x; hV[i] = y; i = e; } } return v; };
        hepsi.forEach(function (c) { g[c] = (ek[c] || 0) * 0.95 + derin[c] * KISA.derin; on[c] = -1; koy(g[c], c); });
        var bul = -1;
        while (hK.length) {
          var c1 = al(); if (kap[c1]) continue; kap[c1] = 1; if (kalan[c1]) { bul = c1; break; }
          var i1 = c1 % nx, gel = on[c1] >= 0 ? c1 - on[c1] : ata[c1] >= 0 && !(cocuk[c1] || []).length ? c1 - ata[c1] : 0;
          [1, -1, nx, -nx].forEach(function (dv) {
            if ((dv === 1 && i1 === nx - 1) || (dv === -1 && i1 === 0)) return; var q = c1 + dv; if (q < 0 || q >= N || kap[q] || agacH[q]) return;
            var don = gel && gel !== dv ? (M.sinif[c1] ? 40 : KISA.donus) : !gel && M.sinif[c1] ? 40 : 0, y = g[c1] + (M.m[c1] + M.m[q]) / 2 + don;   // duvarın içinde dönülmez, dallanılmaz
            if (y < g[q] - 1e-9) { g[q] = y; on[q] = c1; koy(y, q); }
          });
        }
        if (bul < 0) break;
        var yol = [], x = bul; while (!agacH[x]) { yol.push(x); x = on[x]; }
        for (var k = yol.length - 1; k >= 0; k--) { var y1 = yol[k]; ata[y1] = x; (cocuk[x] = cocuk[x] || []).push(y1); derin[y1] = derin[x] + 1; agacH[y1] = 1; hepsi.push(y1); x = y1; }
        kalan[bul].forEach(function (i) { uc[i] = bul; }); delete kalan[bul]; nk--; kat(bul);
      }
    });
    return { agacH: agacH, ata: ata, uc: uc };
  }
  // düğümleri duvardan eşit uzaklığa (ofs) ve sortinin tam hizasına oturt; aynı doğrultudaki parçalar birlikte kayar, dik açı bozulmaz
  function dugumOtur(Mi, om, ofs, hiza) {
    var W = Kt().duvarlar(Mi), L = Object.keys(om.dug).map(function (k) { return om.dug[k]; });
    [1, 0].forEach(function (ek) {   // ek = 1: yatay parçalar (y ortak), 0: düşey parçalar (x ortak)
      var gor = {};
      L.forEach(function (d0) {
        if (gor[d0.c]) return; var gr = [], yig = [d0]; gor[d0.c] = 1;
        while (yig.length) { var d = yig.pop(); gr.push(d); (d.ust ? [d.ust] : []).concat(d.cocuk).forEach(function (n) { if (gor[n.c] || Math.abs(n.p0[ek] - d.p0[ek]) > 1e-6) return; gor[n.c] = 1; yig.push(n); }); }
        var v = d0.p0[ek], yeni = null;
        if (gr.some(function (d) { return d.c === 'k0'; })) return;   // pano hizası sabit
        if (gr.length === 1) { if (hiza[d0.c]) { var h = hiza[d0.c][ek]; if (Math.abs(h - v) <= 0.11) yeni = h; } }
        else {
          var lo = Infinity, hi = -Infinity; gr.forEach(function (d) { lo = Math.min(lo, d.p0[1 - ek]); hi = Math.max(hi, d.p0[1 - ek]); });
          var en = null; W.forEach(function (w) { if (Math.abs(ek ? w[1] - w[3] : w[0] - w[2]) > 1e-6) return; var wc = ek ? w[1] : w[0], a = Math.min(w[1 - ek], w[3 - ek]), b = Math.max(w[1 - ek], w[3 - ek]), ort = Math.min(hi, b) - Math.max(lo, a); if (ort < Math.min(0.15, (hi - lo) * 0.5)) return; var u = Math.abs(wc - v); if (u <= 0.16 && (!en || ort > en.ort + 0.05 || (Math.abs(ort - en.ort) <= 0.05 && u < en.u))) en = { u: u, wc: wc, ort: ort }; });
          if (en) yeni = en.wc + (v >= en.wc ? ofs : -ofs);
        }
        if (yeni != null) gr.forEach(function (d) { d.p[ek] = yeni; });
      });
    });
  }
  // duvar sembolünün önü oda değil, arkası odaysa yönü çevir (sembol tam duvar çizgisindeyken yaslama öbür yüzü seçebilir)
  function yonDuzelt(Mi, q) {
    if (!q || q.r == null) return; Kt().odalar(Mi); var a = q.r * Math.PI / 180, n = [Math.cos(a), Math.sin(a)], bak = function (sg) { for (var t = 0.1; t <= 0.45; t += 0.05) if (odaNo(Mi, q.x + n[0] * t * sg, q.y + n[1] * t * sg, 0) >= 0) return t; return 9; };
    var o = bak(1), g = bak(-1); if (o <= 0.2 || g >= 9 || g >= o) return;
    q.r = Math.round(((q.r + 180) % 360) * 10) / 10;
  }
  // aydınlatma: hangi lamba hangi buattan / anahtardan beslenir. Odada birden çok anahtar varsa en yakını; yoksa (banyo, WC gibi) odanın kapısının dışındaki anahtar
  function anahtarDagit(pl, Mi) {
    var K = Kt(), S = pl.semboller || [], O = K.odalar(Mi), OM = odaHarita(Mi), D = kapilar(Mi), odaAnah = {}, A = [], lam = {}, eksik = [];
    O.forEach(function (o) { odaAnah[o.anahtar] = o.i; });
    (pl.buatlar || []).forEach(function (b) { A.push({ id: b.id, x: b.x, y: b.y, r: b.r, oda: b.balkon ? -2 : odaAnah[b.oda] == null ? -1 : odaAnah[b.oda], balkon: b.balkon ? b.lamba : null, lam: [], sem: [] }); });
    S.forEach(function (q, i) { if (!K.TUR[q.t] || K.TUR[q.t].g !== 'anahtar') return; var a = q.buat && A.filter(function (b) { return b.id === q.buat; })[0]; if (a) { a.sem.push(i); return; } A.push({ id: 's' + i, x: q.x, y: q.y, r: q.r, oda: sortiOda(Mi, q), lam: [], sem: [i], serbest: true }); });
    var gr = {}; S.forEach(function (q, i) { if (!K.TUR[q.t] || K.TUR[q.t].g !== 'isik') return; var bb = A.filter(function (a) { return a.balkon && Math.hypot(a.balkon[0] - q.x, a.balkon[1] - q.y) < 0.05; })[0]; if (bb) { bb.lam.push(i); lam[i] = bb; return; } var o = sortiOda(Mi, q); (gr[o] = gr[o] || []).push(i); });
    var yakin = function (L, q) { return L.slice().sort(function (a, b) { return Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y); })[0]; };
    var bekle = [];
    Object.keys(gr).forEach(function (k) { if (!A.some(function (a) { return a.oda === +k && +k >= 0; })) bekle.push(+k); });
    // anahtarı içeride olmayan oda: kapısına en yakın (≤ 1,5 m) dışarıdaki anahtar; o oda kendi anahtarsız kalmayacaksa
    bekle.forEach(function (k) {
      if (k < 0 || !OM[k] || !anahtarDisi(OM[k].isim)) return; var en = null;   // v202: anahtar odanın içinde olmalı; dışarıdaki anahtar yalnız banyo / tuvalet için
      D.forEach(function (d) { if (d.oda.indexOf(k) < 0) return; var ob = d.oda[0] === k ? d.oda[1] : d.oda[0]; A.forEach(function (a) { if (!a.serbest || a.oda !== ob || a.kom != null) return; var u = Math.hypot(a.x - d.x, a.y - d.y); if (u > 1.5) return; if (gr[ob] && A.filter(function (b) { return b.oda === ob && b.kom == null; }).length < 2) return; if (!en || u < en.u) en = { u: u, a: a }; }); });
      if (en) en.a.kom = k;
    });
    Object.keys(gr).forEach(function (k) { var L = A.filter(function (a) { return +k >= 0 && !a.balkon && (a.kom != null ? a.kom === +k : a.oda === +k); }); if (!L.length) { if (+k >= 0) eksik.push(+k); return; }
      gr[k].forEach(function (i) { var a = yakin(L, S[i]); a.lam.push(i); lam[i] = a; }); });
    return { A: A, lam: lam, eksik: eksik.map(function (k) { return OM[k]; }).filter(Boolean) };
  }
  // v202: anahtar yerleri kurala göre (kullanıcı kuralı; MEGEP 2.2.2): odanın içinde, kapının açıldığı tarafın tersinde (kilit tarafı); banyo ve tuvalette dışarıda.
  // Kurala uyan anahtar yerinde kalır. Menteşe tarafındaki ya da yanlış odadaki anahtar taşınır (türü korunur), eksik olan eklenir. Kapı kanadı çizimde
  // yoksa açılma yönü bilinmez: doğru odadaki anahtara dokunulmaz, eklenenler 'tahmin' listesinde bildirilir.
  function anahtarKural(pl, Mi) {
    var K = Kt(), S = pl.semboller, OM = odaHarita(Mi), D = kapilar(Mi), rap = { eklenen: [], tasinan: [], tahmin: [], ters: [] }, kul = {};
    var Y = buatYerlestir({ semboller: S.filter(function (q) { return K.TUR[q.t] && K.TUR[q.t].g === 'isik'; }), profil: pl.profil, pano: pl.pano }, Mi), odaAnah = {}; Object.keys(OM).forEach(function (k) { odaAnah[OM[k].anahtar] = +k; });
    var A = []; S.forEach(function (q, i) { if (K.TUR[q.t] && K.TUR[q.t].g === 'anahtar' && !q.buat) A.push({ q: q, i: i, oda: sortiOda(Mi, q) }); });
    var B = Y.buatlar.filter(function (b) { return !(pl.buatlar || []).some(function (e) { return e.id === b.id || (e.oda === b.oda && !e.balkon && !b.balkon); }); }).map(function (b) {
      var d = b.kapi && !b.balkon ? D.filter(function (k) { return Math.hypot(k.x - b.kapi.x, k.y - b.kapi.y) < 0.02; })[0] : null, oi = odaAnah[b.oda];
      return { b: b, d: d, yer: b.balkon ? oi : b.disarida && d ? (d.oda[0] === oi ? d.oda[1] : d.oda[0]) : oi, kon: Y.anahtarlar.filter(function (a) { return a.buat === b.id; })[0] }; });
    // anahtarın kapıya göre yeri: { u: en yakın kapı ucuna uzaklık, kilit: kilit tarafında mı }
    var yer = function (a, d) { var vx = a.q.x, vy = a.q.y, s = vx * d.ux + vy * d.uy, orta = (d.g1 + d.g2) / 2, kSag = d.menteseUc === 1, u = Math.min(Math.hypot(vx - d.E1[0], vy - d.E1[1]), Math.hypot(vx - d.E2[0], vy - d.E2[1])); return { u: u, kilit: kSag ? s > orta : s < orta }; };
    var bitti = function (x, a) { x.a = a; kul[a.i] = 1; };
    var bos = function (kosul) { return A.filter(function (a) { return !kul[a.i] && kosul(a); }); }, enY = function (L, x) { return L.sort(function (p, q) { return Math.hypot(p.q.x - x.b.x, p.q.y - x.b.y) - Math.hypot(q.q.x - x.b.x, q.q.y - x.b.y); })[0]; };
    B.forEach(function (x) { var c = enY(bos(function (a) { if (a.oda !== x.yer) return false; if (Math.hypot(a.q.x - x.b.x, a.q.y - x.b.y) < 0.4) return true; if (!x.d || x.b.balkon) return x.b.balkon && Math.hypot(a.q.x - x.b.lamba[0], a.q.y - x.b.lamba[1]) < 3; var y = yer(a, x.d); return y.kilit && y.u <= 1.2; }), x); if (c) bitti(x, c); });
    var tasi = function (x, a) { a.q.x = x.kon.x; a.q.y = x.kon.y; a.q.r = x.kon.r; a.q.buat = x.b.id; (pl.buatlar = pl.buatlar || []).push(x.b); rap.tasinan.push(x.b.odaAd); bitti(x, a); };
    B.forEach(function (x) { if (x.a || !x.d) return; var c = enY(bos(function (a) { return a.oda === x.yer && yer(a, x.d).u <= 1.2; }), x); if (!c) return; if (x.d.kaynak === 'kanat' && !x.b.mentese) tasi(x, c); else { bitti(x, c); rap.tahmin.push(x.b.odaAd); } });
    B.forEach(function (x) { if (x.a || !x.d) return; var ob = x.d.oda[0] === x.yer ? x.d.oda[1] : x.d.oda[0], c = enY(bos(function (a) { return a.oda === ob && yer(a, x.d).u <= 1.2; }), x); if (c) { tasi(x, c); if (x.d.kaynak !== 'kanat') rap.tahmin.push(x.b.odaAd); } });
    // odanın başka kapısının yanındaki anahtar: o kapının kilit tarafında olmalı; menteşe tarafındaysa oraya taşınır
    var duzelt = function (a, ad) {
      var d = D.filter(function (k) { return k.kaynak === 'kanat' && k.oda.indexOf(a.oda) >= 0 && yer(a, k).u <= 0.8; }).sort(function (p, q) { return yer(a, p).u - yer(a, q).u; })[0]; if (!d || yer(a, d).kilit) return;
      var k = kilitNoktasi(d, d.oda[0] === a.oda ? 1 : -1, profil(pl)), ra = k.r * Math.PI / 180;
      if (odaNo(Mi, k.buat[0] + Math.cos(ra) * 0.12, k.buat[1] + Math.sin(ra) * 0.12, 1) !== a.oda || !K.enYakinDuvar(Mi, k.buat[0], k.buat[1], 0.08)) { rap.ters.push(ad); return; }
      a.q.x = r3(k.buat[0]); a.q.y = r3(k.buat[1]); a.q.r = Math.round(k.r * 10) / 10; rap.tasinan.push(ad); };
    B.forEach(function (x) { if (x.a) return; var c = enY(bos(function (a) { return a.oda === x.yer; }), x); if (c && !x.b.balkon) { bitti(x, c); duzelt(c, x.b.odaAd); return; } if (!x.kon) return; (pl.buatlar = pl.buatlar || []).push(x.b); S.push(x.kon); rap.eklenen.push(x.b.balkon ? x.b.odaAd + ' (balkon)' : x.b.odaAd); if (x.d && x.d.kaynak !== 'kanat') rap.tahmin.push(x.b.odaAd); if (x.b.mentese) rap.ters.push(x.b.odaAd); });
    // artan anahtarlar (vaviyen gibi ikinci anahtar) da aynı kurala uyar
    bos(function () { return true; }).forEach(function (a) { if (OM[a.oda]) duzelt(a, OM[a.oda].isim); });
    return rap;
  }
  // linye numaraları lambadan anahtara. ekle: anahtar yerleri önce kurala göre tamamlanır; dönüş anahtarKural raporu
  function anahtarTamamla(pl, Mi, ekle) {
    var S = pl.semboller, rap = ekle ? anahtarKural(pl, Mi) : null, d = anahtarDagit(pl, Mi);
    d.A.forEach(function (a) { if (!a.lam.length) return; var l = S[a.lam[0]].l; a.sem.forEach(function (i) { if (l != null) S[i].l = l; }); });
    return rap;
  }
  // hedef hücresi: duvar sembolünün önü (duvardan holBant); önü duvar içi / kapalıysa arkası. h: { x, y, r } → h.h (hücre), h.nb (duvardan odaya birim vektör)
  function hedefHucre(iz, M, T, pr) {
    T.forEach(function (h) {
      if (h.r == null) { h.nb = null; h.h = iz.hc(h.x, h.y); return; }
      var a = h.r * Math.PI / 180, n = [Math.cos(a), Math.sin(a)], bul = function (sg) { for (var t0 = 0.03; t0 <= 0.45; t0 += 0.03) { var c9 = iz.hc(h.x + n[0] * t0 * sg, h.y + n[1] * t0 * sg); if (c9 >= 0 && iz.dist[c9] === 1 && !M.sinif[c9] && M.m[c9] < KISA.kapali) return c9; }   // önce duvara bitişik sıra (hattın yürüdüğü sıra)
        for (var t = pr.holBant; t <= 0.45; t += 0.05) { var c = iz.hc(h.x + n[0] * t * sg, h.y + n[1] * t * sg); if (c >= 0 && !M.sinif[c] && M.m[c] < KISA.kapali) return c; } return -1; };
      h.h = bul(1); if (h.h < 0) { h.h = bul(-1); if (h.h >= 0) n = [-n[0], -n[1]]; } if (h.h < 0) h.h = iz.hc(h.x, h.y); h.nb = n;
    });
  }
  // panonun arkasındaki duvardan geçilmez (pano gövdesi ve demet çıkışı); maliyetin panoya özel kopyası
  function panoMaliyet(Mi, iz, pano) {
    var M = kisaMaliyet(Mi, iz); if (!pano || pano.r == null) return M;
    var m = new Float32Array(M.m), a = pano.r * Math.PI / 180, n = [Math.cos(a), Math.sin(a)];
    for (var u = -0.45; u <= 0.45; u += iz.res * 0.4) for (var v = 0.02; v >= -0.4; v -= iz.res * 0.4) { var c = iz.hc(pano.x - n[1] * u + n[0] * v, pano.y + n[0] * u + n[1] * v); if (c >= 0 && M.sinif[c] && m[c] < KISA.kapali) m[c] += KISA.kapali; }
    return { iz: iz, m: m, sinif: M.sinif };
  }
  // panonun önündeki kök hücresi
  function panoKok(iz, pano, pr) { var a = pano.r != null ? pano.r * Math.PI / 180 : null; return iz.hc(pano.x + (a != null ? Math.cos(a) * pr.holBant : 0), pano.y + (a != null ? Math.sin(a) * pr.holBant : 0)); }
  // v200: linyelere bölme, güzergâh sırasıyla. Sortiler önce tek bir en kısa ağaca bağlanır, ağaç soldan sağa gezilir; ardışık sortiler en çok mx'lik
  // linyelere bölünür. Bölme yerleri toplam kablo en az olacak biçimde seçilir (dinamik programlama). Böylece bir linyenin sortileri aynı yönde kalır, linyeler kesişmez.
  function guzergahBol(pl, Mi, pr, T, mx, enAz) {   // T: [{ x, y, r, n: sorti, q: [semboller] }] → [[T...]] ya da null
    var iz = Kt().izgara(Mi), M = panoMaliyet(Mi, iz, pl.pano), c0 = panoKok(iz, pl.pano, pr); if (c0 < 0 || !T.length) return null;
    hedefHucre(iz, M, T, pr); T.forEach(function (h) { h.no = 1; });
    var A = kisaAgac(iz, M, c0, T, [1]), om = agacIndir(iz, A.agacH, A.ata, c0, A.uc, null); if (!om || A.uc.some(function (c) { return c < 0; })) return null;
    var at = {}, sira = []; T.forEach(function (h, i) { (at[A.uc[i]] = at[A.uc[i]] || []).push(h); });
    var a0 = pl.pano.r != null ? pl.pano.r * Math.PI / 180 : 0, gez = function (d, gelis) {
      var L = d.cocuk.map(function (x) { return { x: x, dr: dirOf(d.p, x.p) }; }); (at[d.c] || []).forEach(function (h) { L.push({ h: h, dr: h.nb ? [-h.nb[0], -h.nb[1]] : gelis }); });
      L.map(function (o) { o.ac = Math.atan2(gelis[0] * o.dr[1] - gelis[1] * o.dr[0], gelis[0] * o.dr[0] + gelis[1] * o.dr[1]); return o; }).sort(function (p, q) { return q.ac - p.ac; }).forEach(function (o) { if (o.h) sira.push(o.h); else gez(o.x, o.dr); });
    }; gez(om.kok, [Math.cos(a0), Math.sin(a0)]);
    var n = sira.length, top = sira.reduce(function (a, h) { return a + h.n; }, 0), hc = sira.map(function (h) { return A.uc[T.indexOf(h)]; });
    var bedel = function (i) {   // i'den başlayan dilimlerin bedeli (hücre): j → kökten ortak hat boyu
      var gor = {}, u = 0, s = 0, o = []; for (var j = i; j < n; j++) { s += sira[j].n; if (s > mx && j > i) break; var c = hc[j]; while (c >= 0 && !gor[c]) { gor[c] = 1; u++; c = A.ata[c]; } o[j] = u + (s <= 2 && top > 2 ? 40 : 0); if (s >= mx) break; } return o; };
    var B = []; for (var i = 0; i < n; i++) B.push(bedel(i));
    for (var k = Math.max(enAz || 1, Math.ceil(top / mx)); k <= n; k++) {   // en az linye sayısı; bölünmüyorsa bir fazlası
      var F = [], G = []; for (var a = 0; a <= k; a++) { F.push(new Array(n + 1).fill(Infinity)); G.push(new Array(n + 1).fill(-1)); } F[0][0] = 0;
      for (var a1 = 1; a1 <= k; a1++) for (var i1 = 0; i1 < n; i1++) { if (F[a1 - 1][i1] === Infinity) continue; for (var j1 = i1; j1 < n; j1++) { if (B[i1][j1] == null) break; var v = F[a1 - 1][i1] + B[i1][j1]; if (v < F[a1][j1 + 1] - 1e-9) { F[a1][j1 + 1] = v; G[a1][j1 + 1] = i1; } } }
      if (F[k][n] < Infinity) { var out = [], e = n; for (var a2 = k; a2 > 0; a2--) { out.unshift(sira.slice(G[a2][e], e)); e = G[a2][e]; } return out; }
    }
    return null;
  }
  function kisaLinye(pl, Mi, sec, pr) {
    var K = Kt(), S = pl.semboller || [], no = 0, g = function (q) { var T0 = K.TUR[q.t]; return T0 ? T0.g : ''; }, hd = function (q) { return { x: q.x, y: q.y, r: q.r, n: 1, q: [q] }; };
    var cz = S.filter(function (q) { return g(q) === 'cihaz'; }), p3 = S.filter(function (q) { return q.t === 'priz3'; }), pz = S.filter(function (q) { return g(q) === 'priz' && q.t !== 'priz3'; });
    var Dg = anahtarDagit(pl, Mi), I = []; Dg.A.forEach(function (a) { if (a.lam.length) I.push({ x: a.x, y: a.y, r: a.r, n: a.lam.length, q: a.lam.concat(a.sem).map(function (i) { return S[i]; }) }); });
    S.forEach(function (q, i) { if (g(q) === 'isik' && !Dg.lam[i]) I.push(hd(q)); });
    if (I.some(function (h) { return h.n > 9; })) return null;
    var GR = []; if (cz.length) { var c1 = guzergahBol(pl, Mi, pr, cz.map(hd), 1); if (!c1) return null; GR.push(c1); }
    if (p3.length) { var c2 = guzergahBol(pl, Mi, pr, p3.map(hd), 4); if (!c2) return null; GR.push(c2); }
    if (pz.length) { var c3 = guzergahBol(pl, Mi, pr, pz.map(hd), 7); if (!c3) return null; GR.push(c3); }
    if (I.length) { var c4 = guzergahBol(pl, Mi, pr, I, 9, Math.min((sec && sec.aydEnAz) || 1, I.length)); if (!c4) return null; GR.push(c4); }
    GR.forEach(function (G) { G.forEach(function (L) { no++; L.forEach(function (h) { h.q.forEach(function (q) { q.l = no; }); }); }); });
    // lambası olmayan anahtar: aynı odadaki, yoksa en yakın aydınlatma linyesi
    S.forEach(function (q) { if (g(q) !== 'anahtar') return; if (I.some(function (h) { return h.q.indexOf(q) >= 0; })) return; var o = sortiOda(Mi, q), en = null; S.forEach(function (w) { if (g(w) !== 'isik') return; var u = Math.hypot(w.x - q.x, w.y - q.y) + (sortiOda(Mi, w) === o ? 0 : 100); if (!en || u < en.u) en = { u: u, l: w.l }; }); q.l = en ? en.l : ++no; });
    // v202: aydınlatma linyeleri başka hatları kesiyorsa bir buatı öbür aydınlatma linyesine almak denenir (en çok 8 deneme); kesişme azalırsa kalır, kablo en çok %8 uzayabilir
    if (c4 && c4.length > 1 && I.length <= 12) {
      var olc = function () { var T1 = topolojiKisa(pl, Mi, pr); return { k: T1.kesisme, u: Object.keys(T1.linye).reduce(function (t, n1) { return t + T1.linye[n1].yatay; }, 0) }; }, en0 = olc(), u0 = en0.u, den = 0;
      var koyL = function (h, l) { h.q.forEach(function (q) { q.l = l; }); }, say = function (l) { return I.reduce(function (t, h) { return t + (h.q[0].l === l ? h.n : 0); }, 0); };
      I.forEach(function (h) { var l0 = h.q[0].l; if (say(l0) <= h.n) return;
        c4.map(function (G) { return G[0].q[0].l; }).forEach(function (l1) { if (!en0.k || den >= 8 || l1 === h.q[0].l || say(l1) + h.n > 9 || say(h.q[0].l) <= h.n) return; var on = h.q[0].l; den++; koyL(h, l1); var v1 = olc(); if (v1.k < en0.k && v1.u <= u0 * 1.08) en0 = v1; else koyL(h, on); }); });
    }
    return no;
  }
  function topolojiKisa(pl, Mi, pr) {
    var K = Kt(), S = pl.semboller || [];
    var anah = 'k' + JSON.stringify([pl.pano, S.map(function (q) { return [q.t, q.x, q.y, q.r, q.l, q.buat]; }), pl.buatlar || [], pl.gecis || null, pl.katH || '', Mi.W, Mi.H, (Mi.seg || []).length, Mi.imza || '', pr]);
    var onb = Mi._dzTopo || []; for (var oi = 0; oi < onb.length; oi++) if (onb[oi].a === anah) return onb[oi].v;
    var iz = K.izgara(Mi), bl = K.bolgeler(Mi); K.odalar(Mi);
    var M = panoMaliyet(Mi, iz, pl.pano), out = { linye: {}, omurga: [], uyari: [], kesisme: 0, kacinilmaz: 0 }, yaySay = 0;
    var L = function (no) { return out.linye[no] = out.linye[no] || { parca: [], yatay: 0, uz: {}, ek: 0, gecisler: [] }; };
    var seg = function (no, a, b, tur) { var u = Math.hypot(a[0] - b[0], a[1] - b[1]); if (u < 1e-6) return 0; L(no).parca.push({ t: 'L', p: [a, b], tur: tur || '' }); return u; };
    var pBol = pl.pano && bl.length ? K.bolgeBul(Mi, pl.pano.x, pl.pano.y) : -1;
    var Dg = anahtarDagit(pl, Mi), H = {};   // bölge → hedefler { no, x, y, nb, sem: [i], lam: [i] }
    var hedef = function (no, x, y, r, sem, lam) { if (typeof no !== 'number') return; var b = bl.length ? K.bolgeBul(Mi, x, y) : -1; (H[b] = H[b] || []).push({ no: no, x: x, y: y, r: r, sem: sem, lam: lam || [] }); };
    S.forEach(function (q, i) { var T0 = K.TUR[q.t]; if (typeof q.l !== 'number' || !T0 || T0.g === 'zayif' || T0.g === 'anahtar') return; if (T0.g === 'isik') { if (!Dg.lam[i]) hedef(q.l, q.x, q.y, q.t === 'aplik' ? q.r : null, [i]); return; } hedef(q.l, q.x, q.y, q.r, [i]); });
    Dg.A.forEach(function (a) { var g = {}; a.lam.forEach(function (i) { if (typeof S[i].l === 'number') (g[S[i].l] = g[S[i].l] || []).push(i); }); if (!Object.keys(g).length) a.sem.forEach(function (i) { if (typeof S[i].l === 'number') g[S[i].l] = []; }); Object.keys(g).forEach(function (no) { hedef(+no, a.x, a.y, a.r, a.sem, g[no]); }); });
    Object.keys(H).forEach(function (bk) {
      if (!pl.pano) return; var bi = +bk, T = H[bk], kok, ekUz = 0, gec = null, k0 = null;
      if (bi === pBol || bi < 0 || !bl.length) { var pa = pl.pano.r != null ? pl.pano.r * Math.PI / 180 : null; kok = pa != null ? [pl.pano.x + Math.cos(pa) * pr.holBant, pl.pano.y + Math.sin(pa) * pr.holBant] : [pl.pano.x, pl.pano.y]; }
      else { gec = K.gecisNoktasi(pl, Mi, bi); if (!gec) return; kok = [gec.x, gec.y]; ekUz = gec.ek; }
      var c0 = iz.hc(kok[0], kok[1]); if (c0 < 0) return; var c0p = iz.xy(c0);
      if (!gec) { if (pl.pano.r != null) { var pn = [Math.cos(pl.pano.r * Math.PI / 180), Math.sin(pl.pano.r * Math.PI / 180)], dd = (c0p[0] - pl.pano.x) * pn[0] + (c0p[1] - pl.pano.y) * pn[1]; k0 = [c0p[0] - pn[0] * dd, c0p[1] - pn[1] * dd]; } }
      hedefHucre(iz, M, T, pr);
      var nolar = []; T.forEach(function (h) { if (nolar.indexOf(h.no) < 0) nolar.push(h.no); });
      var olc = function (no) { return T.filter(function (h) { return h.no === no; }).length; }, uzak = function (no) { return Math.max.apply(null, T.filter(function (h) { return h.no === no; }).map(function (h) { return Math.abs(h.x - kok[0]) + Math.abs(h.y - kok[1]); })); };
      var siralar = [nolar.slice().sort(function (a, b) { return a - b; })];
      if (nolar.length > 1 && T.length <= 80) siralar.push(nolar.slice().sort(function (a, b) { return olc(b) - olc(a) || a - b; }), nolar.slice().sort(function (a, b) { return uzak(b) - uzak(a) || a - b; }), nolar.slice().sort(function (a, b) { return uzak(a) - uzak(b) || a - b; }));
      var kur = function (sira) {
        var A = kisaAgac(iz, M, c0, T, sira), om = agacIndir(iz, A.agacH, A.ata, c0, A.uc, k0), hiza = {}, lc = {}, cy = {}; if (!om) return null;
        Object.keys(om.dug).forEach(function (k) { om.dug[k].p0 = om.dug[k].p; om.dug[k].p = om.dug[k].p.slice(); });
        // uçta duvara dik kısa parça (≤ 1 hücre): sorti bağlantısı zaten duvara dik iner, parça kaldırılır
        T.forEach(function (h, i) { var d = om.dug[A.uc[i]], u = d && d.ust; if (!u || !h.nb || d.cocuk.length || u.c === 'k0' || u.c === c0) return; var v = [d.p[0] - u.p[0], d.p[1] - u.p[1]]; if (Math.hypot(v[0], v[1]) > iz.res * 1.6 || Math.abs(v[0] * h.nb[1] - v[1] * h.nb[0]) > 0.01) return;
          A.uc.forEach(function (c, j) { if (c === d.c) A.uc[j] = u.c; }); u.cocuk.splice(u.cocuk.indexOf(d), 1); delete om.dug[d.c]; });
        T.forEach(function (h, i) { var c = A.uc[i]; if (c < 0) return; if (!hiza[c]) hiza[c] = [h.x, h.y]; (lc[h.no] = lc[h.no] || []).push(c); if (h.nb) cy[c] = h.nb; });   // v201 (kullanıcı kuralı): önce biten linye demette duvardan en uzakta, en uzağa giden duvarın dibinde
        dugumOtur(Mi, om, pr.holBant, hiza);
        if (om.dug.k0) { var kc = om.dug[c0]; if (Math.abs(om.dug.k0.p0[0] - kc.p0[0]) < 1e-6) om.dug.k0.p[0] = kc.p[0]; else om.dug.k0.p[1] = kc.p[1]; }
        // panonun iki yanına giden linye panodan iki kolla çıkar (demetin üstünden geçmesin): kol numarası no + k/100
        var ucV = {}; A.uc.forEach(function (c) { ucV[c] = 1; }); var ayr = om.dug[c0]; while (ayr.cocuk.length === 1 && !ucV[ayr.c]) ayr = ayr.cocuk[0];   // ilk çatal
        var ilkCocuk = function (c) { var d = om.dug[c], a = null; while (d && d.ust && d.c !== ayr.c) { a = d; d = d.ust; } return a ? a.c : 'k'; }, lk = {};
        Object.keys(lc).forEach(function (no) { var g = {}, say = 0; lc[no].forEach(function (c) { var y = ilkCocuk(c); if (!g[y]) g[y] = +no + (say++) / 100; (lk[g[y]] = lk[g[y]] || []).push(c); }); });
        var dm = demetCiz(Mi, om, lk, pr, cy, true), top = 0, bir = { cizgi: {}, uzun: {}, kacinilmaz: dm.kacinilmaz }; Object.keys(dm.uzun).forEach(function (k) { var no = Math.floor(+k + 1e-6); top += dm.uzun[k]; bir.uzun[no] = (bir.uzun[no] || 0) + dm.uzun[k]; bir.cizgi[no] = (bir.cizgi[no] || []).concat(dm.cizgi[k]); });
        dm = bir; var kes = kesismeTam(dm.cizgi);
        return { A: A, om: om, dm: dm, kes: kes, puan: top + kes * 0.6 };
      };
      var B0 = null; siralar.forEach(function (sr) { var b = kur(sr); if (b && (!B0 || b.puan < B0.puan - 1e-6)) B0 = b; }); if (!B0) return;
      var A = B0.A, om = B0.om, dm = B0.dm, dUz = {};
      T.forEach(function (h, i) { if (A.uc[i] < 0) out.uyari.push('L' + h.no + ': bir sortiye yol bulunamadı'); });
      var gz = function (d, u0) { dUz[d.c] = u0; d.cocuk.forEach(function (x) { gz(x, u0 + Math.hypot(x.p[0] - d.p[0], x.p[1] - d.p[1])); }); }; gz(om.kok, 0);
      out.omurga.push({ bolge: bi, kok: kok, dug: Object.keys(om.dug).length });
      Object.keys(dm.cizgi).forEach(function (no) { var Lr = L(+no); dm.cizgi[no].forEach(function (g) { seg(+no, g[0], g[1], 'demet'); }); Lr.yatay += dm.uzun[no]; Lr.ek = Math.max(Lr.ek, ekUz); if (gec) Lr.gecisler.push({ x: gec.x, y: gec.y, bolge: bi, ad: gec.panoBolge.ad, dusey: gec.dusey, yatay: gec.yatay, elle: gec.elle, izx: gec.x - gec.bolge.x1 + gec.panoBolge.x1, izy: gec.y - gec.bolge.y1 + gec.panoBolge.y1 }); });
      T.forEach(function (h, i) {
        var c = A.uc[i], no = h.no, Lr = L(no); if (c < 0) return;
        var d = om.dug[c], P = hatNoktasi(dm.cizgi[no], [h.x, h.y], h.nb) || d.p, top = dUz[c] || 0;
        if (h.nb) { var ic = (h.x - P[0]) * h.nb[0] + (h.y - P[1]) * h.nb[1], W = [h.x - h.nb[0] * ic, h.y - h.nb[1] * ic]; var e = seg(no, P, W, 'sorti') + seg(no, W, [h.x, h.y], 'sorti'); Lr.yatay += e; top += e; }
        else { var W2 = [h.x, P[1]], e2 = seg(no, P, W2, 'sorti') + seg(no, W2, [h.x, h.y], 'sorti'); Lr.yatay += e2; top += e2; }
        h.sem.forEach(function (j) { Lr.uz[j] = top; });
        var son = [h.x, h.y], kalan = h.lam.slice(), t2 = top;
        while (kalan.length) { kalan.sort(function (a, b) { return Math.hypot(S[a].x - son[0], S[a].y - son[1]) - Math.hypot(S[b].x - son[0], S[b].y - son[1]); }); var j = kalan.shift(), y = yayParca(iz, son, [S[j].x, S[j].y], pr.yayAci, yaySay++); if (y) { Lr.parca.push(y); Lr.yatay += y.uz; t2 += y.uz; } Lr.uz[j] = t2; son = [S[j].x, S[j].y]; }
      });
      out.kesisme += B0.kes; out.kacinilmaz += dm.kacinilmaz;
    });
    if (out.kesisme) out.uyari.push(out.kesisme + ' yerde linyeler kesişiyor: panonun ya da sortilerin yerini değiştirmek kesişmeyi kaldırabilir');
    onb = [{ a: anah, v: out }].concat(onb).slice(0, 4); gizliYaz(Mi, '_dzTopo', onb);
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
  function odaLinye(pl, Mi, sec) {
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
  var api = { _duvIcCeza: duvIcCeza, PROFIL: PROFIL, profil: profil, islakMi: islakMi, odaNo: odaNo, kapilar: kapilar, kapiGrafi: kapiGrafi, holBul: holBul, girisKapisi: girisKapisi,
    panoOner: panoOner, anaKapilar: anaKapilar, buatYerlestir: buatYerlestir, buatUygula: buatUygula,
    disMi: disMi, sortiOda: sortiOda, odaLinye: odaLinye, topoloji: topoloji, anahtarDagit: anahtarDagit, anahtarTamamla: anahtarTamamla, anahtarKural: anahtarKural, anahtarDisi: anahtarDisi, yonDuzelt: yonDuzelt, linyeRotasi: linyeRotasi, kesismeSay: kesismeSay, kesismeTam: kesismeTam, duvaraOtur: duvaraOtur, yayParca: yayParca, CIZIM: CIZIM, cizimProfil: cizimProfil };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanDuzen = api;
})(typeof window !== 'undefined' ? window : this);
