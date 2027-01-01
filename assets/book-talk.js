// A book's comments and its discussion, for the store on an iPhone's Home
// Screen: the same conversations as the app's book page.
//  * comment, star, delete -> the comment_handler function, which takes the
//                             writer from the session; edit -> the document
//  * discussion message    -> direct createDocument, author-only update/delete
//  * two books ask questions before their discussion opens, as in the app
// Who wrote a document is read from its permissions: older ones carry an
// e-mail as `userId`, which is never asked for here.

import { CFG, api, getUser, getOwnedIds, esc, toast, t, lang, ICON, tellReplies } from "/assets/app.js?v=20270101a";
import { I, docs, dm, dmy, face, hm, menu, poll, q, svg } from "/assets/talk.js?v=20270101a";

const HANDLER = "/functions/698a951e003620e11149/executions", NOTIFY = "/functions/697edb4e0018e9151f1b/executions";
const FRUIT = ["🍉", "🍓", "🥦"], STEP = 20, PAGE = 50, TRIES = 2, WAIT_H = 15;
const C_FIELDS = ["$id", "$createdAt", "$permissions", "userName", "userAvatar", "commentText", "parentCommentId", "isBookOwner", "isAdmin", "adminPersonaName", "adminPersonaAvatar", "hasSpoiler", "hasBook", "isEdited", "isPinned", "starCount", "starred_user_ids", "createdAt"];
const D_FIELDS = ["$id", "$createdAt", "$permissions", "userName", "userAvatar", "messageText", "parentMessageId", "isBookOwner", "isAdmin", "isOwner", "isEdited", "createdAt"];
const star = (on) => svg('<path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>').replace('fill="none"', `fill="${on ? "currentColor" : "none"}"`);
const forum = svg('<path d="M15 4H4v10h2v3l3.500-3H15zM18 8h2v10h-2v3l-3.500-3H9"/>');

const $ = (id) => document.getElementById(id);
const user = await getUser(), uid = user?.$id || "";
const mine = (d) => !!uid && (d.local || (d.$permissions || []).includes(`update("user:${uid}")`));
const writer = (d) => (d.$permissions || []).join().match(/update\("user:([^")]+)"\)/)?.[1] || "";
const when = (at) => { const d = new Date(at), now = new Date(); return (d.toDateString() === now.toDateString() ? "" : (d.getFullYear() === now.getFullYear() ? dm : dmy).format(d) + (lang === "ar" ? "، " : ", ")) + hm.format(d); };
const badge = (d, reader) => (d.isAdmin ? I.gold : d.isBookOwner ? `<span class="reader-badge">${t("btAuthor")}</span>` : reader ? `<span class="reader-badge">${t("readerBadge")}</span>` : "");
const edited = (d) => (d.isEdited ? t("edited") + " · " : "");
const list = (col, queries) => api(docs(col), { query: { queries } });
const count = (col, id) => list(col, [q("equal", "bookId", [id]), q("select", "", ["$id"]), q("limit", "", [1])]).then((r) => r.total);
async function call(fn, body, wait = true) {
  const e = await api(fn, { method: "POST", body: { async: !wait, method: "POST", path: "/", body: JSON.stringify(body) } });
  const out = wait ? JSON.parse(e.responseBody || "{}") : { success: true };
  if (!out.success) throw Object.assign(new Error(out.error || "server"), { slow: out.rateLimited });
  return out;
}

let book, sheet = null, timer = 0, focus = ""; // focus: the reply a notification is about

/** The two buttons of the app's book page, with their counts. */
export function mountTalk(b, box) {
  book = b;
  const css = document.createElement("link");
  css.rel = "stylesheet"; css.href = new URL("/assets/tabs.css" + new URL(import.meta.url).search, location.origin);
  document.head.append(css);
  box.innerHTML = `<div class="book-talk"><button id="bt-c">${I.talk}<span>${t("comments")}</span></button><button id="bt-d">${forum}<span>${t("btTalks")}</span></button></div>`;
  $("bt-c").onclick = () => open("comments");
  $("bt-d").onclick = () => open("talks");
  counts();
  const u = new URL(location.href), want = u.searchParams.get("talk");
  if (want) { focus = u.searchParams.get("c") || ""; u.searchParams.delete("talk"); u.searchParams.delete("c"); history.replaceState(null, "", u); css.onload = () => open(want === "talks" ? "talks" : "comments"); }
}
function counts() {
  for (const [id, col, name] of [["bt-c", "book_comments", "comments"], ["bt-d", "book_discussions", "btTalks"]])
    count(col, book.id).then((n) => { $(id).querySelector("span").textContent = t(name) + (n ? ` (${n})` : ""); }).catch(() => {});
}

