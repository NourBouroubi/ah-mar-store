// Ahmar web reader. A few lines are in sharp focus; everything else on the
// page is blurred decoy words, so a screenshot holds only those few lines.
//
// A paid book must NEVER be put here, nor the key that opens one: this file is
// public. The book comes from ahmar-read, a server that checks the account and
// hands out a few paragraphs at a time.
import { CFG, api, signOut, getCatalog, onIphone as phone, mustInstall, INSTALL, openInAppUrl } from "/assets/app.js?v=20261231g";
import { Card, GROUNDS, BRUSHES, loadPicture } from "/assets/card.js?v=20261231g";
import { Pages } from "/assets/pages.js?v=20261231g";
const READ = new URLSearchParams(location.search).get("dev") && location.hostname === "127.0.0.1" ? "http://127.0.0.1:8792/read" : "https://backend.ah-mar.app/read";
const QUERY = new URLSearchParams(location.search), BOOK = QUERY.get("b") || "";
const FAKE = "يد من في ما كل ثم لون باب نهر بيت سوق ملح قمر قميص حديقة يمشي فوق قديم كراسي سماء زرقاء القطار بائع التفاح مدرسة بعيدة يحمل مظلة رسائل السمك القطة جدار أبيض الحارس لطائر صغير اشترى خبزا دكان الزاوية بينما الغيوم الأطفال والمسافرون بالمفاتيح والحكايات".split(" ");
const FONTS = [["أميري", "Amiri"], ["نسخ", "Noto Naskh Arabic"], ["شهرزاد", "Scheherazade New"], ["القاهرة", "Cairo"], ["تجوّل", "Tajawal"]];
const GAPS = [["ضيّق", 1.6], ["عادي", 1.9], ["واسع", 2.3]], MARGINS = [["ضيّقة", 14], ["عادية", 24], ["واسعة", 40]];
// The Android reader's four papers and six highlighters.
const PAPERS = [["ورقي", "#f5e9d3", "#3b2f22", "#e8d9bc", "#a3271b"], ["أبيض", "#ffffff", "#1c1c1c", "#eeeeee", "#c62828"], ["داكن", "#22252a", "#d9d6cf", "#363a42", "#c93a3a"], ["أسود", "#000000", "#b8b4ac", "#202022", "#c93a3a"]];
const INKS = [["أصفر", "#FFEB3B"], ["وردي", "#E91E63"], ["أخضر", "#4CAF50"], ["برتقالي", "#FF9800"], ["أزرق", "#2196F3"], ["بنفسجي", "#9C27B0"]], INK_ORDER = [0, 3, 2, 4, 1, 5]; // saved by number: only ever add
const BLUE = "#2196F3"; // what is selected
const MAX_QUOTE = 300, MAX_CARDS = 7; // the same limits as the app

