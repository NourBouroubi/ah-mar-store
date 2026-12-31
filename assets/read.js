// Ahmar web reader. A few lines are in sharp focus; everything else on the
// page is blurred decoy words, so a screenshot holds only those few lines.
//
// A paid book must NEVER be put here, nor the key that opens one: this file is
// public. The book comes from ahmar-read, a server that checks the account and
// hands out a few paragraphs at a time. Without it, a sample story opens.
import { CFG, api } from "/assets/app.js?v=20261231b";
const READ = new URLSearchParams(location.search).get("dev") && location.hostname === "127.0.0.1" ? "http://127.0.0.1:8792/read" : "https://backend.ah-mar.app/read";
const SAMPLE = { id: "sample", title: "المصباح", by: "نص تجريبي", chapters: [
["الصندوق", `كان المصباح آخر ما بقي من بيت جدي. وجدته في صندوق خشبي تحت الدرج، ملفوفا بقماش أحمر بهت لونه، ومعه ورقة صغيرة كتب عليها بخط مرتجف: لا تقرأ به إلا ما تحتمل معرفته.
ضحكت يومها، فقد كان جدي يحب أن يخيفنا بالكلمات. ثم انقطعت الكهرباء في تلك الليلة، ولم يكن في البيت شمعة واحدة، فأشعلت المصباح ووضعته فوق الطاولة، قرب الدفتر الذي لم يستطع أحد منا أن يقرأه. كانت صفحاته دائما خليطا من كلمات لا يجمعها معنى.
لكن الضوء حين وقع على السطر الأول تحركت الحروف كأنها استيقظت، واستقام الكلام. قرأت: يا سليم، إذا وصلت إلى هنا فأنت وحدك الآن.`],
["النافذة", `رفعت رأسي. كان الباب مغلقا والريح ساكنة. كيف عرف اسمي وقد مات قبل أن أولد بعام كامل؟
حركت المصباح إلى أسفل، فعاد السطر الأول إلى فوضاه، وظهر سطر جديد: لا تلتفت إلى النافذة. وكنت، قبل أن أفهم الجملة، قد التفت.
لم أر في الزجاج سوى وجهي، والمصباح، ويد ثالثة تستند إلى حافة الطاولة. لم أصرخ. أذكر أنني فكرت في شيء سخيف: أن اليد تلبس خاتم جدي، وأن الخاتم دفن معه.
عدت إلى الدفتر لأن النظر إليه كان أهون من النظر إلى الزجاج. قال السطر التالي: هذه يدي، فلا تخف منها. خف ممن علمك أن البيت فارغ.`],
["الخطوات", `عندئذ سمعت خطوات أمي في الممر. نادتني باسمي مرتين، بصوتها الذي أعرفه، وطلبت مني أن أطفئ الضوء وأنام. مددت يدي إلى المصباح، ثم تذكرت أن أمي سافرت منذ الصباح.
توقفت الخطوات أمام الباب. نظرت إلى الدفتر أبحث عن سطر ينقذني، فلم أجد إلا كلمة واحدة في آخر الصفحة، وكان حبرها لا يزال رطبا: اقرأ.
فقرأت بصوت عال كل ما مر بي من أول الدفتر، والمقبض يدور ببطء. وكلما أتممت سطرا خفت الصوت خلف الباب قليلا، حتى صار همسا، ثم صار ريحا، ثم لم يبق منه شيء.
في الصباح وجدت الدفتر أبيض تماما. لم يكن فيه إلا سطر واحد، بخطي أنا، لا أذكر أنني كتبته: يا من ستأتي بعدي، إذا وصلت إلى هنا فأنت وحدك الآن.`]] };
const FAKE = "يد من في ما كل ثم لون باب نهر بيت سوق ملح قمر قميص حديقة يمشي فوق قديم كراسي سماء زرقاء القطار بائع التفاح مدرسة بعيدة يحمل مظلة رسائل السمك القطة جدار أبيض الحارس لطائر صغير اشترى خبزا دكان الزاوية بينما الغيوم الأطفال والمسافرون بالمفاتيح والحكايات".split(" ");
const FONTS = [["أميري", "Amiri"], ["نسخ", "Noto Naskh Arabic"], ["شهرزاد", "Scheherazade New"], ["القاهرة", "Cairo"], ["تجوّل", "Tajawal"]];
const GAPS = [["ضيّق", 1.6], ["عادي", 1.9], ["واسع", 2.3]], MARGINS = [["ضيّقة", 14], ["عادية", 24], ["واسعة", 40]];
const PAPERS = [["ورقي", "#f8efdf", "#2a1013", "#ecdcc4", "#a3182f"], ["أبيض", "#ffffff", "#1a1214", "#eee7e4", "#a3182f"], ["رمادي", "#d9d6d1", "#241a1c", "#c6c1ba", "#94142a"], ["ليلي", "#1d1012", "#ecd9c6", "#38222a", "#c23a50"], ["أسود", "#000000", "#cdbfb2", "#251a1c", "#c23a50"]];
const INKS = [["أصفر", "#f5c542"], ["وردي", "#f08ba0"], ["أخضر", "#7fc48a"]];
const CARDS = [["أحمر", "#8e1329", "#fbe9dc"], ["ورقي", "#f8efdf", "#2a1013"], ["ليلي", "#1d1012", "#ecd9c6"]];
const MAX_QUOTE = 300, MAX_CARDS = 7; // the same limits as the app

