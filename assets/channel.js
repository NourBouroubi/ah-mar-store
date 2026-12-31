// The channel, for the store on an iPhone's Home Screen: the same posts,
// reactions, votes and comments as the app's own channel tab.
//  * posts, comments -> read directly; polled signed out on a shared ?t= bucket
//  * comment         -> direct createDocument, author-only update/delete
//  * react/vote/view -> the channel_notify function, as the app does

import { CFG, api, getUser, getCatalog, getOwnedIds, installed, mountLayout, esc, toast, t, lang, ICON } from "/assets/app.js?v=20261231l";

if (!installed) { location.replace("/"); await new Promise(() => {}); }
mountLayout();
document.title = `${t("channel")} — ${lang === "ar" ? "أحمر" : "Ahmar"}`;

const NOTIFY = "/functions/6a9d6c26001d87a97bd7/executions";
const EMOJIS = ["🍉", "🍓", "🥦", "👍", "👎"];
const PAGE = 15, TALK = 100;
const q = (method, attribute, values) => JSON.stringify({ method, ...(attribute && { attribute }), ...(values && { values }) });
const docs = (col) => `/databases/${CFG.db}/collections/${col}/documents`;
const $ = (id) => document.getElementById(id);
const feed = $("feed"), params = new URLSearchParams(location.search);
const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  eye: svg('<path d="M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  talk: svg('<path d="M21 12a8 8 0 0 1-8 8H4l2-3.500A8 8 0 1 1 21 12z"/>'),
  share: svg('<path d="M12 15V3M8 6.500 12 3l4 3.500M6 11H5v10h14V11h-1"/>'),
  go: svg('<path d="m9 5 7 7-7 7"/>'),
  gold: '<svg class="gold" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 1.500 2.800 2.300 3.600-.3.900 3.500 3 2-1.300 3.400 1.300 3.400-3 2-.9 3.500-3.600-.3L12 23.300 9.200 21l-3.600.3-.9-3.500-3-2L3 12.400 1.700 9l3-2 .9-3.500 3.600.3z"/><path d="m7.800 12.300 2.900 2.900 5.500-5.700" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const locale = lang === "ar" ? "ar-DZ-u-nu-latn" : lang === "fr" ? "fr-FR" : "en-GB";
const hm = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hour12: false });
const dm = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });
const dmy = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" });
const dayName = (at) => {
  const d = new Date(at), ago = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86400000);
  return ago === 0 ? t("today") : ago === 1 ? t("yesterday") : (d.getFullYear() === new Date().getFullYear() ? dm : dmy).format(d);
};
const compact = (n) => (n < 1000 ? String(n) : n < 1e6 ? `${(n / 1000).toFixed(n < 10000 ? 1 : 0)}K` : `${(n / 1e6).toFixed(1)}M`);
const web = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
const counts = (raw) => { try { const o = typeof raw === "string" ? JSON.parse(raw || "{}") : raw || {}; return Object.fromEntries(Object.entries(o).filter(([, n]) => Number(n) > 0)); } catch { return {}; } };
const face = (name, url) => `<span class="face">${web(url) ? `<img src="${esc(url)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : esc((name || "?").trim()[0] || "?")}</span>`;

const user = await getUser();
const uid = user?.$id || "";
const mineIn = (list, id = uid) => (id && (list || []).find((e) => e.startsWith(id + "="))?.slice(id.length + 1)) || "";
const toSignIn = () => { location.href = "/account.html?next=" + encodeURIComponent("/channel.html" + (sheet ? "?p=" + sheet.post.$id + "&c=" : "")); };

/** The channel's own function. Returns its answer, or null. */
async function ask(body, wait = true) {
  try {
    const e = await api(NOTIFY, { method: "POST", body: { async: !wait, method: "POST", path: "/", body: JSON.stringify(body) } });
    if (!wait) return {};
    const out = JSON.parse(e.responseBody || "{}");
    return out.success ? out : null;
  } catch { return null; }
}
/** Signed out and identical for everyone in the same few seconds, so the edge answers a crowd. */
async function poll(col, queries, seconds) {
  const qs = queries.map((x) => "queries[]=" + encodeURIComponent(x)).join("&");
  try {
    const r = await fetch(`${CFG.endpoint}${docs(col)}?${qs}&t=${Math.floor(Date.now() / (seconds * 1000))}`, { credentials: "omit", headers: { "X-Appwrite-Project": CFG.project, "X-Appwrite-Response-Format": "1.8.0" } });
    return r.ok ? (await r.json()).documents : null;
  } catch { return null; }
}

