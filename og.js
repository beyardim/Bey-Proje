/* Orta Gerilim (v206): trafo merkezi hesabı, tek hat şeması, malzeme listesi. DOM'suz, Node'da test edilir (test_v206.js).
   Her sonuç kaynağını taşır. durum: 'kaynak' (belgede yazan değer/kural), 'hesap' (formülle), 'varsayım' (kaynağı bulunamadı ya da ön seçim, projede kesinleşir). */
(function (root) {
  'use strict';
  var KR = typeof require === 'function' && typeof module !== 'undefined' ? require('./kurallar.js') : root.TuelsanKural;
  var K = {
    pano: 'TEDAŞ-MLZ/2003-006 (AG dağıtım panoları)',
    trafo: 'TEDAŞ-MLZ/99-032.E (hermetik OG/AG trafo)',
    sigorta: 'TEDAŞ OG sigorta şartnamesi (anma akımı dizisi, 36 kV)',
    topr: 'Elektrik Tesislerinde Topraklamalar Yönetmeliği',
    itu: 'İTÜ topraklama ders notu (34,5 kV örnekleri)',
    megep: 'MEGEP YG Tesis Proje ve Şemaları',
    megepTm: 'MEGEP Transformatör Merkezleri',
    sedas: 'SEDAŞ AG pano teknik şartnamesi',
    secim: 'Trafolarda teçhizat seçim tablosu (Güleç Mühendislik)',
    vatan: 'Vatan Kablo YVV (NYY), 3-4 damar havada',
    iec: 'IEC 60909-0', ieee: 'IEEE 80 (Schwarz) / BS 7430', dizi: 'IEC 60947-2 anma akımı dizisi'
  };
  var UM = [[34.5, 36], [31.5, 36], [15.8, 17.5], [10.5, 12], [6.3, 7.2]];
  // [kVA, ana bara A, ana şalter A (null: şartname metninden okunamadı), akım trafosu, bara kesiti, pano girişi kısa devre etken kA / tepe kA]
  var PANO = [[50, 72, 80, '100/5', '20x3', 2, 3], [100, 145, 160, '200/5', '20x3', 4, 6], [160, 230, 250, '300/5', '20x5', 6, 10], [250, 360, 400, '400/5', '30x5', 9, 15], [400, 580, 630, '600/5', '40x10', 15, 30],
    [630, 910, null, '1000/5', '60x10', 23, 48], [800, 1155, null, '1200/5', '80x10', 19, 38], [1000, 1445, null, '1600/5', '100x10', 24, 50], [1250, 1800, null, '2000/5', '120x10', 30, 63], [1600, 2312, null, '2500/5', '2x(100x10)', 38, 80]];
  // [kVA, P0, Pk] W
  var KAYIP36 = [[50, 105, 825], [100, 170, 1375], [160, 242, 1925], [250, 345, 2585], [400, 495, 3575], [630, 690, 5060], [800, 750, 6600]];
  var KAYIP17 = [[50, 90, 750], [100, 145, 1250], [160, 210, 1750], [250, 300, 2350], [400, 430, 3250], [630, 600, 4600], [800, 650, 6000]];
  var OGSIG = [2, 4, 6.3, 10, 16, 20, 25, 31.5, 40, 50, 63, 80, 100, 125, 160, 200];
  var OGSIG_TABLO = { 36: { 50: 6.3, 100: 6.3, 160: 10, 250: 10, 400: 16 }, 17.5: { 50: 6.3, 100: 10, 160: 16, 250: 20 }, 12: { 50: 6.3, 100: 16, 160: 25, 250: 31.5 } };
  var SABIT = { 50: 1.5, 100: 2.5, 160: 3.5, 250: 5 };
  var SALTER = [80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200];
  var UTP = { '0.15': 600, '0.2': 500, '0.5': 200, uzun: 75 };
  var OGKESIT = [35, 50, 70, 95, 120, 150, 185, 240, 300];
  var VARS = { tip: 'direk', talepKW: '', cos: 0.95, yuklenme: 100, trafo: '', Un: 34.5, skq: 500, uk: '', topTip: 'ayri', rn: 20, tHata: '0.2', rho: 100, cubukL: 2, cubukCap: 20, aralik: 4, nKoruma: '', nIsletme: '', reOlcum: '', rbOlcum: '', agL: 15, cikis: 4, ogKablo: false, ogL: 100, ogMalz: 'Al', ogSure: 1 };

  function num(v) { if (typeof v === 'number') return isFinite(v) ? v : 0; var s = String(v == null ? '' : v).trim(); if (/^\d{1,3}(\.\d{3})+,\d+$/.test(s)) s = s.replace(/\./g, ''); var n = parseFloat(s.replace(',', '.')); return isFinite(n) ? n : 0; }
  function f(n, d) { return Number(n).toLocaleString('tr-TR', { minimumFractionDigits: d == null ? 0 : d, maximumFractionDigits: d == null ? 0 : d }); }
  function fy(n) { return Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 2 }); }
  function ust(dizi, x) { for (var i = 0; i < dizi.length; i++) if (dizi[i] >= x - 1e-9) return dizi[i]; return null; }
  function bul(T, k) { for (var i = 0; i < T.length; i++) if (T[i][0] === k) return T[i]; return null; }

  // çubuk grubu + çubukları bağlayan şerit. Çubuk: R1 = ρ/(2πL)·ln(4L/d); düz sıra ek katsayısı λ = 2·Σ(1/k), k = 2..n (BS 7430); şerit ve ortak direnç: IEEE 80 Schwarz
  function toprak(rho, L, d, a, n) {
    var R1 = rho / (2 * Math.PI * L) * Math.log(4 * L / d), l = 0; for (var k = 2; k <= n; k++) l += 2 / k;
    var Rc = R1 / n * (1 + l * rho / (2 * Math.PI * R1 * a)); if (n < 2) return { R1: R1, Rc: R1, Rs: null, R: R1, serit: 0 };
    var Ls = (n - 1) * a, b = 0.015, Rs = rho / (Math.PI * Ls) * Math.log(2 * Ls / b), Rm = Rs - rho / (Math.PI * Ls) * (Math.log(L / b) - 1);
    var R = (Rs * Rc - Rm * Rm) / (Rs + Rc - 2 * Rm); if (!(R > 0) || R > Rc) R = Rc;
    return { R1: R1, Rc: Rc, Rs: Rs, R: R, serit: Ls };
  }
  function cubukSay(g, hedef) { for (var n = 1; n <= 80; n++) if (toprak(g.rho, g.cubukL, g.cubukCap / 1000, g.aralik, n).R <= hedef) return n; return null; }

  function hesapla(G0) {
    var g = {}, k; for (k in VARS) g[k] = G0 && G0[k] != null && G0[k] !== '' ? G0[k] : VARS[k];
    ['talepKW', 'cos', 'yuklenme', 'trafo', 'Un', 'skq', 'uk', 'rn', 'rho', 'cubukL', 'cubukCap', 'aralik', 'nKoruma', 'nIsletme', 'reOlcum', 'rbOlcum', 'agL', 'cikis', 'ogL', 'ogSure'].forEach(function (q) { g[q] = num(g[q]); });
    g.cos = Math.min(1, g.cos || 0.95); g.yuklenme = Math.min(100, g.yuklenme || 100); g.cikis = Math.max(1, Math.min(8, Math.round(g.cikis)));
    var R = { g: g, kont: [], bolum: [], K: K }, B;
    var bolum = function (ad) { B = { ad: ad, s: [] }; R.bolum.push(B); };
    var s = function (ad, deger, islem, kaynak, durum) { B.s.push({ ad: ad, deger: deger, islem: islem || '', kaynak: kaynak || '', durum: durum || 'hesap' }); };
    var kont = function (sev, ad, acik, kaynak) { R.kont.push({ sev: sev, ad: ad, acik: acik, kaynak: kaynak || '' }); };
    var gecersiz = ['skq', 'rho', 'cubukL', 'cubukCap', 'aralik', 'rn'].filter(function (q) { return !(g[q] > 0); });
    if (gecersiz.length) { R.eksik = 'Sıfırdan büyük olmalı: ' + gecersiz.map(function (q) { return { skq: 'şebeke kısa devre gücü', rho: 'toprak özdirenci', cubukL: 'çubuk boyu', cubukCap: 'çubuk çapı', aralik: 'çubuk aralığı', rn: 'OG nötr direnci' }[q]; }).join(', ') + '.'; return R; }

    // 1. trafo gücü
    var S = 0, ger = 0;
    if (g.talepKW > 0) { ger = g.talepKW / g.cos / (g.yuklenme / 100); }
    var oto = ger > 0 ? ust(PANO.map(function (q) { return q[0]; }), ger) : null;
    S = g.trafo || oto || 0;
    if (!S) { R.eksik = ger > 0 ? 'Gereken güç ' + f(ger, 1) + ' kVA: tek trafoda 1600 kVA aşılıyor. Yükü birden fazla trafoya bölün.' : 'Talep gücünü (kW) girin ya da trafo gücünü seçin.'; return R; }
    var P = bul(PANO, S); R.S = S; R.oto = oto; R.gereken = ger; R.pano = P;
    var Um = bul(UM, g.Un) ? bul(UM, g.Un)[1] : 36; R.Um = Um;
    bolum('Trafo seçimi');
    if (ger > 0) {
      s('Gereken görünür güç', f(ger, 1) + ' kVA', f(g.talepKW, 1) + ' kW / ' + f(g.cos, 2) + (g.yuklenme < 100 ? ' / %' + f(g.yuklenme) + ' yüklenme' : ''), K.megep);
      R.dolu = g.talepKW / g.cos / S * 100;
      s('Seçilen trafo', f(S) + ' kVA', g.trafo ? 'elle seçildi' + (oto ? ' (hesaptan ' + f(oto) + ' kVA)' : '') : 'bir üst standart güç', K.trafo, 'kaynak');
      s('Yüklenme', '%' + f(R.dolu, 1), 'talep / trafo gücü');
      if (R.dolu > 100) kont('KRİTİK', 'Trafo gücü', 'Seçilen ' + f(S) + ' kVA talebi karşılamıyor (%' + f(R.dolu, 1) + '). En az ' + (oto ? f(oto) + ' kVA' : 'iki trafo') + ' gerekir.', K.megep);
    } else s('Seçilen trafo', f(S) + ' kVA', 'elle seçildi', K.trafo, 'kaynak');
    var ky = bul(Um > 17.5 ? KAYIP36 : KAYIP17, S), uk = g.uk > 0 ? g.uk : (S >= 800 ? 6 : 4), pk;
    if (ky) { pk = ky[2]; s('Boşta / yükte kayıp', f(ky[1]) + ' W / ' + f(ky[2]) + ' W', 'en büyük değerler', K.trafo, 'kaynak'); }
    else { var kt = KR.tablo('trafo.liste').filter(function (q) { return q[0] === S; })[0]; pk = kt ? kt[1] : 10 * S; s('Yükte kayıp', f(pk) + ' W', 'trafo kataloğuyla değiştirin', 'Dağıtım trafosu katalogları', 'varsayım'); }
    R.uk = uk; R.pk = pk;
    s('Kısa devre gerilimi uk', '%' + fy(uk), g.uk > 0 ? 'elle girildi' : '630 kVA\'ya kadar %4, üstünde %6', K.pano, g.uk > 0 ? 'hesap' : 'kaynak');
    R.baglanti = S <= 160 ? 'Yzn11' : 'Dyn11';
    s('Bağlantı grubu', R.baglanti, '160 kVA ve altı Yzn11, üstü Dyn11', 'Yaygın uygulama; sipariş belgesiyle doğrulayın', 'varsayım');
    if (g.tip === 'direk') {
      if (S > 400) kont('KRİTİK', 'Merkez tipi', 'Direk tipi trafo merkezi 400 kVA\'ya kadar kurulur. ' + f(S) + ' kVA için beton köşk seçin.', K.megepTm);
      else { R.direkEk = S <= 250 ? 300 : 500; kont('BİLGİ', 'Trafo direği', 'Direk seçiminde hat kuvvetlerine trafo için ' + R.direkEk + ' kg eklenir. Direk mekanik hesabı bu sürümde yok.', K.megep); }
    }

    // 2. akımlar
    bolum('Anma akımları');
    var I1 = S / (Math.sqrt(3) * g.Un), I2 = S / (Math.sqrt(3) * 0.4); R.I1 = I1; R.I2 = I2;
    s('OG anma akımı', f(I1, 2) + ' A', f(S) + ' / (√3 × ' + fy(g.Un) + ')'); s('AG anma akımı', f(I2, 1) + ' A', f(S) + ' / (√3 × 0,4)');

    // 3. OG tarafı
    bolum('OG tarafı');
    var ts = (OGSIG_TABLO[Um] || {})[S]; var sg = ust(OGSIG, 2 * I1); R.ogSig = ts || (sg ? Math.max(6.3, sg) : 0); R.ogSigDurum = ts ? 'kaynak' : 'varsayım';
    if (!R.ogSig) { s('OG koruması', 'kesici + koruma rölesi', '2 × ' + f(I1, 1) + ' A, 200 A\'lik en büyük sigortayı aşıyor', K.sigorta, 'varsayım'); kont('KRİTİK', 'OG koruması', 'Bu akım için sigorta yetmiyor; trafo kesici ve röleyle korunmalı. Kesici ve röle ayarı bu sürümde hesaplanmıyor.', K.sigorta); }
    else { s('OG sigortası', fy(R.ogSig) + ' A, ' + fy(Um) + ' kV', ts ? (S === 400 ? '400 kVA keşif örneği' : f(S) + ' kVA satırı') : 'ön seçim: 2 × ' + f(I1, 2) + ' A üstündeki ilk değer', ts ? (S === 400 ? K.megep + ' (keşif örneği)' : K.secim) : K.sigorta, R.ogSigDurum);
    kont(ts ? 'BİLGİ' : 'UYARI', 'OG sigortası', (ts ? '' : 'Bu güç ve gerilim için kaynaklı bir tablo değeri bulunamadı; ' + fy(R.ogSig) + ' A yalnız ön seçimdir. ') + 'Kesin değeri sigorta üreticisinin trafo seçim cetvelinden alın; TEDAŞ şartnamesi de bu cetveli üreticiden ister.', K.sigorta); }
    s('OG ayırıcısı', fy(Um) + ' kV, ' + (g.tip === 'direk' ? '400 A, toprak bıçaklı' : '630 A yük ayırıcısı'), g.tip === 'direk' ? 'direk tipi merkez keşfi' : 'köşk OG hücresi', g.tip === 'direk' ? K.megep : 'TEDAŞ-MLZ/2020-069 (kompakt merkez)', 'kaynak');
    s('OG parafudr', '3 adet, ' + fy(Um) + ' kV, 5 kA metaloksit', Um === 36 ? '' : 'keşif örneği 36 kV içindir', K.megep + ' (keşif örneği)', Um === 36 ? 'kaynak' : 'varsayım');
    R.ik1 = g.skq / (Math.sqrt(3) * g.Un);
    s('OG kısa devre akımı', f(R.ik1, 1) + ' kA', f(g.skq) + ' MVA / (√3 × ' + fy(g.Un) + ')', 'Kısa devre gücü dağıtım şirketinden alınır', num(G0 && G0.skq) > 0 && num(G0.skq) !== 500 ? 'hesap' : 'varsayım');
    if (!(num(G0 && G0.skq) > 0) || num(G0.skq) === 500) kont('UYARI', 'Şebeke kısa devre gücü', '500 MVA varsayıldı. Bağlantı noktasındaki değeri SEDAŞ\'tan alıp yazın.');
    if (R.ik1 > 16) kont('UYARI', 'OG teçhizatı', 'OG kısa devre akımı ' + f(R.ik1, 1) + ' kA. Teçhizatın kısa süreli dayanımı (12,5 / 16 / 25 kA) bu değerin üstünde seçilmeli.', 'TEDAŞ-MLZ/96-017');
    if (g.ogKablo && g.ogL > 0) {
      var kk = g.ogMalz === 'Cu' ? 143 : 94, smin = R.ik1 * 1000 * Math.sqrt(g.ogSure || 1) / kk, os = ust(OGKESIT, smin); R.ogSmin = smin; R.ogKesit = os;
      s('OG kablosu en küçük kesiti', f(smin, 1) + ' mm²', f(R.ik1, 1) + ' kA × √' + fy(g.ogSure || 1) + ' s / ' + kk, 'IEC 60949, XLPE yalıtkan 90 → 250 °C');
      s('OG kablosu', os ? '3x(1x' + os + ') mm² XLPE ' + g.ogMalz + ', ' + f(g.ogL) + ' m' : 'tek kablo yetmiyor', 'kısa devreye göre üst kesit; akım ' + f(I1, 1) + ' A', 'Kesiti dağıtım şirketi standardıyla karşılaştırın', 'varsayım');
      if (os) { var ro = (g.ogMalz === 'Cu' ? 1 / 56 : 1 / 35) / os * 1000, du = Math.sqrt(3) * I1 * g.ogL / 1000 * (ro * g.cos + 0.12 * Math.sqrt(1 - g.cos * g.cos)) / (g.Un * 1000) * 100; R.ogDu = du; s('OG kablosunda gerilim düşümü', '%' + f(du, 3), 'sınır %7', K.megep); if (du > 7) kont('KRİTİK', 'OG gerilim düşümü', '%' + f(du, 2) + ', sınır %7.', K.megep); }
      else kont('KRİTİK', 'OG kablosu', 'Kısa devre için ' + f(smin) + ' mm² gerekiyor. Koruma açma süresini ve kısa devre gücünü gözden geçirin.');
    }

    // 4. AG tarafı
    bolum('AG tarafı');
    var U = 400, c = 1.1, ZQ = c * U * U / (g.skq * 1000), XQ = 0.995 * ZQ, RQ = 0.1 * XQ, ZT = uk / 100 * U * U / S, RT = pk * U * U / (S * S * 1000), XT = Math.sqrt(Math.max(0, ZT * ZT - RT * RT)), Z = Math.sqrt(Math.pow(RQ + RT, 2) + Math.pow(XQ + XT, 2));
    R.ik2 = c * U / (Math.sqrt(3) * Z); var kap = 1.02 + 0.98 * Math.exp(-3 * (RQ + RT) / (XQ + XT)); R.ip2 = kap * Math.SQRT2 * R.ik2;
    s('AG kısa devre akımı (trafo çıkışı)', f(R.ik2, 1) + ' kA', 'c = 1,1; Z = ' + f(Z, 2) + ' mΩ; tepe ' + f(R.ip2, 1) + ' kA', K.iec);
    R.salter = P[2] || ust(SALTER, I2);
    s('Ana şalter', '3x' + f(R.salter) + ' A termik manyetik', 'termik ayar en çok ' + f(I2) + ' A', P[2] ? K.pano : K.dizi, P[2] ? 'kaynak' : 'hesap');
    s('Şalter kesme kapasitesi', '50 kA (Ics = %100 Icu)', 'hesaplanan ' + f(R.ik2, 1) + ' kA', K.sedas, 'kaynak');
    if (R.ik2 > 50) kont('KRİTİK', 'Kesme kapasitesi', 'AG kısa devre akımı 50 kA üstünde.', K.sedas);
    s('Ana bara', f(P[1]) + ' A, ' + P[4] + ' mm² bakır', f(S) + ' kVA pano', K.pano, 'kaynak'); s('Akım trafosu', '3 adet ' + P[3] + ' A', f(S) + ' kVA pano', K.pano, 'kaynak');
    R.panoTip = g.tip === 'direk' && S <= 160 ? 'direk tipi' : g.tip === 'direk' ? 'harici kaide tipi' : 'köşk içi (dahili)';
    s('AG pano', R.panoTip + ', ' + f(S) + ' kVA', 'direk tipi pano 160 kVA\'ya kadar', K.pano, 'kaynak');
    if (g.tip === 'direk' && S > 160 && S <= 400) kont('BİLGİ', 'AG pano', 'Trafo direkte olsa da ' + f(S) + ' kVA pano direğe asılmaz; yerde kaideli harici pano kullanılır.', K.pano);
    var kb = null, VT = KR.tablo('kablo.vatan.yvv').filter(function (q) { return q[0] >= 25; });
    [1, 2].some(function (n) { return VT.some(function (q) { if (n === 2 && q[0] > 240) return false; if (n === 1 && q[0] > 240) return false; if (q[3] * n >= I2) { kb = { n: n, S: q[0], N: q[5], iz: q[3] * n }; return true; } }); });
    R.kablo = kb;
    if (kb) {
      R.kabloYazi = (kb.n > 1 ? kb.n + '(3x' + kb.S + '+' + kb.N + ')' : '3x' + kb.S + '+' + kb.N) + ' mm² NYY';
      s('Trafo – pano kablosu', R.kabloYazi, 'Iz = ' + f(kb.iz) + ' A ≥ ' + f(I2) + ' A', K.vatan);
      R.agDu = Math.sqrt(3) * I2 * g.agL * (g.cos / (56 * kb.S * kb.n) + 0.00008 / kb.n * Math.sqrt(1 - g.cos * g.cos)) / 400 * 100;
      s('Bu kabloda gerilim düşümü', '%' + f(R.agDu, 2), f(g.agL) + ' m, tam yükte');
      if (kb.n > 1) kont('BİLGİ', 'Paralel kablo', 'İki kablo yan yana değerse taşıma kapasitesi düşer; aralıklı döşeyin ya da bir üst kesiti seçin.', K.vatan);
    } else { s('Trafo – pano bağlantısı', 'bara ya da tek damarlı kablo', 'iki paralel çok damarlı kablo ' + f(I2) + ' A\'ye yetmiyor', K.vatan, 'varsayım'); kont('UYARI', 'Trafo – pano bağlantısı', f(I2) + ' A için bara ya da tek damarlı kablo hesabı ayrıca yapılmalı.'); }
    R.sabit = SABIT[S] || Math.round(0.02 * S * 2) / 2;
    s('Sabit kondansatör', fy(R.sabit) + ' kVAr', SABIT[S] ? f(S) + ' kVA satırı' : 'trafo gücünün %2\'si, boşta akımla doğrulayın', SABIT[S] ? K.secim : '', SABIT[S] ? 'kaynak' : 'varsayım');
    s('AG parafudr', '1 takım, pano içinde', 'toprağa uzaklık en çok 50 cm', K.sedas, 'kaynak');

    // 5. topraklama
    bolum('Topraklama');
    var Utp = UTP[g.tHata] || 75, U0 = 1.1 * g.Un * 1000 / Math.sqrt(3), birlesik = g.topTip === 'birlesik'; R.Utp = Utp;
    var sinirU = birlesik ? 2 * Utp : 4 * Utp, reMax = sinirU * g.rn / (U0 - sinirU); if (!(reMax > 0)) reMax = 99; R.reMax = reMax;
    var hedef = Math.min(birlesik ? 2 : 4, reMax); R.hedef = hedef;
    var nk = Math.round(g.nKoruma) || (g.reOlcum > 0 ? 0 : cubukSay(g, hedef)); R.nkOto = !Math.round(g.nKoruma);
    var tk = toprak(g.rho, g.cubukL, g.cubukCap / 1000, g.aralik, nk || 80), RE = g.reOlcum > 0 ? g.reOlcum : tk.R; R.RE = RE; R.nk = nk || (g.reOlcum > 0 ? 0 : 80); R.tk = tk;
    if (!g.reOlcum) s('Tek çubuk direnci', f(tk.R1, 1) + ' Ω', 'ρ = ' + f(g.rho) + ' Ω·m, L = ' + fy(g.cubukL) + ' m, d = ' + fy(g.cubukCap) + ' mm', 'RE = ρ/(2πL)·ln(4L/d), ' + K.itu);
    s((birlesik ? 'Birleşik topraklama' : 'Koruma topraklaması') + ' direnci', f(RE, 2) + ' Ω', g.reOlcum > 0 ? 'ölçülen değer' : R.nk + ' çubuk + ' + f(tk.serit) + ' m şerit, ' + fy(g.aralik) + ' m arayla düz sıra', g.reOlcum > 0 ? '' : K.ieee);
    var IE = U0 / (g.rn + RE), UE = IE * RE; R.IE = IE; R.UE = UE;
    s('OG toprak hatası akımı', f(IE) + ' A', '1,1 × ' + fy(g.Un) + ' kV / (√3 × (' + fy(g.rn) + ' + ' + f(RE, 2) + '))', K.itu, g.Un === 34.5 ? 'hesap' : 'varsayım');
    s('Topraklama gerilimi UE', f(UE) + ' V', f(IE) + ' A × ' + f(RE, 2) + ' Ω');
    s('İzin verilen dokunma gerilimi UTp', f(Utp) + ' V', g.tHata === 'uzun' ? 'uzun süreli hata' : 'hata ' + fy(+g.tHata) + ' s içinde kesilirse', K.topr + ' Şekil-6' + (g.tHata === 'uzun' ? '' : '; sayı ' + K.itu), 'kaynak');
    if (g.Un !== 34.5) kont('UYARI', 'OG nötr direnci', fy(g.Un) + ' kV şebekede nötrün nasıl topraklandığı bölgeye göre değişir. ' + fy(g.rn) + ' Ω değerini dağıtım şirketinden doğrulayın.', K.itu);
    if (birlesik) {
      if (UE <= 2 * Utp) kont('UYGUN', 'Birleşik topraklama', 'UE = ' + f(UE) + ' V ≤ 2 × UTp = ' + f(2 * Utp) + ' V. Bu sınır, AG şebekede PEN birden çok noktada topraklıysa geçerlidir; tek noktadaysa sınır ' + f(Utp) + ' V olur.', K.itu);
      else kont('KRİTİK', 'Birleşik topraklama', 'UE = ' + f(UE) + ' V, 2 × UTp = ' + f(2 * Utp) + ' V sınırını aşıyor. Koruma ve işletme topraklamasını ayırın ya da direnci ' + f(reMax, 2) + ' Ω altına indirin.', K.itu);
    } else {
      if (UE <= 2 * Utp) kont('UYGUN', 'Koruma topraklaması', 'UE = ' + f(UE) + ' V ≤ 2 × UTp = ' + f(2 * Utp) + ' V. Ek önlem gerekmez.', K.topr);
      else if (UE <= 4 * Utp + 0.5) kont('UYARI', 'Koruma topraklaması', 'UE = ' + f(UE) + ' V; 2 × UTp (' + f(2 * Utp) + ' V) ile 4 × UTp (' + f(4 * Utp) + ' V) arasında. Yönetmeliğin M ek önlemleri (potansiyel düzenleme, yalıtkan zemin vb.) projede gösterilmeli.', K.topr);
      else kont('KRİTİK', 'Koruma topraklaması', 'UE = ' + f(UE) + ' V, 4 × UTp = ' + f(4 * Utp) + ' V sınırını aşıyor. Direnç ' + f(reMax, 2) + ' Ω altına inmeli ya da dokunma gerilimi ölçüyle kanıtlanmalı.', K.topr);
      if (RE > 4) kont('UYARI', 'Koruma topraklaması direnci', f(RE, 2) + ' Ω; trafo merkezi ve direklerde önerilen değer 4 Ω altı.', K.itu);
      var ni = Math.round(g.nIsletme) || (g.rbOlcum > 0 ? 0 : cubukSay(g, 2)), ti = toprak(g.rho, g.cubukL, g.cubukCap / 1000, g.aralik, ni || 80); R.ni = ni || (g.rbOlcum > 0 ? 0 : 80); R.ti = ti; R.RB = g.rbOlcum > 0 ? g.rbOlcum : ti.R;
      s('İşletme topraklaması direnci', f(R.RB, 2) + ' Ω', g.rbOlcum > 0 ? 'ölçülen değer' : R.ni + ' çubuk + ' + f(ti.serit) + ' m şerit', 'önerilen 2 Ω altı, ' + K.itu);
      kont(R.RB <= 2 ? 'UYGUN' : 'UYARI', 'İşletme topraklaması', f(R.RB, 2) + ' Ω, önerilen değer 2 Ω altı.', K.itu);
      s('İki topraklama arası', 'en az 20 m', '50 kV altı tesisler', K.topr, 'kaynak');
      kont('BİLGİ', 'Topraklamaların ayrılması', 'Koruma ve işletme topraklayıcıları arasında en az 20 m bırakın; işletme topraklaması yalıtkan kabloyla götürülür.', K.topr);
    }
    if (Math.max(R.nk || 0, R.ni || 0) > 20) kont('UYARI', 'Çubuk sayısı', 'Bu özdirençte çubuk sayısı yüksek çıkıyor (' + Math.max(R.nk || 0, R.ni || 0) + '). Daha uzun çubuk ya da göz (ağ) topraklayıcı düşünün.');
    var tS = g.tHata === 'uzun' ? 5 : +g.tHata, sCu = IE * Math.sqrt(tS) / 159, sFe = IE * Math.sqrt(tS) / 58;
    s('Topraklama iletkeni en küçük kesiti', f(Math.max(16, Math.ceil(sCu))) + ' mm² bakır / ' + f(Math.max(50, Math.ceil(sFe))) + ' mm² çelik', 'S = I·√t / k; mekanik alt sınır 16 / 50 mm²', K.topr + ' Madde 5, Çizelge-7', 'kaynak');

    R.malzeme = malzeme(R);
    R.varsayim = R.bolum.reduce(function (a, b) { return a.concat(b.s.filter(function (q) { return q.durum === 'varsayım'; }).map(function (q) { return q.ad; })); }, []);
    return R;
  }

  function malzeme(R) {
    var g = R.g, M = [], e = function (ad, oz, mk, br) { M.push([ad, oz, mk, br]); }, dir = g.tip === 'direk';
    e('Dağıtım trafosu', fy(g.Un) + '/0,4 kV, ' + f(R.S) + ' kVA, ' + R.baglanti + ', hermetik', 1, 'ad');
    if (dir) { e('Trafo direği ve platformu', 'tipi mekanik hesapla belirlenir', 1, 'tk'); e('Sigortalı, toprak bıçaklı ayırıcı', fy(R.Um) + ' kV, 400 A, harici', 1, 'ad'); }
    else { e('Beton köşk (kompakt merkez)', f(R.S) + ' kVA trafoya uygun', 1, 'ad'); e('OG hücresi: yük ayırıcılı giriş', fy(R.Um) + ' kV, 630 A', 1, 'ad'); e(R.ogSig ? 'OG hücresi: sigortalı trafo koruma' : 'OG hücresi: kesicili trafo koruma', fy(R.Um) + ' kV, toprak ayırıcılı', 1, 'ad'); }
    if (R.ogSig) e('OG sigorta patronu', fy(R.Um) + ' kV, ' + fy(R.ogSig) + ' A', 3, 'ad'); else e('OG kesicisi ve koruma rölesi', fy(R.Um) + ' kV', 1, 'tk'); e('OG parafudr', fy(R.Um) + ' kV, 5 kA metaloksit', 3, 'ad');
    if (R.ogKesit) { e('OG kablosu', '1x' + R.ogKesit + ' mm² XLPE ' + g.ogMalz + ', ' + fy(R.Um) + ' kV', Math.ceil(3 * g.ogL), 'm'); e('OG kablo başlığı', fy(R.Um) + ' kV, 1x' + R.ogKesit + ' mm²', 6, 'ad'); }
    e('AG dağıtım panosu', f(R.S) + ' kVA, ' + R.panoTip, 1, 'ad'); e('Termik manyetik şalter (ana)', '3x' + f(R.salter) + ' A, 50 kA', 1, 'ad'); e('Akım trafosu', R.pano[3] + ' A', 3, 'ad');
    e('Sigortalı yük ayırıcısı (çıkış)', 'yüke göre 160 / 250 A', g.cikis, 'ad'); e('Sabit kondansatör', fy(R.sabit) + ' kVAr, 400 V', 1, 'ad'); e('AG parafudr', '3 faz + nötr', 1, 'tk');
    if (R.kablo) e('Trafo – pano kablosu', '3x' + R.kablo.S + '+' + R.kablo.N + ' mm² NYY', Math.ceil(R.kablo.n * g.agL), 'm');
    var nt = (R.nk || 0) + (R.ni || 0), se = (R.nk ? R.tk.serit : 0) + (R.ni ? R.ti.serit : 0);
    if (nt) { e('Topraklama çubuğu', 'Ø' + fy(g.cubukCap) + ' mm, ' + fy(g.cubukL) + ' m', nt, 'ad'); e('Topraklama şeridi', '30x3,5 mm galvanizli çelik', Math.ceil(se), 'm'); }
    if (g.topTip !== 'birlesik') e('İşletme topraklaması kablosu', '1x50 mm² NYY', 20, 'm');
    e('Tehlike levhası', '', 1, 'ad');
    return M;
  }

  // ---------------------------------------------------------------- tek hat şeması (sema.js öğe biçimi, mm)
  function sema(R, bas) {
    if (!R || R.eksik) return [];
    var E = [], g = R.g, H = 'SEMA_HAT', SY = 'SEMA_SEMBOL', KO = 'SEMA_KORUMA', TP = 'SEMA_TOPRAK', Y = 'SEMA_YAZI';
    var L = function (k, a, b, c, d, o) { E.push(Object.assign({ t: 'L', k: k, x1: a, y1: b, x2: c, y2: d }, o || {})); }, C = function (k, x, y, r, dolu) { E.push({ t: 'C', k: k, x: x, y: y, r: r, f: !!dolu }); };
    var T = function (x, y, h, s, o) { var q = Object.assign({ t: 'T', k: Y, x: x, y: y, h: h, s: s }, o || {}); if (q.al === 'c') q.x = q.cx - s.length * h * 0.29; E.push(q); }, B = function (k, x, y, w, h) { E.push({ t: 'R', k: k, x: x, y: y, w: w, h: h }); };
    var topr = function (x, y, ad, alt) { L(TP, x - 3, y, x + 3, y); L(TP, x - 2, y - 1, x + 2, y - 1); L(TP, x - 1, y - 2, x + 1, y - 2); if (ad) T(x, y - 5.5, 1.9, ad, { al: 'c', cx: x, b: 1 }); (alt || []).forEach(function (q, i) { T(x, y - 8.6 - 2.9 * i, 1.7, q, { al: 'c', cx: x }); }); };
    var yaz = function (y, a, b, c) { T(12, y, 2.3, a, { b: 1 }); if (b) T(12, y - 3.6, 1.9, b); if (c) T(12, y - 6.8, 1.9, c); };
    var sig = function (x, y) { B(KO, x - 1.5, y - 7, 3, 7); L(KO, x, y, x, y - 7); };
    var paraf = function (x, y, ad, alt) { B(KO, x - 1.8, y - 8, 3.6, 8); L(KO, x, y, x, y - 4.6); E.push({ t: 'F', k: KO, p: [[x - 1, y - 4], [x + 1, y - 4], [x, y - 6]] }); L(TP, x, y - 8, x, y - 11); topr(x, y - 11); T(x - 5, y - 3.4, 2, ad, { al: 'c', cx: x - 17, b: 1 }); if (alt) T(x - 5, y - 6.6, 1.7, alt, { al: 'c', cx: x - 17 }); };
    var bicak = function (x, y, k) { C(k, x, y, 0.6, true); C(k, x, y - 8, 0.6, true); L(k, x, y - 8, x - 4, y - 1); };
    // OG hat
    if (bas) T(-52, 14, 3.4, bas, { b: 1 });
    T(-52, 8.6, 2.3, (g.tip === 'direk' ? 'Direk tipi' : 'Beton köşk') + ' trafo merkezi tek hat şeması, ' + f(R.S) + ' kVA');
    L(H, -14, 0, 14, 0, { lw: 0.45 }); T(16, -0.8, 2.3, fy(g.Un) + ' kV, 50 Hz OG şebekesi', { b: 1 });
    [-1.6, 0, 1.6].forEach(function (d) { L(H, d - 1, -3.4, d + 1, -1.8); });
    L(H, 0, 0, 0, -12); C(H, 0, -9, 0.6, true); L(H, 0, -9, -22, -9); L(H, -22, -9, -22, -12); paraf(-22, -12, 'OG parafudr', '3 x ' + fy(R.Um) + ' kV, 5 kA');
    var y = -12;
    if (R.ogKesit) { L(H, 0, y, 0, y - 12, { d: 1 }); yaz(y - 4, 'OG kablosu', '3x(1x' + R.ogKesit + ') mm² XLPE ' + g.ogMalz + ', ' + f(g.ogL) + ' m'); y -= 12; }
    if (g.tip !== 'direk') { bicak(0, y, SY); yaz(y - 3, 'Giriş hücresi', 'yük ayırıcısı ' + fy(R.Um) + ' kV, 630 A'); y -= 8; L(H, 0, y, 0, y - 6); y -= 6; L(H, -8, y, 8, y, { lw: 0.45 }); L(H, 0, y, 0, y - 5); y -= 5; }
    bicak(0, y, SY); yaz(y - 2, g.tip === 'direk' ? 'Ayırıcı (toprak bıçaklı)' : 'Trafo koruma hücresi', g.tip === 'direk' ? fy(R.Um) + ' kV, 400 A, harici' : (R.ogSig ? 'sigortalı yük ayırıcısı ' : 'kesicili hücre ') + fy(R.Um) + ' kV');
    y -= 8; L(H, 0, y, 0, y - 4); y -= 4; if (!R.ogSig) { B(KO, -2.5, y - 6, 5, 5); L(KO, -2.5, y - 6, 2.5, y - 1); L(KO, -2.5, y - 1, 2.5, y - 6); L(H, 0, y, 0, y - 1); L(H, 0, y - 6, 0, y - 7); yaz(y - 3, 'OG kesicisi', 'koruma rölesiyle (ayrıca hesap)'); } else sig(0, y); if (R.ogSig) yaz(y - 3, 'OG sigortası', '3 x ' + fy(R.ogSig) + ' A, ' + fy(R.Um) + ' kV' + (R.ogSigDurum === 'varsayım' ? ' (ön seçim)' : '')); y -= 7; L(H, 0, y, 0, y - 6); y -= 6;
    // trafo
    C(SY, 0, y - 6, 6); C(SY, 0, y - 14, 6); yaz(y - 5, 'Trafo ' + f(R.S) + ' kVA', fy(g.Un) + '/0,4 kV, ' + R.baglanti + ', uk = %' + fy(R.uk), 'OG ' + f(R.I1, 2) + ' A, AG ' + f(R.I2, 1) + ' A');
    L(TP, -6, y - 6, -30, y - 6); L(TP, -30, y - 6, -30, y - 10); T(-29, y - 4.6, 1.7, 'gövde');
    if (g.topTip === 'birlesik') { L(TP, -6, y - 14, -14, y - 14); L(TP, -14, y - 14, -14, y - 6); C(TP, -14, y - 6, 0.6, true); T(-13, y - 12.6, 1.7, 'nötr'); topr(-30, y - 10, 'Birleşik topraklama', ['RE = ' + f(R.RE, 2) + ' Ω']); }
    else { topr(-30, y - 10, 'Koruma topraklaması', ['RE = ' + f(R.RE, 2) + ' Ω']); L(TP, -6, y - 14, -12, y - 14); L(TP, -12, y - 14, -12, y - 26); L(TP, -12, y - 26, -26, y - 26); L(TP, -26, y - 26, -26, y - 29); T(-11.2, y - 17.4, 1.7, 'nötr'); topr(-26, y - 29, 'İşletme topraklaması', ['RB = ' + f(R.RB, 2) + ' Ω', 'korumadan en az 20 m']); }
    y -= 20; L(H, 0, y, 0, y - 23); yaz(y - 9, 'Trafo – pano bağlantısı', R.kablo ? R.kabloYazi + ', ' + f(g.agL) + ' m' : 'bara ya da tek damarlı kablo (ayrıca hesap)'); y -= 23;
    // pano
    var ust0 = y - 2, n = g.cikis, sl = Math.max(64, (n + 2) * 16), x0 = -52, w = Math.max(sl + 8, 122);
    T(x0 + 3, ust0 - 5, 2.4, 'AG dağıtım panosu', { b: 1 }); T(x0 + 3, ust0 - 8.8, 1.9, f(R.S) + ' kVA, ' + R.panoTip); T(x0 + 3, ust0 - 12, 1.9, 'Ana bara ' + f(R.pano[1]) + ' A, ' + R.pano[4] + ' mm² Cu');
    L(H, 0, y, 0, y - 10); y -= 10; bicak(0, y, KO); L(KO, -1.2, y - 1.2, 1.2, y + 1.2); L(KO, -1.2, y + 1.2, 1.2, y - 1.2); yaz(y - 2, 'Ana şalter 3x' + f(R.salter) + ' A', 'termik manyetik, 50 kA, ayar ≤ ' + f(R.I2) + ' A'); y -= 8; L(H, 0, y, 0, y - 16);
    C(SY, 0, y - 7, 2.2); L(SY, 2.2, y - 7, 8, y - 7); yaz(y - 6, 'Akım trafosu 3 x ' + R.pano[3] + ' A', 'sayaç ve ölçü aletleri'); y -= 16;
    var bx = x0 + 6; L(H, bx, y, bx + (n + 1) * 16 + 2 > 6 ? bx + (n + 1) * 16 + 2 : 6, y, { lw: 0.6 }); C(H, 0, y, 0.7, true);
    var cy = y;
    for (var i = 0; i < n; i++) { var cx = bx + 4 + i * 16; L(H, cx, cy, cx, cy - 5); sig(cx, cy - 5); L(H, cx, cy - 12, cx, cy - 24); L(H, cx, cy - 24, cx - 1.2, cy - 21.4); L(H, cx, cy - 24, cx + 1.2, cy - 21.4); T(cx + 1.6, cy - 18, 1.8, 'Ç' + (i + 1)); }
    var kx = bx + 4 + n * 16; L(H, kx, cy, kx, cy - 5); sig(kx, cy - 5); L(H, kx, cy - 12, kx, cy - 16); L(SY, kx - 3, cy - 16, kx + 3, cy - 16, { lw: 0.35 }); L(SY, kx - 3, cy - 17.6, kx + 3, cy - 17.6, { lw: 0.35 }); T(kx - 6, cy - 21.4, 1.8, 'C ' + fy(R.sabit) + ' kVAr', { al: 'c', cx: kx });
    // AG parafudr: baranın sağ ucunda
    var px = kx + 14, bar = bx + (n + 1) * 16 + 2; if (px > bar) { L(H, bar - 0.01, y, px, y, { lw: 0.6 }); }
    L(H, px, cy, px, cy - 5); B(KO, px - 1.8, cy - 13, 3.6, 8); L(KO, px, cy - 5, px, cy - 9.6); E.push({ t: 'F', k: KO, p: [[px - 1, cy - 9], [px + 1, cy - 9], [px, cy - 11]] }); L(TP, px, cy - 13, px, cy - 15); topr(px, cy - 15); T(px, cy - 20.6, 1.8, 'AG parafudr', { al: 'c', cx: px });
    T(x0 + 3, cy + 3, 1.9, '400/231 V');
    w = Math.max(w, px + 12 - x0); E.push({ t: 'R', k: 'SEMA_CERCEVE', x: x0, y: cy - 27, w: w, h: ust0 - (cy - 27) });
    T(x0, cy - 32, 1.7, 'Ç: sigortalı yük ayırıcılı çıkış, 160 / 250 A (yüke göre). Değerlerin kaynağı hesap raporundadır.');
    return E;
  }
  var api = { hesapla: hesapla, sema: sema, toprak: toprak, VARS: VARS, GUC: PANO.map(function (q) { return q[0]; }), UN: UM.map(function (q) { return q[0]; }), KAYNAK: K, num: num, fy: fy };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanOG = api;
})(typeof window !== 'undefined' ? window : this);
