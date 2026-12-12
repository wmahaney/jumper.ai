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

  // ---------- World themes ----------
  // Each world has its own sky, background scenery and block colours.
  // A level picks one with its "theme" (see Jumper.THEMES in tiles.js).
  //   sky:   colours of the sky from top to bottom
  //   tiles: block colours that replace the ones in STYLE.tiles (only the blocks listed change)
  //   scenery: the function that draws the background (mountains, trees, machines...)
  // Placeholder art: swap any of these for images later.
  var THEME_STYLES = {
    classic: { sky: ["#9fd8ff", "#9fd8ff"], tiles: {}, scenery: null },
    desert: {
      sky: ["#ff9e40", "#ffd59a", "#f6c48e"],
      tiles: {
        "#": { fill: "#a0643a", top: "#e3b46f" }, // packed dirt with a sandy top
        B: { fill: "#c27a4a", line: "#8a4f2c" }, // adobe brick
        "-": { fill: "#6d4c41", line: "#4e342e" }, // railroad tie
      },
      scenery: drawDesertScenery,
    },
    canyon: {
      sky: ["#120d33", "#3a2766", "#8c3f5e"],
      tiles: {
        "#": { fill: "#7c3424", top: "#c0623d" }, // red canyon rock
        B: { fill: "#5d2a22", line: "#3b1712" },
        "-": { fill: "#5d4037", line: "#3e2723" }, // trestle beam
      },
      scenery: drawCanyonScenery,
    },
    jungle: {
      sky: ["#7cb342", "#c5e1a5", "#e8f5e9"],
      tiles: {
        "#": { fill: "#4e3426", top: "#2e7d32" }, // dark soil with moss
        B: { fill: "#6d7357", line: "#454a35" }, // mossy temple stone
        "-": { fill: "#795548", line: "#33691e" }, // branch with leaves
      },
      scenery: drawJungleScenery,
    },
    factory: {
      sky: ["#2b2426", "#4a3530", "#7a4a2e"],
      tiles: {
        "#": { fill: "#4f5b62", top: "#ffb300", stripe: "#212121" }, // steel floor with hazard stripes
        B: { fill: "#6d4c41", line: "#3e2723" }, // rusty iron plate
        "-": { fill: "#78909c", line: "#37474f" }, // steel grating
      },
      scenery: drawFactoryScenery,
    },
    machine: {
      sky: ["#b2ebf2", "#e0f7fa", "#ffffff"],
      tiles: {
        "#": { fill: "#cfd8dc", top: "#00e5ff", circuit: "#90a4ae" }, // white panels with a glowing edge
        B: { fill: "#eceff1", line: "#80deea" }, // glass-and-chrome block
        "-": { fill: "#b0bec5", line: "#00bcd4" }, // hover ledge
      },
      scenery: drawMachineScenery,
    },
  };

  // Simple repeatable "random" number from an integer, so scenery looks the same every frame.
  function hash(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  // A row of hills/shapes that scrolls at a fraction of the camera speed (parallax).
  // shape(i) returns the height of piece i; pieces are pieceW pixels wide.
  function drawSkyline(ctx, w, h, camX, factor, baseY, pieceW, color, shape) {
    var offset = camX * factor;
    var first = Math.floor(offset / pieceW) - 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (var i = first; i <= first + Math.ceil(w / pieceW) + 2; i++) {
      var sx = i * pieceW - offset;
      ctx.lineTo(sx, baseY - shape(i));
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  function drawDesertScenery(ctx, w, h, camX, camY, time) {
    // the sun, low over the desert
    ctx.fillStyle = "rgba(255, 245, 200, 0.9)";
    ctx.beginPath();
    ctx.arc(w * 0.75 - skyCamX * 0.02, h * 0.42, 46, 0, Math.PI * 2);
    ctx.fill();
    // flat-topped mesas far away
    drawSkyline(ctx, w, h, camX, 0.1, h * 0.62, 90, "#d08a5a", function (i) {
      return hash(i) > 0.6 ? 60 + hash(i + 9) * 50 : 10 + hash(i + 3) * 10;
    });
    // closer dunes
    drawSkyline(ctx, w, h, camX, 0.25, h * 0.78, 60, "#dca56e", function (i) {
      return 20 + Math.sin(i * 0.9) * 14 + hash(i) * 10;
    });
    // telegraph poles along the old railroad
    var off = camX * 0.4;
    ctx.fillStyle = "#7a5236";
    for (var p = Math.floor(off / 220) - 1; p < Math.floor(off / 220) + w / 220 + 2; p++) {
      var px = p * 220 - off;
      ctx.fillRect(px, h * 0.6, 4, h * 0.22);
      ctx.fillRect(px - 10, h * 0.62, 24, 3);
    }
    ctx.strokeStyle = "rgba(60, 40, 30, 0.5)";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.625);
    ctx.lineTo(w, h * 0.625);
    ctx.stroke();
  }

  function drawCanyonScenery(ctx, w, h, camX, camY, time) {
    // stars that twinkle
    for (var s = 0; s < 60; s++) {
      var sx = (hash(s) * w * 1.5 - camX * 0.03) % w;
      if (sx < 0) sx += w;
      ctx.fillStyle = "rgba(255, 255, 255, " + (0.4 + 0.6 * Math.abs(Math.sin(time * 1.5 + s))) + ")";
      ctx.fillRect(sx, hash(s + 50) * h * 0.5, 2, 2);
    }
    // the moon
    ctx.fillStyle = "#fff8e1";
    ctx.beginPath();
    ctx.arc(w * 0.2 - skyCamX * 0.02, h * 0.2, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3a2766";
    ctx.beginPath();
    ctx.arc(w * 0.2 - skyCamX * 0.02 + 12, h * 0.2 - 6, 26, 0, Math.PI * 2);
    ctx.fill();
    // tall canyon walls
    drawSkyline(ctx, w, h, camX, 0.12, h * 0.55, 70, "#3b1d3d", function (i) {
      return 40 + hash(i) * 120;
    });
    // a railroad trestle bridge in the distance
    var off = camX * 0.3;
    var by = h * 0.68;
    ctx.strokeStyle = "#2a1530";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, by);
    ctx.lineTo(w, by);
    for (var x = -((off % 60) + 60); x < w + 60; x += 60) {
      ctx.moveTo(x, by);
      ctx.lineTo(x + 30, h);
      ctx.moveTo(x + 60, by);
      ctx.lineTo(x + 30, h);
    }
    ctx.stroke();
    ctx.lineWidth = 1;
    drawSkyline(ctx, w, h, camX, 0.35, h * 0.86, 50, "#55243a", function (i) {
      return 10 + hash(i + 4) * 30;
    });
  }

  function drawJungleScenery(ctx, w, h, camX, camY, time) {
    // far trees in the mist
    drawSkyline(ctx, w, h, camX, 0.1, h * 0.55, 40, "#8bb16a", function (i) {
      return 30 + hash(i) * 50;
    });
    // rusty power pylons poking out of the jungle: the machines are moving in
    var off = camX * 0.2;
    ctx.strokeStyle = "rgba(110, 70, 40, 0.7)";
    ctx.lineWidth = 2;
    for (var p = Math.floor(off / 400) - 1; p < Math.floor(off / 400) + w / 400 + 2; p++) {
      var px = p * 400 - off + 120;
      ctx.beginPath();
      ctx.moveTo(px - 20, h * 0.7);
      ctx.lineTo(px, h * 0.25);
      ctx.lineTo(px + 20, h * 0.7);
      ctx.moveTo(px - 25, h * 0.32);
      ctx.lineTo(px + 25, h * 0.32);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
    // nearer trees
    drawSkyline(ctx, w, h, camX, 0.3, h * 0.72, 34, "#4f7f35", function (i) {
      return 40 + hash(i + 7) * 60;
    });
    // hanging vines
    var voff = camX * 0.5;
    ctx.strokeStyle = "#2e5d22";
    ctx.lineWidth = 3;
    for (var v = Math.floor(voff / 90) - 1; v < Math.floor(voff / 90) + w / 90 + 2; v++) {
      var vx = v * 90 - voff;
      var len = 40 + hash(v) * 120;
      ctx.beginPath();
      ctx.moveTo(vx, 0);
      ctx.quadraticCurveTo(vx + Math.sin(time + v) * 8, len / 2, vx, len);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
  }

  function drawFactoryScenery(ctx, w, h, camX, camY, time) {
    // smokestacks with glowing furnace light
    var off = camX * 0.1;
    for (var s = Math.floor(off / 160) - 1; s < Math.floor(off / 160) + w / 160 + 2; s++) {
      var sx = s * 160 - off;
      var sh = 120 + hash(s) * 140;
      ctx.fillStyle = "#3a2c2a";
      ctx.fillRect(sx, h - sh - 60, 40, sh + 60);
      ctx.fillStyle = "rgba(120, 110, 110, 0.25)";
      ctx.beginPath();
      ctx.arc(sx + 20 + Math.sin(time + s) * 6, h - sh - 80 - ((time * 15 + s * 20) % 40), 18, 0, Math.PI * 2);
      ctx.fill();
    }
    // a wall of machinery with hot windows
    drawSkyline(ctx, w, h, camX, 0.25, h * 0.7, 80, "#2a2224", function (i) {
      return hash(i) > 0.5 ? 70 : 40;
    });
    var woff = camX * 0.25;
    for (var wi = Math.floor(woff / 80) - 1; wi < Math.floor(woff / 80) + w / 80 + 2; wi++) {
      ctx.fillStyle = Math.sin(time * 3 + wi) > 0.6 ? "#ffab40" : "#bf5f1f";
      ctx.fillRect(wi * 80 - woff + 30, h * 0.7 - 25, 14, 10);
    }
    // girders across the ceiling
    var goff = camX * 0.45;
    ctx.strokeStyle = "#4a3c38";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 40);
    ctx.lineTo(w, 40);
    ctx.moveTo(0, 64);
    ctx.lineTo(w, 64);
    for (var g = -((goff % 48) + 48); g < w + 48; g += 48) {
      ctx.moveTo(g, 40);
      ctx.lineTo(g + 24, 64);
      ctx.lineTo(g + 48, 40);
    }
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  function drawMachineScenery(ctx, w, h, camX, camY, time) {
    // the AI's paradise: gleaming towers linked by glowing data lines
    var off = camX * 0.12;
    for (var t = Math.floor(off / 130) - 1; t < Math.floor(off / 130) + w / 130 + 2; t++) {
      var tx = t * 130 - off;
      var th = 150 + hash(t) * 200;
      ctx.fillStyle = "rgba(176, 190, 197, 0.55)";
      ctx.fillRect(tx, h - th, 50, th);
      ctx.fillStyle = "rgba(0, 229, 255, 0.6)";
      ctx.fillRect(tx + 22, h - th, 6, th);
      ctx.beginPath();
      ctx.arc(tx + 25, h - th - 10, 8 + Math.sin(time * 2 + t) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // data pulses running along wires
    var y1 = h * 0.35;
    ctx.strokeStyle = "rgba(0, 188, 212, 0.35)";
    ctx.beginPath();
    ctx.moveTo(0, y1);
    ctx.lineTo(w, y1);
    ctx.stroke();
    ctx.fillStyle = "#00e5ff";
    for (var d = 0; d < 6; d++) ctx.fillRect(((time * 160 + d * 200 - camX * 0.2) % (w + 40) + w + 40) % (w + 40) - 20, y1 - 2, 14, 4);
    drawSkyline(ctx, w, h, camX, 0.3, h * 0.82, 64, "rgba(144, 164, 174, 0.5)", function (i) {
      return hash(i) > 0.5 ? 50 : 20;
    });
  }

  var palette = STYLE.tiles; // the block colours in use right now (changed by drawLevel for each theme)

  function themeStyle(theme) {
    return THEME_STYLES[theme] || THEME_STYLES.classic;
  }

  // On a moving train level the scenery rushes past at this speed (pixels per second).
  var TRAIN_SPEED = 700;
  var skyCamX = 0;
  // How train levels look: bricks become boxcar panels, and the rail bed rushes by under the train.
  var TRAIN_STYLE = {
    B: { fill: "#5b4a3f", line: "#3b2e27", ribs: true }, // boxcar sides
    bed: "#3a2a2a",
    tie: "#2a1d1d",
    rail: "#9aa5ad",
    wheel: "#1f2326",
    hub: "#8d99a0",
  };

  // Draw the sky and background scenery for a theme. Used by the game, the editor and the title menu.
  // moving = true for train levels: the scenery slides past as if we were riding a train.
  function drawBackground(ctx, theme, w, h, camX, camY, time, moving) {
    skyCamX = camX || 0; // the sun and moon don't rush past, even on a train
    if (moving) camX = (camX || 0) + (time || 0) * TRAIN_SPEED;
    var th = themeStyle(theme);
    var sky = ctx.createLinearGradient(0, 0, 0, h);
    th.sky.forEach(function (c, i) {
      sky.addColorStop(i / Math.max(1, th.sky.length - 1), c);
    });
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    if (th.scenery) th.scenery(ctx, w, h, camX || 0, camY || 0, time || 0);
  }

  // Draw one block of type ch with its top-left corner at (x, y), size s pixels.
  // above (optional) is the block directly above, so ground only gets grass on its top layer.
  function drawTile(ctx, ch, x, y, s, above, time) {
    var st = palette[ch] || STYLE.tiles[ch];
    if (!st) return; // empty
    var k = s / 32; // scale factor so the shapes look right at any size

    if (ch === "#") {
      ctx.fillStyle = st.fill;
      ctx.fillRect(x, y, s, s);
      if (st.circuit) {
        // machine world: thin circuit lines on the panels
        ctx.fillStyle = st.circuit;
        ctx.fillRect(x + 6 * k, y + 14 * k, 14 * k, 2 * k);
        ctx.fillRect(x + 18 * k, y + 14 * k, 2 * k, 12 * k);
        ctx.fillRect(x + s - 1, y, 1, s);
      }
      if (above !== "#" && above !== "F") {
        ctx.fillStyle = st.top;
        ctx.fillRect(x, y, s, 6 * k);
        if (st.stripe) {
          // factory: black-and-yellow hazard stripes
          ctx.fillStyle = st.stripe;
          for (var sx = 0; sx < 4; sx++) ctx.fillRect(x + (sx * 8 + 2) * k, y, 4 * k, 6 * k);
        }
      }
    } else if (ch === "B" && st.ribs) {
      // a train car's side: metal panel with upright ribs and a rivet line
      ctx.fillStyle = st.fill;
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = st.line;
      ctx.fillRect(x, y, 3 * k, s);
      ctx.fillRect(x + s / 2, y, 2 * k, s);
      ctx.fillRect(x, y + 4 * k, s, 2 * k);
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
    } else if (type === "boss") {
      var bs = o.x !== undefined ? 2 * s : s;
      drawBoss(ctx, x, y, bs, bs, -1, "ceo", "walk", false, 0);
    }
  }

  // The world bosses. PLACEHOLDER art: one simple drawing per boss, each in a 2 x 2 tile box.
  // Which drawing is used comes from "look" in BOSSES (world.js). To replace one with real art,
  // change its function below (drawTechCeo, drawSteamDrill, ...).
  //   state: "walk", "windup" (shaking), "charge", "dizzy" (stars), "broken" (smoking wreck)
  //   flash: true while it is blinking after a hit
  function drawBoss(ctx, x, y, w, h, facing, look, state, flash, time) {
    var k = w / 60;
    time = time || 0;
    if (state === "broken") {
      ctx.fillStyle = "#37474f";
      ctx.fillRect(x, y + h - 16 * k, w, 16 * k);
      ctx.fillStyle = "#78909c";
      ctx.fillRect(x + 8 * k, y + h - 28 * k, 30 * k, 14 * k);
      ctx.fillStyle = "rgba(80,80,80,0.4)";
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h - 40 * k - ((time * 20) % 20) * k, 12 * k, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (flash && Math.floor(time * 16) % 2 === 0) return; // blinking after a hit
    if (state === "windup") x += Math.sin(time * 70) * 2 * k;
    var angry = state === "charge" || state === "windup";
    ctx.save();
    // Draw facing right in a 60 x 60 box, mirrored when facing left.
    ctx.translate(x + (facing < 0 ? w : 0), y);
    ctx.scale(facing < 0 ? -k : k, k);
    var draw = { ceo: drawTechCeo, drill: drawSteamDrill, cutter: drawClearCutter, king: drawMachineKing, network: drawNetwork }[look] || drawTechCeo;
    draw(ctx, state, angry, time);
    ctx.restore();
    if (state === "dizzy") {
      ctx.fillStyle = "#ffeb3b";
      for (var st = 0; st < 3; st++) {
        var a = time * 6 + (st * Math.PI * 2) / 3;
        ctx.fillRect(x + w / 2 + Math.cos(a) * 22 * k - 3 * k, y - 8 * k + Math.sin(a) * 5 * k, 6 * k, 6 * k);
      }
    }
  }

  function treads(ctx, color) {
    ctx.fillStyle = color || "#263238";
    ctx.fillRect(0, 48, 60, 12);
    ctx.fillStyle = "#546e7a";
    for (var i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(8 + i * 11, 54, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // World 1: The Tech CEO. A smug executive (black turtleneck, headset, tiny glasses)
  // riding a sleek white walker pod with a glowing logo. A generic caricature, not anyone real.
  function drawTechCeo(ctx, state, angry, time) {
    treads(ctx, "#cfd8dc");
    ctx.fillStyle = "#eceff1"; // the pod
    ctx.beginPath();
    ctx.moveTo(4, 48);
    ctx.lineTo(8, 26);
    ctx.lineTo(52, 26);
    ctx.lineTo(56, 48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = angry ? "#ff1744" : "#00b0ff"; // glowing logo
    ctx.beginPath();
    ctx.arc(30, 38, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#212121"; // turtleneck
    ctx.fillRect(20, 14, 20, 13);
    ctx.fillStyle = "#c68e6a"; // head
    ctx.fillRect(23, 1, 14, 13);
    ctx.fillStyle = "#5d4037"; // hair
    ctx.fillRect(23, 0, 14, 3);
    ctx.strokeStyle = "#212121"; // little glasses
    ctx.strokeRect(29.5, 5.5, 4, 3);
    ctx.strokeRect(34.5, 5.5, 3, 3);
    ctx.fillStyle = "#212121";
    ctx.fillRect(31, 11, 5, 1); // smirk
    ctx.fillStyle = "#90a4ae"; // headset mic
    ctx.fillRect(22, 5, 2, 7);
    ctx.fillRect(24, 11, 6, 1);
    ctx.fillStyle = "#b0bec5"; // a robotic arm pointing a finger
    ctx.fillRect(40, 18, 14, 4);
    ctx.fillRect(52, 15, 3, 4);
  }

  // World 2: The Machine. The steam drill from the old John Henry story, back for a rematch:
  // a boiler on treads with a smokestack and a big spinning drill bit out front.
  function drawSteamDrill(ctx, state, angry, time) {
    treads(ctx);
    ctx.fillStyle = "#5d4037"; // boiler
    ctx.fillRect(2, 22, 40, 26);
    ctx.fillStyle = "#8d6e63";
    for (var b = 0; b < 4; b++) ctx.fillRect(4 + b * 10, 22, 2, 26); // bands
    ctx.fillStyle = "#3e2723"; // smokestack
    ctx.fillRect(8, 6, 8, 16);
    ctx.fillRect(6, 4, 12, 4);
    ctx.fillStyle = "rgba(200,200,200,0.5)"; // steam puff
    ctx.beginPath();
    ctx.arc(12 + Math.sin(time * 3) * 3, 0 - ((time * 25) % 12), 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = angry ? "#ff6d00" : "#ffb74d"; // firebox glow
    ctx.fillRect(22, 36, 12, 6);
    ctx.fillStyle = "#9e9e9e"; // drill bit, spinning
    var spin = Math.floor(time * (angry ? 30 : 12)) % 2;
    ctx.beginPath();
    ctx.moveTo(42, 24);
    ctx.lineTo(62, 35);
    ctx.lineTo(42, 46);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#424242";
    ctx.lineWidth = 2;
    for (var g = 0; g < 3; g++) {
      ctx.beginPath();
      ctx.moveTo(44 + g * 6, 26 + g * 3 + spin * 2);
      ctx.lineTo(44 + g * 6, 44 - g * 3 - spin * 2);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
  }

  // World 3: The Clear-Cutter. A logging robot that flattens the jungle:
  // tall yellow body, a claw arm, and a huge spinning saw blade.
  function drawClearCutter(ctx, state, angry, time) {
    treads(ctx);
    ctx.fillStyle = "#f9a825"; // body
    ctx.fillRect(6, 14, 34, 34);
    ctx.fillStyle = "#212121"; // hazard stripes
    for (var s = 0; s < 4; s++) ctx.fillRect(8 + s * 8, 42, 4, 6);
    ctx.fillStyle = "#263238"; // cab window
    ctx.fillRect(12, 18, 20, 10);
    ctx.fillStyle = angry ? "#ff1744" : "#76ff03";
    ctx.fillRect(24, 21, 6, 4);
    ctx.fillStyle = "#455a64"; // arm
    ctx.fillRect(38, 24, 10, 5);
    var a = time * (angry ? 20 : 8); // saw blade
    ctx.fillStyle = "#cfd8dc";
    ctx.beginPath();
    for (var t = 0; t < 16; t++) {
      var r = t % 2 ? 9 : 13;
      var ang = a + (t * Math.PI) / 8;
      ctx.lineTo(50 + Math.cos(ang) * r, 27 + Math.sin(ang) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#546e7a";
    ctx.beginPath();
    ctx.arc(50, 27, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // World 4: The Machine King. A heavy iron robot with a molten-gold crown, a cape of chains
  // and a red royal eye.
  function drawMachineKing(ctx, state, angry, time) {
    treads(ctx, "#3e2723");
    ctx.fillStyle = "#6d4c41"; // cape of chains
    ctx.fillRect(2, 18, 8, 30);
    ctx.fillStyle = "#4e342e"; // body
    ctx.fillRect(8, 16, 44, 32);
    ctx.fillStyle = "#ffb300"; // gold trim
    ctx.fillRect(8, 30, 44, 3);
    ctx.fillStyle = "#37474f"; // head
    ctx.fillRect(18, 6, 26, 12);
    ctx.fillStyle = angry ? "#ff1744" : "#ff5252";
    ctx.fillRect(32, 9, 9, 5);
    ctx.fillStyle = "#ffc107"; // crown
    ctx.beginPath();
    ctx.moveTo(18, 6);
    ctx.lineTo(18, -4);
    ctx.lineTo(24, 1);
    ctx.lineTo(31, -7);
    ctx.lineTo(38, 1);
    ctx.lineTo(44, -4);
    ctx.lineTo(44, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e53935"; // jewel
    ctx.fillRect(29, 0, 4, 4);
    ctx.fillStyle = "#455a64"; // scepter fist
    ctx.fillRect(50, 26, 10, 10);
  }

  // World 5: The Network. The AI overseer itself: a cold, floating white core with one
  // watching lens, trailing cable tentacles that writhe as it moves. An original design.
  function drawNetwork(ctx, state, angry, time) {
    ctx.strokeStyle = "#455a64"; // tentacles
    ctx.lineWidth = 4;
    for (var t = 0; t < 5; t++) {
      var bx = 8 + t * 11;
      ctx.beginPath();
      ctx.moveTo(bx, 34);
      ctx.quadraticCurveTo(bx + Math.sin(time * 4 + t) * 8, 46, bx + Math.sin(time * 3 + t * 2) * 5, 60);
      ctx.stroke();
    }
    // cables rising up out of view, as if it hangs from the whole network
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#78909c";
    ctx.beginPath();
    ctx.moveTo(22, 6);
    ctx.quadraticCurveTo(18 + Math.sin(time * 2) * 4, -20, 26, -40);
    ctx.moveTo(38, 6);
    ctx.quadraticCurveTo(42 + Math.sin(time * 2 + 1) * 4, -20, 34, -40);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = "#eceff1"; // core shell
    ctx.beginPath();
    ctx.ellipse(30, 22, 26, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#b0bec5";
    ctx.fillRect(6, 24, 48, 3);
    ctx.fillStyle = "#263238"; // lens housing
    ctx.beginPath();
    ctx.arc(40, 20, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = angry ? "#ff1744" : "#00e5ff"; // the watching lens
    ctx.beginPath();
    ctx.arc(42, 20, 4 + Math.sin(time * 3), 0, Math.PI * 2);
    ctx.fill();
  }

  // A boss's energy bolt, skimming along the floor.
  function drawBolt(ctx, b, view, time) {
    ctx.fillStyle = "#ff1744";
    ctx.fillRect(b.x - view.x, b.y - view.y, b.w, b.h);
    ctx.fillStyle = Math.floor(time * 20) % 2 ? "#ffeb3b" : "#ffffff";
    ctx.fillRect(b.x - view.x + 4, b.y - view.y + 3, b.w - 8, b.h - 6);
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
    } else if (e.type === "boss") {
      drawBoss(ctx, e.x - vx, e.y - vy, e.w, e.h, e.facing, e.kind.look, e.state, e.hurtTimer > 0, time);
      e.bolts.forEach(function (b) {
        drawBolt(ctx, b, view, time);
      });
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

  // Train levels: the track rushing past along the bottom row of the level.
  function drawRailBed(ctx, level, view, scale, time) {
    var T = Jumper.config.TILE_SIZE;
    var top = ((level.height - 1) * T - view.y + 10) * scale;
    var C = TRAIN_STYLE;
    ctx.fillStyle = C.bed;
    ctx.fillRect(0, top, view.w * scale, view.h * scale - top + 400);
    var off = ((view.x + time * TRAIN_SPEED) * scale) % (40 * scale);
    ctx.fillStyle = C.tie;
    for (var x = -off; x < view.w * scale; x += 40 * scale) ctx.fillRect(x, top + 2 * scale, 22 * scale, 10 * scale);
    ctx.fillStyle = C.rail;
    ctx.fillRect(0, top + 3 * scale, view.w * scale, 3 * scale);
  }

  // Train levels: spinning wheels under every train car (a car's bottom is a brick with nothing under it).
  function drawWheels(ctx, level, view, scale, time, x0, x1, y0, y1) {
    var T = Jumper.config.TILE_SIZE;
    var s = T * scale;
    for (var ty = y0; ty <= Math.min(y1, level.height - 2); ty++) {
      for (var tx = x0; tx <= x1; tx++) {
        if (level.grid[ty][tx] !== "B" || level.grid[ty + 1][tx] !== ".") continue;
        if (tx % 2) continue; // one wheel every two tiles
        var cx = (tx * T + T - view.x) * scale,
          cy = ((ty + 1) * T - view.y + 8) * scale;
        ctx.fillStyle = TRAIN_STYLE.wheel;
        ctx.beginPath();
        ctx.arc(cx, cy, 9 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = TRAIN_STYLE.hub;
        ctx.lineWidth = 2 * scale;
        var a = -time * 20;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 7 * scale, cy + Math.sin(a) * 7 * scale);
        ctx.lineTo(cx - Math.cos(a) * 7 * scale, cy - Math.sin(a) * 7 * scale);
        ctx.stroke();
        ctx.lineWidth = 1;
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
    if (scale === 1) {
      drawBackground(ctx, level.theme, view.w, view.h, view.x, view.y, options.time, level.train);
    } else {
      // zoomed (editor): just the sky colours, scenery would look odd stretched
      var th = themeStyle(level.theme);
      ctx.fillStyle = th.sky[Math.floor(th.sky.length / 2)];
      ctx.fillRect(0, 0, view.w * scale, view.h * scale);
    }
    palette = Object.assign({}, STYLE.tiles, themeStyle(level.theme).tiles, level.train ? { B: TRAIN_STYLE.B } : {});
    if (level.train) drawRailBed(ctx, level, view, scale, options.time || 0);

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

    if (level.train) drawWheels(ctx, level, view, scale, options.time || 0, x0, x1, y0, y1);
    palette = STYLE.tiles;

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
    THEME_STYLES: THEME_STYLES,
    drawBackground: drawBackground,
    drawTile: drawTile,
    drawObject: drawObject,
    drawLevel: drawLevel,
    drawPlayer: drawPlayer,
    drawJohnHenry: drawJohnHenry,
    drawRobot: drawEnemyBody,
    drawServitor: drawServitor,
    drawBoss: drawBoss,
    drawDataCenter: drawDataCenter,
    drawEntity: drawEntity,
    drawParticles: drawParticles,
  };
})();
