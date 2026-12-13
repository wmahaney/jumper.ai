// enemies/rambot.js
// The ram bot: plods back and forth like a sweeper bot, but when it sees you on its own level
// it stops, flashes for a moment, then charges. It turns at walls and ledges, and needs a rest
// after each charge. Jump over the charge, or onto its head. Numbers: NUMBERS.ramBot in shared.js.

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
  var groundAhead = J.world.groundAhead;

  function RamBot(o) {
    this.type = "rambot";
    this.w = 30;
    this.h = 24;
    this.x = o.x * T() + (T() - this.w) / 2;
    this.y = (o.y + 1) * T() - this.h;
    this.vx = 0;
    this.vy = 0;
    this.facing = -1;
    this.state = "alive";
    this.mode = "walk"; // walk -> warn -> charge -> rest -> walk
    this.timer = 0;
  }
  RamBot.prototype.update = function (dt, world) {
    var c = NUMBERS.ramBot;
    if (this.state === "squashed") {
      this.timer -= dt;
      if (this.timer <= 0) this.state = "gone";
      return;
    }
    if (this.state !== "alive") return;
    var p = world.player;
    this.timer -= dt;
    if (this.mode === "walk") {
      var dx = p ? p.x + p.w / 2 - (this.x + this.w / 2) : 0;
      var sees = p && !p.dead && Math.abs(dx) < c.sight * T() && Math.abs(p.y + p.h - (this.y + this.h)) < 40;
      if (sees) {
        this.facing = dx < 0 ? -1 : 1;
        this.mode = "warn";
        this.timer = c.warnTime;
      }
    } else if (this.mode === "warn" && this.timer <= 0) {
      this.mode = "charge";
      this.timer = c.chargeTime;
    } else if (this.mode === "charge" && this.timer <= 0) {
      this.mode = "rest";
      this.timer = c.restTime;
    } else if (this.mode === "rest" && this.timer <= 0) {
      this.mode = "walk";
    }
    var speed = this.mode === "walk" ? c.speed : this.mode === "charge" ? c.chargeSpeed : 0;
    this.vx = this.facing * speed;
    this.vy = Math.min(this.vy + J.config.physics.gravity * dt, J.config.physics.maxFallSpeed);
    var solids = world.solidsExcept(this);
    var dir = this.facing;
    var hitWall = J.physics.moveX(this, world.level, dt, solids);
    var landing = J.physics.moveY(this, world.level, dt, false, solids);
    var onGround = !!(landing.tile || landing.solid);
    if (speed > 0 && (hitWall || (onGround && !groundAhead(this, world.level, dir, landing)))) {
      this.facing = -dir;
      if (this.mode === "charge") {
        // ran out of floor (or into a wall): the charge is over
        this.mode = "rest";
        this.timer = c.restTime;
      }
    }
    if (this.y > world.level.height * T() + 64) this.state = "gone";
  };
  RamBot.prototype.solid = function () {
    return null;
  };
  RamBot.prototype.hurts = function (p) {
    return this.state === "alive" && overlaps(p, this);
  };
  RamBot.prototype.canBeStomped = function () {
    return this.state === "alive";
  };
  RamBot.prototype.onStomp = function (world) {
    this.state = "squashed";
    this.timer = 0.4;
    world.kills++;
    return J.world.OBSTACLES.enemy.stompBounce;
  };
  RamBot.prototype.onTouch = function () {
    return this.state === "alive" ? "die" : null;
  };

  C.rambot = RamBot;
})();
