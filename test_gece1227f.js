process.chdir(__dirname);
// Gece 2026-12-27 (fikir): AutoCAD'de aynı yere iki kez konmuş sembol yüklemede bildirilir; istenirse bir kez alınır, varsayılan kapalı
const fs=require('fs'),os=require('os'),path=require('path'),CS=require('./cizim_sembol.js'),P=require('./plan.js'),K=require('./kat.js');
let h=0;const ok=(a,b,c)=>{if(!a)h++;console.log((a?'  ✓ ':'  ✗ ')+b+(c!==undefined?' → '+JSON.stringify(c).slice(0,300):''));};
// örnek çizime kopya ekle: PRIZ ×2 (biri D-1'de iki kopya), LAMBA ×1, ayrıca aynı noktada 180° dönük PRIZ (sırt sırta, kopya değil)
const ham=fs.readFileSync('altin/dxf/v199_iki_daire.dxf','latin1'),nl=/\r\n/.test(ham)?'\r\n':'\n',T=ham.split(/\r?\n/),e0=T.indexOf('ENTITIES');
const S=[];for(let i=e0;i<T.length;i+=1)if(T[i].trim()==='0'&&T[i+1]==='INSERT'){let j=i+2;while(T[j].trim()!=='0')j+=2;S.push({a:i,b:j,t:T.slice(i,j)});}
const ad=s=>{for(let i=2;i<s.t.length;i+=2)if(s.t[i].trim()==='2')return s.t[i+1];},pr=S.filter(s=>ad(s)==='PRIZ'),lm=S.filter(s=>ad(s)==='LAMBA');
const ek=[].concat(pr[0].t,pr[0].t,pr[1].t,lm[0].t,pr[2].t,[' 50','180.0']),D=T.slice();D.splice(S[S.length-1].b,0,...ek);
const dosya=path.join(os.tmpdir(),'gece_kopya_'+process.pid+'.dxf');fs.writeFileSync(dosya,D.join(nl),'latin1');
const coz=(b,tekle)=>{const g=P.oku(b,{geometri:true}),ta=CS.tara(g,{}),M=K.mimariHazirla(CS.ayikla(g,ta.esle,ta.daireKatman));return CS.coz(g,{esle:ta.esle,mod:'sinir',daireKatman:ta.daireKatman,f:M.f,yaricap:1,etiket:false,adlar:[],tekle});};
const t0=coz(fs.readFileSync('altin/dxf/v199_iki_daire.dxf')),a=coz(fs.readFileSync(dosya)),b=coz(fs.readFileSync(dosya),true),n=r=>r.gruplar.map(x=>x.sayim);
ok(t0.kopya===0&&t0.gruplar.every(x=>!Object.keys(x.kopya).length),'temiz çizimde uyarı yok',t0.kopya);
ok(a.kopya===4,'dört kopya bulundu; sırt sırta duran priz kopya sayılmadı',a.gruplar.map(x=>x.kopya));
ok(a.gruplar[0].sayim.priz===t0.gruplar[0].sayim.priz+4&&a.gruplar[0].sayim.lamba===t0.gruplar[0].sayim.lamba+1,'seçenek kapalıyken sayım eskisi gibi (hiçbir şey silinmez)',n(a));
ok(b.gruplar[0].sayim.priz===t0.gruplar[0].sayim.priz+1&&b.gruplar[0].sayim.lamba===t0.gruplar[0].sayim.lamba&&b.gruplar[0].kopya.priz===3,'seçenek açıkken her sembol bir kez, yalnız sırt sırta priz kalır',n(b));
ok(JSON.stringify(n(coz(fs.readFileSync('altin/dxf/v199_iki_daire.dxf'),true)))===JSON.stringify(n(t0)),'temiz çizimde seçenek bir şey değiştirmez');
(async()=>{let c;try{c=require('playwright').chromium;}catch(e){console.log('TARAYICI YOK: ekran denemesi yapılmadı');fs.unlinkSync(dosya);process.exit(1);}
  const w=await c.launch(),p=await w.newPage({viewport:{width:1280,height:1000}}),er=[];p.on('pageerror',e=>er.push(e.message));
  await p.goto('file://'+__dirname+'/t.html');await p.waitForTimeout(1200);await p.$eval('#tabs [data-tab=tplan]',e=>e.click());await p.waitForTimeout(500);
  const oz=()=>p.$eval('#tpYeniOzet',e=>e.innerText);
  await p.setInputFiles('#tpDosya',__dirname+'/altin/dxf/v199_iki_daire.dxf');await p.waitForTimeout(1200);ok(!/üst üste/i.test(await oz()),'ekran: temiz çizimde yazı ve seçenek yok');
  if(process.env.BEY_SHOT)await (await p.$('#tpYeniOzet')).screenshot({path:process.env.BEY_SHOT+'_temiz.png'});
  await p.click('[data-act=tpYeniIptal]');await p.waitForTimeout(300);await p.setInputFiles('#tpDosya',dosya);await p.waitForTimeout(1200);let o=await oz();
  ok(/üst üste: 3 [^\n]*priz[^\n]*1 tavan armatürü/i.test(o)&&/ikisi de sayılıyor/.test(o),'ekran: kopyalar bildirildi',o);
  ok(!(await p.isChecked('[data-ts=tekle]')),'seçenek kapalı gelir');if(process.env.BEY_SHOT)await (await p.$('#tpYeniOzet')).screenshot({path:process.env.BEY_SHOT+'_uyari.png'});
  await p.check('[data-ts=tekle]');await p.waitForTimeout(400);o=await oz();ok(/bir kez alınıyor/.test(o)&&await p.isChecked('[data-ts=tekle]'),'seçilince bir kez alınır');if(process.env.BEY_SHOT)await (await p.$('#tpYeniOzet')).screenshot({path:process.env.BEY_SHOT+'_secili.png'});
  await p.setViewportSize({width:390,height:850});await p.waitForTimeout(400);ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'telefonda yatay kaydırma yok');await p.setViewportSize({width:1280,height:1000});
  await p.click('[data-act=tpYeniEkle]');await p.waitForTimeout(3500);const s=(await p.evaluate(()=>window.__tpSemboller())).filter(q=>['priz','firin','bulasik','camasir'].includes(q.t)).length;ok(s===13,'plana 12 priz + sırt sırta 1 priz girdi',s);
  ok(!er.length,'sayfa hatası yok',er);await w.close();fs.unlinkSync(dosya);console.log(h+' hata');process.exit(h?1:0);})();
