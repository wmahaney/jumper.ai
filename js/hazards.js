// hazards.js
// The bigger set-piece hazards of the later worlds (the simple obstacles are in world.js):
//   oncoming train (World 2), falling tree (World 3), gear and lights out / lights on (World 4).
// Each is an "entity" like the obstacles in world.js: update(dt, world), solid(), hurts(player).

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

  C.train = TrainTrigger;
  C.oncoming = OncomingTrain;
  C.fallingtree = FallingTree;
  C.gear = Gear;
  C.lightsout = LightsTrigger;
  C.lightson = LightsTrigger;
  J.world.TRAIN = TRAIN;
  J.world.TREE = TREE;
  J.world.GEAR = GEAR;
})();
