// sentetik regresyon projeleri
const fs=require('fs');
const hat=(a,adet,guc,sig)=>({aciklama:a,adet:adet==null?'':String(adet),guc:guc==null?'':String(guc),sigorta:sig==null?'':String(sig),egri:'',mesafe:'',faz:''});
const tip=(ad)=>({ad,durum:'Yeni',cins:'KONUT',kat:'',kolonMesafe:'',sayacTipi:'',sigorta:'',kesit:'',kablo:'',hatlar:[hat('Fırın'),hat('Bulaşık Makinesi'),hat('Çamaşır Makinesi'),hat('Priz',6),hat('Priz',6),hat('Priz',4,null,10),hat('Aydınlatma',8,800),hat('Aydınlatma',7,700)]});
const yaz=(ad,P)=>fs.writeFileSync(__dirname+'/projeler/'+ad+'.json',JSON.stringify(P,null,1));
// 1 örnek
let a=tip('NT-7'),b=tip('NT-8');a.kat='1. Kat';b.kat='2. Kat';
yaz('01_ornek',{id:'o1',ad:'Örnek - 2 daireli apartman',tur:'Yeni abonelik',bolge:'SEDAŞ',il:'Sakarya',ayar:{},aboneler:[a,b],ekYukler:[]});
// 2 büyük apartman: 8 kat x 4 daire, dükkan, asansör, hidrofor, şarj, genel aydınlatma
const K=['Zemin','1. Kat','2. Kat','3. Kat','4. Kat','5. Kat','6. Kat','7. Kat'];let L=[],no=1;
K.forEach(k=>{for(let d=0;d<4;d++){const x=tip('D-'+(no++));x.kat=k;if(d===3)x.hatlar.push(Object.assign(hat('Klima',1,2500),{egri:'C'}));L.push(x);}});
L.push({ad:'DÜKKAN-1',durum:'Yeni',cins:'TİCARETHANE',kat:'Zemin',hatlar:[hat('Priz',6),hat('Aydınlatma',9,900),Object.assign(hat('Klima',1,3500),{egri:'C'})]});
L.push({ad:'DÜKKAN-2',durum:'Yeni',cins:'TİCARETHANE',kat:'Zemin',hatlar:[hat('Priz',7),hat('Aydınlatma',6,600)]});
L.push({ad:'ASANSÖR',durum:'Yeni',cins:'ASANSÖR',kat:'',sayacTipi:'Trifaze',hatlar:[Object.assign(hat('Motor',1,7500),{egri:'C',faz:'RST'})]});
L.push({ad:'HİDROFOR',durum:'Yeni',cins:'MEKANİK-YIL BOYU',kat:'',hatlar:[Object.assign(hat('Hidrofor',1,4000),{egri:'C',faz:'RST'})]});
L.push({ad:'EV ŞARJ',durum:'Yeni',cins:'EV ŞARJ',kat:'',sayacTipi:'Trifaze',hatlar:[1,2,3,4].map(()=>Object.assign(hat('Şarj Ünitesi (EV)',1,7400),{egri:'C'}))});
L.push({ad:'GENEL AYD.',durum:'Yeni',cins:'M.OTO',kat:'',hatlar:[hat('Aydınlatma',9,900),hat('Aydınlatma',9,900),hat('Aydınlatma',6,600)]});
yaz('02_buyuk_apartman',{id:'o2',ad:'Büyük apartman',tur:'Yeni abonelik',bolge:'SEDAŞ',il:'Sakarya',ayar:{binaCinsi:'Konut',ik3:'',temelL:'20',temelW:'12'},yildirim:{L:'20',W:'12',H:'25'},aboneler:L,ekYukler:[],
 aydinlatma:[{mahal:'Dükkan',a:'6',b:'10',H:'3,2',h:'',E:'',tip:'LED panel 60x60 (40 W)',phi:'4000',W:'40',eta:'0,55',d:''},{mahal:'Merdiven',a:'2,5',b:'5',H:'3',h:'',E:'',tip:'LED downlight (18 W)',phi:'1700',W:'18',eta:'0,45',d:''}]});
// 3 villa: alt pano, hidrofor bağlı, zil
yaz('03_villa',{id:'o3',ad:'Villa',tur:'Yeni abonelik',ayar:{panoKat:'Zemin',panoYer:'Bahçe duvarı'},aboneler:[{ad:'D-1',kat:'Zemin',cins:'KONUT',durum:'Yeni',hatlar:[hat('Priz',6,1800,16),hat('Aydınlatma',8,800,10),hat('Fırın',1,2000,16),hat('Zil',1,100,6),Object.assign(hat('Hidrofor',1,1100),{egri:'C'})],altPanolar:[{ad:'D-1.1',mesafe:'4',kat:'',hatlar:[hat('Priz',5,1500,16),hat('Aydınlatma',6,600,10)]}]}],ekYukler:[]});
// 4 güç artışı + mevcut aboneler
const g1=tip('D-5');g1.kat='3. Kat';g1.durum='Güç artışı';g1.eskiGuc='9000';
yaz('04_guc_artisi',{id:'o4',ad:'Güç artışı',tur:'Güç artışı',ayar:{},aboneler:[g1],mevcutlar:[{ad:'D-1',kurulu:'10000',talep:'',cins:'KONUT',kat:'Zemin'},{ad:'D-2',kurulu:'12000',talep:'6000',cins:'KONUT',kat:'1. Kat'},{ad:'DÜKKAN',kurulu:'15000',cins:'TİCARETHANE',kat:'Zemin'}],ekYukler:[]});
console.log('ok');
