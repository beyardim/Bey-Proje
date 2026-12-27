/* SEDAŞ ön kontrolü: plan, yükleme tablosu, tek hat ve kolon şeması birbirini tutuyor mu, zorunlu bilgi boş mu. Yeni hesap ve sınır yok. Tek hat ile kolon şemasındaki
   değerler çizimin kendisinden (üretilen yazılardan) okunup hesapla karşılaştırılır. DOM'suz; Node'da da çalışır. */
(function (root) {
  'use strict';
  function d(v) { return String(v == null ? '' : v).trim(); }
  function vir(v) { return String(v).replace('.', ','); }
  function kes(v) { return (v || 2.5) + ''; }
  function sayi(s) { var m = /(-?[\d.]+)/.exec(String(s)); return m ? +m[1] : null; }
  function kisa(L, n) { n = n || 4; return L.slice(0, n).join('; ') + (L.length > n ? '; +' + (L.length - n) : ''); }

  // tek hat çizimindeki linyeler: L numarası → { sig: 'B16', kesit: '3x4', guc: 2000 }. Her linye bir sütundur; sütundaki yazılar x'e göre toplanır
  function tekHatOku(E) {
    var T = E.filter(function (e) { return e.t === 'T'; }), o = {}; T.forEach(function (e) { var m = /^L(\d+)$/.exec(e.s); if (!m) return; var x = e.cx != null ? e.cx : e.x, S = T.filter(function (q) { return q !== e && q.y > e.y && Math.abs((q.rot ? q.x : q.x + 2) - x) < 5; }), z = { no: +m[1] };
      S.forEach(function (q) { var g; if (!q.rot && (g = /^([BCDKZ]\d+(?:[.,]\d+)?)$/.exec(q.s))) z.sig = g[1]; else if (q.rot && (g = /^(\dx[\d,.+x]+) mm²$/.exec(q.s))) z.kesit = g[1]; else if (q.rot && (g = /\s{2}(\d+) W$/.exec(q.s))) z.guc = +g[1]; }); o[z.no] = z; });
    return o;
  }
  // kolon şemasındaki daire yazıları: abone adının altındaki "K.G." satırı aynı sütundadır → [{ ad, kg }]
  function kolonOku(E) {
    var T = E.filter(function (e) { return e.t === 'T'; }), o = []; T.forEach(function (q) { var m = /^K\.G\.: ([\d.]+) W/.exec(q.s); if (!m) return; var ust = T.filter(function (e) { return e !== q && Math.abs(e.x - q.x) < 0.05 && e.y > q.y && e.y - q.y < 4.6; }).sort(function (a, b) { return b.y - a.y; })[0]; if (ust) o.push({ ad: d(ust.s), kg: +m[1].replace(/\./g, '') }); });
    return o;
  }
  // hesaptaki linyelerin çizimde görünmesi gerekenleri (güç ya da sigorta girilmiş; baralı panodakiler ayrı çizilir)
  function linyeler(r) { return (r.hatlar || []).map(function (h, j) { return { no: j + 1, h: h }; }).filter(function (z) { return (z.h.guc > 0 || z.h.sigorta) && !(r.barali && z.h.barali); }); }
  function linyeFark(r, C) {
    var L = linyeler(r), f = [], say = Object.keys(C).length; if (say !== L.length) f.push('tabloda ' + L.length + ', çizimde ' + say + ' linye');
    L.forEach(function (z) { var c = C[z.no], h = z.h, rst = h.faz === 'RST' || h.fazGirilen === 'RST'; if (!c) { f.push('L' + z.no + ' çizimde yok'); return; }
      var sg = (h.egri || 'B') + (h.sigorta || ''), ks = (rst ? '5x' : '3x') + vir(kes(h.linyeKesit)); if (c.sig != null && c.sig !== sg) f.push('L' + z.no + ' sigorta: tablo ' + sg + ', çizim ' + c.sig); if (c.kesit != null && c.kesit !== ks) f.push('L' + z.no + ' kesit: tablo ' + ks + ', çizim ' + c.kesit); if (c.guc != null && Math.abs(c.guc - Math.round(h.guc || 0)) > 0.5) f.push('L' + z.no + ' güç: tablo ' + Math.round(h.guc || 0) + ' W, çizim ' + c.guc + ' W'); });
    return f;
  }

  // o: { SM: şema kitaplığı, zorunlu: [{ ad, sekme, id }] boş zorunlu bilgiler, planlar: [{ i, ad, abone, alt, hedefAd, linyeler, linyeHat, sembol, linyesiz, fark, kritik: [ad], eksik: sayı }] }
  // Dönüş: [{ grup, ad, durum: 'hazir' | 'eksik' | 'oneri', not, git }]; git: { sekme, id } | { abone, id } | { plan, alt } | { kk }
  function liste(P, R, o) {
    o = o || {}; var out = [], SM = o.SM, ek = function (grup, ad, durum, not, git) { out.push({ grup: grup, ad: ad, durum: durum, not: not || '', git: durum === 'hazir' ? null : git || null }); };
    var Z = o.zorunlu || []; ek('Bilgi', 'Zorunlu proje bilgileri', Z.length ? 'eksik' : 'hazir', Z.length ? 'Boş: ' + Z.map(function (z) { return z.ad; }).join(', ') : '', Z.length ? { sekme: Z[0].sekme, id: Z[0].id } : null);
    var A = (R && R.aboneler) || [], H = (R && R.icmal) || [], I = H.slice(0, A.length);   /* H'nin sonunda güç artışındaki mevcut aboneler olabilir: yükleme tabloları yoktur, yalnız kolon şemasında aranır */ if (!I.length || !(R.toplamKurulu > 0)) { ek('Yükleme tablosu', 'Abone ve güçler', 'eksik', 'Yükleme tablosunda güç yok', { sekme: 'aboneler', id: '' }); return out; }
    // --- yükleme tablosu
    var bos = [], bosI = -1; I.forEach(function (x, i) { if (!(x.kurulu > 0)) { bos.push(x.ad); if (bosI < 0) bosI = i; } }); ek('Yükleme tablosu', 'Her abonenin gücü girilmiş', bos.length ? 'eksik' : 'hazir', bos.length ? 'Güç yok: ' + kisa(bos) : '', { abone: bosI, id: '' });
    var gor = {}, kop = [], kopI = -1; I.forEach(function (x, i) { var k = d(x.ad).toLocaleLowerCase('tr'); if (!k) { kop.push((i + 1) + '. abone adsız'); if (kopI < 0) kopI = i; } else if (gor[k]) { kop.push(x.ad); if (kopI < 0) kopI = i; } gor[k] = 1; }); ek('Yükleme tablosu', 'Pano adları dolu ve benzersiz', kop.length ? 'eksik' : 'hazir', kop.length ? kisa(kop) : '', { abone: kopI, id: kopI >= 0 ? 'f-aboneler-' + kopI + '-ad' : '' });
    var KK = (R.kontrol || []).filter(function (k) { return k.seviye === 'KRİTİK'; }); ek('Hesap', 'Hesap ve kural denetimi', KK.length ? 'eksik' : 'hazir', KK.length ? KK.length + ' kritik madde: ' + kisa(KK.map(function (k) { return k.ad; }), 3) : '', KK.length ? { kk: R.kontrol.indexOf(KK[0]) } : null);
    // --- plan ↔ yükleme tablosu
    var PL = o.planlar || [], planli = {}; if (!PL.length) ek('Plan', 'Tesisat planı', 'oneri', 'Programda plan yok. Planı AutoCAD\'de çizdiyseniz buraya yükleyince tabloyla karşılaştırılır', { sekme: 'tplan', id: '' });
    PL.forEach(function (p) {
      var ad = 'Plan "' + p.ad + '"', git = { plan: p.i, alt: 'linye' }; if (!p.sembol) { ek('Plan', ad, 'oneri', 'Planda henüz sembol yok', git); return; }
      if (p.abone == null || !A[p.abone]) { ek('Plan', ad, 'eksik', 'Plan bir aboneye bağlı değil', git); return; } planli[p.abone] = 1;
      if (p.linyesiz) ek('Plan', ad + ': linyesiz sembol', 'eksik', p.linyesiz + ' sembol linyesiz, tabloya girmiyor', { plan: p.i, alt: 'denetim' });
      if (p.kritik && p.kritik.length) ek('Plan', ad + ': plan denetimi', 'eksik', kisa(p.kritik, 3), { plan: p.i, alt: 'denetim' });
      if (p.eksik) ek('Plan', ad + ': oda oda liste', 'oneri', p.eksik + ' eksik', { plan: p.i, alt: 'denetim' });
      var pr = p.alt >= 0 ? (A[p.abone].altlar || [])[p.alt] : A[p.abone], gh = p.alt >= 0 ? (((P.aboneler[p.abone] || {}).altPanolar || [])[p.alt] || {}).hatlar || [] : (P.aboneler[p.abone] || {}).hatlar || [];
      if (!p.linyeHat) { ek('Plan', ad + ' ↔ yükleme tablosu', 'eksik', 'Plan yükleme tablosuna aktarılmamış', git); return; }
      var f = (p.fark || []).slice(), sira = [], TR = gh.filter(function (h) { return p.id != null && h.plan === p.id; }).length;
      p.linyeler.forEach(function (l) { var u = p.linyeHat[l.no], j = -1; gh.forEach(function (h, k) { if (u && h.uid === u) j = k; }); if (j < 0) return; var h = pr && pr.hatlar[j]; if (h && l.guc !== '' && l.guc != null && Math.abs(+l.guc - h.guc) > 0.5) f.push('L' + l.no + ' güç: plan ' + Math.round(+l.guc) + ' W, tablo ' + Math.round(h.guc) + ' W'); if (j + 1 !== l.no) sira.push('planda L' + l.no + ', tek hatta L' + (j + 1)); });
      ek('Plan', ad + ' ↔ yükleme tablosu', f.length ? 'eksik' : 'hazir', f.length ? kisa(f) : p.linyeler.length + ' linye aynı', git);
      ek('Plan', ad + ' ↔ tek hat: linye numaraları', sira.length ? 'eksik' : 'hazir', sira.length ? kisa(sira) + '. Planda numaraları sıralayıp tabloya yeniden aktarın' : '', { plan: p.i, alt: 'denetim' });
    });
    // --- tek hat ve kolon şeması ↔ yükleme tablosu
    if (SM) {
      var TH = [], tf = [], ti = -1, adI = {}; I.forEach(function (x, i) { adI[d((P.aboneler[i] || {}).ad || x.ad)] = i; }); try { TH = SM.tekHatlar(P, R); } catch (e) { TH = null; }
      if (!TH) ek('Tek hat', 'Tek hat şeması', 'eksik', 'Çizim üretilemedi', { sekme: 'sema', id: '' }); else {
        var varT = {}, planGrup = [], enBuyuk = null; TH.forEach(function (t) { if (t.bara || t.alt) return; var C = tekHatOku(t.E), g = []; t.adlar.forEach(function (ad) { var i = adI[d(ad)]; if (i == null) return; varT[i] = 1; g.push(i); linyeFark(A[i], C).forEach(function (x) { tf.push(ad + ' ' + x); if (ti < 0) ti = i; }); }); planGrup.push(g); });
        I.forEach(function (x, i) { if (!varT[i]) { tf.push(x.ad + ' tek hatta yok'); if (ti < 0) ti = i; } });
        ek('Tek hat', 'Tek hat ↔ yükleme tablosu', tf.length ? 'eksik' : 'hazir', tf.length ? kisa(tf) : 'linye sayısı, güç, sigorta ve kesit aynı', { abone: ti, id: '' });
        if (PL.length) { var plsz = []; planGrup.forEach(function (g) { if (g.length && !g.some(function (i) { return planli[i]; }) && I[g[0]].cins === 'KONUT') plsz.push(I[g[0]].ad + (g.length > 1 ? ' (+' + (g.length - 1) + ' aynısı)' : '')); }); if (plsz.length) ek('Plan', 'Planı olmayan daire', 'oneri', kisa(plsz), { sekme: 'tplan', id: '' }); }
      }
      var KS = null, kf = [], ki = -1; try { KS = kolonOku(SM.semaCiz(P, R)); } catch (e) { KS = null; } if (!KS) ek('Kolon şeması', 'Kolon şeması', 'eksik', 'Çizim üretilemedi', { sekme: 'sema', id: '' }); else {
        H.forEach(function (x, i) { var r = A[i] || {}, kg = Math.round(r.barali && r.daire ? r.daire.kurulu : x.kurulu), v = KS.filter(function (q) { return q.ad === d(x.ad); }), m = ''; if (!v.length) m = x.ad + ' şemada yok'; else if (!v.some(function (q) { return q.kg === kg; })) m = x.ad + ' gücü: tablo ' + kg + ' W, şema ' + v[0].kg + ' W'; if (m) { kf.push(m); if (ki < 0 && A[i]) ki = i; } });
        ek('Kolon şeması', 'Kolon şeması ↔ yükleme tablosu', kf.length ? 'eksik' : 'hazir', kf.length ? kisa(kf) : H.length + ' panonun adı ve gücü aynı', { abone: Math.max(ki, 0), id: '' }); }
    }
    return out;
  }
  var api = { liste: liste, tekHatOku: tekHatOku, kolonOku: kolonOku, linyeFark: linyeFark };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TuelsanOnKontrol = api;
})(typeof window !== 'undefined' ? window : this);
