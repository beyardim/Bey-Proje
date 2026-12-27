"""v227: büro katı deneme çizimi (cm, 30 x 16 m, orta koridor, iki dış kapı). python3 altin/dxf_uret6.py (ezdxf ister)"""
import os, math, ezdxf
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dxf')
d = ezdxf.new('R2010'); d.header['$INSUNITS'] = 5; m = d.modelspace()
q = d.blocks.new('PANO'); q.add_circle((0, 0), 8); q.add_line((0, 8), (0, 16))
L = lambda x1, y1, x2, y2, k='DUVAR': m.add_line((x1, y1), (x2, y2), {'layer': k})
def yat(x1, x2, y): L(x1, y - 10, x2, y - 10); L(x1, y + 10, x2, y + 10); L(x1, y - 10, x1, y + 10); L(x2, y - 10, x2, y + 10)
def dus(x, y1, y2): L(x - 10, y1, x - 10, y2); L(x + 10, y1, x + 10, y2); L(x - 10, y1, x + 10, y1); L(x - 10, y2, x + 10, y2)
def kapi(hx, hy, ux, uy, nx, ny, w=90):
    L(hx, hy, hx + nx * w, hy + ny * w, 'KAPI'); a, b = math.degrees(math.atan2(uy, ux)), math.degrees(math.atan2(ny, nx))
    if (b - a) % 360 > 180: a, b = b, a
    m.add_arc((hx, hy), w, a % 360, b % 360, dxfattribs={'layer': 'KAPI'})
yat(-10, 3010, 0); yat(-10, 3010, 1600); dus(0, 10, 755); dus(0, 845, 1590); dus(3000, 10, 755); dus(3000, 845, 1590)
def sira(y, kapilar, ny):
    x0 = 10
    for k in kapilar: yat(x0, k, y); kapi(k, y + 10 * ny, 1, 0, 0, ny); x0 = k + 90
    yat(x0, 2990, y)
sira(700, [300, 1500, 1900, 2200, 2500, 2800], -1); sira(900, [600, 1500, 2100, 2700], 1)
for x in (1400, 1800, 2100, 2400, 2700): dus(x, 10, 690)
for x in (1200, 1800, 2400): dus(x, 910, 1590)
kapi(-10, 755, 0, 1, -1, 0); kapi(3010, 755, 0, 1, 1, 0)
for s, x, y in [('AÇIK OFİS', 700, 350), ('TOPLANTI', 1600, 350), ('MUTFAK', 1950, 350), ('BAY WC', 2250, 350), ('BAYAN WC', 2550, 350), ('DEPO', 2850, 350), ('KORİDOR', 1500, 800), ('OFİS 1', 600, 1250), ('OFİS 2', 1500, 1250), ('OFİS 3', 2100, 1250), ('YÖNETİM', 2700, 1250)]:
    m.add_text(s, height=20, dxfattribs={'layer': 'YAZI', 'insert': (x - 50, y)})
m.add_blockref('PANO', (1300, 712), {'layer': 'ELK'}); d.saveas(os.path.join(D, 'v227_buro.dxf'))