const $ = (id) => document.getElementById(id), cv = $("page"), c = cv.getContext("2d");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const read = (k, d) => { try { return JSON.parse(localStorage.getItem("reader_" + k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem("reader_" + k, JSON.stringify(v)); } catch { /* private mode */ } };
const S = { font: "Amiri", size: 23, rows: 4, speed: 150, gap: 1.9, margin: 24, paper: matchMedia("(prefers-color-scheme: dark)").matches ? 3 : 0, card: 0, ...read("look", {}) };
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
let auto = false, wait = 0, grab = null, taps = [], tapAt = 0, thread = null, chosen = null, first = 0, n = 0;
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
  if (grab && anchor == null) { grab.p = pos; grab.y = grab.ly; } // a resize must not undo a swipe
  refresh();
}
function blurred(l) { // a decoy line, drawn once as a soft shadow and reused
  if (l.s) return l.s;
  const s = document.createElement("canvas"); s.width = W * D; s.height = lh * 2 * D; const x = s.getContext("2d");
  x.scale(D, D); pen(x, l.head ? bold : font); x.shadowColor = PAPERS[S.paper][2]; x.shadowBlur = S.size * 0.3 * D; x.shadowOffsetX = 5000 * D;
  for (const [t, q, k] of l.d) { x.save(); x.translate(q - 5000, lh); x.scale(k, 1); x.fillText(t, 0, 0); x.restore(); }
  return (l.s = s);
}
function band(l, a, b, y, h, colour, alpha) { // colour behind (or under) the words a..b of a line
  const w = l.w.filter((v) => v.id >= a && v.id <= b); if (!w.length) return;
  const right = w[0].x, left = w.at(-1).x - w.at(-1).m; c.globalAlpha = alpha; c.fillStyle = colour; c.fillRect(left - 2, y, right - left + 4, h);
}
function draw(t) {
  const dt = Math.min(0.1, (t - last) / 1000); last = t;
  if (t - probeAt > 300 && font) { probeAt = t; if (probe() !== probed) layout(); }
  if (auto && !grab) { wait -= dt; if (wait <= 0) { if (to >= hi()) { if (till >= N) setAuto(false); else wait = 1; } else { go(to + 1); wait = pace(); } } }
  if (!grab) pos = calm || Math.abs(to - pos) < 0.002 ? to : pos + (to - pos) * (1 - Math.exp(-dt * 7));
  const [, paper, ink, , red] = PAPERS[S.paper], mid = H * 0.44, end = thread && threadEnd();
  c.globalAlpha = 1; c.fillStyle = paper; c.fillRect(0, 0, W, H);
  lines.forEach((l, i) => {
    const d = Math.abs(i - pos), y = mid + (i - pos) * lh; if (y < -lh || y > H + lh || !l.d.length) return;
    const a = !l.w.length ? 0 : Math.max(0, Math.min(1, (S.rows / 2 + 0.25 - d) / 0.5));
    for (const h of lights) band(l, h.a, h.b, y - lh * 0.36, lh * 0.74, INKS[h.ink][1], S.paper > 2 ? 0.15 + a * 0.2 : 0.2 + a * 0.35);
    if (found) band(l, found.a, found.b, y - lh * 0.36, lh * 0.74, red, a * 0.3);
    if (a < 1) { c.globalAlpha = (1 - a) * Math.max(0.16, 0.5 - Math.max(0, d - S.rows / 2) * 0.05); c.drawImage(blurred(l), 0, y - lh, W, lh * 2); }
    if (a > 0) { c.globalAlpha = a; c.fillStyle = ink; pen(c, l.head ? bold : font); for (const w of l.w) c.fillText(words[w.id], w.x, y); }
    if (thread) band(l, thread.a, end, y + lh * 0.4, 3, red, 0.35 + a * 0.65);
  });
  c.globalAlpha = 1;
  requestAnimationFrame(draw);
}

// ---- moving ----
const perLine = () => (till - from) / Math.max(1, n - first), pace = () => 60 / S.speed * perLine();
function go(v) {
  to = rest(v); const w = clear()[0]; if (w && w.id !== place) { place = w.id; keep(); } if (found && !clear().some((x) => x.id >= found.a && x.id <= found.b)) found = null;
  refresh(); fill();
}
async function jump(id, end = null) { place = id; if (!run().some((b) => id >= b.at && id < b.end)) { toast("لحظة…"); if (!await fetchAt(id)) return; } place = id; layout(); found = end == null ? null : { a: id, b: end }; go(lineOf(id) + half()); }
function refresh() { const ids = clear().map((w) => w.id);
  if (ids.length) { const rest = N - 1 - ids.at(-1) + ids[0], pc = rest > 0 ? ids[0] / rest : 1; $("bar").firstChild.style.width = pc * 100 + "%"; $("where").textContent = `${Math.round(pc * 100)}%`; }
 $("mark").setAttribute("aria-pressed", marks.some((m) => ids.includes(m.at)));
  if (thread) { const n = quote(thread.a, threadEnd()).length; $("threadText").textContent = `اضغط مطولًا على آخر كلمة (${n} من ${MAX_QUOTE} حرف)`; } }
function setAuto(v) { auto = v; wait = pace() * 2; $("auto").setAttribute("aria-pressed", v); if (v) toast("المس الصفحة لتوقف الحركة"); }
function step(k) {
  const now = performance.now(), before = to; go(to + k * S.rows);
  if (k > 0 && to === before && till < N) toast("الصفحة التالية في الطريق…");
  if (k > 0 && to - before === S.rows) { // learn the reader's own pace from the last taps
    const w = S.rows * perLine() / ((now - tapAt) / 60000);
    if (tapAt && w > 50 && w < 400) { taps = [...taps, w].slice(-5); if (taps.length > 2) { S.speed = Math.min(320, Math.max(60, Math.round([...taps].sort((a, b) => a - b)[taps.length >> 1]))); $("speed").value = S.speed; write("look", S); } }
    tapAt = now;
  } else tapAt = 0;
}

// ---- the red thread: a quote that may run past the clear lines ----
const quote = (a, b) => words.slice(a, b + 1).join(" ");
function longest(a, b) { while (b > a && quote(a, b).length > MAX_QUOTE) b--; return b; }
function threadEnd() { const w = clear().at(-1); return w && w.id > thread.a ? longest(thread.a, w.id) : thread.a; }
function wordAt(x, y) {
  const i = Math.round(pos + (y - H * 0.44) / lh), l = lines[i]; if (!l || Math.abs(i - pos) > S.rows / 2) return null;
  return l.w.find((w) => x <= w.x + 6 && x >= w.x - w.m - 6)?.id ?? null;
}
function hold(x, y) {
  const id = wordAt(x, y); if (id == null) return;
  if (auto) setAuto(false);
  if (!thread) { thread = { a: id }; $("thread").hidden = false; $("tools").hidden = true; refresh(); return; }
  let a = Math.min(thread.a, id), b = Math.max(thread.a, id); const fits = longest(a, b);
  if (fits < b) toast(`الحد الأقصى ${MAX_QUOTE} حرف لحماية الكتاب، فتوقف الاقتباس عنده`);
  chosen = { a, b: fits }; endThread(); $("picked").textContent = quote(chosen.a, chosen.b); $("pick").showModal();
}
function endThread() { thread = null; $("thread").hidden = true; $("tools").hidden = false; }

cv.addEventListener("pointerdown", (e) => {
  if (grab) return; try { cv.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
  const r = cv.getBoundingClientRect(), g = grab = { id: e.pointerId, y: e.clientY, p: pos, far: 0, v: 0, ly: e.clientY, lt: e.timeStamp, top: r.top };
  g.timer = setTimeout(() => { if (grab === g && g.far <= 8) { g.held = true; hold(e.clientX - r.left, e.clientY - r.top); } }, 450);
});
cv.addEventListener("pointermove", (e) => {
  const g = grab; if (!g || g.held || e.pointerId !== g.id) return; g.far = Math.max(g.far, Math.abs(e.clientY - g.y));
  if (g.far > 8) { clearTimeout(g.timer); pos = Math.max(lo(), Math.min(hi(), g.p - (e.clientY - g.y) / lh)); g.v = 0.6 * g.v + 0.4 * (g.ly - e.clientY) / Math.max(1, e.timeStamp - g.lt); g.ly = e.clientY; g.lt = e.timeStamp; }
});
cv.addEventListener("pointerup", (e) => {
  const g = grab; if (!g || e.pointerId !== g.id) return; grab = null; clearTimeout(g.timer); if (g.held) return;
  if (g.far > 8) { go(pos + (e.timeStamp - g.lt < 80 ? g.v * 180 / lh : 0)); tapAt = 0; }
  else if (auto) setAuto(false); else step(e.clientY - g.top < H * 0.2 ? -1 : 1);
});
cv.addEventListener("pointercancel", () => { if (grab) clearTimeout(grab.timer); grab = null; go(pos); });
cv.addEventListener("contextmenu", (e) => e.preventDefault());
let wheel = 0; cv.addEventListener("wheel", (e) => { e.preventDefault(); wheel += e.deltaY; const n = Math.trunc(wheel / lh); if (n) { go(to + n); wheel -= n * lh; } }, { passive: false });
cv.addEventListener("keydown", (e) => { const k = { ArrowDown: 1, " ": 1, ArrowLeft: 1, ArrowUp: -1, ArrowRight: -1 }[e.key]; if (k) { e.preventDefault(); step(k); } });

// ---- quote card ----
let cardBlob = null;
async function drawCard() {
  const text = quote(chosen.a, chosen.b), [, bg, fg] = CARDS[S.card], k = document.createElement("canvas"); k.width = 1080; k.height = 1350;
  const x = k.getContext("2d"); x.fillStyle = bg; x.fillRect(0, 0, 1080, 1350); x.fillStyle = fg; x.direction = "rtl"; x.textAlign = "center"; x.textBaseline = "middle";
  let size = 78, rows; for (;; size -= 3) {
    x.font = `${size}px "${S.font}", "Geeza Pro", serif`;
    const wrap = (max) => { const out = [""]; for (const w of text.split(" ")) { const n = (out.at(-1) + " " + w).trim(); if (out.at(-1) && x.measureText(n).width > max) out.push(w); else out[out.length - 1] = n; } return out; };
    rows = wrap(840); // then narrow it while the row count holds, so no word is left alone at the end
    for (let m = 820; m > 420; m -= 20) { const t = wrap(m); if (t.length > rows.length || t.some((v) => x.measureText(v).width > m)) break; rows = t; }
    if (rows.length * size * 1.7 < 820 || size < 34) break;
  }
  const step = size * 1.7, top = 590 - (rows.length - 1) * step / 2; rows.forEach((r, i) => x.fillText(r, 540, top + i * step));
  x.globalAlpha = 0.4; x.fillRect(480, 1090, 120, 3); x.globalAlpha = 1;
  x.font = `700 46px "${S.font}", serif`; x.fillText(book.title, 540, 1150);
  x.font = '32px "IBM Plex Sans Arabic", sans-serif'; x.fillText(book.author, 540, 1210); x.globalAlpha = 0.75; x.fillText("store.ah-mar.app", 540, 1275);
  cardBlob = await new Promise((r) => k.toBlob(r, "image/png"));
  URL.revokeObjectURL($("cardImg").src); $("cardImg").src = URL.createObjectURL(cardBlob);
}
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
$("toCard").onclick = async () => {
  const n = read("cards", {}), used = n.day === today() ? n.used : 0, full = () => { $("pick").close(); toast(`وصلت إلى ${MAX_CARDS} اقتباسات اليوم. عد غدًا`); };
  if (book.live) { try { await ask("/quote", { ...chosen, card: true }); } catch (e) { if (e.error === "cards") return full(); $("pick").close(); return toast("تعذّر الاتصال. حاول مرة أخرى"); } }
  else if (used >= MAX_CARDS) return full(); else write("cards", { day: today(), used: used + 1 });
  await drawCard(); $("pick").close(); $("card").showModal();
};
$("share").onclick = async () => {
  const f = new File([cardBlob], "ahmar-quote.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* closed by the reader */ } return; }
  const a = document.createElement("a"); a.href = $("cardImg").src; a.download = f.name; a.click();
};

// ---- sheets ----
let toastTimer; function toast(t) { $("toast").textContent = t; $("toast").classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => $("toast").classList.remove("on"), 3500); }
const button = (text, on, click) => { const b = document.createElement("button"); b.textContent = text; if (on != null) b.setAttribute("aria-pressed", on); b.onclick = click; return b; };
const excerpt = (a, b = a + 8) => quote(a, Math.min(b, N - 1));
function paint() {
  const [, bg, ink, soft, red] = PAPERS[S.paper], st = document.documentElement.style;
  st.setProperty("--bg", bg); st.setProperty("--ink", ink); st.setProperty("--soft", soft); st.setProperty("--red", red); st.colorScheme = S.paper > 2 ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]').content = bg;
}
async function look(k, v) { S[k] = v; write("look", S); paint(); options(); if (k === "font") await loadFont(); layout(); }
function options() {
  const fill = (id, list, key) => $(id).replaceChildren(...list.map(([n, v]) => button(n, S[key] === v, () => look(key, v))));
  fill("fonts", FONTS, "font"); [...$("fonts").children].forEach((b, i) => { b.style.fontFamily = `"${FONTS[i][1]}"`; }); fill("gaps", GAPS, "gap"); fill("margins", MARGINS, "margin");
  $("papers").replaceChildren(...PAPERS.map(([n, bg, ink], i) => { const b = button(n, S.paper === i, () => look("paper", i)); b.className = "swatch"; b.style.background = bg; b.style.color = ink; return b; }));
  $("cardLooks").replaceChildren(...CARDS.map(([n, bg, fg], i) => { const b = button(n, S.card === i, () => { S.card = i; write("look", S); options(); drawCard(); }); b.className = "swatch"; b.style.background = bg; b.style.color = fg; return b; }));
  $("inks").replaceChildren(...INKS.map(([n, col], i) => { const b = button("تظليل " + n, null, () => { lights = lights.filter((h) => h.b < chosen.a || h.a > chosen.b); lights.push(light(i)); keep(); $("pick").close(); }); b.style.background = col; b.style.color = "#2a1013"; return b; }));
}
for (const k of ["size", "rows", "speed"]) { $(k).value = S[k]; $(k).oninput = (e) => look(k, +e.target.value); }
const light = (ink) => ({ ...chosen, ink, t: excerpt(chosen.a, Math.min(chosen.b, chosen.a + 12)) + (chosen.b > chosen.a + 12 ? "…" : "") });
const item = (id, title, small, colour, extra = [], end = null) => {
  const d = document.createElement("div"); d.className = "item"; if (colour) { const i = document.createElement("i"); i.style.background = colour; d.append(i); }
  const b = button(title, null, () => { b.closest("dialog").close(); jump(id, end); }); b.className = "go"; if (small) { const s = document.createElement("small"); s.textContent = small; b.append(s); } d.append(b, ...extra); return d;
};
const line = (t) => { const p = document.createElement("p"); p.textContent = t; return p; };
function list(tab) {
  document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tab === tab));
  const tools = (m, drop) => [button(m.note ? "تعديل" : "ملاحظة", null, () => note(m, () => list(tab))), button("حذف", null, () => { drop(); keep(); refresh(); list(tab); })];
  let out;
  if (tab === "chapters") out = book.chapters.map((h) => item(h.at, h.title));
  else if (tab === "marks") out = [...marks].sort((a, b) => a.at - b.at).map((m) => item(m.at, m.t || "علامة", m.note, null, tools(m, () => { marks = marks.filter((v) => v !== m); })));
  else out = [...lights].sort((a, b) => a.a - b.a).map((h) => item(h.a, h.t || "تظليل", h.note, INKS[h.ink][1], tools(h, () => { lights = lights.filter((v) => v !== h); })));
  if (!out.length) out = [line(tab === "chapters" ? "لا فصول هنا." : tab === "marks" ? "لا علامات بعد. اضغط «علامة» أثناء القراءة." : "لا تظليل بعد. اضغط مطولًا على كلمة لتبدأ.")];
  $("list").replaceChildren(...out);
}
function note(m, then) {
  $("noteOn").textContent = m.t || ""; $("noteText").value = m.note || ""; $("note").showModal();
  $("noteSave").onclick = () => { m.note = $("noteText").value.trim().slice(0, 1000); keep(); $("note").close(); toast("حُفظت الملاحظة"); then?.(); };
}
$("toNote").onclick = () => { let h = lights.find((v) => v.a === chosen.a && v.b === chosen.b); if (!h) { h = light(0); lights = lights.filter((v) => v.b < h.a || v.a > h.b); lights.push(h); keep(); } $("pick").close(); note(h); };
$("mark").onclick = () => { const ids = clear().map((w) => w.id), had = marks.length; marks = marks.filter((m) => !ids.includes(m.at)); if (marks.length === had && ids.length) { marks.push({ at: ids[0], t: excerpt(ids[0]) + "…" }); toast("حُفظت العلامة"); } keep(); refresh(); };
$("auto").onclick = () => { if (!auto && to >= hi()) go(lo()); setAuto(!auto); };
$("index").onclick = () => { list("chapters"); $("toc").showModal(); };
document.querySelectorAll("[data-tab]").forEach((b) => { b.onclick = () => list(b.dataset.tab); });

