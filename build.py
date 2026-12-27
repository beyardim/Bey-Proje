import base64, os
t=open('sablon.html').read()
SURUM=open('SURUM').read().strip()
t=t.replace('%%SURUM%%',SURUM)
t=t.replace('<main id="main"></main>','<main id="main"><div class="panel" style="margin-top:8px"><h3>Projeler yükleniyor</h3><p class="note" style="margin:0">Kayıtlı projeleriniz getiriliyor. Hiç projeniz yoksa örnek bir apartman projesi açılır; üstteki <b>+ Yeni</b> ile kendi projenizi başlatın.</p></div></main>')
t=t.replace('%%CALC%%',open('kurallar.js').read()+'\n'+open('il_ilce.js').read()+'\n'+open('calc.js').read()+'\n'+open('kayit.js').read()+'\n'+open('veri.js').read()+'\n'+open('depo.js').read()).replace('%%SEMA%%',open('sembol_veri.js').read()+'\n'+open('zayif_sembol.js').read()+'\n'+open('dxfyaz.js').read()+'\n'+open('parsel.js').read()+'\n'+open('agbhat.js').read()+'\n'+open('epys.js').read()+'\n'+open('sema.js').read()+'\n'+open('ges.js').read()+'\n'+open('form13.js').read()+'\n'+open('og.js').read()+'\n'+open('ogcizim.js').read()+'\n'+open('ogpafta.js').read()+'\n'+open('ogkesif.js').read()+'\n'+open('tesisek.js').read()+'\n'+open('tesis.js').read()+'\n'+open('tesispano.js').read()+'\n'+open('tesispafta.js').read()+'\n'+open('is.js').read()).replace('%%APP%%',''.join(open('app/'+f).read() for f in sorted(os.listdir('app')) if f.endswith('.js'))).replace('%%PLAN%%',open('plan.js').read()+'\n'+open('cizim_sembol.js').read()+'\n'+open('mimari_graf.js').read()+'\n'+open('kat.js').read()+'\n'+open('tesisat_duzen.js').read()+'\n'+open('tesisat_cad.js').read()+'\n'+open('tesisat_serbest.js').read()+'\n'+open('agb_cad.js').read())
t=t.replace('%%FONTREG%%',base64.b64encode(open('f_reg.ttf','rb').read()).decode()).replace('%%FONTBOLD%%',base64.b64encode(open('f_bold.ttf','rb').read()).decode())
import json, urllib.parse
bm='javascript:'+urllib.parse.quote(open('portal/doldur.min.js' if os.path.exists('portal/doldur.min.js') else '../portal/doldur.min.js').read().strip(), safe="!*'();:@&=+$,/?#[]-_.~")
t=t.replace('%%QRLIB%%',open('qrcode_lib.js',encoding='utf-8').read()).replace('%%RAPORSABLON%%',open('rapor_sablon.js',encoding='utf-8').read()).replace('%%RAPOR%%',open('rapor.js',encoding='utf-8').read().replace('%%FONTREG%%',base64.b64encode(open('f_reg.ttf','rb').read()).decode()).replace('%%FONTBOLD%%',base64.b64encode(open('f_bold.ttf','rb').read()).decode()).replace('%%FONTSERIF%%',base64.b64encode(open('f_serif.ttf','rb').read()).decode()).replace('%%FONTSERIFB%%',base64.b64encode(open('f_serifb.ttf','rb').read()).decode()))
t=t.replace('%%XLSX%%',open('vendor/xlsx.full.min.js',encoding='utf-8').read().replace('\ufffd','\\ufffd'))
t=t.replace('%%JSPDF%%',open('vendor/jspdf.umd.min.js',encoding='utf-8').read()).replace('%%AUTOTABLE%%',open('vendor/jspdf.plugin.autotable.min.js',encoding='utf-8').read())
t=t.replace('%%EVRAK%%',open('evrak.json').read()).replace('%%BOOKMARKLET%%',json.dumps(bm).replace('</','<\\/'))
open('tuelsan_proje.html','w').write(t)
open('index.html','w').write(t)   # v196: GitHub Pages için aynı dosya
print('ok',len(t))
