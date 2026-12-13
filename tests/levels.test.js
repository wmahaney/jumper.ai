// Checks for the levels of the main game (the five worlds) and the bosses.
// The most important one: every level must be beatable. tools/solve-levels.js (npm run solve)
// finds a winning set of button presses for each level and saves it in tests/solutions/.
// Here we replay those presses with the real game rules and check they still win.
// If you change a level and this fails, run "npm run solve" to find a new way through
// (if the robot can't find one either, the level may have become impossible).

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { loadGame, findLevelFile, decodeInputs, replay } = require("../tools/sim.js");

const J = loadGame();
const T = J.config.TILE_SIZE;
const DT = J.config.FIXED_STEP;
const THEMES = ["desert", "canyon", "jungle", "factory", "machine"];
// Each world's levels can use a few looks of that world (World 1 gets busier, World 3's jungle
// gets cut down, World 4 has a forge, World 5 gets darker).
const WORLD_LOOKS = [
  ["desert", "desertwork", "desertbusy"],
  ["canyon", "canyonday"],
  ["jungle", "junglecut", "junglecleared"],
  ["factory", "forge"],
  ["machine", "machinedeep", "machinecore"],
];

test("five worlds, each with three levels and a boss", () => {
  assert.equal(J.save.WORLDS.length, 5);
  J.save.WORLDS.forEach((w) => {
    assert.equal(w.levels.length, 4, w.name);
    assert.match(w.levels[3], /Boss/, w.name + ": the fourth level is the boss");
  });
});

J.save.WORLDS.forEach((w, wi) => {
  w.levels.forEach((name) => {
    test(name + ": is in the game, looks like its world, and ends at a data center", () => {
      const data = J.builtInLevels.find((l) => l.name === name);
      assert.ok(data, "level is missing (check the <script> lines in index.html)");
      const level = J.level.fromJSON(data);
      assert.ok(WORLD_LOOKS[wi].includes(level.theme), "theme: " + level.theme);
      const has = (t) => level.objects.some((o) => o.type === t);
      assert.ok(has("spawn"), "has a player start");
      assert.ok(has("datacenter"), "has a data center to smash");
      if (/Boss/.test(name)) assert.ok(has("boss"), "boss level has a boss");
      else assert.ok(has("goal"), "has an end marker");
    });

    test(name + ": can be beaten (replaying the solver's moves)", () => {
      const file = findLevelFile(name);
      const sol = path.join(__dirname, "solutions", path.basename(file, ".js") + ".json");
      assert.ok(fs.existsSync(sol), "no solution saved yet: run  npm run solve");
      const saved = JSON.parse(fs.readFileSync(sol, "utf8"));
      const result = replay(J, J.builtInLevels.find((l) => l.name === name), decodeInputs(saved.inputs));
      assert.ok(result.won, "the saved moves no longer win (" + result.reason + "): run  npm run solve");
    });
  });
});

// ---------- Bosses ----------
// Each boss fight is tested on its real level from the game.

function bossWorld(prefix, options) {
  const data = J.builtInLevels.find((l) => l.name.startsWith(prefix));
  const world = J.world.create(J.level.fromJSON(data), options);
  return world;
}
function run(world, player, seconds, until) {
  for (let i = 0; i < seconds / DT; i++) {
    world.update(DT, player);
    if (until && until()) return true;
  }
  return false;
}
// A player standing still far away from everything (so nothing hits it by accident).
// A player just landing on top of a boss (or drone).
function onTopOf(e) {
  const p = J.physics.createPlayer(0, 0);
  p.x = e.x + e.w / 2 - p.w / 2;
  p.y = e.y - p.h + 6;
  p.vy = 300;
  return p;
}
function bystander(world) {
  const p = J.physics.createPlayer(0, 0);
  p.y = -1000;
  return p;
}

