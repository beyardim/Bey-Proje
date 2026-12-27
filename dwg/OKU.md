# DWG okuyucu
- `acad-ts.min.js`: @node-projects/acad-ts 3.11.0 (MIT, lisans metni LICENSE dosyasında). `DwgReader` ve `DxfWriter` esbuild ile tek dosyaya toplandı (`globalThis.BEYDWG`).
- Üretim: `echo 'import {DwgReader,DxfWriter} from "@node-projects/acad-ts";globalThis.BEYDWG={DwgReader,DxfWriter};' > g.mjs; npx esbuild g.mjs --bundle --minify --keep-names --format=iife --platform=browser --outfile=acad-ts.min.js`
- Program DWG'yi önce DXF metnine çevirir, sonra bilinen DXF okuyucusu (plan.js) çalışır. Dosya bilgisayardan çıkmaz.