/* ------------------------------ Header ------------------------------ */

let channel = { name: "", avatarUrl: "" };
function drawTop() {
  $("chan-top").innerHTML = `${face(channel.name || t("channel"), channel.avatarUrl)}<div><b>${esc(channel.name || t("channel"))}${channel.name ? I.gold : ""}</b><small>${t("channel")}</small></div><button class="round" id="find" aria-label="${esc(t("chSearch"))}">${ICON.search}</button>`;
  $("find").onclick = openSearch;
}
drawTop();
api(`${docs("channel_settings")}/channel`).then((d) => { if (d.name) { channel = d; if ($("find")) drawTop(); } }).catch(() => {});

let results = null; // posts found, while searching
function openSearch() {
  $("chan-top").innerHTML = `<input id="term" type="search" enterkeyhint="search" autocomplete="off" placeholder="${esc(t("chSearch"))}"><button class="round" id="done" aria-label="${esc(t("close"))}">${ICON.x}</button>`;
  const term = $("term"); let timer, turn = 0;
  term.focus();
  $("done").onclick = () => { turn++; clearTimeout(timer); results = null; drawTop(); draw(); };
  term.oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const mine = ++turn, s = term.value.trim();
      if (!s) { results = null; draw(); return; }
      try {
        const r = await api(docs("channel_posts"), { query: { queries: [q("search", "content", [s]), q("orderDesc", "createdAt"), q("limit", "", [30])] } });
        if (mine === turn) { results = r.documents; draw(); }
      } catch { if (mine === turn) toast(t("chLoadFail")); }
    }, 350);
  };
}

/* ------------------------------- Posts ------------------------------- */

let posts = [], more = true, loading = false;
const find = (id) => posts.find((p) => p.$id === id) || (results || []).find((p) => p.$id === id) || (sheet?.post.$id === id ? sheet.post : null);

