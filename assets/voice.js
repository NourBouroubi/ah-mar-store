// The presenter's voice, kept on the air.
//
// The streaming library stops for good after a few failed attempts and says so
// only in its state, so a listener on a weak line stayed in silence without a
// word. Here the sound is watched, and fetched again for as long as it is
// wanted.

const BEAT = 2000, DEEP = 800;

const receivers = (call) => {
  try { return (call.subscriber?.pc?.getReceivers() || []).filter((r) => r.track?.kind === "audio"); } catch { return []; }
};

async function sound(call) {
  let got = 0, held = 0, out = 0, any = false;
  for (const r of receivers(call)) {
    for (const s of (await r.getStats()).values()) {
      if (s.type !== "inbound-rtp") continue;
      any = true; got += s.packetsReceived || 0; held += s.jitterBufferDelay || 0; out += s.jitterBufferEmittedCount || 0;
    }
  }
  return any ? { got, held, out } : null;
}

// Watches one joined call. silent(true/false): nothing arrives, it arrives
// again. lost(): this call will not come back, make a new one.
export function keep(call, { silent, lost }) {
  let state = "joined", before = null, away = 0, still = 0, quiet = false, deep = false, over = false, busy = false;
  const end = () => { over = true; clearInterval(timer); sub.unsubscribe(); };
  const give = () => { if (!over) { end(); lost(); } };
  const sub = call.state.callingState$.subscribe((s) => {
    state = s;
    if (s === "left" || s === "reconnecting-failed") setTimeout(give); // may come at once
  });
  const timer = setInterval(async () => {
    if (busy || over) return;
    busy = true;
    try {
      const now = await sound(call);
      if (over) return;
      const on = state === "joined";
      // While the library repairs its line, the sound often goes on arriving.
      away = on || (now && before && now.got !== before.got) ? 0 : away + 1;
      const speaking = call.state.participants.some((p) => !p.isLocalParticipant && (p.publishedTracks || []).includes(1)); // 1: a microphone
      still = on && speaking && now && before && now.got === before.got ? still + 1 : 0;
      // An uneven line: hold more of the sound back, so its stops are not
      // heard. Only here, because the voice is then this much later.
      if (!deep && now && before && now.out > before.out && (now.held - before.held) / (now.out - before.out) > 0.15) deep = true;
      if (deep) for (const r of receivers(call)) if ("jitterBufferTarget" in r && r.jitterBufferTarget !== DEEP) r.jitterBufferTarget = DEEP;
      before = now;
      if (away >= 12 || still >= 6) return give();
      const q = away >= 2 || still >= 2;
      if (q !== quiet) { quiet = q; silent(q); }
    } catch {} finally { busy = false; }
  }, BEAT);
  return end;
}

export const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error("too long")), ms))]);

// say(null): heard. say("back"): lost, on its way back. say("tap"): the
// browser wants a tap first.
export class Voice {
  constructor({ sdk, say, level }) { Object.assign(this, { sdk, say, level }); this.turn = 0; this.els = new Map(); this.channel = null; }

  start(channel, key) {
    if (this.channel === channel) return;
    this.stop();
    Object.assign(this, { channel, key });
    this.#enter(this.turn);
  }

  async #enter(turn, n = 0) {
    const mine = () => turn === this.turn;
    let client, call;
    try {
      const { StreamVideoClient } = await import(this.sdk);
      if (!mine()) return;
      client = new StreamVideoClient({ apiKey: this.key, user: { type: "anonymous" } });
      call = client.call("livestream", this.channel);
      try { await call.camera.disable(); await call.microphone.disable(); } catch {}
      await within(call.join(), 30000);
    } catch (e) {
      console.warn("audio", e);
      call?.leave().catch(() => {});
      client?.disconnectUser?.()?.catch?.(() => {});
      if (!mine()) return;
      this.say("back");
      this.next = () => this.#enter(turn, n + 1);
      this.timer = setTimeout(this.next, Math.min(8000, 1000 * 2 ** n) * (0.6 + Math.random() * 0.8));
      return;
    }
    if (!mine()) { call.leave().catch(() => {}); client.disconnectUser?.()?.catch?.(() => {}); return; }
    Object.assign(this, { client, call, next: null, quiet: false });
    this.say(null);
    this.sub = call.state.participants$.subscribe((ps) => this.#people(call, ps));
    this.end = keep(call, {
      silent: (q) => { this.quiet = q; if (mine()) this.say(q ? "back" : null); },
      lost: () => { if (!mine()) return; this.#drop(); this.say("back"); this.#enter(turn); },
    });
  }

  #people(call, ps) {
    const others = ps.filter((p) => !p.isLocalParticipant);
    for (const p of others) {
      if (this.els.has(p.sessionId)) continue;
      const a = new Audio(); a.autoplay = true;
      this.els.set(p.sessionId, { el: a, unbind: call.bindAudioElement(a, p.sessionId) });
      a.addEventListener("loadedmetadata", () => a.play().catch((e) => this.#blocked(e)));
    }
    for (const [id, a] of this.els) if (!others.some((p) => p.sessionId === id)) { a.unbind?.(); a.el.srcObject = null; this.els.delete(id); }
    this.level(Math.min(1, (others.find((p) => p.userId === "admin_host") || others[0])?.audioLevel || 0));
  }

  // Only a refusal needs the tap; a play cut short by a new sound does not.
  #blocked(e) { if (e?.name === "NotAllowedError") this.say("tap"); }

  // After a tap, a phone call or the lock screen.
  wake() {
    const all = [...this.els.values()].filter((a) => a.el.srcObject).map((a) => a.el.play());
    if (all.length) Promise.all(all).then(() => this.quiet || this.say(null)).catch((e) => this.#blocked(e));
    if (this.next) { clearTimeout(this.timer); const go = this.next; this.next = null; go(); }
  }

  #drop() {
    this.end?.(); this.sub?.unsubscribe();
    for (const a of this.els.values()) { a.unbind?.(); a.el.srcObject = null; }
    this.els.clear();
    this.call?.leave().catch(() => {});
    this.client?.disconnectUser?.()?.catch?.(() => {});
    this.end = this.sub = this.call = this.client = null;
  }

  stop() {
    this.turn++; clearTimeout(this.timer); this.next = this.channel = null;
    this.#drop();
    this.say(null);
  }
}
