// enemies/drone.js
// The drone: a little flying robot. It hovers above John Henry, out of jumping reach, then stops,
// flashes, and dives at where he was. Dodge the dive, or bounce on it while it's low (a big bounce).
//   "drone"    the ones bosses launch: they run out of battery after a few seconds
//   "skydrone" one placed in a level (World 2): it sleeps until you come near, never runs out,
//              and doesn't follow you far from where it was placed
// Its numbers are NUMBERS.drone in shared.js.

var Jumper = (globalThis.Jumper = globalThis.Jumper || {});

(function () {
  var J = Jumper;
  var E = J.enemies;
  var T = E.T,
    overlaps = E.overlaps,
    playerCenter = E.playerCenter;
  var NUMBERS = E.NUMBERS;
  var C = J.world.CONSTRUCTORS;

  // ---------- Drone: a little flying robot that chases you. Jump on it to pop it (and bounce high) ----------
  function Drone() {
    this.type = "drone";
    this.temporary = true;
    this.state = "alive";
    this.w = 24;
    this.h = 16;
    this.vx = 0;
    this.vy = 0;
    this.life = NUMBERS.drone.life;
    this.timer = 0;
  }
  // Drones hover high above John Henry (out of jumping reach), then every few seconds stop,
  // flash, and dive at where he was. Dodge the dive, or bounce on them while they're low.
  Drone.prototype.update = function (dt, world) {
    var c = NUMBERS.drone;
    if (this.state === "popped") {
      this.timer -= dt;
      if (this.timer <= 0) this.state = "gone";
      return;
    }
    if (this.state !== "alive") return;
    this.life -= dt;
    if (this.life <= 0) {
      this.state = "gone";
      return;
    }
    if (this.cross) {
      // A "crossing" drone (The Brain's fight) just flies straight across the arena. It doesn't chase.
      this.x += this.vx * dt;
      this.y += Math.sin(this.life * 5) * 20 * dt;
      if (this.x < this.cross.left - this.w || this.x > this.cross.right) this.state = "gone";
      return;
    }
    this.mode = this.mode || "hover";
    this.modeTimer = (this.modeTimer === undefined ? c.hoverTime * 0.6 : this.modeTimer) - dt;
    var target = playerCenter(world);
    var cx = this.x + this.w / 2,
      cy = this.y + this.h / 2;
    var wantX = 0,
      wantY = 0,
      speed = c.speed;
    if (this.mode === "hover") {
      if (target) {
        wantX = target.x - cx;
        wantY = target.y - c.hoverHeight - cy;
      }
      if (this.modeTimer <= 0 && target) {
        this.mode = "warn";
        this.modeTimer = this.warnTime || c.warnTime; // drill drones (The Machine) warn a little longer
        this.diveX = target.x;
        this.diveY = target.y;
      }
    } else if (this.mode === "warn") {
      this.vx *= 0.8;
      this.vy *= 0.8;
      if (this.modeTimer <= 0) {
        this.mode = "dive";
        this.modeTimer = c.diveTime;
      }
    } else if (this.mode === "dive") {
      wantX = this.diveX - cx;
      wantY = this.diveY - cy;
      speed = c.diveSpeed;
      if (this.modeTimer <= 0 || Math.abs(wantX) + Math.abs(wantY) < 8) {
        this.mode = "hover";
        this.modeTimer = c.hoverTime;
      }
    }
    if (this.mode !== "warn") {
      var len = Math.max(1, Math.hypot(wantX, wantY));
      var sp = Math.min(speed, len * 3);
      var k = Math.min(1, 4 * dt);
      this.vx += ((wantX / len) * sp - this.vx) * k;
      this.vy += ((wantY / len) * sp - this.vy) * k;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  };
  Drone.prototype.solid = function () {
    return null;
  };
  Drone.prototype.hurts = function (p) {
    return this.state === "alive" && overlaps(p, this);
  };
  Drone.prototype.canBeStomped = function () {
    return this.state === "alive";
  };
  Drone.prototype.onStomp = function () {
    this.state = "popped";
    this.timer = 0.3;
    return NUMBERS.drone.bounce;
  };
  Drone.prototype.onTouch = function () {
    return this.state === "alive" ? "die" : null;
  };


  // ---------- A drone placed in a level ----------
  function SkyDrone(o) {
    Drone.call(this);
    this.x = o.x * T() + 4;
    this.y = o.y * T() + 8;
    this.homeX = this.x;
    this.homeY = this.y;
    this.placed = true;
    this.life = Infinity;
    this.awake = false;
  }
  SkyDrone.prototype = Object.create(Drone.prototype);
  SkyDrone.prototype.update = function (dt, world) {
    var c = NUMBERS.drone;
    if (!this.homeSet) {
      // (set here, not in the constructor, so a drone made mid-game with world.make gets the right home)
      this.homeX = this.x;
      this.homeY = this.y;
      this.homeSet = true;
    }
    if (!this.awake && this.state === "alive") {
      var p = world.player;
      this.y = this.homeY + Math.sin(world.time * 3 + this.homeX) * 3; // bobbing in place, asleep
      if (p && !p.dead && Math.abs(p.x - this.x) < c.wakeRange * T() && Math.abs(p.y - this.y) < 8 * T()) this.awake = true;
      return;
    }
    Drone.prototype.update.call(this, dt, world);
    // On a leash: it won't follow you far from home.
    var leash = c.leash * T();
    this.x = Math.max(this.homeX - leash, Math.min(this.homeX + leash, this.x));
  };

  C.drone = Drone;
  C.skydrone = SkyDrone;
})();
