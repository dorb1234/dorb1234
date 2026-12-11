// Bloomy AI — Cloudflare Worker that keeps the Gemini key secret.
// The site sends the chat; this adds the key (stored as the secret GEMINI_KEY) and forwards it to Google.
// Only the Bloomy sites may use it, and every request is capped in size.
const ALLOWED = ['https://bloomyflowers.github.io', 'https://dorb1234.github.io'];
const MODELS = ['gemini-3.5-flash', 'gemini-3-flash-preview', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']; // each has its own free quota; checked with /oa/models
// only flowers and wraps from the shop can go into an image prompt (nobody can use this to draw anything else)
const FLOWERS = {
  gerbera: 'pink gerbera daisies', 'gerbera-red': 'red gerbera daisies', 'gerbera-yellow': 'yellow gerbera daisies', 'gerbera-white': 'white gerbera daisies',
  rose: 'pink roses', 'rose-white': 'white roses', 'rose-red': 'deep red roses', 'rose-orange': 'orange roses',
  'lily-pink': 'pink lilies (open)', 'lily-white': 'white lilies (open)', 'lily-orange': 'orange lilies (open)', lily: 'green closed lily buds',
  'lisianthus-white': 'white lisianthus', 'lisianthus-pink': 'pink lisianthus',
  carnation: 'pink carnations', 'carnation-wine': 'dark pink carnations', 'carnation-red': 'red carnations', 'carnation-white': 'white carnations',
  sunflower: 'sunflowers', gypsophila: "sprigs of baby's breath (gypsophila)", greenery: 'sprigs of green foliage'
};
const WRAPS = { kraft: 'brown kraft paper', blush: 'soft blush-pink paper', white: 'white paper', clear: 'clear cellophane with a white edge' };

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'GET' && url.pathname.startsWith('/oa/') && env.KV) { const r = await oaRoute(url, env); if (r) return r; }
    const origin = req.headers.get('Origin') || '';
    const ok = ALLOWED.includes(origin);
    const cors = { 'Access-Control-Allow-Origin': ok ? origin : ALLOWED[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Expose-Headers': 'X-Trace', 'Vary': 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers: cors });
    if (req.method !== 'POST' || !ok) return new Response('forbidden', { status: 403, headers: cors });

    let body;
    try { body = await req.json(); } catch (e) { return new Response('bad request', { status: 400, headers: cors }); }
    if (body.bouquet) return image(body.bouquet, env, cors, req);
    if (body.job) return poll(String(body.job), env, cors);
    if (body.lookup) return lookup(body.lookup, env, cors);
    if (body.aiStatus) return new Response(JSON.stringify({ on: !!(env.KV && await env.KV.get('oa_tok')) }), { headers: { ...cors, 'Content-Type': 'application/json' } });
    const system = String(body.system || '').slice(0, 12000);
    const contents = (Array.isArray(body.contents) ? body.contents : []).slice(-30).map(m => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(m?.parts?.[0]?.text || '').slice(0, 1500) }]
    }));
    if (!contents.length) return new Response('bad request', { status: 400, headers: cors });

    const trace = [], t0 = Date.now(), stream = !!body.stream;
    const hdr = (type = 'application/json') => ({ ...cors, 'Content-Type': type, 'X-Trace': trace.join(' ') });
    const gen = { systemInstruction: { parts: [{ text: system }] }, contents, generationConfig: { temperature: 0.6, maxOutputTokens: 4096, thinkingConfig: { thinkingLevel: 'minimal' } } };
    const partsText = d => (d?.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
    for (const m of [...MODELS, ...MODELS]) { // a second round if Google is momentarily busy
      if (env.KV && await env.KV.get('skip:' + m)) { trace.push(m + ':skip'); continue; } // out of quota a moment ago
      const t1 = Date.now(), ctl = new AbortController(), to = setTimeout(() => ctl.abort(), stream ? 6500 : 9000);
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:${stream ? 'streamGenerateContent?alt=sse' : 'generateContent'}`, {
          method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY }, body: JSON.stringify(gen) });
        trace.push(`${m}:${r.status}:${Date.now() - t1}`);
        if (!r.ok) {
          clearTimeout(to);
          if (r.status === 429 && env.KV) await env.KV.put('skip:' + m, '1', { expirationTtl: 300 });
          await new Promise(res => setTimeout(res, r.status === 429 ? 50 : 600)); continue;
        }
        if (stream) {
          // pass the words on as they come: one JSON string per line
          const reader = r.body.getReader(), dec = new TextDecoder(), enc = new TextEncoder();
          let buf = '', first = '';
          const pull = async () => { // read until the first words, so an empty answer can still fall through to the next model
            while (true) {
              const { value, done } = await reader.read(); if (done) return false;
              buf += dec.decode(value, { stream: true });
              let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
                if (line.startsWith('data:')) { try { first += partsText(JSON.parse(line.slice(5))); } catch (e) {} } }
              if (first) return true;
            }
          };
          if (!await pull()) { clearTimeout(to); trace.push('empty'); continue; }
          clearTimeout(to);
          const out = new TransformStream(), w = out.writable.getWriter();
          (async () => {
            try {
              await w.write(enc.encode(JSON.stringify(first) + '\n'));
              while (true) {
                const { value, done } = await reader.read(); if (done) break;
                buf += dec.decode(value, { stream: true });
                let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
                  if (line.startsWith('data:')) { try { const t = partsText(JSON.parse(line.slice(5))); if (t) await w.write(enc.encode(JSON.stringify(t) + '\n')); } catch (e) {} } }
              }
            } catch (e) {} finally { try { await w.close(); } catch (e) {} }
          })();
          return new Response(out.readable, { headers: hdr('application/x-ndjson; charset=utf-8') });
        }
        const text = partsText(await r.json()).trim();
        clearTimeout(to);
        if (text) return new Response(JSON.stringify({ text }), { headers: hdr() });
        trace.push('empty');
      } catch (e) { clearTimeout(to); trace.push(`${m}:err:${Date.now() - t1}`); if (env.KV) await env.KV.put("skip:" + m, "1", { expirationTtl: 120 }); }
      if (Date.now() - t0 > 30000) break; // the site waits 40s: answer before that
    }
    return new Response(JSON.stringify({ error: 'busy' }), { status: 503, headers: hdr() });
  }
};

/* ---------- realistic AI images through the owner's OpenArt account (their credits) ----------
   The owner connects once at /oa/connect?k=<OA_ADMIN>; the login is kept in KV and renewed automatically.
   Every image is capped: a few per visitor per day, a daily total, and none when credits run low. */
const WORKER = 'https://bloomy-ai.dorbd4444-dc4.workers.dev';
const OA = 'https://openart.ai/suite/api/auth/oauth', MCP = 'https://mcp.openart.ai/mcp', REDIRECT = WORKER + '/oa/callback';
const PROJECT = 'eK6Gi3Ttnq5lLMXH6Qkd', FOLDER = 'C5JxAtkjuNBVn3SeWQmc';
const LIMIT_IP = 3, LIMIT_DAY = 10, MIN_CREDITS = 60;
const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rnd = () => b64url(crypto.getRandomValues(new Uint8Array(32)));
const page = (msg, status = 200) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body dir="rtl" style="font:20px system-ui;padding:40px;text-align:center">${msg}</body>`, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });

