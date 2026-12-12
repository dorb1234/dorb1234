/* Liraz Boutique Gifts: gallery, message composer, contact buttons */
(function () {
  var C = window.LIRAZ || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- Gallery: placeholders until real photos arrive.
     To add a photo: put the file in assets/gallery/ and set img: "assets/gallery/name.webp" ---- */
  var ITEMS = [
    { cat: "bouquet", title: "זר ורדים", img: "" },
    { cat: "gift", title: "מתנה בעבודת יד", img: "" },
    { cat: "bouquet", title: "זר צבעוני", img: "" },
    { cat: "event", title: "זר כלה", img: "" },
    { cat: "bouquet", title: "פרח בודד", img: "" },
    { cat: "gift", title: "מארז מתנה", img: "" },
    { cat: "event", title: "מתנה לאורחות", img: "" },
    { cat: "bouquet", title: "זר גדול", img: "" }
  ];
  var CAT = { bouquet: "זרים", gift: "מתנות", event: "אירועים" };
  var TINT = { bouquet: "", gift: "url(#g-rose2)", event: "url(#g-rose3)" };

  var grid = $("#grid");
  ITEMS.forEach(function (it) {
    var li = document.createElement("li");
    li.className = "tile";
    li.dataset.cat = it.cat;
    var media = it.img
      ? '<img src="' + it.img + '" alt="' + it.title + '" loading="lazy" decoding="async">'
      : '<div class="ph"><svg aria-hidden="true"><use href="#rose" style="--fill:' + (TINT[it.cat] || "url(#g-rose)") + '"/></svg><span>כאן תבוא תמונה</span></div>';
    li.innerHTML = media +
      '<div class="tile-cap"><span class="tag">' + CAT[it.cat] + '</span><b>' + it.title + '</b>' +
      '<button class="want" type="button">אני רוצה כזה</button></div>';
    li.querySelector(".want").addEventListener("click", function () {
      setMsg("היי לירז! ראיתי באתר את \"" + it.title + "\" ואשמח לשמוע פרטים על משהו דומה 🌹");
      $("#order").scrollIntoView({ behavior: "smooth" });
    });
    grid.appendChild(li);
  });

  function filter(f) {
    $$(".chips button").forEach(function (b) { b.setAttribute("aria-selected", String(b.dataset.f === f)); });
    $$(".tile", grid).forEach(function (t) { t.hidden = f !== "all" && t.dataset.cat !== f; });
  }
  $$(".chips button").forEach(function (b) { b.addEventListener("click", function () { filter(b.dataset.f); }); });
  $$("[data-jump]").forEach(function (a) { a.addEventListener("click", function () { filter(a.dataset.jump); }); });

  /* ---- Message composer ---- */
  var msg = $("#msg");
  var pick = { occ: "", kind: "", color: "" };
  var touched = false;

  function build() {
    var parts = ["היי לירז! הגעתי מהאתר 🌹"];
    var want = pick.kind && pick.kind !== "עוד לא יודע/ת" ? pick.kind : "משהו";
    var line = "אשמח ל" + (want === "משהו" ? "שמוע על משהו" : want);
    if (pick.occ) line += pick.occ === "סתם כי בא לי" ? ", סתם כי בא לי לפנק" : " ל" + pick.occ;
    if (pick.color) line += ", בצבעים " + pick.color;
    parts.push(line + ".");
    parts.push("מתי צריך: ");
    return parts.join("\n");
  }
  function setMsg(t) { msg.value = t; touched = true; syncWa(); }
  msg.addEventListener("input", function () { touched = true; syncWa(); });

  $$(".c-opts").forEach(function (g) {
    $$("button", g).forEach(function (b) {
      b.type = "button";
      b.addEventListener("click", function () {
        var on = b.getAttribute("aria-pressed") !== "true";
        $$("button", g).forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", String(on));
        pick[g.dataset.k] = on ? b.textContent.trim() : "";
        msg.value = build(); touched = false; syncWa();
      });
    });
  });
  msg.value = build();

  /* ---- Contact buttons ---- */
  var toast = $("#toast"), tt;
  function say(t) { toast.textContent = t; toast.classList.add("on"); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove("on"); }, 3200); }

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, no) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? ok() : no(); } catch (e) { no(e); }
      ta.remove();
    });
  }

  var igBtn = $("#send-ig");
  if (C.instagram) {
    igBtn.addEventListener("click", function () {
      // open the window synchronously so mobile browsers don't block it
      var w = window.open("https://ig.me/m/" + C.instagram, "_blank", "noopener");
      copy(msg.value).then(function () { say("ההודעה הועתקה. מדביקים אותה בצ'אט באינסטגרם 💌"); },
                           function () { say("פותחים את אינסטגרם. אפשר להעתיק את ההודעה מהתיבה"); });
      if (!w) location.href = "https://ig.me/m/" + C.instagram;
    });
  } else igBtn.hidden = true;

  var waBtn = $("#send-wa");
  function syncWa() {
    if (!C.whatsapp) return;
    waBtn.href = "https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent(msg.value);
  }
  if (C.whatsapp) {
    waBtn.hidden = false; syncWa();
    $$(".wa-only").forEach(function (a) { a.hidden = false; a.href = "https://wa.me/" + C.whatsapp; });
  }

  /* ---- Floating button hides once the order section is on screen ---- */
  var fab = $(".fab");
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { fab.classList.toggle("off", e.isIntersecting); });
    }, { threshold: 0.15 }).observe($("#order"));
  }
})();
