# v137 "proje" çizim stili test çizimleri (sentetik, bilinen cevaplı). python3 altin/dxf_uret3.py → altin/dxf/v137_*.dxf, v137_beklenen.json
# Daire: ortada boydan boya HOL (koridor), solda MUTFAK ve SALON, sağda BANYO, ODA ve YATAK ODASI; ODA'ya YATAK ODASI'ndan girilir.
# Duvarlar çift çizgi (dış 20 cm, iç 10 cm). Kapı boşlukları; çoğunda kanat yayı var (menteşe biliniyor), SALON kapısında yay yok (tahmin).
import ezdxf, json, os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dxf')
B = {}
# oda iç dikdörtgenleri (x1, y1, x2, y2)
ODA = {'MUTFAK': (0.2, 0.2, 3.95, 4.45), 'SALON': (0.2, 4.55, 3.95, 8.8), 'HOL': (4.05, 0.2, 5.95, 8.8),
       'BANYO': (6.05, 0.2, 8.95, 2.95), 'ODA': (9.05, 0.2, 11.8, 2.95), 'YATAK ODASI': (6.05, 3.05, 11.8, 8.8)}
# kapılar: (ad, duvar yönü 'x' = düşey duvar (sabit x), 'y' = yatay duvar, duvar yüz koordinatları (iki yüz), boşluk aralığı, menteşe ucu (0: küçük uç), kanadın açıldığı yüz, yay var mı)
KAPI = [
    ('giris', 'y', (0.0, 0.2), (4.5, 5.4), 0, 0.2, True),     # dış kapı: HOL'e açılır, menteşe x=4.5
    ('mutfak', 'x', (3.95, 4.05), (2.0, 2.9), 0, 3.95, True), # MUTFAK'a açılır, menteşe y=2.0 → kilit y=2.9
    ('salon', 'x', (3.95, 4.05), (6.0, 6.9), 0, 3.95, False), # yay yok: tahmin (köşeye yakın uç menteşe → y=6.0)
    ('banyo', 'x', (5.95, 6.05), (1.0, 1.8), 1, 6.05, True),  # BANYO'ya açılır, menteşe y=1.8 → kilit y=1.0
    ('yatak', 'x', (5.95, 6.05), (7.0, 7.9), 0, 6.05, True),  # YATAK'a açılır, menteşe y=7.0 → kilit y=7.9
    ('oda', 'y', (2.95, 3.05), (10.0, 10.8), 0, 2.95, True),  # ODA'ya (aşağı) açılır, menteşe x=10.0 → kilit x=10.8
]
def bosluklar(sabit, eksen, yuz):
    return [(k[3][0], k[3][1]) for k in KAPI if k[1] == eksen and abs(k[2][0] - yuz) < 1e-6 or (k[1] == eksen and abs(k[2][1] - yuz) < 1e-6)]
def kes(a, b, gap):
    """[a,b] aralığından boşlukları çıkar"""
    par = [(a, b)]
    for g1, g2 in gap:
        yeni = []
        for p, q in par:
            if g2 <= p or g1 >= q: yeni.append((p, q)); continue
            if g1 > p: yeni.append((p, g1))
            if g2 < q: yeni.append((g2, q))
        par = yeni
    return par
