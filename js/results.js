/* Bloomy — "מה הזמינו ומה יצא": builder design next to the real bouquet. Hidden until BLOOMY.results has entries. */
(() => {
  'use strict';
  const list = (window.BLOOMY && window.BLOOMY.results) || [], sec = document.getElementById('results');
  if (!sec || !list.length) return;
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  document.getElementById('res-list').innerHTML = list.map(r => `<figure class="res">
    <div class="res-pair">
      <div><img src="${esc(r.real)}" alt="${esc('הזר שיצא: ' + (r.title || ''))}" data-cap="${esc('הזר האמיתי שיצא' + (r.note ? ' · ' + r.note : ''))}" loading="lazy"><span class="res-tag real">הזר שיצא</span></div>
      <div><img src="${esc(r.design)}" alt="${esc('ההדמיה מהאתר: ' + (r.title || ''))}" data-cap="ההדמיה שהלקוח בנה באתר" loading="lazy"><span class="res-tag">ההדמיה באתר</span></div>
    </div>
    <figcaption><b>${esc(r.title)}</b>${r.note ? `<span>${esc(r.note)}</span>` : ''}</figcaption>
  </figure>`).join('');
  sec.hidden = false;
})();
