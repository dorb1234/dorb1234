/* Bloomy — bouquet studio page (build.html) */
(() => {
  'use strict';
  const D = window.BLOOMY;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const money = n => `${Math.round(n).toLocaleString('he-IL')} ₪`;
  const byId = Object.fromEntries(D.flowers.map(f => [f.id, f]));
  const blank = () => Object.fromEntries(D.flowers.map(f => [f.id, 0]));
  const wrapNames = { kraft: 'נייר קראפט', blush: 'ורוד עדין', white: 'לבן', clear: 'שקוף' };
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  const GA = false, GV = {}; // the giveaway ended; regular ordering only
  const gaEnd = new Date(GV.ends || 0).getTime(), gaOpen = () => Date.now() < gaEnd;
  const KEY = GA ? 'bloomy-builder-ga' : 'bloomy-builder';
  const MAX = D.maxStems, CAP = GA ? (GV.maxValue || 150) : Infinity;
  if (GA) document.body.classList.add('ga');
  let counts = blank();
  const saved = load(KEY, null);
  if (saved) for (const k in saved) if (k in counts) counts[k] = Math.max(0, Math.min(60, saved[k] | 0));
  let wrap = 'kraft'; try { const w = localStorage.getItem('bloomy-wrap'); if (wrapNames[w]) wrap = w; } catch (e) {}
  let seed = 7, step = 0, lastAdded = null, picked = null; // picked: the flower the customer added last (kept in the second suggestion)
  // a design link (#d=gerbera.5,rose.2~kraft~7) reopens exactly that bouquet: used to show "what was ordered"
  const design = () => D.flowers.filter(f => counts[f.id]).map(f => f.id + '.' + counts[f.id]).join(',') + '~' + wrap + '~' + seed;
  { const hd = /[#&]d=([^&]+)/.exec(location.hash);
    if (hd) try { const [fl, w, s] = decodeURIComponent(hd[1]).split('~'); counts = blank();
      (fl || '').split(',').forEach(p => { const [id, n] = p.split('.'); if (id in counts) counts[id] = Math.max(0, Math.min(60, n | 0)); });
      if (wrapNames[w]) wrap = w; if (+s > 0) seed = +s | 0; } catch (e) {} }
  const history = [];

  const quote = c => Object.entries(c).reduce((a, [id, n]) => a + (byId[id]?.rate || 0) * n, 0);
  const stems = c => Object.values(c).reduce((a, b) => a + b, 0);
  // giveaway: quietly keep the bouquet under the cap (most expensive blooms go first)
  function trim(c) {
    const r = { ...c }; let guard = 300;
    while (quote(r) > CAP && guard--) {
      const ids = Object.keys(r).filter(k => r[k] > 0).sort((a, b) => (r[b] > 1) - (r[a] > 1) || byId[b].rate - byId[a].rate);
      if (!ids.length) break; r[ids[0]]--;
    }
    return r;
  }
  const full = () => { toast('הזר מלא. אפשר להוריד פרח כדי להחליף'); const el = document.getElementById('b-note'); if (el) { el.textContent = 'הזר מלא'; el.classList.add('ok'); } };
  const unitTxt = (f, n) => f.unit === 'ענף' ? (n === 1 ? 'ענף אחד' : n + ' ענפים') : (n === 1 ? 'גבעול אחד' : n + ' גבעולים');
  if (GA) counts = trim(counts);

  /* ---------- toast ---------- */
  let tt;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2600); }

  /* ---------- flower images ---------- */
  const leaf = '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 58 C10 40 8 18 30 2 C52 18 50 40 30 58Z" fill="#5f8a4d"/><path d="M30 56 L30 6" stroke="#3f6b33" stroke-width="2" fill="none"/></svg>';
  const pic = f => f.leaf ? leaf : `<img src="assets/flowers/${f.img}.webp" alt="" loading="lazy" draggable="false"${f.filter ? ` style="filter:${f.filter}"` : ''}>`;

  /* ---------- tray ---------- */
  const groups = [...new Set(D.flowers.map(f => f.group))];
  let tab = groups[0];
  $('#ftabs').innerHTML = groups.map(g => `<button type="button" class="chip small${g === tab ? ' on' : ''}" role="tab" aria-selected="${g === tab}" data-tab="${g}">${g}</button>`).join('');
  $('#tray').innerHTML = D.flowers.map(f => `
    <div class="b-flower" data-f="${f.id}" data-group="${f.group}">
      <button type="button" class="b-add" data-step="1" aria-label="הוספת ${f.name}">${pic(f)}<span class="b-count" aria-hidden="true">0</span></button>
      <strong>${f.name}</strong>
      <div class="b-step"><button type="button" data-step="-1" aria-label="הפחתת ${f.name}">−</button><output>0</output><button type="button" data-step="1" aria-label="הוספת ${f.name}">+</button></div>
    </div>`).join('');
  function showTab(g) {
    tab = g;
    $$('#ftabs .chip').forEach(c => { c.classList.toggle('on', c.dataset.tab === g); c.setAttribute('aria-selected', String(c.dataset.tab === g)); });
    $$('.b-flower').forEach(el => { el.hidden = el.dataset.group !== g; });
    $('#tray').scrollTop = 0; $('#tray').scrollLeft = 0;
  }
  $('#ftabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) showTab(b.dataset.tab); });
  showTab(tab);

  $('#tray').addEventListener('click', e => {
    const b = e.target.closest('[data-step]'); if (!b) return;
    const id = b.closest('[data-f]').dataset.f, d = +b.dataset.step;
    if (d > 0 && stems(counts) >= MAX) { toast(`עד ${MAX} גבעולים בזר`); return; }
    if (d > 0 && quote(counts) + byId[id].rate > CAP) { full(); return; }
    const n = Math.max(0, Math.min(60, counts[id] + d)); if (n === counts[id]) return;
    const was = compatible(counts), next = { ...counts, [id]: n };
    if (d > 0 && was && !compatible(next) && onlyPhoto) { toast(`ל${byId[id].name} אין תמונה בשילוב הזה. כבו את "רק פרחים עם תמונה" כדי להוסיף`); return; }
    remember(); counts[id] = n; lastAdded = d > 0 ? id : null; if (d > 0 && !FILL.includes(id)) picked = id; update();
  });

  /* ---------- quick starts ---------- */
  $('#presets').innerHTML = Object.entries(D.presets).map(([k, p]) => `<button type="button" class="chip small" data-preset="${k}">${p.label}</button>`).join('') +
    '<button type="button" class="chip small surprise" id="b-surprise">הרכב אקראי</button>';
  $('#presets').addEventListener('click', e => {
    if (e.target.closest('#b-surprise')) { surprise(); return; }
    const b = e.target.closest('[data-preset]'); if (!b) return;
    remember(); counts = trim({ ...blank(), ...D.presets[b.dataset.preset].counts }); seed++; lastAdded = '*'; picked = null; update();
  });
  function surprise() {
    const keys = Object.keys(D.palettes), pal = D.palettes[keys[(Math.random() * keys.length) | 0]];
    const c = blank();
    pal.filter(id => !byId[id].filler).sort(() => Math.random() - .5).slice(0, 2 + (Math.random() * 2 | 0))
      .forEach((id, i) => { c[id] = (i ? 2 : 4) + (Math.random() * 3 | 0); });
    if (pal.includes('gypsophila')) c.gypsophila = 2 + (Math.random() * 2 | 0);
    if (pal.includes('greenery')) c.greenery = 2;
    remember(); counts = trim(c); seed++; lastAdded = '*'; picked = null; update();
  }

  /* ---------- tools ---------- */
  /* empty-state coach: one tap to a ready start, or a nudge toward the flower tray */
  $('#stage-empty').addEventListener('click', e => {
    const b = e.target.closest('[data-coach]'); if (!b) return;
    if (b.dataset.coach === 'pink') { const p = $('#presets [data-preset="pink"]'); if (p) p.click(); return; }
    const tray = $('#tray'); tray.scrollIntoView({ behavior: 'smooth', block: 'end' });
    tray.classList.remove('nudge'); void tray.offsetWidth; tray.classList.add('nudge');
  });
  function remember() { history.push({ ...counts }); if (history.length > 40) history.shift(); }
  $('#b-undo').addEventListener('click', () => { if (history.length) { counts = history.pop(); update(); } });
  $('#b-shuffle').addEventListener('click', () => { seed++; draw(); });
  $('#b-clear').addEventListener('click', () => { if (!stems(counts)) return; remember(); counts = blank(); update(); toast('הזר נוקה. אפשר לבטל'); });

  /* ---------- wrap ---------- */
  $$('[name=wrap]').forEach(r => {
    r.checked = r.value === wrap;
    r.addEventListener('change', () => { wrap = r.value; try { localStorage.setItem('bloomy-wrap', wrap); } catch (e) {} draw(); summary(); aiSync(); });
  });

  /* ---------- steps ---------- */
  const nextLabels = GA ? ['לבחירת עטיפה', 'למי הזר?', 'שליחה בוואטסאפ'] : ['לבחירת עטיפה', 'לסיום', 'שליחת הזר בוואטסאפ'];
  const enough = () => GA ? stems(counts) >= (GV.minStems || 5) : quote(counts) >= D.customMinimum;
  function go(n) {
    if (n > 0 && !enough()) {
      note(true);
      toast(GA ? `בחרו לפחות ${GV.minStems || 5} גבעולים כדי להמשיך` : `הוסיפו עוד פרחים ב־${D.customMinimum - quote(counts)} ₪ כדי להמשיך`);
      n = 0;
    }
    step = n;
    $$('.b-pane').forEach(p => { p.hidden = +p.dataset.pane !== n; });
    $$('.b-steps [data-go]').forEach(b => { const on = +b.dataset.go === n; b.classList.toggle('on', on); b.classList.toggle('done', +b.dataset.go < n); b.setAttribute('aria-selected', String(on)); });
    $('#b-prev').hidden = n === 0;
    $('#b-next span').textContent = nextLabels[n];
    $('#b-next i').textContent = n === 2 ? '' : '←';
    if (n === 2) summary();
    const bl = $('#b-later'); if (bl) bl.hidden = n !== 2;
  }
  $('.b-steps').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go); });
  $('#b-prev').addEventListener('click', () => go(step - 1));
  $('#b-next').addEventListener('click', () => { if (step < 2) go(step + 1); else sendOrder(); });

  /* ---------- summary & cart ---------- */
  function summary() {
    const rows = D.flowers.filter(f => counts[f.id]).map(f => `<li><span class="b-sum-pic">${pic(f)}</span><span>${f.name}</span><b>${unitTxt(f, counts[f.id])}</b></li>`);
    rows.push(`<li><span class="b-sum-pic"><i class="wk ${wrap}"></i></span><span>עטיפה</span><b>${wrapNames[wrap]}</b></li>`);
    if (!GA) rows.push(`<li class="total"><span></span><span>מחיר הזר</span><b>${money(quote(counts))}</b></li>`);
    $('#summary').innerHTML = rows.join('');
    aiSync();
  }

  /* ---------- realistic AI photo of this exact selection (OpenArt, on the shop's credits) ----------
     Shown in the big frame, labeled as an AI illustration. A photo someone already made for the same
     flowers and wrap is kept on the server and shown again, at no cost. The server caps new images per day. */
  const AI_API = 'https://bloomy-ai.dorbd4444-dc4.workers.dev/';
  let aiImg = null, aiFor = '', aiBusy = false, aiOn = null, aiShared = false, aiLookT = 0, aiLooked = '';
  const dkey = () => design().replace(/~\d+$/, ''); // the flowers and the wrap, not the arrangement
  const aiHas = () => !!aiImg && aiFor === dkey();
  const track = (path, title) => { try { window.goatcounter && window.goatcounter.count({ path, title, event: true }); } catch (e) {} };
  const sel = () => ({ counts: Object.fromEntries(Object.entries(counts).filter(([, n]) => n > 0)), wrap });
  const aiIdle = (msg = '') => `<button type="button" class="b-ai-go" id="b-ai-go"><span class="ai-long">ליצור תמונה מציאותית של הזר</span><span class="ai-short">תמונה מציאותית</span></button>
      <small>${msg || 'תמונת AI לפי הפרחים שבחרתם, מוכנה תוך כחצי דקה.'}</small>`;
  const aiDone = () => `<p class="b-ai-ok">✓ ${aiShared ? 'כבר יצרו תמונה לזר הזה, והיא מוצגת למעלה.' : 'התמונה מוכנה ומוצגת למעלה.'}</p>
      <small>המחשה שנוצרה ב־AI. מספר הפרחים והסידור יכולים להיות שונים מעט.</small>`;
  const aiPost = async body => { const r = await fetch(AI_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return r.json().catch(() => ({ error: 'busy' })); };
  // show the button only while the shop's OpenArt account is connected
  aiPost({ aiStatus: 1 }).then(d => { aiOn = !!d.on; aiSync(); }).catch(() => { aiOn = false; });
  function aiSync() {
    const box = $('#b-ai'); if (!box || !AI_API) return;
    // a bouquet that already has a real example photo does not need an AI one
    box.hidden = !aiOn || !stems(counts) || !!photoKey(); if (box.hidden || aiBusy) return;
    if (aiHas()) { box.innerHTML = aiDone(); return; }
    aiImg = null; aiFor = ''; box.innerHTML = aiIdle();
    // was this exact bouquet already photographed? (asked once per selection, after a short pause)
    const k = dkey(); if (k === aiLooked) return;
    clearTimeout(aiLookT);
    aiLookT = setTimeout(async () => {
      if (k !== dkey() || aiBusy) return; aiLooked = k;
      const d = await aiPost({ lookup: sel() }).catch(() => ({}));
      if (d && d.url && k === dkey() && !aiBusy) { aiImg = d.url; aiFor = k; aiShared = true; track('ai-photo-reuse', 'תמונת AI: הוצגה שוב'); view = 'photo'; photo(); aiSync(); }
    }, 500);
  }
  $('#b-ai') && $('#b-ai').addEventListener('click', async e => {
    if (!e.target.closest('#b-ai-go') || aiBusy) return;
    const box = $('#b-ai'), key = dkey();
    const near = photoKey() || (closest(counts) && photoKey(closest(counts).counts)) || 'pink-m-kraft';
    aiBusy = true; track('ai-photo-start', 'תמונת AI: התחלה');
    box.innerHTML = `<div class="b-ai-wait"><i aria-hidden="true"></i><p>יוצרים את התמונה של הזר שלכם…<br><small>זה לוקח בערך חצי דקה, אפשר להישאר כאן</small></p></div>`;
    let res;
    try {
      res = await aiPost({ bouquet: { ...sel(), ref: near } });
      for (let i = 0; res.job && i < 45; i++) {
        await new Promise(r => setTimeout(r, 4000));
        const q = await aiPost({ job: res.job }).catch(() => ({ pending: true }));
        if (!q.pending) { res = q; break; }
      }
    } catch (err) { res = { error: 'busy' }; }
    aiBusy = false;
    if (res && res.url && dkey() === key) {
      aiImg = res.url; aiFor = key; aiShared = !!res.cached; track(res.cached ? 'ai-photo-reuse' : 'ai-photo-done', 'תמונת AI: נוצרה');
      view = 'photo'; photo(); aiSync();
      return;
    }
    if (res && res.url) { aiSync(); return; } // they changed the bouquet while waiting
    const why = res && res.error;
    track('ai-photo-fail-' + (why || 'x'), 'תמונת AI: לא נוצרה');
    box.innerHTML = aiIdle(why === 'limit' ? 'הגעתם למספר התמונות להיום 🙂 אפשר לשלוח את הזר בוואטסאפ ונשמח לעזור.'
      : why === 'day' || why === 'credits' || why === 'off' ? 'יצירת תמונות לא זמינה כרגע. אפשר לשלוח את הזר בוואטסאפ ונשמח לעזור.'
      : 'משהו השתבש ביצירת התמונה. אפשר לנסות שוב.');
  });
  function sendOrder() {
    const total = quote(counts); if (total < D.customMinimum) { go(0); return; }
    const lines = [...D.flowers.filter(f => counts[f.id]).map(f => `• ${f.name}: ${unitTxt(f, counts[f.id])}`), `• עטיפה: ${wrapNames[wrap]}`,
      ...(aiHas() && !photoKey() ? [`• תמונת AI של הזר: ${aiImg}`] : [])];
    const msg = `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(['היי Bloomy, אשמח להזמין זר בבנייה עצמית:', '', ...lines, '', `מחיר הזר המשוער: ${total} ₪`, '', '🖼️ ההדמיה שלי: ' + location.origin + location.pathname + '#d=' + design()].join('\n'))}`;
    if (!window.BloomyOrder) { location.href = msg; return; }
    window.BloomyOrder.open({ title: 'זר בבנייה עצמית', price: total, priceNote: 'מחיר משוער', lines, link: location.origin + location.pathname + '#d=' + design(), track: 'builder' });
  }


  /* ---------- save for later: kept on this device, plus an optional WhatsApp / calendar reminder ---------- */
  const pad = n => String(n).padStart(2, '0');
  // the next Friday (and the one after); from Thursday evening on, "this Friday" is too close, so skip ahead
  function fridays() {
    const now = new Date(), d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let add = (5 - d.getDay() + 7) % 7; if (add < 2) add += 7;
    const f1 = new Date(d); f1.setDate(d.getDate() + add);
    const f2 = new Date(f1); f2.setDate(f1.getDate() + 7);
    return [f1, f2];
  }
  const dm = d => d.getDate() + '.' + (d.getMonth() + 1);
  function laterOpen() {
    const total = quote(counts); if (total < D.customMinimum) { if (mode !== 'quick') go(0); return; }
    const link = location.origin + location.pathname + '#d=' + design();
    const lines = [...D.flowers.filter(f => counts[f.id]).map(f => `• ${f.name}: ${unitTxt(f, counts[f.id])}`), `• עטיפה: ${wrapNames[wrap]}`];
    save('bloomy-later', { d: design(), total, t: Date.now() });
    track('save-later', 'שמירה לאחר כך: נפתח');
    const [f1, f2] = fridays();
    let when = 0;
    const old = $('.later-sheet'); if (old) old.remove();
    const el = document.createElement('div');
    el.className = 'later-sheet';
    el.innerHTML = `<div class="ls-card" role="dialog" aria-modal="true" aria-labelledby="ls-h">
      <button type="button" class="ls-x" aria-label="סגירה">×</button>
      <p class="ls-ok" id="ls-h">✓ הזר נשמר</p>
      <p class="ls-t">הוא שמור במכשיר הזה (${money(total)}), ויחכה לכם כשתחזרו לאתר.</p>
      <div class="ls-box">
        <p class="ls-h2">לשריין את הזר לשבוע הבא?</p>
        <p class="ls-t">משריינים עכשיו בהודעה בוואטסאפ, וקשת שומרת לכם את הזר. התשלום רק כשמאשרים, בביט או במזומן.</p>
        <div class="ls-when" role="radiogroup" aria-label="לאיזה יום">
          <button type="button" role="radio" aria-checked="true" data-w="0">שישי ${dm(f1)}</button>
          <button type="button" role="radio" aria-checked="false" data-w="1">שישי ${dm(f2)}</button>
        </div>
        <a class="ls-wa ls-res" target="_blank" rel="noopener">לשריין בוואטסאפ</a>
        <div class="ls-more"><a class="ls-rem" target="_blank" rel="noopener">רק תזכירו לי</a><span aria-hidden="true">·</span><button type="button" class="ls-cal">תזכורת ביומן</button></div>
      </div></div>`;
    document.body.appendChild(el);
    const res = el.querySelector('.ls-res'), rem = el.querySelector('.ls-rem');
    const waMsg = head => `https://wa.me/${D.whatsapp}?text=${encodeURIComponent([...head, '', ...lines, `מחיר משוער: ${total} ₪`, '', '🖼️ הזר שלי: ' + link].join('\n'))}`;
    const setWa = () => {
      const f = dm([f1, f2][when]);
      res.textContent = `לשריין לשישי ${f} בוואטסאפ`;
      res.href = waMsg([`היי Bloomy, אשמח לשריין את הזר הזה לשישי ${f} 📌`, '(את הפרטים והתשלום נסגור בהמשך)']);
      rem.href = waMsg([`היי Bloomy, בניתי זר באתר ואשמח שתזכירו לי לפני שישי ${f} 🔔`, '(עוד לא הזמנה)']);
    };
    setWa();
    requestAnimationFrame(() => el.classList.add('on'));
    const close = () => { el.classList.remove('on'); setTimeout(() => el.remove(), 250); };
    el.addEventListener('click', e => {
      if (e.target === el || e.target.closest('.ls-x')) return close();
      const w = e.target.closest('[data-w]');
      if (w) { when = +w.dataset.w; el.querySelectorAll('[data-w]').forEach(b => b.setAttribute('aria-checked', String(b === w))); setWa(); return; }
      if (e.target.closest('.ls-res')) { track('save-later-reserve', 'שריון זר לשישי (בונה)'); setTimeout(close, 300); return; }
      if (e.target.closest('.ls-rem')) { track('save-later-wa', 'שמירה לאחר כך: תזכורת בוואטסאפ'); setTimeout(close, 300); return; }
      if (e.target.closest('.ls-cal')) {
        track('save-later-cal', 'שמירה לאחר כך: תזכורת ביומן');
        const day = new Date([f1, f2][when]); day.setDate(day.getDate() - 1); // Thursday evening, in time to order for Friday
        const ymd = day.getFullYear() + pad(day.getMonth() + 1) + pad(day.getDate());
        const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bloomy//he', 'BEGIN:VEVENT', 'UID:' + Date.now() + '@bloomy',
          'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), `DTSTART:${ymd}T180000`, `DTEND:${ymd}T183000`,
          'SUMMARY:להזמין את הזר מ־Bloomy 💐', 'DESCRIPTION:הזר ששמרתם: ' + link, 'URL:' + link,
          'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:להזמין את הזר מ־Bloomy', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
        a.download = 'bloomy-tizkoret.ics'; document.body.appendChild(a); a.click(); a.remove();
      }
    });
    const esc = e => { if (e.key === 'Escape') { close(); removeEventListener('keydown', esc); } };
    addEventListener('keydown', esc);
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-later]')) laterOpen(); });

  /* ---------- realistic example photo (assets/bouquets/{style}-{size}-{wrap}.webp) ----------
     A photo is shown only when it honestly matches the selection: every chosen flower appears in
     that photo, the photo's main flowers were all chosen, and the stem count fits its size. */
  const SETS = {
    pink:  { need: ['gerbera', 'rose', 'carnation'], may: [] },
    red:   { need: ['rose-red'], may: ['carnation-red'] },
    white: { need: ['lisianthus-white', 'rose-white'], may: ['lily'] },
    sunny: { need: ['sunflower', 'gerbera-yellow', 'rose-orange'], may: ['lily'] },
    mix:   { need: ['lily-pink', 'rose-orange', 'gerbera-yellow'], may: ['lisianthus-pink', 'carnation-wine', 'carnation', 'gerbera'] }
  };
  const FILL = ['gypsophila', 'greenery'];
  // flowers you can actually see in each example photo (counted by hand; gypsophila and greenery not counted)
  // order per size: kraft, blush, white, clear
  const SEEN = {
    pink:  { s: [8, 9, 7, 8],      m: [11, 12, 11, 10],  l: [20, 20, 14, 12] },
    red:   { s: [5, 6, 6, 6],      m: [8, 8, 7, 9],      l: [16, 14, 16, 14] },
    white: { s: [10, 11, 12, 9],   m: [13, 14, 12, 16],  l: [22, 19, 21, 18] },
    sunny: { s: [10, 12, 11, 13],  m: [15, 16, 17, 16],  l: [22, 24, 20, 22] },
    mix:   { s: [12, 13, 13, 11],  m: [16, 18, 18, 18],  l: [24, 24, 22, 20] }
  };
  const WRAPS = ['kraft', 'blush', 'white', 'clear'];
  const bloomsOf = c => D.flowers.filter(f => !FILL.includes(f.id)).reduce((t, f) => t + (c[f.id] || 0), 0);
  const tol = n => Math.max(3, Math.round(n * .3));
  let shownSeen = 0;
  // returns the photo key only when the photo honestly matches: same kinds of flowers and a similar number of them
  function photoKey(c = counts) {
    const chosen = D.flowers.filter(f => c[f.id] > 0).map(f => f.id);
    const m = bloomsOf(c);
    if (!m || !c.gypsophila) return null;
    for (const [style, set] of Object.entries(SETS)) {
      const ok = [...set.need, ...set.may, ...FILL];
      if (!chosen.every(id => ok.includes(id))) continue;
      if (!set.need.every(id => c[id] > 0)) continue;
      const fair = m / (set.need.length + 1);           // each main flower needs a fair share
      if (set.need.length > 1 && !set.need.every(id => c[id] >= Math.max(1, fair * .5))) continue;
      const wi = WRAPS.indexOf(wrap);
      let best = null;
      for (const size of ['s', 'm', 'l']) { const n = SEEN[style][size][wi], d = Math.abs(n - m); if (d <= tol(n) && (!best || d < best.d)) best = { size, n, d }; }
      if (!best) return null;
      if (c === counts) shownSeen = best.n;
      return `${style}-${best.size}-${wrap}`;
    }
    return null;
  }
  // the kinds of flowers you can see in each example photo (checked by eye, with exceptions)
  const KINDS = {
    pink:  'גרברות ורודות, ורדים ורודים וציפורנים ורודים',
    red:   'ורדים אדומים וציפורנים אדומים',
    white: 'ליזיאנטוס לבן, ורדים לבנים וניצני שושן',
    sunny: 'חמניות, גרברות צהובות, ורדים כתומים וניצני שושן',
    mix:   'לילי ורוד, ורדים כתומים, גרברות צהובות, ציפורנים ורוד כהה וליזיאנטוס ורוד'
  };
  const KIND_EXCEPT = { 'red-m-white': 'ורדים אדומים בלבד' };
  const FILLERS = { pink: 'גיבסנית ואקליפטוס', red: 'גיבסנית וירק', white: 'גיבסנית וירק', sunny: 'גיבסנית וירק', mix: 'גיבסנית וירק' };
  const kindsOf = key => KIND_EXCEPT[key] || KINDS[key.split('-')[0]];
  const fillOf = key => FILLERS[key.split('-')[0]];
  const seenOf = key => { const [st, sz, w] = key.split('-'); return SEEN[st][sz][WRAPS.indexOf(w)]; };
  const allowed = set => [...set.need, ...set.may, ...FILL];
  // can this selection still become a bouquet we have a photo of?
  const compatible = c => Object.values(SETS).some(set => D.flowers.every(f => !c[f.id] || allowed(set).includes(f.id)));
  // closest bouquet that has a photo: fewest stems added/removed
  function closest(c, keep) {
    let best = null;
    for (const set of Object.values(SETS)) {
      const ok = allowed(set), t = blank();
      if (keep && !ok.includes(keep)) continue;
      for (const id of ok) t[id] = c[id] || 0;
      for (let guard = 0; guard < 40; guard++) {
        const blooms = ok.filter(id => !FILL.includes(id)).reduce((a, id) => a + t[id], 0);
        const want = Math.max(1, Math.ceil(blooms / (set.need.length + 1) * .5), blooms ? 0 : 3);
        const low = set.need.find(id => t[id] < (set.need.length > 1 ? want : 1));
        if (!low) break; t[low]++;
      }
      if (!t.gypsophila) t.gypsophila = 2;
      const style = Object.keys(SETS).find(k => SETS[k] === set), wi = WRAPS.indexOf(wrap);
      const mains = ok.filter(id => !FILL.includes(id));
      const target = ['s', 'm', 'l'].map(z => SEEN[style][z][wi]).sort((x, y) => Math.abs(x - bloomsOf(t)) - Math.abs(y - bloomsOf(t)))[0];
      for (let guard = 0; guard < 80 && bloomsOf(t) < target - 1; guard++) { const id = set.need.slice().sort((x, y) => t[x] - t[y])[0]; t[id]++; }
      for (let guard = 0; guard < 80 && bloomsOf(t) > target + 1; guard++) { const id = mains.filter(k => t[k] > 1).sort((x, y) => t[y] - t[x])[0]; if (!id) break; t[id]--; }
      if (keep && (t[keep] || 0) < c[keep]) continue;
      if (!photoKey(t)) continue;
      const cost = D.flowers.reduce((a, f) => a + Math.abs((t[f.id] || 0) - (c[f.id] || 0)), 0);
      if (!best || cost < best.cost) best = { counts: t, cost };
    }
    return best;
  }
  const list = c => D.flowers.filter(f => c[f.id] > 0).map(f => `<span>${f.name} <b>×${c[f.id]}</b></span>`).join('');
  let sim = null, simKeep = null;
  // each option is named by what you take out (or add), e.g. "להוריד ניצן שושן ×2"
  const change = s => { const add = [], del = [];
    for (const f of D.flowers) { const d = (s.counts[f.id] || 0) - counts[f.id]; if (d > 0) add.push(`${f.name} ×${d}`); if (d < 0) del.push(`${f.name} ×${-d}`); }
    return del.length ? { title: `להוריד ${del.join(', ')}`, more: add.length ? `<p><em>ולהוסיף:</em> ${add.join(', ')}</p>` : '' }
      : { title: `להוסיף ${add.join(', ')}`, more: '' }; };
  function matchCard() {
    const el = $('#b-match'), n = stems(counts), key = photoKey();
    el.hidden = !n;
    if (!n) return;
    el.classList.toggle('ok', !!key);
    if (key) {
      el.innerHTML = `<img src="assets/bouquets/${key}.webp" alt="">
        <div><strong>יש לנו תמונה דומה לזר הזה</strong><p class="b-m-list">${list(counts)}</p>
        <p class="b-m-kinds">בתמונה: ${kindsOf(key)}, עם ${fillOf(key)}.</p>
        <small>התמונה להמחשה בלבד, ומספר הפרחים בה לא בהכרח זהה. הזר שלכם יורכב מהפרחים ומהכמות שבחרתם.</small></div>`;
      sim = simKeep = null; return;
    }
    sim = closest(counts);
    // the plain suggestion may drop the flower they just added: offer a second one that keeps it and swaps others instead
    const keep = picked && counts[picked] > 0 ? picked : null;
    simKeep = keep && sim && (sim.counts[keep] || 0) < counts[keep] ? closest(counts, keep) : null;
    // one suggestion only: keep the new flower when that is not a much bigger change
    if (simKeep && sim && simKeep.cost <= sim.cost * 2 + 2) sim = simKeep;
    simKeep = null;
    const opt = (o, id, first) => { const c = change(o);
      return `<div class="b-m-sim${first ? '' : ' b-m-keep'}"><img src="assets/bouquets/${photoKey(o.counts)}.webp" alt="הזר אחרי השינוי">
        <div><strong>${first ? '' : 'או '}${c.title}</strong>${c.more}<p class="b-m-kinds">בתמונה: ${kindsOf(photoKey(o.counts))}</p>
        <button type="button" class="b-m-go" id="${id}">לבחור את זה · ${money(quote(o.counts))}</button></div></div>`; };
    el.innerHTML = `<div class="b-m-mine"><strong>בזר שלכם יש ${n} גבעולים:</strong><p class="b-m-list">${list(counts)}</p>
        <small>לשילוב הזה אין תמונה לדוגמה, אז על המסך מוצג בדיוק מה שבחרתם.</small></div>` +
      (sim ? `<p class="b-m-head">כדי לקבל זר שיש לו תמונה, אפשר:</p>` + opt(sim, 'b-m-go', true) : '') +
      (simKeep ? opt(simKeep, 'b-m-keep', false) : '');
  }
  $('#b-nophoto').addEventListener('click', e => {
    if (e.target.closest('#np-back')) { view = 'compose'; photo(); return; }
    if (!e.target.closest('#np-sim')) return;
    view = 'compose'; photo();
    const m = $('#b-match'), pane = m.closest('.b-pane');
    if (pane) pane.scrollTo({ top: pane.scrollTop + m.getBoundingClientRect().top - pane.getBoundingClientRect().top - 6, behavior: 'smooth' });
    m.classList.remove('flash'); void m.offsetWidth; m.classList.add('flash'); });
  $('#b-match').addEventListener('click', e => {
    const k = e.target.closest('#b-m-keep'), pick = k ? simKeep : e.target.closest('#b-m-go') ? sim : null;
    if (!pick) return;
    remember(); counts = trim({ ...blank(), ...pick.counts }); seed++; lastAdded = '*'; view = 'photo'; update();
    toast('הזר עודכן. אפשר לבטל');
  });
  // "only flowers we have photos for": mark flowers that would leave the photo range
  let onlyPhoto = false;
  $('#b-only').setAttribute('aria-pressed', String(onlyPhoto));
  $('#b-only').addEventListener('click', () => { onlyPhoto = !onlyPhoto; save('bloomy-only-photo', onlyPhoto); $('#b-only').setAttribute('aria-pressed', String(onlyPhoto)); update(); });
  function markTray() {
    const now = compatible(counts);
    $$('.b-flower').forEach(el => {
      const id = el.dataset.f, c = { ...counts, [id]: counts[id] + 1 };
      const off = now && !compatible(c);
      el.classList.toggle('nophoto', off);
      el.classList.toggle('locked', off && onlyPhoto);
    });
  }

  let view = 'photo', noAsk = null;
  function photo() {
    const key = photoKey(), ai = aiHas() && !key, has = stems(counts) > 0, can = has && (ai || !!key);
    const show = view === 'photo' && can, ask = view === 'photo' && has && !can && noAsk === dkey();
    if (ai || key) {
      const src = ai ? aiImg : `assets/bouquets/${key}.webp`, img = $('#b-photo-img');
      if (img.getAttribute('src') !== src) { img.src = src; img.parentElement.style.setProperty('--ph', `url("${src}")`); }
      $('#b-sum-photo').src = src;
    }
    $('#stage').classList.toggle('ai-shot', ai);
    $('#b-sum-photo').hidden = !(ai || key);
    if (ai) {
      $('#b-sum-count').textContent = 'המחשה שנוצרה ב־AI לפי הפרחים שבחרתם. מספר הפרחים והסידור יכולים להיות שונים מעט, והזר שלכם יורכב מהפרחים ומהכמות שבחרתם.';
      $('#b-photo-kinds').textContent = 'המחשה שנוצרה ב־AI לפי הפרחים שבחרתם. מספר הפרחים והסידור יכולים להיות שונים מעט.';
    } else if (key) {
      $('#b-sum-count').textContent = `בתמונה לדוגמה: ${kindsOf(key)}, עם ${fillOf(key)}. התמונה להמחשה בלבד, והזר שלכם יורכב מהפרחים ומהכמות שבחרתם.`;
      $('#b-photo-kinds').textContent = `תמונה להמחשה בלבד, ומספר הפרחים בה יכול להיות שונה מהזר שלכם. בתמונה: ${kindsOf(key)}, עם ${fillOf(key)}.`;
    }
    $('#b-sum-count').hidden = !(ai || key);
    $('#b-photo').hidden = !show;
    $('#stage').classList.toggle('mini', show);
    $('#stage').classList.toggle('asking', ask);
    $('.b-tools').style.visibility = show || ask ? 'hidden' : '';
    $('.b-view').hidden = !can;
    const tab = $('.b-view [data-view="photo"]');
    tab.disabled = !has;
    $$('.b-view [data-view]').forEach(x => { const on = (x.dataset.view === 'photo') === (show || ask); x.classList.toggle('on', on); x.setAttribute('aria-selected', String(on)); });
    $('#b-nophoto').hidden = !ask;
    $('#np-sim').hidden = !closest(counts);
  }
  $('#bq3').addEventListener('click', () => {
    if ($('#stage').classList.contains('mini')) $('.b-view [data-view="compose"]').click();
  });
  $('.b-view').addEventListener('click', e => {
    const b = e.target.closest('[data-view]'); if (!b) return;
    if (b.disabled) return;
    view = b.dataset.view; noAsk = view === 'photo' ? dkey() : null;
    photo();
  });

  /* ---------- drawing ---------- */
  function draw() {
    const list = [];
    for (const f of D.flowers) for (let i = 0; i < counts[f.id]; i++) list.push({ key: f.id + '#' + i, id: f.id });
    $('#stage-empty').hidden = !!list.length;
    photo();
    if (window.Bouquet2D) { window.Bouquet2D.wrap(wrap); window.Bouquet2D.render(counts, seed, lastAdded); lastAdded = null; return; }
    // no WebGL: a simple picture collage of the chosen flowers
    const fb = $('#b-fallback'); fb.hidden = false;
    fb.innerHTML = list.slice(0, 40).map((x, i) => `<span style="--i:${i}">${pic(byId[x.id])}</span>`).join('');
  }
  function note(warn) {
    const total = quote(counts), el = $('#b-note');
    if (GA) {
      const n = stems(counts), min = GV.minStems || 5;
      const isFull = D.flowers.every(f => quote(counts) + f.rate > CAP);
      el.textContent = n < min ? `בחרו לפחות ${min} גבעולים` : isFull ? 'הזר מלא 💐' : `✓ ${n} גבעולים בזר`;
      el.classList.toggle('ok', n >= min); el.classList.toggle('warn', !!warn && n < min);
      return;
    }
    el.textContent = !stems(counts) ? 'מינימום 50 ₪ לזר' : total >= D.customMinimum ? '✓ הגעתם למינימום' : `עוד ${D.customMinimum - total} ₪ למינימום`;
    el.classList.toggle('ok', total >= D.customMinimum);
    el.classList.toggle('warn', !!warn && total < D.customMinimum);
  }
  function update() {
    save(KEY, counts);
    const total = quote(counts), n = stems(counts);
    const pe = $('#b-price'), before = pe.textContent; pe.textContent = money(total);
    if (before !== pe.textContent) { pe.classList.remove('bump'); void pe.offsetWidth; pe.classList.add('bump'); }
    $('#b-stems').textContent = n === 1 ? 'גבעול אחד' : `${n} גבעולים`;
    $('#b-undo').disabled = !history.length;
    $$('.b-flower').forEach(el => {
      const q = counts[el.dataset.f];
      el.classList.toggle('has', q > 0);
      el.querySelector('output').textContent = q;
      el.querySelector('.b-count').textContent = q;
    });
    $$('#ftabs .chip').forEach(c => { const k = D.flowers.filter(f => f.group === c.dataset.tab).reduce((a, f) => a + counts[f.id], 0); c.dataset.n = k || ''; });
    note();
    matchCard();
    markTray();
    draw();
    if (step === 2) summary();
    if (mode === 'quick' && $('#qp-price')) $('#qp-price').textContent = money(total);
    aiSync();
  }

  /* ---------- quick mode: colors, size, wrap, and that's it ---------- */
  const QSTYLE = { pink: 'ורוד', love: 'אדום', white: 'לבן', sun: 'צהוב', sunset: 'צבעוני' };
  const QICON = { pink: ['gerbera'], love: ['rose-red'], white: ['rose-white'], sun: ['sunflower'], sunset: ['gerbera', 'sunflower', 'rose-red'] };
  const QSIZE = { s: ['קטן', .6], m: ['בינוני', 1], l: ['גדול', 1.6] };
  let qStyle = load('bloomy-q-style', 'pink'), qSize = load('bloomy-q-size', 'm'), mode = 'quick';
  if (!QSTYLE[qStyle] || !D.presets[qStyle]) qStyle = 'pink';
  if (!QSIZE[qSize]) qSize = 'm';
  function qCounts(style, size) {
    const base = D.presets[style].counts, k = QSIZE[size][1], c = blank();
    for (const [id, n] of Object.entries(base)) c[id] = Math.max(1, Math.round(n * (FILL.includes(id) ? .7 + .3 * k : k)));
    for (let g = 0; quote(c) < D.customMinimum && g < 20; g++) { const id = Object.keys(base).find(i => !FILL.includes(i)); c[id]++; }
    return trim(c);
  }
  const dots = style => Object.keys(D.presets[style].counts).filter(id => !FILL.includes(id)).slice(0, 4).map(id => `<i style="background:${byId[id].color}"></i>`).join('');
  function qRender() {
    $('#qp-style').innerHTML = Object.keys(QSTYLE).filter(k => D.presets[k]).map(k => `<button type="button" role="radio" aria-checked="${k === qStyle}" data-qs="${k}"><span class="qp-fl">${QICON[k].map(f => `<img src="assets/flowers/${f}.webp" alt="" width="52" height="52">`).join('')}</span>${QSTYLE[k]}</button>`).join('');
    $('#qp-size').innerHTML = Object.entries(QSIZE).map(([k, [name]]) => { const c = qCounts(qStyle, k);
      return `<button type="button" role="radio" aria-checked="${k === qSize}" data-qz="${k}"><b>${name}</b><em class="qp-pr">${money(quote(c))}</em><small>${stems(c)} גבעולים</small></button>`; }).join('');
    $('#qp-wrap').innerHTML = Object.entries(wrapNames).map(([k, name]) => `<button type="button" role="radio" aria-checked="${k === wrap}" data-qw="${k}"><i class="wk ${k}"></i>${name}</button>`).join('');
    $('#qp-price').textContent = money(quote(counts));
  }
  function qApply() { remember(); counts = qCounts(qStyle, qSize); seed++; lastAdded = '*'; picked = null; update(); qRender(); aiSync(); }
  function setMode(m, quiet) {
    mode = m; save('bloomy-mode', m);
    $('#qpanel').hidden = m !== 'quick';
    $('#fpanel').hidden = m === 'quick';
    document.body.classList.toggle('quickmode', m === 'quick');
    const box = $('#b-ai');
    if (box && m === 'quick') $('#qp-ai-slot').append(box);
    if (box && m !== 'quick') $('#b-sum-count').after(box);
    if (m === 'quick') qApply(); else go(0);
    if (!quiet) track(m === 'quick' ? 'builder-quick' : 'builder-full', m === 'quick' ? 'בונה: גרסה מהירה' : 'בונה: גרסה מלאה');
  }
  $('#qpanel').addEventListener('click', e => {
    const s = e.target.closest('[data-qs]'), z = e.target.closest('[data-qz]'), w = e.target.closest('[data-qw]');
    if (s) { qStyle = s.dataset.qs; save('bloomy-q-style', qStyle); qApply(); }
    else if (z) { qSize = z.dataset.qz; save('bloomy-q-size', qSize); qApply(); }
    else if (w) {
      wrap = w.dataset.qw; try { localStorage.setItem('bloomy-wrap', wrap); } catch (err) {}
      $$('[name=wrap]').forEach(r => { r.checked = r.value === wrap; }); draw(); qRender(); aiSync();
    }
    else if (e.target.closest('#qp-send')) { track('builder-quick-send', 'בונה מהיר: שליחה'); sendOrder(); }
    else if (e.target.closest('#qp-full')) setMode('full');
  });
  $('#qp-back').addEventListener('click', () => setMode('quick'));

  /* analytics (GoatCounter): general WhatsApp / Instagram clicks in the header */
  document.querySelectorAll('a[href*="wa.me"]').forEach(a => { a.dataset.goatcounterClick = 'whatsapp-general'; a.dataset.goatcounterTitle = 'וואטסאפ כללי'; });
  document.querySelectorAll('a[href*="instagram.com"]').forEach(a => { a.dataset.goatcounterClick = 'instagram'; a.dataset.goatcounterTitle = 'אינסטגרם'; });

  update();
  setMode(/[#&]d=/.test(location.hash) || /[?&]full\b/.test(location.search) ? 'full' : load('bloomy-mode', 'quick'), true);
  go(0);
})();
