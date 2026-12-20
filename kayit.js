/* Standart hesap kayıtları: hesap motorunun sonucundan (R) her hesap adımı için arayüzden bağımsız, tek biçimli bir kayıt üretir.
   Kayıt: { kod, ad, nesne: {tur, uid, ad}, girdiler: {sembol: değer}, birimler: {sembol: birim}, formul, deger, birim,
            sinir: {op, deger, birim} | null, sonuc: 'UYGUN' | 'UYARI' | 'KRİTİK' | 'BİLGİ', kaynak: [kural kodu], kaynakMetin,
            varsayimlar: [metin], uyarilar: [metin] }
   Hesap burada TEKRAR YAPILMAZ: değerler R'den okunur, formül yalnızca açıklama ve denetim içindir. dogrula() formülü girdilerle yeniden
   hesaplayıp R'deki değerle karşılaştırır (hesap motoru ile kayıt arasında tutarsızlık olursa test yakalar).
   Tarayıcıda TuelsanKayit, Node'da module.exports. */
(function (root) {
  'use strict';
  var KR = typeof module !== 'undefined' ? require('./kurallar.js') : root.TuelsanKural;
  function kaynakMetin(kodlar) {   // aynı kaynaktan gelen kurallar tek satırda: "ad1, ad2 — kaynak [durum]"
    var g = [], ix = {};
    kodlar.forEach(function (k) {
      var r = KR.KURALLAR.filter(function (x) { return x.kod === k; })[0] || KR.TABLOLAR[k]; if (!r) return;
      var a = r.kaynak + ' [' + r.durum + ']'; if (!(a in ix)) { ix[a] = g.length; g.push({ k: a, ad: [] }); } g[ix[a]].ad.push(r.ad);
    });
    return g.map(function (x) { return x.ad.join(', ') + ' — ' + x.k; }).join(' · ');
  }
  function kayit(o) {
    o.girdiler = o.girdiler || {}; o.birimler = o.birimler || {}; o.kaynak = o.kaynak || []; o.varsayimlar = o.varsayimlar || []; o.uyarilar = o.uyarilar || [];
    o.sinir = o.sinir || null; o.kaynakMetin = kaynakMetin(o.kaynak);
    // kaynağı şablon / varsayım olan kural kullanıldıysa bunu açıkça yaz: mevzuat şartı gibi sunulmasın
    o.kaynak.forEach(function (k) { var r = KR.KURALLAR.filter(function (x) { return x.kod === k; })[0] || KR.TABLOLAR[k]; if (r && (r.durum === 'şablon' || r.durum === 'varsayım')) o.varsayimlar.push(r.ad + ' (' + r.durum + ')'); });
    return o;
  }
  function yuv(x, n) { if (x == null || !isFinite(x)) return x; var p = Math.pow(10, n == null ? 3 : n); return Math.round(x * p) / p; }
  var KONTROL_SONUC = { 'C OTOMAT': 'UYGUN', 'B OTOMAT': 'UYGUN', 'KONTROL': 'UYARI' };

  function kayitlar(P, R) {
    var kDuE = function (k) { var A0 = R.ayar || {}; return +A0.kDu > 0 && Math.abs(k - A0.k) < 1e-9 ? +A0.kDu : k; };   // v186: ΔU kayıtlarında kullanılan iletkenlik (EİTY md. 57 a.3: Cu için 50)
    var A = R && R.ayar, L = [];
    if (!R || !A) return L;
    var aboneler = P.aboneler || [];
    (R.icmal || []).forEach(function (o, i) {
      if (o.mevcut) return;   // mevcut aboneler yazıldığı gibi: hesap kaydı yok, kural farkı kontrol listesinde
      var ab = aboneler[i] || {}, r = (R.aboneler || [])[i] || {}, ne = { tur: 'abone', uid: ab.uid || '', ad: o.ad || '' };
      var on = 'abone.' + (ab.uid || i) + '.';
      // 1. talep gücü
      if (o.cins === 'KONUT') L.push(kayit({ kod: on + 'talep', ad: 'Talep gücü (konut)', nesne: ne,
        girdiler: { Pk: o.kurulu, Pd: A.konutDilim, k1: A.konutK1, k2: A.konutK2 }, birimler: { Pk: 'W', Pd: 'W', k1: '-', k2: '-' },
        formul: 'Pt = min(Pk, Pd)·k1 + max(0, Pk − Pd)·k2', deger: o.talep, birim: 'W', sonuc: 'BİLGİ',
        kaynak: ['talep.konut.dilim', 'talep.konut.k1', 'talep.konut.k2'] }));
      else L.push(kayit({ kod: on + 'talep', ad: 'Talep gücü (' + (o.cins || '') + ')', nesne: ne,
        girdiler: { Pk: o.kurulu }, birimler: { Pk: 'W' }, formul: r.isyeri ? 'Pt = priz kademesi + aydınlatma kademesi + diğer' : 'Pt = Pk · k(cins)',
        deger: o.talep, birim: 'W', sonuc: 'BİLGİ', kaynak: r.isyeri ? ['esz.isyeri.priz', 'esz.isyeri.ayd'] : ['cins.katsayi'],
        varsayimlar: r.isyeri ? ['Bina cinsi: ' + (A.binaCinsi || 'Diğer binalar')] : [] }));
      var mono = o.faz === 'Monofaze';
      // 2. akım
      L.push(kayit({ kod: on + 'akim', ad: 'Abone akımı', nesne: ne,
        girdiler: { Pt: o.talep, U: mono ? A.U1 : A.U3, cos: o.cos }, birimler: { Pt: 'W', U: 'V', cos: '-' },
        formul: mono ? 'I = Pt / (U · cosφ)' : 'I = Pt / (√3 · U · cosφ)', deger: o.I, birim: 'A', sonuc: 'BİLGİ',
        kaynak: [mono ? 'gerilim.mono' : 'gerilim.tri', 'cos.genel', 'faz.mono.sinir'],
        varsayimlar: ['Faz: ' + o.faz + (ab.sayacTipi ? ' (elle seçildi)' : ' (talep ' + (mono ? '≤' : '>') + ' ' + A.monoSinir + ' W)')] }));
      // 3. sayaç önü sigorta
      L.push(kayit({ kod: on + 'sigorta', ad: 'Sayaç önü sigorta', nesne: ne, girdiler: { I: o.I }, birimler: { I: 'A' },
        formul: 'In = kademede I\'dan küçük olmayan ilk değer', deger: o.sigorta, birim: 'A',
        sinir: { op: '≥', deger: o.I, birim: 'A' }, sonuc: o.sigorta == null ? 'KRİTİK' : (o.sigorta + 1e-9 >= o.I ? 'UYGUN' : 'KRİTİK'),
        kaynak: ['sigorta.kademe', 'sayac.direkt.sinir'], uyarilar: o.x5Gerekir ? ['Direkt sayaç sınırı aşıldı: X5 sayaç gerekir'] : [],
        varsayimlar: ab.sigorta ? ['Sigorta elle girildi'] : [] }));
      // 4. kolon kesiti
      L.push(kayit({ kod: on + 'kesit', ad: 'Kolon kesiti', nesne: ne,
        girdiler: { 'S(Iz)': o.R, 'S(ΔU)': o.S, Smin: o.T, In: o.sigorta, Iz: o.Iz }, birimler: { 'S(Iz)': 'mm²', 'S(ΔU)': 'mm²', Smin: 'mm²', In: 'A', Iz: 'A' },
        formul: 'S = max(S(Iz ≥ In), S(ΔU ≤ ΔUkolon), Smin)', deger: o.kesit, birim: 'mm²',
        sinir: o.Iz != null ? { op: 'Iz ≥ In', deger: o.sigorta, birim: 'A' } : null,
        sonuc: o.kesit == null || o.kesitYetersiz ? 'KRİTİK' : (o.Iz != null && o.sigorta != null && o.Iz + 1e-9 < o.sigorta ? 'UYARI' : 'UYGUN'),
        kaynak: ['kesit.kolon', 'kablo.iz', 'du.kolon', mono ? 'kesit.min.mono' : 'kesit.min.tri'],
        varsayimlar: ['Belirleyici: ' + (o.belirleyici || '—'), 'Kablo: ' + o.kablo, 'Kolon mesafesi ' + yuv(o.L, 2) + ' m (' + o.Lkaynak + ')'],
        uyarilar: o.kesitYetersiz ? ['Elle girilen kesit en az ' + o.gerekenKesit + ' mm² olmalı'] : [] }));
      // 5. kolon gerilim düşümü
      if (o.du != null) L.push(kayit({ kod: on + 'du', ad: 'Kolon gerilim düşümü', nesne: ne,
        girdiler: { f: o.f, Pt: o.talep, L: o.L, k: kDuE(o.k), S: o.kesit, U: o.U }, birimler: { f: '-', Pt: 'W', L: 'm', k: 'm/(Ω·mm²)', S: 'mm²', U: 'V' },
        formul: 'ΔU% = 100 · f · Pt · L / (k · S · U²)', deger: o.du, birim: '%', sonuc: 'BİLGİ', kaynak: ['iletken.k.cu'],
        varsayimlar: ['f = ' + o.f + (o.f === 2 ? ' (monofaze: gidiş-dönüş)' : ' (trifaze)')] }));
      // 6. toplam gerilim düşümü
      if (o.kumulatif != null) L.push(kayit({ kod: on + 'duToplam', ad: 'Toplam gerilim düşümü (en uzak yüke)', nesne: ne,
        girdiler: { 'ΔUkolon': o.du, 'ΔUlinye': o.linyeDu || 0, 'ΔUana': o.anaDuDahil ? (R.ana && R.ana.du) || 0 : 0 }, birimler: { 'ΔUkolon': '%', 'ΔUlinye': '%', 'ΔUana': '%' },
        formul: 'ΔUtop = ΔUkolon + ΔUlinye' + (o.anaDuDahil ? ' + ΔUana' : ''), deger: o.kumulatif, birim: '%',
        sinir: { op: '≤', deger: o.duSinir, birim: '%' }, sonuc: o.kumulatif <= o.duSinir + 1e-9 ? 'UYGUN' : 'UYARI',
        kaynak: [o.duMotor ? 'du.motor' : 'du.kumulatif'],
        varsayimlar: o.linyeEn ? ['Linye: ' + o.linyeEn.ad + ' (en büyük yüklü linye)'] : [] }));
      // 7. kolon sonu kısa devre ve otomat açma
      if (o.ik != null) L.push(kayit({ kod: on + 'ik', ad: 'Kolon sonu kısa devre (otomat açma)', nesne: ne,
        girdiler: { Ik: o.ik, In: o.sigorta }, birimler: { Ik: 'A', In: 'A' },
        formul: 'C: Ik ≥ ' + A.cOtomat + '·In ; B: Ik ≥ ' + A.bOtomat + '·In', deger: o.ik, birim: 'A', sinir: { op: '≥', deger: A.bOtomat * (o.sigorta || 0), birim: 'A' },
        sonuc: KONTROL_SONUC[o.otomat] || 'UYARI', kaynak: [], varsayimlar: ['Sonuç: ' + o.otomat, R.kaynak && R.kaynak.bilinmiyor ? 'Şebeke empedansı bilinmiyor: kolon + ana besleme empedansıyla, 0,8·U' : 'Şebeke empedansıyla, 0,95·U'] }));
    });
    // bina: eşzamanlılık, ana besleme, kompanzasyon, akıllı sayaç
    var kt = (R.cinsTop || [])[0];
    if (kt && kt.adet) L.push(kayit({ kod: 'bina.gn', ad: 'Konut eşzamanlılık katsayısı', nesne: { tur: 'bina', uid: '', ad: P.ad || '' },
      girdiler: { n: kt.adet, 'ΣPt': kt.talepHam }, birimler: { n: 'adet', 'ΣPt': 'W' }, formul: 'Pkonut = g(n) · ΣPt', deger: kt.talep, birim: 'W',
      sonuc: 'BİLGİ', kaynak: ['esz.konut.gn'], varsayimlar: ['g(' + kt.adet + ') = ' + kt.katsayi] }));
    var an = R.ana;
    if (an && an.beslemeVar !== false) {
      var bn = { tur: 'ana', uid: '', ad: 'Ana besleme' };
      L.push(kayit({ kod: 'ana.akim', ad: 'Ana besleme akımı', nesne: bn, girdiler: { Pt: an.talep, U: A.U3, cos: an.cos }, birimler: { Pt: 'W', U: 'V', cos: '-' },
        formul: 'I = Pt / (√3 · U · cosφ)', deger: an.I, birim: 'A', sonuc: 'BİLGİ', kaynak: ['gerilim.tri'], varsayimlar: ['cosφ: abonelerin talep ağırlıklı ortalaması'] }));
      if (an.sigortaVar) L.push(kayit({ kod: 'ana.sigorta', ad: 'Ana sigorta / kompakt', nesne: bn, girdiler: { I: an.I, 'In(en büyük sayaç)': an.enSayac }, birimler: { I: 'A', 'In(en büyük sayaç)': 'A' },
        formul: 'In ≥ I ve seçicilik için en büyük sayaç sigortasından en az bir kademe büyük', deger: an.sigorta, birim: 'A', sinir: { op: '≥', deger: an.I, birim: 'A' },
        sonuc: an.sigorta + 1e-9 >= an.I ? 'UYGUN' : 'KRİTİK', kaynak: ['kompakt.kademe', 'sigorta.kademe'], uyarilar: an.sigortaSecicilik ? ['Seçicilik sağlanamadı'] : [] }));
      if (an.kesit) L.push(kayit({ kod: 'ana.kesit', ad: 'Ana besleme kesiti', nesne: bn, girdiler: { In: an.sigorta, Iz: an.Iz }, birimler: { In: 'A', Iz: 'A' },
        formul: 'S = max(S(Iz ≥ In), S(ΔU), Smin)', deger: an.kesit, birim: 'mm²', sinir: { op: 'Iz ≥ In', deger: an.sigorta, birim: 'A' },
        sonuc: an.kesitYetersiz ? 'KRİTİK' : (an.Iz != null && an.sigorta != null && an.Iz + 1e-9 < an.sigorta ? 'UYARI' : 'UYGUN'), kaynak: ['kesit.kolon', 'kablo.iz'],
        varsayimlar: ['Belirleyici: ' + (an.belirleyici || '—'), 'Kablo: ' + an.kablo, 'Mesafe ' + an.L + ' m'] }));
      if (an.du != null && an.kesit) L.push(kayit({ kod: 'ana.du', ad: 'Ana besleme gerilim düşümü', nesne: bn,
        girdiler: { Pt: an.talep, L: an.L, k: kDuE(an.k), S: an.kesit, U: A.U3 }, birimler: { Pt: 'W', L: 'm', k: 'm/(Ω·mm²)', S: 'mm²', U: 'V' },
        formul: 'ΔU% = 100 · Pt · L / (k · S · U²)', deger: an.du, birim: '%', sonuc: 'BİLGİ', kaynak: ['iletken.k.du'] }));
    }
    var kp = R.komp;
    if (kp) L.push(kayit({ kod: 'bina.komp', ad: 'Kompanzasyon gerekliliği', nesne: { tur: 'bina', uid: '', ad: P.ad || '' },
      girdiler: { P: kp.P }, birimler: { P: 'W' }, formul: 'gerekli ⇔ en büyük konut dışı abone kurulu gücü ≥ eşik', deger: kp.gerekli ? 'gerekli' : 'gerekmez', birim: '',
      sinir: { op: '≥', deger: kp.esik, birim: 'W' }, sonuc: 'BİLGİ', kaynak: ['komp.esik', 'komp.cos1', 'komp.cos2'],
      varsayimlar: kp.gerekli ? ['Qc = P · (tanφ1 − tanφ2) = ' + yuv(kp.Qc, 2) + ' kVAr'] : [] }));
    var ak = R.akilli;
    if (ak && ak.n) L.push(kayit({ kod: 'bina.akilli', ad: 'Akıllı sayaç PRO adedi', nesne: { tur: 'bina', uid: '', ad: P.ad || '' },
      girdiler: { n: ak.n }, birimler: { n: 'adet' }, formul: 'n ≥ eşik ise PRO = ⌈n / PRO başına sayaç⌉, değilse PRO = n', deger: ak.pro, birim: 'adet', sonuc: 'BİLGİ', kaynak: ['sayac.akilli'] }));
    // aydınlatma (lümen yöntemi): her tamamlanmış mahal
    ((R.aydin && R.aydin.satirlar) || []).forEach(function (r) {
      if (!r.tamam) return;
      L.push(kayit({ kod: 'ayd.' + r.i, ad: 'Armatür sayısı (lümen yöntemi)', nesne: { tur: 'mahal', uid: ((P.aydinlatma || [])[r.i] || {}).uid || '', ad: r.mahal },
        girdiler: { E: r.E, A: r.A, d: r.d, 'Φ': r.phi, 'η': r.eta, k: r.k }, birimler: { E: 'lux', A: 'm²', d: '-', 'Φ': 'lm', 'η': '-', k: '-' },
        formul: 'n = ⌈d·E·A / (Φ·η)⌉', deger: r.n, birim: 'adet', sinir: { op: 'Eort ≥', deger: r.E, birim: 'lux' }, sonuc: r.Eger + 1e-9 >= r.E ? 'UYGUN' : 'UYARI',
        kaynak: [r.eOto ? 'aydinlatma.E' : null, r.dOto ? 'aydinlatma.d' : null, r.etaOto ? 'aydinlatma.uf' : null].filter(Boolean),
        varsayimlar: [r.etaKaynak ? 'η: ' + r.etaKaynak : '', 'MF = 1/d = ' + (r.MF ? r.MF.toFixed(2) : '?'), r.hOto ? 'Çalışma yüzeyi 0,5 m (h = H − 0,5)' : ''].filter(Boolean), uyarilar: r.uyari || [] }));
    });
    // koruma seçiciliği: ana > sayaç önü > daire panosu > linye zinciri (üst koruma alttakinden büyük olmalı)
    ((R.secicilik && R.secicilik.satirlar) || []).forEach(function (q, i) {
      if (q.mevcut) return;
      var ab = aboneler.filter(function (a) { return a.ad === q.ad; })[0] || {};
      L.push(kayit({ kod: 'secicilik.' + (ab.uid || i), ad: 'Koruma seçiciliği (akım kademesi)', nesne: { tur: 'abone', uid: ab.uid || '', ad: q.ad },
        girdiler: { 'In ana': q.ana, 'In sayaç': q.sayac, 'In pano': q.pano, 'In linye': q.linye }, birimler: { 'In ana': 'A', 'In sayaç': 'A', 'In pano': 'A', 'In linye': 'A' },
        formul: 'In ana > In sayaç önü ≥ In pano > In linye', deger: (q.zincir || []).join(' > '), birim: 'A', sonuc: q.seviye === 'KRİTİK' ? 'KRİTİK' : q.seviye === 'UYARI' ? 'UYARI' : 'UYGUN',
        kaynak: ['sigorta.kademe', 'linye.sigorta'], varsayimlar: ['Akım kademesiyle seçicilik; tam seçicilik için üretici seçicilik tablosu gerekir'], uyarilar: q.sorun || [] }));
    });
    // jeneratör ve UPS (yalnız girildiyse)
    var HC = typeof module !== 'undefined' ? require('./calc.js') : root.TuelsanHesap;
    if (HC && HC.jenUps && ((P.jen && Object.keys(P.jen).some(function (k) { return P.jen[k] !== '' && P.jen[k] != null; })) || (P.ups && +String(P.ups.yuk || '').replace(',', '.') > 0))) {
      var X = HC.jenUps(P, R.toplamTalep), J = X.J, U = X.U, bn2 = { tur: 'bina', uid: '', ad: 'Jeneratör / UPS' };
      L.push(kayit({ kod: 'jen.guc', ad: 'Jeneratör gücü', nesne: bn2, girdiler: { P: J.Pk, cos: J.cos, rezerv: J.rez, k: J.kd, Pm: J.Pm, km: J.km, kisa: J.kisa }, birimler: { P: 'kW', cos: '-', rezerv: '-', k: '-', Pm: 'kW', km: 'x In', kisa: 'x anma' },
        formul: 'S = max( P/cosφ·(1+rezerv)/k ; [(P−Pm)/cosφ + Pm·km/(η·cosφm)] / kisa / k )', deger: J.Sg, birim: 'kVA', sinir: J.kva ? { op: '≤', deger: J.kva, birim: 'kVA (seçilen)' } : null,
        sonuc: J.kva ? 'UYGUN' : 'UYARI', kaynak: ['jen.kva', 'jen.kalkis', 'jen.varsayilan'], varsayimlar: ['Belirleyen: ' + J.belirleyen], uyarilar: J.kva ? [] : ['Listedeki en büyük jeneratörden büyük'] }));
      if (U.Va) L.push(kayit({ kod: 'ups.aku', ad: 'UPS akü kapasitesi', nesne: bn2, girdiler: { P: U.Pw, t: U.t / 60, Vdc: U.Vdc, 'η': U.ev, DoD: U.dod }, birimler: { P: 'W', t: 'h', Vdc: 'V', 'η': '-', DoD: '-' },
        formul: 'Ah = P·t / (Vdc·η·DoD)', deger: U.Ah, birim: 'Ah', sonuc: 'BİLGİ', kaynak: ['ups.kva', 'ups.aku', 'ups.varsayilan'], varsayimlar: [U.seri + ' seri' + (U.par > 1 ? ' x ' + U.par + ' paralel' : '') + ' · 12 V ' + U.blok + ' Ah'] }));
    }
    return L;
  }

  // formülleri girdilerden yeniden hesapla ve R değeriyle karşılaştır (test ve hesap föyü tutarlılığı)
  var YENIDEN = {
    talep: function (g, k) { return k.ad === 'Talep gücü (konut)' ? Math.min(g.Pk, g.Pd) * g.k1 + Math.max(0, g.Pk - g.Pd) * g.k2 : null; },
    akim: function (g, k) { return /√3/.test(k.formul) ? g.Pt / (Math.sqrt(3) * g.U * g.cos) : g.Pt / (g.U * g.cos); },
    du: function (g, k) { return k.kod === 'ana.du' ? 100 * g.Pt * g.L / (g.k * g.S * g.U * g.U) : 100 * g.f * g.Pt * g.L / (g.k * g.S * g.U * g.U); },
    duToplam: function (g) { return g['ΔUkolon'] + g['ΔUlinye'] + g['ΔUana']; },
    aku: function (g) { return g.P * g.t / (g.Vdc * g['η'] * g.DoD); },
    aydN: function (g) { return Math.ceil(g.d * g.E * g.A / (g['Φ'] * g['η']) - 1e-9); }
  };
  function dogrula(L) {
    var hatalar = [];
    L.forEach(function (k) {
      var son = /^ayd\./.test(k.kod) ? 'aydN' : k.kod.split('.').pop(), f = YENIDEN[son]; if (!f) return;
      var v = f(k.girdiler, k); if (v == null || typeof k.deger !== 'number') return;
      if (Math.abs(v - k.deger) > 1e-6 * Math.max(1, Math.abs(k.deger))) hatalar.push(k.kod + ': formül ' + v + ' ≠ sonuç ' + k.deger);
    });
    return hatalar;
  }
  var api = { kayitlar: kayitlar, dogrula: dogrula };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanKayit = api;
})(typeof window !== 'undefined' ? window : this);
