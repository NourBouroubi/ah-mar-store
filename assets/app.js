// أحمر — store.ah-mar.app
// No framework, no SDK: a few REST calls to the same Appwrite project the app
// uses, so the account, the library and the payments are all shared.

import { t, lang, LANGS, setLang, applyStatic, onIphone } from "/assets/i18n.js?v=20270101a";
export { t, lang, onIphone };

// Added to the Home Screen and opened from there. Only iPhone and iPad have
// navigator.standalone, so this is never true on Android.
export const installed = navigator.standalone === true;
// On iPhone the store opens from the Home Screen only: a phone's Safari and its
// Home Screen do not share a sign-in, and notifications exist only there. Every
// page stops here, except the legal ones, the way back from a payment, and the
// broadcast screen.
if (onIphone && !installed && !/^\/(install|success|failed|pay|privacy|terms|refund|contact|screen)(\.html)?$/.test(location.pathname)) {
  location.replace("/install.html");
  await new Promise(() => {});
}

export const CFG = {
  endpoint: "https://backend.ah-mar.app/v1",
  project: "6966d5030009343737c1",
  db: "68b4bcf9001027235773",
  libraryTable: "user_library_table",
  checkoutFunction: "store-checkout",
  coverBucket: "68b7621800212a5fa3a8",
  cacheUrl: "https://backend.ah-mar.app/v1/storage/buckets/store_cache/files/store_cache_v1/view?project=6966d5030009343737c1",
  appLink: "https://link.ah-mar.app",
  // Card payments through Paddle (merchant of record). `on: false`
  // hides them.
  paddle: { on: true, token: "live_2d66e79c9816e55569ef3c09ebe", environment: "production" },
};

/* ------------------------------------------------------------------ */
/* Appwrite REST                                                        */
/* ------------------------------------------------------------------ */

const FALLBACK_KEY = "ahmar_fallback_cookies";

function store(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch { /* private mode: cookies still work */ }
  return null;
}

export class ApiError extends Error {
  constructor(message, code, type) { super(message); this.code = code; this.type = type; }
}

export async function api(path, { method = "GET", body, query } = {}) {
  const url = new URL(CFG.endpoint + path);
  if (query) for (const [k, v] of Object.entries(query)) {
    if (Array.isArray(v)) v.forEach((item) => url.searchParams.append(k + "[]", item));
    else url.searchParams.set(k, v);
  }
  const headers = { "X-Appwrite-Project": CFG.project, "Content-Type": "application/json" };
  // Browsers that block the session cookie get it back as a header instead.
  const fallback = store(FALLBACK_KEY);
  if (fallback) headers["X-Fallback-Cookies"] = fallback;

  const res = await fetch(url, {
    method, headers, credentials: "include",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const fb = res.headers.get("X-Fallback-Cookies");
  if (fb) store(FALLBACK_KEY, fb);

  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) throw new ApiError(data.message || res.statusText, res.status, data.type);
  return data;
}

const q = (method, attribute, values) => JSON.stringify({ method, attribute, values });

/* ------------------------------------------------------------------ */
/* Account                                                              */
/* ------------------------------------------------------------------ */

let userPromise;
export function getUser(force = false) {
  if (!userPromise || force) userPromise = api("/account").catch(() => null);
  return userPromise;
}

export function signInWithGoogle(returnTo = location.href) {
  const failure = new URL("/account.html", location.origin);
  failure.searchParams.set("error", "oauth");
  failure.searchParams.set("next", returnTo);
  const url = new URL(CFG.endpoint + "/account/sessions/oauth2/google");
  url.searchParams.set("project", CFG.project);
  url.searchParams.set("success", returnTo);
  url.searchParams.set("failure", failure.toString());
  location.href = url.toString();
}

/** Apple's own sheet, then the same account the app makes for that Apple ID. */
let appleReady;
export function loadApple() {
  return appleReady ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js";
    s.onload = () => {
      window.AppleID.auth.init({ clientId: "com.melon.book.web", scope: "name email", redirectURI: "https://store.ah-mar.app/account.html", usePopup: true });
      resolve();
    };
    s.onerror = () => { appleReady = null; reject(new Error("apple")); };
    document.head.append(s);
  });
}
/** Call it straight from the tap, after loadApple: Safari blocks a late window. */
export async function signInWithApple() {
  const { authorization, user } = await window.AppleID.auth.signIn();
  const exec = await api("/functions/apple_auth_web/executions", {
    method: "POST",
    body: { async: false, method: "POST", path: "/", body: JSON.stringify({ identityToken: authorization.id_token, givenName: user?.name?.firstName, familyName: user?.name?.lastName }) },
  });
  const data = JSON.parse(exec.responseBody || "{}");
  if (!data.success) throw new ApiError(data.error || "server", exec.responseStatusCode || 500);
  return verifyEmailCode(data.userId, data.secret);
}

