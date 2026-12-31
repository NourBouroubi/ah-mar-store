// The app's four tabs, for the store opened from an iPhone's Home Screen only.
// A plain script, run before the first paint, so the bar never blinks in.
(function () {
  if (navigator.standalone !== true) return;
  var p = location.pathname, q = new URLSearchParams(location.search), l = q.get("lang");
  try { l = l || localStorage.getItem("ahmar_lang"); } catch (e) { /* Arabic */ }
  if (l !== "fr" && l !== "en") l = "ar";
  var here = /^\/(index(\.html)?)?$/.test(p) ? "store" : /^\/account/.test(p) ? "books" : /^\/live/.test(p) && !q.get("id") ? "live" : /^\/channel/.test(p) ? "channel" : "";
  var root = document.documentElement;
  root.lang = l; root.dir = l === "ar" ? "rtl" : "ltr";
  if (!here) return;
  root.classList.add("tabbed", "t-" + here);
  var css = document.createElement("style");
  css.textContent = "@view-transition{navigation:auto}@media(prefers-reduced-motion:reduce){@view-transition{navigation:none}}::view-transition-group(root){animation-duration:.16s}";
  document.head.append(css);
  var svg = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; };
  var tabs = [
    ["store", "/", { ar: "المتجر", fr: "Boutique", en: "Store" }, '<path d="M4 10.5V20a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9.500M3 8l1.600-4.200A1.200 1.200 0 0 1 5.700 3h12.600a1.200 1.200 0 0 1 1.100.8L21 8a3 3 0 0 1-6 .3 3 3 0 0 1-6 0A3 3 0 0 1 3 8zM9.500 21v-5h5v5"/>'],
    ["books", "/account.html", { ar: "مكتبتي", fr: "Mes livres", en: "My books" }, '<path d="M12 6.500C10 4.800 7 4 3 4v14c4 0 7 .8 9 2.500 2-1.700 5-2.500 9-2.500V4c-4 0-7 .8-9 2.500zM12 6.500v14"/>'],
    ["live", "/live.html", { ar: "البث", fr: "Direct", en: "Live" }, '<rect x="9" y="2.500" width="6" height="11.500" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.500M8.500 21.500h7"/>'],
    ["channel", "/channel.html", { ar: "القناة", fr: "Canal", en: "Channel" }, '<path d="M16 9.500V7a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v9l3.500-2.500H8M11 9.500h7a3 3 0 0 1 3 3V21l-3.500-2.500H11a3 3 0 0 1-3-3v-3a3 3 0 0 1 3-3z"/>']
  ];
  var nav = document.createElement("nav");
  nav.className = "tabs"; nav.id = "tabs";
  nav.innerHTML = '<a class="tab-quiz" id="tab-quiz" href="/quiz.html" hidden></a><div>' + tabs.map(function (t) {
    return '<a id="tab-' + t[0] + '" href="' + t[1] + '"' + (t[0] === here ? ' aria-current="page"' : "") + ">" + svg(t[3]) + "<span>" + t[2][l] + "</span></a>";
  }).join("") + "</div>";
  document.body.append(nav);
  // The tab already open goes to its top instead of loading again.
  nav.addEventListener("click", function (e) {
    var a = e.target.closest('[aria-current="page"]');
    if (!a) return;
    e.preventDefault();
    var feed = document.getElementById("feed");
    (feed || window).scrollTo({ top: 0, behavior: "smooth" });
  });
})();
