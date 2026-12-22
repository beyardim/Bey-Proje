# Sentetik mimari test çizimleri: bilinen oda / kapı / pencere / özel eleman sayılarıyla.
# python3 altin/dxf_uret.py  →  altin/dxf/sentetik_*.dxf ve altin/dxf/sentetik_beklenen.json
import ezdxf, json, os, math
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dxf')

# plan (metre): dış duvar 0..12 x 0..9
ODALAR = [('YATAK ODASI', 3, 2.3), ('ÇOCUK ODASI', 3, 6.8), ('SALON', 8.8, 2.6), ('MUTFAK', 7.4, 7.0), ('BANYO', 10.5, 7.0)]
# iç duvarlar: (x1, y1, x2, y2) eksen, kalınlık 0.1
IC = [(6.0, 0.2, 6.0, 8.8), (0.2, 4.5, 6.0, 4.5), (6.0, 5.0, 11.8, 5.0), (9.0, 5.0, 9.0, 8.8)]
# kapılar: duvar indeksi ('d' = dış alt), eksen boyunca başlangıç, genişlik
KAPILAR = [('ic', 1, 2.0, 0.9), ('ic', 0, 2.0, 0.9), ('ic', 0, 6.0, 0.9), ('ic', 2, 7.0, 0.9), ('ic', 3, 6.5, 0.8), ('dis', 'alt', 10.0, 1.0)]
PENCERELER = [('alt', 2.0, 1.2), ('sol', 6.0, 1.2), ('ust', 7.0, 1.2), ('sag', 2.0, 1.2), ('ust', 2.0, 1.4)]
BEKLENEN = {'oda': 5, 'kapi': 6, 'pencere': 5, 'merdiven': 1, 'asansor': 1, 'kolon': 3, 'saft': 1}

def yeni(birim):
    d = ezdxf.new('R2010'); d.header['$INSUNITS'] = birim
    for k in ['DUVAR', 'KAPI', 'PENCERE', 'MERDIVEN', 'ASANSOR', 'KOLON', 'TESISAT', 'YAZI', 'OLCU', 'TARAMA', 'MOBILYA']: d.layers.add(k)
    return d

def dis_duvar_kenarlari():
    # dış duvarın dört kenarı: (ad, başlangıç noktası, yön, uzunluk, içe normal)
    return {'alt': ((0, 0), (1, 0), 12, (0, 1)), 'ust': ((0, 9), (1, 0), 12, (0, -1)), 'sol': ((0, 0), (0, 1), 9, (1, 0)), 'sag': ((12, 0), (0, 1), 9, (-1, 0))}

def bosluklar_dis(kenar):
    b = [(p[1], p[2], 'pencere') for p in PENCERELER if p[0] == kenar]
    b += [(k[2], k[3], 'kapi') for k in KAPILAR if k[0] == 'dis' and k[1] == kenar]
    return sorted(b)

def parcala(L, bos):
    # [0, L] aralığını boşluklar dışında parçalara böl
    out, t = [], 0.0
    for b0, w, _ in bos:
        if b0 > t: out.append((t, b0))
        t = b0 + w
    if t < L: out.append((t, L))
    return out

