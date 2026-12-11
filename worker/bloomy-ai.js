// Bloomy AI — Cloudflare Worker that keeps the Gemini key secret.
// The site sends the chat; this adds the key (stored as the secret GEMINI_KEY) and forwards it to Google.
// Only the Bloomy sites may use it, and every request is capped in size.
const ALLOWED = ['https://bloomyflowers.github.io', 'https://dorb1234.github.io'];
const MODELS = ['gemini-3.5-flash', 'gemini-flash-latest', 'gemini-flash-lite-latest'];
const IMAGE_MODELS = ['gemini-3.1-flash-image', 'gemini-2.5-flash-image', 'gemini-3.1-flash-lite-image'];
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
    const origin = req.headers.get('Origin') || '';
    const ok = ALLOWED.includes(origin);
    const cors = { 'Access-Control-Allow-Origin': ok ? origin : ALLOWED[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers: cors });
    if (req.method !== 'POST' || !ok) return new Response('forbidden', { status: 403, headers: cors });

    let body;
    try { body = await req.json(); } catch (e) { return new Response('bad request', { status: 400, headers: cors }); }
    if (body.bouquet) return image(body.bouquet, env, cors);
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
          body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig: { temperature: 0.6, maxOutputTokens: 4096 } })
        });
        if (!r.ok) { await new Promise(res => setTimeout(res, r.status === 429 ? 150 : 900)); continue; }
        const d = await r.json();
        const text = (d?.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
        if (text) return new Response(JSON.stringify({ text }), { headers: { ...cors, 'Content-Type': 'application/json' } });
      } catch (e) { /* try the next model */ }
    }
    return new Response(JSON.stringify({ error: 'busy' }), { status: 503, headers: { ...cors, 'Content-Type': 'application/json' } });
  }
};

async function image(b, env, cors) {
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
  const items = Object.entries(b.counts || {}).filter(([id, n]) => FLOWERS[id] && n > 0).map(([id, n]) => `${Math.min(60, n | 0)} ${FLOWERS[id]}`);
  if (!items.length) return json({ error: 'empty' }, 400);
  const wrap = WRAPS[b.wrap] || WRAPS.kraft;
  const prompt = `A realistic product photo of one hand-tied florist bouquet made of exactly: ${items.join(', ')}. ` +
    `Wrapped in ${wrap}, tied with a ribbon. Nothing else in the bouquet: no extra flower types. ` +
    'Plain soft dusty-pink studio backdrop, soft daylight, centered, the whole bouquet visible, vertical 3:4 photo. No text, no people, no vase.';
  let last = 0;
  for (const m of IMAGE_MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '3:4' } } })
      });
      last = r.status;
      if (!r.ok) continue;
      const d = await r.json();
      const img = (d?.candidates?.[0]?.content?.parts || []).find(p => p.inlineData);
      if (img) return json({ image: img.inlineData.data, mime: img.inlineData.mimeType || 'image/png', model: m });
    } catch (e) {}
  }
  // free fallback: Cloudflare Workers AI (FLUX schnell), included in the free daily allowance
  if (env.AI) {
    try {
      const out = await env.AI.run('@cf/black-forest-labs/flux-1-schnell', { prompt, steps: 6 });
      if (out && out.image) return json({ image: out.image, mime: 'image/jpeg', model: 'flux-1-schnell' });
    } catch (e) { last = String(e.message || e).slice(0, 120); }
  }
  return json({ error: 'busy', status: last }, 503);
}
