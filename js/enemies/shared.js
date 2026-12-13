// enemies/shared.js
// Things every regular enemy shares: a few small helpers, the numbers that tune each enemy,
// and "shots" (anything thrown or fired: spikes, hammers, GPUs, shockwaves, and the bosses' bolts,
// logs, missiles and orbs).
//
// The regular enemies each have their own file in this folder:
//   sweeper.js   the sweeper bot (walks back and forth)
//   servitor.js  the servitor (stomp to stun, then kick)
//   throwers.js  GPU thrower, spike thrower, hammer chucker
//   stomper.js   the stomper (shockwaves)
//   buzzbit.js   the buzz bit (a saw blade on a drone)
// Every enemy is an "entity" like the obstacles in world.js: update(dt, world), solid(), hurts(player).
// Enemies you can stomp also have canBeStomped / onStomp / onTouch (see bosses.js for what those mean).
// What they LOOK like is in render.js.
//
// To add a new enemy: copy one of these files, change it, register it at the bottom with
// C.yourname = YourEnemy, add it to Jumper.objectTypes in tiles.js, draw it in render.js (drawEntity),
// and add a <script> line for the file to index.html and editor.html (after shared.js).

var Jumper = (globalThis.Jumper = globalThis.Jumper || {});

(function () {
  var J = Jumper;
  var T = function () {
    return J.config.TILE_SIZE;
  };
  var overlaps = function (a, b) {
    return J.physics.overlaps(a, b);
  };

  // The numbers that tune each enemy. (The sweeper bot's and servitor's are in OBSTACLES in world.js.)
  var NUMBERS = {
    gpuThrower: { every: 2.4, range: 12, throwSpeed: 560, gravity: 1400, maxSpeed: 280 },
    // World 2's rail gang. Both throw in an arc:
    //   spike thrower: fast, low and flat (jump it or duck under the top of its arc)
    //   hammer chucker: slow, high lob aimed at where you're standing (keep moving)
    spikeThrower: { every: 2.0, range: 11, speed: 330, lift: 200, gravity: 520 },
    hammerThrower: { every: 2.8, range: 12, throwSpeed: 640, gravity: 1300, maxSpeed: 260 },
    stomper: { every: 3.0, jumpSpeed: 520, waveSpeed: 230, waveLife: 1.6 },
    buzzBit: { speed: 80, bounce: 520 },
  };

  // The middle of John Henry (or null if there's no player).
  function playerCenter(world) {
    var p = world.player;
    return p ? { x: p.x + p.w / 2, y: p.y + p.h / 2 } : null;
  }

  // Which way is the player from this enemy? -1 = to the left, 1 = to the right.
  function dirFrom(e, p) {
    return p.x + p.w / 2 < e.x + e.w / 2 ? -1 : 1;
  }

  // Throw or fire something. props: x, y, vx, vy, gravity, look, life... (see Shot below).
  function shoot(world, props) {
    return world.make("shot", props.x, props.y, props);
  }

  // ---------- Shots: anything thrown or fired (bolts, logs, missiles, rivets, GPUs, shockwaves, orbs) ----------
  //   gravity     makes it fly in an arc
  //   rolls       it lands and rolls along the floor (logs, shockwaves)
  //   passThrough it flies through blocks (energy orbs)
  //   delay       seconds of blinking warning before it starts moving (missiles)
  function Shot() {
    this.type = "shot";
    this.temporary = true;
    this.state = "alive";
    this.w = 12;
    this.h = 12;
    this.vx = 0;
    this.vy = 0;
    this.gravity = 0;
    this.life = 6;
    this.look = "bolt";
    this.delay = 0;
    this.rolls = false;
    this.rollSpeed = 0;
    this.passThrough = false;
    this.spin = 0;
  }
  Shot.prototype.update = function (dt, world) {
    if (this.state !== "alive") return;
    if (this.delay > 0) {
      this.delay -= dt;
      return;
    }
    var level = world.level;
    this.life -= dt;
    this.spin += dt * 8;
    if (this.life <= 0) this.state = "gone";
    if (this.rolls) {
      this.vy = Math.min(this.vy + this.gravity * dt, 900);
      var dir = this.vx < 0 ? -1 : 1;
      var hitWall = J.physics.moveX(this, level, dt, []);
      var landing = J.physics.moveY(this, level, dt, false, []);
      if (hitWall) this.state = "gone";
      else if (landing.tile && this.rollSpeed) this.vx = dir * this.rollSpeed;
    } else {
      this.vy += this.gravity * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (!this.passThrough && J.physics.isSolidTile(level, Math.floor((this.x + this.w / 2) / T()), Math.floor((this.y + this.h / 2) / T()))) {
        this.state = "gone";
      }
    }
    if (this.y > level.height * T() + 64 || this.x < -64 || this.x > level.width * T() + 64) this.state = "gone";
  };
  Shot.prototype.solid = function () {
    return null;
  };
  Shot.prototype.hurts = function (p) {
    if (this.state !== "alive" || this.delay > 0) return false;
    return overlaps(p, { x: this.x + 2, y: this.y + 2, w: this.w - 4, h: this.h - 4 });
  };

  J.world.CONSTRUCTORS.shot = Shot;
  J.enemies = { T: T, overlaps: overlaps, playerCenter: playerCenter, dirFrom: dirFrom, shoot: shoot, NUMBERS: NUMBERS };
})();
