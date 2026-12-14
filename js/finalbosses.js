// finalbosses.js
// The last two bosses. They use the same pieces as the five world bosses in bosses.js.
//
//   THE BRAIN (World 6, theme "core"). Three phases:
//     1. It floats in a glass tube, firing a slow spiral of orbs and bursts of aimed bolts.
//        Step on all 4 switches to shatter the tube.
//     2. It flies around the arena firing missiles while drones cross the room. Stomp it 3 times.
//        (You can bounce off the drones to reach it.)
//     3. Meltdown. The exit opens and a wall of fire spreads from The Brain: run for the end marker
//        while rubble falls from the ceiling. Reaching the marker wins the fight.
//     Dying in phase 1 or 2 starts the fight again. Dying in phase 3 restarts the escape.
//
//   SATAIN (bonus world Heaven, theme "heavengate"). He can't be stomped. Glowing "Humanity" lights
//     appear around the arena one at a time: collect 9 to charge the laser. Every 3 you collect, the
//     laser fires at him, and he gets faster and nastier. He throws pitchforks (aimed at you, more
//     at once later on) and breathes a long line of fire along the row he's on.
//
// All the numbers are in FINAL_NUMBERS. What they look like is in render.js (drawBoss).

var Jumper = (globalThis.Jumper = globalThis.Jumper || {});

