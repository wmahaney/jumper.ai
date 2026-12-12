// Automated checks for the physics engine and level loading.
// Run them with:  npm test   (needs Node.js installed)
// Nothing else to install: this uses the test runner built into Node.js.

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

for (const f of ["config.js", "tiles.js", "level.js", "physics.js", "world.js"]) {
  require(path.join(__dirname, "..", "js", f));
}
const J = globalThis.Jumper;
const T = J.config.TILE_SIZE;
const DT = J.config.FIXED_STEP;

// Build a level from rows of characters, e.g. ["....", "####"].
function makeLevel(rows) {
  return J.level.fromJSON({ tiles: rows, objects: [] });
}

function run(p, level, input, frames) {
  const events = [];
  for (let i = 0; i < frames; i++) events.push(...J.physics.step(p, level, input, DT));
  return events;
}

const IDLE = { left: false, right: false, jump: false, down: false };
const flat = () => makeLevel(["..........", "..........", "..........", "..........", "..........", "##########"]);

test("player falls and lands on the floor, then stays there", () => {
  const level = flat();
  const p = J.physics.createPlayer(100, 0);
  const events = run(p, level, IDLE, 120);
  assert.equal(p.onGround, true);
  assert.equal(p.y + p.h, 5 * T, "feet should be exactly on top of the floor row");
  assert.ok(events.includes("land"));
  run(p, level, IDLE, 600); // 10 more seconds
  assert.equal(p.y + p.h, 5 * T, "should not sink through the floor");
});

test("jump reaches roughly the expected height", () => {
  const level = makeLevel([...Array(20).fill("".padEnd(10, ".")), "##########"]);
  const p = J.physics.createPlayerAtTile(4, 19);
  run(p, level, IDLE, 5);
  const groundY = p.y;
  let minY = p.y;
  J.physics.step(p, level, { ...IDLE, jump: true }, DT);
  for (let i = 0; i < 90; i++) {
    J.physics.step(p, level, { ...IDLE, jump: true }, DT);
    minY = Math.min(minY, p.y);
  }
  const height = groundY - minY;
  const P = J.config.physics;
  const expected = (P.jumpSpeed * P.jumpSpeed) / (2 * P.gravity); // v^2 / 2g
  assert.ok(Math.abs(height - expected) < 15, `jump height ${height.toFixed(1)} vs expected ${expected.toFixed(1)}`);
  assert.equal(p.onGround, true, "should be back on the ground");
});

test("letting go of jump early gives a shorter jump", () => {
  const level = makeLevel([...Array(20).fill("".padEnd(10, ".")), "##########"]);
  const peak = (holdFrames) => {
    const p = J.physics.createPlayerAtTile(4, 19);
    run(p, level, IDLE, 5);
    const start = p.y;
    let minY = p.y;
    for (let i = 0; i < 90; i++) {
      J.physics.step(p, level, { ...IDLE, jump: i < holdFrames }, DT);
      minY = Math.min(minY, p.y);
    }
    return start - minY;
  };
  assert.ok(peak(4) < peak(60) * 0.6);
});

test("walls stop the player", () => {
  const level = makeLevel(["..........", "......#...", "......#...", "##########"]);
  const p = J.physics.createPlayerAtTile(2, 2);
  run(p, level, { ...IDLE, right: true }, 120);
  assert.equal(p.x + p.w, 6 * T, "right side should rest against the wall");
  assert.equal(p.vx, 0);
});

test("the level edges act as walls", () => {
  const level = flat();
  const p = J.physics.createPlayerAtTile(1, 4);
  run(p, level, { ...IDLE, left: true }, 120);
  assert.equal(p.x, 0);
});

test("ceiling stops an upward jump", () => {
  const level = makeLevel(["..........", "####......", "..........", "..........", "##########"]);
  const p = J.physics.createPlayerAtTile(1, 3);
  run(p, level, IDLE, 5);
  J.physics.step(p, level, { ...IDLE, jump: true }, DT);
  let minY = p.y;
  for (let i = 0; i < 30; i++) {
    J.physics.step(p, level, { ...IDLE, jump: true }, DT);
    minY = Math.min(minY, p.y);
  }
  assert.ok(minY >= 2 * T - 0.001, "head should not go into the ceiling");
});

