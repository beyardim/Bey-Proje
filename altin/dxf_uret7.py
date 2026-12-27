"""v229: tek çizimde yan yana iki aynalı daire; semboller yalnız soldakinde. python3 altin/dxf_uret7.py (ezdxf ister)"""
import os, ezdxf
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dxf')
def uret(d, ayna):
    m = d.modelspace(); X = (lambda x: 2400 - x) if ayna else (lambda x: x)
    L = lambda x1, y1, x2, y2, k='DUVAR': m.add_line((X(x1), y1), (X(x2), y2), {'layer': k})
    def yat(x1, x2, y): L(x1, y - 10, x2, y - 10); L(x1, y + 10, x2, y + 10)
    def dus(x, y1, y2): L(x - 10, y1, x - 10, y2); L(x + 10, y1, x + 10, y2)
    def kapi(hx, hy, ux, uy, nx, ny, w=90):  # menteşe, kapalı kanat yönü, açıldığı yön
        L(hx, hy, hx + nx * w, hy + ny * w, 'KAPI'); import math
        a, b = math.degrees(math.atan2(uy, ux)), math.degrees(math.atan2(ny, nx))
        if ayna: a, b = 180 - a, 180 - b
        if (b - a) % 360 > 180: a, b = b, a
        m.add_arc((X(hx), hy), w, a % 360, b % 360, dxfattribs={'layer': 'KAPI'})
    yat(0, 1200, 0); yat(0, 1200, 800); dus(0, 0, 330); dus(0, 420, 800); dus(1200, 0, 800)
    for y in (300, 450):
        for x in (0, 400, 800): yat(x, x + 155, y); yat(x + 245, x + 400, y)
    for x in (400, 800): dus(x, 0, 300); dus(x, 450, 800)
    kapi(155, 460, 1, 0, 0, 1); kapi(645, 460, -1, 0, 0, 1); kapi(955, 460, 1, 0, 0, 1)      # kuzey: sol, sağ, sol menteşe
    kapi(155, 290, 1, 0, 0, -1); kapi(645, 290, -1, 0, 0, -1); kapi(955, 290, 1, 0, 0, -1)  # güney
    kapi(10, 330, 0, 1, 1, 0)                                                               # daire giriş kapısı
    for s, x, y in [('YATAK ODASI', 200, 650), ('OTURMA ODASI', 600, 650), ('ÇAMAŞIR ODASI', 1000, 650), ('SALON', 200, 120), ('BANYO', 600, 120), ('WC', 1000, 120), ('HOL', 600, 375)]:
        m.add_text(s, height=15, dxfattribs={'layer': 'YAZI', 'insert': (X(x) - 40, y - 40)}); ayna or m.add_blockref('LAMBA', (X(x), y + 10), {'layer': 'ELK'})
    if ayna: return
    # anahtarlar: yatak odası menteşe tarafında (yanlış), çamaşır odasınınki holde (yanlış), salon doğru yerde, banyo içeride (yanlış); öbürleri yok
    for x, y in [(135, 462), (1015, 438), (265, 288), (530, 288)]: m.add_blockref('ANAHTAR', (X(x), y), {'layer': 'ELK'})
    m.add_blockref('PANO', (X(330), 438), {'layer': 'ELK'})
    for x, y in [(60, 780), (340, 780), (460, 780), (740, 780), (1180, 700), (60, 20), (340, 20)]: m.add_blockref('PRIZ', (X(x), y), {'layer': 'ELK'})
d = ezdxf.new('R2010'); d.header['$INSUNITS'] = 5
for b in ['PRIZ', 'LAMBA', 'ANAHTAR', 'PANO']: q = d.blocks.new(b); q.add_circle((0, 0), 8); q.add_line((0, 8), (0, 16))
uret(d, False); uret(d, True); d.saveas(os.path.join(D, 'v229_iki_ayna.dxf'))