/* -------------------------------- Sheet -------------------------------- */

const toSignIn = () => { location.href = "/account.html?next=" + encodeURIComponent(`/book.html?id=${book.id}&talk=${sheet?.kind || "comments"}`); };
function open(kind) {
  if (sheet) return;
  const el = document.createElement("div");
  el.className = "sheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
  el.innerHTML = `<div class="veil"></div><div><header><span id="bt-head">${t(kind === "comments" ? "comments" : "btTalks")}</span><button class="round" style="background:none" aria-label="${esc(t("close"))}">${ICON.x}</button></header>
    <div class="talk${kind === "comments" ? " down" : ""}" id="talk"><div class="empty fill"><div class="spinner" style="margin:auto"></div></div></div><div class="writer" id="writer"></div></div>`;
  document.body.append(el);
  document.documentElement.style.overflow = "hidden";
  sheet = { kind, box: el, list: [], total: 0, reply: null, edit: null };
  history.pushState({ talk: 1 }, "");
  el.querySelector(".veil").onclick = el.querySelector("header button").onclick = () => history.back();
  fit();
  $("talk").addEventListener("click", kind === "comments" ? onComment : onMessage);
  if (kind === "comments") startComments(); else startTalks();
}
addEventListener("popstate", () => {
  if (!sheet) return;
  clearInterval(timer); sheet.box.remove(); sheet = null;
  document.querySelectorAll("body > .menu, body > .veil").forEach((x) => x.remove());
  document.documentElement.style.overflow = "";
  counts();
});
function fit() {
  const v = visualViewport; if (!v || !sheet) return;
  sheet.box.style.setProperty("--vh", v.height + "px");
  sheet.box.style.setProperty("--vt", v.offsetTop + "px");
  sheet.box.classList.toggle("kbd", innerHeight - v.height > 120);
}
visualViewport?.addEventListener("resize", fit);
visualViewport?.addEventListener("scroll", fit);

/** Once, when the list is first drawn: the reply that was announced. */
function showFocus() {
  const c = focus && $("talk")?.querySelector(`[data-c="${CSS.escape(focus)}"]`);
  focus = "";
  c?.scrollIntoView({ block: "center" });
  c?.querySelector(".bub").classList.add("flash");
}

