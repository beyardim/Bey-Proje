// Sürüm tutarlılığı: SURUM dosyası, OKU_BENI başlığı, son aşama notu, klasör adı, (varsa) derlenmiş HTML
const fs=require('fs'),path=require('path');let h=0;
const S=fs.readFileSync('SURUM','utf8').trim();
const bad=(m)=>{h++;console.log('HATA',m)};
if(!/^v\d+$/.test(S)) bad('SURUM biçimi: '+S);
if(!fs.readFileSync('OKU_BENI.txt','utf8').split('\n')[0].includes('BEY PROJE '+S+' ')) bad('OKU_BENI başlığı '+S+' değil');
const n=fs.readdirSync('docs/asamalar').filter(f=>/^v\d+_.*\.md$/.test(f)).map(f=>+f.slice(1).split('_')[0]).sort((a,b)=>a-b).pop();
if('v'+n!==S) bad('son aşama notu v'+n+' ama SURUM '+S);
const kl=path.basename(process.cwd()); if(/^BEY_PROJE_v\d+$/.test(kl)&&kl!=='BEY_PROJE_'+S) bad('klasör adı '+kl+' ≠ '+S);
if(fs.existsSync('tuelsan_proje.html')){const t=fs.readFileSync('tuelsan_proje.html','utf8'); if(!t.includes('name="bey-surum" content="'+S+'"')) bad('HTML meta sürümü '+S+' değil (build.py çalıştırın)');}
console.log('sürüm '+S+': '+h+' hata'); process.exit(h?1:0);
