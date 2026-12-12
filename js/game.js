// game.js
// Runs the game: loads a level, runs the physics 60 times a second, follows the player
// with the camera, and draws everything.

(function () {
  var J = Jumper;
  var T = J.config.TILE_SIZE;
  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var VIEW_W = canvas.width;
  var VIEW_H = canvas.height;

  var state = null; // everything about the level being played (set in startLevel)
  var debug = false;
  var message = ""; // a short note shown at the top (e.g. errors)
  var messageTimer = 0;

  // ---------- Starting a level ----------

  function startLevel(level) {
    state = {
      level: level,
      coins: level.objects.filter(function (o) {
        return o.type === "coin";
      }),
      collected: {}, // which coins we picked up (by index)
      totalCoins: 0,
      respawn: J.level.findSpawn(level),
      activeCheckpoint: null,
      deaths: 0,
      time: 0,
      complete: false,
      camera: { x: 0, y: 0 },
    };
    state.totalCoins = state.coins.length;
    spawnPlayer();
    snapCamera();
    document.title = "Jumper - " + level.name;
  }

  function spawnPlayer() {
    state.player = J.physics.createPlayerAtTile(state.respawn.x, state.respawn.y);
  }

  function showMessage(text) {
    message = text;
    messageTimer = 4;
  }

  // ---------- Each physics step ----------

  function update(dt) {
    if (!state) return;
    var p = state.player;
    var input = J.input.read();

    if (state.complete) input = { left: false, right: false, jump: false, down: false };
    else state.time += dt;

    var events = J.physics.step(p, state.level, input, dt);
    if (events.indexOf("die") >= 0) {
      state.deaths++;
      spawnPlayer();
      return;
    }
    touchObjects(p);
  }

  // Coins, checkpoints and the goal.
  function touchObjects(p) {
    state.level.objects.forEach(function (o, i) {
      var box;
      if (o.type === "coin") {
        if (state.collected[i]) return;
        box = { x: o.x * T + 8, y: o.y * T + 8, w: 16, h: 16 };
        if (J.physics.overlaps(p, box)) state.collected[i] = true;
      } else if (o.type === "checkpoint" || o.type === "goal") {
        box = { x: o.x * T + 4, y: o.y * T, w: T - 8, h: T };
        if (!J.physics.overlaps(p, box)) return;
        if (o.type === "checkpoint") {
          state.activeCheckpoint = i;
          state.respawn = { x: o.x, y: o.y };
        } else if (!state.complete) {
          state.complete = true;
        }
      }
    });
  }

  // ---------- Camera ----------

  // Keep the player near the middle of the screen, but don't show past the level edges.
  function cameraTarget() {
    var p = state.player;
    var lw = state.level.width * T;
    var lh = state.level.height * T;
    var x = p.x + p.w / 2 - VIEW_W / 2;
    var y = p.y + p.h / 2 - VIEW_H / 2;
    x = lw <= VIEW_W ? (lw - VIEW_W) / 2 : Math.max(0, Math.min(x, lw - VIEW_W));
    y = lh <= VIEW_H ? lh - VIEW_H : Math.max(0, Math.min(y, lh - VIEW_H));
    return { x: x, y: y };
  }

  function snapCamera() {
    state.camera = cameraTarget();
  }

  function updateCamera(dt) {
    var t = cameraTarget();
    var k = 1 - Math.exp(-10 * dt); // smooth follow
    state.camera.x += (t.x - state.camera.x) * k;
    state.camera.y += (t.y - state.camera.y) * k;
  }

  // ---------- Drawing ----------

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!state) {
      ctx.fillStyle = "#222";
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      return;
    }
    var cam = { x: Math.round(state.camera.x), y: Math.round(state.camera.y), w: VIEW_W, h: VIEW_H };
    J.render.drawLevel(ctx, state.level, cam, 1, { grid: debug });

    state.level.objects.forEach(function (o, i) {
      if (o.type === "spawn") return; // the start marker is only shown in the editor
      if (o.type === "coin" && state.collected[i]) return;
      var st = i === state.activeCheckpoint ? "active" : null;
      J.render.drawObject(ctx, o.type, o.x * T - cam.x, o.y * T - cam.y, T, state.time, st);
    });

    J.render.drawPlayer(ctx, state.player, cam);
    drawHud();
    if (debug) drawDebug(cam);
  }

  function drawHud() {
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(8, 8, 300, 28);
    ctx.fillStyle = "#fff";
    ctx.font = "16px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    var coins = Object.keys(state.collected).length;
    ctx.fillText(
      "Coins " + coins + "/" + state.totalCoins + "   Deaths " + state.deaths + "   Time " + state.time.toFixed(1) + "s",
      16,
      22
    );

    if (state.complete) {
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(0, VIEW_H / 2 - 50, VIEW_W, 100);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.font = "bold 36px sans-serif";
      ctx.fillText("Level complete!", VIEW_W / 2, VIEW_H / 2 - 12);
      ctx.font = "18px sans-serif";
      ctx.fillText("Press R to play again", VIEW_W / 2, VIEW_H / 2 + 26);
    }

    if (messageTimer > 0) {
      ctx.fillStyle = "rgba(180,0,0,0.85)";
      ctx.fillRect(0, VIEW_H - 40, VIEW_W, 40);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.font = "16px sans-serif";
      ctx.fillText(message, VIEW_W / 2, VIEW_H - 20);
    }
  }

  // Press F3 (or the ` key) to see the hitbox and the physics numbers.
  function drawDebug(cam) {
    var p = state.player;
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 1;
    ctx.strokeRect(p.x - cam.x + 0.5, p.y - cam.y + 0.5, p.w - 1, p.h - 1);

    var lines = [
      "DEBUG (F3 to hide)",
      "position  x " + p.x.toFixed(1) + "  y " + p.y.toFixed(1),
      "tile      " + Math.floor((p.x + p.w / 2) / T) + ", " + Math.floor((p.y + p.h - 1) / T),
      "speed     vx " + p.vx.toFixed(0) + "  vy " + p.vy.toFixed(0),
      "on ground " + p.onGround + (p.groundTile ? "  (" + J.tiles.get(p.groundTile).name + ")" : ""),
      "coyote    " + p.coyoteTimer.toFixed(2) + "  buffer " + p.jumpBufferTimer.toFixed(2),
      "fps       " + fps.toFixed(0),
    ];
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(VIEW_W - 290, 8, 282, lines.length * 18 + 10);
    ctx.fillStyle = "#0f0";
    ctx.font = "13px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    lines.forEach(function (line, i) {
      ctx.fillText(line, VIEW_W - 282, 14 + i * 18);
    });
  }

  // ---------- Main loop ----------
  // Physics runs in fixed 1/60 s steps no matter how fast the screen refreshes.

  var lastTime = null;
  var accumulator = 0;
  var fps = 60;

  function frame(now) {
    if (lastTime === null) lastTime = now;
    var elapsed = Math.min((now - lastTime) / 1000, 0.25); // don't try to catch up after a long pause
    lastTime = now;
    if (elapsed > 0) fps = fps * 0.95 + (1 / elapsed) * 0.05;

    accumulator += elapsed;
    var step = J.config.FIXED_STEP;
    while (accumulator >= step) {
      update(step);
      accumulator -= step;
    }
    if (state) updateCamera(elapsed);
    if (messageTimer > 0) messageTimer -= elapsed;
    draw();
    requestAnimationFrame(frame);
  }

  // ---------- Choosing a level ----------

  var select = document.getElementById("level-select");
  var fileInput = document.getElementById("level-file");
  var currentSource = null; // remembers the level data so R can restart it

  function loadFromData(data) {
    try {
      currentSource = data;
      startLevel(J.level.fromJSON(data));
    } catch (err) {
      showMessage("Could not load level: " + err.message);
    }
  }

  J.builtInLevels.forEach(function (data, i) {
    var opt = document.createElement("option");
    opt.value = String(i);
    opt.textContent = data.name || "Level " + (i + 1);
    select.appendChild(opt);
  });

  select.addEventListener("change", function () {
    if (select.value === "custom") return;
    loadFromData(J.builtInLevels[Number(select.value)]);
    select.blur(); // give the keyboard back to the game
  });

  fileInput.addEventListener("change", function () {
    var file = fileInput.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        loadFromData(JSON.parse(reader.result));
        addCustomOption(file.name);
      } catch (err) {
        showMessage("Could not read " + file.name + ": " + err.message);
      }
      fileInput.value = "";
      fileInput.blur();
    };
    reader.readAsText(file);
  });

  function addCustomOption(label) {
    var opt = select.querySelector('option[value="custom"]');
    if (!opt) {
      opt = document.createElement("option");
      opt.value = "custom";
      select.appendChild(opt);
    }
    opt.textContent = label;
    select.value = "custom";
  }

  window.addEventListener("keydown", function (e) {
    if (e.code === "KeyR" && currentSource) loadFromData(currentSource); // restart
    if (e.code === "F3" || e.code === "Backquote") {
      debug = !debug;
      e.preventDefault();
    }
  });

  J.input.attach(window);

  // The editor's "Play test" button opens this page with the level in the address (after #play=).
  var hash = window.location.hash;
  if (hash.indexOf("#play=") === 0) {
    try {
      var data = JSON.parse(decodeURIComponent(hash.slice(6)));
      loadFromData(data);
      addCustomOption("Play test: " + (data.name || "level"));
    } catch (err) {
      showMessage("Could not read the level from the editor: " + err.message);
      loadFromData(J.builtInLevels[0]);
    }
  } else if (J.builtInLevels.length > 0) {
    loadFromData(J.builtInLevels[0]);
  } else {
    showMessage("No levels found. Check that the levels/ scripts are listed in index.html.");
  }

  canvas.focus();
  requestAnimationFrame(frame);
})();
