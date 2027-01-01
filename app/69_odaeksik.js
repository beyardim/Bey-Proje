  // ------------------------------------------------------------ Oda oda eksik listesi: Denetim sekmesinin başında. Hesap odaeksik.js'te.
  function oeSy(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function oeListe(pl) {
    var Mi = tpMimari(pl), hd = pl.hedef, tek = !hd || (S.P.tplan.planlar || []).filter(function (x) { return x.hedef === hd; }).length < 2;
    return window.TuelsanOdaEksik.liste(pl, Mi, { tekPlan: tek, ham: tpOrijinal(pl), sec: linSec() });
  }
  function oeHtml(pl, pi) {   // → { h, say }; say null: liste kurulamadı (eski satırlar görünür)
    var L; if (!(pl.semboller || []).length || !tpOdalar(pl).length) return { h: '', say: null }; try { L = oeListe(pl); } catch (e) { console.error(e); return { h: '', say: null }; }
    if (!L.length) return { h: '<p class="oe-ust oe-tamam"><b>Oda oda:</b> eksik bulunmadı</p>', say: 0 };
    var G = [], M = {}; L.forEach(function (o) { var k = o.no + '|' + o.oda; if (!M[k]) { M[k] = { ad: o.oda, L: [] }; G.push(M[k]); } M[k].L.push(o); });
    var eks = L.filter(function (o) { return o.tur !== 'öneri'; }).length, on = L.length - eks, orta = L.filter(function (o) { return o.duzelt === 'ortala'; }).length;
    return { say: eks, h: '<div class="oe"><p class="oe-ust"><b>Oda oda</b> <span class="note">' + [eks ? eks + ' eksik' : '', on ? on + ' öneri' : ''].filter(Boolean).join(' · ') + ' · satıra tıklayın, planda o yer açılır</span>' + (orta > 1 ? ' <button type="button" class="btn sm" data-act="oeDuzelt" data-ne="hepsi" data-i="' + pi + '" title="Listedeki bütün armatürleri odalarında ortalar">Armatürlerin hepsini ortala</button>' : '') + '</p>' +
      G.map(function (g) { return '<div class="oe-oda"><b class="oe-ad">' + esc(g.ad) + '</b><div class="oe-l">' + g.L.map(function (o) {
        var yer = ' data-i="' + pi + '" data-x="' + oeSy(o.x) + '" data-y="' + oeSy(o.y) + '"' + (o.hedef != null ? ' data-h="' + o.hedef + '"' : '') + (o.cihaz ? ' data-t="' + o.cihaz + '"' : '');
        return '<div class="oe-s"><button type="button" class="oe-git" data-act="oeGit"' + yer + ' title="Planda göster"><span class="chip ' + (o.tur === 'öneri' ? 'info' : 'warn') + '">' + o.tur + '</span> ' + esc(o.mesaj) + '</button>' + (o.duzelt ? '<button type="button" class="btn sm" data-act="oeDuzelt" data-ne="' + o.duzelt + '"' + yer + '>' + (o.duzelt === 'cihaz' ? 'Çıkışı koy' : 'Düzelt') + '</button>' : '') + '</div>'; }).join('') + '</div></div>'; }).join('') +
      '<p class="note" style="margin:6px 0 0">Öneriler çizim alışkanlığıdır, yönetmelik şartı değildir.</p></div>' };
  }
  function oeIsaret(g, dpr) { var e = tpEk(TPV.oeYer.p[0], TPV.oeYer.p[1]); g.save(); g.setLineDash([]); g.globalAlpha = 1; g.strokeStyle = '#e8590c'; g.lineWidth = 3 * dpr; g.beginPath(); g.arc(e[0], e[1], 20 * dpr, 0, 6.3); g.stroke(); g.restore(); }
  function oeTazele() { var d = main.querySelector('#tpAlt [data-altsekme=denetim]'); if (d && !d.hidden) d.innerHTML = tpDenetimHtml([tpVeri().aktif]); }
  // linye numaralarını boşluksuz sıralar; tabloya aktarılmış satırların bağı da yeni numaraya geçer. Dönüş: değişen linye sayısı
  function oeNumara(pl) { var n = 0; var no9 = (pl.semboller || []).map(function (q) { return q.l; }).filter(function (v) { return typeof v === 'number'; }), tek9 = !pl.hedef || (S.P.tplan.planlar || []).filter(function (x) { return x.hedef === pl.hedef; }).length < 2; if (!no9.length) return 0; n = window.TuelsanOdaEksik.numaraSirala(pl, tek9 ? 1 : Math.min.apply(null, no9)); var hd = tpHedef(pl); if (n && hd && pl.linyeHat) { var ters = {}; Object.keys(pl.linyeHat).forEach(function (k) { ters[pl.linyeHat[k]] = +k; }); (hd.o.hatlar || []).forEach(function (h) { if (h.plan === pl.id && ters[h.uid] != null) h.planLinye = ters[h.uid]; }); } return n; }
  function oeAct(act, b) {
    var i = +b.dataset.i, pl = (S.P.tplan.planlar || [])[i], p = [+b.dataset.x, +b.dataset.y]; if (!pl) return;
    if (act === 'oeGit') {
      document.body.classList.remove('tp-altacik'); var ayri = S.sekme !== 'tplan' || tpVeri().aktif !== i; tpVeri().aktif = i; TPV.secler = []; TPV.olc = null; TPV.sec = b.dataset.h != null && pl.semboller[+b.dataset.h] ? +b.dataset.h : null;
      TPV.oeYer = { plan: pl.id, p: p }; if (ayri) alanaGit('tplan', ''); TPV.odak = p; tpCiz(); tpSecPanel(); var cv = $('#tpTuval'); if (cv) cv.scrollIntoView({ block: 'center' });
      clearTimeout(S.oeSay); S.oeSay = setTimeout(function () { TPV.oeYer = null; if ($('#tpTuval')) tpCiz(); }, 6000); return;
    }
    if (b.dataset.ne === 'cihaz') {   // en yakın duvara konur; tek adımda geri alınır
      if (!window.TuelsanKat.TUR[b.dataset.t]) return; tpVeri().aktif = i; V.kimlikVer(S.P); var ar9 = TPV.arac, q9; TPV.arac = b.dataset.t; try { q9 = tpKoy(pl, p); } finally { TPV.arac = ar9; }
      TPV.oeYer = { plan: pl.id, p: [q9.x, q9.y] }; hesapla(); toast((window.TuelsanKat.TUR[q9.t] || {}).ad + ' çıkışı kondu' + (typeof q9.l === 'number' ? ' · L' + q9.l : ' · linyesi yok') + ' · Ctrl+Z geri alır'); tpCiz(); if (S.sekme === 'tplan') oeTazele(); else render(); return;
    }
    var ne = b.dataset.ne, n = 0, Mi = tpMimari(pl); tpVeri().aktif = i; geriAdim(); V.kimlikVer(S.P); TPV.oeYer = null;
    if (ne === 'aydtopla') { var fz = linM().aydFazla(pl, linSec()); if (S.sekme !== 'tplan') alanaGit('tplan', ''); if (fz) aydSor(pl, fz); return; }
    if (ne === 'bagla') { var oB = ldM().onar(pl, Mi, linSec()); oeNumara(pl); toast(onarMetin(oB)); }
    else if (ne === 'numara') {   // tabloya aktarılmış satırların bağı da yeni numaraya geçer
      n = oeNumara(pl);
      TPV.linye = 'oto'; toast(n ? n + ' linyenin numarası düzeldi · Ctrl+Z geri alır' : 'Numaralar zaten sıralı');
    } else {
      var hedef = ne === 'hepsi' ? oeListe(pl).filter(function (o) { return o.duzelt === 'ortala'; }).map(function (o) { return pl.semboller[o.hedef]; }) : [pl.semboller[+b.dataset.h]];
      n = ldM().armOrtala(pl, Mi, hedef.filter(Boolean)); toast(n ? n + ' armatür yerine taşındı · Ctrl+Z geri alır' : 'Armatür zaten yerinde');
    }
    tpDegisti(); hesapla(); if (S.sekme === 'tplan') oeTazele(); else render();
  }
