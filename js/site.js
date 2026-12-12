/* Bloomy — landing page: list the bouquets and prices (orders go through WhatsApp) */
(() => {
  'use strict';
  const D = window.BLOOMY;
  const order = [3, 4, 8, 5, 7, 2, 1, 6]; // cheapest first
  const WA = '<svg class="ico" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3Zm0 23.6a10.6 10.6 0 0 1-5.4-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.6 10.6 0 1 1 16 26.6Zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7 0a8.7 8.7 0 0 1-4.3-3.8c-.3-.6.3-.5.9-1.7a.6.6 0 0 0 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.7 3.7 0 0 0-1.1 2.7 6.4 6.4 0 0 0 1.3 3.4 14.7 14.7 0 0 0 5.7 5c2.1.9 2.9 1 4 .8a3.4 3.4 0 0 0 2.2-1.6 2.8 2.8 0 0 0 .2-1.6c-.1-.2-.3-.3-.6-.4Z"/></svg>';
  // straight to WhatsApp with the bouquet already named; the customer fills in the rest there
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2 0 3.4 1.1 5.1 3 1.7-1.9 3.1-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';
  const orderLink = p => `https://wa.me/${D.whatsapp}?text=${encodeURIComponent([
    `היי Bloomy, הגעתי מהאתר ואשמח להזמין את הזר *${p.name}* (${p.price} ₪) 💐`, '',
    '📅 תאריך:', '🚚 משלוח לכתובת / איסוף עצמי:'].join('\n'))}`;
  document.getElementById('grid').innerHTML = order.map(id => {
    const p = D.products.find(x => x.id === id);
    return `<article class="item">
      <button type="button" class="like-btn" data-like="${p.img}" data-like-title="${p.name}" aria-pressed="false" aria-label="אהבתי את ${p.name}">${HEART}</button>
      <img src="assets/photos/${p.img}.webp?v=2" alt="${p.short}" loading="lazy" width="600" height="750">
      <div class="item-row"><h2>${p.name}</h2><span class="price">${p.price} ₪</span></div>
      <p>${p.short}</p>
      <a class="item-order" href="${orderLink(p)}" target="_blank" rel="noopener" data-goatcounter-click="order-${p.img}" data-goatcounter-title="הזמנה בוואטסאפ: ${p.name}">${WA}<span>להזמנה<span class="iw"> בוואטסאפ</span></span></a>
    </article>`;
  }).join('');

  /* analytics (GoatCounter): name the general WhatsApp and Instagram clicks */
  document.querySelectorAll('a[href*="wa.me"]:not(.item-order)').forEach(a => { a.dataset.goatcounterClick = 'whatsapp-general'; a.dataset.goatcounterTitle = 'וואטסאפ כללי'; });
  document.querySelectorAll('a[href*="instagram.com"]').forEach(a => { a.dataset.goatcounterClick = 'instagram'; a.dataset.goatcounterTitle = 'אינסטגרם'; });

  /* hero video: background only; pause when off screen, still image for reduced motion */
  const hv = document.getElementById('hero-bg'), hb = document.getElementById('hero-blur');
  if (hb && hv) { hv.addEventListener('timeupdate', () => { if (Math.abs(hb.currentTime - hv.currentTime) > .3) hb.currentTime = hv.currentTime; }); if (matchMedia('(prefers-reduced-motion: reduce)').matches) { hb.removeAttribute('autoplay'); hb.pause(); } }
  if (hv) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { hv.removeAttribute('autoplay'); hv.pause(); }
    else {
      hv.play().catch(() => {});
      if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => { for (const v of [hv, hb]) if (v) e.isIntersecting ? v.play().catch(() => {}) : v.pause(); })).observe(hv);
    }
  }
  /* build banner: the sketch-to-real clip plays only while on screen; reduced motion keeps the finished frame */
  const bv = document.getElementById('bc-video');
  if (bv) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) bv.poster = 'assets/video/comes-alive-poster.webp';
    else if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { bv.preload = 'auto'; bv.play().catch(() => {}); } else bv.pause(); }), { threshold: .3 }).observe(bv);
  }
  /* floating "build" button: hide while the hero (which already offers it) is on screen */
  /* the WhatsApp bubble also waits until the hero (which has its own WhatsApp card) scrolls away */
  const fab = document.querySelector('.build-fab'), wa = document.querySelector('.wa-fab'), hero = document.getElementById('opener');
  if (hero && 'IntersectionObserver' in window) {
    if (wa) wa.classList.add('wait');
    new IntersectionObserver(es => es.forEach(e => { const on = e.intersectionRatio > .35;
      if (fab) fab.classList.toggle('away', on); if (wa) wa.classList.toggle('wait', on); }), { threshold: [0, .35, 1] }).observe(hero);
  }
})();
