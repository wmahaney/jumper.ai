// enemies/stomper.js
// The stomper: a heavy robot that jumps and slams down, sending a shockwave along the floor both ways.
// Jump over the waves; stomp it to beat it. Its numbers are in NUMBERS in shared.js.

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

  // ---------- Stomper: a heavy robot that jumps and slams down, sending shockwaves along the floor ----------
  function Stomper(o) {
    this.type = "stomper";
    this.w = 30;
    this.h = 34;
    this.x = o.x * T() + (T() - this.w) / 2;
    this.y = (o.y + 1) * T() - this.h;
    this.vx = 0;
    this.vy = 0;
    this.state = "alive";
    this.timer = NUMBERS.stomper.every * 0.7;
    this.onGround = false;
    this.squat = 0;
  }
  Stomper.prototype.update = function (dt, world) {
    var c = NUMBERS.stomper;
    if (this.state === "squashed") {
      this.timer -= dt;
      if (this.timer <= 0) this.state = "gone";
      return;
    }
    if (this.state !== "alive") return;
    var wasAir = !this.onGround;
    var falling = this.vy > 0;
    this.vy = Math.min(this.vy + J.config.physics.gravity * dt, J.config.physics.maxFallSpeed);
    var landing = J.physics.moveY(this, world.level, dt, false, world.solidsExcept(this));
    this.onGround = !!(landing.tile || landing.solid);
    this.squat = Math.max(0, this.squat - dt);
    if (this.onGround && wasAir && falling && this.jumped) {
      // SLAM: two shockwaves race away along the floor.
      this.jumped = false;
      this.squat = 0.25;
      world.shake = Math.max(world.shake || 0, 0.15);
      [-1, 1].forEach(function (d) {
        shoot(world, {
          x: this.x + this.w / 2 - 8 + d * 18,
          y: this.y + this.h - 14,
          w: 16,
          h: 14,
          vx: d * c.waveSpeed,
          rolls: true,
          rollSpeed: c.waveSpeed,
          gravity: 2000,
          look: "wave",
          life: c.waveLife,
        });
      }, this);
    }
    this.timer -= dt;
    if (this.timer <= 0 && this.onGround) {
      this.timer = c.every;
      this.vy = -c.jumpSpeed;
      this.jumped = true;
    }
    if (this.y > world.level.height * T() + 64) this.state = "gone";
  };
  Stomper.prototype.solid = function () {
    return null;
  };
  Stomper.prototype.hurts = function (p) {
    return this.state === "alive" && overlaps(p, this);
  };
  Stomper.prototype.canBeStomped = function () {
    return this.state === "alive";
  };
  Stomper.prototype.onStomp = function (world) {
    this.state = "squashed";
    this.timer = 0.4;
    world.kills++;
    return J.world.OBSTACLES.enemy.stompBounce;
  };
  Stomper.prototype.onTouch = function () {
    return this.state === "alive" ? "die" : null;
  };

  C.stomper = Stomper;
})();