(function () {
  var J = Jumper;
  var K = J.bossKit;
  var E = J.enemies;
  var T = E.T,
    overlaps = E.overlaps,
    shoot = E.shoot,
    dirFrom = E.dirFrom,
    playerCenter = E.playerCenter;

  var FINAL_NUMBERS = {
    brain: {
      arenaHalfWidth: 16, // the arena reaches this many tiles left and right of The Brain's start
      spiralEvery: 0.26, spiralStep: 0.4, spiralSpeed: 115, spiralArms: 3, // phase 1: the spiral of orbs
      aimedEvery: 2.2, aimedSpeed: 230, aimedSpread: 0.22, aimedCount: 5, // phase 1: bursts of bolts at you
      p1MissileEvery: 4.5, // phase 1: a homing missile now and then
      hp: 3, hurtTime: 1.6,
      missileEvery: 1.5, missileWarn: 0.7, missileSpeed: 320, // phase 2
      missileTurn: 1.6, missileHoming: 1.4, // how hard missiles turn toward you, and for how long (both phases)
      crossEvery: 1.6, crossSpeed: 180, crossHeights: [2.4, 4.6, 3.4, 1.2], // phase 2: drones crossing (tiles above the floor)
      ringEvery: 3.2, ringCount: 10, ringSpeed: 120, // phase 2: rings of orbs (with a gap to slip through)
      blastDelay: 1.8, blastSpeed: 205, // phase 3: the wall of fire
      debrisEvery: 0.6, debrisWarn: 0.6,
    },
    satain: {
      need: 9, // Humanity to collect. Every third of the way he steps up
      speedUp: [1, 1.3, 1.65], // how much faster everything gets at each step
      forkEvery: 2.3, forkSpeed: 290, forks: [1, 2, 3], forkSpread: 0.24,
      fireEvery: 6.5, fireWarn: 0.9, fireTime: 1.2, fireLength: 11,
      moveEvery: 7, moveTime: 1.3,
      humanityDelay: 0.7, laserTime: 1.3,
    },
  };

  J.world.BOSSES.core = { name: "The Brain", look: "brain", tagline: "It thought of everything. Except you." };
  J.world.BOSSES.heaven = J.world.BOSSES.heavengate = { name: "SatAIn", look: "satain", tagline: "Fallen from the cloud. Now he wants what's left of Humanity." };

  function switchesOf(world) {
    return world.entities.filter(function (e) {
      return e.type === "switch";
    });
  }

  // =====================================================================
  // WORLD 6: THE BRAIN
  // =====================================================================
  var TheBrain = K.bossClass(
    function (o, level, world, kind) {
      var c = FINAL_NUMBERS.brain;
      K.initBoss(this, o, kind, 72, 60);
      this.maxHp = this.hp = c.hp;
      this.homeX = this.x;
      this.homeY = this.y;
      var mid = o.x + 1;
      this.left = (mid - c.arenaHalfWidth) * T();
      this.right = (mid + c.arenaHalfWidth) * T();
      this.arenaLeft = this.left;
      this.floorY = K.groundBelow(level, this.x + this.w / 2, this.y + this.h);
      this.floorRow = Math.round(this.floorY / T());
      this.phase = 1;
      this.spiralTimer = 1.5;
      this.spiralAngle = 0;
      this.aimedTimer = c.aimedEvery;
      this.missileTimer = 2;
      this.crossTimer = 1.5;
      this.crosses = 0;
      this.t2 = 0;
      this.blastX = null;
      this.blastTimer = c.blastDelay;
      this.debrisTimer = 0.5;
      this.debris = 0;
      this.doorShut = false;
      if (world && world.bossPhase >= 3) {
        // Died during the escape: the fight is already won, the meltdown starts over.
        this.phase = 3;
        this.started = true;
        this.hp = 0;
        this.y = this.floorY - this.h;
        this.setWall(level, this.right / T(), ".");
        this.setWall(level, this.right / T() + 1, ".");
      }
    },
    {
      // The door behind you (shut) and the exit wall (opened) are a column of blocks 6 tall.
      setWall: function (level, col, ch) {
        for (var row = this.floorRow - 6; row < this.floorRow; row++) level.grid[row][col] = ch;
      },
      update: function (dt, world) {
        var c = FINAL_NUMBERS.brain;
        this.hurtTimer = Math.max(0, this.hurtTimer - dt);
        this.glow = 0;
        if (this.state === "broken") {
          this.timer -= dt;
          return;
        }
        var p = world.player;
        if (this.phase === 3) return this.meltdown(dt, world, p);
        if (!K.fightStarted(this, world)) return;
        this.elapsed += dt;
        if (!this.doorShut && p && p.x > this.left + 8) {
          this.doorShut = true;
          this.setWall(world.level, this.left / T() - 1, "B"); // no way back
          world.shake = 0.3;
        }
        if (this.phase === 1) {
          // The spiral: two arms of slow orbs turning around the tube.
          this.spiralTimer -= dt;
          if (this.spiralTimer <= 0) {
            this.spiralTimer = c.spiralEvery;
            this.spiralAngle += c.spiralStep;
            for (var arm = 0; arm < c.spiralArms; arm++) {
              var a = this.spiralAngle + (arm * Math.PI * 2) / c.spiralArms;
              shoot(world, { x: this.x + this.w / 2 - 6, y: this.y + this.h / 2 - 6, vx: Math.cos(a) * c.spiralSpeed, vy: Math.sin(a) * c.spiralSpeed, look: "orb", passThrough: true, life: 5.5 });
            }
          }
          // Bursts of bolts aimed at you, and now and then a homing missile. It glows first.
          this.aimedTimer -= dt;
          this.missileTimer -= dt;
          K.glowFor(this, Math.min(this.aimedTimer, this.missileTimer));
          if (this.aimedTimer <= 0 && p) {
            this.aimedTimer = c.aimedEvery;
            this.fireAt(world, p, c.aimedCount, c.aimedSpread, c.aimedSpeed, { look: "bolt", life: 4 });
          }
          if (this.missileTimer <= 0 && p) {
            this.missileTimer = c.p1MissileEvery;
            this.fireMissile(world, p);
          }
          var sw = switchesOf(world);
          if (sw.length && sw.every(function (s) { return s.state === "on"; })) {
            this.phase = 2;
            this.missileTimer = 2;
            this.tubeBroken = true;
            this.hurtTimer = 1.5;
            world.shake = 0.8;
            K.clearAttacks(world);
          }
          return;
        }
        // Phase 2: out of the tube, swooping around the arena.
        this.t2 += dt;
        var cx = (this.left + this.right) / 2 - this.w / 2;
        var span = (this.right - this.left) / 2 - 4 * T();
        var want = { x: cx + Math.sin(this.t2 * 0.7) * span, y: this.floorY - this.h - (1.2 + (0.5 + 0.5 * Math.sin(this.t2 * 1.3)) * 4) * T() };
        var k = Math.min(1, this.t2 / 1.5); // eases out of the tube rather than jumping
        this.x += (want.x - this.x) * k;
        this.y += (want.y - this.y) * k;
        if (p) this.facing = dirFrom(this, p);
        this.missileTimer -= dt;
        this.ringTimer = (this.ringTimer === undefined ? 2.5 : this.ringTimer) - dt;
        K.glowFor(this, Math.min(this.missileTimer, this.ringTimer));
        if (this.missileTimer <= 0 && p) {
          this.missileTimer = c.missileEvery;
          this.fireMissile(world, p);
        }
        // Rings of orbs, with a gap to slip through.
        if (this.ringTimer <= 0) {
          this.ringTimer = c.ringEvery;
          this.rings = (this.rings || 0) + 1;
          var gap = (this.rings * 3) % c.ringCount;
          for (var ri = 0; ri < c.ringCount; ri++) {
            if (ri === gap || ri === (gap + 1) % c.ringCount) continue;
            var ra = (ri / c.ringCount) * Math.PI * 2 + this.rings * 0.3;
            shoot(world, { x: this.x + this.w / 2 - 6, y: this.y + this.h / 2 - 6, vx: Math.cos(ra) * c.ringSpeed, vy: Math.sin(ra) * c.ringSpeed, look: "orb", passThrough: true, life: 6 });
          }
        }
        this.crossTimer -= dt;
        if (this.crossTimer <= 0) {
          this.crossTimer = c.crossEvery;
          var fromRight = this.crosses % 2 === 0;
          var up = c.crossHeights[this.crosses++ % c.crossHeights.length] * T();
          world.make("drone", fromRight ? this.right - 26 : this.left + 2, this.floorY - up, { vx: (fromRight ? -1 : 1) * c.crossSpeed, cross: { left: this.left, right: this.right } });
        }
      },
      // A missile that blinks first, then flies at you, turning after you for a moment.
      fireMissile: function (world, p) {
        var c = FINAL_NUMBERS.brain;
        this.fireAt(world, p, 1, 0, c.missileSpeed, { look: "missile", w: 26, h: 12, delay: c.missileWarn, life: 4, speed: c.missileSpeed, homing: c.missileTurn, homingTime: c.missileHoming });
      },
      // Fire `count` shots at the player, fanned out by `spread` radians.
      fireAt: function (world, p, count, spread, speed, props) {
        var ox = this.x + this.w / 2,
          oy = this.y + this.h / 2;
        var base = Math.atan2(p.y + p.h / 2 - oy, p.x + p.w / 2 - ox);
        for (var i = 0; i < count; i++) {
          var a = base + (i - (count - 1) / 2) * spread;
          var w = props.w || 12,
            h = props.h || 12;
          shoot(world, Object.assign({ x: ox - w / 2, y: oy - h / 2, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, angle: a }, props));
        }
      },
      startMeltdown: function (world) {
        this.phase = 3;
        world.bossPhase = 3;
        world.shake = 1;
        K.clearAttacks(world);
        this.setWall(world.level, this.right / T(), ".");
        this.setWall(world.level, this.right / T() + 1, ".");
        this.vy = 0;
      },
      meltdown: function (dt, world, p) {
        var c = FINAL_NUMBERS.brain;
        this.elapsed += dt;
        // The Brain drops to the floor and sits there, burning.
        this.vy = Math.min(this.vy + J.config.physics.gravity * dt, 900);
        this.y = Math.min(this.floorY - this.h, this.y + this.vy * dt);
        if (!p || p.dead) return;
        if (world.reachedGoal(p)) return this.beaten(world); // made it out
        this.blastTimer -= dt;
        if (this.blastTimer <= 0) {
          // The wall of fire starts at The Brain (or just behind you, if you start further back).
          if (this.blastX === null) this.blastX = Math.min(this.x + this.w / 2, p.x - 6 * T());
          this.blastX += c.blastSpeed * dt;
          world.shake = Math.max(world.shake, 0.1);
        }
        // Rubble falls ahead of you in the escape tunnel. Each piece blinks on the ceiling first.
        this.debrisTimer -= dt;
        if (this.debrisTimer <= 0 && p.x > this.right) {
          this.debrisTimer = c.debrisEvery;
          var ahead = (3 + ((this.debris++ * 5) % 7)) * T();
          shoot(world, { x: p.x + ahead, y: (this.floorRow - 6) * T() + 2, w: 22, h: 22, vy: 60, gravity: 1500, delay: c.debrisWarn, look: "rock", life: 3 });
        }
      },
      switchesOn: function () {
        return this.world
          ? switchesOf(this.world).filter(function (s) {
              return s.state === "on";
            }).length
          : 0;
      },
      canBeStomped: function (p) {
        return this.phase === 2 && this.hurtTimer === 0 && this.state !== "broken" && overlaps(p, this);
      },
      // Where the level-solving robot should head: the next switch, then The Brain's head.
      stompTarget: function () {
        if (this.state === "broken" || !this.world) return null;
        if (this.phase === 1) {
          var p = this.world.player;
          var off = switchesOf(this.world).filter(function (s) {
            return s.state === "off";
          });
          if (!off.length || !p) return null;
          off.sort(function (a, b) {
            return Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y);
          });
          return { x: off[0].x + off[0].w / 2, y: off[0].y + off[0].h };
        }
        return this.phase === 2 ? { x: this.x + this.w / 2, y: this.y } : null;
      },
      onStomp: function (world) {
        this.hp--;
        this.hurtTimer = FINAL_NUMBERS.brain.hurtTime;
        world.shake = 0.5;
        if (this.hp <= 0) this.startMeltdown(world);
        return 600;
      },
      onTouch: function (world, p) {
        if (this.state === "broken") return null;
        if (this.phase === 3) return this.blastX !== null && p.x + p.w / 2 < this.blastX ? "fatal" : null;
        return this.phase === 2 && this.hurtTimer === 0 ? "die" : null;
      },
      hurts: function (p) {
        if (this.state === "broken" || this.phase === 1) return false;
        if (this.phase === 3) return this.blastX !== null && p.x + p.w / 2 < this.blastX;
        return overlaps(p, this);
      },
      hud: function () {
        if (this.phase === 1) return { label: this.name + ": step on the switches (" + this.switchesOn() + "/4)", fraction: 1 - this.switchesOn() / 4, segments: 4 };
        if (this.phase === 2) return { label: this.name, fraction: this.hp / this.maxHp, segments: this.maxHp };
        return { label: "MELTDOWN: RUN!", fraction: 1, segments: 1 };
      },
      progress: function () {
        if (this.state === "broken") return 1000;
        if (this.phase === 1) return this.switchesOn() * 10;
        if (this.phase === 2) return 100 + (this.maxHp - this.hp) * 20;
        var p = this.world && this.world.player;
        return 200 + (p ? Math.max(0, Math.floor((p.x - this.right) / (5 * T()))) : 0);
      },
    }
  );

  // =====================================================================
  // HEAVEN: SATAIN
  // =====================================================================
  // A "Humanity" light: floats in place until John Henry touches it.
  function Humanity() {
    this.type = "humanity";
    this.temporary = true;
    this.state = "alive";
    this.w = 22;
    this.h = 22;
    this.x = 0;
    this.y = 0;
  }
  Humanity.prototype.update = function () {};
  Humanity.prototype.solid = function () {
    return null;
  };
  Humanity.prototype.hurts = function () {
    return false;
  };

  var SatAIn = K.bossClass(
    function (o, level, world, kind) {
      var c = FINAL_NUMBERS.satain;
      K.initBoss(this, o, kind, 64, 76);
      this.maxHp = this.hp = c.need;
      var walls = K.wallsAround(level, this.x + this.w / 2, this.y + this.h / 2);
      this.left = walls.left;
      this.right = walls.right;
      this.floorY = K.groundBelow(level, this.x + this.w / 2, this.y + this.h);
      this.cannonX = (this.left + this.right) / 2;
      this.started = true; // his arena is the whole level
      this.charge = 0;
      this.side = 1; // 1 = hovering on the right, -1 = on the left
      this.perchY = this.y;
      this.moveTimer = c.moveEvery;
      this.moving = 0; // seconds left of a glide to the other side
      this.forkTimer = 2.5;
      this.fireTimer = c.fireEvery * 0.7;
      this.fire = 0; // >0 warning, <0 breathing fire (like the Clear-Cutter's flamethrower)
      this.laser = 0; // seconds left of the laser hitting him
      this.spawnTimer = 1;
      this.spawned = 0;
      this.light = null;
      // Humanity appears above the platforms (and the floor), in a fixed order.
      this.spots = [];
      for (var ty = 2; ty < level.height; ty++) {
        var run = 0;
        for (var tx = 1; tx <= level.width; tx++) {
          var t = J.tiles.get(J.level.getTile(level, tx, ty));
          var above = J.tiles.get(J.level.getTile(level, tx, ty - 1));
          if ((t.oneWay || t.solid) && !above.solid && !above.oneWay && tx < level.width - 1) run++;
          else {
            if (run >= 3) this.spots.push({ x: (tx - run / 2) * T() - 11, y: (ty - 1) * T() - 6 });
            run = 0;
          }
        }
      }
      this.x = this.homeXFor(1);
    },
    {
      homeXFor: function (side) {
        return side > 0 ? this.right - this.w - 1.5 * T() : this.left + 1.5 * T();
      },
      third: function () {
        var c = FINAL_NUMBERS.satain;
        return Math.min(2, Math.floor((this.charge * 3) / c.need));
      },
      update: function (dt, world) {
        var c = FINAL_NUMBERS.satain;
        this.glow = 0;
        if (this.state === "broken") {
          this.timer -= dt;
          this.vy += 900 * dt;
          this.y += this.vy * dt; // he falls out of Heaven
          return;
        }
        var m = c.speedUp[this.third()];
        this.elapsed += dt * m;
        var p = world.player;

        // Humanity: one light at a time. Touch it to charge the laser.
        if (!this.light || this.light.state === "gone") {
          this.light = null;
          this.spawnTimer -= dt;
          if (this.spawnTimer <= 0 && this.spots.length) {
            var spot = this.spots[(this.spawned++ * 5 + 2) % this.spots.length];
            this.light = world.make("humanity", spot.x, spot.y);
          }
        } else if (p && !p.dead && overlaps(p, this.light)) {
          this.light.state = "gone";
          this.spawnTimer = c.humanityDelay;
          this.charge++;
          if (this.charge % (c.need / 3) === 0) {
            // A third of the way: the laser fires.
            this.laser = c.laserTime;
            this.fire = 0;
            world.shake = 0.6;
            K.clearAttacks(world);
            this.light = null;
            if (this.charge >= c.need) {
              this.beaten(world);
              this.vy = -200;
              return;
            }
          }
        }
        if (this.laser > 0) {
          this.laser -= dt; // stunned while the beam is on him
          return;
        }

        // Fire breath: stops, glows, then a long flame along his row.
        if (this.fire > 0) {
          this.fire -= dt * m;
          this.glow = 1;
          if (this.fire <= 0) this.fire = -c.fireTime;
          return;
        }
        if (this.fire < 0) {
          this.fire = Math.min(0, this.fire + dt);
          return;
        }

        // Hovers on one side, bobbing up and down; glides across to the other side now and then.
        if (this.moving > 0) {
          this.moving -= dt * m;
          var f = 1 - Math.max(0, this.moving) / c.moveTime;
          var from = this.homeXFor(-this.side),
            to = this.homeXFor(this.side);
          this.x = from + (to - from) * (0.5 - 0.5 * Math.cos(f * Math.PI));
        } else {
          this.x = this.homeXFor(this.side);
          this.moveTimer -= dt * m;
          if (this.moveTimer <= 0) {
            this.moveTimer = c.moveEvery;
            this.side = -this.side;
            this.moving = c.moveTime;
          }
        }
        this.y = this.perchY + Math.sin(this.elapsed * 0.9) * 3.2 * T() + 3.2 * T();
        this.facing = -this.side;
        if (!p || p.dead) return;

        // Pitchforks, aimed at you: one at first, then two, then three at a time.
        this.forkTimer -= dt * m;
        K.glowFor(this, this.forkTimer / m);
        if (this.forkTimer <= 0) {
          this.forkTimer = c.forkEvery;
          var n = c.forks[this.third()];
          var ox = this.x + this.w / 2,
            oy = this.y + this.h * 0.4;
          var base = Math.atan2(p.y + p.h / 2 - oy, p.x + p.w / 2 - ox);
          for (var i = 0; i < n; i++) {
            var a = base + (i - (n - 1) / 2) * c.forkSpread;
            shoot(world, { x: ox - 12, y: oy - 5, w: 24, h: 10, vx: Math.cos(a) * c.forkSpeed * m, vy: Math.sin(a) * c.forkSpeed * m, angle: a, look: "pitchfork", passThrough: true, life: 5 });
          }
        }
        this.fireTimer -= dt * m;
        if (this.fireTimer <= 0 && this.moving <= 0) {
          this.fireTimer = c.fireEvery;
          this.fire = c.fireWarn;
        }
      },
      flameBox: function () {
        var len = FINAL_NUMBERS.satain.fireLength * T();
        var y = this.y + this.h * 0.35;
        return this.facing > 0 ? { x: this.x + this.w, y: y, w: len, h: 26 } : { x: this.x - len, y: y, w: len, h: 26 };
      },
      flameOn: function () {
        return this.fire < 0;
      },
      // The level-solving robot heads for the Humanity light.
      stompTarget: function () {
        var l = this.light;
        return l && l.state === "alive" ? { x: l.x + l.w / 2, y: l.y + l.h } : null;
      },
      hurts: function (p) {
        if (this.state === "broken") return false;
        if (this.flameOn() && overlaps(p, this.flameBox())) return true;
        return overlaps(p, { x: this.x + 8, y: this.y + 8, w: this.w - 16, h: this.h - 12 });
      },
      hud: function () {
        var c = FINAL_NUMBERS.satain;
        return { label: this.name + ": collect Humanity to charge the laser (" + this.charge + "/" + c.need + ")", fraction: 1 - this.charge / c.need, segments: 3 };
      },
      progress: function () {
        return this.state === "broken" ? 1000 : this.charge;
      },
    }
  );

  J.world.BOSS_TYPES.brain = TheBrain;
  J.world.BOSS_TYPES.satain = SatAIn;
  J.world.CONSTRUCTORS.humanity = Humanity;
  J.world.FINAL_NUMBERS = FINAL_NUMBERS;
})();
