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

  /* opener: play the clip once, then show what the site offers */
  const op = document.getElementById('opener');
  if (op) {
    const v = document.getElementById('op-vid'), bg = document.getElementById('op-bg'), end = document.getElementById('op-end');
    const snd = document.getElementById('op-sound'), skip = document.getElementById('op-skip');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finish = () => { v.pause(); bg.pause(); op.classList.add('done'); end.hidden = false; skip.hidden = true; snd.hidden = true; };
    const start = () => {
      op.classList.remove('done'); end.hidden = true; skip.hidden = false; snd.hidden = false;
      v.currentTime = 0; bg.currentTime = 0;
      v.play().then(() => bg.play().catch(() => {})).catch(finish);   // autoplay blocked: go straight to the options
    };
    v.addEventListener('ended', finish);
    v.addEventListener('timeupdate', () => { if (Math.abs(bg.currentTime - v.currentTime) > .25) bg.currentTime = v.currentTime; });
    skip.addEventListener('click', finish);
    document.getElementById('op-replay').addEventListener('click', start);
    snd.addEventListener('click', () => {
      v.muted = !v.muted; snd.setAttribute('aria-pressed', String(!v.muted));
      snd.setAttribute('aria-label', v.muted ? 'הפעלת סאונד' : 'השתקה');
    });
    if (still) finish(); else start();
  }
})();