def ciz(m):
    def L(a, b, k='DUVAR'): m.add_line(a, b, dxfattribs={'layer': k})
    def yatay(y, x1, x2):
        g = [k[3] for k in KAPI if k[1] == 'y' and (abs(k[2][0] - y) < 1e-6 or abs(k[2][1] - y) < 1e-6) and k[3][0] >= x1 - 1e-6 and k[3][1] <= x2 + 1e-6]
        for p, q in kes(x1, x2, g): L((p, y), (q, y))
    def dusey(x, y1, y2):
        g = [k[3] for k in KAPI if k[1] == 'x' and (abs(k[2][0] - x) < 1e-6 or abs(k[2][1] - x) < 1e-6) and k[3][0] >= y1 - 1e-6 and k[3][1] <= y2 + 1e-6]
        for p, q in kes(y1, y2, g): L((x, p), (x, q))
    for ad, (x1, y1, x2, y2) in ODA.items():
        yatay(y1, x1, x2); yatay(y2, x1, x2); dusey(x1, y1, y2); dusey(x2, y1, y2)
        m.add_text(ad, dxfattribs={'layer': 'YAZI', 'height': 0.25, 'insert': ((x1 + x2) / 2 - 0.4, (y1 + y2) / 2)})
    yatay(0.0, 0.0, 12.0); yatay(9.0, 0.0, 12.0); dusey(0.0, 0.0, 9.0); dusey(12.0, 0.0, 9.0)
    for ad, e, (f1, f2), (g1, g2), mu, acik, yay in KAPI:
        for g in (g1, g2):   # boşluk kenarları (kasa çizgisi)
            L((f1, g), (f2, g)) if e == 'x' else L((g, f1), (g, f2))
        if yay:
            w = g2 - g1; h = g1 if mu == 0 else g2
            if e == 'x':
                c = (acik, h); ic = -1 if acik == f1 else 1   # açıldığı yüz küçük x ise oda solda
                a0 = 90 if mu == 0 else 270
                # kanat menteşeden odaya dik açık; yay kapalı konuma (boşluk boyunca) döner
                if ic < 0: m.add_arc(c, w, 90, 180, dxfattribs={'layer': 'KAPI'}) if mu == 0 else m.add_arc(c, w, 180, 270, dxfattribs={'layer': 'KAPI'})
                else: m.add_arc(c, w, 0, 90, dxfattribs={'layer': 'KAPI'}) if mu == 0 else m.add_arc(c, w, 270, 360, dxfattribs={'layer': 'KAPI'})
            else:
                c = (h, acik); ic = -1 if acik == f1 else 1
                if ic > 0: m.add_arc(c, w, 0, 90, dxfattribs={'layer': 'KAPI'}) if mu == 0 else m.add_arc(c, w, 90, 180, dxfattribs={'layer': 'KAPI'})
                else: m.add_arc(c, w, 270, 360, dxfattribs={'layer': 'KAPI'}) if mu == 0 else m.add_arc(c, w, 180, 270, dxfattribs={'layer': 'KAPI'})
d = ezdxf.new('R2010'); d.header['$INSUNITS'] = 6
for k in ['DUVAR', 'KAPI', 'YAZI']: d.layers.add(k)
ciz(d.modelspace()); d.saveas(os.path.join(D, 'v137_daire.dxf'))
# beklenen: buat (x, y) kapı kasasının 12 cm yanında, odanın iç yüzünde (ıslak hacimde kapının dış yüzünde); anahtar buattan 28 cm öte
B['v137_daire.dxf'] = {
    'hol': 'HOL', 'giris': [4.95, 0.1],
    'buat': {'MUTFAK': [3.95, 3.02], 'SALON': [3.95, 7.02], 'YATAK ODASI': [6.05, 8.02], 'ODA': [10.92, 2.95], 'BANYO': [5.95, 0.88]},
    'anahtar': {'MUTFAK': [3.95, 3.30], 'SALON': [3.95, 7.30], 'YATAK ODASI': [6.05, 8.30], 'ODA': [11.20, 2.95], 'BANYO': [5.95, 0.60]},
    'disarida': ['BANYO'], 'tol': 0.15
}
# OCS: ekstrüzyonu (0,0,-1) olan yay (AutoCAD'de aynalanmış kapı yayı). Yerel merkez (2, 1) → dünya (-2, 1); çizgi dünya koordinatında
d2 = ezdxf.new('R2010'); d2.header['$INSUNITS'] = 6; m2 = d2.modelspace()
m2.add_arc((2, 1), 0.9, 0, 90, dxfattribs={'layer': 'KAPI', 'extrusion': (0, 0, -1)})
m2.add_lwpolyline([(1, 0), (2, 0)], dxfattribs={'layer': 'DUVAR', 'extrusion': (0, 0, -1)})
m2.add_line((0, 0), (1, 0), dxfattribs={'layer': 'DUVAR'})
d2.saveas(os.path.join(D, 'v137_ayna.dxf'))
B['v137_ayna.dxf'] = {'yay_merkez': [-2, 1], 'poly_x': [-1, -2]}
json.dump(B, open(os.path.join(D, 'v137_beklenen.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(B), 'çizim')