/** Sends a 6-digit code. Returns the userId the code belongs to. */
export async function sendEmailCode(email) {
  const token = await api("/account/tokens/email", {
    method: "POST", body: { userId: "unique()", email },
  });
  return token.userId;
}

export async function verifyEmailCode(userId, secret) {
  await api("/account/sessions/token", { method: "POST", body: { userId, secret } });
  return getUser(true);
}

export async function signOut() {
  // First, while the session still counts: this phone stops hearing the account's own news.
  const push = JSON.parse(store(PUSH_KEY) || "null");
  if (push) {
    store(PUSH_KEY, null);
    await Promise.race([tellPush({ action: "web_push_off", token: push.token }).catch(() => {}), new Promise((ok) => setTimeout(ok, 6000))]);
  }
  try { await api("/account/sessions/current", { method: "DELETE" }); } catch {}
  store(FALLBACK_KEY, null);
  userPromise = Promise.resolve(null);
}

/* ------------------------------------------------------------------ */
/* Catalogue & library                                                  */
/* ------------------------------------------------------------------ */

let catalogPromise;
export function getCatalog() {
  if (!catalogPromise) {
    // The cache is regenerated every few minutes; one fetch per 5-minute
    // window keeps it fresh and lets the edge cache serve everyone else.
    // store_cache deletes the file before writing the new one, and the edge
    // caches the 404 it serves in that gap for the whole window -- so a miss
    // is retried under a URL nobody else has asked for.
    const bucket = Math.floor(Date.now() / 300000);
    const load = (t) => fetch(`${CFG.cacheUrl}&t=${t}`).then((r) => {
      if (!r.ok) throw new Error("catalog " + r.status);
      return r.json();
    });
    const retry = (n) => new Promise((ok) => setTimeout(ok, 1200 * n))
      .then(() => load(`${bucket}r${Date.now()}`));
    catalogPromise = load(bucket)
      .catch(() => retry(1))
      .catch(() => retry(2))
      .then((d) => ({
        books: (d.books || []).map(normalizeBook),
        categories: d.categories || [],
      }));
    catalogPromise.catch(() => { catalogPromise = null; });
  }
  return catalogPromise;
}

function normalizeBook(b) {
  return {
    id: b.$id,
    title: (b.title || "").trim(),
    description: (b.description || "").trim(),
    cover: b.cover,
    price: Math.round(Number(b.price) || 0),
    pages: Number(b.page_count) || 0,
    isbn: b.isbn_number || "",
    web: Boolean(b.file), // opens in the web reader, as text or as pages
    author: b.author && typeof b.author === "object" ? b.author.name : "",
    category: b.category && typeof b.category === "object" ? b.category : null,
    createdAt: b.$createdAt,
  };
}

export async function getOwnedIds(user) {
  if (!user) return new Set();
  try {
    const res = await api(`/databases/${CFG.db}/collections/${CFG.libraryTable}/documents`, {
      query: { queries: [q("equal", "user_id", [user.$id]), JSON.stringify({ method: "select", values: ["$id", "books.$id"] }), JSON.stringify({ method: "limit", values: [1] })] },
    });
    const doc = res.documents && res.documents[0];
    const ids = (doc?.books || []).map((b) => (typeof b === "string" ? b : b.$id));
    return new Set(ids);
  } catch {
    return new Set();
  }
}

