/* Bloomy — AI flower advisor ("העוזרת"): a short chat that asks what the customer needs and
   recommends real bouquets from BLOOMY.products (or a builder style), then hands off to WhatsApp.
   Runs on Google Gemini's free tier through a small Cloudflare Worker that keeps the key secret
   (worker/bloomy-ai.js). If it fails or the free quota runs out, the chat points to WhatsApp.
   Open it with any element that has [data-ai-open]. */
(() => {
  'use strict';
  const D = window.BLOOMY;
  if (!D) return;
  const API = 'https://bloomy-ai.dorbd4444-dc4.workers.dev/'; // the Cloudflare Worker that holds the Gemini key (worker/bloomy-ai.js). Empty = chat hidden.
  if (!API) { document.querySelectorAll('[data-ai-open]').forEach(el => (el.closest('.ai-entry') || el).hidden = true); return; }
  const MAX_TURNS = 14; // per visit, keeps one visitor from using up the free quota
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const count = (path, title) => { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path, title: title || path, event: true }); } catch (e) {} };
  const byId = Object.fromEntries(D.flowers.map(f => [f.id, f]));
  const quote = c => Object.entries(c).reduce((a, [id, n]) => a + (byId[id]?.rate || 0) * n, 0);
  const presetLink = k => 'build.html#d=' + Object.entries(D.presets[k].counts).map(([id, n]) => id + '.' + n).join(',') + '~kraft~7';
  const waUrl = text => `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(text)}`;

  /* what the assistant knows: only real bouquets, prices and policies from the site */
  const SYSTEM = [
    'את העוזרת הדיגיטלית של Bloomy, סטודיו קטן לזרים בעבודת יד מקיבוץ כפר מסריק.',
    'המטרה: להבין בעדינות מה הלקוח צריך (למי הזר, לאיזו הזדמנות, אילו צבעים או פרחים אוהבים, תקציב) ולהמליץ על זר אחד או שניים שמתאימים.',
    '',
    'כללים:',
    '- עברית חמה ופשוטה. תשובות קצרות: עד 2–3 משפטים. שאלה אחת בכל פעם. פנייה ברבים (אתם) או ניטרלית.',
    '- אחרי 2–4 שאלות לכל היותר, תמליצי. אם הלקוח כבר יודע מה הוא רוצה, תמליצי מיד.',
    '- ההמלצה חייבת להתאים למה שביקשו: צבעים, פרחים ותקציב. אל תמליצי על זר בצבע אחר ממה שביקשו. אם אין זר מוכן שמתאים, או שיש רק אחד, תציעי גם בנייה עצמית בסגנון המתאים.',
    '- אפשר להסביר במשפט קצר למה הזר מתאים.',
    '- ממליצים רק על הזרים שברשימה למטה, בשם ובמחיר המדויקים, או על בנייה עצמית. אסור להמציא זרים, פרחים, מבצעים, הנחות, כרטיסי ברכה, אגרטלים, מתנות או שירותים אחרים.',
    '- אל תבטיחי זמינות, תאריך או שעת משלוח. הפרחים משתנים לפי העונה והזמינות, והזר יכול להיות קצת שונה מהתמונה.',
    '- משלוחים: לחיפה, נהריה והקריות. מחיר המשלוח לפי מרחק ומאושר בוואטסאפ. איסוף עצמי מכפר מסריק בחינם, בתיאום.',
    '- תשלום: בביט או במזומן. את הפרטים סוגרים בוואטסאפ. אין תשלום באתר.',
    '- אל תבקשי שם, טלפון, כתובת או כל פרט אישי. את זה שולחים בוואטסאפ.',
    '- על שאלות שלא קשורות לפרחים ולזרים, תחזירי בנימוס לנושא.',
    '- אם לא בטוחה במשהו, תגידי שבוואטסאפ ישמחו לענות.',
    '',
    'סימון המלצות (חובה כשממליצים, כל סימון בשורה נפרדת בסוף התשובה):',
    '- זר מוכן: [[זר:מספר]] — עד שני זרים.',
    '- בנייה עצמית בסגנון מוכן: [[בנייה:מפתח]] — אחד מהמפתחות ברשימה.',
    '- ובכל המלצה גם: [[סיכום: משפט קצר על מה הלקוח מחפש, למשל "זר ליום הולדת לאמא, אוהבת לבן, עד 150 ₪"]]',
    '',
    'הזרים המוכנים (מספר · שם · מחיר · תיאור):',
    ...D.products.map(p => `${p.id} · ${p.name} · ${p.price} ₪ · צבע עיקרי: ${{ pink: 'ורוד', white: 'לבן', yellow: 'צהוב' }[p.tone] || p.tone} · ${p.long}`),
    '',
    `בנייה עצמית באתר: בוחרים פרחים ועטיפה ורואים את הזר נבנה. מינימום ${D.customMinimum} ₪. מחיר לגבעול: ` +
      D.flowers.filter(f => f.rate).map(f => `${f.name} ${f.rate} ₪`).join(', ') + '.',
    'סגנונות מוכנים לבנייה עצמית (מפתח · שם · מחיר משוער):',
    ...Object.entries(D.presets).map(([k, p]) => `${k} · ${p.label} · ${quote(p.counts)} ₪`)
  ].join('\n');

  /* ---------- UI ---------- */
  const dlg = document.createElement('dialog');
  dlg.className = 'ai';
  dlg.setAttribute('aria-label', 'התייעצות עם העוזרת');
  dlg.innerHTML = `<div class="ai-box">
    <header class="ai-top"><span class="ai-av" aria-hidden="true"><img src="assets/flowers/gerbera.webp" alt="" width="52" height="52"></span><div><b>העוזרת של Bloomy</b><small>עוזרת AI · עוזרת לבחור זר</small></div>
      <button type="button" class="ai-x" aria-label="סגירה">✕</button></header>
    <div class="ai-log" id="ai-log" aria-live="polite"></div>
    <div class="ai-chips" id="ai-chips"></div>
    <form class="ai-form" id="ai-form"><input id="ai-in" type="text" autocomplete="off" maxlength="400" placeholder="כתבו כאן…" aria-label="ההודעה שלכם"><button type="submit" aria-label="שליחה">➤</button></form>
    <p class="ai-fine">עוזרת AI של Google, ויכולה לטעות. המחיר והזמינות הסופיים נסגרים בוואטסאפ. בלי פרטים אישיים כאן, בבקשה.</p>
  </div>`;
  document.body.append(dlg);
  const log = dlg.querySelector('#ai-log'), chips = dlg.querySelector('#ai-chips'), form = dlg.querySelector('#ai-form'), input = dlg.querySelector('#ai-in');
  let history = [], busy = false, turns = 0, summary = '', started = false;
  try { turns = +sessionStorage.getItem('bloomy-ai-turns') || 0; } catch (e) {}

  const scroll = () => { log.scrollTop = log.scrollHeight; };
  function bubble(who, html) { const d = document.createElement('div'); d.className = 'ai-msg ' + who; d.innerHTML = html; log.append(d); scroll(); return d; }
  function setChips(list) { chips.innerHTML = list.map(t => `<button type="button">${esc(t)}</button>`).join(''); chips.hidden = !list.length; }
  const fmt = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');

  function orderText(name, price) {
    return [`היי Bloomy, התייעצתי עם העוזרת באתר ואשמח להזמין את *${name}*${price ? ` (${price} ₪)` : ''} 💐`,
      ...(summary ? ['', `📝 מה חיפשתי: ${summary}`] : []), '', '📅 תאריך:', '🚚 משלוח לכתובת / איסוף עצמי:'].join('\n');
  }
  function cards(tags) {
    const out = [];
    for (const t of tags.zer) {
      const p = D.products.find(x => x.id === t); if (!p) continue;
      out.push(`<div class="ai-card"><img src="assets/photos/${p.img}.webp?v=2" alt="${esc(p.short)}" loading="lazy">
        <div><b>${esc(p.name)}</b><span>${p.price} ₪ · ${esc(p.short)}</span>
        <a class="ai-wa" href="${waUrl(orderText(p.name, p.price))}" target="_blank" rel="noopener" data-ai-order="${p.img}">להזמנה בוואטסאפ</a></div></div>`);
    }
    for (const k of tags.build) {
      const pr = D.presets[k]; if (!pr) continue;
      out.push(`<div class="ai-card build"><span class="ai-bi" aria-hidden="true"><img src="assets/bouquets/pink-m-kraft.webp" alt="" width="120" height="160"></span>
        <div><b>בונים לבד: ${esc(pr.label)}</b><span>בערך ${quote(pr.counts)} ₪ · אפשר לשנות כל פרח</span>
        <a class="ai-go" href="${presetLink(k)}" data-ai-build="${k}">לבנות את הזר ←</a></div></div>`);
    }
    return out.join('');
  }
  function parse(text) {
    const tags = { zer: [], build: [] };
    text = text.replace(/\[\[\s*זר\s*:\s*(\d+)\s*\]\]/g, (_, n) => { tags.zer.push(+n); return ''; })
      .replace(/\[\[\s*בנייה\s*:\s*([a-z]+)\s*\]\]/gi, (_, k) => { tags.build.push(k.toLowerCase()); return ''; })
      .replace(/\[\[\s*סיכום\s*:\s*([^\]]+)\]\]/g, (_, s) => { summary = s.trim().slice(0, 160); return ''; })
      .replace(/\[\[[^\]]*\]\]/g, '').trim();
    tags.zer = [...new Set(tags.zer)].slice(0, 2); tags.build = [...new Set(tags.build)].slice(0, 1);
    return { text, tags };
  }
  function fallback(msg) {
    bubble('bot', `${esc(msg)}<br><a class="ai-wa" href="${waUrl('היי Bloomy, הגעתי מהאתר ואשמח לעזרה בבחירת זר 🌸' + (summary ? '\n📝 ' + summary : ''))}" target="_blank" rel="noopener" data-ai-order="fallback">לשאול אותנו בוואטסאפ</a>`);
  }

  // streams the answer: onText gets the text so far, so the words show up as they are written
  async function ask(onText) {
    let acc = '';
    try {
      const ctl = new AbortController(); let to = setTimeout(() => ctl.abort(), 40000);
      const r = await fetch(API, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ system: SYSTEM, contents: history, stream: true }) });
      if (!r.ok) { clearTimeout(to); return null; }
      if (!(r.headers.get('content-type') || '').includes('ndjson') || !r.body) { clearTimeout(to); const d = await r.json(); return (d && d.text) || null; }
      const reader = r.body.getReader(), dec = new TextDecoder(); let buf = '';
      while (true) {
        const { value, done } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true });
        let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); if (line.trim()) { try { acc += JSON.parse(line); } catch (e) {} } }
        if (acc && onText) onText(acc);
      }
      clearTimeout(to);
      return acc.trim() || null;
    } catch (e) { return acc.trim() || null; }
  }
  // while streaming: hide finished tags and a tag that is still being written
  const live = t => t.replace(/\[\[[^\]]*\]\]/g, '').replace(/\[\[[^\]]*$/, '').replace(/\[$/, '').trim();

  async function send(text) {
    text = String(text || '').trim(); if (!text || busy) return;
    if (turns >= MAX_TURNS) { fallback('הגענו לסוף השיחה כאן 🙂 נשמח להמשיך איתכם בוואטסאפ.'); return; }
    busy = true; setChips([]); input.value = '';
    bubble('me', esc(text));
    history.push({ role: 'user', parts: [{ text }] });
    turns++; try { sessionStorage.setItem('bloomy-ai-turns', turns); } catch (e) {}
    count('ai-message', 'עוזרת AI: הודעה');
    const typing = bubble('bot typing', '<i></i><i></i><i></i>');
    let liveB = null;
    const onText = t => { const v = live(t); if (!v) return; if (!liveB) { typing.remove(); liveB = bubble('bot', ''); } liveB.innerHTML = fmt(v);
      if (liveB.offsetHeight < log.clientHeight * .7) scroll(); };
    let raw = await ask(onText);
    for (const wait of [1500, 4000]) { if (raw) break; await new Promise(res => setTimeout(res, wait)); raw = await ask(onText); } // quiet retries
    typing.remove(); if (liveB) liveB.remove();
    if (!raw) { history.pop(); turns--; input.value = text; fallback('אני עמוסה כרגע ולא מצליחה לענות 🙈 אפשר לנסות שוב עוד רגע, או לשאול אותנו ישר בוואטסאפ.'); busy = false; return; }
    history.push({ role: 'model', parts: [{ text: raw }] });
    const { text: clean, tags } = parse(raw);
    const c = cards(tags);
    const b = bubble('bot', fmt(clean) + (c ? `<div class="ai-cards">${c}</div>` : ''));
    if (b.offsetHeight > log.clientHeight * .7) log.scrollTop = b.offsetTop - log.offsetTop - 8; // long answer: show its start
    if (c) { count('ai-recommend', 'עוזרת AI: המלצה'); setChips(['עוד אפשרות', 'משהו זול יותר', 'איך מזמינים?']); }
    busy = false; if (matchMedia('(hover: hover)').matches) input.focus();
  }

  function open() {
    count('ai-open', 'עוזרת AI: פתיחה');
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    document.documentElement.classList.add('ai-on');
    if (!started) {
      started = true;
      bubble('bot', 'היי! אני העוזרת של Bloomy 🌸 אשמח לעזור לבחור זר. למי הזר?');
      setChips(['לאמא', 'לאהבה שלי', 'לחבר או חברה', 'לעצמי', 'ליום הולדת', 'עוד לא יודע/ת']);
    }
    setTimeout(() => { if (matchMedia('(hover: hover)').matches) input.focus(); }, 60);
  }
  function close() { dlg.close ? dlg.close() : dlg.removeAttribute('open'); }
  dlg.addEventListener('close', () => document.documentElement.classList.remove('ai-on'));
  dlg.querySelector('.ai-x').addEventListener('click', close);
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  form.addEventListener('submit', e => { e.preventDefault(); send(input.value); });
  chips.addEventListener('click', e => { const b = e.target.closest('button'); if (b) send(b.textContent); });
  log.addEventListener('click', e => {
    const a = e.target.closest('[data-ai-order],[data-ai-build]'); if (!a) return;
    if (a.dataset.aiOrder) count('ai-order-' + a.dataset.aiOrder, 'עוזרת AI: הזמנה בוואטסאפ');
    else count('ai-build-' + a.dataset.aiBuild, 'עוזרת AI: מעבר לבנייה');
  });
  document.addEventListener('click', e => { const b = e.target.closest('[data-ai-open]'); if (b) { e.preventDefault(); open(); } });
  window.BloomyAI = { open };
})();
