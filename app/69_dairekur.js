  // ------------------------------------------------------------ Tek tuşla daire tesisatı: Yerleştir > Daire tesisatını kur. Yer kuralları dairekur.js'te; linyeleme ve düzenleme var olan işlevlerle.
  function dkSor() {
    var pl = tpPlan(), D = window.TuelsanDaireKur; if (!pl) return; if (!tpMimari(pl)) { toast('Önce mimari planı yükleyin'); return; } if (!tpOdalar(pl).length) { toast('Planda oda bulunamadı: "Oda sınırı" aracıyla açık yerleri kapatın'); return; }
    var adsiz = tpOdalar(pl).filter(function (o) { return /^mahal \d/i.test(o.isim); }).length, var_ = (pl.semboller || []).length, tf = ''; try { tf = window.TuelsanTefris.ozet(window.TuelsanTefris.bul(tpOrijinal(pl), tpMimari(pl))); } catch (e) { console.error(e); }
    pencere('<h3>Daire tesisatını kur</h3><p class="note">Oda adına göre priz, armatür, anahtar, TV ve telefon prizi konur; linyeler çekilir, hatlar düzenlenir.' + (pl.pano ? '' : ' Pano yoksa giriş kapısının yanına önerilir.') + (var_ ? ' Koyduğunuz ' + var_ + ' sembol yerinde kalır, yalnız eksikler eklenir.' : '') + '</p>' + (adsiz ? '<p class="note"><b>' + adsiz + ' mahallin adı yok:</b> oralara yalnız armatür konur. Önce ad verirseniz priz de konur.</p>' : '') +
      '<p class="note" id="dkTefris">' + (tf ? 'Plandan tanınan: <b>' + esc(tf) + '</b>. Fırın ocağa, bulaşık makinesi evyeye, prizler tezgâha göre konur; küvet ve duşa 60 cm’den yakın priz konmaz (EİTY md. 63).' : 'Planda tezgâh, küvet ya da duş çizimi tanınamadı: cihazlar en uzun boş duvara konur.') + '</p>' +
      '<p style="margin:10px 0 4px"><b>Konacak cihazlar</b></p><div class="dk-cihaz">' + D.CIHAZ.map(function (c) { return '<label class="chk"><input type="checkbox" data-dk="' + c[0] + '"' + (c[2] ? ' checked' : '') + '> ' + esc(c[1]) + '</label>'; }).join('') + '</div>' +
      '<div class="pencere-alt"><button type="button" class="btn" data-act="pencereKapat">Vazgeç</button><button type="button" class="btn pri" data-act="dkKur" autofocus>Kur</button></div>');
  }
  // gece 2026-12-29: Yerleştir > Ticarethane tesisatını kur (dükkân, ofis). Daireninkiyle aynı işlev; mahal adına göre tavan armatürü, genel priz, kasa ve tabela çıkışı
  function dkIsyeriMi(pl) { var h = tpHedef(pl); return !!(h && !h.al && h.o.cins && h.o.cins !== 'KONUT') || tpOdalar(pl).some(function (o) { return /satis/.test(window.TuelsanDaireKur.isyeriTur(o.isim)) || /ofis|büro|toplantı/.test(String(o.isim).toLocaleLowerCase('tr')); }); }
  function dkSorIs() {
    var pl = tpPlan(), D = window.TuelsanDaireKur, K = window.TuelsanKat; if (!pl) return; if (!tpMimari(pl)) { toast('Önce mimari planı yükleyin'); return; } if (!tpOdalar(pl).length) { toast('Planda oda bulunamadı: "Oda sınırı" aracıyla açık yerleri kapatın'); return; }
    var var_ = (pl.semboller || []).length, say = function (k, et, v) { return '<label class="field" style="margin:0"><span>' + et + '</span><input data-dkis="' + k + '" class="num" inputmode="decimal" value="' + v + '"></label>'; }, satis = tpOdalar(pl).some(function (o) { return D.isyeriTur(o.isim) === 'satis'; }), ofis = tpOdalar(pl).some(function (o) { return D.isyeriTur(o.isim) === 'ofis'; });
    pencere('<h3>Ticarethane tesisatını kur</h3><p class="note">Mahal adına göre tavan armatürü, anahtar, genel priz, kasa ve tabela çıkışı konur; linyeler çekilir, hatlar düzenlenir. Armatür sayısı programın aydınlatma hesabından gelir. Tuvalet ve banyoda daire kuralları geçerlidir.' + (pl.pano ? '' : ' Pano yoksa girişe yakın önerilir.') + (var_ ? ' Koyduğunuz ' + var_ + ' sembol yerinde kalır, yalnız eksikler eklenir.' : '') + '</p>' +
      '<p style="margin:10px 0 4px"><b>Konacak çıkışlar</b></p><div class="dk-cihaz">' + D.ISYERI.map(function (c) { return '<label class="chk"><input type="checkbox" data-dk="' + c[0] + '"' + (c[2] && !(ofis && !satis && c[0] !== 'suisitici') ? ' checked' : '') + '> ' + esc(c[1]) + '</label>'; }).join('') + '</div>' +
      '<p style="margin:12px 0 4px"><b>Öneri değerler</b></p><div class="fields dk-oneri">' + say('satisM2', 'Satış alanında bir priz (m²)', D.ONERI.satisM2) + say('ofisM2', 'Ofiste bir priz (m²)', D.ONERI.ofisM2) + say('kasa', 'Kasa çıkışı (W)', K.TUR.kasa.w) + say('tabela', 'Tabela çıkışı (W)', K.TUR.tabela.w) + '</div>' +
      '<p class="note" style="margin-top:8px">Bu değerler yönetmelikten gelmez, programın önerisidir; projeye göre değiştirin. Her sembol sonradan taşınır, silinir, gücü değiştirilir.</p>' +
      '<div class="pencere-alt"><button type="button" class="btn" data-act="pencereKapat">Vazgeç</button><button type="button" class="btn pri" data-act="dkKurIs" autofocus>Kur</button></div>');
  }
  function dkKur(iy) {
    var pl = tpPlan(), ist = {}; document.querySelectorAll('dialog[open] [data-dk]').forEach(function (e) { ist[e.dataset.dk] = e.checked; }); var sy = {}; document.querySelectorAll('dialog[open] [data-dkis]').forEach(function (e) { var v = parseFloat(String(e.value).replace(',', '.')); if (v > 0) sy[e.dataset.dkis] = v; }); pencereKapat(); if (!pl) return; toast('Tesisat kuruluyor, büyük planda 20 saniye kadar sürebilir');
    setTimeout(function () {
      geriIzle(); V.kimlikVer(S.P); var Mi = tpMimari(pl), X = linM(), h = tpHedef(pl), once = JSON.stringify(pl), onceN = pl.semboller.length, eskiL = pl.semboller.some(function (q) { return typeof q.l === 'number'; }), r;
      try {
        r = window.TuelsanDaireKur.yerlestir(pl, Mi, { cihaz: ist, ham: tpOrijinal(pl), isyeri: iy, satisM2: sy.satisM2, ofisM2: sy.ofisM2 }); if (iy && !r.hata) pl.semboller.slice(onceN).forEach(function (q) { if ((q.t === 'kasa' || q.t === 'tabela') && sy[q.t]) q.W = sy[q.t]; }); if (!r.hata) { V.kimlikVer(S.P); TPV.anahtarNot = null;
          if (eskiL || linElle(pl)) X.otomatik(pl, Mi, linSec(), false); else tpOtoLinye(pl);
          linDene(pl, function () { return ldM().kurDuzenle(pl, Mi); }); }
      } catch (e) { console.error(e); r = { hata: 'Tesisat kurulamadı' }; }
      if (r.hata) { var y = JSON.parse(once); Object.keys(pl).forEach(function (k) { delete pl[k]; }); Object.assign(pl, y); toast(r.hata); render(); return; }
      var oz = window.TuelsanDaireKur.ozet(r.ek); TPV.sec = null; TPV.secler = []; CAD.sec = []; TPV.linye = 'oto'; TPV.arac = 'sec'; TPV.altSekme = 'denetim';
      TPV.duzenNot = { plan: pl.id, m: (oz ? oz + ' eklendi. ' : 'Eklenecek eksik yok. ') + (r.pano ? 'Pano önerildi (' + r.pano + '). ' : '') + (r.not.length ? r.not.join('. ') + '. ' : '') + (iy ? 'Priz sayısı, kasa ve tabela güçleri ile yerleri öneridir; tabela çıkışı girişin yanında içeride gösterildi, cephedeki yerine göre taşıyın.' : r.tefris ? 'Plandan tanınan: ' + r.tefris + '. Tanınmayan tezgâh, küvet ya da duş varsa oradaki yerleri kontrol edin.' : 'Yerler öneridir: planda tezgâh, küvet ve duş tanınamadı; mutfak ve banyodaki yerleri kontrol edin.') + ' Eksikler aşağıda Denetim’de oda oda yazar.' };
      tpDegisti(); hesapla(); kaydetPlanla(); render(); toast((oz || 'Eklenecek eksik yok') + ' · Ctrl+Z geri alır');
    }, 40);
  }
