// The quote card, drawn the way the Android app draws it
// (quote_preview_dialog.dart): same sizes, colours, cover and logo. Words are
// coloured with a finger, as there.
const W = 360, PAD = 24, SCALE = 3; // 1080 pixels wide
export const GROUNDS = ["#5D4037", "#1E1E1E", "#F5F5F5", "#2C3E50", "#4A148C", "#004D40"];
export const BRUSHES = ["#FFEB3B", "#4CAF50", "#2196F3", "#E91E63", "#FF9800"];
const QUOTE = new Path2D("M7.17 17c.51 0 .98-.29 1.2-.74l1.42-2.84c.14-.28.21-.58.21-.89V8c0-.55-.45-1-1-1H5c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1h2l-1.03 2.06c-.45.89.2 1.94 1.2 1.94zm10 0c.51 0 .98-.29 1.2-.74l1.42-2.84c.14-.28.21-.58.21-.89V8c0-.55-.45-1-1-1h-4c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1h2l-1.03 2.06c-.45.89.2 1.94 1.2 1.94z");
const BOOK = new Path2D("M19 1l-5 5v11l5-4.5V1zM1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5V6c-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6zm22 13.5V6c-.6-.45-1.25-.75-2-1v13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5v2c1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5v-1.1z");
const UI = '"IBM Plex Sans Arabic", system-ui, sans-serif', TEXT = '"Amiri", "Geeza Pro", serif';

const picture = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
/** Fetched, not linked: a picture from another host would lock the canvas. */
export async function loadPicture(url) {
  try { const r = await fetch(url); return r.ok ? await picture(URL.createObjectURL(await r.blob())) : null; } catch { return null; }
}

