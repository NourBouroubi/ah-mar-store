// The presenter's film between questions. The whole file is fetched ahead, at a
// moment of its own for every page, so it plays from memory and never stops to
// load. The server only says when.

export class Film {
  // base: https://…/quiz/ads   label: the word beside the seconds
  constructor({ base, now, label, held = () => {}, ask = null }) {
    Object.assign(this, { base, now, label, held, ask });
    this.blobs = new Map();
    this.key = "";
    this.box = document.createElement("div");
    this.box.className = "film";
    this.box.hidden = true;
    this.box.innerHTML = `<video playsinline preload="auto"></video><span></span>${ask ? `<button hidden></button>` : ""}`;
    this.video = this.box.querySelector("video");
    this.left = this.box.querySelector("span");
    this.button = this.box.querySelector("button");
    this.video.ontimeupdate = () => { this.left.textContent = `${label} ${Math.max(0, Math.ceil((this.video.duration || 0) - this.video.currentTime)) || ""}`; };
    this.video.onended = () => { this.box.hidden = true; };
  }

  // Inside a tap: afterwards the browser lets this player start with sound.
  unlock() { this.video.load(); }

  follow(ad) {
    if (ad && this.want !== ad.id) {
      this.want = ad.id;
      clearTimeout(this.wait);
      this.wait = setTimeout(() => this.fetch(ad.id), ad.at ? 0 : Math.random() * (ad.in || 0));
    }
    const key = ad?.at ? `${ad.id}@${ad.at}` : "";
    if (key === this.key) return;
    this.key = key;
    if (key) this.start(ad, key); else this.stop();
  }

  async fetch(id) {
    for (let i = 0; i < 6 && this.want === id && !this.blobs.has(id); i++) {
      try {
        const r = await fetch(`${this.base}/${id}.mp4`);
        if (!r.ok) throw Error(r.status);
        this.blobs.set(id, URL.createObjectURL(await r.blob()));
        this.held(id);
      } catch { await new Promise((ok) => setTimeout(ok, 2000 * 2 ** i)); }
    }
  }

  async start(ad, key) {
    const v = this.video;
    v.muted = false;
    v.src = this.blobs.get(ad.id) || `${this.base}/${ad.id}.mp4`;
    const wait = ad.at - this.now();
    if (wait > 0) await new Promise((ok) => setTimeout(ok, wait));
    else if (wait < -1500) v.currentTime = -wait / 1000; // came in late
    if (this.key !== key) return;
    this.left.textContent = this.label;
    this.box.hidden = false;
    try { await v.play(); } catch {
      if (this.key !== key) return;
      v.muted = true; // the browser wants a tap before it lets sound out
      v.play().catch(() => { this.box.hidden = true; });
      if (this.button) {
        this.button.textContent = this.ask;
        this.button.hidden = false;
        this.button.onclick = () => { v.muted = false; this.button.hidden = true; };
      }
    }
  }

  /** Back from the lock screen: the film goes on from where everyone else is. */
  resume() {
    const at = Number(this.key.split("@")[1] || 0), v = this.video, gone = (this.now() - at) / 1000;
    if (!at || gone < 0 || this.box.hidden) return;
    if (v.duration && gone >= v.duration) return this.stop();
    if (Math.abs(v.currentTime - gone) > 1.5) v.currentTime = gone;
    if (v.paused) v.play().catch(() => {});
  }

  stop() {
    this.box.hidden = true;
    if (this.button) this.button.hidden = true;
    this.video.pause();
  }
}
