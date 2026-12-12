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
// Nothing in this file draws anything, so it also runs in the automated tests (tests/physics.test.js).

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
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpHeld: false,
      jumpCutAvailable: false,
      dead: false,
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

  // Step 3: move sideways and push out of solid blocks.
  function moveX(p, level, dt) {
    var T = Jumper.config.TILE_SIZE;
    p.x += p.vx * dt;
    var cols = tileSpan(p.x, p.x + p.w);
    var rows = tileSpan(p.y, p.y + p.h);
    for (var ty = rows.first; ty <= rows.last; ty++) {
      for (var tx = cols.first; tx <= cols.last; tx++) {
        if (!Jumper.tiles.get(Jumper.level.getTile(level, tx, ty)).solid) continue;
        if (p.vx > 0) {
          p.x = tx * T - p.w; // hit a wall on the right
          p.vx = 0;
        } else if (p.vx < 0) {
          p.x = (tx + 1) * T; // hit a wall on the left
          p.vx = 0;
        }
      }
    }
  }

  // Step 4: move up/down and push out of blocks. Returns what we landed on (or null).
  function moveY(p, level, dt, dropThrough) {
    var T = Jumper.config.TILE_SIZE;
    var prevBottom = p.y + p.h;
    p.y += p.vy * dt;

    var cols = tileSpan(p.x, p.x + p.w);
    var rows = tileSpan(p.y, p.y + p.h);
    var landedOn = null;
    var bouncy = false;

    for (var ty = rows.first; ty <= rows.last; ty++) {
      for (var tx = cols.first; tx <= cols.last; tx++) {
        var ch = Jumper.level.getTile(level, tx, ty);
        var tile = Jumper.tiles.get(ch);
        var top = ty * T;

        if (tile.solid) {
          if (p.vy > 0) {
            p.y = top - p.h; // landed on top of the block
            p.vy = 0;
            landedOn = landedOn || ch;
            if (tile.bouncy) bouncy = true;
          } else if (p.vy < 0) {
            p.y = top + T; // bumped head on the block's underside
            p.vy = 0;
          }
        } else if (tile.oneWay && !dropThrough && p.vy >= 0 && prevBottom <= top + EPS) {
          // One-way platforms only stop you when you come down onto them from above.
          p.y = top - p.h;
          p.vy = 0;
          landedOn = landedOn || ch;
        }
      }
    }

    // For friction, prefer the block directly under the middle of the player.
    if (landedOn) {
      var under = Jumper.level.getTile(level, Math.floor((p.x + p.w / 2) / T), Math.floor((p.y + p.h + 1) / T));
      var underTile = Jumper.tiles.get(under);
      if (underTile.solid || underTile.oneWay) landedOn = under;
    }
    return { tile: landedOn, bouncy: bouncy };
  }

  // Are we touching spikes? Spikes only hurt in the bottom half of their tile, a little inset.
  function touchingHazard(p, level) {
    var T = Jumper.config.TILE_SIZE;
    var cols = tileSpan(p.x, p.x + p.w);
    var rows = tileSpan(p.y, p.y + p.h);
    for (var ty = rows.first; ty <= rows.last; ty++) {
      for (var tx = cols.first; tx <= cols.last; tx++) {
        if (!Jumper.tiles.get(Jumper.level.getTile(level, tx, ty)).hazard) continue;
        var spikeBox = { x: tx * T + 4, y: ty * T + T / 2, w: T - 8, h: T / 2 };
        if (overlaps(p, spikeBox)) return true;
      }
    }
    return false;
  }

  // Advance the player by dt seconds.
  //   input = { left, right, jump, down }  (true while the key is held)
  // Returns a list of event names that happened this step: "jump", "land", "bounce", "die".
  function step(p, level, input, dt) {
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
      p.vx = approach(p.vx, dir * P.runSpeed, (turning ? accel + decel : accel) * dt);
      p.facing = dir;
    } else {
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

    p.vy = Math.min(p.vy + P.gravity * dt, P.maxFallSpeed);

    // --- Steps 3 and 4: move and collide ------------------------------------
    var wasOnGround = p.onGround;
    moveX(p, level, dt);
    var landing = moveY(p, level, dt, !!input.down);

    p.onGround = landing.tile !== null;
    p.groundTile = landing.tile;
    if (p.onGround && !wasOnGround) events.push("land");

    if (landing.bouncy) {
      p.vy = -P.bounceSpeed;
      p.onGround = false;
      p.coyoteTimer = 0;
      p.jumpCutAvailable = false;
      events.push("bounce");
    }

    // --- Dangers ------------------------------------------------------------
    var fellOut = p.y > level.height * Jumper.config.TILE_SIZE + 64;
    if (fellOut || touchingHazard(p, level)) {
      p.dead = true;
      events.push("die");
    }
    return events;
  }

  Jumper.physics = {
    createPlayer: createPlayer,
    createPlayerAtTile: createPlayerAtTile,
    step: step,
    overlaps: overlaps,
    approach: approach,
  };
})();
