/* Bloomy — landing page: list the bouquets with an order link for each */
(() => {
  'use strict';
  const D = window.BLOOMY;
  const order = [3, 4, 8, 5, 7, 2, 1, 6]; // cheapest first
  const wa = p => `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(`היי, אשמח להזמין את הזר "${p.name}" (${p.price} ₪).`)}`;
  document.getElementById('grid').innerHTML = order.map(id => {
    const p = D.products.find(x => x.id === id);
    return `<article class="item">
      <img src="assets/photos/${p.img}.webp" alt="${p.short}" loading="lazy" width="600" height="750">
      <div class="item-row"><h2>${p.name}</h2><span class="price">${p.price} ₪</span></div>
      <p>${p.short}</p>
      <a class="order" href="${wa(p)}" target="_blank" rel="noopener">להזמנה בוואטסאפ</a>
    </article>`;
  }).join('');
})();
