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
})();
