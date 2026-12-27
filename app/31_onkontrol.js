  // ------------------------------------------------------------ SEDAŞ ÖN KONTROLÜ: plan, yükleme tablosu, tek hat ve kolon şeması birbirini tutuyor mu (Kontrol sekmesinin başında). Karşılaştırma onkontrol.js'te.
  function okPlanlar() {
    var K = window.TuelsanKat; return ((S.P.tplan || {}).planlar || []).map(function (pl, i) {
      var hd = tpHedef(pl), L = [], kr = [], eks = 0; try { L = tpLinyeler(pl).filter(function (l) { return l.tur !== 'bos'; }); } catch (e) { console.error(e); }
      try { kr = tpDenetim(pl).filter(function (x) { return x.seviye === 'KRİTİK'; }).map(function (x) { return x.ad + (x.deger && x.deger !== 'yok' ? ' (' + x.deger + ')' : ''); }); } catch (e) { console.error(e); } try { if (tpOdalar(pl).length) eks = oeListe(pl).filter(function (o) { return o.tur !== 'öneri' && o.kod !== 'linyesiz'; }).length; } catch (e) { console.error(e); }
      return { i: i, id: pl.id, ad: pl.ad || 'Plan ' + (i + 1), abone: hd ? hd.i : null, alt: hd ? hd.k : -1, linyeler: L.map(function (l) { return { no: l.no, sorti: l.sorti, guc: l.guc }; }), linyeHat: pl.linyeHat || null, sembol: (pl.semboller || []).filter(function (q) { return K.TUR[q.t] && K.TUR[q.t].g !== 'zayif'; }).length, linyesiz: linSay(pl), fark: pl.linyeHat ? tpAktarFark(pl, L) : [], kritik: kr, eksik: eks };
    }).filter(function (p) { return p.sembol || !(S.P.tplan.planlar[p.i].semboller || []).length; });   // yalnız zayıf akım olan plan karşılaştırılmaz
  }
  function okListe() {
    var z = teslimMaddeleri().filter(function (q) { return q.durum === 'eksik' && /^(Proje bilgileri|Müellif)$/.test(q.grup); });
    return window.TuelsanOnKontrol.liste(S.P, S.R, { SM: window.TuelsanSema, zorunlu: z, planlar: okPlanlar() });
  }
  function okHtml() {
    if (agbMi() || sntMi() || !S.R) return ''; var L; try { L = S.ok = okListe(); } catch (e) { console.error(e); return ''; }
    var sec = function (k) { return L.filter(function (q) { return q.durum === k; }); }, hz = sec('hazir'), ek = sec('eksik'), on = sec('oneri'), CL = { hazir: ['ok', 'HAZIR'], eksik: ['bad', 'EKSİK'], oneri: ['info', 'ÖNERİ'] };
    var satir = function (q) { var c = CL[q.durum], ic = '<span class="chip ' + c[0] + '">' + c[1] + '</span><span class="ok-ad"><b>' + esc(q.ad) + '</b>' + (q.not ? '<span class="ok-not">' + esc(q.not) + '</span>' : '') + '</span>';
      return q.git ? '<button type="button" class="ok-s" data-act="okGit" data-i="' + L.indexOf(q) + '" title="Düzeltilecek yere git">' + ic + '<span class="ok-ok" aria-hidden="true">→</span></button>' : '<div class="ok-s">' + ic + '</div>'; };
    return '<section class="panel" id="onKontrol"><h3>SEDAŞ ön kontrolü<span class="chip ' + (ek.length ? 'bad' : 'ok') + '" style="margin-left:8px">' + (ek.length ? ek.length + ' eksik' : 'hazır') + '</span></h3><p class="note" style="margin:0 0 8px">Plan, yükleme tablosu, tek hat ve kolon şeması birbirini tutuyor mu? Satıra tıklayın, düzeltilecek yer açılır.</p>' +
      ek.concat(on).map(satir).join('') + (hz.length ? '<details class="ok-hazir"' + (ek.length ? '' : ' open') + '><summary>Hazır olanlar (' + hz.length + ')</summary>' + hz.map(satir).join('') + '</details>' : '') + '</section>';
  }
  function okGit(i) {
    var q = (S.ok || [])[i], g = q && q.git; if (!g) return;
    if (g.kk != null) { kontrolGit(S.R.kontrol[g.kk]); return; }
    if (g.plan != null) { tpVeri().aktif = g.plan; TPV.sec = null; TPV.secler = []; TPV.altSekme = g.alt; alanaGit('tplan', 'tpAlt'); return; }
    if (g.abone != null) { if (g.abone >= 0) S.abSec = g.abone; alanaGit('aboneler', g.id || ''); return; }
    alanaGit(g.sekme, g.id || '');
  }