// ---- search: Arabic written the one plain way, as the app does ----
const fold = (t) => t.toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/[ىئ]/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و");
function sampleSearch(q) {
  const want = fold(q).split(/\s+/).filter(Boolean), hits = []; if (want.join("").length < 2) return hits;
  for (let i = 0; i + want.length <= N && hits.length < 30; i++) if (fold(words.slice(i, i + want.length).join(" ")).includes(want.join(" "))) { const e = i + want.length - 1; hits.push({ at: i, to: e, before: quote(Math.max(0, i - 4), i - 1), match: quote(i, e), after: quote(e + 1, Math.min(N - 1, e + 4)) }); i = e; }
  return hits;
}
$("search").onclick = () => { $("find").showModal(); $("q").focus(); };
$("findForm").onsubmit = async (e) => {
  e.preventDefault(); const q = $("q").value.trim(); if (q.length < 2) return $("hits").replaceChildren(line("اكتب حرفين على الأقل.")); $("q").blur();
  let hits; try { hits = book.live ? (await ask("/search?q=" + encodeURIComponent(q))).hits : sampleSearch(q); } catch (x) { return $("hits").replaceChildren(line(x.error === "slow_down" ? "بحثت كثيرًا في هذه الساعة. عد بعد قليل." : "تعذّر البحث. حاول مرة أخرى.")); }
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
  if (user) try { pool = (await api(path + "dedications/documents", { query: { queries: [q("equal", "mood", [mood]), q("equal", "active", [true]), q("limit", undefined, [500])] } })).documents.map((v) => [v.$id, v.text]); } catch { /* the bundled ones below */ }
  if (!pool.length) try { pool = (await (await fetch("/assets/dedications.json")).json())[mood].map((t) => [null, t]); } catch { choosing = false; return toast("تعذّر الاتصال. حاول مرة أخرى"); }
  const seen = read("dedi_seen", []), fresh = pool.filter((v) => !seen.includes(v[1].slice(0, 40))), list = fresh.length ? fresh : pool, [id, text] = list[Math.floor(Math.random() * list.length)];
  write("dedi_seen", [...seen, text.slice(0, 40)].slice(-600)); dedication = { mood, text, at: Date.now() }; keep(); choosing = false; dedicate();
  if (book.live) api(path + "dedication_moods/documents", { method: "POST", body: { documentId: "unique()", data: { user_id: user.$id, book_id: book.id, mood, dedication_id: id } } }).catch(() => {});
}
$("dediAgain").onclick = () => { $("looks").close(); dedicate(); };

