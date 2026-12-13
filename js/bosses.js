// bosses.js
// The five world bosses, the things they throw at you, and two enemies that throw things too.
//
// Every boss is an "entity" like the obstacles in world.js (update / solid / hurts), plus:
//   canBeStomped(player)  true if landing on it right now counts as a hit
//   onStomp(world, player) what a hit does; returns how fast John Henry bounces back up
//   onTouch(world, player) what touching it any other way does: "die", or null for harmless
//   progress()            a number that goes up as you get closer to winning (the solver uses it)
//   hud()                 what the bar at the top right shows: { label, fraction, segments }
// When a boss is beaten it sets world.bossDefeated, and game.js sends John Henry to the data center.
//
// All the timing and speed numbers are in BOSS_NUMBERS, so each fight is easy to tune.
// What they all LOOK like is in render.js (drawBoss, drawShot, drawDrone...).

var Jumper = (globalThis.Jumper = globalThis.Jumper || {});

(function () {
  var J = Jumper;
  var T = function () {
    return J.config.TILE_SIZE;
  };
  var overlaps = function (a, b) {
    return J.physics.overlaps(a, b);
  };

  var BOSS_NUMBERS = {
    // World 1. Stands still on a pedestal. Stomp him 3 times; each time he puts up a shield,
    // throws you back and fires a burst of drones. Drones can be bounced on.
    ceo: { hp: 3, firstDrone: 1.5, droneEvery: 2.6, volley: 3, volleyGap: 0.35, shieldTime: 2.2, minionEvery: 5, maxMinions: 3, knockX: 420, knockY: 520 },
    // World 2. Endurance: the screen scrolls, The Machine builds track ahead and lays traps behind it,
    // more and more as time goes on, until it breaks down at the data center.
    drill: { speed: 90, startDelay: 2, phaseLength: 15, trapEvery: [3.0, 2.3, 1.7], rivetSpeed: 230 },
    // World 3. Roams around the edge of the arena, can't be hurt until its fuel runs out,
    // throws logs that roll along the floor and stops to use its flamethrower. Then stomp it once.
    cutter: { speed: 150, intro: 2, fuelTime: 40, logEvery: 2.4, logRollSpeed: 170, flameEvery: 5, flameWarn: 0.7, flameTime: 1.1, flameLength: 3.5 },
    // World 4. Phase 1: wreck enough of his minions while dodging missiles.
    // Phase 2: he runs and hops around; stomp him 3 times.
    king: { killsNeeded: 8, minionEvery: 2.6, maxMinions: 4, missileEvery: 2.8, missileWarn: 0.8, missileSpeed: 520, hp: 3, runSpeed: 170, hopEvery: 1.8, hopSpeed: 620, hurtTime: 1.3, phase2MissileEvery: 3.6 },
    // World 5. Phase 1: climb the tower past tentacles and drones. Phase 2: step on all 4 switches.
    // Phase 3: everything at once plus rings of energy orbs; stomp its core 3 times.
    network: { hp: 3, tentacleEvery: [2.6, 3.2, 3.8], tentacleWarn: 1.0, tentacleTime: 0.6, tentacleLength: 13, droneEvery: [5, 4.2, 3.8], maxDrones: 3, ringEvery: 2.0, ringCount: 10, ringSpeed: 95, hurtTime: 1.5 },
    // The two enemies.
    gpuThrower: { every: 2.4, range: 12, throwSpeed: 560, gravity: 1400, maxSpeed: 280 },
    // World 2's rail gang. Both throw in an arc:
    //   spike thrower: fast, low and flat (jump it or duck under the top of its arc)
    //   hammer chucker: slow, high lob aimed at where you're standing (keep moving)
    spikeThrower: { every: 2.0, range: 11, speed: 330, lift: 200, gravity: 520 },
    hammerThrower: { every: 2.8, range: 12, throwSpeed: 640, gravity: 1300, maxSpeed: 260 },
    stomper: { every: 3.0, jumpSpeed: 520, waveSpeed: 230, waveLife: 1.6 },
    drone: { speed: 110, life: 9, bounce: 700, hoverHeight: 165, hoverTime: 2.6, warnTime: 0.5, diveTime: 1.0, diveSpeed: 260 },
  };

  // The bosses, one per world (picked by the level's theme).
  //   look    = which fight (and drawing) it uses
  //   tagline = the line under its name on the title card at the start of the fight
  var BOSSES = {
    desert: { name: "The Tech CEO", look: "ceo", tagline: "He promised the railroad would run itself." },
    canyon: { name: "The Machine", look: "drill", tagline: "The steam drill is back. This time it builds its own track." },
    junglecleared: { name: "The Clear-Cutter", look: "cutter", tagline: "It doesn't stop until there's nothing left standing." },
    factory: { name: "The Machine King", look: "king", tagline: "Every robot in the factory answers to him." },
    machine: { name: "The Network", look: "network", tagline: "It sees everything. It has opinions about all of it." },
  };
  BOSSES.canyonday = BOSSES.canyon;
  BOSSES.jungle = BOSSES.junglecut = BOSSES.junglecleared;
  BOSSES.desertwork = BOSSES.desertbusy = BOSSES.desert;
  BOSSES.forge = BOSSES.factory;
  BOSSES.machinedeep = BOSSES.machinecore = BOSSES.machine;
  BOSSES.classic = BOSSES.desert;

  // ---------- Helpers ----------

  // The top of the first solid (or one-way) block at or below pixel y in the column at pixel x.
  function groundBelow(level, x, y) {
    var tx = Math.floor(x / T());
    for (var ty = Math.max(0, Math.floor(y / T())); ty < level.height; ty++) {
      var t = J.tiles.get(J.level.getTile(level, tx, ty));
      if (t.solid || t.oneWay) return ty * T();
    }
    return level.height * T();
  }

  // The inside edges (in pixels) of the walls left and right of pixel (x, y).
  function wallsAround(level, x, y) {
    var ty = Math.floor(y / T());
    var l = Math.floor(x / T()),
      r = l;
    while (l > 0 && !J.physics.isSolidTile(level, l - 1, ty)) l--;
    while (r < level.width - 1 && !J.physics.isSolidTile(level, r + 1, ty)) r++;
    return { left: l * T(), right: (r + 1) * T() };
  }

  // Put a walking robot (sweeper bot or servitor) on the ground under pixel x.
  function spawnWalker(world, type, x, fromY, dir) {
    var e = world.make(type, 0, 0);
    e.x = x - e.w / 2;
    e.y = groundBelow(world.level, x, fromY) - e.h;
    e.vx = dir * Math.abs(e.vx);
    e.minion = true;
    return e;
  }

  function countAlive(world, test) {
    return world.entities.concat(world.pending).filter(function (e) {
      return test(e) && e.state !== "gone" && e.state !== "squashed" && e.state !== "popped";
    }).length;
  }

  function playerCenter(world) {
    var p = world.player;
    return p ? { x: p.x + p.w / 2, y: p.y + p.h / 2 } : null;
  }

  function dirFrom(e, p) {
    return p.x + p.w / 2 < e.x + e.w / 2 ? -1 : 1;
  }

  function shoot(world, props) {
    return world.make("shot", props.x, props.y, props);
  }

  // Everything temporary (shots, drones, tentacles) disappears when the boss is beaten.
  function clearAttacks(world) {
    world.entities.forEach(function (e) {
      if (e.temporary) e.state = "gone";
    });
  }

  // Shared set-up for every boss. The boss's box is centred on its 2 x 2 editor tile, feet on the bottom.
  function initBoss(b, o, kind, w, h) {
    b.type = "boss";
    b.kind = kind;
    b.look = kind.look;
    b.name = kind.name;
    b.w = w;
    b.h = h;
    b.x = o.x * T() + (2 * T() - w) / 2;
    b.y = (o.y + 2) * T() - h;
    b.vx = 0;
    b.vy = 0;
    b.facing = -1;
    b.state = "idle";
    b.timer = 0;
    b.elapsed = 0;
    b.hurtTimer = 0;
  }
  var bossCommon = {
    solid: function () {
      return null;
    },
    hud: function () {
      return { label: this.name, fraction: this.hp / this.maxHp, segments: this.maxHp };
    },
    progress: function () {
      return this.maxHp - this.hp;
    },
    beaten: function (world) {
      this.state = "broken";
      this.timer = 1.2;
      this.vx = 0;
      world.bossDefeated = true;
      world.shake = 0.6;
      clearAttacks(world);
    },
  };
  function bossClass(ctor, methods) {
    Object.assign(ctor.prototype, bossCommon, methods);
    return ctor;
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

  // ---------- Drone: a little flying robot that chases you. Jump on it to pop it (and bounce high) ----------
  function Drone() {
    this.type = "drone";
    this.temporary = true;
    this.state = "alive";
    this.w = 24;
    this.h = 16;
    this.vx = 0;
    this.vy = 0;
    this.life = BOSS_NUMBERS.drone.life;
    this.timer = 0;
  }
  // Drones hover high above John Henry (out of jumping reach), then every few seconds stop,
  // flash, and dive at where he was. Dodge the dive, or bounce on them while they're low.
  Drone.prototype.update = function (dt, world) {
    var c = BOSS_NUMBERS.drone;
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
        this.modeTimer = c.warnTime;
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
    return BOSS_NUMBERS.drone.bounce;
  };
  Drone.prototype.onTouch = function () {
    return this.state === "alive" ? "die" : null;
  };

  // ---------- Tentacle: shoots out from a wall at one height (The Network) ----------
  // A warning line shows first; then it strikes, holds, and pulls back.
  function Tentacle() {
    this.type = "tentacle";
    this.temporary = true;
    this.state = "warn"; // warn -> strike -> gone
    this.side = "left";
    this.wallX = 0; // inside edge of the wall it comes out of
    this.length = 300;
    this.reach = 0; // how far out it is right now
    this.timer = BOSS_NUMBERS.network.tentacleWarn;
    this.h = 22;
    this.x = 0;
    this.y = 0;
    this.w = 0;
  }
  Tentacle.prototype.update = function (dt) {
    var c = BOSS_NUMBERS.network;
    this.timer -= dt;
    if (this.state === "warn" && this.timer <= 0) {
      this.state = "strike";
      this.timer = c.tentacleTime;
    } else if (this.state === "strike") {
      this.reach = Math.min(this.length, this.reach + this.length * 8 * dt);
      if (this.timer <= 0) this.state = "gone";
    }
    this.w = this.state === "warn" ? this.length : this.reach;
    this.x = this.side === "left" ? this.wallX : this.wallX - this.w;
  };
  Tentacle.prototype.solid = function () {
    return null;
  };
  Tentacle.prototype.hurts = function (p) {
    return this.state === "strike" && this.reach > 0 && overlaps(p, this);
  };

  // ---------- Switch: step on it to turn it on (The Network's phase 2) ----------
  function Switch(o) {
    this.type = "switch";
    this.x = o.x * T() + 4;
    this.y = o.y * T() + T() - 10;
    this.w = T() - 8;
    this.h = 10;
    this.state = "off";
  }
  Switch.prototype.update = function (dt, world) {
    var p = world.player;
    if (this.state === "off" && p && !p.dead && overlaps(p, { x: this.x, y: this.y - 4, w: this.w, h: this.h + 4 })) this.state = "on";
  };
  Switch.prototype.solid = function () {
    return null;
  };
  Switch.prototype.hurts = function () {
    return false;
  };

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
    this.timer = BOSS_NUMBERS.gpuThrower.every * 0.6;
    this.facing = -1;
    this.throwAnim = 0;
  }
  GpuThrower.prototype.update = function (dt, world) {
    var c = BOSS_NUMBERS.gpuThrower;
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
  // but each has its own kind of arc. Numbers in BOSS_NUMBERS.spikeThrower / hammerThrower.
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
      return BOSS_NUMBERS.spikeThrower;
    },
    // A rail spike, thrown hard and flat: it rises a little, then drops.
    launch: function (e, world, dx, c) {
      shoot(world, { x: e.x + e.w / 2 - 9, y: e.y + 4, w: 18, h: 6, vx: e.facing * c.speed, vy: -c.lift, gravity: c.gravity, look: "spike", life: 3 });
    },
  });
  var HammerThrower = makeThrower("hammerthrower", {
    numbers: function () {
      return BOSS_NUMBERS.hammerThrower;
    },
    // A hammer, lobbed high so it comes down where John Henry is standing now.
    launch: function (e, world, dx, c) {
      var flight = (2 * c.throwSpeed) / c.gravity;
      var vx = Math.max(-c.maxSpeed, Math.min(c.maxSpeed, dx / flight));
      shoot(world, { x: e.x + e.w / 2 - 8, y: e.y - 8, w: 16, h: 16, vx: vx, vy: -c.throwSpeed, gravity: c.gravity, look: "hammer", life: 4 });
    },
  });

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
    this.timer = BOSS_NUMBERS.stomper.every * 0.7;
    this.onGround = false;
    this.squat = 0;
  }
  Stomper.prototype.update = function (dt, world) {
    var c = BOSS_NUMBERS.stomper;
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

  // =====================================================================
  // WORLD 1: THE TECH CEO
  // =====================================================================
  var TechCeo = bossClass(
    function (o, level, world, kind) {
      var c = BOSS_NUMBERS.ceo;
      initBoss(this, o, kind, 60, 60);
      this.maxHp = this.hp = c.hp;
      this.droneTimer = c.firstDrone;
      this.minionTimer = 3;
      this.minionSide = -1;
      this.volleyLeft = 0;
      this.volleyTimer = 0;
    },
    {
      update: function (dt, world) {
        var c = BOSS_NUMBERS.ceo;
        this.elapsed += dt;
        if (this.state === "broken") {
          this.timer -= dt;
          return;
        }
        var p = world.player;
        if (p) this.facing = dirFrom(this, p);
        if (this.state === "shield") {
          this.timer -= dt;
          if (this.timer <= 0) this.state = "idle";
        }
        // Drones: a burst right after a hit, otherwise one every few seconds.
        if (this.volleyLeft > 0) {
          this.volleyTimer -= dt;
          if (this.volleyTimer <= 0) {
            this.launchDrone(world);
            this.volleyLeft--;
            this.volleyTimer = c.volleyGap;
          }
        } else {
          this.droneTimer -= dt;
          if (this.droneTimer <= 0) {
            this.droneTimer = c.droneEvery;
            this.launchDrone(world);
          }
        }
        // Minions: sweeper bots walk out from either side of his pedestal.
        this.minionTimer -= dt;
        if (this.minionTimer <= 0) {
          this.minionTimer = c.minionEvery;
          if (countAlive(world, function (e) { return e.minion; }) < c.maxMinions) {
            this.minionSide = -this.minionSide;
            var x = this.minionSide < 0 ? this.x - 40 : this.x + this.w + 40;
            spawnWalker(world, "enemy", x, this.y + this.h, this.minionSide);
          }
        }
      },
      launchDrone: function (world) {
        world.make("drone", this.x + this.w / 2 - 12 + this.facing * 30, this.y + 6, { vx: this.facing * 140, vy: -80 });
      },
      canBeStomped: function (p) {
        return this.state === "idle" && overlaps(p, this);
      },
      // Where to land to hurt him (used by the level-solving robot).
      stompTarget: function () {
        return this.state !== "broken" ? { x: this.x + this.w / 2, y: this.y } : null;
      },
      onStomp: function (world, p) {
        var c = BOSS_NUMBERS.ceo;
        this.hp--;
        p.vx = dirFrom(this, p) * c.knockX; // thrown back
        if (this.hp <= 0) {
          this.beaten(world);
          return 420;
        }
        this.state = "shield";
        this.timer = c.shieldTime;
        this.volleyLeft = c.volley;
        this.volleyTimer = 0.6;
        world.shake = 0.3;
        return c.knockY;
      },
      onTouch: function (world, p) {
        if (this.state === "broken") return null;
        if (this.state === "shield") {
          p.vx = dirFrom(this, p) * BOSS_NUMBERS.ceo.knockX; // the shield shoves you away
          p.vy = Math.min(p.vy, -300);
          return null;
        }
        return "die";
      },
      shieldBox: function () {
        return { x: this.x - 10, y: this.y - 10, w: this.w + 20, h: this.h + 20 };
      },
      hurts: function (p) {
        if (this.state === "broken") return false;
        return overlaps(p, this.state === "shield" ? this.shieldBox() : this);
      },
    }
  );

  // =====================================================================
  // WORLD 2: THE MACHINE (the steam drill)
  // =====================================================================
  // The screen scrolls right by itself. The Machine stays near the right edge, laying track over
  // every gap ahead of it, and drops traps behind it: rail spikes, then steam vents, then hot rivets.
  // It breaks down when it reaches the data center.
  var SteamDrill = bossClass(
    function (o, level, world, kind) {
      initBoss(this, o, kind, 96, 128);
      this.maxHp = this.hp = 1;
      this.floorRow = o.y + 2;
      this.offset = this.x; // how far from the left of the screen it stays
      this.startX = this.x;
      var dc = level.objects.filter(function (d) {
        return d.type === "datacenter";
      })[0];
      this.breakX = dc ? (dc.x - 3) * T() : level.width * T() - 4 * T();
      this.trapTimer = 3;
      this.traps = 0;
      if (world) world.scroll = { x: 0, speed: 0, max: level.width * T() - J.config.VIEW_WIDTH };
    },
    {
      update: function (dt, world) {
        var c = BOSS_NUMBERS.drill;
        this.elapsed += dt;
        if (this.state === "broken") {
          this.timer -= dt;
          return;
        }
        if (this.elapsed > c.startDelay) world.scroll.speed = c.speed;
        this.x = world.scroll.x + this.offset;
        // Lay track: fill any gap in the floor just ahead of it.
        var grid = world.level.grid;
        for (var col = Math.floor(this.x / T()); col <= Math.floor((this.x + this.w) / T()) + 1 && col < world.level.width; col++) {
          if (grid[this.floorRow][col] === ".") grid[this.floorRow][col] = "#";
        }
        // Traps, faster and nastier as the fight goes on.
        var phase = Math.min(2, Math.floor(this.elapsed / c.phaseLength));
        this.trapTimer -= dt;
        if (this.trapTimer <= 0 && this.elapsed > c.startDelay) {
          this.trapTimer = c.trapEvery[phase];
          this.traps++;
          var kinds = [["spike"], ["spike", "vent"], ["spike", "vent", "rivet"]][phase];
          this.layTrap(world, kinds[this.traps % kinds.length]);
        }
        if (this.x + this.w >= this.breakX) {
          world.scroll.speed = 0;
          this.beaten(world);
        }
      },
      layTrap: function (world, kind) {
        var grid = world.level.grid;
        var col = Math.floor(this.x / T()) - 1;
        if (kind === "spike") {
          if (grid[this.floorRow - 1][col] === ".") grid[this.floorRow - 1][col] = "^";
        } else if (kind === "vent") {
          world.make("flamejet", col * T(), this.floorRow * T(), { dir: "up", tx: col, ty: this.floorRow });
        } else {
          shoot(world, { x: this.x, y: this.y + 30, vx: -BOSS_NUMBERS.drill.rivetSpeed, vy: -450, gravity: 1400, look: "rivet", life: 5 });
        }
      },
      canBeStomped: function () {
        return false;
      },
      onStomp: function () {
        return 0;
      },
      onTouch: function () {
        return this.state === "broken" ? null : "die";
      },
      hurts: function (p) {
        return this.state !== "broken" && overlaps(p, this);
      },
      hud: function () {
        var done = (this.x - this.startX) / Math.max(1, this.breakX - this.w - this.startX);
        return { label: this.name + ": survive until it breaks down!", fraction: Math.max(0, 1 - done), segments: 1 };
      },
      progress: function () {
        return this.state === "broken" ? 1000 : Math.floor((this.x - this.startX) / 64);
      },
    }
  );

  // =====================================================================
  // WORLD 3: THE CLEAR-CUTTER
  // =====================================================================
  // Drives round the edge of the arena (up the right wall, across the top, down the left wall,
  // along the floor...). It can't be hurt while it has fuel. From the walls and the top it throws
  // logs that roll along the floor; on the floor it stops and uses its flamethrower.
  // When the fuel runs out it drops to the floor, sputtering: stomp it once.
  var ClearCutter = bossClass(
    function (o, level, world, kind) {
      initBoss(this, o, kind, 60, 60);
      this.maxHp = this.hp = 1;
      var walls = wallsAround(level, this.x + this.w / 2, this.y + this.h / 2);
      this.minX = walls.left + 4;
      this.maxX = walls.right - this.w - 4;
      this.floorY = this.y; // its y when on the floor
      this.topY = 2 * T();
      this.leg = 0; // 0 up the right, 1 across the top (leftward), 2 down the left, 3 along the floor (rightward)
      this.x = this.maxX;
      this.state = "intro";
      this.timer = BOSS_NUMBERS.cutter.intro;
      this.logTimer = 1.5;
      this.flameTimer = BOSS_NUMBERS.cutter.flameEvery;
      this.flame = 0; // 0 off; >0 warning; <0 flame on (seconds left, negative)
    },
    {
      update: function (dt, world) {
        var c = BOSS_NUMBERS.cutter;
        this.elapsed += dt;
        if (this.state === "broken") {
          this.timer -= dt;
          return;
        }
        if (this.state === "empty") {
          // Out of fuel: drops to the floor and sits there.
          this.flame = 0;
          this.vy = Math.min(this.vy + J.config.physics.gravity * dt, 900);
          J.physics.moveY(this, world.level, dt, false, []);
          return;
        }
        if (this.elapsed >= c.fuelTime) {
          this.state = "empty";
          this.vy = 0;
          return;
        }
        if (this.state === "intro") {
          this.timer -= dt;
          if (this.timer <= 0) this.state = "roam";
          return;
        }
        var p = world.player;
        // Flamethrower (only on the floor): stop, warn, then a burst of flame ahead of it.
        if (this.flame > 0) {
          this.flame -= dt;
          if (this.flame <= 0) this.flame = -c.flameTime;
          return;
        }
        if (this.flame < 0) {
          this.flame = Math.min(0, this.flame + dt);
          return;
        }
        var step = c.speed * dt;
        if (this.leg === 0) {
          this.y -= step;
          if (this.y <= this.topY) (this.y = this.topY), (this.leg = 1);
        } else if (this.leg === 1) {
          this.x -= step;
          this.facing = -1;
          if (this.x <= this.minX) (this.x = this.minX), (this.leg = 2);
        } else if (this.leg === 2) {
          this.y += step;
          if (this.y >= this.floorY) (this.y = this.floorY), (this.leg = 3);
        } else {
          this.x += step;
          this.facing = 1;
          if (this.x >= this.maxX) (this.x = this.maxX), (this.leg = 0);
          this.flameTimer -= dt;
          if (this.flameTimer <= 0 && p && this.x < this.maxX - 3 * T()) {
            this.flameTimer = c.flameEvery;
            this.facing = dirFrom(this, p);
            this.flame = c.flameWarn;
          }
        }
        // Logs from the walls and the top.
        if (this.leg !== 3 && p) {
          this.logTimer -= dt;
          if (this.logTimer <= 0) {
            this.logTimer = c.logEvery;
            var d = dirFrom(this, p);
            shoot(world, { x: this.x + this.w / 2 - 14, y: this.y + this.h / 2, w: 28, h: 18, vx: d * 120, vy: -250, gravity: 1600, rolls: true, rollSpeed: d * c.logRollSpeed, look: "log", life: 7 });
          }
        }
      },
      flameBox: function () {
        var len = BOSS_NUMBERS.cutter.flameLength * T();
        var y = this.y + this.h - 40;
        return this.facing > 0 ? { x: this.x + this.w, y: y, w: len, h: 24 } : { x: this.x - len, y: y, w: len, h: 24 };
      },
      flameOn: function () {
        return this.flame < 0;
      },
      canBeStomped: function (p) {
        return this.state === "empty" && overlaps(p, this);
      },
      stompTarget: function () {
        return this.state === "empty" ? { x: this.x + this.w / 2, y: this.y } : null;
      },
      onStomp: function (world) {
        this.beaten(world);
        return 420;
      },
      onTouch: function (world, p) {
        if (this.state === "broken" || this.state === "empty") return null;
        return "die";
      },
      hurts: function (p) {
        if (this.state === "broken") return false;
        if (this.flameOn() && overlaps(p, this.flameBox())) return true;
        return overlaps(p, this);
      },
      hud: function () {
        if (this.state === "empty" || this.state === "broken") return { label: this.name + ": out of fuel! Stomp it!", fraction: 0.05, segments: 1 };
        return { label: this.name + ": can't be hurt. Survive!", fraction: 1 - this.elapsed / BOSS_NUMBERS.cutter.fuelTime, segments: 1 };
      },
      progress: function () {
        if (this.state === "broken") return 1000;
        return this.state === "empty" ? 100 : Math.floor(this.elapsed / 2);
      },
    }
  );

  // =====================================================================
  // WORLD 4: THE MACHINE KING
  // =====================================================================
  var MachineKing = bossClass(
    function (o, level, world, kind) {
      var c = BOSS_NUMBERS.king;
      initBoss(this, o, kind, 60, 60);
      this.maxHp = this.hp = c.hp;
      var walls = wallsAround(level, this.x + this.w / 2, this.y + this.h / 2);
      this.left = walls.left;
      this.right = walls.right;
      this.floorY = this.y + this.h;
      this.phase = world && world.bossPhase >= 2 ? 2 : 1;
      this.minionTimer = 1.5;
      this.minions = 0;
      this.missileTimer = 2;
      this.missiles = 0;
      this.hopTimer = c.hopEvery;
    },
    {
      update: function (dt, world) {
        var c = BOSS_NUMBERS.king;
        this.elapsed += dt;
        this.hurtTimer = Math.max(0, this.hurtTimer - dt);
        if (this.state === "broken") {
          this.timer -= dt;
          return;
        }
        // Missiles from the right wall, low (jump them) or high (stay on the ground), with a warning first.
        this.missileTimer -= dt;
        if (this.missileTimer <= 0) {
          this.missileTimer = this.phase === 1 ? c.missileEvery : c.phase2MissileEvery;
          var low = [true, true, false, true, false, false][this.missiles++ % 6];
          shoot(world, {
            x: this.right - 34,
            y: low ? this.floorY - 22 : this.floorY - 58,
            w: 30,
            h: 12,
            vx: -c.missileSpeed,
            look: "missile",
            delay: c.missileWarn,
            life: 4,
          });
        }
        if (this.phase === 1) {
          // Sits on his throne while his minions drop in from above.
          var p = world.player;
          if (p) this.facing = dirFrom(this, p);
          this.minionTimer -= dt;
          if (this.minionTimer <= 0) {
            this.minionTimer = c.minionEvery;
            if (countAlive(world, function (e) { return e.minion; }) < c.maxMinions) {
              var spots = [0.25, 0.55, 0.4, 0.15, 0.7];
              var x = this.left + (this.right - this.left) * spots[this.minions % spots.length];
              var type = this.minions % 3 === 2 ? "servitor" : "enemy";
              var m = world.make(type, 0, 0);
              m.x = x - m.w / 2;
              m.y = 2 * T();
              m.vx = (this.minions % 2 ? 1 : -1) * Math.abs(m.vx);
              m.minion = true;
              this.minions++;
            }
          }
          if (world.kills >= c.killsNeeded) {
            this.phase = 2;
            world.bossPhase = 2;
            world.shake = 0.5;
            this.hurtTimer = 1;
          }
          return;
        }
        // Phase 2: runs back and forth, hopping now and then.
        this.vx = this.facing * c.runSpeed;
        this.vy = Math.min(this.vy + J.config.physics.gravity * dt, 900);
        var dir = this.facing;
        if (J.physics.moveX(this, world.level, dt, [])) this.facing = -dir;
        var landing = J.physics.moveY(this, world.level, dt, false, []);
        this.hopTimer -= dt;
        if (this.hopTimer <= 0 && landing.tile) {
          this.hopTimer = c.hopEvery;
          this.vy = -c.hopSpeed;
        }
      },
      stompTarget: function () {
        return this.phase === 2 && this.state !== "broken" ? { x: this.x + this.w / 2, y: this.y } : null;
      },
      canBeStomped: function (p) {
        return this.phase === 2 && this.hurtTimer === 0 && this.state !== "broken" && overlaps(p, this);
      },
      onStomp: function (world) {
        this.hp--;
        this.hurtTimer = BOSS_NUMBERS.king.hurtTime;
        world.shake = 0.3;
        if (this.hp <= 0) this.beaten(world);
        return 520;
      },
      onTouch: function (world, p) {
        if (this.state === "broken" || this.hurtTimer > 0) return null;
        if (this.phase === 1) {
          // On his throne he just shoves you away.
          p.vx = dirFrom(this, p) * 400;
          p.vy = Math.min(p.vy, -300);
          return null;
        }
        return "die";
      },
      hurts: function (p) {
        return this.state !== "broken" && overlaps(p, this);
      },
      hud: function () {
        if (this.phase === 1) {
          var left = Math.max(0, BOSS_NUMBERS.king.killsNeeded - this.killsSeen);
          return { label: this.name + ": wreck " + left + " more minions!", fraction: left / BOSS_NUMBERS.king.killsNeeded, segments: BOSS_NUMBERS.king.killsNeeded };
        }
        return { label: this.name, fraction: this.hp / this.maxHp, segments: this.maxHp };
      },
      progress: function () {
        if (this.state === "broken") return 1000;
        return this.phase === 1 ? this.killsSeen : 50 + (this.maxHp - this.hp) * 10;
      },
    }
  );
  // The HUD and the solver need the kill count; the boss reads it from the world each step.
  Object.defineProperty(MachineKing.prototype, "killsSeen", {
    get: function () {
      return this.world ? this.world.kills : 0;
    },
  });

  // =====================================================================
  // WORLD 5: THE NETWORK
  // =====================================================================
  // A tall level. Its core hangs at the top of the tower.
  //   Phase 1: climb the tower. Tentacles strike from the walls at your height; drones chase you.
  //   Phase 2 (when you reach the arena at the top): step on all four switches.
  //   Phase 3: the core comes down and drifts around firing rings of energy orbs, with tentacles
  //            and drones too. Stomp the core 3 times.
  var TheNetwork = bossClass(
    function (o, level, world, kind) {
      initBoss(this, o, kind, 64, 48);
      this.maxHp = this.hp = BOSS_NUMBERS.network.hp;
      this.homeX = this.x;
      this.homeY = this.y;
      // The arena starts at the highest checkpoint: reaching it starts phase 2.
      var top = null;
      level.objects.forEach(function (c) {
        if (c.type === "checkpoint" && (!top || c.y < top.y)) top = c;
      });
      this.arenaY = top ? (top.y + 1) * T() + 2 : 0;
      this.left = T();
      this.right = (level.width - 1) * T();
      this.phase = Math.max(1, (world && world.bossPhase) || 1);
      this.tentacleTimer = 2;
      this.tentacles = 0;
      this.droneTimer = 3;
      this.ringTimer = 1.5;
      this.rings = 0;
      this.t3 = 0; // seconds in phase 3
    },
    {
      update: function (dt, world) {
        var c = BOSS_NUMBERS.network;
        this.elapsed += dt;
        this.hurtTimer = Math.max(0, this.hurtTimer - dt);
        if (this.state === "broken") {
          this.timer -= dt;
          return;
        }
        var p = world.player;
        var switches = world.entities.filter(function (e) {
          return e.type === "switch";
        });
        if (this.phase === 3 && this.t3 === 0)
          switches.forEach(function (s) {
            s.state = "on";
          });
        if (this.phase === 1 && p && !p.dead && p.y + p.h <= this.arenaY) {
          this.phase = 2;
          world.bossPhase = 2;
          world.shake = 0.3;
        }
        if (this.phase === 2 && switches.length && switches.every(function (s) { return s.state === "on"; })) {
          this.phase = 3;
          world.bossPhase = 3;
          world.shake = 0.6;
        }
        var ph = this.phase - 1;
        // Tentacles at John Henry's height, from alternating walls.
        this.tentacleTimer -= dt;
        if (this.tentacleTimer <= 0 && p && !p.dead) {
          this.tentacleTimer = c.tentacleEvery[ph];
          var fromLeft = this.tentacles++ % 2 === 0;
          var tn = world.make("tentacle", 0, 0, {
            side: fromLeft ? "left" : "right",
            wallX: fromLeft ? this.left : this.right,
            length: c.tentacleLength * T(),
          });
          tn.y = p.y + p.h / 2 - tn.h / 2;
        }
        // Drones.
        this.droneTimer -= dt;
        if (this.droneTimer <= 0) {
          this.droneTimer = c.droneEvery[ph];
          if (countAlive(world, function (e) { return e.type === "drone"; }) < c.maxDrones) {
            var dy = this.phase === 1 && p ? Math.min(this.y + 40, p.y - 6 * T()) : this.y + this.h;
            world.make("drone", this.x + this.w / 2 - 12, dy, { vx: 0, vy: 60 });
          }
        }
        if (this.phase < 3) {
          // Hangs at the top of the tower, watching.
          this.x = this.homeX + Math.sin(this.elapsed) * 20;
          this.y = this.homeY;
          return;
        }
        // Phase 3: drifts in a figure of eight and fires rings of orbs (with a gap to slip through).
        this.t3 += dt;
        var cx = (this.left + this.right) / 2 - this.w / 2;
        var span = (this.right - this.left) / 2 - 5 * T();
        this.x = cx + Math.sin(this.t3 * 0.5) * span;
        this.y = this.homeY + 5 * T() + Math.sin(this.t3) * 1.5 * T(); // low enough to stomp from the platforms
        this.ringTimer -= dt;
        if (this.ringTimer <= 0) {
          this.ringTimer = c.ringEvery;
          var gap = this.rings++ * 3;
          for (var i = 0; i < c.ringCount; i++) {
            if (i === gap % c.ringCount || i === (gap + 1) % c.ringCount) continue;
            var a = (i / c.ringCount) * Math.PI * 2 + this.rings * 0.3;
            shoot(world, {
              x: this.x + this.w / 2 - 6,
              y: this.y + this.h / 2 - 6,
              vx: Math.cos(a) * c.ringSpeed,
              vy: Math.sin(a) * c.ringSpeed,
              look: "orb",
              passThrough: true,
              life: 8,
            });
          }
        }
      },
      canBeStomped: function (p) {
        return this.phase === 3 && this.hurtTimer === 0 && this.state !== "broken" && overlaps(p, this);
      },
      // Once you reach the arena the camera stops following you and shows the whole arena,
      // so you can always see the core, the switches and the orbs.
      cameraY: function () {
        return this.phase >= 2 ? this.arenaY - 2 + T() - J.config.VIEW_HEIGHT : null;
      },
      // Where to land to hurt it right now (or null): used by the level-solving robot.
      stompTarget: function () {
        return this.phase === 3 && this.state !== "broken" ? { x: this.x + this.w / 2, y: this.y } : null;
      },
      onStomp: function (world) {
        this.hp--;
        this.hurtTimer = BOSS_NUMBERS.network.hurtTime;
        world.shake = 0.4;
        if (this.hp <= 0) this.beaten(world);
        return 560;
      },
      onTouch: function () {
        return this.phase === 3 && this.hurtTimer === 0 && this.state !== "broken" ? "die" : null;
      },
      hurts: function (p) {
        return this.phase === 3 && this.state !== "broken" && overlaps(p, this);
      },
      switchesOn: function () {
        return this.world
          ? this.world.entities.filter(function (e) {
              return e.type === "switch" && e.state === "on";
            }).length
          : 0;
      },
      hud: function () {
        if (this.phase === 1) return { label: this.name + ": climb the tower!", fraction: 1, segments: 1 };
        if (this.phase === 2) return { label: this.name + ": step on the switches (" + this.switchesOn() + "/4)", fraction: 1 - this.switchesOn() / 4, segments: 4 };
        return { label: this.name, fraction: this.hp / this.maxHp, segments: this.maxHp };
      },
      progress: function () {
        if (this.state === "broken") return 1000;
        if (this.phase === 1) return 0;
        if (this.phase === 2) return 100 + this.switchesOn() * 10;
        return 200 + (this.maxHp - this.hp) * 20;
      },
    }
  );

  // ---------- Oncoming train (World 2) ----------
  // A marker you place on a track. When John Henry reaches it, a horn sounds (a warning flashes at the
  // right edge of the screen) and a train comes roaring down the track from the right. It can't be
  // stopped or stomped, and getting hit is the end: climb onto a platform above the track before it arrives.
  var TRAIN = { trigger: 1, warnTime: 1.6, speed: 560, cars: 3, carLength: 5, height: 80 };
  function TrainTrigger(o) {
    this.type = "train";
    this.x = o.x * T();
    this.y = (o.y + 1) * T() - TRAIN.height; // top of the train
    this.w = T();
    this.h = TRAIN.height;
    this.bottom = (o.y + 1) * T();
    this.state = "waiting"; // waiting -> warning -> passed
    this.timer = 0;
  }
  TrainTrigger.prototype.update = function (dt, world) {
    var p = world.player;
    if (this.state === "waiting" && p && !p.dead && p.x + p.w >= this.x - TRAIN.trigger * T()) {
      this.state = "warning";
      this.timer = TRAIN.warnTime;
    } else if (this.state === "warning") {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = "passed";
        var startX = (p ? p.x : this.x) + J.config.VIEW_WIDTH;
        world.make("oncoming", startX, this.y, {
          w: TRAIN.cars * TRAIN.carLength * T(),
          h: TRAIN.height,
          vx: -TRAIN.speed,
        });
      }
    }
  };
  TrainTrigger.prototype.solid = function () {
    return null;
  };
  TrainTrigger.prototype.hurts = function () {
    return false;
  };
  function OncomingTrain() {
    this.type = "oncoming";
    this.temporary = true;
    this.state = "alive";
    this.vx = -TRAIN.speed;
    this.life = 9;
    this.cars = TRAIN.cars;
  }
  OncomingTrain.prototype.update = function (dt) {
    this.x += this.vx * dt;
    this.life -= dt;
    if (this.life <= 0) this.state = "gone";
  };
  OncomingTrain.prototype.solid = function () {
    return null;
  };
  OncomingTrain.prototype.hurts = function (p) {
    return this.state === "alive" && overlaps(p, this);
  };
  OncomingTrain.prototype.canBeStomped = function () {
    return false;
  };
  OncomingTrain.prototype.onStomp = function () {
    return 0;
  };
  OncomingTrain.prototype.onTouch = function () {
    return "fatal";
  };

  // ---------- Falling tree (World 3) ----------
  // A tall tree the loggers have half cut through. When John Henry comes near it creaks and shakes
  // ("TIMBER!"), then topples over in its direction (left or right). Getting hit while it falls costs
  // a heart. Once it's down, the trunk is a log you can jump over or stand on.
  var TREE = { height: 6, trigger: 5, creakTime: 1.0, fallAccel: 7, logHeight: 22 };
  function FallingTree(o) {
    this.type = "fallingtree";
    this.dirX = o.dir === "right" ? 1 : -1;
    this.pivotX = o.x * T() + T() / 2;
    this.baseY = (o.y + 1) * T();
    this.length = TREE.height * T();
    this.angle = 0; // 0 = standing up, PI/2 = lying down
    this.spin = 0;
    this.state = "standing"; // standing -> creaking -> falling -> down
    this.timer = 0;
    this.ghost = false;
    this.setBox();
  }
  FallingTree.prototype.setBox = function () {
    // A box around the whole tree (used for drawing and the rough "is it near?" check).
    this.x = this.pivotX - this.length - 30;
    this.y = this.baseY - this.length - 30;
    this.w = 2 * (this.length + 30);
    this.h = this.length + 30;
  };
  FallingTree.prototype.tip = function () {
    return {
      x: this.pivotX + Math.sin(this.angle) * this.length * this.dirX,
      y: this.baseY - Math.cos(this.angle) * this.length,
    };
  };
  FallingTree.prototype.logBox = function () {
    var x0 = this.dirX < 0 ? this.pivotX - this.length + T() : this.pivotX - 8;
    return { x: x0, y: this.baseY - TREE.logHeight, w: this.length - T() + 8, h: TREE.logHeight };
  };
  FallingTree.prototype.update = function (dt, world) {
    var p = world.player;
    if (this.state === "standing") {
      if (p && !p.dead && Math.abs(p.x + p.w / 2 - this.pivotX) < TREE.trigger * T() && p.y + p.h > this.baseY - this.length) {
        this.state = "creaking";
        this.timer = TREE.creakTime;
      }
    } else if (this.state === "creaking") {
      this.timer -= dt;
      if (this.timer <= 0) this.state = "falling";
    } else if (this.state === "falling") {
      this.spin += TREE.fallAccel * dt;
      this.angle = Math.min(Math.PI / 2, this.angle + this.spin * dt);
      if (this.angle >= Math.PI / 2) {
        this.state = "down";
        world.shake = Math.max(world.shake || 0, 0.3);
        // Don't trap John Henry inside the log if he's standing where it landed.
        this.ghost = !!(p && overlaps(p, this.logBox()));
      }
    } else if (this.state === "down" && this.ghost) {
      if (!p || p.dead || !overlaps(p, this.logBox())) this.ghost = false;
    }
  };
  FallingTree.prototype.solid = function () {
    return this.state === "down" && !this.ghost ? this.logBox() : null;
  };
  FallingTree.prototype.hurts = function (p) {
    if (this.state !== "falling") return false;
    // Check points along the trunk, and the leafy top.
    var tip = this.tip();
    var grow = { x: p.x - 8, y: p.y - 8, w: p.w + 16, h: p.h + 16 };
    for (var i = 2; i <= 12; i++) {
      var f = i / 12;
      var px = this.pivotX + (tip.x - this.pivotX) * f,
        py = this.baseY + (tip.y - this.baseY) * f;
      if (px >= grow.x && px <= grow.x + grow.w && py >= grow.y && py <= grow.y + grow.h) return true;
    }
    return false;
  };
  FallingTree.prototype.canBeStomped = function () {
    return false;
  };
  FallingTree.prototype.onStomp = function () {
    return 0;
  };
  FallingTree.prototype.onTouch = function () {
    return this.state === "falling" ? "die" : null;
  };

  // ---------- Buzz bit (enemy) ----------
  // A little drone with a spinning saw blade hanging under it. It flies back and forth along a path
  // (set like a moving platform's in the editor). Touch the blade and it hurts; land on the drone
  // on top to knock it out of the air.
  var BUZZ = { speed: 80, bounce: 520 };
  function BuzzBit(o) {
    this.type = "buzzbit";
    this.ax = o.x * T() + 2;
    this.ay = o.y * T();
    this.bx = (o.toX !== undefined ? o.toX : o.x + 4) * T() + 2;
    this.by = (o.toY !== undefined ? o.toY : o.y) * T();
    this.x = this.ax;
    this.y = this.ay;
    this.w = 28;
    this.h = 32;
    this.t = 0;
    this.vx = 0;
    this.vy = 0;
    this.state = "alive";
    this.timer = 0;
    var dist = Math.hypot(this.bx - this.ax, this.by - this.ay);
    this.period = Math.max(1, (2 * dist) / BUZZ.speed);
  }
  BuzzBit.prototype.update = function (dt, world) {
    if (this.state === "falling") {
      this.vy += 1400 * dt;
      this.y += this.vy * dt;
      if (this.y > world.level.height * T() + 64) this.state = "gone";
      return;
    }
    if (this.state !== "alive") return;
    this.t += dt;
    // Smooth back-and-forth between the two ends of its path, with a little bob.
    var f = 0.5 - 0.5 * Math.cos((this.t / this.period) * Math.PI * 2);
    var ox = this.x;
    this.x = this.ax + (this.bx - this.ax) * f;
    this.y = this.ay + (this.by - this.ay) * f + Math.sin(this.t * 4) * 3;
    this.vx = (this.x - ox) / dt;
  };
  BuzzBit.prototype.solid = function () {
    return null;
  };
  BuzzBit.prototype.hurts = function (p) {
    return this.state === "alive" && overlaps(p, this);
  };
  BuzzBit.prototype.canBeStomped = function (p) {
    return this.state === "alive" && p.y + p.h <= this.y + 14;
  };
  BuzzBit.prototype.onStomp = function (world) {
    this.state = "falling";
    this.vy = -100;
    world.kills++;
    return BUZZ.bounce;
  };
  BuzzBit.prototype.onTouch = function () {
    return this.state === "alive" ? "die" : null;
  };

  // ---------- Gear (World 4) ----------
  // A huge spinning cog. Touching its teeth kills outright, hearts or not. If you give it a path
  // in the editor it rolls back and forth along it.
  var GEAR = { radius: 30, speed: 70, spin: 2.5 };
  function Gear(o) {
    this.type = "gear";
    this.w = 2 * T();
    this.h = 2 * T();
    this.ax = o.x * T();
    this.ay = o.y * T();
    this.bx = (o.toX !== undefined ? o.toX : o.x) * T();
    this.by = (o.toY !== undefined ? o.toY : o.y) * T();
    this.x = this.ax;
    this.y = this.ay;
    this.t = 0;
    this.angle = 0;
    var dist = Math.hypot(this.bx - this.ax, this.by - this.ay);
    this.period = dist > 0 ? (2 * dist) / GEAR.speed : 0;
    this.state = "alive";
  }
  Gear.prototype.update = function (dt) {
    this.t += dt;
    this.angle += GEAR.spin * dt;
    if (this.period) {
      var f = 0.5 - 0.5 * Math.cos((this.t / this.period) * Math.PI * 2);
      this.x = this.ax + (this.bx - this.ax) * f;
      this.y = this.ay + (this.by - this.ay) * f;
    }
  };
  Gear.prototype.solid = function () {
    return null;
  };
  Gear.prototype.hurts = function (p) {
    // circle (the gear) against box (the player)
    var cx = this.x + this.w / 2,
      cy = this.y + this.h / 2;
    var nx = Math.max(p.x, Math.min(cx, p.x + p.w)),
      ny = Math.max(p.y, Math.min(cy, p.y + p.h));
    return (nx - cx) * (nx - cx) + (ny - cy) * (ny - cy) < GEAR.radius * GEAR.radius;
  };
  Gear.prototype.canBeStomped = function () {
    return false;
  };
  Gear.prototype.onStomp = function () {
    return 0;
  };
  Gear.prototype.onTouch = function () {
    return "fatal";
  };

  // ---------- Lights out / lights on (World 4) ----------
  // Invisible markers. Whichever marker John Henry passed last decides: past a "lights out" the
  // factory goes dark (only a small circle of light around him), past a "lights on" the lights return.
  // The darkness is only a picture: it changes nothing about the rules.
  function LightsTrigger(o) {
    this.type = o.type;
    this.x = o.x * T();
    this.y = o.y * T();
    this.w = T();
    this.h = T();
    this.state = "idle";
  }
  LightsTrigger.prototype.update = function (dt, world) {
    if (world.lightsStamp === world.time) return; // the first marker does the work for all of them
    world.lightsStamp = world.time;
    var p = world.player;
    if (!p) return;
    var last = null;
    world.entities.forEach(function (e) {
      if ((e.type === "lightsout" || e.type === "lightson") && e.x <= p.x + p.w / 2 && (!last || e.x > last.x)) last = e;
    });
    var target = last && last.type === "lightsout" ? 1 : 0;
    if (world.darkTarget !== target) {
      world.darkTarget = target;
      world.flicker = target ? 1.2 : 0.3; // the lights stutter before they die
    }
    world.flicker = Math.max(0, (world.flicker || 0) - dt);
    var d = world.dark || 0;
    if (world.flicker > 0 && target) d = Math.sin(world.time * 40) > 0.3 ? 0.9 : 0.1;
    else d += (target - d) * Math.min(1, dt * 4);
    world.dark = d;
  };
  LightsTrigger.prototype.solid = function () {
    return null;
  };
  LightsTrigger.prototype.hurts = function () {
    return false;
  };

  var BOSS_TYPES = { ceo: TechCeo, drill: SteamDrill, cutter: ClearCutter, king: MachineKing, network: TheNetwork };

  // Hook everything into world.js.
  var C = J.world.CONSTRUCTORS;
  C.shot = Shot;
  C.drone = Drone;
  C.tentacle = Tentacle;
  C.switch = Switch;
  C.gputhrower = GpuThrower;
  C.spikethrower = SpikeThrower;
  C.hammerthrower = HammerThrower;
  C.stomper = Stomper;
  C.train = TrainTrigger;
  C.fallingtree = FallingTree;
  C.buzzbit = BuzzBit;
  C.gear = Gear;
  C.lightsout = LightsTrigger;
  C.lightson = LightsTrigger;
  C.oncoming = OncomingTrain;
  C.boss = function (o, level, world) {
    var kind = BOSSES[level.theme] || BOSSES.classic;
    var b = new BOSS_TYPES[kind.look](o, level, world, kind);
    b.world = world; // so the HUD can read the kill count and switches
    return b;
  };

  J.world.BOSSES = BOSSES;
  J.world.BOSS_NUMBERS = BOSS_NUMBERS;
  J.world.TRAIN = TRAIN;
  J.world.TREE = TREE;
  J.world.BUZZ = BUZZ;
  J.world.GEAR = GEAR;
})();
