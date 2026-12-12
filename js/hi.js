// Quick "did this catch your eye?" card, shown once to visitors arriving from Facebook / Instagram ads.
(() => {
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const ss = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  };
  const count0 = (path, title) => { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path, title, event: true }); } catch (e) {} };

  /* heart buttons (every bouquet, the build banner, the builder): remembered per visitor, counted once */
  let likes = {};
  try { likes = JSON.parse(ls.get('likes') || '{}') || {}; } catch (e) {}
  const paint = b => { const on = !!likes[b.dataset.like]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
  document.querySelectorAll('.like-btn').forEach(paint);
  let toastT;
  const toast = msg => {
    let t = document.querySelector('.like-toast');
    if (!t) { t = document.createElement('div'); t.className = 'like-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1800);
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('.like-btn'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const id = b.dataset.like, was = !!likes[id];
    if (was) delete likes[id]; else likes[id] = 1;
    ls.set('likes', JSON.stringify(likes));
    paint(b);
    if (!was) {
      b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
      toast('תודה! ❤');
      const k = 'liked-' + id;
      if (!ls.get(k)) { ls.set(k, '1'); count0('like-' + id, 'אהבתי: ' + (b.dataset.likeTitle || id)); }
    }
  }, true);

  /* home page: "reserve for Friday" card (the next two Fridays; from Thursday on, skip to the week after) */
  const rs = document.getElementById('reserve');
  if (rs) {
    const d0 = new Date(); d0.setHours(0, 0, 0, 0);
    let add = (5 - d0.getDay() + 7) % 7; if (add < 2) add += 7;
    const fr = [0, 7].map(x => { const d = new Date(d0); d.setDate(d0.getDate() + add + x); return d.getDate() + '.' + (d.getMonth() + 1); });
    const when = rs.querySelector('.rs-when'), go = rs.querySelector('.rs-go');
    let pick = 0;
    const set = () => {
      when.innerHTML = fr.map((f, i) => `<button type="button" role="radio" aria-checked="${i === pick}" data-i="${i}">שישי ${f}</button>`).join('');
      go.textContent = `לשריין לשישי ${fr[pick]} בוואטסאפ`;
      go.href = 'https://wa.me/972504554781?text=' + encodeURIComponent(`היי Bloomy, אשמח לשריין זר לשישי ${fr[pick]} 📌\nתקציב בערך:\nמשלוח לכתובת / איסוף עצמי:`);
    };
    set();
    when.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { pick = +b.dataset.i; set(); } });
    go.addEventListener('click', () => count0('reserve-home', 'שריון זר לשישי (דף הבית)'));
  }

  /* home page: a bouquet saved "for later" in the builder waits at the top for two weeks */
  if (!/build/.test(location.pathname)) {
    let sv = null; try { sv = JSON.parse(ls.get('bloomy-later') || 'null'); } catch (e) {}
    const main = document.querySelector('main');
    if (sv && sv.d && Date.now() - sv.t < 14 * 864e5 && main) {
      const bar = document.createElement('div');
      bar.className = 'later-bar';
      bar.innerHTML = `<a href="build.html#d=${encodeURIComponent(sv.d)}"><b>הזר ששמרתם מחכה לכם</b> · ${sv.total} ₪ <span>להמשיך ←</span></a><button type="button" aria-label="הסתרה">×</button>`;
      main.prepend(bar);
      bar.querySelector('a').addEventListener('click', () => count0('saved-return', 'חזרו לזר ששמרו'));
      bar.querySelector('button').addEventListener('click', () => { try { localStorage.removeItem('bloomy-later'); } catch (e) {} bar.remove(); });
    }
  }

  const q = new URLSearchParams(location.search);
  const force = q.get('hi') === '1';
  const src = (q.get('utm_source') || '') + ' ' + (q.get('fbclid') ? 'facebook' : '') + ' ' + (document.referrer || '');
  if (/facebook|fb|instagram|\big\b|meta/i.test(src)) ss.set('hi-ad', '1');
  if (!force && (ss.get('hi-ad') !== '1' || ls.get('hi-done'))) return;

  const count = (path, title) => { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path, title, event: true }); } catch (e) {} };
  const isBuild = /build/.test(location.pathname);
  const WA = 'https://wa.me/972504554781?text=' + encodeURIComponent('היי Bloomy, הגעתי מהפרסומת ואשמח לקבל ביום שישי את הזרים של השבוע 💐');
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2 0 3.4 1.1 5.1 3 1.7-1.9 3.1-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';

  let shown = false;
  const show = () => {
    if (shown) return; shown = true;
    const el = document.createElement('div');
    el.className = 'hi-card';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'מה דעתכם?');
    el.innerHTML = `<button type="button" class="hi-x" aria-label="סגירה">×</button>
      <div class="hi-body">
        <p class="hi-q">${isBuild ? 'אהבתם את הרעיון של לבנות זר לבד?' : 'אהבתם את הזרים של Bloomy?'}</p>
        <div class="hi-row"><button type="button" class="hi-like">${HEART}<span>אהבתי</span></button></div>
      </div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('on'));
    count('fb-hi-shown', 'פרסומת: הוצג "אהבתי"');
    const close = (why) => {
      ls.set('hi-done', why);
      el.classList.remove('on');
      setTimeout(() => el.remove(), 300);
    };
    el.querySelector('.hi-x').addEventListener('click', () => {
      if (!el.classList.contains('liked')) count('fb-hi-close', 'פרסומת: סגרו בלי "אהבתי"');
      close('x');
    });
    el.querySelector('.hi-like').addEventListener('click', () => {
      count('fb-like', 'פרסומת: לחצו "אהבתי"');
      ls.set('hi-done', 'like');
      el.classList.add('liked');
      el.querySelector('.hi-body').innerHTML = `<p class="hi-q">תודה! ❤</p>
        <p class="hi-sub">רוצים שנשלח לכם ביום שישי את הזרים של השבוע? הודעה אחת בוואטסאפ, בלי התחייבות.</p>
        <div class="hi-row"><a class="hi-wa" href="${WA}" target="_blank" rel="noopener">כן, לוואטסאפ</a><button type="button" class="hi-later">לא עכשיו</button></div>`;
      el.querySelector('.hi-wa').addEventListener('click', () => { count('fb-like-wa', 'פרסומת: אהבתי ← וואטסאפ'); close('wa'); });
      el.querySelector('.hi-later').addEventListener('click', () => close('later'));
    });
  };

  const delay = force ? 600 : (isBuild ? 30000 : 8000);
  setTimeout(show, delay);
  if (!isBuild) {
    const onScroll = () => {
      if (scrollY > innerHeight * 0.9) { removeEventListener('scroll', onScroll); setTimeout(show, 1200); }
    };
    addEventListener('scroll', onScroll, { passive: true });
  }
})();
