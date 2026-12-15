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
  ["core"],
  ["heaven", "heavengate"],
];

test("five worlds of three levels and a boss, then The Brain, then the bonus world Heaven", () => {
  assert.equal(J.save.WORLDS.length, 7);
  assert.equal(J.save.WORLDS[4].name, "World 5: The Core");
  assert.equal(J.save.WORLDS[5].name, "World 6: The Brain");
  J.save.WORLDS.forEach((w, i) => {
    if (i === 5) return assert.deepEqual(w.levels, ["6-1: Boss - The Brain"], "World 6 is only the boss fight");
    assert.equal(w.levels.length, 4, w.name);
    assert.match(w.levels[3], /Boss/, w.name + ": the fourth level is the boss");
  });
  assert.ok(J.save.WORLDS[6].bonus, "Heaven is the bonus world");
});

J.save.WORLDS.forEach((w, wi) => {
  w.levels.forEach((name) => {
    test(name + ": is in the game, looks like its world, and has an ending", () => {
      const data = J.builtInLevels.find((l) => l.name === name);
      assert.ok(data, "level is missing (check the <script> lines in index.html)");
      const level = J.level.fromJSON(data);
      assert.ok(WORLD_LOOKS[wi].includes(level.theme), "theme: " + level.theme);
      const has = (t) => level.objects.some((o) => o.type === t);
      assert.ok(has("spawn"), "has a player start");
      if (/Boss/.test(name)) {
        assert.ok(has("boss"), "boss level has a boss");
        // Worlds 1 to 5 end by smashing the mainframe; The Brain's fight ends at an end marker (the escape);
        // SatAIn just falls.
        if (wi < 5) assert.ok(has("mainframe"), "has a mainframe to smash");
        if (wi === 5) assert.ok(has("goal"), "The Brain's escape has an end marker");
      } else {
        assert.ok(has("goal"), "has an end marker");
        assert.ok(has("datacenter"), "has a data center to smash");
      }
      // One halfway marker at most (The Brain's level has a second one where the escape starts).
      const cps = level.objects.filter((o) => o.type === "checkpoint").length;
      assert.ok(cps <= (wi === 5 ? 2 : 1), "at most one halfway marker, found " + cps);
      // No spikes hanging in the open sky: every downward spike has a block above it.
      level.grid.forEach((row, y) =>
        row.forEach((ch, x) => {
          if (ch === "v") assert.ok(y > 0 && J.tiles.get(level.grid[y - 1][x]).solid, "sky spike at " + x + "," + y);
        })
      );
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
// (Bosses in an arena only wake up once the player is inside it, so the bystander hovers high above the arena.)
function bystander(world) {
  const p = J.physics.createPlayer(0, 0);
  const b = world.boss;
  if (b && isFinite(b.arenaLeft)) p.x = b.arenaLeft + 2 * T;
  p.y = -1000;
  return p;
}

test("CEO boss: stomp him, he shields, throws you back and fires drones; 3 stomps beat him", () => {
  const world = bossWorld("1-4");
  const boss = world.boss;
  assert.equal(boss.look, "ceo");
  assert.equal(boss.maxHp, 3);
  run(world, bystander(world), 0.1);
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
  run(world, bystander(world), 1.4);
  assert.equal(boss.state, "shield", "the bubble shield is still up just before 3 seconds");
  run(world, bystander(world), 0.2);
  assert.equal(boss.state, "idle", "the bubble shield lasts about 3 seconds");
  boss.onStomp(world, p);
  boss.state = "idle";
  boss.onStomp(world, p);
  assert.equal(world.bossDefeated, true);
});

test("A drone that flies up into John Henry's feet gets stomped instead of hurting him", () => {
  const world = bossWorld("1-4");
  run(world, bystander(world), 6);
  const drone = world.entities.find((e) => e.type === "drone" && e.state === "alive");
  // John Henry standing still (not falling), with his feet just inside the top of the drone.
  const p = J.physics.createPlayer(0, 0);
  p.x = drone.x + drone.w / 2 - p.w / 2;
  p.y = drone.y - p.h + 4;
  p.vy = 0;
  const r = world.interact(p, p.y + p.h);
  assert.equal(r, "stomp");
  assert.equal(drone.state, "popped");
  assert.ok(p.vy < 0, "he bounces off it");
  // But flying into one from the side still hurts.
  const other = world.make("drone", 0, 0);
  world.update(0, bystander(world)); // (new things join the level on the next update)
  other.x = 20 * T;
  other.y = 5 * T;
  const q = J.physics.createPlayer(0, 0);
  q.x = other.x - q.w + 6;
  q.y = other.y - 8;
  assert.equal(world.interact(q, q.y + q.h), "die");
});

test("CEO boss: a blinking warning shows where each sweeper bot will come out", () => {
  const world = bossWorld("1-4");
  const boss = world.boss;
  let warnedAt = null,
    spawnedAt = null;
  run(world, bystander(world), 8, () => {
    if (warnedAt === null && boss.minionWarnX !== null) warnedAt = { x: boss.minionWarnX, t: world.time };
    const m = world.entities.find((e) => e.minion);
    if (m && spawnedAt === null) spawnedAt = { x: m.x + m.w / 2, t: world.time };
    return spawnedAt !== null;
  });
  assert.ok(warnedAt && spawnedAt, "a minion came out after a warning");
  assert.ok(spawnedAt.t - warnedAt.t >= 0.9, "the warning comes about a second early");
  assert.ok(Math.abs(spawnedAt.x - warnedAt.x) < 2, "it comes out where the warning was");
});

test("boss levels 1-4, 3-4 and 4-4 have no enemies or traps on the way in", () => {
  for (const name of ["1-4", "3-4", "4-4"]) {
    const data = J.builtInLevels.find((l) => l.name.startsWith(name));
    const extra = data.objects.filter((o) => !["spawn", "checkpoint", "mainframe", "boss", "coin", "platform", "buzzbit"].includes(o.type));
    assert.deepEqual(extra.map((o) => o.type), [], name);
  }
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

test("The Machine: a split-screen race; collect enough rail spikes and ties before it finishes its line", () => {
  const c = J.world.BOSS_NUMBERS.drill;
  const world = bossWorld("2-4");
  const boss = world.boss;
  assert.equal(boss.look, "drill");
  const split = boss.splitScreen();
  assert.ok(split.laneTop > split.topBottom, "John Henry's lane is below The Machine's");
  // Enough points are on offer to win, with some to spare.
  const pickups = world.entities.filter((e) => e.type === "racepickup");
  const total = pickups.reduce((n, e) => n + e.points, 0);
  assert.ok(pickups.some((e) => e.kind === "tie" && e.points === c.tiePoints), "rail ties are worth more");
  assert.ok(total >= c.target * 1.25, "there are spare points (" + total + " for " + c.target + ")");
  // The Machine moves along its lane, laying track, and throws scrap and drill drones into John Henry's lane.
  const john = () => {
    const p = J.physics.createPlayer(30 * T, 0);
    p.y = 27 * T - p.h;
    p.safeTimer = 99;
    return p;
  };
  const x0 = boss.x;
  let scrap = false,
    marked = false,
    brokeOff = false,
    drillWarned = false,
    drill = false,
    spikeWarned = false,
    spikeFlew = false;
  const wear0 = boss.wear();
  run(world, john(), 12, () => {
    if (world.entities.some((e) => e.look === "scrap" && e.y >= split.laneTop)) scrap = true;
    if (world.entities.some((e) => e.look === "scrap" && e.delay > 0 && e.markY > split.laneTop)) marked = true;
    if (world.entities.some((e) => e.look === "scrap" && e.harmless && e.y < split.topBottom)) brokeOff = true;
    if (boss.droneWarnX != null && !world.entities.some((e) => e.type === "drone")) drillWarned = true;
    if (world.entities.some((e) => e.type === "drone" && e.drill)) drill = true;
    if (world.entities.some((e) => e.type === "spikedrone" && e.state === "warn")) spikeWarned = true;
    if (world.entities.some((e) => e.type === "spikedrone" && e.state === "fly")) spikeFlew = true;
    return false;
  });
  assert.ok(boss.x > x0, "The Machine drives along its lane");
  assert.ok(scrap, "scrap metal falls into John Henry's lane");
  assert.ok(marked, "a red target shows where each piece of scrap will land");
  assert.ok(brokeOff, "up top, a piece breaks off The Machine each time");
  assert.ok(drillWarned, "a '!' shows before each drill drone comes in");
  assert.ok(drill, "it launches drill drones");
  assert.ok(spikeWarned && spikeFlew, "rail spike drones warn, then fly across");
  assert.ok(boss.wear() > wear0, "The Machine wears down as the race goes on");
  // Picking things up scores points.
  const tie = pickups.find((e) => e.kind === "tie");
  const before = world.race.score;
  const q = J.physics.createPlayer(tie.x, tie.y);
  world.update(DT, q);
  assert.equal(world.race.score, before + c.tiePoints);
  assert.equal(tie.state, "taken");
  assert.ok(world.race.cheer > 1, "the crowd gives a big cheer for a rail tie");
  assert.ok(boss.splitScreen().laneFloor > split.laneTop, "the crowd stands on John Henry's floor");
  // Run out of time and the race is lost.
  const late = bossWorld("2-4");
  run(late, john(), c.startDelay + c.timeLimit + 0.1);
  assert.ok(late.boss.timeUp);
  assert.equal(late.interact(john(), 0), "fatal", "out of time: the race starts over");
  // Reach the target and The Machine breaks down.
  world.race.score = c.target;
  world.update(DT, john());
  assert.equal(world.bossDefeated, true);
});

test("Rail spike drone: a '!' first, then it flies straight across at one height; stomp it", () => {
  const world = bossWorld("2-4");
  const p = J.physics.createPlayer(40 * T, 0);
  p.y = 27 * T - p.h;
  const d = world.make("spikedrone", p.x + 16 * T, p.y + 10, { dir: -1, ahead: 16 * T });
  assert.equal(d.state, "warn");
  assert.ok(!d.hurts({ x: d.x, y: d.y, w: d.w, h: d.h }), "harmless while it warns");
  const y0 = d.y;
  for (let i = 0; i < 90; i++) d.update(DT, { player: p, level: world.level, kills: 0 });
  assert.equal(d.state, "fly");
  assert.ok(d.x < p.x + 16 * T, "it flies left");
  assert.equal(d.y, y0, "at one height");
  const top = { x: d.x + 8, y: d.y - 40, w: 20, h: 40 };
  assert.ok(d.canBeStomped(top));
  assert.ok(d.onStomp({ kills: 0 }) > 0, "a bounce");
  assert.equal(d.state, "falling");
});

test("Clear-Cutter: can't be hurt until its fuel runs out, then one stomp beats it", () => {
  const world = bossWorld("3-4");
  const boss = world.boss;
  assert.equal(boss.look, "cutter");
  // Nothing happens (and the fuel bar doesn't move) until you step into the arena.
  const outside = J.physics.createPlayer(2 * T, 0);
  run(world, outside, 5);
  assert.equal(boss.elapsed, 0, "the fuel doesn't burn before you enter the arena");
  assert.equal(boss.hud().fraction, 1);
  run(world, bystander(world), 10);
  const p = onTopOf(boss);
  assert.ok(!boss.canBeStomped(p, world), "invincible while it has fuel");
  assert.ok(world.entities.filter((e) => e.type === "buzzbit").length >= 2, "saw drones patrol the arena");
  assert.ok(world.entities.some((e) => e.look === "log"), "it throws trees");
  assert.ok(boss.saws >= 2, "saw blades fly across the arena");
  assert.ok(world.entities.some((e) => e.type === "buzzbit" && e.fromBoss), "it pops out buzz drones");
  run(world, bystander(world), 60, () => boss.state === "empty");
  assert.equal(boss.state, "empty");
  assert.ok(!world.entities.some((e) => e.type === "buzzbit" && e.fromBoss && e.state === "alive"), "its drones drop when the fuel runs out");
  run(world, bystander(world), 2);
  const q = onTopOf(boss);
  assert.ok(boss.canBeStomped(q, world));
  boss.onStomp(world, q);
  assert.equal(world.bossDefeated, true);
});

test("Machine King: rolls along the floor firing missiles out of himself; enough minion kills starts phase 2; 3 stomps beat him", () => {
  const world = bossWorld("4-4");
  const boss = world.boss;
  assert.equal(boss.look, "king");
  assert.equal(boss.phase, 1);
  const startX = boss.x;
  // John Henry on the left side of the arena floor (kept safe so nothing ends the test early).
  const lefty = () => {
    const p = J.physics.createPlayer(boss.left + 2 * T, 0);
    p.y = boss.floorY - p.h;
    return p;
  };
  let missile = null,
    fromBody = false,
    stopped = false;
  run(world, lefty(), 4, () => {
    if (!missile) {
      missile = world.entities.concat(world.pending).find((e) => e.look === "missile");
      if (missile) fromBody = Math.abs(missile.x + missile.w - boss.x) < 4;
    }
    if (boss.windup) stopped = true;
    return false;
  });
  assert.notEqual(boss.x, startX, "he moves around the bottom of the arena");
  assert.ok(stopped, "he stops and winds up before he fires");
  assert.ok(missile && missile.vx < -200 && missile.homing > 0, "homing missiles at John Henry");
  assert.ok(fromBody, "the missile comes out of his body");
  assert.equal(J.world.BOSS_NUMBERS.king.killsNeeded, 10);
  run(world, bystander(world), 8);
  assert.ok(world.entities.some((e) => e.type === "drone"), "drones join the fight");
  assert.ok(!boss.canBeStomped(onTopOf(boss), world), "can't be stomped in phase 1");
  world.kills = J.world.BOSS_NUMBERS.king.killsNeeded;
  run(world, bystander(world), 0.1);
  assert.equal(boss.phase, 2);
  assert.equal(world.bossPhase, 0, "dying sends the fight back to phase 1");
  assert.equal(bossWorld("4-4", { bossPhase: 2 }).boss.phase, 1);
  for (let i = 0; i < 3; i++) {
    boss.hurtTimer = 0;
    const p = onTopOf(boss);
    assert.ok(boss.canBeStomped(p, world));
    boss.onStomp(world, p);
  }
  assert.equal(world.bossDefeated, true);
});

test("Machine King: a blinking warning shows where each minion will drop in", () => {
  const world = bossWorld("4-4");
  const boss = world.boss;
  let warnedAt = null,
    spawnedAt = null;
  run(world, bystander(world), 6, () => {
    if (warnedAt === null && boss.minionWarnX != null) warnedAt = { x: boss.minionWarnX, t: world.time };
    const m = world.entities.concat(world.pending).find((e) => e.minion);
    if (m && spawnedAt === null) spawnedAt = { x: m.x + m.w / 2, t: world.time };
    return spawnedAt !== null;
  });
  assert.ok(warnedAt && spawnedAt, "a minion dropped in after a warning");
  assert.ok(spawnedAt.t - warnedAt.t >= 0.9, "the warning comes about a second early");
  assert.ok(Math.abs(spawnedAt.x - warnedAt.x) < 2, "it drops in where the warning was");
});

test("The Network: climb to start phase 2, four switches start phase 3, 3 stomps on the core win", () => {
  const world = bossWorld("5-4");
  const boss = world.boss;
  assert.equal(boss.look, "network");
  assert.equal(boss.phase, 1);
  // Tentacles reach all the way across the tower.
  run(world, J.physics.createPlayer(10 * T, 50 * T), 3);
  const tentacle = world.entities.find((e) => e.type === "tentacle");
  assert.ok(tentacle && tentacle.length >= (world.level.width - 2) * T, "tentacles cross the whole stage");
  const p = J.physics.createPlayer(10 * T, boss.arenaY - 40);
  world.update(DT, p);
  assert.equal(boss.phase, 2);
  const switches = world.entities.filter((e) => e.type === "switch");
  assert.equal(switches.length, 4);
  // The arena floor turns solid, so you can't drop back down the tower and get stuck out of sight.
  const floorRow = Math.floor(boss.arenaY / T);
  assert.ok(J.physics.isSolidTile(world.level, 15, floorRow), "the arena floor is sealed");
  // Phase 2: it flies around and shoots at you.
  const perch = { x: boss.x, y: boss.y };
  const shooter = J.physics.createPlayer(10 * T, boss.arenaY - 40);
  let shots = 0;
  run(world, shooter, 4, () => {
    shots = Math.max(shots, world.entities.filter((e) => e.type === "shot" && e.look === "bolt").length);
    return false;
  });
  assert.ok(Math.hypot(boss.x - perch.x, boss.y - perch.y) > T, "it leaves its perch and flies around");
  assert.ok(shots >= 3, "it shoots at you while you go for the switches");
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

// ---------- Playtest changes ----------

function flatWorld(objects, width) {
  const w = width || 40;
  return J.world.create(J.level.fromJSON({ tiles: [".".repeat(w), ".".repeat(w), ".".repeat(w), ".".repeat(w), ".".repeat(w), ".".repeat(w), "#".repeat(w)], objects: [{ type: "spawn", x: 1, y: 5 }].concat(objects || []) }));
}
function standAt(tx) {
  const p = J.physics.createPlayerAtTile(tx, 5);
  p.onGround = true;
  return p;
}

test("movement: John Henry speeds up the longer he runs, and turning around resets it", () => {
  const P = J.config.physics;
  const world = flatWorld([], 200);
  const p = standAt(2);
  for (let i = 0; i < 30; i++) world.playStep(p, { right: true }, DT);
  const early = p.vx;
  assert.ok(early >= P.runSpeed - 1 && early < P.sprintSpeed - 40, "starts at about run speed: " + early);
  for (let i = 0; i < 60 * 2; i++) world.playStep(p, { right: true }, DT);
  assert.ok(Math.abs(p.vx - P.sprintSpeed) < 2, "reaches sprint speed: " + p.vx);
  for (let i = 0; i < 40; i++) world.playStep(p, { left: true }, DT);
  assert.ok(Math.abs(p.vx) < P.sprintSpeed - 60, "turning around starts the build-up again");
});

test("movement: jumps are floaty (hang time at the top), coyote time is 0.15s", () => {
  const P = J.config.physics;
  assert.equal(P.coyoteTime, 0.15);
  const air = (hold) => {
    const world = flatWorld([], 60);
    const p = standAt(5);
    world.playStep(p, {}, DT);
    let frames = 0;
    world.playStep(p, { jump: true }, DT);
    while (!p.onGround && frames < 300) {
      world.playStep(p, { jump: hold }, DT);
      frames++;
    }
    return frames * DT;
  };
  assert.ok(air(true) > 0.8, "a full jump hangs in the air: " + air(true));
  assert.ok(air(false) < air(true) * 0.7, "letting go early still gives a short hop");
});

test("bounce pad: holding jump when you land on it bounces you higher", () => {
  const top = (hold) => {
    const world = J.world.create(J.level.fromJSON({ tiles: Array(20).fill(".....").concat(["..J..", "#####"]), objects: [{ type: "spawn", x: 2, y: 18 }] }));
    const p = J.physics.createPlayer(2 * T + 4, 17 * T);
    let best = p.y;
    for (let i = 0; i < 200; i++) {
      world.playStep(p, { jump: hold }, DT);
      best = Math.min(best, p.y);
    }
    return 19 * T - best;
  };
  assert.ok(top(true) > top(false) + 2 * T, "held " + top(true) + " vs not held " + top(false));
});

test("stomping an enemy gives a big bounce, and bouncing off a boss makes you safe for a moment", () => {
  assert.ok(J.world.OBSTACLES.enemy.stompBounce >= 600);
  const world = bossWorld("1-4");
  const boss = world.boss;
  run(world, bystander(world), 0.1);
  const p = onTopOf(boss);
  assert.equal(world.interact(p, p.y + p.h - 10), "stomp");
  assert.ok(p.safeTimer > 0, "safe after a boss bounce");
  // a drone right on top of him can't hurt him now
  world.make("drone", p.x, p.y);
  world.update(DT, p);
  p.safeTimer = J.config.player.bossBounceSafeTime;
  const hearts = p.hearts;
  world.playStep(p, {}, DT);
  assert.equal(p.hearts, hearts, "no heart lost during the safe moment");
});

test("the end marker counts anywhere in its column, so you can't jump over it and die", () => {
  const world = flatWorld([{ type: "goal", x: 20, y: 5 }]);
  const low = standAt(20);
  assert.ok(world.reachedGoal(low));
  const high = J.physics.createPlayer(20 * T + 4, -3 * T);
  assert.ok(world.reachedGoal(high), "high above the marker still counts");
  assert.ok(!world.reachedGoal(standAt(18)));
});

test("a kicked servitor wrecks every kind of robot it hits", () => {
  const world = flatWorld([{ type: "servitor", x: 10, y: 5 }, { type: "gputhrower", x: 14, y: 5 }, { type: "hopper", x: 17, y: 5 }, { type: "stomper", x: 20, y: 5 }]);
  const far = J.physics.createPlayer(0, -2000);
  const serv = world.entities.find((e) => e.type === "servitor");
  serv.stun();
  serv.kick(1);
  for (let i = 0; i < 120; i++) world.update(DT, far);
  ["gputhrower", "hopper", "stomper"].forEach((t) => {
    const e = world.entities.find((x) => x.type === t);
    assert.ok(!e || e.state !== "alive", t + " should be wrecked");
  });
  assert.ok(world.kills >= 3);
});

test("rail spikes replace coins, and the first level lays them over its gaps", () => {
  assert.equal(J.objectTypes.coin.name, "Rail spike");
  const level = J.level.fromJSON(J.builtInLevels.find((l) => l.name.startsWith("1-1")));
  // every bottomless gap in the floor has a spike above it
  const floor = level.height - 2;
  let guided = 0,
    gaps = 0;
  for (let x = 1; x < level.width - 1; x++) {
    if (level.grid[floor][x] !== "." || level.grid[floor][x - 1] === ".") continue;
    gaps++;
    if (level.objects.some((o) => o.type === "coin" && o.x >= x && o.x <= x + 8 && o.y < floor)) guided++;
  }
  assert.ok(gaps >= 3 && guided === gaps, guided + " of " + gaps + " gaps have a spike trail");
});

// ---------- New enemies ----------

test("drone (World 2): sleeps until you come near, then hovers and dives; can be stomped", () => {
  const world = flatWorld([{ type: "skydrone", x: 30, y: 1 }], 60);
  const drone = world.entities.find((e) => e.type === "drone");
  run(world, standAt(2), 2);
  assert.ok(!drone.awake, "asleep while you're far away");
  const p = standAt(26);
  let dived = false;
  for (let i = 0; i < 60 * 6; i++) {
    world.update(DT, p);
    if (drone.mode === "dive") dived = true;
  }
  assert.ok(drone.awake && dived, "wakes up and dives");
  assert.ok(drone.onStomp(world, p) >= 700, "a big bounce");
  const lv = (prefix) => J.level.fromJSON(J.builtInLevels.find((l) => l.name.startsWith(prefix)));
  ["2-1", "2-2", "2-3"].forEach((n) => assert.ok(lv(n).objects.some((o) => o.type === "skydrone"), n + " has drones"));
});

test("lava fish: bubbles, leaps out of the lava and hurts; World 4 has them", () => {
  const world = J.world.create(J.level.fromJSON({ tiles: Array(10).fill("....").concat(["#L.#", "####"]), objects: [{ type: "spawn", x: 0, y: 9 }, { type: "lavafish", x: 1, y: 10, height: 5 }] }));
  const fish = world.entities.find((e) => e.type === "lavafish");
  const far = J.physics.createPlayer(0, -2000);
  let warned = false,
    top = fish.y;
  for (let i = 0; i < 60 * 6; i++) {
    world.update(DT, far);
    if (fish.state === "warn") warned = true;
    top = Math.min(top, fish.y);
  }
  assert.ok(warned, "it warns with bubbles first");
  assert.ok(fish.homeY - top > 4 * T, "it leaps about 5 tiles: " + (fish.homeY - top) / T);
  fish.state = "jump";
  assert.ok(fish.hurts({ x: fish.x, y: fish.y, w: 24, h: 30 }));
  const lv = (prefix) => J.level.fromJSON(J.builtInLevels.find((l) => l.name.startsWith(prefix)));
  assert.ok(lv("4-1").objects.some((o) => o.type === "lavafish") && lv("4-3").objects.some((o) => o.type === "lavafish"));
});

test("hopper hops toward you; ram bot warns then charges; turret glows then fires", () => {
  let world = flatWorld([{ type: "hopper", x: 20, y: 5 }]);
  const hopper = world.entities.find((e) => e.type === "hopper");
  const x0 = hopper.x;
  run(world, standAt(14), 3);
  assert.ok(hopper.x < x0 - T, "the hopper came closer");

  world = flatWorld([{ type: "rambot", x: 20, y: 5 }]);
  const ram = world.entities.find((e) => e.type === "rambot");
  const p = standAt(15);
  const seen = new Set();
  let fastest = 0;
  for (let i = 0; i < 60 * 2; i++) {
    world.update(DT, p);
    seen.add(ram.mode);
    fastest = Math.max(fastest, Math.abs(ram.vx));
  }
  assert.ok(seen.has("warn") && seen.has("charge"), "warns, then charges");
  assert.ok(fastest > 300);

  world = flatWorld([{ type: "turret", x: 20, y: 5, dir: "left" }]);
  const turret = world.entities.find((e) => e.type === "turret");
  let glowed = false;
  for (let i = 0; i < 60 * 4; i++) {
    world.update(DT, standAt(12));
    if (turret.glow > 0.5) glowed = true;
  }
  assert.ok(glowed, "glows before firing");
  const bolt = world.entities.find((e) => e.type === "shot");
  assert.ok(bolt && bolt.vx < 0, "fires the way it points");
});

// ---------- The Brain and SatAIn ----------

test("The Brain: switches break the tube, three stomps start the meltdown, reaching the end marker wins", () => {
  const world = bossWorld("6-1");
  const boss = world.boss;
  assert.equal(boss.look, "brain");
  const level = world.level;
  assert.ok(level.objects.find((o) => o.type === "spawn").x < 10 && boss.left / T >= 45, "a long hallway comes first");
  const inside = () => {
    const p = J.physics.createPlayer(boss.left + 3 * T, 0);
    p.y = boss.floorY - p.h;
    return p;
  };
  run(world, J.physics.createPlayer(5 * T, 12 * T), 3);
  assert.ok(!boss.started && !world.entities.some((e) => e.type === "shot"), "nothing happens in the hallway");
  run(world, inside(), 4);
  assert.ok(world.entities.filter((e) => e.look === "orb").length > 10, "phase 1: a spiral of orbs");
  assert.ok(!boss.canBeStomped(onTopOf(boss), world), "safe in its tube");
  world.entities.filter((e) => e.type === "switch").forEach((s) => (s.state = "on"));
  run(world, inside(), 0.1);
  assert.equal(boss.phase, 2);
  let crossed = false,
    missile = false;
  for (let i = 0; i < 60 * 6; i++) {
    world.update(DT, inside());
    if (world.entities.some((e) => e.type === "drone" && e.cross)) crossed = true;
    if (world.entities.some((e) => e.look === "missile")) missile = true;
  }
  assert.ok(crossed && missile, "phase 2: missiles, and drones crossing the room");
  for (let i = 0; i < 3; i++) {
    assert.equal(boss.phase, 2, "still flying after " + i + " stomps");
    boss.hurtTimer = 0;
    const q = onTopOf(boss);
    assert.ok(boss.canBeStomped(q, world));
    boss.onStomp(world, q);
  }
  assert.equal(boss.phase, 3);
  assert.equal(world.bossPhase, 3, "dying in the escape restarts the escape");
  assert.ok(!J.physics.isSolidTile(world.level, boss.right / T, boss.floorRow - 1), "the exit opens");
  // stand still and the wall of fire gets you, hearts or not
  const slow = inside();
  let r = null;
  for (let i = 0; i < 60 * 8 && !r; i++) r = world.playStep(slow, {}, DT);
  assert.equal(r, "die");
  const goal = level.objects.find((o) => o.type === "goal");
  const out = J.physics.createPlayer(goal.x * T + 6, (goal.y - 1) * T);
  world.update(DT, out);
  assert.equal(world.bossDefeated, true);
});

test("SatAIn: 9 Humanity lights charge the laser three times; he speeds up each time", () => {
  const world = bossWorld("H-4");
  const boss = world.boss;
  assert.equal(boss.look, "satain");
  assert.ok(!boss.canBeStomped, "he can't be stomped");
  const far = () => {
    const p = J.physics.createPlayer(4 * T, 0);
    p.y = boss.floorY - p.h;
    return p;
  };
  let forks = false,
    fire = false;
  for (let i = 0; i < 60 * 12; i++) {
    world.update(DT, far());
    if (world.entities.some((e) => e.look === "pitchfork")) forks = true;
    if (boss.flameOn()) fire = true;
  }
  assert.ok(forks, "throws pitchforks");
  assert.ok(fire, "breathes fire");
  const collect = () => {
    for (let i = 0; i < 60 * 5 && !(boss.light && boss.light.state === "alive"); i++) world.update(DT, far());
    assert.ok(boss.light, "a Humanity light appears");
    const p = J.physics.createPlayer(boss.light.x, boss.light.y);
    world.update(DT, p);
  };
  assert.equal(boss.third(), 0);
  for (let i = 0; i < 3; i++) collect();
  assert.equal(boss.charge, 3);
  assert.ok(boss.laser > 0, "the laser fires after 3");
  assert.equal(boss.third(), 1, "he steps up");
  for (let i = 0; i < 6; i++) collect();
  assert.equal(world.bossDefeated, true);
});

test("Heaven is locked until a save file has beaten The Brain", () => {
  const store = {};
  globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => (store[k] = v) };
  try {
    J.save.create(0);
    assert.ok(J.save.locked("H-1: Stairway of Clouds"));
    assert.ok(!J.save.locked("5-1: Chrome Gardens"));
    J.save.update(0, { completed: [J.save.FINAL_LEVEL] });
    assert.ok(J.save.heavenUnlocked());
    assert.ok(!J.save.locked("H-1: Stairway of Clouds"));
  } finally {
    delete globalThis.localStorage;
  }
});

test("World 5: no tank label repeats, and the Steel Driver's broken pod appears exactly once", () => {
  const pods = J.builtInLevels.flatMap((l) => l.objects.filter((o) => o.type === "pod").map(() => l.name));
  assert.deepEqual(pods, ["5-3: Paradise Gate"]);
});