test("CEO boss: stomp him, he shields, throws you back and fires drones; 3 stomps beat him", () => {
  const world = bossWorld("1-4");
  const boss = world.boss;
  assert.equal(boss.look, "ceo");
  assert.equal(boss.maxHp, 3);
  const p = onTopOf(boss);
  p.vy = 300;
  assert.ok(boss.canBeStomped(p, world));
  const bounce = boss.onStomp(world, p);
  assert.ok(bounce > 0, "you bounce off");
  assert.notEqual(p.vx, 0, "you get thrown back");
  assert.equal(boss.state, "shield");
  assert.ok(!boss.canBeStomped(p, world), "no stomping through the shield");
  const before = world.entities.filter((e) => e.type === "drone").length;
  run(world, bystander(world), 1.5);
  assert.ok(world.entities.filter((e) => e.type === "drone").length >= before + 2, "fires a burst of drones");
  run(world, bystander(world), 3);
  boss.onStomp(world, p);
  boss.state = "idle";
  boss.onStomp(world, p);
  assert.equal(world.bossDefeated, true);
});

test("CEO boss: drones can be bounced on, and sweeper minions walk out", () => {
  const world = bossWorld("1-4");
  run(world, bystander(world), 6);
  const drone = world.entities.find((e) => e.type === "drone");
  assert.ok(drone, "he launches drones");
  assert.ok(world.entities.some((e) => e.minion), "he sends out minions");
  const p = onTopOf(drone);
  assert.ok(drone.canBeStomped(p, world));
  assert.ok(drone.onStomp(world, p) > 0);
});

test("The Machine: the screen scrolls, it lays track and traps, then breaks down at the data center", () => {
  const world = bossWorld("2-4");
  const boss = world.boss;
  assert.equal(boss.look, "drill");
  const tracks = () => world.level.grid[boss.floorRow].filter((t) => t === "#").length;
  const tracksBefore = tracks();
  run(world, bystander(world), 20);
  assert.ok(world.scroll.x > 0, "the screen moves on its own");
  assert.ok(tracks() > tracksBefore, "it lays track over the gaps");
  assert.ok(boss.traps > 0, "it lays traps");
  assert.ok(!boss.canBeStomped(J.physics.createPlayer(boss.x, boss.y - 30), world), "it can't be stomped");
  const won = run(world, bystander(world), 120, () => world.bossDefeated);
  assert.ok(won, "it breaks down in the end");
});

test("Clear-Cutter: can't be hurt until its fuel runs out, then one stomp beats it", () => {
  const world = bossWorld("3-4");
  const boss = world.boss;
  assert.equal(boss.look, "cutter");
  run(world, bystander(world), 10);
  const p = onTopOf(boss);
  assert.ok(!boss.canBeStomped(p, world), "invincible while it has fuel");
  assert.ok(world.entities.some((e) => e.look === "log"), "it throws trees");
  run(world, bystander(world), 40, () => boss.state === "empty");
  assert.equal(boss.state, "empty");
  run(world, bystander(world), 2);
  const q = onTopOf(boss);
  assert.ok(boss.canBeStomped(q, world));
  boss.onStomp(world, q);
  assert.equal(world.bossDefeated, true);
});

test("Machine King: missiles fly right to left; enough minion kills starts phase 2; 3 stomps beat him", () => {
  const world = bossWorld("4-4");
  const boss = world.boss;
  assert.equal(boss.look, "king");
  assert.equal(boss.phase, 1);
  run(world, bystander(world), 4);
  const missile = world.entities.concat(world.pending).find((e) => e.look === "missile");
  assert.ok(missile && missile.vx < -400, "fast missiles moving left");
  assert.ok(!boss.canBeStomped(onTopOf(boss), world), "can't be stomped in phase 1");
  world.kills = J.world.BOSS_NUMBERS.king.killsNeeded;
  run(world, bystander(world), 0.1);
  assert.equal(boss.phase, 2);
  assert.equal(world.bossPhase, 2, "phase 2 is kept if you die");
  for (let i = 0; i < 3; i++) {
    boss.hurtTimer = 0;
    const p = onTopOf(boss);
    assert.ok(boss.canBeStomped(p, world));
    boss.onStomp(world, p);
  }
  assert.equal(world.bossDefeated, true);
});

