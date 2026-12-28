  // ------------------------------------------------------------ Pano kapağı listesi (PDF): linye listesi ve kesilecek sigorta etiketleri. Veri panokapak.js'te.
  function pkSatirlar(pl) {
    var hd = tpHedef(pl), Rp = null, hat = []; if (hd && pl.linyeHat && S.R && S.R.aboneler && S.R.aboneler[hd.i]) { Rp = S.R.aboneler[hd.i]; if (hd.al) Rp = (Rp.altlar || [])[hd.k]; hat = hd.o.hatlar || []; }
    return window.TuelsanPanoKapak.linyeler(pl, tpMimari(pl)).map(function (l) { var u = pl.linyeHat && pl.linyeHat[l.no], j = -1; hat.forEach(function (h, i) { if (u && h.uid === u) j = i; }); var r = Rp && j >= 0 ? (Rp.hatlar || [])[j] : null; l.sig = r && r.sigorta > 0 ? (r.egri || 'B') + r.sigorta : ''; if (r && (r.fazGirilen || r.faz) === 'RST') l.rst = true; return l; });
  }
  function pkPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF kitaplığı yüklenemedi'); return; }
    var pl = tpPlan(), L = pl ? pkSatirlar(pl) : []; if (!L.length) { toast('Planda linye yok'); return; }
    var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), pano = [tpPanoAd(pl), tpAboneAd(pl)].filter(Boolean).join(' · '), eks = L.some(function (l) { return !l.sig; });
    doc.addFileToVFS('TS.ttf', FONT_REG); doc.addFont('TS.ttf', 'TS', 'normal'); doc.addFileToVFS('TSB.ttf', FONT_BOLD); doc.addFont('TSB.ttf', 'TS', 'bold');
    var baslik = function () { doc.setTextColor(20); doc.setFont('TS', 'bold'); doc.setFontSize(14); doc.text('PANO LİNYE LİSTESİ', 15, 18); doc.setFontSize(11); doc.text(pano, 195, 18, { align: 'right' }); };
    baslik(); doc.autoTable({ startY: 23, head: [['Linye', 'Sigorta', 'Ne besliyor', 'Nerede']], body: L.map(function (l) { return ['L' + l.no, l.sig || '', l.ne + (l.tur !== 'cihaz' && l.adet ? ' (' + l.adet + ')' : ''), l.oda.join(', ')]; }), theme: 'grid', styles: { font: 'TS', fontSize: 11, cellPadding: 1.8, lineColor: [150, 150, 150], lineWidth: 0.15, textColor: [20, 25, 35] }, headStyles: { font: 'TS', fontStyle: 'bold', fillColor: [235, 238, 243], textColor: 20 }, columnStyles: { 0: { cellWidth: 18, fontStyle: 'bold' }, 1: { cellWidth: 22 }, 2: { cellWidth: 56 } }, margin: { left: 15, right: 15 } });
    var y = doc.lastAutoTable.finalY + 6; doc.setFont('TS', 'normal'); doc.setFontSize(9); if (eks) { doc.text('Sigorta sütunu, plan yükleme tablosuna aktarılınca dolar.', 15, y); y += 7; }
    // etiketler gerçek ölçüde: tek kutup 18 mm (bir modül), üç kutup 54 mm
    var H = 16, x = 15; if (y + 10 + H > 285) { doc.addPage(); baslik(); y = 28; } doc.setFont('TS', 'bold'); doc.setFontSize(10.5); doc.text('Sigorta etiketleri (kesmek için, %100 ölçekte yazdırın)', 15, y + 2); y += 6;
    L.forEach(function (l) { var w = l.rst ? 54 : 18; if (x + w > 195.1) { x = 15; y += H + 3; } if (y + H > 287) { doc.addPage(); baslik(); y = 28; x = 15; } doc.setDrawColor(120); doc.setLineWidth(0.15); doc.rect(x, y, w, H); doc.setFont('TS', 'bold'); doc.setFontSize(10); doc.text('L' + l.no, x + w / 2, y + 4.4, { align: 'center' }); doc.setFont('TS', 'normal'); var T = window.TuelsanPanoKapak.etiket(l, l.rst ? 34 : 14); T.forEach(function (s, i) { var f = 7; doc.setFontSize(f); while (f > 5 && doc.getTextWidth(s) > w - 1.2) { f -= 0.25; doc.setFontSize(f); } doc.text(s, x + w / 2, y + 7.8 + i * 3, { align: 'center' }); }); x += w; });
    dosyaKaydet(dosyaAdi('pdf').replace(/\.pdf$/, '') + '_Pano_Linye_Listesi_' + tpPanoAd(pl).replace(/[^\wğüşöçıİĞÜŞÖÇ-]+/g, '_') + '.pdf', doc.output('arraybuffer')); toast('Pano linye listesi hazır');
  }
