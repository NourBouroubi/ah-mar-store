// The contest as a picture to broadcast: open /screen on a computer or phone
// and share that screen on Facebook or TikTok. It only watches: no account, no
// answers, and no sound but the fruits colliding (the presenter's voice comes
// with the broadcast itself).
// It draws the state every visitor of the contest page is sent.

import { CFG, esc } from "/assets/app.js?v=20261231k";
import { crowds, lamps, score, clashScore, fives, championSide } from "/assets/duel.js?v=20261225e";
import { Film } from "/assets/ads.js?v=20261230a";
import { Arena, fruit, loadSounds, playSound } from "/assets/arena.js?v=20261225e";

const BASE = CFG.endpoint.replace(/\/v1$/, "/quiz");
const nf = new Intl.NumberFormat("ar-DZ");
const KEYS = ["أ", "ب", "ج", "د"], REACT = ["👏", "🍓", "🥦", "🍉"];
const $ = (id) => document.getElementById(id);
const still = matchMedia("(prefers-reduced-motion: reduce)");
const SEED = "M0-10C3.2-3.5 3.2 5.8 0 10C-3.2 5.8-3.2-3.5 0-10Z";
const seed = (cls = "") => `<svg class="seed ${cls}" viewBox="-4 -11 8 22" aria-hidden="true"><path d="${SEED}"/></svg>`;
const studio = $("studio");

let ws = null, state = null, next = null, retry = 0, offset = 0, bestRtt = Infinity, drawn = "", scene = "", statKey = "";
const serverNow = () => Date.now() + offset;

studio.innerHTML = `<div class="s-net" id="net" role="status" hidden>انقطع الاتصال، نعيد المحاولة…</div>
  <div class="w-top"><div id="face"></div><div class="w-host"><b id="name" dir="auto">مسابقة أحمر</b><small id="line"></small></div><p class="w-note" id="note" dir="auto" hidden></p></div>
  <div class="s-seeds" id="seeds" role="img"></div>
  <div class="w-main" id="main"></div>
  <div class="w-stats" id="stats"></div>
  <ol class="w-talk" id="talk" aria-hidden="true"></ol>
  <div class="w-rind"><svg class="s-curve" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="c" d="M0 0Q50 156 100 0V100H0Z"/><path class="g" d="M0 22Q50 178 100 22V101H0Z"/></svg><p id="invite"></p></div>
  <div class="s-floats" id="floats" aria-hidden="true"></div>`;

const face = () => {
  const src = state?.image || "/assets/logo-192.png";
  const seeds = Array.from({ length: 11 }, (_, i) => `<g transform="rotate(${(i * 360) / 11}) translate(0 -43)"><path d="${SEED}"/></g>`).join("");
  return `<div class="s-face"><svg viewBox="-50 -50 100 100" aria-hidden="true">${seeds}</svg><img src="${esc(src)}" alt="" onerror="this.onerror=null;this.src='/assets/logo-192.png'"></div>`;
};

// On a public broadcast a player is a first name and one letter.
const short = (n) => {
  const [first, ...rest] = String(n).trim().split(/\s+/);
  if (/^(عبد|أبو|ابو|أم|ام|بن|آل|abd|ben|abou)$/i.test(first) && rest.length) return short2(`${first} ${rest[0]}`, rest.slice(1));
  return short2(first, rest);
};
const short2 = (first, rest) => (rest.length ? `${first} ${[...rest[rest.length - 1].replace(/^ال(?=..)/, "")][0]}.` : first);

/* ---- connection ---- */

function connect() {
  const s = ws = new WebSocket(BASE.replace(/^http/, "ws") + "/ws");
  let beat = null, pings = null;
  s.onopen = () => {
    s.send(JSON.stringify({ t: "hello", token: "", x: "screen" }));
    bestRtt = Infinity;
    const ping = () => s.readyState === 1 && s.send(JSON.stringify({ t: "ping", at: Date.now() }));
    let n = 0;
    pings = setInterval(() => { ping(); if (++n >= 5) clearInterval(pings); }, 350);
    beat = setInterval(ping, 20000);
  };
  s.onmessage = (e) => { if (s === ws) hear(JSON.parse(e.data)); };
  s.onclose = () => {
    clearInterval(beat); clearInterval(pings);
    if (s !== ws) return;
    if (state) $("net").hidden = false;
    setTimeout(connect, Math.min(5000, 400 * 2 ** retry++));
  };
}

