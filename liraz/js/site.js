/* Liraz Boutique Gifts: bouquets, videos, links */
(function () {
  var C = window.LIRAZ || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  var URL = {
    ig: C.instagram ? "https://ig.me/m/" + C.instagram : "",
    "ig-profile": C.instagram ? "https://www.instagram.com/" + C.instagram : "",
    tt: C.tiktok ? "https://www.tiktok.com/@" + C.tiktok : "",
    wa: C.whatsapp ? "https://wa.me/" + C.whatsapp : ""
  };
  $$("[data-net]").forEach(function (a) {
    var u = URL[a.dataset.net];
    if (u) { a.href = u; a.hidden = false; } else a.hidden = true;
  });
  if (!URL.tt) $("#tt-profile").hidden = true;

  /* ---- toast + copy ---- */
  var toast = $("#toast"), tt;
  function say(t) { toast.textContent = t; toast.classList.add("on"); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove("on"); }, 3400); }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, no) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? ok() : no(); } catch (e) { no(e); }
      ta.remove();
    });
  }

  /* ---- "I want one like this": WhatsApp with the text ready, otherwise copy + Instagram chat ---- */
  function ask(title) {
    var text = "היי לירז! ראיתי באתר את \"" + title + "\" ואשמח לזר כזה 🌹\nצבעים: \nלמתי צריך: ";
    if (URL.wa) { window.open(URL.wa + "?text=" + encodeURIComponent(text), "_blank", "noopener"); return; }
    if (!URL.ig) { location.hash = "contact"; return; }
    var w = window.open(URL.ig, "_blank", "noopener"); // open synchronously so phones don't block it
    copy(text).then(function () { say("ההודעה הועתקה. מדביקים אותה בצ'אט עם לירז 💌"); },
                    function () { say("פותחים צ'אט עם לירז באינסטגרם"); });
    if (!w) location.href = URL.ig;
  }

  /* ---- bouquets ---- */
  var TINTS = ["url(#g-rose)", "url(#g-rose2)", "url(#g-rose3)"];
  var grid = $("#grid");
  (C.bouquets || []).forEach(function (b, i) {
    var li = document.createElement("li");
    li.className = "tile";
    li.innerHTML = (b.img
      ? '<img src="' + esc(b.img) + '" alt="' + esc(b.title) + '" loading="lazy" decoding="async">'
      : '<div class="ph"><svg aria-hidden="true"><use href="#rose" style="--fill:' + TINTS[i % 3] + '"/></svg><span>כאן תבוא תמונה</span></div>') +
      '<div class="tile-cap"><b>' + esc(b.title) + '</b><button class="want" type="button">אני רוצה כזה</button></div>';
    li.querySelector(".want").addEventListener("click", function () { ask(b.title); });
    grid.appendChild(li);
  });

  /* ---- videos: at most 3, nothing heavy loads until needed ---- */
  var reels = $("#reels");
  var vids = (C.videos || []).slice(0, 3);
  if (!vids.length) vids = [{}, {}, {}];
  vids.forEach(function (v) {
    var el = document.createElement("div");
    el.className = "reel";
    var id = v.tiktok && (String(v.tiktok).match(/video\/(\d+)/) || [])[1];
    if (v.src) {
      el.innerHTML = '<video muted loop playsinline preload="none"' + (v.poster ? ' poster="' + esc(v.poster) + '"' : "") + ' src="' + esc(v.src) + '"></video>';
    } else if (id) {
      el.innerHTML = '<button class="reel-play" type="button" aria-label="לנגן סרטון מטיקטוק"><span><svg class="ico" aria-hidden="true"><use href="#i-play"/></svg></span><small>סרטון מטיקטוק</small></button>';
      el.querySelector("button").addEventListener("click", function () {
        el.innerHTML = '<iframe src="https://www.tiktok.com/embed/v2/' + id + '" title="סרטון של לירז מטיקטוק" allow="autoplay; encrypted-media; fullscreen" loading="lazy"></iframe>';
      });
    } else {
      el.classList.add("reel-ph");
      el.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#i-play"/></svg><span>כאן יבוא סרטון</span>';
    }
    reels.appendChild(el);
  });

  // local clips: only the one most in view plays, muted; nothing plays with reduced motion
  var clips = $$("video", reels);
  if (clips.length && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var ratio = new Map();
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { ratio.set(e.target, e.intersectionRatio); });
      var best = null, r = 0.6;
      clips.forEach(function (c) { if ((ratio.get(c) || 0) >= r) { best = c; r = ratio.get(c); } });
      clips.forEach(function (c) { if (c === best) { c.preload = "auto"; var p = c.play(); if (p) p.catch(function () {}); } else c.pause(); });
    }, { threshold: [0, .6, .8, 1] });
    clips.forEach(function (c) { io.observe(c); });
  }

  // TikTok's official profile embed, loaded on tap only
  $("#tt-load").addEventListener("click", function () {
    var box = $("#tt-profile");
    box.innerHTML = '<blockquote class="tiktok-embed" cite="https://www.tiktok.com/@' + esc(C.tiktok) + '" data-unique-id="' + esc(C.tiktok) + '" data-embed-type="creator" style="max-width:780px;min-width:288px;margin:0 auto"><section><a target="_blank" rel="noopener" href="https://www.tiktok.com/@' + esc(C.tiktok) + '">@' + esc(C.tiktok) + '</a></section></blockquote>';
    var s = document.createElement("script");
    s.async = true; s.src = "https://www.tiktok.com/embed.js";
    document.body.appendChild(s);
  });

  /* ---- floating button hides once the contact section is on screen ---- */
  var fab = $(".fab");
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { es.forEach(function (e) { fab.classList.toggle("off", e.isIntersecting); }); }, { threshold: 0.15 }).observe($("#contact"));
  }
})();