const $ = (id) => document.getElementById(id), cv = $("page"), c = cv.getContext("2d");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const read = (k, d) => { try { return JSON.parse(localStorage.getItem("reader_" + k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem("reader_" + k, JSON.stringify(v)); } catch { /* private mode */ } };
const S = { font: "Amiri", size: 23, rows: 4, speed: 150, gap: 1.9, margin: 24, tone: 0, ...read("look", {}) };
let book = null, user = null, KEY = "", marks = [], lights = [], dedication = null, savedAt = 0, place = 0, found = null;

// Every word has a number, so places, marks and quotes survive a new font or
// size. Only the paragraphs around the reader's place are held: `blocks` is
// sorted, and `run()` is the unbroken stretch of it that the place is in.
let words = [], blocks = [], N = 0, from = 0, till = 0;
function put(list) {
  for (const b of list) { if (blocks.some((v) => v.at === b.at)) continue; b.w.forEach((w, i) => { words[b.at + i] = w; }); blocks.push({ at: b.at, end: b.at + b.w.length, head: b.k[0] === "h", mid: b.c }); }
  blocks.sort((a, b) => a.at - b.at);
}
function run() {
  let i = blocks.findIndex((b) => b.end > place); if (i < 0) i = blocks.length - 1; let j = i;
  while (i > 0 && blocks[i - 1].end === blocks[i].at) i--; while (j < blocks.length - 1 && blocks[j].end === blocks[j + 1].at) j++;
  return blocks.slice(i, j + 1);
}
function forget() { // far paragraphs leave the page again
  blocks = blocks.filter((b) => { const keep = b.end > place - 700 && b.at < place + 1100; if (!keep) for (let i = b.at; i < b.end; i++) delete words[i]; return keep; });
}

let W = 0, H = 0, D = 1, M = 24, lh = 44, font = "", bold = "", lines = [], pos = 0, to = 0, last = 0;
let auto = false, wait = 0, grab = null, taps = [], tapAt = 0, sel = null, chosen = null, wide = S.rows, knobs = [], origin = null, pdf = null, first = 0, n = 0;
const half = () => (S.rows - 1) / 2, lo = () => first + half(), hi = () => Math.max(lo(), n - 1 - half());
const rest = (v) => Math.max(lo(), Math.min(hi(), Math.round(v - lo()) + lo()));
const pen = (x, f) => { x.font = f; x.direction = "rtl"; x.textAlign = "right"; x.textBaseline = "middle"; };
const measure = (t) => c.measureText(t).width;
const lineOf = (id) => Math.max(0, lines.findIndex((l) => l.w.length && l.w.at(-1).id >= id));
const clear = () => { const a = Math.max(0, Math.round(to - half())); return lines.slice(a, a + S.rows).flatMap((l) => l.w); };

// Safari reports a font as loaded a moment before the canvas measures with it,
// so the widths themselves are watched and the page is laid out again on a change.
let probed = "", probeAt = 0;
const probe = () => [font, bold].map((f) => { pen(c, f); return measure("المصباح الصندوق").toFixed(2); }).join();
function layout(grown) {
  if (!blocks.length) return;
  const anchor = grown === true && lines.length ? clear()[0]?.id : null, was = anchor == null ? 0 : lineOf(anchor);
  const b = $("stage").getBoundingClientRect(); if (!b.width || !b.height) return;
  D = Math.min(devicePixelRatio || 1, 3); W = b.width; H = b.height; cv.width = W * D; cv.height = H * D; c.setTransform(D, 0, 0, D, 0, 0);
  font = `${S.size}px "${S.font}", "Geeza Pro", serif`; bold = `700 ${S.size * 1.25}px "${S.font}", "Geeza Pro", serif`;
  M = Math.max(S.margin, (W - 620) / 2); lh = S.size * S.gap; lines = [];
  const stretch = run(); from = stretch[0].at; till = stretch.at(-1).end; const at0 = from > 0 ? 10 : 0;
  const full = W - 2 * M;
  for (const { head, mid, at, end } of stretch) {
    if (head && lines.length) lines.push({ w: [] });
    pen(c, head ? bold : font);
    const sp = measure(" "); let row = [], x = head || mid ? 0 : S.size * 1.2, ind = x;
    const push = (last) => {
      const sum = row.reduce((a, w) => a + w.m, 0), gap = !last && !mid && row.length > 1 ? (full - ind - sum) / (row.length - 1) : sp;
      let q = W - M - ind; if (head || mid) q = W / 2 + (sum + sp * (row.length - 1)) / 2;
      for (const w of row) { w.x = q; q -= w.m + gap; }
      lines.push({ head, at, w: row }); row = []; ind = x = 0;
    };
    for (let id = at; id < end; id++) { const m = measure(words[id]); if (row.length && x + sp + m > full) push(false); x += (row.length ? sp : 0) + m; row.push({ id, m }); }
    push(true);
    if (head) lines.push({ w: [] });
  }
  // Each decoy borrows the place and width of a real word, so a line seems to come into focus.
  let seed = 11, at = -1; const pick = (list) => { seed = seed * 16807 % 2147483647; return list[seed % list.length]; };
  for (const l of lines) { if (l.at !== at) { at = l.at; seed = 11 + (at || 0); } pen(c, l.head ? bold : font); const fw = FAKE.map((t) => [t, measure(t)]);
    l.d = l.w.map(({ x, m }) => { const near = [...fw].sort((a, b) => Math.abs(a[1] - m) - Math.abs(b[1] - m)).slice(0, 5); const f = pick(near); return [f[0], x, m / f[1]]; }); }
  // Past the paragraphs that have come, the page goes on in decoys alone.
  pen(c, font); const all = FAKE.map((t) => [t, measure(t)]), gap = measure(" ") * 1.4;
  const ghosts = (k) => Array.from({ length: k }, () => { const d = []; for (let q = W - M; ;) { const [t, m] = pick(all); if (q - m < M) break; d.push([t, q, 1]); q -= m + gap; } return { w: [], d }; });
  seed = 11 + from; first = at0; n = first + lines.length; lines = [...ghosts(at0), ...lines, ...(till < N ? ghosts(14) : [])];
  if (anchor != null) { const by = lineOf(anchor) - was; pos += by; to += by; if (grab) grab.p += by; } else pos = to = rest(lineOf(place) + half());
  probed = probe();
  if (grab && anchor == null) { grab.p = pos; grab.y0 = grab.y; } // a resize must not undo a swipe
  refresh();
}
function blurred(l) { // a decoy line, drawn once as a soft shadow and reused
  if (l.s) return l.s;
  const s = document.createElement("canvas"); s.width = W * D; s.height = lh * 2 * D; const x = s.getContext("2d");
  x.scale(D, D); pen(x, l.head ? bold : font); x.shadowColor = PAPERS[S.tone][2]; x.shadowBlur = S.size * 0.3 * D; x.shadowOffsetX = 5000 * D;
  for (const [t, q, k] of l.d) { x.save(); x.translate(q - 5000, lh); x.scale(k, 1); x.fillText(t, 0, 0); x.restore(); }
  return (l.s = s);
}
function band(l, a, b, y, h, colour, alpha) { // colour behind (or under) the words a..b of a line
  const w = l.w.filter((v) => v.id >= a && v.id <= b); if (!w.length) return;
  const right = w[0].x, left = w.at(-1).x - w.at(-1).m; c.globalAlpha = alpha; c.fillStyle = colour; c.fillRect(left - 2, y, right - left + 4, h);
}
function draw(t) {
  if (pdf) return;
  const dt = Math.min(0.1, (t - last) / 1000); last = t;
  if (t - probeAt > 300 && font) { probeAt = t; if (probe() !== probed) layout(); }
  if (auto && !grab) { wait -= dt; if (wait <= 0) { if (to >= hi()) { if (till >= N) setAuto(false); else wait = 1; } else { go(to + 1); wait = pace(); } } }
  if (!grab || grab.mode) pos = calm || Math.abs(to - pos) < 0.002 ? to : pos + (to - pos) * (1 - Math.exp(-dt * 7));
  wide = calm ? openRows() : wide + (openRows() - wide) * (1 - Math.exp(-dt * 9)); if (grab?.mode) creep(dt);
  const [, paper, ink] = PAPERS[S.tone], mid = H * 0.44;
  c.globalAlpha = 1; c.fillStyle = paper; c.fillRect(0, 0, W, H);
  lines.forEach((l, i) => {
    const d = Math.abs(i - pos), y = mid + (i - pos) * lh; if (y < -lh || y > H + lh || !l.d.length) return;
    const a = !l.w.length ? 0 : Math.max(0, Math.min(1, (wide / 2 + 0.25 - d) / 0.5));
    for (const h of lights) band(l, h.a, h.b, y - lh * 0.36, lh * 0.74, INKS[h.ink][1], S.tone > 1 ? 0.15 + a * 0.2 : 0.2 + a * 0.35);
    if (found) band(l, found.a, found.b, y - lh * 0.36, lh * 0.74, "#FF9800", a * 0.45);
    if (sel) band(l, sel.a, sel.b, y - lh * 0.36, lh * 0.74, BLUE, 0.12 + a * 0.2);
    if (a < 1) { c.globalAlpha = (1 - a) * Math.max(0.16, 0.5 - Math.max(0, d - wide / 2) * 0.05); c.drawImage(blurred(l), 0, y - lh, W, lh * 2); }
    if (a > 0) { c.globalAlpha = a; c.fillStyle = ink; pen(c, l.head ? bold : font); for (const w of l.w) c.fillText(words[w.id], w.x, y); }
  });
  c.globalAlpha = 1; knobs = []; if (sel && !sel.light) { knob("a", mid); knob("b", mid); }
  requestAnimationFrame(draw);
}

// ---- moving ----
const perLine = () => (till - from) / Math.max(1, n - first), pace = () => 60 / S.speed * perLine();
function go(v) {
  to = rest(v); const w = clear()[0]; if (w && w.id !== place) { place = w.id; keep(); } if (found && !clear().some((x) => x.id >= found.a && x.id <= found.b)) found = null;
  refresh(); fill();
}
async function jump(id, end = null) { if (pdf) return pdf.go(id); if (sel) endSel(); place = id; if (!run().some((b) => id >= b.at && id < b.end)) { toast("لحظة…"); if (!await fetchAt(id)) return; } place = id; layout(); found = end == null ? null : { a: id, b: end }; go(lineOf(id) + half()); }
function refresh() {
  if (pdf) { $("bar").firstChild.style.width = (place + 1) / N * 100 + "%"; $("where").textContent = `${place + 1} / ${N}`; $("mark").setAttribute("aria-pressed", marks.some((m) => m.at === place)); return; }
  const ids = clear().map((w) => w.id);
  if (ids.length) { const rest = N - 1 - ids.at(-1) + ids[0], pc = rest > 0 ? ids[0] / rest : 1; $("bar").firstChild.style.width = pc * 100 + "%"; $("where").textContent = `${Math.round(pc * 100)}%`; }
  $("mark").setAttribute("aria-pressed", marks.some((m) => ids.includes(m.at)));
}
function setAuto(v) { auto = v; wait = pace() * 2; $("auto").setAttribute("aria-pressed", v); if (v) toast("المس الصفحة لتوقف الحركة"); }
function step(k) {
  const now = performance.now(), before = to; go(to + k * S.rows);
  if (origin != null && ++origin.steps > 8) leaveOrigin();
  if (k > 0 && to === before && till < N) toast("الصفحة التالية في الطريق…");
  if (k > 0 && to - before === S.rows) { // learn the reader's own pace from the last taps
    const w = S.rows * perLine() / ((now - tapAt) / 60000);
    if (tapAt && w > 50 && w < 400) { taps = [...taps, w].slice(-5); if (taps.length > 2) { S.speed = Math.min(320, Math.max(60, Math.round([...taps].sort((a, b) => a - b)[taps.length >> 1]))); $("speed").value = S.speed; write("look", S); } }
    tapAt = now;
  } else tapAt = 0;
}

// ---- selecting: hold a word and its whole sentence is taken; two handles
// adjust it, and at the edge the lines move by themselves under the finger ----
const quote = (a, b) => words.slice(a, b + 1).join(" "), openRows = () => (sel ? (S.rows % 2 ? 7 : 6) : S.rows);
function wordAt(x, y, near) {
  const r = openRows() / 2 - 0.25; let i = Math.round(pos + (y - H * 0.44) / lh);
  if (near) { i = Math.max(Math.ceil(pos - r), Math.min(Math.floor(pos + r), i)); const d = y < H * 0.44 ? 1 : -1; for (let k = 0; k < 7 && !lines[i]?.w.length; k++) i += d; }
  const l = lines[i]; if (!l?.w.length || (!near && Math.abs(i - pos) > r)) return null;
  const far = (w) => Math.max(0, x - w.x, w.x - w.m - x), w = l.w.reduce((a, b) => (far(b) < far(a) ? b : a)); return near || far(w) <= 6 ? w.id : null;
}
function sentence(id) {
  const p = blocks.find((v) => id >= v.at && id < v.end); if (!p) return null;
  for (const stop of [/[.!?؟…][»"”)\]]*$/, /[.!?؟…،؛:,;][»"”)\]]*$/]) { let a = id, b = id; while (a > p.at && !stop.test(words[a - 1])) a--; while (b < p.end - 1 && !stop.test(words[b])) b++; if (quote(a, b).length <= MAX_QUOTE) return { a, b }; }
  return { a: id, b: id };
}
function setSel(a, b, start, light) { // `start`: the end that moves, and gives way at the limit
  let full = false; while (b > a && quote(a, b).length > MAX_QUOTE) { if (start) a++; else b--; full = true; }
  if (full && !sel?.warned) toast(`الحد الأقصى ${MAX_QUOTE} حرف لحماية الكتاب`);
  sel = { a, b, light, full, warned: full || sel?.warned }; bar();
}
function bar() { $("sel").hidden = !sel; $("tools").inert = !!sel || !book; if (!sel) return; $("count").textContent = `${quote(sel.a, sel.b).length} / ${MAX_QUOTE}`; $("unlight").hidden = !sel.light; $("more").hidden = !!sel.light; [...$("inks").children].forEach((b) => b.setAttribute("aria-pressed", !!sel.light && sel.light.ink === +b.dataset.ink)); }
function endSel() { sel = null; bar(); }
function hold(g) {
  const id = wordAt(g.x, g.y), s = id != null && sentence(id); if (!s) return; if (auto) setAuto(false);
  sel = null; setSel(s.a, s.b); Object.assign(g, { mode: "word", a: s.a, b: s.b, dx: 0, dy: 0 }); navigator.vibrate?.(10);
}
function pull(g) {
  const id = wordAt(g.x - g.dx, g.y - g.dy, true); if (id == null || !sel) return;
  if (g.mode === "word") setSel(Math.min(g.a, id), Math.max(g.b, id), id < g.a); else setSel(Math.min(g.a, id), Math.max(g.a, id), id < g.a);
}
function creep(dt) {
  const g = grab; if (g.far <= 8) return; const off = (g.y - g.dy - H * 0.44) / lh, k = Math.abs(off) > openRows() / 2 - 0.4 ? Math.sign(off) : 0;
  g.wait = k ? (g.wait ?? 0.3) - dt : null; if (!k || g.wait > 0 || sel?.full) return; g.wait = 0.32; go(to + k); pull(g);
}
function knob(k, mid) {
  const id = sel[k], i = lines.findIndex((l) => l.w.length && l.w[0].id <= id && l.w.at(-1).id >= id); if (i < 0) return;
  const w = lines[i].w.find((v) => v.id === id), y = mid + (i - pos) * lh, x = k === "a" ? w.x + 2 : w.x - w.m - 2; if (!w || y < 0 || y > H) return;
  c.fillStyle = BLUE; c.fillRect(x - 1, y - lh * 0.36, 2, lh * 0.74); const cx = x + (k === "a" ? 8 : -8), cy = y + lh * 0.38 + 9;
  c.beginPath(); c.arc(cx, cy, 10, 0, 7); c.fill(); c.fillRect(k === "a" ? x - 1 : x - 9, cy - 10, 10, 10); knobs.push({ k, cx, cy, x: k === "a" ? x - 6 : x + 6, y });
}

