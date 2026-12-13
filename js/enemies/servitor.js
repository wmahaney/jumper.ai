// enemies/servitor.js
// The servitor: a tougher robot you stun and kick. Its numbers are OBSTACLES.servitor in world.js.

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

  // ---------- Servitor ----------
  // A taller robot. Stomp it and it folds up and powers down (stunned) for a few seconds.
  // Touch a stunned servitor from the side to kick it: it slides along the ground,
  // wrecking every robot it hits and bouncing off walls. A sliding servitor is dangerous to you too,
  // so jump on it to stop it. If you leave a stunned servitor alone, it reboots and walks again.
  function Servitor(o) {
    var c = OBSTACLES.servitor;
    this.type = "servitor";
    this.w = c.width;
    this.h = c.height;
    this.x = o.x * T() + (T() - this.w) / 2;
    this.y = (o.y + 1) * T() - this.h;
    this.vx = -c.speed;
    this.vy = 0;
    this.state = "walking"; // walking -> stunned -> sliding (or back to walking) ... -> gone
    this.timer = 0;
    this.graceTimer = 0; // right after a kick, the slide can't hurt you
  }
  Servitor.prototype.setHeight = function (h) {
    var bottom = this.y + this.h;
    this.h = h;
    this.y = bottom - h;
  };
  Servitor.prototype.stun = function () {
    this.state = "stunned";
    this.timer = OBSTACLES.servitor.stunTime;
    this.vx = 0;
    this.setHeight(OBSTACLES.servitor.stunnedHeight);
  };
  Servitor.prototype.kick = function (dir) {
    this.state = "sliding";
    this.vx = dir * OBSTACLES.servitor.slideSpeed;
    this.graceTimer = OBSTACLES.servitor.kickGrace;
  };
  Servitor.prototype.update = function (dt, world) {
    var c = OBSTACLES.servitor;
    if (this.state === "gone") return;
    this.graceTimer = Math.max(0, this.graceTimer - dt);
    if (this.state === "stunned") {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = "walking";
        this.setHeight(c.height);
        this.vx = -c.speed;
      }
    }
    var level = world.level;
    var dir = this.vx < 0 ? -1 : 1;
    var speed = Math.abs(this.vx);
    this.vy = Math.min(this.vy + Jumper.config.physics.gravity * dt, Jumper.config.physics.maxFallSpeed);
    var solids = world.solidsExcept(this);
    var hitWall = Jumper.physics.moveX(this, level, dt, solids);
    this.vx = dir * speed;
    var landing = Jumper.physics.moveY(this, level, dt, false, solids);
    if (hitWall) this.vx = -this.vx;
    else if (this.state === "walking" && (landing.tile || landing.solid) && !groundAhead(this, level, dir, landing)) this.vx = -this.vx;

    // A sliding servitor wrecks any robot it hits.
    if (this.state === "sliding") {
      var self = this;
      world.entities.forEach(function (e) {
        if (e === self || !overlaps(self, e)) return;
        if (e.type === "enemy" && e.state === "alive") {
          e.state = "squashed";
          e.timer = 0.4;
          world.kills++;
        } else if (e.type === "servitor" && e.state !== "gone") {
          e.state = "gone";
          world.kills++;
        } else if (e.type !== "boss" && e.onStomp && e.state === "alive") {
          // Every other robot (throwers, stompers, buzz bits, drones, hoppers...): wrecked the same
          // way as if John Henry had stomped it.
          e.onStomp(world, null);
        }
      });
    }
    if (this.y > level.height * T() + 64) this.state = "gone";
  };
  Servitor.prototype.solid = function () {
    return null;
  };
  Servitor.prototype.hurts = function (p) {
    if (this.state === "gone" || !overlaps(p, this)) return false;
    return true; // world.interact decides between stomp, kick and getting hurt
  };

  C.servitor = Servitor;
})();
