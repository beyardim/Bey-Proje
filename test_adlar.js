process.chdir(__dirname);   // v133: testler hangi klasörden başlatılırsa başlatılsın kendi klasöründe çalışır
// app/*.js tek IIFE içinde birleşiyor: üst düzeyde iki kez tanımlanan ad (function ya da var) birbirini ezer.
const fs=require('fs'),path=require('path');const d=process.argv[2]||path.join(__dirname,'app');const say={};
for(const f of fs.readdirSync(d).sort()){const s=fs.readFileSync(path.join(d,f),'utf8');
 for(const m of s.matchAll(/^  function ([A-Za-z_$][\w$]*)/gm))(say[m[1]]=say[m[1]]||[]).push(f+' fn');
 for(const m of s.matchAll(/^  var ([^\n]*)/gm)){let dz=0,bas=true,ad='';const ekle=()=>{const a=ad.trim().match(/^([A-Za-z_$][\w$]*)/);if(a)(say[a[1]]=say[a[1]]||[]).push(f+' var');ad='';};
  for(const ch of m[1]){if(ch===';'&&dz===0)break;if('([{'.includes(ch))dz++;else if(')]}'.includes(ch))dz--;else if(ch===','&&dz===0){ekle();bas=true;continue;}if(bas){if(ch==='='){bas=false;}else ad+=ch;}}ekle();}}
const c=Object.entries(say).filter(([k,v])=>v.length>1);console.log(c.length?c:'çakışma yok');process.exitCode=c.length?1:0;
