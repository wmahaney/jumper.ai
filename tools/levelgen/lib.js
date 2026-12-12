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
  json() {
    return {
      format: "jumper-level", version: 1, name: this.name, theme: this.theme, train: !!this.train, width: this.w, height: this.h,
      tiles: this.g.map((r) => r.join("")), objects: this.objs,
    };
  }
}
module.exports = { Lvl };
