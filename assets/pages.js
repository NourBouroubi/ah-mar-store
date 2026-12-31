// PDF books. As in the text books, only a few lines are clear: the server sends
// a tiny veil of the page, its words out of order, and the clear strip that is
// being read. No whole clear page ever reaches this file.
const NEAR = 2, EYE = 0.44, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
export class Pages {
  constructor(box, count, page, strip, moved) {
    Object.assign(this, { box, count, page, strip, moved, now: 0, zoom: 1, info: new Map(), clear: new Map(), busy: new Map(), at: null });
    this.roll = document.createElement("div"); this.roll.className = "roll";
    this.roll.append(...Array.from({ length: count }, (_, i) => { const d = document.createElement("div"); d.className = "pg"; d.setAttribute("role", "img"); d.setAttribute("aria-label", `صفحة ${i + 1}`); return d; }));
    box.replaceChildren(this.roll); box.hidden = false; box.oncontextmenu = (e) => e.preventDefault();
    box.onscroll = () => { if (this.tick) return; this.tick = requestAnimationFrame(() => { this.tick = 0; this.look(); }); };
    box.onclick = (e) => this.step(e.clientY - box.getBoundingClientRect().top < box.clientHeight * 0.2 ? -1 : 1);
    box.onkeydown = (e) => { const k = { ArrowDown: 1, " ": 1, ArrowLeft: 1, ArrowUp: -1, ArrowRight: -1 }[e.key]; if (k) { e.preventDefault(); this.step(k); } };
  }
  eye() { return this.box.scrollTop + this.box.clientHeight * EYE; }
  look() {
    if (!this.box) return; const y = this.eye(), p = this.roll.children; let i = this.now;
    while (i > 0 && p[i].offsetTop > y) i--; while (i < this.count - 1 && p[i + 1].offsetTop <= y) i++;
    if (i !== this.now) { this.now = i; this.moved(i); } this.fill();
    // A page that flies past stays veiled; the lines come clear when it slows.
    const t = performance.now(), fast = Math.abs(y - (this.y ?? y)) / Math.max(1, t - (this.t ?? 0)) > 1.5; this.y = y; this.t = t;
    clearTimeout(this.rest); if (fast) { this.focus(null); this.rest = setTimeout(() => this.look(), 90); } else this.focus(this.nearest(y));
  }
  nearest(y) {
    let best = null, far = Infinity;
    for (let i = Math.max(0, this.now - 1); i <= Math.min(this.count - 1, this.now + 1); i++) { const d = this.roll.children[i]; this.info.get(i)?.strips.forEach(([a, b], k) => { const lo = d.offsetTop + a * d.offsetHeight, hi = d.offsetTop + b * d.offsetHeight, off = y < lo ? lo - y : y > hi ? y - hi : 0; if (off < far) { far = off; best = { i, k }; } }); }
    return far < this.box.clientHeight * 0.3 ? best : null;
  }
  async focus(f) {
    const id = f && `${f.i}-${f.k}`; if (id === this.at) return; this.at = id;
    this.roll.querySelectorAll(".strip").forEach((c) => { if (c.dataset.id === id) return; c.classList.remove("on"); setTimeout(() => { if (c.dataset.id !== this.at) { c.width = 0; c.remove(); } }, 260); });
    if (!f) return;
    const b = await this.load(f.i, f.k, () => this.at === id); if (!b || this.at !== id) return;
    const d = this.roll.children[f.i]; let c = d.querySelector(`[data-id="${id}"]`);
    if (!c) {
      const url = URL.createObjectURL(b), im = new Image(); im.src = url; try { await im.decode(); } catch { return; } finally { URL.revokeObjectURL(url); } if (this.at !== id) return;
      c = document.createElement("canvas"); c.className = "strip"; c.dataset.id = id; c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d").drawImage(im, 0, 0);
      const [a, z] = this.info.get(f.i).strips[f.k]; c.style.top = a * 100 + "%"; c.style.height = (z - a) * 100 + "%"; d.append(c); c.offsetWidth;
    }
    c.classList.add("on");
    // The next two and the one before wait ready, so a tap is answered at once.
    let g = f; for (let n = 0; n < 2 && g; n++) { g = this.beside(g, 1); if (g) await this.load(g.i, g.k, () => this.at === id); } g = this.beside(f, -1); if (g && this.at === id) this.load(g.i, g.k, () => this.at === id);
  }
  load(i, k, wanted) { // one request a strip, however many ask
    const id = `${i}-${k}`; if (this.clear.has(id)) return Promise.resolve(this.clear.get(id));
    const w = this.busy.get(id); if (w) { w.asks.push(wanted); return w.p; }
    const asks = [wanted], p = this.strip(i, k, () => this.box && asks.some((f) => f())).then((b) => { if (b && this.box) { this.clear.set(id, b); if (this.clear.size > 12) this.clear.delete(this.clear.keys().next().value); } return b; }).finally(() => this.busy.delete(id));
    this.busy.set(id, { p, asks }); return p;
  }
  beside({ i, k }, by) { // the strip after or before this one, over pages without any
    k += by; for (;;) { const s = this.info.get(i)?.strips; if (!s) return null; if (k >= 0 && k < s.length) return { i, k }; i += by; if (i < 0 || i >= this.count) return null; k = by > 0 ? 0 : (this.info.get(i)?.strips.length ?? 0) - 1; }
  }
  step(by) {
    const base = this.goal && performance.now() - this.goalAt < 500 ? this.goal : this.nearest(this.eye()), to = base && this.beside(base, by);
    if (!to) { this.box.scrollBy({ top: by * this.box.clientHeight * 0.3, behavior: calm ? "auto" : "smooth" }); return; }
    this.goal = to; this.goalAt = performance.now();
    const d = this.roll.children[to.i], [a, b] = this.info.get(to.i).strips[to.k]; this.box.scrollTo({ top: d.offsetTop + (a + b) / 2 * d.offsetHeight - this.box.clientHeight * EYE, behavior: calm ? "auto" : "smooth" });
  }
  fill() {
    [...this.roll.children].forEach((d, i) => { if (d.firstChild && Math.abs(i - this.now) > NEAR + 1) d.replaceChildren(); });
    for (const i of [0, 1, -1, 2]) this.show(this.now + i);
  }
  async show(i) {
    const d = this.roll.children[i], id = "p" + i; if (!d || d.firstChild || this.busy.has(id)) return; this.busy.set(id, 1);
    try {
      const v = this.info.get(i) || await this.page(i, () => this.box && Math.abs(i - this.now) <= NEAR); if (!v || !this.box) return; this.info.set(i, v);
      const im = new Image(); im.src = "data:image/jpeg;base64," + v.veil; await im.decode(); if (!this.box || Math.abs(i - this.now) > NEAR + 1) return;
      const c = document.createElement("canvas"); c.className = "veil"; c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d").drawImage(im, 0, 0);
      if (!this.shape) { this.shape = v.shape; const at = this.now; this.roll.style.setProperty("--shape", v.shape); d.style.aspectRatio = v.shape; d.prepend(c); this.go(at); } else { const y = this.eye(), h = d.offsetHeight, above = d.offsetTop + h < y; d.style.aspectRatio = v.shape; d.prepend(c); if (above) this.box.scrollTop += d.offsetHeight - h; }
      if (Math.abs(i - this.now) <= 1) { this.at = null; this.look(); }
    } catch { /* the next move asks again */ } finally { this.busy.delete(id); }
  }
  go(i) { // the first lines of page i under the eye
    this.now = Math.max(0, Math.min(this.count - 1, i)); const d = this.roll.children[this.now], s = this.info.get(this.now)?.strips[0];
    this.box.scrollTop = d.offsetTop + (s ? (s[0] + s[1]) / 2 : 0.1) * d.offsetHeight - this.box.clientHeight * EYE; this.moved(this.now); this.fill(); this.goal = null; this.look();
  }
  turn() { // larger, larger, back to the whole page; the same spot stays in view
    const b = this.box, y = this.eye() / b.scrollHeight; this.zoom = { 1: 1.3, 1.3: 1.8, 1.8: 1 }[this.zoom]; this.roll.style.width = this.zoom * 100 + "%";
    b.scrollTop = y * b.scrollHeight - b.clientHeight * EYE; b.scrollLeft = this.zoom > 1.5 ? -b.scrollWidth * 0.08 : -(b.scrollWidth - b.clientWidth) / 2; return this.zoom;
  }
  close() { clearTimeout(this.rest); this.box.onscroll = this.box.onclick = this.box.onkeydown = null; this.box.replaceChildren(); this.box.hidden = true; this.box = null; this.clear.clear(); this.info.clear(); }
}
