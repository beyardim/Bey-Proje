// v211: köşk tipleri (TEDAŞ-MLZ/2020-069 EK-1A) ve onaylı projedeki AutoCAD şekilleri
const O=require('./og.js'),PF=require('./ogpafta.js'),OC=require('./ogcizim.js');let ok=0,h=0;const d=(ad,k,e)=>{if(k)ok++;else{h++;console.log('HATA',ad,e===undefined?'':JSON.stringify(e));}};
d('tip boyları',O.KOSK['1A'][1]===5500&&O.KOSK['1B'][1]===6500&&O.KOSK['1C'][1]===7500);
d('şekillerde yazı yok',Object.values(OC).every(g=>g.every(e=>(e[0]==='P'||e[0]==='C')&&/^[hstk]$/.test(e[1])&&e.slice(2).every(Number.isFinite))));
const G=o=>({tip:'kosk',trafo:1000,koskTip:'1A',koskL:'5500',koskW:'2550',koskH:'3700',ogKablo:true,ogL:50,bagTip:'merkez',huc:['ya','ya','sg'],ck:[{ad:'A',kW:'100',L:'40'}],...o}),T=o=>{const g=G(o),R=O.hesapla(g);return{R,L:PF.takim(R,g)}},yz=p=>p.E.filter(e=>e.t==='T').map(e=>e.s),k=(L,s,a)=>L.kont.some(q=>q.sev===s&&q.ad===a);
let A=T({});d('1A: 3 hücre + 1000 kVA sığar',!A.L[3].sigmiyor,A.L[3].gerek);d('1A uyarısız',!A.L.kont.some(q=>/Köşk/.test(q.ad)),A.L.kont);
d('1B: 4 hücre sığar',!T({koskTip:'1B',koskL:'6500',huc:['ya','ya','ol','sg']}).L[3].sigmiyor);d('1C: 1600 kVA, 4 hücre sığar',!T({koskTip:'1C',koskL:'7500',trafo:1600,huc:['ya','ks','ol','kk']}).L[3].sigmiyor);
d('1A: 4 hücre sığmaz',T({huc:['ya','ks','ol','sg']}).L[3].sigmiyor);d('boy tipi aşarsa kritik',k(T({koskL:'6000'}).L,'KRİTİK','Köşk tipi'));d('yükseklik 3700 üstü kritik',k(T({koskH:'3900'}).L,'KRİTİK','Köşk yüksekliği'));
d('YG tek hatta tip yazar',yz(A.L[1]).some(s=>/TİP-1A \(5\.500x2\.550x3\.700/.test(s)));d('malzemede tip',A.R.primer.some(q=>q[0]==='15A'&&/Tip-1A/.test(q[2])));
for(const L of [5500,6500,7500,9000,11500])for(const b of ['ayri','birlesik']){const p=T({koskTip:'',koskL:String(L),topTip:b}).L[4],Y=yz(p);d('topraklama '+L+b,['H1','H2','H3','İşletme barası'.toLocaleLowerCase('tr')].every(s=>Y.includes(s))&&p.E.length>700);}
const a=T({sokak:true}).L[2],b0=T({}).L[2];d('sokak aydınlatma isteğe bağlı',yz(a).includes('sokak')&&!yz(b0).includes('sokak'));d('AG çizimi iki tipte de',yz(PF.takim(O.hesapla({tip:'direk',trafo:250}),{})[2]).includes('aydınlatma 40 W'));
d('tüm öğeler sayı',[A.L,PF.takim(O.hesapla({tip:'direk',trafo:100}),{})].every(L=>L.every(p=>p.E.every(e=>['x','x1','x2','y','y1','y2','r'].every(q=>e[q]==null||isFinite(e[q]))))));
console.log(ok+' geçti, '+h+' kaldı');process.exit(h?1:0);
