// Tiny helper for writing levels in code. Output = normal levels/*.js files.
class Lvl {
  constructor(name, w, h, theme, file, blurb) {
    Object.assign(this, { name, w, h, theme, file, blurb });
    this.g = Array.from({ length: h }, () => Array(w).fill("."));
    this.objs = [];
  }
  set(x, y, ch) { if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.g[y][x] = ch; return this; }
  box(x0, y0, x1, y1, ch = "#") { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, ch); return this; }
  ground(x0, x1, top = this.h - 2, ch = "#") { return this.box(x0, top, x1, this.h - 1, ch); }
  clear(x0, y0, x1, y1) { return this.box(x0, y0, x1, y1, "."); }
  row(x, y, str) { [...str].forEach((c, i) => c !== " " && this.set(x + i, y, c)); return this; }
  o(type, x, y, extra = {}) {
    if (type === "spawn") this.objs = this.objs.filter((o) => o.type !== "spawn");
    this.objs.push({ type, x, y, ...extra }); return this;
  }
  coins(x, y, n, dx = 1, dy = 0) { for (let i = 0; i < n; i++) this.o("coin", x + i * dx, y + i * dy); return this; }
  arc(x, y, n) { for (let i = 0; i < n; i++) this.o("coin", x + i, y - Math.round(Math.sin((i / (n - 1)) * Math.PI) * 2)); return this; }
  enemy(x, y) { return this.o("enemy", x, y); }
  serv(x, y) { return this.o("servitor", x, y); }
  cp(x, y) { return this.o("checkpoint", x, y); }
  crumbles(x0, x1, y) { for (let x = x0; x <= x1; x++) this.o("crumble", x, y); return this; }
  jet(x, y, dir = "up") { return this.o("flamejet", x, y, { dir }); }
  plat(x, y, toX, toY) { return this.o("platform", x, y, { toX, toY }); }
  // End marker on the floor whose top row is `top`, data center 4 tiles after it.
  finish(x, top) { this.o("goal", x, top - 1); this.o("datacenter", x + 4, top - 4); return this; }
  // Rail spikes (the collectible, type "coin") are laid as a guide: they show where to jump.
  // An arc of spikes over the columns a..b, for someone jumping from a floor whose top row is `top`.
  hop(a, b, top, peak = 2) {
    const n = b - a + 1;
    for (let i = 0; i < n; i++) this.o("coin", a + i, top - 2 - Math.round(Math.sin(((i + 0.5) / n) * Math.PI) * peak));
    return this;
  }
  // A bottomless pit from column a to b in a floor whose top row is `top`, with a guide arc over it.
  pit(a, b, top = this.h - 2) { this.clear(a, top, b, this.h - 1); return this.hop(a, b, top); }
  // A pit of spikes (or fire "F", lava "L", water "W") one row down, with a guide arc over it.
  trap(a, b, ch = "^", top = this.h - 2) {
    this.clear(a, top, b, top); this.box(a, top + 1, b, this.h - 1); this.row(a, top + (ch === "^" ? 0 : 0), ch.repeat(b - a + 1));
    return this.hop(a, b, top);
  }
  // Each level keeps ONE halfway marker: if a level places several, only the one nearest the middle stays.
  oneCheckpoint() {
    const cps = this.objs.filter((o) => o.type === "checkpoint");
    if (cps.length < 2 || this.keepCheckpoints) return;
    const tall = this.h > this.w;
    const goal = this.objs.find((o) => o.type === "goal");
    const spawn = this.objs.find((o) => o.type === "spawn");
    const mid = tall ? (spawn.y + (goal ? goal.y : 0)) / 2 : (spawn.x + (goal ? goal.x : this.w)) / 2;
    const best = cps.reduce((a, b) => (Math.abs((tall ? a.y : a.x) - mid) <= Math.abs((tall ? b.y : b.x) - mid) ? a : b));
    this.objs = this.objs.filter((o) => o.type !== "checkpoint" || o === best);
  }
  json() {
    this.oneCheckpoint();
    return {
      format: "jumper-level", version: 1, name: this.name, theme: this.theme, train: !!this.train, width: this.w, height: this.h,
      tiles: this.g.map((r) => r.join("")), objects: this.objs,
    };
  }
}
module.exports = { Lvl };