function hear(m) {
  switch (m.t) {
    case "pong": {
      const rtt = Date.now() - m.at;
      if (rtt <= bestRtt + 20) { bestRtt = Math.min(bestRtt, rtt); offset = m.now + rtt / 2 - Date.now(); }
      break;
    }
    case "state":
      retry = 0;
      $("net").hidden = true;
      if (bestRtt === Infinity) offset = m.now - Date.now();
      state = m;
      if (m.teams && audio) loadSounds(audio);
      if (!m.chat) clearTalk();
      film.follow(m.ad);
      draw();
      break;
    case "count":
      if (state) { state.online = m.online; state.answered = m.answered; stats(); }
      break;
    case "vote":
      if (state) { state.vote = m.vote; draw(); }
      break;
    case "sides":
      if (state) { state.sides = m.sides; if (stage() === "lobby") draw(); }
      break;
    case "duel":
      if (state?.duel) { shoves(state.duel, m.duel); state.duel = m.duel; draw(); }
      break;
    case "chat":
      hearTalk(m);
      if (m.re) floats(m.re);
      break;
    case "note": // the presenter's own words, a sponsor for instance
      if ($("note").textContent === m.x) break;
      $("note").hidden = !m.x;
      $("note").textContent = m.x;
      $("note").style.setProperty("--fs", m.x.length <= 34 ? 1.45 : m.x.length <= 80 ? 1.2 : 1);
      break;
    case "idle":
      retry = 0;
      $("net").hidden = true;
      // The last standings stay up until the next contest starts.
      if (state?.phase !== "finished") state = null;
      clearTalk();
      film.follow(null);
      draw();
      break;
  }
}

/* ---- the film, and what the room says ---- */

const film = new Film({ base: `${BASE}/ads`, now: serverNow, label: "إشهار" });
studio.append(film.box);

