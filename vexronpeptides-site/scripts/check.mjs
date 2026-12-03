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
for(const file of html){const c=fs.readFileSync(file,'utf8').replace(/<[^>]+>/g,' ');assert(!/creator|influencer|referral|sponsorship|audience/i.test(c),file+': consumer/creator marketing copy');}
{const home=fs.readFileSync(path.join(root,'index.html'),'utf8');assert(home.includes('id="faq"')&&(home.match(/<details>/g)||[]).length>=8,'home FAQ missing');assert((home.split('class="product-card"').length-1)===8,'home must feature 8 products');assert(fs.existsSync(path.join(root,'shipping','index.html')),'missing shipping & payment page');for(const file of html)assert(fs.readFileSync(file,'utf8').includes('href="/shipping/"'),file+': missing shipping link');}
assert(fs.existsSync(path.join(root,'faq','index.html')),'missing FAQ page');
for(const file of html){const c=fs.readFileSync(file,'utf8');assert(c.includes('class="currency-select"')&&c.includes('data-rates='),file+': missing currency selector');assert(c.includes('href="/faq/"')&&c.includes('href="/shipping/"'),file+': nav must link FAQ and Shipping');}
{const show=JSON.parse(fs.readFileSync('source-materials/showcase.json','utf8'));if(!show.factoryPhotos.length||!show.testimonials.length)console.warn('NOTE: facility photos / testimonials sections are hidden until content is added to source-materials/showcase.json.');}
for(const p of data.products){const f=path.join(root,'assets','vials',p.slug+'.webp');assert(fs.existsSync(f)&&fs.readFileSync(f).subarray(8,12).toString()==='WEBP',p.slug+': missing vial image (run python3 scripts/make_vials.py)');}
const policy=JSON.parse(fs.readFileSync('source-materials/sales-policy.json','utf8'));
assert(fs.existsSync(path.join(root,'terms','index.html')),'missing Terms of Sale page');
for(const file of html){const c=fs.readFileSync(file,'utf8');assert(c.includes('href="/terms/"'),file+': missing Terms of Sale link');assert(/research use only/i.test(c),file+': missing research-use notice');}
assert(/required type="checkbox" name="terms"/.test(fs.readFileSync(path.join(root,'partners','index.html'),'utf8')),'partners: terms checkbox must be required');
{const c=fs.readFileSync(path.join(root,'inquiry','index.html'),'utf8');for(const n of ['researchUse','terms','role','taxId','email-hint','verify-box'])assert(!c.includes(n==='verify-box'||n==='email-hint'?n:`name="${n}"`),'inquiry: removed field is back: '+n);}
for(const f of ['inquiry','partners']){const c=fs.readFileSync(path.join(root,f,'index.html'),'utf8');for(const d of policy.restrictedDestinations)assert(!c.includes(`<option>${d.name}</option>`),f+': restricted destination offered: '+d.name);}
console.log(`PASS: ${html.length} pages, internal assets and links, ${data.reports.length} PDF signatures and SKU mappings, WhatsApp links on every page, prices for every specification, research-use terms and restricted destinations.`);
