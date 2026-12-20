const P=require('./parsel.js');let n=0;
const FC=a=>({type:'FeatureCollection',features:a.map(([id,text])=>({properties:{id,text}}))});
const f=async u=>{n++;const y=u.split('/api/')[1];const r=(s,b)=>({status:s,ok:s<300,text:async()=>typeof b==='string'?b:JSON.stringify(b)});
 if(y==='idariYapi/ilListe')return r(200,FC([[34,'İstanbul'],[63,'Kocaeli']]));
 if(y==='idariYapi/ilceListe/63')return r(200,FC([[6142,'Başiskele'],[628,'Izmit']]));
 if(y==='idariYapi/mahalleListe/628')return r(200,FC([[181214,'Ş.Kadiköy'],[1,'Yahya Kaptan']]));
 if(y==='parsel/181214/1890/3')return r(200,{type:'Feature',properties:{adaNo:'1890',parselNo:'3',alan:'2,831.00'},geometry:{type:'Polygon',coordinates:[[[29.94081,40.76664],[29.9412,40.76664],[29.9412,40.7663],[29.94081,40.7663],[29.94081,40.76664]]]}});
 if(y==='parsel/181214/9/9')return r(404,{Message:'Parsel Bulunamadı'});
 if(y==='parsel/181214/8/8')return r(403,'"Günlük sorgu limitini aştınız.,."');
 return r(500,'x');};
(async()=>{let ok=0,say=0;const t=(a,k,e)=>{say++;if(k)ok++;else console.log('HATA',a,e);};
 let d=await P.tkgmGetir(f,{il:'KOCAELİ',ilce:'İzmit',mahalle:'Ş.Kadıköy',ada:'1890',parsel:'3'});
 t('4 istek',n===4,n);t('halka 4 köşe',d.polys[0].halka.length===4);
 const k=P.kur(d,{});t('alan okundu',Math.abs(k.bilgi.tapuAlan-2831)<1e-9&&k.bilgi.ada==='1890'&&k.bilgi.dilim===30,k.bilgi);
 n=0;await P.tkgmGetir(f,{il:'Kocaeli',ilce:'Izmit',mahalle:'ş kadiköy',ada:'1890',parsel:'3'});t('ikinci sorgu: yalnız 1 istek (liste önbellekte)',n===1,n);
 for(const [a,kod] of [[{il:'Kocaeli',ilce:'Izmit',mahalle:'Ş.Kadiköy',ada:'9',parsel:'9'},'yok'],[{il:'Kocaeli',ilce:'Izmit',mahalle:'Ş.Kadiköy',ada:'8',parsel:'8'},'limit'],[{il:'Kocaeli',ilce:'Izmit',mahalle:'Yok Mah',ada:'1',parsel:'1'},'belirsiz'],[{il:'Kocaeli',ilce:'Izmit',mahalle:'Ş.Kadiköy',ada:'x',parsel:'1'},'eksik']]){try{await P.tkgmGetir(f,a);t('hata '+kod,false)}catch(e){t('hata '+kod,e.kod===kod,[e.kod,e.message])}}
 try{await P.tkgmGetir(async()=>{throw new Error('x')},{il:'Kocaeli',ilce:'Izmit',mahalle:'Ş.Kadiköy',ada:'5',parsel:'5'});t('ağ',false)}catch(e){t('ağ hatası',e.kod==='ag',e.kod)}
 console.log(ok+' geçti, '+(say-ok)+' hata');})();
