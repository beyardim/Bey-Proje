// v212: Orta Gerilim kayıtları yedeğe girer, geri yüklemede üzerine yazılmaz (sayfanın kendi kodu Node'da)
const fs=require('fs'),t=fs.readFileSync('app/85_og.js','utf8'),bas=t.indexOf('  var OGS ='),son=t.indexOf('  function ogG()');let ok=0,h=0;const d=(a,k,e)=>{if(k)ok++;else{h++;console.log('HATA',a,JSON.stringify(e));}};
const kur=(k)=>{let depo=k?JSON.stringify(k):null;const f=new Function('localStorage','toast','yedekUyari','ozetAl','$','ogCiz',t.slice(bas,son)+';return {ogYedek,ogYedekten,ogYedekZaman,db:()=>OGS.db.k};');return f({getItem:()=>depo,setItem:(a,v)=>{depo=v}},()=>{},()=>{},s=>s.length+':'+s.slice(0,40),()=>null,()=>{});};
const K={oga:{ad:'Bir',talepKW:'80'},ogb:{ad:'İki',huc:['ya','sg']},ogc:{ad:''}},A=kur({k:K,son:'oga'}),Y=JSON.parse(JSON.stringify(A.ogYedek()));
d('boş kayıt yedeğe girmez',Object.keys(Y).join()==='oga,ogb',Y);d('aynısı eklenmez',A.ogYedekten(Y).n===0);d('zaman var',A.ogYedekZaman()>0);
const B=kur(null);d('boş tarayıcıya 2 kayıt',B.ogYedekten(Y).n===2&&Object.keys(B.db()).length===2,B.db());
const C=kur({k:{oga:{ad:'Bir',talepKW:'90'}},son:'oga'});C.ogYedekten(Y);d('üzerine yazmaz',C.db().oga.talepKW==='90'&&Object.values(C.db()).some(g=>g.ad==='Bir (yedekten)'&&g.talepKW==='80'),C.db());d('ikinci kez çoğalmaz',C.ogYedekten(Y).n===0&&Object.keys(C.db()).length===3);
d('bozuk atlanır',kur(null).ogYedekten({oga:{ad:'x'},zz:{ad:'y'},ogq:null}).bozuk===2);d('eski yedek',kur(null).ogYedekten(undefined).n===0);
const u=fs.readFileSync('app/90_arayuz.js','utf8');d('toplu yedek OG alır',/og: og, ogOzet: ogOz/.test(u)&&/ogYedekten\(j\.og/.test(u));
console.log(ok+' geçti, '+h+' kaldı');process.exit(h?1:0);
