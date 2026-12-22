# v136 mimari test çizimleri (sentetik, bilinen cevaplı): eğrisel duvar (ARC ve LWPOLYLINE yayı), tek çizgi duvar, üst üste çizgiler,
# L / T birleşimleri, kapı kanadı ve açılma yönü. python3 altin/dxf_uret2.py → altin/dxf/v136_*.dxf ve altin/dxf/v136_beklenen.json
import ezdxf, json, os, math
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dxf')
B = {}

def yeni():
    d = ezdxf.new('R2010'); d.header['$INSUNITS'] = 6   # metre
    for k in ['DUVAR', 'KAPI', 'PENCERE', 'YAZI']: d.layers.add(k)
    return d
def L(m, a, b, k='DUVAR'): m.add_line(a, b, dxfattribs={'layer': k})
def kaydet(d, ad, bek):
    d.saveas(os.path.join(D, ad)); B[ad] = bek

# 1) eğrisel duvar: 8 x 6 oda, sağ duvar dışa doğru yarım daire (yarıçap eksende 3 m), duvar kalınlığı 0,2 m (çift çizgi)
#    iç sınır: sol x=0.1, alt y=0.1, üst y=5.9, sağda yay merkezi (8,3) iç yarıçap 2.9
def egri(poly):
    d = yeni(); m = d.modelspace(); t = 0.2
    # düz kısımlar (dış ve iç çizgi)
    for (a, b) in [((0, 0), (8, 0)), ((0, 0), (0, 6)), ((0, 6), (8, 6))]: L(m, a, b)
    for (a, b) in [((0.2, 0.2), (8, 0.2)), ((0.2, 0.2), (0.2, 5.8)), ((0.2, 5.8), (8, 5.8))]: L(m, a, b)
    if poly:   # LWPOLYLINE, bulge = tan(açı/4); yarım daire için 1 (saat yönünün tersi), dış çizgi (8,0)→(8,6) sağdan dolaşan yay: bulge −1?
        # (8,0) → (8,6) noktaları, merkezi (8,3) olan ve sağa (x>8) çıkan yarım daire: saat yönü tersine (CCW) gidiş alttan üste sağdan → bulge +1
        m.add_lwpolyline([(8, 0, 0, 0, 1), (8, 6)], format='xyseb', dxfattribs={'layer': 'DUVAR'})
        m.add_lwpolyline([(8, 0.2, 0, 0, 1), (8, 5.8)], format='xyseb', dxfattribs={'layer': 'DUVAR'})
    else:
        m.add_arc((8, 3), 3, -90, 90, dxfattribs={'layer': 'DUVAR'})
        m.add_arc((8, 3), 2.8, -90, 90, dxfattribs={'layer': 'DUVAR'})
    m.add_text('SALON', dxfattribs={'layer': 'YAZI', 'height': 0.3, 'insert': (3, 3)})
    ic = (8 - 0.2) * 5.6 + math.pi * 2.8 * 2.8 / 2
    kaydet(d, 'v136_egri_' + ('poly' if poly else 'arc') + '.dxf', {'oda': 1, 'oda_ad': 'SALON', 'alan': round(ic, 2), 'tol_alan': 0.04, 'egri_duvar': 1})
egri(False); egri(True)

# 2) tek çizgi duvar: iki oda (4 x 4 ve 3 x 4), duvarlar tek çizgi, DUVAR katmanında
d = yeni(); m = d.modelspace()
for (a, b) in [((0, 0), (7, 0)), ((7, 0), (7, 4)), ((7, 4), (0, 4)), ((0, 4), (0, 0)), ((4, 0), (4, 4))]: L(m, a, b)
m.add_text('YATAK ODASI', dxfattribs={'layer': 'YAZI', 'height': 0.25, 'insert': (1, 2)}); m.add_text('BANYO', dxfattribs={'layer': 'YAZI', 'height': 0.25, 'insert': (5, 2)})
kaydet(d, 'v136_tek.dxf', {'oda': 2, 'tek_cizgi': True, 'alanlar': {'YATAK ODASI': 16.0, 'BANYO': 12.0}, 'tol_alan': 0.04})

