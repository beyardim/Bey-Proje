#!/usr/bin/env python3
"""Uydurma mimari planlar (gece 2026-12-29): hat çizimini farklı biçimlerde denemek için. Gerçek proje değildir. Kullanım: python3 altin/uydurma_uret.py → altin/uydurma/*.dxf
Bina, oda dikdörtgenlerinden ve bina dış çizgisinden kurulur; oda olmayan yer duvardır. Kapı ve pencere duvarı keser. Birim metre."""
import json, math, os
H = 0.05
# kapı: (x, y, yön, genişlik, menteşe, açıldığı yan): yön 'y' yatay duvarda, 'd' düşey duvarda; x, y duvarın ortasında kapının orta noktası; menteşe -1 / 1 (küçük / büyük koordinat ucu); yan -1 / 1
# pencere: (x, y, yön, genişlik); oda: (ad, x1, y1, x2, y2) ; adı '' olan oda, adını başka dikdörtgenden alan ek parçadır (L biçimi)
P = {}
P['kucuk_1_1'] = dict(bina=[(0, 0, 7.4, 6.2)], oda=[('SALON', .2, .2, 4.4, 3.6), ('MUTFAK', 4.6, .2, 7.2, 2.6), ('ANTRE', .2, 3.75, 2.6, 6), ('BANYO', 2.75, 3.75, 4.4, 6), ('YATAK ODASI', 4.6, 2.75, 7.2, 6)],
  kapi=[(1.0, 6.1, 'y', 1.0, -1, -1), (1.8, 3.675, 'y', .9, 1, -1), (2.675, 5.0, 'd', .8, 1, 1), (4.5, 1.4, 'd', .9, -1, 1), (4.5, 3.2, 'd', .9, 1, 1)], pen=[(2.2, .1, 'y', 1.6), (6, .1, 'y', 1.2), (7.3, 4.6, 'd', 1.4)])
P['l_daire'] = dict(bina=[(0, 0, 11, 5), (0, 5, 5.6, 11)], oda=[('SALON', .2, .2, 5.4, 4.8), ('MUTFAK', 5.55, .2, 8.1, 3.1), ('YATAK ODASI', 8.25, .2, 10.8, 4.8), ('HOL', 5.55, 3.25, 8.1, 4.8), ('ANTRE', 3.6, 4.95, 5.4, 10.8), ('BANYO', .2, 4.95, 3.45, 7.0), ('ÇOCUK ODASI', .2, 7.15, 3.45, 10.8)],
  kapi=[(4.5, 10.9, 'y', 1.0, -1, -1), (4.7, 4.875, 'y', .9, -1, -1), (5.475, 4.0, 'd', .9, 1, 1), (6.9, 3.175, 'y', .9, -1, -1), (8.175, 4.0, 'd', .9, 1, 1), (3.525, 6.2, 'd', .8, -1, -1), (3.525, 8.4, 'd', .9, 1, -1)], pen=[(2.6, .1, 'y', 2.0), (6.8, .1, 'y', 1.2), (10.9, 2.4, 'd', 1.6), (.1, 9, 'd', 1.4), (.1, 6, 'd', .6)])
P['dubleks_alt'] = dict(bina=[(0, 0, 9, 8)], oda=[('SALON', .2, .2, 5.6, 5.0), ('MUTFAK', 5.75, .2, 8.8, 3.6), ('WC', .2, 5.15, 1.6, 7.8), ('ANTRE', 1.75, 5.15, 5.6, 7.8), ('MERDİVEN', 5.75, 3.75, 8.8, 7.8)],
  kapi=[(3.0, 7.9, 'y', 1.0, -1, -1), (1.675, 6.4, 'd', .8, 1, -1), (3.6, 5.075, 'y', .9, -1, -1), (5.675, 2.0, 'd', .9, -1, 1), (5.675, 6.6, 'd', 1.0, 1, 1)], pen=[(2.8, .1, 'y', 2.2), (7.2, .1, 'y', 1.4), (.1, 2.6, 'd', 1.8)], mer=[(6.2, 4.2, 8.6, 5.6)])