cv.addEventListener("pointerdown", (e) => {
  if (grab) return; try { cv.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, g = grab = { id: e.pointerId, y0: y, x0: x, x, y, p: pos, far: 0, v: 0, lt: e.timeStamp, ly: y, r };
  const near = knobs.map((k) => [Math.hypot(k.cx - x, k.cy - y), k]).filter((v) => v[0] < 32).sort((a, b) => a[0] - b[0])[0]?.[1];
  if (sel && near) return Object.assign(g, { mode: "end", a: near.k === "a" ? sel.b : sel.a, dx: x - near.x, dy: y - near.y });
  g.timer = setTimeout(() => { if (grab === g && g.far <= 8) hold(g); }, 380);
});
cv.addEventListener("pointermove", (e) => {
  const g = grab; if (!g || e.pointerId !== g.id) return; g.x = e.clientX - g.r.left; g.y = e.clientY - g.r.top; g.far = Math.max(g.far, Math.hypot(g.y - g.y0, g.mode ? g.x - g.x0 : 0)); if (g.far <= 8) return;
  if (g.mode) return pull(g);
  clearTimeout(g.timer); pos = Math.max(lo(), Math.min(hi(), g.p - (g.y - g.y0) / lh)); g.v = 0.6 * g.v + 0.4 * (g.ly - g.y) / Math.max(1, e.timeStamp - g.lt); g.ly = g.y; g.lt = e.timeStamp;
});
cv.addEventListener("pointerup", (e) => {
  const g = grab; if (!g || e.pointerId !== g.id) return; grab = null; clearTimeout(g.timer); if (g.mode) return;
  if (g.far > 8) { go(pos + (e.timeStamp - g.lt < 80 ? g.v * 180 / lh : 0)); tapAt = 0; return; }
  if (auto) return setAuto(false); if (sel) return endSel();
  const id = wordAt(g.x, g.y), h = id != null && lights.find((v) => id >= v.a && id <= v.b); if (h) return setSel(h.a, h.b, false, h);
  step(g.y < H * 0.2 ? -1 : 1);
});
cv.addEventListener("pointercancel", () => { const g = grab; if (g) clearTimeout(g.timer); grab = null; if (!g?.mode) go(pos); });
cv.addEventListener("contextmenu", (e) => e.preventDefault());
let wheel = 0; cv.addEventListener("wheel", (e) => { e.preventDefault(); wheel += e.deltaY; const n = Math.trunc(wheel / lh); if (n) { go(to + n); wheel -= n * lh; } }, { passive: false });
cv.addEventListener("keydown", (e) => { const k = { ArrowDown: 1, " ": 1, ArrowLeft: 1, ArrowUp: -1, ArrowRight: -1 }[e.key]; if (k) { e.preventDefault(); step(k); } });

const take = () => { if (!sel) return; chosen = { a: sel.a, b: sel.b, light: sel.light }; endSel(); };
$("selOff").onclick = endSel;
$("more").onclick = () => {
  if (!sel) return;
  const s = sel.b + 1 < till && sentence(sel.b + 1); if (!s) return;
  if (quote(sel.a, s.b).length > MAX_QUOTE) return toast(`الجملة التالية تتجاوز ${MAX_QUOTE} حرف`);
  setSel(sel.a, s.b); const l = lineOf(sel.b); if (l > to + openRows() / 2 - 0.5) go(l - half());
};
$("unlight").onclick = () => { if (!sel) return; lights = lights.filter((h) => h !== sel.light); keep(); endSel(); };
$("inks").replaceChildren(...INK_ORDER.map((i) => { const b = document.createElement("button"); b.className = "dot"; b.dataset.ink = i; b.style.setProperty("--dot", INKS[i][1]); b.setAttribute("aria-label", "تظليل " + INKS[i][0]); b.onclick = () => { take(); if (chosen.light) chosen.light.ink = i; else addLight(i); keep(); }; return b; }));

// ---- quote card ----
let card = null, cardFile = null, making = 0, cover = null, logo = null;
async function dress() { // the cover and the logo are there before the first quote
  logo ??= await loadPicture("/assets/logo-192.png"); if (cover) return;
  let url = "/assets/yash-1.jpg";
  if (READ.startsWith("https")) { const id = (await getCatalog().catch(() => null))?.books.find((b) => b.id === BOOK)?.cover; if (!id) return; url = `${CFG.endpoint}/storage/buckets/${CFG.coverBucket}/files/${id}/preview?project=${CFG.project}&width=320&quality=92&output=jpg`; }
  cover = await loadPicture(url);
}
const today = () => new Date().toDateString(), shared = () => { const v = read("cards", {}); return v.day === today() ? v.n : 0; };
const full = () => toast(`تم الوصول للحد اليومي: ${MAX_CARDS} اقتباسات. عد غدًا`);
async function redraw() { // the picture waits ready: Safari shares only straight from a tap
  const n = ++making; cardFile = null; card.draw(); const b = await card.blob(); if (n === making) cardFile = new File([b], "ahmar-quote.png", { type: "image/png" });
}
function palette() {
  const dots = (id, list, now, name, set) => $(id).replaceChildren(...list.map((v, i) => { const b = document.createElement("button"); b.className = "dot"; b.style.setProperty("--dot", v); b.setAttribute("aria-pressed", v === now); b.setAttribute("aria-label", `${name} ${i + 1}`); b.onclick = () => { set(v); palette(); }; return b; }));
  dots("brushes", BRUSHES, card.brush, "لون التظليل", (v) => { card.brush = v; }); dots("grounds", GROUNDS, card.ground, "لون البطاقة", (v) => { card.ground = v; redraw(); });
}
$("toCard").onclick = async () => {
  take(); if (shared() >= MAX_CARDS) return full(); const text = quote(chosen.a, chosen.b);
  await Promise.all([dress(), document.fonts.load("700 24px Amiri", text), document.fonts.load('600 12px "IBM Plex Sans Arabic"', "أحمر"), document.fonts.load('400 12px "IBM Plex Sans Arabic"', "أحمر")]).catch(() => {});
  card = new Card($("cardView"), { text, title: book.title, author: book.author, cover, logo }); card.onchange = redraw; palette(); redraw(); $("card").showModal(); $("card").scrollTop = 0;
};
$("paintAll").onclick = () => { card.all(); redraw(); };
$("paintNone").onclick = () => { card.clear(); redraw(); };
$("share").onclick = async () => {
  const f = cardFile; if (!f) return; if (shared() >= MAX_CARDS) { $("card").close(); return full(); }
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { return; /* closed by the reader: not counted */ } }
  else { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); }
  const n = shared() + 1; write("cards", { day: today(), n }); $("card").close();
  ask("/quote", { a: chosen.a, b: chosen.b, card: true }).catch((e) => { if (e.error === "cards") write("cards", { day: today(), n: MAX_CARDS }); });
};

