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
  const q = new URLSearchParams(location.search);
  const force = q.get('hi') === '1';
  const src = (q.get('utm_source') || '') + ' ' + (q.get('fbclid') ? 'facebook' : '') + ' ' + (document.referrer || '');
  if (/facebook|fb|instagram|\big\b|meta/i.test(src)) ss.set('hi-ad', '1');
  if (!force && (ss.get('hi-ad') !== '1' || ls.get('hi-done'))) return;

  const count = (path, title) => { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path, title, event: true }); } catch (e) {} };
  const isBuild = /build/.test(location.pathname);
  const WA = 'https://wa.me/972504554781?text=' + encodeURIComponent('היי Bloomy, הגעתי מהפרסומת ואשמח לשמוע אילו זרים יש לכם השבוע 💐');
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
        <p class="hi-sub">רוצים שנשלח לכם בוואטסאפ מה יש השבוע? בלי התחייבות.</p>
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
