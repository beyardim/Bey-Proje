  // ------------------------------------------------------------ ÇIKTILAR
  // ------------------------------------------------------------ HESAPLAR

  // ------------------------------------------------------------ HESAP GRAFİKLERİ, MALZEME LİSTESİ, HESAP FÖYÜ
  function hesapGrafik(R) {
    var A = R.ayar, ic = R.icmal.slice().sort(function (a, b) { return (b.kumulatif || 0) - (a.kumulatif || 0); }), goster = ic.slice(0, 12);
    var sinir = A.duKumulatif, mx = Math.max(sinir * 1.25, goster.length ? goster[0].kumulatif || 0 : 0) || 1;
    var h = '<div class="grafikler"><section class="panel"><h3>Toplam gerilim düşümü <span class="note" style="font-weight:400">· sınır %' + sinir + '</span></h3><div class="gr-du" style="--sinir:' + (100 * sinir / mx).toFixed(2) + '%">' +
      goster.map(function (o) { var v = o.kumulatif || 0, asim = v > sinir; return '<div class="gr-sat"><span class="gr-ad" title="' + esc(o.ad) + '">' + esc(o.ad) + '</span><span class="gr-yol"><i class="' + (asim ? 'asim' : '') + '" style="width:' + Math.min(100, 100 * v / mx).toFixed(2) + '%"></i></span><span class="gr-v' + (asim ? ' asim' : '') + '">%' + sayi(v, 2) + '</span></div>'; }).join('') +
      '</div>' + (ic.length > goster.length ? '<p class="note" style="margin:8px 0 0">En yüksek ' + goster.length + ' abone gösteriliyor (toplam ' + ic.length + ').</p>' : '') + '</section>';
    var fy = R.ana.fazYuk || {}, fm = Math.max(fy.R || 0, fy.S || 0, fy.T || 0) || 1, top = (fy.R || 0) + (fy.S || 0) + (fy.T || 0);
    h += '<section class="panel"><h3>Ana bara faz yükleri <span class="note" style="font-weight:400">· dengesizlik %' + sayi((R.ana.dengesizlik || 0) * 100, 0) + '</span></h3><div class="gr-du gr-faz">' +
      ['R', 'S', 'T'].map(function (f) { var v = fy[f] || 0; return '<div class="gr-sat"><span class="gr-ad">' + f + '</span><span class="gr-yol"><i class="faz-' + f + '" style="width:' + (100 * v / fm).toFixed(2) + '%"></i></span><span class="gr-v">' + sayi(v) + ' W' + (top ? ' · %' + sayi(100 * v / top, 0) : '') + '</span></div>'; }).join('') +
      '</div><p class="note" style="margin:10px 0 0">Monofaze abonelerin talep güçleri atandıkları faza, trifaze aboneler üç faza dağıtılır.</p></section></div>';
    return h;
  }
  // v146: tek malzeme listesi (metraj). Üç kaynak, üçü de mevcut motorlardan: pano / sayaç / kolon adetleri hesap sonucundan (S.R),
  // tesisat planı uzunluk ve adetleri kat.js metraj() ile (linyeler + zayifHatlar), bina zayıf akım malzemesi sema.js zayifHesap().malz'dan.
  // Fiyat yalnız kullanıcının girdiği birim fiyat (S.P.fiyat[anahtar] = {f, t: giriş tarihi}); uygulama fiyat önermez.
  function malzemeAnahtar(q) { return q.birim + '|' + q.tanim; }
  function malzemePlanKesit(pl) {   // plan linyesinin yükleme tablosundaki kesiti (aktarılmışsa)
    var h = V.hedefCoz(S.P, pl.hedef), R = S.R; if (!h || !R || !pl.linyeHat) return null;
    var pano = h.al || h.a, Rp = R.aboneler && R.aboneler[h.i]; if (!Rp) return null; if (h.al) Rp = (Rp.altlar || [])[h.k]; if (!Rp) return null;
    return function (l) {
      var u = pl.linyeHat[l.no], j = -1; (pano.hatlar || []).forEach(function (x, k) { if (u && x.uid === u) j = k; });
      var r = j >= 0 ? (Rp.hatlar || [])[j] : null; if (!r || !r.linyeKesit) return null;
      return { kesit: r.linyeKesit, rst: (r.fazGirilen || r.faz) === 'RST' };
    };
  }
  function malzemeListe() {
    var R = S.R, a = R.ana, G = {}, sira = [];
    var ek = function (grup, tanim, n, birim, not) { birim = birim || 'adet'; var k = grup + '|' + birim + '|' + tanim; if (!G[k]) { G[k] = { grup: grup, tanim: tanim, birim: birim, n: 0, not: not || '' }; sira.push(k); } G[k].n += n == null ? 1 : n; };
    var ka = function (v) { return String(v || '').replace(/\s*kA/i, ' kA'); };
    if (a.sigortaVar) { if (a.tip === 'YKŞ') ek('Giriş', 'YKŞ (kompakt şalter + kaçak akım koruma) ' + a.sigortaYazi + ' A, ' + a.kar + ', ' + ka(a.kA)); else { ek('Giriş', (a.tip === 'C otomat' ? 'C otomatik sigorta ' : 'Kompakt şalter ') + a.sigortaYazi + ' A, ' + ka(a.kA)); ek('Giriş', 'Kaçak akım koruma rölesi ' + a.kar + ' (yangın koruma)'); } }
    if (a.beslemeVar) { ek('Giriş', 'Ana besleme kablosu ' + a.kabloYazi, 1, 'hat'); if (a.L > 0) ek('Giriş', 'Ana besleme kablosu ' + a.kabloYazi, Math.ceil(a.L), 'm', 'hesaptaki mesafe'); }
    R.icmal.forEach(function (o, i) {
      var tri = o.faz === 'Trifaze';
      ek('Sayaç panosu', 'Sayaç öncesi sigorta ' + o.sigortaYazi + ' A, ' + ka(o.kA));
      ek('Sayaç panosu', (tri ? 'Trifaze' : 'Monofaze') + ' sayaç ' + (o.sayacAmper || '') + ' A' + (o.akilli ? ' (' + o.akilli + ')' : ''));
      ek('Kolon', 'Kolon kablosu ' + o.kabloYazi, 1, 'hat');
      if (+o.L > 0) ek('Kolon', 'Kolon kablosu ' + o.kabloYazi, Math.ceil(+o.L), 'm', 'hesaptaki mesafe');
      ek('Daire panosu', 'Kaçak akım koruma rölesi ' + (tri ? '4x' : '2x') + ' ' + (o.kar || '30mA'));
      var r = R.aboneler[i] || {}, hl = (r.hatlar || []).slice(); (r.altlar || []).forEach(function (al) { hl = hl.concat(al.hatlar || []); });
      hl.forEach(function (x) {
        if (!(x.guc > 0) || !(x.sigorta > 0)) return;
        var rst = (x.fazGirilen || x.faz) === 'RST';
        ek('Daire panosu', 'Otomatik sigorta ' + (rst ? '3x' : '1x') + x.sigorta + ' A ' + (x.egri || 'B') + ' eğrisi' + (x.cinsi && /KA/i.test(x.cinsi) ? ', ' + (String(x.cinsi).match(/[\d.,]+\s*KA/i) || [''])[0].replace(/\s*KA/i, ' kA') : ''));
        if (x.linyeKesit) ek('Linye', 'Linye kablosu ' + (rst ? '5x' : '3x') + String(x.linyeKesit).replace('.', ',') + ' mm²', 1, 'hat');
      });
    });
    // tesisat planları: tekrarlı kat kopyaları şablon dairenin planını kullanır, miktarlar daire sayısıyla çarpılır
    var K = window.TuelsanKat, abs = S.P.aboneler || [];
    if (K && K.metraj) ((S.P.tplan || {}).planlar || []).forEach(function (pl) {
      if (!(pl.semboller || []).length) return;
      var h = V.hedefCoz(S.P, pl.hedef), cp = 1; if (h && !h.al && h.a && h.a.uid) abs.forEach(function (x) { if (x.kopya && x.kopya.k === h.a.uid) cp++; });
      var M; try { M = K.metraj(pl, tpMimari(pl), { kesit: malzemePlanKesit(pl), zKablo: tpZKablo(), boruCap: window.TuelsanSema && window.TuelsanSema.boruCap }); } catch (e) { console.error(e); return; }
      var gad = 'Plan: ' + (pl.ad || 'adsız') + (cp > 1 ? ' (×' + cp + ' daire)' : '');
      M.forEach(function (q) { ek(gad, q.tanim, q.n * cp, q.birim, q.not); });
      if (M.varsayilanKesit) ek(gad, 'Not: ' + M.varsayilanKesit + ' linyenin kesiti yükleme tablosunda yok (aktarılmamış); aydınlatma 1,5, diğerleri 2,5 mm² sayıldı', 0, 'not');
    });
    try {
      var Hz = window.TuelsanSema && window.TuelsanSema.zayifHesap(S.P, S.R);
      if (Hz && Hz.daireler && Hz.daireler.some(function (q) { return q.dahil; })) Hz.malz.forEach(function (m) { ek('Zayıf akım (bina)', m[0], +m[1] || 0, /kablo hattı|HDPE/i.test(m[0]) ? 'hat' : 'adet', m[2]); });
    } catch (e) { console.error(e); }
    var gs = []; sira.forEach(function (k) { if (gs.indexOf(G[k].grup) < 0) gs.push(G[k].grup); });
    return sira.map(function (k) { return G[k]; }).filter(function (q) { return q.n > 0 || q.birim === 'not'; }).sort(function (x, y) { return gs.indexOf(x.grup) - gs.indexOf(y.grup); });
  }
  // v147: ortak fiyat listesi kullanıcıya ait (S.M.fiyat, müellif kaydıyla birlikte saklanır; tüm projelerde geçerli).
  // v146'da projeye yazılmış fiyatlar (S.P.fiyat) okunmaya devam eder; ortak listede aynı kalem varsa ortak liste geçerli.
  function fiyatOrtak() { S.M = S.M || {}; return S.M.fiyat = S.M.fiyat || {}; }
  // v150: ad eşleşmesi büyük / küçük harf ve fazla boşluk farkını önemsemez ("Topraklı  Priz" = "Topraklı priz")
  function fiyatNorm(k) { return String(k || '').replace(/İ/g, 'i').replace(/I/g, 'ı').toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim(); }
  var FIYAT_IX = { imza: '', ix: {} };
  function fiyatIndeks(O) { var im = Object.keys(O).join('\n'); if (FIYAT_IX.o !== O || FIYAT_IX.imza !== im) { var ix = {}; Object.keys(O).forEach(function (k) { ix[fiyatNorm(k)] = O[k]; }); FIYAT_IX = { o: O, imza: im, ix: ix }; } return FIYAT_IX.ix; }
  function malzemeFiyat(q) { var k = malzemeAnahtar(q), O = (S.M || {}).fiyat || {}, F = O[k] || fiyatIndeks(O)[fiyatNorm(k)] || (S.P.fiyat || {})[k]; return F && F.f > 0 ? F : null; }
  function malzemeToplam(L) { var t = 0, eksik = 0; L.forEach(function (q) { if (q.birim === 'not' || q.birim === 'hat') return; var F = malzemeFiyat(q); if (F) t += F.f * q.n; else eksik++; }); return { t: t, eksik: eksik }; }
  // v159: 90 günden eski fiyat işaretlenir (fiyat güncel olmayabilir)
  var FIYAT_ESKI_GUN = 90;
  function fiyatEski(F) { if (!F || !F.t) return false; var d = Date.parse(F.t + 'T00:00:00'); return isFinite(d) && (Date.now() - d) / 86400000 > FIYAT_ESKI_GUN; }
  function fiyatTarihHtml(F) { if (!F) return ''; var t = F.t.split('-').reverse().join('.'); return fiyatEski(F) ? '<span class="chip warn" title="' + FIYAT_ESKI_GUN + ' günden eski: fiyatı güncelleyin">' + t + '</span>' : t; }
  function malzemeToplamHtml(L) { var T = malzemeToplam(L), es = 0; L.forEach(function (q) { if (q.birim !== 'not' && q.birim !== 'hat' && fiyatEski(malzemeFiyat(q))) es++; }); return 'Toplam (fiyatı girilen kalemler): <b>' + sayi(T.t, 2) + ' TL</b>' + (T.eksik ? ' · fiyatı girilmemiş ' + T.eksik + ' kalem' : '') + (es ? ' · <span class="chip warn">' + es + ' fiyat ' + FIYAT_ESKI_GUN + ' günden eski</span>' : ''); }
  function fiyatSayi(v) { var t = String(v == null ? '' : v).replace(/\s|TL|₺/gi, ''); if (/,/.test(t)) t = t.replace(/\./g, '').replace(',', '.'); var f = parseFloat(t); return f > 0 ? f : 0; }
  function fiyatYaz(key, f, tarih) {
    var O = fiyatOrtak(); if (f > 0) O[key] = { f: f, t: tarih || new Date().toISOString().slice(0, 10) }; else delete O[key];
    if (S.P.fiyat && S.P.fiyat[key]) { delete S.P.fiyat[key]; kaydetPlanla(); }   // projedeki eski kopya ortak listeye taşındı
  }
  function malzemeYenileFiyat() {
    var L = MALZ_SON || malzemeListe();   // fiyat miktarı değiştirmez: panelin son listesi kullanılır (büyük planda yeniden metraj ~0,7 s)
    main.querySelectorAll('[data-mtutar]').forEach(function (td) { var q = L[+td.dataset.mtutar], F = q && malzemeFiyat(q); td.innerHTML = F ? sayi(F.f * q.n, 2) : ''; });
    main.querySelectorAll('[data-mtarih]').forEach(function (td) { var q = L[+td.dataset.mtarih], F = q && malzemeFiyat(q); td.innerHTML = fiyatTarihHtml(F); });
    var tt = $('#malzemeToplam'); if (tt) tt.innerHTML = malzemeToplamHtml(L);
  }
  function fiyatListeYenile() { var fl = $('#fiyatListe'); if (fl) fl.innerHTML = fiyatListeIc(); var fs = $('#fiyatSay'); if (fs) fs.textContent = '(' + Object.keys((S.M || {}).fiyat || {}).length + ' kalem; tüm projelerinizde geçerli)'; }
  function malzemeFiyatGir(key, v) { fiyatYaz(key, fiyatSayi(v)); malzemeYenileFiyat(); fiyatListeYenile(); muellifKaydetPlanla(); }
  // Excel'den yapıştırma: başlık satırı varsa sütunlar başlıktan ("Malzeme", "Birim", "Birim fiyat"); yoksa Malzeme | Birim | Fiyat.
  // Bu listenin "Kopyala" çıktısı fiyatları doldurulup aynen geri yapıştırılabilir.
  function fiyatYapistir(metin) {
    var sat = String(metin || '').split(/\r?\n/).filter(function (x) { return x.trim(); }), ayir = function (x) { return x.indexOf('\t') >= 0 ? x.split('\t') : x.split(';'); };
    if (!sat.length) return { n: 0, atla: 0 };
    var b0 = ayir(sat[0]).map(function (c) { return c.trim().toLocaleLowerCase('tr'); }), iM = b0.indexOf('malzeme'), iB = b0.indexOf('birim'), iF = -1;
    b0.forEach(function (c, i) { if (iF < 0 && /fiyat/.test(c) && !/tarih/.test(c)) iF = i; });
    var bas = iM >= 0 && iF >= 0 ? 1 : 0; if (!bas) { iM = 0; iB = 1; iF = 2; }
    var kanon = {}; (MALZ_SON || []).forEach(function (q) { if (q.birim === 'm' || q.birim === 'adet') kanon[fiyatNorm(malzemeAnahtar(q))] = malzemeAnahtar(q); }); Object.keys((S.M || {}).fiyat || {}).forEach(function (k) { kanon[fiyatNorm(k)] = kanon[fiyatNorm(k)] || k; });
    var birimler = { m: 'm', metre: 'm', mt: 'm', adet: 'adet', ad: 'adet', ad_: 'adet' }, n = 0, atla = 0, bugun = new Date().toISOString().slice(0, 10);
    sat.slice(bas).forEach(function (x) {
      var c = ayir(x), ad = String(c[iM] || '').trim(), br = birimler[String(c[iB] || '').trim().toLocaleLowerCase('tr').replace('.', '')], f = fiyatSayi(c[iF]);
      if (!ad || !br || !(f > 0)) { atla++; return; } var key = br + '|' + ad; fiyatYaz(kanon[fiyatNorm(key)] || key, f, bugun); n++;   // v150: listedeki yazılışla kaydedilir
    });
    if (n) muellifKaydetPlanla();
    return { n: n, atla: atla };
  }
  function fiyatListeIc() {
    var O = (S.M || {}).fiyat || {}, k = Object.keys(O).sort(function (a, b) { return a.split('|')[1].localeCompare(b.split('|')[1], 'tr'); });
    if (!k.length) return '<p class="note" style="margin:0">Henüz fiyat yok. Tablodaki satırlara fiyat girin ya da Excel\'den yapıştırın.</p>';
    return '<div class="scroll" style="max-height:320px"><table><thead><tr><th>Malzeme</th><th>Birim</th><th class="n">Birim fiyat (TL)</th><th>Tarih</th><th></th></tr></thead><tbody>' + k.map(function (key) {
      var p = key.split('|'), F = O[key]; return '<tr><td>' + esc(p.slice(1).join('|')) + '</td><td>' + esc(p[0]) + '</td><td class="n">' + sayi(F.f, 2) + '</td><td class="note">' + fiyatTarihHtml(F) + '</td><td><button class="btn sm ikincil" type="button" data-act="fiyatSil" data-k="' + esc(key) + '" aria-label="Fiyatı sil">Sil</button></td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function fiyatPanel() {
    var n = Object.keys((S.M || {}).fiyat || {}).length;
    return '<details style="margin-top:12px" id="fiyatPanel"' + (S.fiyatAcik ? ' open' : '') + '><summary><b>Ortak fiyat listesi</b> <span class="note" id="fiyatSay">(' + n + ' kalem; tüm projelerinizde geçerli)</span></summary>' +
      '<p class="note" style="margin:8px 0">Girdiğiniz birim fiyatlar burada toplanır ve her projede aynı malzemeye uygulanır. Excel\'den yapıştırabilirsiniz: "Kopyala" ile aldığınız listeyi Excel\'de fiyatlayıp aynen yapıştırın ya da Malzeme | Birim | Fiyat sütunlarıyla. Birim m ya da adet olmalı; malzeme adı listedeki adla aynı olmalı (büyük / küçük harf ve fazla boşluk farkı önemsenmez).</p>' +
      '<div id="fiyatListe">' + fiyatListeIc() + '</div>' +
      '<label class="field" style="margin-top:10px"><span>Excel\'den yapıştır</span><textarea id="fiyatYapistirAlan" rows="4" placeholder="Malzeme&#9;Birim&#9;Birim fiyat"></textarea></label>' +
      '<div class="row" style="margin-top:8px"><button class="btn sm" type="button" data-act="fiyatYapistir">Yapıştırılanları kaydet</button></div></details>';
  }
  function malzemeSatirlar(L) {   // kopyalama / CSV için ortak satırlar
    return L.filter(function (q) { return q.birim !== 'not'; }).map(function (q) { var F = malzemeFiyat(q), bf = q.birim === 'hat' ? null : F; return [q.grup, q.tanim, q.birim, q.n, bf ? String(bf.f).replace('.', ',') : '', bf ? bf.t : '', bf ? String(Math.round(bf.f * q.n * 100) / 100).replace('.', ',') : '']; });
  }
  var MALZ_SON = null;
  function malzemePanel() {
    var L = MALZ_SON = malzemeListe(); if (!L.length) return '';
    var birimAd = { m: 'm', adet: 'adet', hat: 'hat' };
    return '<details class="panel" id="malzemePanel" style="margin-top:16px"' + (S.malzAcik ? ' open' : '') + '><summary><h3>Malzeme listesi (metraj)</h3></summary><p class="note" style="margin:0 0 10px">Pano, sayaç ve kolon kalemleri hesaptan; kablo, boru, armatür, priz, anahtar ve kutu miktarları tesisat planlarından (linye boyları planda hesaplanan toplam boylar); bina zayıf akım malzemesi zayıf akım hesabından. "hat" satırları kablonun kaç ayrı hat olduğunu gösterir, fiyatlanmaz. Birim fiyatları siz girersiniz; girildiği gün kaydedilir ve ortak fiyat listenize eklenir (tüm projelerde geçerli). Uygulama fiyat önermez.</p>' +
      '<div class="scroll"><table><thead><tr><th>Bölüm</th><th>Malzeme</th><th class="n">Miktar</th><th>Birim</th><th class="n">Birim fiyat (TL)</th><th>Fiyat tarihi</th><th class="n">Tutar (TL)</th></tr></thead><tbody>' +
      L.map(function (q, k) {
        var gr = '<td class="note">' + (k && L[k - 1].grup === q.grup ? '' : esc(q.grup)) + '</td>';
        if (q.birim === 'not') return '<tr>' + gr + '<td colspan="6" class="note">' + esc(q.tanim) + '</td></tr>';
        var F = malzemeFiyat(q), fiyatli = q.birim !== 'hat';
        return '<tr>' + gr + '<td' + (q.not ? ' title="' + esc(q.not) + '"' : '') + '><span class="mt-ad">' + esc(q.tanim) + '</span>' + (q.not ? ' <span class="note">· ' + esc(q.not) + '</span>' : '') + '</td><td class="n"><b>' + q.n + '</b></td><td>' + birimAd[q.birim] + '</td>' +
          (fiyatli ? '<td class="n"><input class="num" style="width:6.5em" inputmode="decimal" data-fiyat="' + esc(malzemeAnahtar(q)) + '" value="' + (F ? String(F.f).replace('.', ',') : '') + '" aria-label="' + esc(q.tanim) + ' birim fiyatı"></td><td class="note" data-mtarih="' + k + '">' + fiyatTarihHtml(F) + '</td><td class="n" data-mtutar="' + k + '">' + (F ? sayi(F.f * q.n, 2) : '') + '</td>' : '<td></td><td></td><td></td>') + '</tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="note" id="malzemeToplam" style="margin:8px 0 0">' + malzemeToplamHtml(L) + '</p>' +
      '<div class="row" style="margin-top:10px;flex-wrap:wrap;gap:8px"><button class="btn sm" type="button" data-act="malzemeKopyala">Kopyala (Excel\'e yapıştırılır)</button><button class="btn sm ikincil" type="button" data-act="malzemeCsv">CSV indir</button><button class="btn sm ikincil" type="button" data-act="malzemePdf" title="Fiyatsız; teslim dosyasına ve proje paketine de girer">PDF</button><button class="btn sm ikincil" type="button" data-act="malzemePdfFiyat" title="Birim fiyat ve tutarlarla; size özel maliyet listesi">PDF (fiyatlı)</button></div>' + fiyatPanel() + '</details>';
  }
  // v147: malzeme listesi PDF'i. Fiyatsız sürüm teslim dosyasına ve proje paketine girer; fiyatlı sürüm yalnız düğmeden (size özel).
  function malzemePdf(fiyatli) {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var L = malzemeListe(); if (!L.length) { toast('Malzeme listesi boş'); return; }
    var P = S.P, M = S.M || {}, doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), sol = 15, sag = 195, y = 14;
    doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
    doc.setFillColor(15, 31, 61); doc.rect(sol, y, sag - sol, 10, 'F'); doc.setTextColor(255); doc.setFont('TS', 'bold'); doc.setFontSize(12.5); doc.text(fiyatli ? 'MALZEME LİSTESİ VE MALİYET' : 'MALZEME LİSTESİ (METRAJ)', 105, y + 6.8, { align: 'center' }); y += 14; doc.setTextColor(30);
    doc.autoTable({ startY: y, body: [['Proje', P.ad || ''], ['Yapı sahibi', P.musteri || ''], ['Adres', [P.mahalle, P.ilce, P.il].filter(Boolean).join(' / ') + (P.ada || P.parsel ? '  ·  ' + (P.ada || '-') + ' ada ' + (P.parsel || '-') + ' parsel' : '')], ['Tarih', new Date().toLocaleDateString('tr-TR')]],
      theme: 'plain', styles: { font: 'TS', fontSize: 9, cellPadding: 0.9 }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 32 } }, margin: { left: sol, right: 15 } });
    y = doc.lastAutoTable.finalY + 4;
    var body = [], grup = '';
    L.forEach(function (q) {
      if (q.grup !== grup) { grup = q.grup; body.push([{ content: grup, colSpan: fiyatli ? 6 : 4, styles: { fontStyle: 'bold', fillColor: [240, 242, 246], halign: 'left' } }]); }
      if (q.birim === 'not') { body.push([{ content: q.tanim, colSpan: fiyatli ? 6 : 4, styles: { textColor: 110, fontSize: 7.5, halign: 'left' } }]); return; }
      var F = q.birim === 'hat' ? null : malzemeFiyat(q), r = [String(body.filter(function (b) { return b.length > 1; }).length + 1), q.tanim + (q.not ? '\n' + q.not : ''), String(q.n).replace('.', ','), q.birim];
      if (fiyatli) r.push(F ? sayi(F.f, 2) + '\n' + F.t.split('-').reverse().join('.') : '', F ? sayi(F.f * q.n, 2) : '');
      body.push(r);
    });
    var head = ['No', 'Malzeme', 'Miktar', 'Birim'].concat(fiyatli ? ['Birim fiyat (TL)', 'Tutar (TL)'] : []);
    doc.autoTable({ startY: y, head: [head], body: body, theme: 'grid', styles: { font: 'TS', fontSize: 8, cellPadding: 1.1, lineColor: [170, 170, 170], lineWidth: 0.12, textColor: [25, 30, 40], valign: 'middle' },
      headStyles: { font: 'TS', fontStyle: 'bold', fillColor: [15, 31, 61], textColor: 255 }, columnStyles: { 0: { cellWidth: 9, halign: 'center' }, 2: { halign: 'right', cellWidth: 16 }, 3: { cellWidth: 12 }, 4: { halign: 'right', cellWidth: 24 }, 5: { halign: 'right', cellWidth: 24 } },
      didParseCell: function (d) { if (d.section === 'body' && d.column.index === 1 && typeof d.cell.raw === 'string' && d.cell.raw.indexOf('\n') > 0) { d.cell.styles.fontSize = 8; } },
      margin: { left: sol, right: 15, top: 16, bottom: 16 } });
    y = doc.lastAutoTable.finalY + 5;
    var not = 'Pano, sayaç ve kolon kalemleri hesaptan; kablo, boru, armatür, priz, anahtar ve kutu miktarları tesisat planlarından (linye boyları planda hesaplanan toplam boylar, pay dahil). "hat" kablonun kaç ayrı hat olduğunu gösterir. Boru çapı, şemadaki NV iletkenleri için en küçük boru iç çapları tablosundan (sıva altı).';
    if (fiyatli) { var T = malzemeToplam(L); not = 'Toplam (fiyatı girilen kalemler): ' + sayi(T.t, 2) + ' TL' + (T.eksik ? '; fiyatı girilmemiş ' + T.eksik + ' kalem toplama girmedi' : '') + '. Birim fiyatlar kullanıcı tarafından girilmiştir; tarih, fiyatın girildiği gündür. ' + not; }
    doc.setFont('TS', 'normal'); doc.setFontSize(8); var nl = doc.splitTextToSize(not, sag - sol); if (y + nl.length * 3.8 > 280) { doc.addPage(); y = 16; } doc.text(nl, sol, y); y += nl.length * 3.8 + 8;
    if (y > 262) { doc.addPage(); y = 20; } doc.setFont('TS', 'bold'); doc.setFontSize(9.5); doc.text('Hazırlayan', sag, y, { align: 'right' }); doc.setFont('TS', 'normal');
    doc.text((M.muellifAd || '') + (M.unvan ? ', ' + M.unvan : ''), sag, y + 5, { align: 'right' });
    var np = doc.getNumberOfPages(); for (var i = 1; i <= np; i++) { doc.setPage(i); doc.setFont('TS', 'normal'); doc.setFontSize(7.5); doc.setTextColor(120); doc.text((P.ad || '') + '  ·  Malzeme listesi', sol, 291); doc.text(i + ' / ' + np, sag, 291, { align: 'right' }); }
    dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + (fiyatli ? '_Malzeme_Maliyet.pdf' : '_Malzeme_Listesi.pdf'), doc.output('arraybuffer'));
  }
  function malzemeCsvVeri(fiyatsiz) {   // v150: fiyatsiz → proje paketine giden CSV (paket müşteriye verilebilir)
    var bas = fiyatsiz ? 'Bölüm;Malzeme;Birim;Miktar' : 'Bölüm;Malzeme;Birim;Miktar;Birim fiyat (TL);Fiyat tarihi;Tutar (TL)';
    return '\ufeff' + bas + '\r\n' + malzemeSatirlar(malzemeListe()).map(function (r) { return (fiyatsiz ? r.slice(0, 4) : r).map(function (c) { return String(c).replace(/;/g, ','); }).join(';'); }).join('\r\n');
  }
  function foyPdf() {   // hesap föyü: formül, yerine koyma, sonuç ve uygunluk; A4 dikey, imzalı
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var P = S.P, R = S.R, M = S.M || {}, A = R.ayar, a = R.ana, k = R.kaynak, doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
    doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
    var y = 14, sol = 15, sag = 195;
    var yer = function (h2) { if (y + h2 > 280) { doc.addPage(); y = 16; } };
    var baslik = function (t) { yer(16); y += 3; doc.setFont('TS', 'bold'); doc.setFontSize(10.5); doc.setTextColor(15, 31, 61); doc.text(t, sol, y); doc.setDrawColor(190); doc.setLineWidth(0.2); doc.line(sol, y + 1.6, sag, y + 1.6); y += 6.5; doc.setTextColor(30); };
    var satir = function (t, kalin) { doc.setFont('TS', kalin ? 'bold' : 'normal'); doc.setFontSize(9); var l = doc.splitTextToSize(t, sag - sol); yer(l.length * 4.4 + 1); doc.text(l, sol, y); y += l.length * 4.4; };
    var tablo = function (head, body, cs) {
      doc.autoTable({ startY: y, head: [head], body: body, theme: 'grid', styles: { font: 'TS', fontSize: 8, cellPadding: 1.1, lineColor: [175, 175, 175], lineWidth: 0.12, textColor: [25, 30, 40], halign: 'center' },
        headStyles: { font: 'TS', fontStyle: 'bold', fillColor: [240, 242, 246], textColor: 20 }, columnStyles: cs || { 0: { halign: 'left' } }, margin: { left: sol, right: 15, top: 16, bottom: 16 } });
      y = doc.lastAutoTable.finalY + 4;
    };
    var u = function (ok) { return ok ? 'UYGUN' : 'UYGUN DEĞİL'; }, n2 = function (v, d) { return sayi(v, d == null ? 2 : d); };
    doc.setFillColor(15, 31, 61); doc.rect(sol, y, sag - sol, 10, 'F'); doc.setTextColor(255); doc.setFont('TS', 'bold'); doc.setFontSize(12.5); doc.text('ELEKTRİK TESİSATI HESAP FÖYÜ', 105, y + 6.8, { align: 'center' }); y += 14; doc.setTextColor(30);
    doc.autoTable({ startY: y, body: [['Proje', P.ad || ''], ['Yapı sahibi', P.musteri || ''], ['Adres', [P.mahalle, P.ilce, P.il].filter(Boolean).join(' / ') + (P.ada || P.parsel ? '  ·  ' + (P.ada || '-') + ' ada ' + (P.parsel || '-') + ' parsel' : '')], ['Proje türü', P.tur || 'Yeni abonelik'], ['Tarih', (P.bilgi || {}).tarih || bugunTr()]],
      theme: 'plain', styles: { font: 'TS', fontSize: 9, cellPadding: 0.8 }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 30 } }, margin: { left: sol, right: 15 } });
    y = doc.lastAutoTable.finalY + 3;
    baslik('1. KURULU GÜÇ VE TALEP GÜCÜ');
    satir('Toplam kurulu güç Pk = ' + sayi(R.toplamKurulu) + ' W  ·  eş zamanlılık katsayısı g(n) = ' + n2(R.g) + '  ·  talep gücü Pt = ' + sayi(R.toplamTalep) + ' W  ·  abone sayısı ' + R.icmal.length);
    y += 1; tablo(['Abone', 'Faz', 'Kurulu (W)', 'Talep (W)'], R.icmal.map(function (o) { return [o.ad, o.faz, sayi(o.kurulu), sayi(o.talep)]; }));
    baslik('2. AKIM KONTROLÜ');
    satir('Trifaze: I = P / (√3 · U · cos φ)     Monofaze: I = P / (U · cos φ)     Koşul: I ≤ In ≤ Iz  (Iz: Vatan Kablo akım taşıma kapasitesi)');
    if (a.beslemeVar) satir('Ana besleme: I = ' + sayi(a.talep) + ' / (1,73 · ' + A.U3 + ' · ' + n2(a.cos) + ') = ' + n2(a.I) + ' A  ·  sigorta ' + (a.sigortaVar ? a.sigortaYazi + ' A' : '—') + '  ·  kablo ' + a.kabloYazi + ', Iz = ' + (a.Iz == null ? '-' : sayi(a.Iz)) + ' A  →  ' + u(a.Iz != null && a.I <= a.Iz), true);
    y += 1; tablo(['Abone', 'Talep (W)', 'I (A)', 'Sigorta (A)', 'Kablo', 'Iz (A)', 'Sonuç'], R.icmal.map(function (o) { return [o.ad, sayi(o.talep), n2(o.I), o.sigortaYazi, o.kabloYazi, o.Iz == null ? '-' : sayi(o.Iz), u(o.Iz != null && o.I <= o.Iz && o.sigorta <= o.Iz)]; }));
    baslik('3. GERİLİM DÜŞÜMÜ');
    satir('%e = 100 · f · P · L / (k · S · U²)   →   trifaze %e = 0,0124 · P · L / S,  monofaze %e = 0,0738 · P · L / S   (Cu, k = 56; P kW, L m, S mm²)');
    satir('Sınırlar: ana besleme ≤ %' + sayi(A.duKolon, 1) + (A.duAnaDahil === 'Evet' || !(R.ana && R.ana.duNot) ? '' : ' (enerji müsaadesinden sonra AG bağlantı hattı projesinde gösterilecektir; prensip olarak hesaplanmıştır)') + '; ' + (A.duAnaDahil === 'Evet' ? 'bağlantı noktasından en uzak yüke toplam (ana + kolon + linye)' : 'sayaç panosundan en uzak yüke toplam (kolon + alt pano + linye)') + ' aydınlatma / priz devrelerinde ≤ %' + sayi(A.duKumulatif, 1) + ', motor devrelerinde ≤ %' + sayi(A.duMotor, 0) + ' (Elektrik İç Tesisleri Yönetmeliği md. 57).');
    if (a.beslemeVar) satir('Ana besleme: %e = 0,0124 · ' + n2(a.talep / 1000) + ' · ' + sayi(a.L) + ' / ' + sayi(a.kesit) + ' = %' + n2(a.du, 3) + '  →  ' + u(a.du <= A.duKolon), true);
    y += 1; tablo(['Abone', 'L (m)', 'S (mm²)', 'Kolon %e', 'Linye %e', 'Toplam / sınır %', 'Sonuç'], R.icmal.map(function (o) { return [o.ad, sayi(o.L), sayi(o.kesit), n2(o.du, 3), n2(o.linyeDu, 3), n2(o.kumulatif, 3) + ' / ' + sayi(o.duSinir || A.duKumulatif, 1), u((o.kumulatif || 0) <= (o.duSinir || A.duKumulatif) + 1e-9)]; }));
    R.icmal.forEach(function (o) { if (o.sarjDu != null) satir(o.ad + ' şarj hattı (sayaç çıkışındaki baralı panodan ' + o.sarjYol.ad + ', kolondan geçmez): %e = %' + n2(o.sarjDu, 3) + '  →  ' + u(o.sarjDu <= A.duKumulatif + 1e-9), true); });
    baslik('4. KISA DEVRE AKIMI VE KESME KAPASİTESİ');
    if (k.bilinmiyor) satir('Besleyen trafo gücü ya da şebeke Ik3 girilmediği için kısa devre akımı hesaplanmamıştır. Kesme kapasiteleri yönetmelik asgari / varsayılan değerleriyle seçilmiştir: giriş ' + (a.sigortaVar ? a.kA : '—') + ', sayaç öncesi ' + ((R.icmal[0] || {}).kA || '') + ' (Elektrik İç Tesisleri Yönetmeliği md. 52/d-viii: kolon hatlarında en az 10 kA).');
    else {
      satir('I"k3 = c · Un / (√3 · Zk)     c = ' + n2(k.c) + ', Un = ' + k.Un + ' V  (TS EN 60909-0)' + (k.yol === 'trafo' ? '     Kaynak: ' + sayi(A.trafoKVA) + ' kVA trafo, uk = %' + n2(k.uk, 1) : '     Kaynak: şebeke Ik3 = ' + n2(A.ik3) + ' kA'));
      y += 1; tablo(['Nokta', 'Zk (mΩ)', 'Ik3 (kA)', 'Cihaz', 'Kesme kapasitesi', 'Sonuç'], [
        ['Bina girişi (bağlantı noktası)', n2(k.Zs_mohm), n2(k.ikKaynak), a.sigortaVar ? 'Giriş sigortası ' + a.sigortaYazi + ' A' : '—', a.sigortaVar ? a.kA : '—', a.sigortaVar ? u(parseFloat(a.kA) >= k.ikKaynak) : '—'],
        ['Sayaç panosu', n2(k.Zp), n2(k.ikPano), 'Sayaç öncesi sigortalar', (R.icmal[0] || {}).kA || '', u(R.icmal.every(function (o) { return parseFloat(o.kA) >= k.ikPano; }))]]);
      satir('Koşul: kesme kapasitesi ≥ bulunduğu noktadaki en büyük kısa devre akımı (Elektrik İç Tesisleri Yönetmeliği md. 57/b-2); kolon hatlarında en az 10 kA (md. 52/d-viii).');
    }
    baslik('5. SEÇİCİLİK');
    satir('Koşul: ana sigorta > sayaç öncesi sigorta ≥ daire panosu girişi > linye sigortası.');
    y += 1; tablo(['Abone', 'Ana (A)', 'Sayaç (A)', 'Pano (A)', 'En büyük linye (A)', 'Sonuç'], ((R.secicilik || {}).satirlar || []).map(function (q) { return [q.ad, q.ana || '—', q.sayac, q.pano, q.linye, q.sorun && q.sorun.length ? 'KONTROL' : 'UYGUN']; }));
    var tp = R.toprak;
    baslik('6. TOPRAKLAMA');
    if (tp && tp.girildi) { satir('Eşdeğer topraklama direnci Re = ' + n2(tp.Re) + ' Ω  ·  koşul (TT): RA · IΔn ≤ 50 V'); satir('RA · IΔn = ' + n2(tp.Re) + ' · ' + n2(tp.IdN) + ' = ' + n2(tp.Ut) + ' V  →  ' + u(tp.uygun) + '   (Elektrik Tesislerinde Topraklamalar Yönetmeliği md. 8; Re sınırı ' + n2(tp.sinir, 1) + ' Ω)', true); }
    else satir('Topraklayıcı ölçüleri girilmediği için topraklama direnci hesaplanmamıştır.');
    var ekNo = 7;
    if (R.komp && R.komp.P) {
      baslik(ekNo + '. REAKTİF GÜÇ KOMPANZASYONU'); ekNo++;
      satir('Baz abone: ' + R.komp.abone + '  ·  kurulu güç ' + n2(R.komp.Pk, 0) + ' W (eşik ' + n2(R.komp.esik, 0) + ' W)  →  ' + (R.komp.gerekli ? 'kompanzasyon GEREKLİ' : 'kompanzasyon gerekmez'));
      if (R.komp.reaktif) satir('Mevzuat: ' + R.komp.reaktif.yazi + (R.komp.not ? ' ' + R.komp.not : ''));
      (R.komp.denetim || []).forEach(function (d) { satir('Dikkat: ' + d); });
      satir('Qc = P · (tanφ1 − tanφ2) = ' + n2(R.komp.P, 0) + ' · (tan(arccos ' + n2(R.komp.cos1) + ') − tan(arccos ' + n2(R.komp.cos2) + ')) = ' + n2(R.komp.Qc) + ' kVAr');
      if (R.komp.gerekli && R.komp.kademeler.length) satir('Seçilen: ' + R.komp.kademe + ' kademe, toplam ' + n2(R.komp.Qk, 1) + ' kVAr  (' + R.komp.kademeler.map(function (q) { return n2(q, 1); }).join(' + ') + ')  ·  akım trafosu ' + R.komp.ctPrimer + '/5 A');
    }
    var Y2 = R.yildirim;
    if (Y2 && Y2.girildi) {
      baslik(ekNo + '. YILDIRIMDAN KORUNMA RİSK HESABI'); ekNo++;
      satir('Ng = 0,04·Td^1,25 = ' + n2(Y2.Ng, 3) + ' (Td = ' + n2(Y2.Td, 0) + ')  ·  Ae = L·W + 6H(L+W) + 9πH² = ' + n2(Y2.Ae, 0) + ' m²');
      satir('Nd = Ng·Ae·C1·10⁻⁶ = ' + n2(Y2.Nd, 4) + '  ·  Nc = 5,5·10⁻³ / (C2·C3·C4·C5) = ' + n2(Y2.Nc, 4));
      satir(Y2.gerekli ? 'Nd > Nc olduğundan yıldırımdan korunma tesisatı GEREKLİ. Etkinlik E = ' + n2(Y2.E, 3) + '  →  koruma seviyesi ' + Y2.seviye + ', göz aralığı ' + Y2.goz + ' m, iniş iletkeni aralığı ' + Y2.inisAralik + ' m (en az ' + Y2.inisSayi + ' iniş).' : 'Nd ≤ Nc olduğundan yıldırımdan korunma tesisatı gerekli değildir.');
    }
    var kr = R.kontrol.filter(function (q) { return q.seviye === 'KRİTİK'; }), uy = R.kontrol.filter(function (q) { return q.seviye === 'UYARI'; });
    baslik(ekNo + '. KONTROL ÖZETİ'); ekNo++;
    satir(kr.length + ' kritik, ' + uy.length + ' uyarı.' + (kr.length || uy.length ? '' : ' Tüm kontroller uygun.'));
    kr.concat(uy).slice(0, 12).forEach(function (q) { satir('• [' + q.seviye + '] ' + q.ad + (q.deger ? ': ' + q.deger : '')); });
    baslik(ekNo + '. DAYANAK');
    satir('Elektrik İç Tesisleri Yönetmeliği; Elektrik Tesislerinde Topraklamalar Yönetmeliği (RA·IΔn ≤ 50 V); TS HD 60364 serisi; kısa devre için TS EN 60909-0 (c = 1,10, Un = 400 V); kablo akım taşıma değerleri Vatan Kablo kataloğu; yıldırımdan korunma için TS IEC 61024-1-1 basitleştirilmiş risk yöntemi (ön değerlendirme; güncel standart TS EN 62305-2 ayrıntılı risk analizi ister); kompanzasyon eşiği ve dağıtım şirketi şartnameleri.');
    satir('Hesap yöntemleri, elle çözülmüş örneklerle karşılaştırılan otomatik testlerden geçmektedir. Bu föy bir mühendisin kontrol ve imzasını gerektirir.');
    yer(34); y += 10; doc.setFont('TS', 'bold'); doc.setFontSize(9.5); doc.text('Proje müellifi', sag, y, { align: 'right' }); doc.setFont('TS', 'normal');
    doc.text((M.muellifAd || '') + (M.unvan ? ', ' + M.unvan : ''), sag, y + 5, { align: 'right' }); doc.text([M.oda, M.odaSicil ? 'Sicil no: ' + M.odaSicil : ''].filter(Boolean).join('  ·  '), sag, y + 10, { align: 'right' }); doc.text('İmza', sag, y + 20, { align: 'right' });
    var np = doc.getNumberOfPages(); for (var i = 1; i <= np; i++) { doc.setPage(i); doc.setFont('TS', 'normal'); doc.setFontSize(7.5); doc.setTextColor(120); doc.text((P.ad || '') + '  ·  Hesap föyü', sol, 291); doc.text(i + ' / ' + np, sag, 291, { align: 'right' }); }
    dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + '_Hesap_Foyu.pdf', doc.output('arraybuffer'));
  }
  function tutanakPdf() {   // ölçüm ve test tutanağı: sahada doldurulacak boş form (topraklama, yalıtım, süreklilik, RCD)
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var P = S.P, R = S.R, M = S.M || {}, doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
    doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
    var y = 14, sol = 15, sag = 195;
    var yer = function (h2) { if (y + h2 > 280) { doc.addPage(); y = 16; } };
    var baslik = function (t) { yer(22); y += 3; doc.setFont('TS', 'bold'); doc.setFontSize(10.5); doc.setTextColor(15, 31, 61); doc.text(t, sol, y); doc.setDrawColor(190); doc.setLineWidth(0.2); doc.line(sol, y + 1.6, sag, y + 1.6); y += 6.5; doc.setTextColor(30); };
    var satir = function (t) { doc.setFont('TS', 'normal'); doc.setFontSize(8.5); var l = doc.splitTextToSize(t, sag - sol); yer(l.length * 4.2 + 1); doc.text(l, sol, y); y += l.length * 4.2 + 1.5; };
    var tablo = function (head, body) {
      doc.autoTable({ startY: y, head: [head], body: body, theme: 'grid', styles: { font: 'TS', fontSize: 8, cellPadding: 1.3, minCellHeight: 6.5, lineColor: [150, 150, 150], lineWidth: 0.12, textColor: [25, 30, 40], halign: 'center', valign: 'middle' },
        headStyles: { font: 'TS', fontStyle: 'bold', fillColor: [240, 242, 246], textColor: 20 }, columnStyles: { 0: { halign: 'left' } }, margin: { left: sol, right: 15, top: 16, bottom: 16 } });
      y = doc.lastAutoTable.finalY + 4;
    };
    doc.setFillColor(15, 31, 61); doc.rect(sol, y, sag - sol, 10, 'F'); doc.setTextColor(255); doc.setFont('TS', 'bold'); doc.setFontSize(12.5); doc.text('ELEKTRİK TESİSATI ÖLÇÜM VE TEST TUTANAĞI', 105, y + 6.8, { align: 'center' }); y += 14; doc.setTextColor(30);
    doc.autoTable({ startY: y, body: [['Proje', P.ad || ''], ['Yapı sahibi', P.musteri || ''], ['Adres', [P.mahalle, P.ilce, P.il].filter(Boolean).join(' / ') + (P.ada || P.parsel ? '  ·  ' + (P.ada || '-') + ' ada ' + (P.parsel || '-') + ' parsel' : '')], ['Ölçüm tarihi', ''], ['Ölçü aleti (marka / model / seri no)', ''], ['Kalibrasyon tarihi', ''], ['Hava / zemin durumu', '']],
      theme: 'grid', styles: { font: 'TS', fontSize: 9, cellPadding: 1.2, lineColor: [150, 150, 150], lineWidth: 0.12 }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 62 } }, margin: { left: sol, right: 15 } });
    y = doc.lastAutoTable.finalY + 3;
    var ab = (R && R.icmal) || [];
    baslik('1. TOPRAKLAMA DİRENCİ');
    satir('Ölçüt: RA · IΔn ≤ 50 V (Elektrik Tesislerinde Topraklamalar Yönetmeliği). 30 mA kaçak akım rölesi için sınır 1.666 Ω, 300 mA için 166 Ω; dağıtım şirketi daha düşük bir değer isteyebilir.');
    tablo(['Ölçüm noktası', 'Yöntem', 'Ölçülen RA (Ω)', 'IΔn (mA)', 'RA·IΔn (V)', 'Sonuç'], [['Ana topraklama barası', '', '', '', '', ''], ['Sayaç panosu', '', '', '', '', ''], ['', '', '', '', '', '']]);
    baslik('2. YALITIM (İZOLASYON) DİRENCİ');
    satir('Ölçüt: 500 V DC deney geriliminde en az 1 MΩ (TS HD 60364-6, anma gerilimi 500 V\'a kadar devreler). Ölçüm gerilimsiz tesisatta, tüketiciler ayrılmış halde yapılır.');
    tablo(['Devre', 'Kablo', 'L-L (MΩ)', 'L-N (MΩ)', 'L-PE (MΩ)', 'N-PE (MΩ)', 'Sonuç'], [['Ana besleme', (R && R.ana && R.ana.kabloYazi) || '', '', '', '', '', '']].concat(ab.map(function (o) { return [o.ad || '', o.kabloYazi || '', '', '', '', '', '']; })));
    baslik('3. KORUMA İLETKENİ SÜREKLİLİĞİ');
    satir('Koruma ve eşpotansiyel iletkenlerinin sürekliliği düşük dirençli ölçümle (en az 200 mA deney akımı) doğrulanır.');
    tablo(['Devre / nokta', 'Ölçülen (Ω)', 'Sonuç'], [['Ana eşpotansiyel bara - su tesisatı', '', ''], ['Ana eşpotansiyel bara - doğalgaz tesisatı', '', '']].concat(ab.map(function (o) { return [(o.ad || '') + ' panosu PE', '', '']; })));
    baslik('4. KAÇAK AKIM KORUMA DÜZENİ (RCD)');
    satir('Ölçüt: genel tip RCD için IΔn deney akımında açma süresi en çok 300 ms, 5·IΔn deney akımında en çok 40 ms (TS EN 61008-1 / TS EN 61009-1). Deney düğmesi ayrıca denenir.');
    tablo(['Pano', 'IΔn (mA)', 'Açma akımı (mA)', 'Süre @ IΔn (ms)', 'Süre @ 5·IΔn (ms)', 'Test düğmesi', 'Sonuç'], [['Sayaç panosu (yangın koruma)', '300', '', '', '', '', '']].concat(ab.map(function (o) { return [o.ad || '', '30', '', '', '', '', '']; })));
    baslik('5. ÇEVRİM EMPEDANSI VE GERİLİM');
    tablo(['Nokta', 'Zs (Ω)', 'Hesaplanan Ik (A)', 'L1-N (V)', 'L2-N (V)', 'L3-N (V)', 'Faz sırası'], [['Sayaç panosu', '', '', '', '', '', ''], ['En uzak pano', '', '', '', '', '', '']]);
    baslik('6. SONUÇ');
    satir('Yukarıdaki ölçümler tarafımca yapılmış, ölçülen değerler bu tutanağa işlenmiştir. Tesisat ilgili yönetmelik ve standart ölçütlerine  UYGUNDUR  /  UYGUN DEĞİLDİR.');
    yer(34); y += 10; doc.setFont('TS', 'bold'); doc.setFontSize(9.5); doc.text('Ölçümü yapan', sag, y, { align: 'right' }); doc.setFont('TS', 'normal');
    doc.text((M.muellifAd || '') + (M.unvan ? ', ' + M.unvan : ''), sag, y + 5, { align: 'right' }); doc.text([M.oda, M.odaSicil ? 'Sicil no: ' + M.odaSicil : ''].filter(Boolean).join('  ·  '), sag, y + 10, { align: 'right' }); doc.text('İmza', sag, y + 20, { align: 'right' });
    var np = doc.getNumberOfPages(); for (var i = 1; i <= np; i++) { doc.setPage(i); doc.setFont('TS', 'normal'); doc.setFontSize(7.5); doc.setTextColor(120); doc.text((P.ad || '') + '  ·  Ölçüm tutanağı', sol, 291); doc.text(i + ' / ' + np, sag, 291, { align: 'right' }); }
    dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + '_Olcum_Tutanagi.pdf', doc.output('arraybuffer'));
  }

  // ------------------------------------------------------------ jeneratör ve UPS seçimi
  // jeneratör / UPS hesabı hesap motorunda (calc.js jenUps); burada yalnız gösterim
  var KALKIS = H.KURAL.tablo('jen.kalkis');
  function jenUpsHesap() { return H.jenUps(S.P, S.R.toplamTalep); }
  function jenUpsSonuc() {
    var X = jenUpsHesap(), J = X.J, U = X.U, sy = function (x, k) { return sayi(x, k == null ? 1 : k); };
    var h = '<div class="kpis"><div class="kpi"><b>Jeneratör</b><span>' + (J.kva ? J.kva + ' kVA' : '—') + '</span></div><div class="kpi"><b>Belirleyen</b><span>' + J.belirleyen + '</span></div><div class="kpi"><b>Transfer şalteri</b><span>' + (J.ats ? '4P ' + J.ats + ' A' : '—') + '</span></div>' +
      '<div class="kpi"><b>UPS</b><span>' + (U.Va ? (U.kva ? U.kva + ' kVA' : '> 400 kVA') : '—') + '</span></div><div class="kpi"><b>Akü</b><span>' + (U.Va ? U.seri * U.par + ' x 12 V ' + U.blok + ' Ah' : '—') + '</span></div></div>';
    h += '<div class="foy" style="margin-top:12px"><p class="note" style="margin:0 0 4px"><b>Jeneratör</b></p>' +
      '<p class="note" style="margin:0">Sürekli: S = P / cosφ · (1 + rezerv) / k = ' + sy(J.Pk) + ' / ' + sy(J.cos, 2) + ' · ' + sy(1 + J.rez, 2) + ' / ' + sy(J.kd, 2) + ' = <b>' + sy(J.Sgerek1) + ' kVA</b></p>' +
      (J.Pm ? '<p class="note" style="margin:0">Motor kalkışı (' + esc(J.yv) + ', ' + J.km + '·In): S<sub>kalkış</sub> = (P − Pm) / cosφ + Pm·' + J.km + ' / (η·cosφm) = ' + sy(J.Skalk) + ' kVA → S ≥ S<sub>kalkış</sub> / ' + sy(J.kisa, 1) + ' / k = <b>' + sy(J.Sgerek2) + ' kVA</b></p>' : '') +
      '<p class="note" style="margin:0">Seçilen: <b>' + (J.kva ? J.kva + ' kVA (In = ' + sy(J.Ian) + ' A)' : 'listede yok') + '</b> · şebeke / jeneratör geçişi mekanik ve elektriksel kilitli otomatik transfer şalteriyle (' + (J.ats ? '4P ' + J.ats + ' A' : '—') + '); nötr de anahtarlanır.</p>';
    if (U.Va) h += '<p class="note" style="margin:10px 0 4px"><b>UPS</b></p><p class="note" style="margin:0">S = ' + sy(U.Va / 1000, 2) + ' kVA · ' + sy(1 + U.rez, 2) + ' = ' + sy(U.Su, 2) + ' kVA → <b>' + (U.kva ? U.kva + ' kVA' : '> 400 kVA') + '</b></p>' +
      '<p class="note" style="margin:0">Akü: Ah = P·t / (Vdc·η·DoD) = ' + sy(U.Pw, 0) + ' W · ' + sy(U.t / 60, 2) + ' h / (' + U.Vdc + ' V · ' + sy(U.ev, 2) + ' · ' + sy(U.dod, 2) + ') = ' + sy(U.Ah, 1) + ' Ah → <b>' + U.seri + ' seri' + (U.par > 1 ? ' x ' + U.par + ' paralel' : '') + ' · 12 V ' + U.blok + ' Ah</b></p>';
    return h + '<p class="note" style="margin:8px 0 0">Kısa süreli kalkış kapasitesi (≈ 2 x anma kVA, %20 gerilim çökümünde) ve irtifa / sıcaklık düzeltmesi üreticiye göre değişir; seçimi jeneratör kataloğuyla doğrulayın.</p></div>';
  }
  function jenUpsPanel() {
    var R = S.R;
    return '<section class="panel" id="jenPanel" style="margin-top:20px"><h3>Jeneratör ve UPS seçimi</h3><div class="grid2"><div><p class="tp-alt" style="margin-top:0">Jeneratör</p><div class="fields">' +
      alan('Beslenecek yük (kW)', 'jen.yuk', { num: 1, ph: sayi(R.toplamTalep / 1000, 1), not: 'boşsa projenin talep gücü' }) + alan('Güç katsayısı', 'jen.cos', { num: 1, ph: '0,8' }) + alan('Rezerv (%)', 'jen.rezerv', { num: 1, ph: '25' }) +
      alan('En büyük motor (kW)', 'jen.motor', { num: 1, ph: '0', not: 'asansör, hidrofor, pompa' }) + alan('Yol verme', 'jen.yol', { secenek: Object.keys(KALKIS) }) +
      alan('Kısa süreli kalkış kapasitesi (x anma)', 'jen.kisa', { num: 1, ph: '2' }) + alan('İrtifa / sıcaklık düzeltme katsayısı', 'jen.duzeltme', { num: 1, ph: '1', not: 'kataloğa göre, ör. 0,95' }) + '</div></div>' +
      '<div><p class="tp-alt" style="margin-top:0">UPS</p><div class="fields">' + alan('UPS yükü (VA)', 'ups.yuk', { num: 1, ph: '0' }) + alan('Yük güç katsayısı', 'ups.pf', { num: 1, ph: '0,9' }) + alan('Rezerv (%)', 'ups.rezerv', { num: 1, ph: '25' }) +
      alan('Destek süresi (dk)', 'ups.sure', { num: 1, ph: '15' }) + alan('Akü grubu DC gerilimi (V)', 'ups.vdc', { num: 1, ph: '48', liste: ['12', '24', '48', '96', '192', '240', '384'] }) + alan('İnverter verimi', 'ups.verim', { num: 1, ph: '0,9' }) + alan('Deşarj derinliği (DoD)', 'ups.dod', { num: 1, ph: '0,8' }) + '</div></div></div>' +
      '<div id="jenSonuc">' + jenUpsSonuc() + '</div></section>';
  }
  function renderHesap() {
    var R = S.R; if (!R) return;
    var h = '<h2>Hesaplar</h2><p class="lead">Örnek paftadaki hesap kutuları: gerilim düşümü (ana besleme ve en kritik iki abone), akım kontrolü (ana besleme ve en yüklü iki abone), kompanzasyon ve C/k oranı, topraklama, seçicilik ve (bina ölçüleri girilirse) yıldırımdan korunma. Kutular iki sütuna boyları dengeli olacak şekilde yerleşir. Kolon şeması DXF\'inde şemanın solunda da yer alır.</p><div class="row" style="margin-bottom:12px"><span class="spacer"></span>' +
      '<button class="btn sm" data-act="hesapPdf" type="button">PDF indir</button><button class="btn sm" data-act="tutanakPdf" type="button" title="Sahada doldurulacak boş ölçüm ve test formu">Ölçüm tutanağı (PDF)</button><button class="btn sm pri" data-act="foyPdf" type="button">Hesap föyü (PDF)</button></div>' +
      '<div id="hesapCizim">' + zoomHtml(window.TuelsanSema.svg(hesapEleman())) + '</div>';
    h += hesapGrafik(R);
    h += '<h3 style="margin-top:18px">Tüm aboneler: akım ve gerilim düşümü</h3><div class="scroll"><table><thead><tr><th>Abone</th><th>Faz</th><th class="n">Talep (W)</th><th class="n">I (A)</th><th class="n">Sigorta (A)</th><th>Kablo</th><th class="n">Iz (A)</th><th class="c">I ≤ Iz</th><th class="n">L (m)</th><th class="n">ΔU kolon</th><th class="n">ΔU linye</th><th class="n">Toplam ΔU</th></tr></thead><tbody>' +
      R.icmal.map(function (o) {
        var ok = o.Iz != null && o.I <= o.Iz && (o.sigorta || 0) <= o.Iz, kOk = o.kumulatif != null && o.kumulatif <= (o.duSinir || R.ayar.duKumulatif) + 1e-9;
        return '<tr><td>' + esc(o.ad) + '</td><td>' + esc(o.faz) + '</td><td class="n">' + sayi(o.talep) + '</td><td class="n">' + sayi(o.I, 2) + '</td><td class="n">' + (o.sigorta || '') + '</td><td>' + esc(o.kabloYazi) + '</td><td class="n">' + sayi(o.Iz) +
          '</td><td class="c"><span class="chip ' + (ok ? 'ok' : 'bad') + '">' + (ok ? 'uygun' : 'kontrol') + '</span></td><td class="n">' + sayi(o.L) + '</td><td class="n">' + yuzde(o.du) + '</td><td class="n">' + yuzde(o.linyeDu) + '</td><td class="n"><span class="chip ' + (kOk ? 'ok' : 'warn') + '">' + yuzde(o.kumulatif) + '</span></td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="note" style="margin-top:8px">%ε = c × P·L / S; c = 100·f·1000 / (k·U²) → trifaze 0,0124, monofaze (f = 2) 0,0738 (Cu, k = 56). P kW, L m, S mm². Toplam sınır (EİTY md. 57): aydınlatma / priz %' + sayi(R.ayar.duKumulatif, 1) + ', motor %' + sayi(R.ayar.duMotor, 0) + '; ana besleme sınırı %' + sayi(R.ayar.duKolon, 1) + '.</p>';
    h += ykPanel();
    h += aydPanel();
    h += jenUpsPanel();
    main.innerHTML = h;
    aydYenile(); ykYenile();
  }
  // ------------------------------------------------------------ YILDIRIMDAN KORUNMA
  function ykPanel() {
    var Y = S.R.yildirim, sec = function (k, vars) {
      var tab = H.YK_C[k];
      return [['', tab[vars][1] + ' (' + String(tab[vars][0]).replace('.', ',') + ') · varsayılan']].concat(tab.map(function (q, i) { return [String(i), q[1] + ' (' + String(q[0]).replace('.', ',') + ')']; }));
    };
    var kat = +((S.P.bilgi || {}).katSayisi) || 0;
    return '<section class="panel" id="ykPanel" style="margin-top:20px"><h3>Yıldırımdan korunma hesabı</h3>' +
      '<p class="ayd-formul">Ng = 0,04·Td^1,25 &nbsp;;&nbsp; Ae = L·W + 6H(L+W) + 9πH² &nbsp;;&nbsp; Nd = Ng·Ae·C1·10⁻⁶ &nbsp;;&nbsp; Nc = 5,5·10⁻³ / (C2·C3·C4·C5) &nbsp;;&nbsp; Nd &gt; Nc ise koruma gerekir, E = 1 − Nc/Nd koruma seviyesini verir (TS IEC 61024-1-1)</p>' +
      '<div class="fields">' +
      alan('Bina uzunluğu L (m)', 'yildirim.L', { num: true }) + alan('Bina genişliği W (m)', 'yildirim.W', { num: true }) +
      alan('Bina yüksekliği H (m)', 'yildirim.H', { num: true, ph: kat ? String(kat * 3) : '', not: kat ? 'boşsa kat sayısı × 3 m' : 'Proje bilgilerinde kat sayısı yok' }) +
      alan('Td: yıllık gök gürültülü gün', 'yildirim.Td', { num: true, ph: '40', not: 'bölgenin MGM verisi; boşsa 40 gün' }) +
      '</div><div class="fields" style="margin-top:12px;grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr))">' +
      alan('C1: çevre', 'yildirim.C1', { secenek: sec('C1', 1) }) + alan('C2: yapı ve çatı', 'yildirim.C2', { secenek: sec('C2', 4) }) +
      alan('C3: içerik', 'yildirim.C3', { secenek: sec('C3', 1) }) + alan('C4: kullanım', 'yildirim.C4', { secenek: sec('C4', 1) }) + alan('C5: sonuçlar', 'yildirim.C5', { secenek: sec('C5', 0) }) +
      '</div><div class="ayd-sonuc" id="ykSonuc" style="margin-top:14px"></div>' +
      '<p class="note" style="margin:8px 0 0">Hesap kutusu, L ve W girildiğinde hesap paftasına ve onay dosyasına eklenir. Seviye tablosu (göz ve iniş iletkeni aralığı) ÇŞB yıldırımdan korunma tesisatı şartnamesinden alınmıştır.</p></section>';
  }
  function ykYenile() {
    var e = $('#ykSonuc'), Y = S.R && S.R.yildirim; if (!e || !Y) return;
    if (!Y.girildi) { e.innerHTML = 'Hesap için bina uzunluğu ve genişliğini girin' + (Y.H ? '' : ', yüksekliği de yazın') + '.'; return; }
    e.innerHTML = 'Ng = <b>' + sayi(Y.Ng, 2) + '</b> · Ae = <b>' + sayi(Y.Ae) + ' m²</b> · Nd = <b>' + sayi(Y.Nd, 4) + '</b> · Nc = <b>' + sayi(Y.Nc, 4) + '</b><br>' +
      (Y.gerekli ? '<span class="chip warn">koruma gerekli</span> E = <b>' + sayi(Y.E, 3) + '</b> → <b>Seviye ' + Y.seviye + (Y.ekOnlem ? ' + ek önlemler' : '') + '</b> · göz ' + Y.goz + '×' + Y.goz + ' m · <b>' + Y.inisSayi + ' iniş iletkeni</b> (çevre ' + sayi(Y.cevre, 1) + ' m, en çok ' + Y.inisAralik + ' m ara) · topraklama ≤ 10 Ω'
        : '<span class="chip ok">gerekli değil</span> Nd ≤ Nc: yıldırımdan korunma tesisatı zorunlu değil') + (Y.TdOto ? '<br><span class="note">Td girilmedi, 40 gün kabul edildi.</span>' : '');
  }
  var hesapCizimZ = 0;
  function hesapCizimYenile() {
    clearTimeout(hesapCizimZ);
    hesapCizimZ = setTimeout(function () { var c = $('#hesapCizim'); if (c && S.R) c.innerHTML = zoomHtml(window.TuelsanSema.svg(hesapEleman())); }, 500);
  }
  // ------------------------------------------------------------ AYDINLATMA HESABI (ticarethane)
  // Tipik LED armatür değerleri: yalnız başlangıç için, projedeki armatürün kataloğundan kontrol edilmeli
  // [ad, Φ (lm), güç (W), kaynak]. Örnek projelerdeki etiketler (1x27 W LED, J100W, C60W, N3x100W, C20W, N3x15W...) ve SEDAŞ sembol listesindeki armatür türleri;
  // 100/60/40 W akkor ampul, 20/15 W tasarruflu (kompakt floresan) ampul kabul edildi. Fluoresan/deşarj lambalarında güç balast hariç.
  var ARMATUR = H.KURAL.tablo('aydinlatma.armatur');   // [ad, Φ, W, kaynak] (kurallar.js)
  // Excel "Ek Hesaplar > AYDINLATMA HESABI RAPORU" düzeni: girdi tablosu (B62:P75) + seçili mahal raporu (B77:I92)
  var AYD_SUT = [['mahal', 'Kullanıldığı yer (mahal)', 0], ['a', 'a (m)', 1], ['b', 'b (m)', 1], ['H', 'H (m)', 1], ['h', 'h (m) boş = H − 0,5', 1], ['E', 'E (lux)', 1],
    ['tip', 'Armatür tipi', 0], ['phi', 'Φ (lm)', 1], ['W', 'Armatür gücü (W)', 1], ['eta', 'η', 1], ['d', 'd', 1]];
  function aydRaporSatir(r) {   // Excel B80:F92 düzeni + kaynak ve varsayım satırları
    var yk = r.yans ? r.yans.replace(/\./g, ',') : '';
    return [['Kullanıldığı Yer', '-', r.mahal, '-', 'Girdi'], ['Genişlik', 'a', r.a ? sayi(r.a, 2) : '', 'm', 'Girdi (plandan geldiyse aynı alan ve çevreli eşdeğer dikdörtgen)'], ['Uzunluk', 'b', r.b ? sayi(r.b, 2) : '', 'm', 'Girdi'], ['Alan', 'A', r.A ? sayi(r.A, 2) : '', 'm²', 'A = a × b'],
      ['Tavan yüksekliği', 'H', r.H ? sayi(r.H, 2) : '', 'm', 'Girdi'], ['Armatür - çalışma yüzeyi mesafesi', 'h', r.h ? sayi(r.h, 2) : '', 'm', r.hOto ? 'h = H − 0,5 (çalışma yüzeyi 0,5 m varsayıldı)' : 'Girdi'],
      ['Oda indeksi', 'k', r.k != null ? sayi(r.k, 2) : '', '-', 'k = a·b / [h·(a + b)] = 2A / (h·çevre)'], ['Aydınlık düzeyi', 'E', r.E ? sayi(r.E) : '', 'lux', r.eOto ? 'TS EN 12464-1 tipik değer (mahal adından)' : 'Girdi / kabul'],
      ['Armatür tipi', '-', r.tip || '', '-', r.armAd ? 'Katalog: ' + r.armAd : 'Girdi'], ['Armatür ışık akısı', 'Φ', r.phi ? sayi(r.phi) : '', 'lümen', r.armAd ? 'Katalog' + (r.kaynak.length ? ' — ' + r.kaynak.join('; ') : '') : 'Katalog / girdi'],
      ['Yansıma (tavan / duvar / zemin)', 'ρ', yk, '-', r.etaOto ? 'Kullanım faktörü tablosunun satırı' : '—'],
      ['Kullanım faktörü (verim)', 'η', r.eta ? sayi(r.eta, 2) : '', '-', r.etaKaynak || 'Üretici tablosu / kabul'],
      ['Kirlenme (bakım) faktörü', 'd', sayi(r.d, 2), '-', (r.dOto ? 'Kabul (varsayılan)' : 'Girdi') + '; bakım faktörü MF = 1/d = ' + sayi(r.MF, 2)], ['Gerekli armatür sayısı', 'n', r.n != null ? String(r.n) : '', 'Adet', 'n = d·E·A / (Φ·η)  (yukarı yuvarlanır)'],
      ['Elde edilen ortalama aydınlık', 'Eort', r.Eger ? sayi(r.Eger) : '', 'lux', 'Eort = n·Φ·η / (d·A)'], ['Toplam güç / birim alan', 'P / A', r.wm2 ? sayi(r.wm2, 1) : '', 'W/m²', 'Bilgi']]
      .concat((r.uyari || []).map(function (u) { return ['Uyarı', '!', '', '', u]; }));
  }
  // armatür kataloğu: kurallar.js'teki üretici tabloları + projenin (P.armaturler) + müellifin tüm projelerde kullandığı (S.M.armaturler)
  function aydKatalog() { var g = {}, out = []; H.armaturKatalog(S.P).concat((S.M && S.M.armaturler) || []).forEach(function (a) { if (a && a.id && !g[a.id]) { g[a.id] = 1; out.push(a); } }); return out; }
  function aydArmSenkron() {   // müellif kataloğundan seçilen armatür projeye kopyalanır (proje kendi başına yeniden hesaplanabilsin)
    var M = (S.M && S.M.armaturler) || []; (S.P.aydinlatma || []).forEach(function (m) { if (!m.arm) return; if (H.armaturKatalog(S.P).some(function (a) { return a.id === m.arm; })) return; var x = M.filter(function (a) { return a.id === m.arm; })[0]; if (x) (S.P.armaturler = S.P.armaturler || []).push(JSON.parse(JSON.stringify(x))); });
  }
  function ufCoz(metin) {   // "k: 0,6 0,8 …" ve "0.7/0.5/0.2: 0,45 0,52 …" satırları
    var o = { k: null, yans: [], uf: [] }, sayilar = function (t) { return t.trim().split(/[\s;\t]+/).filter(Boolean).map(function (x) { return parseFloat(x.replace(',', '.')); }); };
    String(metin || '').split(/\r?\n/).forEach(function (sat) {
      var m = /^\s*([^:]+):(.*)$/.exec(sat); if (!m) return; var bas = m[1].trim().toLowerCase(), v = sayilar(m[2]);
      if (bas === 'k' || bas === 'ri' || /oda/.test(bas)) o.k = v;
      else { var y = bas.replace(/,/g, '.').split('/').map(function (x) { var f = parseFloat(x); return f > 1 ? f / 100 : f; }); if (y.length === 3 && y.every(function (f) { return f >= 0 && f <= 1; })) { o.yans.push(y.map(function (f) { return String(+f.toFixed(2)); }).join('/')); o.uf.push(v.map(function (f) { return f > 1.5 ? f / 100 : f; })); } }
    });
    var hata = [];
    if (!o.k || o.k.length < 2) hata.push('k satırı (en az iki değer) yok');
    if (!o.yans.length) hata.push('yansıma satırı yok (ör. 0.7/0.5/0.2: …)');
    o.uf.forEach(function (u, i) { if (o.k && u.length !== o.k.length) hata.push(o.yans[i] + ' satırında ' + u.length + ' değer var, k sayısı ' + o.k.length); if (u.some(function (f) { return !(f > 0 && f < 1.5); })) hata.push(o.yans[i] + ' satırında 0–1,5 dışında değer'); });
    if (o.k && o.k.some(function (f, i) { return i && f <= o.k[i - 1]; })) hata.push('k değerleri artan sırada olmalı');
    return { tablo: o, hata: hata };
  }
  function aydKatalogHtml() {
    var K = aydKatalog(), F = S.armForm || {};
    var h = '<details class="panel" id="aydKatPanel" style="margin-top:16px"' + (S.armAcik ? ' open' : '') + '><summary><h3>Armatür kataloğu ve kullanım faktörü tabloları</h3></summary>' +
      '<p class="note" style="margin:0 0 8px">Mahal satırında katalogdan armatür seçilirse η, oda indeksine (k) ve yansıma katsayılarına göre üretici tablosundan doğrusal ara değerle alınır; Φ ve güç boşsa katalogdan gelir. Tabloyu üreticinin fotometrik veri sayfasından (UF / kullanım faktörü) girin. Lamba akısına göre verilen tablolarda Φ lamba akısı, armatür akısına göre verilenlerde armatür akısı yazılmalıdır.</p>' +
      '<div class="scroll"><table><thead><tr><th>Armatür</th><th>Üretici / kaynak</th><th class="n">Φ (lm)</th><th class="n">W</th><th>Akı temeli</th><th>k aralığı</th><th>Yansıma satırları</th><th></th></tr></thead><tbody>' +
      K.map(function (a) { var yer = (S.P.armaturler || []).some(function (x) { return x.id === a.id; }) ? 'proje' : ((S.M && S.M.armaturler) || []).some(function (x) { return x.id === a.id; }) ? 'tüm projeler' : 'yerleşik';
        return '<tr><td><b>' + esc(a.ad) + '</b> <span class="chip">' + yer + '</span></td><td class="note">' + esc(a.uretici || '') + (a.kaynak ? ' · ' + esc(a.kaynak) : '') + '</td><td class="n">' + (a.phi ? sayi(a.phi) : '—') + '</td><td class="n">' + (a.W ? sayi(a.W) : '—') + '</td><td>' + (a.temel === 'lamba' ? 'lamba akısı' : 'armatür akısı') + '</td><td>' + (a.k ? sayi(a.k[0], 2) + '–' + sayi(a.k[a.k.length - 1], 2) : '') + '</td><td class="note">' + esc((a.yans || []).join(' · ')) + '</td><td style="white-space:nowrap">' +
          (yer === 'proje' ? '<button type="button" class="btn sm" data-act="aydArmTum" data-id="' + esc(a.id) + '" title="Müellif kataloğuna ekle: tüm projelerinizde seçilebilir">Tüm projelerde</button><button type="button" class="icon del" data-act="aydArmSil" data-id="' + esc(a.id) + '" aria-label="Sil">×</button>' : yer === 'tüm projeler' ? '<button type="button" class="icon del" data-act="aydArmSil" data-id="' + esc(a.id) + '" aria-label="Sil">×</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<h4 class="ayd-alt">YENİ ARMATÜR</h4><div class="fields">' +
      '<label class="field"><span>Armatür adı</span><input id="armAd" value="' + esc(F.ad || '') + '" placeholder="ör. X marka 60×60 LED panel 36 W"></label>' +
      '<label class="field"><span>Üretici / kaynak belge</span><input id="armUre" value="' + esc(F.uretici || '') + '" placeholder="ör. X Aydınlatma, katalog 2026 s. 48"></label>' +
      '<label class="field"><span>Φ (lm)</span><input id="armPhi" class="num" inputmode="decimal" value="' + esc(F.phi || '') + '"></label>' +
      '<label class="field"><span>Güç (W)</span><input id="armW" class="num" inputmode="decimal" value="' + esc(F.W || '') + '"></label>' +
      '<label class="field"><span>Tablo neye göre</span><select id="armTemel"><option value="armatur">Armatür akısı (LED)</option><option value="lamba"' + (F.temel === 'lamba' ? ' selected' : '') + '>Lamba akısı</option></select></label>' +
      '<label class="field"><span>SHR (aralık / yükseklik)</span><input id="armShr" class="num" inputmode="decimal" value="' + esc(F.shr || '') + '" placeholder="1,5"></label></div>' +
      '<label class="field" style="margin-top:8px"><span>Kullanım faktörü tablosu</span><textarea id="armTablo" rows="5" style="width:100%;font-family:ui-monospace,monospace" placeholder="k: 0,6 0,8 1 1,25 1,5 2 2,5 3 4 5&#10;0.7/0.5/0.2: 0,41 0,49 0,55 0,60 0,64 0,69 0,72 0,74 0,77 0,79&#10;0.5/0.3/0.2: 0,35 0,43 0,49 0,54 0,58 0,64 0,67 0,70 0,73 0,75">' + esc(F.tablo || '') + '</textarea></label>' +
      (S.armHata ? '<div class="banner warn" style="margin-top:6px">' + esc(S.armHata) + '</div>' : '') +
      '<div class="row" style="margin-top:8px"><button type="button" class="btn sm pri" data-act="aydArmEkle">Kataloğa ekle</button></div></details>';
    return h;
  }
  function aydSecili() {   // rapor mahalli: seçilen, yoksa ilk tamamlanmış mahal (Excel'deki gibi tek mahal; "hepsi" tüm mahaller)
    var ay = S.R.aydin, v = S.P.aydinSecili;
    if (v === 'hepsi') return ay.tamam;
    var r = ay.satirlar.filter(function (q) { return String(q.i) === String(v); })[0] || ay.tamam[0] || ay.satirlar[0];
    return r ? [r] : [];
  }
  function aydPanel() {
    var L = S.P.aydinlatma || [], buyuk = function (t) { return t.charAt(0).toLocaleUpperCase('tr') + t.slice(1); };
    var h = '<section class="panel" id="aydPanel" style="margin-top:20px"><h3>Aydınlatma hesabı raporu</h3>' +
      '<p class="ayd-formul">n = d·E·A / (Φ·η) &nbsp;;&nbsp; oda indeksi k = a·b / [h·(a + b)] &nbsp;;&nbsp; η: katalogdan armatür seçilirse üreticinin kullanım faktörü tablosundan k ve yansıma katsayılarına göre ara değerle, seçilmezse elle &nbsp;;&nbsp; d = 1 / MF (bakım faktörü; varsayılan 1,25 → MF 0,80)</p>' +
      '<datalist id="aydMahal">' + H.AYD_E.map(function (q) { return '<option value="' + esc(buyuk(q[0])) + '">' + q[1] + ' lux</option>'; }).join('') + '</datalist>' +
      '<datalist id="aydArm">' + ARMATUR.map(function (q) { return '<option value="' + esc(q[0]) + '">' + sayi(q[1]) + ' lm · ' + q[2] + ' W · ' + q[3] + '</option>'; }).join('') + '</datalist>' +
      '<div class="scroll"><table class="ayd-tablo"><thead><tr><th class="c">No</th>' + AYD_SUT.map(function (c) { return '<th' + (c[2] ? ' class="c"' : '') + '>' + esc(c[1]) + '</th>' + (c[0] === 'tip' ? '<th title="Seçilirse η üretici kullanım faktörü tablosundan; Φ ve W boşsa katalogdan">Katalog (UF)</th>' : c[0] === 'eta' ? '<th title="Tavan / duvar / zemin yansıma katsayıları">ρ t/d/z</th>' : ''); }).join('') +
      '<th class="c hes">A (m²)</th><th class="c hes">k</th><th class="c hes">n (adet)</th><th class="c hes">Toplam güç (W)</th><th></th></tr></thead><tbody>';
    var KAT = aydKatalog(), YANS = []; KAT.forEach(function (a) { (a.yans || []).forEach(function (y) { if (YANS.indexOf(y) < 0) YANS.push(y); }); });
    L.forEach(function (m, i) {
      h += '<tr><td class="c calc">' + (i + 1) + '</td>' + AYD_SUT.map(function (c) {
        var k = c[0], id = 'ay-' + i + '-' + k;
        var plk = /^plan:/.test(m.kaynak || '') && (k === 'a' || k === 'b' || k === 'H');
        return '<td class="ay-' + k + '"' + (k === 'mahal' && m.kaynak ? ' title="' + esc(m.kayip ? 'Planda bu oda artık bulunamadı' : 'Tesisat planından: a, b ve H plandaki odadan gelir') + '"' : '') + '><input id="' + id + '" data-bind="aydinlatma.' + i + '.' + k + '" value="' + esc(m[k] == null ? '' : m[k]) + '" aria-label="' + esc(c[1]) + '"' + (c[2] ? ' class="num" inputmode="decimal"' : '') + (plk ? ' readonly title="Plandan (oda ölçüsü)"' : '') +
          (k === 'mahal' ? ' list="aydMahal"' : k === 'tip' ? ' list="aydArm"' : '') + (k === 'd' ? ' placeholder="1,25"' : k === 'h' ? ' placeholder="H − 0,5"' : '') + (k === 'eta' && m.arm ? ' placeholder="tablodan"' : '') + ' autocomplete="off"></td>' +
          (k === 'tip' ? '<td class="ay-arm"><select data-bind="aydinlatma.' + i + '.arm" aria-label="Katalog armatürü (UF tablosu)"><option value="">—</option>' + KAT.map(function (a) { return '<option value="' + esc(a.id) + '"' + (m.arm === a.id ? ' selected' : '') + '>' + esc(a.ad) + '</option>'; }).join('') + '</select></td>' : '') +
          (k === 'eta' ? '<td class="ay-yans"><select data-bind="aydinlatma.' + i + '.yans" aria-label="Yansıma tavan/duvar/zemin"><option value="">' + esc(H.KURAL.tablo('aydinlatma.yansima').replace(/\./g, ',')) + '</option>' + YANS.filter(function (y) { return y !== H.KURAL.tablo('aydinlatma.yansima'); }).map(function (y) { return '<option value="' + y + '"' + (m.yans === y ? ' selected' : '') + '>' + y.replace(/\./g, ',') + '</option>'; }).join('') + '</select></td>' : '');
      }).join('') + '<td class="c hes" id="ayA' + i + '"></td><td class="c hes" id="ayK' + i + '"></td><td class="c hes" id="ayN' + i + '"></td><td class="c hes" id="ayP' + i + '"></td>' +
        '<td style="white-space:nowrap"><button class="icon" data-act="aydKopya" data-i="' + i + '" type="button" aria-label="Satırı çoğalt" title="Çoğalt">⧉</button><button class="icon del" data-act="aydSil" data-i="' + i + '" type="button" aria-label="Satırı sil">×</button></td></tr>';
    });
    if (!L.length) h += '<tr><td colspan="19" class="note" style="text-align:center">Henüz mahal yok: + Mahal ile satır ekleyin ya da Excel\'den yapıştırın.</td></tr>';
    h += '<tr class="ayd-top"><td></td><td><b>TOPLAM</b></td><td colspan="12"></td><td class="c" id="ayTA"></td><td></td><td class="c" id="ayTN"></td><td class="c" id="ayTP"></td><td></td></tr></tbody></table></div>' +
      '<div class="note" id="aydEksik" style="margin-top:6px"></div>' +
      '<div class="row" style="margin-top:10px"><button class="btn sm pri" data-act="aydEkle" type="button">+ Mahal</button><button class="btn sm ikincil" data-act="aydYapAc" type="button">Excel\'den yapıştır</button></div>' +
      '<div id="aydYap" hidden style="margin-top:10px"><textarea id="aydMetin" rows="4" style="width:100%" placeholder="Excel Ek Hesaplar sayfasındaki B63:L74 hücrelerini (Kullanıldığı yer … d) kopyalayıp buraya yapıştırın."></textarea>' +
      '<div class="row" style="margin-top:6px"><button class="btn sm pri" data-act="aydYapEkle" type="button">Satırları ekle</button></div></div>' +
      '<p class="note" style="margin:10px 0 0">E boş bırakılırsa mahal adına göre önerilen değer (TS EN 12464-1) alınır ve kutuda gri görünür; h boşsa H − 0,5, d boşsa 1,25. Armatür listesinde örnek projelerinizdeki tipler, SEDAŞ sembol listesindeki armatürler ve tipik LED armatürler var; ışık akıları tipik değerdir, kataloğla kontrol edin.</p>' +
      '<h4 class="ayd-alt">SEÇİLİ MAHAL RAPORU</h4><div class="row" style="margin-bottom:8px"><label for="aydSec" class="note" style="margin:0">Rapor mahalli (listeden seçin)</label><select id="aydSec" data-bind="aydinSecili" style="min-width:220px;max-width:340px;flex:0 1 auto"></select>' +
      '<span class="note">Onay dosyasına ve Excel çıktısına bu rapor girer.</span></div><div id="aydRapor"></div></section>' + aydKatalogHtml();
    return h;
  }
  function aydYenile() {
    var R = S.R; if (!R || !R.aydin) return;
    var ay = R.aydin, yaz = function (id, v) { var e = document.getElementById(id); if (e) e.textContent = v; };
    (S.P.aydinlatma || []).forEach(function (m, i) { ['A', 'K', 'N', 'P'].forEach(function (k) { yaz('ay' + k + i, ''); }); var ee = document.getElementById('ay-' + i + '-E'); if (ee) ee.placeholder = ''; });
    ay.satirlar.forEach(function (r) {
      yaz('ayA' + r.i, r.A ? sayi(r.A, 2) : ''); yaz('ayK' + r.i, r.k != null ? sayi(r.k, 2) : ''); yaz('ayN' + r.i, r.n != null ? r.n : ''); yaz('ayP' + r.i, r.P != null ? sayi(r.P) : '');
      var ee = document.getElementById('ay-' + r.i + '-E'); if (ee) ee.placeholder = r.eOto ? String(r.E) : '';
      var hh = document.getElementById('ay-' + r.i + '-h'); if (hh) hh.placeholder = r.hOto && r.h > 0 ? sayi(r.h, 2) : 'H − 0,5';
    });
    yaz('ayTA', ay.A ? sayi(ay.A, 2) : ''); yaz('ayTN', ay.n || ''); yaz('ayTP', ay.P ? sayi(ay.P) : '');
    var ek = ay.satirlar.filter(function (r) { return !r.tamam; }), ee2 = $('#aydEksik');
    if (ee2) ee2.innerHTML = ek.length ? ek.map(function (r) { return '<span class="chip warn">' + esc((r.i + 1) + '. ' + r.mahal) + ': ' + esc(r.eksik.join(', ')) + ' eksik</span>'; }).join(' ') : '';
    var sel = $('#aydSec');
    if (sel) {
      var v = S.P.aydinSecili === 'hepsi' ? 'hepsi' : String((aydSecili()[0] || {}).i);
      sel.innerHTML = ay.satirlar.map(function (r) { return '<option value="' + r.i + '"' + (v === String(r.i) ? ' selected' : '') + '>' + esc((r.i + 1) + '. ' + r.mahal) + '</option>'; }).join('') +
        (ay.tamam.length > 1 ? '<option value="hepsi"' + (v === 'hepsi' ? ' selected' : '') + '>Tüm mahaller</option>' : '');
      sel.disabled = !ay.satirlar.length;
    }
    var rp = $('#aydRapor');
    if (rp) rp.innerHTML = !ay.satirlar.length ? '' : aydSecili().map(function (r) {
      return '<div class="scroll"><table class="ayd-rapor"><thead><tr><th>Parametre</th><th class="c">Sembol</th><th class="c">Değer</th><th class="c">Birim</th><th>Hesaplama Yöntemi / Kaynak</th></tr></thead><tbody>' +
        aydRaporSatir(r).map(function (q) { return '<tr><td>' + esc(q[0]) + '</td><td class="c">' + esc(q[1]) + '</td><td class="c"><b>' + esc(q[2]) + '</b></td><td class="c">' + esc(q[3]) + '</td><td class="yontem">' + esc(q[4]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }).join('<div style="height:10px"></div>');
  }
  function aydYapistir(metin) {
    var n = 0, L = S.P.aydinlatma = S.P.aydinlatma || [];
    String(metin || '').split(/\r?\n/).forEach(function (sat) {
      var c = sat.split('\t').map(function (x) { return x.trim(); });
      if (!c.join('')) return;
      if (c.length < 3) c = sat.split(/;/).map(function (x) { return x.trim(); });
      var o = {}; AYD_SUT.forEach(function (s2, k) { o[s2[0]] = c[k] == null ? '' : c[k]; });
      if (!o.mahal && !o.a && !o.b) return;
      L.push(o); n++;
    });
    return n;
  }
  function hesapPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
    cizPdf(doc, hesapEleman(), 297, 210, 12, 12);
    dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + '_Hesaplar.pdf', doc.output('arraybuffer'));
  }

