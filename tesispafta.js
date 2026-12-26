/* Tesis Tek Hat paftaları (v219): tesis.js sonucundan A3 tek hat şeması ve hesap cetveli. DOM'suz, Node'da test edilir (test_v219.js).
   Semboller ve antet Orta Gerilim paftalarındakiyle ortaktır (ogpafta.js); birim kâğıt üzerinde mm, sol alt köşe (0,0). */
(function (root) {
  'use strict';
  var nd = typeof require === 'function' && typeof module !== 'undefined';
  var OP = nd ? require('./ogpafta.js') : root.TuelsanOGPafta, TS = nd ? require('./tesis.js') : root.TuelsanTesis, I = OP.ic, Cz = I.Cz, f = TS.f, fy = TS.fy;
  var HT = 'SEMA_HAT', SY = 'SEMA_SEMBOL', KO = 'SEMA_KORUMA', TP = 'SEMA_TOPRAK', ET = 'SEMA_ETIKET';
  var X0 = I.ICX + 2, GN = I.ICW - 4, UST = 274, ADIM = 17, PAY = 9, ALT = 91, HK = 58, HT2 = 16, KL = 34, SIGAR = Math.floor((GN - PAY) / ADIM);

  // ------------------------------------------------------------ semboller: (x, y) üst uç
  function motor(z, x, y) { z.C(SY, x, y - 3.4, 3.4).T(x, y - 3.4, 2.1, 'M', { al: 'c', b: 1 }).T(x, y - 5.8, 1.5, '3~', { al: 'c' }); }
  function motor1(z, x, y) { z.C(SY, x, y - 3.4, 3.4).T(x, y - 3.4, 2.1, 'M', { al: 'c', b: 1 }).T(x, y - 5.8, 1.5, '1~', { al: 'c' }); }
  function lamba(z, x, y) { var r = 2.7, a = r * 0.707; z.C(SY, x, y - r, r).L(SY, x - a, y - r - a, x + a, y - r + a).L(SY, x - a, y - r + a, x + a, y - r - a); }
  function priz(z, x, y) { var r = 3, p = [], i; for (i = 0; i <= 12; i++) { var a = Math.PI * i / 12; p.push([x + r * Math.cos(a), y - 1.2 - r + r * Math.sin(a)]); } z.L(HT, x, y, x, y - 1.2).P(SY, p).L(SY, x - r, y - 1.2, x + r, y - 1.2); }
  function genel(z, x, y) { z.R(SY, x - 3.2, y - 6, 6.4, 6).L(SY, x - 3.2, y - 6, x + 3.2, y); }
  function sarj(z, x, y) { z.R(SY, x - 3, y - 6.6, 6, 6.6).F(SY, [[x + 0.9, y - 0.9], [x - 1.6, y - 3.8], [x - 0.1, y - 3.8]]).F(SY, [[x - 0.9, y - 5.9], [x + 1.6, y - 3], [x + 0.1, y - 3]]); }
  function pano(z, x, y) { z.R(SY, x - 5, y - 5, 10, 5).F(SY, [[x - 5, y - 5], [x + 5, y - 5], [x + 5, y]]); }
  function kak(z, x, y, t) { z.C(KO, x, y, 1.5).L(KO, x - 3.4, y, x - 1.5, y).L(KO, x - 3.4, y, x - 3.4, y + 3.4); if (t) z.T(x + 2.2, y - 0.7, 1.5, t); }
  function kontak(z, x, y) { z.L(SY, x - 3.4, y - 1.1, x, y - 6).L(SY, x - 1.1, y + 0.1, x - 1.1, y - 0.2); var p = [], i; for (i = 0; i <= 8; i++) { var a = Math.PI * i / 8; p.push([x + 1.1 * Math.cos(a), y - 1.1 * Math.sin(a)]); } z.P(SY, p); }   // 6 mm
  function termik(z, x, y) { z.R(KO, x - 2, y - 3.4, 4, 3.4).P(KO, [[x, y], [x, y - 0.9], [x - 1.1, y - 0.9], [x - 1.1, y - 2.5], [x, y - 2.5], [x, y - 3.4]]); }
  function kutu(z, x, y, t) { z.R(SY, x - 3.4, y - 6, 6.8, 6).L(SY, x - 3.4, y - 6, x + 3.4, y); if (t === 'sur') z.T(x - 1.7, y - 2.5, 1.5, 'f1', { al: 'c' }).T(x + 1.7, y - 5.2, 1.5, 'f2', { al: 'c' }); else z.T(x - 1.7, y - 2.4, 1.5, 'U', { al: 'c' }).T(x + 1.7, y - 5.2, 1.5, 'U', { al: 'c' }); }
  function kondan(z, x, y) { z.L(HT, x, y, x, y - 2.6).L(SY, x - 3, y - 2.6, x + 3, y - 2.6).L(SY, x - 3, y - 4, x + 3, y - 4); }

  // ------------------------------------------------------------ bir çıkış sütunu. yb: bara, x: hat
  function cikis(z, R, id, x, yb, S) {
    var d = R.d[id], q = d.q, r = d.kr, y = yb, yk = TS.krYazi(r), t = d.tip;
    z.C(HT, x, y, 0.45, true).L(HT, x, y, x, y - 4); y -= 4; I.kesici(z, x, y); z.T(x + 1.6, y - 3, yk.length > 9 ? 1.4 : 1.55, yk.replace(/^MKŞ /, ''), { b: 1 }).T(x + 1.6, y - 5.8, 1.45, (r.cih === 'MKS' ? 'MKŞ ' : '') + f(r.ka) + ' kA'); y -= 9;
    if (t === 'yedek') { z.L(HT, x, y, x, y - 5).C(HT, x, y - 5.7, 0.7).T(x, y - 10, 1.9, q.kod || '', { al: 'c', b: 1 }).T(x, y - 13, 1.6, 'Yedek', { al: 'c' }); return; }
    if (r.kak) { z.L(HT, x, y, x, y - 1.6); kak(z, x, y - 3.1, r.kak + ' mA'); z.L(HT, x, y - 4.6, x, y - 6); } else z.L(HT, x, y, x, y - 6); y -= 6;
    if (t === 'motor') {
      if (r.yol === 'sur' || r.yol === 'yum') { kutu(z, x, y, r.yol); z.L(HT, x, y - 6, x, y - 12); }
      else { kontak(z, x, y); z.L(HT, x, y - 6, x, y - 7.2); if (r.yol === 'yd') z.T(x + 1.7, y - 4.6, 1.6, 'Y-Δ', { b: 1 }); if (r.cih === 'MKS') z.L(HT, x, y - 7.2, x, y - 12); else { termik(z, x, y - 7.2); z.L(HT, x, y - 10.6, x, y - 12); } }
    } else z.L(HT, x, y, x, y - 12); y -= 12;
    z.L(HT, x, y, x, y - KL); z.T(x - 1.1, y - KL + 0.6, d.kablo.length > 30 ? 1.45 : 1.6, d.kablo, { rot: 90 }).T(x + 2.8, y - KL + 0.6, 1.6, (d.kb.L ? f(d.kb.L, d.kb.L % 1 ? 1 : 0) + ' m' : 'boy ?') + '   ΔU %' + f(t === 'pano' && (d.bina) ? d.dt : d.du, 2), { rot: 90 }); y -= KL;
    if (t === 'motor') (d.fz === 1 ? motor1 : motor)(z, x, y); else if (t === 'ayd') lamba(z, x, y); else if (t === 'priz') priz(z, x, y); else if (t === 'sarj') sarj(z, x, y); else if (t === 'pano') pano(z, x, y); else genel(z, x, y);
    y -= 9.4; z.T(x, y, 1.9, q.kod || '', { al: 'c', b: 1 }); var L = I.sar(q.ad || '', 1.45, ADIM - 2), n = Math.min(3, L.length); if (L.length > 3) L[2] = L[2].replace(/.$/, '…'); for (var i = 0; i < n; i++) z.T(x, y - 2.8 - i * 2.4, 1.45, L[i], { al: 'c' });
    y -= 2.8 + n * 2.4; z.T(x, y, 1.45, t === 'pano' ? f(d.P, 1) + ' kW' : fy(Math.round(d.Pg * 100) / 100) + ' kW', { al: 'c' }).T(x, y - 2.4, 1.45, f(d.Ib, 1) + ' A ' + (d.fz === 1 ? 'RST'[d.fazI || 0] : ''), { al: 'c' }); if (t === 'pano' && S) z.T(x, y - 5, 1.6, 'pafta ' + S, { al: 'c', b: 1 });
  }
  function komp(z, R, x, yb) { var y = yb; z.C(HT, x, y, 0.45, true).L(HT, x, y, x, y - 4); y -= 4; I.kesici(z, x, y); z.T(x + 1.6, y - 3, 1.55, 'TMŞ ' + f(R.kompIn) + ' A', { b: 1 }).T(x + 1.6, y - 5.8, 1.45, f(R.d.adp.kr.ka) + ' kA'); y -= 9; z.L(HT, x, y, x, y - 6); kontak(z, x, y - 6); z.L(HT, x, y - 12, x, y - 18 - KL + 10).T(x - 1.1, y - 40, 1.6, R.kompS ? R.ayar.kablo + ' ' + (R.kompS > 16 ? '3x' + R.kompS : '4x' + String(R.kompS).replace('.', ',')) + ' mm²' : '', { rot: 90 }); kondan(z, x, y - 8 - KL); y -= 18 + KL + 9.4; z.T(x, y, 1.9, 'KOMP.', { al: 'c', b: 1 }).T(x, y - 2.8, 1.45, R.kademe ? R.kademe.n + ' kademe' : '', { al: 'c' }).T(x, y - 5.2, 1.45, f(R.kvar, R.kvar % 1 ? 1 : 0) + ' kVAr', { al: 'c' }); }

  function kaynak(z, R, P, x, yb) {   // bara üstünde HK mm: trafo → kablo → ana şalter → akım trafosu → bara
    var k = R.kay, d = R.d.adp, y = yb + HK - 3, r = d.kr;
    if (k.tip === 'trafo') { z.L(HT, x, y + 3, x, y).T(x + 2, y + 1, 1.8, 'OG tarafı ayrı projede'); I.trafo(z, x, y, 'Dyn11'); z.T(x + 9.5, y - 5, 2.6, 'TR  ' + f(k.S) + ' kVA', { b: 1 }).T(x + 9.5, y - 9, 1.8, 'uk %' + fy(k.uk) + ', Dyn11, 400/231 V, 50 Hz').T(x + 9.5, y - 12.4, 1.8, 'Ik3 ' + f(k.ik3, 1) + ' kA, ip ' + f(k.ip, 1) + ' kA').T(x + 9.5, y - 15.8, 1.8, 'yük %' + f(k.yuk)); z.L(TP, x - 6.6, y - 15.4, x - 12, y - 15.4).L(TP, x - 12, y - 15.4, x - 12, y - 18); I.topr(z, x - 12, y - 18); z.T(x - 15.4, y - 19, 1.5, 'işletme top.', { al: 'r' }); }
    else { z.R(HT, x - 16, y - 2, 32, 1.4).L(HT, x, y - 2, x, y - 22).T(x + 3, y + 1.4, 2.4, 'AG ŞEBEKE', { b: 1 }).T(x + 3, y - 6, 1.8, 'bağlantı noktasında Ik3 ' + f(k.ik3, 1) + ' kA, ip ' + f(k.ip, 1) + ' kA').T(x + 3, y - 9.4, 1.8, (TS.SEBEKE[P.seb] || TS.SEBEKE.hava)[0]); }
    y -= 22; z.L(HT, x, y, x, y - 12).T(x + 3, y - 4.2, 1.9, d.kablo, { b: 1 }).T(x + 3, y - 7.4, 1.7, (d.kb.L ? f(d.kb.L) + ' m, ' : '') + 'Iz ' + f(d.iz) + ' A, ΔU %' + f(d.dt, 2)); y -= 12; I.kesici(z, x, y);
    z.T(x + 3, y - 3, 2, TS.krYazi(r) + ', ' + f(r.ka) + ' kA', { b: 1 }).T(x + 3, y - 6.2, 1.7, 'ana şalter' + (r.Ir < r.In - 1 ? ', termik ' + f(r.Ir) + ' A' : '') + (r.kak ? ', ' + r.kak + ' mA' : '')); y -= 9; z.L(HT, x, y, x, yb); I.at(z, x, y - 5); var ct = [50, 75, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1500, 2000, 2500, 3000, 4000].filter(function (q) { return q >= Math.min(r.Ir, r.In) * 0.999; })[0] || 4000; z.T(x + 3.6, y - 5.7, 1.7, '3 x ' + f(ct) + '/5 A, ölçü ve reaktif röle');
  }

  function blokBas(z, R, b, yb, w, S) {   // tali pano ve devam blokları: gelen hat + pano bilgisi
    var d = R.d[b.id], q = d.q, x = X0 + b.x + 5, u = q.ust ? R.d[q.ust].q.kod : '';
    if (b.dev) { z.T(X0 + b.x + 2, yb + 3, 2.2, (q.kod || '') + ' (devamı)', { b: 1 }); return; }
    z.F(HT, [[x - 1.2, yb + HT2 - 2], [x + 1.2, yb + HT2 - 2], [x, yb + HT2 - 4.6]]).L(HT, x, yb + HT2 + 0.5, x, yb + HT2 - 4.6).L(HT, x, yb + HT2 - 4.6, x, yb + 10); I.yukAy(z, x, yb + 10); z.L(HT, x, yb + 1, x, yb);
    var tx = x + 4; z.T(tx, yb + 12.6, 2.4, q.kod || '', { b: 1 }).T(tx + I.gen(q.kod || '', 2.4) * 1.08 + 2.5, yb + 12.6, 1.8, q.ad || '').T(tx, yb + 9.2, 1.6, u + "'den  " + d.kablo + (d.kb.L ? ', ' + f(d.kb.L) + ' m' : '') + (S ? '  (pafta ' + S + ')' : '')).T(tx, yb + 6.2, 1.6, 'Kurulu ' + f(d.kurulu, 1) + ' kW, talep ' + f(d.P, 1) + ' kW, ' + f(d.Ib) + ' A').T(tx, yb + 3.2, 1.6, 'Ik3 ' + f(d.ik3, 1) + ' kA, giriş yük ayırıcısı ' + f(TS.kademeUst(d.kr.In - 1)) + ' A');
  }

  var LS = {
    kes: I.LJ.kes, yuk: I.LJ.yuk, at: I.LJ.at, top: I.LJ.top, kon: I.LJ.kon,
    kak: [function (z) { z.L(HT, 0, 6, 0, 1.5).L(HT, 0, -1.5, 0, -6); kak(z, 0, 0); }, 'kaçak akım koruması', 0.5], knt: [function (z) { z.L(HT, 0, 6, 0, 3).L(HT, 0, -3, 0, -6); kontak(z, 0, 3); }, 'kontaktör', 0.5], ter: [function (z) { z.L(HT, 0, 5, 0, 1.7).L(HT, 0, -1.7, 0, -5); termik(z, 0, 1.7); }, 'aşırı akım rölesi', 0.55],
    mot: [function (z) { z.C(SY, 0, 0, 3.4).T(0, -0.8, 1.6, 'M', { al: 'c' }); }, 'motor', 0.6], ayd: [function (z) { lamba(z, 0, 2.7); }, 'aydınlatma linyesi', 0.65], priz: [function (z) { priz(z, 0, 2.6); }, 'priz linyesi', 0.65], gen: [function (z) { genel(z, 0, 3); }, 'genel yük', 0.6], sarj: [function (z) { sarj(z, 0, 3.3); }, 'araç şarj ünitesi', 0.6], pan: [function (z) { pano(z, 0, 2.5); }, 'dağıtım panosu', 0.5], sur: [function (z) { z.R(SY, -3.4, -3, 6.8, 6).L(SY, -3.4, -3, 3.4, 3); }, 'sürücü / yumuşak yol v.', 0.55]
  };

  // ------------------------------------------------------------ yerleşim: panolar sırayla raflara dizilir, sığmayan pano bölünür
  function yerlestir(p, R) {
    var B = [], S = []; TS.panolar(p).forEach(function (q) {
      var d = R.d[q.id], c = d.c.slice(), kp = q.id === 'adp' && R.kompCiz && R.kvar; if (!c.length && q.id !== 'adp') return; c = c.map(function (i) { return { id: i }; }); if (kp) c.push({ komp: 1 }); var ilk = true; do { var m = c.splice(0, SIGAR); if (c.length === 1 && m.length > 2) c.unshift(m.pop()); B.push({ id: q.id, L: m, dev: !ilk, w: Math.max(PAY + m.length * ADIM, ilk ? (q.id === 'adp' ? 110 : 84) : 40), kay: q.id === 'adp' && ilk, h: ALT + (q.id === 'adp' && ilk ? HK : HT2) }); ilk = false; } while (c.length);
    });
    var pf = null, raf = null; B.forEach(function (b) {
      if (raf && raf.x + b.w <= GN + 0.01 && b.h <= raf.h + 0.01) { b.x = raf.x; b.y = raf.y; b.p = S.length - 1; raf.x += b.w + 6; pf.push(b); return; }
      var y = raf ? raf.y - raf.h - 3 : null; if (y == null || y - b.h < I.ICY - 1) { pf = []; S.push(pf); y = UST; } raf = { x: b.w + 6, y: y, h: b.h }; b.x = 0; b.y = y; b.p = S.length - 1; pf.push(b);
    }); return S;
  }

  function takim(p, R, G) {
    if (!R || !R.d.adp) return []; G = G || {}; var P = {}, k; for (k in OP.ATR) P[k] = G[k] != null && G[k] !== '' ? String(G[k]) : OP.ATR[k]; P.bas1 = 'ELEKTRİK KUVVETLİ AKIM TESİSAT PROJESİ'; P.bas2 = (G.tesisCinsi || 'TESİS ALÇAK GERİLİM DAĞITIMI').toLocaleUpperCase('tr'); P.harYok = 1; P.seb = p.kay && p.kay.seb; if (!P.isAdi) P.isAdi = p.ad || 'Tesis'; if (P.bolge) P.bolge = '';
    var S = yerlestir(p, R), yer = {}, L = [], D = R.d; S.forEach(function (s, i) { s.forEach(function (b) { if (!b.dev) yer[b.id] = i + 1; }); });
    S.forEach(function (s, i) {
      var E = [], z = Cz(E, 0, 0, 1), vur = [], var9 = {}; z.T(X0, 280, 3, 'TEK HAT ŞEMASI', { b: 1 }).T(X0 + 42, 280, 1.9, '3 faz, 400/230 V, 50 Hz, ' + R.ayar.dagitim + ' düzeni');
      s.forEach(function (b) {
        var yb = b.y - b.h + ALT, x1 = X0 + b.x, x2 = x1 + b.w; z.R(HT, x1, yb, b.w, 0.9); vur.push({ id: b.id, x: x1, y: yb - 2, w: b.w, h: b.h - ALT + 4 });
        if (b.kay) { kaynak(z, R, P, x1 + 48, yb + 0.9); z.T(x1, yb + 10.5, 2.8, D.adp.q.kod || 'ADP', { b: 1 }).T(x1, yb + 6.8, 1.8, D.adp.q.ad || '').T(x1, yb + 3.4, 1.6, 'Kurulu ' + f(R.kurulu, 1) + ' kW, Ik3 ' + f(D.adp.ik3, 1) + ' kA').T(x1, yb + 14.8, 1.6, 'Talep ' + f(R.P, 1) + ' kW, ' + f(R.S, 1) + ' kVA'); } else blokBas(z, R, b, yb + 0.9, b.w, D[b.id].q.ust && yer[D[b.id].q.ust] !== i + 1 ? yer[D[b.id].q.ust] : 0);
        b.L.forEach(function (c, j) { var x = x1 + PAY + j * ADIM; if (c.komp) { komp(z, R, x, yb); var9.kon = var9.knt = 1; return; } var d = D[c.id], r = d.kr; cikis(z, R, c.id, x, yb, d.tip === 'pano' ? yer[c.id] : 0); vur.push({ id: c.id, x: x - 5, y: yb - ALT, w: ADIM, h: ALT - 2 }); var9[{ motor: 'mot', ayd: 'ayd', priz: 'priz', genel: 'gen', sarj: 'sarj', pano: 'pan', yedek: 'kes' }[d.tip]] = 1; if (r.kak) var9.kak = 1; if (d.tip === 'motor') { if (r.yol === 'sur' || r.yol === 'yum') var9.sur = 1; else { var9.knt = 1; if (r.cih !== 'MKS') var9.ter = 1; } } });
        if (b.kay) { var9.at = 1; if (R.kay.tip === 'trafo') var9.top = 1; } else if (!b.dev) var9.yuk = 1; var9.kes = 1;
      });
      var N = ['TMŞ: termik manyetik kompakt şalter, MKŞ: motor koruma şalteri. Şalterin altındaki değer kesme kapasitesidir.', 'ΔU: ' + (R.ayar.du === 'hd' ? 'kaynaktan' : R.kay.tip === 'trafo' ? 'ana panodan (ayrı binada bina panosundan)' : 'bağlantı noktasından') + ' ölçülen toplam gerilim düşümü. ' + (R.ayar.du === 'hd' ? 'Sınırlar TS HD 60364-5-52 G.52.1.' : 'Sınır aydınlatma ve prizde %1,5, diğer yüklerde %3 (İç Tesisler Yön. md. 57).'), 'Kablo akımları TS HD 60364-5-52 çizelgelerinden, ' + fy(R.ayar.th) + ' °C hava, ' + fy(R.ayar.tt) + ' °C toprak sıcaklığına ve kablo gruplarına göre.'];
      if (i === 0) N.push(R.qc > 0 ? 'Kompanzasyon ihtiyacı ' + f(R.qc, 1) + ' kVAr (cos φ ' + f(R.cos, 2) + ' → ' + fy(R.ayar.cos2) + ').' : 'Talep gücünde kompanzasyon ihtiyacı çıkmadı.');
      I.notlar(E, 'NOTLAR', N); I.lejant(E, ['kes', 'yuk', 'at', 'kak', 'knt', 'ter', 'sur', 'mot', 'ayd', 'priz', 'gen', 'sarj', 'pan', 'kon', 'top'].filter(function (q) { return var9[q]; }).map(function (q) { return LS[q]; }));
      L.push({ ad: 'TEK HAT ŞEMASI' + (S.length > 1 ? ' ' + (i + 1) : ''), kisa: 'Tek hat' + (S.length > 1 ? ' ' + (i + 1) : ''), tur: 'sema', olcek: '-', E: E, vur: vur });
    });
    // hesap cetveli
    var C = TS.cetvel(R), KW = [13, 34, 13, 13, 10, 12, 9, 27, 10, 43, 10, 12, 11, 12, 10, 11, 11, 11], sat = C.map(function (s) { return s.h.map(function (v, j) { return typeof v === 'number' ? f(v, TS.OND[j]) : v == null ? '' : v; }); }), bol = [], h = 0, c = null;
    sat.forEach(function (r) { var n = Math.max.apply(null, r.map(function (q, j) { return I.sar(q, 1.5, KW[j] - 1.6).length || 1; })), t = n * 1.5 * 1.55 + 1.5; if (!c || h + t > 236) { c = []; bol.push(c); h = 0; } c.push(r); h += t; });
    bol.forEach(function (s, i) { var E = [], z = Cz(E, 0, 0, 1); I.tablo(z, X0 - 1, 279, KW, TS.BAS, s, { ad: 'HESAP CETVELİ' + (bol.length > 1 ? ' (' + (i + 1) + '/' + bol.length + ')' : ''), h: 1.5 }); if (i === bol.length - 1) I.notlar(E, 'ÖZET', ozet(R).map(function (q) { return q[0] + ': ' + q[1]; })); L.push({ ad: 'HESAP CETVELİ' + (bol.length > 1 ? ' ' + (i + 1) : ''), kisa: 'Cetvel' + (bol.length > 1 ? ' ' + (i + 1) : ''), tur: 'cetvel', olcek: '-', E: E, vur: [] }); });
    L.forEach(function (q, i) { q.no = i + 1; var A = []; I.antet(A, P, q.ad, q.olcek, i + 1, L.length); q.E = A.concat(q.E); }); return L;
  }
  function ozet(R) {
    var k = R.kay, d = R.d.adp; return [['Kurulu güç', f(R.kurulu, 1) + ' kW'], ['Talep gücü', f(R.P, 1) + ' kW, ' + f(R.S, 1) + ' kVA, cos φ ' + f(R.cos, 2)], ['Talep akımı', f(R.Ib) + ' A (R ' + f(d.If[0]) + ', S ' + f(d.If[1]) + ', T ' + f(d.If[2]) + ')'], k.tip === 'trafo' ? ['Trafo', f(k.S) + ' kVA, uk %' + fy(k.uk) + (k.ukOto ? ' (varsayılan)' : '') + ', Pk ' + fy(k.pk) + ' kW' + (k.pkOto ? ' (varsayılan)' : '') + ', yük %' + f(k.yuk)] : ['Besleme', 'AG şebeke, Ik3 ' + f(k.ik3, 1) + ' kA' + (k.ikOto ? ' (varsayılan)' : '')], ['Kaynakta kısa devre', 'Ik3 ' + f(k.ik3, 2) + ' kA, ip ' + f(k.ip, 1) + ' kA'], ['Ana pano barası', 'Ik3 ' + f(d.ik3, 2) + ' kA, Ik1 ' + f(d.ik1 / 1000, 2) + ' kA'], ['Kompanzasyon', R.qc > 0 ? f(R.qc, 1) + ' kVAr gerekli, seçilen ' + fy(R.kvar) + ' kVAr' + (R.kademe ? ' (' + R.kademe.n + ' kademe)' : '') : 'gerekmiyor']];
  }
  var api = { takim: takim, yerlestir: yerlestir, ozet: ozet, yanYana: OP.yanYana, W: OP.W, H: OP.H };
  if (nd) module.exports = api; else root.TuelsanTesisPafta = api;
})(typeof window !== 'undefined' ? window : this);
