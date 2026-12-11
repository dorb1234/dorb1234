/* Bloomy — order sheet. Collects the order details and opens WhatsApp with a ready message.
   Nothing is charged or stored on a server; the shop confirms price and delivery in WhatsApp.
   Usage: BloomyOrder.open({ title: 'שמחה בוורוד', price: 210, lines: ['• ...'] }) */
(() => {
  'use strict';
  const D = window.BLOOMY;
  const KEY = 'bloomy-order';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  const cities = D.cities.map(c => c.name).filter(n => n !== 'כפר מסריק');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const days = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  const nice = v => { const d = new Date(v + 'T12:00:00'); return `יום ${days[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}`; };
  const wa = '<svg class="ico" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3Zm0 23.6a10.6 10.6 0 0 1-5.4-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.6 10.6 0 1 1 16 26.6Zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7 0a8.7 8.7 0 0 1-4.3-3.8c-.3-.6.3-.5.9-1.7a.6.6 0 0 0 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.7 3.7 0 0 0-1.1 2.7 6.4 6.4 0 0 0 1.3 3.4 14.7 14.7 0 0 0 5.7 5c2.1.9 2.9 1 4 .8a3.4 3.4 0 0 0 2.2-1.6 2.8 2.8 0 0 0 .2-1.6c-.1-.2-.3-.3-.6-.4Z"/></svg>';

  const dlg = document.createElement('dialog');
  dlg.className = 'osheet';
  dlg.setAttribute('aria-labelledby', 'os-title');
  dlg.innerHTML = `
  <form method="dialog" class="os-in" novalidate>
    <header class="os-head">
      <div><p class="os-kicker">הזמנה בוואטסאפ</p><h2 id="os-title"></h2><p class="os-price" id="os-price"></p></div>
      <button type="button" class="os-x" data-close aria-label="סגירה">✕</button>
    </header>
    <ul class="os-lines" id="os-lines"></ul>

    <fieldset class="os-seg" id="os-how"><legend>איך מקבלים את הזר?</legend>
      <label><input type="radio" name="how" value="ship" checked><span>משלוח</span></label>
      <label><input type="radio" name="how" value="pick"><span>איסוף עצמי מכפר מסריק</span></label>
    </fieldset>

    <div class="os-ship" id="os-ship">
      <label class="os-f">עיר<select name="city" required><option value="">בחרו עיר</option>${cities.map(c => `<option>${c}</option>`).join('')}</select></label>
      <label class="os-f os-wide">כתובת למשלוח<input name="addr" autocomplete="street-address" placeholder="רחוב, מספר בית, קומה" required></label>
    </div>

    <div class="os-row">
      <label class="os-f">תאריך<input type="date" name="date" required></label>
      <label class="os-f">שעה מועדפת<select name="time"><option value="">גמיש</option><option>בוקר (9–12)</option><option>צהריים (12–16)</option><option>ערב (16–20)</option></select></label>
    </div>

    <label class="os-f">השם שלכם<input name="cname" autocomplete="name" required></label>
    <div class="os-row" id="os-to">
      <label class="os-f">שם המקבל/ת <small>(לא חובה)</small><input name="to"></label>
      <label class="os-f">טלפון המקבל/ת <small>(לא חובה)</small><input name="tophone" type="tel" inputmode="tel" dir="ltr"></label>
    </div>
    <label class="os-f">ברכה לכרטיס <small>(לא חובה)</small><textarea name="card" rows="2" maxlength="300" placeholder="למשל: מזל טוב! אוהבים אותך"></textarea></label>
    <label class="os-f">הערות <small>(לא חובה)</small><input name="note" maxlength="200"></label>

    <p class="os-err" id="os-err" role="alert" hidden></p>
    <button type="submit" class="os-send">${wa}<span>שליחת ההזמנה בוואטסאפ</span></button>
    <p class="os-fine">אין תשלום באתר. אחרי השליחה נאשר בוואטסאפ זמינות, מחיר משלוח ומחיר סופי. תשלום ב־bit, PayBox או כרטיס אשראי.</p>
  </form>`;
  document.body.append(dlg);
  const form = dlg.querySelector('form'), $ = s => dlg.querySelector(s);
  const f = new Proxy({}, { get: (_, k) => form.elements[k] });
  let cur = null;

  const today = new Date();
  f.date.min = iso(today);
  function sync() {
    const ship = f.how.value === 'ship';
    $('#os-ship').hidden = !ship;
    f.city.required = f.addr.required = ship;
  }
  form.addEventListener('change', e => { if (e.target.name === 'how') sync(); });
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });

  function open(o) {
    cur = o;
    const v = load();
    for (const k of ['how', 'city', 'addr', 'cname', 'time']) if (v[k] && f[k]) f[k].value = v[k];
    if (!f.date.value || f.date.value < f.date.min) f.date.value = iso(today);
    $('#os-title').textContent = o.title;
    $('#os-price').textContent = o.price ? `${o.price} ₪${o.priceNote ? ' · ' + o.priceNote : ''}` : '';
    $('#os-lines').innerHTML = (o.lines || []).map(l => `<li>${esc(l.replace(/^•\s*/, ''))}</li>`).join('');
    $('#os-lines').hidden = !(o.lines || []).length;
    $('#os-err').hidden = true;
    sync();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = [...form.elements].find(el => el.required && !String(el.value).trim());
    if (bad) {
      const label = bad.closest('label').firstChild.textContent.trim();
      $('#os-err').textContent = `חסר: ${label}`; $('#os-err').hidden = false; bad.focus(); return;
    }
    const g = n => String(f[n].value || '').trim();
    save({ how: g('how'), city: g('city'), addr: g('addr'), cname: g('cname'), time: g('time') });
    const ship = g('how') === 'ship';
    const m = [`היי Bloomy, הגעתי מהאתר ואשמח להזמין 💐`, '',
      `*${cur.title}* · ${cur.price ? `${cur.price} ₪${cur.priceNote ? ` (${cur.priceNote})` : ''}` : ''}`,
      ...(cur.lines || []), '',
      ship ? `🚚 משלוח: ${g('addr')}, ${g('city')}` : '🏡 איסוף עצמי מכפר מסריק',
      `📅 ${nice(g('date'))}${g('time') ? ' · ' + g('time') : ''}`,
      `👤 שם: ${g('cname')}`];
    if (g('to') || g('tophone')) m.push(`🎁 למי: ${[g('to'), g('tophone')].filter(Boolean).join(' · ')}`);
    if (g('card')) m.push(`💌 ברכה: ${g('card')}`);
    if (g('note')) m.push(`📝 הערות: ${g('note')}`);
    m.push('', ship ? 'אשמח לדעת מה מחיר המשלוח 🙏' : 'אשמח לתאם שעת איסוף 🙏');
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'order-' + (cur.track || 'form'), title: 'הזמנה בוואטסאפ: ' + cur.title, event: true }); } catch (e) {}
    const url = `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(m.join('\n'))}`;
    dlg.close();
    window.location.href = url;
  });

  window.BloomyOrder = { open };
})();