async function oaRoute(url, env) {
  if (url.pathname === '/oa/connect') {
    if (!env.OA_ADMIN || url.searchParams.get('k') !== env.OA_ADMIN) return page('אין הרשאה', 403);
    let client = await env.KV.get('oa_client');
    if (!client) {
      const r = await fetch(OA + '/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        client_name: 'Bloomy site', redirect_uris: [REDIRECT], grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none', scope: 'full_access' }) });
      const d = await r.json().catch(() => ({}));
      if (!d.client_id) return page('ההרשמה מול OpenArt נכשלה: ' + r.status, 502);
      client = d.client_id; await env.KV.put('oa_client', client);
    }
    const verifier = rnd(), state = rnd();
    const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    await env.KV.put('oa_pkce:' + state, verifier, { expirationTtl: 900 });
    const q = new URLSearchParams({ response_type: 'code', client_id: client, redirect_uri: REDIRECT, code_challenge: challenge, code_challenge_method: 'S256', state, scope: 'full_access', resource: MCP });
    return Response.redirect(OA + '/authorize?' + q, 302);
  }
  if (url.pathname === '/oa/callback') {
    const state = url.searchParams.get('state') || '', code = url.searchParams.get('code') || '';
    const verifier = state && await env.KV.get('oa_pkce:' + state);
    if (!verifier || !code) return page('הקישור פג תוקף. פתחו שוב את קישור החיבור.', 400);
    await env.KV.delete('oa_pkce:' + state);
    const ok = await tokenCall(env, { grant_type: 'authorization_code', code, redirect_uri: REDIRECT, code_verifier: verifier });
    return ok ? page('✅ OpenArt חובר לאתר בהצלחה. אפשר לסגור את הדף.') : page('החיבור נכשל, נסו שוב.', 502);
  }
  if (url.pathname === '/oa/models') { // owner-only: which Gemini models answer right now
    if (!env.OA_ADMIN || url.searchParams.get('k') !== env.OA_ADMIN) return page('אין הרשאה', 403);
    const l = await (await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': env.GEMINI_KEY } })).json();
    const names = (l.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent') && /flash|gemma/.test(m.name)).map(m => m.name.replace('models/', ''));
    const out = [];
    for (const m of names.slice(0, 30)) {
      const t = Date.now();
      try { const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', signal: AbortSignal.timeout(15000), headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'ענה במילה אחת: מה צבע השמיים?' }] }] }) });
        const d = await r.json().catch(() => ({})); out.push(`${m} ${r.status} ${Date.now() - t}ms ${(d?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').slice(0, 30)}`); }
      catch (e) { out.push(`${m} timeout`); }
    }
    return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  if (url.pathname === '/oa/status') {
    if (!env.OA_ADMIN || url.searchParams.get('k') !== env.OA_ADMIN) return page('אין הרשאה', 403);
    try { const a = await tool(env, 'openart_account_get', {}); return page(`מחובר ✅<br>קרדיטים: ${a?.credits ?? '?'}<br>תמונות היום: ${await env.KV.get('n:' + today()) || 0}`); }
    catch (e) { return page('לא מחובר: ' + String(e.message || e).slice(0, 100)); }
  }
  return null;
}
const today = () => new Date().toISOString().slice(0, 10);

async function tokenCall(env, params) {
  const client = await env.KV.get('oa_client');
  const r = await fetch(OA + '/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ ...params, client_id: client, resource: MCP }) });
  const d = await r.json().catch(() => ({}));
  if (!d.access_token) return false;
  const old = JSON.parse(await env.KV.get('oa_tok') || '{}');
  await env.KV.put('oa_tok', JSON.stringify({ access: d.access_token, refresh: d.refresh_token || old.refresh, exp: Date.now() + (d.expires_in || 3600) * 1000 }));
  return true;
}
async function accessToken(env) {
  let t = JSON.parse(await env.KV.get('oa_tok') || 'null');
  if (!t) throw new Error('not connected');
  if (t.exp - Date.now() < 120000) {
    if (!t.refresh || !await tokenCall(env, { grant_type: 'refresh_token', refresh_token: t.refresh })) throw new Error('refresh failed');
    t = JSON.parse(await env.KV.get('oa_tok'));
  }
  return t.access;
}
async function rpc(h, msg) {
  const r = await fetch(MCP, { method: 'POST', headers: h, body: JSON.stringify(msg) });
  const text = await r.text();
  if (!r.ok && r.status !== 202) throw new Error('mcp ' + r.status);
  let out = null;
  if ((r.headers.get('content-type') || '').includes('event-stream')) {
    for (const line of text.split('\n')) if (line.startsWith('data:')) { try { const j = JSON.parse(line.slice(5)); if (j.id === msg.id) out = j; } catch (e) {} }
  } else if (text) { try { out = JSON.parse(text); } catch (e) {} }
  return { r, out };
}
async function tool(env, name, args) {
  const h = { Authorization: 'Bearer ' + await accessToken(env), 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' };
  const init = await rpc(h, { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'bloomy-site', version: '1' } } });
  const sid = init.r.headers.get('mcp-session-id'); if (sid) h['Mcp-Session-Id'] = sid;
  h['MCP-Protocol-Version'] = init.out?.result?.protocolVersion || '2025-06-18';
  await rpc(h, { jsonrpc: '2.0', method: 'notifications/initialized' });
  const { out } = await rpc(h, { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name, arguments: args } });
  const res = out?.result;
  if (!res || res.isError) throw new Error('tool ' + (res?.content?.[0]?.text || out?.error?.message || 'error').slice(0, 120));
  if (res.structuredContent) return res.structuredContent;
  for (const c of res.content || []) if (c.type === 'text') { try { return JSON.parse(c.text); } catch (e) {} }
  return {};
}

// the same flowers and wrap always give the same key, so a photo made once can be shown again for free
const imgKey = b => Object.entries(b.counts || {}).filter(([id, n]) => FLOWERS[id] && (n | 0) > 0).map(([id, n]) => `${id}.${Math.min(60, n | 0)}`).sort().join(',') + '~' + (WRAPS[b.wrap] ? b.wrap : 'kraft');
async function lookup(b, env, cors) {
  const url = env.KV && imgKey(b).length > 8 ? await env.KV.get('img:' + imgKey(b)) : null;
  return new Response(JSON.stringify({ url: url || null }), { headers: { ...cors, 'Content-Type': 'application/json' } });
}
async function image(b, env, cors, req) {
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
  if (!env.KV) return json({ error: 'off' }, 503);
  const items = Object.entries(b.counts || {}).filter(([id, n]) => FLOWERS[id] && n > 0).map(([id, n]) => `exactly ${Math.min(60, n | 0)} ${FLOWERS[id]}`);
  if (!items.length) return json({ error: 'empty' }, 400);
  const key = imgKey(b), have = await env.KV.get('img:' + key);
  if (have) return json({ url: have, cached: true });
  const day = today(), ip = req.headers.get('CF-Connecting-IP') || 'x';
  const nDay = +(await env.KV.get('n:' + day) || 0), nIp = +(await env.KV.get(`ip:${day}:${ip}`) || 0);
  if (nIp >= LIMIT_IP) return json({ error: 'limit' }, 429);
  if (nDay >= LIMIT_DAY) return json({ error: 'day' }, 429);
  try {
    const acc = await tool(env, 'openart_account_get', {});
    if ((acc?.credits ?? 0) < MIN_CREDITS) return json({ error: 'credits' }, 503);
    const wrap = WRAPS[b.wrap] || WRAPS.kraft;
    const ref = /^(pink|red|white|sunny|mix)-[sml]-(kraft|blush|white|clear)$/.test(b.ref || '') ? b.ref : 'pink-m-kraft';
    const prompt = 'Use the reference photo only as the style guide: the same kind of real hand-tied florist bouquet, the same soft studio background, camera angle, lighting and natural phone-photo realism. ' +
      `Make the bouquet out of ${items.join(', ')}, and nothing else: no other flower types. Wrapped in ${wrap}, tied with a thin ribbon. ` +
      'Every flower head clearly visible and countable. Realistic photo, not illustrated, no text, no watermark, no people except possibly a hand holding it.';
    const g = await tool(env, 'openart_generate_image', { model: 'nano-banana-2', mode: 'image2image', projectId: PROJECT, folderId: FOLDER,
      params: { prompt, aspectRatio: '3:4', resolution: '1K', imageCount: 1, visualReferences: [{ type: 'image', id: 'style-ref', label: 'style reference', url: `https://bloomyflowers.github.io/assets/bouquets/${ref}.webp` }] } });
    if (!g?.historyId) return json({ error: 'busy' }, 503);
    await env.KV.put('n:' + day, String(nDay + 1), { expirationTtl: 172800 });
    await env.KV.put(`ip:${day}:${ip}`, String(nIp + 1), { expirationTtl: 172800 });
    await env.KV.put('job:' + g.historyId, key, { expirationTtl: 86400 });
    return json({ job: g.historyId, left: LIMIT_IP - nIp - 1 });
  } catch (e) { const why = String(e.message || e).slice(0, 80); return json({ error: /not connected|refresh failed/.test(why) ? 'off' : 'busy', why }, 503); }
}
async function poll(id, env, cors) {
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
  const key = /^[A-Za-z0-9_-]{8,48}$/.test(id) && env.KV ? await env.KV.get('job:' + id) : null;
  if (!key) return json({ error: 'unknown' }, 404);
  try {
    const c = await tool(env, 'openart_creation_get', { historyId: id });
    if (c.status === 'COMPLETED') {
      const url = (c.resources || []).map(r => r.url).find(u => /^https:\/\/cdn\.openart\.ai\//.test(u || ''));
      if (url && key.includes('~')) await env.KV.put('img:' + key, url); // kept for the next person who builds the same bouquet
      return json(url ? { url } : { error: 'failed' });
    }
    if (c.status === 'FAILED' || c.status === 'CANCELLED') return json({ error: 'failed' });
    return json({ pending: true });
  } catch (e) { return json({ pending: true }); }
}
