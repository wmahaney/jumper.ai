// enemies/throwers.js
// Robots that stand still and throw things at you in an arc. Stomp them to beat them.
//   GPU thrower     lobs graphics cards (Worlds 3 to 5)
//   Spike thrower   throws rail spikes fast and flat (World 2)
//   Hammer chucker  lobs hammers high (World 2)
// Their numbers are in NUMBERS in shared.js.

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

  // ---------- GPU thrower: a robot that lobs graphics cards at you in an arc ----------
  function GpuThrower(o) {
    this.type = "gputhrower";
    this.w = 28;
    this.h = 30;
    this.x = o.x * T() + (T() - this.w) / 2;
    this.y = (o.y + 1) * T() - this.h;
    this.vx = 0;
    this.vy = 0;
    this.state = "alive";
    this.timer = NUMBERS.gpuThrower.every * 0.6;
    this.facing = -1;
    this.throwAnim = 0;
  }
  GpuThrower.prototype.update = function (dt, world) {
    var c = NUMBERS.gpuThrower;
    if (this.state === "squashed") {
      this.timer -= dt;
      if (this.timer <= 0) this.state = "gone";
      return;
    }
    if (this.state !== "alive") return;
    this.vy = Math.min(this.vy + J.config.physics.gravity * dt, J.config.physics.maxFallSpeed);
    J.physics.moveY(this, world.level, dt, false, world.solidsExcept(this));
    this.throwAnim = Math.max(0, this.throwAnim - dt);
    var p = world.player;
    if (!p || p.dead) return;
    this.facing = dirFrom(this, p);
    var dx = p.x + p.w / 2 - (this.x + this.w / 2);
    this.timer -= dt;
    if (this.timer <= 0 && Math.abs(dx) < c.range * T()) {
      this.timer = c.every;
      this.throwAnim = 0.3;
      // Aim so the GPU comes down where John Henry is standing now.
      var flight = (2 * c.throwSpeed) / c.gravity;
      var vx = Math.max(-c.maxSpeed, Math.min(c.maxSpeed, dx / flight));
      shoot(world, { x: this.x + this.w / 2 - 10, y: this.y - 6, w: 20, h: 12, vx: vx, vy: -c.throwSpeed, gravity: c.gravity, look: "gpu", life: 4 });
    }
    if (this.y > world.level.height * T() + 64) this.state = "gone";
  };
  GpuThrower.prototype.solid = function () {
    return null;
  };
  GpuThrower.prototype.hurts = function (p) {
    return this.state === "alive" && overlaps(p, this);
  };
  GpuThrower.prototype.canBeStomped = function () {
    return this.state === "alive";
  };
  GpuThrower.prototype.onStomp = function (world) {
    this.state = "squashed";
    this.timer = 0.4;
    world.kills++;
    return J.world.OBSTACLES.enemy.stompBounce;
  };
  GpuThrower.prototype.onTouch = function () {
    return this.state === "alive" ? "die" : null;
  };

  // ---------- World 2's rail gang: spike thrower and hammer chucker ----------
  // They work like the GPU thrower (stand still, throw when you're in range, stomp to beat them),
  // but each has its own kind of arc. Numbers in NUMBERS.spikeThrower / hammerThrower.
  function makeThrower(type, throwIt) {
    function Thrower(o) {
      GpuThrower.call(this, o);
      this.type = type;
      this.timer = 1.2;
    }
    Thrower.prototype = Object.create(GpuThrower.prototype);
    Thrower.prototype.update = function (dt, world) {
      if (this.state === "squashed") {
        this.timer -= dt;
        if (this.timer <= 0) this.state = "gone";
        return;
      }
      if (this.state !== "alive") return;
      this.vy = Math.min(this.vy + J.config.physics.gravity * dt, J.config.physics.maxFallSpeed);
      J.physics.moveY(this, world.level, dt, false, world.solidsExcept(this));
      this.throwAnim = Math.max(0, this.throwAnim - dt);
      var p = world.player;
      if (!p || p.dead) return;
      this.facing = dirFrom(this, p);
      var dx = p.x + p.w / 2 - (this.x + this.w / 2);
      this.timer -= dt;
      var c = throwIt.numbers();
      if (this.timer <= 0 && Math.abs(dx) < c.range * T()) {
        this.timer = c.every;
        this.throwAnim = 0.3;
        throwIt.launch(this, world, dx, c);
      }
      if (this.y > world.level.height * T() + 64) this.state = "gone";
    };
    return Thrower;
  }
  var SpikeThrower = makeThrower("spikethrower", {
    numbers: function () {
      return NUMBERS.spikeThrower;
    },
    // A rail spike, thrown hard and flat: it rises a little, then drops.
    launch: function (e, world, dx, c) {
      shoot(world, { x: e.x + e.w / 2 - 9, y: e.y + 4, w: 18, h: 6, vx: e.facing * c.speed, vy: -c.lift, gravity: c.gravity, look: "spike", life: 3 });
    },
  });
  var HammerThrower = makeThrower("hammerthrower", {
    numbers: function () {
      return NUMBERS.hammerThrower;
    },
    // A hammer, lobbed high so it comes down where John Henry is standing now.
    launch: function (e, world, dx, c) {
      var flight = (2 * c.throwSpeed) / c.gravity;
      var vx = Math.max(-c.maxSpeed, Math.min(c.maxSpeed, dx / flight));
      shoot(world, { x: e.x + e.w / 2 - 8, y: e.y - 8, w: 16, h: 16, vx: vx, vy: -c.throwSpeed, gravity: c.gravity, look: "hammer", life: 4 });
    },
  });

  C.gputhrower = GpuThrower;
  C.spikethrower = SpikeThrower;
  C.hammerthrower = HammerThrower;
})();
