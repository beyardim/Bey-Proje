const P=require('./parsel.js');let ok=0,say=0;const t=(a,k,e)=>{say++;if(k)ok++;else console.log('HATA',a,e===undefined?'':JSON.stringify(e));};
// parsel 30×50 m, ITRF96 30° dilim; px: 0,05 m/px
const E0=545000,N0=4512000,o=0.05,px=(E,N)=>[(E-E0)/o,-(N-N0)/o];
const Z={olcek:o,tm:{dilim:30,E0:E0,N0:N0,olcek:o},parsel:[px(545000,4512000),px(545030,4512000),px(545030,4511950),px(545000,4511950)],direk:px(544980,4511975),kofre:px(545001,4511975),kablo:[],direkler:[px(544990,4511975)]};
const s=P.saha(Z,{ada:'1890',parsel:'3',baglanti:'TR1093'});
t('üretildi, 4+1+1+1 nokta',s&&s.nokta===7,s&&s.nokta);
const g=JSON.parse(s.geojson),pt=g.features.filter(f=>f.geometry.type==='Point'),k1=pt.find(f=>f.properties.ad==='K1');
const tm=P.ileri(k1.geometry.coordinates[0],k1.geometry.coordinates[1],30);
t('GeoJSON: K1 geri dönüşüm TM ile 1 mm içinde aynı',Math.hypot(tm[0]-545000,tm[1]-4512000)<0.001,tm);
t('GeoJSON: parsel çokgeni kapalı, hat çizgisi var',g.features[0].geometry.coordinates[0].length===5&&g.features.some(f=>f.geometry.type==='LineString'));
t('KML: Türkçe karakterler ve koordinatlar',/<kml/.test(s.kml)&&/AG bağlantı hattı/.test(s.kml)&&/1890 ada 3 parsel/.test(s.kml)&&/TR1093/.test(s.kml));
t('CSV: BOM, ; ayraç, ondalık virgül, 7 satır + başlık',s.csv.charCodeAt(0)===0xFEFF&&s.csv.split('\r\n').filter(Boolean).length===8&&/545000,000/.test(s.csv),s.csv.split('\r\n').slice(0,3));
t('enlem/boylam Kocaeli çevresinde',pt[0].geometry.coordinates[0]>29&&pt[0].geometry.coordinates[0]<31&&pt[0].geometry.coordinates[1]>40&&pt[0].geometry.coordinates[1]<41,pt[0].geometry.coordinates);
t('gerçek koordinat yoksa null',P.saha(Object.assign({},Z,{tm:null}),{})===null&&P.saha(Object.assign({},Z,{olcek:0.1}),{})===null);
console.log(ok+' geçti, '+(say-ok)+' hata');