/** Asks the server to start a purchase. Prices are never sent from here. */
export async function startCheckout(bookIds, method) {
  const exec = await api(`/functions/${CFG.checkoutFunction}/executions`, {
    method: "POST",
    body: { body: JSON.stringify({ books: bookIds, method }), async: false, method: "POST", path: "/" },
  });
  let data = {};
  try { data = JSON.parse(exec.responseBody || "{}"); } catch {}
  if (exec.responseStatusCode >= 400 || !data.success) {
    throw new ApiError(data.error || "server", exec.responseStatusCode || 500, data.error);
  }
  return data;
}

/* ------------------------------------------------------------------ */
/* Notifications: the installed store on iPhone only                    */
/* ------------------------------------------------------------------ */

// The public half of the app's own Firebase project; nothing secret.
const FIREBASE = { apiKey: "AIzaSyAuVu9SSydVl4C8xoMvn993iyCeqDKlpBI", appId: "1:613551565685:web:4b378404d215d30fe8813c", messagingSenderId: "613551565685", projectId: "yash-ec3b8" };
const PUSH_KEY = "ahmar_push";
export const canPush = () => installed && "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
export const pushState = () => (!canPush() ? "none" : Notification.permission);

async function tellPush(body, wait = true) {
  const exec = await api("/functions/6a9d6c26001d87a97bd7/executions", { method: "POST", body: { async: !wait, method: "POST", path: "/", body: JSON.stringify(body) } });
  if (wait && !JSON.parse(exec.responseBody || "{}").success) throw new Error("push");
}
/** A reply was just written: whoever it answers is told now, not at the next look. */
export const tellReplies = () => tellPush({ action: "replies" }, false).catch(() => {});
async function joinPush() {
  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const base = "https://www.gstatic.com/firebasejs/12.6.0/";
  const [{ initializeApp, getApps }, { getMessaging, getToken }] = await Promise.all([import(base + "firebase-app.js"), import(base + "firebase-messaging.js")]);
  const token = await getToken(getMessaging(getApps()[0] || initializeApp(FIREBASE)), { serviceWorkerRegistration: reg });
  const old = JSON.parse(store(PUSH_KEY) || "null");
  // The account counts too: replies and gifts go to the phone of whoever is signed in.
  const uid = (await getUser())?.$id;
  if (!uid || (old?.v === 3 && old.token === token && old.uid === uid && Date.now() - old.at < 7 * 86400000)) return;
  await tellPush({ action: "web_push", token });
  store(PUSH_KEY, JSON.stringify({ v: 3, token, uid, at: Date.now() }));
}
/** Straight from a tap: Safari asks for permission only then. */
export async function askPush() {
  if (await Notification.requestPermission() !== "granted") return false;
  // Joining needs an account; a guest is joined on the first page after signing in.
  if (await getUser()) await joinPush();
  return true;
}
/** Asked once when the installed store first opens, and again a week after "later". */
function askPushFirst() {
  const KEY = "ahmar_push_ask";
  if (pushState() !== "default" || !/^\/((index|account)\.html)?$/.test(location.pathname) || Date.now() - Number(store(KEY) || 0) < 7 * 86400000) return;
  const box = document.createElement("div");
  box.className = "push-ask";
  box.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="push-h"><img src="/assets/apple-touch-icon.png?v=2" alt="" width="64" height="64">
    <h2 id="push-h">${t("pushTitle")}</h2><p>${t("pushP")}</p>
    <button class="btn btn-primary btn-block">${t("pushOn")}</button><button class="btn btn-block later">${t("pushLater")}</button></div>`;
  const [on, later] = box.querySelectorAll("button");
  const close = () => { store(KEY, String(Date.now())); box.remove(); };
  later.onclick = close;
  on.onclick = async () => {
    on.disabled = true;
    try { const ok = await askPush(); const user = await getUser(); toast(t(!ok ? "pushNo" : user ? "pushDone" : "pushDoneGuest")); if (ok) document.querySelector(".push-card")?.remove(); }
    catch { toast(t("pushFail")); }
    close();
  };
  document.body.append(box);
}
/** The card that offers notifications, where they can still be turned on. */
export function offerPush(box) {
  if (!box || pushState() !== "default") return;
  box.innerHTML = `<div class="push-card"><div><b>${t("pushTitle")}</b><p>${t("pushP")}</p></div><button class="btn btn-primary btn-sm">${t("pushOn")}</button></div>`;
  const go = box.querySelector("button");
  go.onclick = async () => {
    go.disabled = true;
    try { const ok = await askPush(); toast(t(ok ? "pushDone" : "pushNo")); box.innerHTML = ""; }
    catch { toast(t("pushFail")); go.disabled = false; }
  };
}
function keepPush() {
  if (pushState() === "granted") joinPush().catch(() => {});
  // Replies written in the app are looked for now and then, by whoever has the store open.
  const KEY = "ahmar_replies_at";
  if (Date.now() - Number(store(KEY) || 0) > 600000) { store(KEY, String(Date.now())); tellReplies(); }
}
/** The number on the icon is for what came while the store was closed. */
function clearBadge() { if (!document.hidden) navigator.clearAppBadge?.().catch(() => {}); }

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

export function coverUrl(fileId, width = 400) {
  if (!fileId) return "";
  return `${CFG.endpoint}/storage/buckets/${CFG.coverBucket}/files/${fileId}/preview?project=${CFG.project}&width=${width}&quality=82&output=webp`;
}

export const bookUrl = (id) => `/book.html?id=${encodeURIComponent(id)}`;
export const readUrl = (id) => `/read.html?b=${encodeURIComponent(id)}`;
// On iPhone and iPad books are read on the site; elsewhere in the app.
export const openInAppUrl = (bookId) => (bookId ? `${CFG.appLink}/b/${encodeURIComponent(bookId)}` : CFG.appLink);

const nf = new Intl.NumberFormat(lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-DZ" : "en-US");
export const currency = lang === "ar" ? "دج" : "DA";
export function formatPrice(dzd) {
  return dzd > 0 ? `${nf.format(dzd)} ${currency}` : t("free");
}

/** Same rule as store-checkout: dinars / 135, up to the next dollar, minus a cent. */
export function usdCents(dzd) {
  const dollars = Math.ceil(dzd / 135);
  return dollars < 1 ? 99 : dollars * 100 - 1;
}
export const formatUsd = (cents) => `$${(cents / 100).toFixed(2)}`;
export const paddleEnabled = () => Boolean(CFG.paddle.on && CFG.paddle.token);

let paddleReady;
export function loadPaddle() {
  if (!paddleReady) {
    paddleReady = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
      s.onload = () => {
        if (CFG.paddle.environment === "sandbox") window.Paddle.Environment.set("sandbox");
        window.Paddle.Initialize({ token: CFG.paddle.token });
        resolve(window.Paddle);
      };
      s.onerror = () => { paddleReady = null; reject(new Error("paddle")); };
      document.head.append(s);
    });
  }
  return paddleReady;
}

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function toast(message) {
  let el = document.querySelector(".toast");
  if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.append(el); }
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 3200);
}

export const ICON = {
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  again: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/></svg>',
  card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
  apple: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.05 12.54c-.03-2.6 2.12-3.85 2.22-3.91-1.21-1.77-3.1-2.01-3.77-2.04-1.6-.16-3.13.94-3.94.94-.81 0-2.07-.92-3.4-.9-1.75.03-3.36 1.02-4.26 2.58-1.82 3.15-.47 7.82 1.3 10.38.87 1.25 1.9 2.66 3.26 2.6 1.31-.05 1.8-.84 3.38-.84 1.58 0 2.02.84 3.4.82 1.41-.03 2.3-1.27 3.16-2.53 1-1.45 1.41-2.86 1.43-2.93-.03-.01-2.75-1.05-2.78-4.17zM14.45 4.9c.72-.87 1.2-2.08 1.07-3.29-1.03.04-2.29.69-3.03 1.56-.67.77-1.25 2-1.1 3.18 1.16.09 2.34-.59 3.06-1.45z"/></svg>',
  google: '<svg viewBox="0 0 24 24"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.8 3.6-4.9 6.7-4.9z"/></svg>',
};

let quizEnds = 0; // by this phone's clock; 0 while no countdown runs
function quizEntry() {
  const el = document.getElementById("tab-entry");
  if (!el) return;
  const s = Math.ceil(Math.max(0, quizEnds - Date.now()) / 1000);
  const now = !quizEnds ? t("quizEntryOpen") : s ? `${t("quizEntryEnds")} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : t("quizEntryOver");
  if (el.textContent !== now) el.textContent = now;
}