/** The publisher's Markdown: bold, italics, links, lists and headings. */
function rich(src) {
  const kept = [];
  const link = (href, text) => { kept.push(`<a href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}</a>`); return `\u0001${kept.length - 1}\u0001`; };
  let s = String(src || "").replace(/\u0001/g, "").trim()
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, a, b) => link(b, a))
    .replace(/https?:\/\/[^\s<>\u0001]+/g, (m) => { const end = m.match(/[.,;:!?،؛؟)]+$/)?.[0] || ""; const u = end ? m.slice(0, -end.length) : m; return link(u, u) + end; });
  s = esc(s)
    .replace(/^#{1,6}\s+(.+)$/gm, "<b>$1</b>")
    .replace(/^[*-]\s+/gm, "• ")
    .replace(/\*\*([^\n]+?)\*\*/g, "<b>$1</b>")
    .replace(/(^|[^\p{L}\p{N}*])\*([^\s*][^*\n]*?)\*(?!\*)/gu, "$1<i>$2</i>")
    .replace(/(^|[^\p{L}\p{N}_])_([^\s_][^_\n]*?)_(?![\p{L}\p{N}_])/gu, "$1<i>$2</i>")
    .replace(/\n/g, "<br>");
  return s.replace(/\u0001(\d+)\u0001/g, (_, n) => kept[n]);
}
const ratio = (p) => { const w = Number(p.mediaWidth), h = Number(p.mediaHeight); return w > 0 && h > 0 ? Math.min(2, Math.max(.72, w / h)) : 4 / 3; };
function media(p) {
  const u = esc(web(p.mediaUrl)), box = `style="aspect-ratio:${ratio(p).toFixed(3)}"`;
  if (p.mediaType === "image" && u) return `<img class="post-media" data-look src="${u}" alt="" loading="lazy" ${box}>`;
  if (p.mediaType === "video" && u) return `<video class="post-media" src="${u}" ${web(p.thumbnailUrl) ? `poster="${esc(p.thumbnailUrl)}" preload="none"` : 'preload="metadata"'} controls playsinline ${box}></video>`;
  if (p.mediaType === "album") return `<div class="album">${(p.mediaUrls || []).filter(web).map((x) => `<img class="post-media" data-look src="${esc(x)}" alt="" loading="lazy">`).join("")}</div>`;
  return "";
}
function pollHtml(p) {
  if (p.mediaType !== "poll" || !p.pollOptions?.length) return "";
  const v = counts(p.pollVotes), total = Object.values(v).reduce((a, b) => a + b, 0);
  const mine = (p.poll_voter_ids || []).filter((e) => uid && e.startsWith(uid + "=")).map((e) => Number(e.split("=").pop()));
  return `<div class="poll">${p.pollQuestion ? `<b dir="auto">${esc(p.pollQuestion)}</b>` : ""}${p.pollOptions.map((o, i) => {
    const pc = total ? Math.round(((v[i] || 0) / total) * 100) : 0;
    return `<button data-vote="${i}" aria-pressed="${mine.includes(i)}" ${p.pollClosed ? "disabled" : ""}><i style="width:${pc}%"></i><span dir="auto">${esc(o)}</span><span>${pc}%</span></button>`;
  }).join("")}<small>${p.pollClosed ? t("pollClosed") : t(p.pollMultiple ? "pollMany" : "pollOne")} · ${total} ${t("pollVotes")}</small></div>`;
}
const reactsHtml = (d) => { const mine = mineIn(d.reacted_user_ids); return `<div class="reacts">${Object.entries(counts(d.reactions)).sort((a, b) => b[1] - a[1]).map(([e, n]) => `<button data-emoji="${esc(e)}" aria-pressed="${e === mine}">${esc(e)} ${compact(n)}</button>`).join("")}</div>`; };
function footHtml(p) {
  let faces = []; try { faces = JSON.parse(p.recentCommenters || "[]").slice(0, 3); } catch { /* none recorded */ }
  const today = new Date(p.createdAt).toDateString() === new Date().toDateString();
  return `<div class="post-foot">${reactsHtml(p)}<div class="post-meta">${p.isEdited ? t("edited") + " · " : ""}${I.eye}${compact(p.viewsCount || 0)}&nbsp; ${today ? hm.format(new Date(p.createdAt)) : dm.format(new Date(p.createdAt))}</div></div>
    <button class="post-talk" data-talk>${faces.length ? `<span class="faces">${faces.map((f) => face(f.n, f.a)).join("")}</span>` : I.talk}<span>${p.commentsCount > 0 ? `${t("comments")} (${compact(p.commentsCount)})` : t("addComment")}</span><span class="go">${I.go}</span></button>`;
}
function postHtml(p) {
  const l = web(p.linkUrl) && p.linkTitle;
  return `<div class="post-row" data-id="${esc(p.$id)}"><article class="post">
    ${p.isPinned ? `<div class="post-pin">📌 ${t("chPinned")}</div>` : ""}${media(p)}
    ${p.content?.trim() ? `<div class="post-text" dir="auto">${rich(p.content)}</div>` : ""}
    ${l ? `<a class="post-link" href="${esc(p.linkUrl)}" target="_blank" rel="noopener"><small dir="ltr">${esc(new URL(p.linkUrl).host.replace(/^www\./, ""))}</small><b dir="auto">${esc(p.linkTitle)}</b>${web(p.linkImage) ? `<img src="${esc(p.linkImage)}" alt="" loading="lazy">` : ""}</a>` : ""}
    ${p.mediaType === "audio" && web(p.mediaUrl) ? `<audio controls preload="none" src="${esc(p.mediaUrl)}"></audio>` : ""}
    <div class="poll-box">${pollHtml(p)}</div><div class="foot-box">${footHtml(p)}</div></article>
    <button class="round" data-share aria-label="${esc(t("chShare"))}">${I.share}</button></div>`;
}

function draw() {
  const list = results || posts;
  if (!list.length) { feed.innerHTML = `<div class="empty fill">${t(results ? "noMatchCh" : "chEmpty")}</div>`; return; }
  // Newest first in the page; the column is reversed, so it is the lowest on screen.
  feed.innerHTML = list.map((p, i) => {
    const older = list[i + 1];
    const opens = !older || new Date(older.createdAt).toDateString() !== new Date(p.createdAt).toDateString();
    return postHtml(p) + (opens ? `<div class="day">${esc(dayName(p.createdAt))}</div>` : "");
  }).join("") + `<div class="fill" id="older"></div>`;
  feed.querySelectorAll(".post-row").forEach((r) => seen.observe(r));
  if (!results && more) oldest.observe($("older"));
}
/** Redraws a post's counters alone, so a video that is playing goes on. */
function refresh(p) {
  feed.querySelectorAll(`[data-id="${CSS.escape(p.$id)}"]`).forEach((row) => {
    const a = row.querySelector(".foot-box"), b = row.querySelector(".poll-box"), x = footHtml(p), y = pollHtml(p);
    if (a.dataset.h !== x) { a.innerHTML = x; a.dataset.h = x; }
    if (b.dataset.h !== y) { b.innerHTML = y; b.dataset.h = y; }
  });
}

