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
    johnHenry: {
      skin: "#6b4226",
      hair: "#1b1b1b",
      cap: "#546e7a", // striped railroad cap
      capStripe: "#cfd8dc",
      shirt: "#b5532a", // rust work shirt
      denim: "#5b6236", // olive canvas overalls
      button: "#ffd54f",
      belt: "#4e342e",
      buckle: "#bdbdbd",
      spike: "#9e9e9e", // railroad spikes
      tie: "#6d4c41", // railroad tie wood
      tieGrain: "#4e342e",
      boots: "#3e2723",
      mouth: "#3b2314",
      handle: "#455a64", // steel hammer shaft
      handleBand: "#b0bec5",
      hammer: "#78909c",
      hammerDark: "#455a64",
      hammerShine: "#eceff1",
      glow: "#00e5ff", // the hammer's power strip
      eyePlate: "#90a4ae", // robot eye
      eyeGlow: "#ff1744",
      metalArm: "#90a4ae", // bionic arm
      metalArmDark: "#546e7a",
    },
    robot: {
      body: "#b0bec5",
      shade: "#78909c",
      visor: "#263238",
      eye: "#00e5ff",
      tread: "#37474f",
      light: "#ff1744",
    },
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
      // A faded John Henry where the player starts.
      ctx.save();
      ctx.globalAlpha *= 0.6;
      ctx.translate(x, y);
      ctx.scale(k, k);
      drawJohnHenry(ctx, 4, 2, 1, { kind: "stand" });
      ctx.restore();
    } else if (type === "coin") {
      var bob = Math.sin(time * 4) * 2 * k;
      ctx.fillStyle = STYLE.objects.coin;
      ctx.beginPath();
      ctx.arc(x + s / 2, y + s / 2 + bob, 8 * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#c79a00";
      ctx.lineWidth = Math.max(1, 2 * k);
      ctx.stroke();
    } else if (type === "checkpoint") {
      ctx.fillStyle = "#555";
      ctx.fillRect(x + 6 * k, y + 2 * k, 3 * k, s - 2 * k); // pole
      ctx.fillStyle = state === "active" ? STYLE.objects.checkpointActive : STYLE.objects.checkpoint;
      ctx.beginPath(); // flag
      ctx.moveTo(x + 9 * k, y + 3 * k);
      ctx.lineTo(x + 22 * k, y + 9 * k);
      ctx.lineTo(x + 9 * k, y + 15 * k);
      ctx.closePath();
      ctx.fill();
    } else if (type === "goal") {
      // End marker: a wooden railroad milepost with an "END" sign.
      ctx.fillStyle = "#6d4c41";
      ctx.fillRect(x + 13 * k, y + 8 * k, 6 * k, s - 8 * k);
      ctx.fillStyle = "#fff8e1";
      ctx.fillRect(x + 2 * k, y + 1 * k, 28 * k, 12 * k);
      ctx.strokeStyle = "#3e2723";
      ctx.lineWidth = Math.max(1, k);
      ctx.strokeRect(x + 2 * k, y + 1 * k, 28 * k, 12 * k);
      ctx.fillStyle = "#7b1f1f";
      ctx.font = "bold " + Math.round(9 * k) + "px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("END", x + 16 * k, y + 7.5 * k);
    } else if (type === "datacenter") {
      drawDataCenter(ctx, x, y, s, time, state === "destroyed");
    }
  }

  // The AI's data center: 3 tiles wide, 4 tall, full of blinking server racks,
  // with a big red AI eye on the roof. destroyed = a smoking pile of rubble.
  function drawDataCenter(ctx, x, y, s, time, destroyed) {
    var w = 3 * s,
      h = 4 * s,
      k = s / 32;
    if (destroyed) {
      ctx.fillStyle = "#37474f";
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x + w * 0.15, y + h - 26 * k);
      ctx.lineTo(x + w * 0.4, y + h - 40 * k);
      ctx.lineTo(x + w * 0.6, y + h - 22 * k);
      ctx.lineTo(x + w * 0.85, y + h - 34 * k);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#00e5ff";
      ctx.fillRect(x + w * 0.3, y + h - 20 * k, 4 * k, 3 * k);
      ctx.fillStyle = "rgba(80, 80, 80, 0.35)";
      for (var p = 0; p < 3; p++) {
        var r = (10 + p * 6) * k;
        ctx.beginPath();
        ctx.arc(x + w * (0.3 + p * 0.2), y + h - 50 * k - p * 18 * k - ((time * 20) % 20) * k, r, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    // building
    ctx.fillStyle = "#263238";
    ctx.fillRect(x, y + 10 * k, w, h - 10 * k);
    ctx.fillStyle = "#37474f";
    ctx.fillRect(x + 4 * k, y + 14 * k, w - 8 * k, h - 18 * k);
    // server racks with blinking lights
    for (var col = 0; col < 3; col++) {
      var rx = x + (8 + col * 30) * k;
      ctx.fillStyle = "#1c262b";
      ctx.fillRect(rx, y + 22 * k, 22 * k, h - 30 * k);
      for (var row = 0; row < 9; row++) {
        var on = Math.sin(time * 5 + col * 7 + row * 3) > 0;
        ctx.fillStyle = on ? (row % 3 === 0 ? "#76ff03" : "#00e5ff") : "#004d40";
        ctx.fillRect(rx + 3 * k, y + (26 + row * 11) * k, 4 * k, 3 * k);
        ctx.fillStyle = "#455a64";
        ctx.fillRect(rx + 9 * k, y + (26 + row * 11) * k, 10 * k, 3 * k);
      }
    }
    // roof with the AI eye
    ctx.fillStyle = "#455a64";
    ctx.fillRect(x - 2 * k, y + 6 * k, w + 4 * k, 6 * k);
    ctx.fillStyle = "#263238";
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 6 * k, 9 * k, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = Math.sin(time * 2) > -0.3 ? "#ff1744" : "#7f0000";
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 3 * k, 4 * k, 0, Math.PI * 2);
    ctx.fill();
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

  // Sweeper bot: a little AI robot on tank treads with a spinning brush out front,
  // a boxy body, a visor with one glowing eye, and a blinking antenna.
  // Placeholder art: replace this function with a sprite later.
  function drawEnemyBody(ctx, x, y, w, h, facing, squashed, time) {
    var C = STYLE.robot;
    var k = w / 26;
    time = time || 0;
    if (squashed) {
      // Flattened, with sparks flying out.
      ctx.fillStyle = C.tread;
      ctx.fillRect(x, y + h - 4 * k, w, 4 * k);
      ctx.fillStyle = C.shade;
      ctx.fillRect(x - 2 * k, y + h - 9 * k, w + 4 * k, 5 * k);
      ctx.fillStyle = "#ffeb3b";
      for (var i = 0; i < 3; i++) {
        ctx.fillRect(x + (4 + i * 8) * k, y + h - (14 + (i % 2) * 4) * k, 2 * k, 2 * k);
      }
      return;
    }
    // spinning brush at the front, by the ground
    var bx = facing < 0 ? x - 2 * k : x + w + 2 * k;
    ctx.strokeStyle = "#fbc02d";
    ctx.lineWidth = Math.max(1, k);
    ctx.beginPath();
    for (var bristle = 0; bristle < 6; bristle++) {
      var ang = time * 12 + (bristle * Math.PI) / 3;
      ctx.moveTo(bx, y + h - 4 * k);
      ctx.lineTo(bx + Math.cos(ang) * 4 * k, y + h - 4 * k + Math.sin(ang) * 4 * k);
    }
    ctx.stroke();
    // treads
    ctx.fillStyle = C.tread;
    ctx.fillRect(x + 1 * k, y + h - 6 * k, w - 2 * k, 6 * k);
    ctx.fillStyle = C.shade;
    for (var j = 0; j < 3; j++) {
      ctx.beginPath();
      ctx.arc(x + (6 + j * 7) * k, y + h - 3 * k, 2 * k, 0, Math.PI * 2);
      ctx.fill();
    }
    // body
    ctx.fillStyle = C.body;
    ctx.fillRect(x + 2 * k, y + 6 * k, w - 4 * k, h - 12 * k);
    ctx.fillStyle = C.shade;
    ctx.fillRect(x + 2 * k, y + h - 8 * k, w - 4 * k, 2 * k);
    // visor with one eye that looks where it is going
    ctx.fillStyle = C.visor;
    ctx.fillRect(x + 5 * k, y + 8 * k, w - 10 * k, 6 * k);
    ctx.fillStyle = C.eye;
    var eyeX = facing < 0 ? x + 6 * k : x + w - 12 * k;
    ctx.fillRect(eyeX, y + 9 * k, 6 * k, 4 * k);
    // antenna with a blinking light
    ctx.strokeStyle = C.visor;
    ctx.lineWidth = Math.max(1, k);
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 6 * k);
    ctx.lineTo(x + w / 2, y + 1 * k);
    ctx.stroke();
    ctx.fillStyle = Math.sin(time * 6) > 0 ? C.light : "#7f0000";
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 1 * k, 2 * k, 0, Math.PI * 2);
    ctx.fill();
  }

  // Servitor: a tall, thin AI servant robot with a domed head, one red slit eye, and long arms.
  // Stunned, it folds up into a cube with a dim light; sliding, it trails speed lines.
  function drawServitor(ctx, x, y, w, h, facing, state, time) {
    var C = STYLE.robot;
    var k = w / 24;
    time = time || 0;
    if (state === "stunned" || state === "sliding") {
      ctx.fillStyle = "#5c6bc0";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#3949ab";
      ctx.fillRect(x, y + h - 4 * k, w, 4 * k);
      ctx.fillRect(x + w / 2 - k, y, 2 * k, h);
      ctx.fillStyle = state === "sliding" || Math.sin(time * 10) > 0 ? "#ff1744" : "#5d0000";
      ctx.fillRect(x + w / 2 - 3 * k, y + 4 * k, 6 * k, 3 * k);
      if (state === "sliding") {
        ctx.strokeStyle = "rgba(255,255,255,0.7)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        var back = facing < 0 ? x + w + 4 : x - 4;
        var d = facing < 0 ? 1 : -1;
        for (var i = 0; i < 3; i++) {
          ctx.moveTo(back, y + 3 + i * 5);
          ctx.lineTo(back + d * 10, y + 3 + i * 5);
        }
        ctx.stroke();
      }
      return;
    }
    var step = Math.sin(time * 8) * 2 * k;
    // legs
    ctx.fillStyle = "#3949ab";
    ctx.fillRect(x + 6 * k + step, y + 22 * k, 4 * k, 8 * k);
    ctx.fillRect(x + 14 * k - step, y + 22 * k, 4 * k, 8 * k);
    // body
    ctx.fillStyle = "#5c6bc0";
    ctx.fillRect(x + 4 * k, y + 10 * k, 16 * k, 13 * k);
    ctx.fillStyle = C.eye;
    ctx.fillRect(x + 9 * k, y + 14 * k, 6 * k, 2 * k); // chest light
    // arms
    ctx.fillStyle = "#3949ab";
    var armX = facing < 0 ? x + 1 * k : x + 19 * k;
    ctx.fillRect(armX, y + 11 * k, 4 * k, 11 * k);
    // head
    ctx.fillStyle = "#7986cb";
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 8 * k, 7 * k, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x + 5 * k, y + 8 * k, 14 * k, 3 * k);
    ctx.fillStyle = "#ff1744";
    var eyeX = facing < 0 ? x + 6 * k : x + 12 * k;
    ctx.fillRect(eyeX, y + 5 * k, 6 * k, 2 * k);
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
    } else if (type === "servitor") {
      var sw = (24 / 32) * s,
        sh = (30 / 32) * s;
      drawServitor(ctx, x + (s - sw) / 2, y + s - sh, sw, sh, -1, "walking", 0);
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
      drawEnemyBody(ctx, e.x - vx, e.y - vy, e.w, e.h, e.vx < 0 ? -1 : 1, e.state === "squashed", time);
    } else if (e.type === "servitor") {
      if (e.state === "gone") return;
      drawServitor(ctx, e.x - vx, e.y - vy, e.w, e.h, e.vx < 0 ? -1 : 1, e.state, time);
    }
  }

  // Pieces flying out when the player dies.
  function drawParticles(ctx, particles, view) {
    var colors = [STYLE.johnHenry.denim, STYLE.johnHenry.shirt, STYLE.johnHenry.skin, STYLE.johnHenry.cap];
    particles.forEach(function (q, i) {
      ctx.fillStyle = q.color || colors[i % colors.length];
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
    var ps = pose(p);
    ps.swing = p.swing || 0;
    drawJohnHenry(ctx, x, y, p.facing, ps);
  }

  // Which way John Henry's legs are: "stand", "run" (with a step phase) or "jump".
  function pose(p) {
    if (!p.onGround) return { kind: "jump" };
    if (Math.abs(p.vx) > 20) return { kind: "run", phase: p.x * 0.12 };
    return { kind: "stand" };
  }

  // John Henry, the steel-driving man: overalls, work shirt, cap, and his hammer over his shoulder.
  // Drawn in the player's 24 x 30 hitbox at (x, y); the hammer pokes out behind him.
  // Placeholder art: replace this function with a sprite later.
  function drawJohnHenry(ctx, x, y, facing, ps) {
    var C = STYLE.johnHenry;
    ctx.save();
    if (facing < 0) {
      // draw him facing right, mirrored, so all his gear flips with him
      ctx.translate(x + 24, y);
      ctx.scale(-1, 1);
    } else {
      ctx.translate(x, y);
    }

    // How his body moves: bobbing up and down and leaning forward while running,
    // and lifting while in the air. Everything above the legs shifts together.
    var bob = 0,
      lean = 0,
      jiggle = 0;
    if (ps.kind === "run") {
      bob = -Math.round(Math.abs(Math.sin(ps.phase)) * 2);
      lean = 1;
      jiggle = Math.sin(ps.phase * 2);
    } else if (ps.kind === "jump") {
      bob = -1;
      jiggle = 1;
    }

    // ---- Gear strapped to his back (drawn first, behind him) ----
    ctx.save();
    ctx.translate(lean, bob);
    // A railroad tie strapped upright on his back.
    ctx.fillStyle = C.tie;
    ctx.fillRect(1, 7 + jiggle * 0.5, 5, 15);
    ctx.fillStyle = C.tieGrain;
    ctx.fillRect(2, 9 + jiggle * 0.5, 1, 11);
    ctx.fillRect(4, 8 + jiggle * 0.5, 1, 9);
    ctx.fillStyle = C.spike;
    ctx.fillRect(3, 8 + jiggle * 0.5, 1, 1); // bolts
    ctx.fillRect(3, 20 + jiggle * 0.5, 1, 1);

    // Robotic hammer strapped across his back: a steel shaft with grip bands,
    // and a machine head with a glowing power strip and rivets.
    // ps.swing (0 to 1) swings it over his head and down in front of him.
    ctx.save();
    ctx.translate(0, jiggle);
    if (ps.swing) {
      ctx.translate(13, 13);
      ctx.rotate(ps.swing * Math.PI * 0.95);
      ctx.translate(-13, -13);
    }
    ctx.strokeStyle = C.handle;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(16, 19);
    ctx.lineTo(1, 1);
    ctx.stroke();
    ctx.strokeStyle = C.handleBand;
    ctx.beginPath();
    for (var band = 0.25; band < 0.9; band += 0.25) {
      var hx = 16 - 15 * band,
        hy = 19 - 18 * band;
      ctx.moveTo(hx - 0.8, hy - 1);
      ctx.lineTo(hx + 0.8, hy + 1);
    }
    ctx.stroke();
    ctx.save();
    ctx.translate(1, 1);
    ctx.rotate(-Math.PI / 4 - Math.PI / 2);
    ctx.fillStyle = C.hammer;
    ctx.fillRect(-8, -4, 16, 8);
    ctx.fillStyle = C.hammerDark;
    ctx.fillRect(-8, -4, 3, 8); // striking faces
    ctx.fillRect(5, -4, 3, 8);
    ctx.fillStyle = C.glow;
    ctx.fillRect(-4, -1, 8, 2); // power strip
    ctx.fillStyle = C.hammerShine;
    ctx.fillRect(-4, -3, 1, 1); // rivets
    ctx.fillRect(3, -3, 1, 1);
    ctx.fillRect(-4, 2, 1, 1);
    ctx.fillRect(3, 2, 1, 1);
    ctx.restore();
    ctx.restore();
    ctx.restore();

    // ---- Legs (work trousers) and boots: these do the walking, so they don't bob ----
    var a = 0,
      b = 0;
    if (ps.kind === "run") {
      a = Math.sin(ps.phase) * 3;
      b = -a;
    } else if (ps.kind === "jump") {
      a = 3;
      b = -2;
    }
    ctx.fillStyle = C.denim;
    ctx.fillRect(7 + a, 20, 5, 8);
    ctx.fillRect(13 + b, 20, 5, 8);
    ctx.fillStyle = C.boots;
    ctx.fillRect(6 + a, 27, 7, 3);
    ctx.fillRect(12 + b, 27, 7, 3);

    // ---- Upper body: shifts with every step ----
    ctx.save();
    ctx.translate(lean, bob);

    // Work shirt and overall bib with straps.
    ctx.fillStyle = C.shirt;
    ctx.fillRect(5, 11, 15, 10);
    ctx.fillStyle = C.denim;
    ctx.fillRect(7, 15, 11, 6);
    ctx.fillRect(7, 11, 2, 4);
    ctx.fillRect(16, 11, 2, 4);
    ctx.fillStyle = C.button;
    ctx.fillRect(8, 15, 1, 1);
    ctx.fillRect(16, 15, 1, 1);

    // Leather strap across his chest that holds the hammer and tie on his back.
    ctx.strokeStyle = C.belt;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(17, 11);
    ctx.lineTo(6, 20);
    ctx.stroke();

    // Railroad spike belt: a leather belt with spikes hanging from it that swing as he moves.
    ctx.fillStyle = C.belt;
    ctx.fillRect(5, 20, 15, 2);
    ctx.fillStyle = C.buckle;
    ctx.fillRect(11, 20, 3, 2);
    for (var sp = 0; sp < 4; sp++) {
      var sx = 6 + sp * 4 + (sp === 2 ? 1 : 0);
      var swing = Math.round(jiggle * (sp % 2 ? 1 : -1) * 0.6);
      ctx.fillStyle = C.spike;
      ctx.fillRect(sx - 1 + swing, 22, 3, 1); // spike head
      ctx.fillRect(sx + swing, 23, 1, 3); // spike shaft
    }

    // Bionic front arm reaching to the hammer handle: steel plates, a glowing elbow joint
    // and a metal hand, with a rail-tie pad strapped on the shoulder.
    ctx.fillStyle = C.metalArm;
    ctx.fillRect(17, 12, 4, 8);
    ctx.fillStyle = C.metalArmDark;
    ctx.fillRect(17, 15, 4, 1); // plate seams
    ctx.fillRect(17, 18, 4, 1);
    ctx.fillStyle = C.glow;
    ctx.fillRect(18, 16, 2, 2); // elbow joint light
    ctx.fillStyle = C.metalArmDark;
    ctx.fillRect(16, 19, 4, 2); // hand gripping the handle
    ctx.fillStyle = C.tie;
    ctx.fillRect(15, 10, 7, 3); // rail-tie shoulder pad
    ctx.fillStyle = C.tieGrain;
    ctx.fillRect(16, 11, 5, 1);
    ctx.fillStyle = C.spike;
    ctx.fillRect(21, 11, 1, 1);

    // Head, railroad cap and face.
    ctx.fillStyle = C.skin;
    ctx.fillRect(8, 2, 10, 9);
    ctx.fillStyle = C.cap;
    ctx.fillRect(7, 0, 12, 3);
    ctx.fillRect(15, 2, 6, 2); // cap brim
    ctx.fillStyle = C.capStripe; // pinstripes, like an old railroad cap
    ctx.fillRect(9, 0, 1, 3);
    ctx.fillRect(12, 0, 1, 3);
    ctx.fillRect(15, 0, 1, 3);
    ctx.fillStyle = C.hair;
    ctx.fillRect(8, 3, 2, 3); // sideburn
    // One human eye...
    ctx.fillStyle = "#fff";
    ctx.fillRect(10, 5, 2, 2);
    ctx.fillStyle = "#1b1b1b";
    ctx.fillRect(11, 5, 1, 2);
    // ...and one robot eye: a steel eyepiece with a glowing red lens.
    ctx.fillStyle = C.eyePlate;
    ctx.fillRect(14, 4, 4, 4);
    ctx.fillStyle = C.eyeGlow;
    ctx.fillRect(15, 5, 2, 2);
    ctx.fillStyle = C.hammerShine;
    ctx.fillRect(17, 4, 1, 1); // bolt
    ctx.fillStyle = C.mouth;
    ctx.fillRect(14, 9, 3, 1);

    ctx.restore();
    ctx.restore();
  }

  Jumper.render = {
    STYLE: STYLE,
    drawTile: drawTile,
    drawObject: drawObject,
    drawLevel: drawLevel,
    drawPlayer: drawPlayer,
    drawJohnHenry: drawJohnHenry,
    drawRobot: drawEnemyBody,
    drawServitor: drawServitor,
    drawDataCenter: drawDataCenter,
    drawEntity: drawEntity,
    drawParticles: drawParticles,
  };
})();