/** A dot on the channel tab when a post is newer than the last one seen there. */
function channelDot() {
  const tab = document.getElementById("tab-channel");
  if (tab.hasAttribute("aria-current")) return;
  api(`/databases/${CFG.db}/collections/channel_posts/documents`, {
    query: { queries: [JSON.stringify({ method: "select", values: ["$id", "createdAt"] }), JSON.stringify({ method: "orderDesc", attribute: "createdAt" }), JSON.stringify({ method: "limit", values: [1] })] },
  }).then((r) => {
    const last = r.documents[0]?.createdAt, KEY = "ahmar_channel_seen", old = store(KEY);
    if (!last) return;
    if (!old) store(KEY, last); // first visit: no fuss about older posts
    else if (last > old) tab.classList.add("dot");
  }).catch(() => {});
}

// iOS keeps an installed page in memory for days. On coming back to a tab, take
// the store's newer version if there is one, unless something is being typed or played.
let watching = false;
function keepCurrent() {
  const mine = new URL(import.meta.url).searchParams.get("v");
  if (watching || !mine || !document.getElementById("tabs")) return;
  watching = true;
  let checked = Date.now();
  document.addEventListener("visibilitychange", async () => {
    if (document.hidden || Date.now() - checked < 60000) return;
    checked = Date.now();
    try {
      const html = await (await fetch(location.pathname, { cache: "no-store" })).text();
      const now = html.match(/\/assets\/tabs\.js\?v=(\w+)/)?.[1];
      const busy = document.querySelector(".sheet, .push-ask") || [...document.querySelectorAll("input, textarea")].some((i) => i.value) || [...document.querySelectorAll("video, audio")].some((m) => !m.paused);
      if (now && now !== mine && !busy) location.reload();
    } catch { /* offline: stay as we are */ }
  });
}

