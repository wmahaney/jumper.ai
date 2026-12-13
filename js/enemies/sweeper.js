// enemies/sweeper.js
// The sweeper bot: the basic enemy. Its numbers are OBSTACLES.enemy in world.js.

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

  var OBSTACLES = J.world.OBSTACLES; // the sweeper bot's and servitor's numbers live in world.js
  var groundAhead = J.world.groundAhead;

  // ---------- Sweeper bot ----------
  // Rolls back and forth, turning at walls and ledges. Jump on its head to defeat it.
  function Enemy(o) {
    var c = OBSTACLES.enemy;
    this.type = "enemy";
    this.w = c.width;
    this.h = c.height;
    this.x = o.x * T() + (T() - this.w) / 2;
    this.y = (o.y + 1) * T() - this.h;
    this.vx = -c.speed;
    this.vy = 0;
    this.onGround = false;
    this.state = "alive"; // alive -> squashed -> gone
    this.timer = 0;
  }
  Enemy.prototype.update = function (dt, world) {
    var c = OBSTACLES.enemy;
    if (this.state === "squashed") {
      this.timer -= dt;
      if (this.timer <= 0) this.state = "gone";
      return;
    }
    if (this.state !== "alive") return;
    var level = world.level;
    var s = T();
    var dir = this.vx < 0 ? -1 : 1;
    this.vy = Math.min(this.vy + Jumper.config.physics.gravity * dt, Jumper.config.physics.maxFallSpeed);
    var solids = world.solidsExcept(this);
    var hitWall = Jumper.physics.moveX(this, level, dt, solids);
    this.vx = dir * c.speed;
    var landing = Jumper.physics.moveY(this, level, dt, false, solids);
    this.onGround = !!(landing.tile || landing.solid);
    if (hitWall) {
      this.vx = -this.vx;
    } else if (this.onGround) {
      // Turn around at a ledge: is there ground just ahead of our front foot?
      var footX = dir > 0 ? this.x + this.w + 1 : this.x - 1;
      var tx = Math.floor(footX / s);
      var ty = Math.floor((this.y + this.h + 1) / s);
      var t = Jumper.tiles.get(Jumper.level.getTile(level, tx, ty));
      var groundAhead = t.solid || t.oneWay;
      if (!groundAhead && landing.solid) groundAhead = footX >= landing.solid.x && footX <= landing.solid.x + landing.solid.w;
      if (!groundAhead) this.vx = -this.vx;
    }
    if (this.y > level.height * s + 64) this.state = "gone";
  };
  Enemy.prototype.solid = function () {
    return null;
  };
  // Touching the enemy hurts, unless you land on its head (handled in World.interact).
  Enemy.prototype.hurts = function (p) {
    return this.state === "alive" && overlaps(p, this);
  };

  C.enemy = Enemy;
})();
