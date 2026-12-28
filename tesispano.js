/* Pano ön görünüşleri (v223): tesis.js sonucundan pano ölçüsü, iç yerleşim ve A3 paftalar. DOM'suz.
   Cihaz gövdeleri yaygın ürün ölçüleridir (mm); seçilen ürünün kataloğuyla kesinleşir. */
(function (root) {
  'use strict';
  var nd = typeof require === 'function' && typeof module !== 'undefined';
  var OP = nd ? require('./ogpafta.js') : root.TuelsanOGPafta, TS = nd ? require('./tesis.js') : root.TuelsanTesis, EK = TS.EK, I = OP.ic, Cz = I.Cz, f = TS.f, fy = TS.fy;
  var HT = 'SEMA_HAT', SY = 'SEMA_SEMBOL', KO = 'SEMA_KORUMA', ET = 'SEMA_ETIKET', CR = 'SEMA_CERCEVE';
  // kompakt / açık tip şalter gövdesi [en çok A, 3 kutup en, 4 kutup en, boy]
  var GOV = [[160, 90, 120, 130], [250, 105, 140, 161], [630, 140, 185, 255], [1600, 210, 280, 330], [4000, 440, 560, 440]], KON = [[18, 45, 80], [38, 55, 85], [65, 70, 115], [95, 85, 125], [150, 120, 170], [265, 150, 200], [1e9, 200, 260]], SUR = [[4, 80, 200], [11, 140, 260], [22, 180, 330], [45, 250, 480], [90, 310, 700], [1e9, 420, 950]];
  function sec(T, v) { for (var i = 0; i < T.length; i++) if (v <= T[i][0]) return T[i]; return T[T.length - 1]; }
  function govde(In, k4) { var g = sec(GOV, In); return [k4 ? g[2] : g[1], g[3]]; }
  // bir çıkışın pano içindeki parçaları: {w, h, P: [[ad, en, boy, tür]]} (P yukarıdan aşağı)
  function parca(d) {
    var r = d.kr, q = d.q, k = q.kod || '', P = [];
    if (r.cih === 'MCB') { var m = d.fz === 1 ? 2 : d.tip === 'motor' ? 3 : 4, rk = r.kak ? (d.fz === 1 ? 2 : 4) : 0; return { sira: 'mod', w: (m + rk) * 18, h: 90, P: [[k, m * 18, 90, 'mcb', TS.krYazi(r)]].concat(rk ? [['KAK', rk * 18, 90, 'kak', r.kak + ' mA']] : []), yan: 1 }; }
    if (r.cih === 'MKS') P.push([k, 45, 100, 'mks', fy(r.b) + ' A']); else { var g = govde(r.In, d.tip !== 'motor'); P.push([k, g[0], g[1], 'tms', f(r.In) + ' A']); }
    if (r.kak) P.push(['KAK', 72, 90, 'kak', r.kak + ' mA']);
    if (d.tip === 'motor') { if (r.yol === 'sur' || r.yol === 'yum') { var s = sec(SUR, d.Pg); P.push([r.yol === 'sur' ? 'Sürücü' : 'Yumuşak y.', s[1], s[2], 'sur', fy(d.Pg) + ' kW']); } else { var c = sec(KON, r.yol === 'yd' ? d.Ib * 0.58 : d.Ib), n = r.yol === 'yd' ? 3 : 1; P.push([n > 1 ? 'Y-Δ' : 'K', c[1] * n, c[2], 'kon', '', n]); if (r.cih !== 'MKS') P.push(['T', Math.max(45, c[1]), 70, 'ter', '']); } }
    return { sira: d.tip === 'motor' ? 'motor' : 'tms', w: Math.max.apply(null, P.map(function (x) { return x[1]; })), h: P.reduce(function (a, x) { return a + x[2] + 25; }, -25), P: P };
  }
  function olc(R, id) {   // pano ölçüsü ve yerleşimi
    var d = R.d[id], r = d.kr, ana = id === 'adp', S = { gir: [], tms: [], motor: [], mod: [] }, buyuk = r.In >= 160, gir = [], g;
    if (ana) { g = govde(r.In, true); gir.push({ w: g[0], h: g[1], P: [['Ana şalter', g[0], g[1], r.cih === 'ACB' ? 'acb' : 'tms', f(r.In) + ' A']] }); } else if (buyuk) { g = govde(TS.kademeUst(r.In - 1), true); gir.push({ w: g[0], h: g[1], P: [['YA', g[0], g[1], 'tms', f(TS.kademeUst(r.In - 1)) + ' A']] }); } else gir.push({ w: 90, h: 90, P: [['YA', 90, 90, 'mcb', f(TS.kademeUst(r.In - 1)) + ' A']] });
    if (d.q.jen && R.jen && R.jen.tr[id]) { g = govde(R.jen.tr[id], true); gir.push({ w: g[0] * 1.5, h: g[1] + 40, P: [['ATS', g[0] * 1.5, g[1] + 40, 'ats', f(R.jen.tr[id]) + ' A']] }); }
    if (d.spd) gir.push({ w: 72 + (d.spd.ayri ? 81 : 0), h: 90, yan: 1, P: [['PRF', 72, 90, 'prf', d.spd.tip]].concat(d.spd.ayri ? [['F', 81, 90, 'kak', d.spd.sig + ' A']] : []) }); S.gir = gir;
    d.c.forEach(function (c) { var x = parca(R.d[c]); x.id = c; S[x.sira].push(x); });
    var top = d.c.length, EN = [400, 500, 600, 800], kur = function (W, Hic) {   // satırlara, satırları gözlere yerleştir
      var ic = W - 120, sat = [], goz = []; ['gir', 'tms', 'motor', 'mod'].forEach(function (k) { var s = null; S[k].forEach(function (x) { if (!s || s.w + x.w + 12 > ic) { s = { w: -12, h: 0, L: [], k: k }; sat.push(s); } s.w += x.w + 12; s.h = Math.max(s.h, x.h); s.L.push(x); }); if (s && k === 'mod') { var bos = Math.max(2, Math.ceil(top * 0.2)); while (bos-- > 0 && s.w + 30 <= ic) { s.w += 30; s.L.push({ w: 18, h: 90, bos: 1, P: [['', 18, 90, 'bos', '']] }); } } });
      if (sat.some(function (s) { return s.w > ic; })) return null; var y = 0, G = []; sat.forEach(function (s) { var h = s.h + 70; if (y + h > Hic && G.length) { goz.push(G); G = []; y = 0; } G.push(s); s.y = y; y += h; }); if (G.length) goz.push(G); return { goz: goz, en: Math.max.apply(null, goz.map(function (g) { return g.reduce(function (a, s) { return a + s.h + 70; }, 0); })) };
    }, klem = 150, bar = buyuk ? 160 : 60, W, o = null, i, dik = r.In > 250;
    if (!dik) for (i = 0; i < EN.length && !o; i++) { var k1 = kur(EN[i], 1e9); if (!k1) continue; var Hg = k1.en + klem + bar + 60, H1 = EK.ust([500, 600, 800, 1000, 1200], Hg); if (H1 && H1 <= 2 * EN[i]) o = { W: EN[i], H: H1, D: buyuk ? 250 : 200, K: k1, tip: 'Sıva üstü duvar tipi' }; }
    if (!o) { var EB = null, YD = [600, 800, 1000]; YD.forEach(function (w) { var k2 = kur(w, 2000 - 100 - klem - bar - 80); if (!k2) return; var t = k2.goz.length * w; if (!EB || t < EB.t) EB = { t: t, w: w, k: k2 }; }); if (!EB) { EB = { w: 1200, k: kur(1200, 1e9) }; } o = { W: EB.w, H: 2000, D: r.In > 1250 ? 800 : r.In > 400 ? 600 : 400, K: EB.k, tip: 'Dikili tip' }; }
    o.n = o.K.goz.length; o.bar = bar; o.klem = klem; o.bara = EK.bara(r.In); o.id = id; o.icw = d.ik3; o.S = S; return o;
  }
  function komp(R) { var n = R.kademe ? R.kademe.n : 6, w = R.kvar > 150 ? 800 : 600; return { W: w, H: 2000, D: 600, n: 1, tip: 'Dikili tip', id: 'komp', kad: n }; }

  // yazının kâğıttaki gerçek eni (mm): I.gen kabaca hesaplar, dar kutuda yazı taşıyordu
  function enB(s, h) { var t = 0; String(s).split('').forEach(function (k) { t += /[ıijlt.,:; ]/.test(k) ? 0.45 : k === '-' ? 0.65 : /[MmWw]/.test(k) ? 1.25 : /[A-ZÇĞİÖŞÜΔ0-9]/.test(k) ? 0.95 : 0.84; }); return t * h; }
  function enN(s, h) { return enB(s, h) * 0.93; }
  function kutu(z, x, y, w, h, tur, ad, alt) {   // (x, y) sol alt, mm gerçek; yazı kâğıt mm
    z.R(tur === 'kak' || tur === 'ter' || tur === 'prf' || tur === 'ats' ? KO : SY, x, y, w, h); var pw = w * z.s, ph = h * z.s, c = x + w / 2, sig = ph > 9 && (!ad || enB(ad, 1.35) <= pw - 0.3);
    if (tur === 'bos') { z.L(CR, x, y, x + w, y + h); return true; } if (!sig) ; else if (tur === 'mcb' || tur === 'kak') z.R(CR, c - Math.min(10, w / 4), y + h * 0.3, Math.min(20, w / 2), h * 0.18); else if (tur === 'tms' || tur === 'acb') z.R(CR, c - w * 0.12, y + h * 0.32, w * 0.24, h * 0.26);
    if (!ad) return true; var t = 1.35, dik = enB(ad, t) > pw - 0.3; if (!dik) { if (ph > 5) { z.T(c, y + h - 2.2 / z.s, t, ad, { al: 'c', b: 1 }); if (alt && enN(alt, 1.2) < pw) z.T(c, y + 0.9 / z.s, 1.2, alt, { al: 'c' }); return true; } }
    // kutuya sığmayan yazı dikey yazılır; gerekirse 1,15 mm'ye kadar küçülür (kutu içi değerlerle aynı boy), o da sığmazsa yazılmaz ve notlarda sıralanır
    t = [1.35, 1.25, 1.15].filter(function (q) { return enB(ad, q) < ph - 0.3; })[0]; if (!t || pw <= t + 0.15) return false; z.T(c + t * 0.5 / z.s, y + (h - enB(ad, t) / z.s) / 2, t, ad, { rot: 90, b: 1 }); return true;
  }
  function dis(z, o, d, G) {   // kapalı ön görünüş
    var i, W = o.W, H = o.H, bz = H === 2000 ? 100 : 0, pl = Math.max(50, 2.5 / z.s), an = Math.min(H - 330, H - 160 - pl - 116); if (bz) z.R(HT, 0, 0, W * o.n, bz); for (i = 0; i < o.n; i++) { var x = i * W; z.R(HT, x, bz, W, H - bz).R(SY, x + 15, bz + 15, W - 30, H - bz - 30).R(SY, x + W - 60, bz + (H - bz) / 2 - 60, 18, 120); if (i === 0 && (o.id === 'adp' || o.id === 'komp')) { z.R(SY, x + W / 2 - 48, an, 96, 96).R(CR, x + W / 2 - 38, an + 30, 76, 52); z.T(x + W / 2, an - 2 / z.s, 1.3, o.id === 'komp' ? 'reaktif röle' : 'analizör', { al: 'c' }); } if (i === 0) [-40, 0, 40].forEach(function (a) { z.C(KO, x + W / 2 + a, H - 120, 11); }); z.R(CR, x + W / 2 - W * 0.22, H - 160 - pl, W * 0.44, pl); if (i === 0) z.T(x + W / 2, H - 160 - pl / 2 - 0.75 / z.s, 1.5, d || '', { al: 'c', b: 1 }); if (H === 2000) for (var j = 0; j < 4; j++) z.L(CR, x + W * 0.3, bz + 120 + j * 25, x + W * 0.7, bz + 120 + j * 25); }
    z.O(0, -9 / z.s, W * o.n, -9 / z.s, f(W * o.n)); z.O(-5 / z.s, 0, -5 / z.s, H, f(H));
  }
  function ic(z, o, x0) {   // iç görünüş
    var W = o.W, H = o.H, bz = H === 2000 ? 100 : 0; o.K.goz.forEach(function (g, i) {
      var x = x0 + i * W; if (bz) z.R(HT, x, 0, W, bz); z.R(HT, x, bz, W, H - bz).R(CR, x + 25, bz + 25, W - 50, H - bz - 50); var yb = H - 40; if (i === 0 || o.n > 1) { ['L1', 'L2', 'L3', 'N'].slice(0, o.bar > 100 ? 4 : 1).forEach(function (q, j) { z.R(HT, x + 60, yb - 25 - j * 32, W - 120, o.bar > 100 ? 12 : 8); }); }
      z.R(CR, x + 30, bz + 40, 25, H - bz - 80).R(CR, x + W - 55, bz + 40, 25, H - bz - 80); var y0 = H - 40 - o.bar - 20; g.forEach(function (s, si) { var cx = x + (W - s.w) / 2, ek = []; s.L.forEach(function (p) { var y = y0 - s.y, xx = cx; p.P.forEach(function (q, qi) { var yz = true; if (p.yan) { yz = kutu(z, xx, y - q[2], q[1], q[2], q[3], q[0], q[4]); xx += q[1]; } else { if (q[5] > 1) for (var m = 0; m < q[5]; m++) kutu(z, cx + (p.w - q[1]) / 2 + m * q[1] / q[5], y - q[2], q[1] / q[5], q[2], q[3], m === 1 ? q[0] : '', ''); else yz = kutu(z, cx + (p.w - q[1]) / 2, y - q[2], q[1], q[2], q[3], q[0], q[4]); y -= q[2] + 25; } if (!qi) ek.push(yz ? '' : q[0]); }); cx += p.w + 12; }); if (ek.some(Boolean)) (o.yazilmayan = o.yazilmayan || []).push((o.n > 1 ? (i + 1) + '. göz ' : '') + (si + 1) + '. sıra ' + ek.filter(Boolean).join(', ')); });
      z.R(SY, x + 60, bz + 55, W - 120, 40); for (var k = 1; k < (W - 120) / 20; k++) z.L(CR, x + 60 + k * 20, bz + 55, x + 60 + k * 20, bz + 95); var kl = ['klemens, N ve PE baraları', 'klemens, N, PE', 'klemens'].filter(function (q) { return enN(q, 1.3) < (W - 70) * z.s; })[0]; if (kl) z.T(x + W / 2, bz + 110, 1.3, kl, { al: 'c' });
    }); z.O(x0, -9 / z.s, x0 + W * o.n, -9 / z.s, f(W * o.n));
  }
  function icKomp(z, o, x0, R) { var W = o.W, H = o.H, n = o.kad, k = Math.min(4, Math.ceil(Math.sqrt(n))), r = Math.ceil(n / k), i, bx = (W - 120) / k; z.R(HT, x0, 0, W, 100).R(HT, x0, 100, W, H - 100).R(CR, x0 + 25, 125, W - 50, H - 150); kutu(z, x0 + W / 2 - 70, H - 360, 140, 200, 'tms', 'Şalter', f(R.kompIn) + ' A'); for (i = 0; i < n; i++) { var x = x0 + 60 + (i % k) * bx, s = Math.floor(i / k); kutu(z, x + 5, H - 520 - s * 125, Math.min(70, bx - 10), 95, 'kon', 'K' + (i + 1), ''); var yk = 140 + (r - 1 - s) * Math.min(260, 800 / r), hk = Math.min(210, 800 / r - 40); kutu(z, x + 5, yk, bx - 10, hk, 'mks', 'C' + (i + 1), ''); } if (R.kompTip.p) z.T(x0 + W / 2, 118, 1.3, 'reaktörler tabanda, p = %' + R.kompTip.p, { al: 'c' }); z.O(x0, -9 / z.s, x0 + W, -9 / z.s, f(W)); }
  function bilgi(R, o) {
    if (o.id === 'komp') return ['KOMPANZASYON PANOSU', fy(R.kvar) + ' kVAr, ' + o.kad + ' kademe, giriş ' + f(R.kompIn) + ' A', R.kompTip.ad, o.tip + ', ' + o.W + 'x' + o.H + 'x' + o.D + ' mm, IP31 ve üstü']; var d = R.d[o.id], b = o.bara;
    return [(d.q.kod || '') + '  ' + (d.q.ad || ''), o.tip + ', ' + f(o.W * o.n) + 'x' + f(o.H) + 'x' + o.D + ' mm' + (o.n > 1 ? ' (' + o.n + ' göz)' : ''), 'Ana bara ' + b.ad + (b.I ? ' Cu, ' + f(b.I) + ' A' : ' Cu') + ', Icw en az ' + fy(EK.ust([6, 10, 15, 25, 35, 50, 65, 80, 100], d.ik3) || Math.ceil(d.ik3)) + ' kA', 'IP' + (o.H === 2000 ? '31' : '40') + ' ve üstü, TS EN 61439-2, ' + d.c.length + ' çıkış'];
  }
  // panolar bir ölçekle, soldan sağa ve satır satır dizilir
  function paftalar(p, R) {
    var L = TS.panolar(p).filter(function (q) { return R.d[q.id].c.length; }).map(function (q) { return olc(R, q.id); }); if (R.kompCiz && R.kvar) L.push(komp(R)); if (!L.length) return [];
    var S = [], pf = null, X0 = I.ICX + 10, EN = I.ICW - 14, UST = 274, ALTK = I.ICY + 4;
    L.forEach(function (o) {
      o.s = [1 / 10, 1 / 12.5, 1 / 15, 1 / 20, 1 / 25, 1 / 30, 1 / 40, 1 / 50].filter(function (s) { return (2 * o.W * o.n) * s + 14 <= EN && o.H * s + 30 <= (o.H === 2000 ? 128 : 125); })[0] || 1 / 50; o.gw = Math.max(2 * o.W * o.n * o.s + 14, 88) + 8; o.gh = o.H * o.s + 32;
      var y = pf ? pf : null; if (!y || y.x + o.gw > EN + 8 && y.y - y.h - o.gh < ALTK) { pf = { x: 0, y: UST, h: 0, L: [] }; S.push(pf); } if (pf.x + o.gw > EN + 8) { pf.y -= pf.h; pf.x = 0; pf.h = 0; } if (pf.y - o.gh < ALTK) { pf = { x: 0, y: UST, h: 0, L: [] }; S.push(pf); } o.px = pf.x; o.py = pf.y; pf.x += o.gw; pf.h = Math.max(pf.h, o.gh); pf.L.push(o);
    });
    return S.map(function (s, i) {
      var E = [], q = Cz(E, 0, 0, 1), OL = []; q.T(I.ICX + 2, 280, 3, 'PANO GÖRÜNÜŞLERİ', { b: 1 }).T(I.ICX + 48, 280, 1.8, 'solda kapalı ön görünüş, sağda kapısı açık iç yerleşim');
      s.L.forEach(function (o) { var B = bilgi(R, o), x = X0 + o.px, y = o.py - 4, ol = '1/' + fy(1 / o.s); if (OL.indexOf(ol) < 0) OL.push(ol); q.T(x, y, 2.2, B[0], { b: 1 }).T(x, y - 3, 1.6, B[1] + ', ölçek ' + ol).T(x, y - 5.6, 1.6, B[2]).T(x, y - 8.2, 1.6, B[3]); var z = Cz(E, x, y - 11 - o.H * o.s, o.s), x2 = o.W * o.n + 8 / o.s; dis(z, o, o.id === 'komp' ? 'KOMP.' : R.d[o.id].q.kod || ''); o.yazilmayan = null; if (o.id === 'komp') icKomp(z, o, x2, R); else ic(z, o, x2); });
      var NK = [], NT = ['Pano ölçüleri ve cihaz gövdeleri yaygın ürünlere göredir; seçilen ürünün ölçüsüyle ve ısı hesabıyla (TS EN 61439-1) kesinleşir.', 'YA: giriş yük ayırıcısı, PRF: parafudr, F: parafudr ön sigortası, KAK: kaçak akım koruması, K: kontaktör, T: aşırı akım rölesi. Çapraz çizgili modüller yedek yerdir.', 'Ana baralar DIN 43671\'e göre 35 °C ortam ve 65 °C bara sıcaklığı için, çıplak bakır lamadır.', 'Panoların önünde en az 1 m boş geçiş bırakılır, metal gövde ve kapılar koruma iletkenine bağlanır.'];
      // kutusuna sığmayan kodlar: göz ve sıra içinde soldan sağa
      s.L.forEach(function (o) { if (o.yazilmayan) NK.push((R.d[o.id].q.kod || '') + ' panosunda kutuya sığmayan kodlar, soldan sağa: ' + o.yazilmayan.join('; ') + '.'); }); var ny = I.notlar(E, 'NOTLAR', NT); NK.forEach(function (n, k) { ny -= q.M(I.AX + 3, ny, 1.75, (NT.length + k + 1) + '. ' + n, 92) + 1; });
      return { ad: 'PANO GÖRÜNÜŞLERİ' + (S.length > 1 ? ' ' + (i + 1) : ''), kisa: 'Pano' + (S.length > 1 ? ' ' + (i + 1) : ''), tur: 'pano', olcek: OL.length === 1 ? OL[0] : 'yazılı', E: E, vur: [], L: s.L };
    });
  }
  // pozlu keşif kalemleri: malzeme listesinden; fiyat listesinde aranacak belirteçlerle
  function kesif(p, R) {
    var o = [], PE = {}, h = function (s) { var a = 7; for (var i = 0; i < s.length; i++) a = (a * 31 + s.charCodeAt(i)) % 2147483647; return 't' + a.toString(36); }, say = function (n) { return new RegExp('(^|[^\\d.])' + n + '\\s?a(?![a-zçğıöşü²])'); };
    TS.malzeme(p, R).forEach(function (g) {
      g[1].forEach(function (m) {
        var ad = m[0], oz = m[1], re = [], n = (/(\d[\d.]*) (?:A|kVA)/.exec(oz) || [])[1], x, not = ''; n = n ? n.replace(/\./g, '') : ''; if (ad === 'AG şebeke bağlantısı') return;
        if (g[0] === 'Kablolar') { x = /^(\S+) (.+?)(?:\+1x[\d,]+ PE)? mm²$/.exec(ad); re = [new RegExp(x[1].toLocaleLowerCase('tr')), new RegExp('(^|[^\\d])' + x[2].toLowerCase().replace(/,/g, '.').replace(/[.()]/g, '\\$&').replace(/\+/g, '\\s*[+/]\\s*') + '(?![\\d.])')]; }
        else if (g[0] === 'Panolar') { var q = p.n.filter(function (v) { return (v.kod || '') === m[5] && v.tip === 'pano'; })[0]; if (q && R.d[q.id].c.length) { var L = olc(R, q.id); oz = L.tip.toLocaleLowerCase('tr') + ', ' + f(L.W * L.n) + 'x' + f(L.H) + 'x' + L.D + ' mm, ana bara ' + L.bara.ad; } ad = (m[5] ? m[5] + ' ' : '') + m[0]; not = 'saç gövde, bara, kablo kanalı ve montaj malzemesi; şalterler ayrı yazıldı'; }
        else if (/trafosu$/.test(ad)) re = [new RegExp('(^|[^\\d])' + n + ' kva'), /trafo|transf/, /^(?!.*(akım|gerilim) trafo)/]; else if (/^Otomatik sigorta/.test(ad)) { n = (/^[BCD](\d+)/.exec(oz) || [])[1]; re = [/otomatik sigorta|otomat|minyatür|w-?otomat/, say(n), /3P/.test(oz) ? /3\s?(faz|kutup|x|p)|üç|trifaz/ : /^(?!.*(3\s?(faz|kutup|x|p)|üç|trifaz))/]; }
        else if (/^Kompakt|^Açık/.test(ad)) re = [/kompakt|termik|açık tip/, /şalter|kesici/, say(n)]; else if (/^Motor koruma/.test(ad)) re = [/motor koruma/, new RegExp(oz.split(' A')[0].replace(/,/g, '\\.').replace('–', '\\s?[-–]\\s?'))]; else if (/^Kaçak/.test(ad)) re = [/kaçak/, new RegExp((/(\d+) mA/.exec(oz) || [])[1] + '\\s?ma'), say(n), /4P/.test(oz) ? /4\s?(x|kutup|p)/ : /2\s?(x|kutup|p)/];
        else if (/jenerat/i.test(ad)) re = [/jenerat/, new RegExp('(^|[^\\d])' + n + ' kva')]; else if (/^Kesintisiz/.test(ad)) re = [/ups|kesintisiz/, new RegExp('(^|[^\\d])' + n + ' kva')]; else if (/transfer/i.test(ad)) re = [/transfer/, say(n)]; else if (ad === 'Parafudr') re = [/parafudr/, /T1/.test(oz) ? /tip\s?1|b\s?[+]\s?c|t1/ : /tip\s?2|t2/];
        if (g[0] === 'Kablolar' && (x = /\+1x([\d,]+) PE mm²$/.exec(ad))) { PE[x[1]] = (PE[x[1]] || 0) + m[3]; ad = ad.replace(/\+1x[\d,]+ PE mm²$/, ' mm²'); }
        o.push({ id: h(m[0] + '|' + (g[0] === 'Panolar' ? m[5] : m[1])), poz: '', ad: ad + (oz ? ', ' + oz : ''), br: { adet: 'Ad.', m: 'm' }[m[4]] || m[4], mk: m[3], re: re, not: not });
      });
    }); Object.keys(PE).forEach(function (s) { o.push({ id: h('pe' + s), poz: '', ad: 'Koruma iletkeni (sarı-yeşil) 1x' + s + ' mm², bakır', br: 'm', mk: PE[s], re: [new RegExp('(^|[^\\d])1x' + s.replace(',', '\\.') + '(?![\\d./])'), /nya|h07|n07|sarı|koruma/], not: '' }); }); return o;
  }
  var api = { kesif: kesif, paftalar: paftalar, olc: olc, komp: komp, parca: parca };
  if (nd) module.exports = api; else root.TuelsanTesisPano = api;
})(typeof window !== 'undefined' ? window : this);