$("look").onclick = () => $("looks").showModal();
$("threadOff").onclick = endThread;
$("how").onclick = () => { $("looks").close(); $("install").showModal(); };
document.querySelectorAll("dialog").forEach((d) => d.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) d.close(); else if (e.target === d && e.clientY < d.getBoundingClientRect().top) d.close(); }));

// ---- start ----
const loadFont = () => Promise.all([document.fonts.load(font0(400), "سلام"), document.fonts.load(font0(700), "سلام")]).catch(() => {});
const font0 = (w) => `${w} 23px "${S.font}"`;
let awake = null; const keepAwake = async () => { if (document.visibilityState !== "visible" || (awake && !awake.released)) return; try { awake = await navigator.wakeLock?.request("screen"); } catch { /* low power */ } };
document.addEventListener("visibilitychange", keepAwake); cv.addEventListener("pointerup", keepAwake);

// ---- what the account keeps: place, marks, notes, highlights, dedication ----
let sendTimer; const state = () => ({ t: savedAt, place, marks, lights, dedication });
function keep() { savedAt = Date.now(); write("book_" + KEY, state()); if (book.live) { clearTimeout(sendTimer); sendTimer = setTimeout(send, 2500); } }
function send() { clearTimeout(sendTimer); sendTimer = 0; return ask("/marks", state(), true).catch(() => { if (!sendTimer) sendTimer = setTimeout(send, 20000); }); }
function restore(theirs) {
  const mine = read("book_" + KEY, null), v = (theirs?.t || 0) >= (mine?.t || 0) ? theirs : mine;
  marks = v?.marks || []; lights = v?.lights || []; dedication = v?.dedication || null; place = Math.min(v?.place || 0, N - 1); savedAt = v?.t || 0;
}