test("The Network: climb to start phase 2, four switches start phase 3, 3 stomps on the core win", () => {
  const world = bossWorld("5-4");
  const boss = world.boss;
  assert.equal(boss.look, "network");
  assert.equal(boss.phase, 1);
  const p = J.physics.createPlayer(10 * T, boss.arenaY - 40);
  world.update(DT, p);
  assert.equal(boss.phase, 2);
  const switches = world.entities.filter((e) => e.type === "switch");
  assert.equal(switches.length, 4);
  switches.forEach((s) => (s.state = "on"));
  world.update(DT, bystander(world));
  assert.equal(boss.phase, 3);
  run(world, bystander(world), 3);
  assert.ok(world.entities.filter((e) => e.look === "orb").length >= 8, "bullet hell: rings of orbs");
  for (let i = 0; i < 3; i++) {
    boss.hurtTimer = 0;
    const q = onTopOf(boss);
    assert.ok(boss.canBeStomped(q, world));
    boss.onStomp(world, q);
  }
  assert.equal(world.bossDefeated, true);
});

test("every boss has a name and a title card line", () => {
  WORLD_LOOKS.flat().forEach((t) => {
    const b = J.world.BOSSES[t];
    assert.ok(b.name && b.tagline && b.look, t);
  });
});

// ---------- Hearts ----------

test("hearts: the first hit costs a heart, the second hit kills you", () => {
  assert.equal(J.config.player.hearts, 2);
  const level = J.level.fromJSON({ tiles: ["..........", "....^.....", "##########"], objects: [{ type: "spawn", x: 1, y: 1 }] });
  const world = J.world.create(level);
  const p = J.physics.createPlayer(4 * T, 1 * T);
  p.y = 2 * T - p.h;
  assert.equal(p.hearts, 2);
  assert.equal(world.playStep(p, {}, DT), "hit");
  assert.equal(p.hearts, 1);
  assert.equal(world.playStep(p, {}, DT), null, "can't be hit again while flashing");
  p.hurtTimer = 0;
  assert.equal(world.playStep(p, {}, DT), "die");
});

test("hearts: falling in a pit kills you straight away", () => {
  const level = J.level.fromJSON({ tiles: ["..........", "..........", "###...####"], objects: [{ type: "spawn", x: 1, y: 1 }] });
  const world = J.world.create(level);
  const p = J.physics.createPlayer(4 * T, 3 * T);
  let r = null;
  for (let i = 0; i < 120 && !r; i++) r = world.playStep(p, {}, DT);
  assert.equal(r, "die");
});

// ---------- Trains ----------

test("train levels: falling off the train is fatal even with hearts left", () => {
  const level = J.level.fromJSON({ train: true, tiles: ["..........", "..........", "BBB....BBB", ".........."], objects: [{ type: "spawn", x: 1, y: 1 }] });
  const world = J.world.create(level);
  const p = J.physics.createPlayer(4 * T, 2 * T);
  let r = null;
  for (let i = 0; i < 120 && !r; i++) r = world.playStep(p, {}, DT);
  assert.equal(r, "die");
  assert.equal(p.hearts, 2, "no heart lost first: it's instant");
});

test("World 2 has an oncoming train to dodge in 2-1 and train rides in 2-2 and 2-3", () => {
  const lv = (prefix) => J.level.fromJSON(J.builtInLevels.find((l) => l.name.startsWith(prefix)));
  assert.ok(lv("2-1").objects.some((o) => o.type === "train"), "2-1 has oncoming trains");
  assert.ok(lv("2-2").train && lv("2-2").theme === "canyonday", "2-2 is a daytime train ride");
  assert.ok(lv("2-3").train && lv("2-3").theme === "canyon", "2-3 is a night train ride");
});

test("an oncoming train is fatal even with hearts left", () => {
  const level = J.level.fromJSON({ tiles: [".".repeat(40), ".".repeat(40), "#".repeat(40)], objects: [{ type: "spawn", x: 1, y: 1 }, { type: "train", x: 10, y: 1 }] });
  const world = J.world.create(level);
  const p = J.physics.createPlayer(9 * T, 1 * T);
  p.y = 2 * T - p.h;
  let r = null;
  for (let i = 0; i < 60 * 6 && !r; i++) r = world.playStep(p, {}, DT);
  assert.equal(r, "die");
});

