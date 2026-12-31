  // ------------------------------------------------------------ Klavye (gece 2026-12-30): iki çizim bölümünde aynı komut harfleri, Esc, Enter ile yineleme, uzunluğu doğrudan yazma.
  // Harf ya da sayı yazılınca komut satırında ve imlecin yanında görünür; Enter ya da Boşluk uygular, Backspace düzeltir, Esc siler.
  var KY = { yazi: '', son: null, agbSon: null };
  var KY_KOMUT = { L: 'cad_cizim', M: 'cad_move', CO: 'cad_copy', CP: 'cad_copy', O: 'cad_offset', TR: 'cad_trim', EX: 'cad_extend', E: 'sil', DI: 'olcu', J: 'cad_join', BR: 'cad_kir', S: 'cad_gerdir' };
  var KY_AGB = { L: 'kablo', M: 'tasi', CO: 'kopya', CP: 'kopya', O: 'ofset', TR: 'kirp', EX: 'uzat', RO: 'dondur', MI: 'yansit', SC: 'buyut', AR: 'dizi', BR: 'kir', J: 'birles', F: 'yuvarla', CHA: 'pah' };
  function kyKisa(T, a) { return Object.keys(T).filter(function (k) { return T[k] === a && k !== 'CP'; })[0] || ''; }
  function kyIpucu(T, a) { var k = kyKisa(T, a); return k ? ' · klavye: ' + k + ' + Enter' : ''; }
  function kyHarf(e) { return e.key.length === 1 && /[a-zA-ZçğıöşüÇĞİÖŞÜ]/.test(e.key) ? e.key.toLocaleUpperCase('tr').replace('İ', 'I') : ''; }
  // odak bir yazı kutusunda, açık pencerede ya da klavyeyle gelinmiş bir düğmede ise tuşlar çizime gitmez
  function kyBos(e) {
    var t = e.target; if (document.querySelector('dialog[open]')) return false; if (!t || t === document.body || t === document.documentElement || t.id === 'tpTuval') return true; if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return false;
    if (/^(BUTTON|SUMMARY|A)$/.test(t.tagName)) { var g = false; try { g = t.matches(':focus-visible'); } catch (x) { } return !g && !!t.closest('#tpCizim, .agb-arac'); } return true;
  }
  function kyYaz() { var say = /^[0-9@<,.-]/.test(KY.yazi); tpKomut(KY.yazi ? (say ? 'Uzunluk (m): ' : 'Komut: ') + KY.yazi + '  ↵ Enter' + (say ? ' · uzunluk<açı da olur: 2,5<45' : '') : cadAcik() && CAD.ipucu ? CAD.ipucu : ''); tpCiz(); }
  function kySil() { if (KY.yazi) { KY.yazi = ''; kyYaz(); } }
  function kyCiz(g, dpr) {   // yazılan, imlecin yanında
    if (!KY.yazi || !TPV.fare || S.sekme !== 'tplan') return; var x = TPV.fare[0] + 16 * dpr, y = TPV.fare[1] + 22 * dpr, m = KY.yazi; g.save(); g.font = '600 ' + 13 * dpr + 'px Inter, system-ui, sans-serif'; var w = g.measureText(m).width + 14 * dpr; g.fillStyle = '#1d2330'; g.fillRect(x, y - 14 * dpr, w, 20 * dpr); g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(m, x + 7 * dpr, y); g.restore();
  }
  // ---- yarım kalan iş (Esc önce onu bırakır)
  function kyYarim() { return !!(CAD.cizim || CAD.t || CAD.bagla || CAD.birle || CAD.linBir || CAD.pen || CAD.par || CAD.surukle || CAD.hareket || SB.p.length || SB.islem || SB.pen || SB.imp || CADEK.yay || CADEK.toplu.bekle || CADEK.toplu.pencere || CADEK.stil.kaynak || CADEK.bp.hedef); }
  function kyOlcer() { return !!(CAD.cizim && CAD.cizim.pts.length || CAD.t || CAD.hareket && CAD.hareket.a || sbRef() || olVar()); }   // sayı beklenen an
  function kySayi(pl, m) {
    if (olVar()) { olKoy(pl, m); return; }   // v259: duvar sembolünü köşeden ölçüyle koy
    if (TK_ARAC[TPV.arac]) {
      var H = CAD.hareket, r = cadM().girdiCoz(m, H.a, CAD.imlec && CAD.imlec.kis && CAD.imlec.kis.aci != null ? CAD.imlec.kis.aci : 0); if (!r) { toast('Girdi anlaşılamadı: 2,5 · 2,5<45 · @1,2'); return; } tkUygula(pl, r.p, false, r.p); return;
    }
    if (TPV.arac === 'cad_t' && CAD.t) { var son = cadRef(pl), t = cadM().girdiCoz(m, son, CAD.imlec && CAD.imlec.kis && CAD.imlec.kis.aci != null ? CAD.imlec.kis.aci : 0); if (!t) { toast('Girdi anlaşılamadı: 2,5 · 2,5<45 · @1,2'); return; } CAD.t.pts.push([+t.p[0].toFixed(3), +t.p[1].toFixed(3)]); tpCiz(); return; }
    cadGirdi(m);
  }
  function kyKomut(pl, k) {
    if (k === 'Z') { TPV.s = 0; tpCiz(); tpKomut(); return; } if (k === 'SS') { tpBenzer(); return; } if (k === 'U') { geriAlGenel(); return; }
    if (k === 'E' && ((TPV.secler || []).length || TPV.sec != null || CAD.sec.length || TPV.pncrOto || SB.sec.length)) { kySecSil(pl); return; }
    var a = KY_KOMUT[k]; if (!a) { tpKomut('“' + k + '” diye bir komut yok · L hat çiz, M taşı, CO kopyala, O offset, TR hat kes, EX uzat, E sil, DI ölçü, Z sığdır, SS benzerini seç'); return; } tpArac(a);
  }
  function kySecSil(pl) { if (SB.sec.length && !CAD.sec.length && !(TPV.secler || []).length && TPV.sec == null) { sbKomut('sil'); return; } if (TPV.sec != null && !(TPV.secler || []).length) { TPV.secler = [TPV.sec]; TPV.sec = null; } pncrSil(pl); }
  function kyBitir(pl) {   // Enter / sağ tık: çizim sürüyorsa bitirir. İşlediyse true
    if (TPV.arac === 'cad_cizim' && CAD.cizim) { cadCizimBitir(pl); return true; } if (TPV.arac === 'cad_t' && CAD.t) { cadTBitir(pl); return true; } if (TPV.arac === 'cad_offset' && CAD.sec.length) { cadOfsUygula(); return true; } if (sbAraci(TPV.arac)) return sbTus({ key: 'Enter', preventDefault: function () { } }, pl);
    if (TPV.arac === 'cad_copy' && CAD.hareket) { tpArac('sec'); return true; } return false;
  }
  function kySagTik(pl, w) {   // sürüklemeden sağ tık
    if (KY.yazi) { kyUygula(pl); return; } if (TPV.arac === 'cad_grip' && CAD.grip) { cadGripSil(); return; } if (kyBitir(pl)) return;
    if (TPV.arac === 'linyele') { if (TPV.lin && TPV.lin.ids.length) linBitir(); return; } if (TPV.arac === 'sec' && KY.son && tpYakin(pl, w, 14 * (window.devicePixelRatio || 1)) < 0) tpArac(KY.son);
  }
  function kyUygula(pl) { var m = KY.yazi; KY.yazi = ''; if (/^[0-9@<,.-]/.test(m)) { if (kyOlcer()) kySayi(pl, m); } else kyKomut(pl, m); }
  // Tesisat planı tuşları (cadTus başında). İşlediyse true
  function kyTus(e, pl) {
    if (!kyBos(e)) return false; var al = function () { e.preventDefault(); e.stopImmediatePropagation(); return true; }, h = kyHarf(e), k = e.key;
    if (KY.yazi) {
      if (k === 'Escape') { kySil(); return al(); } if (k === 'Backspace') { KY.yazi = KY.yazi.slice(0, -1); kyYaz(); return al(); } if (k === 'Enter' || k === ' ') { al(); kyUygula(pl); return true; }
      if (/^[0-9@<,.-]/.test(KY.yazi) ? /^[0-9@<,.-]$/.test(k) : h && KY.yazi.length < 4) { KY.yazi += h || (k === '.' ? ',' : k); kyYaz(); return al(); }
    } else {
      if (/^[0-9@]$/.test(k) && kyOlcer()) { KY.yazi = k; kyYaz(); return al(); }
      if (h && !kyYarim() && TPV.arac !== 'linyele' && !(h === 'P' && (TPV.arac === 'cad_cizim' || TPV.arac === 'sec')) && !(h === 'K' && TPV.arac === 'sec' && (TPV.sec != null || (TPV.secler || []).length))) { KY.yazi = h; kyYaz(); return al(); }
    }
    if (k === 'Escape' && (cadAcik() || TPV.arac === 'linyele' || TPV.arac === 'cogalt') && !CAD.par && !(CAD.surukle && CAD.surukle.tip === 'tut')) {
      if (TK_ARAC[TPV.arac] || !kyYarim() && !(TPV.arac === 'cad_offset' && CAD.sec.length) && !(TPV.arac === 'linyele' && TPV.lin && TPV.lin.ids.length)) { tpGrupKapat(); CAD.sec = []; TPV.secler = TK_ARAC[TPV.arac] ? TPV.secler : []; tpArac('sec'); tpSecAracYenile(); return al(); }
      if (cadAcik()) { CAD.linBir = null; CAD.surukle = null; cadCizimIptal(); CAD.sec = []; CAD.grip = null; tpSecPanel(); return al(); } if (TPV.arac === 'linyele') { TPV.lin = { ids: [], no: null }; linPanelYaz(); tpKomut(); tpCiz(); return al(); }
    }
    if (k === 'Enter' || k === ' ') { if (kyBitir(pl)) return al(); if (TPV.arac === 'sec' && KY.son) { al(); tpArac(KY.son); return true; } if (k === ' ') return al(); }
    return false;
  }
  // AG hat çizimi. Çizim sürerken tek harfli tuşlar (K / C kapat, U geri) eskisi gibi hemen çalışır; boştayken harf yazılıp Enter'a basılır
  function kyAgbYaz() { var k = $('#agbKomut'); if (!k) return; if (KY.yazi) k.textContent = 'Komut: ' + KY.yazi + '  ↵ Enter'; else agbKomutYaz(); }
  function kyAgbTus(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || !kyBos(e) || !$('#agbSvg')) return false; var h = kyHarf(e), k = e.key, al = function () { e.preventDefault(); return true; };
    if (KY.yazi) {
      if (k === 'Escape') { KY.yazi = ''; kyAgbYaz(); return al(); } if (k === 'Backspace') { KY.yazi = KY.yazi.slice(0, -1); kyAgbYaz(); return al(); } if (h && KY.yazi.length < 4) { KY.yazi += h; kyAgbYaz(); return al(); }
      if (k === 'Enter' || k === ' ') { al(); var m = KY.yazi, a = KY_AGB[m]; KY.yazi = ''; if (m === 'Z') { agbSigdir(); agbTuvalCiz(); agbKomutYaz(); } else if (m === 'U') { agbGeriAl(); } else if (m === 'E') { if (AGB.secim.length) agbSeciliSil(); else { agbAracSec('sec'); toast('Silinecek nesneyi seçin, sonra E + Enter ya da Delete'); } } else if (a) agbAracSec(a); else { var kk = $('#agbKomut'); if (kk) kk.textContent = '“' + m + '” diye bir komut yok · L kablo, M taşı, CO kopyala, O offset, TR kırp, EX uzat, E sil, Z sığdır'; } return true; }
      return false;
    }
    if (h && !AGB.aktif && !AGB.yazim) { KY.yazi = h; kyAgbYaz(); return al(); }
    if ((k === 'Enter' || k === ' ') && AGB.arac === 'sec' && !AGB.yazim && !AGB.kutu && KY.agbSon) { al(); agbAracSec(KY.agbSon); return true; } return false;
  }
