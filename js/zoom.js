/* Bloomy — tap a bouquet photo to see it full screen; tap again to zoom in, drag/scroll to look around. */
(() => {
  'use strict';
  const SEL = '#b-photo-img, #b-sum-photo, .b-match img, .item img, .res-pair img, .b-ai-fig img';
  const dlg = document.createElement('dialog');
  dlg.className = 'zbox';
  dlg.setAttribute('aria-label', 'תמונה מוגדלת');
  dlg.innerHTML = `<div class="z-scroll"><img alt=""></div>
    <p class="z-cap"></p>
    <button type="button" class="z-x" aria-label="סגירה">✕</button>
    <p class="z-hint">הקישו על התמונה כדי להגדיל עוד</p>`;
  document.body.append(dlg);
  const sc = dlg.querySelector('.z-scroll'), im = dlg.querySelector('img'), cap = dlg.querySelector('.z-cap'), hint = dlg.querySelector('.z-hint');
  const HINT = ['הקישו על התמונה כדי להגדיל עוד', 'גוללים כדי לראות את כל הזר · הקישו שוב להקטנה'];
  const setBig = on => { dlg.classList.toggle('big', on); hint.textContent = HINT[+on]; };

  function open(src, alt, text) {
    im.src = src; im.alt = alt || '';
    cap.textContent = text || ''; cap.hidden = !text;
    setBig(false);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function captionFor(img) {
    if (img.dataset.cap) return img.dataset.cap;
    if (img.id === 'b-photo-img') return (document.getElementById('b-photo-kinds') || {}).textContent;
    const item = img.closest('.item');
    if (item) { const h = item.querySelector('h2'), pr = item.querySelector('.price'); return [h && h.textContent, pr && pr.textContent].filter(Boolean).join(' · '); }
    return 'תמונה להמחשה בלבד';
  }
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-zoom-for]');
    const img = btn ? document.querySelector(btn.dataset.zoomFor) : e.target.closest(SEL);
    if (!img || !img.getAttribute('src') || dlg.open) return;
    e.preventDefault(); e.stopPropagation();
    open(img.currentSrc || img.src, img.alt, captionFor(img));
  }, true);

  // tap the photo: zoom in where tapped; tap again: back to fit
  im.addEventListener('click', e => {
    e.stopPropagation();
    if (!dlg.classList.contains('big')) {
      const r = im.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
      setBig(true);
      requestAnimationFrame(() => { sc.scrollLeft = fx * sc.scrollWidth - sc.clientWidth / 2; sc.scrollTop = fy * sc.scrollHeight - sc.clientHeight / 2; });
    } else setBig(false);
  });
  dlg.addEventListener('click', e => { if (e.target !== im) dlg.close(); });
  dlg.addEventListener('close', () => { im.removeAttribute('src'); });
})();
