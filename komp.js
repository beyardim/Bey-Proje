// v226: Kompanzasyon ve fatura çekirdeği (DOM'suz). Faturadaki aktif / endüktif / kapasitif enerjiden oran, reaktif bedel, gereken güç, kademe ve malzeme.
// Dayanak: EPDK Tarife Uygulamalarına İlişkin Usul ve Esaslar md. 13 (Kurul Kararı 10961, RG 30.04.2022); Reaktif güç kompanzasyonu tebliği RG 17.02.2000/23967 md. 5.1.
(function (root) {
  var K3 = Math.sqrt(3), U = 400;
  var STD = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600];
  var CT = [30, 40, 50, 60, 75, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1250, 1500, 2000, 2500, 3000];
  // bakır PVC, boru içinde, üç yüklü iletken (TS HD 60364-5-52, B1); kondansatör kablosu en az 2,5 mm²
  var KABLO = [[2.5, 21], [4, 28], [6, 36], [10, 50], [16, 68], [25, 89], [35, 110], [50, 134], [70, 171], [95, 207], [120, 239], [150, 262], [185, 296], [240, 346]], GRUP = { 2: 0.80, 3: 0.70, 4: 0.65 };   // paralel kablo gruplaması (B.52.17)
  var KOND = [30, 25, 20, 15, 12.5, 10, 7.5, 5, 2.5, 1.5, 1, 0.5];
  var ABONE = { ticari: 'Ticarethane / sanayi (üç fazlı)', mesken: 'Mesken', aydinlatma: 'Aydınlatma', tekfaz: 'Tek fazla beslenen' };
  var TIP = { std: ['Standart kondansatör (400 V)', 400, 0], guc: ['Güçlendirilmiş kondansatör (440 V)', 440, 0], p7: ['%7 seri reaktörlü (kondansatör 480 V)', 480, 0.07] };
  function num(v) { if (typeof v === 'number') return isFinite(v) ? v : 0; var s = String(v == null ? '' : v).trim().replace(/[\s₺]/g, ''); if (/,/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); var n = parseFloat(s); return isFinite(n) ? n : 0; }
  function ust(L, v) { for (var i = 0; i < L.length; i++) if (L[i] >= v - 1e-9) return L[i]; return null; }
  function yeni() { return { ad: '', abone: 'ticari', kurulu: '', trafo: '', birim: '', talep: '', saat: '', hedef: '0,99', tip: 'std', role: '', elleQ: '', at: '', olcu: 'ag', yatirim: '', ay: [] }; }
  // md. 13: sınıf ve sınırlar
  function sinif(p) {
    var s = num(p.kurulu), o = { kva: s }; if (p.abone !== 'ticari') { o.muaf = ABONE[p.abone] + ' aboneliğine reaktif enerji tarifesi uygulanmaz (md. 13/1).'; return o; }
    if (!(s > 0)) { o.eksik = 1; return o; } if (s <= 15) { o.muaf = 'Kurulu güç 15 kW ve altında: reaktif enerji tarifesi uygulanmaz (md. 13/1).'; return o; } o.end = s < 50 ? 0.33 : 0.20; o.kap = s < 50 ? 0.20 : 0.15; o.fikra = s < 50 ? '13/2' : '13/3'; return o;
  }
  // bir ay: P tüketime esas aktif, Qe çekilen (endüktif), Qk verilen (kapasitif) enerji
  function ayHesap(a, S, birim) {
    var P = num(a.p), e = num(a.e), k = num(a.k), o = { ay: a.ay, p: P, e: e, k: k, re: P > 0 ? e / P : e > 0 ? Infinity : 0, rk: P > 0 ? k / P : k > 0 ? Infinity : 0, esas: 0, neden: '' };
    if (S.end) { o.eAs = e > S.end * P + 1e-9; o.kAs = k > S.kap * P + 1e-9; if (o.eAs && o.kAs) { o.esas = Math.max(e, k); o.neden = (e >= k ? 'endüktif' : 'kapasitif') + ' (iki sınır da aşıldı, büyük olan)'; } else if (o.eAs) { o.esas = e; o.neden = 'endüktif'; } else if (o.kAs) { o.esas = k; o.neden = 'kapasitif'; } else if (P > 0 && e === 0 && k === 0) { o.esas = 0.9 * P; o.neden = 'reaktif sayaç iki yönde de sıfır (md. 13/7: aktifin 0,90 katı)'; o.sifir = 1; } }
    o.bedel = o.esas * birim; return o;
  }
  function gunSay(ay) { var m = /^(\d{4})-(\d\d)$/.exec(ay || ''); return m ? new Date(Date.UTC(+m[1], +m[2], 0)).getUTCDate() : 30; }
  // kademe: 1:1:2:2:… oranı; toplamı gereken gücü karşılayan dizilerden fazlası az, ilk kademesi küçük olanı (en çok 12 kademe)
  function kademe(Q, n0, b0) {   // b0: rölenin algılayabileceği en küçük ilk kademe (C/k ≥ 0,05)
    if (!(Q > 0)) return null; var B = [0.5, 1, 1.5, 2.5, 5, 7.5, 10, 12.5, 15, 20, 25, 30], en = null; (n0 ? [n0] : [6, 8, 10, 12]).forEach(function (n) { B.forEach(function (b) { if (b0 && b < b0 - 1e-9) return; var t = b * (2 * n - 2); if (t < Q - 1e-9) return; var pn = (t - Q) / Q + 3 * b / Q; if (!en || pn < en.pn - 1e-9 || (Math.abs(pn - en.pn) < 1e-9 && n > en.n)) en = { n: n, b: b, top: t, pn: pn }; }); });
    if (!en) return { yetmez: 1, enCok: 30 * (2 * (n0 || 12) - 2) }; en.L = []; for (var i = 0; i < en.n; i++) en.L.push(i < 2 ? en.b : 2 * en.b); return en;
  }
  function parcala(q) { var L = [], k = q; for (var g = 0; g < 20 && k > 1e-9; g++) { var c = KOND.filter(function (x) { return x <= k + 1e-9; })[0]; if (!c) break; L.push(c); k = Math.round((k - c) * 100) / 100; } return L; }
  function kablo(I) { for (var i = 0; i < KABLO.length; i++) if (KABLO[i][1] >= I - 1e-9) return { s: KABLO[i][0], n: 1 }; for (var n = 2; n <= 4; n++) for (var j = 7; j < KABLO.length; j++) if (KABLO[j][1] * n * GRUP[n] >= I - 1e-9) return { s: KABLO[j][0], n: n }; return null; }   // daha büyüğünde bara
  function kabloYazi(k) { return k ? (k.n > 1 ? k.n + 'x(' : '') + '3x' + String(k.s).replace('.', ',') + (k.n > 1 ? ')' : '') + ' mm²' : 'bakır bara'; }
  // etiket gücü: kondansatör anma gerilimi 400 V'tan büyükse ve seri reaktör varsa, 400 V'ta istenen gücü veren anma gücü
  function etiket(q, tip) { var T = TIP[tip] || TIP.std; return q * Math.pow(T[1] / U, 2) * (1 - T[2]); }
  function hesapla(p) {
    p = p || yeni(); var S = sinif(p), br = num(p.birim), R = { S: S, birim: br, uyari: [], bilgi: [] }, A = (p.ay || []).filter(function (a) { return num(a.p) > 0 || num(a.e) > 0 || num(a.k) > 0; });
    R.ay = A.map(function (a) { return ayHesap(a, S, br); }); var tp = function (f) { return R.ay.reduce(function (t, o) { return t + f(o); }, 0); };
    R.top = { p: tp(function (o) { return o.p; }), e: tp(function (o) { return o.e; }), k: tp(function (o) { return o.k; }), esas: tp(function (o) { return o.esas; }), bedel: tp(function (o) { return o.bedel; }), ceza: R.ay.filter(function (o) { return o.esas > 0; }).length };
    if (S.eksik) R.uyari.push('Kurulu gücü yazın: sınırlar ona göre değişir.'); if (S.kva > 45 && S.kva < 55) R.bilgi.push('Kurulu güç 50 kVA sınırına yakın. Sınıfı faturadaki ya da sözleşmedeki değerle doğrulayın.');
    R.ay.forEach(function (o) { if (o.sifir) R.uyari.push(ayAdi(o.ay) + ': iki reaktif değer de sıfır. Faturayı kontrol edin; sayaç gerçekten sıfır yazdıysa aktifin 0,90 katı faturalanır.'); if (!o.p && (o.e || o.k)) R.uyari.push(ayAdi(o.ay) + ': aktif enerji yazılmamış.'); });
    if (R.top.esas > 0 && !br) R.bilgi.push('Tutar için reaktif enerji birim bedelini (₺/kVArh) faturadan ya da güncel EPDK tarifesinden yazın.');
    // ---- endüktif: gereken kondansatör
    var c2 = Math.min(1, Math.max(0, num(p.hedef) || 0.99)), t2 = Math.tan(Math.acos(c2)), sa = num(p.saat), en = null; if (S.end && t2 > S.end + 1e-9) R.uyari.push('Hedef cos φ ' + yz(c2, 2) + ' ile oran %' + yz(t2 * 100, 0) + ' olur, sınır %' + yz(S.end * 100, 0) + '. Hedefi yükseltin.');
    R.ay.forEach(function (o) { if (!(o.p > 0)) return; var h = Math.min(sa > 0 ? sa : 24 * gunSay(o.ay), 24 * gunSay(o.ay)), Pm = num(p.talep) > 0 ? num(p.talep) : o.p / h, q = Pm * (o.re - t2); if (!en || q > en.q) en = { q: q, P: Pm, t1: o.re, ay: o.ay, h: h }; });
    R.t2 = t2; R.c2 = c2; R.en = en; if (en) en.c1 = Math.cos(Math.atan(en.t1)); R.Qc = en ? Math.max(0, en.q) : 0; R.kaynak = num(p.talep) > 0 ? 'talep' : sa > 0 ? 'saat' : 'ay';
    if (R.ay.length && !(num(p.elleQ) > 0) && R.Qc > 0 && R.kaynak !== 'talep') R.uyari.push('Güç, ' + (R.kaynak === 'saat' ? 'çalışma saatine bölünen' : 'ayın bütün saatlerine bölünen') + ' ortalamadan bulundu. Tepe yükte yetmeyebilir: faturadaki en yüksek talep gücünü (demant, kW) yazın.');
    R.elle = num(p.elleQ) > 0; R.Q = R.elle ? num(p.elleQ) : R.Qc;
    // ---- kapasitif: gereken şönt reaktör (ortalama)
    var kk = null; R.ay.forEach(function (o) { if (!S.kap || !o.kAs) return; var h = 24 * gunSay(o.ay), q = (o.k - 0.5 * S.kap * o.p) / h; if (!kk || q > kk.q) kk = { q: q, ay: o.ay }; }); R.kap = kk;
    if (kk) R.uyari.push('Kapasitif sınır aşılıyor: kondansatör eklemek bunu büyütür. Önce mevcut pano denetlenmeli (röle ayarı, C/k, takılı kalan kontaktör, sabit kademe).');
    // ---- kademe ve malzeme
    var n0 = +p.role || 0; if (R.Q > 0) { var Iy = num(p.trafo) > 0 ? num(p.trafo) * 1000 / (K3 * U) : num(p.talep) > 0 ? num(p.talep) * 1000 / (K3 * U * 0.8) : 0; R.at = num(p.at) || (Iy ? ust(CT, Iy) : null); var b0 = R.at ? 0.05 * R.at / 5 * K3 * U / 1000 : 0, kd = kademe(R.Q, n0), ke = b0 ? kademe(R.Q, n0, b0) : null; if (ke && !ke.yetmez && ke.top <= Math.max(kd.top * 1.3, R.Q * 1.35)) kd = ke; if (kd.yetmez) R.uyari.push('Gereken ' + yz(R.Q, 0) + ' kVAr, ' + (n0 || 12) + ' kademeli tek panoda karşılanamıyor (en çok ' + yz(kd.enCok, 0) + ' kVAr). İkinci pano gerekir.'); else R.kd = kd; }
    if (R.kd) {
      var T = TIP[p.tip] || TIP.std; R.kad = R.kd.L.map(function (q, i) { var I = q * 1000 / (K3 * U), s = ust(STD, 1.7 * I), kb = kablo(Math.max(s, 1.43 * I)); return { no: i + 1, q: q, I: I, sig: s, kont: 1.5 * I, kablo: kb, par: p.tip && p.tip !== 'std' ? null : parcala(q), et: etiket(q, p.tip) }; });
      R.Iq = R.kd.top * 1000 / (K3 * U); R.salter = ust(STD, 1.43 * R.Iq); R.anaKablo = kablo(Math.max(R.salter || 0, 1.43 * R.Iq)); R.tip = T;
      if (R.at) { R.ck = R.kad[0].I / (R.at / 5); if (R.ck < 0.05) R.uyari.push('İlk kademe akım trafosuna göre küçük (C/k = ' + yz(R.ck, 3) + '). Rölelerin çoğu 0,05 altını algılamaz: ilk kademeyi büyütün ya da akım trafosunu küçültün.'); } else R.bilgi.push('C/k ayarı için trafo gücünü ya da akım trafosu değerini yazın.');
      if (R.kd.top > R.Q * 1.35 && R.Q > 2) R.bilgi.push('Kademe toplamı gerekenden %' + yz((R.kd.top / R.Q - 1) * 100, 0) + ' fazla; röle fazlasını devreye almaz, yer ve maliyet için bilin.');
      if (p.olcu === 'og' && num(p.trafo) > 0) R.sabit = sabit(num(p.trafo));
    }
    var yt = num(p.yatirim); if (yt > 0 && R.top.bedel > 0) R.geri = yt / (R.top.bedel / R.ay.length); return R;
  }
  function sabit(S) { return [2.5, 5, 7.5, 10, 12.5, 15, 20, 25, 30, 40, 50, 60].reduce(function (a, q) { return Math.abs(q - 0.04 * S) < Math.abs(a - 0.04 * S) ? q : a; }, 2.5); }
  var AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  function ayAdi(a) { var m = /^(\d{4})-(\d\d)$/.exec(a || ''); return m ? AY[+m[2] - 1] + ' ' + m[1] : a || 'Ay'; }
  function yz(v, n) { return isFinite(v) ? v.toLocaleString('tr-TR', { minimumFractionDigits: n || 0, maximumFractionDigits: n || 0 }) : '—'; }
  function ayOku(s) { s = String(s == null ? '' : s).trim(); var m; if ((m = /^(\d{4})[-.\/](\d{1,2})/.exec(s))) return ayY(+m[1], +m[2]); if ((m = /^(?:\d{1,2}[.\/-])?(\d{1,2})[.\/-](\d{4})$/.exec(s))) return ayY(+m[2], +m[1]); m = /^([^\d\s.]+)[\s.\-]*(\d{4}|\d{2})$/.exec(s.toLocaleLowerCase('tr')); if (m) for (var i = 0; i < 12; i++) if (AY[i].toLocaleLowerCase('tr').slice(0, 3) === m[1].slice(0, 3)) return ayY(+m[2] < 100 ? 2000 + +m[2] : +m[2], i + 1); return ''; }
  function ayY(y, a) { return a >= 1 && a <= 12 && y >= 2000 && y < 2100 ? y + '-' + (a < 10 ? '0' : '') + a : ''; }
  // Excel'den: Ay | Aktif | Endüktif | Kapasitif (başlık varsa sütunlar adından bulunur)
  function yapistir(m) {
    var s = String(m || '').split(/\r?\n/).map(function (r) { return r.split(/\t|;/).map(function (h) { return h.trim(); }); }).filter(function (r) { return r.some(Boolean); }), K = { a: 0, p: 1, e: 2, k: 3 }, o = [], atla = 0; if (!s.length) return { L: [], atla: 0 };
    var b = s[0].map(function (h) { return h.toLocaleLowerCase('tr'); }); if (b.some(function (h) { return /akt|end|kap|ay|dönem/.test(h) && !/\d/.test(h); })) { var bul = function (r, d) { for (var i = 0; i < b.length; i++) if (r.test(b[i])) return i; return d; }; K = { a: bul(/^ay|dönem|tarih/, 0), e: bul(/end[üu]ktif|5\.8/, 2), k: bul(/kapasitif|8\.8/, 3), p: -1 }; K.p = bul(/^(?!.*reaktif).*aktif|1\.8/, 1); s.shift(); }
    s.forEach(function (r) { var ay = ayOku(r[K.a]); if (!ay) { atla++; return; } o.push({ ay: ay, p: r[K.p] || '', e: r[K.e] || '', k: r[K.k] || '' }); }); return { L: o, atla: atla };
  }
  function temiz(g) { if (!g || typeof g !== 'object') return null; var o = yeni(); Object.keys(o).forEach(function (k) { if (k !== 'ay' && g[k] != null && typeof g[k] !== 'object') o[k] = String(g[k]).slice(0, 120); }); if (!ABONE[o.abone]) o.abone = 'ticari'; if (!TIP[o.tip]) o.tip = 'std'; o.ay = (Array.isArray(g.ay) ? g.ay : []).slice(0, 60).filter(function (a) { return a && typeof a === 'object'; }).map(function (a) { return { ay: ayOku(a.ay), p: String(a.p == null ? '' : a.p).slice(0, 30), e: String(a.e == null ? '' : a.e).slice(0, 30), k: String(a.k == null ? '' : a.k).slice(0, 30) }; }); return o; }
  // sema.js kompTekHatCiz girdisi
  function tekHat(R) { return R.kd ? { komp: { gerekli: true, Qk: R.kd.top, Qc: Math.round(R.Q * 10) / 10, kademeler: R.kd.L.slice(), kondansator: R.kad.map(function (k) { return k.par; }), ctPrimer: R.at || '…', ck: R.ck || 0, tip: R.tip && R.tip[1] > 400 ? R.tip[0] : '', p: R.tip ? R.tip[2] : 0, sec: { tms: R.salter, besKes: kabloYazi(R.anaKablo) + (R.anaKablo ? ' NYY' : ''), kad: R.kad.map(function (k) { return { ot: k.sig, kt: yz(k.q, k.q % 1 ? 1 : 0) + ' kVAr', kb: kabloYazi(k.kablo).replace(' mm²', '') }; }) } }, ayar: { U3: U } } : null; }
  function malzeme(R) { if (!R.kd) return []; var o = [['Reaktif güç rölesi, ' + R.kd.n + ' kademeli', 1, 'adet'], ['Kompakt şalter 3x' + (R.salter || '…') + ' A', 1, 'adet']], G = {}; if (R.at) o.push(['Akım trafosu ' + R.at + '/5 A, Cl 1', 1, 'adet']); R.kad.forEach(function (k) { var a = yz(k.q, k.q % 1 ? 1 : 0); (G[a] = G[a] || { k: k, n: 0 }).n++; });
    Object.keys(G).forEach(function (a) { var g = G[a], k = g.k; if (k.par) { var P = {}; k.par.forEach(function (c) { P[c] = (P[c] || 0) + 1; }); Object.keys(P).sort(function (x, y) { return y - x; }).forEach(function (c) { o.push(['Kondansatör ' + yz(+c, +c % 1 ? 1 : 0) + ' kVAr, 400 V, 3 fazlı', P[c] * g.n, 'adet']); }); } else o.push(['Kondansatör ' + yz(k.et, 1) + ' kVAr (' + R.tip[1] + ' V etiket gücü; 400 V\'ta ' + a + ' kVAr), 3 fazlı', g.n, 'adet']); if (R.tip[2]) o.push(['Seri reaktör %7, ' + a + ' kVAr / 400 V', g.n, 'adet']); o.push(['Kondansatör kontaktörü (AC-6b), ' + a + ' kVAr / 400 V', g.n, 'adet'], ['NH / kartuş sigorta gG ' + k.sig + ' A', g.n * 3, 'adet'], ['Kademe kablosu NYAF ' + kabloYazi(k.kablo), g.n, 'takım']); });
    if (R.sabit) o.push(['Sabit kondansatör ' + yz(R.sabit, R.sabit % 1 ? 1 : 0) + ' kVAr (trafo boşta çalışması için)', 1, 'adet']); o.push([R.anaKablo ? 'Besleme kablosu NYY ' + kabloYazi(R.anaKablo) : 'Besleme barası, bakır, en az ' + R.salter + ' A', 1, 'takım'], ['Pano, bara, klemens, havalandırma', 1, 'takım']); var B = {}, s = []; o.forEach(function (m) { if (B[m[0]]) B[m[0]][1] += m[1]; else { B[m[0]] = m; s.push(m); } }); return s; }
  var A = { ABONE: ABONE, TIP: TIP, yeni: yeni, num: num, sinif: sinif, ayHesap: ayHesap, kademe: kademe, parcala: parcala, kablo: kablo, kabloYazi: kabloYazi, etiket: etiket, hesapla: hesapla, ayAdi: ayAdi, ayOku: ayOku, yz: yz, yapistir: yapistir, temiz: temiz, tekHat: tekHat, malzeme: malzeme, STD: STD };
  if (typeof module !== 'undefined' && module.exports) module.exports = A; else root.TuelsanKomp = A;
})(typeof window !== 'undefined' ? window : this);
