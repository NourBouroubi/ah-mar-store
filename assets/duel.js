// Men against women, as the contest page and the broadcast screen draw it: the
// green rind for the men, red for the women, on the dark of the seeds.
import { esc } from "/assets/app.js?v=20261231j";
import { fruit } from "/assets/arena.js?v=20261225e";

const SEED = "M0-10C3.2-3.5 3.2 5.8 0 10C-3.2 5.8-3.2-3.5 0-10Z";
const lamp = (on) => `<svg class="seed${on ? " lit" : ""}" viewBox="-4 -11 8 22" aria-hidden="true"><path d="${SEED}"/></svg>`;
const halves = (cls, m, w, attr = ["", ""]) => `<div class="duo ${cls}"><div class="m" ${attr[0]}>${m}</div><div class="w" ${attr[1]}>${w}</div></div>`;
// The side that lost steps back once the duel is decided.
const lost = (d, side) => (d.winner && d.winner !== "both" && d.winner !== side ? " lost" : "");

// How many chose each side: the bigger crowd pushes the line.
export const crowds = (s, name, nf) => halves("crowds", `<b>${nf.format(s.m)}</b><span>${name.m}</span>`, `<b>${nf.format(s.w)}</b><span>${name.w}</span>`,
  [`style="flex-grow:${s.m + 1}"`, `style="flex-grow:${s.w + 1}"`]);

// While they answer: a seed lights up for each who has.
export const lamps = (d, name) => halves("lamps", ...["m", "w"].map((k) => `<span>${name[k]}</span><i>${d[k].map((f) => lamp(f.done)).join("")}</i>`));

const plate = (d, k, name, nf) => `<div class="${k}${lost(d, k)}"><b>${nf.format(k === "m" ? d.mRight : d.wRight)}</b><span>${name[k]}</span></div>`;
export const score = (d, name, nf) => `<div class="duo score">${plate(d, "m", name, nf)}${plate(d, "w", name, nf)}</div>`;
// The same score with the two fruits fighting it out in between.
export const clashScore = (d, name, nf) => `<div class="duo score clash">${plate(d, "m", name, nf)}<div class="a-slot" id="a-slot"></div>${plate(d, "w", name, nf)}</div>`;

// The two fives by name. `out` is who hopes to be brought back.
export function fives(d, name, nf, { person = (n) => n, foot = null, mine = null } = {}) {
  const half = (k) => {
    const right = k === "m" ? d.mRight : d.wRight;
    const mark = (f) => (!d.n ? "" : d.kind === "final" ? `<em>${nf.format(f.right)}</em>` : `<em>${f.right ? "✓" : "✕"}</em>`);
    return `<div class="${k}${lost(d, k)}"><header>${fruit(k)}<span>${name[k]}</span>${d.n ? `<b>${nf.format(right)}</b>` : ""}</header>
      <ol>${d[k].map((f, i) => `<li style="--d:${i * 90}ms" class="${mine && mine === f.name ? "mine" : ""}"><span dir="auto">${esc(person(f.name))}</span>${mark(f)}</li>`).join("")}</ol>${foot ? `<footer>${foot[k]}</footer>` : ""}</div>`;
  };
  return `<div class="duo fives">${half("m")}${half("w")}</div>`;
}

export const championSide = (d) => (d.winner !== "both" ? d.winner : d.w.some((f) => f.name === d.champion) ? "w" : "m");
