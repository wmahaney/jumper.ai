// enemies/lavafish.js
// The lava fish (World 4): a fish of molten metal. Place it on a lava (or fire) block. Every few
// seconds the lava bubbles, then it leaps straight up and falls back in. It can't be stomped:
// wait for it to drop, or get past while it's under. Touching it costs a heart.
// "height" (in tiles, set in the level file) is how high it leaps. Numbers: NUMBERS.lavaFish in shared.js.

var Jumper = (globalThis.Jumper = globalThis.Jumper || {});

(function () {
  var J = Jumper;
  var E = J.enemies; // shared helpers and numbers (js/enemies/shared.js)
  var T = E.T,
    overlaps = E.overlaps,
    dirFrom = E.dirFrom,
    shoot = E.shoot;
  var NUMBERS = E.NUMBERS;
  var C = J.world.CONSTRUCTORS;

  function LavaFish(o) {
    this.type = "lavafish";
    this.w = 22;
    this.h = 26;
    this.x = o.x * T() + (T() - this.w) / 2;
    this.homeY = o.y * T() + 8; // resting just under the surface
    this.y = this.homeY;
    this.vy = 0;
    this.height = o.height || NUMBERS.lavaFish.height;
    this.state = "under"; // under -> warn -> jump -> under
    this.timer = 0.6 + ((o.x * 7) % 10) / 10 * NUMBERS.lavaFish.every; // so a row of them doesn't jump all at once
  }
  LavaFish.prototype.update = function (dt, world) {
    var c = NUMBERS.lavaFish;
    if (!this.homeSet) {
      this.homeY = this.y;
      this.homeSet = true;
    }
    if (this.state === "under") {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = "warn";
        this.timer = c.warnTime;
      }
    } else if (this.state === "warn") {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = "jump";
        this.vy = -Math.sqrt(2 * c.gravity * this.height * T());
      }
    } else {
      this.vy += c.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= this.homeY && this.vy > 0) {
        this.y = this.homeY;
        this.vy = 0;
        this.state = "under";
        this.timer = c.every;
      }
    }
  };
  LavaFish.prototype.solid = function () {
    return null;
  };
  LavaFish.prototype.hurts = function (p) {
    return this.state === "jump" && overlaps(p, { x: this.x + 2, y: this.y + 2, w: this.w - 4, h: this.h - 4 });
  };

  C.lavafish = LavaFish;
})();