// ---- the reading server ----
let pass = "", passAt = 0, renewing = null;
const device = () => { let d = read("device", ""); if (!/^web-[0-9a-f]{32}$/.test(d)) { d = "web-" + [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join(""); write("device", d); } return d; };
async function call(path, body, token, keepalive) {
  const res = await fetch(READ + path, { method: body ? "POST" : "GET", headers: { Authorization: "Bearer " + token, ...(body && { "Content-Type": "application/json" }) }, body: body && JSON.stringify(body), keepalive });
  const d = await res.json().catch(() => ({})); if (!res.ok) throw { error: d.error || "server", status: res.status, seconds: d.seconds }; return d;
}
const renew = () => renewing ??= (async () => {
  const { jwt } = READ.startsWith("https") ? await api("/account/jwts", { method: "POST", body: {} }) : { jwt: "dev-token-for-" + new URLSearchParams(location.search).get("dev") };
  const d = await call("/session", { device: device() }, jwt); pass = d.token; passAt = Date.now(); return d;
})().finally(() => { renewing = null; });
async function ask(path, body, quiet) {
  for (let i = 0; ; i++) try { return await call(path, body, pass, quiet && document.hidden); } catch (e) { if (e.status !== 401 || i) throw e; await renew(); }
}
async function fetchAt(id) {
  for (let i = 0; i < 6; i++) try { const { blocks: b } = await ask("/text?at=" + id); put(b); return true; } catch (e) {
    if (e.error === "busy") { closed(e); return false; }
    if (e.error === "slow_down" && e.seconds > 300) { toast("قرأت كثيرًا اليوم. عد بعد ساعة"); return false; }
    if (i) toast(e.error === "slow_down" ? "تمهّل قليلًا، الصفحة التالية قادمة" : "تعذّر الاتصال. أحاول مرة أخرى"); await new Promise((r) => setTimeout(r, Math.min(15, e.seconds || 1 + i * 2) * 1000));
  }
  return false;
}
let filling = false;
async function fill() { // keep a few pages ready on both sides of the reader
  if (!book?.live || filling) return; filling = true;
  try { for (let i = 0; i < 12; i++) {
    const s = run(), a = s[0].at, b = s.at(-1).end; let id = -1;
    if (b < N && b - place < 260) id = b; else if (a > 0 && place - a < 120) id = blocks.some((v) => v.end > a - 130 && v.end < a) ? Math.max(...blocks.filter((v) => v.end < a).map((v) => v.end)) : Math.max(0, a - 120);
    if (id < 0) break; if (!await fetchAt(id)) break; if (!book.live) return;
    const r = run(); if (r[0].at !== a || r.at(-1).end !== b) { forget(); layout(true); }
  } } finally { filling = false; }
}
function say(title, text, ...buttons) { $("sayTitle").textContent = title; $("sayText").textContent = text; $("sayDo").replaceChildren(...buttons.map(([n, f], i) => { const b = button(n, null, () => { $("say").close(); f?.(); }); if (!i) b.className = "main"; return b; })); if (!$("say").open) $("say").showModal(); }
function closed(e) {
  setAuto(false); const m = Math.ceil((e.seconds || 60) / 60);
  say("الكتاب مفتوح على جهاز آخر", `أغلقه هناك ثم أعد المحاولة، أو انتظر ${m === 1 ? "دقيقة" : m === 2 ? "دقيقتين" : m < 11 ? m + " دقائق" : m + " دقيقة"}.`, ["إعادة المحاولة", start], ["قراءة النص التجريبي", sample]);
}
const signIn = () => { location.href = "/account.html?next=/read.html"; };
function open(b) {
  $("tools").inert = false; book = b; N = b.total; KEY = b.live ? `${b.id}_${user.$id}` : b.id; words = []; blocks = []; lines = []; found = null; if (thread) endThread();
  $("title").textContent = `${b.title} (${b.author})`; $("guest").hidden = !!b.live || !!user; $("account").textContent = user ? user.email || user.name : "لم تسجّل الدخول"; $("signIn").hidden = !!user;
}
function sample() {
  const list = [], chapters = []; let at = 0; const add = (t, k) => { const w = t.split(/\s+/); list.push({ k, at, w }); at += w.length; };
  for (const [name, text] of SAMPLE.chapters) { chapters.push({ at, title: name }); add(name, "h1"); text.split("\n").forEach((p) => add(p, "p")); }
  open({ id: SAMPLE.id, title: SAMPLE.title, author: SAMPLE.by, total: at, chapters }); put(list); restore(null); layout();
}
async function start() {
  toast("لحظة…");
  try { user = READ.startsWith("https") ? await api("/account") : { $id: "dev", name: "قارئ", email: "dev@test" }; } catch (e) { user = null; sample(); if (e.code !== 401) toast("تعذّر الاتصال. هذا نص تجريبي"); return; }
  let d; try { d = await renew(); } catch (e) {
    sample(); if (e.error === "busy") return closed(e);
    if (e.error === "not_open") return say("هذا الحساب غير مفتوح للتجربة", `دخلت بالحساب ${user.email || user.name}. الكتاب مفتوح الآن لحساب واحد. اقرأ النص التجريبي، أو ادخل بحساب آخر.`, ["قراءة النص التجريبي"], ["تبديل الحساب", async () => { try { await api("/account/sessions/current", { method: "DELETE" }); } catch { /* already out */ } signIn(); }]);
    return say("تعذّر فتح الكتاب", "تحقق من الاتصال ثم أعد المحاولة.", ["إعادة المحاولة", start], ["قراءة النص التجريبي"]);
  }
  open({ ...d.book, live: true }); restore(d.saved); if (!await fetchAt(place)) { sample(); return; }
  layout(); go(to); await loadFont(); layout(); toast("المس لتكمل، واضغط مطولًا على كلمة لتبدأ اقتباسًا");
}
$("signIn").onclick = $("guest").onclick = signIn;
// The book is given back as soon as the page is left, and taken again on return.
function away() { if (!book?.live) return; if (sendTimer) send(); navigator.sendBeacon(READ + "/leave", pass); passAt = 0; }
const back = () => { if (book?.live && Date.now() - passAt > 7 * 60000) renew().catch((e) => { if (e.error === "busy") { sample(); closed(e); } else if (e.error === "not_open" || e.code === 401) { sample(); start(); } }); };
setInterval(() => { if (!document.hidden) back(); }, 60000);
document.addEventListener("visibilitychange", () => { if (document.hidden) { sound.pause(); away(); } else { if (playing) sound.play().catch(() => {}); back(); } });

paint(); options(); sounds(); $("tools").inert = true; loadFont().then(layout);
const ro = new ResizeObserver(() => layout()); ro.observe($("stage"));
requestAnimationFrame((t) => { last = t; draw(t); });
const phone = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const installed = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
const greet = () => { if (book.live && !dedication) { dedication = { asked: Date.now() }; keep(); dedicate(); } };
const opened = start();
if (phone && !installed && !read("seen_install", false)) { write("seen_install", true); $("install").showModal(); $("install").addEventListener("close", () => opened.then(greet), { once: true }); }
else opened.then(greet);
