// Bloomy AI — Cloudflare Worker that keeps the Gemini key secret.
// The site sends the chat; this adds the key (stored as the secret GEMINI_KEY) and forwards it to Google.
// Only the Bloomy sites may use it, and every request is capped in size.
const ALLOWED = ['https://bloomyflowers.github.io', 'https://dorb1234.github.io'];
const MODELS = ['gemini-3.5-flash', 'gemini-flash-latest', 'gemini-flash-lite-latest'];

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const ok = ALLOWED.includes(origin);
    const cors = { 'Access-Control-Allow-Origin': ok ? origin : ALLOWED[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers: cors });
    if (req.method !== 'POST' || !ok) return new Response('forbidden', { status: 403, headers: cors });

    let body;
    try { body = await req.json(); } catch (e) { return new Response('bad request', { status: 400, headers: cors }); }
    const system = String(body.system || '').slice(0, 12000);
    const contents = (Array.isArray(body.contents) ? body.contents : []).slice(-30).map(m => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(m?.parts?.[0]?.text || '').slice(0, 1500) }]
    }));
    if (!contents.length) return new Response('bad request', { status: 400, headers: cors });

    for (const m of [...MODELS, ...MODELS]) { // a second round if Google is momentarily busy
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY },
          body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig: { temperature: 0.6, maxOutputTokens: 2048 } })
        });
        if (!r.ok) { await new Promise(res => setTimeout(res, 400)); continue; }
        const d = await r.json();
        const text = (d?.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
        if (text) return new Response(JSON.stringify({ text }), { headers: { ...cors, 'Content-Type': 'application/json' } });
      } catch (e) { /* try the next model */ }
    }
    return new Response(JSON.stringify({ error: 'busy' }), { status: 503, headers: { ...cors, 'Content-Type': 'application/json' } });
  }
};