const textOf = (d) => d.commentText ?? d.messageText ?? "";
const nameOf = (d) => (d.isAdmin && d.adminPersonaName) || d.userName || "—";
function failed(again) {
  $("talk").innerHTML = `<div class="empty fill">${t("btLoadFail")}<br><button class="btn btn-primary" style="margin-top:14px">${t("refresh")}</button></div>`;
  $("talk").querySelector("button").onclick = (e) => { e.stopPropagation(); again(); };
}
function drawWriter(text = "") {
  const box = $("writer"), me = sheet; if (!box) return;
  if (!uid) { box.innerHTML = `<button class="btn btn-primary btn-block">${t("btSignIn")}</button>`; box.firstChild.onclick = toSignIn; return; }
  const on = me.edit || me.reply, c = me.kind === "comments";
  box.innerHTML = `${on ? `<div class="quoting"><span dir="auto">${me.edit ? t("edit") : `${t("replyTo")} ${esc(nameOf(on))}`}: ${esc(textOf(on).slice(0, 80))}</span><button class="link" type="button">${t("cancel")}</button></div>` : ""}
    <form><textarea id="say" rows="1" maxlength="${c ? 500 : 2000}" dir="auto" placeholder="${esc(t(c ? "writeComment" : "btWrite"))}"></textarea><button class="btn btn-primary btn-sm" type="submit">${t("send")}</button></form>`;
  const say = $("say");
  say.value = text;
  say.oninput = () => { say.style.height = "auto"; say.style.height = say.scrollHeight + 2 + "px"; };
  if (text) say.oninput();
  box.querySelector(".quoting button")?.addEventListener("click", () => { me.edit = me.reply = null; drawWriter(); });
  box.querySelector("form").onsubmit = (e) => { e.preventDefault(); send(say.value.trim()); };
}
async function send(text) {
  const me = sheet, c = me.kind === "comments";
  if (!text || me.sending) return;
  // The same two rules the server holds, told before the comment is sent.
  if (c && /http|www\.|(.)\1{10,}/i.test(text)) return toast(t("btSpam"));
  me.sending = true;
  const { edit, reply } = me;
  me.edit = me.reply = null;
  drawWriter(); $("say").focus();
  try {
    if (edit) {
      const data = { [c ? "commentText" : "messageText"]: text, isEdited: true, editedAt: new Date().toISOString() };
      await api(`${docs(c ? "book_comments" : "book_discussions")}/${edit.$id}`, { method: "PATCH", body: { data } });
      Object.assign(edit, data); edit.at = Date.now();
    } else await (c ? postComment : postMessage)(me, text, reply);
  } catch (e) {
    toast(t(e.slow ? "slowDown" : "commentFailed"));
    // Given back to be sent again, unless something new is being written.
    if (sheet === me && !$("say")?.value) { me.edit = edit; me.reply = reply; drawWriter(text); }
  }
  me.sending = false;
  if (sheet === me) me.draw();
}
const act = (d, more = []) => [
  ...more,
  ...(mine(d) ? [[t("edit"), () => { sheet.edit = d; sheet.reply = null; drawWriter(textOf(d)); $("say").focus(); }], [t("chDelete"), () => remove(d), true]] : []),
];
const answer = (d) => { if (!uid) return toSignIn(); sheet.reply = d; sheet.edit = null; drawWriter(); $("say").focus(); };
async function remove(d) {
  const me = sheet, c = me.kind === "comments";
  if (!confirm(t("chDeleteAsk"))) return;
  try {
    if (c) await call(HANDLER, { action: "delete", commentId: d.$id });
    else await api(`${docs("book_discussions")}/${d.$id}`, { method: "DELETE" });
    (me.dropped ??= new Set()).add(d.$id);
    const before = me.list.length;
    me.list = me.list.filter((x) => x !== d && !(c && x.parentCommentId === d.$id));
    me.total -= before - me.list.length;
    if (me.edit === d || me.reply === d) { me.edit = me.reply = null; drawWriter(); }
    if (sheet === me) me.draw();
  } catch { toast(t("tryAgain")); }
}
/** New and changed documents among the latest, every few seconds. */
function watch(col, fields, same, after) {
  const me = sheet;
  clearInterval(timer);
  timer = setInterval(async () => {
    if (document.hidden) return;
    const docsNow = await poll(col, [q("equal", "bookId", [book.id]), q("select", "", fields), q("orderDesc", "$createdAt"), q("limit", "", [25])], 4);
    if (!docsNow || sheet !== me) return;
    let changed = false;
    for (const d of docsNow) {
      const old = me.list.find((x) => x.$id === d.$id);
      if (!old) { if (!me.dropped?.has(d.$id) && !me.sending) { me.list.push(d); me.total++; changed = true; } continue; }
      if (Date.now() - (old.at || 0) < 10000) continue;
      for (const k of same) if (String(old[k]) !== String(d[k])) { old[k] = d[k]; changed = true; }
    }
    if (await after?.(me) || changed) if (sheet === me) me.draw();
  }, 5000);
}

/* ------------------------------ Comments ------------------------------ */