P['dubleks_ust'] = dict(bina=[(0, 0, 9, 8)], oda=[('YATAK ODASI', .2, .2, 4.3, 3.9), ('ÇOCUK ODASI', 4.45, .2, 8.8, 3.6), ('HOL', 1.95, 4.05, 5.6, 5.4), ('', 4.45, 3.75, 5.6, 4.1), ('BANYO', .2, 4.05, 1.8, 7.8), ('ÇALIŞMA ODASI', 1.95, 5.55, 5.6, 7.8), ('MERDİVEN', 5.75, 3.75, 8.8, 7.8)],
  kapi=[(1.875, 4.8, 'd', .8, 1, -1), (3.2, 3.975, 'y', .9, -1, -1), (5.0, 3.675, 'y', .9, 1, -1), (3.2, 5.475, 'y', .9, -1, 1), (5.675, 4.7, 'd', 1.0, 1, 1)], pen=[(2.2, .1, 'y', 1.6), (6.6, .1, 'y', 1.6), (3.6, 7.9, 'y', 1.4), (.1, 6, 'd', .6)], mer=[(6.2, 4.2, 8.6, 5.6)])
P['uzun_koridor'] = dict(bina=[(0, 0, 15, 8.4)], oda=[('SALON', .2, .2, 4.6, 8.2), ('KORİDOR', 4.75, 3.9, 14.8, 5.1), ('MUTFAK', 4.75, .2, 7.6, 3.75), ('YATAK ODASI', 7.75, .2, 11.2, 3.75), ('ÇOCUK ODASI', 11.35, .2, 14.8, 3.75), ('BANYO', 4.75, 5.25, 7.2, 8.2), ('WC', 7.35, 5.25, 8.8, 8.2), ('OTURMA ODASI', 8.95, 5.25, 12.6, 8.2), ('KİLER', 12.75, 5.25, 14.8, 8.2)],
  kapi=[(14.9, 4.5, 'd', 1.0, 1, -1), (4.675, 4.5, 'd', .9, 1, -1), (6.0, 3.825, 'y', .9, -1, -1), (9.4, 3.825, 'y', .9, -1, -1), (12.6, 3.825, 'y', .9, 1, -1), (6.4, 5.175, 'y', .8, 1, 1), (8.1, 5.175, 'y', .8, -1, 1), (10.4, 5.175, 'y', .9, -1, 1), (13.6, 5.175, 'y', .8, 1, 1)], pen=[(.1, 4, 'd', 2.4), (6.2, .1, 'y', 1.2), (9.4, .1, 'y', 1.6), (13, .1, 'y', 1.6), (10.8, 8.3, 'y', 1.6), (6, 8.3, 'y', .6)])
P['girintili'] = dict(bina=[(0, 0, 10.6, 8.6), (3, 8.6, 6.4, 9.8), (10.6, 2.2, 11.6, 5.2)], oda=[('SALON', .2, .2, 4.8, 4.2), ('', 1.4, 4.2, 4.8, 4.9), ('MUTFAK', 4.95, .2, 8.0, 3.0), ('', 6.2, 3.0, 8.0, 3.6), ('YATAK ODASI', 8.15, .2, 10.4, 5.0), ('', 10.4, 2.4, 11.4, 5.0), ('HOL', 4.95, 3.75, 8.0, 5.6), ('ANTRE', 3.2, 5.75, 6.2, 9.6), ('BANYO', .2, 5.05, 3.05, 8.4), ('ÇOCUK ODASI', 6.35, 5.75, 10.4, 8.4)],
  kapi=[(4.6, 9.7, 'y', 1.0, 1, -1), (5.3, 5.675, 'y', .9, -1, -1), (3.125, 7.2, 'd', .8, 1, -1), (6.275, 7.4, 'd', .9, 1, 1), (4.875, 4.3, 'd', .8, 1, -1), (7.2, 3.675, 'y', .9, 1, -1), (8.075, 4.5, 'd', .9, 1, 1)], pen=[(2.4, .1, 'y', 2.0), (6.6, .1, 'y', 1.2), (11.5, 3.8, 'd', 1.6), (8.6, 8.5, 'y', 1.6), (.1, 6.8, 'd', .6)])
P['orta_banyo'] = dict(bina=[(0, 0, 10, 10)], oda=[('SALON', .2, .2, 5.2, 4.2), ('MUTFAK', 5.35, .2, 9.8, 3.4), ('HOL', .2, 4.35, 9.8, 5.55), ('', 5.35, 3.55, 9.8, 4.4), ('BANYO', 3.6, 5.7, 6.0, 7.6), ('WC', 3.6, 7.75, 6.0, 9.8), ('YATAK ODASI', 6.15, 5.7, 9.8, 9.8), ('ÇOCUK ODASI', .2, 5.7, 3.45, 9.8)],
  kapi=[(9.9, 4.6, 'd', 1.0, 1, -1), (2.6, 4.275, 'y', .9, -1, -1), (7.4, 3.475, 'y', .9, 1, -1), (4.6, 5.625, 'y', .8, -1, 1), (4.8, 7.675, 'y', .8, 1, 1), (7.6, 5.625, 'y', .9, -1, 1), (1.6, 5.625, 'y', .9, 1, 1)], pen=[(2.6, .1, 'y', 2.2), (7.6, .1, 'y', 1.6), (8, 9.9, 'y', 1.6), (1.8, 9.9, 'y', 1.4), (4.8, 9.9, 'y', .6)])
