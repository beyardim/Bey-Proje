// docs/KURALLAR.md üretir: node docs/kurallar_belge.js
const KR = require('../kurallar.js'), fs = require('fs');
const v = x => typeof x === 'object' ? (Array.isArray(x) ? (x.length > 6 ? x.slice(0, 6).map(y => Array.isArray(y) ? '[' + y.join('; ') + ']' : y).join(', ') + ` … (${x.length})` : x.map(y => Array.isArray(y) ? '[' + y.join('; ') + ']' : y).join(', ')) : Object.keys(x).slice(0, 5).map(k => k + ': ' + JSON.stringify(x[k])).join(', ') + (Object.keys(x).length > 5 ? ' …' : '')) : String(x);
const p = s => String(s == null ? '' : s).replace(/\|/g, '\\|');
let md = `# BEY PROJE — Teknik kural sistemi (kurallar.js, sürüm ${KR.SURUM})

Hesap motorunun kullandığı katsayı, sınır ve tablolar \`kurallar.js\` dosyasında, kaynağıyla birlikte tutulur. Bu belge o dosyadan otomatik üretilir (\`node docs/kurallar_belge.js\`).

## Durum sınıfları

| Durum | Anlamı | Arayüzde |
|---|---|---|
| mevzuat | Yönetmelik / tebliğ metninden okundu | yeşil |
| standart | TS / EN / IEC / HD standardından | yeşil |
| katalog | Üretici kataloğundan | gri |
| şablon | Kullanıcının SEDAŞ'a onaylanmış Excel şablonundan; resmî metinle ayrıca doğrulanmadı | sarı |
| varsayım | Mühendislik varsayımı; doğrulanmadı | sarı |

Şablon ve varsayım değerleri hiçbir yerde "mevzuat şartı" olarak sunulmaz: hesap kayıtlarında (Kontrol → Hesap kayıtları) "varsayımlar" sütununda ayrıca yazılır.

## Kapsam ve profiller

Her kural \`kapsam: 'genel'\` ya da bir dağıtım şirketi kodudur (şu an yalnız SEDAŞ'a özgü olanlar işaretli). Proje sekmesindeki **Dağıtım bölgesi** profili seçer:

| Profil | Durum | Not |
|---|---|---|
${KR.PROFILLER.map(q => `| ${q.id} | ${q.durum} | ${p(q.not)} |`).join('\n')}

Değer sırası: **proje ayarı** (ilgili sekmedeki alan) > **profil üstü** (\`PROFILLER[].ust\`) > **genel**. Yeni bir şirket (ör. UEDAŞ'ın kendi kompanzasyon eşiği) eklemek için kod değişmez:

\`\`\`js
{ id: 'UEDAŞ', ad: 'Uludağ Elektrik Dağıtım (UEDAŞ)', durum: 'kullanımda', not: 'UEDAŞ … şartnamesi, 2026', ust: { 'komp.esik': 30 } }
\`\`\`

Bir kuralın alanları: \`kod, ad, deger, birim, kaynak, surum, gecerlilik, kosul, dogrulama (son doğrulama tarihi; varsayımda boş), durum, kapsam\`; tekil değerlerde ayrıca \`ayar\` (hesap motorundaki proje ayarı adı).

## Tekil değerler

| Kod | Ad | Değer | Birim | Durum | Kapsam | Kaynak | Koşul / not |
|---|---|---|---|---|---|---|---|
${KR.KURALLAR.map(k => `| \`${k.kod}\` | ${p(k.ad)} | ${p(v(k.deger))} | ${p(k.birim)} | ${k.durum} | ${k.kapsam} | ${p(k.kaynak)} | ${p([k.kosul, k.not].filter(Boolean).join('; '))} |`).join('\n')}

## Tablolar

| Kod | Ad | Durum | Kapsam | Kaynak | Değer (özet) |
|---|---|---|---|---|---|
${Object.keys(KR.TABLOLAR).map(k => { const t = KR.TABLOLAR[k]; return `| \`${k}\` | ${p(t.ad)} | ${t.durum} | ${t.kapsam} | ${p(t.kaynak)} | ${p(v(t.deger))} |`; }).join('\n')}

## Doğrulama bekleyenler

${KR.liste('SEDAŞ').filter(k => k.durum === 'şablon' || k.durum === 'varsayım').map(k => `- \`${k.kod}\` ${k.ad} (${k.durum})`).join('\n')}

## Testler

\`test_kural.js\`: her kuralın zorunlu alanları, kod tekilliği, profil düşmesi, kullanıcı üstü, tabloların kopya dönmesi (hesap tabloyu değiştiremez), mevzuat kaynaklarında yönetmelik adı, v127 sabitleriyle birebir aynılık ve hesap kayıtlarının formül denetimi.
`;
fs.writeFileSync(__dirname + '/KURALLAR.md', md); console.log('KURALLAR.md', md.length);