async function startComments() {
  const me = sheet;
  Object.assign(me, { draw: drawComments, sort: "top", shown: STEP, openIds: new Set(), seen: new Set() });
  drawWriter();
  try {
    for (let last; me.list.length < 1000;) {
      const r = await list("book_comments", [q("equal", "bookId", [book.id]), q("select", "", C_FIELDS), q("orderDesc", "$createdAt"), q("limit", "", [100]), ...(last ? [q("cursorAfter", "", [last])] : [])]);
      me.list.push(...r.documents);
      me.total = r.total;
      if (r.documents.length < 100) break;
      last = r.documents.at(-1).$id;
    }
  } catch { if (sheet === me) failed(() => { me.list = []; startComments(); }); return; }
  if (sheet !== me) return;
  const told = me.list.find((c) => c.$id === focus);
  if (told) { me.shown = 1000; me.openIds.add(told.parentCommentId || told.$id); me.seen.add(told.$id); }
  drawComments();
  showFocus();
  watch("book_comments", C_FIELDS, ["commentText", "starCount", "starred_user_ids", "isPinned", "isEdited"]);
}
const starred = (c) => !!uid && (c.starred_user_ids || []).includes(uid);
function commentHtml(c, kids) {
  const closed = c.hasSpoiler && !c.parentCommentId && !mine(c) && !sheet.seen.has(c.$id), shown = sheet.openIds.has(c.$id), reader = c.hasBook && !c.isAdmin;
  return `<div class="say2 wide${c.parentCommentId ? " reply" : ""}${mine(c) ? " mine" : ""}${reader ? " buyer" : ""}${c.local ? " pending" : ""}" data-c="${esc(c.$id)}">${face(nameOf(c), c.isAdmin ? c.adminPersonaAvatar || c.userAvatar : c.userAvatar)}<div><div class="bub">
    <b>${c.isPinned ? "📌 " : ""}${esc(nameOf(c))}${badge(c, reader)}</b>
    ${closed ? `<p class="spoil"><span>${t("btSpoiler")}</span><button class="link" data-show>${t("btReveal")}</button></p>` : `<p dir="auto">${esc(c.commentText)}</p>`}</div>
    <div class="acts"><time>${edited(c)}${when(c.createdAt || c.$createdAt)}</time><button data-star aria-pressed="${starred(c)}" aria-label="${esc(t("btStar"))}">${star(starred(c))}${c.starCount || ""}</button><button data-reply>${t("reply")}</button>${mine(c) ? `<button data-more aria-label="${esc(t("edit"))}">•••</button>` : ""}</div>
    ${kids?.length ? `<button class="link kids" data-kids>${shown ? t("btHide") : `${t("btReplies")} (${kids.length})`}</button>` : ""}</div></div>${shown ? (kids || []).map((k) => commentHtml(k)).join("") : ""}`;
}
function drawComments() {
  const me = sheet, box = $("talk"); if (!box) return;
  $("bt-head").textContent = `${t("comments")}${me.total ? ` (${me.total})` : ""}`;
  if (!me.list.length) { box.innerHTML = `<div class="empty fill">${t("chFirst")}</div>`; return; }
  const at = (c) => c.createdAt || c.$createdAt, tops = [], kids = {}, ids = new Set(me.list.map((c) => c.$id));
  for (const c of me.list) if (c.parentCommentId && ids.has(c.parentCommentId)) (kids[c.parentCommentId] ??= []).push(c); else if (!c.parentCommentId) tops.push(c);
  for (const k of Object.values(kids)) k.sort((a, b) => (at(a) > at(b) ? 1 : -1));
  // As in the app: pinned, then the reader's own, then by stars or by date.
  tops.sort((a, b) => !!b.isPinned - !!a.isPinned || mine(b) - mine(a) || (me.sort === "top" ? (b.starCount || 0) - (a.starCount || 0) : 0) || (at(a) < at(b) ? 1 : -1));
  const y = box.scrollTop;
  box.innerHTML = `<div class="sorts">${["top", "new"].map((s) => `<button data-sort="${s}" aria-pressed="${s === me.sort}">${t(s === "top" ? "btTop" : "btNew")}</button>`).join("")}</div>`
    + tops.slice(0, me.shown).map((c) => commentHtml(c, kids[c.$id])).join("")
    + (tops.length > me.shown ? `<button class="btn btn-ghost btn-sm" data-older style="align-self:center">${t("btMore")}</button>` : "");
  box.scrollTop = y;
}
function onComment(e) {
  const hit = (s) => e.target.closest(s), me = sheet;
  if (hit("[data-sort]")) { me.sort = hit("[data-sort]").dataset.sort; me.shown = STEP; $("talk").scrollTop = 0; return drawComments(); }
  if (hit("[data-older]")) { me.shown += STEP; return drawComments(); }
  const c = me.list.find((x) => x.$id === hit("[data-c]")?.dataset.c);
  if (!c || c.local) return;
  if (hit("[data-show]")) { me.seen.add(c.$id); return drawComments(); }
  if (hit("[data-kids]")) { if (!me.openIds.delete(c.$id)) me.openIds.add(c.$id); return drawComments(); }
  if (hit("[data-star]")) return toggleStar(c);
  if (hit("[data-reply]")) return answer(c);
  if (hit("[data-more]")) return menu(e.clientY, "", null, act(c), []);
}
async function toggleStar(c) {
  if (!uid) return toSignIn();
  if (c.busy) return;
  c.busy = true;
  const old = { starCount: c.starCount, starred_user_ids: c.starred_user_ids }, on = starred(c);
  c.starred_user_ids = on ? c.starred_user_ids.filter((x) => x !== uid) : [...(c.starred_user_ids || []), uid];
  c.starCount = Math.max(0, (c.starCount || 0) + (on ? -1 : 1));
  c.at = Date.now();
  const show = () => { const b = $("talk")?.querySelector(`[data-c="${CSS.escape(c.$id)}"] [data-star]`); if (b) { b.setAttribute("aria-pressed", starred(c)); b.innerHTML = star(starred(c)) + (c.starCount || ""); } };
  show(); // the star alone, so the list does not jump to a new order under the finger
  try { c.starCount = (await call(HANDLER, { action: "star", commentId: c.$id, bookId: book.id })).starCount; }
  catch { Object.assign(c, old); toast(t("tryAgain")); }
  c.at = Date.now(); c.busy = false;
  show();
}
async function postComment(me, text, reply) {
  const parent = reply ? reply.parentCommentId || reply.$id : null, name = (user.name || "").trim() || "Reader", avatar = user.prefs?.picture || "";
  const local = { $id: "local" + Date.now(), local: true, userName: name, userAvatar: avatar, commentText: text, parentCommentId: parent, createdAt: new Date().toISOString() };
  me.list.push(local);
  if (parent) me.openIds.add(parent);
  drawComments();
  if (parent) $("talk").querySelector(`[data-c="${local.$id}"]`)?.scrollIntoView({ block: "nearest" }); else $("talk").scrollTop = 0;
  try {
    const { comment } = await call(HANDLER, { action: "post", bookId: book.id, userName: name, userAvatar: avatar, message: text, ...(parent && { parentCommentId: parent }), isBookOwner: false, hasBook: false });
    me.list.push({ ...comment, $permissions: [`update("user:${uid}")`] });
    me.total++;
    const to = reply && writer(reply);
    // The phone of the person answered, as the app does.
    if (to && to !== uid) call(NOTIFY, { user_id: to, is_email: false, title: "💬 رد جديد", body: `${name} رد على تعليقك: ${text.length > 100 ? text.slice(0, 100) + "…" : text}`, data: { type: "book_comment_reply", comment_id: comment.$id, book_id: book.id, from_user_id: uid, from_user_name: name }, create_notification_doc: false }, false).catch(() => {});
    if (to && to !== uid) tellReplies(); // and an iPhone with this store
  } finally { me.list = me.list.filter((x) => x !== local); }
}