# katta iki daire: aynalı; ortada merdiven. Daire sınırı DAIRE katmanında kapalı çizgidir
_d = [('SALON', .2, .2, 4.6, 4.4), ('MUTFAK', 4.75, .2, 7.3, 3.0), ('ANTRE', 4.75, 3.15, 7.3, 6.0), ('BANYO', 4.75, 6.15, 7.3, 8.3), ('YATAK ODASI', .2, 4.55, 4.6, 8.3)]
_k = [(7.4, 5.2, 'd', 1.0, 1, -1), (4.675, 3.8, 'd', .9, -1, -1), (6.0, 3.075, 'y', .9, -1, -1), (6.4, 6.075, 'y', .8, 1, 1), (4.675, 5.4, 'd', .9, 1, -1)]
P['iki_daire'] = dict(bina=[(0, 0, 17.6, 8.5)], oda=_d + [('MERDİVEN', 7.5, .2, 10.1, 8.3)] + [(a, 17.6 - x2, y1, 17.6 - x1, y2) for a, x1, y1, x2, y2 in _d], kapi=_k + [(17.6 - x, y, d, w, m if d == 'd' else -m, -s if d == 'd' else s) for x, y, d, w, m, s in _k],
  pen=[(2.4, .1, 'y', 2.0), (6, .1, 'y', 1.2), (15.2, .1, 'y', 2.0), (11.6, .1, 'y', 1.2), (2.4, 8.4, 'y', 1.6), (15.2, 8.4, 'y', 1.6)], mer=[(7.9, 1.0, 9.7, 4.4)], daire=[('DAİRE 1', 0, 0, 7.4, 8.5), ('DAİRE 2', 10.2, 0, 17.6, 8.5)])
P['dukkan'] = dict(bina=[(0, 0, 7.2, 12)], oda=[('DÜKKAN', .2, .2, 7.0, 8.6), ('DEPO', .2, 8.75, 4.2, 11.8), ('WC', 5.6, 8.75, 7.0, 11.8), ('HOL', 4.35, 8.75, 5.45, 11.8)],
  kapi=[(3.6, .1, 'y', 1.6, -1, 1), (4.9, 8.675, 'y', .9, -1, 1), (4.275, 10.6, 'd', .9, 1, -1), (5.525, 10.6, 'd', .8, 1, 1)], pen=[(1.4, .1, 'y', 1.8), (5.8, .1, 'y', 1.8)])
P['ofis'] = dict(bina=[(0, 0, 14, 10)], oda=[('AÇIK OFİS', .2, .2, 8.4, 5.6), ('TOPLANTI', 8.55, .2, 13.8, 4.0), ('MÜDÜR ODASI', 8.55, 4.15, 13.8, 7.4), ('KORİDOR', .2, 5.75, 8.4, 7.2), ('MUTFAK', .2, 7.35, 3.4, 9.8), ('BAY WC', 3.55, 7.35, 5.6, 9.8), ('BAYAN WC', 5.75, 7.35, 8.4, 9.8), ('ARŞİV', 8.55, 7.55, 13.8, 9.8)],
  kapi=[(.1, 6.5, 'd', 1.0, 1, 1), (4.0, 5.675, 'y', 1.0, -1, -1), (8.475, 2.6, 'd', .9, 1, 1), (8.475, 6.2, 'd', .9, 1, 1), (2.0, 7.275, 'y', .9, -1, 1), (4.6, 7.275, 'y', .8, 1, 1), (7.0, 7.275, 'y', .8, -1, 1), (11, 7.475, 'y', .9, 1, 1)], pen=[(4, .1, 'y', 4.0), (11, .1, 'y', 2.4), (13.9, 5.8, 'd', 1.8)])


# rastgele koridorlu daireler (gece 2027-01-02): kapılar duvar köşesine 5–80 cm, pencere oda eni kadar olabilir. Tanıma denemesi için; rastgele(tohum, n) → {ad: plan}
_AD = ['SALON','MUTFAK','YATAK ODASI','ÇOCUK ODASI','BANYO','WC','OTURMA ODASI','ÇALIŞMA ODASI','KİLER','GİYİNME ODASI']

