// enemies/buzzbit.js
// The buzz bit: a little drone with a spinning saw blade hanging under it (World 3).
// Its numbers are in NUMBERS in shared.js.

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

  // ---------- Buzz bit (enemy) ----------
  // A little drone with a spinning saw blade hanging under it. It flies back and forth along a path
  // (set like a moving platform's in the editor). Touch the blade and it hurts; land on the drone
  // on top to knock it out of the air.
  var BUZZ = NUMBERS.buzzBit;
  function BuzzBit(o) {
    this.type = "buzzbit";
    this.ax = o.x * T() + 2;
    this.ay = o.y * T();
    this.bx = (o.toX !== undefined ? o.toX : o.x + 4) * T() + 2;
    this.by = (o.toY !== undefined ? o.toY : o.y) * T();
    this.x = this.ax;
    this.y = this.ay;
    this.w = 28;
    this.h = 32;
    this.t = 0;
    this.vx = 0;
    this.vy = 0;
    this.state = "alive";
    this.timer = 0;
    var dist = Math.hypot(this.bx - this.ax, this.by - this.ay);
    this.period = Math.max(1, (2 * dist) / BUZZ.speed);
  }
  BuzzBit.prototype.update = function (dt, world) {
    if (this.state === "falling") {
      this.vy += 1400 * dt;
      this.y += this.vy * dt;
      if (this.y > world.level.height * T() + 64) this.state = "gone";
      return;
    }
    if (this.state !== "alive") return;
    this.t += dt;
    // Smooth back-and-forth between the two ends of its path, with a little bob.
    var f = 0.5 - 0.5 * Math.cos((this.t / this.period) * Math.PI * 2);
    var ox = this.x;
    this.x = this.ax + (this.bx - this.ax) * f;
    this.y = this.ay + (this.by - this.ay) * f + Math.sin(this.t * 4) * 3;
    this.vx = (this.x - ox) / dt;
  };
  BuzzBit.prototype.solid = function () {
    return null;
  };
  BuzzBit.prototype.hurts = function (p) {
    return this.state === "alive" && overlaps(p, this);
  };
  BuzzBit.prototype.canBeStomped = function (p) {
    return this.state === "alive" && p.y + p.h <= this.y + 14;
  };
  BuzzBit.prototype.onStomp = function (world) {
    this.state = "falling";
    this.vy = -100;
    world.kills++;
    return BUZZ.bounce;
  };
  BuzzBit.prototype.onTouch = function () {
    return this.state === "alive" ? "die" : null;
  };

  C.buzzbit = BuzzBit;
  J.world.BUZZ = BUZZ;
})();
