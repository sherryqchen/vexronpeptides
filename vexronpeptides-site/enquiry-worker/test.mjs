// Offline tests for the enquiry Worker: node enquiry-worker/test.mjs
import assert from 'node:assert/strict';
import worker from './src/index.js';

const sent = [];
const env = {
  TO_EMAIL: 'sales@example.com', FROM_EMAIL: 'enquiries@example.com',
  ALLOWED_ORIGINS: 'https://vexronpeptides.com',
  EMAIL: { send: async (m) => { sent.push(m); return { messageId: 'x' }; } },
};
const good = { mode: 'quote', name: 'Ana Ruiz', email: 'ana@shop.example', company: 'Lab <Co>', country: 'Spain', type: 'Distributor / wholesaler', quantity: '10 kits', message: 'Need BPC-157\nwith COA', consent: true, elapsed: 30000, items: [{ name: 'BPC-157', sku: 'BC10', spec: '10 mg/vial', price: 45 }] };
const post = (body, origin = 'https://vexronpeptides.com') => worker.fetch(new Request('https://w.example/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(body) }), env);

let r = await post(good);
assert.equal(r.status, 200);
assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'https://vexronpeptides.com');
assert.equal(sent.length, 1);
assert.equal(sent[0].replyTo, 'ana@shop.example');
assert.match(sent[0].text, /BPC-157 \| BC10 \| 10 mg\/vial \| \$45\/kit listed/);
assert.match(sent[0].html, /Lab &lt;Co&gt;/, 'HTML must be escaped');

assert.equal((await post(good, 'https://evil.example')).status, 403);
assert.equal((await post({ ...good, email: 'nope' })).status, 400);
assert.equal((await post({ ...good, consent: false })).status, 400);
assert.equal((await post({ ...good, message: '' })).status, 400);

r = await post({ ...good, fax: 'spam' });
assert.equal(r.status, 200); assert.equal(sent.length, 1, 'honeypot must not send');
r = await post({ ...good, elapsed: 500 });
assert.equal(r.status, 200); assert.equal(sent.length, 1, 'too-fast submit must not send');

const pre = await worker.fetch(new Request('https://w.example/enquiry', { method: 'OPTIONS', headers: { Origin: 'https://vexronpeptides.com' } }), env);
assert.equal(pre.status, 204);

const failing = { ...env, EMAIL: { send: async () => { throw new Error('down'); } } };
const orig = console.error; console.error = () => {};
r = await worker.fetch(new Request('https://w.example/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://vexronpeptides.com' }, body: JSON.stringify(good) }), failing);
console.error = orig;
assert.equal(r.status, 502);

console.log('PASS: enquiry worker');

const missingReceipt = {...env, EMAIL:{send:async()=>({})}};
console.error=()=>{};
r=await worker.fetch(new Request('https://w.example/enquiry',{method:'POST',headers:{Origin:'https://vexronpeptides.com','Content-Type':'application/json'},body:JSON.stringify(good)}),missingReceipt);
console.error=orig;
assert.equal(r.status,502,'Never confirm sending without provider acceptance');
r=await post({...good,message:'x'.repeat(21000)});
assert.equal(r.status,413,'Enforce body limit even without Content-Length');
assert.equal(sent[0].to,env.TO_EMAIL);
console.log('PASS: delivery confirmation and body size limit');
