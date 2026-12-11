/* Bloomy — click & scroll tracking into GoatCounter (no cookies, no personal data).
   Every tap on a button / link / zoomable photo becomes an event named
   "לחיצה · <page> · <label>", and scroll depth is sent once per 25/50/75/100%. */
(() => {
  'use strict';
  const page = /build\.html/.test(location.pathname) ? 'בניית זר' : 'דף הבית';
  const send = (path, title) => {
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path, title: title || path, event: true }); } catch (e) {}
  };
  const clean = s => String(s || '').replace(/\d[\d,.]*\s*₪/g, '').replace(/\s+/g, ' ').replace(/[←→·•\s]+$/, '').trim().slice(0, 48);
  const PHOTO = '.item img, #b-photo-img, .b-match img, #b-sum-photo';

  document.addEventListener('click', e => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    let label = '';
    const img = t.closest(PHOTO);
    const el = t.closest('a, button, summary, [role="tab"]');
    if (el && el.hasAttribute('data-goatcounter-click')) return; // already counted by GoatCounter itself
    if (img && !el) {
      const card = img.closest('.item');
      const name = card && card.querySelector('h2, h3');
      label = 'הגדלת תמונה' + (name ? ': ' + clean(name.textContent) : '');
    } else if (el) {
      label = clean(el.getAttribute('aria-label') || el.textContent || el.title);
      if (!label) label = el.id || 'כפתור ללא שם';
      if (el.closest('.zbox')) label = 'תצוגה מוגדלת: ' + label;
      if (el.closest('.osheet')) label = 'טופס הזמנה: ' + label;
    } else return;
    send(`לחיצה · ${page} · ${label}`);
  }, true);

  const marks = [25, 50, 75, 100], seen = new Set();
  let tick = 0;
  const onScroll = () => {
    if (tick) return;
    tick = requestAnimationFrame(() => {
      tick = 0;
      const h = document.documentElement.scrollHeight - innerHeight;
      const pct = h <= 0 ? 100 : Math.round((scrollY / h) * 100);
      for (const m of marks) if (pct >= m - 2 && !seen.has(m)) { seen.add(m); send(`גלילה · ${page} · ${m}%`); }
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
})();
