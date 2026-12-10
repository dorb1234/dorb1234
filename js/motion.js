/* Bloomy — motion layer for the landing page and the studio.
   Runs only when <html> has the `mo` class (added in <head> unless reduced motion is requested). */
(() => {
  'use strict';
  const root = document.documentElement;
  if (!root.classList.contains('mo')) return;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- landing ---------- */
  const h1 = $('.intro h1');
  if (h1) {
    h1.innerHTML = h1.textContent.trim().split(/\s+/).map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(' ');
  }
  const intro = $('.intro');
  if (intro) {
    const box = document.createElement('div'); box.className = 'petals'; box.setAttribute('aria-hidden', 'true');
    const n = innerWidth < 700 ? 6 : 10;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'); p.className = 'petal';
      const r = (a, b) => a + Math.random() * (b - a);
      p.style.cssText = `left:${r(2, 98)}%;--s:${r(10, 20)}px;--t:${r(13, 22)}s;--dl:${-r(0, 20)}s;--x1:${r(-60, 60)}px;--x2:${r(-90, 90)}px`;
      box.append(p);
    }
    intro.prepend(box);
  }

  // wrap product photos for zoom/tilt
  $$('.item > img').forEach(img => { const s = document.createElement('span'); s.className = 'ph'; img.before(s); s.append(img); });

  // scroll reveal
  const groups = [
    ['.sec-title, .bouquets .note, .contact > *, .info > *, .studio-card, .story-card', 0],
    ['.item', 1]
  ];
  const targets = [];
  for (const [sel, stagger] of groups) $$(sel).forEach((el, i) => {
    el.classList.add('rv');
    if (stagger) el.style.setProperty('--d', ((i % 4) * .09) + 's');
    targets.push(el);
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    targets.forEach(el => io.observe(el));
  } else targets.forEach(el => el.classList.add('in'));
  setTimeout(() => targets.forEach(el => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); }), 2500);

  // gentle 3D tilt on product photos (mouse only)
  if (fine) $$('.item .ph').forEach(ph => {
    ph.addEventListener('pointermove', e => {
      const r = ph.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      ph.style.setProperty('--ry', ((x - .5) * 10).toFixed(2) + 'deg');
      ph.style.setProperty('--rx', ((.5 - y) * 8).toFixed(2) + 'deg');
      ph.style.setProperty('--gx', (x * 100).toFixed(0) + '%');
      ph.style.setProperty('--gy', (y * 100).toFixed(0) + '%');
    });
    ph.addEventListener('pointerleave', () => { ph.style.setProperty('--rx', '0deg'); ph.style.setProperty('--ry', '0deg'); });
  });

  /* ---------- studio: added flowers fly into the bouquet ---------- */
  const tray = $('#tray'), bq = $('#bq3');
  if (tray && bq) {
    let before = null;
    tray.addEventListener('click', e => {
      const b = e.target.closest('[data-step="1"]'); if (!b) return;
      const f = b.closest('[data-f]'); before = f ? [f, +f.querySelector('output').textContent] : null;
    }, true);
    tray.addEventListener('click', () => {
      if (!before) return;
      const [f, n0] = before; before = null;
      if (+f.querySelector('output').textContent <= n0) return;   // nothing was added
      const src = f.querySelector('.b-add img, .b-add svg'); if (!src) return;
      const a = src.getBoundingClientRect(), t = bq.getBoundingClientRect();
      if (!a.width || t.bottom < 0 || t.top > innerHeight) { bq.classList.remove('catch'); void bq.offsetWidth; bq.classList.add('catch'); return; }
      const fly = document.createElement('div'); fly.className = 'fly'; fly.append(src.cloneNode(true));
      document.body.append(fly);
      const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2;
      const x1 = t.left + t.width * (.42 + Math.random() * .16), y1 = t.top + t.height * .36;
      const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - Math.max(60, Math.abs(x1 - x0) * .25);
      const small = $('#stage').classList.contains('mini') ? .5 : 1;
      fly.animate([
        { transform: `translate(${x0}px,${y0}px) scale(1) rotate(0deg)`, opacity: 1 },
        { transform: `translate(${mx}px,${my}px) scale(${1.15 * small}) rotate(-25deg)`, opacity: 1, offset: .5 },
        { transform: `translate(${x1}px,${y1}px) scale(${.55 * small}) rotate(-50deg)`, opacity: .2 }
      ], { duration: 650, easing: 'cubic-bezier(.4,0,.3,1)' }).onfinish = () => {
        fly.remove(); bq.classList.remove('catch'); void bq.offsetWidth; bq.classList.add('catch');
      };
    });
  }
})();
