  // ------------------------------------------------------------ TESİSAT PLANI: mimari DXF üzerine sembol yerleştirme, linyeler, yükleme tablosu
  var TPV = { arac: 'sec', linye: 'oto', sec: null, s: 0, ox: 0, oy: 0, surukle: null, fare: null, yeni: null, onay: false };
  S.mimari = S.mimari || {};
  var TP_ARAC_AD = { sec: 'Seç / taşı', pano: 'Pano', sil: 'Sil' };
  function tpVeri() { var t = S.P.tplan = S.P.tplan || { planlar: [], aktif: 0 }; if (t.aktif >= t.planlar.length) t.aktif = 0; return t; }
  function tpPlan() { var t = tpVeri(); return t.planlar[t.aktif] || null; }
  // v195: EİTY md. 52 c-viii — konutta salon (20 m² üstü) ve mutfakta en az 2, oda ve banyoda en az 1 priz. Tesisat planındaki odalar (mimari duvarlardan)
  // ve priz sembolleri (priz, etanj, priz3) sayılır; oda adı bilinmeyen ya da plansız projelerde denetim yapılmaz (BİLGİ)
  function tpPrizDenetim(R) {
    var pls = (S.P.tplan && S.P.tplan.planlar) || [], eksik = [], sayilan = 0, adsiz = 0;
    var PRIZ = { priz: 1, etanj: 1, priz3: 1 };
    var tr = function (s) { return String(s || '').toLocaleLowerCase('tr'); };
    pls.forEach(function (pl) {
      var O = []; try { O = tpOdalar(pl); } catch (e) { O = []; }
      if (!O.length || !(pl.semboller || []).length) return;
      O.forEach(function (o) {
        var ad = tr(o.ad), gerek = 0;
        if (/salon|oturma/.test(ad)) gerek = o.A > 20 ? 2 : 1;
        else if (/mutfak/.test(ad)) gerek = 2;
        else if (/banyo|duş/.test(ad)) gerek = 1;
        else if (/oda|yatak|çocuk|çalışma/.test(ad)) gerek = 1;
        else { adsiz++; return; }
        var n = pl.semboller.filter(function (q) { return PRIZ[q.t] && q.x >= o.x1 && q.x <= o.x2 && q.y >= o.y1 && q.y <= o.y2; }).length;
        sayilan++;
        if (n < gerek) eksik.push((pl.ad || 'Plan') + ' / ' + o.ad + ': ' + n + ' priz (en az ' + gerek + ')');
      });
    });
    if (!sayilan) return;
    R.kontrol.push({ grup: 'LİNYE', ad: 'Oda başına priz sayısı (tesisat planı)', seviye: eksik.length ? 'KRİTİK' : 'UYGUN', deger: eksik.length + ' / ' + sayilan + ' oda',
      aciklama: eksik.length ? eksik.slice(0, 6).join(' | ') + (eksik.length > 6 ? ' | +' + (eksik.length - 6) : '') : sayilan + ' odada priz sayısı yeterli' + (adsiz ? ' (' + adsiz + ' oda adı tanınmadı)' : ''),
      oneri: 'EİTY md. 52 c-viii: salon (20 m² üstü) ve mutfakta en az 2, odalar ve banyoda en az 1 priz. Tesisat planına priz ekleyin.' });
  }
  function tpMimari(pl) {
    if (!pl) return null;
    var Z = S.mimari[pl.id];
    if (Z === undefined && S.depo !== 'db') { try { var v = localStorage.getItem('bey-mim-' + pl.id); Z = S.mimari[pl.id] = v ? JSON.parse(v) : null; } catch (e) { Z = null; } }
    if (!Z) return null;
    if (!Z._ac) Object.defineProperty(Z, '_ac', { value: window.TuelsanKat.ac(Z), enumerable: false });
    if (!pl.temiz) return Z._ac;   // eski planlar: temizlik ayarı yok, davranış aynı
    var k = JSON.stringify(pl.temiz);
    if (!Z._gor || Z._gor.k !== k) Object.defineProperty(Z, '_gor', { value: { k: k, v: window.TuelsanKat.temizle(Z._ac, pl.temiz) }, enumerable: false, configurable: true, writable: true });
    return Z._gor.v;
  }
  function tpBolge(pl) { var Mi = tpMimari(pl); return Mi ? window.TuelsanKat.bolgeler(Mi) : []; }
  function tpOrijinal(pl) { tpMimari(pl); var Z = pl && S.mimari[pl.id]; return Z && Z._ac || null; }
  function tpTemiz(pl) { return pl.temiz = pl.temiz || { mod: 'yok', gizli: [], duvar: false, aciklik: false, kat: {} }; }
  // analiz raporu: kalınlıkları ±1 cm kümeler
  function tpKalinlik(an) {
    var k = []; an.kalinlik.slice().sort(function (a, b) { return a.cm - b.cm; }).forEach(function (x) { var s = k[k.length - 1]; if (s && x.cm - s.son <= 1) { s.m += x.m; s.cmT += x.cm * x.m; s.son = x.cm; } else k.push({ m: x.m, cmT: x.cm * x.m, son: x.cm }); });
    return k.filter(function (x) { return x.m >= 0.5; }).sort(function (a, b) { return b.m - a.m; }).slice(0, 4).map(function (x) { return Math.round(x.cmT / x.m) + ' cm (' + sayi(x.m, 1) + ' m)'; });
  }
  // v136: mimari analiz raporu (kat.js analizRaporu): duvar nesneleri ve birleşimleri, kapı kanatları, özel elemanlar, tanımlanamayan çizgiler,
  // temizlenen çizgiler ve güven seviyesi. Sonuç çizim nesnesi + temizlik ayarına göre saklanır (çizim ya da ayar değişince yeniden).
  function tpRapor(Mo, T) {
    var k = JSON.stringify([T.kat || {}, T.duzelt || {}, T.mod || 'yok', T.gizli || []]);
    if (Mo._rapor && Mo._rapor.k === k) return Mo._rapor.r;
    var r = window.TuelsanKat.analizRaporu(Mo, { kat: T.kat, duzelt: T.duzelt, mod: T.mod === 'yok' ? 'elektrik' : T.mod, gizli: T.gizli });
    try { Object.defineProperty(Mo, '_rapor', { value: { k: k, r: r }, enumerable: false, configurable: true, writable: true }); } catch (e) { }
    return r;
  }
  function tpRaporHtml(Mo, T) {
    var r; try { r = tpRapor(Mo, T); } catch (e) { return ''; }
    var kut = function (n, ad, uyar, ip) { return '<div' + (uyar ? ' class="uyar"' : '') + (ip ? ' title="' + esc(ip) + '"' : '') + '><b>' + n + '</b><span>' + esc(ad) + '</span></div>'; };
    var B = r.birlesim || { L: 0, T: 0, X: 0 };
    return '<p class="tp-alt" style="margin:14px 0 0">Analiz raporu · güven <b class="chip ' + (r.guvenDuzey === 'yüksek' ? 'ok' : r.guvenDuzey === 'orta' ? 'warn' : 'bad') + '">' + esc(r.guvenDuzey) + ' (' + r.guven + '/100)</b></p>' +
      '<div class="tp-an">' + kut(r.duvar, 'duvar' + (r.egriDuvar ? ' (' + r.egriDuvar + ' eğrisel)' : '') + (r.tekCizgiDuvar ? ' · ' + r.tekCizgiDuvar + ' tek çizgi' : ''), false, 'Aynı eksendeki parçalar ve kapı / pencere boşlukları birleştirilmiş duvar sayısı') +
      kut(B.L + ' L · ' + B.T + ' T' + (B.X ? ' · ' + B.X + ' X' : ''), 'duvar birleşimi') + kut(r.oda, 'oda' + (r.odaYazisi ? ' (' + r.odayaOturan + '/' + r.odaYazisi + ' oda yazısı)' : ''), r.odaYazisi > r.odayaOturan) +
      kut(r.kanat + '/' + r.kapi, 'kapı kanadı bulunan', false, 'Kapı yayından menteşe ve açılma yönü') + kut(r.kolon, 'kolon') + kut(r.saft, 'şaft') + kut(r.merdiven + r.asansor, 'merdiven / asansör') +
      kut(r.tanimsiz, 'tanımlanamayan çizgi', r.tanimsiz > 0, 'Duvar, açıklık, özel eleman ya da gizlenecek katman olarak sınıflanamayan çizgiler: silinmez, katman kategorisini kontrol edin') +
      kut(r.temizlenen.toplam, 'temizlenen (gizlenen) çizgi', false, 'Katman ' + r.temizlenen.katman + ' · kopya ' + r.temizlenen.kopya + ' · kısa ' + r.temizlenen.kisa) + '</div>' +
      '<p class="note" style="margin:6px 0 0">Güven bileşenleri: ölçek ' + r.guvenBilesen.olcek + '/25, duvar ' + r.guvenBilesen.duvar + '/25, oda ' + r.guvenBilesen.oda + '/25, süreklilik ' + r.guvenBilesen.sureklilik + '/15, kapı ' + r.guvenBilesen.kapi + '/10. Sezgisel bir puandır; düşük ya da orta ise planı kontrol edin.</p>';
  }
  // v154: katman yöneticisi: arama, sıralama, tümünü / kategoriyi göster-gizle, yalnız bu katman, kategori düzeltmelerini hatırlama
  function tpKatmanSirali(an) { var L = an.katmanlar.slice(); if (TPV.kSira === 'n') L.sort(function (a, b) { return b.n - a.n; }); else if (TPV.kSira === 'ad') L.sort(function (a, b) { return a.ad.localeCompare(b.ad, 'tr'); }); else if (TPV.kSira === 'kat') L.sort(function (a, b) { return a.kat.localeCompare(b.kat) || b.n - a.n; }); return L; }
  function tpKatmanArac(an, T) {
    var K = window.TuelsanKat, kats = []; an.katmanlar.forEach(function (k) { if (kats.indexOf(k.kat) < 0) kats.push(k.kat); });
    var MK = (S.M || {}).katmanKat || {}, hatir = Object.keys(MK).length;
    return '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0" id="tpKatmanArac"><input id="tpKatmanAra" placeholder="Katman ara" style="width:12em" aria-label="Katman ara" value="' + esc(TPV.kAra || '') + '">' +
      '<label class="agb-opak">Sırala <select id="tpKatmanSira"><option value="">Çizimdeki sıra</option><option value="ad"' + (TPV.kSira === 'ad' ? ' selected' : '') + '>Ada göre</option><option value="n"' + (TPV.kSira === 'n' ? ' selected' : '') + '>Çizgi sayısı</option><option value="kat"' + (TPV.kSira === 'kat' ? ' selected' : '') + '>Kategori</option></select></label>' +
      '<button class="btn sm ikincil" type="button" data-act="tpKatmanHepsi" data-v="1">Tümünü göster</button><button class="btn sm ikincil" type="button" data-act="tpKatmanHepsi" data-v="0">Tümünü gizle</button>' +
      '<label class="agb-opak">Kategori <select id="tpKatmanKatSec">' + kats.map(function (c) { return '<option value="' + c + '">' + esc(K.KAT_AD[c] || c) + '</option>'; }).join('') + '</select></label>' +
      '<button class="btn sm ikincil" type="button" data-act="tpKatmanKat" data-v="1">göster</button><button class="btn sm ikincil" type="button" data-act="tpKatmanKat" data-v="0">gizle</button>' +
      '<button class="btn sm" type="button" data-act="tpKatmanHatirla" title="Bu plandaki kategori düzeltmeleri, aynı adlı katmanlara yeni yüklenen planlarda kendiliğinden uygulanır">Kategori düzeltmelerimi hatırla' + (hatir ? ' (' + hatir + ')' : '') + '</button></div>';
  }
  function tpTemizOzet(V) {
    var sl = V && V._silinen; if (!sl) return '';
    var n = sl.katman.length + sl.kopya.length + sl.kisa.length; if (!n) return '<p class="note" style="margin:6px 0" id="tpTemizOzet">Gizlenen çizgi yok.</p>';
    return '<p class="note" style="margin:6px 0" id="tpTemizOzet">Gizlenen ' + n + ' çizgi: ' + [[sl.katman.length, 'gizli katmanlarda'], [sl.kopya.length, 'üst üste binen kopya'], [sl.kisa.length, 'kısa süs çizgisi']].filter(function (x) { return x[0]; }).map(function (x) { return x[0] + ' ' + x[1]; }).join(', ') + '.</p>';
  }
  function tpAnalizHtml(pl) {
    var Mo = tpOrijinal(pl); if (!Mo) return '';
    var K = window.TuelsanKat, T = pl.temiz || { mod: 'yok', gizli: [], kat: {} }, V = tpMimari(pl), an = K.analiz(Mo, T.kat), say = function (t) { return an.bosluk.filter(function (b) { return b.tip === t; }).length; };
    var gz = {}; (T.gizli || []).forEach(function (a) { gz[a] = 1; });
    var kal = tpKalinlik(an), sonra = V.seg.length / 5;
    var dg = function (act, ad, on, ip) { return '<button class="btn sm' + (on ? ' pri' : '') + '" data-act="' + act + '" type="button" aria-pressed="' + String(!!on) + '" title="' + esc(ip) + '">' + esc(ad) + '</button>'; };
    var h = '<section class="panel" style="margin-top:16px"><div class="row" style="align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0;flex:1">Mimari analiz ve temizleme</h3>' +
      dg('tpAnGoster', 'Analizi planda göster', TPV.anGoster, 'Duvarlar, kapı / pencere boşlukları, açık uçlar ve üst üste binen çizgiler plan üzerinde işaretlenir') +
      dg('tpOnce', TPV.once ? 'Önce (orijinal) gösteriliyor' : 'Önce / sonra', TPV.once, 'Orijinal mimari ile temizlenmiş hâli karşılaştırın') + '</div>' +
      '<div class="tp-an">' +
      '<div><b>' + an.n + '</b><span>çizgi (orijinal)</span></div><div><b>' + sonra + '</b><span>çizgi (gösterilen)</span></div>' +
      '<div><b>' + (kal[0] || '—') + '</b><span>duvar kalınlığı' + (kal.length > 1 ? ' · ayrıca ' + esc(kal.slice(1).join(', ')) : '') + '</span></div>' +
      '<div><b>' + say('kapi') + '</b><span>kapı</span></div><div><b>' + say('pencere') + '</b><span>pencere</span></div><div><b>' + say('bosluk') + '</b><span>diğer açıklık</span></div>' +
      '<div' + (an.ustSay ? ' class="uyar"' : '') + '><b>' + an.ustSay + '</b><span>üst üste binen çizgi</span></div><div' + (an.acik.length ? ' class="uyar"' : '') + '><b>' + an.acik.length + '</b><span>açık duvar ucu</span></div></div>' +
      tpRaporHtml(Mo, T) +
      '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">' +
      dg('tpTemizMod', 'Gereksiz çizgileri temizle', T.mod === 'gereksiz', 'Mobilya, ölçü, tarama, yazı ve aks katmanlarını ve üst üste binen kopyaları gizler (silmez)') +
      dg('tpDuvarTani', 'Duvarları tanı', T.duvar, 'Çift çizgili duvarlar duvar sayılır; linyeler bunlara göre yürür, semboller bunlara yaslanır') +
      dg('tpAciklik', 'Kapı / pencere boşlukları', T.aciklik, 'Linyeler kapı boşluklarından geçer, pencerelerden geçmez') +
      dg('tpElektrik', 'Elektrik projesine uygun hâle getir', T.mod === 'elektrik', 'Gereksiz katmanlar + kopyalar + kısa süs çizgileri gizlenir, duvarlar ve açıklıklar tanınır') +
      '<button class="btn sm" data-act="tpOrijinaleDon" type="button" title="Tüm temizlik ayarlarını kaldırır; mimari çizim zaten hiç değişmedi">Orijinale dön</button></div>' +
      '<p class="note" style="margin:8px 0 6px">Temizlik yalnızca görünümdür: yüklenen mimari çizim hiç değişmez, her adım Geri al ile geri alınır. Katmanın kategorisi yanlış tanındıysa değiştirin.</p>' +
      tpTemizOzet(V) + tpKatmanArac(an, T) +
      '<div class="tbl-wrap"><table class="tbl" id="tpKatmanTablo"><thead><tr><th>Göster</th><th>Katman</th><th>Kategori</th><th class="num">Çizgi</th><th class="num">Duvar oranı</th><th></th></tr></thead><tbody>' +
      tpKatmanSirali(an).map(function (k) {
        var gizKat = T.mod !== 'yok' && K.GEREKSIZ[k.kat];
        return '<tr><td><input type="checkbox" data-tpgoster="' + esc(k.ad) + '"' + (gz[k.ad] || gizKat ? '' : ' checked') + (gizKat ? ' disabled title="Temizlik modunda gizli"' : '') + '></td><td>' + esc(k.ad) + '</td><td><select data-tpkat="' + esc(k.ad) + '">' +
          Object.keys(K.KAT_AD).map(function (c) { return '<option value="' + c + '"' + (c === k.kat ? ' selected' : '') + '>' + esc(K.KAT_AD[c]) + '</option>'; }).join('') + '</select></td><td class="num">' + k.n + '</td><td class="num">' + (k.n ? Math.round(k.duvarOran * 100) + ' %' : '—') + '</td><td><button class="btn sm ikincil" type="button" data-act="tpKatmanIzole" data-k="' + esc(k.ad) + '" title="Yalnız bu katmanı göster (diğerleri gizlenir; Tümünü göster ile geri)">Yalnız bu</button></td></tr>';
      }).join('') + '</tbody></table></div>' +
      tpSorunHtml(pl, Mo, T, an) +
      '</section>';
    return h;
  }
  // geometri sorunları ve kullanıcı düzeltmeleri: tanıma sonucu sessizce doğru kabul edilmez
  var TP_SORUN_AD = { olcek: 'Ölçek', duvarYok: 'Duvar', aciklikTuru: 'Açıklık', acikUc: 'Açık uç', acikOda: 'Oda', ozel: 'Özel eleman', kopya: 'Kopya' };
  var TP_SECENEK_AD = { kapi: 'Kapı', pencere: 'Pencere', yok: 'Açıklık değil', tamam: 'Doğru' };
  function tpSorunHtml(pl, Mo, T, an) {
    var K = window.TuelsanKat, L = []; try { L = K.sorunlar(Mo, T); } catch (e) { console.error(e); }
    var oz = K.duzeltUygula(an, T.duzelt).ozel, ozSay = {}; oz.forEach(function (o) { ozSay[o.tip] = (ozSay[o.tip] || 0) + 1; });
    var ozAd = { merdiven: 'merdiven', asansor: 'asansör', saft: 'şaft', kolon: 'kolon' };
    var h = '<p class="tp-alt" style="margin:14px 0 6px">Tanınan özel elemanlar</p><p class="note" style="margin:0">' +
      (oz.length ? Object.keys(ozSay).map(function (k) { return ozSay[k] + ' ' + ozAd[k]; }).join(' · ') + '. Merdiven, asansör ve şaft kutularından linye geçirilmez (geçiş çok pahalı sayılır).' : 'Merdiven, asansör, şaft ya da kolon tanınmadı.') + '</p>';
    // v153: şaft türü (yazısından) ve elektrik odası; kat geçişi elektrik şaftından, sıhhi tesisat / baca şaftından geçmez
    var sT = { elektrik: 'elektrik', zayif: 'zayıf akım', sihhi: 'sıhhi / havalandırma / baca', '': 'türü belirsiz' }, sS = {}; oz.forEach(function (o) { if (o.tip === 'saft') { var k = o.saftTur || ''; sS[k] = (sS[k] || 0) + 1; } });
    var eo = []; try { eo = tpOdalar(pl).filter(function (o) { return o.elektrikOda; }); } catch (e) { }
    if (Object.keys(sS).length || eo.length) h += '<p class="note" style="margin:6px 0 0" id="tpSaftBilgi">' + (Object.keys(sS).length ? 'Şaftlar: ' + Object.keys(sS).map(function (k) { return sS[k] + ' ' + sT[k]; }).join(', ') + '. Diğer katlara linye geçişi önce elektrik şaftından, yoksa türü belirsiz şafttan; sıhhi tesisat / havalandırma / baca şaftından geçmez.' : '') +
      (eo.length ? ' Elektrik odası: ' + eo.map(function (o) { return esc(o.isim); }).join(', ') + '.' : '') + '</p>';
    var dz = T.duzelt || {}, nDz = Object.keys(dz).length;
    h += '<p class="tp-alt" style="margin:14px 0 6px">Geometri sorunları' + (L.length ? ' (' + L.length + ')' : '') + '</p>';
    if (!L.length) h += '<p class="note" style="margin:0">Sorun bulunmadı.</p>';
    else h += '<div class="kl tp-sorun">' + L.slice(0, 60).map(function (o) {
      var sv = o.seviye === 'hata' ? 'KRİTİK' : o.seviye === 'soru' || o.seviye === 'uyari' ? 'UYARI' : 'BİLGİ';
      var bt = (o.secenek || []).map(function (v) { return '<button type="button" class="btn sm" data-act="tpDuzelt" data-k="' + esc(o.anahtar) + '" data-v="' + v + '">' + esc(TP_SECENEK_AD[v] || v) + '</button>'; }).join('');
      var git = o.tur !== 'kopya' && o.tur !== 'olcek' && o.tur !== 'duvarYok' ? '<button type="button" class="btn sm" data-act="tpSorunGit" data-x="' + o.x.toFixed(2) + '" data-y="' + o.y.toFixed(2) + '">Göster</button>' : '';
      return '<div class="k ' + sv + '"><span class="g">' + esc(TP_SORUN_AD[o.tur] || o.tur) + '</span><span class="t">' + esc(o.mesaj) + '</span><span class="d" style="display:flex;gap:6px;flex-wrap:wrap">' + git + bt + '</span></div>';
    }).join('') + '</div>' + (L.length > 60 ? '<p class="note">İlk 60 sorun gösterildi.</p>' : '');
    if (nDz) h += '<p class="note" style="margin:8px 0 0">' + nDz + ' elle düzeltme uygulandı. <button type="button" class="btn sm" data-act="tpDuzeltSifirla">Düzeltmeleri kaldır</button></p>';
    return h;
  }
  // mimari çizim proje verisinden ayrı belgede; 240 KiB'ı aşarsa sıkıştırılır, yine sığmazsa parçalanır (05_depo.js)
  function tpMimariKaydet(id, Z) {
    S.mimari[id] = Z; var veri = JSON.stringify(Z);
    if (S.depo === 'db' && col) kayitZinciri = kayitZinciri.then(function () { return belgeHazirla(veri); }).then(function (b) {
      var eskiN = (S.parcaSay || {})[id] || 0; (S.mimariOzet = S.mimariOzet || {})[id] = b.ana.ozet;
      return Promise.all(b.parcalar.map(function (t, k) { return col.doc('_mp_' + id + '_' + k).set({ veri: t }); }))
        .then(function () { return col.doc('_mim_' + id).set(Object.assign({ ad: '_mim', guncelleme: Date.now() }, b.ana)); })
        .then(function () { var sil = []; for (var k = b.parcalar.length; k < eskiN; k++) sil.push(col.doc('_mp_' + id + '_' + k).delete()); return Promise.all(sil); });
    }).catch(function (e) { toast(e && e.code === 'quota_exceeded' ? 'Hesap deposu dolu: mimari plan kaydedilemedi' : 'Mimari plan hesaba kaydedilemedi'); });
    else yerelMimariYaz(id, veri).catch(function () { toast('Mimari plan tarayıcıya sığmadı; katmanları azaltıp tekrar deneyin'); });
  }
  // bağlı pano: pl.hedef = "<abone uid>" ya da "<abone uid>/<alt pano uid>" (veri.js hedefCoz); boşsa ilk abone
  // v203 (MEGEP s. 50–51): giriş bölümü yazıları projenin hesabından; değer yoksa yazılmaz
  function tpGirisYazi(pl) {
    var R = S.R, o = { telefon: '3x2x0,5+0,5' }; if (!R) return o; var a = R.ana, h = tpHedef(pl), Rp = h && R.aboneler && R.aboneler[h.i], ks = function (v) { return String(v).replace('.', ','); };
    if (a && a.beslemeVar && a.kabloYazi) o.anaKolon = a.kabloYazi + (a.L > 0 ? ' – ' + Math.ceil(a.L) + ' m' : ''); if (Rp && Rp.kesit && Rp.kesit < 999) o.kolon = (Rp.kabloYazi || ((Rp.faz === 'RST' || Rp.tri ? '4x' : '2x') + ks(Rp.kesit) + ' ' + String(Rp.kablo || 'NYA').toLocaleUpperCase('tr'))); if (R.ayar && R.ayar.peKesit) o.toprak = ks(R.ayar.peKesit) + ' mm² Cu'; return o;
  }
  // plan yazısı için linye kesiti (yükleme tablosundan) ve boru çapı (kesit 2,5'i aşınca boru tablosundan)
  function tpHatKesit(pl) { var f = malzemePlanKesit(pl), bc = window.TuelsanSema && window.TuelsanSema.boruCap; return f ? function (l) { var k = f(l); if (k && k.kesit > 2.5 && bc) k.boru = Math.max(18, bc(k.kesit, k.rst ? 4 : 3, true) || 0); return k; } : null; }
  function tpPanoAd(pl) { var i = ((S.P.tplan || {}).planlar || []).indexOf(pl); return pl.panoAd || 'T' + (Math.max(0, i) + 1); }
  function tpHedef(pl) { var h = V.hedefCoz(S.P, pl.hedef); return h ? { o: h.al || h.a, ad: h.ad, i: h.i, k: h.k, a: h.a, al: h.al } : null; }
  function tpAboneAd(pl) { var h = tpHedef(pl); return h ? h.ad : ''; }
  // zayıf akım kablo adları: zayıf akım sekmesindeki seçimler
  function tpZKablo() { var Z = S.P.zayif || {}; return { data: Z.dataKablo || 'CAT6E', diafon: Z.diafonKablo || 'CAT6E', yangin: Z.yanginKablo || 'JE-H(St)H 2x2x0,8 FE180', zil: Z.zilKablo || '2x0,8 mm zil teli' }; }
  // tesisat planlarındaki zayıf akım cihazları → daire / alt pano / kat (zayıf akım kolon şemasının girdisi, R.planZayif)
  // v229: plandaki acil aydınlatma (acil + çıkış) ve merdiven armatürleri, kat kat (kolon şemasının ortak tesisatı)
  function tpOrtakSay(t) {
    var K = window.TuelsanKat, G = {}, out = [], ek = function (kat, k) { var o = G[kat]; if (!o) { o = G[kat] = { kat: kat, acil: 0, merdiven: 0 }; out.push(o); } o[k]++; };
    t.forEach(function (pl) { if (!pl.semboller.some(function (q) { return q.t === 'acil' || q.t === 'cikis' || (K.TUR[q.t] || {}).g === 'isik'; })) return; var Mi = tpMimari(pl), bl = Mi ? K.bolgeler(Mi) : [], hd = tpHedef(pl), O = Mi && Mi.seg ? K.odalar(Mi).filter(function (o) { return /merdiven|sahanl/.test(String(o.ad || '').toLocaleLowerCase('tr')); }) : [], kt = function (q) { var b = bl.length > 1 ? bl[K.bolgeBul(Mi, q.x, q.y)] : null; return (b && b.ad) || (hd ? (hd.al || hd.a).kat : '') || pl.ad || ''; };
      pl.semboller.forEach(function (q) { if (q.t === 'acil' || q.t === 'cikis') ek(kt(q), 'acil'); else if ((K.TUR[q.t] || {}).g === 'isik' && O.some(function (o) { return K.odadaMi(Mi, o, q.x, q.y); })) ek(kt(q), 'merdiven'); }); }); return out;
  }
  function tpZayifOzet() {
    var t = (S.P.tplan || {}).planlar || [], K = window.TuelsanKat, SM = window.TuelsanSema; if (!t.length || !K || !SM) return null;
    var out = { ortak: tpOrtakSay(t), daire: {}, alt: {}, sembol: {}, planlar: [], uyari: [], yangin: [], zil: [], panel: 0, panelYer: '', kamera: 0, nvr: 0 }, zil = {}, kamYer = {};
    var topla = function (h, say) { Object.keys(say).forEach(function (k) { h[k] = (h[k] || 0) + say[k]; }); };
    t.forEach(function (pl) {
      var Mi = tpMimari(pl), zs = K.zayifSay(pl, Mi), toplam = {}; Object.keys(zs.say).forEach(function (b) { topla(toplam, zs.say[b]); });
      if (!Object.keys(toplam).length) return;
      var hc = V.hedefCoz(S.P, pl.hedef), ai = hc ? hc.i : -1, a = hc ? hc.a : null, hd = hc && hc.al ? [ai, hc.k] : [ai];
      out.planlar.push({ id: pl.id, ad: pl.ad, bagli: !!a, toplam: toplam });
      if (!a) { out.uyari.push({ seviye: 'HATA', yer: pl.ad, not: 'plan bir panoya bağlı değil: zayıf akım cihazları şemaya aktarılamadı' }); return; }
      var uD = a.uid, uA = function (k) { var al = (a.altPanolar || [])[k]; return uD + '/' + (al && al.uid); }, bolgeHedef = {};
      var Ra = (S.R && S.R.aboneler && S.R.aboneler[ai]) || {}, altlar = Ra.altlar || [], anaNo = SM.zayifKatNo(a.kat), ad = (S.R && S.R.icmal && S.R.icmal[ai] && S.R.icmal[ai].ad) || a.ad || ('Abone ' + (ai + 1));
      Object.keys(zs.say).forEach(function (bk) {
        var say = zs.say[bk], b = zs.bolgeler[+bk], hedef = null, katNo = anaNo, katAd = a.kat, yer = ad, anah = uD;
        var altBul = function (no) { var k2 = -1; altlar.forEach(function (al, k) { if (k2 < 0 && SM.zayifKatNo(al.kat) === no && no !== anaNo) k2 = k; }); return k2; };
        if (hd.length > 1) {
          var k = +hd[1], al = altlar[k] || (a.altPanolar || [])[k] || {}, alNo = SM.zayifKatNo(al.kat);
          if (alNo == null || alNo === anaNo) { hedef = out.daire[uD] = out.daire[uD] || {}; anah = uD; } else { anah = uA(k); hedef = out.alt[anah] = out.alt[anah] || {}; katNo = alNo; katAd = al.kat; yer = al.ad || yer; }
        } else if (b && zs.bolgeler.length > 1 && b.kat != null) {
          katNo = b.kat; katAd = b.ad;
          if (b.kat === anaNo || anaNo == null) { hedef = out.daire[uD] = out.daire[uD] || {}; anah = uD; }
          else { var k3 = altBul(b.kat); if (k3 >= 0) { anah = uA(k3); hedef = out.alt[anah] = out.alt[anah] || {}; yer = altlar[k3].ad || yer; } else { hedef = out.daire[uD] = out.daire[uD] || {}; anah = uD; out.uyari.push({ seviye: 'UYARI', yer: pl.ad + ' · ' + b.ad, not: 'bu katta ' + ad + ' için alt pano yok: cihazlar ' + ad + ' satırına sayıldı' }); } }
        } else { hedef = out.daire[uD] = out.daire[uD] || {}; anah = uD; }
        topla(hedef, say);
        bolgeHedef[bk] = { anahtar: anah, abone: uD, alt: anah !== uD ? anah.split('/')[1] : '', kat: katAd || '', katNo: katNo, yer: yer, plan: pl.id };
        if (say.dedektor || say.isidedektor || say.yanbtn || say.siren || say.cikis) out.yangin.push({ no: katNo, kat: katAd, yer: yer, dedektor: say.dedektor || 0, isidedektor: say.isidedektor || 0, yanbtn: say.yanbtn || 0, siren: say.siren || 0, cikis: say.cikis || 0 });
        out.kamera += say.kamera || 0; out.nvr += say.nvr || 0; if (say.kamera) kamYer[ad] = (kamYer[ad] || 0) + say.kamera;
        if (say.yanpanel) { out.panel += say.yanpanel; out.panelYer = (katAd ? SM.zayifKatAd(katAd).toLocaleLowerCase('tr') + ' · ' : '') + pl.ad; }
        if (say.zil || say.zilbtn) { var z = zil[ad] = zil[ad] || { yer: ad, zil: 0, zilbtn: 0 }; z.zil += say.zil || 0; z.zilbtn += say.zilbtn || 0; }
      });
      // sembol izlenebilirliği: her zayıf akım sembolü hangi abone / alt pano / kat ve sisteme ait (kalıcı kimliklerle)
      Object.keys(zs.sembol || {}).forEach(function (sid) { var bh = bolgeHedef[zs.sembol[sid].b]; if (bh) out.sembol[sid] = Object.assign({ sistem: zs.sembol[sid].sis, tur: zs.sembol[sid].t }, bh); });
      // kutu kontrolü: iletişim prizi var ama daire zayıf akım panosu / kutu yok
      var ilet = (toplam.data || 0) + (toplam.tel || 0) + (toplam.tv || 0) + (toplam.fo || 0), kutu = (toplam.zpano || 0) + (toplam.ktk || 0) + (toplam.btk || 0);
      if (ilet && !kutu) out.uyari.push({ seviye: 'UYARI', yer: pl.ad, cihaz: 'Daire zayıf akım panosu', plan: 0, not: ilet + ' iletişim prizi var, bağlanacağı zayıf akım panosu planda yok' });
      if ((toplam.zpano || 0) > Math.max(1, zs.bolgeler.length)) out.uyari.push({ seviye: 'UYARI', yer: pl.ad, cihaz: 'Daire zayıf akım panosu', plan: toplam.zpano, not: 'bir dairede tek zayıf akım panosu beklenir' });
    });
    // tekrarlı kat kopyaları şablon dairenin planını kullanır (aynı tip daire): sayımlar ve kat kat yangın cihazları çoğaltılır
    var abs = S.P.aboneler || [], uidIx = {}; abs.forEach(function (a, i) { if (a.uid) uidIx[a.uid] = i; });
    abs.forEach(function (a, ci) {
      if (!a.kopya || uidIx[a.kopya.k] == null) return; var ti = uidIx[a.kopya.k], ta = abs[ti], tad = (S.R && S.R.icmal && S.R.icmal[ti] && S.R.icmal[ti].ad) || ta.ad, cad = (S.R && S.R.icmal && S.R.icmal[ci] && S.R.icmal[ci].ad) || a.ad;
      if (out.daire[ta.uid]) out.daire[a.uid] = Object.assign({}, out.daire[ta.uid]);
      Object.keys(out.alt).forEach(function (k) { var p2 = k.split('/'); if (p2[0] !== ta.uid) return; var j = (ta.altPanolar || []).map(function (x) { return x.uid; }).indexOf(p2[1]), alC = (a.altPanolar || [])[j]; if (alC) out.alt[a.uid + '/' + alC.uid] = Object.assign({}, out.alt[k]); });
      out.yangin.filter(function (r) { return r.yer === tad && !r.kopya; }).forEach(function (r) { var d = SM.zayifKatNo(a.kat) - SM.zayifKatNo(ta.kat); out.yangin.push(Object.assign({}, r, { yer: cad, no: r.no == null ? null : r.no + d, kat: r.no == null ? a.kat : (r.no + d === 0 ? 'Zemin' : (r.no + d) + '. Kat'), kopya: true })); });
      if (zil[tad]) zil[cad] = { yer: cad, zil: zil[tad].zil, zilbtn: zil[tad].zilbtn };
      if (kamYer[tad]) out.kamera += kamYer[tad];
    });
    out.zil = Object.keys(zil).map(function (k) { return zil[k]; });
    return out.planlar.length || out.ortak.length ? out : null;
  }
  // ---------------- otomatik aydınlatma: odalar (duvarlardan) → aydınlatma hesap tablosu → plana armatür
  // konut mahalleri için aydınlık düzeyi: standart değil (TS EN 12464-1 konutları kapsamaz), düzenlenebilir varsayım
  var AYD_KONUT = H.KURAL.tablo('aydinlatma.E.konut');   // kurallar.js: mutfak MEGEP, diğerleri uygulama değeri
  function tpAydE(ad) { var t = String(ad || '').toLocaleLowerCase('tr'), e = null, kay = ''; AYD_KONUT.forEach(function (q) { if (e == null && t.indexOf(q[0]) >= 0) { e = q[1]; kay = q[2] || 'konut varsayımı (kaynak yok, düzenleyin)'; } }); if (e == null) { e = H.aydE(ad); if (e != null) kay = 'TS EN 12464-1 tipik'; } return { E: e, kay: kay }; }
  function tpIslak(ad) { return /banyo|duş|wc|tuvalet|lavabo|çamaşır|islak|ıslak/i.test(String(ad || '').toLocaleLowerCase('tr')); }
  function tpAydAyar(pl) { var a = pl.ayd || {}; return { arm: a.arm || 'LED downlight (18 W)', armIslak: a.armIslak || 'LED etanj 120 cm (36 W)', eta: a.eta || '0,5', d: a.d || '', kat: a.kat || '', katIslak: a.katIslak || '', yans: a.yans || '' }; }
  function tpOdalar(pl) { var Mi = tpMimari(pl); return Mi ? window.TuelsanKat.odalar(Mi) : []; }
  function tpOdaAd(pl, o) { return (tpBolge(pl).length > 1 && o.kat ? o.kat + ' · ' : '') + o.isim; }
  function tpAydSatir(pl, o) { var k = 'plan:' + pl.id + ':' + o.anahtar; return (S.P.aydinlatma || []).filter(function (m) { return m.kaynak === k; })[0] || null; }
  // plandan gelen satırların a, b ve H'si odayla eşitlenir (oda ölçüsü değişince sonuç güncellenir); E, armatür, η kullanıcınındır
  function tpAydSenkron() {
    var L = S.P && S.P.aydinlatma; if (!L || !L.length || !S.P.tplan) return;
    var f = function (v) { return (Math.round(v * 100) / 100).toFixed(2).replace('.', ','); };
    L.forEach(function (m) {
      var k = /^plan:([^:]+):(.+)$/.exec(m.kaynak || ''); if (!k) return;
      var pl = (S.P.tplan.planlar || []).filter(function (q) { return q.id === k[1]; })[0], O = pl ? tpOdalar(pl) : [], o = O.filter(function (q) { return q.anahtar === k[2]; })[0];
      // v148: oda adları artık gizli yazı katmanından da okunuyor; eskiden "Mahal n" adıyla bağlanmış satır yeni adına taşınır
      if (!o && /(^|\|)Mahal \d+$/.test(k[2])) { o = O.filter(function (q) { return q.anahtarYazisiz === k[2]; })[0]; if (o) { m.kaynak = 'plan:' + k[1] + ':' + o.anahtar; if (/(^|· )Mahal \d+$/.test(m.mahal || '')) m.mahal = tpOdaAd(pl, o); } }
      if (!o) { m.kayip = '1'; return; }
      delete m.kayip; m.a = f(o.a); m.b = f(o.b); m.H = String(pl.H || '2,8');
    });
  }
  function tpAydAktar(pl) {
    var O = tpOdalar(pl), ay = tpAydAyar(pl), L = S.P.aydinlatma = S.P.aydinlatma || [], yeni = 0, gun = 0;
    O.forEach(function (o) {
      if (o.A < 1.5) return;
      var m = tpAydSatir(pl, o), arm = tpArmSec(pl, o), ar = ARMATUR.filter(function (q) { return q[0] === arm; })[0];
      if (!m) {
        var e = tpAydE(o.isim);
        var kid = tpIslak(o.isim) ? ay.katIslak : ay.kat, ka = kid ? aydKatalog().filter(function (q) { return q.id === kid; })[0] : null;
        if (ka) { ar = null; arm = ka.ad; }   // katalog armatürü: η tablodan, Φ ve W katalogdan
        m = { mahal: tpOdaAd(pl, o), a: '', b: '', H: '', h: '', E: e.E != null ? String(e.E) : '', tip: arm, phi: ar ? String(ar[1]) : '', W: ar ? String(ar[2]) : '', eta: ka ? '' : ay.eta, d: ay.d, arm: ka ? ka.id : undefined, yans: ka && ay.yans ? ay.yans : undefined, kaynak: 'plan:' + pl.id + ':' + o.anahtar, eKay: e.kay };
        L.push(m); yeni++;
      } else gun++;
    });
    tpAydSenkron();
    return { yeni: yeni, gun: gun };
  }
  // hesaplanan armatürleri odaya yerleştir: önceki otomatik armatürler (q.oto = 'ayd') silinir, yenileri ızgara düzeninde; linyeye kendiliğinden girer
  function tpAydYerlestir(pl) {
    var K = window.TuelsanKat, Mi = tpMimari(pl); if (!Mi) return 0;
    var O = tpOdalar(pl), ay = S.R && S.R.aydin, top = 0;
    pl.semboller = pl.semboller.filter(function (q) { return q.oto !== 'ayd'; });
    O.forEach(function (o) {
      var m = tpAydSatir(pl, o); if (!m || !ay) return;
      var r = ay.satirlar.filter(function (q) { return q.i === S.P.aydinlatma.indexOf(m); })[0]; if (!r || !(r.n > 0)) return;
      var y = tpYerles(Mi, o, r), t = tpIslak(o.isim) ? 'etanjL' : tpArmTur(r.tip || m.tip);
      y.p.forEach(function (p) { var q = { t: t, x: p[0], y: p[1], oto: 'ayd', oda: o.anahtar, W: r.W || undefined }; q.l = tpLinyeSec(pl, t); pl.semboller.push(q); top++; });
    });
    return top;
  }
  // v227: armatür seçilmemişse işyeri mahallerinde uygun tür (büro, mağaza: 60x60 panel; otopark, depo, teknik hacim: etanj)
  function tpIsyeri(ad) { var a = String(ad || '').toLocaleLowerCase('tr'); return /ofis|büro|toplantı|yönetim|derslik|sınıf|mağaza|dükkan|market|satış alan|muayene|resepsiyon/.test(a) ? 'panel' : /otopark|garaj|kazan|jeneratör|depo|teknik|atölye/.test(a) ? 'etanj' : ''; }
  function tpYerles(Mi, o, r) { return window.TuelsanKat.odaYerlesim(Mi, o, r.n, (r.shr || H.KURAL.tablo('aydinlatma.shr')) * (r.h > 0 ? r.h : 2.3), !!tpIsyeri(o.isim) && r.n > 2); }
  function tpArmSec(pl, o) { var ay = tpAydAyar(pl), a = String(o.isim || '').toLocaleLowerCase('tr'); if (tpIslak(a)) return ay.armIslak; if (!(pl.ayd || {}).arm) { var iy = tpIsyeri(a); if (iy === 'panel') return 'LED panel 60x60 (40 W)'; if (iy) return 'LED etanj 120 cm (36 W)'; } return ay.arm; }
  function tpArmTur(t) { t = String(t || '').toLocaleLowerCase('tr'); return /etanj/.test(t) ? 'etanjL' : /panel|kare|600.?x?.?600/.test(t) ? 'ledpanel' : /lineer|floresan|fluoresan/.test(t) && !/yuvarlak/.test(t) ? 'lineer' : 'lamba'; }   // v227
  function tpAydHtml(pl) {
    var Mi = tpMimari(pl); if (!Mi) return '';
    var O = tpOdalar(pl), ay = tpAydAyar(pl), i0 = tpVeri().aktif, R = S.R && S.R.aydin;
    var opt = function (vars) { return [['', 'Varsayılan: ' + vars]].concat(ARMATUR.map(function (q) { return [q[0], q[0] + ' · ' + sayi(q[1]) + ' lm']; })); };
    var h = '<section class="panel" style="margin-top:16px" id="tpAyd"><div class="row" style="align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0;flex:1">Odalar ve aydınlatma</h3>' +
      '<button class="btn sm pri" data-act="tpAydAktar" type="button" title="Odaları aydınlatma hesap tablosuna ekler; bağlı satırların ölçüleri plandan güncellenir">Aydınlatma hesabına aktar</button>' +
      '<button class="btn sm" data-act="tpAydYerlestir" type="button" title="Hesaplanan armatür adedini her odaya düzenli yerleştirir (önce eklenmiş otomatik armatürler silinir)">Armatürleri plana yerleştir</button></div>' +
      '<div class="fields" style="margin-top:10px">' + alan('Armatür (kuru mahal)', 'tplan.planlar.' + i0 + '.ayd.arm', { secenek: opt('LED downlight (18 W)') }) + alan('Armatür (ıslak hacim)', 'tplan.planlar.' + i0 + '.ayd.armIslak', { secenek: opt('LED etanj 120 cm (36 W)') }) +
      alan('Katalog armatürü, kuru (UF tablolu)', 'tplan.planlar.' + i0 + '.ayd.kat', { secenek: [['', '— (yukarıdaki armatür, η elle)']].concat(aydKatalog().map(function (q) { return [q.id, q.ad]; })), not: 'Seçilirse η oda indeksine göre üretici tablosundan' }) +
      alan('Katalog armatürü, ıslak (UF tablolu)', 'tplan.planlar.' + i0 + '.ayd.katIslak', { secenek: [['', '— (yukarıdaki armatür, η elle)']].concat(aydKatalog().map(function (q) { return [q.id, q.ad]; })) }) +
      alan('Yansıma t/d/z', 'tplan.planlar.' + i0 + '.ayd.yans', { secenek: [['', H.KURAL.tablo('aydinlatma.yansima').replace(/\./g, ',') + ' (varsayılan)'], ['0.5/0.3/0.2', '0,5/0,3/0,2 (koyu duvar)'], ['0/0/0', '0/0/0 (yansımasız)']] }) +
      alan('Kullanım faktörü η (katalog seçilmezse)', 'tplan.planlar.' + i0 + '.ayd.eta', { num: 1, ph: '0,5', not: 'elle: üretici tablosundan, k ve yansıma katsayılarına göre okuyun' }) + alan('Bakım faktörü d', 'tplan.planlar.' + i0 + '.ayd.d', { num: 1, ph: '1,25' }) + '</div>';
    if (!O.length) return h + '<p class="note" style="margin:8px 0 0">Kapalı oda bulunamadı. Mimari analizde "Duvarları tanı" ve "Kapı / pencere boşlukları" açık olmalı; duvarlar tek çizgiyse oda sınırı çıkarılamaz.</p></section>';
    h += '<div class="scroll" style="margin-top:10px"><table><thead><tr><th>Oda</th><th class="n">Alan (m²)</th><th class="n">a × b (m)</th><th class="n">E (lux)</th><th>Armatür</th><th class="n">Φ (lm)</th><th class="n">k</th><th class="n">Adet</th><th class="n">Yerleşim</th><th class="n">Güç (W)</th><th class="n" title="EİTY md. 52: aydınlatma hesabı yapılmayan küçük yapı birimlerinde en az 12 W/m² alınır">12 W/m²</th><th>Durum</th></tr></thead><tbody>';
    var topA = 0, topP = 0, bekW = 0;
    O.forEach(function (o) {
      var m = tpAydSatir(pl, o), r = m && R ? R.satirlar.filter(function (q) { return q.i === S.P.aydinlatma.indexOf(m); })[0] : null, e = tpAydE(o.isim);
      var yer = r && r.n ? tpYerles(Mi, o, r) : null; if (yer) bekW += yer.p.length * (r.W || 0); topA += o.A; if (r && r.P) topP += r.P;
      var adK = !o.ad || ((pl.temiz || {}).odaAd || []).some(function (q) { return q.x === o.ic[0] && q.y === o.ic[1]; });   // v150: adsız (ya da adını sizin verdiğiniz) oda: ad yazılabilir
      h += '<tr><td>' + (adK ? '<input class="tp-odaad" style="width:9em" data-tpodaad="' + O.indexOf(o) + '" value="' + esc(o.ad || '') + '" placeholder="' + esc(o.isim) + ': ad yazın" aria-label="Oda adı">' : '<b>' + esc(tpOdaAd(pl, o)) + '</b>') + (o.dikdortgen ? '' : ' <span class="note" title="Dikdörtgen değil: a × b aynı alan ve çevreli eşdeğer dikdörtgen">≈</span>') + '</td><td class="n">' + sayi(o.A, 2) + '</td><td class="n">' + sayi(o.a, 2) + ' × ' + sayi(o.b, 2) + '</td>' +
        '<td class="n">' + (r && r.E ? sayi(r.E) : e.E != null ? sayi(e.E) : '—') + (m && m.eKay ? '<span class="note" title="' + esc(m.eKay) + '"> *</span>' : '') + '</td><td>' + esc(m ? m.tip : tpArmSec(pl, o)) + '</td><td class="n">' + (r && r.phi ? sayi(r.phi) : '—') + '</td><td class="n">' + (r && r.k != null ? sayi(r.k, 2) : '—') + '</td>' +
        '<td class="n"><b>' + (r && r.n != null ? r.n : '—') + '</b></td><td class="n"' + (yer && yer.artis ? ' title="Aralık sınırı ve dolu sıra için ' + yer.artis + ' armatür eklendi"' : '') + '>' + (yer ? yer.nx + ' × ' + yer.ny + (yer.artis ? ' (+' + yer.artis + ')' : '') : '—') + '</td><td class="n">' + (r && r.P ? sayi(r.P) : '—') + '</td><td class="n">' + sayi(12 * o.A) + '</td>' +
        '<td>' + (m ? (r && r.tamam ? '<span class="chip ok">hesapta</span>' : '<span class="chip warn">eksik: ' + esc(r ? r.eksik.join(', ') : '') + '</span>') : '<span class="note">aktarılmadı</span>') + '</td></tr>';
    });
    h += '<tr class="ayd-top"><td><b>TOPLAM</b></td><td class="n"><b>' + sayi(topA, 1) + '</b></td><td colspan="7"></td><td class="n"><b>' + (topP ? sayi(topP) : '—') + '</b></td><td class="n">' + sayi(12 * topA) + '</td><td></td></tr></tbody></table></div>' +
      '<p class="note" style="margin:8px 0 0"><b>Yöntem:</b> lümen yöntemi, n = d·E·A / (Φ·η), k = a·b / [h·(a + b)], h = H − 0,5 (Hesaplar sekmesindeki aydınlatma hesabı tablosu; satırlar orada düzenlenir). Oda alanı duvar yüzleri arasından, kapı ve pencere boşlukları kapatılarak ölçülür. ' +
      '<b>Varsayımlar:</b> η ve armatür ışık akısı tipik değerdir, üretici kataloğuyla düzeltin. * işaretli E değerleri konut için varsayımdır (TS EN 12464-1 konutları kapsamaz; Elektrik İç Tesisleri Proje Hazırlama Yönetmeliği md. 10 konutta aydınlatma hesabını isteğe bağlı tutar). ' +
      '12 W/m² sütunu yalnızca karşılaştırmadır: Elektrik İç Tesisleri Yönetmeliği md. 52, aydınlatma hesabı yapılmayan küçük yapı birimlerinde en az 12 W/m² alınmasını öngörür.</p></section>';
    // aydınlatma linyesi ve yük: plana yerleştirilen otomatik armatürlerin gücü hesap tablosuyla tutarlı mı
    var oto = pl.semboller.filter(function (q) { return q.oto === 'ayd'; }), otoW = oto.reduce(function (a, q) { return a + (+q.W > 0 ? +q.W : (+pl.isikW || 100)); }, 0);
    if (oto.length && bekW && Math.abs(otoW - bekW) > 1) h = h.replace(/<\/section>$/, '<div class="banner warn" style="margin-top:8px">Plandaki otomatik armatürlerin gücü ' + sayi(otoW) + ' W, aydınlatma hesabına göre yerleşim (aralık sınırı için eklenenler dahil) ' + sayi(bekW) + ' W: hesap değiştikten sonra "Armatürleri plana yerleştir" yeniden çalıştırılmalı (linye güçleri plandaki armatürlerden gelir).</div></section>');
    else if (oto.length) h = h.replace(/<\/section>$/, '<p class="note" style="margin:6px 0 0">Plandaki ' + oto.length + ' otomatik armatür (' + sayi(otoW) + ' W) aydınlatma linyelerine dağıtıldı; linye güçleri ve sorti sayıları yükleme tablosuna bu armatürlerden aktarılır.</p></section>');
    return h;
  }
  function tpZayifYenile() { if (!S.R) return; try { V.kimlikVer(S.P); S.R.planZayif = tpZayifOzet(); } catch (e) { console.error(e); S.R.planZayif = null; } }
  function tpLinyeler(pl) { return window.TuelsanKat.linyeler(pl, {}, tpMimari(pl)); }
  function tpYaslaAcik(pl) { return pl.yasla !== 'Hayır'; }
  function tpYasla(pl, q) { var Mi = tpMimari(pl); if (!Mi || !tpYaslaAcik(pl)) return false; return window.TuelsanKat.yasla(Mi, q, (parseFloat(String(pl.ofs || '').replace(',', '.')) || 0) / 100, 0.9); }
  // panonun yeri: önizleme, tıklama ve sürükleme aynı kuralı kullanır. "Duvara yasla: Evet" ise hep duvara; değilse duvar çizgisine 25 cm'den yakınken o çizgiye, uzakta serbest. Alt: tam imlecin yeri
  function tpPanoYer(pl, q, serbest) { if (cadPanoYasla(pl)) return tpYasla(pl, q); var Mi = tpMimari(pl); return !serbest && Mi && tpYaslaAcik(pl) ? window.TuelsanKat.panoOturt(Mi, q, 0.25) : false; }
  // v229: DWG önce DXF metnine çevrilir (dwg/acad-ts.min.js, MIT; ilk DWG'de çözülür), sonra bilinen okuyucu çalışır. Dosya tarayıcıdan çıkmaz.
  function dwgCoz(buf, fn) {
    var u = buf instanceof Uint8Array ? buf : new Uint8Array(buf); if (!window.TuelsanPlan.dwgMi(u)) { fn(buf); return; } toast('DWG okunuyor, büyük dosyada birkaç saniye sürebilir');
    setTimeout(function () { var v; try {
      if (!window.BEYDWG) (0, eval)(new TextDecoder().decode(b64Bayt(document.getElementById('dwgKaynak').textContent.trim())));
      v = dwgDxf(window.BEYDWG, u);
    } catch (e) { console.error(e); toast(window.TuelsanPlan.hataMetni(new Error('dwg'))); return; } fn(v); }, 60);
  }
  function dwgDxf(B, u) { var p = [], d = B.DwgReader.readFromStream(u.buffer.slice(u.byteOffset, u.byteOffset + u.length), function () { }); B.DxfWriter.writeToStream({ write: function (s) { p.push(s); } }, d, false, undefined, function () { }); return new TextEncoder().encode(p.join('').replace(/(\$ACADVER\s*\r?\n\s*1\s*\r?\n\s*)AC10(09|1[0-9])/, '$1AC1021')); }   // metin UTF-8: eski sürüm kodu Türkçe harfi bozardı
  function tpDxfOku(dosya) {
    if (pdfPlanMi(dosya.name)) { pdfPlanOku(dosya); return; }
    var r = new FileReader();
    r.onload = function () { dwgCoz(r.result, function (veri) {
      try {
        var g = window.TuelsanPlan.oku(veri, { geometri: true });
        if (!g.cizgiler.length) { toast('DXF\'te çizgi bulunamadı'); return; }
        var CS = window.TuelsanCizimSembol, ta = CS.tara(g, S.M.tpBlokEsle), var_ = ta.bloklar.some(function (b) { return b.tur; });
        TPV.yeni = { g: g, ad: dosya.name.replace(/\.(dxf|dwg)$/i, ''), birim: '', sem: { acik: var_, ta: ta, esle: ta.esle, mod: ta.daireKatman ? 'sinir' : 'tek', daireKatman: ta.daireKatman || Object.keys(ta.polyK)[0] || '', hedef: '', etiket: true, yaricap: '1', aktar: true, anahtar: true, telTv: true, banyo: true, giris: true } };
        tpYeniHazirla(); render();
      } catch (e) { console.error(e); toast(window.TuelsanPlan.hataMetni(e)); }
    }); };
    r.readAsArrayBuffer(dosya);
  }
  // v199: sembolü alınacak bloklar çıkarılmış mimari (TPV.yeni.M) ve daire/sembol çözümü (TPV.yeni.co)
  function tpYeniHazirla() {
    var Y = TPV.yeni, CS = window.TuelsanCizimSembol, m = Y.sem; if (Y.pdf) { pdfHazirla(Y); return; }
    Y.g2 = m.acik ? CS.ayikla(Y.g, m.esle, m.mod === 'sinir' ? m.daireKatman : '') : Y.g;
    if (!Y.g2.cizgiler.length) Y.g2 = Y.g;
    Y.M = window.TuelsanKat.mimariHazirla(Y.g2, Y.birim || undefined);
    Y.M.katmanlar.forEach(function (k) { if (m.acik && /linye|kablo|sorti|tesisat|elektrik/i.test(k.ad)) k.gizli = true; if (Y.katSec && k.ad in Y.katSec) k.gizli = !Y.katSec[k.ad]; });
    tpYeniCoz();
  }
  function tpYeniCoz() {
    var Y = TPV.yeni, m = Y.sem; Y.co = !m.acik ? null : window.TuelsanCizimSembol.coz(Y.g, { tekle: !!m.tekle, esle: m.esle, mod: m.mod, daireKatman: m.daireKatman, etiket: m.etiket, f: Y.M.f, yaricap: Math.max(0.2, parseFloat(String(m.yaricap).replace(',', '.')) || 1), adlar: (S.P.aboneler || []).map(function (a) { return a.ad; }) });
  }
  function tpYeniKatOku() { var Y = TPV.yeni; Y.katSec = Y.katSec || {}; main.querySelectorAll('[data-tpk]').forEach(function (c) { Y.katSec[c.dataset.tpk] = c.checked; }); }
  function tpYeniOzet() {
    var Y = TPV.yeni, CS = window.TuelsanCizimSembol, m = Y.sem, abs = S.P.aboneler || []; if (!Y.co) return '';
    var gr = Y.co.gruplar; if (!gr.length || !gr.some(function (x) { return x.sem.length; })) return '<p class="note">Alınacak sembol yok: yukarıdan blok türlerini seçin.</p>';
    var h = gr.map(function (x) {
      var ad = m.mod === 'sinir' ? x.ad : m.hedef === 'yeni' ? Y.ad : (abs[+m.hedef || 0] || {}).ad || Y.ad, var_ = m.mod === 'sinir' ? abs.some(function (a) { return trEsit(a.ad, x.ad); }) : m.hedef !== 'yeni' && abs.length > 0;
      var say = Object.keys(x.sayim).map(function (t) { return x.sayim[t] + ' ' + CS.AD[t].toLocaleLowerCase('tr'); }).join(' · ');
      var et = x.etiket.liste;
      return '<div class="olay"><div class="row" style="flex-wrap:wrap"><b>' + esc(ad) + '</b><span class="note">' + (var_ ? (m.aktar && x.pano ? 'yükleme tablosu yenilenir' : 'mevcut abone') : 'yeni abone') + '</span>' +
        (x.pano ? '' : '<span class="chip warn">pano yok: plan eklenir, tabloya aktarılmaz</span>') + (x.panoFazla ? '<span class="chip warn">' + (x.panoFazla + 1) + ' pano var, ilki alınır</span>' : '') + (x.adsiz ? '<span class="chip warn">sınırın içinde abone adı yok</span>' : '') + '</div>' +
        '<div class="note">' + esc(say) + '</div>' +
        (Object.keys(x.kopya || {}).length ? '<div class="note" style="margin-top:4px"><span class="chip warn">üst üste: ' + esc(Object.keys(x.kopya).map(function (t) { return x.kopya[t] + ' ' + CS.AD[t].toLocaleLowerCase('tr'); }).join(', ')) + '</span> ' + (m.tekle ? 'bir kez alınıyor' : 'aynı yere iki kez konmuş; ikisi de sayılıyor') + '</div>' : '') +
        (et.length ? '<div class="note" style="margin-top:4px">Yazıdan cihaz olanlar: ' + et.map(function (e) { return '<b>' + esc(e.s) + '</b> → ' + esc(CS.AD[e.t]) + (e.supheli ? ' <span class="chip warn">iki prize de yakın, kontrol edin</span>' : ''); }).join(' · ') + '</div>' : '') +
        (x.etiket.bos.length ? '<div class="note" style="margin-top:4px"><span class="chip warn">yanında priz bulunamayan yazı: ' + esc(x.etiket.bos.join(', ')) + '</span></div>' : '') + '</div>';
    }).join('');
    if (Y.co.kopya) h += '<label class="chk"><input type="checkbox" data-ts="tekle"' + (m.tekle ? ' checked' : '') + '> Üst üste binen sembolleri bir kez al</label>';
    if (Y.co.disarida) h += '<p class="note"><span class="chip warn">' + Y.co.disarida + ' sembol daire sınırlarının dışında: alınmaz</span></p>';
    return h;
  }
  function tpYeniSemHtml() {
    var Y = TPV.yeni, CS = window.TuelsanCizimSembol, m = Y.sem, B = m.ta.bloklar, abs = S.P.aboneler || [];
    if (!B.length) return '<p class="note" style="margin:10px 0 0">Bu çizimde sembol bloğu yok. Sembolleriniz çizgi hâlindeyse AutoCAD\'de <b>BSEARCH</b> ile bloğa çevirip yeniden yükleyin; ya da planı ekleyip sembolleri burada yerleştirin.</p>';
    var sec = function (k, ops, v) { return '<select data-ts="' + esc(k) + '">' + ops.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
    var h = '<div id="tpYeniSem" style="margin-top:12px"><label class="chk"><input type="checkbox" data-ts="acik"' + (m.acik ? ' checked' : '') + '> <b>Çizimdeki sembolleri al ve linyeleri çek</b></label>';
    if (!m.acik) return h + '</div>';
    var bil = B.filter(function (b) { return b.bilinmiyor; }).length, poly = Object.keys(m.ta.polyK);
    h += '<p class="note" style="margin:6px 0">Seçtiğiniz türler hatırlanır.' + (bil ? ' <span class="chip warn">' + bil + ' bloğun türü tanınamadı</span>' : '') + '</p>' +
      '<div class="scroll" style="max-height:320px;overflow-y:auto"><table class="pl"><thead><tr><th>Blok adı</th><th class="n">Adet</th><th>Tür</th></tr></thead><tbody>' +
      B.slice().sort(function (a, b) { var sr = function (q) { return q.bilinmiyor ? 2 : q.tur ? 1 : 0; }; return sr(b) - sr(a) || b.n - a.n; }).map(function (b) { return '<tr' + (b.bilinmiyor ? ' class="mevcut-satir"' : '') + '><td><b>' + esc(b.ad) + '</b><br><span class="note">' + esc(b.katman.join(', ')) + '</span></td><td class="n">' + b.n + '</td><td>' + sec('esle:' + b.ad, CS.TURLER, m.esle[b.ad]) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="fields" style="margin-top:10px">' + alanHam('Daireler', sec('mod', [['tek', 'Çizim tek daire / pano']].concat(poly.length ? [['sinir', 'Daire sınırlarına göre (kapalı çizgi)']] : []), m.mod)) +
      (m.mod === 'sinir' ? alanHam('Daire sınırı katmanı', sec('daireKatman', poly.map(function (k) { return [k, k + ' (' + m.ta.polyK[k] + ')']; }), m.daireKatman)) : alanHam('Abone', sec('hedef', abs.map(function (a, i) { return [String(i), a.ad || 'Abone ' + (i + 1)]; }).concat([['yeni', '+ Yeni abone (dosya adıyla)']]), m.hedef === '' ? String(Math.min(abs.length - 1, S.abSec || 0)) : m.hedef))) +
      (m.etiket ? alanHam('Yazı arama uzaklığı (m)', '<input data-ts="yaricap" class="num" inputmode="decimal" value="' + esc(m.yaricap) + '">') : '') + '</div>' +
      '<div style="margin-top:10px"><label class="chk"><input type="checkbox" data-ts="etiket"' + (m.etiket ? ' checked' : '') + '> Prizin yanındaki yazıdan cihazı tanı: <b>F</b> fırın, <b>BM</b> bulaşık, <b>ÇM</b> çamaşır, <b>KM</b> kurutma</label></div>' +
      '<div style="margin-top:4px"><label class="chk"><input type="checkbox" data-ts="anahtar"' + (m.anahtar ? ' checked' : '') + '> Anahtarları kurala göre yerleştir: odanın içinde, kapının açıldığı tarafın tersinde; banyo ve tuvalette dışarıda (eksik olan eklenir). Avizeye komütatör, hole vaviyen</label></div>' +
      '<div style="margin-top:4px"><label class="chk"><input type="checkbox" data-ts="telTv"' + (m.telTv ? ' checked' : '') + '> TV ve telefon prizi olmayan odalara ekle</label></div>' +
      '<div style="margin-top:4px"><label class="chk"><input type="checkbox" data-ts="banyo"' + (m.banyo ? ' checked' : '') + '> Lambası olmayan banyo, WC ve lavaboya lamba koy</label></div>' +
      '<div style="margin-top:4px">' + alanHam('Giriş' + (m.mod === 'sinir' ? ' (her dairede)' : ''), sec('giris', [['tam', 'Giriş bölümü: TEDAŞ, ana pano, topraklama, KTK, kolon hattı, zil'], ['ok', 'Yalnız giriş oku: sayaç panosundan besleniyor'], ['yok', 'Çizme']], m.giris === true ? 'tam' : m.giris || 'yok')) + '</div>' +
      '<div style="margin-top:4px">' + alanHam('Linyeleme', sec('linyeleme', [['oto', 'Otomatik: linyeler hemen çekilir'], ['elle', 'Ben linyeleyeceğim: semboller linyesiz gelir']], m.linyeleme || 'oto')) + '</div>' +
      (m.linyeleme === 'elle' ? '<p class="note" style="margin:4px 0 0">Yükleme tablosu, siz linyeledikçe dolar.</p>' : '<div style="margin-top:4px"><label class="chk"><input type="checkbox" data-ts="aktar"' + (m.aktar ? ' checked' : '') + '> Yükleme tablosunu da doldur (icmal kendiliğinden yenilenir)</label></div>') +
      '<p class="note" style="margin:10px 0 4px"><b>Önizleme</b></p><div id="tpYeniOzet" class="stack" style="gap:8px">' + tpYeniOzet() + '</div></div>';
    return h;
  }
  function tpYeniSecim(t) {   // [data-ts] alanları
    var Y = TPV.yeni; if (!Y) return; var m = Y.sem, k = t.dataset.ts, v = t.type === 'checkbox' ? t.checked : t.value;
    if (/^esle:/.test(k)) { var ad = k.slice(5); m.esle[ad] = v; m.ta.bloklar.forEach(function (b) { if (b.ad === ad) { b.tur = v; b.bilinmiyor = false; } }); } else m[k] = v;
    tpYeniKatOku();
    if (/^(yaricap|aktar|tekle|hedef|anahtar|telTv|banyo|giris)$/.test(k)) { tpYeniCoz(); var o = $('#tpYeniOzet'); if (o) o.innerHTML = tpYeniOzet(); return; }
    tpYeniHazirla(); var kay = main.querySelector('#tpYeniSem .scroll'), st = kay ? kay.scrollTop : 0; render(); kay = main.querySelector('#tpYeniSem .scroll'); if (kay) kay.scrollTop = st;
  }
  function tpYon(pl, q) { var Mi = tpMimari(pl); if (Mi) window.TuelsanDuzen.yonDuzelt(Mi, q); }   // v200
  // v204: elle yerleştirilen ya da eski planda "Otomatik linyele" de anahtarı eksik lambayı kurala göre tamamlar (yalnız yüklemede yapılıyordu: lamba hatları odanın ortasından gidiyordu)
  function tpOtoTamam(pl) {
    var Mi = tpMimari(pl); if (!Mi || pl.stil !== 'proje' || pl.anahtarOto === false) return; if (pl.pano) tpYon(pl, pl.pano);
    var bL = window.TuelsanDuzen.banyoLamba(pl, Mi), r = window.TuelsanDuzen.anahtarTamamla(pl, Mi, true); if (r && bL.length) r.banyo = bL; V.kimlikVer(S.P); TPV.anahtarNot = r && Object.keys(r).some(function (k) { return r[k].length; }) ? r : null;
  }
  function tpOtoLinye(pl) {
    var h = tpHedef(pl), Mi = tpMimari(pl), pj = Mi && pl.stil === 'proje', n = window.TuelsanKat.otoLinye(pl, Mi, h && !h.al && h.o.cins === 'KONUT' ? { aydEnAz: 2 } : null);
    if (pj) window.TuelsanDuzen.anahtarTamamla(pl, Mi, false); if (pl.numara === 'sag') window.TuelsanKat.numaraSag(pl, Mi, true); return n;   // anahtar, beslediği lambanın linyesine
  }
  function tpNumaraSag(pl) {   // tabloya aktarılmış satırların bağı da yeni numaraya geçer
    var n = window.TuelsanKat.numaraSag(pl, tpMimari(pl)), hd = tpHedef(pl); if (n && hd && pl.linyeHat) { var ters = {}; Object.keys(pl.linyeHat).forEach(function (k) { ters[pl.linyeHat[k]] = +k; }); (hd.o.hatlar || []).forEach(function (h) { if (h.plan === pl.id && ters[h.uid] != null) h.planLinye = ters[h.uid]; }); } return n;
  }
  function tpPlanKur(M, ad, kaynak, hedef) {
    var gizli = M.katmanlar.filter(function (k) { return k.gizli; }).map(function (k) { return k.ad; });
    var Z = window.TuelsanKat.sikistir(M, true), tum = true; if (TPV.yeni && TPV.yeni.resim) Z.r = TPV.yeni.resim;
    if (Z.s.length > 700000) { Z = window.TuelsanKat.sikistir(M); tum = false; toast('Çizim çok büyük: kapalı katmanlar kaydedilmedi'); }
    var t = tpVeri(), id = 'p' + Date.now().toString(36) + (t.planlar.length || '');
    var pl = { id: id, ad: ad || ('Plan ' + (t.planlar.length + 1)), hedef: hedef, H: '', pay: '', isikW: '', olcek: '', pano: null, semboller: [], stil: 'proje', numara: 'sag', profil: tpVarsayilanProfil(), kaynak: kaynak + ' · ' + (Z.r ? 'resim altlık' : M.birim + ' · ' + Z.s.split(';').length + ' çizgi'), temiz: { mod: 'yok', gizli: tum ? gizli : [], duvar: true, aciklik: true, kat: tpKatmanKatVarsayilan(M) } };
    t.planlar.push(pl); t.aktif = t.planlar.length - 1; tpMimariKaydet(id, Z); return pl;
  }
  function tpYeniEkle() {
    var Y = TPV.yeni; if (!Y) return;
    tpYeniKatOku(); tpYeniHazirla(); var M = Y.M, m = Y.sem, CS = window.TuelsanCizimSembol, abs = S.P.aboneler = S.P.aboneler || [];
    V.kimlikVer(S.P);
    var gr = Y.co ? Y.co.gruplar.filter(function (x) { return x.sem.length || x.pano; }) : [];
    if (!gr.length) {
      var abI = Math.max(0, Math.min(abs.length - 1, S.abSec || 0));
      tpPlanKur(M, Y.ad, Y.ad, (abs[abI] || {}).uid || '');
      TPV.yeni = null; TPV.s = 0; TPV.arac = 'pano'; kaydetPlanla(); render();
      toast('Plan eklendi: önce panonun yerini işaretleyin'); return;
    }
    geriAdim();
    var hz = S.M.tpBlokEsle = S.M.tpBlokEsle || {}; m.ta.bloklar.forEach(function (b) { if (!b.bilinmiyor) hz[b.ad] = m.esle[b.ad] || ''; }); muellifKaydetPlanla();
    var ilk = null, nL = 0, nA = 0, panosuz = [], anR = { eklenen: [], tasinan: [], tahmin: [], ters: [], tur: [], telTv: [], banyo: [], kitapGiris: [], girisDuvar: [], disarida: [] };
    gr.forEach(function (x) {
      var i = -1, ad = m.mod === 'sinir' ? x.ad : Y.ad;
      if (m.mod === 'sinir') abs.forEach(function (a, k) { if (i < 0 && trEsit(a.ad, x.ad)) i = k; });
      else if (m.hedef !== 'yeni' && abs.length) i = m.hedef === '' ? Math.max(0, Math.min(abs.length - 1, S.abSec || 0)) : +m.hedef;
      if (!abs[i]) { var y = tipikDaire(ad); y.hatlar = []; abs.push(y); i = abs.length - 1; V.kimlikVer(S.P); }
      var ab = abs[i], Mx = M;
      if (x.poly && gr.length > 1) {   // her daire kendi planı: sınırın çevresindeki mimariyle
        Mx = window.TuelsanKat.mimariHazirla(CS.kirp(Y.g2, x.poly, 0.6 / M.f), M.birim);
        Mx.katmanlar.forEach(function (k) { var o = M.katmanlar.filter(function (q) { return q.ad === k.ad; })[0]; if (o) k.gizli = o.gizli; });
      }
      var pl = tpPlanKur(Mx, m.mod === 'sinir' ? x.ad : Y.ad, Y.ad, ab.uid); if (!ilk) ilk = pl;
      if (x.pano) { var p = CS.tasi(x.pano, Mx); delete p.t; tpYasla(pl, p); tpYon(pl, p); pl.pano = p; }
      if (!m.anahtar) pl.anahtarOto = false; var kD = [1e9, 1e9, -1e9, -1e9], MD = tpMimari(pl), dD = MD ? window.TuelsanKat.duvarlar(MD) : []; dD.forEach(function (d) { kD = [Math.min(kD[0], d[0], d[2]), Math.min(kD[1], d[1], d[3]), Math.max(kD[2], d[0], d[2]), Math.max(kD[3], d[1], d[3])]; });
      x.sem.forEach(function (q0) { var q = CS.tasi(q0, Mx); if (dD.length >= 4 && (q.x < kD[0] - 3 || q.y < kD[1] - 3 || q.x > kD[2] + 3 || q.y > kD[3] + 3)) { anR.disarida.push((CS.AD[q.t] || q.t).toLocaleLowerCase('tr')); return; } tpYasla(pl, q); tpYon(pl, q); if (q0.yazi) q.cizimYazi = q0.yazi; pl.semboller.push(q); });
      var Mg = tpMimari(pl), bL = m.banyo && Mg ? window.TuelsanDuzen.banyoLamba(pl, Mg) : [], rA = window.TuelsanDuzen.anahtarTamamla(pl, Mg, m.anahtar) || {}; rA.banyo = bL; if (m.telTv && Mg) rA.telTv = window.TuelsanDuzen.telTvEkle(pl, Mg); if (m.giris && m.giris !== 'yok' && Mg && pl.pano) { if (m.giris === 'ok') pl.giris = { tip: 'ok' }; else if (!window.TuelsanDuzen.girisEkle(pl, Mg)) rA.kitapGiris = ['dışarı açılan kapı ya da dış duvar bulunamadı']; else if (window.TuelsanDuzen.girisYeri(pl, Mg).kapi.kapisiz) rA.girisDuvar = ['giriş kapısı çizimde yok']; }
      Object.keys(anR).forEach(function (k) { (rA[k] || []).forEach(function (o) { anR[k].push((gr.length > 1 ? pl.ad + ' ' : '') + o); }); }); V.kimlikVer(S.P); if (m.linyeleme === 'elle') { pl.linyeleme = 'elle'; pl.semboller.forEach(function (q) { delete q.l; }); } else tpOtoLinye(pl);
      if (!pl.pano) panosuz.push(pl.ad); else if (m.aktar && m.linyeleme !== 'elle') { nL += tpAktarUygula(pl, ab); pl.otoAktar = true; nA++; } if (!m.aktar) pl.otoAktar = false;
    });
    var t = tpVeri(); t.aktif = t.planlar.indexOf(ilk);
    TPV.yeni = null; TPV.s = 0; TPV.linye = 'oto'; TPV.arac = panosuz.length ? 'pano' : 'sec'; hesapla(); kaydetPlanla(); render();
    toast((nA ? nA + ' abonenin yükleme tablosu dolduruldu (' + nL + ' linye). ' : 'Plan ve semboller eklendi. ') + (panosuz.length ? 'Pano bulunamadı (' + panosuz.join(', ') + '): yerini işaretleyip "Otomatik linyele"ye, sonra "Yükleme tablosuna aktar"a basın' : m.linyeleme === 'elle' ? 'Semboller linyesiz. "Linyele" ile tıklayarak ya da "Hat çiz" ile çizerek bağlayın' : 'Linyeleri planda kontrol edin'));
    TPV.anahtarNot = Object.keys(anR).some(function (k) { return anR[k].length; }) ? anR : null; render();
  }
  // v217: oda sınırını elle çizme ve iki odayı birleştirme (pl.temiz.odaCiz). Odalar, kapılar, anahtarlar ve hatlar yeni odalara göre hesaplanır
  function tpOdaTik(pl, w) {
    var Mi = tpMimari(pl), K = window.TuelsanKat; if (!Mi) { toast('Önce mimari ekleyin'); return; } var p = [+w[0].toFixed(3), +w[1].toFixed(3)], sinir = TPV.arac === 'odaSinir', O = K.odalar(Mi);
    var od = function (q) { return O.filter(function (o) { return window.TuelsanDuzen.odaNo(Mi, q[0], q[1], 0) === o.i; })[0]; };
    if (sinir) { var d = K.enYakinDuvar(Mi, p[0], p[1], 0.4); if (d) p = [+d.fx.toFixed(3), +d.fy.toFixed(3)]; } else if (!od(p)) { tpKomut('Bir odanın içine tıklayın'); return; }
    if (!TPV.odaA) { TPV.odaA = p; tpKomut(); tpCiz(); return; }
    var a = TPV.odaA; if (sinir ? Math.hypot(a[0] - p[0], a[1] - p[1]) < 0.2 : od(a) === od(p)) { tpKomut(sinir ? 'İki uç çok yakın: ikinci uca yeniden tıklayın' : 'Aynı oda: ikinci odanın içine tıklayın'); return; }
    geriAdim(); var T = tpTemiz(pl); T.odaCiz = (T.odaCiz || []).concat([{ t: sinir ? 'sinir' : 'bir', a: a, b: p }]); TPV.odaA = null; var n0 = O.length; tpTemizDegisti(); var n1 = tpOdalar(tpPlan()).length;
    toast(sinir ? (n1 > n0 ? 'Oda sınırı eklendi: ' + (n1 - n0) + ' yeni oda' : 'Sınır eklendi ama yeni oda oluşmadı: başka bir açıklık daha olabilir') : 'İki oda birleştirildi');
  }
  function tpArac(a) { var tk9 = TK_ARAC[a] ? tkSecim() : null; KY.yazi = ''; if (a !== 'sec') KY.son = a; var od9 = document.activeElement; if (od9 && od9.closest && od9.closest('.tp-serit') && !od9.matches(':focus-visible')) od9.blur(); if (a !== TPV.arac && (CAD.cizim || CAD.t)) { CAD.cizim = null; CAD.t = null; } if (TPV.arac === 'cad_cizim' && a !== 'cad_cizim') setTimeout(function () { var p9 = tpPlan(); if (p9 && tpAkim() !== 'zayif') linOtoOnar(p9); }, 0); pncrOtoSil(); TPV.simP = null; TPV.armP = null; TPV.pncr = false; TPV.kutu = null; cadIzSil(); TPV.odaA = null; TPV.lin = null; if (TPV.cog) TPV.cog.id = null; CAD.par = null; CAD.otoSec = null; CAD.tut = null; TPV.arac = a; TPV.sec = null; CAD.hareket = null; TPV.hayalL = null; if (tk9) tkBasla(tk9); tpCizer(a); var Ta = window.TuelsanKat.TUR[a]; if (Ta) tpAkimSec(Ta.g === 'zayif' ? 'zayif' : 'kuvvet'); main.querySelectorAll('[data-act=tpArac]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.a === a)); }); tpKomut(); if (tk9 && tkVar()) tkSecYaz(); tpCiz(); tpSecPanel(); }   // v184: araç değişince panel (serbest çizim ayarları) hemen gelir
  function tpKomut(m) {
    var k = $('#tpKomut'); if (!k) return;
    var T0 = window.TuelsanKat.TUR[TPV.arac];
    k.textContent = m || (cadAcik() ? cadKomutMetni() : '') || (TPV.arac === 'cogalt' ? (cogKaynak(tpPlan() || { semboller: [] }) ? 'Çoğalt: duvar boyunca gideceği yöne tıklayın · yeşil daireler yeni yerler · Esc: bırak' : 'Çoğalt: çoğaltılacak sembole tıklayın') : TPV.arac === 'linyele' ? 'Linyele: sembollere sırayla tıklayın, Enter ile tek linye olur · var olan linyeye eklemek için önce onun hattına tıklayın · Esc: bırak' : TPV.arac === 'olcu' ? 'Ölçü: ilk noktaya, sonra ikinci noktaya tıklayın' : TPV.arac === 'odaSinir' ? (TPV.odaA ? 'Sınırın ikinci ucuna tıklayın' : 'Oda sınırı: açık kalan yerin bir ucuna, sonra öbür ucuna tıklayın (en yakın duvara oturur)') : TPV.arac === 'odaBir' ? (TPV.odaA ? 'Birleşecek ikinci odanın içine tıklayın' : 'İki odayı birleştir: birinci odanın içine, sonra ikincisinin içine tıklayın') : TPV.arac === 'sec' ? 'Sembole tıklayıp sürükleyin · hatta tıklayınca mavi tutamaçlar çıkar · Shift + tıkla / Shift + sürükle: çoklu seçim · boş alanı sürükleyerek kaydırın · tekerlek: yakınlaştır · Delete: sil' : TPV.arac === 'pano' ? 'Daire / alt pano yerine tıklayın' : TPV.arac === 'gecis' ? 'Pano olmayan katta, linyelerin yükseldiği (indiği) yere tıklayın' : TPV.arac === 'sil' ? 'Silinecek sembole ya da güzergâh noktasına tıklayın' : TPV.arac === 'rota' ? 'Seçili linyenin (' + (+TPV.linye > 0 ? 'L' + TPV.linye : 'önce listeden linye seçin') + ') geçeceği noktalara sırayla tıklayın' : (T0 ? T0.ad : '') + ': yerleştirmek için tıklayın · Esc: seç aracına dön');
  }
  // dünya (m) ↔ ekran (px)
  function tpEk(x, y) { return [TPV.ox + x * TPV.s, TPV.oy - y * TPV.s]; }
  window.__tpSemboller = function () { var pl = tpPlan(); return pl ? JSON.parse(JSON.stringify(pl.semboller)) : []; };   // v155: otomatik testler için salt okunur kopya
  window.__tpHedefHat = function () { var pl = tpPlan(), hd = pl && tpHedef(pl); return hd && hd.o ? JSON.parse(JSON.stringify(hd.o.hatlar || [])) : null; };   // v163: otomatik testler için salt okunur kopya
  window.__tpEkr = function (x, y) { var p = tpEk(x, y), d = window.devicePixelRatio || 1; return [p[0] / d, p[1] / d]; };   // otomatik testler: plan koordinatı → tuval pikseli
  function tpDun(px, py) { return [(px - TPV.ox) / TPV.s, (TPV.oy - py) / TPV.s]; }
  // tam ekranda bilgi paneli ve yükleme tablosu kartı sağdaki dar sütunda durur (genişliği, px). Dar ekranda sütun yoktur, panel üstte ya da altta açılır
  function tpSutun() { return document.body.classList.contains('tp-tam') && window.innerWidth >= 1100 ? 280 : 0; }
  // seçilen nesne panelin altında kalıyorsa panel karşı yana geçer
  function tpPanelYer(pl) {
    var y = main.querySelector('.tp-yuzen'), cv = $('#tpTuval'); if (!y || !cv || !document.body.classList.contains('tp-tam') || TPV.surukle || CAD.surukle) return; var q = TPV.sec != null ? pl.semboller[TPV.sec] : (TPV.secler || []).length === 1 ? pl.semboller[TPV.secler[0]] : CAD.panoSec === 'ana' ? pl.pano : null; if (!q) return;
    var p = tpEk(q.x, q.y), d = window.devicePixelRatio || 1; y.classList.toggle('sol', !!tpSutun() && p[0] > cv.width - (tpSutun() + 10) * d); y.classList.toggle('alt', !tpSutun() && p[1] < cv.height / 2);
  }
  // çizim ve yerleştirme aracı açıkken seçim bilgisi kapanır, karttaki düğme gizlenir
  function tpCizer(a) { var c = a !== 'sec' && !TK_ARAC[a]; document.body.classList.toggle('tp-cizer', c); if (a !== 'sec') CAD.panoSec = null; if (c && a !== 'linyele' && a !== 'cogalt' && (window.TuelsanKat.TUR[a] || /^(pano|sil|olcu|cad_cizim|rota|gecis|odaSinir|odaBir)$/.test(a))) { TPV.secler = []; CAD.sec = []; tpSecAracYenile(); } }
  function tpSigdir(cv, Mi, pl) {
    var W = Mi ? Mi.W : 10, H = Mi ? Mi.H : 8, kn = pl && pl.giris && pl.stil === 'proje' ? 1.9 : 0;   // v203: giriş bölümü bina dışına taşar
    if (!Mi && pl && pl.semboller.length) { pl.semboller.forEach(function (q) { W = Math.max(W, q.x + 1); H = Math.max(H, q.y + 1); }); }
    var su = tpSutun() * (window.devicePixelRatio || 1), cw = cv.width, pw = Math.max(W + 2 * kn, 1), sh = (cv.height - 40) / Math.max(H + (kn ? 1 : 0), 1);
    TPV.s = Math.min((cw - 40) / pw, sh); if (su && (cw - pw * TPV.s) / 2 < su) { cw -= su; TPV.s = Math.min((cw - 40) / pw, sh); }   // tam ekranda sağdaki bilgi sütunu planın üstüne gelmez
    TPV.ox = (cw - W * TPV.s) / 2; TPV.oy = cv.height - (cv.height - H * TPV.s) / 2;
  }
  // mimari katman (v132): çizgiler, yazılar, duvar vurgusu ayrı bir tuvale çizilir ve görünüm (ölçek, kaydırma, boyut, tema, çizim) değişmedikçe
  // yeniden kullanılır: sembol eklerken, yazarken, seçerken 36.000 çizgilik planı her seferinde yeniden çizmez. Görünür alanın dışındaki çizgiler atlanır.
  var TP_KATMAN = null;
  function tpMimariKatman(g, cv, pl, Mi, Mc, koyu, dpr) {
    var duvV = !!(Mi && !TPV.once && pl.temiz && pl.temiz.mod === 'elektrik' && Mi._duvIdx);
    var yK = !TPV.once && Mc && Mc === Mi ? window.TuelsanKat.yaziKay(pl, Mi, function () { return tpLinyeler(pl); }, !!(TPV.surukle && TPV.surukle.oynadi)) : {};   // oda yazısı sembolden kaçar
    var k = [JSON.stringify(yK), cv.width, cv.height, TPV.s, TPV.ox, TPV.oy, koyu ? 1 : 0, dpr, duvV ? 1 : 0, Mc ? (Mc.yazilar || []).filter(function (y) { return window.TuelsanKat.yaziGizli(pl, y); }).length : 0].join('|');
    var K = TP_KATMAN;
    if (!K || K.k !== k || K.Mc !== Mc || K.Mi !== Mi) {
      var c = K && K.cv && K.cv.width === cv.width && K.cv.height === cv.height ? K.cv : document.createElement('canvas');
      if (c.width !== cv.width) c.width = cv.width; if (c.height !== cv.height) c.height = cv.height;
      var h = c.getContext('2d'); h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, c.width, c.height);
      // görünür dünya dikdörtgeni (pay: çizgi kalınlığı)
      var px = 4 * dpr / TPV.s, wx1 = (0 - TPV.ox) / TPV.s - px, wx2 = (c.width - TPV.ox) / TPV.s + px, wy1 = (TPV.oy - c.height) / TPV.s - px, wy2 = TPV.oy / TPV.s + px;
      var gor = function (x1, y1, x2, y2) { return !((x1 < wx1 && x2 < wx1) || (x1 > wx2 && x2 > wx2) || (y1 < wy1 && y2 < wy1) || (y1 > wy2 && y2 > wy2)); };
      var ox = TPV.ox, oy = TPV.oy, sc = TPV.s;
      tpAltlikCiz(h, Mc, koyu);
      h.lineWidth = 1 * dpr; h.strokeStyle = koyu ? '#5b6472' : '#a7adb5'; h.beginPath();
      if (Mc) { var S0 = Mc.seg; for (var i = 0; i < S0.length; i += 5) { var x1 = S0[i], y1 = S0[i + 1], x2 = S0[i + 2], y2 = S0[i + 3]; if (!gor(x1, y1, x2, y2)) continue; h.moveTo(ox + x1 * sc, oy - y1 * sc); h.lineTo(ox + x2 * sc, oy - y2 * sc); } }
      h.stroke();
      if (Mc) { h.fillStyle = koyu ? '#7d8796' : '#8a9096'; h.font = (11 * dpr) + 'px Inter, system-ui, sans-serif'; (Mc.yazilar || []).forEach(function (y, yi) { if (window.TuelsanKat.yaziGizli(pl, y)) return; var p = yK[yi] ? tpEk(yK[yi][0], yK[yi][1]) : tpEk(y.x, y.y), fs = y.h ? Math.max(7 * dpr, Math.min(16 * dpr, y.h * TPV.s * 1.1)) : 11 * dpr; if (y.h && y.h * TPV.s < 3) return; if (p[0] > c.width || p[1] + fs < 0 || p[1] - 2 * fs > c.height || p[0] + String(y.s).length * fs < 0) return; h.font = fs + 'px Inter, system-ui, sans-serif'; h.fillText(y.s, p[0], p[1]); }); }
      if (duvV) { h.strokeStyle = koyu ? '#9aa3b0' : '#5f6670'; h.lineWidth = 1.6 * dpr; h.beginPath(); Mi._duvIdx.forEach(function (q) { var x1 = Mi.seg[q * 5], y1 = Mi.seg[q * 5 + 1], x2 = Mi.seg[q * 5 + 2], y2 = Mi.seg[q * 5 + 3]; if (!gor(x1, y1, x2, y2)) return; h.moveTo(ox + x1 * sc, oy - y1 * sc); h.lineTo(ox + x2 * sc, oy - y2 * sc); }); h.stroke(); }
      K = TP_KATMAN = { k: k, Mc: Mc, Mi: Mi, cv: c };
    }
    g.drawImage(K.cv, 0, 0);
  }
  // plan düğmesindeki adı günceller; düğme yoksa false (çağıran tam çizime döner)
  function tpPlanAdYenile(i) {
    var p = (S.P.tplan && S.P.tplan.planlar || [])[i], b = main.querySelector('[data-act=tpPlanSec][data-i="' + i + '"]'); if (!p || !b) return false;
    b.textContent = (p.ad || '') + (tpAboneAd(p) ? ' · ' + tpAboneAd(p) : ''); return true;
  }
  var TP_KARE = 0;
  function tpCizKare() { if (TP_KARE || typeof requestAnimationFrame !== 'function') { if (!TP_KARE) tpCiz(); return; } TP_KARE = requestAnimationFrame(function () { TP_KARE = 0; tpCiz(); }); }
  function tpCiz() {
    var cv = $('#tpTuval'); if (!cv) return;
    var plS = tpPlan(), qS = plS && typeof TPV.sec === 'number' ? plS.semboller[TPV.sec] : null; if (qS && !tpGorunur(qS)) tpAkimSec(tpZayifMi(qS) ? 'zayif' : 'kuvvet');   // denetimden gidilen sembol hangi plandaysa o açılır
    var pl = tpPlan(), Mi = tpMimari(pl), Mc = TPV.once && pl ? tpOrijinal(pl) || Mi : Mi, dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (w < 40 || h < 40) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); TPV.s = 0; }
    if (TPV.gor) { var gr = TPV.gor; TPV.gor = null; if (pl && pl.id === gr.plan && cv.width > 1) { TPV.s = gr.s; TPV.ox = gr.ox; TPV.oy = gr.oy; } }   // geri al / yinele: aynı görünüm
    if (!TPV.s) tpSigdir(cv, Mi, pl);
    if (TPV.odak) { TPV.s = Math.max(TPV.s, 45 * dpr); TPV.ox = cv.width / 2 - TPV.odak[0] * TPV.s; TPV.oy = cv.height / 2 + TPV.odak[1] * TPV.s; TPV.odak = null; }
    var g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
    var koyu = temaSimdi() === 'dark'; g.fillStyle = koyu ? '#14181f' : '#ffffff'; g.fillRect(0, 0, cv.width, cv.height);
    if (!pl) return;
    tpMimariKatman(g, cv, pl, Mi, Mc, koyu, dpr);
    if (TPV.once) { g.fillStyle = '#d6336c'; g.font = '600 ' + (12 * dpr) + 'px Inter, system-ui, sans-serif'; g.fillText('ORİJİNAL MİMARİ (temizlenmemiş)', 12 * dpr, 20 * dpr); }
    if (TPV.anGoster && Mi) tpAnalizCiz(g, pl, dpr);
    var sz = Math.max(0.12, 16 * dpr / TPV.s), E = window.TuelsanKat.planE(pl, Mi, { sz: sz, enH: 9 * dpr / (1.38 * TPV.s), mimari: false, hizli: !!(TPV.surukle && TPV.surukle.oynadi), kablo: tpZKablo(), hatKesit: tpHatKesit(pl), girisYazi: tpGirisYazi(pl), panoAd: tpPanoAd(pl), akim: tpAkim(), soluk: 1 });
    if (TPV.hayal) { var Eh = []; if (TPV.hayal.t === 'pano') window.TuelsanKat.planE({ semboller: [], pano: TPV.hayal }, null, { sz: sz, mimari: false }).forEach(function (e) { Eh.push(e); }); else window.TuelsanKat.sembolE(Eh, TPV.hayal, sz, ['#2f6fed', 5]); Eh.forEach(function (e) { e.c = '#2f6fed'; e.hayal = true; }); E = E.concat(Eh); }
    if (TPV.hayalL) { var Ey = []; TPV.hayalL.forEach(function (q) { window.TuelsanKat.sembolE(Ey, q, sz, ['#2f6fed', 5]); }); Ey.forEach(function (e) { e.c = '#2f6fed'; e.hayal = true; }); E = E.concat(Ey); }   // Taşı / Kopyala önizlemesi
    if (TPV.yanOneri && TPV.yanOneri.plan === pl.id) { var Eo = []; TPV.yanOneri.y.forEach(function (q) { window.TuelsanKat.sembolE(Eo, q, sz, ['#c92a2a', 1]); }); Eo.forEach(function (e) { e.c = '#e8590c'; e.hayal = true; e.d = 1; }); E = E.concat(Eo); }
    // aynı renk / kalınlık / kesiklikteki ardışık çizgi, daire ve dikdörtgenler tek yolda çizilir (binlerce ayrı stroke yerine birkaç tane;
    // çizim sırası korunur, kesik çizgi deseni her alt yolda baştan başlar: görünüm aynı)
    // v239: linye boya: seçilen dışındakiler soluk
    var bNo = boyaNo(pl), bHat = {}; if (bNo != null) { ((pl.cad || {}).hatlar || []).forEach(function (h) { if (h.linye) bHat[h.id] = h.linye.no; }); E.forEach(function (e) { if (e.k === 'TP_MIMARI' || e.k === 'TP_PANO' || e.hayal) return; var n = e.cad ? bHat[e.cad] : e.ln != null ? e.ln : e.no; if (n !== bNo) e.bs = 1; }); }
    var yolA = null, yolBit = function () { if (yolA !== null) { g.stroke(); yolA = null; } };
    E.forEach(function (e) {
      var c = e.c || (e.k === 'TP_PANO' ? (koyu ? '#e6e9ee' : '#111') : '#333'); if (koyu && c === '#333333') c = '#d0d4da';
      if (e.yz && e.t === 'T' && e.h * TPV.s * 1.38 < 6 * dpr) return;   // v203: hat yazıları uzaktan bakışta gizlenir, yakınlaşınca görünür
      var lw = (e.lw ? (e.k === 'TP_LINYE' ? Math.min(2.2, Math.max(0.9, 0.03 * TPV.s / dpr)) : 2.2) : e.k === 'TP_LINYE' && !e.ince ? 1.6 : 1.1) * dpr;
      if (!e.hayal && (e.t === 'L' || e.t === 'C' || e.t === 'R')) {
        var an = c + '|' + lw + '|' + (e.d ? 1 : 0) + (e.soluk ? 's' : '') + (e.bs ? 'b' : '');
        if (yolA !== an) { yolBit(); g.globalAlpha = e.bs ? 0.13 : e.soluk ? 0.4 : 1; g.strokeStyle = c; g.fillStyle = c; g.lineWidth = lw; g.setLineDash(e.d ? [6 * dpr, 4 * dpr] : []); g.beginPath(); yolA = an; }
        if (e.t === 'L') { var a1 = tpEk(e.x1, e.y1), b1 = tpEk(e.x2, e.y2); g.moveTo(a1[0], a1[1]); g.lineTo(b1[0], b1[1]); }
        else if (e.t === 'C') { var c1 = tpEk(e.x, e.y), r1 = Math.abs(e.r * TPV.s); g.moveTo(c1[0] + r1, c1[1]); g.arc(c1[0], c1[1], r1, 0, 2 * Math.PI); }
        else { var q1 = tpEk(e.x, e.y + e.h); g.rect(q1[0], q1[1], e.w * TPV.s, e.h * TPV.s); }
        return;
      }
      yolBit();
      g.globalAlpha = e.hayal ? 0.6 : e.bs ? 0.13 : e.soluk ? 0.4 : 1;
      g.strokeStyle = c; g.fillStyle = c; g.lineWidth = lw; g.setLineDash(e.d ? [6 * dpr, 4 * dpr] : []);
      if (e.t === 'L') { var a2 = tpEk(e.x1, e.y1), b2 = tpEk(e.x2, e.y2); g.beginPath(); g.moveTo(a2[0], a2[1]); g.lineTo(b2[0], b2[1]); g.stroke(); }
      else if (e.t === 'C') { var c2 = tpEk(e.x, e.y); g.beginPath(); g.arc(c2[0], c2[1], Math.abs(e.r * TPV.s), 0, 2 * Math.PI); g.stroke(); }
      else if (e.t === 'R') { var r2 = tpEk(e.x, e.y + e.h); g.strokeRect(r2[0], r2[1], e.w * TPV.s, e.h * TPV.s); }
      else if (e.t === 'F') { g.beginPath(); e.p.forEach(function (q, k) { var p2 = tpEk(q[0], q[1]); if (k) g.lineTo(p2[0], p2[1]); else g.moveTo(p2[0], p2[1]); }); g.closePath(); g.fill(); }
      else if (e.t === 'T') { var t2 = tpEk(e.al === 'c' ? e.cx : e.x, e.y); g.font = (e.b ? '600 ' : '') + Math.max(e.yz ? 0 : 9 * dpr, e.h * TPV.s * 1.38) + 'px Inter, system-ui, sans-serif'; g.textAlign = e.al === 'c' ? 'center' : 'left'; if (e.rot) { g.save(); g.translate(t2[0], t2[1]); g.rotate(-e.rot * Math.PI / 180); g.fillText(e.s, 0, 0); g.restore(); } else g.fillText(e.s, t2[0], t2[1]); g.textAlign = 'left'; }   // v184: döndürülmüş yazı (serbest çizim)
    });
    yolBit();
    g.setLineDash([]); g.globalAlpha = 1;
    tpRotaEkCiz(g, pl, dpr);
    tpPanelYer(pl); cadCiz(g, pl, dpr); linCiz(g, pl, dpr); tutCiz(g, pl, dpr); ldCiz(g, pl, dpr);
    if (TPV.sec != null && pl.semboller[TPV.sec]) { var q = pl.semboller[TPV.sec], p3 = tpEk(q.x, q.y); g.strokeStyle = '#2f6fed'; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(p3[0], p3[1], 14 * dpr, 0, 2 * Math.PI); g.stroke(); }
    // v155: çoklu seçim, seçim kutusu ve ölçü
    (TPV.secler || []).forEach(function (i) { var q2 = pl.semboller[i]; if (!q2) return; var p4 = tpEk(q2.x, q2.y); g.strokeStyle = '#2f6fed'; g.lineWidth = 2 * dpr; g.setLineDash([4 * dpr, 3 * dpr]); g.beginPath(); g.arc(p4[0], p4[1], 13 * dpr, 0, 2 * Math.PI); g.stroke(); g.setLineDash([]); });
    ytCiz(g, E, dpr); olCiz(g, pl, dpr);
    if (TPV.simP) simCiz(g, dpr);
    if (TPV.oeYer && TPV.oeYer.plan === pl.id) oeIsaret(g, dpr);
    if (TPV.say && TPV.say.plan === pl.id) osIsaret(g, pl, dpr);
    if (TPV.armP) armCiz(g, dpr);
    if (TPV.pncrOto) { g.strokeStyle = '#2f6fed'; g.lineWidth = 6 * dpr; g.globalAlpha = 0.35; TPV.pncrOto.forEach(function (h) { g.beginPath(); h.pts.forEach(function (q, i) { var e = tpEk(q[0], q[1]); if (i) g.lineTo(e[0], e[1]); else g.moveTo(e[0], e[1]); }); g.stroke(); }); g.globalAlpha = 1; }
    if (TPV.kutu) { var ka = tpEk(TPV.kutu.a[0], TPV.kutu.a[1]), kb = tpEk(TPV.kutu.b[0], TPV.kutu.b[1]); var kY = TPV.kutu.b[0] < TPV.kutu.a[0]; g.strokeStyle = kY ? '#12803c' : '#1f4fd1'; g.fillStyle = kY ? 'rgba(24,160,70,.22)' : 'rgba(47,111,237,.20)'; g.lineWidth = 1.2 * dpr; if (kY) g.setLineDash([5 * dpr, 4 * dpr]); g.fillRect(Math.min(ka[0], kb[0]), Math.min(ka[1], kb[1]), Math.abs(kb[0] - ka[0]), Math.abs(kb[1] - ka[1])); g.strokeRect(Math.min(ka[0], kb[0]), Math.min(ka[1], kb[1]), Math.abs(kb[0] - ka[0]), Math.abs(kb[1] - ka[1])); g.setLineDash([]);
      var pa = pncrAday(pl, TPV.kutu); g.strokeStyle = kY ? '#12803c' : '#1f4fd1'; g.lineWidth = 2 * dpr; pa.sem.forEach(function (i) { var e = tpEk(pl.semboller[i].x, pl.semboller[i].y); g.beginPath(); g.arc(e[0], e[1], 12 * dpr, 0, 6.3); g.stroke(); }); g.lineWidth = 4 * dpr; g.globalAlpha = 0.45; pa.hat.forEach(function (id) { var h = cadM().hatBul(pncrPlan(pl), id); g.beginPath(); h.pts.forEach(function (q, i) { var e = tpEk(q[0], q[1]); if (i) g.lineTo(e[0], e[1]); else g.moveTo(e[0], e[1]); }); g.stroke(); }); g.globalAlpha = 1; }
    if (TPV.olc && TPV.olc.a) { var ob = TPV.olc.b || TPV.olc.c; if (ob) { var oa = tpEk(TPV.olc.a[0], TPV.olc.a[1]), oc = tpEk(ob[0], ob[1]), dm = Math.hypot(ob[0] - TPV.olc.a[0], ob[1] - TPV.olc.a[1]);
      g.strokeStyle = '#d6336c'; g.fillStyle = '#d6336c'; g.lineWidth = 1.5 * dpr; g.beginPath(); g.moveTo(oa[0], oa[1]); g.lineTo(oc[0], oc[1]); g.stroke(); [oa, oc].forEach(function (u) { g.beginPath(); g.arc(u[0], u[1], 3 * dpr, 0, 2 * Math.PI); g.fill(); });
      g.font = '600 ' + (12 * dpr) + 'px Inter, system-ui, sans-serif'; g.fillText(dm.toFixed(2).replace('.', ',') + ' m', (oa[0] + oc[0]) / 2 + 6 * dpr, (oa[1] + oc[1]) / 2 - 6 * dpr); } }
    var oc9 = tpPlan(); ((oc9 && oc9.temiz && oc9.temiz.odaCiz) || []).filter(function (q) { return q.t === 'sinir'; }).concat(TPV.odaA && TPV.fare && TPV.arac === 'odaSinir' ? [{ a: TPV.odaA, b: tpDun(TPV.fare[0], TPV.fare[1]) }] : []).forEach(function (q) { var a9 = tpEk(q.a[0], q.a[1]), b9 = tpEk(q.b[0], q.b[1]); g.save(); g.setLineDash([6 * dpr, 4 * dpr]); g.strokeStyle = '#7048e8'; g.lineWidth = 2 * dpr; g.beginPath(); g.moveTo(a9[0], a9[1]); g.lineTo(b9[0], b9[1]); g.stroke(); g.restore(); });
    if (TPV.fare && TPV.arac !== 'sec' && TPV.arac !== 'sil') { var f = TPV.fare; g.strokeStyle = 'rgba(47,111,237,.55)'; g.lineWidth = 1 * dpr; g.beginPath(); g.moveTo(f[0] - 10 * dpr, f[1]); g.lineTo(f[0] + 10 * dpr, f[1]); g.moveTo(f[0], f[1] - 10 * dpr); g.lineTo(f[0], f[1] + 10 * dpr); g.stroke(); }
  }
  // elle güzergâh noktaları (eşkenar dörtgen) ve önerilen alternatif güzergâh (kesik, kalın)
  function tpRotaEkCiz(g, pl, dpr) {
    var K = window.TuelsanKat;
    Object.keys(pl.rotaNokta || {}).forEach(function (no) {
      var rk = K.renk(+no)[0]; g.fillStyle = rk; g.strokeStyle = '#fff'; g.lineWidth = 1.2 * dpr;
      K.rotaNoktalari(pl, no).forEach(function (w, k) { var p = tpEk(w[0], w[1]), r = 6 * dpr; g.beginPath(); g.moveTo(p[0], p[1] - r); g.lineTo(p[0] + r, p[1]); g.lineTo(p[0], p[1] + r); g.lineTo(p[0] - r, p[1]); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = rk; g.font = '600 ' + (10 * dpr) + 'px Inter, system-ui, sans-serif'; g.fillText('L' + no + '·' + (k + 1), p[0] + 8 * dpr, p[1] - 6 * dpr); });
    });
    var A = TPV.alt; if (!A || A.plan !== pl.id || !A.r || !A.r.rota) return;
    g.strokeStyle = '#e8590c'; g.lineWidth = 3 * dpr; g.setLineDash([8 * dpr, 5 * dpr]); g.globalAlpha = 0.9;
    A.r.rota.yollar.forEach(function (yol) { g.beginPath(); yol.forEach(function (q, k) { var p = tpEk(q[0], q[1]); if (k) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke(); });
    g.setLineDash([]); g.globalAlpha = 1;
  }
  function tpNoktaYakin(pl, w, px) { var en = null; Object.keys(pl.rotaNokta || {}).forEach(function (no) { (pl.rotaNokta[no] || []).forEach(function (q, k) { var d = Math.hypot(q[0] - w[0], q[1] - w[1]) * TPV.s; if (d < px && (!en || d < en.d)) en = { no: no, k: k, d: d }; }); }); return en; }
  function tpAnalizCiz(g, pl, dpr) {
    var Mo = tpOrijinal(pl); if (!Mo) return;
    var K = window.TuelsanKat, T0 = pl.temiz || {}, an0 = K.analiz(Mo, T0.kat), dz = K.duzeltUygula(an0, T0.duzelt);
    var an = Object.assign({}, an0, { bosluk: dz.bosluk });
    g.setLineDash([4 * dpr, 3 * dpr]); g.lineWidth = 1.6 * dpr; g.font = '600 ' + (10 * dpr) + 'px Inter, system-ui, sans-serif';
    dz.ozel.forEach(function (o) { var a = tpEk(o.x1, o.y2), b = tpEk(o.x2, o.y1); g.strokeStyle = g.fillStyle = o.tip === 'kolon' ? '#555' : '#8e24aa'; g.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); if (o.tip !== 'kolon') g.fillText(({ merdiven: 'Merdiven', asansor: 'Asansör', saft: 'Şaft' })[o.tip], a[0] + 3 * dpr, a[1] - 3 * dpr); });
    g.setLineDash([]);
    // v136: kapı kanatları: açılma alanı (çeyrek daire) ve menteşe
    try { K.kapiKanatlari(Mo).forEach(function (k) {
      var c = tpEk(k.alan.c[0], k.alan.c[1]), r = k.alan.r * TPV.s, a1 = -k.alan.a1 * Math.PI / 180, a2 = -k.alan.a2 * Math.PI / 180, d = ((a2 - a1) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
      g.fillStyle = 'rgba(46,160,67,.14)'; g.strokeStyle = 'rgba(46,160,67,.8)'; g.lineWidth = 1.2 * dpr; g.beginPath(); g.moveTo(c[0], c[1]); g.arc(c[0], c[1], r, a1, a1 + d, d < 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = 'rgba(46,160,67,1)'; g.beginPath(); g.arc(c[0], c[1], 3 * dpr, 0, 2 * Math.PI); g.fill();
    }); } catch (e) { }
    if (TPV.sorunGit) { var sg = tpEk(TPV.sorunGit[0], TPV.sorunGit[1]); g.strokeStyle = '#e03131'; g.lineWidth = 3 * dpr; g.beginPath(); g.arc(sg[0], sg[1], 18 * dpr, 0, 2 * Math.PI); g.stroke(); }
    g.lineWidth = 2.2 * dpr; g.strokeStyle = 'rgba(47,111,237,.75)'; g.beginPath();
    for (var i = 0; i < an.n; i++) if (an.duvarSeg[i]) { var a = tpEk(Mo.seg[i * 5], Mo.seg[i * 5 + 1]), b = tpEk(Mo.seg[i * 5 + 2], Mo.seg[i * 5 + 3]); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
    g.stroke();
    g.strokeStyle = 'rgba(230,120,0,.9)'; g.lineWidth = 3 * dpr; g.beginPath();
    for (var j = 0; j < an.n; j++) if (an.ust[j]) { var c = tpEk(Mo.seg[j * 5], Mo.seg[j * 5 + 1]), d = tpEk(Mo.seg[j * 5 + 2], Mo.seg[j * 5 + 3]); g.moveTo(c[0], c[1]); g.lineTo(d[0], d[1]); }
    g.stroke();
    g.font = '600 ' + (10 * dpr) + 'px Inter, system-ui, sans-serif'; g.textAlign = 'center';
    an.bosluk.forEach(function (o) {
      var ux = Math.cos(o.a), uy = Math.sin(o.a), r = o.w / 2, p1 = tpEk(o.x - ux * r, o.y - uy * r), p2 = tpEk(o.x + ux * r, o.y + uy * r), m = tpEk(o.x, o.y), cl = o.tip === 'pencere' ? '#0e9aa7' : o.tip === 'kapi' ? '#2a9d3a' : '#8e44ad';
      g.strokeStyle = cl; g.fillStyle = cl; g.lineWidth = 4 * dpr; g.globalAlpha = 0.55; g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.stroke(); g.globalAlpha = 1;
      g.fillText((o.tip === 'pencere' ? 'P ' : o.tip === 'kapi' ? 'K ' : 'B ') + Math.round(o.w * 100), m[0], m[1] - 6 * dpr);
    });
    g.textAlign = 'left'; g.strokeStyle = '#e03131'; g.lineWidth = 2 * dpr;
    an.acik.forEach(function (p) { var q = tpEk(p[0], p[1]); g.beginPath(); g.arc(q[0], q[1], 6 * dpr, 0, 2 * Math.PI); g.stroke(); });
  }
  function tpTemizDegisti() { hesapla(); kaydetPlanla(); render(); }
  // v137: otomatik anahtar taşınınca bağlı buat da onunla gelir; ikisi de elle işaretlenir (yeniden yerleştirmede korunur)
  function tpSembolSil(pl, i) { var q = pl.semboller[i]; pl.semboller.splice(i, 1); if (q && q.buat && pl.buatlar) pl.buatlar = pl.buatlar.filter(function (b) { return b.id !== q.buat; });
    // gece 2027-01-01: linyesinde başka sembol kalmadıysa hattı ortada bırakılmaz (fırın silinince hattı mutfakta boşa uzanıyordu)
    if (q && typeof q.l === 'number' && pl.cad && pl.stil === 'proje' && linM().linyelenir(q) && !pl.semboller.some(function (z) { return z.l === q.l && linM().linyelenir(z); })) { var id = (pl.cad.hatlar || []).filter(function (h) { return h.linye && h.linye.kitap && h.linye.no === q.l; }).map(function (h) { return h.id; }); if (id.length) linM().hatSil(pl, id); } }
  function tpBuatIzle(pl, q) { (pl.buatlar || []).forEach(function (b) { if (b.id === q.buat) { b.x = q.x; b.y = q.y; if (q.r != null) b.r = q.r; b.elle = true; } }); q.elle = true; }
  function tpYakin(pl, w, px) {
    var bi = -1, bd = Infinity;
    pl.semboller.forEach(function (q, i) { if (!tpGorunur(q)) return; var d = Math.hypot(q.x - w[0], q.y - w[1]) * TPV.s; if (d < bd) { bd = d; bi = i; } });
    return bd <= px ? bi : -1;
  }
  // yeni sembolün linyesi: seçili linye uyumluysa o; "oto"da aynı türde dolmamış en son linye, yoksa yeni linye
  function tpLinyeSec(pl, t) {
    var K = window.TuelsanKat, g = K.TUR[t].g, L1 = K.linyeler(pl), uyum = function (l) { return g === 'cihaz' ? false : g === 'priz3' ? l.tur === 'priz3' : g === 'priz' ? l.tur === 'priz' : l.tur === 'isik'; };
    var enb = L1.reduce(function (m, l) { return Math.max(m, l.no); }, 0), elS = {}; pl.semboller.forEach(function (q) { if (q.lel) elS[q.l] = 1; });
    if (TPV.linye !== 'oto') { var no = +TPV.linye, l0 = L1.filter(function (l) { return l.no === no; })[0]; if (!l0 || uyum(l0)) return no; }
    if (linElle(pl)) return undefined;   // v233: linyesini kullanıcı verecek
    if (g === 'cihaz') return enb + 1;
    var mx = g === 'isik' || g === 'anahtar' ? 9 : g === 'priz3' ? 4 : 7, ad = L1.filter(function (l) { return uyum(l) && !elS[l.no] && (g === 'anahtar' || (g === 'isik' ? l.say.isik : l.sorti) < mx); });
    return ad.length ? ad[ad.length - 1].no : enb + 1;
  }
  // sembolü w noktasına koyar (alt: serbest)
  function tpKoy(pl, w, alt) {
    var K = window.TuelsanKat; geriAdim(); var yq = { t: TPV.arac, x: +w[0].toFixed(2), y: +w[1].toFixed(2) }; if (tpYasla(pl, yq) && !alt) simOturt(pl, yq); TPV.simP = null; if (!alt) armOturt(pl, yq); TPV.armP = null; if (K.TUR[TPV.arac].g !== 'zayif') yq.l = tpLinyeSec(pl, TPV.arac); pl.semboller.push(yq); linYeni(pl, yq); tpDegisti(); return yq;
  }
  function tpOlaylar() {
    var cv = $('#tpTuval'); if (!cv) return;
    var dpr = function () { return window.devicePixelRatio || 1; };
    var pos = function (e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * dpr(), (e.clientY - r.top) * dpr()]; };
    cv.addEventListener('wheel', function (e) { e.preventDefault(); var p = pos(e), w = tpDun(p[0], p[1]), k = e.deltaY < 0 ? 1.15 : 1 / 1.15; TPV.s *= k; TPV.ox = p[0] - w[0] * TPV.s; TPV.oy = p[1] + w[1] * TPV.s; tpCiz(); }, { passive: false });
    cv.addEventListener('pointerdown', function (e) {
      var pl = tpPlan(); if (!pl) return; cv.setPointerCapture(e.pointerId);
      var p = pos(e), w = tpDun(p[0], p[1]), K = window.TuelsanKat; if (e.button === 0) kySil(); if (e.button === 0 && TPV.arac === 'sec' && !e.shiftKey && !TPV.pncr && ytBas(pl, w, p)) return;
      if (e.button === 1) { var ot = TPV.ortaTik; TPV.ortaTik = { t: Date.now(), p: p }; if (ot && Date.now() - ot.t < 450 && Math.hypot(ot.p[0] - p[0], ot.p[1] - p[1]) < 8 * dpr()) { TPV.ortaTik = null; TPV.s = 0; tpCiz(); return; } }   // orta tuşa çift tık: sığdır
      if (TPV.arac === 'cogalt' && e.button === 0) { cogTik(pl, w); return; }
      if (TPV.arac === 'linyele' && e.button === 0) { linTik(pl, w); return; }   // v233
      if (TPV.pncr && e.button === 0) { pncrBitir(); return; } if (e.button === 0 && !e.shiftKey) pncrOtoSil(); else TPV.pncrK = null;   // v240: pencerenin ikinci köşesi
      if (cadBas(e, pl, w, p)) { if (cadAcik()) cadIzSil(); return; }   // v176: CAD araçları ve hat / ek pano seçimi
      if ((TPV.arac === 'odaSinir' || TPV.arac === 'odaBir') && e.button === 0) { tpOdaTik(pl, w); return; }   // v217
      if (TPV.arac === 'olcu' && e.button === 0) {   // v155: iki nokta arası uzaklık (kaydedilmez)
        if (!TPV.olc || TPV.olc.b) TPV.olc = { a: w }; else { TPV.olc.b = w; var dd = Math.hypot(w[0] - TPV.olc.a[0], w[1] - TPV.olc.a[1]); tpKomut('Uzaklık ' + dd.toFixed(2).replace('.', ',') + ' m (Δx ' + Math.abs(w[0] - TPV.olc.a[0]).toFixed(2).replace('.', ',') + ', Δy ' + Math.abs(w[1] - TPV.olc.a[1]).toFixed(2).replace('.', ',') + ') · yeni ölçü için tıklayın'); }
        tpCiz(); return;
      }
      if (TPV.arac === 'sec' && e.button === 0 && e.shiftKey) {   // v155: Shift + tıkla: seçime ekle / çıkar; Shift + boş alanı sürükle: kutu ile seç
        var js = tpYakin(pl, w, 14 * dpr()); TPV.secler = TPV.secler || [];
        if (js >= 0) { var ix = TPV.secler.indexOf(js); if (ix >= 0) TPV.secler.splice(ix, 1); else TPV.secler.push(js); TPV.sec = null; tpSecAracYenile(); tpCiz(); return; }
        TPV.kutu = { a: w, b: w }; TPV.surukle = { tip: 'kutu' }; tpCiz(); return;
      }
      if (TPV.arac === 'sec' && e.button === 0 && (TPV.secler || []).length) {   // seçili gruptan birine basıldıysa grup taşınır
        var jg = tpYakin(pl, w, 14 * dpr());
        if (jg >= 0 && TPV.secler.indexOf(jg) >= 0) { TPV.surukle = { tip: 'grup', ilk: w, bas: TPV.secler.map(function (i) { var q = pl.semboller[i]; return [q.x, q.y]; }), hat: CAD.sec.map(function (id) { var h = cadM().hatBul(pl, id); return h && { h: h, p: h.pts.map(function (z) { return z.slice(); }) }; }).filter(Boolean), oynadi: false, once: tkOnce(pl) }; return; }
        TPV.secler = []; CAD.sec = []; tpSecAracYenile();   // v259: seçimde olmayan sembole tıklamak da eski seçimi bırakır (Delete yalnız tıklananı siler)
      }
      if (e.button === 1 || e.button === 2 || TPV.arac === 'sec') {
        var i = e.button === 0 ? tpYakin(pl, w, 14 * dpr()) : -1, pi = e.button === 0 && pl.pano && Math.hypot(pl.pano.x - w[0], pl.pano.y - w[1]) * TPV.s < 14 * dpr();
        if (i >= 0 || pi) { TPV.sec = i >= 0 ? i : null; TPV.surukle = { tip: i >= 0 ? 'sembol' : 'pano', i: i, ilk: w, oynadi: false, once: i >= 0 ? tkOnce(pl) : null }; CAD.sec = []; CAD.panoSec = i < 0 ? 'ana' : null; tpSecPanel(); }
        else { if (e.button === 0) TPV.sec = null; TPV.surukle = { tip: 'kaydir', p: p, ox: TPV.ox, oy: TPV.oy, tik: e.button === 0 && e.pointerType !== 'touch' ? w : null }; tpSecPanel(); }
        tpCiz(); return;
      }
      if (TPV.arac === 'sil') {
        var nk = tpNoktaYakin(pl, w, 12 * dpr()); if (nk) { geriAdim(); pl.rotaNokta[nk.no].splice(nk.k, 1); if (!pl.rotaNokta[nk.no].length) delete pl.rotaNokta[nk.no]; tpDegisti(); return; }
        var j = tpYakin(pl, w, 14 * dpr()); if (j >= 0) { geriAdim(); tpSembolSil(pl, j); tpDegisti(); } else if (cadHatYakin(pl, w)) cadSilTik(pl, w); return; }
      if (TPV.arac === 'rota') {
        var nr = +TPV.linye; if (!(nr > 0)) { toast('Önce "Yeni sembolün linyesi" listesinden güzergâhını değiştireceğiniz linyeyi seçin'); return; }
        geriAdim(); pl.rotaNokta = Object.assign({}, pl.rotaNokta); pl.rotaNokta[nr] = (pl.rotaNokta[nr] || []).concat([[+w[0].toFixed(2), +w[1].toFixed(2)]]); TPV.alt = null; tpDegisti(); return; }
      if (TPV.arac === 'gecis') {
        var Mg = tpMimari(pl), bi = Mg ? window.TuelsanKat.bolgeBul(Mg, w[0], w[1]) : -1, pbi = pl.pano && Mg ? window.TuelsanKat.bolgeBul(Mg, pl.pano.x, pl.pano.y) : -1;
        if (!pl.pano) { toast('Önce panoyu yerleştirin'); return; }
        if (bi < 0 || bi === pbi) { toast('Kat geçişi pano olmayan katta işaretlenir'); return; }
        geriAdim(); pl.gecis = Object.assign({}, pl.gecis); pl.gecis[bi] = { x: +w[0].toFixed(2), y: +w[1].toFixed(2) }; TPV.hayal = null; tpDegisti(); tpArac('sec'); toast(window.TuelsanKat.bolgeler(Mg)[bi].ad + ': kat geçişi yerleştirildi'); return;
      }
      if (TPV.arac === 'pano') { geriAdim(); var oPano = pl.pano && pl.pano.r != null ? pl.pano.r : null; var eP9 = pl.pano || {}; pl.pano = { x: +w[0].toFixed(2), y: +w[1].toFixed(2) }; if (eP9.sol) pl.pano.sol = eP9.sol; if (eP9.sag) pl.pano.sag = eP9.sag; if (oPano != null) pl.pano.r = oPano; tpPanoYer(pl, pl.pano, e.altKey); CAD.panoSec = 'ana'; TPV.hayal = null; tpDegisti(); tpArac('sec'); return; }
      if (K.TUR[TPV.arac]) { tpKoy(pl, w, e.altKey); } });
    cv.addEventListener('pointermove', function (e) {
      var p = pos(e), w = tpDun(p[0], p[1]); TPV.fare = p;
      var ko = $('#tpKoord'); if (ko) ko.textContent = 'x ' + w[0].toFixed(2) + ' m  y ' + w[1].toFixed(2) + ' m';
      var D = TPV.surukle, pl = tpPlan();
      if (TPV.pncr && TPV.kutu && !D) { TPV.kutu.b = w; tpCiz(); return; }
      if (pl && cadHareket(e, pl, w, p)) return;
      if (D && D.tip === 'kutu') { TPV.kutu.b = w; }
      else if (D && D.tip === 'grup' && pl) { var dx = w[0] - D.ilk[0], dy = w[1] - D.ilk[1]; if (!D.oynadi) { geriAdim(); D.oynadi = true; } TPV.secler.forEach(function (i, k) { var q = pl.semboller[i]; if (!q) return; q.x = +(D.bas[k][0] + dx).toFixed(2); q.y = +(D.bas[k][1] + dy).toFixed(2); if (q.buat) tpBuatIzle(pl, q); }); (D.hat || []).forEach(function (z) { z.h.pts = z.p.map(function (a) { return [+(a[0] + dx).toFixed(3), +(a[1] + dy).toFixed(3)]; }); }); cadBagliTasi(pl); }
      else if (TPV.arac === 'olcu' && TPV.olc && TPV.olc.a && !TPV.olc.b) { TPV.olc.c = w; }
      else if (D && D.tip === 'kaydir') { TPV.ox = D.ox + p[0] - D.p[0]; TPV.oy = D.oy + p[1] - D.p[1]; }
      else if (D && pl) { var hd = D.tip === 'pano' ? pl.pano : pl.semboller[D.i]; if (hd) { if (!D.oynadi) { geriAdim(); D.oynadi = true; } hd.x = +w[0].toFixed(2); hd.y = +w[1].toFixed(2); if (D.tip === 'pano') { tpPanoYer(pl, hd, e.altKey); cadBagliTasi(pl); } else { TPV.simP = null; if (!tpYasla(pl, hd)) delete hd.r; else if (!e.altKey) TPV.simP = simOturt(pl, hd); TPV.armP = armOturt(pl, hd, e.altKey); cadBagliTasi(pl); } if (hd.buat) tpBuatIzle(pl, hd); } }
      else if (pl && TPV.arac !== 'sec' && TPV.arac !== 'sil' && TPV.arac !== 'gecis' && TPV.arac !== 'rota' && TPV.arac !== 'olcu' && TPV.arac !== 'odaSinir' && TPV.arac !== 'odaBir' && TPV.arac !== 'linyele' && TPV.arac !== 'cogalt' && !cadAcik()) { var hq = { t: TPV.arac === 'pano' ? 'pano' : TPV.arac, x: w[0], y: w[1] }; if (hq.t === 'pano') { if (pl.pano && pl.pano.r != null) hq.r = pl.pano.r; if (pl.pano && pl.pano.sol) hq.sol = pl.pano.sol; if (pl.pano && pl.pano.sag) hq.sag = pl.pano.sag; tpPanoYer(pl, hq, e.altKey); } TPV.simP = hq.t !== 'pano' && tpYasla(pl, hq) && !e.altKey ? simOturt(pl, hq) : null; TPV.armP = hq.t !== 'pano' ? armOturt(pl, hq, e.altKey) : null; TPV.hayal = hq; } else { TPV.hayal = null; if (!D) { TPV.simP = null; TPV.armP = null; } }
      tpCiz();
    });
    var birak = function (e) { if (CAD.surukle && cadBirak(tpPlan())) return; var D = TPV.surukle; TPV.surukle = null; if (D) { TPV.simP = null; TPV.armP = null; }
      if (D && D.tip === 'kutu' && TPV.kutu) { pncrSec(true); return; }
      if (D && D.tip === 'kaydir' && D.tik && TPV.arac === 'sec' && !TPV.pncr && Math.hypot(TPV.ox - D.ox, TPV.oy - D.oy) < 4 * dpr()) { TPV.ox = D.ox; TPV.oy = D.oy; TPV.pncr = true; TPV.kutu = { a: D.tik, b: D.tik }; tpKomut('Pencere seçimi: ikinci köşeye tıklayın · sağa doğru mavi: tamamen içindekiler · sola doğru yeşil: değen her şey · Esc: bırak'); tpCiz(); return; }
      if (D && D.tip === 'kaydir' && e && e.type === 'pointerup' && e.button === 2 && Math.hypot(TPV.ox - D.ox, TPV.oy - D.oy) < 4 * dpr()) { TPV.ox = D.ox; TPV.oy = D.oy; kySagTik(tpPlan(), tpDun(D.p[0], D.p[1])); return; }   // sağ tuşla kaydırmak çizimi bitirmez
      if (D && D.oynadi) { tkBirak(tpPlan(), D, e && e.altKey); tpDegisti(); } };
    cv.addEventListener('pointerup', birak); cv.addEventListener('pointercancel', birak);
    cv.addEventListener('pointerleave', function () { TPV.fare = null; TPV.hayal = null; tpCiz(); });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  // v240: AutoCAD gibi pencere seçimi. Boş yere tıkla, ikinci köşeye tıkla (ya da Shift + sürükle). ekle: eldeki seçime eklenir
  // v241: otomatik linyelerin hatları da seçilir. Plan bu aşamada değişmez (çevrilmiş kopyaya bakılır); yalnız Sil'e basılınca elle hatta çevrilir
  function pncrPlan(pl) { if (TPV.pncrK && TPV.pncrK.pl === pl) return TPV.pncrK.kp; var kp = pl; if (tpAkim() !== 'zayif' && tpMimari(pl)) { try { V.kimlikVer(S.P); if (tpLinyeler(pl).some(function (l) { return !l.manuel && l.rota; })) { kp = Object.assign({}, pl, JSON.parse(JSON.stringify({ semboller: pl.semboller, cad: pl.cad || {}, pano: pl.pano || null }))); linM().hepsiniCevir(kp, tpMimari(pl), null); } } catch (e) { console.error(e); kp = pl; } } TPV.pncrK = { pl: pl, kp: kp }; return kp; }
  function pncrOtoSil() { TPV.pncrOto = null; TPV.pncrK = null; }
  function pncrSil(pl) {   // seçili sembol ve hatlar tek adımda silinir
    var s = (TPV.secler || []).slice().sort(function (a, b) { return b - a; }); geriAdim(); if (TPV.pncrOto && TPV.pncrOto.length) { V.kimlikVer(S.P); linM().hepsiniCevir(pl, tpMimari(pl), null); TPV.pncrOto.forEach(function (h) { if (CAD.sec.indexOf(h.id) < 0 && cadM().hatBul(pl, h.id)) CAD.sec.push(h.id); }); }
    var r = CAD.sec.length ? linHatSil(pl, CAD.sec.slice()) : { ok: true }; CAD.sec = []; pncrOtoSil(); s.forEach(function (i) { tpSembolSil(pl, i); }); TPV.secler = []; TPV.sec = null; tpSecAracYenile(); if (cadSonuc(r)) toast('Silindi' + (r.linyesiz ? ' · ' + r.linyesiz + ' sembol linyesiz kaldı' : r.kayip && r.kayip.length ? ' · ' + r.kayip.join('; ') : '')); cadDeg(); tpSecPanel();
  }
  function pncrAday(pl, k) { return cadM().pencereSec(pncrPlan(pl), k.a, k.b, { sembol: tpGorunur, hatsiz: tpAkim() === 'zayif', hat: function (h) { return !cadM().katmanKilitli(pl, h); } }); }
  function pncrSec(ekle) {
    var pl = tpPlan(), k = TPV.kutu; TPV.kutu = null; TPV.pncr = false; if (!pl || !k) return; if (Math.hypot(k.b[0] - k.a[0], k.b[1] - k.a[1]) * TPV.s < 5) { tpKomut(); tpCiz(); return; }
    var r = pncrAday(pl, k); if (!ekle) { TPV.secler = []; CAD.sec = []; } TPV.secler = TPV.secler || []; r.sem.forEach(function (i) { if (TPV.secler.indexOf(i) < 0) TPV.secler.push(i); }); var kp = pncrPlan(pl), oto = ekle && TPV.pncrOto || []; r.hat.forEach(function (i) { if (cadM().hatBul(pl, i)) { if (CAD.sec.indexOf(i) < 0) CAD.sec.push(i); } else if (!oto.some(function (h) { return h.id === i; })) oto.push({ id: i, pts: cadM().hatBul(kp, i).pts }); }); TPV.pncrOto = oto.length ? oto : null; TPV.pncrK = null; var nh = CAD.sec.length + oto.length;
    TPV.sec = null; CAD.panoSec = null; tpSecAracYenile(); tpSecPanel(); tpKomut(TPV.secler.length + ' sembol, ' + nh + ' hat seçildi' + (TPV.secler.length + nh ? ' · Delete: sil · Esc: bırak' : '')); tpCiz();
  }
  function pncrBitir() { pncrSec(false); }
  function tpDegisti() { pncrOtoSil(); var pL = tpPlan(); if (pL && pL.cad && pL.stil === 'proje' && tpAkim() !== 'zayif') try { if (!CAD.surukle) linM().toparla(pL, tpMimari(pL)); if (pL.cad.hatlar.some(function (h) { return h.lamba && h.linye && h.linye.kitap; })) ldM().lampKir(pL, tpMimari(pL)); } catch (e) { console.error(e); }   // v248: lamba hattı her değişiklikte anahtar sapının ucundan çıkar, demeti kesmez
    tpZayifYenile(); kaydetPlanla(); tpCiz(); tpYan(); tpSecPanel(); linTazele(); }
  // v155: çoklu seçim araçları (Shift + tıkla / Shift + sürükle ile seçilir)
  function tpSecAracYenile() {
    var el = $('#tpSecArac'); if (!el) return; var n = (TPV.secler || []).length, nh = (TPV.pncrOto || []).length; if (!n && nh) { el.innerHTML = '<span class="note" style="margin-right:6px">' + (nh + CAD.sec.length) + ' hat seçili</span><button type="button" class="btn sm dan" data-act="tpSecSil">Sil</button><button type="button" class="btn sm ikincil" data-act="tpSecBirak">Seçimi bırak</button>'; return; }
    var pS = tpPlan(), QS = n && pS ? TPV.secler.map(function (i) { return pS.semboller[i]; }).filter(Boolean) : [], isS = QS.length && QS.every(function (q) { return window.TuelsanKat.TUR[q.t].g === 'isik'; }), wS = isS && QS.every(function (q) { return q.W === QS[0].W; }) ? QS[0].W || '' : '';
    el.innerHTML = n ? '<span class="note" style="margin-right:6px">' + n + ' sembol seçili</span>' + tpTurSec(QS) + (isS ? '<label class="agb-opak" title="Seçili armatürlerin hepsine yazılır">Güç (W) <input data-tpwler class="num" style="width:5em" inputmode="decimal" value="' + esc(wS) + '" placeholder="' + esc(pS.isikW || 100) + '"></label>' : '') + [['tpBenzer', 'Benzerini seç', 'Plandaki aynı tür sembollerin hepsini seçer'], ['linSecim', 'Linyele', 'Seçili sembolleri tek linye yapar ya da var olan bir linyeye ekler'], ['tpSecKopya', 'Kopyala', 'Taban noktasına, sonra hedefe tıklayın; her tıklama yeni kopya koyar, Esc bitirir'], ['tpSecHizaY', 'Yatay hizala', 'Hepsini ilk seçilenin y konumuna'], ['tpSecHizaX', 'Dikey hizala', 'Hepsini ilk seçilenin x konumuna'], ['karsiKoy', 'Karşı yüze koy', 'Seçili sembollerin aynısını duvarın öbür yüzüne tam simetrik koyar (K)'], ['simHizala', 'Simetrik hizala', 'Karşılıklı duran sembolleri tam aynı hizaya getirir'], ['tpSecEsit', 'Eşit aralık', 'Uçtakiler yerinde kalır, aradakiler eşit aralıklı dizilir'], ['tpSecSil', 'Sil', ''], ['tpSecBirak', 'Seçimi bırak', '']].map(function (b) { return '<button type="button" class="btn sm' + (b[0] === 'tpSecSil' ? ' dan' : ' ikincil') + '" data-act="' + b[0] + '" title="' + esc(b[2]) + '">' + b[1] + '</button>'; }).join('') : '';
    if (n) { tpTurBagla(el, pS, QS); var iS = el.querySelector('[data-tpwler]'); if (iS) iS.addEventListener('change', function () { geriAdim(); var v = parseFloat(String(iS.value).replace(',', '.')); QS.forEach(function (q) { if (v > 0) q.W = v; else delete q.W; }); tpDegisti(); toast(QS.length + ' armatür ' + (v > 0 ? cadFmt(v, v % 1 ? 1 : 0) + ' W' : 'plandaki güce döndü') + ' · Ctrl+Z geri alır'); }); }
  }
  // gece 2026-12-30: seçili sembolün (ya da çoklu seçimin) türü ve gücü panelden değişir; "Benzerini seç" plandaki aynı türleri seçer
  function tpTurSec(L) { var T = linM().turler(L), t = L[0] && L.every(function (q) { return q.t === L[0].t; }) ? L[0].t : ''; return T.length ? '<label class="agb-opak" title="Yer, yön, linye ve hat bağı aynı kalır">Tür <select data-tptur>' + (t ? '' : '<option value="" selected>karışık</option>') + T.map(function (k) { return '<option value="' + k + '"' + (k === t ? ' selected' : '') + '>' + esc(window.TuelsanKat.TUR[k].ad.replace(/ \(.*$/, '')) + '</option>'; }).join('') + '</select></label>' : ''; }
  function tpTurBagla(el, pl, L) {
    var s = el.querySelector('[data-tptur]'); if (!s) return; s.addEventListener('change', function () { if (!s.value) return; geriAdim(); V.kimlikVer(S.P); var r = linM().turDegis(pl, L, s.value); if (!r.ok) { toast(r.msg); tpSecPanel(); tpSecAracYenile(); return; } if (r.say) { tpDegisti(); tpSecAracYenile(); toast(r.say + ' sembol ' + window.TuelsanKat.TUR[s.value].ad.toLocaleLowerCase('tr') + ' oldu, linye ve hat aynı · Ctrl+Z geri alır'); } }); }
  function tpBenzer() {
    var pl = tpPlan(); if (!pl) return; var T = {}, L = (TPV.secler || []).length ? TPV.secler : typeof TPV.sec === 'number' ? [TPV.sec] : []; L.forEach(function (i) { if (pl.semboller[i]) T[pl.semboller[i].t] = 1; }); if (!L.length) { toast('Önce bir sembol seçin'); return; }
    if (TPV.arac !== 'sec') tpArac('sec'); TPV.sec = null; CAD.sec = []; CAD.panoSec = null; TPV.secler = pl.semboller.map(function (q, i) { return T[q.t] && tpGorunur(q) ? i : -1; }).filter(function (i) { return i >= 0; }); tpSecAracYenile(); tpSecPanel(); tpKomut(TPV.secler.length + ' ' + Object.keys(T).map(function (t) { return window.TuelsanKat.TUR[t].ad.toLocaleLowerCase('tr'); }).join(' ve ') + ' seçildi · Shift + tık: seçimden çıkar · Esc: bırak'); tpCiz();
  }
  function tpSecIslem(act) {
    var pl = tpPlan(); if (!pl) return; if (act === 'tpSecSil' && (CAD.sec.length || TPV.pncrOto) && TPV.sec == null) { pncrSil(pl); return; } if (act === 'tpSecBirak') { pncrOtoSil(); CAD.sec = []; tpSecPanel(); } var S0 = (TPV.secler || []).filter(function (i) { return pl.semboller[i]; }); if (!S0.length && act !== 'tpSecBirak') return;
    if (act === 'tpSecBirak') { TPV.secler = []; tpSecAracYenile(); tpCiz(); return; }
    if (act === 'tpSecKopya') { tpArac('cad_copy'); return; }
    geriAdim();
    if (act === 'tpSecHizaY') { var y0 = pl.semboller[S0[0]].y; S0.forEach(function (i) { pl.semboller[i].y = y0; }); }
    else if (act === 'tpSecHizaX') { var x0 = pl.semboller[S0[0]].x; S0.forEach(function (i) { pl.semboller[i].x = x0; }); }
    else if (act === 'tpSecEsit' && S0.length > 2) { var Q = S0.map(function (i) { return pl.semboller[i]; }), yatay = Math.abs(Q[Q.length - 1].x - Q[0].x) >= Math.abs(Q[Q.length - 1].y - Q[0].y), k = yatay ? 'x' : 'y'; Q.sort(function (a, b) { return a[k] - b[k]; }); var a0 = Q[0][k], a1 = Q[Q.length - 1][k]; Q.forEach(function (q, j) { q[k] = +(a0 + (a1 - a0) * j / (Q.length - 1)).toFixed(2); }); }
    else if (act === 'tpSecSil') { S0.slice().sort(function (a, b) { return b - a; }).forEach(function (i) { tpSembolSil(pl, i); }); TPV.secler = []; }
    S0.forEach(function (i) { var q = pl.semboller[i]; if (q && q.buat) tpBuatIzle(pl, q); });
    TPV.sec = null; tpSecAracYenile(); tpDegisti();
  }
  // zayıf akım cihazının bağlı olduğu kutu (veri modelinde q.kutu = kutu sembolünün kimliği; boş = sistemin varsayılan kutusu)
  function tpKutuSec(pl, q, T0) {
    var K = window.TuelsanKat, Z0 = K.ZSIS[T0.sis]; if (!Z0) return '';
    var kut = (pl.semboller || []).filter(function (x) { return x !== q && x.id && Z0.kok.indexOf(x.t) >= 0; }); if (!kut.length) return '';
    return '<label class="agb-opak">Bağlı kutu <select data-tpkutu><option value="">Oto (en uygun)</option>' + kut.map(function (x, i) { return '<option value="' + esc(x.id) + '"' + (q.kutu === x.id ? ' selected' : '') + '>' + esc(K.TUR[x.t].kisa + ' ' + (i + 1) + ' · ' + K.TUR[x.t].ad) + '</option>'; }).join('') + '</select></label>';
  }
  // yangın algılama denetimi (kat.js yanginDenetim) ve yerleşim önerileri; cihaz listesi (kimlik, kutu, kablo)
  function tpYanginHtml(pl) {
    var K = window.TuelsanKat, Mi = tpMimari(pl), d = null; if (!Mi || !Mi.seg) return '';
    try { d = K.yanginDenetim(pl, Mi); } catch (e) { console.error(e); return ''; }
    var h = '';
    var var_ = (pl.semboller || []).some(function (q) { var T0 = K.TUR[q.t]; return T0 && T0.sis === 'yangin'; }) || (pl.semboller || []).some(function (q) { return q.t === 'yanpanel'; });
    h += '<h3 style="margin:0 0 6px">' + esc(pl.ad || 'Bu plan') + '</h3>';
    h += '<details class="acilir" style="margin-bottom:6px"><summary class="btn sm">Yangın cihazı öner ▾</summary><div class="acilir-ic"><button type="button" class="btn sm" data-act="tpYanOner" data-ne="dedektor" title="Her odaya mahal türüne göre (mutfak: ısı, ıslak hacim: yok) algılama yarıçapını sağlayan dedektör">Dedektör öner</button>' +
      '<button type="button" class="btn sm" data-act="tpYanOner" data-ne="buton" title="Kaçış kapılarının yanına (bina dışına ya da merdivene açılan) 1,2 m yükseklikte">İhbar butonu öner</button>' +
      '<button type="button" class="btn sm" data-act="tpYanOner" data-ne="siren" title="Hol / koridora; tahmini ses düzeyi yetmeyen odalara ek">Siren öner</button>' +
      '<button type="button" class="btn sm" data-act="tpYanOner" data-ne="cikis" title="Kaçış kapılarının üstüne">Çıkış armatürü öner</button></div></details>';
    if (TPV.yanOneri && TPV.yanOneri.plan === pl.id) h += tpOneriBant();
    if (!var_) return h + '<p class="note" style="margin:0">Planda yangın algılama cihazı yok. Öneri düğmeleriyle başlayabilir ya da araç çubuğundan elle yerleştirebilirsiniz.</p>';
    var tipAd = { duman: 'duman', isi: 'ısı', yok: 'dedektör konmaz' };
    h += '<div class="scroll"><table><thead><tr><th>Mahal</th><th class="n">Alan (m²)</th><th>Dedektör türü</th><th class="n">Dedektör</th><th class="n" title="Odanın algılama yarıçapı içinde kalan oranı (EN 54-14 6.5.2)">Kapsama</th><th class="n" title="Odanın en uzak noktasından en yakın ihbar butonuna yürüme (TS CEN/TS 54-14: ≤ 30 m)">Butona yürüme</th><th class="n" title="Tahmini siren düzeyi (EN 54-14 6.6: ≥ 65 dB(A), yatak odası ≥ 75)">Siren</th></tr></thead><tbody>' +
      d.ozet.oda.map(function (o) { return '<tr><td>' + esc(o.oda) + '</td><td class="n">' + sayi(o.A, 1) + '</td><td>' + tipAd[o.tip] + '</td><td class="n">' + o.dedektor + '</td><td class="n">' + (o.kapsam == null ? '—' : '%' + Math.round(o.kapsam * 100)) + '</td><td class="n">' + (o.buton == null ? '—' : o.buton === Infinity ? 'yol yok' : sayi(o.buton, 0) + ' m') + '</td><td class="n">' + (o.dB == null ? '—' : Math.round(o.dB) + ' dB') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    if (d.sorun.length) h += '<div class="kl tp-sorun" style="margin-top:8px">' + d.sorun.map(function (o) { return '<div class="k ' + (o.seviye === 'hata' ? 'KRİTİK' : 'UYARI') + '"><span class="g">' + esc({ mahal: 'Mahal', kapsam: 'Dedektör', buton: 'Buton', siren: 'Siren', cikis: 'Çıkış' }[o.tur] || o.tur) + '</span><span class="t">' + esc((o.oda ? o.oda + ': ' : '') + o.mesaj) + '</span><span class="d"><button type="button" class="btn sm" data-act="tpSorunGit" data-x="' + o.x.toFixed(2) + '" data-y="' + o.y.toFixed(2) + '">Göster</button></span></div>'; }).join('') + '</div>';
    else h += '<p class="note" style="margin:6px 0 0">Denetimde sorun bulunmadı.</p>';
    h += '<p class="note" style="margin:6px 0 0">Kurallar: dedektör algılama yarıçapı duman 6,2 m, ısı 4,5 m (EN 54-14 6.5.2); ihbar butonuna en çok 30 m yürüme (TS CEN/TS 54-14), montaj 1,1–1,3 m; siren ≥ 65 dB(A), uyuyan kişi ≥ 75 dB(A) (EN 54-14 6.6). Siren düzeyi tahminidir (100 dB @1 m, duvar başına −10 dB, varsayım). Mahal türü oda adından (varsayım). Kaynaklar: Proje → Teknik kurallar.</p>';
    return h;
  }
  function tpCihazListeHtml(pl) {
    var K = window.TuelsanKat, L = []; try { L = K.zayifBaglantilar(pl, tpMimari(pl), { kablo: tpZKablo() }); } catch (e) { console.error(e); return ''; }
    if (!L.length) return '';
    var kAd = {}, sayac = {}; (pl.semboller || []).forEach(function (q) { var T0 = K.TUR[q.t]; if (T0 && T0.kutu && q.id) { sayac[q.t] = (sayac[q.t] || 0) + 1; kAd[q.id] = T0.kisa + ' ' + sayac[q.t]; } }); kAd.pano = 'Elektrik panosu';
    var Z = S.R && S.R.planZayif, oda = window.TuelsanKat.odalar(tpMimari(pl)), Mi = tpMimari(pl);
    var odaAd = function (c) { var Zg = Mi._odaIz; if (!Zg) return ''; var i = Math.floor((c.x - Zg.ox) / Zg.res), j = Math.floor((c.y - Zg.oy) / Zg.res); var e = i >= 0 && j >= 0 && i < Zg.nx && j < Zg.ny ? Zg.et[j * Zg.nx + i] : -1; var o = oda.filter(function (x) { return x.i === e; })[0]; return o ? o.isim : ''; };
    var say = {}; L.forEach(function (c) { var k = c.t; say[k] = (say[k] || 0) + 1; });
    var h = '<details class="panel" style="margin-top:12px"><summary><h3>Zayıf akım cihaz listesi (' + L.length + ')</h3></summary>' +
      '<p class="note" style="margin:0 0 8px">Her cihazın kalıcı kimliği, mahalli, bağlı olduğu kutu ve kablosu. Kutu, cihaz seçilince "Bağlı kutu" ile değiştirilebilir. Toplam: ' + Object.keys(say).map(function (k) { return say[k] + ' ' + K.TUR[k].ad.toLocaleLowerCase('tr'); }).join(', ') + '.</p>' +
      '<div class="scroll"><table><thead><tr><th>Kimlik</th><th>Cihaz</th><th>Mahal</th><th>Sistem</th><th>Bağlı kutu</th><th>Kablo</th><th class="n">Kablo boyu (m)</th><th>Şemada</th></tr></thead><tbody>' +
      L.map(function (c) { var iz = c.id && Z && Z.sembol && Z.sembol[c.id], ab = iz && V.aboneBul(S.P, iz.abone);
        return '<tr><td><code>' + esc(c.id || '—') + '</code></td><td>' + esc(K.TUR[c.t].ad) + '</td><td>' + esc(odaAd(c)) + '</td><td>' + esc(c.sisAd) + '</td><td>' + esc(c.sis === 'kutu' ? '—' : (kAd[c.kutu] || c.kutuAd || '—') + (c.secili ? ' (seçildi)' : '')) + '</td><td>' + esc(c.kablo || '') + '</td><td class="n">' + (c.L == null ? '—' : sayi(c.L, 1)) + '</td><td>' + esc(ab ? (ab.ad || '') + (iz.kat ? ' · ' + iz.kat : '') : '—') + '</td></tr>'; }).join('') +
      '</tbody></table></div></details>';
    return h;
  }
  function tpSecPanel() {
    var el = $('#tpSecim'); if (!el) return; if (TPV.arac === 'linyele') { linPanelYaz(); return; } if (TPV.arac === 'cogalt') { cogPanelYaz(); return; } setTimeout(boyaYaz, 0);
    var pl = tpPlan(), q = pl && TPV.sec != null ? pl.semboller[TPV.sec] : null;
    if (pl && !q && cadM()) { var ch = cadPanelHtml(pl); if (ch) { el.innerHTML = ch; cadPanelBagla(el, pl); return; } }
    if (!q) { el.innerHTML = ''; return; }
    var K = window.TuelsanKat, T0 = K.TUR[q.t];
    if (T0.g === 'zayif') {
      var zh0 = K.zayifHatlar(pl, tpMimari(pl), { kablo: tpZKablo() }), zh = zh0.filter(function (z) { return z.kok === q || (z.cihazlar || []).some(function (c) { return c.id && c.id === q.id; }); });
      if (!zh.length) zh = zh0.filter(function (z) { return z.sis === T0.sis; });
      var iz = q.id && S.R && S.R.planZayif && S.R.planZayif.sembol[q.id], izA = iz && V.aboneBul(S.P, iz.abone), izAl = iz && iz.alt && izA ? (izA.altPanolar || []).filter(function (x) { return x.uid === iz.alt; })[0] : null;
      el.innerHTML = '<div class="agb-arac" style="margin-top:8px"><span class="note" style="margin:0">Seçili: <b>' + esc(T0.ad) + '</b>' + (izA ? ' · <b>' + esc(izAl ? izAl.ad : izA.ad) + '</b>' + (iz.kat ? ' (' + esc(iz.kat) + ')' : '') + ' · kolon şemasında ' + esc(izAl ? izAl.ad : izA.ad) + ' satırı' : '') + (T0.sis === 'kutu' ? ' · bağlanan: ' + (zh.map(function (z) { return z.ad + ' (' + z.cihaz + ')'; }).join(', ') || 'yok') : T0.sis === 'acil' ? ' · aydınlatma linyesinden beslenir; zayıf akım hattı yok' : zh[0] ? ' · ' + esc(zh[0].ad) + ' hattı → ' + esc(zh[0].kokAd || 'kutu yok') + ' · ' + esc(zh[0].kablo) : '') + '</span>' +
        tpKutuSec(pl, q, T0) + '<button class="btn sm" data-act="tpBenzer" type="button" title="Plandaki aynı tür sembollerin hepsini seçer">Benzerini seç</button><button class="btn sm dan" data-act="tpSecSil" type="button">Sil</button></div>';
      var ks = el.querySelector('[data-tpkutu]'); if (ks) ks.addEventListener('change', function () { geriAdim(); if (ks.value) q.kutu = ks.value; else delete q.kutu; tpDegisti(); });
      return;
    }
    var L1 = tpLinyeler(pl), enb = L1.reduce(function (m, l) { return Math.max(m, l.no); }, 0);
    el.innerHTML = (typeof q.l === 'number' ? linBilgiHtml(pl, q.l) : '') + '<div class="agb-arac" style="margin-top:8px">' + (tpTurSec([q]) || '<span class="note" style="margin:0">Seçili: <b>' + esc(window.TuelsanKat.TUR[q.t].ad) + '</b></span>') +
      '<label class="agb-opak">Linye <select data-tpsl>' + (typeof q.l !== 'number' || linElle(pl) ? '<option value=""' + (typeof q.l !== 'number' ? ' selected' : '') + '>Linyesiz</option>' : '') + L1.map(function (l) { return '<option value="' + l.no + '"' + (l.no === q.l ? ' selected' : '') + '>L' + l.no + '</option>'; }).join('') + '<option value="' + (enb + 1) + '">Yeni linye (L' + (enb + 1) + ')</option></select></label>' +
      (T0.g === 'isik' ? '<label class="agb-opak" title="Boşsa plandaki aydınlatma gücü">Güç (W) <input data-tpw class="num" style="width:5em" inputmode="decimal" value="' + esc(q.W || '') + '" placeholder="' + esc(pl.isikW || 100) + '"></label>' +
        '<label class="agb-opak" title="Avize gibi çok lambalı armatürde lamba sayısı; güç = adet × W, tip yazısı N3x20W">Lamba adedi <input data-tpadet class="num" style="width:3.5em" inputmode="numeric" value="' + esc(q.adet || '') + '" placeholder="' + (q.t === 'avize' ? 2 : 1) + '"></label>' : T0.g === 'cihaz' ? '<label class="agb-opak" title="Boşsa programın önerdiği güç; etiket değerini yazın">Güç (W) <input data-tpw class="num" style="width:5em" inputmode="decimal" value="' + esc(q.W || '') + '" placeholder="' + T0.w + '"></label>' : '') +
      '' + (ldM().armatur(q) ? '<button class="btn sm" data-act="armOrtala" type="button" title="Bu odadaki armatürleri en verimli yerlerine taşır">Odada ortala</button>' : '<button class="btn sm" data-act="karsiKoy" type="button" title="Aynısını duvarın öbür yüzüne tam simetrik koyar (K)">Karşı yüze koy</button>') + '<button class="btn sm" data-act="cogalt" type="button" title="Bu sembolü duvar boyunca eşit aralıkla dizer">Çoğalt</button><button class="btn sm" data-act="tpBenzer" type="button" title="Plandaki aynı tür sembollerin hepsini seçer">Benzerini seç</button><button class="btn sm dan" data-act="tpSecSil" type="button">Sil</button></div>';
    tpTurBagla(el, pl, [q]); var sl = el.querySelector('[data-tpsl]'); sl.addEventListener('change', function () { geriAdim(); V.kimlikVer(S.P); var X = linM(), no = +sl.value || null; if (no === (q.l || null)) return; if (!no) { if (X.cikar(pl, [q]).atlanan) toast('Sembol elle çizilmiş hatta bağlı: önce hattını silin'); } else if (linElle(pl) || typeof q.l !== 'number' || X.manuelMi(pl, no)) linSonuc(linDene(pl, function () { return X.tikla(pl, tpMimari(pl), [q], no); })); else if (!X.uyar(pl, q, no)) { toast(X.uymaz(pl, q, no)); } else { q.l = no; q.lel = 1; } tpDegisti(); });
    // v145: armatür gücü ve lamba adedi (avize)
    var iw = el.querySelector('[data-tpw]'), ia = el.querySelector('[data-tpadet]');
    if (iw) iw.addEventListener('change', function () { geriAdim(); var v = parseFloat(String(iw.value).replace(',', '.')); if (v > 0) q.W = v; else delete q.W; tpDegisti(); });
    if (ia) ia.addEventListener('change', function () { geriAdim(); var v = Math.round(+ia.value); if (v > 1 || v === 1 && q.t === 'avize') q.adet = v; else delete q.adet; tpDegisti(); });
  }
  // güzergâh: elle noktalar, alternatif, uzunluk dökümü, yükleme tablosuyla tutarlılık
  function tpRotaPanel(pl, L1) {
    var rotali = L1.filter(function (l) { return l.rota; }); if (!rotali.length) return '';
    var A = TPV.alt && TPV.alt.plan === pl.id ? TPV.alt : null;
    var h = '<h3 style="margin:16px 0 6px">Güzergâh</h3><div class="scroll"><table class="tp-rota"><thead><tr><th>Linye</th><th class="n" title="Duvar kenarı (ya da tavan) boyunca yatay güzergâh">Yatay</th><th class="n" title="Sorti ve pano ile güzergâh arasındaki kısa bağlantılar">Bağlantı</th><th class="n" title="Pano çıkışı (kat yüksekliği − 1,6 m)">Pano çıkışı</th><th class="n" title="Her sortiye iniş; ara sortide gidiş-dönüş iki kez">İniş/çıkış</th><th class="n">Kat geçişi</th><th class="n">Pay</th><th class="n">Toplam (m)</th><th class="n">Dönüş</th><th></th></tr></thead><tbody>' +
      rotali.map(function (l) { var d = l.dokum, nN = window.TuelsanKat.rotaNoktalari(pl, l.no).length;
        var bt = '';   // v176: "Alternatif / Birincile dön / noktayı sil" arayüzü kaldırıldı (otomatik güzergâh algoritması kat.js'te duruyor); güzergâhı kullanıcı çizer
        return '<tr><td><b style="color:' + l.renk[0] + '">L' + l.no + '</b>' + (l.rota.alternatifSecili ? ' <span class="chip">alternatif</span>' : '') + (nN ? ' <span class="chip">elle</span>' : '') + '</td><td class="n">' + sayi(d.yatay, 1) + '</td><td class="n">' + sayi(d.baglanti, 1) + '</td><td class="n">' + sayi(d.panoCikis, 1) + '</td><td class="n">' + sayi(d.inisler, 1) + '</td><td class="n">' + sayi(d.katGecisi, 1) + '</td><td class="n">' + sayi(d.pay, 1) + '</td><td class="n"><b>' + sayi(l.L, 1) + '</b></td><td class="n">' + l.rota.donus + '</td><td style="white-space:nowrap">' + bt + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      (pl.stil === 'proje' ? '<p class="note" style="margin:6px 0 0">Proje stili: güzergâh hol demeti ve oda içi kurallarından otomatik çıkar. Elle güzergâh noktası ve alternatif güzergâh Serbest stildedir; proje stilinde buatı taşıyarak düzeltin.</p>' : '') + '<p class="note" style="margin:6px 0 0">Toplam = (yatay + bağlantı + pano çıkışı + iniş/çıkışlar + kat geçişi) × (1 + pay). Gerilim düşümünde kullanılan uzunluk (ΔU boyu) panodan güzergâh üzerinden en uzak sortiye olan yoldur ve yükleme tablosuna "mesafe" olarak aktarılır. Kat yüksekliği ' + sayi(rotali[0].dokum.H, 2) + ' m.</p>';
    if (A && A.r) {
      var r = A.r, fark = r.fark;
      h += '<div class="banner" style="margin-top:8px"><b>L' + A.no + ' için alternatif güzergâh</b> (planda turuncu kesikli): yatay ' + sayi(r.yatay, 1) + ' m, mevcut ' + sayi(r.mevcut, 1) + ' m (' + (fark >= 0 ? '+' : '') + sayi(fark, 1) + ' m), dönüş ' + r.donus + ' / ' + r.mevcutDonus + ', mevcut güzergâhla ortak kısım %' + Math.round(r.ortak * 100) + '.' +
        (r.ortak > 0.85 ? ' Belirgin farklı bir yol bulunamadı.' : '') + ' <button type="button" class="btn sm pri" data-act="tpAltUygula">Alternatifi kullan</button> <button type="button" class="btn sm" data-act="tpAltKapat">Kapat</button></div>';
    }
    var fk = tpAktarFark(pl, L1);
    if (fk.length) h += '<div class="banner warn" style="margin-top:8px"><b>Plan yükleme tablosundan farklı.</b> ' + esc(fk.join(' · ')) + '. Plan aktarıldıktan sonra değişmiş: gerilim düşümü hesabı eski uzunlukla yapılıyor. "Yükleme tablosuna aktar" ile güncelleyin.</div>';
    return h;
  }
  // plandan aktarılmış satırlar (linyeHat) ile planın şimdiki linyeleri: mesafe (ΔU boyu), sorti, güç karşılaştırması
  function tpAktarFark(pl, L1) {
    if (!pl.linyeHat) return [];
    var h = V.hedefCoz(S.P, pl.hedef); if (!h) return [];
    var pano = h.al || h.a, sat = {}, out = []; (pano.hatlar || []).forEach(function (x) { if (x.uid) sat[x.uid] = x; });
    (L1 || tpLinyeler(pl)).filter(function (l) { return l.tur !== 'bos'; }).forEach(function (l) {
      var u = pl.linyeHat[l.no], x = u && sat[u]; if (!x) { if (u) out.push('L' + l.no + ' tabloda yok'); else out.push('L' + l.no + ' aktarılmamış'); return; }
      var m = +x.mesafe, mY = Math.ceil(l.Lu); if (m && Math.abs(m - mY) > Math.max(1, 0.1 * mY)) out.push('L' + l.no + ' mesafe ' + m + ' → ' + mY + ' m');
      if (String(x.adet) !== String(l.sorti)) out.push('L' + l.no + ' sorti ' + x.adet + ' → ' + l.sorti);
    });
    Object.keys(pl.linyeHat).forEach(function (no) { if (!L1.some(function (l) { return String(l.no) === String(no); })) out.push('L' + no + ' planda artık yok'); });
    return out;
  }
  function tpYan() {
    var el = $('#tpLinye'); if (!el) return;
    var pl = tpPlan(); if (!pl) { el.innerHTML = ''; return; }
    try { tpOtoAktar(pl); } catch (e) { console.error(e); } tpAktarSerit();
    var L1 = tpLinyeler(pl), uy = [];
    if (!pl.pano) uy.push('Panonun yeri işaretlenmemiş: uzunluklar ilk sembolden hesaplanıyor.');
    L1.forEach(function (l) { l.uyari.forEach(function (u) { uy.push('L' + l.no + ': ' + u); }); });
    var isikL = L1.filter(function (l) { return l.tur === 'isik'; }).length, hdX = tpHedef(pl), hdC = hdX ? ((S.R && S.R.aboneler && S.R.aboneler[hdX.i]) || {}).cins : '';
    if (isikL === 1 && hdC === 'KONUT' && hdX && !hdX.al) uy.push('Konutta tek aydınlatma linyesi var: Elektrik İç Tesisleri Yönetmeliği md. 52 konutlarda en az iki aydınlatma linyesi ister.');
    var top = L1.reduce(function (a, l) { return a + l.L; }, 0), say = { priz: 0, isik: 0 }; L1.forEach(function (l) { say.priz += l.say.priz + l.say.priz3; say.isik += l.say.isik; });
    var h = '<div class="kpis"><div class="kpi"><b>Linye</b><span>' + L1.length + '</span></div><div class="kpi"><b>Priz sorti</b><span>' + say.priz + '</span></div><div class="kpi"><b>Işık sorti</b><span>' + say.isik + '</span></div><div class="kpi"><b>Toplam kablo</b><span>' + sayi(top, 0) + ' m</span></div></div>';
    h += '<div class="scroll" style="margin-top:10px"><table><thead><tr><th>Linye</th><th>Tür</th><th class="n">Sorti</th><th class="n">Güç (W)</th><th class="n" title="Panodan en uzak sortiye: gerilim düşümünde kullanılır">ΔU boyu (m)</th><th class="n" title="Linyenin toplam kablo uzunluğu (inişler ve %' + (pl.pay === '' || pl.pay == null ? 10 : pl.pay) + ' pay dahil)">Kablo (m)</th></tr></thead><tbody>' +
      L1.map(function (l) { return '<tr><td><b style="color:' + l.renk[0] + '">L' + l.no + '</b></td><td>' + esc(l.tur === 'cihaz' ? l.ac : l.tur === 'isik' ? 'Aydınlatma' : l.tur === 'priz3' ? 'Trifaze priz' : 'Priz') + '</td><td class="n">' + l.sorti + '</td><td class="n">' + (l.guc === '' ? sayi(l.sorti * 300) : sayi(l.guc)) + '</td><td class="n">' + sayi(l.Lu, 1) + '</td><td class="n">' + sayi(l.L, 1) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    if (L1.some(function (l) { return l.tur !== 'bos'; })) h += '<div class="row" style="margin-top:8px"><button type="button" class="btn sm" data-act="pkPdf" title="Hangi sigorta hangi odayı besliyor: pano kapağına yapıştırılacak liste ve kesilecek sigorta etiketleri">Pano kapağı listesi (PDF)</button></div>';
    if (uy.length) h += '<ul class="note" style="margin:8px 0 0;padding-left:18px">' + uy.map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('') + '</ul>';
    h += tpRotaPanel(pl, L1);
    var ZH = window.TuelsanKat.zayifHatlar(pl, tpMimari(pl), { kablo: tpZKablo() }), zuy = [];
    if (ZH.length) {
      h += '<h3 style="margin:16px 0 6px">Zayıf akım hatları</h3><div class="scroll"><table><thead><tr><th>Sistem</th><th>Bağlandığı</th><th>Kablo</th><th class="n">Cihaz</th><th class="n">Hat</th><th class="n" title="İnişler ve kablo payı dahil">Kablo (m)</th></tr></thead><tbody>' +
        ZH.map(function (z) { z.uyari.forEach(function (u) { zuy.push(z.ad + ': ' + u); }); return '<tr><td><b style="color:' + z.renk[0] + '">' + esc(z.ad) + '</b></td><td>' + esc(z.kokAd || '—') + '</td><td>' + esc(z.kablo) + '</td><td class="n">' + z.cihaz + '</td><td class="n">' + (z.topo === 'yildiz' ? z.hat + ' (yıldız)' : 'seri') + '</td><td class="n">' + sayi(z.L, 1) + '</td></tr>'; }).join('') + '</tbody></table></div>';
      if (zuy.length) h += '<ul class="note" style="margin:8px 0 0;padding-left:18px">' + zuy.map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('') + '</ul>';
      h += '<p class="note" style="margin:6px 0 0">Bu cihazlar zayıf akım kolon şemasına bağlı panonun (' + esc(tpAboneAd(pl) || '—') + ') satırından aktarılır; karşılaştırma Zayıf akım sekmesinde.</p>';
      h += tpCihazListeHtml(pl);
    }
    pjSonuc();
    var ab = tpHedef(pl);
    h += '<div class="row" style="margin-top:12px;flex-wrap:wrap;gap:8px"><button class="btn sm' + (TPV.onay ? ' dan' : ' pri') + '" data-act="tpAktar" type="button"' + (!L1.length || !ab ? ' disabled' : '') + '>' + (TPV.onay ? 'Onayla: ' + esc(tpAboneAd(pl)) + ' yükleme tablosu değişecek' : 'Yükleme tablosuna aktar → ' + esc(tpAboneAd(pl) || 'abone seçin')) + '</button>' +
      '<label class="chk" id="tpOtoEt" title="' + 'Çizim değişince yükleme tablosu ve icmal de değişir' + '"><input type="checkbox" data-act="tpOtoAktar"' + (pl.otoAktar ? ' checked' : '') + (ab ? '' : ' disabled') + '> Plan değişince otomatik aktar</label></div>' +
      '<p class="note" style="margin:6px 0 0">' + (pl.linyeHat
        ? 'Yeniden aktarımda sorti ve mesafe plandan gelir. Tabloda elle girdiğiniz sigorta, açıklama, güç, eğri ve faz korunur; elle eklediğiniz satırlar silinmez.'
        : 'İlk aktarımda ' + esc(tpAboneAd(pl) || 'abonenin') + ' linyeleri plandakilerle değiştirilir (alt pano linyeleri korunur); mesafe sütununa ΔU boyu yazılır.') +
      (pl.otoAktar ? ' <b>Otomatik aktarım açık:</b> plana sembol eklediğinizde ya da sildiğinizde yükleme tablosu ve icmal kendiliğinden güncellenir.' : '') + '</p>';
    el.innerHTML = h;
  }
  function tpAktar() {
    var pl = tpPlan(), hd = pl && tpHedef(pl), ab = hd && hd.o; if (!ab) return;
    if (!TPV.onay) { TPV.onay = true; tpYan(); setTimeout(function () { TPV.onay = false; tpYan(); }, 6000); return; }
    TPV.onay = false; geriAdim();
    var n = tpAktarUygula(pl, ab);
    hesapla(); kaydetPlanla(); tpYan(); toast(tpAboneAd(pl) + ': ' + n + ' linye yükleme tablosuna aktarıldı' + (linSay(pl) ? ' · Dikkat: ' + linSay(pl) + ' linyesiz sembol tabloya girmedi' : ''));
  }
  // plan linyesi ↔ yükleme tablosu satırı kalıcı kimlikle bağlı: yeniden aktarımda aynı linye aynı satır kimliğini korur.
  // v163: yeniden aktarımda (plan daha önce aktarıldıysa)
  //  - sorti, mesafe plandan gelir;
  //  - sigorta elle girildiyse korunur (plan sigorta vermez);
  //  - açıklama, güç, eğri, faz: son aktarımdan sonra tabloda elle değiştirildiyse korunur (pl.aktarIz = son aktarılan plan değerleri);
  //  - bu plana ait olmayan satırlar (elle eklenen, başka plan) silinmez, sona eklenir.
  // İlk aktarım eskisi gibi: tablodaki satırlar plandakilerle değiştirilir.
  var TP_IZ = ['aciklama', 'guc', 'egri', 'faz'];
  function tpAktarUygula(pl, ab) {
    var ilk = !pl.linyeHat, iz = pl.aktarIz || {}, eski = {}, eskiSat = {};
    (ab.hatlar || []).forEach(function (h) { if (h.plan === pl.id && h.planLinye != null && h.uid) { eski[h.planLinye] = h.uid; eskiSat[h.uid] = h; } });
    var yeniIz = {}, yeni = window.TuelsanKat.hatlar(pl, {}, tpMimari(pl)).map(function (h) {
      h.plan = pl.id; h.uid = eski[h.planLinye] || V.kimlik('h');
      var z = {}; TP_IZ.forEach(function (f) { z[f] = h[f] == null ? '' : String(h[f]); }); yeniIz[h.uid] = z;
      var o = eskiSat[h.uid], oz = iz[h.uid];
      if (o && !ilk) {
        if (String(o.sigorta || '').trim()) h.sigorta = o.sigorta;
        if (oz) TP_IZ.forEach(function (f) { var ov = o[f] == null ? '' : String(o[f]); if (ov !== oz[f]) h[f] = o[f]; });
      }
      return h;
    });
    var diger = (ab.hatlar || []).filter(function (h) { return ilk ? h.plan && h.plan !== pl.id && tpVeri().planlar.some(function (p) { return p.id === h.plan; }) : h.plan !== pl.id; });   // v245: aynı aboneye bağlı öbür planın satırları ilk aktarımda da kalır
    ab.hatlar = yeni.concat(diger);
    pl.linyeHat = {}; yeni.forEach(function (h) { pl.linyeHat[h.planLinye] = h.uid; });
    pl.aktarIz = yeniIz;
    return yeni.length;
  }
  // v163: otomatik aktarım. Plan bir kez elle aktarıldıysa ve seçenek açıksa, plandaki sorti / güç / mesafe tablodan farklıysa sessizce aktarır.
  function tpOtoGerek(pl, ab) {
    var sat = {}; (ab.hatlar || []).forEach(function (h) { if (h.uid) sat[h.uid] = h; });
    var P = window.TuelsanKat.hatlar(pl, {}, tpMimari(pl)), iz = pl.aktarIz || {};
    if (P.length !== Object.keys(pl.linyeHat).length) return true;
    return P.some(function (h) {
      var u = pl.linyeHat[h.planLinye], x = u && sat[u]; if (!x) return true;
      if (String(x.adet) !== String(h.adet) || String(x.mesafe) !== String(h.mesafe)) return true;
      var z = iz[u]; return !z || z.guc !== String(h.guc == null ? '' : h.guc) || z.aciklama !== String(h.aciklama == null ? '' : h.aciklama) || z.faz !== String(h.faz == null ? '' : h.faz) || z.egri !== String(h.egri == null ? '' : h.egri);
    });
  }
  // v245 (kullanıcı isteği): çizim yükleme tablosuna ve icmale kendiliğinden geçer. Elle doldurulmuş tablo sorulmadan değişmez: çizimin üstünde uyarı ve Aktar düğmesi çıkar.
  // Dönüş: { d: 'bos' | 'aboneyok' | 'sor' | 'fark' | 'kapali' | 'oto', n: plandaki linye, elle: tablodaki elle girilmiş satır, linyesiz }
  function tpAktarDurum(pl) {
    var r = { d: 'bos', n: 0, elle: 0, linyesiz: 0 }; if (!pl || !(pl.semboller || []).length) return r; var no = {}; pl.semboller.forEach(function (q) { if (typeof q.l === 'number') no[q.l] = 1; }); r.n = Object.keys(no).length; r.linyesiz = linSay(pl); if (!r.n && !pl.linyeHat) return r;
    var hd = tpHedef(pl), ab = hd && hd.o; if (!ab) { r.d = 'aboneyok'; return r; } if (pl.otoAktar === false) { r.d = 'kapali'; return r; }
    if (pl.linyeHat) { r.d = pl.otoAktar && tpMimari(pl) ? 'oto' : tpOtoGerek(pl, ab) ? 'fark' : 'oto'; return r; }
    var L = (ab.hatlar || []).filter(function (h) { return !h.plan; }), sade = function (H) { return JSON.stringify(H.map(function (h) { return [h.aciklama || '', String(h.adet == null ? '' : h.adet), String(h.guc == null ? '' : h.guc), String(h.sigorta || ''), String(h.mesafe || '')]; })); };
    if (L.length && (hd.al || sade(L) !== sade(tipikDaire('').hatlar))) { r.d = 'sor'; r.elle = L.length; return r; } r.d = tpMimari(pl) && pl.pano ? 'oto' : 'sor'; return r;
  }
  function tpOtoAktar(pl) {
    var D = tpAktarDurum(pl); if (D.d !== 'oto' || !tpMimari(pl)) return false;
    var ab = tpHedef(pl).o, ilk = !pl.linyeHat; if (!ilk && !tpOtoGerek(pl, ab)) return false;
    var n = tpAktarUygula(pl, ab); pl.otoAktar = true; hesapla(); kaydetPlanla();
    if (ilk) toast(tpAboneAd(pl) + ': çizim yükleme tablosuna ve icmale aktarıldı (' + n + ' linye). Bundan sonra kendiliğinden güncellenir');
    return true;
  }
  function tpAktarSerit() {
    var el = $('#tpAktarDurum'), pl = tpPlan(); if (!el) return; if (!pl || tpAkim() === 'zayif') { el.innerHTML = ''; return; } var D; try { D = tpAktarDurum(pl); } catch (e) { console.error(e); return; } var ad = esc(tpAboneAd(pl) || ''), ek = D.linyesiz ? ' <b>' + D.linyesiz + ' linyesiz sembol</b> tabloya girmez: "Otomatik linyele"ye basın.' : '';
    var dg = function (t) { return ' <button type="button" class="btn sm pri" data-act="tpAktarHemen">' + t + '</button>'; }, u = function (m) { return '<span class="chip warn">tabloda değil</span> ' + m; };
    var hs = 0, X9 = linM(); try { hs = X9.kopukSem(pl).length + X9.karisik(pl).length + X9.soluk(pl).length; } catch (e) { console.error(e); }
    el.innerHTML = (hs ? '<div id="tpHatSorun" style="margin-bottom:6px"><span class="chip warn">hat sorunu</span> ' + hs + ' sembol linyesine bağlı değil ya da yanlış linyede. <button type="button" class="btn sm pri" data-act="linBagla">Hepsini düzelt</button></div>' : '') + (D.d === 'bos' ? 'Sembolleri koyup linyeleyince yükleme tablosu ve icmal kendiliğinden dolar.' : D.d === 'aboneyok' ? u('Çizim yükleme tablosuna geçmiyor: projede abone yok.' + dg('Abone ekle ve aktar')) :
      D.d === 'sor' ? u('Çizim henüz yükleme tablosunda değil. ' + (D.elle ? '<b>' + ad + '</b> tablosundaki ' + D.elle + ' satırın yerine plandaki ' + D.n + ' linye gelir.' : !pl.pano ? 'Pano yeri işaretlenmemiş, uzunluklar yaklaşık olur.' : '') + dg('Yükleme tablosuna aktar') + ek) :
      D.d === 'fark' ? '<span class="chip warn">farklı</span> <b>' + ad + '</b> yükleme tablosu çizimle aynı değil.' + dg('Tabloyu güncelle') + ek :
      D.d === 'kapali' ? 'Otomatik aktarım kapalı.' + dg('Aç ve aktar') :
      '<span class="chip ok">güncel</span> ' + ad + ' yükleme tablosu ve icmal çizimle birlikte değişir (' + D.n + ' linye).' + ek + ' <button type="button" class="btn sm" data-act="tpTabloAc">Yükleme tablosunu aç</button>');
  }
  function tpAktarHemen() {
    var pl = tpPlan(); if (!pl) return; geriAdim(); var yeniAb = !tpHedef(pl); if (yeniAb) { var abs = S.P.aboneler = S.P.aboneler || []; if (abs.length) pl.hedef = ''; else { var y = tipikDaire(pl.ad || 'Daire 1'); y.hatlar = []; abs.push(y); V.kimlikVer(S.P); pl.hedef = y.uid; } }
    var hd = tpHedef(pl); if (!hd) return; var n = tpAktarUygula(pl, hd.o); pl.otoAktar = true; hesapla(); if (yeniAb) { kaydetPlanla(); render(); } else tpDegisti(); toast(tpAboneAd(pl) + ': ' + n + ' linye yükleme tablosuna ve icmale aktarıldı · Ctrl+Z geri alır');
  }
  // v149: proje stili çizim profili (plan başına pl.profil; boş alan = varsayılan). "Varsayılanım yap" kullanıcıya ait (S.M.cizimProfil), yeni planlara uygulanır.
  function tpProfilDolu(pr) { return !!pr && Object.keys(pr).some(function (k) { var v = pr[k]; return v && typeof v === 'object' ? tpProfilDolu(v) : v != null && String(v).trim() !== ''; }); }
  // v150: adsız odaya ad. Ad, odanın içindeki bir noktaya kullanıcı yazısı olarak temizleme ayarına yazılır (mimari değişmez).
  // Aydınlatma hesabındaki bağlı satır yeni anahtara taşınır; satırdaki mahal adı eski oda adıysa o da güncellenir.
  function tpOdaAdVer(pl, i, ad) {
    var O0 = tpOdalar(pl), o = O0[i]; if (!o) return; geriAdim();
    var T = tpTemiz(pl);
    T.odaAd = (T.odaAd || []).filter(function (q) { return !(q.x === o.ic[0] && q.y === o.ic[1]); });
    if (String(ad || '').trim()) T.odaAd.push({ x: o.ic[0], y: o.ic[1], s: String(ad).trim() });
    if (!T.odaAd.length) delete T.odaAd;
    // adsız odaların "Mahal n" numaraları kayabilir: bütün odaların eski → yeni anahtarı (odanın iç noktasıyla) eşlenir
    var eski = {}; O0.forEach(function (q) { eski[q.ic.join(',')] = { a: q.anahtar, ad: tpOdaAd(pl, q) }; });
    var yeni = {}; tpOdalar(pl).forEach(function (q) { var e = eski[q.ic.join(',')]; if (e) yeni[e.a] = { a: q.anahtar, ad: tpOdaAd(pl, q), eskiAd: e.ad }; });
    (S.P.aydinlatma || []).forEach(function (m) { var k = /^plan:([^:]+):(.+)$/.exec(m.kaynak || ''); if (!k || k[1] !== pl.id || !yeni[k[2]]) return; var y = yeni[k[2]]; m.kaynak = 'plan:' + pl.id + ':' + y.a; if (m.mahal === y.eskiAd) m.mahal = y.ad; });
    tpTemizDegisti();
  }
  // v152: tesisat planı denetimi (kat.js denetim); mevzuat değerleri ve kaynakları kurallar.js tablolarından
  function tpDenetim(pl) {
    var K = window.TuelsanKat, T = H.KURAL.TABLOLAR, hd = tpHedef(pl), R = S.R, Ra = hd && R && R.aboneler ? R.aboneler[hd.i] : null;
    var cins = ((S.P.aboneler || [])[hd ? hd.i : -1] || {}).cins || 'KONUT';
    return K.denetim(pl, tpMimari(pl), { sorti: T['linye.sorti'].deger, kaynakSorti: T['linye.sorti'].kaynak, minIsikLinye: T['aydinlatma.konut.linye'].deger, kaynakIsikLinye: T['aydinlatma.konut.linye'].kaynak,
      wm2: T['aydinlatma.min.wm2'].deger, kaynakWm2: T['aydinlatma.min.wm2'].kaynak, konut: hd ? cins === 'KONUT' : false,
      aktarimFark: pl.linyeHat ? tpAktarFark(pl, tpLinyeler(pl)) : (hd ? ['plan yükleme tablosuna aktarılmamış'] : null),
      hesapliOda: function (o) { var m = tpAydSatir(pl, o), r = m && R && R.aydin ? R.aydin.satirlar.filter(function (q) { return q.i === S.P.aydinlatma.indexOf(m); })[0] : null; return !!(r && r.tamam); } });
  }
  function tpDenetimHtml(yalniz) {   // yalniz (v160): yalnız bu plan sıraları (Tesisat planı sekmesindeki Denetim sekmesi)
    var t = (S.P.tplan || {}).planlar || []; if (!t.length) return '';
    var REN = { 'KRİTİK': 'bad', 'UYARI': 'warn', 'BİLGİ': 'info', 'UYGUN': 'ok' }, SR = { 'KRİTİK': 0, 'UYARI': 1, 'BİLGİ': 2, 'UYGUN': 3 };
    return (yalniz ? '' : '<p class="tp-alt" style="margin-top:22px">Tesisat planı denetimi</p>') + t.map(function (pl, pi) { if (yalniz && yalniz.indexOf(pi) < 0) return '';
      var D; try { D = tpDenetim(pl); } catch (e) { console.error(e); return ''; }
      var oe = oeHtml(pl, pi); if (oe.say != null) D = D.filter(function (d) { return d.seviye === 'UYGUN' || !/^(oda\.isik|oda\.priz|plan\.linyesiz)$/.test(d.kod); });   // bu üçünü oda oda liste yeriyle birlikte söyler
      D = D.slice().sort(function (a, b) { return SR[a.seviye] - SR[b.seviye]; });
      var say = function (sv) { return D.filter(function (d) { return d.seviye === sv; }).length; };
      return '<details class="panel" style="margin-top:10px" data-denetim="' + pi + '"' + (say('KRİTİK') || say('UYARI') || oe.say || TPV.fark && TPV.fark.plan === pl.id || TPV.say && TPV.say.plan === pl.id ? ' open' : '') + '><summary><b>' + esc(pl.ad || ('Plan ' + (pi + 1))) + '</b> <span class="note">' + [['KRİTİK', 'kritik'], ['UYARI', 'uyarı'], ['BİLGİ', 'bilgi']].map(function (x) { return say(x[0]) ? say(x[0]) + ' ' + x[1] : ''; }).filter(Boolean).join(' · ') + (say('KRİTİK') + say('UYARI') + say('BİLGİ') ? '' : 'hepsi uygun') + '</span></summary>' + oe.h + osHtml(pl, pi) + pfHtml(pl, pi) + '<div class="kl" style="margin-top:8px">' +
        (function () { var dS = function (d) { return '<div class="k ' + d.seviye + '"><span class="g">' + esc(d.grup) + '</span><span class="t">' + esc(d.ad) + '</span><span class="v"><span class="chip ' + REN[d.seviye] + '">' + esc(d.deger) + '</span></span>' +
          (d.aciklama ? '<span class="d">' + esc(d.aciklama) + '</span>' : '') + (d.yer ? '<span class="d">' + d.yer.map(function (y) { return '<button type="button" class="btn sm" data-act="oeGit" data-i="' + pi + '" data-x="' + oeSy(y.x) + '" data-y="' + oeSy(y.y) + '" title="Planda göster">' + esc(y.ad) + ' →</button>'; }).join(' ') + '</span>' : '') + '<span class="d note">' + (d.tur === 'mevzuat' ? 'Mevzuat: ' + esc(d.kaynak) : d.tur === 'uygulama' ? 'Uygulama (mevzuat şartı değil)' : 'Proje tutarlılığı') + '</span>' +
          (!d.yer && (d.seviye === 'KRİTİK' || d.seviye === 'UYARI') ? '<button type="button" class="btn sm k-git" data-act="tpPlanSec" data-i="' + pi + '" data-git="1">Plana git →</button>' : '') + '</div>'; };
          var sor = D.filter(function (d) { return d.seviye !== 'UYGUN'; }), uyg = D.filter(function (d) { return d.seviye === 'UYGUN'; });   // v160: uygunlar kapalı
          return sor.map(dS).join('') + (uyg.length ? '<details style="margin-top:6px"><summary class="note" style="cursor:pointer">' + uyg.length + ' madde uygun ▸</summary>' + uyg.map(dS).join('') + '</details>' : ''); })() + '</div></details>';
    }).join('');
  }
  function tpKatmanKatVarsayilan(M) { var MK = (S.M || {}).katmanKat || {}, o = {}; (M.katmanlar || []).forEach(function (k) { if (MK[k.ad]) o[k.ad] = MK[k.ad]; }); return o; }   // v154
  // v160: araç grupları (açılır menü). Grubun son kullanılan aracı düğmede görünür; ▾ diğerlerini açar.
  var TP_GRUP = [['priz', 'Priz', ['priz', 'etanj', 'priz3']], ['isik', 'Aydınlatma', ['lamba', 'ledpanel', 'lineer', 'avize', 'aplik', 'etanjL', 'spot', 'acil', 'cikis']], ['anahtar', 'Anahtar', ['anahtar', 'komutator', 'vaviyen']],
    ['cihaz', 'Cihaz', ['firin', 'ocak', 'bulasik', 'camasir', 'kurutma', 'klima', 'kombi', 'termosifon', 'suisitici', 'kasa', 'tabela']], ['ilet', 'Zayıf akım', ['data', 'tel', 'tv', 'fo', 'diafon', 'diafonbtn', 'zil', 'zilbtn', 'kamera']],
    ['yangin', 'Yangın', ['dedektor', 'isidedektor', 'yanbtn', 'siren', 'cikis']], ['kutu', 'Kutular', ['zpano', 'ktk', 'btk', 'telkutu', 'tvkutu', 'zkolon', 'yanpanel', 'nvr']]];
  var TP_ZE = { data: 'Data', tel: 'Telefon', tv: 'TV', fo: 'F/O', diafon: 'Diafon', diafonbtn: 'Kapı paneli', zil: 'Zil', zilbtn: 'Zil butonu', dedektor: 'Duman ded.', isidedektor: 'Isı ded.', kamera: 'Kamera', nvr: 'NVR', yanbtn: 'İhbar butonu', siren: 'Siren', cikis: 'Çıkış', acil: 'Acil armatür', zkolon: 'Zayıf kolon', zpano: 'Zayıf a. panosu', ktk: 'KTK', btk: 'BTK', telkutu: 'Tel. kutusu', tvkutu: 'TV kutusu', yanpanel: 'Yangın paneli' };
  function tpAracAd(k) { var K = window.TuelsanKat, T0 = K.TUR[k]; return TP_ZE[k] || (T0 ? (T0.kisa && T0.g === 'cihaz' ? T0.ad : T0.kisa || T0.ad.replace(/ \(.*$/, '')) : k); }
  function tpGrupAc(g) { var acik = null; main.querySelectorAll('.tp-grup').forEach(function (el) { var m = el.querySelector('.tp-menu'), b = el.querySelector('.tp-ok'), ac = el.dataset.grup === g && m.hidden; m.hidden = !ac; b.setAttribute('aria-expanded', String(ac)); if (ac) acik = el; });
    if (acik) { var mn = acik.querySelector('.tp-menu'), sr = acik.closest('.tp-serit'); mn.style.marginLeft = ''; if (sr && window.innerWidth > 640) { var tas = mn.getBoundingClientRect().right - sr.getBoundingClientRect().right; if (tas > 0) mn.style.marginLeft = -Math.ceil(tas) + 'px'; } } }
  function tpGrupKapat() { main.querySelectorAll('.tp-grup .tp-menu').forEach(function (m) { m.hidden = true; }); }
  // v160: "Plan ayarları" çekmecesi. Yeni (boş) planda açık gelir; açık / kapalı durumu hatırlanır.
  function tpAyarCekmece(ayarH, pl) {
    var ac = S.tpAyarAcik != null ? S.tpAyarAcik : !(pl.semboller || []).length;
    return '<details class="tp-ayar" id="tpAyar"' + (ac ? ' open' : '') + ' style="margin-top:12px"><summary class="panel" style="cursor:pointer;margin:0"><b>Plan ayarları</b> <span class="note">pano bağlantısı, çizim stili, tavan yüksekliği, çizim profili, mimari temizleme, odalar ve aydınlatma</span></summary>' + ayarH + '</details>';
  }
  function tpVarsayilanProfil() { var MP = (S.M || {}).cizimProfil; return MP ? JSON.parse(JSON.stringify(MP)) : undefined; }
  function tpProfilHtml(pl, i0) {
    var Dz = window.TuelsanDuzen; if (!Dz || pl.stil !== 'proje') return '';
    var P0 = Dz.PROFIL, C0 = Dz.CIZIM, yol = 'tplan.planlar.' + i0 + '.profil.', sy = function (v) { return String(v).replace('.', ','); };
    var n = function (k, et, not) { return alan(et, yol + k, { num: 1, ph: sy(P0[k]), not: not }); };
    var ZS = window.TuelsanKat.ZSIS, zk = Object.keys(ZS);
    var katAd = { isik: 'Aydınlatma linyesi', priz: 'Priz linyesi', ozel: 'Cihaz linyesi', sembol: 'Semboller', tip: 'Armatür tip yazısı', numara: 'Linye numarası', pano: 'Pano', buat: 'Buat', zayif: 'Zayıf akım (tümü)' };
    var tipAd = { lamba: 'Tavan armatürü', aplik: 'Aplik', etanjL: 'Etanj armatür', spot: 'Spot', avize: 'Avize', ledpanel: 'LED panel', lineer: 'Lineer armatür' };
    var renkAd = { isik: 'Aydınlatma linyesi', priz: 'Priz linyesi', ozel: 'Cihaz linyesi', sembol: 'Semboller', tip: 'Tip yazısı', numara: 'Linye numarası' };
    var MP = (S.M || {}).cizimProfil, dolu = tpProfilDolu(pl.profil);
    return '<details class="panel uzman" style="margin-top:16px" id="tpProfil"' + (S.tpProfilAcik ? ' open' : '') + '><summary><h3 style="display:inline">Çizim profili (proje stili)</h3> <span class="note">' + (dolu ? 'bu planda değiştirilmiş' : 'varsayılan') + '</span></summary>' +
      '<p class="note" style="margin:8px 0">Boş bırakılan alan varsayılan değeri kullanır (soluk yazı). Değişiklik güzergâhı ve çizimi hemen yeniden kurar.</p>' +
      '<h4 style="margin:10px 0 4px">Güzergâh</h4><div class="fields">' +
      n('prizOfs', 'Priz hattı duvara uzaklık (m)') + n('holBant', 'Hol demeti duvara uzaklık (m)') + n('demet', 'Demette hat aralığı (m)') +
      n('kasa', 'Buat kapı kasasına uzaklık (m)') + n('anahtarBoy', 'Anahtar uzantısı (m)') + n('yayAci', 'Armatür yay açısı (°)') +
      n('kolOran', 'İki kol oranı', 'Girişten iki kol, toplamı tek hattın bu katını aşmıyorsa (1 = yalnız kısaysa)') +
      alan('Linye güzergâhı', yol + 'prizDuzen', { secenek: [['', 'En kısa (duvar kenarından, varsayılan)'], ['seri', 'Hol üzerinden, seri'], ['agac', 'Hol üzerinden, kollu']] }) +
      alan('Islak hacim anahtarı', yol + 'islakDisari', { secenek: [['', 'Kapının dışında (varsayılan)'], ['Hayır', 'Kapının içinde']] }) + '</div>' +
      '<h4 style="margin:12px 0 4px">DXF katmanları</h4><div class="fields">' +
      Object.keys(katAd).map(function (k) { return alan(katAd[k], yol + 'katman.' + k, { ph: C0.katman[k] }); }).join('') +
      zk.map(function (k) { return alan('Zayıf akım: ' + ZS[k].ad, yol + 'katman.zayif_' + k, { ph: (pl.profil && pl.profil.katman && pl.profil.katman.zayif) || C0.katman.zayif }); }).join('') + '</div>' +
      '<h4 style="margin:12px 0 4px">Renkler</h4><p class="note" style="margin:0 0 6px">Ekran ve PDF rengi ile DXF renk numarası (ACI, 1–255) ayrı. Örnek ACI: 1 kırmızı, 2 sarı, 3 yeşil, 4 camgöbeği, 5 mavi, 6 mor, 7 siyah/beyaz.</p><div class="fields">' +
      Object.keys(renkAd).map(function (k) { var u = ((pl.profil || {}).renk || {})[k], hex = typeof u === 'string' && /^#[0-9a-f]{6}$/i.test(u) ? u : C0.renk[k][0];
        return alanHam(renkAd[k], '<span class="row" style="gap:6px;align-items:center"><input type="color" data-bind="' + yol + 'renk.' + k + '" value="' + esc(hex) + '" aria-label="' + esc(renkAd[k]) + ' rengi" style="width:3em;height:2.2em;padding:0">' +
          '<input class="num" style="width:5em" inputmode="numeric" data-bind="' + yol + 'renkAci.' + k + '" value="' + esc(((pl.profil || {}).renkAci || {})[k] || '') + '" placeholder="ACI ' + C0.renk[k][1] + '" aria-label="' + esc(renkAd[k]) + ' DXF renk numarası"></span>'); }).join('') + '</div>' +
      '<h4 style="margin:12px 0 4px">Armatür tip harfi</h4><div class="fields">' + Object.keys(tipAd).map(function (k) { return alan(tipAd[k], yol + 'tipKod.' + k, { ph: C0.tipKod[k] }); }).join('') + '</div>' +
      '<div class="row" style="margin-top:12px;flex-wrap:wrap;gap:8px"><button class="btn sm" type="button" data-act="tpProfilKaydet" title="Bu planın profilini sizin varsayılanınız yapar; yeni planlar onunla açılır">Varsayılanım yap</button>' +
      (MP ? '<button class="btn sm ikincil" type="button" data-act="tpProfilUygula">Varsayılanımı bu plana uygula</button>' : '') +
      '<button class="btn sm ikincil" type="button" data-act="tpProfilSifirla">Uygulama varsayılanına dön</button></div></details>';
  }
  function renderTplan() {
    var t = tpVeri(), pl = tpPlan(), K = window.TuelsanKat, abs = S.P.aboneler || [];
    var h = '<h2>Tesisat planı</h2><p class="lead">AutoCAD planınızı (DXF, DWG) ya da mimarın PDF’ini yükleyin. DXF ve DWG’de içindeki priz, armatür, anahtar, cihaz ve pano blokları alınır ya da sembolleri burada yerleştirirsiniz. Linyeler, sorti sayıları ve uzunluklar kendiliğinden çıkar, yükleme tablosuna aktarılır, tesisat planı paftaya girer.</p>';
    h += '<section class="panel"><div class="row" style="flex-wrap:wrap;gap:8px;align-items:center">' +
      t.planlar.map(function (p, i) { return '<button class="btn sm" data-act="tpPlanSec" data-i="' + i + '" aria-pressed="' + String(i === t.aktif) + '" type="button">' + esc(p.ad) + (tpAboneAd(p) ? ' · ' + esc(tpAboneAd(p)) : '') + '</button>'; }).join('') +
      '<label class="btn sm pri" style="cursor:pointer">Plan yükle (DXF, DWG, PDF)<input type="file" accept=".dxf,.dwg,.pdf,.png,.jpg,.jpeg" id="tpDosya" hidden></label>' +
      (pl ? '<button class="btn sm" data-act="tpPlanBos" type="button" title="Mimarisi olmayan boş bir plan">Boş plan</button><span class="spacer"></span><button class="btn sm dan" data-act="tpPlanSil" type="button">' + (S.tpSilOnay ? 'Planı silmeyi onayla' : 'Seçili planı sil') + '</button>' : '<button class="btn sm" data-act="tpPlanBos" type="button">Mimarisiz başla</button>') + '</div>';
    if (TPV.yeni) {
      var Y = TPV.yeni, M = Y.M;
      var an0 = null; try { an0 = window.TuelsanKat.analiz(M); } catch (e) { }
      var kal0 = an0 && an0.kalinlik[0], kap0 = an0 ? an0.bosluk.filter(function (b) { return b.tip === 'kapi'; }).map(function (b) { return Math.round(b.w * 100); }).sort(function (a, b) { return a - b; }) : [];
      var olcuNot = (kal0 ? 'baskın duvar kalınlığı ' + kal0.cm + ' cm' : 'çift çizgili duvar bulunamadı') + (kap0.length ? ', kapı genişlikleri ' + kap0[0] + (kap0.length > 1 ? '–' + kap0[kap0.length - 1] : '') + ' cm' : '');
      var olcuSupheli = (kal0 && (kal0.cm < 7 || kal0.cm > 50)) || kap0.some(function (w) { return w < 50 || w > 260; }) || M.W > 500 || M.H > 500 || Math.max(M.W, M.H) < 2;
      if (Y.pdf) h += '<div class="foy" style="margin-top:12px">' + pdfPanel(Y, olcuSupheli && Y.pdf.mod !== 'resim' ? 'Bu ölçekle ölçüler olağan dışı (' + esc(olcuNot) + '). Ölçeği kontrol edin.' : '') + '<div class="row" style="margin-top:10px;gap:8px"><button class="btn sm pri" data-act="tpYeniEkle" type="button">Planı ekle</button><button class="btn sm" data-act="tpYeniIptal" type="button">Vazgeç</button></div></div>';
      else h += '<div class="foy" style="margin-top:12px"><p style="margin:0 0 6px"><b>' + esc(Y.ad) + '</b> · ' + sayi(M.W, 1) + ' x ' + sayi(M.H, 1) + ' m (birim: ' + M.birim + ', ' + esc(M.birimKaynak || '') + ')</p>' +
        '<p class="note" style="margin:0 0 6px">Ölçek denetimi: ' + esc(olcuNot) + '.</p>' +
        (M.olcekNot || olcuSupheli ? '<div class="banner warn" style="margin:0 0 8px">' + esc(M.olcekNot || '') + (olcuSupheli ? ' Bu birimle ölçüler olağan dışı görünüyor (duvar 7–50 cm, kapı 50–260 cm, plan 2–500 m beklenir): birimi kontrol edin.' : '') + '</div>' : '') +
        '<div class="fields">' + alanHam('Çizim birimi', '<select id="tpBirim"><option value="">Oto (' + (Y.birim ? 'seçim: ' : '') + M.birim + ')</option>' + ['mm', 'cm', 'm'].map(function (b) { return '<option value="' + b + '"' + (Y.birim === b ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select>') + '</div>' +
        '<p class="note" style="margin:8px 0 4px">Planda gösterilecek katmanlar (ölçü, tarama, yazı, mobilya gibi katmanlar kapalı gelir; kapalı katmanlar silinmez, sonra açılabilir):</p><div class="tp-katman">' +
        M.katmanlar.map(function (k) { return '<label><input type="checkbox" data-tpk="' + esc(k.ad) + '"' + (k.gizli ? '' : ' checked') + '> ' + esc(k.ad) + ' <span class="note">(' + k.n + ')</span></label>'; }).join('') + '</div>' +
        tpYeniSemHtml() +
        '<div class="row" style="margin-top:10px;gap:8px"><button class="btn sm pri" data-act="tpYeniEkle" type="button">' + (Y.co && Y.co.gruplar.some(function (x) { return x.sem.length; }) ? 'Planı ekle ve linyeleri çek' : 'Planı ekle') + '</button><button class="btn sm" data-act="tpYeniIptal" type="button">Vazgeç</button></div></div>';
    }
    h += '</section>';
    if (TPV.anahtarNot && !TPV.yeni) {   // v202: yükleme sonrası anahtar raporu
      var aN = TPV.anahtarNot, aS = function (k, y) { return (aN[k] || []).length ? '<div>' + y + ': <b>' + esc(aN[k].filter(function (o, i, L) { return L.indexOf(o) === i; }).join(', ')) + '</b></div>' : ''; };
      h += '<section class="panel" id="tpAnahtarNot" style="margin-top:12px"><div class="row"><b>Yüklemede yapılanlar</b><span class="spacer"></span><button class="btn sm" data-act="tpAnahtarKapat" type="button">Kapat</button></div><div class="note" style="margin-top:6px">' +
        aS('tasinan', 'Kapının açıldığı tarafın tersine taşındı') + aS('eklenen', 'Anahtar eklendi') + aS('tahmin', 'Kapı kanadı çizimde yok, açılma yönü tahmin edildi; kontrol edin') + aS('ters', 'Kapının kilit tarafında yer yok, menteşe tarafında kaldı; elle düzeltin') + aS('tur', 'Komütatöre çevrildi (iki lamba ya da avize)') + aS('telTv', 'Priz eklendi') + aS('banyo', 'Lambası olmayan yere etanj lamba kondu') + aS('girisDuvar', 'Giriş bölümü panoya en yakın dış duvara kondu; yerini kontrol edin') + aS('kitapGiris', 'Giriş bölümü çizilemedi') + aS('disarida', 'Binanın 3 m’den uzağındaki (lejant, detay) semboller alınmadı') + '</div></section>';
    }
    if (!pl) { main.innerHTML = h + '<section class="panel" style="margin-top:16px"><p class="note" style="margin:0">Henüz plan yok. Mimarın kat planını <b>DXF, DWG ya da PDF</b> olarak yükleyin (her kat ya da her daire için ayrı plan eklenebilir). Mimari yoksa "Mimarisiz başla" ile boş bir plan üzerinde de çalışabilirsiniz.</p></section>'; tpBagla(); return; }
    var i0 = t.aktif;
    var ayarH = '<section class="panel" style="margin-top:12px"><div class="fields">' + alan('Plan adı', 'tplan.planlar.' + i0 + '.ad') +
      alan('Bağlı pano', 'tplan.planlar.' + i0 + '.hedef', { secenek: [].concat.apply([], abs.map(function (a, i) { return [[a.uid, (a.ad || 'Abone ' + (i + 1)) + (a.kat ? ' · ' + a.kat : '')]].concat((a.altPanolar || []).map(function (al, k) { return [a.uid + '/' + al.uid, '   ↳ ' + (al.ad || 'alt pano') + ' (alt pano)']; })); })) }) +
      alan('Çizim stili', 'tplan.planlar.' + i0 + '.stil', { secenek: [['', 'Serbest (önceki sürümlerin güzergâhı)'], ['proje', 'Proje (elle çizim düzeni: buat, anahtar, hol demeti)']], not: 'Proje stili: SEDAŞ projelerindeki elle çizim düzeni. Eski planlar kaydedildikleri stille açılır.' }) +
      alan('Linye numarası sırası', 'tplan.planlar.' + i0 + '.numara', { secenek: [['', 'Türe göre (cihaz, priz, aydınlatma)'], ['sag', 'Panonun sağından sola']], not: 'Panoya odadan bakınca en sağdaki hat 1 numara olur' }) +
      alan('Tavan yüksekliği (m)', 'tplan.planlar.' + i0 + '.H', { num: 1, ph: '2,8' }) + alan('Kablo payı (%)', 'tplan.planlar.' + i0 + '.pay', { num: 1, ph: '10' }) +
      alan('Işık sortisi gücü (W)', 'tplan.planlar.' + i0 + '.isikW', { num: 1, ph: '100' }) +
      alan('Aydınlatma linyesi güzergâhı', 'tplan.planlar.' + i0 + '.isikTavan', { uzman: 1, secenek: [['', 'Duvar boyunca'], ['1', 'Tavandan düz (döşeme içinden)']], not: 'Tavandan düz: hat duvar kenarını izlemez, armatürler arasında en kısa dik açılı yoldan gider' }) +
      alan('Linyeler arası ilişki', 'tplan.planlar.' + i0 + '.ortusme', { uzman: 1, secenek: [['', 'Ayrış (önceki linyelerin yolundan kaçın)'], ['Takip', 'Takip et (ortak güzergâhta topla, sonra ayrıl)'], ['Hayır', 'Serbest']] }) +
      alan('Dönüşler', 'tplan.planlar.' + i0 + '.donus', { uzman: 1, secenek: [['', 'Normal'], ['az', 'Az dönüş (daha düz güzergâh)'], ['serbest', 'Serbest (en kısa)']] }) + alan('Prizleri duvara yasla', 'tplan.planlar.' + i0 + '.yasla', { uzman: 1, secenek: [['', 'Evet (en yakın duvar, yön otomatik)'], ['Hayır', 'Hayır']] }) +
      alan('Duvardan montaj mesafesi (cm)', 'tplan.planlar.' + i0 + '.ofs', { uzman: 1, num: 1, ph: '0', not: '0 = sembol duvar yüzüne oturur' }) + alan('Pafta ölçeği', 'tplan.planlar.' + i0 + '.olcek', { secenek: [['', 'Oto'], ['50', '1/50'], ['100', '1/100']] }) +
      (pl.giris && pl.giris.tip === 'ok' ? alan('Giriş oku yazısı', 'tplan.planlar.' + i0 + '.giris.yazi', { ph: 'SAYAÇ PANOSUNDAN', not: 'Kablo kesiti yükleme tablosundan gelir' }) : '') +
      (tpBolge(pl).length > 1 ? alan('Kat yüksekliği, döşemeden döşemeye (m)', 'tplan.planlar.' + i0 + '.katH', { num: 1, ph: '3', not: 'Kat geçişindeki düşey kablo boyu' }) : '') + '</div>' +
      (tpBolge(pl).length > 1 ? '<p class="note" style="margin:6px 0 0">Bu çizimde ' + tpBolge(pl).length + ' kat planı var: ' + tpBolge(pl).map(function (b) { return '<b>' + esc(b.ad) + '</b>'; }).join(', ') + '. Pano olmayan kattaki linyeler panodan düşey olarak çıkar (kat geçişi); yerini "Kat geçişi" aracıyla değiştirebilirsiniz.</p>' : '') +
      (pl.kaynak ? '<p class="note" style="margin:6px 0 0">Mimari: ' + esc(pl.kaynak) + '</p>' : '') + '</section>' + tpProfilHtml(pl, i0) + tpAnalizHtml(pl) + tpAydHtml(pl);
    var ar = function (a, ad, ip) { return '<button type="button" class="btn sm" data-act="tpArac" data-a="' + a + '" aria-pressed="' + String(TPV.arac === a) + '" title="' + esc(ip || ad) + '">' + esc(ad) + '</button>'; };
    var L1 = tpLinyeler(pl), enb = L1.reduce(function (m, l) { return Math.max(m, l.no); }, 0);
    var akB = function (k, ad) { return '<button type="button" class="btn sm' + (tpAkim() === k ? ' pri' : ' ikincil') + '" data-act="tpAkim" data-a="' + k + '" aria-pressed="' + String(tpAkim() === k) + '">' + ad + '</button>'; };
    h += '<section class="panel" id="tpCizim" style="margin-top:16px"><div class="row" style="gap:6px;margin-bottom:8px;flex-wrap:wrap;align-items:center" role="group" aria-label="Gösterilen plan">' + akB('kuvvet', 'Kuvvetli akım planı') + akB('zayif', 'Zayıf akım planı') + '<span style="flex:1"></span><label class="agb-opak' + (pl.stil === 'proje' && (!TPV.linye || TPV.linye === 'oto') ? ' uzman' : '') + '">Yeni sembolün linyesi <select id="tpLinyeSec"><option value="oto">Oto (türe göre)</option>' + L1.map(function (l) { return '<option value="' + l.no + '"' + (String(TPV.linye) === String(l.no) ? ' selected' : '') + '>L' + l.no + '</option>'; }).join('') + '<option value="' + (enb + 1) + '">Yeni: L' + (enb + 1) + '</option></select></label>' + (tpAkim() === 'zayif' ? '' : linHtml(pl)) + tamHtml(pl) + '</div><div id="tpAktarDurum" class="tp-aktar"></div>' + srHtml(pl, ar) +
      (TPV.duzenNot && TPV.duzenNot.plan === pl.id ? '<p class="note" style="margin:6px 0 0" id="tpDuzenNot">' + esc(TPV.duzenNot.m) + '</p>' : '') +
      '<canvas id="tpTuval" class="tp-tuval"></canvas><div class="tp-yuzen"><div id="linBoya"></div><div id="tpSim"></div><div id="tpSecArac" class="agb-arac" style="margin-top:6px"></div><div id="tpSecim"></div></div><div class="agb-komut" aria-live="polite"><span id="tpKomut"></span><span id="tpKoord"></span></div>' + cadDurumHtml(pl) + '</section>';
    // v160: çizimin altında sekmeli panel (Linyeler / Denetim / Pafta); ayarlar, profil, mimari temizleme ve odalar kapalı "Plan ayarları" çekmecesinde
    var sk = TPV.altSekme || 'linye', sb = function (k, ad) { return '<button type="button" class="btn sm' + (sk === k ? ' pri' : ' ikincil') + '" data-act="tpAltSekme" data-s="' + k + '" aria-pressed="' + String(sk === k) + '">' + ad + '</button>'; };
    h += '<section class="panel" style="margin-top:12px" id="tpAlt"><button type="button" class="btn sm tp-tamda tp-altkapa" data-act="tamAlt">Kapat</button><div class="row" style="gap:6px;margin-bottom:10px;flex-wrap:wrap" role="tablist">' + sb('linye', 'Linyeler') + sb('ayd', 'Aydınlatma') + sb('yangin', 'Yangın algılama') + sb('denetim', 'Denetim') + sb('pafta', 'Pafta') + '</div>' +
      '<div data-altsekme="linye"' + (sk === 'linye' ? '' : ' hidden') + '><div id="tpLinye"></div></div>' + '<div data-altsekme="ayd"' + (sk === 'ayd' ? '' : ' hidden') + '>' + pjAydHtml(pl, t.aktif) + '</div><div data-altsekme="yangin"' + (sk === 'yangin' ? '' : ' hidden') + '>' + pjYanHtml(pl) + '</div>' +
      '<div data-altsekme="denetim"' + (sk === 'denetim' ? '' : ' hidden') + '>' + (sk === 'denetim' ? tpDenetimHtml([t.aktif]) : '') + '</div>' +
      '<div data-altsekme="pafta"' + (sk === 'pafta' ? '' : ' hidden') + '><div class="row" style="margin-bottom:8px"><h3 style="margin:0;flex:1">Tesisat planı paftası</h3><button class="btn sm pri" data-act="tpPdf" type="button">PDF indir</button><button class="btn sm" data-act="tpDxf" type="button">DXF indir</button></div>' +
      '<p class="note" style="margin:0">Kuvvetli akım (pafta no T) ve zayıf akım (pafta no ZT) tesisat planı ayrı paftadır: mimari (gri), semboller, güzergâhlar, lejant ve tablo, projenin anteti ile. Proje paketine ve teslim dosyasına da eklenir.</p></div></section>' + tpAyarCekmece(ayarH, pl);
    main.innerHTML = h;
    tpBagla();
    var ls = $('#tpLinyeSec'); if (ls) ls.addEventListener('change', function () { TPV.linye = ls.value; });
    main.querySelectorAll('[data-tpgoster]').forEach(function (c) { c.addEventListener('change', function () { var T = tpTemiz(pl), a = c.dataset.tpgoster; geriAdim(); T.gizli = (T.gizli || []).filter(function (x) { return x !== a; }); if (!c.checked) T.gizli.push(a); tpTemizDegisti(); }); });
    var kAra = $('#tpKatmanAra'), kFil = function () { var q = trLowerTr(kAra.value || ''); TPV.kAra = kAra.value; main.querySelectorAll('#tpKatmanTablo tbody tr').forEach(function (tr) { tr.style.display = !q || trLowerTr(tr.cells[1].textContent).indexOf(q) >= 0 ? '' : 'none'; }); };
    if (kAra) { kAra.addEventListener('input', kFil); if (kAra.value) kFil(); }
    var kSr = $('#tpKatmanSira'); if (kSr) kSr.addEventListener('change', function () { TPV.kSira = kSr.value; render(); });
    main.querySelectorAll('[data-tpodaad]').forEach(function (c) { c.addEventListener('change', function () { tpOdaAdVer(pl, +c.dataset.tpodaad, c.value); }); });
    main.querySelectorAll('[data-tpkat]').forEach(function (c) { c.addEventListener('change', function () { var T = tpTemiz(pl); geriAdim(); T.kat = Object.assign({}, T.kat); T.kat[c.dataset.tpkat] = c.value; tpTemizDegisti(); }); });
    // tuval bir sonraki karede çizilir (v132): sayfa yeni kurulduğunda tuval boyunu okumak tüm sayfanın yerleşimini erkenden hesaplatıyordu
    // (büyük planda ≈ 100 ms); karede bu hesap zaten yapılır. Aynı karede birden çok istek tek çizime iner; arada doğrudan tpCiz() çağrılırsa o geçerli olur.
    tamUygula(); tpOlaylar(); TPV.s = 0; tpYan(); smYaz(); tpKomut(); tpSecPanel(); tpSecAracYenile(); linTazele(); (function () { var p9 = tpPlan(); TPV.acOnar = TPV.acOnar || {}; if (!p9 || TPV.acOnar[p9.id] || tpAkim() === 'zayif') return; TPV.acOnar[p9.id] = 1; linOtoOnar(p9); })(); tpCizKare();
  }
  function tpBagla() {
    pdfBagla();
    var fi = $('#tpDosya'); if (fi) fi.addEventListener('change', function () { if (fi.files[0]) tpDxfOku(fi.files[0]); fi.value = ''; });
    var bs = $('#tpBirim'); if (bs) bs.addEventListener('change', function () { tpYeniKatOku(); TPV.yeni.birim = bs.value; tpYeniHazirla(); render(); });
  }
  function alanHam(et, ic) { return '<label class="field"><span>' + esc(et) + '</span>' + ic + '</label>'; }
  // v215: ekranda da iki plan ayrıdır: TPV.akim 'kuvvet' (varsayılan) | 'zayif'
  function tpZayifMi(q) { var T0 = q && window.TuelsanKat.TUR[q.t]; return !!T0 && T0.g === 'zayif'; }
  function tpAkim() { return TPV.akim === 'zayif' ? 'zayif' : 'kuvvet'; }
  function tpGorunur(q) { return tpZayifMi(q) === (tpAkim() === 'zayif'); }
  function tpAkimSec(a, ciz) { TPV.akim = a === 'zayif' ? 'zayif' : 'kuvvet'; main.querySelectorAll('[data-act=tpAkim]').forEach(function (b) { var s = b.dataset.a === tpAkim(); b.setAttribute('aria-pressed', String(s)); b.classList.toggle('pri', s); b.classList.toggle('ikincil', !s); }); if (ciz) { TPV.sec = null; TPV.secler = []; tpSecPanel(); tpSecAracYenile(); tpCiz(); } }
  function tpPaftalar(ankraj) {   // ankraj: DXF için; serbest çizim geri okumada plan koordinatını bulmak üzere iki görünmez yazı eklenir (v184)
    var t = tpVeri();
    // v215 (kullanıcı kararı): kuvvetli ve zayıf akım tesisat planı ayrı paftadır; zayıf akım paftası yalnız planda zayıf akım cihazı varsa çıkar
    var ikiye = []; t.planlar.forEach(function (pl) { ikiye.push([pl, 'kuvvet']); if (pl.semboller.some(tpZayifMi)) ikiye.push([pl, 'zayif']); });
    return ikiye.filter(function (c) { var pl = c[0]; return pl.semboller.length || tpMimari(pl) || (pl.cad && pl.cad.serbest && pl.cad.serbest.n && pl.cad.serbest.n.length); }).map(function (c) { var pl = c[0], ak = c[1];   // v184: yalnız serbest çizim içeren plan da pafta olur
      var Mi = tpMimari(pl), pl2 = Object.assign({}, pl, { aboneAd: tpAboneAd(pl), _zkablo: tpZKablo(), _ankraj: !!ankraj, _hatKesit: tpHatKesit(pl), _girisYazi: tpGirisYazi(pl), _panoAd: tpPanoAd(pl) }), SM = window.TuelsanSema, KT = window.TuelsanKat;
      var ciz = function (ol) { var pf = SM.paftaCiz(S.P, S.R, S.M || {}, { bloklar: KT.paftaBloklar(pl2, Mi, ol, ak), baslik: ak === 'zayif' ? 'ZAYIF AKIM TESİSAT PLANI' : 'KUVVETLİ AKIM TESİSAT PLANI', no: ak === 'zayif' ? 'ZT' : 'T' }); pf.olcek = ol; pf.akim = ak; pf.plan = pl.ad || ''; return pf; };
      // v159: kâğıt seçiliyse ve plan ölçeği "Oto" ise, plan küçültülmeden sığan ilk standart ölçek (1/50 → 1/100 → 1/200); yazılı ölçek doğru kalır
      if (!(+pl.olcek) && (S.P.pafta || {}).kagit) { var son = null; for (var k = 0; k < 3; k++) { son = ciz([50, 100, 200][k]); if (!(son.kucult || []).some(function (q) { return q.i === 0; })) return son; } return son; }
      return ciz(+pl.olcek || 0);
    }).concat(tprPafta());
  }
  // ---- v256 (kullanıcı isteği): topraklama planı. Binanın temel katından bir kez çizilir; ayrı pafta (TP) olur ve elektrik paftasına da girer
  function tprPlan() { var P = S.P || {}, sc = (P.ayar || {}).toprakPlan; if (sc === 'yok' || !window.TuelsanToprak) return null; return window.TuelsanToprak.planSec((P.tplan || {}).planlar, tpMimari, sc); }
  function tprBlok() { var pl = tprPlan(); if (!pl) return null; try { return window.TuelsanToprak.blok(pl, tpMimari(pl), { R: (S.R || {}).toprak, filiz: ((S.P.ayar || {}).serit1 || '').trim(), ad: pl.ad || '' }); } catch (e) { console.error(e); return null; } }
  function tprPafta() { var E = tprBlok(); if (!E) return []; var pf = window.TuelsanSema.paftaCiz(S.P, S.R, S.M || {}, { bloklar: [E], baslik: 'TOPRAKLAMA PLANI', no: 'TP' }); pf.akim = 'toprak'; pf.plan = 'Topraklama'; pf.olcek = Math.max(E.olcu.a, E.olcu.b) > 45 ? 200 : 100; return [pf]; }
  function tprHtml() {
    var L = ((S.P.tplan || {}).planlar || []).filter(function (p) { return tpMimari(p); });
    return '<div id="tprKutu" style="margin-top:12px"><p class="tp-alt">Topraklama planı</p><div class="fields">' + alan('Çizilecek kat', 'ayar.toprakPlan', { secenek: [['', 'Otomatik (temel, bodrum ya da zemin)']].concat(L.map(function (p) { return [p.id, p.ad || 'Plan']; }), [['yok', 'Çizme']]) }) + '</div><div id="tprOzet" class="tp-ozet"></div></div>';
  }
  // çizimden ölçülen şerit boyu ile hesaptaki boy karşılaştırılır; fark varsa tek düğmeyle alınır
  function tprYaz() {
    var el = $('#tprOzet'); if (!el) return; var pl = tprPlan(), tp = (S.R || {}).toprak || {}, G = null; if (pl) try { G = window.TuelsanToprak.hesapla(pl, tpMimari(pl), tp); } catch (e) { console.error(e); }
    if (!G) { el.innerHTML = '<span class="note">' + ((S.P.ayar || {}).toprakPlan === 'yok' ? 'Topraklama planı çizilmiyor.' : 'Tesisat planı sekmesine mimari plan yüklenince topraklama planı kendiliğinden çizilir.') + '</span>'; return; }
    var fark = !(tp.lt > 0) || Math.abs(tp.lt - G.L) > Math.max(1, G.L * 0.05);
    el.innerHTML = '"' + esc(pl.ad || 'Plan') + '" planından: temel şeridi <b>' + sayi(G.L, 1) + ' m</b> (' + sayi(G.a, 1) + ' × ' + sayi(G.b, 1) + ' m), ' + G.cubuk.length + ' çubuk. ' + (fark ? '<span class="chip warn">' + (tp.lt > 0 ? 'hesapta ' + sayi(tp.lt, 1) + ' m' : 'hesapta şerit yok') + '</span> <button type="button" class="btn sm" data-act="tprAl">Hesaba al</button>' : '<span class="chip ok">' + (tp.ltPlan ? 'hesaba kendiliğinden alındı' : 'hesapla aynı') + '</span>') + '<div class="note" style="margin-top:4px">Tesisat planı çıktılarında ve Elektrik Paftası\'nda yer alır.</div>';
  }
  // v259 (kullanıcı onayı): şerit boyu elle girilmediyse çizimden ölçülen boy kendiliğinden hesaba geçer
  function tprOto() {
    var P = S.P; if (!P) return; var A = P.ayar, pl = tprPlan(), Mi = pl && tpMimari(pl), L = 0; if (Mi) { if (Mi._tprL == null) { var G = window.TuelsanToprak.hesapla(null, Mi, { n: 0 }); Object.defineProperty(Mi, '_tprL', { value: G ? Math.round(G.L * 10) / 10 : 0, enumerable: false, configurable: true }); } L = Mi._tprL; }
    if (L > 0) { if (!A) A = P.ayar = {}; if (A.temelPlan !== L) A.temelPlan = L; } else if (A && A.temelPlan != null && !((P.tplan || {}).planlar || []).some(function (p) { return S.mimari[p.id] === undefined; })) delete A.temelPlan;
  }
  function tprAl() { var pl = tprPlan(), G = pl && window.TuelsanToprak.hesapla(pl, tpMimari(pl), S.R.toprak); if (!G) return; S.P.ayar = S.P.ayar || {}; delete S.P.ayar.temelL; hesapla();   // elle girilen boy kalkar, çizimdeki geçerli olur
    render(); kaydetPlanla(); toast('Temel şeridi uzunluğu çizimden alındı: ' + sayi(G.L, 1) + ' m'); }
  // v250 (kullanıcı isteği): kuvvetli akım tesisat planı ve lejantı elektrik paftasına da girer. Ayrı tesisat planı paftası (T) durur
  function tpPaftaEk(ol) {
    if (!window.TuelsanKat || (S.P.pafta || {}).tplan === 'yok') return []; var KT = window.TuelsanKat, out = [];
    tpVeri().planlar.forEach(function (pl) { if (!pl.semboller.some(function (q) { return !tpZayifMi(q); })) return; var Mi = tpMimari(pl), pl2 = Object.assign({}, pl, { aboneAd: tpAboneAd(pl), _zkablo: tpZKablo(), _hatKesit: tpHatKesit(pl), _girisYazi: tpGirisYazi(pl), _panoAd: tpPanoAd(pl) }), B = KT.paftaBloklar(pl2, Mi, +pl.olcek || ol || 0, 'kuvvet'); out.push({ id: 'tplan', E: B[0] }); if (B[1] && B[1].length > 1) out.push({ id: 'tplejant', E: B[1] }); });
    var Et = tprBlok(); if (Et) out.push({ id: 'toprakplan', E: Et });
    return out;
  }
  function tpPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var pfl = tpPaftalar(); if (!pfl.length) { toast('Pafta için önce plan ekleyin'); return; }
    var doc = null;
    pfl.forEach(function (pf) { pf.sayfalar.forEach(function (E) {
      if (!doc) { doc = new window.jspdf.jsPDF({ orientation: pf.W >= pf.H ? 'landscape' : 'portrait', unit: 'mm', format: [pf.W, pf.H] }); doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold'); }
      else doc.addPage([pf.W, pf.H], pf.W >= pf.H ? 'landscape' : 'portrait');
      cizPdf(doc, E, pf.W, pf.H, 0, 0);
    }); });
    dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + '_Tesisat_Plani.pdf', doc.output('arraybuffer'));
  }
  function tpDxf() {
    var pfl = tpPaftalar(true); if (!pfl.length) { toast('Pafta için önce plan ekleyin'); return; }
    var tum = [], dx = 0;
    pfl.forEach(function (pf) { pf.sayfalar.forEach(function (E) { E.forEach(function (e) { var o = Object.assign({}, e); ['x', 'x1', 'x2', 'cx'].forEach(function (k) { if (typeof o[k] === 'number') o[k] += dx; }); if (o.p) o.p = o.p.map(function (q) { return [q[0] + dx, q[1]]; }); tum.push(o); }); dx += pf.W + 50; }); });
    dxfKaydet(dosyaAdi('dxf').replace(/\.dxf$/, '') + '_Tesisat_Plani.dxf', dxfUret(tum));
  }