// Comments come one by one, so that who watches the broadcast can read them;
// what the presenter deletes leaves at once, shown or waiting.
let waiting = [], talkTimer = null;
const KEEP = 6;
function clearTalk() { waiting = []; $("talk").replaceChildren(); studio.classList.remove("talking"); }
function hearTalk(m) {
  if (m.all) clearTalk();
  const gone = new Set(m.del || []);
  if (gone.size) {
    waiting = waiting.filter((c) => !gone.has(c.i));
    for (const li of [...$("talk").children]) if (gone.has(Number(li.dataset.i))) li.remove();
  }
  waiting.push(...m.add.filter((c) => !$("talk").querySelector(`[data-i="${c.i}"]`)));
  if (m.all) while (waiting.length > KEEP) waiting.shift();
  // A room that writes faster than anyone reads: the newest matter.
  if (waiting.length > 12) waiting = waiting.slice(-12);
  if (!talkTimer) nextTalk();
}
function nextTalk() {
  talkTimer = null;
  const c = waiting.shift();
  if (!c) { studio.classList.toggle("talking", $("talk").childElementCount > 0); return; }
  const li = document.createElement("li");
  li.dataset.i = c.i;
  if (c.h) li.className = "h";
  li.innerHTML = `<b dir="auto">${esc(c.h ? c.n || "المقدّم" : short(c.n))}</b> <span dir="auto">${esc(c.x)}</span>`;
  studio.classList.add("talking");
  const box = $("talk"), h = box.scrollHeight;
  box.append(li);
  while (box.childElementCount > KEEP) box.firstChild.remove();
  if (!still.matches && h) li.animate([{ transform: "translateY(60%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2, .8, .2, 1)" });
  talkTimer = setTimeout(nextTalk, waiting.length > 6 ? 350 : waiting.length > 2 ? 700 : 1100);
}

/* ---- what is on the screen ---- */

function stage() {
  if (!state) return "idle";
  if (state.phase !== "open") return state.phase;
  const now = serverNow();
  return now < state.q.openAt ? "ready" : now < state.q.closeAt ? "open" : "locked";
}

function roll(el, to) {
  const from = Number(el.dataset.v ?? to);
  el.dataset.v = to;
  if (from === to || still.matches) { el.textContent = nf.format(to); return; }
  const t0 = performance.now(), step = (t) => {
    if (Number(el.dataset.v) !== to || !el.isConnected) return;
    const k = Math.min(1, Math.max(0, (t - t0) / 700));
    el.textContent = nf.format(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const sum = (l) => (l || []).reduce((a, b) => a + b, 0);
const pct = (n, of) => (of ? Math.round((n / of) * 100) : 0);
const outside = () => (state.through ? Math.max(0, state.players - state.through - (state.back || 0)) : 0);
const size = (s) => (s.length <= 40 ? 2 : s.length <= 70 ? 1.7 : s.length <= 110 ? 1.45 : 1.2);

// The numbers beside the question: [id, label, value, out of].
function numbers(st) {
  const q = state.q, room = [["players", "المتسابقون", state.players], ["online", "الحضور الآن", state.online]];
  if (st === "lobby" || state.duel) return []; // a duel has its own numbers
  if (st === "open" || st === "locked" || st === "ready") return [["answered", "أجابوا", st === "ready" ? 0 : state.answered, state.able || state.players], ...room];
  if (st === "reveal" && !q.void) return [["right", "أصابوا", q.counts?.[q.correct] || 0, sum(q.counts)], ...room];
  return room;
}

function stats() {
  const st = stage(), box = $("stats"), list = state ? numbers(st) : [];
  const key = list.map((x) => x[0]).join() + (state?.game || "") + (state?.q?.i ?? "");
  if (key !== statKey) {
    statKey = key;
    box.innerHTML = list.map(([id, label, , of]) => `<div class="${of == null ? "" : "lead"}" data-s="${id}">${of == null ? "" : "<i></i>"}<b><span class="n" style="display:inline;font:inherit"></span>${of == null ? "" : ` <small>من <span class="of" style="display:inline;font:inherit"></span></small>`}</b><span>${label}</span></div>`).join("");
  }
  for (const [id, , n, of] of list) {
    const el = box.querySelector(`[data-s="${id}"]`);
    roll(el.querySelector(".n"), n);
    if (of != null) {
      el.querySelector(".of").textContent = nf.format(of);
      el.querySelector("i").style.setProperty("--w", of ? Math.min(1, n / of) : 0);
    }
  }
  if (st === "lobby" && $("count")) { roll($("count"), state.players); roll($("here"), state.online); }
}

function draw() {
  const st = stage(), q = state?.q, asking = ["ready", "open", "locked"].includes(st);
  const duel = st === "finished" ? null : state?.duel;
  studio.dataset.st = st;
  studio.classList.toggle("dark", Boolean(duel));
  $("name").textContent = state?.host || "مسابقة أحمر";
  $("line").textContent = !state ? "" : st === "lobby" || st === "finished" ? state.title : duel ? NAMES[duel.kind] : st === "board" ? "الترتيب" : `السؤال ${nf.format(q.n)} من ${nf.format(state.total)}`;
  const big = st === "idle" || st === "lobby", f = $("face"), fk = big ? "" : state.image || "logo";
  if (f.dataset.k !== fk) { f.dataset.k = fk; f.innerHTML = big ? "" : face(); }
  const canEnter = st === "idle" || (st === "lobby" && (!state.entryAt || state.entryAt > serverNow()));
  const invite = `${canEnter ? "شارك معنا من تطبيق أحمر أو من" : "المسابقة القادمة في تطبيق أحمر وفي"}<b dir="ltr">store.ah-mar.app/quiz</b>`;
  if ($("invite").dataset.k !== invite) { $("invite").dataset.k = invite; $("invite").innerHTML = invite; }
  const sk = state ? `${state.total}/${state.played}/${asking && !q.duel}/${st === "lobby"}` : "";
  if ($("seeds").dataset.k !== sk) {
    $("seeds").dataset.k = sk;
    $("seeds").hidden = big;
    $("seeds").innerHTML = state ? Array.from({ length: state.total }, (_, i) => seed(i + 1 > state.played ? "" : asking && !q.duel && i + 1 === state.played ? "now" : "done")).join("") : "";
  }
  stats();

  const told = st === "reveal" && !q.duel && state.cuts > 0 && (state.played === state.cuts || state.played === state.returns);
  const key = JSON.stringify([st, state?.game, q?.i, q?.correct, q?.void, q?.counts, told && [state.through, state.back, state.players], st === "lobby" ? [state.vote, state.topic, state.title, state.sides] : 0, st === "ready" ? 0 : state?.duel, st === "idle" ? next : 0, ["board", "finished"].includes(st) ? state.board : 0]);
  if (key === drawn) return clock();
  drawn = key;
  const main = $("main"), now = asking && st !== "ready" ? `ask${q.i}` : st + (q?.i ?? "");
  if (now === scene && asking && $("w-lamps")) $("w-lamps").innerHTML = lamps(state.duel, SIDES);
  if (now === scene && st === "open") return clock();
  if (now === scene && st === "locked") { main.querySelector(".w-opts").classList.add("shut"); return clock(); }
  if (now !== scene) { main.classList.remove("in"); void main.offsetWidth; main.classList.add("in"); }
  const fresh = now !== scene, opening = duel && st === "board" && !duel.n;
  scene = now;
  if (fresh && (opening || (st === "reveal" && q.duel))) clashAt = performance.now();
  if (fresh && opening) setTimeout(() => { drawn = ""; draw(); }, CLASH);
  main.style.setProperty("--wait", `${st === "reveal" && q.duel && !still.matches ? Math.max(0, 700 - (performance.now() - clashAt)) : 0}ms`);
  main.innerHTML = { idle, lobby, ready, open: ask, locked: ask, reveal, board: duel ? versus : board, finished: board }[st](q, told, st);
  if (st === "lobby") stats();
  if (duel) seat(fresh && (opening ? "enter" : { ready: "start", open: "rest", locked: "rest", reveal: "final" }[st]), duel.winner);
  clock();
}

function idle() {
  const when = next && new Date(next.startsAt).toLocaleString("ar-DZ", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return `<div class="w-mid">${face()}<h1>${next ? esc(next.title) : "مسابقة أحمر"}</h1><p>${when || "نبدأ بعد قليل"}</p></div>`;
}

function lobby() {
  const v = state.vote, total = sum(v?.counts);
  const votes = v?.open ? `<ul class="w-opts told w-votes">${v.topics.map((x, i) => `<li><i style="--w:${total ? v.counts[i] / total : 0}"></i><span dir="auto">${esc(x)}</span><em>${nf.format(v.counts[i])}</em></li>`).join("")}</ul>` : "";
  return `<div class="w-mid">${votes ? "" : face()}<h1 dir="auto">${votes ? "ما موضوع المسابقة؟" : esc(state.title)}</h1>
    <b class="w-count" id="count" data-v="${state.players}">${nf.format(state.players)}</b><p>دخلوا المسابقة</p><p class="w-here">الحضور الآن: <span id="here"></span></p>${state.teams ? crowds(state.sides, SIDES, nf) : ""}${votes}<div class="w-entry" id="entry" hidden></div></div>`;
}

// The two fruits, on one canvas that outlives the screens around it.
let audio = null, clashAt = 0;
try { audio = new AudioContext(); } catch {}
const arena = new Arena({ still: still.matches, sound: (n, v) => playSound(audio, n, v) });
const CLASH = 3900;
function seat(move, winner) {
  const s = $("a-slot");
  if (!s) return;
  s.append(arena.canvas);
  if (move === "rest") arena.rest(); else if (move) arena.play(move, winner); else arena.run();
}
function shoves(before, now) {
  const n = (d, k) => d[k].filter((f) => f.done).length;
  if ($("a-slot")) for (const k of ["m", "w"]) if (n(now, k) > n(before, k)) arena.bump(k, n(now, "m") - n(now, "w"));
}

const SIDES = { m: "الرجال", w: "النساء" };
const NAMES = { rescue: "مواجهة الإنقاذ", final: "المواجهة النهائية" };
const SAID = { rescue: { m: "الرجال أنقذوا جماعتهم", w: "النساء أنقذن جماعتهن", both: "تعادل، ويعود الجميع" }, final: { m: "فاز الرجال بالسهرة", w: "فازت النساء بالسهرة", both: "تعادل الفريقان" } };
const WHY = { rescue: "الفريق الأكثر صواباً يعيد من خرج من جماعته.", final: "الفريق الأكثر صواباً يفوز بالسهرة، وأفضل لاعبيه هو البطل." };
const outcome = (d) => (d.winner ? SAID[d.kind][d.winner] : d.kind === "rescue" && d.of > 1 && d.n === 1 ? "تعادل! سؤال ثانٍ يحسمها." : "");
const after = (d) => (d.byTime ? "تعادلا في الصواب، ففاز الأسرع." : d.saved ? `${d.winner === "w" ? "عُدن" : "عادوا"} إلى المسابقة: ${nf.format(d.saved)}` : "");
const champion = (d) => (d.champion ? `<div class="champ ${championSide(d)}">${fruit(championSide(d))}<div><span>${championSide(d) === "w" ? "بطلة السهرة" : "بطل السهرة"}</span><strong dir="auto">${esc(short(d.champion))}</strong></div></div>` : "");

function versus() {
  if (!state.duel.n && !still.matches && performance.now() - clashAt < CLASH - 20) return `<div class="w-mid s-duel"><h1>${NAMES[state.duel.kind]}</h1><div class="a-slot big" id="a-slot"></div></div>`;
  const d = state.duel, said = outcome(d), s = state.sides, note = d.winner ? after(d) : said ? "" : WHY[d.kind];
  const foot = d.kind === "rescue" && !d.winner ? { m: `المقصيون: ${nf.format(s.mOut)}`, w: `المقصيات: ${nf.format(s.wOut)}` } : null;
  return `<div class="w-mid s-duel"><h1>${said || NAMES[d.kind]}</h1>${note ? `<p>${note}</p>` : ""}${champion(d)}${fives(d, SIDES, nf, { person: short, foot })}</div>`;
}

const duelReady = (d) => `<div class="s-ready duel"><p>${d.kind === "final" ? NAMES.final : d.n > 1 ? "سؤال الإنقاذ الثاني" : "سؤال الإنقاذ"}</p><div class="a-slot big" id="a-slot"></div><p>${d.kind === "final" ? `السؤال ${nf.format(d.n)} من ${nf.format(d.of)}` : WHY.rescue}</p></div>`;
const told = (d, clash) => `<div class="d-told">${(clash ? clashScore : score)(d, SIDES, nf)}<div class="d-say">${outcome(d) ? `<strong>${outcome(d)}</strong>` : ""}${after(d) ? `<p>${after(d)}</p>` : ""}${champion(d)}</div></div>`;

const ready = (q) => q.duel && state.duel ? duelReady(state.duel) : `<div class="s-ready"><p>${q.return ? "سؤال العودة" : q.last ? "السؤال الأخير" : "السؤال"}</p><b>${nf.format(q.n)}</b><p>${nf.format(q.points)} نقطة</p></div>`;

const ask = (q, _, st) => `<div class="q-top"><h2 dir="auto" style="--fs:${size(q.text)}">${esc(q.text)}</h2><div class="q-ribbon" id="clock" role="timer"><i></i><span></span></div></div>${q.duel && state.duel ? `<div class="a-slot" id="a-slot"></div><div id="w-lamps">${lamps(state.duel, SIDES)}</div>` : ""}
  <ol class="w-opts${st === "locked" ? " shut" : ""}">${q.options.map((o, i) => `<li><b>${KEYS[i]}</b><span dir="auto">${esc(o)}</span></li>`).join("")}</ol>`;

function reveal(q, decided) {
  const total = sum(q.counts);
  const tally = q.duel && state.duel ? told(state.duel, true) : decided ? `<div class="tally">${[["inside", "المتأهلون", state.through], ["returned", "العائدون", state.back], ["outside", "المقصيون", outside()]].filter(([k, , n]) => n || k !== "returned").map(([k, l, n]) => `<div class="${k}"><b>${nf.format(n || 0)}</b><span>${l}</span></div>`).join("")}</div>` : "";
  return `${tally}${q.duel ? `<div class="d-say">` : ""}<div class="q-top"><h2 dir="auto" style="--fs:${Math.min(1.45, size(q.text))}">${esc(q.text)}</h2></div>
    <ol class="w-opts told">${q.options.map((o, i) => {
      const n = q.counts?.[i] || 0, right = !q.void && i === q.correct;
      if (q.duel && state.duel?.winner && !right) return ""; // the result is the news here
      return `<li class="${right ? "right" : ""}"><i style="--w:${total ? n / total : 0}"></i><b>${right ? "✓" : KEYS[i]}</b><span dir="auto">${esc(o)}</span><em dir="ltr">${pct(n, total)}%</em></li>`;
    }).join("")}</ol>${q.void ? `<p class="w-why">أُلغي هذا السؤال ولا يُحتسب لأحد.</p>` : q.explain ? `<p class="w-why" dir="auto">${esc(q.explain)}</p>` : ""}${q.duel ? "</div>" : ""}`;
}

function board(_, __, st) {
  const list = (state.board || []).filter((r) => r.score > 0), lead = list[0]?.score || 1;
  const over = st === "finished" && state.duel?.winner;
  return `${over ? told(state.duel) : `<h1 class="b-title">${st === "finished" ? "مبروك للفائزين" : "الترتيب"}</h1>`}<ol class="s-board">${(over ? list.slice(0, 4) : list).map((r, i) => `<li class="${r.rank === 1 ? "first" : ""}"><i style="--w:${r.score / lead};--d:${(list.length - i) * 90}ms"></i><b>${nf.format(r.rank)}</b>${r.side ? `<u class="${r.side}"></u>` : ""}<span dir="auto">${esc(short(r.name))}</span><em>${nf.format(r.score)}</em></li>`).join("")}</ol>`;
}

function clock() {
  const e = $("entry");
  if (e) {
    e.hidden = !state?.entryAt;
    const left = Math.max(0, (state?.entryAt || 0) - serverNow()), s = Math.ceil(left / 1000);
    const html = left ? `تُغلق المشاركة بعد<b dir="ltr">${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}</b>` : "أُغلقت المشاركة، نبدأ الآن";
    e.classList.toggle("hot", left <= 10000);
    if (e.dataset.k !== html) { e.dataset.k = html; e.innerHTML = html; }
  }
  const el = $("clock");
  if (!el || !state?.q) return;
  const { openAt, closeAt } = state.q, left = state.phase === "open" ? Math.max(0, closeAt - Math.max(serverNow(), openAt)) : 0;
  const s = Math.ceil(left / 1000), span = el.querySelector("span");
  el.style.setProperty("--left", (left / Math.max(1, closeAt - openAt)).toFixed(4));
  el.classList.toggle("hot", left <= 5000);
  if (span.textContent !== String(s)) {
    span.textContent = s;
    if (left <= 5000 && s > 0 && !still.matches) span.animate([{ transform: "scale(1.3)" }, { transform: "none" }], 240);
  }
}
setInterval(() => { if (state?.phase === "open" || state?.phase === "lobby") draw(); }, 100);

function floats(counts) {
  const box = $("floats");
  if (still.matches) return;
  counts.forEach((n, i) => {
    for (let k = 0; k < Math.min(n, 5) && box.childElementCount < 16; k++) {
      const s = document.createElement("span"), h = innerHeight * 0.7, dx = Math.random() * 40 - 20;
      s.textContent = REACT[i];
      s.style.left = `${4 + Math.random() * 86}%`;
      box.append(s);
      s.animate([{ transform: "translate(0, 0)", opacity: 0 }, { opacity: 1, offset: 0.08 }, { transform: `translate(${dx}px, ${-h * 0.7}px)`, opacity: 1, offset: 0.7 }, { transform: `translate(${-dx}px, ${-h}px)`, opacity: 0 }],
        { duration: 2000 + Math.random() * 900, delay: Math.random() * 450, fill: "backwards" }).onfinish = () => s.remove();
    }
  });
}

/* ---- the screen stays lit; a tap fills it ---- */

const wake = () => navigator.wakeLock?.request("screen").catch(() => {});
document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
studio.addEventListener("click", () => { wake(); audio?.resume(); if (!document.fullscreenElement) studio.requestFullscreen?.().catch(() => {}); });

async function upcoming() {
  try { next = (await (await fetch(BASE + "/now")).json()).next; if (!state) draw(); } catch {}
}
setInterval(() => { if (!state) upcoming(); }, 30000);

wake();
draw();
upcoming();
connect();
