// install.html on an iPhone in Safari: a drawn phone that shows where to press,
// one step at a time. The words on its buttons follow the phone's own language,
// not the store's, because those are the words the reader has to find.
import { t, lang, toast } from "/assets/app.js?v=20261231i";

const ua = navigator.userAgent;
const ipad = !/iPhone|iPod/.test(ua);
// Safari 26 hides Share behind three dots, and the wanted line behind an arrow.
const dots = !ipad && Number(/Version\/(\d+)/.exec(ua)?.[1]) >= 26;
const phone = /^(ar|fr)/.exec(navigator.language)?.[0] || "en";
const L = {
  share: { ar: "مشاركة", fr: "Partager", en: "Share" },
  add: { ar: "إضافة إلى الشاشة الرئيسية", fr: "Sur l’écran d’accueil", en: "Add to Home Screen" },
  ok: { ar: "إضافة", fr: "Ajouter", en: "Add" },
};
const w = (k) => `<bdi>${L[k][phone]}</bdi>`;

const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  share: svg('<path d="M12 15V3m-4 4 4-4 4 4M7 10H5v11h14V10h-2"/>'),
  plus: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>'),
  down: svg('<path d="m6 9 6 6 6-6"/>'),
  dots: svg('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.4"/>'),
};
const logo = '<img src="/assets/apple-touch-icon.png?v=2" alt="">';
const lines = (n) => '<i class="ln"></i>'.repeat(n);
const page = `<div class="p-page">${logo}${lines(2)}</div>`;

const bar = (hit) => (dots
  ? `<div class="p-bar"><span class="p-round"></span><span class="p-url">store.ah-mar.app</span><span class="p-round${hit ? " hit" : ""}">${I.dots}</span></div>`
  : `<div class="p-bar old${ipad ? " up" : ""}"><span></span><span></span><span class="${hit ? "hit" : ""}">${I.share}</span><span></span><span></span></div>`);

const S = {
  dots: { pic: page + bar(true), icon: I.dots, text: "stepDots", more: "stepDotsMore" },
  menu: { pic: `${page}<div class="p-menu"><div class="hit">${I.share}${w("share")}</div><div>${lines(1)}</div><div>${lines(1)}</div></div>${bar(false)}`, icon: I.share, text: "stepShare", say: "share" },
  share: { pic: page + bar(true), icon: I.share, text: ipad ? "stepSharePad" : "stepShareBar" },
  arrow: { pic: `${page}<div class="p-sheet"><div class="p-apps"><b></b><b></b><b></b><b></b></div><div class="p-apps act"><b></b><b></b><b></b><b class="hit">${I.down}</b></div></div>`, icon: I.down, text: "stepArrow", more: "stepArrowMore" },
  add: { pic: `${page}<div class="p-sheet tall"><div class="p-row">${lines(1)}</div><div class="p-row">${lines(1)}</div><div class="p-row hit">${I.plus}${w("add")}</div><div class="p-row">${lines(1)}</div></div>`, icon: I.plus, text: "stepAdd", say: "add", more: dots ? "" : "stepAddMore" },
  ok: { pic: `<div class="p-sheet full"><div class="p-head"><span class="p-round"></span><span class="p-ok hit">${w("ok")}</span></div><div class="p-name">${logo}<bdi>أحمر</bdi></div><div class="p-row">${lines(1)}<em class="p-on"></em></div></div>`, icon: `<strong>${w("ok")}</strong>`, text: "stepOk", say: "ok", more: "stepOkMore" },
  open: { pic: `<div class="p-home"><b></b><b></b><b></b><b></b><b></b><span class="hit">${logo}<bdi>أحمر</bdi></span></div>`, icon: logo, text: "stepOpen", more: "stepOpenMore" },
};
const steps = (dots ? ["dots", "menu", "arrow", "add", "ok", "open"] : ["share", "add", "ok", "open"]).map((k) => S[k]);
const num = new Intl.NumberFormat(lang === "ar" ? "ar-DZ" : lang);
const line = (s) => t(s.text).replace("{x}", s.say ? `<q>${w(s.say)}</q>` : "");

export function showSteps(main) {
  main.innerHTML = `<div class="panel install">
    <h1>${t("installTitle")}</h1>
    <p>${t("installP")}</p>
    <div class="phone" aria-hidden="true"><div class="p-screen" dir="${phone === "ar" ? "rtl" : "ltr"}"></div></div>
    <div class="now"></div>
    <ol class="how">${steps.map((s, i) => `<li><button type="button"><span class="n">${num.format(i + 1)}</span><b>${line(s)}</b><span class="pic">${s.icon}</span></button></li>`).join("")}</ol>
  </div>
  ${ipad ? "" : `<div class="start-here">${t("startHere")} <span>${dots ? I.dots : I.share}</span>${I.down}</div>`}`;

  const screen = main.querySelector(".p-screen"), now = main.querySelector(".now"), items = [...main.querySelectorAll(".how li")];
  let at = 0, timer;
  const show = (i) => {
    at = i;
    screen.innerHTML = steps[i].pic;
    now.innerHTML = `<b><span class="n">${num.format(i + 1)}</span><span>${line(steps[i])}</span></b>${steps[i].more ? `<small>${t(steps[i].more)}</small>` : ""}`;
    items.forEach((li, n) => { li.classList.toggle("on", n === i); li.firstChild.setAttribute("aria-current", n === i ? "step" : "false"); });
  };
  const play = () => { clearInterval(timer); timer = setInterval(() => show((at + 1) % steps.length), 3200); };
  // A step the reader touches stays on the drawn phone until they touch another.
  items.forEach((li, i) => { li.firstChild.onclick = () => { clearInterval(timer); show(i); main.scrollIntoView({ block: "start", behavior: "smooth" }); }; });
  show(0);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) play();
}

/** Inside Instagram, Chrome and the like the way to the Home Screen starts in Safari. */
export function showOpenSafari(main) {
  const url = location.origin + "/install.html";
  main.innerHTML = `<div class="panel install"><img class="big" src="/assets/apple-touch-icon.png?v=2" alt="" width="84" height="84">
    <h1>${t("inAppTitle")}</h1><p>${t("inAppP")}</p>
    <div class="stack"><a class="btn btn-primary btn-block" href="x-safari-${url}">${t("openSafari")}</a>
    <button class="btn btn-ghost btn-block" id="copy">${t("copyLink")}</button></div></div>`;
  document.getElementById("copy").onclick = async () => {
    try { await navigator.clipboard.writeText(url); toast(t("copied")); } catch { prompt(t("copyLink"), url); }
  };
}