def ciz(m, f, cift=True, eksik=False):
    S = lambda p: (p[0] * f, p[1] * f)
    L = lambda a, b, k: m.add_line(S(a), S(b), dxfattribs={'layer': k})
    K = dis_duvar_kenarlari()
    # dış duvar
    for ad, (o, u, uz, n) in K.items():
        bos = bosluklar_dis(ad)
        kal = [0.0, 0.2] if cift else [0.1]
        for t0, t1 in parcala(uz, bos):
            for kk in kal:
                a = (o[0] + u[0] * t0 + n[0] * kk, o[1] + u[1] * t0 + n[1] * kk); b = (o[0] + u[0] * t1 + n[0] * kk, o[1] + u[1] * t1 + n[1] * kk)
                if eksik and ad == 'ust' and t1 >= uz - 1e-9: continue   # açık geometri: üst duvarın son parçası (8,2–12 m) eksik
                L(a, b, 'DUVAR')
        for b0, w, tip in bos:
            for t in (b0, b0 + w):   # söve (boşluk ucunu kapatan çizgi)
                if cift: L((o[0] + u[0] * t, o[1] + u[1] * t), (o[0] + u[0] * t + n[0] * 0.2, o[1] + u[1] * t + n[1] * 0.2), 'DUVAR')
            if tip == 'pencere':
                for kk in ([0.08, 0.12] if cift else [0.05, 0.15]):
                    L((o[0] + u[0] * b0 + n[0] * kk, o[1] + u[1] * b0 + n[1] * kk), (o[0] + u[0] * (b0 + w) + n[0] * kk, o[1] + u[1] * (b0 + w) + n[1] * kk), 'PENCERE')
            else:
                kapi(m, f, (o[0] + u[0] * b0 + n[0] * 0.2, o[1] + u[1] * b0 + n[1] * 0.2), u, n, w)
    # iç duvarlar
    for i, (x1, y1, x2, y2) in enumerate(IC):
        uz = math.hypot(x2 - x1, y2 - y1); u = ((x2 - x1) / uz, (y2 - y1) / uz); n = (-u[1], u[0])
        bos = sorted([(k[2] - (y1 if u[1] else x1), k[3], 'kapi') for k in KAPILAR if k[0] == 'ic' and k[1] == i])
        for t0, t1 in parcala(uz, bos):
            for kk in ([-0.05, 0.05] if cift else [0]):
                L((x1 + u[0] * t0 + n[0] * kk, y1 + u[1] * t0 + n[1] * kk), (x1 + u[0] * t1 + n[0] * kk, y1 + u[1] * t1 + n[1] * kk), 'DUVAR')
        for b0, w, _ in bos:
            if cift:
                for t in (b0, b0 + w): L((x1 + u[0] * t - n[0] * 0.05, y1 + u[1] * t - n[1] * 0.05), (x1 + u[0] * t + n[0] * 0.05, y1 + u[1] * t + n[1] * 0.05), 'DUVAR')
            kapi(m, f, (x1 + u[0] * b0 + n[0] * 0.05, y1 + u[1] * b0 + n[1] * 0.05), u, n, w)
    # merdiven: 10 basamak, 30 cm
    for k in range(10): L((10.2, 0.6 + 0.3 * k), (11.4, 0.6 + 0.3 * k), 'MERDIVEN')
    L((10.2, 0.6), (10.2, 3.3), 'MERDIVEN'); L((11.4, 0.6), (11.4, 3.3), 'MERDIVEN')
    # asansör kabini: kare + çapraz + yazı
    a = [(6.5, 0.5), (8.1, 0.5), (8.1, 2.1), (6.5, 2.1)]
    for i in range(4): L(a[i], a[(i + 1) % 4], 'ASANSOR')
    L(a[0], a[2], 'ASANSOR'); L(a[1], a[3], 'ASANSOR')
    m.add_text('ASANSÖR', dxfattribs={'layer': 'YAZI', 'insert': S((6.8, 1.2)), 'height': 0.15 * f})
    # kolonlar (kapalı çoklu çizgi)
    for cx, cy in [(5.85, 0.2), (5.85, 8.5), (9.5, 3.8)]:
        m.add_lwpolyline([S((cx, cy)), S((cx + 0.3, cy)), S((cx + 0.3, cy + 0.3)), S((cx, cy + 0.3))], close=True, dxfattribs={'layer': 'KOLON'})
    # şaft
    q = [(8.4, 4.2), (9.0, 4.2), (9.0, 4.8), (8.4, 4.8)]
    for i in range(4): L(q[i], q[(i + 1) % 4], 'TESISAT')
    m.add_text('ŞAFT', dxfattribs={'layer': 'YAZI', 'insert': S((8.5, 4.4)), 'height': 0.1 * f})
    # oda adları, ölçü, tarama, mobilya
    for ad, x, y in ODALAR: m.add_text(ad, dxfattribs={'layer': 'YAZI', 'insert': S((x, y)), 'height': 0.2 * f})
    for k in range(13): L((k, -0.6), (k, -0.4), 'OLCU')
    L((0, -0.5), (12, -0.5), 'OLCU')
    for k in range(8): L((1 + 0.1 * k, 1), (1.5 + 0.1 * k, 1.5), 'TARAMA')
    m.add_lwpolyline([S((3.5, 3.0)), S((5.3, 3.0)), S((5.3, 4.2)), S((3.5, 4.2))], close=True, dxfattribs={'layer': 'MOBILYA'})

def kapi(m, f, h, u, n, w):
    # kanat: menteşe h'den duvara dik, yay: menteşe merkezli 90°
    S = lambda p: (p[0] * f, p[1] * f)
    m.add_line(S(h), S((h[0] + n[0] * w, h[1] + n[1] * w)), dxfattribs={'layer': 'KAPI'})
    a0 = math.degrees(math.atan2(u[1], u[0])); a1 = math.degrees(math.atan2(n[1], n[0]))
    s, e = (a0, a1) if (a1 - a0) % 360 <= 180 else (a1, a0)
    m.add_arc(S(h), w * f, s, e, dxfattribs={'layer': 'KAPI'})

for ad, birim, f, cift, eksik in [('sentetik_cift_cm', 5, 100, True, False), ('sentetik_tek_m', 6, 1, False, False), ('sentetik_cift_mm_basliksiz', 0, 1000, True, False),
                                  ('sentetik_acik_cm', 5, 100, True, True), ('sentetik_yanlis_baslik', 6, 100, True, False)]:
    d = yeni(birim); ciz(d.modelspace(), f, cift, eksik); d.saveas(os.path.join(D, ad + '.dxf'))
B = {k: dict(BEKLENEN) for k in ['sentetik_cift_cm', 'sentetik_tek_m', 'sentetik_cift_mm_basliksiz', 'sentetik_yanlis_baslik']}
for k in B: B[k]['birim'] = {'sentetik_cift_cm': 'cm', 'sentetik_tek_m': 'm', 'sentetik_cift_mm_basliksiz': 'mm', 'sentetik_yanlis_baslik': 'cm'}[k]
B['sentetik_acik_cm'] = dict(BEKLENEN, oda=3, birim='cm', acikOda=True)   # üst-sağ açık: MUTFAK ve BANYO dışarıya açılır
json.dump(B, open(os.path.join(D, 'sentetik_beklenen.json'), 'w'), ensure_ascii=False, indent=1)
print('ok')
