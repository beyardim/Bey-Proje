"""v204: kullanıcının ekran görüntüsündeki (23.12.2026) müstakil ev katının yaklaşık yerleşimi (cm). Oda adı ve anahtar yok, merdiven ve kapı kanatları var."""
import ezdxf, sys
S=0.77; X=lambda x:(x-330)*S; Y=lambda y:(1320-y)*S
def ciz(yol, adlar=False, PY=775, KK='KAPI'):
    d=ezdxf.new('R2010'); d.header['$INSUNITS']=5; m=d.modelspace()
    for b in ['PRIZ','ETANJ_PRIZ','LAMBA','AVIZE','ETANJ_ARMATUR','ANAHTAR','PANO','FIRIN','BULASIK','OCAK','ZIL','ZIL_BUTONU']:
        q=d.blocks.new(b); q.add_circle((0,0),8); q.add_line((0,8),(0,16))
    L=lambda x1,y1,x2,y2,k='DUVAR': m.add_line((X(x1),Y(y1)),(X(x2),Y(y2)),{'layer':k})
    def kutu(x1,y1,x2,y2,k='DUVAR'): L(x1,y1,x2,y1,k);L(x2,y1,x2,y2,k);L(x2,y2,x1,y2,k);L(x1,y2,x1,y1,k)
    for q in [(327,72,455,103),(645,72,1055,103),(1243,72,1377,103),(327,103,358,245),(327,435,358,668),(327,860,358,987),(327,1177,358,1280),(327,1280,1377,1311),
              (1343,103,1377,245),(1343,435,1377,610),(1343,686,1377,793),(1343,917,1377,1280),
              (358,575,830,593),(830,575,847,805),(847,700,865,717),(980,700,1010,717),(1010,547,1027,773),(1027,575,1343,593),(1027,755,1046,773),(1158,755,1343,773),
              (358,935,873,950),(830,917,847,935),(966,935,1010,950),(1010,935,1027,1280)]: kutu(*q)
    for q in [(455,72,645,103),(1055,72,1243,103),(327,245,358,435),(1343,245,1377,435),(327,668,358,860),(327,987,358,1177),(1343,610,1377,686)]:
        kutu(*q,'PENCERE'); L(q[0],(q[1]+q[3])/2,q[2],(q[1]+q[3])/2,'PENCERE') if q[2]-q[0]>q[3]-q[1] else L((q[0]+q[2])/2,q[1],(q[0]+q[2])/2,q[3],'PENCERE')
    def kapi(hx,hy,ux,uy,r,a1,a2): L(hx,hy,ux,uy,KK); m.add_arc((X(hx),Y(hy)),r*S,a1,a2,{'layer':'KAPI'})
    kapi(865,707,865,592,115,0,90); kapi(1046,764,1046,652,112,0,90); kapi(838,917,726,917,112,90,180); kapi(966,942,966,1035,93,180,270); kapi(1350,793,1226,793,124,180,270)
    kutu(53,75,327,945,'BALKON'); kutu(1377,712,1620,997,'BALKON')
    for y in range(970,1140,34): L(1027,y,1165,y,'MERDIVEN'); L(1205,y,1343,y,'MERDIVEN')
    kutu(1165,940,1205,1140,'MERDIVEN')
    for x,y in [(1027,1170),(1027,1250),(1090,1280),(1280,1280),(1343,1250),(1343,1170)]: L(1185,1140,x,y,'MERDIVEN')
    def k(b,*p):
        for x,y in p: m.add_blockref(b,(X(x),Y(y)),{'layer':'ELK'})
    if adlar:
        for s,x,y in [('SALON',700,250),('YATAK ODASI',420,850),('MUTFAK',500,1080),('HOL',880,850),('ANTRE',1120,900),('BANYO',1200,650),('BALKON',100,700)]: m.add_text(s,height=14,dxfattribs={'layer':'YAZI','insert':(X(x),Y(y))})
    k('PANO',(1267,PY)); k('PRIZ',(360,172),(360,477),(494,574),(840,104),(495,594),(737,594),(483,951),(755,951),(428,1279),(545,1279),(815,1279))
    k('ETANJ_PRIZ',(1125,594)); k('OCAK',(495,1279)); k('BULASIK',(678,1279)); k('FIRIN',(901,1279))
    k('AVIZE',(637,312),(1036,305)); k('LAMBA',(588,775),(1005,862),(1193,862),(648,1105)); k('ETANJ_ARMATUR',(192,528)); k('ANAHTAR',(1213,PY))
    m.add_text('N-2x20W',height=10,dxfattribs={'layer':'YAZI','insert':(X(610),Y(355))}); k('ZIL_BUTONU',(-250,40)); k('ZIL',(1300,775))
    d.saveas(yol)
if __name__=='__main__':
    ciz('altin/dxf/villa.dxf'); ciz('altin/dxf/villa_adli.dxf',True); ciz('altin/dxf/villa_kanat.dxf',False,800,'DUVAR')
