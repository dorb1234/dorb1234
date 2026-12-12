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

  /* ---- drawn bouquet (illustration) in given colors ---- */
  var ROSES = [[150,78,40,10],[104,96,36,-20],[196,96,36,25],[126,132,38,40],[176,134,38,-35],[82,140,32,15],[220,140,32,-10],[150,112,30,60]];
  function shade(hex, k) { // k<0 darker, k>0 lighter
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255;
    var f = function (c) { return Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k); };
    return "rgb(" + f(r) + "," + f(g) + "," + f(b) + ")";
  }
  function bouquet(b) {
    var cols = b.colors || ["#d9708f"], wrap = b.wrap || "#f6ece4", rib = b.ribbon || "#c9577a";
    var h = '';
    h += '<path d="M150 300 L60 120 M150 300 L240 120" stroke="#7f9a72" stroke-width="3"/>';
    [[70,120,-40],[232,118,40],[96,70,-15],[206,66,20],[60,165,-60],[242,162,60]].forEach(function (l) {
      h += '<ellipse cx="' + l[0] + '" cy="' + l[1] + '" rx="26" ry="11" fill="#8fa883" stroke="#6f8a65" stroke-width="1.2" transform="rotate(' + l[2] + ' ' + l[0] + ' ' + l[1] + ')"/>';
    });
    h += '<path d="M44 178 L70 74 L150 108 L230 74 L256 178Z" fill="' + shade(wrap, -.06) + '" stroke="' + shade(wrap, -.16) + '" stroke-width="1.5"/>';
    ROSES.forEach(function (r, i) {
      var c = cols[i % cols.length];
      h += '<use href="#rose" x="' + (r[0] - r[2]) + '" y="' + (r[1] - r[2]) + '" width="' + r[2] * 2 + '" height="' + r[2] * 2 + '" style="color:' + c + '" transform="rotate(' + r[3] + ' ' + r[0] + ' ' + r[1] + ')"/>';
    });
    h += '<path d="M40 164 Q150 196 260 164 L178 312 Q150 320 122 312Z" fill="' + wrap + '" stroke="' + shade(wrap, -.14) + '" stroke-width="1.5"/>';
    h += '<path d="M40 164 L122 312 M260 164 L178 312" stroke="' + shade(wrap, -.1) + '" stroke-width="1.5" fill="none"/>';
    h += '<path d="M150 182 L132 300 M150 182 L168 300" stroke="' + shade(wrap, -.05) + '" stroke-width="1.2" fill="none" opacity=".8"/>';
    h += '<path d="M150 236 C128 210 96 210 98 228 C100 246 130 246 150 240Z" fill="' + rib + '"/>' +
         '<path d="M150 236 C172 210 204 210 202 228 C200 246 170 246 150 240Z" fill="' + shade(rib, -.1) + '"/>' +
         '<path d="M146 240 L126 286 L136 282 L140 290 L150 242Z M154 240 L174 286 L164 282 L160 290 L150 242Z" fill="' + shade(rib, -.18) + '"/>' +
         '<ellipse cx="150" cy="238" rx="9" ry="8" fill="' + shade(rib, -.25) + '"/>' +
         '<path d="M106 226 C112 218 124 218 134 226" stroke="rgba(255,255,255,.35)" stroke-width="2" fill="none" stroke-linecap="round"/>';
    return h;
  }
  var hero = $("#hero-bq");
  if (hero) hero.innerHTML = bouquet({ colors: ["#d9708f", "#f2d3c4", "#9c2a4c", "#f0a3b8"], wrap: "#fbf3ec", ribbon: "#c9577a" });

  /* ---- bouquets ---- */
  var grid = $("#grid");
  (C.bouquets || []).forEach(function (b, i) {
    var li = document.createElement("li");
    li.className = "tile";
    li.innerHTML = (b.img
      ? '<img src="' + esc(b.img) + '" alt="' + esc(b.title) + '" loading="lazy" decoding="async">'
      : '<div class="art" style="--bg:' + shade((b.colors || ["#f6c3cf"])[0], .86) + '"><svg class="bq" viewBox="0 0 300 330" aria-hidden="true">' + bouquet(b) + '</svg><span class="badge">איור להמחשה</span></div>') +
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
      var samp = [["#d9708f","#f2d3c4","#9c2a4c"],["#f6e6da","#efcfc0","#c9577a"],["#a3213f","#f4e7dc","#8c1733"]][reels.children.length % 3];
      el.innerHTML = '<a class="reel-card" href="' + (URL.tt || "#contact") + '" target="_blank" rel="noopener">' +
        '<svg class="bq" viewBox="0 0 300 330" aria-hidden="true">' + bouquet({ colors: samp, wrap: "#fbf3ec", ribbon: samp[2] }) + '</svg>' +
        '<span class="reel-btn"><svg class="ico" aria-hidden="true"><use href="#i-play"/></svg></span>' +
        '<span class="reel-t"><svg class="ico" aria-hidden="true"><use href="#i-tt"/></svg>לצפייה בטיקטוק של לירז</span></a>';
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