/* ------------------------------------------------------------------ */
/* Shared header & footer                                               */
/* ------------------------------------------------------------------ */

export async function mountLayout() {
  applyStatic();
  const top = document.getElementById("top");
  if (top) {
    top.className = "top";
    // Installed on the home screen there is no browser bar: back and refresh are ours.
    const home = /^\/(index\.html)?$/.test(location.pathname), alone = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
    top.innerHTML = `<div class="wrap">
      ${home ? "" : `<button class="nav-icon" id="nav-back" aria-label="${t("goBack")}">${ICON.back}</button>`}
      ${alone && location.pathname !== "/account.html" ? `<button class="nav-icon" id="nav-again" aria-label="${t("refresh")}">${ICON.again}</button>` : ""}
      <a class="brand" href="/"><img src="/assets/logo-192.png" alt="" width="36" height="36"><div>${lang === "ar" ? "أحمر" : "Ahmar"}<small>${t("store")}</small></div></a>
      <div class="spacer"></div>
      <a class="nav-live" id="nav-quiz" href="/quiz.html" hidden><i></i>${t("quiz")}</a>
      <a class="nav-live" id="nav-live" href="/live.html"><i></i>${t("live")}</a>
      <label class="lang-pick"><b aria-hidden="true">${{ ar: "ع", fr: "FR", en: "EN" }[lang]}</b>
        <select id="lang" aria-label="Language">${Object.entries(LANGS).map(([c, n]) => `<option value="${c}" ${c === lang ? "selected" : ""}>${n}</option>`).join("")}</select>
      </label>
      <a id="nav-user" class="btn btn-ghost btn-sm" href="/account.html"${location.pathname === "/account.html" ? " hidden" : ""} aria-label="${t("signIn")}"><span class="wide">${t("signIn")}</span><span class="slim">${t("signInShort")}</span></a>
    </div>`;
    document.getElementById("nav-again")?.addEventListener("click", () => location.reload());
    if (!home) document.getElementById("nav-back").onclick = () => {
      // Back to the store page the visitor came from; never into the reader, a payment page or a sign-in.
      let from = ""; try { const u = new URL(document.referrer); if (u.origin === location.origin) from = u.pathname; } catch { /* opened directly */ }
      if (/^\/((index|account|book|live|quiz|channel)\.html)?$/.test(from) && from !== location.pathname && history.length > 1) history.back(); else location.href = "/";
    };
    document.getElementById("lang").onchange = (e) => setLang(e.target.value);
    if (installed) { askPushFirst(); clearBadge(); document.addEventListener("visibilitychange", clearBadge); }
    getUser().then((user) => {
      if (!user) return;
      if (installed) keepPush();
      if (installed && document.getElementById("tabs")) import("/assets/bell.js" + new URL(import.meta.url).search).then((m) => m.mountBell(user)).catch(() => {});
      const nav = document.getElementById("nav-user");
      const name = user.name || user.email || t("myAccount");
      nav.outerHTML = `<a class="user-chip" href="/account.html" title="${esc(t("myLibrary"))}"><span class="avatar">${esc(name.trim()[0] || "?")}</span><span>${esc(name)}</span></a>`;
    });
  }
  // Pulse the Live link while something is on air.
  api(`/databases/${CFG.db}/collections/live_streams/documents`, {
    query: { queries: [q("equal", "status", ["live"]), JSON.stringify({ method: "limit", values: [1] })] },
  }).then((r) => { if (r.total > 0) { document.getElementById("nav-live")?.classList.add("on"); document.getElementById("tab-live")?.classList.add("dot"); } }).catch(() => {});
  // The contest appears in the header only while one is on air or announced.
  const lookQuiz = () => fetch(CFG.endpoint.replace(/\/v1$/, "/quiz/now")).then((r) => (r.ok ? r.json() : null)).then((n) => {
    if (!n) return;
    const a = document.getElementById("nav-quiz"), bar = document.getElementById("tab-quiz");
    if (a) { a.hidden = !n.live && !n.next; a.classList.toggle("on", !!n.live); }
    if (!bar) return;
    quizEnds = n.live?.entryAt ? n.live.entryAt - n.now + Date.now() : 0;
    bar.hidden = !n.live;
    if (n.live && !bar.firstChild) bar.innerHTML = `<span>${t("quizOnAir")}<small id="tab-entry"></small></span><span>${t("quizJoin")}</span>`;
    quizEntry();
  }).catch(() => {});
  lookQuiz();
  // Like the app: the bar comes up by itself when a contest begins, and counts down the entry.
  if (document.getElementById("tab-quiz")) {
    setInterval(() => { if (!document.hidden) lookQuiz(); }, 15000);
    setInterval(quizEntry, 500);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) lookQuiz(); });
  }
  if (document.getElementById("tab-channel")) channelDot();
  if (installed) keepCurrent();
  const foot = document.getElementById("foot");
  if (foot) {
    foot.className = "foot";
    foot.innerHTML = `<div class="wrap">
      <div>© ${new Date().getFullYear()} ${lang === "ar" ? "أحمر" : "Ahmar"} — ${t("footerLine")}</div>
      <nav><a href="/terms.html">${t("terms")}</a><a href="/privacy.html">${t("privacy")}</a><a href="/refund.html">${t("refund")}</a><a href="/contact.html">${t("contact")}</a></nav>
      <div class="pay-logos" aria-label="${esc(t("payMethods"))}"><span>${t("edahabia")}</span><span>CIB</span>${paddleEnabled() ? "<span>Visa</span><span>Mastercard</span>" : ""}</div>
    </div>`;
  }
}