# 3) üst üste çizgiler: 6 x 5 oda çift çizgi; alt dış çizgi iki kez (aynı), sol iç çizgi kısmen üst üste ikinci parça ile, üst dış çizgi ters yönde tekrar
d = yeni(); m = d.modelspace()
dis = [((0, 0), (6, 0)), ((6, 0), (6, 5)), ((6, 5), (0, 5)), ((0, 5), (0, 0))]
ic = [((0.2, 0.2), (5.8, 0.2)), ((5.8, 0.2), (5.8, 4.8)), ((5.8, 4.8), (0.2, 4.8)), ((0.2, 4.8), (0.2, 0.2))]
for a, b in dis + ic: L(m, a, b)
L(m, (0, 0), (6, 0))                 # tam kopya
L(m, (0.2, 1.0), (0.2, 3.0))         # iç sol çizginin üstünde kısmi kopya
L(m, (0, 5), (6, 5))                 # üst dış çizgi ters yönde kopya
m.add_text('OFIS', dxfattribs={'layer': 'YAZI', 'height': 0.25, 'insert': (2.5, 2.5)})
kaydet(d, 'v136_ust.dxf', {'oda': 1, 'ust_uste': 3, 'alan': round(5.6 * 4.6, 2), 'tol_alan': 0.03})

# 4) L ve T birleşimleri: 10 x 6 dış duvar (4 L köşe), ortada x=5'te iç duvar (alt ve üst dış duvara 2 T birleşim), iç duvar 0,1 m, dış 0,2 m
d = yeni(); m = d.modelspace()
for a, b in [((0, 0), (10, 0)), ((10, 0), (10, 6)), ((10, 6), (0, 6)), ((0, 6), (0, 0))]: L(m, a, b)
for a, b in [((0.2, 0.2), (4.95, 0.2)), ((5.05, 0.2), (9.8, 0.2)), ((9.8, 0.2), (9.8, 5.8)), ((9.8, 5.8), (5.05, 5.8)), ((4.95, 5.8), (0.2, 5.8)), ((0.2, 5.8), (0.2, 0.2))]: L(m, a, b)
L(m, (4.95, 0.2), (4.95, 5.8)); L(m, (5.05, 0.2), (5.05, 5.8))
m.add_text('ODA 1', dxfattribs={'layer': 'YAZI', 'height': 0.25, 'insert': (2, 3)}); m.add_text('ODA 2', dxfattribs={'layer': 'YAZI', 'height': 0.25, 'insert': (7, 3)})
kaydet(d, 'v136_tl.dxf', {'oda': 2, 'duvar': 5, 'L': 4, 'T': 2, 'kalinlik': {'dis': 0.2, 'ic': 0.1}})

# 5) kapı kanadı: 6 x 4 oda, alt duvarda x=2..2.9 kapı boşluğu; menteşe (2, 0.2), kanat çizgisi menteşeden içeri dik (2,0.2)→(2,1.1), yay (2,0.2) merkez r=0.9, 0°→90°
#    içe açılır, menteşe solda. İkinci kapı: üst duvarda x=4..4.8, dışa açılır, menteşe sağda (4.8, 4)
d = yeni(); m = d.modelspace()
for a, b in [((0, 0), (2, 0)), ((2.9, 0), (6, 0)), ((6, 0), (6, 4)), ((6, 4), (4.8, 4)), ((4, 4), (0, 4)), ((0, 4), (0, 0))]: L(m, a, b)
for a, b in [((0.2, 0.2), (2, 0.2)), ((2.9, 0.2), (5.8, 0.2)), ((5.8, 0.2), (5.8, 3.8)), ((5.8, 3.8), (4.8, 3.8)), ((4, 3.8), (0.2, 3.8)), ((0.2, 3.8), (0.2, 0.2))]: L(m, a, b)
for a, b in [((2, 0), (2, 0.2)), ((2.9, 0), (2.9, 0.2)), ((4, 3.8), (4, 4)), ((4.8, 3.8), (4.8, 4))]: L(m, a, b)   # boşluk kenarları
L(m, (2, 0.2), (2, 1.1), 'KAPI'); m.add_arc((2, 0.2), 0.9, 0, 90, dxfattribs={'layer': 'KAPI'})
L(m, (4.8, 4.0), (4.8, 4.8), 'KAPI'); m.add_arc((4.8, 4.0), 0.8, 90, 180, dxfattribs={'layer': 'KAPI'})
m.add_text('ODA', dxfattribs={'layer': 'YAZI', 'height': 0.25, 'insert': (2.5, 2)})
kaydet(d, 'v136_kapi.dxf', {'kapi': 2, 'kanat': [{'genislik': 0.9, 'mentese': [2, 0.2], 'yon': 'ic'}, {'genislik': 0.8, 'mentese': [4.8, 4.0], 'yon': 'dis'}], 'tol': 0.05})

json.dump(B, open(os.path.join(D, 'v136_beklenen.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(B), 'çizim')
