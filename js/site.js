/* Bloomy — landing page: list the bouquets and prices (orders go through WhatsApp) */
(() => {
  'use strict';
  const D = window.BLOOMY;
  const order = [3, 4, 8, 5, 7, 2, 1, 6]; // cheapest first
  document.getElementById('grid').innerHTML = order.map(id => {
    const p = D.products.find(x => x.id === id);
    return `<article class="item">
      <img src="assets/photos/${p.img}.webp?v=2" alt="${p.short}" loading="lazy" width="600" height="750">
      <div class="item-row"><h2>${p.name}</h2><span class="price">${p.price} ₪</span></div>
      <p>${p.short}</p>
    </article>`;
  }).join('');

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
  /* floating "build" button: hide while the hero (which already offers it) is on screen */
  const fab = document.querySelector('.build-fab'), hero = document.getElementById('opener');
  if (fab && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => fab.classList.toggle('away', e.intersectionRatio > .35)), { threshold: [0, .35, 1] }).observe(hero);
  }
})();
