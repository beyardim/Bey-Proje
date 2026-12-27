// v225: İş Takibi çekirdeği (DOM'suz): iş kaydı, tarihler, takvim dosyası (.ics), yazı metinleri ve Word çıktısı.
// Kullanıcının kararı (27.12.2026): bu bölümde MÜŞTERİ BİLGİSİ TUTULMAZ (ad, telefon, e-posta, kimlik / vergi no). Yazılarda o yerler noktalı boş gelir.
(function (root) {
  var TUR = { proje: 'Elektrik projesi', guc: 'Güç artışı', agb: 'AG bağlantı hattı', og: 'Trafo merkezi', isletme: 'YG işletme sorumluluğu', kontrol: 'Periyodik kontrol', taahhut: 'Taahhüt', diger: 'Diğer' };
  var DURUM = { yeni: 'Yeni', suruyor: 'Sürüyor', kurum: 'Kurumda', bekliyor: 'Beklemede', bitti: 'Bitti' };
  var TEKRAR = { '': 'Bir kez', ay: 'Her ay', ay3: '3 ayda bir', ay6: '6 ayda bir', yil: 'Her yıl' }, AYSAY = { ay: 1, ay3: 3, ay6: 6, yil: 12 };
  var BOS = '........................';
  function iki(n) { return (n < 10 ? '0' : '') + n; }
  function gecerli(s) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(s || '')); if (!m) return false; var y = +m[1], a = +m[2], g = +m[3]; return y >= 2000 && y < 2100 && a >= 1 && a <= 12 && g >= 1 && g <= sonGun(y, a); }
  function sonGun(y, a) { return new Date(Date.UTC(y, a, 0)).getUTCDate(); }
  function iso(d) { return d.getFullYear() + '-' + iki(d.getMonth() + 1) + '-' + iki(d.getDate()); }
  function tr(s) { return gecerli(s) ? s.slice(8) + '.' + s.slice(5, 7) + '.' + s.slice(0, 4) : ''; }
  function trOku(t) { var m = String(t || '').match(/(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/); if (!m) return ''; var s = m[3] + '-' + iki(+m[2]) + '-' + iki(+m[1]); return gecerli(s) ? s : ''; }
  function gunNo(s) { return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8)) / 864e5; }
  function fark(s, bugun) { return Math.round(gunNo(s) - gunNo(bugun)); }
  function gunEkle(s, n) { var d = new Date((gunNo(s) + n) * 864e5); return d.getUTCFullYear() + '-' + iki(d.getUTCMonth() + 1) + '-' + iki(d.getUTCDate()); }
  // ay ekler; ayın 31'inde başlayan tekrar kısa ayda son güne iner, sonraki uzun ayda yine 31'e döner (gun: ilk günü)
  function ayEkle(s, n, gun) { var t = +s.slice(0, 4) * 12 + (+s.slice(5, 7) - 1) + n, y = Math.floor(t / 12), a = t % 12 + 1; return y + '-' + iki(a) + '-' + iki(Math.min(gun || +s.slice(8), sonGun(y, a))); }
  function sonraki(e, bugun) { var n = AYSAY[e.tekrar]; if (!n) return ''; var t = e.tarih, k = 0; do { t = ayEkle(t, n, e.gun); k++; } while (t <= bugun && k < 1300); return t; }
  // "yapıldı": tekrarlı iş bir sonraki tarihe geçer, tekrarsız iş kapanır; yapılan gün geçmişe yazılır
  function yapildi(e, bugun) { e.yap = (e.yap || []).concat([{ t: e.tarih, y: bugun }]).slice(-60); var s = sonraki(e, bugun); if (s) e.tarih = s; else e.bitti = 1; return e; }
  // ekranda bir ay içinde görünecek bütün tekrarlar
  function ayda(e, y, a) { var b = y + '-' + iki(a) + '-01', s = y + '-' + iki(a) + '-' + iki(sonGun(y, a)), n = AYSAY[e.tekrar], t = e.tarih, k = 0, o = []; if (e.bitti) return o; while (t <= s && k < 1300) { if (t >= b) o.push(t); if (!n) break; t = ayEkle(t, n, e.gun); k++; } return o; }
  // kişisel bilgi: cep / sabit telefon, 10-11 haneli kimlik ya da vergi no, e-posta
  function kisisel(s) { s = String(s || ''); if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(s)) return 'e-posta'; var L = s.match(/\+?\d[\d\s().\-\/]{7,}\d/g) || []; for (var i = 0; i < L.length; i++) { if (/^\s*\d{1,2}[.\/-]\d{1,2}[.\/-]\d{4}\s*$/.test(L[i])) continue; var r = L[i].replace(/\D/g, ''); if (/^(90|0)?[2-5]\d{9}$/.test(r) || r.length === 10 || r.length === 11) return 'telefon / kimlik / vergi no'; } return ''; }

  function yeniIs(o) { return Object.assign({ ad: '', tur: 'proje', durum: 'yeni', il: '', ilce: '', mah: '', ada: '', parsel: '', kurulu: '', talep: '', trafo: '', proje: '', not: '' }, o || {}); }
  function yer(i) { i = i || {}; return [[i.il && i.il + ' ili', i.ilce && i.ilce + ' ilçesi', i.mah && i.mah.replace(/\s+(mah(\.|allesi)?)$/i, '') + ' Mahallesi'].filter(Boolean).join(', '), [i.ada && i.ada + ' ada', i.parsel && i.parsel + ' parsel'].filter(Boolean).join(' ')].filter(Boolean).join(', '); }
  function kisaYer(i) { return [i.ilce || i.il, [i.ada, i.parsel].filter(Boolean).join('/')].filter(Boolean).join(' '); }
  // dışarıdan gelen kayıt (yedek): yalnız bilinen alanlar, metin olarak alınır
  function temizIs(g) { if (!g || typeof g !== 'object') return null; var o = yeniIs(); Object.keys(o).forEach(function (k) { if (g[k] != null && typeof g[k] !== 'object') o[k] = String(g[k]).slice(0, k === 'not' ? 2000 : 160); }); if (!TUR[o.tur]) o.tur = 'diger'; if (!DURUM[o.durum]) o.durum = 'yeni'; o.z = +g.z || 0; return o; }
  function temizTarih(g) { if (!g || typeof g !== 'object' || !gecerli(g.tarih) || !String(g.ad || '').trim()) return null; var o = { id: /^[\w-]{1,40}$/.test(g.id) ? g.id : '', ad: String(g.ad).slice(0, 160), tarih: g.tarih, gun: +g.gun >= 1 && +g.gun <= 31 ? Math.floor(+g.gun) : +g.tarih.slice(8), tekrar: TEKRAR[g.tekrar] ? g.tekrar : '', is: /^[\w-]{1,40}$/.test(g.is) ? g.is : '' }; if (g.bitti) o.bitti = 1; if (Array.isArray(g.yap)) o.yap = g.yap.filter(function (q) { return q && gecerli(q.t) && gecerli(q.y); }).slice(-60).map(function (q) { return { t: q.t, y: q.y }; }); return o; }

  // ------------------------------------------------------------ takvim dosyası (RFC 5545)
  function icsK(s) { return String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1'); }
  function katla(s) { var B = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null, o = '', n = 0; Array.from(s).forEach(function (c) { var u = B ? B.encode(c).length : 3; if (n + u > 74) { o += '\r\n '; n = 1; } o += c; n += u; }); return o; }
  function rrule(e) { var n = AYSAY[e.tekrar], g = e.gun || +e.tarih.slice(8), ay = ''; if (!n) return ''; var ek = ''; if (g > 28) { var L = []; for (var i = 28; i <= g; i++) L.push(i); ek = ';BYMONTHDAY=' + L.join(',') + ';BYSETPOS=-1'; } if (e.tekrar === 'yil') { ay = ek ? ';BYMONTH=' + (+e.tarih.slice(5, 7)) : ''; return 'RRULE:FREQ=YEARLY' + ay + ek; } return 'RRULE:FREQ=MONTHLY' + (n > 1 ? ';INTERVAL=' + n : '') + ek; }
  function ics(L, damga) {
    var d = String(damga || '').replace(/-/g, '') || '20260101', s = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BEY PROJE//Is Takibi//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    L.forEach(function (e) { var t = e.tarih.replace(/-/g, ''), b = gunEkle(e.tarih, 1).replace(/-/g, ''), r = rrule(e); s.push('BEGIN:VEVENT', 'UID:' + e.id + '@bey-proje-is', 'DTSTAMP:' + d + 'T000000Z', 'DTSTART;VALUE=DATE:' + t, 'DTEND;VALUE=DATE:' + b); if (r) s.push(r); s.push('SUMMARY:' + icsK(e.ad), 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsK(e.ad), 'TRIGGER:' + (e.tekrar === 'yil' ? '-P14D' : '-P2D'), 'END:VALARM', 'END:VEVENT'); });
    s.push('END:VCALENDAR'); return s.map(katla).join('\r\n') + '\r\n';
  }

  // ------------------------------------------------------------ yazılar
  function b(v) { v = String(v == null ? '' : v).trim(); return v || BOS; }
  function guc(o) { return 'Tesisin kurulu gücü ' + b(o.kurulu) + ' kW, talep gücü ' + b(o.talep) + ' kW olarak hesaplanmıştır.'; }
  function yr(o) { return (o.yer || BOS) + ' adresinde bulunan'; }
  function tesisNo(o) { return o.tesisat ? ' (tesisat no: ' + o.tesisat + ')' : ''; }
  var KULLANIM = ['mesken', 'ticarethane', 'sanayi tesisi', 'tarımsal sulama tesisi', 'şantiye', 'tesis'];
  // f: yazıya özel alanlar [anahtar, etiket, tür, seçenekler]; imza: 'biz' (müellif / firma) | 'sahip' (noktalı boş)
  var YAZI = {
    em: { ad: 'Enerji müsaadesi talebi', f: ['kullanim', 'kurulu', 'talep', 'gerilim', 'trafo'], imza: 'biz', ek: ['Tapu belgesi', 'Yapı ruhsatı ya da yapı kullanma izin belgesi', 'Yetki belgesi / vekâletname', 'Yer gösterir vaziyet planı'], konu: 'Enerji müsaadesi talebi',
      m: function (o) { return [yr(o) + ' ' + (o.kullanim || 'tesis') + ' için yeni bağlantı yapılması planlanmaktadır. ' + guc(o), o.gerilim === 'og' ? 'Tesisin orta gerilim seviyesinden, ' + b(o.trafo) + ' kVA gücünde özel trafo merkezi ile beslenmesi öngörülmektedir.' : 'Tesisin alçak gerilim seviyesinden beslenmesi öngörülmektedir.', 'Enerji müsaadesi verilerek bağlantı noktasının ve bağlantı şartlarının tarafımıza bildirilmesi hususunda gereğinin yapılmasını arz ve talep ederiz.']; } },
    guc: { ad: 'Güç artışı talebi', f: ['tesisat', 'mevcut', 'talep', 'kurulu', 'gerekce'], imza: 'biz', ek: ['Yetki belgesi / vekâletname', 'Güç artışına ait elektrik projesi'], konu: 'Güç artışı talebi',
      m: function (o) { return [yr(o) + ' tesisin' + tesisNo(o) + ' mevcut sözleşme gücü ' + b(o.mevcut) + ' kW\'tır. ' + (o.gerekce ? o.gerekce.replace(/[.\s]+$/, '') + ' nedeniyle' : 'İhtiyaç duyulan yük artışı nedeniyle') + ' sözleşme gücünün ' + b(o.talep) + ' kW\'a çıkarılması talep edilmektedir.', 'Güç artışı sonrasında tesisin kurulu gücü ' + b(o.kurulu) + ' kW olacaktır.', 'Güç artışı talebimizin değerlendirilerek uygun görüşünüzün ve varsa ek şartların tarafımıza bildirilmesi hususunda gereğinin yapılmasını arz ve talep ederiz.']; } },
    kesinti: { ad: 'Enerji kesintisi talebi', f: ['tesisat', 'nokta', 'kTarih', 'kBas', 'kBit', 'kIs'], imza: 'biz', ek: ['Yapılacak işe ait tek hat şeması', 'Çalışma sorumlusunun yetki belgesi'], konu: 'Enerji kesintisi talebi',
      m: function (o) { return [yr(o) + ' tesiste' + tesisNo(o) + ' ' + (o.kIs ? o.kIs.replace(/[.\s]+$/, '') : BOS) + ' yapılacaktır.', 'Çalışmanın güvenli şekilde yapılabilmesi için ' + (o.nokta ? o.nokta.replace(/[.\s]+$/, '') : BOS) + ' noktasında, ' + (tr(o.kTarih) || BOS) + ' tarihinde ' + (o.kBas || '....') + ' - ' + (o.kBit || '....') + ' saatleri arasında enerjinin kesilmesi, çalışma süresince hattın topraklanarak gerilimsiz tutulması gerekmektedir.', 'Çalışma tamamlandığında enerji verilmesi için ekiplerinize ayrıca bilgi verilecektir. Belirtilen saatler uygun değilse uygun tarih ve saatin tarafımıza bildirilmesini rica eder, gereğinin yapılmasını arz ederiz.']; } },
    kabul: { ad: 'Kabul talebi', f: ['kabTur', 'onayNo', 'trafo'], imza: 'biz', ek: ['Onaylı proje', 'Topraklama ölçüm raporu', 'Malzeme test ve garanti belgeleri', 'Yetki belgesi / vekâletname'], konu: 'Kabul işlemlerinin yapılması talebi',
      m: function (o) { var K = { og: b(o.trafo) + ' kVA gücündeki trafo merkezi tesisi', agb: 'AG bağlantı hattı tesisi', ic: 'elektrik iç tesisatı' }[o.kabTur || 'og']; return [yr(o) + ' ' + K + ', ' + (o.onayNo ? 'Kurumunuzca ' + o.onayNo + ' ile onaylanan' : 'Kurumunuzca onaylanan') + ' projesine uygun olarak tamamlanmıştır.', 'Tesisin kabul işlemlerinin yapılması için kabul heyetinin görevlendirilmesini ve kabul tarihinin tarafımıza bildirilmesi hususunda gereğinin yapılmasını arz ve talep ederiz.']; } },
    yetki: { ad: 'Yetki belgesi', f: ['tesisat', 'kapsam'], imza: 'sahip', ek: [], konu: 'Yetki belgesi',
      m: function (o) { return [yr(o) + ' ve tarafıma ait tesisin' + tesisNo(o) + ' ' + (o.kapsam || 'elektrik projesinin hazırlanması, dağıtım şirketine sunulması, düzeltmelerinin yapılması ve onay sürecinin takip edilmesi') + ' işlemlerini adıma yürütmek üzere aşağıda bilgileri yazılı mühendis yetkilendirilmiştir.', 'Yetkilendirilen mühendis: ' + b(o.muellif) + (o.unvan ? ', ' + o.unvan : ''), 'Oda sicil no: ' + b(o.sicil) + '    SMM belge no: ' + b(o.smm), 'Firma: ' + b(o.firma), 'Gereğini arz ederim.']; } },
    taahhut: { ad: 'Taahhütname', f: ['taTur'], imza: 'biz', ek: [], konu: 'TAAHHÜTNAME',
      m: function (o) { return o.taTur === 'yapim' ? [yr(o) + ' tesisin elektrik işleri, onaylı projesine, Elektrik İç Tesisleri Yönetmeliği\'ne, Elektrik Tesislerinde Topraklamalar Yönetmeliği\'ne ve dağıtım şirketinin teknik şartlarına uygun olarak yapılacaktır.', 'Onaylı projede değişiklik gerekmesi hâlinde uygulamaya geçmeden önce tadilat projesi onaya sunulacak, tesis kabulü yapılmadan enerji kullanılmayacaktır.', 'Yukarıdaki hususlara uyulacağını taahhüt ederiz.'] :
        [yr(o) + ' tesise ait elektrik projesi; Elektrik İç Tesisleri Yönetmeliği\'ne, Elektrik Tesislerinde Topraklamalar Yönetmeliği\'ne, ilgili standartlara ve dağıtım şirketinin teknik şartlarına uygun olarak tarafımdan hazırlanmıştır.', 'Projede yer alan hesap ve bilgilerin doğruluğundan sorumlu olduğumu taahhüt ederim.']; } },
    musteri: { ad: 'Müşteriye yazı', f: ['muKonu', 'muTarih'], imza: 'biz', ek: [], hitap: 'Sayın ' + BOS + ',', konu: 'Bilgilendirme', kisi: 1,
      m: function (o) { var S = { evrak: ['Projenizin başvurusunu yapabilmemiz için aşağıdaki belgelere ihtiyacımız var:', '- Tapu belgesi\n- Yapı ruhsatı ya da yapı kullanma izin belgesi\n- İmzalı yetki belgesi', 'Belgeleri ' + (tr(o.muTarih) ? tr(o.muTarih) + ' tarihine kadar' : 'en kısa sürede') + ' iletirseniz başvuruyu gecikmeden yaparız.'], durum: [(o.yer ? o.yer + ' adresindeki işinizin' : 'İşinizin') + ' projesi hazırlandı ve onay için dağıtım şirketine sunuldu.', 'Kurumun incelemesi sürüyor. Düzeltme istenirse biz yapacağız, sizin ek bir işlem yapmanız gerekmiyor. Sonuç gelince size haber vereceğiz.'], onay: [(o.yer ? o.yer + ' adresindeki işinizin' : 'İşinizin') + ' projesi dağıtım şirketi tarafından onaylandı. Onaylı projeniz ektedir.', 'Bundan sonra tesisatın onaylı projeye göre yapılması gerekiyor. Uygulamada değişiklik olacaksa işe başlamadan önce bize haber verin; onaysız değişiklik kabulü geciktirir.'], kontrol: [(o.yer ? o.yer + ' adresindeki tesisinizin' : 'Tesisinizin') + ' periyodik kontrol zamanı geldi.', 'Kontrol için ' + (tr(o.muTarih) ? tr(o.muTarih) + ' tarihini' : 'uygun bir günü') + ' öneriyoruz. Ölçüm sırasında bazı bölümlerde kısa süreli kesinti gerekebilir; o gün için uygun olup olmadığınızı bildirirseniz planlamayı yaparız.'] }; return S[o.muKonu || 'evrak'].concat(['İyi çalışmalar dileriz.']); } }
  };
  var MUKONU = { evrak: ['Eksik belge isteği', 'Eksik belgeler'], durum: ['Başvuru durumu', 'Başvurunuzun durumu'], onay: ['Proje onaylandı', 'Projeniz onaylandı'], kontrol: ['Periyodik kontrol zamanı', 'Periyodik kontrol randevusu'] };
  // dönüş: { tarih, kurum, konu, hitap, par: [..], imza: [..], ek: [..], bas }
  function yazi(k, o) {
    var Y = YAZI[k]; o = o || {}; var im = Y.imza === 'sahip' ? ['Ad soyad / unvan: ' + BOS, 'İmza'] : o.muellif || o.firma ? [o.firma, o.muellif, o.unvan, o.sicil && 'Oda sicil no: ' + o.sicil, o.smm && 'SMM belge no: ' + o.smm].filter(Boolean) : [BOS, 'İmza'];
    return { tarih: tr(o.tarih), kurum: Y.kisi || k === 'taahhut' ? '' : (o.kurum || BOS), konu: k === 'musteri' ? MUKONU[o.muKonu || 'evrak'][1] : Y.konu, hitap: Y.hitap || '', par: Y.m(o), imza: im, ek: (Y.ek || []).slice(), bas: k === 'taahhut' || k === 'yetki' };
  }
  function duz(y) { return [y.tarih, y.kurum, y.bas ? y.konu : 'Konu: ' + y.konu, y.hitap].filter(Boolean).concat(y.par, [y.imza.join('\n')], y.ek.length ? ['Ekler:\n' + y.ek.map(function (e, i) { return i + 1 + '. ' + e; }).join('\n')] : []).join('\n\n'); }
  function bosSay(y) { return (duz(y).match(/\.{4,}/g) || []).length; }

  // ------------------------------------------------------------ Word (.docx): parçalar; zip'i çağıran yapar
  function x(s) { return String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g, ' ').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function p(t, o) { o = o || {}; var r = (o.b ? '<w:rPr><w:b/><w:bCs/></w:rPr>' : ''); return '<w:p><w:pPr>' + (o.bir ? '<w:keepNext/><w:keepLines/>' : '') + '<w:spacing w:before="' + (o.once || 0) + '" w:after="' + (o.son == null ? 160 : o.son) + '" w:line="300" w:lineRule="auto"/>' + (o.sol ? '<w:ind w:left="' + o.sol + '"/>' : o.gir ? '<w:ind w:firstLine="709"/>' : '') + '<w:jc w:val="' + (o.h || 'left') + '"/></w:pPr>' + String(t).split('\n').map(function (s, i) { return '<w:r>' + r + (i ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + x(s) + '</w:t></w:r>'; }).join('') + '</w:p>'; }
  function docx(y) {
    var W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', g = '';
    if (y.tarih) g += p(y.tarih, { h: 'right', son: 360 }); if (y.kurum) g += p(y.kurum, { h: 'center', b: 1, son: 360 }); if (y.konu) g += y.bas ? p(y.konu.toLocaleUpperCase('tr'), { h: 'center', b: 1, son: 360 }) : p('Konu: ' + y.konu, { b: 1, son: 240 }); if (y.hitap) g += p(y.hitap);
    y.par.forEach(function (t) { var L = /^- /.test(t); g += p(L ? t.replace(/^- /gm, '•  ') : t, L ? { sol: 709 } : { h: 'both', gir: 1 }); });
    y.imza.forEach(function (t, i) { g += p(t, { sol: 4820, h: 'center', once: i ? 0 : 480, son: 40, b: !i, bir: 1 }); });
    if (y.ek.length) { g += p('Ekler', { b: 1, once: 480, son: 60 }); y.ek.forEach(function (t, i) { g += p(i + 1 + '. ' + t, { son: 20 }); }); }
    return [
      { ad: '[Content_Types].xml', m: H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>' },
      { ad: '_rels/.rels', m: H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
      { ad: 'word/_rels/document.xml.rels', m: H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { ad: 'word/styles.xml', m: H + '<w:styles ' + W + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="tr-TR"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>' },
      { ad: 'word/document.xml', m: H + '<w:document ' + W + '><w:body>' + g + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>' }
    ];
  }
  var A = { TUR: TUR, DURUM: DURUM, TEKRAR: TEKRAR, YAZI: YAZI, MUKONU: MUKONU, KULLANIM: KULLANIM, BOS: BOS, gecerli: gecerli, iso: iso, tr: tr, trOku: trOku, fark: fark, gunEkle: gunEkle, ayEkle: ayEkle, sonGun: sonGun, sonraki: sonraki, yapildi: yapildi, ayda: ayda, kisisel: kisisel, yeniIs: yeniIs, yer: yer, kisaYer: kisaYer, temizIs: temizIs, temizTarih: temizTarih, ics: ics, yazi: yazi, duz: duz, bosSay: bosSay, docx: docx };
  if (typeof module !== 'undefined' && module.exports) module.exports = A; else root.TuelsanIs = A;
})(typeof window !== 'undefined' ? window : this);
