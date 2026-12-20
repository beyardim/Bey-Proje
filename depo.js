/* Depolama yardımcıları (saf, DOM'suz; tarayıcıda TuelsanDepo, Node'da module.exports):
   bayt sayımı, FNV-1a özet, gzip sıkıştırma (CompressionStream), parçalama, belge hazırlama / açma, proje bütünlük denetimi.
   claude.ai veritabanında bir belge en çok 256 KiB'tır (db.d.ts); DEPO_SINIR güvenlik payıyla 240 KiB. */
(function (root) {
  'use strict';
  var V = typeof module !== 'undefined' ? require('./veri.js') : root.TuelsanVeri;
  var DEPO_SINIR = 240 * 1024;
  function bayt(s) { try { return new TextEncoder().encode(s).length; } catch (e) { return String(s).length * 2; } }
  function ozetAl(s) {   // FNV-1a 32 bit: bozulma tespiti için (güvenlik amaçlı değil)
    var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ('0000000' + h.toString(16)).slice(-8);
  }
  function gzVar() { return typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined'; }
  function b64(u) { var s = '', k = 0x8000; for (var i = 0; i < u.length; i += k) s += String.fromCharCode.apply(null, u.subarray(i, i + k)); return btoa(s); }
  function b64c(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function sikistirStr(s) {
    if (!gzVar()) return Promise.resolve(null);
    var cs = new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Response(cs).arrayBuffer().then(function (ab) { return 'gz1:' + b64(new Uint8Array(ab)); });
  }
  function acStr(s) {
    if (typeof s !== 'string' || s.indexOf('gz1:') !== 0) return Promise.resolve(s);
    if (!gzVar()) return Promise.reject(new Error('Bu tarayıcı sıkıştırılmış kaydı açamıyor'));
    var ds = new Blob([b64c(s.slice(4))]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(ds).text();
  }
  function parcala(s, n) { var out = [], i = 0, adim = Math.floor(n / 4); while (i < s.length) { var j = Math.min(s.length, i + adim); out.push(s.slice(i, j)); i = j; } return out; }   // UTF-8 en kötü 4 bayt/karakter
  // büyük metni belge(ler)e çevir: { ana: {...alanlar}, parcalar: [metin] } — ana alanlar: veri | veriGz | parca (+ ozet, boyut)
  function belgeHazirla(veri) {
    var b = bayt(veri), oz = ozetAl(veri);
    if (b <= DEPO_SINIR) return Promise.resolve({ ana: { veri: veri, ozet: oz, boyut: b }, parcalar: [] });
    return sikistirStr(veri).then(function (gz) {
      if (gz && bayt(gz) <= DEPO_SINIR) return { ana: { veriGz: gz, ozet: oz, boyut: b }, parcalar: [] };
      var p = parcala(gz || veri, DEPO_SINIR);
      return { ana: { parca: p.length, ozet: oz, boyut: b }, parcalar: p };
    });
  }
  // belgeden metni geri kur ve özeti denetle; parcaBul(k) k. parçanın metnini verir
  function belgeAc(d, parcaBul) {
    var p;
    if (typeof d.veri === 'string') p = Promise.resolve(d.veri);
    else if (typeof d.veriGz === 'string') p = acStr(d.veriGz);
    else if (d.parca > 0) { var a = []; for (var k = 0; k < d.parca; k++) { var x = parcaBul(k); if (typeof x !== 'string') return Promise.reject(new Error('eksik parça ' + (k + 1) + '/' + d.parca)); a.push(x); } p = acStr(a.join('')); }
    else return Promise.reject(new Error('kayıt boş'));
    return p.then(function (v) { if (d.ozet && ozetAl(v) !== d.ozet) throw new Error('özet tutmuyor (kayıt bozulmuş)'); return v; });
  }
  // proje metninin bütünlüğü: JSON, temel alanlar, kopuk bağlar (veri.js)
  function projeDenetle(veri) {
    var P; try { P = JSON.parse(veri); } catch (e) { return { ok: false, neden: 'JSON okunamadı: ' + e.message }; }
    if (!P || typeof P !== 'object' || Array.isArray(P)) return { ok: false, neden: 'proje nesnesi değil' };
    if (!Array.isArray(P.aboneler) && !P.agb) return { ok: false, neden: 'abone listesi yok' };
    var uy = []; try { uy = V.dogrula(P); } catch (e) { }
    return { ok: true, P: P, uyari: uy };
  }

  var api = { DEPO_SINIR: DEPO_SINIR, bayt: bayt, ozetAl: ozetAl, gzVar: gzVar, sikistirStr: sikistirStr, acStr: acStr, parcala: parcala, belgeHazirla: belgeHazirla, belgeAc: belgeAc, projeDenetle: projeDenetle };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanDepo = api;
})(typeof window !== 'undefined' ? window : this);
