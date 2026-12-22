"""v199: sembolleri blok olan, cihaz prizleri yazıyla (F, BM, ÇM, KM) işaretli iki daireli deneme çizimi (cm). python3 altin/dxf_uret4.py (ezdxf ister)"""
import os, ezdxf
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dxf')
d = ezdxf.new('R2010'); d.header['$INSUNITS'] = 5; m = d.modelspace()
def blok(ad, r=8):
    b = d.blocks.new(ad); b.add_circle((0, 0), r); b.add_line((0, r), (0, 2 * r))
for ad in ['PRIZ', 'LAMBA', 'ANAHTAR', 'PANO', 'KLIMA', 'X17']: blok(ad)
def duvar(x1, y1, x2, y2):  # 20 cm duvar, çift çizgi
    if y1 == y2: m.add_line((x1, y1 - 10), (x2, y1 - 10), {'layer': 'DUVAR'}); m.add_line((x1, y1 + 10), (x2, y1 + 10), {'layer': 'DUVAR'})
    else: m.add_line((x1 - 10, y1), (x1 - 10, y2), {'layer': 'DUVAR'}); m.add_line((x1 + 10, y1), (x1 + 10, y2), {'layer': 'DUVAR'})
def koy(ad, *pts):
    for p in pts: m.add_blockref(ad, p, {'layer': 'ELK'})
def yazi(s, x, y, h=15, k='YAZI'): m.add_text(s, height=h, dxfattribs={'layer': k, 'insert': (x, y)})
for k, ad in enumerate(['D-1', 'D-2']):
    o = k * 1500
    duvar(o, 0, o + 1000, 0); duvar(o, 800, o + 1000, 800); duvar(o, 0, o, 800); duvar(o + 1000, 0, o + 1000, 800)
    duvar(o + 500, 0, o + 500, 250); duvar(o + 500, 340, o + 500, 800); duvar(o + 500, 400, o + 700, 400); duvar(o + 790, 400, o + 1000, 400)
    # kapı kanatları: salon–oda (menteşe altta, salona açılır), oda–mutfak (menteşe sağda, mutfağa açılır)
    m.add_line((o + 490, 250), (o + 400, 250), {'layer': 'KAPI'}); m.add_arc((o + 490, 250), 90, 90, 180, dxfattribs={'layer': 'KAPI'})
    m.add_line((o + 790, 410), (o + 790, 500), {'layer': 'KAPI'}); m.add_arc((o + 790, 410), 90, 90, 180, dxfattribs={'layer': 'KAPI'})
    m.add_lwpolyline([(o - 40, -40), (o + 1040, -40), (o + 1040, 840), (o - 40, 840)], close=True, dxfattribs={'layer': 'DAIRE_SINIR'})
    yazi(ad, o + 420, 860 - 60, 20); yazi('SALON', o + 200, 400); yazi('MUTFAK', o + 720, 600); yazi('ODA', o + 740, 200)
    koy('PANO', (o + 520, 200)); koy('LAMBA', (o + 250, 300), (o + 250, 600), (o + 750, 600), (o + 750, 180)); koy('ANAHTAR', (o + 480, 360), (o + 520, 370), (o + 690, 420))
    koy('PRIZ', (o + 100, 20), (o + 400, 20), (o + 20, 300), (o + 20, 600), (o + 200, 780), (o + 600, 20), (o + 980, 100), (o + 980, 300), (o + 530, 700))  # 9 genel priz
    koy('PRIZ', (o + 980, 480), (o + 980, 600), (o + 900, 780)); yazi('F', o + 945, 475); yazi('BM', o + 940, 595); yazi('ÇM', o + 890, 740)
    if k == 1: koy('PRIZ', (o + 700, 780)); yazi('KM', o + 690, 740); koy('KLIMA', (o + 300, 780))
koy('PRIZ', (1250, 400)); koy('X17', (1250, 500))
d.saveas(os.path.join(D, 'v199_iki_daire.dxf'))