async function loadOlder() {
  if (loading || !more) return;
  loading = true;
  try {
    const last = posts.at(-1);
    const r = await api(docs("channel_posts"), { query: { queries: [q("orderDesc", "createdAt"), q("limit", "", [PAGE]), ...(last ? [q("cursorAfter", "", [last.$id])] : [])] } });
    more = r.documents.length === PAGE;
    posts.push(...r.documents.filter((d) => !posts.some((p) => p.$id === d.$id)));
    const at = feed.scrollTop;
    if (!results) { draw(); feed.scrollTop = at; }
  } catch {
    if (!posts.length) {
      feed.innerHTML = `<div class="empty fill">${t("chLoadFail")}<br><button class="btn btn-primary" style="margin-top:14px">${t("refresh")}</button></div>`;
      feed.querySelector("button").onclick = loadOlder;
    }
  } finally { loading = false; }
  markSeen();
}
function markSeen() {
  if (posts[0] && !document.hidden) try { localStorage.setItem("ahmar_channel_seen", posts[0].createdAt); } catch { /* the dot stays */ }
}
const oldest = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) loadOlder(); }, { root: feed, rootMargin: "800px" });

// A view is counted once per phone, and sent in small batches.
const VIEWS = "ahmar_channel_views";
let viewed; try { viewed = new Set(JSON.parse(localStorage.getItem(VIEWS) || "[]")); } catch { viewed = new Set(); }
const waiting = new Set(); let viewTimer;
const seen = new IntersectionObserver((list) => {
  if (!uid) return;
  for (const e of list) {
    const id = e.target.dataset.id;
    // Half of the post, or half of the screen for a post taller than it.
    if (!e.isIntersecting || viewed.has(id) || (e.intersectionRatio < .5 && e.intersectionRect.height < feed.clientHeight / 2)) continue;
    viewed.add(id); waiting.add(id);
    clearTimeout(viewTimer);
    viewTimer = setTimeout(() => {
      const ids = [...waiting]; waiting.clear();
      ask({ action: "view", post_ids: ids }, false);
      try { localStorage.setItem(VIEWS, JSON.stringify([...viewed].slice(-500))); } catch { /* counted again next time */ }
    }, 3000);
  }
}, { root: feed, threshold: [0, .25, .5] });

const touched = new Map(); // id -> last tap, so a slightly older poll never undoes it
const fresh = (id) => Date.now() - (touched.get(id) || 0) < 10000;
const COUNTERS = [q("select", "", ["$id", "$createdAt", "createdAt", "viewsCount", "reactions", "commentsCount", "recentCommenters", "isPinned", "pollVotes", "isEdited"]), q("orderDesc", "$createdAt"), q("limit", "", [20])];
const gone = new Set();
async function tick() {
  if (document.hidden || !posts.length || results) return;
  const list = await poll("channel_posts", COUNTERS, 5);
  if (!list || results) return;
  let redraw = false;
  for (const d of list) {
    const p = posts.find((x) => x.$id === d.$id);
    if (!p || (d.isEdited && !p.isEdited)) {
      if (!p && d.createdAt < posts[0].createdAt) continue;
      const whole = await api(`${docs("channel_posts")}/${d.$id}`).catch(() => null);
      if (!whole) continue;
      if (p) Object.assign(p, whole); else { posts.push(whole); posts.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)); }
      redraw = true;
      continue;
    }
    if (p.isPinned !== d.isPinned) { p.isPinned = d.isPinned; redraw = true; }
    p.viewsCount = Math.max(p.viewsCount || 0, d.viewsCount || 0);
    p.commentsCount = d.commentsCount; p.recentCommenters = d.recentCommenters;
    if (!fresh(p.$id)) { p.reactions = d.reactions; p.pollVotes = d.pollVotes; }
    refresh(p);
  }
  // A post missing from two answers in a row was deleted.
  const from = list.length < 20 ? "" : list.at(-1).createdAt;
  for (const p of [...posts]) {
    if (list.some((d) => d.$id === p.$id) || p.createdAt <= from) { gone.delete(p.$id); continue; }
    if (gone.has(p.$id)) { posts = posts.filter((x) => x !== p); redraw = true; } else gone.add(p.$id);
  }
  const playing = [...feed.querySelectorAll("video,audio")].some((m) => !m.paused);
  if (redraw && !playing) { const at = feed.scrollTop; draw(); feed.scrollTop = at; }
  markSeen();
}
setInterval(tick, 5000);
document.addEventListener("visibilitychange", tick);