// ---- sheets ----
let toastTimer; function toast(t) { $("toast").textContent = t; $("toast").classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => $("toast").classList.remove("on"), 3500); }
const button = (text, on, click) => { const b = document.createElement("button"); b.textContent = text; if (on != null) b.setAttribute("aria-pressed", on); b.onclick = click; return b; };
const excerpt = (a, b = a + 8) => quote(a, Math.min(b, N - 1));
function paint() {
  const [, bg, ink, soft, red] = PAPERS[S.tone], st = document.documentElement.style;
  st.setProperty("--bg", bg); st.setProperty("--ink", ink); st.setProperty("--soft", soft); st.setProperty("--red", red); document.body.classList.toggle("night", S.tone > 1); st.colorScheme = S.tone > 1 ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]').content = bg;
}
async function look(k, v) { S[k] = v; write("look", S); paint(); options(); if (k === "font") await loadFont(); layout(); }
function options() {
  const fill = (id, list, key) => $(id).replaceChildren(...list.map(([n, v]) => button(n, S[key] === v, () => look(key, v))));
  fill("fonts", FONTS, "font"); [...$("fonts").children].forEach((b, i) => { b.style.fontFamily = `"${FONTS[i][1]}"`; }); fill("gaps", GAPS, "gap"); fill("margins", MARGINS, "margin");
  $("papers").replaceChildren(...PAPERS.map(([n, bg, ink], i) => { const b = button(n, S.tone === i, () => look("tone", i)); b.className = "swatch"; b.style.background = bg; b.style.color = ink; return b; }));
}
for (const k of ["size", "rows", "speed"]) { $(k).value = S[k]; $(k).oninput = (e) => look(k, +e.target.value); }
const light = (ink) => ({ a: chosen.a, b: chosen.b, ink, t: excerpt(chosen.a, Math.min(chosen.b, chosen.a + 12)) + (chosen.b > chosen.a + 12 ? "…" : "") });
function addLight(ink) { // it swallows the highlights under it, but not their notes
  const h = light(ink), under = lights.filter((v) => v.b >= h.a && v.a <= h.b), notes = under.map((v) => v.note).filter(Boolean).join("\n"); if (notes) h.note = notes.slice(0, 1000);
  lights = [...lights.filter((v) => !under.includes(v)), h]; return h;
}
const item = (id, title, small, colour, extra = [], end = null) => {
  const d = document.createElement("div"); d.className = "item"; if (colour) { const i = document.createElement("i"); i.style.background = colour; d.append(i); }
  const b = button(title, null, () => { b.closest("dialog").close(); setOrigin(end != null); jump(id, end); }); b.className = "go"; if (small) { const s = document.createElement("small"); s.textContent = small; b.append(s); } d.append(b, ...extra); return d;
};
// After a jump, one tap brings the reader back to where they were.
function setOrigin(search) { origin ??= { at: place }; origin.steps = 0; $("results").hidden = !search; $("back").hidden = false; }
function leaveOrigin() { origin = null; $("back").hidden = true; }
$("backGo").onclick = () => { const o = origin; leaveOrigin(); if (o) jump(o.at); };
$("backOff").onclick = leaveOrigin;
$("results").onclick = () => $("find").showModal();
const line = (t) => { const p = document.createElement("p"); p.textContent = t; return p; };
function list(tab) {
  document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tab === tab));
  const tools = (m, drop) => [button(m.note ? "تعديل" : "ملاحظة", null, () => note(m, () => list(tab))), button("حذف", null, () => { drop(); keep(); refresh(); list(tab); })];
  let out;
  if (tab === "chapters" && pdf) { const f = document.createElement("form"), i = document.createElement("input"), b = button("اذهب"); i.type = "text"; i.inputMode = "numeric"; i.placeholder = `رقم الصفحة، من 1 إلى ${N}`; i.setAttribute("aria-label", "رقم الصفحة"); b.className = "main"; f.className = "row"; f.append(i, b);
    f.onsubmit = (e) => { e.preventDefault(); const n = Number(i.value.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))); if (!(n >= 1 && n <= N)) return i.select(); $("toc").close(); setOrigin(); jump(Math.floor(n) - 1); }; out = [f]; }
  else if (tab === "chapters") out = book.chapters.map((h) => item(h.at, h.title));
  else if (tab === "marks") out = [...marks].sort((a, b) => a.at - b.at).map((m) => item(m.at, m.t || "علامة", m.note, null, tools(m, () => { marks = marks.filter((v) => v !== m); })));
  else out = [...lights].sort((a, b) => a.a - b.a).map((h) => item(h.a, h.t || "تظليل", h.note, INKS[h.ink][1], tools(h, () => { lights = lights.filter((v) => v !== h); })));
  if (!out.length) out = [line(tab === "chapters" ? "لا فصول هنا." : tab === "marks" ? "لا علامات بعد. اضغط «علامة» أثناء القراءة." : "لا تظليل بعد. اضغط مطولًا على كلمة لتبدأ.")];
  $("list").replaceChildren(...out);
}
function note(m, then) {
  $("noteOn").textContent = m.t || ""; $("noteText").value = m.note || ""; $("note").showModal();
  $("noteSave").onclick = () => { m.note = $("noteText").value.trim().slice(0, 1000); keep(); $("note").close(); toast("حُفظت الملاحظة"); then?.(); };
}
$("toNote").onclick = () => { take(); let h = chosen.light; if (!h) { h = addLight(0); keep(); } note(h); };
$("mark").onclick = () => {
  const ids = pdf ? [place] : clear().map((w) => w.id), had = marks.length; marks = marks.filter((m) => !ids.includes(m.at));
  if (marks.length === had && ids.length) { marks.push({ at: ids[0], t: pdf ? `صفحة ${place + 1}` : excerpt(ids[0]) + "…" }); toast("حُفظت العلامة"); } keep(); refresh();
};
$("zoom").onclick = () => toast(`التكبير ${Math.round(pdf.turn() * 100)}%`);
$("auto").onclick = () => { if (!auto && to >= hi()) go(lo()); setAuto(!auto); };
$("index").onclick = () => { list("chapters"); $("toc").showModal(); };
document.querySelectorAll("[data-tab]").forEach((b) => { b.onclick = () => list(b.dataset.tab); });

