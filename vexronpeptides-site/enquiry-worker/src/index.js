// Vexron Peptides inquiry endpoint: receives the website's quote / partnership form
// and emails it to the sales inbox through Cloudflare Email Service.

import policy from '../../source-materials/sales-policy.json' with { type: 'json' };

const LIMITS = { name: 100, email: 160, company: 160, country: 100, type: 120, quantity: 160, website: 300, message: 3000 };
const RESTRICTED = new Set(policy.restrictedDestinations.map((d) => d.name.toLowerCase()));
const FREE_DOMAINS = new Set(policy.freeEmailDomains);
const MAX_ITEMS = 50;
const MIN_FILL_MS = 2500; // humans take longer than this to fill the form

const json = (body, status, cors) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...cors } });
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
const oneLine = (v, max) => clean(v, max).replace(/[\r\n]+/g, ' ');
const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

function corsHeaders(request, env) {
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const origin = request.headers.get('Origin') || '';
  if (!allowed.includes(origin)) return null;
  return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
}

export function validate(input) {
  if (!input || typeof input !== 'object') return { error: 'Invalid request.' };
  const mode = input.mode === 'partner' ? 'partner' : 'quote';
  const f = {};
  for (const [k, max] of Object.entries(LIMITS)) f[k] = k === 'message' ? clean(input[k], max) : oneLine(input[k], max);
  const missing = ['name', 'email', 'company', 'country', 'message'].filter((k) => !f[k]);
  if (missing.length) return { error: `Please complete: ${missing.join(', ')}.` };
  if (!EMAIL_RE.test(f.email)) return { error: 'Please enter a valid email address.' };
  if (input.consent !== true) return { error: 'Please confirm consent to share your details.' };
  if (RESTRICTED.has(f.country.toLowerCase())) return { error: `We do not ship to ${f.country}.` };
  if (mode === 'partner') {
    if (!f.website) return { error: 'Please complete: website.' };
    if (input.terms !== true) return { error: 'Please agree to the Terms of Sale.' };
  }
  const items = (Array.isArray(input.items) ? input.items : []).slice(0, MAX_ITEMS)
    .map((i) => ({ name: oneLine(i?.name, 120), sku: oneLine(i?.sku, 60), spec: oneLine(i?.spec, 160), price: Number.isFinite(i?.price) && i.price > 0 && i.price < 100000 ? Math.round(i.price * 100) / 100 : null }))
    .filter((i) => i.name && i.sku);
  const domain = f.email.split('@')[1].toLowerCase();
  const flags = [];
  if (FREE_DOMAINS.has(domain)) flags.push(`Free email domain (${domain}): ask for proof of affiliation`);
  return { mode, fields: f, items, flags };
}

export function compose({ mode, fields: f, items, flags = [] }) {
  const partner = mode === 'partner';
  const subject = `Vexron Peptides ${partner ? 'Partnership' : 'Quote'} inquiry: ${f.company} (${f.country})`;
  const rows = [
    ['Name', f.name], ['Email', f.email], ['Company', f.company], ['Country / region', f.country],
    ...(partner ? [['Type', f.type || '—'], ['Company website', f.website], ['Terms of Sale', `Accepted (version ${policy.termsLastUpdated})`]]
      : [['Estimated quantity', f.quantity || 'To discuss']]),
    ['Verification flags', flags.length ? flags.join('; ') : 'None'],
  ];
  const text = [
    subject, '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    ...(partner ? [] : ['', 'Selected specifications:', ...(items.length ? items.map((i) => `- ${i.name} | ${i.sku} | ${i.spec}${i.price ? ` | $${i.price}/kit listed` : ''}`) : ['(none selected)'])]),
    '', partner ? 'Proposal:' : 'Research application and requirements:', f.message, '',
    'Verify the organization before sending a quotation. Reply to this email to answer the customer directly.',
  ].join('\n');
  const html = `<h2 style="font-family:sans-serif">${esc(subject)}</h2>
<table style="font-family:sans-serif;border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#555">${esc(k)}</td><td style="padding:4px 0"><strong>${esc(v)}</strong></td></tr>`).join('')}</table>
${partner ? '' : `<h3 style="font-family:sans-serif">Selected specifications</h3>${items.length ? `<ul style="font-family:sans-serif">${items.map((i) => `<li>${esc(i.name)} — ${esc(i.sku)} · ${esc(i.spec)}${i.price ? ` · <strong>$${i.price}/kit</strong> listed` : ''}</li>`).join('')}</ul>` : '<p style="font-family:sans-serif">(none selected)</p>'}`}
<h3 style="font-family:sans-serif">${partner ? 'Proposal' : 'Research application and requirements'}</h3>
<p style="font-family:sans-serif;white-space:pre-wrap">${esc(f.message)}</p>
<p style="font-family:sans-serif;color:#777;font-size:12px">Reply to this email to answer the customer directly.</p>`;
  return { subject, text, html };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);
    if (url.pathname !== '/enquiry') return new Response('Not found', { status: 404 });
    if (!cors) return new Response('Origin not allowed', { status: 403 });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed.' }, 405, cors);
    if (!(request.headers.get('Content-Type') || '').includes('application/json')) return json({ ok: false, error: 'Invalid request.' }, 415, cors);
    if (Number(request.headers.get('Content-Length') || 0) > 20000) return json({ ok: false, error: 'Inquiry is too long.' }, 413, cors);

    let input;
    try {
      const reader = request.body?.getReader();
      if (!reader) return json({ ok: false, error: 'Invalid request.' }, 400, cors);
      const chunks = []; let size = 0;
      while (true) {
        const {done, value} = await reader.read(); if (done) break;
        size += value.byteLength;
        if (size > 20000) { await reader.cancel(); return json({ok:false,error:'Inquiry is too long.'},413,cors); }
        chunks.push(value);
      }
      const bytes = new Uint8Array(size); let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
      input = JSON.parse(new TextDecoder().decode(bytes));
    } catch { return json({ ok: false, error: 'Invalid request.' }, 400, cors); }

    // Bot traps: a hidden field humans never fill, and a minimum time on the form.
    // Answer "ok" so bots get no signal, but send nothing.
    if (clean(input?.fax, 100) || (Number(input?.elapsed) > 0 && Number(input.elapsed) < MIN_FILL_MS)) return json({ ok: true }, 200, cors);

    if (env.RATE_LIMITER) {
      const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
      const { success } = await env.RATE_LIMITER.limit({ key: ip });
      if (!success) return json({ ok: false, error: 'Too many inquiries from this connection. Please try again later or email us directly.' }, 429, cors);
    }

    const parsed = validate(input);
    if (parsed.error) return json({ ok: false, error: parsed.error }, 400, cors);
    const { subject, text, html } = compose(parsed);

    try {
      const receipt = await env.EMAIL.send({
        to: env.TO_EMAIL,
        from: { email: env.FROM_EMAIL, name: 'Vexron Peptides Website' },
        replyTo: parsed.fields.email,
        subject, text, html,
      });
      if (!receipt?.messageId) throw new Error('Email service did not confirm acceptance');
      return json({ ok: true, messageId: receipt.messageId }, 200, cors);
    } catch (err) {
      console.error('send failed', err);
      return json({ ok: false, error: 'We could not send your inquiry right now.' }, 502, cors);
    }
  },
};
