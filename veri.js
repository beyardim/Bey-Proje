/* Veri katmanı: proje veri modeli, kalıcı kimlikler (UID), şema sürümü ve eski projelerin göçü, tekrarlı kat kopyaları.
   Saf fonksiyonlar: DOM'a ve uygulama durumuna dokunmaz; tarayıcıda TuelsanVeri, Node'da module.exports.

   ŞEMA SÜRÜMLERİ
   1  (v127 ve öncesi) bağlar dizinle: tplan.planlar[].aboneI = "i" | "i:k", zayif.d[i], zayif.da["i_k"], zayif.dm[j], ges.abone = "i"
   2  (v128) bağlar kalıcı kimlikle: abone.uid, altPano.uid, hat.uid, mevcut.uid, kat.id, sembol.id, plan.id;
      tplan.planlar[].hedef = "<abone uid>" | "<abone uid>/<alt pano uid>", zayif.d[uid], zayif.da["<uid>/<alt uid>"], zayif.dm[uid], ges.aboneUid
   Göç yalnızca ileri yönlüdür; sürüm 1 alanları göçten sonra silinir. */
(function (root) {
  'use strict';
  var SURUM = 2;
  var sayac = 0;
  function kimlik(on) { sayac = (sayac + 1) % 1679616; return (on || 'u') + Date.now().toString(36) + sayac.toString(36) + Math.random().toString(36).slice(2, 5); }
  function dizi(x) { return Array.isArray(x) ? x : []; }

  // eksik / çift kimlikleri tamamlar (kopyala-yapıştır, çoğaltma, Excel'den aktarma ve şablonlar kimliği çoğaltabilir)
  function kimlikVer(P) {
    if (!P) return 0;
    var gor = {}, n = 0;
    var ver = function (o, alan, on) { if (!o || typeof o !== 'object') return; if (!o[alan] || gor[o[alan]]) { o[alan] = kimlik(on); n++; } gor[o[alan]] = 1; };
    dizi(P.aboneler).forEach(function (a) {
      ver(a, 'uid', 'a');
      dizi(a.hatlar).forEach(function (h) { ver(h, 'uid', 'h'); });
      dizi(a.altPanolar).forEach(function (al) { ver(al, 'uid', 'p'); dizi(al.hatlar).forEach(function (h) { ver(h, 'uid', 'h'); }); });
    });
    dizi(P.mevcutlar).forEach(function (m) { ver(m, 'uid', 'm'); });
    dizi(P.katlar).forEach(function (t) { ver(t, 'id', 'k'); });
    dizi(P.aydinlatma).forEach(function (m) { ver(m, 'uid', 'y'); });
    dizi(P.tplan && P.tplan.planlar).forEach(function (pl) { ver(pl, 'id', 'p'); dizi(pl.semboller).forEach(function (q) { ver(q, 'id', 's'); }); });
    return n;
  }
  // sürüm 1 → 2: dizinle tutulan bağları kimliğe çevirir (bağlar o anki sıraya göre geçerlidir: göç sıralamadan önce yapılır)
  function goc(P) {
    if (!P || typeof P !== 'object') return { surum: SURUM, degisti: false, notlar: [] };
    var notlar = [], once = P.surum || 1;
    kimlikVer(P);
    if (once < 2) {
      var abs = dizi(P.aboneler), uidI = function (i) { var a = abs[+i]; return a ? a.uid : null; };
      dizi(P.tplan && P.tplan.planlar).forEach(function (pl) {
        if (pl.aboneI == null) return;
        var p = String(pl.aboneI).split(':'), a = abs[+p[0] || 0];
        if (a) { var al = p.length > 1 ? dizi(a.altPanolar)[+p[1]] : null; pl.hedef = a.uid + (al ? '/' + al.uid : ''); }
        else notlar.push('Plan "' + (pl.ad || '') + '": bağlı olduğu abone bulunamadı');
        delete pl.aboneI;
      });
      var Z = P.zayif;
      if (Z && Z.d) { var d2 = {}; Object.keys(Z.d).forEach(function (k) { var u = /^\d+$/.test(k) ? uidI(k) : k; if (u) d2[u] = Z.d[k]; }); Z.d = d2; }
      if (Z && Z.da) { var a2 = {}; Object.keys(Z.da).forEach(function (k) { var m = /^(\d+)_(\d+)$/.exec(k); if (!m) { a2[k] = Z.da[k]; return; } var a = abs[+m[1]], al = a && dizi(a.altPanolar)[+m[2]]; if (al) a2[a.uid + '/' + al.uid] = Z.da[k]; }); Z.da = a2; }
      if (Z && Z.dm) { var m2 = {}, mv = dizi(P.mevcutlar); Object.keys(Z.dm).forEach(function (k) { var m = /^\d+$/.test(k) ? mv[+k] : null; m2[m ? m.uid : k] = Z.dm[k]; }); Z.dm = m2; }
      if (P.ges && P.ges.abone != null && P.ges.abone !== '') { var ga = abs[+P.ges.abone]; if (ga) P.ges.aboneUid = ga.uid; delete P.ges.abone; }
      notlar.push('Proje veri modeli sürüm ' + once + ' → ' + SURUM + ' (kalıcı kimlikler)');
    }
    if (once > SURUM) { notlar.push('Bu proje daha yeni bir sürümle (şema ' + once + ') kaydedilmiş; bu sürüm şema ' + SURUM + ' bilir. Bazı alanlar tanınmayabilir, sürüm numarası korundu.'); return { surum: once, degisti: false, notlar: notlar }; }
    P.surum = SURUM;
    return { surum: SURUM, degisti: once < SURUM, notlar: notlar };
  }
  // kimlikten konuma
  function aboneIndeks(P, uid) { var abs = dizi(P && P.aboneler); for (var i = 0; i < abs.length; i++) if (abs[i].uid === uid) return i; return -1; }
  function aboneBul(P, uid) { var i = aboneIndeks(P, uid); return i >= 0 ? P.aboneler[i] : null; }
  // tesisat planının bağlı panosu: { a, i, al, k, ad } ya da null. Hedef boşsa ilk abone (eski davranış)
  function hedefCoz(P, hedef) {
    var abs = dizi(P && P.aboneler); if (!abs.length) return null;
    var p = String(hedef || '').split('/'), i = p[0] ? aboneIndeks(P, p[0]) : 0; if (i < 0) return null;
    var a = abs[i];
    if (p.length > 1) { var al = null, k = -1; dizi(a.altPanolar).forEach(function (x, j) { if (x.uid === p[1]) { al = x; k = j; } }); if (!al) return null; return { a: a, i: i, al: al, k: k, ad: al.ad || (a.ad + ' alt pano') }; }
    return { a: a, i: i, al: null, k: -1, ad: a.ad || 'Abone ' + (i + 1) };
  }

  // ---------------------------------------------------------------- tekrarlı katlar
  // P.katlar: kat tanımları; tanıma bağlanan abone (katTanim) ilk katın şablonudur, diğer katlarda kopyaları (kopya: {k: şablon uid, f: kat})
  // üretilir. Kopyalar gerçek abonedir. Bağlar kimlikle tutulduğu için sıra değişince yeniden eşleme gerekmez.
  // KAT: kat listesi (calc KATLAR), katKatlari: tanımın katları (calc). Dönüş: değişti mi.
  function katSenkron(P, KAT, katKatlari, klon) {
    if (!P) return false;
    var abs = dizi(P.aboneler), T = dizi(P.katlar), tan = {};
    T.forEach(function (t) { if (!t.id) t.id = kimlik('k'); tan[t.id] = t; });
    if (!T.length && !abs.some(function (a) { return a.kopya || a.katTanim; })) return false;
    klon = klon || function (o) { return JSON.parse(JSON.stringify(o)); };
    var once = abs.slice(), sablonlar = {};
    abs.forEach(function (a) { if (a.kopya) return; if (a.katTanim && !tan[a.katTanim]) delete a.katTanim; if (a.katTanim) { if (!a.uid) a.uid = kimlik('a'); (sablonlar[a.katTanim] = sablonlar[a.katTanim] || []).push(a); } });
    var eski = {}; abs.forEach(function (a) { if (a.kopya) eski[a.kopya.k + '|' + a.kopya.f] = a; });
    // ayrılmış kopya (v134): kullanıcı bu kattaki daireyi şablondan ayırıp tek başına düzenliyor; aynı kat-şablon çifti için yeni kopya üretilmez
    var ayrik = {}; abs.forEach(function (a) { if (!a.kopya && a.ayrik && a.ayrik.k) ayrik[a.ayrik.k + '|' + a.ayrik.f] = a; });
    var kopyalar = {};
    Object.keys(sablonlar).forEach(function (tid) {
      var t = tan[tid], kl = katKatlari(t), sb = sablonlar[tid], liste = kopyalar[tid] = [];
      sb.forEach(function (a) { if (kl[0] && a.kat !== kl[0]) a.kat = kl[0]; });
      var nT = sb.length;
      kl.slice(1).forEach(function (kat, fi) {
        sb.forEach(function (a) {
          if (ayrik[a.uid + '|' + kat]) return;
          var key = a.uid + '|' + kat, c = eski[key] || {}, yeni = klon(a), m = String(a.ad || 'D').match(/^(.*?)(\d+)(\D*)$/);
          var uidC = c.uid || kimlik('a'), hU = {}, aU = {};   // kopyanın kendi kimlikleri korunur
          dizi(c.hatlar).forEach(function (h, j) { hU[j] = h.uid; }); dizi(c.altPanolar).forEach(function (al, j) { aU[j] = al.uid; });
          delete yeni.uid; delete yeni.katTanim; delete yeni.kolonMesafe;
          var KS = kat === 'Asma Kat' || kl[0] === 'Asma Kat' ? KAT : KAT.filter(function (q) { return q !== 'Asma Kat'; }), kaydir = KS.indexOf(kat) - KS.indexOf(kl[0]);   // v134: asma kat kaydırmada sayılmaz
          dizi(yeni.altPanolar).forEach(function (al, j) { var ix = KS.indexOf(al.kat); if (ix >= 0 && KS[ix + kaydir]) al.kat = KS[ix + kaydir]; al.uid = aU[j] || kimlik('p'); dizi(al.hatlar).forEach(function (h) { h.uid = kimlik('h'); }); });
          dizi(yeni.hatlar).forEach(function (h, j) { h.uid = hU[j] || kimlik('h'); });
          Object.keys(c).forEach(function (k) { delete c[k]; });
          Object.assign(c, yeni, { uid: uidC, ad: m ? m[1] + (parseInt(m[2], 10) + (fi + 1) * nT) + m[3] : (a.ad || 'D') + ' (' + kat + ')', kat: kat, kopya: { k: a.uid, f: kat } });
          liste.push(c);
        });
      });
    });
    var son = {}; abs.forEach(function (a) { if (!a.kopya && a.katTanim) son[a.katTanim] = a; });
    var yeniL = [];
    abs.forEach(function (a) { if (a.kopya) return; yeniL.push(a); Object.keys(son).forEach(function (tid) { if (son[tid] === a) yeniL = yeniL.concat(kopyalar[tid] || []); }); });
    var degisti = yeniL.length !== once.length || yeniL.some(function (a, i) { return a !== once[i]; });
    if (degisti) P.aboneler = yeniL;
    return degisti;
  }
  // tekrarlı katın kopyalanan katlarında (ilk kat hariç) elle girilmiş, aynı cinsteki daireler: kopyalarla çift sayılır
  function katCakisma(P, katKatlari) {
    var abs = dizi(P && P.aboneler), out = [];
    dizi(P && P.katlar).forEach(function (t) {
      var sb = abs.filter(function (a) { return a.katTanim === t.id && !a.kopya; }); if (!sb.length) return;
      var kl = katKatlari(t).slice(1), cins = {}; sb.forEach(function (a) { cins[a.cins || 'KONUT'] = 1; });
      abs.forEach(function (a) { if (!a.kopya && !a.katTanim && !a.ayrik && kl.indexOf(a.kat) >= 0 && cins[a.cins || 'KONUT'] && out.indexOf(a) < 0) out.push(a); });
    });
    return out;
  }
  // veri modeli doğrulaması: kırık bağlar (silinmiş aboneye bağlı plan, olmayan kat tanımı, sahipsiz kopya...)
  function dogrula(P) {
    var s = [], abs = dizi(P && P.aboneler), uid = {};
    abs.forEach(function (a) { if (a.uid) uid[a.uid] = a; });
    dizi(P && P.tplan && P.tplan.planlar).forEach(function (pl) { if (pl.hedef && !hedefCoz(P, pl.hedef)) s.push({ seviye: 'HATA', yer: 'Tesisat planı "' + (pl.ad || '') + '"', not: 'bağlı olduğu pano artık yok' }); });
    abs.forEach(function (a) { if (a.kopya && !uid[a.kopya.k]) s.push({ seviye: 'HATA', yer: a.ad, not: 'şablonu silinmiş kopya' }); });
    var tan = {}; dizi(P && P.katlar).forEach(function (t) { tan[t.id] = t; });
    abs.forEach(function (a) { if (a.katTanim && !tan[a.katTanim]) s.push({ seviye: 'UYARI', yer: a.ad, not: 'olmayan kat tanımına bağlı' }); });
    // plan linyesi ↔ yükleme tablosu satırı (tpAktar ile kurulur)
    dizi(P && P.tplan && P.tplan.planlar).forEach(function (pl) {
      if (!pl.linyeHat) return; var h = hedefCoz(P, pl.hedef); if (!h) return; var pano = h.al || h.a, var_ = {}; dizi(pano.hatlar).forEach(function (x) { if (x.uid) var_[x.uid] = 1; });
      var kayip = Object.keys(pl.linyeHat).filter(function (no) { return !var_[pl.linyeHat[no]]; });
      if (kayip.length) s.push({ seviye: 'UYARI', yer: 'Tesisat planı "' + (pl.ad || '') + '"', not: 'L' + kayip.join(', L') + ' linyesi yükleme tablosunda artık yok (tablo elle değiştirilmiş): plandan yeniden aktarın' });
    });
    if (P && P.ges && P.ges.aboneUid && !uid[P.ges.aboneUid]) s.push({ seviye: 'UYARI', yer: 'Çatı GES', not: 'bağlı abone artık yok (otomatik seçime döner)' });
    return s;
  }

  // ---------------------------------------------------------------- kat numarası (v135: tek fonksiyon)
  // Önceden üç ayrı kopya vardı: calc.js katNoC (kat adı), sema.js katNo (şema bantları), kat.js katNo (plan başlığı yazısı).
  // Bodrum n → −n, numarasız bodrum → −1 (ayir: −1,5; kolon şemasında "Bodrum 1" ile aynı banda düşmesin diye, önceki şema davranışı),
  // zemin 0, asma kat 0,5, çatı 99 (üst sınır işareti), "N. kat" / "N. normal kat" → N; kat adı alanında yalnız sayıyla başlıyorsa o sayı
  // (sec.metin: serbest plan yazısında bu kural kapalı, "5.7 m²" kat sanılmasın); bulunamazsa null. sec: { ayir, metin }.
  function katNumara(k, sec) {
    sec = sec || {}; var ayir = sec.ayir;
    var t = String(k == null ? '' : k).toLocaleLowerCase('tr').trim(); if (!t) return null;
    if (/bodrum/.test(t)) { var b = t.match(/(\d+)\s*\.?\s*bodrum|bodrum\s*(\d+)/); var n = b ? +(b[1] || b[2]) : 0; return -(n || 1) - (ayir && !n ? 0.5 : 0); }
    if (/zemin/.test(t)) return 0; if (/asma/.test(t)) return 0.5; if (/[çc]at[ıi]/.test(t)) return 99;   // CATI (Türkçe küçültmede 'catı') da
    var m = t.match(/(\d+)\s*\.?\s*(normal\s*)?kat/) || (sec.metin ? null : t.match(/^(\d+)/)); return m ? +m[1] : null;
  }
  var api = { SURUM: SURUM, katNumara: katNumara, kimlik: kimlik, kimlikVer: kimlikVer, goc: goc, aboneIndeks: aboneIndeks, aboneBul: aboneBul, hedefCoz: hedefCoz, katSenkron: katSenkron, katCakisma: katCakisma, dogrula: dogrula };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanVeri = api;
})(typeof window !== 'undefined' ? window : this);