// ---- search ----
$("search").onclick = () => { $("find").showModal(); $("q").focus(); };
$("findForm").onsubmit = async (e) => {
  e.preventDefault(); const q = $("q").value.trim(); if (q.length < 2) return $("hits").replaceChildren(line("اكتب حرفين على الأقل.")); $("q").blur();
  let hits; try { hits = (await ask("/search?q=" + encodeURIComponent(q))).hits; } catch (x) { return $("hits").replaceChildren(line(x.error === "slow_down" ? "بحثت كثيرًا في هذه الساعة. عد بعد قليل." : "تعذّر البحث. حاول مرة أخرى.")); }
  $("hits").replaceChildren(...(hits.length ? hits.map((h) => { const d = item(h.at, "", "", null, [], h.to), m = document.createElement("mark"); m.textContent = h.match; d.querySelector(".go").append(h.before + " ", m, " " + h.after); return d; }) : [line("لم أجد هذه الكلمة. جرّب جزءًا منها.")]));
};

// ---- sounds: the app's own five ----
const SOUNDS = [["بدون", ""], ["مطر", "rain"], ["غابة", "forest"], ["ليل", "night"], ["نار", "fire"], ["بحر", "sea"]];
const sound = new Audio(); sound.loop = true; sound.preload = "none"; sound.volume = 0.6; let playing = "";
function play(k) { playing = k; if (k) { sound.src = `/assets/ambient/${k}.m4a`; sound.play().catch(() => { playing = ""; sounds(); toast("تعذّر تشغيل الصوت"); }); } else sound.pause(); sounds(); }
const sounds = () => $("sounds").replaceChildren(...SOUNDS.map(([n, k]) => button(n, playing === k, () => play(k))));

