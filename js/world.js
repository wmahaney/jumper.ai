// world.js
// The obstacles that move or change during play: flame jets, fire bars, moving platforms,
// crumbling blocks, crushers and AI robot enemies.
//
// Each obstacle is an "entity": a small object that remembers its own state
// (where it is, whether it is on or off...) and has these functions:
//   update(dt, world)   move / change state, once every physics step
//   solid()             the box the player can stand on or bump into, or null
//   hurts(player)       true if it is touching the player in a deadly way
//
// The numbers that control obstacles are in OBSTACLES below.
// Nothing in this file draws anything; drawing is in render.js (drawEntity).

var Jumper = (globalThis.Jumper = globalThis.Jumper || {});

(function () {
  var T = function () {
    return Jumper.config.TILE_SIZE;
  };
  var overlaps = function (a, b) {
    return Jumper.physics.overlaps(a, b);
  };

  var OBSTACLES = {
    flameJet: { length: 3, period: 3.0, warnTime: 0.5, onTime: 1.2 }, // seconds; length in tiles
    fireBar: { balls: 6, spacing: 14, ballRadius: 7, speed: 1.6 }, // speed in turns... radians per second
    platform: { speed: 90, pause: 0.4, height: 14 },
    crumble: { shakeTime: 0.45, respawnTime: 3.0 },
    crusher: { shakeTime: 0.25, fallAccel: 3000, maxFallSpeed: 1200, waitTime: 1.0, riseSpeed: 100, cooldown: 0.6 },
    enemy: { speed: 60, width: 26, height: 22, stompBounce: 480 }, // sweeper bot
    servitor: { speed: 45, width: 24, height: 30, stunnedHeight: 16, stunTime: 4, slideSpeed: 420, kickGrace: 0.25 },
    // Shared boss numbers. Each world's boss changes some of these in BOSSES below.
    boss: { width: 60, height: 60, hurtTime: 1.0, windupTime: 0.7, dizzyTime: 1.6, boltSpeed: 220, boltWidth: 18, boltHeight: 10 },
  };

  // The bosses, one per world (picked by the level's theme). PLACEHOLDERS: they all share the same
  // simple pattern (see Boss below), so each one can be given its own moves later.
  //   hp          = how many stomps it takes
  //   walkSpeed   = speed while it patrols
  //   chargeSpeed = speed of its charge (it rams the wall and gets dizzy: that's your chance)
  //   walkTime    = seconds of patrolling between charges
  //   boltEvery   = seconds between the low energy bolts it fires along the floor (0 = never)
  //   look        = which drawing render.js uses for it (drawBoss)
  var BOSSES = {
    desert: { name: "The Tech CEO", look: "ceo", hp: 3, walkSpeed: 70, chargeSpeed: 300, walkTime: 2.6, boltEvery: 0 },
    canyon: { name: "The Machine", look: "drill", hp: 3, walkSpeed: 80, chargeSpeed: 330, walkTime: 2.4, boltEvery: 3.2 },
    jungle: { name: "The Clear-Cutter", look: "cutter", hp: 4, walkSpeed: 90, chargeSpeed: 350, walkTime: 2.2, boltEvery: 2.8 },
    factory: { name: "The Machine King", look: "king", hp: 4, walkSpeed: 100, chargeSpeed: 380, walkTime: 2.0, boltEvery: 2.4 },
    machine: { name: "The Network", look: "network", hp: 5, walkSpeed: 110, chargeSpeed: 410, walkTime: 1.8, boltEvery: 2.0 },
  };
  BOSSES.classic = BOSSES.desert;

  var DIR_VECTORS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  // ---------- Flame jet ----------
  // A nozzle block that shoots fire in one direction: a short warning puff, then a long flame, then off.
  function FlameJet(o) {
    this.type = "flamejet";
    this.tx = o.x;
    this.ty = o.y;
    this.dir = o.dir || "up";
    this.x = o.x * T();
    this.y = o.y * T();
    this.w = T();
    this.h = T();
    this.phase = "off";
  }
  FlameJet.prototype.update = function (dt, world) {
    var c = OBSTACLES.flameJet;
    var t = world.time % c.period;
    this.phase = t < c.warnTime ? "warn" : t < c.warnTime + c.onTime ? "on" : "off";
  };
  FlameJet.prototype.solid = function () {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  };
  // The area the flame covers, stopping early if a solid block is in the way.
  FlameJet.prototype.flameBox = function (level) {
    var d = DIR_VECTORS[this.dir];
    var len = 0;
    for (var i = 1; i <= OBSTACLES.flameJet.length; i++) {
      if (Jumper.physics.isSolidTile(level, this.tx + d[0] * i, this.ty + d[1] * i)) break;
      len = i;
    }
    var s = T(),
      inset = 6;
    if (len === 0) return null;
    if (this.dir === "up") return { x: this.x + inset, y: this.y - len * s, w: s - 2 * inset, h: len * s };
    if (this.dir === "down") return { x: this.x + inset, y: this.y + s, w: s - 2 * inset, h: len * s };
    if (this.dir === "left") return { x: this.x - len * s, y: this.y + inset, w: len * s, h: s - 2 * inset };
    return { x: this.x + s, y: this.y + inset, w: len * s, h: s - 2 * inset };
  };
  FlameJet.prototype.hurts = function (p, world) {
    if (this.phase !== "on") return false;
    var box = this.flameBox(world.level);
    return !!box && overlaps(p, box);
  };

  // ---------- Fire bar ----------
  // A solid block with a line of fireballs spinning around it (clockwise).
  function FireBar(o) {
    this.type = "firebar";
    this.x = o.x * T();
    this.y = o.y * T();
    this.w = T();
    this.h = T();
    this.angle = 0;
  }
  FireBar.prototype.update = function (dt) {
    this.angle += OBSTACLES.fireBar.speed * dt;
  };
  FireBar.prototype.solid = function () {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  };
  // Centres of the fireballs.
  FireBar.prototype.balls = function () {
    var c = OBSTACLES.fireBar;
    var cx = this.x + this.w / 2,
      cy = this.y + this.h / 2;
    var out = [];
    for (var i = 1; i <= c.balls; i++) {
      out.push({ x: cx + Math.cos(this.angle) * i * c.spacing, y: cy + Math.sin(this.angle) * i * c.spacing });
    }
    return out;
  };
  FireBar.prototype.hurts = function (p) {
    var r = OBSTACLES.fireBar.ballRadius;
    return this.balls().some(function (b) {
      // Closest point of the player's box to the ball centre, then check the distance.
      var nx = Math.max(p.x + 2, Math.min(b.x, p.x + p.w - 2));
      var ny = Math.max(p.y + 2, Math.min(b.y, p.y + p.h - 2));
      return (nx - b.x) * (nx - b.x) + (ny - b.y) * (ny - b.y) < r * r;
    });
  };

  // ---------- Moving platform ----------
  // Travels in a straight line between its start tile and its end tile, pausing at each end.
  // You can stand on it and jump up through it, like a one-way platform.
  function Platform(o) {
    this.type = "platform";
    this.w = 3 * T();
    this.h = OBSTACLES.platform.height;
    this.ax = o.x * T();
    this.ay = o.y * T();
    this.bx = (o.toX !== undefined ? o.toX : o.x) * T();
    this.by = (o.toY !== undefined ? o.toY : o.y) * T();
    this.x = this.ax;
    this.y = this.ay;
    this.dx = 0;
    this.dy = 0;
    this.length = Math.hypot(this.bx - this.ax, this.by - this.ay);
    this.dist = 0; // how far along the path we are
    this.forward = true;
    this.pauseTimer = OBSTACLES.platform.pause;
  }
  Platform.prototype.update = function (dt) {
    var oldX = this.x,
      oldY = this.y;
    if (this.length > 0) {
      if (this.pauseTimer > 0) {
        this.pauseTimer -= dt;
      } else {
        this.dist += (this.forward ? 1 : -1) * OBSTACLES.platform.speed * dt;
        if (this.dist >= this.length || this.dist <= 0) {
          this.dist = Math.max(0, Math.min(this.length, this.dist));
          this.forward = !this.forward;
          this.pauseTimer = OBSTACLES.platform.pause;
        }
      }
      var k = this.dist / this.length;
      this.x = this.ax + (this.bx - this.ax) * k;
      this.y = this.ay + (this.by - this.ay) * k;
    }
    this.dx = this.x - oldX;
    this.dy = this.y - oldY;
  };
  Platform.prototype.solid = function () {
    return { x: this.x, y: this.y, w: this.w, h: this.h, oneWay: true };
  };
  Platform.prototype.hurts = function () {
    return false;
  };

  // ---------- Crumbling block ----------
  // Solid until you stand on it. Then it shakes, falls away, and comes back a few seconds later.
  function Crumble(o) {
    this.type = "crumble";
    this.homeY = o.y * T();
    this.x = o.x * T();
    this.y = this.homeY;
    this.w = T();
    this.h = T();
    this.state = "idle"; // idle -> shaking -> falling -> (back to) idle
    this.timer = 0;
    this.vy = 0;
  }
  Crumble.prototype.update = function (dt, world) {
    var c = OBSTACLES.crumble;
    var p = world.player;
    if (this.state === "idle") {
      if (p && p.groundSolid && p.groundSolid.entity === this) {
        this.state = "shaking";
        this.timer = c.shakeTime;
      }
    } else if (this.state === "shaking") {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = "falling";
        this.timer = c.respawnTime;
        this.vy = 0;
      }
    } else if (this.state === "falling") {
      this.vy = Math.min(this.vy + Jumper.config.physics.gravity * dt, 900);
      this.y += this.vy * dt;
      this.timer -= dt;
      var home = { x: this.x, y: this.homeY, w: this.w, h: this.h };
      if (this.timer <= 0 && !(p && overlaps(p, home))) {
        this.state = "idle";
        this.y = this.homeY;
      }
    }
  };
  Crumble.prototype.solid = function () {
    return this.state === "falling" ? null : { x: this.x, y: this.y, w: this.w, h: this.h };
  };
  Crumble.prototype.hurts = function () {
    return false;
  };

  // ---------- Crusher ----------
  // A heavy 2x2 block. When you walk underneath, it shakes, slams down, waits, and slowly rises.
  function Crusher(o) {
    this.type = "crusher";
    this.x = o.x * T();
    this.homeY = o.y * T();
    this.y = this.homeY;
    this.w = 2 * T();
    this.h = 2 * T();
    this.vy = 0;
    this.dx = 0;
    this.dy = 0;
    this.state = "idle"; // idle -> shaking -> falling -> waiting -> rising -> cooldown -> idle
    this.timer = 0;
  }
  Crusher.prototype.update = function (dt, world) {
    var c = OBSTACLES.crusher;
    var p = world.player;
    var oldY = this.y;
    if (this.state === "idle") {
      var below = p && !p.dead && p.x + p.w > this.x + 2 && p.x < this.x + this.w - 2 && p.y >= this.y + this.h - 1;
      if (below && this.clearPathTo(p, world.level)) {
        this.state = "shaking";
        this.timer = c.shakeTime;
      }
    } else if (this.state === "shaking") {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = "falling";
        this.vy = 0;
      }
    } else if (this.state === "falling") {
      this.vy = Math.min(this.vy + c.fallAccel * dt, c.maxFallSpeed);
      var hit = Jumper.physics.moveY(this, world.level, dt, true, []);
      if (hit.tile || this.y > world.level.height * T()) {
        this.state = "waiting";
        this.timer = c.waitTime;
        world.shake = Math.max(world.shake || 0, 0.25);
      }
    } else if (this.state === "waiting") {
      this.timer -= dt;
      if (this.timer <= 0) this.state = "rising";
    } else if (this.state === "rising") {
      this.y = Math.max(this.homeY, this.y - c.riseSpeed * dt);
      if (this.y === this.homeY) {
        this.state = "cooldown";
        this.timer = c.cooldown;
      }
    } else if (this.state === "cooldown") {
      this.timer -= dt;
      if (this.timer <= 0) this.state = "idle";
    }
    this.dx = 0;
    this.dy = this.y - oldY;
  };
  // Only drop if no solid block is between the crusher and the player.
  Crusher.prototype.clearPathTo = function (p, level) {
    var s = T();
    var fromRow = Math.floor((this.y + this.h) / s);
    var toRow = Math.floor((p.y + p.h - 1) / s);
    var cols = [Math.floor(this.x / s), Math.floor((this.x + this.w - 1) / s)];
    for (var ty = fromRow; ty <= toRow; ty++) {
      for (var tx = cols[0]; tx <= cols[1]; tx++) if (Jumper.physics.isSolidTile(level, tx, ty)) return false;
    }
    return true;
  };
  Crusher.prototype.solid = function () {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  };
  Crusher.prototype.hurts = function (p) {
    return this.state === "falling" && overlaps(p, this);
  };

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
        } else if (e.type === "servitor" && e.state !== "gone") {
          e.state = "gone";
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

  // ---------- Boss ----------
  // A big robot guarding the data center. Its pattern (the same for every boss, for now):
  //   1. "walk":   patrols toward John Henry, now and then firing a low bolt along the floor (jump it).
  //   2. "windup": stops and shakes for a moment...
  //   3. "charge": ...then rams across the arena until it hits a wall,
  //   4. "dizzy":  and stands there stunned. Jump on its head!
  // Each stomp takes one hit point; after a stomp it flashes and can't be hurt for a moment.
  // Touching it any other way kills you. When its hit points run out it blows up, and
  // John Henry gets to smash the data center (game.js sees world.bossDefeated).
  function Boss(o, level) {
    var c = OBSTACLES.boss;
    var kind = BOSSES[(level && level.theme) || "classic"] || BOSSES.classic;
    this.type = "boss";
    this.kind = kind;
    this.name = kind.name;
    this.maxHp = kind.hp;
    this.hp = kind.hp;
    this.w = c.width;
    this.h = c.height;
    this.x = o.x * T() + (2 * T() - this.w) / 2;
    this.y = (o.y + 2) * T() - this.h;
    this.vx = 0;
    this.vy = 0;
    this.facing = -1;
    this.state = "walk"; // walk -> windup -> charge -> dizzy -> walk ...  (hp 0: "broken")
    this.timer = kind.walkTime;
    this.hurtTimer = 0; // flashing after a hit: can't be hurt (and doesn't hurt you)
    this.boltTimer = kind.boltEvery;
    this.bolts = [];
  }
  Boss.prototype.update = function (dt, world) {
    var c = OBSTACLES.boss;
    var k = this.kind;
    var p = world.player;
    var level = world.level;
    this.hurtTimer = Math.max(0, this.hurtTimer - dt);

    // Bolts fly straight along the floor until they hit a wall.
    this.bolts = this.bolts.filter(function (b) {
      b.x += b.vx * dt;
      var tx = Math.floor((b.vx > 0 ? b.x + b.w : b.x) / T());
      return !Jumper.physics.isSolidTile(level, tx, Math.floor((b.y + b.h / 2) / T()));
    });

    if (this.state === "broken") {
      this.timer -= dt;
      return;
    }
    var towardPlayer = p && p.x + p.w / 2 < this.x + this.w / 2 ? -1 : 1;
    if (this.state === "walk") {
      this.facing = towardPlayer;
      this.vx = this.facing * k.walkSpeed;
      this.timer -= dt;
      if (k.boltEvery > 0) {
        this.boltTimer -= dt;
        if (this.boltTimer <= 0) {
          this.boltTimer = k.boltEvery;
          this.bolts.push({
            x: this.facing > 0 ? this.x + this.w : this.x - c.boltWidth,
            y: this.y + this.h - c.boltHeight - 6,
            w: c.boltWidth,
            h: c.boltHeight,
            vx: this.facing * c.boltSpeed,
          });
        }
      }
      if (this.timer <= 0) {
        this.state = "windup";
        this.timer = c.windupTime;
      }
    } else if (this.state === "windup") {
      this.vx = 0;
      this.facing = towardPlayer;
      this.timer -= dt;
      if (this.timer <= 0) this.state = "charge";
    } else if (this.state === "charge") {
      this.vx = this.facing * k.chargeSpeed;
    } else if (this.state === "dizzy") {
      this.vx = 0;
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = "walk";
        this.timer = k.walkTime;
      }
    }

    this.vy = Math.min(this.vy + Jumper.config.physics.gravity * dt, Jumper.config.physics.maxFallSpeed);
    var dir = this.vx < 0 ? -1 : 1;
    var hitWall = Jumper.physics.moveX(this, level, dt, []);
    Jumper.physics.moveY(this, level, dt, false, []);
    if (hitWall && this.state === "charge") {
      this.state = "dizzy";
      this.timer = c.dizzyTime;
      this.facing = -dir;
      world.shake = Math.max(world.shake || 0, 0.3);
    }
  };
  // Called when John Henry lands on its head.
  Boss.prototype.stomp = function (world) {
    if (this.hurtTimer > 0 || this.state === "broken") return false;
    this.hp--;
    this.hurtTimer = OBSTACLES.boss.hurtTime;
    this.bolts = [];
    if (this.hp <= 0) {
      this.state = "broken";
      this.timer = 1.2;
      this.vx = 0;
      world.bossDefeated = true;
      world.shake = 0.6;
    } else {
      // Angry now: skip straight to the next charge.
      this.state = "windup";
      this.timer = OBSTACLES.boss.windupTime;
    }
    return true;
  };
  Boss.prototype.solid = function () {
    return null;
  };
  Boss.prototype.hurts = function (p) {
    if (this.bolts.some(function (b) { return overlaps(p, b); })) return true;
    if (this.state === "broken" || this.hurtTimer > 0) return false;
    return overlaps(p, this);
  };

  // Is there ground just ahead of a walker's front foot? (So it can turn around at ledges.)
  function groundAhead(body, level, dir, landing) {
    var s = T();
    var footX = dir > 0 ? body.x + body.w + 1 : body.x - 1;
    var t = Jumper.tiles.get(Jumper.level.getTile(level, Math.floor(footX / s), Math.floor((body.y + body.h + 1) / s)));
    if (t.solid || t.oneWay) return true;
    return !!(landing.solid && footX >= landing.solid.x && footX <= landing.solid.x + landing.solid.w);
  }

  var CONSTRUCTORS = {
    flamejet: FlameJet,
    firebar: FireBar,
    platform: Platform,
    crumble: Crumble,
    crusher: Crusher,
    enemy: Enemy,
    servitor: Servitor,
    boss: Boss,
  };

  // ---------- The world: all entities together ----------

  function createWorld(level) {
    var world = {
      level: level,
      time: 0,
      shake: 0,
      player: null,
      entities: [],
    };
    level.objects.forEach(function (o) {
      if (CONSTRUCTORS[o.type]) world.entities.push(new CONSTRUCTORS[o.type](o, level));
    });

    // Boxes the player collides with this step. Each remembers which entity it belongs to.
    world.solidsExcept = function (skip) {
      var out = [];
      world.entities.forEach(function (e) {
        if (e === skip) return;
        var s = e.solid();
        if (s) {
          s.entity = e;
          out.push(s);
        }
      });
      return out;
    };
    world.solids = function () {
      return world.solidsExcept(null);
    };

    // Move every entity, then carry the player along if they are standing on something that moved.
    world.update = function (dt, player) {
      world.time += dt;
      world.player = player;
      if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
      world.entities.forEach(function (e) {
        e.update(dt, world);
      });
      if (player && player.groundSolid) {
        var e = player.groundSolid.entity;
        if (e && (e.dx || e.dy)) {
          player.x += e.dx || 0;
          player.y += e.dy || 0;
        }
      }
    };

    // Check the player against every entity after the player has moved.
    // prevBottom = where the player's feet were before this step (to tell a stomp from a bump).
    // Returns "die", "stomp" or null.
    world.interact = function (player, prevBottom) {
      var result = null;
      for (var i = 0; i < world.entities.length; i++) {
        var e = world.entities[i];
        if (!e.hurts(player, world)) continue;
        var fromAbove = player.vy > 0 && prevBottom <= e.y + 8;
        if (e.type === "servitor") {
          if (fromAbove && e.state !== "stunned") {
            e.stun(); // stomp a walking or sliding servitor: it folds up
            player.vy = -OBSTACLES.enemy.stompBounce;
            player.jumpCutAvailable = true;
            result = "stomp";
          } else if (e.state === "stunned") {
            // Kick it away from John Henry.
            // Kick it away from John Henry (straight on top: the way he's facing).
            var diff = e.x + e.w / 2 - (player.x + player.w / 2);
            e.kick(Math.abs(diff) < 3 ? player.facing : diff > 0 ? 1 : -1);
            if (fromAbove) {
              player.vy = -OBSTACLES.enemy.stompBounce * 0.7;
              player.jumpCutAvailable = true;
            }
            result = result || "kick";
          } else if (e.state === "sliding" && e.graceTimer > 0) {
            // just kicked: no harm
          } else {
            return "die";
          }
          continue;
        }
        if (e.type === "boss") {
          var onBody = e.state !== "broken" && e.hurtTimer === 0 && overlaps(player, e);
          if (onBody && fromAbove) {
            e.stomp(world);
            player.vy = -OBSTACLES.enemy.stompBounce * 1.1;
            player.jumpCutAvailable = true;
            result = "stomp";
            continue;
          }
          return "die";
        }
        if (e.type === "enemy" && fromAbove) {
          e.state = "squashed";
          e.timer = 0.4;
          player.vy = -OBSTACLES.enemy.stompBounce;
          player.jumpCutAvailable = true; // hold jump for a higher bounce, tap for a small one
          result = "stomp";
          continue;
        }
        return "die";
      }
      return result;
    };

    // The boss of this level, if it has one.
    world.boss = null;
    world.entities.forEach(function (e) {
      if (e.type === "boss") world.boss = e;
    });

    // One full step of play for the player: obstacles move, the player moves, then we check
    // what the player touched. The game (game.js) and the automated level checks (tests/) both
    // use this, so the checks play by exactly the same rules as you do.
    // Returns "die" if the player died this step, otherwise null.
    world.playStep = function (player, input, dt) {
      world.update(dt, player);
      if (world.interact(player, player.y + player.h) === "die") return "die";
      var prevBottom = player.y + player.h;
      var events = Jumper.physics.step(player, world.level, input, dt, world.solids());
      if (events.indexOf("die") >= 0) return "die";
      if (world.interact(player, prevBottom) === "die") return "die";
      return null;
    };

    return world;
  }

  Jumper.world = { OBSTACLES: OBSTACLES, BOSSES: BOSSES, create: createWorld };
})();
