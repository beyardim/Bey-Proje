// v210: TEDAŞ gözüyle denetim bulguları (kablo koşulu, seçicilik, Form-8, lejant, plan-hesap uyumu)
const O=require('./og.js'),PF=require('./ogpafta.js');let ok=0,h=0;const d=(ad,k,e)=>{if(k)ok++;else{h++;console.log('HATA',ad,e===undefined?'':JSON.stringify(e));}};
const B={tip:'kosk',talepKW:'820',cos:'0,92',Un:34.5,tmS:'100',tmUk:'11,85',hat1:'Hawk (477 MCM)',hat1L:'5',rho:'50',ogKablo:true,ogL:'55',ogKes:'150',huc:['ya','ks','ol','sg'],bagTip:'merkez',
 ck:[['Pres',210,95],['Kaynak',200,105],['CNC',180,100],['Kompresör',120,92],['İdari',110,110]].map(q=>({ad:q[0],kW:String(q[1]),L:String(q[2])})),vaz:{parsel:[[0,0],[160,0],[160,110],[0,110]],bag:[-12,118],kog:[[8,118]],tr:[14,96],yapi:[90,55],isl:[44,104]}};
const say=(R,k)=>R.primer.filter(q=>q[0]===k).reduce((a,q)=>a+q[3],0),kont=(L,s,ad)=>L.some(q=>q.sev===s&&q.ad===ad);
let R=O.hesapla(B),L=PF.takim(R,B),C=L[2].cikis;
C.c.filter(Boolean).forEach(c=>{d('1,6 In ≤ 1,45 Iz '+c.ad,1.6*c.bus<=1.45*c.iz+1e-6,[c.bus,c.iz]);d('In ≤ gG '+c.ad,c.I<=c.bus);});
d('gruplama katsayısı 6 ve üstü kablo',C.kat===0.55&&C.n>6&&C.kanal===2,[C.kat,C.n]);
let H=PF.takim(R,{...B}),Rh=O.hesapla({...B,cikDos:'hava'}),Ch=PF.takim(Rh,{...B,cikDos:'hava'})[2].cikis;d('havada katsayı yok',!Ch.kat&&Ch.c.filter(Boolean).reduce((a,c)=>a+c.adet,0)<=C.n);
d('kanalda en çok 6 kablo',L[5].E.filter(e=>e.t==='T'&&/AG kabloları \(6 adet\)/.test(e.s||e.v||JSON.stringify(e))).length>=1);
d('DM beslemesi: 2A yok, 2B 6, 6B yok',!say(R,'2A')&&say(R,'2B')===6&&!say(R,'6B'));
let R2=O.hesapla({...B,bagTip:'hat'});d('hat beslemesi: 2A 3, 2B 3, 6B 3',say(R2,'2A')===3&&say(R2,'2B')===3&&say(R2,'6B')===3);
let D={tip:'direk',talepKW:'205',ogKablo:true,ogL:'60',ogKes:'95',ogMalz:'Cu'},R3=O.hesapla(D);d('kablolu direk: 2A 6',say(R3,'2A')===6);
d('uyum: yük toplamı tutarlı',!R.kont.some(q=>q.ad==='Yük uyumu'));d('uyum: fark varsa uyarı',kont(O.hesapla({...B,talepKW:'700'}).kont,'UYARI','Yük uyumu'));
d('pano dayanımı uyarısı',kont(R.kont,'UYARI','AG pano dayanımı'));
d('uyum: temiz proje',L.kont.length===0,L.kont);
const k=(o)=>PF.takim(O.hesapla({...B,...o}),{...B,...o}).kont;d('kısa OG kablosu uyarısı',kont(k({ogL:'20'}),'UYARI','Plan – hesap uyumu'));d('işletme topraklaması 20 m kritik',kont(k({vaz:{...B.vaz,isl:[24,96]}}),'KRİTİK','İşletme topraklaması yeri'));d('parsel dışı uyarı',kont(k({vaz:{...B.vaz,isl:[-30,90]}}),'UYARI','Parsel sınırı'));d('parselsiz uyarı',kont(k({vaz:null}),'UYARI','Vaziyet planı'));
// seçicilik: elle hesap
const Iy=R.ik2*1000*400/34500,I1=1000/(Math.sqrt(3)*34.5);d('röle 50 üstte',R.role.II>=1.3*Iy-1&&R.role.II>=12*I1-1&&R.role.II<1.3*Iy+20,[Iy,R.role]);d('röle 51',R.role.I>=1.2*I1&&R.role.I<1.2*I1+1);
const t51=0.14*R.role.tms/(Math.pow(Iy/R.role.I,0.02)-1);d('röle 51 AG arızasında 0,4 s',Math.abs(t51-0.4)<0.01,t51);
d('Form-8 bölümü',R.f8&&R.f8.u>0&&R.f8.u<0.2&&R.bolum.some(b=>/Form-8/.test(b.ad)),R.f8);
d('kademe toplamı yeter',R.kademe.top>=R.qc-R.sabit,R.kademe);
L.concat(PF.takim(R3,D)).forEach(p=>d('işaret listesi '+p.kisa,p.E.some(e=>e.t==='T'&&JSON.stringify(e).includes('İŞARETLER'))));
d('potansiyel düzenleme halkası',PF.takim(O.hesapla({tip:'direk',talepKW:'78',rho:'60',topCizim:'hesap',cubukL:'2'}),{})[4].E.some(e=>e.t==='T'&&/potansiyel düzenleme halkası/.test(JSON.stringify(e))));
d('işletme topraklaması kesiti listede ve paftada aynı',R.malzeme.some(m=>/İşletme topraklaması kablosu/.test(m[0])&&/1x185/.test(m[1]))&&L[4].E.some(e=>/1x185 mm² NYY/.test(JSON.stringify(e))));
console.log(ok+' geçti, '+h+' kaldı');process.exit(h?1:0);