// ---- dedication: the reader's mood, then words written for it ----
const MOODS = [["happy", "سعيد", "#FFF3E0", "#FFE0B2", "#FF8A65"], ["sad", "حزين", "#3F51B5", "#FFB74D", "#5C6BC0"], ["hopeful", "متفائل", "#E8F5E9", "#B2DFDB", "#26A69A"], ["excited", "متحمّس", "#FCE4EC", "#FFCCBC", "#FF6E40"], ["anxious", "قلق", "#E0F7FA", "#B3E5FC", "#4FC3F7"], ["lonely", "وحيد", "#283593", "#7E57C2", "#512DA8"], ["longing", "مشتاق", "#F3E5F5", "#F8BBD0", "#BA68C8"], ["tired", "مُرهَق", "#EFEBE9", "#D7CCC8", "#8D6E63"]];
function dedicate() {
  const d = $("dedi"), m = dedication?.text && MOODS.find((v) => v[0] === dedication.mood); $("ask").hidden = !!m; $("given").hidden = !m; d.style.background = m ? `linear-gradient(160deg, ${m[2]}, ${m[3]})` : "";
  if (m) { $("dediTo").textContent = `إلى ${user?.name || "القارئ العزيز"}`; $("dediText").textContent = dedication.text; $("dediMood").textContent = `وأنت ${m[1]}`; $("dediDay").textContent = new Intl.DateTimeFormat("ar-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "long", year: "numeric" }).format(new Date(dedication.at)); }
  if (!d.open) d.showModal();
}
$("moods").replaceChildren(...MOODS.map(([k, name, , , dot]) => { const b = button("", null, () => choose(k)), i = document.createElement("i"); i.style.background = dot; b.append(i, name); return b; }));
let choosing = false;
async function choose(mood) {
  if (choosing) return; choosing = true; let pool = []; const q = (method, attribute, values) => JSON.stringify({ method, attribute, values }), path = `/databases/${CFG.db}/collections/`;
  try { pool = (await api(path + "dedications/documents", { query: { queries: [q("equal", "mood", [mood]), q("equal", "active", [true]), q("limit", undefined, [500])] } })).documents.map((v) => [v.$id, v.text]); } catch { /* the bundled ones below */ }
  if (!pool.length) try { pool = (await (await fetch("/assets/dedications.json")).json())[mood].map((t) => [null, t]); } catch { choosing = false; return toast("تعذّر الاتصال. حاول مرة أخرى"); }
  const seen = read("dedi_seen", []), fresh = pool.filter((v) => !seen.includes(v[1].slice(0, 40))), list = fresh.length ? fresh : pool, [id, text] = list[Math.floor(Math.random() * list.length)];
  write("dedi_seen", [...seen, text.slice(0, 40)].slice(-600)); dedication = { mood, text, at: Date.now() }; keep(); choosing = false; dedicate();
  api(path + "dedication_moods/documents", { method: "POST", body: { documentId: "unique()", data: { user_id: user.$id, book_id: book.id, mood, dedication_id: id } } }).catch(() => {});
}
$("dediAgain").onclick = () => { $("looks").close(); dedicate(); };

$("look").onclick = () => $("looks").showModal();
document.querySelectorAll("dialog").forEach((d) => d.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) d.close(); else if (e.target === d) { const b = d.getBoundingClientRect(); if (e.clientY < b.top || e.clientY > b.bottom) d.close(); } }));

