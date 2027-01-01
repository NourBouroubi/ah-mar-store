// The bell of the installed store: what was said to this reader, newest first.
// The same rows as the app's bell, so what is read here is read there.
import { api, t, esc, ICON } from "/assets/app.js?v=20270101a";
import { I, docs, dm, hm, q, svg } from "/assets/talk.js?v=20270101a";

const COL = docs("notifications"), FIELDS = ["$id", "$createdAt", "type", "title", "message", "isRead", "relatedCommentId", "relatedBookId", "relatedPostId"];
const bell = svg('<path d="M6 10a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20.500a2.300 2.300 0 0 0 4 0"/>');
const gift = svg('<path d="M4 12v9h16v-9M3 8h18v4H3zM12 8v13M12 8S10.500 3.500 8 3.500 6 8 12 8zM12 8s1.500-4.500 4-4.500S18 8 12 8z"/>');
const e = encodeURIComponent;
const to = (n) => (n.relatedPostId ? `/channel.html?p=${e(n.relatedPostId)}&c=${e(n.relatedCommentId || "")}`
  : n.relatedBookId ? `/book.html?id=${e(n.relatedBookId)}&talk=${n.type === "discussion_reply" ? "talks" : "comments"}&c=${e(n.relatedCommentId || "")}` : "");
const read = (n) => api(`${COL}/${n.$id}`, { method: "PATCH", body: { data: { isRead: true } } });
const when = (at) => { const d = new Date(at); return d.toDateString() === new Date().toDateString() ? hm.format(d) : dm.format(d); };

export function mountBell(user) {
  const before = document.querySelector("#top .lang-pick");
  if (!before || document.getElementById("nav-bell")) return;
  const b = document.createElement("button");
  b.className = "nav-icon"; b.id = "nav-bell";
  b.innerHTML = `${bell}<b hidden></b>`;
  before.before(b);
  const mine = q("equal", "userId", [user.$id]);
  const count = async () => {
    try {
      const { total } = await api(COL, { query: { queries: [mine, q("equal", "isRead", [false]), q("select", "", ["$id"]), q("limit", "", [1])] } });
      const n = b.lastChild;
      n.hidden = !total; n.textContent = total > 99 ? "99+" : total;
      b.setAttribute("aria-label", t("bell") + (total ? ` (${total})` : ""));
    } catch { /* the number stays as it was */ }
  };
  count();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) count(); });
  setInterval(() => { if (!document.hidden) count(); }, 60000);
  b.onclick = () => show(mine, count);
}

async function show(mine, count) {
  if (document.querySelector(".sheet")) return;
  const el = document.createElement("div");
  el.className = "sheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
  el.innerHTML = `<div class="veil"></div><div><header><span>${t("bell")}</span><button class="round" style="background:none" aria-label="${esc(t("close"))}">${ICON.x}</button></header>
    <div class="bells"><div class="empty"><div class="spinner" style="margin:auto"></div></div></div></div>`;
  document.body.append(el);
  document.documentElement.style.overflow = "hidden";
  history.pushState({ bell: 1 }, "");
  const close = () => { removeEventListener("popstate", close); el.remove(); document.documentElement.style.overflow = ""; count(); };
  addEventListener("popstate", close);
  el.querySelector(".veil").onclick = el.querySelector("header button").onclick = () => history.back();
  const box = el.querySelector(".bells");
  let list;
  try { list = (await api(COL, { query: { queries: [mine, q("select", "", FIELDS), q("orderDesc", "$createdAt"), q("limit", "", [50])] } })).documents; }
  catch { box.innerHTML = `<div class="empty">${t("btLoadFail")}</div>`; return; }
  const draw = () => {
    box.innerHTML = list.length ? `${list.some((n) => !n.isRead) ? `<button class="link" data-all>${t("bellAll")}</button>` : ""}${list.map((n, i) =>
      `<button class="bell${n.isRead ? "" : " new"}" data-i="${i}"><i>${/^gift/.test(n.type) ? gift : I.talk}</i><span><b dir="auto">${esc(n.title)}</b><span dir="auto">${esc(n.message)}</span><time>${when(n.$createdAt)}</time></span></button>`).join("")}`
      : `<div class="empty">${t("bellNone")}</div>`;
  };
  draw();
  box.onclick = async (ev) => {
    if (ev.target.closest("[data-all]")) {
      const left = list.filter((n) => !n.isRead);
      left.forEach((n) => { n.isRead = true; });
      draw();
      await Promise.allSettled(left.map(read));
      return count();
    }
    const n = list[ev.target.closest("[data-i]")?.dataset.i];
    if (!n) return;
    if (!n.isRead) { n.isRead = true; draw(); await Promise.race([read(n).catch(() => {}), new Promise((ok) => setTimeout(ok, 1500))]); }
    if (to(n)) location.replace(to(n)); // in place of the open list, so "back" does not meet it again
  };
}