/* ------------------------- Reactions and votes ------------------------- */

async function react(d, emoji, kind) {
  if (!uid) return toSignIn();
  if (d.busy) return;
  d.busy = true;
  const old = { reactions: d.reactions, reacted_user_ids: d.reacted_user_ids }, had = mineIn(d.reacted_user_ids), n = counts(d.reactions);
  if (had) n[had] = Math.max(0, (n[had] || 1) - 1);
  if (had !== emoji) n[emoji] = (n[emoji] || 0) + 1;
  d.reactions = JSON.stringify(n);
  d.reacted_user_ids = [...(d.reacted_user_ids || []).filter((e) => !e.startsWith(uid + "=") && e !== uid), ...(had !== emoji ? [`${uid}=${emoji}`] : [])];
  touched.set(d.$id, Date.now());
  const show = () => (kind === "post" ? refresh(d) : drawTalk());
  show();
  const out = await ask({ action: "react", target: kind, target_id: d.$id, emoji, user_id: uid });
  touched.set(d.$id, Date.now());
  if (out) d.reactions = JSON.stringify(out.reactions); else { Object.assign(d, old); toast(t("tryAgain")); }
  d.busy = false;
  show();
}
async function vote(p, i) {
  if (!uid) return toSignIn();
  if (p.busy) return;
  p.busy = true;
  const out = await ask({ action: "vote", post_id: p.$id, option_index: i, user_id: uid });
  p.busy = false;
  if (!out) return toast(t("tryAgain"));
  touched.set(p.$id, Date.now());
  p.pollVotes = JSON.stringify(out.votes); p.poll_voter_ids = out.voter_ids;
  refresh(p);
}

/** The small menu a tap opens: the five reactions, and what may be done. */
function menu(y, mine, onEmoji, acts = []) {
  const veil = document.createElement("div"), box = document.createElement("div");
  veil.className = "veil"; box.className = "menu"; box.setAttribute("role", "dialog");
  box.innerHTML = `<div class="emojis">${EMOJIS.map((e) => `<button aria-pressed="${e === mine}">${e}</button>`).join("")}</div>${acts.map(([name, , bad]) => `<button class="act${bad ? " bad" : ""}">${esc(name)}</button>`).join("")}`;
  const close = () => { veil.remove(); box.remove(); };
  veil.onclick = close;
  box.querySelectorAll(".emojis button").forEach((b, i) => { b.onclick = () => { close(); onEmoji(EMOJIS[i]); }; });
  box.querySelectorAll(".act").forEach((b, i) => { b.onclick = () => { close(); acts[i][1](); }; });
  document.body.append(veil, box);
  box.style.top = Math.max(60, Math.min(y - box.offsetHeight - 14, innerHeight - box.offsetHeight - 40)) + "px";
}
function look(src) {
  const el = document.createElement("div");
  el.className = "look";
  el.innerHTML = `<img src="${esc(src)}" alt=""><button class="round" aria-label="${esc(t("close"))}">${ICON.x}</button>`;
  el.onclick = () => el.remove();
  document.body.append(el);
}

feed.addEventListener("click", (e) => {
  const row = e.target.closest(".post-row"), p = row && find(row.dataset.id);
  if (!p || e.target.closest("a, video, audio")) return;
  const hit = (s) => e.target.closest(s);
  if (hit("[data-look]")) return look(hit("[data-look]").src);
  if (hit("[data-talk]")) return openTalk(p);
  if (hit("[data-emoji]")) return react(p, hit("[data-emoji]").dataset.emoji, "post");
  if (hit("[data-vote]")) return vote(p, Number(hit("[data-vote]").dataset.vote));
  if (hit("[data-share]")) return navigator.share?.({ url: `${CFG.appLink}/p/${p.$id}` }).catch(() => {});
  if (hit(".post") && !String(getSelection())) menu(e.clientY, mineIn(p.reacted_user_ids), (x) => react(p, x, "post"));
});