def rastgele(tohum, n):
    import random
    r = random.Random(tohum); g5 = lambda v: round(round(v / .05) * .05, 2); out = {}
    for k in range(n):
        W=g5(r.uniform(9,14));H=g5(r.uniform(8,11));ic=r.choice([.1,.15,.2]);d=.2;kh=g5(r.uniform(1.2,1.6));ky=g5(r.uniform(3.2,H-d-kh-ic-2.8))
        oda=[('KORİDOR',d,ky,g5(W-d),g5(ky+kh))];kapi=[];pen=[];ad=_AD[:];r.shuffle(ad);
        for alt in (1,0):
            y1,y2=(d,g5(ky-ic)) if alt else (g5(ky+kh+ic),g5(H-d)); m=r.choice([2,3,3,4]);ks=sorted(r.uniform(.15,.85) for _ in range(m-1));x=d;L=W-2*d
            say=[1/m+r.uniform(-.06,.06) for _ in range(m)];tp=sum(say)
            for i in range(m):
                x2=g5(W-d) if i==m-1 else g5(x+L*say[i]/tp-ic)
                if x2-x<1.6 or not ad:continue
                a=ad.pop();oda.append((a,x,y1,x2,y2));w=.8 if a in('WC','BANYO','KİLER') else .9
                pay=r.choice([.05,.1,.15,.2,.25,.4,.8]);kos=r.choice([-1,1]);xk=x+pay+w/2 if kos<0 else x2-pay-w/2
                if xk-w/2<x+.04 or xk+w/2>x2-.04:xk=(x+x2)/2
                xk=round(round((xk-w/2)/.05)*.05+w/2,3);kapi.append((xk,round(ky-ic/2 if alt else ky+kh+ic/2,3),'y',w,r.choice([-1,1]),-1 if alt else 1))
                pw=.6 if a in('WC','BANYO','KİLER') else r.choice([1.2,1.6]);px=round(g5((x+x2)/2-pw/2)+pw/2,3);pen.append((px,.1 if alt else round(H-.1,3),'y',pw));x=g5(x2+ic)
        kapi.append((.1 if r.random()<.5 else round(W-.1,3),round(g5(ky+kh/2-.5)+.5,3),'d',1.0,r.choice([-1,1]),0));kx=kapi[-1];kapi[-1]=(kx[0],kx[1],'d',1.0,kx[4],1 if kx[0]<1 else -1)
        p=dict(bina=[(0,0,W,H)],oda=oda,kapi=kapi,pen=pen)
        out['r%s_%d' % (tohum, k)] = p
    return out


# önceki sürümde yanlış tanınan örnekler denemeye konur
_r = rastgele(1, 60); P.update({'rast_' + k: _r['r1_' + k] for k in ('8', '23', '27', '30', '33', '53', '58')})
_r = rastgele(3, 60); P.update({'rast3_' + k: _r['r3_' + k] for k in ('4', '29', '34', '39')})   # sembol yerleştirmede kusur çıkaranlar


