// game.js
// Runs the game: loads a level, runs the physics 60 times a second, follows the player
// with the camera, and draws everything.

(function () {
  var J = Jumper;
  var T = J.config.TILE_SIZE;
  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  // The game always thinks in a 960 x 540 screen (VIEW_W x VIEW_H), so levels look the same
  // on every monitor. fitCanvas() below just draws that screen bigger to fill the window.
  var VIEW_W = canvas.width;
  var VIEW_H = canvas.height;
  var scale = 1; // real screen pixels per game pixel (set by fitCanvas)

  var state = null; // everything about the level being played (set in startLevel)
  var cardsSeen = {}; // boss levels whose title card has already played (since the game was opened)
  var menu = { open: true, screen: "main", index: 0 }; // the title menu (see title.js)
  var menuTime = 0;
  var debug = false;
  var message = ""; // a short note shown at the top (e.g. errors)
  var messageTimer = 0;

  // ---------- Starting a level ----------

  function startLevel(level) {
    state = {
      level: level,
      collected: {}, // which coins we picked up (by index)
      totalCoins: level.objects.filter(function (o) {
        return o.type === "coin";
      }).length,
      respawn: J.level.findSpawn(level),
      activeCheckpoint: null,
      deaths: 0,
      deathFlash: 0, // makes the death counter flash after a death
      dying: 0, // seconds left of the death effect (player hidden, then respawn)
      spawnPop: 0, // seconds left of the "appear" effect after respawning
      particles: [],
      time: 0,
      complete: false,
      camera: { x: 0, y: 0 },
    };
    // Boss levels open with a title card naming the boss (press Enter or Space to skip it).
    var bossObj = level.objects.some(function (o) {
      return o.type === "boss";
    });
    var kind = bossObj && J.world.BOSSES[level.theme];
    // It only plays the first time you start that fight: not after dying, and not when you restart (R).
    var first = kind && !cardsSeen[level.name];
    if (first) cardsSeen[level.name] = true;
    var wi = J.save.worldOf(level.name);
    var heading = wi < 0 ? "BOSS" : J.save.WORLDS[wi].bonus ? "HEAVEN BOSS" : wi === 5 ? "FINAL BOSS" : "WORLD " + (wi + 1) + " BOSS";
    state.card = first ? { name: kind.name, tagline: kind.tagline, heading: heading, t: 3 } : null;
    spawnPlayer();
    snapCamera();
    document.title = J.title.NAME + " - " + level.name;
  }

  // Put the player at the start (or last checkpoint) and reset all obstacles and enemies.
  function spawnPlayer() {
    state.player = J.physics.createPlayerAtTile(state.respawn.x, state.respawn.y);
    state.player.jumpHeld = J.input.read().jump; // a jump key still held from the menu shouldn't jump
    // A boss fight that got past a checkpoint phase (Machine King, The Network) carries on from that phase.
    state.world = J.world.create(state.level, { bossPhase: state.bossPhase || 0 });
    state.bossTimer = 0;
    state.spawnPop = 0.25;
  }

  function showMessage(text) {
    message = text;
    messageTimer = 4;
  }

  // ---------- Death and respawn ----------
  // When you die: the player bursts into pieces, the death count goes up,
  // and after a short pause you reappear at the last checkpoint. There are no lives.

  var DEATH_PAUSE = 0.8; // seconds before you reappear

  function die() {
    var p = state.player;
    p.dead = true;
    state.deaths++;
    if (state.slot !== null && state.slot !== undefined) {
      var save = J.save.get(state.slot);
      if (save) J.save.update(state.slot, { deaths: save.deaths + 1 });
    }
    state.deathFlash = 1;
    state.dying = DEATH_PAUSE;
    state.world.shake = 0.2;
    for (var i = 0; i < 16; i++) {
      var a = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
      var speed = 150 + Math.random() * 200;
      state.particles.push({
        x: p.x + p.w / 2,
        y: p.y + p.h / 2,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 200,
        life: DEATH_PAUSE,
        size: 4 + Math.random() * 4,
      });
    }
  }

  function updateParticles(dt) {
    state.particles = state.particles.filter(function (q) {
      q.vy += 1200 * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.life -= dt;
      return q.life > 0;
    });
  }

  // ---------- Each physics step ----------

  function update(dt) {
    if (menu.open) {
      menuTime += dt;
      return;
    }
    if (!state) return;
    var input = J.input.read();
    if (state.complete) input = { left: false, right: false, jump: false, down: false };
    else state.time += dt;
    if (state.deathFlash > 0) state.deathFlash = Math.max(0, state.deathFlash - dt);
    if (state.heartFlash > 0) state.heartFlash = Math.max(0, state.heartFlash - dt);
    if (state.impactFlash > 0) state.impactFlash = Math.max(0, state.impactFlash - dt);
    if (state.spawnPop > 0) state.spawnPop = Math.max(0, state.spawnPop - dt);
    updateParticles(dt);

    if (state.dying > 0) {
      state.world.update(dt, null); // obstacles keep moving during the death pause
      state.dying -= dt;
      if (state.dying <= 0) spawnPlayer();
      return;
    }

    var p = state.player;
    var world = state.world;

    if (state.card) {
      // The boss title card: everything waits until it's gone.
      state.time -= dt;
      state.card.t -= dt;
      if (state.card.t <= 0) state.card = null;
      return;
    }
    if (state.ending) return updateEnding(dt);

    // Move obstacles, move the player, and check what they touched (see playStep in world.js).
    var result = world.playStep(p, input, dt);
    if (result === "die") return die();
    if (result === "hit") {
      state.world.shake = 0.15;
      state.heartFlash = 1;
    }
    if (world.bossPhase > (state.bossPhase || 0)) state.bossPhase = world.bossPhase;
    touchObjects(p);
    // Passing the end marker (at any height) ends the level. From that moment nothing can hurt John Henry.
    if (!state.complete && !state.ending && !world.boss && world.reachedGoal(p)) return startEnding();
    // Beating a boss ends the level: John Henry goes straight for the data center.
    if (world.bossDefeated && !state.ending && !state.complete) {
      if (!state.bossTimer) state.bossTimer = 1.2;
      state.bossTimer -= dt;
      if (state.bossTimer <= 0) startEnding();
    }
  }

  // Rail spikes (the collectibles; called "coin" in level files), and the halfway marker.
  function touchObjects(p) {
    state.level.objects.forEach(function (o, i) {
      var box;
      if (o.type === "coin") {
        if (state.collected[i]) return;
        box = { x: o.x * T + 8, y: o.y * T + 8, w: 16, h: 16 };
        if (J.physics.overlaps(p, box)) state.collected[i] = true;
      } else if (o.type === "checkpoint") {
        box = { x: o.x * T + 4, y: o.y * T, w: T - 8, h: T };
        if (!J.physics.overlaps(p, box)) return;
        if (o.type === "checkpoint") {
          state.activeCheckpoint = i;
          state.respawn = { x: o.x, y: o.y };
        }
      }
    });
  }

  // ---------- End of the level ----------
  // Touch the end marker and John Henry walks up to the data center, swings his hammer, and
  // smashes it to pieces. If the level has no data center, the level just ends.

  function findDataCenter() {
    for (var i = 0; i < state.level.objects.length; i++) {
      var t = state.level.objects[i].type;
      if (t === "datacenter" || t === "mainframe") return state.level.objects[i];
    }
    return null;
  }

  var SMASH_TIME = 0.26; // seconds for the whole hammer swing

  function startEnding() {
    state.world.scroll = null; // a scrolling screen stops, and the camera follows John Henry again
    var dc = findDataCenter();
    if (!dc) {
      // No data center here. After a boss (The Brain, SatAIn) the screen goes white as it blows up.
      if (!state.world.boss) return finishLevel();
      state.ending = { phase: "boom", timer: 2.2, dc: null };
      state.impactFlash = 1.2;
      state.world.shake = 1.5;
      state.player.vx = 0;
      return;
    }
    // Boss levels end with something bigger: the world's mainframe.
    state.ending = { phase: "walk", timer: 0, dc: dc, big: dc.type === "mainframe" };
    state.player.hurtTimer = 0;
  }

  function updateEnding(dt) {
    var p = state.player;
    var e = state.ending;
    if (!e.dc) {
      state.world.update(dt, p);
      J.physics.step(p, state.world.level, { left: false, right: false, jump: false, down: false }, dt, state.world.solids());
      p.dead = false;
      e.timer -= dt;
      if (e.timer <= 0) {
        state.ending = null;
        finishLevel();
      }
      return;
    }
    var walking = e.phase === "walk";
    // Walk toward the data center (it's usually to the right, but in a boss arena it could be behind you).
    var dcLeft = e.dc.x * T,
      dcRight = (e.dc.x + J.objectTypes[e.dc.type].w) * T;
    var goLeft = p.x > dcRight;
    var input = { left: walking && goLeft, right: walking && !goLeft, jump: false, down: false };
    state.world.update(dt, p);
    J.physics.step(p, state.world.level, input, dt, state.world.solids());
    p.dead = false; // nothing can hurt John Henry now

    if (e.phase === "walk") {
      e.timer += dt;
      if (goLeft) p.facing = -1;
      var arrived = goLeft ? p.x <= dcRight + 4 : p.x + p.w >= dcLeft - 4;
      if (arrived || (p.vx === 0 && e.timer > 0.2)) {
        e.phase = "smash";
        e.timer = SMASH_TIME;
        p.vx = 0;
      }
    } else if (e.phase === "smash") {
      // A quick wind-up, then the hammer comes down hard (see ps.swing in render.js).
      e.timer -= dt;
      p.swing = Math.min(1, 1 - e.timer / SMASH_TIME);
      if (e.timer <= 0) {
        e.phase = "boom";
        e.timer = e.big ? 2.4 : 1.6;
        state.dataCenterDestroyed = true;
        state.world.shake = e.big ? 1.6 : 1.0;
        state.impactFlash = e.big ? 0.5 : 0.25; // the screen flashes white on the hit
        explode(e.dc, e.big);
      }
    } else if (e.phase === "boom") {
      e.timer -= dt;
      p.swing = Math.max(0, p.swing - dt * 3);
      if (e.timer <= 0) {
        state.ending = null;
        finishLevel();
      }
    }
  }

  // Bits of server racks, sparks and smoke flying everywhere.
  function explode(dc, big) {
    var size = J.objectTypes[dc.type];
    var cx = (dc.x + size.w / 2) * T,
      cy = (dc.y + size.h / 2) * T;
    var colors = ["#455a64", "#90a4ae", "#00e5ff", "#ffd54f", "#ff6d00", "#263238"];
    for (var i = 0; i < (big ? 220 : 90); i++) {
      var a = Math.random() * Math.PI * 2;
      var speed = (100 + Math.random() * 450) * (big ? 1.5 : 1);
      state.particles.push({
        x: cx + (Math.random() - 0.5) * size.w * T,
        y: cy + (Math.random() - 0.5) * size.h * T,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 300,
        life: 1 + Math.random() * 0.8,
        size: 3 + Math.random() * 7,
        color: colors[i % colors.length],
      });
    }
  }

  function finishLevel() {
    state.complete = true;
    if (state.slot === null || state.slot === undefined) return;
    var save = J.save.get(state.slot);
    if (!save) return;
    var name = J.save.CAMPAIGN[state.campaignIndex];
    if (save.completed.indexOf(name) < 0) save.completed.push(name);
    J.save.update(state.slot, { completed: save.completed });
    buildLevelSelect(); // beating The Brain adds Heaven to the Level menu
  }

  // Did we just beat the last level (the boss) of a world?
  function worldCleared() {
    var w = J.save.worldOf(state.level.name);
    if (w < 0) return false;
    var levels = J.save.WORLDS[w].levels;
    return levels[levels.length - 1] === state.level.name;
  }

  function hasNextLevel() {
    return state.slot !== null && state.slot !== undefined && state.campaignIndex + 1 < J.save.CAMPAIGN.length;
  }

  // ---------- Camera ----------

  // Keep the player near the middle of the screen, but don't show past the level edges.
  function cameraTarget() {
    var p = state.player;
    var lw = state.level.width * T;
    var lh = state.level.height * T;
    var x = p.x + p.w / 2 - VIEW_W / 2;
    if (state.world && state.world.scroll) x = state.world.scroll.x; // the screen scrolls by itself
    var y = p.y + p.h / 2 - VIEW_H / 2;
    // Some boss fights hold the camera still so you can see the whole arena (The Network's top floor).
    var boss = state.world && state.world.boss;
    var fixedY = boss && boss.cameraY ? boss.cameraY() : null;
    if (fixedY !== null && !state.ending) y = fixedY;
    x = lw <= VIEW_W ? (lw - VIEW_W) / 2 : Math.max(0, Math.min(x, lw - VIEW_W));
    var split = splitScreen();
    if (split) {
      // The Machine's race: this camera is the bottom half, and stays inside John Henry's lane.
      var vh = VIEW_H - SPLIT_TOP_H;
      y = Math.max(split.laneTop, Math.min(p.y + p.h / 2 - vh / 2, lh - vh));
      return { x: x, y: y };
    }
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

  // Make the game as big as the browser window allows, keeping its 16:9 shape.
  // The canvas gets one real pixel for each screen pixel, so text and art stay sharp.
  function fitCanvas() {
    var toolbar = document.querySelector(".toolbar");
    var help = document.querySelector(".help");
    var availW = document.documentElement.clientWidth - 32;
    var availH = window.innerHeight - (toolbar ? toolbar.offsetHeight : 0) - (help ? help.offsetHeight : 0) - 56;
    var w = Math.floor(Math.max(320, Math.min(availW, (availH * VIEW_W) / VIEW_H)));
    var h = Math.round((w * VIEW_H) / VIEW_W);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    scale = canvas.width / VIEW_W;
  }
  window.addEventListener("resize", fitCanvas);
  fitCanvas();

  function draw() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (menu.open) {
      J.title.draw(ctx, VIEW_W, VIEW_H, menu, menuTime);
      return;
    }
    if (!state) {
      ctx.fillStyle = "#222";
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      return;
    }
    var shake = state.world.shake > 0 ? 4 : 0;
    var split = splitScreen();
    var cam = {
      x: Math.round(state.camera.x + (Math.random() - 0.5) * shake),
      y: Math.round(state.camera.y + (Math.random() - 0.5) * shake),
      w: VIEW_W,
      h: split ? VIEW_H - SPLIT_TOP_H : VIEW_H,
    };
    if (split) {
      // The Machine's race: The Machine's lane on top, John Henry's lane below.
      var top = {
        x: Math.round(Math.max(0, Math.min(state.level.width * T - VIEW_W, split.focusX - VIEW_W / 2))),
        y: Math.round(split.topBottom - SPLIT_TOP_H),
        w: VIEW_W,
        h: SPLIT_TOP_H,
      };
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, VIEW_W, SPLIT_TOP_H);
      ctx.clip();
      drawScene(top, null);
      ctx.restore();
      ctx.save();
      ctx.translate(0, SPLIT_TOP_H);
      ctx.beginPath();
      ctx.rect(0, 0, VIEW_W, cam.h);
      ctx.clip();
      // John Henry's lane has a cheering crowd in the background.
      var race = state.world.race;
      drawScene(cam, { floorY: split.laneFloor, cheer: race ? race.cheer || 0 : 0, hype: race ? race.score / race.target : 0, won: state.world.bossDefeated });
      ctx.restore();
      drawSplitBar(split);
    } else {
      drawScene(cam);
    }
    if (state.impactFlash > 0) {
      ctx.fillStyle = "rgba(255, 255, 255, " + Math.min(0.85, state.impactFlash * 3) + ")";
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    if (state.dying > 0) {
      ctx.fillStyle = "rgba(255, 0, 0, " + (0.25 * state.dying) / DEATH_PAUSE + ")";
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    drawHud();
    if (debug) drawDebug(cam);
  }

  // ---------- Split screen (The Machine's race) ----------
  var SPLIT_TOP_H = 230; // pixels of screen for The Machine's lane (John Henry gets the rest)

  function splitScreen() {
    var boss = state && state.world && state.world.boss;
    return boss && boss.splitScreen ? boss.splitScreen() : null;
  }

  // The band between the two halves: who's in which lane, and the score and time.
  function drawSplitBar(split) {
    var race = state.world.race;
    var boss = state.world.boss;
    ctx.fillStyle = "#1b0f0a";
    ctx.fillRect(0, SPLIT_TOP_H - 3, VIEW_W, 6);
    ctx.font = "bold 14px sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(8, SPLIT_TOP_H - 26, 250, 20);
    ctx.fillRect(8, SPLIT_TOP_H + 6, 250, 20);
    ctx.fillStyle = "#ffab91";
    ctx.textAlign = "left";
    ctx.fillText("THE MACHINE  ·  line " + Math.round(boss.raceFraction() * 100) + "% laid", 14, SPLIT_TOP_H - 16);
    ctx.fillStyle = "#fff59d";
    ctx.fillText("JOHN HENRY  ·  " + (race ? race.score : 0) + " / " + (race ? race.target : 0) + " points", 14, SPLIT_TOP_H + 16);
  }

  function drawScene(cam, crowd) {
    J.render.drawLevel(ctx, state.world.level, cam, 1, { grid: debug, time: state.time, crowd: crowd });

    state.level.objects.forEach(function (o, i) {
      if (o.type === "spawn" || !J.objectTypes[o.type] || J.objectTypes[o.type].obstacle) return;
      if (o.type === "coin" && state.collected[i]) return;
      var st = i === state.activeCheckpoint ? "active" : null;
      if (o.type === "datacenter" || o.type === "mainframe") st = state.dataCenterDestroyed ? "destroyed" : null;
      J.render.drawObject(ctx, o, o.x * T - cam.x, o.y * T - cam.y, T, state.time, st);
    });
    state.world.entities.forEach(function (e) {
      J.render.drawEntity(ctx, e, cam, state.world);
    });

    if (!state.player.dead) J.render.drawPlayer(ctx, state.player, cam, state.spawnPop / 0.25);
    J.render.drawParticles(ctx, state.particles, cam);
    if (state.world.dark > 0.01) J.render.drawDarkness(ctx, state.world, state.player, cam, state.time);
  }

  function drawHud() {
    var coins = Object.keys(state.collected).length;
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(8, 8, 330, 28);
    ctx.font = "16px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff";
    var left = "Spikes " + coins + "/" + state.totalCoins + "   ";
    ctx.fillText(left, 16, 22);
    var dx = 16 + ctx.measureText(left).width;
    // The death count flashes red and grows for a moment each time you die.
    var deathText = "Deaths " + state.deaths;
    if (state.deathFlash > 0) {
      ctx.fillStyle = "#ff5252";
      ctx.font = "bold " + Math.round(16 + 6 * state.deathFlash) + "px sans-serif";
    }
    ctx.fillText(deathText, dx, 22);
    dx += ctx.measureText(deathText).width;
    ctx.fillStyle = "#fff";
    ctx.font = "16px sans-serif";
    ctx.fillText("   Time " + state.time.toFixed(1) + "s", dx, 22);

    // Hearts, under the counters. Lost hearts are dark; they only come back when you respawn.
    var hearts = state.player.dead ? 0 : state.player.hearts;
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(8, 40, 22 * J.config.player.hearts + 10, 26);
    for (var hi = 0; hi < J.config.player.hearts; hi++) {
      var grow = hi === hearts && state.heartFlash > 0 ? 1 + state.heartFlash * 0.5 : 1;
      J.render.drawHeart(ctx, 24 + hi * 22, 53, 8 * grow, hi < hearts);
    }

    // The boss's name and bar along the top right (health, or whatever the fight needs: see hud() in bosses.js).
    var boss = state.world.boss;
    if (boss && !state.complete) {
      var info = boss.hud();
      var bw = 340,
        bx = VIEW_W - bw - 12;
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(bx - 6, 8, bw + 12, 44);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(info.label, bx, 21);
      ctx.fillStyle = "#4e342e";
      ctx.fillRect(bx, 32, bw, 12);
      ctx.fillStyle = "#ff5252";
      ctx.fillRect(bx, 32, bw * Math.max(0, Math.min(1, info.fraction)), 12);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1;
      for (var seg = 0; seg < info.segments; seg++) ctx.strokeRect(bx + (seg * bw) / info.segments + 0.5, 32.5, bw / info.segments - 1, 11);
    }

    if (state.complete) {
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(0, VIEW_H / 2 - 70, VIEW_W, 140);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.font = "bold 36px sans-serif";
      var beatBrain = state.level.name === J.save.FINAL_LEVEL;
      var beatSatan = worldCleared() && J.save.WORLDS[J.save.worldOf(state.level.name)].bonus;
      var headline = beatBrain ? "The Brain is destroyed. The machines go dark." : beatSatan ? "SatAIn falls. Humanity is safe." : worldCleared() ? J.save.WORLDS[J.save.worldOf(state.level.name)].name.split(":")[0] + " cleared!" : "Level complete!";
      ctx.fillText(headline, VIEW_W / 2, VIEW_H / 2 - 30);
      ctx.font = "20px sans-serif";
      ctx.fillText(
        "Deaths " + state.deaths + "   ·   Spikes " + coins + "/" + state.totalCoins + "   ·   Time " + state.time.toFixed(1) + "s",
        VIEW_W / 2,
        VIEW_H / 2 + 10
      );
      ctx.font = "16px sans-serif";
      var inCampaign = state.slot !== null && state.slot !== undefined;
      var hint = beatBrain
        ? (inCampaign ? "John Henry walks free. A new world has opened above: Heaven. Press Enter to climb." : "John Henry walks free.  ·  R to play again  ·  Esc for the menu")
        : hasNextLevel()
        ? "Press Enter for the next level  ·  R to play again  ·  Esc for the menu"
        : inCampaign
        ? "You finished the whole game! Press Enter for the menu  ·  R to play again"
        : "Press R to play again  ·  Esc for the menu";
      ctx.fillText(hint, VIEW_W / 2, VIEW_H / 2 + 42);
    }

    if (state.card) drawTitleCard(state.card);

    if (messageTimer > 0) {
      ctx.fillStyle = "rgba(180,0,0,0.85)";
      ctx.fillRect(0, VIEW_H - 40, VIEW_W, 40);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.font = "16px sans-serif";
      ctx.fillText(message, VIEW_W / 2, VIEW_H - 20);
    }
  }

  // The boss title card: a band across the screen that slides in, with the boss's name and a line about it.
  function drawTitleCard(card) {
    var age = 3 - card.t;
    var slide = Math.min(1, age * 4) * Math.min(1, card.t * 4);
    var h = 150;
    var y = VIEW_H / 2 - h / 2;
    ctx.fillStyle = "rgba(10, 10, 14, " + 0.85 * slide + ")";
    ctx.fillRect(0, y, VIEW_W, h);
    ctx.fillStyle = "rgba(255, 23, 68, " + slide + ")";
    ctx.fillRect(0, y, VIEW_W * slide, 4);
    ctx.fillRect(VIEW_W * (1 - slide), y + h - 4, VIEW_W * slide, 4);
    ctx.globalAlpha = slide;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffd54f";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText(card.heading, VIEW_W / 2, y + 30);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 48px sans-serif";
    ctx.fillText(card.name.toUpperCase(), VIEW_W / 2 + (1 - slide) * 80, y + 75);
    ctx.font = "italic 18px Georgia, serif";
    ctx.fillStyle = "#cfd8dc";
    ctx.fillText(card.tagline, VIEW_W / 2, y + 118);
    ctx.globalAlpha = 1;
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
      "on ground " + p.onGround + (p.groundTile ? "  (" + J.tiles.get(p.groundTile).name + ")" : "") +
        (p.groundSolid ? "  (" + J.objectTypes[p.groundSolid.entity.type].name + ")" : ""),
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
    if (state && !menu.open) updateCamera(elapsed);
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

  // The Level menu at the top: one group per world, then the extra levels.
  // (Built again when The Brain is beaten, because that unlocks the bonus world.)
  function buildLevelSelect() {
    var current = select.value;
    var custom = select.querySelector('option[value="custom"]');
    select.innerHTML = "";
    var groups = J.save.WORLDS.map(function (w) {
      var g = document.createElement("optgroup");
      g.label = w.name;
      return g;
    });
    var extras = document.createElement("optgroup");
    extras.label = "Extras and test levels";
    var byGroup = J.save.WORLDS.map(function () {
      return [];
    });
    J.builtInLevels.forEach(function (data, i) {
      if (J.save.locked(data.name)) return; // the bonus world, before The Brain is beaten
      var opt = document.createElement("option");
      opt.value = String(i);
      opt.textContent = data.name || "Level " + (i + 1);
      var w = J.save.worldOf(data.name);
      if (w >= 0) byGroup[w][J.save.WORLDS[w].levels.indexOf(data.name)] = opt;
      else extras.appendChild(opt);
    });
    groups.forEach(function (g, w) {
      byGroup[w].forEach(function (opt) {
        if (opt) g.appendChild(opt);
      });
      if (g.children.length) select.appendChild(g);
    });
    if (extras.children.length) select.appendChild(extras);
    if (custom) select.appendChild(custom);
    if (current) select.value = current;
  }
  buildLevelSelect();

  select.addEventListener("change", function () {
    if (select.value === "custom") return;
    loadFromData(J.builtInLevels[Number(select.value)]);
    closeMenu();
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
        closeMenu();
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

  // ---------- Title menu ----------

  function openMenu(screen) {
    menu.open = true;
    menu.screen = screen || "main";
    menu.index = 0;
    document.title = J.title.NAME;
  }

  function closeMenu() {
    menu.open = false;
  }

  function choose(item) {
    menu.confirmErase = null;
    if (item.action === "play" || item.action === "files") {
      menu.screen = "files";
      menu.index = 0;
    } else if (item.action === "file") {
      menu.slot = item.index;
      if (!J.save.get(item.index)) {
        // A new game starts with the story.
        J.save.create(item.index);
        menu.screen = "story";
        menu.index = 0;
        menu.storyStart = menuTime;
        menu.storySkipped = false;
      } else {
        continueSave(item.index);
      }
    } else if (item.action === "begin") {
      continueSave(menu.slot);
    } else if (item.action === "erasemode") {
      menu.screen = "erase";
      menu.index = 0;
    } else if (item.action === "erase") {
      if (menu.lastErasePick === item.index) {
        J.save.erase(item.index);
        menu.lastErasePick = null;
        menu.screen = "files";
        menu.index = item.index;
        return;
      }
      menu.lastErasePick = item.index;
      menu.confirmErase = item.index;
      return;
    } else if (item.action === "world") {
      menu.screen = "worldlevels";
      menu.world = item.index;
      menu.index = 0;
    } else if (item.action === "locked") {
      return; // the bonus world: nothing happens until it's unlocked
    } else if (item.action === "level") {
      playBuiltIn(item.index);
    } else if (item.action === "levels" || item.action === "controls") {
      menu.index = item.action === "levels" && menu.screen === "worldlevels" ? Math.max(0, menu.world) : 0;
      if (menu.world < 0 && item.action === "levels" && menu.screen === "worldlevels") menu.index = J.save.WORLDS.length;
      menu.screen = item.action;
    } else if (item.action === "editor") {
      window.location.href = "editor.html";
    } else if (item.action === "back") {
      menu.screen = "main";
      menu.index = 0;
    }
  }

  // Free play from "Choose level": nothing is saved.
  function playBuiltIn(i) {
    select.value = String(i);
    loadFromData(J.builtInLevels[i]);
    state.slot = null;
    closeMenu();
  }

  // Play the next unfinished level of the main game for a save file.
  function continueSave(slot) {
    var save = J.save.get(slot);
    var next = J.save.nextLevel(save);
    if (next < 0) next = 0; // finished everything: start again from level 1
    playCampaign(slot, next);
  }

  function playCampaign(slot, campaignIndex) {
    var name = J.save.CAMPAIGN[campaignIndex];
    var i = J.builtInLevels.findIndex(function (l) {
      return l.name === name;
    });
    if (i < 0) {
      showMessage('Level "' + name + '" is missing from the levels folder.');
      i = 0;
    }
    select.value = String(i);
    loadFromData(J.builtInLevels[i]);
    state.slot = slot;
    state.campaignIndex = campaignIndex;
    closeMenu();
  }

  function menuKey(e) {
    var items = J.title.itemsFor(menu);
    // On the story screen, the first press shows the whole text at once.
    var pressed = e.code === "Enter" || e.code === "Space" || e.code === "KeyZ";
    if (menu.screen === "story" && pressed && !J.title.storyDone(menu, menuTime)) {
      menu.storySkipped = true;
      e.preventDefault();
      return;
    }
    if (e.code === "ArrowDown" || e.code === "KeyS" || e.code === "ArrowUp" || e.code === "KeyW") {
      menu.confirmErase = null;
      menu.lastErasePick = null;
    }
    if (e.code === "ArrowDown" || e.code === "KeyS") menu.index = (menu.index + 1) % items.length;
    else if (e.code === "ArrowUp" || e.code === "KeyW") menu.index = (menu.index - 1 + items.length) % items.length;
    else if (e.code === "Enter" || e.code === "Space" || e.code === "KeyZ") choose(items[menu.index]);
    else if (e.code === "Escape" && menu.screen === "erase") choose({ action: "files" });
    else if (e.code === "Escape" && menu.screen === "worldlevels") choose({ action: "levels" });
    else if (e.code === "Escape" && menu.screen !== "main") choose({ action: "back" });
    else return;
    e.preventDefault();
  }

  // Mouse: hover highlights a menu button, click picks it.
  function menuHit(e) {
    var rect = canvas.getBoundingClientRect();
    var mx = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    var my = ((e.clientY - rect.top) / rect.height) * VIEW_H;
    var buttons = J.title.layout(menu, VIEW_W, VIEW_H);
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) return i;
    }
    return -1;
  }
  canvas.addEventListener("mousemove", function (e) {
    if (!menu.open) return;
    var i = menuHit(e);
    if (i >= 0) menu.index = i;
    canvas.style.cursor = i >= 0 ? "pointer" : "default";
  });
  canvas.addEventListener("click", function (e) {
    if (!menu.open) return;
    var i = menuHit(e);
    if (menu.screen === "story" && !J.title.storyDone(menu, menuTime)) menu.storySkipped = true;
    else if (i >= 0) choose(J.title.itemsFor(menu)[i]);
    canvas.style.cursor = "default";
  });

  window.addEventListener("keydown", function (e) {
    if (menu.open) {
      if (!e.repeat) menuKey(e);
      return;
    }
    if (e.code === "Escape") return openMenu("main");
    if (state && state.card && (e.code === "Enter" || e.code === "Space")) {
      state.card.t = Math.min(state.card.t, 0.25); // skip the title card
      return;
    }
    if ((e.code === "Enter" || e.code === "NumpadEnter") && state && state.complete && state.slot !== null && state.slot !== undefined) {
      if (hasNextLevel()) playCampaign(state.slot, state.campaignIndex + 1);
      else openMenu("main");
      return;
    }
    if (e.code === "KeyR" && currentSource) {
      // restart, staying in the same save file
      var slot = state ? state.slot : null,
        ci = state ? state.campaignIndex : 0;
      loadFromData(currentSource);
      state.slot = slot;
      state.campaignIndex = ci;
    }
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
      closeMenu(); // play tests from the editor skip the title menu
    } catch (err) {
      showMessage("Could not read the level from the editor: " + err.message);
      loadFromData(J.builtInLevels[0]);
    }
  } else if (J.builtInLevels.length > 0) {
    loadFromData(J.builtInLevels[0]); // loaded behind the title menu
    document.title = J.title.NAME;
  } else {
    showMessage("No levels found. Check that the levels/ scripts are listed in index.html.");
  }

  // For testing and screenshots: lets a script look at (and move) the current game.
  J.game = {
    state: function () {
      return state;
    },
  };

  canvas.focus();
  requestAnimationFrame(frame);
})();