// ---------- New enemies ----------

test("GPU thrower lobs GPUs in an arc", () => {
  const level = J.level.fromJSON({ tiles: [".".repeat(30), ".".repeat(30), ".".repeat(30), "#".repeat(30)], objects: [{ type: "spawn", x: 1, y: 2 }, { type: "gputhrower", x: 12, y: 2 }] });
  const world = J.world.create(level);
  const p = J.physics.createPlayer(5 * T, 3 * T - 30);
  let gpu = null;
  for (let i = 0; i < 60 * 5 && !gpu; i++) {
    world.update(DT, p);
    gpu = world.entities.find((e) => e.look === "gpu");
  }
  assert.ok(gpu, "it throws a GPU");
  assert.ok(gpu.vy < 0 && gpu.gravity > 0, "thrown upward and pulled down: a parabola");
  assert.ok(gpu.vx < 0, "thrown toward the player");
});

test("stomper sends shockwaves both ways when it lands", () => {
  const level = J.level.fromJSON({ tiles: [".".repeat(30), ".".repeat(30), ".".repeat(30), "#".repeat(30)], objects: [{ type: "spawn", x: 1, y: 2 }, { type: "stomper", x: 15, y: 2 }] });
  const world = J.world.create(level);
  const p = J.physics.createPlayer(5 * T, 3 * T - 30);
  let waves = [];
  for (let i = 0; i < 60 * 6 && waves.length < 2; i++) {
    world.update(DT, p);
    waves = world.entities.filter((e) => e.look === "wave");
  }
  assert.equal(waves.length, 2);
  assert.ok(waves.some((w) => w.vx < 0) && waves.some((w) => w.vx > 0));
});

test("level files keep their theme when saved and loaded", () => {
  const level = J.level.fromJSON({ theme: "jungle", tiles: ["...", "###"] });
  assert.equal(J.level.fromJSON(J.level.toText(level)).theme, "jungle");
  assert.equal(J.level.fromJSON({ tiles: ["...", "###"] }).theme, "classic", "old files get the classic look");
});

// ---------- World 3 and 4 hazards ----------

function strip(objects, extraRows) {
  const rows = [".".repeat(30), ".".repeat(30), ".".repeat(30), ".".repeat(30), ".".repeat(30), ".".repeat(30), ".".repeat(30), "#".repeat(30)];
  return J.world.create(J.level.fromJSON({ tiles: extraRows || rows, objects: [{ type: "spawn", x: 1, y: 6 }].concat(objects) }));
}

test("falling tree: creaks when you come near, falls (hurting), then lies as a log you can stand on", () => {
  const world = strip([{ type: "fallingtree", x: 15, y: 6, dir: "left" }]);
  const tree = world.entities.find((e) => e.type === "fallingtree");
  const p = J.physics.createPlayer(12 * T, 0);
  p.y = 7 * T - p.h;
  world.update(DT, p);
  assert.equal(tree.state, "creaking");
  let hurt = false;
  for (let i = 0; i < 60 * 3 && tree.state !== "down"; i++) {
    world.update(DT, p);
    if (tree.hurts(p)) hurt = true;
  }
  assert.ok(hurt, "it hits you on the way down");
  assert.equal(tree.state, "down");
  const away = J.physics.createPlayer(2 * T, 0);
  world.update(DT, away);
  assert.ok(tree.solid(), "the fallen log is solid");
  assert.ok(tree.solid().x < tree.pivotX, "it fell to the left");
});

test("buzz bit: its blade hurts, but you can stomp the drone on top", () => {
  const world = strip([{ type: "buzzbit", x: 10, y: 5, toX: 14, toY: 5 }]);
  const b = world.entities.find((e) => e.type === "buzzbit");
  world.update(DT, null);
  const below = J.physics.createPlayer(b.x, b.y + b.h - 10);
  assert.ok(b.hurts(below));
  assert.equal(b.onTouch(), "die");
  const above = J.physics.createPlayer(b.x, b.y - 30);
  above.y = b.y - above.h + 4;
  assert.ok(b.canBeStomped(above));
  assert.ok(b.onStomp(world, above) > 0);
  assert.equal(b.state, "falling");
});

