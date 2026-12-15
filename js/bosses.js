// bosses.js
// The five world bosses and their helpers (tentacles, switches). The Brain and SatAIn are in finalbosses.js.
// The regular enemies are in js/enemies/, and what the bosses throw are "shots" (js/enemies/shared.js).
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
    // World 1. Stands still on a pedestal. Stomp him 3 times; each time he puts up a bubble shield (shieldTime seconds),
    // throws you back and fires a burst of drones. Drones can be bounced on.
    ceo: { hp: 3, firstDrone: 1.5, droneEvery: 2.6, volley: 3, volleyGap: 0.35, shieldTime: 3, minionEvery: 5, minionWarn: 1, maxMinions: 3, knockX: 420, knockY: 520 },
    // World 2. A race, in split screen: The Machine lays track along the top lane while John Henry runs
    // the bottom lane collecting rail spikes (spikePoints each) and rail ties (tiePoints each).
    // Get `target` points before The Machine finishes its line (timeLimit seconds) to win.
    // Run out of time and the race starts over. Along the way The Machine drops pieces of scrap metal
    // into your lane (a "!" blinks on the ceiling first) and sends drill drones after you.
    drill: { timeLimit: 35, target: 100, spikePoints: 1, tiePoints: 5, startDelay: 1.5,
      scrapFirst: 3, scrapEvery: 2.0, scrapEveryWorn: 1.5, scrapWarn: 1.1, scrapAhead: [5, 8, 3, 10, 6],
      droneWarn: 1.0, droneDiveWarn: 0.8,
      // Rail spike drones fly straight at John Henry's height from the right (a "!" first).
      spikeFirst: 7, spikeEvery: 4.5, spikeAhead: 16,
      droneFirst: 6, droneEvery: 6, maxDrones: 2 },
    // World 3. Roams around the edge of the arena, can't be hurt until its fuel runs out,
    // throws logs that roll along the floor and stops to use its flamethrower. Then stomp it once.
    // Buzzsaw bullet hell: volleys of saw blades fly across the arena, one volley every sawEvery seconds
    // (a blinking "!" warns where each saw comes from). sawVolleys lists the volleys in order: each is
    // how far above the floor each saw's bottom edge flies (2 = jump it, 34 = stay down, 100 and 196
    // sweep the platforms). The first saw of a volley comes from one wall, the second from the other,
    // and the walls swap each volley. Every volley has a safe spot.
    // It also keeps popping out buzz drones (saw-blade drones) that swoop at where you are, then fly back.
    cutter: { speed: 215, intro: 1.5, fuelTime: 60, logEvery: 1.9, logRollSpeed: 200, flameEvery: 5, flameWarn: 0.7, flameTime: 1.1, flameLength: 3.5,
      sawFirst: 2, sawEvery: 1.25, sawWarn: 0.7, sawSpeed: 360,
      sawVolleys: [[2], [34, 196], [100], [2, 196], [34], [100, 196], [2], [34, 100]],
      buzzFirst: 3, buzzEvery: 3.2, maxBuzz: 4, buzzSpeed: 180 },
    // World 4. Phase 1: he rolls back and forth along the bottom of the arena while you wreck enough
    // of his minions; touching him then just shoves you away. Phase 2: he runs and hops around; stomp him 3 times.
    // Die and the fight starts again from phase 1.
    // He fires homing missiles out of his own body. Before each one (in phase 1) he stops, glows and a
    // "!" blinks where it will come out. A missile turns toward John Henry at up to missileTurn radians
    // a second for missileHoming seconds, then flies straight: outrun its turn, or make it overshoot.
    king: { killsNeeded: 10, minionEvery: 2.2, maxMinions: 4, walkSpeed: 120, missileEvery: 3.0, missileWarn: 0.8, missileSpeed: 330, missileTurn: 1.0, missileHoming: 1.0, minionWarn: 1, droneEvery: 6, maxDrones: 2, hp: 3, runSpeed: 200, hopEvery: 1.6, hopSpeed: 620, hurtTime: 1.3, phase2MissileEvery: 3.5, phase2MissileWarn: 0.45 },
    // World 5. Phase 1: climb the tower past tentacles and drones. Phase 2: step on all 4 switches.
    // Phase 3: everything at once plus rings of energy orbs; stomp its core 3 times.
    // Phase 1 also has homing missiles and bursts of bullets. Each comes out of the tower wall near you,
    // after a blinking "!" warning: missiles from one wall, bullets from the other, swapping each time.
    // Phase 2: it flies around above the switches, firing aimed bursts of bolts (it glows first).
    network: { missileEvery: 2.8, missileWarn: 0.7, missileSpeed: 230, missileTurn: 2.2, missileHoming: 2.5,
      bulletEvery: 1.8, bulletWarn: 0.6, bulletSpeed: 240, bulletCount: 3, bulletSpread: 0.26,
      p2ShotEvery: 2.2, p2ShotCount: 3, p2ShotSpread: 0.3, p2ShotSpeed: 220,
      hp: 3, tentacleEvery: [2.2, 3.0, 3.8], tentacleWarn: 1.0, tentacleTime: 0.6, droneEvery: [4.2, 4.2, 3.8], maxDrones: 3, ringEvery: 2.2, ringWarn: 0.8, orbDelay: 0.35, ringCount: 10, ringSpeed: 105, hurtTime: 1.5 },
  };

  // The bosses, one per world (picked by the level's theme).
  //   look    = which fight (and drawing) it uses
  //   tagline = the line under its name on the title card at the start of the fight
  var BOSSES = {
    desert: { name: "The Tech CEO", look: "ceo", tagline: "He promised the railroad would run itself." },
    canyon: { name: "The Machine", look: "drill", tagline: "Man against machine, one more time. Race it down the line." },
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

  // Shared with the regular enemies (js/enemies/shared.js).
  var playerCenter = J.enemies.playerCenter,
    dirFrom = J.enemies.dirFrom,
    shoot = J.enemies.shoot;

  // A boss in an arena does nothing (and its bar doesn't move) until John Henry steps into the arena.
  function fightStarted(b, world) {
    if (b.started) return true;
    var p = world.player;
    if (p && !p.dead && p.x + p.w > b.arenaLeft + 4) b.started = true;
    return b.started;
  }

  // Bosses glow before they fire. Call with the seconds left until the next shot: sets b.glow
  // (0 = nothing coming, 1 = firing now), which render.js draws as a pulsing halo.
  var GLOW_TIME = 0.6;
  function glowFor(b, secondsLeft) {
    b.glow = secondsLeft < GLOW_TIME ? 1 - Math.max(0, secondsLeft) / GLOW_TIME : 0;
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
    b.glow = 0;
    b.started = false;
    b.arenaLeft = -Infinity; // bosses in a walled arena set this to the arena's left edge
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
      this.glow = 0;
      world.shake = 0.6;
      clearAttacks(world);
    },
  };
  function bossClass(ctor, methods) {
    Object.assign(ctor.prototype, bossCommon, methods);
    return ctor;
  }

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
      this.minionWarnX = null; // where the next sweeper bot will come out (shown with a "!")
      // The fight starts when you step into the arena, which begins at the mainframe.
      // (Measuring from his pedestal found the pedestal itself, so he only woke up once you reached it.)
      var mf = level.objects.filter(function (d) { return d.type === "mainframe"; })[0];
      this.arenaLeft = mf ? mf.x * T() : wallsAround(level, this.x + this.w / 2, this.y + this.h + T() / 2 - 1).left;
    },
    {
      update: function (dt, world) {
        var c = BOSS_NUMBERS.ceo;
        if (this.state === "broken") {
          this.timer -= dt;
          return;
        }
        if (!fightStarted(this, world)) return;
        this.elapsed += dt;
        glowFor(this, this.volleyLeft > 0 ? this.volleyTimer : this.droneTimer);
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
        // Minions: sweeper bots walk out from either side of his pedestal. A blinking "!" shows
        // where the next one will come out, minionWarn seconds before it does.
        this.minionTimer -= dt;
        var room = countAlive(world, function (e) { return e.minion; }) < c.maxMinions;
        if (this.minionTimer <= c.minionWarn && room && this.minionWarnX === null) {
          var side = -this.minionSide;
          var x = side < 0 ? this.x - 40 : this.x + this.w + 40;
          // (if that side is walled off, they come out of the other side)
          if (J.physics.isSolidTile(world.level, Math.floor(x / T()), Math.floor((this.y + this.h - 4) / T()))) {
            side = -side;
            x = side < 0 ? this.x - 40 : this.x + this.w + 40;
          }
          this.minionWarnX = x;
          this.minionWarnSide = side;
          this.minionWarnY = groundBelow(world.level, x, this.y + this.h);
        }
        if (this.minionTimer <= 0) {
          this.minionTimer = c.minionEvery;
          if (this.minionWarnX !== null) {
            this.minionSide = this.minionWarnSide;
            spawnWalker(world, "enemy", this.minionWarnX, this.y + this.h, this.minionSide);
          }
          this.minionWarnX = null;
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
        this.started = true; // (so the shield always counts down)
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
  // WORLD 2: THE MACHINE (the steam drill): a race
  // =====================================================================
  // The level has two lanes, shown in split screen: The Machine's lane on top (it starts at its boss
  // object) and John Henry's lane below. The Machine drives along its lane at a steady speed, laying
  // track over every gap, and reaches the end exactly when time runs out. John Henry collects rail
  // spikes and rail ties ("racespike" and "racetie" objects) for points.
  var SteamDrill = bossClass(
    function (o, level, world, kind) {
      var c = BOSS_NUMBERS.drill;
      initBoss(this, o, kind, 96, 128);
      this.maxHp = this.hp = 1;
      this.floorRow = o.y + 2;
      this.facing = 1; // drill bit first, heading down the line
      this.startX = this.x;
      this.endX = (level.width - 3) * T() - this.w; // where its track ends
      this.world = world;
      // John Henry's lane: everything below the solid band under The Machine's lane.
      var row = this.floorRow;
      while (row < level.height - 1 && J.physics.isSolidTile(level, Math.floor((this.x + this.w / 2) / T()), row)) row++;
      this.laneTop = row * T(); // the top of John Henry's lane (its ceiling's underside)
      this.topCamBottom = (this.floorRow + 1) * T(); // the top half of the screen shows down to here
      // John Henry's floor (where the cheering crowd stands, in the background).
      var fr = row;
      while (fr < level.height - 1 && !J.physics.isSolidTile(level, Math.floor((this.x + this.w / 2) / T()), fr)) fr++;
      this.laneFloor = fr * T();
      this.scrapTimer = c.scrapFirst;
      this.scraps = 0;
      this.droneTimer = c.droneFirst;
      this.spikeTimer = c.spikeFirst;
      this.droneWarnT = 0; // >0 while a "!" shows where the next drill drone will come in
      this.droneWarnX = null;
      this.droneWarnY = null;
      this.timeUp = false;
      if (world) world.race = { score: 0, target: c.target };
    },
    {
      // How much of the race has gone by (0 at the start, 1 when time runs out).
      raceFraction: function () {
        var c = BOSS_NUMBERS.drill;
        return Math.max(0, Math.min(1, (this.elapsed - c.startDelay) / c.timeLimit));
      },
      // How worn out The Machine looks (0 brand new, 1 about to fall apart). It wears down as time
      // passes and as John Henry pulls ahead, whichever is further along, so it is close to falling
      // apart by the time he wins. The renderer adds smoke, sparks, shaking and loose parts.
      wear: function () {
        if (this.state === "broken") return 1;
        var race = this.world && this.world.race;
        var lead = race ? race.score / race.target : 0;
        return Math.max(0, Math.min(1, Math.max(this.raceFraction(), lead)));
      },
      timeLeft: function () {
        var c = BOSS_NUMBERS.drill;
        return Math.max(0, c.timeLimit - Math.max(0, this.elapsed - c.startDelay));
      },
      // Split screen: what the top half (The Machine) and the bottom half (John Henry) show.
      splitScreen: function () {
        return { topBottom: this.topCamBottom, laneTop: this.laneTop, laneFloor: this.laneFloor, focusX: this.x + this.w / 2 };
      },
      update: function (dt, world) {
        var c = BOSS_NUMBERS.drill;
        if (this.state === "broken") {
          this.timer -= dt;
          return;
        }
        this.elapsed += dt;
        var race = world.race;
        if (race.cheer > 0) race.cheer = Math.max(0, race.cheer - dt);
        // The Machine drives along its lane, laying track over every gap ahead of it.
        this.x = this.startX + (this.endX - this.startX) * this.raceFraction();
        var grid = world.level.grid;
        for (var col = Math.floor(this.x / T()); col <= Math.floor((this.x + this.w) / T()) + 1 && col < world.level.width; col++) {
          if (grid[this.floorRow][col] === ".") grid[this.floorRow][col] = "#";
        }
        if (race.score >= race.target) {
          this.beaten(world); // John Henry wins the race: The Machine breaks down
          return;
        }
        if (this.timeLeft() <= 0) {
          this.timeUp = true; // The Machine finished its line first: the race starts over
          return;
        }
        var p = world.player;
        if (!p || p.dead || this.elapsed < c.startDelay) return;
        // Scrap metal falls into John Henry's lane a little ahead of him. It glows first.
        this.scrapTimer -= dt;
        glowFor(this, this.scrapTimer);
        if (this.scrapTimer <= 0) {
          // As it wears down it sheds scrap more often.
          this.scrapTimer = c.scrapEvery + (c.scrapEveryWorn - c.scrapEvery) * this.wear();
          var ahead = c.scrapAhead[this.scraps++ % c.scrapAhead.length] * T();
          var sx = Math.min((world.level.width - 2) * T(), p.x + ahead);
          // markY: the floor it will land on, where a red target shows during the warning and its
          // shadow grows as it falls.
          var markY = groundBelow(world.level, sx + 8, this.laneTop + 2);
          shoot(world, { x: sx, y: this.laneTop + 2, w: 16, h: 14, vy: 40, gravity: 1300, delay: c.scrapWarn, look: "scrap", life: 4, markY: markY });
          // ...and up top you see where it came from: a piece breaks off The Machine and flies off
          // behind it (just for show; it can't hit anyone).
          shoot(world, { x: this.x + this.w * 0.35, y: this.y + this.h * 0.3, w: 16, h: 14, vx: -140 - 60 * this.wear(), vy: -420, gravity: 1300, look: "scrap", life: 1.5, harmless: true });
        }
        // Rail spike drones: straight across at John Henry's height, from just off the right edge.
        this.spikeTimer -= dt;
        if (this.spikeTimer <= 0) {
          this.spikeTimer = c.spikeEvery;
          world.make("spikedrone", p.x + c.spikeAhead * T(), p.y + p.h / 2 - 9, { dir: -1, ahead: c.spikeAhead * T() });
        }
        // Drill drones, launched into John Henry's lane. A "!" shows where each one will come in first.
        if (this.droneWarnT > 0) {
          this.droneWarnT -= dt;
          if (this.droneWarnT <= 0) {
            world.make("drone", this.droneWarnX - 12, this.droneWarnY, { vx: -60, vy: 0, drill: true, h: 28, warnTime: c.droneDiveWarn });
            this.droneWarnX = this.droneWarnY = null;
          }
        }
        this.droneTimer -= dt;
        if (this.droneTimer <= 0) {
          this.droneTimer = c.droneEvery;
          if (this.droneWarnT <= 0 && countAlive(world, function (e) { return e.type === "drone"; }) < c.maxDrones) {
            this.droneWarnT = c.droneWarn;
            this.droneWarnX = Math.min((world.level.width - 2) * T(), p.x + 6 * T());
            this.droneWarnY = this.laneTop + T();
          }
        }
      },
      canBeStomped: function () {
        return false;
      },
      onStomp: function () {
        return 0;
      },
      // Out of time: the race is lost (counts as a death, and it starts over).
      onTouch: function () {
        return this.timeUp && this.state !== "broken" ? "fatal" : null;
      },
      hurts: function (p) {
        return this.timeUp && this.state !== "broken";
      },
      hud: function () {
        var race = this.world && this.world.race;
        var score = race ? race.score : 0;
        var secs = Math.ceil(this.timeLeft());
        return {
          label: "Race The Machine! " + score + "/" + BOSS_NUMBERS.drill.target + " points  ·  " + secs + "s left",
          fraction: score / BOSS_NUMBERS.drill.target,
          segments: 1,
        };
      },
      // The level-solving robot heads for the nearest rail spike or tie it hasn't picked up yet.
      stompTarget: function () {
        if (this.state === "broken" || !this.world || !this.world.player) return null;
        var p = this.world.player;
        var best = null,
          bestD = Infinity;
        this.world.entities.forEach(function (e) {
          if (e.type !== "racepickup" || e.state !== "alive") return;
          var d = Math.abs(e.x - p.x) * (e.x < p.x - 2 * T() ? 3 : 1) + Math.abs(e.y - p.y) * 0.6 - e.points * 20;
          if (d < bestD) (bestD = d), (best = e);
        });
        return best ? { x: best.x + best.w / 2, y: best.y + best.h } : null;
      },
      progress: function () {
        if (this.state === "broken") return 1000;
        return this.world && this.world.race ? this.world.race.score : 0;
      },
    }
  );

  // ---------- Race pickups (The Machine's race): rail spikes and rail ties ----------
  // Touch one to pick it up. Points go to world.race.score. They all come back if the race starts over.
  function RacePickup(o, level, world) {
    var c = BOSS_NUMBERS.drill;
    this.type = "racepickup";
    this.kind = o.type === "racetie" ? "tie" : "spike";
    this.points = this.kind === "tie" ? c.tiePoints : c.spikePoints;
    this.w = this.kind === "tie" ? 28 : 16;
    this.h = this.kind === "tie" ? 12 : 16;
    this.x = o.x * T() + (T() - this.w) / 2;
    this.y = o.y * T() + (T() - this.h) / 2;
    this.state = "alive";
    this.timer = 0;
  }
  RacePickup.prototype.update = function (dt, world) {
    if (this.state === "taken") {
      this.timer -= dt;
      if (this.timer <= 0) this.state = "gone";
      return;
    }
    var p = world.player;
    if (this.state === "alive" && p && !p.dead && overlaps(p, this)) {
      this.state = "taken";
      this.timer = 0.4; // a little "+5" floats up (render.js)
      if (world.race) {
        world.race.score += this.points;
        // The crowd behind John Henry's lane cheers (a big cheer for a rail tie).
        world.race.cheer = Math.max(world.race.cheer || 0, this.kind === "tie" ? 1.3 : 0.4);
      }
    }
  };
  RacePickup.prototype.solid = function () {
    return null;
  };
  RacePickup.prototype.hurts = function () {
    return false;
  };
  J.world.CONSTRUCTORS.racespike = RacePickup;
  J.world.CONSTRUCTORS.racetie = RacePickup;

  // =====================================================================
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
      this.arenaLeft = walls.left;
      this.floorY = this.y; // its y when on the floor
      this.topY = 2 * T();
      this.leg = 0; // 0 up the right, 1 across the top (leftward), 2 down the left, 3 along the floor (rightward)
      this.x = this.maxX;
      this.state = "intro";
      this.timer = BOSS_NUMBERS.cutter.intro;
      this.logTimer = 1.5;
      this.flameTimer = BOSS_NUMBERS.cutter.flameEvery;
      this.flame = 0; // 0 off; >0 warning; <0 flame on (seconds left, negative)
      this.sawTimer = BOSS_NUMBERS.cutter.sawFirst;
      this.saws = 0;
      this.buzzTimer = BOSS_NUMBERS.cutter.buzzFirst;
    },
    {
      update: function (dt, world) {
        var c = BOSS_NUMBERS.cutter;
        if (this.state === "broken") {
          this.timer -= dt;
          return;
        }
        if (!fightStarted(this, world)) return; // the fuel only starts burning once you're in the arena
        this.elapsed += dt;
        this.glow = 0;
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
          // Its buzz drones lose their signal and drop out of the sky.
          world.entities.forEach(function (e) {
            if (e.type === "buzzbit" && e.fromBoss && e.state === "alive") (e.state = "falling"), (e.vy = -100);
          });
          return;
        }
        if (this.state === "intro") {
          this.timer -= dt;
          if (this.timer <= 0) this.state = "roam";
          return;
        }
        var p = world.player;
        this.sawsAndDrones(dt, world, p);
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
          glowFor(this, Math.min(this.logTimer, this.buzzTimer));
          if (this.logTimer <= 0) {
            this.logTimer = c.logEvery;
            var d = dirFrom(this, p);
            shoot(world, { x: this.x + this.w / 2 - 14, y: this.y + this.h / 2, w: 28, h: 18, vx: d * 120, vy: -250, gravity: 1600, rolls: true, rollSpeed: d * c.logRollSpeed, look: "log", life: 7 });
          }
        }
      },
      // Saw blades across the arena, and buzz drones popping out of the cutter. These keep coming
      // even while it's using its flamethrower.
      sawsAndDrones: function (dt, world, p) {
        var c = BOSS_NUMBERS.cutter;
        var floor = this.floorY + this.h;
        this.sawTimer -= dt;
        if (this.sawTimer <= 0) {
          this.sawTimer = c.sawEvery;
          var volley = c.sawVolleys[this.saws % c.sawVolleys.length];
          var fromRight = this.saws++ % 2 === 0;
          var size = 24;
          for (var i = 0; i < volley.length; i++) {
            var right = i % 2 === 0 ? fromRight : !fromRight;
            shoot(world, {
              x: right ? this.maxX + this.w - size : this.minX,
              y: floor - volley[i] - size,
              w: size,
              h: size,
              vx: (right ? -1 : 1) * c.sawSpeed,
              look: "saw",
              delay: c.sawWarn,
              life: 5,
            });
          }
        }
        if (!p || p.dead) return;
        this.buzzTimer -= dt;
        glowFor(this, this.buzzTimer); // glows before a buzz drone pops out
        if (this.buzzTimer <= 0) {
          this.buzzTimer = c.buzzEvery;
          var alive = world.entities.concat(world.pending).filter(function (e) {
            return e.type === "buzzbit" && e.fromBoss && e.state === "alive";
          }).length;
          if (alive < c.maxBuzz) {
            var bz = world.make("buzzbit", 0, 0);
            // It swoops from the cutter to just above where John Henry is standing, then back again.
            bz.ax = this.x + this.w / 2 - bz.w / 2;
            bz.ay = this.y + this.h / 2 - bz.h / 2;
            bz.bx = Math.max(this.minX, Math.min(this.maxX + this.w - bz.w, p.x + p.w / 2 - bz.w / 2));
            bz.by = Math.max(this.topY, Math.min(floor - bz.h - 2, p.y - T()));
            bz.x = bz.ax;
            bz.y = bz.ay;
            bz.period = Math.max(2, (2 * Math.hypot(bz.bx - bz.ax, bz.by - bz.ay)) / c.buzzSpeed);
            bz.fromBoss = true;
            bz.temporary = true; // gone when the boss is beaten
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
      this.arenaLeft = walls.left;
      this.floorY = this.y + this.h;
      this.phase = 1; // dying always starts the fight again from phase 1
      this.droneTimer = c.droneEvery;
      this.minionTimer = 1.5;
      this.minions = 0;
      this.missileTimer = 2;
      this.missiles = 0;
      this.hopTimer = c.hopEvery;
    },
    {
      update: function (dt, world) {
        var c = BOSS_NUMBERS.king;
        this.hurtTimer = Math.max(0, this.hurtTimer - dt);
        if (this.state === "broken") {
          this.timer -= dt;
          return;
        }
        if (!fightStarted(this, world)) return;
        this.elapsed += dt;
        glowFor(this, this.missileTimer);
        // Drones join in, a couple at a time.
        this.droneTimer -= dt;
        if (this.droneTimer <= 0) {
          this.droneTimer = c.droneEvery;
          if (countAlive(world, function (e) { return e.type === "drone"; }) < c.maxDrones) {
            world.make("drone", this.x + this.w / 2 - 12, this.y - 30, { vx: -60, vy: -120 });
          }
        }
        // Homing missiles out of his own body.
        var p = world.player;
        this.missileTimer -= dt;
        if (this.missileTimer <= 0) {
          this.missileTimer = this.phase === 1 ? c.missileEvery : c.phase2MissileEvery;
          this.missiles++;
          var d = p ? dirFrom(this, p) : this.facing;
          if (this.phase === 1) this.facing = d;
          var mx = d > 0 ? this.x + this.w : this.x - 30,
            my = this.y + this.h / 2 - 6;
          var pc = playerCenter(world);
          var a = pc ? Math.atan2(pc.y - my, pc.x - (mx + 15)) : d > 0 ? 0 : Math.PI;
          shoot(world, {
            x: mx,
            y: my,
            w: 30,
            h: 12,
            vx: Math.cos(a) * c.missileSpeed,
            vy: Math.sin(a) * c.missileSpeed,
            angle: a,
            speed: c.missileSpeed,
            homing: c.missileTurn,
            homingTime: c.missileHoming,
            look: "missile",
            delay: this.phase === 1 ? 0 : c.phase2MissileWarn,
            life: 5,
          });
        }
        if (this.phase === 1) {
          // Rolls back and forth along the bottom of the arena while his minions drop in from above.
          // Before each missile he stops and winds up (he glows, and the "!" shows where it comes out).
          if (this.missileTimer < c.missileWarn) {
            if (p) this.facing = dirFrom(this, p);
            this.windup = true;
          } else {
            this.windup = false;
            this.walkDir = this.walkDir || -1;
            this.x += this.walkDir * c.walkSpeed * dt;
            if (this.x <= this.left + T()) (this.x = this.left + T()), (this.walkDir = 1);
            if (this.x + this.w >= this.right - T()) (this.x = this.right - T() - this.w), (this.walkDir = -1);
            this.facing = this.walkDir;
          }
          // Minions drop in from above. A blinking "!" at the top of the arena shows where the next
          // one will fall, minionWarn seconds before it does.
          var spots = [0.25, 0.55, 0.4, 0.15, 0.7];
          this.minionTimer -= dt;
          if (this.minionTimer <= c.minionWarn && this.minionWarnX == null && countAlive(world, function (e) { return e.minion; }) < c.maxMinions) {
            this.minionWarnX = this.left + (this.right - this.left) * spots[this.minions % spots.length];
          }
          if (this.minionTimer <= 0) {
            this.minionTimer = c.minionEvery;
            var x = this.minionWarnX;
            this.minionWarnX = null;
            if (x != null) {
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
            this.windup = false;
            this.minionWarnX = null;
            this.phase = 2;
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
      if (this.phase >= 2) this.sealArena(level);
    },
    {
      // Once you're in the arena its floor turns solid, so you can't drop back down the tower
      // (the camera stays on the arena, so you'd be stuck out of sight).
      sealArena: function (level) {
        var row = Math.floor(this.arenaY / T());
        for (var col = 1; col < level.width - 1; col++) {
          var t = level.grid[row][col];
          if (t === "-" || t === ".") level.grid[row][col] = "#";
        }
      },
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
        if (this.phase === 1 && p && !p.dead && p.y + p.h <= this.arenaY - 2) { // (feet fully above the arena floor)
          this.sealArena(world.level);
          clearAttacks(world); // the climb's missiles and bullets don't follow you into the arena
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
            length: this.right - this.left, // all the way across the tower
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
        if (this.phase === 1 && p && !p.dead) this.climbAttacks(dt, world, p);
        if (this.phase === 1) {
          // Hangs at the top of the tower, watching.
          this.x = this.homeX + Math.sin(this.elapsed) * 20;
          this.y = this.homeY;
          return;
        }
        if (this.phase === 2) {
          // Flies around above the switches, firing bursts of bolts at you. It can't be hurt yet.
          this.t2 = (this.t2 || 0) + dt;
          var k2 = Math.min(1, this.t2 / 1.5); // eases out from its perch
          var mid = (this.left + this.right) / 2 - this.w / 2;
          var wx = mid + Math.sin(this.t2 * 0.8) * ((this.right - this.left) / 2 - 3 * T());
          var wy = this.cameraY() + 1.4 * T() + Math.sin(this.t2 * 1.6) * 0.8 * T(); // just inside the top of the screen
          this.x += (wx - this.x) * k2;
          this.y += (wy - this.y) * k2;
          this.shotTimer = (this.shotTimer === undefined ? 1.5 : this.shotTimer) - dt;
          glowFor(this, this.shotTimer);
          if (this.shotTimer <= 0 && p && !p.dead) {
            this.shotTimer = c.p2ShotEvery;
            var pc2 = playerCenter(world);
            var ox = this.x + this.w / 2,
              oy = this.y + this.h / 2;
            var base = Math.atan2(pc2.y - oy, pc2.x - ox);
            for (var si = 0; si < c.p2ShotCount; si++) {
              var sa = base + (si - (c.p2ShotCount - 1) / 2) * c.p2ShotSpread;
              shoot(world, { x: ox - 6, y: oy - 6, vx: Math.cos(sa) * c.p2ShotSpeed, vy: Math.sin(sa) * c.p2ShotSpeed, passThrough: true, life: 5 });
            }
          }
          return;
        }
        // Phase 3: drifts in a figure of eight and fires rings of orbs (with a gap to slip through).
        this.t3 += dt;
        var cx = (this.left + this.right) / 2 - this.w / 2;
        var span = (this.right - this.left) / 2 - 5 * T();
        var k3 = Math.min(1, this.t3 / 1.2); // glides down from where it was flying in phase 2
        this.x += (cx + Math.sin(this.t3 * 0.5) * span - this.x) * k3;
        this.y += (this.homeY + 5 * T() + Math.sin(this.t3) * 1.5 * T() - this.y) * k3; // low enough to stomp from the platforms
        this.ringTimer -= dt;
        glowFor(this, this.ringTimer * (GLOW_TIME / c.ringWarn)); // charges up before each ring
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
              delay: c.orbDelay, // the orbs hang around the core for a moment before they fly
              life: 8,
            });
          }
        }
      },
      // Phase 1: homing missiles and bursts of bullets, out of the tower walls a few tiles above you.
      climbAttacks: function (dt, world, p) {
        var c = BOSS_NUMBERS.network;
        var pc = playerCenter(world);
        var y = Math.max(2 * T(), p.y - 3 * T());
        this.missileTimer = (this.missileTimer === undefined ? 2.5 : this.missileTimer) - dt;
        if (this.missileTimer <= 0) {
          this.missileTimer = c.missileEvery;
          var mLeft = (this.missiles = (this.missiles || 0) + 1) % 2 === 0;
          var mx = mLeft ? this.left + 2 : this.right - 32;
          var a = Math.atan2(pc.y - y, pc.x - mx);
          shoot(world, { x: mx, y: y, w: 30, h: 12, vx: Math.cos(a) * c.missileSpeed, vy: Math.sin(a) * c.missileSpeed, angle: a,
            speed: c.missileSpeed, homing: c.missileTurn, homingTime: c.missileHoming, look: "missile", delay: c.missileWarn, life: 6 });
        }
        this.bulletTimer = (this.bulletTimer === undefined ? 1.2 : this.bulletTimer) - dt;
        if (this.bulletTimer <= 0) {
          this.bulletTimer = c.bulletEvery;
          var bLeft = (this.bursts = (this.bursts || 0) + 1) % 2 === 1;
          var bx = bLeft ? this.left + 2 : this.right - 12;
          var aim = Math.atan2(pc.y - y, pc.x - bx);
          for (var i = 0; i < c.bulletCount; i++) {
            var ba = aim + (i - (c.bulletCount - 1) / 2) * c.bulletSpread;
            shoot(world, { x: bx, y: y, vx: Math.cos(ba) * c.bulletSpeed, vy: Math.sin(ba) * c.bulletSpeed, delay: c.bulletWarn, life: 5 });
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

  var BOSS_TYPES = { ceo: TechCeo, drill: SteamDrill, cutter: ClearCutter, king: MachineKing, network: TheNetwork };

  // Hook everything into world.js.
  var C = J.world.CONSTRUCTORS;
  C.tentacle = Tentacle;
  C.switch = Switch;
  C.boss = function (o, level, world) {
    var kind = BOSSES[level.theme] || BOSSES.classic;
    var b = new BOSS_TYPES[kind.look](o, level, world, kind);
    b.world = world; // so the HUD can read the kill count and switches
    return b;
  };

  J.world.BOSSES = BOSSES;
  J.world.BOSS_NUMBERS = BOSS_NUMBERS;
  J.world.BOSS_TYPES = BOSS_TYPES;
  // Shared with the later bosses (js/finalbosses.js).
  J.bossKit = { initBoss: initBoss, bossClass: bossClass, groundBelow: groundBelow, wallsAround: wallsAround, spawnWalker: spawnWalker, countAlive: countAlive, clearAttacks: clearAttacks, fightStarted: fightStarted, glowFor: glowFor, GLOW_TIME: GLOW_TIME };
})();