function box(x, l, t, w, h, r) { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const shade = (c, k) => `rgb(${rgb(c).map((v) => Math.round(v * (1 - k))).join()})`;
const see = (c, a) => `rgba(${rgb(c).join()},${a})`;
function clip(x, text, max) { if (x.measureText(text).width <= max) return text; while (text && x.measureText(text + "…").width > max) text = text.slice(0, -1); return text.trimEnd() + "…"; }

export class Card {
  constructor(canvas, { text, title, author, cover, logo }) {
    Object.assign(this, { canvas, title, author, cover, logo, words: text.split(" "), ground: GROUNDS[0], brush: BRUSHES[0], from: null, to: null });
    this.ink = this.words.map(() => null);
    canvas.style.touchAction = "pan-y"; // a sideways stroke paints; an up-and-down one scrolls
    canvas.onpointerdown = (e) => { const i = this.at(e); if (i == null) return; this.from = this.to = i; this.moved = false; try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic */ } };
    canvas.onpointermove = (e) => { if (this.from == null) return; const i = this.at(e, true); if (i !== this.to) { this.to = i; this.moved = true; this.draw(); } };
    canvas.onpointerup = () => {
      if (this.from == null) return; const [a, b] = this.stroke(), wipe = !this.moved && this.ink[a];
      for (let i = a; i <= b; i++) this.ink[i] = wipe ? null : this.brush;
      this.from = null; this.draw(); this.onchange?.();
    };
    canvas.onpointercancel = () => { this.from = null; this.draw(); };
  }
  stroke() { return [Math.min(this.from, this.to), Math.max(this.from, this.to)]; }
  all() { this.ink.fill(this.brush); this.draw(); }
  clear() { this.ink.fill(null); this.draw(); }
  at(e, near) {
    const r = this.canvas.getBoundingClientRect(), k = W / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k, step = this.size * 1.9;
    let n = Math.floor((y - this.top) / step); if (near) n = Math.max(0, Math.min(this.rows.length - 1, n));
    const row = this.rows[n]; if (!row) return null;
    const far = (w) => Math.max(0, w.l - x, x - w.r), w = row.reduce((a, b) => (far(b) < far(a) ? b : a)); return near || far(w) < 8 ? w.i : null;
  }
  wrap(x) {
    const n = this.words.join(" ").length; this.size = n <= 60 ? 28 : n <= 140 ? 24 : n <= 220 ? 21 : 19; x.font = `700 ${this.size}px ${TEXT}`;
    const sp = x.measureText(" ").width, m = this.words.map((w) => x.measureText(w).width);
    const cut = (max) => { const out = []; let row = [], sum = 0; m.forEach((v, i) => { if (row.length && sum + sp + v > max) { out.push(row); row = []; sum = 0; } sum += (row.length ? sp : 0) + v; row.push(i); }); out.push(row); return out; };
    let rows = cut(W - 2 * PAD); // then narrower while the row count holds, so no word is left alone at the end
    for (let max = W - 2 * PAD - 8; max > 120 && max > Math.max(...m); max -= 8) { const t = cut(max); if (t.length > rows.length) break; rows = t; }
    this.rows = rows.map((row) => { let r = W / 2 + (row.reduce((a, i) => a + m[i], 0) + sp * (row.length - 1)) / 2; return row.map((i) => { const w = { i, r, l: r - m[i] }; r = w.l - sp; return w; }); });
  }
  draw() {
    const c = this.canvas, x = c.getContext("2d"), bg = this.ground, ink = bg === "#F5F5F5" ? "#000000" : "#FFFFFF";
    if (!this.rows) { x.direction = "rtl"; this.wrap(x); }
    const step = this.size * 1.9, body = this.rows.length * step, H = Math.max(400, Math.ceil(186 + body)); this.top = 74 + (H - 186 - body) / 2;
    if (c.width !== W * SCALE || c.height !== H * SCALE) { c.width = W * SCALE; c.height = H * SCALE; }
    x.setTransform(SCALE, 0, 0, SCALE, 0, 0); x.clearRect(0, 0, W, H); x.direction = "rtl"; x.textBaseline = "middle"; x.textAlign = "right";
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, bg); g.addColorStop(1, shade(bg, bg === "#F5F5F5" ? 0.12 : 0.24)); x.fillStyle = g; box(x, 0, 0, W, H, 24); x.fill();
    // badge and quote mark
    x.font = `600 10px ${UI}`; const badge = 24 + 14 + 4 + x.measureText("اقتباس").width, right = W - PAD;
    x.fillStyle = see(ink, 0.1); box(x, right - badge, 26, badge, 26, 13); x.fill(); x.fillStyle = see(ink, 0.7);
    this.icon(x, BOOK, right - 12 - 14, 32, 14); x.fillText("اقتباس", right - 30, 39.5);
    x.fillStyle = see(ink, 0.15); this.icon(x, QUOTE, PAD, 24, 30);
    // the words, over their colours
    const live = this.from == null ? [1, 0] : this.stroke(), colour = (i) => (i >= live[0] && i <= live[1] ? this.brush : this.ink[i]);
    this.rows.forEach((row, n) => {
      const y = this.top + (n + 0.5) * step; let s = 0;
      for (let i = 1; i <= row.length; i++) if (i === row.length || colour(row[i].i) !== colour(row[s].i)) { const k = colour(row[s].i); if (k) { x.fillStyle = see(k, 0.5); x.fillRect(row[i - 1].l - 1, y - step * 0.42, row[s].r - row[i - 1].l + 2, step * 0.84); } s = i; }
      x.fillStyle = ink; x.font = `700 ${this.size}px ${TEXT}`; for (const w of row) x.fillText(this.words[w.i], w.r, y);
    });
    // a fading line, then the book and the app
    const y = H - PAD - 50, line = x.createLinearGradient(PAD, 0, right, 0); line.addColorStop(0, see(ink, 0)); line.addColorStop(0.5, see(ink, 0.3)); line.addColorStop(1, see(ink, 0)); x.fillStyle = line; x.fillRect(PAD, y - 18, W - 2 * PAD, 2);
    x.font = `700 11px ${UI}`; const tag = 10 + 18 + 6 + x.measureText("أحمر").width + 10;
    x.fillStyle = see(ink, 0.1); box(x, PAD, y + 10, tag, 30, 12); x.fill(); x.strokeStyle = see(ink, 0.2); x.lineWidth = 1; x.stroke();
    if (this.logo) x.drawImage(this.logo, PAD + tag - 28, y + 16, 18, 18); x.fillStyle = see(ink, 0.8); x.fillText("أحمر", PAD + tag - 34, y + 25.5);
    let r = right;
    if (this.cover) {
      const i = this.cover, k = Math.max(35 / i.width, 50 / i.height), w = 35 / k, h = 50 / k;
      x.save(); x.shadowColor = "rgba(0,0,0,.3)"; x.shadowBlur = 8 * SCALE; x.shadowOffsetY = 4 * SCALE; x.fillStyle = bg; box(x, right - 35, y, 35, 50, 6); x.fill(); x.restore();
      x.save(); box(x, right - 35, y, 35, 50, 6); x.clip(); x.drawImage(i, (i.width - w) / 2, (i.height - h) / 2, w, h, right - 35, y, 35, 50); x.restore(); r -= 45;
    }
    const room = r - PAD - tag - 12; x.fillStyle = ink; x.font = `700 12px ${UI}`; const names = [""];
    for (const w of this.title.split(" ")) { const t = (names.at(-1) + " " + w).trim(); if (names.length < 2 && names.at(-1) && x.measureText(t).width > room) names.push(w); else names[names.length - 1] = t; }
    const t0 = y + 25 - (names.length * 17 + 4 + 14) / 2; names.forEach((t, i) => x.fillText(clip(x, t, room), r, t0 + 8.5 + i * 17));
    x.font = `400 10px ${UI}`; x.fillStyle = see(ink, 0.7); x.fillText(clip(x, this.author, room), r, t0 + names.length * 17 + 11);
  }
  icon(x, path, l, t, size) { x.save(); x.translate(l, t); x.scale(size / 24, size / 24); x.fill(path); x.restore(); }
  blob() { return new Promise((ok) => this.canvas.toBlob(ok, "image/png")); }
}