def ciz(ad, p):
    e = []; ek = lambda *a: e.extend(str(x) for x in a)
    L = lambda x1, y1, x2, y2, k: ek(0, 'LINE', 8, k, 10, round(x1, 4), 20, round(y1, 4), 11, round(x2, 4), 21, round(y2, 4))
    X = max(b[2] for b in p['bina']); Y = max(b[3] for b in p['bina']); nx, ny = round(X / H), round(Y / H)
    ic = lambda D, x, y: any(a[-4] < x < a[-2] and a[-3] < y < a[-1] for a in D)
    ac = [((x - w / 2, y - .15, x + w / 2, y + .15) if d == 'y' else (x - .15, y - w / 2, x + .15, y + w / 2)) for x, y, d, w, *_ in p['kapi'] + p['pen']]
    G = [[ic(p['bina'], (i + .5) * H, (j + .5) * H) and not ic(p['oda'], (i + .5) * H, (j + .5) * H) and not ic(ac, (i + .5) * H, (j + .5) * H) for j in range(ny)] for i in range(nx)]
    g = lambda i, j: 0 <= i < nx and 0 <= j < ny and G[i][j]
    for yat in (1, 0):   # duvar yüzleri: duvar ile boşluk arasındaki sınırlar, aynı doğrultudakiler birleşik
        for a in range((ny if yat else nx) + 1):
            b0 = None
            for b in range((nx if yat else ny) + 1):
                s = (g(b, a) != g(b, a - 1)) if yat else (g(a, b) != g(a - 1, b)); s = s and b < (nx if yat else ny)
                yon = (g(b, a) if yat else g(a, b)) if s else None
                if b0 is not None and (not s or yon != b0[1]):
                    L(b0[0] * H, a * H, b * H, a * H, 'DUVAR') if yat else L(a * H, b0[0] * H, a * H, b * H, 'DUVAR'); b0 = None
                if s and b0 is None: b0 = (b, yon)
    for x, y, d, w, m, s in p['kapi']:   # kanat ve yayı; kanat duvar yüzünden odaya açılır
        t = .1 if (min(x, y) < .15 or x > X - .15 or y > Y - .15 or (d == 'y' and not g(int((x - w / 2) / H) - 2, int((y + .09) / H)) is False and g(int((x - w / 2) / H) - 2, int((y + .09) / H)))) else .075
        if d == 'y': hx, hy = x + m * w / 2, y + s * t; ux, uy = hx, hy + s * w; a1 = math.degrees(math.atan2(s, 0)); a2 = 180 if m > 0 else 0
        else: hx, hy = x + s * t, y + m * w / 2; ux, uy = hx + s * w, hy; a1 = 0 if s > 0 else 180; a2 = -90 if m > 0 else 90
        L(hx, hy, ux, uy, 'KAPI'); a1 %= 360; a2 %= 360
        if (a2 - a1) % 360 > 180: a1, a2 = a2, a1
        ek(0, 'ARC', 8, 'KAPI', 10, round(hx, 4), 20, round(hy, 4), 40, w, 50, a1, 51, a2)
    for x, y, d, w in p['pen']:
        for o in (-.1, 0, .1): L(x - w / 2, y + o, x + w / 2, y + o, 'PENCERE') if d == 'y' else L(x + o, y - w / 2, x + o, y + w / 2, 'PENCERE')
    for x1, y1, x2, y2 in p.get('mer', []):
        L(x1, y1, x2, y1, 'MERDIVEN'); L(x1, y2, x2, y2, 'MERDIVEN')
        for i in range(int(round((x2 - x1) / .3)) + 1): L(x1 + i * .3, y1, x1 + i * .3, y2, 'MERDIVEN')
    yazi = lambda s, x, y, h, k: ek(0, 'TEXT', 8, k, 10, round(x, 3), 20, round(y, 3), 40, h, 1, s)
    for n, x1, y1, x2, y2 in p['oda']:
        if n: yazi(n, (x1 + x2) / 2 - len(n) * .07, (y1 + y2) / 2 - .5, .18, 'YAZI')
    for n, x1, y1, x2, y2 in p.get('daire', []):
        ek(0, 'LWPOLYLINE', 8, 'DAIRE', 90, 4, 70, 1); [ek(10, a, 20, b) for a, b in ((x1, y1), (x2, y1), (x2, y2), (x1, y2))]; yazi(n, (x1 + x2) / 2 - .5, y2 + .3, .3, 'DAIRE')
    kac = lambda s: s if s.isascii() else ''.join(c if ord(c) < 128 else '\\U+%04X' % ord(c) for c in s)
    return '\n'.join(['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1015', '9', '$INSUNITS', '70', '6', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES'] + [kac(s) for s in e] + ['0', 'ENDSEC', '0', 'EOF', ''])


def gercek(p):
    """Planın gerçeği: oda adları ve kapılar [oda↔oda, genişlik, açıldığı oda]; tanıma denemesi (gece/yon_dene.js tani) bununla karşılaştırır. Adsız parça bir önceki odanındır."""
    R = []
    for n, *r in p['oda']: R.append((n or R[-1][0], r))
    oda = lambda x, y: next((n for n, r in R if r[0] < x < r[2] and r[1] < y < r[3]), 'dış'); K = []
    for x, y, d, w, m, s in p['kapi']:
        a, b = (oda(x, y + .3), oda(x, y - .3)) if d == 'y' else (oda(x + .3, y), oda(x - .3, y)); K.append(['↔'.join(sorted((a, b))), w, a if s > 0 else b])
    return dict(oda=sorted({n for n, _ in R}), kapi=sorted(K))


if __name__ == '__main__':
    D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uydurma'); os.makedirs(D, exist_ok=True)
    for ad, p in P.items():
        open(os.path.join(D, ad + '.dxf'), 'w', encoding='ascii').write(ciz(ad, p)); print(ad)
    json.dump({ad: gercek(p) for ad, p in P.items() if 'daire' not in p}, open(os.path.join(D, 'beklenen.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
