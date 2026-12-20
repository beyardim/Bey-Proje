#!/usr/bin/env python3
# v185: periyodik kontrol raporu şablonlarından (EMO / ÇSGB resmî .docx) doldurulacak alan şemasını üretir.
# Kullanım: python3 rapor_sablon_uret.py <docx klasörü>   → rapor_sablon.js (şema + orijinal .docx, base64)
# Şablonlar yüklenen resmî dosyalardır; müşteri verisi içermez. Şema yalnız YAPIYI (tablo, hücre, boş alan, seçenek) tutar.
import sys, os, re, json, base64, zipfile, glob
from lxml import etree

W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
NS = {'w': W}
q = lambda t: '{%s}%s' % (W, t)

# dosya adı anahtarı → (kimlik, görünen ad)
RAPORLAR = [
    ('ELEKTR_K____TES_SATI_G_ZLE', 'ic-tesisat', 'Elektrik İç Tesisatı Gözle Kontrol ve Fonksiyon Testleri'),
    ('AL_AK_GER_L_M_TOPRAKLAMA', 'ag-topraklama', 'Alçak Gerilim Topraklama Tesisatı'),
    ('DO_AL_GAZ_TOPRAKLAMA', 'dogalgaz-topraklama', 'Doğal Gaz Topraklama Tesisatı'),
    ('YILDIRIMDAN_KORUNMA', 'yildirim', 'Yıldırımdan Korunma Tesisatı'),
    ('YANGIN_ALGILAMA', 'yangin', 'Yangın Algılama ve Uyarı Sistemleri'),
    ('AK_M_LAT_R', 'akumulator', 'Akümülatör Gözle Kontrol'),
    ('KATOD_K_KORUMA', 'katodik', 'Katodik Koruma'),
    ('JENERAT_R', 'jenerator', 'Jeneratör'),
    ('ELEKTR_KL__ARA', 'sarj', 'Elektrikli Araç Şarj İstasyonları'),
    ('FORMU_B_NA_T_P', 'yg-bina', 'Y.G. Tesisleri İşletme Sorumluluğu — Bina Tipi'),
    ('FORMU_D_REK_T_P', 'yg-direk', 'Y.G. Tesisleri İşletme Sorumluluğu — Direk Tipi'),
]


def metin(e):
    if e.tag.endswith('}tc') and len(e.findall('w:p', NS)) > 1:   # hücredeki paragraflar alt alta: '\n' ile ayrılır
        return '\n'.join(x for x in (metin(p) for p in e.findall('w:p', NS)) if x.strip())
    # satır sonları (w:br) metinde '\n' olarak korunur: sözcükler yapışmaz, PDF aynı yerden satır atlar
    return ''.join('\n' if x.tag.endswith('}br') else (x.text or '') for x in e.xpath('.//w:t | .//w:br', namespaces=NS))


def para_bolumleri(p):
    """Paragrafı '○' ayıraçlarıyla seçeneklere böler: [{e:etiket, ro:○ çalıştırma indeksi (-1: paragraf madde işareti), a:etiketin son çalıştırması}]."""
    bol = []; cur = ''; ro = -1; son = -1
    for i, r in enumerate(p.findall('w:r', NS)):
        t = metin(r)
        if t.strip() == '○':
            bol.append({'e': cur.strip(), 'ro': ro, 'a': son}); cur = ''; ro = i; son = i
            continue
        if t:
            cur += t; son = i
    bol.append({'e': cur.strip(), 'ro': ro, 'a': son})
    return bol


def oyuk_numaralar(z):
    """numbering.xml: içi boş madde işaretli (○ / o) numId kümesi."""
    try:
        num = etree.fromstring(z.read('word/numbering.xml'))
    except KeyError:
        return set()
    oyuk_abs = set()
    for a in num.findall('w:abstractNum', NS):
        l = a.find('w:lvl', NS)
        if l is not None and l.find('w:lvlText', NS) is not None and l.find('w:lvlText', NS).get(q('val')) in ('o', '○'):
            oyuk_abs.add(a.get(q('abstractNumId')))
    return {n.get(q('numId')) for n in num.findall('w:num', NS) if n.find('w:abstractNumId', NS).get(q('val')) in oyuk_abs}


