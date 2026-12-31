// PDF books: the server sends pictures of pages, never the file, and they are
// drawn on canvases, so there is nothing to press and save.
const KEEP = 3; // pages held on each side of the reader; a phone has little room
export class Pages {
  constructor(box, count, get, moved) {
    Object.assign(this, { box, count, get, moved, now: 0, zoom: 1, blobs: new Map(), busy: new Set() });
    this.roll = document.createElement("div"); this.roll.className = "roll";
    this.roll.append(...Array.from({ length: count }, (_, i) => { const d = document.createElement("div"); d.className = "pg"; d.setAttribute("role", "img"); d.setAttribute("aria-label", `صفحة ${i + 1}`); return d; }));
    box.replaceChildren(this.roll); box.hidden = false; box.oncontextmenu = (e) => e.preventDefault();
    box.onscroll = () => { if (this.tick) return; this.tick = requestAnimationFrame(() => { this.tick = 0; this.look(); }); };
  }
  look() {
    const mid = this.box.scrollTop + this.box.clientHeight * 0.4, p = this.roll.children; let i = this.now;
    while (i > 0 && p[i].offsetTop > mid) i--; while (i < this.count - 1 && p[i + 1].offsetTop <= mid) i++;
    if (i !== this.now) { this.now = i; this.moved(i); } this.fill();
  }
  fill() {
    [...this.roll.children].forEach((d, i) => { if (d.firstChild && Math.abs(i - this.now) > KEEP) { const c = d.firstChild; c.width = c.height = 0; c.remove(); } });
    for (const i of [0, 1, -1, 2]) this.show(this.now + i);
  }
  async show(i) {
    const d = this.roll.children[i]; if (!d || d.firstChild || this.busy.has(i)) return; this.busy.add(i);
    try {
      let b = this.blobs.get(i); if (!b) { b = await this.get(i, () => this.box && Math.abs(i - this.now) <= KEEP); if (!b || !this.box) return; this.blobs.set(i, b); if (this.blobs.size > 14) this.blobs.delete(this.blobs.keys().next().value); }
      const url = URL.createObjectURL(b), im = new Image(); im.src = url; await im.decode(); URL.revokeObjectURL(url);
      if (!this.box || Math.abs(i - this.now) > KEEP) return;
      const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d").drawImage(im, 0, 0);
      const shape = `${c.width} / ${c.height}`; if (!this.shape) { this.shape = shape; const at = this.now; this.roll.style.setProperty("--shape", shape); this.go(at); } d.style.aspectRatio = shape; d.replaceChildren(c);
    } catch { /* the next scroll asks again */ } finally { this.busy.delete(i); }
  }
  go(i) { this.now = Math.max(0, Math.min(this.count - 1, i)); this.box.scrollTop = this.now ? this.roll.children[this.now].offsetTop - 8 : 0; this.moved(this.now); this.fill(); }
  turn() { // larger, larger, back to the whole page; the same spot stays in view
    const b = this.box, y = (b.scrollTop + b.clientHeight / 2) / b.scrollHeight; this.zoom = { 1: 1.3, 1.3: 1.8, 1.8: 1 }[this.zoom]; this.roll.style.width = this.zoom * 100 + "%";
    b.scrollTop = y * b.scrollHeight - b.clientHeight / 2; b.scrollLeft = this.zoom > 1.5 ? -b.scrollWidth * 0.08 : -(b.scrollWidth - b.clientWidth) / 2; return this.zoom;
  }
  close() { this.box.onscroll = null; this.box.replaceChildren(); this.box.hidden = true; this.box = null; this.blobs.clear(); }
}
