// Automated checks for the physics engine and level loading.
// Run them with:  npm test   (needs Node.js installed)
// Nothing else to install: this uses the test runner built into Node.js.

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

for (const f of ["config.js", "tiles.js", "level.js", "physics.js"]) {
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
  require(path.join(__dirname, "..", "levels", "test-level.js"));
  require(path.join(__dirname, "..", "levels", "block-sampler.js"));
  assert.ok(J.builtInLevels.length >= 2);
  for (const data of J.builtInLevels) {
    const level = J.level.fromJSON(data);
    assert.ok(level.objects.some((o) => o.type === "spawn"), `${level.name} should have a player start`);
  }
});

test("flat test level: player can run the whole length without getting stuck", () => {
  const level = J.level.fromJSON(J.builtInLevels[0]);
  const s = J.level.findSpawn(level);
  const p = J.physics.createPlayerAtTile(s.x, s.y);
  run(p, level, { ...IDLE, right: true }, 60 * 15);
  assert.equal(p.x + p.w, level.width * T, "should reach the right edge");
  assert.equal(p.dead, false);
});