test("one-way platform: pass through from below, land from above, drop with Down", () => {
  const level = makeLevel(["..........", "..........", "..........", "...----...", "..........", "##########"]);
  const p = J.physics.createPlayerAtTile(4, 4);
  run(p, level, IDLE, 5);
  // Jump up through it and land on top.
  run(p, level, { ...IDLE, jump: true }, 60);
  run(p, level, IDLE, 30);
  assert.equal(p.y + p.h, 3 * T, "should stand on the platform");
  assert.equal(p.groundTile, "-");
  // Hold Down to drop through.
  run(p, level, { ...IDLE, down: true }, 30);
  assert.equal(p.y + p.h, 5 * T, "should be back on the floor");
});

test("bounce pad launches the player upward", () => {
  const level = makeLevel([...Array(12).fill(".........."), "....J.....", "##########"]);
  const p = J.physics.createPlayerAtTile(4, 0);
  const events = run(p, level, IDLE, 60);
  assert.ok(events.includes("bounce"));
});

test("spikes kill the player", () => {
  const level = makeLevel(["..........", "..........", "....^.....", "##########"]);
  const p = J.physics.createPlayerAtTile(4, 0);
  const events = run(p, level, IDLE, 60);
  assert.ok(events.includes("die"));
  assert.equal(p.dead, true);
});

test("falling out of the bottom of the level kills the player", () => {
  const level = makeLevel(["..........", ".........."]);
  const p = J.physics.createPlayerAtTile(4, 0);
  const events = run(p, level, IDLE, 120);
  assert.ok(events.includes("die"));
});

test("ice is slippery: you slide further after letting go", () => {
  const slide = (ch) => {
    const level = makeLevel([..."....".split("").map(() => "".padEnd(40, ".")), "".padEnd(40, ch)]);
    const p = J.physics.createPlayerAtTile(2, 3);
    run(p, level, { ...IDLE, right: true }, 120);
    const x0 = p.x;
    run(p, level, IDLE, 120);
    return p.x - x0;
  };
  assert.ok(slide("I") > slide("#") * 3);
});

test("coyote time: can jump just after running off a ledge", () => {
  const level = makeLevel([...Array(10).fill("".padEnd(30, ".")), "#####".padEnd(30, ".")]);
  const p = J.physics.createPlayerAtTile(3, 9);
  run(p, level, IDLE, 5);
  // Run right until we leave the ledge.
  let frames = 0;
  while (p.onGround && frames < 200) {
    J.physics.step(p, level, { ...IDLE, right: true }, DT);
    frames++;
  }
  assert.equal(p.onGround, false);
  run(p, level, { ...IDLE, right: true }, 3); // 3 frames late (0.05 s)
  const events = run(p, level, { ...IDLE, right: true, jump: true }, 1);
  assert.ok(events.includes("jump"));
});

test("jump buffer: pressing jump just before landing still jumps", () => {
  const level = flat();
  const p = J.physics.createPlayerAtTile(4, 0);
  // Fall until we are just above the floor.
  while (p.y + p.h < 5 * T - 20) J.physics.step(p, level, IDLE, DT);
  const events = run(p, level, { ...IDLE, jump: true }, 10);
  assert.ok(events.includes("jump"));
});

test("level files round-trip through save and load", () => {
  const level = J.level.createEmpty(20, 10, "Round trip", true);
  J.level.setTile(level, 5, 5, "I");
  level.objects.push({ type: "coin", x: 6, y: 4 });
  const text = J.level.toText(level);
  const loaded = J.level.fromJSON(JSON.parse(text));
  assert.deepEqual(J.level.toJSON(loaded), J.level.toJSON(level));
});

test("loading rejects files that are not levels", () => {
  assert.throws(() => J.level.fromJSON({ format: "something-else", tiles: ["#"] }));
  assert.throws(() => J.level.fromJSON({ name: "no tiles" }));
});

test("built-in levels load without errors", () => {
  require(path.join(__dirname, "..", "tools", "sim.js")).loadGame(); // every level listed in index.html
  assert.ok(J.builtInLevels.length >= 23);
  for (const data of J.builtInLevels) {
    const level = J.level.fromJSON(data);
    assert.ok(level.objects.some((o) => o.type === "spawn"), `${level.name} should have a player start`);
  }
});

test("flat test level: player can run the whole length without getting stuck", () => {
  const level = J.level.fromJSON(J.builtInLevels.find((l) => l.name === "Flat test level"));
  const s = J.level.findSpawn(level);
  const p = J.physics.createPlayerAtTile(s.x, s.y);
  run(p, level, { ...IDLE, right: true }, 60 * 15);
  assert.equal(p.x + p.w, level.width * T, "should reach the right edge");
  assert.equal(p.dead, false);
});

// ---------- Hazards and obstacles ----------

