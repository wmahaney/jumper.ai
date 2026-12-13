// physics.js
// The physics engine: moves the player, applies gravity, handles jumping,
// and stops the player from passing through blocks.
//
// How collision works, in plain steps (every 1/60th of a second):
//   1. Work out the new horizontal speed from the arrow keys.
//   2. Work out the new vertical speed from jumping and gravity.
//   3. Move sideways. If the player's box now overlaps a solid block, push it back out sideways.
//   4. Move up/down. If the box now overlaps a block, push it back out up or down.
//      Being pushed UP out of a block means we landed, so we are "on the ground".
// Doing sideways and up/down separately keeps the player from snagging on corners.
//
// Besides the grid of blocks, there can be "moving solids": boxes such as moving platforms,
// crushers and crumbling blocks (see world.js). They are passed in as a list and are
// treated just like blocks, except they can be anywhere, not just on the grid.
//
// Nothing in this file draws anything, so it also runs in the automated tests (tests/).

var Jumper = (globalThis.Jumper = globalThis.Jumper || {});

(function () {
  var EPS = 0.001; // a tiny distance so that exactly touching a block doesn't count as overlapping it

  // Move value toward target by at most maxDelta.
  function approach(value, target, maxDelta) {
    if (value < target) return Math.min(value + maxDelta, target);
    if (value > target) return Math.max(value - maxDelta, target);
    return value;
  }

  // Do two boxes {x, y, w, h} overlap?
  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // Make a new player whose top-left corner is at pixel (x, y).
  function createPlayer(x, y) {
    var size = Jumper.config.player;
    return {
      x: x,
      y: y,
      w: size.width,
      h: size.height,
      vx: 0, // horizontal speed (positive = right)
      vy: 0, // vertical speed (positive = down, like the screen)
      facing: 1, // 1 = right, -1 = left
      onGround: false,
      groundTile: null, // the block character we are standing on, e.g. "#" or "I"
      groundSolid: null, // the moving solid we are standing on, if any (see world.js)
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpHeld: false,
      jumpCutAvailable: false,
      dead: false,
      hearts: Jumper.config.player.hearts,
      hurtTimer: 0, // flashing after a hit: can't be hurt
      safeTimer: 0, // just bounced off a boss: can't be hurt (no flashing)
      runTime: 0, // how long we've been running the same way (John Henry speeds up)
    };
  }

  // Place a player so it stands in tile (tx, ty): centred sideways, feet on the bottom of the tile.
  function createPlayerAtTile(tx, ty) {
    var T = Jumper.config.TILE_SIZE;
    var size = Jumper.config.player;
    return createPlayer(tx * T + (T - size.width) / 2, (ty + 1) * T - size.height);
  }

  // Which tile columns/rows does the span from a to b cover?
  function tileSpan(a, b) {
    var T = Jumper.config.TILE_SIZE;
    return { first: Math.floor(a / T), last: Math.floor((b - EPS) / T) };
  }

  function isSolidTile(level, tx, ty) {
    return !!Jumper.tiles.get(Jumper.level.getTile(level, tx, ty)).solid;
  }

  // Step 3: move a body sideways and push it out of solid blocks and moving solids.
  // Works for anything with { x, y, w, h, vx } (the player, enemies...).
  // Returns true if it hit a wall.
  function moveX(body, level, dt, solids) {
    var T = Jumper.config.TILE_SIZE;
    var hit = false;
    body.x += body.vx * dt;
    var cols = tileSpan(body.x, body.x + body.w);
    var rows = tileSpan(body.y, body.y + body.h);
    for (var ty = rows.first; ty <= rows.last; ty++) {
      for (var tx = cols.first; tx <= cols.last; tx++) {
        if (!isSolidTile(level, tx, ty)) continue;
        if (body.vx > 0) body.x = tx * T - body.w; // hit a wall on the right
        else if (body.vx < 0) body.x = (tx + 1) * T; // hit a wall on the left
        hit = true;
      }
    }
    (solids || []).forEach(function (s) {
      if (s.oneWay || !overlaps(body, s)) return;
      if (body.vx > 0) body.x = s.x - body.w;
      else if (body.vx < 0) body.x = s.x + s.w;
      hit = true;
    });
    if (hit) body.vx = 0;
    return hit;
  }

  // Step 4: move a body up/down and push it out of blocks.
  // Returns what it landed on: { tile, solid, bouncy } (tile and solid are null if nothing).
  function moveY(body, level, dt, dropThrough, solids) {
    var T = Jumper.config.TILE_SIZE;
    var prevBottom = body.y + body.h;
    body.y += body.vy * dt;

    var cols = tileSpan(body.x, body.x + body.w);
    var rows = tileSpan(body.y, body.y + body.h);
    var landedOn = null;
    var landedSolid = null;
    var bouncy = false;
    var falling = body.vy >= 0;

    for (var ty = rows.first; ty <= rows.last; ty++) {
      for (var tx = cols.first; tx <= cols.last; tx++) {
        var ch = Jumper.level.getTile(level, tx, ty);
        var tile = Jumper.tiles.get(ch);
        var top = ty * T;

        if (tile.solid) {
          if (body.vy > 0) {
            body.y = top - body.h; // landed on top of the block
            body.vy = 0;
            landedOn = landedOn || ch;
            if (tile.bouncy) bouncy = true;
          } else if (body.vy < 0) {
            body.y = top + T; // bumped head on the block's underside
            body.vy = 0;
          }
        } else if (tile.oneWay && !dropThrough && falling && prevBottom <= top + EPS) {
          // One-way platforms only stop you when you come down onto them from above.
          body.y = top - body.h;
          body.vy = 0;
          landedOn = landedOn || ch;
        }
      }
    }

    (solids || []).forEach(function (s) {
      if (!overlaps(body, s)) return;
      if (s.oneWay) {
        // Moving platforms: like one-way platforms. Allow a few pixels of slack because they move.
        if (dropThrough || !falling || prevBottom > s.y + 6) return;
        body.y = s.y - body.h;
        body.vy = 0;
        landedSolid = s;
      } else if (body.vy >= 0 && prevBottom <= s.y + 6) {
        body.y = s.y - body.h;
        body.vy = 0;
        landedSolid = s;
      } else if (body.vy < 0) {
        body.y = s.y + s.h;
        body.vy = 0;
      }
    });

    // For friction, prefer the block directly under the middle of the body.
    if (landedOn) {
      var under = Jumper.level.getTile(level, Math.floor((body.x + body.w / 2) / T), Math.floor((body.y + body.h + 1) / T));
      var underTile = Jumper.tiles.get(under);
      if (underTile.solid || underTile.oneWay) landedOn = under;
    }
    return { tile: landedOn, solid: landedSolid, bouncy: bouncy };
  }

  // The part of a hazard tile that hurts, as a box. Spikes only hurt near their points.
  function hazardBox(kind, tx, ty) {
    var T = Jumper.config.TILE_SIZE;
    var x = tx * T,
      y = ty * T;
    switch (kind) {
      case "spikeUp":
        return { x: x + 4, y: y + T / 2, w: T - 8, h: T / 2 };
      case "spikeDown":
        return { x: x + 4, y: y, w: T - 8, h: T / 2 };
      case "spikeLeft":
        return { x: x + T / 2, y: y + 4, w: T / 2, h: T - 8 };
      case "spikeRight":
        return { x: x, y: y + 4, w: T / 2, h: T - 8 };
      case "fire":
      case "sludge":
      case "lava":
        return { x: x + 3, y: y + 8, w: T - 6, h: T - 8 };
    }
    return null;
  }

  // Are we touching a hazard block (spikes, fire)?
  function touchingHazard(p, level) {
    var cols = tileSpan(p.x - 1, p.x + p.w + 1);
    var rows = tileSpan(p.y - 1, p.y + p.h + 1);
    for (var ty = rows.first; ty <= rows.last; ty++) {
      for (var tx = cols.first; tx <= cols.last; tx++) {
        var kind = Jumper.tiles.get(Jumper.level.getTile(level, tx, ty)).hazard;
        if (!kind) continue;
        if (overlaps(p, hazardBox(kind, tx, ty))) return kind;
      }
    }
    return false;
  }

  // Is the body stuck inside something solid? (Happens when a crusher or wall squeezes you.)
  function isSquashed(p, level, solids) {
    var inset = { x: p.x + 4, y: p.y + 4, w: p.w - 8, h: p.h - 8 };
    var cols = tileSpan(inset.x, inset.x + inset.w);
    var rows = tileSpan(inset.y, inset.y + inset.h);
    for (var ty = rows.first; ty <= rows.last; ty++) {
      for (var tx = cols.first; tx <= cols.last; tx++) {
        if (ty >= 0 && isSolidTile(level, tx, ty)) return true;
      }
    }
    return (solids || []).some(function (s) {
      return !s.oneWay && overlaps(inset, s);
    });
  }

  // Advance the player by dt seconds.
  //   input  = { left, right, jump, down }  (true while the key is held)
  //   solids = optional list of moving solids { x, y, w, h, oneWay } from world.js
  // Returns a list of event names that happened this step: "jump", "land", "bounce", "die".
  function step(p, level, input, dt, solids) {
    var P = Jumper.config.physics;
    var events = [];
    if (p.dead) return events;

    // --- Jump timers -------------------------------------------------------
    // "Jump buffer": remember a jump press for a moment, so pressing slightly early still works.
    var jumpPressed = input.jump && !p.jumpHeld;
    p.jumpHeld = !!input.jump;
    if (jumpPressed) p.jumpBufferTimer = P.jumpBufferTime;
    else p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);

    // "Coyote time": you can still jump for a moment after walking off a ledge.
    if (p.onGround) p.coyoteTimer = P.coyoteTime;
    else p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);

    // --- Step 1: horizontal speed -------------------------------------------
    var dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    var accel = p.onGround ? P.groundAccel : P.airAccel;
    var decel = p.onGround ? P.groundDecel : P.airDecel;
    if (p.onGround && Jumper.tiles.get(p.groundTile).slippery) {
      accel *= P.iceAccelMultiplier;
      decel *= P.iceDecelMultiplier;
    }
    if (dir !== 0) {
      // Turning around also uses the braking strength, so changing direction feels snappy.
      var turning = p.vx !== 0 && Math.sign(p.vx) !== dir;
      // Speeding up: the longer you keep running the same way, the higher your top speed.
      // The timer keeps counting in the air, so a jump never costs him the speed he has built up.
      if (turning) p.runTime = 0;
      else p.runTime = Math.min(P.sprintTime, (p.runTime || 0) + dt);
      var top = P.runSpeed + (P.sprintSpeed - P.runSpeed) * ((p.runTime || 0) / P.sprintTime);
      // Already going faster than the top speed (thrown by a boss, say): slow down gently, don't snap.
      var rate = Math.abs(p.vx) > top && !turning ? decel : turning ? accel + decel : accel;
      p.vx = approach(p.vx, dir * top, rate * dt);
      p.facing = dir;
    } else {
      // Letting go in the air keeps the build-up (and nearly all the speed); only stopping on the ground loses it.
      if (p.onGround) p.runTime = 0;
      p.vx = approach(p.vx, 0, decel * dt);
    }

    // --- Step 2: jumping and gravity ----------------------------------------
    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
      p.vy = -P.jumpSpeed;
      p.jumpBufferTimer = 0;
      p.coyoteTimer = 0;
      p.onGround = false;
      p.jumpCutAvailable = true;
      events.push("jump");
    }
    // Let go of jump while still going up = shorter jump.
    if (!input.jump && p.jumpCutAvailable && p.vy < 0) {
      p.vy *= P.jumpCutMultiplier;
      p.jumpCutAvailable = false;
    }
    if (p.vy >= 0) p.jumpCutAvailable = false;

    // Floaty jumps: weaker gravity near the top of a jump while the jump key is held.
    var hanging = input.jump && !p.onGround && Math.abs(p.vy) < P.hangSpeed;
    var pull = P.gravity * (hanging ? P.hangGravity : 1) * (p.vy > 0 ? P.fallGravity || 1 : 1);
    p.vy = Math.min(p.vy + pull * dt, P.maxFallSpeed);

    // --- Steps 3 and 4: move and collide ------------------------------------
    var wasOnGround = p.onGround;
    if (moveX(p, level, dt, solids)) p.runTime = 0; // ran into a wall
    var landing = moveY(p, level, dt, !!input.down, solids);

    p.onGround = landing.tile !== null || landing.solid !== null;
    p.groundTile = landing.tile;
    p.groundSolid = landing.solid;
    if (p.onGround && !wasOnGround) events.push("land");

    if (landing.bouncy) {
      p.vy = -(input.jump ? P.bounceHeldSpeed : P.bounceSpeed); // hold jump for a higher bounce
      p.onGround = false;
      p.coyoteTimer = 0;
      p.jumpCutAvailable = false;
      events.push("bounce");
    }

    // --- Dangers ------------------------------------------------------------
    // "fatal" = dies no matter how many hearts are left (falling out, getting squashed, train wheels).
    var T = Jumper.config.TILE_SIZE;
    var fellOut = p.y > level.height * T + 64;
    var underTrain = level.train && p.y + p.h > (level.height - 1) * T + 4; // fell off the train: crushed by the wheels
    if (fellOut || underTrain || isSquashed(p, level, solids)) {
      p.dead = true;
      events.push("die", "fatal");
    } else {
      var hazard = touchingHazard(p, level);
      if (hazard) {
        p.dead = true;
        events.push("die");
        if (hazard === "lava") events.push("fatal"); // lava: no second chances
      }
    }
    return events;
  }

  Jumper.physics = {
    createPlayer: createPlayer,
    createPlayerAtTile: createPlayerAtTile,
    step: step,
    moveX: moveX,
    moveY: moveY,
    overlaps: overlaps,
    approach: approach,
    hazardBox: hazardBox,
    isSolidTile: isSolidTile,
    isSquashed: isSquashed,
  };
})();