test("gears and lava kill outright, even with hearts left", () => {
  const world = strip([{ type: "gear", x: 10, y: 5 }]);
  const g = world.entities.find((e) => e.type === "gear");
  assert.equal(g.onTouch(), "fatal");
  const p = J.physics.createPlayer(10 * T + 20, 6 * T);
  p.y = 7 * T - p.h;
  assert.ok(g.hurts(p));
  assert.equal(world.playStep(p, {}, DT), "die");
  assert.equal(p.hearts, 2, "no heart lost first: it's instant");

  const lava = J.level.fromJSON({ tiles: ["..........", "..........", "###LLL####", "##########"], objects: [{ type: "spawn", x: 1, y: 1 }] });
  const lw = J.world.create(lava);
  const q = J.physics.createPlayer(4 * T, 1 * T);
  let r = null;
  for (let i = 0; i < 120 && !r; i++) r = lw.playStep(q, {}, DT);
  assert.equal(r, "die");
  assert.equal(q.hearts, 2);
});

test("lights out: it gets dark past the marker and light again past a lights-on", () => {
  const world = strip([{ type: "lightsout", x: 8, y: 6 }, { type: "lightson", x: 20, y: 6 }]);
  const p = J.physics.createPlayer(4 * T, 6 * T);
  run(world, p, 0.5);
  assert.ok(!world.dark || world.dark < 0.05, "light before the marker");
  p.x = 12 * T;
  run(world, p, 3);
  assert.ok(world.dark > 0.9, "dark after it");
  p.x = 24 * T;
  run(world, p, 3);
  assert.ok(world.dark < 0.1, "light again");
});

// ---------- World 2's rail gang ----------

test("spike thrower throws rail spikes fast and flat, in a shallow arc", () => {
  const world = strip([{ type: "spikethrower", x: 14, y: 6 }]);
  const p = J.physics.createPlayer(6 * T, 6 * T);
  let spike = null;
  for (let i = 0; i < 60 * 4 && !spike; i++) {
    world.update(DT, p);
    spike = world.entities.find((e) => e.look === "spike");
  }
  assert.ok(spike, "it throws a spike");
  assert.ok(spike.vx < -250, "fast, toward the player");
  assert.ok(spike.vy < 0 && spike.gravity > 0, "rises a little then drops: an arc");
  assert.ok(Math.abs(spike.vy) < Math.abs(spike.vx), "flatter than it is high");
});

test("hammer chucker lobs hammers high so they come down on the player", () => {
  const world = strip([{ type: "hammerthrower", x: 16, y: 6 }]);
  const thrower = world.entities.find((e) => e.type === "hammerthrower");
  const p = J.physics.createPlayer(8 * T, 0);
  p.y = 7 * T - p.h;
  let hammer = null;
  for (let i = 0; i < 60 * 4 && !hammer; i++) {
    world.update(DT, p);
    hammer = world.entities.find((e) => e.look === "hammer");
  }
  assert.ok(hammer, "it throws a hammer");
  assert.ok(hammer.vy < -500 && hammer.gravity > 0, "thrown high: a parabola");
  let top = hammer.y,
    hit = false;
  for (let i = 0; i < 60 * 3 && hammer.state === "alive"; i++) {
    world.update(DT, p);
    top = Math.min(top, hammer.y);
    if (hammer.hurts(p)) hit = true;
  }
  assert.ok(top < thrower.y - 2 * T, "it arcs well above the thrower");
  assert.ok(hit, "and lands on a player who stands still");
  const above = onTopOf(thrower);
  assert.ok(thrower.canBeStomped(above, world), "it can be stomped");
});

test("World 2's levels have the rail gang in them", () => {
  const types = (prefix) => J.level.fromJSON(J.builtInLevels.find((l) => l.name.startsWith(prefix))).objects.map((o) => o.type);
  ["2-1", "2-2", "2-3"].forEach((n) => {
    const t = types(n);
    assert.ok(t.includes("spikethrower") || t.includes("hammerthrower"), n);
  });
});