function makeLevelWith(rows, objects) {
  return J.level.fromJSON({ tiles: rows, objects: objects || [] });
}

// Runs one game step the same way js/game.js does. Returns "die", "stomp" or null.
function gameStep(p, level, world, input) {
  world.update(DT, p);
  if (world.interact(p, p.y + p.h) === "die") return "die";
  const prevBottom = p.y + p.h;
  const events = J.physics.step(p, level, input, DT, world.solids());
  if (events.includes("die")) return "die";
  return world.interact(p, prevBottom);
}

function runGame(p, level, world, input, frames) {
  const results = [];
  for (let i = 0; i < frames; i++) {
    const r = gameStep(p, level, world, input);
    if (r) results.push(r);
    if (r === "die") break;
  }
  return results;
}

const wide = (n, ch = ".") => "".padEnd(n, ch);

test("fire blocks kill the player", () => {
  const level = makeLevel([wide(10), wide(10), "....FF....", wide(10, "#")]);
  const p = J.physics.createPlayerAtTile(4, 0);
  assert.ok(run(p, level, IDLE, 60).includes("die"));
});

test("spikes pointing down kill you when you jump into them", () => {
  const level = makeLevel([wide(10), "vvvvvvvvvv", wide(10), wide(10), wide(10, "#")]);
  const p = J.physics.createPlayerAtTile(4, 3);
  run(p, level, IDLE, 5);
  assert.ok(run(p, level, { ...IDLE, jump: true }, 40).includes("die"));
});

test("spikes pointing left kill you when you walk into them", () => {
  const level = makeLevel([wide(10), ".......<..", wide(10, "#")]);
  const p = J.physics.createPlayerAtTile(2, 1);
  assert.ok(run(p, level, { ...IDLE, right: true }, 120).includes("die"));
});

test("flame jet only hurts while its flame is on", () => {
  const level = makeLevelWith([wide(10), wide(10), wide(10), wide(10), wide(10, "#")], [{ type: "flamejet", x: 5, y: 3, dir: "up" }]);
  const world = J.world.create(level);
  const c = J.world.OBSTACLES.flameJet;
  const jet = world.entities[0];
  const victim = { x: 5 * T + 4, y: 2 * T, w: 24, h: 30 };
  world.time = c.warnTime + 0.1 - DT;
  world.update(DT, null);
  assert.equal(jet.phase, "on");
  assert.equal(jet.hurts(victim, world), true);
  world.time = c.warnTime + c.onTime + 0.2 - DT;
  world.update(DT, null);
  assert.equal(jet.phase, "off");
  assert.equal(jet.hurts(victim, world), false);
});

test("flame jet nozzle is solid and can be stood on", () => {
  const level = makeLevelWith([wide(10), wide(10), wide(10), wide(10, "#")], [{ type: "flamejet", x: 4, y: 2, dir: "right" }]);
  const world = J.world.create(level);
  const p = J.physics.createPlayerAtTile(4, 0);
  for (let i = 0; i < 60; i++) {
    world.update(DT, p);
    J.physics.step(p, level, IDLE, DT, world.solids());
  }
  assert.equal(p.y + p.h, 2 * T);
});

test("fire bar spins and its fireballs hurt", () => {
  const level = makeLevelWith([wide(10), wide(10), wide(10), wide(10, "#")], [{ type: "firebar", x: 4, y: 1 }]);
  const world = J.world.create(level);
  const bar = world.entities[0];
  const ball = bar.balls()[3];
  const victim = { x: ball.x - 12, y: ball.y - 15, w: 24, h: 30 };
  assert.equal(bar.hurts(victim), true);
  for (let i = 0; i < 30; i++) world.update(DT, null); // half a second later it has moved on
  assert.equal(bar.hurts(victim), false);
});

test("moving platform carries the player", () => {
  const level = makeLevelWith([wide(20), wide(20), wide(20), wide(20), wide(20), wide(20)], [{ type: "platform", x: 2, y: 4, toX: 12, toY: 4 }]);
  const world = J.world.create(level);
  const p = J.physics.createPlayerAtTile(3, 2);
  const results = runGame(p, level, world, IDLE, 60 * 2);
  assert.ok(!results.includes("die"), "should not fall off");
  assert.ok(p.onGround && p.groundSolid && p.groundSolid.entity.type === "platform");
  assert.ok(p.x > 3 * T + 60, "should have been carried to the right, x = " + p.x);
});