/* ------------------------------ Comments ------------------------------ */

let sheet = null; // { post, list, total, reply, edit, box, timer }
let blockedP, readerP;
const isBlocked = () => (blockedP ??= uid ? api(docs("blocked_users"), { query: { queries: [q("equal", "user_id_str", [uid]), q("limit", "", [1])] } }).then((r) => r.documents.length > 0, () => false) : Promise.resolve(false));
const isReader = () => (readerP ??= Promise.all([getOwnedIds(user), getCatalog()]).then(([own, c]) => c.books.some((b) => own.has(b.id) && b.price > 0), () => false));

async function openTalk(post, focus) {
  if (sheet) return;
  const el = document.createElement("div");
  el.className = "sheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
  el.innerHTML = `<div class="veil"></div><div><header><span>${t("comments")}</span><button class="round" style="background:none" aria-label="${esc(t("close"))}">${ICON.x}</button></header>
    <div class="talk" id="talk"><div class="empty fill"><div class="spinner" style="margin:auto"></div></div></div><div class="writer" id="writer"></div></div>`;
  document.body.append(el);
  const me = (sheet = { post, list: [], total: 0, box: el, timer: 0 });
  history.pushState({ talk: 1 }, "");
  el.querySelector(".veil").onclick = el.querySelector("header button").onclick = () => history.back();
  fit();
  drawWriter();
  el.querySelector("#talk").addEventListener("click", onTalk);
  await loadTalk();
  if (sheet !== me) return;
  if (focus) { const c = $("talk")?.querySelector(`[data-c="${CSS.escape(focus)}"]`); c?.scrollIntoView({ block: "center" }); c?.querySelector(".bub").classList.add("flash"); }
  me.timer = setInterval(pollTalk, 4000);
}
addEventListener("popstate", () => { if (!sheet) return; clearInterval(sheet.timer); sheet.box.remove(); sheet = null; });
function fit() {
  const v = visualViewport; if (!v || !sheet) return;
  sheet.box.style.setProperty("--vh", v.height + "px");
  sheet.box.style.setProperty("--vt", v.offsetTop + "px");
  sheet.box.classList.toggle("kbd", innerHeight - v.height > 120);
}
visualViewport?.addEventListener("resize", fit);
visualViewport?.addEventListener("scroll", fit);

async function loadTalk() {
  const me = sheet, last = me.list.filter((c) => !c.local).at(-1);
  try {
    const r = await api(docs("channel_comments"), { query: { queries: [q("equal", "postId", [me.post.$id]), q("orderDesc", "createdAt"), q("limit", "", [TALK]), ...(last ? [q("cursorAfter", "", [last.$id])] : [])] } });
    me.list.push(...r.documents.filter((d) => !me.list.some((c) => c.$id === d.$id)));
    me.total = r.total;
  } catch { me.failed = !me.list.length; }
  if (sheet === me) drawTalk();
}
const COMMENT = ["$id", "$createdAt", "postId", "userId", "userName", "userAvatar", "text", "createdAt", "isAdmin", "isReader", "parentCommentId", "replyToUserName", "replyToText", "reactions", "adminStarred", "isEdited"];
async function pollTalk() {
  const me = sheet;
  if (!me || document.hidden) return;
  const list = await poll("channel_comments", [q("equal", "postId", [me.post.$id]), q("select", "", COMMENT), q("orderDesc", "$createdAt"), q("limit", "", [15])], 3);
  if (!list || sheet !== me) return;
  if (me.failed) { me.failed = false; return loadTalk(); }
  let changed = false;
  for (const d of list) {
    const c = me.list.find((x) => x.$id === d.$id);
    if (!c) { if (!me.dropped?.has(d.$id)) { me.list.push(d); me.total++; changed = true; } continue; }
    if (fresh(c.$id)) continue;
    for (const k of ["text", "reactions", "adminStarred", "isEdited"]) if (c[k] !== d[k]) { c[k] = d[k]; changed = true; }
  }
  if (changed) drawTalk();
}

