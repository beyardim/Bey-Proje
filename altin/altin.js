process.chdir(require('path').join(__dirname, '..'));   // v133: proje kökünde çalışır
const RD_=Date;global.Date=class extends RD_{constructor(...a){a.length?super(...a):super('2026-12-22T12:00:00Z')}};   // v200: kapaktaki tarih bugüne bağlı; karşılaştırma sabit günle yapılır
// Regresyon: hesap motoru ve çizim çıktılarının altın kopyası. node altin.js kaydet | karsilastir [klasor]
const fs=require('fs'),path=require('path');
const kok=process.env.KOK||path.join(__dirname,'..');
const C=require(kok+'/calc.js'),S=require(kok+'/sema.js');
if(!fs.existsSync(path.join(__dirname,'yerel')))console.log('ATLANDI gerçek projelerin altın çıktısı (altin/yerel yok: kullanıcı verisi, yalnız yerelde)');
const mod=process.argv[2]||'karsilastir', dizinler=[path.join(__dirname,'projeler')].concat(fs.existsSync(path.join(__dirname,'yerel'))?[path.join(__dirname,'yerel')]:[]);
const YOK=(process.env.YOKSAY||'').split(',').filter(Boolean);
const yuvarla=v=>JSON.parse(JSON.stringify(v,(k,x)=>k==='ust'||YOK.indexOf(k)>=0?undefined:typeof x==='number'?(isFinite(x)?Math.round(x*1e6)/1e6:String(x)):(typeof x==='function'?undefined:x)));
const fark=(a,b,yol)=>{ if(JSON.stringify(a)===JSON.stringify(b))return null; if(a&&b&&typeof a==='object'&&typeof b==='object'){const ks=new Set(Object.keys(a).concat(Object.keys(b)));for(const k of ks){const f=fark(a[k],b[k],yol+'.'+k);if(f)return f;} return null;} return yol+': '+String(JSON.stringify(a)).slice(0,140)+' ≠ '+String(JSON.stringify(b)).slice(0,140); };
let hata=0,say=0;
for(const d of dizinler) for(const f of fs.readdirSync(d).filter(x=>x.endsWith('.json')).sort()){
  const P=JSON.parse(fs.readFileSync(path.join(d,f)));const out={};
  const dene=(ad,fn)=>{try{out[ad]=yuvarla(fn());}catch(e){out[ad]='HATA: '+e.message;}};
  let R=null;dene('R',()=>R=C.hesapla(P));
  if(R){dene('zayif',()=>S.zayifHesap(P,R));dene('sema',()=>S.semaCiz(P,R));dene('hesap',()=>S.hesapCiz(P,R));dene('pafta',()=>S.paftaCiz(P,R,{}));
    if(/[Şş]antiye/.test(P.tur||''))dene('snt',()=>S.sntCiz(P,R,{}));if(/bağlantı/i.test(P.tur||'')||P.agb)dene('agb',()=>S.agbCiz(P,R,{}));}
  const hedef=path.join(d,'..','sonuc',path.basename(d)+'_'+f);
  if(mod==='kaydet'){fs.mkdirSync(path.dirname(hedef),{recursive:true});fs.writeFileSync(hedef,JSON.stringify(out));console.log('kaydedildi',f,Object.keys(out).map(k=>k+(typeof out[k]==='string'&&out[k].startsWith('HATA')?'(!)':'')).join(','));}
  else{ if(!fs.existsSync(hedef)){console.log('ALTIN YOK',f);hata++;continue;} const A=yuvarla(JSON.parse(fs.readFileSync(hedef)));
    for(const k of Object.keys(A)){say++;const fk=fark(A[k],out[k],k);if(fk){hata++;console.log('FARK',f,fk);}}
  }
}
if(mod!=='kaydet')console.log(hata?('ALTIN: '+hata+' fark'):('ALTIN: '+say+' çıktı birebir aynı'));
process.exitCode=hata?1:0;
