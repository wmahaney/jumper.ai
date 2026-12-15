// enemies/spikedrone.js
// The rail spike drone: a giant railroad spike with a little rotor and a thruster on its back. It
// flies dead straight across the screen at one height and never turns. A blinking "!" shows at the
// edge of the screen, at its height, before it comes in. Jump over it, or land on it to knock it down.
//   Bosses launch them with world.make("spikedrone", x, y, { dir: -1, ahead: px }) (The Machine's race):
//   when the warning ends it starts `ahead` pixels in front of John Henry, just off the screen.
//   One placed in a level (object "spikedrone") waits until John Henry is near, then warns and flies
//   from where it was placed, right to left.
// Its numbers are NUMBERS.spikeDrone in shared.js.

var Jumper = (globalThis.Jumper = globalThis.Jumper || {});

(function () {
  var J = Jumper;
  var E = J.enemies;
  var T = E.T,
    overlaps = E.overlaps;
  var NUMBERS = E.NUMBERS;
  var C = J.world.CONSTRUCTORS;

  function SpikeDrone(o) {
    var c = NUMBERS.spikeDrone;
    this.type = "spikedrone";
    this.w = 40;
    this.h = 18;
    this.x = (o.x || 0) * T();
    this.y = (o.y || 0) * T() + (T() - this.h) / 2;
    this.dir = o.dir === 1 ? 1 : -1; // -1 flies right to left
    this.vx = 0;
    this.vy = 0;
    this.state = o.type === "spikedrone" && o.x ? "sleep" : "warn"; // sleep -> warn -> fly -> falling -> gone
    this.timer = c.warnTime;
    this.temporary = this.state === "warn";
    this.life = c.life;
  }
  SpikeDrone.prototype.update = function (dt, world) {
    var c = NUMBERS.spikeDrone;
    var p = world.player;
    if (this.state === "sleep") {
      if (p && Math.abs(p.x - this.x) < c.wakeRange * T()) {
        this.state = "warn";
        this.timer = c.warnTime;
      }
      return;
    }
    if (this.state === "warn") {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = "fly";
        // A launched one comes in from just off the screen edge, so the "!" is a fair warning.
        if (this.ahead && p) this.x = p.x + p.w / 2 - this.dir * this.ahead;
      }
      return;
    }
    if (this.state === "falling") {
      this.vy += 1400 * dt;
      this.y += this.vy * dt;
      this.x += this.vx * dt;
      if (this.y > world.level.height * T() + 64) this.state = "gone";
      return;
    }
    if (this.state !== "fly") return;
    this.life -= dt;
    this.vx = this.dir * c.speed;
    this.x += this.vx * dt;
    if (this.life <= 0 || this.x < -80 || this.x > world.level.width * T() + 80) this.state = "gone";
  };
  SpikeDrone.prototype.solid = function () {
    return null;
  };
  SpikeDrone.prototype.hurts = function (p) {
    return this.state === "fly" && overlaps(p, { x: this.x + 2, y: this.y + 2, w: this.w - 4, h: this.h - 4 });
  };
  SpikeDrone.prototype.canBeStomped = function (p) {
    return this.state === "fly" && p.y + p.h <= this.y + 12;
  };
  SpikeDrone.prototype.onStomp = function (world) {
    this.state = "falling";
    this.vy = -80;
    this.vx = this.dir * 60;
    world.kills++;
    return NUMBERS.spikeDrone.bounce;
  };
  SpikeDrone.prototype.onTouch = function () {
    return this.state === "fly" ? "die" : null;
  };

  C.spikedrone = SpikeDrone;
})();