function commentHtml(c, reply) {
  const mine = c.userId === uid && !c.isAdmin;
  const name = c.isAdmin ? channel.name || c.userName : c.userName, pic = c.isAdmin ? channel.avatarUrl || c.userAvatar : c.userAvatar;
  return `<div class="say2${reply ? " reply" : ""}${mine ? " mine" : ""}${c.isReader && !c.isAdmin ? " buyer" : ""}${c.local ? " pending" : ""}" data-c="${esc(c.$id)}">${face(name, pic)}<div class="bub">
    <b>${esc(name || "—")}${c.isAdmin ? I.gold : c.isReader ? `<span class="reader-badge">${t("readerBadge")}</span>` : ""}${c.adminStarred ? `<span class="star" title="${esc(t("chStar"))}">★</span>` : ""}</b>
    ${c.replyToText ? `<q dir="auto"><b>${esc(c.replyToUserName || "")}</b> ${esc(c.replyToText)}</q>` : ""}
    <p dir="auto">${esc(c.text)}</p><time>${c.isEdited ? t("edited") + " · " : ""}${new Date(c.createdAt).toDateString() === new Date().toDateString() ? "" : dm.format(new Date(c.createdAt)) + "، "}${hm.format(new Date(c.createdAt))}</time>${Object.keys(counts(c.reactions)).length ? reactsHtml(c) : ""}</div></div>`;
}
function drawTalk() {
  const box = $("talk"); if (!box || !sheet) return;
  const { list, total } = sheet, at = box.scrollTop;
  if (!list.length) { box.innerHTML = `<div class="empty fill">${t(sheet.failed ? "chLoadFail" : "chFirst")}</div>`; return; }
  const by = (a, b) => (a.createdAt < b.createdAt ? 1 : -1);
  const ids = new Set(list.map((c) => c.$id)), kids = {};
  const tops = list.filter((c) => { if (!c.parentCommentId || !ids.has(c.parentCommentId)) return true; (kids[c.parentCommentId] ??= []).push(c); return false; }).sort(by);
  // Reversed column: a comment's replies come before it in the page to sit under it.
  box.innerHTML = tops.map((c) => (kids[c.$id] || []).sort(by).map((r) => commentHtml(r, true)).join("") + commentHtml(c)).join("")
    + (list.filter((c) => !c.local).length < total ? `<button class="btn btn-ghost btn-sm" data-more style="align-self:center">${t("chOlder")}</button>` : "") + `<div class="fill"></div>`;
  box.scrollTop = at;
}
function onTalk(e) {
  if (e.target.closest("[data-more]")) { e.target.disabled = true; loadTalk(); return; }
  const c = sheet?.list.find((x) => x.$id === e.target.closest("[data-c]")?.dataset.c);
  if (!c || c.local) return;
  const em = e.target.closest("[data-emoji]");
  if (em) return react(c, em.dataset.emoji, "comment");
  if (!e.target.closest(".bub")) return;
  const open = sheet.post.allowComments !== false, mine = c.userId === uid && !c.isAdmin;
  menu(e.clientY, mineIn(c.reacted_user_ids), (x) => react(c, x, "comment"), [
    ...(open ? [[t("reply"), () => { if (!uid) return toSignIn(); sheet.reply = c; sheet.edit = null; drawWriter(); $("say").focus(); }]] : []),
    ...(mine ? [[t("edit"), () => { sheet.edit = c; sheet.reply = null; drawWriter(c.text); $("say")?.focus(); }], [t("chDelete"), () => remove(c), true]] : []),
  ]);
}
async function remove(c) {
  if (!confirm(t("chDeleteAsk"))) return;
  const me = sheet;
  try {
    await api(`${docs("channel_comments")}/${c.$id}`, { method: "DELETE" });
    (me.dropped ??= new Set()).add(c.$id);
    me.list = me.list.filter((x) => x !== c); me.total--;
    drawTalk();
  } catch { toast(t("tryAgain")); }
}

