// sim.js
// Runs the game without a browser, for the level solver (solve-levels.js) and the tests.

const path = require("node:path");
const fs = require("node:fs");
const ROOT = path.join(__dirname, "..");

// Load the game code and every built-in level listed in index.html, in the same order as the browser.
function loadGame() {
  // Every js/ file index.html loads, in the same order, except the ones that need a browser page.
  const needsPage = ["input.js", "render.js", "title.js", "game.js"];
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  for (const m of html.matchAll(/<script src="(js\/[^"]+)"/g)) {
    if (!needsPage.includes(path.basename(m[1]))) require(path.join(ROOT, m[1]));
  }
  const J = globalThis.Jumper;
  if (!J._levelsLoaded) {
    levelFiles().forEach((f) => require(path.join(ROOT, f)));
    J._levelsLoaded = true;
  }
  return J;
}

function levelFiles() {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  return [...html.matchAll(/<script src="(levels\/[^"]+)"/g)].map((m) => m[1]);
}

// Which file in levels/ holds the level with this name?
function findLevelFile(name) {
  return levelFiles().find((f) => fs.readFileSync(path.join(ROOT, f), "utf8").includes(JSON.stringify(name)));
}

// Button presses are stored one per frame (1/60 s) as a number: 1 left, 2 right, 4 jump, 8 down.
// They are saved as "count:number" pieces, e.g. "30:2 12:6" = run right 30 frames, then run + jump 12.
function encodeInputs(inputs) {
  const out = [];
  for (let i = 0; i < inputs.length; ) {
    let j = i;
    while (j < inputs.length && inputs[j] === inputs[i]) j++;
    out.push(j - i + ":" + inputs[i]);
    i = j;
  }
  return out.join(" ");
}
function decodeInputs(text) {
  const out = [];
  text.split(" ").filter(Boolean).forEach((piece) => {
    const [n, m] = piece.split(":").map(Number);
    for (let i = 0; i < n; i++) out.push(m);
  });
  return out;
}

// Play a level with recorded button presses. Returns { won, reason }.
function replay(J, data, inputs) {
  const T = J.config.TILE_SIZE;
  const level = J.level.fromJSON(data);
  const spawn = J.level.findSpawn(level);
  const p = J.physics.createPlayerAtTile(spawn.x, spawn.y);
  const world = J.world.create(level);
  const goal = level.objects.find((o) => o.type === "goal");
  const goalBox = goal ? { x: goal.x * T + 4, y: goal.y * T, w: T - 8, h: T } : null;
  for (let i = 0; i < inputs.length; i++) {
    const m = inputs[i];
    const input = { left: !!(m & 1), right: !!(m & 2), jump: !!(m & 4), down: !!(m & 8) };
    const r = world.playStep(p, input, J.config.FIXED_STEP);
    if (r) return { won: false, reason: (r === "hit" ? "got hit" : "died") + " at frame " + i + ", tile " + Math.floor(p.x / T) + "," + Math.floor(p.y / T) };
    if ((goalBox && J.physics.overlaps(p, goalBox)) || world.bossDefeated) return { won: true, frames: i + 1 };
  }
  return { won: false, reason: "ran out of moves at tile " + Math.floor(p.x / T) + "," + Math.floor(p.y / T) };
}

module.exports = { loadGame, levelFiles, findLevelFile, encodeInputs, decodeInputs, replay };