def hucre_secenekleri(tc, oyuk):
    ops = []
    for pi, p in enumerate(tc.findall('w:p', NS)):
        n = p.find('w:pPr/w:numPr/w:numId', NS)
        madde = n is not None and n.get(q('val')) in oyuk
        if not madde and '○' not in metin(p):
            continue
        for si, b in enumerate(para_bolumleri(p)):
            if b['e'] and (si > 0 or madde or b['ro'] >= 0):
                ops.append({'p': pi, 's': si, 'e': b['e'], 'ro': b['ro'], 'a': b['a'], 'm': 1 if (si == 0 and madde) else 0})
    return ops


def tablo_cikar(tbl):
    grid = [int(g.get(q('w')) or 0) for g in tbl.findall('w:tblGrid/w:gridCol', NS)]
    satirlar = []
    for ri, tr in enumerate(tbl.findall('w:tr', NS)):
        col = 0; hucreler = []
        for ci, tc in enumerate(tr.findall('w:tc', NS)):
            gs = tc.find('w:tcPr/w:gridSpan', NS); span = int(gs.get(q('val'))) if gs is not None else 1
            vm = tc.find('w:tcPr/w:vMerge', NS)
            vmt = None if vm is None else ('restart' if vm.get(q('val')) == 'restart' else 'cont')
            hucreler.append({'c': ci, 'g': col, 'span': span, 'vm': vmt, 'text': metin(tc).strip(), 'tc': tc})
            col += span
        satirlar.append(hucreler)
    # rowspan
    for ri, sat in enumerate(satirlar):
        for h in sat:
            h['rs'] = 1
            if h['vm'] == 'restart':
                k = ri + 1
                while k < len(satirlar):
                    ayni = [x for x in satirlar[k] if x['g'] == h['g'] and x['vm'] == 'cont']
                    if not ayni: break
                    h['rs'] += 1; k += 1
    return grid, satirlar


def etiket_bul(satirlar, ri, h):
    """Alan etiketi: aynı satırda solda en yakın dolu (seçenek olmayan) hücre; yoksa üstteki sütun başlığı."""
    sol = None
    for x in satirlar[ri]:
        if x['g'] < h['g'] and x['text'] and not x.get('secenek'):
            sol = x['text']
    if sol:
        return sol[:80], ''
    for k in range(ri - 1, -1, -1):
        for x in satirlar[k]:
            if x['g'] <= h['g'] < x['g'] + x['span'] and x['text'] and not x.get('secenek'):
                return '', x['text'][:80]
    return '', ''


SON_DV = {}
def degerlendirme_isaretle(kimlik, rows, grid):
    """Uygunluk sütunları: 'Değerlendirme' başlığının altındaki alanlar → dv (Uygun/Uygun Değil/Uygulanamaz seçimi;
    1 = tam ifade, 2 = U/UD/X, 3 = U/UD/UG); 'UYGUN' / 'UYGUN DEĞİL' başlıklı sütunlar → dg (✓ / ✗, hücreye X yazılır).
    Başlıksız devam tabloları, aynı ızgaraya sahipse önceki tablonun sütunlarını sürdürür."""
    dv = {}; dg = {}
    for ri, r in enumerate(rows):
        for h in r:
            if h['k'] != 'etiket': continue
            x = h.get('x', '').strip()
            if re.match(r'Değerlendirme', x, re.I) and h['g'] not in dv:
                dv[h['g']] = (ri, 2 if '(U)' in x else (3 if kimlik == 'yangin' else 1), h['span'])
            elif h['span'] == 1 and re.fullmatch(r'UYGUN', x, re.I) and h['g'] not in dg: dg[h['g']] = (ri, 1)
            elif h['span'] == 1 and re.fullmatch(r'UYGUN\s*DEĞİL', x, re.I) and h['g'] not in dg: dg[h['g']] = (ri, 2)
    if kimlik == 'dogalgaz-topraklama': dg = {}   # bu şablonda UYGUN/UYGUN DEĞİL hücreleri doldurulan alan değil, etiket
    if dv: SON_DV[kimlik] = (grid, {g: (-1, k, sp) for g, (_, k, sp) in dv.items()})
    elif kimlik in SON_DV:
        g0, m = SON_DV[kimlik]
        if len(g0) == len(grid) and all(abs(a - b) <= 0.02 * max(a, b) for a, b in zip(g0, grid)): dv = m
    for ri, r in enumerate(rows):
        for j, h in enumerate(r):
            if h['k'] != 'alan': continue
            onceki = r[j - 1].get('x', '') if j else ''
            if h['g'] in dv and ri > dv[h['g']][0] and h['span'] == dv[h['g']][2] and not re.search(r'fotoğraf', onceki, re.I): h['dv'] = dv[h['g']][1]
            elif h['g'] in dg and h['span'] == 1 and ri > dg[h['g']][0]: h['dg'] = dg[h['g']][1]

