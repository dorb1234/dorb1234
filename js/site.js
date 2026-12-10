/* Bloomy — landing page: list the bouquets and prices (orders go through WhatsApp) */
(() => {
  'use strict';
  const D = window.BLOOMY;
  const order = [3, 4, 8, 5, 7, 2, 1, 6]; // cheapest first
  document.getElementById('grid').innerHTML = order.map(id => {
    const p = D.products.find(x => x.id === id);
    return `<article class="item">
      <img src="assets/photos/${p.img}.webp" alt="${p.short}" loading="lazy" width="600" height="750">
      <div class="item-row"><h2>${p.name}</h2><span class="price">${p.price} ₪</span></div>
      <p>${p.short}</p>
    </article>`;
  }).join('');

  /* emotional video: plays only while on screen, muted until the visitor turns sound on */
  const v = document.getElementById('story-vid'), snd = document.getElementById('story-sound');
  if (v) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) { v.controls = true; snd.hidden = true; }
    else if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
      }), { threshold: .35 }).observe(v);
    }
    snd.addEventListener('click', () => {
      v.muted = !v.muted; snd.setAttribute('aria-pressed', String(!v.muted));
      snd.setAttribute('aria-label', v.muted ? 'הפעלת סאונד' : 'השתקה');
      if (!v.muted) { v.currentTime = 0; v.play().catch(() => {}); }
    });
  }
})();
