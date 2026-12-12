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
      "^": { fill: "#9e9e9e", line: "#5f5f5f" }, // spikes
    },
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
  function drawTile(ctx, ch, x, y, s, above) {
    var st = STYLE.tiles[ch];
    if (!st) return; // empty
    var k = s / 32; // scale factor so the shapes look right at any size

    if (ch === "#") {
      ctx.fillStyle = st.fill;
      ctx.fillRect(x, y, s, s);
      if (above !== "#") {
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
    } else if (ch === "^") {
      ctx.fillStyle = st.fill;
      ctx.strokeStyle = st.line;
      ctx.lineWidth = Math.max(1, k);
      ctx.beginPath();
      for (var i = 0; i < 4; i++) {
        var left = x + (i * s) / 4;
        ctx.moveTo(left, y + s);
        ctx.lineTo(left + s / 8, y + s / 2);
        ctx.lineTo(left + s / 4, y + s);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Draw one object with its tile's top-left corner at (x, y), tile size s.
  // time (seconds) is used for small animations; state can mark a checkpoint as active.
  function drawObject(ctx, type, x, y, s, time, state) {
    var k = s / 32;
    time = time || 0;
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
        if (ch !== ".") drawTile(ctx, ch, (tx * T - view.x) * scale, (ty * T - view.y) * scale, s, above);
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
  function drawPlayer(ctx, p, view) {
    var x = p.x - view.x;
    var y = p.y - view.y;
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
  };
})();