def sablon_isle(yol, kimlik, ad):
    z = zipfile.ZipFile(yol); oyuk = oyuk_numaralar(z)
    kok = etree.fromstring(z.read('word/document.xml'))
    govde = kok.find('w:body', NS)
    ogeler = []; ti = 0; sayi = {'alan': 0, 'secenek': 0}
    for ch in govde:
        if ch.tag == q('p'):
            t = metin(ch).strip()
            if t:
                h2 = len(t) // 2   # mc:AlternateContent yüzünden ikiye katlanmış başlık metinleri
                if len(t) % 2 == 0 and t[:h2] == t[h2:]: t = t[:h2]
                ogeler.append({'t': 'p', 'm': t})
        elif ch.tag == q('tbl'):
            grid, satirlar = tablo_cikar(ch)
            # önce seçenek gruplarını işaretle (etiket bulmada dışlanır)
            for sat in satirlar:
                for h in sat:
                    h['secenek'] = hucre_secenekleri(h['tc'], oyuk) if h['text'] and h['vm'] != 'cont' else []
            rows = []
            for ri, sat in enumerate(satirlar):
                dolu_etiket = any(h['text'] and not h['secenek'] for h in sat)
                hs = []
                for h in sat:
                    o = {'c': h['c'], 'g': h['g'], 'span': h['span'], 'rs': h['rs']}
                    if h['vm'] == 'cont':
                        o['k'] = 'cont'
                    elif h['secenek']:
                        o['k'] = 'sec'; o['o'] = h['secenek']; sayi['secenek'] += 1
                        o['x'] = h['text']
                        l, s = etiket_bul(satirlar, ri, h); o['l'] = l or s
                    elif h['text']:
                        o['k'] = 'etiket'; o['x'] = h['text']
                    else:
                        o['k'] = 'alan'; sayi['alan'] += 1
                        l, s = etiket_bul(satirlar, ri, h); o['l'] = l; o['b'] = s
                        o['gerek'] = 1 if dolu_etiket else 0    # etiketli satırdaki boş hücre zorunlu; salt boş ızgara satırı kullanılırsa zorunlu olur
                    hs.append(o)
                # başlık (logo) satırı: ilk satır, ortada tek başlık metni, kenarlarda boş hücre → kenarlar yazılmayan süs hücresi
                if ri == 0 and ti == 0 and 3 <= len(hs) <= 5:
                    bas = [h for h in hs if h['k'] == 'etiket' and len(h.get('x', '')) > 25]
                    if len(bas) == 1 and all(h['k'] in ('alan', 'etiket') for h in hs):
                        for e in hs:
                            if e['k'] == 'alan':
                                for kk in ('l', 'b', 'gerek'): e.pop(kk, None)
                                e['k'] = 'etiket'; e['x'] = ''; e['sus'] = 1; sayi['alan'] -= 1
                rows.append(hs)
            degerlendirme_isaretle(kimlik, rows, grid)
            ogeler.append({'t': 'tbl', 'i': ti, 'grid': grid, 'rows': rows}); ti += 1
    ham = open(yol, 'rb').read()
    return {'id': kimlik, 'ad': ad, 'ogeler': ogeler, 'sayi': sayi, 'docx': base64.b64encode(ham).decode()}


def main():
    kl = sys.argv[1] if len(sys.argv) > 1 else '.'
    dosyalar = sorted(glob.glob(os.path.join(kl, '*2026.docx')))
    out = {}
    for anahtar, kimlik, ad in RAPORLAR:
        eslesen = [f for f in dosyalar if anahtar in f]
        if not eslesen:
            print('BULUNAMADI:', kimlik, anahtar); continue
        d = sablon_isle(eslesen[0], kimlik, ad)
        out[kimlik] = d
        print('%-20s alan %4d  seçenek grubu %3d  öğe %3d  docx %3d KB' % (kimlik, d['sayi']['alan'], d['sayi']['secenek'], len(d['ogeler']), len(d['docx']) * 3 // 4 // 1024))
    s = 'window.TuelsanRaporSablon = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rapor_sablon.js'), 'w', encoding='utf-8').write(s)
    print('rapor_sablon.js', len(s) // 1024, 'KB')


if __name__ == '__main__':
    main()
