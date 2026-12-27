  // ------------------------------------------------------------ v225: İş Takibi (is.js çekirdek). İşler, yazılar, takvim. Müşteri bilgisi tutulmaz; kayıt yalnız bu tarayıcıdadır.
  var ISS = { db: null, sek: 'is', sec: null, ara: '', dur: '', ay: '', gun: '', y: { k: 'em', is: '', o: {} }, onay: '' };
  function isI() { return window.TuelsanIs; }
  function isBugun() { return isI().iso(new Date()); }
  function isKimlik(o) { return o + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36); }
  function isYukle() {
    if (ISS.db) return; var d = null, I = isI(); try { d = JSON.parse(localStorage.getItem('bey_is_v1') || 'null'); } catch (e) { }
    ISS.db = d && d.k && Array.isArray(d.t) ? d : { k: {}, t: [], z: 0 };
    if (!ISS.db.tohum) { ISS.db.tohum = 1; ISS.db.t.push({ id: 'smm-yenileme', ad: 'SMM ve büro tescil belgesi yenileme (EMO)', tarih: new Date().getFullYear() + '-12-31', gun: 31, tekrar: 'yil', is: '' }); }
    ISS.db.t = ISS.db.t.map(I.temizTarih).filter(Boolean);
  }
  function isKaydet() { ISS.db.z = Date.now(); try { localStorage.setItem('bey_is_v1', JSON.stringify(ISS.db)); ISS.hata = 0; } catch (e) { if (!ISS.hata) toast('İş Takibi kaydı yapılamadı (tarayıcı alanı dolu). Yedek alın.'); ISS.hata = 1; } yedekUyari(); }
  function isYedek() { isYukle(); return ISS.db.z ? { k: ISS.db.k, t: ISS.db.t, z: ISS.db.z } : null; }
  function isYedekZaman() { isYukle(); return ISS.db.z || 0; }
  function isYedekten(y) {   // var olan kaydın üzerine yazılmaz; aynısı iki kez girmez
    var n = 0, bozuk = 0, I = isI(), es = {}; if (!y || typeof y !== 'object') return { n: 0, bozuk: 0 }; isYukle(); var D = ISS.db, ayni = function (a, b) { return JSON.stringify(Object.assign({}, a, { z: 0 })) === JSON.stringify(Object.assign({}, b, { z: 0 })); };
    Object.keys(y.k || {}).forEach(function (q) { var g = I.temizIs(y.k[q]); if (!g || !/^[\w-]{1,40}$/.test(q)) { bozuk++; return; } var id = q; if (D.k[q]) { if (ayni(I.temizIs(D.k[q]), g)) return; id = isKimlik('is'); g.ad = (g.ad || I.TUR[g.tur]) + ' (yedekten)'; } es[q] = id; D.k[id] = g; n++; });
    (Array.isArray(y.t) ? y.t : []).forEach(function (q) { var g = I.temizTarih(q); if (!g) { bozuk++; return; } if (g.is) g.is = es[g.is] || (D.k[g.is] ? g.is : ''); if (D.t.some(function (z) { return z.ad === g.ad && z.is === g.is && z.tekrar === g.tekrar && (z.tarih === g.tarih || z.id === g.id); })) return; if (!g.id || D.t.some(function (z) { return z.id === g.id; })) g.id = isKimlik('t'); D.t.push(g); n++; });
    if (n) { isKaydet(); if ($('#isIc')) isCiz(); } return { n: n, bozuk: bozuk };
  }

  // ------------------------------------------------------------ takvim kaynakları: elle girilenler + projeler + periyodik raporlar + paratoner muayeneleri
  function isProjeler() { return Object.keys(S.projeler || {}).map(function (id) { var k = S.projeler[id], p = null; if (id === S.aktif) p = S.P; else { try { p = k.veri ? JSON.parse(k.veri) : null; } catch (e) { p = null; } } return !p || k.gecici || k.bos || p.ornek ? null : { id: id, p: p, ad: p.ad || k.ad || 'Adsız proje', z: k.guncelleme || 0 }; }).filter(Boolean).sort(function (a, b) { return b.z - a.z; }); }
  function isTumu() {
    isYukle(); var I = isI(), D = ISS.db, L = D.t.filter(function (e) { return !e.bitti; }).map(function (e) { var g = D.k[e.is]; return Object.assign({}, e, { elle: 1, alt: g ? isAd(g) : '', kod: e.ad + (g && I.kisaYer(g) ? ' - ' + I.kisaYer(g) : '') }); });
    isProjeler().forEach(function (q) {
      var t = q.p.takip || {}, y = [q.p.ilce, [q.p.ada, q.p.parsel].filter(Boolean).join('/')].filter(Boolean).join(' '), h = I.trOku(t.hatirlat), b = I.trOku(t.basvuruTarihi); if (t.durum === 'Onaylandı' || t.durum === 'İptal') return;
      if (h) L.push({ id: 'ph-' + q.id, ad: t.hatirlatNot || 'Proje hatırlatması', tarih: h, tekrar: '', alt: q.ad, kod: (t.hatirlatNot || 'Proje hatırlatması') + (y ? ' - ' + y : ''), pr: q.id });
      if (b && t.durum === 'SEDAŞ\'ta') L.push({ id: 'pb-' + q.id, ad: 'SEDAŞ başvurusunun sonucunu sor', tarih: I.gunEkle(b, 10), tekrar: '', alt: q.ad + ' · başvuru ' + I.tr(b), kod: 'SEDAŞ başvurusunun sonucunu sor' + (y ? ' - ' + y : ''), pr: q.id });
    });
    try {
      var R = window.TuelsanRapor, DB = R && R.DB(), son = {}; Object.keys((DB && DB.raporlar) || {}).forEach(function (id) {
        var r = DB.raporlar[id], tp = R.sablonlar[r.tpl], t = ''; if (!tp || r.ar) return; R.alanlar(tp, r).some(function (a) { var et = (a.h && (a.h.l || a.h.b)) || ''; if (!/sonraki\s+(periyodik\s+)?kontrol/i.test(et)) return false; t = I.trOku(r.v[a.k]); return !!t; }); if (!t) return;
        var ts = (DB.tesisler[r.tesis] || {}).ad || '', k = (r.tesis || id) + '|' + r.tpl; if (!son[k] || (r.g || 0) > son[k].g) son[k] = { g: r.g || 0, e: { id: 'rp-' + id, ad: 'Periyodik kontrol: ' + tp.ad, tarih: t, tekrar: '', alt: ts || r.baslik || '', kod: 'Periyodik kontrol: ' + tp.ad, rp: id } };
      }); Object.keys(son).forEach(function (k) { L.push(son[k].e); });
    } catch (e) { console.warn('rapor tarihleri okunamadı', e); }
    try { var P = JSON.parse(localStorage.getItem('bey-paratoner-projeler') || '{}') || {}; Object.keys(P).forEach(function (id) { var m = []; try { m = JSON.parse(P[id].muay || '[]'); } catch (e) { } var t = m.length && String(m[0].t || '').slice(0, 10); if (!t || !I.gecerli(t)) return; L.push({ id: 'pt-' + id.replace(/[^\w-]/g, ''), ad: 'Paratoner yıllık muayenesi', tarih: I.ayEkle(t, 12), tekrar: '', alt: P[id].pAd || '', kod: 'Paratoner yıllık muayenesi', pt: id }); }); } catch (e) { }
    return L.sort(function (a, b) { return a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0; });
  }
  function isRozet() { var r = document.getElementById('isRozet'); if (!r) return; var b = isBugun(), g = 0, y = 0; isTumu().forEach(function (e) { var f = isI().fark(e.tarih, b); if (f < 0) g++; else if (f <= 7) y++; }); r.hidden = !(g + y); r.textContent = g ? g + ' geciken' : 'Bu hafta ' + y; }

  // ------------------------------------------------------------ ekran
  function isAd(g) { var I = isI(); return g.ad || [I.TUR[g.tur], I.kisaYer(g)].filter(Boolean).join(' · '); }
  function isF(k, et, v, o) {
    o = o || {}; var a = 'data-is-a="' + k + '"', c = 'og-f' + (o.tam ? ' tam' : ''); if (v == null) v = '';
    if (o.sec) return '<label class="' + c + '">' + et + '<select ' + a + '>' + o.sec.map(function (q) { return '<option value="' + esc(q[0]) + '"' + (String(v) === String(q[0]) ? ' selected' : '') + '>' + esc(q[1]) + '</option>'; }).join('') + '</select></label>';
    return '<label class="' + c + '">' + et + '<input ' + a + ' type="' + (o.tip || 'text') + '"' + (o.sayi ? ' inputmode="decimal"' : '') + (o.liste ? ' list="' + o.liste + '"' : '') + ' placeholder="' + esc(o.yer || '') + '" value="' + esc(v) + '" autocomplete="off"></label>';
  }
  function isSec(o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }); }
  function isDurCip(d) { return '<span class="chip ' + ({ kurum: 'warn', bitti: 'ok', suruyor: 'info' }[d] || '') + '">' + esc(isI().DURUM[d]) + '</span>'; }
  function isKalan(t) { var f = isI().fark(t, isBugun()); return f < 0 ? -f + ' gün geçti' : f === 0 ? 'bugün' : f === 1 ? 'yarın' : f + ' gün kaldı'; }
  function isCiz() {
    var s = $('#isSayfa'); if (!s) return; isYukle();
    s.innerHTML = '<div class="is-sek" role="tablist">' + [['is', 'İşler'], ['yazi', 'Yazılar'], ['tak', 'Takvim']].map(function (q) { return '<button type="button" role="tab" data-is-sek="' + q[0] + '" aria-selected="' + (ISS.sek === q[0]) + '">' + q[1] + '</button>'; }).join('') + '</div><div id="isIc"></div>'; isIc();
  }
  function isIc() { var c = $('#isIc'); if (c) c.innerHTML = ISS.sek === 'yazi' ? isYaziHtml() : ISS.sek === 'tak' ? isTakHtml() : isIsHtml(); if (ISS.sek === 'yazi') isYaziTaze(true); }
  function isListe() {
    var D = ISS.db, I = isI(), a = ISS.ara.toLocaleLowerCase('tr'), T = {}; D.t.forEach(function (e) { if (!e.bitti && e.is && (!T[e.is] || e.tarih < T[e.is])) T[e.is] = e.tarih; });
    var L = Object.keys(D.k).filter(function (id) { var g = D.k[id]; return (ISS.dur ? g.durum === ISS.dur : g.durum !== 'bitti') && (!a || [isAd(g), I.TUR[g.tur], I.yer(g), g.not].join(' ').toLocaleLowerCase('tr').indexOf(a) >= 0); }).sort(function (p, q) { return (T[p] || '9').localeCompare(T[q] || '9') || (D.k[q].z || 0) - (D.k[p].z || 0); });
    if (!L.length) return '<li class="is-uc">' + (Object.keys(D.k).length ? 'Bu süzgeçte iş yok.' : 'Henüz iş yok. "+ Yeni iş" ile başlayın ya da kayıtlı bir projenizden oluşturun.') + '</li>';
    return L.map(function (id) { var g = D.k[id], t = T[id]; return '<li><button type="button" class="is-k" data-is-sec="' + id + '" aria-pressed="' + (ISS.sec === id) + '"><b>' + esc(isAd(g)) + '</b>' + isDurCip(g.durum) + '<span>' + esc([g.ad ? I.TUR[g.tur] : '', I.yer(g)].filter(Boolean).join(' · ') || 'Yer girilmedi') + '</span><span class="' + (t && t < isBugun() ? 'gec' : '') + '">' + (t ? isKalan(t) : '') + '</span></button></li>'; }).join('');
  }
  function isIsHtml() {
    var P = isProjeler();
    return '<p class="is-uc">Müşteri adı, telefon ve vergi no bu bölümde tutulmaz. Kayıtlar yalnız bu tarayıcıda durur, yedek dosyasına girer.</p><div class="is-arac"><button type="button" class="btn pri" data-is-is="yeni">+ Yeni iş</button>' + (P.length ? '<label class="og-f">Projeden oluştur<select data-is-proje><option value="">Proje seçin…</option>' + P.map(function (q) { return '<option value="' + esc(q.id) + '">' + esc(q.ad) + '</option>'; }).join('') + '</select></label>' : '') +
      '<label class="og-f">Ara<input data-is-ara type="search" value="' + esc(ISS.ara) + '" placeholder="Tür, ilçe, ada…"></label><label class="og-f">Durum<select data-is-dur>' + [['', 'Bitmeyenler']].concat(isSec(isI().DURUM)).map(function (q) { return '<option value="' + q[0] + '"' + (ISS.dur === q[0] ? ' selected' : '') + '>' + q[1] + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="is-iki"><ul class="is-liste" id="isListe">' + isListe() + '</ul><div id="isForm">' + isForm() + '</div></div>';
  }
  function isForm() {
    var D = ISS.db, I = isI(), g = D.k[ISS.sec]; if (!g) return Object.keys(D.k).length ? '<p class="is-uc">Ayrıntı için listeden bir iş seçin.</p>' : ''; var P = isProjeler(), pv = P.some(function (q) { return q.id === g.proje; });
    var T = D.t.filter(function (e) { return e.is === ISS.sec && !e.bitti; }).sort(function (a, b) { return a.tarih < b.tarih ? -1 : 1; }), gec = []; D.t.forEach(function (e) { if (e.is === ISS.sec) (e.yap || []).forEach(function (q) { gec.push([q.y, e.ad]); }); }); gec.sort(function (a, b) { return a[0] < b[0] ? 1 : -1; });
    return '<div class="is-kutu"><h2 id="isBas">' + esc(isAd(g)) + '</h2><div class="og-form"><fieldset>' + isF('g.ad', 'İşin adı', g.ad, { tam: 1, yer: isAd(Object.assign({}, g, { ad: '' })) }) + isF('g.tur', 'Tür', g.tur, { sec: isSec(I.TUR) }) + isF('g.durum', 'Durum', g.durum, { sec: isSec(I.DURUM) }) +
      isF('g.il', 'İl', g.il) + isF('g.ilce', 'İlçe', g.ilce) + isF('g.mah', 'Mahalle', g.mah, { tam: 1 }) + isF('g.ada', 'Ada', g.ada) + isF('g.parsel', 'Parsel', g.parsel) + isF('g.kurulu', 'Kurulu güç (kW)', g.kurulu, { sayi: 1 }) + isF('g.talep', 'Talep gücü (kW)', g.talep, { sayi: 1 }) + isF('g.trafo', 'Trafo gücü (kVA)', g.trafo, { sayi: 1 }) +
      (P.length ? isF('g.proje', 'Bağlı proje', pv ? g.proje : '', { sec: [['', 'Yok']].concat(P.map(function (q) { return [q.id, q.ad]; })) }) : '') + '<label class="og-f tam">Not<textarea data-is-a="g.not" rows="3">' + esc(g.not) + '</textarea></label><p class="is-uyari" id="isUyari" role="alert"></p></fieldset></div>' +
      '<div class="is-alt"><button type="button" class="btn pri" data-is-is="yaz">Yazı hazırla</button>' + (pv ? '<button type="button" class="btn" data-is-is="proje">Projeyi aç</button><button type="button" class="btn" data-is-is="projeden">Bilgileri projeden al</button>' : '') + '<button type="button" class="btn dan" data-is-is="sil">İşi sil</button></div>' +
      '<h3>Bu işin tarihleri</h3>' + (T.length ? T.map(function (e) { return isSatir(Object.assign({}, e, { elle: 1, alt: '' })); }).join('') : '<p class="is-uc" style="margin:0">Tarih yok.</p>') + isTarihForm(g) +
      (gec.length ? '<h3>Yapılanlar</h3><p class="is-uc" style="margin:0">' + gec.slice(0, 12).map(function (q) { return esc(I.tr(q[0]) + '  ' + q[1]); }).join('<br>') + '</p>' : '') + '</div>';
  }
  var IS_ONERI = ['YG aylık işletme ziyareti', 'Periyodik kontrol', 'SEDAŞ başvurusu', 'Kabul randevusu', 'Şantiye kontrolü', 'Teklif cevabını sor', 'YG işletme sorumluluğu belgesi yenileme', 'EKAT belgesi yenileme', 'Ölçü cihazı kalibrasyonu', 'İşletme sorumluluğu sözleşme yenileme'];
  function isTarihForm(g) {
    var I = isI(), v = g && g.tur === 'isletme' ? ['YG aylık işletme ziyareti', 'ay'] : g && g.tur === 'kontrol' ? ['Periyodik kontrol', 'yil'] : ['', '']; return '<form data-is-tf class="og-form" style="margin-top:12px"><fieldset>' + isF('t.ad', 'Yapılacak', v[0], { tam: 1, liste: 'isOneri', yer: 'örn. SEDAŞ başvurusu' }) + isF('t.tarih', 'Tarih', ISS.sek === 'tak' && ISS.gun ? ISS.gun : '', { tip: 'date' }) + isF('t.tekrar', 'Tekrar', v[1], { sec: isSec(I.TEKRAR) }) +
      (g ? '' : isF('t.is', 'İş', '', { tam: 1, sec: [['', 'Bir işe bağlı değil']].concat(Object.keys(ISS.db.k).filter(function (id) { return ISS.db.k[id].durum !== 'bitti'; }).map(function (id) { return [id, isAd(ISS.db.k[id])]; })) })) + '<p class="is-uyari" data-is-tu role="alert"></p></fieldset><button type="submit" class="btn">Tarih ekle</button><datalist id="isOneri">' + IS_ONERI.map(function (q) { return '<option value="' + esc(q) + '">'; }).join('') + '</datalist></form>';
  }
  function isSatir(e) {
    var I = isI(), f = I.fark(e.tarih, isBugun()); return '<div class="is-t' + (f < 0 ? ' gec' : '') + '"><time datetime="' + e.tarih + '">' + e.tarih.slice(8) + '.' + e.tarih.slice(5, 7) + '<small>' + e.tarih.slice(0, 4) + '</small></time><div><b>' + esc(e.ad) + '</b><p>' + esc([isKalan(e.tarih), e.tekrar ? I.TEKRAR[e.tekrar].toLocaleLowerCase('tr') : '', e.alt].filter(Boolean).join(' · ')) + '</p></div><div class="is-d">' +
      (e.elle ? '<button type="button" class="btn sm" data-is-yap="' + esc(e.id) + '">Yapıldı</button><button type="button" class="btn sm dan" data-is-tsil="' + esc(e.id) + '" aria-label="' + esc(e.ad) + ' tarihini sil">Sil</button>' : e.pr ? '<button type="button" class="btn sm" data-is-pac="' + esc(e.pr) + '">Aç</button>'   : e.pt ? '<button type="button" class="btn sm" data-is-ptac="' + esc(e.pt) + '">Aç</button>' : e.rp ? '<button type="button" class="btn sm" data-is-rac="' + esc(e.rp) + '">Aç</button>' : '') + '</div></div>';
  }
  function isTakHtml() {
    var I = isI(), b = isBugun(), L = isTumu(), ay = ISS.ay = ISS.ay || b.slice(0, 7), y = +ay.slice(0, 4), a = +ay.slice(5), G = {}; L.forEach(function (e) { I.ayda(e, y, a).forEach(function (t) { (G[t] = G[t] || []).push(e); }); });
    var ilk = (new Date(y, a - 1, 1).getDay() + 6) % 7, h = ''; for (var i = 0; i < ilk; i++) h += '<span class="is-g dis" aria-hidden="true"></span>';
    for (var g = 1; g <= I.sonGun(y, a); g++) { var t = ay + '-' + (g < 10 ? '0' : '') + g, n = (G[t] || []).length; h += '<button type="button" class="is-g' + (t === b ? ' bugun' : '') + '" data-is-gun="' + t + '" aria-pressed="' + (ISS.gun === t) + '" aria-label="' + I.tr(t) + (n ? ', ' + n + ' iş' : '') + '">' + g + (n ? '<em>' + (G[t].slice(0, 3).map(function () { return '<u' + (t < b ? ' class="gec"' : '') + '></u>'; }).join('')) + '</em>' : '') + '</button>'; }
    var gr = function (ad, l) { return l.length ? '<h3>' + ad + '</h3>' + l.map(isSatir).join('') : ''; }, f = function (e) { return I.fark(e.tarih, b); };
    var liste = ISS.gun ? '<h2>' + I.tr(ISS.gun) + '</h2>' + ((G[ISS.gun] || []).map(function (e) { return isSatir(e); }).join('') || '<p class="is-uc">Bu günde kayıt yok.</p>') + '<p style="margin:10px 0 0"><button type="button" class="btn sm" data-is-is="hepsi">Bütün tarihleri göster</button></p>' :
      '<h2>Yapılacaklar</h2>' + (L.length ? gr('Geciken', L.filter(function (e) { return f(e) < 0; })) + gr('7 gün içinde', L.filter(function (e) { return f(e) >= 0 && f(e) <= 7; })) + gr('30 gün içinde', L.filter(function (e) { return f(e) > 7 && f(e) <= 30; })) + gr('Daha sonra', L.filter(function (e) { return f(e) > 30; })) : '<p class="is-uc">Kayıtlı tarih yok.</p>');
    return '<div class="is-iki"><div><div class="is-kutu"><div class="is-ay-ust"><button type="button" class="btn sm" data-is-ay="-1" aria-label="Önceki ay">←</button><h2>' + new Date(y, a - 1, 1).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }) + '</h2><button type="button" class="btn sm" data-is-ay="1" aria-label="Sonraki ay">→</button></div><div class="is-ay">' + ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map(function (q) { return '<i>' + q + '</i>'; }).join('') + h + '</div></div>' +
      '<div class="is-kutu" style="margin-top:14px"><h2>Tarih ekle</h2>' + isTarihForm(null) + '</div></div><div class="is-kutu">' + liste + (L.length ? '<h3>Telefon takvimine aktar</h3><p class="is-uc" style="margin:0 0 8px">Dosyayı telefonda açınca takvim uygulaması eklemeyi sorar. Sonradan değişen tarihler için dosyayı yeniden indirin.</p><label class="og-f sec"><input type="checkbox" data-is-adli' + (ISS.adli ? ' checked' : '') + '>İş, proje ve tesis adları da yazılsın</label><div class="is-alt"><button type="button" class="btn" data-is-is="ics">Takvim dosyası indir (.ics)</button></div>' : '') + '</div></div>';
  }

  // ------------------------------------------------------------ yazılar
  function isYO() { var Y = ISS.y, g = ISS.db.k[Y.is] || {}, M = S.M || {}, o = { tarih: isBugun(), kurum: 'SEDAŞ', yer: isI().yer(g), kurulu: g.kurulu, talep: g.talep, trafo: g.trafo, gerilim: g.tur === 'og' || +g.trafo > 0 ? 'og' : 'ag', kabTur: g.tur === 'agb' ? 'agb' : g.tur === 'proje' || g.tur === 'guc' ? 'ic' : 'og', kullanim: 'tesis', muKonu: 'evrak', taTur: 'proje', muellif: M.muellifAd, unvan: M.unvan, sicil: M.odaSicil, smm: M.smm, firma: M.firmaUnvan }; Object.keys(Y.o).forEach(function (k) { o[k] = Y.o[k]; }); return o; }
  function isYaziHtml() {
    var I = isI(), Y = ISS.y, o = isYO(), D = ISS.db, A = { kullanim: ['Kullanım', { sec: I.KULLANIM.map(function (q) { return [q, q.charAt(0).toLocaleUpperCase('tr') + q.slice(1)]; }) }], kurulu: ['Kurulu güç (kW)', { sayi: 1 }], talep: [Y.k === 'guc' ? 'İstenen güç (kW)' : 'Talep gücü (kW)', { sayi: 1 }], gerilim: ['Besleme', { sec: [['ag', 'Alçak gerilim'], ['og', 'Orta gerilim (özel trafo)']] }], trafo: ['Trafo gücü (kVA)', { sayi: 1 }], tesisat: ['Tesisat no', { yer: 'yalnız yazıya girer' }], mevcut: ['Mevcut sözleşme gücü (kW)', { sayi: 1 }], gerekce: ['Artışın nedeni', { tam: 1, yer: 'örn. Yeni makine parkuru' }], nokta: ['Kesilecek nokta', { tam: 1, yer: 'örn. abone SDK çıkışı' }], kTarih: ['Kesinti tarihi', { tip: 'date' }], kBas: ['Başlangıç saati', { tip: 'time' }], kBit: ['Bitiş saati', { tip: 'time' }], kIs: ['Yapılacak iş', { tam: 1, yer: 'örn. ölçü hücresi değişimi' }], kabTur: ['Kabulü yapılacak tesis', { tam: 1, sec: [['og', 'Trafo merkezi'], ['agb', 'AG bağlantı hattı'], ['ic', 'İç tesisat']] }], onayNo: ['Proje onay tarihi / no', { tam: 1, yer: 'örn. 12.11.2026 tarihli onay' }], kapsam: ['Yetki kapsamı', { tam: 1, yer: 'boşsa proje hazırlama ve onay takibi' }], taTur: ['Taahhüt', { tam: 1, sec: [['proje', 'Proje müellifi taahhüdü'], ['yapim', 'Yapım (onaylı projeye uygunluk) taahhüdü']] }], muKonu: ['Yazının konusu', { tam: 1, sec: Object.keys(I.MUKONU).map(function (k) { return [k, I.MUKONU[k][0]]; }) }], muTarih: ['Tarih', { tip: 'date' }] };
    var T = I.YAZI[Y.k];
    return '<div class="is-iki dar"><div class="is-kutu"><h2>Yazı</h2><div class="og-form"><fieldset>' + isF('y.k', 'Yazı türü', Y.k, { tam: 1, sec: Object.keys(I.YAZI).map(function (k) { return [k, I.YAZI[k].ad]; }) }) + isF('y.is', 'Bilgiler hangi işten gelsin', Y.is, { tam: 1, sec: [['', 'İş seçmeden yaz']].concat(Object.keys(D.k).map(function (id) { return [id, isAd(D.k[id])]; })) }) +
      isF('o.tarih', 'Yazı tarihi', o.tarih, { tip: 'date' }) + (T.kisi || Y.k === 'taahhut' ? '' : isF('o.kurum', 'Kurum', o.kurum)) + isF('o.yer', 'Adres / parsel', o.yer, { tam: 1, yer: 'İl, ilçe, mahalle, ada, parsel' }) + T.f.map(function (k) { return isF('o.' + k, A[k][0], o[k], A[k][1]); }).join('') + '</fieldset></div><p class="is-uc" style="margin:14px 0 0">Müşteri adı burada sorulmaz; imza ve isim yerleri noktalı gelir, Word\'de ya da çıktıda doldurursunuz. Bu alanlar ve yazı kaydedilmez.</p></div>' +
      '<div class="is-kutu"><h2>Metin</h2><textarea id="isMetin" class="is-yazi" aria-label="Yazı metni" spellcheck="true"></textarea><p class="is-uc" id="isMetinNot" style="margin:8px 0 0"></p><div class="is-alt"><button type="button" class="btn pri" data-is-is="word">Word indir</button><button type="button" class="btn" data-is-is="kopya">Metni kopyala</button><button type="button" class="btn" data-is-is="bastan" hidden>Alanlardan yeniden yaz</button></div></div></div>';
  }
  function isYaziTaze(kur) {   // elle düzeltilen metin, alan değişince ezilmez
    var t = $('#isMetin'), n = $('#isMetinNot'), I = isI(), Y = ISS.y; if (!t) return; if (!Y.elle) { t.value = I.duz(I.yazi(Y.k, isYO())); } else if (kur) t.value = Y.metin;
    var b = (t.value.match(/\.{4,}/g) || []).length; n.textContent = (Y.elle ? 'Metni elle değiştirdiniz; soldaki alanlar artık metni değiştirmez. ' : '') + (b ? b + ' yer noktalı: indirmeden önce ya da imzada doldurun.' : ''); var d = document.querySelector('[data-is-is=bastan]'); if (d) d.hidden = !Y.elle;
  }
  function isWord() {
    var I = isI(), Y = ISS.y, m = ($('#isMetin') || {}).value || '', y = I.yazi(Y.k, isYO()); if (Y.elle) y = isCozumle(m, y); var enc = new TextEncoder();
    dosyaKaydet(I.YAZI[Y.k].ad.replace(/[\\/:*?"<>|]+/g, ' ') + ' ' + isBugun() + '.docx', window.TuelsanSema.zip(I.docx(y).map(function (f) { return { ad: f.ad, veri: enc.encode(f.m) }; })));
  }
  // elle düzenlenen metin yeniden bölünür: baştaki ve sondaki bölümler yerinde duruyorsa biçimini korur, tanınmayan her bölüm paragraf olur
  function isCozumle(m, y0) {
    var B = m.replace(/\r/g, '').split(/\n\s*\n/).map(function (s) { return s.replace(/\s+$/, ''); }).filter(function (s) { return s.trim(); }), y = { tarih: '', kurum: '', konu: '', hitap: '', par: [], imza: [], ek: [], bas: y0.bas };
    if (B.length && /^\s*\d{1,2}\.\d{1,2}\.\d{4}\s*$/.test(B[0])) y.tarih = B.shift().trim(); if (y0.kurum && B.length && !/^Konu:/i.test(B[0]) && B[0].length < 160 && (!y0.bas || B[0].trim() !== y0.konu)) y.kurum = B.shift();
    if (B.length && /^Konu:/i.test(B[0])) { y.konu = B.shift().replace(/^Konu:\s*/i, ''); y.bas = false; } else if (y0.bas && B.length) y.konu = B.shift(); if (B.length && /^Sayın /.test(B[0])) y.hitap = B.shift();
    if (B.length && /^Ekler?:/i.test(B[B.length - 1])) y.ek = B.pop().split('\n').slice(1).map(function (s) { return s.replace(/^\s*\d+[.\-)]\s*/, ''); }).filter(Boolean); if (B.length > 1 && B[B.length - 1].length < 260 && !/[.:;]$/.test(B[B.length - 1].replace(/\.{4,}$/, ''))) y.imza = B.pop().split('\n');
    y.par = B; return y;
  }

  // ------------------------------------------------------------ olaylar
  function isProjeBilgi(g, id) { var q = isProjeler().filter(function (z) { return z.id === id; })[0]; if (!q) return false; var p = q.p, R = null; try { R = id === S.aktif && S.R ? S.R : H.hesapla(p); } catch (e) { } g.proje = id; g.il = p.il || ''; g.ilce = p.ilce || ''; g.mah = p.mahalle || ''; g.ada = String(p.ada || ''); g.parsel = String(p.parsel || ''); if (R && R.toplamKurulu > 0) { g.kurulu = String(Math.round(R.toplamKurulu / 10) / 100).replace('.', ','); g.talep = String(Math.round(R.toplamTalep / 10) / 100).replace('.', ','); } g.tur = p.tur === 'Güç artışı' ? 'guc' : p.tur === H.AGB_TUR ? 'agb' : g.tur; return true; }
  function isYeni(pid) { var g = isI().yeniIs(); if (pid) isProjeBilgi(g, pid); g.z = Date.now(); var id = isKimlik('is'); ISS.db.k[id] = g; ISS.sec = id; ISS.dur = ''; ISS.ara = ''; isKaydet(); isIc(); var f = document.querySelector('#isForm [data-is-a="g.ad"]'); if (f) { if (innerWidth <= 820) f.closest('.is-kutu').scrollIntoView({ block: 'start' }); f.focus({ preventScroll: true }); } }
  function isAnaKapat() { var b = document.querySelector('[data-ana-git=proje]'); if (b) b.click(); }
  function isProjeGit(id) { if (!S.projeler[id]) { toast('Proje bulunamadı'); return; } isAnaKapat(); if (id !== S.aktif) { if (S.kirli) { clearTimeout(kayitZamanlayici); kaydet(); } projeAc(id); } S.sekme = 'takip'; render(); window.scrollTo(0, 0); }
  (function () {
    var k = document.getElementById('isSayfa'); if (!k) return;
    k.addEventListener('submit', function (e) {
      var f = e.target.closest('[data-is-tf]'); if (!f) return; e.preventDefault(); var I = isI(), v = function (q) { var x = f.querySelector('[data-is-a="t.' + q + '"]'); return x ? x.value.trim() : ''; }, u = f.querySelector('[data-is-tu]'), ad = v('ad'), t = v('tarih'), ks = I.kisisel(ad);
      u.textContent = !ad ? 'Yapılacak işi yazın.' : !I.gecerli(t) ? 'Tarihi seçin.' : ks ? 'Bu metinde ' + ks + ' var. Müşteri bilgisi burada tutulmaz; çıkarıp yeniden deneyin.' : ''; if (u.textContent) return;
      ISS.db.t.push({ id: isKimlik('t'), ad: ad, tarih: t, gun: +t.slice(8), tekrar: v('tekrar'), is: ISS.sek === 'is' ? ISS.sec : v('is') }); if (ISS.sek === 'tak') { ISS.ay = t.slice(0, 7); } isKaydet(); isIc(); toast('Tarih eklendi: ' + I.tr(t));
    });
    k.addEventListener('input', function (e) {
      var t = e.target, a = t.dataset && t.dataset.isA, D = ISS.db, I = isI(); if (t.matches('[data-is-ara]')) { ISS.ara = t.value; $('#isListe').innerHTML = isListe(); return; } if (t.id === 'isMetin') { ISS.y.elle = 1; ISS.y.metin = t.value; isYaziTaze(); return; } if (!a) return;
      if (/^g\./.test(a)) { var g = D.k[ISS.sec], q = a.slice(2), u = $('#isUyari'); if (!g || t.tagName === 'SELECT') return; var ks = q === 'ad' || q === 'not' || q === 'mah' ? I.kisisel(t.value) : ''; u.textContent = ks ? 'Bu alanda ' + ks + ' var. Müşteri bilgisi burada tutulmaz; çıkarana kadar değişiklik kaydedilmez.' : ''; t.setAttribute('aria-invalid', ks ? 'true' : 'false'); if (ks) return; g[q] = t.value; g.z = Date.now(); isKaydet(); $('#isListe').innerHTML = isListe(); $('#isBas').textContent = isAd(g); }
      else if (/^o\./.test(a)) { ISS.y.o[a.slice(2)] = t.value; isYaziTaze(); }
    });
    k.addEventListener('change', function (e) {
      var t = e.target, a = t.dataset && t.dataset.isA; if (t.matches('[data-is-proje]')) { if (t.value) isYeni(t.value); return; } if (t.matches('[data-is-dur]')) { ISS.dur = t.value; $('#isListe').innerHTML = isListe(); return; } if (t.matches('[data-is-adli]')) { ISS.adli = t.checked; return; } if (!a || t.tagName !== 'SELECT') return;
      if (/^g\./.test(a)) { var g = ISS.db.k[ISS.sec]; if (!g) return; g[a.slice(2)] = t.value; g.z = Date.now(); isKaydet(); $('#isListe').innerHTML = isListe(); $('#isForm').innerHTML = isForm(); }
      else if (a === 'y.k' || a === 'y.is') { if (ISS.y.elle && !window.confirm('Metinde elle yaptığınız değişiklikler silinsin mi?')) { t.value = ISS.y[a.slice(2)]; return; } ISS.y[a.slice(2)] = t.value; ISS.y.elle = 0; if (a === 'y.is') ISS.y.o = {}; isIc(); }
    });
    k.addEventListener('click', function (e) {
      var D = ISS.db, I = isI(), b = e.target.closest('button'); if (!b) return; var d = b.dataset, i = d.isIs;
      if (d.isSek) { ISS.sek = d.isSek; ISS.gun = ''; isCiz(); return; } if (d.isSec) { ISS.sec = d.isSec; isIc(); if (innerWidth <= 820) $('#isForm').scrollIntoView({ block: 'start' }); return; }
      if (d.isGun) { ISS.gun = ISS.gun === d.isGun ? '' : d.isGun; isIc(); return; } if (d.isAy) { ISS.ay = I.ayEkle(ISS.ay + '-01', +d.isAy).slice(0, 7); ISS.gun = ''; isIc(); return; }
      if (d.isYap) { D.t.forEach(function (q) { if (q.id === d.isYap) { I.yapildi(q, isBugun()); toast(q.bitti ? 'Yapıldı olarak işaretlendi' : 'Yapıldı. Sonraki tarih: ' + I.tr(q.tarih)); } }); isKaydet(); isIc(); return; }
      if (d.isTsil) { if (!d.onay) { d.onay = 1; b.textContent = 'Emin misiniz?'; setTimeout(function () { if (b.isConnected) { delete d.onay; b.textContent = 'Sil'; } }, 3500); return; } D.t = D.t.filter(function (q) { return q.id !== d.isTsil; }); isKaydet(); isIc(); return; }
      if (d.isPtac) { document.querySelector('[data-ana-git=prt]').click(); window.BeyPrt.git(d.isPtac, 5); return; } if (d.isPac) { isProjeGit(d.isPac); return; } if (d.isRac) { window.TuelsanRapor.ac(); var rid = d.isRac; setTimeout(function () { window.TuelsanRapor.duzenle(rid); }, 60); return; }
      var g = D.k[ISS.sec]; if (i === 'yeni') isYeni(); else if (i === 'yaz') { ISS.y = { k: { guc: 'guc', taahhut: 'taahhut', kontrol: 'musteri', isletme: 'kesinti' }[g.tur] || 'em', is: ISS.sec, o: {} }; if (g.tur === 'kontrol') ISS.y.o.muKonu = 'kontrol'; ISS.sek = 'yazi'; isCiz(); }
      else if (i === 'proje') isProjeGit(g.proje); else if (i === 'projeden') { if (isProjeBilgi(g, g.proje)) { g.z = Date.now(); isKaydet(); isIc(); toast('Yer ve güç bilgileri projeden alındı'); } }
      else if (i === 'sil') { if (!d.onay) { d.onay = 1; b.textContent = 'İş ve tarihleri silinsin mi?'; setTimeout(function () { if (b.isConnected) { delete d.onay; b.textContent = 'İşi sil'; } }, 3500); return; } delete D.k[ISS.sec]; D.t = D.t.filter(function (q) { return q.is !== ISS.sec; }); if (ISS.y.is === ISS.sec) ISS.y = { k: 'em', is: '', o: {} }; ISS.sec = null; isKaydet(); isIc(); }
      else if (i === 'hepsi') { ISS.gun = ''; isIc(); } else if (i === 'bastan') { ISS.y.elle = 0; isYaziTaze(true); } else if (i === 'word') isWord();
      else if (i === 'kopya') { var m = $('#isMetin'), ok = function () { toast('Metin kopyalandı'); }, eski = function () { m.select(); try { document.execCommand('copy'); ok(); } catch (x) { toast('Kopyalanamadı; metni seçip Ctrl+C yapın'); } }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(m.value).then(ok, eski); else eski(); }
      else if (i === 'ics') { var L = isTumu().map(function (q) { return Object.assign({}, q, { ad: ISS.adli ? [q.ad, q.alt].filter(Boolean).join(' - ') : q.kod }); }); dosyaKaydet('BEY_PROJE_Takvim_' + isBugun() + '.ics', new TextEncoder().encode(I.ics(L, isBugun())).buffer); }
    });
    window.BeyIs = { ac: function () { isYukle(); isCiz(); }, rozet: isRozet }; setTimeout(isRozet, 1500);
  })();
