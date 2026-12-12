// render.js
// Everything that draws on the screen lives here. Both the game and the level editor use it.
//
// These are PLACEHOLDER graphics: flat colours and simple shapes.
// When you want real art later, this is the only file you need to change.
// For example, drawTile() could draw an image from a sprite sheet instead of a rectangle.

var Jumper = (globalThis.Jumper = globalThis.Jumper || {});

(function () {
  // All the colours in one place.
  var STYLE = {
    sky: "#9fd8ff",
    grid: "rgba(0, 0, 0, 0.10)",
    player: "#e53935",
    playerEye: "#ffffff",
    tiles: {
      "#": { fill: "#7a5230", top: "#4caf50" }, // ground: brown with a green grass top
      B: { fill: "#b5523b", line: "#7a3426" }, // brick
      I: { fill: "#c8f1ff", line: "#7fcbe8" }, // ice
      J: { fill: "#ff5fae", line: "#b8226f" }, // bounce pad
      "-": { fill: "#a0703c", line: "#6b4720" }, // one-way platform
      "^": { fill: "#9e9e9e", line: "#5f5f5f" }, // spikes (all four directions)
      v: { fill: "#9e9e9e", line: "#5f5f5f" },
      "<": { fill: "#9e9e9e", line: "#5f5f5f" },
      ">": { fill: "#9e9e9e", line: "#5f5f5f" },
      F: { fill: "#ff6d00", top: "#ffd600" }, // fire
    },
    fire: { outer: "#ff6d00", inner: "#ffd600" },
    metal: "#607d8b",
    metalDark: "#37474f",
    enemy: "#6a1b9a",
    platform: "#8d6e63",
    crumble: "#c8a165",
    objects: {
      spawn: "#e53935",
      coin: "#ffd600",
      checkpoint: "#1e88e5",
      checkpointActive: "#43a047",
      goal: "#43a047",
    },
  };

  // Draw one block of type ch with its top-left corner at (x, y), size s pixels.
  // above (optional) is the block directly above, so ground only gets grass on its top layer.
  function drawTile(ctx, ch, x, y, s, above, time) {
    var st = STYLE.tiles[ch];
    if (!st) return; // empty
    var k = s / 32; // scale factor so the shapes look right at any size

    if (ch === "#") {
      ctx.fillStyle = st.fill;
      ctx.fillRect(x, y, s, s);
      if (above !== "#" && above !== "F") {
        ctx.fillStyle = st.top;
        ctx.fillRect(x, y, s, 6 * k);
      }
    } else if (ch === "B") {
      ctx.fillStyle = st.fill;
      ctx.fillRect(x, y, s, s);
      ctx.strokeStyle = st.line;
      ctx.lineWidth = Math.max(1, 2 * k);
      ctx.beginPath();
      ctx.moveTo(x, y + s / 2);
      ctx.lineTo(x + s, y + s / 2);
      ctx.moveTo(x + s / 2, y);
      ctx.lineTo(x + s / 2, y + s / 2);
      ctx.moveTo(x + s / 4, y + s / 2);
      ctx.lineTo(x + s / 4, y + s);
      ctx.moveTo(x + (3 * s) / 4, y + s / 2);
      ctx.lineTo(x + (3 * s) / 4, y + s);
      ctx.stroke();
      ctx.strokeRect(x + k, y + k, s - 2 * k, s - 2 * k);
    } else if (ch === "I") {
      ctx.fillStyle = st.fill;
      ctx.fillRect(x, y, s, s);
      ctx.strokeStyle = st.line;
      ctx.lineWidth = Math.max(1, 2 * k);
      ctx.beginPath();
      ctx.moveTo(x + 6 * k, y + 20 * k);
      ctx.lineTo(x + 14 * k, y + 8 * k);
      ctx.moveTo(x + 16 * k, y + 26 * k);
      ctx.lineTo(x + 26 * k, y + 12 * k);
      ctx.stroke();
    } else if (ch === "J") {
      ctx.fillStyle = st.line;
      ctx.fillRect(x + 4 * k, y + 12 * k, s - 8 * k, s - 12 * k);
      ctx.fillStyle = st.fill;
      ctx.fillRect(x, y, s, 12 * k);
    } else if (ch === "-") {
      ctx.fillStyle = st.fill;
      ctx.fillRect(x, y, s, 10 * k);
      ctx.fillStyle = st.line;
      ctx.fillRect(x, y + 8 * k, s, 2 * k);
    } else if (ch === "^" || ch === "v" || ch === "<" || ch === ">") {
      drawSpikes(ctx, ch, x, y, s, st);
    } else if (ch === "F") {
      // A pool of fire with flickering flame tips.
      var t = time || 0;
      ctx.fillStyle = st.fill;
      ctx.fillRect(x, y + 10 * k, s, s - 10 * k);
      ctx.fillStyle = st.top;
      ctx.beginPath();
      ctx.moveTo(x, y + s);
      for (var j = 0; j <= 4; j++) {
        var fx = x + (j * s) / 4;
        var fh = (8 + 6 * Math.sin(t * 9 + j * 2 + x * 0.1)) * k;
        ctx.lineTo(fx, y + 12 * k - fh + 8 * k);
      }
      ctx.lineTo(x + s, y + s);
      ctx.closePath();
      ctx.globalAlpha = 0.9;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = st.fill;
      ctx.fillRect(x, y + 20 * k, s, s - 20 * k);
    }
  }

  // Four spikes pointing in the direction of ch: ^ up, v down, < left, > right.
  function drawSpikes(ctx, ch, x, y, s, st) {
    ctx.save();
    ctx.translate(x + s / 2, y + s / 2);
    ctx.rotate({ "^": 0, ">": Math.PI / 2, v: Math.PI, "<": -Math.PI / 2 }[ch]);
    ctx.fillStyle = st.fill;
    ctx.strokeStyle = st.line;
    ctx.lineWidth = Math.max(1, s / 32);
    ctx.beginPath();
    for (var i = 0; i < 4; i++) {
      var left = -s / 2 + (i * s) / 4;
      ctx.moveTo(left, s / 2);
      ctx.lineTo(left + s / 8, 0);
      ctx.lineTo(left + s / 4, s / 2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Draw one object with its tile's top-left corner at (x, y), tile size s.
  // time (seconds) is used for small animations; state can mark a checkpoint as active.
  // o can be an object from the level ({ type, x, y, dir... }) or just a type name like "coin".
  function drawObject(ctx, o, x, y, s, time, state) {
    var type = typeof o === "string" ? o : o.type;
    var k = s / 32;
    time = time || 0;
    if (Jumper.objectTypes[type] && Jumper.objectTypes[type].obstacle) {
      drawObstacleIcon(ctx, type, typeof o === "string" ? {} : o, x, y, s);
      return;
    }
    if (type === "spawn") {
      // A ghost outline of the player.
      ctx.strokeStyle = STYLE.objects.spawn;
      ctx.lineWidth = Math.max(1, 2 * k);
      ctx.setLineDash([4 * k, 3 * k]);
      ctx.strokeRect(x + 4 * k, y + 2 * k, 24 * k, 30 * k);
      ctx.setLineDash([]);
      ctx.fillStyle = STYLE.objects.spawn;
      ctx.font = "bold " + Math.round(12 * k) + "px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("P", x + s / 2, y + s / 2 + k);
    } else if (type === "coin") {
      var bob = Math.sin(time * 4) * 2 * k;
      ctx.fillStyle = STYLE.objects.coin;
      ctx.beginPath();
      ctx.arc(x + s / 2, y + s / 2 + bob, 8 * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#c79a00";
      ctx.lineWidth = Math.max(1, 2 * k);
      ctx.stroke();
    } else if (type === "checkpoint" || type === "goal") {
      var color =
        type === "goal" ? STYLE.objects.goal : state === "active" ? STYLE.objects.checkpointActive : STYLE.objects.checkpoint;
      ctx.fillStyle = "#555";
      ctx.fillRect(x + 6 * k, y + 2 * k, 3 * k, s - 2 * k); // pole
      ctx.fillStyle = color;
      ctx.beginPath(); // flag
      ctx.moveTo(x + 9 * k, y + 3 * k);
      ctx.lineTo(x + (type === "goal" ? 28 : 22) * k, y + 9 * k);
      ctx.lineTo(x + 9 * k, y + 15 * k);
      ctx.closePath();
      ctx.fill();
      if (type === "goal") {
        ctx.fillStyle = "#fff";
        ctx.font = "bold " + Math.round(9 * k) + "px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("★", x + 15 * k, y + 9 * k);
      }
    }
  }

  // ---------- Obstacles ----------
  // Shapes shared by the editor (still pictures) and the game (moving entities).

  function drawNozzle(ctx, dir, x, y, s) {
    ctx.fillStyle = STYLE.metalDark;
    ctx.fillRect(x, y, s, s);
    ctx.fillStyle = STYLE.metal;
    ctx.fillRect(x + s * 0.12, y + s * 0.12, s * 0.76, s * 0.76);
    // the opening, on the side the flame comes out of
    ctx.fillStyle = "#212121";
    var o = s * 0.3,
      t = s * 0.18;
    if (dir === "up") ctx.fillRect(x + o, y, s - 2 * o, t);
    if (dir === "down") ctx.fillRect(x + o, y + s - t, s - 2 * o, t);
    if (dir === "left") ctx.fillRect(x, y + o, t, s - 2 * o);
    if (dir === "right") ctx.fillRect(x + s - t, y + o, t, s - 2 * o);
  }

  // A flame filling box {x,y,w,h}; dir says which way it points. strength 0..1 makes it thinner.
  function drawFlame(ctx, box, dir, strength, time) {
    var vertical = dir === "up" || dir === "down";
    var wobble = Math.sin(time * 30) * 2;
    ctx.fillStyle = STYLE.fire.outer;
    if (vertical) {
      var w = box.w * strength + wobble;
      ctx.fillRect(box.x + (box.w - w) / 2, box.y, w, box.h);
      ctx.fillStyle = STYLE.fire.inner;
      ctx.fillRect(box.x + (box.w - w / 2) / 2, box.y, w / 2, box.h);
    } else {
      var h = box.h * strength + wobble;
      ctx.fillRect(box.x, box.y + (box.h - h) / 2, box.w, h);
      ctx.fillStyle = STYLE.fire.inner;
      ctx.fillRect(box.x, box.y + (box.h - h / 2) / 2, box.w, h / 2);
    }
  }

  function drawFireball(ctx, cx, cy, r) {
    ctx.fillStyle = STYLE.fire.outer;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = STYLE.fire.inner;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCrusherBody(ctx, x, y, w, h) {
    ctx.fillStyle = STYLE.metalDark;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = STYLE.metal;
    ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
    // angry eyes
    ctx.fillStyle = "#fff";
    ctx.fillRect(x + w * 0.22, y + h * 0.35, w * 0.18, h * 0.16);
    ctx.fillRect(x + w * 0.6, y + h * 0.35, w * 0.18, h * 0.16);
    ctx.fillStyle = "#000";
    ctx.fillRect(x + w * 0.27, y + h * 0.4, w * 0.08, h * 0.1);
    ctx.fillRect(x + w * 0.65, y + h * 0.4, w * 0.08, h * 0.1);
    // teeth along the bottom
    ctx.fillStyle = "#cfd8dc";
    for (var i = 0; i < 4; i++) {
      var tx = x + (i * w) / 4;
      ctx.beginPath();
      ctx.moveTo(tx, y + h - 2);
      ctx.lineTo(tx + w / 8, y + h + 6 * (w / 64));
      ctx.lineTo(tx + w / 4, y + h - 2);
      ctx.fill();
    }
  }

  function drawCrumbleBlock(ctx, x, y, s) {
    ctx.fillStyle = STYLE.crumble;
    ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = "#7a5a2e";
    ctx.lineWidth = Math.max(1, s / 16);
    ctx.beginPath();
    ctx.moveTo(x + s * 0.2, y);
    ctx.lineTo(x + s * 0.45, y + s * 0.5);
    ctx.lineTo(x + s * 0.3, y + s);
    ctx.moveTo(x + s * 0.45, y + s * 0.5);
    ctx.lineTo(x + s * 0.85, y + s * 0.4);
    ctx.stroke();
    ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
  }

  function drawPlatformBody(ctx, x, y, w, h) {
    ctx.fillStyle = STYLE.platform;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#5d4037";
    ctx.fillRect(x, y + h - 3, w, 3);
    ctx.fillStyle = "#d7ccc8";
    for (var i = 1; i < 3; i++) ctx.fillRect(x + (i * w) / 3 - 1, y + 2, 2, h - 5);
  }

  function drawEnemyBody(ctx, x, y, w, h, facing, squashed) {
    if (squashed) {
      y += h * 0.6;
      h *= 0.4;
    }
    ctx.fillStyle = STYLE.enemy;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + h * 0.4);
    ctx.quadraticCurveTo(x + w / 2, y - h * 0.3, x + w, y + h * 0.4);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
    if (!squashed) {
      ctx.fillStyle = "#fff";
      var ex = facing < 0 ? x + w * 0.15 : x + w * 0.55;
      ctx.fillRect(ex, y + h * 0.3, w * 0.3, h * 0.3);
      ctx.fillStyle = "#000";
      ctx.fillRect(ex + (facing < 0 ? 0 : w * 0.15), y + h * 0.38, w * 0.15, h * 0.2);
    }
  }

  // Editor picture of an obstacle at its tile. o may have dir / toX / toY.
  function drawObstacleIcon(ctx, type, o, x, y, s) {
    var dir = o.dir || "up";
    if (type === "flamejet") {
      drawNozzle(ctx, dir, x, y, s);
      // a small arrow-like flame showing the direction
      var d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
      var fb = { x: x + d[0] * s * 0.6 + s * 0.25, y: y + d[1] * s * 0.6 + s * 0.25, w: s * 0.5, h: s * 0.5 };
      if (o.x === undefined) fb = null; // palette icon: just the nozzle
      if (fb) drawFireball(ctx, fb.x + fb.w / 2, fb.y + fb.h / 2, s * 0.18);
    } else if (type === "firebar") {
      ctx.fillStyle = STYLE.metalDark;
      ctx.fillRect(x, y, s, s);
      for (var i = 1; i <= 3; i++) drawFireball(ctx, x + s / 2 + i * s * 0.3, y + s / 2, s * 0.16);
      if (o.x === undefined) return;
    } else if (type === "platform") {
      var full = o.x !== undefined; // in the palette, squeeze it into one tile
      drawPlatformBody(ctx, x, y, full ? 3 * s : s, (s * 14) / 32);
    } else if (type === "crumble") {
      drawCrumbleBlock(ctx, x, y, s);
    } else if (type === "crusher") {
      var size = o.x !== undefined ? 2 * s : s;
      drawCrusherBody(ctx, x, y, size, size - (o.x !== undefined ? 0 : s * 0.15));
    } else if (type === "enemy") {
      var ew = (26 / 32) * s,
        eh = (22 / 32) * s;
      drawEnemyBody(ctx, x + (s - ew) / 2, y + s - eh, ew, eh, -1, false);
    }
  }

  // Draw a moving obstacle during play. view = camera.
  function drawEntity(ctx, e, view, world) {
    var vx = view.x,
      vy = view.y,
      s = Jumper.config.TILE_SIZE;
    var time = world.time;
    if (e.type === "flamejet") {
      var box = e.flameBox(world.level);
      if (box && e.phase !== "off") {
        var b = { x: box.x - vx, y: box.y - vy, w: box.w, h: box.h };
        if (e.phase === "warn") {
          // short puff near the nozzle as a warning
          var len = 10;
          if (e.dir === "up") b = { x: b.x, y: b.y + b.h - len, w: b.w, h: len };
          if (e.dir === "down") b = { x: b.x, y: b.y, w: b.w, h: len };
          if (e.dir === "left") b = { x: b.x + b.w - len, y: b.y, w: len, h: b.h };
          if (e.dir === "right") b = { x: b.x, y: b.y, w: len, h: b.h };
          drawFlame(ctx, b, e.dir, 0.5, time);
        } else {
          drawFlame(ctx, b, e.dir, 1, time);
        }
      }
      drawNozzle(ctx, e.dir, e.x - vx, e.y - vy, s);
    } else if (e.type === "firebar") {
      ctx.fillStyle = STYLE.metalDark;
      ctx.fillRect(e.x - vx, e.y - vy, e.w, e.h);
      ctx.fillStyle = STYLE.metal;
      ctx.fillRect(e.x - vx + 6, e.y - vy + 6, e.w - 12, e.h - 12);
      var r = Jumper.world.OBSTACLES.fireBar.ballRadius;
      e.balls().forEach(function (ball) {
        drawFireball(ctx, ball.x - vx, ball.y - vy, r);
      });
    } else if (e.type === "platform") {
      drawPlatformBody(ctx, e.x - vx, e.y - vy, e.w, e.h);
    } else if (e.type === "crumble") {
      var jiggle = e.state === "shaking" ? Math.sin(time * 80) * 2 : 0;
      if (e.state === "falling") ctx.globalAlpha = Math.max(0, 1 - (e.y - e.homeY) / 200);
      drawCrumbleBlock(ctx, e.x - vx + jiggle, e.y - vy, s);
      ctx.globalAlpha = 1;
    } else if (e.type === "crusher") {
      var shake = e.state === "shaking" ? Math.sin(time * 90) * 2 : 0;
      drawCrusherBody(ctx, e.x - vx + shake, e.y - vy, e.w, e.h);
    } else if (e.type === "enemy") {
      if (e.state === "gone") return;
      drawEnemyBody(ctx, e.x - vx, e.y - vy, e.w, e.h, e.vx < 0 ? -1 : 1, e.state === "squashed");
    }
  }

  // Pieces flying out when the player dies.
  function drawParticles(ctx, particles, view) {
    ctx.fillStyle = STYLE.player;
    particles.forEach(function (q) {
      ctx.globalAlpha = Math.max(0, Math.min(1, q.life * 2));
      ctx.fillRect(q.x - view.x - q.size / 2, q.y - view.y - q.size / 2, q.size, q.size);
    });
    ctx.globalAlpha = 1;
  }

  // Draw the sky and every visible block of the level.
  // view = { x, y, w, h } is the area of the level (in level pixels) that is on screen.
  // scale = how many screen pixels per level pixel (the editor uses this for zoom).
  function drawLevel(ctx, level, view, scale, options) {
    options = options || {};
    var T = Jumper.config.TILE_SIZE;
    var s = T * scale;
    ctx.fillStyle = STYLE.sky;
    ctx.fillRect(0, 0, view.w * scale, view.h * scale);

    var x0 = Math.max(0, Math.floor(view.x / T));
    var y0 = Math.max(0, Math.floor(view.y / T));
    var x1 = Math.min(level.width - 1, Math.floor((view.x + view.w) / T));
    var y1 = Math.min(level.height - 1, Math.floor((view.y + view.h) / T));

    for (var ty = y0; ty <= y1; ty++) {
      for (var tx = x0; tx <= x1; tx++) {
        var ch = level.grid[ty][tx];
        var above = ty > 0 ? level.grid[ty - 1][tx] : ".";
        if (ch !== ".") drawTile(ctx, ch, (tx * T - view.x) * scale, (ty * T - view.y) * scale, s, above, options.time);
      }
    }

    if (options.grid) {
      ctx.strokeStyle = STYLE.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var gx = x0; gx <= x1 + 1; gx++) {
        var px = Math.round((gx * T - view.x) * scale) + 0.5;
        ctx.moveTo(px, (y0 * T - view.y) * scale);
        ctx.lineTo(px, ((y1 + 1) * T - view.y) * scale);
      }
      for (var gy = y0; gy <= y1 + 1; gy++) {
        var py = Math.round((gy * T - view.y) * scale) + 0.5;
        ctx.moveTo((x0 * T - view.x) * scale, py);
        ctx.lineTo(((x1 + 1) * T - view.x) * scale, py);
      }
      ctx.stroke();
    }
  }

  // Draw the player: a red box with an eye showing which way it faces.
  // pop (0..1, optional) shrinks the player, used for the "appear" effect after respawning.
  function drawPlayer(ctx, p, view, pop) {
    var x = p.x - view.x;
    var y = p.y - view.y;
    if (pop > 0) {
      ctx.save();
      var scale = 1 - pop;
      ctx.translate(x + p.w / 2, y + p.h);
      ctx.scale(scale, scale);
      ctx.translate(-(x + p.w / 2), -(y + p.h));
      drawPlayer(ctx, p, view, 0);
      ctx.restore();
      return;
    }
    ctx.fillStyle = STYLE.player;
    ctx.fillRect(x, y, p.w, p.h);
    ctx.fillStyle = STYLE.playerEye;
    var eyeX = p.facing > 0 ? x + p.w - 9 : x + 4;
    ctx.fillRect(eyeX, y + 7, 5, 6);
  }

  Jumper.render = {
    STYLE: STYLE,
    drawTile: drawTile,
    drawObject: drawObject,
    drawLevel: drawLevel,
    drawPlayer: drawPlayer,
    drawEntity: drawEntity,
    drawParticles: drawParticles,
  };
})();