async function drawWriter(text = "") {
  const box = $("writer"), me = sheet; if (!box) return;
  if (me.post.allowComments === false) { box.innerHTML = `<p>🔒 ${t("chClosed")}</p>`; return; }
  if (!uid) { box.innerHTML = `<button class="btn btn-primary btn-block">${t("signInToComment")}</button>`; box.firstChild.onclick = toSignIn; return; }
  const on = me.edit || me.reply;
  box.innerHTML = `${on ? `<div class="quoting"><span dir="auto">${me.edit ? t("edit") : `${t("replyTo")} ${esc(on.isAdmin ? channel.name || on.userName : on.userName)}`}: ${esc(on.text.slice(0, 80))}</span><button class="link" type="button">${t("cancel")}</button></div>` : ""}
    <form><textarea id="say" rows="1" maxlength="2000" dir="auto" placeholder="${esc(t("writeComment"))}"></textarea><button class="btn btn-primary btn-sm" type="submit">${t("send")}</button></form>`;
  const say = $("say");
  say.value = text;
  say.oninput = () => { say.style.height = "auto"; say.style.height = say.scrollHeight + 2 + "px"; };
  if (text) say.oninput();
  box.querySelector(".quoting button")?.addEventListener("click", () => { me.edit = me.reply = null; drawWriter(); });
  box.querySelector("form").onsubmit = (e) => { e.preventDefault(); send(say.value.trim()); };
  if (await isBlocked() && sheet === me) $("writer").innerHTML = `<p>${t("chBlocked")}</p>`;
}
async function send(text) {
  const me = sheet; if (!text || me.sending) return;
  me.sending = true;
  const { edit, reply } = me;
  me.edit = me.reply = null;
  drawWriter(); $("say")?.focus();
  const back = () => { toast(t("commentFailed")); if (sheet === me) { me.edit = edit; me.reply = reply; drawWriter(text); } };
  if (edit) {
    try {
      Object.assign(edit, await api(`${docs("channel_comments")}/${edit.$id}`, { method: "PATCH", body: { data: { text, isEdited: true, editedAt: new Date().toISOString() } } }));
      touched.set(edit.$id, Date.now());
    } catch { back(); }
    me.sending = false;
    return drawTalk();
  }
  const flat = (reply?.text || "").replace(/\n/g, " ").trim();
  // Threads stay one level deep: an answer to a reply joins the same thread.
  const data = {
    postId: me.post.$id, userId: uid, userName: (user.name || "").trim() || "Reader", userAvatar: user.prefs?.picture || null, text,
    isAdmin: false, parentCommentId: reply ? reply.parentCommentId || reply.$id : null, replyToUserName: reply?.userName || null,
    replyToText: flat ? (flat.length <= 200 ? flat : flat.slice(0, 197) + "…") : null, replyCount: 0, reactions: "{}", reacted_user_ids: [],
    isEdited: false, editedAt: null, mentionedUserIds: reply?.parentCommentId && reply.userId !== uid ? [reply.userId] : [], createdAt: new Date().toISOString(),
  };
  const local = { ...data, $id: "local" + Date.now(), local: true };
  me.list.push(local);
  drawTalk();
  if ($("talk")) $("talk").scrollTop = 0;
  try {
    data.isReader = await isReader();
    const doc = await api(docs("channel_comments"), { method: "POST", body: { documentId: "unique()", data, permissions: ['read("any")', `update("user:${uid}")`, `delete("user:${uid}")`] } });
    me.list = me.list.filter((c) => c !== local && c.$id !== doc.$id); me.list.push(doc); me.total++;
    me.post.commentsCount = (me.post.commentsCount || 0) + 1; refresh(me.post);
    ask({ action: "comment", post_id: me.post.$id, comment_id: doc.$id, comment_text: text, author_id: uid, author_name: data.userName, parent_comment_id: data.parentCommentId, mentioned_user_ids: data.mentionedUserIds }, false);
  } catch { me.list = me.list.filter((c) => c !== local); back(); }
  me.sending = false;
  if (sheet === me) drawTalk();
}

/* -------------------------------- Start -------------------------------- */

await loadOlder();
const wanted = params.get("p");
if (wanted) {
  // From a notification. Cleaned at once, so a refresh does not open it again.
  history.replaceState(null, "", "/channel.html");
  const p = find(wanted) || await api(`${docs("channel_posts")}/${encodeURIComponent(wanted)}`).catch(() => null);
  if (p && params.get("c") !== null) openTalk(p, params.get("c"));
  else if (p) feed.querySelector(`[data-id="${CSS.escape(wanted)}"]`)?.scrollIntoView({ block: "center" });
}
