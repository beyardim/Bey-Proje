// v229: bir dairenin tesisatını simetrik (ayna, dönük ya da aynı) daireye aktarma. Eşleşme oda ölçülerinden bulunur (DOM'suz).
(function (root) {
  // 8 dönüşüm: x' = a x + c y, y' = b x + d y; önce aynalar
  var M8 = [[-1, 0, 0, 1, 'ayna (sağ, sol)'], [1, 0, 0, -1, 'ayna (üst, alt)'], [-1, 0, 0, -1, '180° dönük'], [1, 0, 0, 1, 'aynı yönde'], [0, 1, 1, 0, 'ayna ve 90° dönük'], [0, -1, -1, 0, 'ayna ve 90° dönük'], [0, 1, -1, 0, '90° dönük'], [0, -1, 1, 0, '90° dönük']];
  function uyg(T, x, y) { return [T.a * x + T.c * y + T.tx, T.b * x + T.d * y + T.ty]; }
  function kutu(o) { return { i: o.i, x: (o.x1 + o.x2) / 2, y: (o.y1 + o.y2) / 2, w: o.x2 - o.x1, h: o.y2 - o.y1, A: o.A, ad: String(o.ad || '').toLocaleUpperCase('tr').replace(/[\d\s.\-]+/g, ''), o: o }; }
  function odaBul(K, Mi, O, q) {   // sembolün odası: duvar sembolünde yüzünün önü
    var a = q.r == null ? null : q.r * Math.PI / 180, D = a == null ? [0] : [0.2, 0.35, -0.2]; for (var i = 0; i < D.length; i++) for (var j = 0; j < O.length; j++) if (K.odadaMi(Mi, O[j], q.x + (a == null ? 0 : Math.cos(a) * D[i]), q.y + (a == null ? 0 : Math.sin(a) * D[i]))) return O[j]; return null;
  }
// bu dairenin odaları: panonun odasından kapılarla gidilen, sembolü olan odalar. Merdiven ve kat holünden öteye geçilmez (komşu daireye taşmasın).
  function kaynakOdalar(K, Mi, pl) {
    var O = K.odalar(Mi), v = {}, komsu = {}, ORT = /merdiven|sahanl|asans|kat hol/; (pl.semboller || []).forEach(function (q) { var o = odaBul(K, Mi, O, q); if (o) v[o.i] = o; }); var hepsi = Object.keys(v).map(function (k) { return v[k]; });
    komsu = K.komsuOdalar(Mi);
    var gez = function (b) { var g = {}, Q = [b]; g[b] = 1; while (Q.length) (komsu[Q.pop()] || []).forEach(function (i) { if (!g[i] && v[i] && !ORT.test(String(v[i].ad || '').toLocaleLowerCase('tr'))) { g[i] = 1; Q.push(i); } }); return g; };
    var bas = pl.pano && odaBul(K, Mi, O, pl.pano), en = bas ? gez(bas.i) : {}, say = function (g) { return hepsi.filter(function (o) { return g[o.i]; }).length; }; if (say(en) < 2) hepsi.forEach(function (o) { var g = gez(o.i); if (say(g) > say(en)) en = g; });
    var R = hepsi.filter(function (o) { return en[o.i]; }); return R.length ? R : hepsi;
  }
  // dönüş: { T, ad, es: {kaynak oda i: hedef oda}, n, top, oran } ya da null
  function eslestir(K, MiA, pl, MiB) {
    var ayni = MiA === MiB, A = kaynakOdalar(K, MiA, pl).map(kutu), B = K.odalar(MiB).map(kutu), en = null; if (!A.length || !B.length) return null; var topA = A.reduce(function (t, o) { return t + o.A; }, 0), sira = A.slice().sort(function (p, q) { return q.A - p.A; }), src = {}; A.forEach(function (o) { src[o.i] = 1; });
    M8.forEach(function (m, mi) {
      var dik = m[0] === 0, boy = function (o, p) { return Math.abs((dik ? o.h : o.w) - p.w) < 0.25 && Math.abs((dik ? o.w : o.h) - p.h) < 0.25 && Math.abs(o.A - p.A) < 0.1 * o.A + 0.3; };
      sira.slice(0, 4).forEach(function (a0) { B.forEach(function (b0) {
        if (!boy(a0, b0)) return; var T = { a: m[0], b: m[1], c: m[2], d: m[3], tx: 0, ty: 0 }, p0 = uyg(T, a0.x, a0.y); T.tx = b0.x - p0[0]; T.ty = b0.y - p0[1]; if (ayni && mi === 3 && Math.hypot(T.tx, T.ty) < 0.5) return;
        var es = {}, kul = {}, w = 0, n = 0, ad = 0, sx = 0, sy = 0, kendi = 0; A.forEach(function (o) { var p = uyg(T, o.x, o.y), eb = null, ed = 0.35; B.forEach(function (q) { if (kul[q.i] || !boy(o, q)) return; var d = Math.hypot(q.x - p[0], q.y - p[1]); if (d < ed) { ed = d; eb = q; } }); if (!eb) return; kul[eb.i] = 1; es[o.i] = eb.o; w += o.A; n++; sx += eb.x - p[0]; sy += eb.y - p[1]; if (o.ad && o.ad === eb.ad) ad++; if (ayni && src[eb.i]) kendi++; });
        if (!n || (ayni && kendi > n / 3)) return; var pu = w / topA + 0.15 * ad / A.length - mi * 0.002; if (!en || pu > en.pu + 1e-9) { T.tx += sx / n; T.ty += sy / n; en = { pu: pu, T: T, ad: m[4], es: es, n: n, top: A.length, oran: w / topA }; }
      }); });
    }); return en;
  }
  function don(T, r) { if (r == null) return r; var a = r * Math.PI / 180, x = Math.cos(a), y = Math.sin(a); return Math.round(Math.atan2(T.b * x + T.d * y, T.a * x + T.c * y) * 1800 / Math.PI) / 10; }
  // planın sembollerini hedef mimariye taşır; duvara oturmayan ya da odası eşleşmeyenler "sorun" listesinde
  function aktar(K, MiB, pl, E, kimlik) {
    var T = E.T, sorun = [], idM = {}, anah = {}, OB = K.odalar(MiB); Object.keys(E.es).forEach(function (k) { anah[k] = E.es[k].anahtar; }); var odaA = {}; (E.odaA || []).forEach(function (o) { odaA[o.anahtar] = anah[o.i]; });
    var eskiDe = function (q, t) { if (!E.MiA) return false; var d = { t: t, x: q.x, y: q.y, r: q.r }; return !K.yasla(E.MiA, d, 0, 0.45) || Math.hypot(d.x - q.x, d.y - q.y) >= 0.3 || Math.abs(((d.r - q.r) % 360 + 540) % 360 - 180) >= 30; };   // kaynakta da duvarda değildi (dış kapı zili gibi): olduğu gibi taşınır
    var tasi = function (q, tur) {
      var y = Object.assign({}, q), p = uyg(T, q.x, q.y); y.x = Math.round(p[0] * 1000) / 1000; y.y = Math.round(p[1] * 1000) / 1000; if (q.r != null) y.r = don(T, q.r); if (q.oda && odaA[q.oda]) y.oda = odaA[q.oda]; delete y.cizimYazi; if (!q.t && !tur) return y;
      if (K.DUVAR_TUR[tur || q.t] && q.r != null) { var d = { t: q.t || tur, x: y.x, y: y.y, r: y.r }, ok = K.yasla(MiB, d, 0, 0.45), f = ok ? Math.abs(((d.r - y.r) % 360 + 540) % 360 - 180) : 180; if (ok && f < 30 && Math.hypot(d.x - y.x, d.y - y.y) < 0.3) { y.x = d.x; y.y = d.y; y.r = d.r; } else if (!eskiDe(q, tur || q.t)) sorun.push({ t: tur || q.t, x: y.x, y: y.y, neden: 'duvara oturmuyor' }); }
      else if (!odaBul(K, MiB, OB, y) && (!E.MiA || odaBul(K, E.MiA, K.odalar(E.MiA), q))) sorun.push({ t: tur || q.t, x: y.x, y: y.y, neden: 'oda dışında kalıyor' }); return y;
    };
    var OA = E.MiA ? K.odalar(E.MiA) : null, hdf = {}, kay = {}, KO = []; Object.keys(E.es).forEach(function (k) { kay[k] = 1; if (E.MiA === MiB) hdf[E.es[k].i] = 1; }); if (OA) KO = OA.filter(function (o) { return kay[o.i]; });
    var bizim = function (q) { if (!OA) return true; var o = odaBul(K, E.MiA, OA, q); if (o && kay[o.i]) return true; if (o && hdf[o.i]) return false; return KO.some(function (k) { return q.x > k.x1 - 1.2 && q.x < k.x2 + 1.2 && q.y > k.y1 - 1.2 && q.y < k.y2 + 1.2; }); }, yabanci = (pl.semboller || []).filter(function (q) { return !bizim(q); });
    var S = (pl.semboller || []).filter(function (q) { return yabanci.indexOf(q) < 0; }).map(function (q) { var y = tasi(q); y.id = kimlik('s'); if (q.id) idM[q.id] = y.id; return y; }); S.forEach(function (y) { if (y.kutu) { if (idM[y.kutu]) y.kutu = idM[y.kutu]; else delete y.kutu; } if (y.anh) { if (idM[y.anh]) y.anh = idM[y.anh]; else delete y.anh; } });
    var out = { semboller: S, pano: pl.pano ? tasi(pl.pano, 'pano') : null, sorun: sorun, yabanci: yabanci }; if (pl.buatlar) out.buatlar = pl.buatlar.filter(bizim).map(function (b) { var y = tasi(b), k = b.kapi && isFinite(b.kapi.x) ? uyg(T, b.kapi.x, b.kapi.y) : null; if (k) y.kapi = Object.assign({}, b.kapi, { x: k[0], y: k[1] }); var h = OB.filter(function (o) { return o.anahtar === y.oda; })[0]; if (h) y.odaAd = h.isim; return y; });
    if (pl.gecis) out.gecis = Array.isArray(pl.gecis) ? pl.gecis.map(function (g) { return g && isFinite(g.x) ? tasi(g) : g; }) : JSON.parse(JSON.stringify(pl.gecis)); if (pl.rotaNokta) { out.rotaNokta = {}; Object.keys(pl.rotaNokta).forEach(function (n) { out.rotaNokta[n] = (pl.rotaNokta[n] || []).map(function (p) { return uyg(T, p[0], p[1]); }); }); } return out;
  }
  var A = { eslestir: eslestir, aktar: aktar, kaynakOdalar: kaynakOdalar, uyg: uyg, don: don };
  if (typeof module !== 'undefined' && module.exports) module.exports = A; else root.TuelsanSimetri = A;
})(typeof window !== 'undefined' ? window : this);