test("vertical moving platform lifts the player", () => {
  const level = makeLevelWith([wide(10), wide(10), wide(10), wide(10), wide(10), wide(10), wide(10, "#")], [{ type: "platform", x: 3, y: 5, toX: 3, toY: 1 }]);
  const world = J.world.create(level);
  const p = J.physics.createPlayerAtTile(4, 4);
  runGame(p, level, world, IDLE, 60 * 2);
  assert.ok(p.y + p.h < 4 * T, "should have gone up");
  assert.equal(p.dead, false);
});

test("crumbling block falls after you stand on it, then comes back", () => {
  const level = makeLevelWith([wide(10), wide(10), wide(10), wide(10), wide(10), wide(10), wide(10)], [{ type: "crumble", x: 4, y: 3 }]);
  const world = J.world.create(level);
  const block = world.entities[0];
  const p = J.physics.createPlayerAtTile(4, 2);
  runGame(p, level, world, IDLE, 20);
  assert.equal(block.state, "shaking");
  runGame(p, level, world, IDLE, 60);
  assert.equal(block.state, "falling");
  assert.ok(p.y > 3 * T, "player should be falling too");
  for (let i = 0; i < 60 * 4; i++) world.update(DT, null);
  assert.equal(block.state, "idle");
});

test("crusher drops on a player standing underneath", () => {
  const level = makeLevelWith([wide(10), wide(10), wide(10), wide(10), wide(10), wide(10, "#")], [{ type: "crusher", x: 4, y: 0 }]);
  const world = J.world.create(level);
  const p = J.physics.createPlayerAtTile(4, 4);
  const results = runGame(p, level, world, IDLE, 120);
  assert.ok(results.includes("die"));
});

test("crusher stays put if you are not under it", () => {
  const level = makeLevelWith([wide(10), wide(10), wide(10), wide(10), wide(10), wide(10, "#")], [{ type: "crusher", x: 4, y: 0 }]);
  const world = J.world.create(level);
  const p = J.physics.createPlayerAtTile(1, 4);
  runGame(p, level, world, IDLE, 120);
  assert.equal(world.entities[0].state, "idle");
});

test("crusher slams down, waits, then rises back home", () => {
  const level = makeLevelWith([wide(10), wide(10), wide(10), wide(10), wide(10), wide(10, "#")], [{ type: "crusher", x: 4, y: 0 }]);
  const world = J.world.create(level);
  const crusher = world.entities[0];
  const bait = { x: 4 * T + 4, y: 4 * T, w: 24, h: 30, dead: false };
  world.update(DT, bait);
  for (let i = 0; i < 60; i++) world.update(DT, null);
  assert.equal(crusher.y + crusher.h, 5 * T, "should rest on the floor");
  for (let i = 0; i < 60 * 6; i++) world.update(DT, null);
  assert.equal(crusher.y, 0, "should be back home");
});

test("enemy walks and turns around at a ledge", () => {
  const level = makeLevelWith([wide(12), wide(12), "..######...."], [{ type: "enemy", x: 4, y: 1 }]);
  const world = J.world.create(level);
  const enemy = world.entities[0];
  let turned = false;
  for (let i = 0; i < 60 * 6; i++) {
    const before = enemy.vx;
    world.update(DT, null);
    if (Math.sign(before) !== Math.sign(enemy.vx)) turned = true;
  }
  assert.ok(turned);
  assert.equal(enemy.state, "alive", "should not have walked off the ledge");
  assert.ok(enemy.x >= 2 * T - 1 && enemy.x + enemy.w <= 8 * T + 1);
});

test("jumping on an enemy defeats it; walking into it kills you", () => {
  const rows = [wide(12), wide(12), wide(12), wide(12), wide(12, "#")];
  // Stomp: drop onto it from above.
  let level = makeLevelWith(rows, [{ type: "enemy", x: 5, y: 3 }]);
  let world = J.world.create(level);
  world.entities[0].vx = 0;
  world.entities[0].update = function () {}; // hold still for the test
  let p = J.physics.createPlayerAtTile(5, 0);
  let results = runGame(p, level, world, IDLE, 60);
  assert.ok(results.includes("stomp"), "should stomp: " + results);
  assert.equal(world.entities[0].state, "squashed");

  // Walk into it from the side.
  level = makeLevelWith(rows, [{ type: "enemy", x: 8, y: 3 }]);
  world = J.world.create(level);
  world.entities[0].update = function () {};
  p = J.physics.createPlayerAtTile(2, 3);
  results = runGame(p, level, world, { ...IDLE, right: true }, 120);
  assert.ok(results.includes("die"));
});

