#!/bin/bash
# Sıfırdan açılan ortamı hazırlar. Kullanım: source gece/hazirla.sh  (çalışmazsa ekran testleri SESSİZCE atlanır; o yüzden burada denenir)
export GECE=${GECE:-/tmp/gece} LANG=C.UTF-8 LC_ALL=C.UTF-8; mkdir -p "$GECE/shim/playwright"
PW=""; for d in "$PWD/node_modules" "$(npm root -g 2>/dev/null)" /opt/npm-tools/node_modules; do [ -f "$d/playwright/package.json" ] && PW="$d/playwright" && break; done
[ -z "$PW" ] && (cd "$GECE" && npm init -y >/dev/null 2>&1; npm i playwright >/dev/null 2>&1) ; [ -z "$PW" ] && PW="$GECE/node_modules/playwright"
CH=$(command -v google-chrome || command -v chromium || command -v chromium-browser)
cat > "$GECE/shim/playwright/index.js" <<J
const p=require('$PW');const l=p.chromium.launch.bind(p.chromium),yol='$CH';
module.exports={...p,chromium:Object.assign(Object.create(p.chromium),{launch:o=>l({...(o||{}),...(yol?{executablePath:yol}:{}),args:['--no-sandbox',...((o||{}).args||[])]})})};
J
export NODE_PATH="$GECE/shim"
python3 build.py | tail -1
if node -e "require('playwright').chromium.launch().then(async b=>{const s=await b.newPage();await s.goto('file://$PWD/tuelsan_proje.html?ana=1');await s.waitForSelector('[data-ana-git=tesis]',{timeout:20000});await b.close();console.log('TARAYICI HAZIR')}).catch(e=>{console.log(e.message.slice(0,300));process.exit(1)})"; then export GECE_HAZIR=1; else export GECE_HAZIR=0; echo "TARAYICI YOK: ekran testleri çalışmadı sayılır, raporda yaz."; fi