// ---- start ----
const loadFont = () => Promise.all([document.fonts.load(font0(400), "سلام"), document.fonts.load(font0(700), "سلام")]).catch(() => {});
const font0 = (w) => `${w} 23px "${S.font}"`;
let awake = null; const keepAwake = async () => { if (document.visibilityState !== "visible" || (awake && !awake.released)) return; try { awake = await navigator.wakeLock?.request("screen"); } catch { /* low power */ } };
document.addEventListener("visibilitychange", keepAwake); cv.addEventListener("pointerup", keepAwake);

// ---- what the account keeps: place, marks, notes, highlights, dedication ----
let sendTimer; const state = () => ({ t: savedAt, place, marks, lights, dedication });
function keep() { savedAt = Date.now(); write("book_" + KEY, state()); clearTimeout(sendTimer); sendTimer = setTimeout(send, 2500); }
function send() { clearTimeout(sendTimer); sendTimer = 0; return ask("/marks", state(), true).catch(() => { if (!sendTimer) sendTimer = setTimeout(send, 20000); }); }
function restore(theirs) {
  const mine = read("book_" + KEY, null), v = (theirs?.t || 0) >= (mine?.t || 0) ? theirs : mine;
  marks = v?.marks || []; lights = v?.lights || []; dedication = v?.dedication || null; place = Math.min(v?.place || 0, N - 1); savedAt = v?.t || 0;
}

