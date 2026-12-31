// Ahmar web reader. A few lines are in sharp focus; everything else on the
// page is blurred decoy words, so a screenshot holds only those few lines.
//
// For now it opens a sample story that ships with this file. A paid book must
// NEVER be put here, nor the key that opens one: this file is public. Real
// books need a server that checks the buyer and hands out lines a few at a time.
const BOOK = { id: "sample", title: "المصباح", by: "نص تجريبي", chapters: [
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
let marks = read("marks_" + BOOK.id, []), lights = read("lights_" + BOOK.id, []);
$("title").textContent = `${BOOK.title} (${BOOK.by})`;

// Every word has a number, so places, marks and quotes survive a new font or size.
const words = [], blocks = [];
for (const [name, text] of BOOK.chapters) {
  const add = (t, head) => blocks.push({ head, ids: t.split(/\s+/).map((w) => words.push(w) - 1) });
  add(name, true); text.split("\n").forEach((p) => add(p, false));
}

let W = 0, H = 0, D = 1, M = 24, lh = 44, font = "", bold = "", lines = [], pos = 0, to = 0, last = 0;
let auto = false, wait = 0, grab = null, taps = [], tapAt = 0, thread = null, chosen = null, place = read("pos_" + BOOK.id, 0);
const lo = () => (S.rows - 1) / 2, hi = () => Math.max(lo(), lines.length - 1 - lo());
const rest = (v) => Math.max(lo(), Math.min(hi(), Math.round(v - lo()) + lo()));
const pen = (x, f) => { x.font = f; x.direction = "rtl"; x.textAlign = "right"; x.textBaseline = "middle"; };
const measure = (t) => c.measureText(t).width;
const lineOf = (id) => Math.max(0, lines.findIndex((l) => l.w.length && l.w.at(-1).id >= id));
const clear = () => { const a = Math.round(to - lo()); return lines.slice(a, a + S.rows).flatMap((l) => l.w); };

// Safari reports a font as loaded a moment before the canvas measures with it,
// so the widths themselves are watched and the page is laid out again on a change.
let probed = "", probeAt = 0;
const probe = () => [font, bold].map((f) => { pen(c, f); return measure("المصباح الصندوق").toFixed(2); }).join();
function layout() {
  const b = $("stage").getBoundingClientRect(); if (!b.width || !b.height) return;
  D = Math.min(devicePixelRatio || 1, 3); W = b.width; H = b.height; cv.width = W * D; cv.height = H * D; c.setTransform(D, 0, 0, D, 0, 0);
  font = `${S.size}px "${S.font}", "Geeza Pro", serif`; bold = `700 ${S.size * 1.25}px "${S.font}", "Geeza Pro", serif`;
  M = Math.max(S.margin, (W - 620) / 2); lh = S.size * S.gap; lines = [];
  const full = W - 2 * M;
  for (const { head, ids } of blocks) {
    if (head && lines.length) lines.push({ w: [] });
    pen(c, head ? bold : font);
    const sp = measure(" "); let row = [], x = head ? 0 : S.size * 1.2, ind = x;
    const push = (end) => {
      const sum = row.reduce((a, w) => a + w.m, 0), gap = !end && row.length > 1 ? (full - ind - sum) / (row.length - 1) : sp;
      let q = W - M - ind; if (head) q = W / 2 + (sum + sp * (row.length - 1)) / 2;
      for (const w of row) { w.x = q; q -= w.m + gap; }
      lines.push({ head, w: row }); row = []; ind = x = 0;
    };
    for (const id of ids) { const m = measure(words[id]); if (row.length && x + sp + m > full) push(false); x += (row.length ? sp : 0) + m; row.push({ id, m }); }
    push(true);
    if (head) lines.push({ w: [] });
  }
  // Each decoy borrows the place and width of a real word, so a line seems to come into focus.
  let seed = 11;
  for (const l of lines) { pen(c, l.head ? bold : font); const fw = FAKE.map((t) => [t, measure(t)]);
    l.d = l.w.map(({ x, m }) => { const near = [...fw].sort((a, b) => Math.abs(a[1] - m) - Math.abs(b[1] - m)).slice(0, 5); seed = seed * 16807 % 2147483647; const f = near[seed % 5]; return [f[0], x, m / f[1]]; }); }
  pos = to = rest(lineOf(place) + lo()); probed = probe();
  if (grab) { grab.p = pos; grab.y = grab.ly; } // a resize must not undo a swipe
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
  if (auto && !grab) { wait -= dt; if (wait <= 0) { if (to >= hi()) setAuto(false); else { go(to + 1); wait = pace(); } } }
  if (!grab) pos = calm || Math.abs(to - pos) < 0.002 ? to : pos + (to - pos) * (1 - Math.exp(-dt * 7));
  const [, paper, ink, , red] = PAPERS[S.paper], mid = H * 0.44, end = thread && threadEnd();
  c.globalAlpha = 1; c.fillStyle = paper; c.fillRect(0, 0, W, H);
  lines.forEach((l, i) => {
    const d = Math.abs(i - pos), y = mid + (i - pos) * lh; if (y < -lh || y > H + lh || !l.w.length) return;
    const a = Math.max(0, Math.min(1, (S.rows / 2 + 0.25 - d) / 0.5));
    for (const h of lights) band(l, h.a, h.b, y - lh * 0.36, lh * 0.74, INKS[h.ink][1], S.paper > 2 ? 0.15 + a * 0.2 : 0.2 + a * 0.35);
    if (a < 1) { c.globalAlpha = (1 - a) * Math.max(0.16, 0.5 - Math.max(0, d - S.rows / 2) * 0.05); c.drawImage(blurred(l), 0, y - lh, W, lh * 2); }
    if (a > 0) { c.globalAlpha = a; c.fillStyle = ink; pen(c, l.head ? bold : font); for (const w of l.w) c.fillText(words[w.id], w.x, y); }
    if (thread) band(l, thread.a, end, y + lh * 0.4, 3, red, 0.35 + a * 0.65);
  });
  c.globalAlpha = 1; const pc = hi() > lo() ? Math.max(0, Math.min(1, (pos - lo()) / (hi() - lo()))) : 1;
  $("bar").firstChild.style.width = pc * 100 + "%"; $("where").textContent = `${Math.round(pc * 100)}%`;
  requestAnimationFrame(draw);
}

// ---- moving ----
const perLine = () => words.length / lines.length, pace = () => 60 / S.speed * perLine();
function go(v) { to = rest(v); const w = clear()[0]; if (w) { place = w.id; write("pos_" + BOOK.id, place); } refresh(); }
function refresh() { const ids = clear().map((w) => w.id); $("mark").setAttribute("aria-pressed", marks.some((m) => ids.includes(m.at)));
  if (thread) { const n = quote(thread.a, threadEnd()).length; $("threadText").textContent = `اضغط مطولًا على آخر كلمة (${n} من ${MAX_QUOTE} حرف)`; } }
function setAuto(v) { auto = v; wait = pace() * 2; $("auto").setAttribute("aria-pressed", v); if (v) toast("المس الصفحة لتوقف الحركة"); }
function step(k) {
  const now = performance.now(), before = to; go(to + k * S.rows);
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
  x.font = `700 46px "${S.font}", serif`; x.fillText(BOOK.title, 540, 1150);
  x.font = '32px "IBM Plex Sans Arabic", sans-serif'; x.fillText(BOOK.by, 540, 1210); x.globalAlpha = 0.75; x.fillText("store.ah-mar.app", 540, 1275);
  cardBlob = await new Promise((r) => k.toBlob(r, "image/png"));
  URL.revokeObjectURL($("cardImg").src); $("cardImg").src = URL.createObjectURL(cardBlob);
}
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
$("toCard").onclick = async () => {
  const n = read("cards", {}), used = n.day === today() ? n.used : 0;
  if (used >= MAX_CARDS) { $("pick").close(); return toast(`وصلت إلى ${MAX_CARDS} اقتباسات اليوم. عد غدًا`); }
  await drawCard(); write("cards", { day: today(), used: used + 1 }); $("pick").close(); $("card").showModal();
};
$("share").onclick = async () => {
  const f = new File([cardBlob], "ahmar-quote.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* closed by the reader */ } return; }
  const a = document.createElement("a"); a.href = $("cardImg").src; a.download = f.name; a.click();
};

// ---- sheets ----
let toastTimer; function toast(t) { $("toast").textContent = t; $("toast").classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => $("toast").classList.remove("on"), 3500); }
const button = (text, on, click) => { const b = document.createElement("button"); b.textContent = text; if (on != null) b.setAttribute("aria-pressed", on); b.onclick = click; return b; };
const excerpt = (a, b = a + 8) => quote(a, Math.min(b, words.length - 1));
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
  $("inks").replaceChildren(...INKS.map(([n, col], i) => { const b = button("تظليل " + n, null, () => { lights = lights.filter((h) => h.b < chosen.a || h.a > chosen.b); lights.push({ ...chosen, ink: i }); write("lights_" + BOOK.id, lights); $("pick").close(); }); b.style.background = col; b.style.color = "#2a1013"; return b; }));
}
for (const k of ["size", "rows", "speed"]) { $(k).value = S[k]; $(k).oninput = (e) => look(k, +e.target.value); }
function list(tab) {
  document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tab === tab));
  const jump = (id) => { $("toc").close(); go(lineOf(id) + lo()); };
  const row = (id, title, small, colour, extra = []) => {
    const d = document.createElement("div"); d.className = "item"; if (colour) { const i = document.createElement("i"); i.style.background = colour; d.append(i); }
    const b = button(title, null, () => jump(id)); b.className = "go"; if (small) { const s = document.createElement("small"); s.textContent = small; b.append(s); } d.append(b, ...extra); return d;
  };
  let out;
  if (tab === "chapters") out = blocks.filter((b) => b.head).map((b) => row(b.ids[0], quote(b.ids[0], b.ids.at(-1))));
  else if (tab === "marks") out = [...marks].sort((a, b) => a.at - b.at).map((m) => row(m.at, excerpt(m.at) + "…", m.note, null, [button("حذف", null, () => { marks = marks.filter((v) => v !== m); saveMarks(); list(tab); })]));
  else out = [...lights].sort((a, b) => a.a - b.a).map((h) => row(h.a, excerpt(h.a, Math.min(h.b, h.a + 12)) + (h.b > h.a + 12 ? "…" : ""), "", INKS[h.ink][1], [button("حذف", null, () => { lights = lights.filter((v) => v !== h); write("lights_" + BOOK.id, lights); list(tab); })]));
  if (!out.length) { const p = document.createElement("p"); p.textContent = tab === "marks" ? "لا علامات بعد. اضغط «علامة» أثناء القراءة." : "لا تظليل بعد. اضغط مطولًا على كلمة لتبدأ."; out = [p]; }
  $("list").replaceChildren(...out);
}
const saveMarks = () => { write("marks_" + BOOK.id, marks); refresh(); };
$("mark").onclick = () => { const ids = clear().map((w) => w.id), had = marks.length; marks = marks.filter((m) => !ids.includes(m.at)); if (marks.length === had && ids.length) { marks.push({ at: ids[0] }); toast("حُفظت العلامة"); } saveMarks(); };
$("auto").onclick = () => { if (!auto && to >= hi()) go(lo()); setAuto(!auto); };
$("index").onclick = () => { list("chapters"); $("toc").showModal(); };
document.querySelectorAll("[data-tab]").forEach((b) => { b.onclick = () => list(b.dataset.tab); });
$("look").onclick = () => $("looks").showModal();
$("threadOff").onclick = endThread;
$("how").onclick = () => { $("looks").close(); $("install").showModal(); };
document.querySelectorAll("dialog").forEach((d) => d.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) d.close(); else if (e.target === d && e.clientY < d.getBoundingClientRect().top) d.close(); }));

// ---- start ----
const loadFont = () => Promise.all([document.fonts.load(font0(400), "سلام"), document.fonts.load(font0(700), "سلام")]).catch(() => {});
const font0 = (w) => `${w} 23px "${S.font}"`;
let awake = null; const keepAwake = async () => { if (document.visibilityState !== "visible" || (awake && !awake.released)) return; try { awake = await navigator.wakeLock?.request("screen"); } catch { /* low power */ } };
document.addEventListener("visibilitychange", keepAwake); cv.addEventListener("pointerup", keepAwake);
paint(); options(); layout(); loadFont().then(layout);
const ro = new ResizeObserver(layout); ro.observe($("stage"));
requestAnimationFrame((t) => { last = t; draw(t); });
const phone = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const installed = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
if (phone && !installed && !read("seen_install", false)) { write("seen_install", true); $("install").showModal(); }
else toast("المس لتكمل، واضغط مطولًا على كلمة لتبدأ اقتباسًا");