/* ------------------------------ Discussion ------------------------------ */

async function startTalks() {
  const me = sheet;
  Object.assign(me, { draw: drawTalks, reacts: {} });
  try {
    const quiz = (await list("discussion_quizzes", [q("equal", "bookId", [book.id]), q("limit", "", [1])])).documents[0];
    let questions = []; try { questions = JSON.parse(quiz?.quizQuestions || "[]"); } catch { /* none to ask */ }
    if (sheet !== me) return;
    if (questions.length) {
      if (!uid) { $("talk").innerHTML = `<div class="empty fill">${t("btLocked")}</div>`; return drawWriter(); }
      const passed = await list("discussion_quiz_attempts", [q("equal", "userId", [uid]), q("equal", "bookId", [book.id]), q("equal", "passed", [true]), q("limit", "", [1])]);
      if (sheet !== me) return;
      if (!passed.documents.length) return await askQuiz(quiz, questions);
    }
    await loadTalks();
  } catch { if (sheet === me) failed(startTalks); return; }
  if (sheet !== me) return;
  showFocus();
  drawWriter();
  watch("book_discussions", D_FIELDS, ["messageText", "isEdited"], loadReacts);
}
async function loadTalks() {
  const me = sheet, last = me.list.filter((d) => !d.local).sort(newest).at(-1);
  const r = await list("book_discussions", [q("equal", "bookId", [book.id]), q("select", "", D_FIELDS), q("orderDesc", "$createdAt"), q("limit", "", [PAGE]), ...(last ? [q("cursorAfter", "", [last.$id])] : [])]);
  me.list.push(...r.documents.filter((d) => !me.list.some((x) => x.$id === d.$id)));
  me.total = r.total;
  if (sheet === me) drawTalks();
  await loadReacts(me);
  if (sheet === me) drawTalks();
}
/** Reactions live in their own collection, one document for each reader. */
async function loadReacts(me) {
  const ids = me.list.filter((d) => !d.local).map((d) => d.$id), now = {};
  for (let i = 0; i < ids.length; i += 50) {
    const found = await poll("book_discussion_reactions", [q("equal", "messageId", ids.slice(i, i + 50)), q("select", "", ["$id", "$permissions", "messageId", "emoji"]), q("limit", "", [500])], 4);
    if (!found) return false;
    for (const r of found) (now[r.messageId] ??= []).push(r);
  }
  for (const d of me.list) if (Date.now() - (d.at || 0) < 10000 && me.reacts[d.$id]) now[d.$id] = me.reacts[d.$id];
  const changed = JSON.stringify(now) !== JSON.stringify(me.reacts);
  me.reacts = now;
  return changed;
}
const newest = (a, b) => ((a.$createdAt || a.createdAt) < (b.$createdAt || b.createdAt) ? 1 : -1);
const myReact = (d) => (sheet.reacts[d.$id] || []).find(mine);
function messageHtml(d) {
  const up = d.parentMessageId && sheet.list.find((x) => x.$id === d.parentMessageId), n = {};
  for (const r of sheet.reacts[d.$id] || []) n[r.emoji] = (n[r.emoji] || 0) + 1;
  const my = myReact(d)?.emoji;
  return `<div class="say2${mine(d) ? " mine" : ""}${d.isOwner && !d.isAdmin ? " buyer" : ""}${d.local ? " pending" : ""}" data-c="${esc(d.$id)}">${face(d.userName, d.userAvatar)}<div class="bub">
    <b>${esc(nameOf(d))}${badge(d, d.isOwner)}</b>${up ? `<q dir="auto"><b>${esc(nameOf(up))}</b> ${esc(up.messageText.slice(0, 200))}</q>` : ""}
    <p dir="auto">${esc(d.messageText)}</p><time>${edited(d)}${when(d.createdAt || d.$createdAt)}</time>
    ${Object.keys(n).length ? `<div class="reacts">${Object.entries(n).sort((a, b) => b[1] - a[1]).map(([e, k]) => `<button data-emoji="${esc(e)}" aria-pressed="${e === my}">${esc(e)} ${k}</button>`).join("")}</div>` : ""}</div></div>`;
}
function drawTalks() {
  const me = sheet, box = $("talk"); if (!box) return;
  $("bt-head").textContent = `${t("btTalks")}${me.total ? ` (${me.total})` : ""}`;
  if (!me.list.length) { box.innerHTML = `<div class="empty fill">${t("btFirst")}</div>`; return; }
  const y = box.scrollTop;
  box.innerHTML = [...me.list].sort(newest).map(messageHtml).join("") + (me.list.filter((d) => !d.local).length < me.total ? `<button class="btn btn-ghost btn-sm" data-older style="align-self:center">${t("btOlder")}</button>` : "") + `<div class="fill"></div>`;
  box.scrollTop = y;
}
function onMessage(e) {
  const older = e.target.closest("[data-older]");
  if (older) { older.disabled = true; loadTalks().catch(() => { older.disabled = false; toast(t("btLoadFail")); }); return; }
  const d = sheet.list.find((x) => x.$id === e.target.closest("[data-c]")?.dataset.c);
  if (!d || d.local) return;
  const em = e.target.closest("[data-emoji]");
  if (em) return react(d, em.dataset.emoji);
  if (e.target.closest(".bub")) menu(e.clientY, myReact(d)?.emoji, (x) => react(d, x), act(d, [[t("reply"), () => answer(d)]]), FRUIT);
}
async function react(d, emoji) {
  if (!uid) return toSignIn();
  if (d.busy) return;
  d.busy = true;
  const me = sheet, old = me.reacts[d.$id] || [], my = old.find(mine), rest = old.filter((r) => r !== my), path = docs("book_discussion_reactions");
  const put = (r) => { me.reacts[d.$id] = r; d.at = Date.now(); if (sheet === me) drawTalks(); };
  const off = my?.emoji === emoji, now = new Date().toISOString();
  put(off ? rest : [...rest, { ...my, local: true, emoji }]);
  try {
    if (off) await api(`${path}/${my.$id}`, { method: "DELETE" });
    else put([...rest, await (my ? api(`${path}/${my.$id}`, { method: "PATCH", body: { data: { emoji, updatedAt: now } } })
      : api(path, { method: "POST", body: { documentId: "unique()", data: { messageId: d.$id, userId: uid, emoji, createdAt: now } } }))]);
  } catch { put(old); toast(t("tryAgain")); }
  d.at = Date.now(); d.busy = false;
}
async function postMessage(me, text, reply) {
  const data = {
    bookId: book.id, userId: uid, userName: (user.name || "").trim() || "Reader", userAvatar: user.prefs?.picture || null, messageText: text, parentMessageId: reply?.$id || null,
    createdAt: new Date().toISOString(), isBookOwner: false, isOwner: false, replyCount: 0, isEdited: false, reactions: "{}",
  };
  const local = { ...data, $id: "local" + Date.now(), local: true };
  me.list.push(local);
  drawTalks();
  $("talk").scrollTop = 0;
  try {
    data.isOwner = book.price > 0 && (await getOwnedIds(user)).has(book.id);
    me.list.push(await api(docs("book_discussions"), { method: "POST", body: { documentId: "unique()", data } }));
    me.total++;
    if (reply) tellReplies();
  } finally { me.list = me.list.filter((x) => x !== local); }
}

