/* Tesis Tek Hat paftaları (v219): tesis.js sonucundan A3 tek hat şeması ve hesap cetveli. DOM'suz, Node'da test edilir (test_v219.js).
   Semboller ve antet Orta Gerilim paftalarındakiyle ortaktır (ogpafta.js); birim kâğıt üzerinde mm, sol alt köşe (0,0). */
(function (root) {
  'use strict';
  var nd = typeof require === 'function' && typeof module !== 'undefined';
  var OP = nd ? require('./ogpafta.js') : root.TuelsanOGPafta, TS = nd ? require('./tesis.js') : root.TuelsanTesis, EK = TS.EK, PG = nd ? require('./tesispano.js') : root.TuelsanTesisPano, I = OP.ic, Cz = I.Cz, f = TS.f, fy = TS.fy;
  var HT = 'SEMA_HAT', SY = 'SEMA_SEMBOL', KO = 'SEMA_KORUMA', TP = 'SEMA_TOPRAK', ET = 'SEMA_ETIKET';
  var X0 = I.ICX + 2, GN = I.ICW - 4, UST = 274, ADIM = 17, PAY = 9, ALT = 91, HK = 58, HT2 = 16, KL = 34, FE = 44, HAV = UST - I.ICY + 1, UZUN = 2200;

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
    z.L(HT, x, y, x, y - KL); z.T(x - 1.1, y - KL + 0.6, d.kablo.length > 30 ? 1.45 : 1.6, d.kablo, { rot: 90 }).T(x + 2.8, y - KL + 0.6, 1.6, (d.kb.L ? f(d.kb.L, d.kb.L % 1 ? 1 : 0) + ' m' : 'boy ?') + '   ΔU %' + f(t === 'pano' && (d.bina) ? d.dt : d.du, 2) + (d.sin ? ' / ' + fy(d.sin) : ''), { rot: 90 }); y -= KL;
    if (t === 'motor') (d.fz === 1 ? motor1 : motor)(z, x, y); else if (t === 'ayd') lamba(z, x, y); else if (t === 'priz') priz(z, x, y); else if (t === 'sarj') sarj(z, x, y); else if (t === 'pano') pano(z, x, y); else genel(z, x, y);
    y -= 9.4; z.T(x, y, 1.9, q.kod || '', { al: 'c', b: 1 }); var L = I.sar(q.ad || '', 1.45, ADIM - 2), n = Math.min(3, L.length); if (L.length > 3) L[2] = L[2].replace(/.$/, '…'); for (var i = 0; i < n; i++) z.T(x, y - 2.8 - i * 2.4, 1.45, L[i], { al: 'c' });
    y -= 2.8 + n * 2.4; z.T(x, y, 1.45, t === 'pano' ? f(d.P, 1) + ' kW' : fy(Math.round(d.Pg * 100) / 100) + ' kW', { al: 'c' }).T(x, y - 2.4, 1.45, f(d.Ib, 1) + ' A ' + (d.fz === 1 ? 'RST'[d.fazI || 0] : ''), { al: 'c' }); if (t === 'pano' && S) z.T(x, y - 5, 1.6, 'pafta ' + S, { al: 'c', b: 1 });
  }
  function komp(z, R, x, yb) { var y = yb; z.C(HT, x, y, 0.45, true).L(HT, x, y, x, y - 4); y -= 4; I.kesici(z, x, y); z.T(x + 1.6, y - 3, 1.55, 'TMŞ ' + f(R.kompIn) + ' A', { b: 1 }).T(x + 1.6, y - 5.8, 1.45, f(R.d.adp.kr.ka) + ' kA'); y -= 9; z.L(HT, x, y, x, y - 6); kontak(z, x, y - 6); z.L(HT, x, y - 12, x, y - 18 - KL + 10).T(x - 1.1, y - 40, 1.6, R.kompS ? R.ayar.kablo + ' ' + (R.kompS > 16 ? '3x' + R.kompS : '4x' + String(R.kompS).replace('.', ',')) + ' mm²' : '', { rot: 90 }); kondan(z, x, y - 8 - KL); y -= 18 + KL + 9.4; z.T(x, y, 1.9, 'KOMP.', { al: 'c', b: 1 }).T(x, y - 2.8, 1.45, R.kademe ? R.kademe.n + ' kademe' : '', { al: 'c' }).T(x, y - 5.2, 1.45, f(R.kvar, R.kvar % 1 ? 1 : 0) + ' kVAr', { al: 'c' }); }

  function kaynak(z, R, P, x, yb) {   // bara üstünde HK mm: trafo → kablo → ana şalter → akım trafosu → bara
    var k = R.kay, d = R.d.adp, y = yb + HK + (d.q.jen && R.jen ? 16 : 0) - 3, r = d.kr; if (R.jen) jenerator(z, R, x + 82, y, d.q.jen ? yb + 25 : null, x);
    if (k.tip === 'trafo') { z.L(HT, x, y + 3, x, y).T(x + 2, y + 1, 1.8, 'OG tarafı ayrı projede'); I.trafo(z, x, y, 'Dyn11'); z.T(x + 9.5, y - 5, 2.6, 'TR  ' + f(k.S) + ' kVA', { b: 1 }).T(x + 9.5, y - 9, 1.8, 'uk %' + fy(k.uk) + ', Dyn11, 400/231 V, 50 Hz').T(x + 9.5, y - 12.4, 1.8, 'Ik3 ' + f(k.ik3, 1) + ' kA, ip ' + f(k.ip, 1) + ' kA').T(x + 9.5, y - 15.8, 1.8, 'yük %' + f(k.yuk)); z.L(TP, x - 6.6, y - 15.4, x - 12, y - 15.4).L(TP, x - 12, y - 15.4, x - 12, y - 18); I.topr(z, x - 12, y - 18); z.T(x - 15.4, y - 19, 1.5, 'işletme top.', { al: 'r' }); }
    else { z.R(HT, x - 16, y - 2, 32, 1.4).L(HT, x, y - 2, x, y - 22).T(x + 3, y + 1.4, 2.4, 'AG ŞEBEKE', { b: 1 }).T(x + 3, y - 6, 1.8, 'bağlantı noktasında Ik3 ' + f(k.ik3, 1) + ' kA, ip ' + f(k.ip, 1) + ' kA').T(x + 3, y - 9.4, 1.8, (TS.SEBEKE[P.seb] || TS.SEBEKE.hava)[0]); }
    y -= 22; z.L(HT, x, y, x, y - 12).T(x + 3, y - 4.2, 1.9, d.kablo, { b: 1 }).T(x + 3, y - 7.4, 1.7, (d.kb.L ? f(d.kb.L) + ' m, ' : '') + 'Iz ' + f(d.iz) + ' A, ΔU %' + f(d.dt, 2)); y -= 12; I.kesici(z, x, y);
    z.T(x + 3, y - 3, 2, TS.krYazi(r) + ', ' + f(r.ka) + ' kA', { b: 1 }).T(x + 3, y - 6.2, 1.7, 'ana şalter' + (r.Ir < r.In - 1 ? ', termik ' + f(r.Ir) + ' A' : '') + (r.kak ? ', ' + r.kak + ' mA' : '')); y -= 9; if (d.q.jen && R.jen) { z.L(HT, x, y, x, y - 3); ats(z, x, y - 3, R, 'adp', true); y -= 16; } z.L(HT, x, y, x, yb); I.at(z, x, y - 5); var ct = [50, 75, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1500, 2000, 2500, 3000, 4000].filter(function (q) { return q >= Math.min(r.Ir, r.In) * 0.999; })[0] || 4000; z.T(x + 3.6, y - 5.7, 1.7, '3 x ' + f(ct) + '/5 A, ölçü ve reaktif röle');
  }

  // transfer şalteri: (x, y) üst uç, 13 mm. Normal kaynak solda, jeneratör sağda
  function ats(z, x, y, R, id, bagli) {
    z.L(HT, x, y, x - 3, y).L(HT, x - 3, y, x - 3, y - 3).L(HT, x + 3, y - 3, x + 3, y).R(KO, x - 6.5, y - 13, 13, 11.4).C(SY, x - 3, y - 3.5, 0.5).C(SY, x + 3, y - 3.5, 0.5).L(SY, x, y - 11, x - 3, y - 4).C(SY, x, y - 11, 0.5, true).L(HT, x, y - 11, x, y - 13);
    z.T(x + 8, y - 6.6, 1.7, 'Transfer şalteri (ATS)', { b: 1 }).T(x + 8, y - 9.4, 1.6, '4 kutuplu, ' + f(R.jen.tr[id]) + ' A, kilitli'); if (!bagli) z.L(HT, x + 3, y, x + 11, y).F(HT, [[x + 6, y + 1], [x + 6, y - 1], [x + 3.6, y]]).T(x + 12, y - 0.7, 1.6, 'jeneratörden');
  }
  function jenerator(z, R, x, y, yh, xt) {   // yh: ana panodaki transferin üst ucu; yoksa beslenen panolar yazılır
    var J = R.jen; z.C(SY, x, y - 6.6, 6.6).T(x, y - 6.6, 4, 'G', { al: 'c', b: 1 }).T(x, y - 10.4, 2, '3~', { al: 'c' }).T(x + 9.5, y - 3, 2.6, 'JENERATÖR  ' + f(J.S) + ' kVA', { b: 1 }).T(x + 9.5, y - 6.8, 1.8, 'dizel, cos φ 0,8, 400/231 V, 50 Hz').T(x + 9.5, y - 10.2, 1.8, 'Ik3 ' + f(J.ik3, 1) + ' kA, yük %' + f(J.yukP));
    z.L(HT, x, y - 13.2, x, y - 17); I.kesici(z, x, y - 17); z.T(x + 3, y - 20, 1.8, (J.cih === 'ACB' ? 'ATŞ ' : 'TMŞ ') + f(J.kIn) + ' A', { b: 1 }).T(x + 3, y - 29.6, 1.7, J.kablo).T(x + 3, y - 32.4, 1.6, f(J.L) + ' m'); 
    if (yh != null) { z.L(HT, x, y - 26, x, yh).L(HT, x, yh, xt + 3, yh); } else { z.L(HT, x, y - 26, x, y - 37).F(HT, [[x - 1.2, y - 37], [x + 1.2, y - 37], [x, y - 39.6]]).T(x + 3, y - 36.4, 1.7, 'transferli panolar:'); J.pano.slice(0, 5).forEach(function (id, i) { z.T(x + 3, y - 39.4 - i * 2.8, 1.7, (R.d[id].q.kod || '') + ', ATS ' + f(J.tr[id]) + ' A' + (i === 4 && J.pano.length > 5 ? ' …' : '')); }); }
  }
  function ups(z, x, y, U) {   // 18 mm
    z.L(HT, x, y, x, y - 2).R(SY, x - 7, y - 15, 14, 13).L(SY, x - 7, y - 15, x + 7, y - 2).T(x - 3.4, y - 5.8, 2.2, '~', { al: 'c', b: 1 }).T(x + 3.4, y - 13.4, 2.2, '~', { al: 'c', b: 1 }).L(HT, x, y - 15, x, y - 18).L(HT, x + 7, y - 8.5, x + 10, y - 8.5).L(SY, x + 10, y - 11, x + 10, y - 6).L(SY, x + 11.2, y - 9.8, x + 11.2, y - 7.2).L(SY, x + 12.6, y - 11, x + 12.6, y - 6).L(SY, x + 13.8, y - 9.8, x + 13.8, y - 7.2);
    z.T(x + 16, y - 4.6, 1.9, 'UPS ' + fy(U.S) + ' kVA', { b: 1 }).T(x + 16, y - 7.6, 1.6, 'çift çevrim, statik bypass').T(x + 16, y - 10.4, 1.6, 'akü ' + U.Udc + ' V, ' + (U.kol > 1 ? U.kol + ' x ' : '') + U.Ah + ' Ah').T(x + 16, y - 13.2, 1.6, fy(U.t) + ' dk, yük %' + f(U.yuk));
  }
  function spdC(z, R, id, x, yb) {
    var s = R.d[id].spd, y = yb; z.C(HT, x, y, 0.45, true).L(HT, x, y, x, y - 5); y -= 5; if (s.ayri) { z.R(KO, x - 1.4, y - 7, 2.8, 7).L(KO, x, y, x, y - 7).T(x + 2.4, y - 4.2, 1.45, s.sig + ' A gG'); y -= 7; z.L(HT, x, y, x, y - 3); y -= 3; }
    I.paraf(z, x, y); y -= 17; z.T(x, y, 1.7, 'PRF', { al: 'c', b: 1 }).T(x, y - 2.6, 1.45, s.tip, { al: 'c' }).T(x, y - 5, 1.45, s.iimp ? 'Iimp ' + fy(s.iimp) + ' kA' : 'In ' + s.In + ' kA', { al: 'c' }).T(x, y - 7.4, 1.45, 'Up ≤ ' + fy(s.Up) + ' kV', { al: 'c' }).T(x, y - 9.8, 1.45, 'PE ' + s.S + ' mm²', { al: 'c' });
  }
  function ek(R, id) { var d = R.d[id]; return (id !== 'adp' && d.q.jen && R.jen && R.jen.tr[id] ? 16 : 0) + (d.ups ? 18 : 0); }

  // tali panonun girişi. yu: gelen hattın üst ucu, yb: panonun barası. Beslemenin yazıları solda kalan boşluğa değil hattın sağına yazılır
  function panoBas(z, R, id, x, yu, yb) {
    var d = R.d[id], q = d.q, y = yu; if (id !== 'adp' && q.jen && R.jen && R.jen.tr[id]) { ats(z, x, y, R, id); y -= 13; z.L(HT, x, y, x, y - 3); y -= 3; } if (d.ups) { ups(z, x, y, d.U); y -= 18; }
    if (y > yb + 10) z.L(HT, x, y, x, yb + 10); I.yukAy(z, x, yb + 10); z.L(HT, x, yb + 1, x, yb); var tx = x + 4;
    z.T(tx, yb + 12.6, 2.4, q.kod || '', { b: 1 }).T(tx + I.gen(q.kod || '', 2.4) * 1.08 + 2.5, yb + 12.6, 1.8, q.ad || '').T(tx, yb + 6.2, 1.6, 'Kurulu ' + f(d.kurulu, 1) + ' kW, talep ' + f(d.ups ? d.cikP : d.P, 1) + ' kW, ' + f(d.ups ? d.cikI : d.Ib) + ' A').T(tx, yb + 3.2, 1.6, 'Ik3 ' + f(d.ik3, 1) + ' kA, giriş yük ayırıcısı ' + f(TS.kademeUst(d.kr.In - 1)) + ' A'); return tx;
  }
  function duYazi(d) { return 'ΔU %' + f(d.bina ? d.dt : d.du, 2) + (d.sin ? ' / ' + fy(d.sin) : ''); }
  function blokBas(z, R, b, x1, yb, S) {   // ayrı çizilen tali pano ve devam blokları
    var d = R.d[b.id], q = d.q, x = x1 + 5, u = q.ust ? R.d[q.ust].q.kod : '', e = ek(R, b.id), t = yb + HT2 + e;
    if (b.dev) { z.T(x1 + 2, yb + 3, 2.2, (q.kod || '') + ' (devamı)', { b: 1 }); return; }
    z.F(HT, [[x - 1.2, t - 2], [x + 1.2, t - 2], [x, t - 4.6]]).L(HT, x, t + 0.5, x, t - 4.6); if (e) z.L(HT, x, t - 4.6, x, t - 4.7);
    var tx = panoBas(z, R, b.id, x, t - 4.6, yb); z.T(tx, yb + 9.2, 1.6, u + "'den  " + d.kablo + (d.kb.L ? ', ' + f(d.kb.L) + ' m, ' : ', ') + duYazi(d) + (S ? '  (pafta ' + S + ')' : ''));
  }
  // üst panonun barasına bağlı çizilen tali pano: şalter, kablo, varsa transfer ve UPS, kendi barası
  function bagliBas(z, R, id, x, yu, yb) {
    var d = R.d[id], r = d.kr, y = yu, yk = TS.krYazi(r); z.C(HT, x, y, 0.45, true).L(HT, x, y, x, y - 4); y -= 4; I.kesici(z, x, y); z.T(x + 1.6, y - 3, 1.55, yk, { b: 1 }).T(x + 1.6, y - 5.8, 1.45, f(r.ka) + ' kA' + (r.tsd ? ', ' + fy(r.tsd) + ' s' : '')); y -= 9;
    if (r.kak) { z.L(HT, x, y, x, y - 1.6); kak(z, x, y - 3.1, r.kak + ' mA'); z.L(HT, x, y - 4.6, x, y - 6); } else z.L(HT, x, y, x, y - 6); y -= 6; z.L(HT, x, y, x, y - 9).T(x + 2.4, y - 3, 1.7, d.kablo, { b: 1 }).T(x + 2.4, y - 6, 1.6, (d.kb.L ? f(d.kb.L, d.kb.L % 1 ? 1 : 0) + ' m' : 'boy ?') + ',  ' + duYazi(d)); y -= 9; panoBas(z, R, id, x, y, yb);
  }

  var LS = {
    kes: I.LJ.kes, yuk: I.LJ.yuk, at: I.LJ.at, top: I.LJ.top, kon: I.LJ.kon,
    kak: [function (z) { z.L(HT, 0, 6, 0, 1.5).L(HT, 0, -1.5, 0, -6); kak(z, 0, 0); }, 'kaçak akım koruması', 0.5], knt: [function (z) { z.L(HT, 0, 6, 0, 3).L(HT, 0, -3, 0, -6); kontak(z, 0, 3); }, 'kontaktör', 0.5], ter: [function (z) { z.L(HT, 0, 5, 0, 1.7).L(HT, 0, -1.7, 0, -5); termik(z, 0, 1.7); }, 'aşırı akım rölesi', 0.55],
    mot: [function (z) { z.C(SY, 0, 0, 3.4).T(0, -0.8, 1.6, 'M', { al: 'c' }); }, 'motor', 0.6], ayd: [function (z) { lamba(z, 0, 2.7); }, 'aydınlatma linyesi', 0.65], priz: [function (z) { priz(z, 0, 2.6); }, 'priz linyesi', 0.65], gen: [function (z) { genel(z, 0, 3); }, 'genel yük', 0.6], sarj: [function (z) { sarj(z, 0, 3.3); }, 'araç şarj ünitesi', 0.6], pan: [function (z) { pano(z, 0, 2.5); }, 'dağıtım panosu', 0.5], prf: [function (z) { I.paraf(z, 0, 6); }, 'parafudr (AG)', 0.36], jen: [function (z) { z.C(SY, 0, 0, 5).T(0, -0.9, 1.7, 'G', { al: 'c', b: 1 }); }, 'jeneratör', 0.5], ats: [function (z) { z.R(KO, -5, -5, 10, 10).L(SY, 0, -4, -3, 3).C(SY, -3, 3.4, 0.5).C(SY, 3, 3.4, 0.5); }, 'transfer şalteri', 0.55], ups: [function (z) { z.R(SY, -5, -5, 10, 10).L(SY, -5, -5, 5, 5); }, 'kesintisiz güç kaynağı', 0.55], sur: [function (z) { z.R(SY, -3.4, -3, 6.8, 6).L(SY, -3.4, -3, 3.4, 3); }, 'sürücü / yumuşak yol v.', 0.55]
  };

  // ------------------------------------------------------------ yerleşim. Tali pano, sığdığı sürece beslendiği çıkışın altına bağlı çizilir; sığmayan ayrı blok olur
  function icerik(R, id) { var d = R.d[id], L = d.c.map(function (i) { return { id: i, w: ADIM }; }); if (d.spd) L.unshift({ spd: 1, w: ADIM }); if (id === 'adp' && R.kompCiz && R.kvar) L.push({ komp: 1, w: ADIM }); return L; }
  function tpl(L) { return PAY + L.reduce(function (a, c) { return a + c.w; }, 0); }
  function basGen(R, id) { var q = R.d[id].q, d = R.d[id]; return Math.min(100, 12 + Math.max(I.gen(q.kod || '', 2.4) * 1.08 + 2.5 + I.gen(q.ad || '', 1.8), I.gen(d.kablo || '', 1.7), 46)); }
  function bagla(R, b, W, H) {   // b.L içindeki panolara sırayla alt blok takılır; W: bloğun en çok genişliği, H: baranın altında kalan yükseklik
    b.L.forEach(function (c) {
      if (!c.id || R.d[c.id].tip !== 'pano' || !R.d[c.id].c.length) return; var fe = FE + ek(R, c.id), a = W - (tpl(b.L) - c.w) - 6; if (H - fe < ALT) return; var s = { id: c.id, L: icerik(R, c.id) }, en = Math.max(tpl(s.L), basGen(R, c.id)); if (en > a) return;
      bagla(R, s, a, H - fe); s.w = Math.max(tpl(s.L), basGen(R, c.id)); s.fe = fe; c.sub = s; c.w = Math.max(ADIM, s.w + 6);
    }); return b;
  }
  function derin(b) { return b.L.reduce(function (m, c) { return c.sub ? Math.max(m, c.sub.fe + derin(c.sub)) : m; }, ALT); }
  function yerlestir(p, R) {
    var uz = R.ayar.pafta === 'uzun', EN = uz ? UZUN : GN, SG = Math.floor((EN - PAY) / ADIM), B = [], S = [], bagli = {}, isle = function (b) { b.L.forEach(function (c) { if (c.sub) { bagli[c.id] = 1; isle(c.sub); } }); };
    TS.panolar(p).forEach(function (q) {
      if (bagli[q.id]) return; var id = q.id, ana = id === 'adp', c = icerik(R, id), ilk = true; if (!R.d[id].c.length && !ana) return;
      do {
        var m = c.splice(0, SG); if (c.length === 1 && m.length > 2) c.unshift(m.pop()); var bas = ana && ilk ? HK + (R.jen && q.jen ? 16 : 0) : HT2 + (ilk ? ek(R, id) : 0), b = { id: id, L: m, dev: !ilk, kay: ana && ilk, bas: bas };
        bagla(R, b, EN, HAV - bas); isle(b); b.w = Math.max(tpl(b.L), ilk ? (ana ? (R.jen ? 196 : 110) : 84) : 40); b.h = bas + derin(b); B.push(b); ilk = false;
      } while (c.length); B[B.length - 1].son = true;
    });
    var pf = null, raf = null; B.forEach(function (b) {
      if (raf && raf.x + b.w <= EN + 0.01 && b.h <= raf.h + 0.01) { b.x = raf.x; b.y = raf.y; raf.x += b.w + 6; pf.push(b); return; }
      var y = raf ? raf.y - raf.h - 3 : null; if (y == null || y - b.h < I.ICY - 1) { pf = []; S.push(pf); y = UST; } raf = { x: b.w + 6, y: y, h: b.h }; b.x = 0; b.y = y; pf.push(b);
    }); return S;
  }
  function kaydir(E, dx, en) {   // en: verilirse yalnız antet sütunu kayar, çerçeve uzar
    return E.map(function (e) { var c = Object.assign({}, e); if (en && e.t === 'R' && e.w > 300) { c.w += dx; return c; } if (en && (e.p ? e.p[0][0] : e.t === 'L' ? Math.min(e.x1, e.x2) : e.x) < I.AX - 0.5) return c; ['x', 'x1', 'x2', 'cx'].forEach(function (k) { if (c[k] != null) c[k] += dx; }); if (c.p) c.p = c.p.map(function (q) { return [q[0] + dx, q[1]]; }); return c; });
  }

  // ------------------------------------------------------------ zaman-akım eğrileri
  var RENK = ['#1D4ED8', '#C2410C', '#15803D', '#7C3AED'];
  function egriSec(R, id) {   // bir panonun eğri takımı: ana şalter, pano besleme şalteri, en büyük çıkış ve en büyük otomatik sigorta
    var D = R.d, d = D[id], L = id === 'adp' ? ['adp'] : [d.q.ust === 'adp' ? 'adp' : d.q.ust, id], c = d.c.filter(function (i) { return D[i].tip !== 'yedek'; }).sort(function (a, b) { return D[b].kr.In - D[a].kr.In; }), m = c.filter(function (i) { return D[i].kr.cih === 'MCB'; })[0];
    if (c[0]) L.push(c[0]); if (m && m !== c[0]) L.push(m); else if (c[1] && D[c[1]].kr.In < D[c[0]].kr.In) L.push(c[1]); return L.slice(0, 4);
  }
  function egriE(E, R, L, x0, y0, w, h, ad) {   // (x0, y0) sol alt köşe
    var z = Cz(E, 0, 0, 1), I0 = 1, I1 = 5, T0 = -2, T1 = 4, X = function (i) { return x0 + (Math.log(i) / Math.LN10 - I0) / (I1 - I0) * w; }, Y = function (t) { return y0 + (Math.log(t) / Math.LN10 - T0) / (T1 - T0) * h; }, i, n, D = R.d, id = L[L.length - 1], IZG = 'SEMA_TABLO', son = L.length > 1 ? D[D[id].q.ust].ik3 : D.adp.ik3;
    for (i = I0; i < I1; i++) for (n = 1; n < 10; n++) z.L(IZG, X(n * Math.pow(10, i)), y0, X(n * Math.pow(10, i)), y0 + h, { lw: n === 1 ? 0.12 : 0.04, c: n === 1 ? '#9AA3B2' : '#D5DAE3' }); for (i = T0; i < T1; i++) for (n = 1; n < 10; n++) z.L(IZG, x0, Y(n * Math.pow(10, i)), x0 + w, Y(n * Math.pow(10, i)), { lw: n === 1 ? 0.12 : 0.04, c: n === 1 ? '#9AA3B2' : '#D5DAE3' });
    z.R(HT, x0, y0, w, h); for (i = I0; i <= I1; i++) z.T(X(Math.pow(10, i)), y0 - 3.4, 1.7, i < 3 ? f(Math.pow(10, i)) + ' A' : f(Math.pow(10, i - 3)) + ' kA', { al: 'c' }); for (i = T0; i <= T1; i++) z.T(x0 - 1.2, Y(Math.pow(10, i)) - 0.6, 1.7, (i < 0 ? String(Math.pow(10, i)).replace('.', ',') : f(Math.pow(10, i))) + ' s', { al: 'r' });
    z.T(x0 + w / 2, y0 + h + 3, 2.4, ad, { al: 'c', b: 1 }); var sin = function (P) { var o = []; for (var j = 1; j < P.length; j++) { var a = P[j - 1], b = P[j], ax = Math.max(X(a[0]), x0), bx = Math.max(X(b[0]), x0); if (a[0] >= 1e5 && b[0] >= 1e5) continue; var ay = Y(Math.max(0.01, Math.min(1e4, a[1]))), by = Y(Math.max(0.01, Math.min(1e4, b[1]))); o.push([Math.min(ax, x0 + w), ay, Math.min(bx, x0 + w), by]); } return o; };
    var sat = [], CZ = [], kol = [], DL = []; L.forEach(function (k, j) {   // CZ: eğri parçaları, DL: yazılmış yazıların kutuları (yazı bunların boşluğuna konur)
      var r = D[k].kr, e = EK.egri(r, 1e5), c = RENK[j], ik = (k === 'adp' ? D.adp.ik3 : D[D[k].q.ust].ik3) * 1000; [e.alt, e.ust].forEach(function (P) { sin(P).forEach(function (q) { if (Math.min(q[0], q[2]) > X(Math.min(1e5, ik)) + 0.01) return; q[2] = Math.min(q[2], Math.max(X(ik), q[0])); z.L(SY, q[0], q[1], q[2], q[3], { lw: 0.35, c: c }); CZ.push([q[0], q[1], q[2], q[3], j]); }); });
      kol.push({ kp: e.ust, c: c, j: j });
      var us = j && L.indexOf(D[k].q.ust) >= 0 ? D[k].sec : null; sat.push([String(j + 1), D[k].q.kod || '', TS.krYazi(r) + (r.Ir && r.Ir < r.In - 1 ? ', ayar ' + f(r.Ir) + ' A' : ''), r.cih === 'MCB' ? r.eg + ' eğrisi' : r.cih === 'MKS' ? '13 x ' + fy(r.b) + ' A' : fy(r.mag) + ' x In' + (r.tsd ? ', ' + fy(r.tsd) + ' s' : ''), us ? (us.son === 'tam' ? 'tam' : us.son === 'yok' ? 'yok' : f(us.Is) + ' A\'e kadar') : '-']);
    });
    var kbl = null, kb = L.length > 1 && D[L[1]].tip === 'pano' ? L[1] : L[L.length - 1], d = D[kb]; if (d.isil && kb !== 'adp') { var p1 = [Math.sqrt(d.isil / 5), 5], p2 = [Math.sqrt(d.isil / 0.01), 0.01]; if (p2[0] > 1e5) { p2 = [1e5, d.isil / 1e10]; } if (p1[0] < 1e5) { kbl = { x1: X(p1[0]), y1: Y(p1[1]), x2: X(p2[0]), y2: Y(p2[1]), s: [(d.q.kod || '') + ' kablosu', (d.adet > 1 ? d.adet + 'x' : '') + fy(d.kes) + ' mm²'] }; z.L(KO, kbl.x1, kbl.y1, kbl.x2, kbl.y2, { lw: 0.3, d: 1 }); CZ.push([kbl.x1, kbl.y1, kbl.x2, kbl.y2, 'k']); } }
    var xi = X(son * 1000), yi = y0 + h * 0.62; z.L(KO, xi, y0, xi, yi, { lw: 0.25, d: 1 }); CZ.push([xi, y0, xi, yi, 'i']);
    // yazı, eğrilerin ve öbür yazıların kesmediği en yakın yere; çerçevenin dışına çıkmaz
    var degen = function (b, haric) { return CZ.reduce(function (t, c) { if (c[4] === haric) return t; var t0 = 0, t1 = 1; for (var m = 0; m < 2; m++) { var a = c[m], u = c[m + 2] - a, lo = b[m] - 0.4, hi = b[m + 2] + 0.4; if (Math.abs(u) < 1e-9) { if (a < lo || a > hi) return t; continue; } var p = (lo - a) / u, q = (hi - a) / u; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); if (t0 > t1) return t; } return t + 1; }, 0) + DL.filter(function (q) { return b[0] < q[2] + 0.4 && b[2] > q[0] - 0.4 && b[1] < q[3] + 0.4 && b[3] > q[1] - 0.4; }).length * 2 + (b[0] < x0 + 0.5 || b[2] > x0 + w - 0.5 || b[1] < y0 + 0.5 || b[3] > y0 + h - 0.5 ? 6 : 0); };
    var enIyi = function (A) { var en = null; A.forEach(function (a, i) { var p = a.n * 10 + i * 0.001 + (a.ek || 0); if (!en || p < en.p) en = { p: p, a: a }; }); return en && en.a; };
    kol.forEach(function (e) {   // eğri numarası: kılavuz çizgi + daire
      var T8 = [2500, 800, 250, 80][e.j], A = []; [1, 1.6, 0.62, 2.4, 0.4, 0.25].forEach(function (k) { var tt = T8 * k, xx = null; if (tt > 7000) return; for (i = 1; i < e.kp.length && xx == null; i++) if (e.kp[i - 1][1] >= tt && e.kp[i][1] <= tt) { var o9 = Math.log(tt / e.kp[i - 1][1]) / Math.log(e.kp[i][1] / e.kp[i - 1][1]); xx = X(e.kp[i - 1][0] * Math.pow(e.kp[i][0] / e.kp[i - 1][0], o9)); } if (xx == null) return; [5, 9, 14].forEach(function (u) { var ty = Y(tt), cx = xx + u + 2.2; A.push({ xx: xx, ty: ty, u: u, ek: A.length * 0.1, n: degen([cx - 2.2, ty - 2.2, cx + 2.2, ty + 2.2], null) + degen([xx + 0.6, ty - 0.05, xx + u, ty + 0.05], null) * 0.3 }); }); });
      var s = enIyi(A); if (!s) return; var cx = s.xx + s.u + 2.2; z.L(ET, s.xx, s.ty, s.xx + s.u, s.ty, { c: e.c }).C(ET, cx, s.ty, 2.2).T(cx, s.ty - 0.7, 1.9, String(e.j + 1), { al: 'c', b: 1 }); DL.push([cx - 2.2, s.ty - 2.2, cx + 2.2, s.ty + 2.2]); });
    var AI = [], gi = I.gen('Ik3 ' + f(son, 1) + ' kA', 1.7) * 1.08; [0, 5, 10, 16, 24, 34, 46, 60].forEach(function (u) { [xi + 0.8, xi - 0.8 - gi].forEach(function (x) { AI.push({ x: x, y: yi - 2 - u, ek: u * 0.1 }); }); }); [0.8, 3, 6, 10].forEach(function (u, k) { [Math.min(xi - gi / 2, x0 + w - 0.8 - gi), x0 + w - 0.8 - gi].forEach(function (x) { AI.push({ x: x, y: yi + u, ek: 0.5 + k * 0.3 + Math.max(0, Math.abs(x + gi / 2 - xi) - gi / 2) * 3 }); }); });
    AI.forEach(function (a) { a.b = [a.x, a.y, a.x + gi, a.y + 1.9]; a.n = degen(a.b, 'i'); }); var ei = enIyi(AI); z.T(ei.b[0], ei.b[1], 1.7, 'Ik3 ' + f(son, 1) + ' kA'); DL.push(ei.b);
    if (kbl) {   // kablo yazısı iki satır; çizginin yanında yer yoksa kısa kılavuz çizgiyle
      var AK = []; [kbl.s, kbl.s[0].split(' ').concat(kbl.s[1])].forEach(function (sat9, si) { var gk = Math.max.apply(null, sat9.map(function (q) { return I.gen(q, 1.7); })) * 1.1, yk = sat9.length * 1.25 - 0.2; [0, 0.05, 0.1, 0.16, 0.23, 0.31, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].forEach(function (u) { var x = kbl.x1 + (kbl.x2 - kbl.x1) * u, y = kbl.y1 + (kbl.y2 - kbl.y1) * u; [1.6, 4, 7, 11, 15, 20].forEach(function (d9) { [0, 5, -5, 10, -10].forEach(function (v) { [1, -1].forEach(function (sg) { var bx = sg > 0 ? x + d9 : x - d9 - gk, B = [bx, y + v - yk, bx + gk, y + v + yk], kv = d9 > 2 || v, uc = [sg > 0 ? B[0] - 0.4 : B[2] + 0.4, y + v]; AK.push({ sat: sat9, b: B, x: x, y: y, uc: kv ? uc : null, n: degen(B, null), ek: si * 1.5 + (d9 + Math.abs(v)) * 0.25 + (kv ? 0.8 + degen([Math.min(x, uc[0]), Math.min(y, uc[1]), Math.max(x, uc[0]), Math.max(y, uc[1])], 'k') * 1.5 : 0) }); }); }); }); }); });
      var ek = enIyi(AK); if (ek.uc) z.L(KO, ek.x, ek.y, ek.uc[0], ek.uc[1], { lw: 0.13 }); ek.sat.forEach(function (q, i9) { z.T(ek.b[0], ek.b[3] - 1.9 - i9 * 2.5, 1.7, q); }); DL.push(ek.b); }
    I.tablo(z, x0 - 4, y0 - 7, [7, 18, 36, 28, 33], ['No', 'Devre', 'Şalter', 'Ani açma', 'Üstüyle seçicilik'], sat, { h: 1.7 });
  }

  function takim(p, R, G) {
    if (!R || !R.d.adp) return []; G = G || {}; var P = {}, k; for (k in OP.ATR) P[k] = G[k] != null && G[k] !== '' ? String(G[k]) : OP.ATR[k]; P.bas1 = 'ELEKTRİK KUVVETLİ AKIM TESİSAT PROJESİ'; P.bas2 = (G.tesisCinsi || 'TESİS ALÇAK GERİLİM DAĞITIMI').toLocaleUpperCase('tr'); P.harYok = 1; P.seb = p.kay && p.kay.seb; if (!P.isAdi) P.isAdi = p.ad || 'Tesis'; if (P.bolge) P.bolge = '';
    var S = yerlestir(p, R), yer = {}, L = [], D = R.d, A = R.ayar, ac = function (v) { return v !== false && v !== 'false'; }; S.forEach(function (s, i) { var g = function (b) { if (!b.dev) yer[b.id] = i + 1; b.L.forEach(function (c) { if (c.sub) g(c.sub); }); }; s.forEach(g); });
    S.forEach(function (s, i) {
      var E = [], z = Cz(E, 0, 0, 1), vur = [], art = [], var9 = {}, enX = 0; z.T(X0, 280, 3, 'TEK HAT ŞEMASI', { b: 1 }).T(X0 + 42, 280, 1.9, '3 faz, 400/230 V, 50 Hz, ' + R.ayar.dagitim + ' düzeni');
      var bara = function (b, x1, yb, w, son) {
        z.R(HT, x1, yb, w, 0.9); enX = Math.max(enX, x1 + w); vur.push({ id: b.id, x: x1, y: yb - 2, w: w, h: b.bas ? b.bas + 4 : 20 }); if (son) art.push({ id: b.id, x: x1 + w, y: yb + 0.45 }); var cx = x1 + PAY;
        b.L.forEach(function (c) {
          var x = cx, i0 = E.length; cx += c.w; if (c.komp) { komp(z, R, x, yb); var9.kon = var9.knt = 1; return; } if (c.spd) { spdC(z, R, b.id, x, yb); var9.prf = 1; return; } var d = D[c.id], r = d.kr;
          if (c.sub) { var y2 = yb - c.sub.fe; bagliBas(z, R, c.id, x, yb, y2 + 0.9); renkle(E, i0, d); vur.push({ id: c.id, x: x - 5, y: y2 + 18, w: Math.min(40, c.w), h: c.sub.fe - 20 }); var9.yuk = 1; if (ek(R, c.id)) { if (d.ups) var9.ups = 1; if (d.q.jen) var9.ats = 1; } if (r.kak) var9.kak = 1; bara(c.sub, x - 5, y2, c.sub.w, true); return; }
          cikis(z, R, c.id, x, yb, d.tip === 'pano' ? yer[c.id] : 0); renkle(E, i0, d); if (d.tip === 'pano' && !d.c.length) art.push({ id: c.id, x: x + 5, y: yb - 31 - KL }); vur.push({ id: c.id, x: x - 5, y: yb - ALT, w: ADIM, h: ALT - 2 }); var9[{ motor: 'mot', ayd: 'ayd', priz: 'priz', genel: 'gen', sarj: 'sarj', pano: 'pan', yedek: 'kes' }[d.tip]] = 1; if (r.kak) var9.kak = 1; if (d.tip === 'motor') { if (r.yol === 'sur' || r.yol === 'yum') var9.sur = 1; else { var9.knt = 1; if (r.cih !== 'MKS') var9.ter = 1; } }
        });
      };
      s.forEach(function (b) {
        var yb = b.y - b.bas, x1 = X0 + b.x; bara(b, x1, yb, b.w, b.son);
        if (b.kay) { kaynak(z, R, P, x1 + 48, yb + 0.9); z.T(x1, yb + 10.5, 2.8, D.adp.q.kod || 'ADP', { b: 1 }).T(x1, yb + 6.8, 1.8, D.adp.q.ad || '').T(x1, yb + 3.4, 1.6, 'Kurulu ' + f(R.kurulu, 1) + ' kW, Ik3 ' + f(D.adp.ik3, 1) + ' kA').T(x1, yb + 14.8, 1.6, 'Talep ' + f(R.P, 1) + ' kW, ' + f(R.S, 1) + ' kVA'); if (R.jen) { var9.jen = 1; if (D.adp.q.jen) var9.ats = 1; } } else { blokBas(z, R, b, x1, yb + 0.9, D[b.id].q.ust && yer[D[b.id].q.ust] !== i + 1 ? yer[D[b.id].q.ust] : 0); if (!b.dev) { if (D[b.id].ups) var9.ups = 1; if (D[b.id].q.jen) var9.ats = 1; } }
        if (b.kay) { var9.at = 1; if (R.kay.tip === 'trafo') var9.top = 1; } else if (!b.dev) var9.yuk = 1; var9.kes = 1;
      });
      var N = ['TMŞ: termik manyetik kompakt şalter, MKŞ: motor koruma şalteri. Şalterin altındaki değer kesme kapasitesidir.', 'ΔU: ' + (R.ayar.du === 'hd' ? 'kaynaktan' : R.kay.tip === 'trafo' ? 'ana panodan (ayrı binada bina panosundan)' : 'bağlantı noktasından') + ' ölçülen toplam gerilim düşümü / sınırı. ' + (R.ayar.du === 'hd' ? 'Sınırlar TS HD 60364-5-52 G.52.1.' : 'Sınır aydınlatma ve prizde %1,5, diğer yüklerde %3 (İç Tesisler Yön. md. 57).'), 'Kablo akımları TS HD 60364-5-52 çizelgelerinden, ' + fy(R.ayar.th) + ' °C hava, ' + fy(R.ayar.tt) + ' °C toprak sıcaklığına ve kablo gruplarına göre.'];
      if (i === 0) N.push(R.qc > 0 ? 'Kompanzasyon ihtiyacı ' + f(R.qc, 1) + ' kVAr (cos φ ' + f(R.cos, 2) + ' → ' + fy(R.ayar.cos2) + '). ' + R.kompTip.ad + (R.kompTip.p ? ', p = %' + R.kompTip.p : '') + '.' : 'Talep gücünde kompanzasyon ihtiyacı çıkmadı.'); if (var9.prf) N.push('Parafudr bağlantı iletkenleri toplam 0,5 m\'yi geçmez.');
      var K = []; I.notlar(K, 'NOTLAR', N); I.lejant(K, ['kes', 'yuk', 'at', 'kak', 'knt', 'ter', 'sur', 'mot', 'ayd', 'priz', 'gen', 'sarj', 'pan', 'kon', 'prf', 'jen', 'ats', 'ups', 'top'].filter(function (q) { return var9[q]; }).map(function (q) { return LS[q]; })); var dx = Math.max(0, Math.ceil(enX - (I.AX - 3)));
      L.push({ ad: 'TEK HAT ŞEMASI' + (S.length > 1 ? ' ' + (i + 1) : ''), kisa: 'Tek hat' + (S.length > 1 ? ' ' + (i + 1) : ''), tur: 'sema', olcek: '-', dx: dx, E: E.concat(dx ? kaydir(K, dx) : K), vur: vur, art: art });
    });
    // tablo paftaları: satırlar yüksekliğe göre bölünür
    var tabloP = function (ad, kisa, tur, KW, BAS, sat, not) {
      var bol = [], h = 0, c = null, h9 = BAS.length > 12 ? 1.5 : 1.7; sat.forEach(function (r) { var n = Math.max.apply(null, r.map(function (q, j) { return I.sar(q, h9, KW[j] - 1.6).length || 1; })), t = n * h9 * 1.55 + 1.5; if (!c || h + t > 236) { c = []; bol.push(c); h = 0; } c.push(r); h += t; });
      bol.forEach(function (s, i) { var E = [], z = Cz(E, 0, 0, 1); I.tablo(z, X0 - 1, 279, KW, BAS, s, { ad: ad + (bol.length > 1 ? ' (' + (i + 1) + '/' + bol.length + ')' : ''), h: h9 }); if (i === bol.length - 1 && not) I.notlar(E, not[0], not[1]); L.push({ ad: ad + (bol.length > 1 ? ' ' + (i + 1) : ''), kisa: kisa + (bol.length > 1 ? ' ' + (i + 1) : ''), tur: tur, olcek: '-', E: E, vur: [] }); });
    };
    tabloP('HESAP CETVELİ', 'Cetvel', 'cetvel', [13, 34, 13, 13, 10, 12, 9, 27, 10, 43, 10, 12, 11, 12, 10, 11, 11, 11], TS.BAS, TS.cetvel(R).map(function (s) { return s.h.map(function (v, j) { return typeof v === 'number' ? f(v, TS.OND[j]) : v == null ? '' : v; }); }), ['ÖZET', ozet(R).map(function (q) { return q[0] + ': ' + q[1]; })]);
    if (ac(A.pfKor)) {
      tabloP('KORUMA, I²t VE SEÇİCİLİK CETVELİ', 'Koruma', 'koruma', [17, 40, 16, 27, 24, 16, 17, 35, 32, 22, 24], TS.KBAS, TS.korumaC(R).map(function (s) { return s.h; }), ['AÇIKLAMA', TS.korumaNot(R)]);
      if (R.jen || R.ups.length || TS.panolar(p).some(function (q) { return D[q.id].spd; }) || R.har.thd > 0) { var E = [], z = Cz(E, 0, 0, 1), y = 274, sut = 0; z.T(X0, 280, 3, 'KAYNAK, PARAFUDR VE HARMONİK HESAPLARI', { b: 1 }); TS.kaynakC(p, R).forEach(function (t) { var gx = t.g.reduce(function (a, b) { return a + b; }, 0), hh = 12 + t.s.reduce(function (a, r) { return a + Math.max.apply(null, r.map(function (q, j) { return I.sar(q, 1.7, t.g[j] - 1.6).length || 1; })) * 2.64 + 1.5; }, 0); if (y - hh < I.ICY + 4) { if (sut) return; sut = 1; y = 274; } y = I.tablo(z, X0 + sut * 136, y, t.g, t.b, t.s, { ad: t.ad, h: 1.7 }) - 5; }); L.push({ ad: 'KAYNAK VE PARAFUDR HESAPLARI', kisa: 'Kaynaklar', tur: 'kaynak', olcek: '-', E: E, vur: [] }); }
    }
    if (ac(A.pfEgri)) { var PL = TS.panolar(p).map(function (q) { return q.id; }).filter(function (id) { return egriSec(R, id).length > 1 && D[id].c.some(function (c) { return D[c].tip !== 'yedek'; }); }), np = Math.ceil(PL.length / 2); for (var ei = 0; ei < np; ei++) { var E2 = [], z2 = Cz(E2, 0, 0, 1); z2.T(X0, 280, 3, 'ZAMAN – AKIM EĞRİLERİ VE SEÇİCİLİK', { b: 1 }); PL.slice(ei * 2, ei * 2 + 2).forEach(function (id, j) { egriE(E2, R, egriSec(R, id), X0 + 13 + j * 137, 62, 116, 205, (D[id].q.kod || '') + ' ' + (D[id].q.ad || '')); }); I.notlar(E2, 'AÇIKLAMA', ['Her şalterin iki çizgisi açma bandının alt ve üst sınırıdır. Üstteki şalterin bandı alttakinin sağında kaldıkça yalnız arızalı devre açar.', 'Otomatik sigorta sınırları TS EN 60898-1, kompakt şalterin aşırı akım noktaları TS EN 60947-2\'dendir; ara bölümler tipiktir. Kesin seçicilik imalatçı tablolarından doğrulanır.', 'Kırık kırmızı eğik çizgi kablonun kısa devre dayanımı (k²S², en çok 5 s), dik çizgi panodaki en büyük kısa devre akımıdır.']); L.push({ ad: 'ZAMAN-AKIM EĞRİLERİ' + (np > 1 ? ' ' + (ei + 1) : ''), kisa: 'Eğriler' + (np > 1 ? ' ' + (ei + 1) : ''), tur: 'egri', olcek: '-', E: E2, vur: [] }); } }
    if (ac(A.pfPano)) PG.paftalar(p, R).forEach(function (q) { L.push(q); });
    L.forEach(function (q, i) { q.no = i + 1; q.W = OP.W + (q.dx || 0); var A = []; I.antet(A, P, q.ad, q.olcek, i + 1, L.length); q.E = (q.dx ? kaydir(A, q.dx, true) : A).concat(q.E); }); return L;
  }
  function renkle(E, i0, d) { for (var i = i0; i < E.length; i++) if (E[i].k === HT) E[i].dr = d.durum; }
  function ozet(R) {
    var k = R.kay, d = R.d.adp; return [['Kurulu güç', f(R.kurulu, 1) + ' kW'], ['Talep gücü', f(R.P, 1) + ' kW, ' + f(R.S, 1) + ' kVA, cos φ ' + f(R.cos, 2)], ['Talep akımı', f(R.Ib) + ' A (R ' + f(d.If[0]) + ', S ' + f(d.If[1]) + ', T ' + f(d.If[2]) + ')'], k.tip === 'trafo' ? ['Trafo', f(k.S) + ' kVA, uk %' + fy(k.uk) + (k.ukOto ? ' (varsayılan)' : '') + ', Pk ' + fy(k.pk) + ' kW' + (k.pkOto ? ' (varsayılan)' : '') + ', yük %' + f(k.yuk)] : ['Besleme', 'AG şebeke, Ik3 ' + f(k.ik3, 1) + ' kA' + (k.ikOto ? ' (varsayılan)' : '')], ['Kaynakta kısa devre', 'Ik3 ' + f(k.ik3, 2) + ' kA, ip ' + f(k.ip, 1) + ' kA'], ['Ana pano barası', 'Ik3 ' + f(d.ik3, 2) + ' kA, Ik1 ' + f(d.ik1 / 1000, 2) + ' kA'], ['Kompanzasyon', R.qc > 0 ? f(R.qc, 1) + ' kVAr gerekli, seçilen ' + fy(R.kvar) + ' kVAr' + (R.kademe ? ' (' + R.kademe.n + ' kademe)' : '') : 'gerekmiyor']];
  }
  // ekrandaki ekleme menüsü için yük sembolü (öğe listesi)
  function sembol(t) { var E = [], q = LS[{ motor: 'mot', ayd: 'ayd', priz: 'priz', genel: 'gen', sarj: 'sarj', pano: 'pan', yedek: 'kes' }[t]]; q[0](Cz(E, 0, 0, 1)); return E; }
  function yanYana(L) { var E = [], x = 0; L.forEach(function (p) { kaydir(p.E, x).forEach(function (e) { E.push(e); }); x += (p.W || OP.W) + 30; }); return E; }
  var api = { sembol: sembol, takim: takim, yerlestir: yerlestir, ozet: ozet, yanYana: yanYana, egriE: egriE, egriSec: egriSec, W: OP.W, H: OP.H };
  if (nd) module.exports = api; else root.TuelsanTesisPafta = api;
})(typeof window !== 'undefined' ? window : this);
