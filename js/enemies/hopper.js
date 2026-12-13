// enemies/hopper.js
// The hopper: a robot on a spring. When you're close it turns to face you and comes at you in hops.
// Run under a hop or jump on its head. Numbers: NUMBERS.hopper in shared.js.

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

  function Hopper(o) {
    this.type = "hopper";
    this.w = 24;
    this.h = 26;
    this.x = o.x * T() + (T() - this.w) / 2;
    this.y = (o.y + 1) * T() - this.h;
    this.vx = 0;
    this.vy = 0;
    this.facing = -1;
    this.onGround = false;
    this.state = "alive";
    this.timer = NUMBERS.hopper.wait;
  }
  Hopper.prototype.update = function (dt, world) {
    var c = NUMBERS.hopper;
    if (this.state === "squashed") {
      this.timer -= dt;
      if (this.timer <= 0) this.state = "gone";
      return;
    }
    if (this.state !== "alive") return;
    this.vy = Math.min(this.vy + J.config.physics.gravity * dt, J.config.physics.maxFallSpeed);
    var solids = world.solidsExcept(this);
    J.physics.moveX(this, world.level, dt, solids);
    var landing = J.physics.moveY(this, world.level, dt, false, solids);
    this.onGround = !!(landing.tile || landing.solid);
    if (this.onGround) {
      this.vx = 0;
      var p = world.player;
      var near = p && !p.dead && Math.abs(p.x - this.x) < c.range * T() && Math.abs(p.y - this.y) < 6 * T();
      if (near) this.facing = dirFrom(this, p);
      this.timer -= dt;
      if (this.timer <= 0 && near) {
        this.timer = c.wait;
        this.vx = this.facing * c.hopX;
        this.vy = -c.hopY;
        this.onGround = false;
      }
    }
    if (this.y > world.level.height * T() + 64) this.state = "gone";
  };
  Hopper.prototype.solid = function () {
    return null;
  };
  Hopper.prototype.hurts = function (p) {
    return this.state === "alive" && overlaps(p, this);
  };
  Hopper.prototype.canBeStomped = function () {
    return this.state === "alive";
  };
  Hopper.prototype.onStomp = function (world) {
    this.state = "squashed";
    this.timer = 0.4;
    world.kills++;
    return NUMBERS.hopper.bounce;
  };
  Hopper.prototype.onTouch = function () {
    return this.state === "alive" ? "die" : null;
  };

  C.hopper = Hopper;
})();