/* --------------------- The questions before a discussion --------------------- */

async function askQuiz(quiz, questions) {
  const me = sheet, box = $("talk"), col = "discussion_quiz_attempts";
  const since = new Date(Date.now() - WAIT_H * 3600000).toISOString();
  const lost = (await list(col, [q("equal", "userId", [uid]), q("equal", "bookId", [book.id]), q("equal", "passed", [false]), q("greaterThanEqual", "attemptedAt", [since]), q("orderDesc", "attemptedAt"), q("limit", "", [TRIES])])).documents;
  if (sheet !== me) return;
  $("writer").innerHTML = "";
  const card = (html) => { box.innerHTML = `<div class="ask fill">${html}</div>`; };
  if (lost.length >= TRIES) {
    const left = Math.max(1, Math.ceil((new Date(lost.at(-1).attemptedAt).getTime() + WAIT_H * 3600000 - Date.now()) / 60000));
    return card(`<h3>${t("btNoTries")}</h3><p>${t("btWait")} <b dir="ltr">${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}</b></p>`);
  }
  const record = (score, passed) => api(docs(col), { method: "POST", body: { documentId: "unique()", data: { userId: uid, bookId: book.id, quizId: quiz.$id, score, totalQuestions: questions.length, passed, attemptedAt: new Date().toISOString() } } });
  const step = (i) => {
    const x = questions[i];
    card(`<small>${t("btQuestion")} ${i + 1} / ${questions.length}</small><h3 dir="auto">${esc(x.question)}</h3>${x.options.map((o, n) => `<button data-n="${n}" dir="auto">${esc(o)}</button>`).join("")}`);
    box.querySelectorAll("[data-n]").forEach((b) => {
      b.onclick = async () => {
        const right = Number(b.dataset.n) === x.correct_answer_index;
        box.querySelectorAll("[data-n]").forEach((o) => { o.disabled = true; });
        b.classList.add(right ? "right" : "wrong");
        const last = i === questions.length - 1;
        try {
          // A wrong answer ends the try, and is written down before anything else.
          if (!right || last) await record(right ? questions.length : i, right);
        } catch { toast(t("tryAgain")); if (sheet === me) step(i); return; }
        await new Promise((ok) => setTimeout(ok, 800));
        if (sheet !== me) return;
        if (right) return last ? startTalks() : step(i + 1);
        card(`<h3>${t("btWrong")}</h3><p>${t("btAllRight")}</p><button class="btn btn-primary btn-block">${t("btGoOn")}</button>`);
        box.querySelector("button").onclick = () => askQuiz(quiz, questions).catch(() => failed(startTalks));
      };
    });
  };
  card(`<h3>${t("btLocked")}</h3><p>${t("btAllRight")}</p><p>${t("btTries")}: <b>${TRIES - lost.length}</b></p><button class="btn btn-primary btn-block">${t("btStart")}</button>`);
  box.querySelector("button").onclick = () => step(0);
}
