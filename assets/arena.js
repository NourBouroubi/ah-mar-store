// The watermelon against the strawberry: men and women, as two boxers in a ring.
// Only their gloves ever meet: the two never touch each other, and have no faces. Everything is drawn from the time since a movement began,
// so it looks the same however fast the device is. The same drawing lives in the
// app (lib/app/quiz/quiz_arena.dart); change both together.

const C = { page: "#fff3dc", flesh: "#c92d12", deep: "#9e2009", rind: "#1f7a3f", rindDeep: "#14572c", seed: "#211814", berry: "#e23a20", cut: "#ff8f73", pip: "#ffd9a0", ground: "#110b09", rope: "#5b473b", mat: "#2e231d" };
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const E = { out: (x) => 1 - (1 - x) ** 3, in: (x) => x ** 3, io: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2), up: (x) => 1 - (1 - x) ** 2, line: (x) => x };
// Keyframes: [time, value, how it is reached].
const track = (k, t) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t < k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * E[k[i][2] || "io"]((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
  return k[k.length - 1][1];
};
const chance = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---- the movements: gap between the two in radii, squash, height, and how far
   the gloves reach out ---- */

const APART = 1.5; // where each stands, in radii from the middle

const MOVES = {
  // From outside the picture, a run-up, the clash, and one more.
  enter: { gap: [[0, 7], [0.55, 1.5, "out"], [0.95, 2.3], [1.13, 0, "in"], [1.2, 0], [1.52, 1.15, "up"], [1.8, 0, "in"], [1.84, 0], [2.02, 0.3, "up"], [2.2, 0, "in"]],
    wide: [[0, 1], [0.6, 1], [0.93, 0.9], [1.1, 1.2, "in"], [1.14, 0.75, "line"], [1.2, 0.75], [1.36, 1.1, "out"], [1.54, 1], [1.78, 1.08], [1.82, 0.82, "line"], [1.98, 1.03], [2.18, 1], [2.22, 0.94, "line"], [2.4, 1]],
    lift: [[1.2, 0], [1.36, 0.34, "up"], [1.52, 0.28], [1.78, 0, "in"]],
    punch: [[0.6, 0], [0.98, -0.4], [1.13, 0.09, "in"], [1.2, 0.09], [1.45, -0.3], [1.65, -0.3], [1.8, 0.09, "in"], [1.86, 0.09], [2.05, 0], [2.2, 0.09, "in"], [2.4, 0]], hits: [[1.13, 1, "clash"], [1.8, 0.45, "bump"], [2.2, 0.18]], ends: 2.5 },
  // The result: a long run-up and one collision.
  final: { gap: [[0, 0], [0.42, 2.4], [0.6, 0, "in"], [0.7, 0], [1.05, 1, "up"], [1.35, 0, "in"], [1.5, 0.16, "up"], [1.65, 0, "in"]],
    wide: [[0, 0.96], [0.4, 0.88], [0.57, 1.22, "in"], [0.61, 0.72, "line"], [0.7, 0.72], [0.86, 1.1, "out"], [1.05, 1], [1.33, 1.05], [1.37, 0.86, "line"], [1.55, 1]],
    lift: [[0.7, 0], [0.86, 0.3, "up"], [1.05, 0.24], [1.33, 0, "in"]],
    punch: [[0, 0], [0.42, -0.42], [0.6, 0.09, "in"], [0.7, 0.09], [1.05, -0.2], [1.35, 0.09, "in"], [1.55, 0]], win: [[0, 0], [0.42, -0.5], [0.6, 0.55, "in"], [0.72, 0.6], [0.95, 0]], hits: [[0.6, 1.2, "clash"], [1.35, 0.35, "bump"]], ends: 1.8 },
};
MOVES.start = Object.fromEntries(Object.entries(MOVES.enter).map(([k, v]) => [k, k === "ends" ? v - 0.6 : v.map((x) => [x[0] - 0.6, ...x.slice(1)])]));

// The opening: two panels rush in, VS lands between them, and only then the fight.
const LATE = 1.35;
MOVES.enter = Object.fromEntries(Object.entries(MOVES.enter).map(([k, v]) => [k, k === "ends" ? v + LATE : v.map((x) => [x[0] + LATE, ...x.slice(1)])]));
MOVES.enter.gap.splice(0, 2, [0.1, 7], [0.65, 1.5, "out"], [0.6 + LATE, 1.5]);
MOVES.enter.punch.unshift([1, 0], [1.12, -0.25], [1.22, 0.3, "in"], [1.4, 0], [1.5, -0.2], [1.6, 0.3, "in"], [1.76, 0]);
MOVES.enter.cues = [[0.3, 0.5, "bump", 0.7], [0.78, 1, "clash", 0.9]];
const COMING = 0.65;

/* ---- the two fruits, drawn around the origin with radius 1 ---- */

function melon(g) {
  g.save();
  g.beginPath(); g.ellipse(0, 0, 1.06, 0.96, 0, 0, TAU); g.fillStyle = C.rind; g.fill(); g.clip();
  g.strokeStyle = C.rindDeep; g.lineJoin = "round"; g.lineCap = "round";
  for (const k of [-0.84, -0.44, 0, 0.44, 0.84]) {
    g.lineWidth = 0.17 - Math.abs(k) * 0.07;
    g.beginPath();
    for (let i = 0; i <= 14; i++) {
      const y = -1 + i / 7, x = k * 1.12 * Math.sqrt(Math.max(0, 1 - (y * 0.93) ** 2)) + (i % 2 ? 0.055 : -0.055);
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }
  shade(g);
  g.restore();
  g.strokeStyle = C.rindDeep; g.lineWidth = 0.1; g.lineCap = "round";
  g.beginPath(); g.moveTo(0, -0.93); g.bezierCurveTo(0.02, -1.12, 0.2, -1.1, 0.19, -1.24); g.stroke();
}

const berryBody = (g) => { g.beginPath(); g.moveTo(0, -0.84); g.bezierCurveTo(0.62, -0.94, 1.1, -0.66, 1.02, -0.12); g.bezierCurveTo(0.94, 0.42, 0.42, 0.98, 0, 1); g.bezierCurveTo(-0.42, 0.98, -0.94, 0.42, -1.02, -0.12); g.bezierCurveTo(-1.1, -0.66, -0.62, -0.94, 0, -0.84); g.closePath(); };
function berry(g) {
  g.save();
  berryBody(g); g.fillStyle = C.berry; g.fill(); g.clip();
  shade(g);
  g.fillStyle = C.pip;
  for (const [y, xs] of [[-0.3, [-0.72, -0.26, 0.26, 0.72]], [0.04, [-0.5, 0, 0.5]], [0.36, [-0.27, 0.27]], [0.36, [-0.72, 0.72]], [0.68, [0]]])
    for (const x of xs) { g.save(); g.translate(x, y); g.rotate(-x * 0.35); g.beginPath(); g.moveTo(0, -0.085); g.bezierCurveTo(0.06, -0.02, 0.055, 0.07, 0, 0.075); g.bezierCurveTo(-0.055, 0.07, -0.06, -0.02, 0, -0.085); g.fill(); g.restore(); }
  g.restore();
  g.strokeStyle = C.rindDeep; g.lineWidth = 0.12; g.lineCap = "round"; g.beginPath(); g.moveTo(0, -0.88); g.quadraticCurveTo(0.02, -1.1, 0.14, -1.24); g.stroke();
  g.fillStyle = C.rind; g.beginPath(); g.moveTo(0, -1.02);
  for (const [cx, cy, x, y] of [[0.5, -1.16, 0.94, -0.86], [0.66, -0.74, 0.5, -0.78], [0.5, -0.6, 0.42, -0.42], [0.2, -0.62, 0.14, -0.74], [0.06, -0.56, 0, -0.36], [-0.06, -0.56, -0.14, -0.74], [-0.2, -0.62, -0.42, -0.42], [-0.5, -0.6, -0.5, -0.78], [-0.66, -0.74, -0.94, -0.86], [-0.5, -1.16, 0, -1.02]]) g.quadraticCurveTo(cx, cy, x, y);
  g.fill();
}

// A boxing glove, its knuckles to the right, about 0.45 around the origin.
function glove(g, k, far = false) {
  const [c, dark] = k === "m" ? (far ? [C.deep, "#6d1405"] : [C.flesh, C.deep]) : far ? [C.rindDeep, "#0c3b1d"] : [C.rind, C.rindDeep];
  g.fillStyle = C.page; g.beginPath(); g.roundRect(-0.56, -0.21, 0.3, 0.46, 0.07); g.fill();
  g.fillStyle = dark; g.fillRect(-0.47, -0.21, 0.07, 0.46);
  g.fillStyle = c; g.beginPath(); g.moveTo(-0.32, -0.25); g.bezierCurveTo(-0.22, -0.5, 0.24, -0.52, 0.4, -0.27); g.bezierCurveTo(0.53, -0.05, 0.5, 0.25, 0.3, 0.35); g.bezierCurveTo(0.1, 0.43, -0.2, 0.41, -0.32, 0.29); g.closePath(); g.fill();
  g.strokeStyle = dark; g.lineWidth = 0.05; g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); g.moveTo(0.33, -0.12); g.quadraticCurveTo(0.4, 0.06, 0.29, 0.2); g.stroke(); // the fold of the fingers
  g.fillStyle = c; g.beginPath(); g.moveTo(-0.3, -0.3); g.bezierCurveTo(-0.16, -0.56, 0.16, -0.6, 0.24, -0.38); g.bezierCurveTo(0.29, -0.2, 0.06, -0.12, -0.1, -0.1); g.fill(); // the thumb
  g.beginPath(); g.moveTo(0.24, -0.4); g.bezierCurveTo(0.29, -0.2, 0.06, -0.12, -0.12, -0.08); g.stroke();
  g.fillStyle = "rgba(255,243,220,.5)"; g.beginPath(); g.ellipse(0, -0.42, 0.11, 0.04, -0.1, 0, TAU); g.fill();
}

// The ring behind them; it trembles with every blow.
function ring(g, cx, floor, R, w, shake) {
  const half = Math.min(w / 2 - R * 0.12, R * 3.75), top = floor - R * 1.95;
  g.fillStyle = C.mat; g.beginPath(); g.moveTo(cx - half, floor - R * 0.16); g.lineTo(cx + half, floor - R * 0.16); g.lineTo(cx + half + R * 0.5, floor + R * 0.3); g.lineTo(cx - half - R * 0.5, floor + R * 0.3); g.fill();
  g.strokeStyle = C.rope; g.lineWidth = R * 0.055; g.lineCap = "round";
  for (const [i, y] of [0.22, 0.75, 1.28].entries()) { g.beginPath(); g.moveTo(cx - half, top + y * R); g.quadraticCurveTo(cx, top + (y + 0.06 + shake * 0.16 * (i - 1.6)) * R, cx + half, top + y * R); g.stroke(); }
  for (const x of [cx - half, cx + half]) { g.fillStyle = C.rope; g.beginPath(); g.roundRect(x - R * 0.09, top, R * 0.18, floor - R * 0.1 - top, R * 0.06); g.fill(); }
}

// VS, as two solid letters about one high.
const LETTERS = [
  [[-0.98, -0.5], [-0.68, -0.5], [-0.5, 0.1], [-0.32, -0.5], [-0.02, -0.5], [-0.36, 0.5], [-0.64, 0.5]],
  [[0.86, -0.5], [0.3, -0.5], [0.1, -0.32], [0.1, -0.06], [0.28, 0.12], [0.58, 0.12], [0.58, 0.24], [0.08, 0.24], [0.08, 0.5], [0.64, 0.5], [0.84, 0.32], [0.84, 0.04], [0.66, -0.13], [0.36, -0.13], [0.36, -0.24], [0.86, -0.24]],
];
function versus(g, x, y, size, turn, colors, alpha) {
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(turn); g.scale(size, size); g.transform(1, 0, -0.16, 1, 0, 0); g.lineJoin = "round";
  const each = (fn) => LETTERS.forEach((p, i) => { g.beginPath(); p.forEach(([a, b]) => g.lineTo(a + (i ? 0.09 : -0.09), b)); g.closePath(); fn(i); });
  g.save(); g.translate(0.05, 0.08); g.strokeStyle = g.fillStyle = C.ground; g.lineWidth = 0.24; each(() => { g.stroke(); g.fill(); }); g.restore();
  g.strokeStyle = C.page; g.lineWidth = 0.22; each(() => g.stroke());
  each((i) => { g.fillStyle = colors[i]; g.fill(); });
  g.restore();
}

// The two panels of the opening, with a bolt of light where they meet.
function panels(g, cx, h, R, w, t, flip) {
  const come = E.out(clamp(t / 0.3)), go = E.in(clamp((t - 1.72) / 0.26)), off = (1 - come + go) * (w / 2 + R);
  if (off >= w / 2 + R) return;
  const edge = [0, 0.3, 0.36, 0.66, 0.72, 1].map((v, i) => [[0.42, 0.02, 0.3, -0.26, 0.02, -0.42][i] * R, v * h]);
  for (const [dir, base, line] of [[1, ...(flip ? [C.deep, C.flesh] : [C.rindDeep, C.rind])], [-1, ...(flip ? [C.rindDeep, C.rind] : [C.deep, C.flesh])]]) {
    g.save(); g.translate(cx + dir * off, 0);
    g.beginPath(); for (const [x, y] of edge) g.lineTo(x, y); g.lineTo(dir * (w / 2 + R), h); g.lineTo(dir * (w / 2 + R), 0); g.closePath();
    g.fillStyle = base; g.fill(); g.clip();
    g.fillStyle = line; // speed, rushing towards the middle
    for (let i = 0; i < 9; i++) { const len = R * (0.9 + chance(i + 20) * 1.6), span = w / 2 + R + len, x = w / 2 + R - ((chance(i + 30) * span + t * R * (7 + chance(i) * 6)) % span), y = h * (0.05 + 0.9 * ((i + chance(i + 40) * 0.6) / 9)), k = R * 0.045; g.beginPath(); g.moveTo(dir * x, y); g.lineTo(dir * (x + len), y - k); g.lineTo(dir * (x + len), y + k); g.fill(); }
    g.restore();
  }
  if (come >= 1 && off < R) { const k = R * (0.07 + 0.25 * Math.exp(-(t - 0.3) * 9)); g.fillStyle = C.page; g.globalAlpha = 1 - go; g.beginPath(); for (const [x, y] of edge) g.lineTo(cx + x - k, y); for (const [x, y] of [...edge].reverse()) g.lineTo(cx + x + k, y); g.fill(); g.globalAlpha = 1; }
}

// One light from above for both: a dark crescent below, a gloss at the top.
function shade(g) {
  g.fillStyle = "rgba(33,24,20,.2)"; g.beginPath(); g.rect(-2, -2, 4, 4); g.ellipse(-0.14, -0.2, 1.08, 1.02, 0, 0, TAU, true); g.fill("evenodd");
  g.fillStyle = "rgba(255,243,220,.42)"; g.beginPath(); g.ellipse(-0.42, -0.6, 0.27, 0.11, -0.55, 0, TAU); g.fill();
}

/* What is left of the one that burst. */
function wedgePiece(g, r) {
  for (const [k, c] of [[1, C.rind], [0.87, C.page], [0.79, C.flesh]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, -r * 0.45); g.arc(0, -r * 0.45, r * k, Math.PI / 2 - 0.6, Math.PI / 2 + 0.6); g.closePath(); g.fill(); }
  g.fillStyle = C.seed; for (const [x, y] of [[-0.14, 0.02], [0.15, 0.04], [0, 0.17]]) { g.beginPath(); g.ellipse(x * r, y * r, r * 0.035, r * 0.065, x, 0, TAU); g.fill(); }
}
function berryPiece(g, r, whole) {
  const q = r * 0.62; g.save(); g.scale(q, q);
  berryBody(g); g.fillStyle = C.berry; g.fill();
  g.save(); g.scale(0.8, 0.8); berryBody(g); g.fillStyle = C.cut; g.fill(); g.restore();
  g.save(); g.scale(0.42, 0.5); berryBody(g); g.fillStyle = C.page; g.fill(); g.restore();
  if (whole) { g.fillStyle = C.rind; g.beginPath(); g.moveTo(0, -1.1); g.lineTo(0.7, -0.95); g.lineTo(0.3, -0.62); g.lineTo(0, -0.8); g.lineTo(-0.3, -0.62); g.lineTo(-0.7, -0.95); g.fill(); }
  g.restore();
}

/* ---- one arena: a canvas that keeps its state while screens change ---- */

export class Arena {
  constructor({ flip = false, sound = () => {}, still = false } = {}) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "arena";
    this.canvas.setAttribute("aria-hidden", "true");
    Object.assign(this, { flip, sound, still, move: null, at: 0, winner: "", lean: 0, leanTo: 0, shove: null, heard: 0, frame: 0, resting: 0 });
  }

  // kind: enter, start or final. For final, who won: m, w, or empty when nobody did.
  play(kind, winner = "") {
    this.shove = null;
    if (this.still) { this.move = null; this.winner = winner; this.run(); return; }
    Object.assign(this, { move: MOVES[kind], burst: kind === "final" ? winner : "", winner: "", at: performance.now(), heard: 0, leanTo: 0 });
    this.run();
  }

  // Standing pressed against each other again, nothing decided.
  rest() { Object.assign(this, { move: null, burst: "", winner: "", shove: null, lean: 0, leanTo: 0 }); this.run(); }

  // Somebody of this side has answered.
  bump(side, lean) {
    this.leanTo = clamp(lean, -5, 5) * 0.07;
    if (!this.still && !this.move && (!this.shove || performance.now() - this.shove.at > 260)) { this.shove = { side, at: performance.now(), rear: (this.blows = (this.blows || 0) + 1) % 2 === 0 }; this.sound("bump", 0.5); }
    this.run();
  }

  run() {
    cancelAnimationFrame(this.frame);
    const step = () => { if (!this.canvas.isConnected) return; this.draw(); if (!this.still) this.frame = requestAnimationFrame(step); };
    this.frame = requestAnimationFrame(step);
  }

  draw() {
    const c = this.canvas, w = c.clientWidth, h = c.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (!w || h < 40) return;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const g = c.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const now = performance.now(), R = Math.min(h * 0.29, w * 0.14), floor = h * 0.5 + R * 1.06, cx = w / 2;
    let t = this.move ? (now - this.at) / 1000 : Infinity;
    const m = this.move, reach = 2 * ((cx + R * 1.8) / R - APART), room = Math.max(0.8, 2 * (cx / R - APART - 1.1)); // far enough to be out of the picture
    const coming = m === MOVES.enter && t < COMING;
    let gap = 0, wide = 0.97 + Math.sin(now / 420) * 0.012, lift = 0, dash = 0;
    if (m) {
      gap = track(m.gap, t); wide = track(m.wide, t); lift = track(m.lift, t);
      if (coming) gap = Math.min(1.5, room) + (gap - 1.5) * (reach / 5.5);
      gap = Math.min(gap, coming ? 99 : room);
      dash = clamp((track(m.wide, t) - 1.04) / 0.16) * (gap > 0.05 && t < m.hits[0][0] ? 1 : 0);
      [...(m.cues || []), ...m.hits].forEach(([at, , snd, loud], i) => { if (t >= at && this.heard <= i) { this.heard = i + 1; if (snd && t - at < 0.25) this.sound(snd === "clash" && this.burst && this.burst !== "both" ? "burst" : snd, loud ?? (snd === "clash" ? 1 : 0.6)); } });
    }
    const hit = m?.hits[0][0] ?? 0, broke = m && this.burst && this.burst !== "both" && t >= hit, since = t - hit;
    this.lean += (this.leanTo - this.lean) * 0.08;
    let shake = 0;
    if (m) for (const [at, force] of [...(m.cues || []), ...m.hits]) if (t >= at) shake += force * Math.exp(-(t - at) * 9) * Math.sin((t - at) * 72);
    const lone = this.winner && this.still ? this.winner : broke ? this.burst : "";
    if (this.shove && now - this.shove.at > 380) this.shove = null;
    const push = this.shove ? (now - this.shove.at) / 1000 : 0;
    g.save();
    g.translate(shake * R * 0.13, Math.abs(shake) * R * 0.05);

    ring(g, cx, floor, R, w, shake);
    if (m === MOVES.enter) panels(g, cx, h, R, w, t, this.flip);
    const sway = m && t < m.ends ? 0 : Math.sin(now / 700) * 0.04;
    const side = (k) => { // where one of them stands: its middle, its turn and its shape
      const dir = (k === "m") !== this.flip ? 1 : -1; // men on the side the text starts from
      let x = dir * (APART + gap / 2) + (this.lean * (this.flip ? 1 : -1)) + sway, sx = wide, y = -lift, turn = dir * -0.1 * dash + sway * 0.8, up = 0;
      if (coming) y -= Math.abs(Math.sin((t / COMING) * TAU)) * 0.35; // comes in on its toes
      let out = m ? track(this.burst === k && m.win ? m.win : m.punch, t) : 0;
      if (this.shove?.side === k) { // draws back, then hits the other's guard
        out = track([[0, 0], [0.12, -0.32, "out"], [0.22, 0.3, "in"], [0.27, 0.3], [0.38, 0]], push);
        x += dir * track([[0, 0], [0.12, 0.18, "out"], [0.22, -0.12, "in"], [0.38, 0]], push);
      } else if (this.shove) {
        const give = track([[0, 0], [0.21, 0], [0.27, 1, "out"], [0.38, 0]], push);
        x += dir * give * 0.22; out = -0.2 * give; sx *= 1 - give * 0.1; turn += dir * give * 0.08;
      }
      if (lone === k) { // the winner takes the middle, with two hops
        const go = this.still ? 1 : E.io(clamp((since - 0.12) / 0.55)), hop = (a, len, high) => { const p = (since - a) / len; return p > 0 && p < 1 ? high * 4 * p * (1 - p) : 0; };
        x = x * (1 - go) + dir * 0 * go; y = this.still ? 0 : -(hop(0.12, 0.55, 0.62) + hop(0.72, 0.4, 0.3)); turn = dir * (1 - go) * 0.2;
        up = this.still ? 1 : E.io(clamp((since - 0.42) / 0.4)); // both gloves in the air
        sx = this.still ? 1 : since < 0.1 ? 0.7 : 1 - 0.12 * (Math.exp(-(((since - 0.69) / 0.05) ** 2)) + 0.6 * Math.exp(-(((since - 1.14) / 0.05) ** 2))) * -1;
      }
      const bx = cx + x * R, by = floor - R * (1 + (1 / sx - 1) * 0.55) + y * R, bob = this.still ? 0 : Math.sin(now / 260 + (k === "m" ? 0 : 2)) * 0.035, mix = (a, b) => a + (b - a) * up;
      // One hand forward, the other behind it and higher; every second blow is that one's.
      const rear = this.shove?.side === k && this.shove.rear ? out : 0, lead = rear ? 0 : out;
      const gloves = [[1.04 + rear * 0.75 + lead * 0.2, -0.33 - bob + Math.max(0, rear) * 1.5, -1.3, 0.3 * (1 - clamp(rear * 4))], [0.95 + lead, 0.2 + bob, 1.3, 0.1 * (1 - clamp(lead * 4))]].map(([fx, fy, rx, tilt]) => ({ x: bx - dir * mix(fx, rx) * R, y: by + mix(fy, -0.8 + bob) * R, turn: mix(-tilt, -Math.PI / 2 + Math.sign(rx) * 0.4) }));
      return { k, x: bx, y: by, turn, sx, sy: 1 / sx, dir, high: -y, gloves };
    };

    if (lone) this.halo(g, cx, floor - R, R, this.still ? 1 : clamp((since - 0.5) / 0.45), now);
    const both = [["m", melon], ["w", berry]].filter(([k]) => !lone || lone === k).map(([k, f]) => [side(k), f]);
    for (const [p] of both) { g.fillStyle = C.ground; g.beginPath(); g.ellipse(p.x, floor + R * 0.03, R * 0.86 * p.sx * (1 - clamp(p.high) * 0.4), R * 0.1, 0, 0, TAU); g.fill(); }
    if (broke) this.pieces(g, cx, floor, R, since, this.burst === "m" ? "w" : "m", w);
    const hand = (p, n, k) => { const q = p.gloves[n]; g.save(); g.translate(q.x, q.y); g.scale(-p.dir * R, R); g.rotate(q.turn); glove(g, k, !n && !lone); g.restore(); };
    for (const [p] of both) hand(p, 0, p.k);
    for (const [p, fruit] of both) {
      if (dash > 0.05) this.trail(g, p, R, dash);
      g.save(); g.translate(p.x, p.y); g.scale(p.sx, p.sy); g.rotate(p.turn); g.scale(R, R); fruit(g); g.restore();
    }
    for (const [p] of both) hand(p, 1, p.k);
    const met = broke ? cx + ((this.burst === "m") !== this.flip ? -1 : 1) * R * 0.5 : cx;
    if (m) m.hits.forEach(([at, force], i) => { if (t >= at && t - at < 1.2 && !(broke && i)) this.spray(g, met, floor - R * 0.85, R, t - at, force * (broke && !i ? 1.6 : 1), i, floor); });
    if (this.shove && push > 0.22) this.spray(g, cx + (this.lean * (this.flip ? 1 : -1) + ((this.shove.side === "m") !== this.flip ? -0.36 : 0.36)) * R, floor - R * 0.85, R, push - 0.22, 0.31, 9, floor);
    if (!lone || since < 0.18) { // VS: lands large between them, then watches from above
      const up = m === MOVES.enter ? E.io(clamp((t - 1.72) / 0.3)) : 1, land = m === MOVES.enter ? E.in(clamp((t - 0.62) / 0.16)) : 1, beat = 1 + Math.abs(shake) * 0.25 + (push > 0.22 ? 0.22 * (1 - (push - 0.22) / 0.16) : 0) + Math.sin(now / 210) * 0.025;
      if (land > 0) versus(g, cx, floor - R * (1.15 + 1.2 * up), R * (1.25 - 0.71 * up) * (1 + 2.4 * (1 - land)) * beat * (lone ? 1 - since / 0.18 : 1), -0.08 + shake * 0.05, this.flip ? [C.rind, C.flesh] : [C.flesh, C.rind], land);
    }
    g.restore();
    if (m && t > m.ends + 1.6 && !this.burst) this.move = null;
  }

  // Speed, as strokes left behind.
  trail(g, p, R, k) {
    g.fillStyle = C.page;
    for (const [y, len, thick] of [[-0.55, 1.1, 0.05], [-0.05, 1.7, 0.075], [0.45, 1.2, 0.05]]) {
      const x0 = p.x + p.dir * R * 1.12, x1 = x0 + p.dir * R * len * k;
      g.globalAlpha = 0.75 * k; g.beginPath(); g.moveTo(x0, p.y + (y - thick) * R); g.lineTo(x1, p.y + y * R); g.lineTo(x0, p.y + (y + thick) * R); g.fill();
    }
    g.globalAlpha = 1;
  }

  // The moment of contact: a star of light, then juice and seeds.
  spray(g, x, y, R, t, force, salt, floor) {
    const flash = clamp(t / 0.17);
    if (flash < 1 && force > 0.3) {
      g.save(); g.translate(x, y); g.globalAlpha = 1 - flash ** 3; g.fillStyle = C.page; g.beginPath();
      for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, r = R * Math.min(1, force) * E.out(flash) * (i % 2 ? 0.55 : 1.35 + chance(i + salt) * 0.7) * (0.45 + 0.55 * Math.abs(Math.sin(a))); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.fill(); g.restore();
    }
    const n = Math.round(36 * Math.min(1.4, force));
    for (let i = 0; i < n; i++) {
      const s = i + salt * 100, a = -Math.PI / 2 + (chance(s) - 0.5) * 2.7, v = R * (2.6 + chance(s + 0.3) * 5) * (0.45 + force * 0.55), life = 0.5 + chance(s + 0.6) * 0.6;
      if (t > life) continue;
      const px = x + Math.cos(a) * v * t, py = y + Math.sin(a) * v * t + R * 8.5 * t * t, k = 1 - t / life, r = R * (0.035 + chance(s + 0.9) * 0.075) * (0.4 + 0.6 * k);
      if (py > floor) continue;
      g.fillStyle = (force > 1.5 ? [C.pip, C.flesh, C.page, C.berry] : [C.pip, C.page])[i % (force > 1.5 ? 4 : 2)]; // juice only when one bursts
      const vx = Math.cos(a) * v, vy = Math.sin(a) * v + R * 17 * t;
      g.save(); g.translate(px, py); g.rotate(Math.atan2(vy, vx)); g.beginPath(); g.ellipse(0, 0, r * (i % 4 === 2 ? 1.5 : 1.35), r * (i % 4 === 2 ? 0.6 : 0.85), 0, 0, TAU); g.fill(); g.restore();
    }
  }

  // The loser in pieces: they fly, bounce once and stay where they fall.
  pieces(g, cx, floor, R, t, kind, w) {
    const room = Math.min(w / 2 - R * 1.3, R * 2.5), n = w / 2 - R * 1.3 < R * 3 ? 5 : 7, // inside the ring
       G = R * 11;
    for (let i = 0; i < n; i++) {
      const dir = (kind === "m") !== this.flip ? 1 : -1, size = R * (kind === "m" ? 0.72 + chance(i) * 0.25 : i < 2 ? 0.8 : 0.42 + chance(i) * 0.16);
      const ground = floor - size * 0.32, y0 = floor - R * (0.7 + chance(i + 3) * 0.7), vy = -R * (2 + chance(i + 5) * 2.4);
      const land = (-vy + Math.sqrt(vy * vy + 2 * G * (ground - y0))) / G, up = (vy + G * land) * -0.34, again = (-2 * up) / G;
      // Each has its own place to come down, most on the side it stood on.
      const from = cx + dir * R * (0.5 + chance(i + 11)), to = cx + (i % 3 === 2 ? -dir : dir) * (R * 1.35 + room * (0.08 + 0.95 * ((i * 3) % n) / n)), vx = (to - from) / (land + again * 0.4);
      let x, y, turn;
      const spin = (chance(i + 7) - 0.5) * 14;
      if (t < land) { x = vx * t; y = y0 + vy * t + (G * t * t) / 2; turn = spin * t; }
      else { const u = Math.min(t - land, again); x = vx * land + vx * 0.4 * u; y = ground + up * u + (G * u * u) / 2; turn = spin * land + spin * 0.35 * u; }
      x = clamp(from + x, size * 0.4, w - size * 0.4);
      g.save(); g.translate(x, y); g.rotate(turn); if (i === 1 || i === 2) { g.scale(R, R); glove(g, kind); } else if (kind === "m") wedgePiece(g, size); else berryPiece(g, size, i === 0);
      g.restore();
    }
  }

  // The seeds of the Ahmar logo open around the winner.
  halo(g, x, y, R, k, now) {
    if (k <= 0) return;
    g.fillStyle = C.page;
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * TAU + now / 5200, q = clamp(k * 2 - i / 13), r = R * (1.25 + 0.32 * E.out(q)), s = R * 0.17 * E.out(q);
      if (q <= 0) continue;
      g.save(); g.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); g.rotate(a + Math.PI / 2); g.beginPath(); g.moveTo(0, -s); g.bezierCurveTo(s * 0.32, -s * 0.35, s * 0.32, s * 0.58, 0, s); g.bezierCurveTo(-s * 0.32, s * 0.58, -s * 0.32, -s * 0.35, 0, -s); g.fill(); g.restore();
    }
  }
}

// One fruit as a still picture, for buttons and headings.
const pics = {};
export function fruit(k) {
  if (!pics[k]) {
    const c = document.createElement("canvas"), g = c.getContext("2d");
    c.width = c.height = 200; g.translate(100, 110); g.scale(72, 72); (k === "m" ? melon : berry)(g);
    pics[k] = c.toDataURL();
  }
  return `<img class="fruit" src="${pics[k]}" alt="">`;
}

/* ---- the sounds: collisions only ---- */

const heard = {};
export async function loadSounds(ctx) {
  await Promise.all(["clash", "bump", "burst"].map(async (n) => {
    try { heard[n] ??= await ctx.decodeAudioData(await (await fetch(`/assets/clash/${n}.mp3`)).arrayBuffer()); } catch {}
  }));
}
export function playSound(ctx, name, volume = 1) {
  if (!ctx || ctx.state !== "running" || !heard[name]) return;
  const s = ctx.createBufferSource(), v = ctx.createGain();
  s.buffer = heard[name]; v.gain.value = volume * 0.8; s.connect(v).connect(ctx.destination); s.start();
}