test("obstacle settings (direction, path) survive save and load", () => {
  const level = J.level.createEmpty(20, 10, "Obstacles", true);
  level.objects.push({ type: "flamejet", x: 3, y: 7, dir: "left" });
  level.objects.push({ type: "platform", x: 5, y: 4, toX: 12, toY: 2 });
  const loaded = J.level.fromJSON(JSON.parse(J.level.toText(level)));
  assert.deepEqual(loaded.objects[1], { type: "flamejet", x: 3, y: 7, dir: "left" });
  assert.deepEqual(loaded.objects[2], { type: "platform", x: 5, y: 4, toX: 12, toY: 2 });
});

// ---------- Servitors, save files ----------

test("servitor: stomp stuns it, touching it kicks it, and the slide wrecks other robots", () => {
  const rows = [wide(20), wide(20), wide(20), wide(20), wide(20, "#")];
  const level = makeLevelWith(rows, [
    { type: "servitor", x: 5, y: 3 },
    { type: "enemy", x: 12, y: 3 },
  ]);
  const world = J.world.create(level);
  const [servitor, sweeper] = world.entities;
  servitor.vx = 0;
  // Stomp from above.
  const p = J.physics.createPlayerAtTile(5, 0);
  let results = runGame(p, level, world, IDLE, 50);
  assert.ok(results.includes("stomp"), "should stomp: " + results);
  assert.ok(servitor.state === "stunned" || servitor.state === "sliding");
  // Walk into it from the left to kick it right (if the bounce didn't already).
  if (servitor.state === "stunned") {
    p.x = servitor.x - p.w - 2;
    p.y = 4 * T - p.h;
    p.vy = 0;
    results = runGame(p, level, world, { ...IDLE, right: true }, 20);
  }
  assert.equal(servitor.state, "sliding");
  assert.ok(servitor.vx > 0, "should slide away from John Henry");
  for (let i = 0; i < 60; i++) world.update(DT, null);
  assert.notEqual(sweeper.state, "alive", "the slide should wreck the sweeper bot");
});

test("servitor: walking into an awake one kills you", () => {
  const level = makeLevelWith([wide(12), wide(12), wide(12), wide(12, "#")], [{ type: "servitor", x: 8, y: 2 }]);
  const world = J.world.create(level);
  world.entities[0].update = function () {};
  const p = J.physics.createPlayerAtTile(2, 2);
  assert.ok(runGame(p, level, world, { ...IDLE, right: true }, 120).includes("die"));
});

test("servitor reboots if left stunned", () => {
  const level = makeLevelWith([wide(12), wide(12), wide(12, "#")], [{ type: "servitor", x: 5, y: 1 }]);
  const world = J.world.create(level);
  const s = world.entities[0];
  s.stun();
  for (let i = 0; i < 60 * 5; i++) world.update(DT, null);
  assert.equal(s.state, "walking");
  assert.equal(s.h, J.world.OBSTACLES.servitor.height);
});

test("save files: create, track progress and deaths, erase", () => {
  const store = {};
  globalThis.localStorage = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => (store[k] = String(v)),
  };
  require(path.join(__dirname, "..", "js", "save.js"));
  const S = J.save;
  assert.equal(S.get(0), null);
  S.create(0);
  assert.equal(S.nextLevel(S.get(0)), 0);
  S.update(0, { deaths: 3, completed: [S.CAMPAIGN[0]] });
  assert.equal(S.nextLevel(S.get(0)), 1);
  assert.match(S.describe(0), /3 deaths/);
  assert.equal(S.get(1), null, "other files are untouched");
  assert.match(S.describe(0), /World 1-2/);
  S.erase(0);
  assert.equal(S.get(0), null);
  // Saves made before the levels were renamed still count Level 1 as finished.
  store["jumper.saveFiles"] = JSON.stringify([{ completed: ["Level 1: The Rail Yard"], deaths: 2 }, null, null]);
  assert.equal(S.nextLevel(S.get(0)), 1);
});

test("level 1 ends with an end marker and a data center", () => {
  const level = J.level.fromJSON(J.builtInLevels.find((l) => l.name === "1-1: The Rail Yard"));
  const goal = level.objects.find((o) => o.type === "goal");
  const dc = level.objects.find((o) => o.type === "datacenter");
  assert.ok(goal && dc && dc.x > goal.x, "data center should be past the end marker");
  // The data center sits on solid ground.
  for (let x = dc.x; x < dc.x + 3; x++) assert.ok(J.physics.isSolidTile(level, x, dc.y + 4));
});
