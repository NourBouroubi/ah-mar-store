// What the channel and the books' own conversations share: reading the
// collections, a face, the dates, the icons and the small menu.

import { CFG, esc, t, lang } from "/assets/app.js?v=20261231m";

export const EMOJIS = ["🍉", "🍓", "🥦", "👍", "👎"];
export const q = (method, attribute, values) => JSON.stringify({ method, ...(attribute && { attribute }), ...(values && { values }) });
export const docs = (col) => `/databases/${CFG.db}/collections/${col}/documents`;
export const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const I = {
  eye: svg('<path d="M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  talk: svg('<path d="M21 12a8 8 0 0 1-8 8H4l2-3.500A8 8 0 1 1 21 12z"/>'),
  share: svg('<path d="M12 15V3M8 6.500 12 3l4 3.500M6 11H5v10h14V11h-1"/>'),
  go: svg('<path d="m9 5 7 7-7 7"/>'),
  gold: '<svg class="gold" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 1.500 2.800 2.300 3.600-.3.900 3.500 3 2-1.300 3.400 1.300 3.400-3 2-.9 3.500-3.600-.3L12 23.300 9.200 21l-3.600.3-.9-3.500-3-2L3 12.400 1.700 9l3-2 .9-3.500 3.600.3z"/><path d="m7.800 12.300 2.900 2.900 5.500-5.700" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
export const locale = lang === "ar" ? "ar-DZ-u-nu-latn" : lang === "fr" ? "fr-FR" : "en-GB";
export const hm = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hour12: false });
export const dm = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });
export const dmy = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" });
export const web = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
export const face = (name, url) => `<span class="face">${web(url) ? `<img src="${esc(url)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : esc((name || "?").trim()[0] || "?")}</span>`;

/** Signed out and identical for everyone in the same few seconds, so the edge answers a crowd. */
export async function poll(col, queries, seconds) {
  const qs = queries.map((x) => "queries[]=" + encodeURIComponent(x)).join("&");
  try {
    const r = await fetch(`${CFG.endpoint}${docs(col)}?${qs}&t=${Math.floor(Date.now() / (seconds * 1000))}`, { credentials: "omit", headers: { "X-Appwrite-Project": CFG.project, "X-Appwrite-Response-Format": "1.8.0" } });
    return r.ok ? (await r.json()).documents : null;
  } catch { return null; }
}

/** The small menu a tap opens: the reactions, and what may be done. */
export function menu(y, mine, onEmoji, acts = [], emojis = EMOJIS) {
  const veil = document.createElement("div"), box = document.createElement("div");
  veil.className = "veil"; box.className = "menu"; box.setAttribute("role", "dialog");
  box.innerHTML = `${emojis.length ? `<div class="emojis">${emojis.map((e) => `<button aria-pressed="${e === mine}">${e}</button>`).join("")}</div>` : ""}${acts.map(([name, , bad]) => `<button class="act${bad ? " bad" : ""}">${esc(name)}</button>`).join("")}`;
  const close = () => { veil.remove(); box.remove(); };
  veil.onclick = close;
  box.querySelectorAll(".emojis button").forEach((b, i) => { b.onclick = () => { close(); onEmoji(emojis[i]); }; });
  box.querySelectorAll(".act").forEach((b, i) => { b.onclick = () => { close(); acts[i][1](); }; });
  document.body.append(veil, box);
  box.style.top = Math.max(60, Math.min(y - box.offsetHeight - 14, innerHeight - box.offsetHeight - 40)) + "px";
}
