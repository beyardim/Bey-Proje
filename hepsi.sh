#!/bin/bash
# Tüm testler: derleme, hesap motoru, veri göçü, altın çıktı, taşma ve tarayıcı akışları. Kullanım: bash hepsi.sh [hizli]
cd "$(dirname "$0")"
[ -z "$LANG$LC_ALL" ] && export LANG=C.UTF-8 LC_ALL=C.UTF-8   # v134: ASCII dışı yolda Chromium dosya yükleyebilsin
K=0; G=0; F=()
kos(){ local ad=$1; shift; if out=$("$@" 2>&1); then G=$((G+1)); echo "  ✓ $ad"; else K=$((K+1)); F+=("$ad"); echo "  ✗ $ad"; echo "$out" | tail -5 | sed 's/^/      /'; fi; }
tarayici(){ local f=$1; local out; out=$(timeout 170 node "$f" 2>&1); local rc=$?; local s=$(echo "$out" | tail -1); if [ $rc = 0 ] && echo "$s" | grep -q '^\(hata \)\?\[\]$'; then G=$((G+1)); echo "  ✓ $f"; else K=$((K+1)); F+=("$f"); echo "  ✗ $f"; echo "$out" | grep -v "^\s*'\|\[2m" | tail -6 | sed 's/^/      /'; fi; }
echo "Derleme"; kos build python3 build.py
cp tuelsan_proje.html t_gercek.html; sed 's/var ornekGizli = true;/var ornekGizli = false;/' tuelsan_proje.html > t.html
echo "Saf JS"
kos test_dogrulama bash -c 'node test_dogrulama.js | tail -1 | grep -q " 0 hata"'
kos test_veri bash -c 'node test_veri.js | tail -1 | grep -q " 0 hata"'
[ -f test_kural.js ] && kos test_kural bash -c 'node test_kural.js | tail -1 | grep -q " 0 hata"'
[ -f test_mimari.js ] && kos test_mimari bash -c 'node test_mimari.js | tail -1 | grep -q " 0 hata"'
[ -f test_guzergah.js ] && kos test_guzergah bash -c 'node test_guzergah.js | tail -1 | grep -q " 0 hata"'
[ -f test_aydinlatma.js ] && kos test_aydinlatma bash -c 'node test_aydinlatma.js | tail -1 | grep -q " 0 hata"'
[ -f test_zayif.js ] && kos test_zayif bash -c 'node test_zayif.js | tail -1 | grep -q " 0 hata"'
[ -f test_depo.js ] && kos test_depo bash -c 'node test_depo.js | tail -1 | grep -q " 0 hata"'
[ -f test_adlar.js ] && kos test_adlar node test_adlar.js
[ -f test_v186.js ] && kos test_v186 node test_v186.js
[ -f test_surum.js ] && kos test_surum bash -c 'node test_surum.js | tail -1 | grep -q " 0 hata"'
[ -f test_tkgm.js ] && kos test_tkgm bash -c 'node test_tkgm.js | tail -1 | grep -q " 0 hata"'
[ -f test_agbhat.js ] && kos test_agbhat bash -c 'node test_agbhat.js | tail -1 | grep -q " 0 hata"'
[ -f test_epys.js ] && kos test_epys bash -c 'node test_epys.js | tail -1 | grep -q " 0 hata"'
[ -f test_yks.js ] && kos test_yks bash -c 'node test_yks.js | tail -1 | grep -q " 0 hata"'
[ -f test_sarj.js ] && kos test_sarj bash -c 'node test_sarj.js | tail -1 | grep -q " 0 hata"'
[ -f test_ga_pafta.js ] && kos test_ga_pafta bash -c 'node test_ga_pafta.js | tail -1 | grep -q " 0 hata"'
[ -f test_kapak.js ] && kos test_kapak bash -c 'node test_kapak.js | tail -1 | grep -q " 0 hata"'
[ -f test_v193.js ] && kos test_v193 bash -c 'node test_v193.js | tail -1 | grep -q " 0 hata"'
[ -f test_v195.js ] && kos test_v195 bash -c 'node test_v195.js | tail -1 | grep -q " 0 hata"'
[ -f test_v196.js ] && kos test_v196 bash -c 'node test_v196.js | tail -1 | grep -q " 0 hata"'
[ -f test_v197.js ] && kos test_v197 bash -c 'node test_v197.js | tail -1 | grep -q " 0 hata"'
[ -f test_cizim_sembol.js ] && kos test_cizim_sembol bash -c 'node test_cizim_sembol.js | tail -1 | grep -q " 0 hata"'
[ -f test_v200.js ] && kos test_v200 bash -c 'node test_v200.js | tail -1 | grep -q " 0 hata"'
[ -f test_v202.js ] && kos test_v202 bash -c 'node test_v202.js | tail -1 | grep -q " 0 hata"'
[ -f test_v203.js ] && kos test_v203 bash -c 'node test_v203.js | tail -1 | grep -q " 0 hata"'
[ -f test_v204.js ] && kos test_v204 node test_v204.js
[ -f test_v205.js ] && kos test_v205 node test_v205.js
[ -f test_v206.js ] && kos test_v206 node test_v206.js
[ -f test_v207.js ] && kos test_v207 node test_v207.js
[ -f test_v208.js ] && kos test_v208 node test_v208.js
[ -f test_v210.js ] && kos test_v210 node test_v210.js
[ -f test_v211.js ] && kos test_v211 node test_v211.js
[ -f test_v212.js ] && kos test_v212 node test_v212.js
[ -f test_v213.js ] && kos test_v213 node test_v213.js
[ -f test_v214.js ] && kos test_v214 node test_v214.js
[ -f test_v215.js ] && kos test_v215 node test_v215.js
[ -f test_v217.js ] && kos test_v217 node test_v217.js
[ -f test_v218.js ] && kos test_v218 node test_v218.js
[ -f test_v219.js ] && kos test_v219 node test_v219.js
[ -f test_v220.js ] && kos test_v220 node test_v220.js
[ -f test_v221.js ] && kos test_v221 node test_v221.js
[ -f test_v222.js ] && kos test_v222 node test_v222.js
[ -f test_v223.js ] && kos test_v223 node test_v223.js
[ -f test_v223ui.js ] && kos test_v223ui node test_v223ui.js
[ -f test_v225.js ] && kos test_v225 node test_v225.js
[ -f test_v225ui.js ] && kos test_v225ui node test_v225ui.js
[ -f test_v226.js ] && kos test_v226 node test_v226.js
[ -f test_v226ui.js ] && kos test_v226ui node test_v226ui.js
[ -f test_v227.js ] && kos test_v227 node test_v227.js
[ -f test_v228ui.js ] && kos test_v228ui node test_v228ui.js
[ -f test_v229.js ] && kos test_v229 node test_v229.js
[ -f test_v229ui.js ] && kos test_v229ui node test_v229ui.js
[ -f test_v230ui.js ] && kos test_v230ui node test_v230ui.js
[ -f test_v232ui.js ] && kos test_v232ui node test_v232ui.js
[ -f test_v233.js ] && kos test_v233 node test_v233.js
[ -f test_v233ui.js ] && kos test_v233ui node test_v233ui.js
[ -f test_v236ui.js ] && kos test_v236ui node test_v236ui.js
[ -f test_v237ui.js ] && kos test_v237ui node test_v237ui.js
[ -f test_v239ui.js ] && kos test_v239ui node test_v239ui.js
[ -f test_v240.js ] && kos test_v240 node test_v240.js
[ -f test_v240ui.js ] && kos test_v240ui node test_v240ui.js
[ -f test_v241.js ] && kos test_v241 node test_v241.js
[ -f test_v241ui.js ] && kos test_v241ui node test_v241ui.js
[ -f test_v242.js ] && kos test_v242 node test_v242.js
[ -f test_v242ui.js ] && kos test_v242ui node test_v242ui.js
[ -f test_v243.js ] && kos test_v243 node test_v243.js
[ -f test_v243ui.js ] && kos test_v243ui node test_v243ui.js
[ -f test_gece1227.js ] && kos test_gece1227 node test_gece1227.js
[ -f test_gece1227f.js ] && kos test_gece1227f node test_gece1227f.js
[ -f test_gece1228.js ] && kos test_gece1228 node test_gece1228.js
[ -f test_gece1228ui.js ] && kos test_gece1228ui node test_gece1228ui.js
[ -f test_gece1228b.js ] && kos test_gece1228b node test_gece1228b.js
[ -f test_gece1228bui.js ] && kos test_gece1228bui node test_gece1228bui.js
[ -f test_gece1228c.js ] && kos test_gece1228c node test_gece1228c.js
[ -f test_gece1228d.js ] && kos test_gece1228d node test_gece1228d.js
[ -f test_gece1228e.js ] && kos test_gece1228e node test_gece1228e.js
[ -f test_gece1228f.js ] && kos test_gece1228f node test_gece1228f.js
[ -f test_gece1228g.js ] && kos test_gece1228g node test_gece1228g.js
[ -f test_gece1228h.js ] && kos test_gece1228h node test_gece1228h.js
[ -f test_gece1228k.js ] && kos test_gece1228k node test_gece1228k.js
[ -f test_gece1228kui.js ] && kos test_gece1228kui node test_gece1228kui.js
[ -f test_v245.js ] && kos test_v245 node test_v245.js
[ -f test_v245ui.js ] && kos test_v245ui node test_v245ui.js
[ -f test_v245bui.js ] && kos test_v245bui node test_v245bui.js
[ -f test_v246.js ] && kos test_v246 node test_v246.js
[ -f test_v246ui.js ] && kos test_v246ui node test_v246ui.js
[ -f test_v247.js ] && kos test_v247 node test_v247.js
[ -f test_v247ui.js ] && kos test_v247ui node test_v247ui.js
[ -f test_v249.js ] && kos test_v249 node test_v249.js
[ -f test_v249ui.js ] && kos test_v249ui node test_v249ui.js
[ -f test_v250.js ] && kos test_v250 node test_v250.js
[ -f test_v250ui.js ] && kos test_v250ui node test_v250ui.js
[ -f test_v251.js ] && kos test_v251 node test_v251.js
[ -f test_gece1229.js ] && kos test_gece1229 node test_gece1229.js
[ -f test_gece1229b.js ] && kos test_gece1229b node test_gece1229b.js
[ -f test_gece1229c.js ] && kos test_gece1229c node test_gece1229c.js
[ -f test_gece1229d.js ] && kos test_gece1229d node test_gece1229d.js
[ -f test_gece1229dui.js ] && kos test_gece1229dui node test_gece1229dui.js
[ -f test_gece1229e.js ] && kos test_gece1229e node test_gece1229e.js
[ -f test_gece1229eui.js ] && kos test_gece1229eui node test_gece1229eui.js
[ -f test_gece1229f.js ] && kos test_gece1229f node test_gece1229f.js
[ -f test_gece1229fui.js ] && kos test_gece1229fui node test_gece1229fui.js
[ -f test_gece1230y.js ] && kos test_gece1230y node test_gece1230y.js
[ -f test_gece1230yui.js ] && kos test_gece1230yui node test_gece1230yui.js
[ -f test_v252.js ] && kos test_v252 node test_v252.js
[ -f test_v253.js ] && kos test_v253 node test_v253.js
[ -f test_v253ui.js ] && kos test_v253ui node test_v253ui.js
[ -f test_v254ui.js ] && kos test_v254ui node test_v254ui.js
[ -f test_v255ui.js ] && kos test_v255ui node test_v255ui.js
[ -f test_v256.js ] && kos test_v256 node test_v256.js
[ -f test_v256ui.js ] && kos test_v256ui node test_v256ui.js
[ -f test_v257.js ] && kos test_v257 node test_v257.js
[ -f test_gece0102.js ] && kos test_gece0102 node test_gece0102.js
[ -f test_gece0102b.js ] && kos test_gece0102b node test_gece0102b.js
[ -f test_gece0102bui.js ] && kos test_gece0102bui node test_gece0102bui.js
[ -f test_gece0102c.js ] && kos test_gece0102c node test_gece0102c.js
[ -f test_gece0102d.js ] && kos test_gece0102d node test_gece0102d.js
[ -f test_gece0102eui.js ] && kos test_gece0102eui node test_gece0102eui.js
[ -f test_gece0102g.js ] && kos test_gece0102g node test_gece0102g.js
[ -f test_gece0102h.js ] && kos test_gece0102h node test_gece0102h.js
[ -f test_gece1231f.js ] && kos test_gece1231f node test_gece1231f.js
[ -f test_gece1231fui.js ] && kos test_gece1231fui node test_gece1231fui.js
[ -f test_gece1230.js ] && kos test_gece1230 node test_gece1230.js
[ -f test_gece1230b.js ] && kos test_gece1230b node test_gece1230b.js
[ -f test_gece1230bui.js ] && kos test_gece1230bui node test_gece1230bui.js
[ -f test_gece1230c.js ] && kos test_gece1230c node test_gece1230c.js
[ -f test_gece1230d.js ] && kos test_gece1230d node test_gece1230d.js
[ -f test_gece1230dui.js ] && kos test_gece1230dui node test_gece1230dui.js
[ -f test_gece1230eui.js ] && kos test_gece1230eui node test_gece1230eui.js
[ -f test_gece1230fui.js ] && kos test_gece1230fui node test_gece1230fui.js
[ -f test_gece1230g.js ] && kos test_gece1230g node test_gece1230g.js
[ -f test_gece1230h.js ] && kos test_gece1230h node test_gece1230h.js
[ -f test_gece1230i.js ] && kos test_gece1230i node test_gece1230i.js
[ -f test_gece1231.js ] && kos test_gece1231 node test_gece1231.js
[ -f test_gece1231bui.js ] && kos test_gece1231bui node test_gece1231bui.js
[ -f test_gece1231c.js ] && kos test_gece1231c node test_gece1231c.js
[ -f test_gece1231d.js ] && kos test_gece1231d node test_gece1231d.js
[ -f test_gece1231e.js ] && kos test_gece1231e node test_gece1231e.js
[ -f test_gece1231gui.js ] && kos test_gece1231gui node test_gece1231gui.js
[ -f test_v259.js ] && kos test_v259 node test_v259.js
[ -f test_v259ui.js ] && kos test_v259ui node test_v259ui.js
[ -f test_saha.js ] && kos test_saha bash -c 'node test_saha.js | tail -1 | grep -q " 0 hata"'
[ -f tpparsel.js ] && kos tpparsel node tpparsel.js
[ -f test_derleme.js ] && kos test_derleme bash -c 'node test_derleme.js | tail -1 | grep -q " 0 hata"'
[ -f test_hiz.js ] && kos test_hiz bash -c 'node test_hiz.js | tail -1 | grep -q " 0 hata"'
[ -f test_bagimsiz.js ] && kos test_bagimsiz bash -c 'node test_bagimsiz.js | tail -1 | grep -q " 0 hata"'
kos altin node altin/altin.js karsilastir
kos test.js node test.js
if [ "$1" != "hizli" ]; then
  echo "Tarayıcı"
  kos tasma3 bash -c 'node tasma3.js > /tmp/tasma.$$ 2>&1; r=$?; n=$(grep -ci "taşma [1-9]\|hata\|Error" /tmp/tasma.$$); rm -f /tmp/tasma.$$; [ $r = 0 ] && [ "$n" = 0 ]'
  sed 's/var ornekGizli = true;/var ornekGizli = false;/' tuelsan_proje.html > t.html
  for f in foy altpdf altsema zapp bapp bapp2 hidapp gapp tpapp m1app zpapp aydapp katapp katz kuralapp mimapp rotapp aydkatapp yanapp depoapp yerlesimapp portalapp riskapp dxfsembolapp; do [ -f $f.js ] && tarayici $f.js; done
  echo "Node betikleri (çizim üretimi)"
  for f in villa2 zt zt2 kt2; do [ -f $f.js ] && kos $f timeout 120 node $f.js; done
fi
echo "Sonuç: $G geçti, $K kaldı ${F[*]}"
[ $K = 0 ]
