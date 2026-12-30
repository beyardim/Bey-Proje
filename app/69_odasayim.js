  // ------------------------------------------------------------ Oda oda sembol sayımı: Denetim'in içinde, kapalı gelir. Sayım odasayim.js'te; planı değiştirmez. Sayıya basınca o semboller planda halkalanır.
  function osHtml(pl, pi) {
    if (!(pl.semboller || []).length || !tpMimari(pl)) return ''; var ac = TPV.say && TPV.say.plan === pl.id;
    var h = '<div class="oe os"><p class="oe-ust"><b>Oda oda sembol sayısı</b> <button type="button" class="btn sm' + (ac ? ' pri' : '') + '" data-act="osAc" data-i="' + pi + '" aria-expanded="' + String(!!ac) + '">' + (ac ? 'Kapat' : 'Tabloyu aç') + '</button>'; if (!ac) return h + '</p></div>';
    var r; try { r = window.TuelsanOdaSayim.say(pl, tpMimari(pl)); } catch (e) { console.error(e); return h + '</p><p class="note" style="margin:0">Sayım yapılamadı</p></div>'; }
    var dis = r.oda[r.oda.length - 1], hc = function (o, t, n, b) { if (!n) return '<td class="n"><span class="os-yok">–</span></td>'; var sc = ac && TPV.say.o === o && TPV.say.t === t; return '<td class="n"><button type="button" class="os-s' + (sc ? ' sec' : '') + '" data-act="osGor" data-i="' + pi + '" data-o="' + o + '" data-t="' + t + '" aria-pressed="' + String(sc) + '" title="Planda göster">' + (b ? '<b>' + n + '</b>' : n) + '</button></td>'; };
    return h + ' <button type="button" class="btn sm" data-act="osKopya" data-i="' + pi + '">Excel için kopyala</button> <span class="note">Sayıya basın, semboller planda işaretlenir.</span></p>' +
      (dis && dis.A == null ? '<p class="note os-dis" style="margin:0 0 6px">' + dis.n + ' sembol hiçbir odaya düşmüyor; en alttaki satırdan bakın.</p>' : '') +
      '<div class="os-kay"><table><thead><tr><th>Oda</th><th class="n">Toplam</th>' + r.tur.map(function (x) { return '<th class="n">' + esc(x.ad) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      r.oda.map(function (o, i) { return '<tr><td>' + esc(o.ad) + '</td>' + hc(i, '', o.n, 1) + r.tur.map(function (x) { return hc(i, x.t, (o.say[x.t] || []).length); }).join('') + '</tr>'; }).join('') +
      '<tr class="os-top"><td><b>Toplam</b></td>' + hc(-1, '', r.n, 1) + r.tur.map(function (x) { return hc(-1, x.t, x.n, 1); }).join('') + '</tr></tbody></table></div></div>';
  }
  function osIsaret(g, pl, dpr) {   // yalnız ekranda; pafta ve çıktılara girmez
    g.save(); g.setLineDash([]); g.globalAlpha = 1; g.strokeStyle = '#e8590c'; g.lineWidth = 3 * dpr; TPV.say.L.forEach(function (i) { var q = pl.semboller[i]; if (!q || !tpGorunur(q)) return; var a = q.r != null ? q.r * Math.PI / 180 : null, e = tpEk(q.x + (a != null ? Math.cos(a) * 0.12 : 0), q.y + (a != null ? Math.sin(a) * 0.12 : 0)); g.beginPath(); g.arc(e[0], e[1], Math.max(13 * dpr, 0.2 * TPV.s), 0, 6.3); g.stroke(); }); g.restore();
  }
  function osAct(act, b) {
    var pi = +b.dataset.i, pl = (S.P.tplan.planlar || [])[pi]; if (!pl) return; var yaz = function () { if (S.sekme === 'tplan') oeTazele(); else render(); };
    if (act === 'osAc') { TPV.say = TPV.say && TPV.say.plan === pl.id ? null : { plan: pl.id, o: null, t: null, L: [] }; yaz(); if ($('#tpTuval')) tpCiz(); return; }
    var r = window.TuelsanOdaSayim.say(pl, tpMimari(pl)); if (act === 'osKopya') { panoyaKopyala(window.TuelsanOdaSayim.metin(r), 'Tablo kopyalandı, Excel\'e yapıştırın'); return; }
    var o = +b.dataset.o, t = b.dataset.t, L = []; r.oda.forEach(function (x, i) { if (o >= 0 && i !== o) return; Object.keys(x.say).forEach(function (k) { if (!t || k === t) L = L.concat(x.say[k]); }); });
    if (TPV.say && TPV.say.plan === pl.id && TPV.say.o === o && TPV.say.t === t) { TPV.say = { plan: pl.id, o: null, t: null, L: [] }; yaz(); if ($('#tpTuval')) tpCiz(); return; }   // yeniden basınca işaret kalkar
    var ayri = S.sekme !== 'tplan' || tpVeri().aktif !== pi; tpVeri().aktif = pi; TPV.say = { plan: pl.id, o: o, t: t, L: L }; if (ayri) alanaGit('tplan', '');
    if (L.length && !L.some(function (i) { return tpGorunur(pl.semboller[i]); })) tpAkimSec(tpAkim() === 'zayif' ? 'kuvvet' : 'zayif', 1);   // hepsi öbür plandaysa o plana geçilir
    document.body.classList.remove('tp-altacik'); TPV.s = 0; oeTazele(); tpCiz(); var cv = $('#tpTuval'); if (cv) cv.scrollIntoView({ block: 'center' });
  }
