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
      assert.equal(level.theme, THEMES[wi], "theme");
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

function bossArena() {
  const rows = [];
  for (let y = 0; y < 10; y++) rows.push("#" + ".".repeat(28) + "#");
  rows.push("#".repeat(30));
  return J.level.fromJSON({
    theme: "desert",
    tiles: rows,
    objects: [{ type: "boss", x: 20, y: 8 }, { type: "spawn", x: 3, y: 9 }],
  });
}

test("boss: stomping it takes a hit point, and it can't be hurt again straight away", () => {
  const level = bossArena();
  const world = J.world.create(level);
  const boss = world.boss;
  assert.equal(boss.hp, J.world.BOSSES.desert.hp);
  for (let i = 0; i < 30; i++) world.update(DT, null); // let it land
  const p = J.physics.createPlayer(boss.x + 18, boss.y - 30 - 4);
  p.vy = 300;
  p.y += 6;
  assert.equal(world.interact(p, boss.y - 2), "stomp");
  assert.equal(boss.hp, boss.maxHp - 1);
  assert.ok(boss.hurtTimer > 0);
  p.vy = 300;
  world.interact(p, boss.y - 2);
  assert.equal(boss.hp, boss.maxHp - 1, "no second hit while it's flashing");
});

test("boss: touching it from the side kills you", () => {
  const world = J.world.create(bossArena());
  const boss = world.boss;
  for (let i = 0; i < 30; i++) world.update(DT, null);
  const p = J.physics.createPlayer(boss.x - 10, boss.y + boss.h - 30);
  assert.equal(world.interact(p, p.y + p.h), "die");
});

test("boss: charges into a wall, gets dizzy, and is beaten after its last hit", () => {
  const world = J.world.create(bossArena());
  const boss = world.boss;
  const p = J.physics.createPlayer(3 * T, 9 * T);
  let sawDizzy = false;
  for (let i = 0; i < 60 * 8 && !sawDizzy; i++) {
    world.update(DT, p);
    if (boss.state === "dizzy") sawDizzy = true;
  }
  assert.ok(sawDizzy, "it should charge and hit a wall");
  for (let hit = 0; hit < boss.maxHp; hit++) {
    boss.hurtTimer = 0;
    boss.stomp(world);
  }
  assert.equal(boss.state, "broken");
  assert.equal(world.bossDefeated, true);
});

test("boss: later worlds' bosses fire bolts that hurt", () => {
  const level = bossArena();
  level.theme = "canyon";
  const world = J.world.create(level);
  const boss = world.boss;
  const p = J.physics.createPlayer(3 * T, 9 * T + 2);
  for (let i = 0; i < 60 * 12 && boss.bolts.length === 0; i++) world.update(DT, p);
  assert.ok(boss.bolts.length > 0, "it should fire a bolt");
  const b = boss.bolts[0];
  const victim = J.physics.createPlayer(b.x, b.y - 10);
  assert.equal(world.interact(victim, victim.y + victim.h), "die");
});

test("each world's boss is tougher than the last", () => {
  const B = J.world.BOSSES;
  for (let i = 1; i < THEMES.length; i++) {
    assert.ok(B[THEMES[i]].hp >= B[THEMES[i - 1]].hp);
    assert.ok(B[THEMES[i]].chargeSpeed > B[THEMES[i - 1]].chargeSpeed);
  }
});

test("level files keep their theme when saved and loaded", () => {
  const level = J.level.fromJSON({ theme: "jungle", tiles: ["...", "###"] });
  assert.equal(J.level.fromJSON(J.level.toText(level)).theme, "jungle");
  assert.equal(J.level.fromJSON({ tiles: ["...", "###"] }).theme, "classic", "old files get the classic look");
});
