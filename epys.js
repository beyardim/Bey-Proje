/* e-PYS (Mimarlık ve Mühendislik Projelerinin Dijital Olarak Hazırlanması Hakkında Yönetmelik, EK-4) uyumlu katman adları — TASLAK ESASLI.
   Dayanak: Bakanlık taslak belgesi (Kasım 2025) EK-4 §4.1.1 ve Şekil 4.4: "EE-XXXX-KELİME"; disiplin zorunlu; büyük harf; Ç Ğ İ Ö Ş Ü yok; alanlar tire ile;
   malzeme/tip en çok 15 karakter; "0" katmanına çizim yok. Alt disiplin kodları (EK-2 Tablo 2.6): KUVA, ZAYA, AYDT, GUDT, DJGT, ÇAYT→CAYT, TOST, OGET, TBIA, MYAS, YAVA, CTVS, GENL, DIGR.
   5 Ağustos 2026 tarihli nihai yönetmeliğin EK-4 metni bu modülde DOĞRULANMADI; nihai metinle farklıysa yalnız aşağıdaki tablo güncellenir. */
(function (root) {
  'use strict';
  var TABLO = {
    SEMA_HAT: 'EE-KUVA-TEKHAT', SEMA_SEMBOL: 'EE-KUVA-SEMBOL', SEMA_KORUMA: 'EE-KUVA-KORUMA', SEMA_PE: 'EE-KUVA-PE', SEMA_FAZ: 'EE-KUVA-FAZ', SEMA_YAZI: 'EE-KUVA-YAZI', SEMA_ETIKET: 'EE-KUVA-ETIKET',
    SEMA_TOPRAK: 'EE-TOST-TOPRAK', SEMA_CERCEVE: 'EE-GENL-CERCEVE', SEMA_BASLIK: 'EE-GENL-BASLIK', SEMA_TABLO: 'EE-GENL-TABLO', SEMA_TBASLIK: 'EE-GENL-TABLOBASLIK', SEMA_ANTET: 'EE-GENL-ANTET', SEMA_DOLGU: 'EE-GENL-DOLGU',
    TP_MIMARI: 'EE-GENL-MIMARI', TP_LINYE: 'EE-KUVA-LINYE', TP_SEMBOL: 'EE-KUVA-SEMBOL', TP_PANO: 'EE-KUVA-PANO', TP_YAZI: 'EE-KUVA-YAZI', TP_GECIS: 'EE-KUVA-GECIS', TP_TOPRAK: 'EE-TOST-PLAN', TP_ZAYIF: 'EE-ZAYA-SEMBOL', TP_ZAYIF_HAT: 'EE-ZAYA-HAT',
    AG_KABLO: 'EE-KUVA-AGKABLO', AG_KOFRE: 'EE-KUVA-KOFRE', AG_PARSEL: 'EE-GENL-PARSEL', AG_YOL: 'EE-GENL-YOL',
    PARSEL: 'EE-GENL-PARSEL', PARSEL_KOMSU: 'EE-GENL-KOMSUPARSEL', PARSEL_KOSE: 'EE-GENL-PARSELKOSE', PARSEL_OLCU: 'EE-GENL-PARSELOLCU', PARSEL_YAZI: 'EE-GENL-PARSELYAZI', PARSEL_TABLO: 'EE-GENL-TABLO',
    VAZ_BINA: 'EE-GENL-BINA', VAZ_YOL: 'EE-GENL-YOL', VAZ_SOKAK: 'EE-GENL-SOKAKADI', VAZ_CIZGI: 'EE-GENL-CIZGI', AG_DIREK: 'EE-KUVA-AGDIREK', KUZEY: 'EE-GENL-KUZEY'
  };
  function ascii(s) { return String(s).replace(/İ/g, 'I').replace(/ı/g, 'I').replace(/Ç/g, 'C').replace(/ç/g, 'C').replace(/Ğ/g, 'G').replace(/ğ/g, 'G').replace(/Ö/g, 'O').replace(/ö/g, 'O').replace(/Ş/g, 'S').replace(/ş/g, 'S').replace(/Ü/g, 'U').replace(/ü/g, 'U').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  // bilinmeyen (kullanıcı) katmanlar: EE-GENL-<ASCII, en çok 15>; "0" katmanı çizim için kullanılmaz (EE-GENL-GENEL)
  function ad(k) {
    k = String(k == null ? '0' : k); if (k === '0' || k === 'Defpoints') return k;
    if (TABLO[k]) return TABLO[k];
    if (/^EE-[A-Z]{4}-[A-Z0-9]{1,15}$/.test(k)) return k;
    var m = ascii(k).slice(0, 15); return 'EE-GENL-' + (m || 'GENEL');
  }
  var api = { ad: ad, TABLO: TABLO, ascii: ascii };
  if (typeof module !== 'undefined') module.exports = api; else root.TuelsanEpys = api;
})(this);
