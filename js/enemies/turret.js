// enemies/turret.js
// The turret: a solid block (you can stand on it) that fires a bolt the way it points, every couple
// of seconds, while you're in range. It glows just before each shot. It can't be destroyed.
// Numbers: NUMBERS.turret in shared.js.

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
  var VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  function Turret(o) {
    this.type = "turret";
    this.dir = o.dir || "left";
    this.x = o.x * T();
    this.y = o.y * T();
    this.w = T();
    this.h = T();
    this.state = "alive";
    this.timer = NUMBERS.turret.every * (0.4 + ((o.x * 3 + o.y) % 5) / 10);
    this.glow = 0; // 0 to 1: how close the next shot is (render.js draws it)
  }
  Turret.prototype.update = function (dt, world) {
    var c = NUMBERS.turret;
    var p = world.player;
    var near = p && !p.dead && Math.abs(p.x - this.x) < c.range * T() && Math.abs(p.y - this.y) < c.range * T();
    if (!near && this.timer > c.warnTime) {
      this.glow = 0;
      return; // only counts down while you're around
    }
    this.timer -= dt;
    this.glow = this.timer < c.warnTime ? 1 - Math.max(0, this.timer) / c.warnTime : 0;
    if (this.timer <= 0) {
      this.timer = c.every;
      var v = VEC[this.dir] || VEC.left;
      shoot(world, {
        x: this.x + this.w / 2 - 6 + v[0] * (this.w / 2 + 8),
        y: this.y + this.h / 2 - 6 + v[1] * (this.h / 2 + 8),
        vx: v[0] * c.boltSpeed,
        vy: v[1] * c.boltSpeed,
        look: "bolt",
        life: 3.5,
      });
    }
  };
  Turret.prototype.solid = function () {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  };
  Turret.prototype.hurts = function () {
    return false;
  };

  C.turret = Turret;
})();
