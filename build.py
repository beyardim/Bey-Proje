import base64, os
t=open('sablon.html').read().replace('%%CALC%%','%%CALC%%\n'+open('odasayim.js').read()+'\n'+open('toprakplan.js').read())
SURUM=open('SURUM').read().strip()
t=t.replace('%%SURUM%%',SURUM)
t=t.replace('<main id="main"></main>','<main id="main"><div class="panel" style="margin-top:8px"><h3>Projeler yükleniyor</h3><p class="note" style="margin:0">Kayıtlı projeleriniz getiriliyor. Hiç projeniz yoksa örnek bir apartman projesi açılır; üstteki <b>+ Yeni</b> ile kendi projenizi başlatın.</p></div></main>')
t=t.replace('%%CALC%%',open('kurallar.js').read()+'\n'+open('il_ilce.js').read()+'\n'+open('calc.js').read()+'\n'+open('kayit.js').read()+'\n'+open('veri.js').read()+'\n'+open('depo.js').read()).replace('%%SEMA%%',open('sembol_veri.js').read()+'\n'+open('zayif_sembol.js').read()+'\n'+open('dxfyaz.js').read()+'\n'+open('parsel.js').read()+'\n'+open('agbhat.js').read()+'\n'+open('epys.js').read()+'\n'+open('sema.js').read()+'\n'+open('ges.js').read()+'\n'+open('form13.js').read()+'\n'+open('og.js').read()+'\n'+open('ogcizim.js').read()+'\n'+open('ogpafta.js').read()+'\n'+open('ogkesif.js').read()+'\n'+open('tesisek.js').read()+'\n'+open('tesis.js').read()+'\n'+open('tesispano.js').read()+'\n'+open('tesispafta.js').read()+'\n'+open('is.js').read()+'\n'+open('komp.js').read()+'\n'+open('isik.js').read()+'\n'+open('yangin.js').read()+'\n'+open('simetri.js').read()+'\n'+open('linyele.js').read()+'\n'+open('linyeduzen.js').read()+'\n'+open('tasikopya.js').read()+'\n'+open('odaeksik.js').read()+'\n'+open('onkontrol.js').read()+'\n'+open('dairekur.js').read()+'\n'+open('yonkur.js').read()+'\n'+open('planfark.js').read()+'\n'+open('tefris.js').read()+'\n'+open('panokapak.js').read()+'\n'+open('pdfplan.js').read()).replace('%%APP%%',''.join(open('app/'+f).read() for f in sorted(os.listdir('app')) if f.endswith('.js'))).replace('%%PLAN%%',open('plan.js').read()+'\n'+open('cizim_sembol.js').read()+'\n'+open('mimari_graf.js').read()+'\n'+open('kat.js').read()+'\n'+open('tesisat_duzen.js').read()+'\n'+open('tesisat_cad.js').read()+'\n'+open('tesisat_serbest.js').read()+'\n'+open('agb_cad.js').read())
t=t.replace('%%FONTREG%%',base64.b64encode(open('f_reg.ttf','rb').read()).decode()).replace('%%FONTBOLD%%',base64.b64encode(open('f_bold.ttf','rb').read()).decode())
import json, urllib.parse
bm='javascript:'+urllib.parse.quote(open('portal/doldur.min.js' if os.path.exists('portal/doldur.min.js') else '../portal/doldur.min.js').read().strip(), safe="!*'();:@&=+$,/?#[]-_.~")
t=t.replace('%%QRLIB%%',open('qrcode_lib.js',encoding='utf-8').read()).replace('%%RAPORSABLON%%',open('rapor_sablon.js',encoding='utf-8').read()).replace('%%RAPOR%%',open('rapor.js',encoding='utf-8').read().replace('%%FONTREG%%',base64.b64encode(open('f_reg.ttf','rb').read()).decode()).replace('%%FONTBOLD%%',base64.b64encode(open('f_bold.ttf','rb').read()).decode()).replace('%%FONTSERIF%%',base64.b64encode(open('f_serif.ttf','rb').read()).decode()).replace('%%FONTSERIFB%%',base64.b64encode(open('f_serifb.ttf','rb').read()).decode()))
t=t.replace('%%XLSX%%',open('vendor/xlsx.full.min.js',encoding='utf-8').read().replace('\ufffd','\\ufffd'))
t=t.replace('%%JSPDF%%',open('vendor/jspdf.umd.min.js',encoding='utf-8').read()).replace('%%AUTOTABLE%%',open('vendor/jspdf.plugin.autotable.min.js',encoding='utf-8').read())
t=t.replace('%%EVRAK%%',open('evrak.json').read()).replace('%%BOOKMARKLET%%',json.dumps(bm).replace('</','<\\/'))
# v226: paratoner sayfası tek dosyaya gömülür (kendi çerçevesinde açılır); DXF kitaplığı ve pafta üreticisi klasik betiğe çevrilir
import re
def modul(yol, ad, donus): s=open(yol,encoding='utf-8').read(); s=re.sub(r'^export function ','function ',s,flags=re.M); s=re.sub(r'^export \{.*?\};?\s*$','',s,flags=re.M|re.S); assert not re.search(r'^export ',s,re.M); return 'window.%s=(function(){var c;return function(){return c||(c=(function(){%s\nreturn %s})())}})();'%(ad,s,donus)
lib=open('paratoner/lib/dxf.mjs',encoding='utf-8').read(); adlar=re.search(r'export \{(.*?)\}',lib,re.S).group(1)
prt=open('paratoner/paratoner.html',encoding='utf-8').read().replace('<!--BEY_FONT-->',''.join(re.findall(r'<link[^>]+fonts\.g[^>]+>',open('sablon.html').read())))
kod=modul('paratoner/lib/dxf.mjs','BEY_DXF','{'+adlar+'}')+modul('paratoner/paratoner-dxf.js','BEY_PAFTA','paratonerDxf')
prt=prt.replace('</head>','<script>'+kod.replace('</script','<\\/script')+'</script></head>',1)
t=t.replace('%%PARATONER%%',base64.b64encode(prt.encode()).decode())
t=t.replace('%%PDFOKU%%',base64.b64encode(open('pdf/pdfjs.min.js.gz','rb').read()).decode())   # v245: yalnız PDF seçilince açılır
t=t.replace('%%DWGOKU%%',base64.b64encode(open('dwg/acad-ts.min.js','rb').read()).decode())   # v229: yalnız DWG seçilince çözülür
open('tuelsan_proje.html','w').write(t)
open('index.html','w').write(t)   # v196: GitHub Pages için aynı dosya
print('ok',len(t))
