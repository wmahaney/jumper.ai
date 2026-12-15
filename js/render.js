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
      handle: "#8d6e63", // wooden sledgehammer handle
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
      W: { fill: "#5d4a2a", top: "#7b6538", foam: "#a99a6e" }, // polluted water
      L: { fill: "#d84315", top: "#ffab00", crust: "#4e1a0a" }, // lava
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
    desertwork: {
      sky: ["#ff9e40", "#ffd59a", "#f6c48e"],
      tiles: {
        "#": { fill: "#a0643a", top: "#e3b46f" },
        B: { fill: "#c27a4a", line: "#8a4f2c" },
        "-": { fill: "#6d4c41", line: "#4e342e" },
      },
      scenery: function (ctx, w, h, camX, camY, time) {
        drawDesertScenery(ctx, w, h, camX, camY, time, 1);
      },
    },
    desertbusy: {
      sky: ["#f57c30", "#ffc078", "#eab884"],
      tiles: {
        "#": { fill: "#a0643a", top: "#e3b46f" },
        B: { fill: "#c27a4a", line: "#8a4f2c" },
        "-": { fill: "#6d4c41", line: "#4e342e" },
      },
      scenery: function (ctx, w, h, camX, camY, time) {
        drawDesertScenery(ctx, w, h, camX, camY, time, 2);
      },
    },
    canyonday: {
      sky: ["#4fa3e0", "#9fd3f0", "#f4d9a8"],
      tiles: {
        "#": { fill: "#9a4a2e", top: "#d9814f" },
        B: { fill: "#7a3a2a", line: "#4f2218" },
        "-": { fill: "#6d4c41", line: "#4e342e" },
      },
      scenery: function (ctx, w, h, camX, camY, time) {
        drawCanyonScenery(ctx, w, h, camX, camY, time, true);
      },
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
    junglecut: {
      sky: ["#9aae6a", "#d6dcae", "#ece6cf"],
      tiles: {
        "#": { fill: "#4e3426", top: "#55702f" }, // trampled soil, patchy moss
        B: { fill: "#6d7357", line: "#454a35" },
        "-": { fill: "#795548", line: "#5a4a2a" },
      },
      scenery: function (ctx, w, h, camX, camY, time) {
        drawJungleScenery(ctx, w, h, camX, camY, time, 1);
      },
    },
    junglecleared: {
      sky: ["#a58a6a", "#d8b98f", "#ecd9bb"],
      tiles: {
        "#": { fill: "#5a3d2b", top: "#8a6a45" }, // bare mud and sawdust
        B: { fill: "#77705c", line: "#4c4636" },
        "-": { fill: "#6b4a2f", line: "#2e1d10" }, // dark sawn plank (stands out against the haze)
      },
      scenery: function (ctx, w, h, camX, camY, time) {
        drawJungleScenery(ctx, w, h, camX, camY, time, 2);
      },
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
    forge: {
      sky: ["#120604", "#3a1006", "#8a2c08"],
      tiles: {
        "#": { fill: "#3b2a26", top: "#ff6d00", stripe: "#1a1010" }, // scorched iron with a glowing edge
        B: { fill: "#4a2c22", line: "#1f120d" }, // soot-black firebrick
        "-": { fill: "#5d4037", line: "#ff6d00" }, // hot iron grate
      },
      scenery: drawForgeScenery,
    },
    machine: {
      sky: ["#05040c", "#120c26", "#2a0f2e"],
      tiles: {
        "#": { fill: "#1f1d2e", top: "#00e5ff", circuit: "#2f2b45" }, // dark panels with a cold glowing edge
        B: { fill: "#2a2838", line: "#ff1744" }, // black glass with a red seam
        "-": { fill: "#3a3650", line: "#00bcd4" }, // hover ledge
        I: { fill: "#3b4a63", line: "#9fe8ff" }, // dark chrome floor (slippery)
      },
      scenery: drawMachineScenery,
    },
    machinedeep: {
      sky: ["#030308", "#0e0a1f", "#240a1c"],
      tiles: {
        "#": { fill: "#1f1d2e", top: "#00e5ff", circuit: "#2f2b45" }, // dark panels with a cold glowing edge
        B: { fill: "#2a2838", line: "#ff1744" }, // black glass with a red seam
        "-": { fill: "#3a3650", line: "#00bcd4" }, // hover ledge
        I: { fill: "#3b4a63", line: "#9fe8ff" }, // dark chrome floor (slippery)
      },
      scenery: function (ctx, w, h, camX, camY, time) {
        drawMachineScenery(ctx, w, h, camX, camY, time, 1);
      },
    },
    machinecore: {
      sky: ["#020205", "#14050f", "#3a0710"],
      tiles: {
        "#": { fill: "#1f1d2e", top: "#00e5ff", circuit: "#2f2b45" }, // dark panels with a cold glowing edge
        B: { fill: "#2a2838", line: "#ff1744" }, // black glass with a red seam
        "-": { fill: "#3a3650", line: "#00bcd4" }, // hover ledge
        I: { fill: "#3b4a63", line: "#9fe8ff" }, // dark chrome floor (slippery)
      },
      scenery: function (ctx, w, h, camX, camY, time) {
        drawMachineScenery(ctx, w, h, camX, camY, time, 2);
      },
    },
  };

  // World 6 and the bonus world. (Added after the others, so their scenery functions can sit together below.)
  THEME_STYLES.core = {
    sky: ["#000000", "#0a0204", "#1f0306"],
    tiles: {
      "#": { fill: "#15121a", top: "#ff1744", circuit: "#2a1420" }, // black panels with a red edge
      B: { fill: "#1d1a22", line: "#5d1010" },
      "-": { fill: "#3a1a22", line: "#ff5252" },
      I: { fill: "#2b2f3a", line: "#ff8a80" },
    },
    scenery: function (ctx, w, h, camX, camY, time) {
      drawCoreScenery(ctx, w, h, camX, camY, time);
    },
  };
  THEME_STYLES.heaven = {
    sky: ["#3f7fd6", "#9fd0ff", "#ffe9b0"],
    tiles: {
      "#": { fill: "#f4f1e8", top: "#ffd54f" }, // white marble with a gold edge
      B: { fill: "#e6dfc8", line: "#c9a227" }, // gold-veined stone
      "-": { fill: "#ffffff", line: "#bcd9f5" }, // a cloud ledge
      I: { fill: "#d9f1ff", line: "#ffffff" }, // glass (slippery)
    },
    scenery: function (ctx, w, h, camX, camY, time) {
      drawHeavenScenery(ctx, w, h, camX, camY, time, false);
    },
  };
  THEME_STYLES.heavengate = {
    sky: ["#1a0b2e", "#6a1b3a", "#ff8a50"],
    tiles: THEME_STYLES.heaven.tiles,
    scenery: function (ctx, w, h, camX, camY, time) {
      drawHeavenScenery(ctx, w, h, camX, camY, time, true);
    },
  };

  // World 6: the hallway to The Brain. Almost nothing to see, which is the point: black walls,
  // thick cables all running the same way, and red lights that pulse one after another toward
  // whatever is at the end of the hall, like a slow heartbeat.
  function drawCoreScenery(ctx, w, h, camX, camY, time) {
    var off = camX * 0.5;
    var gap = 160;
    for (var i = Math.floor(off / gap) - 1; i < Math.floor(off / gap) + w / gap + 2; i++) {
      var x = i * gap - off;
      ctx.fillStyle = "#0b090d";
      ctx.fillRect(x, 0, 46, h); // pillar
      var beat = Math.max(0, Math.sin(time * 2.2 - i * 0.7)); // the pulse travels down the hall
      ctx.fillStyle = "rgba(255, 23, 68, " + (0.08 + 0.75 * beat * beat * beat) + ")";
      ctx.fillRect(x + 20, h * 0.18, 6, h * 0.5);
      var halo = ctx.createRadialGradient(x + 23, h * 0.43, 2, x + 23, h * 0.43, 90);
      halo.addColorStop(0, "rgba(255, 23, 68, " + 0.22 * beat * beat + ")");
      halo.addColorStop(1, "rgba(255, 23, 68, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(x - 70, h * 0.1, 186, h * 0.7);
    }
    // cables along the ceiling and floor, all heading the same way
    ctx.strokeStyle = "#16090c";
    ctx.lineWidth = 7;
    for (var c = 0; c < 4; c++) {
      ctx.beginPath();
      for (var px = -20; px <= w + 20; px += 20) {
        var y = (c < 2 ? h * 0.07 + c * 16 : h * 0.86 + (c - 2) * 14) + Math.sin((px + camX * 0.8) * 0.012 + c * 2) * 7;
        if (px === -20) ctx.moveTo(px, y);
        else ctx.lineTo(px, y);
      }
      ctx.stroke();
    }
    ctx.lineWidth = 1;
  }

  // The bonus world: above the clouds. Sunbeams, slow clouds, and far-off golden gates.
  // stormy = SatAIn's arena: the same sky gone dark and red, lit from below, with lightning.
  function drawHeavenScenery(ctx, w, h, camX, camY, time, stormy) {
    // (these levels are tall: the scenery also drifts as you climb)
    var rise = (camY || 0) * 0.15;
    if (!stormy) {
      // sunbeams fanning down from the top
      ctx.save();
      ctx.translate(w * 0.5, -40);
      for (var r = -4; r <= 4; r++) {
        ctx.fillStyle = "rgba(255, 245, 200, " + (0.07 + 0.03 * Math.sin(time * 0.6 + r)) + ")";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(r * 190 - 60, h + 80);
        ctx.lineTo(r * 190 + 60, h + 80);
        ctx.fill();
      }
      ctx.restore();
    } else if ((time * 0.45) % 1 < 0.04 || ((time * 0.45) % 1 > 0.1 && (time * 0.45) % 1 < 0.13)) {
      ctx.fillStyle = "rgba(255, 220, 220, 0.25)"; // lightning
      ctx.fillRect(0, 0, w, h);
    }
    // far-off gates: pairs of golden pillars with an arch
    var goff = camX * 0.1;
    for (var g = Math.floor(goff / 520) - 1; g < Math.floor(goff / 520) + w / 520 + 2; g++) {
      var gx = g * 520 - goff + 140,
        gy = ((h * 0.75 + rise * 0.5) % (h * 1.6)) - 40;
      ctx.fillStyle = stormy ? "rgba(60, 20, 30, 0.7)" : "rgba(255, 224, 130, 0.55)";
      ctx.fillRect(gx, gy - 150, 16, 150);
      ctx.fillRect(gx + 90, gy - 150, 16, 150);
      ctx.beginPath();
      ctx.arc(gx + 53, gy - 150, 53, Math.PI, 0);
      ctx.arc(gx + 53, gy - 150, 38, 0, Math.PI, true);
      ctx.fill();
    }
    // layers of clouds
    for (var layer = 0; layer < 3; layer++) {
      var f = 0.15 + layer * 0.15;
      var coff = camX * f + time * (6 + layer * 5);
      var cgap = 260 - layer * 40;
      ctx.fillStyle = stormy ? "rgba(" + (50 + layer * 30) + ", 20, 40, 0.55)" : "rgba(255, 255, 255, " + (0.45 + layer * 0.15) + ")";
      for (var c = Math.floor(coff / cgap) - 1; c < Math.floor(coff / cgap) + w / cgap + 2; c++) {
        var cx = c * cgap - coff;
        var cy = (((hash(c + layer * 50) * h * 1.3 + rise * (1 + layer)) % (h * 1.3)) + h * 1.3) % (h * 1.3) - 60;
        var cs = 26 + hash(c * 3 + layer) * 22;
        ctx.beginPath();
        ctx.arc(cx, cy, cs, 0, Math.PI * 2);
        ctx.arc(cx + cs * 1.1, cy - cs * 0.4, cs * 1.1, 0, Math.PI * 2);
        ctx.arc(cx + cs * 2.3, cy, cs * 0.9, 0, Math.PI * 2);
        ctx.rect(cx, cy, cs * 2.3, cs * 0.9);
        ctx.fill();
      }
    }
    if (stormy) {
      var glow = ctx.createLinearGradient(0, h * 0.55, 0, h);
      glow.addColorStop(0, "rgba(255, 80, 0, 0)");
      glow.addColorStop(1, "rgba(255, 80, 0, 0.3)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, h * 0.55, w, h * 0.45);
    }
  }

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

  // World 1 tells a story across its levels:
  //   stage 0 "desert"      (1-1, 1-4): an old rail yard: parked boxcars, a water tower, a signal
  //   stage 1 "desertwork"  (1-2): robots building a new railroad in the distance
  //   stage 2 "desertbusy"  (1-3): even more of them: cranes, a track-laying engine, robot crews
  function drawDesertScenery(ctx, w, h, camX, camY, time, stage) {
    stage = stage || 0;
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
    if (stage === 0) drawRailYard(ctx, w, h, camX, time);
    else {
      drawBackgroundTrains(ctx, w, h, camX, time, stage);
      drawTrackCrews(ctx, w, h, camX, time, stage);
    }
  }

  // Background for 1-1: an old rail yard.
  function drawRailYard(ctx, w, h, camX, time) {
    var off = camX * 0.3;
    var base = h * 0.8;
    // a siding track
    ctx.fillStyle = "#6d4c41";
    ctx.fillRect(0, base, w, 3);
    for (var tie = Math.floor(off / 14) - 1; tie < Math.floor(off / 14) + w / 14 + 2; tie++) ctx.fillRect(tie * 14 - off, base + 3, 8, 3);
    var gap = 520;
    for (var i = Math.floor(off / gap) - 1; i < Math.floor(off / gap) + w / gap + 2; i++) {
      var x = i * gap - off;
      // two parked boxcars
      for (var c = 0; c < 2; c++) {
        var cx = x + c * 92;
        ctx.fillStyle = hash(i * 2 + c) > 0.5 ? "#8d4a32" : "#5f6b4e";
        ctx.fillRect(cx, base - 42, 86, 36);
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.fillRect(cx + 34, base - 38, 18, 30); // sliding door
        ctx.fillStyle = "#2b2b2b";
        ctx.beginPath();
        ctx.arc(cx + 14, base - 4, 5, 0, Math.PI * 2);
        ctx.arc(cx + 72, base - 4, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      // a water tower on stilts
      var wx = x + 260;
      ctx.fillStyle = "#5d4037";
      ctx.fillRect(wx + 6, base - 70, 4, 70);
      ctx.fillRect(wx + 40, base - 70, 4, 70);
      ctx.fillStyle = "#795548";
      ctx.fillRect(wx, base - 110, 50, 42);
      ctx.fillStyle = "#4e342e";
      ctx.beginPath();
      ctx.moveTo(wx - 4, base - 110);
      ctx.lineTo(wx + 25, base - 128);
      ctx.lineTo(wx + 54, base - 110);
      ctx.fill();
      // a signal post with a blinking light
      var sx = x + 380;
      ctx.fillStyle = "#37474f";
      ctx.fillRect(sx, base - 60, 4, 60);
      ctx.fillRect(sx - 5, base - 66, 14, 12);
      ctx.fillStyle = Math.sin(time * 3 + i) > 0 ? "#ff5252" : "#4a1010";
      ctx.beginPath();
      ctx.arc(sx + 2, base - 60, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Background for 1-2 and 1-3: robot crews building the AI's new railroad.
  function drawTrackCrews(ctx, w, h, camX, time, stage) {
    var off = camX * 0.3;
    var base = h * 0.8;
    // the new track: finished on the left of each work site, bare ground on the right
    var gap = stage === 1 ? 640 : 380;
    for (var i = Math.floor(off / gap) - 1; i < Math.floor(off / gap) + w / gap + 2; i++) {
      var x = i * gap - off;
      ctx.fillStyle = "#6d4c41";
      for (var t = 0; t < 14; t++) ctx.fillRect(x + t * 14, base + 3, 8, 3); // ties laid
      ctx.fillStyle = "#9e9e9e";
      ctx.fillRect(x, base, 150, 3); // rail laid
      // a stack of rails waiting
      ctx.fillStyle = "#757575";
      for (var r = 0; r < 4; r++) ctx.fillRect(x + 210 + (r % 2) * 4, base - 4 - r * 4, 60, 3);
      // a crane lowering a rail (always on busy sites, sometimes otherwise)
      if (stage === 2 || hash(i) > 0.5) {
        var cx = x + 170;
        ctx.strokeStyle = "#f9a825";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, base);
        ctx.lineTo(cx, base - 110);
        ctx.lineTo(cx - 70, base - 110);
        ctx.stroke();
        ctx.lineWidth = 1;
        var drop = 40 + Math.sin(time * 0.8 + i) * 25;
        ctx.strokeStyle = "#333";
        ctx.beginPath();
        ctx.moveTo(cx - 60, base - 110);
        ctx.lineTo(cx - 60, base - 110 + drop);
        ctx.stroke();
        ctx.fillStyle = "#9e9e9e";
        ctx.fillRect(cx - 90, base - 110 + drop, 60, 3);
      }
      // the robot crew: some carry rails, some hammer spikes
      var crew = stage === 1 ? 3 : 6;
      for (var b = 0; b < crew; b++) {
        var hammering = b % 2 === 0;
        var bx = hammering ? x + 20 + b * 22 : x + 150 + ((time * 20 + b * 40) % 100);
        drawTinyRobot(ctx, bx, base, time + b, hammering);
      }
    }
    if (stage === 2) {
      // a track-laying engine puffing along in the distance
      var ex = ((time * 30 - camX * 0.15) % (w + 300) + w + 300) % (w + 300) - 150;
      var ey = h * 0.62;
      ctx.fillStyle = "#455a64";
      ctx.fillRect(ex, ey - 22, 60, 18);
      ctx.fillRect(ex + 40, ey - 34, 16, 14);
      ctx.fillRect(ex + 8, ey - 32, 6, 10);
      ctx.fillStyle = "#00e5ff";
      ctx.fillRect(ex + 44, ey - 30, 8, 5);
      ctx.fillStyle = "rgba(200, 200, 200, 0.5)";
      ctx.beginPath();
      ctx.arc(ex + 11 - ((time * 20) % 30), ey - 38 - ((time * 10) % 15), 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // A freight train rolling along a far-off track: an engine with a smokestack and a line of cars.
  // x = the front of the engine, y = the top of the rails, dir = 1 moving right, -1 moving left.
  function drawDistantTrain(ctx, x, y, cars, dir, time, k) {
    k = k || 1;
    var carW = 58 * k,
      carH = 22 * k,
      gapW = 5 * k;
    function wheels(cx) {
      ctx.fillStyle = "#1f1a18";
      ctx.beginPath();
      ctx.arc(cx + 10 * k, y - 3 * k, 4 * k, 0, Math.PI * 2);
      ctx.arc(cx + carW - 10 * k, y - 3 * k, 4 * k, 0, Math.PI * 2);
      ctx.fill();
    }
    // the engine: boiler, cab with a glowing robot eye, stack, cowcatcher
    var ex = dir > 0 ? x - carW : x;
    ctx.fillStyle = "#37474f";
    ctx.fillRect(ex, y - carH - 4 * k, carW, carH);
    var cabX = dir > 0 ? ex : ex + carW - 20 * k;
    ctx.fillStyle = "#263238";
    ctx.fillRect(cabX, y - carH - 16 * k, 20 * k, 14 * k);
    ctx.fillStyle = "#00e5ff";
    ctx.fillRect(cabX + 5 * k, y - carH - 12 * k, 10 * k, 4 * k);
    var stackX = dir > 0 ? ex + carW - 16 * k : ex + 8 * k;
    ctx.fillStyle = "#263238";
    ctx.fillRect(stackX, y - carH - 14 * k, 8 * k, 12 * k);
    ctx.beginPath(); // cowcatcher
    var nose = dir > 0 ? ex + carW : ex;
    ctx.moveTo(nose, y - 14 * k);
    ctx.lineTo(nose + dir * 10 * k, y - 2 * k);
    ctx.lineTo(nose, y - 2 * k);
    ctx.fill();
    wheels(ex);
    // smoke trailing behind the stack
    for (var puff = 0; puff < 5; puff++) {
      var age = (time * 1.2 + puff / 5) % 1;
      ctx.fillStyle = "rgba(230, 225, 215, " + 0.5 * (1 - age) + ")";
      ctx.beginPath();
      ctx.arc(stackX + 4 * k - dir * age * 70 * k, y - carH - 18 * k - age * 26 * k, (5 + age * 9) * k, 0, Math.PI * 2);
      ctx.fill();
    }
    // the cars behind it
    var colors = ["#8d4a32", "#5f6b4e", "#6d5a4a", "#7a3b2e"];
    for (var c = 1; c <= cars; c++) {
      var cx = ex - dir * c * (carW + gapW);
      ctx.fillStyle = colors[c % colors.length];
      if (c % 3 === 0) {
        // a flatcar stacked with rails
        ctx.fillRect(cx, y - 10 * k, carW, 6 * k);
        ctx.fillStyle = "#9e9e9e";
        for (var r = 0; r < 3; r++) ctx.fillRect(cx + 4 * k, y - (13 + r * 3) * k, carW - 8 * k, 2 * k);
      } else {
        ctx.fillRect(cx, y - carH - 4 * k, carW, carH);
        ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
        ctx.fillRect(cx + carW / 2 - 7 * k, y - carH - 1 * k, 14 * k, carH - 5 * k);
      }
      ctx.fillStyle = "#1f1a18";
      ctx.fillRect(cx + (dir > 0 ? carW : -gapW), y - 9 * k, gapW, 2 * k); // coupling
      wheels(cx);
    }
  }

  // The trains that roll through the backgrounds of 1-2 and 1-3 (more of them in 1-3).
  function drawBackgroundTrains(ctx, w, h, camX, time, stage) {
    // a far line across the middle distance, with its own rails
    var farY = h * 0.66;
    ctx.fillStyle = "rgba(80, 55, 40, 0.8)";
    ctx.fillRect(0, farY, w, 2);
    var span = w + 700;
    var fx = ((time * 45 - camX * 0.15 + 620) % span + span) % span - 100; // (+620: already in view when the level starts)
    drawDistantTrain(ctx, fx, farY, stage === 1 ? 6 : 8, 1, time, 0.75);
    if (stage === 2) {
      // a second, nearer train coming the other way on the new line
      var nearY = h * 0.735;
      ctx.fillStyle = "rgba(70, 48, 36, 0.9)";
      ctx.fillRect(0, nearY, w, 2);
      var nspan = w + 800;
      var nx = w + 100 - (((time * 70 + camX * 0.22 + 500) % nspan) + nspan) % nspan;
      drawDistantTrain(ctx, nx, nearY, 6, -1, time, 0.85);
    }
  }

  // A little worker robot, about 18 px tall, standing on the line y.
  function drawTinyRobot(ctx, x, y, time, hammering) {
    ctx.fillStyle = "#78909c";
    ctx.fillRect(x - 5, y - 16, 10, 10); // body
    ctx.fillRect(x - 4, y - 6, 3, 6); // legs
    ctx.fillRect(x + 1, y - 6, 3, 6);
    ctx.fillStyle = "#37474f";
    ctx.fillRect(x - 4, y - 22, 8, 6); // head
    ctx.fillStyle = "#00e5ff";
    ctx.fillRect(x - 2, y - 20, 4, 2); // eye
    if (hammering) {
      var up = Math.sin(time * 8) > 0;
      ctx.strokeStyle = "#5d4037";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 5, y - 12);
      ctx.lineTo(x + (up ? 8 : 12), y - (up ? 24 : 4));
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.fillStyle = "#9e9e9e";
      ctx.fillRect(x + (up ? 5 : 10), y - (up ? 27 : 7), 6, 4);
    } else {
      ctx.fillStyle = "#9e9e9e"; // a rail on its shoulder
      ctx.fillRect(x - 20, y - 19, 40, 3);
    }
  }

  // day = true: the same canyon in daylight (a sun instead of the moon and stars, warmer rock).
  function drawCanyonScenery(ctx, w, h, camX, camY, time, day) {
    if (day) {
      ctx.fillStyle = "#fff8e1";
      ctx.beginPath();
      ctx.arc(w * 0.8 - skyCamX * 0.02, h * 0.18, 34, 0, Math.PI * 2);
      ctx.fill();
      drawSkyline(ctx, w, h, camX, 0.12, h * 0.55, 70, "#c46a45", function (i) {
        return 40 + hash(i) * 120;
      });
      drawSkyline(ctx, w, h, camX, 0.35, h * 0.86, 50, "#a8543a", function (i) {
        return 10 + hash(i + 4) * 30;
      });
      return;
    }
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

  // World 3 tells a story across its levels:
  //   stage 0 "jungle"        (3-1): a lush, untouched jungle with flowers and butterflies
  //   stage 1 "junglecut"     (3-2): the logging robots have arrived: stumps, smoke, power pylons
  //   stage 2 "junglecleared" (3-3, 3-4): clear-cut: rows of stumps, log piles, a smoky sky
  function drawJungleScenery(ctx, w, h, camX, camY, time, stage) {
    stage = stage || 0;
    // Is tree i (in a row with this seed) still standing at this stage?
    function standing(i, seed) {
      var r = hash(i * 3 + seed);
      return stage === 0 ? true : stage === 1 ? r > 0.35 : r > 0.93;
    }
    // smoke from logging fires far away (not in the lush jungle)
    if (stage > 0) {
      for (var sm = 0; sm < 3 + stage * 2; sm++) {
        var sx = ((sm * 260 + 80 - camX * 0.05) % (w + 300) + w + 300) % (w + 300) - 150;
        for (var puff = 0; puff < 6; puff++) {
          var rise = (time * 12 + puff * 22) % 132;
          ctx.fillStyle = "rgba(90, 80, 75, " + (0.22 - rise / 800) + ")";
          ctx.beginPath();
          ctx.arc(sx + Math.sin(time * 0.6 + puff) * 10 + rise * 0.4, h * 0.5 - rise, 16 + rise / 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // far hills: covered in trees, patchy, or bare brown earth
    var farColor = ["#7fae5a", "#8a9e5a", "#9c7b56"][stage];
    drawSkyline(ctx, w, h, camX, 0.1, h * 0.55, 40, farColor, function (i) {
      if (stage === 2) return 25 + Math.sin(i * 0.3) * 15 + hash(i) * 6; // smooth, bare hills
      return 30 + hash(i) * 50;
    });
    if (stage === 1) {
      // bare patches where the trees are already gone
      drawSkyline(ctx, w, h, camX, 0.1, h * 0.57, 40, "rgba(150, 110, 75, 0.8)", function (i) {
        return hash(i + 50) > 0.6 ? 20 + hash(i + 2) * 15 : 0;
      });
    }
    // rusty power pylons: the machines are moving in
    if (stage > 0) {
      var off = camX * 0.2;
      ctx.strokeStyle = "rgba(110, 70, 40, 0.7)";
      ctx.lineWidth = 2;
      var gap = stage === 1 ? 400 : 280;
      for (var p = Math.floor(off / gap) - 1; p < Math.floor(off / gap) + w / gap + 2; p++) {
        var px = p * gap - off + 120;
        ctx.beginPath();
        ctx.moveTo(px - 20, h * 0.7);
        ctx.lineTo(px, h * 0.25);
        ctx.lineTo(px + 20, h * 0.7);
        ctx.moveTo(px - 25, h * 0.32);
        ctx.lineTo(px + 25, h * 0.32);
        ctx.stroke();
      }
      ctx.lineWidth = 1;
    }
    // middle row of trees (or their stumps)
    var moff = camX * 0.3;
    var spacing = 70;
    for (var t = Math.floor(moff / spacing) - 1; t < Math.floor(moff / spacing) + w / spacing + 2; t++) {
      var tx = t * spacing - moff + hash(t) * 30;
      var ground = h * 0.74;
      if (standing(t, 1)) {
        var th = 90 + hash(t + 5) * 90;
        ctx.fillStyle = "#5d4030";
        ctx.fillRect(tx - 5, ground - th, 10, th);
        ctx.fillStyle = stage === 0 ? "#3f7d2e" : "#4d7a35";
        for (var c = 0; c < 4; c++) {
          ctx.beginPath();
          ctx.arc(tx + (c - 1.5) * 16, ground - th - (c % 2) * 14, 24 + hash(t + c) * 10, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // a fresh stump with pale cut wood on top
        ctx.fillStyle = "#5d4030";
        ctx.fillRect(tx - 8, ground - 16, 16, 16);
        ctx.fillStyle = "#e0c08a";
        ctx.fillRect(tx - 8, ground - 18, 16, 4);
      }
    }
    // ground line behind the level
    drawSkyline(ctx, w, h, camX, 0.3, h * 0.76, 34, ["#4f7f35", "#5b6f35", "#7a5a3a"][stage], function (i) {
      return stage === 2 ? 4 + hash(i + 7) * 6 : 10 + hash(i + 7) * 25;
    });
    if (stage === 2) {
      // a sawmill far off, pumping smoke into the sky and waste into the river
      var moff2 = camX * 0.15;
      for (var mill = Math.floor(moff2 / 700) - 1; mill < Math.floor(moff2 / 700) + w / 700 + 2; mill++) {
        var mx = mill * 700 - moff2 + 300;
        ctx.fillStyle = "#4a3b33";
        ctx.fillRect(mx, h * 0.6, 90, h * 0.14);
        ctx.fillRect(mx + 15, h * 0.42, 14, h * 0.2);
        ctx.fillRect(mx + 55, h * 0.47, 12, h * 0.15);
        for (var pf = 0; pf < 5; pf++) {
          var up = (time * 18 + pf * 26) % 130;
          ctx.fillStyle = "rgba(70, 60, 50, " + (0.4 - up / 400) + ")";
          ctx.beginPath();
          ctx.arc(mx + 22 + up * 0.5, h * 0.42 - up, 10 + up / 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // the brown, polluted river
      var ry = h * 0.77;
      ctx.fillStyle = "#6b5532";
      ctx.fillRect(0, ry, w, h * 0.05);
      ctx.fillStyle = "rgba(170, 140, 90, 0.6)";
      for (var wv = 0; wv < w / 40 + 2; wv++) {
        var wx = ((wv * 40 - camX * 0.35 + time * 20) % (w + 40) + w + 40) % (w + 40) - 20;
        ctx.fillRect(wx, ry + 4 + (wv % 3) * 5, 14, 2);
      }
      ctx.fillStyle = "rgba(160, 110, 255, 0.25)"; // oil slicks
      for (var sl = 0; sl < 4; sl++) {
        var slx = ((sl * 290 - camX * 0.35 + time * 20) % (w + 120) + w + 120) % (w + 120) - 60;
        ctx.fillRect(slx, ry + 8, 50, 4);
      }
      // piles of logs ready to be hauled away
      var loff = camX * 0.3;
      for (var lp = Math.floor(loff / 330) - 1; lp < Math.floor(loff / 330) + w / 330 + 2; lp++) {
        var lx = lp * 330 - loff + 60;
        var ly = h * 0.76;
        for (var row = 0; row < 3; row++) {
          for (var lg = 0; lg < 3 - row; lg++) {
            var cx = lx + lg * 16 + row * 8;
            var cy = ly - 7 - row * 13;
            ctx.fillStyle = "#6d4c35";
            ctx.beginPath();
            ctx.arc(cx, cy, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#d9b77e";
            ctx.beginPath();
            ctx.arc(cx, cy, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      // smog drifting across everything
      for (var sg = 0; sg < 5; sg++) {
        var sgx = ((sg * 260 + time * 9 - camX * 0.08) % (w + 400) + w + 400) % (w + 400) - 200;
        ctx.fillStyle = "rgba(120, 100, 60, 0.12)";
        ctx.beginPath();
        ctx.ellipse(sgx, h * (0.25 + (sg % 3) * 0.12), 180, 40, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    // hanging vines (fewer once the trees start coming down)
    var voff = camX * 0.5;
    ctx.strokeStyle = "#2e5d22";
    ctx.lineWidth = 3;
    for (var v = Math.floor(voff / 90) - 1; v < Math.floor(voff / 90) + w / 90 + 2; v++) {
      if (stage === 1 && hash(v + 20) < 0.5) continue;
      var vx = v * 90 - voff;
      var len = 40 + hash(v) * 120;
      ctx.beginPath();
      ctx.moveTo(vx, 0);
      ctx.quadraticCurveTo(vx + Math.sin(time + v) * 8, len / 2, vx, len);
      ctx.stroke();
      if (stage === 0 && hash(v + 30) > 0.5) {
        // a flower at the end of the vine
        ctx.fillStyle = ["#e91e63", "#ff9800", "#ab47bc"][v % 3 < 0 ? 0 : v % 3];
        ctx.beginPath();
        ctx.arc(vx, len + 3, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffeb3b";
        ctx.fillRect(vx - 1, len + 2, 2, 2);
      }
    }
    ctx.lineWidth = 1;
    if (stage === 0) {
      // butterflies fluttering about
      for (var b = 0; b < 6; b++) {
        var bx = ((b * 173 + time * 25 - camX * 0.6) % (w + 100) + w + 100) % (w + 100) - 50;
        var by = h * 0.35 + Math.sin(time * 1.3 + b * 2) * 40 + b * 18;
        var flap = Math.abs(Math.sin(time * 12 + b)) * 5 + 1;
        ctx.fillStyle = ["#29b6f6", "#ffca28", "#ef5350"][b % 3];
        ctx.fillRect(bx - flap - 1, by - 3, flap, 5);
        ctx.fillRect(bx + 1, by - 3, flap, 5);
        ctx.fillStyle = "#222";
        ctx.fillRect(bx - 1, by - 3, 2, 6);
      }
    }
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

  // 4-3: the forge. Giant crucibles tip molten metal into channels of lava; hanging
  // chains; everything lit orange from below.
  function drawForgeScenery(ctx, w, h, camX, camY, time) {
    // heat glow from below
    var glow = ctx.createLinearGradient(0, h * 0.5, 0, h);
    glow.addColorStop(0, "rgba(255, 90, 0, 0)");
    glow.addColorStop(1, "rgba(255, 90, 0, 0.35)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, h * 0.5, w, h * 0.5);
    // hanging chains
    var off = camX * 0.2;
    ctx.strokeStyle = "#2b1810";
    ctx.lineWidth = 3;
    for (var c = Math.floor(off / 110) - 1; c < Math.floor(off / 110) + w / 110 + 2; c++) {
      var cx = c * 110 - off;
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx + Math.sin(time * 0.7 + c) * 4, 60 + hash(c) * 120);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
    // crucibles pouring molten metal
    var poff = camX * 0.3;
    for (var p = Math.floor(poff / 420) - 1; p < Math.floor(poff / 420) + w / 420 + 2; p++) {
      var px = p * 420 - poff + 120;
      var tilt = 0.35 + Math.sin(time * 0.5 + p) * 0.1;
      ctx.save();
      ctx.translate(px, h * 0.25);
      ctx.rotate(tilt);
      ctx.fillStyle = "#3e2723";
      ctx.beginPath();
      ctx.moveTo(-40, -30);
      ctx.lineTo(40, -30);
      ctx.lineTo(30, 30);
      ctx.lineTo(-30, 30);
      ctx.fill();
      ctx.fillStyle = "#ff9100";
      ctx.fillRect(-36, -30, 72, 6);
      ctx.restore();
      // the pour
      var sx = px + 44;
      ctx.fillStyle = "#ffab00";
      ctx.fillRect(sx, h * 0.25 - 10, 8 + Math.sin(time * 9) * 1.5, h * 0.55);
      ctx.fillStyle = "rgba(255, 235, 59, 0.6)";
      ctx.fillRect(sx + 2, h * 0.25 - 10, 3, h * 0.55);
      // sparks where it lands
      ctx.fillStyle = "#ffeb3b";
      for (var k = 0; k < 6; k++) {
        var a = time * 5 + k * 1.1;
        var life = (time * 2 + k / 6) % 1;
        ctx.fillRect(sx + 4 + Math.cos(a) * life * 40, h * 0.8 - Math.abs(Math.sin(a)) * life * 50 + life * life * 30, 2, 2);
      }
    }
    // a river of molten metal in the distance
    drawSkyline(ctx, w, h, camX, 0.3, h * 0.84, 40, "#bf360c", function (i) {
      return 4 + Math.sin(i + time) * 2;
    });
  }

  // World 5: inside the machine. Behind the AI's gleaming front is a dark factory where people sleep
  // in glowing tanks, wired up to power the robots' cores. Each tank is labelled with the job the AI
  // took from that person, and the year it took it: the further you go, the more jobs are gone.
  //   stage 0 "machine"     (5-1): the creative jobs went first
  //   stage 1 "machinedeep" (5-2): then the experts
  //   stage 2 "machinecore" (5-3, 5-4): then everyone (and one empty tank: John Henry's)
  // Every tank in a level has a different job: no label repeats within a level or across World 5.
  // (The one broken tank, John Henry's, is an object placed in a level: see drawEscapedPod.)
  var TANK_JOBS = [
    ["ARTIST", "MUSICIAN", "WRITER", "ACTOR", "PHOTOGRAPHER", "DESIGNER", "ANIMATOR", "POET", "SINGER", "DANCER", "SCULPTOR", "EDITOR", "COMPOSER", "ILLUSTRATOR", "JOURNALIST", "COMEDIAN", "FILM MAKER", "NOVELIST"].map(function (j, i) {
      return [j, 2027 + Math.floor(i / 5)];
    }),
    ["ENGINEER", "MATHEMATICIAN", "PROGRAMMER", "DOCTOR", "ARCHITECT", "SCIENTIST", "TRANSLATOR", "ACCOUNTANT", "CHEMIST", "PHYSICIST", "SURGEON", "ANALYST", "PHARMACIST", "GEOLOGIST", "ECONOMIST", "BIOLOGIST", "ASTRONOMER", "STATISTICIAN"].map(function (j, i) {
      return [j, 2031 + Math.floor(i / 5)];
    }),
    ["TEACHER", "NURSE", "FARMER", "PILOT", "BUILDER", "LAWYER", "CHEF", "DRIVER", "MINER", "WELDER", "PLUMBER", "ELECTRICIAN", "FIREFIGHTER", "CARPENTER", "MECHANIC", "SAILOR", "BAKER", "LIBRARIAN"].map(function (j, i) {
      return [j, 2036 + Math.floor(i / 5)];
    }),
    ["JUDGE", "MAYOR", "GENERAL", "DIPLOMAT", "PRIEST", "SENATOR", "PRESIDENT", "PARENT", "FRIEND", "NEIGHBOR"].map(function (j, i) {
      return [j, 2040 + Math.floor(i / 4)];
    }),
  ];

  function drawMachineScenery(ctx, w, h, camX, camY, time, stage) {
    stage = stage || 0;
    // far away: giant robots, each with a glowing core in its chest
    var off = camX * 0.08;
    for (var r = Math.floor(off / 300) - 1; r < Math.floor(off / 300) + w / 300 + 2; r++) {
      var rx = r * 300 - off + 60;
      var rh = h * (0.55 + hash(r) * 0.2);
      ctx.fillStyle = "#0d0b1a";
      ctx.fillRect(rx, h - rh, 110, rh); // body
      ctx.fillRect(rx + 30, h - rh - 50, 50, 46); // head
      ctx.fillStyle = "#ff1744";
      ctx.fillRect(rx + 40, h - rh - 34, 30, 5); // eye slit
      var pulse = 0.5 + 0.5 * Math.sin(time * 2 + r);
      var core = ctx.createRadialGradient(rx + 55, h - rh + 60, 2, rx + 55, h - rh + 60, 34);
      core.addColorStop(0, "rgba(120, 255, 240, " + (0.7 + 0.3 * pulse) + ")");
      core.addColorStop(1, "rgba(0, 120, 140, 0)");
      ctx.fillStyle = core;
      ctx.fillRect(rx + 15, h - rh + 20, 80, 80);
    }
    // cables hanging from the robots down to the tanks
    var coff = camX * 0.25;
    ctx.strokeStyle = "rgba(40, 30, 60, 0.9)";
    ctx.lineWidth = 3;
    for (var c = Math.floor(coff / 75) - 1; c < Math.floor(coff / 75) + w / 75 + 2; c++) {
      var cx = c * 75 - coff;
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.quadraticCurveTo(cx + 40, h * 0.3, cx + 20 + hash(c) * 30, h * 0.42);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
    // energy flowing up the cables, away from the people
    ctx.fillStyle = "rgba(120, 255, 240, 0.7)";
    for (var e = 0; e < 10; e++) {
      var ex = ((e * 97 - camX * 0.25) % (w + 50) + w + 50) % (w + 50) - 25;
      var ey = h * 0.42 - ((time * 60 + e * 37) % (h * 0.4));
      ctx.fillRect(ex, ey, 3, 8);
    }
    // the row of tanks
    var toff = camX * 0.35;
    var gap = 210;
    var jobs = TANK_JOBS[stage];
    var floor = h * 0.8;
    for (var t = Math.floor(toff / gap) - 1; t < Math.floor(toff / gap) + w / gap + 2; t++) {
      var tx = t * gap - toff + 40;
      if (t < 0 || t >= jobs.length) continue; // one tank per job: when the list runs out, so do the tanks
      var job = jobs[t];
      var empty = false;
      var tw = 50,
        th = 110,
        ty = floor - th - 18;
      // base and lid
      ctx.fillStyle = "#1c1a2b";
      ctx.fillRect(tx - 4, floor - 18, tw + 8, 18);
      ctx.fillRect(tx - 4, ty - 10, tw + 8, 12);
      // glowing fluid
      var glow = 0.35 + 0.15 * Math.sin(time * 1.5 + t);
      ctx.fillStyle = empty ? "rgba(60, 60, 80, 0.4)" : "rgba(60, 220, 190, " + glow + ")";
      ctx.fillRect(tx, ty, tw, th);
      if (!empty) {
        // a sleeping person floating inside
        var bob = Math.sin(time * 0.8 + t) * 3;
        ctx.fillStyle = "rgba(10, 30, 35, 0.85)";
        ctx.beginPath();
        ctx.arc(tx + tw / 2, ty + 26 + bob, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(tx + tw / 2 - 8, ty + 36 + bob, 16, 34);
        ctx.fillRect(tx + tw / 2 - 7, ty + 70 + bob, 5, 26);
        ctx.fillRect(tx + tw / 2 + 2, ty + 70 + bob, 5, 26);
        // the tube to the lid
        ctx.fillStyle = "rgba(20, 20, 30, 0.9)";
        ctx.fillRect(tx + tw / 2 - 1, ty, 2, 18 + bob);
        // bubbles
        ctx.fillStyle = "rgba(200, 255, 245, 0.6)";
        for (var b = 0; b < 3; b++) {
          var by = ty + th - ((time * 25 + b * 33 + t * 11) % th);
          ctx.fillRect(tx + 8 + b * 15, by, 3, 3);
        }
      } else {
        // the empty one: its glass smashed open from the inside
        ctx.strokeStyle = "rgba(200, 200, 220, 0.6)";
        ctx.beginPath();
        ctx.moveTo(tx + 10, ty + 30);
        ctx.lineTo(tx + 25, ty + 50);
        ctx.lineTo(tx + 18, ty + 70);
        ctx.moveTo(tx + 25, ty + 50);
        ctx.lineTo(tx + 42, ty + 44);
        ctx.stroke();
      }
      // glass edges
      ctx.strokeStyle = "rgba(160, 255, 240, 0.35)";
      ctx.strokeRect(tx, ty, tw, th);
      // the label: the job the AI took, and when
      ctx.fillStyle = "#2a2838";
      ctx.fillRect(tx - 14, floor - 15, tw + 28, 13);
      ctx.fillStyle = empty ? "#ff5252" : "#b2fff4";
      ctx.font = "bold 8px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(job[0] + (empty ? " - ESCAPED" : " - " + job[1]), tx + tw / 2, floor - 8);
      // a red light on the lid
      ctx.fillStyle = Math.sin(time * 3 + t * 1.7) > 0.6 ? "#ff1744" : "#4a0010";
      ctx.fillRect(tx + tw / 2 - 2, ty - 8, 4, 4);
    }
    // floor gloom
    ctx.fillStyle = "#08070f";
    ctx.fillRect(0, floor, w, h - floor);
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
      if (above !== "#" && above !== "F" && above !== "W" && above !== "L") {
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
    } else if (ch === "L") {
      // Molten lava: a glowing surface with slow bubbles and dark crust drifting on it.
      var tl = time || 0;
      var ls = y + 8 * k + Math.sin(tl * 1.5 + x * 0.04) * 2 * k;
      ctx.fillStyle = st.fill;
      ctx.fillRect(x, ls, s, y + s - ls);
      ctx.fillStyle = st.top;
      ctx.fillRect(x, ls, s, 5 * k);
      ctx.fillStyle = "rgba(255, 235, 59, " + (0.4 + 0.3 * Math.sin(tl * 4 + x)) + ")";
      ctx.fillRect(x + 4 * k, ls + 8 * k, s - 8 * k, 3 * k);
      ctx.fillStyle = st.crust;
      ctx.fillRect(x + ((tl * 6 + x * 0.7) % s) * 0.6, ls + 1 * k, 9 * k, 2 * k);
      var bub = (tl * 0.8 + (x % 97) / 97) % 1;
      if (bub < 0.4) {
        ctx.fillStyle = st.top;
        ctx.beginPath();
        ctx.arc(x + 16 * k, ls - bub * 10 * k, (2 + bub * 4) * k, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (ch === "W") {
      // Brown, oily water: slow waves, a rainbow sheen and some floating junk.
      var tw = time || 0;
      var surf = y + 10 * k + Math.sin(tw * 2 + x * 0.05) * 2 * k;
      ctx.fillStyle = st.fill;
      ctx.fillRect(x, surf, s, y + s - surf);
      ctx.fillStyle = st.top;
      ctx.fillRect(x, surf, s, 4 * k);
      ctx.fillStyle = "rgba(180, 120, 255, 0.35)"; // oil sheen
      ctx.fillRect(x + ((tw * 8 + x) % s) * 0.5, surf + 1 * k, 10 * k, 2 * k);
      ctx.fillStyle = "rgba(120, 255, 200, 0.25)";
      ctx.fillRect(x + 14 * k, surf + 2 * k, 8 * k, 1.5 * k);
      ctx.fillStyle = st.foam;
      var bob = Math.sin(tw * 3 + x) * 1.5 * k;
      if (Math.floor(x / s) % 3 === 0) ctx.fillRect(x + 6 * k, surf - 2 * k + bob, 7 * k, 3 * k); // a floating can
      if (Math.floor(x / s) % 4 === 1) {
        ctx.beginPath(); // a bubble
        ctx.arc(x + 22 * k, surf + 8 * k - ((tw * 10 + x) % (12 * k)), 1.5 * k, 0, Math.PI * 2);
        ctx.fill();
      }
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
      // A golden rail spike (the collectible; still called "coin" in level files).
      var bob = Math.sin(time * 4 + x * 0.05) * 2 * k;
      var cx = x + s / 2,
        top = y + 6 * k + bob;
      ctx.fillStyle = "rgba(255, 214, 0, 0.22)"; // soft glow so the trail is easy to follow
      ctx.beginPath();
      ctx.arc(cx, y + s / 2 + bob, 11 * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = STYLE.objects.coin;
      ctx.fillRect(cx - 6 * k, top, 11 * k, 4 * k); // the head, hooked over to one side
      ctx.beginPath(); // the shaft, tapering to a point
      ctx.moveTo(cx - 3 * k, top + 4 * k);
      ctx.lineTo(cx + 3 * k, top + 4 * k);
      ctx.lineTo(cx + 3 * k, top + 14 * k);
      ctx.lineTo(cx, top + 21 * k);
      ctx.lineTo(cx - 3 * k, top + 14 * k);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fff59d";
      ctx.fillRect(cx - 2 * k, top + 5 * k, 2 * k, 9 * k); // shine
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
    } else if (type === "mainframe") {
      drawMainframe(ctx, x, y, s, time, state === "destroyed");
    } else if (type === "pod") {
      drawEscapedPod(ctx, x, y, s, time);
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

  // The mainframe a boss guards: 5 tiles wide, 7 tall. A black tower with one huge red eye,
  // rings of light running up it, and cables spilling out of its base.
  // destroyed = a split, burning stump.
  function drawMainframe(ctx, x, y, s, time, destroyed) {
    var w = 5 * s,
      h = 7 * s,
      k = s / 32,
      cx = x + w / 2;
    // cables along the ground
    ctx.strokeStyle = "#1c262b";
    ctx.lineWidth = 4 * k;
    for (var c = -2; c <= 2; c++) {
      if (c === 0) continue;
      ctx.beginPath();
      ctx.moveTo(cx + c * 12 * k, y + h - 10 * k);
      ctx.quadraticCurveTo(cx + c * 30 * k, y + h - 30 * k, cx + c * 38 * k, y + h);
      ctx.stroke();
    }
    if (destroyed) {
      ctx.fillStyle = "#1c262b";
      ctx.beginPath();
      ctx.moveTo(x + 14 * k, y + h);
      ctx.lineTo(x + 26 * k, y + h - 70 * k);
      ctx.lineTo(x + 58 * k, y + h - 44 * k);
      ctx.lineTo(x + 80 * k, y + h - 96 * k);
      ctx.lineTo(x + 104 * k, y + h - 50 * k);
      ctx.lineTo(x + 128 * k, y + h - 74 * k);
      ctx.lineTo(x + w - 14 * k, y + h);
      ctx.closePath();
      ctx.fill();
      for (var f = 0; f < 4; f++) {
        var fx = x + (30 + f * 30) * k,
          fh = (22 + 10 * Math.sin(time * 9 + f * 2)) * k;
        ctx.fillStyle = STYLE.fire.outer;
        ctx.beginPath();
        ctx.moveTo(fx - 9 * k, y + h - 40 * k);
        ctx.lineTo(fx, y + h - 40 * k - fh);
        ctx.lineTo(fx + 9 * k, y + h - 40 * k);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(60, 60, 60, 0.35)";
      for (var p = 0; p < 5; p++) {
        ctx.beginPath();
        ctx.arc(x + w * (0.2 + p * 0.15), y + h - 110 * k - p * 22 * k - ((time * 24) % 24) * k, (14 + p * 7) * k, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    // the tower: wide base, narrower body
    ctx.fillStyle = "#10161a";
    ctx.beginPath();
    ctx.moveTo(x + 8 * k, y + h);
    ctx.lineTo(x + 26 * k, y + h - 36 * k);
    ctx.lineTo(x + 34 * k, y + 22 * k);
    ctx.lineTo(cx, y);
    ctx.lineTo(x + w - 34 * k, y + 22 * k);
    ctx.lineTo(x + w - 26 * k, y + h - 36 * k);
    ctx.lineTo(x + w - 8 * k, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#263238";
    ctx.fillRect(x + 40 * k, y + 30 * k, w - 80 * k, h - 70 * k);
    // rings of light running up the tower
    for (var ring = 0; ring < 6; ring++) {
      var ry = y + h - 44 * k - ring * 22 * k;
      var lit = Math.floor(time * 6) % 6 === ring;
      ctx.fillStyle = lit ? "#ff5252" : "#5d1010";
      ctx.fillRect(x + 36 * k, ry, w - 72 * k, 4 * k);
    }
    // the eye
    var pulse = 0.5 + 0.5 * Math.sin(time * 3);
    ctx.fillStyle = "rgba(255, 23, 68, " + (0.18 + 0.2 * pulse) + ")";
    ctx.beginPath();
    ctx.arc(cx, y + 62 * k, 40 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0a0a0a";
    ctx.beginPath();
    ctx.arc(cx, y + 62 * k, 26 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff1744";
    ctx.beginPath();
    ctx.arc(cx, y + 62 * k, (13 + 3 * pulse) * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffcdd2";
    ctx.beginPath();
    ctx.arc(cx - 4 * k, y + 57 * k, 4 * k, 0, Math.PI * 2);
    ctx.fill();
    // antenna
    ctx.fillStyle = "#37474f";
    ctx.fillRect(cx - 1.5 * k, y - 18 * k, 3 * k, 20 * k);
    ctx.fillStyle = Math.sin(time * 8) > 0 ? "#ff1744" : "#5d1010";
    ctx.fillRect(cx - 3 * k, y - 22 * k, 6 * k, 5 * k);
  }

  // The tank John Henry broke out of: 2 tiles wide, 3 tall, glass smashed, empty, its label still lit.
  function drawEscapedPod(ctx, x, y, s, time) {
    var k = s / 32,
      w = 2 * s,
      h = 3 * s;
    ctx.fillStyle = "#1c262b";
    ctx.fillRect(x + 4 * k, y + h - 12 * k, w - 8 * k, 12 * k); // base
    ctx.fillRect(x + 6 * k, y, w - 12 * k, 8 * k); // cap
    ctx.fillStyle = "rgba(0, 229, 255, 0.10)";
    ctx.fillRect(x + 10 * k, y + 8 * k, w - 20 * k, h - 20 * k); // what's left of the glass
    ctx.strokeStyle = "rgba(180, 240, 255, 0.8)";
    ctx.lineWidth = 2 * k;
    ctx.beginPath(); // jagged broken edge
    ctx.moveTo(x + 10 * k, y + 8 * k);
    ctx.lineTo(x + 10 * k, y + 44 * k);
    ctx.lineTo(x + 20 * k, y + 30 * k);
    ctx.lineTo(x + 28 * k, y + 52 * k);
    ctx.lineTo(x + 40 * k, y + 26 * k);
    ctx.lineTo(x + 48 * k, y + 40 * k);
    ctx.lineTo(x + w - 10 * k, y + 20 * k);
    ctx.lineTo(x + w - 10 * k, y + 8 * k);
    ctx.stroke();
    ctx.strokeStyle = "#37474f"; // snapped cables hanging from the cap
    ctx.beginPath();
    ctx.moveTo(x + 24 * k, y + 8 * k);
    ctx.lineTo(x + 22 * k, y + 22 * k + Math.sin(time * 2) * 2 * k);
    ctx.moveTo(x + 38 * k, y + 8 * k);
    ctx.lineTo(x + 41 * k, y + 18 * k + Math.cos(time * 2) * 2 * k);
    ctx.stroke();
    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(x - 6 * k, y + h - 11 * k, w + 12 * k, 10 * k);
    ctx.fillStyle = Math.sin(time * 6) > -0.6 ? "#ff5252" : "#7f0000";
    ctx.font = "bold " + Math.round(6 * k) + "px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("STEEL DRIVER - ESCAPED", x + w / 2, y + h - 6 * k);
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

  // ---------- World 1: rail-worker robots ----------
  // In the desert the robots are dressed as a rail gang: a striped engineer's cap, a red neckerchief
  // and a denim bib bolted on. They're still all machine underneath: treads, visor, antenna, rivets.
  function drawEngineerCap(ctx, x, y, w, k) {
    ctx.fillStyle = "#3f5f8a";
    ctx.fillRect(x, y, w, 5 * k);
    ctx.fillStyle = "#e8eef5";
    for (var st = 1.5 * k; st < w - k; st += 3.5 * k) ctx.fillRect(x + st, y, 1.2 * k, 5 * k); // hickory stripes
    ctx.fillStyle = "#2c4466";
    ctx.fillRect(x - 1 * k, y + 4 * k, w + 2 * k, 1.5 * k); // band
  }

  function drawRailBot(ctx, x, y, w, h, facing, squashed, time) {
    var k = w / 26;
    drawEnemyBody(ctx, x, y, w, h, facing, squashed, time);
    if (squashed) {
      ctx.fillStyle = "#3f5f8a"; // the cap lands on the wreck
      ctx.fillRect(x + w / 2 - 5 * k, y + h - 13 * k, 10 * k, 3 * k);
      return;
    }
    // denim bib riveted to the chassis
    ctx.fillStyle = "#4a6fa5";
    ctx.fillRect(x + 6 * k, y + 14 * k, w - 12 * k, h - 22 * k);
    ctx.fillStyle = "#c9d3de";
    ctx.fillRect(x + 6.5 * k, y + 14.5 * k, 1.5 * k, 1.5 * k);
    ctx.fillRect(x + w - 8 * k, y + 14.5 * k, 1.5 * k, 1.5 * k);
    // red neckerchief under the visor
    ctx.fillStyle = "#c62828";
    ctx.beginPath();
    ctx.moveTo(x + 4 * k, y + 14 * k);
    ctx.lineTo(x + w - 4 * k, y + 14 * k);
    ctx.lineTo(x + w / 2, y + 18 * k);
    ctx.fill();
    // cap (the antenna pokes through the top)
    drawEngineerCap(ctx, x + 4 * k, y + 2.5 * k, w - 8 * k, k);
    ctx.fillStyle = "#2c4466";
    ctx.fillRect(facing < 0 ? x + 1 * k : x + w - 6 * k, y + 6.5 * k, 5 * k, 1.5 * k); // brim
  }

  function drawRailServitor(ctx, x, y, w, h, facing, state, time) {
    drawServitor(ctx, x, y, w, h, facing, state, time);
    var k = w / 24;
    if (state === "stunned" || state === "sliding") {
      drawEngineerCap(ctx, x + 3 * k, y - 4 * k, w - 6 * k, k);
      return;
    }
    // denim overalls: bib and straps over the steel body
    ctx.fillStyle = "#4a6fa5";
    ctx.fillRect(x + 6 * k, y + 13 * k, 12 * k, 10 * k);
    ctx.fillRect(x + 6 * k, y + 10 * k, 2 * k, 4 * k);
    ctx.fillRect(x + 16 * k, y + 10 * k, 2 * k, 4 * k);
    ctx.fillStyle = "#c9d3de";
    ctx.fillRect(x + 6.3 * k, y + 13.3 * k, 1.4 * k, 1.4 * k);
    ctx.fillRect(x + 16.3 * k, y + 13.3 * k, 1.4 * k, 1.4 * k);
    // cap on the dome, brim forward
    drawEngineerCap(ctx, x + 5 * k, y + 0.5 * k, 14 * k, k);
    ctx.fillStyle = "#2c4466";
    ctx.fillRect(facing < 0 ? x + 1 * k : x + 18 * k, y + 4.5 * k, 5 * k, 1.5 * k);
    // a track wrench in its hand
    var hx = facing < 0 ? x - 2 * k : x + w - 2 * k;
    ctx.fillStyle = "#9aa5ad";
    ctx.fillRect(hx, y + 20 * k, 4 * k, 2 * k);
    ctx.fillRect(hx + (facing < 0 ? -2 * k : 4 * k), y + 18.5 * k, 2 * k, 5 * k);
  }

  // ---------- World 2: the rail gang's throwers ----------
  // Spike thrower: a squat rust-red robot with a belt of rail spikes across its chest.
  function drawSpikeThrower(ctx, x, y, w, h, facing, time, throwing, squashed) {
    if (squashed) {
      ctx.fillStyle = "#6d3b2a";
      ctx.fillRect(x - 2, y + h - 8, w + 4, 8);
      return;
    }
    ctx.fillStyle = "#3e2723"; // treads
    ctx.fillRect(x, y + h - 6, w, 6);
    ctx.fillStyle = "#8d4a32"; // body
    ctx.fillRect(x + 2, y + 8, w - 4, h - 14);
    ctx.fillStyle = "#5d2f20";
    ctx.fillRect(x + 2, y + 8, w - 4, 4);
    ctx.fillStyle = "#212121"; // visor
    ctx.fillRect(x + 5, y + 2, w - 10, 7);
    ctx.fillStyle = "#ffab00";
    ctx.fillRect(facing < 0 ? x + 6 : x + w - 12, y + 4, 6, 3);
    // the belt of spikes
    ctx.fillStyle = "#4e342e";
    ctx.fillRect(x + 2, y + 15, w - 4, 3);
    ctx.fillStyle = "#b0bec5";
    for (var i = 0; i < 4; i++) ctx.fillRect(x + 5 + i * 6, y + 13, 2, 8);
    // throwing arm: back (holding a spike) or flung forward
    ctx.fillStyle = "#6d3b2a";
    if (throwing) ctx.fillRect(facing < 0 ? x - 8 : x + w, y + 9, 8, 3);
    else {
      ctx.fillRect(facing < 0 ? x + w - 2 : x - 3, y + 3, 4, 9);
      ctx.fillStyle = "#b0bec5";
      ctx.fillRect(facing < 0 ? x + w - 1 : x - 2, y - 5, 2, 9);
      ctx.fillRect(facing < 0 ? x + w - 2 : x - 3, y - 6, 4, 2);
    }
  }

  // Hammer chucker: a tall, broad-shouldered robot that winds up and lobs hammers.
  function drawHammerThrower(ctx, x, y, w, h, facing, time, throwing, squashed) {
    if (squashed) {
      ctx.fillStyle = "#455a64";
      ctx.fillRect(x - 2, y + h - 8, w + 4, 8);
      return;
    }
    ctx.fillStyle = "#37474f"; // legs
    ctx.fillRect(x + 5, y + h - 8, 6, 8);
    ctx.fillRect(x + w - 11, y + h - 8, 6, 8);
    ctx.fillStyle = "#607d8b"; // barrel chest
    ctx.fillRect(x + 1, y + 9, w - 2, h - 17);
    ctx.fillStyle = "#455a64";
    ctx.fillRect(x - 2, y + 8, w + 4, 5); // shoulders
    ctx.fillStyle = "#ffab00"; // boiler gauge
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 17, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#263238"; // head
    ctx.fillRect(x + 7, y, w - 14, 9);
    ctx.fillStyle = "#ff1744";
    ctx.fillRect(facing < 0 ? x + 8 : x + w - 13, y + 3, 5, 2);
    // the arm: raised with a hammer, or swung down after the throw
    var ax = facing < 0 ? x + w - 1 : x - 3;
    ctx.fillStyle = "#455a64";
    if (throwing) ctx.fillRect(facing < 0 ? x - 7 : x + w + 3, y + 10, 4, 10);
    else {
      ctx.fillRect(ax, y - 2, 4, 12);
      drawHammerShape(ctx, ax + 2, y - 6, Math.sin(time * 5) * 0.2, 1);
    }
  }

  // A sledgehammer seen side-on, centred at (cx, cy), turned by angle.
  function drawHammerShape(ctx, cx, cy, angle, k) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = "#8d6e63";
    ctx.fillRect(-1.5 * k, -3 * k, 3 * k, 13 * k); // handle
    ctx.fillStyle = "#b0bec5";
    ctx.fillRect(-7 * k, -8 * k, 14 * k, 7 * k); // head
    ctx.fillStyle = "#78909c";
    ctx.fillRect(-7 * k, -8 * k, 3 * k, 7 * k);
    ctx.restore();
  }

  // ---------- World 3: lumberjack robots ----------
  // In the jungle the robots dress for the job: red flannel plaid, a knit cap or hard hat,
  // and an axe or chainsaw instead of a brush. Same robots underneath, same rules.
  function drawPlaid(ctx, x, y, w, h, k) {
    ctx.fillStyle = "#c62828";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(30, 10, 10, 0.55)";
    for (var px = 0; px < w; px += 6 * k) ctx.fillRect(x + px, y, 2.5 * k, h);
    for (var py = 0; py < h; py += 6 * k) ctx.fillRect(x, y + py, w, 2.5 * k);
  }

  function drawLumberBot(ctx, x, y, w, h, facing, squashed, time) {
    var C = STYLE.robot;
    var k = w / 26;
    time = time || 0;
    if (squashed) {
      drawEnemyBody(ctx, x, y, w, h, facing, true, time);
      ctx.fillStyle = "#c62828"; // the knit cap pops off
      ctx.fillRect(x + w / 2 - 4 * k, y + h - 16 * k, 8 * k, 4 * k);
      return;
    }
    // treads
    ctx.fillStyle = C.tread;
    ctx.fillRect(x + 1 * k, y + h - 6 * k, w - 2 * k, 6 * k);
    ctx.fillStyle = C.shade;
    for (var j = 0; j < 3; j++) {
      ctx.beginPath();
      ctx.arc(x + (6 + j * 7) * k, y + h - 3 * k, 2 * k, 0, Math.PI * 2);
      ctx.fill();
    }
    // flannel body
    drawPlaid(ctx, x + 2 * k, y + 6 * k, w - 4 * k, h - 12 * k, k);
    // visor and eye
    ctx.fillStyle = C.visor;
    ctx.fillRect(x + 5 * k, y + 8 * k, w - 10 * k, 5 * k);
    ctx.fillStyle = C.eye;
    ctx.fillRect(facing < 0 ? x + 6 * k : x + w - 12 * k, y + 9 * k, 6 * k, 3 * k);
    // a steel-wool beard under the visor
    ctx.fillStyle = "#8d6e63";
    ctx.fillRect(x + 7 * k, y + 13 * k, w - 14 * k, 3 * k);
    // knit cap with a bobble
    ctx.fillStyle = "#37474f";
    ctx.fillRect(x + 4 * k, y + 2 * k, w - 8 * k, 5 * k);
    ctx.fillStyle = "#fbc02d";
    ctx.fillRect(x + 4 * k, y + 5 * k, w - 8 * k, 2 * k);
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 1.5 * k, 2.2 * k, 0, Math.PI * 2);
    ctx.fill();
    // an axe held out front, chopping
    var ax = facing < 0 ? x - 1 * k : x + w + 1 * k;
    var swing = Math.sin(time * 7) * 0.5;
    ctx.save();
    ctx.translate(ax, y + h - 8 * k);
    ctx.rotate((facing < 0 ? -1 : 1) * (0.3 + swing));
    ctx.fillStyle = "#6d4c41";
    ctx.fillRect(-1 * k, -12 * k, 2 * k, 12 * k); // handle
    ctx.fillStyle = "#b0bec5";
    ctx.beginPath(); // blade
    ctx.moveTo(facing < 0 ? -1 * k : 1 * k, -12 * k);
    ctx.lineTo((facing < 0 ? -1 : 1) * 6 * k, -14 * k);
    ctx.lineTo((facing < 0 ? -1 : 1) * 6 * k, -7 * k);
    ctx.lineTo(facing < 0 ? -1 * k : 1 * k, -8 * k);
    ctx.fill();
    ctx.restore();
  }

  function drawLumberServitor(ctx, x, y, w, h, facing, state, time) {
    drawServitor(ctx, x, y, w, h, facing, state, time);
    var k = w / 24;
    if (state === "stunned" || state === "sliding") {
      ctx.fillStyle = "#fdd835"; // its hard hat stays on top of the cube
      ctx.fillRect(x + 3 * k, y - 3 * k, w - 6 * k, 4 * k);
      return;
    }
    drawPlaid(ctx, x + 4 * k, y + 10 * k, 16 * k, 13 * k, k);
    ctx.fillStyle = "#4e342e"; // suspenders
    ctx.fillRect(x + 7 * k, y + 10 * k, 2 * k, 13 * k);
    ctx.fillRect(x + 15 * k, y + 10 * k, 2 * k, 13 * k);
    // hard hat
    ctx.fillStyle = "#fdd835";
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 5 * k, 7.5 * k, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x + 1 * k, y + 4 * k, w - 2 * k, 2 * k);
    // chainsaw arm
    var d = facing < 0 ? -1 : 1;
    var cx = facing < 0 ? x - 10 * k : x + w - 2 * k;
    ctx.fillStyle = "#ff6f00";
    ctx.fillRect(cx, y + 14 * k, 8 * k, 5 * k);
    ctx.fillStyle = "#90a4ae";
    ctx.fillRect(facing < 0 ? cx - 8 * k : cx + 8 * k, y + 15 * k, 8 * k, 3 * k);
    ctx.fillStyle = "#37474f";
    var buzz = Math.floor(time * 30) % 2;
    for (var t = 0; t < 4; t++) ctx.fillRect((facing < 0 ? cx - 8 * k : cx + 8 * k) + (t * 2 + buzz) * k, y + 14 * k + (d > 0 ? 0 : 0), 1 * k, 1 * k);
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
    } else if (type === "train") {
      ctx.fillStyle = "#ffd600";
      ctx.fillRect(x + 4 * (s / 32), y + 4 * (s / 32), s - 8 * (s / 32), s - 8 * (s / 32));
      ctx.fillStyle = "#212121";
      ctx.font = "bold " + Math.round(18 * (s / 32)) + "px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", x + s / 2, y + s / 2 + 1);
    } else if (type === "racespike") {
      drawObject(ctx, "coin", x, y, s, 0);
    } else if (type === "racetie") {
      drawRailTie(ctx, x + s / 2, y + s / 2, s / 32, 0);
    } else if (type === "switch") {
      drawSwitch(ctx, x + 4 * (s / 32), y + s - 10 * (s / 32), s - 8 * (s / 32), 10 * (s / 32), false);
    } else if (type === "gputhrower") {
      var gw = (28 / 32) * s,
        gh = (24 / 32) * s;
      drawGpuThrower(ctx, x + (s - gw) / 2, y + s - gh, gw, gh, -1, 0, false, false);
    } else if (type === "spikethrower" || type === "hammerthrower") {
      var rw = (28 / 32) * s,
        rh = (30 / 32) * s;
      ctx.save();
      ctx.translate(x + (s - rw) / 2, y + s - rh);
      ctx.scale(s / 32, s / 32);
      (type === "spikethrower" ? drawSpikeThrower : drawHammerThrower)(ctx, 0, 0, 28, 30, -1, 0, false, false);
      ctx.restore();
    } else if (type === "stomper") {
      var tw = (30 / 32) * s,
        th = (30 / 32) * s;
      drawStomper(ctx, x + (s - tw) / 2, y + s - th, tw, th, 0, 0, false);
    } else if (type === "gear") {
      var gs = o.x !== undefined ? 2 * s : s;
      drawGear(ctx, x + gs / 2, y + gs / 2, gs * 0.48, 0.2);
    } else if (type === "lightsout" || type === "lightson") {
      ctx.fillStyle = type === "lightsout" ? "#212121" : "#fff59d";
      ctx.fillRect(x + s * 0.2, y + s * 0.1, s * 0.6, s * 0.8);
      ctx.fillStyle = type === "lightsout" ? "#fff59d" : "#212121";
      ctx.beginPath();
      ctx.arc(x + s / 2, y + s * 0.42, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + s * 0.42, y + s * 0.58, s * 0.16, s * 0.16);
    } else if (type === "buzzbit") {
      drawBuzzBit(ctx, x + s * 0.06, y, s * 0.88, s, 0, false);
    } else if (type === "spikedrone") {
      drawSpikeDrone(ctx, x + s * 0.05, y + s * 0.3, s * 0.9, s * 0.4, -1, 0, false);
    } else if (type === "skydrone" || type === "lavafish" || type === "hopper" || type === "rambot" || type === "turret") {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s / 32, s / 32);
      if (type === "skydrone") drawDrone(ctx, 4, 8, 24, 16, 0, false);
      else if (type === "lavafish") drawLavaFish(ctx, 5, 3, 22, 26, -1, 0);
      else if (type === "hopper") drawHopper(ctx, 4, 6, 24, 26, -1, 0, true, false);
      else if (type === "rambot") drawRamBot(ctx, 1, 8, 30, 24, -1, 0, "walk", false);
      else drawTurret(ctx, 0, 0, 32, o.dir || "left", 0);
      ctx.restore();
    } else if (type === "fallingtree") {
      // in the palette: a small tree; on the map: full size, leaning the way it will fall
      var big = o.x !== undefined;
      var dx = (o.dir === "right" ? 1 : -1);
      ctx.save();
      if (!big) {
        ctx.translate(x + s / 2, y + s);
        ctx.scale(s / 230, s / 230);
        drawFallingTree(ctx, 0, 0, 6 * 32, 0.15, dx, "standing", 0);
      } else {
        drawFallingTree(ctx, x + s / 2, y + s, 6 * s, 0.15, dx, "standing", 0);
      }
      ctx.restore();
    }
  }

  // The world bosses. PLACEHOLDER art: one simple drawing per boss, each in a 2 x 2 tile box.
  // Which drawing is used comes from "look" in BOSSES (bosses.js). To replace one with real art,
  // change its function below (drawTechCeo, drawSteamDrill, ...).
  //   state: "walk", "windup" (shaking), "charge", "dizzy" (stars), "broken" (smoking wreck)
  //   flash: true while it is blinking after a hit
  function drawBoss(ctx, x, y, w, h, facing, look, state, flash, time) {
    var k = w / 60,
      ky = h / 60;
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
    ctx.scale(facing < 0 ? -k : k, ky);
    var draw = { ceo: drawTechCeo, drill: drawSteamDrill, cutter: drawClearCutter, king: drawMachineKing, network: drawNetwork, brain: drawBrain, satain: drawSatAIn }[look] || drawTechCeo;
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

  // The Brain: a huge pink-grey brain in a steel cradle, with one red eye and wires trailing under it.
  function drawBrain(ctx, state, angry, time) {
    var throb = Math.sin(time * 4) * 1.2;
    ctx.strokeStyle = "#546e7a"; // trailing wires
    ctx.lineWidth = 2;
    for (var wv = 0; wv < 4; wv++) {
      ctx.beginPath();
      ctx.moveTo(12 + wv * 12, 50);
      ctx.quadraticCurveTo(10 + wv * 12 + Math.sin(time * 3 + wv) * 5, 58, 12 + wv * 12, 64 + (wv % 2) * 4);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
    ctx.fillStyle = "#37474f"; // cradle
    ctx.fillRect(6, 40, 48, 12);
    ctx.fillStyle = "#d48a9a";
    ctx.beginPath();
    ctx.ellipse(30, 24, 27 + throb, 22 + throb, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#a35568"; // folds
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(30, 3);
    ctx.lineTo(30, 44);
    for (var fl = 0; fl < 3; fl++) {
      ctx.moveTo(8, 14 + fl * 9);
      ctx.quadraticCurveTo(18, 8 + fl * 9, 27, 15 + fl * 9);
      ctx.moveTo(52, 14 + fl * 9);
      ctx.quadraticCurveTo(42, 8 + fl * 9, 33, 15 + fl * 9);
    }
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = "#0a0a0a"; // the eye, bolted on the front
    ctx.fillRect(38, 36, 16, 12);
    ctx.fillStyle = "#ff1744";
    ctx.beginPath();
    ctx.arc(46, 42, 4 + Math.abs(throb), 0, Math.PI * 2);
    ctx.fill();
  }

  // SatAIn: a red steel devil. Curved horns, a furnace mouth, bat wings of sheet metal, a pointed tail.
  function drawSatAIn(ctx, state, angry, time) {
    var flap = Math.sin(time * 6) * 6;
    ctx.fillStyle = "#4a0d0d"; // wings
    ctx.beginPath();
    ctx.moveTo(18, 22);
    ctx.lineTo(-14, 4 + flap);
    ctx.lineTo(-6, 22);
    ctx.lineTo(-16, 30 + flap);
    ctx.lineTo(18, 38);
    ctx.moveTo(42, 22);
    ctx.lineTo(74, 4 + flap);
    ctx.lineTo(66, 22);
    ctx.lineTo(76, 30 + flap);
    ctx.lineTo(42, 38);
    ctx.fill();
    ctx.strokeStyle = "#8e1b1b"; // tail
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(20, 52);
    ctx.quadraticCurveTo(0, 62, 6, 46 + Math.sin(time * 4) * 3);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = "#b71c1c"; // body and head
    ctx.fillRect(16, 22, 28, 30);
    ctx.fillRect(14, 4, 32, 22);
    ctx.fillRect(18, 52, 9, 8);
    ctx.fillRect(33, 52, 9, 8);
    ctx.fillStyle = "#eceff1"; // horns
    ctx.beginPath();
    ctx.moveTo(15, 8);
    ctx.quadraticCurveTo(6, -4, 16, -10);
    ctx.lineTo(21, 5);
    ctx.moveTo(45, 8);
    ctx.quadraticCurveTo(54, -4, 44, -10);
    ctx.lineTo(39, 5);
    ctx.fill();
    ctx.fillStyle = "#ffeb3b"; // eyes
    ctx.fillRect(30, 9, 5, 4);
    ctx.fillRect(39, 9, 5, 4);
    ctx.fillStyle = "#1a0505"; // furnace mouth
    ctx.fillRect(28, 17, 17, 6);
    ctx.fillStyle = Math.floor(time * 10) % 2 ? "#ff6d00" : "#ffab00";
    ctx.fillRect(30, 19, 13, 3);
    ctx.fillStyle = "#37474f"; // chest plate with a glowing core
    ctx.fillRect(22, 28, 16, 14);
    ctx.fillStyle = "#ff1744";
    ctx.fillRect(27, 32, 6, 6);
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
  // How worn out The Machine is right now (0 to 1), set just before it is drawn.
  var drillWear = 0;

  // The Machine wearing down during its race (drawn on top of it, in screen pixels): black smoke
  // that thickens, sparks, bolts and plates popping off and tumbling behind it.
  function drawDrillWear(ctx, x, y, w, h, wear, time) {
    if (wear <= 0.05) return;
    var k = w / 60;
    // smoke from the stack: more puffs, darker, as it wears down
    var puffs = 1 + Math.floor(wear * 5);
    for (var i = 0; i < puffs; i++) {
      var t = (time * 0.9 + i / puffs) % 1;
      var shade = Math.round(160 - 120 * wear);
      ctx.fillStyle = "rgba(" + shade + "," + shade + "," + shade + "," + (0.55 * (1 - t)) + ")";
      ctx.beginPath();
      ctx.arc(x + 12 * k - t * 40 * k + Math.sin(i * 7 + time * 2) * 4 * k, y + 2 * k - t * 50 * k, (5 + t * 12 * wear) * k, 0, Math.PI * 2);
      ctx.fill();
    }
    // sparks from the boiler seams
    if (wear > 0.25) {
      var sparks = Math.floor(wear * 8);
      for (var s2 = 0; s2 < sparks; s2++) {
        var st = (time * 2.3 + s2 * 0.37) % 1;
        var sx = x + (10 + ((s2 * 13) % 30)) * k,
          sy = y + (26 + ((s2 * 7) % 18)) * k;
        ctx.fillStyle = st < 0.5 ? "#ffeb3b" : "#ff9100";
        ctx.fillRect(sx - st * 18 * k * (s2 % 2 ? 1 : -1), sy - st * 14 * k + st * st * 30 * k, 2.5 * k, 2.5 * k);
      }
    }
    // loose parts falling off behind it and tumbling away
    if (wear > 0.4) {
      var parts = 1 + Math.floor((wear - 0.4) * 6);
      for (var b = 0; b < parts; b++) {
        var bt = (time * 0.7 + b * 0.43) % 1;
        var bx = x - bt * 50 * k + b * 6 * k,
          by = y + 30 * k + bt * bt * 34 * k;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(bt * 9 + b);
        ctx.fillStyle = b % 2 ? "#8d6e63" : "#78909c";
        ctx.fillRect(-3 * k, -2 * k, b % 2 ? 7 * k : 4 * k, b % 2 ? 3 * k : 4 * k);
        ctx.restore();
      }
    }
  }

  function drawSteamDrill(ctx, state, angry, time) {
    var wear = drillWear;
    // shaking and rattling, harder as it wears down
    if (wear > 0.15) ctx.translate(Math.sin(time * 47) * wear * 1.6, Math.sin(time * 31) * wear * 1.2);
    treads(ctx);
    ctx.fillStyle = "#5d4037"; // boiler
    ctx.fillRect(2, 22, 40, 26);
    ctx.fillStyle = "#8d6e63";
    // bands: they snap off one by one as it wears down
    var bandsLeft = 4 - Math.floor(wear * 4.5);
    for (var b = 0; b < 4; b++) if (b < bandsLeft) ctx.fillRect(4 + b * 10, 22, 2, 26);
    if (wear > 0.3) {
      // cracks in the boiler
      ctx.strokeStyle = "#1b0f0a";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(14, 24);
      ctx.lineTo(18, 31);
      ctx.lineTo(15, 37);
      if (wear > 0.6) {
        ctx.moveTo(32, 23);
        ctx.lineTo(29, 30);
        ctx.lineTo(34, 34);
      }
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    if (wear > 0.5) {
      // a side plate hanging loose, swinging
      ctx.save();
      ctx.translate(4, 30);
      ctx.rotate(0.5 + Math.sin(time * 6) * 0.3);
      ctx.fillStyle = "#6d4c41";
      ctx.fillRect(-2, 0, 10, 12);
      ctx.restore();
    }
    ctx.fillStyle = "#3e2723"; // smokestack (bent once it is badly worn)
    if (wear > 0.7) {
      ctx.save();
      ctx.translate(12, 22);
      ctx.rotate(-0.25);
      ctx.fillRect(-4, -16, 8, 16);
      ctx.fillRect(-6, -18, 12, 4);
      ctx.restore();
    } else {
      ctx.fillRect(8, 6, 8, 16);
      ctx.fillRect(6, 4, 12, 4);
    }
    ctx.fillStyle = "rgba(200,200,200,0.5)"; // steam puff
    ctx.beginPath();
    ctx.arc(12 + Math.sin(time * 3) * 3, 0 - ((time * 25) % 12), 6, 0, Math.PI * 2);
    ctx.fill();
    // firebox glow: it sputters as it wears down
    var sputter = wear > 0.35 && Math.sin(time * 23) + Math.sin(time * 9) > 2 - wear * 1.6;
    ctx.fillStyle = sputter ? "#3e2723" : angry || wear > 0.6 ? "#ff6d00" : "#ffb74d";
    ctx.fillRect(22, 36, 12, 6);
    ctx.fillStyle = "#9e9e9e"; // drill bit, spinning (slower, and stuttering, as it wears down)
    var spin = Math.floor(time * (angry ? 30 : 12) * (1 - 0.55 * wear)) % 2;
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


  // ---------- Boss fight extras: drones, shots, tentacles, switches, and the two new enemies ----------

  // A little hovering robot with spinning rotors and one red eye.
  function drawDrone(ctx, x, y, w, h, time, popped) {
    if (popped) {
      ctx.fillStyle = "#ffeb3b";
      for (var i = 0; i < 4; i++) ctx.fillRect(x + i * 6, y + h / 2 + ((i % 2) * 2 - 1) * 5, 3, 3);
      return;
    }
    ctx.fillStyle = "#37474f";
    ctx.fillRect(x + 4, y + 5, w - 8, h - 6);
    ctx.fillStyle = "#ff1744";
    ctx.fillRect(x + w / 2 - 2, y + 8, 4, 4);
    ctx.fillStyle = "#b0bec5";
    var r = Math.abs(Math.sin(time * 30)) * 7 + 2;
    ctx.fillRect(x + 4 - r / 2, y + 1, r, 2);
    ctx.fillRect(x + w - 4 - r / 2, y + 1, r, 2);
  }

  // The rail spike drone: a giant railroad spike flying point first, with a little rotor on top
  // and a thruster flame at its head end. dir -1 flies left. tumbling: knocked out of the air.
  function drawSpikeDrone(ctx, x, y, w, h, dir, time, tumbling) {
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    if (tumbling) ctx.rotate(time * 10);
    ctx.scale(dir < 0 ? -1 : 1, 1); // drawn flying right, mirrored when flying left
    var hw = w / 2;
    if (!tumbling) {
      ctx.fillStyle = Math.floor(time * 24) % 2 ? "#ffab00" : "#ff6d00"; // thruster flame
      ctx.beginPath();
      ctx.moveTo(-hw - 2, -4);
      ctx.lineTo(-hw - 12 - Math.sin(time * 40) * 3, 0);
      ctx.lineTo(-hw - 2, 4);
      ctx.fill();
    }
    ctx.fillStyle = "#455a64"; // the spike's flat head (its back end)
    ctx.fillRect(-hw, -h / 2, 7, h);
    ctx.fillStyle = "#90a4ae"; // square shaft
    ctx.fillRect(-hw + 7, -4, w - 19, 8);
    ctx.fillStyle = "#b0bec5";
    ctx.fillRect(-hw + 7, -4, w - 19, 2);
    ctx.fillStyle = "#cfd8dc"; // chisel point
    ctx.beginPath();
    ctx.moveTo(hw - 12, -4);
    ctx.lineTo(hw, 0);
    ctx.lineTo(hw - 12, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#263238"; // rotor mast and hub
    ctx.fillRect(-3, -h / 2 - 2, 4, 6);
    ctx.fillStyle = "#ff1744"; // red eye on the hub
    ctx.fillRect(-2, -1, 3, 2);
    ctx.fillStyle = "#b0bec5"; // spinning rotor
    var r = Math.abs(Math.sin(time * 30)) * 10 + 3;
    ctx.fillRect(-1 - r, -h / 2 - 4, r * 2, 2);
    ctx.restore();
  }

  // A wooden rail tie (worth 5 points in The Machine's race), centred on (cx, cy), with a soft glow.
  function drawRailTie(ctx, cx, cy, k, time) {
    ctx.fillStyle = "rgba(255, 214, 0, 0.22)";
    ctx.beginPath();
    ctx.ellipse(cx, cy, 20 * k, 12 * k, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#6d4c41";
    ctx.fillRect(cx - 14 * k, cy - 5 * k, 28 * k, 10 * k);
    ctx.fillStyle = "#8d6e63"; // wood grain
    ctx.fillRect(cx - 12 * k, cy - 3 * k, 24 * k, 2 * k);
    ctx.fillStyle = "#ffd600"; // two golden spike heads
    ctx.fillRect(cx - 9 * k, cy - 2 * k, 4 * k, 4 * k);
    ctx.fillRect(cx + 5 * k, cy - 2 * k, 4 * k, 4 * k);
  }

  // The spinning drill bit under a drill drone (The Machine): a cone pointing down, with a turning spiral.
  function drawDrillBit(ctx, cx, top, len, time) {
    ctx.fillStyle = "#90a4ae";
    ctx.beginPath();
    ctx.moveTo(cx - 7, top);
    ctx.lineTo(cx + 7, top);
    ctx.lineTo(cx, top + len);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#455a64";
    ctx.lineWidth = 2;
    var shift = (time * 30) % 5;
    for (var k = 0; k < 3; k++) {
      var yy = top + shift + k * 5;
      var half = 7 * (1 - (yy - top) / len);
      if (half <= 0) continue;
      ctx.beginPath();
      ctx.moveTo(cx - half, yy);
      ctx.lineTo(cx + half, yy + 3);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
  }

  // Where a falling shot (The Machine's scrap) will land. While it waits: a dashed red line down
  // from the "!" and a pulsing red target on the floor. While it falls: a dark shadow that grows
  // as it gets close.
  function drawLandingMark(ctx, e, view, time) {
    var cx = e.x + e.w / 2 - view.x,
      gy = e.markY - view.y;
    if (e.delay > 0) {
      var pulse = 0.5 + 0.5 * Math.sin(time * 14);
      ctx.strokeStyle = "rgba(255, 23, 68, 0.55)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.lineDashOffset = -time * 40;
      ctx.beginPath();
      ctx.moveTo(cx, Math.max(30, e.y - view.y + e.h + 4));
      ctx.lineTo(cx, gy - 4);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(255, 23, 68, " + (0.55 + 0.45 * pulse) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, gy - 2, 14 + 4 * pulse, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
      return;
    }
    var dist = Math.max(0, e.markY - (e.y + e.h));
    if (dist <= 0) return;
    var near = Math.max(0, 1 - dist / 260);
    ctx.fillStyle = "rgba(0, 0, 0, " + (0.15 + 0.35 * near) + ")";
    ctx.beginPath();
    ctx.ellipse(cx, gy - 2, 6 + 10 * near, 3 + 2 * near, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Everything that gets thrown or fired. look: bolt, rivet, log, missile, gpu, wave, orb, saw, scrap
  function drawShot(ctx, e, view, time) {
    var x = e.x - view.x,
      y = e.y - view.y;
    if (e.markY != null) drawLandingMark(ctx, e, view, time);
    if (e.delay > 0) {
      // warning: a blinking "!" where it will come from
      if (Math.floor(time * 8) % 2) return;
      ctx.fillStyle = "#ff1744";
      ctx.font = "bold 22px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      // A falling one (scrap) keeps its "!" on screen even when it starts above the view.
      var wy = e.markY != null && view.h ? Math.max(18, Math.min(view.h - 18, y + e.h / 2)) : y + e.h / 2;
      ctx.fillText("!", x + e.w / 2, wy);
      return;
    }
    if (e.look === "log") {
      ctx.save();
      ctx.translate(x + e.w / 2, y + e.h / 2);
      ctx.fillStyle = "#6d4c41";
      ctx.fillRect(-e.w / 2, -e.h / 2, e.w, e.h);
      ctx.fillStyle = "#a1887f";
      ctx.beginPath();
      ctx.arc(e.vx < 0 ? -e.w / 2 + 3 : e.w / 2 - 3, 0, e.h / 2 - 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#5d4037";
      ctx.beginPath();
      ctx.arc(e.vx < 0 ? -e.w / 2 + 3 : e.w / 2 - 3, 0, 3, e.spin, e.spin + 5);
      ctx.stroke();
      ctx.restore();
    } else if (e.look === "missile" && e.angle !== undefined) {
      // an aimed missile (The Brain): drawn pointing the way it flies
      ctx.save();
      ctx.translate(x + e.w / 2, y + e.h / 2);
      ctx.rotate(e.angle);
      ctx.fillStyle = "#90a4ae";
      ctx.fillRect(-10, -5, 18, 10);
      ctx.fillStyle = "#e53935";
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(7, -5);
      ctx.lineTo(7, 5);
      ctx.fill();
      ctx.fillStyle = Math.floor(time * 20) % 2 ? "#ffab00" : "#ff6d00";
      ctx.fillRect(-18, -3, 8, 6);
      ctx.restore();
    } else if (e.look === "pitchfork") {
      // a bionic pitchfork: steel shaft, three glowing prongs, flying prongs-first
      ctx.save();
      ctx.translate(x + e.w / 2, y + e.h / 2);
      ctx.rotate(e.angle || Math.atan2(e.vy, e.vx));
      ctx.fillStyle = "#b0bec5";
      ctx.fillRect(-14, -1.5, 20, 3);
      ctx.fillRect(4, -7, 3, 14);
      ctx.fillStyle = "#ff5252";
      ctx.fillRect(6, -7, 9, 2);
      ctx.fillRect(6, -1, 11, 2);
      ctx.fillRect(6, 5, 9, 2);
      ctx.restore();
    } else if (e.look === "rock") {
      ctx.fillStyle = "#3a3038";
      ctx.beginPath();
      ctx.moveTo(x + 3, y + e.h);
      ctx.lineTo(x, y + e.h * 0.4);
      ctx.lineTo(x + e.w * 0.4, y);
      ctx.lineTo(x + e.w, y + e.h * 0.3);
      ctx.lineTo(x + e.w - 3, y + e.h);
      ctx.fill();
      ctx.fillStyle = "#ff5252";
      ctx.fillRect(x + e.w * 0.4, y + e.h * 0.45, 4, 3); // a dying light on it
    } else if (e.look === "scrap") {
      // a bent piece of metal tumbling off The Machine
      ctx.save();
      ctx.translate(x + e.w / 2, y + e.h / 2);
      ctx.rotate(e.spin);
      ctx.fillStyle = "#78909c";
      ctx.beginPath();
      ctx.moveTo(-8, -5);
      ctx.lineTo(2, -7);
      ctx.lineTo(8, -2);
      ctx.lineTo(5, 6);
      ctx.lineTo(-3, 4);
      ctx.lineTo(-7, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#bf360c"; // rust
      ctx.fillRect(-4, -2, 4, 3);
      ctx.fillStyle = "#37474f"; // a rivet hole
      ctx.fillRect(3, 0, 2, 2);
      ctx.restore();
    } else if (e.look === "saw") {
      // a loose saw blade spinning across the arena (The Clear-Cutter)
      var sr = e.w / 2;
      ctx.save();
      ctx.translate(x + sr, y + e.h / 2);
      ctx.rotate(time * 30 * (e.vx < 0 ? -1 : 1));
      ctx.fillStyle = "#cfd8dc";
      ctx.beginPath();
      for (var st = 0; st < 20; st++) {
        var sa = (st / 20) * Math.PI * 2;
        var srr = st % 2 ? sr - 4 : sr;
        ctx.lineTo(Math.cos(sa) * srr, Math.sin(sa) * srr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#78909c";
      ctx.beginPath();
      ctx.arc(0, 0, sr - 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#37474f";
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (e.look === "missile") {
      ctx.fillStyle = "#90a4ae";
      ctx.fillRect(x + 6, y, e.w - 6, e.h);
      ctx.fillStyle = "#e53935";
      ctx.beginPath();
      ctx.moveTo(x, y + e.h / 2);
      ctx.lineTo(x + 8, y);
      ctx.lineTo(x + 8, y + e.h);
      ctx.fill();
      ctx.fillStyle = Math.floor(time * 20) % 2 ? "#ffab00" : "#ff6d00";
      ctx.fillRect(x + e.w, y + 2, 8, e.h - 4);
    } else if (e.look === "spike") {
      // a rail spike flying point-first along its path
      ctx.save();
      ctx.translate(x + e.w / 2, y + e.h / 2);
      ctx.rotate(Math.atan2(e.vy, e.vx));
      ctx.fillStyle = "#b0bec5";
      ctx.fillRect(-9, -1.5, 14, 3);
      ctx.beginPath();
      ctx.moveTo(5, -2.5);
      ctx.lineTo(10, 0);
      ctx.lineTo(5, 2.5);
      ctx.fill();
      ctx.fillStyle = "#78909c";
      ctx.fillRect(-10, -3.5, 3, 7); // the head
      ctx.restore();
    } else if (e.look === "hammer") {
      drawHammerShape(ctx, x + e.w / 2, y + e.h / 2, e.spin * (e.vx < 0 ? -1 : 1), 1);
    } else if (e.look === "gpu") {
      // a graphics card: green board, a black cooler with two fans, gold contacts
      ctx.save();
      ctx.translate(x + e.w / 2, y + e.h / 2);
      ctx.rotate(e.spin);
      ctx.fillStyle = "#2e7d32";
      ctx.fillRect(-e.w / 2, -e.h / 2, e.w, e.h);
      ctx.fillStyle = "#212121";
      ctx.fillRect(-e.w / 2 + 2, -e.h / 2 + 1, e.w - 4, e.h - 5);
      ctx.fillStyle = "#757575";
      ctx.beginPath();
      ctx.arc(-4, -1, 3, 0, Math.PI * 2);
      ctx.arc(5, -1, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffd54f";
      ctx.fillRect(-e.w / 2 + 3, e.h / 2 - 3, e.w - 6, 2);
      ctx.restore();
    } else if (e.look === "wave") {
      ctx.fillStyle = "rgba(255, 213, 79, 0.85)";
      ctx.beginPath();
      ctx.moveTo(x, y + e.h);
      ctx.quadraticCurveTo(x + e.w / 2, y - 6, x + e.w, y + e.h);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
      ctx.fillRect(x + 3, y + e.h - 3, e.w - 6, 3);
    } else if (e.look === "orb") {
      ctx.fillStyle = "rgba(0, 229, 255, 0.35)";
      ctx.beginPath();
      ctx.arc(x + e.w / 2, y + e.h / 2, e.w / 2 + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e0f7fa";
      ctx.beginPath();
      ctx.arc(x + e.w / 2, y + e.h / 2, e.w / 2 - 1, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.look === "rivet") {
      ctx.fillStyle = "#ff6d00";
      ctx.beginPath();
      ctx.arc(x + e.w / 2, y + e.h / 2, e.w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffeb3b";
      ctx.fillRect(x + e.w / 2 - 2, y + e.h / 2 - 2, 4, 4);
    } else {
      ctx.fillStyle = "#ff1744";
      ctx.fillRect(x, y, e.w, e.h);
      ctx.fillStyle = Math.floor(time * 20) % 2 ? "#ffeb3b" : "#ffffff";
      ctx.fillRect(x + 3, y + 3, e.w - 6, e.h - 6);
    }
  }

  // A cable tentacle from a wall: a dotted warning line first, then the strike.
  function drawTentacle(ctx, e, view, time) {
    var y = e.y - view.y;
    if (e.state === "warn") {
      ctx.strokeStyle = Math.floor(time * 10) % 2 ? "rgba(255, 23, 68, 0.9)" : "rgba(255, 23, 68, 0.4)";
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(e.side === "left" ? e.wallX - view.x : e.wallX - view.x, y + e.h / 2);
      ctx.lineTo(e.side === "left" ? e.wallX + e.length - view.x : e.wallX - e.length - view.x, y + e.h / 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 1;
      return;
    }
    var x = e.x - view.x;
    ctx.fillStyle = "#455a64";
    ctx.fillRect(x, y + 4, e.w, e.h - 8);
    ctx.fillStyle = "#78909c";
    for (var i = 0; i < e.w; i += 14) ctx.fillRect(x + i, y + 2, 6, e.h - 4);
    ctx.fillStyle = "#00e5ff";
    var tip = e.side === "left" ? x + e.w - 8 : x;
    ctx.fillRect(tip, y, 8, e.h);
  }

  // An AI freight train heading left: a locomotive with a big headlight, then boxcars.
  function drawOncomingTrain(ctx, x, y, w, h, cars, time) {
    var carW = w / cars;
    for (var c = 0; c < cars; c++) {
      var cx = x + c * carW;
      ctx.fillStyle = c === 0 ? "#37474f" : "#5b4a3f";
      ctx.fillRect(cx + 4, y + (c === 0 ? 0 : 10), carW - 8, h - 22);
      ctx.fillStyle = "#212121";
      ctx.fillRect(cx + 4, y + h - 14, carW - 8, 4);
      for (var wh = 0; wh < 3; wh++) {
        ctx.beginPath();
        ctx.arc(cx + 20 + wh * ((carW - 40) / 2), y + h - 7, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // the locomotive's cab, cowcatcher and headlight
    ctx.fillStyle = "#263238";
    ctx.fillRect(x + carW - 50, y - 14, 40, 16);
    ctx.fillStyle = "#ff1744";
    ctx.fillRect(x + carW - 44, y - 10, 12, 6);
    ctx.fillStyle = "#90a4ae";
    ctx.beginPath();
    ctx.moveTo(x - 10, y + h - 10);
    ctx.lineTo(x + 6, y + h - 30);
    ctx.lineTo(x + 6, y + h - 10);
    ctx.fill();
    ctx.fillStyle = Math.floor(time * 6) % 2 ? "#fffde7" : "#ffee58";
    ctx.beginPath();
    ctx.arc(x + 10, y + 18, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSwitch(ctx, x, y, w, h, on) {
    ctx.fillStyle = "#37474f";
    ctx.fillRect(x - 2, y + h - 4, w + 4, 4);
    ctx.fillStyle = on ? "#76ff03" : "#ff1744";
    ctx.fillRect(x + 2, on ? y + h - 7 : y, w - 4, on ? 3 : h - 4);
  }

  // GPU thrower: a boxy server-rack robot holding a graphics card over its head.
  function drawGpuThrower(ctx, x, y, w, h, facing, time, throwing, squashed) {
    if (squashed) {
      ctx.fillStyle = "#455a64";
      ctx.fillRect(x - 2, y + h - 8, w + 4, 8);
      return;
    }
    ctx.fillStyle = "#263238";
    ctx.fillRect(x + 2, y + 8, w - 4, h - 8);
    for (var i = 0; i < 3; i++) {
      ctx.fillStyle = Math.sin(time * 6 + i) > 0 ? "#76ff03" : "#1b5e20";
      ctx.fillRect(x + 6, y + 12 + i * 5, 3, 2);
      ctx.fillStyle = "#546e7a";
      ctx.fillRect(x + 11, y + 12 + i * 5, w - 17, 2);
    }
    ctx.fillStyle = "#ff1744";
    ctx.fillRect(facing < 0 ? x + 4 : x + w - 10, y + 9, 6, 3);
    // arms up holding a GPU (unless it just threw it)
    ctx.fillStyle = "#78909c";
    ctx.fillRect(x + 3, y + (throwing ? 4 : 0), 3, 9);
    ctx.fillRect(x + w - 6, y + (throwing ? 4 : 0), 3, 9);
    if (!throwing) {
      ctx.fillStyle = "#2e7d32";
      ctx.fillRect(x + 1, y - 6, w - 2, 7);
      ctx.fillStyle = "#212121";
      ctx.fillRect(x + 3, y - 5, w - 6, 4);
    }
  }

  // Stomper: a squat, heavy robot with huge feet. It squashes down when it lands.
  function drawStomper(ctx, x, y, w, h, time, squat, squashed) {
    if (squashed) {
      ctx.fillStyle = "#5d4037";
      ctx.fillRect(x - 2, y + h - 9, w + 4, 9);
      return;
    }
    var s = squat > 0 ? 6 : 0;
    ctx.fillStyle = "#3e2723";
    ctx.fillRect(x - 3, y + h - 8, 14, 8);
    ctx.fillRect(x + w - 11, y + h - 8, 14, 8);
    ctx.fillStyle = "#8d6e63";
    ctx.fillRect(x + 2, y + 4 + s, w - 4, h - 12 - s);
    ctx.fillStyle = "#4e342e";
    ctx.fillRect(x + 2, y + 4 + s, w - 4, 5);
    ctx.fillStyle = "#ffab00";
    ctx.fillRect(x + 8, y + 12 + s, w - 16, 5);
    ctx.fillStyle = "#212121";
    ctx.fillRect(x + 10, y + 13 + s, 4, 3);
    ctx.fillRect(x + w - 14, y + 13 + s, 4, 3);
  }

  // The boss plus the extra bits of its fight (the CEO's shield, the Cutter's flame...).
  function drawBossEntity(ctx, e, view, time) {
    var x = e.x - view.x,
      y = e.y - view.y;
    var flash = e.hurtTimer > 0 || (e.look === "cutter" && e.state !== "empty" && e.state !== "broken" && Math.floor(time * 4) % 4 === 0 && false);
    var st = e.state;
    // About to fire: a pulsing halo around the boss.
    if (e.glow > 0 && e.state !== "broken") {
      var gr = Math.max(e.w, e.h) * (0.6 + 0.35 * e.glow);
      var halo = ctx.createRadialGradient(x + e.w / 2, y + e.h / 2, 4, x + e.w / 2, y + e.h / 2, gr);
      halo.addColorStop(0, "rgba(255, 235, 59, " + (0.25 + 0.6 * e.glow) + ")");
      halo.addColorStop(1, "rgba(255, 120, 0, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(x + e.w / 2 - gr, y + e.h / 2 - gr, gr * 2, gr * 2);
    }
    if (e.look === "brain") return drawBrainEntity(ctx, e, view, time, x, y);
    if (e.look === "satain") return drawSatAInEntity(ctx, e, view, time, x, y);
    if (e.look === "cutter" && e.flame > 0) st = "windup";
    if (e.look === "king" && e.phase === 1 && st !== "broken") st = "idle";
    if (e.look === "cutter" && e.state === "empty") st = "dizzy";
    drillWear = e.look === "drill" && e.wear ? e.wear() : 0;
    drawBoss(ctx, x, y, e.w, e.h, e.facing, e.look, st, flash, time);
    if (e.look === "drill" && st !== "broken") drawDrillWear(ctx, x, y, e.w, e.h, drillWear, time);
    if (e.look === "drill" && e.droneWarnX != null && Math.floor(time * 8) % 2) {
      // a drill drone is about to fly in here
      var dx = e.droneWarnX - view.x,
        dy = Math.max(26, Math.min((view.h || 540) - 26, e.droneWarnY - view.y)); // kept on screen
      ctx.fillStyle = "#ff1744";
      ctx.font = "bold 28px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", dx, dy);
      ctx.strokeStyle = "#ff1744";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(dx, dy, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    if (e.look === "ceo" && e.minionWarnX !== null && e.minionWarnX !== undefined && Math.floor(time * 8) % 2) {
      // a sweeper bot is about to come out here
      ctx.fillStyle = "#ff1744";
      ctx.font = "bold 26px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText("!", e.minionWarnX - view.x, e.minionWarnY - view.y - 4);
    }
    if (e.look === "king" && e.minionWarnX != null && Math.floor(time * 8) % 2) {
      // a minion is about to drop in here: a "!" with an arrow pointing down
      var mx = e.minionWarnX - view.x,
        my = 2.5 * Jumper.config.TILE_SIZE - view.y;
      ctx.fillStyle = "#ff1744";
      ctx.font = "bold 26px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText("!", mx, my);
      ctx.beginPath();
      ctx.moveTo(mx - 9, my + 4);
      ctx.lineTo(mx + 9, my + 4);
      ctx.lineTo(mx, my + 15);
      ctx.closePath();
      ctx.fill();
    }
    if (e.look === "king" && e.windup && Math.floor(time * 8) % 2) {
      // about to fire a missile out of his body: a blinking "!" where it will come out
      ctx.fillStyle = "#ff1744";
      ctx.font = "bold 22px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", e.facing > 0 ? x + e.w + 12 : x - 12, y + e.h / 2);
    }
    if (e.look === "ceo" && e.state === "shield") {
      // His bubble shield. The ring around it runs down like a clock, and the bubble flickers
      // in its last half second, so you can see exactly when he can be stomped again.
      var b = e.shieldBox();
      var bcx = b.x - view.x + b.w / 2,
        bcy = b.y - view.y + b.h / 2;
      var left = Math.max(0, e.timer / Jumper.world.BOSS_NUMBERS.ceo.shieldTime);
      var fading = e.timer < 0.5 && Math.floor(time * 16) % 2;
      if (!fading) {
        ctx.fillStyle = "rgba(0, 176, 255, 0.22)";
        ctx.beginPath();
        ctx.ellipse(bcx, bcy, b.w / 2, b.h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(128, 216, 255, " + (0.6 + 0.3 * Math.sin(time * 12)) + ")";
        ctx.lineWidth = 3;
        ctx.stroke();
        // a shine on the bubble
        ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
        ctx.beginPath();
        ctx.ellipse(bcx, bcy, b.w / 2 - 7, b.h / 2 - 7, 0, Math.PI * 1.1, Math.PI * 1.45);
        ctx.stroke();
      }
      // the countdown ring
      ctx.strokeStyle = "#00e5ff";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(bcx, bcy, b.w / 2 + 6, b.h / 2 + 6, 0, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    if (e.look === "cutter") {
      if (e.flame < 0) {
        var fb = e.flameBox();
        drawFlame(ctx, { x: fb.x - view.x, y: fb.y - view.y, w: fb.w, h: fb.h }, e.facing > 0 ? "right" : "left", 1, time);
      } else if (e.flame > 0) {
        ctx.fillStyle = "rgba(120,120,120,0.6)";
        ctx.beginPath();
        ctx.arc(e.facing > 0 ? x + e.w + 6 : x - 6, y + e.h - 28, 6 + Math.sin(time * 20) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (e.state === "empty") {
        ctx.fillStyle = "rgba(90,90,90,0.5)";
        ctx.beginPath();
        ctx.arc(x + e.w / 2, y - 6 - ((time * 20) % 16), 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (e.look === "network") {
      // cables up into the ceiling of the tower
      ctx.strokeStyle = "#546e7a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 20, y);
      ctx.lineTo(x + 20 + Math.sin(time) * 10, y - 400);
      ctx.moveTo(x + e.w - 20, y);
      ctx.lineTo(x + e.w - 20 + Math.cos(time) * 10, y - 400);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
  }

  // Draw a moving obstacle during play. view = camera.
  // World 3's robots are dressed as lumberjacks.
  // The Brain's extras: its glass tube (phase 1), and the wall of fire chasing you (phase 3).
  function drawBrainEntity(ctx, e, view, time, x, y) {
    if (e.state === "broken" || e.phase === 3) {
      // melting down: a burning heap that flickers
      if (Math.floor(time * 12) % 3) drawBoss(ctx, x, y, e.w, e.h, 1, "brain", "idle", false, time);
      ctx.fillStyle = "rgba(255, 110, 0, " + (0.35 + 0.25 * Math.sin(time * 25)) + ")";
      ctx.beginPath();
      ctx.arc(x + e.w / 2, y + e.h / 2, 60 + Math.sin(time * 9) * 10, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawBoss(ctx, x, y, e.w, e.h, e.facing > 0 ? 1 : -1, "brain", "idle", e.hurtTimer > 0 && e.phase === 2, time);
    }
    if (e.phase === 1) {
      // the tube: glass with steel caps, and a cable up to the ceiling
      ctx.fillStyle = "rgba(120, 255, 240, 0.13)";
      ctx.fillRect(x - 14, y - 22, e.w + 28, e.h + 44);
      ctx.strokeStyle = "rgba(190, 255, 250, 0.7)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 14, y - 22, e.w + 28, e.h + 44);
      ctx.fillStyle = "#263238";
      ctx.fillRect(x - 20, y - 34, e.w + 40, 14);
      ctx.fillRect(x - 20, y + e.h + 20, e.w + 40, 14);
      ctx.fillRect(x + e.w / 2 - 5, y - 34 - 400, 10, 400);
      // cracks appear as the switches go on
      var on = e.switchesOn();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (var c = 0; c < on; c++) {
        var sx = x - 10 + c * 26;
        ctx.moveTo(sx, y - 20 + c * 12);
        ctx.lineTo(sx + 14, y + 4 + c * 10);
        ctx.lineTo(sx + 4, y + 22 + c * 8);
        ctx.lineTo(sx + 20, y + 44 + c * 4);
      }
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    if (e.phase === 3 && e.blastX !== null && e.state !== "broken") {
      // the wall of fire: everything to the left of blastX is gone
      var bx = e.blastX - view.x;
      if (bx > 0) {
        ctx.fillStyle = "#fff3e0";
        ctx.fillRect(0, 0, bx - 50, view.h);
        var edge = ctx.createLinearGradient(bx - 50, 0, bx + 30, 0);
        edge.addColorStop(0, "#fff3e0");
        edge.addColorStop(0.5, "#ff9100");
        edge.addColorStop(1, "rgba(255, 61, 0, 0)");
        ctx.fillStyle = edge;
        ctx.fillRect(bx - 50, 0, 80, view.h);
        ctx.fillStyle = "#ff6d00";
        for (var f = 0; f < 14; f++) {
          var fy = (f / 14) * view.h;
          ctx.beginPath();
          ctx.moveTo(bx - 10, fy);
          ctx.lineTo(bx + 16 + Math.sin(time * 14 + f * 1.7) * 14, fy + view.h / 28);
          ctx.lineTo(bx - 10, fy + view.h / 14);
          ctx.fill();
        }
      }
    }
  }

  // SatAIn's extras: his fire breath, the laser cannon on the floor and its beam.
  function drawSatAInEntity(ctx, e, view, time, x, y) {
    // the cannon: a dish on the arena floor that fills with light as you collect Humanity
    var cx = e.cannonX - view.x,
      cy = e.floorY - view.y;
    var need = Jumper.world.FINAL_NUMBERS.satain.need;
    var fill = (e.charge % (need / 3)) / (need / 3);
    ctx.fillStyle = "#455a64";
    ctx.fillRect(cx - 22, cy - 10, 44, 10);
    ctx.fillRect(cx - 6, cy - 30, 12, 22);
    ctx.fillStyle = "#263238";
    ctx.fillRect(cx - 8, cy - 26, 16, 14);
    ctx.fillStyle = "#fff59d";
    ctx.fillRect(cx - 6, cy - 14 - 10 * fill, 12, 10 * fill + 1);
    if (e.laser > 0 && e.state !== "broken") {
      ctx.strokeStyle = "rgba(255, 245, 157, 0.9)";
      ctx.lineWidth = 10 + Math.sin(time * 40) * 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 30);
      ctx.lineTo(x + e.w / 2, y + e.h / 2);
      ctx.stroke();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    var hit = e.laser > 0 && Math.floor(time * 16) % 2 === 0;
    if (e.state === "broken") {
      ctx.save();
      ctx.translate(x + e.w / 2, y + e.h / 2);
      ctx.rotate(time * 5);
      ctx.translate(-(x + e.w / 2), -(y + e.h / 2));
      drawBoss(ctx, x, y, e.w, e.h, e.facing, "satain", "idle", false, time);
      ctx.restore();
      return;
    }
    if (!hit) drawBoss(ctx, x, y, e.w, e.h, e.facing > 0 ? 1 : -1, "satain", "idle", false, time);
    if (e.fire < 0) {
      var fb = e.flameBox();
      drawFlame(ctx, { x: fb.x - view.x, y: fb.y - view.y, w: fb.w, h: fb.h }, e.facing > 0 ? "right" : "left", 1, time);
    } else if (e.fire > 0) {
      // drawing breath: a thin line shows where the fire will go
      var wb = e.flameBox();
      ctx.fillStyle = "rgba(255, 145, 0, " + (0.25 + 0.2 * Math.sin(time * 30)) + ")";
      ctx.fillRect(wb.x - view.x, wb.y - view.y + wb.h / 2 - 2, wb.w, 4);
    }
  }

  function lumberjacks(world) {
    return !!(world && world.level && /^jungle/.test(world.level.theme));
  }

  // World 1's robots are dressed as a rail gang.
  function railGang(world) {
    return !!(world && world.level && /^desert/.test(world.level.theme));
  }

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
      (lumberjacks(world) ? drawLumberBot : railGang(world) ? drawRailBot : drawEnemyBody)(ctx, e.x - vx, e.y - vy, e.w, e.h, e.vx < 0 ? -1 : 1, e.state === "squashed", time);
    } else if (e.type === "servitor") {
      if (e.state === "gone") return;
      (lumberjacks(world) ? drawLumberServitor : railGang(world) ? drawRailServitor : drawServitor)(ctx, e.x - vx, e.y - vy, e.w, e.h, e.vx < 0 ? -1 : 1, e.state, time);
    } else if (e.type === "boss") {
      drawBossEntity(ctx, e, view, time);
    } else if (e.type === "shot") {
      if (e.state === "alive") drawShot(ctx, e, view, time);
    } else if (e.type === "drone") {
      if (e.state !== "gone") drawDrone(ctx, e.x - vx, e.y - vy, e.w, e.drill ? 16 : e.h, time, e.state === "popped");
      if (e.drill && e.state === "alive") drawDrillBit(ctx, e.x - vx + e.w / 2, e.y - vy + 14, e.h - 14, time);
      if (e.state === "alive" && e.mode === "warn") {
        // about to dive: a red crosshair where it will dive, joined to it by a dashed line
        var tx = e.diveX - vx,
          ty = e.diveY - vy;
        ctx.strokeStyle = "rgba(255, 23, 68, 0.6)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(e.x - vx + e.w / 2, e.y - vy + e.h / 2);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = "#ff1744";
        ctx.beginPath();
        ctx.arc(tx, ty, 9, 0, Math.PI * 2);
        ctx.moveTo(tx - 14, ty);
        ctx.lineTo(tx + 14, ty);
        ctx.moveTo(tx, ty - 14);
        ctx.lineTo(tx, ty + 14);
        ctx.stroke();
        if (Math.floor(time * 16) % 2) {
          // and it flashes
          ctx.strokeRect(e.x - vx - 3, e.y - vy - 3, e.w + 6, e.h + 6);
        }
        ctx.lineWidth = 1;
      }
    } else if (e.type === "tentacle") {
      if (e.state !== "gone") drawTentacle(ctx, e, view, time);
    } else if (e.type === "train") {
      if (e.state === "warning" && Math.floor(time * 8) % 2) {
        // the horn: a flashing warning at the right edge of the screen, at the train's height
        ctx.fillStyle = "#ffd600";
        ctx.font = "bold 30px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("! TRAIN !", view.w - 80, e.y - vy + e.h / 2);
      }
    } else if (e.type === "oncoming") {
      drawOncomingTrain(ctx, e.x - vx, e.y - vy, e.w, e.h, e.cars, time);
    } else if (e.type === "racepickup") {
      // The Machine's race: rail spikes (1 point) and rail ties (5 points). A "+N" floats up when taken.
      var pcx = e.x + e.w / 2 - vx,
        pcy = e.y + e.h / 2 - vy;
      if (e.state === "alive") {
        if (e.kind === "tie") drawRailTie(ctx, pcx, pcy + Math.sin(time * 4 + e.x * 0.05) * 2, 1, time);
        else drawObject(ctx, "coin", pcx - s / 2, pcy - s / 2, s, time);
      } else if (e.state === "taken") {
        ctx.fillStyle = "rgba(255, 235, 59, " + Math.min(1, e.timer * 3) + ")";
        ctx.font = "bold 18px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("+" + e.points, pcx, pcy - 20 + e.timer * 30);
      }
    } else if (e.type === "switch") {
      drawSwitch(ctx, e.x - vx, e.y - vy, e.w, e.h, e.state === "on");
    } else if (e.type === "gputhrower") {
      if (e.state !== "gone") drawGpuThrower(ctx, e.x - vx, e.y - vy, e.w, e.h, e.facing, time, e.throwAnim > 0, e.state === "squashed");
    } else if (e.type === "spikethrower") {
      if (e.state !== "gone") drawSpikeThrower(ctx, e.x - vx, e.y - vy, e.w, e.h, e.facing, time, e.throwAnim > 0, e.state === "squashed");
    } else if (e.type === "hammerthrower") {
      if (e.state !== "gone") drawHammerThrower(ctx, e.x - vx, e.y - vy, e.w, e.h, e.facing, time, e.throwAnim > 0, e.state === "squashed");
    } else if (e.type === "stomper") {
      if (e.state !== "gone") drawStomper(ctx, e.x - vx, e.y - vy, e.w, e.h, time, e.squat, e.state === "squashed");
    } else if (e.type === "fallingtree") {
      drawFallingTree(ctx, e.pivotX - vx, e.baseY - vy, e.length, e.angle, e.dirX, e.state, time);
    } else if (e.type === "spikedrone") {
      if (e.state === "warn") {
        // a blinking "!" at the edge of the screen, at the height it will fly in at
        if (Math.floor(time * 8) % 2) {
          var wy = e.y - vy + e.h / 2;
          var wx = e.dir < 0 ? view.w - 26 : 26;
          ctx.fillStyle = "rgba(20, 10, 20, 0.75)"; // a dark backing so it stands out from pickups
          ctx.beginPath();
          ctx.arc(wx, wy, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#ff1744";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.lineWidth = 1;
          ctx.fillStyle = "#ff1744";
          ctx.font = "bold 28px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("!", wx, wy);
          ctx.beginPath(); // an arrow pointing the way it will fly
          ctx.moveTo(wx + e.dir * 26, wy);
          ctx.lineTo(wx + e.dir * 14, wy - 8);
          ctx.lineTo(wx + e.dir * 14, wy + 8);
          ctx.closePath();
          ctx.fill();
        }
      } else if (e.state === "fly" || e.state === "falling") {
        drawSpikeDrone(ctx, e.x - vx, e.y - vy, e.w, e.h, e.dir, time, e.state === "falling");
      }
    } else if (e.type === "buzzbit") {
      if (e.state !== "gone") drawBuzzBit(ctx, e.x - vx, e.y - vy, e.w, e.h, time, e.state === "falling");
    } else if (e.type === "gear") {
      drawGear(ctx, e.x - vx + e.w / 2, e.y - vy + e.h / 2, Jumper.world.GEAR.radius + 2, e.angle);
    } else if (e.type === "lavafish") {
      if (e.state === "warn") {
        // bubbles on the surface: it's about to jump
        ctx.fillStyle = "#ffeb3b";
        for (var bb = 0; bb < 3; bb++) {
          var rise = (time * 60 + bb * 9) % 14;
          ctx.beginPath();
          ctx.arc(e.x - vx + 3 + bb * 8, e.homeY - vy - 4 - rise, 3 - rise / 7, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (e.state === "jump") {
        drawLavaFish(ctx, e.x - vx, e.y - vy, e.w, e.h, e.vy < 0 ? -1 : 1, time);
      }
    } else if (e.type === "hopper") {
      if (e.state !== "gone") drawHopper(ctx, e.x - vx, e.y - vy, e.w, e.h, e.facing, time, e.onGround, e.state === "squashed");
    } else if (e.type === "rambot") {
      if (e.state !== "gone") drawRamBot(ctx, e.x - vx, e.y - vy, e.w, e.h, e.facing, time, e.mode, e.state === "squashed");
    } else if (e.type === "turret") {
      drawTurret(ctx, e.x - vx, e.y - vy, e.w, e.dir, e.glow);
    } else if (e.type === "humanity") {
      if (e.state === "alive") drawHumanity(ctx, e.x - vx + e.w / 2, e.y - vy + e.h / 2, time);
    }
    // In Heaven the robots are devils: horns on everything that walks, hops or flies.
    if (devils(world) && e.state !== "gone" && e.state !== "squashed" && e.state !== "popped" && /^(enemy|servitor|hopper|rambot|drone|stomper)$/.test(e.type)) {
      drawHorns(ctx, e.x - vx, e.y - vy, e.w);
    }
  }

  function devils(world) {
    return !!(world && world.level && /^heaven/.test(world.level.theme));
  }

  // Two little red horns and a pair of glowing eyes on top of a box w wide at (x, y).
  function drawHorns(ctx, x, y, w) {
    ctx.fillStyle = "#b71c1c";
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 3);
    ctx.lineTo(x + 3, y - 8);
    ctx.lineTo(x + 9, y + 2);
    ctx.moveTo(x + w - 2, y + 3);
    ctx.lineTo(x + w - 3, y - 8);
    ctx.lineTo(x + w - 9, y + 2);
    ctx.fill();
    ctx.fillStyle = "rgba(183, 28, 28, 0.35)"; // a red cast over the robot
    ctx.fillRect(x, y, w, 10);
  }

  // Lava fish: a teardrop of molten metal with a dark eye. up = -1 while rising, 1 while falling.
  function drawLavaFish(ctx, x, y, w, h, up, time) {
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    if (up > 0) ctx.scale(1, -1); // nose down on the way back
    ctx.fillStyle = "#ff6d00";
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    ctx.quadraticCurveTo(w / 2 + 2, 0, w / 4, h / 2 - 4);
    ctx.lineTo(w / 2, h / 2 + 2); // tail
    ctx.lineTo(0, h / 2 - 6);
    ctx.lineTo(-w / 2, h / 2 + 2);
    ctx.lineTo(-w / 4, h / 2 - 4);
    ctx.quadraticCurveTo(-w / 2 - 2, 0, 0, -h / 2);
    ctx.fill();
    ctx.fillStyle = "#ffeb3b";
    ctx.beginPath();
    ctx.ellipse(0, -1, w / 4, h / 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3e1500";
    ctx.fillRect(-5, -7, 3, 3);
    ctx.fillRect(2, -7, 3, 3);
    ctx.restore();
  }

  // Hopper: a round robot on a spring that squashes on the ground and stretches in the air.
  function drawHopper(ctx, x, y, w, h, facing, time, onGround, squashed) {
    if (squashed) {
      ctx.fillStyle = "#607d8b";
      ctx.fillRect(x, y + h - 6, w, 6);
      return;
    }
    var spring = onGround ? 6 : 12;
    ctx.strokeStyle = "#cfd8dc";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (var i = 0; i <= 4; i++) ctx.lineTo(x + w / 2 + (i % 2 ? 5 : -5), y + h - (i * spring) / 4);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = "#37474f";
    ctx.fillRect(x + w / 2 - 7, y + h - 3, 14, 3); // foot
    var top = y + h - spring - 16;
    ctx.fillStyle = "#7cb342";
    ctx.beginPath();
    ctx.arc(x + w / 2, top + 8, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#263238";
    ctx.fillRect(x + w / 2 - 7 + facing * 2, top + 4, 14, 5); // visor
    ctx.fillStyle = "#ffeb3b";
    ctx.fillRect(x + w / 2 - 1 + facing * 5, top + 5, 3, 3);
  }

  // Ram bot: a low, heavy robot with a ram plate on the front. It flashes red before it charges.
  function drawRamBot(ctx, x, y, w, h, facing, time, mode, squashed) {
    if (squashed) {
      ctx.fillStyle = "#6d4c41";
      ctx.fillRect(x, y + h - 6, w, 6);
      return;
    }
    if (mode === "warn") x += Math.sin(time * 70) * 1.5;
    ctx.fillStyle = "#263238";
    ctx.fillRect(x + 2, y + h - 6, w - 4, 6); // treads
    ctx.fillStyle = mode === "warn" && Math.floor(time * 14) % 2 ? "#ff1744" : mode === "rest" ? "#8d6e63" : "#bf5b2c";
    ctx.fillRect(x + 3, y + 5, w - 6, h - 11);
    ctx.fillStyle = "#eceff1"; // the ram plate, with two horns
    var fx = facing > 0 ? x + w - 6 : x;
    ctx.fillRect(fx, y + 2, 6, h - 8);
    ctx.fillRect(facing > 0 ? x + w : x - 5, y + 3, 5, 3);
    ctx.fillRect(facing > 0 ? x + w : x - 5, y + h - 12, 5, 3);
    ctx.fillStyle = mode === "charge" ? "#ff1744" : "#ffeb3b";
    ctx.fillRect(x + w / 2 - 2 + facing * 5, y + 8, 5, 4); // eye
    if (mode === "charge") {
      ctx.fillStyle = "rgba(255,255,255,0.5)"; // speed lines
      for (var l = 0; l < 3; l++) ctx.fillRect(facing > 0 ? x - 14 - l * 4 : x + w + 4 + l * 4, y + 6 + l * 6, 10, 2);
    }
  }

  // Turret: a steel block with a barrel. glow (0 to 1) lights the barrel up before it fires.
  function drawTurret(ctx, x, y, s, dir, glow) {
    ctx.fillStyle = STYLE.metalDark;
    ctx.fillRect(x, y, s, s);
    ctx.fillStyle = "#455a64";
    ctx.fillRect(x + 4, y + 4, s - 8, s - 8);
    var v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir] || [-1, 0];
    var cx = x + s / 2,
      cy = y + s / 2;
    ctx.fillStyle = "#263238";
    ctx.fillRect(cx + v[0] * s * 0.3 - 5, cy + v[1] * s * 0.3 - 5, 10, 10); // barrel
    ctx.fillStyle = glow > 0 ? "rgba(255, " + Math.round(200 - 150 * glow) + ", 60, 1)" : "#b71c1c";
    ctx.beginPath();
    ctx.arc(cx, cy, 5 + 3 * (glow || 0), 0, Math.PI * 2);
    ctx.fill();
    if (glow > 0) {
      ctx.fillStyle = "rgba(255, 120, 40, " + 0.35 * glow + ")";
      ctx.beginPath();
      ctx.arc(cx + v[0] * s * 0.5, cy + v[1] * s * 0.5, 6 + 10 * glow, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // "Humanity": a warm light with a small figure inside it, arms raised.
  function drawHumanity(ctx, cx, cy, time) {
    var pulse = 0.5 + 0.5 * Math.sin(time * 5);
    cy += Math.sin(time * 3) * 3;
    var halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, 30);
    halo.addColorStop(0, "rgba(255, 245, 157, 0.95)");
    halo.addColorStop(1, "rgba(255, 245, 157, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(cx - 30, cy - 30, 60, 60);
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(cx, cy, 10 + pulse * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ef6c00";
    ctx.beginPath();
    ctx.arc(cx, cy - 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 1.5, cy - 1, 3, 7);
    ctx.fillRect(cx - 6, cy - 3, 12, 2);
  }

  // Falling tree: a tall jungle tree with a logger's cut near the bottom. It shakes and shouts
  // "TIMBER!" before it topples; lying down it's a log with a pale cut end.
  function drawFallingTree(ctx, px, by, length, angle, dirX, state, time) {
    var shake = state === "creaking" ? Math.sin(time * 60) * 0.03 : 0;
    ctx.save();
    // lift it as it falls so the lying log sits on the ground instead of half in it
    ctx.translate(px, by - 11 * Math.sin(angle));
    ctx.rotate((angle + shake) * dirX);
    // trunk
    ctx.fillStyle = "#6d4c35";
    ctx.fillRect(-9, -length, 18, length);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    for (var r = 0; r < length; r += 22) ctx.fillRect(-9, -r - 12, 18, 2); // bark rings
    // the logger's notch on the side it falls toward
    ctx.fillStyle = "#e0c08a";
    ctx.beginPath();
    ctx.moveTo(dirX * 9, -6);
    ctx.lineTo(dirX * 1, -11);
    ctx.lineTo(dirX * 9, -16);
    ctx.fill();
    // leafy top
    var green = ["#2e7d32", "#388e3c", "#43a047"];
    // (the leaves sit a little to the side away from the fall, so the fallen tree's leaves end up on top)
    var leaves = [[0, 0], [-8, -14], [8, -10], [-14, 6], [10, 8], [0, -24]];
    for (var c = 0; c < leaves.length; c++) {
      ctx.fillStyle = green[c % 3];
      ctx.beginPath();
      ctx.arc(-dirX * (8 + leaves[c][0] * 0.6) + leaves[c][0] * 0.4, -length + leaves[c][1], 17, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    if (state === "creaking") {
      ctx.fillStyle = "#fff59d";
      ctx.strokeStyle = "#3e2723";
      ctx.lineWidth = 3;
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeText("TIMBER!", px, by - length - 44);
      ctx.fillText("TIMBER!", px, by - length - 44);
      ctx.lineWidth = 1;
      // sawdust puffing out of the cut
      ctx.fillStyle = "#e0c08a";
      for (var d = 0; d < 4; d++) ctx.fillRect(px + dirX * (10 + ((time * 40 + d * 7) % 20)), by - 12 - d * 2, 3, 3);
    }
  }

  // Buzz bit: a small drone with propellers on top and a spinning saw blade hanging underneath.
  function drawBuzzBit(ctx, x, y, w, h, time, falling) {
    var cx = x + w / 2;
    // propellers
    ctx.fillStyle = "#cfd8dc";
    var spin = Math.abs(Math.sin(time * 40)) * 9 + 2;
    ctx.fillRect(x + 4 - spin / 2, y, spin, 2);
    ctx.fillRect(x + w - 4 - spin / 2, y, spin, 2);
    // body
    ctx.fillStyle = falling ? "#546e7a" : "#455a64";
    ctx.fillRect(x + 2, y + 2, w - 4, 10);
    ctx.fillStyle = falling ? "#5d0000" : "#ff1744";
    ctx.fillRect(cx - 3, y + 5, 6, 3);
    // arm down to the blade
    ctx.fillStyle = "#37474f";
    ctx.fillRect(cx - 1.5, y + 12, 3, 6);
    // the saw blade
    var r = 11,
      bcy = y + h - r;
    ctx.save();
    ctx.translate(cx, bcy);
    ctx.rotate(falling ? time * 4 : time * 25);
    ctx.fillStyle = "#b0bec5";
    ctx.beginPath();
    for (var t = 0; t < 16; t++) {
      var a = (t / 16) * Math.PI * 2;
      var rr = t % 2 ? r - 3 : r;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#607d8b";
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Lights out (World 4): everything goes dark except a circle of light around John Henry.
  // Robots' eyes and fire still glow in the dark, so you can see what's coming.
  function drawDarkness(ctx, world, player, view, time) {
    var d = world.dark;
    var px = player.x + player.w / 2 - view.x,
      py = player.y + player.h / 2 - view.y;
    var r = 150 + Math.sin(time * 3) * 4; // his lamp flickers a little
    var g = ctx.createRadialGradient(px, py, 40, px, py, r);
    g.addColorStop(0, "rgba(0, 0, 0, 0)");
    g.addColorStop(0.7, "rgba(0, 0, 8, " + 0.75 * d + ")");
    g.addColorStop(1, "rgba(0, 0, 8, " + 0.97 * d + ")");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, view.w, view.h);
    // glowing eyes and flames
    world.entities.forEach(function (e) {
      if (e.state === "gone" || e.state === "squashed") return;
      var ex = e.x - view.x,
        ey = e.y - view.y;
      if (ex < -60 || ex > view.w + 60 || ey < -60 || ey > view.h + 60) return;
      if (e.type === "enemy" || e.type === "servitor" || e.type === "gputhrower" || e.type === "spikethrower" || e.type === "hammerthrower" || e.type === "stomper" || e.type === "buzzbit" || e.type === "drone" || e.type === "spikedrone") {
        ctx.fillStyle = "rgba(255, 30, 60, " + d + ")";
        ctx.fillRect(ex + e.w / 2 - 4, ey + 8, 8, 3);
      } else if (e.type === "firebar") {
        var rr = Jumper.world.OBSTACLES.fireBar.ballRadius;
        ctx.fillStyle = "rgba(255, 140, 0, " + 0.8 * d + ")";
        e.balls().forEach(function (b) {
          ctx.beginPath();
          ctx.arc(b.x - view.x, b.y - view.y, rr, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (e.type === "flamejet" && e.phase === "on") {
        ctx.fillStyle = "rgba(255, 140, 0, " + 0.5 * d + ")";
        ctx.fillRect(ex, ey, e.w, e.h);
      }
    });
  }

  // Gear: a huge spinning cog with teeth (World 4). Kills on touch.
  function drawGear(ctx, cx, cy, r, angle) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = "#8d6e63";
    ctx.beginPath();
    var teeth = 10;
    for (var i = 0; i < teeth * 2; i++) {
      var a0 = (i / (teeth * 2)) * Math.PI * 2,
        a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2;
      var rr = i % 2 ? r * 0.8 : r;
      ctx.lineTo(Math.cos(a0) * rr, Math.sin(a0) * rr);
      ctx.lineTo(Math.cos(a1) * rr, Math.sin(a1) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#5d4037";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#a1887f";
    for (var h = 0; h < 4; h++) {
      ctx.beginPath();
      ctx.arc(Math.cos((h * Math.PI) / 2) * r * 0.33, Math.sin((h * Math.PI) / 2) * r * 0.33, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#3e2723";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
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
  // Levels with oncoming trains (2-1) get a railroad drawn along the ground the trains run on:
  // wooden ties and two steel rails on top of the ground blocks of that row.
  function drawTrackLine(ctx, level, view, scale, x0, x1) {
    var T = Jumper.config.TILE_SIZE;
    var rows = {};
    level.objects.forEach(function (o) {
      if (o.type === "train") rows[o.y + 1] = true;
    });
    Object.keys(rows).forEach(function (r) {
      var ty = +r;
      if (ty < 0 || ty >= level.height) return;
      for (var tx = x0; tx <= x1; tx++) {
        if (level.grid[ty][tx] !== "#" || (ty > 0 && level.grid[ty - 1][tx] !== ".")) continue;
        var x = (tx * T - view.x) * scale,
          y = (ty * T - view.y) * scale,
          k = scale;
        ctx.fillStyle = "#5d4037";
        ctx.fillRect(x + 2 * k, y - 2 * k, 10 * k, 5 * k);
        ctx.fillRect(x + 18 * k, y - 2 * k, 10 * k, 5 * k);
        ctx.fillStyle = "#9aa5ad";
        ctx.fillRect(x, y - 5 * k, T * k, 3 * k);
      }
    });
  }

  // The crowd in The Machine's race: rail workers and townsfolk behind John Henry's lane, cheering
  // him on. Drawn in the background (dim, behind the tiles, pickups and hazards) and scrolling a bit
  // slower than the lane. crowd: { floorY, cheer (seconds of a big cheer left), hype (0..1 how close
  // he is to winning), won }.
  function drawCrowd(ctx, view, crowd, time) {
    var floor = crowd.floorY - view.y;
    var par = 0.6; // parallax: they're further back
    var gap = 34;
    var start = Math.floor((view.x * par) / gap) - 1;
    var excite = Math.min(1, (crowd.won ? 1 : 0) + Math.min(1, crowd.cheer) + crowd.hype * 0.6);
    var skins = ["#5d4037", "#8d5524", "#c68642", "#3e2723", "#a1665e", "#e0ac69"];
    var shirts = ["#6a1b9a", "#1565c0", "#2e7d32", "#c62828", "#ef6c00", "#455a64", "#8d6e63", "#00838f"];
    ctx.save();
    ctx.globalAlpha = 0.38; // dim, so John Henry, pickups and hazards stand out in front
    for (var i = start; i * gap - view.x * par < view.w + gap; i++) {
      var hsh = Math.abs((i * 2654435761) % 1000);
      var x = i * gap - view.x * par + (hsh % 10);
      var row = hsh % 3 === 0 ? 1 : 0; // a second row, a little higher and smaller, behind
      var k = row ? 0.82 : 1;
      var bx = x + (row ? gap / 2 : 0);
      var phase = (hsh % 97) / 15;
      // everyone bobs a little; when they cheer they jump and wave
      var jump = Math.max(0, Math.sin(time * (6 + (hsh % 4)) + phase)) * (2 + 10 * excite) * k;
      var baseY = floor - (row ? 10 : 0) - jump;
      var h = (38 + (hsh % 9)) * k;
      ctx.fillStyle = shirts[hsh % shirts.length];
      ctx.fillRect(bx - 6 * k, baseY - h * 0.62, 12 * k, h * 0.38); // body
      ctx.fillStyle = "#3e2723";
      ctx.fillRect(bx - 5 * k, baseY - h * 0.25, 4 * k, h * 0.25); // legs
      ctx.fillRect(bx + 1 * k, baseY - h * 0.25, 4 * k, h * 0.25);
      var skin = skins[hsh % skins.length];
      ctx.fillStyle = skin;
      ctx.beginPath(); // head
      ctx.arc(bx, baseY - h * 0.72, 5.5 * k, 0, Math.PI * 2);
      ctx.fill();
      // arms: down at their sides when calm, waving overhead when cheering
      var up = excite > 0.25 || hsh % 5 === 0;
      ctx.strokeStyle = skin;
      ctx.lineWidth = 3 * k;
      ctx.beginPath();
      var sy = baseY - h * 0.58;
      if (up) {
        var wave = Math.sin(time * 9 + phase) * 4 * k;
        ctx.moveTo(bx - 6 * k, sy);
        ctx.lineTo(bx - 10 * k + wave, sy - 14 * k);
        ctx.moveTo(bx + 6 * k, sy);
        ctx.lineTo(bx + 10 * k - wave, sy - 14 * k);
      } else {
        ctx.moveTo(bx - 6 * k, sy);
        ctx.lineTo(bx - 8 * k, sy + 12 * k);
        ctx.moveTo(bx + 6 * k, sy);
        ctx.lineTo(bx + 8 * k, sy + 12 * k);
      }
      ctx.stroke();
      // some wear hats; in a big cheer they throw them in the air
      if (hsh % 3 !== 2) {
        var hatUp = excite > 0.7 && hsh % 2 === 0 ? Math.abs(Math.sin(time * 3 + phase)) * 26 * k : 0;
        ctx.fillStyle = hsh % 2 ? "#212121" : "#6d4c41";
        var hy = baseY - h * 0.72 - 5 * k - hatUp;
        ctx.fillRect(bx - 7 * k, hy, 14 * k, 2.5 * k);
        ctx.fillRect(bx - 4 * k, hy - 5 * k, 8 * k, 5 * k);
      }
      // and a few wave little flags
      if (hsh % 7 === 0 && up) {
        ctx.fillStyle = "#ffd600";
        ctx.fillRect(bx + 10 * k, sy - 22 * k, 8 * k, 5 * k);
      }
    }
    ctx.lineWidth = 1;
    ctx.restore();
    // a big cheer: little "HOORAY!" shouts pop up over the crowd
    if (crowd.cheer > 0.5 || crowd.won) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = "#fff59d";
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      var words = ["HOORAY!", "GO JOHN!", "YEAH!"];
      for (var w = 0; w < 3; w++) {
        var wx = ((w * 331 + Math.floor(time * 2) * 97) % (view.w - 120)) + 60;
        ctx.fillText(words[w], wx, floor - 70 - (w % 2) * 18);
      }
      ctx.restore();
    }
  }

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
    if (options.crowd && options.crowd.floorY && scale === 1) drawCrowd(ctx, view, options.crowd, options.time || 0);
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
    drawTrackLine(ctx, level, view, scale, x0, x1);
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

  // A heart for the HUD, centred at (cx, cy). full = still have it.
  function drawHeart(ctx, cx, cy, r, full) {
    ctx.fillStyle = full ? "#ff1744" : "#4e342e";
    ctx.beginPath();
    ctx.moveTo(cx, cy + r);
    ctx.bezierCurveTo(cx - r * 1.6, cy - r * 0.2, cx - r * 0.8, cy - r * 1.4, cx, cy - r * 0.5);
    ctx.bezierCurveTo(cx + r * 0.8, cy - r * 1.4, cx + r * 1.6, cy - r * 0.2, cx, cy + r);
    ctx.fill();
    if (full) {
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.fillRect(cx - r * 0.7, cy - r * 0.5, r * 0.35, r * 0.35);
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
    if (p.hurtTimer > 0 && Math.floor(p.hurtTimer * 12) % 2 === 0) return; // flashing after a hit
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

  // John Henry, the steel-driving man. Kept deliberately simple so he reads clearly at a glance:
  // a cap, a face with one human eye and one red robot eye, a shirt and overalls, one steel arm,
  // and a sledgehammer (a long handle with the head across the end, like a T) on his back.
  // Drawn in the player's 24 x 30 hitbox at (x, y); only the hammer pokes out of it.
  // Placeholder art: replace this function with a sprite later.
  //   ps.kind  "stand", "run" (with ps.phase) or "jump"
  //   ps.swing 0 to 1: the hammer swing at the end of a level (winds up, then slams down in front)
  function drawJohnHenry(ctx, x, y, facing, ps) {
    var C = STYLE.johnHenry;
    ctx.save();
    // Whole pixels only: drawing him between pixels made his edges shimmer as he ran.
    x = Math.round(x);
    y = Math.round(y);
    if (facing < 0) {
      // draw him facing right, mirrored, so the hammer flips with him
      ctx.translate(x + 24, y);
      ctx.scale(-1, 1);
    } else {
      ctx.translate(x, y);
    }

    // The body bobs by a pixel as he runs. The legs are drawn long enough to stay tucked under it.
    var bob = 0;
    var a = 0,
      b = 0;
    if (ps.kind === "run") {
      bob = Math.sin(ps.phase * 2) > 0 ? -1 : 0;
      a = Math.round(Math.sin(ps.phase) * 3);
      b = -a;
    } else if (ps.kind === "jump") {
      bob = -1;
      a = 2;
      b = -2;
    }

    // ---- Sledgehammer ----
    // Drawn pointing straight up from a pivot, then turned: resting, it is slung diagonally across
    // his back; swinging, it winds up behind him and slams down in front.
    function hammer(px, py, angle) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle);
      ctx.fillStyle = C.handle;
      ctx.fillRect(-1.5, -22, 3, 24); // handle
      ctx.fillStyle = C.hammer;
      ctx.fillRect(-8, -29, 16, 8); // head, across the end of the handle
      ctx.fillStyle = C.hammerDark;
      ctx.fillRect(-8, -29, 3, 8); // the two striking faces
      ctx.fillRect(5, -29, 3, 8);
      ctx.restore();
    }
    var swinging = ps.swing > 0;
    var swingAngle = 0;
    if (swinging) {
      // First third: wind up behind his head. Then the slam, speeding up all the way down.
      var k = ps.swing;
      if (k < 0.35) swingAngle = -0.5 - (k / 0.35) * 0.7;
      else {
        var d = (k - 0.35) / 0.65;
        swingAngle = -1.2 + d * d * (1.2 + Math.PI * 0.62);
      }
    }
    // Slung across his back: the head sits behind his shoulder and the handle crosses down to the
    // far hip, behind the body. A strap across his chest (drawn further down) holds it there.
    if (!swinging) hammer(18, 25 + bob, -0.67);

    // ---- Legs and boots ----
    ctx.fillStyle = C.denim;
    ctx.fillRect(7 + a, 19, 5, 9);
    ctx.fillRect(13 + b, 19, 5, 9);
    ctx.fillStyle = C.boots;
    ctx.fillRect(6 + a, 27, 7, 3);
    ctx.fillRect(12 + b, 27, 7, 3);

    // ---- Body: shirt with overalls over it ----
    ctx.fillStyle = C.shirt;
    ctx.fillRect(5, 11 + bob, 14, 10);
    ctx.fillStyle = C.denim;
    ctx.fillRect(7, 14 + bob, 10, 8);
    ctx.fillRect(7, 11 + bob, 2, 3); // straps
    ctx.fillRect(15, 11 + bob, 2, 3);

    if (!swinging) {
      // the strap of the sling, running the same way as the hammer behind him
      ctx.save();
      ctx.translate(17, 22 + bob);
      ctx.rotate(-0.67);
      ctx.fillStyle = C.boots;
      ctx.fillRect(-1, -14, 2, 14);
      ctx.restore();
    }

    // ---- Head: cap, face, one human eye and one robot eye ----
    ctx.fillStyle = C.skin;
    ctx.fillRect(7, 3 + bob, 11, 8);
    ctx.fillStyle = C.cap;
    ctx.fillRect(6, 0 + bob, 12, 4);
    ctx.fillRect(16, 2 + bob, 5, 2); // brim
    ctx.fillStyle = "#fff";
    ctx.fillRect(10, 5 + bob, 2, 3);
    ctx.fillStyle = "#1b1b1b";
    ctx.fillRect(11, 6 + bob, 1, 2);
    // The robot eye: a steel plate over that side of his face with a thin glowing slit of a lens,
    // level with the human eye.
    ctx.fillStyle = "#37474f";
    ctx.fillRect(13, 4 + bob, 5, 5);
    ctx.fillStyle = C.metalArmDark;
    ctx.fillRect(13, 8 + bob, 5, 1); // the plate's lower edge catching the light
    ctx.fillStyle = "#1b1b1b";
    ctx.fillRect(14, 6 + bob, 4, 2); // the dark socket
    ctx.fillStyle = C.eyeGlow;
    ctx.fillRect(14, 6 + bob, 4, 1); // the lens: a narrow red slit
    ctx.fillStyle = "#ffe0e0";
    ctx.fillRect(16, 6 + bob, 1, 1); // its bright centre

    // ---- Steel arm (and the hammer, when he's swinging it) ----
    if (swinging) {
      hammer(15, 13 + bob, swingAngle);
      ctx.save();
      ctx.translate(15, 13 + bob);
      ctx.rotate(swingAngle);
      ctx.fillStyle = C.metalArm;
      ctx.fillRect(-2, -9, 4, 10); // arm raised along the handle
      ctx.restore();
    } else {
      ctx.fillStyle = C.metalArm;
      ctx.fillRect(13, 12 + bob, 4, 9);
      ctx.fillStyle = C.metalArmDark;
      ctx.fillRect(13, 19 + bob, 4, 2); // hand
    }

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
    drawDarkness: drawDarkness,
    drawServitor: drawServitor,
    drawHeart: drawHeart,
    drawBoss: drawBoss,
    drawDataCenter: drawDataCenter,
    drawMainframe: drawMainframe,
    drawEntity: drawEntity,
    drawParticles: drawParticles,
  };
})();