// ---- the reading server ----
let pass = "", passAt = 0, renewing = null;
const device = () => { let d = read("device", ""); if (!/^web-[0-9a-f]{32}$/.test(d)) { d = "web-" + [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join(""); write("device", d); } return d; };
async function call(path, body, token, keepalive, file) {
  const res = await fetch(READ + path, { method: body ? "POST" : "GET", headers: { Authorization: "Bearer " + token, ...(body && { "Content-Type": "application/json" }) }, body: body && JSON.stringify(body), keepalive });
  if (file && res.ok) return res.blob();
  const d = await res.json().catch(() => ({})); if (!res.ok) throw { error: d.error || "server", status: res.status, seconds: d.seconds }; return d;
}
const renew = () => renewing ??= (async () => {
  const { jwt } = READ.startsWith("https") ? await api("/account/jwts", { method: "POST", body: {} }) : { jwt: "dev-token-for-" + new URLSearchParams(location.search).get("dev") };
  const d = await call("/session", { device: device(), book: BOOK }, jwt); pass = d.token; passAt = Date.now(); return d;
})().finally(() => { renewing = null; });
async function ask(path, body, quiet, file) {
  for (let i = 0; ; i++) try { return await call(path, body, pass, quiet && document.hidden, file); } catch (e) { if (e.status !== 401 || i) throw e; await renew(); }
}
async function fetchAt(id) {
  for (let i = 0; i < 6; i++) try { const { blocks: b } = await ask("/text?at=" + id); put(b); return true; } catch (e) {
    if (e.error === "busy") { closed(e); return false; }
    if (e.error === "slow_down" && e.seconds > 300) { toast("قرأت كثيرًا اليوم. عد بعد ساعة"); return false; }
    if (i) toast(e.error === "slow_down" ? "تمهّل قليلًا، الصفحة التالية قادمة" : "تعذّر الاتصال. أحاول مرة أخرى"); await new Promise((r) => setTimeout(r, Math.min(15, e.seconds || 1 + i * 2) * 1000));
  }
  return false;
}
async function piece(path, wanted, file) {
  for (let i = 0; i < 8 && wanted(); i++) try { return await ask(path, undefined, false, file); } catch (e) {
    if (e.error === "busy") { closed(e); return null; }
    if (e.error === "slow_down" && e.seconds > 300) { toast("قرأت كثيرًا اليوم. عد بعد ساعة"); return null; }
    if (i) toast(e.error === "slow_down" ? "تمهّل قليلًا، الصفحة قادمة" : "تعذّر الاتصال. أحاول مرة أخرى"); await new Promise((r) => setTimeout(r, Math.min(15, e.seconds || 1 + i * 2) * 1000));
  }
  return null;
}
const pageAt = (n, wanted) => piece("/page?n=" + n, wanted), stripAt = (n, i, wanted) => piece(`/strip?n=${n}&i=${i}`, wanted, true);
let filling = false;
async function fill() { // keep a few pages ready on both sides of the reader
  if (!book || pdf || filling) return; filling = true;
  try { for (let i = 0; i < 12; i++) {
    const s = run(), a = s[0].at, b = s.at(-1).end; let id = -1;
    if (b < N && b - place < 260) id = b; else if (a > 0 && place - a < 120) id = blocks.some((v) => v.end > a - 130 && v.end < a) ? Math.max(...blocks.filter((v) => v.end < a).map((v) => v.end)) : Math.max(0, a - 120);
    if (id < 0) break; if (!await fetchAt(id)) break; if (!book) return;
    const r = run(); if (r[0].at !== a || r.at(-1).end !== b) { forget(); layout(true); }
  } } finally { filling = false; }
}
function say(title, text, ...buttons) { $("sayTitle").textContent = title; $("sayText").textContent = text; $("sayDo").replaceChildren(...buttons.map(([n, f], i) => { const b = button(n, null, () => { $("say").close(); f?.(); }); if (!i) b.className = "main"; return b; })); if (!$("say").open) $("say").showModal(); }
function closed(e) {
  setAuto(false); const m = Math.ceil((e.seconds || 60) / 60);
  say("الكتاب مفتوح على جهاز آخر", `أغلقه هناك ثم أعد المحاولة، أو انتظر ${m === 1 ? "دقيقة" : m === 2 ? "دقيقتين" : m < 11 ? m + " دقائق" : m + " دقيقة"}.`, ["إعادة المحاولة", start], ["مكتبتي", library]);
}
const library = () => { location.href = "/account.html"; };
const signIn = () => { location.replace("/account.html?next=" + encodeURIComponent("/read.html?b=" + BOOK)); };
function shut() { setAuto(false); if (pdf) { pdf.close(); pdf = null; requestAnimationFrame(draw); } book = null; endSel(); leaveOrigin(); words = []; blocks = []; lines = []; n = first = 0; found = null; $("tools").inert = true; }
async function start() {
  if (!BOOK) return location.replace("/account.html");
  toast("لحظة…"); const again = ["إعادة المحاولة", start], home = ["مكتبتي", library]; let d;
  try { user = READ.startsWith("https") ? await api("/account") : { $id: "dev", name: "قارئ", email: "dev@test" }; d = await renew(); } catch (e) {
    if (e.code === 401 || e.error === "sign_in") return signIn();
    if (e.error === "busy") return closed(e);
    if (e.error === "not_yours") return say("هذا الكتاب ليس في مكتبتك", `دخلت بالحساب ${user.email || user.name}. إن اشتريته بحساب آخر فادخل به.`, ["صفحة الكتاب", () => { location.href = "/book.html?id=" + encodeURIComponent(BOOK); }], ["تبديل الحساب", async () => { await signOut(); signIn(); }]);
    if (e.error === "no_text") return say("هذا الكتاب يُقرأ في تطبيق أحمر", "لا يفتح في هذا القارئ بعد.", home);
    if (e.error === "iphone_only") return notHere();
    if (e.error === "not_open") return say("القراءة هنا قيد التجربة", "ستفتح لكل القرّاء قريبًا.", home);
    return say("تعذّر فتح الكتاب", "تحقق من الاتصال ثم أعد المحاولة.", again, home);
  }
  book = d.book; N = book.pages || book.total; KEY = `${book.id}_${user.$id}`; words = []; blocks = []; lines = []; restore(d.saved);
  document.body.classList.toggle("pdf", !!book.pages); document.querySelector('[data-tab="chapters"]').textContent = book.pages ? "الصفحات" : "الفصول";
  if (book.pages) {
    $("title").textContent = book.title; document.title = book.title; $("account").textContent = user.email || user.name; $("tools").inert = false; const at = place;
    pdf?.close(); pdf = new Pages($("sheet"), N, pageAt, stripAt, (i) => { if (i !== place) { place = i; keep(); } refresh(); }); pdf.go(at); toast("المس لتكمل، أو مرّر، و«تكبير» لحجم أكبر"); if (READY) greet(); return;
  }
  if (!await fetchAt(place)) { shut(); return $("say").open || say("تعذّر فتح الكتاب", "تحقق من الاتصال ثم أعد المحاولة.", again, home); }
  $("title").textContent = book.title; document.title = book.title; $("account").textContent = user.email || user.name; $("tools").inert = false;
  layout(); go(to); await loadFont(); layout(); toast("المس لتكمل، واضغط مطولًا على جملة لاقتباسها"); dress(); if (READY) greet();
}
const notHere = () => say("القراءة هنا لأجهزة آيفون وآيباد", "افتح كتابك في تطبيق أحمر على هاتفك.", ["فتح التطبيق", () => { location.href = openInAppUrl(BOOK); }], ["المتجر", () => { location.href = "/"; }]);
$("library").onclick = library;
// The book is given back as soon as the page is left, and taken again on return.
function away() { if (!book) return; if (sendTimer) send(); navigator.sendBeacon(READ + "/leave", pass); passAt = 0; }
const back = () => { if (book && Date.now() - passAt > 7 * 60000) renew().catch((e) => { if (e.error === "busy") { shut(); closed(e); } else if (e.error === "not_yours" || e.error === "not_open" || e.code === 401) { shut(); start(); } }); };
setInterval(() => { if (!document.hidden) back(); }, 60000);
document.addEventListener("visibilitychange", () => { if (document.hidden) { sound.pause(); away(); } else { if (playing) sound.play().catch(() => {}); back(); } });

paint(); options(); sounds(); $("tools").inert = true; loadFont().then(layout);
const ro = new ResizeObserver(() => layout()); ro.observe($("stage"));
requestAnimationFrame((t) => { last = t; draw(t); });
let READY = false;
const greet = () => { READY = true; if (book?.dedication && !dedication) { dedication = { asked: Date.now() }; keep(); dedicate(); } };
const DEV = !READ.startsWith("https");
if (!DEV && !phone) notHere(); else if (!DEV && mustInstall) location.replace(INSTALL); else { start(); greet(); }
