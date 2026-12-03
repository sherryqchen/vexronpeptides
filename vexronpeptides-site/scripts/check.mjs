import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve('dist');
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)])}
const files=walk(root),html=files.filter(f=>f.endsWith('.html'));
for(const file of html){const content=fs.readFileSync(file,'utf8');assert.equal((content.match(/<h1[ >]/g)||[]).length,1,file+' must have one H1');for(const m of content.matchAll(/(?:href|src)="(\/[^"#?]*)(?:[?#][^"]*)?"/g)){const p=path.join(root,m[1]);assert(fs.existsSync(p),`${file}: missing ${m[1]}`);if(fs.statSync(p).isDirectory())assert(fs.existsSync(path.join(p,'index.html')),p);}assert(!/99%\+|GMP certified|FDA approved|submitted successfully/i.test(content),'Unsupported claim or fake action: '+file)}
const data=JSON.parse(fs.readFileSync('source-materials/site-data.json'));
assert.equal(data.contact.whatsapp,'+852 5438 8042');
for(const file of html){const content=fs.readFileSync(file,'utf8');for(const m of content.matchAll(/https:\/\/wa\.me\/(\d+)/g))assert.equal(m[1],'85254388042',file+': WhatsApp link must use the configured number');assert(content.includes('https://wa.me/85254388042'),file+': missing WhatsApp contact');}
for(const p of data.products){for(const id of p.reports){const r=data.reports.find(r=>r.id===id);assert(r&&p.variants.some(v=>v.sku===r.sku),`${p.slug}: wrong report mapping`);}}
for(const report of data.reports){const bytes=fs.readFileSync(path.join(root,report.file));assert.equal(bytes.subarray(0,4).toString(),'%PDF');assert.equal(report.client,'Mai-peptides');assert(report.purity&&report.id&&report.identity,'Incomplete report extraction '+report.id)}
assert.equal(new Set(data.products.map(p=>p.slug)).size,data.products.length);
for(const p of data.products){for(const v of p.variants)assert(Number.isFinite(v.price)&&v.price>0,`${p.slug} ${v.sku}: missing price`);const page=fs.readFileSync(path.join(root,'products',p.slug,'index.html'),'utf8');for(const v of p.variants)assert(page.includes('$'+v.price.toLocaleString('en-US')),`${p.slug}: price for ${v.sku} not shown`);}
console.log(`PASS: ${html.length} pages, internal assets and links, ${data.reports.length} PDF signatures and SKU mappings, WhatsApp links on every page, prices for every specification.`);
